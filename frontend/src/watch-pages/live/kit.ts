// The drawing kit of the live tiles' stills: the mocks' own look
// (`docs/advanced-tiles-mocks-2026-12/kit` in the app repo), in the mock's own
// class names, so a tile's drawing is taken over from it nearly as it stands.
//
// A drawing is made in points: an iPhone's six columns by four rows are about
// 175 by 120, a watch's 97 by 61. `<wa-live-still>` (`still.ts`) scales it and
// draws it in a shadow root of its own, so no class here meets the panel's and
// none of the panel's meets these.

import { type SVGTemplateResult, type TemplateResult, css, html, nothing, svg } from "lit";
import type { IconProvider } from "../../renderer.js";
import type { LiveAnswers } from "../live-answers.js";
import type { LiveEnergyNeed, LiveEnergySettings, LiveSlots } from "../live-energy.js";
import type { LiveEntity, LiveFace, LiveValue } from "../live-tiles.js";
import type { LivePlain } from "./dress/plain.js";

/** The tile's room, in points and in cells. */
export interface LiveBox {
  watch: boolean;
  w: number;
  h: number;
  cols: number;
  rows: number;
  /** Taller than wide, or much wider than tall. */
  tall: boolean;
  wide: boolean;
  /** Too low for words under the symbol: one line, side by side. */
  low: boolean;
  /** What a corner of the tile's own drawing is rounded by there, against the
   * mock's: less than 1 in a face made larger as a whole (`grown`). */
  round?: number;
}

export function liveBox(watch: boolean, w: number, h: number, cols: number, rows: number): LiveBox {
  return { watch, w, h, cols, rows, tall: h > w * 1.15, wide: w > h * 1.7, low: h < (watch ? 62 : 84) };
}

/** How much larger than its mock a tile is, on an iPad's page; 1 on an iPhone's
 * and a watch's, where no tile is wider than the mock's 361. The app's is
 * `LiveBox.growth`; the rule is in its Views/Live/README.md. */
export const growth = (box: Pick<LiveBox, "watch" | "w" | "h">, w: number, h: number): number => (box.watch ? 1 : clamp(Math.min(box.w / w, box.h / h), 1, 2.2));

/** A strip across an iPad's page is a little higher than a phone's low tile, with
 * no more room for a second line: it is drawn as one. The app's is
 * `LiveBox.isStrip`. */
export const asStrip = (draw: LiveDraw): LiveDraw => (draw.box.low || draw.box.watch || draw.box.w <= 370 || draw.box.h >= 112 ? draw : { ...draw, box: { ...draw.box, low: true } });

/** A face that is the thing itself (a board, a paper, a plate) with all its
 * words on it: larger than the mock drew it, it is drawn as the mock did and
 * made larger as a whole. */
export function grown(w: number, h: number, still: LiveStill): LiveStill {
  return (draw) => {
    const k = growth(draw.box, w, h);
    if (k < 1.02) return still(draw);
    const box = liveBox(false, draw.box.w / k, draw.box.h / k, draw.box.cols, draw.box.rows), picture = still({ ...draw, box: { ...box, round: 1 / k } });
    return { ...picture, body: html`<div style=${`position:absolute;left:0;top:0;width:${box.w}px;height:${box.h}px;transform-origin:0 0;transform:scale(${k})`}>${picture.body}</div>` };
  };
}

/** The energy of the home, as far as it has come (`live-energy.ts`). */
export interface LiveEnergyView {
  /** null: the home has none. undefined: still on their way. */
  settings: LiveEnergySettings | null | undefined;
  /** Each meter's kWh by slot; undefined until they came. What a drawing reads
   * here is what the tile asks for: it needs no list of its own. */
  past: (need: LiveEnergyNeed) => ReadonlyMap<string, LiveSlots> | undefined;
  now: Date;
}

