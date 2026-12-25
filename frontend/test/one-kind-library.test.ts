// A library page is for one kind of device, a watch or an iPhone (library
// version 3). The library's own key names one page; the page id, which
// devices, menus, links, widgets and complications hold, may name two, the
// watch's and the iPhone's. What the panel reads and sends of that: the
// library model's lookups by kind, what each command carries, and the pages
// New page makes.

import { describe, expect, it } from "vitest";

import { type HassLike, saveWatchConfig } from "../src/ha-api.js";
import type { LibrarySummary } from "../src/library/client.js";
import { restorePageVersion, saveLibraryItem } from "../src/library/client.js";
import {
  addressedPage,
  devicesForItem,
  hasItem,
  hasPageId,
  libraryOf,
  pageForKind,
  pageKindOf,
  pagesDocumentFor,
  pagesOfKind,
  restFor,
} from "../src/library/model.js";
import { LibraryStore } from "../src/library/store.js";
import { noteIpadPages } from "../src/page-kind.js";
import { homeMapPageChoices } from "../src/home-map/page-step.js";
import { newPageCrossesKind, newPageForm, newPageKinds, newPageSummary } from "../src/watch-pages/new-page-sheet.js";
import { keepSlotsOf } from "../src/watch-pages/page-refs.js";
import type { WatchPage } from "../src/watch-pages/model.js";
import { CHEN, DEVICES, JESSE, LIGHTS, LONELY, PAGE1, PHONE, SMART, summary } from "./library-fixture.js";

/** The library's key of the iPhone's half of New Page 1. */
const PAGE1_PHONE = "DDDD0000-0000-4000-8000-000000000003";

/** The fixture's library after the update: each page for one kind, New Page
 * 1 split into the watch's, under its old key, and the iPhone's. */
function split(): LibrarySummary {
  const s = summary();
  for (const [id, entry] of Object.entries(s.pages)) Object.assign(entry, { page_id: id, device_kind: "watch" });
  const both = s.pages[PAGE1]!;
  s.pages[PAGE1_PHONE] = { item: { ...structuredClone(both.item), name: "New Page 1 iPhone" }, owners: [PHONE], page_id: PAGE1, device_kind: "iphone" };
  both.owners = [JESSE];
  s.picks[PHONE]!.pages = [{ id: PAGE1_PHONE }];
  return s;
}

describe("a page by its kind and page id", () => {
  const lib = libraryOf(split());

  it("reads each page's own key, page id and kind", () => {
    expect(lib.pages.filter((p) => p.pageId === PAGE1).map((p) => [p.id, p.deviceKind, p.owners])).toEqual([
      [PAGE1, "watch", [JESSE]], [PAGE1_PHONE, "iphone", [PHONE]],
    ]);
    // A status page is every device's, known by its key.
    expect(lib.statusPages.every((p) => p.pageId === p.id && p.deviceKind === undefined)).toBe(true);
  });

  it("finds the page a device of each kind opens, in any case", () => {
    expect(pageForKind(lib, "watch", PAGE1.toLowerCase())?.id).toBe(PAGE1);
    expect(pageForKind(lib, "iphone", PAGE1)?.id).toBe(PAGE1_PHONE);
    // A page of one kind is not there for the other, and a key is no page id.
    expect(pageForKind(lib, "iphone", LIGHTS)).toBeUndefined();
    expect(pageForKind(lib, "iphone", PAGE1_PHONE)).toBeUndefined();
  });

  it("reads an app's address by the device's kind and the panel's own by the library's key", () => {
    expect(addressedPage(lib, PAGE1, "iphone")?.id).toBe(PAGE1_PHONE);
    expect(addressedPage(lib, PAGE1, "watch")?.id).toBe(PAGE1);
    expect(addressedPage(lib, PAGE1)?.id).toBe(PAGE1);
    expect(addressedPage(lib, PAGE1_PHONE, "iphone")?.id).toBe(PAGE1_PHONE);
    expect(addressedPage(lib, PAGE1_PHONE)?.id).toBe(PAGE1_PHONE);
    expect(addressedPage(lib, "0000-NOT-A-PAGE", "watch")).toBeUndefined();
  });

  it("lists one kind's pages, offers a device only those, and asks which devices a page can be on", () => {
    expect(pagesOfKind(lib, "iphone").map((p) => p.id)).toEqual([PAGE1_PHONE]);
    expect(pagesOfKind(lib, "watch").map((p) => p.id)).not.toContain(PAGE1_PHONE);
    expect(restFor(lib, PHONE, "pages", { kind: "iphone" })).toEqual([]);
    expect(restFor(lib, CHEN, "pages", { kind: "watch" }).map((p) => p.id)).toEqual(expect.arrayContaining([PAGE1, SMART, LONELY]));
    expect(restFor(lib, CHEN, "pages", { kind: "watch" }).map((p) => p.id)).not.toContain(PAGE1_PHONE);
    expect(devicesForItem(pageForKind(lib, "iphone", PAGE1), DEVICES).map((d) => d.ownerId)).toEqual([PHONE]);
    expect(devicesForItem(pageForKind(lib, "watch", PAGE1), DEVICES).map((d) => d.ownerId)).toEqual([CHEN, JESSE]);
  });

  it("knows what a device has by the key and by the page id", () => {
    expect([hasItem(lib, PHONE, "pages", PAGE1), hasItem(lib, PHONE, "pages", PAGE1_PHONE)]).toEqual([false, true]);
    expect([hasPageId(lib, PHONE, "pages", PAGE1), hasPageId(lib, JESSE, "pages", PAGE1), hasPageId(lib, CHEN, "pages", PAGE1)]).toEqual([true, true, false]);
    // The device's document holds the page under the id it knows.
    expect((pagesDocumentFor(lib, PHONE).pages as WatchPage[]).map((p) => [p.id, p.name])).toEqual([[PAGE1, "New Page 1 iPhone"]]);
  });

  it("keeps a shared menu's slot while a device of the other kind still opens a page of that id", () => {
    // Jesse's watch and iPhone share the Anywhere menu; the slot's page goes
    // off the watch and the iPhone still has its own page of the id.
    expect(keepSlotsOf(lib, JESSE, "pages")("anywhere", PAGE1)).toBe(true);
    expect(keepSlotsOf(lib, JESSE, "pages")("anywhere", SMART)).toBe(false);
  });

  it("offers a room on the map each page id once", () => {
    const choices = homeMapPageChoices(lib);
    expect(choices.filter((c) => c.id === PAGE1)).toEqual([{ id: PAGE1, name: "New Page 1" }]);
    expect(choices.map((c) => c.id)).not.toContain(PAGE1_PHONE);
  });
});

