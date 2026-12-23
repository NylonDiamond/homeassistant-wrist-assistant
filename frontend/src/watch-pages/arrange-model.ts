// What the Arrangement section's rows (`arrange-card.ts`) know about the tile they
// arrange, without drawing anything: the tile laid out on its page as One
// Look draws it, whether Free can place its parts (only the centred layout
// does) and the words for why not, and which kinds are offered the card at
// all. The shared fixtures' test lays its tiles out through here too, so the
// card and the fixtures read the same layout.

import type { HassEntityState } from "../ha-api.js";
import type { IconProvider } from "../renderer.js";
import { REFERENCE_CASE } from "../renderer.js";
import { phoneModelForScreenSize, phonePageLookOf, phonePagesLayout, phonePagesScreen, phoneTopRowTakesRoom } from "../phone-frame.js";
import type { SettingDevice } from "../watch-settings.js";
import type { WatchCatalog } from "./catalog.js";
import { sameWatchId } from "./edit.js";
import { type WatchPage, type WatchPageTile, isWatchRemovedTileKind, tileEntityId, tileKind, watchScreenPage } from "./model.js";
import { isWatchPhoneTileKind } from "./phone-tiles-model.js";
import {
  type WatchPagePreviewInput,
  phonePageShowsTitle,
  previewTileCellInset,
  watchPreviewLayout,
  watchPreviewSideInset,
  watchPreviewTopInset,
  watchTileOneLookModel,
} from "./preview.js";
import type { OneLookPreviewModel } from "./one-look/render.js";
import { type OneLookRect, type OneLookSize, oneLookAccessoryHasOwnAction } from "./one-look/layout.js";
import { oneLookCornerRadius, oneLookMetrics, oneLookZoomedRect } from "./one-look/metrics.js";
import {
  ARRANGE_OFFSET_RANGE,
  ARRANGE_PARTS,
  FLOW_PARTS,
  type ArrangePart,
  type ArrangeSpot,
  type FlowPart,
  type TileArrange,
  type TileFlow,
  arrangeFlowOf,
  encodeTileArrange,
  normalizeTileArrange,
  oneLookArrangeContent,
  oneLookArrangeNative,
  withArrangePart,
  withFlow,
} from "./one-look/arrange.js";
import { oneLookMeasurer } from "./one-look/measurer.js";
import { oneLookStateWidth } from "./one-look/text.js";
import { type OneLookTileFlow, flowInk } from "./one-look/tile-flow.js";
import { watchPlayerPlaces, watchStepPlaces } from "./tile-control-model.js";

/** What the card reads beside the tile: the page, the states, the symbols. */
export interface ArrangeFrameSource {
  page: WatchPage;
  pages: readonly WatchPage[];
  device: SettingDevice;
  states?: Record<string, HassEntityState>;
  icons?: IconProvider;
  catalog?: WatchCatalog;
  behavior?: Readonly<Record<string, unknown>>;
  /** Live states as they are, or each tile lit ("all-on", the default). */
  stateMode?: WatchPagePreviewInput["stateMode"];
}

/** A tile on its page as One Look draws it on `device`: the picture's input
 * (One Look, scale 1), the tile's grid cell and unit, and its model. */
export interface ArrangeFrame {
  input: WatchPagePreviewInput;
  cell: { width: number; height: number };
  unit: number;
  model: OneLookPreviewModel | undefined;
}

/**
 * The tile laid out as the stage lays it out (the reference watch, or the
 * default iPhone in the page look the behavior picks), with `tile` in place
 * of the stored one so a variant can be drawn at the same cell. Undefined
 * when the page does not hold the tile.
 */
