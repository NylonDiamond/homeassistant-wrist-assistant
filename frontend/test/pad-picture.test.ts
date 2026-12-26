// The picture of an iPad page and the grid it is edited on: the frame, 36
// columns, the letters' cap, lanes that close up by themselves, and a drag that
// lands in the cell it is let go over.

import { describe, expect, it } from "vitest";

import { DEFAULT_PAD_SCREEN, padBarWindow, padDrawnSize, padModel, padPagesLayout, padScreen, renderPadBar } from "../src/pad-frame.js";
import { pageZoomCap } from "../src/page-kind.js";
import { phonePagesLayout } from "../src/phone-frame.js";
import { renderPageRowPicture } from "../src/library/row-picture.js";
import { firstFreeWatchCell, tileRectIn, watchTileRect } from "../src/watch-pages/edit.js";
import { fitPageRows, fitRowTop } from "../src/watch-pages/fit-rows.js";
import { type WatchPage, tileGeometry, watchPageHasHeader, watchPageLayout, watchPageTiles } from "../src/watch-pages/model.js";
import { oneLookZoomFactor } from "../src/watch-pages/one-look/metrics.js";
import { closeGap, makeItScroll, movePage, pageBlanks, pageGaps, settlePage } from "../src/watch-pages/pad-moves.js";
import { dropWords, movePageOf, openSpots, pageScreenRows, planMove, pullWords } from "../src/watch-pages/page-moving.js";
import { type WatchPagePreviewInput, renderWatchPagePreview, watchReflowPage } from "../src/watch-pages/preview.js";
import { cellRectPx, pointInCells, stageGrid } from "../src/watch-pages/stage.js";
import { tilesToPage } from "../src/watch-pages/to-page.js";

interface Tpl { strings: readonly string[]; values: unknown[] }
/** A template's text, its values in place. */
function flatten(node: unknown): string {
  if (node === undefined || node === null || typeof node === "symbol" || typeof node === "function") return "";
  if (Array.isArray(node)) return node.map(flatten).join("");
  if (typeof node !== "object") return String(node);
  const tpl = node as Partial<Tpl>;
  return tpl.strings === undefined ? "" : tpl.strings.map((s, i) => s + (i < tpl.values!.length ? flatten(tpl.values![i]) : "")).join("");
}

const tile = (id: string, gridCol: number, gridRow: number, colSpan: number, rowSpan: number, more: object = {}) =>
  ({ id, entityId: `light.${id}`, gridCol, gridRow, colSpan, rowSpan, ...more });
const padPage = (items: object[], more: object = {}): WatchPage => ({ id: "p", name: "Home", columns: 36, fitToScreen: true, items, ...more }) as unknown as WatchPage;
const placesOf = (page: WatchPage) => Object.fromEntries(watchPageTiles(page).map((t) => [t.id, [tileGeometry(t).col, tileGeometry(t).row]]));
/** The page as the moving rules read it, 21 rows on the screen. */
const board = (page: WatchPage) => movePageOf(page, "ipad", 21);

