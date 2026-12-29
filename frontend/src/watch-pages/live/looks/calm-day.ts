// The stills of your weight, a count that fills the tile, and the air. The app's
// are `LiveWeightNow.swift`, `LiveFillUp.swift` and `LiveAirNow.swift`.

import { art, textOf } from "../art.js";
import type { LiveEntity } from "../../live-tiles.js";
import type { LivePlain } from "../dress/plain.js";
import { type LiveStill, fillColor, numberOf } from "../kit.js";
import { tileKind } from "../../model.js";
import { digits } from "../words.js";
import { jarOf } from "./any-numbers.js";
import { type LiveBox, type LiveDraw, REST, type TemplateResult, artId, big, clamp, dot, edgeOf, f, firstFit, given, ground, html, isGone, isStrip, isWide, liquid, mix, nameLine, nameSize, nothing, rnd, round, scene, smooth, subSize, times, underLine, word, wordsWidth } from "./calm-kit.js";
import { airOf, fanOf } from "./climate-air.js";
import { cut } from "./machines-kit.js";
import { ppmOf } from "./safety-air.js";

// ── weight ───────────────────────────────────────────────────────────────

/** A month of the mock, oldest first: a still does not read the history. */
const MONTH = [168.4, 168.8, 168.2, 168.6, 167.9, 168.3, 167.6, 168.1, 167.3, 167.8, 166.9, 167.1, 167.5, 166.8, 167.2, 166.3, 166.9, 166.6, 165.9, 166.4, 165.6, 166.1, 165.8, 165.2, 165.9, 164.8, 165.3, 164.4, 164.9, 164.2];

interface Weight { name: string; value: number | undefined; unit: string; hidden: boolean; said: string; past: boolean }
export function weightOf(t: LiveDraw): Weight {
  const good = t.sample || (t.card === true && isGone(t.entity)), own = isGone(t.entity) ? undefined : numberOf(t.entity), value = good ? 164.2 : own;
  const hidden = t.option("hide") === true && value !== undefined, past = (good || t.card === true) && !hidden;
  return { name: given(t) || (t.sample ? "Weight" : t.name), value, unit: good ? "lb" : textOf(t.entity, "unit_of_measurement") ?? "", hidden, said: hidden ? "Tap to see it" : past && value !== undefined ? "Down 1.6 in a week" : "", past };
}

function weightDrawing(b: LiveBox, y0: number, y1: number, x1: number): string {
  const w = b.watch, id = artId("we"), low = Math.min(...MONTH), high = Math.max(...MONTH), n = MONTH.length - 1, y = (v: number) => y1 - ((v - low) / (high - low)) * (y1 - y0), x = (i: number) => (x1 * i) / n;
  const trend = MONTH.map((_, i) => { const near = MONTH.slice(Math.max(0, i - 3), i + 4); return near.reduce((a, c) => a + c, 0) / near.length; });
  const path = smooth(trend.map((v, i) => [x(i), y(v)] as const)), end = y(trend[n]!), color = "#ff9d8a";
  return `<defs><linearGradient id="${id}a" gradientUnits="userSpaceOnUse" x1="0" y1="${f(y0)}" x2="0" y2="${f(b.h)}"><stop stop-color="${color}" stop-opacity=".42"/><stop offset="1" stop-color="${color}" stop-opacity=".05"/></linearGradient><linearGradient id="${id}f" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${f(x1)}" y2="0"><stop offset=".72" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="0" width="${f(b.w)}" height="${f(b.h)}"><rect width="${f(b.w)}" height="${f(b.h)}" fill="url(#${id}f)"/></mask></defs><path d="${path}V${f(b.h)}H0z" fill="url(#${id}a)" mask="url(#${id}m)"/>${w ? "" : MONTH.slice(0, n).map((v, i) => `<circle cx="${f(x(i))}" cy="${f(y(v))}" r="1.7" fill="${color}" opacity=".55"/>`).join("")}<path d="${path}" fill="none" stroke="${color}" stroke-width="${w ? 2.4 : 3}" stroke-linecap="round" stroke-linejoin="round"/>${dot(x1, end, w ? 3.6 : 4.8, color)}`;
}

