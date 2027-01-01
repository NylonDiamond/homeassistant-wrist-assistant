// New page on a device's own page (`devices/new-page.ts`), against a stand-in
// Home Assistant: the page is made in the library and goes on the device, in
// the place picked; someone who is not an administrator adds an empty one to
// the device's own record.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { laterToast, resetLaterForTest, undoLater } from "../src/delete-later.js";
import { NewPageFlow, type NewPageHost } from "../src/devices/new-page.js";
import type { OwnerSummary } from "../src/ha-api.js";
import type { HomeMapDocument } from "../src/home-map/model.js";
import { itemsFor, libraryItem } from "../src/library/model.js";
import { LibraryStore } from "../src/library/store.js";
import { noteIpadPages } from "../src/page-kind.js";
import { linkDevicesOf } from "../src/watch-pages/devices.js";
import { forgetWatchPagesDraft, takeWatchPagesRecord } from "../src/watch-pages/kept.js";
import type { JsonObject } from "../src/watch-pages/model.js";
import type { NewPageForm } from "../src/watch-pages/new-page-sheet.js";
import { CAMERA, CHEN, JESSE, LIGHTS, PHONE } from "./library-fixture.js";
import { OWNERS, fakeHome, flat, kindSummary } from "./library-tab-fake.js";

const MAP = JSON.parse(readFileSync(join(__dirname, "..", "..", "tests", "fixtures", "home_map", "basic.json"), "utf8")) as HomeMapDocument;
const PAD = { ...OWNERS.find((o) => o.device_kind === "iphone")!, owner_watch_id: "pad", device_name: "Jesse's iPad", form: "ipad" as const };

async function stand(admin = true, owners: readonly OwnerSummary[] = OWNERS, lib = kindSummary()) {
  const home = fakeHome(admin, lib);
  const links = linkDevicesOf(owners, true);
  const store = new LibraryStore(home.hass);
  await store.refresh();
  const made: [string, string][] = [];
  const undone: string[] = [];
  const world = { map: undefined as HomeMapDocument | undefined };
  const host: NewPageHost = {
    hass: home.hass, store, owners, links, icons: undefined, iconsTick: 0,
    get homeMap() { return world.map; },
    colorOf: () => undefined,
    redraw: () => undefined,
    onMade: (o, id) => made.push([o, id]),
    onUndone: (o) => undone.push(o),
  };
  const flow = new NewPageFlow(host);
  const sentOf = (type: string) => home.sent.filter((m) => m.type === `wrist_assistant/${type}`);
  const created = () => sentOf("library/item/create").map((m) => (m.document as { pages: JsonObject[] }).pages[0]!);
  const set = (more: Partial<NewPageForm>) => { flow.form = { ...flow.form!, ...more }; };
  const text = () => flat(flow.renderForm());
  const on = (owner: string) => itemsFor(store.library!, owner, "pages").map((p) => libraryItem(store.library!, "pages", p.id)?.name);
  return { home, flow, store, made, undone, world, sentOf, created, set, text, on };
}

/** A kitchen with things in it, and an attic with none. */
function kitchen(home: ReturnType<typeof fakeHome>): void {
  Object.assign(home.hass, {
    areas: { kitchen: { name: "Kitchen" }, empty: { name: "Attic" } },
    devices: { d1: { area_id: "kitchen" } },
    entities: { "light.kitchen": { area_id: "kitchen" }, "switch.kettle": { device_id: "d1" }, "sensor.kitchen_temp": { area_id: "kitchen" } },
    states: {
      "light.kitchen": { state: "on", attributes: { friendly_name: "Kitchen light" } },
      "switch.kettle": { state: "off", attributes: { friendly_name: "Kettle" } },
      "sensor.kitchen_temp": { state: "21", attributes: { friendly_name: "Kitchen temperature" } },
    },
  });
}

afterEach(() => {
  resetLaterForTest();
  noteIpadPages(undefined);
});

