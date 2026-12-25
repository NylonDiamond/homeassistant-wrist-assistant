// The stills of the thermostats' and the fans' other looks. The mock's drawings
// are in 2-switch-heat-lock.js.
//
// A thermostat's day is in the history, which a still does not read: its line is
// a plain day that ends at the real values, as a sensor's is.

import { type TemplateResult, html, nothing } from "lit";
import { type LiveEntity, liveOption } from "../live-tiles.js";
import { inCelsius } from "./car.js";
import { type Heat, choiceWords, heatOf } from "./climate.js";
import { type LiveBox, type LiveDraw, type LiveFamily, type LiveStill, clamp, isGone, numberOf } from "./kit.js";
import { type Key, keyRow, keyStyles, line, lines, marksOf, widthOf } from "./switch-parts.js";
import { art, digits, listOf, stepDigits, textOf } from "./words.js";

const HEAT = "#ff9a5c";
const COOL = "#5ab0ff";
const SAMPLE: Heat = { gone: false, mode: "Heat", modes: ["Off", "Heat", "Cool"], now: 67, target: 70, low: 50, high: 82, act: 1, hum: undefined, eta: "", step: 1 };
const nameSize = (b: LiveBox) => (b.watch ? 13 : 14.5);
const subSize = (b: LiveBox) => (b.watch ? 11.5 : 12.5);

/** A target as the thermostat's steps write it, and the room to the degree or
 * to the half where it counts in halves. */
const target = (s: Heat, v: number) => `${digits(v, Math.max(s.step < 1 ? 1 : 0, stepDigits(s.step)))}°`;
const room = (s: Heat) => (s.now === undefined ? undefined : `${digits(s.now, s.step < 1 ? 1 : 0)}°`);
/** What the target says: its number, else why it has none. */
const said = (s: Heat) => (s.gone ? "Offline" : s.target === undefined ? (s.mode === "Off" ? "Off" : s.mode) : target(s, s.target));
const readHeat = (t: LiveDraw): Heat => (t.sample ? SAMPLE : heatOf(t.entity));
/** What it does, in one word. */
const doing = (s: Heat) => (s.gone ? "offline" : s.mode === "Off" || s.mode === "Fan" || s.mode === "Dry" ? s.mode.toLowerCase() : s.act > 0 ? "heating" : s.act < 0 ? "cooling" : "ready");
/** The longest of these that fits. */
const fits = (px: number, size: number, ...words: string[]) => words.find((one) => widthOf(one, size) <= px) ?? words.at(-1)!;

// ── a thermometer to pull ────────────────────────────────────────────────