export function arrangeFrame(source: ArrangeFrameSource, tile: WatchPageTile): ArrangeFrame | undefined {
  const phone = source.device === "iphone"
    ? phonePagesLayout(phoneModelForScreenSize(undefined), { look: phonePageLookOf(source.behavior), titleRow: phoneTopRowTakesRoom(source.behavior, phonePageShowsTitle(source.page)) })
    : undefined;
  const screen = phone === undefined ? REFERENCE_CASE.screen : phonePagesScreen(phone);
  // The device's own screen of the page: the tile's cell there, or none when
  // it is Off on that screen.
  const page = watchScreenPage(source.page, source.device);
  const input: WatchPagePreviewInput = {
    page, pages: source.pages, screen, scale: 1, oneLook: true, stateMode: source.stateMode ?? "all-on",
    ...(source.states === undefined ? {} : { states: source.states }),
    ...(source.icons === undefined ? {} : { icons: source.icons }),
    ...(source.catalog === undefined ? {} : { catalog: source.catalog }),
    ...(source.behavior === undefined ? {} : { behavior: source.behavior }),
    ...(phone === undefined ? {} : { phone }),
  };
  const layout = watchPreviewLayout(page, screen, { sideInset: watchPreviewSideInset(input), topInset: watchPreviewTopInset(input), flat: true });
  const placed = layout.tiles.find((t) => sameWatchId(t.tile.id, tile.id));
  if (placed === undefined || !(placed.width > 0 && placed.height > 0)) return undefined;
  const cell = { width: placed.width, height: placed.height };
  return { input, cell, unit: layout.unit, model: watchTileOneLookModel(tile, cell, input, layout.unit) };
}

/**
 * Why Free cannot place this tile's parts, or undefined when it can: only
 * the centred layout places them. The words name what the tile is drawn as.
 */
export function arrangeFreeBlock(model: OneLookPreviewModel | undefined): string | undefined {
  // A flow places its parts on any tile it draws on.
  if (model?.flow !== undefined) return undefined;
  const face = arrangeFaceBlock(model);
  if (face !== undefined || model === undefined) return face;
  if (model.layout.mode === "strip") return "On the watch, a tile under 4 rows keeps its parts in a row. Make it taller for more layouts.";
  if (model.layout.mode !== "centred") return "On the watch, a tile this small has few layouts. Make it bigger for more.";
  return undefined;
}

/** Why a tile's parts cannot move at any size: it has a face of its own. */
export function arrangeFaceBlock(model: OneLookPreviewModel | undefined): string | undefined {
  if (model === undefined) return "This tile keeps its own face, so its parts cannot move.";
  if (model.picture === "camera") return "The camera's picture fills this tile, so its parts cannot move.";
  if (model.picture === "artwork") return "The album art fills this tile, so its parts cannot move.";
  if (model.chart !== undefined) return "A chart tile keeps its own layout, so its parts cannot move.";
  return undefined;
}

/** Which of the icon, the name and the state a model draws, whatever its
 * layout's key then hides. */
function drawnParts(model: OneLookPreviewModel): readonly ArrangePart[] {
  return (["icon", "name", "state"] as const).filter((part) => arrangePartDrawn(model, part));
}

/** Whether a model draws a part now, wherever its layout's key puts it or
 * whether the key hides it. A bar needs a level to show: an off light has none. */
export function arrangePartDrawn(model: OneLookPreviewModel, part: ArrangePart): boolean {
  const layout = model.layout;
  if (model.flow !== undefined && part !== "bar" && part !== "button") return model.flow.layout.parts[part] !== undefined;
  if (part === "bar" && model.arrange?.bar?.hidden === true && model.flow !== undefined) return false;
  switch (part) {
    case "icon": return layout.discRect.width > 0;
    case "name": return layout.name.lines.length > 0;
    case "state": return layout.state !== undefined && !model.kind.stateHidden;
    case "bar": return layout.barRect !== undefined && model.barValue !== undefined;
    case "button": return layout.accessoryRect !== undefined && oneLookAccessoryHasOwnAction(layout.accessory);
  }
}

/** Whether a tile can have a part at all, so its row is worth showing: a bar
 * on a kind that keeps its room (an off light too), a button on a kind that
 * draws one. The other three are on every tile. */
export function arrangePartOffered(model: OneLookPreviewModel | undefined, part: ArrangePart): boolean {
  if (part === "bar") return model?.layout.barRect !== undefined;
  if (part === "button") return model !== undefined && arrangePartDrawn(model, "button");
  return true;
}

/**
 * What a resize took from a tile, in the words of the line under the bar, or
 * undefined when it took nothing. The tile is drawn from its size, so making
 * it bigger brings back all of it.
 */
export function arrangeResizeNote(before: OneLookPreviewModel | undefined, after: OneLookPreviewModel | undefined, arrange: TileArrange | undefined): string | undefined {
  if (before === undefined || after === undefined) return undefined;
  if (arrange !== undefined && before.layout.mode === "centred" && after.layout.mode !== "centred") {
    return "This tile is now too small for its layout on the watch, so it uses Standard. Make it bigger to bring the layout back.";
  }
  const left = drawnParts(after);
  const lost = drawnParts(before).filter((part) => !left.includes(part));
  if (lost.length === 0) return undefined;
  const words = lost.length === 1 ? lost[0]! : `${lost.slice(0, -1).join(", ")} and ${lost[lost.length - 1]!}`;
  return `This tile is now too small to show its ${words}. Make it bigger to bring ${lost.length === 1 ? "it" : "them"} back.`;
}

