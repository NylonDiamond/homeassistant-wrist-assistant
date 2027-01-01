// The Library's Pages and Status pages against a stand-in Home Assistant: the
// element reads the library once, draws a card per item with the devices it is
// on, or Who has what (a row per item, a column per device), ticks a page on
// or off a device, opens it in the one editor, sends New page to a device's
// own page, and deletes from the library. New page's form is
// `new-page-flow.test.ts`.

import { afterEach, describe, expect, it, vi } from "vitest";


import { laterHidden, laterToast, resetLaterForTest, sendLaterNow, undoLater } from "../src/delete-later.js";

import "../src/watch-pages/all-pages.js";
import { pageCrop, resetPagesListForTest } from "../src/watch-pages/all-pages.js";
import type { UntickAsk } from "../src/watch-pages/library-editing-io.js";
import { forgetWatchPagesDraft, keptWatchPagesSelection, takeWatchPagesRecord } from "../src/watch-pages/kept.js";
import type { JsonObject } from "../src/watch-pages/model.js";
import { askNewPageOn, resetDeviceTabsForTest } from "../src/library/device-tabs.js";
import { CAMERA, CHEN, CHEN_MENU, DOORS, JESSE, LIGHTS, LONELY, PAGE1, PHONE, STARTER } from "./library-fixture.js";
import { type Msg, OWNERS, PAGE1_PHONE, fakeHome, kindSummary, press, settle, standUp } from "./library-tab-fake.js";
import type { LibrarySummary } from "../src/library/client.js";
import type { OwnerSummary } from "../src/ha-api.js";
import { waitingLibraryText } from "../src/watch-pages/devices.js";
import { WAIT_FOR_IPHONE_TEXT } from "../src/watch-settings.js";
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

/** Who has what. */
function showBoard(t: ReturnType<typeof tab>) {
  t.call("setView", "board");
}

function showCards(t: ReturnType<typeof tab>) {
  t.call("setView", "cards");
}

/** One card, from its key to the next one's. */
function cardOf(text: string, id: string): string {
  const from = text.slice(text.indexOf(`data-card=${id.toUpperCase()}`));
  const end = from.indexOf(`role="listitem"`);
  return end < 0 ? from : from.slice(0, end);
}

/** The cards shown, by their keys, in order. */
function cardKeys(text: string): string[] {
  return [...text.matchAll(/data-card=([0-9A-Fa-f-]+)/g)].map((m) => m[1]!.toUpperCase());
}

afterEach(() => {
  resetDeviceTabsForTest();
  resetPagesListForTest();
  try {
    window.localStorage.clear();
  } catch {
    /* No storage here. */
  }
});