describe("New page on a device", () => {
  it("names it, makes it in the library for the device's own kind, and puts it there", async () => {
    const t = await stand();
    t.flow.start(CHEN, 2);
    expect(t.flow.form).toMatchObject({ name: "New Page 2", owners: [CHEN], start: "empty" });
    t.set({ name: " Garage " });
    await t.flow.make();
    const [page] = t.created();
    expect(page).toMatchObject({ name: "Garage", items: [] });
    expect(page!.id).toMatch(/^[0-9A-F-]{36}$/);
    expect(t.sentOf("library/item/create")[0]).toMatchObject({ kind: "pages", device_kind: "watch" });
    expect(t.sentOf("library/pick").map((m) => [m.owner_id, m.item_id, m.on])).toEqual([[CHEN, page!.id, true]]);
    expect(t.made).toEqual([[CHEN, page!.id]]);
    expect(t.flow.open).toBe(false);
    expect(t.on(CHEN).at(-1)).toBe("Garage");
    expect(laterToast()).toMatchObject({ text: "Added Garage as page 3.", undo: true });
  });

  it("goes in where the steps put it", async () => {
    const t = await stand();
    const before = t.on(CHEN);
    t.flow.start(CHEN, 2);
    t.flow.move(-1, 2);
    t.flow.move(-1, 2);
    // The front is the front.
    t.flow.move(-1, 2);
    expect(t.flow.at).toBe(0);
    t.set({ name: "First" });
    await t.flow.make();
    expect(t.on(CHEN)).toEqual(["First", ...before]);
    expect(laterToast()?.text).toBe("Added First as page 1.");
  });

  it("goes before a page the device knows by another id than the library", async () => {
    // New Page 1 was for both: the iPhone's half has the watch's page id.
    const t = await stand();
    expect(t.on(PHONE)).toEqual(["New Page 1"]);
    t.flow.start(PHONE, 0);
    t.set({ name: "First" });
    await t.flow.make();
    expect(t.on(PHONE)).toEqual(["First", "New Page 1"]);
  });

  it("is taken off and deleted again by Undo", async () => {
    const t = await stand();
    const before = t.on(CHEN);
    t.flow.start(CHEN, 2);
    await t.flow.make();
    expect(undoLater()).toBe(true);
    await vi.waitFor(() => expect(t.undone).toEqual([CHEN]));
    expect(t.sentOf("library/delete")).toMatchObject([{ kind: "pages", item_id: t.created()[0]!.id }]);
    expect(t.on(CHEN)).toEqual(before);
  });

  it("gives an empty name the next one, as the field says", async () => {
    const t = await stand();
    t.flow.start(CHEN, 2);
    t.set({ name: "  " });
    await t.flow.make();
    expect(t.created()[0]!.name).toBe("New Page 2");
  });

  it("waits while the device's page editor holds unsaved edits", async () => {
    const t = await stand();
    const { draft } = takeWatchPagesRecord(CHEN, t.home.held.get(`${CHEN}/pages`)!.document, 9);
    draft.apply({ ...draft.document, pages: [] });
    try {
      t.flow.start(CHEN, 2);
      await t.flow.make();
      expect(t.sentOf("library/item/create")).toEqual([]);
      expect(t.text()).toContain("pages have unsaved edits. Save or discard them first.");
    } finally {
      forgetWatchPagesDraft(CHEN);
    }
  });

  it("keeps the form open with a refusal", async () => {
    const t = await stand();
    t.home.refuse.set("wrist_assistant/library/item/create", { code: "invalid", message: "Bad page." });
    t.flow.start(CHEN, 2);
    await t.flow.make();
    expect(t.flow.open).toBe(true);
    expect(t.text()).toContain("Not made. Bad page.");
    expect(t.made).toEqual([]);
  });
});

describe("for someone who is not an administrator", () => {
  it("adds an empty page to the device's own record, in its place", async () => {
    const t = await stand(false);
    t.flow.start(CHEN, 1);
    expect(t.flow.emptyText).toBe("An empty page. Add tiles in the editor.");
    t.set({ name: "Mine" });
    await t.flow.make();
    expect(t.sentOf("library/item/create")).toEqual([]);
    const saves = t.sentOf("watch_config/save");
    expect(saves[0]).toMatchObject({ owner_watch_id: CHEN, kind: "pages" });
    expect((saves[0]!.document as { pages: JsonObject[] }).pages.at(-1)!.name).toBe("Mine");
    const last = (saves.at(-1)!.document as { pages: JsonObject[] }).pages;
    expect(last.map((p) => p.id)).toEqual([CAMERA, t.made[0]![1], LIGHTS].map((id) => last.find((p) => String(p.id).toUpperCase() === id.toUpperCase())!.id));
  });
});

