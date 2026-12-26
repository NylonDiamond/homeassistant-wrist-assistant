// Live tiles everywhere a page's tiles are handled: copies, the other kind of
// device, moving, another device, gone devices, looks, the limits, and the
// cases the integration reads too (`tests/test_live_tiles.py`).

import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { HassLike } from "../src/ha-api.js";
import { copiedTileSize, pageForOtherKind } from "../src/watch-pages/copy-to-kind.js";
import { withNewTileIds } from "../src/watch-pages/edit.js";
import { goneTileIds } from "../src/watch-pages/gone-tiles.js";
import { liveAsksCar, liveBeside, liveFaceOffered, liveFoundRoles, livePickedEntities, liveRoleEntities } from "../src/watch-pages/live-home.js";
import { LIVE_MAX_BYTES, LIVE_MAX_LIST, LIVE_MAX_TEXT, liveTileProblems } from "../src/watch-pages/live-limits.js";
import { LIVE_FACES, type LiveEntity, liveFace, liveFacesFor, liveFirstFace, liveChanged, resetLive } from "../src/watch-pages/live-tiles.js";
import { type WatchPage, type WatchPageTile, type WatchPagesDocument, tileLabel, tileSymbol, watchPageTiles } from "../src/watch-pages/model.js";
import { pageControlOf, withPageControl, withPageLook } from "../src/watch-pages/page-looks.js";
import { movePageOf } from "../src/watch-pages/page-moving.js";
import { movePage, moveNewSize, moveTileWorks } from "../src/watch-pages/page-moves.js";
import { setWatchTileControl, watchTileControl, watchTileControlOffers } from "../src/watch-pages/tile-control-model.js";
import { setWatchTileEntity } from "../src/watch-pages/tile-entity.js";
import { watchTileSettingsSections } from "../src/watch-pages/tile-settings-options.js";

const ROOM = "live.C3A0E000-0000-4000-8000-000000000001";
const tile = (entityId: string, extra: Record<string, unknown> = {}): WatchPageTile => ({ id: "T1", entityId, gridCol: 0, gridRow: 0, colSpan: 6, rowSpan: 6, ...extra });
const live = (entityId: string, held: Record<string, unknown> = {}, extra: Record<string, unknown> = {}) =>
  tile(entityId, { tileControl: "live", ...(Object.keys(held).length === 0 ? {} : { live: held }), ...extra });
const page = (...items: WatchPageTile[]): WatchPage => ({ id: "P", name: "Home", items });
const doc = (...items: WatchPageTile[]): WatchPagesDocument => ({ schemaVersion: 1, pages: [page(...items)] });
const tilesOf = (document: WatchPagesDocument): WatchPageTile[] => watchPageTiles((document.pages as WatchPage[])[0]!);
const first = (document: WatchPagesDocument): WatchPageTile => tilesOf(document)[0]!;

const e = (entity_id: string, state = "on", attributes: Record<string, unknown> = {}) => ({ entity_id, state, attributes });
function home(entities: (ReturnType<typeof e> & { device?: string; area?: string })[]): HassLike {
  return {
    states: Object.fromEntries(entities.map(({ device: _d, area: _a, ...state }) => [state.entity_id, state])),
    entities: Object.fromEntries(entities.map((one) => [one.entity_id, { device_id: one.device ?? null, area_id: one.area ?? null }])),
    devices: {}, areas: { kitchen: { name: "Kitchen" } },
  } as unknown as HassLike;
}

