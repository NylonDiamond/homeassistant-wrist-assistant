// An iPad page's tiles in the 12 columns of an iPhone's, for a copy of it. Home
// Assistant makes the copy (`narrow` in `pad_pages.py`, which says the rule in
// words), and this is the same rule for the picture in the copy dialog. Both
// run the cases of `test/fixtures-pages/copy/narrow.json`.
//
// The picture an iPad itself draws when it is narrow is `pad-turn.ts`, which is
// never stored.

import { PAD_COLUMNS, PHONE_COLUMNS } from "../page-kind.js";

export interface NarrowPlace { col: number; row: number; colSpan: number; rowSpan: number }
type At = NarrowPlace & { at: number };

/** Where a page, and a part of 24, may be cut, the likeliest first. */
const CUTS: Readonly<Record<number, readonly (readonly number[])[]>> = { [PAD_COLUMNS]: [[12, 24], [18], [12], [24]], 24: [[12]] };
/** What a part of this many columns keeps of its height when it gets 12. */
const HEIGHT_KEPT: Readonly<Record<number, number>> = { 24: 2 / 3, 36: 1 / 2 };
const LOW_ROWS = 4;

const endOf = (tile: NarrowPlace): number => tile.row + tile.rowSpan;

/** Where a part from `left` to `right` can be cut: no tile reaches across.
 * Counted from `left`. */
function uncrossed(tiles: readonly At[], left: number, right: number): Set<number> {
  return new Set((CUTS[right - left] ?? []).flat().filter((cut) => tiles.every((t) => t.col >= left + cut || t.col + t.colSpan <= left + cut)));
}

/** A part from the top down, each piece with the columns it is cut at: rows no
 * tile reaches out of, and those that can be cut at the same columns together. */
function partsOf(tiles: readonly At[], left: number, right: number): { way: readonly number[]; tiles: At[] }[] {
  const ways = CUTS[right - left] ?? [];
  const bands: At[][] = [];
  let end = 0;
  for (const tile of [...tiles].sort((a, b) => a.row - b.row || a.col - b.col)) {
    if (bands.length > 0 && tile.row < end) bands.at(-1)!.push(tile);
    else bands.push([tile]);
    end = Math.max(end, endOf(tile));
  }
  const out: { cuts: Set<number>; tiles: At[] }[] = [];
  for (const band of bands) {
    const cuts = uncrossed(band, left, right), last = out.at(-1);
    const both = new Set([...(last?.cuts ?? [])].filter((cut) => cuts.has(cut)));
    if (last !== undefined && ways.some((way) => way.every((cut) => both.has(cut)))) {
      last.cuts = both;
      last.tiles.push(...band);
    } else out.push({ cuts, tiles: [...band] });
  }
  return out.map((part) => ({ way: ways.find((way) => way.every((cut) => part.cuts.has(cut))) ?? [], tiles: part.tiles }));
}

/** Where the edges of the tiles of a part lie when it is `down` as high, by the
 * row each is at. A tile of one row keeps it, and moves on what is under it. */
function linesOf(part: readonly At[], start: number, down: number): Map<number, number> {
  const out = new Map<number, number>();
  let last = 0;
  for (const edge of [...new Set(part.flatMap((t) => [t.row, endOf(t)]))].sort((a, b) => a - b)) {
    const under = part.filter((t) => endOf(t) === edge).map((t) => out.get(t.row)! + 1);
    last = Math.max(Math.round((edge - start) * down), last, ...under);
    out.set(edge, last);
  }
  return out;
}

/** The places of the tiles of a page of 36 columns in 12, in the order given:
 * the columns of each part under each other from left to right, and a part that
 * is wider than 12 made smaller. */
export function narrow(tiles: readonly NarrowPlace[]): NarrowPlace[] {
  const out = new Array<NarrowPlace>(tiles.length);

  /** One uncut part at `top`; the row under it. */
  const put = (part: readonly At[], left: number, right: number, top: number): number => {
    const start = Math.min(...part.map((t) => t.row));
    const height = Math.max(...part.map(endOf)) - start;
    const across = PHONE_COLUMNS / (right - left);
    const down = height <= LOW_ROWS ? 1 : HEIGHT_KEPT[right - left] ?? 1;
    const rows = linesOf(part, start, down);
    for (const tile of part) {
      const col = Math.min(Math.round((tile.col - left) * across), PHONE_COLUMNS - 1);
      const end = Math.round((tile.col - left + tile.colSpan) * across);
      const row = rows.get(tile.row)!, last = rows.get(endOf(tile))!;
      out[tile.at] = { col, row: top + row, colSpan: Math.min(Math.max(end - col, 1), PHONE_COLUMNS - col), rowSpan: last - row };
    }
    return top + rows.get(start + height)!;
  };

  const lay = (part: readonly At[], left: number, right: number, from: number): number => {
    let top = from;
    for (const { way, tiles: piece } of partsOf(part, left, right)) {
      if (way.length === 0) {
        top = put(piece, left, right, top);
        continue;
      }
      const edges = [left, ...way.map((cut) => left + cut), right];
      for (let i = 1; i < edges.length; i++) {
        const start = edges[i - 1]!, end = edges[i]!;
        const lane = piece.filter((t) => start <= t.col && t.col < end);
        if (lane.length > 0) top = end - start > 18 ? lay(lane, start, end, top) : put(lane, start, end, top);
      }
    }
    return top;
  };

  lay(tiles.map((tile, at) => ({ ...tile, at })), 0, PAD_COLUMNS, 0);
  return out;
}
