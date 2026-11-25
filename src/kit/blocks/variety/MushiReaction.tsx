import React from "react";
import { interpolate, spring } from "remotion";
import { Mushi, type MushiExpression } from "../../character/Mushi";
import { INK, SPRING_POP } from "../../tokens";

/**
 * 卡通 Mushi 反应 — the cartoon host pops into a corner badge with a burst, reacting to the line
 * (surprised, worried, grin…). Max 2–3 per episode.
 */
export const MushiReaction: React.FC<{
  f: number;
  at: number;
  until: number;
  expression: MushiExpression;
  x: number;
  y: number;
  size?: number;
  /** ring colour behind the badge */
  ring?: string;
}> = ({ f, at, until, expression, x, y, size = 230, ring = INK.highlighter }) => {
  if (f < at || f > until + 10) return null;
  const k = f - at;
  const pop = spring({ frame: k, fps: 30, config: SPRING_POP });
  const out = interpolate(f, [until, until + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const wiggle = Math.sin(k * 0.9) * interpolate(k, [0, 18], [10, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const burst = interpolate(k, [0, 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <div style={{ position: "absolute", left: x, top: y, width: size, height: size, transform: `scale(${pop * (1 - out)}) rotate(${wiggle}deg)` }}>
      {/* burst rays */}
      <svg width={size * 1.8} height={size * 1.8} viewBox="-90 -90 180 180" style={{ position: "absolute", left: -size * 0.4, top: -size * 0.4, opacity: 1 - burst }}>
        {new Array(10).fill(0).map((_, i) => {
          const a = (i / 10) * Math.PI * 2;
          const r0 = 52 + burst * 14;
          const r1 = 62 + burst * 26;
          return <line key={i} x1={Math.cos(a) * r0} y1={Math.sin(a) * r0} x2={Math.cos(a) * r1} y2={Math.sin(a) * r1} stroke={INK.ink} strokeWidth={4} strokeLinecap="round" />;
        })}
      </svg>
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: "50%",
          overflow: "hidden",
          background: ring,
          border: `7px solid ${INK.white}`,
          boxShadow: "0 12px 28px rgba(40,25,10,0.35)",
        }}
      >
        <div style={{ position: "absolute", left: size * -0.08, top: size * -0.26 }}>
          <Mushi expression={expression} width={size * 1.16} />
        </div>
      </div>
    </div>
  );
};
