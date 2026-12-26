// How tiles move on a page: where a dragged tile lands, what gives way when a
// tile grows, where a new one goes, and what closes up behind one that leaves.
//
// Pure: a page's places go in, the places after the move come out. Nothing
// here knows of pointers, points or documents. The iPhone's editor has the
// same rules (`PageEditRules.swift`), and the two are held together by
// `test/fixtures-pages/moves/*.json`; its README says every rule in words.
// Change a rule in both, with a case for it.
//
// Every place is in cells: 12 columns across, rows as tall as a column is
// wide. `rows` is what the device's real screen shows without a scroll.

import { LIVE_FACES } from "./live-tiles.js";
import table from "./page-moves.json";

// ── what goes in ─────────────────────────────────────────────────────────

export type MoveDevice = "watch" | "iphone";

export interface MovePlace {
  col: number;
  row: number;
  colSpan: number;
  rowSpan: number;
}

/** What the rules need to know of a tile besides its place. */
export interface MoveTraits {
  /** Unique on the page. A tile with no id of its own needs one made up. */
  id: string;
  /** The entity id's part before the dot: `light`, `divider`, `spacer`... */
  kind: string;
  /** What the tile really is under the finger (`watchTileControl`), so a
   * value its kind does not offer is left out. Absent is a button. */
  control?: string;
  /** For a live tile (`control` `live`) that is drawn as one, its face in
   * `live-tiles.json`: its sizes are that face's. */
  live?: string;
  /** Tiles with the same group move as one block and stay touching. */
  group?: string;
  /** Never changes size, whatever happens around it. */
  fixed?: boolean;
  /** Not drawn just now (Show when, a missing entity). Its room stays its
   * own, so no rule reads this: it is here so nobody leaves such a tile out. */
  hidden?: boolean;
}

export interface MoveTile extends MoveTraits, MovePlace {}

export interface MovePage {
  device: MoveDevice;
  /** Columns across, 12 when absent. An iPad page has 36, and is moved lane by
   * lane (`pad-moves.ts`): in here the tiles are always one lane, this wide. */
  columns?: number;
  /** Rows on one screen of the real device. */
  rows: number;
  /** One screen: the page never gets longer than `rows`. */
  one: boolean;
  /** Every tile of the page, in the page's own order. Ties go to the first. */
  tiles: readonly MoveTile[];
}

/** A new tile. With spans it wants that size, else its kind's. */
export interface MoveNewTile extends MoveTraits {
  colSpan?: number;
  rowSpan?: number;
  /** Tiles that came just before it, in the same visit. Only a row that is
   * all theirs makes room for it: a tile that was there keeps its size. */
  mates?: readonly string[];
  /** A copy of another tile: in a row of its own it is as wide as it asks for,
   * and not as wide as the page. */
  keepsWidth?: boolean;
  /** The tile picked when it was asked for: on an iPad page the new one goes to
   * its lane. */
  near?: string;
}

/** Where a dragged tile is, in cells from the page's top left. The line
 * between two rows is a whole number, in the middle of the gap. */
export interface MovePoint {
  /** The finger. */
  x: number;
  y: number;
  /** The top left corner of the tile it holds. */
  left: number;
  top: number;
}

export type MoveSide = "left" | "right" | "top" | "bottom" | "corner";
export type MoveDirection = "left" | "right" | "up" | "down";

/** Any move, as data. `corner` is the bottom right one. */
export type PageMove =
  | ({ do: "drop"; id: string; keepSizes?: boolean } & MovePoint)
  | { do: "dropMany"; ids: readonly string[]; cols: number; rows: number; y: number }
  | { do: "pull"; id: string; side: MoveSide; cols?: number; rows?: number; onlyThis?: boolean }
  | { do: "size"; ids: readonly string[]; cols?: number; rows?: number; by?: boolean }
  | { do: "step"; ids: readonly string[]; to: MoveDirection }
  | { do: "add"; tile: MoveNewTile; at?: { x: number; y: number } | MovePlace | "end" }
  | { do: "remove"; ids: readonly string[] }
  | { do: "close"; at: MovePlace }
  | { do: "tidy" }
  | { do: "fit" }
  | { do: "fill" }
  | { do: "pack" }
  | { do: "settle"; first: readonly string[]; was?: readonly MoveTile[] };

// ── what comes out ───────────────────────────────────────────────────────

/** What a move turned out to be, for the words beside the finger:
 * `free` put there, `line` a row of its own, `beside` next to a tile, `swap`
 * traded places, `size` another size, `page` a change to the whole page.
 * `none` changes nothing. `full` changes nothing either, as there is no room:
 * offer "Make it scroll" when `full` says screen. */
export type MoveHow = "free" | "line" | "beside" | "swap" | "size" | "page" | "full" | "none";

export interface MoveResult {
  how: MoveHow;
  /** Every tile of the page after the move, by id. */
  places: Record<string, MovePlace>;
  /** The tiles whose place or size is another than before, in page order. */
  changed: string[];
  /** The tile traded with. */
  with?: string;
  /** The two sides of that part of the page traded, not two tiles. */
  sides?: true;
  /** The two tiles took each other's size, and `keep` is the page if both
   * keep their own ("Keep sizes"), when that can be done. */
  sized?: true;
  keep?: Record<string, MovePlace>;
  /** Room ran out: on the one screen, or across the row. Beside `size` it
   * says the tile grew only part of the way. */
  full?: "screen" | "row";
}

// ── sizes ────────────────────────────────────────────────────────────────

interface Size {
  cols: number; rows: number; short: number;
  min: number; give: number; hard: number; max: number;
  weight: number; minCols: number; snug: number; perRow: number;
}

const COLUMNS = table.columns;
const LAST_ROW = table.lastRow;
const SIZES = table.sizes as Record<MoveDevice, Record<string, Size>>;
const WORKS = table.works as Record<string, { cols: number; rows: number; to?: number }[]>;
const look = (of: Record<string, string>, key: string): string | undefined => (Object.hasOwn(of, key) ? of[key] : undefined);

/** The sizes of each live tile, out of its face's `first` and `least`: it asks
 * for the first, and gives way down to the lowest and narrowest of the least. */
const LIVE_SIZES: ReadonlyMap<string, Record<MoveDevice, { size: Size; least: readonly (readonly [number, number])[] }>> = new Map(LIVE_FACES.map((face) => {
  const of = (device: MoveDevice) => {
    const { first: [cols, rows], least } = face.size[device];
    const low = Math.min(...least.map(([, r]) => r)), narrow = Math.min(...least.map(([c]) => c));
    return { least, size: { cols, rows, short: rows, min: low, give: low, hard: low, max: Math.max(rows, low) + 2, weight: rows * 5, minCols: narrow, snug: narrow, perRow: Math.floor(table.columns / cols) } };
  };
  return [face.id, { watch: of("watch"), iphone: of("iphone") }];
}));

function sizeFor(tile: Pick<MoveTraits, "kind" | "control" | "live">, device: MoveDevice): Size {
  return (tile.live === undefined ? undefined : LIVE_SIZES.get(tile.live)?.[device].size) ?? SIZES[device][moveSizeName(tile)]!;
}

/** The size as it is for a tile that is wider than a phone, in a lane that is:
 * a picture or a list may be as much taller. */
function wideSize(size: Size, w: number, columns: number): Size {
  if (columns <= COLUMNS || w <= COLUMNS || size.snug < 6) return size;
  return { ...size, max: Math.floor((size.max * w) / COLUMNS), weight: Math.floor((size.weight * w) / COLUMNS) };
}

/** Whether a tile has room at this size for what it is, a live tile's face
 * too; under it the tile is drawn as a button. */
export function moveTileWorks(tile: Pick<MoveTraits, "control" | "live">, device: MoveDevice, cols: number, rows: number): boolean {
  const live = tile.live === undefined ? undefined : LIVE_SIZES.get(tile.live)?.[device];
  return live === undefined ? moveControlWorks(tile.control, cols, rows) : live.least.some(([c, r]) => cols >= c && rows >= r);
}

/** Which row of the sizes table a tile is. */
export function moveSizeName(tile: Pick<MoveTraits, "kind" | "control">): string {
  const control = tile.control ?? "";
  return look(table.kindControls, `${tile.kind}.${control}`) ?? look(table.controls, control) ?? look(table.kinds, tile.kind) ?? "button";
}

/** Whether a control has room to be one at this size; under it the tile is
 * drawn as a button (`watchTileControlFits`). */
export function moveControlWorks(control: string | undefined, cols: number, rows: number): boolean {
  if (control === undefined || !Object.hasOwn(WORKS, control)) return true;
  return WORKS[control]!.some((w) => cols >= w.cols && rows >= w.rows && (w.to === undefined || rows <= w.to));
}

/** The size a new tile of this kind has, on a page or in a lane so wide. */
export function moveNewSize(tile: MoveNewTile, device: MoveDevice, columns = COLUMNS): { colSpan: number; rowSpan: number } {
  const size = sizeFor(tile, device);
  return {
    colSpan: isHeader(tile) ? columns : clamp(whole(tile.colSpan, size.cols, 1), 1, columns),
    rowSpan: whole(tile.rowSpan, size.short, 1),
  };
}

// ── cells ────────────────────────────────────────────────────────────────

interface Cell { c: number; r: number; w: number; h: number }
/** One per tile, in the page's order. A tile that is out has none. */
type Cells = (Cell | undefined)[];

const clamp = (v: number, low: number, high: number): number => Math.max(low, Math.min(high, v));
const whole = (v: number | undefined, fallback: number, low: number): number =>
  (typeof v === "number" && Number.isFinite(v) ? Math.max(low, Math.trunc(v)) : fallback);
const right = (a: Cell): number => a.c + a.w;
const under = (a: Cell): number => a.r + a.h;
const colsMeet = (a: Cell, b: Cell): boolean => a.c < right(b) && b.c < right(a);
const rowsMeet = (a: Cell, b: Cell): boolean => a.r < under(b) && b.r < under(a);
const meet = (a: Cell, b: Cell): boolean => colsMeet(a, b) && rowsMeet(a, b);
const sameCell = (a: Cell | undefined, b: Cell | undefined): boolean =>
  a === b || (a !== undefined && b !== undefined && a.c === b.c && a.r === b.r && a.w === b.w && a.h === b.h);
const copyOf = (C: Cells): Cells => C.map((t) => t && { ...t });
const present = (C: Cells, but = -1): number[] => C.flatMap((t, i) => (t === undefined || i === but ? [] : [i]));
const bottomOf = (C: Cells): number => C.reduce((b, t) => (t === undefined ? b : Math.max(b, under(t))), 0);
const isFree = (C: Cells, t: Cell, but = -1): boolean => !C.some((o, i) => o !== undefined && i !== but && meet(o, t));
const sum = (l: readonly number[]): number => l.reduce((a, b) => a + b, 0);
const isHeader = (t: Pick<MoveTraits, "kind">): boolean => t.kind === "divider";
const isDesigner = (t: Pick<MoveTraits, "kind">): boolean => t.kind === "designer";

function boxOf(C: Cells, ids: readonly number[]): Cell {
  const l = ids.map((i) => C[i]!);
  const c = Math.min(...l.map((t) => t.c)), r = Math.min(...l.map((t) => t.r));
  return { c, r, w: Math.max(...l.map(right)) - c, h: Math.max(...l.map(under)) - r };
}

/** Whether these tiles hang together edge to edge. */
function touching(C: Cells, ids: readonly number[]): boolean {
  const seen = new Set([ids[0]!]), queue = [ids[0]!];
  for (const at of queue) {
    const a = C[at]!;
    for (const i of ids) {
      if (seen.has(i)) continue;
      const b = C[i]!;
      const wide = Math.min(right(a), right(b)) - Math.max(a.c, b.c), tall = Math.min(under(a), under(b)) - Math.max(a.r, b.r);
      if (wide >= 0 && tall >= 0 && wide + tall > 0) { seen.add(i); queue.push(i); }
    }
  }
  return seen.size === ids.length;
}

/** Whole numbers that add up to `total`, shared by weight, each at least its
 * own least. None when the leasts are more than there is. */
