// A page copied to an iPad and from one: made to fill its screen, put in 12
// columns, or beside other pages (`_filled`, `_in_phone_columns` and
// `join_pages` in `library.py`, whose tests hold the same cases), the choice in
// the dialog, and New page's ready-made pages for an iPad.

import { afterEach, describe, expect, it } from "vitest";

import type { OwnerSummary } from "../src/ha-api.js";
import { lineupGroups } from "../src/home-lineup.js";
import { type LibraryItem, libraryOf } from "../src/library/model.js";
import { libraryStore } from "../src/library/store.js";
import { noteIpadPages } from "../src/page-kind.js";
import { ownerGroups } from "../src/panel.js";
import { deviceNoun } from "../src/version.js";
import { CopyToKindDialogs } from "../src/watch-pages/copy-to-kind-dialog.js";
import { copyPageRefusal, joinedName, leftOutFrom, leftOutLines, nameJoined, newCopyPageForm, pageForOtherKind, runCopyPage, setCopyBeside } from "../src/watch-pages/copy-to-kind.js";
import type { LinkDevice } from "../src/watch-pages/devices.js";
import { type WatchPage, type WatchPageTile, tileEntityId, tileGeometry, watchPageTiles } from "../src/watch-pages/model.js";
import { joinChoices, joinedPadPage } from "../src/watch-pages/pad-join.js";
import { fetchReadyChoices } from "../src/watch-pages/ready-page.js";
import { isOnlyPad } from "../src/watch-pages/ready-pages.js";
import { smartSyntheticPage } from "../src/watch-pages/smart-model.js";
import { DEVICES, PAGE1, SMART } from "./library-fixture.js";
import { PAGE1_PHONE, fakeHome, flat, kindSummary, settle } from "./library-tab-fake.js";

const tile = (id: string, entityId: string, col: number, row: number, colSpan = 4, rowSpan = 2, more: object = {}) =>
  ({ id, entityId, gridCol: col, gridRow: row, colSpan, rowSpan, ...more }) as unknown as WatchPageTile;
const page = (id: string, items: WatchPageTile[], more: object = {}) => ({ id, name: id, items, ...more }) as unknown as WatchPage;
const places = (p: WatchPage) => watchPageTiles(p).map((t) => {
  const g = tileGeometry(t);
  return [tileEntityId(t), g.col, g.row, g.colSpan, g.rowSpan];
});
const PAD: LinkDevice = { ownerId: "pad", name: "Alex's iPad", kind: "iphone", form: "ipad" };

describe("a page for an iPad", () => {
  it("fills the screen, its tiles beside each other", () => {
    const made = pageForOtherKind(page("Home", [
      tile("1", "light.a", 0, 0, 12, 5), tile("2", "light.b", 0, 5, 12, 5), tile("3", "light.c", 0, 10, 12, 5),
    ]), "ipad").page;
    expect(made).toMatchObject({ columns: 36, fitToScreen: true, tileGap: "large" });
    const ends = watchPageTiles(made).map(tileGeometry).map((g) => [g.col + g.colSpan, g.row + g.rowSpan]);
    expect(Math.max(...ends.map(([right]) => right!))).toBe(36);
    expect(Math.max(...ends.map(([, bottom]) => bottom!))).toBeLessThanOrEqual(21);
  });

  it("is a map page's one map over the whole page, and a smart page that fills its columns", () => {
    const map = pageForOtherKind(page("Map", [tile("1", "home_map.g", 0, 0, 12, 20)], { mapPage: true }), "ipad").page;
    expect(places(map)).toEqual([["home_map.g", 0, 0, 36, 21]]);
    const auto = { id: "Auto", name: "Auto", dynamicConfig: { rules: [{ domain: "light", header: "none" }], tileColSpan: 4, tileRowSpan: 3 } } as unknown as WatchPage;
    const made = pageForOtherKind(auto, "ipad").page;
    expect(made.columns).toBe(36);
    const lights = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`light.l${i}`, { entity_id: `light.l${i}`, state: "on", attributes: {} }]));
    const rows = (p: WatchPage) => new Set(watchPageTiles(smartSyntheticPage(p, lights as never)).map((t) => tileGeometry(t).row)).size;
    expect([rows(auto), rows(made)]).toEqual([4, 2]);
  });

  it("puts an iPad page's columns under each other for an iPhone, and says no columns", () => {
    const made = pageForOtherKind(page("Pad", [
      tile("1", "light.a", 0, 0, 12, 10), tile("2", "light.b", 12, 0, 12, 10), tile("3", "light.c", 24, 0, 12, 10),
    ], { columns: 36, fitToScreen: true }), "iphone").page;
    expect(made).not.toHaveProperty("columns");
    // Under each other they are longer than a screen, so the page scrolls.
    expect(made).not.toHaveProperty("fitToScreen");
    expect(places(made)).toEqual([["light.a", 0, 0, 12, 10], ["light.b", 0, 10, 12, 10], ["light.c", 0, 20, 12, 10]]);
  });
});

