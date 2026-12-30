// A live tile's settings and Add a tile, drawn from a host on a real draft: what
// a pick, a typed number and a device that draws no live tiles do.

import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { SymbolBrowser } from "../src/symbols.js";
import { renderAddTile } from "../src/watch-pages/add-tile.js";
import { WatchPagesDraft } from "../src/watch-pages/draft.js";
import { type AddTileHost, NO_ICONS, type TileSettingsHost } from "../src/watch-pages/editor-host.js";
import { renderLive, renderLooks } from "../src/watch-pages/live-settings.js";
import { LIVE_FACES, type LiveOption, liveFace, liveFaceFits, liveIsLook, liveOptionValue, liveWithoutSecrets } from "../src/watch-pages/live-tiles.js";
import type { WatchPage, WatchPageTile, WatchPagesDocument } from "../src/watch-pages/model.js";
import { renderTileSettings } from "../src/watch-pages/tile-settings.js";
import { everyPlace, goToPlace } from "./every-place.js";

interface Tpl { strings: readonly string[]; values: readonly unknown[] }
const isTpl = (v: unknown): v is Tpl => typeof v === "object" && v !== null && Array.isArray((v as Tpl).strings) && Array.isArray((v as Tpl).values);

function flat(v: unknown): string {
  if (Array.isArray(v)) return v.map(flat).join("");
  if (isTpl(v)) return v.strings.map((s, i) => s + (i < v.values.length ? flat(v.values[i]) : "")).join("");
  if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") return String(v);
  // A directive's (`guard`, `live`): what it was given.
  const given = (v as { values?: unknown[] } | null)?.values;
  return Array.isArray(given) ? given.map((g) => flat(typeof g === "function" && g.length === 0 ? (g as () => unknown)() : g)).join("") : "";
}
function templates(v: unknown): Tpl[] {
  if (Array.isArray(v)) return v.flatMap(templates);
  if (isTpl(v)) return [v, ...v.values.flatMap(templates)];
  const given = (v as { values?: unknown[] } | null)?.values;
  return Array.isArray(given) ? given.flatMap((g) => templates(typeof g === "function" && g.length === 0 ? (g as () => unknown)() : g)) : [];
}
/** The function bound by `attr` in the smallest template with `marker`. */
function bound(root: unknown, marker: string, attr: string): (v?: unknown) => void {
  const found = templates(root).flatMap((t) => {
    const at = t.strings.findIndex((s, i) => s.trimEnd().endsWith(attr) && typeof t.values[i] === "function");
    return at < 0 ? [] : [{ text: flat(t), fn: t.values[at] as (v?: unknown) => void }];
  }).filter((one) => one.text.includes(marker)).sort((a, b) => a.text.length - b.text.length);
  if (found.length === 0) throw new Error(`no ${attr} near ${marker}`);
  return found[0]!.fn;
}

const state = (entity_id: string, value: string, attributes: Record<string, unknown> = {}) => ({ entity_id, state: value, attributes });
const STATES = Object.fromEntries([
  state("lock.front", "locked", { friendly_name: "Front" }), state("lock.back", "locked", { friendly_name: "Back" }),
  state("light.sofa", "on", { friendly_name: "Sofa" }),
  state("sensor.freezer", "-18", { friendly_name: "Freezer", device_class: "temperature", unit_of_measurement: "°C" }),
].map((one) => [one.entity_id, one]));
const HASS = {
  states: STATES, devices: {}, areas: { den: { name: "Den" } },
  entities: Object.fromEntries(Object.keys(STATES).map((id) => [id, { entity_id: id, area_id: "den" }])),
};