describe("the Pages tab", () => {
  it("draws Who has what: a row per page, a column per device, a box where the page is", async () => {
    const t = tab();
    const went: string[] = [];
    t.el.onDevice = (o: string) => went.push(o);
    showBoard(t);
    await t.ready();
    const text = t.whole();
    expect(text).toContain(`<table class="bd `);
    expect(text.split(`<tr class=bd-row `).length - 1).toBe(5);
    expect(text).toContain(`aria-pressed=true`);
    expect(text).toContain("Jesse Apple Watch. See Jesse Apple Watch's pages in its order, and drag to change it");
    for (const gone of ["pk-tab", ">Device<", "Link", "Not linked", "Same as", "draggable=true"]) expect(text).not.toContain(gone);
    press(t.call("render"), "See Chen Watch's pages");
    expect(went).toEqual([CHEN]);
  });

  it("has Multi select in the ··· by the switches", async () => {
    const t = tab();
    showCards(t);
    await t.ready();
    expect(cardKeys(t.whole())).toHaveLength(5);
    expect(t.whole()).not.toContain("Multi select");
    t.el.moreOpen = true;
    expect(t.whole()).toContain("Multi select");
  });

  it("lists the pages on no device by themselves", async () => {
    const t = tab();
    showCards(t);
    await t.ready();
    expect(t.whole()).toMatch(/data-page-kind=none aria-pressed=false[^]*?Not on a device<small>1</);
    t.call("pickFilter", "none");
    expect(t.whole()).toMatch(/data-page-kind=none aria-pressed=true/);
    expect(cardKeys(t.whole())).toEqual([LONELY.toUpperCase()]);
    t.call("pickFilter", "all");
    expect(cardKeys(t.whole())).toHaveLength(5);
  });

  it("follows the search in the top bar, its counts too", async () => {
    const t = tab();
    showCards(t);
    await t.ready();
    t.el.searchText = "light";
    expect(cardKeys(t.whole())).toEqual([LIGHTS.toUpperCase()]);
    expect(t.whole()).toMatch(/data-page-kind=all[^]*?All<small>1</);
  });

  it("keeps Multi select's picks to what the search shows", async () => {
    const t = tab();
    showCards(t);
    await t.ready();
    t.call("startSelect");
    const lonely = (t.el.lib as { library: { pages: { id: string; name: string }[] } }).library.pages.find((e) => e.id === LONELY)!;
    t.call("pick", lonely, false);
    expect((t.el.selected as Set<string>).size).toBe(1);
    t.el.searchText = "light";
    t.call("willUpdate", new Map([["searchText", ""]]));
    expect((t.el.selected as Set<string>).size).toBe(0);
  });

  it("says a box's write in the Undo toast, with no Saved beside the head", async () => {
    const t = tab();
    showBoard(t);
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
    expect(text.split(`class="ap-card `).length - 1).toBe(5);
    // A card says in words where its page is.
    expect(cardOf(text, PAGE1)).toContain(`<span class="ap-on-t">2 devices</span>`);
    expect(cardOf(text, LIGHTS)).toContain(`<span class="ap-on-t">Chen Watch</span>`);
    expect(cardOf(text, LONELY)).toContain(`<span class="ap-on-t">Not on a device</span>`);
    expect(text).not.toContain("md-row");
    // Pressed, the words open a box per device.
    t.el.devicesOpen = PAGE1.toUpperCase();
    const open = cardOf(t.whole(), PAGE1);
    expect(open).toContain("Which devices show this page?");
    expect(open).toContain(`class="md-row on `);
    expect(open).toMatch(/class="md-row  " role="checkbox"\s*aria-checked=false/);
    expect(open).toContain(`<small class="md-side">hidden</small>`);
    for (const gone of ["ap-dev-open", ">Devices<", "Link", "Not linked", "Same as", "Add to…", "Remove from…", "Add all"]) expect(text).not.toContain(gone);
  });

  it("counts the tiles a watch skips on a page's ticked watch chips, never an unticked watch's or the iPhone's", async () => {
    const t = tab();
    const map = { id: "m", entityId: "map.C3A0E000-0000-4000-8000-0000000000B7", gridCol: 0, gridRow: 0, colSpan: 12, rowSpan: 4 };
    const web = { id: "w", entityId: "web.C3A0E000-0000-4000-8000-0000000000B8", customLabel: "Garden", gridCol: 0, gridRow: 4, colSpan: 6, rowSpan: 4 };
    const item = t.home.lib.pages[PAGE1]!.item;
    item.items = [...(item.items as unknown[]), map, web] as typeof item.items;
    showBoard(t);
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
    showBoard(t);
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
    showBoard(t);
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
    showBoard(t);
    await t.ready();
    t.home.held.get(`${JESSE}/pages`)!.multiple_pages = false;
    const entry = (t.el.lib as { library: { pages: { id: string }[] } }).library.pages.find((e) => e.id === CAMERA)!;
    await t.call("tick", entry, JESSE, true);
    await settle();
    expect(t.whole()).toContain(`lt-note ok" role="status">On the free plan, Jesse Apple Watch shows a small Get Pro mark on every page after the first, in the apps.`);
  });

  it("shows a refused tick on its card in plain words", async () => {
    const t = tab();
    showBoard(t);
    await t.ready();
    t.home.refuse.set("wrist_assistant/library/pick", { code: "awaiting_move", message: "awaiting" });
    const entry = (t.el.lib as { library: { pages: { id: string }[] } }).library.pages.find((e) => e.id === LIGHTS)!;
    await t.call("tick", entry, PHONE, true);
    expect(t.whole()).toMatch(/lt-note" role="alert">[^<]*Try again after that\./);
  });

  it("locks an untick on a device whose page editor holds unsaved edits", async () => {
    const t = tab();
    showBoard(t);
    await t.ready();
    const { draft } = takeWatchPagesRecord(CHEN, t.home.held.get(`${CHEN}/pages`)!.document, 9);
    draft.apply({ ...draft.document, pages: [] });
    try {
      expect(t.whole()).toContain("Chen Watch's pages have unsaved edits.");
    } finally {
      forgetWatchPagesDraft(CHEN);
    }
  });

  it("opens every page in the one editor, the library's, whichever devices have it", async () => {
    const t = tab();
    showBoard(t);
    await t.ready();
    const lib = (t.el.lib as { library: { pages: { id: string }[] } }).library;
    t.call("open", lib.pages.find((e) => e.id === PAGE1));
    t.call("open", lib.pages.find((e) => e.id === LONELY));
    expect(t.opened).toHaveLength(0);
    expect(t.library).toEqual([["pages", PAGE1], ["pages", LONELY]]);
    expect(keptWatchPagesSelection(JESSE).pageId).toBeUndefined();
    expect(t.whole()).not.toContain(" in the library");
  });

  it("New page asks for which device, and goes to that device's own page", async () => {
    for (const admin of [true, false]) {
      const t = tab("pages", admin);
      const went: string[] = [];
      t.el.onNewPage = (o: string) => went.push(o);
      showCards(t);
      await t.ready();
      expect(t.whole()).toMatch(/class="lt-new "[^>]*>[^]*?<span>New page</);
      expect(t.whole()).not.toContain("For which device?");
      t.call("toggleNew");
      const asked = t.whole().slice(t.whole().indexOf("<p>For which device?</p>"));
      for (const name of ["Chen Watch", "Jesse Apple Watch", "iPhone 15 Pro"]) expect(asked).toContain(name);
      t.call("newPageHere", { ownerId: JESSE, name: "Jesse Apple Watch", kind: "watch" });
      expect(went).toEqual([JESSE]);
      expect(t.whole()).not.toContain("For which device?");
      expect(t.sentOf("library/item/create")).toEqual([]);
      // With one device there is nothing to ask.
      t.el.owners = [OWNERS[0]!];
      t.call("toggleNew");
      expect(went).toEqual([JESSE, CHEN]);
    }
  });

  it("gives each page its own kind's picture, with no line about screens, watch or iPhone", async () => {
    const t = tab("pages", true, kindSummary());
    showBoard(t);
    await t.ready();
    const row = (id: string) => {
      const board = t.whole();
      const from = board.slice(board.indexOf(`data-row=${id.toUpperCase()}`));
      return from.slice(0, from.indexOf("</th>"));
    };
    for (const [id, kind] of [[PAGE1_PHONE, "iphone"], [PAGE1, "watch"], [LIGHTS, "watch"]] as const) {
      t.call("pickFilter", kind);
      showBoard(t);
      expect(row(id), id).toContain("tile");
      expect(row(id).split("lr-pic").length - 1, id).toBe(1);
      for (const gone of ["arranged differently", "Watch only", "Phone only", "off on the"]) expect(row(id)).not.toContain(gone);
      showCards(t);
      if (kind === "iphone") expect(cardOf(t.whole(), id)).toContain("ap-pic-phone");
      else expect(cardOf(t.whole(), id)).not.toContain("ap-pic-phone");
    }
  });

  it("draws a tile's icon photo on a watch page's card and on an iPhone page's", async () => {
    const t = tab();
    const page = t.home.lib.pages[PAGE1]!.item as unknown as { items: { iconPhotoId?: string }[] };
    page.items[0]!.iconPhotoId = "photo-1";
    showBoard(t);
    await t.ready();
    const photos = t.el.photos as { url: (id: string) => string | undefined; size: (id: string) => { width: number; height: number } | undefined };
    photos.url = (id) => (id === "photo-1" ? "blob:tile-photo" : undefined);
    photos.size = (id) => (id === "photo-1" ? { width: 100, height: 100 } : undefined);
    showCards(t);
    expect(cardOf(t.whole(), PAGE1)).not.toContain("ap-pic-phone");
    expect(cardOf(t.whole(), PAGE1)).toContain("blob:tile-photo");
    t.home.lib.pages[PAGE1]!.device_kind = "iphone";
    await (t.el.lib as { store: { refresh: () => Promise<void> } }).store.refresh();
    await settle();
    expect(cardOf(t.whole(), PAGE1)).toContain("ap-pic-phone");
    expect(cardOf(t.whole(), PAGE1)).toContain("blob:tile-photo");
  });

  it("makes a copy of a page for some of its devices and lists what now opens the copy", async () => {
    const t = tab();
    showBoard(t);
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
    showBoard(t);
    await t.ready();
    t.home.refuse.set("wrist_assistant/library/fork_page", { code: "unknown_command", message: "Unknown command." });
    const lib = (t.el.lib as { library: { pages: { id: string }[] } }).library;
    t.call("openCopy", lib.pages.find((e) => e.id === PAGE1)!, [PHONE]);
    await t.call("makeCopy");
    expect(t.whole()).toContain("Not copied. This version of the integration cannot make a copy yet. Update it first.");
  });

  it("New status page makes a status page in the library the same way", async () => {
    const t = tab("status_pages");
    showBoard(t);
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

  it("New status page is made at once on a device for anyone else, or where its page asked for it", async () => {
    const t = tab("status_pages", false);
    showCards(t);
    await t.ready();
    t.call("toggleNew");
    expect(t.whole()).toContain("<p>For which device?</p>");
    expect(t.el.newForm).toBeUndefined();
    askNewPageOn(CHEN, "status_pages");
    t.call("willUpdate", new Map());
    await settle();
    const saved = t.sentOf("watch_config/save").at(-1)!;
    expect(saved).toMatchObject({ owner_watch_id: CHEN, kind: "status_pages" });
    const added = (saved.document as { statusPages: JsonObject[] }).statusPages.at(-1)!;
    expect(added.name).toMatch(/^New Page/);
    expect(t.library.at(-1)).toEqual(["status_pages", added.id, CHEN]);
  });

  it("locks every tick of a page no device has for anyone but an administrator", async () => {
    const t = tab("pages", false);
    showBoard(t);
    await t.ready();
    expect(t.whole()).toContain("Only an administrator can put this on a device.");
  });
});

describe("Multi select", () => {
  afterEach(resetLaterForTest);

  it("deletes the picked pages from the library after asking, then clears the complication taps that opened them", async () => {
    const t = tab();
    showBoard(t);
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

  it("gives every card's ··· and every row its own Delete, which asks in place, then deletes with Undo", async () => {
    const t = tab();
    showCards(t);
    await t.ready();
    const lib = () => (t.el.lib as { library: { pages: { id: string; name: string }[] } }).library;
    for (const page of lib().pages) {
      t.el.cardMenu = page.id.toUpperCase();
      expect(cardOf(t.whole(), page.id)).toContain("Delete…");
    }
    t.el.cardMenu = undefined;
    t.el.itemAsk = PAGE1.toUpperCase();
    const ask = t.whole();
    expect(ask).toContain("<b>Delete New Page 1?</b> It comes off Jesse Apple Watch and iPhone 15 Pro");
    expect(ask).toContain(">Really delete<");
    t.call("deleteEntries", [lib().pages.find((e) => e.id === PAGE1)]);
    expect(laterToast()?.text).toBe("Deleted New Page 1.");
    expect(lib().pages.some((e) => e.id === PAGE1)).toBe(false);
    expect(t.sentOf("library/delete")).toEqual([]);
    showBoard(t);
    expect(t.whole().split(`bd-act danger`).length - 1).toBe(lib().pages.length);
  });

  it("puts the picked pages back on Undo, and sends nothing", async () => {
    const t = tab();
    showBoard(t);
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
    expect(cardKeys(text)).toHaveLength(2);
    expect(text).toContain("1 row · starter");
    expect(text).not.toContain("Not linked");
    expect(text).not.toContain("<em>hidden</em>");
  });

  it("ticks a status page with the status_pages kind", async () => {
    const t = tab("status_pages");
    showBoard(t);
    await t.ready();
    const entry = (t.el.lib as { library: { statusPages: { id: string }[] } }).library.statusPages.find((e) => e.id === DOORS)!;
    await t.call("tick", entry, CHEN, true);
    expect(t.sentOf("library/pick").at(-1)).toEqual({ type: "wrist_assistant/library/pick", owner_id: CHEN, kind: "status_pages", item_id: DOORS, on: true });
  });

  it("opens a status page in the one editor", async () => {
    const t = tab("status_pages");
    showBoard(t);
    await t.ready();
    const lib = (t.el.lib as { library: { statusPages: { id: string }[] } }).library;
    t.call("open", lib.statusPages.find((e) => e.id === STARTER));
    expect(t.opened).toHaveLength(0);
    expect(t.library.at(-1)).toEqual(["status_pages", STARTER]);
  });

  it("drops what was picked when told to list the other kind", async () => {
    const t = tab();
    showBoard(t);
    await t.ready();
    t.call("startSelect");
    t.el.kind = "status_pages";
    t.call("willUpdate", new Map([["kind", "pages"]]));
    expect(t.el.selecting).toBe(false);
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

  it("gives the watch no box on the board, and says why in its column's head", async () => {
    for (const kind of ["pages", "status_pages"] as const) {
      const t = waitingTab(kind);
      t.call("setView", "board");
      await t.ready();
      expect(t.whole()).toContain("Old Watch");
      expect(t.whole()).toContain(WAIT_FOR_IPHONE_TEXT);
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
