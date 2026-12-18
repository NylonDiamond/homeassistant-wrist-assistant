// The device column on the Devices tab (device-column.ts) and the addresses
// its rows link to (shell.ts).

import { describe, expect, it } from "vitest";
import { type DeviceColumnInput, deviceColumnPicked, deviceColumnSections } from "../src/device-column.js";
import { devicePartOf, devicePartPath, devicePath, settingsGroupOf, settingsGroupPath } from "../src/shell.js";
import { BEHAVES_GROUPS, SETTINGS_GROUPS } from "../src/watch-settings-nav.js";

const route = (path: string) => ({ prefix: "/wrist-assistant", path });

const input = (over: Partial<DeviceColumnInput> = {}): DeviceColumnInput => ({
  ownerId: "W1", kind: "watch", phones: true, word: "watch", pick: { part: "overview" },
  counts: { pages: 12, statusPages: 2, complications: 23 },
  ...over,
});

const keys = (i: DeviceColumnInput) => deviceColumnSections(i).map((s) => [s.title ?? "", s.rows.map((r) => r.key)]);

describe("the device column", () => {
  it("lists a watch's parts in three groups, under its Overview", () => {
    expect(keys(input())).toEqual([
      ["", ["overview"]],
      ["What it shows", ["pages", "status-pages", "menus", "complications"]],
      ["How it behaves", ["settings-gestures", "settings-pages", "settings-controls", "rooms", "point", "voice", "settings-cameras", "settings-notifications", "settings-sounds"]],
      ["Setup", ["settings-connection", "settings-pairing"]],
    ]);
  });

  it("gives an iPhone Widgets and no Voice, and only the Settings groups its page has", () => {
    const sections = deviceColumnSections(input({ kind: "iphone", word: "iPhone", settingsGroups: ["gestures", "pages", "controls", "cameras", "connection", "pairing"] }));
    const all = sections.flatMap((s) => s.rows);
    expect(all.find((r) => r.key === "complications")?.label).toBe("Widgets");
    expect(all.some((r) => r.key === "voice")).toBe(false);
    expect(all.some((r) => r.key === "settings-notifications")).toBe(false);
    // An iPhone's Settings addresses carry /iphone in front.
    expect(all.find((r) => r.key === "settings-gestures")?.path).toBe(settingsGroupPath("W1", "gestures", true));
    expect(settingsGroupPath("W1", "gestures", true).startsWith("/iphone/")).toBe(true);
  });

  it("gives an iPhone on a home without phone pages its Overview and Widgets alone", () => {
    expect(keys(input({ kind: "iphone", phones: false, word: "iPhone" }))).toEqual([["", ["overview"]], ["What it shows", ["complications"]]]);
  });

  it("lights the picked row, and only it", () => {
    const sections = deviceColumnSections(input({ pick: { settings: "cameras" } }));
    expect(sections.flatMap((s) => s.rows).filter((r) => r.on).map((r) => r.key)).toEqual(["settings-cameras"]);
    expect(deviceColumnPicked(sections)?.label).toBe("Cameras");
    expect(deviceColumnPicked(deviceColumnSections(input({ pick: { screen: "point" } }))))
      .toMatchObject({ key: "point", label: "Point control" });
  });

  it("counts what each part holds, and shows unsaved changes in place of the count", () => {
    const rows = deviceColumnSections(input({ settingsUnsaved: new Map([["gestures", 2]]), screensUnsaved: new Set(["rooms"]) })).flatMap((s) => s.rows);
    expect(rows.find((r) => r.key === "pages")?.count).toBe(12);
    expect(rows.find((r) => r.key === "complications")?.count).toBe(23);
    expect(rows.find((r) => r.key === "settings-gestures")?.unsaved).toBe(2);
    expect(rows.find((r) => r.key === "rooms")?.unsaved).toBe(1);
    expect(rows.find((r) => r.key === "settings-pages")?.unsaved).toBeUndefined();
  });

  it("gives every row a line under its name", () => {
    for (const kind of ["watch", "iphone"] as const) {
      for (const r of deviceColumnSections(input({ kind })).flatMap((s) => s.rows)) expect(r.sub.length).toBeGreaterThan(0);
    }
  });
});

describe("the Settings groups", () => {
  it("open on Gestures, with Connection and Pairing last, as Setup", () => {
    expect(SETTINGS_GROUPS[0]!.id).toBe("gestures");
    expect(SETTINGS_GROUPS.map((g) => g.id).slice(-2)).toEqual(["connection", "pairing"]);
    expect(SETTINGS_GROUPS.filter((g) => !BEHAVES_GROUPS.has(g.id)).map((g) => g.id)).toEqual(["connection", "pairing"]);
  });

  it("say what they hold by name", () => {
    expect(SETTINGS_GROUPS.find((g) => g.id === "pages")?.title).toBe("Moving between pages");
    expect(SETTINGS_GROUPS.find((g) => g.id === "controls")?.title).toBe("Lights, locks and sliders");
  });
});

describe("the column's addresses", () => {
  it("gives each part of a device's page its own address, and reads it back", () => {
    expect(devicePartPath("W1", "overview")).toBe(devicePath("W1"));
    expect(devicePartPath("W1", "status-pages")).toBe(`${devicePath("W1")}/status-pages`);
    expect(devicePartOf(route(devicePartPath("W1", "status-pages")))).toBe("status-pages");
    expect(devicePartOf(route(devicePath("W1")))).toBeUndefined();
  });

  it("names the Settings group in the address, for a watch and an iPhone", () => {
    expect(settingsGroupOf(route(settingsGroupPath("W1", "cameras", false)))).toBe("cameras");
    expect(settingsGroupOf(route(settingsGroupPath("W1", "cameras", true)))).toBe("cameras");
  });
});
