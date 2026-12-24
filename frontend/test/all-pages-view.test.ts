// The Pages and Status pages tabs' element against a stand-in Home
// Assistant: it reads the library once, draws the board (a row per library
// item, a column per device) or a card per item with a tick per device,
// ticks a page on or off a device, opens a page on a device, draws a focused
// device (its picks in order with Hide here and a picture, then the rest of
// the home), saves Hide here and the order on that device's own record, and
// deletes from the library.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { HomeMapDocument } from "../src/home-map/model.js";
import { forgetHomeMap, keepHomeMap, setHomeMapCapable } from "../src/home-map/store.js";

import { laterHidden, laterToast, resetLaterForTest, sendLaterNow, undoLater } from "../src/delete-later.js";

import "../src/watch-pages/all-pages.js";
import { pageCrop, resetPagesListForTest } from "../src/watch-pages/all-pages.js";
import type { UntickAsk } from "../src/watch-pages/library-editing-io.js";
import { forgetWatchPagesDraft, keptWatchPagesSelection, takeWatchPagesRecord } from "../src/watch-pages/kept.js";
import type { JsonObject } from "../src/watch-pages/model.js";
import { SHELF_TAB, resetDeviceTabsForTest } from "../src/library/device-tabs.js";
import { CAMERA, CHEN, CHEN_MENU, DOORS, JESSE, LIGHTS, LONELY, PAGE1, PHONE, SMART, STARTER, SYSTEM } from "./library-fixture.js";
import { type Msg, OWNERS, PAGE1_PHONE, fakeHome, kindSummary, settle, standUp } from "./library-tab-fake.js";
import type { LibrarySummary } from "../src/library/client.js";
import type { OwnerSummary } from "../src/ha-api.js";
import { waitingEmptyText, waitingLibraryText } from "../src/watch-pages/devices.js";
import { resetNewPageDevicesForTest } from "../src/watch-pages/new-page-sheet.js";
import { COPY_WARNING_TEXT } from "../src/watch-pages/make-copy.js";

function tab(kind: "pages" | "status_pages" = "pages", admin = true, lib?: LibrarySummary) {
  const home = fakeHome(admin, lib);
  const opened: [string, string, string | undefined][] = [];
  const library: string[][] = [];
  const t = standUp("wa-all-pages", home, {
    kind,
    onOpen: (o: string, k: string, what?: string) => opened.push([o, k, what]),
    onOpenLibrary: (k: string, id: string, from?: string) => library.push(from === undefined ? [k, id] : [k, id, from]),
  });
  const sentOf = (type: string) => home.sent.filter((m) => m.type === `wrist_assistant/${type}`);
  return { ...t, home, opened, library, sentOf };
}

/** The board, focused on one device or on every device ("all"): the
 * address's focus, handed in by the panel. */
function showTab(t: ReturnType<typeof tab>, filter: string) {
  t.el.focusOwner = undefined;
  t.call("setView", "board");
  t.el.focusOwner = filter === "all" ? undefined : filter;
}

/** Every device, as cards. */
function showCards(t: ReturnType<typeof tab>) {
  showTab(t, "all");
  t.call("setView", "cards");
}

/** The cards shown, by their keys, in order. */
function cardKeys(text: string): string[] {
  return [...text.matchAll(/data-card=([0-9A-Fa-f-]+)/g)].map((m) => m[1]!.toUpperCase());
}

afterEach(() => {
  resetDeviceTabsForTest();
  resetPagesListForTest();
  resetNewPageDevicesForTest();
  try {
    window.localStorage.clear();
  } catch {
    /* No storage here. */
  }
});

