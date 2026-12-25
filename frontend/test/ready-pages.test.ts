import { describe, expect, it } from "vitest";
import { newPageAsk, newPageForm, newPageRefusal, startNewPage } from "../src/watch-pages/new-page-sheet.js";
import type { LinkDevice } from "../src/watch-pages/devices.js";
import type { ReadyLivePage } from "../src/watch-pages/ready-page.js";
import { deviceDrawsLive, liveOffText, liveRefusal, readyAsk, readyOrder, readyPick } from "../src/watch-pages/ready-pages.js";

const NIGHT: ReadyLivePage = {
  kind: "night", name: "Good Night", icon: "moon.fill", line: "One button closes the day.", ready: true,
  ask: { what: "room", words: "Which bedroom", send: "area_id", options: [{ id: "bedroom", name: "Bedroom" }, { id: "guest", name: "Guest Room" }] },
};
const CAR: ReadyLivePage = { kind: "car", name: "Car", icon: "car.fill", line: "Before you go out.", ready: false, why: "No car yet" };
const HOME: ReadyLivePage = { kind: "home", name: "Home", icon: "house.fill", line: "The whole house.", ready: true };
const phone: LinkDevice = { ownerId: "iphone:A", name: "Alex's iPhone", kind: "iphone", appVersion: "3.3.0", appBuild: "6" };
const old: LinkDevice = { ownerId: "B", name: "Old Watch", kind: "watch", appVersion: "3.2.1" };
const pixel: LinkDevice = { ownerId: "C", name: "Pixel", kind: "iphone", appVersion: "3.2.0", platform: "android" };

describe("ready-made pages", () => {
  it("answer what they ask with the best guess until another is picked, and forget one that is gone", () => {
    expect(readyPick(NIGHT, undefined)).toBe("bedroom");
    expect(readyAsk(NIGHT, { night: "guest" })).toEqual({ kind: "night", live: true, area_id: "guest" });
    expect(readyAsk(NIGHT, { night: "attic" })).toEqual({ kind: "night", live: true, area_id: "bedroom" });
    expect(readyAsk(HOME, undefined)).toEqual({ kind: "home", live: true });
  });

  it("put those the home can fill first", () => {
    expect(readyOrder([CAR, NIGHT, HOME]).map((page) => page.kind)).toEqual(["night", "home", "car"]);
  });

  it("are for apps that draw live tiles", () => {
    expect([phone, old, pixel, { ...old, appVersion: null }].map(deviceDrawsLive)).toEqual([true, false, false, true]);
    expect(liveRefusal([phone])).toBeUndefined();
    expect(liveRefusal([phone, old])).toBe("Old Watch needs HouseLit 3.3. Update it, or untick it.");
    expect(liveRefusal([pixel])).toBe("Pixel needs a newer HouseLit. Update it, or untick it.");
    expect([{ ...pixel, appVersion: "3.3.0", appBuild: "6" }].map(deviceDrawsLive)).toEqual([true]);
  });

  it("know the builds of the first version that came before live tiles", () => {
    const early = { ...phone, appBuild: "5" };
    const { appBuild: _none, ...unsaid } = phone;
    expect([early, unsaid, { ...phone, appBuild: "12" }, { ...phone, appVersion: "3.3.1", appBuild: "1" }].map(deviceDrawsLive)).toEqual([false, false, true, true]);
    expect(liveRefusal([early])).toBe("Alex's iPhone needs a newer HouseLit. Update it, or untick it.");
  });

  it("say why a page's live tiles are plain buttons on a device", () => {
    expect(liveOffText([])).toBeUndefined();
    expect(liveOffText([phone])).toBeUndefined();
    expect(liveOffText([phone, old])).toBe("Old Watch needs HouseLit 3.3 for live tiles.");
    expect(liveOffText([old, pixel, { ...old, name: "Den Watch" }])).toBe("Old Watch, Pixel and Den Watch need a newer HouseLit for live tiles.");
  });

  it("refuse in the sheet only for a device that is ticked", () => {
    const ctx = { pages: [], ready: [NIGHT, CAR], devices: [phone, old] };
    const form = { ...startNewPage(newPageForm("Good Night", [phone.ownerId, old.ownerId], undefined, "both"), "ready"), ready: "night" };
    expect(newPageRefusal(form, ctx)).toBe("Old Watch needs HouseLit 3.3. Update it, or untick it.");
    const one = { ...form, forKind: "iphone" as const };
    expect(newPageRefusal(one, ctx)).toBeUndefined();
    expect(newPageAsk(one, ctx, "a", "iphone")).toEqual({ page_id: "A", name: "Good Night", device_kind: "iphone", kind: "night", live: true, area_id: "bedroom" });
    expect(newPageRefusal({ ...one, ready: "car" }, ctx)).toBe("No car yet");
    expect(newPageRefusal({ ...one, ready: undefined } as never, ctx)).toBe("Pick a ready-made page.");
  });
});
