import { interpolate } from "remotion";
import type { Timeline } from "./EpisodeData";

/**
 * Picture-led pacing (SERIES.md §1.6): the voice is split at sentence-end silences and "holds" are
 * inserted so a beat gets the screen time it needs. During a hold nobody is speaking, so the host is
 * hidden and the picture has the full screen.
 *
 * Every frame number in an episode stays written in cut.mp4 frames (the speech timeline); wrap it with
 * `R()` to get the composition frame. Frames at or after a hold point land after the hold.
 *
 * The voice itself is one pre-built file, public/<ep>/cut-paced.mp4 (scripts/pace-cut.mjs), with the
 * silences already in it — never split the video/audio at runtime (Studio preview layers the pieces).
 */
export type Hold = {
  /** cut.mp4 frame inside a silence (check the audio level, not just word timings) */
  at: number;
  /** frames to insert */
  len: number;
};

export const retime = (holds: Hold[]) => {
  const hs = [...holds].sort((a, b) => a.at - b.at);
  const R = (cut: number) => cut + hs.filter((h) => cut >= h.at).reduce((s, h) => s + h.len, 0);
  const extra = hs.reduce((s, h) => s + h.len, 0);

  // pieces of cut.mp4 and where they start in the composition
  const segments: { cutFrom: number; cutTo: number | null; compFrom: number }[] = [];
  let prev = 0;
  let off = 0;
  for (const h of hs) {
    segments.push({ cutFrom: prev, cutTo: h.at, compFrom: prev + off });
    off += h.len;
    prev = h.at;
  }
  segments.push({ cutFrom: prev, cutTo: null, compFrom: prev + off });

  // hold windows in composition frames
  const windows = hs.map((h) => ({ from: R(h.at) - h.len, to: R(h.at) }));

  /** 0 → 1 → 0 across hold `i` (eased edges of `fade` frames). */
  const hold = (f: number, i: number, fade = 10) => {
    const w = windows[i];
    // short holds (freeze frames) can be shorter than two fades: keep the input range strictly increasing
    const e = Math.max(0.5, Math.min(fade, (w.to - w.from) / 2 - 0.5));
    return interpolate(f, [w.from, w.from + e, w.to - e, w.to], [0, 1, 1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  };
  /** 1 while any hold is on screen (3.0: hide the host; 4.0: lift the music, mark the freeze). */
  const silent = (f: number, fade = 8) => Math.max(0, ...windows.map((_, i) => hold(f, i, fade)));
  /** Linear 0→1 progress through hold `i`. */
  const progress = (f: number, i: number) =>
    interpolate(f, [windows[i].from, windows[i].to], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  // A caption / word that straddles a hold point but is mostly after it (word timings often start a few
  // frames early) belongs after the hold: nothing should be on screen while nobody speaks.
  const snap = <X extends { from: number; to: number }>(x: X): X => {
    let from = x.from;
    for (const h of hs) if (from < h.at && x.to > h.at && h.at - from < x.to - h.at) from = h.at;
    return { ...x, from: R(from), to: R(Math.max(from, x.to - 1)) + 1 };
  };
  const remap = (t: Timeline): Timeline => ({
    ...t,
    durationInFrames: t.durationInFrames + extra,
    captions: t.captions.map(snap),
    words: t.words.map(snap),
  });

  return { R, extra, segments, windows, hold, silent, progress, remap };
};
export type Retime = ReturnType<typeof retime>;