function hostOf(items: Record<string, unknown>[], more: Record<string, unknown> = {}) {
  const draft = new WatchPagesDraft({ schemaVersion: 1, pages: [{ id: "P", name: "Den", items }] } as WatchPagesDocument, 1);
  const page = () => (draft.document.pages as WatchPage[])[0]!;
  const tiles = () => (page().items as WatchPageTile[] | undefined) ?? [];
  const host = {
    hass: HASS, icons: NO_ICONS, symbols: new SymbolBrowser(() => undefined),
    get document() { return draft.document; }, get page() { return page(); }, get tile() { return tiles().find((t) => t.id === "T"); },
    tileId: items.length === 0 ? undefined : "T", device: "iphone", pageId: "P", otherPages: [], cameraRefreshDefaults: { on: true, debounce: "5" }, templateRenders: new Map(),
    deviceSiblings: () => ({ selects: [], switches: [], sensors: [], all: [] }), loadImageSize: async () => undefined, selectSmartRule: () => undefined,
    busy: false, uiState: new Map<string, unknown>(), apply: (next: WatchPagesDocument) => draft.apply(next), endCoalesce: () => draft.endCoalesce(),
    selectTile: () => undefined, requestUpdate: () => undefined, close: () => undefined, ...more,
  };
  return { host: host as unknown as TileSettingsHost & AddTileHost, tiles, draft };
}
const tile = (entityId: string, more: Record<string, unknown> = {}) => ({ id: "T", entityId, gridCol: 0, gridRow: 0, colSpan: 6, rowSpan: 6, tileControl: "live", ...more });

// The views ask for the focused field; Node has no document.
beforeAll(() => {
  const g = globalThis as Record<string, unknown>;
  g.document ??= { activeElement: null };
  g.HTMLElement ??= class {};
  g.HTMLInputElement ??= class {};
  g.Node ??= class {};
});
const press = (value: string) => ({ key: "Enter", target: { value, dispatchEvent: () => true, blur: () => undefined }, preventDefault: () => undefined, stopPropagation: () => undefined });
const liveOf = (one: WatchPageTile) => one.live as { with?: Record<string, unknown>; set?: Record<string, unknown> };

describe("a live tile's settings", () => {
  it("add a device beside those found by themselves, which stay", () => {
    const { host, tiles } = hostOf([tile("live.A", { live: { face: "routine" } })]);
    expect(flat(renderLive(host))).toContain("Back, Front");
    const role = templates(renderLive(host)).filter((t) => flat(t).startsWith('<div class="lv-role" data-role=locks')).at(-1);
    bound(role, "combobox", "@keydown=")(press("lock.side"));
    expect(liveOf(tiles()[0]!).with).toEqual({ locks: ["lock.back", "lock.front", "lock.side"] });
  });

  it("show the good range in the sensor's own degrees", () => {
    const range = (unit: string) => {
      const { host } = hostOf([tile("sensor.den", { live: { set: { type: "temp" } } })], {
        hass: { ...HASS, states: { ...STATES, "sensor.den": state("sensor.den", "21", { device_class: "temperature", unit_of_measurement: unit }) } },
      });
      return ["low", "high"].map((key) => /placeholder=([\d.]+)/.exec(flat(templates(renderLive(host)).filter((t) => flat(t).startsWith(`<div class="ts-typing" data-ts-field=liveSet:${key}`)).at(-1)))?.[1]);
    };
    expect(range("°F")).toEqual(["67", "74"]);
    expect(range("°C")).toEqual(["19.5", "23.5"]);
  });

  it("keep a number as it is typed, and hold it as one step", () => {
    const { host, tiles } = hostOf([tile("sensor.freezer", { live: { set: { type: "warmth", low: 5 } } })]);
    const field = () => templates(renderLive(host)).filter((t) => flat(t).startsWith('<div class="ts-typing" data-ts-field=liveSet:low')).at(-1);
    expect(flat(field())).toContain(".value=5");
    const type = (value: string) => {
      host.uiState.set("tile-settings:typed:T:liveSet:low", value);
      bound(field(), "number", "@input=")({ target: { value } });
    };
    type("-0");
    expect(flat(field())).toContain(".value=-0 ");
    expect(liveOf(tiles()[0]!).set!.low).toBe(0);
    type("-0.5");
    expect(liveOf(tiles()[0]!).set!.low).toBe(-0.5);
    // Left again, the box shows what is stored.
    host.uiState.clear();
    expect(flat(field())).toContain(".value=-0.5");
  });

  it("offer no way back from which car it is", () => {
    const hass = { ...HASS, states: { ...STATES, "sensor.kona": state("sensor.kona", "71", { friendly_name: "Kona Battery", device_class: "battery" }) } };
    const role = (level: Record<string, unknown>) => flat(renderLive(hostOf([tile("live.A", { live: { face: "car", with: level } })], { hass }).host));
    expect(role({ level: "sensor.kona" })).not.toContain("Let the tile find it again");
    expect(role({ level: "sensor.kona", range: "sensor.kona" })).toContain("Let the tile find it again");
  });

  it("say where the tile is only a button", () => {
    const why = "Pixel needs a newer HouseLit for live tiles.";
    const drawn = (more: Record<string, unknown>) => flat(renderTileSettings(hostOf([tile("light.sofa")], more).host));
    expect(drawn({ liveOff: why })).toContain(`${why} It is drawn as a button there.`);
    expect(drawn({})).not.toContain("It is drawn as a button there.");
  });

  it("say where a newer look is only a button, and offer no other of them", () => {
    const why = "Old iPhone needs a newer HouseLit for the newer looks.";
    const later = LIVE_FACES.filter((face) => liveIsLook(face) && liveFaceFits(face, HASS.states["light.sofa"]!));
    const drawn = (face: string, more: Record<string, unknown>) => flat(renderTileSettings(hostOf([tile("light.sofa", { live: { face } })], more).host));
    expect(drawn(later[0]!.id, { looksOff: why })).toContain(`${why} It is drawn as a button there.`);
    expect(drawn("light", { looksOff: why })).not.toContain("It is drawn as a button there.");
    const cards = (more: Record<string, unknown>) => {
      const text = flat(renderLooks(hostOf([tile("light.sofa", { live: { face: "light" } })], { ...more, uiState: new Map([["lv:looks:T", { all: true }]]) }).host, "Works as"));
      return { text, names: later.filter((face) => text.includes(face.name)).length };
    };
    expect(cards({}).names).toBeGreaterThan(0);
    expect(cards({ looksOff: why }).names).toBe(0);
    expect(cards({ looksOff: why }).text).toContain(why);
  });
});