function shareOut(total: number, weights: readonly number[], least: readonly number[]): number[] | undefined {
  if (sum(least) > total) return undefined;
  const all = sum(weights);
  const out = weights.map((w, i) => Math.max(least[i]!, Math.floor((total * w) / all)));
  for (let left = total - sum(out); left !== 0; left -= Math.sign(left)) {
    let best = -1, score = 0;
    weights.forEach((w, i) => {
      if (left < 0 && out[i]! <= least[i]!) return;
      const owed = (total * w - out[i]! * all) * Math.sign(left);
      if (best < 0 || owed > score) { best = i; score = owed; }
    });
    out[best]! += Math.sign(left);
  }
  return out;
}

// ── the page a move works on ─────────────────────────────────────────────

interface Board {
  page: MovePage;
  /** How wide it is. */
  columns: number;
  tiles: readonly MoveTraits[];
  sizes: Size[];
  /** The places as they were. */
  start: Cells;
  /** The size each had before the move: another than its place says for a tile
   * that comes from another lane. */
  had: Cells;
  /** The tiles that go up and down together: a group, and tiles that lie on
   * each other since before (they stay as they are until one is moved). */
  blocks: number[][];
  blockOf: number[];
  /** Groups that hung together before, and so must after. */
  groups: number[][];
  /** The page's length before, and the longest it may be after. */
  was: number;
  limit: number;
  /** Set when something could not be done for want of rows. */
  full: boolean;
  /** A button asked for the empty room to go, so packing alone is a change. */
  closing: boolean;
}

interface BoardOptions {
  /** The tiles that are moved: one that lay on another lets go of it. */
  moving?: readonly number[];
  gone?: readonly number[];
  /** Pairs that may stay on each other; by default the pairs that are now. */
  lying?: (a: number, b: number) => boolean;
  closing?: true;
}

function openBoard(page: MovePage, tiles: readonly (MoveTraits & Partial<MovePlace>)[], options: BoardOptions = {}): Board {
  const start: Cells = tiles.map((t) =>
    (t.col === undefined && t.row === undefined
      ? undefined
      : { c: whole(t.col, 0, 0), r: whole(t.row, 0, 0), w: whole(t.colSpan, 1, 1), h: whole(t.rowSpan, 1, 1) }));
  const moving = new Set(options.moving), gone = new Set(options.gone);
  const lying = options.lying ?? ((a: number, b: number) => meet(start[a]!, start[b]!) && moving.has(a) === moving.has(b));
  const label = tiles.map((_, i) => i);
  const root = (i: number): number => (label[i] === i ? i : root(label[i]!));
  const groups = new Map<string, number[]>();
  tiles.forEach((t, i) => {
    if (start[i] === undefined || gone.has(i)) return;
    if (t.group !== undefined) groups.set(t.group, [...(groups.get(t.group) ?? []), i]);
    for (let j = 0; j < i; j++) {
      if (start[j] === undefined || gone.has(j)) continue;
      if ((t.group !== undefined && t.group === tiles[j]!.group) || lying(j, i)) {
        const a = root(i), b = root(j);
        label[Math.max(a, b)] = Math.min(a, b);
      }
    }
  });
  const blockOf = tiles.map((_, i) => root(i));
  const blocks: number[][] = tiles.map(() => []);
  blockOf.forEach((b, i) => blocks[b]!.push(i));
  const was = bottomOf(start);
  return {
    page, columns: page.columns ?? COLUMNS, tiles, start, had: start, blocks, blockOf, was, full: false, closing: options.closing === true,
    sizes: tiles.map((t, i) => wideSize(sizeFor(t, page.device), start[i]?.w ?? 0, page.columns ?? COLUMNS)),
    groups: [...groups.values()].filter((g) => g.length > 1 && touching(start, g)),
    limit: page.one ? Math.max(page.rows, was) : Infinity,
  };
}

const isWatch = (b: Board): boolean => b.page.device === "watch";
/** The most tiles beside each other in a row: 4 on 12 columns. */
const mostInRow = (b: Board): number => Math.floor((4 * b.columns) / COLUMNS);
const works = (b: Board, i: number, w: number, h: number): boolean => moveTileWorks(b.tiles[i]!, b.page.device, w, h);
const groupsHold = (b: Board, C: Cells): boolean => b.groups.every((g) => touching(C, g));

/** Whether the tiles around it may not change this one's size: a header, a
 * designer tile, a fixed one, and one off the grid (an old page), which only
 * its own move pulls in. */
function isLocked(b: Board, C: Cells, i: number): boolean {
  const t = b.tiles[i]!;
  return t.fixed === true || isHeader(t) || isDesigner(t) || right(C[i]!) > b.columns;
}

/** The place a tile has once it is moved: inside the columns, and the
 * whole width for a header. */
function pulledIn(b: Board, C: Cells, i: number): Cell {
  const t = C[i]!;
  if (isHeader(b.tiles[i]!)) return { ...t, c: 0, w: b.columns };
  const w = Math.min(t.w, b.columns);
  return { ...t, w, c: Math.min(t.c, b.columns - w) };
}

/** The narrowest a tile may get here: its kind's least, and never so narrow
 * that its control stops working. Never more than it has. */
function leastCols(b: Board, C: Cells, i: number): number {
  const t = C[i]!;
  if (isLocked(b, C, i)) return t.w;
  let w = t.w;
  const floor = Math.min(t.w, b.sizes[i]!.minCols), working = works(b, i, w, t.h);
  while (w > floor && (!working || works(b, i, w - 1, t.h))) w--;
  return w;
}

/** The shortest a tile may get here, with `field` as its kind's least. */
function leastRows(b: Board, C: Cells, i: number, field: "min" | "give" | "hard"): number {
  const t = C[i]!;
  if (isLocked(b, C, i)) return t.h;
  let h = t.h;
  const floor = Math.min(t.h, b.sizes[i]![field]), working = works(b, i, t.w, h);
  while (h > floor && (!working || works(b, i, t.w, h - 1))) h--;
  return h;
}

/** Whether a size is one the tile should not be given: under its kind's
 * least, or too small for a control that worked before. */
function tooSmall(b: Board, i: number, t: Cell): boolean {
  const before = b.had[i], size = b.sizes[i]!;
  if (before === undefined) return t.w < size.minCols || t.h < size.hard || !works(b, i, t.w, t.h);
  return t.w < Math.min(before.w, size.minCols) || t.h < Math.min(before.h, size.hard) || (works(b, i, before.w, before.h) && !works(b, i, t.w, t.h));
}

/** Two tiles share a cell that did not before. */
function newOverlap(b: Board, C: Cells): boolean {
  for (let i = 0; i < C.length; i++) {
    const t = C[i];
    if (t === undefined) continue;
    for (let j = 0; j < i; j++) {
      const o = C[j];
      if (o !== undefined && meet(t, o) && !(b.start[i] !== undefined && b.start[j] !== undefined && meet(b.start[i]!, b.start[j]!))) return true;
    }
  }
  return false;
}
const isSound = (b: Board, C: Cells): boolean => !newOverlap(b, C) && groupsHold(b, C);

// ── lines, bands and rows ────────────────────────────────────────────────

/** The lines no block crosses, top first: the page can open or close there. */
function cutsOf(b: Board, C: Cells): number[] {
  const spans: Cell[] = [];
  for (const block of b.blocks) {
    const here = block.filter((i) => C[i] !== undefined);
    if (here.length > 0) spans.push(boxOf(C, here));
  }
  const end = bottomOf(C), lines = new Set<number>([end]);
  for (let k = 0; k <= Math.min(end, LAST_ROW); k++) lines.add(k);
  for (const t of spans) lines.add(t.r).add(under(t));
  return [...lines].filter((k) => !spans.some((t) => t.r < k && under(t) > k)).sort((a, z) => a - z);
}

/** The line nearest to `y`; of two as near, the upper one. */
const nearestCut = (cuts: readonly number[], y: number): number =>
  cuts.reduce((best, k) => (Math.abs(k - y) < Math.abs(best - y) ? k : best), cuts[0] ?? 0);

interface Band { top: number; end: number; ids: number[] }

/** The part of the page between the nearest lines above and below `ids`. */
function bandOf(b: Board, C: Cells, ids: readonly number[]): Band {
  const box = boxOf(C, ids), cuts = cutsOf(b, C);
  const top = Math.max(...cuts.filter((k) => k <= box.r)), end = Math.min(...cuts.filter((k) => k >= under(box)));
  return { top, end, ids: present(C).filter((i) => C[i]!.r >= top && C[i]!.r < end) };
}

/** The tile's row mates: tiles of the same top and height, side by side with
 * no gap, from left to right, itself among them. A tile whose size is locked
 * is nobody's row mate. */
function matesOf(b: Board, C: Cells, i: number): number[] {
  const t = C[i]!;
  if (isLocked(b, C, i)) return [i];
  const row = present(C).filter((j) => C[j]!.r === t.r && C[j]!.h === t.h && !isLocked(b, C, j)).sort((a, z) => C[a]!.c - C[z]!.c || a - z);
  let from = row.indexOf(i), to = from;
  while (from > 0 && right(C[row[from - 1]!]!) === C[row[from]!]!.c) from--;
  while (to < row.length - 1 && right(C[row[to]!]!) === C[row[to + 1]!]!.c) to++;
  return row.slice(from, to + 1);
}

/** Lays `ids` side by side from `c` over `w` columns. */
function spread(C: Cells, ids: readonly number[], c: number, w: number, weights: readonly number[], least: readonly number[]): boolean {
  const widths = shareOut(w, weights, least);
  if (widths === undefined) return false;
  ids.forEach((i, k) => {
    C[i]!.c = c;
    C[i]!.w = widths[k]!;
    c += widths[k]!;
  });
  return true;
}

/** Everything from row `from` down goes `by` rows down (or up). */
function shift(C: Cells, from: number, by: number): void {
  for (const t of C) if (t !== undefined && t.r >= from) t.r += by;
}

/** The rows from `top` to `end` that no tile is on close. Says how many. */
function closeRows(C: Cells, top: number, end: number): number {
  let closed = 0;
  for (let k = end - 1; k >= top; k--) {
    if (present(C).some((i) => C[i]!.r <= k && under(C[i]!) > k)) continue;
    shift(C, k + 1, -1);
    closed++;
  }
  return closed;
}

/** Takes a tile out: its row mates share its width, and rows it had for
 * itself close. Says which rows closed. */
function takeOut(b: Board, C: Cells, i: number): { from: number; by: number } | undefined {
  const t = C[i]!, mates = matesOf(b, C, i);
  C[i] = undefined;
  if (mates.length > 1) {
    const rest = mates.filter((j) => j !== i), before = rest.map((j) => ({ ...C[j]! })), widths = before.map((o) => o.w);
    spread(C, rest, Math.min(t.c, ...before.map((o) => o.c)), t.w + sum(widths), widths, widths);
    if (!groupsHold(b, C)) rest.forEach((j, k) => { C[j] = before[k]; });
    return undefined;
  }
  if (present(C).some((j) => rowsMeet(C[j]!, t))) return undefined;
  shift(C, under(t), -t.h);
  return { from: under(t), by: t.h };
}

// ── one screen ───────────────────────────────────────────────────────────

function dropRow(C: Cells, k: number): void {
  for (const t of C) {
    if (t === undefined) continue;
    if (t.r <= k && under(t) > k) t.h--;
    else if (t.r > k) t.r--;
  }
}

/** The first row of each stretch of rows with the same tiles on them, from the
 * top: one row speaks for its stretch. */
const stretches = (C: Cells): number[] =>
  [...new Set([0, ...C.flatMap((t) => (t === undefined ? [] : [t.r, under(t)]))])].filter((k) => k < bottomOf(C)).sort((a, z) => a - z);

/** One screen gives rows back until the page fits: empty rows first, then
 * the row whose tiles have the most to spare. `safe` tiles are spared as long
 * as others have any. `gentle` never goes under what still reads well. */
