// The Designer tile: one tile kind of its own whose face is a complication
// document, designed in the complication editor and drawn by the
// complication renderer at the tile's own box.
//
// The tile is `designer.<UUID>` with its usual `colSpan` and `rowSpan`, and
// its design in the key `design`: the document as a custom complication
// document is saved, with one family (`rectangular`, only a holder), slot
// index 0, the compiled Jinja document of its values (`template`), the
// entities its `entityState` values read (`entities`) and `version` 1. The
// apps never compile it: they send `template` in the delta and read the
// answer as the document's template results.
//
// Everything here is a plain function of a tile or a document, so the page
// editor, the panel's designer editor and the tests share one reading. Nothing
// here imports `icons.ts` or the page editor's own modules.
//
// App repo docs/designer_tile_plan_2026-12.md is the contract.

import { compile, deriveDataSources, parseValueDocument } from "../compiler.js";
import {
  type CustomComplicationConfig,
  type Element,
  type FamilyLayout,
  type TapAction,
  auditUnknownKeys,
  encodeConfig,
  newConfig,
  newId,
  parseConfig,
  schemaVersionFor,
  tapActionLabel,
} from "../model.js";
import { type EntityState, type ResolveContext, type ResolvedElement, type ResolvedLayout, Resolver } from "../resolver.js";
import { DESIGNER_FAMILY, DESIGNER_HIDDEN_TAP_TYPES, DESIGNER_KEY, DESIGNER_KIND, DESIGNER_VERSION, DESIGNER_DEFAULT_NAME, type DesignerSize, clampDesignerSize, isDesignerTile } from "./designer-budget.js";
import { type JsonObject, type WatchPage, type WatchPageTile, type WatchPagesDocument, isJsonObject } from "./model.js";

export * from "./designer-budget.js";

// ── the document ─────────────────────────────────────────────────────────

/** A new, empty design: one family, slot 0, nothing on it. */
export function newDesignerDocument(name = DESIGNER_DEFAULT_NAME): CustomComplicationConfig {
  const cfg = newConfig(name, 0, DESIGNER_FAMILY);
  // Nothing to refresh on a timer and nothing a tap on no layer does: the
  // tile runs only its tap layers.
  cfg.refreshMinutes = 0;
  cfg.tapAction = { type: "none" };
  cfg.schemaVersion = schemaVersionFor(cfg);
  return cfg;
}

/** A document held to what a designer tile keeps: the rectangular family
 * only, slot 0, no inline line and no control. Changes `cfg` in place. */
export function holdToDesigner(cfg: CustomComplicationConfig): CustomComplicationConfig {
  const layout: FamilyLayout | undefined = cfg.perFamily[DESIGNER_FAMILY];
  cfg.supportedFamilies = [DESIGNER_FAMILY];
  cfg.perFamily = layout === undefined ? newConfig("", 0, DESIGNER_FAMILY).perFamily : { [DESIGNER_FAMILY]: layout };
  cfg.slotIndex = 0;
  delete cfg.inline;
  delete cfg.control;
  delete cfg.linkId;
  delete cfg.legacyControlEntityId;
  for (const tap of designerTapLayers(cfg)) tap.payload.action = designerTapAction(tap.payload.action);
  return cfg;
}

/** Every tap layer of a design: its own, and each list's row taps. */
function designerTapLayers(cfg: CustomComplicationConfig): Extract<Element, { kind: "tap" }>[] {
  const out: Extract<Element, { kind: "tap" }>[] = [];
  for (const el of cfg.elements) {
    if (el.kind === "tap") out.push(el);
    else if (el.kind === "list") for (const row of el.payload.template) if (row.kind === "tap") out.push(row);
  }
  return out;
}

/** A tap action as a Designer tile keeps it. Both refreshes ask again for
 * the tile alone, so a refresh's layer picks and a Refresh multiple's
 * complication picks mean nothing in a tile, and go. */
export function designerTapAction(action: TapAction): TapAction {
  if (action.type === "refresh" && action.layerIds !== undefined) return { type: "refresh" };
  if (action.type === "refreshAll" && (action.targets !== undefined || action.allPlaced !== undefined || action.targetLayers !== undefined)) {
    return { type: "refreshAll" };
  }
  return action;
}

