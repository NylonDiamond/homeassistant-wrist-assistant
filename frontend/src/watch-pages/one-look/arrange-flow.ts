// The flow layout inside a tile (`arrange.flow`): the icon, the name, the
// value and the note stand at nine places (three on a short tile), parts at
// one place stack, and everything gets smaller together until it fits. A name
// or a note of two words or more goes on two lines where it is bigger so. It
// draws on every tile with parts: a plain one, a short one, and a tile with
// buttons of its own, where the parts take the room the buttons leave.
//
// Pure math: the room, the parts' sizes at scale 1 and the key in, a rect and
// a scale for each part out, in the points the tile is laid out in (on an
// iPhone the virtual watch tile's, `OneLookZoom`). No text is measured here:
// a width comes in once, at scale 1, and grows with the size, as Inter does.
// The apps do the same math. `frontend/test/fixtures-arrange/README.md` says
// it in words and the `flow-*.json` files beside it hold the cases.

import type { ArrangeAlign, ArrangeSpot, FlowEntry, FlowPart, TileFlow } from "./arrange.js";
import type { OneLookRect, OneLookSize } from "./layout.js";

/** The parts a flow places, in the order an unlisted part is drawn in. */
const PARTS: readonly FlowPart[] = ["icon", "name", "state", "note"];

/** Between two parts of a stack. */
export const FLOW_STACK_GAP = 1.5;
/** Between the icon and the words beside it, on a short tile. */
export const FLOW_ICON_GAP = 5;
/** Between two places of one row. */
export const FLOW_ROW_GAP = 5;
/** What a part placed freely keeps from the tile's edge. */
export const FLOW_EDGE = 1.5;
/** How much a layout may run over before it does not fit. */
export const FLOW_SLACK = 0.5;
/** The steps a part asked bigger than 1 comes back to 1 in. */
export const FLOW_GROW_STEPS = 8;
/** All parts shrink a twenty fifth at a time: five steps (80%) while a part
 * can still be left out, twelve (52%) once none can. */
export const FLOW_SHRINK_OF = 25;
export const FLOW_SHRINK_SOFT = 5;
export const FLOW_SHRINK_HARD = 12;
/** The name shrinks alone to this many points for a long word, then is cut. */
export const FLOW_NAME_MIN = 9;
/** A name or a note stays on one line while that shrinks it to no less than
 * this share, as One Look's own does (`ONE_LOOK_ONE_LINE_SHARE`). */
export const FLOW_ONE_LINE = 0.88;
/** How narrow a name may be cut. */
export const FLOW_NAME_ROOM = 24;
/** How close a short tile's sides, its icon and its words, and two places
 * beside each other come before its name is cut, in `FLOW_GIVE_STEPS` steps;
 * then its icon gets smaller by a twentieth at a time, to 70% and no smaller
 * than `FLOW_GIVE_ICON` points. */
export const FLOW_GIVE_SIDE = 3;
export const FLOW_GIVE_GAP = 3;
export const FLOW_GIVE_STEPS = 4;
export const FLOW_GIVE_ICON_STEPS = 6;
export const FLOW_GIVE_ICON = 8.5;
/** How far the value and the note shrink alone when they are too wide. */
export const FLOW_STATE_LEAST = 0.7;
export const FLOW_NOTE_LEAST = 0.8;

/** One part at scale 1. */
export interface FlowNatural {
  /** The icon's ink, or the text's width and its line's height. */
  width: number;
  height: number;
  /** The widest the text can be ("100%" for a level), which its place keeps
   * free so nothing moves when the level changes. */
  reserve?: number;
  /** The text's size in points, for the name's floor. */
  size?: number;
  /** Never left out to make room: `hidden` is false in the key, or the icon
   * is a photo. */
  keep?: boolean;
  /** A name or a note of two words or more on two lines: the wider line's
   * width, both lines' height, and how many words the first one has. */
  two?: { width: number; height: number; first: number };
}

