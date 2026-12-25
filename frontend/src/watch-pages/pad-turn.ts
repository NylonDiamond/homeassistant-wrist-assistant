// An iPad page is stored as it looks with the iPad on its side: 36 columns.
// Held upright there is room for 24, in a narrow window for 12. This works out
// where every tile goes then. The places are never saved.
//
// Pure, and the same rules as `Shared/Pad/PadTurn.swift` in the app, function
// for function. The cases both run are `test/fixtures-pages/columns/*.json`,
// which the app leads; the README there says every rule in words. All sums are
// in whole numbers, so both sides round alike.

import type { MovePlace } from "./page-moves.js";
import { PAD_COLUMNS, PAD_HALF, PAD_LANE, padClamped, padParts, type PadPart, type PadTile } from "./pad-lanes.js";

/** Rows on the screen of an iPad on its side, and upright. */
const ROWS = 21;
const UPRIGHT_ROWS = 32;
const WIDE = 24;
/** A hole of so many rows between two parts is still fine. */
const MOST_HOLE = 4;
/** The cost of taking apart what is under one header. */
const IN_SECTION = 4;
/** Halves lower than this are a row of the page and stay beside each other. */
const A_ROW = 12;

/** Where every tile stands in `to` columns, in the order they came in. */
export function padTurn(tiles: readonly PadTile[], to: 24 | 12, from = PAD_COLUMNS): MovePlace[] {
  const at = tiles.map((t) => padClamped(t, from));
  if (at.every((t) => t.col + t.colSpan <= to)) return at;
  const cells = at.map((t, i): Cell => ({ i, c: t.col, r: t.row, w: t.colSpan, h: t.rowSpan, head: tiles[i]!.isHeader === true }));
  const parts = padParts(tiles, from);
  for (const p of apart(to === WIDE ? upright(parts, cells) : narrow(parts, cells))) {
    at[p.i] = { col: p.c, row: p.r, colSpan: p.w, rowSpan: p.h };
  }
  return at;
}

// ── what it works with ───────────────────────────────────────────────────

interface Cell {
  /** The tile's place in the list that was handed in. */
  i: number;
  c: number;
  r: number;
  w: number;
  h: number;
  head: boolean;
}

/** Tiles between two rows no tile crosses. The cells keep the rows they had,
 * from 0 to `was`. `h` is what the band gets, from `low` to `high`. */
interface Band {
  cells: Cell[];
  was: number;
  h: number;
  low: number;
  high: number;
}

/** Tiles between two columns no tile crosses, from column 0. */
interface Group {
  w: number;
  cells: Cell[];
}

/** What goes under each other: rows over the whole width, the halves of a page
 * that was made to fill, or columns, with perhaps a part two columns wide. */
type Item =
  | { kind: "wide"; bands: Band[] }
  | { kind: "halves"; lanes: PadPart[] }
  | { kind: "columns"; wides: PadPart[]; lanes: PadPart[] };

/** What stays together in a column: a band, or a header with the band under it. */
interface Piece {
  bands: Band[];
  h: number;
  /** What it costs to go on in the other column from here. */
  cost: number;
}

/** a / b, a half goes up. */
const rounded = (a: number, b: number): number => Math.floor((2 * a + b) / (2 * b));
const sum = (list: readonly { h: number }[]): number => list.reduce((h, b) => h + b.h, 0);
const bottom = (cells: readonly Cell[]): number => cells.reduce((h, c) => Math.max(h, c.r + c.h), 0);
/** A part's tiles, with its own top left as the start. */
const inside = (part: PadPart, cells: readonly Cell[]): Cell[] =>
  part.tiles.map((i) => ({ ...cells[i]!, c: cells[i]!.c - part.col, r: cells[i]!.r - part.row }));

/** Puts bands under each other and says where they end. */
function stack(out: Cell[], bands: readonly Band[], col: number, row: number): number {
  let r = row;
  for (const b of bands) {
    for (const c of rowsTo(b.cells, b.was, b.h)) out.push({ ...c, c: c.c + col, r: c.r + r });
    r += b.h;
  }
  return r;
}

// ── 24 columns ───────────────────────────────────────────────────────────

