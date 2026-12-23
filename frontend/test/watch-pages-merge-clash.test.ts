// What a merge does with a tile's place, a page's looks and a tile's own
// keys, what it says both sides changed, "Use theirs", and tiles that came to
// lie on each other. The key by key rules are in `watch-pages-merge.test.ts`.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { settleMergedPlaces, settleTheirPlaces } from "../src/watch-pages/merge-places.js";
import { WATCH_PAGES_LIST_UNITS, WATCH_PAGES_PLACE_KEYS, mergeWatchPages, mergeWatchPagesReport, sameWatchPagesJson, withTheirWatchPages } from "../src/watch-pages/merge.js";
import type { JsonObject, WatchPagesDocument } from "../src/watch-pages/model.js";
import units from "../src/watch-pages/page-list-units.json";

const at = (gridCol: number, gridRow: number, colSpan = 6, rowSpan = 3) => ({ gridCol, gridRow, colSpan, rowSpan });
const tile = (id: string, more: JsonObject = {}): JsonObject => ({ id, entityId: `light.${id}`, ...at(0, 0), ...more });
const doc = (items: JsonObject[], page: JsonObject = {}): WatchPagesDocument => ({ schemaVersion: 1, pages: [{ id: "P", name: "Home", ...page, items }] });
const pageOf = (d: WatchPagesDocument) => (d.pages as JsonObject[])[0]!;
const tileOf = (d: WatchPagesDocument, id: string) => (pageOf(d).items as JsonObject[]).find((t) => t.id === id)!;
const placeOf = (d: WatchPagesDocument, id: string) => { const t = tileOf(d, id); return [t.gridCol, t.gridRow, t.colSpan, t.rowSpan]; };

describe("a tile's place in a merge", () => {
  const base = doc([tile("a"), tile("b", at(6, 0))]);

  it("is one unit: a move here and a resize there of one tile is the move, not half of each", () => {
    const local = doc([tile("a", at(0, 6)), tile("b", at(6, 0))]);
    const server = doc([tile("a", at(0, 0, 4, 5)), tile("b", at(6, 0))]);
    const { document, clashes } = mergeWatchPagesReport(base, local, server);
    expect(placeOf(document, "a")).toEqual([0, 6, 6, 3]);
    expect(clashes).toEqual([{ page: "P", tile: "a", keys: [...WATCH_PAGES_PLACE_KEYS], theirs: at(0, 0, 4, 5) }]);
  });

  it("comes from the other side when only it moved the tile", () => {
    const local = doc([tile("a", { color: "#d94f70" }), tile("b", at(6, 0))]);
    const server = doc([tile("a", at(0, 6)), tile("b", at(6, 0))]);
    const { document, clashes } = mergeWatchPagesReport(base, local, server);
    expect(placeOf(document, "a")).toEqual([0, 6, 6, 3]);
    expect(tileOf(document, "a").color).toBe("#d94f70");
    expect(clashes).toEqual([]);
  });

  it("is no clash when both sides moved it to the same place", () => {
    const moved = () => doc([tile("a", at(0, 6)), tile("b", at(6, 0))]);
    expect(mergeWatchPagesReport(base, moved(), moved()).clashes).toEqual([]);
  });
});

describe("a page's looks in a merge", () => {
  const styles = (page: JsonObject, kinds: JsonObject = {}) => ({ styles: { page, kinds } });

  it("merge by layer and key, null as a value of its own", () => {
    const base = doc([], styles({ color: "#111111" }, { light: { tileControl: "slider" } }));
    const local = doc([], styles({ color: "#111111" }, { light: { tileControl: "slider", color: null } }));
    const server = doc([], styles({ color: "#222222" }, { light: { tileControl: "slider" }, shade: { icon: "blinds" } }));
    const { document, clashes } = mergeWatchPagesReport(base, local, server);
    expect(pageOf(document).styles).toEqual(styles({ color: "#222222" }, { light: { tileControl: "slider", color: null }, shade: { icon: "blinds" } }).styles);
    expect(clashes).toEqual([]);
  });

  it("tell a key set to the default from a key that is not there", () => {
    expect(sameWatchPagesJson(doc([], styles({ color: null })), doc([], styles({})))).toBe(false);
    expect(sameWatchPagesJson(doc([], { color: null }), doc([]))).toBe(true);
  });

  it("name a clash by its path, and Use theirs puts it in or takes it out", () => {
    const base = doc([], styles({ color: "#111111" }, { light: { icon: "bulb" } }));
    const local = doc([], styles({ color: "#333333" }, { light: { icon: "lamp" } }));
    const server = doc([], styles({ color: null }));
    const { document, clashes } = mergeWatchPagesReport(base, local, server);
    expect(pageOf(document).styles).toEqual(styles({ color: "#333333" }, { light: { icon: "lamp" } }).styles);
    expect(clashes).toEqual([{ page: "P", tile: null, keys: ["styles.page.color", "styles.kinds.light.icon"], theirs: { "styles.page.color": null } }]);
    expect(pageOf(withTheirWatchPages(document, clashes)).styles).toEqual({ page: { color: null } });
  });

  it("are gone when nothing is left in them", () => {
    const base = doc([], { styles: { page: { color: "#111111" } } });
    expect(pageOf(mergeWatchPages(base, doc([]), structuredClone(base)))).not.toHaveProperty("styles");
  });
});