export interface FlowInput {
  /** The drawn tile. */
  tile: OneLookSize;
  /** Where the parts may stand: the tile less its padding, less the room its
   * bar or its buttons take. */
  content: OneLookRect;
  /** The box a part placed freely starts from: the tile less the same padding
   * on both sides, so its middle is the tile's. */
  frame: OneLookRect;
  /** A short tile: three places, the icon beside the words. */
  low: boolean;
  /** A short tile whose room and icon stay as they are when its name is cut: a
   * player, whose title changes with what plays. */
  still?: boolean;
  /** A round button standing in the content, which the parts keep clear of. */
  button?: OneLookRect;
  /** The parts the tile has now, hidden ones left out. */
  parts: Partial<Record<FlowPart, FlowNatural>>;
  /** Where a part stands when the key gives it no spot. */
  spots: Readonly<Record<FlowPart, ArrangeSpot>>;
  /** The order texts at one place stack in when the key gives none. */
  order: readonly FlowPart[];
}

export interface FlowPlaced {
  rect: OneLookRect;
  /** What the part is drawn at, over its size at scale 1. */
  scale: number;
  /** The place it stands at (its column only, `m` row, on a short tile). */
  spot: ArrangeSpot;
  align: ArrangeAlign;
  /** Placed by the key's `dx` and `dy`, out of every stack. */
  free: boolean;
  /** The text is wider than its room even so: it is cut to the rect. */
  cut: boolean;
  /** On two lines, broken where `two` says. Absent on one. */
  lines?: 2;
}

export interface FlowLayout {
  parts: Partial<Record<FlowPart, FlowPlaced>>;
  /** The parts left out because there was no room. */
  dropped: FlowPart[];
  /** Every part stands at the size the key asks for. */
  full: boolean;
}

/**
 * Whether a room is short: under four rows and a good deal wider than it is
 * tall. `rows` counts the tile's own grid rows. A small square is not: the
 * icon beside the words would leave them no room to be read.
 */
export function flowIsLow(width: number, height: number, rows: number): boolean {
  return rows < 3.99 && width > 1.25 * height;
}

type Col = "l" | "c" | "r";
type Row = "t" | "m" | "b";
const COLS: readonly Col[] = ["l", "c", "r"];
const ALIGN: Readonly<Record<Col, ArrangeAlign>> = { l: "leading", c: "center", r: "trailing" };

const isFree = (e: FlowEntry | undefined): boolean => (e?.dx ?? 0) !== 0 || (e?.dy ?? 0) !== 0;

/** The parts in stacking order: the key's order, then what it does not name,
 * the icon first, the rest as the tile has them. */
export function flowOrder(order: readonly FlowPart[] | undefined, own: readonly FlowPart[]): FlowPart[] {
  const named = (order ?? []).filter((p, i, all) => PARTS.includes(p) && all.indexOf(p) === i);
  const rest = own.filter((p) => !named.includes(p));
  return named.includes("icon") ? [...named, ...rest] : ["icon", ...named, ...rest.filter((p) => p !== "icon")];
}

/** The smallest share of its size a text takes by itself to fit across. */
function leastShare(part: FlowPart, natural: FlowNatural, k: number): number {
  switch (part) {
    case "icon": return 1;
    case "name": return Math.min(1, FLOW_NAME_MIN / ((natural.size ?? FLOW_NAME_MIN) * k));
    case "state": return FLOW_STATE_LEAST;
    case "note": return FLOW_NOTE_LEAST;
  }
}

/** Two widths in one room: each its own when both fit, else half each, what
 * one does not need going to the other, and none under its least. Undefined
 * when the leasts do not fit. */
export function flowShare(room: number, a: readonly [want: number, least: number], b: readonly [want: number, least: number]): [number, number] | undefined {
  if (a[0] + b[0] <= room) return [a[0], b[0]];
  if (a[1] + b[1] > room) return undefined;
  let x = Math.min(a[0], Math.max(a[1], room / 2));
  let y = Math.min(b[0], Math.max(b[1], room / 2));
  if (x + y < room) {
    x = Math.min(a[0], room - y);
    y = Math.min(b[0], room - x);
  }
  if (x + y > room) {
    if (x > a[1]) x = Math.max(a[1], room - y);
    y = Math.min(y, room - x);
  }
  return [x, y];
}

interface Group {
  col: Col;
  row: Row;
  icon: FlowPart | undefined;
  texts: FlowPart[];
  /** Every part in stacking order. */
  parts: FlowPart[];
}

interface Sized { width: number; height: number; scale: number; slot: number; cut: boolean }

