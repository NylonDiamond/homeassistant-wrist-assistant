// The moving rules on a page as it is stored (`page-moving.ts`), the edit that
// writes their places (`edit.ts`), the pointer in cells (`stage.ts`) and the
// looks of a whole page (`page-looks.ts`). The rules themselves have
// their own cases in `page-moves.test.ts`.

import { describe, expect, it } from "vitest";

import type { HassEntityState } from "../src/ha-api.js";
import { readyLookOf, tileWithReadyLook } from "../src/watch-pages/arrange-looks.js";
import { setWatchTilePlaces, watchPageWithPlaces, watchTileMoveIds } from "../src/watch-pages/edit.js";
import { fitsOnScreen } from "../src/watch-pages/fit-rows.js";
import { type WatchPage, type WatchPageTile, type WatchPagesDocument, tileGeometry, watchPageTiles } from "../src/watch-pages/model.js";
import { mergeWatchPages } from "../src/watch-pages/merge.js";
import { settleMergedWatchPages } from "../src/watch-pages/page-settings-model.js";
import { lostStyles, resolveTileStyles, shownDocument, storeShownEdit } from "../src/watch-pages/page-styles.js";
import { PAGE_LOOKS, type PageControl, type PageLook, pageControlOf, pageLookChanges, pageLookOf, pageLooksOffered, withPageControl, withPageLook } from "../src/watch-pages/page-looks.js";
import type { MovePage, PageMove } from "../src/watch-pages/page-moves.js";
import { type TileSize, closingSpots, dropWords, moveChanges, movePageOf, openSpots, placeAddedTiles, planMove, planPull, pullWords, withMove, withMoveScrolling, withTileSizes, withTilesReplaced } from "../src/watch-pages/page-moving.js";
import { cellRectPx, cornerInCells, pointInCells, rowTopPx, stageGrid, withFitRows } from "../src/watch-pages/stage.js";
import { addWatchTile } from "../src/watch-pages/tile-new.js";
import { watchTileControl } from "../src/watch-pages/tile-control-model.js";

const PAGE = "11111111-1111-4111-8111-111111111111";
type Box = [col: number, row: number, colSpan: number, rowSpan: number];

const tile = (id: string, entityId: string, [gridCol, gridRow, colSpan, rowSpan]: Box, more: object = {}) =>
  ({ id, entityId, customLabel: id, gridCol, gridRow, colSpan, rowSpan, ...more }) as unknown as WatchPageTile;
const documentOf = (items: unknown[], more: object = {}): WatchPagesDocument =>
  ({ schemaVersion: 1, pages: [{ id: PAGE, name: "Hall", items, ...more }] }) as unknown as WatchPagesDocument;
const pageIn = (document: WatchPagesDocument): WatchPage => (document.pages as WatchPage[])[0]!;
const boxes = (page: WatchPage): Record<string, Box> =>
  Object.fromEntries(watchPageTiles(page).map((t) => { const g = tileGeometry(t); return [String(t.id), [g.col, g.row, g.colSpan, g.rowSpan] as Box]; }));

/** A and B side by side, C under them the whole width. */
const THREE = [tile("a", "light.a", [0, 0, 6, 4]), tile("b", "light.b", [6, 0, 6, 4]), tile("c", "light.c", [0, 4, 12, 4])];

