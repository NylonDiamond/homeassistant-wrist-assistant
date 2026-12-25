// An iPhone page made to fill an iPad: where each of its tiles goes. Home
// Assistant makes the page (`pad_fill.py`, which says the rule in words), and
// this is the same rule for the picture in the panel's copy dialog. Both run
// the cases of `test/fixtures-pages/copy/pad.json`.

import { liveTileFace } from "./live-tiles.js";
import { type WatchPageTile, tileEntityId, tileGeometry } from "./model.js";

export const PAD_COLUMNS = 36;
export const PAD_ROWS = 21;
const PHONE_COLUMNS = 12;

// How many times as high a piece gets at most. Picked by eye, see `pad_fill.py`.
const MOST = 2.0;
const LOW_ROWS = 4;
const MOST_LOW = 2.5;
const PICTURES: ReadonlySet<string | undefined> = new Set(["map", "camera"]);
const MOST_PICTURE = 3.0;
const MOST_SHORT = 2.6;
const MOST_WIDE = 8 / 3;
const FULL = 0.92;
const SHAPE = 0.25;
/** The next good height of a face that is drawn low. */
const NEXT_HEIGHT: Readonly<Record<string, number>> = { player: 5, scenes: 4, cabin: 4, climate: 6, alarm: 4, timer: 4 };

export interface PadPlace { col: number; row: number; colSpan: number; rowSpan: number }
/** A tile to place. `face` is its live tile's face, `player` or `head`. */
export interface PadTile extends PadPlace { face?: string }

/** A tile on its way: which one of the page it is, its place, its face. */
interface Tile { at: number; col: number; row: number; cols: number; rows: number; face: string | undefined }
/** Rows of a page that no tile reaches out of, counted from 0. */
interface Piece { rows: number; tiles: Tile[] }

const isHead = (piece: Piece): boolean => piece.tiles.length === 1 && piece.tiles[0]!.face === "head";
const sum = (values: readonly number[]): number => values.reduce((all, one) => all + one, 0);
const clamp = (value: number, least: number, most: number): number => Math.min(Math.max(value, least), most);

function read(tiles: readonly PadTile[]): Tile[] {
  return tiles.map((tile, at) => {
    const cols = clamp(tile.colSpan, 1, PHONE_COLUMNS);
    return { at, col: clamp(tile.col, 0, PHONE_COLUMNS - cols), row: Math.max(tile.row, 0), cols, rows: Math.max(tile.rowSpan, 1), face: tile.face };
  });
}

// ── the pieces ───────────────────────────────────────────────────────────

/** The pieces from the top down, as small as they can be. */
function cut(tiles: readonly Tile[]): Piece[] {
  const out: Piece[] = [];
  let start = 0;
  let end = 0;
  for (const tile of [...tiles].sort((a, b) => a.row - b.row || a.col - b.col || a.at - b.at)) {
    if (out.length === 0 || tile.row >= end) {
      out.push({ rows: 0, tiles: [] });
      start = end = tile.row;
    }
    end = Math.max(end, tile.row + tile.rows);
    const piece = out[out.length - 1]!;
    piece.tiles.push({ ...tile, row: tile.row - start });
    piece.rows = end - start;
  }
  return out;
}

/** Pieces under each other as one. */
function joined(pieces: readonly Piece[]): Piece {
  const tiles: Tile[] = [];
  let top = 0;
  for (const piece of pieces) {
    tiles.push(...piece.tiles.map((tile) => ({ ...tile, row: tile.row + top })));
    top += piece.rows;
  }
  return { rows: top, tiles };
}

/** The pieces that may stand in different columns: a heading keeps the piece
 * after it, and with `sections` all up to the next heading. */
function groups(pieces: readonly Piece[], sections: boolean): Piece[] {
  const out: Piece[][] = [];
  for (const piece of pieces) {
    const last = out[out.length - 1];
    if (last !== undefined && (isHead(last[last.length - 1]!) || (sections && isHead(last[0]!) && !isHead(piece)))) last.push(piece);
    else out.push([piece]);
  }
  return out.map(joined);
}

/** Every way to cut a list of `length` things at `count` places, in order. */
function cutsOf(length: number, count: number, from = 0): number[][] {
  if (count === 0) return [[]];
  return Array.from({ length: length - from + 1 }, (_, i) => from + i).flatMap((at) => cutsOf(length, count - 1, at).map((rest) => [at, ...rest]));
}

/** The page as at most `most` columns in reading order: of all ways the one
 * whose longest column is shortest, then the most even one. */
function shared(tiles: readonly Tile[], most: number): Piece[] {
  const pieces = cut(tiles);
  let found = groups(pieces, true);
  if (found.length < most) found = groups(pieces, false);
  const count = Math.min(most, found.length);
  if (count === 0) return [];
  const tops = [0];
  for (const group of found) tops.push(tops[tops.length - 1]! + group.rows);
  let best: { longest: number; squares: number; cuts: number[] } | undefined;
  for (const inner of cutsOf(found.length, count - 1)) {
    const cuts = [0, ...inner, found.length];
    const heights = cuts.slice(1).map((end, i) => tops[end]! - tops[cuts[i]!]!);
    const longest = Math.max(...heights);
    const squares = sum(heights.map((rows) => rows * rows));
    if (best === undefined || longest < best.longest || (longest === best.longest && squares < best.squares)) best = { longest, squares, cuts };
  }
  const { cuts } = best!;
  return cuts.slice(1).map((end, i) => joined(found.slice(cuts[i], end)));
}