function touches(a: OneLookRect, b: OneLookRect): boolean {
  const e = 0.25;
  return a.x + e < b.x + b.width && b.x + e < a.x + a.width && a.y + e < b.y + b.height && b.y + e < a.y + a.height;
}

type PlacedParts = Partial<Record<FlowPart, FlowPlaced>>;

/** A try that fits, and what it was made with. */
interface Try { out: PlacedParts; k: (p: FlowPart) => number; wrapped: readonly FlowPart[] }

/** What a short tile gives up at step `n` of `FLOW_GIVE_STEPS` +
 * `FLOW_GIVE_ICON_STEPS` for a name that would be cut: the room its sides
 * leave, its gaps, and its icon's scale. */
function given(input: FlowInput, k: (p: FlowPart) => number, n: number): Given {
  const near = Math.min(1, n / FLOW_GIVE_STEPS);
  const { x, width } = input.content;
  // Only a room in the middle of the tile gets wider: beside buttons its side
  // is theirs.
  const inMiddle = Math.abs(input.tile.width - x - width - x) < 0.01;
  const side = inMiddle ? Math.max(0, x - FLOW_GIVE_SIDE) * near : 0;
  const icon = input.parts.icon;
  const own = k("icon");
  const least = icon === undefined ? own : Math.min(own, FLOW_GIVE_ICON / Math.max(icon.width, icon.height));
  const share = 1 - Math.max(0, n - FLOW_GIVE_STEPS) / 20;
  return {
    content: { ...input.content, x: x - side, width: width + 2 * side },
    iconGap: FLOW_ICON_GAP - (FLOW_ICON_GAP - FLOW_GIVE_GAP) * near,
    rowGap: FLOW_ROW_GAP - (FLOW_ROW_GAP - FLOW_GIVE_GAP) * near,
    k: (p) => (p === "icon" ? Math.max(least, own * share) : k(p)),
  };
}

interface Given { content: OneLookRect; iconGap: number; rowGap: number; k: (p: FlowPart) => number }

/** One try: every part at its scale `k`, those in `wrapped` on two lines,
 * placed, or undefined when it does not fit. At step `give` of giving way for
 * the name, the other places keep the width they had in `before`. */
