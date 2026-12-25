// An iPhone page made to fill an iPad: the cases Home Assistant writes and runs
// too (`fixtures-pages/copy/pad.json`, `tests/test_pad_fill.py`).

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { WatchPage } from "../src/watch-pages/model.js";
import { watchPageTiles } from "../src/watch-pages/model.js";
import { type PadPlace, fill, padTiles, share } from "../src/watch-pages/pad-fill.js";

type At = [number, number, number, number];
interface Case { name: string; do: "fill" | "share"; columns: number; rows?: number; tiles: { at: At; face?: string }[]; expected: At[] }

const CASES = JSON.parse(readFileSync(join(__dirname, "fixtures-pages", "copy", "pad.json"), "utf8")) as Case[];
const { pages } = JSON.parse(readFileSync(join(__dirname, "..", "..", "tests", "fixtures", "live_pages", "pages.json"), "utf8")) as { pages: Record<string, Record<"iphone", WatchPage>> };

const placeOf = ({ col, row, colSpan, rowSpan }: PadPlace): At => [col, row, colSpan, rowSpan];

describe("an iPhone page on an iPad", () => {
  it.each(CASES.map((one) => [one.name, one] as const))("%s", (_name, one) => {
    const tiles = one.tiles.map(({ at: [col, row, colSpan, rowSpan], face }) => ({ col, row, colSpan, rowSpan, ...(face === undefined ? {} : { face }) }));
    const places = one.do === "fill" ? fill(tiles, one.columns, one.rows) : share(tiles, one.columns);
    expect(places.map(placeOf)).toEqual(one.expected);
  });

  it("keeps every tile and what it holds, and leaves the page it came from alone", () => {
    const page = pages["kitchen"]!.iphone;
    const before = JSON.stringify(page);
    const made = padTiles(watchPageTiles(page));
    expect(JSON.stringify(page)).toBe(before);
    const plain = (tiles: readonly unknown[]) => new Set(tiles.map((tile) => JSON.stringify({ ...(tile as object), gridCol: 0, gridRow: 0, colSpan: 0, rowSpan: 0 })));
    expect(plain(made)).toEqual(plain(watchPageTiles(page)));
    expect(Math.max(...made.map((tile) => Number(tile.gridCol) + Number(tile.colSpan)))).toBe(36);
    expect(padTiles([])).toEqual([]);
  });
});
