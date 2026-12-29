// A picture of the live tiles' stills, in headless Chromium.
//
//   node dev/shot-live.mjs light                      one face, both devices
//   node dev/shot-live.mjs light,room --device watch  some faces, one device
//   node dev/shot-live.mjs all --out /tmp/all.png     every face
//   --sample   with no home   --zoom 2   --width 1500   --sizes 12x9,3x2
//   node dev/shot-live.mjs --dress paper light,lock   some faces in a style
//   node dev/shot-live.mjs --dress paper --kinds      the nine kinds of plain
//                       facts in it, at five sizes; --state rest, half, gone or long
//                       (--dress takes several, or all; slide,dial --kinds
//                       draws only those)
//   node dev/shot-live.mjs --dress paper --page       one whole page in it, on
//                       both devices; --light for an iPhone in light mode
//   --words  only says which words are cut, with no picture
//   --set look:machine  with an option of the tile chosen
//   --quiet  a home that answers no question of a tile
//
// A sheet taller than one picture can hold is written as several.
//
// It builds the harness for itself (`headless.mjs`; `--built` takes the one in
// `dev/dist`), writes the picture (`dev/dist/live-<faces>.png` unless told) and
// says which words are cut or run out of their tile.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { dev, withPage } from "./headless.mjs";

const args = process.argv.slice(2);
const take = (name) => { const i = args.indexOf(name); if (i < 0) return undefined; const [, value] = args.splice(i, 2); return value; };
const flag = (name) => { const i = args.indexOf(name); if (i >= 0) args.splice(i, 1); return i >= 0; };
const device = take("--device"), out = take("--out"), zoom = take("--zoom") ?? "1.5", width = Number(take("--width") ?? 1500), sample = flag("--sample"), built = flag("--built");
const dress = take("--dress"), state = take("--state"), sizes = take("--sizes"), chosen = take("--set"), kinds = flag("--kinds"), whole = flag("--page"), light = flag("--light"), quiet = flag("--quiet"), onlyWords = flag("--words");
if (kinds && !dress) throw new Error("--kinds needs --dress: which style");
const faces = args[0] ?? "all";

const query = new URLSearchParams({ zoom, ...(faces === "all" ? {} : { face: faces }), ...(device ? { device } : {}), ...(sample ? { sample: "" } : {}), ...(dress ? { dress } : {}), ...(kinds ? { kinds: "" } : {}), ...(whole ? { page: "" } : {}), ...(light ? { light: "" } : {}), ...(state ? { state } : {}), ...(sizes ? { sizes } : {}), ...(chosen ? { set: chosen } : {}), ...(quiet ? { quiet: "" } : {}) });
const fine = await withPage({ page: `live-tiles.html?${query}`, width, built }, async ({ ask, size, picture }) => {
  const height = await ask("document.documentElement.scrollHeight");
  // One picture holds 16384 pixels a side, at two for a point.
  const TALL = 7600;
  await size(Math.min(height, TALL));
  for (const line of await ask("window.__cut()")) console.log(line);
  const file = resolve(out ?? join(dev, "dist", `live-${[...(dress ? [dress] : []), whole ? "page" : kinds ? "kinds" : faces].join("-").replaceAll(",", "-").slice(0, 80)}.png`));
  mkdirSync(dirname(file), { recursive: true });
  // Cut between two faces, not through one.
  const tops = height <= TALL ? [] : await ask("[...document.querySelectorAll('section')].map((one) => Math.floor(one.getBoundingClientRect().top + scrollY))");
  for (let y = 0, part = 1; !onlyWords && y < height; part++) {
    const end = height - y <= TALL ? height : tops.filter((top) => top > y && top <= y + TALL).at(-1) ?? y + TALL;
    const name = height <= TALL ? file : file.replace(/(\.\w+)?$/, `-${part}$1`);
    writeFileSync(name, await picture({ x: 0, y, width, height: end - y }));
    console.log(name);
    y = end;
  }
});
process.exit(fine ? 0 : 1);
