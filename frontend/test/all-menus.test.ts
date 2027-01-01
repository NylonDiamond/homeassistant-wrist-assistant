// The Library's Menus, drawn from the library: one card per menu with its
// name, its slots, its picture and the devices that use it, or Who has what (a
// row per menu in two sections, a round dot per device); a dot or a tick moves
// that device onto the menu. New menu makes a menu no device uses, the app's
// own for its kind, and moves no device; asked for on a device's page it is
// that device's first of its kind. A menu no device uses can be deleted. Plus
// the menu editor's ask that opens it on one menu.

import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { laterHidden, laterToast, resetLaterForTest, sendLaterNow, undoLater } from "../src/delete-later.js";

import { libraryOf, type LibraryMenu } from "../src/library/model.js";
import { askNewPageOn, newPageAsked, pickShelf, resetDeviceTabsForTest } from "../src/library/device-tabs.js";
import "../src/watch-menus/all-menus.js";
import {
  MENU_SECTION_TITLES,
  MENUS_BOARD_HINT,
  MENUS_WAIT_TEXT,
  menuDetail,
  menuSections,
  menusEmptyText,
  menusWaitText,
  newMenuAdminText,
  makeFirstMenuText,
  menuInUseText,
  newMenuMadeText,
  newMenuName,
  newMenuSections,
  newMenuText,
  openMenuDevice,
  shownMenus,
} from "../src/watch-menus/all-menus-model.js";
import { type MenusDocument, watchMenusDefaults } from "../src/watch-menus/model.js";
import { WAIT_FOR_UPDATE_TEXT } from "../src/watch-settings.js";
import { CHEN, CHEN_MENU, DEVICES, HOME_MENU, JESSE, PHONE, QUICK, SPARE, summary } from "./library-fixture.js";
import { fakeHome, press, standUp } from "./library-tab-fake.js";

const DEFAULTS = JSON.parse(readFileSync(join(__dirname, "fixtures-menus", "01-defaults.json"), "utf8")) as MenusDocument;
const lib = () => libraryOf(summary());
const menu = (id: string) => lib().menus.find((m) => m.id === id)!;
const [, JESSE_D, PHONE_D] = DEVICES as [typeof DEVICES[0], typeof DEVICES[0], typeof DEVICES[0]];

describe("the Menus tab's cards", () => {
  it("are one per library menu, each with its name, in two sections, Anywhere menus first", () => {
    const sections = menuSections(shownMenus(lib()));
    expect(sections.map((s) => [MENU_SECTION_TITLES[s.unit], s.menus.map((m) => m.name)])).toEqual([
      ["Anywhere menus", ["Home menu", "Chen's menu"]],
      ["Entity quick menus", ["Entity quick menu", "Entity quick menu"]],
    ]);
  });

  it("keep both sections when one has no menu", () => {
    // "chen" finds Chen's menu by name, and the Entity quick menu Chen Watch uses.
    expect(menuSections(shownMenus(lib(), "chen", DEVICES)).map((s) => s.menus.map((m) => m.id))).toEqual([[CHEN_MENU], [QUICK]]);
    expect(menuSections(shownMenus(lib(), "home")).map((s) => s.menus.length)).toEqual([1, 0]);
    expect(menuSections([]).map((s) => s.unit)).toEqual(["anywhere", "entity"]);
  });

  it("count their slots as the editor's Menus row does", () => {
    expect(menuDetail(menu(HOME_MENU))).toBe("0 slots");
    const full: LibraryMenu = { ...menu(HOME_MENU), sections: { quickAction: DEFAULTS.quickAction } };
    expect(menuDetail(full)).toMatch(/^\d+ slots$/);
  });

  it("are found by the menu's name or a device that uses it", () => {
    expect(shownMenus(lib(), "home").map((m) => m.id)).toEqual([HOME_MENU]);
    expect(shownMenus(lib(), "iphone 15", DEVICES).map((m) => m.id)).toEqual([HOME_MENU, QUICK]);
  });

  it("draw their picture for the first watch that uses the menu, else the first device", () => {
    expect(openMenuDevice(menu(HOME_MENU), DEVICES)?.ownerId).toBe(JESSE);
    expect(openMenuDevice(menu(SPARE), DEVICES)).toBeUndefined();
  });
});


