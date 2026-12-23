// Add a tile's devices by room: the rooms on the home's floors, what comes
// first in each, the room a page is about, and what a row says.

import { describe, expect, it } from "vitest";

import { WatchAddListCache } from "../src/watch-pages/add-tile-list.js";
import {
  type AddRoomsHome,
  WATCH_ADD_NO_FLOOR,
  WATCH_ADD_NO_ROOM,
  watchAddRoomCount,
  watchAddRoomList,
  watchAddRoomName,
  watchAddRooms,
  watchAddUnavailable,
  watchPageRoom,
} from "../src/watch-pages/add-tile-rooms.js";
import type { WatchPage } from "../src/watch-pages/model.js";

const HOME = {
  floors: { up: { floor_id: "up", name: "Upstairs" }, down: { floor_id: "down", name: "Downstairs" }, attic: { floor_id: "attic", name: "Attic" } },
  areas: {
    kitchen: { area_id: "kitchen", name: "Kitchen", floor_id: "down" },
    bed: { area_id: "bed", name: "Bedroom", floor_id: "up" },
    living: { area_id: "living", name: "Living Room", floor_id: "down" },
    garden: { area_id: "garden", name: "Garden", floor_id: null },
    empty: { area_id: "empty", name: "Store", floor_id: "attic" },
  },
  devices: { hub: { id: "hub", area_id: "living" } },
  entities: {
    "light.kitchen": { entity_id: "light.kitchen", area_id: "kitchen" },
    "sensor.kitchen_heat": { entity_id: "sensor.kitchen_heat", area_id: "kitchen" },
    "switch.kitchen_led": { entity_id: "switch.kitchen_led", area_id: "kitchen", entity_category: "config" },
    "lock.kitchen": { entity_id: "lock.kitchen", area_id: "kitchen", hidden: true },
    "light.bed": { entity_id: "light.bed", area_id: "bed" },
    "media_player.living": { entity_id: "media_player.living", device_id: "hub" },
    "light.living": { entity_id: "light.living", area_id: "living" },
    "light.tree": { entity_id: "light.tree", area_id: "garden" },
    "scene.night": { entity_id: "scene.night" },
  },
} as unknown as AddRoomsHome;

const states = Object.fromEntries(Object.keys(HOME.entities ?? {}).map((entity_id) => [entity_id, { entity_id, state: "on", attributes: {}, last_changed: "", last_updated: "" }]));
const poolOf = (home: AddRoomsHome) => new WatchAddListCache().poolFor({ hass: { ...home, states } as never, onPage: new Set(), keep: new Set() }).candidates;
const ids = (room: { rows: readonly { entityId: string }[] } | undefined) => room?.rows.map((c) => c.entityId);
const pageOf = (name: string, entities: string[] = []) => ({ id: "P", name, items: entities.map((entityId, i) => ({ id: `T${i}`, entityId })) }) as unknown as WatchPage;

describe("the rooms", () => {
  it("stand on their floors in the home's own order, with no empty floor, and the devices in no room last", () => {
    const rooms = watchAddRooms(poolOf(HOME), HOME);
    expect(rooms.page).toBeUndefined();
    expect(rooms.floors.map((f) => [f.name, f.rooms.map((r) => r.name)])).toEqual([
      ["Upstairs", ["Bedroom"]], ["Downstairs", ["Kitchen", "Living Room"]], [WATCH_ADD_NO_FLOOR, ["Garden"]],
    ]);
    expect(rooms.none?.name).toBe(WATCH_ADD_NO_ROOM);
    expect(ids(rooms.none)).toEqual(["scene.night"]);
  });

  it("put the page's room first and once", () => {
    const rooms = watchAddRooms(poolOf(HOME), HOME, "living");
    expect(rooms.page?.name).toBe("Living Room");
    // The player is in the room by its device.
    expect(ids(rooms.page)).toEqual(["light.living", "media_player.living"]);
    expect(watchAddRoomList(rooms).map((r) => r.name)).toEqual(["Living Room", "Bedroom", "Kitchen", "Garden", WATCH_ADD_NO_ROOM]);
  });

  it("list what is worked before what is read, settings last, and leave out what the home hides", () => {
    const kitchen = watchAddRoomList(watchAddRooms(poolOf(HOME), HOME)).find((r) => r.id === "kitchen");
    expect(ids(kitchen)).toEqual(["light.kitchen", "sensor.kitchen_heat", "switch.kitchen_led"]);
  });

  it("are a plain list with no floor's name in a home without floors, and one list in a home without rooms", () => {
    const flat = watchAddRooms(poolOf(HOME), { ...HOME, floors: undefined } as AddRoomsHome);
    expect(flat.floors.map((f) => f.name)).toEqual([undefined]);
    expect(flat.floors[0]!.rooms.map((r) => r.name)).toEqual(["Kitchen", "Bedroom", "Living Room", "Garden"]);
    const none = watchAddRooms(poolOf({}), {});
    expect(none.floors).toEqual([]);
    expect(none.none?.rows).toHaveLength(9);
  });

  it("show eight devices at first, and one left over rather than a line that says one more", () => {
    expect(watchAddRoomCount(5)).toBe(5);
    expect(watchAddRoomCount(9)).toBe(9);
    expect(watchAddRoomCount(10)).toBe(8);
    expect(watchAddRoomCount(40, 32)).toBe(32);
  });
});

describe("the page's room", () => {
  it("is the one of its name, else the longest one its name holds", () => {
    expect(watchPageRoom(pageOf("kitchen"), HOME)).toBe("kitchen");
    expect(watchPageRoom(pageOf("Living Room lights"), HOME)).toBe("living");
    // Whole words: a bedroom is no garden, and "Bed" no Bedroom.
    expect(watchPageRoom(pageOf("Bed"), HOME)).toBeUndefined();
  });

  it("is else where most of its devices are, from two on", () => {
    expect(watchPageRoom(pageOf("Evening", ["light.living", "media_player.living", "light.bed"]), HOME)).toBe("living");
    expect(watchPageRoom(pageOf("Evening", ["light.living"]), HOME)).toBeUndefined();
    expect(watchPageRoom(pageOf("Evening", ["light.living", "media_player.living", "light.bed", "light.tree"]), HOME)).toBeUndefined();
  });
});

describe("a row's words", () => {
  it("name a device Home Assistant cannot reach, and nothing else", () => {
    expect(watchAddUnavailable({ state: "unavailable" })).toBe("Unavailable");
    expect(watchAddUnavailable({ state: "unknown" })).toBeUndefined();
    expect(watchAddUnavailable(undefined)).toBeUndefined();
  });

  it("put the room before a name the page has already, unless the name says it", () => {
    expect(watchAddRoomName("Ceiling", ["ceiling"], "Kitchen")).toBe("Kitchen Ceiling");
    expect(watchAddRoomName("Ceiling", ["Lamp"], "Kitchen")).toBe("Ceiling");
    expect(watchAddRoomName("Kitchen", ["Kitchen"], "Kitchen")).toBe("Kitchen");
    expect(watchAddRoomName("Ceiling", ["Ceiling"], undefined)).toBe("Ceiling");
  });
});
