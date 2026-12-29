// The stills of one sensor and of every room's temperature. The mock's drawings
// are in 40-weather-sensor-calendar.js.
//
// A sensor's day is in the history, which a still does not read: its line is a
// plain day that ends at the real value.

import { type TemplateResult, html, nothing } from "lit";
import { type LiveEntity, liveFace, liveHasWord, liveIsThing, liveOption } from "../live-tiles.js";
import { type LiveDraw, type LiveStill, clamp, isGone, numberOf } from "./kit.js";
import { ease, linePath } from "./sky.js";
import { andWords, art, digits, hourNow, hourWords, plainName, seedOf } from "./words.js";

const GREEN = "#36cf78";
const AMBER = "#ffb02e";
const lerp = (a: number, b: number, f: number) => a + (b - a) * f;

/** From this number on, this color and these words. */
export interface Step { from: number; color: string; words: string }
export interface Scale { steps: Step[]; good: readonly [number, number] | undefined }

/** The table's numbers of a kind, in the unit of the home, with the good band
 * the person moved. */
export function scaleOf(type: string, celsius: boolean, low?: number, high?: number): Scale {
  const choice = liveOption(liveFace("sensor")!, "type")!.choices!.find((one) => one.value === type) as { unit?: string; good?: { low: number; high: number }; levels?: { from: number | null; color: string; words: string }[] } | undefined;
  const own = (v: number) => (choice?.unit === "°F" && celsius ? Math.round(((v - 32) / 1.8) * 2) / 2 : v);
  const steps = (choice?.levels ?? []).map((one) => ({ from: one.from === null ? -Infinity : own(one.from), color: one.color, words: one.words }));
  const table = choice?.good === undefined ? undefined : ([own(choice.good.low), own(choice.good.high)] as const);
  if (low === undefined && high === undefined) return { steps, good: table };
  const good = [low ?? table?.[0] ?? -Infinity, high ?? table?.[1] ?? Infinity] as const;
  if (steps.length === 0 || table === undefined) {
    return { good: Number.isFinite(good[0]) && Number.isFinite(good[1]) ? good : undefined, steps: [...(Number.isFinite(good[0]) ? [{ from: -Infinity, color: AMBER, words: "Low" }] : []), { from: good[0], color: GREEN, words: "Good" }, ...(Number.isFinite(good[1]) ? [{ from: good[1], color: AMBER, words: "High" }] : [])] };
  }
  // The steps outside the band move with its ends.
  return { good, steps: steps.map((one) => ({ ...one, from: one.from >= table[1] ? one.from + good[1] - table[1] : one.from <= table[0] ? one.from + good[0] - table[0] : one.from })) };
}
export const stepAt = (scale: Scale, v: number): Step | undefined => scale.steps.filter((one) => v >= one.from).at(-1) ?? scale.steps[0];

/** A day of each kind, every two hours, from 0 (its lowest) to 1 (now). */
const DAYS: Readonly<Record<string, readonly [part: number, shape: readonly number[]]>> = {
  co2: [0.644, [0.62, 0.42, 0.24, 0.12, 0.06, 0.34, 0.2, 0.1, 0.13, 0.12, 0.3, 0.7, 1]],
  co: [0.2, [0.9, 0.7, 0.6, 0.5, 0.45, 0.6, 0.9, 1.2, 1.1, 0.9, 1.05, 1.15, 1]],
  temp: [6, [0.9, 0.6, 0.35, 0.2, 0.05, 0.4, 0.75, 0.7, 0.8, 0.78, 0.85, 1.05, 1]],
  humidity: [12, [0.8, 0.9, 1, 1.05, 1.1, 1.7, 0.9, 0.6, 0.5, 0.45, 0.7, 1.2, 1]],
  pm25: [1.5, [1.1, 1, 0.9, 0.8, 0.9, 1.5, 1.1, 0.9, 0.9, 1, 2.1, 1.6, 1]],
  freezer: [4, [1, 0.7, 1.1, 0.8, 1, 1.6, 0.9, 1.1, 0.8, 1, 1.9, 1.2, 1]],
  outside: [11, [0.9, 0.6, 0.35, 0.15, 0, 0.3, 0.9, 1.5, 1.75, 1.5, 1.3, 1.1, 1]],
  other: [0.12, [0.9, 0.7, 0.6, 0.5, 0.45, 0.6, 0.9, 1.2, 1.1, 0.9, 1.05, 1.15, 1]],
  meter: [0.55, [0, 0.02, 0.05, 0.07, 0.1, 0.2, 0.32, 0.42, 0.5, 0.6, 0.75, 0.9, 1]],
};
/** Of these the day's swing is a part of the value, not a number of its own. */
const BY_PART: ReadonlySet<string> = new Set(["co2", "co", "pm25", "other", "meter"]);