describe("how it starts", () => {
  it("asks for a room, ticks its controls and makes a tile of each", async () => {
    const t = await stand();
    kitchen(t.home);
    t.flow.start(CHEN, 2);
    t.set({ name: "Kitchen", start: "room" });
    expect(t.flow.refusal).toBeDefined();
    expect(t.flow.emptyText).toBe("Pick a room.");
    expect(t.text()).toContain("Kitchen");
    // Only rooms with something in them are offered.
    expect(t.text()).not.toContain("Attic");
    t.set({ areaId: "kitchen" });
    const form = t.text();
    expect(form.indexOf("Kitchen temperature")).toBeGreaterThan(form.indexOf("More in this room"));
    await t.flow.make();
    expect(t.sentOf("ready_page/build").find((m) => m.kind === "room")).toMatchObject({ area_id: "kitchen", name: "Kitchen", entity_ids: ["switch.kettle", "light.kitchen"], live: true });
    expect((t.created()[0]!.items as JsonObject[]).map((i) => i.entityId)).toEqual(["switch.kettle", "light.kitchen"]);
  });

  it("offers the home's ready-made pages, and says why one cannot be", async () => {
    const t = await stand();
    t.flow.start(CHEN, 2);
    await vi.waitFor(() => expect(t.sentOf("ready_page/build").map((m) => `${String(m.kind)} ${String(m.device_kind)}`)).toEqual(["tv watch", "energy watch"]));
    const form = t.text();
    expect(form).toContain("data-ready=tv");
    expect(form).toContain("No car yet");
    expect(form).not.toContain("data-ready=car");
    t.set({ start: "ready", ready: "tv", readyPicks: { tv: "media_player.bedroom" }, name: "TV" });
    expect(t.text()).toContain("Which TV");
    await t.flow.make();
    expect(t.sentOf("ready_page/build").at(-1)).toMatchObject({ kind: "tv", name: "TV", device_kind: "watch", live: true, entity_ids: ["media_player.bedroom"] });
    expect(t.sentOf("library/pick").map((m) => m.owner_id)).toEqual([CHEN]);
  });

  it("asks the home again once Home Assistant is back, and no more once closed", async () => {
    const t = await stand();
    let back: (() => void) | undefined;
    Object.assign(t.home.hass.connection, {
      addEventListener: (_type: string, fn: () => void) => { back = fn; },
      removeEventListener: (_type: string, fn: () => void) => { if (back === fn) back = undefined; },
    });
    const choices = "wrist_assistant/ready_page/choices";
    t.home.refuse.set(choices, { code: "unknown_command", message: "Not yet" });
    t.flow.start(CHEN, 2);
    await vi.waitFor(() => expect(t.sentOf("ready_page/choices")).toHaveLength(1));
    await new Promise((r) => setTimeout(r, 0));
    expect(t.text()).not.toContain("data-ready=tv");
    t.home.refuse.delete(choices);
    back!();
    await vi.waitFor(() => expect(t.text()).toContain("data-ready=tv"));
    t.flow.close();
    expect(back).toBeUndefined();
  });

  it("starts from another page, with new ids", async () => {
    const t = await stand();
    t.flow.start(CHEN, 2);
    t.set({ name: "More lights", start: "page" });
    expect(t.flow.refusal).toBeDefined();
    t.set({ fromPage: LIGHTS });
    await t.flow.make();
    const [page] = t.created();
    expect(page!.name).toBe("More lights");
    expect(page!.id).not.toBe(LIGHTS);
    const items = page!.items as JsonObject[];
    expect(items).toHaveLength(11);
    expect(items.every((i) => i.entityId === "light.hall" && i.id !== "t0")).toBe(true);
  });

  it("starts from the home's map, refused until the home has one", async () => {
    const t = await stand();
    t.flow.start(PHONE, 1);
    expect(t.text()).toMatch(/data-start=map \?disabled=true\s+title=No rooms on the map yet\./);
    t.world.map = MAP;
    expect(t.text()).not.toContain("No rooms on the map yet.");
    t.set({ name: "House", start: "map" });
    await t.flow.make();
    expect(t.created()[0]).toMatchObject({ name: "House", mapPage: true });
  });

  it("takes a pasted page, sized for the device, and refuses one the apps cannot read", async () => {
    const t = await stand();
    const tile = { id: "6F1C1E0A-0000-4000-8000-000000000002", entityId: "light.den", gridCol: 0, gridRow: 0, colSpan: 12, rowSpan: 4 };
    const paste = async (more: JsonObject) => {
      const page = { id: "6F1C1E0A-0000-4000-8000-000000000001", name: "Hall", items: [{ ...tile, ...more }] };
      t.flow.start(CHEN, 2);
      t.set({ name: "Hall", start: "shared", shared: JSON.stringify({ houselitPage: 1, device: "iphone", page, entities: {} }), sharedPicks: { "light.den": "light.den" } });
      await t.flow.make();
    };
    await paste({ colSpan: "wide" });
    expect(t.sentOf("library/item/create")).toEqual([]);
    expect(t.text()).toContain("Something in the page is not right");
    t.flow.close();
    await paste({});
    expect(t.sentOf("library/item/create")[0]!.device_kind).toBe("watch");
    const [item] = t.created()[0]!.items as JsonObject[];
    expect(item).toMatchObject({ entityId: "light.den" });
  });
});

