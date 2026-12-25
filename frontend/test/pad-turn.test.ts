// Lanes (pad-lanes.ts) and the turn of an iPad page (pad-turn.ts): the shared
// cases, which the app runs too, and rules that hold for any page.
//
// The folder's README says the rules in words. After a rule changed on purpose:
// `WRITE_PAD_CASES=1 npx vitest run test/pad-turn.test.ts`, read the difference,
// and bring the folder to the app with its sync-complication-fixtures.sh --pull.

import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { MovePlace } from "../src/watch-pages/page-moves.js";
import { padLaneAt, padLaneOf, padLanes, padParts, padShifts, type PadTile } from "../src/watch-pages/pad-lanes.js";
import { padTurn } from "../src/watch-pages/pad-turn.js";

interface TurnCase {
  name: string;
  tiles: PadTile[];
  upright: (MovePlace & { id: string })[];
  narrow: (MovePlace & { id: string })[];
}

interface LaneCase {
  name: string;
  columns: number;
  tiles: PadTile[];
  parts: { col: number; width: number; row: number; height: number; used: number; tiles: string[]; parent: number | null; cut: string | null }[];
  /** The lane that got so many rows, and what moves for it. */
  longer: { lane: number; used: number; shifts: number[] }[];
}

const CASES = new URL("./fixtures-pages/columns/", import.meta.url);
const TURNS = ["mocks", "filled", "joined", "hand", "many"];
const WRITE = process.env.WRITE_PAD_CASES === "1";
const read = <T>(name: string): T => JSON.parse(readFileSync(new URL(`${name}.json`, CASES), "utf8")) as T;