describe("a tile's own keys in a merge", () => {
  const base = doc([tile("a", { color: "#111111", own: ["icon"], icon: "bulb" })]);

  it("go with the key: a color made its own here stays its own beside another change there", () => {
    const local = doc([tile("a", { color: "#222222", own: ["icon", "color"], icon: "bulb" })]);
    const server = doc([tile("a", { color: "#111111", icon: "bulb" })]);
    const merged = tileOf(mergeWatchPages(base, local, server), "a");
    expect(merged.color).toBe("#222222");
    expect(merged.own).toEqual(["color"]);
  });

  it("clash with the key, and Use theirs follows the page again", () => {
    const local = doc([tile("a", { color: "#222222", own: ["icon", "color"], icon: "bulb" })]);
    const server = doc([tile("a", { color: "#333333", own: ["icon"], icon: "bulb" })]);
    const { document, clashes } = mergeWatchPagesReport(base, local, server);
    expect(tileOf(document, "a")).toMatchObject({ color: "#222222", own: ["icon", "color"] });
    expect(clashes).toEqual([{ page: "P", tile: "a", keys: ["color"], theirs: { color: "#333333" }, own: [] }]);
    expect(tileOf(withTheirWatchPages(document, clashes), "a")).toMatchObject({ color: "#333333", own: ["icon"] });
  });

  it("are the same whatever their order", () => {
    expect(sameWatchPagesJson({ own: ["a", "b"] }, { own: ["b", "a"] })).toBe(true);
    expect(sameWatchPagesJson({ own: [] }, {})).toBe(true);
  });
});

describe("what a merge says", () => {
  const base = doc([tile("a"), tile("b", at(6, 0))]);

  it("names a page's own setting with no tile, and a tile kept though it was taken off", () => {
    const local = doc([tile("a", { color: "#d94f70" })], { name: "Movie" });
    const server = doc([tile("b", { ...at(6, 0), color: "#5b8def" })], { name: "Film" });
    const { document, clashes, kept } = mergeWatchPagesReport(base, local, server);
    expect((pageOf(document).items as JsonObject[]).map((t) => t.id).sort()).toEqual(["a", "b"]);
    expect(clashes).toEqual([{ page: "P", tile: null, keys: ["name"], theirs: { name: "Film" } }]);
    expect(kept).toEqual(expect.arrayContaining([{ page: "P", tile: "a", goneOn: "server" }, { page: "P", tile: "b", goneOn: "local" }]));
  });

  it("says a tile taken off here and changed there stays, also when nothing else was edited", () => {
    const local = doc([tile("a")]);
    const server = doc([tile("a"), tile("b", { ...at(6, 0), color: "#5b8def" })]);
    expect(mergeWatchPagesReport(base, local, server).kept).toEqual([{ page: "P", tile: "b", goneOn: "local" }]);
  });

  it("is silent about a key one side changed, and one both changed alike", () => {
    const local = doc([tile("a", { color: "#d94f70", icon: "bulb" }), tile("b", at(6, 0))]);
    const server = doc([tile("a", { color: "#d94f70" }), tile("b", { ...at(6, 0), icon: "lamp" })]);
    expect(mergeWatchPagesReport(base, local, server)).toMatchObject({ clashes: [], kept: [] });
  });

  it("puts back no key, for a key the other side took out", () => {
    const held = doc([tile("a", { color: "#111111" })]);
    const { document, clashes } = mergeWatchPagesReport(held, doc([tile("a", { color: "#222222" })]), doc([tile("a")]));
    expect(clashes[0]!.theirs).toEqual({ color: null });
    expect(tileOf(withTheirWatchPages(document, clashes), "a")).not.toHaveProperty("color");
  });

  it("changes nothing for a tile that is gone meanwhile", () => {
    const d = doc([tile("a")]);
    expect(withTheirWatchPages(d, [{ page: "P", tile: "z", keys: ["color"], theirs: { color: "#111111" } }])).toBe(d);
  });
});

