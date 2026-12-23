// A tile's Arrangement (the tile key `arrange`), the one setting that moves
// a tile's own parts: the icon (its glow and a person's photo go with it),
// the name, the state, the bar across the top and the round button (play or
// pause, the fan). Absent is Default, every part in its native place.
//
//   "arrange": {"v": 1, "parts": {
//     "icon":   {"spot": "tr", "dx": 0, "dy": 0, "scale": 1.2, "hidden": false},
//     "name":   {"spot": "bl"},
//     "state":  {"hidden": true},
//     "bar":    {"spot": "bc"},
//     "button": {"spot": "bl"}}}
//
// A newer key holds `flow` too, the layout with stacks (`arrange-flow.ts`):
//
//   "flow": {"parts": {"state": {"spot": "bl", "scale": 1.9, "bold": true},
//                      "note": {"hidden": true}},
//            "order": ["state", "name", "note"]}
//
// An app that knows `flow` draws it and reads only `bar` and `button` from
// `parts`. An older app draws `parts`, which is always written beside it.
//
// Everything here is pure: reading and writing the key, and where a part
// lands given its native rect. The iPhone and watch apps place the parts
// with the same math, checked against the shared fixtures in
// `frontend/test/fixtures-arrange/` (their README states the math in words).
// Plan: app repo docs/page_editor_calm_plan_2026-10.md, "The Arrangement key".

import { type OneLookLayout, type OneLookRect, type OneLookSize, oneLookAccessoryHasOwnAction } from "./layout.js";

/** The parts a tile can arrange, in the order the card lists them. */
export const ARRANGE_PARTS = ["icon", "name", "state", "bar", "button"] as const;
export type ArrangePart = (typeof ARRANGE_PARTS)[number];

/** The grid a part snaps to: the whole tile cut in this many columns and rows.
 * An even number of each, so its middle lines are grid lines. One cell is also
 * how far past the tile's edge text may go. */
export const ARRANGE_GRID = { across: 12, down: 8 } as const;

/** The nine spots: row (top, middle, bottom) then column (left, centre,
 * right) of the tile's content box. */
export const ARRANGE_SPOTS = ["tl", "tc", "tr", "ml", "mc", "mr", "bl", "bc", "br"] as const;
export type ArrangeSpot = (typeof ARRANGE_SPOTS)[number];

/** How far a part may move from its spot or native place, as a share of
 * the tile's width (dx) and height (dy). */
export const ARRANGE_OFFSET_RANGE: readonly [number, number] = [-0.5, 0.5];
/** A part's size factor. For text it scales the font, for the icon its box. */
export const ARRANGE_SCALE_RANGE: readonly [number, number] = [0.8, 1.5];

/** One part's arrangement; every key optional, absent is native. */
export interface ArrangePartEntry {
  spot?: ArrangeSpot;
  dx?: number;
  dy?: number;
  scale?: number;
  hidden?: boolean;
}

/** The parts a flow places. The note is what a value says after its number:
 * a thermostat's "to 72°", a timer's "left". */
export const FLOW_PARTS = ["icon", "name", "state", "note"] as const;
export type FlowPart = (typeof FLOW_PARTS)[number];

/** A part's size factor in a flow, wider than the one older apps draw. */
export const FLOW_SCALE_RANGE: readonly [number, number] = [0.6, 2.4];

/** One part in a flow. `hidden: false` is a choice of its own there: the part
 * is never left out to make room. `bold` is for texts; absent keeps the
 * tile's weight. */
export interface FlowEntry extends ArrangePartEntry {
  bold?: boolean;
}

export interface TileFlow {
  parts: Partial<Record<FlowPart, FlowEntry>>;
  /** The order parts at one spot stack in; absent is the tile's own. */
  order?: FlowPart[];
}

/** The key as read: only parts with a change. Without a `flow` at least one;
 * a flow counts with no part changed too, as it is the layout itself. */
