// Moving the parts of the selected tile on the Look card's big tile
// (`arrange-card.ts`): what a drag, the corner dot, an arrow key and Delete do
// and what they write. The pointer itself is the page editor's
// (`editor-gestures.ts`), which hands every step to the `PartDrag` made here.
//
// While a part is held the page's tile and the big tile draw what letting go
// would leave, through the same edit the drop makes (`tryTileEdit`), so what is
// seen is what is written. Every edit is one commit of the tile key `arrange`,
// one undo step, on whatever level the settings write.

import { type TemplateResult, html, nothing, render } from "lit";
import { type ArrangeStagePart, arrangePickedPart, setArrangePickedPart } from "./arrange-model.js";
import { type ArrangeBenchTile, type ExtraPart, drawnWith, isFlowPart, partWords } from "./arrange-bench.js";
import { FLOW_EXACT, FLOW_NO_ROOM, FLOW_OUT, FLOW_STAYS, type FlowAim, type FlowHold, type FlowStep, flowAim, flowIsLoose, flowPut, flowStep, snappedArrangePart } from "./arrange-snap.js";
import type { TileSettingsHost } from "./editor-host.js";
import { type ArrangeSpot, type FlowPart, type TileArrange, withArrangePart } from "./one-look/arrange.js";
import { endTileTry, tryTileEdit } from "./picture-choice.js";
import { renderWatchTileFace } from "./preview.js";
import { commit } from "./tile-settings.js";
import { setWatchTileArrange } from "./tile-settings-model.js";
import type { WatchPagesDocument } from "./model.js";

/** What a drag shows beside the pointer. */
export interface PartCarry {
  /** The part alone, as it is drawn, which the pointer carries. */
  copy?: { node: Node; width: number; height: number; grab: { x: number; y: number } };
}

/** One press on a part of the big tile. The gestures call `to` with every move
 * once it is a drag, then one of `drop` and `cancel`; `tap` when it never was
 * one. Points are the window's. */
export interface PartDrag {
  readonly part: ArrangeStagePart;
  readonly carry: PartCarry;
  /** Whether Option means anything to it. */
  readonly takesFree: boolean;
  /** Follow the pointer, and say what letting go does. */
  to(at: { x: number; y: number }, free: boolean): string;
  drop(): void;
  cancel(): void;
  tap(): void;
}

/** The place a drag aims at now, for the big tile's dashed places. */
export interface PartAiming {
  part: ArrangeStagePart;
  /** Which places there are: none for the exact place. */
  zones: boolean;
  spot?: ArrangeSpot;
  /** There is no room at it. */
  bad?: boolean;
}
const AIMING_KEY = "tile-settings:arrange:aiming";
/** While the corner dot is held: the size it asks for, which the bar shows. */
const SIZING_KEY = "tile-settings:arrange:sizing";
export const arrangeSizing = (uiState: ReadonlyMap<string, unknown>): number | undefined => uiState.get(SIZING_KEY) as number | undefined;
export const arrangeAiming = (uiState: ReadonlyMap<string, unknown>): PartAiming | undefined => uiState.get(AIMING_KEY) as PartAiming | undefined;

// ── writing ──────────────────────────────────────────────────────────────

/** Every picked tile takes the same layout: the one made on the tile in hand. */
const withLayout = (host: TileSettingsHost, next: TileArrange | undefined) => (d: WatchPagesDocument) => setWatchTileArrange(d, host.pageId, host.tileId, next);

/** Write a layout: one undo step, or while a slider runs one for all of it. */
export function writeArrange(host: TileSettingsHost, setting: string, next: TileArrange | undefined, typing = false): void {
  endTileTry(host);
  if (!typing) host.endCoalesce();
  host.parts?.glide();
  commit(host, `arrange:${setting}`, withLayout(host, next), { typing });
}

/** Draw a layout without writing it. */
export function tryArrange(host: TileSettingsHost, next: TileArrange | undefined, label?: string): void {
  host.parts?.glide();
  tryTileEdit(host, withLayout(host, next), label);
  // The same layout again is no new try, but what is said about it may be.
  host.requestUpdate();
}

export function pickPart(host: TileSettingsHost, part: ArrangeStagePart | undefined): void {
  if (arrangePickedPart(host.uiState, host.tileId) === part) return;
  setArrangePickedPart(host.uiState, host.tileId, part);
  host.endCoalesce();
  host.requestUpdate();
}