const heatpull: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = readHeat(t);
  const at = (v: number) => clamp((v - s.low) / (s.high - s.low), 0.05, 0.96) * b.h;
  // Off, it keeps the height it had, in gray.
  const set = s.target ?? (s.gone ? undefined : numberOf(t.entity, "temperature"));
  const edge = set === undefined ? 0 : at(set);
  const words = said(s);
  const size = Math.min(w ? 20 : 25, (b.w - 12) / widthOf(words, 1));
  const now = room(s);
  // The room's own line: its number stands under it, or over it where the grip,
  // the target or the end of the tile is in the way.
  const floor = (w ? 9 : 14) + nameSize(b) * 1.2 + 3 + size * 1.05;
  const y = s.now === undefined ? 0 : at(s.now);
  const label = now === undefined ? "" : w ? now : `now ${now}`;
  const wide = widthOf(label, 12);
  // The grip goes under the room's line where both are in one place, and away
  // where the words are.
  const onLine = now !== undefined && Math.abs(edge - (w ? 6.5 : 9) - (y + 1)) < (w ? 2.6 : 5);
  const grab = onLine ? y - 9 : edge - (w ? 8 : 11);
  const grips = set !== undefined && grab > floor + 1;
  const under = (w ? 9 : 14) + nameSize(b) * 1.2 + 2;
  const nameWide = Math.min(b.w - 12, widthOf(t.name, nameSize(b)));
  const clash = (low: number) => {
    const high = low + 14;
    const onWords = low < floor + 1 && b.w - 7 - wide < b.w / 2 + (low < under ? nameWide : widthOf(words, size)) / 2 + 3;
    const onGrip = grips && low < grab + 5 && high > grab - 1 && b.w - 7 - wide < b.w / 2 + (w ? 11 : 17) + 2;
    const onMark = low + 2 < y + 2 && high - 2 > y;
    return onWords || onGrip || onMark || low < 3 || high > b.h - 3;
  };
  // Beside its line, else over the edge of the fill, under the grip or over the
  // words; on the edge itself only where nothing else is free.
  const places = [y - 17, y + 3, edge + 3, grab - 17, floor + 2].filter((low) => !clash(low));
  const place = places.find((low) => !(low + 2 < edge && low + 12 > edge)) ?? places[0];
  const cls = s.act > 0 ? "on" : s.act < 0 ? "on cold" : "";
  return {
    cls: `${cls}${s.gone ? " gone" : ""}`,
    body: html`<div class="fl" style=${`height:${edge.toFixed(1)}px`}>${grips ? html`<i class="grip" style=${`top:${(edge - grab - 4).toFixed(1)}px`}></i>` : nothing}</div>${now === undefined ? nothing : html`<div class=${`mk${y < floor ? " tick" : ""}`} style=${`bottom:${y.toFixed(1)}px`}></div>${place === undefined ? nothing : html`<span class="mt" style=${`bottom:${place.toFixed(1)}px`}>${label}</span>`}`}<div class="foot"></div><div class="pad" style="padding-left:6px;padding-right:6px"><div class="end" style="text-align:center"><div class="val ink" style=${`font-size:${size.toFixed(1)}px`}>${words}</div>${line(t.name, b.w - 12, { size: nameSize(b), cls: "nm ink", style: "margin-top:3px" })}</div></div>`,
  };
};

// ── plus and minus ───────────────────────────────────────────────────────

const heatsteps: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = readHeat(t);
  const p = w ? 6 : 9;
  const words = said(s);
  const now = room(s);
  const key = (icon: string) => html`<div class="rb">${t.symbol(icon, w ? 15 : 20)}</div>`;
  const size = Math.min(w ? 20 : 25, (b.w - 2 * p) / widthOf(words, 1));
  return {
    cls: s.gone ? "gone" : "",
    body: html`<div class="pad" style=${`padding:${p}px;gap:${w ? 3 : 7}px;text-align:center`}>${key("plus")}<div><div class="val" style=${`font-size:${size.toFixed(1)}px;color:${s.act > 0 ? HEAT : s.act < 0 ? COOL : "#fff"}`}>${words}</div>${now === undefined ? nothing : html`<div class="sub">${now} now</div>`}</div>${key("minus")}</div>`,
  };
};

// ── the temperatures you use ─────────────────────────────────────────────

const PRESET_ICONS: readonly (readonly [RegExp, string])[] = [
  [/away|leav|vacation|holiday/, "figure.walk.departure"], [/sleep|night/, "moon.fill"], [/home|day/, "house.fill"], [/eco|sav/, "leaf.fill"], [/comfort|relax/, "sofa.fill"], [/boost|warm|heat/, "flame.fill"], [/activ|sport/, "figure.walk"],
];
const presetIcon = (name: string) => PRESET_ICONS.find(([word]) => word.test(name.toLowerCase()))?.[1] ?? "thermometer.medium";

/** Home, Sleep and Away where nobody set their own, in °F and in °C: others
 * where it cools, or Away would cool an empty house to 60. The app has the
 * same (`LiveHeatPresets`). */
const USUAL = { heat: [[70, 21], [65, 18], [60, 16]], cool: [[74, 23], [72, 22], [82, 28]] } as const;

/** Whether the target in use is the one it cools to. One that is off wakes in
 * the mode it had last, which a still does not know: undefined where that may
 * be either. */
