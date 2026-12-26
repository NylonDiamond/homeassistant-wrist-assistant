// The Pages tab in a home where every page is for the watch or the iPhone:
// the switch over the list, what a card has, New page for one or both, a
// pasted page of the other kind, and the copy to the other kind.
import { afterEach, describe, expect, it } from "vitest";

import { laterToast, resetLaterForTest, runLaterAction } from "../src/delete-later.js";
import { resetDeviceTabsForTest } from "../src/library/device-tabs.js";
import "../src/watch-pages/all-pages.js";
import { resetPagesListForTest } from "../src/watch-pages/all-pages.js";
import { noteIpadPages } from "../src/page-kind.js";
import type { JsonObject } from "../src/watch-pages/model.js";
import { type NewPageForm, resetNewPageDevicesForTest } from "../src/watch-pages/new-page-sheet.js";
import { pageShareText } from "../src/watch-pages/page-share.js";
import { CHEN, JESSE, LIGHTS, PAGE1, PHONE } from "./library-fixture.js";
import { OWNERS, PAGE1_PHONE, fakeHome, flat, kindSummary, standUp } from "./library-tab-fake.js";

function tab(admin = true, owners = OWNERS, lib = kindSummary()) {
  const home = fakeHome(admin, lib);
  const opened: string[] = [];
  const focused: (string | undefined)[] = [];
  const t = standUp("wa-all-pages", home, {
    kind: "pages",
    owners,
    onOpen: () => undefined,
    onOpenLibrary: (_k: string, id: string) => opened.push(id),
  });
  t.el.onFocus = (o: string | undefined) => { focused.push(o); t.el.focusOwner = o; };
  const sentOf = (type: string) => home.sent.filter((m) => m.type === `wrist_assistant/${type}`);
  const form = () => t.el.pageForm as NewPageForm;
  const set = (more: Partial<NewPageForm>) => { t.el.pageForm = { ...form(), ...more }; };
  return { ...t, home, opened, focused, sentOf, form, set };
}

const cardKeys = (text: string) => [...text.matchAll(/data-card=([0-9A-Fa-f-]+)/g)].map((m) => m[1]!.toUpperCase());
const switchOf = (text: string) => {
  const from = text.slice(text.indexOf(`class="ap-kinds"`));
  return from.slice(0, from.indexOf("</div>"));
};
const pageSent = (msg: JsonObject) => (msg.document as { pages: JsonObject[] }).pages[0]!;

afterEach(() => {
  resetDeviceTabsForTest();
  resetPagesListForTest();
  resetNewPageDevicesForTest();
  resetLaterForTest();
  noteIpadPages(undefined);
});

