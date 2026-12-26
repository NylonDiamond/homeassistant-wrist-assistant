// What the stills of the new looks of the sky share: small sums, colors and
// gradients written as the mock writes them, the weather as these looks read it,
// and the words at a tile's foot. The mock's drawings are in tiles/sky.js of
// docs/more-looks-mocks-2026-12 in the app repo.
//
// A weather in Home Assistant says how it is now. Its hours and days are an
// answer of `weather.get_forecasts` (`aheadOf`): until it came, and for a weather
// that has none, a look stands as the table says it does with no hours.

import { type TemplateResult, html, nothing } from "lit";
import type { LiveAhead } from "../../live-answers.js";
import type { LiveEntity } from "../../live-tiles.js";
import { sunOf } from "../days-dates.js";
import { sizeFor, wholeWords } from "../fit.js";
import { type LiveBox, type LiveDraw, type LivePicture, clamp, isGone, numberOf } from "../kit.js";
import { nameLine } from "../shades.js";
import { art, hourNow, hourWords, textOf } from "../words.js";

// ── sums and colors ──────────────────────────────────────────────────────

export const N = (n: number): number => +n.toFixed(2);
export const lerp = (a: number, b: number, f: number): number => a + (b - a) * f;
/** From 0 at `a` to 1 at `b`, slow at both ends. */
export const smooth = (a: number, b: number, x: number): number => {
  const f = clamp((x - a) / (b - a), 0, 1);
  return f * f * (3 - 2 * f);
};
export const random = (seed: number): (() => number) => {
  let x = seed;
  return () => (x = (x * 16807) % 2147483647) / 2147483647;
};
export const count = <T>(n: number, make: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => make(i));

const parts = (color: string): number[] => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
export function mix(from: string, to: string, f: number): string {
  const [a, b] = [parts(from), parts(to)];
  return `#${a.map((v, i) => Math.round(lerp(v, b[i]!, clamp(f, 0, 1))).toString(16).padStart(2, "0")).join("")}`;
}
export type Ramp = readonly (readonly [at: number, color: string])[];
const place = (steps: readonly (readonly [number, unknown])[], x: number): number => {
  let i = 0;
  while (i < steps.length - 2 && x > steps[i + 1]![0]) i++;
  return i;
};
/** The color at a place of a row of colors. */
export function ramp(steps: Ramp, x: number): string {
  const i = place(steps, x);
  const [a, b] = [steps[i]!, steps[i + 1]!];
  return mix(a[1], b[1], (x - a[0]) / (b[0] - a[0]));
}
/** The same for numbers. */
export function slope(steps: readonly (readonly [number, number])[], x: number): number {
  const i = place(steps, x);
  const [a, b] = [steps[i]!, steps[i + 1]!];
  return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]), 0, 1));
}

type Stop = readonly [at: number, color: string, opacity?: number];
const stopsOf = (stops: readonly Stop[]) => stops.map(([at, color, opacity]) => `<stop offset="${at}" stop-color="${color}"${opacity === undefined ? "" : ` stop-opacity="${opacity}"`}/>`).join("");
export const lin = (id: string, stops: readonly Stop[], x2 = 0, y2 = 1): string => `<linearGradient id="${id}" x2="${x2}" y2="${y2}">${stopsOf(stops)}</linearGradient>`;
export const rad = (id: string, stops: readonly Stop[], at = 'r=".5"'): string => `<radialGradient id="${id}" ${at}>${stopsOf(stops)}</radialGradient>`;

// ── drawings ─────────────────────────────────────────────────────────────

/** A drawing over the whole tile. No number needs more than three digits after
 * its point. */
