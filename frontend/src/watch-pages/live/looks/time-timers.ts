// The stills of an egg timer and of a candle that burns down with a timer. The
// mock's drawings are "ti3egg" and "ti3candle".

import { html, nothing } from "lit";
import { wordsWidth } from "../fit.js";
import { type LiveDraw, type LiveStill, artId, clamp, isGone } from "../kit.js";
import { type Clock, clockOf } from "../timer.js";
import { F, drawing, nameIn, subIn } from "./time-kit.js";

const { sin, cos, sqrt, PI } = Math;

/** 12:04, and 1:12:04 from an hour on. */
export function digitsOf(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const two = (n: number) => String(n).padStart(2, "0");
  return s < 3600 ? `${Math.floor(s / 60)}:${two(s % 60)}` : `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
}

interface Run extends Clock { gone: boolean; name: string }
const runOf = (t: LiveDraw, name: string, left: number, length: number): Run =>
  t.sample ? { mode: "run", left, length, gone: false, name: t.own === undefined || t.own === t.face.name ? name : t.own } : { ...clockOf(t.entity), gone: isGone(t.entity), name: t.name };

// ── an egg timer ─────────────────────────────────────────────────────────

const eggOf = (t: LiveDraw): Run => runOf(t, "Pasta", 724, 900);
/** What it says at the left, at the right, and in the watch's one line. */
export function eggWords(s: Run): { line: string; time: string; short: string } {
  const time = digitsOf(s.left);
  if (s.gone) return { line: s.name, time: "", short: "Offline" };
  if (s.mode === "run") return { line: s.name, time, short: time };
  if (s.mode === "pause") return { line: "Paused", time, short: "Paused" };
  return s.mode === "done" ? { line: `${s.name} is ready`, time: "", short: "Ready" } : { line: "Off", time: s.left < 1 ? "" : time, short: "Off" };
}

export const eggtimer: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = eggOf(t);
  const u = w ? 0.56 : 1;
  const cx = b.w / 2;
  // Over an hour the ring shows the minutes past the last full one.
  const v = s.gone || s.mode === "idle" || s.mode === "done" ? 0 : (Math.ceil(s.left) / 60) % 60;
  const [R, r1, rk, rk0, ry] = [69 * u, 61 * u, 43 * u, 39 * u, 13 * u];
  const [ya, yb, yk] = w ? [41, 59, 19] : [64, 97, 25];
  const id = artId("egg");
  const arc = (r: number, y: number, e: number, back = false) => (back ? `A${F(r)} ${F(e)} 0 0 1 ${F(cx - r)} ${F(y)}` : `A${F(r)} ${F(e)} 0 0 0 ${F(cx + r)} ${F(y)}`);
  const band = (r: number, y: number, e: number, r2: number, y2: number, e2: number, fill: string) => `<path d="M${F(cx - r)} ${F(y)}${arc(r, y, e)}L${F(cx + r2)} ${F(y2)}${arc(r2, y2, e2, true)}z" fill="${fill}"/>`;
  let marks = "";
  for (let i = 0; i < 60; i++) {
    const a = (-(i - v) * PI) / 30;
    const c = cos(a);
    if (c < 0.12) continue;
    const y = yb + ry * c;
    const big = i % 5 === 0;
    marks += `<path d="M${F(cx + sin(a) * R)} ${F(y - 1.5 * u)}L${F(cx + sin(a) * (R - 1.5 * u))} ${F(y - (big ? 9 : 6) * u)}" stroke="#2a2522" stroke-width="${F((big ? 2.2 : 1.1) * sqrt(c) * (w ? 0.8 : 1))}" opacity="${F(0.35 + c * 0.65)}"/>`;
    if (big) marks += `<text transform="translate(${F(cx + sin(a) * (R - 4 * u))} ${F(y - 13 * u)}) scale(${F(c)} 1)" text-anchor="middle" font-size="${w ? 11 : 16}" font-weight="700" fill="#2a2522" opacity="${F(Math.min(1, c * 1.3))}">${i}</text>`;
  }
  let ridges = "";
  for (let i = 0; i < 22; i++) {
    const a = (-((i * 60) / 22 - v) * PI) / 30;
    const c = cos(a);
    if (c > 0.05) ridges += `<path d="M${F(cx + sin(a) * rk0)} ${F(yk + 9 * u * c + 3)}L${F(cx + sin(a) * rk)} ${F(ya + 9 * u * c - 6 * u)}" stroke="#00000040" stroke-width="${F(3.2 * u * c)}" stroke-linecap="round"/>`;
  }
  const shade = (n: string, light: string, mid: string, dark: string) => `<linearGradient id="${id}${n}"><stop stop-color="${dark}"/><stop offset=".3" stop-color="${mid}"/><stop offset=".55" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient>`;
  // A lower tile has the whole timer a little smaller, over its words.
  const room = Math.min((b.h - (w ? 26 : 54)) / (w ? 80 : 125), w ? 1 : Math.max(1, b.w / 174.6), w ? 1 : Math.max(1, b.h / 185.4)), fit = room > 1.12 ? room : clamp(room, 0.5, 1);
  // A higher one has it larger, in the middle of what is over the words.
  const drop = fit < 1 ? 3 : fit === 1 ? 0 : Math.max(0, (b.h - 54) / 2 - 76.5 * fit);
  const art = `<defs>${shade("s", "#fffaf0", "#f4ecdd", "#a89d8a")}${shade("k", "#f3694a", "#e04e30", "#8f2614")}${shade("b", "#5a5d66", "#3f4249", "#1b1c20")}<radialGradient id="${id}t" cx=".4" cy=".3"><stop stop-color="#ff8f6c"/><stop offset="1" stop-color="#d24528"/></radialGradient></defs>
  <g transform="translate(${F(cx * (1 - fit))} ${F(drop)}) scale(${fit.toFixed(3)})"><ellipse cx="${F(cx)}" cy="${F(yb + 24 * u)}" rx="${F(74 * u)}" ry="${F(15 * u)}" fill="#0007"/>${band(R + 2 * u, yb + 1, ry, R - 2 * u, yb + 17 * u, ry, `url(#${id}b)`)}${band(r1, ya, 11 * u, R, yb, ry, `url(#${id}s)`)}<ellipse cx="${F(cx)}" cy="${ya}" rx="${F(r1)}" ry="${F(11 * u)}" fill="#e9dfcc"/><ellipse cx="${F(cx)}" cy="${ya + 1}" rx="${F(rk + 3 * u)}" ry="${F(9 * u)}" fill="#00000030"/>${marks}
  ${band(rk0, yk, 8 * u, rk, ya - 3 * u, 9 * u, `url(#${id}k)`)}${ridges}<ellipse cx="${F(cx)}" cy="${yk}" rx="${F(rk0)}" ry="${F(8 * u)}" fill="url(#${id}t)"/>
  <path d="M${F(cx)} ${F(yb + ry + 1.5 * u)}l${F(6 * u)} ${F(10 * u)}h${F(-12 * u)}z" fill="#ff9f2e"/></g>`;
  const said = eggWords(s);
  const side = w ? 10 : 14;
  const px = b.w - side * 2;
  const long = said.time.length > 5;
  const size = long ? 21 : 25;
  const right = s.gone ? html`<div class="sub">Offline</div>` : said.time === "" ? nothing : html`<div class="val" style=${`${long ? `font-size:${size}px;` : ""}${s.mode === "run" ? "" : "opacity:.6"}`}>${said.time}</div>`;
  const rest = s.gone ? wordsWidth("Offline", 12.5) + 6 : said.time === "" ? 0 : wordsWidth(said.time, size) + 4;
  return {
    cls: s.gone ? "gone" : "",
    body: html`${drawing(b, art)}<div class="pad"><div class="end row" style=${`align-items:baseline;gap:4px${w ? ";justify-content:center" : ""}`}>${w ? nameIn(b, said.short, px) : html`${nameIn(b, said.line, px - rest, "", "nm sp")}${right}`}</div></div>`,
  };
};

// ── a candle that burns down ─────────────────────────────────────────────

export interface Candle { lit: boolean; gone: boolean; height: number; rings: number[]; title: string; sub: string; short: string }
const leftWords = (seconds: number): string => (seconds < 60 ? `${Math.max(0, Math.ceil(seconds))} s` : `${Math.round(seconds / 60)} min`);

/** The whole height is an hour, or the timer's length where that is longer,
 * with a ring for every ten minutes still to burn (thirty over two hours). */
export function candleOf(s: Run): Candle {
  const full = Math.max(3600, s.length, s.left);
  const step = full > 7200 ? 1800 : 600;
  const done = s.mode === "done" || s.gone;
  const rings: number[] = [];
  // Not one at the very top: that is where it burns.
  for (let at = step; !done && at < s.left - 59; at += step) rings.push(at / full);
  const time = leftWords(s.left);
  const [title, sub] = s.gone ? [s.name, "Offline"] : s.mode === "run" ? [`${time} left`, s.name] : s.mode === "pause" ? ["Blown out", `${time} to go`] : s.mode === "done" ? ["Burned down", s.name] : ["Off", s.left < 1 ? s.name : time];
  return { lit: !s.gone && s.mode === "run", gone: s.gone, height: s.gone ? 0.5 : done ? 0 : clamp(s.left / full, 0, 1), rings, title, sub, short: s.gone ? "Offline" : s.mode === "run" ? time : s.mode === "idle" ? "Off" : "Out" };
}
const candleIn = (t: LiveDraw): Candle => candleOf(runOf(t, "Bedtime", 2520, 3600));

export const candletimer: LiveStill = (t) => {
  const b = t.box;
  const [w, W, H] = [b.watch, b.w, b.h];
  const s = candleIn(t);
  const u = w ? 0.62 : 1;
  const cx = W / 2;
  const cw = w ? 25 : 40;
  const by = H - (w ? 37 : 68);
  const full = by - (w ? 30 : 52);
  const h = Math.max(5, full * s.height);
  const top = by - h;
  const id = artId("candle");
  const [l, r] = [cx - cw / 2, cx + cw / 2];
  const rings = s.rings.map((at) => `<path d="M${F(l)} ${F(by - full * at)}q${cw / 2} ${5 * u} ${cw} 0" fill="none" stroke="#a5432a" stroke-width="${2.2 * u}" opacity=".8"/>`).join("");
  const body = `M${F(l)} ${F(top)}V${F(by)}q${cw / 2} ${9 * u} ${cw} 0V${F(top)}z`;
  const drip = h > 26 * u ? `<path d="M${F(r - 9 * u)} ${F(top)}h${9 * u}v${F(Math.min(24 * u, h * 0.5))}q${-2.5 * u} ${7 * u} ${-5 * u} 0V${F(top + 8 * u)}q${-u} ${-3 * u} ${-4 * u} ${-4 * u}z" fill="${s.lit ? "#ffe7b8" : "#dfd3bf"}"/>` : "";
  const flame = s.lit ? `<path d="M${F(cx + 1)} ${F(top - 4 * u)}c${-13 * u} 0 ${-11 * u} ${-14 * u} ${-5 * u} ${-21 * u}q${4 * u} ${-5 * u} ${5 * u} ${-13 * u}q${2 * u} ${8 * u} ${6 * u} ${13 * u}c${6 * u} ${8 * u} ${6 * u} ${21 * u} ${-6 * u} ${21 * u}z" fill="url(#${id}f)"/><path d="M${F(cx + 1)} ${F(top - 5 * u)}c${-6 * u} 0 ${-5 * u} ${-8 * u} 0 ${-15 * u}c${5 * u} ${7 * u} ${6 * u} ${15 * u} 0 ${15 * u}z" fill="#fff6d8"/>` : "";
  const art = `<defs><radialGradient id="${id}g"><stop stop-color="#ffb14a" stop-opacity=".62"/><stop offset=".4" stop-color="#ff8f2e" stop-opacity=".2"/><stop offset="1" stop-color="#ff7a1c" stop-opacity="0"/></radialGradient><linearGradient id="${id}w" x2="0" y2="1"><stop stop-color="${s.lit ? "#ffe0a4" : "#d8cbb6"}"/><stop offset="${F(Math.min(0.9, (34 * u) / h))}" stop-color="${s.lit ? "#f3d2a0" : "#cfc2ad"}"/><stop offset="1" stop-color="#bca98d"/></linearGradient><linearGradient id="${id}s"><stop stop-color="#000" stop-opacity=".34"/><stop offset=".3" stop-color="#fff" stop-opacity=".14"/><stop offset="1" stop-color="#000" stop-opacity=".4"/></linearGradient><linearGradient id="${id}f" x2="0" y2="1"><stop stop-color="#ffdf7a"/><stop offset=".55" stop-color="#ffb02e"/><stop offset="1" stop-color="#ff7a1c"/></linearGradient><linearGradient id="${id}b"><stop stop-color="#6b4f22"/><stop offset=".35" stop-color="#f0cf86"/><stop offset="1" stop-color="#5d431a"/></linearGradient></defs>
  ${s.lit ? `<circle cx="${F(cx)}" cy="${F(top - 18 * u)}" r="${F(Math.max(W, H * 0.7) * 0.95)}" fill="url(#${id}g)"/>` : ""}
  <ellipse cx="${F(cx)}" cy="${F(by + 6 * u)}" rx="${40 * u}" ry="${9 * u}" fill="url(#${id}b)"/><ellipse cx="${F(cx)}" cy="${F(by + 3.5 * u)}" rx="${36 * u}" ry="${7 * u}" fill="#7d5c28"/><circle cx="${F(cx + 42 * u)}" cy="${F(by + 2 * u)}" r="${7 * u}" fill="none" stroke="url(#${id}b)" stroke-width="${3.4 * u}"/>
  <path d="${body}" fill="url(#${id}w)"/>${rings}<path d="${body}" fill="url(#${id}s)"/>
  ${drip}<ellipse cx="${F(cx)}" cy="${F(top)}" rx="${cw / 2}" ry="${5 * u}" fill="${s.lit ? "#ffeec4" : "#e3d8c5"}"/><ellipse cx="${F(cx)}" cy="${F(top + 0.6)}" rx="${cw * 0.32}" ry="${2.8 * u}" fill="${s.lit ? "#ffcf78" : "#c9bca6"}"/>
  <path d="M${F(cx)} ${F(top)}q${0.5 * u} ${-5 * u} ${1.5 * u} ${-8 * u}" stroke="#2b1c14" stroke-width="${2.2 * u}" stroke-linecap="round" fill="none"/>${flame}`;
  const px = W - (w ? 16 : 20);
  return { cls: s.lit ? "on" : s.gone ? "gone" : "", body: html`${drawing(b, art)}<div class="pad" style=${`text-align:center;padding-left:${w ? 8 : 10}px;padding-right:${w ? 8 : 10}px`}><div class="end">${w ? nameIn(b, s.short, px, "", "nm ink") : html`${nameIn(b, s.title, px, "", "nm ink")}${subIn(b, s.sub, px)}`}</div></div>` };
};

// ── in a whole style ─────────────────────────────────────────────────────

export const TIMER_LOOK_STYLES = `
.root .k-candletimer{background:linear-gradient(#1c1613,#0f0c0b)}`;
