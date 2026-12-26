// How tiles move on an iPad page. It is three iPhones wide, and what a person
// moves in one of its columns must leave the others alone. So the page is cut
// into its lanes (`pad-lanes.ts`) and every move is one of `page-moves.ts` in
// the lane it happens in, as if that were a page of its own. What is here is
// what one lane cannot know: a tile that goes to another lane, one pulled over
// the line between two, the lane a new tile goes to, and the rows that lanes
// over and under each other share on one screen.
//
// Pure, and the same rules as `Shared/Pad/PadMoves.swift` in the app, function
// for function. The cases both run are `test/fixtures-pages/moves-ipad/`; the
// README there says the rules in words. A page of 12 columns takes the rules as
// they are, so callers ask here for any page.

import {
  type ComesFrom, type MoveDirection, type MoveHow, type MoveNewTile, type MovePage, type MovePlace, type MovePoint, type MoveResult, type MoveSide, type MoveTile, type PageMove,
  closeGap as closeLaneGap, laneFilled, lanePressed, movePage as moveInLane, moveNeedsRows, moveNewSize, pageBlanks as laneBlanks, pageGaps as laneGaps, settlePage as settleLane, tidyPage as tidyLane,
  tileBand, tileComes, tileComesAsLine, tileLeast, tileStandsIn, tilesCome,
} from "./page-moves.js";
import table from "./page-moves.json";
import { PAD_ROWS } from "./pad-fill.js";
import { PAD_COLUMNS, PAD_HALF, PAD_LANE, type PadPart, padClamped, padLaneAt, padParts } from "./pad-lanes.js";
import { padTurn } from "./pad-turn.js";

const PHONE = table.columns;
/** So near under the last tile of a lane a tile goes right under it. */
const NEAR = 3;

const columnsOf = (page: MovePage): number => page.columns ?? PHONE;
const isWide = (page: MovePage): boolean => columnsOf(page) > PHONE;
const clamp = (v: number, low: number, high: number): number => Math.max(low, Math.min(high, v));
const right = (t: MovePlace): number => t.col + t.colSpan;
const under = (t: MovePlace): number => t.row + t.rowSpan;
const same = (a: MovePlace, b: MovePlace | undefined): boolean => b !== undefined && a.col === b.col && a.row === b.row && a.colSpan === b.colSpan && a.rowSpan === b.rowSpan;
const colsMeet = (a: MovePlace, b: MovePlace): boolean => a.col < right(b) && b.col < right(a);
const rowsMeet = (a: MovePlace, b: MovePlace): boolean => a.row < under(b) && b.row < under(a);
const meet = (a: MovePlace, b: MovePlace): boolean => colsMeet(a, b) && rowsMeet(a, b);
const placeOf = (t: MovePlace): MovePlace => ({ col: t.col, row: t.row, colSpan: t.colSpan, rowSpan: t.rowSpan });
/** The last one that fits, or -1. */
const lastOf = <T>(l: readonly T[], fits: (v: T) => boolean): number => { for (let n = l.length - 1; n >= 0; n--) if (fits(l[n]!)) return n; return -1; };
const isHeld = (t: MoveTile): boolean => t.kind === "divider" || t.kind === "designer" || t.fixed === true;

/** How long a page on one screen may get, the shortest first. A page is made 21
 * rows long and its rows grow to fill a larger iPad, so it is full with 21 on
 * every iPad and gets the same answers there. What has no room in those takes
 * the rows a larger screen has more, one by one. A page that is longer than any
 * screen already scrolls, and is full with the rows it has. */
function lengthsOf(page: MovePage, keepsLength = true): number[] {
  if (!page.one) return [page.rows];
  const foot = footOf(page.tiles);
  if (keepsLength && foot > page.rows) return [foot];
  if (page.rows <= PAD_ROWS) return [page.rows];
  const from = clamp(foot, PAD_ROWS, page.rows);
  return Array.from({ length: page.rows - from + 1 }, (_, n) => from + n);
}

/** What `run` makes of the page at the first length that is long enough. */
function longEnough<T>(page: MovePage, run: (page: MovePage) => T, isFull: (r: T) => boolean, keepsLength = true): T {
  const [first, ...more] = lengthsOf(page, keepsLength);
  let r = run({ ...page, rows: first! });
  for (const rows of more) {
    if (!isFull(r)) break;
    r = run({ ...page, rows });
  }
  return r;
}
const isFull = (r: MoveResult): boolean => r.full === "screen";

// ── the page and its lanes ───────────────────────────────────────────────

/** The page in the middle of a move: where every tile is, none for one that is
 * out, and the parts it was cut into, which move along. */
interface Pad {
  page: MovePage;
  /** The page's tiles, and after them one that is added. */
  tiles: readonly MoveTile[];
  at: (MovePlace | undefined)[];
  parts: PadPart[];
}

const here = (pad: Pad): number[] => pad.at.flatMap((t, i) => (t === undefined ? [] : [i]));
const footOf = (at: readonly (MovePlace | undefined)[]): number => at.reduce((most, t) => (t === undefined ? most : Math.max(most, under(t))), 0);

function openPad(page: MovePage, added: readonly MoveTile[] = []): Pad {
  const tiles = [...page.tiles, ...added];
  return cut({ page, tiles, at: tiles.map((t, i) => (i < page.tiles.length ? placeOf(t) : undefined)), parts: [] });
}

/** The page cut into its parts as it is now. A group whose tiles hang together
 * counts as one tile, so no line goes through it. */
function cut(pad: Pad): Pad {
  const ids = here(pad), groups = new Map<string, number[]>();
  for (const i of ids) {
    const group = pad.tiles[i]!.group;
    if (group !== undefined) groups.set(group, [...(groups.get(group) ?? []), i]);
  }
  const boxes = new Map<number, MovePlace>();
  for (const l of groups.values()) if (l.length > 1 && hangsTogether(l.map((i) => pad.at[i]!))) for (const i of l) boxes.set(i, boxOf(l.map((j) => pad.at[j]!)));
  const parts = padParts(ids.map((i) => ({ id: pad.tiles[i]!.id, ...(boxes.get(i) ?? pad.at[i]!) })), columnsOf(pad.page));
  return { ...pad, parts: parts.map((p) => ({ ...p, tiles: p.tiles.map((n) => ids[n]!) })) };
}

function boxOf(l: readonly MovePlace[]): MovePlace {
  const col = Math.min(...l.map((t) => t.col)), row = Math.min(...l.map((t) => t.row));
  return { col, row, colSpan: Math.max(...l.map(right)) - col, rowSpan: Math.max(...l.map(under)) - row };
}

/** Whether these places touch each other edge to edge, all of them. */
function hangsTogether(l: readonly MovePlace[]): boolean {
  const seen = new Set([0]), queue = [0];
  for (const n of queue) {
    l.forEach((t, i) => {
      const a = l[n]!, wide = Math.min(right(a), right(t)) - Math.max(a.col, t.col), tall = Math.min(under(a), under(t)) - Math.max(a.row, t.row);
      if (!seen.has(i) && wide >= 0 && tall >= 0 && wide + tall > 0) { seen.add(i); queue.push(i); }
    });
  }
  return seen.size === l.length;
}

const laneOf = (pad: Pad, i: number): number => pad.parts.findIndex((p) => p.cut === null && p.tiles.includes(i));
const childrenOf = (pad: Pad, k: number): number[] => pad.parts.flatMap((p, n) => (p.parent === k ? [n] : []));
/** The part itself, what it was cut from, and so on up to the page. */
function upFrom(pad: Pad, k: number): number[] {
  const out: number[] = [];
  for (let at: number | null = k; at !== null; at = pad.parts[at]!.parent) out.push(at);
  return out;
}

/** How long a part may be for the page to end at row `end`: what is over and
 * under it in the page keeps its rows. */
function roomOf(pad: Pad, k: number, end: number): number {
  const part = pad.parts[k]!, up = part.parent;
  if (up === null) return end;
  const all = roomOf(pad, up, end), parent = pad.parts[up]!;
  if (parent.cut === "columns") return all;
  return all - (parent.used - part.used) + (childrenOf(pad, up).at(-1) === k ? 0 : part.height - part.used);
}

/** A part as a page of its own, its top left corner at 0. */
function pageOf(pad: Pad, k: number, one = pad.page.one): MovePage {
  const part = pad.parts[k]!;
  return {
    device: pad.page.device, columns: part.width, rows: roomOf(pad, k, pad.page.rows), one,
    tiles: part.tiles.map((i) => ({ ...pad.tiles[i]!, ...pad.at[i]!, col: pad.at[i]!.col - part.col, row: pad.at[i]!.row - part.row })),
  };
}

/** The page with a part as a move left it: `places` by tile, from the part's
 * corner. Who is not in there is out of it. What is under it follows. */
