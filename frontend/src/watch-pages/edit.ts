// Every page and tile edit of the watch page editor, without any drawing.
//
// Each edit takes the raw document and returns a new one. Only the objects on
// the path to the change are new (the document, `pages`, the page, its
// `items` or `groups`, the tiles that moved); every other object is the very
// one that came in, and every key the panel does not know goes back exactly
// as it was read. An edit that changes nothing returns the document it was
// given, so a caller can tell by reference.
//
// Where tiles go when one is moved, sized or added is the moving rules' work
// (`page-moves.ts`, `page-moving.ts`); this file writes the places they give
// (`setWatchTilePlaces`) and keeps the page's groups whole. Where the panel
// does more than the phone, the doc comment says so.
//
// System pages are never listed, counted, moved or edited, and keep their
// place in `pages`. Smart pages have no tile edits. Ids are compared without
// regard to case and written in upper case.
//
// Plan: app repo docs/pages_in_home_assistant_step3.md, "3b build contract".

import { pageColumns } from "../page-kind.js";
import pageKeys from "./page-keys.json";
import {
  type JsonObject,
  type WatchPage,
  type WatchPageTile,
  type WatchPagesDocument,
  WATCH_GRID_COLUMNS,
  isJsonObject,
  isPictureWatchPage,
  isSmartWatchPage,
  isSystemWatchPage,
  tileEntityId,
  tileGeometry,
  tileKind,
  watchPagesOf,
} from "./model.js";

/** No edit puts a tile's bottom past this row, and the editor draws no more
 * rows than this: the phone's editor stops here too (`maxRenderableRows`),
 * and a bigger number would soon pass the phone's `Int` and hang every loop
 * over cells. A tile stored deeper is read, drawn clamped, resized back and
 * deleted; an edit that would leave any tile it moves past this row is
 * refused, never clamped. */
export const WATCH_EDITOR_MAX_ROWS = 200;

// ── ids ──────────────────────────────────────────────────────────────────

/** Makes a new id. Whatever it returns is written in upper case. */
export type WatchIdGenerator = () => string;

export interface WatchEditOptions {
  /** Where new ids come from. Defaults to `randomWatchId`. */
  newId?: WatchIdGenerator;
}

/**
 * A random version 4 UUID. `crypto.randomUUID` exists only in a secure
 * context, and a Home Assistant reached over plain http is not one, so there
 * the id is built from `crypto.getRandomValues`, which every context has.
 */
