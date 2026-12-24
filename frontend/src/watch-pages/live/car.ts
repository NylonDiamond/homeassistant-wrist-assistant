// The stills of a car and of its cabin. The mock's drawings are in
// 50-tv-vacuum-car.js.

import { type TemplateResult, html, nothing } from "lit";
import type { LiveEntity } from "../live-tiles.js";
import { art, clockWords, fitting, heard, wordsOf } from "./art.js";
import { type LiveDraw, type LiveStill, clamp, grip, isGone, numberOf } from "./kit.js";
import { CAR_SHAPE, carArt } from "./media-art.js";

/** What the drawing reads of a car. */
export interface Car {
  gone: boolean;
  fuel: boolean;
  /** How full, in percent, and where the charge stops. */
  level: number | undefined;
  limit: number | undefined;
  range: number | undefined;
  /** The unit of the range. */
  unit: string;
  charging: boolean;
  ready: Date | undefined;
  locked: boolean | undefined;
  inside: number | undefined;
  warm: boolean;
}

/** On, as a binary sensor, a switch or a car's own words have it. */
const CHARGES = /^(on|true|charging|charging_ac|charging_dc|in_progress)$/i;
const FUEL = /\b(fuel|petrol|diesel|gas)\b/;
const isDistance = (entity: LiveEntity | undefined): boolean => entity?.attributes?.device_class === "distance" || /^(mi|km)$/.test(String(entity?.attributes?.unit_of_measurement ?? ""));

/** When it is charged: a time, or how long it still takes. */
function readyAt(entity: LiveEntity | undefined, now: number): Date | undefined {
  if (isGone(entity)) return undefined;
  const value = numberOf(entity);
  const unit = String(entity?.attributes?.unit_of_measurement ?? "min");
  const at = value === undefined ? Date.parse(entity!.state!) : now + value * (unit === "h" ? 3_600_000 : unit === "s" ? 1000 : 60_000);
  return Number.isFinite(at) && at > now ? new Date(at) : undefined;
}

export function carOf(t: LiveDraw, now = Date.now()): Car {
  const type = t.option("type");
  if (t.sample) {
    const fuel = type === "fuel";
    return { gone: false, fuel, level: fuel ? 70 : 64, limit: fuel ? undefined : 80, range: fuel ? 319 : 211, unit: "mi", charging: !fuel, ready: new Date(2026, 0, 1, 22, 51), locked: true, inside: fuel ? 44 : 41, warm: false };
  }
  const own = isGone(t.entity) ? undefined : t.entity;
  const range = heard(t, "range") ?? (isDistance(own) ? own : undefined);
  const levelOf = heard(t, "level") ?? (own !== undefined && !isDistance(own) && numberOf(own) !== undefined ? own : undefined);
  const level = numberOf(levelOf);
  const climate = heard(t, "climate");
  const inside = numberOf(heard(t, "temperature")) ?? numberOf(climate, "current_temperature");
  const target = numberOf(climate, "temperature");
  const charging = heard(t, "charging");
  const lock = heard(t, "lock");
  const limit = numberOf(heard(t, "limit"));
  return {
    gone: level === undefined && numberOf(range) === undefined,
    fuel: type === "fuel" || (type !== "electric" && FUEL.test(wordsOf(levelOf))),
    level: level === undefined ? undefined : clamp(level, 0, 100),
    limit: limit === undefined ? undefined : clamp(limit, 0, 100),
    range: numberOf(range),
    unit: String(range?.attributes?.unit_of_measurement ?? "mi"),
    charging: CHARGES.test(charging?.state ?? ""),
    ready: readyAt(heard(t, "ready"), now),
    locked: lock === undefined ? undefined : lock.state === "locked" || lock.state === "locking",
    inside,
    warm: climate !== undefined && climate.state !== "off" && (target === undefined || inside === undefined || target > inside - 2),
  };
}

/** Whether it takes power now: one that is full to its limit does not. */
const fills = (c: Car): boolean => !c.fuel && c.charging && (c.level === undefined || c.level < (c.limit ?? 100));