export interface TileArrange {
  v: 1;
  parts: Partial<Record<ArrangePart, ArrangePartEntry>>;
  flow?: TileFlow;
}

const SPOTS: ReadonlySet<string> = new Set(ARRANGE_SPOTS);

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function finite(v: unknown): number | undefined {
  return typeof v === "number" && Number.isFinite(v) ? v : undefined;
}

function clamp(v: number, range: readonly [number, number]): number {
  return Math.min(range[1], Math.max(range[0], v));
}

/** Float dust off a stored number (0.30000000000000004 is 0.3). */
function tidy(v: number): number {
  return Math.round(v * 10000) / 10000;
}

/** One part's entry read tolerantly and written sparsely: an unknown spot
 * is dropped, numbers are clamped to their range, defaults (no move, scale
 * 1, shown) are left out. Undefined when nothing is left. */
export function normalizeArrangePart(raw: unknown): ArrangePartEntry | undefined {
  const out = readPlace(raw, ARRANGE_SCALE_RANGE);
  if (out === undefined) return undefined;
  if (isObject(raw) && raw.hidden === true) out.hidden = true;
  return Object.keys(out).length === 0 ? undefined : out;
}

function readPlace(raw: unknown, scales: readonly [number, number]): ArrangePartEntry | undefined {
  if (!isObject(raw)) return undefined;
  const out: ArrangePartEntry = {};
  if (typeof raw.spot === "string" && SPOTS.has(raw.spot)) out.spot = raw.spot as ArrangeSpot;
  const dx = finite(raw.dx);
  if (dx !== undefined && tidy(clamp(dx, ARRANGE_OFFSET_RANGE)) !== 0) out.dx = tidy(clamp(dx, ARRANGE_OFFSET_RANGE));
  const dy = finite(raw.dy);
  if (dy !== undefined && tidy(clamp(dy, ARRANGE_OFFSET_RANGE)) !== 0) out.dy = tidy(clamp(dy, ARRANGE_OFFSET_RANGE));
  const scale = finite(raw.scale);
  if (scale !== undefined && tidy(clamp(scale, scales)) !== 1) out.scale = tidy(clamp(scale, scales));
  return out;
}

/** A flow part's entry read the same way, with `hidden` and `bold` kept
 * whichever way they are set. */
export function normalizeFlowEntry(raw: unknown): FlowEntry | undefined {
  const out: FlowEntry | undefined = readPlace(raw, FLOW_SCALE_RANGE);
  if (out === undefined || !isObject(raw)) return undefined;
  if (typeof raw.hidden === "boolean") out.hidden = raw.hidden;
  if (typeof raw.bold === "boolean") out.bold = raw.bold;
  return Object.keys(out).length === 0 ? undefined : out;
}

const FLOW_NAMES: ReadonlySet<string> = new Set(FLOW_PARTS);

/** The `flow` inside the key read tolerantly, or undefined when there is
 * none. An empty one counts: its parts stand where a flow puts them. */
export function normalizeTileFlow(raw: unknown): TileFlow | undefined {
  if (!isObject(raw)) return undefined;
  const parts: TileFlow["parts"] = {};
  const given = isObject(raw.parts) ? raw.parts : {};
  for (const part of FLOW_PARTS) {
    const entry = normalizeFlowEntry(given[part]);
    if (entry !== undefined) parts[part] = entry;
  }
  const order = Array.isArray(raw.order) ? raw.order.filter((p, i, all): p is FlowPart => typeof p === "string" && FLOW_NAMES.has(p) && all.indexOf(p) === i) : [];
  return { parts, ...(order.length === 0 ? {} : { order }) };
}

/**
 * The `arrange` key read tolerantly: unknown parts and keys dropped, each
 * part normalized (`normalizeArrangePart`), a part with no change dropped.
 * Undefined (Default) for anything that is not an object, a version other
 * than 1 (a newer panel's key this one cannot read), or no part and no flow
 * left.
 */