describe("the pages list, one kind at a time", () => {
  it("has a switch with each kind's count, and lists only that kind's pages and devices", async () => {
    const t = tab();
    await t.ready();
    t.call("setView", "cards");
    // The iPhone first: its one page, its one device.
    let text = t.whole();
    expect(switchOf(text)).toMatch(/data-page-kind=iphone aria-pressed=true[^]*<span>iPhone<\/span><small>1<\/small>/);
    expect(switchOf(text)).toMatch(/data-page-kind=watch aria-pressed=false[^]*<span>Watch<\/span><small>5<\/small>/);
    expect(cardKeys(text)).toEqual([PAGE1_PHONE]);
    expect(text).toContain("All iPhones");
    expect(text).not.toContain("Chen Watch");

    t.call("pickKind", "watch");
    text = t.whole();
    expect(switchOf(text)).toMatch(/data-page-kind=watch aria-pressed=true/);
    expect(cardKeys(text)).toHaveLength(5);
    expect(cardKeys(text)).not.toContain(PAGE1_PHONE);
    expect(text).toContain("All watches");
    expect(text).toContain("Chen Watch");
    expect(text).not.toContain("iPhone 15 Pro");
  });

  it("gives the board only the devices the kind can go on", async () => {
    const t = tab();
    await t.ready();
    t.call("setView", "board");
    let text = t.whole();
    expect(text).toContain("iPhone 15 Pro");
    expect(text).not.toContain("Jesse Apple Watch");
    t.call("pickKind", "watch");
    text = t.whole();
    expect(text).toContain("Jesse Apple Watch");
    expect(text).not.toContain("iPhone 15 Pro");
  });

  it("marks a card with its kind only where the list has more than one", async () => {
    noteIpadPages(["ipad_pages"]);
    const pad = { ...OWNERS.find((o) => o.device_kind === "iphone")!, owner_watch_id: "pad", device_name: "Jesse's iPad", form: "ipad" as const };
    const lib = kindSummary();
    lib.pages[PAGE1_PHONE]!.owners.push("pad");
    lib.picks.pad = { pages: [{ id: PAGE1_PHONE }] } as never;
    const marks = async (owners: typeof OWNERS, focus?: string) => {
      const t = tab(true, owners, lib);
      await t.ready();
      t.call("setView", "cards");
      t.el.focusOwner = focus;
      return [...t.whole().matchAll(/data-card-kind=(\w+)/g)].map((m) => m[1]);
    };
    expect(await marks(OWNERS), "no iPad: as it always was").not.toEqual([]);
    expect(await marks([...OWNERS, pad])).toEqual([]);
    expect(await marks([...OWNERS, pad], PHONE)).toEqual([]);
    expect(await marks([...OWNERS, pad], "pad")).toContain("iphone");
  });

  it("follows a focused device's kind, and leaves that device when the other kind is picked", async () => {
    const t = tab();
    await t.ready();
    t.el.focusOwner = CHEN;
    expect(switchOf(t.whole())).toMatch(/data-page-kind=watch aria-pressed=true/);
    t.call("pickKind", "iphone");
    expect(t.focused).toEqual([undefined]);
    expect(switchOf(t.whole())).toMatch(/data-page-kind=iphone aria-pressed=true/);
  });

  it("has no switch in a home whose pages have no kind yet, or with one kind of device and page", async () => {
    const old = standUp("wa-all-pages", fakeHome(), { kind: "pages" });
    await old.ready();
    expect(old.whole()).not.toContain("ap-kinds");

    const watches = kindSummary();
    delete watches.pages[PAGE1_PHONE];
    const t = tab(true, OWNERS.filter((o) => o.device_kind !== "iphone"), watches);
    await t.ready();
    expect(t.whole()).not.toContain("ap-kinds");
    t.call("setView", "cards");
    expect(cardKeys(t.whole())).toHaveLength(5);
  });

  it("says once that the pages for both became two, until it is closed", async () => {
    const t = tab();
    await t.ready();
    expect(t.whole()).toContain("iPhone and watch pages are now separate. Nothing changed on your devices.");
    const note = t.call<{ values: unknown[] }>("renderSplitNote", (t.el.lib as { library: unknown }).library);
    (note.values.find((v) => typeof v === "function") as () => void)();
    expect(t.whole()).not.toContain("are now separate");

    resetPagesListForTest();
    const none = kindSummary();
    delete none.pages[PAGE1_PHONE];
    const plain = tab(true, OWNERS, none);
    await plain.ready();
    expect(plain.whole()).not.toContain("are now separate");
  });

  it("says in words where a page is shown, with Edit and a menu beside it", async () => {
    const lib = kindSummary();
    lib.pages[LIGHTS]!.owners = [CHEN, JESSE];
    const t = tab(true, OWNERS, lib);
    await t.ready();
    t.call("setView", "cards");
    t.call("pickKind", "watch");
    const card = (id: string) => {
      const text = t.whole();
      const from = text.slice(text.indexOf(`data-card=${id}`));
      const end = from.indexOf(`role="listitem"`);
      return end < 0 ? from : from.slice(0, end);
    };
    expect(card(LIGHTS)).toContain(">On 2 watches<");
    expect(card(PAGE1)).toContain(">Jesse Apple Watch<");
    expect(card(LIGHTS)).toContain(`class="ap-edit"`);
    expect(card(LIGHTS)).not.toContain("ap-more-pop");
    t.el.cardMenu = LIGHTS.toUpperCase();
    for (const item of ["Make a copy…", "Copy to my iPhone…", "Share page…", "Pick several"]) expect(card(LIGHTS)).toContain(item);
    expect(card(PAGE1)).not.toContain("ap-more-pop");
  });
});

