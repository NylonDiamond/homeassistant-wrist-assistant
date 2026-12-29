// Water, what is as usual, and the servers: the wheel on the pipe, the bathtub,
// four dots on a line and a rack. Boards 16G, 16H, 16O and 16P of the mock.

import { html, nothing } from "lit";
import type { LiveEntity } from "../../live-tiles.js";
import { wordsOf } from "../art.js";
import type { LivePlain } from "../dress/plain.js";
import { type LiveDraw, type LiveStill, clamp, isGone, numberOf, rail } from "../kit.js";
import { AQ, GRID, NO_READING, amountOf, called, cls, f, foot, frameOf, isLow, lg, lowRow, names, nothingWords, numberOption, pastDays, pastOf, rg, said, slotsOf, sumOf, svg, todayOf } from "./power-kit.js";

// ── the water main ───────────────────────────────────────────────────────

const SPEEDS: Readonly<Record<string, readonly [long: string, short: string]>> = {
  "gal/min": ["gallons a minute", "gal/min"], gpm: ["gallons a minute", "gal/min"], "l/min": ["liters a minute", "L/min"], "l/h": ["liters an hour", "L/h"], "m³/h": ["m³ an hour", "m³/h"], "ft³/min": ["cubic feet a minute", "ft³/min"], "ml/s": ["mL a second", "mL/s"], "l/s": ["liters a second", "L/s"],
};
/** How many gallons a minute one of a unit is. */
const GALLONS: Readonly<Record<string, number>> = { "l/min": 0.2642, "l/h": 0.0044, "l/s": 15.85, "ml/s": 0.0159, "m³/h": 4.403, "m³/min": 264.2, "gal/h": 0.0167, "ft³/min": 7.48 };
/** Whether that much is water that runs: a drip is under 0.05 of a small unit,
 * and a small number of a large unit is a tap that is open. */
export const waterRuns = (flow: number, unit: string): boolean => flow > Math.min(0.05, 0.0125 / (GALLONS[unit.toLowerCase()] ?? 1));
interface Main { off: boolean; v: number; moving: string; flow: number | undefined; long: string; short: string }
function mainOf(t: LiveDraw): Main {
  if (t.sample) return { off: false, v: 100, moving: "", flow: 1.8, long: SPEEDS["gal/min"]![0], short: "gal/min" };
  const e = t.entity;
  const state = String(e?.state ?? "");
  const place = numberOf(e, "current_position");
  const shut = state === "closed" || state === "off";
  const meter = t.role("flow")[0];
  const unit = String(meter?.attributes?.unit_of_measurement ?? "").trim();
  // A meter that only counts says nothing about now.
  const speed = SPEEDS[unit.toLowerCase()];
  return { off: isGone(e), v: isGone(e) ? 100 : place !== undefined ? clamp(place, 0, 100) : shut ? 0 : 100, moving: state === "opening" ? "Opening" : state === "closing" ? "Shutting" : "", flow: speed === undefined || isGone(meter) ? undefined : numberOf(meter), long: speed?.[0] ?? "", short: speed?.[1] ?? "" };
}