describe("the devices of the later looks", () => {
  const of = (hass: HassLike, face: string, role: string, held: Record<string, unknown> = {}) => liveRoleEntities(hass, live(ROOM, { face, ...held }), liveFace(face)!, liveFace(face)!.with.find((r) => r.role === role)!).ids;

  it("give a picked pet its own flap", () => {
    const pet = (id: string, device: string) => ({ ...e(`device_tracker.${id}`, "home", { friendly_name: `${id} cat` }), device });
    const flap = (id: string, device: string) => ({ ...e(`lock.${id}`, "unlocked", { friendly_name: `${id} cat flap` }), device });
    const hass = home([pet("ada", "d1"), flap("front", "d1"), pet("bo", "d2"), flap("back", "d2")]);
    expect(of(hass, "catflap", "flap", { with: { pet: ["device_tracker.bo"] } })).toEqual(["lock.back"]);
    expect(of(hass, "catflap", "flap", { with: { pet: ["device_tracker.ada"] } })).toEqual(["lock.front"]);
  });

  it("find the fridge's own temperature in its room", () => {
    const warm = { device_class: "temperature", unit_of_measurement: "°F" };
    const hass = home([{ ...e("sensor.fridge_temperature", "37", { ...warm, friendly_name: "Fridge Temperature" }), area: "kitchen", device: "d1" }, { ...e("light.kitchen"), area: "kitchen" }]);
    const face = liveFace("magnetdoor")!;
    expect(liveRoleEntities(hass, live("light.kitchen", { face: "magnetdoor" }), face, face.with.find((r) => r.role === "temperature")!).ids).toEqual(["sensor.fridge_temperature"]);
  });

  it("offer the hooks for trackers, which are diagnostic by themselves", () => {
    const hass = home([e("device_tracker.keys", "home")]);
    (hass.entities as unknown as Record<string, Record<string, unknown>>)["device_tracker.keys"]!.entity_category = "diagnostic";
    expect(liveFaceOffered(hass, liveFace("doorhooks")!)).toBe(true);
    expect(liveFaceOffered(home([e("light.a")]), liveFace("doorhooks")!)).toBe(false);
  });

  it("offer a look only when all it needs is there", () => {
    const speaker = e("media_player.a", "idle", { device_class: "speaker" }), voice = e("tts.piper", "unknown");
    const bell = (...all: ReturnType<typeof e>[]) => liveFaceOffered(home(all), liveFace("dinnerbell")!);
    expect([bell(speaker), bell(voice), bell(speaker, voice)]).toEqual([false, false, true]);
  });

  it("ask which car for every look of a car, and offer none in a home without one", () => {
    expect(["car", "walnutdash", "reachring", "doorhooks", "chargepump"].map((id) => liveAsksCar(liveFace(id)!))).toEqual([true, true, true, false, false]);
    const battery = { ...e("sensor.phone_battery", "60", { device_class: "battery", unit_of_measurement: "%" }), device: "phone" };
    for (const id of ["car", "walnutdash", "reachring"]) expect(liveFaceOffered(home([battery]), liveFace(id)!), id).toBe(false);
  });
});

describe("a live tile of its own", () => {
  it("takes a new id in a copy, and is called and drawn as its face", () => {
    const copy = withNewTileIds(live(ROOM, { face: "room" }));
    expect(copy.entityId).toMatch(/^live\.[0-9A-F-]{36}$/);
    expect(copy.entityId).not.toBe(ROOM);
    expect(copy.live).toEqual({ face: "room" });
    expect(tileLabel(live(ROOM, { face: "still" }))).toBe("Still open");
    expect(tileSymbol(live(ROOM, { face: "still" }))).toBe("checkmark.shield.fill");
    expect(tileLabel(live(ROOM, { face: "from a newer app" }))).toBe("Live tile");
    expect(watchTileSettingsSections(live(ROOM, { face: "room" }))).toEqual(["live", "icon", "visibility"]);
  });
});

describe("Works as", () => {
  it("offers the live tile first, then today's choices, and nothing where there is one way", () => {
    const offers = (t: WatchPageTile, states = {}) => watchTileControlOffers(t, states).map((c) => c.value);
    expect(offers(tile("light.a"))).toEqual(["live", "button", "slider"]);
    expect(offers(tile("lock.a"))).toEqual(["live", "button"]);
    expect(offers(tile("music_hub.A"))).toEqual(["button", "player", "slider", "search", "favorites"]);
    expect(offers(tile("group.a"))).toEqual([]);
    expect(offers(live(ROOM, { face: "room" }))).toEqual([]);
    // A TV drawn as a remote is no slider, but it has a live tile.
    expect(offers(tile("media_player.tv"), { "media_player.tv": e("media_player.tv", "on", { device_class: "tv" }) })).toEqual(["live", "button"]);
    // A sensor of words has none.
    expect(offers(tile("sensor.words"), { "sensor.words": e("sensor.words", "hello") })).toEqual([]);
  });

  it("writes live, and back to a button keeps what was picked", () => {
    const on = setWatchTileControl(doc(tile("light.a")), "P", "T1", "live");
    expect(first(on).tileControl).toBe("live");
    const picked = doc(live("climate.a", { with: { humidity: "sensor.h" } }));
    const off = first(setWatchTileControl(picked, "P", "T1", "button"));
    expect(Object.hasOwn(off, "tileControl")).toBe(false);
    expect(off.live).toEqual({ with: { humidity: "sensor.h" } });
    expect(watchTileControl(off)).toBe("button");
    expect(setWatchTileControl(doc(tile("group.a")), "P", "T1", "live")).toEqual(doc(tile("group.a")));
  });
});