function attempt(input: FlowInput, groups: readonly Group[], asIs: (p: FlowPart) => number, wrapped: readonly FlowPart[] = [], give = 0, before?: PlacedParts): PlacedParts | undefined {
  const { low } = input;
  const { k, iconGap, rowGap, ...room } = given(input, asIs, give);
  let content = room.content;
  const button = input.button;
  if (low && button !== undefined) content = besideButton(content, button);
  const natural = (p: FlowPart): FlowNatural => (wrapped.includes(p) ? onTwo(input.parts[p]!) : input.parts[p]!);
  const slotOf = (p: FlowPart) => Math.max(natural(p).width, natural(p).reserve ?? 0) * k(p);
  // Across: how wide a group wants to be, and the least it can be.
  const span = (g: Group): [number, number] => {
    const icon = g.icon === undefined ? 0 : natural(g.icon).width * k(g.icon);
    let want = 0, least = 0;
    for (const p of g.texts) {
      const slot = slotOf(p);
      const had = g.texts.includes("name") ? undefined : before?.[p];
      want = Math.max(want, had === undefined ? slot : Math.min(slot, slot * had.scale / k(p)));
      const own = slot * leastShare(p, natural(p), k(p));
      least = Math.max(least, p === "name" ? Math.min(own, FLOW_NAME_ROOM) : own);
    }
    if (!low) return [Math.max(icon, want), Math.max(icon, least)];
    const lead = icon === 0 || g.texts.length === 0 ? icon : icon + iconGap;
    return [lead + want, lead + least];
  };
  const limits = new Map<Group, number>();
  const bounds = new Map<Group, readonly [number, number]>();
  for (const row of low ? (["m"] as const) : (["t", "m", "b"] as const)) {
    const inRow = groups.filter((g) => g.row === row);
    if (inRow.length === 0) continue;
    const box = !low && button !== undefined && rowOf(button, input.tile.height) === row ? besideButton(content, button) : content;
    const x0 = box.x, x1 = box.x + box.width;
    const mid = content.x + content.width / 2;
    const [left, centre, right] = COLS.map((c) => inRow.find((g) => g.col === c));
    for (const g of inRow) bounds.set(g, [x0, x1]);
    const none: [number, number] = [0, 0];
    if (centre === undefined) {
      const both = left !== undefined && right !== undefined;
      const shared = flowShare(x1 - x0 - (both ? rowGap : 0), left === undefined ? none : span(left), right === undefined ? none : span(right));
      if (shared === undefined) return undefined;
      if (left !== undefined) limits.set(left, shared[0]);
      if (right !== undefined) limits.set(right, shared[1]);
    } else {
      // The middle one stays in the middle, so half of it and the wider of
      // its neighbors share half the room.
      const l = left === undefined ? none : span(left), r = right === undefined ? none : span(right), c = span(centre);
      if (left === undefined && right === undefined) {
        // Alone it has the whole row, and moves off the middle for a button.
        const own = flowShare(x1 - x0, c, none);
        if (own === undefined) return undefined;
        limits.set(centre, own[0]);
        continue;
      }
      const half = Math.min(mid - x0, x1 - mid) - rowGap;
      const shared = flowShare(half, [c[0] / 2, c[1] / 2], [Math.max(l[0], r[0]), Math.max(l[1], r[1])]);
      if (shared === undefined) return undefined;
      limits.set(centre, shared[0] * 2);
      if (left !== undefined) limits.set(left, shared[1]);
      if (right !== undefined) limits.set(right, shared[1]);
    }
  }
  // Each part's drawn size in its group's width.
  const sizes: Partial<Record<FlowPart, Sized>> = {};
  for (const g of groups) {
    const icon = g.icon === undefined ? 0 : natural(g.icon).width * k(g.icon);
    if (g.icon !== undefined) sizes[g.icon] = { width: icon, height: natural(g.icon).height * k(g.icon), scale: k(g.icon), slot: icon, cut: false };
    const room = limits.get(g)! - (low && g.icon !== undefined && g.texts.length > 0 ? icon + iconGap : 0);
    for (const p of g.texts) sizes[p] = across(p, natural(p), k(p), room);
  }
  const heightOf = (g: Group): number => {
    const words = stackHeight(g.texts.map((p) => sizes[p]!.height));
    const icon = g.icon === undefined ? undefined : sizes[g.icon]!.height;
    if (low) return Math.max(words, icon ?? 0);
    return stackHeight([...(icon === undefined ? [] : [icon]), ...g.texts.map((p) => sizes[p]!.height)]);
  };
  const out: PlacedParts = {};
  const boxes = new Map<Group, OneLookRect>();
  const put = (g: Group, top: number): void => {
    const [x0, x1] = bounds.get(g)!;
    const mid = low ? (x0 + x1) / 2 : content.x + content.width / 2;
    const h = heightOf(g);
    const spot = `${low ? "m" : g.row}${g.col}` as ArrangeSpot;
    const set = (p: FlowPart, x: number, y: number) => {
      const s = sizes[p]!;
      out[p] = { rect: { x, y, width: s.width, height: s.height }, scale: s.scale, spot, align: ALIGN[g.col], free: false, cut: s.cut, ...(wrapped.includes(p) ? { lines: 2 as const } : {}) };
    };
    const at = (width: number, a: number, b: number): number => (g.col === "l" ? a : g.col === "r" ? b - width : (a + b) / 2 - width / 2);
    let box: readonly [number, number];
    if (low && g.icon !== undefined) {
      const icon = sizes[g.icon]!;
      const words = g.texts.length === 0 ? 0 : Math.max(...g.texts.map((p) => sizes[p]!.slot));
      const wide = icon.width + (words === 0 ? 0 : iconGap + words);
      const x = g.col === "l" ? x0 : g.col === "r" ? x1 - wide : mid - wide / 2;
      box = [x, x + wide];
      const ix = g.col === "r" ? x + wide - icon.width : x;
      set(g.icon, ix, top + (h - icon.height) / 2);
      const a = g.col === "r" ? x : x + icon.width + iconGap;
      let y = top + (h - stackHeight(g.texts.map((p) => sizes[p]!.height))) / 2;
      for (const p of g.texts) {
        set(p, at(sizes[p]!.width, a, a + words), y);
        y += sizes[p]!.height + FLOW_STACK_GAP;
      }
    } else {
      const wide = Math.max(...g.parts.map((p) => sizes[p]!.slot));
      const a = g.col === "l" ? x0 : g.col === "r" ? x1 - wide : Math.max(x0, Math.min(x1 - wide, mid - wide / 2));
      box = [a, a + wide];
      let y = top;
      for (const p of g.parts) {
        set(p, at(sizes[p]!.width, a, a + wide), y);
        y += sizes[p]!.height + FLOW_STACK_GAP;
      }
    }
    boxes.set(g, { x: box[0], y: top, width: box[1] - box[0], height: h });
  };
  const y0 = content.y, y1 = content.y + content.height;
  for (const g of groups) if (heightOf(g) > content.height + FLOW_SLACK) return undefined;
  if (low) {
    for (const g of groups) put(g, (y0 + y1) / 2 - heightOf(g) / 2);
    return out;
  }
  for (const g of groups) if (g.row === "t") put(g, y0);
  for (const g of groups) if (g.row === "b") put(g, y1 - heightOf(g));
  const ends = [...boxes.values()];
  for (const g of groups) {
    if (g.row !== "m") continue;
    // The middle of the room between what stands over it and under it.
    put(g, 0);
    const own = boxes.get(g)!;
    let a = y0, b = y1;
    for (const e of [...ends, ...(button === undefined ? [] : [button])]) {
      if (!(e.x + 0.25 < own.x + own.width && own.x + 0.25 < e.x + e.width)) continue;
      if (e.y + e.height / 2 < (y0 + y1) / 2) a = Math.max(a, e.y + e.height + FLOW_STACK_GAP);
      else b = Math.min(b, e.y - FLOW_STACK_GAP);
    }
    if (own.height > b - a + FLOW_SLACK) return undefined;
    put(g, (a + b) / 2 - own.height / 2);
  }
  const all = [...boxes.values(), ...(button === undefined ? [] : [button])];
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) if (touches(all[i]!, all[j]!)) return undefined;
  return out;
}

