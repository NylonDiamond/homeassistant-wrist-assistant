// The Designer tile in the panel: its box from its spans, its budget, the
// design a save writes (the compiled template and the entities it reads),
// the add, the save through the page, its address, and its settings card.
//
// App repo docs/designer_tile_plan_2026-12.md.

import { describe, expect, it } from "vitest";
import { resizeDesignerTile } from "../src/watch-pages/designer-settings.js";
import { WATCH_EDITOR_MAX_ROWS, watchScreenTileRect } from "../src/watch-pages/edit.js";
import { watchPageTiles } from "../src/watch-pages/model.js";
import pageKeys from "../src/watch-pages/page-keys.json";
import tileApp from "../src/watch-pages/tile-app.json";
import { compile } from "../src/compiler.js";
import { type Element, describeTapAction, literal, newElement, parseConfig, tapActionInfo, tapActionLabel, tapActionNote, tapPointSize } from "../src/model.js";
import { layerTapTypes } from "../src/editors.js";
import { COMPLICATION_ONLY_PRESETS } from "../src/presets.js";
import { designerPath, designerRouteOf, editorKeysLive, screenIdOf, tabOfRoute } from "../src/shell.js";
import { watchTemplateRequests } from "../src/watch-pages/app-model.js";
import {
  DESIGNER_HIDDEN_TAP_TYPES,
  DESIGNER_KEY,
  DESIGNER_MAX_BYTES,
  DESIGNER_MAX_LAYERS,
  DESIGNER_MAX_TEMPLATE_CHARS,
  DESIGNER_SIZE_PRESETS,
  clampDesignerSize,
  designerBoxOf,
  designerBudgetOf,
  designerBudgetProblems,
  designerAudit,
  designerConfigOf,
  designerDesignOf,
  designerTemplateKey,
  designerTileBox,
  designerTileProblems,
  designerTapAction,
  designerTapProblems,
  findDesignerTile,
  holdToDesigner,
  newDesignerDocument,
  withDesignerDesign,
} from "../src/watch-pages/designer-tile.js";
import { DESIGNER_SAVED_OTHER_EDITS, designerSaveDocument, saveDesignerTile } from "../src/watch-pages/designer-io.js";
import { OWN_ID_KINDS, withNewTileIds } from "../src/watch-pages/edit.js";
import { takeWatchPagesRecord } from "../src/watch-pages/kept.js";
import { libraryDraftKey } from "../src/library/item-mode.js";
import { checkWatchPagesValues } from "../src/watch-pages/merge.js";
import { VIRTUAL_TILE_KINDS, type WatchPage, type WatchPageTile, type WatchPagesDocument, tileDevices, tileDrawsKindLine } from "../src/watch-pages/model.js";
import { watchSpecialTask } from "../src/watch-pages/special-model.js";
import { watchTileSettingsSections } from "../src/watch-pages/tile-settings-options.js";
import { addNewWatchTile, newWatchTile, watchAddEntityId } from "../src/watch-pages/tile-new.js";
import { renderAddTile } from "../src/watch-pages/add-tile.js";
import { designerSummary, renderDesignerTask } from "../src/watch-pages/designer-settings.js";
import { WatchPagesDraft } from "../src/watch-pages/draft.js";
import { type AddTileHost, NO_ICONS, type TileSettingsHost } from "../src/watch-pages/editor-host.js";
import { SymbolBrowser } from "../src/symbols.js";

const PAGE = "D0000000-0000-4000-8000-0000000000F1";

/** A page holding `items`. */
function pagesDoc(items: WatchPageTile[]): WatchPagesDocument {
  return { schemaVersion: 1, pages: [{ id: PAGE, name: "Home", items }] };
}

function tilesOf(document: WatchPagesDocument): WatchPageTile[] {
  return ((document.pages as WatchPage[])[0]!.items as WatchPageTile[]) ?? [];
}

let n = 0;
const ids = { newId: () => `D0000000-0000-4000-8000-${String(++n).padStart(12, "0")}` };

describe("designerTileBox", () => {
  // The contract's table, which `DesignerTile.box(colSpan:rowSpan:)` in the
  // app's Shared folder runs too: width = c x 15.25 + (c - 1) x 2 - 1.
  const table: [number, number, number, number][] = [
    [1, 1, 14.25, 14.25],
    [6, 4, 100.5, 66],
    [12, 4, 204, 66],
    [6, 6, 100.5, 100.5],
    [12, 6, 204, 100.5],
    [12, 8, 204, 135],
    [12, 12, 204, 204],
  ];
  for (const [c, r, w, h] of table) {
    it(`${c} x ${r} is ${w} x ${h} points`, () => {
      expect(designerTileBox(c, r)).toEqual({ width: w, height: h });
    });
  }

  it("reads a tile's spans, and a missing span as 1", () => {
    expect(designerBoxOf({ colSpan: 6, rowSpan: 4 })).toEqual({ width: 100.5, height: 66 });
    expect(designerBoxOf({})).toEqual({ width: 14.25, height: 14.25 });
  });

  it("offers the contract's sizes, and cleans up a typed one", () => {
    expect(DESIGNER_SIZE_PRESETS.map((s) => `${s.colSpan}x${s.rowSpan}`)).toEqual(["6x4", "12x4", "6x6", "12x6", "12x8", "12x12"]);
    expect(clampDesignerSize({ colSpan: 20, rowSpan: 0 })).toEqual({ colSpan: 12, rowSpan: 1 });
    expect(clampDesignerSize({ colSpan: 5.6, rowSpan: Number.NaN })).toEqual({ colSpan: 6, rowSpan: 1 });
  });
});

