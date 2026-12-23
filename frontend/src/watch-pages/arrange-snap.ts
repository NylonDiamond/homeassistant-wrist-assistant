// Where a part of a tile goes when it is dragged or stepped on the tile's
// picture (`arrange-card.ts`). Nothing here draws.
//
// The icon, the name, the value and the note live in the tile's flow
// (`one-look/arrange-flow.ts`): nine places, three on a short tile, and parts at
// one place stack. A drag aims at a place (`flowAim`): dropped on another part
// the two trade, above or under one it joins its stack, off the tile it hides.
// Option or Place freely puts a part exactly where it is held (`flowPut`). What
// comes out is a change to the flow (`FlowChange`) and the words for it.
//
// The bar and the round button are no parts of a flow. They keep the free drag
// with snapping of before (`snappedArrangePart`): on each axis the part's
// start, middle or end lands on the nearest line of the tile, its content box
// or another part while one is near, else on the grid, which runs from edge to
// edge of the tile. A part may go a little past the tile's edge, where the
// tile's shape cuts it (`arrangeOverhang`). Stored is the spot nearest the part
// and a small offset from that spot, so it keeps its side of the tile on every
// device.

import { ARRANGE_GRID, type ArrangePart, type ArrangePartEntry, type ArrangeSpot, FLOW_PARTS, type FlowEntry, type FlowPart, type TileArrange, arrangeFlowOf, arrangeOverhang, arrangePartRect, withFlow } from "./one-look/arrange.js";
import type { OneLookRect, OneLookSize } from "./one-look/layout.js";

export { ARRANGE_GRID };

/** What a drag knows about the part it moves. */
export interface ArrangeSnapInput {
  tile: OneLookSize;
  /** The tile's content box, which the spots anchor to. */
  content: OneLookRect;
  /** The part's native rect, which its size comes from. */
  native: OneLookRect;
  part: ArrangePart;
  /** The part's entry when the press began. */
  entry: ArrangePartEntry | undefined;
  /** Where it was drawn when the press began: the glyph's ink, the name's
   * text, the state's box. This is what lines up, not a larger empty box. */
  drawn: OneLookRect;
  /** The other parts as drawn, to line up with. */
  others: readonly OneLookRect[];
  /** How near a line must be to take the part, in the tile's points. */
  threshold: number;
  /** Option or Alt is down: no snapping. */
  free: boolean;
}

/** Where a drag leaves a part, and the lines it landed on, to draw. */
export interface ArrangeSnapped {
  entry: ArrangePartEntry;
  guides: { x?: number; y?: number };
}

/** A span held inside a box of `length` from `from`, or centred on it when it
 * is the larger. */
function clampSpan(start: number, size: number, from: number, length: number): number {
  return size >= length ? from + (length - size) / 2 : Math.max(from, Math.min(start, from + length - size));
}

/** The lines of a box on one axis: its start, its middle and its end. */
function spanLines(start: number, size: number): number[] {
  return [start, start + size / 2, start + size];
}

/** One axis of a drag: the span's new start, and the line it landed on when
 * that line was a box's and not just the grid's. The tile of `tile` points is
 * cut in `cells`, and the part may go a little past either edge
 * (`arrangeOverhang`). */
function snapAxis(start: number, size: number, tile: number, cells: number, lines: readonly number[], threshold: number, free: boolean): { start: number; guide?: number } {
  const step = tile / cells;
  const over = arrangeOverhang(tile, cells, size);
  const held = (v: number) => clampSpan(v, size, -over, tile + 2 * over);
  const at = held(start);
  if (free) return { start: at };
  let best: { move: number; line: number } | undefined;
  for (const own of spanLines(at, size)) {
    for (const line of lines) {
      const move = line - own;
      if (Math.abs(move) <= threshold && (best === undefined || Math.abs(move) < Math.abs(best.move))) best = { move, line };
    }
  }
  if (best !== undefined) return { start: held(at + best.move), guide: best.line };
  const moves = spanLines(at, size).map((own) => Math.round(own / step) * step - own);
  const move = moves.reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a));
  return { start: held(at + move) };
}

/** Which third of a length a span's middle is in. */
function thirdOf(start: number, size: number, length: number): 0 | 1 | 2 {
  const middle = start + size / 2;
  return middle < length / 3 ? 0 : middle > (2 * length) / 3 ? 2 : 1;
}