export function randomWatchId(): string {
  const c = globalThis.crypto;
  if (typeof c?.randomUUID === "function") return c.randomUUID();
  const bytes = new Uint8Array(16);
  c.getRandomValues(bytes);
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function newIdFrom(options: WatchEditOptions | undefined): string {
  const make = options?.newId ?? randomWatchId;
  return make().toUpperCase();
}

/** An id as it is compared: upper case, or undefined when it is not a
 * string or is empty. */
function idKey(value: unknown): string | undefined {
  return typeof value === "string" && value !== "" ? value.toUpperCase() : undefined;
}

/** Whether two ids are the same id, without regard to case. Two missing ids
 * are not the same id. */
export function sameWatchId(a: unknown, b: unknown): boolean {
  const ka = idKey(a);
  return ka !== undefined && ka === idKey(b);
}

// ── pages ────────────────────────────────────────────────────────────────

interface PageSlot {
  pages: unknown[];
  index: number;
  page: WatchPage;
}

/** The first page with this id, system pages included, with its place. */
function pageSlot(document: WatchPagesDocument, pageId: string): PageSlot | undefined {
  const pages = document.pages;
  const want = idKey(pageId);
  if (!Array.isArray(pages) || want === undefined) return undefined;
  const index = pages.findIndex((p) => isJsonObject(p) && idKey(p.id) === want);
  return index < 0 ? undefined : { pages, index, page: pages[index] as WatchPage };
}

/** A page the page list may edit: found, and not a system page. */
function listedSlot(document: WatchPagesDocument, pageId: string): PageSlot | undefined {
  const slot = pageSlot(document, pageId);
  return slot === undefined || isSystemWatchPage(slot.page) ? undefined : slot;
}

/** A page whose tiles may be edited: listed, and not a smart page or a map
 * page (whose one Home map tile is changed only through the page's Map
 * card, and never moved, resized or removed). */
function tileSlot(document: WatchPagesDocument, pageId: string): PageSlot | undefined {
  const slot = listedSlot(document, pageId);
  return slot === undefined || isSmartWatchPage(slot.page) || isPictureWatchPage(slot.page) ? undefined : slot;
}

/** The document with one page replaced, or the document itself when the
 * page is the one already there. */
function withPage(document: WatchPagesDocument, slot: PageSlot, page: WatchPage): WatchPagesDocument {
  if (page === slot.page) return document;
  const pages = slot.pages.slice();
  pages[slot.index] = page;
  return { ...document, pages };
}

/** The pages a person sees and edits, in watch order: every page but the
 * system pages. Indexes into this list are what the page list shows. */
export function listedWatchPages(document: WatchPagesDocument): WatchPage[] {
  return watchPagesOf(document).filter((p) => !isSystemWatchPage(p));
}

/** The listed page with this id, without regard to case. */
export function findWatchPage(document: WatchPagesDocument, pageId: string): WatchPage | undefined {
  return listedSlot(document, pageId)?.page;
}

const SWIFT_INT_MIN = -(2n ** 63n);
const SWIFT_INT_MAX = 2n ** 63n - 1n;

/** Swift's `Int(text)` on the phone, a 64 bit integer: ASCII digits after an
 * optional sign, nothing else, and nothing outside the 64 bit range. A
 * `bigint`, so a number past 2^53 keeps every digit. */
function swiftInt(text: string): bigint | undefined {
  if (!/^[+-]?[0-9]+$/.test(text)) return undefined;
  const n = BigInt(text);
  return n < SWIFT_INT_MIN || n > SWIFT_INT_MAX ? undefined : n;
}

/**
 * The name a new page gets: `New Page N`, N one more than the highest N among
 * listed pages named exactly `New Page` (which counts as 1) or `New Page `
 * and a number Swift's `Int` reads, else 1. As on the phone, the number may
 * carry a sign (`New Page -3` counts as -3, `New Page +7` as 7). Past the
 * largest 64 bit number the phone would stop with an overflow; the panel
 * writes the next number in full, which the phone then reads as no number.
 */
export function newWatchPageName(document: WatchPagesDocument): string {
  let highest: bigint | undefined;
  for (const page of listedWatchPages(document)) {
    const name = page.name;
    if (typeof name !== "string") continue;
    let n: bigint | undefined;
    if (name === "New Page") n = 1n;
    else if (name.startsWith("New Page ")) n = swiftInt(name.slice("New Page ".length));
    if (n !== undefined && (highest === undefined || n > highest)) highest = n;
  }
  return `New Page ${(highest ?? 0n) + 1n}`;
}

interface PageKeySpec {
  fresh?: boolean;
  new?: unknown;
  default?: unknown;
}

const PAGE_KEYS: Readonly<Record<string, PageKeySpec>> = (
  pageKeys as unknown as { types: { page: { keys: Record<string, PageKeySpec> } } }
).types.page.keys;

/**
 * A new, empty page as the phone writes one: every key marked `fresh` in the
 * `page` type of `page-keys.json`, each with its `new` value, else its
 * `default`, plus `id` (upper case) and `name`. Keys come in sorted order, as
 * the phone encodes them, so the JSON is the phone's to the byte.
 */
export function newWatchPage(id: string, name: string): WatchPage {
  const fields: JsonObject = { id: id.toUpperCase(), name };
  for (const [key, spec] of Object.entries(PAGE_KEYS)) {
    if (spec.fresh !== true || key === "id" || key === "name") continue;
    if (Object.hasOwn(spec, "new")) fields[key] = structuredClone(spec.new);
    else if (Object.hasOwn(spec, "default")) fields[key] = structuredClone(spec.default);
  }
  const sorted: JsonObject = {};
  for (const key of Object.keys(fields).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))) sorted[key] = fields[key];
  return sorted;
}

/** Rename a listed page to the trimmed name. A blank name, or the name it
 * already has, changes nothing. (The phone does not trim.) */
export function setWatchPageName(document: WatchPagesDocument, pageId: string, name: string): WatchPagesDocument {
  const clean = name.trim();
  const slot = listedSlot(document, pageId);
  if (slot === undefined || clean === "" || slot.page.name === clean) return document;
  return withPage(document, slot, { ...slot.page, name: clean });
}

/** Hide or show a listed page (`isHidden`). An absent key reads as shown. */
export function setWatchPageHidden(document: WatchPagesDocument, pageId: string, hidden: boolean): WatchPagesDocument {
  const slot = listedSlot(document, pageId);
  if (slot === undefined || (slot.page.isHidden === true) === hidden) return document;
  return withPage(document, slot, { ...slot.page, isHidden: hidden });
}

// ── tile geometry ────────────────────────────────────────────────────────

/** A grid cell. */
export interface WatchCell {
  row: number;
  col: number;
}

/** A tile's place and size in grid units. */
export interface WatchRect {
  col: number;
  row: number;
  colSpan: number;
  rowSpan: number;
}

/**
 * Where the editor takes a tile to be: `tileGeometry`, then clamped the way
 * the phone clamps every tile when it loads a document (`colSpan` 1 to 12,
 * `gridCol` 0 to `12 - colSpan`, `rowSpan` and `gridRow` from 1 and 0). The
 * tile of an iPad page is read with that page's columns (`tileRectIn`).
 */
export function watchTileRect(tile: WatchPageTile): WatchRect {
  return tileRectIn(tile, WATCH_GRID_COLUMNS);
}

