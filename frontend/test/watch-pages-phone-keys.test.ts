// The four tile keys only the iPhone reads (plan phase 2): a live camera, a
// chart under a sensor, a media player's artwork and controls, and a
// template's line limit. On an iPhone's editor each is a card in its natural
// place with the iPhone tag; on a watch's editor they sit in one
// "iPhone extras" card, last, open as every card starts. The rules files name the keys the device table
// gives the iPhone alone.
//
// No DOM: each view is drawn to its Lit templates, read as text, and its
// controls are pressed by calling the handler the template holds for them
// with a stand-in event. The host is a real draft, so every press is an
// edit.
//
// Plan: app repo docs/phone_native_pages_plan_2026-10.md, phase 2; the names
// in docs/phone_native_contract.md.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import tileDevicesTable from "../src/watch-pages/tile-devices.json";
import tileSpecial from "../src/watch-pages/tile-special.json";
import tileStyling from "../src/watch-pages/tile-styling.json";
import pageKeys from "../src/watch-pages/page-keys.json";
import { SymbolBrowser } from "../src/symbols.js";
import { WatchPagesDraft } from "../src/watch-pages/draft.js";
import { NO_ICONS, type TileSettingsHost } from "../src/watch-pages/editor-host.js";
import { FOLD_STORE_KEY } from "../src/watch-pages/fold-memory.js";
import { type WatchPage, type WatchPageTile, type WatchPagesDocument, tileDevices } from "../src/watch-pages/model.js";
import {
  WATCH_PHONE_SETTING_KEYS,
  setWatchCameraFullScreenStream,
  setWatchCameraTileLive,
  setWatchCameraTileStream,
  setWatchSensorChart,
  setWatchTileControl,
  watchCameraFullScreenStream,
  watchCameraTileLive,
  watchCameraTileStream,
  watchLightDims,
  watchSliderTarget,
  watchPhoneKeyChanged,
  watchPhoneKeyKinds,
  watchPhoneKeysOf,
  watchTileControl,
  watchTileIsSlider,
} from "../src/watch-pages/phone-keys-model.js";
import {
  WATCH_PHONE_EXTRAS_HINT,
  watchPhoneExtrasTitle,
  watchPhoneKeySummary,
  watchSensorChartMenu,
  watchTileSectionsFor,
  watchTileSliderHelp,
  watchTileSliderNote,
} from "../src/watch-pages/tile-settings-options.js";
import { renderTileSettings, tileInspectorSections, tileSettingsFoldIds } from "../src/watch-pages/tile-settings.js";

// The views ask for the focused field (`document.activeElement`); Node has
// no document.
(globalThis as { document?: unknown }).document ??= { activeElement: null };
(globalThis as { HTMLElement?: unknown }).HTMLElement ??= class {};
(globalThis as { HTMLInputElement?: unknown }).HTMLInputElement ??= class {};

const PAGE = "C3A0E000-0000-4000-8000-0000000000AA";
const TILE = "C3A0E000-0000-4000-8000-000000000001";
const TEMPLATE = "template.C3A0E000-0000-4000-8000-0000000000B2";
const GROUP = "multicam.C3A0E000-0000-4000-8000-0000000000B3";

// ── reading templates ────────────────────────────────────────────────────

interface Tpl {
  strings: readonly string[];
  values: unknown[];
}

function isTpl(node: unknown): node is Tpl {
  return typeof node === "object" && node !== null && "strings" in node && "values" in node;
}

function flatten(node: unknown): string {
  if (node === undefined || node === null || typeof node === "symbol") return "";
  if (Array.isArray(node)) return node.map(flatten).join("");
  if (isTpl(node)) return node.strings.map((s, i) => s + (i < node.values.length ? flatten(node.values[i]) : "")).join("");
  if (typeof node === "function" || typeof node === "object") return "";
  return String(node);
}

function templates(node: unknown, out: Tpl[] = []): Tpl[] {
  if (Array.isArray(node)) for (const n of node) templates(n, out);
  else if (isTpl(node)) {
    out.push(node);
    for (const v of node.values) templates(v, out);
  }
  return out;
}