/** A text with its size on two lines as its own. */
function onTwo(natural: FlowNatural): FlowNatural {
  return natural.two === undefined ? natural : { ...natural, width: natural.two.width, height: natural.two.height };
}

type Drawn = Pick<Sized, "width" | "scale" | "cut">;

/** The scale a drawn text would be whole at in the room it got. */
function wholeAt(natural: FlowNatural, drawn: Drawn): number {
  return drawn.cut ? drawn.width / natural.width : drawn.scale;
}

/** Whether a text is better on two lines, drawn as `two`, than on one. Whole
 * is always better than cut. */
function betterOnTwo(natural: FlowNatural, one: Drawn, two: Drawn): boolean {
  if (one.cut && !two.cut) return true;
  return wholeAt(onTwo(natural), two) > wholeAt(natural, one) + 0.001;
}

/** A text by itself in a room, up to `asked`: on one line, or on two where
 * one shrinks it too far and the room is high enough. */
function byItself(part: FlowPart, natural: FlowNatural, asked: number, width: number, height: number): Sized & { lines?: 2 } {
  const k = Math.min(asked, height / natural.height);
  const one = across(part, natural, k, width);
  if (natural.two === undefined || !(one.cut || one.scale < k * FLOW_ONE_LINE)) return one;
  const tall = onTwo(natural);
  const k2 = Math.min(asked, height / tall.height);
  if (k2 < Math.min(1, asked) * (1 - FLOW_SHRINK_SOFT / FLOW_SHRINK_OF)) return one;
  const two = across(part, tall, k2, width);
  return betterOnTwo(natural, one, two) ? { ...two, lines: 2 } : one;
}

/** A text at scale `k` in `room` across: smaller by itself while it is too
 * wide, down to its least share, then cut. */
function across(part: FlowPart, natural: FlowNatural, k: number, room: number): Sized {
  const slot = Math.max(natural.width, natural.reserve ?? 0) * k;
  const own = slot <= room ? 1 : Math.max(leastShare(part, natural, k), room / slot);
  const width = natural.width * k * own;
  const cut = width > room + 0.001;
  return { width: cut ? Math.max(0, room) : width, height: natural.height * k * own, scale: k * own, slot: Math.min(slot * own, Math.max(0, room)), cut };
}