describe("a tile for a new subject", () => {
  const why = "Old iPhone needs a newer HouseLit for the newest tiles.";
  const siren = liveFace("beacon")!, board = siren.board;
  afterEach(() => { siren.board = board; });
  const hass = { ...HASS, states: { ...STATES, "siren.hall": state("siren.hall", "off", { friendly_name: "Hall" }) } };
  const looks = (more: Record<string, unknown>) => flat(renderLooks(hostOf([tile("siren.hall", { live: { face: "beacon" } })], { hass, ...more }).host, "Works as"));
  const added = (more: Record<string, unknown>) => {
    const { host, tiles } = hostOf([], { hass, ...more });
    goToPlace(host.uiState, () => renderAddTile(host), "id=at-o-siren.hall");
    bound(renderAddTile(host), "id=at-o-siren.hall", "@click=")({ target: { closest: () => ({}) } });
    return (tiles()[0]!.live as { face?: string } | undefined)?.face;
  };

  it("is said to be a button on a device whose app is older, and never starts as a design that app has not", () => {
    const settings = (more: Record<string, unknown>) => flat(renderTileSettings(hostOf([tile("siren.hall", { live: { face: "beacon" } })], { hass, ...more }).host));
    // Not one yet: nothing is said of it, and nothing changes.
    expect(settings({ subjectsOff: why })).not.toContain(why);
    expect(looks({ subjectsOff: why })).not.toContain(why);
    expect(added({ subjectsOff: why })).toBe("toggle");
    siren.board = 53;
    expect(settings({ subjectsOff: why })).toContain(`${why} It is drawn as a button there.`);
    expect(settings({})).not.toContain(why);
    expect(looks({ subjectsOff: why })).toContain(why);
    // The switch it starts as is on every app.
    expect([added({}), added({ subjectsOff: why })]).toEqual(["toggle", "toggle"]);
  });

  it("stands in Add a tile, off, with the reason once", () => {
    const line = `id=at-live-off>${why}</div>`;
    const text = () => { const { host } = hostOf([], { subjectsOff: why }); return everyPlace(host.uiState, () => renderAddTile(host), ["other"]); };
    const face = liveFace("count")!, was = face.board;
    // Those of the new subjects, as long as they are not counted as ones.
    const newer = LIVE_FACES.filter((one) => (one.board ?? 0) >= 53).map((one) => [one, one.board] as const);
    try {
      for (const [one] of newer) one.board = 1;
      expect(text()).not.toContain("at-live-off");
      face.board = 53;
      expect(text()).toContain(line);
      expect(text()).toContain("aria-describedby=at-live-off");
    } finally {
      face.board = was;
      for (const [one, board] of newer) one.board = board;
    }
  });
});

