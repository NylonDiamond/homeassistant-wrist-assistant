// A device's parts on the Devices tab (device-column.ts): its tabs and the
// rows of Settings and Setup, and the addresses they link to (shell.ts).

import { describe, expect, it } from "vitest";
import { html, nothing } from "lit";
import { flat } from "./library-editor-home.js";
import { type DeviceColumnInput, deviceColumnPicked, deviceColumnSections, deviceSettingsGroups, deviceSettingsRows, deviceTabs, renderDevicePageTabs, renderDeviceSettingsCard, renderDeviceStack } from "../src/device-column.js";
import { devicePartOf, devicePartPath, devicePath, settingsGroupOf, settingsGroupPath } from "../src/shell.js";
import { BEHAVES_GROUPS, SETTINGS_GROUPS, groupsOfKind } from "../src/watch-settings-nav.js";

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

  it("keep the wall to an iPad", () => {
    const ids = (iphone: boolean, pad?: boolean) => groupsOfKind(iphone, pad).map((g) => g.id);
    expect(ids(true, true)).toContain("wall");
    expect(ids(true, true).filter((id) => id !== "wall")).toEqual(ids(true));
    expect(ids(false, true)).toEqual(ids(false));
    for (const kind of ["watch", "iphone"] as const) {
      expect(deviceColumnSections(input({ kind })).flatMap((s) => s.rows).map((r) => r.key)).not.toContain("settings-wall");
    }
    const groups = groupsOfKind(true, true).map((g) => g.id);
    expect(deviceColumnSections(input({ kind: "iphone", settingsGroups: groups })).flatMap((s) => s.rows).map((r) => r.key)).toContain("settings-wall");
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

describe("the device page's tabs", () => {
  it("are What's on it, Settings and Setup, each going to its lit row or its first", () => {
    const tabs = deviceTabs(deviceColumnSections(input({ pick: { settings: "cameras" } })));
    expect(tabs.map((t) => [t.key, t.label, t.on])).toEqual([["on", "What's on it", false], ["settings", "Settings", true], ["setup", "Setup", false]]);
    expect(tabs[1]!.path).toBe(settingsGroupPath("W1", "cameras", false));
    expect(tabs[2]!.path).toBe(settingsGroupPath("W1", "connection", false));
  });

  it("keeps every row visible and mounts only the expanded editor", () => {
    for (const id of ["gestures", "connection", "pairing"]) {
      const tab = deviceTabs(deviceColumnSections(input({ pick: { settings: id } }))).find((t) => t.on)!;
      const draw = (open: boolean) => flat(renderDeviceStack(tab, open, html`<div>Editor</div>`, () => undefined));
      const closed = draw(false);
      const opened = draw(true);
      for (const row of tab.rows) expect(closed).toContain(row.label);
      expect(closed).not.toContain("<div>Editor</div>");
      expect(opened.match(/aria-expanded=true/g)).toHaveLength(1);
      expect(opened.match(/<div>Editor<\/div>/g)).toHaveLength(1);
    }
  });

  it("light Settings for Rooms, Point control and Voice too", () => {
    const tabs = deviceTabs(deviceColumnSections(input({ pick: { screen: "voice" } })));
    expect(tabs.find((t) => t.on)?.key).toBe("settings");
  });

  it("add up the unsaved changes of their rows", () => {
    const tabs = deviceTabs(deviceColumnSections(input({ settingsUnsaved: new Map([["gestures", 2], ["sounds", 1]]) })));
    expect(tabs.find((t) => t.key === "settings")?.unsaved).toBe(3);
  });

  it("are one tab for an iPhone with its widgets alone, which the page does not draw", () => {
    const tabs = deviceTabs(deviceColumnSections(input({ kind: "iphone", phones: false, word: "iPhone" })));
    expect(tabs.map((t) => t.key)).toEqual(["on"]);
    expect(renderDevicePageTabs(tabs, "Phone", (p) => p, () => undefined)).toBe(nothing);
  });
});

describe("the device page's Settings card (mocks A5 and A6, 2026-12-19)", () => {
  it("lists Settings with Connection and Pairing last, as one list", () => {
    const rows = deviceSettingsRows(deviceColumnSections(input()));
    expect(rows.map((r) => r.key).slice(-2)).toEqual(["settings-connection", "settings-pairing"]);
    expect(rows.map((r) => r.key)).not.toContain("overview");
  });

  it("has no rows for an iPhone with its widgets alone", () => {
    expect(deviceSettingsRows(deviceColumnSections(input({ kind: "iphone", phones: false, word: "iPhone" })))).toEqual([]);
  });

  it("puts the rows in three groups, as a settings app does (mock A6)", () => {
    const groups = deviceSettingsGroups(deviceSettingsRows(deviceColumnSections(input())));
    expect(groups.map((g) => g.title)).toEqual(["Controls", "Alerts and sound", "Home and connection"]);
    expect(groups.flatMap((g) => g.rows).length).toBe(deviceSettingsRows(deviceColumnSections(input())).length);
    expect(groups[2]!.rows.map((r) => r.key)).toEqual(["rooms", "settings-connection", "settings-pairing"]);
    // An iPhone has only Cameras in the middle group.
    const phone = deviceSettingsGroups(deviceSettingsRows(deviceColumnSections(input({ kind: "iphone", phones: true, word: "iPhone" }))));
    expect(phone.map((g) => g.title)).toEqual(["Controls", "Video", "Home and connection"]);
  });

  it("draws every row as a link to it, in its group, with nothing open", () => {
    const groups = deviceSettingsGroups(deviceSettingsRows(deviceColumnSections(input())));
    const drawn = flat(renderDeviceSettingsCard(groups, (p) => p, () => undefined, html`<input placeholder="Find a setting">`, {
      body: html`<div>Editor</div>`, closePath: "/devices/W1", onFindFocus: () => undefined,
    }));
    for (const row of groups.flatMap((g) => g.rows)) expect(drawn).toContain(row.label);
    expect(drawn.match(/class="db-glab"/g)).toHaveLength(3);
    expect(drawn).toContain("Find a setting");
    expect(drawn).not.toContain("<div>Editor</div>");
  });

  it("opens a row's settings under that row, in its group, tinted its colour, the row linking back to the device's page", () => {
    const groups = deviceSettingsGroups(deviceSettingsRows(deviceColumnSections(input())));
    const cameras = groups.flatMap((g) => g.rows).find((r) => r.key === "settings-cameras")!;
    const drawn = flat(renderDeviceSettingsCard(groups, (p) => p, () => undefined, html`<input>`, {
      openKey: "settings-cameras", body: html`<div>Editor</div>`, closePath: "/devices/W1", onFindFocus: () => undefined,
    }));
    expect(drawn.match(/<div>Editor<\/div>/g)).toHaveLength(1);
    const at = drawn.indexOf("<div>Editor</div>");
    expect(at).toBeGreaterThan(drawn.indexOf("data-set=settings-cameras"));
    expect(at).toBeLessThan(drawn.indexOf("Home and connection"));
    expect(drawn).toContain(`class="db-drw hb-own pref-body" style=--tint:${cameras.hue}`);
    expect(drawn.match(/aria-expanded=true/g)).toHaveLength(1);
    expect(drawn).toContain("/devices/W1");
  });
});
