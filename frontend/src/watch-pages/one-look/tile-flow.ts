// What a tile gives the flow layout (`arrange-flow.ts`): its room, and each
// part at the size it has today, which is scale 1. A plain tile's sizes are
// the ones One Look draws it at without a key; a slider's, two buttons' and a
// player's are the ones their own faces use, and their parts take the room the
// buttons leave (`tile-control-model.ts`). Nothing here draws: `render.ts`
// draws the parts where this puts them.

import { type WatchControlRect, type WatchPlayerTarget, type WatchSliderTarget, type WatchStepTarget, watchPlayerPlaces, watchStepPlaces } from "../tile-control-model.js";
import { type ArrangePart, type ArrangeSpot, type ArrangedPart, type FlowEntry, type FlowPart, type TileArrange, arrangePartRect } from "./arrange.js";
import { type FlowInput, type FlowLayout, type FlowNatural, flowIsLow, flowLayout } from "./arrange-flow.js";
import {
  type OneLookLayout,
  type OneLookRect,
  type OneLookTileStyle,
  ONE_LOOK_GLYPH_INK_SHARE,
  ONE_LOOK_OLD_PLACE_INK_TRIM,
  ONE_LOOK_ONE_LINE_HEIGHT,
  ONE_LOOK_PILL_PAD_H,
  ONE_LOOK_PILL_PAD_V,
  ONE_LOOK_STRIP_ONE_LINE_HEIGHT,
  ONE_LOOK_TWO_LINE_HEIGHT,
  oneLookAccessoryHasOwnAction,
  oneLookAccessorySize,
  oneLookBarGap,
  oneLookBarHeight,
  oneLookBarSide,
  oneLookBarTop,
  oneLookCentredGlyphMin,
} from "./layout.js";
import { type OneLookDevice, type OneLookMetrics, oneLookMetrics, oneLookScaledText, oneLookUnitTextSize } from "./metrics.js";
import {
  ONE_LOOK_AMBER_DOT_EM,
  ONE_LOOK_FRACTION_SCALE,
  type OneLookTextDesign,
  type OneLookTextWeight,
  type StateFit,
  type StateLine,
  type TextMeasurer,
  graphemes,
  measureDesign,
  oneLookFigureRuns,
} from "./text.js";

/** A line of a control face's text is this many ems high. */
const CONTROL_LINE = 1.2;

/** One text of a flow, at scale 1. */
export interface FlowText {
  text: string;
  /** Its two lines, for where the layout has it on two. */
  two?: readonly [string, string];
  size: number;
  weight: OneLookTextWeight;
  design: OneLookTextDesign;
  /** A plain tile's value, a number with its unit or a word with its dot. */
  value?: StateFit;
}

/** A tile's flow, laid out. */
export interface OneLookTileFlow {
  /** Whose sizes and room it has. */
  face: "plain" | "slider" | "steps" | "player";
  input: FlowInput;
  layout: FlowLayout;
  texts: Partial<Record<Exclude<FlowPart, "icon">, FlowText>>;
  /** The side of the box the symbol is drawn in at scale 1; its ink is what
   * the layout places. */
  iconBox: number;
  /** The bar's and the round button's places on a plain tile. */
  bar?: ArrangedPart;
  button?: ArrangedPart;
  /** The key's Bold for a plain tile's value, whose number, unit and word
   * have a weight each without it. */
  valueBold?: boolean;
  /** A player's cover fills the tile: its key does not name the icon. */
  cover?: boolean;
  /** Where a face with buttons of its own draws its parts without a key, for
   * an editor to grab them there. */
  own?: Partial<Record<FlowPart, OneLookRect>>;
}

/** The box a symbol, or a plain tile's photo, is drawn in: round its ink. */
export function flowIconBox(flow: OneLookTileFlow): OneLookRect | undefined {
  const icon = flow.layout.parts.icon;
  if (icon === undefined) return undefined;
  const side = flow.iconBox * icon.scale;
  return { x: icon.rect.x + (icon.rect.width - side) / 2, y: icon.rect.y + (icon.rect.height - side) / 2, width: side, height: side };
}

