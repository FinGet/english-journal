import React from "react";
import { Audio, interpolate, staticFile, useVideoConfig } from "remotion";
import type { Retime } from "./Retime";

/**
 * Background music bed (SERIES.md §1.7). Tracks live in public/music/ (sources in ASSETS.md).
 * Under speech it sits ~16 dB below the voice; in a picture-led hold (nobody speaking) it comes up so
 * the pause reads as a beat, not dead air. Fades in at the start and out at the end.
 */
export const Bgm: React.FC<{
  /** file in public/music/ */
  track: string;
  /** holds of the episode (src/kit/Retime.tsx) — the music lifts inside them */
  rt?: Retime;
  /** volume under speech (0.1 ≈ −16 dB under a normal voice for a −23 LUFS track) */
  bed?: number;
  /** volume inside holds */
  lift?: number;
  /** seconds into the track to start from */
  startAt?: number;
}> = ({ track, rt, bed = 0.1, lift = 0.28, startAt = 0 }) => {
  const { durationInFrames: total, fps } = useVideoConfig();
  return (
    <Audio
      src={staticFile(`music/${track}`)}
      trimBefore={Math.round(startAt * fps)}
      loop
      volume={(f) => {
        const env = interpolate(f, [0, fps * 1.5, total - fps * 1.5, total], [0, 1, 1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const up = rt ? rt.silent(f, 12) : 0;
        return env * (bed + (lift - bed) * up);
      }}
    />
  );
};