describe("a page for the moving rules", () => {
  it("carries each tile's place, kind, control and group, on this device, one screen or not", () => {
    const states = { "light.a": { entity_id: "light.a", state: "on", attributes: { supported_color_modes: ["brightness"] } } } as unknown as Record<string, HassEntityState>;
    const page = pageIn(documentOf([
      tile("a", "light.a", [0, 0, 6, 4], { tileControl: "slider", groupId: "g1" }),
      tile("s", "spacer.1", [6, 0, 6, 4], { groupId: "" }),
    ], { watchFitToScreen: true }));
    const on = movePageOf(page, "watch", 12, states);
    expect(on).toEqual({ device: "watch", rows: 12, one: true, tiles: [
      { id: "A", kind: "light", control: "slider", group: "G1", col: 0, row: 0, colSpan: 6, rowSpan: 4 },
      { id: "S", kind: "spacer", col: 6, row: 0, colSpan: 6, rowSpan: 4 },
    ] });
    expect(movePageOf(page, "iphone", 30, states).one).toBe(false);
  });

  it("makes up a name for a tile with no id, or one an earlier tile has", () => {
    const page = pageIn(documentOf([tile("a", "light.a", [0, 0, 6, 4]), { entityId: "light.x" }, tile("A", "light.y", [0, 4, 6, 4])]));
    const ids = watchTileMoveIds(page);
    expect(ids[0]).toBe("A");
    expect(new Set(ids).size).toBe(3);
    expect(ids.slice(1)).toEqual(["#1", "#2"]);
  });
});

describe("writing the places", () => {
  it("gives a moved tile its four numbers and leaves every other tile the very object it was", () => {
    const document = documentOf([...THREE, "junk"], { note: "kept" });
    const next = setWatchTilePlaces(document, PAGE, { A: { col: 6, row: 0, colSpan: 6, rowSpan: 4 }, B: { col: 0, row: 0, colSpan: 6, rowSpan: 4 }, C: { col: 0, row: 4, colSpan: 12, rowSpan: 4 } });
    expect(boxes(pageIn(next))).toMatchObject({ a: [6, 0, 6, 4], b: [0, 0, 6, 4] });
    const was = pageIn(document).items as unknown[], items = pageIn(next).items as unknown[];
    expect(items[2]).toBe(was[2]);
    expect(items[3]).toBe("junk");
    expect(items[0]).toMatchObject({ entityId: "light.a", customLabel: "a" });
    expect((pageIn(next) as { note?: string }).note).toBe("kept");
  });

  it("is the very document when nothing moves, a tile is unknown, or the page is", () => {
    const document = documentOf(THREE);
    const page = pageIn(document);
    expect(setWatchTilePlaces(document, PAGE, { A: { col: 0, row: 0, colSpan: 6, rowSpan: 4 } })).toBe(document);
    expect(setWatchTilePlaces(document, PAGE, { NOBODY: { col: 1, row: 1, colSpan: 1, rowSpan: 1 } })).toBe(document);
    expect(setWatchTilePlaces(document, "other", { A: { col: 1, row: 0, colSpan: 6, rowSpan: 4 } })).toBe(document);
    expect(watchPageWithPlaces(page, {})).toBe(page);
  });
});