export function normalizeTileArrange(raw: unknown): TileArrange | undefined {
  if (!isObject(raw)) return undefined;
  if (raw.v !== undefined && raw.v !== 1) return undefined;
  const flow = normalizeTileFlow(raw.flow);
  if (!isObject(raw.parts) && flow === undefined) return undefined;
  const given = isObject(raw.parts) ? raw.parts : {};
  const parts: Partial<Record<ArrangePart, ArrangePartEntry>> = {};
  for (const part of ARRANGE_PARTS) {
    const entry = normalizeArrangePart(given[part]);
    if (entry !== undefined) parts[part] = entry;
  }
  if (flow !== undefined) return { v: 1, parts, flow };
  return Object.keys(parts).length === 0 ? undefined : { v: 1, parts };
}

/** What a stored object holds that this panel does not know, so a newer
 * panel's or app's keys live through an edit here. */
function unknownKeys(raws: readonly unknown[], known: readonly string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const raw of raws) {
    if (!isObject(raw)) continue;
    for (const [key, value] of Object.entries(raw)) if (!known.includes(key) && !Object.hasOwn(out, key)) out[key] = value;
  }
  return out;
}

const ENTRY_KEYS = ["spot", "dx", "dy", "scale", "hidden", "bold"] as const;

function encodeEntry(e: FlowEntry, raws: readonly unknown[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of ENTRY_KEYS) if (e[key] !== undefined) out[key] = e[key];
  return Object.assign(out, unknownKeys(raws, ENTRY_KEYS));
}

/**
 * The key as the panel writes it, or undefined to remove it (Default): the
 * parts in their fixed order, each with its keys in a fixed order. With a
 * `flow`, the parts an older app draws are always there: the ones given, or
 * made from the flow (`arrangeFlowFallback`) when none are, and never with two
 * texts on one spot. `was` is the stored key an edit started from: what it or
 * `arrange` holds that this panel does not know stays.
 */
export function encodeTileArrange(arrange: TileArrange | undefined, was?: unknown): Record<string, unknown> | undefined {
  const read = normalizeTileArrange(arrange);
  if (read === undefined) return undefined;
  const raws = [arrange, isObject(was) && (was.v === undefined || was.v === 1) ? was : undefined];
  const inside = (raw: unknown, key: string) => (isObject(raw) ? raw[key] : undefined);
  const given = read.flow === undefined ? read.parts : fallbackBeside(read.parts, read.flow);
  const rawParts = raws.map((r) => inside(r, "parts"));
  const parts: Record<string, unknown> = {};
  for (const part of ARRANGE_PARTS) {
    const e = given[part];
    if (e !== undefined) parts[part] = encodeEntry(e, rawParts.map((r) => inside(r, part)));
  }
  Object.assign(parts, unknownKeys(rawParts, ARRANGE_PARTS));
  const out: Record<string, unknown> = { v: 1, parts };
  if (read.flow !== undefined) {
    const rawFlows = raws.map((r) => inside(r, "flow"));
    const rawFlowParts = rawFlows.map((r) => inside(r, "parts"));
    const flowParts: Record<string, unknown> = {};
    for (const part of FLOW_PARTS) {
      const e = read.flow.parts[part];
      if (e !== undefined) flowParts[part] = encodeEntry(e, rawFlowParts.map((r) => inside(r, part)));
    }
    Object.assign(flowParts, unknownKeys(rawFlowParts, FLOW_PARTS));
    out.flow = {
      parts: flowParts,
      ...(read.flow.order === undefined ? {} : { order: [...read.flow.order] }),
      ...unknownKeys(rawFlows, ["parts", "order"]),
    };
  }
  return Object.assign(out, unknownKeys(raws, ["v", "parts", "flow"]));
}

// ── what an older app draws in place of a flow ───────────────────────────

