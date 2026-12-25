// Whole styles in the panel: paper, brass, neon (the app repo's
// docs/many_more_looks_plan_2026-12.md, "Whole styles"). A style changes how a
// tile looks, never what it does. `dresses.json` is the table of record.
//
// A style is one file, `<id>.ts`, that exports one `LiveDressStill`. Its parts
// are the app's (`LiveDress` in LiveDress.swift): a ground, a frame for a face
// that is a picture, a tile drawn from plain facts, and the page behind.
// `parts.ts` has a plain version of each and the helpers to draw a better one.
//
// This file and all it imports come with the first tile or page that wears a
// style (`load.ts`), so nothing of the first load may import it but as a type.

import type { TemplateResult } from "lit";
import table from "../../dresses.json";
import type { LiveBox } from "../kit.js";
import { bigtypeDress } from "./bigtype.js";
import { blueprintDress } from "./blueprint.js";
import { brassDress } from "./brass.js";
import { glassDress } from "./glass.js";
import { inkDress } from "./ink.js";
import { lacquerDress } from "./lacquer.js";
import { lcdDress } from "./lcd.js";
import { linenDress } from "./linen.js";
import { marbleDress } from "./marble.js";
import { neonDress } from "./neon.js";
import { paperDress } from "./paper.js";
import { pixelDress } from "./pixel.js";
import type { LivePlain, LiveTone } from "./plain.js";
import { porcelainDress } from "./porcelain.js";
import { toyDress } from "./toy.js";

/** The kinds of words a style has letters for. */
export type LiveLetters = "name" | "small" | "value" | "big";

/** A style's letters, as `dresses.json` has them (its `reads.type`). */
export interface LiveDressType {
  /** Font files without their ending: `dress-paper`. */
  regular: string;
  bold?: string;
  small?: string;
  figures?: string;
  /** How large beside our own letters for the same look. */
  size: number;
  tracking: number;
  /** The tracking of a value and of a big one, of its size. */
  tight: readonly [number, number];
  /** The sizes of the mock, [iPhone, watch]. */
  points: Readonly<Record<LiveLetters, readonly [number, number]>>;
  weightFor: Readonly<Record<LiveLetters, string>>;
  /** Every figure is as wide as the next. */
  tabular: boolean;
  /** The width of the widest figure, of its size. */
  digit: number;
  lacks: readonly string[];
}

export interface LiveDressPicture {
  file: string;
  /** The size to draw it at. */
  points: readonly [number, number];
  tiles: boolean | "x";
  /** Lets the ground through. */
  clear: boolean;
}

/** A gradient: from `angle` as in CSS, round `center`, or a cone. */
export interface LiveDressPaint {
  color?: string;
  angle?: number;
  center?: readonly [number, number];
  radius?: number;
  conic?: number;
  stops?: readonly (readonly [number, string])[];
}

export interface LiveDressLine { color: string; width: number; edge?: "top" | "bottom"; inset?: number; blur?: number }
export interface LiveDressShadow { color: string; x?: number; y?: number; blur: number }

export interface LiveDressGround extends LiveDressPaint {
  color: string;
  picture?: string;
  gradient?: LiveDressPaint;
  over?: readonly LiveDressPaint[];
  grid?: { color: string; width: number; step: readonly [number, number] };
  dither?: readonly [string, string];
  /** Where on the picture a tile is cut from, one after the other. */
  offsets?: readonly (readonly [number, number])[];
  watchScale?: number;
}

/** How a part is drawn where a list of colors is too little. A style reads its
 * own words here (`cardDark`, `lineWidths`) through `any` of the table. */
export interface LiveDressParts {
  ground: LiveDressGround;
  rim: readonly LiveDressLine[];
  shadow: readonly LiveDressShadow[];
  textShadow?: LiveDressShadow;
  knob?: LiveDressPaint;
  button?: LiveDressPaint;
  fill?: LiveDressPaint;
  [part: string]: any;
}

/** One style of the table. */
export interface LiveDressLook {
  id: string;
  name: string;
  line: string;
  /** Its ground is bright: dark words. */
  isLight: boolean;
  /** The page behind is bright, where that is not as the ground. */
  pageIsLight?: boolean;
  radius: number;
  radiusWatch: number;
  sample: { ground: string; ink: string; accent: string };
  /** By part, or `part.tone`. */
  colors: Readonly<Record<string, readonly string[]>>;
  type: LiveDressType;
  pictures?: Readonly<Record<string, LiveDressPicture>>;
  parts: LiveDressParts;
}

/** What a style's drawing is given beside the plain facts. */
export interface LiveDressDraw {
  look: LiveDressLook;
  /** The tile's room in points. */
  box: LiveBox;
  /** Its corners, in points. */
  radius: number;
  tone: LiveTone;
  /** A number of the tile's own, 0 to 1: two tiles are not cut from the same
   * place of a material. */
  seed: number;
  /** A part's color, that of a tone where the style has one: `ground.on`, else
   * `ground`. */
  color: (part: string, tone?: LiveTone | string) => string;
  /** All of a part's colors, for a gradient. */
  colors: (part: string, tone?: LiveTone | string) => readonly string[];
  /** A picture of the table by its name, as CSS: `url("...")`. */
  picture: (name: string) => string;
  /** The id of a gradient or a clip in this tile's SVG: the same name gives the
   * same id, and no other tile has it. */
  id: (name: string) => string;
  /** An SF Symbol, its longer side `size` points, in the color of the words
   * around it. */
  symbol: (name: string, size: number) => TemplateResult;
}

/** One style. All of it is drawn in points, in a box of `d.box.w` by `d.box.h`
 * whose corners are cut after. Pure: the same facts give the same picture. */
export interface LiveDressStill {
  id: string;
  /** Its CSS, every rule under `.dx-<id>`. */
  styles: string;
  /** The material a tile stands on. */
  ground: (d: LiveDressDraw) => TemplateResult;
  /** Round a face that is a picture of its own, over its edge. */
  frame: (d: LiveDressDraw) => TemplateResult;
  /** A tile that said what it shows, all of it but the ground. */
  tile: (plain: LivePlain, d: LiveDressDraw) => TemplateResult;
  /** Behind the tiles, on the whole page. Quiet: words of the page lie on it. */
  page: (d: LiveDressDraw) => TemplateResult;
}

export type { LivePlain, LiveTone } from "./plain.js";
export { plainOf } from "./facts.js";
export { dressDraw } from "./parts.js";
export { type DressedPicture, dressSeed, dressedGround, dressedPicture, dressedPlain } from "./render.js";

export interface LiveDressed { look: LiveDressLook; still: LiveDressStill }

const STILLS: readonly LiveDressStill[] = [
  paperDress, inkDress, brassDress, porcelainDress, linenDress, marbleDress, lacquerDress,
  neonDress, pixelDress, glassDress, bigtypeDress, toyDress, lcdDress, blueprintDress,
];

export const LIVE_DRESS_LOOKS = table.dresses as unknown as readonly LiveDressLook[];

/** The styles of this build, by id, in the table's order. */
export const LIVE_DRESSES: ReadonlyMap<string, LiveDressed> = new Map(LIVE_DRESS_LOOKS.flatMap((look) => {
  const still = STILLS.find((one) => one.id === look.id);
  return still === undefined ? [] : [[look.id, { look, still }] as const];
}));
