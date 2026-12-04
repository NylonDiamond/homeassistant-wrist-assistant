// The Designer tile's numbers: its kind, its key, its box from its spans and
// its budget. Kept apart from `designer-tile.ts`, which compiles and
// resolves designs, so the save's checks (`merge.ts`) read the budget without
// the complication model.
//
// App repo docs/designer_tile_plan_2026-12.md is the contract.

import type { TapAction } from "../model.js";
import { type WatchPageTile, isJsonObject, tileEntityId, tileKind } from "./model.js";

/** The kind, the part of `entityId` before the dot. */
export const DESIGNER_KIND = "designer";
/** The tile key that holds the design. */
export const DESIGNER_KEY = "design";
/** The one family a design holds its layers in. The box is the tile's. */
export const DESIGNER_FAMILY = "rectangular" as const;
/** The `version` a design is written with. */
export const DESIGNER_VERSION = 1;
/** The most a design may be, as compact UTF-8 JSON. */
export const DESIGNER_MAX_BYTES = 48 * 1024;
/** The most layers a design may hold (its top level `elements`). */
export const DESIGNER_MAX_LAYERS = 64;
/** The most code points its `template` may have. */
export const DESIGNER_MAX_TEMPLATE_CHARS = 16384;
/** The first app version that draws a designer tile. */
export const DESIGNER_MIN_APP_VERSION = "3.3";
/** What the tile's settings say about older apps. */
export const DESIGNER_NEEDS_TEXT = "Needs HouseLit 3.3 or later";
/** The name a new design is given. */
export const DESIGNER_DEFAULT_NAME = "Designer";

/** One grid unit on the 46 mm watch, in points (`OneLookGrid.unitSize`). */
export const DESIGNER_UNIT = 15.25;
/** Points between two grid units. */
export const DESIGNER_GAP = 2;

/** A tile's size in grid units. */
export interface DesignerSize {
  colSpan: number;
  rowSpan: number;
}

/** The sizes the size sheet offers first, as small grid pictures. */
export const DESIGNER_SIZE_PRESETS: readonly DesignerSize[] = [
  { colSpan: 6, rowSpan: 4 },
  { colSpan: 12, rowSpan: 4 },
  { colSpan: 6, rowSpan: 6 },
  { colSpan: 12, rowSpan: 6 },
  { colSpan: 12, rowSpan: 8 },
  { colSpan: 12, rowSpan: 12 },
];

/** The most rows the size sheet takes. A page grows down as far as it needs;
 * this only keeps a typo from making a tile no screen can show. */
export const DESIGNER_MAX_ROWS = 24;

/**
 * The box a designer tile's layers are authored in: the tile's drawn size on
 * the 46 mm watch, in points, from its spans.
 *
 *     width  = colSpan × 15.25 + (colSpan − 1) × 2 − 1
 *     height = rowSpan × 15.25 + (rowSpan − 1) × 2 − 1
 *
 * Mirrors `DesignerTile.box(colSpan:rowSpan:)` in the app's Shared folder;
 * both are tested against the same table.
 */
export function designerTileBox(colSpan: number, rowSpan: number): { width: number; height: number } {
  const side = (n: number) => n * DESIGNER_UNIT + (n - 1) * DESIGNER_GAP - 1;
  return { width: side(colSpan), height: side(rowSpan) };
}

/** A size cleaned up: whole numbers, 1 to 12 columns and 1 to
 * `DESIGNER_MAX_ROWS` rows. */
export function clampDesignerSize(size: DesignerSize): DesignerSize {
  const whole = (v: number, max: number) => Math.min(max, Math.max(1, Number.isFinite(v) ? Math.round(v) : 1));
  return { colSpan: whole(size.colSpan, 12), rowSpan: whole(size.rowSpan, DESIGNER_MAX_ROWS) };
}

/** Whether a tile is a designer tile. */
export function isDesignerTile(tile: WatchPageTile | undefined): boolean {
  return tile !== undefined && tileKind(tileEntityId(tile)) === DESIGNER_KIND;
}

