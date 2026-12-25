// Add a tile makes live tiles: an entity whose kind has a face, and the faces
// that are for no single entity. `fixtures-pages/live/new-tiles.json` holds the
// tiles both sides make: `tests/test_live_tiles.py` in the integration reads it
// too. Written again with WRITE_LIVE_CASES=1.

import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { HassLike } from "../src/ha-api.js";
import { liveCars, liveOffers, liveRoleEntities } from "../src/watch-pages/live-home.js";
import { LIVE_FACES, liveFace, liveFacesWithoutEntity } from "../src/watch-pages/live-tiles.js";
import type { WatchPage, WatchPagesDocument } from "../src/watch-pages/model.js";
import { setWatchPageFitToScreen, setWatchPageSlideRightAway, watchPageSlidesRightAway } from "../src/watch-pages/page-settings-model.js";
import { type WatchTileAdd, newWatchEntityTile, newWatchTile, watchEntityAddFromHass } from "../src/watch-pages/tile-new.js";

const FILE = new URL("./fixtures-pages/live/new-tiles.json", import.meta.url).pathname;
const ids = () => { let n = 0; return { newId: () => `C3A0E000-0000-4000-8000-00000000000${++n}` }; };
/** The keys that make a tile live, without its place and its colors. */
const essence = (tile: Record<string, unknown>) => Object.fromEntries(["colSpan", "customLabel", "entityId", "live", "rowSpan", "tileControl"].filter((k) => Object.hasOwn(tile, k)).map((k) => [k, tile[k]]));

const ENTITIES: { entity: { entity_id: string; state: string; attributes: Record<string, unknown> }; found?: string[] }[] = [
  { entity: { entity_id: "light.sofa", state: "on", attributes: {} } },
  { entity: { entity_id: "cover.garage", state: "open", attributes: { device_class: "garage" } } },
  { entity: { entity_id: "cover.blind", state: "open", attributes: { device_class: "blind" } } },
  { entity: { entity_id: "switch.kettle", state: "on", attributes: {} }, found: ["power"] },
  { entity: { entity_id: "switch.kettle", state: "on", attributes: { device_class: "outlet" } } },
  { entity: { entity_id: "switch.porch", state: "on", attributes: {} } },
  { entity: { entity_id: "camera.door", state: "idle", attributes: {} } },
  { entity: { entity_id: "siren.a", state: "on", attributes: {} } },
];
const FACES: Record<string, unknown>[] = [
  { face: "room", area: { id: "kitchen", name: "Kitchen" } },
  { face: "scenes", area: { id: "kitchen", name: "Kitchen" } },
  { face: "scenes" }, { face: "energy" }, { face: "still" }, { face: "head" },
  { face: "car", with: { level: "sensor.kona_battery" }, name: "Kona" },
];

interface Case { device: "watch" | "iphone"; entity?: (typeof ENTITIES)[number]["entity"]; found?: string[]; face?: Record<string, unknown>; tile: Record<string, unknown> }
const madeOf = (c: Omit<Case, "tile">): Record<string, unknown> => {
  const add: WatchTileAdd = c.face !== undefined
    ? ({ kind: "live", device: c.device, ...c.face } as unknown as WatchTileAdd)
    : { kind: "entity", ...watchEntityAddFromHass({ states: { [c.entity!.entity_id]: c.entity! } }, c.entity!.entity_id), live: { device: c.device, found: c.found ?? [] } };
  return essence(newWatchTile(add, undefined, ids()));
};

const devices = ["watch", "iphone"] as const;
if (process.env.WRITE_LIVE_CASES === "1") {
  const cases = devices.flatMap((device) => [
    ...ENTITIES.map((one) => ({ device, ...one })),
    ...FACES.map((face) => ({ device, face })),
  ]).map((c) => ({ ...c, tile: madeOf(c) }));
  writeFileSync(FILE, `${JSON.stringify({ note: "New live tiles as Add a tile and page_tiles_make make them: the keys that matter. Read by test/live-tiles-add.test.ts and tests/test_live_tiles.py.", cases }, null, 1)}\n`);
}

describe("a new live tile", () => {
  const { cases } = JSON.parse(readFileSync(FILE, "utf8")) as { cases: Case[] };
  it.each(cases.map((c) => [`${c.entity?.entity_id ?? String(c.face?.face)} on ${c.device}`, c] as const))("%s", (_name, c) => {
    expect(madeOf(c)).toEqual(c.tile);
  });

  it("is a tile of before where nothing asks for a live one", () => {
    const tile = newWatchEntityTile({ entityId: "light.sofa" }, undefined, ids());
    expect(tile.tileControl).toBeUndefined();
    expect([tile.colSpan, tile.rowSpan]).toEqual([6, 4]);
  });
});