export const weight: LiveStill = (t) => {
  const b = t.box, w = b.watch, s = weightOf(t), wide = isWide(b), strip = isStrip(b), edge = edgeOf(b), px = b.w - 2 * edge;
  const vars = `--c:${t.face.color};${ground(s.value === undefined ? REST : [[0, "#452c36"], [1, "#241a20"]])}`, short = s.said.replace(" in a week", "");
  const number = (size: number, room: number) => s.hidden ? word("Hidden", room, size * 0.72, "opacity:.8") : s.value === undefined ? word(w && !wide ? "No weight" : "No weight yet", room, Math.min(size * 0.6, w ? (strip ? 15 : wide ? 19 : 15) : 26), "opacity:.75") : big([[s.value.toFixed(1), s.unit]], Math.min(size, (size * room) / Math.max(1, wordsWidth(s.value.toFixed(1), size) * 0.9 + wordsWidth(s.unit, size * 0.44))), "", 0.44);
  if (strip) {
    const wideNumber = s.hidden || s.value === undefined ? (w ? 100 : 118) : wordsWidth(s.value.toFixed(1), w ? 24 : 32) + wordsWidth(s.unit, w ? 11 : 14), left = px - wideNumber - 8;
    return { vars, body: html`<div class="pad r row" style=${`flex-direction:row;padding:0 ${edge}px;gap:8px`}><div class="col sp">${nameLine(b, s.name, left)}${underLine(b, firstFit(left, subSize(b), s.said, short), left)}</div>${number(w ? 24 : 32, wideNumber + 4)}</div>` };
  }
  const size = wide ? Math.min(w ? 44 : 76, Math.max(w ? 34 : 46, b.h * 0.36)) : w ? 25 : 36, top = edge + (w ? 16 : 18) + size + (w ? 5 : 8), named = wordsWidth(s.name, nameSize(b)), free = px - named - 6, beside = s.said !== "" && (wide || !w) ? [s.said, short].find((one) => wordsWidth(one, subSize(b)) <= free) ?? "" : "";
  return { vars, body: html`${s.past && s.value !== undefined ? scene(b, weightDrawing(b, top, Math.max(top + 6, b.h - (w ? 8 : 14)), b.w - (w ? 12 : 20))) : nothing}<div class="pad" style=${`padding:${edge - 3}px ${edge}px`}><div class="row" style=${`gap:6px;height:${w ? 16 : 18}px;justify-content:space-between`}>${nameLine(b, s.name, beside === "" ? px : named + 1)}${underLine(b, beside, free)}</div><div style=${`margin-top:${w ? 2 : 4}px`}>${number(size, px)}</div>${!wide && w && s.hidden ? underLine(b, short, px) : nothing}</div>` };
};

export function weightPlain(t: LiveDraw): LivePlain {
  const s = weightOf(t), low = Math.min(...MONTH), high = Math.max(...MONTH);
  return { kind: { is: "chart", values: s.past && s.value !== undefined ? MONTH.map((v) => (v - low) / (high - low)) : [], marks: [] }, icon: t.icon, name: s.name, value: s.hidden ? "\u2022\u2022\u2022" : s.value === undefined ? "?" : s.value.toFixed(1), unit: s.hidden || s.value === undefined || s.unit === "" ? "" : ` ${s.unit}`, line: s.value === undefined ? "No weight yet" : s.said, tone: s.value === undefined ? "rest" : "on", buttons: [], isGone: s.value === undefined };
}

// ── a count that fills the tile ──────────────────────────────────────────

export interface Fill { name: string; text: string; goal: number | undefined; share: number | undefined; known: boolean; missing: string }
export function fillOf(t: LiveDraw): Fill {
  const jar = jarOf(t), e = t.entity, own = t.option("of"), counter = tileKind(e?.entity_id ?? "") === "counter", most = numberOf(e, counter ? "maximum" : "max");
  // Its own goal, else the most it goes to. With none it is a plain count.
  const goal = t.sample ? 8 : typeof own === "number" && own > 0 ? Math.max(2, Math.round(own)) : most !== undefined && most >= 2 && most <= 200 ? Math.round(most) : undefined, n = t.sample ? 5 : jar.gone ? undefined : jar.n;
  return { name: t.sample ? given(t) || "Water" : jar.name, text: n === undefined ? "" : digits(n, 2), goal, share: n === undefined || goal === undefined ? undefined : clamp(n / goal, 0, 1), known: n !== undefined, missing: jar.gone ? (e?.state === "unknown" ? "Unknown" : "No answer") : "Not loaded" };
}