function stackHeight(heights: readonly number[]): number {
  return heights.reduce((a, b) => a + b, 0) + FLOW_STACK_GAP * Math.max(0, heights.length - 1);
}

/** The row a button's middle stands in, by thirds of the tile. */
function rowOf(button: OneLookRect, tileHeight: number): Row {
  const y = button.y + button.height / 2;
  return y < tileHeight / 3 ? "t" : y > (tileHeight * 2) / 3 ? "b" : "m";
}

/** The content less a button on one side of it, the smaller side. */
function besideButton(content: OneLookRect, button: OneLookRect): OneLookRect {
  const x0 = content.x, x1 = content.x + content.width;
  if (button.x + button.width / 2 >= (x0 + x1) / 2) return { ...content, width: Math.max(0, Math.min(x1, button.x - FLOW_ROW_GAP) - x0) };
  const left = Math.max(x0, button.x + button.width + FLOW_ROW_GAP);
  return { ...content, x: left, width: Math.max(0, x1 - left) };
}

/** A part placed by its own numbers, at the size it asks for, inside the
 * tile. */
function placeFree(input: FlowInput, part: FlowPart, natural: FlowNatural, entry: FlowEntry): FlowPlaced {
  const { tile, frame } = input;
  const wide = tile.width - 2 * FLOW_EDGE, tall = tile.height - 2 * FLOW_EDGE;
  const spot = entry.spot ?? input.spots[part];
  const col = spot[1] as Col, row = spot[0] as Row;
  let size: Sized & { lines?: 2 };
  if (part === "icon") {
    const k = Math.min(entry.scale ?? 1, wide / natural.width, tall / natural.height);
    size = { width: natural.width * k, height: natural.height * k, scale: k, slot: natural.width * k, cut: false };
  } else {
    size = byItself(part, { ...natural, reserve: 0 }, entry.scale ?? 1, wide, tall);
  }
  const { width, height } = size;
  const x = col === "l" ? frame.x : col === "c" ? frame.x + frame.width / 2 - width / 2 : frame.x + frame.width - width;
  const y = row === "t" ? frame.y : row === "m" ? frame.y + frame.height / 2 - height / 2 : frame.y + frame.height - height;
  const hold = (at: number, length: number, side: number) => Math.min(side - FLOW_EDGE - length, Math.max(FLOW_EDGE, at));
  return {
    rect: { x: hold(x + (entry.dx ?? 0) * tile.width, width, tile.width), y: hold(y + (entry.dy ?? 0) * tile.height, height, tile.height), width, height },
    scale: size.scale, spot, align: ALIGN[col], free: true, cut: size.cut, ...(size.lines === undefined ? {} : { lines: size.lines }),
  };
}

/**
 * Where a tile's parts stand (the README's math):
 *
 * 1. A part with `dx` or `dy` is placed by them, out of every stack.
 * 2. The others gather by spot, by column on a short tile, and stack there.
 * 3. When they do not fit, a part asked bigger than 1 comes back towards 1,
 *    then all get smaller together to 80%. If that is not enough the note is
 *    left out, then the icon, and what is left shrinks to 52%.
 * 4. A name or a note that one line would shrink under 88%, or cut, goes on
 *    two lines where it is bigger so. For a name that would be cut the others
 *    give way: they get smaller to 80%, and the note is left out.
 * 5. A short tile whose name is cut even so gives up spare room for it: its
 *    sides and its gaps, then some of its icon.
 * 6. A tile too small even so shows its icon and one text, and at the last
 *    one part alone.
 */
export function flowLayout(input: FlowInput, flow: TileFlow): FlowLayout {
  const entry = (p: FlowPart): FlowEntry => flow.parts[p] ?? {};
  const shown = flowOrder(flow.order, input.order).filter((p) => input.parts[p] !== undefined);
  const parts: PlacedParts = {};
  for (const p of shown) if (isFree(entry(p))) parts[p] = placeFree(input, p, input.parts[p]!, entry(p));
  const stacked = shown.filter((p) => !isFree(entry(p)));
  const asked = (p: FlowPart) => entry(p).scale ?? 1;
  const place = tried(input, stacked, asked, (p) => entry(p).spot ?? input.spots[p]);
  Object.assign(parts, place);
  const dropped = shown.filter((p) => parts[p] === undefined);
  const full = dropped.length === 0 && shown.every((p) => !parts[p]!.cut && Math.abs(parts[p]!.scale - asked(p)) < 0.0005);
  return { parts, dropped, full };
}