describe("the Pages tab", () => {
  it("draws the board by default: a row per page, a column per device, a box where the page is, and no Device menu or device tabs", async () => {
    const t = tab();
    showTab(t, "all");
    await t.ready();
    const text = t.whole();
    expect(text).toContain(`<table class="bd `);
    expect(text.split(`<tr class=bd-row `).length - 1).toBe(5);
    expect(text).toContain(`aria-pressed=true`);
    expect(text).toMatch(/bd-col-name">Jesse Apple Watch<\/span>[\s\S]*?bd-col-n">2</);
    expect(text).toMatch(/bd-col-name">iPhone 15 Pro<\/span>[\s\S]*?bd-col-n">1</);
    expect(text).toContain("<span>Focus</span>");
    expect(text).not.toContain(">Order<");
    expect(text).toContain(">Board<");
    expect(text).toContain(">Cards<");
    expect(text).toContain("Click a page to edit it. Tick a box to show the page on that device. Click Focus in a device's column header to see and drag its order.");
    for (const gone of ["pk-tab", ">Device<", "Watches (", "Link", "Not linked", "Same as"]) expect(text).not.toContain(gone);
  });

  it("filters the cards by device with one row of chips, in the device's own order, with no order to drag", async () => {
    const t = tab();
    t.el.onFocus = (o: string | undefined) => { t.el.focusOwner = o; };
    showCards(t);
    await t.ready();
    expect(t.whole()).toContain(`class="ap-tabs"`);
    expect(t.whole()).toMatch(/ap-chip-name">All<\/span><b class="ap-chip-n">5</);
    expect(t.whole()).toMatch(/ap-chip-name">Jesse Apple Watch<\/span><b class="ap-chip-n">2</);
    expect(cardKeys(t.whole())).toHaveLength(5);
    t.call("pickTab", JESSE);
    expect(t.el.focusOwner).toBe(JESSE);
    // The device's own order, not the library's, and no system page.
    expect(cardKeys(t.whole())).toEqual([SMART, PAGE1].map((id) => id.toUpperCase()));
    expect(t.whole()).not.toContain("<table");
    expect(t.whole()).not.toContain("Drag to order");
    // Multi select is in the ··· menu by the search.
    expect(t.whole()).not.toContain("Multi select");
    t.el.moreOpen = true;
    expect(t.whole()).toContain("Multi select");
    // A page is for one kind of device: there are no screens to compare.
    expect(t.whole()).not.toContain("Screens differ");
    t.el.moreOpen = false;
    t.call("pickTab", "all");
    expect(t.el.focusOwner).toBeUndefined();
    expect(cardKeys(t.whole())).toHaveLength(5);
  });

  it("lists the pages on no device under Not on a device, set apart from the devices", async () => {
    const t = tab();
    t.el.onFocus = (o: string | undefined) => { t.el.focusOwner = o; };
    showCards(t);
    await t.ready();
    expect(t.whole()).toContain("ap-chip amber");
    expect(t.whole()).toContain(">1 not on a device<");
    t.call("pickTab", SHELF_TAB);
    expect(cardKeys(t.whole())).toEqual([LONELY.toUpperCase()]);
    // A device's tab takes over from it.
    t.call("pickTab", CHEN);
    expect(t.el.focusOwner).toBe(CHEN);
    expect(cardKeys(t.whole())).not.toContain(LONELY.toUpperCase());
  });

  it("carries the device between Cards and Board: its cards, then its focused column", async () => {
    const t = tab();
    t.el.onFocus = (o: string | undefined) => { t.el.focusOwner = o; };
    showCards(t);
    await t.ready();
    t.call("pickTab", JESSE);
    t.call("setView", "board");
    expect(t.whole()).toContain("Drag to order");
    expect(t.whole()).not.toContain(`class="ap-tabs"`);
    t.call("setView", "cards");
    expect(t.el.focusOwner).toBe(JESSE);
    expect(t.whole()).toContain(`class="ap-tabs"`);
    expect(cardKeys(t.whole())).toHaveLength(2);
  });

  it("opens a device's address on its cards, unless its column's Focus was clicked or Board was picked", async () => {
    const t = tab();
    t.el.onFocus = (o: string | undefined) => { t.el.focusOwner = o; };
    showCards(t);
    await t.ready();
    // The way in from a device's own screens: the view stays Cards.
    t.el.focusOwner = CHEN;
    expect(t.whole()).toContain(`class="ap-tabs"`);
    t.el.focusOwner = undefined;
    // The Focus pill: the column, while the view kept is still Cards.
    t.call("setFocus", CHEN);
    expect(t.whole()).toContain("Drag to order");
    // Another device, from its own screens: its cards.
    t.el.focusOwner = JESSE;
    expect(t.whole()).toContain(`class="ap-tabs"`);
    // Back to the column, then Cards: the pill's wish is over.
    t.call("setFocus", CHEN);
    t.call("setView", "cards");
    expect(t.whole()).toContain(`class="ap-tabs"`);
  });

  it("draws an iPhone's tab with the iPhone's picture and a watch's with the watch's, with no icons to swap it", async () => {
    const t = tab();
    t.el.onFocus = (o: string | undefined) => { t.el.focusOwner = o; };
    showCards(t);
    await t.ready();
    const cardOf = () => {
      const cards = t.whole();
      const card = cards.slice(cards.indexOf(`data-card=${PAGE1}`));
      return card.slice(0, card.indexOf("ap-meta"));
    };
    t.call("pickTab", PHONE);
    expect(cardKeys(t.whole())).toContain(PAGE1.toUpperCase());
    expect(cardOf()).toContain("ap-pic-phone");
    expect(cardOf()).not.toContain("data-card-screen");
    t.call("pickTab", JESSE);
    expect(cardOf()).not.toContain("ap-pic-phone");
  });

  it("says when a device's tab has nothing on it, and keeps Multi select's picks to what the tab shows", async () => {
    const t = tab();
    t.el.onFocus = (o: string | undefined) => { t.el.focusOwner = o; };
    showCards(t);
    await t.ready();
    t.home.lib.picks[CHEN]!.pages = [];
    await (t.el.lib as { store: { refresh: () => Promise<void> } }).store.refresh();
    await settle();
    t.call("pickTab", CHEN);
    expect(cardKeys(t.whole())).toEqual([]);
    expect(t.whole()).toContain("No pages on Chen Watch yet.");
    // A device with nothing on it keeps its chip in the row.
    t.call("pickTab", "all");
    expect(t.whole()).toMatch(/ap-chip-name">Chen Watch<\/span><b class="ap-chip-n">0</);
    t.call("startSelect");
    const lonely = (t.el.lib as { library: { pages: { id: string; name: string }[] } }).library.pages.find((e) => e.id === LONELY)!;
    t.call("pick", lonely, false);
    expect((t.el.selected as Set<string>).size).toBe(1);
    t.call("pickTab", JESSE);
    expect((t.el.selected as Set<string>).size).toBe(0);
  });

  it("focuses a device from its column head, through the host's address", async () => {
    const focused: (string | undefined)[] = [];
    const t = tab();
    t.el.onFocus = (o: string | undefined) => focused.push(o);
    showTab(t, "all");
    await t.ready();
    t.call("setFocus", CHEN);
    expect(focused).toEqual([CHEN]);
    // Cards keeps the device: its tab is on, not the column.
    showTab(t, CHEN);
    t.call("setView", "cards");
    expect(focused).toEqual([CHEN]);
  });

  it("says a box's write in the Undo toast, with no Saved beside the head", async () => {
    const t = tab();
    showTab(t, "all");
    await t.ready();
    const entry = (t.el.lib as { library: { pages: { id: string; name: string }[] } }).library.pages.find((e) => e.id === LIGHTS)!;
    await t.call("tick", entry, JESSE, true);
    expect(t.whole()).not.toContain(`<span class="bd-saved" role="status">`);
    expect(laterToast()).toMatchObject({ text: `${entry.name} is on Jesse Apple Watch now.`, undo: true, done: true });
    resetLaterForTest();
  });

  it("reads the library once and draws a card per page with where it is shown, a tick per device in that list, and no Devices, Link or Add to", async () => {
    const t = tab();
    showCards(t);
    await t.ready();
    expect(t.sentOf("library/summary").length).toBeGreaterThan(0);
    // No device's record is read to draw the cards.
    expect(t.sentOf("watch_config/get")).toEqual([]);
    const text = t.whole();
    expect(text).toContain("5 pages in your home. Each watch and phone shows the pages ticked for it, and an edit shows everywhere.");
    expect(text.split(`class="ap-card `).length - 1).toBe(5);
    // A card says in words where its page is; one on no device is dashed.
    expect(text).not.toContain(`class="md-dots"`);
    expect(text).toContain(">On 2 devices<");
    expect(text).toMatch(/class="ap-card page none /);
    expect(text).toContain(`class="ap-on-t none">Not shown yet<`);
    expect(text).not.toContain("md-row");
    expect(text).not.toContain(">Manage<");
    // Pressed, the words open a box per device.
    t.el.devicesOpen = PAGE1.toUpperCase();
    const open = t.whole();
    expect(open).toContain("Which devices show this page?");
    expect(open).toContain(`class="md-row on `);
    expect(open).toMatch(/class="md-row  " role="checkbox"\s*aria-checked=false/);
    expect(open).toContain(`<small class="md-side">hidden</small>`);
    t.el.devicesOpen = undefined;
    expect(text).not.toContain("Multi select");
    t.el.moreOpen = true;
    expect(t.whole()).toContain("Multi select");
    expect(text).toContain("Search by name");
    expect(text).toContain("Click a page to edit it. Tick a device to show the page there. A page is for the watch or for the phone.");
    for (const gone of ["ap-dev-open", ">Devices<", "Link", "Not linked", "Same as", "Add to…", "Remove from…", "Add all"]) expect(text).not.toContain(gone);
  });

  it("counts the tiles a watch skips on a page's ticked watch chips, never an unticked watch's or the iPhone's", async () => {
    const t = tab();
    const map = { id: "m", entityId: "map.C3A0E000-0000-4000-8000-0000000000B7", gridCol: 0, gridRow: 0, colSpan: 12, rowSpan: 4 };
    const web = { id: "w", entityId: "web.C3A0E000-0000-4000-8000-0000000000B8", customLabel: "Garden", gridCol: 0, gridRow: 4, colSpan: 6, rowSpan: 4 };
    const item = t.home.lib.pages[PAGE1]!.item;
    item.items = [...(item.items as unknown[]), map, web] as typeof item.items;
    showTab(t, "all");
    await t.ready();
    // The board says it under the watch's box.
    const board = t.whole();
    const row = board.slice(board.indexOf(`data-row=${PAGE1.toUpperCase()}`));
    expect(row.slice(0, row.indexOf("</tr>"))).toContain(`title=Jesse Apple Watch skips Map and Garden: only a phone shows them.>skips 2</em>`);
    showCards(t);
    // The card's list of devices says it beside the watch's name.
    const rowOf = (owner: string) => {
      const text = t.whole();
      const row = text.slice(text.indexOf(`data-owner=${owner}`));
      return row.slice(0, row.indexOf("</button>"));
    };
    t.el.devicesOpen = PAGE1.toUpperCase();
    // Chen Watch does not hold the page, so it skips nothing.
    expect(rowOf(CHEN)).not.toContain("skips");
    const skips = `<small class="md-side warn" title=Jesse Apple Watch skips Map and Garden: only a phone shows them.>skips 2</small>`;
    expect(rowOf(JESSE)).toContain(`<small class="md-side">hidden</small>${skips}`);
    expect(rowOf(PHONE)).not.toContain("skips");
    // A page a watch draws whole says nothing.
    t.el.devicesOpen = LIGHTS.toUpperCase();
    expect(rowOf(JESSE)).not.toContain("skips");
  });

  it("crops a page's picture to its tiles", async () => {
    const t = tab();
    await t.ready();
    const page = { id: LIGHTS, name: "Lights", items: [{ id: "t", entityId: "light.a", gridCol: 0, gridRow: 4, colSpan: 6, rowSpan: 2 }] };
    expect(pageCrop(page, undefined, undefined).height).toBeGreaterThan(0);
    expect(pageCrop({ ...page, items: [] }, undefined, undefined).top).toBe(0);
  });

  it("ticks a page onto a device and off one, with item_id, then reads the library again", async () => {
    const t = tab();
    showTab(t, "all");
    await t.ready();
    const lights = t.home.lib.pages[LIGHTS]!;
    const entry = (t.el.lib as { library: { pages: { id: string }[] } }).library.pages.find((e) => e.id === LIGHTS)!;
    const before = t.sentOf("library/summary").length;
    await t.call("tick", entry, JESSE, true);
    expect(t.sentOf("library/pick").at(-1)).toEqual({ type: "wrist_assistant/library/pick", owner_id: JESSE, kind: "pages", item_id: LIGHTS, on: true });
    expect(lights.owners).toContain(JESSE);
    expect(t.sentOf("library/summary").length).toBeGreaterThan(before);
    await t.call("tick", entry, CHEN, false);
    expect(t.sentOf("library/pick").at(-1)).toMatchObject({ owner_id: CHEN, on: false, item_id: LIGHTS });
    expect(t.home.lib.pages[LIGHTS]!.owners).toEqual([JESSE]);
  });

  it("clears the menu slots and complication taps that opened a page on the device an untick took it off", async () => {
    const t = tab();
    showTab(t, "all");
    await t.ready();
    // Chen's menu is Chen Watch's alone, with a Go to page slot to Lights,
    // and a complication there opens Lights.
    const go = (id: string, pageId: string) => ({ id, position: "topLeft", isVisible: true, action: { type: "navigateToPage", pageId } });
    t.home.lib.menus[CHEN_MENU]!.sections = { quickAction: { slots: [go("S1", LIGHTS), go("S2", CAMERA)] } };
    t.home.materialise(CHEN);
    t.home.complications.set(CHEN, [{ id: "c1", revision: 1, document: { id: "c1", name: "Lights tap", openPageId: LIGHTS, tapAction: { type: "openPage" } } }]);
    const entry = (t.el.lib as { library: { pages: { id: string }[] } }).library.pages.find((e) => e.id === LIGHTS)!;
    const picks = t.sentOf("library/pick").length;
    await t.call("tick", entry, CHEN, false);
    // It asks first, under the card's row, and takes nothing off yet.
    expect(t.sentOf("library/pick")).toHaveLength(picks);
    const ask = t.el.untickAsk as UntickAsk;
    expect(ask.text).toBe("Take Lights off Chen Watch? 1 menu slot and 1 complication tap that open it are cleared too.");
    await t.call("untickNow", ask);
    expect(t.sentOf("library/pick").at(-1)).toMatchObject({ owner_id: CHEN, on: false, item_id: LIGHTS });
    expect((t.el.tickNotes as ReadonlyMap<string, unknown>).get(LIGHTS.toUpperCase()))
      .toEqual({ kind: "ok", text: "Took Lights off Chen Watch and cleared 1 menu slot and 1 complication tap that opened it." });
    const saved = t.sentOf("watch_config/save").filter((m) => m.owner_watch_id === CHEN && m.kind === "menus");
    expect(saved).toHaveLength(1);
    expect(((saved[0]!.document as { quickAction: { slots: { id: string }[] } }).quickAction.slots).map((s) => s.id)).toEqual(["S2"]);
    expect(t.sentOf("complications/save").map((m) => m.owner_watch_id)).toEqual([CHEN]);
    // Ticking on writes nothing beside the pick.
    await t.call("tick", entry, CHEN, true);
    expect(t.sentOf("watch_config/save")).toHaveLength(1);
  });

  it("says in grey that a page ticked onto a device on the free plan carries a Get Pro mark", async () => {
    const t = tab();
    showTab(t, "all");
    await t.ready();
    t.home.held.get(`${JESSE}/pages`)!.multiple_pages = false;
    const entry = (t.el.lib as { library: { pages: { id: string }[] } }).library.pages.find((e) => e.id === CAMERA)!;
    await t.call("tick", entry, JESSE, true);
    await settle();
    expect(t.whole()).toContain(`lt-note ok" role="status">On the free plan, Jesse Apple Watch shows a small Get Pro mark on every page after the first, in the apps.`);
  });

  it("shows a refused tick on its card in plain words", async () => {
    const t = tab();
    showTab(t, "all");
    await t.ready();
    t.home.refuse.set("wrist_assistant/library/pick", { code: "awaiting_move", message: "awaiting" });
    const entry = (t.el.lib as { library: { pages: { id: string }[] } }).library.pages.find((e) => e.id === LIGHTS)!;
    await t.call("tick", entry, PHONE, true);
    expect(t.whole()).toMatch(/lt-note" role="alert">[^<]*Try again after that\./);
  });

  it("locks an untick on a device whose page editor holds unsaved edits", async () => {
    const t = tab();
    showTab(t, "all");
    await t.ready();
    const { draft } = takeWatchPagesRecord(CHEN, t.home.held.get(`${CHEN}/pages`)!.document, 9);
    draft.apply({ ...draft.document, pages: [] });
    try {
      expect(t.whole()).toContain("Chen Watch's pages have unsaved edits.");
    } finally {
      forgetWatchPagesDraft(CHEN);
    }
  });

  it("opens every page in the one editor, the library's, whichever devices have it, with the focused device", async () => {
    const t = tab();
    showTab(t, "all");
    await t.ready();
    const lib = (t.el.lib as { library: { pages: { id: string }[] } }).library;
    t.call("open", lib.pages.find((e) => e.id === PAGE1));
    t.call("open", lib.pages.find((e) => e.id === LONELY));
    expect(t.opened).toHaveLength(0);
    expect(t.library).toEqual([["pages", PAGE1], ["pages", LONELY]]);
    expect(keptWatchPagesSelection(JESSE).pageId).toBeUndefined();
    expect(t.whole()).not.toContain(" in the library");
    showTab(t, JESSE);
    await t.ready();
    t.call("open", lib.pages.find((e) => e.id === PAGE1));
    expect(t.library.at(-1)).toEqual(["pages", PAGE1, JESSE]);
  });

  it("has New page: on All it asks for a name and makes the page in the library, on a focused device it adds the page there and opens it", async () => {
    const t = tab();
    showTab(t, "all");
    await t.ready();
    expect(t.whole()).toContain("New page");
    expect(t.whole()).not.toContain("Add a page on");
    // Node has no sessionStorage; the editor's Preview on is remembered there.
    const held = new Map<string, string>();
    const was = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
    Object.defineProperty(globalThis, "sessionStorage", { configurable: true, value: { getItem: (k: string) => held.get(k) ?? null, setItem: (k: string, v: string) => held.set(k, v) } });
    t.call("toggleNew");
    const form = t.el.pageForm as { name: string; busy: boolean; owners: string[]; start: string };
    expect(form.name).toBe("New Page 2"); // the library's pages are counted as a device's are
    // The first new page: for the iPhone in a home with both, every device
    // ticked for when it is Both or the watch, starting Empty.
    expect((t.el.pageForm as { forKind?: string }).forKind).toBe("iphone");
    expect(form.owners).toEqual([CHEN, JESSE, PHONE]);
    expect(form.start).toBe("empty");
    // One sheet: a name, what it is for with that kind's devices, then how
    // it starts.
    const whole = t.whole();
    const dialog = whole.slice(whole.indexOf(`<dialog class="new-dialog lib-new lib-new-page"`), whole.indexOf("</dialog>"));
    expect(dialog).toContain("<h2>New page</h2>");
    expect(dialog).toContain("What it is for");
    expect(dialog.match(/data-for=(\w+)/g)).toEqual(["data-for=iphone", "data-for=watch", "data-for=both"]);
    // There is no last new page yet, so it does not claim to follow one.
    expect(dialog).not.toContain("Ticked like your last new page.");
    expect(dialog).not.toContain("Jesse Apple Watch");
    expect(dialog).toContain("iPhone 15 Pro");
    expect(dialog).toContain("Make the page");
    for (const start of ["Empty", "Room", "Music", "From a page", "Home map"]) expect(dialog).toContain(start);
    expect(dialog).toContain("New Page 2, a page on iPhone 15 Pro.");
    // Only the iPhone: the page goes there, and the editor draws an iPhone.
    t.el.pageForm = { ...form, name: " Garage " };
    expect(t.whole()).toContain("Garage, a page on iPhone 15 Pro.");
    await t.call("makePage");
    const sent = t.sentOf("library/item/create");
    expect(sent).toHaveLength(1);
    expect(sent[0]!.kind).toBe("pages");
    const page = (sent[0]!.document as { pages: JsonObject[] }).pages[0]!;
    expect(page.name).toBe("Garage");
    expect(page.id).toMatch(/^[0-9A-F-]{36}$/);
    expect(page.items).toEqual([]);
    expect(t.sentOf("library/pick").map((m) => [m.owner_id, m.item_id, m.on])).toEqual([[PHONE, page.id, true]]);
    expect(t.el.pageForm).toBeUndefined();
    expect(t.library).toEqual([["pages", page.id]]);
    expect(t.opened).toHaveLength(0);
    // The page is made for the iPhone, so that is what the editor draws.
    expect(sent[0]!.device_kind).toBe("iphone");
    // The next new page is ticked like this one.
    t.call("toggleNew");
    expect((t.el.pageForm as { owners: string[] }).owners).toContain(PHONE);
    expect(t.whole()).toContain("Ticked like your last new page.");
    t.call("toggleNew");
    if (was) Object.defineProperty(globalThis, "sessionStorage", was);
    else delete (globalThis as { sessionStorage?: unknown }).sessionStorage;
    // On a focused device: a page saved last on that device's own record,
    // then open in the one editor with the device ringed. No ask is left
    // for a device editor.
    showTab(t, CHEN);
    await t.ready();
    await t.call("newPage", { ownerId: CHEN, name: "Chen Watch", kind: "watch" });
    const saved = t.sentOf("watch_config/save").at(-1)!;
    expect(saved.owner_watch_id).toBe(CHEN);
    const added = (saved.document as { pages: JsonObject[] }).pages.at(-1)!;
    expect(added.name).toMatch(/^New Page \d+$/);
    expect(t.library.at(-1)).toEqual(["pages", added.id, CHEN]);
    expect(t.opened).toHaveLength(0);
  });

  it("refuses an empty name and says why New page is greyed for anyone but an administrator", async () => {
    const t = tab();
    showTab(t, "all");
    await t.ready();
    t.call("toggleNew");
    t.el.pageForm = { name: "  ", busy: false, owners: [], start: "empty" };
    expect(t.whole()).toContain("Type a name to start.");
    await t.call("makePage");
    expect(t.sentOf("library/item/create")).toHaveLength(0);
    expect(t.whole()).toContain("Give the page a name.");
    const other = tab("pages", false);
    showTab(other, "all");
    await other.ready();
    expect(other.whole()).toContain("Only a Home Assistant administrator can make a new page no device has.");
  });

  it("New page starts from the home's map, refused until the home has a map, which makes a map page on the map's first floor", async () => {
    const t = tab();
    showTab(t, "all");
    await t.ready();
    t.call("toggleNew");
    const form = t.el.pageForm as { name: string; busy: boolean; owners: string[]; start: string };
    const dialogOf = () => {
      const whole = t.whole();
      return whole.slice(whole.indexOf(`<dialog class="new-dialog lib-new lib-new-page"`), whole.indexOf("</dialog>"));
    };
    // No map: the choice is there, greyed, saying why.
    let dialog = dialogOf();
    expect(dialog).toContain("Home map");
    expect(dialog).toContain("ALPHA");
    expect(dialog).toContain("No rooms on the map yet. Draw them on the Home map tab, or scan them with HouseLit on an iPhone Pro or iPad Pro.");
    expect(dialog).toMatch(/data-start=map \?disabled=true/);
    try {
      setHomeMapCapable(true);
      keepHomeMap(t.home.hass as never, { doc: JSON.parse(readFileSync(join(__dirname, "..", "..", "tests", "fixtures", "home_map", "basic.json"), "utf8")) as HomeMapDocument, rev: 1 });
      dialog = dialogOf();
      expect(dialog).not.toContain("No rooms on the map yet. Draw them on the Home map tab, or scan them with HouseLit on an iPhone Pro or iPad Pro.");
      expect(dialog).toContain("On the iPhone the whole page is your home's live map.");
      t.el.pageForm = { ...form, name: "House", start: "map", owners: [] };
      expect(t.whole()).toContain("House, a map page on no device yet.");
      await t.call("makePage");
      const sent = t.sentOf("library/item/create");
      expect(sent).toHaveLength(1);
      const page = (sent[0]!.document as { pages: JsonObject[] }).pages[0]!;
      expect(page.name).toBe("House");
      expect(page.mapPage).toBe(true);
      expect(page.items).toEqual([expect.objectContaining({ entityId: "home_map.7B1E0C2A-5D3F-4A8B-9C6D-000000000001", gridCol: 0, gridRow: 0, colSpan: 12 })]);
      expect(t.library).toEqual([["pages", page.id]]);
    } finally {
      forgetHomeMap();
    }
  });

  it("New page from a room ticks the room's controls, leaves the rest under More in this room, and makes a tile of each ticked", async () => {
    const t = tab();
    const hass = t.home.hass as unknown as Record<string, unknown>;
    hass.areas = { kitchen: { name: "Kitchen" }, empty: { name: "Attic" } };
    hass.devices = { d1: { area_id: "kitchen" } };
    hass.entities = {
      "light.kitchen": { area_id: "kitchen" },
      "switch.kettle": { device_id: "d1" },
      "sensor.kitchen_temp": { area_id: "kitchen" },
      "sensor.kitchen_battery": { area_id: "kitchen", entity_category: "diagnostic" },
      "light.hall": {},
    };
    hass.states = {
      "light.kitchen": { state: "on", attributes: { friendly_name: "Kitchen light" } },
      "switch.kettle": { state: "off", attributes: { friendly_name: "Kettle" } },
      "sensor.kitchen_temp": { state: "21", attributes: { friendly_name: "Kitchen temperature" } },
      "sensor.kitchen_battery": { state: "80", attributes: {} },
      "light.hall": { state: "off", attributes: {} },
    };
    showTab(t, "all");
    await t.ready();
    t.call("toggleNew");
    const form = t.el.pageForm as { name: string; busy: boolean; owners: string[]; start: string };
    t.el.pageForm = { ...form, name: "Kitchen", forKind: "watch", owners: [CHEN], start: "room" };
    expect(t.whole()).toContain("Pick a room.");
    // Only rooms with something in them are offered.
    expect(t.whole()).toContain(">Kitchen</option>");
    expect(t.whole()).not.toContain(">Attic</option>");
    t.el.pageForm = { ...(t.el.pageForm as object), areaId: "kitchen" };
    const dialog = t.whole();
    expect(dialog).toContain("Kettle");
    expect(dialog).toContain("Kitchen light");
    expect(dialog).toContain("More in this room");
    expect(dialog.indexOf("Kitchen temperature")).toBeGreaterThan(dialog.indexOf("More in this room"));
    expect(dialog).not.toContain("sensor.kitchen_battery");
    expect(dialog).toContain("Kitchen, 2 things, on Chen Watch.");
    await t.call("makePage");
    // Home Assistant lays the page out, of what is ticked.
    expect(t.sentOf("ready_page/build").find((m) => m.kind === "room")).toMatchObject({ area_id: "kitchen", name: "Kitchen", entity_ids: ["switch.kettle", "light.kitchen"], live: true });
    const page = (t.sentOf("library/item/create")[0]!.document as { pages: JsonObject[] }).pages[0]!;
    expect((page.items as JsonObject[]).map((i) => i.entityId)).toEqual(["switch.kettle", "light.kitchen"]);
    expect(t.sentOf("library/pick").map((m) => m.owner_id)).toEqual([CHEN]);
  });

  it("New page for music lists the speakers with what plays ticked, and makes the page of those", async () => {
    const t = tab();
    showTab(t, "all");
    await t.ready();
    t.call("toggleNew");
    const form = t.el.pageForm as { name: string; owners: string[] };
    t.el.pageForm = { ...form, forKind: "watch", owners: [CHEN] };
    await t.call("startPage", t.el.pageForm, "music");
    expect((t.el.pageForm as { name: string }).name).toBe("Music");
    expect(t.whole()).toContain("Music, 1 speaker, on Chen Watch.");
    await t.call("makePage");
    expect(t.sentOf("ready_page/build").find((m) => m.kind === "music")).toMatchObject({ name: "Music", entity_ids: ["media_player.den"] });
    const page = (t.sentOf("library/item/create")[0]!.document as { pages: JsonObject[] }).pages[0]!;
    expect((page.items as JsonObject[]).map((i) => i.entityId)).toEqual(["media_player.den"]);
  });

  it("New page offers the ready-made pages of live tiles: asks which, names the page, and draws what this home gets", async () => {
    const t = tab();
    showTab(t, "all");
    await t.ready();
    t.call("toggleNew");
    const kinds = () => t.sentOf("ready_page/build").map((m) => `${String(m.kind)} ${String(m.device_kind)}`);
    t.el.pageForm = { ...(t.el.pageForm as object), forKind: "watch", owners: [CHEN] };
    await vi.waitFor(() => expect(kinds()).toEqual(["tv watch", "energy watch"]));
    expect(t.sentOf("ready_page/build")[0]).toMatchObject({ live: true, entity_ids: ["media_player.den"] });
    expect(t.sentOf("ready_page/build")[1]).not.toHaveProperty("entity_ids");
    const sheet = t.whole();
    expect(sheet.indexOf("data-ready=tv")).toBeGreaterThan(0);
    // What the home cannot fill says why and is no button.
    expect(sheet).toContain("No car yet");
    expect(sheet).not.toContain("data-ready=car");
    expect(sheet).not.toContain("Which TV");

    const form = t.el.pageForm as { name: string };
    t.el.pageForm = { ...form, start: "ready", ready: "tv", readyPicks: { tv: "media_player.bedroom" }, name: "TV" };
    expect(t.whole()).toContain("Which TV");
    expect(t.whole()).toContain("TV, filled from your home, on Chen Watch.");
    await t.call("makePage");
    expect(t.sentOf("ready_page/build").at(-1)).toMatchObject({ kind: "tv", name: "TV", device_kind: "watch", live: true, entity_ids: ["media_player.bedroom"] });
    expect((t.sentOf("library/item/create")[0]!.document as { pages: JsonObject[] }).pages[0]!.name).toBe("TV");
    expect(t.sentOf("library/pick").map((m) => m.owner_id)).toEqual([CHEN]);
  });

  it("New page asks the home again after a failed answer: when it is back, and when Music is pressed", async () => {
    const t = tab();
    let back: (() => void) | undefined;
    Object.assign(t.home.hass.connection, {
      addEventListener: (_type: string, fn: () => void) => { back = fn; },
      removeEventListener: (_type: string, fn: () => void) => { if (back === fn) back = undefined; },
    });
    const choices = "wrist_assistant/ready_page/choices", build = "wrist_assistant/ready_page/build";
    t.home.refuse.set(choices, { code: "unknown_command", message: "Not yet" });
    t.home.refuse.set(build, { code: "unknown_error", message: "Not yet" });
    showTab(t, "all");
    await t.ready();
    t.call("toggleNew");
    t.el.pageForm = { ...(t.el.pageForm as object), forKind: "watch", owners: [CHEN] };
    await t.call("startPage", t.el.pageForm, "music");
    expect(t.el.pageForm).toMatchObject({ start: "music", note: { kind: "err" } });
    expect(t.whole()).toContain("Press Music to ask again.");
    t.home.refuse.delete(choices);
    await t.call("startPage", t.el.pageForm, "music");
    expect(t.el.pageForm).not.toHaveProperty("note");
    expect(t.whole()).toContain("Music, 1 speaker, on Chen Watch.");

    // The ready-made pages came with that answer; their pictures failed, and
    // are made when Home Assistant is back.
    await vi.waitFor(() => expect([...(t.el.readyShots as Map<string, unknown>).values()]).toEqual([null, null]));
    t.home.refuse.delete(build);
    back!();
    await vi.waitFor(() => expect([...(t.el.readyShots as Map<string, unknown>).values()].filter((shot) => shot !== null)).toHaveLength(2));
    // Nothing is asked again of what was answered.
    const asked = t.sentOf("ready_page/choices").length;
    back!();
    expect(t.sentOf("ready_page/choices")).toHaveLength(asked);
    // Closed, the sheet listens no more.
    t.el.pageForm = undefined;
    back!();
    expect(back).toBeUndefined();
  });

  it("New page has its ready-made pages and speakers once Home Assistant is back, with no press", async () => {
    const t = tab();
    let back: (() => void) | undefined;
    Object.assign(t.home.hass.connection, { addEventListener: (_type: string, fn: () => void) => { back = fn; }, removeEventListener: () => undefined });
    t.home.refuse.set("wrist_assistant/ready_page/choices", { code: "unknown_command", message: "Not yet" });
    showTab(t, "all");
    await t.ready();
    t.call("toggleNew");
    await t.call("startPage", t.el.pageForm, "music");
    expect(t.el.readyPages).toEqual([]);
    t.home.refuse.clear();
    back!();
    await vi.waitFor(() => expect(t.el.readyPages).toHaveLength(3));
    expect((t.el.pageForm as { speakers: unknown[] }).speakers).toHaveLength(2);
    expect(t.el.pageForm).not.toHaveProperty("note");
  });

  it("a pasted page is made whole first, and one the apps cannot read is not made", async () => {
    const t = tab();
    showTab(t, "all");
    await t.ready();
    t.call("toggleNew");
    const rule = { id: "6F1C1E0A-0000-4000-8000-000000000003", state: "on", colorHex: "#FF0000" };
    const paste = async (more: JsonObject) => {
      const page = { id: "6F1C1E0A-0000-4000-8000-000000000001", name: "Hall", items: [{ id: "6F1C1E0A-0000-4000-8000-000000000002", entityId: "light.den", gridCol: 0, gridRow: 0, colSpan: 6, rowSpan: 4, stateColorRules: [rule], ...more }] };
      t.el.pageForm = { ...(t.el.pageForm as object), name: "Hall", forKind: "watch", owners: [], start: "shared", shared: JSON.stringify({ houselitPage: 1, device: "watch", page, entities: {} }), sharedPicks: { "light.den": "light.den" }, busy: false };
      await t.call("makePage");
    };
    await paste({ colSpan: "wide" });
    expect(t.sentOf("library/item/create")).toHaveLength(0);
    expect(t.whole()).toContain("Something in the page is not right");
    await paste({});
    const page = (t.sentOf("library/item/create")[0]!.document as { pages: JsonObject[] }).pages[0]!;
    expect((page.items as JsonObject[])[0]!.stateColorRules).toEqual([{ ...rule, comparisonOperator: "eq" }]);
  });

  it("New page from a page copies its tiles under new ids", async () => {
    const t = tab();
    showTab(t, "all");
    await t.ready();
    t.call("toggleNew");
    const form = t.el.pageForm as { name: string; busy: boolean; owners: string[]; start: string };
    t.el.pageForm = { ...form, name: "More lights", owners: [], start: "page" };
    expect(t.whole()).toContain("Pick a page to start from.");
    t.el.pageForm = { ...(t.el.pageForm as object), fromPage: LIGHTS };
    await t.call("makePage");
    const page = (t.sentOf("library/item/create")[0]!.document as { pages: JsonObject[] }).pages[0]!;
    expect(page.name).toBe("More lights");
    expect(page.id).not.toBe(LIGHTS);
    const items = page.items as JsonObject[];
    expect(items).toHaveLength(11);
    expect(items.every((i) => i.entityId === "light.hall" && i.id !== "t0")).toBe(true);
    expect(t.sentOf("library/pick")).toHaveLength(0);
  });

  it("gives each page its own kind's picture, with no line about screens, watch or iPhone", async () => {
    const t = tab("pages", true, kindSummary());
    showTab(t, "all");
    await t.ready();
    const row = (id: string) => {
      const board = t.whole();
      const from = board.slice(board.indexOf(`data-row=${id.toUpperCase()}`));
      return from.slice(0, from.indexOf("</th>"));
    };
    const cardOf = (id: string) => {
      const cards = t.whole();
      const card = cards.slice(cards.indexOf(`data-card=${id}`));
      return card.slice(0, card.indexOf("ap-meta"));
    };
    for (const [id, kind] of [[PAGE1_PHONE, "iphone"], [PAGE1, "watch"], [LIGHTS, "watch"]] as const) {
      t.call("pickKind", kind);
      showTab(t, "all");
      expect(row(id), id).toContain("tile");
      expect(row(id).split("lr-pic").length - 1, id).toBe(1);
      for (const gone of ["arranged differently", "Watch only", "Phone only", "off on the"]) expect(row(id)).not.toContain(gone);
      showCards(t);
      if (kind === "iphone") expect(cardOf(id)).toContain("ap-pic-phone");
      else expect(cardOf(id)).not.toContain("ap-pic-phone");
      expect(cardOf(id)).not.toContain("ap-screens");
    }
  });

  it("draws a tile's icon photo on a watch page's card and on an iPhone page's", async () => {
    const t = tab();
    const page = t.home.lib.pages[PAGE1]!.item as unknown as { items: { iconPhotoId?: string }[] };
    page.items[0]!.iconPhotoId = "photo-1";
    showTab(t, "all");
    await t.ready();
    const photos = t.el.photos as { url: (id: string) => string | undefined; size: (id: string) => { width: number; height: number } | undefined };
    photos.url = (id) => (id === "photo-1" ? "blob:tile-photo" : undefined);
    photos.size = (id) => (id === "photo-1" ? { width: 100, height: 100 } : undefined);
    showCards(t);
    const cardOf = () => {
      const cards = t.whole();
      const card = cards.slice(cards.indexOf(`data-card=${PAGE1}`));
      return card.slice(0, card.indexOf("ap-meta"));
    };
    expect(cardOf()).not.toContain("ap-pic-phone");
    expect(cardOf()).toContain("blob:tile-photo");
    t.home.lib.pages[PAGE1]!.device_kind = "iphone";
    await (t.el.lib as { store: { refresh: () => Promise<void> } }).store.refresh();
    await settle();
    expect(cardOf()).toContain("ap-pic-phone");
    expect(cardOf()).toContain("blob:tile-photo");
  });

  it("makes a copy of a page for some of its devices and lists what now opens the copy", async () => {
    const t = tab();
    showTab(t, "all");
    await t.ready();
    const lib = (t.el.lib as { library: { pages: { id: string; name: string; kind: string; owners: string[] }[] } }).library;
    const entry = lib.pages.find((e) => e.id === PAGE1)!;
    t.call("openCopy", entry, [PHONE]);
    const form = t.el.copyForm as { owners: string[]; copyName: string };
    expect(form.owners).toEqual([PHONE]);
    expect(form.copyName).toBe("New Page 1 (copy)");
    let dialog = t.whole();
    expect(dialog).toContain("For which devices?");
    expect(dialog).toContain(COPY_WARNING_TEXT);
    expect(dialog).toContain("Watches");
    expect(dialog).toContain("Phones");
    // Every device ticked is no copy at all.
    t.el.copyForm = { ...(t.el.copyForm as object), owners: [JESSE, PHONE] };
    expect(t.whole()).toContain("Leave New Page 1 on at least one device.");
    t.el.copyForm = { ...(t.el.copyForm as object), owners: [PHONE] };
    await t.call("makeCopy");
    const sent = t.sentOf("library/fork_page");
    expect(sent).toEqual([expect.objectContaining({ item_id: PAGE1, owner_ids: [PHONE], name: "New Page 1 (copy)" })]);
    dialog = t.whole();
    expect(dialog).toContain("New Page 1 (copy) is on iPhone 15 Pro now. New Page 1 stays on the other devices.");
    expect(dialog).toContain("<li>iPhone 15 Pro: menu slot Up in Anywhere menu</li>");
    expect(dialog).toContain("Open the copy");
    const done = (t.el.copyForm as { done: { itemId: string } }).done;
    expect(t.home.lib.pages[done.itemId]?.owners).toEqual([PHONE]);
    expect(t.home.lib.pages[PAGE1]?.owners).toEqual([JESSE]);
  });

  it("says Make a copy needs a newer integration on one without it", async () => {
    const t = tab();
    showTab(t, "all");
    await t.ready();
    t.home.refuse.set("wrist_assistant/library/fork_page", { code: "unknown_command", message: "Unknown command." });
    const lib = (t.el.lib as { library: { pages: { id: string }[] } }).library;
    t.call("openCopy", lib.pages.find((e) => e.id === PAGE1)!, [PHONE]);
    await t.call("makeCopy");
    expect(t.whole()).toContain("Not copied. This version of the integration cannot make a copy yet. Update it first.");
  });

  it("New status page makes a status page in the library the same way", async () => {
    const t = tab("status_pages");
    showTab(t, "all");
    await t.ready();
    t.call("toggleNew");
    const form = t.el.newForm as { name: string; busy: boolean };
    expect(form.name).toMatch(/^New Page \d+$/);
    expect(t.whole()).toContain("<h2>New status page</h2>");
    t.el.newForm = { ...form, name: "Gates" };
    expect(t.whole()).toContain("Gates, a status page on no device yet. Tick a device any time.");
    await t.call("makeCard");
    const sent = t.sentOf("library/item/create");
    expect(sent).toHaveLength(1);
    expect(sent[0]!.kind).toBe("status_pages");
    const page = (sent[0]!.document as { statusPages: JsonObject[] }).statusPages[0]!;
    expect(page.name).toBe("Gates");
    expect(page.rows).toEqual([]);
    expect(t.library).toEqual([["status_pages", page.id]]);
  });

  it("locks every tick of a page no device has for anyone but an administrator", async () => {
    const t = tab("pages", false);
    showTab(t, "all");
    await t.ready();
    expect(t.whole()).toContain("Only an administrator can put this on a device.");
  });
});

describe("a focused device", () => {
  it("never sends someone to an administrator while its New page works", async () => {
    const t = tab("pages", false);
    showTab(t, JESSE);
    await t.ready();
    expect(t.whole()).not.toContain("Ask a Home Assistant administrator");
    expect(t.whole()).toContain("<span>New page</span>");
  });

  it("lists the device's pages in its order, each with a picture and Hide here in its column, then the rest dimmed", async () => {
    const t = tab();
    showTab(t, JESSE);
    await t.ready();
    const text = t.whole();
    expect(text).toContain("<b>Showing Jesse Apple Watch first</b>");
    expect(text).toContain("2 pages, in the order the watch shows them");
    expect(text).toContain("On Jesse Apple Watch");
    expect(text).toContain("Drag to order. The order is this watch's own.");
    expect(text).toContain(`class="bd-col on"`);
    // The focused pill, and its column numbering its ticks.
    expect(text).toContain("<span>Focused</span>");
    expect(text).toMatch(/bd-ord" title=Number 1 on Jesse Apple Watch>1</);
    expect(text).toMatch(/bd-ord" title=Number 2 on Jesse Apple Watch>2</);
    expect(text).toContain(`title=Hide here: keep Smart on Jesse Apple Watch without showing it`);
    expect(text).toContain(`title=Show New Page 1 on Jesse Apple Watch again`);
    expect(text).toContain("bd-eye hid");
    expect(text).toContain("lr-pic");
    expect(text).toContain(`draggable=true`);
    const smart = text.indexOf(`data-row=${SMART.toUpperCase()}`);
    expect(smart).toBeGreaterThan(0);
    expect(smart).toBeLessThan(text.indexOf(`data-row=${PAGE1.toUpperCase()}`));
    // The system page is the device's own, never a row.
    expect(text).not.toContain(`data-row=${SYSTEM.toUpperCase()}`);
    expect(text).toContain("Not on Jesse Apple Watch");
    expect(text).toContain("Tick Jesse Apple Watch to add one to the end of its order.");
    expect(text).toMatch(/class=bd-row dim/);
    expect(text).toContain(">Show every device<");
    // No Multi select on a focused device.
    expect(text).not.toContain("Multi select");
  });

  it("draws an iPhone's rows as the iPhone's pages, and offers its own screens but no Voice", async () => {
    const t = tab();
    t.el.onOpenScreen = () => undefined;
    showTab(t, PHONE);
    await t.ready();
    const text = t.whole();
    expect(text).toContain("lr-pic ph");
    expect(text).toContain("Also on this iPhone:");
    expect(text).toContain(">Settings<");
    expect(text).toContain(">Rooms<");
    expect(text).not.toContain(">Voice<");
  });

  it("saves Hide here on the device's own record, keeping its system page and every other page as loaded", async () => {
    const t = tab();
    showTab(t, JESSE);
    await t.ready();
    const loaded = ((t.home.held.get(`${JESSE}/pages`)!.document.pages) as JsonObject[]).map((p) => structuredClone(p));
    const device = { ownerId: JESSE, name: "Jesse Apple Watch", kind: "watch" };
    await t.call("changePicks", device, { id: SMART, hidden: true });
    const save = t.sentOf("watch_config/save").at(-1)!;
    expect(save).toMatchObject({ owner_watch_id: JESSE, kind: "pages", base_revision: 1 });
    const pages = (save.document as JsonObject).pages as JsonObject[];
    expect(pages.map((p) => p.id)).toEqual([SYSTEM, SMART, PAGE1.toUpperCase()]);
    expect(pages[1]!.isHidden).toBe(true);
    expect(pages[0]).toEqual(loaded[0]);
    expect(pages[2]).toEqual(loaded[2]);
    expect(pages[2]!.isHidden).toBe(true);
    // Home Assistant writes no link marks, and the panel adds none.
    for (const page of pages) expect(page).not.toHaveProperty("linkId");
    // The library is read again after it.
    expect(t.sentOf("library/summary").length).toBeGreaterThan(1);
  });

  it("saves a drag's order on the device's own record, and shows it until the read after", async () => {
    const t = tab();
    showTab(t, CHEN);
    await t.ready();
    const device = { ownerId: CHEN, name: "Chen Watch", kind: "watch" };
    const run = t.call<Promise<void>>("changePicks", device, { id: LIGHTS, before: CAMERA }, [CAMERA, LIGHTS]);
    expect((t.el.orderAsked as { ids: string[] }).ids).toEqual([LIGHTS, CAMERA]);
    await run;
    const save = t.sentOf("watch_config/save").at(-1)!;
    expect(((save.document as JsonObject).pages as JsonObject[]).map((p) => p.id)).toEqual([LIGHTS, CAMERA]);
    expect(t.el.orderAsked).toBeUndefined();
  });

  it("will not save Hide here while the device's page editor holds unsaved edits", async () => {
    const t = tab();
    showTab(t, CHEN);
    await t.ready();
    const { draft } = takeWatchPagesRecord(CHEN, t.home.held.get(`${CHEN}/pages`)!.document, 9);
    draft.apply({ ...draft.document, pages: [] });
    try {
      await t.call("changePicks", { ownerId: CHEN, name: "Chen Watch", kind: "watch" }, { id: LIGHTS, hidden: true });
      expect(t.sentOf("watch_config/save")).toEqual([]);
      expect(t.whole()).toContain("pages have unsaved edits. Save or discard them first.");
    } finally {
      forgetWatchPagesDraft(CHEN);
    }
  });

  it("shows no plan line on a focused device on the free plan: every page works there", async () => {
    const t = tab();
    t.home.held.get(`${CHEN}/pages`)!.multiple_pages = false;
    showTab(t, CHEN);
    await t.ready();
    t.call("willUpdate", new Map());
    await settle();
    expect(t.whole()).not.toContain("On the free plan");
    expect(t.whole()).not.toContain("free: not shown");
  });
});

describe("Multi select", () => {
  afterEach(resetLaterForTest);

  it("deletes the picked pages from the library after asking, then clears the complication taps that opened them", async () => {
    const t = tab();
    showTab(t, "all");
    await t.ready();
    t.home.complications.set(JESSE, [{ id: "c1", revision: 2, document: { id: "c1", name: "Door", openPageId: PAGE1 } }]);
    const lib = (t.el.lib as { library: { pages: { id: string }[] } }).library;
    t.call("startSelect");
    t.call("pick", lib.pages.find((e) => e.id === PAGE1), false);
    t.call("toggleAsk");
    const ask = t.whole();
    expect(ask).toContain("Delete 1 page?");
    expect(ask).toContain("It comes off Jesse Apple Watch and iPhone 15 Pro, with the tiles, menu slots and complication taps that open it.");
    // The old "Add to…" menu; a card's fold chip says "+ Add to a device".
    expect(ask).not.toContain("Add to…");
    await t.call("runDelete");
    // Hidden at once, with Undo; sent when the toast goes.
    expect(laterToast()).toEqual({ text: "Deleted New Page 1.", tone: "ok", undo: true });
    expect((t.el.lib as { library: { pages: { id: string }[] } }).library.pages.some((e) => e.id === PAGE1)).toBe(false);
    expect(t.sentOf("library/delete")).toEqual([]);
    sendLaterNow();
    // Hidden until it has landed and the library was read again.
    await vi.waitFor(() => expect(laterHidden().size).toBe(0));
    expect(laterToast()).toBeUndefined();
    expect(t.sentOf("library/delete")).toEqual([{ type: "wrist_assistant/library/delete", kind: "pages", item_id: PAGE1 }]);
    const tap = t.sentOf("complications/save").at(-1)!;
    expect(tap).toMatchObject({ owner_watch_id: JESSE, base_revision: 2 });
    expect((tap.document as Msg).openPageId).toBeUndefined();
    expect(t.home.lib.pages[PAGE1]).toBeUndefined();
  });

  it("gives every card and row its own Delete, which asks in place, then deletes with Undo", async () => {
    const t = tab();
    showCards(t);
    await t.ready();
    const lib = () => (t.el.lib as { library: { pages: { id: string; name: string }[] } }).library;
    expect(t.whole().split(`class=ap-del`).length - 1).toBe(lib().pages.length);
    t.el.itemAsk = PAGE1.toUpperCase();
    const ask = t.whole();
    expect(ask).toContain("<b>Delete New Page 1?</b> It comes off Jesse Apple Watch and iPhone 15 Pro");
    expect(ask).toContain(">Really delete<");
    expect(ask).not.toContain(">This device<");
    t.call("deleteEntries", [lib().pages.find((e) => e.id === PAGE1)]);
    expect(laterToast()?.text).toBe("Deleted New Page 1.");
    expect(lib().pages.some((e) => e.id === PAGE1)).toBe(false);
    expect(t.sentOf("library/delete")).toEqual([]);
    showTab(t, "all");
    expect(t.whole().split(`bd-act danger`).length - 1).toBe(lib().pages.length);
  });

  it("offers This device or Every device on a focused device that shares the page", async () => {
    const t = tab();
    showTab(t, JESSE);
    await t.ready();
    t.el.itemAsk = PAGE1.toUpperCase();
    const ask = t.whole();
    expect(ask).toContain(">This device<");
    expect(ask).toContain(">Every device<");
    t.el.itemAsk = LIGHTS.toUpperCase();
    expect(t.whole()).not.toContain(">This device<");
  });

  it("puts the picked pages back on Undo, and sends nothing", async () => {
    const t = tab();
    showTab(t, "all");
    await t.ready();
    const shown = () => (t.el.lib as { library: { pages: { id: string }[] } }).library.pages.map((e) => e.id);
    t.call("startSelect");
    t.call("pick", (t.el.lib as { library: { pages: { id: string }[] } }).library.pages.find((e) => e.id === PAGE1), false);
    await t.call("runDelete");
    expect(shown()).not.toContain(PAGE1);
    expect(undoLater()).toBe(true);
    expect(shown()).toContain(PAGE1);
    expect(t.sentOf("library/delete")).toEqual([]);
  });
});

describe("the Status pages tab", () => {
  it("draws a card per status page, a starter once for every device, with ticks and no Hide here", async () => {
    const t = tab("status_pages");
    showCards(t);
    await t.ready();
    const text = t.whole();
    expect(text).toContain("2 status pages in your home.");
    expect(text).toContain("1 row · starter");
    expect(text).toContain("Click a status page to edit it. Tick a device to put it there.");
    expect(text).not.toContain("Not linked");
    expect(text).not.toContain("<em>hidden</em>");
  });

  it("ticks a status page with the status_pages kind", async () => {
    const t = tab("status_pages");
    showTab(t, "all");
    await t.ready();
    const entry = (t.el.lib as { library: { statusPages: { id: string }[] } }).library.statusPages.find((e) => e.id === DOORS)!;
    await t.call("tick", entry, CHEN, true);
    expect(t.sentOf("library/pick").at(-1)).toEqual({ type: "wrist_assistant/library/pick", owner_id: CHEN, kind: "status_pages", item_id: DOORS, on: true });
  });

  it("lists a device's status pages with no Hide here, and opens one in the one editor", async () => {
    const t = tab("status_pages");
    showTab(t, JESSE);
    await t.ready();
    const text = t.whole();
    expect(text).toContain("2 rows");
    expect(text).not.toContain("Hide here");
    expect(text).not.toContain("bd-eye");
    expect(text).toContain("Every status page in your home is on Jesse Apple Watch.");
    const lib = (t.el.lib as { library: { statusPages: { id: string }[] } }).library;
    t.call("open", lib.statusPages.find((e) => e.id === STARTER));
    expect(t.opened).toHaveLength(0);
    expect(t.library.at(-1)).toEqual(["status_pages", STARTER, JESSE]);
  });

  it("drops what was picked and typed when told to list the other kind", async () => {
    const t = tab();
    showTab(t, "all");
    await t.ready();
    t.call("startSelect");
    t.call("setSearch", "light");
    t.el.kind = "status_pages";
    t.call("willUpdate", new Map([["kind", "pages"]]));
    expect(t.el.selecting).toBe(false);
    expect(t.el.search).toBe("");
  });
});

describe("a watch whose iPhone has not moved its pages here yet", () => {
  // The upgrade test: the integration is new, the iPhone app is not, so Home
  // Assistant holds no pages for a watch the old phone link set up.
  const OLD = "old-watch";
  const owners = [...OWNERS, { owner_watch_id: OLD, device_name: "Old Watch", device_kind: "watch", has_iphone: true }] as unknown as OwnerSummary[];

  function waitingTab(kind: "pages" | "status_pages" = "pages") {
    const home = fakeHome();
    return { home, ...standUp("wa-all-pages", home, { kind, owners }) };
  }

  it("says on the watch's own board that it waits for its iPhone, not that it has none", async () => {
    for (const kind of ["pages", "status_pages"] as const) {
      const t = waitingTab(kind);
      t.el.focusOwner = OLD;
      await t.ready();
      const many = kind === "pages" ? "pages" : "status pages";
      expect(t.whole()).toContain(waitingEmptyText(many, "Old Watch"));
      expect(t.whole()).not.toContain(`No ${many} on Old Watch yet.`);
    }
  });

  it("adds to an empty tab that the pages move here by themselves, and still offers New page", async () => {
    const t = waitingTab();
    t.home.lib.pages = {};
    for (const picks of Object.values(t.home.lib.picks)) picks.pages = [];
    await t.ready();
    const text = t.whole();
    expect(text).toContain(waitingLibraryText("pages"));
    expect(text).toContain("New page");
  });

  it("says nothing of an iPhone on a home where no watch waits for one", async () => {
    const home = fakeHome();
    home.lib.pages = {};
    for (const picks of Object.values(home.lib.picks)) picks.pages = [];
    const t = standUp("wa-all-pages", home, { kind: "pages" });
    await t.ready();
    expect(t.whole()).not.toContain(waitingLibraryText("pages"));
    expect(t.whole()).toContain("New page");
  });
});
