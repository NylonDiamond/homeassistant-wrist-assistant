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
import { type WatchPage, type WatchPageTile, type WatchPagesDocument, isJsonObject, isSmartWatchPage, tileEntityId, tileKind } from "./model.js";
import { withField } from "./tile-settings-model.js";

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

/** The tiles of a style group in a sentence ("lights", "on/off sensors"), as
 * the iPhone's editor says them too. */
export function styleGroupWord(group: string): string {
  const words: Readonly<Record<string, string>> = table.words;
  return Object.hasOwn(words, group) ? words[group]! : `${group.replace(/_/g, " ")} tiles`;
}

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

/** Where a tile of `page`, as the library has it, takes a key from: its kind's
 * layer, the whole page's, or its own. */
export function styleLevelOf(tile: WatchPageTile, page: WatchPage, key: string): StyleLevel {
  const group = tileStyleGroup(tile);
  if (group === undefined || tileOwnKeys(tile).includes(key)) return "tile";
  const { whole, kinds } = layersOf(page);
  const kind = kinds[group];
  return isJsonObject(kind) && Object.hasOwn(kind, key) ? "kind" : Object.hasOwn(whole, key) ? "page" : "tile";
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

// ── writing ──────────────────────────────────────────────────────────────
//
// The settings know nothing of levels. They read and edit a document whose
// tiles already have what the layers give them (`shownDocument`), and what
// they made is stored by one writer (`storeShownEdit`): it looks at which
// keys of a tile an edit changed, adds the ones that move with them, and
// writes them at the level asked for. So every setting works on every level.

/** What an edit is for: this tile (or the picked ones), every tile of its
 * kind on the page, or every tile of the page. */
export type StyleLevel = "tile" | "kind" | "page";

/** What a level's Reset puts back: the look. What a tile is under the finger,
 * what a tap does and Ask first stay, as they do in a tile's own Reset. */
export const RESET_STYLE_KEYS: readonly string[] = Object.keys(PAGE_STYLE_KEYS)
  .filter((key) => PAGE_STYLE_KEYS[key]!.kindOnly !== true && key !== "requiresConfirmation");

const shownDocuments = new WeakMap<WatchPagesDocument, WatchPagesDocument>();

/** The document with every page as a device gets it: what the editor draws
 * and what the settings read. The document itself when no page has a layer
 * or a tile of its own keys. The same one each time for the same document. */
export function shownDocument(document: WatchPagesDocument): WatchPagesDocument {
  const held = shownDocuments.get(document);
  if (held !== undefined) return held;
  const pages = document.pages;
  let made = document;
  if (Array.isArray(pages)) {
    const next = pages.map((p: unknown) => (isJsonObject(p) ? resolvePageStyles(p as WatchPage) : p));
    if (next.some((p, i) => p !== pages[i])) made = { ...document, pages: next };
  }
  shownDocuments.set(document, made);
  // What is shown already shows itself.
  shownDocuments.set(made, made);
  return made;
}

/** One value as JSON says it, a missing key and `null` being one. */
const reading = (from: Layer, key: string): string => JSON.stringify(from[key] ?? null);

/** `keys` with the ones that move together with them, in the table's order. */
export function withStyleBundles(keys: Iterable<string>): string[] {
  const all = new Set([...keys].flatMap(styleBundle));
  return Object.keys(PAGE_STYLE_KEYS).filter((key) => all.has(key));
}

function without<T extends Record<string, unknown>>(held: T, key: string): T {
  if (!Object.hasOwn(held, key)) return held;
  const { [key]: _gone, ...rest } = held;
  return rest as T;
}

/** `held` with `key` as `from` has it, gone when it has none. */
function took<T extends Record<string, unknown>>(held: T, key: string, from: Layer): T {
  return Object.hasOwn(from, key) ? withField(held, key, structuredClone(from[key])) : without(held, key);
}

function withOwn(tile: WatchPageTile, keys: Iterable<string>): WatchPageTile {
  const all = new Set(keys);
  const own = Object.keys(PAGE_STYLE_KEYS).filter((key) => all.has(key));
  return own.length === 0 ? without(tile, TILE_OWN_KEY) : withField(tile, TILE_OWN_KEY, own);
}

/** A page with other layers; without the key once they hold nothing. */
function withLayers(page: WatchPage, whole: Layer, kinds: Readonly<Record<string, Layer>>): WatchPage {
  const some = Object.fromEntries(Object.entries(kinds).filter(([, layer]) => Object.keys(layer).length > 0));
  const styles = { ...(Object.keys(whole).length === 0 ? {} : { page: whole }), ...(Object.keys(some).length === 0 ? {} : { kinds: some }) };
  return Object.keys(styles).length === 0 ? without(page, PAGE_STYLES_KEY) : withField(page, PAGE_STYLES_KEY, styles);
}

function kindLayers(page: WatchPage): Record<string, Layer> {
  return Object.fromEntries(Object.entries(layersOf(page).kinds).filter((e): e is [string, Record<string, unknown>] => isJsonObject(e[1])));
}

/** One tile an edit changed, and the style keys it changed, whole bundles. */
interface TileChange { index: number; group: string; after: WatchPageTile; keys: string[] }

export interface StoreOptions {
  /** `held`: each key where it is set now, for an edit of the page that is not
   * about one tile's look (a theme turns the colors of every tile and layer). */
  level: StyleLevel | "held";
  /** The tile the edit was made from. Where an edit on many tiles left them
   * different (a part moved in each one's own layout), its value is the one
   * the level takes. */
  from?: string;
}

/**
 * `document` with an edit made on what it shows. `next` is what today's
 * setters made of `shownDocument(document)`. Each key of a tile they changed is
 * stored at `level`:
 *
 * - `tile`: the value and its name in the tile's `own`.
 * - `kind`: in the layer of the tile's group. The tiles of the group lose it
 *   from their `own`.
 * - `page`: in the page's layer. The kinds' layers and the tiles lose it. A key
 *   only a kind can hold goes to the group of each tile it changed on, and so
 *   does one that came out different from kind to kind (each kind's own color).
 *
 * A key no layer can hold (a name, a photo, a place) is the tile's own at every
 * level, and so is everything on an auto page and on a tile with no parts.
 */
export function storeShownEdit(document: WatchPagesDocument, next: WatchPagesDocument, options: StoreOptions): WatchPagesDocument {
  const shown = shownDocument(document);
  if (next === shown || next === document) return document;
  const stored = Array.isArray(document.pages) ? document.pages : [];
  const were = Array.isArray(shown.pages) ? shown.pages : [];
  const pages = next.pages;
  if (!Array.isArray(pages)) return next;
  return {
    ...next,
    pages: pages.map((now: unknown) => {
      const at = were.indexOf(now);
      if (at >= 0) return stored[at];
      if (!isJsonObject(now)) return now;
      const index = were.findIndex((was) => isJsonObject(was) && sameId(was.id, now.id));
      return index < 0 ? now : storePage(stored[index] as WatchPage, were[index] as WatchPage, now as WatchPage, options);
    }),
  };
}

function sameId(a: unknown, b: unknown): boolean {
  return typeof a === "string" && typeof b === "string" && a.toUpperCase() === b.toUpperCase();
}

function storePage(stored: WatchPage, was: WatchPage, now: WatchPage, options: StoreOptions): WatchPage {
  let page: WatchPage = Object.hasOwn(stored, PAGE_STYLES_KEY) ? withField(now, PAGE_STYLES_KEY, stored[PAGE_STYLES_KEY]) : { ...now };
  if (now.items === was.items) return { ...page, items: stored.items };
  if (!Array.isArray(now.items) || !Array.isArray(was.items)) return page;
  const raw = stored.items as unknown[];
  const before = was.items as unknown[];
  const smart = isSmartWatchPage(now);
  const taken = new Set<number>();
  const changes: TileChange[] = [];
  const items = now.items.map((item: unknown, index) => {
    const same = before.findIndex((t, i) => t === item && !taken.has(i));
    if (same >= 0) {
      taken.add(same);
      return raw[same];
    }
    if (!isJsonObject(item)) return item;
    const tile = item as WatchPageTile;
    const at = before.findIndex((t, i) => isJsonObject(t) && !taken.has(i) && sameId(t.id, tile.id));
    if (at < 0) return item;
    taken.add(at);
    const { held, keys } = storeTile(raw[at] as WatchPageTile, before[at] as WatchPageTile, tile, smart);
    // The group by what is stored: a layer never moves a tile to another one.
    const group = tileStyleGroup({ ...tile, [SPEAKER.key]: (raw[at] as WatchPageTile)[SPEAKER.key] });
    if (keys.length > 0 && group !== undefined) changes.push({ index, group, after: tile, keys });
    return held;
  });
  page = { ...page, items };
  if (changes.length === 0) return page;
  if (options.level === "held") return withHeldChanges(page, changes);
  return options.level === "tile" ? withTileChanges(page, changes) : withLayerChanges(page, changes, options);
}

/** A tile with what no layer can hold as the edit left it, and the style keys
 * the edit changed. */
function storeTile(stored: WatchPageTile, was: WatchPageTile, now: WatchPageTile, smart: boolean): { held: WatchPageTile; keys: string[] } {
  const changed = [...new Set([...Object.keys(was), ...Object.keys(now)])].filter((key) => reading(was, key) !== reading(now, key) || Object.hasOwn(was, key) !== Object.hasOwn(now, key));
  const styled = changed.filter((key) => Object.hasOwn(PAGE_STYLE_KEYS, key));
  let held = changed.filter((key) => !Object.hasOwn(PAGE_STYLE_KEYS, key)).reduce((tile, key) => took(tile, key, now), stored);
  const plain = smart || tileStyleGroup(now) === undefined;
  if (plain || !sameId(was.entityId, now.entityId)) {
    // Another thing on the tile brings its own icon and color. Nobody set
    // them here, so the tile follows the looks of what it is now.
    held = styled.reduce((tile, key) => took(tile, key, now), held);
    if (!plain) held = withOwn(held, tileOwnKeys(held).filter((key) => !styled.includes(key)));
    return { held, keys: [] };
  }
  return { held, keys: withStyleBundles(styled) };
}

function withTileChanges(page: WatchPage, changes: readonly TileChange[]): WatchPage {
  const items = (page.items as unknown[]).slice();
  for (const { index, after, keys } of changes) {
    const tile = keys.reduce((held, key) => took(held, key, after), items[index] as WatchPageTile);
    items[index] = withOwn(tile, [...tileOwnKeys(tile), ...keys]);
  }
  return { ...page, items };
}

/** Each changed key back where it came from: a tile that keeps it, else the
 * layer the tile follows, else the tile, with nothing marked as its own. */
function withHeldChanges(page: WatchPage, changes: readonly TileChange[]): WatchPage {
  const { whole, kinds } = { whole: { ...layersOf(page).whole } as Record<string, unknown>, kinds: kindLayers(page) as Record<string, Record<string, unknown>> };
  const items = (page.items as unknown[]).slice();
  for (const { index, group, after, keys } of changes) {
    let tile = items[index] as WatchPageTile;
    const own = tileOwnKeys(tile);
    for (const key of keys) {
      const from = own.includes(key) ? undefined : stylesFollow(page, tile, [key]);
      if (from === undefined) tile = took(tile, key, after);
      else if (from === "kind") kinds[group] = { ...kinds[group], [key]: structuredClone(after[key] ?? null) };
      else whole[key] = structuredClone(after[key] ?? null);
    }
    items[index] = tile;
  }
  return withLayers({ ...page, items }, whole, kinds);
}

function withLayerChanges(page: WatchPage, changes: readonly TileChange[], options: StoreOptions): WatchPage {
  const layers = { whole: { ...layersOf(page).whole } as Record<string, unknown>, kinds: kindLayers(page) };
  let items = (page.items as unknown[]).slice();
  const first = (of: readonly TileChange[]) => of.find((c) => sameId(c.after.id, options.from)) ?? of[0]!;
  /** `keys` off the `own` of every tile `of` says. */
  const follow = (keys: readonly string[], of: (group: string) => boolean) => {
    items = items.map((item) => {
      if (!isJsonObject(item) || !Object.hasOwn(item, TILE_OWN_KEY)) return item;
      const tile = item as WatchPageTile;
      const group = tileStyleGroup(tile);
      const own = tileOwnKeys(tile);
      if (group === undefined || !of(group) || !own.some((key) => keys.includes(key))) return item;
      return withOwn(tile, own.filter((key) => !keys.includes(key)));
    });
  };
  const values = (from: WatchPageTile, keys: readonly string[]) => Object.fromEntries(keys.map((key) => [key, structuredClone(from[key] ?? null)]));
  const units = new Map<string, string[]>();
  for (const change of changes) for (const key of change.keys) units.set(styleBundle(key)[0]!, [...styleBundle(key)]);
  for (const keys of units.values()) {
    const of = changes.filter((c) => c.keys.includes(keys[0]!));
    const spec = PAGE_STYLE_KEYS[keys[0]!]!;
    // A player made a speaker, or back, is another kind of tile, which each
    // tile says for itself (`tileStyleGroup`).
    if (keys[0] === SPEAKER.key && of.some((c) => c.group === SPEAKER.group || (c.group === SPEAKER.of && c.after[SPEAKER.key] === SPEAKER.value))) {
      items = withTileChanges({ ...page, items }, of.map((c) => ({ ...c, keys }))).items as unknown[];
      continue;
    }
    const alike = of.every((c) => keys.every((key) => reading(c.after, key) === reading(of[0]!.after, key)));
    if (options.level === "page" && spec.kindOnly !== true && (alike || spec.type === "json")) {
      Object.assign(layers.whole, values(first(of).after, keys));
      layers.kinds = Object.fromEntries(Object.entries(layers.kinds).map(([group, layer]) => [group, Object.fromEntries(Object.entries(layer).filter(([key]) => !keys.includes(key)))]));
      follow(keys, () => true);
      continue;
    }
    for (const group of new Set(of.map((c) => c.group))) {
      layers.kinds[group] = { ...layers.kinds[group], ...values(first(of.filter((c) => c.group === group)).after, keys) };
      follow(keys, (g) => g === group);
    }
  }
  return withLayers({ ...page, items }, layers.whole, layers.kinds);
}

// ── what is set where, and back ──────────────────────────────────────────

/** Which tiles of a page a level means: the ones an editor has in hand
 * (`ids`), every tile of their kinds, or all. */
export interface StyleTarget { level: StyleLevel; ids: readonly string[] }

function tilesOf(page: WatchPage): WatchPageTile[] {
  return Array.isArray(page.items) ? page.items.filter((t): t is WatchPageTile => isJsonObject(t)) : [];
}

const isOneOf = (tile: WatchPageTile, ids: readonly string[]): boolean => ids.some((id) => sameId(id, tile.id));

function groupsOf(page: WatchPage, ids: readonly string[]): Set<string> {
  return new Set(tilesOf(page).filter((t) => isOneOf(t, ids)).flatMap((t) => tileStyleGroup(t) ?? []));
}

/** The ids of the tiles a change at a level reaches, in the page's order: the
 * ones in hand, or every tile of their kinds, or every tile with parts. */
export function styleTargetIds(page: WatchPage, target: StyleTarget): string[] {
  const groups = target.level === "kind" ? groupsOf(page, target.ids) : undefined;
  return tilesOf(page).filter((tile) => {
    if (target.level === "tile") return isOneOf(tile, target.ids);
    const group = tileStyleGroup(tile);
    return group !== undefined && (groups === undefined || groups.has(group));
  }).flatMap((tile) => (typeof tile.id === "string" ? [tile.id] : []));
}

/** The keys set at this very level, of `keys` or of all: named in a tile's
 * `own`, or held by the layer. `page` is one as the library has it. */
export function stylesSetHere(page: WatchPage, target: StyleTarget, keys?: readonly string[]): string[] {
  const { whole, kinds } = layersOf(page);
  const from = target.level === "page" ? [Object.keys(whole)]
    : target.level === "kind" ? [...groupsOf(page, target.ids)].map((group) => (isJsonObject(kinds[group]) ? Object.keys(kinds[group]) : []))
    : tilesOf(page).filter((t) => isOneOf(t, target.ids) && tileStyleGroup(t) !== undefined).map(tileOwnKeys);
  const here = new Set(from.flat());
  return (keys ?? Object.keys(PAGE_STYLE_KEYS)).filter((key) => here.has(key));
}

/** The nearest wider level that sets one of `keys` for a tile, or undefined
 * when none does. */
export function stylesFollow(page: WatchPage, tile: WatchPageTile, keys: readonly string[]): "kind" | "page" | undefined {
  const group = tileStyleGroup(tile);
  if (group === undefined) return undefined;
  const { whole, kinds } = layersOf(page);
  const layer = kinds[group];
  if (isJsonObject(layer) && keys.some((key) => Object.hasOwn(layer, key))) return "kind";
  return keys.some((key) => PAGE_STYLE_KEYS[key]?.kindOnly !== true && Object.hasOwn(whole, key)) ? "page" : undefined;
}

/** Other layers and tiles for the page `pageId` of a document, as the library
 * holds it. */
function onPage(document: WatchPagesDocument, pageId: string, change: (page: WatchPage) => WatchPage): WatchPagesDocument {
  if (!Array.isArray(document.pages)) return document;
  let changed = false;
  const pages = document.pages.map((p: unknown) => {
    if (!isJsonObject(p) || !sameId(p.id, pageId)) return p;
    const next = change(p as WatchPage);
    if (next !== p) changed = true;
    return next;
  });
  return changed ? { ...document, pages } : document;
}

/** What a key goes back to on one tile where no level sets it: its own words
 * of the caller (a kind's color and icon), else the key's default. */
export type StyleFallback = (tile: WatchPageTile) => Readonly<Record<string, unknown>>;

/**
 * Take `keys` off a level, so its tiles follow the next wider one again: out of
 * the `own` of the tiles in hand, out of their kinds' layers, or out of the
 * page's. Where nothing wider sets a key, a tile that has it from here goes
 * back to its default, since the value it was made with is no longer shown
 * anywhere.
 */
export function followStyles(document: WatchPagesDocument, pageId: string, target: StyleTarget, keys: readonly string[], fallback?: StyleFallback): WatchPagesDocument {
  const all = withStyleBundles(keys);
  return onPage(document, pageId, (page) => {
    const here = stylesSetHere(page, target, all);
    if (here.length === 0) return page;
    const groups = target.level === "kind" ? groupsOf(page, target.ids) : undefined;
    const { whole } = layersOf(page);
    const less = (layer: Layer) => Object.fromEntries(Object.entries(layer).filter(([key]) => !here.includes(key)));
    const kinds = Object.fromEntries(Object.entries(kindLayers(page)).map(([group, layer]) => [group, groups?.has(group) === true ? less(layer) : layer]));
    const next = target.level === "tile" ? page : withLayers(page, target.level === "page" ? less(whole) : whole, kinds);
    const items = (page.items as unknown[]).map((item) => {
      if (!isJsonObject(item)) return item;
      const tile = item as WatchPageTile;
      const group = tileStyleGroup(tile);
      if (group === undefined || (target.level === "tile" ? !isOneOf(tile, target.ids) : groups !== undefined && !groups.has(group))) return item;
      const own = tileOwnKeys(tile);
      const freed = target.level === "tile" ? here.filter((key) => own.includes(key)) : here.filter((key) => !own.includes(key));
      if (freed.length === 0) return item;
      const back = fallback?.(tile) ?? {};
      let held = target.level === "tile" ? withOwn(tile, own.filter((key) => !freed.includes(key))) : tile;
      for (const key of freed) {
        if (stylesFollow(next, held, [key]) !== undefined) continue;
        const spec = PAGE_STYLE_KEYS[key]!;
        held = took(held, key, Object.hasOwn(back, key) ? back : spec.required === true ? { [key]: spec.default } : {});
      }
      return held;
    });
    return { ...next, items };
  });
}

/** Take `keys` off a level and every narrower one, with the tiles' own values
 * left under them: the second half of a Reset, after the tiles' defaults are
 * written. */
export function forgetStyles(document: WatchPagesDocument, pageId: string, target: StyleTarget, keys: readonly string[]): WatchPagesDocument {
  const all = withStyleBundles(keys);
  return onPage(document, pageId, (page) => {
    const ids = styleTargetIds(page, target);
    const groups = target.level === "kind" ? groupsOf(page, target.ids) : undefined;
    const less = (layer: Layer) => Object.fromEntries(Object.entries(layer).filter(([key]) => !all.includes(key)));
    const kinds = target.level === "tile" ? kindLayers(page)
      : Object.fromEntries(Object.entries(kindLayers(page)).map(([group, layer]) => [group, groups === undefined || groups.has(group) ? less(layer) : layer]));
    const { whole } = layersOf(page);
    const items = Array.isArray(page.items) ? page.items.map((item: unknown) => {
      if (!isJsonObject(item) || !Object.hasOwn(item, TILE_OWN_KEY) || !isOneOf(item as WatchPageTile, ids)) return item;
      return withOwn(item as WatchPageTile, tileOwnKeys(item as WatchPageTile).filter((key) => !all.includes(key)));
    }) : page.items;
    return withLayers({ ...page, items }, target.level === "page" ? less(whole) : whole, kinds);
  });
}

/** What a change on a wider level took away: the keys a tile, or a kind, had
 * of its own with another value than the one it has now. */
export interface LostStyles {
  tiles: { id: string; keys: string[] }[];
  kinds: { group: string; keys: string[] }[];
}

/** What went between two documents of one edit, on page `pageId`. Undefined
 * when nothing looks different for it. */
export function lostStyles(before: WatchPagesDocument, after: WatchPagesDocument, pageId: string): LostStyles | undefined {
  const find = (document: WatchPagesDocument) => (Array.isArray(document.pages) ? document.pages.find((p: unknown): p is WatchPage => isJsonObject(p) && sameId(p.id, pageId)) : undefined);
  const was = find(before);
  const now = find(after);
  if (was === undefined || now === undefined) return undefined;
  const wasKinds = kindLayers(was);
  const nowKinds = kindLayers(now);
  const nowWhole = layersOf(now).whole;
  const kinds = Object.entries(wasKinds).flatMap(([group, layer]) => {
    const keys = Object.keys(layer).filter((key) => !Object.hasOwn(nowKinds[group] ?? {}, key) && Object.hasOwn(nowWhole, key) && reading(layer, key) !== reading(nowWhole, key));
    return keys.length === 0 || !tilesOf(now).some((t) => tileStyleGroup(t) === group) ? [] : [{ group, keys: withStyleBundles(keys) }];
  });
  const tiles = tilesOf(was).flatMap((tile) => {
    const kept = tilesOf(now).find((t) => sameId(t.id, tile.id));
    if (kept === undefined || typeof tile.id !== "string") return [];
    const left = new Set(tileOwnKeys(kept));
    const shown = resolveTileStyles(kept, now);
    const keys = tileOwnKeys(tile).filter((key) => !left.has(key) && stylesFollow(now, kept, [key]) !== undefined && !readsSame(tile, shown, key));
    return keys.length === 0 ? [] : [{ id: tile.id, keys: withStyleBundles(keys) }];
  });
  return tiles.length === 0 && kinds.length === 0 ? undefined : { tiles, kinds };
}

/** Whether two tiles draw one key the same: a missing key is its default. */
function readsSame(a: WatchPageTile, b: WatchPageTile, key: string): boolean {
  const read = (tile: WatchPageTile) => JSON.stringify(tile[key] ?? PAGE_STYLE_KEYS[key]?.default ?? null);
  return read(a) === read(b);
}

/** Give back what a wider change took ("Keep it"): `after` with each lost key
 * as `before` had it, on the tile or the kind it was on. */
export function keepLostStyles(after: WatchPagesDocument, before: WatchPagesDocument, pageId: string, lost: LostStyles): WatchPagesDocument {
  const was = Array.isArray(before.pages) ? before.pages.find((p: unknown): p is WatchPage => isJsonObject(p) && sameId(p.id, pageId)) : undefined;
  if (was === undefined) return after;
  const wasKinds = kindLayers(was);
  return onPage(after, pageId, (page) => {
    const kinds = kindLayers(page);
    for (const { group, keys } of lost.kinds) {
      kinds[group] = { ...kinds[group], ...Object.fromEntries(keys.filter((key) => Object.hasOwn(wasKinds[group] ?? {}, key)).map((key) => [key, wasKinds[group]![key]])) };
    }
    const items = (page.items as unknown[]).map((item) => {
      const back = isJsonObject(item) ? lost.tiles.find((t) => sameId(t.id, item.id)) : undefined;
      const from = back === undefined ? undefined : tilesOf(was).find((t) => sameId(t.id, back.id));
      if (back === undefined || from === undefined) return item;
      const tile = back.keys.reduce((held, key) => took(held, key, from), item as WatchPageTile);
      return withOwn(tile, [...tileOwnKeys(tile), ...back.keys]);
    });
    return withLayers({ ...page, items }, layersOf(page).whole, kinds);
  });
}

// ── a look of the whole page ─────────────────────────────────────────────

/** Layer values to write: a value, `null` for the key's default, or undefined
 * to take the key off. */
export interface LayerValues {
  page: Readonly<Record<string, unknown>>;
  kinds: Readonly<Record<string, Readonly<Record<string, unknown>>>>;
}

/**
 * `page` with layers of its own and each tile as `target` wants it. The tiles
 * follow the layers for the keys written, and one that has to differ keeps the
 * key for itself, so a tile added later comes out like the rest. A key a tile
 * had for itself and that does not change stays so. `target` gives
 * a tile's wanted value of each key, read from the tile as it is shown.
 */
export function withPageLayers(page: WatchPage, values: LayerValues, keys: readonly string[], target: (shown: WatchPageTile, stored: WatchPageTile) => WatchPageTile): WatchPage {
  if (!Array.isArray(page.items) || isSmartWatchPage(page)) return page;
  const merge = (held: Layer, next: Layer) => {
    const out: Record<string, unknown> = { ...held };
    for (const [key, value] of Object.entries(next)) {
      if (value === undefined) delete out[key];
      else out[key] = structuredClone(value);
    }
    return out;
  };
  const kinds: Record<string, Layer> = kindLayers(page);
  for (const [group, next] of Object.entries(values.kinds)) kinds[group] = merge(kinds[group] ?? {}, next);
  const layered = withLayers(page, merge(layersOf(page).whole, values.page), kinds);
  const all = withStyleBundles(keys);
  const items = page.items.map((item: unknown) => {
    if (!isJsonObject(item) || tileStyleGroup(item as WatchPageTile) === undefined) return item;
    const tile = item as WatchPageTile;
    const shown = resolveTileStyles(tile, page);
    const wanted = target(shown, tile);
    // What a person set on this one tile stays its own where the look leaves
    // it as it was: a change of its kind later still offers to keep it.
    const stays = (key: string) => !all.includes(key) || withStyleBundles([key]).every((k) => readsSame(wanted, shown, k));
    const plain = withOwn(all.reduce((held, key) => took(held, key, wanted), tile), tileOwnKeys(tile).filter(stays));
    const drawn = resolveTileStyles(plain, layered);
    const differs = all.filter((key) => !readsSame(drawn, wanted, key));
    return differs.length === 0 ? plain : withOwn(plain, [...tileOwnKeys(plain), ...withStyleBundles(differs)]);
  });
  return { ...layered, items };
}
