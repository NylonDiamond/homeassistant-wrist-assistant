// What the stills of the new looks of lights share: a lamp as they read it, its
// colors, the lamps of a room or of a group, and the words at a tile's foot. The
// mock's drawings are in tiles/lights.js of docs/more-looks-mocks-2026-12 in the
// app repo.

import { type TemplateResult, html } from "lit";
import { type LiveEntity, liveHasWord } from "../../live-tiles.js";
import type { LivePlain } from "../dress/plain.js";
import { type LiveBox, type LiveDraw, type Rgb, clamp, kelvinRgb, rgbCss } from "../kit.js";
import { hueOf, lampIcon } from "../lights.js";
import { lampOf } from "../room.js";
import { nameLine, shortened, wordsWidth } from "../shades.js";
import { art, listOf } from "../words.js";

export const R = (n: number): number => +n.toFixed(1);

// ── colors ───────────────────────────────────────────────────────────────

export function hslRgb(hue: number, saturation: number, light: number): Rgb {
  const a = (saturation / 100) * Math.min(light / 100, 1 - light / 100);
  const part = (n: number) => {
    const k = (n + hue / 30) % 12;
    return Math.round(255 * (light / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return [part(0), part(8), part(4)];
}

const parts = (color: string | Rgb): readonly number[] =>
  typeof color !== "string" ? color : color.startsWith("#") ? [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)) : (color.match(/[\d.]+/g) ?? []).map(Number);

/** `f` of the way from one color to another, for a drawing. */
export function mix(from: string | Rgb, to: string | Rgb, f: number): string {
  const a = parts(from);
  const b = parts(to);
  return rgbCss([0, 1, 2].map((i) => a[i]! + (b[i]! - a[i]!) * clamp(f, 0, 1)));
}

/** The name of a color by its place on the wheel. */
export const hueName = (hue: number): string => (hue < 15 || hue > 345 ? "Red" : hue < 45 ? "Orange" : hue < 70 ? "Yellow" : hue < 160 ? "Green" : hue < 200 ? "Aqua" : hue < 255 ? "Blue" : hue < 295 ? "Purple" : "Pink");

/** The line of colors a finger walks along. */
export const HUE_TRACK = `linear-gradient(90deg,${[0, 40, 60, 120, 180, 220, 280, 320, 340].map((h) => `hsl(${h} 90% 68%)`).join(",")})`;

// ── one lamp ─────────────────────────────────────────────────────────────

export interface Lamp {
  on: boolean;
  gone: boolean;
  /** It has a brightness. One without is at 100 while it is on. */
  dims: boolean;
  v: number;
  /** It has warmth, or colors, to set. */
  warm: boolean;
  colors: boolean;
  kelvin: number;
  rgb: Rgb;
  /** Where its color is on the wheel; undefined while it shines white. */
  hue: number | undefined;
  name: string;
  icon: string;
}

const COLORS = ["hs", "rgb", "rgbw", "rgbww", "xy"];

export function readLamp(entity: LiveEntity | undefined, name: string): Lamp {
  const one = lampOf(entity);
  const colors = listOf(entity, "supported_color_modes").some((mode) => COLORS.includes(mode));
  return { on: one.on, gone: one.gone, dims: one.slides, v: one.v, warm: one.warm, colors, kelvin: one.kelvin, rgb: one.color, hue: one.on ? hueOf(entity) : undefined, name, icon: lampIcon(entity) ?? "lightbulb.fill" };
}

/** A lamp of the mock's house: white by its warmth, or a color. */
export const sample = (name: string, v: number, kelvin: number, more: Partial<Lamp> = {}): Lamp =>
  ({ on: true, gone: false, dims: true, v, warm: true, colors: false, kelvin, rgb: kelvinRgb(kelvin), hue: undefined, name, icon: "lightbulb.fill", ...more });
export const colored = (name: string, v: number, hue: number, saturation: number, light: number, more: Partial<Lamp> = {}): Lamp =>
  sample(name, v, 2700, { warm: false, colors: true, hue, rgb: hslRgb(hue, saturation, light), ...more });

/** The lamp of the tile, or the mock's good example. */
export const lampIn = (t: LiveDraw, example: Lamp): Lamp => (t.sample ? { ...example, name: t.name } : readLamp(t.entity, t.name));

/** How bright, 0 to 1, and how much of it a drawing shows. */
export const amt = (s: Lamp): number => (s.on ? s.v / 100 : 0);
export const lum = (s: Lamp): number => (s.on ? 0.35 + 0.65 * amt(s) : 0);
export const colorOf = (s: Lamp): string => rgbCss(s.rgb);
export const valueOf = (s: Lamp): string => (s.gone ? "Offline" : !s.on ? "Off" : s.dims ? `${s.v}%` : "On");
export const lampCls = (s: Lamp): string => (s.on ? "on" : s.gone ? "gone" : "");

/** What a style that draws these looks itself shows of a lamp. */
export const lampPlain = (t: LiveDraw, s: Lamp, more: Partial<LivePlain> = {}): LivePlain => ({
  kind: { is: "level", share: s.gone || !s.dims ? undefined : amt(s) }, icon: t.icon === t.face.icon ? s.icon : t.icon, name: t.name,
  value: s.gone ? "?" : s.on && s.dims ? String(s.v) : valueOf(s), unit: s.on && s.dims ? "%" : "", line: s.gone ? "Offline" : "",
  tone: s.on ? "on" : "rest", light: s.on ? s.rgb : undefined, buttons: [], isGone: s.gone, ...more,
});

// ── several lamps ────────────────────────────────────────────────────────

/** Each light group as its own lamps, none of them twice. A group that does not
 * say what is in it counts as one lamp. */
export function eachLamp(t: LiveDraw, all: readonly LiveEntity[]): LiveEntity[] {
  const seen = new Set<string>();
  const out: LiveEntity[] = [];
  const add = (one: LiveEntity, deep: number) => {
    if (seen.has(one.entity_id)) return;
    seen.add(one.entity_id);
    const members = deep > 2 ? [] : listOf(one, "entity_id").filter((id) => /^(light|switch)\./.test(id)).flatMap((id) => t.state(id) ?? []);
    if (members.length > 0) members.forEach((member) => add(member, deep + 1));
    else out.push(one);
  };
  all.forEach((one) => add(one, 0));
  return out;
}

export const friendly = (entity: LiveEntity): string => (typeof entity.attributes?.friendly_name === "string" ? entity.attributes.friendly_name : entity.entity_id);
/** "Shelf 2" stands before "Shelf 10". */
export const inOrder = (a: string, b: string): number => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });

