// The lanes of a page: where a page that is wider than one iPhone can be cut
// without cutting a tile. Moving, tidying, headers, name sizes and the closing
// of holes work inside one lane, so what happens in the left column of an iPad
// page leaves the others alone.
//
// Pure, and the same rules as `Shared/Pad/PadLanes.swift` in the app, function
// for function. The cases both run are `test/fixtures-pages/columns/lanes.json`,
// which the app leads; the README there says the rules in words.

import type { MovePlace } from "./page-moves.js";

/** What lanes and turning need to know of a tile. A hidden tile counts as one
 * that is there, so nothing jumps to another column on the day it shows. */
export interface PadTile extends MovePlace {
  id: string;
  /** A header: one row that belongs to what is under it. */
  isHeader?: boolean;
}

/** A piece of the page. Pieces lie side by side or under each other, so all
 * lanes together are the whole page and no two share a cell. */
export interface PadPart {
  col: number;
  width: number;
  row: number;
  /** All its rows, free ones at the bottom too. */
  height: number;
  /** The rows down to its lowest tile. */
  used: number;
  /** Its tiles, as places in the list that was handed in. */
  tiles: number[];
  /** The part it was cut from, as a place in the list of parts. Null: the page. */
  parent: number | null;
  /** How it was cut in turn. Null: it was not, so it is a lane. */
  cut: "columns" | "rows" | null;
}

export const PAD_COLUMNS = 36;
/** As wide as an iPhone page. */
export const PAD_LANE = 12;
/** Half an iPad page: how a page made to fill the screen is shared. */
export const PAD_HALF = 18;

/** The place inside the columns, whatever was saved. */
export function padClamped(at: MovePlace, columns: number): MovePlace {
  const col = Math.min(Math.max(at.col, 0), columns - 1);
  return { col, row: Math.max(at.row, 0), colSpan: Math.min(Math.max(at.colSpan, 1), columns - col), rowSpan: Math.max(at.rowSpan, 1) };
}

/** The page and all its parts. The page is the first, a part comes before what
 * it was cut into, and those go from left to right or from top to bottom. */
export function padParts(tiles: readonly PadTile[], columns: number): PadPart[] {
  const at = tiles.map((t) => padClamped(t, columns));
  const height = at.reduce((h, t) => Math.max(h, t.row + t.rowSpan), 0);
  const parts: PadPart[] = [];

  const usedIn = (list: readonly number[], row: number): number => list.reduce((u, i) => Math.max(u, at[i]!.row + at[i]!.rowSpan - row), 0);

  /** The column lines inside a part that none of these tiles crosses. */
  const linesIn = (part: PadPart, list: readonly number[]): number[] => {
    const lines = part.width === PAD_COLUMNS ? [PAD_LANE, PAD_HALF, 2 * PAD_LANE] : part.width === 2 * PAD_LANE ? [part.col + PAD_LANE] : [];
    return lines.filter((x) => list.every((i) => at[i]!.col >= x || at[i]!.col + at[i]!.colSpan <= x));
  };

  /** Thirds or halves. Halves only when no third fits, or when a tile is just
   * as wide as a half: that is a page that was made to fill. */
  const chosen = (part: PadPart, list: readonly number[]): number[] => {
    const lines = linesIn(part, list);
    if (part.width !== PAD_COLUMNS || !lines.includes(PAD_HALF)) return lines;
    const half = list.some((i) => at[i]!.colSpan === PAD_HALF && (at[i]!.col === 0 || at[i]!.col === PAD_HALF));
    return half || lines.length === 1 ? [PAD_HALF] : lines.filter((x) => x !== PAD_HALF);
  };

  const add = (part: Omit<PadPart, "used" | "cut">): void => {
    const me = parts.length;
    const mine: PadPart = { ...part, used: usedIn(part.tiles, part.row), cut: null };
    parts.push(mine);

    const lines = chosen(mine, mine.tiles);
    if (lines.length > 0) {
      mine.cut = "columns";
      const edges = [mine.col, ...lines, mine.col + mine.width];
      for (let k = 0; k + 1 < edges.length; k += 1) {
        const [from, to] = [edges[k]!, edges[k + 1]!];
        add({ col: from, width: to - from, row: mine.row, height: mine.height, tiles: mine.tiles.filter((i) => at[i]!.col >= from && at[i]!.col < to), parent: me });
      }
      return;
    }

    // Rows are cut only where that lets a part be cut in columns: rows that can
    // be cut at the same line stay together, and so do rows that can not be cut.
    const groups: { tiles: number[]; row: number; lines: number[] }[] = [];
    if (mine.width > PAD_LANE && mine.width !== PAD_HALF) {
      for (const band of rowsOf(mine.tiles, at)) {
        const can = linesIn(mine, band);
        const last = groups.at(-1);
        const both = last?.lines.filter((x) => can.includes(x)) ?? [];
        if (last && (both.length > 0 || (can.length === 0 && last.lines.length === 0))) {
          last.tiles.push(...band);
          last.lines = both;
        } else groups.push({ tiles: [...band], row: Math.min(...band.map((i) => at[i]!.row)), lines: can });
      }
    }
    if (groups.length < 2) return;
    mine.cut = "rows";
    groups.forEach((g, k) => {
      const row = k === 0 ? mine.row : g.row;
      const end = groups[k + 1]?.row ?? mine.row + mine.height;
      add({ col: mine.col, width: mine.width, row, height: end - row, tiles: g.tiles.sort((a, b) => a - b), parent: me });
    });
  };
  add({ col: 0, width: columns, row: 0, height, tiles: tiles.map((_, i) => i), parent: null });
  return parts;
}

