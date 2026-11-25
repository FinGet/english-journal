import React from "react";
import { Easing, interpolate, spring } from "remotion";
import { FONT, INK, SPRING_POP } from "../../tokens";

/**
 * 角标插入卡 — a picture-in-picture card that pops beside / above the host when something concrete is
 * mentioned (a screenshot, a chart, a product). The host never shrinks for it: keep it within a third
 * of the frame and clear of the face. Put any content in `children`.
 */
export const InsertCard: React.FC<{
  f: number;
  at: number;
  until: number;
  x: number;
  y: number;
  w: number;
  h: number;
  /** small paper tag on the top edge */
  label?: string;
  rotate?: number;
  /** where it flies in from */
  from?: "left" | "right" | "top";
  background?: string;
  children: React.ReactNode;
}> = ({ f, at, until, x, y, w, h, label, rotate = -3, from = "right", background = INK.white, children }) => {
  if (f < at || f > until + 10) return null;
  const pop = spring({ frame: f - at, fps: 30, config: SPRING_POP });
  const out = interpolate(f, [until, until + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) });
  const dir = from === "left" ? [-1, 0] : from === "right" ? [1, 0] : [0, -1];
  const dx = dir[0] * (1 - pop) * 160 + dir[0] * out * 220;
  const dy = dir[1] * (1 - pop) * 160 + dir[1] * out * 220;
  const idle = Math.sin(f / 30) * 0.6;

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        height: h,
        transform: `translate(${dx}px, ${dy}px) rotate(${rotate * pop + idle}deg) scale(${0.7 + 0.3 * pop})`,
        opacity: Math.min(1, pop * 1.5) * (1 - out),
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 22,
          overflow: "hidden",
          background,
          border: `8px solid ${INK.white}`,
          boxShadow: "0 2px 4px rgba(40,25,10,0.2), 0 22px 48px rgba(40,25,10,0.38)",
        }}
      >
        {children}
      </div>
      {label ? (
        <div
          style={{
            position: "absolute",
            left: 24,
            top: -22,
            padding: "6px 16px",
            borderRadius: 10,
            background: INK.highlighter,
            boxShadow: "0 4px 10px rgba(40,25,10,0.2)",
            fontFamily: FONT.zh,
            fontWeight: 800,
            fontSize: 26,
            color: INK.ink,
            whiteSpace: "nowrap",
          }}
        >
          {label}
        </div>
      ) : null}
    </div>
  );
};