/** The `event` handler of the smallest template whose text holds `marker`
 * and that binds the event itself. */
function handler(root: unknown, marker: string, event: string): (e?: unknown) => void {
  const found = templates(root)
    .map((t) => {
      let text = "";
      let fn: unknown;
      t.strings.forEach((s, i) => {
        text += s;
        if (i >= t.values.length) return;
        const v = t.values[i];
        if (typeof v === "function" && s.trimEnd().endsWith(event)) fn ??= v;
        text += flatten(v);
      });
      return { text, fn };
    })
    .filter((c) => c.text.includes(marker) && c.fn !== undefined)
    .sort((a, b) => a.text.length - b.text.length);
  if (found.length === 0) throw new Error(`no ${event} handler near ${marker}`);
  return found[0]!.fn as (e?: unknown) => void;
}

const check = (root: unknown, marker: string, on: boolean) => handler(root, marker, "@change=")({ target: { checked: on } });
const pick = (root: unknown, marker: string, value: string) => handler(root, marker, "@change=")({ target: { value } });
/** The button `text` of the segmented row labelled `label` pressed. */
const segPick = (root: unknown, label: string, text: string) => {
  const group = templates(root).find((t) => flatten(t).includes(`role="radiogroup" aria-label=${label}>`));
  if (group === undefined) throw new Error(`no ${label} buttons`);
  handler(group, `>${text}</button>`, "@click=")({ currentTarget: null });
};
/** A card's head pressed, as a click on its title row. */
const fold = (root: unknown, title: string) => handler(root, `<h4>${title}`, "@click=")();

// ── a host on a real draft ───────────────────────────────────────────────

function tileHost(entityId: string, extra: Record<string, unknown>, device?: "watch" | "iphone", states: Record<string, unknown> = {}) {
  const draft = new WatchPagesDraft({ schemaVersion: 1, pages: [{ id: PAGE, name: "Living", items: [{ id: TILE, entityId, ...extra }] }] }, 1);
  const pageNow = () => (draft.document.pages as WatchPage[])[0]!;
  const host = {
    hass: { states },
    icons: NO_ICONS,
    symbols: new SymbolBrowser(() => undefined),
    get document() { return draft.document; },
    device,
    pageId: PAGE,
    get page() { return pageNow(); },
    otherPages: [],
    catalog: undefined,
    cameraRefreshDefaults: { on: true, debounce: "5" },
    behavior: undefined,
    musicAssistant: undefined,
    cloudTTS: undefined,
    templateRenders: new Map(),
    deviceSiblings: () => ({ selects: [], switches: [], sensors: [], all: [] }),
    loadImageSize: async () => undefined,
    smartRuleId: undefined,
    selectSmartRule: () => undefined,
    busy: false,
    uiState: new Map<string, unknown>(),
    apply: (next: WatchPagesDocument) => draft.apply(next),
    endCoalesce: () => draft.endCoalesce(),
    selectTile: () => undefined,
    requestUpdate: () => undefined,
    tileId: TILE,
    get tile() { return ((pageNow().items as WatchPageTile[] | undefined) ?? []).find((t) => t.id === TILE) ?? ({} as WatchPageTile); },
  } as unknown as TileSettingsHost;
  return { host, tile: () => host.tile };
}

/** The inspector as the page editor draws it, without the Size rows. */
const draw = (host: TileSettingsHost) => renderTileSettings(host, { sections: tileInspectorSections(host) });

/** The card titles in the order they are drawn. */
const titles = (root: unknown) => [...flatten(root).matchAll(/<h4>([^<]*)/g)].map((m) => m[1]!.trim());

// ── the tables ───────────────────────────────────────────────────────────