/** Where a part stands in the centred layout without a spot of its own. */
const NATIVE_SPOTS = { icon: "mc", name: "bc", state: "tl" } as const satisfies Partial<Record<ArrangePart, ArrangeSpot>>;
const STACKED = ["icon", "name", "state"] as const;
/** How far a part that gave up its row leans back to it. */
const FALLBACK_LEAN = 0.12;

const isMoved = (e: ArrangePartEntry | undefined): boolean => (e?.dx ?? 0) !== 0 || (e?.dy ?? 0) !== 0;

/** Whether an older app would draw the name on the value. */
function textsShareASpot(parts: TileArrange["parts"]): boolean {
  const { name, state } = parts;
  if (name?.hidden === true || state?.hidden === true || isMoved(name) || isMoved(state)) return false;
  return (name?.spot ?? NATIVE_SPOTS.name) === (state?.spot ?? NATIVE_SPOTS.state);
}

function fallbackBeside(parts: TileArrange["parts"], flow: TileFlow): TileArrange["parts"] {
  if (STACKED.some((p) => parts[p] !== undefined) && !textsShareASpot(parts)) return parts;
  const out: TileArrange["parts"] = { ...arrangeFlowFallback(flow) };
  for (const part of ["bar", "button"] as const) if (parts[part] !== undefined) out[part] = parts[part];
  return out;
}

/**
 * The parts an app without `flow` draws for one: the same places and sizes as
 * near as it can. It has no stacks, so parts of one column take a row each in
 * the order they stand, leaning back to the row they came from; it does not
 * shrink, so an icon over or under words is held at its own size, and at 80%
 * with both of them. The note stays part of the value there.
 */
export function arrangeFlowFallback(flow: TileFlow): TileArrange["parts"] {
  const out: TileArrange["parts"] = {};
  const order = flow.order ?? [];
  // The texts as the key orders them, else the value over the name.
  const rank = (p: (typeof STACKED)[number]) => {
    const at = order.indexOf(p);
    return at >= 0 ? at : p === "icon" ? -1 : p === "state" ? 10 : 11;
  };
  const rows = "tmb";
  const standing: { part: (typeof STACKED)[number]; row: number; col: string }[] = [];
  for (const part of STACKED) {
    const entry = flow.parts[part];
    const read = normalizeArrangePart(entry);
    if (read !== undefined) out[part] = read;
    if (entry?.hidden === true || isMoved(entry)) continue;
    const spot = entry?.spot ?? NATIVE_SPOTS[part];
    standing.push({ part, row: rows.indexOf(spot[0]!), col: spot[1]! });
  }
  for (const col of ["l", "c", "r"]) {
    const column = standing.filter((p) => p.col === col).sort((a, b) => a.row - b.row || rank(a.part) - rank(b.part));
    const now = column.map((p) => p.row);
    for (let i = 1; i < now.length; i++) now[i] = Math.max(now[i]!, now[i - 1]! + 1);
    for (let i = now.length - 1; i >= 0; i--) now[i] = Math.min(now[i]!, i === now.length - 1 ? 2 : now[i + 1]! - 1);
    column.forEach((p, i) => {
      const entry = out[p.part] ?? {};
      if (now[i] !== p.row) {
        entry.spot = `${rows[now[i]!]!}${col}` as ArrangeSpot;
        entry.dy = p.row > now[i]! ? FALLBACK_LEAN : -FALLBACK_LEAN;
      }
      const most = column.length === 1 ? undefined : column.length === 2 ? 1 : ARRANGE_SCALE_RANGE[0];
      if (p.part === "icon" && most !== undefined && (entry.scale ?? 1) > most) {
        if (most === 1) delete entry.scale;
        else entry.scale = most;
      }
      if (Object.keys(entry).length > 0) out[p.part] = entry;
    });
  }
  return out;
}

// ── changing one part ────────────────────────────────────────────────────

