// Pictures of the ready-made pages, in headless Chromium: each page large, and
// one sheet with all of them.
//
//   node dev/shot-pages.mjs                      every page, as an iPhone's
//   node dev/shot-pages.mjs home,energy          some pages
//   --device watch   a watch's pages, an iPad's (ipad), or both, an iPhone's and a watch's
//   --columns 8      so many beside each other on the sheet
//   --out FOLDER     where they go (`dev/dist/pages` unless told)
//   --sheet          only the sheet
//
// The pages are those of `tests/fixtures/live_pages/pages.json`, which
// `tests/test_live_pages.py` writes (WA_UPDATE_FIXTURES=1): change a page, write
// the file, run this.
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { dev, withPage } from "./headless.mjs";

const args = process.argv.slice(2);
const take = (name) => { const i = args.indexOf(name); if (i < 0) return undefined; const [, value] = args.splice(i, 2); return value; };
const flag = (name) => { const i = args.indexOf(name); if (i >= 0) args.splice(i, 1); return i >= 0; };
const device = take("--device") ?? "iphone", columns = Number(take("--columns") ?? 8), out = resolve(take("--out") ?? join(dev, "dist", "pages")), sheetOnly = flag("--sheet");
const pages = args[0] ?? "all";

const wide = { iphone: 424, watch: 250, both: 690, ipad: 1230 }[device];
const width = 48 + columns * (wide + 24);
const query = new URLSearchParams({ device, columns: String(columns), ...(pages === "all" ? {} : { page: pages }) });
const fine = await withPage({ page: `live-pages.html?${query}`, width }, async ({ ask, size, picture }) => {
  mkdirSync(out, { recursive: true });
  const boxes = await ask("[...document.querySelectorAll('figure')].map((one) => { const box = one.getBoundingClientRect(); return { name: one.id, x: box.x + scrollX - 8, y: box.y + scrollY - 8, width: box.width + 16, height: box.height + 16 }; })");
  if (!sheetOnly) for (const { name, ...clip } of boxes) writeFileSync(join(out, `${name}-${device}.png`), await picture(clip));
  // A picture holds 16384 pixels a side.
  const [all, right] = await ask("[document.documentElement.scrollHeight, Math.max(...[...document.querySelectorAll('figure')].map((one) => one.getBoundingClientRect().right)) + 24]");
  await size(900, 1);
  const file = join(out, `sheet-${device}.png`);
  writeFileSync(file, await picture({ x: 0, y: 0, width: Math.ceil(right), height: all }));
  console.log(file);
});
process.exit(fine ? 0 : 1);
