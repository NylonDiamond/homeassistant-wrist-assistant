// The moving rules of an iPad page (pad-moves.ts): the shared cases, which the
// iPad's editor runs too, and what holds for any page and any move.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { joinPage, movePage, pageBlanks, pageEnds, pageGaps } from "../src/watch-pages/pad-moves.js";
import { type MovePage, type MovePlace, type MoveResult, type MoveTile, type PageMove, movePage as phoneMove, pageAfter } from "../src/watch-pages/page-moves.js";
import { anyComing, anyPadMove, anyPadPage, bottom, dice, meets, padWrongs } from "./pad-moves-pages.js";

// One case to a file, and `many/many.json` with rolled ones. After a rule
// changed on purpose, write what the cases now expect with
// `WRITE_MOVE_CASES=1 npx vitest run test/pad-moves.test.ts`, read the
// difference, and copy the folder to the app.

type Asked = PageMove | { do: "gaps" } | { do: "blanks" } | { do: "ends"; rows: number } | { do: "join"; tiles: MoveTile[] };
type Answer = MoveResult | { gaps: MovePlace[] } | ReturnType<typeof joinPage>;
interface PadCase extends MovePage { name: string; move: Asked; expected: Answer }

const CASES = new URL("./fixtures-pages/moves-ipad/", import.meta.url);
const WRITE = process.env.WRITE_MOVE_CASES === "1";
const read = <T>(name: string): T => JSON.parse(readFileSync(new URL(name, CASES), "utf8")) as T;
const pageIn = ({ device, columns, rows, one, tiles }: MovePage): MovePage => ({ device, ...(columns === undefined ? {} : { columns }), rows, one, tiles });

function answer(on: MovePage, move: Asked): Answer {
  const page = pageIn(on);
  switch (move.do) {
    case "gaps": return { gaps: pageGaps(page) };
    case "blanks": return { gaps: pageBlanks(page) };
    case "ends": return { gaps: pageEnds(page, move.rows) };
    case "join": return joinPage(page, move.tiles);
    default: return movePage(page, move);
  }
}

/** A case with every tile and place on a line of its own. */
function inLines(value: unknown, pad = ""): string {
  const flat = (v: unknown): boolean => typeof v !== "object" || v === null || Object.values(v).every((x) => typeof x !== "object" || x === null);
  if (flat(value)) return JSON.stringify(value);
  const more = `${pad}  `;
  if (Array.isArray(value)) return `[\n${value.map((v) => more + inLines(v, more)).join(",\n")}\n${pad}]`;
  return `{\n${Object.entries(value as object).map(([k, v]) => `${more}${JSON.stringify(k)}: ${inLines(v, more)}`).join(",\n")}\n${pad}}`;
}

/** What is wrong with a page that others came to. */
function joinWrongs(page: MovePage, come: readonly MoveTile[], r: ReturnType<typeof joinPage>): string[] {
  const out: string[] = [], all = [...page.tiles, ...come], columns = page.columns ?? 12;
  if (Object.keys(r.places).length !== all.length) out.push("a tile is missing");
  const now = all.map((t) => ({ ...t, ...r.places[t.id]! }));
  now.forEach((a, i) => {
    if (i >= page.tiles.length && (a.col < 0 || a.col + a.colSpan > columns || a.row < 0)) out.push(`${a.id} is past the columns`);
    now.slice(0, i).forEach((b, j) => {
      const lay = (i < page.tiles.length || j >= page.tiles.length) && meets(all[i]!, all[j]!);
      if (meets(a, b) && !lay) out.push(`${a.id} lies on ${b.id}`);
    });
  });
  if (page.one && !r.scrolls && bottom(now) > Math.max(page.rows, bottom(page.tiles))) out.push("too long");
  if (!page.one || r.scrolls) for (const t of page.tiles) if (JSON.stringify(r.places[t.id]) !== JSON.stringify({ col: t.col, row: t.row, colSpan: t.colSpan, rowSpan: t.rowSpan })) out.push(`${t.id} moved`);
  return out;
}

