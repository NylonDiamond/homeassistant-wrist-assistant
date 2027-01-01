// The Pages tab's and the Status pages tab's rules, drawn from the library:
// one row or card per library item, the search, which device a row opens
// on, a focused device's two lists and its order, and the tab's words.

import { describe, expect, it } from "vitest";

import type { OwnerSummary } from "../src/ha-api.js";
import { libraryOf } from "../src/library/model.js";
import { aCard, cardDetail, cardNoun, cardsTitle, emptyLibraryText, emptyText, footText, libraryEditTitle, openDevice, shownItems } from "../src/watch-pages/all-pages-model.js";
import { linkDevicesOf } from "../src/watch-pages/devices.js";
import { CHEN, DEVICES, DOORS, JESSE, LIGHTS, LONELY, PAGE1, SMART, STARTER, summary } from "./library-fixture.js";

const lib = () => libraryOf(summary());
const [CHEN_D, JESSE_D, PHONE_D] = DEVICES as [typeof DEVICES[0], typeof DEVICES[0], typeof DEVICES[0]];

describe("the cards", () => {
  it("are one per library item, in the library's order, whoever has them", () => {
    expect(shownItems(lib(), "pages").map((e) => e.name)).toEqual(["Lights", "Camera", "New Page 1", "Smart", "Untitled page"]);
    expect(shownItems(lib(), "status_pages").map((e) => e.name)).toEqual(["Lights", "Doors"]);
  });

  it("say their tiles, Auto page, their rows, and starter", () => {
    const l = lib();
    const detail = (kind: "pages" | "status_pages", id: string) => cardDetail(shownItems(l, kind).find((e) => e.id === id)!);
    expect(detail("pages", LIGHTS)).toBe("11 tiles");
    expect(detail("pages", PAGE1)).toBe("1 tile");
    expect(detail("pages", SMART)).toBe("Auto page");
    expect(detail("status_pages", STARTER)).toBe("1 row · starter");
    expect(detail("status_pages", DOORS)).toBe("2 rows");
  });

  it("are found by name in any case", () => {
    expect(shownItems(lib(), "pages", "LIGHT").map((e) => e.id)).toEqual([LIGHTS]);
  });
});

describe("which device a card opens on", () => {
  const entry = (id: string) => shownItems(lib(), "pages").find((e) => e.id === id)!;

  it("is the first watch that has the item, else the first device that has it", () => {
    expect(openDevice(entry(PAGE1), DEVICES)?.ownerId).toBe(JESSE);
    expect(openDevice(entry(LIGHTS), DEVICES)?.ownerId).toBe(CHEN);
  });

  it("is none for an item no device has; every card says Edit, as it opens in the one editor", () => {
    expect(openDevice(entry(LONELY), DEVICES)).toBeUndefined();
    expect(libraryEditTitle("Shed")).toBe("Edit Shed");
  });
});

describe("the tab's words", () => {
  it("explain an empty library, and send anyone who may not make a page to an administrator", () => {
    expect(emptyLibraryText("pages", true)).toBe("Make a page once, then tick each watch or phone that should show it.");
    expect(emptyLibraryText("status_pages", true)).toBe("Make a status page once, then tick each watch or phone that should show it.");
    expect(emptyLibraryText("pages", false)).toBe("Pick your own watch or phone to make its first page, or ask a Home Assistant administrator to make one.");
    expect(emptyLibraryText("pages", false, "Chen Watch")).toBe("Make a page on Chen Watch. You can tick your other devices on it later.");
  });

  it("say under the list how to pick several", () => {
    expect(footText("pages")).toBe("Click pages to pick them. Shift+click picks every page between two.");
    expect(footText("status_pages")).toBe("Click status pages to pick them. Shift+click picks every status page between two.");
  });

  it("say why there is nothing to show", () => {
    expect(emptyText([], "")).toBe("No watch or phone has connected yet. Pair one on the Devices tab.");
    expect(emptyText(DEVICES, "")).toBe("Your home has no pages yet. Use New page to make one.");
    expect(emptyText(DEVICES, "zz")).toBe("No page has that name.");
    expect(emptyText(DEVICES, "", "status_pages")).toBe("Your home has no status pages yet. Use New status page to make one.");
  });

  it("name the tab and a card by their kind", () => {
    expect(cardsTitle("pages")).toBe("Pages");
    expect(cardsTitle("status_pages")).toBe("Status pages");
    expect(cardNoun("status_pages", 2)).toBe("status pages");
    expect(aCard("status_pages")).toBe("a status page");
  });

  it("never break a sentence with a dash, and never speak of links", () => {
    const texts = [
      footText("pages"), libraryEditTitle("Shed"), emptyText(DEVICES, ""), emptyLibraryText("pages", true), emptyLibraryText("pages", false),
    ];
    for (const text of texts) {
      expect(text).not.toMatch(/[–—]| - /);
      expect(text).not.toMatch(/[Ll]ink/);
    }
  });
});

describe("the devices a page can be on", () => {
  const owner = (id: string, kind: string, name: string, extra: Partial<OwnerSummary> = {}): OwnerSummary =>
    ({ owner_watch_id: id, device_name: name, device_kind: kind, phone_pages: kind === "iphone", ...extra }) as unknown as OwnerSummary;

  it("are the watches, then the iPhones on a home with phone pages", () => {
    const owners = [owner("p1", "iphone", "Jesse's iPhone"), owner("w1", "watch", "Apple Watch")];
    expect(linkDevicesOf(owners, true)).toEqual([
      { ownerId: "w1", name: "Apple Watch", kind: "watch" },
      { ownerId: "p1", name: "Jesse's iPhone", kind: "iphone" },
    ]);
    expect(linkDevicesOf(owners, false).map((d) => d.ownerId)).toEqual(["w1"]);
  });

  it("leave out an iPhone whose app is too old to show pages", () => {
    const owners = [owner("p1", "iphone", "Old iPhone", { phone_pages: false }), owner("w1", "watch", "Apple Watch")];
    expect(linkDevicesOf(owners, true).map((d) => d.ownerId)).toEqual(["w1"]);
  });
});

describe("a list tab's address", () => {
  it("names the focused device after the tab's own address, and nothing else", async () => {
    const { listFocusOf, listFocusPath } = await import("../src/watch-pages/all-pages-hook.js");
    expect(listFocusOf("/all-pages", "/all-pages")).toBeUndefined();
    expect(listFocusOf("/all-pages/", "/all-pages")).toBeUndefined();
    expect(listFocusOf("/all-pages/ab%20c", "/all-pages")).toBe("ab c");
    expect(listFocusOf("/all-pages-x/ab", "/all-pages")).toBeUndefined();
    expect(listFocusOf("/all-status-pages/W1", "/all-pages")).toBeUndefined();
    expect(listFocusOf("/all-menus/%E0%A4%A", "/all-menus")).toBeUndefined();
    expect(listFocusPath("/all-menus", "a/b")).toBe("/all-menus/a%2Fb");
    expect(listFocusPath("/all-menus", undefined)).toBe("/all-menus");
  });
});
