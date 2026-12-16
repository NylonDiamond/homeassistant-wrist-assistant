// A tile's Arrangement (`arrange`): reading and writing the key, the
// placement math, the One Look drawing that applies it, the version note,
// and the Arrangement card. The shared fixtures have their own test
// (`arrange-fixtures.test.ts`). Plan: app repo
// docs/page_editor_calm_plan_2026-10.md, "The Arrangement key", steps 5 and 6.

import { nothing, svg } from "lit";
import { describe, expect, it } from "vitest";

import type { HassEntityState } from "../src/ha-api.js";
import type { IconProvider } from "../src/renderer.js";
import { phonePagesLayout, phonePagesScreen } from "../src/phone-frame.js";
import { SymbolBrowser } from "../src/symbols.js";
import { MIN_VERSION_FOR_ARRANGEMENT, arrangementFor, arrangementUpdateNote } from "../src/version.js";
import { WatchPagesDraft } from "../src/watch-pages/draft.js";
import { NO_ICONS, type TileSettingsHost } from "../src/watch-pages/editor-host.js";
import { type WatchPage, type WatchPageTile, type WatchPagesDocument, watchPageTiles } from "../src/watch-pages/model.js";
import { type WatchPagePreviewInput, renderWatchTileFace, watchTileOneLookModel } from "../src/watch-pages/preview.js";
import {
  arrangeNameAlign,
  arrangePartRect,
  encodeTileArrange,
  normalizeTileArrange,
  withArrangePart,
} from "../src/watch-pages/one-look/arrange.js";
import {
  arrangeFrame,
  arrangeFreeBlock,
  arrangeOffered,
  arrangePartDrawn,
  arrangePickedPart,
  arrangeResizeNote,
  arrangeStageParts,
  setArrangePickedPart,
} from "../src/watch-pages/arrange-model.js";
import { setWatchTileArrange, setWatchTileIconSize } from "../src/watch-pages/tile-settings-model.js";
import { oneLookRectsIntersect } from "../src/watch-pages/one-look/layout.js";
import { ARRANGE_TOOLS_CLOSE, ARRANGE_TOOLS_OPEN, renderArrangeSection } from "../src/watch-pages/arrange-card.js";
import {
  tileArrangeShown,
  tileInspectorParts,
  tileInspectorSections,
  watchTileInspectorPartChanged,
  watchTileInspectorPartReset,
} from "../src/watch-pages/tile-settings.js";

(globalThis as { document?: unknown }).document ??= { activeElement: null };
(globalThis as { HTMLElement?: unknown }).HTMLElement ??= class {};
(globalThis as { HTMLInputElement?: unknown }).HTMLInputElement ??= class {};

// ── the key ──────────────────────────────────────────────────────────────

describe("reading and writing the key", () => {
  it("reads Default for anything that is not an arrangement", () => {
    for (const raw of [undefined, null, 3, "tr", [], {}, { v: 1 }, { v: 1, parts: [] }, { v: 1, parts: {} }, { v: 2, parts: { icon: { spot: "tr" } } }]) {
      expect(normalizeTileArrange(raw), JSON.stringify(raw)).toBeUndefined();
    }
  });

  it("clamps numbers, drops junk and defaults, and keeps an unversioned key", () => {
    expect(normalizeTileArrange({ parts: { icon: { spot: "tr", dx: 0.9, dy: -2, scale: 3, hidden: true, glow: 1 }, wings: { spot: "tl" } } }))
      .toEqual({ v: 1, parts: { icon: { spot: "tr", dx: 0.5, dy: -0.5, scale: 1.5, hidden: true } } });
    expect(normalizeTileArrange({ v: 1, parts: { icon: { scale: 0.2 }, name: { spot: "middle", dx: "1", hidden: "yes" } } }))
      .toEqual({ v: 1, parts: { icon: { scale: 0.8 } } });
    // A part at every default is no change, and goes.
    expect(normalizeTileArrange({ v: 1, parts: { icon: { dx: 0, dy: 0, scale: 1, hidden: false }, state: { hidden: true } } }))
      .toEqual({ v: 1, parts: { state: { hidden: true } } });
    expect(normalizeTileArrange({ v: 1, parts: { name: { dx: 0.1 + 0.2 } } })?.parts.name?.dx).toBe(0.3);
  });

  it("writes the parts and their keys in a fixed order, and nothing for Default", () => {
    const out = encodeTileArrange({ v: 1, parts: { state: { hidden: true }, icon: { hidden: true, scale: 1.2, spot: "tr" } } });
    expect(JSON.stringify(out)).toBe('{"v":1,"parts":{"icon":{"spot":"tr","scale":1.2,"hidden":true},"state":{"hidden":true}}}');
    expect(encodeTileArrange(undefined)).toBeUndefined();
  });

  it("changes one part, dropping it and then the key when it goes back", () => {
    const a = withArrangePart(undefined, "icon", (e) => ({ ...e, spot: "tl" }));
    expect(a).toEqual({ v: 1, parts: { icon: { spot: "tl" } } });
    const b = withArrangePart(a, "name", (e) => ({ ...e, scale: 1.2 }));
    expect(b).toEqual({ v: 1, parts: { icon: { spot: "tl" }, name: { scale: 1.2 } } });
    const c = withArrangePart(b, "icon", ({ spot: _, ...rest }) => rest);
    expect(c).toEqual({ v: 1, parts: { name: { scale: 1.2 } } });
    expect(withArrangePart(c, "name", (e) => ({ ...e, scale: 1 }))).toBeUndefined();
  });

  it("sets the tile key sparsely, removes it for Default, and changes nothing when it is already so", () => {
    const doc = { schemaVersion: 1, pages: [{ id: "P", name: "P", items: [{ id: "T", entityId: "light.a" }] }] } as unknown as WatchPagesDocument;
    const set = setWatchTileArrange(doc, "P", "T", { v: 1, parts: { icon: { spot: "br", dx: 0 } } });
    const tileOf = (d: WatchPagesDocument) => ((d.pages as WatchPage[])[0]!.items as WatchPageTile[])[0]!;
    expect(tileOf(set).arrange).toEqual({ v: 1, parts: { icon: { spot: "br" } } });
    expect(setWatchTileArrange(set, "P", "T", { v: 1, parts: { icon: { spot: "br" } } })).toBe(set);
    const gone = setWatchTileArrange(set, "P", "T", undefined);
    expect(Object.hasOwn(tileOf(gone), "arrange")).toBe(false);
    expect(setWatchTileArrange(gone, "P", "T", undefined)).toBe(gone);
  });
});

// ── the math ─────────────────────────────────────────────────────────────