/**
 * The layout Custom starts from on a tile whose size gives it a layout of few
 * parts: it keeps what the tile draws now (the icon in the middle, the name at
 * the bottom, the state at the top left), and hides what the tile does not draw, so
 * nothing appears on a small tile that it has no room for. The eyes bring a
 * part back. Undefined for a tile that has its parts in the centred layout
 * already, or that keeps its own face.
 */
export function arrangeStartFor(model: OneLookPreviewModel | undefined): TileArrange | undefined {
  if (model === undefined || arrangeFaceBlock(model) !== undefined || model.layout.mode === "centred") return undefined;
  const drawn = drawnParts(model);
  if (drawn.length === 0) return undefined;
  // A tile with its parts in a row is thin: they start apart, as it drew them.
  const row = model.layout.mode === "strip";
  // A kind with a bar gets one in the centred layout, which this tile did not
  // draw: it stays hidden until its eye brings it back.
  const hasBar = !model.bar.fill && (model.kind.role.kind === "light" || model.kind.keepsBarRoom === true || model.kind.barLevel !== undefined);
  return normalizeTileArrange({
    v: 1,
    parts: {
      icon: drawn.includes("icon") ? { spot: row ? "ml" : "mc" } : { hidden: true },
      name: drawn.includes("name") ? (row ? { spot: "mr", scale: 0.8 } : { spot: "bc" }) : { hidden: true },
      state: drawn.includes("state") ? { spot: row ? "tr" : "tl" } : { hidden: true },
      ...(hasBar ? { bar: { hidden: true } } : {}),
    },
  });
}

/** A ready made layout: nothing but a stored `arrange` key, so the apps draw
 * it as they draw any arrangement. Standard is no key. */
export type ArrangeLook = "standard" | "icon" | "big" | "corners" | "text";

/** The looks in the order the card shows them. */
export const ARRANGE_LOOKS: readonly { id: ArrangeLook; label: string; arrange: TileArrange | undefined }[] = [
  { id: "standard", label: "Standard", arrange: undefined },
  // 125%, not the 150% limit: on a 6 by 4 watch tile the icon's box at 150%
  // is taller than the tile.
  { id: "icon", label: "Icon only", arrange: { v: 1, parts: { icon: { spot: "mc", scale: 1.25 }, name: { hidden: true }, state: { hidden: true } } } },
  { id: "big", label: "Big value", arrange: { v: 1, parts: { icon: { hidden: true }, state: { spot: "mc", scale: 1.5 } } } },
  { id: "corners", label: "Corners", arrange: { v: 1, parts: { icon: { spot: "tr", scale: 0.8 }, name: { spot: "bl" } } } },
  { id: "text", label: "Text only", arrange: { v: 1, parts: { icon: { hidden: true }, name: { spot: "mc" } } } },
];

/** Which look a stored arrangement is, or "custom" when it is none of them. */
export function arrangeLookOfKey(arrange: TileArrange | undefined): ArrangeLook | "custom" {
  const key = JSON.stringify(encodeTileArrange(arrange));
  return ARRANGE_LOOKS.find((l) => JSON.stringify(encodeTileArrange(l.arrange)) === key)?.id ?? "custom";
}

/** The kinds the card is offered for: every kind One Look draws with an
 * icon, a name and a state of its own (not a header, a spacer, a template,
 * a removed kind or a kind only the iPhone draws). */
export function arrangeOffered(tile: WatchPageTile): boolean {
  const kind = tileKind(tileEntityId(tile));
  return kind !== "divider" && kind !== "spacer" && kind !== "template" && kind !== "designer" && !isWatchRemovedTileKind(kind) && !isWatchPhoneTileKind(kind);
}

// ── the part being placed ───────────────────────────────────────────────
//
// The part picked is view state, kept in the page editor's `uiState` (it
// outlives a draw, not a watch switch), by tile: the card's Part row and its
// live tile read and write the same key.

/** Every `uiState` key the Arrange rows keep starts with this. */
export const ARRANGE_UI_KEY = "tile-settings:arrange";

