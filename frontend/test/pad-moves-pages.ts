// Made up iPad pages and moves on them, the same on every run, and what must
// hold after any of them. For `pad-moves.test.ts`, whose cases the app runs too.

import { pageAfter, type MoveDirection, type MoveNewTile, type MovePage, type MovePlace, type MoveResult, type MoveSide, type MoveTile, type PageMove, moveControlWorks } from "../src/watch-pages/page-moves.js";
import { padParts } from "../src/watch-pages/pad-lanes.js";
import { pageBlanks, pageGaps } from "../src/watch-pages/pad-moves.js";

/** The same numbers on every run. */
export function dice(seed: number) {
  let s = seed >>> 0;
  const next = (): number => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (low: number, high: number): number => low + Math.floor(next() * (high - low + 1));
  return { next, int, pick: <T>(l: readonly T[]): T => l[int(0, l.length - 1)]!, chance: (p: number): boolean => next() < p };
}
export type Dice = ReturnType<typeof dice>;

const face = (kind: string, live: string) => ({ kind, control: "live", live });
const TRAITS: readonly { kind: string; control?: string; live?: string; fixed?: boolean }[] = [
  face("light", "light"), face("light", "roomlights"), face("lock", "lock"), face("cover", "garagedoor"), face("cover", "curtain"), face("room", "room"),
  face("climate", "climate"), face("camera", "camera"), face("weather", "weather"), face("calendar", "calendar"), face("map", "map"), face("todo", "todo"),
  face("media_player", "tv"), face("sensor", "sensor"), face("scenes", "scenes"), face("timer", "timer"), face("energy", "energy"),
  { kind: "light", control: "slider" }, { kind: "switch" }, { kind: "climate", control: "steps" }, { kind: "spacer" }, { kind: "template" },
  { kind: "designer" }, { kind: "switch", fixed: true },
];

export const meets = (a: MovePlace, b: MovePlace): boolean =>
  a.col < b.col + b.colSpan && b.col < a.col + a.colSpan && a.row < b.row + b.rowSpan && b.row < a.row + a.rowSpan;
export const bottom = (l: readonly MovePlace[]): number => Math.max(0, ...l.map((t) => t.row + t.rowSpan));

/** A page as a person makes one: columns, some with a wide tile over them, each
 * with rows, stacks, headers, holes and groups. `messy` adds tiles that lie on
 * each other or past the last column. */
