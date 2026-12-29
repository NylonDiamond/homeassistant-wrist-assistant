// What the sun makes, as a hill of the day's light, and beside it the battery as
// a level. Without a battery the sun has the whole tile, and without the sun the
// battery. The app's is LiveSolarDay.swift.

import { type TemplateResult, html, nothing } from "lit";
import { firstFit } from "../fit.js";
import { type LiveDraw, type LiveStill, artId, clamp, isGone, numberOf } from "../kit.js";
import { called, f, lg, scene } from "./machines-kit.js";
import { hourOf, isEnergy, pastOf, powerOf, slotsOf, sumOf, todayOf } from "./power-kit.js";
import { CALM, type Pair, type Three, digitsHigh, ground, level, number, stand, words } from "../deep.js";

export interface Day {
  /** kWh so far, and kW now. */
  made: number | undefined;
  power: number | undefined;
  hour: number;
  rise: number;
  set: number;
  /** kWh of each hour since midnight. */
  hours: number[];
}
export interface Store { level: number | undefined; words: string }
/** Undefined: the home has none, and the other one has the tile. */
export interface Solar { name: string | undefined; sun: Day | undefined; battery: Store | undefined }

const clockOf = (raw: unknown): number | undefined => {
  const time = new Date(typeof raw === "string" ? raw : "");
  return Number.isFinite(time.getTime()) ? time.getHours() + time.getMinutes() / 60 : undefined;
};
const isLevel = (e: { attributes?: Record<string, unknown> | undefined } | undefined): boolean => e?.attributes?.device_class === "battery";
const HOURS = [0, 0, 0, 0, 0, 0, 0.1, 0.5, 1.2, 2, 2.7, 3.1, 3.3, 1.3];

/** The charge of the battery the Energy settings know: on the same device. */
function found(t: LiveDraw) {
  const meters = [...(t.energy?.settings?.fromBattery ?? []), ...(t.energy?.settings?.toBattery ?? [])];
  for (const id of meters) {
    const meter = t.state(id),
      device = meter === undefined ? undefined : t.deviceOf(meter);
    const own = device === undefined ? undefined : t.every("sensor").find((one) => isLevel(one) && t.deviceOf(one) === device);
    if (own !== undefined) return own;
  }
  return undefined;
}

export function solarOf(t: LiveDraw): Solar {
  const name = t.own;
  if (t.sample) return { name, sun: { made: 14.2, power: 3.2, hour: 13.4, rise: 6.4, set: 19.6, hours: HOURS }, battery: { level: 72, words: "Full at 3 PM" } };
  const alone = t.entity !== undefined && isLevel(t.entity),
    own = alone ? t.entity : t.entity === undefined ? (t.picked("battery") ? t.role("battery")[0] : found(t)) : undefined,
    share = isGone(own) ? undefined : numberOf(own);
  const battery = own === undefined ? undefined : { level: share === undefined ? undefined : Math.max(0, Math.min(100, share)), words: share !== undefined && share >= 99 ? "Full" : "" };
  if (alone) return { name, sun: undefined, battery };
  const settings = t.energy?.settings,
    roof = t.entity !== undefined || t.role("solar").length > 0 || (settings?.sun.length ?? 0) > 0;
  if (!roof && battery !== undefined) return { name, sun: undefined, battery };
  const past = pastOf(t),
    slots = slotsOf(past, [...(past?.keys() ?? [])]),
    meters = t.entity === undefined ? t.role("solar").filter(isEnergy) : [t.entity],
    days = meters.map((one) => todayOf(one)).filter((one) => one !== undefined),
    made = sumOf(slots) ?? (days.length === 0 ? undefined : days.reduce((a, b) => a + b, 0)),
    sky = t.state("sun.sun"),
    rise = clockOf(sky?.attributes?.next_rising),
    set = clockOf(sky?.attributes?.next_setting),
    known = rise !== undefined && set !== undefined && set > rise + 1,
    power = t.entity === undefined ? powerOf(t, "solar") : undefined;
  return { name, sun: { made, power: power === undefined ? undefined : Math.max(0, power), hour: hourOf(t), rise: known ? rise : 6, set: known ? set : 20, hours: (slots ?? []).map((one) => Math.max(0, one ?? 0)) }, battery };
}

