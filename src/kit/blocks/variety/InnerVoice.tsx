import React from "react";
import { interpolate, spring } from "remotion";
import { FONT, INK, SPRING_UI } from "../../tokens";

/**
 * 心声字 — a small thought bubble ("内心 OS") with handwritten text typed on, trailing dots pointing
 * at the host's head. 2–4 per episode; for a pause or a face, never for information.
 */
export const InnerVoice: React.FC<{
  f: number;
  at: number;
  until?: number;
  text: string;
  x: number;
  y: number;
  label?: string;
  /** which side the trailing dots go (toward the head) */
  tail?: "left" | "right";
}> = ({ f, at, until, text, x, y, label = "内心OS", tail = "right" }) => {
  if (f < at) return null;
  const k = f - at;
  const pop = spring({ frame: k, fps: 30, config: SPRING_UI, durationInFrames: 12 });
  const out = until === undefined ? 0 : interpolate(f, [until, until + 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (out >= 1) return null;
  const chars = Array.from(text);
  const shown = Math.floor(interpolate(k, [6, 6 + chars.length * 2], [0, chars.length], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const bob = Math.sin(f / 14) * 3;
  // three shrinking dots trailing down and out from the bubble toward the head
  const dots = [0, 1, 2].map((i) => ({
    size: 22 - i * 6,
    side: 18 - i * 24,
    dy: 18 + i * 20,
    o: interpolate(k, [4 + i * 3, 8 + i * 3], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
  }));

  return (
    <div style={{ position: "absolute", left: x, top: y + bob, opacity: pop * (1 - out), transform: `scale(${0.85 + 0.15 * pop})`, transformOrigin: tail === "right" ? "100% 100%" : "0% 100%" }}>
      <div
        style={{
          position: "relative",
          padding: "16px 26px 18px",
          borderRadius: 34,
          background: "rgba(255,253,248,0.94)",
          border: `3px solid ${INK.ink}`,
          boxShadow: "0 8px 20px rgba(40,25,10,0.25)",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 22,
            top: -18,
            padding: "2px 12px",
            borderRadius: 10,
            background: INK.ink,
            color: INK.highlighter,
            fontFamily: FONT.ui,
            fontWeight: 800,
            fontSize: 20,
            letterSpacing: 1,
          }}
        >
          {label}
        </div>
        <div style={{ fontFamily: FONT.hand, fontWeight: 700, fontSize: 48, color: INK.ink, whiteSpace: "nowrap", minWidth: 40 }}>
          {chars.slice(0, shown).join("")}
          <span style={{ opacity: shown < chars.length ? 1 : 0 }}>▍</span>
        </div>
      </div>
      {dots.map((d, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            [tail]: d.side,
            bottom: -d.dy - d.size,
            width: d.size,
            height: d.size,
            borderRadius: d.size,
            background: "rgba(255,253,248,0.94)",
            border: `3px solid ${INK.ink}`,
            opacity: d.o,
          }}
        />
      ))}
    </div>
  );
};