function withPart(pad: Pad, k: number, places: ReadonlyMap<number, MovePlace>): Pad {
  const at = [...pad.at], parts = pad.parts.map((p) => ({ ...p })), part = parts[k]!, up = upFrom(pad, k);
  for (const i of part.tiles) if (!places.has(i)) at[i] = undefined;
  for (const [i, t] of places) at[i] = { ...t, col: t.col + part.col, row: t.row + part.row };
  const gone = part.tiles.filter((i) => !places.has(i)), came = [...places.keys()].filter((i) => !part.tiles.includes(i));
  for (const p of up) parts[p]!.tiles = [...parts[p]!.tiles.filter((i) => !gone.includes(i)), ...came].sort((a, z) => a - z);
  let was = part.used, now = [...places.values()].reduce((most, t) => Math.max(most, under(t)), 0);
  part.used = now;
  for (let n = 1; n < up.length; n++) {
    const child = parts[up[n - 1]!]!, parent = parts[up[n]!]!, beside = childrenOf(pad, up[n]!);
    let used: number;
    if (parent.cut === "columns") used = Math.max(...beside.map((j) => parts[j]!.used));
    else if (beside.at(-1) === up[n - 1]) used = child.row - parent.row + now;
    else {
      // What was free under it is taken first. Shorter, all under it goes up.
      const by = now > child.height ? now - child.height : now < was ? now - was : 0;
      child.height += by;
      for (const j of beside) {
        if (parts[j]!.row <= child.row || j === up[n - 1]) continue;
        for (const i of parts[j]!.tiles) at[i] = { ...at[i]!, row: at[i]!.row + by };
        parts.forEach((p, m) => { if (upFrom(pad, m).includes(j)) p.row += by; });
      }
      used = parent.used + by;
    }
    was = parent.used;
    now = used;
    parent.used = used;
  }
  // The heights again, from the page down.
  parts[0]!.height = parts[0]!.used;
  parts.forEach((p, n) => {
    if (p.parent === null) return;
    const parent = parts[p.parent]!;
    if (parent.cut === "columns") p.height = parent.height;
    else if (childrenOf(pad, p.parent).at(-1) === n) p.height = parent.row + parent.height - p.row;
  });
  return { ...pad, at, parts };
}

/** The places a move in a part gave, by tile. */
function placesIn(pad: Pad, places: Readonly<Record<string, MovePlace>>): Map<number, MovePlace> {
  const out = new Map<number, MovePlace>();
  pad.tiles.forEach((t, i) => { if (Object.hasOwn(places, t.id)) out.set(i, places[t.id]!); });
  return out;
}

const worked = (r: MoveResult | undefined): r is MoveResult & { how: Exclude<MoveHow, "none" | "full"> } => r !== undefined && r.how !== "none" && r.how !== "full";

// ── rows on one screen ───────────────────────────────────────────────────

/** A part of the page with fewer or more rows: who is where in it. */
interface Laid { places: Map<number, MovePlace>; end: number }

function laidBeside(pad: Pad, k: number, laid: readonly Laid[]): Laid {
  const places = new Map<number, MovePlace>();
  childrenOf(pad, k).forEach((j, n) => { for (const [i, t] of laid[n]!.places) places.set(i, { ...t, col: t.col + pad.parts[j]!.col - pad.parts[k]!.col }); });
  return { places, end: Math.max(0, ...laid.map((l) => l.end)) };
}

function laidUnder(laid: readonly Laid[], gaps: readonly number[] = []): Laid {
  const places = new Map<number, MovePlace>();
  let row = 0;
  laid.forEach((l, n) => {
    for (const [i, t] of l.places) places.set(i, { ...t, row: t.row + row });
    row += l.end + (gaps[n] ?? 0);
  });
  return { places, end: row - (gaps[laid.length - 1] ?? 0) };
}

const asIs = (pad: Pad, k: number): Laid => ({ places: placesIn(pad, Object.fromEntries(pageOf(pad, k).tiles.map((t) => [t.id, placeOf(t)]))), end: pad.parts[k]!.used });
/** The free rows between the parts under each other, none under the last. */
const gapsIn = (pad: Pad, l: readonly number[]): number[] => l.map((j, n) => (n === l.length - 1 ? 0 : pad.parts[j]!.height - pad.parts[j]!.used));

/** A part that gives rows until it is `rows` long, or as near as it gets. Of
 * parts under each other the one gives first that has the most to spare. */
function pressed(pad: Pad, k: number, rows: number, safe: readonly string[], pass: number): Laid {
  const part = pad.parts[k]!;
  if (part.used <= rows) return asIs(pad, k);
  if (part.cut === null) {
    const got = lanePressed(pageOf(pad, k, true), rows, safe, pass);
    return { places: placesIn(pad, got.places), end: got.end };
  }
  const l = childrenOf(pad, k);
  if (part.cut === "columns") return laidBeside(pad, k, l.map((j) => pressed(pad, j, rows, safe, pass)));
  const gaps = gapsIn(pad, l), long = l.map((j) => pad.parts[j]!.used), least = l.map((j) => pressed(pad, j, 0, safe, pass).end);
  for (let over = part.used - rows; over > 0; over--) {
    const free = lastOf(gaps, (g) => g > 0);
    if (free >= 0) { gaps[free]!--; continue; }
    let best = -1;
    long.forEach((h, n) => { if (h > least[n]! && (best < 0 || h - least[n]! > long[best]! - least[best]!)) best = n; });
    if (best < 0) break;
    long[best]!--;
  }
  return laidUnder(l.map((j, n) => pressed(pad, j, long[n]!, safe, pass)), gaps);
}

/** A part that grows until it is `rows` long, or as far as its tiles go. Of
 * parts under each other the one grows first that grew the least. */
function grown(pad: Pad, k: number, rows: number, safe: readonly string[] = []): Laid {
  const part = pad.parts[k]!;
  if (part.cut === null) {
    if (part.tiles.length === 0 || part.used >= rows) return asIs(pad, k);
    const got = laneFilled(pageOf(pad, k, true), rows, safe);
    return { places: placesIn(pad, got.places), end: got.end };
  }
  const l = childrenOf(pad, k);
  if (part.cut === "columns") return laidBeside(pad, k, l.map((j) => grown(pad, j, rows, safe)));
  const was = l.map((j) => pad.parts[j]!.used), long = [...was], most = l.map((j) => grown(pad, j, table.lastRow, safe).end);
  for (let more = rows - part.used; more > 0; more--) {
    let best = -1;
    long.forEach((h, n) => { if (h < most[n]! && (best < 0 || h * was[best]! < long[best]! * was[n]!)) best = n; });
    if (best < 0) break;
    long[best]!++;
  }
  return laidUnder(l.map((j, n) => grown(pad, j, long[n]!, safe)), gapsIn(pad, l));
}

/** The page inside `end` rows: every lane that is too long gives some, the
 * tiles `safe` last. Nothing when they cannot. */
function fitted(pad: Pad, end: number, safe: readonly string[], gentle = false): Pad | undefined {
  if (footOf(pad.at) <= end) return pad;
  const now = cut(pad);
  for (const pass of gentle ? [0] : [1, 2, 3]) {
    const got = pressed(now, 0, end, safe, pass);
    if (got.end <= end) return withPart(now, 0, got.places);
  }
  return undefined;
}

// ── the result ───────────────────────────────────────────────────────────

/** A way a move could go. */
interface Try {
  pad: Pad;
  how: MoveHow;
  /** The tiles that keep their height when others give or take rows. */
  safe: readonly string[];
  extra?: Pick<MoveResult, "with" | "sides" | "sized" | "keep" | "full">;
  /** A place that came free over what is under it. */
  hollow?: MovePlace;
}

const nothing = (page: MovePage, full?: MoveResult["full"]): MoveResult =>
  ({ how: full === undefined ? "none" : "full", places: Object.fromEntries(page.tiles.map((t) => [t.id, placeOf(t)])), changed: [], ...(full === undefined ? {} : { full }) });

/** What was only held open by a tile that is gone closes: the rows of `gap`
 * that a lane has nothing on, with something under them. */
function closedUp(pad: Pad, gap: MovePlace): Pad {
  let now = cut(pad);
  now.parts.forEach((part, k) => {
    if (part.cut !== null || !colsMeet({ ...gap, col: part.col, colSpan: part.width }, gap)) return;
    const lane = new Map(part.tiles.map((i) => [i, { ...now.at[i]!, col: now.at[i]!.col - part.col, row: now.at[i]!.row - now.parts[k]!.row }]));
    let closed = false;
    for (let r = under(gap) - 1 - now.parts[k]!.row; r >= Math.max(0, gap.row - now.parts[k]!.row); r--) {
      const l = [...lane.values()];
      if (l.some((t) => t.row <= r && under(t) > r) || !l.some((t) => t.row > r)) continue;
      for (const [i, t] of lane) if (t.row > r) lane.set(i, { ...t, row: t.row - 1 });
      closed = true;
    }
    if (closed) now = withPart(now, k, lane);
  });
  return now;
}