describe("a planned move", () => {
  const on = (page: WatchPage, more: Partial<MovePage> = {}): MovePage => ({ ...movePageOf(page, "iphone", 30), ...more });
  const document = documentOf(THREE);
  const page = pageIn(document);

  it("draws the page it would leave, and the same places go in the document", () => {
    const swap = planMove(page, on(page), { do: "drop", id: "A", x: 9, y: 2, left: 6, top: 0 });
    expect(swap.result.how).toBe("swap");
    expect(boxes(swap.page)).toMatchObject({ a: [6, 0, 6, 4], b: [0, 0, 6, 4], c: [0, 4, 12, 4] });
    expect(pageIn(withMove(document, PAGE, swap.result))).toEqual(swap.page);
  });

  it("is the page and the document as they are when it changes nothing", () => {
    const home = planMove(page, on(page), { do: "drop", id: "A", x: 3, y: 2, left: 0, top: 0 });
    expect(moveChanges(home.result)).toBe(false);
    expect(home.page).toBe(page);
    expect(withMove(document, PAGE, home.result)).toBe(document);
    expect(moveChanges(undefined)).toBe(false);
  });

  it("made to scroll, turns the page's One screen off in the same document", () => {
    const full = documentOf(THREE, { fitToScreen: true });
    const p = pageIn(full);
    const tight = on(p, { rows: 8 });
    const pull: PageMove = { do: "pull", id: "C", side: "bottom", cols: 0, rows: 6 };
    expect(planMove(p, tight, pull).result.full).toBe("screen");
    const next = withMoveScrolling(full, PAGE, tight, pull)!;
    expect(fitsOnScreen(pageIn(next), "iphone")).toBe(false);
    expect(boxes(pageIn(next)).c).toEqual([0, 4, 12, 10]);
    expect(withMoveScrolling(full, PAGE, tight, { do: "tidy" })).toBeUndefined();
  });

  it("says beside the pointer what a drop would do", () => {
    const options = { ids: ["A"], keepSizes: false, key: "Option", nameOf: (id: string) => ({ B: "Lamp", C: "Fan" })[id] ?? "?" };
    const words = (move: PageMove, more: Partial<typeof options> = {}, at = on(page)) => dropWords(planMove(page, at, move), at, { ...options, ...more });
    expect(words({ do: "drop", id: "A", x: 9, y: 2, left: 6, top: 0 })).toBe("Swap with Lamp");
    expect(words({ do: "drop", id: "A", x: 3, y: 2, left: 0, top: 0 })).toBe("Back where it was");
    expect(words({ do: "drop", id: "A", x: 6, y: 8, left: 3, top: 6 })).toBe("A row of its own");
    const two = { ids: ["A", "B"] };
    expect(words({ do: "dropMany", ids: ["A", "B"], cols: 0, rows: 4, y: 8 }, two)).toBe("Move 2 tiles here");
    expect(words({ do: "dropMany", ids: ["A", "B"], cols: 0, rows: 0, y: 2 }, two)).toBe("Back where it was");
    // Option held where only a trade of sizes would do.
    const tall = pageIn(documentOf([THREE[0]!, THREE[1]!, tile("c", "light.c", [0, 4, 6, 8])]));
    const over = on(tall);
    const drop = { do: "drop", id: "A", x: 3, y: 8, left: 0, top: 6 } as const;
    expect(dropWords(planMove(tall, over, drop), over, options)).toBe("Swap with Fan");
    expect(dropWords(planMove(tall, over, { ...drop, keepSizes: true }), over, { ...options, keepSizes: true })).toBe("No room at this size. Let go of Option to swap");
  });

  it("says the size an edge asks for, and that the screen is full", () => {
    const words = (id: string, side: "left" | "right" | "bottom" | "corner", cols: number, rows: number, at = on(page)) =>
      pullWords(planMove(page, at, { do: "pull", id, side, cols, rows }), at, id, side);
    expect(words("A", "right", -2, 0)).toBe("4 of 12");
    expect(words("C", "bottom", 0, 2)).toBe("6 tall");
    expect(words("A", "corner", 0, 0)).toBe("6 wide, 4 tall");
    expect(words("C", "bottom", 0, 6, on(page, { rows: 8, one: true }))).toBe("This screen is full");
  });

  it("stops a pull at the page's last row rather than give the tile back its old size", () => {
    const pull = (id: string, side: "bottom" | "corner", cols: number, rows: number, of = page) => {
      const planned = planPull(of, on(of), { do: "pull", id, side, cols, rows });
      return boxes(planned.page);
    };
    // C is the last tile: rows 4 to 200 are its own.
    expect(pull("C", "bottom", 0, 5000).c).toEqual([0, 4, 12, 196]);
    expect(pull("C", "bottom", 0, 192).c).toEqual([0, 4, 12, 196]);
    expect(pull("C", "bottom", 0, 191).c).toEqual([0, 4, 12, 195]);
    // A pushes C ahead of it, until C is at the end.
    const pushed = pull("A", "corner", 0, 5000);
    expect(pushed.c).toEqual([0, 196, 12, 4]);
    expect(pushed.a).toEqual([0, 0, 6, 196]);
    // A page on one screen keeps to its screen, and an edge pulled up asks as before.
    const tight = on(page, { rows: 8, one: true });
    const move = { do: "pull", id: "C", side: "bottom", cols: 0, rows: 500 } as const;
    expect(planPull(page, tight, move)).toEqual(planMove(page, tight, move));
    expect(pull("C", "bottom", 0, -1).c).toEqual([0, 4, 12, 3]);
  });
});