function fit(b: Board, C: Cells, safe: readonly number[], gentle = false, most = 3): boolean {
  if (!b.page.one) return true;
  if (bottomOf(C) - b.limit > LAST_ROW) { b.full = true; return false; }
  const passes: ["min" | "give" | "hard", boolean][] = gentle ? [["give", true]] : [["min", true], ["hard", true], ["hard", false]];
  passes.length = Math.min(passes.length, Math.max(1, most));
  while (bottomOf(C) > b.limit) {
    let best = -1, spare = 0;
    for (const [field, sparing] of passes) {
      const room = C.map((t, i) => (t === undefined ? 0 : t.h - leastRows(b, C, i, field)));
      for (const k of stretches(C)) {
        const on = present(C).filter((i) => C[i]!.r <= k && under(C[i]!) > k);
        if (sparing && on.some((i) => safe.includes(i))) continue;
        const least = on.length === 0 ? 99 : Math.min(...on.map((i) => room[i]!));
        if (least <= spare) continue;
        if (b.groups.length > 0) {
          const D = copyOf(C);
          dropRow(D, k);
          if (!groupsHold(b, D)) continue;
        }
        best = k;
        spare = least;
      }
      if (best >= 0) break;
    }
    if (best < 0) { b.full = true; return false; }
    dropRow(C, best);
  }
  return true;
}

/** One screen that was full stays full: the row with the lowest tiles for
 * their kind grows, until the page ends at the screen's end or every row has
 * its most. `safe` tiles keep their height. */
function fill(b: Board, C: Cells, safe: readonly number[], force = false): Cells {
  if (!b.page.one || (!force && b.was < b.page.rows)) return C;
  for (let end = bottomOf(C); end < b.page.rows; end++) {
    let best = -1, low: [number, number] = [0, 1];
    for (const k of stretches(C)) {
      const on = present(C).filter((i) => C[i]!.r <= k && under(C[i]!) > k);
      if (on.length === 0 || on.some((i) => safe.includes(i) || !mayGrow(b, C, i) || C[i]!.h >= b.sizes[i]!.max)) continue;
      const score = on.map((i): [number, number] => [C[i]!.h, b.sizes[i]!.weight]).reduce((a, z) => (z[0] * a[1] > a[0] * z[1] ? z : a));
      if (best < 0 || score[0] * low[1] < low[0] * score[1]) { best = k; low = score; }
    }
    if (best < 0) break;
    for (const t of C) {
      if (t === undefined) continue;
      if (t.r <= best && under(t) > best) t.h++;
      else if (t.r > best) t.r++;
    }
  }
  return C;
}

/** Whether a tile may get a row taller because another did. */
const mayGrow = (b: Board, C: Cells, i: number): boolean =>
  !isLocked(b, C, i) && (!works(b, i, C[i]!.w, C[i]!.h) || works(b, i, C[i]!.w, C[i]!.h + 1));

// ── the watch packs, and what is in the way goes down ────────────────────

/** Every block goes up as far as it can, until none can. */
function packed(b: Board, C0: Cells): Cells {
  const C = copyOf(C0), here = b.blocks.map((l) => l.filter((i) => C[i] !== undefined)).filter((l) => l.length > 0);
  for (let moved = true; moved;) {
    moved = false;
    for (const block of here) {
      let up = Infinity;
      for (const i of block) {
        const t = C[i]!;
        up = Math.min(up, t.r);
        C.forEach((o, j) => {
          if (o !== undefined && !block.includes(j) && colsMeet(o, t) && o.r < under(t)) up = Math.min(up, Math.max(0, t.r - under(o)));
        });
      }
      if (up <= 0) continue;
      for (const i of block) C[i]!.r -= up;
      moved = true;
    }
  }
  return C;
}

/** `first` stays where it is; every other block, from the top, goes down
 * until it is free. Nothing changes size. */
function settled(b: Board, C0: Cells, first: readonly number[]): Cells {
  const C = copyOf(C0), down: number[] = [];
  const blocks = [...new Set([...first, ...present(C)].map((i) => b.blockOf[i]!))].map((k) => b.blocks[k]!.filter((i) => C[i] !== undefined));
  const lead = new Set(first.map((i) => b.blockOf[i]!)).size;
  const rest = blocks.slice(lead).map((ids) => ({ ids, box: boxOf(C, ids) })).sort((a, z) => a.box.r - z.box.r || a.box.c - z.box.c || a.ids[0]! - z.ids[0]!);
  for (const ids of [...blocks.slice(0, lead), ...rest.map((x) => x.ids)]) {
    for (let by = leastDown(C, ids, down); by < Infinity; by = leastDown(C, ids, down)) for (const i of ids) C[i]!.r += by;
    down.push(...ids);
  }
  return C;
}

/** The rows down that clear the first tile in the way; none in the way is
 * Infinity. */
function leastDown(C: Cells, ids: readonly number[], down: readonly number[]): number {
  let by = Infinity;
  for (const i of ids) for (const j of down) if (meet(C[i]!, C[j]!)) by = Math.min(by, under(C[j]!) - C[i]!.r);
  return by;
}

// ── the result ───────────────────────────────────────────────────────────

/** The page as a move left it, packed on a watch, or nothing when it breaks a
 * rule or changes nothing: the caller then tries the next thing. */
function finished(b: Board, C0: Cells, safe: readonly number[]): Cells | undefined {
  let C = C0, start = b.start;
  if (isWatch(b)) {
    // Under a finger the page is packed anyway, so that alone is no move.
    if (!b.closing) start = packed(b, b.start);
    C = packed(b, C);
    if (b.page.one) {
      const was = bottomOf(b.closing ? packed(b, start) : start), tight = { ...b, limit: Math.max(b.page.rows, was) };
      if (was >= b.page.rows) C = packed(b, fill(b, C, safe, true));
      if (!fit(tight, C, safe)) { b.full = true; return undefined; }
      C = packed(b, C);
    }
  } else if (bottomOf(C) > b.limit) {
    b.full = true;
    return undefined;
  }
  if (C.every((t, i) => sameCell(t, start[i]))) return undefined;
  const outside = C.some((t, i) => {
    if (t === undefined) return false;
    const was = b.start[i];
    if (t.r < 0 || (under(t) > LAST_ROW && (was === undefined || under(t) > under(was)))) return true;
    return (t.c < 0 || right(t) > b.columns) && !(was !== undefined && was.c === t.c && was.w === t.w);
  });
  return outside || !isSound(b, C) ? undefined : C;
}

/** The places as the caller gave them, for every tile that did not change. */
function placesOf(b: Board, C: Cells): Record<string, MovePlace> {
  const out: Record<string, MovePlace> = {};
  C.forEach((t, i) => {
    if (t === undefined) return;
    const given = b.page.tiles[i];
    out[b.tiles[i]!.id] = given !== undefined && sameCell(t, b.start[i])
      ? { col: given.col, row: given.row, colSpan: given.colSpan, rowSpan: given.rowSpan }
      : { col: t.c, row: t.r, colSpan: t.w, rowSpan: t.h };
  });
  return out;
}

type Extra = Pick<MoveResult, "with" | "sides" | "sized" | "keep" | "full">;

function done(b: Board, how: MoveHow, C0: Cells | undefined, safe: readonly number[], extra: Extra = {}): MoveResult | undefined {
  const C = C0 && finished(b, C0, safe);
  if (C === undefined) return undefined;
  return { how, places: placesOf(b, C), changed: b.tiles.filter((_, i) => C[i] !== undefined && !sameCell(C[i], b.start[i])).map((t) => t.id), ...extra };
}

function nothing(b: Board, full: MoveResult["full"] = b.full ? "screen" : undefined): MoveResult {
  return { how: full === undefined ? "none" : "full", places: placesOf(b, b.start), changed: [], ...(full === undefined ? {} : { full }) };
}

// ── a row of its own, beside, a hole ─────────────────────────────────────

/** The tile between two rows, as wide as the page. Alone in its rows it keeps
 * its size, and so do a locked tile and, with `keep`, any other. */
function ownLine(b: Board, C0: Cells, i: number, cut: number, keep: boolean): Cells | undefined {
  const C = copyOf(C0), band = bandOf(b, C, [i]), solo = band.ids.length === 1, t = C[i]!;
  if (solo && cut >= band.top && cut <= band.end) return undefined;
  const same = solo || keep || isLocked(b, C, i);
  const closed = takeOut(b, C, i);
  const at = closed !== undefined && cut >= closed.from ? cut - closed.by : cut;
  const h = same ? t.h : Math.min(t.h, b.sizes[i]!.short);
  shift(C, at, h);
  C[i] = same ? { ...t, r: at } : { c: 0, r: at, w: b.columns, h };
  return fit(b, C, [i]) ? fill(b, C, []) : undefined;
}

/** The tile into the row of `o`, at its left or right: the row's tiles make
 * room by their widths, and it gets their height. */
function beside(b: Board, C0: Cells, i: number, o: number, atRight: boolean, least = 3): Cells | undefined {
  const C = copyOf(C0);
  if (isLocked(b, C, o) || (C[i] !== undefined && isLocked(b, C, i)) || isHeader(b.tiles[i]!) || isDesigner(b.tiles[i]!) || b.tiles[i]!.fixed === true) return undefined;
  if (C[i] !== undefined) takeOut(b, C, i);
  const row = matesOf(b, C, o), count = row.length, widths = row.map((j) => C[j]!.w), all = sum(widths), c = C[row[0]!]!.c;
  if (count >= mostInRow(b) || all < (count + 1) * least) return undefined;
  const at = row.indexOf(o) + (atRight ? 1 : 0), weights = widths.map((w) => w * count);
  row.splice(at, 0, i);
  weights.splice(at, 0, all);
  C[i] = { ...C[o]! };
  const small = row.map((j) => Math.min(b.had[j]?.w ?? b.columns, b.sizes[j]!.minCols));
  if (!spread(C, row, c, all, weights, small)) return undefined;
  const D = tallEnough(b, C, i);
  return D === undefined || row.some((j) => tooSmall(b, j, D[j]!)) ? undefined : fill(b, D, []);
}

/** A tile that came where it is too low for its control (a slider in a row of
 * small buttons) makes that row as tall as it needs. Nothing when that cannot
 * be, or when it is too narrow. */
function tallEnough(b: Board, C: Cells, i: number): Cells | undefined {
  const t = C[i]!;
  if (!tooSmall(b, i, t)) return C;
  for (let h = t.h + 1; h <= t.h + 5; h++) {
    if (tooSmall(b, i, { ...t, h })) continue;
    const D = pulledTall(b, C, i, h - t.h);
    return D[i]!.h === h ? D : undefined;
  }
  return undefined;
}

/** The free room around a cell, no bigger than `most`: it grows to the right,
 * down, to the left and up, a cell at a time. Under 2 by 2 is none. */
function holeAt(b: Board, C: Cells, i: number, c: number, r: number, most: { w: number; h: number }): Cell | undefined {
  const end = b.page.one ? b.limit : bottomOf(C) + 8;
  let t: Cell = { c, r, w: 1, h: 1 };
  if (c < 0 || c >= b.columns || r < 0 || r >= end || !isFree(C, t, i)) return undefined;
  for (let grew = true; grew;) {
    grew = false;
    for (const [dc, dr, dw, dh] of [[0, 0, 1, 0], [0, 0, 0, 1], [-1, 0, 1, 0], [0, -1, 0, 1]] as const) {
      const u = { c: t.c + dc, r: t.r + dr, w: t.w + dw, h: t.h + dh };
      if (u.w > most.w || u.h > most.h || u.c < 0 || u.r < 0 || right(u) > b.columns || under(u) > end || !isFree(C, u, i)) continue;
      t = u;
      grew = true;
    }
  }
  return t.w >= 2 && t.h >= 2 ? t : undefined;
}

// ── trading places ───────────────────────────────────────────────────────

/** Whether these are the only tiles in their rows and as wide as the page. */
const isAlone = (b: Board, C: Cells, ids: readonly number[]): boolean =>
  boxOf(C, ids).w === b.columns && bandOf(b, C, ids).ids.length === ids.length;

/** Two parts of the page trade places whole, with all that is in them. */
function tradeBands(C0: Cells, a: Band, z: Band): Cells {
  const C = copyOf(C0), [p, q] = a.top < z.top ? [a, z] : [z, a], more = (q.end - q.top) - (p.end - p.top);
  C.forEach((t, i) => {
    if (t === undefined) return;
    if (p.ids.includes(i)) t.r += q.end - p.end;
    else if (q.ids.includes(i)) t.r -= q.top - p.top;
    else if (t.r >= p.end && t.r < q.top) t.r += more;
  });
  return C;
}