export const picture = (b: LiveBox, markup: string): TemplateResult => art(`<svg class="art" viewBox="0 0 ${N(b.w)} ${N(b.h)}" preserveAspectRatio="xMinYMin slice">${markup.replace(/(\.\d{3})\d+/g, "$1")}</svg>`);
/** The color behind a drawing. */
export const behind = (background: string): TemplateResult => html`<div class="bk" style=${`background:${background}`}></div>`;
export const down = (...colors: string[]): TemplateResult => behind(`linear-gradient(${colors.join(",")})`);
export const dark = html`<div class="foot"></div>`;

export function starry(n: number, w: number, h: number, seed: number, not?: (x: number, y: number) => boolean): string {
  const r = random(seed);
  const all = count(n, () => {
    const k = r() ** 3;
    const [x, y] = [r() * w, r() * h];
    return not?.(x, y) === true ? "" : `<circle cx="${N(x)}" cy="${N(y)}" r="${N(0.35 + k * 0.9)}" opacity="${N(0.25 + k * 0.75)}"/>`;
  });
  return `<g fill="#fff">${all.join("")}</g>`;
}

// ── words ────────────────────────────────────────────────────────────────

/** The words of a tile have this much room. */
export const room = (b: LiveBox): number => b.w - (b.watch ? 20 : 28);
/** A line of the drawing's own words in `px`: whole, smaller where it must be. */
export function said(cls: string, words: string, px: number, most: number, style = ""): TemplateResult {
  const whole = wholeWords(words, px, 9);
  const size = sizeFor(whole, px, most);
  return html`<div class=${cls} style=${`${size < most ? `font-size:${size}px;` : ""}${style}`}>${whole}</div>`;
}
/** Four columns of a watch give the words the room of their edges. */
const inside = (b: LiveBox) => (b.w < 80 ? { style: "padding-left:6px;padding-right:6px", px: b.w - 12 } : { style: "", px: room(b) });
/** One or two lines at the foot, clear of the line a finger slides along. */
export function foot(b: LiveBox, first: string, second = "", rail: TemplateResult | typeof nothing = nothing): TemplateResult {
  const { style, px } = inside(b);
  return html`<div class="pad" style=${style}><div class="end" style=${rail === nothing ? "" : `padding-bottom:${b.watch ? 5 : 9}px`}>${said("nm ink", first, px, b.watch ? 13 : 14.5)}${second === "" ? nothing : said("sub ink", second, px, b.watch ? 11.5 : 12.5)}</div></div>${rail}`;
}
/** The parts of a look: the drawing goes gray and quiet when nothing is known,
 * and No data stands in the place of the words. */
export function tile(t: LiveDraw, gone: boolean, drawn: unknown, words: unknown, more: Omit<LivePicture, "body"> = {}): LivePicture {
  if (!gone) return { ...more, body: html`${drawn}${words}` };
  const b = t.box;
  return { ...more, cls: `${more.cls ?? ""} gone`.trim(), body: html`${drawn}<div class="pad" style=${inside(b).style}><div class="end">${b.w < 100 ? nothing : nameLine(t.name, room(b), b.watch, "", "nm ink")}${said("sub ink", "No data", inside(b).px, b.watch ? 12 : 12.5)}</div></div>` };
}

// ── the weather ──────────────────────────────────────────────────────────

/** What is in the sky. `falls` is how a sentence names what comes down. */
export interface Kind { word: string; falls: string; wet: boolean; snowy: boolean; clear: boolean; is: "sun" | "part" | "cloud" | "wind" | "rain" | "snow" | "storm" }
const kind = (is: Kind["is"], word: string, falls = word): Kind => ({ word, falls, is, wet: ["rain", "snow", "storm"].includes(is), snowy: is === "snow", clear: is === "sun" });
const UNKNOWN: Kind = kind("cloud", "");
const KINDS: Readonly<Record<string, Kind>> = {
  sunny: kind("sun", "Sunny"), "clear-night": kind("sun", "Clear"), partlycloudy: kind("part", "Few clouds"), "windy-variant": kind("part", "Few clouds"), cloudy: kind("cloud", "Cloudy"),
  fog: kind("wind", "Fog"), windy: kind("wind", "Windy"), rainy: kind("rain", "Rain"), pouring: kind("rain", "Heavy rain", "Rain"), hail: kind("rain", "Hail"),
  snowy: kind("snow", "Snow"), "snowy-rainy": kind("snow", "Sleet"), lightning: kind("storm", "Thunderstorm", "Storms"), "lightning-rainy": kind("storm", "Thunderstorm", "Storms"),
};
export const kindOf = (state: string | undefined): Kind => KINDS[state ?? ""] ?? UNKNOWN;