describe("the rules files and the device table", () => {
  const phoneKeys = Object.entries((tileDevicesTable as { keys: Record<string, string[]> }).keys)
    .filter(([, d]) => d.length === 1 && d[0] === "iphone")
    .map(([k]) => k);

  it("name exactly the keys the device table gives the iPhone alone, each a page-keys.json tile key", () => {
    const declared = [
      tileSpecial.camera.live.key,
      tileSpecial.camera.stream.key,
      tileSpecial.camera.fullScreen.key,
      tileStyling.phone.sensorChart.key,
      tileStyling.phone.mediaArtwork.key,
      tileStyling.phone.tileControl.key,
    ];
    expect([...declared].sort()).toEqual([...phoneKeys].sort());
    expect([...WATCH_PHONE_SETTING_KEYS].sort()).toEqual([...phoneKeys].sort());
    const tileKeys = (pageKeys as unknown as { types: { tile: { keys: Record<string, unknown> } } }).types.tile.keys;
    for (const key of WATCH_PHONE_SETTING_KEYS) expect(Object.hasOwn(tileKeys, key), key).toBe(true);
  });

  it("offer each key on kinds both devices draw, as the contract lists them", () => {
    expect(watchPhoneKeyKinds("cameraTileLive")).toEqual(["camera", "multicam"]);
    expect(watchPhoneKeyKinds("cameraTileStream")).toEqual(["camera", "multicam"]);
    expect(watchPhoneKeyKinds("cameraFullScreenStream")).toEqual(["camera", "multicam"]);
    expect(watchPhoneKeyKinds("sensorChart")).toEqual(["sensor", "binary_sensor"]);
    expect(watchPhoneKeyKinds("mediaArtwork")).toEqual(["media_player"]);
    expect(watchPhoneKeyKinds("tileControl")).toEqual(["light", "fan", "cover", "valve", "media_player"]);
    for (const key of WATCH_PHONE_SETTING_KEYS) {
      for (const kind of watchPhoneKeyKinds(key)) expect(tileDevices(kind), `${key} on ${kind}`).toEqual(["watch", "iphone"]);
    }
  });

  it("give a tile its kind's key and no other", () => {
    expect(watchPhoneKeysOf({ entityId: "camera.door" })).toEqual(["cameraTileLive", "cameraTileStream", "cameraFullScreenStream"]);
    expect(watchPhoneKeysOf({ entityId: GROUP })).toEqual(["cameraTileLive", "cameraTileStream", "cameraFullScreenStream"]);
    expect(watchPhoneKeysOf({ entityId: "binary_sensor.door" })).toEqual(["sensorChart"]);
    expect(watchPhoneKeysOf({ entityId: "media_player.kitchen" })).toEqual(["mediaArtwork", "tileControl"]);
    for (const id of ["fan.a", "cover.a", "valve.a"]) expect(watchPhoneKeysOf({ entityId: id })).toEqual(["tileControl"]);
    expect(watchPhoneKeysOf({ entityId: TEMPLATE })).toEqual([]);
    expect(watchPhoneKeysOf({ entityId: "light.desk" })).toEqual(["tileControl"]);
    expect(watchPhoneKeysOf({ entityId: "switch.desk" })).toEqual([]);
    // A TV drawn as a remote is no media tile on either device.
    expect(watchPhoneKeysOf({ entityId: "media_player.lounge_tv" }, { "media_player.lounge_tv": { state: "on", attributes: { device_class: "tv" } } })).toEqual([]);
  });

  it("refuse a value the iPhone could not read, and a kind that has no such key", () => {
    const doc: WatchPagesDocument = { schemaVersion: 1, pages: [{ id: PAGE, name: "Living", items: [
      { id: TILE, entityId: "light.desk" },
      { id: "T2", entityId: "sensor.power" },
    ] }] };
    expect(setWatchCameraTileLive(doc, PAGE, TILE, true)).toBe(doc);
    expect(setWatchCameraTileStream(doc, PAGE, TILE, "main")).toBe(doc);
    expect(setWatchCameraFullScreenStream(doc, PAGE, TILE, "sd")).toBe(doc);
    expect(setWatchSensorChart(doc, PAGE, "T2", "30d")).toBe(doc);
  });
});

// ── where the sections sit ───────────────────────────────────────────────