/** A tile's spans, as the box reads them. */
export function designerSizeOf(tile: WatchPageTile): DesignerSize {
  const whole = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 1 ? Math.round(v) : 1);
  return { colSpan: whole(tile.colSpan), rowSpan: whole(tile.rowSpan) };
}

/** A tile's box, from its spans. */
export function designerBoxOf(tile: WatchPageTile): { width: number; height: number } {
  const size = designerSizeOf(tile);
  return designerTileBox(size.colSpan, size.rowSpan);
}

// ── the budget ───────────────────────────────────────────────────────────

/** What a design costs against its caps. */
export interface DesignerBudget {
  /** Its compact UTF-8 JSON, in bytes. */
  bytes: number;
  /** Its top level layers. */
  layers: number;
  /** Its `template`, in code points (0 without one). */
  templateChars: number;
}

/** A design's cost. */
export function designerBudgetOf(design: unknown): DesignerBudget {
  if (!isJsonObject(design)) return { bytes: 0, layers: 0, templateChars: 0 };
  const bytes = new TextEncoder().encode(JSON.stringify(design)).length;
  const layers = Array.isArray(design.elements) ? design.elements.length : 0;
  const template = typeof design.template === "string" ? design.template : "";
  return { bytes, layers, templateChars: [...template].length };
}

/** "48 KB", for the budget lines: kilobytes of 1024 bytes, one decimal under
 * ten. */
export function designerKb(bytes: number): string {
  const kb = bytes / 1024;
  return `${kb < 10 ? Math.round(kb * 10) / 10 : Math.round(kb)} KB`;
}

/** Why a design is over its caps, one line each, or none. Over budget is
 * refused, never cut. */
export function designerBudgetProblems(budget: DesignerBudget): string[] {
  const out: string[] = [];
  if (budget.bytes > DESIGNER_MAX_BYTES) {
    out.push(`The design is ${designerKb(budget.bytes)}; a Designer tile holds at most ${designerKb(DESIGNER_MAX_BYTES)}. Remove some layers or pictures.`);
  }
  if (budget.layers > DESIGNER_MAX_LAYERS) {
    out.push(`The design has ${budget.layers} layers; a Designer tile holds at most ${DESIGNER_MAX_LAYERS}. Remove ${budget.layers - DESIGNER_MAX_LAYERS} of them.`);
  }
  if (budget.templateChars > DESIGNER_MAX_TEMPLATE_CHARS) {
    out.push(`The design's values make a template of ${budget.templateChars} characters; a Designer tile sends at most ${DESIGNER_MAX_TEMPLATE_CHARS}. Use fewer values or shorter templates.`);
  }
  return out;
}

/** Why a tile's design is over its caps, one line each, or none. A tile
 * that is no designer tile, or has no design (absent or null), has none. */
export function designerTileProblems(tile: WatchPageTile): string[] {
  if (!isDesignerTile(tile)) return [];
  const design = tile[DESIGNER_KEY];
  // Null is no design yet, as the integration reads it (`_check_design`).
  if (design === undefined || design === null) return [];
  if (!isJsonObject(design)) return ["design must be an object"];
  return designerBudgetProblems(designerBudgetOf(design));
}

/** The tap actions a Designer tile never offers: they belong to a
 * complication on a watch face. App repo docs/designer_tile_plan_2026-12.md,
 * "Taps". */
export const DESIGNER_HIDDEN_TAP_TYPES: ReadonlySet<TapAction["type"]> = new Set(["openApp", "playTour", "timerStartPause", "timerCancel", "none"]);

/** The compiled template a tile's design stores, or undefined when it has
 * none. Read as stored: the panel compiles it on save. */
export function designerStoredTemplate(tile: WatchPageTile): string | undefined {
  if (!isDesignerTile(tile)) return undefined;
  const design = tile[DESIGNER_KEY];
  const template = isJsonObject(design) ? design.template : undefined;
  return typeof template === "string" && template.trim() !== "" ? template : undefined;
}

/** The key a Designer tile's template is rendered under in the page
 * editor's previews (`watchTemplateRequests`): apart from a template tile's
 * own id and a Show tile key (`show:<id>`). */
export function designerTemplateKey(tileId: string): string {
  return `design:${tileId}`;
}
