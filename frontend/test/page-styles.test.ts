// The looks a page sets for all tiles of a kind and for the whole page, read
// by the panel: the shared cases (`fixtures-pages/styles`, whose README says
// the rules), and a tile that keeps its look on another page.

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { type WatchPage, type WatchPageTile, type WatchPagesDocument, VIRTUAL_TILE_KINDS } from "../src/watch-pages/model.js";
import {
  type StyleLevel,
  RESET_STYLE_KEYS,
  followStyles,
  forgetStyles,
  keepLostStyles,
  keepTileLook,
  lostStyles,
  resolvePageStyles,
  resolveTileStyles,
  shownDocument,
  storeShownEdit,
  styleBundle,
  styleGroupWord,
  styleTargetIds,
  stylesFollow,
  stylesSetHere,
  tileStyleGroup,
} from "../src/watch-pages/page-styles.js";
import { setWatchTilePattern } from "../src/watch-pages/styling-model.js";
import { setWatchTileControl } from "../src/watch-pages/tile-control-model.js";
import { setWatchTileArrange, setWatchTileColor, setWatchTileLabel, setWatchTileLabelColor } from "../src/watch-pages/tile-settings-model.js";

const DIR = join(__dirname, "fixtures-pages/styles");
const cases = readdirSync(DIR).filter((f) => f.endsWith(".json"));
const page = (over: Record<string, unknown>): WatchPage => ({ id: "P", name: "P", items: [], ...over }) as WatchPage;
const tile = (over: Record<string, unknown>): WatchPageTile => ({ id: "T", entityId: "light.sofa", ...over }) as WatchPageTile;

describe("a page's layers", () => {
  it("has the shared cases", () => expect(cases.length).toBeGreaterThanOrEqual(22));

  it.each(cases)("%s", (file) => {
    const held = JSON.parse(readFileSync(join(DIR, file), "utf8")) as { page: WatchPage; resolved: WatchPage };
    const before = structuredClone(held.page);
    expect(resolvePageStyles(held.page)).toEqual(held.resolved);
    expect(held.page).toEqual(before);
  });

  it("gives back a page with no layers as it is", () => {
    const plain = page({ items: [tile({})] });
    expect(resolvePageStyles(plain)).toBe(plain);
  });

  it("names the group of a tile", () => {
    expect(tileStyleGroup(tile({ entityId: "cover.left" }))).toBe("shade");
    expect(tileStyleGroup(tile({ entityId: "media_player.den", tileControl: "speaker" }))).toBe("speaker");
    expect(tileStyleGroup(tile({ entityId: "divider.X" }))).toBeUndefined();
    expect(tileStyleGroup(tile({ entityId: "camera.door", cameraDisplayMode: "preview" }))).toBeUndefined();
  });

  it("knows which keys move together", () => {
    expect(styleBundle("patternColor")).toContain("backgroundPattern");
    expect(styleBundle("color")).toEqual(["color"]);
  });
});

describe("what the tiles of a kind are called", () => {
  const table = (name: string) => JSON.parse(readFileSync(join(__dirname, "../src/watch-pages", name), "utf8")) as Record<string, unknown>;
  const kinds = [...(table("tile-defaults.json").addable as { domain: string }[]).map((a) => a.domain), ...Object.keys(VIRTUAL_TILE_KINDS)];
  const groups = [...new Set(kinds.flatMap((kind) => tileStyleGroup(tile({ entityId: `${kind}.x` })) ?? [])), "speaker"];

  it("has a word for every kind a page can hold", () => {
    const named = table("page-styles.json").words as Record<string, string>;
    expect(groups.filter((group) => !Object.hasOwn(named, group))).toEqual([]);
  });

  it("is short, plain and never a name of Home Assistant's own", () => {
    for (const group of groups) expect(styleGroupWord(group), group).toMatch(/^(HTTP |Point Control |Assist |Speak |Find )?[a-z][a-z/ -]{2,17}$/);
    expect(["binary_sensor", "climate", "shade", "device_tracker", "page"].map(styleGroupWord)).toEqual(["on/off sensors", "thermostats", "shades", "trackers", "page links"]);
    expect(styleGroupWord("new_thing")).toBe("new thing tiles");
  });
});