// ── growing ──────────────────────────────────────────────────────────────

function mostRows(piece: Piece, short: boolean, wide: boolean): number {
  if (piece.tiles.every((tile) => PICTURES.has(tile.face))) return Math.round(piece.rows * MOST_PICTURE);
  if (wide) return Math.round(piece.rows * MOST_WIDE);
  if (short) return Math.round(piece.rows * MOST_SHORT);
  return Math.round(piece.rows * (piece.rows <= LOW_ROWS ? MOST_LOW : MOST));
}

/** The good height of a piece that would get `rows`: what is drawn low stays
 * low, or gets its next good height when it is nearly there. */
function good(piece: Piece, rows: number): number {
  if (rows === piece.rows) return rows;
  const nexts = piece.tiles.flatMap((tile) => {
    const next = tile.rows === piece.rows && tile.face !== undefined ? NEXT_HEIGHT[tile.face] : undefined;
    return next === undefined ? [] : [next];
  });
  if (nexts.every((least) => rows >= least)) return rows;
  const most = Math.max(...nexts);
  return rows >= most - 1 ? most : piece.rows;
}

/** Both edges are rounded, so that what lay on one line still does. */
function scaled(piece: Piece, rows: number): Piece {
  const by = rows / piece.rows;
  return {
    rows,
    tiles: piece.tiles.map((tile) => {
      const row = Math.round(tile.row * by);
      return { ...tile, row, rows: Math.round((tile.row + tile.rows) * by) - row };
    }),
  };
}

/** A column whose pieces grow until it is `rows` high, or as far as each may. A
 * `wide` one is 24 columns. */
function grown(column: Piece, rows: number, short: boolean, wide = false): Piece {
  const pieces = cut(column.tiles);
  const free = pieces.filter((piece) => !isHead(piece));
  const want = rows - sum(pieces.filter(isHead).map((piece) => piece.rows));
  // What is only a line gets a little less.
  const weights = free.map((piece) => (piece.rows < 3 ? piece.rows * 0.8 : piece.rows));
  const total = sum(weights);
  const most = free.map((piece) => mostRows(piece, short, wide));
  const high = free.map((piece, i) => good(piece, Math.max(piece.rows, Math.min(Math.round((weights[i]! / total) * want), most[i]!))));
  let left = want - sum(high);
  const order = free.map((_, i) => i).sort((a, b) => free[b]!.rows - free[a]!.rows);
  for (let moved = true; left !== 0 && moved;) {
    moved = false;
    const step = left > 0 ? 1 : -1;
    for (const at of order) {
      const to = high[at]! + step;
      if (left !== 0 && to >= free[at]!.rows && to <= most[at]! && good(free[at]!, to) === to) {
        high[at] = to;
        left -= step;
        moved = true;
      }
    }
  }
  let next = 0;
  return joined(pieces.map((piece) => (isHead(piece) ? piece : scaled(piece, high[next++]!))));
}

/** The places of the `count` tiles of a page, in the page's order, with each
 * column as wide as its one of `widths`, or all as the only one. */
function placed(count: number, columns: readonly Piece[], ...widths: readonly number[]): PadPlace[] {
  const out = new Array<PadPlace>(count);
  let start = 0;
  columns.forEach((column, place) => {
    const width = widths[place % widths.length]!;
    const by = width / PHONE_COLUMNS;
    for (const tile of column.tiles) {
      const left = Math.round(tile.col * by);
      out[tile.at] = { col: start + left, row: tile.row, colSpan: Math.round((tile.col + tile.cols) * by) - left, rowSpan: tile.rows };
    }
    start += width;
  });
  return out;
}

// ── columns that are not equal ───────────────────────────────────────────

/** A column with less side by side, for one of 12 that has rows to spare: a row
 * of two or four that are alike in two rows, or with `alone` every tile in a
 * row of its own. */
function loosened(column: Piece, alone: boolean): Piece {
  return joined(cut(column.tiles).flatMap((piece): Piece[] => {
    const count = piece.tiles.length;
    const width = Math.floor(PHONE_COLUMNS / count);
    if (count === 1) return [piece];
    if (alone) return piece.tiles.map((tile) => ({ rows: tile.rows, tiles: [{ ...tile, col: 0, row: 0, cols: PHONE_COLUMNS }] }));
    if ((count !== 2 && count !== 4) || !piece.tiles.every((tile) => tile.cols === width && tile.rows === piece.rows)) return [piece];
    const half = count / 2;
    return [0, half].map((start) => ({ rows: piece.rows, tiles: piece.tiles.slice(start, start + half).map((tile, at) => ({ ...tile, col: at * 2 * width, cols: 2 * width })) }));
  }));
}

