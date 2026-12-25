// The moving rules on a page wider than 12 columns, until they know lanes
// themselves (`page-moves.ts`, app repo docs/ipad_plan_2026-12.md, "Lanes").
// On such a page the rules of an iPhone page would give a dropped tile the
// whole width and move every column down, so here a tile lands in the cell it
// is let go over, what it lies on goes down, and nothing else moves. Any other
// page takes the rules as they are.
//
// The functions have the names and shapes of `page-moves.ts`, so once that file
// has lanes its callers read them from there and this one goes.

import {
  type MoveNewTile, type MovePage, type MovePlace, type MoveResult, type MoveTile, type PageMove,
  closeGap as closePhoneGap, makeItScroll as makePhoneScroll, moveNewSize, movePage as movePhonePage, moveTileWorks, pageBlanks as phoneBlanks, pageGaps as phoneGaps,
} from "./page-moves.js";
import { PHONE_COLUMNS } from "../page-kind.js";
import { WATCH_EDITOR_MAX_ROWS } from "./edit.js";
import { type PadPart, padParts } from "./pad-lanes.js";

/** A page as the rules read it, with its columns when it has more than 12. */
export type GridMovePage = MovePage & { columns?: number };

const columnsOf = (page: GridMovePage): number => page.columns ?? PHONE_COLUMNS;
const isWide = (page: GridMovePage): boolean => columnsOf(page) > PHONE_COLUMNS;
const isHeader = (tile: { kind: string }): boolean => tile.kind === "divider";
const clamp = (v: number, low: number, high: number): number => Math.min(Math.max(v, low), Math.max(low, high));
const same = (a: MovePlace, b: MovePlace | undefined): boolean => b !== undefined && a.col === b.col && a.row === b.row && a.colSpan === b.colSpan && a.rowSpan === b.rowSpan;
const meet = (a: MovePlace, b: MovePlace): boolean =>
  a.col < b.col + b.colSpan && b.col < a.col + a.colSpan && a.row < b.row + b.rowSpan && b.row < a.row + a.rowSpan;
const placeOf = (t: MovePlace): MovePlace => ({ col: t.col, row: t.row, colSpan: t.colSpan, rowSpan: t.rowSpan });
const foot = (tiles: readonly MovePlace[]): number => Math.max(0, ...tiles.map((t) => t.row + t.rowSpan));

/** The tiles with `first` where they are and every other gone down as far as it
 * must to be free. Tiles that lay on each other before are left so. */
function pushed(tiles: readonly MoveTile[], first: ReadonlySet<string>, was: ReadonlyMap<string, MovePlace>): MoveTile[] {
  const lay = (a: MoveTile, b: MoveTile): boolean => {
    const [p, q] = [was.get(a.id), was.get(b.id)];
    return p !== undefined && q !== undefined && meet(p, q);
  };
  const out = new Map<string, MoveTile>();
  const inOrder = [...tiles].sort((a, b) => a.row - b.row || a.col - b.col);
  for (const tile of [...inOrder.filter((t) => first.has(t.id)), ...inOrder.filter((t) => !first.has(t.id))]) {
    let at = tile;
    if (!first.has(tile.id)) {
      for (let under = [...out.values()].filter((t) => meet(t, at) && !lay(t, at)); under.length > 0; under = [...out.values()].filter((t) => meet(t, at) && !lay(t, at))) {
        at = { ...at, row: Math.min(...under.map((t) => t.row + t.rowSpan).filter((row) => row > at.row)) };
      }
    }
    out.set(tile.id, at);
  }
  return tiles.map((tile) => out.get(tile.id)!);
}

function done(page: GridMovePage, tiles: readonly MoveTile[], how: MoveResult["how"], first: readonly string[]): MoveResult {
  const was = new Map(page.tiles.map((t) => [t.id, placeOf(t)]));
  const now = pushed(tiles, new Set(first), was);
  const changed = now.filter((t) => !same(t, was.get(t.id))).map((t) => t.id);
  const places = Object.fromEntries(now.map((t) => [t.id, placeOf(t)]));
  if (changed.length === 0 && now.length === page.tiles.length) return { how: "none", places, changed };
  const end = foot(now);
  // No page runs past the last row, as on an iPhone page.
  if (end > WATCH_EDITOR_MAX_ROWS && end > foot(page.tiles)) return nothing(page);
  // One screen gets no longer, and one that is too long already may shrink.
  if (page.one && end > page.rows && end > foot(page.tiles)) return { how: "full", places: Object.fromEntries(was), changed: [], full: "screen" };
  return { how, places, changed };
}

const nothing = (page: GridMovePage): MoveResult => ({ how: "none", places: Object.fromEntries(page.tiles.map((t) => [t.id, placeOf(t)])), changed: [] });