function coolsNow(entity: LiveEntity | undefined, s: Heat): boolean | undefined {
  if (s.mode === "Off") return !s.modes.includes("Cool") ? false : s.modes.includes("Heat") ? undefined : true;
  const [low, high] = [numberOf(entity, "target_temp_low"), numberOf(entity, "target_temp_high")];
  // Two targets at once: the one the room is at, past or nearer to.
  if (s.mode === "Auto" && low !== undefined && high !== undefined) return s.now !== undefined && s.now - low > high - s.now;
  return s.mode === "Cool" || s.act < 0;
}

interface Preset { name: string; degrees?: string; on: boolean }
/** The buttons: the thermostat's own presets, or temperatures with a name. */
export function presetsOf(t: Pick<LiveDraw, "face" | "option" | "entity" | "sample">, s: Heat): Preset[] {
  if (!t.sample && t.option("use") === "presets") {
    const now = textOf(t.entity, "preset_mode");
    const own = listOf(t.entity, "preset_modes").filter((one) => one.toLowerCase() !== "none").slice(0, 4);
    if (own.length > 0) return own.map((one) => ({ name: choiceWords(one), on: !s.gone && one === now }));
  }
  const temps = t.option("temps");
  const usual = String(temps) === String(liveOption(t.face, "temps")?.default);
  const cools = t.sample ? false : coolsNow(t.entity, s);
  const each = USUAL[cools === true ? "cool" : "heat"];
  return marksOf(temps, 4).map((one, i) => {
    // The thermostat takes none outside its own ends.
    const value = usual ? clamp(each[i]?.[!t.sample && inCelsius(t.entity) ? 1 : 0] ?? one.value, s.low, s.high) : one.value;
    return { name: one.name, ...(usual && cools === undefined ? {} : { degrees: `${digits(value)}°` }), on: s.target === value };
  });
}

const heatpresets: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = readHeat(t);
  const px = b.w - (w ? 20 : 24);
  const small = w && b.h < 70;
  const list = presetsOf(t, s);
  const gap = w ? 5 : 7;
  const each = (px - (list.length - 1) * gap) / Math.max(1, list.length) - 6;
  const full = (one: Preset) => (w || one.degrees === undefined ? one.name : `${one.name} ${one.degrees}`);
  // Symbols on all or on none, and the numbers go before a name is cut.
  const icons = !w && list.every((one) => widthOf(full(one), 13) <= each - 24);
  const numbers = icons || list.every((one) => widthOf(full(one), 13) * 0.82 <= each);
  const keys: Key[] = list.map((one) => ({ name: numbers ? full(one) : one.name, cls: one.on ? "o" : "", icon: icons ? t.symbol(presetIcon(one.name), 17) : undefined }));
  const now = room(s);
  const free = px - Math.min(widthOf(t.name, nameSize(b)), px * 0.6) - 8;
  const words = now === undefined ? doing(s).replace(/^./, (c) => c.toUpperCase()) : fits(free, subSize(b), `${now} now, ${doing(s)}`, `${now} now`, now);
  return {
    cls: s.gone ? "gone" : "",
    body: html`<div class="pad" style=${`padding:${w ? (small ? "5px 10px" : "8px 10px") : "12px"}`}><div class="row">${line(t.name, px - widthOf(words, subSize(b)) - 8, { size: nameSize(b), cls: "nm sp" })}<div class="sub" style="flex:none">${words}</div></div>${keyRow(keys, px, { gap, size: w ? 12 : 13, high: w ? (small ? 30 : 34) : 40 })}</div>`,
  };
};

// ── every room ───────────────────────────────────────────────────────────

const ROOMS_SAMPLE: readonly (readonly [string, Heat])[] = ([["Living Room", 67, 70], ["Bedroom", 65, 65], ["Office", 63, 60], ["Bathroom", 68, 72]] as const).map(([name, now, to]) => [name, { ...SAMPLE, now, target: to, act: to > now ? 1 : 0 }]);

