// What the stills of the new looks of doors, locks and shades share: the pens of
// the mock (tiles/doors.js of docs/more-looks-mocks-2026-12 in the app repo), a
// lock, a shade and a door sensor as these looks read them, and the words at a
// tile's foot. The app reads them the same way (LiveHouseLook.swift and the
// models beside it).

import { type SVGTemplateResult, type TemplateResult, html, nothing, svg } from "lit";
import { unsafeSVG } from "lit/directives/unsafe-svg.js";
import type { LiveEntity } from "../../live-tiles.js";
import { heard } from "../art.js";
import { liftOf } from "../entries.js";
import { line, shorter, sizeFor, wholeWords, wordsWidth } from "../fit.js";
import { type LiveBox, type LiveDraw, clamp, isGone, numberOf } from "../kit.js";
import { doorOf } from "../lock.js";
import { shadeOf } from "../room.js";
import { minutesSince } from "../words.js";

export const OPEN = "#ffb340";
export const SHUT = "#4ed27a";
export const BAD = "#ff7a6b";
export const SOFT = "#ffffffd0";
export const NO_ANSWER = "No answer";
const PI = Math.PI;
/** Degrees as the drawings turn. */
export const rad = (degrees: number): number => (degrees * PI) / 180;

// ── the pens ─────────────────────────────────────────────────────────────

export const f = (n: number): string => n.toFixed(1);

const parts = (color: string): number[] => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
/** `t` of the way from one color to another. */
export function mix(from: string, to: string, t: number): string {
  const a = parts(from);
  const b = parts(to);
  return `#${a.map((x, i) => Math.round(x + (b[i]! - x) * clamp(t, 0, 1)).toString(16).padStart(2, "0")).join("")}`;
}
export const lt = (color: string, t: number): string => mix(color, "#ffffff", t);
export const sd = (color: string, t: number): string => mix(color, "#2a1018", t);
export const dk = (color: string, t: number): string => mix(color, "#000000", t);

/** Offset, color, and opacity where it is not whole. */
type Stop = readonly [offset: number, color: string, opacity?: number];
const stops = (list: readonly Stop[]): string => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("");
export const gr = (id: string, list: readonly Stop[], way = 'x2="0" y2="1"'): string => `<linearGradient id="${id}" ${way}>${stops(list)}</linearGradient>`;
export const rg = (id: string, list: readonly Stop[], way = ""): string => `<radialGradient id="${id}" ${way}>${stops(list)}</radialGradient>`;

export const rc = (x: number, y: number, w: number, h: number, fill: string, r = 0, more = ""): string => `<rect x="${f(x)}" y="${f(y)}" width="${f(Math.max(0, w))}" height="${f(Math.max(0, h))}"${r > 0 ? ` rx="${f(r)}"` : ""} fill="${fill}" ${more}/>`;
export const ln = (x: number, y: number, x2: number, y2: number, color: string, w = 1, more = ""): string => `<path d="M${f(x)} ${f(y)}L${f(x2)} ${f(y2)}" stroke="${color}" stroke-width="${+w.toFixed(2)}" fill="none" ${more}/>`;
export const ci = (x: number, y: number, r: number, fill: string, more = ""): string => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}" ${more}/>`;
export const el = (x: number, y: number, rx: number, ry: number, fill: string, more = ""): string => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}" ${more}/>`;
export type Point = readonly [x: number, y: number];
export const po = (points: readonly Point[], fill: string, more = ""): string => `<path d="M${points.map((p) => `${f(p[0])} ${f(p[1])}`).join("L")}z" fill="${fill}" ${more}/>`;

/** A flat door that turns on its hinge, in true perspective: away from you is
 * plus. Its corners are 0 to 1, and `eye` is the height that stays level. */
export type Hinge = (u: number, v: number) => Point;
export const hinge = (x: number, y: number, w: number, h: number, turn: number, dir = 1, deep = 0.42, eye = 0.46): Hinge => (u, v) => {
  const s = 1 / (1 + u * Math.sin(turn) * deep);
  return [x + dir * w * u * Math.cos(turn) * s, y + h * eye + (v - eye) * h * s];
};
export const pan = (at: Hinge, a: number, b: number, c: number, d: number, fill: string, more = ""): string => po([at(a, b), at(c, b), at(c, d), at(a, d)], fill, more);

type Part = string | SVGTemplateResult;
/** The drawing that fills its tile. Its strings are only numbers and colors: a
 * word of the home comes in as a template (`word`). */
export const drawing = (b: Pick<LiveBox, "w" | "h">, defs: string, ...drawn: readonly Part[]): TemplateResult =>
  html`<svg class="art" viewBox=${`0 0 ${f(b.w)} ${f(b.h)}`} aria-hidden="true"><defs>${unsafeSVG(defs)}</defs>${drawn.map((one) => (typeof one === "string" ? unsafeSVG(one) : one))}</svg>`;

