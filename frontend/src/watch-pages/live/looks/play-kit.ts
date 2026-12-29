// What the stills of games, pictures and talking share. The mock's drawings are
// in tiles/play.js of docs/new-subjects-mocks-2026-12 in the app repo.

import { type SVGTemplateResult, type TemplateResult, html, svg } from "lit";
import { unsafeSVG } from "lit/directives/unsafe-svg.js";
import type { LiveBox } from "../kit.js";

export const f1 = (n: number): string => n.toFixed(1);

export type Stop = readonly [at: number, color: string, opacity?: number];
const stops = (list: readonly Stop[]): string => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("");
/** Down, to the right, and from the top left. */
export const lg = (id: string, ...list: Stop[]): string => `<linearGradient id="${id}" x2="0" y2="1">${stops(list)}</linearGradient>`;
export const lh = (id: string, ...list: Stop[]): string => `<linearGradient id="${id}">${stops(list)}</linearGradient>`;
export const ld = (id: string, ...list: Stop[]): string => `<linearGradient id="${id}" x2="1" y2="1">${stops(list)}</linearGradient>`;
/** Round, at a place of the tile, and at a share of its own shape. */
export const rg = (id: string, x: number, y: number, r: number, ...list: Stop[]): string => `<radialGradient id="${id}" cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" gradientUnits="userSpaceOnUse">${stops(list)}</radialGradient>`;
export const ro = (id: string, x: number, y: number, r: number, ...list: Stop[]): string => `<radialGradient id="${id}" cx="${x}" cy="${y}" r="${r}">${stops(list)}</radialGradient>`;

/** The same "random" number for the same place, so a drawing never jumps. */
export const rnd = (i: number): number => {
  const x = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

/** A piece of a drawing as markup. Only for numbers and the drawer's own words,
 * never for a name from the home. */
export const raw = (markup: string): SVGTemplateResult => svg`${unsafeSVG(markup)}`;

/** A drawing over the whole tile. */
export const drawing = (b: LiveBox, ...pieces: unknown[]): TemplateResult =>
  html`<svg class="art" viewBox=${`0 0 ${f1(b.w)} ${f1(b.h)}`} aria-hidden="true">${pieces}</svg>`;

export const sharedStyles = (faces: readonly string[]): string => {
  const k = `:is(${faces.map((face) => `.k-${face}`).join(",")})`;
  return `
${k} .art{position:absolute;left:0;top:0;width:100%;height:100%;display:block}`;
};