/** The first cell of a page a tile of this size is free in, lane by lane. */
function firstFree(page: GridMovePage, colSpan: number, rowSpan: number): MovePlace {
  const columns = columnsOf(page), end = foot(page.tiles);
  for (let lane = 0; lane < columns; lane += PHONE_COLUMNS) {
    const last = page.one ? page.rows - rowSpan : end;
    for (let row = 0; row <= last; row += 1) {
      for (let col = lane; col + colSpan <= Math.min(columns, Math.max(lane + PHONE_COLUMNS, lane + colSpan)); col += 1) {
        const at = { col, row, colSpan, rowSpan };
        if (page.tiles.every((t) => !meet(t, at)) && (page.tiles.some((t) => t.col >= lane && t.col < lane + PHONE_COLUMNS && t.row + t.rowSpan >= row) || row === 0)) return at;
      }
    }
  }
  return { col: 0, row: end, colSpan, rowSpan };
}

function added(page: GridMovePage, tile: MoveNewTile, at: MovePlace | { x: number; y: number } | "end" | undefined): MoveResult {
  if (page.tiles.some((t) => t.id === tile.id)) return nothing(page);
  const columns = columnsOf(page), size = moveNewSize(tile, page.device);
  let { colSpan } = size, { rowSpan } = size;
  let place: MovePlace;
  if (at === undefined) place = firstFree(page, colSpan, rowSpan);
  else if (at === "end") place = { col: 0, row: foot(page.tiles), colSpan, rowSpan };
  else if ("x" in at) place = { col: clamp(Math.round(at.x - colSpan / 2), 0, columns - colSpan), row: Math.max(0, Math.round(at.y - rowSpan / 2)), colSpan, rowSpan };
  else {
    // A gap: the tile takes the size it has, or less where the gap is smaller.
    if (moveTileWorks(tile, page.device, Math.min(colSpan, at.colSpan), Math.min(rowSpan, at.rowSpan))) {
      colSpan = Math.min(colSpan, at.colSpan);
      rowSpan = Math.min(rowSpan, at.rowSpan);
    }
    place = { col: clamp(at.col, 0, columns - colSpan), row: at.row, colSpan, rowSpan };
  }
  const { colSpan: _w, rowSpan: _h, mates: _m, keepsWidth: _k, ...traits } = tile;
  return done(page, [...page.tiles, { ...traits, ...place }], "free", [tile.id]);
}