/** A symbol's ink in a box, by its image's width over its height: the share
 * One Look places it by. */
export function flowInk(box: number, aspect: number): { width: number; height: number } {
  const side = box * ONE_LOOK_GLYPH_INK_SHARE * (1 - 2 * ONE_LOOK_OLD_PLACE_INK_TRIM);
  return { width: side * Math.min(1, aspect), height: side / Math.max(1, aspect) };
}

/** A whole picture fitted in a square. */
function fitted(side: number, aspect: number): { width: number; height: number } {
  return { width: side * Math.min(1, aspect), height: side / Math.max(1, aspect) };
}

/** The weight a text is drawn in: the key's Bold wins. */
function weightOf(entry: FlowEntry | undefined, own: OneLookTextWeight): OneLookTextWeight {
  return entry?.bold === undefined ? own : entry.bold ? "bold" : "regular";
}

/** The widest a level can be. */
const WIDEST: StateLine = { kind: "number", figure: "100", unit: "%" };

/** The value a tile's place is kept for: a level's "100%", so nothing moves
 * with it, a light that is off too. */
export function flowReservedState(state: StateLine, isLight: boolean): StateLine {
  if (state.kind === "none") return state;
  return isLight || (state.kind === "number" && state.unit === "%") ? WIDEST : state;
}

// ── a plain tile ─────────────────────────────────────────────────────────

/** An iPhone draws a tile over 1.8 times the size it is laid out at, so its
 * name may get smaller before it is cut: to 9 / 1.5 = 6 points here, 11 on the
 * screen. */
export const FLOW_ZOOMED_NAME = 1.5;

export interface PlainFlowTile {
  device: OneLookDevice;
  /** An iPhone draws it bigger than it is laid out here. */
  zoomed: boolean;
  size: { width: number; height: number };
  rowSpan: number;
  /** The tile's layout without a key (made with `flowReservedState`). */
  native: OneLookLayout;
  style: OneLookTileStyle;
  name: string;
  /** The value, a number's tail in it: the tail is the note. */
  state: StateLine;
  isLight: boolean;
  /** The tile keeps the brightness bar's room. */
  topBar: boolean;
  icon?: { aspect: number; photo?: "person" | "cutout" };
}

/** A name's or a note's two lines and their size, or undefined for one word:
 * broken between words where the wider line is narrowest, and at the later of
 * two such places, as One Look prefers the longer first line. */
export function flowTwoLines(text: string, size: number, width: (text: string) => number): { lines: readonly [string, string]; two: NonNullable<FlowNatural["two"]> } | undefined {
  const words = text.split(" ").filter((w) => w !== "");
  let best: { lines: readonly [string, string]; two: NonNullable<FlowNatural["two"]> } | undefined;
  for (let first = words.length - 1; first >= 1; first--) {
    const lines = [words.slice(0, first).join(" "), words.slice(first).join(" ")] as const;
    const wide = Math.max(width(lines[0]), width(lines[1]));
    if (best === undefined || wide < best.two.width - 0.01) best = { lines, two: { width: wide, height: 2 * size * ONE_LOOK_TWO_LINE_HEIGHT, first } };
  }
  return best;
}

function valueWidth(fit: StateFit, bold: boolean | undefined, m: OneLookMetrics, measurer: TextMeasurer): number {
  const p = fit.parts;
  if (p.kind === "word") return measurer.width(p.word, fit.size, bold === true ? "bold" : "regular", false, m.nameTracking) + (p.amber ? fit.size * ONE_LOOK_AMBER_DOT_EM : 0);
  const figure = oneLookFigureRuns(p.figure).reduce((sum, run) =>
    sum + measurer.width(run.text, run.small ? fit.size * ONE_LOOK_FRACTION_SCALE : fit.size, bold === false ? "regular" : "bold", true, m.nameTracking), 0);
  return figure + (p.unit === undefined ? 0 : measurer.width(p.unit, fit.unitSize, bold === false ? "regular" : "semibold", true, m.nameTracking));
}