describe("also on other devices", () => {
  it("makes one page for each kind of device, this one's first", async () => {
    const t = await stand();
    t.flow.start(CHEN, 2);
    t.set({ name: "Garage", owners: [CHEN, JESSE, PHONE], forKind: "both" });
    await t.flow.make();
    const [watch, phone] = t.created();
    expect(t.sentOf("library/item/create").map((m) => m.device_kind)).toEqual(["watch", "iphone"]);
    expect(t.sentOf("library/pick").map((m) => [m.owner_id, m.item_id])).toEqual([[CHEN, watch!.id], [JESSE, watch!.id], [PHONE, phone!.id]]);
    expect(t.made).toEqual([[CHEN, watch!.id]]);
    expect(laterToast()?.text).toBe("Added Garage as page 3. The iPhone got one too.");
  });

  it("keeps the page already made when another kind's is refused, and says so", async () => {
    noteIpadPages(["ipad_pages"]);
    const t = await stand(true, [...OWNERS, PAD]);
    const real = t.store.createItem.bind(t.store);
    t.store.createItem = ((...a: Parameters<typeof real>) => (a[2] === "ipad" ? Promise.resolve({ ok: false, text: "Home Assistant is busy." }) : real(...a))) as typeof real;
    t.flow.start(PHONE, 1);
    t.set({ name: "Garage", owners: [PHONE, "pad"], forKind: "both" });
    await t.flow.make();
    expect(t.made).toHaveLength(1);
    expect(laterToast()?.text).toContain("page is not made: Home Assistant is busy.");
  });

  it("makes a map page for what draws a map: an iPad's alone, and never a watch's", async () => {
    noteIpadPages(["ipad_pages"]);
    const t = await stand(true, [...OWNERS, PAD]);
    t.world.map = MAP;
    t.flow.start("pad", 0);
    t.set({ name: "House", start: "map" });
    await t.flow.make();
    expect(t.sentOf("library/item/create").map((m) => m.device_kind)).toEqual(["ipad"]);
    t.flow.start(PHONE, 1);
    t.set({ name: "House", owners: [PHONE, CHEN] });
    expect(t.text()).toContain(`data-owner=${CHEN}`);
    t.set({ start: "map" });
    expect(t.text()).not.toContain(`data-owner=${CHEN}`);
    await t.flow.make();
    expect(t.sentOf("library/item/create").map((m) => m.device_kind)).toEqual(["ipad", "iphone"]);
  });

  it("says so when the page is made and does not get on the device", async () => {
    const t = await stand();
    t.home.refuse.set("wrist_assistant/library/pick", { code: "invalid", message: "Try later." });
    t.flow.start(CHEN, 2);
    t.set({ name: "Garage" });
    await t.flow.make();
    expect(laterToast()?.text).toMatch(/^Made Garage\. It is in the library, not on .+\. Try later\.$/);
  });

  it("is left behind while it saves: another device's form stays as it is", async () => {
    const t = await stand();
    t.flow.start(CHEN, 2);
    t.set({ name: "Garage" });
    const making = t.flow.make();
    t.flow.close();
    expect(t.flow.open).toBe(true);
    t.flow.close(true);
    expect(t.flow.open).toBe(false);
    t.flow.start(PHONE, 1);
    t.set({ name: "Office" });
    await making;
    expect(t.on(CHEN)).toContain("Garage");
    expect(t.flow.form).toMatchObject({ name: "Office", owners: [PHONE], busy: false });
  });
});
