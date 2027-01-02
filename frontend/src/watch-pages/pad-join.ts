// Two or three pages beside each other on one new iPad page: "Beside other
// pages" in the dialog of Copy to my iPad. Home Assistant makes it
// (`library/copy_to_kind` with `with_item_ids`, `join_pages` in `library.py`
// and `beside` in `pad_pages.py`); `joinedPadPage` is the same rule for the
// picture and for what the dialog can say before it is made.

import { type Library, type LibraryItem, libraryItem, pageKindOf, sameId } from "../library/model.js";
import { PAD_COLUMNS, PAD_LOOK, PHONE_COLUMNS, withKindColumns } from "../page-kind.js";
import { type LeftOutTile, type OtherKindOptions, copiedTilesOf, laidOut, nameOfTile } from "./copy-to-kind.js";
import type { LinkDevice } from "./devices.js";
import { randomWatchId, withNewTileIds } from "./edit.js";
import { liveTileFace, liveWithoutPages } from "./live-tiles.js";
import { type WatchPage, type WatchPageTile, isJsonObject, tileEntityId, tileGeometry, tileKind, tileTarget, watchPageId, watchPageTiles } from "./model.js";
import { resolvePageStyles } from "./page-styles.js";
import { newWatchLiveTile, watchOnceTile } from "./tile-new.js";

/** How many pages one iPad page can be made of. */
export const MOST_JOINED = 3;

/** Whether a page can be a column of an iPad page: one of 12 columns, with
 * tiles of its own. */
export function canJoin(entry: LibraryItem, devices: readonly LinkDevice[]): boolean {
  return pageKindOf(entry, devices) !== "ipad" && !isJsonObject((entry.item as WatchPage).dynamicConfig);
}

/** The pages that can stand beside `itemId`: its own kind's, in the library's
 * order. None when the page itself cannot be a column. */
export function joinChoices(library: Library, itemId: string, devices: readonly LinkDevice[]): LibraryItem[] {
  const own = libraryItem(library, "pages", itemId);
  if (own === undefined || !canJoin(own, devices)) return [];
  const kind = pageKindOf(own, devices);
  return library.pages.filter((p) => !sameId(p.id, itemId) && pageKindOf(p, devices) === kind && canJoin(p, devices));
}

/** `pages` as the columns of one iPad page, each with its name over it. The
 * page's own look, as its background, is the first one's; what a page's looks
 * give its tiles is written on them, and so is its whole style where that is
 * another. `options.name` is the new page's, else the first one's. */
export function joinedPadPage(pages: readonly WatchPage[], options: OtherKindOptions & { name?: string } = {}): { page: WatchPage; leftOut: LeftOutTile[] } {
  const width = PAD_COLUMNS / pages.length;
  const isJoined = (id: string): boolean => pages.some((page) => sameId(watchPageId(page) ?? "", id));
  const leftOut: LeftOutTile[] = [];
  const items: WatchPageTile[] = [];
  const groups: unknown[] = [];
  // Every tile taken so far, for those a page holds one of.
  let taken: WatchPage = { id: "", items: [] };
  pages.forEach((page, at) => {
    const copied = copiedTilesOf(page, "ipad", options);
    leftOut.push(...copied.leftOut);
    const kept: WatchPageTile[] = [];
    for (const tile of copied.tiles) {
      const why = opensOneOf(tile, isJoined) ? "joined" : watchOnceTile(taken, tileEntityId(tile)) !== undefined ? "twice" : undefined;
      if (why !== undefined) leftOut.push({ name: nameOfTile(tile, options), why });
      else {
        taken = { ...taken, items: [...watchPageTiles(taken), tile] };
        kept.push(liveWithoutPages(tile, isJoined));
      }
    }
    const grouped = withOwnGroups(resolvePageStyles({ ...page, items: laidOut(kept, page, "iphone") }), groups);
    groups.push(...groupsOf(grouped));
    const column = withOwnDress(grouped, pages[0]!.dress);
    const left = at * width;
    items.push({ ...heading(page), gridCol: left, gridRow: 0, colSpan: width, rowSpan: 1 });
    for (const [tile, g] of withLowHeadings(watchPageTiles(column))) {
      const [start, end] = [g.col, g.col + g.colSpan].map((edge) => Math.floor((edge * width) / PHONE_COLUMNS + 0.5)) as [number, number];
      items.push({ ...withNewTileIds(tile), gridCol: left + start, colSpan: end - start, gridRow: g.row + 1, rowSpan: g.rowSpan } as WatchPageTile);
    }
  });
  items.sort((a, b) => Number(a.gridRow) - Number(b.gridRow) || Number(a.gridCol) - Number(b.gridCol));
  const { mapPage: _map, photoPage: _photo, slideRightAway: _slide, watchFitToScreen: _fit, ...first } = resolvePageStyles({ ...pages[0]!, items: [] });
  const name = options.name?.trim();
  return { page: withKindColumns({ ...first, ...(name ? { name } : {}), groups, items, ...PAD_LOOK } as WatchPage, "ipad"), leftOut };
}