export function anyPadPage(d: Dice, messy = false): MovePage {
  const rows = d.pick([21, 22, 26, 15]), one = d.chance(0.6), tiles: MoveTile[] = [];
  const put = (place: MovePlace, traits = d.pick(TRAITS)): void => {
    if (d.chance(0.05)) return;
    tiles.push({ id: `t${tiles.length}`, ...traits, ...(d.chance(0.04) ? { hidden: true } : {}), ...place });
  };
  const lane = (col: number, width: number, from: number, end: number): void => {
    for (let row = from; row < end;) {
      if (d.chance(0.12)) { put({ col, row, colSpan: width, rowSpan: 1 }, { kind: "divider" }); row += 1; continue; }
      const tall = Math.min(end - row, d.int(2, width > 12 ? 10 : 8));
      const shares = width === 18 ? d.pick([[18], [9, 9], [6, 6, 6], [6, 12]]) : (width > 12 ? d.pick([[12], [12], [6, 6], [4, 8], [3, 6, 3]]) : d.pick([[12], [12], [6, 6], [4, 4, 4], [8, 4], [3, 3, 3, 3], [5, 7]])).map((w) => (w * width) / 12);
      let at = col;
      for (const w of shares) {
        if (tall >= 4 && width <= 12 && d.chance(0.15)) {
          const half = d.int(2, tall - 2);
          put({ col: at, row, colSpan: w, rowSpan: half });
          put({ col: at, row: row + half, colSpan: w, rowSpan: tall - half });
        } else put({ col: at, row, colSpan: w, rowSpan: tall });
        at += w;
      }
      row += tall;
    }
  };
  const long = (): number => (one ? (d.chance(0.7) ? rows : d.int(3, rows)) : d.int(3, rows + 12));
  const part = (col: number, width: number, from: number, end: number, deep: number): void => {
    if (width <= 12 || deep > 2) { lane(col, width, from, end); return; }
    if (d.chance(0.45)) {
      // Something wide over or under columns.
      const tall = Math.min(end - from - 3, d.int(3, 12));
      if (tall >= 3) {
        const top = d.chance(0.7), at = top ? from + tall : end - tall;
        put({ col, row: top ? from : at, colSpan: width, rowSpan: top ? tall : end - at });
        part(col, width, top ? at : from, top ? end : at, deep + 1);
        return;
      }
    }
    const shares = width === 36 ? d.pick([[12, 12, 12], [12, 12, 12], [24, 12], [12, 24], [18, 18]]) : width === 24 ? [12, 12] : [width];
    if (shares.length === 1) { lane(col, width, from, end); return; }
    let at = col;
    for (const w of shares) {
      if (!d.chance(0.06)) part(at, w, from, Math.max(from + 2, Math.min(end, from + long())), deep + 1);
      at += w;
    }
  };
  part(0, 36, 0, one ? rows : rows + d.int(0, 12), 0);
  if (messy) {
    for (let n = d.int(1, 3); n > 0; n--) {
      const place = d.chance(0.6)
        ? { col: d.int(0, 32), row: d.int(0, Math.max(0, bottom(tiles) - 4)), colSpan: d.int(1, 8), rowSpan: d.int(1, 4) }
        : { col: d.int(28, 38), row: d.int(0, bottom(tiles)), colSpan: d.int(6, 16), rowSpan: d.int(1, 5) };
      tiles.splice(d.int(0, tiles.length), 0, { id: `m${n}`, ...d.pick(TRAITS), ...place });
    }
  }
  if (tiles.length === 0) tiles.push({ id: "t0", kind: "switch", col: 0, row: 0, colSpan: 6, rowSpan: 3 });
  for (let n = d.pick([0, 0, 1, 2]); n > 0; n--) {
    const a = d.pick(tiles), next = tiles.filter((t) => t !== a && t.group === undefined && edgesTouch(a, t));
    if (a.group !== undefined || next.length === 0) continue;
    for (const t of [a, ...next.slice(0, d.int(1, 2))]) t.group = `g${n}`;
  }
  // A larger iPad has more rows than the page was made for.
  return { device: "iphone", columns: 36, rows: one && d.chance(0.25) ? rows + d.int(1, 4) : rows, one, tiles };
}

function edgesTouch(a: MovePlace, b: MovePlace): boolean {
  const wide = Math.min(a.col + a.colSpan, b.col + b.colSpan) - Math.max(a.col, b.col), tall = Math.min(a.row + a.rowSpan, b.row + b.rowSpan) - Math.max(a.row, b.row);
  return wide >= 0 && tall >= 0 && wide + tall > 0;
}

function hangsTogether(l: readonly MovePlace[]): boolean {
  const seen = new Set([0]), queue = [0];
  for (const at of queue) l.forEach((t, i) => { if (!seen.has(i) && edgesTouch(l[at]!, t)) { seen.add(i); queue.push(i); } });
  return seen.size === l.length;
}

const someIds = (d: Dice, page: MovePage): string[] =>
  page.tiles.filter(() => d.chance(0.12)).map((t) => t.id).concat(d.pick(page.tiles).id).filter((id, i, l) => l.indexOf(id) === i);

/** Tiles of another page, an iPhone's or an iPad's. */
export function anyComing(d: Dice): MoveTile[] {
  const from = anyPadPage(d).tiles, col = d.pick([0, 12, 24]), narrow = from.filter((t) => t.col >= col && t.col + t.colSpan <= col + 12);
  const l = d.chance(0.5) && narrow.length > 0 ? narrow.slice(0, d.int(1, 6)) : from.filter(() => d.chance(0.25));
  return (l.length > 0 ? l : from.slice(0, 1)).map(({ group: _group, ...t }, n) => ({ ...t, id: `c${n}` }));
}