/** The hour of the day, and whether the sun is up. */
export function dayTime(t: LiveDraw, now = new Date()): { hour: number; up: boolean } {
  const hour = hourNow(now);
  return { hour, up: sunOf(t.state("sun.sun"), now)?.up ?? (hour > 6.75 && hour < 18.5) };
}

export interface Air {
  gone: boolean;
  kind: Kind;
  /** Its word: a clear night is not sunny. */
  word: string;
  /** Degrees as the home has them, and in °F for what they mean. */
  deg: number | undefined;
  warm: number | undefined;
  celsius: boolean;
  hour: number;
  up: boolean;
  /** Miles an hour. */
  wind: number;
}

/** A weather that says nothing at all. A word nobody knows beside its degrees is
 * still an answer. */
const isSilent = (weather: LiveEntity | undefined): boolean => isGone(weather) && (weather?.state !== "unknown" || numberOf(weather, "temperature") === undefined);

export function airOf(t: LiveDraw, now = new Date()): Air {
  const own = t.role("temperature").find((one) => !isGone(one) && numberOf(one) !== undefined);
  const gone = isSilent(t.entity);
  const deg = numberOf(own) ?? (gone ? undefined : numberOf(t.entity, "temperature"));
  const celsius = (own === undefined ? textOf(t.entity, "temperature_unit") : textOf(own, "unit_of_measurement")) === "°C";
  const is = kindOf(t.entity?.state);
  const { hour, up } = dayTime(t, now);
  const wind = knots(numberOf(t.entity, "wind_speed") ?? 0, textOf(t.entity, "wind_speed_unit")) * 1.151;
  return { gone, kind: is, word: wordOf(is, up), deg, warm: deg === undefined ? undefined : celsius ? deg * 1.8 + 32 : deg, celsius, hour, up, wind };
}
const wordOf = (kind: Kind, up: boolean): string => (kind.clear ? (up ? "Sunny" : "Clear") : kind.word);

/** The same with a word for it where one is known: the word of now, else that of
 * today's forecast. */
export function toldAir(t: LiveDraw, now = new Date()): Air {
  const a = airOf(t, now);
  return a.kind.word === "" ? ofToday(t, a, now) : a;
}
function ofToday(t: LiveDraw, a: Air, now: Date): Air {
  const today = kindOf(aheadOf(t, "daily", now)?.find((one) => one.at.toDateString() === now.toDateString())?.condition);
  return today.word === "" ? a : { ...a, kind: today, word: wordOf(today, a.up) };
}
/** The one word for the rest of today: with no hours to come, today's forecast
 * knows it better than the sky of now. */
export function dayAir(t: LiveDraw, now = new Date()): Air {
  const a = toldAir(t, now);
  return a.gone || aheadOf(t, "hourly", now) !== undefined ? a : ofToday(t, a, now);
}
/** Whether something says how it is, now or in the hours to come. Without it
 * nothing may be called dry. */
export const isTold = (t: LiveDraw, a: Air, now = new Date()): boolean => a.kind.word !== "" || aheadOf(t, "hourly", now)?.some((one) => kindOf(one.condition).word !== "") === true;

/** The hours or days to come, from the one that runs now; undefined where the
 * weather has none, or not yet. */