const partKey = (tileId: string) => `${ARRANGE_UI_KEY}:part:${tileId.toUpperCase()}`;

/** The part being placed on a tile: Icon until another is picked. */
export function arrangePickedPart(uiState: ReadonlyMap<string, unknown>, tileId: string): ArrangePart {
  const v = uiState.get(partKey(tileId));
  return typeof v === "string" && (ARRANGE_PARTS as readonly string[]).includes(v) ? (v as ArrangePart) : "icon";
}

/** Pick the part to place on a tile. */
export function setArrangePickedPart(uiState: Map<string, unknown>, tileId: string, part: ArrangePart): void {
  uiState.set(partKey(tileId), part);
}

// ── the parts on the stage ───────────────────────────────────────────────

/** A part an editor can put a handle on: the note only in a flow. */
export type ArrangeStagePart = ArrangePart | FlowPart;

/** What a flow did with one part, for the editor's own words and moves. */
export interface ArrangeStageFlowPart {
  /** The place it stands at, its column on a short tile (`ml`, `mc`, `mr`). */
  spot: ArrangeSpot;
  /** What it is drawn at now, which is less than the key asks for on a tile
   * without the room. */
  scale: number;
  /** Placed by its own numbers, out of every stack. */
  free: boolean;
  /** Drawn bold, whether or not the key says so. */
  bold: boolean;
}

/** A flow on the stage. */
export interface ArrangeStageFlow {
  /** The tile has three places, not nine. */
  low: boolean;
  parts: Partial<Record<FlowPart, ArrangeStageFlowPart>>;
  /** The parts the tile has and its key shows, with no room for them. */
  dropped: readonly FlowPart[];
  /** Every part at the size the key asks for. */
  full: boolean;
  /** The tile has no flow yet: these are the places it draws its parts at on
   * its own, and what a first change starts from (`arrangeFlowStart`). */
  standard?: true;
  /** Two parts of which one was placed freely over the other, or over a
   * button of the tile, or undefined. */
  covers?: readonly [FlowPart, FlowPart | "button"];
}

/** Where a tile's parts are drawn in its cell, for the stage to outline and
 * grab them: in points, from the cell's top left. */
export interface ArrangeStageParts {
  /** The face's size inside the cell: what `dx` and `dy` are shares of. */
  size: OneLookSize;
  /** The face's corner radius, which the grid over it follows. */
  radius: number;
  /** How far the face sits in from the cell's edge on every side. */
  inset: number;
  /** Each part drawn now (not hidden, and one the tile has), where it is
   * drawn, from the face's top left: the glyph's ink, the name's text, the
   * state's box. */
  parts: Partial<Record<ArrangeStagePart, OneLookRect>>;
  /** The content box and the parts' native rects, which a drag places by.
   * With a flow the box is the room its spots stand in, and a native rect is
   * the part at scale 1 about its middle. */
  content: OneLookRect;
  native: Partial<Record<ArrangeStagePart, OneLookRect>>;
  /** Set for a tile drawn by its flow. */
  flow?: ArrangeStageFlow;
}

/** The name's box shrunk to its text, where its alignment puts the text. */
function nameTextBox(rect: OneLookRect, model: OneLookPreviewModel, device: "phone" | "watch"): OneLookRect {
  const { lines, size } = model.layout.name;
  const measure = oneLookMeasurer(device);
  const wide = Math.max(0, ...lines.map((line) => measure.width(line, size, "medium", false, 0)));
  if (!(wide > 0) || wide >= rect.width) return rect;
  const align = model.arrange?.name?.align ?? "center";
  const x = align === "leading" ? rect.x : align === "trailing" ? rect.x + rect.width - wide : rect.x + (rect.width - wide) / 2;
  return { ...rect, x, width: wide };
}

/** `rect`, the icon's box wherever it is placed, shrunk to where the glyph's
 * ink lands in that box. */
function inkBox(rect: OneLookRect, layout: OneLookPreviewModel["layout"]): OneLookRect {
  const box = layout.discRect;
  const ink = layout.glyphInk;
  if (ink === undefined || !(box.width > 0 && box.height > 0)) return rect;
  const across = rect.width / box.width;
  const down = rect.height / box.height;
  return { x: rect.x + (ink.x - box.x) * across, y: rect.y + (ink.y - box.y) * down, width: ink.width * across, height: ink.height * down };
}

