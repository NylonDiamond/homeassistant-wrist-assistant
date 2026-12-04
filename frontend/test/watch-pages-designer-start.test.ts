// A Designer tile started from a design that already exists: one of the
// home's saved complications, or a shared one (watch-pages/designer-start.ts).

import { describe, expect, it } from "vitest";
import { type CustomComplicationConfig, type Element, encodeConfig, newConfig, newElement, normalizeOwnership } from "../src/model.js";
import { designerCanStartFrom, designerStartChoices, designerStartFrom, designerStartShape } from "../src/watch-pages/designer-start.js";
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