/** `watchTileRect` on a page of `columns` (`pageColumns`). */
export function tileRectIn(tile: WatchPageTile, columns: number): WatchRect {
  const g = tileGeometry(tile);
  const colSpan = Math.min(columns, g.colSpan);
  return { col: Math.min(g.col, columns - colSpan), row: g.row, colSpan, rowSpan: g.rowSpan };
}

function overlaps(a: WatchRect, b: WatchRect): boolean {
  return a.row < b.row + b.rowSpan && a.row + a.rowSpan > b.row && a.col < b.col + b.colSpan && a.col + a.colSpan > b.col;
}

/** One tile while an edit works on it. `key` is its id key, or a key of its
 * own for a tile with no id, so it never equals another tile's. */
interface WorkTile extends WatchRect {
  key: string;
  /** Its place in the page's `items`. */
  index: number;
  tile: WatchPageTile;
  read: WatchRect;
  groupId: string | undefined;
  groupIdChanged: boolean;
}

/** An edit at work on a page. */
interface Work {
  page: WatchPage;
  items: unknown[];
  tiles: WorkTile[];
  removed: Set<number>;
  groups: unknown[] | undefined;
  groupsChanged: boolean;
}

function workTilesOf(page: WatchPage): WatchPageTile[] {
  return Array.isArray(page.items) ? page.items.filter(isJsonObject) : [];
}

function openWork(page: WatchPage): Work {
  const items = Array.isArray(page.items) ? page.items : [];
  const columns = pageColumns(page);
  const tiles: WorkTile[] = [];
  items.forEach((raw, index) => {
    if (!isJsonObject(raw)) return;
    const read = tileRectIn(raw, columns);
    tiles.push({
      ...read,
      read,
      key: idKey(raw.id) ?? `\u0000${index}`,
      index,
      tile: raw,
      groupId: idKey(raw.groupId),
      groupIdChanged: false,
    });
  });
  return {
    page,
    items,
    tiles,
    removed: new Set(),
    groups: Array.isArray(page.groups) ? page.groups.slice() : undefined,
    groupsChanged: false,
  };
}

function moved(t: WorkTile): boolean {
  return t.col !== t.read.col || t.row !== t.read.row || t.colSpan !== t.read.colSpan || t.rowSpan !== t.read.rowSpan;
}

/** The page with the work written back: a tile that moved gets all four
 * geometry keys, a tile whose group changed gets `groupId` set or removed,
 * a tile taken out is gone. The page itself when nothing changed. */
function closeWork(work: Work): WatchPage {
  const byIndex = new Map(work.tiles.map((t) => [t.index, t]));
  let itemsChanged = work.removed.size > 0;
  const items: unknown[] = [];
  work.items.forEach((raw, index) => {
    if (work.removed.has(index)) return;
    const t = byIndex.get(index);
    const geometry = t !== undefined && moved(t);
    if (t === undefined || (!geometry && !t.groupIdChanged)) {
      items.push(raw);
      return;
    }
    itemsChanged = true;
    let next: JsonObject = geometry
      ? { ...t.tile, gridCol: t.col, gridRow: t.row, colSpan: t.colSpan, rowSpan: t.rowSpan }
      : { ...t.tile };
    if (t.groupIdChanged) {
      if (t.groupId === undefined) {
        const { groupId: _dropped, ...rest } = next;
        next = rest;
      } else {
        // A new key at the phone's sorted place (`withSortedField`).
        next = withSortedField(next, "groupId", t.groupId);
      }
    }
    items.push(next);
  });
  if (!itemsChanged && !work.groupsChanged) return work.page;
  const page: WatchPage = { ...work.page };
  if (itemsChanged) page.items = items;
  if (work.groupsChanged) page.groups = work.groups;
  return page;
}

/** Take out every tile the test picks. `key` is the tile's id key, or a key
 * of its own for a tile with no id. Returns how many went and the groups
 * they were in. */
function removeTiles(work: Work, pick: (tile: WatchPageTile, key: string) => boolean): { count: number; groupKeys: string[] } {
  const groupKeys: string[] = [];
  let count = 0;
  work.items.forEach((raw, index) => {
    if (!isJsonObject(raw) || work.removed.has(index) || !pick(raw, idKey(raw.id) ?? `\u0000${index}`)) return;
    work.removed.add(index);
    count += 1;
    const groupKey = idKey(raw.groupId);
    if (groupKey !== undefined && !groupKeys.includes(groupKey)) groupKeys.push(groupKey);
  });
  if (count > 0) work.tiles = work.tiles.filter((t) => !work.removed.has(t.index));
  return { count, groupKeys };
}

/** The sorted distinct values, for cutting rectangles into blocks whose
 * cells all lie under the same rectangles. */
function cuts(values: readonly number[]): number[] {
  return [...new Set(values)].sort((a, b) => a - b);
}

// ── groups ───────────────────────────────────────────────────────────────