describe("the kind", () => {
  it("is a virtual kind named Designer that both devices draw, with no kind line", () => {
    expect(VIRTUAL_TILE_KINDS.designer).toBe("Designer");
    expect(tileDevices("designer")).toEqual(["watch", "iphone"]);
    expect(tileDrawsKindLine("designer")).toBe(false);
  });

  it("has its key and its kind in page-keys.json", () => {
    const keys = (pageKeys as unknown as { types: { tile: { keys: Record<string, { type: string }> } } }).types.tile.keys;
    expect(keys.design?.type).toBe("json");
    const notes = pageKeys as unknown as { notes: { virtualKinds: Record<string, string>; keys: Record<string, string> } };
    expect(notes.notes.virtualKinds.designer).toContain("designer.<UUID>");
    expect(notes.notes.keys.design).toContain("16384");
  });

  it("is an own id kind: a copy gets a new entity id", () => {
    expect(OWN_ID_KINDS.has("designer")).toBe(true);
    const tile = { id: "A", entityId: "designer.OLD", colSpan: 6, rowSpan: 4 };
    const copy = withNewTileIds(tile);
    expect(copy.entityId).not.toBe("designer.OLD");
    expect(String(copy.entityId).startsWith("designer.")).toBe(true);
  });

  it("gets its own card and Show tile only, under its one name", () => {
    const tile = { id: "A", entityId: "designer.X" };
    expect(watchSpecialTask(tile)).toEqual({ task: "designer", title: "Designer", kind: "designer" });
    expect(watchTileSettingsSections(tile)).toEqual(["special", "visibility"]);
  });

  it("offers no tap or hold of its own in tile-app.json's add", () => {
    expect((tileApp as unknown as { designer: { add: { entityIdPrefix: string } } }).designer.add.entityIdPrefix).toBe("designer.");
  });
});

describe("the add", () => {
  it("makes designer.<UUID> at the picked size with a new empty design", () => {
    const tile = newWatchTile({ kind: "designer", size: { colSpan: 12, rowSpan: 6 } }, undefined, ids);
    expect(String(tile.entityId)).toMatch(/^designer\.D0000000-/);
    expect(tile.colSpan).toBe(12);
    expect(tile.rowSpan).toBe(6);
    expect(tile.customLabel).toBe("Designer");
    const design = tile[DESIGNER_KEY] as Record<string, unknown>;
    expect(design.supportedFamilies).toEqual(["rectangular"]);
    expect(design.slotIndex).toBe(0);
    expect(design.version).toBe(1);
    expect(design.elements).toEqual([]);
    expect(design.entities).toEqual([]);
    expect(Object.hasOwn(design, "template")).toBe(false);
    expect(Array.isArray(design.perFamily) && design.perFamily[0] === "rectangular").toBe(true);
    expect(designerConfigOf(tile)?.supportedFamilies).toEqual(["rectangular"]);
  });

  it("adds any number to one page", () => {
    let doc = pagesDoc([]);
    for (let i = 0; i < 2; i++) {
      const result = addNewWatchTile(doc, PAGE, { kind: "designer", size: { colSpan: 6, rowSpan: 4 } }, ids);
      expect(result.refusal).toBeUndefined();
      doc = result.document;
    }
    expect(tilesOf(doc)).toHaveLength(2);
    expect(watchAddEntityId({ kind: "designer", size: { colSpan: 6, rowSpan: 4 } })).toBe("designer.");
  });
});

/** A design with a text that reads an entity, one computed value and a tap. */
function sampleConfig() {
  const cfg = newDesignerDocument();
  const label = newElement("text") as Extract<Element, { kind: "text" }>;
  label.payload.value = { kind: { kind: "entityState", entityId: "sensor.power", displayName: "Power", domain: "sensor" } };
  const voltage = newElement("text") as Extract<Element, { kind: "text" }>;
  voltage.payload.value = { kind: { kind: "entityAttribute", entityId: "sensor.power", displayName: "Power", domain: "sensor", attribute: "voltage" } };
  const tap = newElement("tap") as Extract<Element, { kind: "tap" }>;
  tap.payload.action = { type: "toggleEntity", entityId: "switch.fan", displayName: "Fan", domain: "switch" };
  cfg.elements.push(label, voltage, tap);
  return cfg;
}

