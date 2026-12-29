// The styles in short, for what must be known before the styles themselves have
// come (`load.ts`): their names, whether a page is bright, and the inks of a
// plain button tile. `dresses.json` is the table of record: a test holds this
// list to it.

import type { WatchPage, WatchPageTile } from "../../model.js";

/** What a tile and a page keep it under, and a tile's word for the app's own
 * look on a dressed page. */
export const DRESS_KEY = "dress";
export const DRESS_NONE = "none";

export interface LiveDressEntry {
  id: string;
  /** People read it. */
  name: string;
  /** A page or a tile can take it. The others stay for those that have one. */
  offered: boolean;
  /** Dark words on a tile, and on the page. */
  isLight: boolean;
  pageIsLight: boolean;
  /** The corners in points, [iPhone, watch]. */
  radius: readonly [number, number];
  /** The first color of each part. */
  colors: Readonly<Record<"ground" | "page" | "ink" | "soft" | "plate" | "fill" | "knob" | "onKnob", string>>;
}

const OFFERED: ReadonlySet<string> = new Set(["paper", "ink", "neon", "lcd"]);

const entry = (id: string, name: string, isLight: boolean, pageIsLight: boolean, phone: number, watch: number, colors: string): LiveDressEntry => {
  const [ground, page, ink, soft, plate, fill, knob, onKnob] = colors.split(" ").map((c) => `#${c}`) as [string, string, string, string, string, string, string, string];
  return { id, name, offered: OFFERED.has(id), isLight, pageIsLight, radius: [phone, watch], colors: { ground, page, ink, soft, plate, fill, knob, onKnob } };
};

/** In the table's order. */
export const LIVE_DRESS_LIST: readonly LiveDressEntry[] = [
  entry("paper", "Paper", true, true, 7, 7, "f8efde ddd0b6 222c3f 5a5546 e9dcc2 222c3f e0634a 5c1006"),
  entry("ink", "Ink", false, false, 22, 16, "000000 000000 ffffff 9c9c9c 262626 ffffff 000000 ffffff"),
  entry("brass", "Brass and wood", false, false, 13, 11, "53301a 1b0e07 f2d798 f0ddb6 2b170c ffefba fff3c9 3a240a"),
  entry("porcelain", "Porcelain", true, true, 27, 20, "fbfcfd c9d2df 1b3f9c 3c5796 dbe3f0 5d83d6 ffffff 1b3f9c"),
  entry("linen", "Indigo linen", false, false, 15, 13, "1b2b50 0e182f f6f1e4 cbd5ea 101b36 f6f1e4 fff8e8 33528f"),
  entry("marble", "Marble", false, false, 6, 6, "0b2d23 04120d f0d79d e3ddc4 061a13 c99a45 fffbe8 4a2f0b"),
  entry("lacquer", "Lacquer", false, false, 18, 15, "241410 080404 ecc879 dcc08a 2a1611 d9a74b fff7d8 3b1c08"),
  entry("neon", "Neon", false, false, 22, 16, "1f1716 0d0a0b e9dfd6 b3a69d 2b2221 ffb23e 120c0d c6fbdc"),
  entry("pixel", "Pixel", false, false, 21, 12, "15112c 0f0b26 fff1cf b9aee0 2c2450 7fe8c0 4fd898 17302a"),
  entry("glass", "Stained glass", true, false, 22, 16, "f1e3bf 15120f 2b1d12 4a3626 e2d2a8 f7a51f 1f9d55 fff8e6"),
  entry("bigtype", "Big type", true, false, 22, 16, "e9dfcc 121110 1d1a16 1d1a16 d3c6ac 1d1a16 d5f3b8 0c5b3b"),
  entry("toy", "Wooden toy", true, true, 22, 16, "ecc78f cfa269 3d2513 5c3d1e e0b87f e4312b 1c9d5b fff8ea"),
  entry("lcd", "Pocket LCD", true, false, 22, 16, "c6ccb2 2b2c2c 1a2018 1a2018 a9b294 1a2018 1a2018 c0c7ab"),
  entry("blueprint", "Blueprint", false, false, 22, 16, "124289 0d3470 eef5ff a9c8f5 0d3470 eef5ff 124289 eef5ff"),
];

const BY_ID = new Map(LIVE_DRESS_LIST.map((one) => [one.id, one]));

/** The style of an id; undefined for none, and for one this build does not
 * know, which then draws the app's own and is kept. */
export const liveDressEntry = (id: unknown): LiveDressEntry | undefined => (typeof id === "string" ? BY_ID.get(id) : undefined);

/** The styles to pick from. The one that is worn already (`now`) is in the list
 * too, whichever it is. */
export const offeredDresses = (now?: unknown): readonly LiveDressEntry[] => LIVE_DRESS_LIST.filter((one) => one.offered || one.id === now);

/** What a page wears. */
export const pageDress = (page: WatchPage | undefined): LiveDressEntry | undefined => liveDressEntry(page?.[DRESS_KEY]);

/** A copy of a tile of `source`, on `target`, in the style it had: written on
 * the tile where the two pages have not the same. */
export function keepTileDress(copy: WatchPageTile, source: WatchPage, target: WatchPage): WatchPageTile {
  const worn = (page: WatchPage) => (typeof page[DRESS_KEY] === "string" && page[DRESS_KEY] !== "" ? page[DRESS_KEY] : DRESS_NONE);
  return copy[DRESS_KEY] !== undefined || worn(source) === worn(target) ? copy : { ...copy, [DRESS_KEY]: worn(source) };
}

/** What a tile wears: its own, else its page's. */
export function tileDress(tile: WatchPageTile, page: WatchPage | undefined): LiveDressEntry | undefined {
  const own = tile[DRESS_KEY];
  if (own === DRESS_NONE) return undefined;
  return liveDressEntry(own) ?? pageDress(page);
}