describe("the placement math", () => {
  const T = { width: 100, height: 80 };
  const C = { x: 6, y: 6, width: 88, height: 68 };
  const R = { x: 30, y: 20, width: 40, height: 40 };

  it("anchors each spot to the content box", () => {
    expect(arrangePartRect(T, C, R, "icon", { spot: "tl" }).rect).toEqual({ x: 6, y: 6, width: 40, height: 40 });
    expect(arrangePartRect(T, C, R, "icon", { spot: "mc" }).rect).toEqual({ x: 30, y: 20, width: 40, height: 40 });
    expect(arrangePartRect(T, C, R, "icon", { spot: "br" }).rect).toEqual({ x: 54, y: 34, width: 40, height: 40 });
    expect(arrangePartRect(T, C, R, "icon", { spot: "tc" }).rect).toEqual({ x: 30, y: 6, width: 40, height: 40 });
    expect(arrangePartRect(T, C, R, "icon", { spot: "ml" }).rect).toEqual({ x: 6, y: 20, width: 40, height: 40 });
  });

  it("scales about the native centre, the name only in height, then moves by shares of the tile", () => {
    expect(arrangePartRect(T, C, R, "icon", { scale: 1.5 }).rect).toEqual({ x: 20, y: 10, width: 60, height: 60 });
    expect(arrangePartRect(T, C, R, "name", { scale: 1.5 }).rect).toEqual({ x: 30, y: 10, width: 40, height: 60 });
    expect(arrangePartRect(T, C, R, "icon", { dx: 0.1, dy: -0.25 }).rect).toEqual({ x: 40, y: 0, width: 40, height: 40 });
    expect(arrangePartRect(T, C, R, "state", { spot: "br", scale: 0.8, dx: -0.05 }).rect).toEqual({ x: 57, y: 42, width: 32, height: 32 });
  });

  it("keeps an unlisted part native, and reports hidden and the name's alignment", () => {
    expect(arrangePartRect(T, C, R, "state", undefined)).toEqual({ rect: R, scale: 1, hidden: false });
    expect(arrangePartRect(T, C, R, "state", { hidden: true }).hidden).toBe(true);
    expect(arrangeNameAlign({ spot: "bl" }, "center")).toBe("leading");
    expect(arrangeNameAlign({ spot: "tc" }, "center")).toBe("center");
    expect(arrangeNameAlign({ spot: "mr" }, "center")).toBe("trailing");
    expect(arrangeNameAlign({ dx: 0.2 }, "center")).toBe("center");
  });
});

// ── the drawing ──────────────────────────────────────────────────────────

/** A template's text with its values, as lit would write it. */
function text(t: unknown): string {
  if (typeof t === "symbol" || t === null || t === undefined) return "";
  if (Array.isArray(t)) return t.map(text).join("");
  if (typeof t !== "object") return String(t);
  const r = t as { strings?: readonly string[]; values?: unknown[] };
  if (r.strings === undefined) return "";
  return r.strings.map((s, i) => s + (i < (r.values?.length ?? 0) ? text(r.values![i]) : "")).join("");
}
function styleOf(markup: string, cls: string): string | undefined {
  return new RegExp(`<[a-z]+ class="${cls}(?: [^"]*)?"[^>]*?style=([^>]*)>`).exec(markup)?.[1]?.replace(/\s*\/$/, "");
}
function place(style: string | undefined): { x: number; y: number; w: number; h: number } {
  const n = (k: string) => Number(new RegExp(`(?:^|;)${k}:(-?[\\d.]+)px`).exec(style ?? "")?.[1]);
  return { x: n("left"), y: n("top"), w: n("width"), h: n("height") };
}
const BOXES: Record<string, [number, number]> = { lightbulb: [13.53, 22.22], "lightbulb.fill": [13.53, 22.22], person: [18, 20], "person.fill": [18, 20] };
const icons: IconProvider = {
  render: (name: string, size: number, colour: string) => {
    const box = BOXES[name];
    return box === undefined ? undefined : svg`<svg width=${size} height=${size} viewBox=${`0 0 ${box[0]} ${box[1]}`} fill=${colour}><rect /></svg>`;
  },
  available: () => true,
  names: () => Object.keys(BOXES),
};
const page: WatchPage = { id: "P", name: "P", items: [] };
const lit = (id: string, extra: Record<string, unknown> = {}): Record<string, HassEntityState> => ({
  [id]: { entity_id: id, state: "on", attributes: { brightness: 189, ...extra }, last_changed: "", last_updated: "" },
});
const UNIT = 15.5;
const cellOf = (cols: number, rows: number) => ({ width: cols * UNIT + (cols - 1) * 2, height: rows * UNIT + (rows - 1) * 2 });
const light = (extra: Partial<WatchPageTile> = {}): WatchPageTile => ({ id: "T", entityId: "light.kitchen", colSpan: 6, rowSpan: 4, customLabel: "Kitchen", color: "#8F7BEA", ...extra });
function watchInput(states: Record<string, HassEntityState>): WatchPagePreviewInput {
  return { page, pages: [page], screen: { width: 211, height: 251 }, states, icons, scale: 1, oneLook: true };
}
const onWatch = (t: WatchPageTile, cols = 6, rows = 4, states = lit("light.kitchen")) =>
  text(renderWatchTileFace(t, cellOf(cols, rows), watchInput(states), UNIT));

describe("an Icon Size past what fits", () => {
  const model = (size: number | undefined) => watchTileOneLookModel(light(size === undefined ? {} : { iconSizeOverride: size }), cellOf(6, 4), watchInput(lit("light.kitchen")), UNIT)!;

  it("grows the icon about its centre until its ink meets the text, which stays where it was", () => {
    const fits = model(48).layout;
    const grown = model(150).layout;
    expect(grown.mode).toBe("centred");
    expect(grown.stateRect).toEqual(fits.stateRect);
    expect(grown.textOrigin).toEqual(fits.textOrigin);
    expect(grown.name).toEqual(fits.name);
    expect(grown.discRect.x + grown.discRect.width / 2).toBeCloseTo(fits.discRect.x + fits.discRect.width / 2, 5);
    expect(grown.discRect.y + grown.discRect.height / 2).toBeCloseTo(fits.discRect.y + fits.discRect.height / 2, 5);
    expect(grown.discRect.width).toBeGreaterThanOrEqual(fits.discRect.width);
    expect(grown.glyphSize / fits.glyphSize).toBeCloseTo(grown.discRect.width / fits.discRect.width, 5);
    // It stops where its ink would meet the name or the state (2026-11-05:
    // a big bulb ran into "House").
    const ink = grown.glyphInk!;
    const band = { x: 0, y: grown.textOrigin.y, width: grown.size.width, height: grown.textHeight };
    const shrunk = { x: ink.x + 0.01, y: ink.y + 0.01, width: ink.width - 0.02, height: ink.height - 0.02 };
    expect(oneLookRectsIntersect(shrunk, band)).toBe(false);
    expect(oneLookRectsIntersect(shrunk, grown.stateRect!)).toBe(false);
  });

  it("grows no less than the layout's own: never smaller just past the old largest", () => {
    const edge = model(48).layout.discRect.width;
    const past = model(50).layout.discRect.width;
    expect(past).toBeGreaterThanOrEqual(edge);
    expect(past - edge).toBeLessThan(5);
  });

  it("changes nothing for a size the old editor could store, or for Auto", () => {
    expect(model(undefined).style.iconGrow).toBeUndefined();
    expect(model(20).style.iconGrow).toBeUndefined();
    // More than room for the text here, but a size stored before: it gives way.
    expect(model(48).style.iconGrow).toBeUndefined();
    expect(model(150).style.iconGrow).toBeCloseTo(150 - 48.6, 5);
  });

  it("stores up to 400 under One Look, and the tile's own largest under the old look", () => {
    const start = { schemaVersion: 1, pages: [{ id: PAGE_ID, name: "P", items: [{ id: TILE_ID, gridCol: 0, gridRow: 0, ...KITCHEN }] }] } as WatchPagesDocument;
    const stored = (d: WatchPagesDocument) => watchPageTiles((d.pages as WatchPage[])[0])[0]!.iconSizeOverride;
    expect(stored(setWatchTileIconSize(start, PAGE_ID, TILE_ID, 400, { oneLook: true }))).toBe(400);
    expect(setWatchTileIconSize(start, PAGE_ID, TILE_ID, 401, { oneLook: true })).toBe(start);
    expect(setWatchTileIconSize(start, PAGE_ID, TILE_ID, 400)).toBe(start);
  });
});