/** Lanes that were full down to what is under them, or to the end of the one
 * screen, and are not any more grow until they are. From the last one, so a
 * column fills its own hole before the wide tile over it does. */
function refilled(pad: Pad, safe: readonly string[]): Pad {
  const { rows, tiles } = pad.page, before = openPad(pad.page);
  let now = cut(pad);
  for (let k = now.parts.length - 1; k >= 0; k--) {
    const part = now.parts[k]!, first = part.cut === null ? part.tiles.find((i) => i < tiles.length) : undefined;
    if (first === undefined) continue;
    const was = laneOf(before, first), room = roomOf(now, k, rows);
    if (before.parts[was]!.used >= roomOf(before, was, rows) && now.parts[k]!.used < room) now = withPart(now, k, grown(now, k, room, safe).places);
  }
  return now;
}

/** The way of moving as a result, or nothing when it breaks a rule or changes
 * nothing. `ran.out` is set when it was for want of rows. */
function ended(t: Try, ran: { out: boolean }): MoveResult | undefined {
  const { page, tiles } = t.pad;
  let pad = t.hollow === undefined ? t.pad : closedUp(t.pad, t.hollow);
  if (page.one) {
    const limit = Math.max(page.rows, footOf(page.tiles)), fits = fitted(pad, limit, t.safe);
    if (fits === undefined) { ran.out = true; return undefined; }
    pad = refilled(fits, t.safe);
  }
  const was = (i: number): MovePlace | undefined => page.tiles[i];
  const changed = here(pad).filter((i) => !same(pad.at[i]!, was(i)));
  const columns = columnsOf(page), end = Math.max(table.lastRow, footOf(page.tiles));
  if (changed.some((i) => { const p = pad.at[i]!; return p.row < 0 || under(p) > end || ((p.col < 0 || right(p) > columns) && p.col !== was(i)?.col); })) return undefined;
  for (const i of changed) {
    for (const j of here(pad)) if (j !== i && meet(pad.at[i]!, pad.at[j]!) && !(was(i) !== undefined && was(j) !== undefined && meet(was(i)!, was(j)!))) return undefined;
  }
  const places = Object.fromEntries(here(pad).map((i) => [tiles[i]!.id, placeOf(pad.at[i]!)]));
  if (changed.length === 0 && here(pad).length === page.tiles.length) return undefined;
  for (const group of new Set(page.tiles.map((x) => x.group))) {
    const l = group === undefined ? [] : page.tiles.filter((x) => x.group === group && places[x.id] !== undefined);
    if (l.length > 1 && hangsTogether(l) && !hangsTogether(l.map((x) => places[x.id]!))) return undefined;
  }
  return { how: t.how, places, changed: changed.map((i) => tiles[i]!.id), ...t.extra };
}

/** The first way that is possible. */
function firstOf(page: MovePage, ways: readonly (() => Try | undefined)[], ran = { out: false }): MoveResult {
  for (const way of ways) {
    const t = way();
    const r = t && ended(t, ran);
    if (r !== undefined) return r;
  }
  return nothing(page, ran.out ? "screen" : undefined);
}

/** A move in one part of the page. On one screen its own tiles give rows, and
 * when they have none, what is over and under it does. */
function inPart(pad: Pad, k: number, run: (lane: MovePage) => MoveResult | undefined, safe: readonly string[], ran: { out: boolean }): Try | undefined {
  const lane = pageOf(pad, k), got = (r: MoveResult): Try => {
    const { how, places, changed: _changed, ...extra } = r;
    const keep = extra.keep && resultPlaces(withPart(pad, k, placesIn(pad, extra.keep)));
    return { pad: withPart(pad, k, placesIn(pad, places)), how, safe, extra: { ...extra, ...(keep === undefined ? {} : { keep }) } };
  };
  const r = run(lane);
  if (worked(r)) return got(r);
  if (r?.full === "screen") ran.out = true;
  if (r?.full !== "screen" || !pad.page.one) return undefined;
  const loose = run({ ...lane, one: false });
  return worked(loose) ? got(loose) : undefined;
}
const resultPlaces = (pad: Pad): Record<string, MovePlace> => Object.fromEntries(here(pad).map((i) => [pad.tiles[i]!.id, placeOf(pad.at[i]!)]));

/** `inPart` with nothing else to try. The part's own answer when it changes
 * nothing, so a full row says so. */
function onlyInPart(pad: Pad, k: number, run: (lane: MovePage) => MoveResult, safe: readonly string[]): MoveResult {
  const r = firstOf(pad.page, [(): Try | undefined => inPart(pad, k, run, safe, { out: false })]);
  if (worked(r)) return r;
  return nothing(pad.page, run(pageOf(pad, k)).full);
}

// ── dropping ─────────────────────────────────────────────────────────────

/** The lane under a point, and the row in it. On the line between two parts
 * the narrower one, when the tile is no wider: over three columns a tile goes
 * to the top of one of them, and not across them all. */
function laneFor(pad: Pad, x: number, y: number, width: number): { k: number; y: number } {
  const col = clamp(Math.floor(x), 0, columnsOf(pad.page) - 1);
  let k = padLaneAt(pad.parts, col, Math.max(0, Math.floor(y)))!, row = y - pad.parts[k]!.row;
  pad.parts.forEach((p, n) => {
    if (p.cut !== null || col < p.col || col >= p.col + p.width || p.width >= pad.parts[k]!.width || width > p.width) return;
    if (Math.abs(y - p.row) < table.lineReach) { k = n; row = y - p.row; }
    else if (Math.abs(y - p.row - p.height) < table.lineReach) { k = n; row = Math.min(y - p.row, p.used); }
  });
  return { k, y: row };
}

/** The point as the lane has it. A tile held a little under the last one goes
 * right under it, as no lane has room under it for nothing. */
function pointIn(pad: Pad, k: number, at: MovePoint, y: number, held: readonly number[]): MovePoint {
  const part = pad.parts[k]!, end = part.tiles.reduce((most, i) => (held.includes(i) ? most : Math.max(most, under(pad.at[i]!) - part.row)), 0);
  const top = at.top - at.y + y, r = Math.round(top);
  return { x: clamp(at.x - part.col, 0, part.width - 0.001), y, left: at.left - part.col, top: r > end && r <= end + NEAR ? end : top };
}

/** The topmost tile of a lane on a cell of it. */
function tileOn(pad: Pad, k: number, x: number, y: number, but: readonly number[]): number {
  const part = pad.parts[k]!, cell = { col: Math.floor(x) + part.col, row: Math.floor(y) + part.row, colSpan: 1, rowSpan: 1 };
  return part.tiles[lastOf(part.tiles, (i) => !but.includes(i) && meet(pad.at[i]!, cell))] ?? -1;
}

/** Tiles out of their lanes: row mates take the room, rows of their own close.
 * The lanes stay cut as they are, so the one under the finger is still that. */
function without(pad: Pad, ids: readonly number[]): Pad {
  let now = pad;
  pad.parts.forEach((part, k) => {
    const mine = part.cut === null ? part.tiles.filter((i) => ids.includes(i)).map((i) => pad.tiles[i]!.id) : [];
    if (mine.length > 0) now = withPart(now, k, placesIn(now, moveInLane(pageOf(now, k, false), { do: "remove", ids: mine }).places));
  });
  return now;
}

/** The place a tile leaves when its lane has nothing else: what is under it in
 * its columns may go up. `now` is the page after, still cut as before. */
function hollowOf(before: Pad, now: Pad, k: number): MovePlace | undefined {
  const was = before.parts[k]!, part = now.parts[k]!;
  return part.tiles.length > 0 ? undefined : { col: part.col, row: part.row, colSpan: part.width, rowSpan: was.used };
}

function dropTile(page: MovePage, id: string, at: MovePoint, keepSizes: boolean): MoveResult {
  const pad = openPad(page), i = page.tiles.findIndex((t) => t.id === id);
  if (i < 0 || at.x < -1 || at.x > columnsOf(page) + 1) return nothing(page);
  const group = page.tiles[i]!.group, ids = group === undefined ? [i] : page.tiles.flatMap((t, j) => (t.group === group ? [j] : []));
  const t = pad.at[i]!;
  if (ids.length > 1) return dropSeveral(pad, ids, Math.round(at.left) - t.col, Math.round(at.top) - t.row, at.y, at.x, (lane) => moveInLane(lane, { do: "drop", id, ...pointIn(pad, laneOf(pad, i), at, at.y - pad.parts[laneOf(pad, i)]!.row, ids), keepSizes }));
  const from = laneOf(pad, i), { k, y } = laneFor(pad, at.x, at.y, t.colSpan);
  if (k === from) return onlyInPart(pad, k, (lane) => moveInLane(lane, { do: "drop", id, ...pointIn(pad, k, at, y, [i]), keepSizes }), [id]);
  if (t.colSpan > pad.parts[k]!.width) return dropWide(pad, i, k, at);
  return toLane(pad, i, k, pointIn(pad, k, at, y, []), keepSizes);
}

