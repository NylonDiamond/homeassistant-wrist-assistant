// The Devices page's own sums: what a device is called on its person's box,
// how big the front page draws them, how a Library list fits its room, and
// what the top bar's search finds.

import { describe, expect, it } from "vitest";

import { type FrontDevice, type FrontPerson, allDevices, deviceById, frontFit, shortDeviceName, tinyNames, waitingDevices } from "../src/devices/model.js";
import { cardGrid, onDevicesWord } from "../src/library/card.js";
import { findItems } from "../src/library/find-items.js";
import { libraryStore } from "../src/library/store.js";
import { CHEN, CHEN_MENU, DEVICES, JESSE, LIGHTS, LONELY, PHONE } from "./library-fixture.js";
import { fakeHome } from "./library-tab-fake.js";

const dev = (id: string, name: string, more: Partial<FrontDevice> = {}): FrontDevice => ({
  id, name, kind: "iphone", pad: false, noun: "iPhone", state: "synced", status: "", model: { name: "iPhone", sure: false }, waitsForIphone: false, phoneMoves: undefined, seedWaits: false, seedMayLand: false, ...more,
});
const person = (name: string, ...devices: FrontDevice[]): FrontPerson => ({ key: name, name, devices });

describe("a device's short name", () => {
  it("leaves out what only the maker cares for, and its person's name", () => {
    expect(shortDeviceName("iPad Pro 11-inch (M4)")).toBe("iPad Pro");
    const names = tinyNames(person("Jesse Sample", dev("a", "iPhone 15 Pro JESSE"), dev("b", "Jesse's Apple Watch", { kind: "watch", noun: "watch" })));
    expect([...names.values()]).toEqual(["15 Pro", "Watch"]);
  });

  it("keeps two devices apart, and never leaves one without a name", () => {
    expect([...tinyNames(person("Jo", dev("a", "iPhone 15"), dev("b", "15"))).values()]).toEqual(["iPhone 15", "15"]);
    expect([...tinyNames(person("Jo", dev("a", "iPhone"))).values()]).toEqual(["iPhone"]);
  });
});

describe("the people's devices", () => {
  const people = [
    person("A", dev("a1", "One", { state: "asleep" }), dev("a2", "Two", { state: "waiting" })),
    person("B", dev("b1", "Three", { state: "rejected" }), dev("b2", "Four", { state: "gone" })),
  ];

  it("puts the asleep ones last, and knows which wait for changes", () => {
    expect(allDevices(people).map((d) => d.id)).toEqual(["a2", "b1", "b2", "a1"]);
    expect(waitingDevices(people).map((d) => d.id)).toEqual(["a2", "b1"]);
    expect(deviceById(people, "B2")?.name).toBe("Four");
    expect(deviceById(people, "zz")).toBeUndefined();
  });
});

describe("the front page's size", () => {
  const home = [person("A", dev("1", "Phone"), dev("2", "Watch", { kind: "watch" })), person("B", dev("3", "Phone"), dev("4", "Watch", { kind: "watch" }))];

  it("grows with the window, and stops where it can still be read", () => {
    const sizes = [700, 900, 1100].map((w) => frontFit(home, w, w * 0.6, 24).size);
    expect(sizes[0]!).toBeLessThan(sizes[1]!);
    expect(sizes[1]!).toBeLessThan(sizes[2]!);
    expect(frontFit(home, 300, 200, 24).size).toBe(0.62);
    expect(frontFit(home, 9000, 9000, 24).size).toBeLessThanOrEqual(1.75);
  });

  it("puts people one above the other in a tall window, and side by side in a wide one", () => {
    expect(frontFit(home, 560, 1600, 24).stacked).toBe(true);
    expect(frontFit(home, 1800, 560, 24).stacked).toBe(false);
  });
});

describe("a Library list's pictures", () => {
  it("fill the row without a card growing past its share, two to a row on a phone", () => {
    for (const room of [358, 640, 900, 1368]) {
      const grid = cardGrid("phone", room, 20);
      const gap = room < 480 ? 14 : 24;
      expect(grid.cols * grid.width + (grid.cols - 1) * gap, String(room)).toBeLessThanOrEqual(room);
    }
    expect(cardGrid("watch", 358, 20).cols).toBe(2);
    // A few cards keep the size they have in a full row.
    expect(cardGrid("phone", 1368, 2)).toMatchObject({ cols: 2, width: cardGrid("phone", 1368, 20).width });
  });

  it("say where a thing is", () => {
    expect(onDevicesWord([], DEVICES)).toBe("Not on a device");
    expect(onDevicesWord([CHEN], DEVICES)).toBe("Chen Watch");
    expect(onDevicesWord([CHEN, JESSE], DEVICES)).toBe("2 devices");
  });
});

describe("the search in the top bar", () => {
  it("finds pages, status pages and menus by name, on the device on screen when it has them", async () => {
    const home = fakeHome();
    await libraryStore(home.hass).refresh();
    const nameOf = (id: string) => DEVICES.find((d) => d.ownerId === id)?.name;
    const find = (text: string, here?: string) => findItems(home.hass, text, here, nameOf);
    expect(find("light")[0]).toMatchObject({ kind: "pages", id: LIGHTS, owner: CHEN, detail: "Chen Watch" });
    expect(find("chen")).toMatchObject([{ kind: "menus", id: CHEN_MENU }]);
    const both = find("new page 1", PHONE)[0];
    expect(both).toMatchObject({ kind: "pages", owner: PHONE, detail: "Jesse Apple Watch and iPhone 15 Pro" });
    expect(find("zz")).toEqual([]);
    const lonely = home.lib.pages[LONELY]!.item as { name: string };
    expect(find(lonely.name.toLowerCase()).find((f) => f.id === LONELY)).toMatchObject({ detail: "Not on a device" });
  });
});