describe("One Look draws the arrangement", () => {
  it("moves the glyph and its glow together to a spot, at its size", () => {
    const native = onWatch(light());
    const moved = onWatch(light({ arrange: { v: 1, parts: { icon: { spot: "tl", scale: 1.2 } } } }));
    const g0 = place(styleOf(native, "ol-glyph"));
    const g1 = place(styleOf(moved, "ol-glyph"));
    const h0 = place(styleOf(native, "ol-halo"));
    const h1 = place(styleOf(moved, "ol-halo"));
    expect(g1.w).toBeCloseTo(g0.w * 1.2, 1);
    expect(h1.w).toBeCloseTo(h0.w * 1.2, 1);
    // The glow stays centred on the glyph.
    expect(h1.x + h1.w / 2).toBeCloseTo(g1.x + g1.w / 2, 1);
    expect(h1.y + h1.h / 2).toBeCloseTo(g1.y + g1.h / 2, 1);
    // Top left of the content box: the tile's inset.
    const model = watchTileOneLookModel(light({ arrange: { v: 1, parts: { icon: { spot: "tl" } } } }), cellOf(6, 4), watchInput(lit("light.kitchen")), UNIT)!;
    expect(model.arrange?.icon?.rect.x).toBeCloseTo(model.layout.insetH, 5);
    expect(model.arrange?.icon?.rect.y).toBeCloseTo(model.layout.insetV, 5);
  });

  it("aligns the name by its spot's column and scales its font", () => {
    const native = onWatch(light());
    const moved = onWatch(light({ arrange: { v: 1, parts: { name: { spot: "tl", scale: 1.5 } } } }));
    const nameStyle = styleOf(moved, "ol-text");
    expect(nameStyle).toContain("align-items:flex-start");
    expect(place(nameStyle).w).toBeCloseTo(place(styleOf(native, "ol-text")).w, 2);
    const size = (m: string) => Number(/font:\d+ ([\d.]+)px/.exec(styleOf(m, "ol-name") ?? "")?.[1]);
    expect(size(moved)).toBeCloseTo(size(native) * 1.5, 1);
    expect(styleOf(onWatch(light({ arrange: { v: 1, parts: { name: { spot: "br" } } } })), "ol-text")).toContain("align-items:flex-end");
  });

  it("hides a part without moving the others", () => {
    const native = onWatch(light());
    const hidden = onWatch(light({ arrange: { v: 1, parts: { state: { hidden: true }, icon: { hidden: true } } } }));
    expect(native).toContain(`class="ol-state`);
    expect(hidden).not.toContain(`class="ol-state`);
    expect(hidden).not.toContain(`class="ol-glyph"`);
    expect(hidden).not.toContain(`class="ol-halo"`);
    expect(styleOf(hidden, "ol-text")).toBe(styleOf(native, "ol-text"));
  });

  it("puts a person's photo where the icon goes", () => {
    const states: Record<string, HassEntityState> = {
      "person.jesse": { entity_id: "person.jesse", state: "home", attributes: { entity_picture: "/p.jpg" }, last_changed: "", last_updated: "" },
    };
    const person = (extra: Partial<WatchPageTile> = {}): WatchPageTile => ({ id: "T", entityId: "person.jesse", colSpan: 6, rowSpan: 5, customLabel: "Jesse", ...extra });
    const native = place(styleOf(onWatch(person(), 6, 5, states), "ol-photo"));
    const moved = place(styleOf(onWatch(person({ arrange: { v: 1, parts: { icon: { spot: "tr", scale: 0.8 } } } }), 6, 5, states), "ol-photo"));
    expect(native.w).toBeGreaterThan(0);
    expect(moved.w).toBeCloseTo(native.w * 0.8, 1);
    expect(moved.x + moved.w).toBeGreaterThan(native.x + native.w);
  });

  it("ignores the key where Free is not offered: a strip, a chart, a camera picture", () => {
    const key = { v: 1, parts: { icon: { spot: "br", scale: 1.5 }, state: { hidden: true } } };
    expect(onWatch(light({ rowSpan: 3, arrange: key }), 12, 3)).toBe(onWatch(light({ rowSpan: 3 }), 12, 3));
    const camStates: Record<string, HassEntityState> = {
      "camera.porch": { entity_id: "camera.porch", state: "idle", attributes: { entity_picture: "/c.jpg" }, last_changed: "", last_updated: "" },
    };
    const cam = (extra: Partial<WatchPageTile> = {}): WatchPageTile => ({ id: "C", entityId: "camera.porch", colSpan: 6, rowSpan: 4, cameraDisplayMode: "preview", ...extra });
    const camModel = watchTileOneLookModel(cam({ arrange: key }), cellOf(6, 4), watchInput(camStates), UNIT);
    expect(camModel?.arrange).toBeUndefined();
    expect(arrangeFreeBlock(camModel)).toContain("camera's picture");
    const strip = watchTileOneLookModel(light({ rowSpan: 3, arrange: key }), cellOf(12, 3), watchInput(lit("light.kitchen")), UNIT);
    expect(arrangeFreeBlock(strip)).toContain("under 4 rows");
    expect(arrangeFreeBlock(watchTileOneLookModel(light(), cellOf(6, 4), watchInput(lit("light.kitchen")), UNIT))).toBeUndefined();
  });

  it("draws it on the iPhone too", () => {
    const phone = phonePagesLayout(undefined, { look: "iphone" });
    const input: WatchPagePreviewInput = { page, pages: [page], screen: phonePagesScreen(phone), phone, states: lit("light.kitchen"), icons, scale: 1 };
    const unit = (380 - 22) / 12;
    const cell = { width: 6 * unit + 10, height: 4 * unit + 6 };
    const model = watchTileOneLookModel(light({ arrange: { v: 1, parts: { icon: { spot: "br" } } } }), cell, input, unit)!;
    // On the iPhone, laid out as the zoomed watch (`OneLookZoom`): its own
    // Arrangement is the iPhone's feature, so it is placed.
    expect(model.platform).toBe("phone");
    expect(model.device).toBe("watch");
    expect(model.zoom).toBeGreaterThan(1);
    const r = model.arrange!.icon!.rect;
    expect(r.x + r.width).toBeCloseTo(model.layout.size.width - model.layout.insetH, 5);
    expect(r.y + r.height).toBeCloseTo(model.layout.size.height - model.layout.insetV, 5);
  });
});

// ── the version note ─────────────────────────────────────────────────────

describe("the version note", () => {
  it("is set to 3.2.0, the release that draws it", () => {
    expect(MIN_VERSION_FOR_ARRANGEMENT).toBe("3.2.0");
    expect(arrangementFor("3.1.0")).toBe(false);
    expect(arrangementFor("3.2.0")).toBe(true);
    expect(arrangementUpdateNote([])).toBeUndefined();
  });

  it("with a minimum set, an older version does not draw it and an unreported one does", () => {
    expect(arrangementFor("3.2.0", "3.2.0")).toBe(true);
    expect(arrangementFor("3.10.0", "3.2.0")).toBe(true);
    expect(arrangementFor("3.1.9", "3.2.0")).toBe(false);
    expect(arrangementFor(null, "3.2.0")).toBe(true);
    expect(arrangementFor(undefined, "3.2.0")).toBe(true);
  });

  it("names the devices that draw Default", () => {
    expect(arrangementUpdateNote([], "3.2.0")).toBeUndefined();
    expect(arrangementUpdateNote(["Chen Watch"], "3.2.0")).toBe("Needs HouseLit 3.2 on Chen Watch. Until then it draws the Standard layout.");
    expect(arrangementUpdateNote(["A", "B", "C"], "3.2.0")).toBe("Needs HouseLit 3.2 on A, B and C. Until then they draw the Standard layout.");
  });
});