function upright(parts: readonly PadPart[], cells: readonly Cell[]): Cell[] {
  const items: Item[] = [];
  const collect = (at: number): void => {
    const part = parts[at]!;
    const under = parts.flatMap((p, i) => (p.parent === at && p.tiles.length > 0 ? [i] : []));
    if (part.cut === "rows") return under.forEach(collect);
    const list = under.map((i) => parts[i]!);
    if (part.cut === null) items.push({ kind: "wide", bands: bandsOf(inside(part, cells)).flatMap((b) => refit(b, part.width, WIDE)) });
    else if (list.some((p) => p.width === PAD_HALF)) items.push({ kind: "halves", lanes: list });
    else items.push({ kind: "columns", wides: list.filter((p) => p.width > PAD_LANE), lanes: list.filter((p) => p.width === PAD_LANE) });
  };
  collect(0);

  // As much of the upright screen as the page filled on its side.
  const tall = parts[0]!.used;
  const aim = Math.max(tall, Math.min(UPRIGHT_ROWS, rounded(tall * UPRIGHT_ROWS, ROWS)));

  /** Bands to put under each other, or tiles that have their places. */
  const blocks: { bands: Band[]; cells: Cell[] }[] = [];
  items.forEach((item, n) => {
    if (item.kind === "wide") {
      blocks.push({ bands: item.bands, cells: [] });
      return;
    }
    if (item.kind === "halves") {
      blocks.push({ bands: [], cells: halves(item.lanes.map((p) => inside(p, cells)), aim, tall) });
      return;
    }
    const next = items[n + 1];
    const closes = next !== undefined && next.kind !== "columns";
    const { placed, hole } = columns(item.wides.map((p) => inside(p, cells)), item.lanes.map((p) => inside(p, cells)), closes);
    // Uneven ends leave a hole above a wide part that comes next. Then these
    // columns wait, and go under that part together with the columns there.
    if (next?.kind === "columns" && hole > MOST_HOLE) {
      items[n + 1] = { kind: "columns", wides: [...item.wides, ...next.wides], lanes: [...item.lanes, ...next.lanes] };
    } else blocks.push({ bands: [], cells: placed });
  });

  // Rows that lost a third of their width get back in height what the screen
  // has left.
  const wide = blocks.flatMap((b) => b.bands);
  const rest = blocks.reduce((h, b) => h + bottom(b.cells), 0);
  const grown = sum(wide) + rest < aim ? fitted(wide, aim - rest) : wide;
  const out: Cell[] = [];
  let row = 0;
  let next = 0;
  for (const block of blocks) {
    for (const c of block.cells) out.push({ ...c, r: c.r + row });
    row = stack(out, grown.slice(next, next + block.bands.length), 0, row + bottom(block.cells));
    next += block.bands.length;
  }
  return out;
}

/** The halves of a page that was made to fill. Its tiles were grown, so under
 * each other over the whole width when the screen has room for that. Else
 * beside each other, back at the width they have on an iPhone. */
function halves(lanes: readonly Cell[][], aim: number, tall: number): Cell[] {
  const out: Cell[] = [];
  const most = Math.max(...lanes.map((l) => sum(bandsOf(l))));
  const want = Math.max(most, rounded(most * aim, tall));
  const wide = lanes.flatMap((l) => bandsOf(l).flatMap((b) => refit(b, PAD_HALF, WIDE)));
  if (most >= A_ROW && wide.reduce((h, b) => h + b.low, 0) * 8 <= want * 9) {
    stack(out, fitted(wide, want), 0, 0);
    return out;
  }
  const back = lanes.map((l) => bandsOf(l).flatMap((b) => refit(b, PAD_HALF, PAD_LANE, true)));
  // Halves that ended level still do, so none grows further than they all can.
  const level = back.reduce((h, bands) => (sum(bands) === most ? Math.min(h, bands.reduce((all, b) => all + b.high, 0)) : h), want);
  back.forEach((bands, n) => stack(out, fitted(bands, rounded(sum(bands) * level, most)), n * PAD_LANE, 0));
  return out;
}

/** Parts two columns wide go on top and stay as they are. Of the lanes the
 * first two stand beside each other, and the last is shared so that both ends
 * are near each other. `closes`: something comes under it, so no hole may stay. */
