// A Designer tile started from a design that already exists: one of the
// home's saved complications, or a shared one (watch-pages/designer-start.ts).

import { beforeEach, describe, expect, it } from "vitest";
import { type CustomComplicationConfig, type Element, encodeConfig, literal, newConfig, newElement, normalizeOwnership } from "../src/model.js";
import { designerCanStartFrom, designerInlineAsRectangular, designerSizeForShape, designerStartChoices, designerStartFrom, designerStartShape } from "../src/watch-pages/designer-start.js";
import { designerSaveDocument, designerTileIsNew, resizeNewDesignerTile } from "../src/watch-pages/designer-io.js";
import { forgetWatchPagesDraft, takeWatchPagesRecord } from "../src/watch-pages/kept.js";
import { libraryDraftKey } from "../src/library/item-mode.js";
import { newWatchTile } from "../src/watch-pages/tile-new.js";
import type { WatchPage, WatchPageTile, WatchPagesDocument } from "../src/watch-pages/model.js";
import { designerBudgetOf, designerBudgetProblems, designerDesignOf, newDesignerDocument } from "../src/watch-pages/designer-tile.js";

/** A saved complication of one shape with a text and a tap. */
function saved(family: "rectangular" | "medium" | "circular", name = "Power"): CustomComplicationConfig {
  const cfg = newConfig(name, 3, family);
  const text = newElement("text") as Extract<Element, { kind: "text" }>;
  text.payload.value = { kind: { kind: "entityState", entityId: "sensor.power", displayName: "Power", domain: "sensor" } };
  const tap = newElement("tap") as Extract<Element, { kind: "tap" }>;
  tap.payload.action = { type: "toggleEntity", entityId: "switch.fan", displayName: "Fan", domain: "switch" };
  cfg.elements.push(text, tap);
  normalizeOwnership(cfg, family);
  cfg.refreshMinutes = 15;
  cfg.tapAction = { type: "openApp" };
  return cfg;
}

function inlineOnly(): CustomComplicationConfig {
  const cfg = newConfig("Line", 0, null);
  cfg.supportedFamilies = ["inline"];
  return cfg;
}

describe("what a Designer tile can start from", () => {
  it("is a design with a shape that has a canvas", () => {
    expect(designerCanStartFrom(saved("rectangular"))).toBe(true);
    expect(designerCanStartFrom(saved("medium"))).toBe(true);
    expect(designerCanStartFrom(inlineOnly())).toBe(false);
  });

  it("takes the rectangular shape first, else the first shape with a canvas", () => {
    expect(designerStartShape(saved("medium"))).toBe("medium");
    expect(designerStartShape({ supportedFamilies: ["circular", "rectangular"] })).toBe("rectangular");
    expect(designerStartShape(inlineOnly())).toBeUndefined();
  });
});

describe("starting a tile from a design", () => {
  it("keeps the tile's id and name and takes every layer", () => {
    const tile = newDesignerDocument("My tile");
    const source = saved("rectangular");
    const { config, problems } = designerStartFrom(tile, source);
    expect(problems).toEqual([]);
    expect(config.id).toBe(tile.id);
    expect(config.name).toBe("My tile");
    expect(config.slotIndex).toBe(0);
    expect(config.supportedFamilies).toEqual(["rectangular"]);
    expect(config.elements.map((e) => e.payload.id)).toEqual(source.elements.map((e) => e.payload.id));
    for (const el of config.elements) expect(config.perFamily.rectangular!.placements[el.payload.id]).toBeDefined();
    // A tile runs only its tap layers and asks no refresh of its own.
    expect(config.tapAction).toEqual({ type: "none" });
    expect(config.refreshMinutes).toBe(0);
    // The source is not changed.
    expect(source.slotIndex).toBe(3);
    expect(source.tapAction).toEqual({ type: "openApp" });
  });

  it("refits a design of another shape into the tile", () => {
    const tile = newDesignerDocument();
    const source = saved("medium");
    const { config } = designerStartFrom(tile, source);
    expect(config.supportedFamilies).toEqual(["rectangular"]);
    expect(Object.keys(config.perFamily)).toEqual(["rectangular"]);
    for (const el of config.elements) expect(config.perFamily.rectangular!.placements[el.payload.id]).toBeDefined();
  });

  it("saves as a tile's design within the budget", () => {
    const { config } = designerStartFrom(newDesignerDocument(), saved("rectangular"));
    const design = designerDesignOf(config);
    expect(design.entities).toEqual(["sensor.power"]);
    expect(designerBudgetProblems(designerBudgetOf(design))).toEqual([]);
  });

  it("names a tap a tile cannot run", () => {
    const source = saved("rectangular");
    const timer = newElement("tap") as Extract<Element, { kind: "tap" }>;
    timer.payload.action = { type: "timerStartPause" };
    source.elements.push(timer);
    normalizeOwnership(source, "rectangular");
    const { problems } = designerStartFrom(newDesignerDocument(), source);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain("Start or pause a timer");
  });
});