/** Where the words stand, so that the edge of the water goes through none of
 * them: the name from the top, the number from the foot. */
export function fillPlan(height: number, share: number | undefined, rest: number, high: number, digit: number, wave: number): { name: number; number: number } {
  if (share === undefined || share <= 0 || share >= 1) return { name: rest, number: rest };
  const level = height * share, edge = height - level, air = wave + 2;
  const name = edge > rest - air && edge < rest + high + air ? edge + air : rest, number = level > rest - air && level < rest + digit + air ? level + air + wave : rest;
  return { name, number: height - number - digit < name + high ? rest : number };
}

export const fill: LiveStill = (t) => {
  const b = t.box, w = b.watch, s = fillOf(t), wide = isWide(b), strip = isStrip(b), edge = w ? 10 : b.w < 130 ? 13 : 16, picked = t.color ?? t.face.color;
  const rgb = [1, 3, 5].map((i) => parseInt(picked.slice(i, i + 2), 16)) as unknown as readonly [number, number, number], tint = t.color === undefined ? t.face.color : hexOf(fillColor(rgb, 3)), id = artId("fi");
  const vars = `--c:${tint};${ground(s.known ? [[0, mix(tint, "#0d1320", 0.66)], [1, mix(tint, "#0a0f1a", 0.8)]] : REST)}`, plus = s.known && (strip ? wide : b.w >= 150);
  const number = (size: number) => html`<div class="cmb" style=${`font-size:${f(size)}px;height:${f(size * 0.72)}px;line-height:.72;letter-spacing:-.035em;gap:.12em`}><span>${s.text}</span>${s.goal === undefined ? nothing : html`<small style=${`margin:0;opacity:.92;font-size:${f(Math.max(w ? 12 : 14, Math.min(size * 0.38, 24)))}px`}>of ${s.goal}</small>`}</div>`;
  const wave = w ? 1.6 : 2.6, long = w ? 60 : 92, share = s.share ?? 0;
  if (strip) {
    // A bar at the foot: an upright edge would go through the name.
    const size = w ? 24 : 30, level = share <= 0 ? nothing : html`<div style=${`position:absolute;left:0;bottom:0;height:${w ? 5 : 7}px;width:${f(b.w * share)}px;background:${tint}`}></div>`;
    const taken = (s.known ? wordsWidth(s.text, size) + (s.goal === undefined ? 0 : wordsWidth(`of ${s.goal}`, w ? 12 : 14) + 6) : 80) + (plus ? (w ? 46 : 60) : 12);
    return { vars, body: html`${level}<div class="pad r row" style=${`flex-direction:row;gap:8px;padding:0 ${plus ? (w ? 7 : 10) : edge}px 0 ${edge}px`}><div class="col sp">${nameLine(b, s.name, b.w - edge - taken - 8)}</div>${s.known ? number(size) : underLine(b, s.missing, 90)}${plus ? round(t, "plus", w ? 30 : 36, tint, true, "margin-left:4px") : nothing}</div>` };
  }
  const size = wide ? Math.min(b.h * 0.46, w ? 48 : 92) : w ? 36 : b.w < 130 ? 42 : 54, room = b.w - 2 * edge - (plus ? (w ? 46 : 64) : 0), taken = wordsWidth(s.text, size) * 0.9 + (s.goal === undefined ? 0 : wordsWidth(`of ${s.goal}`, Math.max(w ? 12 : 14, Math.min(size * 0.38, 24))) + size * 0.12), own = size * Math.min(1, room / Math.max(1, taken));
  const plan = fillPlan(b.h, s.share, edge - 2, w ? 16 : 18, size * 0.72, w ? 2 : 4), body = liquid(b.w, b.h, share, 0, wave, long), back = share < 1 ? liquid(b.w, b.h, share, 0.4, wave, long) : "";
  const ticks = s.goal !== undefined && s.goal <= 12 && b.h / s.goal >= 9 ? times(s.goal - 1, (i) => { const at = i + 1, here = String(at) === s.text; return `<path d="M0 ${f(b.h * (1 - at / s.goal!))}h${here ? 10 : 5}" stroke="#fff" stroke-opacity="${here ? 0.9 : 0.35}" stroke-width="1.6" stroke-linecap="round"/>`; }).join("") : "";
  const water = s.share === undefined ? nothing : scene(b, `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${f(b.h * (1 - share))}" x2="0" y2="${f(b.h)}"><stop stop-color="${tint}"/><stop offset="1" stop-color="${mix(tint, "#06122b", 0.22)}"/></linearGradient></defs>${back === "" ? "" : `<path d="${back}" transform="translate(0 ${f(-wave * 1.4)})" fill="${tint}" opacity=".45"/>`}${body === "" ? "" : `<path d="${body}" fill="url(#${id})"/>`}${ticks}`);
  return { vars, body: html`${water}<div class="cml" style=${`left:${edge}px;top:${f(plan.name)}px`}>${nameLine(b, s.name, b.w - 2 * edge)}</div><div class="cml" style=${`left:${edge}px;bottom:${f(plan.number)}px`}>${s.known ? number(own) : word(s.missing, b.w - 2 * edge, w ? 15 : 22, "opacity:.75")}</div>${plus ? round(t, "plus", w ? 38 : wide ? 52 : 42, tint, true, `position:absolute;right:${w ? 9 : wide ? 16 : 12}px;bottom:${w ? 9 : wide ? 16 : 12}px`) : nothing}` };
};
const hexOf = (css: string): string => `#${(css.match(/\d+/g) ?? ["47", "140", "240"]).slice(0, 3).map((one) => Number(one).toString(16).padStart(2, "0")).join("")}`;