describe("the iPad's frame", () => {
  it("is as large as the iPad says, on its side, and an 11 inch one while it has not", () => {
    expect(padScreen("1366x1024")).toEqual({ width: 1366, height: 1024 });
    expect(padScreen("820x1180")).toEqual({ width: 1180, height: 820 });
    for (const not of [undefined, null, "", "402x874", "wide", "9000x5000"]) expect(padScreen(not)).toEqual(DEFAULT_PAD_SCREEN);
  });

  it("gives a page its whole width and no room for a name, with cells of about 30", () => {
    const layout = phonePagesLayout(padModel(), { look: "watch", light: true, titleRow: true });
    expect(layout).toEqual(padPagesLayout(padModel(), true));
    expect(layout.topRow.height).toBe(0);
    expect(layout.area).toEqual({ x: 20, y: 32, width: 1140, height: 716 });
    expect(layout.bottomBar.y).toBe(748);
    expect(watchPageLayout(padPage([tile("a", 24, 0, 12, 4)]), layout.area).unit).toBeCloseTo(29.7, 1);
    expect(padPagesLayout(padModel(undefined, true)).area).toMatchObject({ width: 780, height: 1076 });
  });

  it("has a border as wide on every side, whichever way it is held", () => {
    const [side, up] = [padDrawnSize(padModel()), padDrawnSize(padModel(undefined, true))];
    expect([up.width, up.height]).toEqual([side.height, side.width]);
  });

  it("names every page in its bar, and those round the one on the screen when they do not fit", () => {
    const pages = Array.from({ length: 20 }, (_, i) => ({ name: `Page number ${i}` }));
    expect(padBarWindow(pages.slice(0, 3), 0, 900)).toEqual({ from: 0, to: 3 });
    const middle = padBarWindow(pages, 10, 900);
    expect(middle.from).toBeLessThanOrEqual(10);
    expect(middle.to).toBeGreaterThan(10);
    expect(middle.to - middle.from).toBeLessThan(10);
    expect(padBarWindow(pages, 19, 900).to).toBe(20);
    expect(padBarWindow([], 0, 900)).toEqual({ from: 0, to: 0 });
    const drawn = flatten(renderPadBar(pages.slice(0, 2), 1, 1, 1180));
    expect(drawn).toContain("Page number 0");
    expect(drawn.match(/wa-pad-name on/g)).toHaveLength(1);
  });

  it("draws the page in it, with the bar and no home bar", () => {
    const phone = padPagesLayout(padModel());
    const page = padPage([tile("a", 0, 0, 12, 4), tile("b", 24, 0, 12, 4)]);
    const input: WatchPagePreviewInput = { page, pages: [page], screen: phone.area, scale: 1, phone, stateMode: "all-on" };
    const drawn = flatten(renderWatchPagePreview(input));
    expect(drawn).toMatch(/class="wa-phone ios[^>]* pad"/);
    expect(drawn).toContain("wa-pad-bar");
    expect(drawn).not.toContain("wa-phone-home");
    expect(pageScreenRows(input, page)).toBe(22);
  });

  it("stands in a list in an iPad's shape", () => {
    const size = (page: WatchPage) => {
      const [, w, h] = /width:(\d+)px;height:(\d+)px/.exec(flatten(renderPageRowPicture({ page, iphone: true, width: 100, maxHeight: 200 })))!;
      return Number(w) / Number(h);
    };
    expect(size(padPage([tile("a", 0, 0, 12, 4)]))).toBeCloseTo(1140 / 716, 1);
    expect(size({ ...padPage([tile("a", 0, 0, 12, 4)]), columns: undefined } as unknown as WatchPage)).toBeLessThan(1);
  });
});