describe("the design a save writes", () => {
  it("carries the compiled template and the entities its entityState values read", () => {
    const cfg = sampleConfig();
    const design = designerDesignOf(cfg);
    expect(design.template).toBe(compile(cfg).document);
    expect(String(design.template)).toContain("state_attr('sensor.power', 'voltage')");
    expect(design.entities).toEqual(["sensor.power"]);
    expect(design.version).toBe(1);
    // It reads back as the document it came from.
    const back = parseConfig(design);
    expect(back.elements.map((e) => e.payload.id)).toEqual(cfg.elements.map((e) => e.payload.id));
  });

  it("holds the document to one family and slot 0", () => {
    const cfg = sampleConfig();
    cfg.supportedFamilies = ["rectangular", "circular"];
    cfg.slotIndex = 7;
    cfg.inline = { value: literal("x") } as never;
    const design = designerDesignOf(cfg);
    expect(design.supportedFamilies).toEqual(["rectangular"]);
    expect(design.slotIndex).toBe(0);
    expect(Object.hasOwn(design, "inline")).toBe(false);
  });

  it("goes into the tile, and only that tile", () => {
    const tile = newWatchTile({ kind: "designer", size: { colSpan: 6, rowSpan: 4 } }, undefined, ids);
    const other = { id: "OTHER", entityId: "light.desk" };
    const doc = pagesDoc([tile, other]);
    const design = designerDesignOf(sampleConfig());
    const next = withDesignerDesign(doc, PAGE, String(tile.id).toLowerCase(), design);
    expect(tilesOf(next)[0]![DESIGNER_KEY]).toBe(design);
    expect(tilesOf(next)[1]).toBe(other);
    // Not a designer tile: nothing changes.
    expect(withDesignerDesign(doc, PAGE, "OTHER", design)).toBe(doc);
    expect(findDesignerTile(next, PAGE, String(tile.id))?.tile).toBe(tilesOf(next)[0]);
  });
});

describe("the budget", () => {
  it("counts bytes, layers and template code points", () => {
    const design = designerDesignOf(sampleConfig());
    const b = designerBudgetOf(design);
    expect(b.layers).toBe(3);
    expect(b.bytes).toBe(new TextEncoder().encode(JSON.stringify(design)).length);
    expect(b.templateChars).toBe([...String(design.template)].length);
    expect(designerBudgetProblems(b)).toEqual([]);
  });

  it("refuses each cap with a clear line, never cutting", () => {
    const over = designerBudgetProblems({ bytes: DESIGNER_MAX_BYTES + 1, layers: DESIGNER_MAX_LAYERS + 2, templateChars: DESIGNER_MAX_TEMPLATE_CHARS + 1 });
    expect(over).toHaveLength(3);
    expect(over[0]).toContain("48 KB");
    expect(over[1]).toContain("66 layers");
    expect(over[1]).toContain("Remove 2");
    expect(over[2]).toContain("16384");
  });

  it("stops a page save that carries a design over its caps", () => {
    const tile = newWatchTile({ kind: "designer", size: { colSpan: 6, rowSpan: 4 } }, undefined, ids);
    const cfg = newDesignerDocument();
    for (let i = 0; i < DESIGNER_MAX_LAYERS + 1; i++) cfg.elements.push(newElement("text"));
    const big = { ...tile, [DESIGNER_KEY]: designerDesignOf(cfg) };
    expect(designerTileProblems(big)).toHaveLength(1);
    expect(checkWatchPagesValues(pagesDoc([big])).join(" ")).toContain(`${DESIGNER_MAX_LAYERS + 1} layers`);
    expect(checkWatchPagesValues(pagesDoc([tile]))).toEqual([]);
  });
});