describe("the other kind of device", () => {
  it("gives a live tile the size its face needs there, and drops a page it cannot open", () => {
    const size = (t: WatchPageTile, w: number, h: number, kind: "watch" | "iphone") => Object.values(copiedTileSize(t, w, h, kind));
    expect(size(live("light.a"), 4, 6, "watch")).toEqual([6, 6]);
    expect(size(live("light.a"), 12, 2, "watch")).toEqual([12, 3]);
    expect(size(live("light.a"), 6, 7, "iphone")).toEqual([6, 7]);
    expect(size(live(ROOM, { face: "map" }), 12, 5, "watch")).toEqual([12, 8]);
    const from = page(live(ROOM, { face: "room", set: { area: "kitchen", opens: "page", page: "GARDEN" } }));
    const there = pageForOtherKind(from, "watch", { hasPage: (id) => id === "GARDEN" }).page;
    expect(watchPageTiles(there)[0]!.live).toEqual({ face: "room", set: { area: "kitchen", opens: "page", page: "GARDEN" } });
    const gone = pageForOtherKind(from, "watch", { hasPage: () => false });
    expect(watchPageTiles(gone.page)[0]!.live).toEqual({ face: "room", set: { area: "kitchen" } });
    expect(gone.leftOut).toEqual([]);
  });
});

describe("moving", () => {
  it("knows each face's sizes, and gives way only as far as it is still one", () => {
    expect(moveNewSize({ id: "a", kind: "light", control: "live", live: "light" }, "iphone")).toEqual({ colSpan: 4, rowSpan: 6 });
    expect(moveNewSize({ id: "a", kind: "live", control: "live", live: "room" }, "watch")).toEqual({ colSpan: 12, rowSpan: 5 });
    for (const face of LIVE_FACES) for (const device of ["watch", "iphone"] as const) {
      const { colSpan, rowSpan } = moveNewSize({ id: "a", kind: "x", control: "live", live: face.id }, device);
      expect([colSpan, rowSpan], `${face.id} ${device}`).toEqual([...face.size[device].first]);
      expect(moveTileWorks({ control: "live", live: face.id }, device, colSpan, rowSpan), face.id).toBe(true);
    }
    // One screen: a new tile takes rows from a live tile, but not below its least.
    const on = movePageOf(page(live("light.a", {}, { colSpan: 12, rowSpan: 8 })), "iphone", 8);
    expect(on.tiles[0]).toMatchObject({ control: "live", live: "light" });
    const made = movePage({ ...on, one: true }, { do: "add", tile: { id: "N", kind: "button", colSpan: 12, rowSpan: 3 } });
    expect(made.places.T1!.rowSpan).toBeGreaterThanOrEqual(2);
    expect(moveTileWorks(on.tiles[0]!, "iphone", made.places.T1!.colSpan, made.places.T1!.rowSpan)).toBe(true);
  });
});