describe("a page of 36 columns", () => {
  it("caps its letters, and an iPhone page's not", () => {
    expect(oneLookZoomFactor("phone", 60, pageZoomCap(padPage([])))).toBe(1.95);
    expect(oneLookZoomFactor("phone", 60, pageZoomCap({}))).toBeGreaterThan(1.95);
  });

  it("keeps a header to its own columns", () => {
    const page = padPage([{ ...tile("h", 0, 4, 12, 1), entityId: "divider.h" }, tile("a", 0, 5, 12, 4), tile("b", 12, 0, 12, 9)]);
    expect(watchPageHasHeader(page)).toBe(false);
    const layout = watchPageLayout(page, { width: 1140, height: 716 });
    const at = Object.fromEntries(layout.tiles.map((t) => [t.tile.id, t]));
    // Nothing is pulled up, so the two columns end together.
    expect(at.a!.y + at.a!.height).toBeCloseTo(at.b!.y + at.b!.height, 3);
    const rows = fitPageRows(page, 40, 200, 0)!;
    expect(fitRowTop(rows, 9, 2)).toBeLessThanOrEqual(203);
  });

  it("fits a page whose heading alone is under the least height of a tile", () => {
    const head = { ...tile("h", 0, 0, 12, 1), live: { face: "head" } };
    expect(fitPageRows(padPage([head, tile("a", 0, 1, 12, 20)]), 40, 600)).toBeDefined();
    expect(fitPageRows(padPage([tile("h", 0, 0, 12, 1), tile("a", 0, 1, 12, 20)]), 40, 600)).toBeUndefined();
  });

  it("clamps a tile to the page, and an iPhone's to 12 as before", () => {
    expect(tileRectIn(tile("a", 30, 0, 12, 4) as never, 36)).toEqual({ col: 24, row: 0, colSpan: 12, rowSpan: 4 });
    expect(watchTileRect(tile("a", 30, 0, 12, 4) as never)).toEqual({ col: 0, row: 0, colSpan: 12, rowSpan: 4 });
    expect(firstFreeWatchCell(padPage([tile("a", 0, 0, 12, 4)]), 12, 4)).toEqual({ row: 0, col: 12 });
  });

  it("closes up the lane that lost a tile and no other", () => {
    const page = padPage([
      tile("l1", 0, 0, 12, 4, { hideWhenInactive: true }), tile("l2", 0, 4, 12, 4),
      tile("m1", 12, 0, 12, 4), tile("m2", 12, 4, 12, 4),
      tile("r1", 24, 0, 12, 8), tile("foot", 0, 8, 36, 3),
    ]);
    const state = (on: boolean) => ({ "light.l1": { entity_id: "light.l1", state: on ? "on" : "off", attributes: {} } }) as never;
    expect(watchReflowPage(page, state(true), undefined, undefined, "iphone")).toBe(page);
    expect(placesOf(watchReflowPage(page, state(false), undefined, undefined, "iphone"))).toEqual({
      l2: [0, 0], m1: [12, 0], m2: [12, 4], r1: [24, 0], foot: [0, 8],
    });
  });

  it("lets what is under every lane follow", () => {
    const page = padPage([tile("l1", 0, 0, 18, 4, { hideWhenInactive: true }), tile("r1", 18, 0, 18, 4, { hideWhenInactive: true }), tile("foot", 0, 4, 36, 3)]);
    const off = Object.fromEntries(["l1", "r1"].map((id) => [`light.${id}`, { entity_id: `light.${id}`, state: "off", attributes: {} }])) as never;
    expect(placesOf(watchReflowPage(page, off, undefined, undefined, "iphone"))).toEqual({ foot: [0, 0] });
  });
});

