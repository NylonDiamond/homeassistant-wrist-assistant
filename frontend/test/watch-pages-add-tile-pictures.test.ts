// The Add a tile view's pictures (`add-tile-samples.ts`): every kind the
// view can offer has one, made of real tiles on a copy of the page in its
// own look, so each card shows the tile a click adds. The pictures use only
// made up entities, never the home's.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import type { HomeMapDocument } from "../src/home-map/model.js";
import { WATCH_ADD_GROUPS, WATCH_ADD_KIND_WORDS, WATCH_APP_ADD_BUTTONS, WATCH_PHONE_ADD_BUTTONS, watchAddCardKeys } from "../src/watch-pages/add-tile-list.js";
import { WATCH_ADD_SAMPLE_STATES, watchAddEntitySample, watchAddSample, watchAddSampleIsPhone } from "../src/watch-pages/add-tile-samples.js";
import { type WatchPage, tileEntityId, tileKind, watchPageTiles } from "../src/watch-pages/model.js";
import { watchAddEntityId, watchEntityAddFromHass } from "../src/watch-pages/tile-new.js";

const MAP = JSON.parse(readFileSync(join(__dirname, "..", "..", "tests", "fixtures", "home_map", "basic.json"), "utf8")) as HomeMapDocument;

const PAGE = { id: "C3A0E000-0000-4000-8000-0000000000B1", name: "Hall", backgroundTheme: "ocean", items: [] } as unknown as WatchPage;

describe("the kinds the Add a tile view offers", () => {
  it("are every kind the old dialog had, each once", () => {
    const keys = watchAddCardKeys();
    expect(new Set(keys).size).toBe(keys.length);
    const all = [
      ...Object.keys(WATCH_ADD_KIND_WORDS),
      ...WATCH_APP_ADD_BUTTONS.map((b) => b.key),
      ...WATCH_PHONE_ADD_BUTTONS.map((b) => b.key),
      "homeMap",
      "mapPage",
      "designer",
    ];
    expect([...keys].sort()).toEqual([...all].sort());
    // The iPhone's kinds are a group of their own, after the others.
    expect(WATCH_ADD_GROUPS.flatMap((g) => g.cards).some((k) => watchAddSampleIsPhone(k))).toBe(false);
    expect(keys.slice(-WATCH_PHONE_ADD_BUTTONS.length).every((k) => watchAddSampleIsPhone(k))).toBe(true);
  });
});

describe("the pictures", () => {
  it("has one for every kind: its own tile, on a copy of the page in its look", () => {
    for (const key of watchAddCardKeys()) {
      const sample = watchAddSample(key, PAGE, MAP);
      expect(sample, key).toBeDefined();
      if (sample === undefined) continue;
      const tiles = watchPageTiles(sample.page);
      expect(tiles.some((t) => t.id === sample.tile.id), key).toBe(true);
      // The page's look goes with it, and none of its tiles.
      expect((sample.page as unknown as { backgroundTheme?: string }).backgroundTheme, key).toBe("ocean");
      expect(sample.iphone, key).toBe(watchAddSampleIsPhone(key));
      // The tile drawn is of the kind a click adds.
      expect(tileKind(tileEntityId(sample.tile)), key).toBe(tileKind(watchAddEntityId(sample.add)));
    }
  });

  it("shows what a link opens, and outlines the place a spacer holds", () => {
    expect(watchAddSample("pageLink", PAGE)?.opens).toBe("page");
    expect(watchAddSample("peekLink", PAGE)?.opens).toBe("peek");
    expect(watchAddSample("statusPage", PAGE)?.opens).toBe("status");
    expect(watchAddSample("spacer", PAGE)?.outline).toBe(true);
    expect(watchAddSample("header", PAGE)?.outline).toBeUndefined();
    // A spacer and a header are drawn between devices, or they would show nothing.
    expect(watchPageTiles(watchAddSample("spacer", PAGE)!.page).length).toBeGreaterThan(1);
    expect(watchPageTiles(watchAddSample("header", PAGE)!.page).length).toBeGreaterThan(1);
    expect(watchAddSample("header", PAGE)?.tile.customLabel).toBe("Upstairs");
  });

  it("draws the template with a render of its own, and the Designer with a design", () => {
    const template = watchAddSample("template", PAGE)!;
    const render = template.templates.get(String(template.tile.id));
    expect(render?.result).toMatchObject({ ok: true });
    expect(render?.text).toBe(template.tile.templateString);
    const designer = watchAddSample("designer", PAGE)!;
    expect((designer.tile as unknown as { design?: { elements?: unknown[] } }).design?.elements?.length).toBeGreaterThan(0);
  });

  it("has no Home map picture until the home's map has a floor with a room", () => {
    expect(watchAddSample("homeMap", PAGE)).toBeUndefined();
    expect(watchAddSample("mapPage", PAGE, null)).toBeUndefined();
    expect(watchAddSample("homeMap", PAGE, { v: 1, floors: [{ ...MAP.floors[0]!, rooms: [], pins: [] }] })).toBeUndefined();
    expect(tileEntityId(watchAddSample("homeMap", PAGE, MAP)!.tile)).toBe(`home_map.${MAP.floors[0]!.id}`);
  });

  it("uses made up entities only", () => {
    for (const id of Object.keys(WATCH_ADD_SAMPLE_STATES)) expect(id).toContain("houselit_sample");
    for (const key of watchAddCardKeys()) {
      const sample = watchAddSample(key, PAGE, MAP);
      for (const id of Object.keys(sample?.states ?? {})) expect(id, key).toContain("houselit_sample");
    }
  });

  it("draws a device as the tile an add of it makes, with the home's own states", () => {
    const states = { "light.hall": { entity_id: "light.hall", state: "on", attributes: { friendly_name: "Hall" }, last_changed: "", last_updated: "" } };
    const sample = watchAddEntitySample(PAGE, watchEntityAddFromHass({ states }, "light.hall"))!;
    expect(tileEntityId(sample.tile)).toBe("light.hall");
    expect(watchPageTiles(sample.page)).toHaveLength(1);
    expect(sample.states).toEqual({});
  });
});
