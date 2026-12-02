import React from "react";
import { Easing, interpolate, spring } from "remotion";
import { FONT, INK, SPRING_POP } from "../../tokens";

/**
 * 花字 — a big Chinese key phrase that pops next to the host (SERIES.md 4.0 toolbox).
 * Sits over live footage, so every style carries a thick paper outline + soft shadow.
 *
 * - `mark`  ink text on a highlighter swipe (the key point)
 * - `ink`   white text, heavy ink outline (classic variety caption)
 * - `red`   red-pen text with a small shake (negation / complaint)
 * - `stamp` paper text in an ink box that thuds in (verdict, punchline)
 */
export type FlowerStyle = "mark" | "ink" | "red" | "stamp";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const Flower: React.FC<{
  f: number;
  at: number;
  /** frame it leaves; omit to stay */
  until?: number;
  text: string;
  /** small line under the phrase, e.g. the English it comes from */
  sub?: string;
  x: number;
  y: number;
  size?: number;
  style?: FlowerStyle;
  rotate?: number;
  /** x is the left edge (default) or the centre */
  align?: "left" | "center";
}> = ({ f, at, until, text, sub, x, y, size = 92, style = "mark", rotate = -4, align = "left" }) => {
  if (f < at) return null;
  const k = f - at;
  const pop = spring({ frame: k, fps: 30, config: SPRING_POP });
  const out = until === undefined ? 0 : interpolate(f, [until, until + 8], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  if (out >= 1) return null;

  const thud = style === "stamp" ? interpolate(k, [0, 6], [1.35, 1], { ...clamp, easing: Easing.out(Easing.cubic) }) : 0.6 + 0.4 * pop;
  const shake = style === "red" ? Math.sin(k * 2.2) * interpolate(k, [0, 12], [5, 0], clamp) : 0;
  const swipe = interpolate(k, [3, 11], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });

  // Chinese gloss: readable on a phone even under a small English line (floor 36 px)
  const subSize = Math.max(36, size * 0.34);
  const outline = (c: string, w: number) => ({ WebkitTextStroke: `${w}px ${c}`, paintOrder: "stroke fill" as const });
  const word: React.CSSProperties = {
    fontFamily: FONT.zh,
    fontWeight: 900,
    fontSize: size,
    lineHeight: 1.05,
    letterSpacing: -1,
    whiteSpace: "nowrap",
    filter: "drop-shadow(0 6px 10px rgba(40,25,10,0.35))",
  };

  let body: React.ReactNode;
  if (style === "stamp") {
    body = (
      <div style={{ padding: `${size * 0.14}px ${size * 0.3}px`, background: INK.ink, borderRadius: size * 0.12, border: `${Math.max(4, size * 0.06)}px solid ${INK.white}`, boxShadow: "0 10px 24px rgba(40,25,10,0.35)" }}>
        <span style={{ ...word, filter: undefined, color: INK.highlighter }}>{text}</span>
      </div>
    );
  } else {
    const color = style === "ink" ? INK.white : style === "red" ? INK.redpen : INK.ink;
    const stroke = style === "ink" ? INK.ink : INK.white;
    body = (
      <span style={{ position: "relative", display: "inline-block" }}>
        {style === "mark" ? (
          <span
            style={{
              position: "absolute",
              left: -size * 0.12,
              right: -size * 0.12,
              bottom: size * 0.02,
              height: size * 0.5,
              background: INK.highlighter,
              borderRadius: size * 0.08,
              transform: `scaleX(${swipe}) rotate(-1deg)`,
              transformOrigin: "0 50%",
              boxShadow: "0 4px 10px rgba(40,25,10,0.2)",
            }}
          />
        ) : null}
        <span style={{ position: "relative", ...word, color, ...outline(stroke, size * 0.12) }}>{text}</span>
      </span>
    );
  }

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: `translateX(${align === "center" ? "-50%" : "0"}) translate(${shake}px, ${out * -20}px) rotate(${rotate}deg) scale(${thud})`,
        transformOrigin: align === "center" ? "50% 50%" : "0% 50%",
        opacity: Math.min(1, pop * 1.4) * (1 - out),
        textAlign: align,
      }}
    >
      {body}
      {sub ? (
        <div style={{ marginTop: size * 0.12, fontFamily: FONT.ui, fontWeight: 700, fontSize: subSize, color: INK.ink, ...outline(INK.white, subSize * 0.2), opacity: swipe }}>{sub}</div>
      ) : null}
    </div>
  );
};
