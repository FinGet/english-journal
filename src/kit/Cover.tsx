import React from "react";
import { AbsoluteFill, Img } from "remotion";
import { Paper } from "./Paper";
import { FONT, INK, shadow } from "./tokens";

/**
 * Series cover template (SERIES.md §1.10). 3:4, 1086×1448.
 * Fixed: paper, series tag (top-left), Chinese topic block (upper-left), presenter cut-out with a paper
 * outline (lower-right). Per episode: entry number, topic, presenter frame, and one element from the
 * episode's world (`world`, lower-left, may tuck behind the presenter).
 */
export const COVER = { w: 1086, h: 1448 };

export type CoverProps = {
  entry: number;
  /** 1–3 lines. Wrap the key phrase in <Mark> for the highlighter. */
  topic: React.ReactNode[];
  /** Transparent PNG of the presenter (staticFile path) and how it sits on the cover. */
  presenter: { src: string; x: number; y: number; width: number };
  /** One element from the episode's world. */
  world?: React.ReactNode;
  /** Stickers laid on top of the presenter, e.g. to hide the straight edge where a close-up's shoulder
   * meets the frame. Keep them off the face. */
  front?: React.ReactNode;
  /** Small line under the topic: the Chinese subtitle when the topic is English. Optional. */
  sub?: React.ReactNode;
  /** "en": the topic is the host's English line (serif), `sub` is its Chinese subtitle. Default "zh". */
  lang?: "en" | "zh";
};

/** Mic glyph for the practice badge. */
const Mic: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
    <rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill={color} />
    <path d="M5 11a7 7 0 0 0 14 0" />
    <path d="M12 18v3.5M8.5 21.5h7" />
  </svg>
);

/**
 * "Speaking practice" badge: the journal is the host practising spoken English, and the cover says so.
 * Place it with `style` (absolute position, rotation).
 */
export const PracticeBadge: React.FC<{ style?: React.CSSProperties }> = ({ style }) => (
  <div
    style={{
      position: "absolute",
      display: "flex",
      alignItems: "center",
      gap: 18,
      padding: "16px 30px 16px 18px",
      borderRadius: 999,
      background: INK.ink,
      boxShadow: `0 0 0 7px ${INK.white}, ${shadow(1)}`,
      ...style,
    }}
  >
    <div style={{ width: 64, height: 64, borderRadius: 999, background: INK.highlighter, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Mic size={38} color={INK.ink} />
    </div>
    <div>
      <div style={{ fontFamily: FONT.ui, fontWeight: 900, fontSize: 36, color: INK.white, letterSpacing: -0.3, lineHeight: 1.05 }}>Speaking practice</div>
      <div style={{ fontFamily: FONT.zh, fontWeight: 700, fontSize: 25, color: INK.highlighter, marginTop: 4 }}>口语练习</div>
    </div>
  </div>
);

/** Highlighter stroke behind the key phrase of the topic. */
export const Mark: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span style={{ position: "relative", whiteSpace: "nowrap" }}>
    <span
      style={{
        position: "absolute",
        left: "-0.06em",
        right: "-0.06em",
        bottom: "0.04em",
        height: "0.46em",
        background: INK.highlighter,
        borderRadius: "0.08em",
        transform: "rotate(-1deg)",
      }}
    />
    <span style={{ position: "relative" }}>{children}</span>
  </span>
);

const SeriesTag: React.FC<{ entry: number }> = ({ entry }) => (
  <div
    style={{
      position: "absolute",
      left: 70,
      top: 64,
      display: "flex",
      alignItems: "center",
      gap: 20,
      padding: "12px 28px 12px 12px",
      borderRadius: 22,
      background: "rgba(255,253,248,0.9)",
      boxShadow: shadow(0.7),
      fontFamily: FONT.ui,
    }}
  >
    <div
      style={{
        width: 72,
        height: 72,
        borderRadius: 16,
        background: INK.ink,
        color: INK.highlighter,
        fontFamily: FONT.serif,
        fontWeight: 800,
        fontSize: 42,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {String(entry).padStart(2, "0")}
    </div>
    <div>
      <div style={{ fontSize: 30, fontWeight: 700, color: INK.ink }}>张木示</div>
      <div style={{ fontSize: 17, fontWeight: 700, letterSpacing: 3.5, color: INK.muted, marginTop: 2 }}>ENGLISH JOURNAL</div>
    </div>
  </div>
);

/** Paper outline around the cut-out: stacked hard shadows in 12 directions, then the warm lamp shadow. */
const outline = (px: number, color: string) =>
  new Array(12)
    .fill(0)
    .map((_, i) => {
      const a = (i / 12) * Math.PI * 2;
      return `drop-shadow(${(Math.cos(a) * px).toFixed(1)}px ${(Math.sin(a) * px).toFixed(1)}px 0 ${color})`;
    })
    .join(" ");

export const Cover: React.FC<CoverProps> = ({ entry, topic, presenter, world, front, sub, lang = "zh" }) => (
  <AbsoluteFill style={{ width: COVER.w, height: COVER.h, overflow: "hidden" }}>
    <Paper />
    {world}
    <Img
      src={presenter.src}
      style={{
        position: "absolute",
        left: presenter.x,
        top: presenter.y,
        width: presenter.width,
        filter: `${outline(7, INK.white)} drop-shadow(0 18px 30px rgba(70,45,20,0.28))`,
        translate: "-24px 133px"
      }}
    />
    {front}
    <SeriesTag entry={entry} />
    <div style={{ position: "absolute", left: 70, top: 196, width: COVER.w - 140, fontFamily: lang === "en" ? FONT.serif : FONT.zh, color: INK.ink }}>
      {topic.map((line, i) =>
        lang === "en" ? (
          <div key={i} style={{ fontSize: i === 0 ? 132 : 112, fontWeight: 800, lineHeight: 1.04, letterSpacing: -3 }}>
            {line}
          </div>
        ) : (
          <div key={i} style={{ fontSize: i === 0 ? 150 : 104, fontWeight: 900, lineHeight: 1.18, letterSpacing: -2 }}>
            {line}
          </div>
        ),
      )}
      {sub ? (
        <div style={lang === "en"
          ? { marginTop: 22, fontFamily: FONT.zh, fontSize: 44, color: "#4A463F", fontWeight: 700 }
          : { marginTop: 18, fontFamily: FONT.ui, fontSize: 30, color: INK.muted, fontWeight: 500 }}>{sub}</div>
      ) : null}
    </div>
  </AbsoluteFill>
);