interface Reading {
  name: string;
  gone: boolean;
  v: number;
  words: string;
  /** Its unit as the mocks write it; "°" sits on the number. */
  unit: string;
  scale: Scale;
  /** The value `at` hours from now, at most a day back. */
  past: (at: number) => number;
}

export function dayOf(type: string, v: number, celsius: boolean, seed: number, least = -Infinity): (at: number) => number {
  const [part, shape] = DAYS[type] ?? DAYS.other!;
  const swing = BY_PART.has(type) ? Math.abs(v) * part : part * (celsius && type !== "humidity" ? 0.55 : 1);
  const j = (seed % 7) * 0.05;
  return (at) => {
    const w = at === 0 || type === "meter" ? 0 : Math.sin(at * 2.7 + j * 40) * 0.035 + Math.sin(at * 1.1 + j * 90) * 0.05;
    return Math.max(least, v + swing * (ease(shape, 12 + at / 2) * (1 + (type === "meter" ? 0 : j * Math.sin(at * 0.4))) - 1 + w));
  };
}

/** A number as it reads best: a kind of the table whole (halves of a degree in
 * Celsius), any other by its size. */
export function readingWords(v: number, type: string, celsius: boolean): string {
  if (type !== "other" && type !== "meter") return digits(v, celsius && type !== "humidity" && type !== "co2" && type !== "co" && type !== "pm25" ? 1 : 0);
  const size = Math.abs(v);
  return size >= 100_000 ? `${digits(v / 1000, 0)}k` : digits(v, size >= 100 ? 0 : size >= 10 ? 1 : 2);
}
const shortUnit = (unit: string) => (/^°[CF]$/.test(unit) ? "°" : unit.replace("µg/m³", "µg").replace("μg/m³", "µg").replace("mg/m³", "mg"));

function readingOf(t: LiveDraw): Reading {
  if (t.sample) return { name: t.name === t.face.name ? "CO2" : t.name, gone: false, v: 1180, words: "1180", unit: "ppm", scale: scaleOf("co2", false), past: dayOf("co2", 1180, false, 0) };
  const e = t.entity;
  const raw = e?.attributes?.unit_of_measurement;
  const unit = typeof raw === "string" ? raw.trim() : "";
  const celsius = unit === "°C";
  const kind = typeof t.option("type") === "string" ? String(t.option("type")) : "other";
  const type = kind === "other" && String(e?.attributes?.state_class ?? "").startsWith("total") ? "meter" : kind;
  const v = numberOf(e);
  const low = t.option("low");
  const high = t.option("high");
  return {
    name: t.name, gone: isGone(e) || v === undefined, v: v ?? 0, words: v === undefined ? "" : readingWords(v, type, celsius), unit: shortUnit(unit),
    scale: scaleOf(kind, celsius, typeof low === "number" ? low : undefined, typeof high === "number" ? high : undefined),
    past: dayOf(type, v ?? 0, celsius, seedOf(e?.entity_id ?? ""), v !== undefined && v >= 0 && !/^°/.test(unit) ? 0 : -Infinity),
  };
}

