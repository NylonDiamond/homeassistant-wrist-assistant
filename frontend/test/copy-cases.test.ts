// Where the tiles go when a page is copied to the other kind of device: the
// cases Home Assistant runs too (`fixtures-pages/copy`, whose README says the
// rule; `tests/test_copy_cases.py`), and its ready-made pages, which have no
// holes on the other device either.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { pageForOtherKind } from "../src/watch-pages/copy-to-kind.js";
import { type WatchPage, type WatchPageTile, tileGeometry, watchPageTiles } from "../src/watch-pages/model.js";

type At = [number, number, number, number];
interface Case { name: string; to: "watch" | "iphone"; tiles: ({ id: string; entityId: string; at: At } & Record<string, unknown>)[]; expected: Record<string, At> }

const FOLDER = join(__dirname, "fixtures-pages", "copy");
const WRITE = process.env.WRITE_COPY_CASES === "1";

const placeOf = (tile: WatchPageTile): At => {
  const { col, row, colSpan, rowSpan } = tileGeometry(tile);
  return [col, row, colSpan, rowSpan];
};

function run(one: Case): Record<string, At> {
  const items = one.tiles.map(({ at: [gridCol, gridRow, colSpan, rowSpan], ...tile }) => ({ ...tile, gridCol, gridRow, colSpan, rowSpan }));
  const made = pageForOtherKind({ id: "P", name: "Home", items } as unknown as WatchPage, one.to).page;
  return Object.fromEntries(watchPageTiles(made).map((tile) => [tile.id, placeOf(tile)]));
}

function holes(tiles: readonly WatchPageTile[]): number {
  const cells = new Set(tiles.map(placeOf).flatMap(([col, row, cols, rows]) => Array.from({ length: cols * rows }, (_, i) => `${col + (i % cols)} ${row + Math.floor(i / cols)}`)));
  return 12 * Math.max(...tiles.map(placeOf).map(([, row, , rows]) => row + rows)) - cells.size;
}

describe.each(["cases", "many"])("a page copied to the other kind of device: %s", (file) => {
  const path = join(FOLDER, `${file}.json`);
  const cases = JSON.parse(readFileSync(path, "utf8")) as Case[];
  if (WRITE) {
    writeFileSync(path, `[\n${cases.map((one) => JSON.stringify({ ...one, expected: run(one) })).join(",\n")}\n]\n`);
  }
  it.each(cases.map((one) => [one.name, one] as const))("%s", (_name, one) => {
    const made = run(one);
    if (!WRITE) expect(made).toEqual(one.expected);
    // No two tiles lie on each other.
    const places = Object.values(made).flatMap(([col, row, cols, rows]) => Array.from({ length: cols * rows }, (_, i) => `${col + (i % cols)} ${row + Math.floor(i / cols)}`));
    expect(new Set(places).size).toBe(places.length);
  });
});

describe("a ready-made page", () => {
  const { pages } = JSON.parse(readFileSync(join(__dirname, "..", "..", "tests", "fixtures", "live_pages", "pages.json"), "utf8")) as { pages: Record<string, Record<"iphone" | "watch", WatchPage>> };
  it.each(Object.keys(pages))("%s has no holes on the other device", (name) => {
    expect(holes(watchPageTiles(pageForOtherKind(pages[name]!.iphone, "watch").page))).toBe(0);
    expect(holes(watchPageTiles(pageForOtherKind(pages[name]!.watch, "iphone").page))).toBe(0);
  });
});