/**
 * `findConnectedComponents`: the 4-connected regions of a group's cells,
 * each a list of tile keys, flooded from each tile's origin in `items`
 * order. A cell belongs to the last tile in `items` order that covers it.
 *
 * The phone floods cell by cell, a map entry per cell, which a tile stored a
 * million rows tall would hang. Here the group's area is cut at every tile
 * edge into blocks: every cell of a block has the same owner, and two blocks
 * side by side touch along a whole edge, so flooding the blocks reaches the
 * same owners in the same regions, with the phone's quirks (a tile wholly
 * under later ones owns no cell). The cost depends on the number of tiles,
 * never on their size.
 */
function groupComponents(work: Work, groupKey: string): string[][] {
  const groupTiles = work.tiles.filter((t) => t.groupId === groupKey);
  if (groupTiles.length === 0) return [];
  const rows = cuts(groupTiles.flatMap((t) => [t.row, t.row + t.rowSpan]));
  const cols = cuts(groupTiles.flatMap((t) => [t.col, t.col + t.colSpan]));
  const rowAt = new Map(rows.map((r, i) => [r, i]));
  const colAt = new Map(cols.map((c, i) => [c, i]));
  const width = cols.length - 1;
  const owner: (string | undefined)[] = new Array((rows.length - 1) * width).fill(undefined);
  for (const t of groupTiles) {
    const r1 = rowAt.get(t.row + t.rowSpan)!;
    const c1 = colAt.get(t.col + t.colSpan)!;
    for (let r = rowAt.get(t.row)!; r < r1; r++) {
      for (let c = colAt.get(t.col)!; c < c1; c++) owner[r * width + c] = t.key;
    }
  }
  const components: string[][] = [];
  const visitedTiles = new Set<string>();
  for (const t of groupTiles) {
    if (visitedTiles.has(t.key)) continue;
    const component = new Set<string>();
    const visited = new Set<number>();
    const queue: number[] = [rowAt.get(t.row)! * width + colAt.get(t.col)!];
    for (let head = 0; head < queue.length; head++) {
      const block = queue[head]!;
      if (visited.has(block)) continue;
      const who = owner[block];
      if (who === undefined) continue;
      visited.add(block);
      component.add(who);
      const r = Math.floor(block / width);
      const c = block % width;
      const next: number[] = [];
      if (r > 0) next.push(block - width);
      if (r + 2 < rows.length) next.push(block + width);
      if (c > 0) next.push(block - 1);
      if (c + 1 < width) next.push(block + 1);
      for (const n of next) if (owner[n] !== undefined && !visited.has(n)) queue.push(n);
    }
    for (const key of component) visitedTiles.add(key);
    components.push([...component]);
  }
  return components;
}

function setGroupId(t: WorkTile, groupId: string | undefined): void {
  if (t.groupId === groupId) return;
  t.groupId = groupId;
  t.groupIdChanged = true;
}

function removeGroupEntries(work: Work, groupKey: string): void {
  if (work.groups === undefined) return;
  const kept = work.groups.filter((g) => !(isJsonObject(g) && idKey(g.id) === groupKey));
  if (kept.length === work.groups.length) return;
  work.groups = kept;
  work.groupsChanged = true;
}

/** `dissolveGroup`: every tile leaves the group, and the group is
 * removed. */
function dissolveGroup(work: Work, groupKey: string): void {
  for (const t of work.tiles) if (t.groupId === groupKey) setGroupId(t, undefined);
  removeGroupEntries(work, groupKey);
}

function ungroupFirst(work: Work, tileKey: string): void {
  const t = work.tiles.find((x) => x.key === tileKey);
  if (t !== undefined) setGroupId(t, undefined);
}

/** `validateAndRepairGroup`, with one addition: a group no tile is in any
 * more is removed from `groups` (the phone leaves it). */
function repairGroup(work: Work, groupKey: string, options: WatchEditOptions | undefined): void {
  const components = groupComponents(work, groupKey);
  if (components.length === 0) {
    removeGroupEntries(work, groupKey);
    return;
  }
  if (components.length === 1 && components[0]!.length >= 2) return;
  if (components.length === 1 && components[0]!.length === 1) {
    dissolveGroup(work, groupKey);
    return;
  }
  const valid = components.filter((c) => c.length >= 2);
  const singles = components.filter((c) => c.length === 1).flat();
  if (valid.length === 0) {
    dissolveGroup(work, groupKey);
    return;
  }
  if (valid.length === 1) {
    for (const key of singles) ungroupFirst(work, key);
    return;
  }
  // `splitGroup`: the first region keeps the group, each other region gets a
  // copy of it with a new id, single tiles leave. Nothing happens when the
  // group itself is missing from `groups`, as on the phone.
  const original = work.groups?.find((g) => isJsonObject(g) && idKey(g.id) === groupKey);
  if (work.groups === undefined || !isJsonObject(original)) return;
  for (const component of valid.slice(1)) {
    const id = newIdFrom(options);
    work.groups.push({ ...original, id });
    work.groupsChanged = true;
    for (const key of component) {
      const t = work.tiles.find((x) => x.key === key);
      if (t !== undefined) setGroupId(t, id);
    }
  }
  for (const key of singles) ungroupFirst(work, key);
}

