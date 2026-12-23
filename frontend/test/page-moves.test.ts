// The moving rules (page-moves.ts): the shared cases, which the iPhone's
// editor runs too, and rules that hold for any page and any move.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { watchTileControlFits } from "../src/watch-pages/tile-control-model.js";
import {
  makeItScroll,
  moveControlWorks,
  movePage,
  moveSizeName,
  pageAfter,
  pageBlanks,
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

// ── the shared cases ─────────────────────────────────────────────────────
//
// One case to a file, and `many/many.json` with cases rolled below, for the
// corners nobody thinks of. After a rule changed on purpose, write what the
// cases now expect with `WRITE_MOVE_CASES=1 npx vitest run test/page-moves.test.ts`,
// read the difference, and copy the folder to the app.

interface MoveCase extends MovePage {
  name: string;
  move: PageMove | { do: "gaps" } | { do: "blanks" };
  expected: MoveResult | { gaps: MovePlace[] };
}

const CASES = new URL("./fixtures-pages/moves/", import.meta.url);
const WRITE = process.env.WRITE_MOVE_CASES === "1";
const read = <T>(name: string): T => JSON.parse(readFileSync(new URL(name, CASES), "utf8")) as T;
const answer = ({ device, rows, one, tiles, move }: Pick<MoveCase, "device" | "rows" | "one" | "tiles" | "move">): MoveCase["expected"] =>
  move.do === "gaps" ? { gaps: pageGaps({ device, rows, one, tiles }) }
    : move.do === "blanks" ? { gaps: pageBlanks({ device, rows, one, tiles }) }
    : movePage({ device, rows, one, tiles }, move);

/** JSON with every tile and place on a line of its own. */
function inLines(value: unknown, pad = ""): string {
  const flat = (v: unknown): boolean => typeof v !== "object" || v === null || Object.values(v).every((x) => typeof x !== "object" || x === null);
  const line = (v: unknown): string => (typeof v !== "object" || v === null ? JSON.stringify(v) : Array.isArray(v)
    ? `[${v.map(line).join(", ")}]`
    : `{ ${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${line(x)}`).join(", ")} }`);
  if (flat(value) && !(pad === "" && !Array.isArray(value))) return Object.keys(value ?? {}).length === 0 ? JSON.stringify(value) : line(value);
  const inside = `${pad}  `;
  return Array.isArray(value)
    ? `[\n${value.map((v) => inside + inLines(v, inside)).join(",\n")}\n${pad}]`
    : `{\n${Object.entries(value as object).map(([k, v]) => `${inside}${JSON.stringify(k)}: ${inLines(v, inside)}`).join(",\n")}\n${pad}}`;
}

describe("the shared cases", () => {
  const names = readdirSync(CASES).filter((n) => n.endsWith(".json")).sort();

  it("are there", () => expect(names.length).toBeGreaterThan(100));

  for (const name of names) {
    it(name.replace(".json", ""), () => {
      const c = read<MoveCase>(name);
      if (WRITE) {
        writeFileSync(new URL(name, CASES), `${inLines({ ...c, expected: answer(c) })}\n`);
        return;
      }
      expect(answer(c)).toEqual(c.expected);
      if (c.move.do !== "gaps" && c.move.do !== "blanks") expect(wrongs(c, c.move, c.expected as MoveResult)).toEqual([]);
    });
  }

  it("and many rolled ones", () => {
    if (WRITE) {
      const d = dice(2026), cases = Array.from({ length: 240 }, (_, n) => {
        const page = anyPage(d, n % 4 === 3), move = anyMove(d, page);
        return { name: `rolled ${n + 1}`, ...page, move, expected: movePage(page, move) };
      });
      writeFileSync(new URL("many/many.json", CASES), `[\n${cases.map((c) => JSON.stringify(c)).join(",\n")}\n]\n`);
    }
    const cases = read<MoveCase[]>("many/many.json");
    expect(cases.length).toBe(240);
    for (const c of cases) expect(answer(c), c.name).toEqual(c.expected);
  });
});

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
  switch (d.int(0, 12)) {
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
      // Half of the time the whole page came in this visit, else one tile or none.
      const mates = d.chance(0.5) ? page.tiles.map((x) => x.id) : d.chance(0.5) ? [t.id] : [];
      return { do: "add", tile: { ...tile, ...(mates.length > 0 ? { mates } : {}) }, ...(at === undefined ? {} : { at }) };
    }
    case 10: return { do: "remove", ids: d.chance(0.6) ? [t.id] : someIds(d, page) };
    case 11: {
      const empty = [...pageGaps(page), ...pageBlanks(page)];
      return { do: "close", at: empty.length > 0 ? d.pick(empty) : t };
    }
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
  const clear = page.tiles.every((a, i) => page.tiles.slice(0, i).every((b) => !meets(a, b)));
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
  it("never puts tiles on each other, past the columns or past the one screen", { timeout: 30_000 }, () => {
    const hows = runMany(1, 6000, false);
    for (const key of ["drop free", "drop line", "drop beside", "drop swap", "drop none", "dropMany free", "dropMany line", "pull size", "pull full", "size size", "size full", "step free", "step line", "step swap", "add free", "add line", "add beside", "add full", "remove page", "close page", "tidy page"]) {
      expect(hows.get(key) ?? 0, key).toBeGreaterThan(5);
    }
  });

  it("holds on old pages with tiles on each other or off the grid", () => {
    runMany(2, 3000, true);
  });
});

// ── rules a case cannot say ──────────────────────────────────────────────

const tile = (id: string, kind: string, [col, row, colSpan, rowSpan]: readonly [number, number, number, number], more: Partial<MoveTile> = {}): MoveTile =>
  ({ id, kind, col, row, colSpan, rowSpan, ...more });

/** Pages without the mess, packed when a watch's. */
function cleanPage(d: Dice): MovePage {
  const page = anyPage(d);
  return page.device === "watch" ? pageAfter(page, movePage(page, { do: "pack" })) : page;
}

const emptyRoom = (page: MovePage): number => {
  const end = bottom(page.tiles);
  let n = 0;
  for (let row = 0; row < end; row++) for (let col = 0; col < 12; col++) if (!page.tiles.some((t) => meets(t, { col, row, colSpan: 1, rowSpan: 1 }))) n++;
  return n;
};

describe("closing an empty place", () => {
  it("leaves less empty room, and one after the other they all go unless a tile there keeps its size", { timeout: 30_000 }, () => {
    const d = dice(11);
    let closed = 0, held = 0;
    for (let n = 0; n < 3000; n++) {
      let page = cleanPage(d);
      // A few edges pulled, as such places come to be.
      for (let k = 0; k < 3; k++) page = pageAfter(page, movePage(page, { do: "pull", id: d.pick(page.tiles).id, side: "bottom", rows: d.int(-4, 3) }));
      for (let k = 0; k < 40; k++) {
        const next = [...pageGaps(page), ...pageBlanks(page)].filter((g) => g.row < bottom(page.tiles)).map((at) => movePage(page, { do: "close", at })).find((r) => r.how === "page");
        if (next === undefined) break;
        const after = pageAfter(page, next);
        expect(emptyRoom(after), JSON.stringify({ page, next })).toBeLessThan(emptyRoom(page));
        page = after;
        closed += 1;
      }
      if (emptyRoom(page) === 0) continue;
      held += 1;
      if (page.tiles.some((t) => isLocked(t) || t.group !== undefined || t.control !== undefined) || page.one) continue;
      throw new Error(`stays: ${JSON.stringify(page)}`);
    }
    expect(closed).toBeGreaterThan(1000);
    expect(held).toBeGreaterThan(0);
  });

  it("a shorter tile never leaves a row with nothing on it", () => {
    const d = dice(12);
    const bare = (page: MovePage): number => Array.from({ length: bottom(page.tiles) }, (_, row) => row).filter((row) => !page.tiles.some((t) => t.row <= row && t.row + t.rowSpan > row)).length;
    for (let n = 0; n < 3000; n++) {
      const page = cleanPage(d), t = d.pick(page.tiles);
      const r = movePage(page, { do: "pull", id: t.id, side: "bottom", rows: d.int(-5, -1) });
      expect(bare(pageAfter(page, r)), JSON.stringify({ page, t: t.id })).toBeLessThanOrEqual(bare(page));
    }
  });
});

describe("a move and its way back", () => {
  it("two tiles that traded places and sizes trade back to the same page", () => {
    const d = dice(3);
    let seen = 0;
    for (let n = 0; n < 6000; n++) {
      const page = cleanPage(d), t = d.pick(page.tiles), o = d.pick(page.tiles);
      const onto = (p: MovePlace, held: MovePlace): PageMove =>
        ({ do: "drop", id: t.id, x: p.col + p.colSpan / 2, y: p.row + p.rowSpan / 2, left: p.col + p.colSpan / 2 - held.colSpan / 2, top: p.row + p.rowSpan / 2 - held.rowSpan / 2 });
      const there = movePage(page, onto(o, t));
      // Only a plain trade: nothing but the two changed, and they took each other's cells.
      if (there.how !== "swap" || there.changed.length !== 2 || there.with !== o.id || !there.changed.includes(t.id)) continue;
      const after = pageAfter(page, there), a = there.places[t.id]!, b = there.places[o.id]!;
      // One smaller than its kind should be is not made that small again.
      const small = (q: MoveTile): boolean => {
        const least = (table.sizes[page.device] as Record<string, { minCols: number; hard: number }>)[moveSizeName(q)]!;
        return q.colSpan < least.minCols || q.rowSpan < least.hard || !moveControlWorks(q.control, q.colSpan, q.rowSpan);
      };
      if (small(t) || small(o)) continue;
      const traded = [a.col - o.col, a.row - o.row, a.colSpan - o.colSpan, a.rowSpan - o.rowSpan, b.col - t.col, b.row - t.row, b.colSpan - t.colSpan, b.rowSpan - t.rowSpan].every((v) => v === 0);
      if (!traded || (page.one && bottom(after.tiles) !== bottom(page.tiles))) continue;
      const back = movePage(after, onto(b, a));
      if (back.how !== "swap") continue;
      seen += 1;
      expect(pageAfter(after, back), JSON.stringify({ page, there, back })).toEqual(page);
    }
    expect(seen).toBeGreaterThan(100);
  });

  it("a step into free room and back is the page as it was", () => {
    const d = dice(4), other = { left: "right", right: "left", up: "down", down: "up" } as const;
    let seen = 0;
    for (let n = 0; n < 5000; n++) {
      const page = cleanPage(d), id = d.pick(page.tiles).id, to = d.pick<MoveDirection>(["left", "right", "up", "down"]);
      const there = movePage(page, { do: "step", ids: [id], to });
      // Up from the last row makes the page shorter, and a step never makes it longer again.
      const after = pageAfter(page, there);
      if (there.how !== "free" || (page.device === "watch" && there.changed.length > 1) || bottom(after.tiles) < bottom(page.tiles)) continue;
      const back = movePage(after, { do: "step", ids: [id], to: other[to] });
      if (back.how !== "free") continue;
      seen += 1;
      expect(pageAfter(after, back)).toEqual(page);
    }
    expect(seen).toBeGreaterThan(50);
  });

  it("a pull of nothing, a drop at home and a second Tidy up change nothing", () => {
    const d = dice(5);
    for (let n = 0; n < 1500; n++) {
      const page = cleanPage(d), t = d.pick(page.tiles);
      expect(movePage(page, { do: "pull", id: t.id, side: "corner", cols: 0, rows: 0 }).how).toBe("none");
      expect(movePage(page, { do: "drop", id: t.id, x: t.col + t.colSpan / 2, y: t.row + t.rowSpan / 2 + (t.rowSpan % 2 === 0 ? 0.5 : 0), left: t.col, top: t.row }).how).toMatch(t.rowSpan === 1 ? /none|line|full/ : /none/);
      // On a watch, what is under a short locked tile packs up beside it.
      if (page.device === "watch" && page.tiles.some((o) => isLocked(o) || o.group !== undefined)) continue;
      const once = movePage(page, { do: "tidy" });
      if (once.how === "page") expect(movePage(pageAfter(page, once), { do: "tidy" }).how, JSON.stringify(page)).toBe("none");
    }
  });
});

describe("what a move keeps", () => {
  it("a group goes as one block: same sizes, same places to each other", () => {
    const d = dice(6);
    let seen = 0;
    for (let n = 0; n < 8000; n++) {
      const page = cleanPage(d), t = d.pick(page.tiles);
      if (t.group === undefined || page.one) continue;
      const move = anyMove(d, page);
      if (move.do !== "drop" && move.do !== "step") continue;
      const r = movePage(page, move.do === "drop" ? { ...move, id: t.id } : { ...move, ids: [t.id] });
      if (r.how === "none" || r.how === "full" || r.sides) continue;
      seen += 1;
      const l = page.tiles.filter((o) => o.group === t.group), a = r.places[t.id]!;
      for (const o of l) {
        const b = r.places[o.id]!;
        expect([b.col - a.col, b.row - a.row, b.colSpan, b.rowSpan]).toEqual([o.col - t.col, o.row - t.row, o.colSpan, o.rowSpan]);
      }
    }
    expect(seen).toBeGreaterThan(80);
  });

  it("Keep sizes keeps both sizes, and `keep` is that page", () => {
    const d = dice(7);
    let swaps = 0, keeps = 0;
    for (let n = 0; n < 6000; n++) {
      const page = cleanPage(d), move = anyMove(d, page);
      if (move.do !== "drop") continue;
      const own = movePage(page, { ...move, keepSizes: true }), plain = movePage(page, { ...move, keepSizes: false });
      if (own.how === "swap" && !page.one) {
        swaps += 1;
        for (const t of page.tiles) expect([own.places[t.id]!.colSpan, own.places[t.id]!.rowSpan]).toEqual([t.colSpan, t.rowSpan]);
      }
      if (plain.keep !== undefined) {
        keeps += 1;
        expect(plain.sized).toBe(true);
        expect(own.places).toEqual(plain.keep);
      }
    }
    expect(swaps).toBeGreaterThan(100);
    expect(keeps).toBeGreaterThan(20);
  });

  it("several tiles get a size all together or not at all", () => {
    const d = dice(8);
    let done = 0, not = 0;
    for (let n = 0; n < 5000; n++) {
      const page = cleanPage(d), ids = someIds(d, page), rows = d.int(4, 9);
      if (ids.length < 2) continue;
      const r = movePage(page, { do: "size", ids, rows });
      if (r.how === "full" || r.how === "none") { not += 1; continue; }
      done += 1;
      for (const t of page.tiles) if (ids.includes(t.id) && !isLocked(t) && t.rowSpan < rows) expect(r.places[t.id]!.rowSpan, JSON.stringify({ page, ids, rows })).toBeGreaterThanOrEqual(rows);
    }
    expect(done).toBeGreaterThan(200);
    expect(not).toBeGreaterThan(200);
  });

  it("a page made to scroll is never full", () => {
    const d = dice(9);
    let seen = 0;
    for (let n = 0; n < 5000; n++) {
      const page = { ...cleanPage(d), one: true }, move = anyMove(d, page), r = movePage(page, move);
      if (r.full !== "screen" || move.do === "fit") continue;
      seen += 1;
      expect(makeItScroll(page, move).full).not.toBe("screen");
    }
    expect(seen).toBeGreaterThan(50);
  });

  it("takes tiles with no sane place, and hands them back as they were", () => {
    const odd = [tile("a", "switch", [0, 0, 6, 2]), tile("b", "switch", [NaN, -4, 0, 1e6]), tile("c", "light", [40, 3, 40, 2.5]), tile("d", "", [6, 0, 6, 2])];
    for (const device of ["watch", "iphone"] as const) {
      for (const one of [true, false]) {
        const page: MovePage = { device, rows: 13, one, tiles: odd }, d = dice(10);
        for (let n = 0; n < 60; n++) {
          const r = movePage(page, anyMove(d, { ...page, tiles: [odd[0]!, odd[3]!] }));
          for (const t of odd) if (r.places[t.id] !== undefined && !r.changed.includes(t.id)) expect(r.places[t.id]).toEqual({ col: t.col, row: t.row, colSpan: t.colSpan, rowSpan: t.rowSpan });
        }
        expect(movePage(page, { do: "drop", id: "gone", x: 1, y: 1, left: 0, top: 0 }).how).toBe("none");
      }
    }
  });
});

describe("the sizes table", () => {
  it("lets a control work where the tile draws one", () => {
    for (const control of ["button", "slider", "speaker", "steps", "player", "search", "favorites"]) {
      for (let cols = 1; cols <= 12; cols++) for (let rows = 1; rows <= 12; rows++) {
        expect(moveControlWorks(control, cols, rows), `${control} ${cols} by ${rows}`).toBe(watchTileControlFits(control, cols, rows));
      }
    }
  });

  it("gives every kind sizes that agree with each other, and room for its control", () => {
    const sizes = table.sizes as Record<string, Record<string, Record<string, number>>>;
    expect(Object.keys(sizes.watch!)).toEqual(Object.keys(sizes.iphone!));
    for (const name of [...Object.values(table.kinds), ...Object.values(table.controls), ...Object.values(table.kindControls), "button"]) expect(sizes.watch).toHaveProperty(name);
    for (const [device, all] of Object.entries(sizes)) {
      for (const [name, s] of Object.entries(all)) {
        const about = `${device} ${name}`;
        expect(s.hard!, about).toBeLessThanOrEqual(s.give!);
        expect(s.give!, about).toBeLessThanOrEqual(s.min!);
        expect(s.min!, about).toBeLessThanOrEqual(s.max!);
        expect(s.short!, about).toBeLessThanOrEqual(s.rows!);
        expect(s.minCols!, about).toBeLessThanOrEqual(s.cols!);
        const control = Object.entries(table.controls).find(([, n]) => n === name)?.[0];
        expect(moveControlWorks(control, s.cols!, s.short!), about).toBe(true);
      }
    }
  });

  it("knows a tile by its kind and its control", () => {
    expect(moveSizeName({ kind: "light", control: "slider" })).toBe("slider");
    expect(moveSizeName({ kind: "light", control: "button" })).toBe("light");
    expect(moveSizeName({ kind: "climate", control: "steps" })).toBe("climate");
    expect(moveSizeName({ kind: "cover", control: "steps" })).toBe("steps");
    expect(moveSizeName({ kind: "music_hub", control: "player" })).toBe("music");
    expect(moveSizeName({ kind: "constructor", control: "toString" })).toBe("button");
  });
});