/**
 * `arrange` with one part of its flow changed by `change` (which gets the
 * part's entry, `{}` when it has none). An arrangement without a flow gets
 * one from its parts, which read the same there. What an older app draws is
 * made again from the flow; the bar and the button stay as they are.
 */
export function withFlowPart(arrange: TileArrange | undefined, part: FlowPart, change: (entry: FlowEntry) => FlowEntry): TileArrange {
  const flow = arrangeFlowOf(arrange);
  const next = normalizeFlowEntry(change({ ...(flow.parts[part] ?? {}) }));
  const parts = { ...flow.parts };
  if (next === undefined) delete parts[part];
  else parts[part] = next;
  return withFlow(arrange, { ...flow, parts });
}

/** `arrange` with the order its parts stack in; undefined for the tile's
 * own. */
export function withFlowOrder(arrange: TileArrange | undefined, order: readonly FlowPart[] | undefined): TileArrange {
  const { parts } = arrangeFlowOf(arrange);
  return withFlow(arrange, order === undefined ? { parts } : { parts, order: [...order] });
}

/** `arrange` with this flow, and the parts an older app draws made from it. */
export function withFlow(arrange: TileArrange | undefined, flow: TileFlow): TileArrange {
  const read = normalizeTileFlow(flow) ?? { parts: {} };
  const parts = arrangeFlowFallback(read);
  for (const part of ["bar", "button"] as const) if (arrange?.parts[part] !== undefined) parts[part] = arrange.parts[part];
  return { v: 1, parts, flow: read };
}

/** The arrangement's flow, or its parts read as one. */
export function arrangeFlowOf(arrange: TileArrange | undefined): TileFlow {
  if (arrange?.flow !== undefined) return arrange.flow;
  const parts: TileFlow["parts"] = {};
  for (const part of STACKED) if (arrange?.parts[part] !== undefined) parts[part] = { ...arrange.parts[part] };
  return { parts };
}

/** `arrange` with one part's entry changed by `change` (which gets the
 * part's entry, `{}` when native), normalized: undefined once no part has a
 * change. An arrangement with a flow changes there (`withFlowPart`), all but
 * its bar and its button. */
export function withArrangePart(
  arrange: TileArrange | undefined,
  part: ArrangePart,
  change: (entry: ArrangePartEntry) => ArrangePartEntry,
): TileArrange | undefined {
  if (arrange?.flow !== undefined && part !== "bar" && part !== "button") return withFlowPart(arrange, part, change);
  const parts = { ...(arrange?.parts ?? {}) };
  const next = normalizeArrangePart(change({ ...(parts[part] ?? {}) }));
  if (next === undefined) delete parts[part];
  else parts[part] = next;
  return normalizeTileArrange({ v: 1, parts, ...(arrange?.flow === undefined ? {} : { flow: arrange.flow }) });
}

/** Whether the key hides the name and the state and keeps the icon. A tile
 * under 4 rows, which ignores the key in every other case, is then laid out as
 * only an icon, centred, and the key places the icon there. A key with a flow
 * needs no such case: it draws on a short tile. */
export function arrangeHidesText(arrange: TileArrange | undefined): boolean {
  return arrange?.flow === undefined && arrange?.parts.name?.hidden === true && arrange.parts.state?.hidden === true && arrange.parts.icon?.hidden !== true;
}

// ── placement ────────────────────────────────────────────────────────────

/** A name's text alignment in its box. */
export type ArrangeAlign = "leading" | "center" | "trailing";

/** Where a part is drawn once arranged. */
export interface ArrangedPart {
  rect: OneLookRect;
  /** The factor its font (text) or glyph box (icon) is drawn at. */
  scale: number;
  hidden: boolean;
}

export interface ArrangedName extends ArrangedPart {
  align: ArrangeAlign;
}

/** How far a part of `size` may go past the tile's edge, on an axis of `tile`
 * points cut in `cells`: one grid cell, and never more than half of itself, so
 * it never leaves the tile. */
