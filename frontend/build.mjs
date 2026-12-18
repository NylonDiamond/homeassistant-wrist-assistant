// Bundles the panel into ES modules the integration serves as static files.
// The output is committed so a HACS install needs no toolchain.
//
// The entry keeps its one name, `wrist-assistant-panel.js`, which is what the
// integration registers. Code that loads later (the watch page editor) and
// code it shares with the entry go into `chunks/`, named by their content, so
// a browser that has cached one never mistakes it for a newer one. The entry
// imports them by relative path, and the integration serves the whole folder.
//
// A chunk no build wrote is deleted after every successful build, so the
// folder holds exactly what the entry names and CI can tell a stale or missing
// chunk from a fresh one. Deleting after rather than before means a failed
// rebuild in watch mode leaves the last good set in place.
//
// The UI font, Geist, is copied out of @fontsource-variable/geist into
// `fonts/` beside the entry, with its licence, so the panel loads it from the
// integration's own static path and never from another host. Only the two
// Latin files are copied: src/font.ts names exactly these and declares them.
//
// The heads' serif, Newsreader, is copied the same way out of
// @fontsource-variable/newsreader, for a device with no New York of its own.
//
// The tile font, Inter, is copied out of `fonts/` here, with its licence.
// Those four files are woff2 copies of the exact cuts the apps bundle
// (Regular, Medium, SemiBold and Bold at the 14 pt optical size), so the
// previews measure and draw tiles in the font the devices draw them in.
import * as esbuild from "esbuild";
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const watch = process.argv.includes("--watch");
const outdir = "../custom_components/wrist_assistant/frontend";
const chunkDir = join(outdir, "chunks");
const entryName = "wrist-assistant-panel";

const fontPackage = "node_modules/@fontsource-variable/geist";
const fontDir = join(outdir, "fonts");
const fontFiles = ["geist-latin-wght-normal.woff2", "geist-latin-ext-wght-normal.woff2"];
const headFontPackage = "node_modules/@fontsource-variable/newsreader";
const headFontFiles = ["newsreader-latin-wght-normal.woff2", "newsreader-latin-ext-wght-normal.woff2"];
const tileFontFiles = ["inter-regular.woff2", "inter-medium.woff2", "inter-semibold.woff2", "inter-bold.woff2", "LICENSE-inter.txt"];

function copyFont() {
  mkdirSync(fontDir, { recursive: true });
  for (const name of fontFiles) copyFileSync(join(fontPackage, "files", name), join(fontDir, name));
  copyFileSync(join(fontPackage, "LICENSE"), join(fontDir, "LICENSE-geist.txt"));
  for (const name of headFontFiles) copyFileSync(join(headFontPackage, "files", name), join(fontDir, name));
  copyFileSync(join(headFontPackage, "LICENSE"), join(fontDir, "LICENSE-newsreader.txt"));
  for (const name of tileFontFiles) copyFileSync(join("fonts", name), join(fontDir, name));
}

copyFont();

/** `import.meta.url` is where a module was served from. In the entry that is
 * the folder the symbol files sit in (`icons.ts` fetches them beside it); in
 * a chunk it is `chunks/`, where they are not. So only the entry may use it. */
function checkImportMeta(outputs) {
  const bad = outputs.filter((file) => file.startsWith(resolve(chunkDir)) && readFileSync(file, "utf8").includes("import.meta"));
  return bad.map((file) => relative(outdir, file));
}

let importMetaFault;

const tidyChunks = {
  name: "tidy-chunks",
  setup(build) {
    build.onEnd((result) => {
      if (result.errors.length > 0 || !result.metafile) return;
      const outputs = Object.keys(result.metafile.outputs).map((file) => resolve(file));
      const keep = new Set(outputs);
      let files = [];
      try {
        files = readdirSync(chunkDir);
      } catch {
        // No chunks folder: nothing to tidy.
      }
      for (const name of files) {
        const file = resolve(chunkDir, name);
        if (!keep.has(file)) rmSync(file, { force: true });
      }
      const bad = checkImportMeta(outputs);
      if (bad.length > 0) {
        importMetaFault = `import.meta is used in ${bad.join(", ")}. Nothing the page editor imports may import icons.ts, or it leaves the entry.`;
        console.error(`error: ${importMetaFault}`);
      }
    });
  },
};

const options = {
  entryPoints: { [entryName]: "src/panel.ts" },
  bundle: true,
  format: "esm",
  splitting: true,
  target: "es2022",
  minify: !watch,
  sourcemap: watch ? "inline" : false,
  outdir,
  entryNames: "[name]",
  chunkNames: "chunks/stacks-[name]-[hash]",
  metafile: true,
  legalComments: "none",
  logLevel: "info",
  plugins: [tidyChunks],
};

if (watch) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
} else {
  await esbuild.build(options).catch(() => process.exit(1));
  if (importMetaFault !== undefined) process.exit(1);
}