const emptyRows = (C: Cells): number[] => {
  const end = Math.min(bottomOf(C), LAST_ROW * 2), l = present(C), out: number[] = [];
  for (let r = 0; r < end; r++) if (!l.some((i) => C[i]!.r <= r && under(C[i]!) > r)) out.push(r);
  return out;
};

/** Both keep their size: each takes the other's top left corner, what is then
 * in the way goes down, and rows that came empty close. With `strict` the
 * page may not get more than two rows longer. When that cannot be, and the
 * two are at two sides of one part of the page, the sides trade. */
function tradeKeeping(b: Board, C0: Cells, A: readonly number[], Z: readonly number[], strict: boolean): { C: Cells; sides: boolean } | undefined {
  const was = bottomOf(C0);
  const row = A.length === 1 && Z.length === 1 ? matesOf(b, C0, A[0]!) : [];
  if (row.includes(Z[0]!)) {
    const C = copyOf(C0);
    let c = C[row[0]!]!.c;
    for (const i of row.map((j) => (j === A[0] ? Z[0]! : j === Z[0] ? A[0]! : j))) {
      C[i]!.c = c;
      c += C[i]!.w;
    }
    return { C, sides: false };
  }
  const a = boxOf(C0, A), z = boxOf(C0, Z), empty = emptyRows(C0).length;
  let C = copyOf(C0);
  for (const i of A) { C[i]!.c += Math.min(z.c, b.columns - a.w) - a.c; C[i]!.r += z.r - a.r; }
  for (const i of Z) { C[i]!.c += Math.min(a.c, b.columns - z.w) - z.c; C[i]!.r += a.r - z.r; }
  C = settled(b, C, [...A, ...Z]);
  for (let l = emptyRows(C); l.length > empty; l = emptyRows(C)) dropRow(C, l[l.length - 1]!);
  const far = C.some((t, i) => t !== undefined && !A.includes(i) && !Z.includes(i) && t.r - C0[i]!.r > Math.max(a.h, z.h));
  if (!(strict && bottomOf(C) - was > 2) && !far && isSound(b, C) && fit(b, C, [...A, ...Z])) return { C: fill(b, C, [...A, ...Z]), sides: false };
  const band = bandOf(b, C0, A);
  if (!Z.every((i) => band.ids.includes(i)) || colsMeet(a, z) || band.ids.some((i) => right(C0[i]!) > b.columns)) return undefined;
  const X = copyOf(C0);
  for (const i of band.ids) X[i]!.c = b.columns - right(X[i]!);
  return { C: X, sides: true };
}

/** Tiles `A` and `Z` trade places. Two whole rows trade as they are. Two
 * tiles take each other's place and size, unless one would get too narrow.
 * Groups, locked tiles and `own` (Keep sizes) keep their sizes. */
function trade(b: Board, C: Cells, A: readonly number[], Z: readonly number[], own: boolean): MoveResult | undefined {
  const a = A[0]!, z = Z[0]!, both = [...A, ...Z], other = b.tiles[z]!.id;
  const keeping = (strict: boolean): MoveResult | undefined => {
    const t = tradeKeeping(b, C, A, Z, strict);
    return t && done(b, "swap", t.C, both, { with: other, ...(t.sides ? { sides: true } : {}) });
  };
  const p = bandOf(b, C, A), q = bandOf(b, C, Z);
  if (p.top !== q.top && (isAlone(b, C, A) || isAlone(b, C, Z))) {
    const r = done(b, "swap", tradeBands(C, p, q), both, { with: other });
    if (r !== undefined) return r;
  }
  if (A.length === 1 && Z.length === 1) {
    const s = C[a]!, t = C[z]!, same = s.w === t.w && s.h === t.h;
    if (same || (!own && !isLocked(b, C, a) && !isLocked(b, C, z))) {
      const C1 = copyOf(C);
      C1[a] = { ...t };
      C1[z] = { ...s };
      const D = same ? C1 : tallEnough(b, C1, a), E = D && !same ? tallEnough(b, D, z) : D;
      const r = done(b, "swap", E, both, { with: other, ...(same ? {} : { sized: true }) });
      const keep = r === undefined || same ? undefined : keeping(true);
      if (r !== undefined) return keep === undefined ? r : { ...r, keep: keep.places };
    }
  }
  return keeping(true) ?? (own ? undefined : keeping(false));
}

// ── several tiles, or a group ────────────────────────────────────────────

/** They go together by whole cells, no further than the page's edges. */
function shifted(b: Board, C0: Cells, ids: readonly number[], dc: number, dr: number): Cells | undefined {
  const C = copyOf(C0), box = boxOf(C, ids), low = b.page.one ? b.limit : bottomOf(C) + 6 + box.h;
  const c = clamp(dc, -box.c, b.columns - right(box)), r = clamp(dr, -box.r, Math.max(0, low - under(box)));
  if (c === 0 && r === 0) return undefined;
  for (const i of ids) { C[i]!.c += c; C[i]!.r += r; }
  return present(C).every((i) => ids.includes(i) || ids.every((j) => !meet(C[i]!, C[j]!))) ? C : undefined;
}

const without = (C: Cells, ids: readonly number[]): Cells => C.map((t, i) => (ids.includes(i) || t === undefined ? undefined : { ...t }));

/** Rows of their own at `cut`, as they are to each other; the rows they leave
 * empty close. */
function ownLines(b: Board, C0: Cells, ids: readonly number[], cut: number): Cells | undefined {
  const C = without(C0, ids), box = boxOf(C0, ids), top = box.r, end = Math.min(under(box), top + LAST_ROW);
  if (cut >= top && cut <= end) return undefined;
  let at = cut;
  for (let r = end - 1; r >= top; r--) {
    if (present(C).some((i) => C[i]!.r <= r && under(C[i]!) > r)) continue;
    dropRow(C, r);
    if (at > r) at--;
  }
  shift(C, at, box.h);
  for (const i of ids) C[i] = { ...C0[i]!, r: C0[i]!.r - top + at };
  return fit(b, C, ids) ? fill(b, C, ids) : undefined;
}

// ── another size ─────────────────────────────────────────────────────────

/** A wider tile in a row that is all its own mates: they get narrower while
 * they read well, and the last ones go to the next row. `alone` when there is
 * no such row, `stuck` when it cannot grow this far. */
function widened(b: Board, C0: Cells, i: number, toLeft: boolean, by: number): Cells | "alone" | "stuck" {
  const C = copyOf(C0), t = C[i]!, row = matesOf(b, C, i), k = row.indexOf(i);
  const rest = toLeft ? row.slice(0, k).reverse() : row.slice(k + 1), out: number[] = [];
  if (rest.length === 0 || present(C, i).some((j) => rowsMeet(C[j]!, t) && !row.includes(j))) return "alone";
  const room = sum(rest.map((j) => C[j]!.w)), from = C[row[0]!]!.c, end = right(t), y = under(t);
  const least = (j: number): number => Math.max(Math.min(b.sizes[j]!.snug, C0[j]!.w), leastCols(b, C0, j));
  while (rest.length > 0 && room - by < sum(rest.map(least))) out.push(rest.pop()!);
  t.w += Math.min(by, room);
  if (toLeft) t.c = end - t.w;
  if (rest.length > 0) {
    const order = toLeft ? [...rest].reverse() : rest;
    spread(C, order, toLeft ? from : right(t), room - by, order.map((j) => C0[j]!.w), order.map(least));
  }
  if (out.length > 0) {
    if (!toLeft) out.reverse();
    const next = present(C).filter((j) => C[j]!.r === y && !out.includes(j)).sort((a, z) => C[a]!.c - C[z]!.c || a - z), all = [...out, ...next];
    const ones = (l: readonly number[]): number[] => l.map(() => 1), small = (l: readonly number[]): number[] => l.map((j) => Math.min(C0[j]!.w, b.sizes[j]!.minCols));
    const joins = next.length > 0 && next.every((j) => !isLocked(b, C, j) && b.tiles[j]!.kind === b.tiles[out[0]!]!.kind && C[j]!.h === C[next[0]!]!.h) &&
      matesOf(b, C, next[0]!).length === next.length && all.length * b.sizes[out[0]!]!.snug <= b.columns;
    if (joins) {
      for (const j of out) C[j] = { ...C[j]!, r: y, h: C[next[0]!]!.h };
      if (!spread(C, all, 0, b.columns, ones(all), small(all))) return "stuck";
    } else {
      for (const j of present(C)) if (!row.includes(j) && C[j]!.r >= y) C[j]!.r += t.h;
      for (const j of out) C[j]!.r = y;
      if (!spread(C, out, 0, out.length > 1 ? b.columns : Math.max(6, C0[out[0]!]!.w), ones(out), small(out)) || !fit(b, C, [i], true)) return "stuck";
    }
    if (all.some((j) => tooSmall(b, j, C[j]!))) return "stuck";
  }
  return isSound(b, C) ? C : "stuck";
}

/** The left or right edge moves by `dc` columns: the neighbors there give
 * way down to their least, or take the room that comes free. */
function pulledWide(b: Board, C0: Cells, i: number, toLeft: boolean, dc: number): Cells {
  const C = copyOf(C0), t = C[i]!, least = t.w - leastCols(b, C, i);
  const side = present(C, i).filter((j) => rowsMeet(C[j]!, t) && (toLeft ? right(C[j]!) <= t.c : C[j]!.c >= right(t)));
  const edge = toLeft ? t.c : right(t);
  const next = side.filter((j) => (toLeft ? right(C[j]!) : C[j]!.c) === edge);
  const follow = next.every((j) => C[j]!.r >= t.r && under(C[j]!) <= under(t) && !isLocked(b, C, j)) ? next : [];
  if (toLeft) {
    const to = clamp(edge + dc, Math.max(0, ...side.map((j) => C[j]!.c + leastCols(b, C, j))), edge + least);
    if (to > edge) for (const j of follow) C[j]!.w = to - C[j]!.c;
    else for (const j of side) C[j]!.w = Math.min(C[j]!.w, to - C[j]!.c);
    t.w += edge - to;
    t.c = to;
  } else {
    const to = clamp(edge + dc, edge - least, Math.max(edge, Math.min(b.columns, ...side.map((j) => right(C[j]!) - leastCols(b, C, j)))));
    for (const j of to < edge ? follow : side.filter((k) => C[k]!.c < to)) { C[j]!.w += C[j]!.c - to; C[j]!.c = to; }
    t.w += to - edge;
  }
  return isSound(b, C) ? C : copyOf(C0);
}

/** The bottom edge moves by `dr` rows. Alone in its rows, the page follows.
 * In a row, a taller tile takes the row with it and what is below goes down;
 * a shorter one leaves room under it, but no row with nothing on it. It goes as
 * far as it can. On one screen the rows come from the others, but not from
 * `spare`. */
function pulledTall(b: Board, C0: Cells, i: number, dr: number, spare: readonly number[] = []): Cells {
  if (dr < 0) {
    const most = C0[i]!.h - leastRows(b, C0, i, "hard");
    for (let by = Math.min(-dr, most); by > 0; by--) {
      const C = copyOf(C0), t = C[i]!, end = under(t);
      t.h -= by;
      if (closeRows(C, under(t), end) > 0) fill(b, C, [i]);
      if (isSound(b, C)) return C;
    }
    return copyOf(C0);
  }
  for (let by = Math.min(dr, LAST_ROW); by > 0; by--) {
    const C = copyOf(C0), t = C[i]!, end = under(t), below = present(C, i).filter((j) => C[j]!.r >= end);
    const room = Math.min(...below.filter((j) => colsMeet(C[j]!, t)).map((j) => C[j]!.r - end), Infinity), push = Math.max(0, by - room);
    const same = present(C, i).filter((j) => under(C[j]!) === end);
    if (push > 0) {
      for (const j of below) C[j]!.r += push;
      for (const j of same) if (!isLocked(b, C, j) && !(works(b, j, C[j]!.w, C[j]!.h) && !works(b, j, C[j]!.w, C[j]!.h + push))) C[j]!.h += push;
    }
    t.h += by;
    if (!isSound(b, C) || (b.page.one && bottomOf(C) > b.limit && !fit(b, C, [i, ...same, ...spare], true))) continue;
    return C;
  }
  return copyOf(C0);
}

/** The top edge moves, a row at a time: into free room, or the whole line
 * between two rows moves, and one row gets what the other gives. */