/** An offset as stored: a share of the tile, to a thousandth, none at all
 * under half a point. */
function storedOffset(points: number, length: number): number {
  if (!(length > 0) || Math.abs(points) < 0.5) return 0;
  return Math.round((points / length) * 1000) / 1000 + 0;
}

/**
 * Where a part dragged by (`moveX`, `moveY`) points lands. The spot written is the one nearest where it lands, with what is left
 * as an offset, so on a tile of another width it stays near that side. The
 * name's text aligns to that side too: its box is nearly the tile's width, so
 * what moves is the text, from the box's start, middle or end.
 */
export function snappedArrangePart(input: ArrangeSnapInput, moveX: number, moveY: number): ArrangeSnapped {
  const { tile, content, native, part, entry, drawn, others, threshold, free } = input;
  const lines = {
    x: [...spanLines(0, tile.width), content.x, content.x + content.width, ...others.flatMap((o) => spanLines(o.x, o.width))],
    y: [...spanLines(0, tile.height), content.y, content.y + content.height, ...others.flatMap((o) => spanLines(o.y, o.height))],
  };
  const x = snapAxis(drawn.x + moveX, drawn.width, tile.width, ARRANGE_GRID.across, lines.x, threshold, free);
  const y = snapAxis(drawn.y + moveY, drawn.height, tile.height, ARRANGE_GRID.down, lines.y, threshold, free);

  const placed = arrangePartRect(tile, content, native, part, entry).rect;
  const col = thirdOf(x.start, drawn.width, tile.width);
  const row = thirdOf(y.start, drawn.height, tile.height);
  // The box's left and top for the place the drawn part landed on.
  const boxX = part === "name"
    ? (col === 0 ? x.start : col === 1 ? x.start + drawn.width / 2 - placed.width / 2 : x.start + drawn.width - placed.width)
    : x.start - (drawn.x - placed.x);
  const boxY = y.start - (drawn.y - placed.y);
  const anchorX = col === 0 ? content.x : col === 1 ? content.x + content.width / 2 - placed.width / 2 : content.x + content.width - placed.width;
  const anchorY = row === 0 ? content.y : row === 1 ? content.y + content.height / 2 - placed.height / 2 : content.y + content.height - placed.height;
  const spot = `${["t", "m", "b"][row]!}${["l", "c", "r"][col]!}` as ArrangeSpot;
  const { dx: _dx, dy: _dy, ...rest } = entry ?? {};
  const dx = storedOffset(boxX - anchorX, tile.width);
  const dy = storedOffset(boxY - anchorY, tile.height);
  return {
    entry: { ...rest, spot, ...(dx === 0 ? {} : { dx }), ...(dy === 0 ? {} : { dy }) },
    guides: { ...(x.guide === undefined ? {} : { x: x.guide }), ...(y.guide === undefined ? {} : { y: y.guide }) },
  };
}

// ── the parts of a flow ──────────────────────────────────────────────────

/** Where a part stands: at a place, or by its own numbers when it has any. */
export interface FlowPlaceOf {
  spot: ArrangeSpot;
  dx?: number;
  dy?: number;
}

/** One part a tile draws. */
export interface FlowHeldPart extends FlowPlaceOf {
  rect: OneLookRect;
}

/** What a drag or an arrow key knows of the tile, in its points from the
 * face's top left. */
export interface FlowHold {
  size: OneLookSize;
  /** The room the places are thirds of. */
  content: OneLookRect;
  /** A short tile: three places in one row, an icon beside its words. */
  low: boolean;
  /** Every part drawn now. */
  parts: Partial<Record<FlowPart, FlowHeldPart>>;
  /** The key's own stacking order, which hidden parts keep their turn of. */
  order?: readonly FlowPart[];
  /** A part's name in a sentence: "the icon". */
  name: (part: FlowPart) => string;
}

/** What a part's entry changes to: a key given as undefined goes. */
export type FlowEntryChange = { [K in keyof FlowEntry]?: FlowEntry[K] | undefined };

/** A change to a tile's flow. */
export interface FlowChange {
  parts: Partial<Record<FlowPart, FlowEntryChange>>;
  order?: readonly FlowPart[];
}