describe("an option that names somebody of the family book", () => {
  // No face has one yet, so one that is there gets it for the test.
  const face = liveFace("count")!;
  const was = [...face.set];
  const kid: LiveOption = { key: "kid", label: "Who", kind: "book", default: null };
  afterEach(() => { face.set = [...was]; });

  const shown = async (answer: () => Promise<unknown>, set?: Record<string, unknown>, option = kid) => {
    face.set = [...was, option];
    const asked: unknown[] = [];
    let drawn = 0;
    const connection = { sendMessagePromise: (message: unknown) => { asked.push(message); return answer(); } };
    const { host, tiles } = hostOf([tile("live.A", { live: { face: "count", ...(set === undefined ? {} : { set }) } })], { hass: { ...HASS, connection }, requestUpdate: () => { drawn += 1; } });
    const field = () => templates(renderLive(host)).filter((t) => flat(t).startsWith('<label class="field"><span>Who')).at(-1);
    const first = flat(renderLive(host));
    await new Promise((done) => setTimeout(done));
    return { first, text: flat(renderLive(host)), field, tiles, asked, drawn: () => drawn, options: [...flat(field()).matchAll(/<option[^>]*>([^<]*)/g)].map((one) => one[1]) };
  };
  const KIDS = { kids: [{ id: "emma2345", name: "Emma" }, { id: "leo23456", name: "Leo" }, { id: 5 }, null] };

  it("has everybody first, then the names, and keeps the id", async () => {
    const { first, options, field, tiles, asked, drawn } = await shown(async () => KIDS);
    expect(first).toContain("Everybody");
    expect(first).not.toContain("cannot be read");
    expect(options).toEqual(["Everybody", "Emma", "Leo"]);
    expect(asked).toEqual([{ type: "wrist_assistant/chores_get" }]);
    expect(drawn()).toBe(1);
    bound(field(), "Emma", "@change=")({ target: { value: "leo23456" } });
    expect(liveOf(tiles()[0]!).set).toEqual({ kid: "leo23456" });
    bound(field(), "Emma", "@change=")({ target: { value: "" } });
    expect(liveOf(tiles()[0]!).set).toBeUndefined();
  });

  it("asks each list where it is", async () => {
    const baby = await shown(async () => ({ babies: [{ id: "mia23456", name: "Mia" }] }), undefined, { ...kid, key: "baby" });
    expect([baby.options, baby.asked]).toEqual([["The first one", "Mia"], [{ type: "wrist_assistant/baby_get", hours: 1 }]]);
    const who = await shown(async () => ({ people: [{ id: "ann23456", name: "Ann" }] }), undefined, { ...kid, key: "who" });
    expect([who.options, who.asked]).toEqual([["Everybody", "Ann"], [{ type: "wrist_assistant/medicines_get" }]]);
  });

  it("says calmly that the book is empty or cannot be read", async () => {
    expect((await shown(async () => ({ kids: [] }))).text).toContain("There are no children in the family book yet.");
    const broken = await shown(async () => { throw new Error("unknown_command"); }, { kid: "emma2345" });
    expect(broken.text).toContain("The family book cannot be read just now.");
    // Nobody can say that this child is gone.
    expect(broken.options).toEqual(["Everybody", "The one picked before"]);
    expect(liveOf(broken.tiles()[0]!).set).toEqual({ kid: "emma2345" });
  });

  it("never turns one who left into everybody", async () => {
    const { options, tiles, field } = await shown(async () => KIDS, { kid: "gone2345" });
    expect(options).toEqual(["Everybody", "A child who is not in the book any more", "Emma", "Leo"]);
    expect(liveOptionValue(face, tiles()[0]!, "kid")).toBe("gone2345");
    expect(flat(field())).toContain("<option value=gone2345 ?disabled=true");
    // What is no id at all is everybody, as with a room.
    for (const odd of [5, "", ["emma2345"], null, {}]) expect(liveOptionValue(face, tile("live.A", { live: { face: "count", set: { kid: odd } } }) as unknown as WatchPageTile, "kid")).toBeUndefined();
  });

  it("does not leave the home with the page", () => {
    face.set = [...was, kid];
    const without = (live: Record<string, unknown>) => liveWithoutSecrets(tile("live.A", { live }) as unknown as WatchPageTile).live;
    expect(without({ face: "count", set: { kid: "emma2345", name: "Cups" } })).toEqual({ face: "count", set: { name: "Cups" } });
    expect(without({ face: "later", set: { who: "ann23456" } })).toEqual({ face: "later" });
    // The help cord's "Who it calls" is words of its own.
    expect(without({ face: "helpcord", set: { who: "Grandma" } })).toEqual({ face: "helpcord", set: { who: "Grandma" } });
  });
});