/** The bulbs of one thing: the picked ones, else those of the tile's own group,
 * else its own light and then the others of its device. */
export function bulbsOf(t: LiveDraw, sorted = false): LiveEntity[] {
  const own = t.entity;
  if (own === undefined || t.picked("lights")) return eachLamp(t, t.role("lights"));
  const group = eachLamp(t, [own]);
  if (group.length !== 1 || group[0] !== own) return group;
  const rest = t.role("lights").filter((one) => one.entity_id !== own.entity_id);
  return eachLamp(t, [own, ...(sorted ? rest.sort((a, b) => inOrder(friendly(a), friendly(b))) : rest)]);
}

/** The main light of a strip is no part of it when it has others. */
export const isMain = (entity: LiveEntity): boolean => liveHasWord(`${entity.entity_id.replace(/[._]/g, " ")} ${friendly(entity)}`, ["main", "master"]);

export interface Crowd { lamps: readonly Lamp[]; on: number; here: number; mean: number; cls: string; word: string }

/** What several lamps say together. One that does not answer is not counted. */
export function crowdOf(lamps: readonly Lamp[]): Crowd {
  const lit = lamps.filter((one) => one.on);
  const here = lamps.filter((one) => !one.gone).length;
  const word = lamps.length === 0 ? "No lights" : here === 0 ? "Offline" : lit.length === 0 ? "All off" : `${lit.length} on`;
  return { lamps, on: lit.length, here, mean: lit.length === 0 ? 0 : Math.round(lit.reduce((sum, one) => sum + one.v, 0) / lit.length), cls: lit.length > 0 ? "on" : lamps.length > 0 && here === 0 ? "gone" : "", word };
}

export const crowdPlain = (t: LiveDraw, s: Crowd, name: string, more: Partial<LivePlain> = {}): LivePlain => ({
  kind: { is: "level", share: s.here === 0 ? undefined : s.mean / 100 }, icon: t.icon, name, value: s.word, unit: "", line: "",
  tone: s.on > 0 ? "on" : "rest", light: s.lamps.find((one) => one.on)?.rgb, buttons: [], isGone: s.lamps.length > 0 && s.here === 0, ...more,
});

/** A room's name in `px` points: whole, else "Living" for "Living Room", and
 * "Kitchen" for "Kitchen and Dining". */
export function roomIn(name: string, px: number, full: number): string {
  const fits = (words: string) => wordsWidth(words, full) <= px;
  if (fits(name)) return name;
  const short = name.length > 5 ? name.replace(/ room$/i, "") : name;
  return fits(short) ? short : short.split(/\s+(?:and|&|\+|\/)\s+/i)[0]!;
}

// ── drawings and words ───────────────────────────────────────────────────

/** A drawing over the whole tile, a hair larger so no edge shows. No
 * number needs more than three digits after its point. */
export const picture = (b: LiveBox, markup: string): TemplateResult => art(`<svg class="art" viewBox="0 0 ${R(b.w)} ${R(b.h)}" preserveAspectRatio="xMinYMin slice">${markup.replace(/(\.\d{3})\d+/g, "$1")}</svg>`);