describe("the save through the page", () => {
  /** A Home Assistant that answers each library save with `reply` (a
   * revision, or an error to throw), and every other message with nothing. */
  function fakeHass(reply: () => Record<string, unknown>) {
    const saves: Record<string, unknown>[] = [];
    const hass = {
      states: {},
      connection: {
        sendMessagePromise: async (msg: Record<string, unknown>) => {
          if (msg.type !== "wrist_assistant/library/item/save") return {};
          saves.push(msg);
          return reply();
        },
        subscribeMessage: async () => async () => undefined,
      },
    };
    return { hass, saves };
  }

  const savedTiles = (msg: Record<string, unknown>) => ((msg.document as WatchPagesDocument).pages as WatchPage[])[0]!.items as WatchPageTile[];

  it("sends the saved page with only the design changed, then moves the kept draft onto it", async () => {
    const tile = newWatchTile({ kind: "designer", size: { colSpan: 6, rowSpan: 4 } }, undefined, ids);
    const pageId = "D0000000-0000-4000-8000-0000000000F2";
    const doc: WatchPagesDocument = { schemaVersion: 1, pages: [{ id: pageId, name: "Home", items: [tile] }] };
    const taken = takeWatchPagesRecord(libraryDraftKey({ kind: "pages", id: pageId }), doc, 3);
    // An unsaved rename in the page editor: it must not go with the design.
    const pages = taken.draft.document.pages as WatchPage[];
    taken.draft.apply({ ...taken.draft.document, pages: [{ ...pages[0]!, name: "Renamed" }] });
    const { hass, saves } = fakeHass(() => ({ revision: 4 }));
    const design = designerDesignOf(sampleConfig());
    const outcome = await saveDesignerTile(hass as never, pageId, String(tile.id), design);
    expect(outcome).toEqual({ ok: true });
    expect(saves).toHaveLength(1);
    expect(saves[0]!.base_revision).toBe(3);
    expect(savedTiles(saves[0]!)[0]![DESIGNER_KEY]).toEqual(design);
    expect(((saves[0]!.document as WatchPagesDocument).pages as WatchPage[])[0]!.name).toBe("Home");
    // The page editor's draft holds the design, saved, and its rename still
    // waits to be saved.
    expect(taken.draft.revision).toBe(4);
    expect(tilesOf(taken.draft.base)[0]![DESIGNER_KEY]).toEqual(design);
    expect(tilesOf(taken.draft.document)[0]![DESIGNER_KEY]).toEqual(design);
    expect((taken.draft.document.pages as WatchPage[])[0]!.name).toBe("Renamed");
    expect(taken.draft.dirty).toBe(true);
  });

  it("leaves the kept draft as it was when the save fails", async () => {
    const tile = newWatchTile({ kind: "designer", size: { colSpan: 6, rowSpan: 4 } }, undefined, ids);
    const pageId = "D0000000-0000-4000-8000-0000000000F4";
    const doc: WatchPagesDocument = { schemaVersion: 1, pages: [{ id: pageId, name: "Home", items: [tile] }] };
    const taken = takeWatchPagesRecord(libraryDraftKey({ kind: "pages", id: pageId }), doc, 3);
    const before = taken.draft.document;
    const { hass, saves } = fakeHass(() => {
      throw Object.assign(new Error("Home Assistant is busy."), { code: "unavailable" });
    });
    const outcome = await saveDesignerTile(hass as never, pageId, String(tile.id), designerDesignOf(sampleConfig()));
    expect(outcome.ok).toBe(false);
    expect(saves).toHaveLength(1);
    expect(taken.draft.document).toBe(before);
    expect(taken.draft.dirty).toBe(false);
    expect(taken.draft.canUndo).toBe(false);
    expect(taken.draft.revision).toBe(3);
  });

  it("saves a tile not saved yet with its page, and says when other edits went too", async () => {
    const pageId = "D0000000-0000-4000-8000-0000000000F5";
    const doc: WatchPagesDocument = { schemaVersion: 1, pages: [{ id: pageId, name: "Home", items: [] }] };
    const taken = takeWatchPagesRecord(libraryDraftKey({ kind: "pages", id: pageId }), doc, 2);
    const tile = newWatchTile({ kind: "designer", size: { colSpan: 6, rowSpan: 4 } }, undefined, ids);
    taken.draft.apply({ schemaVersion: 1, pages: [{ id: pageId, name: "Home", items: [tile] }] });
    const { hass, saves } = fakeHass(() => ({ revision: 3 }));
    const design = designerDesignOf(sampleConfig());
    // Only the new tile: no note.
    expect(await saveDesignerTile(hass as never, pageId, String(tile.id), design)).toEqual({ ok: true });
    expect(savedTiles(saves[0]!)[0]![DESIGNER_KEY]).toEqual(design);
    expect(taken.draft.dirty).toBe(false);

    const pageId2 = "D0000000-0000-4000-8000-0000000000F6";
    const taken2 = takeWatchPagesRecord(libraryDraftKey({ kind: "pages", id: pageId2 }), { schemaVersion: 1, pages: [{ id: pageId2, name: "Home", items: [] }] }, 2);
    const tile2 = newWatchTile({ kind: "designer", size: { colSpan: 6, rowSpan: 4 } }, undefined, ids);
    taken2.draft.apply({ schemaVersion: 1, pages: [{ id: pageId2, name: "Renamed", items: [tile2] }] });
    const outcome = await saveDesignerTile(hass as never, pageId2, String(tile2.id), design);
    expect(outcome).toEqual({ ok: true, note: DESIGNER_SAVED_OTHER_EDITS });
    expect(((saves[1]!.document as WatchPagesDocument).pages as WatchPage[])[0]!.name).toBe("Renamed");
  });

  it("picks what to send from the base and the draft", () => {
    const tile = newWatchTile({ kind: "designer", size: { colSpan: 6, rowSpan: 4 } }, undefined, ids);
    const base = pagesDoc([tile]);
    const edited: WatchPagesDocument = { ...base, pages: [{ ...(base.pages as WatchPage[])[0]!, name: "Other" }] };
    const design = designerDesignOf(sampleConfig());
    const scoped = designerSaveDocument(base, edited, PAGE, String(tile.id), design);
    expect(scoped?.whole).toBe(false);
    expect((scoped?.document.pages as WatchPage[])[0]!.name).toBe("Home");
    expect(designerSaveDocument(base, pagesDoc([]), PAGE, String(tile.id), design)).toBeUndefined();
    const fresh = designerSaveDocument(pagesDoc([]), base, PAGE, String(tile.id), design);
    expect(fresh).toMatchObject({ whole: true, others: false });
  });

  it("says so when the tile is gone", async () => {
    const pageId = "D0000000-0000-4000-8000-0000000000F3";
    takeWatchPagesRecord(libraryDraftKey({ kind: "pages", id: pageId }), { schemaVersion: 1, pages: [{ id: pageId, items: [] }] }, 1);
    const outcome = await saveDesignerTile({ states: {}, connection: { sendMessagePromise: async () => ({}) } } as never, pageId, "NOPE", {});
    expect(outcome.ok).toBe(false);
  });
});