describe("the open spots", () => {
  const spots = (items: WatchPageTile[], one = false) => openSpots({ ...movePageOf(pageIn(documentOf(items)), "iphone", 30), one }, 500);

  it("are the gaps, then the end of a page that scrolls", () => {
    expect(spots(THREE)).toEqual([{ place: { col: 0, row: 8, colSpan: 12, rowSpan: 3 }, end: true }]);
    const gap = spots([THREE[0]!, THREE[2]!]);
    expect(gap[0]).toEqual({ place: { col: 6, row: 0, colSpan: 6, rowSpan: 4 } });
    expect(gap[1]!.end).toBe(true);
  });

  it("have no end on one screen, one on an empty page, and none past the last row a page may have", () => {
    expect(spots(THREE, true).some((s) => s.end === true)).toBe(false);
    expect(spots([])).toEqual([{ place: { col: 0, row: 0, colSpan: 12, rowSpan: 3 }, end: true }]);
    expect(openSpots(movePageOf(pageIn(documentOf(THREE)), "iphone", 30), 9)).toEqual([]);
  });
});

describe("the places that can close", () => {
  const spots = (items: WatchPageTile[], one = false) => closingSpots({ ...movePageOf(pageIn(documentOf(items)), "iphone", 30), one });
  const at = (item: WatchPageTile, gridCol: number, gridRow: number, colSpan: number, rowSpan: number): WatchPageTile => ({ ...item, gridCol, gridRow, colSpan, rowSpan });

  it("are the gaps and the strips too small for a tile, but not the end of the page", () => {
    expect(spots(THREE)).toEqual([]);
    expect(spots([at(THREE[0]!, 0, 0, 5, 6), at(THREE[1]!, 5, 0, 7, 4), at(THREE[2]!, 0, 7, 12, 4)])).toEqual([
      { place: { col: 5, row: 4, colSpan: 7, rowSpan: 3 } },
      { place: { col: 0, row: 6, colSpan: 5, rowSpan: 1 }, small: true },
    ]);
  });

  it("leave out one that only a tile of a fixed size is beside", () => {
    expect(spots([{ ...at(THREE[0]!, 0, 0, 8, 4), entityId: "designer.a" }, at(THREE[1]!, 0, 4, 12, 3)])).toEqual([]);
  });
});

describe("placing a new tile", () => {
  const add = (before: WatchPagesDocument, entityId: string, id: string, options: Parameters<typeof placeAddedTiles>[5] = {}, rows = 30) => {
    const next = addWatchTile(before, PAGE, { id, entityId } as unknown as WatchPageTile);
    expect(next).not.toBe(before);
    const page = pageIn(before);
    return placeAddedTiles(page, next, pageIn(next), PAGE, movePageOf(page, "iphone", rows), options);
  };

  it("fills the gap it was opened from, and leaves the rest where it was", () => {
    const placed = add(documentOf([THREE[0]!, THREE[2]!]), "switch.new", "n", { at: { col: 6, row: 0, colSpan: 6, rowSpan: 4 } });
    expect(boxes(pageIn(placed.document!))).toEqual({ a: [0, 0, 6, 4], c: [0, 4, 12, 4], n: [6, 0, 6, 4] });
  });

  it("goes under the last tile from the spot at the end", () => {
    const placed = add(documentOf(THREE), "switch.new", "n", { at: "end" });
    expect(boxes(pageIn(placed.document!)).n![1]).toBe(8);
  });

  it("adds nothing on a full screen, and hands back the page made to scroll", () => {
    const placed = add(documentOf([tile("a", "light.a", [0, 0, 12, 2]), tile("b", "light.b", [0, 2, 12, 2])], { fitToScreen: true }), "climate.new", "n", { at: "end" }, 4);
    expect(placed.document).toBeUndefined();
    expect(fitsOnScreen(pageIn(placed.scrolling!), "iphone")).toBe(false);
    expect(boxes(pageIn(placed.scrolling!)).n![1]).toBe(4);
  });

  it("is the document as it came when nothing was added", () => {
    const document = documentOf(THREE);
    expect(placeAddedTiles(pageIn(document), document, pageIn(document), PAGE, movePageOf(pageIn(document), "iphone", 30)).document).toBe(document);
  });
});

