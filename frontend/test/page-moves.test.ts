// The moving rules (page-moves.ts): the shared cases, which the iPhone's
// editor runs too, and rules that hold for any page and any move.

import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { watchTileControlFits } from "../src/watch-pages/tile-control-model.js";
import {
  makeItScroll,
  moveControlWorks,
  movePage,
  moveSizeName,
  pageAfter,
  pageGaps,
  type MoveDirection,
  type MoveNewTile,
  type MovePage,
  type MovePlace,
  type MoveResult,
  type MoveSide,
  type MoveTile,
  type PageMove,
} from "../src/watch-pages/page-moves.js";
import table from "../src/watch-pages/page-moves.json";

// ── any page, any move ───────────────────────────────────────────────────

/** The same pages on every run. */
function dice(seed: number) {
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
type Dice = ReturnType<typeof dice>;

const TRAITS: readonly { kind: string; control?: string; fixed?: boolean }[] = [
  { kind: "light", control: "slider" }, { kind: "light" }, { kind: "switch" }, { kind: "lock" }, { kind: "climate", control: "steps" },
  { kind: "cover", control: "steps" }, { kind: "media_player", control: "player" }, { kind: "spacer" }, { kind: "template" },
  { kind: "designer" }, { kind: "sensor" }, { kind: "switch", fixed: true }, { kind: "music_hub", control: "favorites" }, { kind: "map" },
];

const meets = (a: MovePlace, b: MovePlace): boolean =>
  a.col < b.col + b.colSpan && b.col < a.col + a.colSpan && a.row < b.row + b.rowSpan && b.row < a.row + a.rowSpan;
const bottom = (l: readonly MovePlace[]): number => Math.max(0, ...l.map((t) => t.row + t.rowSpan));

/** A page as a person makes one: rows of tiles, some with a stack in them,
 * headers, holes and groups. `messy` adds what old pages have: tiles that
 * lie on each other and tiles past the 12 columns. */
function anyPage(d: Dice, messy = false): MovePage {
  const device = d.pick(["watch", "iphone"] as const), rows = device === "watch" ? d.pick([12, 13]) : d.pick([21, 22, 23]);
  const one = d.chance(0.5), long = one ? d.pick([rows, rows, d.int(4, rows)]) : d.int(6, rows * 2), tiles: MoveTile[] = [];
  const put = (place: MovePlace, traits = d.pick(TRAITS)): void => {
    if (d.chance(0.06)) return;
    tiles.push({ id: `t${tiles.length}`, ...traits, ...(d.chance(0.05) ? { hidden: true } : {}), ...place });
  };
  for (let row = 0; row < long;) {
    if (d.chance(0.12)) { put({ col: 0, row, colSpan: 12, rowSpan: 1 }, { kind: "divider" }); row += 1; continue; }
    const tall = Math.min(long - row, d.int(2, device === "watch" ? 5 : 7));
    let col = 0;
    for (const width of d.pick([[12], [6, 6], [4, 4, 4], [3, 3, 3, 3], [8, 4], [4, 8], [3, 6, 3], [9, 3], [5, 7], [2, 4, 6]])) {
      if (tall >= 4 && d.chance(0.2)) {
        const half = d.int(2, tall - 2);
        put({ col, row, colSpan: width, rowSpan: half });
        put({ col, row: row + half, colSpan: width, rowSpan: tall - half });
      } else put({ col, row, colSpan: width, rowSpan: tall });
      col += width;
    }
    row += tall;
  }
  if (messy) {
    for (let n = d.int(1, 3); n > 0; n--) {
      const place = d.chance(0.5)
        ? { col: d.int(0, 8), row: d.int(0, Math.max(0, long - 4)), colSpan: d.int(1, 4), rowSpan: d.int(1, 4) }
        : { col: d.int(7, 14), row: d.int(0, long), colSpan: d.int(6, 16), rowSpan: d.int(1, 5) };
      tiles.splice(d.int(0, tiles.length), 0, { id: `m${n}`, ...d.pick(TRAITS), ...place });
    }
  }
  if (tiles.length === 0) tiles.push({ id: "t0", kind: "switch", col: 0, row: 0, colSpan: 6, rowSpan: 3 });
  for (let n = d.pick([0, 0, 1, 2]); n > 0; n--) {
    const a = d.pick(tiles), next = tiles.filter((t) => t !== a && t.group === undefined && edgesTouch(a, t));
    if (a.group !== undefined || next.length === 0) continue;
    for (const t of [a, ...next.slice(0, d.int(1, 2))]) t.group = `g${n}`;
  }
  return { device, rows, one, tiles };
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

function someIds(d: Dice, page: MovePage): string[] {
  return page.tiles.filter(() => d.chance(0.3)).map((t) => t.id).concat(d.pick(page.tiles).id).filter((id, i, l) => l.indexOf(id) === i);
}

function anyMove(d: Dice, page: MovePage): PageMove {
  const t = d.pick(page.tiles), end = bottom(page.tiles);
  switch (d.int(0, 11)) {
    case 0: case 1: case 2: case 3: {
      const x = d.next() * 13 - 0.5, y = d.next() * (end + 4) - 0.5;
      return { do: "drop", id: t.id, x, y, left: x - d.next() * t.colSpan, top: y - d.next() * t.rowSpan, ...(d.chance(0.3) ? { keepSizes: true } : {}) };
    }
    case 4: return { do: "dropMany", ids: someIds(d, page), cols: d.int(-6, 6), rows: d.int(-9, 9), y: d.next() * (end + 2) };
    case 5: case 6: return { do: "pull", id: t.id, side: d.pick<MoveSide>(["left", "right", "top", "bottom", "corner"]), cols: d.int(-6, 6), rows: d.int(-5, 6), ...(d.chance(0.3) ? { onlyThis: true } : {}) };
    case 7: return { do: "size", ids: d.chance(0.5) ? [t.id] : someIds(d, page), ...(d.chance(0.5) ? { cols: d.int(2, 12) } : { rows: d.int(2, 9) }) };
    case 8: return { do: "step", ids: d.chance(0.7) ? [t.id] : someIds(d, page), to: d.pick<MoveDirection>(["left", "right", "up", "down"]) };
    case 9: {
      const tile: MoveNewTile = { id: "new", ...d.pick([...TRAITS, { kind: "divider" }]) }, gaps = pageGaps(page);
      const at = d.pick([undefined, "end" as const, { x: d.next() * 12, y: d.next() * (end + 1) }, ...(gaps.length > 0 ? [d.pick(gaps)] : [])]);
      return { do: "add", tile, ...(at === undefined ? {} : { at }) };
    }
    case 10: return { do: "remove", ids: d.chance(0.6) ? [t.id] : someIds(d, page) };
    default: return { do: d.pick(["tidy", "fit", "fill", "pack"] as const) };
  }
}

const isLocked = (t: MoveTile): boolean => t.fixed === true || t.kind === "divider" || t.kind === "designer" || t.col + t.colSpan > 12;

/** What is wrong with a move's result, in words; nothing when all holds. */
function wrongs(page: MovePage, move: PageMove, r: MoveResult): string[] {
  const out: string[] = [], before = new Map(page.tiles.map((t) => [t.id, t])), added = move.do === "add" ? move.tile : undefined;
  const same = (a: MovePlace, b: MovePlace): boolean => a.col === b.col && a.row === b.row && a.colSpan === b.colSpan && a.rowSpan === b.rowSpan;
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
    const was = before.get(t.id);
    if (![t.col, t.row, t.colSpan, t.rowSpan].every(Number.isInteger) || t.row < 0 || t.colSpan < 1 || t.rowSpan < 1) out.push(`${t.id} has no real place`);
    if ((t.col < 0 || t.col + t.colSpan > 12) && !(was && was.col === t.col && was.colSpan === t.colSpan)) out.push(`${t.id} is past the columns`);
    if (t.kind === "divider" && (t.colSpan !== 12 && was?.colSpan !== t.colSpan || was !== undefined && was.rowSpan !== t.rowSpan)) out.push(`header ${t.id} changed size`);
    if (was === undefined) continue;
    if (t.fixed && was.col + was.colSpan <= 12 && (was.colSpan !== t.colSpan || was.rowSpan !== t.rowSpan)) out.push(`fixed ${t.id} changed size`);
    if (t.kind === "designer" && was.col + was.colSpan <= 12 && was.colSpan * t.rowSpan !== t.colSpan * was.rowSpan) out.push(`designer ${t.id} lost its shape`);
    const sizing = (move.do === "pull" && move.id === t.id) || (move.do === "size" && move.ids.includes(t.id)) || move.do === "size" || move.do === "tidy";
    if (!sizing && was.col + was.colSpan <= 12 && moveControlWorks(t.control, was.colSpan, was.rowSpan) && !moveControlWorks(t.control, t.colSpan, t.rowSpan)) out.push(`${t.id} is too small for its ${t.control}`);
  }
  if (page.one && bottom(now) > Math.max(page.rows, bottom(page.tiles))) out.push(`the page is ${bottom(now)} rows long`);
  // Old tiles that lie on each other go up as one, so one of them moved a
  // little can leave a row over them: only a page with none is asked.
  const clear = now.every((a, i) => now.slice(0, i).every((b) => !meets(a, b)));
  if (page.device === "watch" && clear && move.do !== "remove" && movePage({ ...page, tiles: now }, { do: "pack" }).how !== "none") out.push("not packed");
  for (const g of new Set(page.tiles.map((t) => t.group))) {
    if (g === undefined) continue;
    const old = page.tiles.filter((t) => t.group === g && !gone.includes(t.id)), l = now.filter((t) => t.group === g);
    if (old.length > 1 && hangsTogether(old) && !hangsTogether(l)) out.push(`group ${g} came apart`);
  }
  return out;
}

function runMany(seed: number, count: number, messy: boolean): Map<string, number> {
  const d = dice(seed), hows = new Map<string, number>();
  for (let n = 0; n < count; n++) {
    let page = anyPage(d, messy);
    if (page.device === "watch" && !messy) page = pageAfter(page, movePage(page, { do: "pack" }));
    // A few moves one after the other, as in one sitting.
    for (let k = 0; k < 3 && page.tiles.length > 0; k++) {
      const move = anyMove(d, page), held = JSON.stringify(page), r = movePage(page, move), bad = wrongs(page, move, r);
      if (JSON.stringify(page) !== held) bad.push("the page handed in was changed");
      if (bad.length > 0) throw new Error(`${bad.join("; ")}\n${JSON.stringify({ page, move, r })}`);
      const key = `${move.do} ${r.how}`;
      hows.set(key, (hows.get(key) ?? 0) + 1);
      page = pageAfter(page, r, move.do === "add" ? { ...move.tile, id: `n${n}x${k}` } : undefined);
    }
  }
  return hows;
}

describe("any page and any move", () => {
  it("never puts tiles on each other, past the columns or past the one screen", () => {
    const hows = runMany(1, 6000, false);
    for (const key of ["drop free", "drop line", "drop beside", "drop swap", "drop none", "dropMany free", "dropMany line", "pull size", "pull full", "size size", "size full", "step free", "step line", "step swap", "add free", "add line", "add beside", "add full", "remove page", "tidy page"]) {
      expect(hows.get(key) ?? 0, key).toBeGreaterThan(5);
    }
  });

  it("holds on old pages with tiles on each other or off the grid", () => {
    runMany(2, 3000, true);
  });
});