describe("pages beside each other", () => {
  const one = page("One", [tile("T1", "light.a", 0, 0, 6, 4), tile("T2", "light.b", 6, 0, 6, 4)], { backgroundColor: "#111111", mapPage: false });
  const two = page("Two", [tile("T1", "light.c", 0, 0, 12, 4)], { styles: { kinds: { light: { color: "#222222" } } } });
  const three = page("Three", [tile("T1", "light.d", 0, 0, 7, 4)]);

  it("are columns, each under its name", () => {
    const { page: made, leftOut } = joinedPadPage([one, two]);
    expect(leftOut).toEqual([]);
    expect(made).toMatchObject({ name: "One", columns: 36, fitToScreen: true, tileGap: "large", backgroundColor: "#111111" });
    expect(made).not.toHaveProperty("mapPage");
    expect(watchPageTiles(made).slice(0, 2).map((t) => [t.customLabel, t.live])).toEqual([
      ["One", { face: "head", set: { count: false } }], ["Two", { face: "head", set: { count: false } }],
    ]);
    expect(places(made).map((p) => p.slice(1))).toEqual([[0, 0, 18, 1], [18, 0, 18, 1], [0, 1, 9, 4], [9, 1, 9, 4], [18, 1, 18, 4]]);
    // What the second page's looks gave its tile is the tile's own there.
    expect(watchPageTiles(made)[4]!.color).toBe("#222222");
    expect(new Set(watchPageTiles(made).map((t) => t.id)).size).toBe(5);
    const all = joinedPadPage([one, two, three]).page;
    expect(places(all).slice(0, 3).map((p) => p.slice(1))).toEqual([[0, 0, 12, 1], [12, 0, 12, 1], [24, 0, 12, 1]]);
    expect(places(all).at(-1)).toEqual(["light.d", 24, 1, 7, 4]);
  });

  it("lack what opens one of them, and a second tile about the whole house", () => {
    const room = tile("T4", "live.r", 0, 9, 12, 6, { customLabel: "Kitchen", tileControl: "live", live: { face: "room", set: { area: "kitchen", opens: "page", page: "B" } } });
    const { page: made, leftOut } = joinedPadPage([
      page("A", [tile("T1", "house.lock_up", 0, 0, 12, 4), tile("T2", "page.B", 0, 4, 4, 2, { customLabel: "Garden" }), tile("T3", "page.SOLO", 6, 4), room]),
      page("B", [tile("T1", "house.lock_up", 0, 0, 12, 4, { customLabel: "Lock Up" }), tile("T2", "home_map.G", 0, 4), tile("T3", "light.a", 0, 8, 12, 4)]),
      page("C", [tile("T1", "home_map.g", 0, 0, 4, 2, { customLabel: "Map" }), tile("T2", "home_map.h", 6, 0)]),
    ]);
    expect(leftOut).toEqual([{ name: "Garden", why: "joined" }, { name: "Lock Up", why: "twice" }, { name: "Map", why: "twice" }]);
    const ids = watchPageTiles(made).map(tileEntityId);
    expect(ids).toContain("page.SOLO");
    expect(ids).toContain("home_map.h");
    expect(watchPageTiles(made).find((t) => t.customLabel === "Kitchen")!.live).toEqual({ face: "room", set: { area: "kitchen" } });
    // Home Assistant says the same in words of its own.
    expect(leftOutLines(leftOutFrom([
      { name: "Garden", reason: "The page it opens is on this one" }, { name: "Lock Up", reason: "It is on this page already" },
      { name: "Map", reason: "It is on this page already" }, { name: "Cellar", reason: "The iPad does not have the page it opens" },
    ]), "ipad", [PAD])).toEqual([
      "Left out: Cellar. The iPad does not have the page it opens.",
      "Left out: Garden. The page it opens is on the new one.",
      "Left out: Lock Up and Map. The new page has them once.",
    ]);
  });
});