export function fillPlain(t: LiveDraw): LivePlain {
  const s = fillOf(t);
  return { kind: s.goal === undefined && s.known ? { is: "words" } : { is: "level", share: s.share }, icon: t.icon, name: s.name, value: s.known ? s.text : "?", unit: s.known && s.goal !== undefined ? ` of ${s.goal}` : "", line: s.known ? "" : s.missing, tone: !s.known || Number(s.text) <= 0 ? "rest" : s.share === 1 ? "good" : "on", buttons: s.known ? [{ id: "add", icon: "plus" }] : [], isGone: !s.known };
}

// ── the air ──────────────────────────────────────────────────────────────

const AIRS = [["#14695a", "#0d3436", "#5cebb9"], ["#5b6130", "#2b2f1b", "#e3e58a"], ["#855a2a", "#3b2816", "#ffd39a"], ["#94331f", "#451812", "#ffb59e"]] as const;
const PLAIN_AIR = ["#2a5568", "#16303d", "#9ed8ee"] as const;
const AIR_WORDS = ["Clean", "Fair", "Hazy", "Bad"] as const;

export interface AirNow { name: string; level: number | undefined; haze: number; number: string; kind: string; word: string; fan: boolean; on: boolean; gone: boolean; note: string }
/** A carbon monoxide or gas alarm: whether the air is safe, by the canary's
 * rules. */
function alarmNow(t: LiveDraw, own: LiveEntity): AirNow {
  const isNumber = tileKind(own.entity_id) === "sensor", gas = textOf(own, "device_class") === "gas", gone = isGone(own), on = !isNumber && own.state === "on", ppm = gone ? undefined : ppmOf(isNumber ? own : t.role("level")[0]), w = t.box.watch;
  const all = { name: given(t) || t.name, haze: 0, number: ppm === undefined || (gas && on) ? "" : digits(ppm, 0), kind: "ppm", fan: false, on: false, gone };
  if (gone || (isNumber && ppm === undefined)) return { ...all, level: undefined, word: own.state === "unavailable" ? "No answer" : "Not sure", note: "", gone: true };
  if (on || (ppm !== undefined && ppm >= (Number(t.option("high")) || 30))) return { ...all, level: 3, word: w ? "Go out" : "Go outside", note: gas ? "Gas" : "Carbon monoxide" };
  if (ppm !== undefined && ppm > 9) return { ...all, level: 2, word: "Careful", note: "Air the room" };
  return { ...all, level: 0, word: "Safe", note: gas ? "No gas found" : "No CO found" };
}
const airLine = (s: AirNow): string => [s.number === "" ? "" : `${s.number} ${s.kind}`, s.note].filter((one) => one !== "").join(", ");