function groupKeysOf(tiles: readonly WorkTile[]): string[] {
  const keys: string[] = [];
  for (const t of tiles) if (t.groupId !== undefined && !keys.includes(t.groupId)) keys.push(t.groupId);
  return keys;
}

function repairGroups(work: Work, groupKeys: readonly string[], options: WatchEditOptions | undefined): void {
  for (const key of groupKeys) repairGroup(work, key, options);
}

// ── making and leaving groups ────────────────────────────────────────────

/** The object with `key` set: in its place when it has it, else where the
 * phone's sorted encoding puts it when its keys are sorted, else at the end
 * (`withField` of `tile-settings-model.ts`, kept here so this module does
 * not import that one, which imports this). */
function withSortedField<T extends JsonObject>(object: T, key: string, value: unknown): T {
  const keys = Object.keys(object);
  const sorted = keys.every((k, i) => i === 0 || keys[i - 1]! < k);
  if (Object.hasOwn(object, key) || !sorted) return { ...object, [key]: value };
  const out: JsonObject = {};
  let placed = false;
  for (const k of keys) {
    if (!placed && key < k) {
      out[key] = value;
      placed = true;
    }
    out[k] = object[k];
  }
  if (!placed) out[key] = value;
  return out as T;
}

/** A group as the phone's `TileGroup()` encodes it: every required key at
 * its default, keys sorted, no optional key. */
export function newWatchTileGroup(id: string): JsonObject {
  return {
    backgroundPattern: "none",
    id: id.toUpperCase(),
    overlayColor: "#FFFFFF",
    overlayIntensity: 1,
    overlaySize: 1,
    overlaySpeed: 1,
    overlayStyle: "none",
  };
}

/**
 * Whether these tiles are one 4-connected region, the phone's
 * `areSelectedTilesAdjacent`: two or more tiles, and every cell any of them
 * covers is reached from the first one's top left cell by steps up, down,
 * left and right through cells they cover. An id the page lacks is skipped,
 * as the phone skips it. Cut into blocks at every tile edge, as
 * `groupComponents` is, so a tall tile costs nothing.
 */
export function watchTilesAdjacent(page: WatchPage, tileIds: readonly string[]): boolean {
  const keys = new Set(tileIds.map(idKey).filter((k): k is string => k !== undefined));
  if (keys.size < 2) return false;
  const rects = openWork(page).tiles.filter((t) => keys.has(t.key));
  if (rects.length < 2) return false;
  const rows = cuts(rects.flatMap((t) => [t.row, t.row + t.rowSpan]));
  const cols = cuts(rects.flatMap((t) => [t.col, t.col + t.colSpan]));
  const rowAt = new Map(rows.map((r, i) => [r, i]));
  const colAt = new Map(cols.map((c, i) => [c, i]));
  const width = cols.length - 1;
  const covered: boolean[] = new Array((rows.length - 1) * width).fill(false);
  for (const t of rects) {
    const r1 = rowAt.get(t.row + t.rowSpan)!;
    const c1 = colAt.get(t.col + t.colSpan)!;
    for (let r = rowAt.get(t.row)!; r < r1; r++) {
      for (let c = colAt.get(t.col)!; c < c1; c++) covered[r * width + c] = true;
    }
  }
  const total = covered.filter(Boolean).length;
  const first = rects[0]!;
  const visited = new Set<number>();
  const queue: number[] = [rowAt.get(first.row)! * width + colAt.get(first.col)!];
  for (let head = 0; head < queue.length; head++) {
    const block = queue[head]!;
    if (visited.has(block) || !covered[block]) continue;
    visited.add(block);
    const r = Math.floor(block / width);
    const c = block % width;
    if (r > 0) queue.push(block - width);
    if (r + 2 < rows.length) queue.push(block + width);
    if (c > 0) queue.push(block - 1);
    if (c + 1 < width) queue.push(block + 1);
  }
  return visited.size === total;
}

/** The group a page has under this id, or undefined. */
function groupEntry(work: Work, groupKey: string): JsonObject | undefined {
  const found = work.groups?.find((g) => isJsonObject(g) && idKey(g.id) === groupKey);
  return isJsonObject(found) ? found : undefined;
}

/**
 * Make a group of these tiles, the phone's `onCreateUnifiedGroup`: only
 * when they are adjacent (`watchTilesAdjacent`), a new `TileGroup()` with a
 * new upper case id appended to `groups`, and each tile's `groupId` set to
 * it. A tile that was in another group leaves it, and that group is then
 * repaired (`repairGroups`), so one left with a single tile is
 * dissolved. Refused (the document comes back, with no id) when the tiles
 * are not adjacent; when every one of them is already in the same group,
 * nothing changes and that group's id comes back.
 */