function valueOf(state: StateLine, m: OneLookMetrics): StateFit | undefined {
  if (state.kind === "none") return undefined;
  const unitSize = oneLookUnitTextSize(m);
  if (state.kind === "word") {
    return { parts: { kind: "word", word: state.word, amber: state.amber === true }, size: m.wordSize, unitSize, tailSize: m.wordSize, lineHeight: m.wordSize * 1.2 };
  }
  const unit = state.unit === undefined ? undefined : (state.unitSpaced === true ? " " : "") + state.unit;
  return { parts: { kind: "number", figure: state.figure, ...(unit === undefined ? {} : { unit }) }, size: m.figureSize, unitSize, tailSize: m.wordSize, lineHeight: m.figureSize };
}

/** Where the note stands when its entry names no spot: with the value. */
function withValue(spots: Record<"icon" | "name" | "state", ArrangeSpot>, arrange: TileArrange): Record<FlowPart, ArrangeSpot> {
  return { ...spots, note: arrange.flow?.parts.state?.spot ?? spots.state };
}

/** Whether the key draws a part: named hidden, it does not. */
const shows = (arrange: TileArrange, part: FlowPart): boolean => arrange.flow?.parts[part]?.hidden !== true;
const kept = (arrange: TileArrange, part: FlowPart): boolean => arrange.flow?.parts[part]?.hidden === false;

