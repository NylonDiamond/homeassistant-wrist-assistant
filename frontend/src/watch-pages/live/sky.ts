// The still of the weather: the tile is the sky at this hour. The mock's
// drawing is in 40-weather-sensor-calendar.js.
//
// Home Assistant's weather entity says how it is now. The hours and days to
// come are an answer of `weather.get_forecasts`, which a still does not ask
// for: its line and its days are a plain day around the temperature of now.

import { type TemplateResult, html, nothing } from "lit";
import { type LiveEntity, liveHasWord } from "../live-tiles.js";
import { type LiveBox, type LiveDraw, type LiveStill, clamp, isGone, numberOf, rail } from "./kit.js";
import { svgAddress } from "./pictures.js";
import { tallOf } from "./tall-grounds.js";
import { art, digits, hourNow, hourWords } from "./words.js";

const lerp = (a: number, b: number, f: number) => a + (b - a) * f;
type Rgb3 = readonly number[];
const hx = (c: string): Rgb3 => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a: Rgb3, b: Rgb3, f: number): Rgb3 => a.map((v, i) => lerp(v, b[i]!, f));
const rgb = (a: Rgb3) => `rgb(${a.map(Math.round).join(",")})`;
/** A smooth line through points at equal distances. */
export const ease = (P: readonly number[], at: number): number => {
  const x = clamp(at, 0, P.length - 1);
  const i = Math.min(P.length - 2, Math.floor(x));
  const f = x - i;
  const p = (j: number) => P[clamp(j, 0, P.length - 1)]!;
  const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
  return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
};
export const linePath = (points: readonly (readonly [number, number])[]): string => points.map((q, i) => `${i > 0 ? "L" : "M"}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("");

// The color of the sky, from the hour, the sunrise and sunset, and how much
// cloud there is.
const NIGHT = ["#060a1c", "#0e1738", "#1d2a56"].map(hx);
const DAY = ["#1a55a8", "#2f76c4", "#5497d6"].map(hx);
const STEPS: readonly (readonly [number, readonly Rgb3[]])[] = [[-2, NIGHT], [-0.7, ["#141d47", "#3c3a6b", "#8b5a78"].map(hx)], [0, ["#2c437f", "#8a6c94", "#e79a78"].map(hx)], [0.7, ["#2f5fa8", "#7f93bb", "#eab88c"].map(hx)], [1.8, DAY]];
const GRAY_NIGHT = ["#0f131d", "#19202e", "#28324a"].map(hx);
const GRAY_DAY = ["#465567", "#5d6e82", "#7b8b9c"].map(hx);
const GRAY_SNOW = ["#1b2136", "#2b3450", "#454e6e"].map(hx);

/** One hour: how much cloud, rain and snow from 0 to 1, and the temperature. */
interface Hour { deg: number; c: number; r: number; s: number }
export interface Sky {
  /** The hour it is, sunrise, sunset. */
  t0: number;
  sr: number;
  ss: number;
  /** `h` hours from now. */
  at: (h: number) => Hour;
}
interface Moment extends Hour { t: number; cols: Rgb3[]; day: number; d: number }

function moment(s: Sky, h: number, k = 1): Moment {
  const now = s.at(h);
  const t = (((s.t0 + h) % 24) + 24) % 24;
  const d = k * (t < (s.sr + s.ss) / 2 ? t - s.sr : s.ss - t);
  let i = 0;
  while (i < STEPS.length - 2 && d > STEPS[i + 1]![0]) i++;
  const f = clamp((d - STEPS[i]![0]) / (STEPS[i + 1]![0] - STEPS[i]![0]), 0, 1);
  const day = clamp((d + 0.8) / 2, 0, 1);
  const cols = [0, 1, 2].map((j) => mix(mix(STEPS[i]![1][j]!, STEPS[i + 1]![1][j]!, f), mix(mix(GRAY_NIGHT[j]!, GRAY_SNOW[j]!, now.s), GRAY_DAY[j]!, day), clamp(now.c * 1.15 - 0.12, 0, 0.96)));
  return { ...now, t, cols, day, d };
}

/** The mock's own two skies, every third hour from now. */
const hours = (d: { t: number[]; c: number[]; s: number[] }) => (h: number): Hour => ({ deg: ease(d.t, h / 3), c: clamp(ease(d.c, h / 3), 0, 1), r: 0, s: clamp(ease(d.s, h / 3), 0, 1) });
const SAMPLE_NOW: Sky = { t0: 21.683, sr: 7.25, ss: 16.63, at: hours({ t: [28, 26, 24, 22, 27, 34, 36, 32, 27], c: [0, 0, 0.12, 0.25, 0.1, 0, 0.18, 0.9, 1], s: [0, 0, 0, 0, 0, 0, 0, 0.9, 1] }) };
const SAMPLE_DAY: Sky = { t0: 0, sr: 7.25, ss: 16.63, at: hours({ t: [25, 23, 22, 28, 35, 36, 31, 27, 25], c: [0, 0.1, 0.25, 0.1, 0, 0.15, 0.85, 1, 1], s: [0, 0, 0, 0, 0, 0, 0.75, 1, 0.8] }) };

/** What Home Assistant calls a condition: words by day, and what is in the sky. */
const CONDITIONS: Readonly<Record<string, readonly [words: string, c: number, r: number, s: number]>> = {
  "clear-night": ["Clear", 0, 0, 0], sunny: ["Sunny", 0, 0, 0], partlycloudy: ["Few clouds", 0.36, 0, 0], cloudy: ["Cloudy", 0.9, 0, 0], fog: ["Fog", 1, 0, 0],
  rainy: ["Rain", 1, 0.65, 0], pouring: ["Heavy rain", 1, 1, 0], snowy: ["Snow", 1, 0, 0.95], "snowy-rainy": ["Sleet", 1, 0.5, 0.5], hail: ["Hail", 1, 0.7, 0.2],
  lightning: ["Thunder", 1, 0.1, 0], "lightning-rainy": ["Thunderstorm", 1, 1, 0], windy: ["Windy", 0.15, 0, 0], "windy-variant": ["Windy", 0.6, 0, 0], exceptional: ["Unusual weather", 0.3, 0, 0],
};

/** Sunrise and sunset as hours of the day. */
export function sunHours(sun: LiveEntity | undefined): { sr: number; ss: number } {
  const at = (key: string, other: number) => {
    const raw = sun?.attributes?.[key];
    const when = new Date(typeof raw === "string" ? raw : NaN);
    return Number.isFinite(when.getTime()) ? hourNow(when) : other;
  };
  const sr = at("next_rising", 6.75);
  const ss = at("next_setting", 18.5);
  return ss - sr > 1 ? { sr, ss } : { sr: 6.75, ss: 18.5 };
}

export interface Weather {
  gone: boolean;
  words: string;
  deg: number | undefined;
  celsius: boolean;
  /** One more true thing: "Feels like 23°". */
  fact: string;
  sky: Sky;
}

export function weatherOf(entity: LiveEntity | undefined, own: LiveEntity | undefined, sun: LiveEntity | undefined, now = new Date()): Weather {
  const gone = isGone(entity);
  const { sr, ss } = sunHours(sun);
  const t0 = hourNow(now);
  const night = t0 < sr || t0 > ss;
  const [name, c, r, s] = CONDITIONS[entity?.state ?? ""] ?? ["", 0.2, 0, 0];
  const deg = numberOf(own) ?? numberOf(entity, "temperature");
  const celsius = (numberOf(own) === undefined ? entity?.attributes?.temperature_unit : own?.attributes?.unit_of_measurement) === "°C";
  const feels = numberOf(entity, "apparent_temperature");
  const wind = numberOf(entity, "wind_speed");
  const damp = numberOf(entity, "humidity");
  const unit = entity?.attributes?.wind_speed_unit;
  const fact = gone ? "" : feels !== undefined && deg !== undefined && Math.round(feels) !== Math.round(deg) ? `Feels like ${Math.round(feels)}°` : wind !== undefined ? `Wind ${digits(wind, 0)}${typeof unit === "string" ? ` ${unit}` : ""}` : damp !== undefined ? `Humidity ${Math.round(damp)}%` : "";
  // A day that is warmest at three, around the temperature of now.
  const swing = (h: number) => (celsius ? 4 : 7) * Math.cos(((((t0 + h) % 24) - 15) / 12) * Math.PI);
  const at = (h: number): Hour => {
    const left = clamp(1 - h / 7, 0, 1);
    return { deg: (deg ?? (celsius ? 12 : 54)) + swing(h) - swing(0), c: lerp(0.15, c, clamp(1.4 - h / 8, 0, 1)), r: r * left, s: s * left };
  };
  return { gone, words: gone ? "Offline" : name === "Sunny" && night ? "Clear" : name === "" ? "No forecast" : name, deg: gone ? undefined : deg, celsius, fact, sky: { t0, sr, ss, at } };
}

const word = (n: Moment) => (n.s > 0.6 ? "Light snow" : n.s > 0.15 ? "Flurries" : n.c > 0.7 ? "Cloudy" : n.c > 0.35 ? "Few clouds" : n.d > 0 ? "Sunny" : "Clear");
const ribbon = (s: Sky, n = 16) => `linear-gradient(90deg,${Array.from({ length: n + 1 }, (_, i) => {
  const q = moment(s, (i * 24) / n);
  return rgb(mix(q.cols[1]!, [255, 255, 255], q.s * 0.5 + 0.1));
}).join(",")})`;

// Stars, clouds, rain and snow, each drawn once.
const random = (seed: number) => {
  let x = seed;
  return () => (x = (x * 16807) % 2147483647) / 2147483647;
};
const address = (markup: string) => `url("${svgAddress(markup.replace(/"/g, "'"))}")`;
const specks = (n: number, seed: number, w: number, h: number, r0: number, r1: number, o0: number, o1: number, q = 1) => {
  const r = random(seed);
  let o = "";
  for (let i = 0; i < n; i++) {
    const k = r() ** q;
    o += `<circle cx="${(4 + r() * (w - 8)).toFixed(1)}" cy="${(4 + r() * (h - 8)).toFixed(1)}" r="${lerp(r0, r1, k).toFixed(2)}" opacity="${lerp(o0, o1, k).toFixed(2)}"/>`;
  }
  return address(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" fill="#fff">${o}</svg>`);
};
const cloud = (seed: number, fx: number, fy: number, k: number, c: number) => address(`<svg xmlns="http://www.w3.org/2000/svg" width="720" height="260"><filter id="f" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${fx} ${fy}" numOctaves="5" seed="${seed}" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 ${k} 0 0 0 ${c}"/></filter><rect width="720" height="260" filter="url(#f)"/></svg>`);
const streaks = (n: number, seed: number, w: number, h: number, l: number, o: number) => {
  const r = random(seed);
  let p = "";
  for (let i = 0; i < n; i++) {
    const x = r() * w;
    const y = r() * h;
    const L = l * (0.6 + r() * 0.6);
    const a = (o * (0.4 + r() * 0.6)).toFixed(2);
    for (const dy of [0, -h]) p += `<path d="M${x.toFixed(1)} ${(y + dy).toFixed(1)}l${(-L * 0.14).toFixed(1)} ${L.toFixed(1)}" opacity="${a}"/>`;
  }
  return address(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" stroke="#dcebff" stroke-width="1.1" stroke-linecap="round">${p}</svg>`);
};
const MOON = `<svg viewBox="0 0 40 40"><defs><radialGradient id="wmoon" cx=".42" cy=".36" r=".7"><stop stop-color="#fffdf6"/><stop offset=".6" stop-color="#efeef0"/><stop offset="1" stop-color="#b9c0d6"/></radialGradient></defs><circle cx="20" cy="20" r="20" fill="url(#wmoon)"/><g fill="#8d97b4" style="filter:blur(.8px)"><ellipse opacity=".3" cx="13" cy="13" rx="6.500" ry="5"/><ellipse opacity=".24" cx="21.500" cy="10.500" rx="4.500" ry="3"/><ellipse opacity=".26" cx="24" cy="17" rx="5" ry="4"/><ellipse opacity=".2" cx="10" cy="22" rx="4" ry="5.500"/><ellipse opacity=".16" cx="17" cy="28" rx="3.500" ry="2.500"/><ellipse opacity=".22" cx="31" cy="15" rx="2.200" ry="3"/></g></svg>`;

/** The whole sky at one moment. The sun and moon keep to a safe place: the right
 * third, near the top, whole, above the line and the rail. Low sun is a warm
 * glow at the bottom of the sky, never a disc behind words. A tile with no room
 * for a disc gets only its light, from the top right corner. */
function skyPicture(s: Sky, b: LiveBox, n: Moment, o: { line: number; txt: number }): string {
  const w = b.watch;
  const lo = b.low;
  const C = clamp;
  const nr = C(-n.d / 1.1, 0, 1);
  const fS = ((((n.t - s.sr) % 24) + 24) % 24) / (s.ss - s.sr);
  const fM = ((((n.t - 16.6) % 24) + 24) % 24) / 14.8;
  const isS = n.d > -0.7 && n.d < 20;
  const f = C(isS ? (fS > 1.5 ? 0 : fS) : fM, 0, 1);
  const only = b.w < (w ? 120 : lo ? 230 : 150);
  const r = w ? (lo ? 8 : 11) : lo ? 10 : b.w < 230 ? 13 : 16;
  const m = lo ? 8 : 12;
  const wide = b.w > (w ? 150 : 260);
  const y0 = Math.max(o.line > 0 ? Math.min(b.h * 0.18, o.line - r - (w ? 12 : 24)) : b.h * 0.18, m + r);
  const y1 = Math.max(y0, Math.min(b.h * 0.45, (o.line || b.h - (w ? 14 : 22)) - r - (w ? 3 : o.line > 0 ? 18 : 6)));
  const x0 = Math.max(b.w * (2 / 3), o.txt) + r;
  const x1 = b.w - r - (w ? 14 : 16);
  const ox = only ? b.w - (w ? 4 : 6) : lerp(Math.min(x0, x1), x1, f);
  const oy = only ? (w ? 4 : 6) : lerp(y1, Math.min(y0, y1), Math.sin(Math.PI * f));
  const wa = C(1 - n.d / 2.2, 0, 1);
  const up = C((n.d - 0.25) / 0.9, 0, 1);
  const sun = isS ? up * C(1.04 - n.c * 1.1, 0, 1) : 0;
  const moon = fM < 1 ? C((-n.d - 0.25) / 0.9, 0, 1) * C((0.6 - n.c) * 3, 0, 1) : 0;
  const dawn = n.d > -6 && n.d < 8 ? C(1 - Math.abs(n.d - 0.1) / 1.5, 0, 1) * (1 - n.c * 0.7) : 0;
  const L = lerp(lerp(84, 124, n.s), 246, n.day);
  const pk = isS || n.d > -0.9 ? wa * (1 - n.c * 0.6) * C(n.d + 1, 0, 1) : 0;
  const sx = wide ? o.txt || (w ? 158 : 240) : b.w < 150 ? b.w : b.w * 0.6;
  const sy = wide && !lo ? (w ? 48 : 72) : b.h;
  return `<div class="sky${only ? " only" : ""}" style="--k1:${rgb(n.cols[0]!)};--k2:${rgb(n.cols[1]!)};--k3:${rgb(n.cols[2]!)};--sx:${sx.toFixed(0)}px;--sy:${sy.toFixed(0)}px;--st:${(nr * (1 - n.c * 0.97)).toFixed(2)};--ox:${ox.toFixed(1)}px;--oy:${oy.toFixed(1)}px;--or:${r}px;--sc:${rgb(mix([255, 236, 176], [255, 196, 120], wa))};--dn:${dawn.toFixed(2)};--ca:${(C(n.c * 2.2, 0, 1) * (1 - C(n.c * 1.6 - 0.9, 0, 1) * 0.6) * lerp(1, 0.62, n.day)).toFixed(2)};--cb:${C(n.c * 1.7 - 0.6, 0, lerp(0.75, 0.62, n.day)).toFixed(2)};--c1:${rgb(mix([L, L + 6, L + 20], [255, 206, 190], pk))};--c2:${rgb(mix([L * 0.74, L * 0.8, L * 0.9 + 10], [222, 132, 128], pk))};--rn:${n.r.toFixed(2)};--sn:${n.s.toFixed(2)}"><div class="sts"><i class="st1"></i><i class="st2"><i></i></i></div><i class="dn"></i><div class="orb moon" style="opacity:${moon.toFixed(2)}"><b></b>${MOON}</div><div class="orb sun" style="opacity:${sun.toFixed(2)}"><b></b><i></i></div>${n.c > 0.02 ? '<div class="cl a"><i></i></div><div class="cl b"><i></i></div>' : ""}${n.r > 0.02 ? '<div class="rn"><i></i><i></i></div>' : ""}${n.s > 0.02 ? '<div class="sn"><i></i><i></i></div>' : ""}<i class="sh" style="opacity:${(1 - dawn * 0.75).toFixed(2)}"></i></div>`;
}

/** The temperature through the hours: a fine line, a dot at now, marks where it
 * snows or rains. */
function curve(s: Sky, o: { w: number; h: number; side: number; top: number; bot: number; step: number; dot: number; y: number }): string {
  const { w, h, side: l, top, bot, step } = o;
  const r = l;
  const wy = h - bot + (bot < 26 ? 4 : 7);
  const N = 48;
  const P = Array.from({ length: N + 1 }, (_, i) => ({ x: lerp(l, w - r, i / N), n: s.at((i * 24) / N) }));
  const T = P.map((p) => p.n.deg);
  const mn = Math.min(...T);
  const mx = Math.max(...T);
  const Y = (v: number) => lerp(h - bot, top, (v - mn) / (mx - mn || 1));
  const pts = P.map((p) => [p.x, Y(p.n.deg)] as const);
  const [x, y] = pts[0]!;
  let ax = "";
  for (let t = Math.ceil(s.t0 / step) * step; t <= s.t0 + 24; t += step) {
    const X = lerp(l, w - r, (t - s.t0) / 24);
    if (X > l + (w < 250 ? 42 : 50) && X < w - r - 12) ax += `<text class="ax" x="${X.toFixed(1)}" y="${h - 3}" text-anchor="middle">${hourWords(t)}</text>`;
  }
  const wet = P.map((p, i) => (i % 2 !== 0 ? "" : p.n.s > 0.15 ? `<circle cx="${p.x.toFixed(1)}" cy="${wy}" r="1.500"/>` : p.n.r > 0.15 ? `<path d="M${p.x.toFixed(1)} ${wy - 2.5}v5" stroke="#fff" stroke-width="1.500" stroke-linecap="round"/>` : "")).join("");
  const label = (i: number) => (Math.abs(pts[i]![0] - x) < 20 ? "" : `<text x="${clamp(pts[i]![0], l + 12, w - r - 10).toFixed(1)}" y="${(pts[i]![1] - 8).toFixed(1)}" text-anchor="middle">${Math.round(T[i]!)}°</text>`);
  return `<svg class="cur" width="${w.toFixed(1)}" height="${h.toFixed(1)}" viewBox="0 0 ${w.toFixed(1)} ${h.toFixed(1)}" style="top:${o.y.toFixed(1)}px"><defs><linearGradient id="wcv" x1="0" y1="${top}" x2="0" y2="${(h - bot).toFixed(1)}" gradientUnits="userSpaceOnUse"><stop stop-color="#fff" stop-opacity=".26"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><path d="${linePath(pts)}L${w - r} ${h - bot}L${l} ${h - bot}Z" fill="url(#wcv)"/><path d="${linePath(pts)}" fill="none" stroke="#fff" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"/><g fill="#fff" opacity=".9">${wet}</g><g>${label(T.indexOf(mx))}${label(T.indexOf(mn))}</g><g>${ax}<text class="nowt" x="${l}" y="${h - 3}">Now</text></g><path d="M${x.toFixed(1)} ${y.toFixed(1)}V${h - bot}" stroke="#fff" stroke-opacity=".5" stroke-width="1.500"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${o.dot}" fill="#fff" style="filter:drop-shadow(0 1px 3px #0009)"/></svg>`;
}

type DayIcon = "sun" | "part" | "cloud" | "rain" | "snow";
const DAY_ICONS: Readonly<Record<DayIcon, string>> = { sun: "sun.max.fill", part: "cloud.sun.fill", cloud: "cloud.fill", rain: "cloud.rain.fill", snow: "cloud.snow.fill" };
const SAMPLE_DAYS: readonly (readonly [string, DayIcon, number, number])[] = [["Thu", "snow", 36, 22], ["Fri", "snow", 29, 18], ["Sat", "sun", 33, 15], ["Sun", "sun", 38, 21], ["Mon", "part", 41, 26], ["Tue", "rain", 44, 33]];
/** The next days of a plain week: about as warm as today. */
function plainDays(s: Weather, now = new Date()): (readonly [string, DayIcon, number, number])[] {
  const T = Array.from({ length: 25 }, (_, h) => s.sky.at(h).deg);
  const cold = Math.min(...T) < (s.celsius ? 0 : 33);
  const kinds: DayIcon[] = ["part", "sun", "sun", "part", "cloud", cold ? "snow" : "rain"];
  return kinds.map((kind, i) => {
    const off = [0, 2, 3, 1, -2, -3][i]! * (s.celsius ? 0.6 : 1);
    return [new Date(now.getTime() + (i + 1) * 86_400_000).toLocaleDateString(undefined, { weekday: "short" }), kind, Math.round(Math.max(...T) + off), Math.round(Math.min(...T) + off * 0.6)] as const;
  });
}

const SAMPLE: Weather = { gone: false, words: "Clear", deg: 28, celsius: false, fact: "Snow tomorrow, 6 PM", sky: SAMPLE_NOW };
/** Names that say nothing of a place: the weather is that of home. */
const OF_HOME = /\bhome\b|weather|forecast|\bmet\b/i;

/** Whether the tile says its name, for a weather that is not the home's own: a
 * person named it, or the home has a weather of its own beside it. */
export function isElsewhere(t: Pick<LiveDraw, "own" | "entity" | "every">): boolean {
  if (t.own !== undefined) return !OF_HOME.test(t.own);
  const ofHome = (one: LiveEntity) => liveHasWord(`${String(one.attributes?.friendly_name ?? "")} ${one.entity_id}`, ["home"]);
  return t.entity !== undefined && !ofHome(t.entity) && t.every("weather").some(ofHome);
}

export const weather: LiveStill = (t) => {
  const s = t.sample ? SAMPLE : weatherOf(t.entity, t.role("temperature")[0], t.state("sun.sun"));
  const b = t.box;
  const w = b.watch;
  const lo = b.low;
  const tomorrow = t.option("mode") === "day";
  const tall = tomorrow ? undefined : tallOf("weather", t);
  if (tall !== undefined) return tall;
  const deg = (v: number | undefined) => (v === undefined ? nothing : html`${Math.round(v)}<small>°</small>`);
  const vars = "--c:#8fb8ff";
  const cls = `${tomorrow ? "day" : "now"}${s.gone ? " gone" : ""}`;
  if (tomorrow) {
    const sky: Sky = t.sample ? SAMPLE_DAY : { ...s.sky, t0: 0, at: (h) => ({ deg: s.sky.at((h - s.sky.t0 + 48) % 24).deg, c: 0.12, r: 0, s: 0 }) };
    const T = Array.from({ length: 25 }, (_, h) => sky.at(h).deg);
    const bg = [2, 0].map((j) => `linear-gradient(90deg,${Array.from({ length: 25 }, (_, i) => rgb(moment(sky, i, 0.62).cols[j]!)).join(",")})`);
    const veil = (p: number, q: number) => `linear-gradient(90deg,transparent ${p}%,#000 ${q}%)`;
    const st = html`<div class="wst" style=${`background:${bg[0]}`}><div style=${`position:absolute;inset:0;background:${bg[1]};-webkit-mask:linear-gradient(#000,transparent);mask:linear-gradient(#000,transparent)`}></div><div class="sky" style=${`background:none;--ox:${w ? 53 : 52}%;--oy:${lo ? 36 : 46}%;--or:${w ? 8 : 11}px;--sc:#ffe9ae;--sn:.55`}><div class="orb sun" style=${`opacity:${w && !lo && b.h < 90 ? 0 : 1}`}><b style="opacity:.75"></b><i></i></div>${t.sample ? html`<div class="sn" style=${`-webkit-mask:${veil(70, 82)};mask:${veil(70, 82)}`}><i></i><i></i></div>` : nothing}</div></div>`;
    const name = html`<div class="nm ink">${t.sample || OF_HOME.test(t.name) || t.name === "Tomorrow" ? "Tomorrow" : t.name}</div><div class="sub ink">${s.gone ? "Offline" : t.sample ? (b.w < (w ? 210 : 250) ? "Snow at 6 PM" : "Sunny, snow at 6 PM") : OF_HOME.test(t.name) || t.name === "Tomorrow" ? "Hour by hour" : "Tomorrow"}</div>`;
    const v = s.deg === undefined ? nothing : html`${deg(Math.max(...T))}<span style=${`opacity:.72;margin-left:${w ? 5 : 8}px`}>${deg(Math.min(...T))}</span>`;
    const line = s.gone ? nothing : rail(12.5 / 24, ribbon(sky));
    if (lo) return { cls, vars, body: html`${st}<div class="pad r"><div class="col sp">${name}</div><div class="val ink" style=${`font-size:${w ? 16 : 21}px`}>${v}</div></div>${line}` };
    return { cls, vars, body: html`${st}<div class="pad" style=${`padding-bottom:${w ? 15 : 23}px`}><div class="val ink" style=${!w && b.w < 130 ? "font-size:21px" : ""}>${v}</div><div class="end">${name}</div></div>${line}` };
  }
  const n = moment(s.sky, 0);
  const elsewhere = !t.sample && isElsewhere(t);
  const nm = elsewhere ? t.name : s.gone ? t.name : s.words;
  const sub = s.gone ? "Offline" : elsewhere ? s.words : s.fact;
  const big = b.w > (w ? 150 : 260);
  const wide = big && b.h >= (w ? 88 : 112);
  const half = big && !lo && !wide;
  const pictured = art(skyPicture(s.sky, b, n, { txt: big ? (w ? 158 : 240) : 0, line: wide ? (w ? 50 : 80) : 0 }));
  const line = s.gone ? nothing : rail(0, ribbon(s.sky));
  if (b.w < (w ? 62 : 80)) return { cls, vars, body: html`${pictured}<div class="pad" style=${`align-items:center;padding:${w ? 9 : 14}px 0`}><div class="val ink">${deg(s.deg)}</div></div>` };
  const second = w ? sub.replace("tomorrow, ", "at ") : sub;
  if (lo || half) return { cls, vars, body: html`${pictured}<div class="pad r">${s.deg === undefined ? nothing : html`<div class=${`${half ? "big" : "val"} ink`}>${deg(s.deg)}</div>`}<div class="col sp">${b.w < 120 ? nothing : html`<div class="nm ink">${nm}</div>`}${b.w < (w ? 120 : 190) ? nothing : html`<div class="sub ink">${second}</div>`}</div></div>${line}` };
  const one = b.h < (w ? 84 : 100) || b.w < (w ? 90 : 100);
  if (!wide) return { cls, vars, body: html`${pictured}<div class="pad" style=${`padding-bottom:${w ? 15 : 23}px`}><div class=${`${b.w < (w ? 80 : 104) ? "val" : "big"} ink`}>${deg(s.deg)}</div><div class="end nm ink">${one && s.gone ? "Offline" : nm}</div>${one ? nothing : html`<div class="sub ink">${second}</div>`}</div>${line}` };
  const days = b.h >= (w ? 150 : 215) && s.deg !== undefined;
  const dh = days ? (w ? 58 : 78) : 0;
  const top = w ? 50 : 74;
  const ch = b.h - dh - top + (w ? 2 : 6);
  const week: TemplateResult | typeof nothing = !days ? nothing : html`<div class="days" style=${`height:${dh}px`}>${(t.sample ? SAMPLE_DAYS : plainDays(s)).slice(0, w ? 3 : Math.max(3, Math.min(6, Math.floor((b.w - 28) / 56)))).map(([day, kind, hi, low]) => html`<div>${day}<b style=${kind === "sun" ? "color:#ffd666" : ""}>${t.symbol(DAY_ICONS[kind], w ? 16 : 20)}</b><span>${hi}°<u>${low}°</u></span></div>`)}</div>`;
  return { cls, vars, body: html`${pictured}<div class="pad"><div class="row" style=${`gap:${w ? 9 : 13}px`}>${s.deg === undefined ? nothing : html`<div class="big ink">${deg(s.deg)}</div>`}<div class="col"><div class="nm ink">${nm}</div><div class="sub ink">${second}</div></div></div></div>${s.deg === undefined ? nothing : art(curve(s.sky, { w: b.w, h: ch, side: w ? 12 : 16, top: w ? 16 : 20, bot: w ? 22 : 30, step: w ? 6 : 4, dot: w ? 5 : 6.5, y: b.h - dh - ch - (w ? 3 : 6) }))}${week}` };
};

export const SKY_STYLES = `
.k-weather{background:var(--k1)}.k-weather .sky,.k-weather .sky *{position:absolute}.k-weather .sky{inset:0;background:linear-gradient(var(--k1),var(--k2) 52%,var(--k3));overflow:hidden}.k-weather .sky *{inset:0}
.k-weather .st1{background:${specks(74,7,380,250,.35,1.15,.3,1,3)};opacity:var(--st)}.k-weather .st2{opacity:var(--st)}.k-weather .st2 i{background:${specks(16,99,380,250,.7,1.3,.7,1)};animation:wtw 5s ease-in-out infinite alternate}@keyframes wtw{from{opacity:.1}}
.k-weather .st1,.k-weather .st2{-webkit-mask:linear-gradient(#000 36%,transparent 64%);mask:linear-gradient(#000 36%,transparent 64%)}.k-weather .sts{--sm:linear-gradient(90deg,transparent var(--sx),#000 calc(var(--sx) + 8px)),linear-gradient(transparent var(--sy),#000 calc(var(--sy) + 8px));-webkit-mask:var(--sm);mask:var(--sm)}
.k-weather .dn{opacity:var(--dn);background:radial-gradient(74% 74% at 84% 112%,#ffd691,#ffb173d9 30%,#f58d6c80 60%,transparent),linear-gradient(transparent 45%,#f0906a8c)}.k-weather .only .orb.moon svg,.k-weather .only .orb.sun i{display:none}
.k-weather .only .sn{-webkit-mask:linear-gradient(90deg,#0005 58%,#000 82%);mask:linear-gradient(90deg,#0005 58%,#000 82%)}
.k-weather .orb{inset:auto!important;left:var(--ox)!important;top:var(--oy)!important;width:0;height:0}
.k-weather .sun i{inset:auto!important;border-radius:50%;left:calc(var(--or)*-1)!important;top:calc(var(--or)*-1)!important;width:calc(var(--or)*2);height:calc(var(--or)*2);background:radial-gradient(circle at 50% 45%,#fff,var(--sc) 85%)}.k-weather .sun b{inset:auto!important;left:-130px!important;top:-130px!important;width:260px;height:260px;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--sc) 70%,transparent),color-mix(in srgb,var(--sc) 24%,transparent) 26%,transparent 66%)}
.k-weather .moon b{inset:auto!important;left:-70px!important;top:-70px!important;width:140px;height:140px;border-radius:50%;background:radial-gradient(circle,#cfdcff45,#cfdcff14 34%,transparent 68%)}.k-weather .moon svg{inset:auto!important;left:calc(var(--or)*-1)!important;top:calc(var(--or)*-1)!important;width:calc(var(--or)*2);height:calc(var(--or)*2)}
.k-weather .cl i{right:-720px;background:linear-gradient(var(--c1),var(--c2));animation:wcl 220s linear infinite}@keyframes wcl{to{transform:translateX(-720px)}}
.k-weather .cl.a{opacity:var(--ca);-webkit-mask:linear-gradient(#000 35%,transparent 92%);mask:linear-gradient(#000 35%,transparent 92%)}.k-weather .cl.a i{-webkit-mask:${cloud(11,.006,.02,4.4,-2.15)};mask:${cloud(11,.006,.02,4.4,-2.15)}}
.k-weather .cl.b{opacity:var(--cb)}.k-weather .cl.b i{animation-duration:300s;-webkit-mask:${cloud(5,.0045,.013,2.6,-.95)};mask:${cloud(5,.0045,.013,2.6,-.95)}}
.k-weather .rn{opacity:var(--rn)}.k-weather .rn i{top:-240px;background:${streaks(46,21,260,240,15,.55)};animation:wrn 1.5s linear infinite}.k-weather .rn i+i{background:${streaks(40,77,220,240,9,.32)};animation-duration:2.3s}@keyframes wrn{to{transform:translate(-30px,240px)}}.k-weather .rn i{left:0;right:-40px}
.k-weather .sn{opacity:var(--sn)}.k-weather .sn i{top:-200px;right:-30px;background:${specks(26,31,240,200,1.1,2.1,.75,1)};animation:wsn 17s -8s linear infinite}.k-weather .sn i+i{background:${specks(52,53,200,200,.5,1.1,.4,.8)};animation-duration:27s}@keyframes wsn{25%{transform:translate(-7px,50px)}50%{transform:translate(0,100px)}75%{transform:translate(6px,150px)}to{transform:translate(0,200px)}}
.k-weather .sh{background:linear-gradient(#0000 35%,#0000003d)}
.k-weather .sub{color:#ffffffe0}.k-weather .pad.r{flex-direction:row;align-items:center;gap:13px;padding:0 16px 7px 15px}.wx .k-weather .pad.r{padding:0 11px 5px;gap:9px}.k-weather .big small,.k-weather .val small{opacity:1;font-size:1em;margin-left:0}
.k-weather .rail{box-shadow:0 0 0 .5px #ffffff50}
.k-weather .cur{position:absolute;left:0;overflow:visible}.k-weather text{fill:#fff;font-size:12px;font-weight:600;letter-spacing:0}.wx .k-weather text{font-size:11px}.k-weather .ax{fill:#ffffffc4;font-weight:500}
.k-weather .days{position:absolute;left:0;right:0;bottom:0;display:flex;padding:0 14px;background:#00000026;box-shadow:inset 0 1px 0 #ffffff1c}.k-weather .days div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;font-size:12.5px;font-weight:600}.wx .k-weather .days div{font-size:11.5px;gap:3px}.k-weather .days em{font-style:normal;font-weight:500;color:#ffffffb8}.k-weather .days b{display:block}.k-weather .days u{text-decoration:none;font-weight:500;color:#ffffffa8;margin-left:4px}
.k-weather .wst{position:absolute;inset:0}.k-weather .wst .sn,.k-weather .wst .st1,.k-weather .wst .cl{position:absolute;inset:0}.k-weather .hr0{position:absolute;top:0;bottom:0;width:1.5px;margin-left:-.75px;background:linear-gradient(#fff0,#ffffffb0)}
`;