describe("another device on the tile", () => {
  it("stays a live tile, without the old device's own entities", () => {
    const held = doc(live("climate.a", { with: { humidity: "sensor.a_humidity", outside: "weather.home" }, set: { big: "set" } }));
    const same = first(setWatchTileEntity(held, "P", "T1", { entityId: "climate.b" }, { entityId: "climate.a" }));
    expect(same.live).toEqual({ with: { outside: "weather.home" }, set: { big: "set" } });
    expect(same.tileControl).toBe("live");
    const light = first(setWatchTileEntity(held, "P", "T1", { entityId: "light.b", state: "on", attributes: {} }, { entityId: "climate.a" }));
    expect(light).toMatchObject({ entityId: "light.b", tileControl: "live" });
    expect(Object.hasOwn(light, "live")).toBe(false);
    const speaker = first(setWatchTileEntity(held, "P", "T1", { entityId: "media_player.b" }, { entityId: "climate.a" }));
    expect(Object.hasOwn(speaker, "live") || Object.hasOwn(speaker, "tileControl")).toBe(false);
  });
  it("loses the old device's own entities while it is a button too, for when it is live again", () => {
    const held = doc(live("switch.washer", { face: "plug", with: { power: "sensor.washer_power" } }, { tileControl: "button" }));
    const lamp = first(setWatchTileEntity(held, "P", "T1", { entityId: "switch.lamp" }, { entityId: "switch.washer" }));
    expect(lamp.live).toEqual({ face: "plug" });
    expect(lamp.tileControl).toBe("button");
    const light = first(setWatchTileEntity(held, "P", "T1", { entityId: "light.b", state: "on", attributes: {} }, { entityId: "switch.washer" }));
    expect(Object.hasOwn(light, "live")).toBe(false);
    expect(watchTileControl(light)).not.toBe("live");
  });
});

describe("a device that is gone", () => {
  const hass = home([e("light.a"), e("scene.a"), e("scene.b")]);
  it("tells of a tile whose device, or everything it needs, is not there", () => {
    const ids = (...items: WatchPageTile[]) => goneTileIds(hass, page(...items));
    expect(ids(live("light.a"), live("light.gone", {}, { id: "T2" }))).toEqual(["T2"]);
    expect(ids(live(ROOM, { face: "scenes" }))).toEqual([]);
    expect(ids(live(ROOM, { face: "scenes", with: { scenes: ["scene.a", "scene.gone"] } }))).toEqual([]);
    expect(ids(live(ROOM, { face: "scenes", with: { scenes: ["scene.gone"] } }))).toEqual(["T1"]);
  });
  it("lists what a tile is with", () => {
    expect(livePickedEntities(live(ROOM, { face: "still", with: { doors: ["binary_sensor.a"], locks: "lock.a" }, set: { skip: ["binary_sensor.b"] } })))
      .toEqual(["binary_sensor.a", "lock.a", "binary_sensor.b"]);
    expect(livePickedEntities(tile("light.a", { live: { with: { x: "light.b" } } }))).toEqual([]);
  });
});

describe("a copy for the other kind of device", () => {
  it("gives a live tile left alone in its row the whole width", () => {
    const at = (gridCol: number, gridRow: number) => ({ gridCol, gridRow, colSpan: 6, rowSpan: 4, tileControl: "live" });
    const items = [
      { id: "1", entityId: "weather.a", ...at(0, 0) }, { id: "2", entityId: ROOM, live: { face: "map" }, ...at(6, 0) }, { id: "3", entityId: "light.a", ...at(0, 4) },
    ];
    const page = { id: "P", name: "Home", items } as unknown as Parameters<typeof pageForOtherKind>[0];
    expect((pageForOtherKind(page, "watch").page.items as { gridCol: number; colSpan: number }[]).map((t) => [t.gridCol, t.colSpan])).toEqual([[0, 12], [0, 12], [0, 6]]);
  });
});