describe("New page for the iPhone, the watch or both", () => {
  it("is for the kind on screen", async () => {
    const t = tab();
    await t.ready();
    t.call("toggleNew");
    expect(t.form().forKind).toBe("iphone");
    t.call("toggleNew");
    t.call("pickKind", "watch");
    t.call("toggleNew");
    expect(t.form().forKind).toBe("watch");
    expect(t.whole()).toContain("Make the page");
  });

  it("makes two pages for Both, each on its own devices, opens the iPhone's and offers the watch's", async () => {
    const t = tab();
    await t.ready();
    t.call("toggleNew");
    t.set({ name: "Garage", forKind: "both", owners: [PHONE, CHEN] });
    const text = t.whole();
    expect(text).toContain("Both makes two pages, one for each. You can change them apart.");
    expect(text).toContain("Make both pages");
    await t.call("makePage");

    const sent = t.sentOf("library/item/create");
    expect(sent.map((m) => m.device_kind)).toEqual(["iphone", "watch"]);
    const [phone, watch] = sent.map(pageSent);
    expect([phone!.name, watch!.name]).toEqual(["Garage", "Garage"]);
    expect(phone!.id).not.toBe(watch!.id);
    expect(t.sentOf("library/pick").map((m) => [m.owner_id, m.item_id])).toEqual([[PHONE, phone!.id], [CHEN, watch!.id]]);

    expect(t.opened).toEqual([phone!.id]);
    expect(laterToast()).toMatchObject({ text: "Your watch page is ready too.", action: "Open it" });
    runLaterAction();
    expect(t.opened).toEqual([phone!.id, watch!.id]);
    expect(laterToast()).toBeUndefined();
  });

  it("makes three with an iPad in the home, names them all, and after a refusal makes every one that is left", async () => {
    noteIpadPages(["ipad_pages"]);
    const pad = { ...OWNERS.find((o) => o.device_kind === "iphone")!, owner_watch_id: "pad", device_name: "Jesse's iPad", form: "ipad" as const };
    const t = tab(true, [...OWNERS, pad]);
    await t.ready();
    t.call("toggleNew");
    t.set({ name: "Garage", forKind: "both", owners: [PHONE, CHEN, "pad"] });
    const store = (t.el.lib as { store: { createItem: (...a: unknown[]) => Promise<unknown> } }).store;
    const real = store.createItem.bind(store);
    store.createItem = (...a) => (a[2] === "ipad" ? Promise.resolve({ ok: false, text: "Home Assistant is busy." }) : real(...a));
    await t.call("makePage");
    expect(t.form().note?.text).toBe("The iPhone's page is made. The iPad's is not: Home Assistant is busy.");
    expect(t.whole()).toContain("Make both pages");
    store.createItem = real;
    await t.call("makePage");
    expect(t.sentOf("library/item/create").map((m) => m.device_kind)).toEqual(["iphone", "ipad", "watch"]);
    expect(t.sentOf("library/pick").map((m) => m.owner_id)).toEqual([PHONE, "pad", CHEN]);

    t.call("toggleNew");
    t.set({ name: "Attic", forKind: "both", owners: [] });
    await t.call("makePage");
    expect(laterToast()).toMatchObject({ text: "Your iPad and watch pages are ready too.", action: "Open the iPad page" });
  });

  it("asks Home Assistant to lay a room out for each kind on its own", async () => {
    const t = tab();
    const hass = t.home.hass as unknown as Record<string, unknown>;
    hass.areas = { kitchen: { name: "Kitchen" } };
    hass.entities = { "light.kitchen": { area_id: "kitchen" } };
    hass.states = { "light.kitchen": { state: "on", attributes: { friendly_name: "Kitchen light" } } };
    await t.ready();
    t.call("toggleNew");
    t.set({ name: "Kitchen", forKind: "both", owners: [], start: "room", areaId: "kitchen" });
    await t.call("makePage");
    expect(t.sentOf("ready_page/build").filter((m) => m.kind === "room").map((m) => m.device_kind)).toEqual(["iphone", "watch"]);
    expect(t.sentOf("library/item/create")).toHaveLength(2);
  });

  it("keeps the page already made when the second is refused, and makes only the rest on the next press", async () => {
    const t = tab();
    await t.ready();
    t.call("toggleNew");
    t.set({ name: "Garage", forKind: "both", owners: [PHONE, CHEN] });
    const store = (t.el.lib as { store: { createItem: (...a: unknown[]) => Promise<unknown> } }).store;
    const real = store.createItem.bind(store);
    store.createItem = (...a) => (a[2] === "watch" ? Promise.resolve({ ok: false, text: "Home Assistant is busy." }) : real(...a));
    await t.call("makePage");
    expect(t.opened).toEqual([]);
    expect(t.form().note?.text).toBe("The iPhone's page is made. The watch's is not: Home Assistant is busy.");
    expect(t.form()).toMatchObject({ forKind: "watch", owners: [CHEN], busy: false });
    store.createItem = real;
    await t.call("makePage");
    expect(t.sentOf("library/item/create").map((m) => m.device_kind)).toEqual(["iphone", "watch"]);
    expect(t.opened).toHaveLength(1);
  });

  it("asks an administrator on a device's own list, and adds the page there at once for anyone else", async () => {
    const t = tab();
    await t.ready();
    t.el.focusOwner = CHEN;
    const chen = { ownerId: CHEN, name: "Chen Watch", kind: "watch" };
    t.call("newPageHere", chen);
    expect(t.form()).toMatchObject({ forKind: "watch", owners: [CHEN] });

    const other = tab(false);
    await other.ready();
    other.el.focusOwner = CHEN;
    other.call("newPageHere", chen);
    expect(other.el.pageForm).toBeUndefined();
  });

  it("makes a pasted page for the kind it was shared from, and sizes it for the watch when that is picked", async () => {
    const t = tab();
    await t.ready();
    const wide = { id: "P", name: "Hall", items: [{ id: "a", entityId: "light.hall", gridCol: 0, gridRow: 0, colSpan: 8, rowSpan: 4 }, { id: "b", entityId: "map.home", kind: "map", gridCol: 0, gridRow: 4, colSpan: 8, rowSpan: 4 }] };
    const text = pageShareText(wide as never, {}, "iphone");
    t.call("toggleNew");
    t.set({ name: "Hall", start: "shared", shared: text, owners: [], forKind: "iphone" });
    await t.call("makePage");
    t.call("toggleNew");
    t.set({ name: "Hall", start: "shared", shared: text, owners: [], forKind: "watch" });
    await t.call("makePage");
    const sent = t.sentOf("library/item/create");
    expect(sent.map((m) => m.device_kind)).toEqual(["iphone", "watch"]);
    expect(t.opened).toEqual(sent.map((m) => pageSent(m).id));
    expect((pageSent(sent[0]!).items as JsonObject[])[0]).toMatchObject({ entityId: "light.hall", colSpan: 8 });
    for (const item of pageSent(sent[1]!).items as JsonObject[]) expect(Number(item.gridCol) + Number(item.colSpan)).toBeLessThanOrEqual(8);
  });
});

