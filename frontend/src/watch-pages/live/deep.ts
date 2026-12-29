// The pen of the Modern looks for machines and power (the app's
// LiveWorksKit.swift): a deep ground, a level with a soft top, and one number
// that is read across a room. The tall tops of older faces (`tall.ts`) use it
// too, so it is a part of the first load. No words of the home go into a
// drawing's markup.

import { type TemplateResult, html, nothing } from "lit";
import { art, lg } from "./art.js";
import { sizeFor, wholeWords } from "./fit.js";
import { type LiveBox, artId, clamp } from "./kit.js";

/** One digit after the point is enough for a drawing. */
export const f = (n: number): number => +n.toFixed(1);
/** The drawing that fills its tile, of numbers and our own words only. */
export const scene = (b: Pick<LiveBox, "w" | "h">, drawn: string): TemplateResult => art(`<svg class="art" viewBox="0 0 ${f(b.w)} ${f(b.h)}" aria-hidden="true">${drawn}</svg>`);

/** The ground of a tile where nothing goes on. */
export const CALM = ["#30333b", "#1d1f25"] as const;
export type Pair = readonly [string, string];
export type Three = readonly [string, string, string];

/** The room over a digit in a line of its own size, and how high the digit is. */
const RISE = 0.262;
export const digitsHigh = (size: number): number => size * 0.71;

export const ground = (colors: Pair): TemplateResult => html`<div class="wkg" style=${`background:linear-gradient(${colors[0]},${colors[1]})`}></div>`;

/** A line of words with its top left corner at a place; smaller, then with
 * fewer words, where it must be. */
export function words(said: string, size: number, x: number, y: number, px: number, style = "", right = false): TemplateResult {
  if (said === "") return html``;
  const short = wholeWords(said, px, size * 0.72),
    set = sizeFor(short, px, size);
  return html`<div class="wkw" style=${`${right ? `right:${f(x)}px` : `left:${f(x)}px`};top:${f(y)}px;font-size:${f(set)}px;${style}`}>${short}</div>`;
}

/** One number whose digits start at a height of the tile. */
export const number = (said: string, unit: string, size: number, top: number, left: number, share = 0.5): TemplateResult =>
  html`<div class="wkn" style=${`left:${f(left - size * 0.05)}px;top:${f(top - size * RISE)}px;font-size:${f(size)}px`}>${said.replace(/^-/, "\u2212")}${unit === "" ? nothing : html`<small style=${`font-size:${share}em${unit === "°" ? ";font-weight:700;opacity:1" : ""}`}>${unit}</small>`}</div>`;

/** Where a number and the line under it stand on a level, so that its edge goes
 * through neither of them, and how large the number is there: where the edge is
 * in the middle of the tile it is a little smaller (`LiveWorksStand`). */
export function stand(o: { head: number; foot: number; digits: number; line: number; gap: number; edge: number | undefined; wave: number }): { number: number; line: number; size: number } {
  const line = o.foot - o.line,
    top = line - o.gap - o.digits;
  if (o.edge === undefined || o.edge + o.wave <= top) return { number: top, line, size: 1 };
  const over = o.edge - o.wave,
    below = o.edge + o.wave,
    air = Math.max(o.gap * 0.5, o.wave * 1.2);
  // The line stays at the foot, or over the level where that is low.
  const said = o.line > 0 && below > line ? Math.min(line, over - o.line) : line;
  const up = (Math.min(over, said === line ? over : said - o.gap) - air - o.head) / o.digits,
    down = (line - o.gap - below - air) / o.digits;
  if (up >= 1) return { number: Math.min(over, said === line ? over : said - o.gap) - o.digits - (said === line ? air : 0), line: said, size: 1 };
  const under = down >= 0.72 || down >= up,
    size = Math.min(1, Math.max(0.5, under ? down : up));
  return under ? { number: line - o.gap - o.digits * size, line, size } : { number: o.head + air, line: said, size };
}