/** What the tile was in its lane, for the one it goes to. */
function comesFrom(pad: Pad, i: number, keepSizes: boolean): ComesFrom {
  const lane = pageOf(pad, laneOf(pad, i)), alone = tileBand(lane, pad.tiles[i]!.id).alone;
  return { alone, whole: alone && pad.at[i]!.colSpan === lane.columns, keepSizes };
}

const heldTile = (pad: Pad, i: number): MoveTile => ({ ...pad.tiles[i]!, ...pad.at[i]! });

/** A tile goes from its lane to `k`. It always lands there when there is room:
 * where nothing else can be it gets a row of its own. */
function toLane(pad: Pad, i: number, k: number, at: MovePoint, keepSizes: boolean): MoveResult {
  const from = laneOf(pad, i), id = pad.tiles[i]!.id, tile = heldTile(pad, i), was = comesFrom(pad, i, keepSizes), ran = { out: false };
  const out = without(pad, [i]), hollow = hollowOf(pad, out, from);
  const come = (run: (lane: MovePage) => MoveResult | undefined) => (): Try | undefined => {
    const t = inPart(out, k, run, [id], ran);
    return t && { ...t, ...(hollow === undefined ? {} : { hollow: { ...hollow, row: t.pad.parts[from]!.row } }) };
  };
  const over = tileOn(pad, k, at.x, at.y, [i]);
  return firstOf(pad.page, [
    come((lane) => tileComes(lane, tile, at, was)),
    ...(over < 0 ? [] : tradeLanes(pad, i, from, over, k, was)),
    come((lane) => tileComesAsLine(lane, tile, at.y, at.left, was)),
  ], ran);
}

/** Two tiles of two lanes trade places. As large as each other, they just do.
 * A tile that is its whole column trades columns, so none is left half empty.
 * A tile that has its rows to itself takes those of the other, with all in
 * them. Else each gets the other's place and size, or only its corner. */
function tradeLanes(pad: Pad, i: number, a: number, z: number, k: number, was: ComesFrom): (() => Try | undefined)[] {
  const s = pad.at[i]!, t = pad.at[z]!, [I, Z] = [pad.tiles[i]!, pad.tiles[z]!], alike = pad.parts[a]!.width === pad.parts[k]!.width;
  if (Z.group !== undefined && pad.tiles.some((x, j) => j !== z && x.group === Z.group && pad.at[j] !== undefined)) return [];
  const extra = { with: Z.id }, safe = [I.id, Z.id];
  if (s.colSpan === t.colSpan && s.rowSpan === t.rowSpan) return [() => ({ pad: swapped(pad, i, z), how: "swap", safe, extra })];
  const up = pad.parts[a]!.parent, column = alike && up !== null && up === pad.parts[k]!.parent && pad.parts[up]!.cut === "columns" && pad.parts[a]!.tiles.length === 1 && 2 * s.rowSpan > pad.parts[k]!.used;
  /** Each stands where the other did. */
  const stand = (keep: boolean): Pad | undefined => {
    let now: Pad | undefined = swapped(pad, i, z);
    for (const [j, lane, had] of [[i, k, s], [z, a, t]] as const) {
      const r: MoveResult | undefined = now && tileStandsIn(pageOf(now, lane, false), pad.tiles[j]!.id, had, keep);
      now = r && now && withPart(now, lane, placesIn(now, r.places));
    }
    return now;
  };
  const bands = (): Try | undefined => {
    const l = tileBand(pageOf(pad, k), Z.id), own = tileBand(pageOf(pad, a), I.id), more = l.end - l.top - (own.end - own.top);
    const moved = (lane: number, top: number, end: number, by: number, others: number, from: number): Map<number, MovePlace> => {
      const out = new Map<number, MovePlace>(), part = pad.parts[lane]!, other = pad.parts[others]!;
      for (const j of part.tiles) { const p = pad.at[j]!, row = p.row - part.row; if (row < top || row >= end) out.set(j, { ...p, col: p.col - part.col, row: row >= end ? row + by : row }); }
      const [low, high] = lane === a ? [l.top, l.end] : [own.top, own.end];
      for (const j of other.tiles) { const p = pad.at[j]!, row = p.row - other.row; if (row >= low && row < high) out.set(j, { ...p, col: p.col - other.col, row: row - from + top }); }
      return out;
    };
    const [mine, theirs] = [moved(a, own.top, own.end, more, k, l.top), moved(k, l.top, l.end, -more, a, own.top)];
    // Its own out first: a tile is in one lane at a time.
    const left = withPart(pad, a, new Map([...mine].filter(([j]) => pad.parts[a]!.tiles.includes(j))));
    return { pad: withPart(withPart(left, k, theirs), a, mine), how: "swap", safe, extra };
  };
  const sizes = (): Try | undefined => {
    const now = stand(false);
    if (now === undefined) return undefined;
    const kept = stand(true), keep = kept && ended({ pad: kept, how: "swap", safe }, { out: false });
    return { pad: now, how: "swap", safe, extra: { ...extra, sized: true, ...(keep === undefined ? {} : { keep: keep.places }) } };
  };
  const corners = (): Try | undefined => { const now = stand(true); return now && { pad: now, how: "swap", safe, extra }; };
  return [
    ...(column && was.whole ? [(): Try => ({ pad: sidesTraded(pad, up, a, k), how: "swap", safe, extra: { ...extra, sides: true } })] : []),
    ...(alike && was.whole && !was.keepSizes ? [bands] : []),
    ...(!was.keepSizes && !isHeld(I) && !isHeld(Z) && (alike || Math.max(s.colSpan, t.colSpan) <= PHONE) ? [sizes] : []),
    ...(alike ? [corners] : []),
  ];
}

/** Two tiles in each other's place, the lanes with them. */
function swapped(pad: Pad, i: number, z: number): Pad {
  const at = [...pad.at];
  [at[i], at[z]] = [pad.at[z], pad.at[i]];
  return { ...pad, at, parts: pad.parts.map((p) => ({ ...p, tiles: p.tiles.includes(i) === p.tiles.includes(z) ? p.tiles : p.tiles.map((j) => (j === i ? z : j === z ? i : j)).sort((x, y) => x - y) })) };
}

/** A tile wider than the lane under it: to free room between two of the page's
 * lines, else the two sides of that part of the page trade, or its rows do. */
function dropWide(pad: Pad, i: number, k: number, at: MovePoint): MoveResult {
  const t = pad.at[i]!, id = pad.tiles[i]!.id, columns = columnsOf(pad.page), from = laneOf(pad, i), ran = { out: false };
  const free = (): Try | undefined => {
    const starts = (t.colSpan === PAD_HALF ? [0, PAD_HALF] : [0, PAD_LANE, 2 * PAD_LANE]).filter((c) => c + t.colSpan <= columns);
    if (starts.length === 0) return undefined;
    const col = starts.reduce((a, z) => (Math.abs(z - at.left) < Math.abs(a - at.left) ? z : a));
    const end = here(pad).reduce((most, j) => (j !== i && colsMeet(pad.at[j]!, { ...t, col }) ? Math.max(most, under(pad.at[j]!)) : most), 0);
    const r = Math.max(0, Math.round(at.top)), low = pad.page.one ? Math.max(pad.page.rows, footOf(pad.at)) - t.rowSpan : footOf(pad.at) + 6;
    const u = { ...t, col, row: Math.min(r > end && r <= end + NEAR ? end : r, Math.max(0, low)) };
    if (here(pad).some((j) => j !== i && meet(pad.at[j]!, u))) return undefined;
    const now = pad.at.map((p, j) => (j === i ? u : p));
    return { pad: cut({ ...pad, at: now }), how: "free", safe: [id], hollow: { ...t, ...(meet(t, u) ? { rowSpan: 0 } : {}) } };
  };
  const over = tileOn(pad, k, at.x - pad.parts[k]!.col, at.y - pad.parts[k]!.row, [i]), extra = over < 0 ? {} : { with: pad.tiles[over]!.id };
  const ups = upFrom(pad, from), common = upFrom(pad, k).find((p) => ups.includes(p))!, part = pad.parts[common]!;
  const other = (): Try | undefined => {
    if (part.cut === "columns") {
      const sides = childrenOf(pad, common), mine = sides.find((j) => ups.includes(j))!, its = sides.find((j) => upFrom(pad, k).includes(j))!;
      return { pad: sidesTraded(pad, common, mine, its), how: "swap", safe: [id], extra: { ...extra, sides: true } };
    }
    // Its own rows against the others': never beside, so the finger counts as in the middle.
    const x = over < 0 ? at.x : pad.at[over]!.col + pad.at[over]!.colSpan / 2;
    return inPart(pad, common, (lane) => moveInLane(lane, { do: "drop", id, x: x - part.col, y: at.y - part.row, left: at.left - part.col, top: at.top - part.row }), [id], ran);
  };
  return firstOf(pad.page, [free, other], ran);
}

