// Tiles that lie on each other after a merge.
//
// Each tile's place comes whole from one side (`mergePlace` in `merge.ts`),
// but two sides that each moved another tile can both have picked the same
// cells. Then the tiles this side placed stay, and the others go down
// (`settlePage` in `page-moves.ts`, the rule every editor shares). Tiles that
// lay on each other before the merge are left as they were, and a page with
// nothing new on top of anything keeps its very object.

import { pageColumns } from "../page-kind.js";
import { tileRectIn } from "./edit.js";
import { WATCH_PAGES_PLACE_KEYS } from "./merge.js";
import { type JsonObject, type WatchPage, type WatchPagesDocument, isJsonObject, isSmartWatchPage, watchPageId, watchPageTiles, watchPagesOf } from "./model.js";
import { settlePage } from "./pad-moves.js";
import type { MoveDevice, MoveTile } from "./page-moves.js";

/** The tiles as the moving rules know them, in the page's order. One with no
 * id gets one made of its place in the list. */
function moveTiles(page: WatchPage | undefined): MoveTile[] {
  if (page === undefined) return [];
  return watchPageTiles(page).map((tile, i) => {
    const entity = typeof tile.entityId === "string" ? tile.entityId : "";
    const group = typeof tile.groupId === "string" && tile.groupId !== "" ? { group: tile.groupId.toUpperCase() } : {};
    return { id: typeof tile.id === "string" && tile.id !== "" ? tile.id : `#${i}`, kind: entity.split(".")[0]!, ...group, ...tileRectIn(tile, pageColumns(page)) };
  });
}

const meet = (a: MoveTile, b: MoveTile): boolean =>
  a.col < b.col + b.colSpan && b.col < a.col + a.colSpan && a.row < b.row + b.rowSpan && b.row < a.row + a.rowSpan;

/** The pairs that lie on each other, by id. */
function lying(tiles: readonly MoveTile[]): Set<string> {
  const out = new Set<string>();
  tiles.forEach((a, i) => tiles.slice(i + 1).forEach((b) => { if (meet(a, b)) out.add([a.id, b.id].sort().join("|")); }));
  return out;
}

const same = (a: JsonObject, b: JsonObject | undefined): boolean => b !== undefined && WATCH_PAGES_PLACE_KEYS.every((key) => (a[key] ?? null) === (b[key] ?? null));

/** One page put right, with `first` (ids) staying where they are. `was` are
 * its tiles as they were, whose old overlaps are left. */
function settled(page: WatchPage, first: readonly string[], was: readonly MoveTile[], device: MoveDevice): WatchPage {
  const tiles = moveTiles(page);
  // The page scrolls here: a page kept on one screen is drawn to fit, and the
  // editor makes room on it at its next move.
  const result = settlePage({ device, rows: 0, one: false, columns: pageColumns(page), tiles }, first, was);
  if (result.changed.length === 0) return page;
  const moved = new Set(result.changed);
  const items = (page.items as unknown[]).slice();
  // `watchPageTiles` leaves out what is no tile, so each is found by itself.
  watchPageTiles(page).forEach((tile, i) => {
    const id = tiles[i]!.id;
    const place = result.places[id];
    if (!moved.has(id) || place === undefined) return;
    items[items.indexOf(tile)] = { ...tile, gridCol: place.col, gridRow: place.row, colSpan: place.colSpan, rowSpan: place.rowSpan };
  });
  return { ...page, items };
}

function withPages(document: WatchPagesDocument, change: (page: WatchPage) => WatchPage): WatchPagesDocument {
  const list = document.pages;
  if (!Array.isArray(list)) return document;
  let changed = false;
  const pages = list.map((page: unknown) => {
    if (!isJsonObject(page) || !Array.isArray(page.items) || isSmartWatchPage(page as WatchPage)) return page;
    const next = change(page as WatchPage);
    changed ||= next !== page;
    return next;
  });
  return changed ? ({ ...document, pages } as WatchPagesDocument) : document;
}

/** The merged document with every page put right: the tiles this side moved
 * since `base`, and those only it has, stay. */
export function settleMergedPlaces(
  base: WatchPagesDocument,
  local: WatchPagesDocument,
  server: WatchPagesDocument,
  merged: WatchPagesDocument,
  device: MoveDevice = "iphone",
): WatchPagesDocument {
  const pageIn = (document: WatchPagesDocument, id: string): WatchPage | undefined => watchPagesOf(document).find((page) => watchPageId(page) === id);
  return withPages(merged, (page) => {
    const id = watchPageId(page);
    const [b, l, s] = [pageIn(base, id), pageIn(local, id), pageIn(server, id)];
    if (l === undefined || s === undefined || page === l || page === s) return page;
    const now = lying(moveTiles(page));
    if (now.size === 0) return page;
    const [mine, theirs] = [moveTiles(l), moveTiles(s)];
    const old = new Set([...lying(mine), ...lying(theirs)]);
    if ([...now].every((pair) => old.has(pair))) return page;
    const before = new Map((b === undefined ? [] : watchPageTiles(b)).map((tile) => [tile.id, tile as JsonObject]));
    const first = watchPageTiles(l).filter((tile) => typeof tile.id === "string" && !same(tile, before.get(tile.id))).map((tile) => tile.id as string);
    const held = new Set(mine.map((tile) => tile.id));
    return settled(page, first, [...mine, ...theirs.filter((tile) => !held.has(tile.id))], device);
  });
}

/** A document after "Use theirs": the tiles that took their place from the
 * other side stay, and what is then under them goes down. */
export function settleTheirPlaces(before: WatchPagesDocument, after: WatchPagesDocument, device: MoveDevice = "iphone"): WatchPagesDocument {
  const pages = new Map(watchPagesOf(before).map((page) => [watchPageId(page), page]));
  return withPages(after, (page) => {
    const was = pages.get(watchPageId(page));
    if (was === undefined || was === page) return page;
    const places = new Map(watchPageTiles(was).map((tile) => [tile.id, tile as JsonObject]));
    const first = watchPageTiles(page).filter((tile) => typeof tile.id === "string" && !same(tile, places.get(tile.id))).map((tile) => tile.id as string);
    return first.length === 0 ? page : settled(page, first, moveTiles(was), device);
  });
}
