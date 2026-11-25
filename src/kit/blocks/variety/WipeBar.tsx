import React from "react";
import { Easing, interpolate } from "remotion";
import { FONT, INK } from "../../tokens";

/**
 * 横扫字条 — topic-change transition: a tilted ink band sweeps across the frame, slows in the middle
 * so its title can be read, then leaves. Use only when the talk moves to a new part; within a part,
 * cut. Pair with the `whoosh` sound at `at`.
 */
export const WipeBar: React.FC<{
  f: number;
  at: number;
  text: string;
  sub?: string;
  /** total frames on screen */
  dur?: number;
  y?: number;
}> = ({ f, at, text, sub, dur = 30, y = 520 }) => {
  if (f < at || f > at + dur) return null;
  const ease = Easing.bezier(0.65, 0, 0.35, 1);
  const x = interpolate(f, [at, at + 8, at + dur - 8, at + dur], [-1500, -60, 60, 1500], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
  return (
    <div style={{ position: "absolute", left: 0, top: y, width: 1080, height: 240, transform: `translateX(${x}px) rotate(-7deg)`, transformOrigin: "50% 50%" }}>
      <div style={{ position: "absolute", left: -200, right: -200, top: 0, bottom: 0, background: INK.ink, boxShadow: "0 14px 40px rgba(20,15,10,0.45)" }} />
      <div style={{ position: "absolute", left: -200, right: -200, top: 14, height: 8, background: INK.highlighter }} />
      <div style={{ position: "absolute", left: -200, right: -200, bottom: 14, height: 8, background: INK.highlighter }} />
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontFamily: FONT.zh, fontWeight: 900, fontSize: 84, color: INK.highlighter, whiteSpace: "nowrap" }}>{text}</div>
        {sub ? <div style={{ marginTop: 6, fontFamily: FONT.ui, fontWeight: 700, fontSize: 30, letterSpacing: 2, color: INK.paper, opacity: 0.85, whiteSpace: "nowrap" }}>{sub}</div> : null}
      </div>
    </div>
  );
};

/** A short white flash + vignette to mark a freeze frame (use at the start of a hold). */
export const FreezeFlash: React.FC<{ f: number; at: number; len: number }> = ({ f, at, len }) => {
  if (f < at || f > at + len) return null;
  const flash = interpolate(f, [at, at + 2, at + 7], [0, 0.7, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const vig = interpolate(f, [at, at + 6, at + len - 6, at + len], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <>
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 80% 70% at 50% 45%, transparent 55%, rgba(20,15,10,0.45))", opacity: vig }} />
      <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: flash }} />
    </>
  );
};