export function arrangeOverhang(tile: number, cells: number, size: number): number {
  return Math.min(tile / cells, size / 2);
}

/**
 * Where a part lands (the plan's math, which the apps share):
 *
 * 1. Its scaled size: the native rect's width and height times `scale`. The
 *    name keeps its native width; only its height (its font) scales.
 * 2. With a spot, the scaled rect is anchored to the content box `content`:
 *    column l / c / r puts its left edge at the box's left, its centre on
 *    the box's centre, or its right edge at the box's right; row t / m / b
 *    puts its top at the box's top, its middle on the box's middle, or its
 *    bottom at the box's bottom. Without a spot it stays centred on the
 *    native rect's centre.
 * 3. Then it moves by (dx times the tile's width, dy times its height).
 * 4. The state's box then goes past the tile's edge at most by
 *    `arrangeOverhang`, and the name's box past its top and bottom, so text is
 *    cut but some of it shows. The name is free across, as its box is nearly
 *    the tile's width whatever the name's length. The icon, the bar and the
 *    button are not held: the tile's shape cuts what hangs over.
 * 5. Hidden parts are not drawn; nothing else moves.
 */
export function arrangePartRect(
  tile: OneLookSize,
  content: OneLookRect,
  native: OneLookRect,
  part: ArrangePart,
  entry: ArrangePartEntry | undefined,
): ArrangedPart {
  const scale = entry?.scale ?? 1;
  const width = part === "name" ? native.width : native.width * scale;
  const height = native.height * scale;
  let x: number;
  let y: number;
  const spot = entry?.spot;
  if (spot !== undefined) {
    const row = spot[0];
    const col = spot[1];
    x = col === "l" ? content.x : col === "c" ? content.x + content.width / 2 - width / 2 : content.x + content.width - width;
    y = row === "t" ? content.y : row === "m" ? content.y + content.height / 2 - height / 2 : content.y + content.height - height;
  } else {
    x = native.x + native.width / 2 - width / 2;
    y = native.y + native.height / 2 - height / 2;
  }
  x += (entry?.dx ?? 0) * tile.width;
  y += (entry?.dy ?? 0) * tile.height;
  const overX = arrangeOverhang(tile.width, ARRANGE_GRID.across, width);
  const overY = arrangeOverhang(tile.height, ARRANGE_GRID.down, height);
  if (part === "state") x = Math.max(-overX, Math.min(x, tile.width - width + overX));
  if (part === "state" || part === "name") y = Math.max(-overY, Math.min(y, tile.height - height + overY));
  return { rect: { x, y, width, height }, scale, hidden: entry?.hidden === true };
}

/** The name's alignment: with a spot, its column (left leading, centre
 * centred, right trailing); without one, the native alignment. */
export function arrangeNameAlign(entry: ArrangePartEntry | undefined, native: ArrangeAlign): ArrangeAlign {
  const col = entry?.spot?.[1];
  return col === "l" ? "leading" : col === "c" ? "center" : col === "r" ? "trailing" : native;
}

// ── One Look's centred layout ────────────────────────────────────────────

/** The centred layout's content box: the tile less its native inset at the
 * sides (`insetH`) and at the top and bottom (`insetV`). */
export function oneLookArrangeContent(layout: Pick<OneLookLayout, "size" | "insetH" | "insetV">): OneLookRect {
  const { width, height } = layout.size;
  return {
    x: layout.insetH,
    y: layout.insetV,
    width: Math.max(0, width - 2 * layout.insetH),
    height: Math.max(0, height - 2 * layout.insetV),
  };
}

/** Each part's native rect in the centred layout, for the parts it draws:
 * the glyph's box (the photo's too), the name's text block, the state's
 * box, the bar's track, the round button's circle. */