function pulledTop(b: Board, C0: Cells, i: number, dr: number, own: boolean): Cells {
  let C = copyOf(C0);
  for (let n = Math.min(Math.abs(dr), LAST_ROW); n > 0; n--) {
    const D = copyOf(C), t = D[i]!, line = t.r;
    const above = present(D, i).filter((j) => under(D[j]!) === line), row = present(D).filter((j) => D[j]!.r === line);
    const together = !own && above.length > 0 && cutsOf(b, D).includes(line) && ![...above, ...row].some((j) => isLocked(b, D, j));
    const shorter = (j: number): boolean => D[j]!.h > leastRows(b, D, j, "hard");
    if (dr < 0) {
      const u = { ...t, r: line - 1, h: t.h + 1 };
      if (line === 0) break;
      if (isFree(D, u, i)) D[i] = u;
      else if (together && above.every(shorter) && row.every((j) => j === i || mayGrow(b, D, j))) {
        for (const j of above) D[j]!.h--;
        for (const j of row) { D[j]!.r--; D[j]!.h++; }
      } else break;
    } else if (together && row.every(shorter) && above.every((j) => mayGrow(b, D, j))) {
      for (const j of above) D[j]!.h++;
      for (const j of row) { D[j]!.r++; D[j]!.h--; }
    } else if (shorter(i)) {
      t.r++;
      t.h--;
    } else break;
    if (!isSound(b, D)) break;
    C = D;
  }
  return C;
}

/** The tile gets this place, and only what is then in its way goes down. */
function onlyThis(b: Board, C0: Cells, i: number, t: Cell): Cells {
  if (present(C0, i).some((j) => C0[j]!.r < C0[i]!.r && meet(C0[j]!, t) && !meet(C0[j]!, C0[i]!))) return copyOf(C0);
  const C = copyOf(C0);
  C[i] = t;
  const D = settled(b, C, [i]);
  return isSound(b, D) && fit(b, D, [i], true) ? D : copyOf(C0);
}

const gcd = (a: number, z: number): number => (z === 0 ? a : gcd(z, a % z));

/** A designer tile gets bigger or smaller in its own shape: 6 by 4 is 3 by 2,
 * 9 by 6 or 12 by 8, whichever is nearest. The edge pulled is the one that
 * moves, and rows a smaller one leaves with nothing on them close. */
function inShape(b: Board, C: Cells, i: number, side: MoveSide, dc: number, dr: number): Cells {
  const t = C[i]!, unit = gcd(t.w, t.h), w = t.w / unit, h = t.h / unit;
  const byRows = side === "top" || side === "bottom" || (side === "corner" && Math.abs(dr) * t.w > Math.abs(dc) * t.h);
  const [one, want] = byRows ? [h, t.h + (side === "top" ? -dr : dr)] : [w, t.w + (side === "left" ? -dc : dc)];
  const size = b.sizes[i]!, most = Math.max(unit, Math.floor(b.columns / w));
  const least = Math.min(unit, Math.max(Math.ceil(size.minCols / w), Math.ceil(size.hard / h)));
  for (let k = clamp(Math.floor((2 * want + one) / (2 * one)), least, most); k !== unit; k += Math.sign(unit - k)) {
    const u = { c: side === "left" ? right(t) - w * k : t.c, r: side === "top" ? under(t) - h * k : t.r, w: w * k, h: h * k };
    u.c = clamp(u.c, 0, b.columns - u.w);
    const D = u.r < 0 ? C : onlyThis(b, C, i, u);
    if (sameCell(D[i], t)) continue;
    const E = copyOf(D);
    if (closeRows(E, under(E[i]!), under(t)) > 0) fill(b, E, [i]);
    return isSound(b, E) ? E : D;
  }
  return copyOf(C);
}

/** One tile's edge or corner, with its neighbors or (`own`) without. */
function pulled(b: Board, C0: Cells, i: number, side: MoveSide, cols: number, rows: number, own: boolean): Cells {
  const t = C0[i]!, tile = b.tiles[i]!;
  const dc = side === "top" || side === "bottom" ? 0 : cols, dr = side === "left" || side === "right" ? 0 : rows;
  if (isHeader(tile) || tile.fixed === true || (dc === 0 && dr === 0)) return copyOf(C0);
  if (isDesigner(tile)) return inShape(b, C0, i, side, dc, dr);
  if (side === "top") return pulledTop(b, C0, i, dr, own);
  if (own) {
    const w = clamp(side === "left" ? t.w - dc : t.w + dc, leastCols(b, C0, i), side === "left" ? right(t) : b.columns - t.c);
    return onlyThis(b, C0, i, { c: side === "left" ? right(t) - w : t.c, r: t.r, w, h: Math.max(leastRows(b, C0, i, "hard"), t.h + dr) });
  }
  const toLeft = side === "left", wider = toLeft ? -dc : dc;
  let C = copyOf(C0);
  if (wider > 0) {
    for (let by = Math.min(wider, b.columns); by > 0; by--) {
      const D = widened(b, C0, i, toLeft, by);
      if (D === "stuck") continue;
      C = D === "alone" ? pulledWide(b, C0, i, toLeft, dc) : D;
      break;
    }
  } else if (wider < 0) C = pulledWide(b, C0, i, toLeft, dc);
  return dr === 0 ? C : pulledTall(b, C, i, dr);
}

/** Several tiles get a width, each row on its own: their row mates share what
 * is left. Nothing when one row has no room for it. */
function groupWide(b: Board, C0: Cells, ids: readonly number[], value: number, by: boolean): Cells | undefined {
  const C = copyOf(C0), seen = new Set<number>();
  for (const i of ids) {
    if (seen.has(i)) continue;
    const row = matesOf(b, C, i), picked = row.filter((j) => ids.includes(j)), others = row.filter((j) => !ids.includes(j));
    const old = (l: readonly number[]): number => sum(l.map((j) => C0[j]!.w));
    const least = others.map((j) => Math.max(Math.min(b.sizes[j]!.snug, C0[j]!.w), leastCols(b, C0, j)));
    const want = new Map(picked.map((j) => [j, clamp(by ? C0[j]!.w + value : value, leastCols(b, C0, j), b.columns)]));
    for (const j of picked) seen.add(j);
    const from = C[row[0]!]!.c, end = from + old(row), wanted = sum([...want.values()]), more = wanted > old(picked);
    const edge = Math.min(b.columns, ...present(C).filter((j) => !row.includes(j) && C[j]!.c >= end && rowsMeet(C[j]!, C[i]!)).map((j) => C[j]!.c));
    const room = edge - from - wanted;
    if (more && room < sum(least)) return undefined;
    const rest = more ? Math.min(old(others), room) : end - from - wanted;
    const widths = others.length === 0 ? [] : shareOut(rest, others.map((j) => C0[j]!.w), least);
    if (widths === undefined) return undefined;
    let c = from;
    for (const j of row) {
      C[j]!.c = c;
      C[j]!.w = want.get(j) ?? widths[others.indexOf(j)]!;
      c += C[j]!.w;
    }
  }
  return isSound(b, C) ? C : undefined;
}

/** Several tiles get a height, one after the other. Nothing when one of them
 * cannot grow that far. */
function groupTall(b: Board, C0: Cells, ids: readonly number[], value: number, by: boolean): Cells | undefined {
  const want = (i: number): number => clamp(by ? C0[i]!.h + value : value, 1, LAST_ROW);
  let C = copyOf(C0);
  for (const i of ids) if (want(i) !== C[i]!.h) C = pulledTall(b, C, i, want(i) - C[i]!.h, ids);
  return ids.some((i) => want(i) > C0[i]!.h && C[i]!.h < want(i)) ? undefined : C;
}

// ── a new tile ───────────────────────────────────────────────────────────

interface Wanted { w: number; h: number; locked: boolean; wide: boolean; keeps: boolean }

/** A row of its own for a new tile, at `cut`. */
function newLine(b: Board, i: number, want: Wanted, cut: number, w = b.columns): Cells | undefined {
  const C = copyOf(b.start);
  shift(C, cut, want.h);
  C[i] = { c: 0, r: cut, w: want.locked || want.keeps ? want.w : w, h: want.h };
  return fit(b, C, [i]) ? fill(b, C, []) : undefined;
}

/** The best place for a new tile, so that nothing placed by hand moves away:
 * the first free room for its size, else beside the last tile of its kind when
 * that row came with it (`mates`), else a row of its own under them, or under
 * the page. */
function addBest(b: Board, i: number, want: Wanted, mates: readonly string[] = []): MoveResult | undefined {
  const end = Math.min(LAST_ROW, b.page.one ? b.limit : bottomOf(b.start)) - want.h;
  for (let r = 0; r <= end; r++) {
    for (let c = 0; c + want.w <= b.columns; c++) {
      const t = { c, r, w: want.w, h: want.h };
      if (!isFree(b.start, t)) continue;
      const C = copyOf(b.start);
      C[i] = t;
      const r1 = done(b, "free", C, [i]);
      if (r1 !== undefined) return r1;
    }
  }
  const kin = present(b.start).filter((j) => b.tiles[j]!.kind === b.tiles[i]!.kind).sort((a, z) => b.start[z]!.r - b.start[a]!.r || b.start[z]!.c - b.start[a]!.c || z - a);
  for (const j of kin) {
    const row = matesOf(b, b.start, j);
    if (row.length >= Math.floor((b.sizes[i]!.perRow * b.columns) / COLUMNS) || !row.every((k) => mates.includes(b.tiles[k]!.id))) continue;
    const r = done(b, "beside", beside(b, b.start, i, row[row.length - 1]!, true), [i], { with: b.tiles[row[row.length - 1]!]!.id });
    if (r !== undefined) return r;
  }
  const cut = kin.length > 0 ? bandOf(b, b.start, [kin[0]!]).end : bottomOf(b.start);
  return done(b, "line", newLine(b, i, want, cut, cut === bottomOf(b.start) ? endWide(b) : b.columns), [i]);
}

/** How wide a new tile is under all others: one iPhone, also in a lane that is
 * two or three, so the next one goes beside it. */
const endWide = (b: Board): number => (b.columns >= 2 * COLUMNS ? COLUMNS : b.columns);

/** Where a new tile lands when it is dragged from the list: between rows and
 * over a row that is full, a row of its own; over a tile, beside it; on free
 * room, there. */
function addAt(b: Board, i: number, want: Wanted, x: number, y: number): MoveResult | undefined {
  const C = b.start, cuts = cutsOf(b, C), cut = nearestCut(cuts, y);
  if (x < -1 || x > b.columns + 1 || y < -1 || y > Math.max(b.page.rows, bottomOf(C)) + 2) return undefined;
  const line = (): MoveResult | undefined => done(b, "line", newLine(b, i, want, cut), [i]);
  if (cuts.some((k) => Math.abs(k - y) < table.lineReach)) return line();
  const c = Math.floor(x), r = Math.floor(y), over = tileAt(C, c, r);
  if (over >= 0) {
    const row = matesOf(b, C, over), t = C[over]!, snug = b.sizes[i]!.snug;
    if (!want.wide && (row.length + 1) * snug <= b.columns && row.every((j) => b.sizes[j]!.snug < 6)) {
      const D = done(b, "beside", beside(b, C, i, over, x > t.c + t.w / 2, 2), [i], { with: b.tiles[over]!.id });
      if (D !== undefined) return D;
    }
    return line();
  }
  const D = copyOf(C), u = holeAt(b, D, i, c, r, want);
  if (u === undefined || tooSmall(b, i, u) || (want.locked && (u.w !== want.w || u.h !== want.h))) return line();
  D[i] = u;
  return done(b, "free", D, [i]) ?? line();
}

/** The topmost tile on a cell, or -1. The page draws a later tile on top. */
function tileAt(C: Cells, c: number, r: number, but = -1): number {
  for (let i = C.length - 1; i >= 0; i--) if (i !== but && C[i] !== undefined && meet(C[i]!, { c, r, w: 1, h: 1 })) return i;
  return -1;
}

// ── tidy up ──────────────────────────────────────────────────────────────

/** Whole rows with no gaps, in the order the tiles are in now: tiles more
 * than half beside each other share a row, their widths keep their shares,
 * and all in a row are as tall. Groups and locked tiles keep their size. With
 * `asTall` a row stays as tall as it is, however tall its kind gets, but on one
 * screen that is too short for them all. */