describe("a setting that asks for a size", () => {
  const sized = (document: WatchPagesDocument, device: "watch" | "iphone", rows: number, ...sizes: TileSize[]) =>
    withTileSizes(document, PAGE, movePageOf(pageIn(document), device, rows), sizes);
  const foot = (page: WatchPage) => Math.max(...Object.values(boxes(page)).map(([, row, , rows]) => row + rows));

  it("never goes past the foot of a one screen page, and offers the page that scrolls", () => {
    // A camera at the top of a full page of 22 rows, its picture 16:9.
    const full = documentOf([tile("cam", "camera.front", [0, 0, 6, 4]), tile("a", "light.a", [6, 0, 6, 4]),
      ...[4, 7, 10, 13, 16, 19].map((row) => tile(`r${row}`, `light.r${row}`, [0, row, 12, 3]))], { fitToScreen: true });
    const got = sized(full, "iphone", 22, { id: "cam", cols: 12, rows: 20 });
    expect(got.full).toBe("screen");
    expect(foot(pageIn(got.document!))).toBeLessThanOrEqual(22);
    expect(fitsOnScreen(pageIn(got.document!), "iphone")).toBe(true);
    expect(fitsOnScreen(pageIn(got.scrolling!), "iphone")).toBe(false);
    expect(boxes(pageIn(got.scrolling!)).cam).toEqual([0, 0, 12, 20]);
  });

  it("leaves no hole on a watch page when the tile gets smaller", () => {
    const got = sized(documentOf([tile("cam", "camera.front", [0, 0, 12, 7]), tile("a", "light.a", [0, 7, 12, 3])]), "watch", 13, { id: "cam", rows: 4 });
    expect(boxes(pageIn(got.document!))).toEqual({ cam: [0, 0, 12, 4], a: [0, 4, 12, 3] });
    expect(got.full).toBeUndefined();
  });

  it("gives a designer tile the very shape that was picked", () => {
    const got = sized(documentOf([tile("d", "designer.X", [0, 0, 6, 4]), tile("a", "light.a", [0, 4, 12, 3])]), "iphone", 22, { id: "d", cols: 12, rows: 12 });
    expect(boxes(pageIn(got.document!))).toEqual({ d: [0, 0, 12, 12], a: [0, 12, 12, 3] });
  });

  it("sizes several tiles, each making its room", () => {
    const got = sized(documentOf(THREE), "iphone", 22, { id: "a", cols: 12, rows: 6 }, { id: "c", rows: 6 });
    const at = boxes(pageIn(got.document!));
    expect([at.a, at.c![3]]).toEqual([[0, 0, 12, 6], 6]);
  });
});