interface Line { w: number; h: number; l?: number; r?: number; t?: number; b?: number; n?: number; dot?: number; sw?: number; tiny?: boolean; style?: string }
/** The line of the day, in the color of each value, the dot at now. */
function line(s: Reading, o: Line): TemplateResult {
  const { w, h } = o;
  const l = o.l ?? 0;
  const r = o.r ?? 16;
  const top = o.t ?? 8;
  const m = o.b ?? 8;
  const N = o.n ?? 72;
  const f = (v: number) => v.toFixed(1);
  const P = Array.from({ length: N + 1 }, (_, i) => [lerp(l, w - r, i / N), s.past(-24 + (i * 24) / N)] as const);
  let a = Math.min(...P.map((p) => p[1]));
  let z = Math.max(...P.map((p) => p[1]));
  const good = s.scale.good;
  if (good !== undefined) {
    const q = (z - a) * 0.25;
    if (z < good[0] + q) z = good[0] + q;
    if (a > good[1] - q) a = good[1] - q;
  }
  const room = (z - a) * 0.06 || 1;
  a -= room;
  z += room;
  const Y = (v: number) => lerp(h - m, top, (clamp(v, a - (z - a) * 9, z + (z - a) * 9) - a) / (z - a));
  const pts = P.map((p) => [p[0], Y(p[1])] as const);
  const [x, y] = pts.at(-1)!;
  const color = stepAt(s.scale, s.v)?.color ?? "#fff";
  const stops = [...s.scale.steps].map((one, i, all) => {
    const y0 = i > 0 ? clamp(Y(one.from) / h, 0, 1) : 1;
    const next = all[i + 1];
    const y1 = next === undefined ? 0 : clamp(Y(next.from) / h, 0, 1);
    return `<stop offset="${y1.toFixed(3)}" stop-color="${one.color}"/><stop offset="${y0.toFixed(3)}" stop-color="${one.color}"/>`;
  }).reverse().join("") || '<stop stop-color="#fff"/>';
  let band = "";
  if (good !== undefined && o.tiny !== true) {
    const y1 = clamp(Y(good[1]), 0, h);
    const y0 = clamp(Y(good[0]), 0, h);
    band = `<rect x="0" y="${f(y1)}" width="${f(w)}" height="${f(Math.max(0, y0 - y1))}" fill="${y1 < 2 ? "url(#lnb)" : GREEN}" fill-opacity="${y1 < 2 ? 1 : 0.15}"/>`;
  }
  const d = linePath(pts);
  const dot = o.dot ?? 5;
  return art(`<svg class="ln" width="${f(w)}" height="${f(h)}" viewBox="0 0 ${f(w)} ${f(h)}" style="${o.style ?? ""}"><defs><linearGradient id="lnc" x1="0" y1="0" x2="0" y2="${f(h)}" gradientUnits="userSpaceOnUse">${stops}</linearGradient><linearGradient id="lna" x1="0" y1="0" x2="0" y2="${f(h)}" gradientUnits="userSpaceOnUse"><stop stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><linearGradient id="lnb" x1="0" y1="0" x2="0" y2="26" gradientUnits="userSpaceOnUse"><stop stop-color="${GREEN}" stop-opacity="0"/><stop offset="1" stop-color="${GREEN}" stop-opacity=".15"/></linearGradient></defs>${band}${o.tiny === true ? "" : `<path d="${d}L${f(w - r)} ${f(h)}L${l} ${f(h)}Z" fill="url(#lna)"/>`}<path d="${d}" fill="none" stroke="url(#lnc)" stroke-width="${o.sw ?? 2.4}" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${f(x)}" cy="${f(y)}" r="${dot + 3.5}" fill="${color}" opacity=".28"/><circle cx="${f(x)}" cy="${f(y)}" r="${dot}" fill="#fff"/><circle cx="${f(x)}" cy="${f(y)}" r="${(dot * 0.55).toFixed(2)}" fill="${color}"/></svg>`);
}

/** CO2 with its small 2, wherever a name has it. */
const nameArt = (name: string) => name.split(/CO(?:2|₂)/).map((part, i) => html`${i > 0 ? html`CO<i class="s2">2</i>` : nothing}${part}`);

