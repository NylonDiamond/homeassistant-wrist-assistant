// A page is for one kind of device, a watch or an iPhone, and keeps its tiles'
// places in the tile fields. A page from before that can hold `screens`, a
// place on the watch and on the iPhone for each tile: a Home Assistant not
// updated yet, an older version in a device's history and an older shared page
// still hand one over. Such a page is read here as a page of one kind
// (`pageAsKind`), as Home Assistant splits it, and saved back untouched when
// nothing is edited. The fixture `fixtures-pages/08-two-screens.json` holds a
// page the two screens arrange apart.

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { moveWatchTilesBy, resizeWatchTile } from "../src/watch-pages/edit.js";
import {
  type JsonObject,
  type WatchPage,
  type WatchPageTile,
  type WatchPagesDocument,
  type WatchScreen,
  WATCH_SCREENS_KEY,
  asWatchPagesDocument,
  encodeWatchPages,
  hasWatchPageScreens,
  openWatchPages,
  pageAsKind,
  pagesAsKind,
  screenGeometry,
  watchPageExtent,
  watchPageTiles,
  watchPagesOf,
  watchScreenPage,
} from "../src/watch-pages/model.js";
import { watchReflowPage, watchSkippedTilesLayout } from "../src/watch-pages/preview.js";
import pageKeys from "../src/watch-pages/page-keys.json";

// ── helpers ──────────────────────────────────────────────────────────────

const P = "BBBBBBBB-0000-4000-8000-000000000001";
const A = "A0000000-0000-4000-8000-000000000001";
const B = "A0000000-0000-4000-8000-000000000002";
const C = "A0000000-0000-4000-8000-000000000003";

function tile(id: string, col: number, row: number, colSpan: number, rowSpan: number, extra: JsonObject = {}): JsonObject {
  return { id, entityId: `light.${id.slice(-4).toLowerCase()}`, gridCol: col, gridRow: row, colSpan, rowSpan, ...extra };
}

function doc(...items: JsonObject[]): WatchPagesDocument {
  return { schemaVersion: 1, pages: [{ id: P, name: "Lights", items }] };
}

function pageOf(d: WatchPagesDocument): WatchPage {
  return watchPagesOf(d)[0]!;
}

function tileOf(d: WatchPagesDocument, id: string): WatchPageTile {
  return watchPageTiles(pageOf(d)).find((t) => t.id === id)!;
}

/** Each tile on a screen as "id col,row colSpanxrowSpan", in items order,
 * by the last four characters of its id. */
function places(d: WatchPagesDocument, screen: WatchScreen): string[] {
  const page = pageOf(d);
  return watchPageTiles(page).flatMap((t) => {
    const g = screenGeometry(page, t, screen);
    return g === undefined ? [] : [`${String(t.id).slice(-4)} ${g.col},${g.row} ${g.colSpan}x${g.rowSpan}`];
  });
}

const FIXTURE_TEXT = readFileSync(join(__dirname, "fixtures-pages", "08-two-screens.json"), "utf8");
const fixture = (): WatchPagesDocument => asWatchPagesDocument(JSON.parse(FIXTURE_TEXT))!;
const F = "5A17E000-0000-4000-8000-0000000008";
const SENSOR = `${F}01`;
const MEDIA = `${F}02`;
const TEMPLATE = `${F}03`;
const CAMERA = `${F}04`;
const MAP = `${F}05`;
const FP = "5A17E000-0000-4000-8000-000000000080";

/** A page's tiles as "id col,row colSpanxrowSpan", in items order. */
function tileFields(page: WatchPage): string[] {
  return watchPageTiles(page).map((t) => `${String(t.id).slice(-2)} ${t.gridCol},${t.gridRow} ${t.colSpan}x${t.rowSpan}`);
}