/** Why a design cannot be saved into a tile for its taps: one line per tap
 * whose action a Designer tile never runs (`DESIGNER_HIDDEN_TAP_TYPES`), such
 * as one a preset, a saved part or a pasted layer brought in. None when every
 * tap can run. */
export function designerTapProblems(cfg: CustomComplicationConfig): string[] {
  const out: string[] = [];
  for (const tap of designerTapLayers(cfg)) {
    const type = tap.payload.action.type;
    if (!DESIGNER_HIDDEN_TAP_TYPES.has(type)) continue;
    const name = tap.payload.name?.trim();
    out.push(`${name ? `The tap "${name}"` : "A tap"} runs ${tapActionLabel(tap.payload.action)}, which a Designer tile cannot run. Pick another action for it.`);
  }
  return out;
}

const parsed = new WeakMap<object, CustomComplicationConfig | null>();

/** A tile's design read as a document, or undefined when it has none or it
 * does not read. Kept by the stored object: an edit makes a new one. Do not
 * change what comes back. */
export function designerConfigOf(tile: WatchPageTile | undefined): CustomComplicationConfig | undefined {
  const raw = tile?.[DESIGNER_KEY];
  if (!isJsonObject(raw)) return undefined;
  const held = parsed.get(raw);
  if (held !== undefined) return held ?? undefined;
  let cfg: CustomComplicationConfig | null;
  try {
    cfg = holdToDesigner(parseConfig(raw));
  } catch {
    cfg = null;
  }
  parsed.set(raw, cfg);
  return cfg ?? undefined;
}

/** The keys a tile's `design` carries beside the document's own. */
export const DESIGNER_OWN_KEYS: readonly string[] = ["template", "entities", "version"];

/** What the designer editor checks before it lets a design be edited, as the
 * complication editor checks a record: the document's `schemaVersion`, the
 * design's own `version`, and the keys this panel does not know (the
 * design's own keys left out). A design that is not an object has none. */
export function designerAudit(tile: WatchPageTile | undefined): { schema: number; version: number; unknown: string[] } {
  const raw = tile?.[DESIGNER_KEY];
  if (!isJsonObject(raw)) return { schema: 0, version: 0, unknown: [] };
  const doc: JsonObject = { ...raw };
  for (const key of DESIGNER_OWN_KEYS) delete doc[key];
  const schema = Number(raw.schemaVersion ?? 0);
  const version = Number(raw.version ?? 0);
  return { schema: Number.isFinite(schema) ? schema : 0, version: Number.isFinite(version) ? version : 0, unknown: auditUnknownKeys(doc) };
}

/** The document to open in the editor: a copy of the tile's, or a new one
 * when it has none that reads. */
export function designerConfigForEdit(tile: WatchPageTile | undefined): CustomComplicationConfig {
  const held = designerConfigOf(tile);
  return held === undefined ? newDesignerDocument() : structuredClone(held);
}

/** What a design's values compile to: the Jinja document, or undefined when
 * nothing is computed, and the entities its `entityState` values read,
 * sorted. */
export function designerCompiled(cfg: CustomComplicationConfig): { template: string | undefined; entities: string[] } {
  const compiled = compile(cfg);
  return { template: compiled.document, entities: [...compiled.entities.keys()].sort() };
}

/**
 * The `design` object a tile stores for a document: the document as a
 * complication save writes it (`dataSources` derived), held to one family and
 * slot 0, with `template` (absent when the design needs none), `entities`
 * and `version`.
 */
export function designerDesignOf(cfg: CustomComplicationConfig): JsonObject {
  const doc = holdToDesigner(structuredClone(cfg));
  doc.dataSources = deriveDataSources(doc);
  const { template, entities } = designerCompiled(doc);
  const out = encodeConfig(doc) as JsonObject;
  if (template !== undefined) out.template = template;
  else delete out.template;
  out.entities = entities;
  out.version = DESIGNER_VERSION;
  return out;
}

// ── the tile in a document ───────────────────────────────────────────────

function sameId(a: unknown, b: unknown): boolean {
  return typeof a === "string" && typeof b === "string" && a.toUpperCase() === b.toUpperCase();
}