/** What is wrong with a page of places that fit the screen, in millionths: what
 * it leaves empty, and how far its tiles are out of shape. */
function costOf(given: readonly Tile[], places: readonly PadPlace[], columns: number, rows: number): number {
  const screen = columns * rows;
  let bent = 0;
  given.forEach((tile, i) => {
    const place = places[i]!;
    if (tile.face !== "head" && !PICTURES.has(tile.face)) bent += place.colSpan * place.rowSpan * Math.abs(Math.log(((place.rowSpan / tile.rows) * tile.cols) / place.colSpan));
  });
  return Math.round((1 - cellsOf(places) / screen + (SHAPE * bent) / screen) * 1_000_000);
}

const cellsOf = (places: readonly PadPlace[]): number => sum(places.map((place) => place.colSpan * place.rowSpan));

/** The page in every way with a column of 24 and one of 12 after it, as far as
 * both fit `rows`. */
function uneven(given: readonly Tile[], rows: number): PadPlace[][] {
  const found = groups(cut(given), false);
  const out: PadPlace[][] = [];
  for (let at = 1; at < found.length; at++) {
    const wide = joined(found.slice(0, at)), side = joined(found.slice(at));
    if (wide.rows > rows) break;
    const tall = grown(wide, rows, false, true);
    for (const low of [side, loosened(side, false), loosened(side, true)]) {
      if (low.rows > rows) continue;
      let high = grown(low, rows, false);
      if (high.rows < rows) high = grown(low, rows, true);
      out.push(placed(given.length, [tall, high], 2 * PHONE_COLUMNS, PHONE_COLUMNS));
    }
  }
  return out;
}

// ── what others call ─────────────────────────────────────────────────────

/** The places of the tiles of a 12 column page on one of `columns` that fills
 * `rows`, in the order given. No tile gets smaller, and none lies on another
 * that did not before. */
export function fill(tiles: readonly PadTile[], columns = PAD_COLUMNS, rows = PAD_ROWS): PadPlace[] {
  const given = read(tiles);
  const across = Math.floor(columns / PHONE_COLUMNS);
  let best: { off: number; page: Piece[]; width: number } | undefined;
  for (const count of [Math.max(across - 1, 1), across]) {
    const page = shared(given, count);
    if (page.length === 0) return [];
    // One lone column is not as wide as the page.
    const width = Math.min(Math.floor(columns / page.length), (PHONE_COLUMNS * 3) / 2);
    const longest = (Math.max(...page.map((column) => column.rows)) * width) / PHONE_COLUMNS;
    const off = Math.abs(Math.log(rows / longest));
    if (best === undefined || off < best.off) best = { off, page, width };
  }
  const { page, width } = best!;
  let done = page.map((column) => grown(column, rows, false));
  if (Math.max(...done.map((column) => column.rows)) < rows) done = page.map((column) => grown(column, rows, true));
  const out = placed(given.length, done, width);
  if (columns !== PAD_COLUMNS || cellsOf(out) / (columns * rows) >= FULL || Math.max(...done.map((column) => column.rows)) > rows) return out;
  let least = { places: out, cost: costOf(given, out, columns, rows) };
  for (const places of uneven(given, rows)) {
    const cost = costOf(given, places, columns, rows);
    if (cost < least.cost) least = { places, cost };
  }
  return least.places;
}

/** The same tiles in columns of 12, each as big as it is: for a page whose
 * tiles come and go. */
export function share(tiles: readonly PadTile[], columns = PAD_COLUMNS): PadPlace[] {
  const given = read(tiles);
  return placed(given.length, shared(given, Math.floor(columns / PHONE_COLUMNS)), PHONE_COLUMNS);
}

/** The face of a stored tile, as far as this file asks. */
function faceOf(tile: WatchPageTile): string | undefined {
  if (tileEntityId(tile).startsWith("divider.")) return "head";
  return tile.tileControl === "player" ? "player" : liveTileFace(tile)?.id;
}

/** Whether most tiles of a page are away until something happens (Right Now):
 * none of them should grow into a room that is only there while the others are
 * gone. */
export function comesAndGoes(tiles: readonly WatchPageTile[]): boolean {
  return 2 * tiles.filter((tile) => Boolean(tile.showWhen) || Boolean(tile.showWhenTemplate)).length > tiles.length;
}

/** The tiles of an iPhone page as an iPad page of 36 columns holds them, in
 * reading order: made to fill it, or only shared without `grow`. */
export function padTiles(tiles: readonly WatchPageTile[], grow = !comesAndGoes(tiles)): WatchPageTile[] {
  const given = tiles.map((tile): PadTile => {
    const face = faceOf(tile);
    return { ...tileGeometry(tile), ...(face === undefined ? {} : { face }) };
  });
  const places = grow ? fill(given) : share(given);
  return tiles
    .map((tile, i) => ({ ...tile, gridCol: places[i]!.col, gridRow: places[i]!.row, colSpan: places[i]!.colSpan, rowSpan: places[i]!.rowSpan }))
    .sort((a, b) => a.gridRow - b.gridRow || a.gridCol - b.gridCol);
}