describe("the editor's address", () => {
  const route = (path: string) => ({ prefix: "/wrist-assistant", path });

  it("is the page's address with the tile after it", () => {
    expect(designerPath("P 1", "T")).toBe("/library/pages/P%201/designer/T");
    expect(designerRouteOf(route("/library/pages/P%201/designer/T"))).toEqual({ pageId: "P 1", tileId: "T" });
    expect(designerRouteOf(route("/library/pages/P1"))).toBeUndefined();
    expect(designerRouteOf(route("/library/pages/P1/designer"))).toBeUndefined();
    expect(designerRouteOf(route("/library/pages/P1/designer/T/more/again"))).toBeUndefined();
  });

  it("carries the device the page was opened from, for Back", () => {
    expect(designerPath("P1", "T", "watch 1")).toBe("/library/pages/P1/designer/T/watch%201");
    expect(designerPath("P1", "T", "")).toBe("/library/pages/P1/designer/T");
    expect(designerRouteOf(route("/library/pages/P1/designer/T/watch%201"))).toEqual({ pageId: "P1", tileId: "T", from: "watch 1" });
    expect(designerRouteOf(route("/library/pages/P1/designer/T/"))).toEqual({ pageId: "P1", tileId: "T" });
  });

  it("marks the Pages tab, counts as the page editor's screen, and keeps the editor's keys", () => {
    const at = route(designerPath("P1", "T"));
    expect(tabOfRoute(at)).toBe("pages");
    expect(screenIdOf(at)).toBe("pages");
    expect(editorKeysLive(at, true)).toBe(true);
    expect(editorKeysLive(at, false)).toBe(false);
  });
});

describe("taps in a designer tile", () => {
  it("leave out the watch face's own actions", () => {
    const offered = layerTapTypes({ tileDesigner: true }).map(([t]) => t);
    for (const t of ["openApp", "playTour", "timerStartPause", "timerCancel", "none"] as const) {
      expect(DESIGNER_HIDDEN_TAP_TYPES.has(t)).toBe(true);
      expect(offered).not.toContain(t);
    }
    for (const t of ["toggleEntity", "runScene", "runScript", "callService", "runHTTPAction", "openEntity", "openPage", "refresh", "refreshAll", "showPage", "nextPage", "previousPage", "addTodo", "openRoomPage"] as const) {
      expect(offered).toContain(t);
    }
    expect(layerTapTypes({}).map(([t]) => t)).toContain("openApp");
  });

  it("are named for a tile, never a complication", () => {
    const words = [
      ...layerTapTypes({ tileDesigner: true }).map(([, label]) => label),
      ...layerTapTypes({ tileDesigner: true }).map(([t]) => tapActionInfo(t, false, true)),
      describeTapAction({ type: "refreshAll", targets: ["X"] }, true),
      describeTapAction({ type: "refresh", layerIds: ["A"] }, true),
      tapActionNote({ type: "refresh" }, false, true) ?? "",
      tapActionNote({ type: "refreshAll" }, false, true) ?? "",
      tapActionNote({ type: "nextPage" }, false, true) ?? "",
      tapActionNote({ type: "showPage", page: 2 }, true, true) ?? "",
    ];
    for (const w of words) expect(w.toLowerCase()).not.toContain("complication");
    expect(layerTapTypes({ tileDesigner: true }).find(([t]) => t === "refresh")?.[1]).toBe("Refresh this tile");
    expect(tapActionLabel({ type: "refreshAll" }, true)).toBe("Refresh this tile and its charts and lists");
    // A complication keeps its own words.
    expect(tapActionLabel({ type: "refresh" })).toBe("Refresh this complication");
    expect(tapActionInfo("openRoomPage", "android")).toContain("phone");
    expect(tapActionInfo("openRoomPage", "android", true)).not.toContain("phone");
  });

  it("keep no refresh picks, and refuse an action a tile never runs", () => {
    const cfg = sampleConfig();
    const refresh = newElement("tap") as Extract<Element, { kind: "tap" }>;
    refresh.payload.action = { type: "refreshAll", targets: ["ABC"], allPlaced: true, targetLayers: { ABC: ["L"] } };
    const scoped = newElement("tap") as Extract<Element, { kind: "tap" }>;
    scoped.payload.action = { type: "refresh", layerIds: ["L"] };
    cfg.elements.push(refresh, scoped);
    const held = holdToDesigner(structuredClone(cfg));
    const actions = held.elements.filter((e) => e.kind === "tap").map((e) => (e as Extract<Element, { kind: "tap" }>).payload.action);
    expect(actions).toContainEqual({ type: "refreshAll" });
    expect(actions).toContainEqual({ type: "refresh" });
    expect(designerTapAction({ type: "toggleEntity", entityId: "a", displayName: "", domain: "" }).type).toBe("toggleEntity");
    expect(designerTapProblems(held)).toEqual([]);
    const timer = newElement("tap") as Extract<Element, { kind: "tap" }>;
    timer.payload.action = { type: "timerStartPause" };
    held.elements.push(timer);
    const problems = designerTapProblems(held);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain("Start or pause a timer");
  });

  it("leave the Timer preset out of the Add sheet", () => {
    expect(COMPLICATION_ONLY_PRESETS.has("timer")).toBe(true);
    expect(COMPLICATION_ONLY_PRESETS.has("toggle")).toBe(false);
  });

  it("measure the tap size in the tile's box", () => {
    const cfg = newDesignerDocument();
    const tap = newElement("tap") as Extract<Element, { kind: "tap" }>;
    cfg.elements.push(tap);
    cfg.perFamily.rectangular!.placements[tap.payload.id] = { frame: { x: 0, y: 0, width: 0.5, height: 0.15, rotationDegrees: 0 }, isHidden: false };
    const box = designerTileBox(12, 12);
    const size = tapPointSize(cfg, tap.payload.id, "rectangular", box);
    expect(size?.height).toBeCloseTo(0.15 * 204);
    expect(size?.width).toBeCloseTo(0.5 * 204);
  });
});