/**
 * A tile's parts as the stage draws them at `cell` (points), or undefined
 * when Free cannot place them (`arrangeOffered`, `arrangeFreeBlock`): such a
 * tile never enters a part drag. A hidden part, and a part the tile does
 * not draw, is left out, so it is never grabbed.
 */
export function arrangeStageParts(tile: WatchPageTile, cell: { width: number; height: number }, input: WatchPagePreviewInput, unit: number): ArrangeStageParts | undefined {
  if (!arrangeOffered(tile)) return undefined;
  const model = watchTileOneLookModel(tile, cell, input, unit);
  if (model === undefined || arrangeFreeBlock(model) !== undefined) return undefined;
  const layout = model.layout;
  if (model.flow !== undefined) return flowStageParts(tile, cell, input, model, model.flow);
  const native = oneLookArrangeNative(layout);
  const parts: Partial<Record<ArrangePart, OneLookRect>> = {};
  for (const part of ARRANGE_PARTS) {
    const placed = model.arrange?.[part];
    if (placed?.hidden === true) continue;
    if (part === "icon" && model.icon === "" && model.photo === undefined) continue;
    if (part !== "icon" && !arrangePartDrawn(model, part)) continue;
    const rect = placed?.rect ?? native[part];
    if (rect === undefined || !(rect.width > 0 && rect.height > 0)) continue;
    // The icon's box is the glyph's ink, not the larger box it is fitted in,
    // whose lower edge runs through the name on a watch tile.
    parts[part] = part === "icon" && model.photo === undefined ? inkBox(rect, layout)
      : part === "name" ? nameTextBox(rect, model, input.phone === undefined ? "watch" : "phone")
      : rect;
  }
  // In the drawn tile's points: an iPhone tile is laid out as the watch at
  // its virtual size and drawn the zoom bigger (`OneLookZoom.scaled`).
  const z = model.zoom;
  const up = (r: OneLookRect): OneLookRect => oneLookZoomedRect(r, z);
  const mapped = <K extends string>(rects: Partial<Record<K, OneLookRect>>): Partial<Record<K, OneLookRect>> => {
    const out: Partial<Record<K, OneLookRect>> = {};
    for (const [k, r] of Object.entries(rects) as [K, OneLookRect | undefined][]) if (r !== undefined) out[k] = up(r);
    return out;
  };
  return {
    size: { width: layout.size.width * z, height: layout.size.height * z },
    radius: oneLookCornerRadius(oneLookMetrics(model.device), layout.size) * z,
    inset: previewTileCellInset(input, tile, cell.width, cell.height), parts: mapped(parts), content: up(oneLookArrangeContent(layout)), native: mapped(native),
  };
}


/**
 * The stage for an editor that writes a flow: every tile with parts has one,
 * at any size and with buttons of its own. A tile without a flow gives the
 * places it draws its parts at now, marked `standard`.
 * Undefined for a tile whose picture or chart is all of it.
 */
export function arrangeFlowStage(tile: WatchPageTile, cell: { width: number; height: number }, input: WatchPagePreviewInput, unit: number): (ArrangeStageParts & { flow: ArrangeStageFlow }) | undefined {
  if (!arrangeOffered(tile)) return undefined;
  const model = watchTileOneLookModel(tile, cell, input, unit);
  if (model === undefined) return undefined;
  if (model.flow !== undefined) return flowStageParts(tile, cell, input, model, model.flow);
  const bare = watchTileOneLookModel({ ...tile, arrange: { v: 1, parts: {}, flow: { parts: {} } } }, cell, input, unit);
  if (bare?.flow === undefined) return undefined;
  const stage = flowStageParts(tile, cell, input, bare, bare.flow);
  if (bare.flow.own !== undefined) {
    const own: ArrangeStageParts["parts"] = {};
    const said: ArrangeStageFlow["parts"] = {};
    for (const part of FLOW_PARTS) {
      const rect = bare.flow.own[part];
      if (rect === undefined) continue;
      own[part] = oneLookZoomedRect(rect, model.zoom);
      said[part] = { spot: bare.flow.input.spots[part], scale: 1, free: false, bold: part !== "icon" && flowDrawsBold(bare.flow, part) };
    }
    return { ...stage, parts: own, native: own, flow: { low: stage.flow.low, parts: said, dropped: [], full: true, standard: true } };
  }
  // A plain tile knows its own places; the note is in the value's line there.
  const own = model.layout.mode === "centred" ? arrangeStageParts(tile, cell, input, unit)?.parts ?? {} : rowParts(model, bare.flow, input.phone === undefined ? "watch" : "phone");
  const parts: ArrangeStageParts["parts"] = {};
  const said: ArrangeStageFlow["parts"] = {};
  for (const part of ["icon", "name", "state"] as const) {
    const rect = own[part];
    if (rect === undefined) continue;
    const asked = model.arrange?.[part];
    parts[part] = rect;
    said[part] = {
      spot: asked === undefined ? bare.flow.input.spots[part] : normalizeTileArrange(tile.arrange)?.parts[part]?.spot ?? bare.flow.input.spots[part],
      scale: asked?.scale ?? 1, free: false, bold: part !== "icon" && flowDrawsBold(bare.flow, part),
    };
  }
  for (const part of ["bar", "button"] as const) if (own[part] !== undefined) parts[part] = own[part];
  return { ...stage, parts, native: parts, flow: { low: stage.flow.low, parts: said, dropped: [], full: true, standard: true } };
}