/** Where a part would go now. */
export interface FlowAim {
  say: string;
  /** The place under the pointer, to light. */
  spot?: ArrangeSpot;
  /** What a drop does. None: nothing. */
  change?: FlowChange;
  /** The part leaves the tile. */
  out?: true;
}

/** How far outside the tile a part is let go to hide it, in points. */
export const FLOW_OUT = 14;
export const FLOW_STAYS = "Stays here";
export const FLOW_NO_ROOM = "No room there";
export const FLOW_EXACT = "Exactly here";

const PLACE_WORDS: Readonly<Record<ArrangeSpot, string>> = {
  tl: "in the top left", tc: "at the top", tr: "in the top right",
  ml: "on the left", mc: "in the middle", mr: "on the right",
  bl: "in the bottom left", bc: "at the bottom", br: "in the bottom right",
};
const COLUMNS = ["l", "c", "r"] as const;
const ROWS = ["t", "m", "b"] as const;

/** `arrange` with a change made to its flow. */
export function withFlowChange(arrange: TileArrange | undefined, change: FlowChange): TileArrange {
  const flow = arrangeFlowOf(arrange);
  const parts: Partial<Record<FlowPart, FlowEntry>> = { ...flow.parts };
  for (const part of FLOW_PARTS) {
    const to = change.parts[part];
    if (to !== undefined) parts[part] = Object.fromEntries(Object.entries({ ...parts[part], ...to }).filter(([, v]) => v !== undefined)) as FlowEntry;
  }
  return withFlow(arrange, { ...flow, parts, ...(change.order === undefined ? {} : { order: [...change.order] }) });
}

/** The places of a tile and the room each takes, to draw and to aim at. */
export function flowZones(hold: Pick<FlowHold, "content" | "low">): { spot: ArrangeSpot; rect: OneLookRect }[] {
  const { x, y, width, height } = hold.content;
  const rows = hold.low ? (["m"] as const) : ROWS;
  return rows.flatMap((row, r) => COLUMNS.map((col, c) => ({
    spot: `${row}${col}` as ArrangeSpot,
    rect: { x: x + (width * c) / 3, y: y + (height * r) / rows.length, width: width / 3, height: height / rows.length },
  })));
}

/** The place nearest a point. */
export function flowZoneAt(hold: Pick<FlowHold, "content" | "low">, x: number, y: number): ArrangeSpot {
  let best: { spot: ArrangeSpot; far: number } | undefined;
  for (const { spot, rect } of flowZones(hold)) {
    const far = Math.hypot(Math.max(rect.x - x, 0, x - rect.x - rect.width), Math.max(rect.y - y, 0, y - rect.y - rect.height));
    if (best === undefined || far < best.far) best = { spot, far };
  }
  return best!.spot;
}

const isLoose = (part: FlowPlaceOf | undefined): boolean => (part?.dx ?? 0) !== 0 || (part?.dy ?? 0) !== 0;
/** The place a spot means on this tile: a short one has no rows. */
const placeOn = (hold: Pick<FlowHold, "low">, spot: ArrangeSpot): ArrangeSpot => (hold.low ? (`m${spot[1]!}` as ArrangeSpot) : spot);
/** The spot written for a place: a short tile keeps the row a part came with,
 * for the day the tile is taller. */
const spotFor = (hold: FlowHold, part: FlowPart, place: ArrangeSpot): ArrangeSpot =>
  (hold.low && hold.parts[part] !== undefined ? (`${hold.parts[part]!.spot[0]!}${place[1]!}` as ArrangeSpot) : place);

/** The parts drawn, first to last. */
export const flowShown = (hold: Pick<FlowHold, "parts">): FlowPart[] => FLOW_PARTS.filter((p) => hold.parts[p] !== undefined);

/** The parts of the stack at a place, from top to bottom, but one. */
export function flowStack(hold: FlowHold, place: ArrangeSpot, but?: FlowPart): FlowPart[] {
  const at = flowShown(hold).filter((p) => p !== but && !isLoose(hold.parts[p]) && placeOn(hold, hold.parts[p]!.spot) === placeOn(hold, place));
  const middle = (p: FlowPart) => (hold.low && p === "icon" ? -Infinity : hold.parts[p]!.rect.y + hold.parts[p]!.rect.height / 2);
  return at.sort((a, b) => middle(a) - middle(b));
}