describe("a stored design the panel may not edit", () => {
  const tileWith = (design: unknown): WatchPageTile => ({ id: "T", entityId: "designer.X", colSpan: 6, rowSpan: 4, [DESIGNER_KEY]: design as never });

  it("reads null as no design, as the integration does", () => {
    expect(designerTileProblems(tileWith(null))).toEqual([]);
    expect(designerTileProblems(tileWith(3))).toEqual(["design must be an object"]);
  });

  it("names keys this panel does not know, beside the design's own", () => {
    const design = designerDesignOf(sampleConfig());
    expect(designerAudit(tileWith(design)).unknown).toEqual([]);
    expect(designerAudit(tileWith({ ...design, futureKey: 1 })).unknown).toEqual(["$.futureKey"]);
    expect(designerAudit(tileWith({ ...design, version: 2 })).version).toBe(2);
    expect(designerAudit(tileWith({ ...design, schemaVersion: 99 })).schema).toBe(99);
  });
});

describe("the page editor's renders", () => {
  it("ask for a designer tile's stored template under its own key", () => {
    const cfg = sampleConfig();
    const tile = { ...newWatchTile({ kind: "designer", size: { colSpan: 6, rowSpan: 4 } }, undefined, ids), [DESIGNER_KEY]: designerDesignOf(cfg) };
    const requests = watchTemplateRequests({ id: PAGE, items: [tile] });
    expect(requests[designerTemplateKey(String(tile.id))]).toBe(compile(cfg).document);
    // A design with no computed value asks for nothing.
    const plain = newWatchTile({ kind: "designer", size: { colSpan: 6, rowSpan: 4 } }, undefined, ids);
    expect(Object.keys(watchTemplateRequests({ id: PAGE, items: [plain] }))).toEqual([]);
  });
});

// ── the Add tile dialog and the settings card ────────────────────────────

interface Tpl {
  strings: readonly string[];
  values: unknown[];
}

const isTpl = (node: unknown): node is Tpl => typeof node === "object" && node !== null && "strings" in node && "values" in node;

function flatten(node: unknown): string {
  if (node === undefined || node === null || typeof node === "symbol") return "";
  if (Array.isArray(node)) return node.map(flatten).join("");
  if (isTpl(node)) return node.strings.map((s, i) => s + (i < node.values.length ? flatten(node.values[i]) : "")).join("");
  if (typeof node === "function" || typeof node === "object") return "";
  return String(node);
}

function templatesOf(node: unknown, out: Tpl[] = []): Tpl[] {
  if (Array.isArray(node)) for (const v of node) templatesOf(v, out);
  else if (isTpl(node)) {
    out.push(node);
    for (const v of node.values) templatesOf(v, out);
  }
  return out;
}

/** The click handler of the smallest template whose text holds `marker`. */
function click(root: unknown, marker: string): () => void {
  const found = templatesOf(root)
    .map((t) => {
      let text = "";
      let fn: unknown;
      t.strings.forEach((s, i) => {
        text += s;
        if (i >= t.values.length) return;
        const v = t.values[i];
        if (typeof v === "function" && s.trimEnd().endsWith("@click=")) fn ??= v;
        text += flatten(v);
      });
      return { text, fn };
    })
    .filter((c) => c.text.includes(marker) && c.fn !== undefined)
    .sort((a, b) => a.text.length - b.text.length);
  if (found.length === 0) throw new Error(`no click near ${marker}`);
  return found[0]!.fn as () => void;
}