export function plainTileFlow(tile: PlainFlowTile, arrange: TileArrange, measurer: TextMeasurer): OneLookTileFlow {
  const flow = arrange.flow!;
  const base = oneLookMetrics(tile.device);
  const nameSize = tile.style.nameSize ?? base.nameSize;
  const m = oneLookScaledText(base, 1, nameSize / base.nameSize, tile.style.stateScale, tile.style.stateSize);
  const { width: w, height: h } = tile.size;
  const low = flowIsLow(w, h, tile.rowSpan);
  const inset = Math.max(m.insetMin, Math.min(m.insetMax, Math.min(w, h) * m.insetK));
  const frame: OneLookRect = { x: inset, y: inset, width: Math.max(0, w - 2 * inset), height: Math.max(0, h - 2 * inset) };
  const padH = low ? Math.max(4, h * 0.12) : inset;
  const padV = low ? Math.min(inset / 2, h * 0.08) : inset;
  let top = padV, bottom = h - padV;

  // The bar and the round button stand where One Look has them, or where the
  // key's own `parts` put them, and the parts keep clear of both.
  const placed = (part: ArrangePart, rect: OneLookRect): ArrangedPart => arrangePartRect(tile.size, frame, rect, part, arrange.parts[part]);
  let bar: ArrangedPart | undefined;
  if (tile.topBar && !low) {
    const side = oneLookBarSide(tile.device);
    bar = placed("bar", { x: side, y: oneLookBarTop(tile.device), width: Math.max(0, w - 2 * side), height: oneLookBarHeight(tile.device) });
    if (!bar.hidden) {
      const gap = oneLookBarGap(tile.device);
      if (bar.rect.y + bar.rect.height / 2 < h / 2) top = Math.max(top, bar.rect.y + bar.rect.height + gap);
      else bottom = Math.min(bottom, bar.rect.y - gap);
    }
  }
  const content: OneLookRect = { x: padH, y: top, width: Math.max(0, w - 2 * padH), height: Math.max(0, bottom - top) };
  let button: ArrangedPart | undefined;
  const accessory = tile.native.accessory;
  if (accessory !== "none") {
    const size = oneLookAccessorySize(accessory, m, tile.style.accessoryScale);
    const rect = { x: w - padH - size.width, y: low ? (h - size.height) / 2 : top, ...size };
    button = oneLookAccessoryHasOwnAction(accessory) ? placed("button", rect) : { rect, scale: 1, hidden: false };
    // A short tile too narrow for both keeps its words.
    if (low && content.width - size.width < 36) button = { ...button, hidden: true };
  }

  const parts: Partial<Record<FlowPart, FlowNatural>> = {};
  const texts: OneLookTileFlow["texts"] = {};
  let iconBox = 0;
  if (tile.icon !== undefined && shows(arrange, "icon")) {
    const { aspect, photo } = tile.icon;
    const own = photo === undefined ? tile.native.glyphSize : tile.native.discRect.width;
    iconBox = own > 0 ? own : oneLookCentredGlyphMin(tile.device);
    const ink = photo === "person" ? { width: iconBox, height: iconBox }
      : photo === "cutout" ? fitted(iconBox * ONE_LOOK_GLYPH_INK_SHARE, aspect) : flowInk(iconBox, aspect);
    parts.icon = { ...ink, ...(photo !== undefined || kept(arrange, "icon") ? { keep: true } : {}) };
  }
  if (tile.name !== "" && shows(arrange, "name")) {
    const weight = weightOf(flow.parts.name, tile.style.nameWeight ?? (low ? "semibold" : "medium"));
    const design = tile.style.nameDesign;
    const width = (text: string) => measureDesign(measurer, text, m.nameSize, weight, design, m.nameTracking);
    const broken = flowTwoLines(tile.name, m.nameSize, width);
    texts.name = { text: tile.name, size: m.nameSize, weight, design, ...(broken === undefined ? {} : { two: broken.lines }) };
    parts.name = {
      width: width(tile.name),
      height: m.nameSize * (low ? ONE_LOOK_STRIP_ONE_LINE_HEIGHT : ONE_LOOK_ONE_LINE_HEIGHT),
      size: m.nameSize * (tile.zoomed ? FLOW_ZOOMED_NAME : 1),
      ...(broken === undefined ? {} : { two: broken.two }),
    };
  }
  let line = tile.state;
  const bold = flow.parts.state?.bold;
  let value = valueOf(line, m);
  if (value !== undefined && line.kind === "word" && line.short !== undefined && valueWidth(value, bold, m, measurer) > content.width) {
    line = { ...line, word: line.short };
    value = valueOf(line, m);
  }
  if (value !== undefined && shows(arrange, "state")) {
    const widest = flowReservedState(line, tile.isLight);
    const most = widest === line ? undefined : valueOf(widest, m);
    const pill = tile.style.statePill;
    const padW = pill ? 2 * Math.round(m.wordSize * ONE_LOOK_PILL_PAD_H) : 0, padT = pill ? 2 * Math.round(m.wordSize * ONE_LOOK_PILL_PAD_V) : 0;
    texts.state = { text: "", size: value.size, weight: "regular", design: "standard", value };
    parts.state = {
      width: valueWidth(value, bold, m, measurer) + padW,
      height: Math.max(value.lineHeight, most?.lineHeight ?? 0) + padT, size: value.size,
      ...(most === undefined ? {} : { reserve: valueWidth(most, bold, m, measurer) + padW }),
    };
  }
  if (line.kind === "number" && line.tail !== undefined && shows(arrange, "note")) {
    const weight = weightOf(flow.parts.note, "regular");
    const width = (text: string) => measurer.width(text, m.wordSize, weight, false, m.nameTracking);
    const broken = flowTwoLines(line.tail, m.wordSize, width);
    texts.note = { text: line.tail, size: m.wordSize, weight, design: "standard", ...(broken === undefined ? {} : { two: broken.lines }) };
    parts.note = {
      width: width(line.tail), height: m.wordSize * 1.2, size: m.wordSize, ...(broken === undefined ? {} : { two: broken.two }),
      ...(kept(arrange, "note") ? { keep: true } : {}),
    };
  }
  const input: FlowInput = {
    tile: tile.size, content, frame, low, parts,
    ...(button === undefined || button.hidden ? {} : { button: button.rect }),
    spots: withValue(low ? { icon: "ml", name: "ml", state: "ml" } : { icon: "mc", name: "bc", state: "tl" }, arrange),
    order: low ? ["name", "state", "note"] : ["state", "name", "note"],
  };
  return {
    face: "plain", input, layout: flowLayout(input, flow), texts, iconBox,
    ...(bar === undefined ? { bar: { rect: { x: 0, y: 0, width: 0, height: 0 }, scale: 1, hidden: true } } : { bar }),
    ...(button === undefined ? {} : { button }),
    ...(bold === undefined ? {} : { valueBold: bold }),
  };
}

// ── a tile with buttons of its own ───────────────────────────────────────