describe("a tile that goes to another page", () => {
  it("keeps its look where that page's layers say something else", () => {
    const there = page({ styles: { page: { color: "#112233", labelColorHex: "#FFFFFF" }, kinds: { light: { tileControl: "slider" } } } });
    const sent = tile({ color: "#FF0000", labelColorHex: "#FFFFFF" });
    const kept = keepTileLook(sent, there);
    expect(kept.own).toEqual(["color", "tileControl"]);
    expect(resolveTileStyles(kept, there)).toEqual(sent);
  });

  it("takes a whole bundle when one key of it would change", () => {
    const kept = keepTileLook(tile({ backgroundPattern: "stripes" }), page({ styles: { page: { backgroundPattern: "none" } } }));
    expect(kept.own).toEqual(["backgroundPattern", "patternOpacity", "patternColor", "patternScale"]);
  });

  it("has no own on a page whose layers change nothing", () => {
    expect(keepTileLook(tile({ own: ["color"], color: "#FF0000" }), page({}))).toEqual(tile({ color: "#FF0000" }));
  });
});

// ── writing ──────────────────────────────────────────────────────────────

const doc = (p: WatchPage): WatchPagesDocument => ({ schemaVersion: 1, pages: [p] }) as unknown as WatchPagesDocument;
const pageIn = (d: WatchPagesDocument): WatchPage => (d.pages as WatchPage[])[0]!;
const tileIn = (d: WatchPagesDocument, id: string): WatchPageTile => (pageIn(d).items as WatchPageTile[]).find((t) => t.id === id)!;
const SOFA = tile({ id: "A", color: "#FFAA00", icon: "lightbulb" });
const LAMP = tile({ id: "B", entityId: "light.lamp", color: "#FFAA00", icon: "lamp.desk" });
const FAN = tile({ id: "C", entityId: "fan.big", color: "#00AAFF", icon: "fan" });
const HEAD = tile({ id: "D", entityId: "divider.X" });
const home = (over: Record<string, unknown> = {}, tiles: WatchPageTile[] = [SOFA, LAMP, FAN, HEAD]) => doc(page({ items: tiles, ...over }));
/** A setter as the settings run it, on what the document shows. */
const edited = (d: WatchPagesDocument, level: StyleLevel, make: (d: WatchPagesDocument) => WatchPagesDocument, from?: string) =>
  storeShownEdit(d, make(shownDocument(d)), { level, ...(from === undefined ? {} : { from }) });
const shown = (d: WatchPagesDocument, id: string) => tileIn(shownDocument(d), id);

