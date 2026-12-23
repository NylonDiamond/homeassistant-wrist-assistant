// A page's looks on three levels: this tile, all tiles of its kind, the whole
// page. The panel's reading of them: which group a tile is in, and each tile
// with the values its layers give it, for the pictures and for a tile that
// goes to another page.
//
//   page: "styles": { "page": { "color": "#5b8def" }, "kinds": { "light": {...} } }
//   tile: "own": ["color"]
//
// Home Assistant resolves the same for the devices (`page_styles.py`) and the
// iPhone's editor for its canvas. The table is `page-styles.json`, the cases
// all three read are in `test/fixtures-pages/styles`, and the rules in words
// are in that folder's README. Pure: nothing given is ever changed.

import table from "./page-styles.json";
import { type WatchPage, type WatchPageTile, isJsonObject, tileEntityId, tileKind } from "./model.js";

/** The page key that holds the layers, and the tile key that names what a
 * tile keeps for itself. A device never sees either. */
export const PAGE_STYLES_KEY = "styles";
export const TILE_OWN_KEY = "own";

interface StyleKey { type: string; required?: boolean; default?: unknown; kindOnly?: boolean }
type Layer = Readonly<Record<string, unknown>>;

/** Every key a layer can hold, in the table's order. */
export const PAGE_STYLE_KEYS = table.keys as Readonly<Record<string, StyleKey>>;

const GROUP_OF: ReadonlyMap<string, string> = new Map(Object.entries(table.groups).flatMap(([group, kinds]) => kinds.map((kind): [string, string] => [kind, group])));
const BUNDLE_OF: ReadonlyMap<string, readonly string[]> = new Map(Object.values(table.bundles).flatMap((keys) => keys.map((key): [string, readonly string[]] => [key, keys])));
const { speaker: SPEAKER, noParts: NO_PARTS } = table;

/** The keys that move together with `key`, itself with them. */
export function styleBundle(key: string): readonly string[] {
  return BUNDLE_OF.get(key) ?? [key];
}

/** The group "All lights" means for a tile, or undefined for one with no
 * parts of its own (a template, a designer tile, a header, a spacer, a
 * camera's picture), which follows no layer. */
export function tileStyleGroup(tile: WatchPageTile): string | undefined {
  const kind = tileKind(tileEntityId(tile));
  if (kind === "" || NO_PARTS.kinds.includes(kind)) return undefined;
  if (NO_PARTS.picture.kinds.includes(kind) && tile[NO_PARTS.picture.key] === NO_PARTS.picture.value) return undefined;
  const group = GROUP_OF.get(kind) ?? kind;
  // The tile's own control, never a layer's: a layer that could move a tile
  // to another group would be read from there next.
  return group === SPEAKER.of && tile[SPEAKER.key] === SPEAKER.value ? SPEAKER.group : group;
}

function layersOf(page: WatchPage): { whole: Layer; kinds: Layer } {
  const styles = page[PAGE_STYLES_KEY];
  if (!isJsonObject(styles)) return { whole: {}, kinds: {} };
  return { whole: isJsonObject(styles.page) ? styles.page : {}, kinds: isJsonObject(styles.kinds) ? styles.kinds : {} };
}

/** The keys a tile keeps for itself, as its `own` lists them. */
export function tileOwnKeys(tile: WatchPageTile): string[] {
  const own = tile[TILE_OWN_KEY];
  return Array.isArray(own) ? own.filter((key): key is string => typeof key === "string") : [];
}

/** One tile of `page` as a device gets it: with the values its layers give
 * it, and no `own`. */
export function resolveTileStyles(tile: WatchPageTile, page: WatchPage): WatchPageTile {
  const { [TILE_OWN_KEY]: _own, ...held } = tile;
  const out: Record<string, unknown> = held;
  const group = tileStyleGroup(tile);
  if (group === undefined) return out as WatchPageTile;
  const { whole, kinds } = layersOf(page);
  const layer = Object.hasOwn(kinds, group) && isJsonObject(kinds[group]) ? kinds[group] : {};
  const own = new Set(tileOwnKeys(tile));
  for (const [key, spec] of Object.entries(PAGE_STYLE_KEYS)) {
    if (own.has(key)) continue;
    const from = Object.hasOwn(layer, key) ? layer : spec.kindOnly !== true && Object.hasOwn(whole, key) ? whole : undefined;
    if (from === undefined) continue;
    // `null` is the key's default: written where the apps need the key, else
    // taken out.
    const value = from[key] ?? (spec.required === true ? spec.default : undefined);
    if (value === undefined) delete out[key];
    else out[key] = structuredClone(value);
  }
  return out as WatchPageTile;
}

/** Resolved pages by the page they are of, so a list that draws on every
 * state change works each out once. A page is never changed in place. */
const resolved = new WeakMap<WatchPage, WatchPage>();

/** The page as a device gets it, with no `styles` and no `own`. The page
 * itself when it has neither. */
export function resolvePageStyles(page: WatchPage): WatchPage {
  const held = resolved.get(page);
  if (held !== undefined) return held;
  const made = resolvePage(page);
  if (made !== page) resolved.set(page, made);
  return made;
}

function resolvePage(page: WatchPage): WatchPage {
  const items = Array.isArray(page.items) ? page.items : undefined;
  if (!(PAGE_STYLES_KEY in page) && items?.some((t) => isJsonObject(t) && TILE_OWN_KEY in t) !== true) return page;
  const { [PAGE_STYLES_KEY]: _styles, ...rest } = page;
  if (items === undefined) return rest as WatchPage;
  return { ...rest, items: items.map((t) => (isJsonObject(t) ? resolveTileStyles(t as WatchPageTile, page) : t)) } as WatchPage;
}

/** A tile that looks like `tile` does and stays so on `page`: every key that
 * page's layers would change is named in its `own`, with the ones that move
 * together with it. `tile` is one with no layers of its own (`resolveTileStyles`). */
export function keepTileLook(tile: WatchPageTile, page: WatchPage): WatchPageTile {
  const { [TILE_OWN_KEY]: _own, ...plain } = tile;
  const read = (from: WatchPageTile, key: string) => JSON.stringify(from[key] ?? PAGE_STYLE_KEYS[key]!.default ?? null);
  const there = resolveTileStyles(plain as WatchPageTile, page);
  const moved = new Set(Object.keys(PAGE_STYLE_KEYS).filter((key) => read(there, key) !== read(plain as WatchPageTile, key)).flatMap(styleBundle));
  if (moved.size === 0) return plain as WatchPageTile;
  return { ...plain, [TILE_OWN_KEY]: Object.keys(PAGE_STYLE_KEYS).filter((key) => moved.has(key)) } as WatchPageTile;
}
