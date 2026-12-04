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
import { type CustomComplicationConfig, DESIGN_BOX, type DrawableFamily, type FamilyKind, liftChartOwnMarks, parseConfig, schemaVersionFor } from "../model.js";
import { DESIGNER_FAMILY, DESIGNER_GAP, DESIGNER_UNIT, type DesignerSize, clampDesignerSize, designerTileBox } from "./designer-budget.js";
import { designerTapProblems, holdToDesigner } from "./designer-tile.js";

/** How a new Designer tile starts, picked in Add tile: empty, from one of
 * the home's saved complications (the Start from dialog opens with the
 * tile), or from a shared design (Import opens with the tile). */
export type DesignerStartWith = "blank" | "copy" | "import";

/** A design a Designer tile can start from: it has at least one shape with a
 * canvas. A Control Center control or an Inline line alone has none. */
export function designerCanStartFrom(cfg: Pick<CustomComplicationConfig, "supportedFamilies">): boolean {
  return supportedFamilies(cfg).some((f) => isDrawable(f));
}

/** The shape of `cfg` a tile takes its layers from: the watch rectangular
 * shape when it has one, else its first shape with a canvas. */
export function designerStartShape(cfg: Pick<CustomComplicationConfig, "supportedFamilies">): FamilyKind | undefined {
  const shapes = supportedFamilies(cfg).filter((f) => isDrawable(f));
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
  const cfg = duplicateAs(source, DESIGNER_FAMILY, { id: current.id, slotIndex: 0 });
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
 * canvas is left out, and a design on several devices (one `linkId`, or the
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
      if (shape === undefined || cfg.elements.length === 0) continue;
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
