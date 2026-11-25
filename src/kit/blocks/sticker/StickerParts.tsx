import React from "react";
import { Mushi, type MushiExpression } from "../../character/Mushi";
import { FONT, INK } from "../../tokens";

/**
 * Contents for <Sticker>: text, pill, card, icons, cartoon host. Each has a transparent background
 * outside its shape so the die-cut border hugs it. Colours stay in the series palette plus two
 * sticker accents (blue, green) for icons.
 */
export const STICKER = {
  ink: INK.ink,
  yellow: INK.highlighter,
  red: INK.redpen,
  blue: "#3D7BFF",
  green: "#2FB36B",
  paper: INK.white,
} as const;

/** Small line under a sticker's main text — the Chinese gloss of an English phrase. */
const Gloss: React.FC<{ text: string; size: number; color?: string }> = ({ text, size, color = STICKER.ink }) => (
  <div style={{ marginTop: size * 0.08, fontFamily: FONT.zh, fontWeight: 700, fontSize: Math.max(30, size * 0.5), lineHeight: 1.2, color, opacity: 0.85, whiteSpace: "nowrap" }}>{text}</div>
);

/**
 * Bold text on its own — the die-cut follows the letters. On screen, text speaks English (the line the
 * host says); `sub` adds a small Chinese gloss (SERIES.md 4.0: subtitles carry the Chinese).
 */
export const StickerWord: React.FC<{ text: string; sub?: string; size?: number; color?: string; stroke?: string }> = ({ text, sub, size = 96, color = STICKER.ink, stroke }) => (
  <div style={{ textAlign: "center" }}>
    <div
      style={{
        fontFamily: FONT.ui,
        fontWeight: 900,
        fontSize: size,
        lineHeight: 1.05,
        letterSpacing: -1,
        whiteSpace: "nowrap",
        color,
        ...(stroke ? { WebkitTextStroke: `${size * 0.07}px ${stroke}`, paintOrder: "stroke fill" as const } : {}),
      }}
    >
      {text}
    </div>
    {sub ? <Gloss text={sub} size={size} /> : null}
  </div>
);

/** Text on a coloured rounded pill — the classic label sticker. */
export const StickerPill: React.FC<{ text: string; sub?: string; size?: number; bg?: string; color?: string; icon?: React.ReactNode; strike?: boolean }> = ({
  text,
  sub,
  size = 64,
  bg = STICKER.yellow,
  color = STICKER.ink,
  icon,
  strike,
}) => (
  <div style={{ display: "flex", alignItems: "center", gap: size * 0.25, padding: `${size * (sub ? 0.18 : 0.22)}px ${size * 0.45}px`, borderRadius: size * 0.6, background: bg }}>
    {icon}
    <div>
      <span style={{ position: "relative", display: "inline-block", fontFamily: FONT.ui, fontWeight: 900, fontSize: size, lineHeight: 1.1, color, whiteSpace: "nowrap" }}>
        {text}
        {strike ? <span style={{ position: "absolute", left: -6, right: -6, top: "52%", height: size * 0.1, borderRadius: 4, background: STICKER.red, transform: "rotate(-4deg)" }} /> : null}
      </span>
      {sub ? <Gloss text={sub} size={size} color={color} /> : null}
    </div>
  </div>
);

/** A photo / screenshot / mini-UI on a white card — thicker paper edge, rounded corners. */
export const StickerCard: React.FC<{ w: number; h: number; children: React.ReactNode; background?: string }> = ({ w, h, children, background = STICKER.paper }) => (
  <div style={{ position: "relative", width: w, height: h, borderRadius: 22, overflow: "hidden", background, border: `10px solid ${STICKER.paper}` }}>{children}</div>
);

/** The cartoon host, cut out along its outline. */
export const StickerMushi: React.FC<{ expression: MushiExpression; width?: number; pose?: "bust" | "wave" }> = ({ expression, width = 260, pose = "bust" }) => (
  <Mushi expression={expression} pose={pose} width={width} />
);

// ── icons (flat, two tones, drawn on a 100×100 grid) ──

export type IconName = "check" | "cross" | "question" | "bang" | "heart" | "bulb" | "star" | "arrow" | "flag" | "subway" | "bike" | "fire";