/** The tiles of each stretch of rows that no tile crosses the end of. */
function rowsOf(list: readonly number[], at: readonly MovePlace[]): number[][] {
  const out: number[][] = [];
  let end = -1;
  for (const i of [...list].sort((a, b) => at[a]!.row - at[b]!.row || a - b)) {
    if (at[i]!.row >= end) out.push([]);
    out.at(-1)!.push(i);
    end = Math.max(end, at[i]!.row + at[i]!.rowSpan);
  }
  return out;
}

/** The lanes: the parts that were not cut. One with no tiles is a free column. */
export function padLanes(tiles: readonly PadTile[], columns: number): PadPart[] {
  return padParts(tiles, columns).filter((p) => p.cut === null);
}

/** The lane a tile is in, as a place in the list of parts. */
export function padLaneOf(parts: readonly PadPart[], tile: number): number | null {
  const at = parts.findIndex((p) => p.cut === null && p.tiles.includes(tile));
  return at < 0 ? null : at;
}

/** The lane at a cell. Under the page it is the lane that ends the page there. */
export function padLaneAt(parts: readonly PadPart[], col: number, row: number): number | null {
  let found: number | null = null;
  parts.forEach((p, i) => {
    if (p.cut === null && col >= p.col && col < p.col + p.width && (p.row <= row || found === null)) found = i;
  });
  return found;
}

/** A lane got longer or shorter: how many rows each tile of the page moves, in
 * the order the tiles were handed in. Only what is under the lane moves, and
 * only when no lane beside it still reaches further down. Tiles in the lane
 * itself get 0: whoever moved them knows where they are. */
export function padShifts(parts: readonly PadPart[], lane: number, used: number): number[] {
  const shifts: number[] = parts[0]!.tiles.map(() => 0);
  let child = lane;
  let now = used;
  for (let up = parts[child]!.parent; up !== null; up = parts[child]!.parent) {
    const more = now - parts[child]!.used;
    const beside = parts.filter((p) => p.parent === up);
    if (parts[up]!.cut === "columns") {
      now = beside.reduce((most, p) => Math.max(most, p === parts[child] ? now : p.used), 0);
    } else {
      for (const p of beside) if (p.row > parts[child]!.row) for (const i of p.tiles) shifts[i] = shifts[i]! + more;
      now = beside.at(-1) === parts[child] ? parts[child]!.row - parts[up]!.row + now : parts[up]!.used + more;
    }
    child = up;
  }
  return shifts;
}