const heatrooms: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const name = (one: LiveEntity) => (textOf(one, "friendly_name") === undefined ? t.roomOf(one) ?? "Offline" : t.nameOf(one).replace(/\s+(thermostat|climate|heating)$/i, ""));
  const all = t.sample ? ROOMS_SAMPLE : t.role("rooms").map((one) => [name(one), heatOf(one)] as const);
  if (all.length === 0) return { cls: "gone", body: html`<div class="pad"><div class="end">${line(t.name, b.w - 28, { size: nameSize(b) })}<div class="sub">No thermostats</div></div></div>` };
  const H = b.h - (w ? 6 : 10);
  const least = w ? 33 : 36;
  const more = w ? 17 : 20;
  // The last line says how many more there are than fit.
  const n = all.length * least <= H ? all.length : Math.max(1, Math.floor((H - more) / least));
  // "21.5°" needs a wider place on a watch.
  const wide = !w ? 38 : all.slice(0, n).some(([, s]) => !s.gone && said(s).length > 3) ? 35 : 31;
  const px = b.w - (w ? 18 + 34 * 2 + wide + 13 : 24 + 16 + 40 * 2 + 40 + 24);
  const row = ([called, s]: readonly [string, Heat]): TemplateResult => {
    const now = room(s);
    const beside = s.gone ? "Offline" : now === undefined ? "" : `${now} now`;
    const short = !w || widthOf(called, 13) <= px ? called : called.replace(/\s+room$/i, "");
    const tells = beside !== "" && called !== "Offline" && widthOf(short, nameSize(b)) + 8 + widthOf(beside, subSize(b)) <= px;
    const words = said(s);
    return html`<div class=${`rw${s.gone ? " out" : ""}`}>${w ? nothing : html`<i class=${`dt${s.act > 0 ? " h" : s.act < 0 ? " k" : ""}`}></i>`}<div class="row sp" style="gap:8px;align-items:baseline">${(w ? lines : line)(short, tells ? px - 8 - widthOf(beside, subSize(b)) : px, { size: nameSize(b) })}${tells ? html`<div class="sub">${beside}</div>` : nothing}</div>${s.gone ? tells || called === "Offline" ? nothing : html`<div class="sub">Offline</div>` : html`<div class=${`sb${s.mode === "Off" ? " no" : ""}`}>${t.symbol("minus", 14)}</div><div class="tt" style=${`width:${wide}px;font-size:${Math.min(w ? 15 : 17, wide / widthOf(words, 1)).toFixed(1)}px`}>${words}</div><div class="sb">${t.symbol("plus", 14)}</div>`}</div>`;
  };
  return { body: html`<div class="pad" style=${`padding:${w ? "3px 7px 3px 11px" : "5px 10px 5px 14px"}`}>${all.slice(0, n).map(row)}${n < all.length ? html`<div class="rw mr" style=${`height:${more}px`}><div class="sub">${all.length - n} more</div></div>` : nothing}</div>` };
};

// ── the day ──────────────────────────────────────────────────────────────

/** How far the room is from now, each hour of the last day, in °F, and the
 * steps of the target that led there: a plain day at home. */
const DAY = [-2, -2, -2.4, -2.5, -2, -0.5, 1.5, 2.6, 3, 2.4, 1.6, 1, 0.8, 0.6, 0.4, 0.8, 1.6, 2.4, 3, 3.2, 2.8, 1, 0];
const STEPS: readonly (readonly [from: number, to: number, v: number])[] = [[0, 5, -5], [5, 9, 0], [9, 16, -3], [16, 24, 0]];
const NOW = 21.7;

/** What it is up to, as far as the thermostat says. */
export function dayWords(s: Heat, sample: boolean): string {
  if (s.gone) return "Offline";
  if (s.target === undefined) return s.mode;
  if (sample) return `Heating to ${target(s, s.target)}, warm in 25 min`;
  return `${s.act > 0 ? "Heating to" : s.act < 0 ? "Cooling to" : "Set to"} ${target(s, s.target)}`;
}