export function makeWatchTileGroup(
  document: WatchPagesDocument,
  pageId: string,
  tileIds: readonly string[],
  options?: WatchEditOptions,
): { document: WatchPagesDocument; groupId: string | undefined } {
  const refused = { document, groupId: undefined };
  const slot = tileSlot(document, pageId);
  if (slot === undefined || !watchTilesAdjacent(slot.page, tileIds)) return refused;
  const work = openWork(slot.page);
  const keys = new Set(tileIds.map(idKey).filter((k): k is string => k !== undefined));
  const members = work.tiles.filter((t) => keys.has(t.key));
  const shared = members[0]?.groupId;
  if (shared !== undefined && members.every((t) => t.groupId === shared) && groupEntry(work, shared) !== undefined) {
    return { document, groupId: shared };
  }
  const id = newIdFrom(options);
  const before = groupKeysOf(members);
  work.groups = [...(work.groups ?? []), newWatchTileGroup(id)];
  work.groupsChanged = true;
  for (const t of members) setGroupId(t, id);
  repairGroups(work, [...before, id], options);
  let page = closeWork(work);
  // A page that had no `groups` gets it at its sorted place, not at the end.
  if (!Object.hasOwn(slot.page, "groups")) {
    const { groups, ...rest } = page;
    page = withSortedField(rest as WatchPage, "groups", groups);
  }
  return { document: withPage(document, slot, page), groupId: id };
}

/** Ungroup: every tile leaves the group and the group is removed from
 * `groups` (the phone's `dissolveGroup`). The tiles keep their own look. */
export function ungroupWatchTileGroup(document: WatchPagesDocument, pageId: string, groupId: string): WatchPagesDocument {
  const slot = tileSlot(document, pageId);
  const key = idKey(groupId);
  if (slot === undefined || key === undefined) return document;
  const work = openWork(slot.page);
  dissolveGroup(work, key);
  return withPage(document, slot, closeWork(work));
}

/** The look a tile takes from its group when the group is dissolved under
 * it by Leave group, the phone's `onRemoveTileFromGroup`: pattern, opacity,
 * color, size, and the overlay's five keys. An absent optional group key
 * removes the tile's. The phone copied an absent opacity as 1; here it is
 * what the watch drew for the group (0.5 under a pattern color, else 1), so
 * the tile looks as the group did. */
function tileWithGroupLook(tile: WatchPageTile, group: JsonObject): WatchPageTile {
  const num = (v: unknown, d: number): number => (typeof v === "number" && Number.isFinite(v) ? v : d);
  const str = (v: unknown, d: string): string => (typeof v === "string" ? v : d);
  let next: WatchPageTile = { ...tile };
  const set = (key: string, value: unknown): void => {
    if (value === undefined) delete next[key];
    else next = withSortedField(next, key, value);
  };
  set("backgroundPattern", str(group.backgroundPattern, "none"));
  set("patternOpacity", num(group.backgroundPatternOpacity, typeof group.backgroundPatternColor === "string" ? 0.5 : 1));
  set("patternColor", typeof group.backgroundPatternColor === "string" ? group.backgroundPatternColor : undefined);
  set("patternScale", typeof group.backgroundPatternScale === "number" ? group.backgroundPatternScale : undefined);
  set("overlayStyle", str(group.overlayStyle, "none"));
  set("overlayColor", str(group.overlayColor, "#FFFFFF"));
  set("overlaySpeed", num(group.overlaySpeed, 1));
  set("overlayIntensity", num(group.overlayIntensity, 1));
  set("overlaySize", num(group.overlaySize, 1));
  return next;
}

/**
 * One tile leaves its group, the phone's "Remove" on the shared overlay
 * banner (`onRemoveTileFromGroup`): its `groupId` is removed. When one tile
 * or none is left, the one left takes the group's look on itself and the
 * group is dissolved; otherwise the group is repaired, so a group the tile
 * held together splits as a move would split it.
 */
export function leaveWatchTileGroup(
  document: WatchPagesDocument,
  pageId: string,
  tileId: string,
  options?: WatchEditOptions,
): WatchPagesDocument {
  const slot = tileSlot(document, pageId);
  const key = idKey(tileId);
  if (slot === undefined || key === undefined) return document;
  const work = openWork(slot.page);
  const leaving = work.tiles.filter((t) => t.key === key && t.groupId !== undefined);
  if (leaving.length === 0) return document;
  const groupKeys = groupKeysOf(leaving);
  for (const t of leaving) setGroupId(t, undefined);
  for (const groupKey of groupKeys) {
    const remaining = work.tiles.filter((t) => t.groupId === groupKey);
    if (remaining.length <= 1) {
      const group = groupEntry(work, groupKey);
      if (group !== undefined) for (const t of remaining) t.tile = tileWithGroupLook(t.tile, group);
      dissolveGroup(work, groupKey);
    } else {
      repairGroup(work, groupKey, options);
    }
  }
  return withPage(document, slot, closeWork(work));
}

