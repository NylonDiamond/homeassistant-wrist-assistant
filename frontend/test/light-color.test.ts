// A light's tile in its light's color, or in the one a person picked
// (`light-color.ts`), as it is drawn and as its settings set it.

import { beforeAll, describe, expect, it } from "vitest";
import { SymbolBrowser } from "../src/symbols.js";
import { WatchPagesDraft } from "../src/watch-pages/draft.js";
import { NO_ICONS, type TileSettingsHost } from "../src/watch-pages/editor-host.js";
import { becomesFollowing, followsLight, keptLightColor, lightColorNow, lightColorOffered, tileInLightColor } from "../src/watch-pages/light-color.js";
import { fillColor } from "../src/watch-pages/live/kit.js";
import { livePicture } from "../src/watch-pages/live/still.js";
import { liveFace } from "../src/watch-pages/live-tiles.js";
import type { WatchPage, WatchPageTile, WatchPagesDocument } from "../src/watch-pages/model.js";
import { MATCH_LIGHT_TITLE, renderTileInspector, tileInspectorParts, watchTileInspectorPartChanged, watchTileInspectorPartReset } from "../src/watch-pages/tile-settings.js";
import { openPane } from "./every-pane.js";

const LIGHT = { entity_id: "light.sofa", state: "on", attributes: { friendly_name: "Sofa", supported_color_modes: ["color_temp", "rgb"], brightness: 200, color_mode: "rgb", rgb_color: [255, 0, 0] } };
const STATES = { "light.sofa": LIGHT };
const tile = (more: Record<string, unknown> = {}) => ({ id: "T", entityId: "light.sofa", gridCol: 0, gridRow: 0, colSpan: 6, rowSpan: 6, color: "#0000FF", ...more }) as unknown as WatchPageTile;
const live = (more: Record<string, unknown> = {}) => tile({ tileControl: "live", ...more });

function hostOf(one: WatchPageTile): { host: TileSettingsHost; now: () => WatchPageTile } {
  const draft = new WatchPagesDraft({ schemaVersion: 1, pages: [{ id: "P", name: "Den", items: [one] }] } as unknown as WatchPagesDocument, 1);
  const page = () => (draft.document.pages as WatchPage[])[0]!;
  const now = () => (page().items as WatchPageTile[])[0]!;
  const host = {
    hass: { states: STATES, devices: {}, areas: {}, entities: {} }, icons: NO_ICONS, symbols: new SymbolBrowser(() => undefined),
    get document() { return draft.document; }, get page() { return page(); }, get tile() { return now(); },
    tileId: "T", device: "iphone", pageId: "P", otherPages: [], cameraRefreshDefaults: { on: true, debounce: "5" }, templateRenders: new Map(),
    deviceSiblings: () => ({ selects: [], switches: [], sensors: [], all: [] }), loadImageSize: async () => undefined, selectSmartRule: () => undefined,
    busy: false, uiState: new Map<string, unknown>(), apply: (next: WatchPagesDocument) => draft.apply(next), endCoalesce: () => draft.endCoalesce(),
    selectTile: () => undefined, requestUpdate: () => undefined, close: () => undefined,
  };
  return { host: host as unknown as TileSettingsHost, now };
}
const parts = (host: TileSettingsHost) => tileInspectorParts(host).flatMap((g) => g.parts);

beforeAll(() => {
  const g = globalThis as Record<string, unknown>;
  g.document ??= { activeElement: null };
  g.HTMLElement ??= class {};
  g.HTMLInputElement ??= class {};
  g.Node ??= class {};
});

