// The Pages tab's sheets, apart from the element: New page's devices, kinds
// and rooms, and Make a copy's ticks, name and refusals.

import { describe, expect, it } from "vitest";

import { copyLines, copyNameFor, copyRefusal, newCopyForm, tickCopyForm } from "../src/watch-pages/make-copy.js";
import { lastNewPageDevices, keepNewPageDevices, newPageOwners, resetNewPageDevicesForTest, roomAreas, roomEntities, roomPicked, tickRoomEntity, newPageDocument, newPageForm, newPageRefusal, renderNewPageSheet } from "../src/watch-pages/new-page-sheet.js";
import { renderTicks, CHIP_COPY_HINT } from "../src/library/ticks.js";
import type { HassLike } from "../src/ha-api.js";
import type { IconProvider } from "../src/renderer.js";
import type { NewPageForm, NewPageSheetInput } from "../src/watch-pages/new-page-sheet.js";
import { libraryOf } from "../src/library/model.js";
import { CHEN, DEVICES, JESSE, PAGE1, PHONE, summary } from "./library-fixture.js";
import { flat } from "./library-tab-fake.js";

function store() {
  const held = new Map<string, string>();
  return { getItem: (k: string) => held.get(k) ?? null, setItem: (k: string, v: string) => { held.set(k, v); } };
}

describe("New page", () => {
  it("ticks every device the first time, then the last new page's that are still here", () => {
    resetNewPageDevicesForTest();
    const s = store();
    expect(newPageOwners(DEVICES, lastNewPageDevices(s))).toEqual([CHEN, JESSE, PHONE]);
    keepNewPageDevices([PHONE, "gone-watch"], s);
    expect(newPageOwners(DEVICES, lastNewPageDevices(s))).toEqual([PHONE]);
    // A watch still waiting for its iPhone is never ticked.
    expect(newPageOwners(DEVICES, undefined, (id) => id === CHEN)).toEqual([JESSE, PHONE]);
    resetNewPageDevicesForTest();
  });

  it("lists a room's controls ticked and the rest under More, skipping hidden and diagnostic entities", () => {
    const hass = {
      states: {
        "light.k": { state: "on", attributes: { friendly_name: "Ceiling" } },
        "scene.k": { state: "", attributes: { friendly_name: "Cook" } },
        "sensor.k": { state: "20", attributes: { friendly_name: "Air" } },
        "sensor.hidden": { state: "1", attributes: {} },
        "switch.diag": { state: "on", attributes: {} },
      },
      entities: { "light.k": { area_id: "k" }, "scene.k": { area_id: "k" }, "sensor.k": { area_id: "k" }, "sensor.hidden": { area_id: "k", hidden: true }, "switch.diag": { area_id: "k", entity_category: "config" } },
      areas: { k: { name: "Kitchen" }, x: { name: "Empty" } },
    } as never;
    expect(roomAreas(hass)).toEqual([{ id: "k", name: "Kitchen" }]);
    const room = roomEntities(hass, "k");
    expect(room.controls.map((e) => e.name)).toEqual(["Ceiling", "Cook"]);
    expect(room.more.map((e) => e.name)).toEqual(["Air"]);
    let form: NewPageForm = { ...newPageForm("Kitchen", []), start: "room", areaId: "k" };
    expect(roomPicked(form, room)).toEqual(["light.k", "scene.k"]);
    form = tickRoomEntity(form, room, "sensor.k", true);
    form = tickRoomEntity(form, room, "light.k", false);
    expect(roomPicked(form, room)).toEqual(["scene.k", "sensor.k"]);
    expect(newPageRefusal(tickRoomEntity(tickRoomEntity(form, room, "scene.k", false), room, "sensor.k", false), { hass, pages: [] })).toBe("Tick something in the room.");
  });

  it("starts on plain black for either kind of device, as the page the iPhone makes does", () => {
    const ctx = { hass: undefined, pages: [], mapFloorId: "ground" };
    for (const start of ["empty", "auto", "map"] as const) {
      for (const kind of ["watch", "iphone"] as const) {
        const made = newPageDocument({ ...newPageForm("Den", []), start }, ctx, "5a17e000-0000-4000-8000-00000000000f", kind);
        expect((made?.pages as Record<string, unknown>[])[0], `${start} ${kind}`).toMatchObject({ backgroundColor: "#000000", backgroundBrightness: 0.6 });
      }
    }
  });
});