/** What a drawer is given. */
export interface LiveDraw {
  face: LiveFace;
  box: LiveBox;
  /** What the tile is called, and its symbol: the tile's own, else its face's. */
  name: string;
  /** The name a person gave the tile; undefined where it goes by its thing's. */
  own: string | undefined;
  icon: string;
  /** The tile's entity as Home Assistant has it; undefined for one with none
   * (`live.<UUID>`), and where there are no states to read. */
  entity: LiveEntity | undefined;
  /** Every entity of a kind the home shows. */
  every: (domain: string) => LiveEntity[];
  /** The entities of a role: the picked ones, else those found by themselves. */
  role: (role: string) => LiveEntity[];
  /** An option's value: the picked one, else its default. */
  option: (key: string) => LiveValue | undefined;
  /** The same only where a person chose it; undefined while it is automatic. */
  chosen: (key: string) => LiveValue | undefined;
  /** The color a person gave the tile, `#rrggbb`. */
  color: string | undefined;
  /** The color a light's own tile keeps, whatever the light's is
   * (`light-color.ts`); undefined where it follows its light. */
  kept?: Rgb | undefined;
  /** The colors a person gave the tile's calendars, by their id. */
  calendarColors?: Readonly<Record<string, unknown>>;
  /** Nothing of the home stands behind the tile: draw good samples. */
  sample: boolean;
  /** Only a picture of the kind, as on the cards of Add tile. What is only in
   * the history has good values there. */
  card?: boolean | undefined;
  /** The name of an entity, short of the room it is in. */
  nameOf: (entity: LiveEntity) => string;
  /** The name of an area of the home. */
  areaName: (id: string) => string | undefined;
  /** The name of the room an entity is in. */
  roomOf: (entity: LiveEntity) => string | undefined;
  /** The name of the device an entity is of. */
  deviceOf: (entity: LiveEntity) => string | undefined;
  /** What the home says beside its states; each undefined until it came, and
   * where nobody can be asked. */
  answers: LiveAnswers;
  /** Home Assistant's Energy settings and the past of its meters; undefined
   * where nobody can be asked. */
  energy?: LiveEnergyView | undefined;
  /** Whether the person picked the entities of a role, not the table's rules. */
  picked: (role: string) => boolean;
  /** Whether the home has one for the role that is not on the tile. */
  leftOut: (role: string) => boolean;
  /** Any other entity of the home a drawing leans on, such as `sun.sun`. */
  state: (entityId: string) => LiveEntity | undefined;
  /** An SF Symbol, its longer side `size` points, in the color of the words
   * around it. */
  symbol: (name: string, size: number) => TemplateResult;
}

/** A drawing: what is in the tile, the classes on it, and its variables. */
export interface LivePicture {
  body: TemplateResult;
  cls?: string;
  vars?: string;
}

/** Draws one face. Pure: the same draw gives the same picture. */
export type LiveStill = (draw: LiveDraw) => LivePicture;

/** A family's drawings, by face, and the CSS they need: the mock's own, with
 * `.k-<face>` for the tile and `.wx` for the watch. */
export interface LiveFamily {
  stills: Readonly<Record<string, LiveStill>>;
  styles: string;
  /** What a face shows in plain facts, for a whole style to draw
   * (`dress/plain.ts`), where `dress/facts.ts` does not say it well by itself:
   * that goes by the kind of thing on the tile. Undefined: the drawing stays,
   * on the style's ground in its ink. */
  plain?: Readonly<Record<string, (draw: LiveDraw) => LivePlain | undefined>>;
  /** Faces that fill their tile with a picture of their own, a scene or an
   * object: a style keeps it and puts its frame round it. The app's
   * `isPicture`; more of them are in `dress/pictures.ts`. */
  pictures?: readonly string[];
}

// ── parts ────────────────────────────────────────────────────────────────

export const clamp = (value: number, low: number, high: number): number => Math.max(low, Math.min(high, value));

