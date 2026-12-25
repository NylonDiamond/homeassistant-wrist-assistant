// What the grid does otherwise on a page of more than 12 columns: its lanes
// stand beside each other, so nothing runs over a whole row. The app's
// `PadGrid` (`Shared/Pad/PadGrid.swift`) in the panel, for the pictures of an
// iPad page. A page of 12 columns asks for none of this.

import { type WatchPage, type WatchPageTile, tileEntityId, tileGeometry, tileKind, watchPageTiles } from "./model.js";
import { type PadPart, type PadTile, padParts } from "./pad-lanes.js";

/** The tiles as the lanes read them, in the page's order. */
export function padTilesOf(tiles: readonly WatchPageTile[]): PadTile[] {
  return tiles.map((tile, i) => ({ id: `#${i}`, ...tileGeometry(tile), ...(isHeader(tile) ? { isHeader: true } : {}) }));
}

const isHeader = (tile: WatchPageTile): boolean => tileKind(tileEntityId(tile)) === "divider";

function anyMeet(places: readonly { row: number; col: number; colSpan: number; rowSpan: number }[]): boolean {
  return places.some((a, i) => places.slice(i + 1).some((b) => a.row < b.row + b.rowSpan && b.row < a.row + a.rowSpan && a.col < b.col + b.colSpan && b.col < a.col + a.colSpan));
}

/** Packs the tiles of a page of its own that are not hidden
 * (`packedPlaces` in preview.ts, the iPhone's way). */
export type PackPlaces = (tiles: readonly WatchPageTile[], columns: number) => ReadonlyMap<WatchPageTile, { row: number; col: number }>;

/**
 * An iPad page without its `hidden` tiles: each lane that lost one closes up by
 * itself, as an iPhone page does (`pack`), and what is under it follows as far
 * as everything over it went up. The other lanes stay as they are, so a door
 * that opens on the left moves nothing on the right (`PadGrid.pack`).
 */
export function padReflowPage(page: WatchPage, hidden: ReadonlySet<WatchPageTile>, columns: number, pack: PackPlaces): WatchPage {
  const tiles = watchPageTiles(page);
  const parts = padParts(padTilesOf(tiles), columns);
  const at = new Map<WatchPageTile, { row: number; col: number }>();

  /** Places a part from `top` on, and gives the rows it takes there. */
  const place = (index: number, top: number): number => {
    const part = parts[index]!;
    const inside = parts.flatMap((other, i) => (other.parent === index ? [i] : []));
    if (part.cut === "columns") return Math.max(0, ...inside.map((i) => place(i, top)));
    if (part.cut === null) return close(part, top);
    let change = 0, used = 0;
    for (const i of inside) {
      const start = parts[i]!.row - part.row + change;
      const rows = place(i, top + start);
      change += rows - parts[i]!.used;
      // One with nothing left ends no page, under a hole or not.
      if (rows > 0) used = start + rows;
    }
    return used;
  };

  /** One lane: as it is, or packed without what is hidden in it. */
  const close = (lane: PadPart, top: number): number => {
    const own = lane.tiles.map((i) => tiles[i]!);
    const shown = own.filter((tile) => !hidden.has(tile));
    if (shown.length === own.length) {
      for (const tile of own) at.set(tile, { row: tileGeometry(tile).row - lane.row + top, col: tileGeometry(tile).col });
      return lane.used;
    }
    if (shown.some((tile) => isHeader(tile) && tileGeometry(tile).colSpan < lane.width)) return rise(own, lane, top);
    const moved = shown.map((tile) => ({ ...tile, gridRow: tileGeometry(tile).row - lane.row, gridCol: tileGeometry(tile).col - lane.col }));
    const packed = pack(moved, lane.width);
    const places = moved.map((tile) => ({ ...tileGeometry(tile), ...packed.get(tile) }));
    // The iPhone's way moves a tile to the first free column, which can leave no
    // room for the next one before a header. That one then stays where it was,
    // on another. Here nothing moves aside in such a lane.
    if (anyMeet(places)) return rise(own, lane, top);
    places.forEach((to, i) => at.set(shown[i]!, { row: to.row + top, col: to.col + lane.col }));
    return Math.max(0, ...places.map((to) => to.row + to.rowSpan));
  };

  /** A lane with a header that does not run over all of it, as when a tile beside
   * it reaches further down. The iPhone's way stops at a header over the whole
   * lane, so here each tile keeps its columns and goes up as far as everything
   * over it there did. */
  const rise = (own: readonly WatchPageTile[], lane: PadPart, top: number): number => {
    const over: { col: number; colSpan: number; foot: number; end: number }[] = [];
    let used = 0;
    for (const tile of [...own].sort((a, b) => tileGeometry(a).row - tileGeometry(b).row)) {
      const { col, row: was, colSpan, rowSpan } = tileGeometry(tile);
      const above = over.filter((one) => one.col < col + colSpan && col < one.col + one.colSpan);
      const row = above.length === 0 ? was - lane.row : Math.max(...above.map((one) => one.end + Math.max(0, was - one.foot)));
      const end = hidden.has(tile) ? row : row + rowSpan;
      over.push({ col, colSpan, foot: was + rowSpan, end });
      if (hidden.has(tile)) continue;
      at.set(tile, { row: row + top, col });
      used = Math.max(used, end);
    }
    return used;
  };

  if (parts.length > 0) place(0, 0);
  const items = tiles.filter((tile) => !hidden.has(tile)).map((tile) => {
    const to = at.get(tile), now = tileGeometry(tile);
    return to === undefined || (to.row === now.row && to.col === now.col) ? tile : { ...tile, gridRow: to.row, gridCol: to.col };
  });
  return { ...page, items };
}
