// What the Modern stills outside the house share (59, and the tall weather,
// calendar and grill): words that stand on a line of the drawing's own, the dot
// that is now, the round white button and the streaks of the wind. The app's
// are in `LiveGroundsPen.swift`.

import { type SVGTemplateResult, type TemplateResult, html, nothing, svg } from "lit";
import { wholeWords, wordsWidth } from "../fit.js";
import { type LiveBox, type LiveDraw, clamp } from "../kit.js";
import { art } from "../words.js";
import { f } from "./machines-kit.js";

export { type SVGTemplateResult, type TemplateResult, html, nothing, svg } from "lit";
export { lg, rg } from "../art.js";
export { wordsWidth } from "../fit.js";
export { artId, clamp, growth, isGone, numberOf } from "../kit.js";
export type { LiveBox, LiveDraw, LiveFamily, LiveStill } from "../kit.js";
export { mix } from "./doors-kit.js";
export { f, times } from "./machines-kit.js";

/** These drawings stand in tiles of other boards too, so they bring their own
 * place with them and need no rule of a family's. */
const FILLS = "position:absolute;inset:0;width:100%;height:100%;display:block";
/** The drawing that fills its tile. Only numbers and our own words go in: what
 * the home says is a template. */
export const sheet = (b: Pick<LiveBox, "w" | "h">, drawn: string): TemplateResult =>
  art(`<svg style="${FILLS}" viewBox="0 0 ${f(b.w)} ${f(b.h)}" preserveAspectRatio="none" aria-hidden="true">${drawn.replace(/\d+\.\d{4,}/g, (long) => Number(long).toFixed(2))}</svg>`);
export const ground = (background: string): TemplateResult => html`<div style=${`position:absolute;inset:0;background:${background}`}></div>`;

/** Large figures are set closer. */
const TIGHT = 24;
/** A digit is narrower than a capital, and the ring of a degree narrower still. */
const narrow = (words: string): number => [...words].reduce((sum, c) => sum + (/\d/.test(c) ? 0.06 : c === "\u00b0" ? 0.2 : 0), 0);
export const wide = (words: string, size: number): number => (wordsWidth(words, size) / 1.03 - narrow(words) * size) * (size > TIGHT ? 0.95 : 1);

/** The unit behind a number is half as high, but still to be read. */
export const unitOf = (size: number): number => Math.max(12, size * 0.5);

/** What is measured here is a little more than what is drawn. */
const SPARE = 1.06;

export interface Line {
  size: number;
  x: number;
  /** Where the letters stand. */
  y: number;
  room: number;
  side?: "start" | "middle" | "end";
  color?: string;
  weight?: number;
  /** Small behind a number: "mph". */
  unit?: string;
  /** The least the last words may be made smaller to. */
  least?: number;
}

/** Words on a line, in a style of their own, as the sheet of the older weather
 * has one for every `text`: the longest that fit their room, the last ones a little
 * smaller, never under 12 points. An empty last one leaves them out. */
export function words(said: string | readonly string[], o: Line): SVGTemplateResult | typeof nothing {
  const list = typeof said === "string" ? [said] : said;
  if (list.every((one) => one === "") || o.room <= 0) return nothing;
  const unit = o.unit ?? "", tail = unit === "" ? 0 : wide(unit, unitOf(o.size)) + 2;
  const fits = list.find((one) => one !== "" && wide(one, o.size) + tail <= o.room * SPARE), first = fits ?? list[list.length - 1]!;
  if (first === "") return nothing;
  const small = Math.min(o.size, Math.max(12, o.size * (o.least ?? 0.8)));
  const text = fits !== undefined || tail > 0 ? first : wholeWords(first, o.room * SPARE, small);
  const size = clamp((o.size * o.room) / Math.max(1, wide(text, o.size) + tail), small, o.size);
  return svg`<text x=${f(o.x)} y=${f(o.y)} text-anchor=${o.side ?? "start"} style=${`font-size:${f(size)}px;font-weight:${o.weight ?? 600};letter-spacing:${o.size > TIGHT ? "-.035em" : "-.01em"};fill:${o.color ?? "#fff"}`}>${text}${unit === "" ? nothing : svg`<tspan style=${`font-size:${f(unitOf(size))}px;letter-spacing:0`}>${unit}</tspan>`}</text>`;
}