describe("the dialog", () => {
  function stand() {
    const home = fakeHome(true, kindSummary());
    const store = libraryStore(home.hass);
    const library = libraryOf(home.lib);
    const host = { renderRoot: undefined, requestUpdate: () => undefined, addController: () => undefined, removeController: () => undefined, updateComplete: Promise.resolve(true) };
    const dialogs = new CopyToKindDialogs(host, () => ({ store, library, devices: [...DEVICES, PAD], admin: true, onOpen: () => undefined }));
    return { home, store, library, dialogs, entry: (id: string): LibraryItem => library.pages.find((p) => p.id === id)! };
  }
  afterEach(() => {
    noteIpadPages(undefined);
    settle();
  });

  it("offers an iPad the whole screen or other pages beside it, never one that makes its own tiles", () => {
    const s = stand();
    const beside = joinChoices(s.library, PAGE1, [...DEVICES, PAD]);
    expect(beside.length).toBeGreaterThan(0);
    expect(beside.every((p) => p.deviceKind === s.entry(PAGE1).deviceKind && p.id !== PAGE1 && p.id !== SMART)).toBe(true);
    expect(joinChoices(s.library, SMART, DEVICES)).toEqual([]);
    s.dialogs.openPage(s.entry(PAGE1), "ipad");
    const text = flat(s.dialogs.render());
    expect(text).toContain("to an iPad");
    expect(text).toContain("Fill the screen");
    expect(text).toContain("arranged for the bigger screen");
    s.dialogs.close();
    s.dialogs.openPage(s.entry(PAGE1), "watch");
    expect(flat(s.dialogs.render())).not.toContain("Fill the screen");
    s.dialogs.close();
    s.dialogs.openPage(Object.assign(s.entry(PAGE1), { deviceKind: "ipad" }), "iphone");
    expect(flat(s.dialogs.render())).toContain("arranged for the smaller screen");
  });

  it("asks Home Assistant for the pages picked", async () => {
    const s = stand();
    const form = newCopyPageForm(s.entry(PAGE1), "ipad", [PAD]);
    expect(copyPageRefusal(setCopyBeside(form, []), [PAD], true)).toBe("Pick a page to put beside it.");
    const other = joinChoices(s.library, PAGE1, DEVICES)[0]!;
    const done = await runCopyPage(s.store, setCopyBeside(form, [other.id]), [...DEVICES, PAD], true);
    const sent = s.home.sent.filter((m) => m.type === "wrist_assistant/library/copy_to_kind");
    expect(sent[0]).toMatchObject({ item_id: PAGE1, device_kind: "ipad", with_item_ids: [other.id], owner_ids: ["pad"] });
    expect(done.done?.said ?? "").toContain("and the other page are side by side on a new iPad page, on Alex's iPad.");
    expect(sent[0]).not.toHaveProperty("name");
    expect(setCopyBeside(setCopyBeside(form, [other.id]), undefined)).not.toHaveProperty("beside");
  });

  it("asks for a joined page's name, filled in with the pages' own", async () => {
    const s = stand();
    const other = joinChoices(s.library, PAGE1, [...DEVICES, PAD])[0]!;
    const named = `${s.entry(PAGE1).name} and ${other.name}`;
    s.dialogs.openPage(s.entry(PAGE1), "ipad");
    expect(flat(s.dialogs.render())).not.toContain("<span>Name</span>");
    (s.dialogs as unknown as { setBeside(form: unknown, beside: string[]): void; form: unknown }).setBeside((s.dialogs as unknown as { form: unknown }).form, [other.id]);
    const text = flat(s.dialogs.render());
    expect(text).toContain("<span>Name</span>");
    expect(text).toContain(named);

    const form = setCopyBeside(newCopyPageForm(s.entry(PAGE1), "ipad", [PAD]), [other.id]);
    const names = async (one: typeof form) => {
      const done = await runCopyPage(s.store, one, [...DEVICES, PAD], true, named);
      return [s.home.sent.filter((m) => m.type === "wrist_assistant/library/copy_to_kind").at(-1)!.name, done.done?.said];
    };
    expect(await names(form)).toEqual([named, `${named} is a new iPad page, with the two pages side by side, on Alex's iPad.`]);
    expect((await names(nameJoined(form, " Downstairs ")))[0]).toBe("Downstairs");
    expect(copyPageRefusal(nameJoined(form, "  "), [PAD], true)).toBe("Give the page a name.");
    // A page by itself keeps its name.
    expect(copyPageRefusal(nameJoined(setCopyBeside(form, undefined), ""), [PAD], true)).toBeUndefined();
    expect((await names(setCopyBeside(form, undefined)))[0]).toBeUndefined();
  });

  it("names two and three joined pages, and never more than a name may be long", () => {
    expect(joinedName(["Kitchen", " Hall ", ""])).toBe("Kitchen and Hall");
    expect(joinedName(["Kitchen", "Hall", "Bedroom"])).toBe("Kitchen, Hall and Bedroom");
    expect(joinedName(["x".repeat(70), "y".repeat(70)])).toHaveLength(80);
  });
});