/** Take a part off the tile. It waits beside it. */
export function hidePart(host: TileSettingsHost, bench: ArrangeBenchTile, part: ArrangeStagePart): boolean {
  const next = bench.without(part);
  if (next === undefined) return false;
  setArrangePickedPart(host.uiState, host.tileId, undefined);
  writeArrange(host, "hide", next);
  host.parts?.focus({ waiting: part });
  return true;
}

/** Put a waiting part back on the tile, or say there is no room. */
export function showPart(host: TileSettingsHost, bench: ArrangeBenchTile, part: ArrangeStagePart): void {
  const next = bench.back(part);
  if (next === undefined) {
    host.parts?.toast(`No room for ${partWords(bench.draw.tile, part)}. Make the tile bigger or hide another part.`);
    return;
  }
  setArrangePickedPart(host.uiState, host.tileId, part);
  writeArrange(host, "show", next);
  host.parts?.focus({ part });
}

// ── the keys ─────────────────────────────────────────────────────────────

const STEPS: Readonly<Record<string, FlowStep>> = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };

/**
 * A key pressed on the big tile or its bar: an arrow moves the picked part one
 * place on (a part placed freely one point, ten with Shift), Delete hides it,
 * Escape lets it go. True when it was one of these, whatever came of it, so
 * nothing else moves the tile by it.
 */
export function partKey(host: TileSettingsHost, bench: ArrangeBenchTile, key: string, shift: boolean): boolean {
  const part = arrangePickedPart(host.uiState, host.tileId);
  if (part === undefined || !bench.shown.includes(part)) return false;
  if (key === "Escape") {
    pickPart(host, undefined);
    host.parts?.focus({ tile: true });
    return true;
  }
  if (host.busy) return key in STEPS || key === "Delete" || key === "Backspace";
  if (key === "Delete" || key === "Backspace") {
    hidePart(host, bench, part);
    return true;
  }
  const step = STEPS[key];
  if (step === undefined) return false;
  if (!isFlowPart(part)) {
    const next = stepExtra(bench, part, step, shift ? 10 : 1);
    if (next !== undefined) writeArrange(host, "keys", next, true);
    return true;
  }
  const hold = bench.hold;
  const change = hold === undefined ? undefined : flowStep(hold, part, step, shift ? 10 : 1);
  if (hold === undefined || change === undefined) return true;
  let next = bench.after(part, change);
  if (next === undefined) {
    // No room there: the place after it, if that has some.
    const past = flowStep(hold, part, step, 1, 2);
    if (past !== undefined) next = bench.after(part, past);
  }
  if (next === undefined) host.parts?.toast(FLOW_NO_ROOM);
  // A run of presses is one step back, as a run of arrows on a tile is not:
  // a part placed freely takes many.
  else writeArrange(host, "keys", next, flowIsLoose({ parts: { [part]: hold.parts[part] } }));
  return true;
}

function stepExtra(bench: ArrangeBenchTile, part: ExtraPart, step: FlowStep, points: number): TileArrange | undefined {
  const input = bench.extraSnap(part);
  if (input === undefined) return undefined;
  const x = step === "left" ? -points : step === "right" ? points : 0;
  const y = step === "up" ? -points : step === "down" ? points : 0;
  const { entry } = snappedArrangePart({ ...input, threshold: 0, free: true }, x, y);
  return withArrangePart(bench.extraBase, part, () => entry);
}

// ── a drag ───────────────────────────────────────────────────────────────

/** Where the big tile is on screen: its box and how many pixels a point is. */
export interface PartScreen {
  left: number;
  top: number;
  scale: number;
}

/** The window's point in the tile's own, from the face's top left. */
function onFace(bench: ArrangeBenchTile, screen: PartScreen, at: { x: number; y: number }): { x: number; y: number } {
  const inset = bench.stage?.inset ?? 0;
  return { x: (at.x - screen.left) / screen.scale - inset, y: (at.y - screen.top) / screen.scale - inset };
}

/** How near a line, in pixels, the bar or the round button jumps to it. */
const SNAP_PIXELS = 7;

/**
 * A press at `from` on a part of the tile, or on one that waits beside it.
 * With Place freely on, or Option down, every place is the exact one.
 */