function tidied(b: Board, asTall = false): Cells | undefined {
  interface Unit { ids: number[]; box: Cell; flex: boolean }
  const from: Cells = b.start.map((t, i) => t && pulledIn(b, b.start, i));
  const units: Unit[] = b.blocks.filter((l) => l.length > 0).map((ids) => ({ ids, box: boxOf(from, ids), flex: ids.length === 1 && !isLocked(b, from, ids[0]!) }));
  units.sort((a, z) => 2 * a.box.r + a.box.h - 2 * z.box.r - z.box.h || a.ids[0]! - z.ids[0]!);
  const rows: Unit[][] = [];
  for (const u of units) {
    const row = rows.find((l) => l.length < mostInRow(b) && l.every((o) =>
      2 * (Math.min(under(o.box), under(u.box)) - Math.max(o.box.r, u.box.r)) > Math.min(o.box.h, u.box.h) && !colsMeet(o.box, u.box)));
    if (row === undefined) rows.push([u]);
    else row.push(u);
  }
  const plans = rows.map((row) => {
    row.sort((a, z) => a.box.c - z.box.c);
    const flex = row.filter((u) => u.flex), size = flex.map((u) => b.sizes[u.ids[0]!]!), held = row.filter((u) => !u.flex);
    const widths = shareOut(b.columns - sum(held.map((u) => u.box.w)), flex.map((u) => u.box.w), flex.map((u, k) => Math.min(u.box.w, size[k]!.minCols))) ?? [];
    const least = Math.max(0, ...held.map((u) => u.box.h)), of = (field: "min" | "hard" | "max" | "weight"): number => Math.max(least, ...size.map((s) => s[field]));
    const now = Math.max(0, ...flex.map((u) => u.box.h)), max = asTall ? Math.max(of("max"), now) : of("max");
    // A height at which every control works, where there is one.
    const fits = (h: number): boolean => flex.every((u, k) => works(b, u.ids[0]!, widths[k]!, h));
    const good = (h: number): number => { for (let up = h; up <= max; up++) if (fits(up)) return up; return h; };
    const asIs = flex.length === 0 ? least : good(clamp(now, of("hard"), max));
    const h = flex.length === 0 || !b.page.one ? asIs : good(of("min"));
    return { row, widths, h, asIs, hard: flex.length === 0 ? least : of("hard"), max: flex.length === 0 ? least : max, weight: Math.max(1, ...size.map((s) => s.weight)), fits };
  });
  if (b.page.one) {
    // A lane that is not too long is as somebody made it: a map stays large and
    // the scenes under it low, and only free rows are given out.
    if (asTall && sum(plans.map((p) => p.asIs)) <= b.page.rows) for (const p of plans) p.h = p.asIs;
    const length = (): number => sum(plans.map((p) => p.h));
    while (length() > b.page.rows) {
      const p = plans.filter((x) => x.h > x.hard && x.fits(x.h - 1)).reduce<(typeof plans)[number] | undefined>((a, z) => (a === undefined || z.h > a.h ? z : a), undefined);
      if (p === undefined) { b.full = true; return undefined; }
      p.h--;
    }
    while (length() < b.page.rows) {
      const p = plans.filter((x) => x.h < x.max && x.fits(x.h + 1)).reduce<(typeof plans)[number] | undefined>((a, z) => (a === undefined || z.h * a.weight < a.h * z.weight ? z : a), undefined);
      if (p === undefined) break;
      p.h++;
    }
  }
  const C: Cells = b.start.map(() => undefined);
  let r = 0;
  for (const p of plans) {
    let c = 0, k = 0;
    for (const u of p.row) {
      const w = u.flex ? p.widths[k++]! : u.box.w;
      if (u.flex) C[u.ids[0]!] = { c, r, w, h: p.h };
      else for (const i of u.ids) C[i] = { ...from[i]!, c: from[i]!.c - u.box.c + c, r: from[i]!.r - u.box.r + r };
      c += w;
    }
    r += p.h;
  }
  return C;
}

// ── an empty place goes ──────────────────────────────────────────────────

/** Every empty place down to row `end`, from the top: each free cell grows to
 * the right, then down, and is taken. */
function emptyPlaces(C0: Cells, end: number, columns: number): Cell[] {
  const C = [...C0], out: Cell[] = [];
  for (let r = 0; r < end; r++) {
    for (let c = 0; c < columns; c++) {
      const t = { c, r, w: 1, h: 1 };
      if (!isFree(C, t)) continue;
      while (right(t) < columns && isFree(C, { ...t, w: t.w + 1 })) t.w++;
      while (under(t) < end && isFree(C, { ...t, h: t.h + 1 })) t.h++;
      C.push(t);
      out.push(t);
    }
  }
  return out;
}

/** How many cells no tile is on, down to the last tile. */
const emptyCells = (C: Cells, columns: number): number => sum(emptyPlaces(C, Math.min(LAST_ROW, bottomOf(C)), columns).map((t) => t.w * t.h));

/** The ways the tiles around an empty place can take it, the best first: the
 * row it is in shares it, the tiles along one of its sides grow into it, or
 * that part of the page is tidied. Last, only its bare rows are gone, as in
 * `C`. */
function* takers(b: Board, C: Cells, g: Cell): Generator<Cells | undefined> {
  if (g.h === 0) { yield C; return; }
  const D = copyOf(C), row: number[] = [], same = present(C).filter((i) => C[i]!.r === g.r && C[i]!.h === g.h && !isLocked(b, C, i));
  let from = g.c, to = right(g);
  for (let i = same.find((j) => right(C[j]!) === from); i !== undefined; i = same.find((j) => right(C[j]!) === from)) { row.unshift(i); from = C[i]!.c; }
  for (let i = same.find((j) => C[j]!.c === to); i !== undefined; i = same.find((j) => C[j]!.c === to)) { row.push(i); to = right(C[i]!); }
  const widths = row.map((i) => C[i]!.w);
  if (row.length > 0 && spread(D, row, from, to - from, widths, widths)) yield D;

  const along = (over: boolean, touches: (t: Cell) => boolean, grow: (t: Cell) => void): Cells | undefined => {
    const E = copyOf(C), ids = present(C).filter((i) => {
      const t = C[i]!;
      return touches(t) && (over ? t.c >= g.c && right(t) <= right(g) : t.r >= g.r && under(t) <= under(g));
    });
    if (sum(ids.map((i) => (over ? C[i]!.w : C[i]!.h))) !== (over ? g.w : g.h) || ids.some((i) => isLocked(b, C, i))) return undefined;
    for (const i of ids) grow(E[i]!);
    return E;
  };
  yield along(true, (t) => under(t) === g.r, (t) => { t.h += g.h; });
  yield along(false, (t) => right(t) === g.c, (t) => { t.w += g.w; });
  yield along(false, (t) => t.c === right(g), (t) => { t.c -= g.w; t.w += g.w; });
  yield along(true, (t) => t.r === under(g), (t) => { t.r -= g.h; t.h += g.h; });
  yield tidiedPart(b, C, g);
  yield C;
}

/** The part of the page between the nearest lines over and under `g`, tidied.
 * What is under it goes along. */
function tidiedPart(b: Board, C: Cells, g: Cell): Cells | undefined {
  const cuts = cutsOf(b, C), top = Math.max(...cuts.filter((k) => k <= g.r)), end = Math.min(...cuts.filter((k) => k >= under(g)));
  const part = C.map((t) => (t !== undefined && t.r >= top && t.r < end ? t : undefined));
  const D = tidied({ ...b, page: { ...b.page, one: false }, start: part, blocks: b.blocks.filter((l) => l.some((i) => part[i] !== undefined)) });
  const by = D === undefined ? 0 : bottomOf(D) - (end - top);
  return D && C.map((t, i) => {
    if (t === undefined) return undefined;
    return D[i] !== undefined ? { ...D[i]!, r: D[i]!.r + top } : t.r >= end ? { ...t, r: t.r + by } : { ...t };
  });
}

// ── the moves ────────────────────────────────────────────────────────────

const indexOf = (page: MovePage, id: string): number => page.tiles.findIndex((t) => t.id === id);

/** These tiles and every tile in a group with one of them, in page order. */
function withGroups(page: MovePage, ids: readonly string[]): number[] {
  const picked = page.tiles.filter((t) => ids.includes(t.id)), groups = new Set(picked.flatMap((t) => (t.group === undefined ? [] : [t.group])));
  return page.tiles.flatMap((t, i) => (ids.includes(t.id) || (t.group !== undefined && groups.has(t.group)) ? [i] : []));
}

/** The page with these tiles pulled in, as they are to be moved. */
function lifted(b: Board, ids: readonly number[]): Cells {
  const C = copyOf(b.start);
  for (const i of ids) C[i] = pulledIn(b, C, i);
  return C;
}

/** Where a dragged tile, or its group, would land. `keepSizes` is Option held
 * down, or "Keep sizes" pressed. */
export function dropTile(page: MovePage, id: string, at: MovePoint, keepSizes = false): MoveResult {
  const i = indexOf(page, id), ids = i < 0 ? [] : withGroups(page, [id]), b = openBoard(page, page.tiles, { moving: ids });
  if (i < 0) return nothing(b);
  const C = lifted(b, ids), t = C[i]!, { x, y } = at, c = Math.floor(x), r = Math.floor(y), one = ids.length === 1;
  const home = ids.some((j) => meet(b.start[j]!, { c, r, w: 1, h: 1 }));

  if (one) {
    const low = page.one ? b.limit - t.h : bottomOf(C) + 6;
    const free = { ...t, c: clamp(Math.round(at.left), 0, b.columns - t.w), r: clamp(Math.round(at.top), 0, Math.max(0, low)) };
    if (!sameCell(free, b.start[i]) && isFree(C, free, i)) {
      const D = copyOf(C);
      D[i] = free;
      const got = done(b, "free", D, [i]);
      if (got !== undefined) return got;
    }
  } else {
    const got = done(b, "free", shifted(b, C, ids, Math.round(at.left) - t.c, Math.round(at.top) - t.r), ids);
    if (got !== undefined) return got;
  }

  const rest = one ? C : without(C, ids), cut = nearestCut(cutsOf(b, rest), y);
  if (Math.abs(cut - y) < table.lineReach && x > -1 && x < b.columns + 1) {
    const got = done(b, "line", one ? ownLine(b, C, i, cut, keepSizes) : ownLines(b, C, ids, cut), ids);
    if (got !== undefined) return got;
  }
  if (home) return nothing(b, undefined);

  const over = tileAt(rest, c, r, one ? i : -1);
  if (over >= 0) {
    const o = C[over]!, reach = Math.min(table.sideReach, o.w * table.sideShare), left = x < o.c + reach;
    if (one && (left || x > right(o) - reach) && !(isAlone(b, C, [i]) && o.h > table.tallForBeside[page.device])) {
      const got = done(b, "beside", beside(b, C, i, over, !left), [i], { with: b.tiles[over]!.id });
      if (got !== undefined) return got;
    }
    const Z = [over, ...b.blocks[b.blockOf[over]!]!.filter((j) => j !== over)], D = copyOf(C);
    for (const j of Z) D[j] = pulledIn(b, D, j);
    return trade(b, D, [i, ...ids.filter((j) => j !== i)], Z, keepSizes) ?? nothing(b);
  }
  if (one && !keepSizes && !isLocked(b, C, i)) {
    const u = holeAt(b, C, i, c, r, t);
    if (u !== undefined && !tooSmall(b, i, u)) {
      const D = copyOf(C);
      D[i] = u;
      const got = done(b, "free", D, [i]);
      if (got !== undefined) return got;
    }
  }
  return nothing(b);
}

/** Several picked tiles together, moved by whole cells, with the finger at
 * row `y`: there when there is room, else in rows of their own at the
 * nearest line. They never trade places. */
export function dropTiles(page: MovePage, ids: readonly string[], cols: number, rows: number, y: number): MoveResult {
  const picked = withGroups(page, ids), b = openBoard(page, page.tiles, { moving: picked });
  if (picked.length === 0) return nothing(b);
  const C = lifted(b, picked);
  return done(b, "free", shifted(b, C, picked, Math.round(cols), Math.round(rows)), picked) ??
    done(b, "line", ownLines(b, C, picked, nearestCut(cutsOf(b, without(C, picked)), y)), picked) ?? nothing(b);
}