const isHeading = (tile: WatchPageTile): boolean => tileKind(tileEntityId(tile)) === "divider" || liveTileFace(tile)?.id === "head";

/** The tiles and their places, with each heading one row high, as on the
 * ready-made iPad pages: an iPhone's has two, which an iPad's rows make an
 * empty line over it. What is under it comes up. One with a tile beside it stays. */
function withLowHeadings(tiles: readonly WatchPageTile[]): [WatchPageTile, ReturnType<typeof tileGeometry>][] {
  const out = tiles.map((tile): [WatchPageTile, ReturnType<typeof tileGeometry>] => [tile, { ...tileGeometry(tile) }]);
  for (const [head, g] of out) {
    const end = g.row + g.rowSpan;
    const others = out.map(([, o]) => o).filter((o) => o !== g);
    if (g.rowSpan === 1 || !isHeading(head) || others.some((o) => o.row < end && o.row + o.rowSpan > g.row)) continue;
    for (const o of others) if (o.row >= end) o.row -= g.rowSpan - 1;
    g.rowSpan = 1;
  }
  return out;
}

/** A page with its whole style on each tile, for one of the style `there`. A
 * heading has no ground of its own, so it takes the one it stands on. */
function withOwnDress(page: WatchPage, there: unknown): WatchPage {
  if (page.dress === there) return page;
  const own = (tile: WatchPageTile): WatchPageTile => {
    return "dress" in tile || isHeading(tile) ? tile : { ...tile, dress: page.dress || "none" } as WatchPageTile;
  };
  return { ...page, items: watchPageTiles(page).map(own) };
}

const groupsOf = (page: WatchPage): unknown[] => (Array.isArray(page.groups) ? page.groups : []);

/** A page with a new id for each group that has the id of one in `taken`, as a
 * copied page's have: two pages' tiles are never one group. */
function withOwnGroups(page: WatchPage, taken: readonly unknown[]): WatchPage {
  const idOf = (group: unknown): string | undefined => (isJsonObject(group) && typeof group.id === "string" ? group.id : undefined);
  const ids = taken.map(idOf);
  const renamed = groupsOf(page).map(idOf).filter((id): id is string => id !== undefined && ids.some((held) => held !== undefined && sameId(held, id)))
    .map((id): [string, string] => [id, randomWatchId().toUpperCase()]);
  if (renamed.length === 0) return page;
  const own = (id: unknown): string | undefined => (typeof id === "string" ? renamed.find(([was]) => sameId(was, id))?.[1] : undefined);
  return {
    ...page,
    groups: groupsOf(page).map((group) => (own(idOf(group)) === undefined ? group : { ...(group as object), id: own(idOf(group)) })),
    items: watchPageTiles(page).map((tile) => (own(tile.groupId) === undefined ? tile : { ...tile, groupId: own(tile.groupId) } as WatchPageTile)),
  };
}

function opensOneOf(tile: WatchPageTile, isJoined: (id: string) => boolean): boolean {
  const entityId = tileEntityId(tile);
  const target = tileKind(entityId) === "page" || tileKind(entityId) === "show_page" ? tileTarget(entityId) : undefined;
  return target !== undefined && isJoined(target);
}

/** A page's name over its column. It does not say how many are on, as the
 * headings of the ready-made pages do not. */
function heading(page: WatchPage): WatchPageTile {
  const name = typeof page.name === "string" && page.name !== "" ? page.name : "Page";
  const tile = newWatchLiveTile({ face: "head", device: "iphone", name });
  return { ...tile, live: { face: "head", set: { count: false } } } as WatchPageTile;
}
