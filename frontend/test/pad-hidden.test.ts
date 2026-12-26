// Tiles that hide on an iPad page: what is under them closes up in its lane
// (`padReflowPage`, `PadGrid.pack` in the app). The cases both run are
// `fixtures-pages/columns/hidden.json`; the README there says how to write them.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { type WatchPage, tileEntityId, tileGeometry, watchPageTiles } from "../src/watch-pages/model.js";
import { watchReflowPage } from "../src/watch-pages/preview.js";

type At = [col: number, row: number, cols: number, rows: number];
interface Tile { at: At; head?: true; hidden?: true }
interface Case { name: string; tiles: Tile[]; expected: (At | null)[] }

const FILE = join(__dirname, "fixtures-pages", "columns", "hidden.json");

/** The places of the tiles once some hide, in the page's order. */
function run(tiles: readonly Tile[]): (At | null)[] {
  const items = tiles.map(({ at: [gridCol, gridRow, colSpan, rowSpan], head, hidden }, i) => ({
    id: `T${i}`, entityId: `${head ? "divider" : "light"}.${i}`, gridCol, gridRow, colSpan, rowSpan, ...(hidden ? { hideWhenInactive: true } : {}),
  }));
  const states = Object.fromEntries(items.map((t) => [t.entityId, { entity_id: t.entityId, state: "off", attributes: {} }]));
  const made = watchPageTiles(watchReflowPage({ id: "P", name: "P", columns: 36, items } as unknown as WatchPage, states as never, 36, undefined, "iphone"));
  return items.map(({ entityId }) => {
    const tile = made.find((t) => tileEntityId(t) === entityId);
    if (tile === undefined) return null;
    const { col, row, colSpan, rowSpan } = tileGeometry(tile);
    return [col, row, colSpan, rowSpan];
  });
}

function covers(places: readonly At[]): boolean {
  const taken = new Set<number>();
  for (const [col, row, cols, rows] of places) {
    for (let r = row; r < row + rows; r++) for (let c = col; c < col + cols; c++) if (taken.size === taken.add(r * 36 + c).size) return true;
  }
  return false;
}

/** Pages as they may come to be: headers over a lane or over several, tiles
 * where they like, one in four hidden. */
function roller(seed: number): () => Tile[] {
  let at = seed;
  const roll = (below: number): number => {
    at = (at + 0x6d2b79f5) | 0;
    let t = Math.imul(at ^ (at >>> 15), 1 | at);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * below);
  };
  return () => {
    const tiles: Tile[] = [];
    const lanesOnly = roll(2) === 0;
    for (let n = 0; n < 50; n++) {
      const head = roll(5) === 0;
      const cols = head ? [12, 12, 18, 24, 36][roll(lanesOnly ? 2 : 5)]! : [4, 6, 6, 12, 12, 12, 18, 24][roll(8)]!;
      const rows = head ? 1 : [2, 4, 4, 6, 7][roll(5)]!;
      const col = head ? Math.min(roll(3) * 12, 36 - cols) : cols === 4 ? roll(9) * 4 : roll((36 - cols) / 6 + 1) * 6;
      const at: At = [col, roll(24), cols, rows];
      if (!covers([...tiles.map((t) => t.at), at])) tiles.push({ at, ...(head ? { head: true } : {}), ...(roll(4) === 0 ? { hidden: true } : {}) });
    }
    return tiles;
  };
}

const HAND: Record<string, Tile[]> = {
  "a lane closes and no other": [{ at: [0, 0, 12, 4], hidden: true }, { at: [0, 4, 6, 4] }, { at: [6, 4, 6, 4] }, { at: [12, 2, 12, 4] }, { at: [24, 0, 12, 8] }],
  "a header in a wide lane blocks only its own columns": [
    { at: [0, 0, 24, 8] }, { at: [24, 0, 12, 3], hidden: true }, { at: [24, 3, 12, 10] }, { at: [0, 8, 12, 1], head: true },
    { at: [0, 9, 12, 10] }, { at: [12, 8, 12, 5] }, { at: [12, 13, 24, 6] },
  ],
  "a tile that moves aside would leave the next no room": [
    { at: [0, 0, 4, 2] }, { at: [0, 2, 6, 6] }, { at: [6, 0, 6, 6] }, { at: [0, 8, 12, 1], head: true, hidden: true }, { at: [0, 10, 12, 1], head: true }, { at: [12, 0, 24, 11] },
  ],
  "the last part of a page hides": [{ at: [0, 0, 12, 4] }, { at: [12, 0, 24, 4] }, { at: [0, 7, 36, 4], hidden: true }],
};

describe("an iPad page some of whose tiles hide", () => {
  if (process.env.WRITE_PAD_CASES === "1") {
    const next = roller(20261225);
    const pages: Record<string, Tile[]> = { ...HAND, ...Object.fromEntries(Array.from({ length: 60 }, (_, n) => [`rolled ${n}`, next()])) };
    writeFileSync(FILE, `[\n${Object.entries(pages).map(([name, tiles]) => JSON.stringify({ name, tiles, expected: run(tiles) })).join(",\n")}\n]\n`);
  }
  it.each((JSON.parse(readFileSync(FILE, "utf8")) as Case[]).map((one) => [one.name, one] as const))("%s", (_name, one) => {
    expect(run(one.tiles)).toEqual(one.expected);
  });

  it("has no tile on another, none lost and none outside, whatever hides", () => {
    const next = roller(7);
    for (let n = 0; n < 2000; n++) {
      const tiles = next();
      const places = run(tiles);
      expect(places.map((place) => place === null)).toEqual(tiles.map((tile) => tile.hidden === true));
      const shown = places.filter((place): place is At => place !== null);
      if (covers(shown) || shown.some(([col, row, cols]) => col < 0 || row < 0 || col + cols > 36)) throw new Error(JSON.stringify(tiles));
    }
  });
});