describe("New page's rows", () => {
  const states = {
    "light.living_room": { entity_id: "light.living_room", state: "on", attributes: { friendly_name: "Living room" } },
    "media_player.living_room": { entity_id: "media_player.living_room", state: "playing", attributes: { friendly_name: "Living room" } },
  };
  const hass = {
    states, areas: { lr: { area_id: "lr", name: "Living Room" } }, devices: {},
    entities: Object.fromEntries(Object.keys(states).map((id) => [id, { entity_id: id, area_id: "lr" }])),
  } as unknown as HassLike;
  const drawn: string[] = [];
  const icons = { render: (symbol: string) => { drawn.push(symbol); return undefined; } } as unknown as IconProvider;
  const nothing = () => undefined;
  const handlers = {
    onName: nothing, onFor: nothing, onDevice: nothing, onStart: nothing, onArea: nothing, onEntity: nothing, onSpeaker: nothing,
    onReady: nothing, onReadyPick: nothing, onFromPage: nothing, onShared: nothing, onSharedPick: nothing, onMake: nothing, onClose: nothing,
  };
  const sheet = (form: Partial<NewPageForm>) =>
    flat(renderNewPageSheet({ ...newPageForm("Den", [PHONE]), ...form }, { hass, pages: [], devices: DEVICES, icons } as unknown as NewPageSheetInput, handlers));

  it("says each thing's kind beside its symbol, so two of one name can be told apart", () => {
    const room = sheet({ start: "room", areaId: "lr" });
    expect(room.match(/np-check-n">Living room</g)).toHaveLength(2);
    expect(room).toContain('np-check-k">Light<');
    expect(room).toContain('np-check-k">Media player<');
    expect(new Set(drawn).size).toBeGreaterThan(1);
    const music = sheet({ start: "music", speakers: [{ entity_id: "media_player.living_room", name: "Living room", on: true }] });
    expect(music).toContain('np-check-k">Media player<');
  });
});

describe("Make a copy", () => {
  const holders = DEVICES.filter((d) => d.ownerId !== CHEN);

  it("starts with the page's name and (copy), and keeps a typed name as devices are ticked", () => {
    expect(copyNameFor("Lights")).toBe("Lights (copy)");
    let form = newCopyForm(PAGE1, "Lights", holders);
    expect(form.owners).toEqual([]);
    form = tickCopyForm(form, holders, PHONE, true);
    expect(form.copyName).toBe("Lights (copy)");
    form = tickCopyForm({ ...form, copyName: "Phone lights" }, holders, JESSE, true);
    expect(form.copyName).toBe("Phone lights");
    expect(form.owners).toEqual([JESSE, PHONE]);
  });

  it("refuses no device, every device, and an empty name", () => {
    const form = newCopyForm(PAGE1, "Lights", holders);
    expect(copyRefusal(form, holders)).toBe("Tick the devices that get the copy.");
    expect(copyRefusal({ ...form, owners: [JESSE, PHONE] }, holders)).toBe("Leave Lights on at least one device. To change it everywhere, just edit it.");
    expect(copyRefusal({ ...form, owners: [PHONE], copyName: " " }, holders)).toBe("Give the copy a name.");
    expect(copyRefusal({ ...form, owners: [PHONE] }, holders)).toBeUndefined();
  });

  it("names the device before each line the reply gives", () => {
    expect(copyLines([{ owner_id: PHONE, what: "menu slot Up in Anywhere menu" }, { owner_id: "gone", what: "complication Kitchen" }], DEVICES))
      .toEqual(["iPhone 15 Pro: menu slot Up in Anywhere menu", "complication Kitchen"]);
  });

  it("opens from a right click on a ticked page chip, and says so in its tooltip", () => {
    const library = libraryOf(summary());
    const drawn = flat(renderTicks({ library, kind: "pages", itemId: PAGE1, devices: DEVICES, colorOf: () => undefined, onCopy: () => undefined }, () => undefined));
    // The page is on Jesse's watch and the iPhone: their chips say it, Chen's does not.
    expect(drawn.split(CHIP_COPY_HINT).length - 1).toBe(4); // two inline chips and the fold's two
    expect(drawn).toMatch(/Not on Chen Watch\. Tick to put the page there\.(?! Right-click)/);
    const without = flat(renderTicks({ library, kind: "pages", itemId: PAGE1, devices: DEVICES, colorOf: () => undefined }, () => undefined));
    expect(without).not.toContain(CHIP_COPY_HINT);
  });
});
