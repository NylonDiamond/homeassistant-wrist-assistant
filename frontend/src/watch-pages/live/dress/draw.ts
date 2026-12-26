// The drawing board of the seven bold styles (neon, pixel, glass, bigtype, toy,
// lcd, blueprint): shapes as SVG paths, words that fit, and `compose`, which
// finds the place of every part of a tile. A style then only says what a part
// looks like (`Skin`).

import { type SVGTemplateResult, type TemplateResult, html, nothing, svg } from "lit";
import { clamp } from "../kit.js";
import type { LiveDressDraw, LiveLetters } from "./index.js";
import { halves, fitWords, sizeOf, toneColor, wide, keyWords } from "./parts.js";
import { isHalfWay, wholeKeys, type LivePlain, type LivePlainButton, type LivePlainRow } from "./plain.js";

export type Svg = SVGTemplateResult | typeof nothing;
export interface Rect { x: number; y: number; w: number; h: number }

// ── shapes ───────────────────────────────────────────────────────────────

export const r1 = (value: number): number => Number(value.toFixed(1));
const r2 = (value: number): number => Number(value.toFixed(2));
/** Whichever is the phone's or the watch's. */
export const pick = (d: LiveDressDraw, phone: number, watch: number): number => (d.box.watch ? watch : phone);

/** A place on a circle; 0 degrees is at the top. */
export function polar(x: number, y: number, r: number, degrees: number): readonly [number, number] {
  const a = ((degrees - 90) * Math.PI) / 180;
  // Finer than the rest: a rounded place would bend a small circle.
  return [r2(x + r * Math.cos(a)), r2(y + r * Math.sin(a))];
}
export function arc(x: number, y: number, r: number, from: number, to: number): string {
  const [a, b] = [polar(x, y, r, from), polar(x, y, r, to)];
  if (to - from < 0.5) return "";
  if (to - from >= 359.9) { const half = polar(x, y, r, from + 180); return `M${a}A${r2(r)} ${r2(r)} 0 1 1 ${half}A${r2(r)} ${r2(r)} 0 1 1 ${a}z`; }
  return `M${a}A${r2(r)} ${r2(r)} 0 ${to - from > 180 ? 1 : 0} 1 ${b}`;
}
export const disc = (x: number, y: number, r: number): string => arc(x, y, r, 0, 360);
/** A slice of a ring, or of a whole disc where `inner` is 0. */
export const wedge = (x: number, y: number, inner: number, outer: number, from: number, to: number): string => {
  if (to - from >= 359.9) return disc(x, y, outer);
  const big = to - from > 180 ? 1 : 0;
  return `M${polar(x, y, outer, from)}A${r2(outer)} ${r2(outer)} 0 ${big} 1 ${polar(x, y, outer, to)}L${polar(x, y, inner, to)}${inner > 0.5 ? `A${r2(inner)} ${r2(inner)} 0 ${big} 0 ${polar(x, y, inner, from)}` : ""}z`;
};
export function box(x: number, y: number, w: number, h: number, r: number): string {
  const c = r1(clamp(r, 0, Math.min(w, h) / 2));
  return `M${r1(x + c)} ${r1(y)}h${r1(w - 2 * c)}a${c} ${c} 0 0 1 ${c} ${c}v${r1(h - 2 * c)}a${c} ${c} 0 0 1 ${-c} ${c}h${r1(2 * c - w)}a${c} ${c} 0 0 1 ${-c} ${-c}v${r1(2 * c - h)}a${c} ${c} 0 0 1 ${c} ${-c}z`;
}
export const shape = (d: string, fill: string, opacity = 1): Svg => (d === "" ? nothing : svg`<path d=${d} fill=${fill} opacity=${opacity} />`);
export const stroke = (d: string, color: string, width: number, opacity = 1, dash = ""): Svg =>
  (d === "" ? nothing : svg`<path d=${d} fill="none" stroke=${color} stroke-width=${r1(width)} stroke-dasharray=${dash || "none"} stroke-linejoin="round" stroke-linecap=${dash === "" ? "round" : "butt"} opacity=${opacity} />`);

/** Stops of a gradient: place, color, strength. */
export type Stop = readonly [number, string, number?];
const stopsOf = (stops: readonly Stop[]) => stops.map(([at, color, strong = 1]) => svg`<stop offset=${at} stop-color=${color} stop-opacity=${strong} />`);
/** From the top down over the shape it paints. */
export const down = (id: string, ...stops: Stop[]): Svg => svg`<linearGradient id=${id} x2="0" y2="1">${stopsOf(stops)}</linearGradient>`;
export const round = (id: string, x: number, y: number, r: number, ...stops: Stop[]): Svg => svg`<radialGradient id=${id} gradientUnits="userSpaceOnUse" cx=${r1(x)} cy=${r1(y)} r=${r1(r)}>${stopsOf(stops)}</radialGradient>`;