export function aheadOf(t: LiveDraw, kind: "daily" | "hourly", now = new Date()): readonly LiveAhead[] | undefined {
  if (t.sample || isSilent(t.entity) || !t.entity!.entity_id.startsWith("weather.")) return undefined;
  const long = kind === "hourly" ? 3_600_000 : 86_400_000;
  // Some say a day twice, with its night.
  const all = t.answers.forecast(t.entity!.entity_id, kind)?.filter((one) => !(kind === "daily" && one.night) && one.at.getTime() + long > now.getTime());
  return all === undefined || all.length < 2 ? undefined : all;
}

/** When something falls: `from` hours from now, 0 where it does already. No
 * `until`: as far as the hours go, or for a day and more. */
export interface Spell { from: number; start: Date; until: Date | undefined; kind: Kind }
/** The next spell of 24 hours; null when it stays dry, undefined when nobody
 * says. A dry hour in between does not end it. */
export function spellOf(t: LiveDraw, now = new Date()): Spell | null | undefined {
  const all = aheadOf(t, "hourly", now);
  if (all === undefined) return undefined;
  const wet = all.map((one) => kindOf(one.condition).wet);
  // Now the sky itself knows better than the forecast.
  wet[0] = kindOf(t.entity?.state).wet;
  const from = wet.indexOf(true);
  const hours = (i: number) => (all[i]!.at.getTime() - now.getTime()) / 3_600_000;
  if (from < 0 || hours(from) > 24) return null;
  let end = from + 1;
  while (end < all.length && (wet[end] || (wet[end + 1] && end + 1 < all.length))) end++;
  const kind = from === 0 ? kindOf(t.entity?.state) : kindOf(all[from]!.condition);
  return { from: Math.max(0, from === 0 ? 0 : hours(from)), start: all[from]!.at, until: end < all.length && hours(end) <= 24 ? all[end]!.at : undefined, kind };
}
/** "6 PM". */
export const hourAt = (at: Date): string => hourWords(at.getHours() + at.getMinutes() / 60);

/** "today" until five, then "tonight". */
export const todayWord = (hour: number): string => (hour < 17 ? "today" : "tonight");

/** The middle of each step of Beaufort. */
const BEAUFORT = [0, 2, 5, 8.5, 13.5, 19, 24.5, 30.5, 37, 44, 51.5, 59.5, 66];
/** A wind in knots, from the units Home Assistant has. */
export function knots(speed: number, unit = "mph"): number {
  switch (unit.trim().toLowerCase()) {
    case "kn": case "kt": case "kts": return speed;
    case "km/h": case "kph": return speed / 1.852;
    case "m/s": return speed * 1.944;
    case "ft/s": return speed / 1.688;
    case "beaufort": case "bft": return BEAUFORT[clamp(Math.round(speed), 0, 12)]!;
    default: return speed / 1.151;
  }
}

/** Whether the home is south of the equator. */
export const isSouth = (t: LiveDraw): boolean => (numberOf(t.state("zone.home"), "latitude") ?? 1) < 0;
/** "Dec 16". */
export const dayWords = (at: Date): string => at.toLocaleDateString(undefined, { month: "short", day: "numeric" });

/** What the faces of this board share in CSS, for these faces only. */
export function sharedStyles(faces: readonly string[]): string {
  const k = `:is(${faces.map((face) => `.k-${face}`).join(",")})`;
  return `
${k} .art{position:absolute;left:0;top:0;width:calc(100% + 1px);height:calc(100% + 1px);display:block}${k} .bk{position:absolute;inset:0}
${k} .foot{position:absolute;left:0;right:0;bottom:0;height:64px;background:linear-gradient(transparent,#000000a8)}.wx ${k} .foot{height:44px}
${k} .sub.ink{color:#ffffffcc}
${k}.gone{opacity:1}${k}.gone .art,${k}.gone .bk,${k}.gone .rg{filter:grayscale(1);opacity:.3}${k}.gone .foot{display:none}`;
}