/** How full it is, in words. */
export function chargeWords(c: Car, short: boolean): string {
  if (c.gone) return "Offline";
  const level = c.level === undefined ? undefined : `${Math.round(c.level)}%`;
  if (c.fuel) return level === undefined ? "Fuel" : `Fuel ${level}`;
  if (fills(c)) {
    if (c.limit === undefined) return c.ready !== undefined ? `Done at ${clockWords(c.ready)}` : level === undefined ? "Charging" : `Charging, ${level}`;
    if (c.ready === undefined) return `Charging to ${Math.round(c.limit)}%`;
    return short ? `${Math.round(c.limit)}% at ${clockWords(c.ready)}` : `Charging to ${Math.round(c.limit)}%, done at ${clockWords(c.ready)}`;
  }
  if (c.level === undefined) return "Not charging";
  return c.limit !== undefined && c.level >= c.limit ? `Full to ${Math.round(c.limit)}%` : `Charged to ${level}`;
}

export const car: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const c = carOf(t);
  const suv = t.option("body") === "suv";
  const paint = t.option("paint") === "pine" ? "pine" : "pearl";
  const wide = b.w > (w ? 150 : 250);
  const now = fills(c);
  const picture = { vars: `--c:${c.fuel ? "#f0a13a" : "#34c465"}`, cls: `${now ? "chg" : ""}${c.gone ? " gone" : ""}` };
  const body = art(carArt(suv, paint, c.warm, !c.fuel));
  // The large number: how far it goes, else how full it is.
  const far = c.range !== undefined;
  const [big, unit] = far ? [String(Math.round(c.range!)), c.unit] : c.level !== undefined ? [String(Math.round(c.level)), "%"] : ["", ""];
  const number = (style = "") => (big === "" ? html`<div class="val ink"></div>` : html`<div class="val ink" style=${style}>${big}<small style=${unit === "%" ? "margin-left:1px" : ""}>${unit}</small></div>`);
  const inWords = big === "" ? "" : unit === "%" ? `${big}%` : `${big} ${unit}`;
  const level = c.level;
  const lock = c.locked === undefined ? "" : c.locked ? "locked" : "unlocked";
  const lockIcon = c.locked === undefined ? nothing : c.locked ? t.symbol("lock.fill", w ? 12 : 14) : html`<span style="color:#ffb340;display:flex">${t.symbol("lock.open.fill", w ? 12 : 14)}</span>`;
  if (b.low) {
    const sub = c.gone ? "Offline" : !wide ? t.name : w ? [inWords, c.locked === false ? "open" : lock].filter((one) => one !== "").join(", ") : fitting(b.w - 225, 12.5, ...[chargeWords(c, true), level === undefined ? "" : `${Math.round(level)}%`].map((one) => [one, lock].filter((part) => part !== "").join(", ")));
    return { ...picture, body: html`<div class="pad r">${w && !wide ? nothing : html`<div style=${`width:${wide ? (w ? 66 : 104) : 62}px;flex:none`}>${body}</div>`}<div class="col sp"><div class="nm">${wide || inWords === "" ? t.name : inWords}</div><div class="sub">${sub}</div></div>${wide && !w ? number("font-size:19px;text-shadow:none") : nothing}</div>${w && level !== undefined ? html`<div class="lb" style=${`--l:${level}%`}><i></i></div>` : nothing}` };
  }
  const mini = !wide && (w || b.w < 150);
  const bolt = (size: number, always = false) => (c.fuel ? t.symbol("fuelpump.fill", size) : now || always ? t.symbol("bolt.fill", size) : nothing);
  // A watch tile of half the width: the number, the name and how full it is.
  // The car is on the big one.
  if (mini && w) return { ...picture, body: html`<div class="pad"><div class="row" style="justify-content:space-between;align-items:flex-start">${number("text-shadow:none")}<span style="color:var(--c);margin-top:2px">${bolt(14)}</span></div><div class="end"><div class="nm">${t.name}</div>${c.gone ? html`<div class="sub">Offline</div>` : level === undefined ? nothing : html`<div class="lv2" style=${`--l:${level}%`}><i></i></div>`}</div></div>` };
  const shape = CAR_SHAPE[suv ? "suv" : "sedan"];
  const cw = mini || level === undefined ? 0 : w ? 22 : 34;
  const top = w ? 10 : 14;
  const sp = b.w - cw - top * 2 - (mini ? 0 : w ? 6 : 12);
  const cap = (icon: TemplateResult | typeof nothing) => html`<div class="cap" style=${`right:${top - 2}px;top:${top}px;width:${cw}px;height:${b.h - top * 2}px;--l:${level}%;--m:${Math.max(c.limit ?? 0, level!)}%`}><div class="lv"></div>${c.fuel || c.limit === undefined ? nothing : html`<div class="to">${grip}</div>`}${icon}</div>`;
  // The big tile of a watch page: words in one column, the car beside them.
  if (w && wide && b.h < 106) {
    const x0 = 80;
    const width = b.w - x0 - cw - top - 6;
    return { ...picture, body: html`<div class="cw" style=${`left:${x0}px;width:${width}px;top:${(b.h - top - width * shape).toFixed(1)}px`}>${body}</div>${level === undefined ? nothing : cap(bolt(12))}<div class="pad">${number("font-size:26px;text-shadow:none")}<div class="end col" style=${`width:${x0 - 16}px`}><div class="nm" style="overflow:visible">${t.name}</div><div class="sub">${c.gone ? "Offline" : c.fuel ? chargeWords(c, true) : now ? "Charging" : level === undefined ? "" : "Charged"}</div></div></div>` };
  }
  // The car stands between the number and the name.
  const one = !c.gone && !wide && (b.h < 130 || mini);
  const foot = (one ? (w ? 15 : 18) : w ? 31 : 34) + top;
  const hw = Math.min(sp + (w ? 2 : 6), (b.h - foot - (wide ? (w ? 36 : suv ? 46 : 36) : w ? 28 : 38)) / shape);
  const cx = wide ? top + (sp - hw) / 2 + (w ? 4 : 6) : top - 2;
  const how = level === undefined ? nothing : mini ? html`<div class="lb" style=${`--l:${level}%`}><i></i></div>` : cap(bolt(w ? 12 : 17, true));
  const notes = wide ? html`<div class="sub nt" style=${`margin-top:${w ? 2 : 4}px`}>${lockIcon}${c.inside === undefined ? nothing : `${Math.round(c.inside)}°`}</div>` : html`<div class="nt" style="margin-top:4px">${lockIcon}</div>`;
  const words = c.gone ? "Offline" : wide && !w ? chargeWords(c, false) : c.fuel ? chargeWords(c, true) : now && wide ? chargeWords(c, true) : level === undefined ? "" : far ? `${Math.round(level)}%` : now ? "Charging" : "Charged";
  return { ...picture, body: html`<div class="cw" style=${`left:${cx.toFixed(1)}px;width:${hw.toFixed(1)}px;top:${(b.h - foot - hw * shape - (w ? 1 : 4)).toFixed(1)}px`}>${body}</div>${how}<div class="pad" style=${`padding-right:${mini ? 10 : cw + top + (w ? 4 : 10)}px`}><div class="row" style="align-items:flex-start;justify-content:space-between">${number(wide && !w ? "font-size:30px" : "")}${notes}</div><div class="end col"><div class="nm">${t.name}</div>${one ? nothing : html`<div class="sub">${words}</div>`}</div></div>` };
};