/** A page whose tile is inside the columns, with room made for it, before an
 * edge or an arrow moves it. */
function roomFor(b: Board, i: number): Cells {
  const C = lifted(b, [i]);
  return sameCell(C[i], b.start[i]) ? C : settled(b, C, [i]);
}

/** A pull that went part of the way because the screen is full says so. */
function sizedResult(b: Board, C: Cells, safe: readonly number[]): MoveResult {
  const full = b.full;
  return done(b, "size", C, safe, full ? { full: "screen" } : {}) ?? nothing(b);
}

/** An edge or corner of a tile, by whole cells: `cols` right, `rows` down.
 * With `own` (Option) only this tile changes size and the others go down. */
export function pullTile(page: MovePage, id: string, side: MoveSide, cols: number, rows: number, own = false): MoveResult {
  const i = indexOf(page, id), b = openBoard(page, page.tiles, { moving: i < 0 ? [] : [i] });
  if (i < 0) return nothing(b);
  return sizedResult(b, pulled(b, roomFor(b, i), i, side, Math.round(cols), Math.round(rows), own), [i]);
}

/** Exact sizes, typed or by the plus and minus buttons (`by`). Several tiles
 * get it all together or not at all. */
export function sizeTiles(page: MovePage, ids: readonly string[], to: { cols?: number; rows?: number; by?: boolean }): MoveResult {
  const picked = page.tiles.flatMap((t, i) => (ids.includes(t.id) ? [i] : [])), b = openBoard(page, page.tiles, { moving: picked }), by = to.by === true;
  if (picked.length === 0) return nothing(b);
  if (picked.length === 1) {
    const i = picked[0]!;
    let C = roomFor(b, i);
    if (to.cols !== undefined) {
      const t = C[i]!, more = by ? to.cols : to.cols - t.w, toLeft = right(t) === b.columns && t.c > 0;
      C = pulled(b, C, i, toLeft ? "left" : "right", toLeft ? -more : more, 0, false);
    }
    if (to.rows !== undefined) C = pulled(b, C, i, "bottom", 0, by ? to.rows : to.rows - C[i]!.h, false);
    return sizedResult(b, C, [i]);
  }
  const free = picked.filter((i) => !isLocked(b, b.start, i));
  let C: Cells | undefined = copyOf(b.start);
  if (free.length > 0 && to.cols !== undefined) {
    C = groupWide(b, C, free, to.cols, by);
    if (C === undefined) return nothing(b, "row");
  }
  if (free.length > 0 && to.rows !== undefined) {
    C = groupTall(b, C, free, to.rows, by);
    if (C === undefined) return nothing(b);
  }
  b.full = false;
  return done(b, "size", C, free) ?? nothing(b);
}

/** One step with an arrow, for one tile, a group or several picked ones. */
export function stepTiles(page: MovePage, ids: readonly string[], to: MoveDirection): MoveResult {
  const picked = withGroups(page, ids), b = openBoard(page, page.tiles, { moving: picked }), across = to === "left" || to === "right";
  if (picked.length === 0) return nothing(b);
  const back = to === "left" || to === "up", by = back ? -1 : 1, i = picked[0]!;
  // A step down on a watch only packs back up, so there it is a line or a trade.
  const canStep = across || !isWatch(b);
  if (picked.length > 1) {
    const C = lifted(b, picked), box = boxOf(C, picked), free = canStep && done(b, "free", shifted(b, C, picked, across ? by : 0, across ? 0 : by), picked);
    if (free) return free;
    if (across) return nothing(b);
    const cuts = cutsOf(b, without(C, picked)).filter((k) => (back ? k < box.r : k > under(box)));
    if (cuts.length === 0) return nothing(b);
    return done(b, "line", ownLines(b, C, picked, back ? cuts[cuts.length - 1]! : cuts[0]!), picked) ?? nothing(b);
  }
  const C = roomFor(b, i), t = C[i]!;
  if (!sameCell(t, b.start[i])) {
    const got = done(b, "free", C, [i]);
    if (got !== undefined) return got;
  }
  const u = across ? { ...t, c: t.c + by } : { ...t, r: t.r + by };
  const inside = u.c >= 0 && right(u) <= b.columns && u.r >= 0 && (to !== "down" || under(u) <= bottomOf(C)) && under(u) <= b.limit;
  if (canStep && inside && isFree(C, u, i)) {
    const D = copyOf(C);
    D[i] = u;
    const got = done(b, "free", D, [i]);
    if (got !== undefined) return got;
  }
  if (!across) {
    const band = bandOf(b, C, [i]);
    if (band.ids.length > 1) return done(b, "line", ownLine(b, C, i, back ? band.top : band.end, false), [i]) ?? nothing(b);
  }
  // The nearest tile that way.
  const near = (o: Cell): number => ({ left: -right(o), right: o.c, up: -under(o), down: o.r })[to];
  const next = present(C, i)
    .filter((j) => (across ? rowsMeet(C[j]!, t) && (back ? right(C[j]!) <= t.c : C[j]!.c >= right(t)) : back ? under(C[j]!) <= t.r : C[j]!.r >= under(t)))
    .sort((a, z) => near(C[a]!) - near(C[z]!) || a - z)[0];
  if (next === undefined) return nothing(b);
  return trade(b, C, [i], [next, ...b.blocks[b.blockOf[next]!]!.filter((j) => j !== next)], false) ?? nothing(b);
}

/** A new tile: at a point (dragged from the list), in a gap (a place from
 * `pageGaps`), at the end of the page, or where it fits best. */
export function addTile(page: MovePage, tile: MoveNewTile, at?: { x: number; y: number } | MovePlace | "end"): MoveResult {
  const i = page.tiles.length, { colSpan: _w, rowSpan: _h, mates, keepsWidth, near: _near, ...traits } = tile, b = openBoard(page, [...page.tiles, traits]);
  if (indexOf(page, tile.id) >= 0) return nothing(b);
  const size = moveNewSize(tile, page.device, b.columns), kind = b.sizes[i]!;
  const want: Wanted = { w: size.colSpan, h: size.rowSpan, locked: tile.fixed === true || isDesigner(tile) || isHeader(tile), wide: kind.snug >= 6, keeps: keepsWidth === true };
  if (at === "end") return done(b, "line", newLine(b, i, want, bottomOf(b.start), want.wide ? endWide(b) : 6), [i]) ?? nothing(b);
  if (at !== undefined && "x" in at) return addAt(b, i, want, at.x, at.y) ?? nothing(b);
  if (at !== undefined) {
    const gap = { c: at.col, r: at.row, w: at.colSpan, h: Math.min(at.rowSpan, kind.rows + 2) };
    const t = !want.locked ? gap : { ...gap, w: want.w, h: want.h };
    if (t.w <= at.colSpan && t.h <= at.rowSpan && !tooSmall(b, i, t) && isFree(b.start, t)) {
      const C = copyOf(b.start);
      C[i] = t;
      const got = done(b, "free", C, [i]);
      if (got !== undefined) return got;
    }
  }
  return addBest(b, i, want, mates) ?? nothing(b);
}

/** Tiles off the page: row mates share the width that comes free, and rows
 * that were theirs alone close. */
export function removeTiles(page: MovePage, ids: readonly string[]): MoveResult {
  const gone = page.tiles.flatMap((t, i) => (ids.includes(t.id) ? [i] : [])), b = openBoard(page, page.tiles, { gone });
  if (gone.length === 0) return nothing(b);
  const C = copyOf(b.start);
  for (const i of gone) {
    takeOut(b, C, i);
    fill(b, C, []);
  }
  // Taking a tile away is never refused: at worst nothing closes up.
  return done(b, "page", C, []) ?? { ...nothing(b, undefined), how: "page", places: placesOf(b, without(b.start, gone)) };
}

/** An empty place goes: rows with nothing on them close, and the tiles around
 * the rest take it. Under the last tile of one screen the rows grow. `none`
 * when no tile there may change its size. */
export function closeGap(page: MovePage, at: MovePlace): MoveResult {
  const b = openBoard(page, page.tiles, { closing: true }), C = copyOf(b.start), end = bottomOf(C);
  const g: Cell = { c: whole(at.col, 0, 0), r: whole(at.row, 0, 0), w: whole(at.colSpan, 1, 1), h: whole(at.rowSpan, 1, 1) };
  if (right(g) > b.columns || !isFree(C, g)) return nothing(b);
  if (g.r >= end) return done(b, "page", fill(b, C, [], true), []) ?? nothing(b);
  g.h = Math.min(under(g), end) - g.r;
  g.h -= closeRows(C, g.r, under(g));
  const was = emptyCells(b.start, b.columns);
  for (const D of takers(b, C, g)) {
    if (D === undefined || D.some((t, i) => t !== undefined && !sameCell(t, C[i]) && tooSmall(b, i, t))) continue;
    if (!fit(b, fill(b, D, []), [])) continue;
    const r = done(b, "page", D, []);
    if (r !== undefined && emptyCells(b.tiles.map((t) => cellOf(r.places[t.id]!)), b.columns) < was) return r;
  }
  // It is not for want of rows: another way was tried.
  b.full = false;
  return nothing(b);
}

/** "Tidy up": whole rows, no gaps. Only ever a button. A lane of an iPad page
 * asks with `asTall`: a photo as tall as the screen is meant to be. */
export function tidyPage(page: MovePage, asTall = false): MoveResult {
  const b = openBoard(page, page.tiles, { lying: () => false, closing: true });
  return done(b, "page", tidied(b, asTall), []) ?? nothing(b);
}

/** Whether the tiles run past the one screen. */
export function moveNeedsRows(page: MovePage): boolean {
  return Math.max(0, ...page.tiles.map((t) => t.row + t.rowSpan)) > page.rows;
}

/** "One screen" switched on: the page gives rows until it fits. `none` when
 * it fits as it is, `full` when it cannot. */
export function fitPage(page: MovePage): MoveResult {
  const b = openBoard({ ...page, one: true }, page.tiles), C = copyOf(b.start);
  b.limit = page.rows;
  return fit(b, C, []) ? done(b, "page", C, []) ?? nothing(b) : nothing(b);
}

/** A page on one screen grows until it is full. */
export function fillPage(page: MovePage): MoveResult {
  const b = openBoard({ ...page, one: true }, page.tiles);
  return done(b, "page", fill(b, copyOf(b.start), [], true), []) ?? nothing(b);
}

/** A watch page with no empty room above any tile. An iPhone page is left as
 * it is. */
export function packPage(page: MovePage): MoveResult {
  const b = openBoard(page, page.tiles), C = packed(b, b.start);
  if (!isWatch(b) || C.every((t, i) => sameCell(t, b.start[i]))) return nothing(b);
  return { how: "page", places: placesOf(b, C), changed: b.tiles.filter((_, i) => !sameCell(C[i], b.start[i])).map((t) => t.id) };
}

/** After a merge: tiles that came to lie on each other. `first` stay where
 * they are, the others go down and keep their size. Tiles that lay on each
 * other in `was` are left so. A page with no such tiles is not touched. The
 * page has to go somewhere, so one that then passes its one screen is given
 * as it is, with `full`. */
export function settlePage(page: MovePage, first: readonly string[], was: readonly MoveTile[] = []): MoveResult {
  const before = new Map(was.map((t): [string, Cell] => [t.id, { c: t.col, r: t.row, w: t.colSpan, h: t.rowSpan }]));
  const lying = (a: number, z: number): boolean => {
    const [p, q] = [page.tiles[a]!, page.tiles[z]!].map((t) => before.get(t.id));
    return p !== undefined && q !== undefined && meet(p, q) && meet(cellOf(page.tiles[a]!), cellOf(page.tiles[z]!));
  };
  const b = openBoard(page, page.tiles, { lying }), down = settled(b, b.start, first.map((id) => indexOf(page, id)).filter((i) => i >= 0));
  if (down.every((t, i) => sameCell(t, b.start[i]))) return nothing(b);
  let C = isWatch(b) ? packed(b, down) : down, full = false;
  if (bottomOf(C) > b.limit) {
    const D = copyOf(C);
    if (fit(b, D, first.map((id) => indexOf(page, id)))) C = isWatch(b) ? packed(b, D) : D;
    else full = true;
  }
  return {
    how: "page", places: placesOf(b, C), changed: b.tiles.filter((_, i) => !sameCell(C[i], b.start[i])).map((t) => t.id), ...(full ? { full: "screen" as const } : {}),
  };
}
const cellOf = (t: MovePlace): Cell => ({ c: t.col, r: t.row, w: t.colSpan, h: t.rowSpan });