/** The page and the tile a designer address names, or undefined. */
export function findDesignerTile(document: WatchPagesDocument | undefined, pageId: string, tileId: string): { page: WatchPage; tile: WatchPageTile } | undefined {
  const pages = document?.pages;
  if (!Array.isArray(pages)) return undefined;
  for (const page of pages) {
    if (!isJsonObject(page) || !sameId(page.id, pageId) || !Array.isArray(page.items)) continue;
    const tile = page.items.find((t) => isJsonObject(t) && sameId(t.id, tileId));
    if (isJsonObject(tile) && isDesignerTile(tile)) return { page, tile };
  }
  return undefined;
}

/** The document with one tile of one page replaced by `change` of it. The
 * same document when the tile is not there or nothing changed. Only the
 * document, `pages`, the page and its `items` are new objects. */
export function withDesignerTileChange(
  document: WatchPagesDocument,
  pageId: string,
  tileId: string,
  change: (tile: WatchPageTile) => WatchPageTile,
): WatchPagesDocument {
  const pages = document.pages;
  if (!Array.isArray(pages)) return document;
  const pageIndex = pages.findIndex((p) => isJsonObject(p) && sameId(p.id, pageId));
  const page = pages[pageIndex] as WatchPage | undefined;
  if (page === undefined || !Array.isArray(page.items)) return document;
  const tileIndex = page.items.findIndex((t) => isJsonObject(t) && sameId(t.id, tileId));
  const tile = page.items[tileIndex] as WatchPageTile | undefined;
  if (tile === undefined || !isDesignerTile(tile)) return document;
  const next = change(tile);
  if (next === tile) return document;
  const items = page.items.slice();
  items[tileIndex] = next;
  const nextPages = pages.slice();
  nextPages[pageIndex] = { ...page, items };
  return { ...document, pages: nextPages };
}

/** The document with a tile's design set to `design`. */
export function withDesignerDesign(document: WatchPagesDocument, pageId: string, tileId: string, design: JsonObject): WatchPagesDocument {
  return withDesignerTileChange(document, pageId, tileId, (tile) => ({ ...tile, [DESIGNER_KEY]: design }));
}

// ── a new tile ───────────────────────────────────────────────────────────

/** The fields a new designer tile is made of, before `freshTile` adds the
 * page keys every new tile writes: `entityId` `designer.<UUID>` (its id made
 * first), the tile's id, the kind's icon and label, the picked size, and a
 * new empty design. */
export function newDesignerTileFields(size: DesignerSize, ids: { entity: string; tile: string }, icon: string, label: string): JsonObject {
  const clamped = clampDesignerSize(size);
  return {
    id: ids.tile,
    entityId: `${DESIGNER_KIND}.${ids.entity}`,
    icon,
    customLabel: label,
    colSpan: clamped.colSpan,
    rowSpan: clamped.rowSpan,
    [DESIGNER_KEY]: designerDesignOf(newDesignerDocument()),
  };
}

/** A fresh upper case UUID, for a caller with no id maker of its own. */
export function newDesignerId(): string {
  return newId().toUpperCase();
}

// ── drawing ──────────────────────────────────────────────────────────────

/** A state as the designer reads it from Home Assistant. */
export interface DesignerHassState {
  state?: unknown;
  attributes?: Record<string, unknown>;
}

/** One entity as the resolver reads it. */
export function designerEntityState(entityId: string, s: DesignerHassState | undefined): EntityState | undefined {
  if (s === undefined) return undefined;
  const attrs = s.attributes ?? {};
  const out: EntityState = { entityId, state: String(s.state ?? ""), iconName: "", domain: entityId.split(".")[0] ?? "" };
  if (typeof attrs.unit_of_measurement === "string") out.unitOfMeasurement = attrs.unit_of_measurement;
  if (typeof attrs.entity_picture === "string") out.entityPicture = attrs.entity_picture;
  if (out.domain === "timer") {
    out.timerState = out.state;
    if (typeof attrs.finishes_at === "string") out.finishesAt = attrs.finishes_at;
  }
  return out;
}

/** What a design is drawn from besides itself. */
export interface DesignerInputs {
  /** Home Assistant's states. */
  states?: Readonly<Record<string, DesignerHassState | undefined>>;
  /** Home Assistant's answer to the design's `template`: the JSON text of
   * the values, as the delta sends it. Absent until one is in. */
  templateAnswer?: string;
  /** The design's own page, 1-based, for a paged design. */
  page?: number;
  /** Epoch milliseconds a picture's timestamp reads. */
  nowMs?: number;
}