function tried(input: FlowInput, stacked: readonly FlowPart[], asked: (p: FlowPart) => number, spotOf: (p: FlowPart) => ArrangeSpot): PlacedParts {
  if (stacked.length === 0) return {};
  const groupsOf = (parts: readonly FlowPart[]): Group[] => {
    const groups: Group[] = [];
    for (const p of parts) {
      const spot = spotOf(p);
      const col = spot[1] as Col, row = (input.low ? "m" : spot[0]) as Row;
      let g = groups.find((x) => x.col === col && x.row === row);
      if (g === undefined) groups.push((g = { col, row, icon: undefined, texts: [], parts: [] }));
      g.parts.push(p);
      if (p === "icon") g.icon = p;
      else g.texts.push(p);
    }
    return groups;
  };
  /** A short tile's layout with the name cut, once it has given up what the
   * name needs: the first step it is whole at, else the last, where more of
   * the name is read. A name held to one line for want of height, in room
   * enough for each of its halves, gives up nothing when that does not make it
   * whole. */
  const gaveWay = (groups: readonly Group[], tried: Try): PlacedParts => {
    const { out, k, wrapped } = tried;
    if (!input.low || input.still === true || out.name?.cut !== true) return out;
    const two = input.parts.name!.two;
    const ways = two !== undefined && !wrapped.includes("name") ? [wrapped, ["name", ...wrapped] as const] : [wrapped];
    const last = FLOW_GIVE_STEPS + FLOW_GIVE_ICON_STEPS;
    for (let give = 1; give <= last; give++) {
      for (const way of ways) {
        const placed = attempt(input, groups, k, way, give, out);
        if (placed !== undefined && !placed.name!.cut) return placed;
      }
    }
    if (two !== undefined && out.name.lines !== 2 && two.width * out.name.scale <= out.name.rect.width) return out;
    const wide = attempt(input, groups, k, wrapped, last, out);
    return wide !== undefined && wide.name!.rect.width > out.name.rect.width + FLOW_SLACK ? wide : out;
  };
  const ladder = (parts: readonly FlowPart[], shrink: number, gives = false): PlacedParts | undefined => {
    const groups = groupsOf(parts);
    const steps: ((p: FlowPart) => number)[] = [];
    for (let i = parts.some((p) => asked(p) > 1) ? 0 : FLOW_GROW_STEPS; i <= FLOW_GROW_STEPS; i++) {
      const t = (FLOW_GROW_STEPS - i) / FLOW_GROW_STEPS;
      steps.push((p) => (asked(p) > 1 ? 1 + (asked(p) - 1) * t : asked(p)));
    }
    const soft = steps.length + FLOW_SHRINK_SOFT;
    for (let i = 1; i <= shrink; i++) steps.push((p) => Math.min(1, asked(p)) * ((FLOW_SHRINK_OF - i) / FLOW_SHRINK_OF));
    const name = parts.includes("name") && input.parts.name!.two !== undefined;
    const note = parts.includes("note") && input.parts.note!.two !== undefined;
    // A name on two lines may stand beside something it is too wide for on one.
    let early: PlacedParts | undefined;
    for (const [i, k] of steps.entries()) {
      const one = attempt(input, groups, k);
      if (one === undefined) {
        const two = name && early === undefined ? attempt(input, groups, k, ["name"]) : undefined;
        if (two !== undefined && !two.name!.cut) early = two;
        continue;
      }
      const poor = (p: "name" | "note") => one[p]!.cut || one[p]!.scale < k(p) * FLOW_ONE_LINE;
      const better = (two: PlacedParts | undefined, wrapped: readonly FlowPart[]): two is PlacedParts =>
        two !== undefined && wrapped.every((p) => betterOnTwo(input.parts[p]!, drawnOf(one[p]!), drawnOf(two[p]!)));
      if (better(early, ["name"])) return early;
      const long = name && poor("name"), wordy = note && poor("note");
      const done = (tried: Try): PlacedParts => (gives ? gaveWay(groups, tried) : tried.out);
      const asOne: Try = { out: one, k, wrapped: [] };
      if (!long && !wordy) return done(asOne);
      let cut: Try | undefined;
      for (const wrapped of [...(long && wordy ? [["name", "note"] as const] : []), ...(long ? [["name"] as const] : []), ...(wordy ? [["note"] as const] : [])]) {
        const two = attempt(input, groups, k, wrapped);
        if (!better(two, wrapped)) continue;
        if (two.name?.cut !== true) return two;
        cut ??= { out: two, k, wrapped };
      }
      // The others get smaller only for a name that would be cut.
      if (!long || !one.name!.cut) return done(cut ?? asOne);
      for (const smaller of steps.slice(i + 1, soft)) {
        const two = attempt(input, groups, smaller, ["name"]);
        if (!better(two, ["name"])) continue;
        if (!two.name!.cut) return two;
        cut ??= { out: two, k: smaller, wrapped: ["name"] };
      }
      return done(cut ?? asOne);
    }
    return early;
  };
  const icon = stacked.includes("icon");
  const texts = stacked.filter((p) => p !== "icon");
  // The icon is what the tile is for when it is asked bigger than every text.
  const iconLeads = icon && texts.every((p) => asked("icon") > asked(p));
  const sets: FlowPart[][] = [[...stacked]];
  const spareNote = texts.includes("note") && stacked.length > 1 && input.parts.note!.keep !== true;
  if (spareNote) sets.push(stacked.filter((p) => p !== "note"));
  const last = sets[sets.length - 1]!;
  if (icon && last.length > 1 && !iconLeads && input.parts.icon!.keep !== true) sets.push(last.filter((p) => p !== "icon"));
  const shrinkOf = (i: number) => (i === sets.length - 1 ? FLOW_SHRINK_HARD : FLOW_SHRINK_SOFT);
  for (let i = 0; i < sets.length; i++) {
    const out = ladder(sets[i]!, shrinkOf(i));
    if (out === undefined) continue;
    if (i === 0 && spareNote && out.name?.cut === true) {
      // The note goes before a name is cut that has room for two lines.
      const whole = ladder(sets[1]!, shrinkOf(1));
      if (whole?.name?.lines === 2 && !whole.name.cut) return whole;
    }
    return out.name?.cut === true ? ladder(sets[i]!, shrinkOf(i), true) ?? out : out;
  }
  // One text: the name, or the value where the key makes it the bigger.
  const text = texts.includes("name") && !(texts.includes("state") && asked("state") > asked("name")) ? "name" : texts.includes("state") ? "state" : texts[0];
  if (icon && text !== undefined && texts.length > 1) {
    const out = ladder(["icon", text], FLOW_SHRINK_HARD, true);
    if (out !== undefined) return out;
  }
  const alone: FlowPart = text === undefined || (icon && (iconLeads || input.parts.icon!.keep === true)) ? "icon" : text;
  return { [alone]: single(input, alone, asked(alone), spotOf(alone)) };
}