const one = (v: number): string => v.toFixed(v < 99.95 ? 1 : 0);
/** By day what it makes now, else what it made. */
export function dayWords(day: Day, short: boolean): { number: string; unit: string; line: string } {
  if (day.power !== undefined && day.power > 0.02) {
    const small = day.power < 1;
    return { number: small ? String(Math.round(day.power * 1000)) : one(day.power), unit: small ? "W" : "kW", line: day.made === undefined ? "" : `${one(day.made)} kWh today` };
  }
  return day.made === undefined ? { number: "No reading", unit: "", line: "" } : { number: one(day.made), unit: "kWh", line: short ? "today" : "made today" };
}

function hill(day: Day, W: number, H: number, top: number, w: boolean): string {
  const most = Math.max(0, ...day.hours),
    dot = w ? 5 : 8,
    from = Math.max(0, day.rise - 0.7),
    to = Math.min(24, day.set + 0.7),
    high = Math.max(4, H - top - dot * 1.6),
    up = day.hour > day.rise && day.hour < day.set,
    end = Math.min(day.hour, to);
  if (most <= 0.001 || end <= from) return "";
  // The hour that runs has only a part of its sum yet.
  const last = day.hours.length - 1,
    part = Math.min(1, Math.max(0.2, day.hour - last)),
    points: [number, number][] = [[from, 0], ...day.hours.flatMap((v, i): [number, number][] => { const x = i === last ? day.hour : i + 0.5; return x > from + 0.1 ? [[x, i === last && v > 0 ? Math.min(most, v / part) : v]] : []; })];
  const at = (hour: number): number => {
    const i = Math.max(0, points.findIndex((p, j) => hour >= p[0] && hour <= (points[j + 1]?.[0] ?? 99)));
    const a = points[i]!, b = points[i + 1] ?? a, k = b[0] === a[0] ? 0 : (hour - a[0]) / (b[0] - a[0]);
    return a[1] + (b[1] - a[1]) * (k * k * (3 - 2 * k));
  };
  // A round top where two hours made as much.
  const made = (hour: number): number => [-0.8, -0.4, 0, 0.4, 0.8].reduce((sum, by) => sum + at(clamp(hour + by, from, day.hour)), 0) / 5;
  const place = (hour: number): [number, number] => [f((W * (hour - from)) / (to - from)), f(H - (high * made(hour)) / most)];
  const line = Array.from({ length: 61 }, (_, i) => place(from + ((end - from) * i) / 60)),
    [x, y] = line[60]!,
    id = artId("wks"),
    path = `M${line[0]![0]} ${f(H)}${line.map((p) => `L${p[0]} ${p[1]}`).join("")}V${f(H)}z`;
  return `<defs>${lg(id, [0, "#ffd45e", up ? 1 : 0.8], [1, "#f39a2b", up ? 0.75 : 0.45])}<radialGradient id="${id}g"><stop offset="0" stop-color="#fff0b8" stop-opacity=".75"/><stop offset="1" stop-color="#fff0b8" stop-opacity="0"/></radialGradient></defs><path d="${path}" fill="url(#${id})"/>${up ? `<circle cx="${x}" cy="${y}" r="${dot * 2.6}" fill="url(#${id}g)"/><circle cx="${x}" cy="${y}" r="${dot}" fill="#fff"/>` : ""}`;
}

function sunPart(name: string, day: Day, W: number, H: number, w: boolean, wide: boolean, high: boolean): TemplateResult {
  const s = dayWords(day, W < (w ? 90 : 150)),
    pad = w ? (wide ? 11 : 8) : wide ? 18 : 13,
    label = w ? 13 : wide ? 17 : 14.5,
    small = w ? (wide ? 14 : 12) : wide ? 18 : 13.5,
    px = W - pad * 1.5,
    word = s.unit === "",
    most = w ? (high && wide ? 40 : wide ? 34 : 25) : high && wide ? 76 : wide ? 54 : 38,
    big = word ? (w ? 15 : wide ? 26 : 17) : Math.min(most, px / (s.number.length * 0.55 + s.unit.length * 0.32)),
    top = pad + (name === "" ? 0 : label * 1.2 + (w ? 4 : high ? 12 : 8)),
    line = top + digitsHigh(big) + (w ? 4 : high ? 11 : 7),
    edge = Math.min(day.hour - day.rise, day.set - day.hour),
    sky: Pair = edge <= 0 ? ["#232c55", "#10142b"] : edge < 1 ? ["#3c3a78", "#a85c5c"] : ["#1f5fa8", "#5e9bd0"];
  return html`${ground(sky)}${scene({ w: W, h: H }, hill(day, W, H, line + small * 1.2 + (w ? 3 : 6), w))}${words(name, label, pad, pad - 1, px)}${number(s.number, word ? "" : ` ${s.unit}`, big, top, pad, 0.42)}${words(firstFit(W - pad * 1.5, small, s.line, s.line.replace(" today", ""), ""), small, pad, line, W - pad)}`;
}