/** Every part in one list that keeps the order of each stack: what is drawn,
 * place by place, then the hidden ones. */
function wholeOrder(hold: FlowHold): FlowPart[] {
  const stacked = flowZones(hold).flatMap(({ spot }) => flowStack(hold, spot));
  const rest = [...(hold.order ?? []), ...FLOW_PARTS].filter((p, i, all) => all.indexOf(p) === i && !stacked.includes(p));
  return [...stacked, ...rest];
}

/** The order to store: the icon is named only where it is not the first of its
 * stack, since a flow puts it first by itself. */
function storedOrder(order: readonly FlowPart[], iconStack: readonly FlowPart[]): FlowPart[] {
  const first = iconStack.every((p) => p === "icon" || order.indexOf(p) > order.indexOf("icon"));
  return first ? order.filter((p) => p !== "icon") : [...order];
}

/** A part joins the stack at a place, before or after one of it, or last. */
function joinStack(hold: FlowHold, part: FlowPart, place: ArrangeSpot, beside: FlowPart | undefined, before: boolean): FlowChange {
  const mates = flowStack(hold, place, part);
  const next = beside ?? mates[mates.length - 1];
  const change: FlowChange = { parts: { [part]: atPlace(hold, part, spotFor(hold, part, place)) } };
  // On a short tile the icon stands beside its words, whatever the order.
  const texts = hold.low ? mates.filter((p) => p !== "icon") : mates;
  if (next === undefined || texts.length === 0 || (hold.low && part === "icon")) return change;
  const order = wholeOrder(hold).filter((p) => p !== part);
  order.splice(order.indexOf(next) + (before ? 0 : 1), 0, part);
  const iconStack = part === "icon" ? [part, ...mates] : mates.includes("icon") ? [...mates, part] : hold.parts.icon === undefined ? [] : flowStack(hold, hold.parts.icon.spot, part);
  return { ...change, order: hold.low ? order.filter((p) => p !== "icon") : storedOrder(order, iconStack) };
}

/** A part's entry at a place: out of its own numbers, and drawn. */
function atPlace(hold: FlowHold, part: FlowPart, spot: ArrangeSpot): FlowEntryChange {
  return { spot, dx: undefined, dy: undefined, ...(hold.parts[part] === undefined ? { hidden: false } : {}) };
}

const inside = (r: OneLookRect, x: number, y: number): boolean => x > r.x - 3 && x < r.x + r.width + 3 && y > r.y && y < r.y + r.height;

/**
 * What letting go of `part` at a point does, in the order a person means it:
 * off the tile it hides, on another part the two trade, else it goes to the
 * nearest place, into the stack there when it has one, above or under the
 * part it is nearest to.
 */
export function flowAim(hold: FlowHold, part: FlowPart, x: number, y: number): FlowAim {
  const { size, name } = hold;
  const own = hold.parts[part];
  if (x < -FLOW_OUT || y < -FLOW_OUT || x > size.width + FLOW_OUT || y > size.height + FLOW_OUT) {
    if (own === undefined) return { say: "Drop it on the tile" };
    if (flowShown(hold).length < 2) return { say: "The last part stays" };
    return { say: "Let go to hide it", change: { parts: { [part]: { hidden: true } } }, out: true };
  }
  const ownPlace = own === undefined || isLoose(own) ? undefined : placeOn(hold, own.spot);
  const place = flowZoneAt(hold, x, y);
  const under = flowShown(hold).find((p) => p !== part && inside(hold.parts[p]!.rect, x, y));
  if (under !== undefined && own !== undefined) {
    const its = hold.parts[under]!;
    const change = trade(hold, part, under);
    return { spot: isLoose(its) ? place : placeOn(hold, its.spot), ...(change === undefined ? { say: FLOW_STAYS } : { say: `Swap with ${name(under)}`, change }) };
  }
  const mates = flowStack(hold, place, part);
  if (mates.length === 0) {
    if (ownPlace === place) return { say: FLOW_STAYS, spot: place };
    const change: FlowChange = { parts: { [part]: atPlace(hold, part, spotFor(hold, part, place)) } };
    const aside = stepAside(hold, part, place);
    if (aside !== undefined) change.parts[aside.part] = { spot: aside.spot };
    return { say: `Put it ${PLACE_WORDS[place]}`, spot: place, change };
  }
  const beside = hold.low ? (part === "icon" ? [] : mates.filter((p) => p !== "icon")) : mates;
  if (beside.length === 0) {
    return ownPlace === place ? { say: FLOW_STAYS, spot: place }
      : { say: `Next to ${name(mates[0]!)}`, spot: place, change: joinStack(hold, part, place, undefined, false) };
  }
  const middle = (p: FlowPart) => hold.parts[p]!.rect.y + hold.parts[p]!.rect.height / 2;
  const near = beside.reduce((a, b) => (Math.abs(middle(b) - y) < Math.abs(middle(a) - y) ? b : a));
  const above = y < middle(near);
  if (ownPlace === place) {
    const now = flowStack(hold, place).filter((p) => p === part || beside.includes(p));
    const next = now.filter((p) => p !== part);
    next.splice(next.indexOf(near) + (above ? 0 : 1), 0, part);
    if (next.join() === now.join()) return { say: FLOW_STAYS, spot: place };
  }
  return { say: `${above ? "Above" : "Under"} ${name(near)}`, spot: place, change: joinStack(hold, part, place, near, above) };
}