export function anyPadMove(d: Dice, page: MovePage): PageMove {
  const t = d.pick(page.tiles), end = bottom(page.tiles);
  switch (d.int(0, 13)) {
    case 0: case 1: case 2: case 3: case 4: {
      const x = d.next() * 37 - 0.5, y = d.next() * (end + 4) - 0.5;
      return { do: "drop", id: t.id, x, y, left: x - d.next() * t.colSpan, top: y - d.next() * t.rowSpan, ...(d.chance(0.25) ? { keepSizes: true } : {}) };
    }
    case 5: return { do: "dropMany", ids: someIds(d, page), cols: d.pick([d.int(-6, 6), -24, -12, 12, 24]), rows: d.int(-9, 9), y: d.next() * (end + 2) };
    case 6: case 7: return { do: "pull", id: t.id, side: d.pick<MoveSide>(["left", "right", "top", "bottom", "corner"]), cols: d.int(-14, 14), rows: d.int(-5, 6), ...(d.chance(0.25) ? { onlyThis: true } : {}) };
    case 8: return { do: "size", ids: d.chance(0.7) ? [t.id] : someIds(d, page), ...(d.chance(0.5) ? d.pick([{ cols: d.int(2, 36) }, { cols: 1, by: true }, { cols: -1, by: true }]) : d.pick([{ rows: d.int(2, 9) }, { rows: 1, by: true }])) };
    case 9: return { do: "step", ids: d.chance(0.8) ? [t.id] : someIds(d, page), to: d.pick<MoveDirection>(["left", "right", "up", "down"]) };
    case 10: {
      const tile: MoveNewTile = { id: "new", ...d.pick([...TRAITS, { kind: "divider" }]), ...(d.chance(0.15) ? { colSpan: d.pick([18, 24, 36, 6]), rowSpan: d.int(3, 8) } : {}) }, gaps = pageGaps(page);
      const at = d.pick([undefined, undefined, "end" as const, { x: d.next() * 36, y: d.next() * (end + 1) }, ...(gaps.length > 0 ? [d.pick(gaps)] : [])]);
      const mates = d.chance(0.4) ? page.tiles.slice(-3).map((x) => x.id) : [];
      return { do: "add", tile: { ...tile, ...(mates.length > 0 ? { mates } : {}), ...(d.chance(0.4) ? { near: t.id } : {}) }, ...(at === undefined ? {} : { at }) };
    }
    case 11: return { do: "remove", ids: d.chance(0.7) ? [t.id] : someIds(d, page) };
    case 12: {
      const empty = [...pageGaps(page), ...pageBlanks(page)];
      return { do: "close", at: empty.length > 0 ? d.pick(empty) : { col: t.col, row: t.row, colSpan: t.colSpan, rowSpan: t.rowSpan } };
    }
    default: return { do: d.pick(["tidy", "fit", "fill", "pack"] as const) };
  }
}

const same = (a: MovePlace, b: MovePlace): boolean => a.col === b.col && a.row === b.row && a.colSpan === b.colSpan && a.rowSpan === b.rowSpan;

/** The tiles that may not move: those in lanes beside the ones the move is
 * about. Lanes over and under each other share rows, so those may. */
function bystanders(page: MovePage, move: PageMove, r: MoveResult): string[] {
  if (page.tiles.some((t) => t.group !== undefined)) return [];
  const parts = padParts(page.tiles, 36), lane = (id: string): number => parts.findIndex((p) => p.cut === null && p.tiles.some((i) => page.tiles[i]!.id === id));
  const under = (p: MovePlace): number => parts.findIndex((q) => q.cut === null && p.col >= q.col && p.col < q.col + q.width && p.row >= q.row && p.row < q.row + q.height);
  const wide = (p: MovePlace | undefined): boolean => p !== undefined && [12, 24].some((c) => p.col < c && p.col + p.colSpan > c);
  const ids = "id" in move ? [move.id] : move.do === "add" ? [move.tile.id] : move.do === "remove" || (move.do === "step" && move.ids.length === 1) ? move.ids : [];
  const now = (id: string): MovePlace | undefined => r.places[id];
  if (ids.length === 0 || r.sides || ids.some((id) => wide(now(id)) || wide(page.tiles.find((t) => t.id === id)))) return [];
  const homes = [...ids, ...(r.with === undefined ? [] : [r.with])].flatMap((id) => [lane(id)]).filter((k) => k >= 0);
  if (move.do === "drop" || move.do === "add" || move.do === "step") {
    // The lane it came to: any at its column, as rows may have moved.
    const p = now(ids[0]!)!;
    parts.forEach((q, k) => { if (q.cut === null && p.col >= q.col && p.col < q.col + q.width) homes.push(k); });
    homes.push(under(p));
  }
  const up = (k: number): number[] => { const out: number[] = []; for (let at: number | null = k; at !== null; at = parts[at]!.parent) out.push(at); return out; };
  /** One screen that was full stays so: these may grow when what is under them went. */
  const full = (k: number): boolean => {
    const p = parts[k]!, end = p.row + p.used;
    return page.one && (end >= Math.min(page.rows, Math.max(21, bottom(page.tiles))) || page.tiles.some((t) => t.row === end && t.col < p.col + p.width && t.col + t.colSpan > p.col));
  };
  return page.tiles.filter((t) => {
    const mine = up(lane(t.id));
    if (full(mine[0]!)) return false;
    return homes.every((h) => h < 0 || (!mine.includes(h) && parts[up(h).find((k) => mine.includes(k))!]!.cut === "columns"));
  }).map((t) => t.id);
}