// ── the cabin ────────────────────────────────────────────────────────────

const seat = (n: number, on: boolean): TemplateResult => art(`<svg class="se${on ? " on" : ""}" viewBox="0 0 40 40" width="${n}" height="${n}" fill="none" aria-hidden="true"><path d="M9.500 5.500c2.800-1 5 .3 5.600 3l3 15.500h9.400c3.400 0 5.500 1.800 5.500 4.500s-2 4.500-5 4.500H16.500c-3.200 0-5-1.500-5.700-4.700L7.300 11C6.800 8.400 7.500 6.200 9.500 5.500z" fill="currentColor"/><path d="M14 36.500h15" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><g class="hw" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"><path d="M21.500 19c-2-2.400 2-4.400 0-7s2-4.400 0-7"/><path d="M27.500 19c-2-2.400 2-4.400 0-7s2-4.400 0-7"/><path d="M33.500 19c-2-2.400 2-4.400 0-7s2-4.400 0-7"/></g></svg>`);

/** Whether a climate thinks in Celsius: Home Assistant writes no unit on one,
 * but its warmest temperature tells. */
export const inCelsius = (entity: LiveEntity | undefined): boolean => {
  const most = numberOf(entity, "max_temp") ?? numberOf(entity, "temperature") ?? numberOf(entity, "current_temperature");
  return most !== undefined && most <= 48;
};