describe("a light's color", () => {
  it("is offered for the light's own design and the Solid one", () => {
    expect([tile(), tile({ tileControl: "slider" }), live(), live({ live: { face: "lamp" } }), tile({ entityId: "switch.fan" })].map((t) => lightColorOffered(t, LIGHT))).toEqual([true, true, true, false, false]);
  });

  it("is what the tile did before where it does not say", () => {
    expect([live(), tile(), live({ followsLight: false }), tile({ followsLight: true })].map(followsLight)).toEqual([true, false, false, true]);
  });

  it("is the color it shows, or its white", () => {
    expect(lightColorNow(LIGHT)).toBe("#FF0000");
    const white = { ...LIGHT, attributes: { ...LIGHT.attributes, color_mode: "color_temp", color_temp_kelvin: 2700 } };
    expect(lightColorNow(white)).toBe("#FFA640");
    expect(lightColorNow({ ...LIGHT, state: "off" })).toBeUndefined();
    expect(lightColorNow({ ...LIGHT, attributes: { color_mode: "onoff" } })).toBeUndefined();
    // The made up state of a picture of a lit page.
    expect(lightColorNow({ ...LIGHT, attributes: { supported_color_modes: ["rgb"] } })).toBe("#FFA640");
    expect(lightColorNow({ ...LIGHT, attributes: { supported_color_modes: ["onoff"] } })).toBeUndefined();
  });

  it("colors only a plain tile that follows, while its light says one", () => {
    const follows = tile({ followsLight: true });
    expect(tileInLightColor(follows, STATES).color).toBe("#FF0000");
    expect(tileInLightColor(follows, { "light.sofa": { ...LIGHT, state: "off" } })).toBe(follows);
    expect(tileInLightColor(tile(), STATES).color).toBe("#0000FF");
    // The light's own live tile, for where it is too small for its face.
    expect([live(), live({ live: { face: "light" } }), live({ followsLight: false }), live({ live: { face: "lamp" } })].map((t) => tileInLightColor(t, STATES).color)).toEqual(["#FF0000", "#FF0000", "#0000FF", "#0000FF"]);
  });

  it("stays the picked one in the light's own design alone", () => {
    expect(keptLightColor(live({ followsLight: false }), "light")).toEqual([0, 0, 255]);
    expect(keptLightColor(live({ followsLight: false, color: "GRADIENT|#00FF00|#0000FF" }), "light")).toEqual([0, 255, 0]);
    expect(keptLightColor(live({ followsLight: false }), "lamp")).toBeUndefined();
    const vars = (t: WatchPageTile) => livePicture({ tile: t, face: liveFace("light")!, device: "iphone", width: 170, height: 170, states: STATES as never, home: undefined, icons: undefined } as never).vars;
    expect(vars(live())).toContain(`--f1:${fillColor([255, 0, 0])}`);
    expect(vars(live({ followsLight: false }))).toContain(`--f1:${fillColor([0, 0, 255])}`);
  });
});

describe("its settings", () => {
  it("have a color for the light's own design, and none for a lamp", () => {
    expect(parts(hostOf(live()).host)).toContain("color");
    expect(parts(hostOf(live({ live: { face: "lamp" } })).host)).not.toContain("color");
  });

  it("follow on when it becomes a Solid tile", () => {
    const { host, now } = hostOf(live());
    openPane(host.uiState, "design");
    interface Tpl { strings: readonly string[]; values: readonly unknown[] }
    const all = (v: unknown): Tpl[] => (Array.isArray(v) ? v.flatMap(all) : typeof v === "object" && v !== null && Array.isArray((v as Tpl).strings) ? [v as Tpl, ...(v as Tpl).values.flatMap(all)] : []);
    const card = all(renderTileInspector(host)).find((t) => t.strings.some((s) => s.includes("aria-checked")) && t.values.some((v) => typeof v === "string" && v.startsWith("Solid. ")))!;
    (card.values[card.strings.findIndex((s) => s.trimEnd().endsWith("@click="))] as () => void)();
    expect([now().tileControl, now().followsLight, now().color]).toEqual(["slider", true, "#0000FF"]);
    expect(becomesFollowing(live({ followsLight: false }))).toBe(false);
  });

  it("go back to following with the part's reset", () => {
    for (const [one, says] of [[live({ followsLight: false }), undefined], [tile({ followsLight: false }), true]] as const) {
      const { host, now } = hostOf(one);
      expect(watchTileInspectorPartChanged(host, "color")).toBe(true);
      host.apply(watchTileInspectorPartReset(host, "color")!(host.document));
      expect(now().followsLight).toBe(says);
      expect(watchTileInspectorPartChanged(host, "color")).toBe(false);
    }
  });

  it("show the colors only with the switch off", () => {
    interface Tpl { strings: readonly string[]; values: readonly unknown[] }
    const isTpl = (v: unknown): v is Tpl => typeof v === "object" && v !== null && Array.isArray((v as Tpl).strings) && Array.isArray((v as Tpl).values);
    const all = (v: unknown): Tpl[] => {
      if (Array.isArray(v)) return v.flatMap(all);
      if (isTpl(v)) return [v, ...v.values.flatMap(all)];
      const given = (v as { values?: unknown[] } | null)?.values;
      return Array.isArray(given) ? given.flatMap((g) => all(typeof g === "function" && g.length === 0 ? (g as () => unknown)() : g)) : [];
    };
    const { host, now } = hostOf(live());
    host.uiState.set("pane:at", "color");
    const find = () => all(renderTileInspector(host)).find((t) => t.values[0] === MATCH_LIGHT_TITLE);
    const row = find();
    expect(row).toBeDefined();
    (row!.values.filter((v) => typeof v === "function").at(-1) as () => void)();
    expect(now().followsLight).toBe(false);
  });
});