describe("the saved complications offered", () => {
  const record = (cfg: CustomComplicationConfig, extra: { deleted?: boolean } = {}) => ({
    id: cfg.id, document: encodeConfig(cfg) as Record<string, unknown>, ...extra,
  });

  it("leaves out deleted, unreadable and shapeless ones, sorted by name", () => {
    const b = saved("rectangular", "Battery");
    const a = saved("medium", "attic");
    const gone = saved("rectangular", "Gone");
    const choices = designerStartChoices([
      { ownerName: "Watch", records: [record(b), record(gone, { deleted: true }), record(inlineOnly()), { id: "X", document: null }, { id: "Y", document: { elements: 5 } }] },
      { ownerName: "iPhone", records: [record(a)] },
    ]);
    expect(choices.map((c) => [c.name, c.ownerName, c.shape])).toEqual([["attic", "iPhone", "medium"], ["Battery", "Watch", "rectangular"]]);
  });

  it("offers a design linked across devices once", () => {
    const one = saved("rectangular", "Linked");
    one.linkId = "L1";
    const two = structuredClone(one);
    two.id = "OTHER";
    const choices = designerStartChoices([
      { ownerName: "Watch", records: [record(one)] },
      { ownerName: "Second watch", records: [record(two)] },
    ]);
    expect(choices).toHaveLength(1);
    expect(choices[0]!.ownerName).toBe("Watch");
  });

  it("offers the same design copied to another device once, and none with no layer", () => {
    const one = saved("rectangular", "Copied");
    const two = structuredClone(one);
    two.id = "OTHER";
    const renamed = structuredClone(one);
    renamed.id = "THIRD";
    renamed.name = "Copied again";
    const empty = newConfig("Empty", 0, "rectangular");
    const choices = designerStartChoices([
      { ownerName: "Watch", records: [record(one), record(empty)] },
      { ownerName: "Second watch", records: [record(two), record(renamed)] },
    ]);
    expect(choices.map((c) => c.name)).toEqual(["Copied", "Copied again"]);
  });
});

describe("the tile size that holds a shape", () => {
  it("keeps each shape's own proportions", () => {
    expect(designerSizeForShape("rectangular")).toEqual({ colSpan: 12, rowSpan: 4 });
    expect(designerSizeForShape("medium")).toEqual({ colSpan: 12, rowSpan: 6 });
    expect(designerSizeForShape("large")).toEqual({ colSpan: 12, rowSpan: 13 });
    expect(designerSizeForShape("small")).toEqual({ colSpan: 12, rowSpan: 12 });
    expect(designerSizeForShape("xlarge")).toEqual({ colSpan: 12, rowSpan: 19 });
    expect(designerSizeForShape("circular")).toEqual({ colSpan: 6, rowSpan: 6 });
    expect(designerSizeForShape("corner")).toEqual({ colSpan: 6, rowSpan: 6 });
  });
});

