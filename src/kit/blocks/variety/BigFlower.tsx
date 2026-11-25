import React from "react";
import { Easing, interpolate, spring } from "remotion";
import { FONT, INK } from "../../tokens";

/**
 * 大花字 — a huge key word that sits *behind* the host: pass it to HostFrame's `between`, with the
 * host's cut-out as `personSrc`, so the head covers part of it and it still reads at a glance
 * (SERIES.md 4.0). One or two words, 2–4 times an episode, on the line that matters most.
 *
 * - `yellow` highlighter fill, ink outline (the default, the series accent)
 * - `white`  paper fill, ink outline
 * - `red`    red-pen fill, paper outline (negation)
 */
export type BigFlowerStyle = "yellow" | "white" | "red";

const FILL: Record<BigFlowerStyle, [string, string]> = {
  yellow: [INK.highlighter, INK.ink],
  white: [INK.white, INK.ink],
  red: [INK.redpen, INK.white],
};

export const BigFlower: React.FC<{
  f: number;
  at: number;
  until: number;
  /** "\n" breaks lines */
  text: string;
  /** centre x and top y on the canvas */
  x?: number;
  y: number;
  size?: number;
  style?: BigFlowerStyle;
  rotate?: number;
}> = ({ f, at, until, text, x = 540, y, size = 250, style = "yellow", rotate = -4 }) => {
  if (f < at || f > until + 10) return null;
  const k = f - at;
  const pop = spring({ frame: k, fps: 30, config: { damping: 14, stiffness: 160 } });
  const out = interpolate(f, [until, until + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) });
  const [fill, stroke] = FILL[style];
  const drift = Math.sin(f / 40) * 4;

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y + drift,
        transform: `translateX(-50%) rotate(${rotate}deg) scale(${(1.3 - 0.3 * pop) * (1 - 0.08 * out)})`,
        transformOrigin: "50% 50%",
        opacity: Math.min(1, pop * 1.6) * (1 - out),
        textAlign: "center",
      }}
    >
      {text.split("\n").map((line) => (
        <div
          key={line}
          style={{
            fontFamily: FONT.zh,
            fontWeight: 900,
            fontSize: size,
            lineHeight: 1.0,
            letterSpacing: -size * 0.03,
            whiteSpace: "nowrap",
            color: fill,
            WebkitTextStroke: `${size * 0.055}px ${stroke}`,
            paintOrder: "stroke fill",
            filter: "drop-shadow(0 10px 18px rgba(30,20,10,0.35))",
          }}
        >
          {line}
        </div>
      ))}
    </div>
  );
};