/**
 * What a first change to a tile's layout is made on (`withFlowPart`): its
 * flow, or the old shape it holds read as one, or for a tile with neither
 * the parts it draws now, so a part it has no room for does not appear when
 * another one is moved.
 */
export function arrangeFlowStart(tile: WatchPageTile, cell: { width: number; height: number }, input: WatchPagePreviewInput, unit: number): TileArrange | undefined {
  const stored = normalizeTileArrange(tile.arrange);
  if (stored?.flow !== undefined) return stored;
  const model = watchTileOneLookModel(tile, cell, input, unit);
  const stage = arrangeFlowStage(tile, cell, input, unit);
  if (model === undefined || stage === undefined) return stored;
  const bare = watchTileOneLookModel({ ...tile, arrange: { v: 1, parts: {}, flow: { parts: {} } } }, cell, input, unit)?.flow;
  // An old shape this tile does not draw (short, or with buttons) says nothing.
  const live = model.arrange === undefined || bare?.own !== undefined ? undefined : stored;
  const parts: TileFlow["parts"] = { ...arrangeFlowOf(live).parts };
  if (bare !== undefined && live === undefined) {
    const tail = bare.face === "plain" ? model.layout.state?.parts : undefined;
    for (const part of FLOW_PARTS) {
      const drawn = part === "note" && bare.face === "plain" ? stage.parts.state !== undefined && tail?.kind === "number" && tail.tail !== undefined : stage.parts[part] !== undefined;
      if (!drawn && bare.input.parts[part] !== undefined) parts[part] = { hidden: true };
    }
    // Only an icon: it stands in the middle, on a short tile too.
    if (bare.input.low && stage.parts.icon !== undefined && stage.parts.name === undefined && stage.parts.state === undefined) parts.icon = { spot: "mc" };
  }
  const noBar = live === undefined && bare?.bar?.hidden === false && model.layout.barRect === undefined;
  return withFlow(noBar ? { v: 1, parts: { bar: { hidden: true } } } : live, { parts });
}

/** The icon, the name and the value of a tile that keeps them in a row or a
 * small stack: its text block's lines, one by one. */
function rowParts(model: OneLookPreviewModel, bare: OneLookTileFlow, device: "phone" | "watch"): Partial<Record<ArrangePart, OneLookRect>> {
  const { layout } = model;
  const native = oneLookArrangeNative(layout);
  const out: Partial<Record<ArrangePart, OneLookRect>> = {};
  const box = native.icon;
  if (box !== undefined && (model.icon !== "" || model.photo !== undefined)) {
    const symbol = bare.input.parts.icon;
    const ink = model.photo !== undefined || symbol === undefined ? box : flowInk(layout.glyphSize, symbol.width / symbol.height);
    out.icon = { x: box.x + (box.width - ink.width) / 2, y: box.y + (box.height - ink.height) / 2, width: ink.width, height: ink.height };
  }
  const { lines, size } = layout.name;
  const measure = oneLookMeasurer(device);
  const { x, y } = layout.textOrigin;
  const high = lines.length * layout.nameLineHeight;
  if (high > 0) out.name = { x, y, width: Math.min(layout.textWidth, Math.max(...lines.map((line) => measure.width(line, size, "semibold", false, 0)))), height: high };
  if (layout.state !== undefined && !model.kind.stateHidden) {
    out.state = layout.stateRect ?? { x, y: y + high, width: Math.min(layout.textWidth, oneLookStateWidth(layout.state, oneLookMetrics(model.device), measure)), height: layout.stateLineHeight };
  }
  if (native.bar !== undefined && model.barValue !== undefined) out.bar = native.bar;
  if (native.button !== undefined) out.button = native.button;
  for (const [part, rect] of Object.entries(out) as [ArrangePart, OneLookRect][]) out[part] = oneLookZoomedRect(rect, model.zoom);
  return out;
}