describe("a page of one kind", () => {
  const d = doc(tile(A, 0, 0, 6, 4), tile(B, 6, 0, 6, 4));

  it("is its own page, whichever kind draws it", () => {
    const page = pageOf(d);
    expect(hasWatchPageScreens(page)).toBe(false);
    for (const kind of ["watch", "iphone"] as const) {
      expect(watchScreenPage(page, kind)).toBe(page);
      expect(pageAsKind(page, kind)).toBe(page);
      expect(pagesAsKind(d, kind)).toBe(d);
      expect(places(d, kind)).toEqual(["0001 0,0 6x4", "0002 6,0 6x4"]);
    }
    expect(watchPageExtent(page)).toBe(4);
  });

  it("has a tile of a kind the watch cannot draw only as an iPhone's page", () => {
    const withMap = doc(tile(A, 0, 0, 6, 4), { ...tile(C, 0, 4, 12, 8), entityId: "map.C0000000" });
    const page = pageOf(withMap);
    expect(screenGeometry(page, tileOf(withMap, C), "watch")).toBeUndefined();
    expect(screenGeometry(page, tileOf(withMap, C), "iphone")).toEqual({ col: 0, row: 4, colSpan: 12, rowSpan: 8 });
    expect(pageAsKind(page, "iphone")).toBe(page);
    expect(tileFields(pageAsKind(page, "watch"))).toEqual(["01 0,0 6x4"]);
    expect(watchPageTiles(page)).toHaveLength(2);
  });

  it("round trips unchanged when nothing is edited, and an edit writes the tile fields alone", () => {
    expect(encodeWatchPages(openWatchPages(d))).toBe(d);
    expect(moveWatchTilesBy(d, P, [A], 0, 0)).toBe(d);
    expect(resizeWatchTile(d, P, A, { col: 0, row: 0, colSpan: 6, rowSpan: 4 })).toBe(d);
    const taller = resizeWatchTile(d, P, A, { col: 0, row: 0, colSpan: 6, rowSpan: 6 });
    expect(tileOf(taller, A).rowSpan).toBe(6);
    expect(Object.hasOwn(pageOf(taller), WATCH_SCREENS_KEY)).toBe(false);
  });

  it("may still hold screens from before, as page-keys.json says", () => {
    const keys = (pageKeys as unknown as { types: { page: { keys: Record<string, JsonObject> } } }).types.page.keys;
    expect(keys[WATCH_SCREENS_KEY]).toMatchObject({ type: "json", required: false });
  });
});

describe("a page from before, with screens", () => {
  it("saves back unchanged", () => {
    const d = fixture();
    expect(encodeWatchPages(openWatchPages(d))).toBe(d);
    expect(JSON.stringify(d)).toBe(FIXTURE_TEXT);
  });

  it("has a 2 by 2 sensor on the iPhone that is 1 by 1 on the watch, a camera and a map Off on the watch", () => {
    const d = fixture();
    const page = pageOf(d);
    expect(screenGeometry(page, tileOf(d, SENSOR), "watch")).toEqual({ col: 0, row: 0, colSpan: 6, rowSpan: 4 });
    expect(screenGeometry(page, tileOf(d, SENSOR), "iphone")).toEqual({ col: 0, row: 0, colSpan: 6, rowSpan: 6 });
    for (const id of [CAMERA, MAP]) expect(screenGeometry(page, tileOf(d, id), "watch")).toBeUndefined();
    expect(screenGeometry(page, tileOf(d, CAMERA), "iphone")).toBeDefined();
  });

  it("reads as one page per kind: that kind's places in its order, its Off tiles left out, no screens key", () => {
    const page = pageOf(fixture());
    const watch = pageAsKind(page, "watch");
    const iphone = pageAsKind(page, "iphone");
    for (const one of [watch, iphone]) {
      expect(Object.hasOwn(one, WATCH_SCREENS_KEY)).toBe(false);
      expect([one.id, one.name]).toEqual([page.id, page.name]);
    }
    expect(watchPageTiles(watch).map((t) => t.id)).toEqual([SENSOR, MEDIA, TEMPLATE]);
    // A tile at its own place is the page's own object.
    expect(watchPageTiles(watch)[0]).toBe(watchPageTiles(page)[0]);
    expect(watchPageTiles(iphone).map((t) => t.id)).toEqual([SENSOR, TEMPLATE, MEDIA, CAMERA, MAP]);
    expect(tileFields(iphone)).toEqual(["01 0,0 6x6", "03 6,0 6x4", "02 6,4 6x4", "04 0,6 6x4", "05 0,10 12x8"]);
    expect([watchPageExtent(watch), watchPageExtent(iphone)]).toEqual([8, 18]);
    // Read once more it is one already.
    expect(pageAsKind(watch, "watch")).toBe(watch);
    expect(hasWatchPageScreens(page)).toBe(true);
  });

  it("is read for the whole document, the other pages left the very same", () => {
    const old = fixture();
    const plain = pageOf(doc(tile(A, 0, 0, 6, 4)));
    const d: WatchPagesDocument = { ...old, pages: [...watchPagesOf(old), plain] };
    const read = pagesAsKind(d, "iphone");
    expect(watchPagesOf(read).map(hasWatchPageScreens)).toEqual([false, false]);
    expect(watchPagesOf(read)[1]).toBe(plain);
    expect(watchPagesOf(d).map(hasWatchPageScreens)).toEqual([true, false]);
  });

  it("is drawn from the places of the kind that draws it", () => {
    const page = pageOf(fixture());
    expect(watchPageTiles(watchReflowPage(page, undefined, 12, undefined, "watch")).map((t) => t.id)).toEqual([SENSOR, MEDIA, TEMPLATE]);
    const phone = watchReflowPage(page, undefined, 12, undefined, "iphone");
    expect(watchPageTiles(phone)[0]!.rowSpan).toBe(6);
    expect(watchPageTiles(phone).length).toBe(5);
    // No dashed outlines for a tile Off on the watch: it has no place there.
    expect(watchSkippedTilesLayout(page, { width: 208, height: 248 }, {})).toEqual([]);
  });
});
