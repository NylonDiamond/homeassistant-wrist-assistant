// The picture in the copy dialog is the page Home Assistant makes: the cases it
// writes and runs too (`tests/test_pad_copies.py`). An iPad's page on an iPhone,
// and iPhone pages beside each other on an iPad's page.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { pageForOtherKind } from "../src/watch-pages/copy-to-kind.js";
import { type WatchPage, type WatchPageTile, tileEntityId, tileKind, watchPageTiles } from "../src/watch-pages/model.js";
import { joinedPadPage } from "../src/watch-pages/pad-join.js";
import { narrow } from "../src/watch-pages/pad-narrow.js";

type At = [number, number, number, number];
const read = <T>(...path: string[]): T => JSON.parse(readFileSync(join(__dirname, ...path), "utf8")) as T;
const cases = <T>(name: string): T[] => read("fixtures-pages", "copy", `${name}.json`);
type Made = Record<string, { ipad: WatchPage }>;
const { pages, pad_pages: padPages } = read<{ pages: Made; pad_pages: Made }>("..", "..", "tests", "fixtures", "live_pages", "pages.json");

const placeOf = (tile: WatchPageTile): At => [tile.gridCol, tile.gridRow, tile.colSpan, tile.rowSpan] as At;

describe("36 columns in 12", () => {
  it.each(cases<{ name: string; tiles: At[]; expected: At[] }>("narrow").map((one) => [one.name, one] as const))("%s", (_name, one) => {
    const made = narrow(one.tiles.map(([col, row, colSpan, rowSpan]) => ({ col, row, colSpan, rowSpan })));
    expect(made.map(({ col, row, colSpan, rowSpan }) => [col, row, colSpan, rowSpan])).toEqual(one.expected);
  });

  it.each(cases<{ page: string; expected: unknown[] }>("to_phone").map((one) => [one.page, one] as const))("the ready-made page %s on an iPhone", (name, one) => {
    const { page: made } = pageForOtherKind({ ...pages[name], ...padPages[name] }.ipad!, "iphone");
    for (const key of ["columns", "fitToScreen", "tileGap"]) expect(made).not.toHaveProperty(key);
    expect(watchPageTiles(made).map((tile) => [tileEntityId(tile).split(".")[0], ...placeOf(tile)])).toEqual(one.expected);
  });

  it("keeps a space between the tiles that somebody picked", () => {
    const made = pageForOtherKind({ id: "P", name: "Wall", columns: 36, fitToScreen: true, tileGap: "medium", items: [] } as unknown as WatchPage, "iphone").page;
    expect(made).toMatchObject({ tileGap: "medium" });
    expect(made).not.toHaveProperty("fitToScreen");
  });
});

/** A page without what is made anew each time (`_plain` in the Python test). */
function plain(page: WatchPage): unknown {
  const groups = page.groups as { id: string }[];
  const { id: _id, ...rest } = page;
  return {
    ...rest,
    groups: groups.map(({ id: _own, ...group }) => group),
    items: watchPageTiles(page).map(({ id: _own, ...tile }) => ({
      ...tile,
      ...(["live", "divider"].includes(tileKind(tileEntityId(tile as WatchPageTile))) ? { entityId: tileKind(tileEntityId(tile as WatchPageTile)) } : {}),
      ...("groupId" in tile ? { groupId: groups.findIndex((group) => group.id === tile.groupId) } : {}),
    })),
  };
}

describe("pages beside each other", () => {
  interface Join { name: string; called?: string; pages: WatchPage[]; expected: unknown; left_out: number }
  it.each(cases<Join>("join").map((one) => [one.name, one] as const))("%s", (_name, one) => {
    const { page: made, leftOut } = joinedPadPage(one.pages.map((page, i) => ({ ...page, id: `P${i}` })), one.called === undefined ? {} : { name: one.called });
    expect(plain(made)).toEqual(one.expected);
    expect(leftOut).toHaveLength(one.left_out);
  });
});