export function oneLookArrangeNative(layout: OneLookLayout): Partial<Record<ArrangePart, OneLookRect>> {
  const out: Partial<Record<ArrangePart, OneLookRect>> = {};
  if (layout.discRect.width > 0) out.icon = layout.discRect;
  if (layout.name.lines.length > 0) out.name = { x: layout.textOrigin.x, y: layout.textOrigin.y, width: layout.textWidth, height: layout.textHeight };
  if (layout.stateRect !== undefined) out.state = layout.stateRect;
  if (layout.barRect !== undefined) out.bar = layout.barRect;
  if (layout.accessoryRect !== undefined && oneLookAccessoryHasOwnAction(layout.accessory)) out.button = layout.accessoryRect;
  return out;
}

/** The parts of a tile as arranged, for the parts it draws. */
export interface OneLookArranged {
  icon?: ArrangedPart;
  name?: ArrangedName;
  state?: ArrangedPart;
  bar?: ArrangedPart;
  button?: ArrangedPart;
}

/**
 * A tile's parts placed by its arrangement, or undefined when nothing
 * moves: no arrangement, or a layout other than the centred one (a picture
 * filling the tile, a chart, a stacked or strip tile), whose key is ignored.
 * Only the parts the key lists are placed; the rest stay native. The
 * centred layout's name is centred natively.
 */
/**
 * The arranged icon moved, not resized, until its ink is inside the content
 * box (`OneLookArrange.heldIcon`, Fix 3, 2026-11-05: Jesse's Smart Plug
 * Dimmer put its box past the tile's right edge). The ink is the native ink
 * (`glyphInk`, else the whole box) scaled with the box about its centre,
 * keeping its offset from the box's centre. On each axis: an ink that fits
 * the box's span moves just enough to be inside it; a wider or taller one
 * is centred on the box.
 */
export function oneLookHeldIcon(placed: ArrangedPart, native: OneLookRect, nativeInk: OneLookRect | undefined, content: OneLookRect): ArrangedPart {
  if (!(native.width > 0 && native.height > 0 && content.width > 0 && content.height > 0)) return placed;
  const k = placed.rect.width / native.width;
  const ink0 = nativeInk ?? native;
  const inkW = ink0.width * k;
  const inkH = ink0.height * k;
  const mid = (r: OneLookRect) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
  const p = mid(placed.rect), n = mid(native), i = mid(ink0);
  const inkX = p.x + (i.x - n.x) * k - inkW / 2;
  const inkY = p.y + (i.y - n.y) * k - inkH / 2;
  const shift = (start: number, length: number, low: number, span: number): number => {
    if (length >= span) return low + (span - length) / 2 - start;
    if (start < low) return low - start;
    if (start + length > low + span) return low + span - (start + length);
    return 0;
  };
  const dx = shift(inkX, inkW, content.x, content.width);
  const dy = shift(inkY, inkH, content.y, content.height);
  if (dx === 0 && dy === 0) return placed;
  return { ...placed, rect: { ...placed.rect, x: placed.rect.x + dx, y: placed.rect.y + dy } };
}

export function oneLookArrangeLayout(layout: OneLookLayout, arrange: TileArrange | undefined): OneLookArranged | undefined {
  if (arrange === undefined || arrange.flow !== undefined || layout.mode !== "centred") return undefined;
  const content = oneLookArrangeContent(layout);
  const native = oneLookArrangeNative(layout);
  const out: OneLookArranged = {};
  for (const part of ARRANGE_PARTS) {
    const entry = arrange.parts[part];
    const rect = native[part];
    if (entry === undefined || rect === undefined) continue;
    let placed = arrangePartRect(layout.size, content, rect, part, entry);
    if (part === "icon") placed = oneLookHeldIcon(placed, rect, layout.glyphInk, content);
    if (part === "name") out.name = { ...placed, align: arrangeNameAlign(entry, "center") };
    else out[part] = placed;
  }
  return Object.keys(out).length === 0 ? undefined : out;
}