describe("tiles on each other after a merge", () => {
  const base = doc([tile("a"), tile("b", at(6, 0)), tile("c", at(0, 10, 12, 3))]);
  const settle = (local: WatchPagesDocument, server: WatchPagesDocument, device?: "watch" | "iphone") =>
    settleMergedPlaces(base, local, server, mergeWatchPages(base, local, server), device);

  it("goes down when it came from elsewhere, under the tile placed here", () => {
    const local = doc([tile("a", at(0, 4)), tile("b", at(6, 0)), tile("c", at(0, 10, 12, 3))]);
    const server = doc([tile("a"), tile("b", at(4, 5)), tile("c", at(0, 10, 12, 3))]);
    const out = settle(local, server);
    expect(placeOf(out, "a")).toEqual([0, 4, 6, 3]);
    expect(placeOf(out, "b")).toEqual([4, 7, 6, 3]);
    expect(placeOf(out, "c")).toEqual([0, 10, 12, 3]);
  });

  it("closes a watch page up after it", () => {
    const local = doc([tile("a", at(0, 4)), tile("b", at(6, 0)), tile("c", at(0, 10, 12, 3))]);
    const server = doc([tile("a"), tile("b", at(4, 5)), tile("c", at(0, 10, 12, 3))]);
    expect(placeOf(settle(local, server, "watch"), "a")).toEqual([0, 0, 6, 3]);
  });

  it("leaves a page alone with nothing new on anything, and one that lay so before", () => {
    const local = doc([tile("a", { color: "#d94f70" }), tile("b", at(6, 0)), tile("c", at(0, 10, 12, 3))]);
    const server = doc([tile("a"), tile("b", at(6, 4)), tile("c", at(0, 10, 12, 3))]);
    const merged = mergeWatchPages(base, local, server);
    expect(settleMergedPlaces(base, local, server, merged)).toBe(merged);
    const old = doc([tile("a"), tile("b", at(3, 1))]);
    const mine = doc([tile("a", { color: "#d94f70" }), tile("b", at(3, 1))]);
    const theirs = doc([tile("a"), tile("b", { ...at(3, 1), icon: "lamp" })]);
    const both = mergeWatchPages(old, mine, theirs);
    expect(settleMergedPlaces(old, mine, theirs, both)).toBe(both);
  });

  it("makes room for a tile that takes the other side's place back", () => {
    const now = doc([tile("a", at(0, 4)), tile("b", at(0, 0))]);
    const after = withTheirWatchPages(now, [{ page: "P", tile: "a", keys: [...WATCH_PAGES_PLACE_KEYS], theirs: at(0, 0) }]);
    const out = settleTheirPlaces(now, after);
    expect(placeOf(out, "a")).toEqual([0, 0, 6, 3]);
    expect(placeOf(out, "b")).toEqual([0, 3, 6, 3]);
  });
});

describe("page-list-units.json", () => {
  it("is what the merge runs by, and names only keys a tile has", () => {
    expect(WATCH_PAGES_LIST_UNITS.map((u) => u.ids)).toEqual(units.lists.map((u) => u.ids));
    const keys = JSON.parse(readFileSync(new URL("../src/watch-pages/page-keys.json", import.meta.url), "utf8")).types.tile.keys as JsonObject;
    const named = [...units.place, ...units.slides.maps, ...units.lists.flatMap((u) => [u.ids, ...u.parallel.map((p) => String(p[0])), ...u.keyed, ...u.with])];
    expect(named.filter((k) => !Object.hasOwn(keys, k))).toEqual([]);
    expect(units.slides.maps).toContain(units.slides.action);
  });
});