/** The context a design resolves in: its entities from the states, its
 * computed values from the template answer, and the tile's box. */
export function designerResolveContext(cfg: CustomComplicationConfig, box: { width: number; height: number }, inputs: DesignerInputs): ResolveContext {
  const entityStates = new Map<string, EntityState>();
  for (const id of designerCompiled(cfg).entities) {
    const state = designerEntityState(id, inputs.states?.[id]);
    if (state !== undefined) entityStates.set(id, state);
  }
  // A picture's entity, for its picture.
  for (const el of cfg.elements) {
    if (el.kind !== "image") continue;
    const id = el.payload.entity.entityId;
    if (id === "" || entityStates.has(id)) continue;
    const state = designerEntityState(id, inputs.states?.[id]);
    if (state !== undefined) entityStates.set(id, state);
  }
  const answer = inputs.templateAnswer === undefined ? undefined : parseValueDocument(inputs.templateAnswer);
  return {
    entityStates,
    templateResults: answer?.values ?? new Map(),
    namedValues: cfg.values,
    designBox: box,
    ...(inputs.page === undefined ? {} : { page: inputs.page }),
    ...(inputs.nowMs === undefined ? {} : { pictureTimeMs: inputs.nowMs }),
  };
}

/** A design resolved in its tile's box. */
export function designerLayout(cfg: CustomComplicationConfig, box: { width: number; height: number }, inputs: DesignerInputs): ResolvedLayout {
  return new Resolver(designerResolveContext(cfg, box, inputs), cfg).resolveLayout(cfg, DESIGNER_FAMILY);
}

/** A rectangle in box points. */
export interface DesignerRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** One tap of a resolved design, where it lands in box points: a tap layer,
 * or a list row's tap once per drawn row. */
export interface DesignerTap {
  id: string;
  action: TapAction;
  frame: DesignerRect;
  confirm?: boolean;
}

/** A frame inside another, both as fractions, as a fraction of the outer's
 * own box. */
function inside(outer: DesignerRect, frame: { x: number; y: number; width: number; height: number }): DesignerRect {
  return {
    x: outer.x + frame.x * outer.width,
    y: outer.y + frame.y * outer.height,
    width: frame.width * outer.width,
    height: frame.height * outer.height,
  };
}

/** Each element of a resolved design with the rectangle it lands in, in box
 * points, in drawing order: a list's row layers follow their list, cell by
 * cell. Hidden ones are left out. */
export function designerDrawnElements(layout: ResolvedLayout, box: { width: number; height: number }): { el: ResolvedElement; rect: DesignerRect }[] {
  const out: { el: ResolvedElement; rect: DesignerRect }[] = [];
  const whole: DesignerRect = { x: 0, y: 0, width: box.width, height: box.height };
  const walk = (elements: readonly ResolvedElement[], within: DesignerRect) => {
    for (const el of elements) {
      if (el.isHidden) continue;
      const rect = inside(within, el.frame);
      out.push({ el, rect });
      if (el.kind === "list") for (const cell of el.cells) walk(cell.elements, inside(rect, cell.frame));
    }
  };
  walk(layout.elements, whole);
  return out;
}

/** The texts a resolved design draws, in layer order (a rich text layer's
 * parts joined). */
export function designerTexts(layout: ResolvedLayout, box: { width: number; height: number }): string[] {
  return designerDrawnElements(layout, box).flatMap(({ el }) => {
    if (el.kind !== "text") return [];
    const parts = el.parts;
    return [parts !== undefined && parts.length > 0 ? parts.map((p) => p.text).join("") : el.text];
  });
}

/** The taps of a resolved design, in layer order. A tap on the tile is
 * tested against these, the last one that holds the point winning. */
export function designerTaps(layout: ResolvedLayout, box: { width: number; height: number }): DesignerTap[] {
  return designerDrawnElements(layout, box).flatMap(({ el, rect }) => {
    if (el.kind !== "tap") return [];
    return [{ id: el.id, action: el.action, frame: rect, ...(el.confirm === true ? { confirm: true } : {}) }];
  });
}