function hostOn(items: WatchPageTile[], extra: Record<string, unknown> = {}) {
  const draft = new WatchPagesDraft(pagesDoc(items), 1);
  const pageNow = () => (draft.document.pages as WatchPage[])[0]!;
  const host: Record<string, unknown> = {
    hass: { states: {} },
    icons: NO_ICONS,
    symbols: new SymbolBrowser(() => undefined),
    pageId: PAGE,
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
    close: () => undefined,
    ...extra,
  };
  Object.defineProperty(host, "document", { get: () => draft.document });
  Object.defineProperty(host, "page", { get: pageNow });
  return { host, draft, tiles: () => (pageNow().items as WatchPageTile[]) ?? [] };
}

describe("the Add tile dialog", () => {
  it("asks for a size first, then adds the tile and opens it in the editor", () => {
    const opened: string[] = [];
    let closed = 0;
    const { host, tiles } = hostOn([], { openDesigner: (id: string) => opened.push(id), close: () => { closed += 1; } });
    const add = host as unknown as AddTileHost;
    let body = renderAddTile(add);
    const text = flatten(body);
    expect(text).toContain("Designer");
    expect(text).not.toContain("How big is the tile?");
    click(body, "Designer<")();
    body = renderAddTile(add);
    const sheet = flatten(body);
    expect(sheet).toContain("How big is the tile?");
    for (const p of DESIGNER_SIZE_PRESETS) expect(sheet).toContain(`${p.colSpan} × ${p.rowSpan}`);
    expect(sheet).toContain("100.5 × 66 pt");
    expect(sheet).toContain("Needs HouseLit 3.3 or later");
    // Pick 12 by 6, then add.
    click(body, "12 × 6<")();
    body = renderAddTile(add);
    expect(flatten(body)).toContain("204 × 100.5 pt");
    click(body, "Add and design")();
    expect(tiles()).toHaveLength(1);
    const tile = tiles()[0]!;
    expect(tile.colSpan).toBe(12);
    expect(tile.rowSpan).toBe(6);
    expect(opened).toEqual([tile.id]);
    expect(closed).toBe(1);
  });

  it("asks how the tile starts, and opens the editor with that choice", () => {
    const opened: [string, string | undefined][] = [];
    const { host, tiles } = hostOn([], { openDesigner: (id: string, start?: string) => opened.push([id, start]) });
    const add = host as unknown as AddTileHost;
    let body = renderAddTile(add);
    click(body, "Designer<")();
    body = renderAddTile(add);
    const sheet = flatten(body);
    expect(sheet).toContain("How do you want to start?");
    for (const words of ["Blank", "From a complication", "Import a shared one"]) expect(sheet).toContain(words);
    // From a complication: a wide tile, as a rectangular complication is.
    click(body, "From a complication<")();
    body = renderAddTile(add);
    expect(flatten(body)).toContain("204 × 66 pt");
    click(body, "Add and pick a complication")();
    expect(tiles()[0]!.colSpan).toBe(12);
    expect(tiles()[0]!.rowSpan).toBe(4);
    expect(opened).toEqual([[tiles()[0]!.id, "copy"]]);
  });

  it("keeps a size picked by hand when the start changes", () => {
    const opened: [string, string | undefined][] = [];
    const { host, tiles } = hostOn([], { openDesigner: (id: string, start?: string) => opened.push([id, start]) });
    const add = host as unknown as AddTileHost;
    let body = renderAddTile(add);
    click(body, "Designer<")();
    body = renderAddTile(add);
    click(body, "6 × 6<")();
    body = renderAddTile(add);
    click(body, "Import a shared one<")();
    body = renderAddTile(add);
    click(body, "Add and import")();
    expect(tiles()[0]!.colSpan).toBe(6);
    expect(tiles()[0]!.rowSpan).toBe(6);
    expect(opened).toEqual([[tiles()[0]!.id, "import"]]);
  });

  it("offers no start choice where no editor can open", () => {
    const { host } = hostOn([]);
    const add = host as unknown as AddTileHost;
    let body = renderAddTile(add);
    click(body, "Designer<")();
    body = renderAddTile(add);
    expect(flatten(body)).not.toContain("How do you want to start?");
  });
});

describe("the settings card", () => {
  it("draws the design, Edit design, the sizes and the budget, and resizes the tile", () => {
    const tile = { ...newWatchTile({ kind: "designer", size: { colSpan: 6, rowSpan: 4 } }, undefined, ids), gridCol: 0, gridRow: 0, [DESIGNER_KEY]: designerDesignOf(sampleConfig()) };
    const opened: string[] = [];
    const { host, tiles } = hostOn([tile], { openDesigner: (id: string) => opened.push(id) });
    Object.defineProperty(host, "tileId", { value: tile.id });
    Object.defineProperty(host, "tile", { get: () => tiles()[0]! });
    const settings = host as unknown as TileSettingsHost;
    const card = renderDesignerTask(settings);
    const text = flatten(card);
    expect(text).toContain("Edit design");
    expect(text).toContain("3 of 64");
    expect(text).toContain("of 48 KB");
    expect(text).toContain("of 16384 characters");
    expect(text).toContain("Needs HouseLit 3.3 or later");
    expect(text).toContain("<svg");
    expect(designerSummary(settings)).toBe("6 × 4, 3 layers");
    click(card, "Edit design")();
    expect(opened).toEqual([tile.id]);
    click(card, "12 × 4<")();
    expect(tiles()[0]!.colSpan).toBe(12);
    expect(tiles()[0]!.rowSpan).toBe(4);
    // The design is untouched: its layers stretch with the box.
    expect(tiles()[0]![DESIGNER_KEY]).toBe(tile[DESIGNER_KEY]);
  });
});