export function airNow(t: LiveDraw): AirNow {
  if (!t.sample && t.entity !== undefined && (tileKind(t.entity.entity_id) === "binary_sensor" || textOf(t.entity, "device_class") === "carbon_monoxide")) return alarmNow(t, t.entity);
  const isFan = t.sample || tileKind(t.entity?.entity_id ?? "") === "fan", gone = !t.sample && isGone(t.entity), air = t.sample ? { kind: "PM2.5" as const, value: 7, dust: 7 } : airOf(isFan ? t.role("air")[0] : t.entity), fan = t.sample ? { on: true, v: 40 } : fanOf(t.entity);
  const level = air === undefined ? undefined : air.dust < 12 ? 0 : air.dust < 35 ? 1 : air.dust < 55 ? 2 : 3, on = isFan && !gone && fan.on;
  return {
    name: given(t) || (t.sample ? "Bedroom air" : air === undefined ? t.name : cut(t.name, [air.kind.toLowerCase()])), level: gone ? undefined : level, haze: air === undefined ? 0 : clamp((air.dust - 4) / 62, 0, 1), number: gone || air === undefined ? "" : digits(air.value, air.value < 10 ? 1 : 0), kind: air?.kind ?? "",
    word: gone ? "No answer" : level !== undefined ? AIR_WORDS[level]! : !on ? "Off" : fan.v !== undefined ? `${fan.v}%` : "On", fan: isFan, on, gone, note: "",
  };
}

/** The panel's symbols have no fan of three blades. */
const blades = (size: number): TemplateResult => art(`<svg viewBox="-12 -12 24 24" width="${f(size)}" height="${f(size)}" aria-hidden="true"><g fill="currentColor">${[0, 120, 240].map((turn) => `<path transform="rotate(${turn})" d="M-1.200 -2.600C-4.600 -5 -4.600 -11.400 .6 -11.400 5.400 -11.400 5.600 -6.800 1.800 -2.400z"/>`).join("")}<circle r="1.900"/></g></svg>`);

