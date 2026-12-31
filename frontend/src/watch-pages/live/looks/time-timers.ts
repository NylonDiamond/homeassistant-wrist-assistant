// The still of an egg timer. The mock's drawing is "ti3egg".

import { html, nothing } from "lit";
import { wordsWidth } from "../fit.js";
import { type LiveDraw, type LiveStill, artId, clamp, isGone } from "../kit.js";
import { type Clock, clockOf } from "../timer.js";
import { F, drawing, nameIn } from "./time-kit.js";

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

// ── in a whole style ─────────────────────────────────────────────────────