export function partDrag(host: TileSettingsHost, bench: ArrangeBenchTile, part: ArrangeStagePart, screen: PartScreen, from: { x: number; y: number }): PartDrag | undefined {
  return isFlowPart(part) ? flowDrag(host, bench, part, screen, from) : extraDrag(host, bench, part, screen, from);
}

function finish(host: TileSettingsHost): void {
  host.uiState.delete(AIMING_KEY);
  host.uiState.delete(SIZING_KEY);
  endTileTry(host);
  host.requestUpdate();
}

function flowDrag(host: TileSettingsHost, bench: ArrangeBenchTile, part: FlowPart, screen: PartScreen, from: { x: number; y: number }): PartDrag | undefined {
  const hold = bench.hold;
  if (hold === undefined) return undefined;
  const own = hold.parts[part];
  const placeFreely = flowIsLoose(hold);
  const pressed = onFace(bench, screen, from);
  const picture = carried(bench, part, screen.scale);
  // From where the part is grabbed to its middle, which an exact place is
  // written by. A waiting part is held by its middle.
  const middle = own === undefined ? { x: 0, y: 0 } : { x: own.rect.x + own.rect.width / 2 - pressed.x, y: own.rect.y + own.rect.height / 2 - pressed.y };
  const carry: PartCarry = picture === undefined ? {} : { copy: {
    ...picture, grab: { x: picture.width / 2 - middle.x * screen.scale, y: picture.height / 2 - middle.y * screen.scale },
  } };
  let next: { arrange: TileArrange } | undefined;
  let out = false;
  let was = "";
  let words = "";
  const show = (aim: FlowAim, zones: boolean): void => {
    const key = JSON.stringify([aim, zones]);
    if (key === was) return;
    was = key;
    const after = aim.change === undefined ? undefined : bench.after(part, aim.change);
    const bad = aim.change !== undefined && after === undefined;
    next = after === undefined ? undefined : { arrange: after };
    out = aim.out === true && !bad;
    words = bad ? FLOW_NO_ROOM : aim.say;
    host.uiState.set(AIMING_KEY, { part, zones, ...(aim.spot === undefined ? {} : { spot: aim.spot }), ...(bad ? { bad } : {}) } satisfies PartAiming);
    // Nothing to change: the tile as it would be moved from, so the held part
    // can be drawn faint where it stands.
    tryArrange(host, after ?? bench.start);
  };
  return {
    part, carry, takesFree: true,
    to(at, free) {
      const p = onFace(bench, screen, at);
      const x = p.x + middle.x, y = p.y + middle.y;
      const exact = (free || placeFreely) && x > 0 && y > 0 && x < hold.size.width && y < hold.size.height;
      if (exact) show(exactly(hold, part, x, y), false);
      else show(flowAim(hold, part, p.x, p.y), true);
      return words;
    },
    drop() {
      const done = next;
      finish(host);
      if (done === undefined) {
        host.parts?.focus(own === undefined ? { waiting: part } : { part });
        return;
      }
      setArrangePickedPart(host.uiState, host.tileId, out ? undefined : part);
      writeArrange(host, "move", done.arrange);
      host.parts?.focus(out ? { waiting: part } : { part });
    },
    cancel() { finish(host); },
    tap() {
      if (own === undefined) showPart(host, bench, part);
      else {
        pickPart(host, part);
        host.parts?.focus({ part });
      }
    },
  };
}

/** The part exactly where it is held. */
function exactly(hold: FlowHold, part: FlowPart, x: number, y: number): FlowAim {
  return { say: FLOW_EXACT, change: { parts: { [part]: { ...flowPut(hold.size, x, y), ...(hold.parts[part] === undefined ? { hidden: false } : {}) } } } };
}