/** What a control face needs of its tile. */
export interface ControlFlowTile {
  size: { width: number; height: number };
  rowSpan: number;
  style: OneLookTileStyle;
  device: OneLookDevice;
  name: string;
  /** The symbol it draws, "" for none, and its aspect. */
  symbol: string;
  aspect: number;
}

interface ControlFace {
  face: OneLookTileFlow["face"];
  content: OneLookRect;
  low: boolean;
  button?: WatchControlRect;
  spots: Record<"icon" | "name" | "state", ArrangeSpot>;
  order: readonly FlowPart[];
  icon?: { box: number; ink: { width: number; height: number } };
  name?: FlowLine;
  state?: FlowLine;
  note?: FlowLine;
  /** The widest the value gets, for a level. */
  widest?: string;
  cover?: boolean;
  /** Its name changes with what plays, so nothing gives way for it. */
  still?: boolean;
  /** The parts where the face has them without a key, and the lines of its
   * words there, from top to bottom. */
  own: { icon?: OneLookRect; words: OwnWords };
}

/** A face's lines of words without a key: in a box, from its middle or its
 * foot, a line of one part, or of a value and its note side by side. */
interface OwnWords {
  box: OneLookRect;
  centred: boolean;
  foot: boolean;
  lines: readonly { part: Exclude<FlowPart, "icon">; text: string; size: number; weight: OneLookTextWeight; height?: number; note?: { text: string; size: number } }[];
}

interface FlowLine { text: string; size: number; weight: OneLookTextWeight }

/** The rects of a face's own words, as the browser stacks its lines. */
function ownWords(words: OwnWords, width: (text: string, size: number, weight: OneLookTextWeight) => number): Partial<Record<FlowPart, OneLookRect>> {
  const { box, centred, foot } = words;
  const lines = words.lines.filter((l) => l.text !== "").map((l) => ({ ...l, height: l.height ?? l.size * CONTROL_LINE }));
  let y = foot ? box.y + box.height : box.y + box.height / 2;
  y -= lines.reduce((sum, l) => sum + l.height, 0) / (foot ? 1 : 2);
  const out: Partial<Record<FlowPart, OneLookRect>> = {};
  for (const line of lines) {
    const main = width(line.text, line.size, line.weight);
    const note = line.note === undefined ? 0 : width(line.note.text, line.note.size, "medium");
    const all = Math.min(box.width, main + (line.note === undefined ? 0 : STEP_NOTE_GAP + note));
    const x = centred ? box.x + (box.width - all) / 2 : box.x;
    out[line.part] = { x, y, width: Math.min(all, main), height: line.height };
    if (line.note !== undefined) out.note = { x: x + main + STEP_NOTE_GAP, y, width: Math.max(0, all - main - STEP_NOTE_GAP), height: line.height };
    y += line.height;
  }
  return out;
}

function controlFlow(tile: ControlFlowTile, face: ControlFace, arrange: TileArrange, measurer: TextMeasurer): OneLookTileFlow {
  const flow = arrange.flow!;
  const m = oneLookMetrics(tile.device);
  const { width: w, height: h } = tile.size;
  const inset = Math.max(m.insetMin, Math.min(m.insetMax, Math.min(w, h) * m.insetK));
  const parts: Partial<Record<FlowPart, FlowNatural>> = {};
  const texts: OneLookTileFlow["texts"] = {};
  if (face.icon !== undefined && shows(arrange, "icon")) parts.icon = { ...face.icon.ink, ...(kept(arrange, "icon") ? { keep: true } : {}) };
  for (const part of ["name", "state", "note"] as const) {
    const line = face[part];
    if (line === undefined || line.text === "" || !shows(arrange, part)) continue;
    const weight = weightOf(flow.parts[part], part === "name" ? tile.style.nameWeight ?? line.weight : line.weight);
    const design = part === "name" ? tile.style.nameDesign : "standard";
    const width = (text: string) => measureDesign(measurer, text, line.size, weight, design, m.nameTracking);
    const broken = part === "state" ? undefined : flowTwoLines(line.text, line.size, width);
    texts[part] = { text: line.text, size: line.size, weight, design, ...(broken === undefined ? {} : { two: broken.lines }) };
    parts[part] = {
      width: width(line.text), height: line.size * CONTROL_LINE, size: line.size,
      ...(part === "state" && face.widest !== undefined ? { reserve: width(face.widest) } : {}),
      ...(kept(arrange, part) ? { keep: true } : {}), ...(broken === undefined ? {} : { two: broken.two }),
    };
  }
  const input: FlowInput = {
    tile: tile.size, content: face.content, low: face.low, parts,
    frame: { x: inset, y: inset, width: Math.max(0, w - 2 * inset), height: Math.max(0, h - 2 * inset) },
    ...(face.button === undefined ? {} : { button: face.button }), ...(face.still === true && face.low ? { still: true } : {}),
    spots: withValue(face.spots, arrange), order: face.order,
  };
  const own = {
    ...(face.own.icon === undefined ? {} : { icon: face.own.icon }),
    ...ownWords(face.own.words, (text, size, weight) => measureDesign(measurer, text, size, weight, "standard", 0)),
  };
  return { face: face.face, input, layout: flowLayout(input, flow), texts, iconBox: face.icon?.box ?? 0, own, ...(face.cover === true ? { cover: true } : {}) };
}

