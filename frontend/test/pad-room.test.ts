// The House page's two parts only an iPad has, in the panel: the home map live
// in its tile (`homeMapLive`) and the room picked on it (`roompane`). Both are
// drawn as pictures and offered on an iPad page alone.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LIVE_HOME, LIVE_STATES } from "../dev/live-home.js";
import type { HomeMapDocument } from "../src/home-map/model.js";
import { SymbolBrowser } from "../src/symbols.js";
import { renderAddTile } from "../src/watch-pages/add-tile.js";
import { WatchPagesDraft } from "../src/watch-pages/draft.js";
import { type AddTileHost, NO_ICONS, type TileSettingsHost } from "../src/watch-pages/editor-host.js";
import { WATCH_HOME_MAP_LIVE_HINT } from "../src/watch-pages/home-map-tile.js";
import { liveFace } from "../src/watch-pages/live-tiles.js";
import { paneRows } from "../src/watch-pages/live/roompane.js";
import { livePicture } from "../src/watch-pages/live/still.js";
import type { WatchPage, WatchPageTile, WatchPagesDocument } from "../src/watch-pages/model.js";
import { renderWatchTileFace } from "../src/watch-pages/preview.js";
import { renderTileSettings, tileInspectorSections } from "../src/watch-pages/tile-settings.js";
import { everyPlace } from "./every-place.js";

(globalThis as { document?: unknown }).document ??= { activeElement: null };
(globalThis as { HTMLElement?: unknown }).HTMLElement ??= class {};

const PAGE = "C3A0E000-0000-4000-8000-0000000000A1", TILE = "C3A0E000-0000-4000-8000-0000000000A2", FLOOR = "7B1E0C2A-5D3F-4A8B-9C6D-000000000001";
const map = (): HomeMapDocument => {
  const doc = JSON.parse(readFileSync(join(__dirname, "..", "..", "tests", "fixtures", "home_map", "basic.json"), "utf8")) as HomeMapDocument;
  return { ...doc, floors: [...doc.floors, { ...doc.floors[0]!, id: "7B1E0C2A-5D3F-4A8B-9C6D-000000000002", name: "Upstairs", story: 1, pins: [] }] };
};

function flatten(node: unknown): string {
  if (Array.isArray(node)) return node.map(flatten).join("");
  if (typeof node === "string" || typeof node === "number" || typeof node === "boolean") return String(node);
  if (typeof node !== "object" || node === null) return "";
  const { strings, values } = node as { strings?: readonly string[]; values?: readonly unknown[] };
  return strings === undefined ? "" : strings.map((s, i) => s + (i < (values?.length ?? 0) ? flatten(values![i]) : "")).join("");
}

function hostOf(form: "ipad" | undefined, items: WatchPageTile[], tileId?: string) {
  const draft = new WatchPagesDraft({ schemaVersion: 1, pages: [{ id: PAGE, name: "House", items, ...(form === "ipad" ? { columns: 36 } : {}) }] }, 1);
  const page = () => (draft.document.pages as WatchPage[])[0]!;
  const host = {
    hass: { ...LIVE_HOME, states: LIVE_STATES }, icons: NO_ICONS, symbols: new SymbolBrowser(() => undefined), get document() { return draft.document; }, pageId: PAGE, get page() { return page(); },
    otherPages: [], catalog: undefined, cameraRefreshDefaults: { on: true, debounce: "5" }, homeMap: map(), templateRenders: new Map(), deviceSiblings: () => ({ selects: [], switches: [], sensors: [], all: [] }),
    loadImageSize: async () => undefined, selectSmartRule: () => undefined, busy: false, uiState: new Map<string, unknown>(), apply: (next: WatchPagesDocument) => draft.apply(next), endCoalesce: () => draft.endCoalesce(),
    selectTile: () => undefined, requestUpdate: () => undefined, close: () => undefined, device: "iphone", form, tileId, get tile() { return tileId === undefined ? undefined : (page().items as WatchPageTile[])[0]; },
  };
  return { host: host as unknown as AddTileHost & TileSettingsHost, tile: () => (page().items as WatchPageTile[])[0] as WatchPageTile & Record<string, unknown> };
}