const drawnOf = (p: FlowPlaced): Drawn => ({ width: p.rect.width, scale: p.scale, cut: p.cut });

/** One part alone in the content, as big as fits up to what it asks for. */
function single(input: FlowInput, part: FlowPart, asked: number, spot: ArrangeSpot): FlowPlaced {
  const content = input.button === undefined || !input.low ? input.content : besideButton(input.content, input.button);
  const natural = input.parts[part]!;
  const col = spot[1] as Col, row = (input.low ? "m" : spot[0]) as Row;
  let size: Omit<Sized, "slot"> & { lines?: 2 };
  if (part === "icon") {
    const k = Math.min(asked, content.height / natural.height, content.width / natural.width);
    size = { width: natural.width * k, height: natural.height * k, scale: k, cut: false };
  } else {
    size = byItself(part, natural, asked, content.width, content.height);
  }
  const { width, height } = size;
  return {
    rect: {
      x: col === "l" ? content.x : col === "c" ? content.x + (content.width - width) / 2 : content.x + content.width - width,
      y: row === "t" ? content.y : row === "m" ? content.y + (content.height - height) / 2 : content.y + content.height - height,
      width, height,
    },
    scale: size.scale, spot: `${row}${col}` as ArrangeSpot, align: ALIGN[col], free: false, cut: size.cut,
    ...(size.lines === undefined ? {} : { lines: size.lines }),
  };
}
