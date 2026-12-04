// Ways to start a Designer tile from a design that already exists: one of
// the home's own custom complications, or a design somebody shared (the
// Import dialog, the online gallery). Both end here, as a document held to
// what a Designer tile keeps.
//
// A complication's layers are fractions of its shape, so they stretch to the
// tile's box; text and icon sizes stay in points. A design with no watch
// rectangular shape is refitted from its nearest shape, as "Duplicate as"
// does (`duplicateAs`).
//
// Pure functions only, so the panel and the tests share one reading. App repo
// docs/designer_tile_plan_2026-12.md is the contract.

import { duplicateAs } from "../copies.js";
import { designFingerprint } from "../gallery.js";
import { isDrawable, supportedFamilies } from "../layouts.js";
import { type CustomComplicationConfig, DESIGN_BOX, type DrawableFamily, type Element, type FamilyKind, type TextPart, liftChartOwnMarks, literal, newElement, newId, normalizeOwnership, parseConfig, schemaVersionFor } from "../model.js";
import { DESIGNER_FAMILY, DESIGNER_GAP, DESIGNER_UNIT, type DesignerSize, clampDesignerSize, designerTileBox } from "./designer-budget.js";
import { designerTapProblems, holdToDesigner } from "./designer-tile.js";

/** How a new Designer tile starts, picked in Add tile: empty, from one of
 * the home's saved complications (the Start from dialog opens with the
 * tile), or from a shared design (Import opens with the tile). */
export type DesignerStartWith = "blank" | "copy" | "import";

/** A design a Designer tile can start from: it has at least one shape with a
 * canvas, or an Inline line with something in it. A Control Center control
 * alone has neither. */
export function designerCanStartFrom(cfg: Pick<CustomComplicationConfig, "supportedFamilies" | "inline">): boolean {
  return supportedFamilies(cfg).some((f) => isDrawable(f)) || inlineLineOf(cfg) !== undefined;
}

/** An Inline line with something in it, for a design that has no shape with
 * a canvas; undefined for any other design. */
function inlineLineOf(cfg: Pick<CustomComplicationConfig, "supportedFamilies" | "inline">): NonNullable<CustomComplicationConfig["inline"]> | undefined {
  if (supportedFamilies(cfg).some((f) => isDrawable(f))) return undefined;
  const line = cfg.inline;
  if (line === undefined) return undefined;
  const empty = (line.parts ?? []).length === 0 && line.symbol === undefined
    && line.value.kind.kind === "literal" && line.value.kind.value.trim() === "" && line.value.format?.prefix === undefined;
  return empty ? undefined : line;
}

/** An Inline-only design as a watch rectangular one: its line becomes one
 * Text layer across the shape, one line that shrinks to fit. Its parts go
 * across as rich text parts (an icon part stays an icon), else its value
 * with its symbol in front. Undefined for any other design. */
export function designerInlineAsRectangular(source: CustomComplicationConfig): CustomComplicationConfig | undefined {
  const line = inlineLineOf(source);
  if (line === undefined) return undefined;
  const cfg = structuredClone(source);
  const text = newElement("text") as Extract<Element, { kind: "text" }>;
  text.payload.value = structuredClone(line.value);
  text.payload.fontSize = 15;
  text.payload.fontWeight = "semibold";
  text.payload.minimumScale = 0.5;
  text.payload.alignment = "leading";
  if (line.countdown === true) text.payload.countdown = true;
  const icon = (symbol: string): TextPart => ({ id: newId(), value: literal(""), icon: literal(symbol) });
  const parts: TextPart[] = (line.parts ?? []).length > 0
    ? line.parts!.map((part) => part.symbol !== undefined ? { ...icon(part.symbol), id: part.id } : { id: part.id, value: structuredClone(part.value) })
    : line.symbol !== undefined ? [icon(line.symbol), { id: newId(), value: structuredClone(line.value) }] : [];
  if (parts.length > 0) text.payload.parts = parts;
  cfg.supportedFamilies = [DESIGNER_FAMILY];
  cfg.perFamily = {};
  cfg.elements = [text];
  delete cfg.inline;
  normalizeOwnership(cfg, DESIGNER_FAMILY);
  cfg.perFamily[DESIGNER_FAMILY]!.placements[text.payload.id] = { frame: { x: 0.04, y: 0.2, width: 0.92, height: 0.6, rotationDegrees: 0 }, isHidden: false };
  return cfg;
}

/** The shape of `cfg` a tile takes its layers from: the watch rectangular
 * shape when it has one, else its first shape with a canvas. */
