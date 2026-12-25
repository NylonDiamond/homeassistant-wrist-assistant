// Fetches the whole styles (`index.ts`: the table, 14 drawings) with the first
// tile or page that wears one, and a style's fonts with the first tile drawn in
// it. Until both are there a tile is drawn quiet, and then every still that
// waited is drawn again.
//
// build.mjs copies `dress/files` to `dress/` beside the bundle and hands the
// hash of each file in, so a browser never keeps an old one.

import type { LiveDressLook, LiveDressed } from "./index.js";

/** Each file's hash, from build.mjs; absent in tests. */
declare const __WA_DRESS_FILES__: Readonly<Record<string, string>> | undefined;

type Book = typeof import("./index.js");

let base: string | undefined;
let book: Book | undefined;
let loading: Promise<void> | undefined;
const listeners = new Set<() => void>();

/** Where the bundle was served from. Only the entry may read
 * `import.meta.url`, so the entry says it. */
export function setLiveDressBase(url: string): void {
  base = url;
}

/** The address of a style's font or picture. */
export function dressFile(file: string): string {
  const hash = typeof __WA_DRESS_FILES__ === "undefined" ? undefined : __WA_DRESS_FILES__[file];
  const path = `dress/${file}${hash === undefined ? "" : `?v=${hash}`}`;
  return base === undefined ? path : new URL(path, base).href;
}

/** Call `listener` when a style, or a font of one, has come. Returns the way to
 * stop. */
export function onLiveDress(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
const tell = () => {
  for (const listener of [...listeners]) listener();
};

/** Fetches the styles once. One that fails is asked for again by the next tile
 * that wants it. */
export function loadLiveDresses(): Promise<void> {
  loading ??= import("./index.js").then((module) => {
    book = module;
    tell();
  }, () => {
    loading = undefined;
  });
  return loading;
}

/** Every style, once they are there. */
export const liveDresses = (): Book["LIVE_DRESSES"] | undefined => book?.LIVE_DRESSES;
/** What a tile that wears one also needs of the module. */
export const liveDressBook = (): Book | undefined => book;

/** The style of an id when it can be drawn: it and its fonts are there. Asks
 * for what is not. */
export function liveDressed(id: string): LiveDressed | undefined {
  if (book === undefined) {
    void loadLiveDresses();
    return undefined;
  }
  const dressed = book.LIVE_DRESSES.get(id);
  return dressed !== undefined && fontsReady(dressed.look) ? dressed : undefined;
}

// ── the fonts ────────────────────────────────────────────────────────────

const FONT_STYLE_ID = "wa-dress-fonts";
/** By style: its fonts have come, or will not. */
const fonts = new Map<string, boolean>();

/** The family a font file is declared as. */
export const dressFamily = (file: string): string => (file.startsWith("Inter") ? "WA Inter" : `WA ${file}`);

/** The font files of a style that the panel does not have by itself. */
export function dressFontFiles(look: LiveDressLook): string[] {
  return filesOf(look).filter((file) => !file.startsWith("Inter"));
}
const filesOf = ({ type }: LiveDressLook): string[] => [...new Set([type.regular, type.bold, type.small, type.figures])].filter((file) => file !== undefined);

/** One file is one weight: whatever is asked for, it is drawn as it is. */
export const dressFontFace = (file: string): string => `@font-face { font-family: "${dressFamily(file)}"; font-weight: 100 900; font-display: swap; src: url("${dressFile(`${file}.woff2`)}") format("woff2"); }`;

/** Declares a style's fonts on the document (a face inside a shadow root does
 * not register) and says whether they have loaded: a drawing measures its words
 * in them. */
function fontsReady(look: LiveDressLook): boolean {
  const doc = typeof document === "undefined" ? undefined : document;
  if (doc?.fonts === undefined || typeof doc.fonts.load !== "function") return true;
  const known = fonts.get(look.id);
  if (known !== undefined) return known;
  fonts.set(look.id, false);
  let style = doc.getElementById(FONT_STYLE_ID) as HTMLStyleElement | null;
  if (style === null) {
    style = doc.createElement("style");
    style.id = FONT_STYLE_ID;
    doc.head.append(style);
  }
  const files = dressFontFiles(look);
  // As rules, not as text: new text would drop the fonts that are there.
  for (const file of files) style.sheet?.insertRule(dressFontFace(file), style.sheet.cssRules.length);
  // A host that does not serve them must not keep the tile quiet for good.
  const late = new Promise<void>((done) => setTimeout(done, 3000));
  // Inter is the panel's own and may still be on its way too.
  const families = new Set(filesOf(look).map(dressFamily));
  void Promise.race([Promise.all([...families].map((family) => doc.fonts.load(`16px "${family}"`))), late]).catch(() => undefined).then(() => {
    fonts.set(look.id, true);
    tell();
  });
  return false;
}