const hex = (color: string): number[] => {
  const rgb = /^rgb\((.+)\)$/.exec(color)?.[1];
  return rgb !== undefined ? rgb.split(",").map(Number) : [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
};
/** Between two solid colors. */
export function mix(a: string, b: string, share: number): string {
  const to = hex(b);
  return `#${hex(a).map((v, i) => Math.round(v + (to[i]! - v) * share).toString(16).padStart(2, "0")).join("")}`;
}

/** A line through the places of a past, bent and not broken. Gaps stay open. */
export function curveOf(places: readonly (readonly [number, number] | undefined)[]): string {
  let path = "";
  let run: (readonly [number, number])[] = [];
  const end = () => {
    if (run.length > 1) {
      path += `M${run[0]!.map(r1).join(" ")}`;
      for (let i = 1; i < run.length - 1; i++) path += `Q${run[i]!.map(r1).join(" ")} ${r1((run[i]![0] + run[i + 1]![0]) / 2)} ${r1((run[i]![1] + run[i + 1]![1]) / 2)}`;
      path += `L${run.at(-1)!.map(r1).join(" ")}`;
    }
    run = [];
  };
  for (const place of places) if (place === undefined) end(); else run.push(place);
  end();
  return path;
}

/** The values of a chart in a room, about `most` of them: each the mean of its
 * stretch. */
export function thin(values: readonly (number | undefined)[], most: number): (number | undefined)[] {
  if (values.length <= most) return [...values];
  return Array.from({ length: most }, (_, i) => {
    const part = values.slice(Math.floor((i * values.length) / most), Math.max(Math.floor((i * values.length) / most) + 1, Math.floor(((i + 1) * values.length) / most))).filter((v): v is number => v !== undefined);
    return part.length === 0 ? undefined : part.reduce((a, b) => a + b, 0) / part.length;
  });
}
export const placesIn = (values: readonly (number | undefined)[], r: Rect): (readonly [number, number] | undefined)[] =>
  values.map((v, i) => (v === undefined ? undefined : [r.x + (r.w * i) / Math.max(1, values.length - 1), r.y + r.h * (1 - clamp(v, 0, 1))]));

// ── what a tile says ─────────────────────────────────────────────────────

/** The tile's color by what it is: a clock, music and a number have their own. */
export type Mood = "rest" | "off" | "on" | "warm" | "cool" | "good" | "bad" | "open" | "time" | "music" | "number";
export function moodOf(plain: LivePlain): Mood {
  const { tone, kind } = plain;
  if (plain.isGone) return "off";
  const speaks = tone === "bad" || tone === "open" || tone === "good";
  if (kind.is === "chart") return tone === "on" || tone === "rest" ? "number" : tone;
  if (tone === "rest") return kind.is === "words" || kind.is === "list" ? "rest" : "off";
  if (kind.is === "clock") return speaks ? tone : "time";
  if (kind.is === "player") return "music";
  return tone;
}
/** A lamp is drawn as one. Anything else with a level has its own sign. */
export const isLamp = (plain: LivePlain): boolean => /^(lightbulb|lamp|light)/.test(plain.icon);
export const shownValue = (plain: LivePlain): string => (plain.isGone && plain.value === "" ? "?" : plain.value);
export const unitOf = (plain: LivePlain): string => (/^°[CF]$/.test(plain.unit) ? "°" : plain.unit);
/** How far a tile's own thing is, for a ring round its sign. */
export function shareOf(plain: LivePlain): number | undefined {
  const { kind } = plain;
  return kind.is === "level" || kind.is === "player" ? kind.share : kind.is === "dial" ? (kind.now ?? kind.target) : kind.is === "clock" ? kind.left : undefined;
}
/** "1:24", of a slide's or a clock's own words too. */
export const isFigures = (words: string): boolean => /^[-\d.,:°\s]+$/.test(words);

// ── words ────────────────────────────────────────────────────────────────

export interface Say {
  at?: "start" | "middle" | "end";
  size?: number;
  color?: string;
  unit?: string;
  least?: number;
  style?: string;
}
export interface Said { body: Svg; w: number; size: number; words: string }

/** The share of a unit beside its value: small, and a word of its own smaller. */
const unitShare = (unit: string): number => (unit === "" ? 0 : /^[%°]/.test(unit) ? 0.62 : 0.52);
export const unitWide = (d: LiveDressDraw, unit: string, size: number): number => (unit === "" ? 0 : wide(d, unit, size * unitShare(unit)) + size * (/^[%°]/.test(unit) ? 0.04 : 0.14));

/** The words and the size that fit `room`, with their unit. */
export function fitSaid(d: LiveDressDraw, part: LiveLetters, text: string, room: number, size: number, unit = "", least = 0.78): { words: string; size: number; w: number } {
  const whole = wide(d, text, size, part) + unitWide(d, unit, size);
  const share = whole === 0 ? 1 : wide(d, text, size, part) / whole;
  const fit = fitWords(d, text, room * share, size, part, least);
  return { ...fit, w: wide(d, fit.words, fit.size, part) + unitWide(d, unit, fit.size) };
}

/** One line of words on its baseline, as large as fits. The class is what the
 * harness knows words by. */
export function say(d: LiveDressDraw, part: LiveLetters, text: string, x: number, y: number, room: number, o: Say = {}): Said {
  const unit = o.unit ?? "";
  const fit = fitSaid(d, part, text, room, o.size ?? sizeOf(d, part), unit, o.least);
  if (text === "") return { body: nothing, w: 0, size: fit.size, words: "" };
  return { body: written(part, fit.words, x, y, fit.size, o.color ?? d.color(part === "small" ? "soft" : "ink"), { ...o, unit }), w: fit.w, size: fit.size, words: fit.words };
}
/** The word of a round key, on two lines where one is too narrow for it. */
export function sayKey(d: LiveDressDraw, word: string, x: number, y: number, room: number, size: number, color: string): Svg {
  const fit = keyWords(d, word, room, size);
  const step = fit.size * 1.05;
  return svg`${fit.lines.map((one, i) => written("name", one, x, y + fit.size * 0.35 + (i - (fit.lines.length - 1) / 2) * step, fit.size, color, { at: "middle" }))}`;
}
/** Words that are known to fit. `ghost`: another drawing of the same words, for
 * a glow or a shadow. */
export function written(part: LiveLetters, text: string, x: number, y: number, size: number, color: string, o: Say & { ghost?: string } = {}): Svg {
  const unit = o.unit ?? "";
  const body = unit === "" ? text : svg`${text}<tspan font-size=${r1(size * unitShare(unit))} dx=${/^[%°]/.test(unit) ? size * 0.04 : size * 0.14} dy=${unit.startsWith("°") ? -size * 0.2 : 0} style="font-family:var(--f-name);letter-spacing:0">${unit}</tspan>`;
  const anchor = o.at ?? "start";
  return o.ghost === undefined
    ? svg`<text class=${`w-${part}`} x=${r1(x)} y=${r1(y)} font-size=${r1(size)} text-anchor=${anchor} style=${`fill:${color};${o.style ?? ""}`}>${body}</text>`
    : svg`<text class=${`gh-${part}`} aria-hidden="true" x=${r1(x)} y=${r1(y)} font-size=${r1(size)} text-anchor=${anchor} style=${`font-family:var(--f-${part});letter-spacing:var(--t-${part === "small" ? "name" : part});fill:${color};${o.ghost}`}>${body}</text>`;
}

/** An SF Symbol round a middle. */
export const sign = (d: LiveDressDraw, name: string, x: number, y: number, size: number, color: string, more = ""): Svg =>
  svg`<g transform=${`translate(${r1(x - size / 2)} ${r1(y - size / 2)})`} style=${`color:${color};${more}`}>${d.symbol(name, r1(size))}</g>`;

/** A player's cover over the style's own drawing, which stays where the picture
 * does not come. */
export function cover(d: LiveDressDraw, plain: LivePlain, r: Rect, radius: number): Svg {
  const picture = plain.kind.is === "player" ? plain.kind.picture : undefined;
  if (picture === undefined || picture === "") return nothing;
  return svg`<clipPath id=${d.id("cover")}><path d=${box(r.x, r.y, r.w, r.h, radius)} /></clipPath><image href=${picture} x=${r1(r.x)} y=${r1(r.y)} width=${r1(r.w)} height=${r1(r.h)} preserveAspectRatio="xMidYMid slice" clip-path=${`url(#${d.id("cover")})`} />`;
}

/** The whole tile as one drawing in points. */
export const sheet = (d: LiveDressDraw, body: unknown, cls = "g"): TemplateResult =>
  html`<svg class=${cls} width=${r2(d.box.w)} height=${r2(d.box.h)} viewBox=${`0 0 ${r2(d.box.w)} ${r2(d.box.h)}`} style="display:block;overflow:hidden">${body}</svg>`;

// ── where everything goes ────────────────────────────────────────────────

/** What a style's parts look like. `compose` says where. */
export interface Skin {
  d: LiveDressDraw;
  plain: LivePlain;
  /** From the tile's edge to its words. */
  pad: number;
  /** Words stand in the middle, or at the left as in a title block. */
  at: "start" | "middle";
  /** The height of a capital, of its size. */
  cap: number;
  /** One line of words. `lit` is the value. */
  word: (part: LiveLetters, text: string, x: number, y: number, room: number, o: Say & { lit?: boolean }) => Said;
  /** Whether the thing's own drawing holds the value. */
  holds: boolean;
  /** The thing itself in its room: a lamp, a dial, a clock, a key, a sign. */
  art: (r: Rect, held: boolean) => Svg;
  /** The thing's sign in a small disc. */
  badge: (x: number, y: number, r: number) => Svg;
  key: (button: LivePlainButton, x: number, y: number, r: number) => Svg;
  /** `all` goes to the tile's edges; `parted` has words at both sides above. */
  chart: (r: Rect, all: Rect, parted: boolean) => Svg;
  /** The groove and the knob in it, `r` its room. */
  slide: (r: Rect, arrows: Rect | undefined) => Svg;
  /** How loud, or how far the song is. */
  loud: (r: Rect) => Svg;
  /** Behind a row of a list: `r` is all of it, `side` the room of its sign. */
  row: (row: LivePlainRow, r: Rect, index: number, side: number) => Svg;
  rowColor: (row: LivePlainRow) => string;
  /** A row's sign, where it has not the color of its words. */
  rowSign?: (row: LivePlainRow) => string;
  /** Behind the words that lie on a groove. */
  tag?: (r: Rect) => Svg;
  /** "Front Door Locked" on one line, and not "Locked Front Door". */
  nameFirst?: boolean;
  /** Under the words at the foot, or at the right of a wide tile. */
  under?: (r: Rect) => Svg;
  /** The room of the drawing over the words begins at the tile's edge. */
  bleeds?: boolean;
}

export interface Line { part: LiveLetters; text: string; unit?: string; size: number; lit?: boolean; color?: string }
interface Placed extends Line { y: number }

/** How high a line of words is. */
const lineOf = (s: Skin, line: Line): number => line.size * (s.cap + (line.lit === true ? 0.42 : 0.5));

/** Lines from the most to the least that matters, in the order they are read:
 * those that fit `high`. A long name takes two lines where there is room. */
export function stack(s: Skin, lines: readonly (Line & { rank: number })[], room: number, high: number): { lines: Placed[]; h: number } {
  const said = lines.filter((one) => one.text !== "");
  const kept = new Map<Line, readonly [string, string] | undefined>();
  let h = 0;
  for (const one of [...said].sort((a, b) => a.rank - b.rank)) {
    const mine = lineOf(s, one);
    if (h + mine > high + 0.5 && kept.size > 0) break;
    const whole = wide(s.d, one.text, one.size, one.part) + unitWide(s.d, one.unit ?? "", one.size);
    const pair = isFigures(one.text) || whole * 0.8 <= room || h + mine * 2 > high + 0.5 ? undefined : halves(s.d, one.text, one.size, one.part);
    // The least of the lines is whole or not there.
    if (one.rank > 1 && (pair === undefined ? whole * 0.78 > room : pair.some((half) => wide(s.d, half, one.size, one.part) * 0.78 > room))) continue;
    kept.set(one, pair);
    h += pair === undefined ? mine : mine * 2;
  }
  const out: Line[] = said.flatMap((one) => {
    if (!kept.has(one)) return [];
    const pair = kept.get(one);
    return pair === undefined ? [one] : [{ ...one, text: pair[0], unit: "" }, { ...one, text: pair[1] }];
  });
  let y = 0;
  const placed = out.map((one) => {
    const mine = lineOf(s, one);
    const at = y + (mine + one.size * s.cap) / 2;
    y += mine;
    return { ...one, y: at };
  });
  return { lines: placed, h };
}
export const writeAll = (s: Skin, lines: readonly Placed[], x: number, y: number, room: number, at: "start" | "middle" | "end") =>
  lines.map((one) => s.word(one.part, one.text, x, y + one.y, room, { at, size: one.size, ...(one.unit === undefined ? {} : { unit: one.unit }), ...(one.lit === true ? { lit: true } : {}), ...(one.color === undefined ? {} : { color: one.color }) }).body);

/** Large tiles have larger words. */
export const growth = (d: LiveDressDraw): number => clamp(Math.min(d.box.w / pick(d, 190, 100), d.box.h / pick(d, 165, 84)), 1, 1.4);
export const isBar = (d: LiveDressDraw, wideBy = 1.45): boolean => d.box.h < pick(d, 84, 62) && d.box.w > d.box.h * wideBy;

export function compose(s: Skin): Svg {
  const is = s.plain.kind.is;
  if (isBar(s.d)) {
    const free = s.d.box.w - s.d.box.h;
    const isHalf = isHalfWay(s.plain.kind);
    if (is === "slide" && !isHalf && free >= pick(s.d, 56, 44)) return slideBar(s);
    if (is === "slide" && !isHalf && s.d.box.h >= pick(s.d, 80, 56)) return slideCard(s);
    if (is === "chart" && s.d.box.w >= pick(s.d, 150, 90)) return chartBar(s);
    return wordBar(s);
  }
  // Nearly square and very small: what it says and its name.
  if (s.d.box.h < pick(s.d, 60, 48)) return smallCard(s);
  if (is === "chart") return chartCard(s);
  if (is === "player") return playerCard(s);
  if (is === "slide") return slideCard(s);
  if (is === "list") return listCard(s);
  return s.d.box.w > s.d.box.h * 1.5 ? wideCard(s) : highCard(s);
}

type Ranked = Line & { rank: number };
/** The lines of a tile: its value, its name, and what it does. */
function linesOf(s: Skin, held: boolean, grow = growth(s.d)): Ranked[] {
  const { d, plain } = s;
  const name: Ranked = { part: "name", text: plain.name, size: sizeOf(d, "name") * grow, rank: held ? 0 : 1 };
  const small: Ranked = { part: "small", text: plain.line, size: sizeOf(d, "small") * grow, rank: 2 };
  if (held) return [name, small];
  const value: Ranked = { part: "value", text: shownValue(plain), unit: unitOf(plain), size: sizeOf(d, "value") * grow, rank: 0, lit: true };
  return s.at === "start" ? [name, value, small] : [value, name, small];
}

/** The keys that have room in a row, three at the most. */
const keysThatFit = (all: readonly LivePlainButton[], w: number, r: number): LivePlainButton[] =>
  wholeKeys(all, all.slice(0, Math.max(0, Math.min(3, Math.floor((w + r * 0.55) / (2.55 * r))))));
/** Room for a row of keys, and how they stand in it. */
function keysIn(s: Skin, x: number, y: number, w: number, r: number, at: "start" | "middle" | "end", of = s.plain.buttons): Svg {
  const gap = r * 0.55;
  const keys = keysThatFit(of, w, r);
  const all = keys.length * (2 * r + gap) - gap;
  const from = at === "start" ? x : at === "middle" ? x + (w - all) / 2 : x + w - all;
  return svg`${keys.map((key, i) => s.key(key, from + r + i * (2 * r + gap), y, r))}`;
}

/** The drawing over the words. */
function highCard(s: Skin): Svg {
  const { d, plain } = s;
  const { w, h } = d.box;
  const grow = growth(d);
  const keyR = pick(d, 19, 14) * Math.min(grow, 1.2);
  const hasKeys = h >= pick(d, 215, 118) && keysThatFit(plain.buttons, w - s.pad * 2, keyR).length > 0;
  const keyRoom = hasKeys ? keyR * 2 + pick(d, 12, 7) : 0;
  const least = pick(d, 40, 21);
  const foot = pick(d, 10, s.bleeds === true ? 6 : 5);
  const free = h - s.pad * 0.7 - foot - keyRoom;
  const held = s.holds && free - sizeOf(d, "name") * 1.2 >= pick(d, 58, 34) && w >= pick(d, 78, 44);
  const lines = linesOf(s, held, grow);
  const room = w - s.pad * 2;
  // The name comes before a drawing: with no room for both, a small sign.
  const must = lines.slice().sort((a, b) => a.rank - b.rank).slice(0, held ? 1 : 2).reduce((sum, one) => (one.text === "" ? sum : sum + lineOf(s, one)), 0);
  const shows = free - must >= least && w >= pick(d, 72, 42);
  if (!shows) return smallCard(s);
  const isCut = (one: Placed) => one.part === "name" && fitSaid(d, "name", one.text, room, one.size).words !== one.text;
  // Where the name would be cut, the drawing and the smallest line give way.
  const tries = [[1, 1, 2], [0.8, 0.92, 1], [0.62, 0.84, 1]].map(([part, size, most]) =>
    stack(s, lines.filter((one) => one.rank <= most!).map((one) => ({ ...one, size: one.size * size! })), room, free - least * part!));
  const words = tries.find((one) => !one.lines.some(isCut)) ?? tries[0]!;
  const top = h - foot - keyRoom - words.h;
  const x = s.at === "middle" ? w / 2 : s.pad;
  const gap = pick(d, 5, 2);
  const art: Rect = s.bleeds === true ? { x: 0, y: 0, w, h: top - gap } : { x: s.pad * 0.7, y: s.pad * 0.7, w: w - s.pad * 1.4, h: top - gap - s.pad * 0.7 };
  return svg`${s.art(art, held)}${s.under?.({ x: 0, y: top - gap, w, h: h - top + gap }) ?? nothing}${writeAll(s, words.lines, x, top, room, s.at)}${hasKeys ? keysIn(s, s.pad, h - foot - keyR - 1, room, keyR, s.at) : nothing}`;
}

/** The sign beside the value, the name under them. */
function smallCard(s: Skin): Svg {
  const { d, plain } = s;
  const { w, h } = d.box;
  const pad = s.pad * 0.75, room = w - pad * 2;
  const r = Math.min(pick(d, 15, 10), h * 0.2), gap = pick(d, 7, 4);
  const vs = sizeOf(d, "value"), value = shownValue(plain), unit = unitOf(plain);
  const least = value === "" ? 0 : isFigures(value) ? vs * 0.8 : vs * 0.62;
  const wants = (fitSaid(d, "value", value, 1e4, vs, unit).w * least) / vs;
  const signs = room - r * 2 - gap >= wants;
  const names = stack(s, [{ part: "name", text: plain.name, size: sizeOf(d, "name") * 0.92, rank: 0 }], room, h - pad * 1.2 - (value === "" && !signs ? 0 : r * 2 + 2));
  const isTwo = value !== "" || signs;
  const all = (isTwo ? r * 2 + pick(d, 5, 2) : 0) + names.h, top = (h - all) / 2;
  const inner = signs ? room - r * 2 - gap : room;
  const said = value === "" ? 0 : fitSaid(d, "value", value, inner, vs, unit, 0.6).w;
  const line = (signs ? r * 2 + (value === "" ? 0 : gap) : 0) + said;
  const x = s.at === "middle" ? (w - line) / 2 : pad;
  return svg`${s.under?.({ x: 0, y: 0, w, h }) ?? nothing}${signs ? s.badge(x + r, top + r, r) : nothing}${value === "" ? nothing : s.word("value", value, x + (signs ? r * 2 + gap : 0), top + r + (vs * s.cap) / 2 - 0.5, inner, { size: vs, unit, lit: true, least: 0.6 }).body}${writeAll(s, names.lines, s.at === "middle" ? w / 2 : pad, top + all - names.h, room, s.at)}`;
}

/** The drawing at the left, the words beside it. */
function wideCard(s: Skin): Svg {
  const { d, plain } = s;
  const { w, h } = d.box;
  const grow = growth(d);
  const inset = s.bleeds === true ? 0 : s.pad * 0.7;
  const keyR = pick(d, 20, 14) * Math.min(grow, 1.2);
  const ways = [[0.46, 1.15, 1.6], [0.44, 0.96, 1], [0.37, 0.96, 1], [0.3, 0.9, 1]].map(([share, large, rim]) => {
    const side = Math.min(h - inset * 2, w * share!);
    const held = s.holds && side >= pick(d, 58, 34);
    const x = inset + side + pick(d, 14, 8), room = w - x - s.pad;
    const hasKeys = h >= pick(d, 112, 66) && keysThatFit(plain.buttons, room, keyR).length > 0;
    const words = stack(s, linesOf(s, held, grow).map((one) => (one.lit === true ? { ...one, size: one.size * large! } : one)), room, h - s.pad * rim! - (hasKeys ? keyR * 2 + pick(d, 10, 6) : 0));
    const isCut = words.lines.some((one) => one.part === "name" && fitSaid(d, "name", one.text, room, one.size).words !== one.text);
    return { side, held, x, room, hasKeys, words, isCut };
  });
  // The drawing gives way where the name would be cut beside it.
  const { side, held, x, room, hasKeys, words } = ways.find((one) => !one.isCut) ?? ways[0]!;
  const all = words.h + (hasKeys ? keyR * 2 + pick(d, 10, 6) : 0);
  const top = (h - all) / 2;
  return svg`${s.art({ x: inset, y: inset, w: side, h: h - inset * 2 }, held)}${s.under?.({ x: inset + side, y: 0, w: w - inset - side, h }) ?? nothing}${writeAll(s, words.lines, x, top, room, "start")}${hasKeys ? keysIn(s, x, top + all - keyR, room, keyR, "start") : nothing}`;
}

/** One line: the sign, the words, the value or the keys. */
function wordBar(s: Skin): Svg {
  const { d, plain } = s;
  const { w, h } = d.box;
  const big = pick(d, 1, 0.62);
  const inset = Math.min(s.pad, pick(d, 14, 9)) + (s.bleeds === true ? 3 : 0);
  // A sign that would cut the words stays out.
  const main1 = plain.kind.is === "player" ? shownValue(plain) : plain.name, whole = wide(d, main1, sizeOf(d, "name")) * 0.78;
  const hasRoom = (from: number) => whole <= from || (h >= pick(d, 66, 48) && (halves(d, main1, sizeOf(d, "name")) ?? [main1]).every((one) => wide(d, one, sizeOf(d, "name")) * 0.78 <= from));
  const shows = w >= pick(d, 150, 90) || (w >= pick(d, 108, 60) && (hasRoom(w - Math.min(h - pick(d, 14, 9), pick(d, 48, 34)) - pick(d, 32, 20))));
  const r = shows ? Math.min(h / 2 - pick(d, 7, 4.5), pick(d, 24, 17)) : 0;
  const x = shows ? inset * 0.75 + r * 2 + 10 * big : inset * 0.8;
  const keyR = Math.min(h / 2 - pick(d, 8, 5), pick(d, 20, 15));
  const most = w >= pick(d, 300, 170) ? 2 : w >= pick(d, 200, 120) ? 1 : 0;
  const main = [...plain.buttons].sort((a, b) => Number(b.isMain === true) - Number(a.isMain === true)).slice(0, most);
  const keys = wholeKeys(plain.buttons, plain.buttons.filter((one) => main.includes(one)));
  const keyRoom = keys.length === 0 ? 0 : keys.length * (keyR * 2.3 + 2 * big) + 5 * big;
  const room = w - x - inset * 0.8 - keyRoom;
  const value = shownValue(plain), unit = unitOf(plain);
  const vs = sizeOf(d, "value");
  const said = wide(d, value, vs, "value") + unitWide(d, unit, vs);
  const isSong = plain.kind.is === "player";
  // A value at the end of the line, where name and value both stand whole.
  const beside = !isSong && room >= pick(d, 150, 92) && value !== "" && said <= room * 0.5;
  const left = beside ? room - said - 12 * big : room;
  const name: Ranked = { part: "name", text: plain.name, size: sizeOf(d, "name"), rank: 1 };
  const small: Ranked = { part: "small", text: plain.line, size: sizeOf(d, "small"), rank: 2 };
  const lit: Ranked = { part: "value", text: value, unit, size: Math.min(vs, h * 0.46), rank: 0, lit: true };
  const isKey = plain.kind.is === "button";
  const lines: Ranked[] = beside ? [{ ...name, rank: 0 }, small] : isKey ? [{ ...name, rank: 0 }, { ...lit, part: "small", size: small.size, rank: 1, lit: false }] : isSong ? [{ ...lit, size: Math.min(lit.size, vs * 0.8) }, plain.line === "" ? name : { ...small, rank: 1 }] : value === "" ? [name, small] : s.at === "start" ? [name, lit] : [lit, name];
  const words = stack(s, lines, left, h - pick(d, 6, 5));
  const under = s.under?.({ x: shows ? x - 7 * big : 0, y: 0, w: shows ? w - x + 7 * big : w, h }) ?? nothing;
  const end = w - inset * 0.8 - keyRoom;
  return svg`${under}${shows ? s.badge(inset * 0.75 + r, h / 2, r) : nothing}${writeAll(s, words.lines, shows ? x : w / 2, (h - words.h) / 2, left, shows ? "start" : "middle")}${beside ? s.word("value", value, end, h / 2 + (vs * s.cap) / 2, said + 2, { at: "end", size: vs, unit, lit: true }).body : nothing}${keys.map((key, i) => s.key(key, end + 5 * big + keyR * 1.3 + i * (keyR * 2.3 + 2 * big), h / 2, keyR))}`;
}

// ── a chart ──────────────────────────────────────────────────────────────

/** The words under it, those that stand apart. */
function marksAt(s: Skin, marks: readonly string[], r: Rect): Svg {
  const size = sizeOf(s.d, "small") * 0.92;
  const wides = marks.map((one) => wide(s.d, one, size, "small"));
  const last = marks.length - 1;
  const all = wides.reduce((a, b) => a + b, 0) + last * 10;
  const kept = all <= r.w ? marks.map((_, i) => i) : wides[0]! + wides[last]! + 10 <= r.w ? [0, last] : [last];
  return svg`${kept.map((i) => {
    const at = last === 0 || i === last ? "end" : i === 0 ? "start" : "middle";
    return s.word("small", marks[i]!, at === "end" ? r.x + r.w : at === "start" ? r.x : r.x + (r.w * i) / last, r.y + r.h, r.w, { at, size }).body;
  })}`;
}

function chartCard(s: Skin): Svg {
  const { d, plain } = s;
  const { w, h } = d.box;
  const kind = plain.kind as Extract<LivePlain["kind"], { is: "chart" }>;
  const grow = growth(d);
  const value = shownValue(plain), unit = unitOf(plain);
  const room = w - s.pad * 2;
  const vs = Math.min(sizeOf(d, "big"), sizeOf(d, "value") * 1.4) * grow;
  const said = fitSaid(d, "value", value, room, vs, unit);
  const rest = room - said.w - pick(d, 12, 8);
  const splits = rest >= pick(d, 62, 40) && wide(d, plain.name, sizeOf(d, "name") * grow) * 0.8 <= rest;
  const name: Ranked = { part: "name", text: plain.name, size: sizeOf(d, "name") * grow, rank: 1 };
  const small: Ranked = { part: "small", text: plain.line, size: sizeOf(d, "small") * grow, rank: 2 };
  const least = pick(d, 30, 18);
  const top = Math.max(s.pad * 0.8, vs * 0.34);
  const high = h - top - s.pad * 0.7;
  let head: Svg, y: number;
  if (splits) {
    const right = stack(s, [{ ...name, rank: 0 }, { ...small, rank: 1 }], rest, high * 0.62);
    head = svg`${s.word("value", value, s.pad, top + vs * s.cap, room, { size: vs, unit, lit: true }).body}${writeAll(s, right.lines, w - s.pad, top - 2, rest, "end")}`;
    y = top + Math.max(vs * s.cap, right.h);
  } else {
    const all = stack(s, [{ part: "value", text: value, unit, size: Math.min(vs, sizeOf(d, "value") * grow), rank: 0, lit: true }, name, small], room, high - least);
    head = svg`${writeAll(s, all.lines, s.pad, top - 2, room, "start")}`;
    y = top + all.h;
  }
  const marked = kind.marks.length > 0 && kind.values.length > 0 && h - y >= pick(d, 78, 56);
  const markRoom = marked ? sizeOf(d, "small") * 1.25 : 0;
  const foot = h - s.pad * (marked ? 0.6 : 0.8) - markRoom;
  const r: Rect = { x: s.pad, y: y + pick(d, 9, 6), w: room, h: foot - y - pick(d, 9, 6) };
  return svg`${r.h >= pick(d, 14, 8) && kind.values.length > 0 ? s.chart(r, { x: 0, y: r.y, w, h: (marked ? foot + pick(d, 4, 2) : h) - r.y }, splits) : nothing}${head}${marked ? marksAt(s, kind.marks, { x: s.pad, y: foot, w: room, h: markRoom - 1 }) : nothing}`;
}

function chartBar(s: Skin): Svg {
  const { d, plain } = s;
  const { w, h } = d.box;
  const kind = plain.kind as Extract<LivePlain["kind"], { is: "chart" }>;
  const draws = kind.values.length > 0;
  const room = draws ? w * 0.46 - s.pad * 0.8 : w - s.pad * 1.6;
  const value: Ranked = { part: "value", text: shownValue(plain), unit: unitOf(plain), size: Math.min(sizeOf(d, "value"), h * 0.46), rank: 0, lit: true };
  const words = stack(s, [value, { part: "name", text: plain.name, size: sizeOf(d, "name") * 0.94, rank: 1 }], room, h - pick(d, 6, 5));
  const x = w * 0.5, v = pick(d, 13, 8);
  const under = s.under?.({ x: 0, y: 0, w: draws ? w * 0.48 : w, h }) ?? nothing;
  return svg`${draws ? s.chart({ x, y: v, w: w - x - s.pad, h: h - v * 2 }, { x: w * 0.48, y: 0, w: w * 0.52, h }, false) : nothing}${under}${writeAll(s, words.lines, s.pad * 0.8, (h - words.h) / 2, room, "start")}`;
}

// ── a player ─────────────────────────────────────────────────────────────

function playerCard(s: Skin): Svg {
  const { d, plain } = s;
  const { w, h } = d.box;
  const grow = growth(d);
  const room = w - s.pad * 2;
  const isWide = w >= pick(d, 160, 92);
  const keyR = Math.min(pick(d, 21, 14) * grow, (h - s.pad) * 0.2);
  const keyY = h - s.pad * 0.85 - keyR;
  const lines: Ranked[] = [
    { part: "value", text: shownValue(plain), size: sizeOf(d, "value") * 0.92 * grow, rank: 0, lit: true },
    { part: "small", text: plain.line, size: sizeOf(d, "small") * grow, rank: 1 },
    { part: "name", text: plain.name, size: sizeOf(d, "name") * grow, rank: plain.line === "" ? 1 : 3 },
  ];
  const top = s.pad * 0.75;
  const free = keyY - keyR - top - pick(d, 5, 3);
  // With room to spare the drawing stands over the words, or beside them.
  const least = pick(d, 56, 34);
  const besides = isWide && w > h * 1.5 && h >= pick(d, 140, 84);
  const cover = besides ? h - s.pad * 2 : 0;
  const x = besides ? s.pad + cover + pick(d, 14, 8) : s.pad;
  const inner = w - x - s.pad;
  const want = lines.reduce((sum, one) => (one.text === "" ? sum : sum + lineOf(s, one)), 0);
  const isHigh = !besides && free - want >= least;
  const words = stack(s, lines, inner, isHigh ? free - least : free);
  const y = isHigh ? keyY - keyR - pick(d, 5, 3) - words.h : top;
  const art: Rect = besides ? { x: s.pad, y: s.pad, w: cover, h: cover } : { x: s.pad, y: top, w: room, h: y - top - pick(d, 6, 4) };
  // The one key that matters, and others where the bars still have room.
  const wideOf = (count: number) => (count === 0 ? 0 : keyR * (2 * count + 0.55 * (count - 1)));
  const loudLeast = pick(d, 58, 30), plays = plain.tone !== "rest" && !plain.isGone;
  let count = Math.min(3, plain.buttons.length);
  while (isWide && plays && count > 1 && inner - wideOf(count) - pick(d, 14, 8) < loudLeast) count--;
  const main = plain.buttons.find((one) => one.isMain === true);
  const shown = count === plain.buttons.length ? plain.buttons : count === 1 && main !== undefined ? [main] : plain.buttons.slice(0, count);
  const loudRoom = inner - wideOf(count) - pick(d, 14, 8);
  const centers = isHigh && !isWide && s.at === "middle";
  return svg`${isHigh || besides ? s.art(art, false) : nothing}${writeAll(s, words.lines, centers ? w / 2 : x, y, inner, centers ? "middle" : "start")}${isWide && plays && loudRoom >= loudLeast * 0.7 ? s.loud({ x, y: Math.max(y + words.h + 3, keyY - keyR), w: Math.min(loudRoom, pick(d, 200, 90)), h: keyY + keyR - Math.max(y + words.h + 3, keyY - keyR) }) : nothing}${keysIn(s, x, keyY, inner, keyR, centers ? "middle" : isWide ? "end" : "start", shown)}`;
}

// ── a slide ──────────────────────────────────────────────────────────────

/** The knob is as high as the tile, the words are where it is not. */
function slideBar(s: Skin): Svg {
  const { d, plain } = s;
  const { w, h } = d.box;
  const kind = plain.kind as Extract<LivePlain["kind"], { is: "slide" }>;
  const isOver = kind.share > 0.5;
  const edge = pick(d, 12, 8);
  const zone: Rect = { x: isOver ? edge * 1.3 : h + pick(d, 6, 3), y: 0, w: w - h - edge * 1.3 - pick(d, 6, 3), h };
  const vs = Math.min(sizeOf(d, "value") * 0.96, h * 0.44), ns = sizeOf(d, "name");
  const value = shownValue(plain);
  const gap = pick(d, 12, 7);
  const first = s.nameFirst === true;
  const os = first ? ns * 1.14 : vs, nz = first ? ns * 1.14 : ns;
  const both = wide(d, value, os, "value") + gap + wide(d, plain.name, nz);
  const isLine = both <= zone.w;
  const words = stack(s, [{ part: "value", text: value, size: vs, rank: 0, lit: true }, ...(isLine ? [] : [{ part: "name" as const, text: plain.name, size: ns * 0.96, rank: 1 }])], zone.w, h - pick(d, 6, 5));
  const said = isLine ? both : Math.max(...words.lines.map((one) => fitSaid(d, one.part, one.text, zone.w, one.size).w));
  const spare = zone.w - said - gap;
  const arrows = isOver || plain.isGone || spare < pick(d, 34, 24) ? undefined : { x: zone.x + said + gap, y: 0, w: spare, h };
  const y = (h - words.h) / 2, mid = h / 2 + (os * s.cap) / 2;
  const alone = !isLine ? nothing : first
    ? svg`${s.word("name", plain.name, zone.x, mid, zone.w, { size: nz }).body}${s.word("value", value, zone.x + wide(d, plain.name, nz) + gap, mid, zone.w, { size: os, lit: true }).body}`
    : svg`${s.word("value", value, zone.x, mid, zone.w, { size: os, lit: true }).body}${s.word("name", plain.name, zone.x + wide(d, value, os, "value") + gap, mid - (os - nz) * s.cap * 0.3, zone.w, { size: nz }).body}`;
  const tag = s.tag?.({ x: zone.x - pick(d, 9, 5), y: 0, w: said + pick(d, 18, 10), h }) ?? nothing;
  return svg`${s.slide({ x: 0, y: 0, w, h }, arrows)}${tag}${isLine ? alone : writeAll(s, words.lines, zone.x, y, zone.w, "start")}`;
}

/** The words, and the groove under them. */
function slideCard(s: Skin): Svg {
  const { d, plain } = s;
  const { w, h } = d.box;
  const kind = plain.kind as Extract<LivePlain["kind"], { is: "slide" }>;
  const grow = growth(d);
  const edge = s.pad * 0.8;
  const high = clamp(h * 0.3, pick(d, 32, 20), Math.min(pick(d, 58, 34), (w - edge * 2) * 0.48));
  const rail: Rect = { x: edge, y: h - edge - high, w: w - edge * 2, h: high };
  const free = rail.y - s.pad * 0.6 - pick(d, 4, 2);
  const lines = linesOf(s, false, grow);
  const hint = plain.line === "" ? kind.hint : plain.line;
  const all = stack(s, lines.map((one) => (one.rank === 2 ? { ...one, text: hint } : one)), w - s.pad * 2, free);
  const least = pick(d, 40, 24);
  const shows = free - all.h >= least;
  const top = shows ? rail.y - pick(d, 4, 2) - all.h : s.pad * 0.6 + (free - all.h) / 2;
  const x = s.at === "middle" ? w / 2 : s.pad;
  // The arrows start after the knob, wherever it is.
  const way = (rail.w - high) * clamp(kind.share, 0, 1), left = rail.w - way - high - high * 0.35;
  const arrows: Rect | undefined = kind.share > 0.5 || plain.isGone || rail.w < high * 1.7 || left < high * 0.35 ? undefined : { x: rail.x + way + high + 4, y: rail.y, w: left, h: high };
  return svg`${s.under?.({ x: 0, y: 0, w, h }) ?? nothing}${shows ? s.badge(w / 2, s.pad * 0.6 + (free - all.h) / 2, Math.min((free - all.h) / 2 - 2, pick(d, 44, 26))) : nothing}${writeAll(s, all.lines, x, top, w - s.pad * 2, s.at)}${s.slide(rail, arrows)}`;
}

// ── a list ───────────────────────────────────────────────────────────────

function listCard(s: Skin): Svg {
  const { d, plain } = s;
  const { w, h } = d.box;
  const kind = plain.kind as Extract<LivePlain["kind"], { is: "list" }>;
  // In the narrowest tile the color of the name is the sign.
  const isBare = w - s.pad * 2 < pick(d, 62, 44), pad = isBare ? s.pad * 0.6 : s.pad;
  const room = w - pad * 2;
  const grow = Math.min(growth(d), 1.15);
  const ns = sizeOf(d, "name") * grow, ss = sizeOf(d, "small") * grow;
  const top = s.pad * 0.7;
  const head = ns * 1.45;
  const full = [plain.value, plain.unit].filter(Boolean).join(" ");
  // The count stays out where the name could not be read beside it.
  const value = full === "" || fitWords(d, plain.name, room - wide(d, full, ns) - 8, ns).size < pick(d, 9, 7) ? "" : full;
  const said = value === "" ? 0 : Math.min(room * 0.34, wide(d, value, ns));
  const free = h - top - head - s.pad * 0.6;
  const least = ns * 1.36;
  const count = Math.min(kind.rows.length, Math.max(0, Math.floor(free / least)));
  const step = count === 0 ? 0 : Math.min(free / count, least * 1.35);
  const icons = room >= pick(d, 120, 78);
  // Too narrow for both: the sign in its color says what the value would.
  const isSlim = room < pick(d, 108, 80);
  const heads = top + head / 2 + ns * s.cap * 0.5 - 1;
  return svg`${s.under?.({ x: 0, y: 0, w, h }) ?? nothing}${s.word("name", plain.name, pad, heads, room - said - 8, { size: ns }).body}${value === "" ? nothing : s.word("name", value, w - pad, heads, said + 1, { at: "end", size: ns, color: plain.tone === "rest" ? d.color("ink") : toneColor(d, plain.tone, false) }).body}${kind.rows.slice(0, count).map((row, i) => {
    const r: Rect = { x: pad, y: top + head + i * step, w: room, h: step };
    const mid = r.y + r.h / 2;
    const side = (icons || isSlim) && !isBare && row.icon !== undefined ? ns * (isSlim ? 1 : 1.15) : 0;
    const inner = room - (side === 0 ? 0 : side + (isSlim ? 6 : 7));
    const right = row.value === "" || isBare || (isSlim && side > 0) ? 0 : Math.min(inner * 0.46, wide(d, row.value, ss, "small") + 1);
    return svg`${s.row(row, r, i, side)}${side === 0 ? nothing : sign(d, row.icon!, r.x + side / 2, mid, side, s.rowSign !== undefined ? s.rowSign(row) : row.tone === "rest" ? d.color("soft") : s.rowColor(row))}${s.word("name", row.name, r.x + room - inner, mid + (ns * s.cap) / 2, inner - (right === 0 ? 0 : right + 8), { size: ns * 0.96, ...(isBare && row.tone !== "rest" ? { color: s.rowColor(row) } : {}) }).body}${right === 0 ? nothing : s.word("small", row.value, r.x + room, mid + (ss * s.cap) / 2, right, { at: "end", size: ss, ...(row.tone === "rest" ? {} : { color: s.rowColor(row) }) }).body}`;
  })}`;
}
