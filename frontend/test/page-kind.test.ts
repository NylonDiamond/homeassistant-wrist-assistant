// The iPad among the devices and the pages: which pages it may hold, which of
// them fills it, how many columns a page has, and what the lists and the copy
// offer of it. And that none of it is there while Home Assistant does not keep
// iPad pages (`ipad_pages`).

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import type { OwnerSummary } from "../src/ha-api.js";
import type { LibrarySummary } from "../src/library/client.js";
import { fitsDevice, libraryOf, openablePages, pageKindOf, pagesOfKind, restFor } from "../src/library/model.js";
import {
  atStart, columnsOf, drawnAs, homePageKinds, kindIcon, noteIpadPages, pageColumns, pageKindFor, pageKindFrom, pageKindsOf, withArticle, withKindColumns,
} from "../src/page-kind.js";
import { copyFromKinds, copyTargets } from "../src/watch-pages/copy-to-kind.js";
import { type LinkDevice, deviceWordOf, hasBothKinds, kindWord, linkDevicesOf, pictureOwnerId } from "../src/watch-pages/devices.js";
import { type WatchPage, pageAsKind, watchPageHasHeader } from "../src/watch-pages/model.js";
import { newPageForm, newPageKinds, newPageOfKind, newPageSummary } from "../src/watch-pages/new-page-sheet.js";
import { pageShareText, parsePageShare } from "../src/watch-pages/page-share.js";
import { CHEN, DEVICES, PAGE1, PHONE, summary } from "./library-fixture.js";

const PAD = "ipad-owner";
const pad: LinkDevice = { ownerId: PAD, name: "Jesse's iPad", kind: "iphone", form: "ipad" };
const watch = { kind: "watch" } as const;
const phone = { kind: "iphone" } as const;
const home: LinkDevice[] = [...DEVICES, pad];

beforeEach(() => noteIpadPages(["ipad_pages"]));
afterEach(() => noteIpadPages(undefined));

/** The fixture's library with a kind on each page: `PAGE1` an iPad's. */
function withPadPage(): LibrarySummary {
  const s = summary();
  for (const [id, entry] of Object.entries(s.pages)) Object.assign(entry, { page_id: id, device_kind: entry.owners.includes(PHONE) ? "iphone" : "watch" });
  Object.assign(s.pages[PAGE1]!, { device_kind: "ipad", owners: [PAD], item: { ...s.pages[PAGE1]!.item, columns: 36 } });
  return s;
}

describe("the kinds of page", () => {
  it("lets an iPad hold its own pages and iPhone pages, its own first", () => {
    expect([pageKindsOf(watch), pageKindsOf(phone), pageKindsOf(pad)]).toEqual([["watch"], ["iphone"], ["ipad", "iphone"]]);
    // Only an iPhone's row can be an iPad's.
    expect(pageKindsOf({ kind: "watch", form: "ipad" })).toEqual(["watch"]);
  });

  it("gives each device of pages made together the one that fills it", () => {
    expect([pad, phone, watch].map((d) => pageKindFor(d, ["iphone", "ipad", "watch"]))).toEqual(["ipad", "iphone", "watch"]);
    expect([pad, phone, watch].map((d) => pageKindFor(d, ["iphone"]))).toEqual(["iphone", "iphone", undefined]);
  });

  it("knows only the three kinds", () => {
    expect(["watch", "iphone", "ipad", "tv", undefined].map(pageKindFrom)).toEqual(["watch", "iphone", "ipad", undefined, undefined]);
  });

  it("draws an iPad's tiles as an iPhone's, on 36 columns", () => {
    expect((["watch", "iphone", "ipad"] as const).map((k) => [drawnAs(k), columnsOf(k), kindIcon(k)])).toEqual([
      ["watch", 12, "watch"], ["iphone", 12, "phone"], ["iphone", 36, "ipad"],
    ]);
    expect([{}, { columns: 36 }, { columns: 24 }, { columns: 7 }, { columns: "36" }].map(pageColumns)).toEqual([12, 36, 24, 12, 12]);
  });

  it("writes the columns from the kind, and leaves a page that has them alone", () => {
    const page = { id: "a", columns: 36 };
    expect(withKindColumns(page, "ipad")).toBe(page);
    expect(withKindColumns(page, "iphone")).toEqual({ id: "a" });
    const plain = { id: "a" };
    expect(withKindColumns(plain, "watch")).toBe(plain);
    expect(withKindColumns(plain, "ipad")).toEqual({ id: "a", columns: 36 });
    expect(pageAsKind({ id: "a", name: "A", items: [] } as unknown as WatchPage, "ipad").columns).toBe(36);
  });

  it("says it as it is written", () => {
    expect(["iPad", "iPhone", "watch", "phone"].map(withArticle)).toEqual(["an iPad", "an iPhone", "a watch", "a phone"]);
    expect(["iPad", "watch"].map(atStart)).toEqual(["iPad", "Watch"]);
  });

  it("pulls nothing up at an iPad page's headers", () => {
    const items = [{ id: "h", entityId: "divider.a", gridCol: 0, gridRow: 0, colSpan: 12, rowSpan: 1 }];
    const page = { id: "a", name: "A", items } as unknown as WatchPage;
    expect([watchPageHasHeader(page), watchPageHasHeader({ ...page, columns: 36 })]).toEqual([true, false]);
  });
});