describe("a page with no kind, from an integration not updated yet", () => {
  const lib = libraryOf(summary());

  it("is every kind's page, under its one id", () => {
    const page = pageForKind(lib, "watch", PAGE1)!;
    expect([page.id, page.pageId, page.deviceKind]).toEqual([PAGE1, PAGE1, undefined]);
    expect(pageForKind(lib, "iphone", PAGE1)).toBe(page);
    expect(pagesOfKind(lib, "iphone")).toHaveLength(lib.pages.length);
    expect(devicesForItem(page, DEVICES)).toHaveLength(3);
  });

  it("is drawn for the kind of the devices that have it, the watch's when both do", () => {
    const kind = (owners: string[], item: Record<string, unknown> = {}) => pageKindOf({ owners, item }, DEVICES);
    expect([kind([JESSE, PHONE]), kind([PHONE]), kind([CHEN])]).toEqual(["watch", "iphone", "watch"]);
    expect(kind([])).toBe("watch");
    expect(kind([], { mapPage: true, items: [{ id: "M", entityId: "home_map.F" }] })).toBe("iphone");
    expect(pageKindOf({ owners: [], item: {} }, DEVICES.filter((d) => d.kind === "iphone"))).toBe("iphone");
    expect(pageKindOf({ owners: [PHONE], item: {}, deviceKind: "watch" }, DEVICES)).toBe("watch");
  });
});