/** A symbol with its middle at a place of the drawing. */
export const signAt = (t: LiveDraw, name: string, x: number, y: number, size: number, color: string): TemplateResult =>
  html`<div class="sy" style=${`left:${R(x - size / 2)}px;top:${R(y - size / 2)}px;color:${color}`}>${t.symbol(name, size)}</div>`;
export const WARN = "exclamationmark.triangle.fill";
/** The sign on a lamp that does not answer. */
export const warnAt = (t: LiveDraw, x: number, y: number, size: number): TemplateResult => signAt(t, WARN, x, y, size, "#ffcf5c");

/** The name and the value at the foot. Where there is no room for both the
 * drawing says how bright it is, and Offline is a small sign. */
export function foot(t: LiveDraw, name: string, value: string, style = ""): TemplateResult {
  const w = t.box.watch;
  const narrow = w && t.box.w < 120;
  const side = narrow ? 9 : w ? 10 : 14;
  const px = t.box.w - 2 * side;
  const full = w ? 13 : 14.5;
  const said = narrow && value === "100%" ? "Full" : value;
  const left = px - wordsWidth(said, full) - 6;
  const short = shortened(name, px, full);
  const both = wordsWidth(short, full) * (w ? 0.88 : 0.74) <= left;
  const sign = !both && value === "Offline";
  const size = w ? 13 : 15;
  return html`<div class="pad" style=${`padding-left:${side}px;padding-right:${side}px;${style}`}><div class="end row ft">${both ? html`${nameLine(name, left, w, "flex:1")}<div class="nm" style="flex:none">${said}</div>` : nameLine(name, sign ? px - size - 6 : px, w, "flex:1")}${sign ? html`<span style="color:#ffcf5c">${t.symbol(WARN, size)}</span>` : ""}</div></div>`;
}

/** The value large and the name under it, in the middle. */
export function middle(t: LiveDraw, value: unknown): TemplateResult {
  const w = t.box.watch;
  return html`<div class="tx"><div class="val ink">${value}</div>${nameLine(t.name, t.box.w - (w ? 10 : 14), w, `margin-top:${w ? 0 : 2}px`)}</div>`;
}
export const largeValue = (s: Lamp): TemplateResult => (s.on && s.dims ? html`${s.v}<small>%</small>` : s.gone ? html`<span style="font-size:.72em">Offline</span>` : html`${valueOf(s)}`);

/** The drawing at the left and the words beside it: a low tile, and a wide one
 * that would leave a drawing in its middle too small. */
export const inOneLine = (b: LiveBox): boolean => b.low || b.w > b.h * 2.5;

/** The name and the value beside a drawing `from` points wide, on a low tile. */
export function beside(t: LiveDraw, s: Lamp, from: number): TemplateResult {
  const w = t.box.watch;
  const value = valueOf(s);
  const px = t.box.w - from - (w ? 10 : 14);
  const left = px - 8 - wordsWidth(value, w ? 13 : 14.5);
  return html`<div class="pad r" style=${`padding:0 ${w ? 10 : 14}px 0 ${R(from)}px`}>${nameLine(t.name, left, w, "flex:1")}<div class="nm" style="flex:none">${value}</div></div>`;
}

/** What the faces of this board share in CSS, for these faces only. */
export function sharedStyles(faces: readonly string[]): string {
  const k = `:is(${faces.map((face) => `.k-${face}`).join(",")})`;
  return `
${k} .art{position:absolute;left:0;top:0;width:calc(100% + 1px);height:calc(100% + 1px);display:block}${k}.gone .art{opacity:.8}
${k} .sy{position:absolute}${k} .ft{gap:6px;justify-content:space-between}${k} .ft .nm,${k} .tx .nm{text-shadow:0 1px 3px #0007}
${k} .tx{position:absolute;left:5px;right:5px;bottom:21px;text-align:center}.wx ${k} .tx{bottom:12px}
${k} .pad.r{flex-direction:row;align-items:center;gap:8px}`;
}

/** Stars in the upper part of a night: x, y, size. */
const STARS: readonly (readonly [number, number, number])[] = [
  [0.06, 0.2, 1], [0.15, 0.09, 0.7], [0.22, 0.31, 0.9], [0.31, 0.14, 1.1], [0.42, 0.07, 0.7], [0.49, 0.24, 0.9], [0.58, 0.12, 1.1], [0.67, 0.28, 0.7],
  [0.74, 0.08, 0.9], [0.83, 0.21, 1.1], [0.91, 0.11, 0.8], [0.96, 0.33, 0.9], [0.36, 0.38, 0.7], [0.11, 0.44, 0.8], [0.87, 0.42, 0.7],
];
/** `words` keeps them off a line of words in the corner. */
export const stars = (w: number, h: number, opacity: number, count = 15, words = false): string =>
  `<g fill="#fff" opacity="${opacity}">${STARS.slice(0, count).filter(([x, y]) => !words || x > 0.42 || y > 0.35).map(([x, y, r]) => `<circle cx="${R(x * w)}" cy="${R(y * h)}" r="${R(r * 0.8)}"/>`).join("")}</g>`;
