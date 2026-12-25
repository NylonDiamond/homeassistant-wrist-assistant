// What the stills of the new looks of heating, fans and air share: a thermostat
// or a room's sensor as they read it, the one scale of warmth, and the words at a
// tile's edges. The mock's drawings are in tiles/climate.js of
// docs/more-looks-mocks-2026-12 in the app repo.

import { type TemplateResult, html, nothing } from "lit";
import type { LiveEntity } from "../../live-tiles.js";
import { tileKind } from "../../model.js";
import { inCelsius } from "../car.js";
import { type Heat, heatOf } from "../climate.js";
import { type LiveBox, type LiveDraw, clamp, isGone, numberOf } from "../kit.js";
import { line, widthOf } from "../switch-parts.js";
import { art, digits, stepDigits, textOf } from "../words.js";

// ── drawing, as the mock writes it ───────────────────────────────────────

export const F = (n: number): string => n.toFixed(1);
export const picture = (b: LiveBox, inside: string): TemplateResult => art(`<svg class="art" viewBox="0 0 ${F(b.w)} ${F(b.h)}" aria-hidden="true">${inside}</svg>`);
export const rect = (x: number, y: number, w: number, h: number, r: number | string, fill: string, more = ""): string =>
  `<rect x="${F(x)}" y="${F(y)}" width="${F(Math.max(0, w))}" height="${F(Math.max(0, h))}" rx="${r}" fill="${fill}" ${more}/>`;
export type Stop = readonly [at: number, color: string, opacity?: number];
const stops = (all: readonly Stop[]) => all.map(([at, color, opacity]) => `<stop offset="${at}" stop-color="${color}"${opacity === undefined ? "" : ` stop-opacity="${opacity}"`}/>`).join("");
/** From top to bottom, or from left to right for `down` false. */
export const lin = (id: string, all: readonly Stop[], down = true): string => `<linearGradient id="${id}" ${down ? 'x2="0" y2="1"' : ""}>${stops(all)}</linearGradient>`;
export const rad = (id: string, all: readonly Stop[], more = ""): string => `<radialGradient id="${id}" ${more}>${stops(all)}</radialGradient>`;

// ── colors ───────────────────────────────────────────────────────────────

const parts = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** `k` of the way from one color to another. */
export function mix(from: string, to: string, k: number): string {
  const a = parts(from);
  const b = parts(to);
  return `#${a.map((v, i) => Math.round(v + (b[i]! - v) * clamp(k, 0, 1)).toString(16).padStart(2, "0")).join("")}`;
}

/** One scale from cold to hot, for every look here. */
const WARMTHS = ["#3f6fc4", "#5d96c9", "#8db7bd", "#e2cf9e", "#f2b159", "#ea7a3c", "#cb3f33"] as const;
const FAHRENHEIT = [58, 62, 65, 67.5, 70, 73, 77];
const CELSIUS = [14.5, 16.5, 18.5, 19.5, 21, 23, 25];
export const warmStops = (celsius: boolean): readonly number[] => (celsius ? CELSIUS : FAHRENHEIT);
/** The same colors from one end to another, for what is no room. */
export const spread = (low: number, high: number): number[] => WARMTHS.map((_, i) => low + (Math.max(1, high - low) * i) / (WARMTHS.length - 1));
export function warmColor(value: number, among: readonly number[]): string {
  if (value <= among[0]!) return WARMTHS[0];
  for (let i = 1; i < among.length; i++) if (value <= among[i]!) return mix(WARMTHS[i - 1]!, WARMTHS[i]!, (value - among[i - 1]!) / (among[i]! - among[i - 1]!));
  return WARMTHS[6];
}