/** The sizes a slider tile draws its icon, value and name at, and its play
 * button. */
export function sliderSizes(w: number, h: number): { icon: number; value: number; name: number; button: WatchControlRect } {
  const side = Math.min(w, h);
  const disc = Math.min(24, Math.max(14, side * 0.27));
  return { icon: side * 0.22 * 1.35, value: Math.min(13, Math.max(9, side * 0.21)), name: 9, button: { x: w - side * 0.08 - disc, y: side * 0.08, width: disc, height: disc } };
}

/** What a slider tile draws without a key, and where. */
function sliderOwn(tile: ControlFlowTile, target: WatchSliderTarget, photo: number | undefined) {
  const { width: w, height: h } = tile.size;
  const sizes = sliderSizes(w, h);
  const ink = photo !== undefined ? fitted(sizes.icon, photo) : flowInk(sizes.icon, tile.aspect);
  const mid = h * (photo !== undefined ? 0.1 : 0.08) + sizes.icon / 2;
  const value = { text: target.words, size: sizes.value, weight: target.level > 0 ? "semibold" as const : "regular" as const };
  const own: ControlFace["own"] = {
    ...(photo === undefined && tile.symbol === "" ? {} : { icon: { x: (w - ink.width) / 2, y: mid - ink.height / 2, ...ink } }),
    words: {
      box: { x: w * 0.06, y: 0, width: w * 0.88, height: h * 0.92 }, centred: true, foot: true,
      lines: [{ part: "state", ...value }, { part: "name", text: tile.name, size: sizes.name, weight: "medium", height: sizes.name * 1.25 }],
    },
  };
  return { sizes, ink, value, own };
}

/** The boxes a slider tile without a key draws its parts in. */
export function sliderOwnRects(tile: ControlFlowTile, target: WatchSliderTarget, photo: number | undefined, measurer: TextMeasurer): Partial<Record<FlowPart, OneLookRect>> {
  const { own } = sliderOwn(tile, target, photo);
  return { ...(own.icon === undefined ? {} : { icon: own.icon }), ...ownWords(own.words, (text, size, weight) => measureDesign(measurer, text, size, weight, "standard", 0)) };
}

export function sliderFlow(tile: ControlFlowTile, target: WatchSliderTarget, photo: number | undefined, arrange: TileArrange, measurer: TextMeasurer): OneLookTileFlow {
  const { width: w, height: h } = tile.size;
  const { sizes, ink, value, own } = sliderOwn(tile, target, photo);
  return controlFlow(tile, {
    face: "slider", own,
    content: { x: w * 0.06, y: h * 0.08, width: w * 0.88, height: h * 0.84 },
    low: flowIsLow(w, h, tile.rowSpan),
    ...(target.playing === undefined ? {} : { button: sizes.button }),
    spots: { icon: "tc", name: "bc", state: "bc" }, order: ["state", "name", "note"],
    ...(photo === undefined && tile.symbol === "" ? {} : { icon: { box: sizes.icon, ink } }),
    state: value, widest: "100%",
    name: { text: tile.name, size: sizes.name, weight: "medium" },
  }, arrange, measurer);
}