export const watermain: LiveStill = (t) => {
  const s = mainOf(t);
  const shut = s.v < 4;
  const runs = !s.off && !shut && waterRuns(s.flow ?? 0, s.short);
  const speed = amountOf(s.flow ?? 0);
  const name = called(t, "Water main");
  const either = [...names(t, "Water main"), "Water"];
  const slide = s.off ? nothing : rail(s.v / 100, `linear-gradient(90deg,#ffffff3a,${AQ})`);
  if (isLow(t)) return lowRow(t, "pipe.and.drop.fill", either, s.off ? NO_READING : s.moving || (shut ? "Off" : runs ? `${speed} ${s.short}` : s.v < 97 ? `${Math.round(s.v)}%` : "Open"), s.off, slide);
  const b = frameOf(t);
  const { W, H, w, id } = b;
  const R = Math.min(w ? 25 : 39, (H - (w ? 30 : 62)) / 2 - (w ? 2 : 4));
  const [cx, cy, ph] = [W / 2, (w ? 6 : 12) + R, R * 0.62];
  const pipe = `y="${f(cy - ph / 2)}" height="${f(ph)}"`;
  const flange = (x: number) => `<rect x="${f(x)}" y="${f(cy - ph / 2 - R * 0.13)}" width="${f(R * 0.2)}" height="${f(ph + R * 0.26)}" rx="2" fill="url(#${id}m)"/>${[-1, 1].map((side) => `<circle cx="${f(x + R * 0.1)}" cy="${f(cy + side * (ph / 2 + R * 0.02))}" r="${f(R * 0.05)}" fill="#2a2c31"/>`).join("")}`;
  const water = (x: number, wide: number) => `<rect x="${f(x)}" y="${f(cy - ph / 2 + 2)}" width="${f(wide)}" height="${f(ph - 4)}" fill="url(#${id}w)"/>${runs ? [-0.26, 0.02, 0.28].map((k, i) => `<path d="M${f(x)} ${f(cy + ph * k)}h${f(wide)}" stroke="#dff4ff" stroke-width="${w ? 1.2 : 1.8}" stroke-linecap="round" stroke-dasharray="${8 + i * 5} ${36 - i * 5}" stroke-dashoffset="${i * -13}" opacity=".75"/>`).join("") : ""}`;
  const [l, r] = [cx - R * 1.02, cx + R * 1.02];
  const spokes = [0, 72, 144, 216, 288].map((turn) => `<path d="M${f(-R * 0.075)} ${f(-R * 0.2)}L${f(-R * 0.055)} ${f(-R * 0.8)}H${f(R * 0.055)}L${f(R * 0.075)} ${f(-R * 0.2)}Z" transform="rotate(${turn})" fill="url(#${id}r)"/>`).join("");
  const title = s.off ? name : shut && s.moving === "" ? "Water is off" : s.v < 97 && s.moving === "" ? [`${name}, ${Math.round(s.v)}%`, `${Math.round(s.v)}% open`] : name;
  const sub = s.off ? NO_READING : s.moving !== "" ? s.moving : shut ? ["Turn the wheel to open", "Turn it to open"] : runs ? [`${speed} ${s.long}`, `${speed} ${s.short}`] : s.flow === undefined ? "Open" : ["Open, nothing is running", "Nothing is running"];
  const short = s.off ? NO_READING : s.moving !== "" ? s.moving : shut ? "Water off" : runs ? `${speed} ${s.short}` : "Water on";
  return { cls: cls(b, s.off), body: html`${svg(b, `<defs>${lg(id + "m", [[0, "#565a63"], [0.3, "#c3c8d1"], [0.55, "#8d929c"], [1, "#3a3d44"]])}${lg(id + "w", [[0, "#1c6fa8"], [0.35, "#4db4ea"], [1, "#125283"]])}${lg(id + "r", [[0, "#f0604c"], [1, "#a82a1d"]])}${lg(id + "q", [[0, "#ff8a72"], [0.5, "#d8412f"], [1, "#8c1f15"]], 'x2=".6" y2="1"')}${lg(id + "x", [[0, "#fff", 0.5], [0.3, "#fff", 0.06], [0.8, "#000", 0.1], [1, "#000", 0.42]])}</defs>
<rect x="-4" ${pipe} width="${f(W + 8)}" fill="#0b0d11"/>${s.off ? "" : water(0, cx)}${s.off || s.v <= 3 ? "" : water(cx, W - cx)}<rect x="-4" ${pipe} width="${f(W + 8)}" fill="url(#${id}x)" stroke="#ffffff40" stroke-width="1"/>
${flange(l - R * 0.2)}${flange(r)}<rect x="${f(l)}" y="${f(cy - ph / 2 - R * 0.02)}" width="${f(r - l)}" height="${f(ph + R * 0.04)}" fill="url(#${id}m)"/><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R * 0.52)}" fill="url(#${id}m)"/>
<circle cx="${f(cx)}" cy="${f(cy + R * 0.06)}" r="${f(R * 0.9)}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="${f(R * 0.2)}"/><g transform="translate(${f(cx)} ${f(cy)})"><g transform="rotate(${f((100 - s.v) * 2.7)})">${spokes}<circle r="${f(R * 0.26)}" fill="url(#${id}r)"/><circle r="${f(R * 0.88)}" fill="none" stroke="url(#${id}q)" stroke-width="${f(R * 0.2)}"/>${Array.from({ length: 10 }, (_, i) => `<circle cy="${f(-R * 0.98)}" r="${f(R * 0.055)}" transform="rotate(${i * 36 + 18})" fill="#c03525"/>`).join("")}<circle cy="${f(-R * 0.88)}" r="${f(R * 0.055)}" fill="#fff"/></g><circle r="${f(R * 0.12)}" fill="url(#${id}m)"/></g>`)}${slide}${foot(b, w ? short : title, w ? "" : sub, `padding-bottom:${s.off ? (w ? 9 : 13) : w ? 15 : 21}px`, "")}` };
};

// ── the bathtub ──────────────────────────────────────────────────────────

const AMOUNTS: Readonly<Record<string, readonly [long: string, short: string]>> = { gal: ["gallons", "gal"], l: ["liters", "L"], "m³": ["m³", "m³"], "ft³": ["cubic feet", "ft³"], ccf: ["CCF", "CCF"], ml: ["mL", "mL"] };
/** Today's water where the panel knows it, and what a usual day is: what the
 * person said, else the mean of the whole days before, from a week on. */
interface Tub { off: boolean; v: number | undefined; usual: number | undefined; long: string; short: string }
function tubOf(t: LiveDraw): Tub {
  if (t.sample) return { off: false, v: 64, usual: 90, long: "gallons", short: "gal" };
  const meters = t.entity === undefined ? t.role("water") : [t.entity];
  const [long, short] = AMOUNTS[String(meters[0]?.attributes?.unit_of_measurement ?? "").trim().toLowerCase()] ?? ["", ""];
  const known = meters.map((one) => todayOf(one)).filter((one) => one !== undefined);
  const v = sumOf(slotsOf(pastOf(t), meters.map((one) => one.entity_id))) ?? (known.length === 0 ? undefined : known.reduce((a, one) => a + one, 0));
  const whole = numberOption(t, "usual") !== undefined ? [] : (pastDays(t, meters.map((one) => one.entity_id), 31) ?? []).slice(0, -1).filter((one) => one !== undefined);
  const mean = whole.length < 7 ? 0 : whole.reduce((a, one) => a + one, 0) / whole.length;
  return { off: meters.length === 0 || meters.every(isGone), v, usual: numberOption(t, "usual") ?? (mean > 0 ? mean : undefined), long, short };
}

export const bathtub: LiveStill = (t) => {
  const s = tubOf(t);
  const much = amountOf;
  const name = called(t, "Water today");
  if (isLow(t)) return lowRow(t, "bathtub.fill", name, s.off ? NO_READING : s.v === undefined ? "Today" : `${much(s.v)} ${s.short}`.trim(), s.off);
  const b = frameOf(t);
  const { W, H, w, id } = b;
  const tw = Math.min(W - (w ? 16 : 30), w ? 100 : 170);
  const [x0, ty, by, wall] = [(W - tw) / 2, w ? 17 : 33, H - (w ? 34 : 63), w ? 3 : 5];
  const x1 = x0 + tw;
  const deep = by - ty;
  const knows = s.v !== undefined && s.usual !== undefined;
  // A little more is still a usual day, in any unit.
  const more = knows ? s.v! - s.usual! : 0;
  const over = more > 0 && more >= Math.min(0.5, s.usual! * 0.1);
  // Without a usual day it is half full and says nothing of it.
  const p = s.off || s.v === 0 ? 0 : knows ? clamp(s.v! / s.usual!, 0, 1) : 0.5;
  const tub = (q: number) => `M${f(x0 + q)} ${f(ty)}C${f(x0 + q + 2)} ${f(ty + deep * 0.62)} ${f(x0 + tw * 0.1 + q * 0.6)} ${f(by - q)} ${f(x0 + tw * 0.27)} ${f(by - q)}H${f(x1 - tw * 0.22)}C${f(x1 - tw * 0.07 - q * 0.6)} ${f(by - q)} ${f(x1 - q - 1)} ${f(ty + deep * 0.62)} ${f(x1 - q)} ${f(ty)}Z`;
  const side = Array.from({ length: 5 }, (_, n) => {
    const q = (n + 2) * 0.08;
    const a = 1 - q;
    return `L${f(x0 + 6 * a * a * q + 0.3 * a * q * q * tw + 0.27 * q * q * q * tw - (w ? 1 : 2))} ${f(ty + deep * (1.86 * a * a * q + 3 * a * q * q + q * q * q))}`;
  }).join("");
  const spill = `M${f(x0 + (w ? 13 : 24))} ${f(ty + (w ? 2 : 3))}Q${f(x0 + (w ? 10 : 18))} ${f(ty)} ${f(x0 + (w ? 5 : 9))} ${f(ty - (w ? 1 : 1.5))}Q${f(x0 - (w ? 2 : 3))} ${f(ty - 1)} ${f(x0 - (w ? 2 : 3))} ${f(ty + (w ? 4 : 7))}${side}V${f(by + (w ? 5 : 8))}`;
  const wl = by - wall - (deep - wall - (w ? 2 : 3)) * p;
  const small = w ? 0.62 : 1;
  const claw = (x: number, way: number) => `<path transform="translate(${f(x)} ${f(by - 2)}) scale(${way * small} ${small})" d="M-7-1C-9 5-5 7-9 12q5 3 9-1c1-4 2-6 5-10z" fill="url(#${id}b)"/>`;
  const wave = `M${f(x0 - 40)} 0${"q5-2.2 10 0t10 0".repeat(Math.ceil((tw + 90) / 20))}V${f(deep + 9)}H${f(x0 - 40)}Z`;
  const amount = s.v === undefined ? "" : much(s.v);
  const title = s.off ? NO_READING : s.v === undefined ? name : t.sample || t.own === undefined || t.entity !== undefined ? [`${amount} ${s.long} today`, `${amount} ${s.short} today`, `${amount} ${s.short}`] : [`${name}, ${amount} ${s.short}`, `${amount} ${s.short}`];
  const sub = s.off ? "" : over ? [`${much(s.v! - s.usual!)} more than usual`] : knows || s.v === undefined ? ["A full tub is a usual day", "Full is a usual day"] : ["A usual day is known after a week", "A usual day comes later"];
  return { cls: cls(b, s.off), body: html`${svg(b, `<defs>${lg(id + "e", [[0, "#ffffff"], [0.6, "#dfe4ec"], [1, "#9fa8b8"]])}${lg(id + "w", [[0, "#8fdcff"], [0.14, "#46b4ea"], [1, "#1a6ba8"]])}${lg(id + "b", [[0, "#e8c27a"], [1, "#8a6224"]])}${lg(id + "v", [[0, "#7fd2f8"], [1, "#3aa3dc"]], `gradientUnits="userSpaceOnUse" x2="0" y1="${f(ty)}" y2="${f(by)}"`)}${rg(id + "y", [[0, "#ffe777"], [1, "#f2b51d"]], 'cx=".4" cy=".3" r=".8"')}<clipPath id="${id}c"><path d="${tub(wall)}"/></clipPath></defs>
<g opacity="${s.off ? 0.45 : 1}"><ellipse cx="${f(W / 2)}" cy="${f(by + (w ? 6 : 9))}" rx="${f(tw * 0.44)}" ry="${w ? 2 : 3.5}" fill="#000" opacity=".35"/>${claw(x0 + tw * 0.25, 1)}${claw(x1 - tw * 0.22, -1)}
<path d="M${f(x1 - tw * 0.13)} ${f(ty)}V${f(ty - (w ? 9 : 19))}q0-${w ? 4 : 7}-${w ? 5 : 9}-${w ? 4 : 7}t-${w ? 5 : 9} ${w ? 5 : 9}v${w ? 2 : 4}" fill="none" stroke="url(#${id}b)" stroke-width="${w ? 3 : 5}" stroke-linecap="round"/>
<path d="${tub(0)}" fill="url(#${id}e)"/><path d="${tub(wall)}" fill="#1b2330"/><rect x="${f(x0 - (w ? 3 : 6))}" y="${f(ty - (w ? 2.5 : 4))}" width="${f(tw + (w ? 6 : 12))}" height="${w ? 5 : 8}" rx="${w ? 2.5 : 4}" fill="url(#${id}e)"/>
<g transform="translate(${f(x0 + tw * 0.34)} ${f(Math.min(wl, by - wall - (w ? 4 : 6)) + 1)}) scale(${small})"><path d="M-13-9C-15 2-6 5 2 5S16 2 15-7C11-4 8-5 5-7-1-10-8-6-13-9Z" fill="url(#${id}y)"/><circle cx="8" cy="-12" r="7.2" fill="url(#${id}y)"/><path d="M14.5-13.5q6 .5 6 2.5-3 2.6-7 1.2z" fill="#f0762b"/><circle cx="10.3" cy="-13.8" r="1.25" fill="#1c1c20"/><path d="M-6-4q4 5 9 0-2-3-9 0z" fill="#e09f12"/></g>
${p > 0 ? `<g clip-path="url(#${id}c)"><path transform="translate(0 ${f(wl)})" d="${wave}" fill="url(#${id}w)" opacity=".88"/></g>` : ""}${over ? `<ellipse cx="${f(x0 + tw * 0.12)}" cy="${f(by + (w ? 6 : 9))}" rx="${f(tw * 0.2)}" ry="${w ? 2.2 : 3.6}" fill="#3aa3dc"/><path d="${spill}" fill="none" stroke="url(#${id}v)" stroke-width="${w ? 5 : 9}" stroke-linecap="round" stroke-linejoin="round"/><path d="${spill}" fill="none" stroke="#dff4ff" stroke-opacity=".7" stroke-width="${w ? 1 : 1.6}" stroke-dasharray="9 23" stroke-linecap="round"/>` : ""}</g>`)}${w ? foot(b, s.off ? NO_READING : s.v === undefined ? [name, "Water today"] : `${amount} ${s.short}`, "", "", "") : foot(b, title, sub, "", "")}` };
};

// ── as usual ─────────────────────────────────────────────────────────────

interface Dot { key: string; icon: string; name: string; color: string; odd: number }
const DOTS: readonly Dot[] = [
  { key: "meter", icon: "bolt.fill", name: "Power", color: GRID, odd: 4 }, { key: "water", icon: "drop.fill", name: "Water", color: AQ, odd: 38 },
  { key: "gas", icon: "flame.fill", name: "Gas", color: "#ff8a3d", odd: -6 }, { key: "data", icon: "wifi", name: "Data", color: "#c58bff", odd: -8 },
];
/** A dot for each meter of the home. How far today is from a usual day is in
 * the history: with a home they rest on the line and nothing is said of them. */
/** Today of a role's meters beside a usual day by now, in percent; undefined
 * until there is one to compare with. `days`: how many it is made of. */
function besideUsual(t: LiveDraw, role: string): { odd: number | undefined; days: number } {
  const all = t.role(role).filter((one) => !isGone(one)).map((one) => t.answers.usual(one.entity_id));
  const known = all.filter((one) => one !== undefined);
  if (known.length === 0 || known.length < all.length) return { odd: undefined, days: 0 };
  const sum = (key: "today" | "byNow" | "day") => known.reduce((a, one) => a + one[key], 0);
  const days = Math.min(...known.map((one) => one.days));
  const byNow = sum("byNow");
  return { odd: days >= 3 && byNow > 0 && byNow >= sum("day") * 0.05 ? Math.round((sum("today") / byNow - 1) * 100) : undefined, days };
}

function dotsOf(t: LiveDraw): { off: boolean; dots: Dot[]; line: string; sub: string; short: string; low: string } {
  const all = t.sample ? DOTS : DOTS.filter((one) => t.role(one.key).length > 0);
  if (!t.sample && all.every((one) => t.role(one.key).every(isGone))) return { off: true, dots: (all.length > 0 ? all : DOTS).map((one) => ({ ...one, odd: 0 })), line: nothingWords(t), sub: "", short: nothingWords(t), low: NO_READING };
  // The words of the app (LiveOddOneOut.swift).
  if (!t.sample) {
    const held = all.map((one) => ({ one, ...besideUsual(t, one.key) }));
    const dots = held.map(({ one, odd }) => ({ ...one, odd: odd ?? 0 }));
    const least = numberOption(t, "odd") ?? 15;
    const long = (one: Dot) => `${one.name} is ${one.odd > 0 ? "up" : "down"} ${Math.abs(one.odd)}%`;
    const [first, second] = dots.filter((one) => one.odd !== 0 && Math.abs(one.odd) >= least).sort((a, b) => Math.abs(b.odd) - Math.abs(a.odd));
    if (first !== undefined) return { off: false, dots, line: long(first), sub: second !== undefined ? long(second) : dots.length > 1 ? "The rest is as usual" : "", short: `${first.name} ${first.odd < 0 ? "\u2212" : "+"}${Math.abs(first.odd)}%`, low: `${first.name} is ${first.odd > 0 ? "up" : "down"}` };
    if (held.some(({ odd }) => odd !== undefined)) return { off: false, dots, line: "A usual day", sub: "Nothing stands out", short: "Usual", low: "As usual" };
    return held.some(({ days }) => days >= 3) ? { off: false, dots, line: "Too early to say", sub: "", short: "Too early", low: "Too early" }
      : { off: false, dots, line: "Not known yet", sub: "It takes 3 days", short: "Not known", low: "Not known yet" };
  }
  return { off: false, dots: [...all], line: "Water is up 38%", sub: "The rest is as usual", short: "Water +38%", low: "Water is up" };
}

export const oddoneout: LiveStill = (t) => {
  const s = dotsOf(t);
  if (isLow(t)) return lowRow(t, "checkmark", names(t, "Today"), s.low, s.off);
  const b = frameOf(t);
  const { W, H, watch: w } = b;
  const wide = W > (w ? 150 : 260);
  const l = wide && !w ? 166 : 0;
  const [d, most, least] = [w ? 27 : 32, w ? 17 : 26, numberOption(t, "odd") ?? 15];
  const lift = (one: Dot) => (Math.abs(one.odd) >= least ? clamp(one.odd / 40, -1, 1) * most : 0);
  const lifts = [0, ...s.dots.map(lift)];
  const mid = (wide && !w ? H / 2 : (H - (w ? 22 : 38)) / 2 + (w ? 3 : 2)) + ((Math.max(...lifts) + Math.min(...lifts)) / 2) * (w ? 0.8 : 0.7);
  const [x0, x1] = [l + (w ? 10 : 14), W - (w ? 10 : 18)];
  const step = (x1 - x0) / s.dots.length;
  const place = (i: number) => f(x0 + step * (i + 0.5));
  return { cls: cls({ ...b, small: false }, s.off), body: html`${svg(b, `<path d="M${x0} ${f(mid)}H${f(x1)}" stroke="#ffffff4d" stroke-width="1.5" stroke-linecap="round"/>${s.dots.map((one, i) => (lift(one) === 0 ? "" : `<path d="M${place(i)} ${f(mid)}V${f(mid - lift(one))}" stroke="${one.color}" stroke-width="2"/><circle cx="${place(i)}" cy="${f(mid)}" r="2.5" fill="${one.color}"/>`)).join("")}`)}
    ${s.dots.map((one, i) => html`<div class="pwo" style=${`width:${d}px;height:${d}px;left:${place(i)}px;top:${f(mid - lift(one))}px;background:${lift(one) === 0 ? "#494b52" : one.color};color:${lift(one) === 0 ? "#ffffffc0" : "#fff"}`}>${t.symbol(one.icon, w ? 14 : 17)}</div>`)}
    ${wide && !w ? html`<div class="pad" style=${`width:${l}px;justify-content:center;gap:3px`}>${said("nm", s.line, l - 14, b)}${s.sub === "" ? nothing : said("sub", s.sub, l - 14, b)}</div>` : html`<div class="pad"><div class="end">${said("nm", W < 130 ? s.short : s.line, W - (w ? 20 : 28), b)}</div></div>`}` };
};

// ── the rack ─────────────────────────────────────────────────────────────

export interface Server { name: string; brief: string; load: number; heat: number | undefined; on: boolean; hot: boolean }
/** A server goes by its device: "Storage", not "Storage CPU Usage". */
const LOAD_WORDS = /\s*\b(cpu|processor|system|load|usage|use|utili[sz]ation|percent(age)?|total)\b/gi;
/** The heat of the same machine, by the start of its id. */
function heatOf(t: LiveDraw, load: LiveEntity): LiveEntity | undefined {
  const words = load.entity_id.replace(/^[a-z]+\./, "").split("_").filter((one) => !/^(cpu|processor|load|usage|use|utili[sz]ation|percent|percentage|total|system)$/.test(one));
  if (words.length === 0) return undefined;
  const start = `sensor.${words.join("_")}_`;
  const all = t.every("sensor").filter((one) => one.entity_id.startsWith(start) && one.attributes?.device_class === "temperature" && !isGone(one));
  return all.find((one) => /cpu|processor/.test(wordsOf(one))) ?? all[0];
}
export function serversOf(t: LiveDraw, fits: number): Server[] {
  if (t.sample) return ([["Home", 18, 115], ["Storage", 42, 124], ["Cameras", 71, 154], ["Media", 6, 102]] as const).map(([name, load, heat]) => ({ name, brief: name, load, heat, on: true, hot: heat >= 149 }));
  const all = t.role("servers").map((one) => {
    const meter = heatOf(t, one);
    const heat = numberOf(meter);
    const least = numberOption(t, "hot") ?? (meter?.attributes?.unit_of_measurement === "°C" ? 65 : 149);
    const full = t.nameOf(one);
    const name = full.replace(LOAD_WORDS, "").trim() || full;
    return { name, brief: name.replace(/\s+(server|computer|pc)$/i, ""), load: clamp(numberOf(one) ?? 0, 0, 100), heat, on: !isGone(one) && numberOf(one) !== undefined, hot: heat !== undefined && heat >= least };
  });
  // With more than there is room for the warm and the silent ones go first.
  return all.length <= fits ? all : all.sort((a, b) => Number(b.hot || !b.on) - Number(a.hot || !a.on) || a.name.localeCompare(b.name));
}
const rackWords = (all: readonly Server[]): string => {
  const off = all.filter((one) => !one.on).length;
  return all.length === 0 ? "No servers yet" : off === all.length ? NO_READING : off > 0 ? `${off} off` : "All running";
};

export const serverrack: LiveStill = (t) => {
  const b = frameOf(t);
  const { W, H, watch: w, id } = b;
  const room = Math.min(6, Math.floor((H - (w ? 8 : 14)) / (w ? 21 : 29)));
  const all = serversOf(t, room);
  if (isLow(t) || all.length === 0) return lowRow(t, "server.rack", names(t, "Servers"), rackWords(all), false);
  const list = all.slice(0, room);
  const mg = w ? 5 : 8;
  // A few of them keep the height of a rack unit.
  const h = Math.min((H - mg * 2) / list.length, w ? 34 : 46);
  const wide = W > (w ? 150 : 260);
  const [ear, tw, n] = [w ? 6 : 12, w ? 54 : 74, wide ? (w ? 12 : 20) : w ? 5 : 7];
  const r = W - mg;
  const nx = mg + ear + (w ? 13 : 18);
  const bx = nx + tw;
  const step = (r - ear - (wide ? (w ? 36 : 92) : w ? 0 : 4) - bx) / n;
  const top = (H - h * list.length) / 2;
  const rows = list.map((one, i) => {
    const y = top + i * h + 1;
    const high = h - 2;
    const cy = y + high / 2;
    const c = one.hot ? "#ffb13d" : "#4fe08a";
    const lit = one.on ? Math.max(1, Math.round((one.load / 100) * n)) : 0;
    const right = (x: number, words: string, color: string) => `<text x="${f(x)}" y="${f(cy + (w ? 4 : 4.5))}" text-anchor="end" font-size="${w ? 11.5 : 13}" font-weight="600" fill="${color}">${words}</text>`;
    return `<rect x="${mg}" y="${f(y)}" width="${f(r - mg)}" height="${f(high)}" rx="${w ? 2.5 : 4}" fill="url(#${id}f)"/><path d="M${mg + 2} ${f(y + 0.8)}H${f(r - 2)}" stroke="#fff" stroke-opacity=".28" stroke-width="1"/>${[mg + ear / 2, r - ear / 2].map((q) => `<circle cx="${f(q)}" cy="${f(cy)}" r="${w ? 1.5 : 2.6}" fill="#0c0d0f"/>${w ? "" : `<path d="M${f(q - 1.6)} ${f(cy - 1.6)}l3.2 3.2" stroke="#8a8f99" stroke-width=".9"/>`}`).join("")}<path d="M${mg + ear} ${f(y + 2)}v${f(high - 4)}M${f(r - ear)} ${f(y + 2)}v${f(high - 4)}" stroke="#000" stroke-opacity=".45" stroke-width="1"/>
${one.on ? `<circle cx="${f(mg + ear + (w ? 6 : 9))}" cy="${f(cy)}" r="${w ? 4.5 : 7}" fill="${c}" opacity=".22"/>` : ""}<circle cx="${f(mg + ear + (w ? 6 : 9))}" cy="${f(cy)}" r="${w ? 2.3 : 3.2}" fill="${one.on ? c : "#4a4d55"}"/>${Array.from({ length: n }, (_, q) => `<rect x="${f(bx + q * step)}" y="${f(cy - (w ? 3.5 : 5))}" width="${f(step - (w ? 1.8 : 2.6))}" height="${w ? 7 : 10}" rx="1" fill="${q < lit ? c : "#ffffff1c"}"/>`).join("")}${!wide ? "" : `${!one.on ? right(r - ear - (w ? 3 : 9), "Off", "#ffffffc0") : one.heat === undefined ? "" : right(r - ear - (w ? 3 : 9), `${Math.round(one.heat)}°`, one.hot ? "#ffc063" : "#ffffffc0")}${w || !one.on ? "" : right(r - ear - 49, `${Math.round(one.load)}%`, "#fff")}`}`;
  });
  return { body: html`${svg(b, `<defs>${lg(id + "f", [[0, "#484b53"], [0.5, "#33353c"], [1, "#25272c"]])}</defs>${rows.join("")}`)}${list.map((one, i) => html`<div class="pwn" style=${`left:${nx}px;top:${f(top + (i + 0.5) * h)}px;width:${tw}px;opacity:${one.on ? 1 : 0.55}`}>${said("nm", [one.name, one.brief], tw - 6, b, "", "", w ? 11.5 : 13)}</div>`)}` };
};

// ── for a whole style ────────────────────────────────────────────────────

export const WATER_PLAIN: Readonly<Record<string, (t: LiveDraw) => LivePlain>> = {
  oddoneout: (t) => {
    const s = dotsOf(t);
    return { kind: { is: "words" }, icon: t.icon, name: called(t, "As usual"), value: s.off ? "?" : s.line, unit: "", line: s.off ? NO_READING : s.sub, tone: s.off || s.dots.every((one) => Math.abs(one.odd) < (numberOption(t, "odd") ?? 15)) ? "rest" : "cool", buttons: [], isGone: s.off };
  },
};

export const WATER_STYLES = `
.k-watermain.low .rail{left:64px}.wx .k-watermain.low .rail{left:47px}.k-watermain.low:not(.gone) .pad.r{padding-bottom:9px}
.k-oddoneout .pwo{position:absolute;border-radius:50%;display:grid;place-items:center;transform:translate(-50%,-50%)}
.root .k-serverrack{background:#0c0d0f}.k-serverrack .pwn{position:absolute;transform:translateY(-50%)}.k-serverrack .pwn .nm{font-size:13px}.wx .k-serverrack .pwn .nm{font-size:11.5px}`;