/** What stands in the tile, `high` points from its foot. A still's wave stands. */
export function level(b: Pick<LiveBox, "w" | "h" | "watch">, high: number, colors: Three): TemplateResult {
  if (high <= 0.5) return html``;
  const id = artId("wkl"),
    top = b.h - high,
    wave = b.watch ? 1.6 : 2.6,
    long = Math.max(70, b.w / (b.watch ? 2 : 2.5));
  const path = (at: number, length: number, phase: number) => {
    let d = "";
    for (let x = 0; x <= b.w + 6; x += 6) d += `${x === 0 ? "M" : "L"}${f(x)} ${f(at + wave * Math.sin((x / length + phase) * 2 * Math.PI))}`;
    return `${d}V${f(b.h)}H0z`;
  };
  return scene(
    b,
    `<defs>${lg(id, [0, colors[0]], [0.35, colors[1]], [1, colors[2]])}</defs><path d="${path(top - wave * 1.2, long * 1.25, 0.6)}" fill="${colors[0]}" opacity=".45"/><path d="${path(top, long, 0)}" fill="url(#${id})"/>`,
  );
}

/** How far a thing is, behind the words of a tile one line high. */
export function run(b: Pick<LiveBox, "w" | "h">, share: number, colors: Pair): TemplateResult {
  const soft = Math.min(26, b.w * 0.1),
    long = (b.w + soft) * clamp(share, 0, 1);
  if (long <= 0) return html``;
  return html`<div class="wkg" style=${`right:auto;width:${f(long)}px;background:linear-gradient(90deg,${colors[0]},${colors[1]});-webkit-mask:linear-gradient(90deg,#000 calc(100% - ${f(soft)}px),#0000);mask:linear-gradient(90deg,#000 calc(100% - ${f(soft)}px),#0000)`}></div>`;
}

/** A tile one line high: its name and what goes on at the left, its number at
 * the right. */
export function strip(b: LiveBox, name: string, line: string, value: TemplateResult | undefined, px: number, end: TemplateResult | typeof nothing = nothing): TemplateResult {
  const pad = b.watch ? 11 : 16,
    room = b.w - pad * 2 - px;
  return html`<div class="wkr" style=${`padding:0 ${pad}px;gap:${b.watch ? 7 : 10}px`}>
    <div class="col sp">
      ${name === "" ? nothing : html`<div class="nm">${wholeWords(name, room, b.watch ? 12 : 13.5)}</div>`}${line === "" ? nothing : html`<div class="sub" style="color:#ffffffe6">${wholeWords(line, room, b.watch ? 11 : 12)}</div>`}
    </div>
    ${value === undefined ? nothing : html`<div class="wkv" style=${`font-size:${b.watch ? 21 : 30}px`}>${value}</div>`}${end}
  </div>`;
}

export const round = (t: { symbol: (name: string, size: number) => TemplateResult }, icon: string, side: number, style: string, white = true): TemplateResult =>
  html`<div class="wkb" style=${`width:${f(side)}px;height:${f(side)}px;${white ? "" : "background:#ffffff2e;color:#fff;"}${style}`}>${t.symbol(icon, f(side * 0.42))}</div>`;

export const worksKit = (faces: readonly string[]): string => {
  const k = `:is(${faces.map((face) => `.k-${face}`).join(",")})`;
  return `
${k} .art{position:absolute;left:0;top:0;width:100%;height:100%;display:block;overflow:hidden}
${k} .wkg{position:absolute;inset:0}${k} .wkc{position:absolute;overflow:hidden}
${k} .wkw{position:absolute;white-space:nowrap;line-height:1.2;font-weight:600;letter-spacing:-.01em}
${k} .wkn{position:absolute;white-space:nowrap;line-height:1.2;font-weight:700;letter-spacing:-.045em}
${k} .wkn small{font-weight:500;letter-spacing:0;opacity:.85}
${k} .wkr{position:absolute;inset:0;display:flex;align-items:center}
${k} .wkv{flex:none;font-weight:700;letter-spacing:-.025em;line-height:1.2;white-space:nowrap}${k} .wkv small{font-size:.6em;font-weight:500;letter-spacing:0;opacity:.75}
${k} .wkb{flex:none;border-radius:50%;background:#fff;color:#2b1c17;display:grid;place-items:center}`;
};