/** A symbol of the provider in a box of its own, colored by `currentColor`. */
export function kitSymbol(icons: IconProvider | undefined, name: string, size: number): TemplateResult {
  const glyph = icons?.render(name, size, "#FFFFFF");
  const inside: TemplateResult | SVGTemplateResult = glyph ?? svg`<circle cx=${size / 2} cy=${size / 2} r=${size / 5} fill="currentColor" fill-opacity=".6" />`;
  return html`<svg class="ic" width=${size} height=${size} viewBox=${`0 0 ${size} ${size}`} aria-hidden="true">${inside}</svg>`;
}

let ids = 0;
/** An id no other drawing has, for a gradient or a clip: `const sky =
 * artId("sky")`, then `fill=${`url(#${sky})`}`. */
export const artId = (name: string): string => `${name}-${++ids}`;

/** The sign on a fill's edge that says it slides up and down. */
export const grip = html`<i class="grip"></i>`;

/** The thin line with a dot that says it slides sideways: `at` from 0 to 1, on
 * a track of its own color. */
export function rail(at: number, track?: string): TemplateResult {
  return html`<div class="rail" style=${`--x:${(clamp(at, 0, 1) * 100).toFixed(1)}%${track === undefined ? "" : `;--rail:${track}`}`}><i></i></div>`;
}

/** A low tile's level: a quiet tint up to it, and a small upright gauge at the
 * right edge. Words never lie on the edge of a fill. */
export function level(percent: number): TemplateResult {
  return html`<div class="lvt" style=${`--v:${percent}%`}></div><i class="lvg" style=${`--v:${percent}%`}><i></i></i>`;
}

/** The color of white light by its warmth, 2200 K candle to 6500 K daylight. */
const WARMTH: readonly (readonly [number, number, number, number])[] = [
  [2200, 255, 140, 43], [2700, 255, 166, 64], [3200, 255, 188, 99], [4000, 250, 212, 150], [5000, 214, 221, 232], [6500, 150, 190, 255],
];

export type Rgb = readonly [number, number, number];

export function kelvinRgb(kelvin: number): Rgb {
  let i = 0;
  while (i < WARMTH.length - 2 && kelvin > WARMTH[i + 1]![0]) i++;
  const a = WARMTH[i]!;
  const b = WARMTH[i + 1]!;
  const f = clamp((kelvin - a[0]) / (b[0] - a[0]), 0, 1);
  const mix = (j: 1 | 2 | 3) => Math.round(a[j] + (b[j] - a[j]) * f);
  return [mix(1), mix(2), mix(3)];
}

export const rgbCss = (rgb: readonly number[]): string => `rgb(${rgb.map(Math.round).join(",")})`;

const linear = (c: number): number => (c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4);
const againstWhite = (rgb: readonly number[]): number => 1.05 / (0.2126 * linear(rgb[0]!) + 0.7152 * linear(rgb[1]!) + 0.0722 * linear(rgb[2]!) + 0.05);

/** A light's color as a fill under white words: as deep as it must be to read
 * them. */
export function fillColor(rgb: Rgb, contrast = 2.7): string {
  const mean = (rgb[0] + rgb[1] + rgb[2]) / 3;
  const strong = rgb.map((c) => clamp(mean + (c - mean) * 1.25, 0, 255));
  let f = 1;
  while (againstWhite(strong.map((c) => c * f)) < contrast && f > 0.2) f -= 0.02;
  return rgbCss(strong.map((c) => c * f));
}

/** The track of a warmth rail. */
export const WARMTH_TRACK = `linear-gradient(90deg,${[2200, 2700, 3400, 4300, 5200, 6500].map((k) => rgbCss(kelvinRgb(k))).join(",")})`;

/** A number an entity holds, in its state or in an attribute. */
export function numberOf(entity: LiveEntity | undefined, attribute?: string): number | undefined {
  const raw = attribute === undefined ? entity?.state : entity?.attributes?.[attribute];
  const value = typeof raw === "number" ? raw : typeof raw === "string" && raw.trim() !== "" ? Number(raw) : NaN;
  return Number.isFinite(value) ? value : undefined;
}