// ── the card ─────────────────────────────────────────────────────────────

interface Tpl { strings: readonly string[]; values: unknown[] }
const isTpl = (n: unknown): n is Tpl => typeof n === "object" && n !== null && "strings" in n && "values" in n;
function templates(node: unknown, out: Tpl[] = []): Tpl[] {
  if (Array.isArray(node)) for (const n of node) templates(n, out);
  else if (isTpl(node)) {
    out.push(node);
    for (const v of node.values) templates(v, out);
  }
  return out;
}
/** Move the range slider labelled `label` to `value`. */
function slide(root: unknown, label: string, value: number): void {
  for (const t of templates(root)) {
    t.strings.forEach((s, i) => {
      if (!s.trimEnd().endsWith("@input=") || !t.strings.some((part) => part.includes("type=\"range\""))) return;
      if (t.values.every((v) => v !== label)) return;
      (t.values[i] as (e: unknown) => void)({ target: { value: String(value) } });
    });
  }
}
/** Press the smallest @click button whose markup holds `marker`. */
function click(root: unknown, marker: string): void {
  const found = templates(root)
    .map((t) => {
      let markup = "";
      let fn: unknown;
      t.strings.forEach((s, i) => {
        markup += s;
        if (i >= t.values.length) return;
        const v = t.values[i];
        if (typeof v === "function" && s.trimEnd().endsWith("@click=")) fn ??= v;
        markup += text(v);
      });
      return { markup, fn };
    })
    .filter((c) => c.markup.includes(marker) && c.fn !== undefined)
    .sort((a, b) => a.markup.length - b.markup.length);
  if (found.length === 0) throw new Error(`no @click near ${marker}`);
  (found[0]!.fn as (e: unknown) => void)({ currentTarget: null, stopPropagation() {} });
}

const PAGE_ID = "C3A0E000-0000-4000-8000-0000000000AA";
const TILE_ID = "C3A0E000-0000-4000-8000-000000000001";

/** The states the card's tiles read: a lit light, a camera with a picture,
 * and a script, which has no state line. */
const CARD_STATES = {
  ...lit("light.kitchen"),
  "camera.porch": { entity_id: "camera.porch", state: "idle", attributes: { entity_picture: "/api/camera_proxy/camera.porch" } },
  "script.movie": { entity_id: "script.movie", state: "off", attributes: {} },
};

function tileHost(t: Record<string, unknown>, opts: { oneLook?: boolean; pickers?: { name: string; version: string | null }[]; device?: "watch" | "iphone"; pageKeys?: Record<string, unknown> } = {}) {
  const draft = new WatchPagesDraft({ schemaVersion: 1, pages: [{ id: PAGE_ID, name: "Living", ...opts.pageKeys, items: [{ id: TILE_ID, gridCol: 0, gridRow: 0, ...t }] }] }, 1);
  const pageNow = () => (draft.document.pages as WatchPage[])[0]!;
  const host = {
    hass: { states: CARD_STATES },
    icons: NO_ICONS,
    symbols: new SymbolBrowser(() => undefined),
    get document() { return draft.document; },
    pageId: PAGE_ID,
    get page() { return pageNow(); },
    otherPages: [],
    catalog: undefined,
    cameraRefreshDefaults: { on: true, debounce: "5" },
    behavior: undefined,
    musicAssistant: undefined,
    cloudTTS: undefined,
    templateRenders: new Map(),
    deviceSiblings: () => ({ selects: [], switches: [], sensors: [], all: [] }),
    smartRuleId: undefined,
    busy: false,
    uiState: new Map<string, unknown>(),
    apply: (next: WatchPagesDocument, o?: { coalesce?: string }) => draft.apply(next, o),
    endCoalesce: () => draft.endCoalesce(),
    selectTile: () => undefined,
    requestUpdate: () => undefined,
    tileId: TILE_ID,
    get tile() { return ((pageNow().items as WatchPageTile[] | undefined) ?? []).find((x) => x.id === TILE_ID) ?? ({} as WatchPageTile); },
    oneLook: opts.oneLook ?? true,
    ...(opts.device === undefined ? {} : { device: opts.device }),
    ...(opts.pickers === undefined ? {} : { pickers: opts.pickers }),
  } as unknown as TileSettingsHost;
  return { host, draft };
}
/** The Arrangement section's rows: Arrange, Part and the part's rows. */
const head = (host: TileSettingsHost) => renderArrangeSection(host);
const card = head;
const KITCHEN = { entityId: "light.kitchen", colSpan: 6, rowSpan: 4, customLabel: "Kitchen", color: "#8F7BEA" };
const stored = (host: TileSettingsHost) => host.tile.arrange;
/** The live tile and its tools stand behind Move the parts unless the tile
 * has a layout of its own: press it. */
const openTools = (host: TileSettingsHost) => click(head(host), `>${ARRANGE_TOOLS_OPEN}<`);
/** The look that reads as picked. */
const lookOn = (look: string) => new RegExp(`class="pc-opt on\\s*"[^>]*data-value=${look}\\b`);
const ANY_LOOK_ON = /class="pc-opt on[\s"]/;
/** The markup of Move the parts or Done moving, up to its words. */
function toolsButton(markup: string): string {
  const at = markup.indexOf(`class="ghost ts-reset-btn ts-arr-open"`);
  if (at < 0) throw new Error("no Move the parts button");
  return markup.slice(at, markup.indexOf("</button>", at));
}