/** `movePage` for any page. */
export function movePage(page: GridMovePage, move: PageMove): MoveResult {
  if (!isWide(page)) return movePhonePage(page, move);
  const columns = columnsOf(page);
  const by = (ids: readonly string[], change: (t: MoveTile) => MovePlace, how: MoveResult["how"]): MoveResult => {
    const picked = new Set(ids);
    if (!page.tiles.some((t) => picked.has(t.id))) return nothing(page);
    return done(page, page.tiles.map((t) => (picked.has(t.id) ? { ...t, ...change(t) } : t)), how, ids);
  };
  /** The picked tiles moved together, as far as the page goes. */
  const shifted = (ids: readonly string[], cols: number, rows: number): MoveResult => {
    const picked = page.tiles.filter((t) => ids.includes(t.id));
    const across = clamp(cols, -Math.min(...picked.map((t) => t.col)), columns - Math.max(...picked.map((t) => t.col + t.colSpan)));
    const down = Math.max(rows, -Math.min(...picked.map((t) => t.row)));
    return by(ids, (t) => ({ ...placeOf(t), col: t.col + across, row: t.row + down }), "free");
  };
  const sized = (t: MoveTile, colSpan: number, rowSpan: number, col = t.col, row = t.row): MovePlace => {
    const wide = clamp(colSpan, 1, columns - col), tall = isHeader(t) ? 1 : Math.max(1, rowSpan);
    // Never too small for what it is, unless it is so already.
    return !moveTileWorks(t, page.device, wide, tall) && moveTileWorks(t, page.device, t.colSpan, t.rowSpan) ? placeOf(t) : { col, row, colSpan: wide, rowSpan: tall };
  };
  switch (move.do) {
    case "drop": {
      // Let go over the middle of a tile as large as itself, the two change
      // places.
      const own = page.tiles.find((t) => t.id === move.id);
      const over = own && page.tiles.find((t) => t.id !== own.id && t.colSpan === own.colSpan && t.rowSpan === own.rowSpan
        && Math.abs(t.col - move.left) <= t.colSpan / 2 && Math.abs(t.row - move.top) <= t.rowSpan / 2);
      if (own !== undefined && over !== undefined) {
        const to = { [own.id]: over, [over.id]: own };
        return { ...by([own.id, over.id], (t) => placeOf(to[t.id]!), "swap"), with: over.id };
      }
      return by([move.id], (t) => ({ ...placeOf(t), col: clamp(Math.round(move.left), 0, columns - t.colSpan), row: Math.max(0, Math.round(move.top)) }), "free");
    }
    case "dropMany":
      return shifted(move.ids, Math.round(move.cols), Math.round(move.rows));
    case "pull": {
      const cols = move.cols ?? 0, rows = move.rows ?? 0;
      return by([move.id], (t) => {
        if (move.side === "left") {
          const col = clamp(t.col + cols, 0, t.col + t.colSpan - 1);
          return sized(t, t.col + t.colSpan - col, t.rowSpan, col);
        }
        if (move.side === "top") {
          const row = clamp(t.row + rows, 0, t.row + t.rowSpan - 1);
          return sized(t, t.colSpan, t.row + t.rowSpan - row, t.col, row);
        }
        return sized(t, t.colSpan + (move.side === "bottom" ? 0 : cols), t.rowSpan + (move.side === "right" ? 0 : rows));
      }, "size");
    }
    case "size":
      return by(move.ids, (t) => {
        const to = (now: number, asked: number | undefined) => (asked === undefined ? now : move.by === true ? now + asked : asked);
        return sized(t, to(t.colSpan, move.cols), to(t.rowSpan, move.rows));
      }, "size");
    case "step":
      return page.tiles.some((t) => move.ids.includes(t.id))
        ? shifted(move.ids, move.to === "left" ? -1 : move.to === "right" ? 1 : 0, move.to === "up" ? -1 : move.to === "down" ? 1 : 0) : nothing(page);
    case "add":
      return added(page, move.tile, move.at);
    case "remove": {
      const left = page.tiles.filter((t) => !move.ids.includes(t.id));
      return { how: left.length === page.tiles.length ? "none" : "page", places: Object.fromEntries(left.map((t) => [t.id, placeOf(t)])), changed: [] };
    }
    case "settle":
      return settlePage(page, move.first, move.was);
    // Closing up, tidying and filling need the lanes.
    default:
      return nothing(page);
  }
}

/** `settlePage` for any page: `first` stay, what lies on them goes down. */
export function settlePage(page: GridMovePage, first: readonly string[], was: readonly MoveTile[] = []): MoveResult {
  if (!isWide(page)) return movePhonePage(page, { do: "settle", first, was });
  const now = pushed(page.tiles, new Set(first), new Map(was.map((t) => [t.id, placeOf(t)])));
  const changed = now.filter((t, i) => !same(t, page.tiles[i])).map((t) => t.id);
  return { how: changed.length === 0 ? "none" : "page", places: Object.fromEntries(now.map((t) => [t.id, placeOf(t)])), changed };
}

/** `makeItScroll` for any page. */
export function makeItScroll(page: GridMovePage, move: PageMove): MoveResult {
  return isWide(page) ? movePage({ ...page, one: false }, move) : makePhoneScroll(page, move);
}

/** `pageGaps` for any page: in a lane as wide as an iPhone page its own, and
 * what is left under each lane at the foot of the page. */
export function pageGaps(page: GridMovePage): MovePlace[] {
  if (!isWide(page)) return phoneGaps(page);
  const parts = padParts(page.tiles, columnsOf(page));
  const end = page.one ? page.rows : foot(page.tiles);
  return parts.filter((part) => part.cut === null).flatMap((part) => {
    const last = part.row + part.height >= parts[0]!.height, height = last ? end - part.row : part.height;
    if (part.width === PHONE_COLUMNS) return phoneGaps(laneAlone(page, part, height)).map((gap) => ({ ...gap, col: gap.col + part.col, row: gap.row + part.row }));
    const left = height - part.used;
    return left < 2 ? [] : [{ col: part.col, row: part.row + part.used, colSpan: part.width, rowSpan: left }];
  });
}

/** One lane as a page of its own, `rows` tall. */
function laneAlone(page: GridMovePage, part: PadPart, rows: number): MovePage {
  return { device: page.device, one: true, rows, tiles: part.tiles.map((i) => page.tiles[i]!).map((t) => ({ ...t, col: t.col - part.col, row: t.row - part.row })) };
}

/** `pageBlanks` for any page. */
export function pageBlanks(page: GridMovePage): MovePlace[] {
  return isWide(page) ? [] : phoneBlanks(page);
}

/** `closeGap` for any page. */
export function closeGap(page: GridMovePage, at: MovePlace): MoveResult {
  return isWide(page) ? nothing(page) : closePhoneGap(page, at);
}