const sensor: LiveStill = (t) => {
  const s = readingOf(t);
  const b = t.box;
  const w = b.watch;
  const step = s.gone ? undefined : stepAt(s.scale, s.v);
  const words = s.gone ? "Offline" : step?.words ?? "";
  const vars = `--c:${step?.color ?? "#cfd6e2"}`;
  const cls = s.gone ? "gone" : "";
  // The sign after the number says what it measures where the name is long.
  const called = s.name.length * (w ? 7.3 : 7.8) > b.w - (b.w > (w ? 150 : 170) ? b.w * 0.5 : 24) && /^[°%]$/.test(s.unit) ? s.name.replace(/\s+(temperature|temp|humidity)$/i, "") : s.name;
  const name = html`<div class="nm">${nameArt(called)}</div>`;
  const sub = words === "" ? nothing : html`<div class=${`sub${s.gone ? "" : " wd"}`} style=${!w && b.w < 120 && words.length > 12 ? "font-size:11.5px;letter-spacing:-.02em" : ""}>${words}</div>`;
  const tint = step === undefined || step.color === GREEN ? "" : ";color:color-mix(in srgb,var(--c) 80%,#fff)";
  // The value with its unit, or the number alone where the unit does not fit.
  const value = (room: number, size: number) => {
    if (s.gone) return nothing;
    if (s.unit === "°") return html`${s.words}<i class="dg">°</i>`;
    const wide = s.words.length * size * 0.6 + (s.unit === "" ? 0 : s.unit.length * size * 0.36 + size * 0.2);
    return s.unit === "" || wide > room ? s.words : html`${s.words}<small>${s.unit === "%" ? "" : " "}${s.unit}</small>`;
  };
  const number = s.gone ? 0 : s.words.length;
  if (b.low) {
    const tight = b.w < (w ? 130 : 240);
    const p = w ? 12 : 16;
    if (tight) {
      const size = w ? 15 : 19;
      return { cls, vars, body: html`${b.h < 34 || s.gone ? nothing : line(s, { w: b.w, h: b.h * 0.46, r: w ? 12 : 16, t: 6, b: 7, dot: w ? 3.5 : 4, sw: 2, tiny: true, n: 40, style: "opacity:.95" })}<div class="pad r" style=${`align-items:flex-start;padding-top:${w ? 5 : 9}px`}><div class="nm sp">${nameArt(called)}</div><div class="val" style=${`font-size:${size}px`}>${s.gone ? html`<span class="sub">Offline</span>` : value(b.w * 0.45, size)}</div></div>` };
    }
    if (s.gone) return { cls, vars, body: html`<div class="pad r"><div class="col sp">${name}<div class="sub">Offline</div></div></div>` };
    if (w) {
      const vw = Math.max(46, number * 11 + (number < 4 ? s.unit.length * 7 + 4 : 8));
      return { cls, vars, body: html`<div class="pad r"><div class="col sp" style="align-self:stretch;position:relative"><div class="nm" style="margin-top:6px">${nameArt(called)}</div><div style="position:absolute;left:0;top:21px">${line(s, { w: b.w - 2 * p - vw, h: 20, l: 1, r: 10, t: 4, b: 4, dot: 3.5, sw: 2, tiny: true, n: 48, style: "position:static;display:block" })}</div></div><div class="val" style=${`text-align:right;flex:none;font-size:18px${tint}`}>${value(vw + 6, 18)}</div></div>` };
    }
    const nw = Math.max(100, Math.min(140, called.length * 7.8 + 4, 140), Math.min(140, words.length * 6.6 + 4));
    const vw = clamp(number * 15 + (s.unit === "°" ? 10 : s.unit.length * 9 + 6), 66, 110);
    return { cls, vars, body: html`<div class="pad r"><div class="col" style=${`width:${nw.toFixed(0)}px;flex:none`}>${name}${sub}</div><div class="tl">${line(s, { w: b.w - 2 * p - nw - vw - 28, h: b.h, l: 2, r: 9, t: 15, b: 15, dot: 4.5, sw: 2.3, tiny: true, n: 48 })}</div><div class="val" style=${`width:${vw.toFixed(0)}px;text-align:right;flex:none`}>${value(vw, 25)}</div></div>` };
  }
  const small = b.w < 150;
  const wide = b.w > (w ? 150 : 260);
  if (s.gone) return { cls, vars, body: html`<div class="pad">${name}<div class="sub">Offline</div></div>` };
  if (small) {
    const top = w ? 46 : b.h > 150 ? 80 : 62;
    const size = Math.min(w ? 20 : 25, (b.w - (w ? 20 : 28)) / Math.max(1, number * 0.62));
    return { cls, vars, body: html`${line(s, { w: b.w, h: b.h - top, r: w ? 11 : 14, t: 8, b: w ? 7 : 10, dot: w ? 4 : 5, sw: w ? 2.1 : 2.4, n: 48 })}<div class="pad">${name}<div class="val" style=${`margin-top:${w ? 1 : 3}px;font-size:${size.toFixed(1)}px${tint}`}>${value(b.w - (w ? 20 : 28), size)}</div>${b.h > 150 ? sub : nothing}</div>` };
  }
  const axis = wide && b.h > (w ? 90 : 135);
  const big = wide && b.h > (w ? 70 : 105);
  const ah = axis ? (w ? 20 : 27) : 0;
  const top = w ? 44 : big ? 62 : 58;
  const now = t.sample ? 21.683 : hourNow();
  const hours = w ? [-24, -12] : [-24, -18, -12, -6];
  // A name beside a long number: the number gives way a little.
  const beside = called.length * 7.4 + 8 + s.words.length * 15 + (s.unit === "°" ? 8 : s.unit.length * 10) > b.w - 28;
  const size = big ? (w ? 28 : 44) : !w && beside ? 19 : 25;
  return { cls, vars, body: html`${line(s, { w: b.w, h: b.h - top - ah, r: w ? 13 : 18, t: w ? 7 : 9, b: w ? 7 : 10, dot: w ? 4.5 : 5.5, sw: w ? 2.2 : 2.6, style: `bottom:${ah}px` })}<div class="pad"><div class="row" style="align-items:flex-start"><div class="col sp">${name}${big ? sub : nothing}</div><div class=${big ? "big" : "val"} style=${big && w ? "font-size:28px" : size === 19 ? "font-size:19px" : ""}>${value(b.w * (w ? 0.42 : 0.52), size)}</div></div>${big ? nothing : sub}</div>${axis ? html`<div class="ax">${hours.map((at) => html`<span>${hourWords(Math.floor(now) + at + 24)}</span>`)}<span>Now</span></div>` : nothing}` };
};