const heatday: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = readHeat(t);
  const pad = w ? 10 : 14;
  const now = room(s);
  const value = s.gone ? "" : now ?? "";
  const size = Math.min(w ? 20 : 25, (b.w * 0.36) / (widthOf(value, 1) || 1));
  const px = b.w - 2 * pad - widthOf(value, size) - 8;
  const words = dayWords(s, t.sample);
  const head = html`<div class="pad"><div class="row" style="align-items:flex-start"><div class="col sp">${line(t.name, px, { size: nameSize(b) })}${line(fits(px, subSize(b), words, words.split(",")[0]!), px, { size: subSize(b), cls: "sub" })}</div><div class="val" style=${`font-size:${size.toFixed(1)}px`}>${value}</div></div></div>`;
  if (s.now === undefined || s.gone) return { cls: s.gone ? "gone" : "", body: head };
  const scale = inCelsius(t.entity) ? 0.55 : 1;
  const room24 = (h: number) => { const at = (h / NOW) * (DAY.length - 1); const i = Math.min(DAY.length - 2, Math.floor(at)); return s.now! + scale * (DAY[i]! + (DAY[i + 1]! - DAY[i]!) * (at - i)); };
  const goal = s.target;
  const steps = goal === undefined ? [] : STEPS.map(([from, to, v]) => [from, to, goal + v * scale] as const);
  const all = [...DAY.map((v) => s.now! + v * scale), ...steps.map((one) => one[2])];
  const low = Math.min(...all);
  const high = Math.max(...all);
  const top = Math.max(b.h * 0.39, w ? 42 : 53);
  const bottom = b.h * 0.86;
  const y = (v: number) => bottom - ((v - low) / Math.max(1, high - low)) * (bottom - top);
  const x = (h: number) => (h / 24) * b.w;
  let d = "";
  for (let h = 0; h < NOW; h += 0.35) d += `${h > 0 ? "L" : "M"}${x(h).toFixed(1)} ${y(room24(h)).toFixed(1)}`;
  d += `L${x(NOW).toFixed(1)} ${y(s.now).toFixed(1)}`;
  const dots = steps.map(([from, to, v]) => `${from > 0 ? "L" : "M"}${x(from).toFixed(1)} ${y(v).toFixed(1)}H${x(to).toFixed(1)}`).join("");
  const c = x(NOW).toFixed(1);
  const from = Math.max(b.h * 0.3, w ? 32 : 43).toFixed(1);
  const ink = s.act < 0 ? COOL : "#ff9a52";
  const deep = s.act < 0 ? "#2f9bff" : "#ff8a3d";
  const id = `hday-${w ? "w" : "p"}-${s.act < 0 ? "c" : "h"}`;
  return {
    body: html`${art(`<svg class="art" viewBox="0 0 ${b.w.toFixed(1)} ${b.h.toFixed(1)}" aria-hidden="true"><defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${deep}" stop-opacity=".5"/><stop offset="1" stop-color="${deep}" stop-opacity="0"/></linearGradient></defs><path d="${d}V${b.h.toFixed(1)}H0z" fill="url(#${id})"/>${dots === "" ? "" : `<path d="${dots}" fill="none" stroke="#fff" stroke-opacity=".42" stroke-width="1.6" stroke-dasharray="4 4"/>`}<path d="${d}" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/><path d="M${c} ${from}V${b.h.toFixed(1)}" stroke="#fff" stroke-opacity=".3"/><circle cx="${c}" cy="${y(s.now).toFixed(1)}" r="${w ? 4 : 5}" fill="#fff"/></svg>`)}${head}`,
  };
};

// ── a fan's speeds ───────────────────────────────────────────────────────

/** Off and each speed, as percent: a button for every one of four or fewer,
 * else three on the fan's own steps. */