export const StickerIcon: React.FC<{ name: IconName; size?: number }> = ({ name, size = 140 }) => {
  const S = STICKER;
  const body: Record<IconName, React.ReactNode> = {
    check: (
      <>
        <circle cx="50" cy="50" r="44" fill={S.green} />
        <path d="M29 51 L44 66 L72 36" fill="none" stroke="#fff" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
    cross: (
      <>
        <circle cx="50" cy="50" r="44" fill={S.red} />
        <path d="M33 33 L67 67 M67 33 L33 67" stroke="#fff" strokeWidth="11" strokeLinecap="round" />
      </>
    ),
    question: (
      <>
        <path d="M14 46 C14 24 30 10 50 10 C70 10 86 24 86 46 C86 66 70 80 50 80 L36 92 L38 78 C24 72 14 60 14 46 Z" fill={S.yellow} />
        <text x="50" y="62" textAnchor="middle" fontFamily="Arial Black, Arial" fontWeight="900" fontSize="50" fill={S.ink}>
          ?
        </text>
      </>
    ),
    bang: (
      <>
        <path d="M14 46 C14 24 30 10 50 10 C70 10 86 24 86 46 C86 66 70 80 50 80 L36 92 L38 78 C24 72 14 60 14 46 Z" fill={S.red} />
        <text x="50" y="63" textAnchor="middle" fontFamily="Arial Black, Arial" fontWeight="900" fontSize="52" fill="#fff">
          !
        </text>
      </>
    ),
    heart: <path d="M50 88 C22 68 8 52 8 34 C8 20 19 10 32 10 C40 10 46 14 50 21 C54 14 60 10 68 10 C81 10 92 20 92 34 C92 52 78 68 50 88 Z" fill={S.red} />,
    bulb: (
      <>
        <path d="M50 8 C30 8 18 23 18 40 C18 53 25 61 32 68 L32 76 L68 76 L68 68 C75 61 82 53 82 40 C82 23 70 8 50 8 Z" fill={S.yellow} />
        <rect x="34" y="78" width="32" height="8" rx="3" fill={S.ink} />
        <rect x="38" y="88" width="24" height="7" rx="3" fill={S.ink} />
        <path d="M40 44 L50 56 L60 44" fill="none" stroke={S.ink} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
    star: <path d="M50 6 L62 36 L94 38 L69 59 L77 91 L50 73 L23 91 L31 59 L6 38 L38 36 Z" fill={S.yellow} stroke={S.ink} strokeWidth="5" strokeLinejoin="round" />,
    arrow: <path d="M10 58 C24 30 50 22 70 30 L66 16 L94 40 L64 62 L66 46 C50 40 32 44 22 66 Z" fill={S.blue} />,
    flag: (
      <>
        <rect x="20" y="8" width="8" height="86" rx="4" fill={S.ink} />
        <path d="M28 12 L86 12 L72 32 L86 52 L28 52 Z" fill={S.red} />
      </>
    ),
    subway: (
      <>
        <rect x="18" y="8" width="64" height="72" rx="16" fill={S.blue} />
        <rect x="26" y="18" width="48" height="26" rx="6" fill="#DCEBFF" />
        <circle cx="34" cy="62" r="6" fill="#fff" />
        <circle cx="66" cy="62" r="6" fill="#fff" />
        <path d="M30 80 L20 94 M70 80 L80 94" stroke={S.ink} strokeWidth="7" strokeLinecap="round" />
      </>
    ),
    bike: (
      <>
        <circle cx="24" cy="66" r="18" fill="none" stroke={S.ink} strokeWidth="7" />
        <circle cx="76" cy="66" r="18" fill="none" stroke={S.ink} strokeWidth="7" />
        <path d="M24 66 L42 36 L66 36 L76 66 M42 36 L54 66 L66 36 M36 28 L50 28" fill="none" stroke={S.yellow} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M62 26 L72 26" stroke={S.ink} strokeWidth="7" strokeLinecap="round" />
      </>
    ),
    fire: (
      <>
        <path d="M50 6 C56 24 76 32 76 58 C76 78 64 92 50 92 C36 92 24 78 24 58 C24 44 32 36 38 28 C40 40 44 44 48 46 C46 30 46 18 50 6 Z" fill={S.red} />
        <path d="M50 52 C54 60 62 64 62 74 C62 84 56 90 50 90 C44 90 38 84 38 74 C38 66 44 62 50 52 Z" fill={S.yellow} />
      </>
    ),
  };
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ overflow: "visible", display: "block" }}>
      {body[name]}
    </svg>
  );
};
