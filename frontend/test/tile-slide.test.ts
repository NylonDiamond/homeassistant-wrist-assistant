// Slides, the same on every tile: what a design slides, what a person can pick
// instead, and what the rows of a tile write (`slide`, `tapDoes`, `holdDoes`).

import { beforeAll, describe, expect, it } from "vitest";

import type { HassLike } from "../src/ha-api.js";
import { slidesFor } from "../src/version.js";
import { WatchPagesDraft } from "../src/watch-pages/draft.js";
import { NO_ICONS, type TileSettingsHost } from "../src/watch-pages/editor-host.js";
import { LIVE_FACES, LIVE_SLIDES, liveFace } from "../src/watch-pages/live-tiles.js";
import {
  type SlideSetup, bestLook, canSlide, lookDoes, onePlain, OWN_DESIGN, slideFlipped, slideIsStart, slideSets, slideSetup, slideStart, slideStored, tapWords, tileSlide, withSlideWay,
} from "../src/watch-pages/look-does.js";
import type { WatchPage, WatchPageTile, WatchPagesDocument } from "../src/watch-pages/model.js";
import { withPageControl } from "../src/watch-pages/page-looks.js";
import { slidesOffText } from "../src/watch-pages/ready-pages.js";
import { tileLooksFor } from "../src/watch-pages/tile-looks.js";
import { renderTileInspector } from "../src/watch-pages/tile-settings.js";
import { SymbolBrowser } from "../src/symbols.js";
import { openFolds, openPane } from "./every-pane.js";

const state = (entity_id: string, value: string, attributes: Record<string, unknown> = {}) => [entity_id, { entity_id, state: value, attributes }] as const;
const HASS = {
  states: Object.fromEntries([
    state("light.full", "on", { supported_color_modes: ["color_temp", "xy"] }), state("light.white", "on", { supported_color_modes: ["color_temp"] }),
    state("light.dim", "on", { supported_color_modes: ["brightness"] }), state("light.onoff", "on", { supported_color_modes: ["onoff"] }),
    state("fan.plain", "on", { supported_features: 1 }), state("fan.swings", "on", { supported_features: 3 }),
    state("cover.shade", "open", { supported_features: 15, device_class: "shade" }), state("cover.blind", "open", { supported_features: 143, device_class: "blind" }),
    state("cover.tilts", "open", { supported_features: 128, device_class: "shutter" }),
    state("cover.door", "closed", { supported_features: 3, device_class: "garage" }), state("cover.gate", "closed", { supported_features: 15, device_class: "gate" }),
    state("media_player.on", "playing", { supported_features: 4 }), state("media_player.off", "off", { supported_features: 0 }),
    state("climate.den", "heat", { supported_features: 1, hvac_modes: ["heat", "off"] }), state("switch.tv", "on"), state("lock.front", "locked"),
    state("scene.film", "2026-01-01"), state("script.night", "off"), state("siren.house", "off"), state("sensor.outside", "12", { state_class: "measurement" }),
    state("input_boolean.guests", "off"),
  ]),
  devices: {}, areas: {}, entities: {},
} as unknown as HassLike;
const tile = (entityId: string, more: Record<string, unknown> = {}): WatchPageTile => ({ id: "T", entityId, gridCol: 0, gridRow: 0, colSpan: 6, rowSpan: 6, ...more }) as WatchPageTile;
const ids = (entityId: string): string[] => slideSets(HASS, entityId).map((one) => one.id);
const setup = (entityId: string, more: Record<string, unknown> = {}): SlideSetup => tileSlide(HASS, tile(entityId, more))!;
const now = ({ on, up, side }: SlideSetup) => [on, up, side];

