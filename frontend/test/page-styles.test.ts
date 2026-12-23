// The looks a page sets for all tiles of a kind and for the whole page, read
// by the panel: the shared cases (`fixtures-pages/styles`, whose README says
// the rules), and a tile that keeps its look on another page.

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import type { WatchPage, WatchPageTile } from "../src/watch-pages/model.js";
import { keepTileLook, resolvePageStyles, resolveTileStyles, styleBundle, tileStyleGroup } from "../src/watch-pages/page-styles.js";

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