describe("a page copied to the other kind from the list", () => {
  it("shows the copy, makes it, says what was left out and opens it", async () => {
    const lib = kindSummary();
    const page = lib.pages[PAGE1_PHONE]!.item as JsonObject;
    page.items = [...(page.items as JsonObject[]), { id: "m", entityId: "map.home", customLabel: "Map", gridCol: 0, gridRow: 20, colSpan: 8, rowSpan: 6 }];
    const t = tab(true, OWNERS, lib);
    await t.ready();
    const entry = (t.el.lib as { library: { pages: { id: string }[] } }).library.pages.find((p) => p.id === PAGE1_PHONE);
    const items = t.call<{ label: string; onPick: () => void }[]>("rowMore", entry);
    const item = items.find((i) => i.label.startsWith("Copy to"))!;
    expect(item.label).toBe("Copy to my watch…");
    item.onPick();
    // The copy as the watch draws it, and what will not come along, before
    // anything is sent.
    const kinds = t.el.copyKind as { render(): unknown; form: { owners: string[] }; makePage(form: unknown): Promise<void> };
    expect(t.whole()).toContain("lib-copy-kind");
    let dialog = flat(kinds.render());
    expect(dialog).toContain("Copy New Page 1 to a watch");
    expect(dialog).toContain(`class="ck-pic watch"`);
    expect(dialog).toContain("Left out: Map. The watch cannot show it.");
    expect(t.sentOf("library/copy_to_kind")).toEqual([]);

    await kinds.makePage(kinds.form);
    expect(t.sentOf("library/copy_to_kind")).toMatchObject([{ item_id: PAGE1_PHONE, device_kind: "watch" }]);
    dialog = flat(kinds.render());
    expect(dialog).toContain("Left out: Map. The watch cannot show it.");
    expect(dialog).toContain("Open");
  });
});