/** Two sides of a part change places, each with all that is in it. */
function sidesTraded(pad: Pad, k: number, a: number, z: number): Pad {
  const at = [...pad.at];
  let col = pad.parts[k]!.col;
  for (const j of childrenOf(pad, k).map((n) => (n === a ? z : n === z ? a : n))) {
    const by = col - pad.parts[j]!.col;
    for (const i of pad.parts[j]!.tiles) at[i] = { ...at[i]!, col: at[i]!.col + by };
    col += pad.parts[j]!.width;
  }
  return cut({ ...pad, at });
}

/** Several tiles, or a group, by whole cells. In their own lane they move as on
 * an iPhone page, and to another they go as they are to each other. Tiles of
 * more than one lane move in the part of the page that holds them all. */
function dropSeveral(pad: Pad, ids: readonly number[], cols: number, rows: number, y: number, x: number | undefined, inLane?: (lane: MovePage) => MoveResult): MoveResult {
  const box = boxOf(ids.map((i) => pad.at[i]!)), names = ids.map((i) => pad.tiles[i]!.id), ran = { out: false };
  const middle = x ?? clamp(box.col + cols + box.colSpan / 2, 0, columnsOf(pad.page) - 0.001);
  const target = laneFor(pad, middle, y, box.colSpan), homes = [...new Set(ids.map((i) => laneOf(pad, i)))];
  if (homes.length === 1 && homes[0] === target.k) {
    const part = pad.parts[target.k]!;
    return onlyInPart(pad, target.k, inLane === undefined ? (lane) => moveInLane(lane, { do: "dropMany", ids: names, cols, rows, y: y - part.row }) : inLane, names);
  }
  if (homes.length === 1 && box.colSpan <= pad.parts[target.k]!.width) {
    const out = without(pad, ids), part = pad.parts[target.k]!, hollow = hollowOf(pad, out, homes[0]!), tiles = ids.map((i) => heldTile(pad, i));
    return firstOf(pad.page, [() => {
      const t = inPart(out, target.k, (lane) => tilesCome(lane, tiles, box.col + cols - part.col, box.row + rows - part.row, target.y), names, ran);
      return t && { ...t, ...(hollow === undefined ? {} : { hollow: { ...hollow, row: t.pad.parts[homes[0]!]!.row } }) };
    }], ran);
  }
  const all = upFrom(pad, target.k).find((k) => ids.every((i) => pad.parts[k]!.tiles.includes(i)))!, part = pad.parts[all]!;
  return onlyInPart(pad, all, (lane) => moveInLane(lane, { do: "dropMany", ids: names, cols: PAD_LANE * Math.round(cols / PAD_LANE), rows, y: y - part.row }), names);
}

// ── edges and sizes ──────────────────────────────────────────────────────

/** Whether a tile lies over a line at 12 or 24, so more than one lane wide. */
const crosses = (t: MovePlace): boolean => [PAD_LANE, 2 * PAD_LANE].some((c) => t.col < c && right(t) > c);

/** Where the edge of a tile that is pulled over a line comes to rest: at the
 * lines at 12 and 24 and the page's edge, at the middle when the other half is
 * free. `out` picks the next one that way, for plus and minus. */
function restOf(pad: Pad, i: number, toLeft: boolean, want: number, own: number, next: boolean): number {
  const t = pad.at[i]!, columns = columnsOf(pad.page), edge = toLeft ? t.col : right(t);
  const half = { ...t, col: toLeft ? 0 : PAD_HALF, colSpan: PAD_HALF };
  const isHalf = (toLeft ? right(t) === columns : t.col === 0) && !here(pad).some((j) => j !== i && rowsMeet(pad.at[j]!, t) && (meet(pad.at[j]!, half) || (toLeft ? right(pad.at[j]!) <= t.col && right(pad.at[j]!) > PAD_HALF : pad.at[j]!.col >= right(t) && pad.at[j]!.col < PAD_HALF)));
  const wide = pad.parts[laneOf(pad, i)]!.width === PAD_HALF;
  const stops = [...new Set([own, toLeft ? 0 : columns, ...(wide ? [] : [PAD_LANE, 2 * PAD_LANE]), ...(isHalf || wide ? [PAD_HALF] : [])])].filter((c) => (toLeft ? c < right(t) : c > t.col)).sort((a, z) => a - z);
  if (next) return (want > edge ? stops.find((c) => c > edge) : stops[lastOf(stops, (c) => c < edge)]) ?? edge;
  return stops.reduce((a, z) => (Math.abs(z - want) < Math.abs(a - want) ? z : a));
}

/** A tile gets another width over a line of the page. What is in its way in the
 * other lanes goes down, one that ends just under its top gets shorter first.
 * What it leaves closes. */
function spanned(pad: Pad, i: number, col: number, colSpan: number, own: boolean): { pad: Pad; hollow?: MovePlace } | undefined {
  const t = pad.at[i]!, tile = pad.tiles[i]!, at = [...pad.at];
  const rowSpan = tile.kind === "designer" ? Math.max(1, Math.round((t.rowSpan * colSpan) / t.colSpan)) : t.rowSpan;
  const u = { col, row: t.row, colSpan, rowSpan };
  if (colSpan < t.colSpan && colSpan < tileLeast(pageOf(pad, laneOf(pad, i)), tile.id).cols && tile.kind !== "designer") return undefined;
  at[i] = u;
  if (colSpan < t.colSpan) return { pad: cut({ ...pad, at }), hollow: col === t.col ? { ...t, col: right(u), colSpan: right(t) - right(u) } : { ...t, colSpan: col - t.col } };
  for (const j of here(pad)) {
    const o = at[j]!;
    if (own || j === i || !meet(o, u) || meet(o, t) || o.row >= u.row || pad.tiles[j]!.group !== undefined) continue;
    if (u.row - o.row >= tileLeast(pageOf(pad, laneOf(pad, j)), pad.tiles[j]!.id).rows) at[j] = { ...o, rowSpan: u.row - o.row };
  }
  const page = { ...pad.page, one: false, tiles: pad.tiles.map((x, j) => ({ ...x, ...at[j]! })) };
  const settled = settleLane(page, [tile.id], pad.page.tiles).places;
  return { pad: cut({ ...pad, at: pad.tiles.map((x) => settled[x.id]) }) };
}