describe("the sections on each device", () => {
  it("put the key in its natural place on an iPhone and in the group last on a watch", () => {
    const camera = { entityId: "camera.door" };
    expect(watchTileSectionsFor(camera, {}, "iphone")).toEqual(["special", "phone", "icon", "text", "border", "action", "visibility", "background"]);
    expect(watchTileSectionsFor(camera, {}, "watch")).toEqual(["special", "icon", "text", "border", "action", "visibility", "background", "phoneExtras"]);
    expect(watchTileSectionsFor({ entityId: "sensor.power" }, {}, "iphone")).toEqual(["icon", "state", "phone", "text", "border", "action", "visibility", "background"]);
    expect(watchTileSectionsFor({ entityId: "media_player.kitchen" }, {}, "iphone").slice(0, 3)).toEqual(["icon", "state", "phone"]);
    expect(watchTileSectionsFor({ entityId: TEMPLATE }, {}, "iphone").slice(0, 2)).toEqual(["special", "icon"]);
    // A tile with no phone key is as before on both devices.
    for (const device of ["watch", "iphone"] as const) {
      expect(watchTileSectionsFor({ entityId: "switch.desk" }, {}, device)).toEqual(["icon", "text", "border", "action", "visibility", "background"]);
    }
    expect(watchTileSectionsFor({ entityId: "light.desk" }, {}, "iphone")).toContain("phone");
    expect(watchTileSectionsFor({ entityId: "light.desk" }, {}, "watch").at(-1)).toBe("phoneExtras");
  });

  it("let Collapse all know the watch's group starts open, as every card does", () => {
    const { host } = tileHost("camera.door", {}, "watch");
    expect(tileSettingsFoldIds(host, tileInspectorSections(host)).at(-1)).toEqual({ module: "tile-settings", section: "phoneExtras" });
  });
});

// ── one test per section ─────────────────────────────────────────────────

/** On an iPhone: the card is drawn open with the iPhone tag, right after
 * `before`, and its control writes through `press`. On a watch: one open
 * "iPhone extras" card, last, with the hint and the rows under it; the same
 * control writes the same key, and a fold puts the rows away. */
function sectionChecks(opts: {
  entityId: string;
  extra?: Record<string, unknown>;
  title: string;
  label: string;
  help: string;
  before: string;
  press: (root: unknown, host: TileSettingsHost) => void;
  wrote: (tile: WatchPageTile) => void;
}) {
  const phone = tileHost(opts.entityId, opts.extra ?? {}, "iphone");
  const drawn = draw(phone.host);
  const text = flatten(drawn);
  const order = titles(drawn);
  expect(order[order.indexOf(opts.before) + 1]).toBe(`${opts.title}`);
  expect(text).toMatch(new RegExp(`<h4>${opts.title}<span class="ts-dev-tag"[^>]*>[^]*?Phone</span>`));
  expect(text).toContain(opts.label);
  expect(text).toContain(opts.help);
  expect(text).not.toContain(watchPhoneExtrasTitle());
  opts.press(drawn, phone.host);
  opts.wrote(phone.tile());

  const watch = tileHost(opts.entityId, opts.extra ?? {}, "watch");
  const open = draw(watch.host);
  expect(titles(open).at(-1)).toBe(watchPhoneExtrasTitle());
  expect(titles(open)).not.toContain(opts.title);
  const openText = flatten(open);
  expect(openText).toContain(`<p class="hint">${WATCH_PHONE_EXTRAS_HINT}</p>`);
  expect(openText).toMatch(new RegExp(`<span>${opts.title}</span><span class="ts-dev-tag"`));
  expect(openText).toContain(opts.label);
  expect(openText).toContain(opts.help);
  opts.press(open, watch.host);
  opts.wrote(watch.tile());
  fold(draw(watch.host), watchPhoneExtrasTitle());
  const folded = flatten(draw(watch.host));
  expect(folded).toContain(WATCH_PHONE_EXTRAS_HINT);
  expect(folded).not.toContain(opts.help);
}