export function speedsOf(fan: LiveEntity | undefined, wide = true): { name: string; words: string; v: number }[] {
  const step = numberOf(fan, "percentage_step") ?? 100 / 3;
  const count = Math.max(1, Math.round(100 / Math.max(1, step)));
  const off = { name: "Off", words: "Off", v: 0 };
  if (count === 1) return [off, { name: "On", words: "On", v: 100 }];
  if (count <= 4) return [off, ...Array.from({ length: count }, (_, i) => ({ name: String(i + 1), words: `Speed ${i + 1}`, v: ((i + 1) * 100) / count }))];
  const near = (v: number) => clamp(Math.round(v / step) * step, step, 100);
  return [off, { name: "Low", words: "Low", v: near(33) }, { name: wide ? "Medium" : "Med", words: "Medium", v: near(66) }, { name: "High", words: "High", v: 100 }];
}

const fanspeeds: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const e = t.entity;
  const gone = !t.sample && isGone(e);
  const on = t.sample || e?.state === "on";
  const v = !on ? 0 : t.sample ? 66 : numberOf(e, "percentage");
  // Under a name and a speed the buttons need this much; a lower tile has one line.
  const flat = b.h < (w ? 70 : 100);
  const pad = w ? (flat ? "5px 10px" : "6px 10px 7px") : flat ? "12px" : "14px";
  const px = b.w - (w ? 20 : flat ? 24 : 28);
  const gap = w ? 5 : b.w < 200 ? 5 : 7;
  const wide = (px - 3 * gap) / 4 - 6 >= widthOf("Medium", 12);
  const speeds = speedsOf(t.sample ? undefined : e, wide);
  const at = gone || v === undefined ? undefined : speeds.reduce((a, one) => (Math.abs(one.v - v) < Math.abs(a.v - v) && (v === 0) === (one.v === 0) ? one : a), v === 0 ? speeds[0]! : speeds[1]!);
  // One that goes by itself says its mode, one between two buttons its percent.
  const preset = textOf(e, "preset_mode");
  const off = at !== undefined && v !== undefined && speeds.at(-1)!.name === "High" && Math.abs(at.v - v) >= Math.max(1, (numberOf(e, "percentage_step") ?? 1) / 2);
  const words = gone ? "Offline" : off ? `${Math.round(v!)}%` : at?.words ?? (!on ? "Off" : preset === undefined || /^(none|off)$/i.test(preset) ? "On" : choiceWords(preset));
  const keys = speeds.map((one) => ({ name: one.name, cls: one !== at ? "" : one.v > 0 ? "c" : "o" }));
  const turn = html`<div style=${`color:${on ? "var(--c)" : "#ffffff70"}`}>${t.symbol(t.icon, flat ? (w ? 16 : 20) : w ? 20 : 27)}</div>`;
  const size = nameSize(b);
  const sub = subSize(b);
  const top = flat
    ? html`<div class="row">${turn}${line(t.name, px - (w ? 23 : 30) - widthOf(words, sub) - 10, { size, cls: "nm sp" })}<div class="sub" style="flex:none">${words}</div></div>`
    : html`<div class="row"><div class="col sp">${line(t.name, px - (w ? 27 : 37), { size })}<div class="sub">${words}</div></div>${turn}</div>`;
  return { vars: "--c:#35a4c9", cls: `${on ? "on" : ""}${gone ? " gone" : ""}`, body: html`<div class="pad" style=${`padding:${pad}`}>${top}${keyRow(keys, px, { gap, size: w ? 12 : 13, high: w ? 30 : 40 })}</div>` };
};

// ── a fan and its light ──────────────────────────────────────────────────