function pullTile(page: MovePage, id: string, side: MoveSide, cols: number, rows: number, own: boolean, by = false): MoveResult {
  const pad = openPad(page), i = page.tiles.findIndex((t) => t.id === id), tile = page.tiles[i];
  if (tile === undefined || tile.kind === "divider" || tile.fixed === true) return nothing(page);
  const t = pad.at[i]!, k = laneOf(pad, i), part = pad.parts[k]!, toLeft = side === "left";
  const dc = side === "top" || side === "bottom" ? 0 : cols, dr = side === "left" || side === "right" ? 0 : rows;
  const edge = toLeft ? t.col : right(t), want = clamp(edge + dc, 0, columnsOf(page)), laneEdge = toLeft ? part.col : part.col + part.width;
  const alone = crosses(t) && part.width !== PAD_HALF && tileBand(pageOf(pad, k), id).alone;
  const inside = toLeft ? want >= laneEdge : want <= laneEdge;
  /** The pull in its own lane, which on one screen goes as far as it can. */
  const inLane = (c: number, from: Pad, r: number): Try | undefined => {
    const lane = laneOf(from, i), asked = { do: "pull" as const, id, side, cols: c, rows: r, ...(own ? { onlyThis: true } : {}) };
    const got = moveInLane(pageOf(from, lane), asked), made = worked(got) ? withPart(from, lane, placesIn(from, got.places)) : from;
    let best: Try | undefined = worked(got) ? { pad: made, how: "size", safe: [id], ...(got.full === undefined ? {} : { extra: { full: got.full } }) } : undefined;
    if (page.one && got.full === "screen" && r > 0) {
      const tall = made.at[i]!.rowSpan, limit = Math.max(page.rows, footOf(page.tiles));
      // No tile is taller than the screen, however far it is pulled.
      for (let n = Math.min(r, limit - t.rowSpan); t.rowSpan + n > tall; n--) {
        const loose = moveInLane(pageOf(from, lane, false), { ...asked, rows: n });
        const fits = worked(loose) ? fitted(withPart(from, lane, placesIn(from, loose.places)), limit, [id], true) : undefined;
        if (fits !== undefined && fits.at[i]!.rowSpan > tall) { best = { pad: fits, how: "size", safe: [id], ...(n < r ? { extra: { full: "screen" } } : {}) }; break; }
      }
      if (best === undefined) full = true;
    }
    return best;
  };
  let full = false;
  const ways: (() => Try | undefined)[] = [];
  // Over a line, or back over one: the edge rests on the page's lines.
  if (dc !== 0 && (!inside || (alone && (toLeft ? want < 2 * PAD_LANE && right(t) - want > PAD_LANE : right(t) !== want && want - t.col > PAD_LANE)))) {
    const rest = restOf(pad, i, toLeft, want, alone ? edge : laneEdge, by);
    const over = toLeft ? rest < laneEdge : rest > laneEdge;
    if (over || (alone && rest !== edge)) {
      ways.push(() => {
        const wide = spanned(pad, i, toLeft ? rest : t.col, toLeft ? right(t) - rest : rest - t.col, own);
        if (wide === undefined) return undefined;
        const fits = page.one ? fitted(wide.pad, Math.max(page.rows, footOf(page.tiles)), [id], true) : wide.pad;
        if (fits === undefined) { full = true; return undefined; }
        const tall = dr === 0 ? undefined : inLane(0, fits, dr);
        return { pad: fits, how: "size", safe: [id], ...tall, ...(wide.hollow === undefined ? {} : { hollow: wide.hollow }) };
      });
    }
    ways.push(() => inLane(alone ? 0 : laneEdge - edge, pad, dr));
  } else ways.push(() => inLane(dc, pad, dr));
  const r = firstOf(page, ways);
  if (worked(r)) return full && r.full === undefined ? { ...r, full: "screen" } : r;
  return nothing(page, full ? "screen" : undefined);
}

function sizeTiles(page: MovePage, ids: readonly string[], to: { cols?: number; rows?: number; by?: boolean }): MoveResult {
  const pad = openPad(page), picked = page.tiles.flatMap((t, i) => (ids.includes(t.id) ? [i] : [])), by = to.by === true;
  if (picked.length === 0) return nothing(page);
  if (picked.length > 1) {
    // Lane by lane, all of them or none.
    const names = picked.map((i) => page.tiles[i]!.id);
    let now = pad;
    for (const k of new Set(picked.map((i) => laneOf(pad, i)))) {
      const mine = now.parts[k]!.tiles.filter((i) => picked.includes(i)).map((i) => page.tiles[i]!.id), run = (lane: MovePage) => moveInLane(lane, { do: "size", ids: mine, ...to });
      const got = inPart(now, k, run, names, { out: false });
      if (got !== undefined) now = got.pad;
      else { const { full } = run(pageOf(now, k)); if (full !== undefined) return nothing(page, full); }
    }
    return firstOf(page, [() => ({ pad: now, how: "size", safe: names })], { out: page.one });
  }
  const t = page.tiles[picked[0]!]!;
  let r: MoveResult | undefined;
  if (to.cols !== undefined) {
    const part = pad.parts[laneOf(pad, picked[0]!)]!, more = by ? to.cols : to.cols - t.colSpan;
    // It grows to the right, but at the end of its lane to the left.
    const atEnd = right(t) === part.col + part.width && t.col > part.col, over = more > 0 && t.colSpan + more > part.width;
    const toLeft = over ? right(t) === columnsOf(page) : atEnd;
    r = pullTile(page, t.id, toLeft ? "left" : "right", toLeft ? -more : more, 0, false, by);
  }
  if (to.rows === undefined) return r ?? nothing(page);
  const next = r !== undefined && worked(r) ? pageWith(page, r) : page, now = next.tiles[picked[0]!]!;
  const tall = pullTile(next, t.id, "bottom", 0, by ? to.rows : to.rows - now.rowSpan, false);
  if (!worked(tall)) return r !== undefined && worked(r) ? { ...r, ...(tall.full === undefined ? {} : { full: tall.full }) } : tall;
  return { ...tall, changed: page.tiles.filter((x) => !same(tall.places[x.id]!, x)).map((x) => x.id) };
}

const pageWith = (page: MovePage, r: MoveResult): MovePage => ({ ...page, tiles: page.tiles.flatMap((t) => (Object.hasOwn(r.places, t.id) ? [{ ...t, ...r.places[t.id]! }] : [])) });

// ── arrows ───────────────────────────────────────────────────────────────

/** One step. At the edge of its lane the tile goes into the next one: it trades
 * with one of its size there, takes free room, or gets a row of its own. */
function stepTiles(page: MovePage, ids: readonly string[], to: MoveDirection): MoveResult {
  const pad = openPad(page), groups = new Set(page.tiles.flatMap((t) => (ids.includes(t.id) && t.group !== undefined ? [t.group] : [])));
  const picked = page.tiles.flatMap((t, i) => (ids.includes(t.id) || (t.group !== undefined && groups.has(t.group)) ? [i] : []));
  if (picked.length === 0) return nothing(page);
  const homes = [...new Set(picked.map((i) => laneOf(pad, i)))], names = picked.map((i) => page.tiles[i]!.id), across = to === "left" || to === "right", back = to === "left" || to === "up";
  const step = (lane: MovePage): MoveResult => moveInLane(lane, { do: "step", ids: names, to });
  if (homes.length > 1) {
    const all = upFrom(pad, homes[0]!).find((k) => picked.every((i) => pad.parts[k]!.tiles.includes(i)))!, box = boxOf(picked.map((i) => pad.at[i]!));
    if (!across) return onlyInPart(pad, all, step, names);
    return dropSeveral(pad, picked, back ? -PAD_LANE : PAD_LANE, 0, box.row, undefined);
  }
  const k = homes[0]!, part = pad.parts[k]!, own = onlyInPart(pad, k, step, names);
  if (worked(own) || own.how === "full") return own;
  const box = boxOf(picked.map((i) => pad.at[i]!));
  if (across) {
    const col = back ? part.col - 1 : part.col + part.width;
    if (col < 0 || col >= columnsOf(page)) return own;
    const next = padLaneAt(pad.parts, col, box.row)!, lane = pad.parts[next]!, left = back ? lane.col + lane.width - box.colSpan : lane.col;
    if (picked.length > 1) return dropSeveral(pad, picked, left - box.col, 0, box.row, undefined);
    const i = picked[0]!;
    if (box.colSpan > lane.width) return dropWide(pad, i, next, { x: col + 0.5, y: box.row + 0.5, left, top: box.row });
    const twin = lane.tiles.filter((j) => rowsMeet(pad.at[j]!, box) && pad.at[j]!.colSpan === box.colSpan && pad.at[j]!.rowSpan === box.rowSpan).sort((a, z) => Math.abs(pad.at[a]!.row - box.row) - Math.abs(pad.at[z]!.row - box.row) || a - z)[0];
    if (twin !== undefined) return firstOf(page, tradeLanes(pad, i, k, twin, next, comesFrom(pad, i, false)));
    const row = Math.min(box.row - lane.row, lane.used);
    return toLane(pad, i, next, { x: -1, y: row, left: left - lane.col, top: row }, false);
  }
  // Over or under its lane: past the other rows of the part when it is as wide
  // as that, else into the lane there.
  for (const at of upFrom(pad, k)) {
    const up = pad.parts[at]!.parent;
    if (up === null) return own;
    if (pad.parts[up]!.cut !== "rows") continue;
    const beside = childrenOf(pad, up), next = beside[beside.indexOf(at) + (back ? -1 : 1)];
    if (next === undefined) continue;
    if (box.colSpan === pad.parts[up]!.width) return onlyInPart(pad, up, step, names);
    const target = padLaneAt(pad.parts, box.col, back ? pad.parts[next]!.row + Math.max(0, pad.parts[next]!.height - 1) : pad.parts[next]!.row)!, lane = pad.parts[target]!, y = back ? lane.used : 0;
    // A row of a wider lane would be a line across the page: that takes a hand.
    if (lane.width > part.width || box.colSpan > lane.width) return own;
    if (picked.length > 1) return dropSeveral(pad, picked, 0, 0, lane.row + y, undefined);
    return toLane(pad, picked[0]!, target, { x: -1, y, left: box.col - lane.col, top: back ? y - box.rowSpan : y }, false);
  }
  return own;
}

// ── a new tile ───────────────────────────────────────────────────────────

/** The lanes a tile without a place can go to, the best first: one with nothing
 * in it and room for the tile, one with room under its last tile, one at the
 * foot of the page, as under that nobody has to go down. Of those the one with
 * the most rows free, and then the narrowest. */