describe("the Arrangement card", () => {
  it("comes last in the Look card's lead under One Look, for tiles with their own parts", () => {
    // No settings section of its own: an inspector part of the Look card.
    expect(tileInspectorSections(tileHost(KITCHEN).host).slice(0, 2)).toEqual(["size", "icon"]);
    expect(tileArrangeShown(tileHost(KITCHEN).host)).toBe(true);
    expect(tileInspectorParts(tileHost(KITCHEN).host).find((g) => g.group === "look")?.parts).toEqual(["color", "icon", "iconColor", "arrange"]);
    expect(tileInspectorParts(tileHost(KITCHEN).host).find((g) => g.group === "on")?.parts.slice(0, 2)).toEqual(["text", "state"]);
    expect(tileArrangeShown(tileHost(KITCHEN, { oneLook: false }).host)).toBe(false);
    expect(tileInspectorParts(tileHost(KITCHEN, { oneLook: false }).host).find((g) => g.group === "look")?.parts).toEqual(["color", "icon"]);
    for (const entityId of ["spacer.x", "divider.line.light", "template.x", "map.x", "macro.x"]) {
      expect(arrangeOffered({ id: "x", entityId }), entityId).toBe(false);
    }
    expect(arrangeOffered({ id: "x", entityId: "camera.porch" })).toBe(true);
  });

  it("starts on Standard, the looks in view and the tools behind Move the parts, with nothing written", () => {
    const { host, draft } = tileHost(KITCHEN);
    const doc = draft.document;
    const markup = text(card(host));
    expect(markup).toMatch(lookOn("standard"));
    expect(markup).toContain("aria-label=Look");
    expect(markup).toContain("Use on whole page");
    expect(markup).not.toContain("data-value=custom");
    expect(markup).not.toContain("aria-label=Part");
    expect(toolsButton(markup)).toMatch(/^class="ghost ts-reset-btn ts-arr-open" aria-expanded=false\s/);
    expect(toolsButton(markup).endsWith(`>${ARRANGE_TOOLS_OPEN}`)).toBe(true);
    expect(draft.document).toBe(doc);
  });

  it("opens the tools by Move the parts, keeps them open, and folds them by Done moving, writing nothing", () => {
    const { host, draft } = tileHost(KITCHEN);
    const doc = draft.document;
    openTools(host);
    const open = text(card(host));
    expect(open).toContain("aria-label=Part");
    expect(open).toContain("aria-label=Spot of the icon");
    expect(toolsButton(open)).toMatch(/^class="ghost ts-reset-btn ts-arr-open" aria-expanded=true\s/);
    expect(toolsButton(open).endsWith(`>${ARRANGE_TOOLS_CLOSE}`)).toBe(true);
    // The looks stay, and a look picked keeps the tools open.
    expect(open).toMatch(lookOn("standard"));
    click(head(host), "data-value=corners");
    expect(text(card(host))).toContain("aria-label=Part");
    host.endCoalesce();
    click(head(host), "data-value=standard");
    expect(draft.document).not.toBe(doc);
    expect(Object.hasOwn(host.tile, "arrange")).toBe(false);
    click(head(host), `>${ARRANGE_TOOLS_CLOSE}<`);
    const folded = text(card(host));
    expect(folded).not.toContain("aria-label=Part");
    expect(folded).toContain(`>${ARRANGE_TOOLS_OPEN}<`);
  });

  it("shows the tools at once for a layout of its own, with no button to fold them", () => {
    const { host } = tileHost({ ...KITCHEN, arrange: { v: 1, parts: { icon: { spot: "tl" } } } });
    const markup = text(card(host));
    expect(markup).toContain("aria-label=Part");
    expect(markup).not.toMatch(ANY_LOOK_ON);
    expect(markup).not.toContain("ts-arr-open");
  });

  it("draws the editor's live tile whichever look the tile has, after the looks and before Part", () => {
    const { host } = tileHost(KITCHEN);
    openTools(host);
    const picture = () => svg`<rect class="big-tile"></rect>`;
    for (const look of ["standard", "corners"]) {
      click(head(host), `data-value=${look}`);
      const markup = text(renderArrangeSection(host, picture));
      expect(markup).toContain(`<div class="ts-arr-pic"><rect class="big-tile"></rect></div>`);
      expect(markup.indexOf("aria-label=Look")).toBeLessThan(markup.indexOf("ts-arr-pic"));
      expect(markup.indexOf("ts-arr-pic")).toBeLessThan(markup.indexOf("aria-label=Part"));
    }
  });

  it("draws the words to try under the live tile, before the words on how to drag", () => {
    const { host } = tileHost(KITCHEN);
    openTools(host);
    const markup = text(renderArrangeSection(host, () => svg`<rect class="big-tile"></rect>`, undefined, undefined, () => svg`<rect class="words"></rect>`));
    expect(markup.indexOf("big-tile")).toBeLessThan(markup.indexOf("words"));
    expect(markup.indexOf("words")).toBeLessThan(markup.indexOf("Drag a part to move it"));
  });

  it("keeps the tile's place while a drag on the stage takes the tile away", () => {
    const { host } = tileHost(KITCHEN);
    openTools(host);
    expect(text(renderArrangeSection(host, () => nothing))).toContain(`class="ts-arr-pic"`);
  });

  it("writes a look at once as one undo step, and reads it back as that look, not Custom", () => {
    const { host, draft } = tileHost(KITCHEN);
    click(head(host), "data-value=corners");
    expect(stored(host)).toEqual({ v: 1, parts: { icon: { spot: "tr", scale: 0.8 }, name: { spot: "bl" } } });
    expect(text(card(host))).toMatch(lookOn("corners"));
    // A look keeps its tools folded, as Custom never does.
    expect(text(card(host))).toContain(`>${ARRANGE_TOOLS_OPEN}<`);
    click(head(host), "data-value=icon");
    expect(stored(host)).toEqual({ v: 1, parts: { icon: { spot: "mc", scale: 1.25 }, name: { hidden: true }, state: { hidden: true } } });
    draft.undo();
    expect(stored(host)).toEqual({ v: 1, parts: { icon: { spot: "tr", scale: 0.8 }, name: { spot: "bl" } } });
    click(head(host), "data-value=standard");
    expect(Object.hasOwn(host.tile, "arrange")).toBe(false);
  });

  it("leaves a look when a part moves, with no look lit", () => {
    const { host } = tileHost(KITCHEN);
    click(head(host), "data-value=corners");
    openTools(host);
    expect(stored(host)).toEqual({ v: 1, parts: { icon: { spot: "tr", scale: 0.8 }, name: { spot: "bl" } } });
    click(card(host), "aria-label=Top left");
    expect(stored(host)).toEqual({ v: 1, parts: { icon: { spot: "tl", scale: 0.8 }, name: { spot: "bl" } } });
    const markup = text(card(host));
    expect(markup).not.toMatch(ANY_LOOK_ON);
    expect(markup).not.toContain("Use on whole page");
    // A layout of its own keeps the tools in view with no button.
    expect(markup).toContain("aria-label=Part");
    expect(markup).not.toContain("ts-arr-open");
  });

  it("draws each look's card with the tile the look writes", () => {
    const { host } = tileHost(KITCHEN);
    const seen: Record<string, unknown> = {};
    text(renderArrangeSection(host, undefined, (key, make) => {
      seen[key] = make(host.tile).arrange;
      return nothing;
    }));
    expect(Object.keys(seen)).toEqual(["standard", "icon", "big", "corners", "text"]);
    expect(seen.standard).toBeUndefined();
    expect(seen.big).toEqual({ v: 1, parts: { icon: { hidden: true }, state: { spot: "mc", scale: 1.5 } } });
  });

  it("turns a look off with the reason on a tile without the part it shows", () => {
    const { host } = tileHost({ entityId: "script.movie", colSpan: 6, rowSpan: 4, customLabel: "Movie" });
    const markup = text(card(host));
    expect(markup).toMatch(/data-value=big title=Off because it has no value \?disabled=true/);
    expect(markup).toContain("Big value is off because it has no value.");
  });

  it("marks the section changed while an arrangement is stored, and its Reset goes back to Default", () => {
    const { host, draft } = tileHost({ ...KITCHEN, arrange: { v: 1, parts: { name: { spot: "bl" } } } });
    expect(watchTileInspectorPartChanged(host, "arrange")).toBe(true);
    draft.apply(watchTileInspectorPartReset(host, "arrange")!(draft.document));
    expect(Object.hasOwn(host.tile, "arrange")).toBe(false);
    expect(watchTileInspectorPartChanged(host, "arrange")).toBe(false);
  });

  it("writes a spot, a size and hidden for the part picked, each one undo step", () => {
    const { host, draft } = tileHost(KITCHEN);
    openTools(host);
    click(card(host), "aria-label=Top right");
    expect(stored(host)).toEqual({ v: 1, parts: { icon: { spot: "tr" } } });
    slide(card(host), "Size", 137);
    expect(stored(host)).toEqual({ v: 1, parts: { icon: { spot: "tr", scale: 1.37 } } });
    click(card(host), "aria-label=Hide the state");
    expect(stored(host)).toEqual({ v: 1, parts: { icon: { spot: "tr", scale: 1.37 }, state: { hidden: true } } });
    expect(text(head(host))).toContain("ts-arr-moved");
    draft.undo();
    expect(stored(host)).toEqual({ v: 1, parts: { icon: { spot: "tr", scale: 1.37 } } });
  });

  it("takes a slide of Size as one undo step", () => {
    const { host, draft } = tileHost({ ...KITCHEN, arrange: { v: 1, parts: { icon: { spot: "tr" } } } });
    slide(card(host), "Size", 110);
    slide(card(host), "Size", 120);
    slide(card(host), "Size", 133);
    expect(stored(host)).toEqual({ v: 1, parts: { icon: { spot: "tr", scale: 1.33 } } });
    draft.undo();
    expect(stored(host)).toEqual({ v: 1, parts: { icon: { spot: "tr" } } });
  });

  it("lists the bar for a kind that has one, and the button only for a kind that draws one", () => {
    const light = tileHost({ ...KITCHEN, arrange: { v: 1, parts: { icon: { spot: "tr" } } } });
    expect(text(card(light.host))).toContain("Hide the bar");
    expect(text(card(light.host))).not.toContain("Hide the button");
    const plug = tileHost({ ...KITCHEN, entityId: "switch.plug", arrange: { v: 1, parts: { icon: { spot: "tr" } } } });
    expect(text(card(plug.host))).not.toContain("Hide the bar");
  });

  it("puts a dragged part exactly at a spot, keeping its size and eye, and Reset puts it back", () => {
    const { host } = tileHost({ ...KITCHEN, arrange: { v: 1, parts: { icon: { dx: 0.038, dy: 0.29, scale: 1.2 }, name: { spot: "bl" } } } });
    click(card(host), "aria-label=Top right");
    expect(stored(host)).toEqual({ v: 1, parts: { icon: { spot: "tr", scale: 1.2 }, name: { spot: "bl" } } });
    host.endCoalesce();
    click(card(host), ">Reset icon<");
    expect(stored(host)).toEqual({ v: 1, parts: { name: { spot: "bl" } } });
    // Nothing left to reset on this part.
    expect(text(card(host))).toMatch(/\?disabled=true[^<]*>Reset icon</);
  });

  it("keeps the exact place under More, also after a drag leaves an offset, so the rows never jump", () => {
    const { host } = tileHost({ ...KITCHEN, arrange: { v: 1, parts: { name: { spot: "bl" } } } });
    expect(text(card(host))).toContain("Exact place");
    const nudged = tileHost({ ...KITCHEN, arrange: { v: 1, parts: { icon: { dx: 0.1 } } } });
    const markup = text(card(nudged.host));
    expect(markup).toContain("Exact place");
    expect(markup).toContain("?data-shown=false");
  });

  it("drops a moved spot's offset when the same spot is clicked again", () => {
    const { host } = tileHost({ ...KITCHEN, arrange: { v: 1, parts: { icon: { spot: "tr", dy: 0.358 } } } });
    click(card(host), "aria-label=Top right");
    expect(stored(host)).toEqual({ v: 1, parts: { icon: { spot: "tr" } } });
  });

  it("goes back to Standard by removing the key, which undo brings back", () => {
    const { host, draft } = tileHost({ ...KITCHEN, arrange: { v: 1, parts: { name: { spot: "bl" } } } });
    expect(text(card(host))).toContain("aria-label=Part");
    click(head(host), "data-value=standard");
    expect(Object.hasOwn(host.tile, "arrange")).toBe(false);
    expect(text(card(host))).toMatch(lookOn("standard"));
    draft.undo();
    expect(stored(host)).toEqual({ v: 1, parts: { name: { spot: "bl" } } });
  });

  it("Standard takes the layout off and puts the tools behind Move the parts, which brings them back", () => {
    const { host } = tileHost({ ...KITCHEN, arrange: { v: 1, parts: { icon: { spot: "tl" }, state: { hidden: true } } } });
    click(head(host), "data-value=standard");
    expect(Object.hasOwn(host.tile, "arrange")).toBe(false);
    const markup = text(card(host));
    expect(markup).toMatch(lookOn("standard"));
    expect(markup).not.toContain("aria-label=Part");
    openTools(host);
    expect(text(card(host))).toContain("aria-label=Part");
  });

  it("draws a short tile as only a centred icon when its layout hides its text, and ignores any other layout", () => {
    const short = { ...KITCHEN, id: TILE_ID, colSpan: 6, rowSpan: 3 };
    const input = watchInput(lit("light.kitchen"));
    const layoutOf = (t: WatchPageTile) => watchTileOneLookModel(t, cellOf(6, 3), input, UNIT)!;
    expect(layoutOf(short).layout.mode).toBe("strip");
    const icon = { v: 1, parts: { icon: { spot: "mc", scale: 1.25 }, name: { hidden: true }, state: { hidden: true } } };
    const only = layoutOf({ ...short, arrange: icon });
    expect(only.layout.mode).toBe("centred");
    expect(only.layout.name.lines).toEqual([]);
    expect(only.layout.state).toBeUndefined();
    const placed = only.arrange!.icon!;
    expect(placed.rect.x + placed.rect.width / 2).toBeCloseTo(only.layout.size.width / 2, 3);
    expect(placed.rect.y + placed.rect.height / 2).toBeCloseTo(only.layout.size.height / 2, 3);
    // Hiding only one, or the icon too, stays a strip that ignores the key.
    expect(layoutOf({ ...short, arrange: { v: 1, parts: { name: { hidden: true } } } }).layout.mode).toBe("strip");
    expect(layoutOf({ ...short, arrange: { v: 1, parts: { icon: { hidden: true }, name: { hidden: true }, state: { hidden: true } } } }).layout.mode).toBe("strip");
    // A tall tile keeps its layout's rects: the key only hides the parts.
    const tall = watchTileOneLookModel(light({ arrange: icon }), cellOf(6, 4), input, UNIT)!;
    expect(tall.layout.name.lines.length).toBeGreaterThan(0);
    expect(tall.arrange!.name!.hidden).toBe(true);
  });

  it("gives a short light Standard and Icon only through its layout, with no other key touched", () => {
    const { host, draft } = tileHost({ ...KITCHEN, colSpan: 12, rowSpan: 3 });
    const markup = text(card(host));
    expect(markup).toContain("data-value=standard");
    expect(markup).toContain("data-value=icon");
    expect(markup).not.toContain("data-value=big");
    expect(markup).not.toContain("data-value=custom");
    // Its parts cannot move: no tile and no tools.
    expect(text(renderArrangeSection(host, () => svg`<rect class="big-tile"></rect>`))).not.toContain("big-tile");
    expect(markup).not.toContain("aria-label=Part");
    expect(markup).not.toContain(ARRANGE_TOOLS_OPEN);
    expect(markup).toContain("On the watch, a tile under 4 rows keeps its parts in a row.");
    const before = draft.document;
    click(head(host), "data-value=icon");
    expect(draft.document).not.toBe(before);
    expect(stored(host)).toEqual({ v: 1, parts: { icon: { spot: "mc", scale: 1.25 }, name: { hidden: true }, state: { hidden: true } } });
    expect(Object.hasOwn(host.tile, "showLabel")).toBe(false);
    // Short by size still: Icon only reads as on, and no more looks open up.
    const after = text(card(host));
    expect(after).toMatch(lookOn("icon"));
    expect(after).not.toContain("data-value=custom");
    click(head(host), "data-value=standard");
    expect(Object.hasOwn(host.tile, "arrange")).toBe(false);
    expect(text(card(host))).toMatch(lookOn("standard"));
    draft.undo();
    expect(stored(host)).toEqual({ v: 1, parts: { icon: { spot: "mc", scale: 1.25 }, name: { hidden: true }, state: { hidden: true } } });
  });

  it("says a short tile keeps a layout it does not draw, and Standard clears it", () => {
    const { host } = tileHost({ ...KITCHEN, colSpan: 12, rowSpan: 3, arrange: { v: 1, parts: { icon: { spot: "tl" } } } });
    const markup = text(card(host));
    expect(markup).toMatch(lookOn("standard"));
    expect(markup).toContain("The layout stored on it is kept but not drawn.");
  });

  it("gives a tile whose picture fills it only the reason, and a way to clear a stored layout", () => {
    const camera = { entityId: "camera.porch", colSpan: 6, rowSpan: 4, customLabel: "Porch", cameraDisplayMode: "preview" };
    const plain = text(card(tileHost(camera).host));
    expect(plain).toContain("The camera's picture fills this tile");
    expect(plain).not.toContain("data-value=");
    expect(plain).not.toContain("Clear the stored layout");
    const { host } = tileHost({ ...camera, arrange: { v: 1, parts: { icon: { spot: "tl" } } } });
    expect(text(card(host))).toContain("The layout stored on it is kept but not drawn.");
    click(card(host), ">Clear the stored layout<");
    expect(Object.hasOwn(host.tile, "arrange")).toBe(false);
  });

  it("notes only the devices older than the 3.2.0 release", () => {
    const old = text(card(tileHost(KITCHEN, { pickers: [{ name: "Chen Watch", version: "3.1.4" }, { name: "Jesse iPhone", version: "3.2.0" }] }).host));
    expect(old).toContain("Needs HouseLit 3.2 on Chen Watch.");
    expect(old).not.toContain("Jesse iPhone");
  });

  it("shares the part picked with the live tile through the editor's view state", () => {
    const { host } = tileHost(KITCHEN);
    openTools(host);
    // Icon until another is picked.
    expect(arrangePickedPart(host.uiState, TILE_ID)).toBe("icon");
    const partOn = (word: string) => new RegExp(`ts-arr-part on [^"]*">\\s*<button[\\s\\S]{0,200}?>${word}<`);
    click(head(host), ">Name<");
    expect(arrangePickedPart(host.uiState, TILE_ID.toLowerCase())).toBe("name");
    // A part pressed on the live tile is the rows'.
    setArrangePickedPart(host.uiState, TILE_ID, "state");
    expect(text(head(host))).toMatch(partOn("State"));
    click(head(host), ">Icon<");
    expect(arrangePickedPart(host.uiState, TILE_ID)).toBe("icon");
  });
});