/** The bar and the round button, which snap to the tile's lines. */
function extraDrag(host: TileSettingsHost, bench: ArrangeBenchTile, part: ExtraPart, screen: PartScreen, from: { x: number; y: number }): PartDrag | undefined {
  const input = bench.extraSnap(part);
  const size = bench.stage?.size;
  const pick = () => {
    pickPart(host, part);
    host.parts?.focus({ part });
  };
  if (input === undefined || size === undefined) {
    // It waits beside the tile: a press puts it back, a drag does too.
    return bench.waiting.includes(part) ? {
      part, carry: {}, takesFree: false,
      to: () => `Put ${partWords(bench.draw.tile, part)} back`,
      drop: () => showPart(host, bench, part), cancel: () => finish(host), tap: () => showPart(host, bench, part),
    } : undefined;
  }
  let next: { arrange: TileArrange | undefined } | undefined;
  let out = false;
  let words = FLOW_STAYS;
  return {
    part, carry: {}, takesFree: true,
    to(at, free) {
      const p = onFace(bench, screen, at);
      out = p.x < -FLOW_OUT || p.y < -FLOW_OUT || p.x > size.width + FLOW_OUT || p.y > size.height + FLOW_OUT;
      const landed = snappedArrangePart({ ...input, threshold: SNAP_PIXELS / screen.scale, free }, (at.x - from.x) / screen.scale, (at.y - from.y) / screen.scale);
      const arrange = out ? bench.without(part) : withArrangePart(bench.extraBase, part, () => landed.entry);
      words = out ? "Let go to hide it" : free ? FLOW_EXACT : "Put it here";
      next = { arrange };
      host.uiState.set(AIMING_KEY, { part, zones: false } satisfies PartAiming);
      tryArrange(host, arrange);
      return words;
    },
    drop() {
      const done = next;
      finish(host);
      if (done === undefined) return;
      setArrangePickedPart(host.uiState, host.tileId, out ? undefined : part);
      writeArrange(host, "move", done.arrange);
      host.parts?.focus(out ? { waiting: part } : { part });
    },
    cancel() { finish(host); },
    tap: pick,
  };
}

/** The dot on the picked part's corner: pulled away from the part it grows. */
export function partSizeDrag(host: TileSettingsHost, bench: ArrangeBenchTile, part: ArrangeStagePart, screen: PartScreen, from: { x: number; y: number }): PartDrag | undefined {
  const rect = bench.stage?.parts[part];
  if (rect === undefined) return undefined;
  const { drawn } = bench.size(part);
  const reach = Math.max(8, (rect.width + rect.height) * screen.scale);
  let next: { arrange: TileArrange | undefined } | undefined;
  let shown = "";
  return {
    part, carry: {}, takesFree: false,
    to(at) {
      const arrange = bench.sized(part, drawn * (1 + (2 * (at.x - from.x + at.y - from.y)) / reach));
      const size = isFlowPart(part) ? arrange?.flow?.parts[part]?.scale : arrange?.parts[part]?.scale;
      const words = `${Math.round((size ?? 1) * 100)}%`;
      if (words !== shown) {
        shown = words;
        next = { arrange };
        host.uiState.set(SIZING_KEY, size ?? 1);
        tryArrange(host, arrange);
      }
      return words;
    },
    drop() {
      const done = next;
      finish(host);
      if (done !== undefined) writeArrange(host, "scale", done.arrange);
      host.parts?.focus({ part });
    },
    cancel() { finish(host); },
    tap() { host.parts?.focus({ part }); },
  };
}

/** A part alone: the tile drawn with its flow, everything else of it unseen
 * (`.lk-fly`). A waiting part as it would come back. */
function carried(bench: ArrangeBenchTile, part: FlowPart, scale: number): { node: Node; width: number; height: number } | undefined {
  if (typeof document === "undefined" || typeof document.createElement !== "function") return undefined;
  const arrange = bench.stage?.flow.parts[part] !== undefined ? bench.start : bench.back(part);
  const draw = drawnWith(bench.draw, arrange);
  const stage = bench.with(arrange);
  const rect = stage?.parts[part];
  if (stage === undefined || rect === undefined) return undefined;
  const node = document.createElement("div");
  node.className = "lk-fly-in";
  node.style.cssText = `left:${-(stage.inset + rect.x) * scale}px;top:${-(stage.inset + rect.y) * scale}px;width:${draw.cell.width * scale}px;height:${draw.cell.height * scale}px`;
  render(renderWatchTileFace(draw.tile, draw.cell, { ...draw.input, scale }, draw.unit), node);
  return { node, width: rect.width * scale, height: rect.height * scale };
}

/** The copy as the gestures' layer over the editor draws it. */
export function renderCarry(drag: PartDrag): TemplateResult | typeof nothing {
  const { copy } = drag.carry;
  return copy === undefined ? nothing : html`<div class="lk-fly" data-p=${drag.part} aria-hidden="true" style=${`width:${copy.width}px;height:${copy.height}px`}>${copy.node}</div>`;
}
