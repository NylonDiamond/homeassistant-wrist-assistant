// The wall's card on an iPad's Settings page (app repo
// docs/ipad_plan_2026-12.md, section 8): only an owner whose row says `form`
// "ipad" has it, its rows follow the switch, and a time and a sensor have
// their own controls. No DOM: the templates are flattened to text.

import { beforeEach, describe, expect, it } from "vitest";

import { readFileSync } from "node:fs";
import type { HassLike, OwnerSummary } from "../src/ha-api.js";
import { WatchSettings } from "../src/watch-settings-view.js";
import { watchBehaviorDefaults } from "../src/watch-settings.js";
import { folderWords, noteWall, settingsOf, WallFolders } from "../src/wall-settings.js";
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

beforeEach(() => noteWall(["wall_mode", "wall_needs", "frame_pictures", "pad_show"]));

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

describe("what this Home Assistant knows of the wall", () => {
  const keys = (caps?: string[]) => {
    noteWall(caps);
    return settingsOf("iphone", "ios", "ipad").find((s) => s.id === "wall")!.settings.map((s) => s.key);
  };
  const photos = () => settingsOf("iphone", "ios", "ipad").find((s) => s.id === "wall")!.settings.find((s) => s.key === "wallPhotos");

  it("shows a row only with what answers it", () => {
    const older = ["wallShowNeeds", "wallPhotos", "wallPhotoFolder", "wallPhotoEvery", "wallFromHome"];
    for (const key of older) expect(keys(["wall_mode"]), key).not.toContain(key);
    expect(keys(undefined)).toHaveLength(12);
    expect(keys(["wall_needs"]).filter((k) => older.includes(k))).toEqual(["wallShowNeeds", "wallPhotos", "wallPhotoEvery"]);
    expect(photos()!.options!.map((o) => o.value)).toEqual(["Off", "iPad"]);
    expect(keys(["frame_pictures"]).filter((k) => older.includes(k))).toEqual(["wallPhotos", "wallPhotoFolder", "wallPhotoEvery"]);
    expect(photos()!.options!.map((o) => o.value)).toEqual(["Off", "iPad", "Home"]);
    expect(keys(["pad_show"]).filter((k) => older.includes(k))).toEqual(["wallPhotos", "wallPhotoEvery", "wallFromHome"]);
    expect(keys(["wall_needs", "frame_pictures", "pad_show"])).toHaveLength(17);
  });

  it("says where the iPad's own photos are picked", () => {
    const text = page({ wallMode: true, wallPhotos: "iPad" }, "ipad").text;
    expect(text).toContain("Photos picked on the iPad");
    expect(text).toContain("They stay on that iPad");
    expect(text).not.toContain("Photos I pick on this iPad");
    expect(page({ wallMode: true }, "ipad").text).not.toContain("They stay on that iPad");
  });
});

describe("the folder of pictures", () => {
  const setting = settingsOf("iphone", "ios", "ipad").flatMap((s) => s.settings).find((s) => s.key === "wallPhotoFolder")
    ?? { key: "wallPhotoFolder", type: "media" as const, label: "Folder", default: "" };
  const id = (path: string) => `media-source://media_source/local${path}`;
  const some = [{ id: id(""), name: "Media", count: 1240 }, { id: id("/Photos"), name: "Photos", count: 1239 }, { id: id("/Photos/2024"), name: "Photos / 2024", count: 1 }];

  async function drawn(answer: unknown, value = "") {
    let draws = 0, asked = 0;
    const folders = new WallFolders(() => { draws += 1; });
    const hass = { connection: { sendMessagePromise: () => { asked += 1; return answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer); } } } as unknown as HassLike;
    const draw = () => flatten(folders.render(hass, setting, value, "", () => undefined));
    const first = draw();
    await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
    const then = draw();
    draw();
    return { first, then, draws, asked };
  }

  it("lists them with how many photos, asked once", async () => {
    const got = await drawn({ folders: some }, id("/Photos"));
    expect(got.first).toContain("Looking for folders");
    expect(got.then).toContain("1,240 photos");
    expect(got.then).toContain("1 photo<");
    expect(got.then.match(/aria-checked=true/g)).toHaveLength(1);
    expect(got.then).not.toContain("is gone");
    expect(got.asked).toBe(1);
    expect(got.draws).toBe(1);
  });

  it("says so without a folder, with one that is gone and when it cannot be read", async () => {
    expect((await drawn({ folders: [] })).then).toContain("has photos yet");
    const gone = (await drawn({ folders: some }, id("/Trips/Snow"))).then;
    expect(gone).toContain("or is gone");
    expect(gone).toContain("Trips / Snow");
    const failed = await drawn(new Error("no"), id("/Photos"));
    expect(failed.then).toContain("could not be read");
    expect(failed.asked).toBe(1);
  });

  it("has words for a folder that is not in the list", () => {
    expect(folderWords(id("/Photos/2024"))).toBe("Photos / 2024");
    expect(folderWords(id(""))).toBe("local");
  });
});
