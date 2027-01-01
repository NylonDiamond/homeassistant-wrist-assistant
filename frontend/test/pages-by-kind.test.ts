// The Pages tab in a home where every page is for the watch or the iPhone:
// the filter over the list, what a card has, and the copy to the other kind.
import { afterEach, describe, expect, it } from "vitest";

import { resetLaterForTest } from "../src/delete-later.js";
import { resetDeviceTabsForTest } from "../src/library/device-tabs.js";
import "../src/watch-pages/all-pages.js";
import { resetPagesListForTest } from "../src/watch-pages/all-pages.js";
import { noteIpadPages } from "../src/page-kind.js";
import type { JsonObject } from "../src/watch-pages/model.js";
import { CHEN, JESSE, LIGHTS, PAGE1 } from "./library-fixture.js";
import { OWNERS, PAGE1_PHONE, fakeHome, flat, kindSummary, standUp } from "./library-tab-fake.js";

function tab(admin = true, owners = OWNERS, lib = kindSummary()) {
  const home = fakeHome(admin, lib);
  const opened: string[] = [];
  const t = standUp("wa-all-pages", home, {
    kind: "pages",
    owners,
    onOpen: () => undefined,
    onOpenLibrary: (_k: string, id: string) => opened.push(id),
  });
  const sentOf = (type: string) => home.sent.filter((m) => m.type === `wrist_assistant/${type}`);
  return { ...t, home, opened, sentOf };
}

const cardKeys = (text: string) => [...text.matchAll(/data-card=([0-9A-Fa-f-]+)/g)].map((m) => m[1]!.toUpperCase());
const switchOf = (text: string) => {
  const from = text.slice(text.indexOf(`class="lt-pills"`));
  return from.slice(0, from.indexOf("</div>"));
};

afterEach(() => {
  resetDeviceTabsForTest();
  resetPagesListForTest();
  resetLaterForTest();
  noteIpadPages(undefined);
});

describe("the pages list, one kind at a time", () => {
  it("has a filter with each kind's count, and lists only that kind's pages and devices", async () => {
    const t = tab();
    await t.ready();
    t.call("setView", "cards");
    // The iPhone first: its one page, its one device.
    let text = t.whole();
    expect(switchOf(text)).toMatch(/data-page-kind=iphone aria-pressed=true[^]*?<small>1<\/small>/);
    expect(switchOf(text)).toMatch(/data-page-kind=watch aria-pressed=false[^]*?<small>5<\/small>/);
    expect(switchOf(text)).not.toContain("data-page-kind=all");
    expect(cardKeys(text)).toEqual([PAGE1_PHONE]);
    expect(text).not.toContain("Chen Watch");

    t.call("pickFilter", "watch");
    text = t.whole();
    expect(switchOf(text)).toMatch(/data-page-kind=watch aria-pressed=true/);
    expect(cardKeys(text)).toHaveLength(5);
    expect(cardKeys(text)).not.toContain(PAGE1_PHONE);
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
    t.call("pickFilter", "watch");
    text = t.whole();
    expect(text).toContain("Jesse Apple Watch");
    expect(text).not.toContain("iPhone 15 Pro");
  });

  it("marks a card with its kind only where the list has more than one", async () => {
    noteIpadPages(["ipad_pages"]);
    const pad = { ...OWNERS.find((o) => o.device_kind === "iphone")!, owner_watch_id: "pad", device_name: "Jesse's iPad", form: "ipad" as const };
    const marks = async (owners: typeof OWNERS) => {
      const t = tab(true, owners);
      await t.ready();
      t.call("setView", "cards");
      const all = () => [...t.whole().matchAll(/data-card-kind=(\w+)/g)].map((m) => m[1]);
      const one = all();
      t.call("pickFilter", "none");
      return { one, none: all() };
    };
    expect(await marks([...OWNERS, pad])).toEqual({ one: [], none: ["watch"] });
    // What is on no device is of every kind, so each says which.
    expect((await marks(OWNERS)).none).toEqual(["watch"]);
  });

  it("has one All in a home whose pages have no kind yet, and no other kind with one kind of device and page", async () => {
    const old = standUp("wa-all-pages", fakeHome(), { kind: "pages" });
    await old.ready();
    expect(switchOf(old.whole())).toContain("data-page-kind=all");
    expect(switchOf(old.whole())).not.toContain("data-page-kind=watch");

    const watches = kindSummary();
    delete watches.pages[PAGE1_PHONE];
    const t = tab(true, OWNERS.filter((o) => o.device_kind !== "iphone"), watches);
    await t.ready();
    expect(switchOf(t.whole())).not.toContain("data-page-kind=iphone");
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

  it("says in words where a page is shown, with a menu beside it", async () => {
    const lib = kindSummary();
    lib.pages[LIGHTS]!.owners = [CHEN, JESSE];
    const t = tab(true, OWNERS, lib);
    await t.ready();
    t.call("setView", "cards");
    t.call("pickFilter", "watch");
    const card = (id: string) => {
      const text = t.whole();
      const from = text.slice(text.indexOf(`data-card=${id}`));
      const end = from.indexOf(`role="listitem"`);
      return end < 0 ? from : from.slice(0, end);
    };
    expect(card(LIGHTS)).toContain(`<span class="ap-on-t">2 devices</span>`);
    expect(card(PAGE1)).toContain(`<span class="ap-on-t">Jesse Apple Watch</span>`);
    expect(card(LIGHTS)).not.toContain("ap-more-pop");
    t.el.cardMenu = LIGHTS.toUpperCase();
    for (const item of ["Make a copy…", "Copy to my iPhone…", "Share page…", "Pick several", "Delete…"]) expect(card(LIGHTS)).toContain(item);
    expect(card(PAGE1)).not.toContain("ap-more-pop");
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