// ── every room on one scale, the comfortable part shaded ─────────────────

export interface RoomHeat { name: string; v: number }
/** What says a temperature is of the garden, by the table. */
const OUTSIDE = liveOption(liveFace("sensor")!, "type")!.choices!.find((one) => one.value === "outside")!.words!;

/** One temperature for each room: the picked ones as they are, else the one
 * named for the room, else the first by name. */
export function roomHeats(t: Pick<LiveDraw, "role" | "picked" | "roomOf" | "nameOf">): RoomHeat[] {
  const value = (one: LiveEntity) => (one.entity_id.startsWith("climate.") ? numberOf(one, "current_temperature") : numberOf(one));
  const short = (name: string) => name.replace(/\s+(temperature|temp|thermometer|climate|thermostat)$/i, "");
  const all = t.role("rooms").filter((one) => value(one) !== undefined);
  if (t.picked("rooms")) return all.map((one) => ({ name: t.roomOf(one) ?? short(t.nameOf(one)), v: value(one)! }));
  const by = new Map<string, LiveEntity>();
  for (const one of [...all].sort((a, b) => plainName(a).localeCompare(plainName(b)))) {
    const room = t.roomOf(one);
    if (room === undefined || liveIsThing(one) || liveHasWord(plainName(one), OUTSIDE)) continue;
    const held = by.get(room);
    const named = (entity: LiveEntity) => (plainName(entity).includes(room.toLowerCase()) ? 2 : 0) + (entity.entity_id.startsWith("climate.") ? 0 : 1);
    if (held === undefined || named(one) > named(held)) by.set(room, one);
  }
  return [...by].map(([name, one]) => ({ name, v: value(one)! }));
}