describe("what a slide can set", () => {
  it("goes by what the device can do", () => {
    expect(ids("light.full")).toEqual(["brightness", "warmth", "color"]);
    expect(ids("light.white")).toEqual(["brightness", "warmth"]);
    expect(ids("light.dim")).toEqual(["brightness"]);
    expect(ids("light.onoff")).toEqual([]);
    expect(ids("fan.plain")).toEqual(["speed"]);
    expect(ids("fan.swings")).toEqual(["speed", "swing"]);
    expect(ids("cover.shade")).toEqual(["open"]);
    expect(ids("cover.blind")).toEqual(["open", "slats"]);
    expect(ids("cover.door")).toEqual([]);
    expect(ids("switch.tv")).toEqual([]);
    // One that is off says less than it can.
    expect(ids("media_player.off")).toEqual(["volume", "place"]);
    expect(ids("media_player.on")).toEqual(["volume"]);
    // One nothing is known of can do the first thing of its kind.
    expect(ids("fan.new")).toEqual(["speed"]);
  });

  it("names only faces and slides there are", () => {
    for (const set of LIVE_SLIDES.sets) {
      if (set.face === undefined) continue;
      const face = liveFace(set.face);
      expect(face, set.id).toBeDefined();
      const axis = set.way === "x" ? face!.x : face!.y;
      expect(axis != null && (axis.label === set.label || set.same?.includes(axis.label) === true || set.way !== undefined), `${set.id} of ${set.face}`).toBe(true);
    }
    // Every guard is what a face calls its slide, so a face that is renamed is noticed.
    const labels = new Set(LIVE_FACES.flatMap((f) => [f.y?.label, f.x?.label]));
    for (const guard of LIVE_SLIDES.guards) expect(labels.has(guard), guard).toBe(true);
    for (const same of LIVE_SLIDES.sets.flatMap((set) => set.same ?? [])) expect(labels.has(same), same).toBe(true);
  });
});

describe("a tile without the key", () => {
  it("does what its design does", () => {
    expect(now(setup("light.full", { tileControl: "live" }))).toEqual([true, "brightness", "warmth"]);
    expect(now(setup("light.dim", { tileControl: "live" }))).toEqual([true, "brightness", "none"]);
    expect(lookDoes(HASS, "light.full", { control: "live", face: liveFace("light")! }).guarded).toBe(false);
  });

  it("is a button when plain, and a slider one way when it was one", () => {
    expect(now(setup("light.full"))).toEqual([false, "brightness", "warmth"]);
    expect(now(setup("light.full", { tileControl: "slider" }))).toEqual([true, "brightness", "none"]);
    // One with nothing of its own to slide can still set another device.
    for (const id of ["switch.tv", "light.onoff"]) expect([now(setup(id)), setup(id).options], id).toEqual([[false, "none", "none"], []]);
    expect(tileSlide(HASS, tile("climate.den", { tileControl: "steps" }))).toBeUndefined();
  });

  it("keeps a slide that opens a door", () => {
    const gate = tileSlide(HASS, tile("cover.gate", { tileControl: "live", live: { face: "lock" }, slide: { on: false } }));
    expect(gate?.fixed).toBe(true);
    expect(gate?.on).toBe(true);
    for (const face of LIVE_FACES.filter((f) => [f.y, f.x].some((axis) => axis != null && LIVE_SLIDES.guards.includes(axis.label)))) {
      expect(lookDoes(HASS, "cover.gate", { control: "live", face }).guarded, face.id).toBe(true);
    }
  });
});

describe("a tile with the key", () => {
  const live = (slide: unknown) => setup("light.full", { tileControl: "live", slide });
  it("sets what each way says", () => {
    expect(now(live({ on: true, up: "color", side: "brightness" }))).toEqual([true, "color", "brightness"]);
    expect(now(live({ on: true, up: "none", side: "color" }))).toEqual([true, "none", "color"]);
    expect(now(live({ on: false, up: "color", side: "warmth" }))).toEqual([false, "color", "warmth"]);
    expect(now(live({ on: true, up: "none", side: "none" }))).toEqual([false, "none", "none"]);
    // The design's own two, by their own names.
    expect(now(live({ on: true, up: "design-side", side: "design-up" }))).toEqual([true, "warmth", "brightness"]);
  });

  it("does what the design does where it cannot be read", () => {
    expect(now(live({ on: true, up: "scent" }))).toEqual([true, "brightness", "warmth"]);
    // A thing of the table this device cannot do sets nothing.
    expect(now(setup("light.white", { tileControl: "live", slide: { on: true, up: "brightness", side: "color" } }))).toEqual([true, "brightness", "none"]);
    for (const odd of [null, [], "on", {}, { on: "yes", up: "color" }]) expect(now(live(odd)), JSON.stringify(odd)).toEqual([true, "brightness", "warmth"]);
    expect(slideStored(tile("light.full", { slide: { on: true, up: 3, side: "" } }))).toEqual({ on: true });
  });

  it("slides on a plain tile with either look of it", () => {
    for (const more of [{}, { tileControl: "slider" }]) {
      expect(now(setup("light.full", { ...more, slide: { on: true, up: "warmth", side: "color" } }))).toEqual([true, "warmth", "color"]);
      expect(setup("light.full", { ...more, slide: { on: false, up: "warmth", side: "color" } }).on).toBe(false);
    }
  });
});