describe("a layout on a small iPhone tile", () => {
  const TINY = { ...KITCHEN, colSpan: 2, rowSpan: 2 };
  const CORNERS = { v: 1, parts: { icon: { spot: "tr", scale: 0.8 }, name: { spot: "bl" } } };

  it("offers every look at any size, and only on the iPhone", () => {
    const phone = text(card(tileHost(TINY, { device: "iphone" }).host));
    for (const look of ["standard", "icon", "big", "corners", "text"]) expect(phone).toContain(`data-value=${look}`);
    expect(phone).not.toContain("off because");
    const watch = text(card(tileHost({ ...KITCHEN, colSpan: 12, rowSpan: 3 }).host));
    expect(watch).not.toContain("data-value=corners");
  });

  it("starts the tools from a layout that draws its parts, written only when one changes", () => {
    // At the Large Tile gap, the tile that is too small to draw its name.
    const { host, draft } = tileHost({ ...TINY }, { device: "iphone", pageKeys: { tileGap: "large" } });
    openTools(host);
    // What it draws now, and what it does not draw stays hidden, with nothing
    // written: the look lit is still Standard.
    const before = text(card(host));
    expect(before).toContain("Show the name");
    expect(before).toContain("Show the state");
    expect(before).toMatch(lookOn("standard"));
    expect(Object.hasOwn(host.tile, "arrange")).toBe(false);
    click(card(host), "aria-label=Top left");
    expect(stored(host)).toEqual({ v: 1, parts: { icon: { spot: "tl" }, name: { hidden: true }, state: { hidden: true }, bar: { hidden: true } } });
    draft.undo();
    expect(Object.hasOwn(host.tile, "arrange")).toBe(false);
    // A tile that already draws its parts starts from nothing.
    const roomy = tileHost(KITCHEN, { device: "iphone" });
    openTools(roomy.host);
    click(card(roomy.host), "aria-label=Top left");
    expect(stored(roomy.host)).toEqual({ v: 1, parts: { icon: { spot: "tl" } } });
  });

  it("says when the watch draws Standard instead", () => {
    const { host } = tileHost({ ...TINY, arrange: CORNERS }, { device: "iphone" });
    expect(text(card(host))).toContain("On the watch, this tile uses Standard");
    const big = tileHost({ ...KITCHEN, arrange: CORNERS }, { device: "iphone" });
    expect(text(card(big.host))).not.toContain("On the watch, this tile uses Standard");
  });

  it("names what a resize took, and stays quiet when it took nothing", () => {
    const model = (t: Record<string, unknown>, device: "watch" | "iphone" = "iphone") => {
      const { host } = tileHost(t, { device, pageKeys: { tileGap: "large" } });
      return arrangeFrame({ page: host.page, pages: [host.page], device, states: host.hass.states as never, icons: host.icons }, host.tile)?.model;
    };
    expect(arrangeResizeNote(model({ ...KITCHEN, colSpan: 4, rowSpan: 4 }), model({ ...KITCHEN, colSpan: 3, rowSpan: 4 }), undefined)).toBeUndefined();
    expect(arrangeResizeNote(model({ ...KITCHEN, colSpan: 4, rowSpan: 4 }), model(TINY), undefined))
      .toBe("This tile is now too small to show its name and state. Make it bigger to bring them back.");
    const movie = { entityId: "script.movie", customLabel: "Movie" };
    expect(arrangeResizeNote(model({ ...movie, colSpan: 4, rowSpan: 4 }), model({ ...movie, colSpan: 1, rowSpan: 1 }), undefined))
      .toBe("This tile is now too small to show its name. Make it bigger to bring it back.");
    const arrange = normalizeTileArrange(CORNERS);
    expect(arrangeResizeNote(model({ ...KITCHEN, arrange: CORNERS }, "watch"), model({ ...KITCHEN, colSpan: 12, rowSpan: 3, arrange: CORNERS }, "watch"), arrange))
      .toContain("too small for its layout on the watch");
  });
});