describe("New menu", () => {
  it("offers a name not taken yet for the kind of menu", () => {
    expect(newMenuName(lib(), "anywhere")).toBe("New menu");
    expect(newMenuName(lib(), "entity")).toBe("New quick menu");
    const withNew = summary();
    withNew.menus["X"] = { name: "New quick menu", kind: "entity", sections: {}, owners: [] };
    expect(newMenuName(libraryOf(withNew), "entity")).toBe("New quick menu 2");
  });

  it("starts as the app's own menu for the unit, exactly the keys a menus document holds for it", () => {
    const defaults = watchMenusDefaults();
    const anywhere = newMenuSections("anywhere");
    expect(Object.keys(anywhere).sort()).toEqual(["pageSwitcher", "quickAction"]);
    expect(anywhere.quickAction).toEqual(defaults.quickAction);
    expect(anywhere.pageSwitcher).toEqual(defaults.pageSwitcher);
    expect(newMenuSections("entity")).toEqual({ entityRadial: defaults.entityRadial });
    // A fresh copy each time, never the table itself.
    expect(newMenuSections("entity").entityRadial).not.toBe(newMenuSections("entity").entityRadial);
    // A key the defaults lack is left out, never sent empty.
    expect(newMenuSections("anywhere", { schemaVersion: 1, quickAction: { slots: [] } })).toEqual({ quickAction: { slots: [] } });
  });

  it("says no device uses it until one is ticked", () => {
    expect(newMenuText("entity")).toBe("It starts as the app's own Entity quick menu, on no device yet.");
    expect(newMenuMadeText("Kitchen menu")).toBe("Made Kitchen menu, on no device yet. Pick a device for it any time.");
  });
});

describe("the tab's words", () => {
  it("count the menus in the home and say what a device uses", () => {
    expect(MENUS_BOARD_HINT).toBe("Each device uses one of each kind. Untick one to go back to the standard menu.");
    expect(menusEmptyText([], "")).toBe("No watch or phone has connected yet. Pair one on the Devices tab.");
    expect(menusEmptyText(DEVICES, "zz")).toBe("No menu or device has that name.");
    // A watch still waiting for its iPhone: its menus are on their way.
    expect(menusEmptyText(DEVICES, "")).toBe("None yet.");
    // Someone who is not an administrator reads how, with no hover to find it.
    expect(menusEmptyText(DEVICES, "", false, makeFirstMenuText(false))).toBe("None yet. Open your watch or phone under Devices, then use New menu to make its first one.");
    expect(menusEmptyText(DEVICES, "", false, makeFirstMenuText(true))).toBe("None yet. Use New menu to make one.");
    expect(menusEmptyText(DEVICES, "", true)).toBe("None yet. Update HouseLit on your iPhone and open it once. Its menus move here by themselves.");
    expect(menusEmptyText(DEVICES, "", true)).not.toMatch(/[–—]| - /);
    // A waiting watch still on 3.0: its iPhone moves nothing until 3.2.
    const old = { ...JESSE_D, appVersion: "3.0.1" };
    const withOld = [DEVICES[0]!, old, PHONE_D];
    expect(menusEmptyText(withOld, "", new Set([old.ownerId])))
      .toBe("None yet. Needs HouseLit 3.2 or later. Once your iPhone has it, open the app once and its menus move here by themselves.");
    expect(menusEmptyText(withOld, "", new Set([DEVICES[0]!.ownerId]))).toBe(menusEmptyText(DEVICES, "", true));
    expect(menusWaitText("3.0.1")).toBe(`${WAIT_FOR_UPDATE_TEXT} Its menus can change after that.`);
    expect(menusWaitText("3.2.0")).toBe(MENUS_WAIT_TEXT);
  });
});

