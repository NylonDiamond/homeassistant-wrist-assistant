// The bright line at the edge of a slider tile's fill, and the words and icon
// it meets. Drawn straight through them it reads as a strike, so it leaves them
// out, and what it would cross is drawn at full strength on both sides.
//
// The iPhone and the watch do the same sum, held to one file of cases
// (`test/fixtures-arrange/slider-edge.json`). All of it is in the points the
// tile is laid out in.

import type { FlowPart } from "./arrange.js";
import type { OneLookRect } from "./layout.js";

/** How near over or under a part the line still crosses it. */
const NEAR = 2;
/** The line stops this far before a part and goes on this far after it. */
const GAP = 4;
/** A shorter piece of the line is a speck, and is left out. */
const SPECK = 4;
/** An end at a part fades over this much. */
const FADE = 6;

export interface SliderEdgePiece {
  from: number;
  to: number;
}

export interface SliderEdge {
  /** The parts the line meets, in the order they were given. */
  crossed: FlowPart[];
  /** What is left of the line, from left to right. */
  edge: SliderEdgePiece[];
}

/** The line of a tile filled to `level` (0 to 100), over the boxes its parts
 * are drawn in. */
export function sliderEdge(size: { width: number; height: number }, level: number, parts: readonly { part: FlowPart; rect: OneLookRect }[]): SliderEdge {
  if (level <= 1 || level >= 99) return { crossed: [], edge: [] };
  const y = (size.height * (100 - level)) / 100;
  // A box's ends are sums of their own, so a hair over still counts.
  const met = parts.filter(({ rect }) => y >= rect.y - NEAR - 1e-6 && y <= rect.y + rect.height + NEAR + 1e-6);
  const edge: SliderEdgePiece[] = [];
  let from = 0;
  const upTo = (to: number) => { if (to - from >= SPECK - 1e-6) edge.push({ from, to }); };
  for (const { rect } of [...met].sort((a, b) => a.rect.x - b.rect.x)) {
    upTo(Math.min(size.width, rect.x - GAP));
    from = Math.max(from, rect.x + rect.width + GAP);
  }
  upTo(size.width);
  return { crossed: met.map(({ part }) => part), edge };
}

/** A piece's color along it: soft where it stops at a part, not at the tile's
 * sides. In CSS px, `s` of them a point. */
export function sliderEdgeCss(piece: SliderEdgePiece, width: number, s: number, color: string): string {
  const left = piece.from > 0;
  const right = piece.to < width;
  const long = piece.to - piece.from;
  const fade = Math.min(FADE, left && right ? long / 2 : long) * s;
  const px = (n: number) => `${Math.round(n * 100) / 100}px`;
  if (!left && !right) return color;
  return `linear-gradient(90deg, ${[
    ...(left ? ["transparent", `${color} ${px(fade)}`] : [color]),
    ...(right ? [`${color} ${px(long * s - fade)}`, "transparent"] : [color]),
  ].join(", ")})`;
}