export function designerStartShape(cfg: Pick<CustomComplicationConfig, "supportedFamilies" | "inline">): FamilyKind | undefined {
  const shapes = supportedFamilies(cfg).filter((f) => isDrawable(f));
  if (shapes.length === 0 && inlineLineOf(cfg) !== undefined) return DESIGNER_FAMILY;
  return shapes.includes(DESIGNER_FAMILY) ? DESIGNER_FAMILY : shapes[0];
}

/** The tile size that holds `shape` in its own proportions: 12 columns for
 * a shape at least as wide as 120 points (a watch's rectangular complication,
 * every iPhone Home Screen shape), else 6 (circular, corner), and the rows
 * nearest the shape's height to width. A watch rectangular complication is
 * 12 by 4, an iPhone medium 12 by 6, large 12 by 13, a circular one 6 by 6. */
export function designerSizeForShape(shape: FamilyKind): DesignerSize {
  const box = (DESIGN_BOX as Partial<Record<FamilyKind, { width: number; height: number }>>)[shape] ?? DESIGN_BOX[DESIGNER_FAMILY as DrawableFamily];
  const colSpan = box.width >= 120 ? 12 : 6;
  const height = designerTileBox(colSpan, 1).width * box.height / box.width;
  return clampDesignerSize({ colSpan, rowSpan: Math.round((height + 1 + DESIGNER_GAP) / (DESIGNER_UNIT + DESIGNER_GAP)) });
}

/** What starting from a design gives: the tile's new document, and the lines
 * to fix before it saves (taps a tile never runs). */
export interface DesignerStart {
  config: CustomComplicationConfig;
  problems: string[];
}

/**
 * `source` as the design of the tile now open as `current`. The tile keeps
 * its own id and name; everything drawn comes from `source`, refitted to the
 * rectangular holder and held to one shape, slot 0, no Inline line and no
 * control. A design that reads only its own taps (`tapAction`) runs nothing
 * on a tap outside them, as a new tile does.
 */
export function designerStartFrom(current: Pick<CustomComplicationConfig, "id" | "name">, source: CustomComplicationConfig): DesignerStart {
  const cfg = duplicateAs(designerInlineAsRectangular(source) ?? source, DESIGNER_FAMILY, { id: current.id, slotIndex: 0 });
  holdToDesigner(cfg);
  liftChartOwnMarks(cfg);
  cfg.name = current.name;
  cfg.refreshMinutes = 0;
  cfg.tapAction = { type: "none" };
  delete cfg.hidden;
  cfg.dataSources = [];
  cfg.schemaVersion = schemaVersionFor(cfg);
  return { config: cfg, problems: designerTapProblems(cfg) };
}

/** One saved complication as a choice to start from. */
export interface DesignerStartChoice {
  /** The record's id. */
  id: string;
  name: string;
  /** The device list it was read from, for the card's second line. */
  ownerName: string;
  /** The shape its layers come from. */
  shape: FamilyKind;
  config: CustomComplicationConfig;
}

/** One device's list of records, as the panel reads it. */
export interface DesignerStartList {
  ownerName: string;
  records: readonly { id: string; deleted?: boolean; document: Record<string, unknown> | null }[];
}

/**
 * The home's saved complications a tile can start from, by name. A record
 * that is deleted, does not read, has no layer, or has no shape with a
 * canvas and no Inline line is left out (an Inline-only one comes as its line
 * on a Text layer, `designerInlineAsRectangular`), and a design on several devices (one `linkId`, or the
 * same layers under the same name) is offered once.
 */
export function designerStartChoices(lists: readonly DesignerStartList[]): DesignerStartChoice[] {
  const out: DesignerStartChoice[] = [];
  const links = new Set<string>();
  const same = new Set<string>();
  const ids = new Set<string>();
  for (const list of lists) {
    for (const record of list.records) {
      if (record.deleted === true || record.document === null || ids.has(record.id)) continue;
      let cfg: CustomComplicationConfig;
      try {
        cfg = parseConfig(record.document);
      } catch {
        continue;
      }
      const shape = designerStartShape(cfg);
      if (shape === undefined) continue;
      // An Inline-only design is offered as its line on one Text layer.
      cfg = designerInlineAsRectangular(cfg) ?? cfg;
      if (cfg.elements.length === 0) continue;
      if (cfg.linkId !== undefined) {
        if (links.has(cfg.linkId)) continue;
        links.add(cfg.linkId);
      }
      let print: string;
      try {
        print = `${cfg.name.trim().toLowerCase()}\u0000${designFingerprint(cfg)}`;
      } catch {
        print = record.id;
      }
      if (same.has(print)) continue;
      same.add(print);
      ids.add(record.id);
      out.push({ id: record.id, name: cfg.name.trim() || "Untitled", ownerName: list.ownerName, shape, config: cfg });
    }
  }
  return out.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }) || a.ownerName.localeCompare(b.ownerName));
}