/** Two parts trade: their places, or in one stack their turns. */
function trade(hold: FlowHold, a: FlowPart, b: FlowPart): FlowChange | undefined {
  const from = hold.parts[a]!, to = hold.parts[b]!;
  const same = !isLoose(from) && !isLoose(to) && placeOn(hold, from.spot) === placeOn(hold, to.spot);
  if (same && hold.low && (a === "icon" || b === "icon")) return undefined;
  const order = wholeOrder(hold).map((p) => (p === a ? b : p === b ? a : p));
  const placed = (p: FlowHeldPart): FlowEntryChange => ({ spot: p.spot, dx: p.dx, dy: p.dy });
  const parts = same ? {} : { [a]: placed(to), [b]: placed(from) };
  // Alone at their places, trading them needs no order.
  const stacked = (p: FlowHeldPart) => !isLoose(p) && flowStack(hold, p.spot).length > 1;
  if (!stacked(from) && !stacked(to)) return { parts };
  if (hold.low) return { parts, order: order.filter((p) => p !== "icon") };
  // The stack the icon ends in, by the places as they stand after the trade.
  const at = (p: FlowPart): FlowHeldPart | undefined => (same || (p !== a && p !== b) ? hold.parts[p] : hold.parts[p === a ? b : a]);
  const icon = at("icon");
  const iconStack = icon === undefined || isLoose(icon) ? [] : flowShown(hold).filter((p) => !isLoose(at(p)) && at(p)!.spot === icon.spot);
  return { parts, order: storedOrder(order, iconStack) };
}

/** What stands alone in the middle of a row goes to its far corner when the
 * part put beside it would leave it too little room, so nothing shrinks. */
function stepAside(hold: FlowHold, part: FlowPart, place: ArrangeSpot): { part: FlowPart; spot: ArrangeSpot } | undefined {
  if (hold.low || place[1] === "c") return undefined;
  const row = place[0]!;
  const far = `${row}${place[1] === "l" ? "r" : "l"}` as ArrangeSpot;
  if (flowStack(hold, far, part).length > 0) return undefined;
  const middle = flowStack(hold, `${row}c` as ArrangeSpot, part);
  if (middle.length !== 1) return undefined;
  const width = (p: FlowPart) => hold.parts[p]?.rect.width ?? hold.size.width * 0.3;
  return width(part) + width(middle[0]!) / 2 + 8 > hold.content.width / 2 ? { part: middle[0]!, spot: far } : undefined;
}

/**
 * Whether a tile drawn after a change is what was asked: every part it had is
 * there, `part` too, and at the place it was put. `after` is what the tile
 * draws with the change on it.
 */
export function flowFits(hold: FlowHold, part: FlowPart, change: FlowChange, after: { low: boolean; parts: Partial<Record<FlowPart, FlowPlaceOf>> } | undefined): boolean {
  if (after === undefined) return false;
  const hidden = change.parts[part]?.hidden === true;
  const wanted = new Set([...flowShown(hold), part]);
  if (hidden) wanted.delete(part);
  for (const p of wanted) if (after.parts[p] === undefined) return false;
  const spot = change.parts[part]?.spot;
  return hidden || spot === undefined || placeOn(after, after.parts[part]!.spot) === placeOn(after, spot);
}