describe("a design that sets one thing both ways", () => {
  for (const [id, face] of [["climate.den", "radiator"], ["fan.plain", "paperfan"]] as const) {
    it(`keeps both: ${face}`, () => {
      const one = setup(id, { tileControl: "live", live: { face } }), up = one.up;
      expect(now(one)).toEqual([true, up, "design-side"]);
      const off = slideFlipped(one);
      expect(now(setup(id, { tileControl: "live", live: { face }, slide: slideFlipped({ ...one, ...off }) }))).toEqual([true, up, "design-side"]);
      expect(withSlideWay(one, "up", "none")).toEqual({ on: true, up: "none", side: "design-side" });
    });
  }

  it("means nothing on a plain tile", () => {
    expect(now(setup("light.full", { tileControl: "slider", slide: { on: true, up: "brightness", side: "design-side" } }))).toEqual([true, "brightness", "none"]);
  });

  it("a slider with no level slides nothing", () => {
    expect(setup("cover.tilts", { tileControl: "slider" }).on).toBe(false);
    expect(now(setup("cover.tilts", { slide: { on: true, up: "slats", side: "none" } }))).toEqual([true, "slats", "none"]);
  });
});

describe("a pick", () => {
  const first = setup("light.full", { tileControl: "live" });
  it("takes what the other way had, and gives it its own", () => {
    expect(withSlideWay(first, "up", "warmth")).toEqual({ on: true, up: "warmth", side: "brightness" });
    expect(withSlideWay(first, "side", "color")).toEqual({ on: true, up: "brightness", side: "color" });
    expect(withSlideWay(first, "side", "none")).toEqual({ on: true, up: "brightness", side: "none" });
    expect(withSlideWay({ ...first, side: "none" }, "up", "none")).toEqual({ on: false, up: "none", side: "none" });
  });

  it("turns off and on again to the same", () => {
    const off = slideFlipped(first);
    expect(off).toEqual({ on: false, up: "brightness", side: "warmth" });
    expect(slideFlipped({ ...first, ...off })).toEqual({ on: true, up: "brightness", side: "warmth" });
    expect(slideFlipped({ ...first, on: false, up: "none", side: "none" })).toEqual({ on: true, up: "brightness", side: "warmth" });
  });
});

describe("a new tile", () => {
  it("slides both ways where the device has two", () => {
    expect(slideStart(HASS, "light.full")).toEqual({ on: true, up: "brightness", side: "warmth" });
    expect(slideStart(HASS, "light.dim")).toBeUndefined();
    expect(slideStart(HASS, "climate.den")).toBeUndefined();
    expect(slideIsStart(HASS, tile("light.full", { slide: { on: true, up: "brightness", side: "warmth" } }))).toBe(true);
    expect(slideIsStart(HASS, tile("light.full", { slide: { on: true, up: "warmth", side: "brightness" } }))).toBe(false);
    expect(canSlide(HASS, "climate.den")).toBe(false);
  });

  it("starts in the clean design of its kind", () => {
    const start = (id: string) => {
      const entity = (HASS.states as Record<string, { entity_id: string }>)[id]! as unknown as Parameters<typeof bestLook>[1];
      const looks = onePlain(HASS, id, tileLooksFor(HASS, id));
      const look = bestLook(looks, entity, []);
      return look?.face?.id ?? look?.name;
    };
    for (const id of ["scene.film", "script.night"]) expect(start(id), id).toBe(OWN_DESIGN);
    expect(start("siren.house")).toBe("toggle");
    expect(start("sensor.outside")).toBe("sensor");
    expect(start("light.full")).toBe("light");
    // Every kind has one, so a tile is never added without a look.
    for (const id of Object.keys(HASS.states)) expect(start(id), id).toBeDefined();
  });

  it("has one plain design", () => {
    for (const id of ["light.full", "switch.tv", "cover.shade", "cover.door"]) {
      expect(onePlain(HASS, id, tileLooksFor(HASS, id)).plain.filter((l) => l.name === OWN_DESIGN), id).toHaveLength(1);
    }
  });
});

it("a tap is said as a person would", () => {
  expect(tapWords("light.full", "Toggle")).toBe("Turns it on or off");
  expect(tapWords("lock.front", "Toggle")).toBe("Locks or unlocks it");
  expect(tapWords("light.full", "None")).toBe("Nothing");
  expect(tapWords("light.full", "Opens Den")).toBe("Opens Den");
  expect(tapWords("light.full", "")).toBeUndefined();
});