describe("the shared cases for an iPad page", () => {
  const names = readdirSync(CASES).filter((n) => n.endsWith(".json")).sort();

  it("are there", () => expect(names.length).toBeGreaterThan(60));

  for (const name of names) {
    it(name.replace(".json", ""), () => {
      const c = read<PadCase>(name), { move } = c;
      if (WRITE) {
        writeFileSync(new URL(name, CASES), `${inLines({ ...c, expected: answer(c, move) })}\n`);
        return;
      }
      expect(answer(c, move)).toEqual(c.expected);
      if (move.do === "join") expect(joinWrongs(c, move.tiles, c.expected as ReturnType<typeof joinPage>)).toEqual([]);
      else if (move.do !== "gaps" && move.do !== "blanks" && move.do !== "ends" && move.do !== "settle") expect(padWrongs(c, move, c.expected as MoveResult)).toEqual([]);
    });
  }

  it("and many rolled ones", () => {
    if (WRITE) {
      const d = dice(36), cases = Array.from({ length: 200 }, (_, n) => {
        const page = anyPadPage(d, n % 5 === 4), move: Asked = n % 12 === 11 ? { do: "join", tiles: anyComing(d) } : anyPadMove(d, page);
        return { name: `rolled ${n + 1}`, ...page, move, expected: answer(page, move) };
      });
      writeFileSync(new URL("many/many.json", CASES), `[\n${cases.map((c) => JSON.stringify(c)).join(",\n")}\n]\n`);
    }
    const cases = read<PadCase[]>("many/many.json");
    expect(cases.length).toBe(200);
    for (const c of cases) expect(answer(c, c.move), c.name).toEqual(c.expected);
  });
});

// ── any page, any move ───────────────────────────────────────────────────

function runMany(seed: number, count: number, messy: boolean): Map<string, number> {
  const d = dice(seed), hows = new Map<string, number>();
  for (let n = 0; n < count; n++) {
    let page = anyPadPage(d, messy);
    for (let k = 0; k < 3 && page.tiles.length > 0; k++) {
      const move = anyPadMove(d, page), held = JSON.stringify(page), r = movePage(page, move), bad = padWrongs(page, move, r);
      if (JSON.stringify(page) !== held) bad.push("the page handed in was changed");
      if (bad.length > 0) throw new Error(`${bad.join("; ")}\n${JSON.stringify({ page, move, r })}`);
      const key = `${move.do} ${r.how}`;
      hows.set(key, (hows.get(key) ?? 0) + 1);
      page = pageAfter(page, r, move.do === "add" ? { ...move.tile, id: `n${n}x${k}` } : undefined);
    }
  }
  return hows;
}

describe("any iPad page and any move", () => {
  it("never loses a tile, puts two on each other or moves another column", { timeout: 60_000 }, () => {
    const hows = runMany(1, 4000, false);
    for (const key of ["drop free", "drop line", "drop beside", "drop swap", "drop none", "dropMany free", "dropMany line", "pull size", "size size", "step free", "step line", "step swap", "add free", "add line", "add beside", "add full", "remove page", "close page", "tidy page", "fill page"]) {
      expect(hows.get(key) ?? 0, key).toBeGreaterThan(5);
    }
  });

  it("holds with tiles on each other or off the grid", { timeout: 60_000 }, () => {
    runMany(2, 2000, true);
  });

  it("gives a page of 12 columns the answer it always had", () => {
    for (const name of readdirSync(new URL("../moves/", CASES)).filter((n) => n.endsWith(".json"))) {
      const c = read<PadCase>(`../moves/${name}`);
      if (c.move.do !== "gaps" && c.move.do !== "blanks") expect(movePage(pageIn(c), c.move as PageMove), name).toEqual(phoneMove(pageIn(c), c.move as PageMove));
    }
  });

  // A tile that got wider may then be taller too, so a few pages take a second.
  it("is tidy after it was tidied, or once more", () => {
    const d = dice(5);
    let tidied = 0, again = 0;
    for (let n = 0; n < 1500; n++) {
      const page = anyPadPage(d);
      if (page.tiles.some((t) => t.group !== undefined)) continue;
      const once = movePage(page, { do: "tidy" });
      if (once.how !== "page") continue;
      tidied += 1;
      const twice = movePage(pageAfter(page, once), { do: "tidy" });
      if (twice.how === "none") continue;
      again += 1;
      expect(movePage(pageAfter(pageAfter(page, once), twice), { do: "tidy" }).how, JSON.stringify(page)).toBe("none");
    }
    expect(tidied).toBeGreaterThan(500);
    expect(again).toBeLessThan(tidied / 100);
  });

  it("puts tiles of any page in columns of their own, and moves nobody on a page that scrolls", () => {
    const d = dice(7);
    for (let n = 0; n < 1500; n++) {
      const wide = anyPadPage(d), come = anyComing(d), page = n % 3 === 0 ? { device: "iphone" as const, rows: 22, one: wide.one, tiles: [{ id: "a", kind: "light", col: 0, row: 0, colSpan: 12, rowSpan: 5 }] } : wide;
      const r = joinPage(page, come);
      expect(joinWrongs(page, come, r), JSON.stringify({ page, come, r })).toEqual([]);
    }
  });

  it("answers in time for a finger", () => {
    const d = dice(9), pages = Array.from({ length: 300 }, () => anyPadPage(d)), moves = pages.map((p) => anyPadMove(d, p)), from = performance.now();
    pages.forEach((p, n) => movePage(p, moves[n]!));
    // About a fifth of a millisecond each; far more would be felt.
    expect((performance.now() - from) / pages.length).toBeLessThan(8);
  });
});