describe("a device's page", () => {
  it("says of each page on an iPad which kind it is, and calls it an iPad", () => {
    const home = kindSummary();
    home.pages[PAGE1_PHONE] = { ...home.pages[PAGE1_PHONE]!, owners: ["pad"], device_kind: "ipad" };
    home.pages[SMART] = { ...home.pages[SMART]!, owners: ["pad"], device_kind: "iphone" };
    home.picks.pad = { pages: [{ id: PAGE1_PHONE }, { id: SMART }] } as never;
    const draw = (pad: boolean) => lineupGroups(libraryOf(home), "pad", "iphone", { hass: undefined, onEdit: () => undefined, onChange: () => undefined, pad });
    expect(draw(true)[0]!.lines.map((line) => line.detail?.split(" · ").at(-1))).toEqual(["iPad", "iPhone"]);
    expect(draw(false)[0]!.lines.every((line) => !/iPad|iPhone/.test(line.detail ?? ""))).toBe(true);
    expect(deviceNoun({ device_kind: "iphone", form: "ipad" })).toBe("iPad");
    const owner = (id: string, form?: string) => ({ owner_watch_id: id, device_kind: "iphone", ...(form === undefined ? {} : { form }) }) as unknown as OwnerSummary;
    expect(ownerGroups([owner("a", "ipad"), owner("b")]).map((g) => [g.label, g.owners.length])).toEqual([["iPhone", 1], ["iPad", 1]]);
  });
});

describe("the ready-made pages", () => {
  it("are asked for an iPad only when the new page is for nothing else", async () => {
    const sent: Record<string, unknown>[] = [];
    const hass = { connection: { sendMessagePromise: async (m: Record<string, unknown>) => { sent.push(m); return { rooms: [], speakers: [] }; } } };
    await fetchReadyChoices(hass as never);
    await fetchReadyChoices(hass as never, true);
    expect(sent).toEqual([{ type: "wrist_assistant/ready_page/choices" }, { type: "wrist_assistant/ready_page/choices", device_kind: "ipad" }]);
    expect([isOnlyPad(["ipad"]), isOnlyPad(["iphone", "ipad"]), isOnlyPad([])]).toEqual([true, false, false]);
  });
});