describe("an edit stored at a level", () => {
  it("is the tile's own on This tile, whole bundles", () => {
    const next = edited(home(), "tile", (d) => setWatchTileColor(d, "P", "A", "#FF0000"));
    expect(tileIn(next, "A")).toEqual({ ...SOFA, color: "#FF0000", own: ["color"] });
    expect(tileIn(next, "B")).toBe(LAMP);
    const striped = edited(home(), "tile", (d) => setWatchTilePattern(d, "P", "A", "stripes"));
    expect(tileIn(striped, "A").own).toEqual(["backgroundPattern", "patternOpacity", "patternColor", "patternScale"]);
    expect(shown(striped, "A").backgroundPattern).toBe("stripes");
  });

  it("is every light's on All lights, those added later too, and takes what was one light's own", () => {
    const own = edited(home(), "tile", (d) => setWatchTileColor(d, "P", "B", "#00FF00"));
    const next = edited(own, "kind", (d) => setWatchTileColor(d, "P", "A", "#FF0000"));
    expect(pageIn(next).styles).toEqual({ kinds: { light: { color: "#FF0000" } } });
    expect(tileIn(next, "B").own).toBeUndefined();
    expect([shown(next, "A").color, shown(next, "B").color, shown(next, "C").color]).toEqual(["#FF0000", "#FF0000", "#00AAFF"]);
    const more = doc({ ...pageIn(next), items: [...(pageIn(next).items as WatchPageTile[]), tile({ id: "E", entityId: "light.new", color: "#FFAA00" })] });
    expect(shown(more, "E").color).toBe("#FF0000");
  });

  it("is the page's on Whole page, off every kind and tile, but not on a header", () => {
    let d = edited(home(), "kind", (x) => setWatchTileColor(x, "P", "A", "#00FF00"));
    d = edited(d, "tile", (x) => setWatchTileColor(x, "P", "C", "#0000FF"));
    d = edited(d, "page", (x) => setWatchTileColor(x, "P", "A", "#FF0000"));
    expect(pageIn(d).styles).toEqual({ page: { color: "#FF0000" } });
    expect(["A", "B", "C"].map((id) => shown(d, id).color)).toEqual(["#FF0000", "#FF0000", "#FF0000"]);
    expect(tileIn(d, "D")).toBe(HEAD);
  });

  it("keeps a layer's default apart from no layer", () => {
    const red = edited(home(), "page", (d) => setWatchTileLabelColor(d, "P", "A", "#FF0000"));
    const next = edited(red, "kind", (d) => setWatchTileLabelColor(d, "P", "A", null));
    expect(pageIn(next).styles).toEqual({ page: { labelColorHex: "#FF0000" }, kinds: { light: { labelColorHex: null } } });
    expect(shown(next, "B").labelColorHex).toBeUndefined();
    expect(shown(next, "C").labelColorHex).toBe("#FF0000");
  });

  it("puts a key only a kind can hold on each kind it changed", () => {
    const next = edited(home(), "page", (d) => setWatchTileControl(setWatchTileControl(d, "P", "A", "slider"), "P", "C", "slider"));
    expect(pageIn(next).styles).toEqual({ kinds: { light: { tileControl: "slider" }, fan: { tileControl: "slider" } } });
  });

  it("puts each kind's own color on the kind when they differ, and one layout on the page", () => {
    const grey = edited(home(), "page", (d) => setWatchTileColor(d, "P", "A", "#888888"));
    const back = edited(grey, "page", (d) => setWatchTileColor(setWatchTileColor(setWatchTileColor(d, "P", "A", "#FFAA00"), "P", "B", "#FFAA00"), "P", "C", "#00AAFF"));
    expect(["A", "B", "C"].map((id) => shown(back, id).color)).toEqual(["#FFAA00", "#FFAA00", "#00AAFF"]);
    const moved = edited(home(), "page", (d) => setWatchTileArrange(setWatchTileArrange(d, "P", "A", { v: 1, parts: { icon: { spot: "tl" } } }), "P", "C", { v: 1, parts: { icon: { spot: "tr" } } }), "C");
    expect(shown(moved, "B").arrange).toEqual({ v: 1, parts: { icon: { spot: "tr" } } });
  });

  it("puts each key back where it is held, for a theme that turns every color", () => {
    const tiles = [tile({ id: "a", color: "#111111" }), tile({ id: "b", color: "#111111", own: ["color"] }), tile({ id: "s", entityId: "switch.s", color: "#111111" })];
    const held = home({ styles: { kinds: { light: { color: "#111111" } } } }, tiles);
    const next = ["a", "b", "s"].reduce((d, id) => setWatchTileColor(d, "P", id, "#222222"), shownDocument(held));
    const made = pageIn(storeShownEdit(held, next, { level: "held" }));
    expect(made.styles).toEqual({ kinds: { light: { color: "#222222" } } });
    expect((made.items as WatchPageTile[]).map((t) => [t.color, t.own])).toEqual([["#111111", undefined], ["#222222", ["color"]], ["#222222", undefined]]);
  });

  it("keeps a name and a place on the tile whatever the level", () => {
    const next = edited(home(), "page", (d) => setWatchTileLabel(d, "P", "A", "Couch"));
    expect(pageIn(next).styles).toBeUndefined();
    expect(tileIn(next, "A")).toEqual({ ...SOFA, customLabel: "Couch" });
  });

  it("makes a speaker of each tile itself, whose kind it changes", () => {
    const den = tile({ id: "M", entityId: "media_player.den" });
    const next = edited(home({}, [den, tile({ id: "N", entityId: "media_player.bath" })]), "kind", (d) => setWatchTileControl(setWatchTileControl(d, "P", "M", "speaker"), "P", "N", "speaker"));
    expect(pageIn(next).styles).toBeUndefined();
    expect(tileStyleGroup(tileIn(next, "N"))).toBe("speaker");
  });

  it("does not call the look of another entity the tile's own", () => {
    const styled = edited(home(), "kind", (d) => setWatchTileColor(d, "P", "A", "#FF0000"));
    const d = shownDocument(styled);
    const swapped = { ...d, pages: [{ ...pageIn(d), items: (pageIn(d).items as WatchPageTile[]).map((t) => (t.id === "A" ? { ...t, entityId: "switch.sofa", color: "#123456" } : t)) }] } as WatchPagesDocument;
    const next = storeShownEdit(styled, swapped, { level: "tile" });
    expect(tileIn(next, "A")).toMatchObject({ entityId: "switch.sofa", color: "#123456" });
    expect(tileIn(next, "A").own).toBeUndefined();
  });

  it("changes nothing for an edit that changed nothing, and a new tile comes in as it is", () => {
    const d = home({ styles: { page: { color: "#FF0000" } } });
    expect(edited(d, "page", (x) => x)).toBe(d);
    const added = tile({ id: "N", entityId: "light.n", color: "#FFAA00" });
    const next = edited(d, "tile", (x) => ({ ...x, pages: [{ ...pageIn(x), items: [...(pageIn(x).items as WatchPageTile[]), added] }] }) as WatchPagesDocument);
    expect(tileIn(next, "N")).toBe(added);
    expect(tileIn(next, "A")).toBe(SOFA);
    expect(pageIn(next).styles).toEqual({ page: { color: "#FF0000" } });
  });
});