describe("an older app", () => {
  const phone = { ownerId: "a", kind: "iphone", name: "Phone", appVersion: "3.3.0", appBuild: "10", platform: "ios" }, android = { ...phone, name: "Pixel", appBuild: "7", platform: "android" };
  it("keeps the slide of the design", () => {
    expect(slidesFor("3.3.0", "11")).toBe(true);
    expect(slidesFor("3.3.0", "10")).toBe(false);
    expect(slidesFor("3.4.0", "1")).toBe(true);
    // The Android apps count their own builds, and a Wear OS one is far above.
    expect(slidesFor("3.3.0", "8", true)).toBe(true);
    expect(slidesFor("3.3.0", "7", true)).toBe(false);
    type Devices = Parameters<typeof slidesOffText>[0];
    expect(slidesOffText([{ ...phone, appBuild: "11" }] as unknown as Devices)).toBeUndefined();
    expect(slidesOffText([phone] as unknown as Devices)).toBe("Phone needs a newer HouseLit to pick what each way sets.");
    expect(slidesOffText([phone, android] as unknown as Devices)).toBe("Phone and Pixel need a newer HouseLit to pick what each way sets.");
  });
});

// ── the rows, as drawn ───────────────────────────────

interface Tpl { strings: readonly string[]; values: readonly unknown[] }
const isTpl = (v: unknown): v is Tpl => typeof v === "object" && v !== null && Array.isArray((v as Tpl).strings) && Array.isArray((v as Tpl).values);
function templates(v: unknown): Tpl[] {
  if (Array.isArray(v)) return v.flatMap(templates);
  return isTpl(v) ? [v, ...v.values.flatMap(templates)] : [];
}
const text = (v: unknown): string => (Array.isArray(v) ? v.map(text).join("") : isTpl(v) ? v.strings.map((s, i) => s + (i < v.values.length ? text(v.values[i]) : "")).join("") : typeof v === "string" || typeof v === "number" ? String(v) : "");
/** The `@change` of the row with this name, or undefined where it is not drawn. */
function change(root: unknown, name: string): ((value?: string) => void) | undefined {
  const row = templates(root).filter((t) => t.strings.some((s) => s.includes("tp-do")) && text(t).includes(`<span class="tp-w">${name}<`)).sort((a, b) => text(a).length - text(b).length)[0];
  const at = row?.strings.findIndex((s) => s.trimEnd().endsWith("@change=")) ?? -1;
  return at < 0 ? undefined : (value) => (row!.values[at] as (e: unknown) => void)({ target: { value } });
}

function hostOf(items: Record<string, unknown>[], more: Record<string, unknown> = {}) {
  const draft = new WatchPagesDraft({ schemaVersion: 1, pages: [{ id: "P", name: "Den", items }] } as unknown as WatchPagesDocument, 1);
  const page = () => (draft.document.pages as WatchPage[])[0]!;
  const tiles = () => (page().items as WatchPageTile[]) ?? [];
  const uiState = new Map<string, unknown>();
  openFolds(uiState);
  openPane(uiState, "design");
  const host = {
    hass: HASS, icons: NO_ICONS, symbols: new SymbolBrowser(() => undefined),
    get document() { return draft.document; }, get page() { return page(); }, get tile() { return tiles().find((t) => t.id === "T"); },
    tileId: "T", device: "iphone", pageId: "P", otherPages: [], cameraRefreshDefaults: { on: true, debounce: "5" }, templateRenders: new Map(),
    deviceSiblings: () => ({ selects: [], switches: [], sensors: [], all: [] }), loadImageSize: async () => undefined, selectSmartRule: () => undefined,
    busy: false, uiState, apply: (next: WatchPagesDocument) => draft.apply(next), endCoalesce: () => draft.endCoalesce(),
    selectTile: () => undefined, requestUpdate: () => undefined, close: () => undefined, ...more,
  } as unknown as TileSettingsHost;
  const one = () => tiles().find((t) => t.id === "T") as Record<string, unknown>;
  return { host, one, draft, draw: () => renderTileInspector(host) };
}

beforeAll(() => {
  const g = globalThis as Record<string, unknown>;
  g.document ??= { activeElement: null };
  g.HTMLElement ??= class {};
  g.HTMLInputElement ??= class {};
  g.Node ??= class {};
  g.requestAnimationFrame ??= () => 0;
});