describe("editing on 36 columns", () => {
  const grid = stageGrid(1140, 4, 1, 0, 36);
  const page = padPage([tile("a", 0, 0, 12, 4), tile("b", 12, 0, 12, 4), tile("c", 24, 0, 12, 8)]);

  it("reads the cell under the pointer", () => {
    const box = cellRectPx(grid, { col: 24, row: 2, colSpan: 12, rowSpan: 4 });
    const at = pointInCells(grid, box.left + 1, box.top + 1);
    expect(Math.round(at.x)).toBe(24);
    expect(Math.round(at.y)).toBe(2);
    expect(box.left + box.width).toBeCloseTo(1140, 3);
  });

  it("changes places with a tile as large, on a full screen too", () => {
    const full = board(padPage([tile("a", 0, 0, 12, 10), tile("b", 0, 10, 12, 11), tile("c", 12, 0, 12, 21), tile("d", 24, 0, 12, 10), tile("e", 24, 10, 12, 11)]));
    expect(movePage(full, { do: "drop", id: "A", left: 22, top: 2, x: 28, y: 6 } as never)).toMatchObject({ how: "swap", changed: ["A", "D"], places: { A: { col: 24, row: 0 }, D: { col: 0, row: 0 } } });
  });

  it("names the tile it changes places with", () => {
    const on = board(padPage([tile("a", 0, 0, 12, 10), tile("d", 24, 0, 12, 10)]));
    const plan = planMove(padPage([tile("a", 0, 0, 12, 10), tile("d", 24, 0, 12, 10)]), on, { do: "drop", id: "A", left: 22, top: 2, x: 28, y: 6 } as never);
    const words = dropWords(plan, on, { ids: ["a"], keepSizes: false, key: "Option", nameOf: (id: string) => (id === "D" ? "Desk Lamp" : id) } as never);
    expect(words).toContain("Desk Lamp");
  });

  it("runs no page past the last row", () => {
    const long = board(padPage([tile("a", 0, 0, 12, 100), tile("b", 0, 100, 12, 95)], { fitToScreen: false }));
    expect(movePage(long, { do: "pull", id: "A", side: "bottom", rows: 5 } as never).places.A).toMatchObject({ rowSpan: 105 });
    expect(movePage(long, { do: "pull", id: "A", side: "bottom", rows: 6 } as never).changed).toEqual([]);
  });

  it("drops a tile where it is let go, or right under the last one near it", () => {
    const on = board(page);
    expect(on.columns).toBe(36);
    expect(movePage(on, { do: "drop", id: "A", left: 12, top: 5, x: 14, y: 6 } as never).places.A).toMatchObject({ col: 12, row: 4 });
    expect(movePage(on, { do: "drop", id: "A", left: 12, top: 9, x: 14, y: 10 } as never).places.A).toMatchObject({ col: 12, row: 9 });
    const { page: after } = planMove(page, on, { do: "drop", id: "A", left: 24, top: 0, x: 26, y: 1 } as never);
    // On a tile as wide the two trade places.
    expect(placesOf(after)).toEqual({ a: [24, 0], b: [12, 0], c: [0, 0] });
    // Never past the last column.
    expect(movePage(on, { do: "drop", id: "A", left: 33, top: 12, x: 34, y: 13 } as never).places.A).toMatchObject({ col: 24, row: 12 });
  });

  it("pulls an edge past 12 columns, and says of how many", () => {
    const on = board(page);
    // It rests on the lines of the columns, the nearest one.
    expect(movePage(on, { do: "pull", id: "A", side: "right", cols: 5 } as never).how).toBe("none");
    const pulled = movePage(on, { do: "pull", id: "A", side: "right", cols: 8 } as never);
    expect(pulled.places.A).toMatchObject({ col: 0, colSpan: 24 });
    expect(pulled.places.B).toMatchObject({ col: 12, row: 4 });
    expect(pullWords(planMove(page, on, { do: "pull", id: "A", side: "right", cols: 8 } as never), on, "A", "right")).toContain("of 36");
  });

  it("adds at the pointer, in a gap, and in the first free place", () => {
    const on = board(page);
    const add = (at?: unknown) => movePage(on, { do: "add", tile: { id: "N", kind: "light" }, ...(at === undefined ? {} : { at }) } as never).places.N!;
    expect(add({ x: 18, y: 8 }).col).toBeGreaterThanOrEqual(12);
    expect(add()).toMatchObject({ col: 0, row: 4 });
    expect(add({ col: 12, row: 4, colSpan: 12, rowSpan: 4 })).toMatchObject({ col: 12, row: 4 });
    expect(pageGaps(on).every((g) => g.col + g.colSpan <= 36)).toBe(true);
    expect(openSpots(on, 100).some((s) => s.place.col === 12 && s.place.row === 4)).toBe(true);
  });

  it("refuses what runs off one screen, and offers a page that scrolls", () => {
    // Headers give no rows.
    const full = board(padPage([0, 12, 24].flatMap((col) => Array.from({ length: 21 }, (_, row) => tile(`h${col}x${row}`, col, row, 12, 1, { entityId: "divider.h" })))));
    const add = { do: "add", tile: { id: "N", kind: "light" } } as never;
    expect(movePage(full, add).how).toBe("full");
    expect(makeItScroll(full, add).places.N).toMatchObject({ row: 21 });
  });

  it("closes nothing by itself, and settles two people's moves", () => {
    const on = board(page);
    expect(pageBlanks(on)).toEqual([]);
    // Only when it is asked: the tile over the place grows into it.
    expect(closeGap(on, { col: 0, row: 4, colSpan: 12, rowSpan: 4 })).toMatchObject({ changed: ["A"], places: { A: { row: 0, rowSpan: 5 } } });
    const met = { ...on, tiles: on.tiles.map((t) => (t.id === "B" ? { ...t, col: 0 } : t)) };
    expect(settlePage(met, ["B"]).places).toMatchObject({ A: { row: 4 }, B: { row: 0 } });
  });

  it("puts tiles from another page under the column that ends first", () => {
    const source = padPage([tile("n", 24, 7, 12, 3)], { id: "q" });
    const there = tilesToPage(source, ["n"], page, "ipad", "copy", { rowsOf: () => 21 });
    expect(Object.entries(placesOf(there.page)).find(([id]) => there.added.includes(id))![1]).toEqual([0, 4]);
  });
});