const thousandth = (v: number): number => Math.round(v * 1000) / 1000;

/** The entry that puts a part's middle at a point of the tile: the middle
 * place and a move from it, which every app since 3.2 draws the same. A part
 * right in the middle keeps a hair of a move, or it would join the stack. */
export function flowPut(size: OneLookSize, x: number, y: number): FlowPlaceOf {
  const share = (v: number, length: number) => thousandth(Math.max(0, Math.min(1, v / length)) - 0.5);
  const dx = share(x, size.width), dy = share(y, size.height);
  return { spot: "mc", dx: dx === 0 && dy === 0 ? 0.001 : dx, dy };
}

/** Whether every part is placed by its own numbers: Place freely is on. */
export const flowIsLoose = (hold: Pick<FlowHold, "parts">): boolean => flowShown(hold).length > 0 && flowShown(hold).every((p) => isLoose(hold.parts[p]));

/** Place freely on: every part stays right where it is, each by itself. */
export function flowPin(hold: FlowHold): FlowChange {
  return { parts: Object.fromEntries(flowShown(hold).map((p) => {
    const { rect } = hold.parts[p]!;
    return [p, flowPut(hold.size, rect.x + rect.width / 2, rect.y + rect.height / 2)];
  })) };
}

/** Place freely off, or Fix it: the parts placed freely, or `only` those, go
 * to the place they are nearest to. */
export function flowTidy(hold: FlowHold, only?: readonly FlowPart[]): FlowChange {
  const loose = flowShown(hold).filter((p) => isLoose(hold.parts[p]) && (only === undefined || only.includes(p)));
  return { parts: Object.fromEntries(loose.map((p) => {
    const { rect } = hold.parts[p]!;
    return [p, { spot: flowZoneAt(hold, rect.x + rect.width / 2, rect.y + rect.height / 2), dx: undefined, dy: undefined }];
  })) };
}

export type FlowStep = "left" | "right" | "up" | "down";

/**
 * What an arrow key does to a part: `places` on, or first one turn on in its
 * stack; a part placed freely moves by `points`. Undefined at the tile's edge.
 */
export function flowStep(hold: FlowHold, part: FlowPart, step: FlowStep, points = 1, places = 1): FlowChange | undefined {
  const own = hold.parts[part];
  if (own === undefined) return undefined;
  const across = step === "left" ? -1 : step === "right" ? 1 : 0;
  const down = step === "up" ? -1 : step === "down" ? 1 : 0;
  if (isLoose(own)) {
    const { rect } = own;
    return { parts: { [part]: flowPut(hold.size, rect.x + rect.width / 2 + across * points, rect.y + rect.height / 2 + down * points) } };
  }
  const place = placeOn(hold, own.spot);
  if (down !== 0) {
    const turn = flowTurn(hold, part, down < 0 ? -1 : 1);
    if (turn !== undefined) return turn;
    if (hold.low) return undefined;
  }
  const row = ROWS[ROWS.indexOf(place[0] as (typeof ROWS)[number]) + down * places];
  const col = COLUMNS[COLUMNS.indexOf(place[1] as (typeof COLUMNS)[number]) + across * places];
  if (row === undefined || col === undefined) return undefined;
  const to = `${row}${col}` as ArrangeSpot;
  // Coming down it is the first of the stack it meets, else the last.
  const mates = flowStack(hold, to, part);
  return joinStack(hold, part, to, down > 0 ? mates[0] : undefined, down > 0);
}

/** A part one turn up or down in its stack, undefined at its end. */
export function flowTurn(hold: FlowHold, part: FlowPart, by: -1 | 1): FlowChange | undefined {
  const own = hold.parts[part];
  if (own === undefined || isLoose(own) || (hold.low && part === "icon")) return undefined;
  const stack = flowStack(hold, own.spot).filter((p) => !hold.low || p !== "icon");
  const other = stack[stack.indexOf(part) + by];
  return other === undefined ? undefined : trade(hold, part, other);
}