function batteryPart(name: string, s: Store, W: number, H: number, w: boolean, alone: boolean, tileWide: boolean): TemplateResult {
  const wide = W >= (w ? 150 : 300),
    high = H >= (w ? 110 : 200),
    tiny = !alone && !tileWide,
    pad = w ? (wide ? 11 : tiny ? 5 : 8) : wide ? 18 : tiny ? 9 : 13,
    label = w ? (tiny ? 12 : 13) : wide ? 17 : 14.5,
    small = w ? (wide ? 15 : 12) : wide ? 20 : 14.5,
    big = alone ? (w ? (wide && high ? 62 : wide ? 46 : 31) : wide && high ? 112 : wide ? 84 : 56) : w ? (tiny ? 15 : 22) : tiny ? 24 : 40,
    none = alone ? (w ? (wide ? 20 : 15) : wide ? 30 : 20) : w ? 12 : 14.5,
    line = tiny || s.level === undefined ? "" : s.words,
    said = tiny ? "" : name,
    head = pad + (said === "" ? 0 : label * 1.2 + (w ? 2 : 4)),
    full = (H * (s.level ?? 0)) / 100,
    low = (s.level ?? 100) < 20,
    at = stand({ head, foot: H - pad * 0.9, digits: digitsHigh(big), line: line === "" ? 0 : Math.ceil(small * 1.2), gap: line === "" ? 0 : w ? 4 : wide ? 8 : 6, edge: full > 0 && full < H - head ? H - full : undefined, wave: w ? 2.5 : 4 }),
    colors: Three = low ? ["#ffb04c", "#e07f24", "#8f4a12"] : ["#4fcb7c", "#2a9b5a", "#12573a"];
  return html`${ground(s.level === undefined ? CALM : low ? ["#3a2a1c", "#20160f"] : ["#17382a", "#0d1f18"])}${level({ w: W, h: H, watch: w }, full, colors)}${words(said, label, pad, pad - 1, W - pad * 1.3)}
  ${s.level === undefined ? words(firstFit(W - pad * 1.3, none, "No reading", "?"), none, pad, H - pad * 0.9 - none * 1.2, W - pad) : html`${number(String(Math.round(s.level)), "%", big * at.size, at.number, pad, 0.55)}${words(firstFit(W - pad * 1.2, small, line, line.replace(" at ", " "), ""), small, pad, at.line, W - pad)}`}`;
}

export const solarday: LiveStill = (t) => {
  const s = solarOf(t),
    { w: W, h: H, watch: w } = t.box,
    wide = W >= (w ? 150 : 300),
    high = H >= (w ? 110 : 200);
  if (s.sun === undefined) return { body: batteryPart(s.name ?? "Battery", s.battery ?? { level: undefined, words: "" }, W, H, w, true, wide) };
  if (s.battery === undefined) return { body: sunPart(s.name ?? "Sun", s.sun, W, H, w, wide, high) };
  const beside = Math.round(W * (wide ? (w ? 0.34 : 0.31) : 0.36)),
    left = W - beside - (w ? 2 : 3);
  return {
    body: html`<div class="wkg" style="background:#0c0e13"></div><div class="wkc" style=${`left:0;top:0;width:${f(left)}px;height:${f(H)}px`}>${sunPart(s.name ?? "Sun", s.sun, left, H, w, wide, high)}</div>
      <div class="wkc" style=${`right:0;top:0;width:${beside}px;height:${f(H)}px`}>${batteryPart("Battery", s.battery, beside, H, w, false, wide)}</div>`,
  };
};
