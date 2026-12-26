// The panel for an iPad: it runs the iPhone app and says so by its `form`, and
// nothing the panel says of it calls it an iPhone or offers it what only an
// iPhone has.

import { describe, expect, it } from "vitest";

import { formWords } from "../src/device-platform.js";
import type { HassLike, OwnerSummary, PairLookupFound } from "../src/ha-api.js";
import { renderHeadStatus } from "../src/head-bar.js";
import { homePadArt, padWidgetPlaces } from "../src/home-art.js";
import { deviceFacts } from "../src/home.js";
import { HOME_MAP_PAGE_LINES, HomeMapPageStep, homeMapPageDocument } from "../src/home-map/page-step.js";
import { libraryDeviceTabs, tabIcon } from "../src/library/device-tabs.js";
import { noteIpadPages } from "../src/page-kind.js";
import { ownerLabel, ownerLines } from "../src/panel.js";
import { PAIR_CHOICES, pairSubtitle } from "../src/pair-flow.js";
import { rowWhoText } from "../src/pickerRows.js";
import { syncPillDevices } from "../src/sync-pill.js";
import type { LinkDevice } from "../src/watch-pages/devices.js";
import { makeWatchMapPage, setWatchMapPage } from "../src/watch-pages/map-page.js";
import type { WatchPagesDocument } from "../src/watch-pages/model.js";
import { newPageDocument, newPageFor, newPageForm, newPageKinds, startNewPage } from "../src/watch-pages/new-page-sheet.js";
import { PairWatchCard } from "../src/watch-pair-view.js";
import { catalogFor } from "../src/watch-settings.js";
import { flat } from "./library-tab-fake.js";

const PAD: OwnerSummary = { owner_watch_id: "pad", device_kind: "iphone", device_name: "Kitchen tablet", form: "ipad", phone_pages: true } as OwnerSummary;
const PHONE = { ...PAD, owner_watch_id: "phone", device_name: "Alex", form: undefined } as OwnerSummary;
const pad: LinkDevice = { ownerId: "pad", name: "Kitchen tablet", kind: "iphone", form: "ipad" };
const phone: LinkDevice = { ownerId: "phone", name: "Alex", kind: "iphone" };
const first = (doc: WatchPagesDocument | undefined): Record<string, unknown> => (doc!.pages as Record<string, unknown>[])[0]!;
const watch: LinkDevice = { ownerId: "watch", name: "Watch", kind: "watch" };

describe("an iPad's settings", () => {
  const keys = (form?: "ipad") => catalogFor("iphone", undefined, "ios", form).flatMap((s) => s.settings);

  it("have no choice of a watch's look, nor what only that look reads", () => {
    const had = keys().map((s) => s.key);
    const has = keys("ipad").map((s) => s.key);
    const gone = had.filter((key) => !has.includes(key));
    expect(gone).toContain("phonePageLook");
    expect(gone).toContain("pageIndicatorStyle");
    expect(has).toContain("showPageIndicator");
    // The rows gone are those an iPhone shows with the watch's look alone.
    for (const s of keys()) if (gone.includes(s.key) && s.key !== "phonePageLook") expect(s.andShowIf, s.key).toEqual({ key: "phonePageLook", equals: "watch" });
    expect(keys("ipad").some((s) => s.andShowIf?.key === "phonePageLook" && s.andShowIf.equals === "watch")).toBe(false);
  });

  it("say iPad, and an iPhone's stay as they were", () => {
    expect(keys().some((s) => s.help?.includes("this iPhone"))).toBe(true);
    expect(keys("ipad").some((s) => s.help?.includes("this iPhone"))).toBe(false);
    expect(keys("ipad").some((s) => s.help?.includes("this iPad"))).toBe(true);
    const head = (form?: string) => flat(renderHeadStatus({ newWatch: true, dirty: false, device: "iphone", platform: "ios", form }));
    expect(head("ipad")).toContain("New iPad, not saved yet");
    expect(head("ipad")).not.toContain("iPhone");
    expect(head()).toContain("New iPhone, not saved yet");
  });
});