describe("a look on the whole page", () => {
  const OTHER = "C3A0E000-0000-4000-8000-000000000002";
  const CAMERA = "C3A0E000-0000-4000-8000-000000000003";
  const SCENE = "C3A0E000-0000-4000-8000-000000000004";
  const OWN = "C3A0E000-0000-4000-8000-000000000005";
  const SHORT = "C3A0E000-0000-4000-8000-000000000006";
  const SPACER = "C3A0E000-0000-4000-8000-000000000007";
  const SHORT_LIGHT = "C3A0E000-0000-4000-8000-000000000008";
  const others = [
    { id: OTHER, entityId: "light.kitchen", colSpan: 6, rowSpan: 4, gridCol: 6, gridRow: 0, customLabel: "Hall" },
    { id: CAMERA, entityId: "camera.porch", colSpan: 6, rowSpan: 4, gridCol: 0, gridRow: 4, customLabel: "Porch", cameraDisplayMode: "preview" },
    { id: SCENE, entityId: "script.movie", colSpan: 6, rowSpan: 4, gridCol: 6, gridRow: 4, customLabel: "Movie" },
    { id: OWN, entityId: "light.kitchen", colSpan: 6, rowSpan: 4, gridCol: 0, gridRow: 8, customLabel: "Own", arrange: { v: 1, parts: { icon: { spot: "tl" } } } },
    { id: SHORT, entityId: "script.movie", colSpan: 12, rowSpan: 3, gridCol: 0, gridRow: 12, customLabel: "Short" },
    { id: SPACER, entityId: "spacer.x", colSpan: 12, rowSpan: 2, gridCol: 0, gridRow: 15 },
    { id: SHORT_LIGHT, entityId: "light.kitchen", colSpan: 12, rowSpan: 3, gridCol: 0, gridRow: 17, customLabel: "Strip" },
  ];
  function pageHost() {
    const { host, draft } = tileHost(KITCHEN);
    const start = draft.document;
    const page = (start.pages as WatchPage[])[0]!;
    draft.apply({ ...start, pages: [{ ...page, items: [...(page.items as WatchPageTile[]), ...others] }] });
    return { host, draft };
  }
  const tileAt = (host: TileSettingsHost, id: string) => watchPageTiles(host.page).find((t) => t.id === id)!;

  it("asks first, naming what changes, what stays and why, and writes nothing until asked", () => {
    const { host, draft } = pageHost();
    click(head(host), "data-value=big");
    const doc = draft.document;
    click(card(host), ">Use on whole page<");
    expect(draft.document).toBe(doc);
    const ask = text(card(host)).replace(/\s+/g, " ");
    // Hall and Own: the camera, the scene and both short tiles stay; the spacer has no parts.
    expect(ask).toContain("Use Big value on 2 tiles?");
    expect(ask).toContain("1 tile has a layout of its own, and this replaces it.");
    expect(ask).toContain("4 tiles stay as they are");
    expect(ask).toContain("Porch (the camera fills the tile)");
    expect(ask).toContain("Movie (it has no value)");
    expect(ask).toContain("Short (it is too short)");
    expect(ask).toContain("and 1 more");
    expect(ask).not.toContain("spacer");
    click(card(host), ">Cancel<");
    expect(draft.document).toBe(doc);
    expect(text(card(host))).toContain("Use on whole page");
  });

  it("changes every tile in one undo step, and says so with an Undo", () => {
    const { host, draft } = pageHost();
    const undone: string[] = [];
    Object.defineProperty(host, "undoEdit", { value: () => { undone.push("undo"); draft.undo(); }, configurable: true });
    click(head(host), "data-value=corners");
    const before = draft.document;
    click(card(host), ">Use on whole page<");
    click(card(host), ">Use on ");
    const corners = { v: 1, parts: { icon: { spot: "tr", scale: 0.8 }, name: { spot: "bl" } } };
    for (const id of [OTHER, SCENE, OWN]) expect(tileAt(host, id).arrange, id).toEqual(corners);
    expect(Object.hasOwn(tileAt(host, CAMERA), "arrange")).toBe(false);
    expect(Object.hasOwn(tileAt(host, SHORT), "arrange")).toBe(false);
    expect(Object.hasOwn(tileAt(host, SHORT_LIGHT), "arrange")).toBe(false);
    expect(text(card(host))).toContain("Corners is on 3 tiles.");
    click(card(host), ">Undo<");
    expect(undone).toEqual(["undo"]);
    expect(draft.document).toEqual(before);
    expect(text(card(host))).not.toContain("is on 3 tiles");
  });

  it("puts Icon only on short tiles too, a short light with them, and Standard takes every layout off", () => {
    const { host } = pageHost();
    click(head(host), "data-value=icon");
    click(card(host), ">Use on whole page<");
    expect(text(card(host))).toContain("Use Icon only on 5 tiles?");
    click(card(host), ">Use on ");
    const iconOnly = { v: 1, parts: { icon: { spot: "mc", scale: 1.25 }, name: { hidden: true }, state: { hidden: true } } };
    expect(tileAt(host, SHORT).arrange).toEqual(iconOnly);
    expect(tileAt(host, SHORT_LIGHT).arrange).toEqual(iconOnly);
    click(head(host), "data-value=standard");
    click(card(host), ">Use on whole page<");
    click(card(host), ">Use on ");
    for (const id of [OTHER, SCENE, OWN, SHORT, SHORT_LIGHT]) expect(Object.hasOwn(tileAt(host, id), "arrange"), id).toBe(false);
  });

  it("closes the question when another edit changes the page", () => {
    const { host, draft } = pageHost();
    click(head(host), "data-value=corners");
    click(card(host), ">Use on whole page<");
    expect(text(card(host))).toContain("Use Corners on");
    draft.apply(setWatchTileArrange(draft.document, PAGE_ID, OTHER, { v: 1, parts: { icon: { spot: "tl" } } }));
    expect(text(card(host))).not.toContain("Use Corners on");
  });
});

