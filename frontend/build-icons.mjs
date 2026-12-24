// Turns a directory of SF Symbol SVGs into the one gzipped file the panel ships.
//
// Home Assistant serves static files uncompressed (checked against a live box
// on 2026-08-27: no `Content-Encoding` on any response from the integration's
// own static route), so the compression has to be part of the asset. The panel
// unzips it with `DecompressionStream`, which every browser Home Assistant
// supports already has.
//
// Only the path and the viewBox survive. The rest of an Apple SVG is an XML
// header, a doctype, a generator comment and an invisible bounding rect that
// exactly repeats the viewBox, none of which draw anything.
//
// Usage:
//   node build-icons.mjs --src <dir of *.svg> [--only <file, one name per line>] [--merge]
//
// Source file names use the icon pack spelling (`lightbulb-fill.svg`); the
// output is keyed by Apple's own (`lightbulb.fill`), because that is what the
// saved documents and the watch both use.
//
// `--merge` starts from the bundle already shipped and adds or replaces only
// the symbols in `--src`, for a symbol the original set lacks or draws in an
// older shape than the devices do. Its SVG must be in the set's own units:
// the outline's tight box at 22 points, as `WATCH_SYMBOL_EXPORT_SIZE` reads
// it (the light bulb is 13.65 by 23.68).

import { createHash } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { optimize } from "svgo";

const OUT = "../custom_components/wrist_assistant/frontend/symbol-icons.json.gz";
/** Home Assistant serves this route with a month of cache, so the panel asks
 * for the file by content. Generated, not hand edited. */
const DIGEST_OUT = "src/symbol-digest.ts";

/** Two decimals moves any point at most 0.05 user units. The narrowest symbol
 * Apple ships is 2.5 units wide, so that is under a twentieth of a pixel on a
 * 24px tile: smaller than the rounding the renderer does anyway. */
const PRECISION = 2;

function arg(name) {
  const i = process.argv.indexOf(name);
  return i === -1 ? undefined : process.argv[i + 1];
}

const src = arg("--src");
if (!src) {
  console.error("build-icons: --src <dir> is required");
  process.exit(1);
}

const onlyFile = arg("--only");
const only = onlyFile
  ? new Set(
      readFileSync(onlyFile, "utf8")
        .split("\n")
        .map((s) => s.trim())
        .filter((s) => s !== "" && !s.startsWith("#"))
    )
  : undefined;

const svgoConfig = {
  multipass: true,
  floatPrecision: PRECISION,
  plugins: [
    // The viewBox is the only thing that says how big the drawing is, and the
    // preset drops it by default.
    { name: "preset-default", params: { overrides: { removeViewBox: false } } },
    { name: "convertPathData", params: { floatPrecision: PRECISION, utilizeAbsolute: true } },
  ],
};

const PATH_RE = /<path[^>]*\bd="([^"]+)"/g;
const VIEWBOX_RE = /viewBox="([^"]+)"/;
const NUMBER = String.raw`-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?`;
const LEADING_MOVE_RE = new RegExp(String.raw`^m\s*(${NUMBER})[\s,]*(${NUMBER})\s*(?=([-.\d])?)`);
const absoluteMove = (_all, x, y, more) => `M${x}${y.startsWith("-") ? "" : " "}${y}${more === undefined ? "" : "l"}`;

/** A layered symbol may draw the holes of one layer again as a fainter layer
 * (the cones of `hifispeaker.fill`). In one color that fills the holes, so a
 * piece whose outline is already in another one is left out. */
const MOVE_RE = new RegExp(String.raw`^M(${NUMBER})[\s,]*(${NUMBER})`);
const onceEach = (path) => path
  .split(/ (?=M)/)
  .filter((piece, i, all) => {
    const outline = piece.replace(MOVE_RE, "");
    return outline.length < 7 || !all.some((other, j) => j < i && other.includes(outline));
  })
  .join(" ");

const merge = process.argv.includes("--merge");
const icons = merge ? JSON.parse(gunzipSync(readFileSync(OUT)).toString("utf8")) : {};
const shipped = Object.keys(icons).length;
const skipped = [];
const merged = [];

for (const file of readdirSync(src).sort()) {
  if (!file.endsWith(".svg")) continue;
  const name = file.slice(0, -4).replace(/-/g, ".");
  if (only && !only.has(name)) continue;

  const optimized = optimize(readFileSync(join(src, file), "utf8"), svgoConfig).data;
  // A path may open with a lowercase `m`, which is absolute only because it
  // comes first. Joined behind another path it would turn relative and move
  // the whole piece, so every piece opens with `M`. The points that follow a
  // leading `m` without a letter are relative lines, hence the `l`.
  const paths = [...optimized.matchAll(PATH_RE)].map((m) => m[1].replace(LEADING_MOVE_RE, absoluteMove));
  const viewBox = VIEWBOX_RE.exec(optimized)?.[1];
  if (paths.length === 0 || !viewBox) {
    skipped.push(name);
    continue;
  }
  // Several subpaths concatenate into one `d` without changing the drawing,
  // which saves repeating the element for every piece of a layered symbol.
  if (merge) merged.push(`${name}${name in icons ? " (replaced)" : " (added)"}`);
  icons[name] = [paths.join(" "), viewBox];
}
for (const icon of Object.values(icons)) icon[0] = onceEach(icon[0]);
if (merge) console.log(`build-icons: merged into the ${shipped} shipped: ${merged.join(", ") || "nothing"}`);

if (only) {
  const missing = [...only].filter((n) => !(n in icons));
  if (missing.length > 0) console.warn(`build-icons: not found in --src: ${missing.join(", ")}`);
}
if (skipped.length > 0) console.warn(`build-icons: no drawable path in ${skipped.length} file(s)`);

const json = Buffer.from(JSON.stringify(icons));
const gz = gzipSync(json, { level: 9 });
writeFileSync(OUT, gz);

const digest = createHash("sha256").update(gz).digest("hex").slice(0, 12);
writeFileSync(
  DIGEST_OUT,
  `// Generated by build-icons.mjs. Do not edit.\nexport const SYMBOL_DIGEST = ${JSON.stringify(digest)};\n`
);

const kb = (n) => `${(n / 1024).toFixed(1)} kB`;
console.log(
  `build-icons: ${Object.keys(icons).length} symbols  ${kb(json.length)} → ${kb(gz.length)} gzipped  (${digest})`
);
console.log("build-icons: run `npm run build` next so the panel picks up the new digest");