describe("the Menus tab", () => {
  afterEach(() => {
    resetLaterForTest();
    resetDeviceTabsForTest();
  });

  function tab(admin = true) {
    const home = fakeHome(admin);
    const opened: [string, string][] = [];
    const library: (string | [string, string])[] = [];
    const t = standUp("wa-all-menus", home, {
      onOpen: (o: string, k: string) => opened.push([o, k]),
      onOpenLibrary: (id: string, from?: string) => library.push(from === undefined ? id : [id, from]),
    });
    const sentOf = (type: string) => home.sent.filter((m) => m.type === `wrist_assistant/${type}`);
    const libNow = () => (t.el.lib as { library: { menus: LibraryMenu[] } }).library;
    return { ...t, home, opened, library, sentOf, libNow };
  }

  /** Pictures or Who has what. The choice is kept across tests, as in the
   * panel. */
  function show(t: ReturnType<typeof tab>, view: "board" | "cards" = "cards") {
    t.call("setView", view);
  }

  const cardIds = (text: string) => [...text.matchAll(/data-card=([0-9A-Fa-f-]+)/g)].map((m) => m[1]);

  /** One card, from its key to the next one's. */
  const cardOf = (text: string, id: string) => {
    const from = text.slice(text.indexOf(`data-card=${id}`));
    const end = from.indexOf(`role="listitem"`);
    return end < 0 ? from : from.slice(0, end);
  };

  /** New menu pressed on a device's own page, which opens this list. */
  function askOn(t: ReturnType<typeof tab>, owner: string) {
    askNewPageOn(owner, "menus");
    t.call("updated");
  }

  it("draws Who has what: a row per menu in two sections, a round dot per device, and Delete on every row", async () => {
    const t = tab();
    show(t, "board");
    await t.ready();
    const text = t.whole();
    expect(text).toContain(`<table class="bd `);
    expect(text.split(`<tr class=bd-row `).length - 1).toBe(4);
    expect(text).toContain("Anywhere menus");
    expect(text).toContain("Entity quick menus");
    expect(text).toContain(MENUS_BOARD_HINT);
    expect(text).toMatch(/bd-box ticked/);
    expect(text).not.toMatch(/bd-box ticked rd/);
    // A dot not taken says which menu it replaces there.
    expect(text).toContain("Use this menu on Chen Watch. Replaces Chen's menu there.");
    expect(text.split(`aria-label=Delete `).length - 1).toBe(4);
    for (const gone of ["pk-tab", ">Device<", "Link", "Same as"]) expect(text).not.toContain(gone);
  });

  it("lists every menu, or the ones no device uses, and counts what the search leaves", async () => {
    const t = tab();
    show(t);
    await t.ready();
    expect(cardIds(t.whole())).toHaveLength(4);
    expect(t.whole()).toMatch(/aria-pressed=true[^>]*>All<small>4</);
    expect(t.whole()).toMatch(/aria-pressed=false[^>]*>Not on a device<small>1</);
    pickShelf("menus", true);
    expect(cardIds(t.whole())).toEqual([SPARE]);
    pickShelf("menus", false);
    t.el.searchText = "chen";
    expect(cardIds(t.whole())).toEqual([CHEN_MENU, QUICK]);
    expect(t.whole()).toMatch(/>All<small>2</);
    t.el.searchText = "zz";
    expect(t.whole()).toContain("No menu or device has that name.");
  });

  it("opens a device's own page from its column's head", async () => {
    const t = tab();
    const went: string[] = [];
    t.el.onDevice = (o: string) => went.push(o);
    show(t, "board");
    await t.ready();
    expect(t.whole()).toContain("See the menus Chen Watch uses");
    press(t.call("render"), "See the menus Chen Watch uses");
    expect(went).toEqual([CHEN]);
  });

  it("draws a card per menu in two groups, with its name, its slots and the devices that use it", async () => {
    const t = tab();
    show(t);
    await t.ready();
    const text = t.whole();
    expect(text).toMatch(/Anywhere menus <small>2<\/small><em>open on any screen</);
    expect(text).toMatch(/Entity quick menus <small>2<\/small><em>open over a tile</);
    expect(text).toContain(`<b class="ap-name">Home menu</b><small class="ap-detail">0 slots</small>`);
    expect(cardOf(text, CHEN_MENU)).toContain(`<span class="ap-on-t">Chen Watch</span>`);
    expect(cardOf(text, HOME_MENU)).toContain(`<span class="ap-on-t">2 devices</span>`);
    expect(cardOf(text, SPARE)).toContain(`<span class="ap-on-t">Not on a device</span>`);
    // Pressed, the words open the list, a box per device.
    expect(text).not.toContain("md-row");
    t.el.devicesOpen = HOME_MENU;
    expect(cardOf(t.whole(), HOME_MENU)).toContain("md-row");
    expect(cardOf(t.whole(), CHEN_MENU)).not.toContain("md-row");
  });

  it("keeps Open, Duplicate and Delete in a card's ···, and Duplicate only for a shared menu", async () => {
    const t = tab();
    show(t);
    await t.ready();
    expect(t.whole()).not.toContain("ap-more-pop");
    t.el.cardMenu = HOME_MENU;
    const shared = cardOf(t.whole(), HOME_MENU);
    for (const item of ["Open", "Duplicate for Jesse Apple Watch", "Duplicate for iPhone 15 Pro", "Delete…"]) expect(shared).toContain(item);
    t.el.cardMenu = SPARE;
    expect(cardOf(t.whole(), SPARE)).toContain("Delete…");
    expect(cardOf(t.whole(), SPARE)).not.toContain("Duplicate");
  });

  it("asks before a delete, and says how to free a menu a device uses", async () => {
    const t = tab();
    show(t);
    await t.ready();
    t.el.deleteAsk = SPARE;
    expect(t.whole()).toContain("It is on no device yet. You can undo it for 10 seconds after.");
    expect(t.whole()).toContain(">Really delete<");
    t.el.deleteAsk = HOME_MENU;
    const busy = t.whole();
    expect(busy).toContain("Home menu is in use.");
    expect(busy).toMatch(/uses? it\. To delete it, pick another menu for (that device|each of them) first\./);
    expect(busy).not.toContain(">Really delete<");
    expect(busy).toContain(">Close<");
    expect(menuInUseText(["Chen Watch"])).toBe("Chen Watch uses it. To delete it, pick another menu for that device first.");
    expect(menuInUseText(["A", "B"])).toBe("A and B use it. To delete it, pick another menu for each of them first.");
  });

  it("moves a device onto a menu with a tick, with item_id and its unit", async () => {
    const t = tab();
    show(t);
    await t.ready();
    t.call("use", t.libNow().menus.find((m) => m.id === HOME_MENU), CHEN);
    await t.lib.store?.refresh();
    expect(t.sentOf("library/pick").at(-1)).toEqual({ type: "wrist_assistant/library/pick", owner_id: CHEN, kind: "menus", unit: "anywhere", item_id: HOME_MENU });
    expect(t.home.lib.menus[HOME_MENU]!.owners).toContain(CHEN);
    // No menus record is ever saved for a tick.
    expect(t.sentOf("watch_config/save")).toEqual([]);
  });

  it("opens every menu in the one editor, the library's, whichever devices use it", async () => {
    const t = tab();
    show(t);
    await t.ready();
    t.call("open", t.libNow().menus.find((m) => m.id === QUICK));
    t.call("open", t.libNow().menus.find((m) => m.id === SPARE));
    expect(t.opened).toHaveLength(0);
    expect(t.library).toEqual([QUICK, SPARE]);
  });

  it("has one New menu, in the tab's head, and none in the sections", async () => {
    const t = tab();
    show(t);
    await t.ready();
    const text = t.whole();
    expect(text.split("<span>New menu</span>").length - 1).toBe(1);
    const head = text.slice(text.indexOf(`<div class="ap-head">`), text.indexOf(`class="am-surface`));
    expect(head).toContain("<span>New menu</span>");
  });

  it("makes a menu no device uses with library/menus/create, and moves no device", async () => {
    const t = tab();
    show(t);
    await t.ready();
    const before = structuredClone(t.home.lib.picks);
    t.call("toggleNew");
    // The New complication dialog's shape: a name, then which kind of menu.
    // The cards pick the kind of menu, never a device.
    const whole = t.whole();
    const dialog = whole.slice(whole.indexOf(`<dialog class="new-dialog lib-new"`), whole.indexOf("</dialog>"));
    expect(dialog).toContain("<h2>New menu</h2>");
    expect(dialog).toContain("Which kind");
    expect(dialog).toMatch(/shape-card lib-new-card on"[\s\S]*Anywhere menu/);
    expect(dialog).toMatch(/shape-card lib-new-card "[\s\S]*Entity quick menu/);
    expect(dialog).toContain("New menu, an Anywhere menu on no device yet. Tick a device any time.");
    expect(dialog).not.toContain("Chen Watch");
    t.call("setNewUnit", t.el.newForm, "entity");
    expect((t.el.newForm as { name: string }).name).toBe("New quick menu");
    expect(t.whole()).toContain("New quick menu, an Entity quick menu on no device yet.");
    t.el.newForm = { ...(t.el.newForm as object), name: "  Kitchen menu " };
    await t.call("makeMenu");
    expect(t.sentOf("library/menus/create")).toEqual([{
      type: "wrist_assistant/library/menus/create", unit: "entity", name: "Kitchen menu", sections: { entityRadial: watchMenusDefaults().entityRadial },
    }]);
    // Nothing else is written: no copy, no record saved, no tick.
    expect(t.sentOf("library/menus/copy")).toEqual([]);
    expect(t.sentOf("watch_config/save")).toEqual([]);
    expect(t.sentOf("library/pick")).toEqual([]);
    expect(t.home.lib.picks).toEqual(before);
    const made = Object.entries(t.home.lib.menus).find(([, m]) => m.name === "Kitchen menu")!;
    expect(made[1].owners).toEqual([]);
    expect(t.el.newForm).toBeUndefined();
    // Straight into the new menu, in the library, with no note left behind.
    expect(t.library).toEqual([made[0]]);
    const text = t.whole();
    expect(text).not.toContain("Made Kitchen menu.");
    // The library was read again: the new card is there, with no device ticked.
    const card = cardOf(text, made[0]);
    expect(card).toContain(`<b class="ap-name">Kitchen menu</b>`);
    expect(t.libNow().menus.find((m) => m.id === made[0])?.owners).toEqual([]);
  });

  it("asks for a name, and keeps the form open with the refusal", async () => {
    const t = tab();
    show(t);
    await t.ready();
    t.call("toggleNew");
    t.el.newForm = { ...(t.el.newForm as object), name: "   " };
    await t.call("makeMenu");
    expect(t.sentOf("library/menus/create")).toEqual([]);
    expect(t.whole()).toContain("Give the menu a name.");
    t.home.refuse.set("wrist_assistant/library/menus/create", { code: "invalid", message: "Bad menu." });
    t.el.newForm = { ...(t.el.newForm as object), name: "Kitchen menu" };
    await t.call("makeMenu");
    expect(t.el.newForm).toBeDefined();
    expect(t.whole()).toContain("Not made. Bad menu.");
  });

  it("is greyed on every device for anyone who is not an administrator", async () => {
    const t = tab(false);
    show(t);
    await t.ready();
    expect(t.whole()).toContain(newMenuAdminText());
  });

  /** A device with no menus record, as a fresh watch has. */
  function withoutMenus(t: ReturnType<typeof tab>, owner: string): void {
    const picks = t.home.lib.picks[owner] as { menus?: unknown };
    delete picks.menus;
    for (const menu of Object.values(t.home.lib.menus)) menu.owners = menu.owners.filter((o) => o !== owner);
    t.home.held.delete(`${owner}/menus`);
  }

  it("makes a device's first menu for someone who is not an administrator, asked for on its own page", async () => {
    const t = tab(false);
    withoutMenus(t, CHEN);
    show(t);
    await t.ready();
    const name = DEVICES.find((d) => d.ownerId === CHEN)!.name;
    askOn(t, CHEN);
    expect(newPageAsked("menus")).toBeUndefined();
    expect(t.whole()).toContain(`Make a menu for ${name}`);
    expect(t.whole()).toContain(`an Anywhere menu on ${name}.`);
    await t.call("makeMenu");
    const [sent] = t.sentOf("library/menus/create");
    expect(sent).toMatchObject({ unit: "anywhere", owner_id: CHEN });
    expect(sent!.start).toEqual(watchMenusDefaults());
    expect(t.el.newForm).toBeUndefined();
    const made = Object.entries(t.home.lib.menus).find(([, m]) => m.owners.includes(CHEN))!;
    expect(t.library).toEqual([[made[0], CHEN]]);
  });

  it("leaves a device that uses both kinds alone", async () => {
    const other = tab(false);
    show(other);
    await other.ready();
    askOn(other, CHEN);
    expect(other.el.newForm).toBeUndefined();
    expect(other.sentOf("library/menus/create")).toEqual([]);
    // An administrator gets a menu no device uses yet.
    const t = tab();
    show(t);
    await t.ready();
    askOn(t, CHEN);
    expect(t.whole()).toContain("an Anywhere menu on no device yet.");
  });

  it("forgets the device once the form is closed: the next New menu is for none", async () => {
    for (const close of ["Escape", "Cancel"] as const) {
      const t = tab();
      withoutMenus(t, CHEN);
      show(t);
      await t.ready();
      askOn(t, CHEN);
      expect(t.whole()).toContain("an Anywhere menu on Chen Watch.");
      if (close === "Escape") (t.el.onKeyDown as (e: unknown) => void)({ key: "Escape", preventDefault: () => undefined });
      else t.call("closeNew");
      expect(t.el.newForm).toBeUndefined();
      t.call("toggleNew");
      expect(t.whole()).toContain("an Anywhere menu on no device yet.");
      await t.call("makeMenu");
      expect(t.sentOf("library/menus/create")[0]).not.toHaveProperty("owner_id");
    }
  });

  it("puts a new menu on a device with a tick", async () => {
    const t = tab();
    show(t);
    await t.ready();
    t.call("toggleNew");
    await t.call("makeMenu");
    const id = Object.entries(t.home.lib.menus).find(([, m]) => m.name === "New menu")![0];
    t.call("use", t.libNow().menus.find((m) => m.id === id), CHEN);
    await t.lib.store?.refresh();
    expect(t.sentOf("library/pick").at(-1)).toEqual({ type: "wrist_assistant/library/pick", owner_id: CHEN, kind: "menus", unit: "anywhere", item_id: id });
    expect(t.home.lib.menus[id]!.owners).toEqual([CHEN]);
  });

  it("starts a device with no menus from the app's defaults when it ticks a new menu", async () => {
    const t = tab();
    // The iPhone never saved menus: the summary lists no menus for it.
    delete t.home.lib.picks[PHONE]!.menus;
    for (const m of Object.values(t.home.lib.menus)) m.owners = m.owners.filter((o) => o !== PHONE);
    show(t);
    await t.ready();
    t.call("toggleNew");
    t.call("setNewUnit", t.el.newForm, "entity");
    await t.call("makeMenu");
    const id = Object.entries(t.home.lib.menus).find(([, m]) => m.name === "New quick menu")![0];
    t.call("use", t.libNow().menus.find((m) => m.id === id), PHONE);
    await t.lib.store?.refresh();
    expect(t.sentOf("library/pick").at(-1)).toEqual({
      type: "wrist_assistant/library/pick", owner_id: PHONE, kind: "menus", unit: "entity", item_id: id, start: watchMenusDefaults(),
    });
    expect(t.home.lib.menus[id]!.owners).toEqual([PHONE]);
    const anywhere = t.home.lib.picks[PHONE]!.menus!.anywhere!;
    expect(t.home.lib.menus[anywhere]!.owners).toEqual([PHONE]);
    expect(t.whole()).not.toContain("cannot start this device's menus");
    // A device that holds menus is sent no start.
    t.call("use", t.libNow().menus.find((m) => m.id === id), CHEN);
    await t.lib.store?.refresh();
    expect(t.sentOf("library/pick").at(-1)).not.toHaveProperty("start");
  });

  it("deletes a menu no device uses after asking", async () => {
    const t = tab();
    show(t);
    await t.ready();
    t.el.deleteAsk = SPARE;
    expect(t.whole()).toContain("It is on no device yet. You can undo it for 10 seconds after.");
    await t.call("deleteMenu", t.libNow().menus.find((m) => m.id === SPARE));
    // Hidden at once, with Undo; nothing is sent until the toast goes.
    expect(laterToast()).toEqual({ text: "Deleted Entity quick menu.", tone: "ok", undo: true });
    expect(t.libNow().menus.some((m) => m.id === SPARE)).toBe(false);
    expect(t.sentOf("library/delete")).toEqual([]);
    sendLaterNow();
    await vi.waitFor(() => expect(laterHidden().size).toBe(0));
    expect(t.sentOf("library/delete").at(-1)).toEqual({ type: "wrist_assistant/library/delete", kind: "menus", item_id: SPARE });
    expect(laterToast()).toBeUndefined();
    expect(t.home.lib.menus[SPARE]).toBeUndefined();
  });

  it("puts a deleted menu back on Undo, and sends nothing", async () => {
    const t = tab();
    show(t);
    await t.ready();
    await t.call("deleteMenu", t.libNow().menus.find((m) => m.id === SPARE));
    expect(t.libNow().menus.some((m) => m.id === SPARE)).toBe(false);
    expect(undoLater()).toBe(true);
    expect(t.libNow().menus.some((m) => m.id === SPARE)).toBe(true);
    expect(laterToast()).toBeUndefined();
    expect(t.sentOf("library/delete")).toEqual([]);
  });
});