/** A tile or place to a line. */
function write(name: string, cases: object[]): void {
  const flat = (v: unknown): string => (typeof v !== "object" || v === null ? JSON.stringify(v) : Array.isArray(v)
    ? `[${v.map(flat).join(", ")}]` : `{ ${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${flat(x)}`).join(", ")} }`);
  const lines = (v: unknown): string => (Array.isArray(v) && v.length > 0 ? `[\n${v.map((x) => `      ${flat(x)}`).join(",\n")}\n    ]` : flat(v));
  const text = cases.map((c) => `  {\n${Object.entries(c).map(([k, v]) => `    ${JSON.stringify(k)}: ${lines(v)}`).join(",\n")}\n  }`);
  writeFileSync(new URL(`${name}.json`, CASES), `[\n${text.join(",\n")}\n]\n`);
}

const named = (tiles: readonly PadTile[], to: 24 | 12): TurnCase["upright"] => padTurn(tiles, to).map((p, i) => ({ id: tiles[i]!.id, ...p }));
const turned = ({ name, tiles }: Pick<TurnCase, "name" | "tiles">): TurnCase => ({ name, tiles, upright: named(tiles, 24), narrow: named(tiles, 12) });

function laned({ name, columns, tiles }: Pick<LaneCase, "name" | "columns" | "tiles">): LaneCase {
  const parts = padParts(tiles, columns);
  const lanes = parts.flatMap((p, i) => (p.cut === null && p.tiles.length > 0 ? [i] : []));
  return {
    name, columns, tiles,
    parts: parts.map((p) => ({ ...p, tiles: p.tiles.map((i) => tiles[i]!.id) })),
    longer: lanes.map((lane, n) => {
      const used = parts[lane]!.used + (n % 3 === 2 ? -1 : 2);
      return { lane, used, shifts: padShifts(parts, lane, used) };
    }),
  };
}

// ── pages nobody made ────────────────────────────────────────────────────

/** The same numbers on every run. */
function dice(seed: number): (most: number) => number {
  let x = (seed * 7919 + 17) % 2147483647;
  return (most) => {
    x = (x * 48271) % 2147483647;
    return x % most;
  };
}

/** A page cut into smaller and smaller parts, tiles thrown on a page, columns
 * of rows, or halves of rows: with holes, headers and rows that line up by chance. */
function rolled(seed: number): PadTile[] {
  const roll = dice(seed);
  const tiles: PadTile[] = [];
  const add = (col: number, row: number, colSpan: number, rowSpan: number, isHeader = false): void => {
    tiles.push({ id: `${isHeader ? "header" : "tile"}.${tiles.length}`, ...(isHeader ? { isHeader } : {}), col, row, colSpan, rowSpan });
  };
  const how = seed % 4;
  if (how === 0) {
    const cut = (c: number, r: number, w: number, h: number, deep: number): void => {
      const across = roll(2) === 0;
      if (deep > 0 && across && w >= 6) {
        const steps = [12, 12, 6, 4, 3].filter((s) => w % s === 0 && w > s);
        const step = steps.length > 0 ? steps[roll(steps.length)]! : 3;
        const at = step * (1 + roll(Math.max(Math.ceil(w / step) - 1, 1)));
        cut(c, r, at, h, deep - 1);
        if (w > at) cut(c + at, r, w - at, h, deep - 1);
      } else if (deep > 0 && h >= 4) {
        const at = 2 + roll(h - 3);
        cut(c, r, w, at, deep - 1);
        cut(c, r + at, w, h - at, deep - 1);
      } else if (roll(8) > 0) {
        if (h > 2 && roll(5) === 0) {
          add(c, r, w, 1, true);
          add(c, r + 1, w, h - 1);
        } else add(c, r, w, h);
      }
    };
    cut(0, 0, 36, 6 + roll(24), 2 + roll(6));
  } else if (how === 1) {
    for (let k = 1 + roll(14); k > 0; k -= 1) {
      const w = [3, 4, 6, 6, 8, 9, 12, 12, 18, 24, 36][roll(11)]!;
      const h = 1 + roll(9);
      const c = roll(3) === 0 ? roll(37 - w) : 3 * roll(Math.floor((36 - w) / 3) + 1);
      const r = roll(24);
      if (tiles.every((t) => t.col >= c + w || c >= t.col + t.colSpan || t.row >= r + h || r >= t.row + t.rowSpan)) add(c, r, w, h, h === 1);
    }
  } else {
    const width = how === 2 ? 12 : 18;
    const top = roll(3) === 0 ? 1 + roll(8) : 0;
    if (top > 0) add(0, 0, 36, top, top === 1);
    for (let c = 0; c < 36; c += width) {
      let r = top;
      for (let k = roll(9); k > 0; k -= 1) {
        if (roll(5) === 0) add(c, r++, width, 1, true);
        const many = 1 + roll(3);
        const h = 2 + roll(8);
        for (let n = 0; n < many; n += 1) if (many === 1 || roll(10) > 0) add(c + (n * width) / many, r, width / many, h - (roll(9) === 0 ? 1 : 0));
        r += h + (roll(12) === 0 ? 2 : 0);
      }
    }
  }
  return tiles;
}

const overlap = (a: MovePlace, b: MovePlace): boolean =>
  a.col < b.col + b.colSpan && b.col < a.col + a.colSpan && a.row < b.row + b.rowSpan && b.row < a.row + a.rowSpan;

/** What is wrong with a turned page, in words. */
function wrongs(tiles: readonly PadTile[], to: 24 | 12): string[] {
  const out: string[] = [];
  const now = padTurn(tiles, to);
  if (now.length !== tiles.length) return ["a tile is missing"];
  now.forEach((p, i) => {
    const [was, id] = [tiles[i]!, tiles[i]!.id];
    if (p.col < 0 || p.row < 0 || p.colSpan < 1 || p.rowSpan < 1 || p.col + p.colSpan > to) out.push(`${id} is outside`);
    now.forEach((q, j) => { if (j > i && overlap(p, q)) out.push(`${id} is over ${tiles[j]!.id}`); });
    if (was.isHeader && p.rowSpan !== was.rowSpan) out.push(`${id} is ${p.rowSpan} high`);
    // Many looks need a whole iPhone row, or half of one. A wide tile
    // goes down to 9 when a narrow one would stand alone otherwise.
    if (p.colSpan < (was.colSpan >= 12 ? 9 : Math.min(was.colSpan, 6)) && !padLanes(tiles, 36).some((l) => l.width === 18)) out.push(`${id} is ${p.colSpan} wide`);
    if (!was.isHeader) return;
    // What stood right under a header, and nowhere else, still does.
    tiles.forEach((t, j) => {
      const q = now[j]!;
      if (t.row !== was.row + was.rowSpan || t.col < was.col || t.col + t.colSpan > was.col + was.colSpan) return;
      if (q.row < p.row + p.rowSpan) out.push(`${t.id} is not under ${id}`);
    });
  });
  // No empty rows over the whole page, unless the page is left alone.
  if (tiles.some((t) => t.col + t.colSpan > to)) {
    const end = now.reduce((h, p) => Math.max(h, p.row + p.rowSpan), 0);
    for (let r = 0; r < end; r += 1) if (!now.some((p) => p.row <= r && r < p.row + p.rowSpan)) out.push(`row ${r} is empty`);
  }
  if (JSON.stringify(padTurn(tiles, to)) !== JSON.stringify(now)) out.push("another answer the second time");
  return out;
}

if (WRITE) {
  for (const name of TURNS) {
    write(name, name === "many" ? Array.from({ length: 60 }, (_, n) => turned({ name: `rolled ${n}`, tiles: rolled(n) })) : read<TurnCase[]>(name).map(turned));
  }
  const rolledLanes = Array.from({ length: 24 }, (_, n) => laned({ name: `rolled ${n}`, columns: 36, tiles: rolled(1000 + n) }));
  write("lanes", [...read<LaneCase[]>("lanes").filter((c) => !c.name.startsWith("rolled")).map(laned), ...rolledLanes]);
}

describe("the shared cases", () => {
  it.each(TURNS)("%s", (file) => {
    const cases = read<TurnCase[]>(file);
    expect(cases.length).toBeGreaterThan(4);
    for (const one of cases) {
      expect(turned(one), one.name).toEqual(one);
      expect(wrongs(one.tiles, 24), one.name).toEqual([]);
      expect(wrongs(one.tiles, 12), one.name).toEqual([]);
    }
  });

  it("lanes", () => {
    const cases = read<LaneCase[]>("lanes");
    expect(cases.length).toBeGreaterThan(40);
    for (const one of cases) expect(laned(one), one.name).toEqual(one);
  });

  it("fills an upright screen as the page filled one on its side", () => {
    for (const one of [...read<TurnCase[]>("mocks"), ...read<TurnCase[]>("filled")]) {
      const end = (from: number): number => one.upright.reduce((h, p) => (p.col < from + 12 && p.col + p.colSpan > from ? Math.max(h, p.row + p.rowSpan) : h), 0);
      for (const h of [end(0), end(12)]) {
        expect(h, one.name).toBeGreaterThanOrEqual(30);
        expect(h, one.name).toBeLessThanOrEqual(35);
      }
    }
  });
});

describe("any page", () => {
  const pages = Array.from({ length: 4000 }, (_, n) => rolled(n));

  it("keeps every tile, inside and apart, headers on top", () => {
    const bad = pages.flatMap((tiles, n) => ([24, 12] as const).flatMap((to) => wrongs(tiles, to).map((w) => `page ${n} in ${to}: ${w}`)));
    expect(bad.slice(0, 5)).toEqual([]);
  });

  it("leaves a page alone that has room", () => {
    for (const tiles of pages) {
      const small = tiles.filter((t) => t.col + t.colSpan <= 12);
      const same = small.map(({ col, row, colSpan, rowSpan }) => ({ col, row, colSpan, rowSpan }));
      expect(padTurn(small, 24)).toEqual(same);
      expect(padTurn(small, 12)).toEqual(same);
    }
  });

  it("brings a page with bad places inside too", () => {
    const bad: PadTile[] = [
      { id: "a", col: 30, row: 0, colSpan: 12, rowSpan: 4 },
      { id: "b", col: 28, row: 2, colSpan: 8, rowSpan: 4 },
      { id: "c", col: 40, row: -1, colSpan: 0, rowSpan: 0 },
      { id: "c", col: 0, row: 0, colSpan: 36, rowSpan: 8 },
    ];
    expect(wrongs(bad, 24).filter((w) => !w.includes("wide"))).toEqual([]);
    expect(wrongs(bad, 12).filter((w) => !w.includes("wide"))).toEqual([]);
  });

  it("cuts a page into lanes that cover it once", () => {
    const bad: string[] = [];
    pages.forEach((tiles, n) => {
      const parts = padParts(tiles, 36);
      const page = parts[0]!;
      const lanes = parts.filter((p) => p.cut === null);
      const covered = new Set<number>();
      for (const l of lanes) for (let r = l.row; r < l.row + l.height; r += 1) for (let c = l.col; c < l.col + l.width; c += 1) covered.add(r * 36 + c);
      const all = page.width * page.height;
      if (covered.size !== all || lanes.reduce((sum, l) => sum + l.width * l.height, 0) !== all) bad.push(`page ${n}: a cell is in no lane, or in two`);
      if (lanes.flatMap((l) => l.tiles).length !== tiles.length) bad.push(`page ${n}: a tile is in no lane, or in two`);
      if (lanes.some((l) => ![12, 18, 24, 36].includes(l.width))) bad.push(`page ${n}: a lane of an odd width`);
      tiles.forEach((t, i) => {
        const at = padLaneOf(parts, i)!;
        const l = parts[at]!;
        const within = t.col >= l.col && t.col + t.colSpan <= l.col + l.width && t.row >= l.row && t.row + t.rowSpan <= l.row + l.used;
        if (!within || padLaneAt(parts, t.col, t.row) !== at) bad.push(`page ${n}: ${t.id} is not in its lane`);
      });
    });
    expect(bad.slice(0, 5)).toEqual([]);
  });

  it("makes one lane of a page as wide as an iPhone", () => {
    for (const tiles of pages.slice(0, 500)) expect(padParts(tiles.filter((t) => t.col + t.colSpan <= 12), 12)).toHaveLength(1);
  });

  it("moves down what is under a lane that got longer, and nothing runs into it", () => {
    const bad: string[] = [];
    pages.forEach((tiles, n) => {
      const parts = padParts(tiles, 36);
      parts.forEach((lane, at) => {
        if (lane.cut !== null || lane.tiles.length === 0) return;
        const shifts = padShifts(parts, at, lane.used + 3);
        // The lowest tile of the lane gets three rows more.
        const low = lane.tiles.reduce((a, b) => (tiles[b]!.row + tiles[b]!.rowSpan > tiles[a]!.row + tiles[a]!.rowSpan ? b : a));
        const after = tiles.map((t, i) => ({ ...t, row: t.row + shifts[i]!, rowSpan: t.rowSpan + (i === low ? 3 : 0) }));
        if (after.some((t, i) => i !== low && overlap(t, after[low]!))) bad.push(`page ${n}, lane ${at}: something is in the way`);
        if (shifts.some((s) => s < 0 || s > 3)) bad.push(`page ${n}, lane ${at}: a tile moved too far`);
        if (padShifts(parts, at, lane.used).some((s) => s !== 0)) bad.push(`page ${n}, lane ${at}: a tile moved for nothing`);
      });
    });
    expect(bad.slice(0, 5)).toEqual([]);
  });

  it("is quick", () => {
    const big = Array.from({ length: 60 }, (_, n): PadTile => ({ id: `${n}`, col: (n % 6) * 6, row: Math.floor(n / 6) * 5, colSpan: 6, rowSpan: 5 }));
    // The best of many, so a busy computer does not fail it.
    let best = Number.MAX_VALUE;
    for (let n = 0; n < 200; n += 1) {
      const start = performance.now();
      padTurn(big, 24);
      best = Math.min(best, performance.now() - start);
    }
    expect(best).toBeLessThan(2);
  });
});