describe("what a role finds", () => {
  const hass = home([
    { ...e("switch.coffee"), device: "d1" }, { ...e("sensor.coffee_power", "42", { device_class: "power" }), device: "d1" },
    { ...e("light.k1"), area: "kitchen" }, { ...e("light.other"), area: "hall" }, { ...e("scene.dinner"), area: "kitchen" },
    { ...e("switch.plain") },
  ]);
  it("looks at the device, then the area, and says whether it was picked", () => {
    expect(liveBeside(hass, "switch.coffee").map((x) => x.entity_id)).toEqual(["sensor.coffee_power"]);
    expect(liveFoundRoles(hass, "switch.coffee")).toEqual(["power"]);
    expect(liveFoundRoles(hass, "switch.plain")).toEqual([]);
    const room = liveFace("room")!;
    const lights = room.with.find((r) => r.role === "lights")!;
    expect(liveRoleEntities(hass, live(ROOM, { face: "room", set: { area: "kitchen" } }), room, lights)).toEqual({ ids: ["light.k1"], picked: false });
    expect(liveRoleEntities(hass, live(ROOM, { face: "room", with: { lights: [] }, set: { area: "kitchen" } }), room, lights)).toEqual({ ids: [], picked: true });
  });

  it("gives a room the temperature of its air, never a freezer's", () => {
    const warm = { device_class: "temperature" };
    const room = liveFace("room")!;
    const role = room.with.find((r) => r.role === "temperature")!;
    const kitchen = live(ROOM, { face: "room", set: { area: "kitchen" } });
    const freezer = { ...e("sensor.freezer_temperature", "1", warm), area: "kitchen" };
    expect(liveRoleEntities(home([freezer, { ...e("sensor.kitchen_temperature", "70", warm), area: "kitchen" }]), kitchen, room, role).ids).toEqual(["sensor.kitchen_temperature"]);
    expect(liveRoleEntities(home([freezer]), kitchen, room, role).ids).toEqual([]);
    const rooms = liveFace("temps")!;
    const all = home([freezer, e("climate.car_cabin"), e("sensor.kitchen_temperature", "70", warm)]);
    expect(liveRoleEntities(all, live(ROOM, { face: "temps" }), rooms, rooms.with[0]!).ids).toEqual(["sensor.kitchen_temperature"]);
  });

  it("gives a room its own scenes, those of the whole home only where it has no others", () => {
    const scene = (id: string, name: string) => ({ ...e(`scene.${id}`, "", { friendly_name: name }), area: "kitchen" });
    const room = liveFace("room")!;
    const role = room.with.find((r) => r.role === "scenes")!;
    const kitchen = live(ROOM, { face: "room", set: { area: "kitchen" } });
    const whole = scene("home_dinner", "Whole Home Dinner");
    expect(liveRoleEntities(home([whole, scene("dinner", "Kitchen Dinner")]), kitchen, room, role).ids).toEqual(["scene.dinner"]);
    expect(liveRoleEntities(home([whole]), kitchen, room, role).ids).toEqual(["scene.home_dinner"]);
  });

  it("gives a garage or a lock the sensor of its own door, never one beside it", () => {
    const face = liveFace("lock")!;
    const role = face.with.find((r) => r.role === "door")!;
    const door = (id: string, name: string, more = {}) => ({ ...e(`binary_sensor.${id}`, "off", { device_class: "door", friendly_name: name }), area: "garage", ...more });
    const found = (entityId: string, name: string, ...beside: ReturnType<typeof door>[]) =>
      liveRoleEntities(home([{ ...e(entityId, "closed", { friendly_name: name, device_class: "garage" }), area: "garage", device: "d1" }, ...beside]), live(entityId, { face: "lock" }), face, role).ids;
    const side = door("side", "Side Door");
    expect(found("cover.garage", "Garage Door", side, door("entry", "Garage Entry Door"))).toEqual([]);
    expect(found("cover.left", "Left Garage Door", side, door("right", "Right Garage Door"), door("left", "Left Garage Door Sensor"))).toEqual(["binary_sensor.left"]);
    expect(found("lock.front", "Front Door Lock", side, door("front", "Front Door"))).toEqual(["binary_sensor.front"]);
    // One of its own device is its own, whatever it is called.
    expect(found("cover.garage", "Garage Door", side, door("tilt", "Tilt", { device: "d1" }))).toEqual(["binary_sensor.tilt"]);
  });
});