// ── tile queries ─────────────────────────────────────────────────────────

/**
 * The first free place for a tile of this size (`findNextAvailablePosition`):
 * rows from 0 down, and in each row columns from 0, the first origin whose
 * every cell is empty. There is always one. Spans are taken as whole numbers,
 * `colSpan` 1 to 12 and `rowSpan` 1 or more.
 *
 * The phone walks every row; only row 0 and the rows just under a tile can
 * be the first free one (a free place one row lower would be free one row
 * higher too, unless a tile ends right there), so only those are tried, and
 * a page with a tile stored far down costs no more than any other.
 */
export function firstFreeWatchCell(page: WatchPage, colSpan: number, rowSpan: number): WatchCell {
  return firstFreeCellAmong(openWork(page).tiles, colSpan, rowSpan, undefined, pageColumns(page));
}

/**
 * Where a new tile lands: the first free place for its size after the last
 * tile in reading order (further right on that tile's row, else the first
 * free place on a row below it), so an added tile always comes last on the
 * screen and never drops into a gap above. An empty screen starts at the
 * top left. Spans are taken as `firstFreeWatchCell` takes them.
 */
export function lastFreeWatchCell(page: WatchPage, colSpan: number, rowSpan: number): WatchCell {
  const tiles = openWork(page).tiles;
  let last: WatchRect | undefined;
  for (const t of tiles) {
    if (last === undefined || t.row > last.row || (t.row === last.row && t.col > last.col)) last = t;
  }
  if (last === undefined) return { row: 0, col: 0 };
  return firstFreeCellAmong(tiles, colSpan, rowSpan, { row: last.row, col: last.col + last.colSpan }, pageColumns(page));
}

function firstFreeCellAmong(tiles: readonly WatchRect[], colSpan: number, rowSpan: number, after?: WatchCell, columns: number = WATCH_GRID_COLUMNS): WatchCell {
  const cs = Math.max(1, Math.min(columns, Number.isFinite(colSpan) ? Math.trunc(colSpan) : 1));
  const rs = Math.max(1, Number.isFinite(rowSpan) ? Math.trunc(rowSpan) : 1);
  // After a tile, its own row (right of it) and the one under it are tried
  // too, as `packInOrder` tries them.
  const top = after?.row ?? 0;
  const ends = tiles.map((t) => t.row + t.rowSpan).filter((r) => r >= top);
  for (const row of cuts(after === undefined ? [0, ...ends] : [top, top + 1, ...ends])) {
    for (let col = after !== undefined && row === top ? after.col : 0; col + cs <= columns; col++) {
      const rect = { row, col, rowSpan: rs, colSpan: cs };
      if (!tiles.some((t) => overlaps(rect, t))) return { row, col };
    }
  }
  // The row under the lowest tile is always free; this is never reached.
  return { row: Math.max(top + (after === undefined ? 0 : 1), ...tiles.map((t) => t.row + t.rowSpan)), col: 0 };
}

// ── resize ───────────────────────────────────────────────────────────────

export type WatchResizeHandle = "left" | "right" | "top" | "bottom" | "bottomRight";

// ── places from the moving rules ─────────────────────────────────────────

/** The name each tile of a page goes by in the moving rules (`page-moves.ts`),
 * in the page's order: its id in capitals, or one made up from its place in
 * the list for a tile with none, or whose id an earlier tile has. */
export function watchTileMoveIds(page: WatchPage): string[] {
  const seen = new Set<string>();
  return workTilesOf(page).map((tile, index) => {
    const key = idKey(tile.id);
    const id = key === undefined || seen.has(key) ? `#${index}` : key;
    seen.add(id);
    return id;
  });
}

/** `page` with its tiles at `places`, by their names in the moving rules. A
 * tile that moved gets all four geometry keys, every other tile stays the very
 * object it was, however it is stored. The page itself when none moved. */
export function watchPageWithPlaces(page: WatchPage, places: Readonly<Record<string, WatchRect>>): WatchPage {
  if (!Array.isArray(page.items)) return page;
  const ids = watchTileMoveIds(page);
  let at = 0;
  let changed = false;
  const items = page.items.map((raw: unknown) => {
    if (!isJsonObject(raw)) return raw;
    const id = ids[at++]!;
    const to = Object.hasOwn(places, id) ? places[id] : undefined;
    const now = tileGeometry(raw);
    if (to === undefined || (to.col === now.col && to.row === now.row && to.colSpan === now.colSpan && to.rowSpan === now.rowSpan)) return raw;
    changed = true;
    return { ...raw, gridCol: to.col, gridRow: to.row, colSpan: to.colSpan, rowSpan: to.rowSpan };
  });
  return changed ? { ...page, items } : page;
}