function columns(wides: readonly Cell[][], lanes: readonly Cell[][], closes: boolean): { placed: Cell[]; hole: number } {
  const placed: Cell[] = [];
  let ends: [number, number] = [0, 0];
  for (const part of wides) {
    const from = placed.length;
    stack(placed, bandsOf(part), 0, Math.max(...ends));
    for (const c of placed.slice(from)) {
      const end = c.r + c.h;
      ends = [c.c < PAD_LANE ? Math.max(ends[0], end) : ends[0], c.c + c.w > PAD_LANE ? Math.max(ends[1], end) : ends[1]];
    }
  }
  if (lanes.length === 0) return { placed, hole: Math.abs(ends[0] - ends[1]) };

  const pieces = lanes.map((l) => piecesOf(bandsOf(l)));
  let sides = shared(pieces, ends);
  const hole = (): number => Math.abs(ends[0] + sum(sides[0]) - ends[1] - sum(sides[1]));
  // The last piece over the whole width, when that closes the hole. A hole as
  // high as that piece is the place of a tile that is not there.
  let over: Piece | null = null;
  const last = pieces.at(-1)!;
  if (closes && hole() >= Math.min(MOST_HOLE + 1, last.at(-1)!.h)) {
    const [all, was] = [sides, hole()];
    over = last.at(-1)!;
    sides = shared([...pieces.slice(0, -1), last.slice(0, -1)].filter((l) => l.length > 0), ends);
    // A lone tile with nothing beside it had that hole before.
    if (hole() > MOST_HOLE || hole() >= was || sides[0].length + sides[1].length + wides.length === 0) [sides, over] = [all, null];
  }
  ends = [
    stack(placed, sides[0].flatMap((p) => p.bands), 0, ends[0]),
    stack(placed, sides[1].flatMap((p) => p.bands), PAD_LANE, ends[1]),
  ];
  if (!over) return { placed, hole: Math.abs(ends[0] - ends[1]) };
  stack(placed, over.bands.flatMap((b) => refit(b, PAD_LANE, WIDE)), 0, Math.max(...ends));
  return { placed, hole: 0 };
}

/** Which pieces go left and which go right, under what stands there. Every way
 * costs the rows between the two ends, and something for what it takes apart. */
function shared(lanes: readonly Piece[][], ends: readonly [number, number]): [Piece[], Piece[]] {
  let best: [Piece[], Piece[]] = [[], []];
  if (lanes.length === 0) return best;
  let least = Number.MAX_SAFE_INTEGER;
  const offer = (left: Piece[], right: Piece[], cost: number): void => {
    const all = cost + Math.abs(ends[0] + sum(left) - ends[1] - sum(right));
    if (all < least) [best, least] = [[left, right], all];
  };
  const lower = (left: readonly Piece[], right: readonly Piece[]): boolean => ends[1] + sum(right) < ends[0] + sum(left);

  // Whole lanes, each where the page is shortest.
  const [left, right]: [Piece[], Piece[]] = [[], []];
  for (const lane of lanes.slice(0, -1)) (lower(left, right) ? right : left).push(...lane);
  // The first of the last lane go left, the rest go right.
  const last = lanes.at(-1)!;
  for (let at = last.length; at >= 0; at -= 1) {
    offer([...left, ...last.slice(0, at)], [...right, ...last.slice(at)], at === 0 || at === last.length ? 0 : last[at]!.cost);
  }
  // Or each piece of it where the page is shortest, what a header heads together.
  const [a, b] = [[...left], [...right]];
  let side = a;
  last.forEach((p, n) => {
    if (n === 0 || p.cost !== IN_SECTION) side = lower(a, b) ? b : a;
    side.push(p);
  });
  offer(a, b, 3);
  // Or on from one lane into the next. That takes a lane apart that could have
  // stayed whole, so only when the page is a good deal more even.
  const all = lanes.flat();
  let seam = 0;
  const seams = new Set([0, ...lanes.map((l) => (seam += l.length))]);
  for (let at = all.length; at >= 0; at -= 1) offer(all.slice(0, at), all.slice(at), seams.has(at) ? 0 : all[at]!.cost + 6);
  return best;
}

