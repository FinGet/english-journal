// Prepare an episode's footage for 4.0 (SERIES.md §1.11 调色, 4.0 大花字):
//   1. grade:  public/<ep>/cut.mp4 → cut-graded.mp4
//              measure the footage (white balance + exposure), normalise it to one baseline, then apply
//              the series look — so every episode looks the same whatever the light was that day.
//   2. person: cut-graded.mp4 → person.webm (VP9 with alpha: only the host, background transparent),
//              for big 花字 that sit *behind* the host. Apple Vision matte (scripts/matte.swift), macOS.
//
//   npm run prep -- ep04            (both steps; skipped when already up to date)
//   npm run prep -- ep04 --force    (redo both)
//   npm run render -- ep04          (runs prep automatically when the episode uses these files)
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { findEpisode } from "./pace-cut.mjs";

// ── series look: the baseline every episode is normalised to ──
export const LOOK = {
  luma: 0.52, // target mean brightness (0–1) of the whole frame
  // Brighten dark footage up to the target, but barely darken bright footage: a bright white-wall
  // room pulled down to the target looks dull and grey.
  minExposure: 0.92,
  warm: { r: 1.07, g: 1.0, b: 0.88 }, // target balance relative to grey: warm, like the paper base and a desk lamp
  // Correct only part of the way: the frame average includes the room (wooden doors, walls), not just
  // skin, so a full grey-world correction drains the warmth out of faces.
  strength: 0.5,
  maxWb: 1.12, // white-balance gain per channel stays within ±12%
  maxGain: 1.3, // exposure never pushed further than this
  finish: "eq=contrast=1.06:saturation=1.08,curves=master='0/0.015 0.25/0.235 0.75/0.775 1/0.985'",
};

const newer = (a, ...bs) => existsSync(a) && bs.every((b) => !existsSync(b) || statSync(a).mtimeMs > statSync(b).mtimeMs);
const clampN = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

/** Mean R, G, B (0–1) of the footage: 1 frame per second, ignoring clipped highlights and deep shadows. */
const measure = (video) => {
  const raw = execFileSync("ffmpeg", ["-v", "error", "-nostdin", "-i", video, "-vf", "fps=1,scale=48:85", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], {
    maxBuffer: 1 << 28,
  });
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (let i = 0; i + 2 < raw.length; i += 3) {
    const R = raw[i] / 255;
    const G = raw[i + 1] / 255;
    const B = raw[i + 2] / 255;
    const L = 0.2126 * R + 0.7152 * G + 0.0722 * B;
    if (L < 0.06 || L > 0.97) continue;
    r += R;
    g += G;
    b += B;
    n++;
  }
  return { r: r / n, g: g / n, b: b / n };
};

export const grade = (dir, { force = false } = {}) => {
  const cut = join("public", dir, "cut.mp4");
  const out = join("public", dir, "cut-graded.mp4");
  if (!force && newer(out, cut, "scripts/prep.mjs")) return out;
  const m = measure(cut);
  const grey = (m.r + m.g + m.b) / 3;
  // white balance: move the average toward the warm target balance
  const full = { r: (grey * LOOK.warm.r) / m.r, g: (grey * LOOK.warm.g) / m.g, b: (grey * LOOK.warm.b) / m.b };
  const wb = Object.fromEntries(
    Object.entries(full).map(([k, v]) => [k, clampN(1 + (v - 1) * LOOK.strength, 1 / LOOK.maxWb, LOOK.maxWb)]),
  );
  // exposure: bring the average brightness to the target
  const luma = 0.2126 * m.r * wb.r + 0.7152 * m.g * wb.g + 0.0722 * m.b * wb.b;
  const ex = clampN(LOOK.luma / luma, LOOK.minExposure, LOOK.maxGain);
  const gain = Object.fromEntries(Object.entries(wb).map(([k, v]) => [k, clampN(v * ex, 1 / LOOK.maxGain, LOOK.maxGain)]));
  const filter = `colorchannelmixer=rr=${gain.r.toFixed(4)}:gg=${gain.g.toFixed(4)}:bb=${gain.b.toFixed(4)},${LOOK.finish}`;
  console.log(`调色 ${dir}：平均 RGB ${[m.r, m.g, m.b].map((v) => v.toFixed(3)).join(" / ")} → 增益 R ${gain.r.toFixed(3)} G ${gain.g.toFixed(3)} B ${gain.b.toFixed(3)}`);
  execFileSync(
    "ffmpeg",
    ["-v", "error", "-y", "-nostdin", "-i", cut, "-vf", filter, "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p", "-g", "15", "-c:a", "copy", "-movflags", "+faststart", out],
    { stdio: "inherit" },
  );
  mkdirSync(join("output", dir), { recursive: true });
  writeFileSync(join("output", dir, "grade.json"), JSON.stringify({ measured: m, gain, filter }, null, 2) + "\n");
  return out;
};

export const person = (dir, { force = false } = {}) => {
  const graded = join("public", dir, "cut-graded.mp4");
  const out = join("public", dir, "person.webm");
  if (!force && newer(out, graded, "scripts/matte.swift")) return out;
  mkdirSync(join("output", dir), { recursive: true });
  const matte = join("output", dir, "matte.mp4");
  console.log(`抠像 ${dir}（Apple Vision，逐帧）…`);
  const r = spawnSync("swift", ["scripts/matte.swift", resolve(graded), resolve(matte)], { stdio: ["ignore", "inherit", "pipe"], encoding: "utf8" });
  if (r.status !== 0) throw new Error(`matte.swift failed:\n${r.stderr}`);
  // temporal smoothing (no edge flicker) + a slightly soft edge, then the matte becomes the alpha channel
  execFileSync(
    "ffmpeg",
    [
      "-v", "error", "-y", "-nostdin", "-i", graded, "-i", matte,
      "-filter_complex", "[1:v]format=gray,tmix=frames=3:weights='1 2 1',gblur=sigma=1.2[m];[0:v][m]alphamerge,format=yuva420p[v]",
      "-map", "[v]", "-an", "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-b:v", "0", "-crf", "30", "-row-mt", "1", "-auto-alt-ref", "0", out,
    ],
    { stdio: "inherit" },
  );
  return out;
};

/** Run whatever the episode's code uses (cut-graded.mp4 / person.webm). */
export const ensurePrepped = (dir, opts = {}) => {
  const ep = findEpisode(dir);
  if (!ep) throw new Error(`没找到 dir 为 "${dir}" 的期数`);
  const src = readFileSync(join(ep.folder, "Episode.tsx"), "utf8");
  if (src.includes("cut-graded.mp4") || src.includes("person.webm")) grade(dir, opts);
  if (src.includes("person.webm")) person(dir, opts);
};

if (process.argv[1] && process.argv[1].endsWith("prep.mjs")) {
  const arg = process.argv[2];
  if (!arg) throw new Error("用法：npm run prep -- <ep04|4> [--force]");
  const dir = /^\d+$/.test(arg) ? `ep${arg.padStart(2, "0")}` : arg;
  const force = process.argv.includes("--force");
  grade(dir, { force });
  person(dir, { force });
  console.log(`完成：public/${dir}/cut-graded.mp4 + person.webm`);
}