const temps: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const all = t.sample ? [["Living Room", 71], ["Kitchen", 73], ["Bedroom", 65], ["Office", 76], ["Hall", 69]].map(([name, v]) => ({ name, v }) as RoomHeat) : roomHeats(t);
  const units = t.role("rooms").map((one) => one.attributes?.unit_of_measurement).filter((one) => one === "°C" || one === "°F");
  const celsius = !t.sample && (units.length > 0 ? units[0] === "°C" : all.length > 0 && all.every((one) => one.v < 45));
  const low = t.option("low");
  const high = t.option("high");
  const scale = scaleOf("temp", celsius, typeof low === "number" ? low : undefined, typeof high === "number" ? high : undefined);
  const [g0, g1] = scale.good ?? [67, 74];
  const mn = celsius ? 15 : 60;
  const mx = celsius ? 27 : 80;
  const X = (v: number) => clamp((v - mn) / (mx - mn), 0, 1);
  const R = all.slice(0, w ? 5 : 6).map((one) => ({ ...one, c: stepAt(scale, one.v)?.color ?? GREEN, short: one.name.replace(/\s+room$/i, "") }));
  const vars = "--c:#36cf78";
  if (R.length === 0) return { cls: "gone", vars, body: html`<div class="pad"><div class="nm">${t.name}</div><div class="sub">No room says its temperature</div></div>` };
  const num = (v: number) => html`${Math.round(v)}<i class="dg">°</i>`;
  const off = R.filter((one) => one.c !== GREEN);
  const sum = off.length === 0 ? "All comfortable" : off.length > 2 ? andWords([...(off.some((one) => one.v < g0) ? [`${off.filter((one) => one.v < g0).length} cool`] : []), ...(off.some((one) => one.v >= g1) ? [`${off.filter((one) => one.v >= g1).length} warm`] : [])]) : off.slice(0, w ? 1 : 2).map((one) => `${one.name} ${one.v < g0 ? "cool" : "warm"}`).join(", ");
  const vs = R.map((one) => Math.round(one.v));
  if (b.low || b.h < (w ? 76 : 100)) {
    const p = w ? 13 : 17;
    return { vars, body: html`<div class="pad" style=${`padding:${w ? 6 : 9}px ${w ? 12 : 16}px`}><div class="row"><div class="nm sp">${b.w < (w ? 150 : 250) ? t.name : sum}</div><div class="nm">${Math.min(...vs)} to ${Math.max(...vs)}<i class="dg">°</i></div></div></div><div style=${`position:absolute;left:${p}px;right:${p}px;top:${b.h - (w ? 14 : 16)}px;height:0`}><i class="tk" style="left:0;right:0;top:-2px"></i><i class="z" style=${`left:${X(g0) * 100}%;right:${100 - X(g1) * 100}%;top:${w ? -7 : -9}px;height:${w ? 14 : 18}px;border-radius:9px`}></i>${R.map((one) => html`<i class="kn" style=${`--q:${one.c};left:${X(one.v) * 100}%;top:0`}></i>`)}</div>` };
  }
  if (!w && b.w > b.h * 1.45) {
    const top = 46;
    const bot = 32;
    const H = b.h - top - bot;
    const Y = (v: number) => top + (1 - X(v)) * H;
    const cw = (b.w - 20) / R.length;
    return { vars, body: html`<div class="z" style=${`left:0;right:0;top:${Y(g1).toFixed(1)}px;height:${(Y(g0) - Y(g1)).toFixed(1)}px;box-shadow:none`}></div><div class="pad"><div class="nm">${sum}</div></div>${R.map((one, i) => html`<div class="cl" style=${`--q:${one.c};left:${(10 + i * cw).toFixed(1)}px;width:${cw.toFixed(1)}px`}><i class="tb" style=${`top:${Y(one.v).toFixed(1)}px;bottom:${bot}px`}></i><div class="n nm" style=${`top:${(Y(one.v) - 27).toFixed(1)}px;font-size:16px`}>${num(one.v)}</div><div class="n sub" style="bottom:9px;padding:0 2px">${one.short}</div></div>`)}` };
  }
  const p = w ? 10 : 15;
  const rh = (b.h - (w ? 24 : 34)) / R.length;
  const L = w ? clamp(Math.max(...R.map((one) => one.short.length)) * 7.4 + 6, 56, 80) : b.w < 230 ? 64 : 92;
  const tw = b.w - 2 * p - L - (w ? 26 : 28) - (w ? 10 : 9);
  if (w && b.w < 130) return { vars, body: html`${R.map((one, i) => html`<div class="rw" style=${`top:${(12 + i * rh).toFixed(1)}px;height:${rh.toFixed(1)}px;left:${p}px;right:${p}px`}><div class="nm sp" style="font-size:12px;font-weight:500">${one.short}</div><div class="nm" style=${`font-size:12px;color:color-mix(in srgb,${one.c} 82%,#fff)`}>${num(one.v)}</div></div>`)}` };
  return { vars, body: html`<div class="z" style=${`left:${(p + L + X(g0) * tw).toFixed(1)}px;width:${((X(g1) - X(g0)) * tw).toFixed(1)}px;top:${w ? 6 : 8}px;bottom:${w ? 6 : 8}px;border-radius:${w ? 8 : 12}px`}></div>${R.map((one, i) => html`<div class="rw" style=${`--q:${one.c};top:${((w ? 12 : 17) + i * rh).toFixed(1)}px;height:${rh.toFixed(1)}px;left:${p}px;right:${p}px`}><div class="nm" style=${`width:${L - 4}px;font-size:${w ? 12 : 13.5}px`}>${w || b.w < 230 ? one.short : one.name}</div><i class="tk" style=${`left:${L}px;width:${tw.toFixed(1)}px;top:calc(50% - 2px)`}></i><i class="kn" style=${`left:${(L + X(one.v) * tw).toFixed(1)}px`}></i><div class="nm" style=${`margin-left:auto;font-size:${w ? 13 : 14.5}px`}>${num(one.v)}</div></div>`)}` };
};