/** What the drawing reads of a cabin. */
export interface Cabin {
  gone: boolean;
  on: boolean;
  /** The temperature it is set to, and the one inside. */
  target: number | undefined;
  now: number | undefined;
  /** How high the fill stands, in percent. */
  fill: number;
  /** Warms, cools, or cannot be told. */
  up: boolean | undefined;
}

export function cabinOf(t: LiveDraw): Cabin {
  if (t.sample) return { gone: false, on: false, target: 70, now: 41, fill: 50, up: true };
  const e = t.entity;
  const on = !isGone(e) && e!.state !== "off";
  const target = numberOf(e, "temperature") ?? numberOf(e, "target_temp_high");
  const now = numberOf(heard(t, "temperature")) ?? numberOf(e, "current_temperature");
  const celsius = inCelsius(e) || heard(t, "temperature")?.attributes?.unit_of_measurement === "°C";
  const warmth = target === undefined ? undefined : celsius ? target * 1.8 + 32 : target;
  // A switch says nothing of a target: by what it is like inside.
  const mild = now === undefined ? undefined : now <= (celsius ? 21 : 70);
  return { gone: isGone(e), on, target, now, fill: warmth === undefined ? (on ? 100 : 0) : clamp(((warmth - 50) / 40) * 100, 4, 100), up: target !== undefined && now !== undefined ? target >= now : mild };
}

export const cabin: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = cabinOf(t);
  const wide = b.w > (w ? 150 : 250);
  const fill = b.low && !s.on ? 0 : s.fill;
  const picture = { vars: `--c:${s.up === false ? "#3d9df0" : "#f47a2c"}`, cls: `${s.on ? "on" : ""}${w && b.w < 150 ? " sm" : ""}${s.gone ? " gone" : ""}` };
  const there = s.target !== undefined && s.now !== undefined && Math.abs(s.target - s.now) < 1;
  const degrees = (value: number | undefined) => (value === undefined ? "" : `${Math.round(value)}°`);
  const now = degrees(s.now);
  const target = s.target === undefined ? "" : `${Number(s.target.toFixed(1))}°`;
  const plain = s.gone ? "Offline" : s.on ? "On" : "Off";
  const inside = s.gone || now === "" ? plain : `${now} inside`;
  const right = s.gone || now === "" ? plain : `${now} now`;
  const act = s.on ? "Stop" : s.up === undefined ? "Start" : s.up ? "Warm up" : "Cool down";
  const back = html`<div class=${`fill${(w && !wide) || (fill * b.h) / 100 < (w ? 22 : 34) ? " low" : ""}`} style=${`--v:${fill}%`}>${b.low || s.target === undefined ? nothing : grip}</div>`;
  if (b.low) return { ...picture, body: html`${back}<div class="pad r">${seat(w ? 21 : 26, s.on)}<div class="col sp"><div class="nm ink">${wide || !w || target === "" ? t.name : target}</div><div class="sub ink">${wide ? (s.on ? right : inside) : right}</div></div>${wide ? html`<div class="val ink" style=${`font-size:${w ? 15 : 19}px`}>${target}</div>${w || s.gone ? nothing : html`<div class=${`btn${s.on ? "" : " wh"}`}>${act}</div>`}` : w ? nothing : html`<div class="val ink" style="font-size:19px">${target}</div>`}</div>` };
  if (!wide) return { ...picture, body: html`${back}<div class="pad"><div class="row" style="justify-content:space-between;align-items:flex-start">${seat(w ? 22 : 29, s.on)}<div class="val ink">${target}</div></div><div class="end col"><div class="nm ink">${s.gone ? t.name : s.on ? (there ? "Warm" : s.up === undefined ? "Running" : s.up ? "Warming up" : "Cooling") : act}</div><div class="sub ink">${inside}</div></div></div>` };
  return { ...picture, body: html`${back}<div class="pad"><div class="row" style=${`justify-content:space-between;gap:${w ? 8 : 11}px`}>${seat(w ? 24 : 32, s.on)}<div class="col sp"><div class="nm ink">${t.name}</div><div class="sub ink">${s.on ? right : inside}</div></div><div class="val ink" style=${b.h > (w ? 100 : 150) ? `font-size:${w ? 26 : 34}px` : ""}>${target}</div></div>${s.gone ? nothing : html`<div class=${`btn${s.on ? "" : " wh"}`} style="margin-top:auto">${act}</div>`}</div>` };
};

