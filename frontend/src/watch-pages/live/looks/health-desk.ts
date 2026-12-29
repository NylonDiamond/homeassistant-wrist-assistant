// The stills of the standing desk: its height with Sit and Stand, and the desk
// from the side with somebody at it (tiles/health.js of
// docs/new-subjects-mocks-2026-12 in the app repo). The rules are the app's
// (LiveSitStand.swift). A still reads no history, so on a real desk there is no
// bar and no time beside Standing.

import { type TemplateResult, html, nothing } from "lit";
import type { LiveEntity } from "../../live-tiles.js";
import type { LivePlain } from "../dress/plain.js";
import { firstFit, line } from "../fit.js";
import { type LiveDraw, type LiveStill, artId, clamp, f, grown, isGone, lg, lh, numberOf, rg, scene, times } from "./machines-kit.js";

const RED = "#ff5648";
type Unit = "in" | "cm";
/** How many inches or centimeters one of the home's units is. */
const SIZES: Readonly<Record<string, readonly [Unit, number]>> = { in: ["in", 1], inch: ["in", 1], inches: ["in", 1], '"': ["in", 1], ft: ["in", 12], cm: ["cm", 1], mm: ["cm", 0.1], m: ["cm", 100] };
const sizeOf = (e: LiveEntity | undefined): readonly [Unit, number] | undefined => {
  const unit = e?.attributes?.["unit_of_measurement"];
  return typeof unit === "string" ? SIZES[unit.trim().toLowerCase()] : undefined;
};
const from = (value: number, was: Unit, unit: Unit): number => (was === unit ? value : unit === "in" ? value / 2.54 : value * 2.54);

export interface Desk {
  unit: Unit;
  height: number | undefined;
  low: number;
  high: number;
  sit: number;
  stand: number;
  /** 1 up, -1 down, 0 stands. */
  way: number;
  to: number | undefined;
  canStop: boolean;
  since: number | undefined;
  stood: number | undefined;
  /** Minutes a day; undefined has none. */
  aim: number | undefined;
}

export function deskOf(t: LiveDraw): Desk {
  const own = t.entity, isCover = own?.entity_id.startsWith("cover.") === true, sensor = t.role("height")[0], said = own?.attributes?.["unit_of_measurement"];
  const share = isCover || said === "%", least = numberOf(own, "min"), most = numberOf(own, "max");
  const size = (share ? sizeOf(sensor) : sizeOf(own)) ?? (!share && most !== undefined && most < 58 ? (["in", 1] as const) : (["cm", 1] as const));
  const wrote = (key: string): number | undefined => { const v = t.option(key); return typeof v === "number" && v > 0 ? v : undefined; };
  const asked = wrote("stand") ?? wrote("high");
  const unit: Unit = own === undefined ? "in" : share && sensor === undefined && asked !== undefined ? (asked >= 58 ? "cm" : "in") : size[0];
  // Nobody has a desk of 58 inches, and none goes under 58 cm.
  const mine = (key: string): number | undefined => { const v = wrote(key); return v === undefined ? undefined : from(v, v >= 58 ? "cm" : "in", unit); };
  let low = unit === "in" ? 26 : 66, high = unit === "in" ? 50 : 127, ends = false;
  const l = mine("low"), h = mine("high");
  if (!share && least !== undefined && most !== undefined && least < most) { low = least * size[1]; high = most * size[1]; ends = true; }
  else if (share && l !== undefined && h !== undefined && h > l + 1) { low = l; high = h; ends = true; }
  const held = (v: number): number => (ends ? clamp(v, low, high) : v);
  const a = held(mine("sit") ?? (unit === "in" ? 29 : 74)), b = held(mine("stand") ?? (unit === "in" ? 42.5 : 108));
  const aim = Number(t.option("aim") ?? 180);
  const more = { unit, low, high, sit: Math.min(a, b), stand: Math.max(a, b) > Math.min(a, b) ? Math.max(a, b) : Math.min(a, b) + 1, aim: aim > 0 ? aim : undefined };
  if (t.sample || (t.card === true && isGone(own))) return { ...more, height: more.stand, way: 0, to: undefined, canStop: true, since: 25, stood: 130 };
  let height: number | undefined;
  if (sensor !== undefined) { const s = sizeOf(sensor) ?? size, v = numberOf(sensor); height = isGone(sensor) || v === undefined ? undefined : from(v * s[1], s[0], unit); }
  else if (!share) { const v = numberOf(own); height = isGone(own) || v === undefined ? undefined : v * size[1]; }
  else if (ends && !isGone(own)) { const v = numberOf(own, isCover ? "current_position" : undefined); height = v === undefined ? undefined : low + ((high - low) * clamp(v, 0, 100)) / 100; }
  if (own?.state === "unavailable" || (height !== undefined && (height < from(10, "in", unit) || height > from(80, "in", unit)))) height = undefined;
  const canStop = t.role("stopkey").some((one) => one.state !== "unavailable") || (isCover && ((numberOf(own, "supported_features") ?? 0) & 8) !== 0) || (t.option("holds") === true && !share);
  return { ...more, height, way: height === undefined || !isCover ? 0 : own?.state === "opening" ? 1 : own?.state === "closing" ? -1 : 0, to: undefined, canStop, since: undefined, stood: undefined };
}