describe("page looks", () => {
  it("leave a live tile as it is", () => {
    const held = doc(live("light.a"), tile("light.b", { id: "T2" }));
    const sliders = tilesOf(withPageControl(held, "P", "slider"));
    expect(sliders.map((t) => watchTileControl(t))).toEqual(["live", "slider"]);
    expect(pageControlOf(page(live("light.a")))).toBeUndefined();
    const calm = tilesOf(withPageLook(held, "P", "calm"))[0]!;
    expect(Object.hasOwn(calm, "arrange")).toBe(false);
  });
  it("Reset takes what was picked off, and keeps which one it is", () => {
    const held = doc(live(ROOM, { face: "room", with: { lights: ["light.a"] }, set: { area: "kitchen", opens: "page", page: "X" } }));
    expect(first(resetLive(held, "P", "T1")).live).toEqual({ face: "room", set: { area: "kitchen" } });
  });
  it("Reset keeps which car it is, and a new car's tile has nothing to reset", () => {
    const kona = { face: "car", with: { level: "sensor.kona_battery" } };
    expect(liveChanged(live(ROOM, kona))).toBe(false);
    const held = doc(live(ROOM, { ...kona, with: { ...kona.with, range: "sensor.other_range" }, set: { body: "suv" } }));
    expect(liveChanged(first(held))).toBe(true);
    expect(first(resetLive(held, "P", "T1")).live).toEqual(kona);
    // Nothing of a face from a newer app is taken off.
    const newer = doc(live(ROOM, { face: "robot", with: { of: "sensor.a" } }));
    expect(resetLive(newer, "P", "T1")).toBe(newer);
    // The room it is for is no change either.
    expect(liveChanged(live(ROOM, { face: "room", set: { area: "kitchen" } }))).toBe(false);
    expect(liveChanged(live(ROOM, { face: "room", with: { lights: [] }, set: { area: "kitchen" } }))).toBe(true);
  });
});

describe("the limits", () => {
  it("are the integration's, and say what is wrong", () => {
    const source = readFileSync(new URL("../../custom_components/wrist_assistant/const.py", import.meta.url), "utf8");
    expect(source).toContain("LIVE_MAX_BYTES = 32 * 1024");
    expect(LIVE_MAX_BYTES).toBe(32 * 1024);
    expect(source).toContain(`LIVE_MAX_LIST = ${LIVE_MAX_LIST}`);
    expect(source).toContain(`LIVE_MAX_TEXT = ${LIVE_MAX_TEXT}`);
    expect(liveTileProblems(tile("light.a", { live: { set: { password: `secret${"x".repeat(LIVE_MAX_TEXT)}` } } })).join()).not.toContain("secret");
    const problems = (held: unknown) => liveTileProblems(tile("light.a", { live: held }));
    for (const fine of [undefined, null, {}, { face: "from a newer app", with: { x: ["light.a"] }, set: { a: 1, b: true, c: "d", e: ["f"] }, more: { a: ["b"] } }]) expect(problems(fine)).toEqual([]);
    for (const bad of ["x", { face: 1 }, { with: [] }, { with: { a: 1 } }, { set: { a: { b: 1 } } }, { with: { a: Array.from({ length: LIVE_MAX_LIST + 1 }, () => "light.a") } }, { more: { a: { b: { c: 1 } } } }, { more: { a: "x".repeat(LIVE_MAX_BYTES) } }, { set: { a: "x".repeat(LIVE_MAX_TEXT + 1) } }]) {
      expect(problems(bad), JSON.stringify(bad).slice(0, 60)).toHaveLength(1);
    }
  });
});

// ── the cases both sides read ────────────────────────────────────────────

const CASES = new URL("./fixtures-pages/live/faces.json", import.meta.url);

describe("the shared cases", () => {
  it("say the same faces here as in the integration", () => {
    const table = JSON.parse(readFileSync(CASES, "utf8")) as { note: string; cases: { entity: LiveEntity; found?: string[]; first?: string; faces?: string[] }[] };
    const made = { ...table, cases: table.cases.map(({ entity, found }) => ({
      entity, ...(found === undefined ? {} : { found }),
      first: liveFirstFace(entity, found)?.id ?? "",
      faces: liveFacesFor(entity, found).map((face) => face.id),
    })) };
    // WRITE_LIVE_CASES=1 npx vitest run test/live-tiles-base.test.ts writes what they expect now.
    if (process.env.WRITE_LIVE_CASES === "1") writeFileSync(CASES, `${JSON.stringify(made, null, 1)}\n`);
    expect(table).toEqual(made);
    expect(table.cases.length).toBeGreaterThan(40);
  });
});