describe("the room picked on the map", () => {
  const face = liveFace("roompane")!;
  const pane = (area?: string): WatchPageTile => ({ id: TILE, entityId: `live.${TILE}`, colSpan: 12, rowSpan: 11, tileControl: "live", live: { face: "roompane", set: area === undefined ? {} : { area } } }) as unknown as WatchPageTile;
  const draw = (area?: string, isHome = true) => flatten(livePicture({ tile: pane(area), face, device: "iphone", width: 362, height: 400, states: isHome ? LIVE_STATES : undefined, home: LIVE_HOME }).body);

  it("is drawn as the room it starts with and a plate for each of its tiles", () => {
    const area = Object.keys(LIVE_HOME.areas ?? {}).find((id) => Object.entries(LIVE_HOME.entities ?? {}).some(([entity, one]) => entity.startsWith("light.") && one?.area_id === id))!;
    const text = draw(area);
    expect(text).toContain(LIVE_HOME.areas![area]!.name!);
    expect(text).toContain("The room you pick on the map");
    expect(text.split("<span class=").length).toBeGreaterThan(1);
    expect(draw(undefined)).toContain("Pick a room for it to start with");
    // With no home at all it shows a good room.
    expect(draw(area, false)).toContain("Blinds");
  });

  it("puts two beside each other and a wide one alone", () => {
    const one = (name: string, wide = false) => ({ icon: "x", name, on: false, ...(wide ? { wide } : {}) });
    expect(paneRows([one("a"), one("b"), one("p", true), one("c")]).map((row) => row.map((p) => p.name))).toEqual([["a", "b"], ["c"], ["p"]]);
  });

  it("is offered on an iPad page and on no other", () => {
    const name = `>${face.name}<`;
    const offered = (device: "ipad" | undefined) => { const { host } = hostOf(device, []); return everyPlace(host.uiState, () => renderAddTile(host)); };
    expect(offered("ipad")).toContain(name);
    expect(offered(undefined)).not.toContain(face.name);
  });
});

describe("the live map", () => {
  const stored = { id: TILE, entityId: `home_map.${FLOOR}`, customLabel: "Home map", colSpan: 24, rowSpan: 18, gridCol: 0, gridRow: 0, homeMapLive: true } as unknown as WatchPageTile;
  const face = (columns: number, keys: Record<string, unknown> = {}) => {
    const page = { id: PAGE, name: "House", items: [stored], columns } as unknown as WatchPage;
    return flatten(renderWatchTileFace({ ...stored, ...keys } as WatchPageTile, { width: 752, height: 587 }, { page, pages: [page], screen: { width: 1180, height: 820 }, phone: {}, scale: 1, states: {}, stateMode: "live", homeMap: map() } as never, 14));
  };

  it("is drawn as the 3D view on an iPad page, with the floors to pick over it", () => {
    const text = face(36);
    expect(text).toContain("data-look=warm");
    expect(text).toContain("wp-hm-floors");
    expect(text.indexOf("Upstairs")).toBeGreaterThan(0);
    expect(face(12)).not.toContain("wp-hm-floors");
    expect(face(36, { homeMapRoomId: "7B1E0C2A-5D3F-4A8B-9C6D-000000000010" })).not.toContain("wp-hm-floors");
  });

  it("is a switch of an iPad page's Home map tile alone", () => {
    const settings = (form: "ipad" | undefined) => {
      const { host } = hostOf(form, [stored], TILE);
      return flatten(renderTileSettings(host, { sections: tileInspectorSections(host) }));
    };
    expect(settings("ipad")).toContain(WATCH_HOME_MAP_LIVE_HINT);
    expect(settings(undefined)).not.toContain(WATCH_HOME_MAP_LIVE_HINT);
  });
});