describe("tiles taken out for others", () => {
  const swapped = (before: WatchPagesDocument, gone: readonly string[], made: readonly WatchPageTile[], device: "watch" | "iphone", rows = 22) => {
    const page = pageIn(before);
    const next = { ...before, pages: [{ ...page, items: [...watchPageTiles(page).filter((t) => !gone.includes(t.id as string)), ...made] }] } as WatchPagesDocument;
    return withTilesReplaced(page, next, PAGE, movePageOf(page, device, rows));
  };
  const cams = (...ids: string[]) => ids.map((id) => tile(id, `camera.${id}`, [0, 0, 4, 4]) as unknown as WatchPageTile);

  it("puts them where the others were, side by side, with no empty rows left", () => {
    const before = documentOf([tile("a", "light.a", [0, 0, 12, 3]), tile("g", "multicam.G", [0, 3, 12, 8]), tile("b", "light.b", [0, 11, 12, 3])]);
    for (const device of ["watch", "iphone"] as const) {
      expect(boxes(pageIn(swapped(before, ["g"], cams("x", "y", "z"), device).document!)))
        .toEqual({ a: [0, 0, 12, 3], x: [0, 3, 4, 4], y: [4, 3, 4, 4], z: [8, 3, 4, 4], b: [0, 7, 12, 3] });
    }
  });

  it("leaves no empty rows in the column they were in on an iPad page", () => {
    const tall = [tile("m", "light.m", [12, 0, 12, 14]), tile("r", "light.r", [24, 0, 12, 14])];
    const before = documentOf([tile("a", "light.a", [0, 0, 12, 3]), tile("g", "multicam.G", [0, 3, 12, 8]), tile("b", "light.b", [0, 11, 12, 3]), ...tall], { columns: 36 });
    expect(boxes(pageIn(swapped(before, ["g"], cams("x", "y", "z"), "iphone").document!)))
      .toEqual({ a: [0, 0, 12, 3], x: [0, 3, 4, 4], y: [4, 3, 4, 4], z: [8, 3, 4, 4], b: [0, 7, 12, 3], m: [12, 0, 12, 14], r: [24, 0, 12, 14] });
  });

  it("closes the page up when nothing takes their place", () => {
    const before = documentOf(THREE);
    expect(boxes(pageIn(swapped(before, ["b"], [], "iphone").document!))).toEqual({ a: [0, 0, 12, 4], c: [0, 4, 12, 4] });
  });

  it("offers a page that scrolls when one screen has no room for them", () => {
    const before = documentOf([tile("g", "multicam.G", [0, 0, 12, 4]), tile("b", "light.b", [0, 4, 12, 3])], { fitToScreen: true });
    const got = swapped(before, ["g"], cams("x", "y", "z", "w", "v", "u", "t"), "iphone", 7);
    expect(got.document).toBeUndefined();
    expect(got.full).toBe("screen");
    expect(Object.keys(boxes(pageIn(got.scrolling!)))).toHaveLength(8);
  });
});

describe("the pointer in cells", () => {
  it("is a whole number at each line between two cells, and a corner's is where a cell begins", () => {
    const grid = stageGrid(208, 40, 1.5);
    for (const [col, row] of [[0, 0], [3, 2], [11, 7]] as const) {
      const box = cellRectPx(grid, { col, row, colSpan: 1, rowSpan: 1 });
      const corner = cornerInCells(grid, box.left, box.top);
      expect(corner.left).toBeCloseTo(col);
      expect(corner.top).toBeCloseTo(row);
      const line = pointInCells(grid, box.left - grid.spacing / 2, box.top - grid.spacing / 2);
      expect(line.x).toBeCloseTo(col);
      expect(line.y).toBeCloseTo(row);
    }
  });

  it("reads the shorter rows of a one screen page by where each is drawn", () => {
    const square = stageGrid(208, 40, 1.5);
    const grid = withFitRows(square, { heights: Array.from({ length: 16 }, (_, i) => (i === 1 ? 4 : 9)), tileRow: 9 });
    for (const row of [0, 1, 5, 12]) {
      const at = cornerInCells(grid, grid.left, grid.top + rowTopPx(grid, row));
      expect(at.top, String(row)).toBeCloseTo(row);
    }
  });
});