const light = (hex: string): number => {
  const [r, g, b] = parts(hex).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (one: string, two: string): number => {
  const [a, b] = [light(one), light(two)];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
};
/** White or the dark ink, whichever stands out more; black where neither comes
 * to 4.5 to 1. */
export function inkOn(ground: string, dark = "#241c12"): string {
  const white = contrast("#ffffff", ground);
  const ink = contrast(dark, ground);
  if (Math.max(white, ink) >= 4.5) return white >= ink ? "#ffffff" : dark;
  return white >= contrast("#000000", ground) ? "#ffffff" : "#000000";
}

// ── a room ───────────────────────────────────────────────────────────────

/** A thermostat as a look draws it, or a sensor's temperature. */
export interface Warm {
  gone: boolean;
  /** A temperature sensor: a picture only. */
  sensor: boolean;
  celsius: boolean;
  off: boolean;
  /** How warm it is; undefined when nobody says. */
  now: number | undefined;
  /** The target in use; none while it is off, and in a mode with none. */
  target: number | undefined;
  /** The two it holds the room between. */
  range: readonly [number, number] | undefined;
  low: number;
  high: number;
  step: number;
  act: -1 | 0 | 1;
  mode: Heat["mode"];
  /** "Heating to 71°", "Set to 71°", "Off", "Drying", "No answer". */
  line: string;
  /** The same for little room: "To 71°", "Offline". */
  short: string;
  /** Up and down moves the target: the small sign for it stands there. */
  slides: boolean;
}

/** A room's temperature: whole in °F, to the tenth in °C. */
export const roomWords = (s: Pick<Warm, "celsius">, value: number): string => `${digits(value, s.celsius ? 1 : 0)}°`;
export const targetWords = (s: Pick<Warm, "step">, value: number): string => `${digits(value, Math.max(s.step < 1 ? 1 : 0, stepDigits(s.step)))}°`;
/** "67°", or nothing. */
export const nowOf = (s: Warm): string => (s.gone || s.now === undefined ? "" : roomWords(s, s.now));
/** What it does, or the mode while it rests. */
export const doing = (s: Warm): string => (s.gone ? "Offline" : s.act > 0 ? "Heating" : s.act < 0 ? "Cooling" : s.line === "Drying" || s.line === "Fan on" ? s.line : s.mode);
/** "67° now", or why there is none. */
export const nowLine = (s: Warm, short = false): string => (s.gone ? (short ? s.short : s.line) : s.now === undefined ? (s.sensor ? "" : doing(s)) : `${nowOf(s)} now`);
/** What "nothing is known" is drawn round. */
export const restOf = (s: Warm): number => s.now ?? (s.celsius ? 20 : 68);

/** The picked sensor in place of the thermostat's own, where it answers. */
const heard = (list: readonly LiveEntity[]): LiveEntity | undefined => list.find((one) => !isGone(one) && numberOf(one) !== undefined);

export interface Example { now: number; target: number; act?: Warm["act"]; mode?: Heat["mode"] }

export function warmOf(t: LiveDraw, example: Example): Warm {
  if (t.sample) return worded({ gone: false, sensor: false, celsius: false, off: false, now: example.now, target: example.target, range: undefined, low: 50, high: 90, step: 1, act: example.act ?? (example.target > example.now ? 1 : 0), mode: example.mode ?? "Heat", slides: true });
  const e = t.entity;
  if (tileKind(e?.entity_id ?? "") !== "climate") {
    const now = isGone(e) ? undefined : numberOf(e);
    return worded({ gone: now === undefined, sensor: true, celsius: e?.attributes?.unit_of_measurement === "°C", off: false, now, target: undefined, range: undefined, low: 45, high: 95, step: 1, act: 0, mode: "Off", slides: false });
  }
  const picks = t.face.with.some((one) => one.role === "temperature") && t.picked("temperature");
  const s = heatOf(e, picks ? heard(t.role("temperature")) : undefined);
  const [from, to] = [numberOf(e, "target_temp_low"), numberOf(e, "target_temp_high")];
  const features = numberOf(e, "supported_features");
  return worded({
    gone: s.gone, sensor: false, celsius: inCelsius(e), off: s.mode === "Off", now: s.gone ? undefined : s.now, target: s.target,
    range: s.target !== undefined && numberOf(e, "temperature") === undefined && from !== undefined && to !== undefined ? [from, to] : undefined,
    low: s.low, high: s.high, step: s.step, act: s.act, mode: s.mode,
    slides: !s.gone && (features === undefined ? s.target !== undefined : (features & 3) !== 0) && (s.mode === "Off" || s.target !== undefined),
  }, textOf(e, "hvac_action"));
}

function worded(s: Omit<Warm, "line" | "short">, action?: string): Warm {
  const say = (short: boolean): string => {
    if (s.gone) return short ? "Offline" : "No answer";
    if (s.sensor) return "";
    if (s.off) return "Off";
    if (action === "drying" || (s.mode === "Dry" && s.act === 0)) return "Drying";
    if (action === "fan" || (s.mode === "Fan" && s.act === 0)) return "Fan on";
    if (s.target === undefined) return s.act > 0 ? "Heating" : s.act < 0 ? "Cooling" : s.mode;
    const to = targetWords(s, s.target);
    if (s.act !== 0) return `${short ? "To" : s.act > 0 ? "Heating to" : "Cooling to"} ${to}`;
    if (s.range !== undefined) return `${targetWords(s, s.range[0])} to ${targetWords(s, s.range[1])}`;
    return `${short ? "At" : "Set to"} ${to}`;
  };
  return { ...s, line: say(false), short: say(true) };
}

/** "Living Room" of "Living Room Thermostat" and of "Living Room Temperature". */
export function roomName(t: LiveDraw): string {
  if (t.own !== undefined) return t.name;
  const bare = t.name.replace(/\s+(thermostat|climate|temperature|humidity)$/i, "").trim();
  return bare === "" ? t.name : bare;
}

/** A number of the table's `set`; undefined for one nobody set. */
export function setNumber(t: LiveDraw, key: string): number | undefined {
  const value = t.option(key);
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : NaN;
  return Number.isFinite(n) ? n : undefined;
}

// ── words ────────────────────────────────────────────────────────────────

export const nameSize = (b: LiveBox): number => (b.watch ? 13 : 14.5);
export const subSize = (b: LiveBox): number => (b.watch ? 11.5 : 12.5);
export const signWidth = (b: LiveBox): number => (b.watch ? 11 : 13);
/** Two small arrows after the words: hold and slide. */
export const sign = art('<svg class="clud" viewBox="0 0 8 12" aria-hidden="true"><path d="M1.5 4.3L4 1.8L6.5 4.3M1.5 7.7L4 10.2L6.5 7.7"/></svg>');

/** The browser's font may be a little wider than Inter, which is measured. */
const SPARE = 0.96;
/** A name on one line: whole, a little smaller, then without its last words. One
 * long word goes smaller still and is not cut. */
export const nm = (b: LiveBox, words: string, px: number, style = "", cls = "nm"): TemplateResult => line(words, px * SPARE, { size: /\bsub\b/.test(cls) ? subSize(b) : nameSize(b), cls, style, least: 6 });
/** The first of these that fits; the last of them a little smaller where it must
 * be. None is ever cut. */
export function sub(b: LiveBox, px: number, words: readonly string[], o: { slides?: boolean; style?: string; cls?: string } = {}): TemplateResult {
  const some = words.filter((one, i) => one !== "" || i === words.length - 1);
  const size = subSize(b);
  const room = (px - (o.slides === true ? signWidth(b) : 0)) * SPARE;
  const said = some.find((one) => widthOf(one, size) <= room) ?? some.at(-1) ?? "";
  const small = Math.min(size, room / Math.max(0.1, widthOf(said, 1)));
  return html`<div class=${o.cls ?? "sub"} style=${`${small < size ? `font-size:${small.toFixed(1)}px;` : ""}${o.style ?? ""}`}>${said}${o.slides === true ? sign : nothing}</div>`;
}
/** A big number, smaller where there is no room for it. */
export function val(words: string, px: number, most: number, style = "", cls = "val"): TemplateResult {
  const size = Math.min(most, px / Math.max(0.1, widthOf(words, 1)));
  return html`<div class=${cls} style=${`font-size:${size.toFixed(1)}px;${style}`}>${words}</div>`;
}
export const valSize = (b: LiveBox): number => (b.watch ? 20 : 25);
export const INK = "color:#ffffffd4";

/** The name and a line at the left, the big number at the right. */
export function row(t: LiveDraw, name: string, words: readonly string[], value: TemplateResult | typeof nothing, wide: number, o: { slides?: boolean; end?: boolean } = {}): TemplateResult {
  const b = t.box;
  const px = b.w - (b.watch ? 20 : 28) - (wide > 0 ? wide + (b.watch ? 7 : 10) : 0);
  return html`<div class=${`row${o.end === true ? " end" : ""}`} style=${`align-items:flex-${o.end === true ? "end" : "start"}`}><div class="col sp">${nm(b, name, px, "", "nm ink")}${words.every((one) => one === "") ? nothing : sub(b, px, words, { cls: "sub ink", style: INK, slides: o.slides === true })}</div>${value}</div>`;
}
export const valueWidth = (words: string, size: number): number => (words === "" ? 0 : Math.ceil(widthOf(words, size)));

/** The classes of a tile nobody answers for: gray and still. */
export const NA = "clna";

export const partStyles = (k: string): string => `
${k} .art{position:absolute;left:0;top:0;width:100%;height:100%;display:block}${k}.${NA} .art{filter:grayscale(1) brightness(.72)}
.clud{display:inline-block;width:8px;height:12px;margin-left:5px;vertical-align:-1.5px;fill:none;stroke:currentColor;stroke-opacity:.85;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}.wx .clud{width:7px;height:10px;margin-left:4px}
`;