/** A header at the end of a band heads the next one, so the two are one piece. */
function piecesOf(bands: readonly Band[]): Piece[] {
  const out: Piece[] = [];
  let open = false;
  let headed = false;
  for (const b of bands) {
    const head = b.cells.every((c) => c.head);
    const last = b.cells.some((c) => c.head && c.r + c.h === b.was);
    if (open) {
      out.at(-1)!.bands.push(b);
      out.at(-1)!.h += b.h;
    } else out.push({ bands: [b], h: b.h, cost: head ? 1 : headed ? IN_SECTION : 2 });
    open = last;
    headed ||= head;
  }
  return out;
}

// ── 12 columns ───────────────────────────────────────────────────────────

/** Every lane under the one before it, from left to right and down. */
function narrow(parts: readonly PadPart[], cells: readonly Cell[]): Cell[] {
  const out: Cell[] = [];
  let row = 0;
  for (const p of parts) {
    if (p.cut === null) row = stack(out, bandsOf(inside(p, cells)).flatMap((b) => refit(b, p.width, PAD_LANE, p.width === PAD_HALF)), 0, row);
  }
  return out;
}

// ── bands ────────────────────────────────────────────────────────────────

/** Cuts tiles at every row none of them crosses. Empty rows close. */
function bandsOf(cells: readonly Cell[]): Band[] {
  const out: { top: number; end: number; cells: Cell[] }[] = [];
  for (const c of [...cells].sort((a, b) => a.r - b.r || a.c - b.c || a.i - b.i)) {
    let last = out.at(-1);
    if (!last || c.r >= last.end) out.push(last = { top: c.r, end: c.r, cells: [] });
    last.cells.push({ ...c, r: c.r - last.top });
    last.end = Math.max(last.end, c.r + c.h);
  }
  return out.map((b) => ({ cells: b.cells, was: b.end - b.top, h: b.end - b.top, low: b.end - b.top, high: b.end - b.top }));
}

/** The same, at the columns: groups that stand beside each other, each from
 * its own first column. */
function groupsOf(cells: readonly Cell[]): Group[] {
  const out: { from: number; end: number; cells: Cell[] }[] = [];
  for (const c of [...cells].sort((a, b) => a.c - b.c || a.r - b.r || a.i - b.i)) {
    let last = out.at(-1);
    if (!last || c.c >= last.end) out.push(last = { from: c.c, end: c.c, cells: [] });
    last.cells.push({ ...c, c: c.c - last.from });
    last.end = Math.max(last.end, c.c + c.w);
  }
  return out.map((g) => ({ w: g.end - g.from, cells: g.cells }));
}

/** A band of a part that was `from` columns wide, in `to` columns. A tile that
 * would get too narrow keeps what it needs and the others give more. When there
 * is no room for that the row is broken.
 * `half`: the part is a half of a page made to fill. That was made of rows of
 * 12, so going back to 12 always goes well. */
function refit(band: Band, from: number, to: number, half = false): Band[] {
  if (from === to) return [band];
  const { cells } = band;
  const squeezed = columnsTo(cells, from, to, half ? () => 1 : needs);
  if (squeezed) return same(cells, squeezed) ? bandsOf(squeezed) : [sized(squeezed, band.was, from, to)];

  const groups = groupsOf(cells);
  if (groups.length > 1) {
    const rows = brokenRows(groups, to);
    // Before a few narrow tiles get a row of their own, with a hole beside
    // them, the wide ones give some more.
    const tight = rows.some((row) => isNarrow(row, to)) ? columnsTo(cells, from, to, (w) => Math.min(needs(w), TIGHT)) : null;
    if (tight) return [sized(tight, band.was, from, to)];
    return rows.flatMap((row) => rowBands(row, to));
  }
  const { w, cells: list } = groups[0]!;
  // One group that is narrow enough keeps its width, about where it was.
  if (w <= to) {
    const at = Math.min(rounded(Math.min(...cells.map((c) => c.c)) * to, from), to - w);
    return bandsOf(list.map((c) => ({ ...c, c: c.c + at })));
  }
  const bands = bandsOf(list);
  if (bands.length > 1) return bands.flatMap((b) => refit(b, w, to));
  // Tiles that hook into each other: each in a row of its own.
  return [...list].sort((a, b) => a.r - b.r || a.c - b.c || a.i - b.i)
    .map((c) => sized([{ ...c, c: 0, r: 0, w: c.w * 3 < to * 2 ? c.w : to }], c.h, Math.max(c.w, to), to));
}