describe("what is set where", () => {
  const red = edited(home(), "tile", (d) => setWatchTileColor(d, "P", "A", "#FF0000"));

  it("follows the wider level again, or goes back to the default", () => {
    const wide = edited(red, "kind", (d) => setWatchTileColor(d, "P", "B", "#00FF00"));
    const own = edited(wide, "tile", (d) => setWatchTileColor(d, "P", "A", "#FF0000"));
    expect(stylesSetHere(pageIn(own), { level: "tile", ids: ["A"] }, ["color", "icon"])).toEqual(["color"]);
    expect(stylesFollow(pageIn(own), tileIn(own, "A"), ["color"])).toBe("kind");
    const back = followStyles(own, "P", { level: "tile", ids: ["A"] }, ["color"]);
    expect(shown(back, "A").color).toBe("#00FF00");
    const none = followStyles(red, "P", { level: "tile", ids: ["A"] }, ["color"], () => ({ color: "#FFAA00" }));
    expect(tileIn(none, "A")).toEqual(SOFA);
    const off = followStyles(wide, "P", { level: "kind", ids: ["B"] }, ["color"], () => ({ color: "#FFAA00" }));
    expect(pageIn(off).styles).toBeUndefined();
    expect(shown(off, "B").color).toBe("#FFAA00");
  });

  it("says what a wider change took, and gives it back", () => {
    const both = edited(red, "kind", (d) => setWatchTileLabelColor(d, "P", "A", "#222222"));
    const wide = edited(edited(both, "page", (d) => setWatchTileColor(d, "P", "B", "#0000FF")), "page", (d) => setWatchTileLabelColor(d, "P", "C", "#333333"));
    const lost = lostStyles(both, wide, "P")!;
    expect(lost).toEqual({ tiles: [{ id: "A", keys: ["color"] }], kinds: [{ group: "light", keys: ["labelColorHex"] }] });
    const kept = keepLostStyles(wide, both, "P", lost);
    expect([shown(kept, "A").color, shown(kept, "B").color, shown(kept, "A").labelColorHex, shown(kept, "C").labelColorHex]).toEqual(["#FF0000", "#0000FF", "#222222", "#333333"]);
    expect(lostStyles(home(), edited(home(), "page", (d) => setWatchTileColor(d, "P", "B", "#0000FF")), "P")).toBeUndefined();
  });

  it("names the tiles of a level, and forgets a level whole", () => {
    expect(styleTargetIds(pageIn(home()), { level: "kind", ids: ["A"] })).toEqual(["A", "B"]);
    expect(styleTargetIds(pageIn(home()), { level: "page", ids: ["A"] })).toEqual(["A", "B", "C"]);
    const wide = edited(red, "page", (d) => setWatchTileLabelColor(d, "P", "B", "#0000FF"));
    const clean = forgetStyles(wide, "P", { level: "page", ids: [] }, RESET_STYLE_KEYS);
    expect(pageIn(clean).styles).toBeUndefined();
    expect(tileIn(clean, "A").own).toBeUndefined();
  });
});