describe("the names of an iPad", () => {
  it("are an iPad's wherever a device is named", () => {
    expect(formWords("Pair this iPhone", "ipad")).toBe("Pair this iPad");
    expect(formWords("Pair this iPhone")).toBe("Pair this iPhone");
    expect([ownerLabel(PAD), ownerLabel(PHONE)]).toEqual(["Kitchen tablet (iPad)", "Alex (iPhone)"]);
    expect(ownerLines(PAD)).toEqual({ name: "Kitchen tablet", note: "iPad" });
    expect(deviceFacts(PAD, "iphone")[0]).toBe("iPad");
    const people = [{ label: "Alex", devices: [{ ownerId: "phone", kind: "iphone" as const }, { ownerId: "pad", kind: "iphone" as const, pad: true }] }];
    expect(rowWhoText(["phone", "pad"], people)).toBe("Alex (iPhone, iPad)");
  });

  it("go with an iPad's own mark and drawing", () => {
    expect([tabIcon("iphone", true), tabIcon("iphone"), tabIcon("watch", true)]).toEqual(["ipad", "phone", "watch"]);
    const tabs = libraryDeviceTabs({ devices: [phone, pad], total: 0, countOf: () => 0, shelved: 0, current: "all" });
    expect(tabs.map((t) => t.pad)).toEqual([undefined, undefined, true]);
    const rows = [{ id: "pad", name: "Kitchen tablet", kind: "iphone", sync: "synced", waitingFor: [] }] as never;
    expect(syncPillDevices(rows, () => PAD, 0)[0]!.form).toBe("ipad");
    expect(syncPillDevices(rows, () => PHONE, 0)[0]).not.toHaveProperty("form");
    expect(flat(homePadArt("a", 2, "synced"))).toContain("ha-pad");
  });

  it("stand its widgets in one row on the screen, and leave off what does not fit", () => {
    const places = padWidgetPlaces(["small", "medium", "large", "small", "medium", "medium"]);
    expect(places).toHaveLength(4);
    places.forEach((p, i) => {
      expect(p.x).toBeGreaterThanOrEqual(7);
      expect(p.x + p.w).toBeLessThanOrEqual(177);
      if (i > 0) expect(p.x).toBeGreaterThan(places[i - 1]!.x + places[i - 1]!.w);
    });
    expect(padWidgetPlaces([])).toEqual([]);
  });
});

describe("pairing an iPad", () => {
  const found = {
    found: true, watch_id: "pad", kind: "iphone", platform: "ios", form: "ipad", device_name: "Kitchen tablet", app_version: "3.4.0", expires_in: 300,
    already_paired: true, paired_by_other_user: true, needs_replace: true, needs_allow_remote: true, remote: "8.8.8.8", code: "ABC234",
  } as PairLookupFound & { code: string };
  const card = (one: PairLookupFound, admin = true) => {
    const it = new PairWatchCard(() => undefined);
    it.open({ user: { id: "a", is_admin: admin } } as unknown as HassLike);
    const users = [{ id: "a", name: "Alex", label: "Alex" }, { id: "b", name: "Bo", label: "Bo" }];
    Object.assign(it, { pair: { code: "ABC234", found: one, users, userId: undefined } });
    return flat(it.render({ bare: true }));
  };

  it("calls it an iPad from the code to the button", () => {
    const text = card(found);
    for (const line of ["Is this your iPad?", "Pair this iPad", "Whose iPad is this?", "This iPad is already paired.", "I expect this iPad", "an iPad you expect"]) expect(text, line).toContain(line);
    expect(text).not.toContain("iPhone");
    expect(card(found, false)).toContain("This iPad is paired to another person.");
  });

  it("is offered by name where Home Assistant keeps iPad pages, and nowhere else", () => {
    const said = () => [pairSubtitle(true, "code", undefined), ...PAIR_CHOICES.flatMap((c) => [c.label, c.line])].filter((line) => line.includes("iPad"));
    noteIpadPages([]);
    expect(said()).toEqual([]);
    noteIpadPages(["ipad_pages"]);
    expect(said()).toEqual(["A watch, a phone or an iPad, to this Home Assistant", "Phone or iPad", "The panel shows a QR code. You scan it with the phone or iPad."]);
    noteIpadPages([]);
  });

  it("calls an iPhone an iPhone", () => {
    const text = card({ ...found, form: undefined });
    expect(text).toContain("Pair this iPhone");
    expect(text).not.toContain("iPad");
  });
});