export const CAR_STYLES = `
.k-car .cw{position:absolute}.k-car .cap{position:absolute;overflow:hidden;border-radius:13px;background:#ffffff14;box-shadow:inset 0 0 0 1px #ffffff1c}.wx .k-car .cap{border-radius:9px}.k-car .cap .lv{position:absolute;left:0;right:0;bottom:0;height:var(--l);background:linear-gradient(color-mix(in srgb,var(--c) 92%,#fff),color-mix(in srgb,var(--c) 68%,#000))}
.k-car .cap .to{position:absolute;left:0;right:0;bottom:var(--l);height:calc(var(--m) - var(--l));background:color-mix(in srgb,var(--c) 30%,transparent)}.k-car .cap .to .grip{width:24px;margin-left:-12px;top:-2px;height:4px;background:#fff}.k-car.chg .cap .to{animation:cch 2.2s ease-in-out infinite alternate}@keyframes cch{to{background:color-mix(in srgb,var(--c) 58%,transparent)}}.wx .k-car .cap .to .grip{width:16px;margin-left:-8px;top:-1.5px;height:3px}
.k-car .cap>.ic{position:absolute;left:50%;bottom:9px;transform:translateX(-50%);filter:drop-shadow(0 1px 2px #0006)}.wx .k-car .cap>.ic{bottom:6px}
.k-car .val small{margin-left:3px}.k-car .lv2{height:6px;border-radius:3px;background:#ffffff26;margin-top:7px;overflow:hidden}.k-car .lv2 i{display:block;height:100%;width:var(--l);border-radius:3px;background:var(--c)}.k-car .prt circle{fill:#59606c}.k-car.chg .prt circle{fill:#4bf08a;animation:cpt 1.6s ease-in-out infinite alternate}@keyframes cpt{to{fill:#1c8f49}}
.k-car .nt{display:flex;align-items:center;gap:5px;color:#ffffffc4}.k-car .pad.r{flex-direction:row;align-items:center;gap:13px;padding:0 15px 0 12px}.wx .k-car .pad.r{gap:9px;padding:0 10px 0 8px}.k-car .lb{height:4px;background:#ffffff2b;position:absolute;left:0;right:0;bottom:0;overflow:hidden}.k-car .lb i{display:block;height:100%;width:var(--l);background:var(--c)}
.k-cabin.sm .grip{left:43px;width:15px;margin-left:-7px}.k-cabin:not(.on) .fill{background:#ffffff17}.k-cabin .btn{width:100%}.k-cabin.on .btn{background:#00000042;color:#fff}.k-cabin .pad.r{flex-direction:row;align-items:center;gap:11px;padding:0 9px 0 15px}.wx .k-cabin .pad.r{gap:7px;padding:0 9px}.k-cabin .pad.r .btn{width:auto;padding:0 16px}.wx .k-cabin .pad.r .btn{padding:0 11px}.k-cabin .hw{opacity:.4}.k-cabin .se.on .hw{opacity:1}.k-cabin .se.on .hw path{animation:chw 1.5s ease-in-out infinite alternate}.k-cabin .se.on .hw path+path{animation-delay:-.5s}.k-cabin .se.on .hw path+path+path{animation-delay:-1s}@keyframes chw{from{transform:translateY(1.5px);opacity:.45}to{transform:translateY(-1px);opacity:1}}.k-cabin.on .sub{color:#ffffffe0}.k-cabin .se{flex:none}`;
