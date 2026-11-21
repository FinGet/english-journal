// Build public/<ep>/cut-paced.mp4: cut.mp4 with silent holds inserted (picture-led pacing, SERIES.md §1.6).
// The holds come from the episode's pacing.ts (`{ at: <cut frame>, len: <frames> }`). During a hold the
// audio is silent and the last frame is held (the host is hidden on screen anyway).
// One continuous file plays identically in Studio and in renders.
//
//   npm run pace -- ep12          (render.mjs runs this automatically when needed)
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const FPS = 30;

/** Find src/episodes/<slug>/ whose Episode.tsx has dir: "<dir>". */
export const findEpisode = (dir) => {
  for (const slug of existsSync("src/episodes") ? readdirSync("src/episodes") : []) {
    const file = join("src/episodes", slug, "Episode.tsx");
    if (!existsSync(file)) continue;
    const m = readFileSync(file, "utf8").match(/export const episode[^=]*=\s*\{[^}]*id:\s*"([^"]+)"[^}]*dir:\s*"([^"]+)"[^}]*\}/s);
    if (m && m[2] === dir) return { slug, folder: join("src/episodes", slug), id: m[1], hasCover: /cover:\s*\w+/.test(m[0]) };
  }
  return null;
};

/** Holds from <folder>/pacing.ts, or [] when the episode has none. */
export const readHolds = (folder) => {
  const file = join(folder, "pacing.ts");
  if (!existsSync(file)) return [];
  const src = readFileSync(file, "utf8");
  const block = src.slice(src.indexOf("HOLDS"), src.indexOf("];", src.indexOf("HOLDS")));
  return [...block.matchAll(/\{\s*at:\s*(\d+),\s*len:\s*(\d+)\s*\}/g)].map((m) => ({ at: +m[1], len: +m[2] })).sort((a, b) => a.at - b.at);
};

/** Make sure public/<dir>/cut-paced.mp4 is up to date. Returns the file name the episode should play. */
export const ensurePaced = (dir, { force = false } = {}) => {
  const ep = findEpisode(dir);
  if (!ep) throw new Error(`没找到 dir 为 "${dir}" 的期数`);
  const holds = readHolds(ep.folder);
  const cut = join("public", dir, "cut.mp4");
  const out = join("public", dir, "cut-paced.mp4");
  if (!holds.length) return "cut.mp4";
  const pacing = join(ep.folder, "pacing.ts");
  if (!force && existsSync(out) && statSync(out).mtimeMs > Math.max(statSync(cut).mtimeMs, statSync(pacing).mtimeMs)) {
    return "cut-paced.mp4";
  }

  const bounds = [0, ...holds.map((h) => h.at), null];
  const parts = [];
  for (let i = 0; i < bounds.length - 1; i++) {
    const a = bounds[i];
    const b = bounds[i + 1];
    const hold = holds[i];
    const vTrim = b === null ? `trim=start_frame=${a}` : `trim=start_frame=${a}:end_frame=${b}`;
    const aTrim = b === null ? `atrim=start=${(a / FPS).toFixed(6)}` : `atrim=start=${(a / FPS).toFixed(6)}:end=${(b / FPS).toFixed(6)}`;
    const vPad = hold ? `,tpad=stop_mode=clone:stop=${hold.len}` : "";
    const aPad = hold ? `,apad=pad_dur=${(hold.len / FPS).toFixed(6)}` : "";
    parts.push(`[0:v]${vTrim},setpts=PTS-STARTPTS${vPad}[v${i}];[0:a]${aTrim},asetpts=PTS-STARTPTS${aPad}[a${i}]`);
  }
  const n = bounds.length - 1;
  const filter = `${parts.join(";")};${Array.from({ length: n }, (_, i) => `[v${i}][a${i}]`).join("")}concat=n=${n}:v=1:a=1[v][a]`;
  console.log(`口播加留白：${holds.length} 处，共 ${holds.reduce((s, h) => s + h.len, 0)} 帧 → ${out}`);
  execFileSync(
    "ffmpeg",
    ["-v", "error", "-y", "-nostdin", "-i", cut, "-filter_complex", filter, "-map", "[v]", "-map", "[a]", "-r", String(FPS),
      "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p", "-g", "15", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out],
    { stdio: "inherit" },
  );

  // sanity check: length = cut + holds
  const frames = (f) => Math.round(Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], { encoding: "utf8" })) * FPS);
  const want = frames(cut) + holds.reduce((s, h) => s + h.len, 0);
  const got = frames(out);
  if (Math.abs(got - want) > 2) throw new Error(`cut-paced.mp4 长度不对：${got} 帧，应为 ${want} 帧`);
  return "cut-paced.mp4";
};

if (process.argv[1] && process.argv[1].endsWith("pace-cut.mjs")) {
  const arg = process.argv[2];
  if (!arg) throw new Error("用法：npm run pace -- <ep12|12>");
  const dir = /^\d+$/.test(arg) ? `ep${arg.padStart(2, "0")}` : arg;
  console.log(`使用：public/${dir}/${ensurePaced(dir, { force: true })}`);
}
