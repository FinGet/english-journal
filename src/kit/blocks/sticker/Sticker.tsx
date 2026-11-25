import React from "react";
import { interpolate, spring } from "remotion";

/**
 * Sticker style (SERIES.md 4.0): a die-cut white border that follows the outline of whatever is inside
 * (text, icon, cartoon, card), a soft shadow under it, a slight tilt, and a "slap" when it lands —
 * a little too big, then down with a bounce, as if pressed onto the screen.
 *
 * The outline is one SVG filter: the content's alpha is dilated by `border` px, filled white and laid
 * under the content (stacking many drop-shadows instead was far too slow to render). Children must have a
 * transparent background outside their shape (SVG, text, or a rounded box).
 */
const DieCutFilter: React.FC<{ id: string; border: number; color: string }> = ({ id, border, color }) => (
  <svg width={0} height={0} style={{ position: "absolute" }}>
    <filter id={id} x="-30%" y="-30%" width="160%" height="160%" colorInterpolationFilters="sRGB">
      <feMorphology in="SourceAlpha" operator="dilate" radius={border} result="grown" />
      <feGaussianBlur in="grown" stdDeviation={border * 0.18} result="soft" />
      <feComponentTransfer in="soft" result="edge">
        <feFuncA type="linear" slope={6} intercept={-1.5} />
      </feComponentTransfer>
      <feFlood floodColor={color} />
      <feComposite in2="edge" operator="in" result="paper" />
      <feMerge>
        <feMergeNode in="paper" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </svg>
);

/** The paper-lift shadow under a sticker. */
export const stickerShadow = "drop-shadow(0 3px 2px rgba(30,20,10,0.22)) drop-shadow(0 12px 18px rgba(30,20,10,0.28))";

export const Sticker: React.FC<{
  f: number;
  at: number;
  /** frame it leaves; omit to stay */
  until?: number;
  /** position of the sticker's centre */
  x: number;
  y: number;
  rotate?: number;
  /** white border width */
  border?: number;
  scale?: number;
  color?: string;
  /**
   * false: skip the die-cut filter and use a plain rounded white border + box-shadow. Use it for content
   * that is already a rounded card (logs, meters, panels): the SVG filter is re-run every frame the card's
   * content changes, which makes large animated cards far too slow to preview in Studio.
   */
  cut?: boolean;
  /** corner radius of the plain border when cut={false} */
  radius?: number;
  children: React.ReactNode;
}> = ({ f, at, until, x, y, rotate = -6, border = 10, scale = 1, color = "#FFFFFF", cut = true, radius = 36, children }) => {
  const id = `diecut-${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  if (f < at) return null;
  const k = f - at;
  if (until !== undefined && f > until + 10) return null;
  // slap: lands big and tilted further, settles with one bounce
  const slap = spring({ frame: k, fps: 30, config: { damping: 11, stiffness: 210, mass: 0.8 } });
  const out = until === undefined ? 0 : interpolate(f, [until, until + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const s = (1.35 - 0.35 * slap) * (1 - 0.25 * out) * scale;
  const r = rotate + (1 - slap) * 10 + out * 8;
  const float = Math.sin((f + at * 7) / 26) * 3;
  const opacity = Math.min(1, k / 3) * (1 - out);

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        // float in the transform (not `top`), on its own layer: moving the sticker then reuses the
        // already-filtered bitmap instead of re-running the filters every frame
        transform: `translate(-50%, calc(-50% + ${float - out * 30}px)) rotate(${r}deg) scale(${s})`,
        willChange: "transform",
        opacity,
        filter: cut ? stickerShadow : undefined,
      }}
    >
      {cut ? (
        <>
          <DieCutFilter id={id} border={border} color={color} />
          <div style={{ filter: `url(#${id})` }}>{children}</div>
        </>
      ) : (
        <div style={{ padding: border, borderRadius: radius, background: color, boxShadow: "0 3px 2px rgba(30,20,10,0.22), 0 12px 18px rgba(30,20,10,0.28)" }}>{children}</div>
      )}
    </div>
  );
};
