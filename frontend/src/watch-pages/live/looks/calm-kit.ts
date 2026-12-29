// What the stills of the calm looks share: a ground with one soft light in it, a
// large number with small units, the round button, and the dot at the end of a
// line. The app's are in `LiveCalmParts.swift`.

import { type TemplateResult, html, nothing } from "lit";
import { firstFit, line, sizeFor, wholeWords, wordsWidth } from "../fit.js";
import { type LiveBox, type LiveDraw, artId, clamp, isGone } from "../kit.js";
import { mix } from "./doors-kit.js";
import { f, given, lh, rnd, scene, times } from "./machines-kit.js";
import { lg } from "../art.js";

export { artId, clamp, f, firstFit, given, html, isGone, lg, lh, line, mix, nothing, rnd, scene, times, wordsWidth };
export type { LiveBox, LiveDraw, TemplateResult };

type Stop = readonly [at: number, color: string];
/** One soft light: where its middle is and how far it goes, as shares of the
 * tile. */
export interface Pool { color: string; strength: number; x: number; y: number; wide: number; high: number }

/** Nothing is going on, or nothing is known. */
export const REST: readonly Stop[] = [[0, "#2f3037"], [1, "#1d1e22"]];

const percent = (share: number): string => `${f(share * 100)}%`;
export const alpha = (color: string, share: number): string => `${color}${Math.round(clamp(share, 0, 1) * 255).toString(16).padStart(2, "0")}`;

/** The tile's ground, as its variables. */
export function ground(stops: readonly Stop[], angle = 180, pool?: Pool): string {
  const light = pool === undefined ? "" : `radial-gradient(${percent(pool.wide)} ${percent(pool.high)} at ${percent(pool.x)} ${percent(pool.y)},${alpha(pool.color, pool.strength)},${alpha(pool.color, pool.strength * 0.45)} 40%,${alpha(pool.color, 0)}),`;
  return `background:${light}linear-gradient(${angle}deg,${stops.map(([at, color]) => `${color} ${percent(at)}`).join(",")})`;
}

export const isWide = (b: LiveBox): boolean => b.w >= (b.watch ? 170 : 300);
export const isStrip = (b: LiveBox): boolean => b.h < (b.watch ? 55 : 70);
export const edgeOf = (b: LiveBox): number => (b.watch ? 10 : 16);
export const nameSize = (b: LiveBox): number => (b.watch ? 13 : 14.5);
export const subSize = (b: LiveBox): number => (b.watch ? 11.5 : 12.5);
export const nameLine = (b: LiveBox, words: string, px: number, style = ""): TemplateResult | typeof nothing => (words === "" ? nothing : line("nm", words, px, nameSize(b), style));
/** A second line, a little brighter than the kit's. */
export const underLine = (b: LiveBox, words: string, px: number, style = ""): TemplateResult | typeof nothing => (words === "" ? nothing : line("sub cms", words, px, subSize(b), style));

/** The large word of a tile: smaller where it must be, never cut in a word. */
export function word(words: string, px: number, size: number, style = ""): TemplateResult {
  const said = wholeWords(words, px, Math.min(size, 13)), fits = sizeFor(said, px * 1.04, size, 11);
  return html`<div class="cmw" style=${`font-size:${f(fits)}px;${style}`}>${said}</div>`;
}

/** "7h 52m" with small units, or a number with its own. */
export function big(parts: readonly (readonly [number: string, unit: string])[], size: number, style = "", share = 0.42): TemplateResult {
  return html`<div class="cmb" style=${`font-size:${f(size)}px;height:${f(size * 0.94)}px;${style}`}>${parts.map(([number, unit]) => html`<span>${number}${unit === "" ? nothing : html`<small style=${`font-size:${f(size * share)}px${share > 0.5 ? ";margin-left:.28em" : ""}`}>${unit}</small>`}</span>`)}</div>`;
}
export function timeParts(seconds: number): (readonly [string, string])[] {
  const m = Math.max(0, Math.round(seconds / 60)), h = Math.floor(m / 60);
  return m < 60 ? [[String(m), "min"]] : m % 60 === 0 ? [[String(h), "h"]] : [[String(h), "h"], [String(m % 60), "m"]];
}
export const timeSpell = (seconds: number): string => {
  const m = Math.max(0, Math.round(seconds / 60)), h = Math.floor(m / 60);
  return m < 60 ? `${m} min` : `${h} h${m % 60 === 0 ? "" : ` ${m % 60} min`}`;
};

/** White with the symbol in the tile's color, or a soft plate. */
export const round = (t: LiveDraw, icon: string, size: number, color: string, isFull = true, style = ""): TemplateResult =>
  html`<div class="cmr" style=${`width:${size}px;height:${size}px;${isFull ? `background:#fff;color:${color}` : "background:#ffffff24"};${style}`}>${t.symbol(icon, Math.round(size * 4.2) / 10)}</div>`;

/** Where a line is now. */
export const dot = (x: number, y: number, r: number, color: string): string => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 1.45)}" fill="${color}"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="#fff"/>`;

/** The top of water in a room of this size, down to its foot. */
export function liquid(w: number, h: number, share: number, phase: number, wave: number, long: number): string {
  if (share <= 0) return "";
  if (share >= 1) return `M0 0H${f(w)}V${f(h)}H0z`;
  const n = Math.max(8, Math.ceil(w / 6)), top = h * (1 - share);
  return `${times(n + 1, (i) => `${i === 0 ? "M" : "L"}${f((i * w) / n)} ${f(top + wave * Math.sin(((i * w) / n / long + phase) * Math.PI * 2))}`).join("")}V${f(h)}H0z`;
}

/** Through every point, with no bump past one. */
export function smooth(p: readonly (readonly [number, number])[]): string {
  if (p.length === 0) return "";
  let d = `M${f(p[0]![0])} ${f(p[0]![1])}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)]!, b = p[i]!, c = p[i + 1]!, e = p[Math.min(p.length - 1, i + 2)]!;
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return d;
}

export const KIT_STYLES = `
.cmb{display:flex;align-items:baseline;gap:.13em;font-weight:600;letter-spacing:-.03em;line-height:.94;white-space:nowrap}.cmb small{font-weight:600;letter-spacing:0;opacity:.8;margin-left:.1em}
.cmr{border-radius:50%;display:grid;place-items:center;flex:none}
.cmw{font-weight:600;letter-spacing:-.02em;white-space:nowrap}
.root .sub.cms{color:#ffffffe0}
.cml{position:absolute;white-space:nowrap}`;