export const deskFigure = (v: number): string => v.toFixed(1);
const isUp = (s: Desk): boolean => s.height !== undefined && s.height > (s.sit + s.stand) / 2;
const near = (s: Desk): number => (s.unit === "in" ? 0.3 : 0.8);
export const minutes = (m: number): string => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 === 0 ? "" : ` ${m % 60} min`}`);
export function deskWords(s: Desk, room: "full" | "short" | "word"): string {
  if (s.height === undefined) return room === "full" ? "Not answering" : "No answer";
  if (s.way !== 0) return s.canStop ? (s.way > 0 ? "Going up" : "Going down") : "Moving";
  const word = isUp(s) ? "Standing" : "Sitting";
  return room === "word" || s.since === undefined ? word : `${word}${room === "full" ? " for " : ", "}${minutes(s.since)}`;
}
const going = (s: Desk, isShort: boolean): string => {
  const way = s.way > 0 ? "up" : "down";
  return s.to === undefined ? (isShort ? (s.way > 0 ? "Up" : "Down") : `Going ${way}`) : isShort ? `${s.way > 0 ? "Up" : "Down"} to ${deskFigure(s.to)}` : `Going ${way} to ${deskFigure(s.to)} ${s.unit}`;
};
const nameOf = (t: LiveDraw): string => t.own ?? (t.sample || t.entity === undefined ? "Desk" : t.name);
const number = (s: Desk, px: number, style = ""): TemplateResult | typeof nothing => (s.height === undefined ? nothing : html`<div class="nu ink" style=${`font-size:${px}px;${style}`}>${deskFigure(s.height)}<small>${s.unit}</small></div>`);
const disc = (t: LiveDraw, s: Desk, px: number): TemplateResult => html`<div class="disc" style=${`width:${px}px;height:${px}px`}>${t.symbol(s.canStop ? "stop.fill" : s.way > 0 ? "arrow.up" : "arrow.down", px * 0.5)}</div>`;
const small = (words: string, px: number, w: boolean, style = ""): TemplateResult => line("sub ink", words, px, w ? 11.5 : 12.5, style);
const big = (words: string, px: number, w: boolean): TemplateResult | typeof nothing => (words === "" ? nothing : line("nm ink", words, px, w ? 13 : 14.5));

const standdesk: LiveStill = (t) => {
  const s = deskOf(t), b = t.box, w = b.watch, { w: W, h: H } = b, no = s.height === undefined, up = isUp(s), low = H < (w ? 88 : 140), name = nameOf(t);
  const cls = `${s.way !== 0 ? "mov" : ""}${up ? " up" : ""}${no ? " na" : ""}`, vars = `--c:${s.way !== 0 ? RED : "#4a9bff"}`;
  const keys = (h: number, style = ""): TemplateResult => html`<div class="sg" style=${`${style}${no ? "opacity:.4;" : ""}`}>${([["Sit", s.sit], ["Stand", s.stand]] as const).map(([word, at]) => html`<div class=${!no && Math.abs(s.height! - at) < near(s) ? "o" : ""} style=${`height:${h}px;font-size:${w ? (W < 110 ? 11.5 : 12.5) : 14.5}px`}>${word}</div>`)}</div>`;
  const stops = s.canStop ? "Stop" : "Moving";
  if (s.way !== 0) {
    if (low) return { cls, vars, body: html`<div class="pad r">${disc(t, s, w ? 28 : 36)}<div class="col sp">${big(stops, W - (w ? 130 : 200), w)}${w && W < 150 ? nothing : small(going(s, w), W - (w ? 130 : 200), w)}</div>${number(s, w ? 24 : 32)}</div>` };
    const large = H > (w ? 90 : 170);
    return { cls, vars, body: html`<div class="pad"><div class="row">${disc(t, s, w ? 34 : large ? 52 : 42)}<div class="sp"></div>${s.canStop ? t.symbol(s.way > 0 ? "arrow.up" : "arrow.down", w ? 17 : 22) : nothing}</div><div class="end">${number(s, w ? 30 : 40)}</div><div class="nm ink" style=${`margin-top:${w ? 3 : 6}px;font-size:${w ? 14 : 17}px`}>${stops}</div>${small(going(s, W <= (w ? 110 : 220)), W - (w ? 20 : 28), w)}</div>` };
  }
  if (low) {
    const room = W - (no ? 28 : w ? 100 : 122) - (!w && W > 280 ? 148 : 0);
    return { cls, vars, body: html`<div class="pad r"><div class="col sp">${big(name, room, w)}${small(deskWords(s, no && W > 150 ? "full" : "word"), room, w)}</div>${number(s, w ? 24 : 29)}${!w && W > 280 ? keys(38, "width:136px;") : nothing}</div>` };
  }
  const wide = W > (w ? 150 : 260), ww = wide ? (w ? 58 : 104) : W < (w ? 120 : 160) ? 0 : w ? 36 : W < 190 ? 38 : 56, wt = w ? 7 : 12, at = (v: number) => clamp((v - s.low) / (s.high - s.low), 0, 1) * 86 + 7;
  const well = ww === 0 ? nothing : html`<div class="wl" style=${`right:${wt}px;top:${wt}px;width:${ww}px;height:${f(H - 2 * wt)}px`}>${no ? nothing : html`<div class="fl" style=${`height:${f(at(s.height!))}%`}><div class="bd2"></div><i class="grip"></i></div>`}${([[s.sit, "Sit"], [s.stand, "Stand"]] as const).map(([v, word]) => html`<div class="mk" style=${`bottom:${f(at(v))}%;opacity:${!no && Math.abs(s.height! - v) < near(s) * 2 ? 0 : 1}`}>${wide && !w ? html`<span>${word}</span>` : nothing}</div>`)}</div>`;
  const right = ww > 0 ? ww + wt + (w ? 9 : 14) : w ? 10 : 14, room = W - right - (w ? 10 : 14);
  const most = Math.max((s.aim ?? 0) * 1.16, s.stood ?? 0, 1), bar = s.stood === undefined ? nothing : html`<div class="tb"><i style=${`width:${f((s.stood / most) * 100)}%`}></i><b style=${`left:calc(${f(((s.aim ?? 0) / most) * 100)}% - 1px)`}></b></div>`;
  const edge = `right:${right - (w ? 10 : 14)}px;`, day = s.stood !== undefined && s.aim !== undefined;
  if (wide) return { cls, vars, body: html`${well}<div class="pad" style=${`${edge}${w ? "padding:8px 10px" : ""}`}>${big(name, room, w)}${small(deskWords(s, "full"), room, w)}${number(s, w ? 35 : H < 170 ? 36 : 52, `margin-top:${w || H < 170 ? 5 : 9}px`)}<div class="end">${w || !day || H < 170 ? nothing : html`<div class="row" style="justify-content:space-between;margin-bottom:8px;gap:4px"><div class="nm" style="font-size:13px">Stood ${minutes(s.stood!)}</div><div class="sub">${s.stood! >= s.aim! ? "Aim met" : `Aim ${minutes(s.aim!)}`}</div></div>${bar}`}${keys(w ? 34 : 42, `margin-top:${w ? 0 : H < 170 ? 6 : 12}px;`)}</div></div>` };
  return { cls, vars, body: html`${well}${ww === 0 && !no ? html`<i class="grip"></i>` : nothing}<div class="pad" style=${edge}>${big(name, room, w)}${no || H > (w ? 84 : 160) ? small(w ? deskWords(s, "word") : firstFit(room, 12.5, deskWords(s, "short"), deskWords(s, "word")), room, w) : nothing}${number(s, w ? 26 : 36, `margin-top:${w ? 4 : 9}px`)}<div class="end">${!w && day && H > 200 ? html`${small(`Stood ${minutes(s.stood!)}`, room, w, "margin-bottom:7px;color:#ffffffd0")}${bar}` : nothing}${keys(w ? 34 : 42, `margin-top:${w ? 0 : 13}px;gap:5px;`)}</div></div>` };
};

// ── from the side: one inch is k px everywhere, so the picture is the height ──

type Spot = readonly [number, number];
const f2 = (n: number): number => +n.toFixed(2);
const P = (x: number, y: number): string => `${f2(x)} ${f2(-y)}`;
const smooth = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const limb = (a: Spot, b: Spot, color: string, wide: number): string => `<path d="M${P(...a)}L${P(...b)}" stroke="${color}" stroke-width="${wide}" stroke-linecap="round" fill="none"/>`;
/** Where two bones meet: two circles, and the side it bends to. */
function joint([ax, ay]: Spot, [bx, by]: Spot, one: number, two: number, side: number): Spot {
  const dx = bx - ax, dy = by - ay, long = Math.hypot(dx, dy) || 1, d = Math.min(long, one + two - 0.01), a = (one * one - two * two + d * d) / (2 * d), h = Math.sqrt(Math.max(0, one * one - a * a)), ux = dx / long, uy = dy / long;
  return [ax + ux * a - uy * h * side, ay + uy * a + ux * h * side];
}
function person(id: string, h: number, t: number): { back: string; front: string } {
  const m = (a: number, b: number) => a + (b - a) * t, half = Math.sin(t * Math.PI), hip: Spot = [m(-9, -1.5), m(20, 37.4) - half], lean = m(4, 2) + half * 22, r = (lean * Math.PI) / 180;
  const sh: Spot = [hip[0] + Math.sin(r) * 17.298 + 0.4, hip[1] + Math.cos(r) * 17.298], foot: Spot = [m(8.5, 0.5), 3.2], foot2: Spot = [m(4.5, -3.4), 3.2], hand: Spot = [Math.min(15.5, sh[0] + 20), h + 1.3], hand2: Spot = [Math.min(18, sh[0] + 21), h + 1.3];
  const knee = joint(hip, foot, 17.6, 17.2, 1), knee2 = joint(hip, foot2, 17.6, 17.2, 1), el = joint(sh, hand, 11.2, 11.6, -1), el2 = joint([sh[0] + 0.6, sh[1]], hand2, 11.2, 11.6, -1), hd: Spot = [sh[0] + 1.6 + Math.sin(r) * 4, sh[1] + 8.6];
  const shoe = (a: Spot, c: string) => `<path d="M${P(a[0] - 2.6, 0)}V${f2(-a[1] - 0.6)}Q${P(a[0] + 1, a[1] + 1.4)} ${P(a[0] + 2.6, a[1] - 0.8)}Q${P(a[0] + 7, 2.4)} ${P(a[0] + 7.2, 0)}z" fill="${c}"/>`;
  return {
    back: `${limb([sh[0] + 0.6, sh[1] - 0.6], el2, "#8d3f2c", 4.2)}${limb(el2, hand2, "#8d3f2c", 3.6)}${limb(hip, knee2, "#1b2338", 6)}${limb(knee2, foot2, "#1b2338", 4.7)}${shoe(foot2, "#aeb3bf")}`,
    front: `${limb(hip, knee, "#34436a", 6.6)}${limb(knee, foot, "#34436a", 5)}${shoe(foot, "#eceef3")}<g transform="translate(${P(...hip)}) rotate(${f(lean)})"><path d="M-4.7 2.6C-5.9 -5 -5.7 -12 -4.4 -17Q-3 -20.4 1 -20.2Q4 -19.6 4.7 -15.5C5.5 -10 5 -4 4.6 2.2Q0 4.3 -4.7 2.6z" fill="url(#${id}to)"/></g>${limb([sh[0] + 0.2, sh[1] + 0.6], [hd[0] - 0.7, hd[1] - 2], "#c98a68", 3.6)}<g transform="translate(${P(...hd)}) rotate(${f(lean * 0.3)})"><path d="M-3.4 -3.5Q3.6 -6 4.1 -1.3L5 .7Q5.2 1.3 4.2 1.4L4 3.3Q3.7 4.9 1.6 4.7L-1.5 4.6Q-4.5 2 -3.4 -3.5z" fill="url(#${id}sk)"/><path d="M-1.2 4.2Q-5.6 3.6 -5.5 -1.2 -5.2 -6.4 .2 -6.5 4.6 -6.4 4.5 -3 1.8 -3.9 .4 -2.6 -.2 -1.7 -.3 .2 -1.4 -.8 -1.9 .4 -1.8 2 -.8 2.1z" fill="#3b2419"/><path d="M-4.6 -3.2Q-3 -5.9 .6 -5.8" stroke="#7a4d34" stroke-width=".8" fill="none" stroke-linecap="round"/><circle cx="2.7" cy="-.7" r=".5" fill="#2a1a14"/></g>${limb([sh[0] - 0.2, sh[1] - 0.8], el, "#d4694a", 4.7)}${limb(el, hand, "#d4694a", 3.9)}${limb([hand[0] - 0.6, hand[1]], [hand[0] + 1.6, hand[1] - 0.2], "#e2a581", 2.4)}<g opacity=".4">${limb([sh[0] + 1, sh[1] - 1], [el[0] + 1.2, el[1] + 0.4], "#ffb48c", 0.9)}</g>`,
  };
}
const chair = (x: number, id: string): string => `<g transform="translate(${f2(x)} 0)"><path d="M-8 -2.6L0 -5.5L8 -2.6M0 -5.5V-1.8" stroke="#4b5263" stroke-width="1.7" stroke-linecap="round" fill="none"/><path d="M0 -5V-14" stroke="#6b7385" stroke-width="2"/><g fill="#15181f"><circle cx="-8.3" cy="-1.3" r="1.4"/><circle cx="8.3" cy="-1.3" r="1.4"/><circle cx="0" cy="-1.3" r="1.4"/></g><path d="M-7 -15.5Q-11.5 -16 -11.8 -22" stroke="#4b5263" stroke-width="1.7" fill="none"/><path d="M-10.7 -21Q-13.8 -30 -11.6 -38" stroke="url(#${id}ch)" stroke-width="3.4" stroke-linecap="round" fill="none"/><rect x="-9.5" y="-17.2" width="19" height="3.6" rx="1.8" fill="url(#${id}cs)"/></g>`;

const deskside: LiveStill = (t) => {
  const s = deskOf(t), b = t.box, w = b.watch, { w: W, h: H } = b, id = artId("ds"), no = s.height === undefined, name = nameOf(t), vars = "--c:#f0b46a", cls = `${s.way !== 0 ? "mov" : ""}${no ? " na" : ""}`, stops = s.canStop ? "Stop" : "Moving";
  if (H < (w ? 62 : 110)) {
    const room = W - (no ? 28 : w ? 100 : 128) - (s.way !== 0 ? 44 : 0);
    return { cls, vars, body: html`<div class="pad r">${s.way !== 0 ? disc(t, s, w ? 28 : 36) : nothing}<div class="col sp">${big(s.way !== 0 ? stops : name, room, w)}${small(s.way !== 0 ? going(s, true) : firstFit(room, w ? 11.5 : 12.5, deskWords(s, "full"), deskWords(s, "short"), deskWords(s, "word")), room, w)}</div>${number(s, w ? 25 : 32)}</div>` };
  }
  const inches = (v: number) => from(v, s.unit, "in"), sit = inches(s.sit), stand = inches(s.stand), h = no ? sit : inches(s.height!), half = (sit + stand) / 2, turn = no ? 0 : smooth(half - 2.6, half + 2.6, h);
  const wide = W > (w ? 150 : 260), foot = w ? (H > 95 ? 38 : 18) : wide ? 40 : 46, fy = H - foot, DL = wide ? 50 : 34, x0 = 9;
  const px = w ? (wide ? 25 : 19) : wide ? (H < 150 ? 32 : 44) : W < 150 ? 26 : 30, k0 = wide ? Math.min((fy - (w ? 6 : 12)) / 70, (W * (w ? 0.92 : 0.72)) / (DL + 38), w ? Infinity : (W * 0.585 - 72) / (DL + x0)) : Math.min((fy - (w ? 21 : 24)) / 68, W / (DL + 25));
  // The head stands beside the number, else under it.
  const k = !wide && W + 2 - 47.5 * k0 < (w ? 10 : 14) + px * 2.55 ? (fy - px - (w ? 11 : 18)) / 71 : k0, X0 = wide ? (w ? W * 0.44 : W * 0.415) : W - (DL + 9) * k + 2;
  // The number ends before whoever stands there, and before whoever sits where
  // their head comes as high as the number.
  const sits = fy - 52 * k < (w ? 7 : 14) + px * 0.85, ems = no ? 1 : [...deskFigure(s.height!)].reduce((sum, c) => sum + (/\d/.test(c) ? 0.6 : 0.24), 0.09 + (s.unit === "in" ? 0.42 : 0.66));
  const beside = fy - 70 * k < (w ? 7 : 14) + px * 0.85;
  const figure = Math.min(px, (wide ? X0 - (sits ? 12 : 5) * k - (w ? 15 : 22) : Math.min(W * 0.58, beside ? X0 - 5 * k - (w ? 13 : 18) : Infinity)) / ems);
  const lamp = t.role("lamp")[0], glow = !no && (t.sample || lamp === undefined || lamp.state === "on");
  const lx = x0 + DL - (wide ? 9 : 4), hd: Spot = [lx - 9.5, h + 16.4], sx = x0 + DL * (wide ? 0.44 : 0.4), who = person(id, h, turn);
  const leg = (x: number) => `<rect x="${x - 3.6}" y="-1.7" width="7.2" height="1.7" rx=".8" fill="#5a6274"/><rect x="${x - 1.25}" y="${f2(-h + 1.4)}" width="2.5" height="${f2(Math.max(1, h - 22))}" fill="url(#${id}c2)"/><rect x="${x - 1.9}" y="-24.5" width="3.8" height="23.2" rx=".5" fill="url(#${id}c1)"/><rect x="${x - 2.1}" y="-25" width="4.2" height="1.2" rx=".5" fill="#aab2c4"/><rect x="${x - 4}" y="${f2(-h + 1.4)}" width="8" height="1.2" rx=".4" fill="#5a6274"/>`;
  const defs = `<linearGradient id="${id}wa" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${f(fy)}"><stop offset="0" stop-color="#2a3145"/><stop offset="1" stop-color="#3b4258"/></linearGradient><linearGradient id="${id}co" gradientUnits="userSpaceOnUse" x1="${f(hd[0])}" y1="${f(-hd[1])}" x2="${f(hd[0] - 6)}" y2="${f(-h)}"><stop offset="0" stop-color="#ffe2ae" stop-opacity=".75"/><stop offset="1" stop-color="#ffd08a" stop-opacity=".12"/></linearGradient>`
    + rg(`${id}lp`, X0 + hd[0] * k, fy - hd[1] * k, W * (wide ? 0.52 : 0.75), [0, "#ffd59a", 0.62], [0.25, "#ffb86a", 0.28], [1, "#ff9a4a", 0]) + lg(`${id}fl`, [0, "#6a4c3a"], [0.12, "#4c372d"], [1, "#241b19"]) + lh(`${id}c1`, [0, "#6d7587"], [0.35, "#d5dae5"], [1, "#5e6678"]) + lh(`${id}c2`, [0, "#8a92a4"], [0.35, "#f2f4f9"], [1, "#7a8294"]) + lg(`${id}tp`, [0, "#f0c08a"], [0.35, "#c98d55"], [1, "#8a5630"])
    + lh(`${id}to`, [0, "#9c4530"], [0.55, "#dc7351"], [1, "#f59a72"]) + lh(`${id}sk`, [0, "#c58763"], [1, "#f3bd99"]) + lg(`${id}ch`, [0, "#7d89a3"], [1, "#454e62"]) + lg(`${id}cs`, [0, "#7d89a3"], [1, "#3c4456"]) + lh(`${id}sg`, [0, "#9fd4ff", 0], [1, "#9fd4ff", 0.34]) + rg(`${id}bl`, hd[0] - 1.2, -hd[1] + 1.2, 4, [0, "#fffbe8"], [0.5, "#ffe3a4", 0.8], [1, "#ffc96a", 0]);
  const things = `<path d="M${P(sx - 0.6, h + 3)}V${f2(-h)}" stroke="#7b8498" stroke-width="1.5"/><rect x="${f2(sx - 4)}" y="${f2(-h - 0.8)}" width="8" height=".9" rx=".4" fill="#8f98ab"/>${no ? "" : `<path d="M${P(sx - 1.2, h + 18.6)}L${P(sx - 15, h + 15)}V${f2(-h - 1.5)}L${P(sx - 1.2, h + 4.6)}z" fill="url(#${id}sg)"/>`}<rect x="${f2(sx - 1.4)}" y="${f2(-h - 19)}" width="2.6" height="15" rx=".9" fill="#3a4152"/><rect x="${f2(sx - 1.9)}" y="${f2(-h - 18.4)}" width="1.1" height="13.8" rx=".5" fill="${no ? "#5a6274" : "#d9f0ff"}"/><path d="M${P(Math.max(x0 + 1.5, sx - 15.5), h + 0.55)}H${f2(sx - (wide ? 7 : 5))}" stroke="#dfe4ee" stroke-width="1.1" stroke-linecap="round"/>${wide ? `<path d="M${P(sx + 7, h)}V${f2(-h - 3.8)}H${f2(sx + 10.6)}V${f2(-h)}z" fill="#e9edf4"/><path d="M${P(sx + 10.6, h + 3)}q2 0 1.8 1.3t-1.8 1.1" fill="none" stroke="#e9edf4" stroke-width=".8"/>` : ""}`;
  const light = `${glow ? `<path d="M${P(hd[0] - 3.4, hd[1] - 0.7)}L${P(hd[0] - 15, h)}H${f2(hd[0] + 7)}L${P(hd[0] + 1.4, hd[1] - 2.6)}z" fill="url(#${id}co)"/>` : ""}<path d="M${P(lx - 3.4, h)}a3.4 1.7 0 0 1 6.8 0z" fill="#e8b04e"/><path d="M${P(lx, h + 1)}L${P(lx + 3.5, h + 10)}L${P(lx - 6, h + 18.5)}" fill="none" stroke="#f0c063" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${f2(lx + 3.5)}" cy="${f2(-h - 10)}" r="1.2" fill="#b9822e"/><g transform="translate(${P(...hd)}) rotate(24)"><path d="M3.6 -2.2Q-3.4 -4.6 -4.6 1.8H4.6Q5 -1 3.6 -2.2z" fill="#f0c063"/><ellipse cy="1.9" rx="4.1" ry="${glow ? 0.9 : 0.7}" fill="${glow ? "#fffbe6" : "#6b5a3a"}"/></g>`;
  const rx = W - 14, ry = (v: number) => fy - v * k, from0 = Math.ceil(inches(s.low)), count = Math.floor(inches(s.high)) - from0 + 1;
  const ruler = !wide || w ? "" : `<g stroke="#fff" stroke-linecap="round">${times(count, (i) => { const v = from0 + i, long = v % 5 === 0; return `<path d="M${f(rx)} ${f(ry(v))}h${long ? -9 : -5}" stroke-opacity="${long ? 0.6 : 0.28}" stroke-width="1.2"/>`; }).join("")}</g><text x="${f(rx - 18)}" y="${f(ry(stand) + 4)}" text-anchor="end">Stand</text>${(stand - sit) * k > 15 ? `<text x="${f(rx - 18)}" y="${f(ry(sit) + 4)}" text-anchor="end">Sit</text>` : ""}${no ? "" : `<path d="M${f(rx + 2)} ${f(ry(h))}h-13" stroke="#ffd08a" stroke-width="3.4" stroke-linecap="round"/>`}`;
  const drawn = `<defs>${defs}</defs><rect width="${f(W)}" height="${f(fy)}" fill="url(#${id}wa)"/>${glow ? `<rect width="${f(W)}" height="${f(fy)}" fill="url(#${id}lp)"/>` : ""}<rect y="${f(fy - (w ? 3 : 5))}" width="${f(W)}" height="${w ? 3 : 5}" fill="#d7dcea" opacity=".16"/><rect y="${f(fy)}" width="${f(W)}" height="${f(foot)}" fill="url(#${id}fl)"/><g stroke="#000" stroke-opacity=".2">${[0.4, 0.72].map((q) => `<path d="M0 ${f(fy + foot * q)}H${f(W)}"/>`).join("")}</g>${ruler}<ellipse cx="${f(X0 + (x0 + DL / 2) * k)}" cy="${f(fy + 2)}" rx="${f(DL * 0.56 * k)}" ry="${f(1.6 * k)}" fill="#000" opacity=".35"/><ellipse cx="${f(X0 - 2 * k)}" cy="${f(fy + 2)}" rx="${f(13 * k)}" ry="${f(1.5 * k)}" fill="#000" opacity=".35"/>
<g transform="translate(${f(X0)} ${f(fy)}) scale(${f2(k)})">${chair(-6.5 - 15 * smooth(0.15, 0.9, turn), id)}${no ? "" : who.back}${leg(x0 + (wide ? 10 : 8))}${leg(x0 + DL - (wide ? 8 : 6))}<rect x="${x0 + 6}" y="${f2(-h + 1.5)}" width="${DL - 12}" height="1.3" fill="#49505f"/>${light}${things}<rect x="${x0}" y="${f2(-h)}" width="${DL}" height="1.9" rx=".7" fill="url(#${id}tp)"/>${no ? "" : `<rect x="${f2(x0 + DL / 2 - 6)}" y="${f2(-h + 0.55)}" width="12" height=".95" rx=".5" fill="#fff" opacity=".9"/>${who.front}`}${glow ? `<circle cx="${f2(hd[0] - 1)}" cy="${f2(-hd[1] + 1.2)}" r="4" fill="url(#${id}bl)"/>` : ""}</g>`;
  const pad = w ? 10 : 14, soft = "color:#ffffffd8";
  const words = s.way !== 0 ? html`<div class="sp2" style=${`height:${Math.max(foot, w ? 30 : 40)}px`}>${t.symbol(s.canStop ? "stop.fill" : s.way > 0 ? "arrow.up" : "arrow.down", w ? 13 : 17)}${stops}</div>`
    : wide && !w ? html`<div class="pad" style=${`top:auto;height:${foot}px;padding:0 15px;flex-direction:row;align-items:center;justify-content:space-between;gap:10px`}>${big(name, W - (no ? 30 : 170), w)}${no ? nothing : html`<div class="sub ink" style=${soft}>${deskWords(s, "full")}</div>`}</div>`
      : html`<div class="pad" style=${`top:auto;height:${foot}px;padding:0 ${pad}px;justify-content:center`}>${big(name, W - 2 * pad, w)}${foot < 30 || (no && wide) ? nothing : small(deskWords(s, W < (w ? 110 : 180) ? (w ? "word" : "short") : "full"), W - 2 * pad, w, soft)}</div>`;
  return { cls, vars, body: html`${scene(b, drawn)}${words}<div class="pad" style=${`pointer-events:none;${w ? "padding:7px 10px" : ""}`}>${no && (wide || foot < 30) ? big(firstFit(W - 2 * pad, w ? 13 : 14.5, "Not answering", "No answer"), W - 2 * pad, w) : number(s, Math.round(figure * 10) / 10)}</div>` };
};