const isRoomy = (t: Cell): boolean => t.w >= 3 && t.h >= 2;
const placeOf = (t: Cell): MovePlace => ({ col: t.c, row: t.r, colSpan: t.w, rowSpan: t.h });
const allGaps = (page: MovePage, C: Cells): Cell[] => emptyPlaces(C, Math.min(LAST_ROW, page.one ? page.rows : bottomOf(C)), page.columns ?? COLUMNS);

/** The empty places a new tile could take, from the top: 3 by 2 or more. */
export function pageGaps(page: MovePage): MovePlace[] {
  return allGaps(page, openBoard(page, page.tiles).start).filter(isRoomy).map(placeOf);
}

/** The empty places too small for a new tile, down to the last tile. They can
 * only be closed (`closeGap`). */
export function pageBlanks(page: MovePage): MovePlace[] {
  const C = openBoard(page, page.tiles).start;
  return allGaps(page, C).filter((t) => !isRoomy(t) && t.r < bottomOf(C)).map(placeOf);
}

/** Any move, from its data. */
export function movePage(page: MovePage, move: PageMove): MoveResult {
  switch (move.do) {
    case "drop": return dropTile(page, move.id, move, move.keepSizes);
    case "dropMany": return dropTiles(page, move.ids, move.cols, move.rows, move.y);
    case "pull": return pullTile(page, move.id, move.side, move.cols ?? 0, move.rows ?? 0, move.onlyThis);
    case "size": return sizeTiles(page, move.ids, move);
    case "step": return stepTiles(page, move.ids, move.to);
    case "add": return addTile(page, move.tile, move.at);
    case "remove": return removeTiles(page, move.ids);
    case "close": return closeGap(page, move.at);
    case "tidy": return tidyPage(page);
    case "fit": return fitPage(page);
    case "fill": return fillPage(page);
    case "pack": return packPage(page);
    case "settle": return settlePage(page, move.first, move.was);
  }
}

/** "Make it scroll": the same move on the page as one that scrolls. The
 * caller also turns the page's one screen off. */
export function makeItScroll(page: MovePage, move: PageMove): MoveResult {
  return movePage({ ...page, one: false }, move);
}

/** The page after a move, to go on from. An added tile comes last. */
export function pageAfter(page: MovePage, result: MoveResult, added?: MoveNewTile): MovePage {
  const { mates: _mates, keepsWidth: _keeps, near: _near, ...tile } = added ?? { id: "", kind: "" };
  const all: readonly (MoveTraits & Partial<MovePlace>)[] = added === undefined ? page.tiles : [...page.tiles, tile];
  return { ...page, tiles: all.flatMap((t) => (Object.hasOwn(result.places, t.id) ? [{ ...t, ...result.places[t.id]! }] : [])) };
}

// ── what the lanes of an iPad page ask ───────────────────────────────────
//
// `pad-moves.ts` hands in one lane as a page of its own, as wide as it is. A
// tile that stays in its lane is moved by the rules above. These are the parts
// of them for one that comes from another lane, and for the rows lanes share.

/** What a tile was in the lane it comes from. */
export interface ComesFrom {
  /** Nothing else was in its rows. */
  alone: boolean;
  /** And it was as wide as that lane: so it will be in this one. */
  whole: boolean;
  keepSizes: boolean;
}

/** The lane with a tile more that has no place yet, and its size so far. */
function boardWith(page: MovePage, tile: MoveTile): { b: Board; i: number; t: Cell } {
  const { col: _c, row: _r, colSpan: _w, rowSpan: _h, ...traits } = tile, i = page.tiles.length;
  const b = openBoard(page, [...page.tiles, traits]), own = cellOf(tile);
  b.had = [...b.start.slice(0, i), own];
  return { b, i, t: { ...own, c: 0, w: isHeader(tile) ? b.columns : Math.min(own.w, b.columns) } };
}

/** A row of its own at `cut` for a tile that comes: as wide as the lane, but
 * for one that keeps its size. */
function comesAsLine(b: Board, i: number, t: Cell, cut: number, left: number, from: ComesFrom): MoveResult | undefined {
  const C = copyOf(b.start), had = b.had[i]!, tile = b.tiles[i]!;
  const same = isDesigner(tile) || isHeader(tile) || tile.fixed === true || (!from.whole && (from.alone || from.keepSizes));
  const h = same || (from.whole && b.columns >= had.w) ? t.h : Math.min(t.h, b.sizes[i]!.short);
  shift(C, cut, h);
  C[i] = same ? { ...t, r: cut, c: clamp(Math.round(left), 0, b.columns - t.w) } : { c: 0, r: cut, w: b.columns, h };
  return done(b, "line", fit(b, C, [i]) ? fill(b, C, []) : undefined, [i]);
}

/** Where a tile from another lane lands, by the first of the ways `dropTile`
 * has that need no other tile's place: free room, a row of its own, beside, a
 * smaller hole. */
export function tileComes(page: MovePage, tile: MoveTile, at: MovePoint, from: ComesFrom): MoveResult | undefined {
  const { b, i, t } = boardWith(page, tile), C = b.start;
  const low = page.one ? b.limit - t.h : bottomOf(C) + 6;
  const free = { ...t, c: clamp(Math.round(at.left), 0, b.columns - t.w), r: clamp(Math.round(at.top), 0, Math.max(0, low)) };
  const put = (u: Cell): MoveResult | undefined => {
    const D = copyOf(C);
    D[i] = u;
    return done(b, "free", D, [i]);
  };
  if (isFree(C, free)) {
    const got = put(free);
    if (got !== undefined) return got;
  }
  const cut = nearestCut(cutsOf(b, C), at.y);
  if (Math.abs(cut - at.y) < table.lineReach) {
    const got = comesAsLine(b, i, t, cut, at.left, from);
    if (got !== undefined) return got;
  }
  const over = tileAt(C, Math.floor(at.x), Math.floor(at.y));
  if (over >= 0) {
    const o = C[over]!, reach = Math.min(table.sideReach, o.w * table.sideShare), left = at.x < o.c + reach;
    if (!(left || at.x > right(o) - reach) || (from.whole && o.h > table.tallForBeside[page.device])) return undefined;
    return done(b, "beside", beside(b, C, i, over, !left), [i], { with: b.tiles[over]!.id });
  }
  if (from.keepSizes || isHeader(tile) || isDesigner(tile) || tile.fixed === true) return undefined;
  const u = holeAt(b, C, i, Math.floor(at.x), Math.floor(at.y), t);
  return u === undefined || tooSmall(b, i, u) ? undefined : put(u);
}

/** A row of its own at the nearest line, however far that is. */
export function tileComesAsLine(page: MovePage, tile: MoveTile, y: number, left: number, from: ComesFrom): MoveResult {
  const { b, i, t } = boardWith(page, tile);
  return comesAsLine(b, i, t, nearestCut(cutsOf(b, b.start), y), left, from) ?? nothing(b);
}

/** Several tiles from other lanes, as they are to each other: with the box
 * round them at `left`, `top` when that is free, else in rows of their own at
 * the line nearest to `y`. */
export function tilesCome(page: MovePage, tiles: readonly MoveTile[], left: number, top: number, y: number): MoveResult {
  const from = page.tiles.length, b = openBoard(page, [...page.tiles, ...tiles.map(({ col: _c, row: _r, colSpan: _w, rowSpan: _h, ...traits }) => traits)]);
  const own = tiles.map(cellOf), box = boxOf(own, own.map((_, n) => n)), ids = own.map((_, n) => from + n);
  b.had = [...b.start.slice(0, from), ...own];
  const c = clamp(Math.round(left), 0, Math.max(0, b.columns - box.w)), low = page.one ? b.limit - box.h : bottomOf(b.start) + 6;
  const put = (C: Cells, r: number): Cells => { own.forEach((t, n) => { C[from + n] = { ...t, c: t.c - box.c + c, r: t.r - box.r + r }; }); return C; };
  const C = put(copyOf(b.start), clamp(Math.round(top), 0, Math.max(0, low)));
  const got = ids.every((i) => isFree(b.start, C[i]!)) ? done(b, "free", C, ids) : undefined;
  if (got !== undefined) return got;
  const D = copyOf(b.start), cut = nearestCut(cutsOf(b, b.start), y);
  shift(D, cut, box.h);
  return done(b, "line", fit(b, put(D, cut), ids) ? fill(b, D, ids) : undefined, ids) ?? nothing(b);
}

/** The tile `id` stands where another did, which went to another lane, and had
 * the size `had` there. With `keep` it takes only the other's corner, else its
 * size too. Nothing when that is no size for it, or no place. */
export function tileStandsIn(page: MovePage, id: string, had: MovePlace, keep: boolean): MoveResult | undefined {
  const i = indexOf(page, id), b = openBoard(page, page.tiles), s = b.start[i]!, w = Math.min(had.colSpan, b.columns);
  b.had = b.start.map((t, j) => (j === i ? { ...cellOf(had), w } : t));
  let C: Cells | undefined = b.start;
  if (keep) {
    const empty = emptyRows(b.start).length;
    C = copyOf(b.start);
    C[i] = { c: Math.min(s.c, b.columns - w), r: s.r, w, h: had.rowSpan };
    C = settled(b, C, [i]);
    for (let l = emptyRows(C); l.length > empty; l = emptyRows(C)) dropRow(C, l[l.length - 1]!);
    const most = Math.max(had.rowSpan, s.h);
    if (bottomOf(C) - b.was > 2 || C.some((t, j) => t !== undefined && j !== i && t.r - b.start[j]!.r > most) || !fit(b, C, [i])) return undefined;
    C = fill(b, C, [i]);
  } else C = tallEnough(b, b.start, i);
  if (C === undefined) return undefined;
  if (C.every((t, j) => sameCell(t, b.start[j]))) return { how: "swap", places: placesOf(b, C), changed: [] };
  return done(b, "swap", C, [i]);
}

/** The rows between the nearest lines over and under a tile, who is in them,
 * and whether it is alone there. */
export function tileBand(page: MovePage, id: string): { top: number; end: number; ids: string[]; alone: boolean } {
  const i = indexOf(page, id), b = openBoard(page, page.tiles, { moving: [i] }), band = bandOf(b, b.start, [i]);
  return { top: band.top, end: band.end, ids: band.ids.map((j) => b.tiles[j]!.id), alone: band.ids.length === 1 };
}

/** The least width and height a tile may be given by its neighbors. */
export function tileLeast(page: MovePage, id: string): { cols: number; rows: number } {
  const i = indexOf(page, id), b = openBoard(page, page.tiles);
  return { cols: leastCols(b, b.start, i), rows: leastRows(b, b.start, i, "give") };
}

/** How far a lane goes down to `rows`: `least` by the pass that is asked, 0 the
 * gentle one, 1 to 3 those of `fit`, each with the ones before it. */
export function lanePressed(page: MovePage, rows: number, safe: readonly string[], pass: number): { places: Record<string, MovePlace>; end: number } {
  const b = openBoard({ ...page, one: true }, page.tiles), C = copyOf(b.start), ids = safe.map((id) => indexOf(page, id)).filter((i) => i >= 0);
  b.limit = rows;
  fit(b, C, ids, pass === 0, pass);
  return { places: placesOf(b, C), end: bottomOf(C) };
}

/** A lane grown down to `rows`, or as far as its tiles go. One that is taller
 * than its kind gets was made so, and grows on, to the length of the screen. */
export function laneFilled(page: MovePage, rows: number, safe: readonly string[]): { places: Record<string, MovePlace>; end: number } {
  const b = openBoard({ ...page, rows, one: true }, page.tiles);
  b.sizes = b.sizes.map((size, i) => (b.start[i]!.h > size.max ? { ...size, max: Math.max(b.start[i]!.h, page.rows) } : size));
  const C = fill(b, copyOf(b.start), safe.map((id) => indexOf(page, id)).filter((i) => i >= 0), true);
  return { places: placesOf(b, C), end: bottomOf(C) };
}