/** Leaves a third of the width free, or more. */
const isNarrow = (row: readonly Group[], to: number): boolean => row.reduce((w, g) => w + g.w, 0) * 3 < to * 2;

/** What stood in one row, in as few rows as it goes. As many in each as in the
 * others when that goes, else each row takes as much as it can. */
function brokenRows(groups: readonly Group[], to: number): Group[][] {
  const goes = (row: readonly Group[]): boolean => {
    const { w, cells } = joined(row);
    return isNarrow(row, to) || columnsTo(cells, w, to) !== null;
  };
  let rows: Group[][] = [];
  for (const g of groups) {
    const last = rows.at(-1);
    if (last && goes([...last, g])) last.push(g);
    else rows.push([g]);
  }
  const even: Group[][] = [];
  for (let k = 0, n = 0; k < rows.length; k += 1) {
    const take = Math.ceil((groups.length - n) / (rows.length - k));
    even.push(groups.slice(n, n + take));
    n += take;
  }
  return even.every(goes) ? even : rows;
}

/** One of those rows in its new width. */
function rowBands(row: readonly Group[], to: number): Band[] {
  const { w, cells } = joined(row);
  // Few narrow tiles keep their width.
  if (isNarrow(row, to)) return folded(cells, w, to);
  const fit = columnsTo(cells, w, to);
  if (fit && same(cells, fit)) return bandsOf(fit);
  return fit ? bandsOf(fit).map((b) => sized(b.cells, b.was, Math.max(w, to), to)) : bandsOf(cells).flatMap((b) => refit(b, w, to));
}

/** Narrow tiles that stood under each other, as many beside each other as go. */
function folded(cells: readonly Cell[], w: number, to: number): Band[] {
  const pieces = piecesOf(bandsOf(cells));
  const many = Math.floor(to / w);
  const out: Band[] = [];
  for (let n = 0; n < pieces.length; n += many) {
    const row: Cell[] = [];
    pieces.slice(n, n + many).forEach((p, k) => stack(row, p.bands, k * w, 0));
    out.push(...bandsOf(row));
  }
  return out;
}

/** Groups pushed against each other. */
function joined(row: readonly Group[]): Group {
  const out: Group = { w: 0, cells: [] };
  for (const g of row) {
    for (const c of g.cells) out.cells.push({ ...c, c: c.c + out.w });
    out.w += g.w;
  }
  return out;
}

/** No tile got another width, so none needs another height. */
const same = (old: readonly Cell[], now: readonly Cell[]): boolean => old.every((c, n) => c.w === now[n]!.w);

/** How high a band may get after its width changed. */
function sized(cells: Cell[], was: number, from: number, to: number): Band {
  if (cells.every((c) => c.head)) return { cells, was, h: was, low: was, high: was };
  // Lines that can not come closer would run into the next band.
  const good = (h: number, test: (c: Cell, old: Cell) => boolean): boolean => {
    const now = rowsTo(cells, was, h);
    return bottom(now) <= h && now.every((c, n) => c.head || test(c, cells[n]!));
  };
  let low = was;
  while (low > 1 && good(low - 1, (c, old) => c.h >= Math.min(old.h, c.w >= PAD_LANE ? 5 : 6))) low -= 1;
  // Only a tile that was made to fill may lose height for being narrow.
  const grown = from === PAD_HALF && to === PAD_LANE;
  let high = to > from ? Math.floor((was * 4) / 3) : Math.floor((was * 3) / 2);
  while (high > low && !good(high, (c, old) => c.w >= PAD_LANE || c.h <= Math.max(grown ? 0 : old.h, Math.min(12, 2 * c.w + 2)))) high -= 1;
  // Half as wide is three fifths as high, a third as wide about half.
  const h = to === PAD_LANE && from > PAD_HALF ? rounded(was * (from + 4 * to), 5 * from) : was;
  return { cells, was, h: Math.min(Math.max(h, low), high), low, high };
}