describe("what the panel sends", () => {
  function stand(answers: Record<string, unknown> = {}) {
    const sent: Record<string, unknown>[] = [];
    const hass = {
      states: {},
      connection: {
        sendMessagePromise: (msg: Record<string, unknown>) => {
          sent.push(msg);
          const type = (msg.type as string).replace("wrist_assistant/", "");
          return Promise.resolve(type === "library/summary" ? split() : answers[type] ?? {});
        },
        subscribeMessage: () => Promise.resolve(() => undefined),
      },
    } as unknown as HassLike;
    return { hass, of: (type: string) => sent.filter((m) => m.type === `wrist_assistant/${type}`) };
  }

  it("says on every item save that it knows kinds and styles", async () => {
    const { hass, of } = stand({ "library/item/save": { revision: 5 } });
    const document = { schemaVersion: 1, pages: [] };
    await saveLibraryItem(hass, "pages", PAGE1_PHONE, 4, document);
    expect(of("library/item/save")).toEqual([{
      type: "wrist_assistant/library/item/save", kind: "pages", item_id: PAGE1_PHONE, base_revision: 4, document, knows_kinds: true, knows_styles: true,
    }]);
  });

  it("says that it knows iPad pages where Home Assistant keeps them, and only there", async () => {
    const { hass, of } = stand({});
    const version = "00000000-0000-4000-8000-000000000001";
    const writeAll = async () => {
      await saveLibraryItem(hass, "pages", PAGE1, 1, {});
      await saveLibraryItem(hass, "menus", PAGE1, 1, {});
      await restorePageVersion(hass, PAGE1, version);
      await saveWatchConfig(hass, CHEN, "pages", 1, {});
      await saveWatchConfig(hass, CHEN, "behavior", 1, {});
    };
    const said = () => ["library/item/save", "library/page/restore", "watch_config/save"].flatMap((type) => of(type).map((m) => m.knows_ipad));
    await writeAll();
    expect(said()).toEqual([undefined, undefined, undefined, undefined, undefined]);
    noteIpadPages(["ipad_pages"]);
    await writeAll();
    noteIpadPages(undefined);
    expect(said()).toEqual([undefined, undefined, true, undefined, undefined, true, undefined, undefined, true, undefined]);
  });

  it("joins pages on an iPad's", async () => {
    const { hass, of } = stand({ "library/copy_to_kind": { id: "C", page_id: "C", revision: 1, left_out: [] } });
    const store = new LibraryStore(hass);
    await store.copyToKind(PAGE1, "ipad", { withItemIds: [PAGE1_PHONE] });
    await store.copyToKind(PAGE1, "ipad", { withItemIds: [] });
    expect(of("library/copy_to_kind").map((m) => m.with_item_ids)).toEqual([[PAGE1_PHONE], undefined]);
  });

  it("makes a page for a kind, and a status page for none", async () => {
    const { hass, of } = stand({ "library/item/create": { id: "N", revision: 1 } });
    const store = new LibraryStore(hass);
    await store.createItem("pages", { pages: [] }, "iphone");
    await store.createItem("status_pages", { statusPages: [] });
    expect(of("library/item/create").map((m) => [m.kind, m.device_kind, Object.hasOwn(m, "device_kind")])).toEqual([["pages", "iphone", true], ["status_pages", undefined, false]]);
  });

  it("copies a page to the other kind by its library key, and hands back what was left out", async () => {
    const reply = { id: "C", page_id: "C", revision: 1, left_out: [{ name: "Garden map", reason: "A watch does not draw maps." }] };
    const { hass, of } = stand({ "library/copy_to_kind": reply });
    const store = new LibraryStore(hass);
    expect(await store.copyToKind(PAGE1_PHONE, "watch", { name: "Lights", ownerIds: [CHEN] })).toMatchObject({ ok: true, reply });
    await store.copyToKind(PAGE1, "iphone");
    expect(of("library/copy_to_kind")).toEqual([
      { type: "wrist_assistant/library/copy_to_kind", item_id: PAGE1_PHONE, device_kind: "watch", name: "Lights", owner_ids: [CHEN] },
      { type: "wrist_assistant/library/copy_to_kind", item_id: PAGE1, device_kind: "iphone" },
    ]);
    // The library is read again after it, for the new page.
    expect(of("library/summary").length).toBeGreaterThan(0);
  });
});

describe("the pages New page makes", () => {
  const lib = libraryOf(split());
  const ctx = { pages: lib.pages };
  const form = (owners: string[], more: Partial<ReturnType<typeof newPageForm>> = {}) => ({ ...newPageForm("Garage", owners), ...more });

  it("is one for each kind of device ticked, the watch's first", () => {
    expect(newPageKinds(form([CHEN, JESSE]), ctx, DEVICES)).toEqual(["watch"]);
    expect(newPageKinds(form([PHONE]), ctx, DEVICES)).toEqual(["iphone"]);
    expect(newPageKinds(form([PHONE, CHEN]), ctx, DEVICES)).toEqual(["watch", "iphone"]);
    expect(newPageSummary(form([PHONE, CHEN]), ctx, DEVICES)).toBe("Garage, a page for the watch and one for the iPhone, on 2 devices.");
  });

  it("follows the page it starts from when no device is ticked, and else the home's first kind", () => {
    expect(newPageKinds(form([], { start: "page", fromPage: PAGE1_PHONE }), ctx, DEVICES)).toEqual(["iphone"]);
    expect(newPageKinds(form([]), ctx, DEVICES)).toEqual(["watch"]);
    expect(newPageKinds(form([]), ctx, DEVICES.filter((d) => d.kind === "iphone"))).toEqual(["iphone"]);
  });

  it("is an iPhone's for a map page, whatever is ticked", () => {
    expect(newPageKinds(form([CHEN], { start: "map" }), ctx, DEVICES)).toEqual(["iphone"]);
  });

  it("knows a page started from the other kind's page, which Home Assistant copies", () => {
    const from = form([], { start: "page", fromPage: PAGE1 });
    expect([newPageCrossesKind(from, ctx, "watch"), newPageCrossesKind(from, ctx, "iphone")]).toEqual([false, true]);
    expect(newPageCrossesKind(form([PHONE]), ctx, "iphone")).toBe(false);
    // From before pages had a kind there is nothing to cross.
    expect(newPageCrossesKind(from, { pages: libraryOf(summary()).pages }, "iphone")).toBe(false);
  });
});