function byRoom(pad: Pad, rows: number): number[] {
  const end = pad.page.one ? pad.page.rows : footOf(pad.at), all = pad.parts[0]!.height;
  return pad.parts.flatMap((p, k) => {
    if (p.cut !== null) return [];
    const low = p.row + p.height === all, free = low ? roomOf(pad, k, end) - p.used : p.height - p.used;
    return [{ k, free, open: p.tiles.length === 0 && (free >= rows || p.height === all), low, width: p.width }];
  }).sort((a, z) => Number(z.open) - Number(a.open) || Number(z.free >= rows) - Number(a.free >= rows) || Number(z.low) - Number(a.low) || z.free - a.free || a.width - z.width || a.k - z.k).map((l) => l.k);
}

function addTile(page: MovePage, tile: MoveNewTile, at?: { x: number; y: number } | MovePlace | "end"): MoveResult {
  if (page.tiles.some((t) => t.id === tile.id)) return nothing(page);
  const { colSpan: _w, rowSpan: _h, mates, keepsWidth: _k, near, ...traits } = tile, size = moveNewSize(tile, page.device, columnsOf(page));
  const pad = openPad(page, [{ ...traits, col: 0, row: 0, ...size }]), i = page.tiles.length, ran = { out: false }, id = tile.id;
  const add = (k: number, where?: { x: number; y: number } | MovePlace | "end") => (): Try | undefined => inPart(pad, k, (lane) => moveInLane(lane, { do: "add", tile, ...(where === undefined ? {} : { at: where }) }), [id], ran);
  if (at !== undefined && at !== "end" && "x" in at) {
    if (at.x < -1 || at.x > columnsOf(page) + 1 || at.y < -1 || at.y > Math.max(page.rows, footOf(pad.at)) + 2) return nothing(page);
    const { k, y } = laneFor(pad, at.x, at.y, Math.min(size.colSpan, PAD_LANE)), part = pad.parts[k]!;
    return firstOf(page, [add(k, { x: clamp(at.x - part.col, 0, part.width - 0.001), y: Math.min(y, part.used + 0.5) })], ran);
  }
  const wide = size.colSpan > PAD_LANE && tile.kind !== "divider";
  if (at !== undefined && at !== "end") {
    const k = padLaneAt(pad.parts, clamp(at.col, 0, columnsOf(page) - 1), at.row)!, part = pad.parts[k]!;
    const gap = { ...at, col: at.col - part.col, row: Math.min(at.row - part.row, Math.max(part.used, 0)), colSpan: Math.min(at.colSpan, part.col + part.width - at.col) };
    return firstOf(page, [add(k, gap), ...byRoom(pad, size.rowSpan).filter((j) => j !== k).map((j) => add(j))], ran);
  }
  const lanes = byRoom(pad, size.rowSpan), picked = page.tiles.findIndex((t) => t.id === near);
  const ways: (() => Try | undefined)[] = [];
  // A tile wider than one column: where the page has room across, else a row of
  // its own in the part that is wide enough.
  if (wide) ways.push(() => widePlace(pad, i, size));
  if (picked >= 0) ways.push(add(laneOf(pad, picked), at));
  // One that came with others stands with them while it needs no more rows.
  const mate = picked >= 0 ? -1 : lastOf(page.tiles, (t) => mates?.includes(t.id) === true);
  if (mate >= 0 && at === undefined) {
    const k = laneOf(pad, mate);
    ways.push(() => { const t = add(k)(); return t !== undefined && t.pad.parts[k]!.used === pad.parts[k]!.used ? t : undefined; });
  }
  return firstOf(page, [...ways, ...lanes.map((k) => add(k, at))], ran);
}

/** A tile more than one column wide, at one of the page's lines: in the first
 * free room, else under everything. */
function widePlace(pad: Pad, i: number, size: { colSpan: number; rowSpan: number }): Try | undefined {
  const columns = columnsOf(pad.page), foot = footOf(pad.at), end = pad.page.one ? pad.page.rows : foot, id = pad.tiles[i]!.id;
  const starts = (size.colSpan === PAD_HALF ? [0, PAD_HALF] : [0, PAD_LANE]).filter((c) => c + size.colSpan <= columns);
  const put = (col: number, row: number, how: MoveHow): Try => ({ pad: cut({ ...pad, at: pad.at.map((t, j) => (j === i ? { col, row, ...size } : t)) }), how, safe: [id] });
  for (let row = 0; row + size.rowSpan <= end; row++) {
    for (const col of starts) if (!here(pad).some((j) => meet(pad.at[j]!, { col, row, ...size }))) return put(col, row, "free");
  }
  return put(0, foot, "line");
}

// ── tiles off, and the whole page ────────────────────────────────────────

function removeTiles(page: MovePage, ids: readonly string[]): MoveResult {
  const pad = openPad(page), gone = page.tiles.flatMap((t, i) => (ids.includes(t.id) ? [i] : []));
  if (gone.length === 0) return nothing(page);
  const homes = new Set(gone.map((i) => laneOf(pad, i)));
  let now = pad;
  for (const k of homes) {
    const mine = now.parts[k]!.tiles.filter((i) => gone.includes(i)).map((i) => page.tiles[i]!.id);
    now = withPart(now, k, placesIn(now, moveInLane(pageOf(now, k), { do: "remove", ids: mine }).places));
  }
  const hollows = [...homes].flatMap((k) => hollowOf(pad, now, k) ?? []);
  for (const h of hollows.sort((a, z) => z.row - a.row)) now = closedUp(now, h);
  const r = firstOf(page, [() => ({ pad: now, how: "page", safe: [] })]);
  if (worked(r)) return r;
  // Taking a tile away is never refused: at worst nothing closes up.
  return { ...nothing(page), how: "page", places: Object.fromEntries(page.tiles.filter((t) => !ids.includes(t.id)).map((t) => [t.id, placeOf(t)])) };
}

/** `closeGap` for any page. Under a lane that ends before the others its tiles
 * grow into the place. */
export function closeGap(page: MovePage, at: MovePlace): MoveResult {
  return isWide(page) ? longEnough(page, (p) => closeIn(p, at), isFull) : closeLaneGap(page, at);
}

function closeIn(page: MovePage, at: MovePlace): MoveResult {
  const pad = openPad(page);
  if (at.col < 0 || right(at) > columnsOf(page) || here(pad).some((i) => meet(pad.at[i]!, at))) return nothing(page);
  const k = padLaneAt(pad.parts, at.col, Math.max(0, at.row))!, part = pad.parts[k]!;
  if (part.tiles.length === 0) return nothing(page);
  if (at.row - part.row >= part.used) {
    const rows = page.one ? roomOf(pad, k, page.rows) : part.height;
    return firstOf(page, [() => ({ pad: withPart(pad, k, grown(pad, k, rows).places), how: "page", safe: [] })]);
  }
  return onlyInPart(pad, k, (lane) => closeLaneGap(lane, { ...at, col: at.col - part.col, row: at.row - part.row }), []);
}

/** The places of an iPad page once the rows of `gone`, tiles that are off it,
 * closed in every lane that has nothing on them. The panel's own: only there
 * does one tile take the place of several. */
export function closeLeft(page: MovePage, gone: readonly MovePlace[]): Record<string, MovePlace> {
  return resultPlaces([...gone].sort((a, z) => z.row - a.row).reduce(closedUp, openPad(page)));
}

/** Each lane tidied by itself, and no free rows between parts under each other. */
function tidied(pad: Pad, k: number, rows: number | undefined): Laid | undefined {
  const part = pad.parts[k]!;
  if (part.cut === null) {
    if (part.tiles.length === 0) return { places: new Map(), end: 0 };
    const r = tidyLane({ ...pageOf(pad, k, rows !== undefined), ...(rows === undefined ? {} : { rows }) }, true);
    const places = placesIn(pad, r.places);
    return r.how === "full" ? undefined : { places, end: Math.max(0, ...[...places.values()].map(under)) };
  }
  const l = childrenOf(pad, k).map((j) => tidied(pad, j, part.cut === "columns" ? rows : undefined));
  if (l.some((x) => x === undefined)) return undefined;
  if (part.cut === "columns") return laidBeside(pad, k, l as Laid[]);
  const all = laidUnder(l as Laid[]);
  if (rows === undefined || all.end === rows) return all;
  // As long as the screen: the parts under each other give or take rows.
  const now = cut(withPart(pad, k, all.places)), at = now.parts.findIndex((p) => p.col === part.col && p.width === part.width && p.row === part.row && p.tiles.length === part.tiles.length);
  if (at < 0) return all.end > rows ? undefined : all;
  if (all.end < rows) return grown(now, at, rows);
  for (const pass of [1, 2, 3]) { const got = pressed(now, at, rows, [], pass); if (got.end <= rows) return got; }
  return undefined;
}