const fanlight: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const half = b.w / 2;
  const light = t.role("light")[0];
  const flat = w && b.h < 70;
  const z = w ? (flat ? 17 : 22) : 32;
  const side = (icon: string, color: string, on: boolean, words: string) => html`<div class=${`hf${on ? " o" : ""}`} style=${`--h:${color}${flat ? ";padding-bottom:17px;gap:1px" : ""}`}><div style=${on ? "" : "opacity:.55"}>${t.symbol(icon, z)}</div>${line(words, half - (w ? 7 : 12), { size: nameSize(b) })}</div>`;
  const state = (one: LiveEntity | undefined, percent: number | undefined) => (isGone(one) ? "Offline" : one!.state !== "on" ? "Off" : percent === undefined ? "On" : `${Math.round(percent)}%`);
  const bright = numberOf(light, "brightness");
  const fan = t.sample ? side("fan.fill", "#35a4c9", true, "45%") : side("fan.fill", "#35a4c9", t.entity?.state === "on", state(t.entity, numberOf(t.entity, "percentage")));
  // A wired light is on no device of the fan's: the person picks it.
  const lamp = t.sample ? side("lightbulb.fill", "#ffab3d", true, "60%") : side("lightbulb.fill", "#ffab3d", light?.state === "on", light === undefined ? "No light" : state(light, bright === undefined ? undefined : Math.max(1, bright / 2.55)));
  return { cls: !t.sample && isGone(t.entity) ? "gone" : "", body: html`${fan}${lamp}${line(t.name, b.w - 16, { size: nameSize(b), cls: "nm bn ink" })}` };
};

export const heatingFamily: LiveFamily = {
  stills: { heatpull, heatsteps, heatpresets, heatrooms, heatday, fanspeeds, fanlight },
  styles: `
.k-heatpull .fl{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(#7d8594,#4a505c)}.k-heatpull.on .fl{background:linear-gradient(#ff8a3d,#c2412a)}.k-heatpull.cold .fl{background:linear-gradient(#2f9bff,#2458b8)}
.k-heatpull .mk{position:absolute;left:0;right:0;border-top:2px dashed #ffffffb0}.k-heatpull .mk.tick{left:auto;width:12px}.k-heatpull .mt{position:absolute;right:7px;font-size:12px;line-height:14px;font-weight:600;color:#ffffffe0;text-shadow:0 1px 3px #0009;white-space:nowrap}
.k-heatpull .foot{position:absolute;left:0;right:0;bottom:0;height:64px;background:linear-gradient(transparent,#000000a8)}.wx .k-heatpull .foot{height:44px}
.k-heatsteps .rb{flex:1;min-height:0;border-radius:14px;background:#ffffff1c;display:grid;place-items:center}
.k-heatrooms .rw{flex:1;min-height:0;display:flex;align-items:center;gap:8px}.k-heatrooms .rw+.rw{border-top:1px solid #ffffff14}.k-heatrooms .rw.mr{flex:none;justify-content:center}.k-heatrooms .rw.out>.row{opacity:.6}.k-heatrooms .rw .row .sub{flex:none}
.k-heatrooms .dt{width:8px;height:8px;border-radius:50%;background:#ffffff30;flex:none}.k-heatrooms .dt.h{background:#ff7a3d;box-shadow:0 0 8px #ff7a3d}.k-heatrooms .dt.k{background:#2f9bff;box-shadow:0 0 8px #2f9bff}
.k-heatrooms .sb.no{opacity:.35}.k-heatrooms .sb{width:40px;height:32px;border-radius:16px;background:#ffffff1c;display:grid;place-items:center;flex:none}.k-heatrooms .tt{text-align:center;font-size:17px;font-weight:600;white-space:nowrap;flex:none}.wx .k-heatrooms .rw{gap:4px}.wx .k-heatrooms .sb{width:34px;height:30px}
.k-heatday .art{position:absolute;inset:0;width:100%;height:100%;display:block}
.k-fanlight .hf{position:absolute;top:0;bottom:0;left:0;width:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;padding-bottom:26px}.wx .k-fanlight .hf{padding-bottom:18px;gap:3px}.k-fanlight .hf+.hf{left:50%;box-shadow:-1.5px 0 0 #0006}.k-fanlight .hf.o{background:linear-gradient(color-mix(in srgb,var(--h) 78%,#000),color-mix(in srgb,var(--h) 48%,#000))}.k-fanlight .bn{position:absolute;left:8px;right:8px;bottom:11px;text-align:center}.wx .k-fanlight .bn{bottom:5px}
${keyStyles("heatpresets", "fanspeeds")}`,
};