/** What is wrong with a move's result, in words; nothing when all holds. */
export function padWrongs(page: MovePage, move: PageMove, r: MoveResult): string[] {
  const out: string[] = [], before = new Map(page.tiles.map((t) => [t.id, t])), added = move.do === "add" ? move.tile : undefined, columns = page.columns ?? 12;
  const now = pageAfter(page, r, added).tiles, moved = now.filter((t) => !before.has(t.id) || !same(t, before.get(t.id)!));
  if (r.how === "none" || r.how === "full") {
    if (moved.length > 0 || r.changed.length > 0 || now.length !== page.tiles.length) out.push(`${r.how} changed something`);
    return out;
  }
  if (moved.map((t) => t.id).join() !== r.changed.join()) out.push(`changed says ${r.changed.join()}, not ${moved.map((t) => t.id).join()}`);
  const gone = move.do === "remove" ? move.ids : [];
  if (now.length !== page.tiles.length - gone.length + (added ? 1 : 0)) out.push("a tile is missing");
  if (moved.length === 0 && gone.length === 0) out.push("nothing changed");
  now.forEach((a, i) => {
    for (const b of now.slice(0, i)) {
      if (!meets(a, b)) continue;
      const p = before.get(a.id), q = before.get(b.id);
      if (p === undefined || q === undefined || !meets(p, q)) out.push(`${a.id} lies on ${b.id}`);
    }
  });
  for (const t of moved) {
    const was = before.get(t.id), whole = was !== undefined && was.col + was.colSpan <= columns;
    if (![t.col, t.row, t.colSpan, t.rowSpan].every(Number.isInteger) || t.row < 0 || t.colSpan < 1 || t.rowSpan < 1) out.push(`${t.id} has no real place`);
    if ((t.col < 0 || t.col + t.colSpan > columns) && !(was && was.col === t.col && was.colSpan === t.colSpan)) out.push(`${t.id} is past the columns`);
    if (was === undefined) continue;
    if (t.kind === "divider" && was.rowSpan !== t.rowSpan) out.push(`header ${t.id} changed height`);
    if (t.fixed && whole && (was.colSpan !== t.colSpan || was.rowSpan !== t.rowSpan)) out.push(`fixed ${t.id} changed size`);
    if (t.kind === "designer" && whole && was.colSpan * t.rowSpan !== t.colSpan * was.rowSpan && !(move.do === "pull" || move.do === "size")) out.push(`designer ${t.id} lost its shape`);
    const sizing = move.do === "size" || move.do === "tidy" || (move.do === "pull" && move.id === t.id);
    if (!sizing && whole && moveControlWorks(t.control, was.colSpan, was.rowSpan) && !moveControlWorks(t.control, t.colSpan, t.rowSpan)) out.push(`${t.id} is too small for its ${t.control}`);
  }
  if (page.one && bottom(now) > Math.max(page.rows, bottom(page.tiles))) out.push(`the page is ${bottom(now)} rows long`);
  for (const g of new Set(page.tiles.map((t) => t.group))) {
    if (g === undefined) continue;
    const old = page.tiles.filter((t) => t.group === g && !gone.includes(t.id)), l = now.filter((t) => t.group === g);
    if (old.length > 1 && hangsTogether(old) && !hangsTogether(l)) out.push(`group ${g} came apart`);
  }
  const still = bystanders(page, move, r), pushed = moved.filter((t) => still.includes(t.id) &&
    // On one screen a wide tile over the lanes may give rows, and they follow.
    !(page.one && same(t, { ...before.get(t.id)!, row: t.row }) && moved.some((o) => { const was = before.get(o.id); return was !== undefined && !still.includes(o.id) && was.row < before.get(t.id)!.row && was.col < t.col + t.colSpan && was.col + was.colSpan > t.col; })));
  if (pushed.length > 0) out.push(`${pushed.map((t) => t.id).join()} moved in another lane`);
  return out;
}