describe("the iPad among the home's devices", () => {
  const owners = [
    { owner_watch_id: PAD, device_kind: "iphone", device_name: "Jesse's iPad", form: "ipad", app_version: "3.4.0", phone_pages: true },
    { owner_watch_id: PHONE, device_kind: "iphone", device_name: "Jesse's iPhone", app_version: "3.4.0", phone_pages: true },
  ] as unknown as OwnerSummary[];

  it("is an iPad where Home Assistant keeps iPad pages, and else the iPhone it was", () => {
    expect(linkDevicesOf(owners, true).map((d) => [d.form, deviceWordOf(d)])).toEqual([["ipad", "iPad"], [undefined, "iPhone"]]);
    noteIpadPages([]);
    const older = linkDevicesOf(owners, true);
    expect(older.map((d) => [Object.hasOwn(d, "form"), deviceWordOf(d)])).toEqual([[false, "iPhone"], [false, "iPhone"]]);
    expect(homePageKinds(older)).toEqual(["iphone"]);
  });

  it("makes a home of an iPad alone one with two kinds of page", () => {
    expect(homePageKinds([pad])).toEqual(["iphone", "ipad"]);
    expect([hasBothKinds([pad]), hasBothKinds([DEVICES.find((d) => d.kind === "iphone")!])]).toEqual([true, false]);
    expect(kindWord("ipad", home)).toBe("iPad");
  });

  it("draws an iPhone page as an iPhone, on an iPad only when there is no other", () => {
    expect(pictureOwnerId([pad, ...DEVICES], "iphone", [PAD])).toBe(PHONE);
    expect(pictureOwnerId([pad], "iphone", [])).toBe(PAD);
    expect(pictureOwnerId(home, "ipad", [])).toBe(PAD);
    expect(pictureOwnerId(DEVICES, "ipad", [])).toBeUndefined();
  });
});

describe("a library with an iPad page", () => {
  const lib = libraryOf(withPadPage());

  it("keeps the kind, and lets only an iPad take the page", () => {
    const page = lib.pages.find((p) => p.id === PAGE1)!;
    expect(page.deviceKind).toBe("ipad");
    expect(home.filter((d) => fitsDevice(page, d)).map((d) => d.ownerId)).toEqual([PAD]);
    expect(pagesOfKind(lib, "iphone").some((p) => p.id === PAGE1)).toBe(false);
    expect(pageKindOf(page, home)).toBe("ipad");
  });

  it("offers the iPad its own pages and then the iPhone's, and never a watch's", () => {
    const rest = restFor(lib, PAD, "pages", pad);
    const kinds = rest.map((p) => p.deviceKind);
    expect(kinds).not.toContain("watch");
    expect(kinds).toEqual([...kinds].sort((a, b) => (a === b ? 0 : a === "ipad" ? -1 : 1)));
    expect(restFor(lib, PHONE, "pages", phone).some((p) => p.deviceKind === "ipad")).toBe(false);
  });

  it("opens the iPhone's pages from an iPad page, and never the other way", () => {
    const three = withPadPage();
    const other = Object.keys(three.pages).find((id) => id !== PAGE1)!;
    Object.assign(three.pages[other]!, { device_kind: "iphone" });
    const kinds = (kind: "ipad" | "iphone" | "watch") => [...new Set(openablePages(libraryOf(three), kind).map((p) => p.deviceKind))];
    expect([kinds("ipad"), kinds("iphone"), kinds("watch")]).toEqual([["ipad", "iphone"], ["iphone"], ["watch"]]);
  });

  it("leaves out a page of a kind this panel does not know", () => {
    const s = withPadPage();
    Object.assign(s.pages[PAGE1]!, { device_kind: "tv", item: { id: PAGE1, name: "TV", items: [] } });
    expect(libraryOf(s).pages.some((p) => p.id === PAGE1)).toBe(false);
  });

  it("copies to every other kind the home has a device for", () => {
    expect(copyTargets("ipad", home)).toEqual(["iphone", "watch"]);
    expect(copyTargets("iphone", home)).toEqual(["ipad", "watch"]);
    expect(copyTargets("watch", home)).toEqual(["iphone", "ipad"]);
    // A home without an iPad has the one other kind it always had.
    expect([copyTargets("iphone", DEVICES), copyTargets("watch", DEVICES)]).toEqual([["watch"], ["iphone"]]);
    expect(copyFromKinds(lib, "iphone")).toContain("ipad");
  });
});

describe("new pages with an iPad in the home", () => {
  const ctx = { pages: [] };
  const form = (more: Partial<ReturnType<typeof newPageForm>>) => ({ ...newPageForm("Garage", []), ...more });

  it("makes one of each kind for all three, and the iPad's with its columns", () => {
    expect(newPageKinds(form({ forKind: "both" }), ctx, home)).toEqual(["iphone", "ipad", "watch"]);
    expect(newPageKinds(form({ forKind: "both" }), ctx, DEVICES)).toEqual(["iphone", "watch"]);
    expect(newPageSummary(form({ forKind: "both", owners: [CHEN, PHONE, PAD] }), ctx, home))
      .toBe("Garage, a page for the watch, one for the iPhone and one for the iPad, on 3 devices.");
    expect(newPageOfKind("a", "Garage", "ipad")).toMatchObject({ columns: 36, fitToScreen: true, tileGap: "large", items: [] });
    expect(Object.keys(newPageOfKind("a", "Garage", "iphone"))).not.toContain("columns");
  });
});

describe("a shared page", () => {
  const page = (more: object) => ({ id: "a", name: "A", items: [], ...more }) as unknown as WatchPage;

  it("says it is an iPad's, in a version an older panel refuses, and else what it always said", () => {
    const read = (kind: "ipad" | "iphone", more: object) => (JSON.parse(pageShareText(page(more), {}, kind)) as { houselitPage: number }).houselitPage;
    expect([read("iphone", {}), read("ipad", { columns: 36 })]).toEqual([1, 2]);
    expect(parsePageShare(pageShareText(page({ columns: 36 }), {}, "ipad"))).toMatchObject({ share: { deviceKind: "ipad" } });
  });
});