/** The same in plain facts, for a whole style. */
export function deskPlain(t: LiveDraw): LivePlain {
  const s = deskOf(t);
  if (s.height === undefined) return { kind: { is: "level", share: undefined }, icon: t.icon, name: nameOf(t), value: "?", unit: "", line: "Not answering", tone: "rest", buttons: [], isGone: true };
  const share = clamp((s.height - s.low) / (s.high - s.low), 0, 1), value = deskFigure(s.height), unit = ` ${s.unit}`;
  if (s.way !== 0) return { kind: { is: "level", share }, icon: s.canStop ? "stop.fill" : s.way > 0 ? "arrow.up" : "arrow.down", name: s.canStop ? "Stop" : "Moving", value, unit, line: s.way > 0 ? "Going up" : "Going down", tone: "bad", buttons: [], isGone: false };
  return {
    kind: { is: "level", share }, icon: t.icon, name: nameOf(t), value, unit, line: deskWords(s, t.box.w < 200 ? "short" : "full"), tone: isUp(s) ? "on" : "rest",
    buttons: [{ id: "sit", word: "Sit", isOn: Math.abs(s.height - s.sit) < near(s) }, { id: "stand", word: "Stand", isOn: Math.abs(s.height - s.stand) < near(s) }], isGone: false,
  };
}