/** The sizes two buttons leave their value, its note and the name, and the
 * icon where the face draws one. */
export function stepSizes(box: WatchControlRect, stack: boolean): { value: number; name: number; icon: number; showsIcon: boolean } {
  return {
    value: Math.min(24, Math.max(9.5, box.height * (stack ? 0.36 : 0.42))),
    name: Math.min(11, Math.max(8, box.height * 0.26)),
    icon: Math.min(24, box.height * 0.5),
    showsIcon: !stack && box.width >= 78,
  };
}

/** Between the value of two buttons and the note beside it. */
const STEP_NOTE_GAP = 4;

/** The size a line is drawn at so it fits its room, no smaller than `least`
 * of what it asks (`minimumScaleFactor`): a wide letter is about 0.58 of the
 * size. */
export const fittedSize = (words: string, size: number, room: number, least: number): number =>
  size * Math.max(least, Math.min(1, room / Math.max(1, [...words].length * size * 0.58)));

/** What two buttons' face writes without a key: the icon's side and the
 * words' shift past it, the note beside the value where both are read, the
 * share of its size the value takes, and the line under it. */
export function stepWords(target: WatchStepTarget, box: WatchControlRect, height: number, sizes: ReturnType<typeof stepSizes>, label: string, hasIcon: boolean): {
  icon: number; shift: number; room: number; shows: string | undefined; fit: number; under: { text: string; size: number } | undefined;
} {
  const { value, name } = sizes;
  const icon = sizes.showsIcon && hasIcon ? sizes.icon : 0;
  const shift = icon === 0 ? 0 : icon + height * 0.1;
  const room = Math.max(0, box.width - shift);
  // The value is never cut for the note: down to 0.8 beside it, else the
  // note goes after the name, else nowhere.
  const fitOf = (note: string) => fittedSize(target.value + note.slice(0, Math.ceil(note.length * name / value) + 1), value, room, 0.6) / value;
  const shows = target.note !== undefined && box.width >= 78 && fitOf(target.note) >= 0.8 ? target.note : undefined;
  const both = `${label} · ${target.note ?? ""}`;
  const bothSize = fittedSize(both, name, room, 0.6);
  const under = label === "" || box.height < (value + name) * 1.2 - 2 ? undefined
    : target.note !== undefined && shows === undefined && bothSize >= name * 0.8 ? { text: both, size: bothSize } : { text: label, size: name };
  return { icon, shift, room, shows, fit: fitOf(shows ?? ""), under };
}

export function stepsFlow(tile: ControlFlowTile, target: WatchStepTarget, arrange: TileArrange, measurer: TextMeasurer): OneLookTileFlow {
  const { width: w, height: h } = tile.size;
  const places = watchStepPlaces(w, h, target.isNumber);
  const stack = places.arrange === "stack";
  const sizes = stepSizes(places.words, stack);
  const pad = places.arrange === "side" ? h * 0.08 : 0;
  const words = places.words;
  const col = stack ? "mc" : "ml";
  const said = stepWords(target, words, h, sizes, tile.name, tile.symbol !== "");
  const ink = flowInk(said.icon, tile.aspect);
  const own: ControlFace["own"] = {
    ...(said.icon === 0 ? {} : { icon: { x: words.x + (said.icon - ink.width) / 2, y: words.y + (words.height - ink.height) / 2, ...ink } }),
    words: {
      box: { ...words, x: words.x + said.shift, width: said.room }, centred: stack, foot: false,
      lines: [
        { part: "state", text: target.value, size: sizes.value * said.fit, weight: "semibold", ...(said.shows === undefined ? {} : { note: { text: said.shows, size: sizes.name * said.fit } }) },
        ...(said.under === undefined ? [] : [{ part: "name" as const, ...said.under, weight: "medium" as const }]),
      ],
    },
  };
  return controlFlow(tile, {
    face: "steps", own,
    content: { x: words.x, y: words.y + pad, width: words.width, height: Math.max(0, words.height - 2 * pad) },
    low: places.arrange === "side" || flowIsLow(words.width, words.height, (tile.rowSpan * words.height) / Math.max(1, h)),
    spots: { icon: col, name: col, state: col }, order: ["state", "name", "note"],
    // A narrow or tall one draws no icon until its key asks for it.
    ...(tile.symbol === "" || (!sizes.showsIcon && arrange.flow!.parts.icon === undefined) ? {} : { icon: { box: sizes.icon, ink: flowInk(sizes.icon, tile.aspect) } }),
    state: { text: target.value, size: sizes.value, weight: "semibold" },
    ...(target.note === undefined ? {} : { note: { text: target.note, size: sizes.name, weight: "medium" } }),
    name: { text: tile.name, size: sizes.name, weight: "medium" },
  }, arrange, measurer);
}