/** A flow's parts on the stage: every part it draws, on every tile it draws
 * on, with the bar and the round button of a plain one. */
function flowStageParts(tile: WatchPageTile, cell: { width: number; height: number }, input: WatchPagePreviewInput, model: OneLookPreviewModel, flow: OneLookTileFlow): ArrangeStageParts & { flow: ArrangeStageFlow } {
  const z = model.zoom;
  const up = (r: OneLookRect): OneLookRect => oneLookZoomedRect(r, z);
  const parts: ArrangeStageParts["parts"] = {};
  const native: ArrangeStageParts["native"] = {};
  const said: ArrangeStageFlow["parts"] = {};
  for (const part of FLOW_PARTS) {
    const placed = flow.layout.parts[part];
    if (placed === undefined) continue;
    const { rect, scale } = placed;
    parts[part] = up(rect);
    const width = rect.width / scale, height = rect.height / scale;
    native[part] = up({ x: rect.x + (rect.width - width) / 2, y: rect.y + (rect.height - height) / 2, width, height });
    said[part] = { spot: placed.spot, scale, free: placed.free, bold: part !== "icon" && flowDrawsBold(flow, part) };
  }
  for (const part of ["bar", "button"] as const) {
    const placed = model.arrange?.[part];
    if (placed === undefined || placed.hidden || !arrangePartDrawn(model, part)) continue;
    parts[part] = up(placed.rect);
    native[part] = up(placed.rect);
  }
  const { size } = model.layout;
  const covers = flowCovers(flow, model);
  return {
    size: { width: size.width * z, height: size.height * z },
    radius: oneLookCornerRadius(oneLookMetrics(model.device), size) * z,
    inset: previewTileCellInset(input, tile, cell.width, cell.height), parts, content: up(flow.input.content), native,
    flow: {
      low: flow.input.low, parts: said, dropped: flow.layout.dropped, full: flow.layout.full,
      ...(covers === undefined ? {} : { covers }),
    },
  };
}

function flowDrawsBold(flow: OneLookTileFlow, part: "name" | "state" | "note"): boolean {
  const text = flow.texts[part];
  if (text === undefined) return false;
  if (part === "state" && text.value !== undefined) return flow.valueBold ?? text.value.parts.kind === "number";
  return text.weight === "bold" || text.weight === "semibold";
}

/** The first two things of a flow that lie on each other, which only a part
 * placed freely can do. */
function flowCovers(flow: OneLookTileFlow, model: OneLookPreviewModel): readonly [FlowPart, FlowPart | "button"] | undefined {
  const placed = FLOW_PARTS.filter((part) => flow.layout.parts[part] !== undefined);
  const buttons = flowButtons(flow, model);
  const on = (a: OneLookRect, b: OneLookRect): boolean =>
    a.x + COVER < b.x + b.width && b.x + COVER < a.x + a.width && a.y + COVER < b.y + b.height && b.y + COVER < a.y + a.height;
  for (const [i, part] of placed.entries()) {
    const own = flow.layout.parts[part]!;
    if (own.free && buttons.some((b) => on(own.rect, b))) return [part, "button"];
    for (const other of placed.slice(i + 1)) {
      const its = flow.layout.parts[other]!;
      if ((own.free || its.free) && on(own.rect, its.rect)) return [part, other];
    }
  }
  return undefined;
}

/** How far two parts may run into each other before the editor says so. */
const COVER = 1.5;

function flowButtons(flow: OneLookTileFlow, model: OneLookPreviewModel): readonly OneLookRect[] {
  const { width, height } = model.layout.size;
  if (flow.face === "player") return watchPlayerPlaces(width, height).slots.map((s) => s.rect);
  if (flow.face === "steps") {
    const { up, down } = watchStepPlaces(width, height, false);
    return [up, down];
  }
  return flow.input.button === undefined ? [] : [flow.input.button];
}