export const airnow: LiveStill = (t) => {
  const b = t.box, w = b.watch, s = airNow(t), wide = isWide(b), strip = isStrip(b), edge = edgeOf(b), look = s.gone ? undefined : s.level !== undefined ? AIRS[s.level] : s.on ? PLAIN_AIR : undefined;
  const vars = `--c:${look?.[2] ?? "#8a8d96"};${look === undefined ? ground(REST, 150) : ground([[0, look[0]], [1, look[1]]], 150, { color: look[2], strength: 0.24, x: 0.72, y: 0.4, wide: 0.6, high: 0.95 })}`;
  // Beside the words, never on them.
  const large = strip ? (w ? 23 : 30) : wide ? Math.min(w ? 46 : 80, b.h * 0.4) : w ? 28 : 40, reach = wordsWidth(s.word, large) + 8, beside = strip ? Math.max(wordsWidth(s.name, w ? 13 : 15), wordsWidth(airLine(s), 12.5)) + 10 : reach;
  const clear = Math.max(strip ? (wide ? 0.36 : 0.3) : wide ? (w ? 0.5 : 0.46) : w ? 0.76 : 0.62, (edge + beside) / b.w), until = strip ? 1 - (reach + (s.fan ? (w ? 49 : 58) : edge)) / b.w : 1, high = wide || strip ? 0.04 : (w ? 25 : 34) / b.h;
  const dust = look === undefined || s.level === undefined || until - clear <= 0.1 ? nothing : scene(b, times(Math.round(s.haze * (wide ? 110 : 60)), (i) => { const way = rnd(i + 1); return `<circle cx="${f(b.w * (clear + way * (until - clear)))}" cy="${f(b.h * (high + (0.96 - high) * rnd(i + 202)))}" r="${f([0.8, 1.1, 1.5, 2.1][i % 4]! * (w ? 0.8 : 1))}" fill="${look[2]}" opacity="${f((0.3 + 0.6 * rnd(i + 60)) * Math.min(1, way * 4, (1 - way) * 6))}"/>`; }).join(""));
  const fan = (size: number, style = "") => html`<div class="cmr" style=${`width:${size}px;height:${size}px;${s.on ? `background:#fff;color:${look?.[0] ?? "#2a5568"}` : "background:#ffffff24"};${s.gone ? "opacity:.5;" : ""}${style}`}>${blades(size * 0.56)}</div>`, dim = s.gone ? "opacity:.75;" : "";
  if (strip) {
    const size = s.gone ? (w ? 15 : 20) : w ? 23 : 30, taken = wordsWidth(s.word, size) + (s.fan ? (w ? 42 : 54) : 6);
    return { vars, body: html`${dust}<div class="pad r row" style=${`flex-direction:row;gap:8px;padding:0 ${s.fan ? (w ? 7 : 10) : edge}px 0 ${edge}px`}><div class="col sp">${nameLine(b, s.name, b.w - 2 * edge - taken - 8)}${airLine(s) === "" || !wide ? nothing : underLine(b, airLine(s), b.w - 2 * edge - taken - 8)}</div><div class="cmw" style=${`font-size:${size}px;letter-spacing:-.03em;${dim}`}>${s.word}</div>${s.fan ? fan(w ? 30 : 36, "margin-left:4px") : nothing}</div>` };
  }
  const size = wide ? Math.min(w ? 46 : 80, b.h * 0.4) : w ? 28 : 40, px = b.w - 2 * edge, small = w ? (wide ? 15 : 13) : wide ? 20 : 17;
  return { vars, body: html`${dust}<div class="pad" style=${`padding:${w ? (wide ? 9 : 7) : 13}px ${edge}px`}>${nameLine(b, s.name, px - (s.fan && wide ? (w ? 36 : 48) : 0))}<div class="end">${word(s.word, px, s.gone ? Math.min(size * 0.62, w ? 20 : 30) : size, `line-height:.94;letter-spacing:-.035em;${dim}`)}${s.number === "" ? (s.note === "" ? nothing : underLine(b, s.note, px)) : html`<div class="row" style=${`gap:10px;margin-top:${w ? 1 : 3}px;align-items:baseline`}>${big([[s.number, s.kind]], small, "height:auto;line-height:1.2", Math.max(0.5, 12 / small))}${wide && !w && s.fan ? underLine(b, s.on ? "Fan on" : "Fan off", 90) : wide && !w && s.note !== "" ? underLine(b, s.note, 200) : nothing}</div>`}</div></div>${s.fan && (wide || (!w && !s.gone)) ? fan(w ? 32 : wide ? 46 : 38, `position:absolute;right:${w ? 8 : 12}px;${wide ? "top" : "bottom"}:${w ? 8 : 12}px`) : nothing}` };
};

export function airPlain(t: LiveDraw): LivePlain {
  const s = airNow(t), v = t.sample ? 40 : fanOf(t.entity).v, tones = ["good", "warm", "warm", "bad"] as const;
  const line = [airLine(s), s.fan && s.level !== undefined ? (s.on ? (v === undefined ? "Fan on" : `Fan at ${v}%`) : "Fan off") : ""].filter((one) => one !== "").join(", ");
  return { kind: s.fan ? { is: "level", share: s.gone ? undefined : s.on ? (v === undefined ? undefined : v / 100) : 0 } : { is: "words" }, icon: t.icon, name: s.name, value: s.gone ? "?" : s.word, unit: "", line: s.gone ? s.word : line, tone: s.level !== undefined ? tones[s.level]! : s.on ? "cool" : "rest", buttons: [], isGone: s.gone };
}