/** The sizes a player tile draws its title, the line under it, and with no
 * cover its symbol on a tall one. */
export function playerSizes(w: number, h: number, big: boolean, words: WatchControlRect): { title: number; line: number; symbol: number } {
  const title = big ? Math.min(15, Math.max(9.5, w * 0.085)) : Math.min(14, Math.max(9, h * 0.31));
  return { title, line: Math.max(7.5, title * 0.76), symbol: Math.max(10, Math.min(words.y * 0.6, w * 0.34)) };
}

export function playerFlow(tile: ControlFlowTile, target: WatchPlayerTarget, arrange: TileArrange, measurer: TextMeasurer): OneLookTileFlow {
  const { width: w, height: h } = tile.size;
  const places = watchPlayerPlaces(w, h);
  const big = places.arrange === "big";
  const sizes = playerSizes(w, h, big, places.words);
  const end = places.words.y + places.words.height;
  const pad = Math.min(w, h) * 0.07;
  const content: OneLookRect = big
    ? { x: places.words.x, y: pad, width: places.words.width, height: Math.max(0, end - pad) }
    : { x: places.art.x, y: places.art.y, width: Math.max(0, places.words.x + places.words.width - places.art.x), height: places.art.height };
  // The cover fills a tall player until its key moves or sizes it: then it
  // is a part like any other.
  const cover = big && target.art !== undefined && arrange.flow!.parts.icon === undefined;
  const art = big ? Math.min(content.height * 0.55, content.width * 0.6) : places.art.width;
  const icon = cover ? undefined
    : !big || target.art !== undefined ? { box: art, ink: { width: art, height: art } } : { box: sizes.symbol, ink: flowInk(sizes.symbol, tile.aspect) };
  const symbolInk = flowInk(sizes.symbol, tile.aspect);
  const own: ControlFace["own"] = {
    ...(!big ? { icon: places.art } : target.art !== undefined || places.words.y <= 12 ? {}
      : { icon: { x: (w - symbolInk.width) / 2, y: (places.words.y - symbolInk.height) / 2, ...symbolInk } }),
    words: {
      box: places.words, centred: big, foot: big,
      lines: [
        { part: "name", text: target.title, size: fittedSize(target.title, sizes.title, places.words.width, 0.85), weight: "semibold" },
        { part: "state", text: target.line, size: fittedSize(target.line, sizes.line, places.words.width, 0.85), weight: "medium" },
      ],
    },
  };
  return controlFlow(tile, {
    face: "player", content, own, still: true,
    low: !big || flowIsLow(content.width, content.height, (tile.rowSpan * content.height) / Math.max(1, h)),
    spots: big ? { icon: "mc", name: "bc", state: "bc" } : { icon: "ml", name: "ml", state: "ml" }, order: ["name", "state", "note"],
    ...(icon === undefined ? {} : { icon }), ...(cover ? { cover: true } : {}),
    name: { text: target.title, size: sizes.title, weight: "semibold" },
    state: { text: target.line, size: sizes.line, weight: "medium" },
  }, arrange, measurer);
}

/** `text` cut at its end to `room`, with the dots. */
export function flowCut(text: string, room: number, width: (text: string) => number): string {
  if (width(text) <= room) return text;
  const chars = graphemes(text);
  while (chars.length > 1 && width(`${chars.join("").trimEnd()}…`) > room) chars.pop();
  return `${chars.join("").trimEnd()}…`;
}