describe("a map page for an iPad", () => {
  const FLOOR = "7B1E0C2A-5D3F-4A8B-9C6D-000000000001";
  const ID = "8C1D2E3F-4A5B-4C6D-8E7F-000000000001";
  const whole = { columns: 36, fitToScreen: true, mapPage: true, items: [{ entityId: `home_map.${FLOOR}`, gridCol: 0, gridRow: 0, colSpan: 36, rowSpan: 21 }] };

  it("is made by New page, with its columns and the map over the screen", () => {
    const form = startNewPage(newPageFor(newPageForm("Map", ["pad"], undefined, "iphone"), "ipad"), "map");
    expect(form.forKind).toBe("ipad");
    expect(newPageKinds(form, { pages: [] }, [watch, phone, pad])).toEqual(["ipad"]);
    expect(first(newPageDocument(form, { pages: [], mapFloorId: FLOOR }, ID, "ipad"))).toMatchObject(whole);
    expect(first(newPageDocument(form, { pages: [], mapFloorId: FLOOR }, ID, "iphone"))).not.toHaveProperty("columns");
    // A home of iPads alone says no kind.
    const bare = startNewPage(newPageForm("Map", ["pad"]), "map");
    expect([newPageKinds(bare, { pages: [] }, [pad]), newPageKinds(bare, { pages: [] }, [pad, phone]), newPageKinds(bare, { pages: [] }, [])]).toEqual([["ipad"], ["iphone"], ["iphone"]]);
    // Any other kind than those two starts over, as before.
    expect(newPageFor(form, "iphone").start).toBe("map");
    expect(newPageFor(form, "watch").start).toBe("empty");
    expect(startNewPage(newPageForm("Map", [], undefined, "both"), "map").forKind).toBe("iphone");
  });

  it("is what the map editor's Add page makes", () => {
    noteIpadPages(["ipad_pages"]);
    expect(first(homeMapPageDocument("ipad", ID, "Map", FLOOR))).toMatchObject(whole);
    const step = new HomeMapPageStep(() => undefined);
    step.owners = [PAD, PHONE];
    step.phones = true;
    expect(step.rows().map((r) => r.line)).toEqual([HOME_MAP_PAGE_LINES.ipad, HOME_MAP_PAGE_LINES.iphone]);
  });

  it("takes the whole screen when a page is made one", () => {
    const doc = (columns?: number): WatchPagesDocument => ({
      schemaVersion: 1,
      pages: [{ id: ID, name: "A", ...(columns === undefined ? {} : { columns }), groups: [], items: [{ id: ID, entityId: "light.a", gridCol: 0, gridRow: 0, colSpan: 3, rowSpan: 3 }] }],
    });
    for (const made of [makeWatchMapPage(doc(36), ID, FLOOR), setWatchMapPage(doc(36), ID, true, FLOOR)]) {
      expect(first(made).items).toEqual([expect.objectContaining({ colSpan: 36, rowSpan: 21 })]);
    }
    expect(first(makeWatchMapPage(doc(), ID, FLOOR)).items).toEqual([expect.objectContaining({ colSpan: 12, rowSpan: 6 })]);
  });
});