function tidyPage(page: MovePage): MoveResult {
  const pad = openPad(page), laid = tidied(pad, 0, page.one ? page.rows : undefined);
  if (laid === undefined) return nothing(page, "screen");
  return firstOf({ ...page, one: false }, [() => ({ pad: { ...withPart(pad, 0, laid.places), page: { ...page, one: false } }, how: "page", safe: [] })]);
}

/** "One screen" switched on: every lane that is too long gives rows. */
function fitPage(page: MovePage): MoveResult {
  if (!moveNeedsRows(page)) return nothing(page);
  const pad = fitted(openPad(page), page.rows, []);
  return pad === undefined ? nothing(page, "screen") : firstOf({ ...page, one: false }, [() => ({ pad: { ...pad, page: { ...page, one: false } }, how: "page", safe: [] })]);
}

/** Every lane grows until it ends at the end of the screen. */
function fillPage(page: MovePage): MoveResult {
  const pad = openPad(page);
  return firstOf({ ...page, one: false }, [() => ({ pad: { ...withPart(pad, 0, grown(pad, 0, page.rows).places), page: { ...page, one: false } }, how: "page", safe: [] })]);
}

/** `settlePage` for any page: `first` stay, what lies on them goes down. */
export function settlePage(page: MovePage, first: readonly string[], was: readonly MoveTile[] = []): MoveResult {
  return isWide(page) ? longEnough(page, (p) => settleIn(p, first, was), isFull) : settleLane(page, first, was);
}

function settleIn(page: MovePage, first: readonly string[], was: readonly MoveTile[]): MoveResult {
  const r = settleLane({ ...page, one: false }, first, was);
  if (!page.one || !worked(r)) return r;
  const pad = openPad(pageWith(page, r)), limit = Math.max(page.rows, footOf(page.tiles)), fits = fitted(pad, limit, first);
  if (fits === undefined) return { ...r, full: "screen" };
  const places = resultPlaces(fits);
  return { ...r, places, changed: page.tiles.filter((t) => !same(places[t.id]!, t)).map((t) => t.id) };
}

// ── what callers ask ─────────────────────────────────────────────────────

/** `movePage` for any page. */
export function movePage(page: MovePage, move: PageMove): MoveResult {
  // Only these two are about the screen itself.
  return isWide(page) ? longEnough(page, (p) => moveIn(p, move), isFull, move.do !== "fit" && move.do !== "fill") : moveInLane(page, move);
}

function moveIn(page: MovePage, move: PageMove): MoveResult {
  switch (move.do) {
    case "drop": return dropTile(page, move.id, move, move.keepSizes === true);
    case "dropMany": {
      const groups = new Set(page.tiles.flatMap((t) => (move.ids.includes(t.id) && t.group !== undefined ? [t.group] : [])));
      const ids = page.tiles.flatMap((t, i) => (move.ids.includes(t.id) || (t.group !== undefined && groups.has(t.group)) ? [i] : []));
      return ids.length === 0 ? nothing(page) : dropSeveral(openPad(page), ids, Math.round(move.cols), Math.round(move.rows), move.y, undefined);
    }
    case "pull": return pullTile(page, move.id, move.side, Math.round(move.cols ?? 0), Math.round(move.rows ?? 0), move.onlyThis === true);
    case "size": return sizeTiles(page, move.ids, move);
    case "step": return stepTiles(page, move.ids, move.to);
    case "add": return addTile(page, move.tile, move.at);
    case "remove": return removeTiles(page, move.ids);
    case "close": return closeGap(page, move.at);
    case "tidy": return tidyPage(page);
    case "fit": return fitPage(page);
    case "fill": return fillPage(page);
    // Only a watch packs.
    case "pack": return nothing(page);
    case "settle": return settlePage(page, move.first, move.was);
  }
}

/** `makeItScroll` for any page. */
export function makeItScroll(page: MovePage, move: PageMove): MoveResult {
  return movePage({ ...page, one: false }, move);
}

/** The empty places of every lane, down to where the lane under or the page
 * ends: `asked` says which. From the top, and from the left. */
function placesFree(page: MovePage, asked: (lane: MovePage) => MovePlace[]): MovePlace[] {
  const pad = openPad(page), end = page.one ? Math.max(lengthsOf(page)[0]!, 0) : footOf(pad.at);
  return pad.parts.flatMap((part, k) => {
    if (part.cut !== null) return [];
    const rows = part.row + part.height >= pad.parts[0]!.height ? end - part.row : part.height;
    return asked({ ...pageOf(pad, k, true), rows }).map((t) => ({ ...t, col: t.col + part.col, row: t.row + part.row }));
  }).sort((a, z) => a.row - z.row || a.col - z.col);
}

/** `pageGaps` for any page: room under a lane that ends before the others is an
 * empty place too. */
export function pageGaps(page: MovePage): MovePlace[] {
  return isWide(page) ? placesFree(page, laneGaps) : laneGaps(page);
}

/** Where a page that scrolls has a place for a new tile under its last ones,
 * `rows` tall: one on an iPhone page, and on an iPad page one under every lane
 * that ends so low that it has no empty place there. */
export function pageEnds(page: MovePage, rows: number): MovePlace[] {
  if (!isWide(page)) return [{ col: 0, row: footOf(page.tiles), colSpan: PHONE, rowSpan: rows }];
  const { parts } = openPad(page);
  return parts.flatMap((p) => (p.cut !== null || p.row + p.height < parts[0]!.height || p.height - p.used > 1 ? [] : [{ col: p.col, row: p.row + p.used, colSpan: p.width, rowSpan: rows }]));
}

/** `pageBlanks` for any page. */
export function pageBlanks(page: MovePage): MovePlace[] {
  return isWide(page) ? placesFree(page, laneBlanks) : laneBlanks(page);
}

/** Tiles of another page come to this one, side by side as they were there and
 * with the rows none of them was on closed: a block for each lane they stood
 * in, under the lane that ends first. A block wider than one column goes under
 * everything. A page of 12 columns gets those of an iPad page in 12. On one
 * screen the others give rows, those that come only when that is not enough, and
 * when nothing is, the page `scrolls` and nobody gave any. */
export function joinPage(page: MovePage, come: readonly MoveTile[]): { places: Record<string, MovePlace>; scrolls: boolean } {
  return isWide(page) ? longEnough(page, (p) => joinIn(p, come), (r) => r.scrolls) : joinIn(page, come);
}

function joinIn(page: MovePage, come: readonly MoveTile[]): { places: Record<string, MovePlace>; scrolls: boolean } {
  let tiles = come.map((t) => ({ ...t }));
  const left = Math.min(...tiles.map((t) => t.col));
  if (!isWide(page) && tiles.some((t) => right(t) - left > PHONE)) {
    const turned = padTurn(tiles.map((t) => ({ ...t, isHeader: t.kind === "divider" })), PAD_LANE);
    tiles = tiles.map((t, n) => ({ ...t, ...turned[n]! }));
  }
  let pad = openPad(page, tiles);
  const parts = isWide(page) ? padParts(tiles, PAD_COLUMNS).filter((p) => p.cut === null && p.tiles.length > 0) : [{ tiles: tiles.map((_, n) => n) }];
  for (const part of parts) {
    const own = part.tiles.map((n) => padClamped(tiles[n]!, PAD_COLUMNS)), box = boxOf(own);
    const used = [...new Set(own.flatMap((t) => Array.from({ length: t.rowSpan }, (_, r) => t.row + r)))].sort((a, z) => a - z);
    const lanes = byRoom(pad, used.length).filter((k) => pad.parts[k]!.width >= box.colSpan), k = isWide(page) && box.colSpan <= PAD_LANE ? lanes[0] : undefined;
    const col = k === undefined ? 0 : pad.parts[k]!.col, row = k === undefined ? footOf(pad.at) : pad.parts[k]!.row + pad.parts[k]!.used;
    const at = [...pad.at];
    part.tiles.forEach((n, m) => { at[page.tiles.length + n] = { ...own[m]!, col: own[m]!.col - box.col + col, row: used.indexOf(own[m]!.row) + row }; });
    if (k !== undefined) {
      const lane = pad.parts[k]!, places = new Map([...lane.tiles, ...part.tiles.map((n) => page.tiles.length + n)].map((i) => [i, { ...at[i]!, col: at[i]!.col - lane.col, row: at[i]!.row - lane.row }]));
      pad = cut(withPart(pad, k, places));
    } else pad = cut({ ...pad, at });
  }
  const limit = Math.max(page.rows, footOf(page.tiles));
  if (!page.one || footOf(pad.at) <= limit) return { places: resultPlaces(pad), scrolls: false };
  const fits = fitted(pad, limit, tiles.map((t) => t.id));
  return { places: resultPlaces(fits ?? pad), scrolls: fits === undefined };
}