describe("Live video", () => {
  it("is a switch on a camera that writes cameraTileLive true, and folds on a watch", () => {
    sectionChecks({
      entityId: "camera.door",
      title: "Live video",
      label: "Live video in the tile",
      help: "Off by default, so the tile shows snapshots. On, it plays live video while it is on screen. Up to 12 cameras play at once; the rest show snapshots.",
      before: "Camera",
      press: (root) => check(root, "Live video in the tile", true),
      wrote: (t) => expect(t.cameraTileLive).toBe(true),
    });
  });

  it("is off for a tile without the key, and removes the key when switched off again, on a camera group too", () => {
    expect(watchCameraTileLive({ entityId: "camera.door" })).toBe(false);
    expect(watchCameraTileLive({ entityId: "camera.door", cameraTileLive: "yes" })).toBe(false);
    expect(watchCameraTileLive({ entityId: "camera.door", cameraTileLive: true })).toBe(true);
    // A false stored while the default was on still reads as off.
    expect(watchCameraTileLive({ entityId: "camera.door", cameraTileLive: false })).toBe(false);
    expect(watchPhoneKeyChanged({ entityId: "camera.door", cameraTileLive: false }, "cameraTileLive")).toBe(false);
    expect(watchPhoneKeyChanged({ entityId: "camera.door", cameraTileLive: true }, "cameraTileLive")).toBe(true);
    expect(watchPhoneKeySummary({ entityId: "camera.door", cameraTileLive: true }, "cameraTileLive")).toBe("Live");
    expect(watchPhoneKeySummary({ entityId: "camera.door" }, "cameraTileLive")).toBe("");
    const { host, tile } = tileHost(GROUP, { cameraTileLive: true }, "iphone");
    expect(titles(draw(host))).toContain("Live video");
    check(draw(host), "Live video in the tile", false);
    expect(Object.hasOwn(tile(), "cameraTileLive")).toBe(false);
  });
});