type One = { id: string; state?: string; cls?: string; device?: string; area?: string; name?: string };
function home(...all: One[]): HassLike {
  return {
    states: Object.fromEntries(all.map((o) => [o.id, { entity_id: o.id, state: o.state ?? "on", attributes: { ...(o.cls === undefined ? {} : { device_class: o.cls }), friendly_name: o.name ?? o.id } }])),
    entities: Object.fromEntries(all.map((o) => [o.id, { device_id: o.device ?? null, area_id: o.area ?? null }])),
    devices: { ev: { name: "Kona" }, phone: { name: "A phone" }, lock: { name: "Door lock" } }, areas: { kitchen: { name: "Kitchen" }, attic: { name: "Attic" } },
  } as unknown as HassLike;
}

describe("what Add a tile offers of the ones with no entity", () => {
  it("is only what the home has something for", () => {
    // What a person fills in needs nothing of the home.
    for (const id of liveOffers(home()).faces) expect(liveFace(id)!.with.filter((role) => role.needed), id).toEqual([]);
    expect(["head", "daysuntil", "count"].every((id) => liveOffers(home()).faces.has(id))).toBe(true);
    const some = liveOffers(home({ id: "light.a", area: "kitchen" }, { id: "scene.b" }, { id: "camera.c" }, { id: "person.d", state: "home" }));
    expect(some.faces.has("room") && some.faces.has("scenes") && some.faces.has("camera") && some.faces.has("map")).toBe(true);
    expect(some.faces.has("car") || some.faces.has("temps")).toBe(false);
    expect(some.rooms.get("room")).toEqual([{ id: "kitchen", name: "Kitchen" }]);
    // Each asks for the rooms that have its own kind of thing.
    const shade = liveOffers(home({ id: "light.a", area: "kitchen" }, { id: "cover.b", cls: "blind", area: "attic" }));
    expect(shade.rooms.get("roomlights")).toEqual([{ id: "kitchen", name: "Kitchen" }]);
    expect(shade.rooms.get("shaderow")).toEqual([{ id: "attic", name: "Attic" }]);
    expect(some.faces.has("shaderow")).toBe(false);
  });

  it("leaves out a tile the home has only a side part of", () => {
    const salt = liveOffers(home({ id: "sensor.softener", name: "Softener Salt" }, { id: "light.a", area: "kitchen" }));
    expect(salt.faces.has("pool") || salt.faces.has("camera")).toBe(false);
    expect(liveOffers(home({ id: "sensor.pool", cls: "temperature", name: "Pool Water" })).faces.has("pool")).toBe(true);
  });

  it("knows a car from a phone and a door lock, and fills its tile from its own device", () => {
    const hass = home(
      { id: "sensor.kona_battery", cls: "battery", device: "ev", state: "71" }, { id: "sensor.kona_range", cls: "distance", device: "ev", name: "Kona range" }, { id: "lock.kona", device: "ev" },
      { id: "sensor.phone_battery", cls: "battery", device: "phone" }, { id: "device_tracker.phone", device: "phone" },
      { id: "sensor.lock_battery", cls: "battery", device: "lock" }, { id: "lock.front", device: "lock" },
    );
    expect(liveCars(hass)).toEqual([{ level: "sensor.kona_battery", name: "Kona" }]);
    const car = liveFace("car")!;
    const tile = newWatchTile({ kind: "live", face: "car", device: "watch", with: { level: "sensor.kona_battery" } }, undefined, ids());
    expect(liveRoleEntities(hass, tile, car, car.with.find((r) => r.role === "lock")!).ids).toEqual(["lock.kona"]);
  });

  it("has a line for each", () => {
    for (const face of liveFacesWithoutEntity()) expect(face.for).not.toMatch(/[–—]| - /);
    expect(LIVE_FACES.length).toBeGreaterThan(liveFacesWithoutEntity().length);
  });
});

describe("Slide right away", () => {
  const doc = (): WatchPagesDocument => ({ schemaVersion: 1, pages: [{ id: "P", name: "Home", items: [] } as unknown as WatchPage] });
  const page = (d: WatchPagesDocument) => (d.pages as WatchPage[])[0]!;
  it("holds only while the page fits one screen, and is no key when off", () => {
    const on = setWatchPageSlideRightAway(doc(), "P", true);
    expect(page(on).slideRightAway).toBe(true);
    expect(watchPageSlidesRightAway(page(on), "iphone")).toBe(false);
    const one = setWatchPageFitToScreen(on, "P", true, "watch");
    expect(watchPageSlidesRightAway(page(one), "watch")).toBe(true);
    expect(watchPageSlidesRightAway(page(one), "iphone")).toBe(false);
    expect(page(setWatchPageSlideRightAway(one, "P", false))).not.toHaveProperty("slideRightAway");
  });
});