/** All the words of a tile, over its drawing. */
export const page = (b: LiveBox, ...lines: readonly unknown[]): TemplateResult => html`<svg style=${`${FILLS};font-feature-settings:"tnum"`} viewBox=${`0 0 ${f(b.w)} ${f(b.h)}`} aria-hidden="true">${lines}</svg>`;

/** A round button with a sign. Quiet: a plate on a calm tile. */
export function round(t: LiveDraw, icon: string, x: number, y: number, side: number, color: string, quiet = false, dim = 1): TemplateResult {
  return html`<div style=${`position:absolute;border-radius:50%;display:grid;place-items:center;left:${f(x)}px;top:${f(y)}px;width:${f(side)}px;height:${f(side)}px;background:${quiet ? "#ffffff29" : "#fff"};color:${quiet ? "#fff" : color};opacity:${dim}`}>${t.symbol(icon, Math.round(side * 0.48))}</div>`;
}

/** Where the line is now: a white dot in a soft halo. */
export const dotNow = (x: number, y: number, r: number, color: string): string =>
  `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 2.3)}" fill="#fff" opacity=".24"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 1.2)}" fill="${color}"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.78)}" fill="#fff"/>`;

export const isWide = (b: LiveBox): boolean => b.w > (b.watch ? 150 : 260);
export const pick = (b: Pick<LiveBox, "watch">, phone: number, watch: number): number => (b.watch ? watch : phone);
export const firstWord = (name: string): string[] => [name, name.split(" ")[0]!];

/** Numbers that are the same for each drawing. */
export function dice(seed: number): (from?: number, to?: number) => number {
  let x = seed * 7919 + 12_345;
  return (from = 0, to = 1) => {
    x = (x * 16_807) % 2_147_483_647;
    return from + ((to - from) * x) / 2_147_483_647;
  };
}

/** The wind from the left: a few long streaks among short ones. `free` says
 * from where a height has no words. */
export function streaks(id: string, area: { x: number; y: number; w: number; h: number }, strength: number, k: number, light: number, free: (y: number) => number): string {
  const roll = dice(21), n = Math.max(3, Math.round((area.h / (4.6 * k)) * (0.3 + 0.7 * strength))), gap = area.h / n;
  let out = "";
  for (let i = 0; i < n; i++) {
    const big = i % 6 === 2, long = (big ? roll(100, 134) : roll(38, 72)) * k * (0.5 + 0.5 * strength), start = roll();
    if (!big) roll();
    const y = area.y + gap * (i + 0.5), end = area.x + (area.w + long) * start, from = Math.max(end - long, free(y));
    if (end - from <= 12 * k) continue;
    const near = clamp((area.x + area.w - end + 30 * k) / (30 * k), 0, 1);
    let d = "";
    for (let step = 0; step <= 8; step++) {
      const x = from + ((end - from) * step) / 8;
      d += `${step === 0 ? "M" : "L"}${f(x)} ${f(y + 4.6 * k * Math.sin((x - area.x) / (40 * k) + 0.4))}`;
    }
    out += `<linearGradient id="${id}${i}" gradientUnits="userSpaceOnUse" x1="${f(from)}" y1="0" x2="${f(end)}" y2="0"><stop stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="${((big ? 0.95 : 0.6) * light * near).toFixed(2)}"/></linearGradient><path d="${d}" fill="none" stroke="url(#${id}${i})" stroke-width="${f((big ? 2.8 : 1.7) * k)}" stroke-linecap="round"/>`;
  }
  return out;
}

export const CALM = "linear-gradient(#2c2d32,#1b1c20)";