/** Gives bands together so many rows, each in step with its height, as far as
 * they can go. */
function fitted(bands: readonly Band[], want: number): Band[] {
  const out = bands.map((b) => ({ ...b }));
  const free = out.filter((b) => b.low < b.high);
  const all = sum(free);
  const room = Math.max(want - (sum(out) - all), 0);
  for (const b of free) b.h = Math.min(Math.max(rounded(b.h * room, all), b.low), b.high);
  const order = out.map((_, n) => n).sort((a, b) => out[b]!.was - out[a]!.was || a - b);
  let left = want - sum(out);
  for (let moved = true; left !== 0 && moved;) {
    moved = false;
    for (const n of order) {
      const b = out[n]!;
      const h = b.h + Math.sign(left);
      if (left === 0 || h < b.low || h > b.high) continue;
      b.h = h;
      left -= Math.sign(left);
      moved = true;
    }
  }
  return out;
}

// ── lines ────────────────────────────────────────────────────────────────

/** The columns a tile needs: many looks take a whole iPhone row, or half of one. */
const needs = (w: number): number => (w >= PAD_LANE ? PAD_LANE : Math.min(w, PAD_LANE / 2));
/** What a wide tile does with when a hole would be the other choice. */
const TIGHT = 9;

/** Tiles of a row `from` columns wide in `to` columns, in step, but none gets
 * less than it needs. Null: there is no room. */
function columnsTo(cells: readonly Cell[], from: number, to: number, least: (w: number) => number = needs): Cell[] | null {
  const at = [...new Set(cells.flatMap((c) => [c.c, c.c + c.w]))].sort((a, b) => a - b);
  // How far to the right each line may stand, for what is still to come.
  const most = new Map<number, number>();
  for (let n = at.length - 1; n >= 0; n -= 1) {
    let x = n === at.length - 1 ? to : most.get(at[n + 1]!)! - 1;
    for (const c of cells) if (c.c === at[n]) x = Math.min(x, most.get(c.c + c.w)! - least(c.w));
    if (x < 0) return null;
    most.set(at[n]!, x);
  }
  const x = new Map<number, number>();
  at.forEach((line, n) => {
    let first = n === 0 ? 0 : x.get(at[n - 1]!)! + 1;
    for (const c of cells) if (c.c + c.w === line) first = Math.max(first, x.get(c.c)! + least(c.w));
    x.set(line, Math.max(first, Math.min(rounded(line * to, from), most.get(line)!)));
  });
  return cells.map((c) => ({ ...c, c: x.get(c.c)!, w: x.get(c.c + c.w)! - x.get(c.c)! }));
}

/** Rows in step, but no two lines become one, so tiles that did not overlap
 * never will. A header keeps its one row, right above what is under it. */
function rowsTo(cells: readonly Cell[], from: number, to: number): Cell[] {
  if (from === to) return [...cells];
  const heads = new Map<number, number>();
  for (const c of cells) if (c.head) heads.set(...(c.r === 0 ? [c.h, c.h] as const : [c.r, rounded((c.r + c.h) * to, from) - c.h] as const));
  const y = new Map([[0, 0]]);
  let last = 0;
  for (const line of [...new Set(cells.flatMap((c) => [c.r, c.r + c.h]))].sort((a, b) => a - b)) {
    if (line > 0) y.set(line, last = Math.max(last + 1, heads.get(line) ?? rounded(line * to, from)));
  }
  return cells.map((c) => {
    const h = y.get(c.r + c.h)! - y.get(c.r)!;
    return { ...c, r: y.get(c.r)!, h: c.head ? Math.min(h, c.h) : h };
  });
}

/** Tiles that lay over each other on the saved page are put under each other. */
function apart(cells: readonly Cell[]): Cell[] {
  const out: Cell[] = [];
  for (const c of [...cells].sort((a, b) => a.r - b.r || a.c - b.c || a.i - b.i)) {
    let r = c.r;
    for (let hit = true; hit;) {
      hit = false;
      for (const o of out) {
        if (o.c < c.c + c.w && c.c < o.c + o.w && o.r < r + c.h && r < o.r + o.h) {
          r = o.r + o.h;
          hit = true;
        }
      }
    }
    out.push({ ...c, r });
  }
  return out;
}