/** A word in a drawing. */
export const word = (x: number, y: number, words: string, size: number, fill: string, anchor = "start"): SVGTemplateResult =>
  svg`<text x=${f(x)} y=${f(y)} font-size=${size} font-weight="600" fill=${fill} text-anchor=${anchor}>${words}</text>`;
/** A symbol in a drawing, by its middle. */
export const glyph = (t: LiveDraw, name: string, x: number, y: number, size: number, color: string, opacity = 1): SVGTemplateResult =>
  svg`<g transform=${`translate(${f(x - size / 2)} ${f(y - size / 2)})`} style=${`color:${color}`} opacity=${opacity}>${t.symbol(name, size)}</g>`;

// ── the words at the foot ────────────────────────────────────────────────

const DOOR = /\b(door|lock|smart lock|deadbolt|sensor|contact)\b/gi;
/** A door's name where it stands alone: "Front Door" is "Front" in a small tile. */
export const called = (name: string, px: number, size: number): string => shorter(name, px, size, DOOR);

export const sizes = (w: boolean): readonly [name: number, sub: number] => (w ? [13, 11.5] : [14.5, 12.5]);

const SHORT: Readonly<Record<string, string>> = { "Position unknown": "Not known", "Standing open": "Open" };
/** How it stands, in fewer words where it must be. It gets smaller before a
 * word of it is left out: "No" of "No answer" says something else. */
export function stands(cls: string, said: string, px: number, most: number, style = ""): TemplateResult {
  const own = wordsWidth(said, 10.5) <= px ? said : SHORT[said] ?? said;
  const size = sizeFor(own, px, most);
  return size < 8.5 ? line(cls, own, px, most, style) : html`<div class=${cls} style=${`${size < most ? `font-size:${size}px;` : ""}${style}`}>${own}</div>`;
}

/** A name in `px`, never cut in a word. It keeps clear of the edge: letters
 * differ by the browser. */
export function named(cls: string, name: string, px: number, most: number): TemplateResult {
  const said = wholeWords(name, px * 0.95, 10.5);
  const size = sizeFor(said, px * 0.95, most, 5);
  return html`<div class=${cls} style=${size < most ? `font-size:${size}px` : ""}>${said}</div>`;
}

/** A name, and a line under it, in `px`. */
export function words(w: boolean, name: string, sub: string, px: number, style = "", ink = " ink"): TemplateResult {
  const [n, s] = sizes(w);
  return html`${name === "" ? nothing : name === NO_ANSWER || name in SHORT ? stands(`nm${ink}`, name, px, n) : named(`nm${ink}`, name, px, n)}${sub === "" ? nothing : stands(`sub${ink}`, sub, px, s, `color:${SOFT};${style}`)}`;
}

/** The sign that says which way to slide. */
export const hint = (t: LiveDraw, way: "right" | "down", size: number): TemplateResult => html`<div class=${`dr3h ${way}`}>${t.symbol(`chevron.compact.${way}`, size)}${t.symbol(`chevron.compact.${way}`, size)}</div>`;
/** The quiet sign that it slides both ways. */
export const both = (t: LiveDraw, way: "h" | "v"): TemplateResult => html`<div class=${`dr3b ${way}`}>${t.symbol(way === "v" ? "chevron.compact.up" : "chevron.compact.left", 14)}${t.symbol(way === "v" ? "chevron.compact.down" : "chevron.compact.right", 14)}</div>`;

/** The words on the dark at the foot of a picture, with a sign at their right. */
export function low(b: LiveBox, name: string, sub: string, style = "", right: TemplateResult | typeof nothing = nothing, padding = b.watch ? "8px 9px" : "12px 13px", dark = true, across = 20): TemplateResult {
  const px = b.w - (b.watch ? 18 : 26) - (right === nothing ? 0 : across);
  return html`${dark ? html`<div class="foot"></div>` : nothing}<div class="pad" style=${`padding:${padding}`}><div class="end row" style="align-items:flex-end;gap:4px"><div class="col sp">${words(b.watch, called(name, px, sizes(b.watch)[0]), sub, px, style)}</div>${right}</div></div>`;
}

// ── a lock, a garage or a gate ───────────────────────────────────────────

export interface Bolt {
  /** Nobody knows how it stands: a gray picture. */
  gone: boolean;
  open: boolean;
  jammed: boolean;
  /** The door stands open, whatever its lock says. */
  ajar: boolean;
  busy: boolean;
  /** How far the drawing is open, 0 to 1. */
  k: number;
  words: string;
  /** A finger may open it by a slide. */
  slides: boolean;
}

