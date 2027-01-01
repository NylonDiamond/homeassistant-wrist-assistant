// The wall's card on an iPad's Settings page (app repo
// docs/ipad_plan_2026-12.md, section 8): only an owner whose row says `form`
// "ipad" has it, its rows follow the switch, and a time and a sensor have
// their own controls. No DOM: the templates are flattened to text.

import { describe, expect, it } from "vitest";

import { readFileSync } from "node:fs";
import type { HassLike, OwnerSummary } from "../src/ha-api.js";
import { WatchSettings } from "../src/watch-settings-view.js";
import { watchBehaviorDefaults } from "../src/watch-settings.js";
import { WATCH_SETTING_LOOK } from "../src/watch-settings-look.js";

interface Tpl { strings: readonly string[]; values: unknown[] }
const isTpl = (node: unknown): node is Tpl => typeof node === "object" && node !== null && "strings" in node && "values" in node;

function flatten(node: unknown): string {
  if (node === undefined || node === null || typeof node === "symbol") return "";
  if (Array.isArray(node)) return node.map(flatten).join("");
  if (isTpl(node)) return node.strings.map((s, i) => s + (i < node.values.length ? flatten(node.values[i]) : "")).join("");
  return typeof node === "function" || typeof node === "object" ? "" : String(node);
}

function page(document: Record<string, unknown>, form?: "ipad", group = "wall") {
  const host = {
    addController: () => undefined, removeController: () => undefined, requestUpdate: () => undefined,
    updateComplete: Promise.resolve(true), renderRoot: { querySelector: () => null },
  };
  const ws = new WatchSettings(host as unknown as ConstructorParameters<typeof WatchSettings>[0]);
  const owners = [{
    owner_watch_id: "p1", device_name: "Kitchen iPad", device_kind: "iphone", platform: "ios", phone_pages: true, paired_iphone_name: null,
    app_version: "3.4.0", screen_size: null, complication_count: 0, token: 1, is_orphan: false, ...(form === undefined ? {} : { form }),
  } as unknown as OwnerSummary];
  Object.assign(ws as object, {
    open: true, phones: true, ownerId: "p1", device: "iphone", shownOwner: owners[0], group,
    record: {
      kind: "behavior", revision: 3, hash: null, updated_at: null, updated_by: "panel", delivered_revision: 3, delivered_at: null,
      document: { ...watchBehaviorDefaults(), ...document },
    },
  });
  const hass = { states: {}, user: { is_admin: true } } as unknown as HassLike;
  return { ws, text: flatten(ws.render(hass, owners)) };
}

const row = (key: string) => `data-key=${key}`;

describe("the wall's settings", () => {
  it("are an iPad's alone", () => {
    expect(page({}, "ipad").ws.groupsFor("p1")).toContain("wall");
    expect(page({}).ws.groupsFor("p1")).not.toContain("wall");
    expect(page({}).text).not.toContain(row("wallMode"));
  });

  it("open with two switches, and the rest once it is on", () => {
    const off = page({}, "ipad").text;
    expect(off).toContain(row("wallMode"));
    // Home Assistant shows things on an iPad without the clock too.
    expect(off).toContain(row("wallFromHome"));
    expect(off).not.toContain(row("wallReturnAfter"));
    expect(off).not.toContain(row("wallNightFrom"));
    const closed = ["wallMotionAway", "wallPhotoFolder", "wallPhotoEvery"];
    const on = page({ wallMode: true }, "ipad").text;
    for (const key of Object.keys(WATCH_SETTING_LOOK).filter((k) => k.startsWith("wall") && !closed.includes(k))) expect(on, key).toContain(row(key));
    for (const key of closed) expect(on, key).not.toContain(row(key));
    expect(page({ wallMode: true, wallPhotos: "iPad" }, "ipad").text).toContain(row("wallPhotoEvery"));
    expect(page({ wallMode: true, wallPhotos: "Home" }, "ipad").text).toContain(row("wallPhotoFolder"));
    expect(page({ wallMode: true, wallMotionEntityId: "binary_sensor.hall" }, "ipad").text).toContain(row("wallMotionAway"));
  });

  it("draw a time as a clock control and the light in percent", () => {
    const on = page({ wallMode: true, wallNightFrom: "21:30" }, "ipad").text;
    expect(on).toContain(`<input type="time" .value=21:30`);
    expect(on).toContain("%");
  });

  it("know every device row the integration sends by its `form`", () => {
    expect(readFileSync(new URL("../src/ha-api.ts", import.meta.url), "utf8")).toContain(`form?: "ipad" | null;`);
  });
});