/** Write the places a move left (`MoveResult.places`) to a page, as one edit,
 * and repair the groups of the tiles that moved. */
export function setWatchTilePlaces(
  document: WatchPagesDocument,
  pageId: string,
  places: Readonly<Record<string, WatchRect>>,
  options?: WatchEditOptions,
): WatchPagesDocument {
  const slot = tileSlot(document, pageId);
  if (slot === undefined) return document;
  const page = watchPageWithPlaces(slot.page, places);
  if (page === slot.page) return document;
  const was = new Set(workTilesOf(slot.page));
  const work = openWork(page);
  repairGroups(work, groupKeysOf(work.tiles.filter((t) => !was.has(t.tile))), options);
  return withPage(document, slot, closeWork(work));
}

// ── delete ───────────────────────────────────────────────────────────────

/** Remove a tile (every tile with that id, as the phone's `removeAll`) from
 * the page. Nothing closes the gap. The groups it was in are repaired. */
export function deleteWatchTile(
  document: WatchPagesDocument,
  pageId: string,
  tileId: string,
  options?: WatchEditOptions,
): WatchPagesDocument {
  const slot = tileSlot(document, pageId);
  const key = idKey(tileId);
  if (slot === undefined || key === undefined) return document;
  const work = openWork(slot.page);
  const removed = removeTiles(work, (_tile, k) => k === key);
  if (removed.count === 0) return document;
  repairGroups(work, removed.groupKeys, options);
  return withPage(document, slot, closeWork(work));
}

// ── adding ───────────────────────────────────────────────────────────────

/**
 * A new tile appended to a page at the first free place for its size
 * (`firstFreeWatchCell`), or with `last` after the page's last tile
 * (`lastFreeWatchCell`, what the editor's Add tile does).
 */
export function placeNewWatchTile(page: WatchPage, tile: WatchPageTile, last = false): WatchPage {
  const place = last ? lastFreeWatchCell : firstFreeWatchCell;
  const items = Array.isArray(page.items) ? page.items : [];
  const whole = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.max(1, Math.trunc(v)) : 1);
  const cell = place(page, Math.min(pageColumns(page), whole(tile.colSpan)), whole(tile.rowSpan));
  return { ...page, items: [...items, { ...tile, gridCol: cell.col, gridRow: cell.row }] };
}

// ── a tile with no id ────────────────────────────────────────────────────

/**
 * Give a tile stored with no id one of its own (upper case), so an edit can
 * name it: `tile` is the page's own tile object, as a layout of the page
 * hands it back. The document comes back as it was, with no id, when the
 * page is not one whose tiles may be edited, the tile is not on it, or it
 * has an id already.
 */
export function giveWatchTileId(
  document: WatchPagesDocument,
  pageId: string,
  tile: WatchPageTile,
  options?: WatchEditOptions,
): { document: WatchPagesDocument; id?: string } {
  // A map page's tile may get one too, so its Map card can name it.
  const listed = listedSlot(document, pageId);
  const slot = listed === undefined || isSmartWatchPage(listed.page) ? undefined : listed;
  const items = slot?.page.items;
  if (slot === undefined || !Array.isArray(items) || idKey(tile.id) !== undefined) return { document };
  const index = items.indexOf(tile);
  if (index < 0) return { document };
  const id = newIdFrom(options);
  const next = items.slice();
  next[index] = { ...tile, id };
  return { document: withPage(document, slot, { ...slot.page, items: next }), id };
}

/** Entity id kinds whose part after the dot is an id of the tile's own
 * (`spacer.<id>`, `template.<id>`): a copy takes a new one. */
export const OWN_ID_KINDS: ReadonlySet<string> = new Set(["spacer", "template", "designer", "live", "music_hub", "point_control", "multicam"]);

/** A copy of a tile with ids of its own: a new id, and a new own id in its
 * entity id for the kinds that carry one. */
export function withNewTileIds(tile: WatchPageTile): WatchPageTile {
  const copy = structuredClone(tile) as WatchPageTile;
  copy.id = randomWatchId().toUpperCase();
  const entityId = tileEntityId(tile);
  const kind = tileKind(entityId);
  if (OWN_ID_KINDS.has(kind) && entityId.includes(".")) copy.entityId = `${kind}.${randomWatchId().toUpperCase()}`;
  return copy;
}

/** A copy of a page for the library, as Duplicate in the page picker and
 * New page's From a page make it: `id` and `name` its own, and every tile
 * with ids of its own (`withNewTileIds`), keeping its groups. */
export function watchPageCopy(page: WatchPage, id: string, name: string): WatchPage {
  const copy = structuredClone(page) as WatchPage;
  copy.id = id.toUpperCase();
  copy.name = name;
  if (!Array.isArray(copy.items)) return copy;
  copy.items = copy.items.map((t) => (isJsonObject(t) ? withNewTileIds(t as WatchPageTile) : t));
  return copy;
}