export const isGone = (entity: LiveEntity | undefined): boolean => entity?.state === undefined || entity.state === "unavailable" || entity.state === "unknown";

/** A value with its unit small beside it, as every tile writes one: 71%, 21°,
 * and 104 cm with a little room. A temperature needs no letter. */
export function valueWords(value: string, unit = ""): TemplateResult {
  const mark = /^°[CF]$/.test(unit) ? "°" : unit;
  return html`${value}${mark === "" ? nothing : html`<small class=${/^[%°]/.test(mark) ? "" : "u"}>${mark}</small>`}`;
}

// ── the look ─────────────────────────────────────────────────────────────

/** `kit.css` of the mocks, but for what only a finger needs (the lift, the
 * arrows, the sheets). */
export const liveKitStyles = css`
  :host { display: block; position: absolute; inset: 0; pointer-events: none; }
  * { box-sizing: border-box; }
  .root { position: absolute; left: 0; top: 0; transform-origin: 0 0; font-feature-settings: "tnum"; -webkit-font-smoothing: antialiased; line-height: normal; text-align: left; color: #fff; letter-spacing: normal; }
  /* Made-up values in a real home: faint, with the word over them. */
  .root.made > .tile { opacity: .45; }
  .ex { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 9; padding: 4px 10px; border-radius: 99px; background: #000c; color: #fff; font-size: 13px; font-weight: 600; white-space: nowrap; }
  .root.wx > .ex { padding: 2px 8px; font-size: 11px; }
  .ic { display: block; flex: none; }
  /* The provider paints a glyph white: here it has the color of the words. */
  .ic * { fill: currentColor; }
  .tile {
    position: absolute; inset: 0; overflow: hidden; border-radius: var(--r, 22px); color: #fff;
    background: linear-gradient(155deg, rgba(255, 255, 255, .155), rgba(255, 255, 255, .07));
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .09), inset 0 1px 0 rgba(255, 255, 255, .13);
  }
  .wx .tile, .solid .tile { background: linear-gradient(155deg, #35353b, #212125); }
  .tile.clear { background: none !important; box-shadow: none !important; overflow: visible; }
  .tile.round { border-radius: 999px; }
  .tile.gone { opacity: .6; }
  .pad { position: absolute; inset: 0; padding: 14px; display: flex; flex-direction: column; }
  .wx .pad { padding: 9px 10px; }
  .row { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .wx .row { gap: 7px; }
  .col { display: flex; flex-direction: column; min-width: 0; }
  .sp { flex: 1; min-width: 0; }
  .end { margin-top: auto; }
  .nm { font-size: 14.5px; line-height: 1.2; font-weight: 600; letter-spacing: -.01em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .sub { font-size: 12.5px; line-height: 1.28; font-weight: 500; color: #ffffffa8; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .val { font-size: 25px; line-height: 1.05; font-weight: 600; letter-spacing: -.025em; white-space: nowrap; }
  .val small { font-size: .58em; font-weight: 600; letter-spacing: 0; opacity: .75; margin-left: 1px; }
  small.u { margin-left: 3px !important; }
  .big { font-size: 44px; line-height: 1; font-weight: 600; letter-spacing: -.04em; white-space: nowrap; }
  .big small { font-size: .5em; letter-spacing: 0; opacity: .75; }
  .wx .nm { font-size: 13px; }
  .wx .sub { font-size: 11.5px; }
  .wx .val { font-size: 20px; }
  .wx .big { font-size: 33px; }
  .ink { text-shadow: 0 1px 3px #0007; }
  .well { width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; flex: none; background: color-mix(in srgb, var(--c, #fff) 24%, #ffffff0d); color: color-mix(in srgb, var(--c, #fff) 78%, #fff); }
  .well.on { background: var(--c); color: #fff; }
  .wx .well { width: 29px; height: 29px; }
  .btn { height: 40px; min-width: 40px; border-radius: 20px; display: grid; place-items: center; flex: none; background: #ffffff24; font-size: 13.5px; font-weight: 600; }
  .wx .btn { height: 34px; min-width: 34px; font-size: 12px; }
  .btn.w { background: #fff; color: #111; }
  .btn.c { background: var(--c); color: #fff; }
  .chip { height: 32px; padding: 0 13px; border-radius: 16px; display: inline-flex; align-items: center; gap: 6px; flex: none; background: #ffffff1f; font-size: 13px; font-weight: 600; color: #ffffffd0; white-space: nowrap; }
  .chip.on { background: var(--c); color: #fff; }
  .wx .chip { height: 28px; padding: 0 10px; font-size: 12px; }
  .fill { position: absolute; left: 0; right: 0; bottom: 0; height: var(--v); background: linear-gradient(color-mix(in srgb, var(--c) 94%, #fff), color-mix(in srgb, var(--c) 62%, #000)); }
  .fill.side { top: 0; right: auto; height: auto; width: var(--v); background: linear-gradient(90deg, color-mix(in srgb, var(--c) 58%, #000), color-mix(in srgb, var(--c) 92%, #fff)); }
  .grip { position: absolute; left: 50%; top: 7px; width: 34px; height: 4px; margin-left: -17px; border-radius: 2px; background: #ffffffd9; box-shadow: 0 1px 2px #0005; }
  .fill.side .grip { left: auto; right: 7px; top: 50%; width: 4px; height: 26px; margin: -13px 0 0; }
  .fill.low .grip { top: -10px; }
  .wx .grip { width: 22px; height: 3px; margin-left: -11px; top: 5px; }
  .wx .fill.low .grip { top: -7px; }
  .rail { position: absolute; left: 16px; right: 16px; bottom: 9px; height: 4px; border-radius: 2px; background: var(--rail, #ffffff38); box-shadow: 0 0 0 .5px #0003; }
  .rail i { position: absolute; top: 50%; left: var(--x); width: 10px; height: 10px; margin: -5px; border-radius: 50%; background: #fff; box-shadow: 0 1px 4px #0009; }
  .wx .rail { left: 13px; right: 13px; bottom: 6px; height: 3px; }
  .wx .rail i { width: 8px; height: 8px; margin: -4px; }
  .lvt { position: absolute; left: 0; right: 0; bottom: 0; height: var(--v); background: var(--mix, var(--c)); opacity: .26; -webkit-mask: linear-gradient(transparent, #000 22px); mask: linear-gradient(transparent, #000 22px); }
  .lvg { position: absolute; z-index: 2; right: 10px; top: 11px; bottom: 11px; width: 4px; border-radius: 2px; background: #ffffff2e; overflow: hidden; }
  .wx .lvg { right: 8px; top: 9px; bottom: 9px; width: 3px; }
  .lvg i { position: absolute; left: 0; right: 0; bottom: 0; height: var(--v); border-radius: 2px; background: #fff; }
  .tile:has(> .lvg) > .pad.r { padding-right: 27px; }
  .wx .tile:has(> .lvg) > .pad.r { padding-right: 20px; }
  .tile:has(> .lvg) > .rail { right: 28px; }
  .wx .tile:has(> .lvg) > .rail { right: 21px; }
  /* A small picture of a page, and a person who asked for less motion. */
  .calm *, .calm *::before, .calm *::after { animation: none !important; }
  @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; } }
  /* A face with no drawing of its own yet. */
  .k-plain .pad.r { flex-direction: row; align-items: center; gap: 10px; padding: 0 12px; }
  .wx .k-plain .pad.r { gap: 7px; padding: 0 9px; }
  .k-plain .pad.r .val { font-size: 19px; }
  .wx .k-plain .pad.r .val { font-size: 15px; }
`;