it("a design with buttons of its own says so", () => {
  for (const [id, has] of [["climode", true], ["keys", true], ["camact", true], ["light", false], ["scenes", false], ["rocker", false], ["lock", false], ["garagedoor", false]] as const)
    expect(lookDoes(HASS, "light.full", { control: "live", face: liveFace(id)! }).buttons, id).toBe(has);
});

it("a page turned to sliders or buttons for an older app takes each tile's own slide off", () => {
  const document = { schemaVersion: 1, pages: [{ id: "P", name: "Den", items: [tile("light.full", { slide: { on: false } }), { ...tile("climate.den", { slide: { on: true } }), id: "U" }] }] } as unknown as WatchPagesDocument;
  const [light, climate] = (withPageControl(document, "P", "slider").pages as WatchPage[])[0]!.items as Record<string, unknown>[];
  expect(light).toMatchObject({ id: "T" });
  expect(light).not.toHaveProperty("slide");
  expect(climate).toHaveProperty("slide");
});

describe("the rows beside the preview", () => {
  const UP = "Slide up or down", SIDE = "Slide left or right";
  const has = (id: string, more: Record<string, unknown> = {}) => (name: string) => change(hostOf([tile(id, more) as Record<string, unknown>]).draw(), name) !== undefined;

  it("write only the gesture", () => {
    for (const more of [{ tileControl: "live", live: { face: "light" } }, { tileControl: "slider" }, {}]) {
      const { one, draw } = hostOf([tile("light.full", more) as Record<string, unknown>]);
      const before = one();
      change(draw(), UP)!("color");
      const { slide, ...rest } = one();
      expect(slide, JSON.stringify(more)).toMatchObject({ on: true, up: "color" });
      expect(rest).toEqual(before);
    }
  });

  it("swap the two ways, and are off with nothing both ways", () => {
    const { one, draw } = hostOf([tile("light.full", { tileControl: "live" }) as Record<string, unknown>]);
    change(draw(), SIDE)!("brightness");
    expect(one().slide).toEqual({ on: true, up: "warmth", side: "brightness" });
    change(draw(), SIDE)!("none");
    change(draw(), UP)!("none");
    expect(one().slide).toEqual({ on: false, up: "none", side: "none" });
    // Off from before: one way picked sets that one alone.
    const old = hostOf([tile("light.full", { slide: { on: false, up: "brightness", side: "warmth" } }) as Record<string, unknown>]);
    change(old.draw(), SIDE)!("color");
    expect(old.one().slide).toEqual({ on: true, up: "none", side: "color" });
  });

  it("say that one thing to set is set either way", () => {
    const says = (id: string, more = {}) => text(hostOf([tile(id, more) as Record<string, unknown>]).draw()).includes("Left or right does the same");
    expect(says("light.full", { slide: { on: true, up: "brightness", side: "none" } })).toBe(true);
    expect(says("light.full", { slide: { on: true, up: "brightness", side: "warmth" } })).toBe(false);
    expect(says("light.full", { slide: { on: true, up: "none", side: "warmth" } })).toBe(false);
    expect(says("light.full", { slide: { on: false } })).toBe(false);
    expect(says("lock.front", { tileControl: "live" })).toBe(false);
    // A slider of a gate from before keeps its one way.
    expect(says("cover.gate", { tileControl: "slider" })).toBe(false);
    expect(says("cover.shade", { tileControl: "slider" })).toBe(true);
  });

  it("are there for a switch and a scene, with a menu for no lock and no door", () => {
    for (const id of ["switch.tv", "scene.film", "sensor.outside"]) expect([UP, SIDE].map(has(id)), id).toEqual([true, true]);
    for (const [id, more] of [["cover.gate", { tileControl: "live", live: { face: "lock" } }], ["cover.gate", {}], ["lock.front", {}], ["lock.front", { tileControl: "live" }]] as const) {
      expect([UP, SIDE].map(has(id, more)), id).toEqual([false, false]);
    }
    const shown = (id: string, more = {}) => text(hostOf([tile(id, more) as Record<string, unknown>]).draw());
    expect(shown("cover.gate", { tileControl: "live", live: { face: "lock" } })).toContain("The slide of a lock or a door stays as it is, so nothing opens by accident.");
    // A slider from before can still be turned off, and is no slider again then.
    expect([UP, SIDE].map(has("cover.gate", { tileControl: "slider" }))).toEqual([true, true]);
    expect([UP, SIDE].map(has("cover.gate", { tileControl: "slider", slide: { on: false } }))).toEqual([false, false]);
    for (const id of ["cover.gate", "lock.front"]) expect(shown(id), id).toContain("A lock or a door has no slide, so nothing opens by accident.");
    expect(shown("cover.shade")).not.toContain("by accident");
    expect(slideStart(HASS, "cover.gate")).toBeUndefined();
    expect(onePlain(HASS, "cover.gate", tileLooksFor(HASS, "cover.gate")).plain[0]?.control).not.toBe("slider");
    expect(onePlain(HASS, "cover.shade", tileLooksFor(HASS, "cover.shade")).plain[0]?.control).toBe("slider");
  });

  it("knows the size a tile began with when a try is undone, and keeps a tap that was picked", () => {
    const { one, draw, draft } = hostOf([tile("light.full", { colSpan: 4, rowSpan: 2, singleTapAction: "openControl" }) as Record<string, unknown>]);
    const size = () => [one().colSpan, one().rowSpan], before = size();
    const wear = (name: string) => {
      const card = templates(draw()).find((t) => t.strings.some((s) => s.includes("aria-checked")) && t.values.some((v) => typeof v === "string" && v.startsWith(`${name}. `)))!;
      (card.values[card.strings.findIndex((s) => s.trimEnd().endsWith("@click="))] as () => void)();
    };
    wear("Dimmer");
    expect(one()).toMatchObject({ tapDoes: { do: "openControl" }, singleTapAction: "openControl" });
    const first = size();
    expect(first).not.toEqual(before);
    wear("Light");
    draft.undo();
    expect(size()).toEqual(first);
    wear(OWN_DESIGN);
    expect(size()).toEqual(before);
  });

  it("hide nothing for an older app, and say so only while it matters", () => {
    const touchOff = { slides: ["Phone"], touch: ["Phone", "Watch"] };
    const { one, draw } = hostOf([tile("light.full") as Record<string, unknown>], { touchOff });
    const note = "needs a newer HouseLit for this. Until then the tile works the old way there.";
    expect(text(draw())).not.toContain("newer HouseLit");
    change(draw(), UP)!("color");
    expect(text(draw())).toContain(`Phone ${note}`);
    change(draw(), "Keep holding")!("none");
    expect(text(draw())).toContain("Phone and Watch need a newer HouseLit for this.");
    expect(one()).toMatchObject({ holdDoes: { do: "none" }, slide: { on: true, up: "color", side: "none" } });
  });

  it("go back to the usual together", () => {
    const { one, draw } = hostOf([tile("light.full", { tileControl: "live" }) as Record<string, unknown>]);
    const before = one();
    expect(text(draw())).not.toContain("Back to the usual");
    change(draw(), "Tap")!("openControl");
    change(draw(), "Keep holding")!("quickMenu");
    change(draw(), UP)!("color");
    expect(one()).toMatchObject({ tapDoes: { do: "openControl" }, singleTapAction: "openControl", holdDoes: { do: "quickMenu" } });
    const back = templates(draw()).find((t) => t.strings.some((s) => s.includes("tp-reset")) && text(t).includes("Back to the usual"))!;
    (back.values[back.strings.findIndex((s) => s.trimEnd().endsWith("@click="))] as () => void)();
    expect(one()).toEqual(before);
  });

  it("ask which device, and what it does", () => {
    const { host, one, draw } = hostOf([tile("switch.tv") as Record<string, unknown>]);
    change(draw(), "Tap")!("device:new");
    expect(one()).not.toHaveProperty("tapDoes");
    expect(text(draw())).toContain("entity-field");
    // Another pick closes the list again.
    change(draw(), "Tap")!("none");
    expect(text(draw())).not.toContain("tp-pick");
    expect(one()).toMatchObject({ tapDoes: { do: "none" }, singleTapAction: "none" });
    host.apply({ ...host.document, pages: [{ ...host.page, items: [{ ...one(), tapDoes: { do: "device", entityId: "lock.front", mode: "lock" }, slide: { on: true, up: "device", side: "none", upOn: { entityId: "light.full", sets: "brightness" } } }] }] } as unknown as WatchPagesDocument);
    change(draw(), "It does")!("unlock");
    expect(one().tapDoes).toEqual({ do: "device", entityId: "lock.front", mode: "unlock" });
    change(draw(), "Sets")!("warmth");
    expect(one().slide).toEqual({ on: true, up: "device", side: "none", upOn: { entityId: "light.full", sets: "warmth" } });
  });
});