/** On an iPad both are what the mock drew, larger. */
export const deskStills = { standdesk: grown(361, 218, standdesk), deskside: grown(361, 218, deskside) };

export const DESK_STYLES = `
.k-standdesk .nu,.k-deskside .nu{font-weight:600;letter-spacing:-.045em;line-height:.95;white-space:nowrap;flex:none}.k-standdesk .nu small{font-size:.4em;letter-spacing:0;font-weight:600;opacity:.72;margin-left:.22em}.k-deskside .nu small{font-size:.42em;letter-spacing:0;font-weight:600;opacity:.75;margin-left:.14em}
.k-standdesk .disc,.k-deskside .disc{border-radius:50%;background:#fff;display:grid;place-items:center;color:${RED};flex:none}
.k-standdesk .pad.r,.k-deskside .pad.r{flex-direction:row;align-items:center;gap:12px;padding:0 14px}.wx .k-standdesk .pad.r,.wx .k-deskside .pad.r{gap:7px;padding:0 10px}
.k-standdesk .sg{display:flex;gap:6px}.k-standdesk .sg>div{flex:1 1 0;min-width:0;border-radius:14px;background:#ffffff1f;display:grid;place-items:center;font-weight:600;color:#ffffffd8}.wx .k-standdesk .sg{gap:5px}.wx .k-standdesk .sg>div{border-radius:11px}.k-standdesk .sg>.o{background:#fff;color:#15171b}
.root .k-standdesk.mov{background:linear-gradient(160deg,#ff6a55,#d8392d)}
.k-standdesk .wl{position:absolute;border-radius:16px;overflow:hidden;background:#0000003d;box-shadow:inset 0 0 0 1px #ffffff14}.wx .k-standdesk .wl{border-radius:12px}
.k-standdesk .fl{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(#8f98a8,#4c5361)}.k-standdesk.up .fl{background:linear-gradient(color-mix(in srgb,#4a9bff 85%,#fff),color-mix(in srgb,#4a9bff 55%,#000))}
.k-standdesk .bd2{position:absolute;left:0;right:0;top:0;height:7px;background:#fff;border-radius:2px}.k-standdesk .fl .grip{top:13px;background:#ffffffc8}.wx .k-standdesk .bd2{height:5px}.wx .k-standdesk .fl .grip{top:9px}
.k-standdesk .mk{position:absolute;left:0;right:0;height:0;border-top:1.5px dashed #ffffff66}.k-standdesk .mk span{position:absolute;left:9px;bottom:3px;font-size:12px;font-weight:600;color:#ffffffd8;text-shadow:0 1px 2px #0008}
.k-standdesk .tb{height:8px;border-radius:4px;background:#ffffff24;position:relative}.k-standdesk .tb i{position:absolute;left:0;top:0;bottom:0;border-radius:4px;background:#4a9bff}.k-standdesk .tb b{position:absolute;top:-4px;width:2.5px;height:16px;border-radius:2px;background:#fff}
.root .k-deskside{background:linear-gradient(#2a3145,#3b4258)}.root .k-deskside.mov{box-shadow:inset 0 0 0 2.5px ${RED}}.k-deskside text{font-weight:600;font-size:12px;fill:#fff;fill-opacity:.8}
.k-deskside .sp2{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(#ff6250,#d63a2e);display:flex;align-items:center;justify-content:center;gap:8px;font-weight:700;font-size:16px}.wx .k-deskside .sp2{font-size:13.5px;gap:6px}
`;