describe("Stream", () => {
  it("is SD and HD buttons under Live video, with no heading of their own, that write cameraTileStream", () => {
    const { host, tile } = tileHost("camera.door", { cameraTileLive: true }, "iphone");
    const drawn = draw(host);
    const text = flatten(drawn);
    expect(titles(drawn)).toContain("Live video");
    expect(titles(drawn)).not.toContain("Stream");
    expect(text).not.toContain('<span>Live video</span>');
    expect(text).not.toContain('<span>Full screen</span>');
    expect(text).toContain("HD starts on SD so video shows at once");
    segPick(drawn, "Stream", "SD");
    expect(tile().cameraTileStream).toBe("sub");
    segPick(draw(host), "Stream", "HD");
    expect(Object.hasOwn(tile(), "cameraTileStream")).toBe(false);
  });

  it("offers SD and HD, reads anything else (the retired main too) as HD, and hides while live video is off", () => {
    expect(tileSpecial.camera.stream.choices.map((c) => [c.value, c.label])).toEqual([["sub", "SD"], ["auto", "HD"]]);
    expect(watchCameraTileStream({ entityId: "camera.door" })).toBe("auto");
    expect(watchCameraTileStream({ entityId: "camera.door", cameraTileStream: "4k" })).toBe("auto");
    expect(watchCameraTileStream({ entityId: "camera.door", cameraTileStream: "main" })).toBe("auto");
    expect(watchCameraTileStream({ entityId: "camera.door", cameraTileStream: "sub" })).toBe("sub");
    expect(setWatchCameraTileStream({ schemaVersion: 1, pages: [{ id: PAGE, items: [{ id: TILE, entityId: "camera.door" }] }] }, PAGE, TILE, "main").pages)
      .toEqual([{ id: PAGE, items: [{ id: TILE, entityId: "camera.door" }] }]);
    expect(watchPhoneKeyChanged({ entityId: "camera.door", cameraTileStream: "auto" }, "cameraTileStream")).toBe(false);
    expect(watchPhoneKeyChanged({ entityId: "camera.door", cameraTileStream: "main" }, "cameraTileStream")).toBe(false);
    expect(watchPhoneKeyChanged({ entityId: "camera.door", cameraTileStream: "sub" }, "cameraTileStream")).toBe(true);
    expect(watchPhoneKeySummary({ entityId: "camera.door", cameraTileStream: "sub", cameraTileLive: true }, "cameraTileStream")).toBe("SD");
    expect(watchPhoneKeySummary({ entityId: "camera.door", cameraTileStream: "sub" }, "cameraTileStream")).toBe("");

    const off = tileHost(GROUP, {}, "iphone");
    expect(flatten(draw(off.host))).not.toContain("HD starts on SD so video shows");
    check(draw(off.host), "Live video in the tile", true);
    expect(flatten(draw(off.host))).toContain("HD starts on SD so video shows");
  });

  it("sits under Live video in the watch's group too", () => {
    const { host, tile } = tileHost("camera.door", { cameraTileLive: true }, "watch");
    const open = draw(host);
    expect(flatten(open)).toMatch(/<span>Live video<\/span><span class="ts-dev-tag"/);
    expect(flatten(open)).not.toMatch(/ts-sub-h"><span>Stream/);
    segPick(open, "Stream", "SD");
    expect(tile().cameraTileStream).toBe("sub");
  });
});

describe("Full screen", () => {
  it("is HD and SD buttons under Live video that write cameraFullScreenStream, shown with live video off too", () => {
    const { host, tile } = tileHost("camera.door", {}, "iphone");
    const drawn = draw(host);
    expect(titles(drawn)).not.toContain("Full screen");
    expect(flatten(drawn)).toContain("A double tap on the iPhone switches between SD and HD.");
    segPick(drawn, "Full screen", "HD");
    expect(tile().cameraFullScreenStream).toBe("hd");
    segPick(draw(host), "Full screen", "SD");
    expect(Object.hasOwn(tile(), "cameraFullScreenStream")).toBe(false);
  });

  it("reads anything but hd as SD", () => {
    expect(watchCameraFullScreenStream({ entityId: "camera.door" })).toBe("sd");
    expect(watchCameraFullScreenStream({ entityId: "camera.door", cameraFullScreenStream: "4k" })).toBe("sd");
    expect(watchCameraFullScreenStream({ entityId: "camera.door", cameraFullScreenStream: "hd" })).toBe("hd");
    expect(watchPhoneKeyChanged({ entityId: "camera.door", cameraFullScreenStream: "sd" }, "cameraFullScreenStream")).toBe(false);
    expect(watchPhoneKeyChanged({ entityId: "camera.door", cameraFullScreenStream: "hd" }, "cameraFullScreenStream")).toBe(true);
    expect(watchPhoneKeySummary({ entityId: "camera.door", cameraFullScreenStream: "hd" }, "cameraFullScreenStream")).toBe("Full screen HD");
    expect(watchPhoneKeySummary({ entityId: "camera.door" }, "cameraFullScreenStream")).toBe("");
  });
});

describe("Preview", () => {
  it("offers Play SD on a camera, and a Play HD once the integration names a separate HD stream", () => {
    const { host } = tileHost("camera.door", {}, "iphone");
    const text = flatten(draw(host));
    expect(text).toContain("Play SD");
    // No camera rows in the test: one stream, so no HD button.
    expect(text).not.toContain("Play HD");
    expect(text).toContain("Live tiles in the editor");
    // Pressed, it plays the stream in a box and the button stops it.
    handler(draw(host), ">Play SD</button>", "@click=")();
    expect(flatten(draw(host))).toContain("<wa-camera-live");
    expect(flatten(draw(host))).toContain(">Stop</button>");
  });
});

describe("Chart", () => {
  it("is a menu on a sensor that writes sensorChart, and folds on a watch", () => {
    sectionChecks({
      entityId: "sensor.power",
      extra: { rowSpan: 4 },
      title: "Chart",
      label: "Chart under the value",
      help: "Needs a tile at least 4 rows tall.",
      before: "State",
      press: (root) => pick(root, "Chart under the value", "6h"),
      wrote: (t) => expect(t.sensorChart).toBe("6h"),
    });
  });

  it("offers Off and the four ranges, Off removes the key, and a short tile says why it shows none", () => {
    expect(watchSensorChartMenu({ entityId: "sensor.power" }).options.map((o) => o.label)).toEqual(["Off", "1 hour", "6 hours", "24 hours", "7 days"]);
    const { host, tile } = tileHost("binary_sensor.door", { sensorChart: "24h", rowSpan: 2 }, "iphone");
    expect(flatten(draw(host))).toContain("This tile is 2 rows tall, so the phone shows no chart. Make it 4 or taller.");
    pick(draw(host), "Chart under the value", "");
    expect(Object.hasOwn(tile(), "sensorChart")).toBe(false);
    // A range the panel does not offer is shown, not offered.
    const stored = watchSensorChartMenu({ entityId: "sensor.power", sensorChart: "30d" });
    expect(stored.options[0]).toMatchObject({ label: "30d", disabled: true });
  });
});

describe("Artwork", () => {
  it("is a switch on a media player that writes mediaArtwork, and folds on a watch", () => {
    sectionChecks({
      entityId: "media_player.kitchen",
      title: "Artwork",
      label: "Artwork and controls",
      help: "Shows the album art, title and artist, with previous, play and next on tiles 6 columns and wider.",
      before: "State",
      press: (root) => check(root, "Artwork and controls", true),
      wrote: (t) => expect(t.mediaArtwork).toBe(true),
    });
  });
});

// ── a light that is its own slider ───────────────────────────────────────

describe("Button or slider", () => {
  const doc: WatchPagesDocument = { schemaVersion: 1, pages: [{ id: PAGE, name: "Living", items: [
    { id: TILE, entityId: "light.desk" },
    { id: "T2", entityId: "switch.desk" },
  ] }] };
  const tileOf = (d: WatchPagesDocument) => ((d.pages as WatchPage[])[0]!.items as WatchPageTile[])[0]!;

  it("writes slider, removes the key for button, and refuses anything else", () => {
    const slider = setWatchTileControl(doc, PAGE, TILE, "slider");
    expect(tileOf(slider).tileControl).toBe("slider");
    expect(Object.hasOwn(tileOf(setWatchTileControl(slider, PAGE, TILE, "button")), "tileControl")).toBe(false);
    expect(setWatchTileControl(doc, PAGE, TILE, "dial")).toBe(doc);
    expect(setWatchTileControl(doc, PAGE, "T2", "slider")).toBe(doc);
  });

  it("reads as button without the key or with a value it does not know", () => {
    expect(watchTileControl({ entityId: "light.desk" })).toBe("button");
    expect(watchTileControl({ entityId: "light.desk", tileControl: "dial" })).toBe("button");
    expect(watchPhoneKeyChanged({ entityId: "light.desk", tileControl: "slider" }, "tileControl")).toBe(true);
    expect(watchPhoneKeySummary({ entityId: "light.desk", tileControl: "slider" }, "tileControl")).toBe("Slider");
    expect(watchPhoneKeySummary({ entityId: "light.desk" }, "tileControl")).toBe("");
  });

  it("needs 3 columns by 3 rows and a light with a brightness, as the app does", () => {
    const light = { entityId: "light.desk", tileControl: "slider" };
    expect(watchTileIsSlider(light, 3, 3)).toBe(true);
    expect(watchTileIsSlider(light, 2, 6)).toBe(false);
    expect(watchTileIsSlider(light, 6, 2)).toBe(false);
    expect(watchTileIsSlider({ entityId: "light.desk" }, 6, 6)).toBe(false);
    expect(watchLightDims({ supported_color_modes: ["onoff"] })).toBe(false);
    expect(watchLightDims({ supported_color_modes: ["color_temp"] })).toBe(true);
    expect(watchLightDims({ color_mode: "onoff" })).toBe(false);
    expect(watchLightDims(undefined)).toBe(true);
    expect(watchTileSliderNote({ ...light, colSpan: 6, rowSpan: 2 }, undefined)).toContain("too small for a slider");
    expect(watchTileSliderNote({ ...light, colSpan: 6, rowSpan: 6 }, { state: "on", attributes: { supported_color_modes: ["onoff"] } })).toContain("only turns on and off");
    expect(watchTileSliderNote({ ...light, colSpan: 6, rowSpan: 6 }, { state: "on", attributes: { supported_color_modes: ["hs"] } })).toBeUndefined();
  });

  it("reads what each kind sets, as the app does (TileSliderTarget)", () => {
    const words = (kind: string, state: string, attributes: Record<string, unknown> = {}) => watchSliderTarget(kind, state, attributes)?.words;
    expect(watchSliderTarget("light", "on", { brightness: 128 })).toEqual({ level: 50, words: "50%", quiet: false });
    expect(words("light", "off")).toBe("Off");
    expect(words("light", "on", { supported_color_modes: ["onoff"] })).toBeUndefined();
    expect(words("fan", "on", { percentage: 66, supported_features: 1 })).toBe("66%");
    expect(words("fan", "off", { percentage: 66 })).toBe("Off");
    expect(watchSliderTarget("fan", "on", { percentage: null, percentage_step: 25 })).toEqual({ level: 25, words: "On", quiet: false });
    expect(words("fan", "on", { supported_features: 8 })).toBeUndefined();
    expect(words("cover", "open", { current_position: 40, supported_features: 15 })).toBe("40%");
    expect(words("cover", "closed", { current_position: 0 })).toBe("Closed");
    expect(words("cover", "open", { current_position: 100 })).toBe("Open");
    expect(words("cover", "opening", { current_position: 40 })).toBe("Opening");
    expect(words("cover", "open", { supported_features: 3 })).toBeUndefined();
    expect(words("valve", "open", { current_position: 60 })).toBe("60%");
    expect(watchSliderTarget("media_player", "playing", { volume_level: 0.35, supported_features: 4 })).toEqual({ level: 35, words: "35%", quiet: false, playing: true });
    expect(watchSliderTarget("media_player", "paused", { volume_level: 0.35 })?.quiet).toBe(true);
    expect(watchSliderTarget("media_player", "playing", { volume_level: 0.35, is_volume_muted: true })).toEqual({ level: 0, words: "Muted", quiet: false, playing: true });
    expect(words("media_player", "off", { supported_features: 4 })).toBe("Off");
    expect(words("media_player", "playing", { supported_features: 1 })).toBeUndefined();
    expect(words("switch", "on")).toBeUndefined();
  });

  it("says in the kind's own words why a tile stays a button, and not while it cannot be reached", () => {
    const big = (entityId: string) => ({ entityId, tileControl: "slider", colSpan: 6, rowSpan: 6 });
    expect(watchTileSliderNote(big("cover.a"), { state: "open", attributes: { supported_features: 3 } })).toContain("only opens and closes");
    expect(watchTileSliderNote(big("fan.a"), { state: "on", attributes: { supported_features: 8 } })).toContain("no speeds");
    expect(watchTileSliderNote(big("media_player.a"), { state: "on", attributes: { supported_features: 1 } })).toContain("volume");
    expect(watchTileSliderNote(big("media_player.a"), { state: "unavailable", attributes: {} })).toBeUndefined();
    expect(watchTileSliderHelp("fan")).toContain("set the speed");
    expect(watchTileSliderHelp("media_player")).toContain("in place of the artwork");
  });
});

// ── the fold is remembered ───────────────────────────────────────────────

describe("the iPhone extras fold", () => {
  let data: Record<string, string>;
  beforeEach(() => {
    data = {};
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => (Object.hasOwn(data, key) ? data[key]! : null),
      setItem: (key: string, value: string) => { data[key] = String(value); },
      removeItem: (key: string) => { delete data[key]; },
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("stores only a fold, and drops it when opened again", () => {
    const { host } = tileHost("camera.door", {}, "watch");
    expect(flatten(draw(host))).toContain("Live video in the tile");
    fold(draw(host), watchPhoneExtrasTitle());
    expect(JSON.parse(data[FOLD_STORE_KEY]!)).toEqual({ "tile-settings:phoneExtras": true });
    // A reload: folded from the store.
    const again = tileHost("camera.door", {}, "watch").host;
    expect(flatten(draw(again))).not.toContain("Live video in the tile");
    fold(draw(again), watchPhoneExtrasTitle());
    expect(Object.hasOwn(data, FOLD_STORE_KEY)).toBe(false);
  });
});
