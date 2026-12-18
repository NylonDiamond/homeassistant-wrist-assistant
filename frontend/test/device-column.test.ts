// The device column on the Devices tab (device-column.ts) and the addresses
// its rows link to (shell.ts).

import { describe, expect, it } from "vitest";
import { type DeviceColumnInput, deviceColumnPicked, deviceColumnSections } from "../src/device-column.js";
import { devicePartOf, devicePartPath, devicePath, settingsGroupOf, settingsGroupPath } from "../src/shell.js";
import { BEHAVES_GROUPS, SETTINGS_GROUPS } from "../src/watch-settings-nav.js";

const route = (path: string) => ({ prefix: "/wrist-assistant", path });

const input = (over: Partial<DeviceColumnInput> = {}): DeviceColumnInput => ({
  ownerId: "W1", kind: "watch", phones: true, word: "watch", pick: { part: "overview" },
  ...over,
});

const keys = (i: DeviceColumnInput) => deviceColumnSections(i).map((s) => [s.title ?? "", s.rows.map((r) => r.key)]);

describe("the device column", () => {
  it("lists a watch's Overview, then its Device settings, then its Setup", () => {
    expect(keys(input())).toEqual([
      ["", ["overview"]],
      ["Device settings", ["settings-gestures", "settings-pages", "settings-controls", "rooms", "point", "voice", "settings-cameras", "settings-notifications", "settings-sounds"]],
      ["Setup", ["settings-connection", "settings-pairing"]],
    ]);
  });

  it("gives an iPhone no Voice, and only the Settings groups its page has", () => {
    const sections = deviceColumnSections(input({ kind: "iphone", word: "iPhone", settingsGroups: ["gestures", "pages", "controls", "cameras", "connection", "pairing"] }));
    const all = sections.flatMap((s) => s.rows);
    expect(all.find((r) => r.key === "overview")?.sub).toBe("Everything on this iPhone");
    expect(all.some((r) => r.key === "voice")).toBe(false);
    expect(all.some((r) => r.key === "settings-notifications")).toBe(false);
    // An iPhone's Settings addresses carry /iphone in front.
    expect(all.find((r) => r.key === "settings-gestures")?.path).toBe(settingsGroupPath("W1", "gestures", true));
    expect(settingsGroupPath("W1", "gestures", true).startsWith("/iphone/")).toBe(true);
  });

  it("gives an iPhone on a home without phone pages its Overview alone, for its widgets", () => {
    expect(keys(input({ kind: "iphone", phones: false, word: "iPhone" }))).toEqual([["", ["overview"]]]);
  });

  it("has no rows for pages, status pages, menus or complications: the Overview shows them all", () => {
    const all = deviceColumnSections(input()).flatMap((s) => s.rows).map((r) => r.key);
    for (const key of ["pages", "status-pages", "menus", "complications"]) expect(all).not.toContain(key);
    // An old address of one of them lights the Overview.
    expect(deviceColumnPicked(deviceColumnSections(input({ pick: { part: "menus" } })))?.key).toBe("overview");
  });

  it("lights the picked row, and only it", () => {
    const sections = deviceColumnSections(input({ pick: { settings: "cameras" } }));
    expect(sections.flatMap((s) => s.rows).filter((r) => r.on).map((r) => r.key)).toEqual(["settings-cameras"]);
    expect(deviceColumnPicked(sections)?.label).toBe("Cameras");
    expect(deviceColumnPicked(deviceColumnSections(input({ pick: { screen: "point" } }))))
      .toMatchObject({ key: "point", label: "Point control" });
  });

  it("shows a part's unsaved changes on its row", () => {
    const rows = deviceColumnSections(input({ settingsUnsaved: new Map([["gestures", 2]]), screensUnsaved: new Set(["rooms"]) })).flatMap((s) => s.rows);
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
    // Its own address, so the column's Overview row opens it on a narrow page.
    expect(devicePartPath("W1", "overview")).toBe(`${devicePath("W1")}/overview`);
    expect(devicePartOf(route(devicePartPath("W1", "overview")))).toBe("overview");
    expect(devicePartPath("W1", "status-pages")).toBe(`${devicePath("W1")}/status-pages`);
    expect(devicePartOf(route(devicePartPath("W1", "status-pages")))).toBe("status-pages");
    expect(devicePartOf(route(devicePath("W1")))).toBeUndefined();
  });

  it("names the Settings group in the address, for a watch and an iPhone", () => {
    expect(settingsGroupOf(route(settingsGroupPath("W1", "cameras", false)))).toBe("cameras");
    expect(settingsGroupOf(route(settingsGroupPath("W1", "cameras", true)))).toBe("cameras");
  });
});

describe("the picked rows", () => {
  it("run into the pane at their right in that pane's colour, in both columns", async () => {
    const { deviceColumnStyles } = await import("../src/device-column.js");
    const text = deviceColumnStyles.map((c) => c.cssText).join("\n");
    expect(text).toContain("a.dc-row.on { position: relative;");
    expect(text).toContain(".hb.has-col button.hb-row.on { position: relative;");
    expect(text).toContain("background: var(--join)");
    expect(text).not.toContain("radial-gradient");
  });
});
