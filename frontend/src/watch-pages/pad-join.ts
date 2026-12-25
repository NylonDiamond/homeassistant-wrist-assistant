// Two or three pages beside each other on one new iPad page: "Beside other
// pages" in the dialog of Copy to my iPad. Home Assistant makes it
// (`library/copy_to_kind` with `with_item_ids`, `join_pages` in `library.py`
// and `beside` in `pad_pages.py`); `joinedPadPage` is the same rule for the
// picture and for what the dialog can say before it is made.

import { type Library, type LibraryItem, libraryItem, pageKindOf, sameId } from "../library/model.js";
import { PAD_COLUMNS, PHONE_COLUMNS, withKindColumns } from "../page-kind.js";
import { type LeftOutTile, type OtherKindOptions, copiedTilesOf, laidOut, nameOfTile } from "./copy-to-kind.js";
import type { LinkDevice } from "./devices.js";
import { withNewTileIds } from "./edit.js";
import { liveWithoutPages } from "./live-tiles.js";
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
 * give its tiles is written on them. */
export function joinedPadPage(pages: readonly WatchPage[], options: OtherKindOptions = {}): { page: WatchPage; leftOut: LeftOutTile[] } {
  const width = PAD_COLUMNS / pages.length;
  const isJoined = (id: string): boolean => pages.some((page) => sameId(watchPageId(page) ?? "", id));
  const leftOut: LeftOutTile[] = [];
  const items: WatchPageTile[] = [];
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
    const column = resolvePageStyles({ ...page, items: laidOut(kept, page, "iphone") });
    const left = at * width;
    items.push({ ...heading(page), gridCol: left, gridRow: 0, colSpan: width, rowSpan: 1 });
    for (const tile of watchPageTiles(column)) {
      const g = tileGeometry(tile);
      const [start, end] = [g.col, g.col + g.colSpan].map((edge) => Math.floor((edge * width) / PHONE_COLUMNS + 0.5)) as [number, number];
      // A group is one page's own, and two pages may have the same.
      const { groupId: _group, ...own } = withNewTileIds(tile);
      items.push({ ...own, gridCol: left + start, colSpan: end - start, gridRow: g.row + 1, rowSpan: g.rowSpan } as WatchPageTile);
    }
  });
  items.sort((a, b) => Number(a.gridRow) - Number(b.gridRow) || Number(a.gridCol) - Number(b.gridCol));
  const { mapPage: _map, slideRightAway: _slide, watchFitToScreen: _fit, groups: _groups, ...first } = resolvePageStyles({ ...pages[0]!, items: [] });
  return { page: withKindColumns({ ...first, items, fitToScreen: true } as WatchPage, "ipad"), leftOut };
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