export { sensor, temps };

export const CHART_STYLES = `
.k-sensor .ln{position:absolute;left:0;bottom:0;overflow:visible;display:block}.k-sensor .wd{color:color-mix(in srgb,var(--c) 84%,#fff)}.s2{font-style:normal;font-size:.72em;position:relative;top:.22em}.dg{font-style:normal;margin-right:-.12em}.nm .dg{margin-right:0}.k-sensor .val small,.k-sensor .big small{margin-left:0;font-weight:500}.k-sensor .pad.r{flex-direction:row;align-items:center;gap:14px;padding:0 16px}.wx .k-sensor .pad.r{gap:9px;padding:0 12px}.k-sensor .tl{position:relative;flex:1;align-self:stretch;min-width:0}.k-sensor .tl .ln{bottom:auto;top:0}
.k-sensor .ax{position:absolute;left:16px;right:12px;bottom:8px;display:flex;justify-content:space-between;font-size:12px;font-weight:500;color:#ffffffb0}.wx .k-sensor .ax{font-size:11px;left:11px;right:9px;bottom:5px}
.k-temps .z{position:absolute;background:#36cf7824;box-shadow:inset 0 0 0 1px #36cf7838}
.k-temps .cl{position:absolute;top:0;bottom:0}.k-temps .tb{position:absolute;left:50%;width:6px;margin-left:-3px;border-radius:3px;background:linear-gradient(var(--q),color-mix(in srgb,var(--q) 12%,transparent))}.k-temps .tb:before{content:"";position:absolute;left:50%;top:-3px;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:#fff;box-shadow:inset 0 0 0 3.500px var(--q),0 1px 4px #0007}
.k-temps .n{position:absolute;left:0;right:0;text-align:center}.k-temps .rw{position:absolute;left:0;right:0;display:flex;align-items:center}.k-temps .tk{position:absolute;height:4px;border-radius:2px;background:#ffffff1c}.k-temps .kn{position:absolute;top:50%;width:14px;height:14px;margin:-7px;border-radius:50%;background:#fff;box-shadow:inset 0 0 0 4px var(--q),0 1px 4px #0008}.wx .k-temps .kn{width:12px;height:12px;margin:-6px;box-shadow:inset 0 0 0 3.500px var(--q)}
`;