describe("a look for the whole page", () => {
  const items = [
    tile("a", "light.a", [0, 0, 6, 4]), tile("b", "cover.b", [6, 0, 6, 4]),
    tile("m", "media_player.m", [0, 4, 6, 4]), tile("s", "switch.s", [6, 4, 6, 4], { tileAnimation: "glow", overlayStyle: "snow" }),
  ];
  const document = documentOf(items);
  const looked = (d: WatchPagesDocument, look: PageLook) => withPageLook(d, PAGE, look);
  const controlled = (d: WatchPagesDocument, control: PageControl) => withPageControl(d, PAGE, control);
  const by = (d: WatchPagesDocument, id: string) => watchPageTiles(pageIn(d)).find((t) => t.id === id)!;

  it("has six, in the bar's order", () => {
    expect(PAGE_LOOKS.map((l) => l.label)).toEqual(["Standard", "Cards", "Big", "Glow", "Color", "Calm"]);
    expect(pageLookOf(pageIn(document))).toBe("standard");
  });

  it("offers Color only to a page that has it: the devices draw one color, so it changes nothing to see", () => {
    for (const worn of [undefined, "standard", "calm"] as const) expect(pageLooksOffered(worn).map((l) => l.id)).toEqual(["standard", "cards", "big", "glow", "calm"]);
    expect(pageLooksOffered("color").map((l) => l.id)).toEqual(["standard", "cards", "big", "glow", "color", "calm"]);
  });

  it("Sliders makes lights and shades sliders, never a player or a switch, and Buttons takes it back", () => {
    const sliders = controlled(document, "slider");
    expect([..."abms"].map((id) => watchTileControl(by(sliders, id)))).toEqual(["slider", "slider", "button", "button"]);
    expect(by(sliders, "m")).toBe(items[2]);
    expect(pageControlOf(pageIn(sliders))).toBe("slider");
    expect(pageLookOf(pageIn(sliders))).toBe("standard");
    expect(controlled(sliders, "slider")).toBe(sliders);
    expect(controlled(sliders, "button")).toEqual(document);
  });

  it("Color is the gradient colors alone, and says every tile changes", () => {
    const color = looked(document, "color");
    expect(pageIn(color).useGradientColors).toBe(true);
    expect(pageIn(color).items).toEqual(items);
    expect(pageLookChanges(pageIn(document), "color")).toEqual(["a", "b", "m", "s"]);
    expect(pageLookOf(pageIn(color))).toBe("color");
    expect(pageIn(looked(color, "standard")).useGradientColors).not.toBe(true);
  });

  it("Calm shows text only but on a player, with no effects, and another look puts the icons back", () => {
    const calm = looked(document, "calm");
    expect([..."abms"].map((id) => readyLookOf(by(calm, id).arrange)?.id)).toEqual(["text", "text", "standard", "text"]);
    expect(by(calm, "s")).toMatchObject({ tileAnimation: "none", overlayStyle: "none" });
    expect(pageLookOf(pageIn(calm))).toBe("calm");
    const back = looked(calm, "standard");
    expect(readyLookOf(by(back, "a").arrange)?.id).toBe("standard");
  });

  it("lays out a tile somebody laid out by hand too, but in Glow and Color", () => {
    const own = documentOf([tileWithReadyLook(items[0]!, "icon"), items[1]!]);
    for (const [look, layout] of [["calm", "text"], ["standard", "standard"], ["cards", "left"], ["big", "bigicon"], ["glow", "icon"], ["color", "icon"]] as const) {
      expect(readyLookOf(by(shownDocument(looked(own, look)), "a").arrange)?.id, look).toBe(layout);
    }
  });

  it("is kept in the page's layers, so a tile added later wears it", () => {
    const later = (d: WatchPagesDocument, t: WatchPageTile) => resolveTileStyles(t, pageIn(d));
    const lamp = tile("n", "light.new", [0, 8, 6, 4]);
    const sliders = controlled(document, "slider");
    expect(pageIn(sliders).styles).toEqual({ kinds: { light: { tileControl: "slider" }, fan: { tileControl: "slider" }, shade: { tileControl: "slider" } } });
    expect(watchTileControl(later(sliders, lamp))).toBe("slider");
    const calm = looked(sliders, "calm");
    expect(readyLookOf(later(calm, lamp).arrange)?.id).toBe("text");
    expect(later(calm, { ...lamp, tileAnimation: "glow" }).tileAnimation).toBe("none");
    expect(readyLookOf(later(calm, tile("p", "media_player.new", [0, 8, 6, 4])).arrange)?.id).toBe("standard");
    // Nothing had to keep a value for itself.
    expect(watchPageTiles(pageIn(calm)).some((t) => "own" in t)).toBe(false);
    expect(readyLookOf(later(looked(calm, "standard"), lamp).arrange)?.id).toBe("standard");
  });

  it("leaves no mark on a tile whose layout went, so the next look reaches it", () => {
    const own = documentOf([{ ...tileWithReadyLook(items[0]!, "icon"), own: ["arrange"] }, items[1]!]);
    expect(by(looked(own, "glow"), "a").own).toEqual(["arrange"]);
    expect("own" in by(looked(own, "calm"), "a")).toBe(false);
  });

  it("leaves the mark of what somebody set on one tile alone, so it is offered back after a wider change", () => {
    const own = documentOf([{ ...tileWithReadyLook(items[0]!, "big"), own: ["arrange"] }, tile("c", "light.c", [6, 0, 6, 4])]);
    const sliders = controlled(own, "slider");
    expect(by(sliders, "a").own).toEqual(["arrange"]);
    const shown = shownDocument(sliders);
    const wider = storeShownEdit(sliders, { ...shown, pages: (shown.pages as WatchPage[]).map((p) => ({ ...p, items: watchPageTiles(p).map((t) => tileWithReadyLook(t, "left")) })) }, { level: "kind", from: "c" });
    expect(lostStyles(sliders, wider, PAGE)).toEqual({ tiles: [{ id: "a", keys: ["arrange"] }], kinds: [] });
    // What the look does change is no longer the tile's own.
    const button = documentOf([{ ...items[0]!, tileControl: "button", own: ["tileControl"] }]);
    expect("own" in by(controlled(button, "slider"), "a")).toBe(false);
  });

  it("turns the colors set for the whole page and for a kind to gradients and back, as the tiles are drawn", () => {
    const styled = documentOf(items, { styles: { page: { color: "#FF0000" }, kinds: { light: { color: "#00FF00" } } } });
    const drawn = (d: WatchPagesDocument, id: string) => String(resolveTileStyles(by(d, id), pageIn(d)).color);
    const color = looked(styled, "color");
    expect(drawn(color, "s")).toMatch(/^GRADIENT[|]/);
    expect(drawn(color, "a")).toMatch(/^GRADIENT[|]/);
    for (const look of ["standard", "cards", "calm"] as const) {
      const solid = looked(color, look);
      expect([drawn(solid, "s"), drawn(solid, "a")], look).toEqual(["#FF0000", "#00FF00"]);
    }
  });

  it("does so after a merge too: one turned gradients on, the other gave all lights a color", () => {
    const local = looked(document, "color");
    const server = documentOf(items, { styles: { kinds: { light: { color: "#FF0000" } } } });
    const merged = settleMergedWatchPages(document, local, server, mergeWatchPages(document, local, server));
    expect(pageIn(merged).useGradientColors).toBe(true);
    expect(String(resolveTileStyles(by(merged, "a"), pageIn(merged)).color)).toMatch(/^GRADIENT[|]/);
  });

  it("changes nothing on another page or an unknown one", () => {
    expect(withPageLook(document, "other", "calm")).toBe(document);
  });
});