describe("a Designer tile has one size on every screen", () => {
  const D = "designer.11111111-2222-3333-4444-555555555555";
  const O = "light.other";
  const page = (iphoneOther: { col: number; row: number; colSpan: number; rowSpan: number }): WatchPagesDocument => ({
    schemaVersion: 1,
    pages: [{
      id: "P",
      name: "Energy",
      items: [
        { id: "d1", entityId: D, gridCol: 0, gridRow: 0, colSpan: 6, rowSpan: 4 },
        { id: "o1", entityId: O, gridCol: 6, gridRow: 0, colSpan: 6, rowSpan: 4 },
      ],
      screens: {
        watch: { d1: { col: 0, row: 0, colSpan: 6, rowSpan: 4 }, o1: { col: 6, row: 0, colSpan: 6, rowSpan: 4 } },
        iphone: { d1: { col: 0, row: 0, colSpan: 12, rowSpan: 6 }, o1: iphoneOther },
      },
    }],
  });
  const placeOn = (d: WatchPagesDocument, screen: "watch" | "iphone") => {
    const p = (d.pages as WatchPage[])[0]!;
    return watchScreenTileRect(p, watchPageTiles(p).find((t) => t.id === "d1")!, screen);
  };

  it("resizes the tile on the iPhone's screen too, where it keeps its place", () => {
    const done = resizeDesignerTile(page({ col: 0, row: 6, colSpan: 6, rowSpan: 4 }), "P", "d1", { col: 0, row: 0, colSpan: 6, rowSpan: 6 });
    expect(done.refusedOn).toBeUndefined();
    expect(placeOn(done.document, "watch")).toEqual({ col: 0, row: 0, colSpan: 6, rowSpan: 6 });
    expect(placeOn(done.document, "iphone")).toEqual({ col: 0, row: 0, colSpan: 6, rowSpan: 6 });
  });

  it("a resize begun on the iPhone resizes the watch too", () => {
    const done = resizeDesignerTile(page({ col: 0, row: 6, colSpan: 6, rowSpan: 4 }), "P", "d1", { col: 0, row: 0, colSpan: 6, rowSpan: 6 }, { screen: "iphone" });
    expect(done.refusedOn).toBeUndefined();
    expect(placeOn(done.document, "iphone")).toEqual({ col: 0, row: 0, colSpan: 6, rowSpan: 6 });
    expect(placeOn(done.document, "watch")?.rowSpan).toBe(6);
  });

  it("changes nothing and names the screen when one has no room", () => {
    // On the iPhone the tile below fills the page to its last row, so a
    // taller Designer tile would push it past the end.
    const d = page({ col: 0, row: 6, colSpan: 12, rowSpan: WATCH_EDITOR_MAX_ROWS - 6 });
    const done = resizeDesignerTile(d, "P", "d1", { col: 0, row: 0, colSpan: 6, rowSpan: 8 });
    expect(done.document).toBe(d);
    expect(done.refusedOn).toBe("iphone");
  });
});

describe("a Designer tile whose screens differ", () => {
  it("shows no size as picked, says so, and one click puts both in step", () => {
    const tile = { ...newWatchTile({ kind: "designer", size: { colSpan: 6, rowSpan: 4 } }, undefined, ids), gridCol: 0, gridRow: 0, [DESIGNER_KEY]: designerDesignOf(sampleConfig()) };
    const { host, tiles } = hostOn([tile], {});
    const h = host as unknown as TileSettingsHost & { apply: (d: WatchPagesDocument) => void };
    const id = tile.id as string;
    const split = (d: WatchPagesDocument): WatchPagesDocument => ({
      ...d,
      pages: (d.pages as WatchPage[]).map((p) => ({ ...p, screens: { watch: { [id]: { col: 0, row: 0, colSpan: 6, rowSpan: 4 } }, iphone: { [id]: { col: 0, row: 0, colSpan: 12, rowSpan: 6 } } } })),
    });
    h.apply(split(h.document));
    Object.defineProperty(host, "tileId", { value: id });
    Object.defineProperty(host, "tile", { get: () => tiles()[0]! });
    const card = renderDesignerTask(h);
    const text = flatten(card);
    expect(text).toContain("6 × 4 on the watch but 12 × 6 on the iPhone");
    expect(text).not.toContain('aria-checked="true"');
    click(card, "6 × 4<")();
    const page = (h.document.pages as WatchPage[])[0]!;
    expect(watchScreenTileRect(page, tiles()[0]!, "iphone")).toEqual({ col: 0, row: 0, colSpan: 6, rowSpan: 4 });
    expect(flatten(renderDesignerTask(h))).not.toContain("on the iPhone. Pick");
  });
});