describe("Add a tile", () => {
  const why = "Old Watch needs HouseLit 3.3 for live tiles.";
  /** A click on the plus of a row, which adds at once. */
  const PLUS = { target: { closest: () => ({}) } };
  const added = (more: Record<string, unknown>) => {
    const { host, tiles } = hostOf([], more);
    const root = renderAddTile(host);
    bound(root, 'id=at-o-light.sofa', "@click=")(PLUS);
    return { tile: tiles()[0]!, text: flat(root), tiles, host };
  };

  it("makes a device's live tile where every device of the page draws it, else the plain one", () => {
    expect(added({}).tile).toMatchObject({ entityId: "light.sofa", tileControl: "live", colSpan: 4, rowSpan: 6 });
    const plain = added({ liveOff: why }).tile;
    expect(Object.hasOwn(plain, "tileControl")).toBe(false);
    expect([plain.colSpan, plain.rowSpan]).toEqual([6, 4]);
  });

  it("does not add a live tile of the house for a device that would show a dead button, and says why", () => {
    const { host, tiles } = added({ liveOff: why });
    expect(goToPlace(host.uiState, () => renderAddTile(host), "at-live-off")).toContain(`<div class="at-muted" id=at-live-off>${why}</div>`);
    bound(renderAddTile(host), 'aria-describedby=at-live-off', "@click=")(new Event("click"));
    expect(tiles()).toHaveLength(1);
    const fine = added({}).host;
    expect(everyPlace(fine.uiState, () => renderAddTile(fine))).not.toContain("at-live-off");
  });
});

describe("an option that is a folder of pictures", () => {
  const FAMILY = "media-source://media_source/local/family";
  const shown = async (answer: () => Promise<unknown>, set?: Record<string, unknown>) => {
    const asked: unknown[] = [];
    const connection = { sendMessagePromise: (message: unknown) => { asked.push(message); return answer(); } };
    const { host, tiles } = hostOf([tile("live.A", { live: { face: "photoframe", ...(set === undefined ? {} : { set }) } })], { hass: { ...HASS, connection }, requestUpdate: () => undefined });
    renderLive(host);
    await new Promise((done) => setTimeout(done));
    const field = () => templates(renderLive(host)).filter((t) => flat(t).startsWith('<label class="field"><span>Pictures from')).at(-1);
    return { text: flat(renderLive(host)), field, tiles, asked, options: [...flat(field()).matchAll(/<option[^>]*>([^<]*)/g)].map((one) => one[1]) };
  };

  it("offers the folders with how many pictures each has, and keeps the id", async () => {
    const { options, asked, field, tiles } = await shown(async () => ({ folders: [{ id: FAMILY, name: "family", count: 214 }, { id: "", name: "broken" }, null] }));
    expect(asked).toEqual([{ type: "wrist_assistant/frame_folders" }]);
    expect(options).toEqual(["No folder", "family (214)"]);
    bound(field(), "family", "@change=")({ target: { value: FAMILY } });
    expect(liveOf(tiles()[0]!).set).toEqual({ folder: FAMILY });
    bound(field(), "family", "@change=")({ target: { value: "" } });
    expect(liveOf(tiles()[0]!).set).toBeUndefined();
  });

  it("says why there is none, and never drops the one that was picked", async () => {
    expect((await shown(async () => ({ folders: [] }))).text).toContain("No folder of Home Assistant's media has pictures yet.");
    const broken = await shown(async () => { throw new Error("unknown_command"); }, { folder: FAMILY });
    expect(broken.text).toContain("The folders cannot be read just now.");
    expect(broken.options).toEqual(["No folder", "The one picked before"]);
    expect((await shown(async () => ({ folders: [{ id: "media-source://other", name: "other", count: 1 }] }), { folder: FAMILY })).options).toEqual(["No folder", "A folder that is gone", "other (1)"]);
    expect(liveOf(broken.tiles()[0]!).set).toEqual({ folder: FAMILY });
  });
});