describe("a new tile takes the shape of its first design", () => {
  const ids = { newId: (() => { let n = 0; return () => `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`; })() };
  const pageId = "D0000000-0000-4000-8000-0000000000A1";
  const key = libraryDraftKey({ kind: "pages", id: pageId });
  beforeEach(() => forgetWatchPagesDraft(key));
  const tilesOf = (doc: WatchPagesDocument) => ((doc.pages as WatchPage[])[0]!.items as WatchPageTile[]);

  it("resizes a tile only added in the draft, on every screen", () => {
    const tile = { ...newWatchTile({ kind: "designer", size: { colSpan: 6, rowSpan: 4 } }, undefined, ids), gridCol: 0, gridRow: 0 };
    const taken = takeWatchPagesRecord(key, { schemaVersion: 1, pages: [{ id: pageId, name: "Home", items: [] }] }, 1);
    const pages = taken.draft.document.pages as WatchPage[];
    taken.draft.apply({ ...taken.draft.document, pages: [{ ...pages[0]!, items: [tile] }] });
    const id = String(tile.id);
    expect(designerTileIsNew(pageId, id)).toBe(true);
    expect(resizeNewDesignerTile(pageId, id, { colSpan: 12, rowSpan: 6 })).toBe(true);
    const now = tilesOf(taken.draft.document)[0]!;
    expect([now.colSpan, now.rowSpan]).toEqual([12, 6]);
  });

  it("still does once the page saved the empty tile by itself", () => {
    const tile = { ...newWatchTile({ kind: "designer", size: { colSpan: 6, rowSpan: 4 } }, undefined, ids), gridCol: 0, gridRow: 0 };
    const taken = takeWatchPagesRecord(key, { schemaVersion: 1, pages: [{ id: pageId, name: "Home", items: [tile] }] }, 2);
    const id = String(tile.id);
    expect(designerTileIsNew(pageId, id)).toBe(true);
    expect(resizeNewDesignerTile(pageId, id, { colSpan: 12, rowSpan: 6 })).toBe(true);
    // The design's save then takes the size with it, and names no other edit.
    const design = designerDesignOf(saved("rectangular"));
    const plan = designerSaveDocument(taken.draft.base, taken.draft.document, pageId, id, design);
    expect(plan).toMatchObject({ whole: true, others: false });
    expect(tilesOf(plan!.document)[0]).toMatchObject({ colSpan: 12, rowSpan: 6, design });
  });

  it("leaves a tile with a saved design as it is", () => {
    const tile = { ...newWatchTile({ kind: "designer", size: { colSpan: 6, rowSpan: 4 } }, undefined, ids), gridCol: 0, gridRow: 0, design: designerDesignOf(saved("rectangular")) };
    const taken = takeWatchPagesRecord(key, { schemaVersion: 1, pages: [{ id: pageId, name: "Home", items: [tile] }] }, 2);
    const id = String(tile.id);
    expect(designerTileIsNew(pageId, id)).toBe(false);
    expect(resizeNewDesignerTile(pageId, id, { colSpan: 12, rowSpan: 6 })).toBe(false);
    expect([tilesOf(taken.draft.document)[0]!.colSpan, tilesOf(taken.draft.document)[0]!.rowSpan]).toEqual([6, 4]);
  });
});

describe("an Inline-only design", () => {
  function inline(parts?: boolean): CustomComplicationConfig {
    const cfg = inlineOnly();
    cfg.inline = {
      value: { kind: { kind: "entityState", entityId: "sensor.power", displayName: "Power", domain: "sensor" }, format: { prefix: "Power: " } },
      symbol: "bolt.fill",
      ...(parts === true ? { parts: [{ id: "A1", value: literal(""), symbol: "house" }, { id: "A2", value: literal("Home ") }] } : {}),
    } as CustomComplicationConfig["inline"];
    return cfg;
  }

  it("is offered as its line on one Text layer", () => {
    expect(designerCanStartFrom(inline())).toBe(true);
    expect(designerStartShape(inline())).toBe("rectangular");
    const cfg = designerInlineAsRectangular(inline())!;
    expect(cfg.supportedFamilies).toEqual(["rectangular"]);
    expect(cfg.inline).toBeUndefined();
    expect(cfg.elements).toHaveLength(1);
    const text = cfg.elements[0]!;
    expect(text.kind).toBe("text");
    const payload = (text as Extract<Element, { kind: "text" }>).payload;
    expect(payload.value.format?.prefix).toBe("Power: ");
    // The symbol goes in front as an icon part.
    expect(payload.parts?.map((p) => p.icon?.kind)).toEqual([{ kind: "literal", value: "bolt.fill" }, undefined]);
    expect(cfg.perFamily.rectangular!.placements[payload.id]!.frame.width).toBeGreaterThan(0.9);
  });

  it("keeps its parts, an icon part as an icon", () => {
    const payload = (designerInlineAsRectangular(inline(true))!.elements[0] as Extract<Element, { kind: "text" }>).payload;
    expect(payload.parts?.map((p) => p.id)).toEqual(["A1", "A2"]);
    expect(payload.parts?.[0]!.icon).toEqual({ kind: { kind: "literal", value: "house" } });
  });

  it("starts a tile, and an empty line is not offered", () => {
    const { config } = designerStartFrom(newDesignerDocument(), inline());
    expect(config.elements).toHaveLength(1);
    expect(designerBudgetProblems(designerBudgetOf(designerDesignOf(config)))).toEqual([]);
    const choices = designerStartChoices([{ ownerName: "Watch", records: [
      { id: "I1", document: encodeConfig(inline()) as Record<string, unknown> },
      { id: "I2", document: encodeConfig(inlineOnly()) as Record<string, unknown> },
    ] }]);
    expect(choices.map((c) => [c.id, c.shape])).toEqual([["I1", "rectangular"]]);
  });
});