// ── the stage's part drag ────────────────────────────────────────────────

describe("the parts on the stage", () => {
  it("draws the bar of a light that can dim while it is really off, with Live preview off", () => {
    const t = light();
    const onPage: WatchPage = { id: "P", name: "P", items: [t] };
    const entity = (attributes: Record<string, unknown>): Record<string, HassEntityState> => ({
      "light.kitchen": { entity_id: "light.kitchen", state: "off", attributes, last_changed: "", last_updated: "" },
    });
    const barOf = (attributes: Record<string, unknown>, stateMode: "live" | "all-on") =>
      arrangePartDrawn(arrangeFrame({ page: onPage, pages: [onPage], device: "watch", states: entity(attributes), stateMode }, t)!.model!, "bar");
    expect(barOf({ supported_color_modes: ["color_temp", "xy"] }, "all-on")).toBe(true);
    expect(barOf({ supported_color_modes: ["onoff"] }, "all-on")).toBe(false);
    // Live preview on: an off light draws no bar.
    expect(barOf({ supported_color_modes: ["color_temp", "xy"] }, "live")).toBe(false);
  });

  it("finds the parts a Free tile draws, leaving out hidden parts, and none on a tile Free cannot place", () => {
    const input = watchInput(lit("light.kitchen"));
    const stage = arrangeStageParts(light(), cellOf(6, 4), input, UNIT)!;
    expect(Object.keys(stage.parts).sort()).toEqual(["bar", "icon", "name", "state"]);
    expect(stage.size.width).toBeGreaterThan(0);
    expect(stage.radius).toBeGreaterThan(0);
    // The bar moves as the others do, and its eye hides it.
    const barMoved = arrangeStageParts(light({ arrange: { v: 1, parts: { bar: { spot: "bc" } } } }), cellOf(6, 4), input, UNIT)!;
    expect(barMoved.parts.bar!.y).toBeGreaterThan(stage.parts.bar!.y + 10);
    const barHidden = arrangeStageParts(light({ arrange: { v: 1, parts: { bar: { hidden: true } } } }), cellOf(6, 4), input, UNIT)!;
    expect(barHidden.parts.bar).toBeUndefined();
    const icon = stage.parts.icon!;
    expect(stage.inset).toBeGreaterThanOrEqual(0);
    // Where the arrangement puts it.
    const moved = arrangeStageParts(light({ arrange: { v: 1, parts: { icon: { dx: 0.1 } } } }), cellOf(6, 4), input, UNIT)!;
    expect(moved.parts.icon!.x).toBeCloseTo(icon.x + 0.1 * stage.size.width, 5);
    const hidden = arrangeStageParts(light({ arrange: { v: 1, parts: { state: { hidden: true } } } }), cellOf(6, 4), input, UNIT)!;
    expect(Object.keys(hidden.parts).sort()).toEqual(["bar", "icon", "name"]);
    // A strip, and a kind with no parts of its own.
    expect(arrangeStageParts(light({ rowSpan: 3 }), cellOf(6, 3), input, UNIT)).toBeUndefined();
    expect(arrangeStageParts({ id: "S", entityId: "spacer.x", colSpan: 6, rowSpan: 4 }, cellOf(6, 4), input, UNIT)).toBeUndefined();
  });

});