export function boltOf(t: LiveDraw, cover = false): Bolt {
  const tap = t.option("how") === "tap";
  if (t.sample) return { gone: false, open: false, jammed: false, ajar: false, busy: false, k: 0, words: cover ? "Closed" : "Locked", slides: !tap };
  const s = doorOf(t.entity?.state, cover ? "gate" : "lock", false);
  const jammed = s.words === "Jammed";
  const ajar = !cover && heard(t, "door")?.state === "on";
  const known = cover && numberOf(t.entity, "current_position") !== undefined;
  return {
    gone: s.gone, open: s.open, jammed, ajar, busy: s.busy,
    k: s.gone ? 0 : known ? liftOf(t.entity) : jammed || s.busy ? 0.5 : s.open ? 1 : 0,
    words: s.gone ? NO_ANSWER : jammed ? "Jammed" : ajar ? "Standing open" : s.words,
    slides: !tap && !s.gone && !s.open && !s.busy && !ajar,
  };
}
export const boltColor = (s: Bolt): string => (s.gone ? "" : s.jammed ? `color:${BAD}` : s.open || s.ajar ? `color:${OPEN}` : "");
export const goneCls = (gone: boolean, more = ""): string => `${more}${gone ? " na" : ""}`.trim();

/** The colors a door is painted in. */
const PAINT: Readonly<Record<string, string>> = { red: "#b3352c", teal: "#1f7a78", yellow: "#e0a526", navy: "#2b4475", green: "#2f5d46", white: "#e9e6df", black: "#2b2d33" };
export const paintOf = (t: LiveDraw): string => PAINT[String(t.option("color") ?? "red")] ?? PAINT.red!;

// ── a shade ──────────────────────────────────────────────────────────────

export interface Shade {
  /** It does not answer, or does not say where it is. */
  gone: boolean;
  /** Percent open. */
  v: number;
  slides: boolean;
  words: string;
  /** Closed, or wide open. */
  end: boolean;
}

export const placeWords = (v: number): string => (v < 2 ? "Closed" : v > 98 ? "Open" : `${Math.round(v)}% open`);

/** How a shade stands. One that can be set to a place and says none is not
 * drawn as open. */
export function readShade(entity: LiveEntity | undefined): Shade {
  const s = shadeOf(entity);
  if (s.gone) return { gone: true, v: 50, slides: false, words: entity?.state === "unknown" ? "Position unknown" : NO_ANSWER, end: false };
  const place = numberOf(entity, "current_position");
  if (place === undefined && s.slides && entity?.state === "open") return { gone: true, v: 50, slides: false, words: "Position unknown", end: false };
  const moves = place === undefined && (entity?.state === "opening" || entity?.state === "closing");
  return { gone: false, v: s.v, slides: s.slides, words: moves ? s.words : placeWords(s.v), end: !moves && (s.v < 2 || s.v > 98) };
}
export const shadeIn = (t: LiveDraw, sample: number): Shade => (t.sample ? { gone: false, v: sample, slides: true, words: placeWords(sample), end: false } : readShade(t.entity));

// ── a sensor on a door ───────────────────────────────────────────────────

export interface Ajar { gone: boolean; open: boolean; minutes: number | undefined }
export function ajarIn(t: LiveDraw, minutes: number): Ajar {
  if (t.sample) return { gone: false, open: true, minutes };
  const gone = isGone(t.entity);
  return { gone, open: !gone && t.entity?.state === "on", minutes: gone ? undefined : minutesSince(t.entity) };
}

export const DOORS_STYLES = `
.dr3 .art{position:absolute;left:0;top:0;width:calc(100% + 1px);height:calc(100% + 1px);display:block}.dr3 .art text{font-family:inherit}
.dr3 .foot{position:absolute;left:0;right:0;bottom:0;height:64px;background:linear-gradient(transparent,#000000a8)}.wx .dr3 .foot{height:44px}
.dr3h{display:flex;color:#fff;opacity:.95;flex:none;margin-bottom:1px}.dr3h svg{filter:drop-shadow(0 1px 2px #0008)}.dr3h svg+svg{margin-left:-6px}.dr3h.down{flex-direction:column}.dr3h.down svg+svg{margin:-7px 0 0}
.dr3b{display:flex;gap:1px;color:#fff;opacity:.72;flex:none;margin-bottom:1px;filter:drop-shadow(0 1px 2px #0008)}.dr3b.v{flex-direction:column;gap:0}.dr3b.v svg+svg{margin-top:-3px}
.dr3.na .art{filter:grayscale(1) brightness(.62)}.dr3.na .sub{color:#ffffffb0!important}`;
