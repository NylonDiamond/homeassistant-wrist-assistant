// The stills of the looks of one thermostat: the radiator, the color chip, the
// words and the roller. The mock's drawings are in tiles/climate.js.

import { html, nothing } from "lit";
import type { LivePlain } from "../dress/plain.js";
import { type LiveDraw, type LiveStill, artId, clamp } from "../kit.js";
import { widthOf } from "../switch-parts.js";
import { digits } from "../words.js";
import { F, NA, type Warm, doing, inkOn, lin, mix, nm, nowLine, nowOf, picture, rad, rect, restOf, roomName, row, sub, val, valSize, valueWidth, warmColor, warmOf, warmStops } from "./climate-parts.js";

const gone = (s: Warm): string => (s.gone ? NA : "");

// ── radiator: more ribs glow, the warmer you want it ─────────────────────

const radiator: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = warmOf(t, { now: 67, target: 71 });
  const a = s.act > 0;
  const [y0, y1] = [w ? 43 : 62, b.h - (w ? 9 : 15)];
  const [x0, x1] = [w ? 11 : 16, b.w - (w ? 22 : 36)];
  const H = y1 - y0;
  const N = Math.floor((x1 - x0) / (w ? 14.5 : 21));
  const P = (x1 - x0) / N;
  const rw = P - (w ? 1.4 : 2);
  const u = artId("clrad");
  // Only heat lights a rib: at least one, at most all.
  const heats = s.target !== undefined && s.act >= 0 && s.mode !== "Cool" && s.mode !== "Dry" && s.mode !== "Fan";
  const L = heats ? clamp(Math.round(((s.target! - (s.celsius ? 14 : 57)) / (s.celsius ? 11.5 : 21)) * N), 1, N) : 0;
  let ribs = "";
  let feet = "";
  for (let i = 0; i < N; i++) {
    const x = x0 + i * P;
    const r = F(rw / 2);
    const hot = i < L;
    const o = hot && a;
    const sl = rw * 0.17;
    const sy = y0 + rw * 0.85;
    const sh = H - rw * 1.7;
    ribs += `${rect(x, y0, rw, H, r, `url(#${u}i)`)}${o ? rect(x, y0, rw, H, r, `url(#${u}h)`) : ""}${rect(x + rw / 2 - sl / 2, sy, sl, sh, F(sl / 2), o ? "#5e1508" : "#0b0a0c", `opacity="${o ? 0.8 : 0.66}"`)}${hot && !a ? rect(x + rw / 2 - sl / 2, sy, sl, sh, F(sl / 2), `url(#${u}e)`) : ""}${rect(x + rw * 0.17, sy, w ? 1 : 1.5, sh, 0.7, "#fff", 'opacity=".34"')}${rect(x + rw * 0.66, sy, w ? 0.8 : 1.1, sh, 0.5, "#fff", 'opacity=".16"')}<path d="M${F(x + rw * 0.24)} ${F(y0 + rw * 0.42)}Q${F(x + rw * 0.5)} ${F(y0 + rw * 0.1)} ${F(x + rw * 0.76)} ${F(y0 + rw * 0.42)}" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="${w ? 1 : 1.4}" stroke-linecap="round"/>`;
  }
  for (const i of [0, N - 1]) feet += rect(x0 + i * P + rw * 0.2, y1 - 4, rw * 0.6, w ? 8 : 11, 2, "#4a4d55");
  const vx = x1 + (w ? 6 : 11);
  const vy = y0 + H * 0.84;
  const cap = vx - (w ? 4 : 6.5);
  const now = nowOf(s);
  return {
    cls: gone(s),
    body: html`${picture(b, `<defs>${lin(`${u}i`, [[0, "#3a3d44"], [0.22, "#989da6"], [0.42, "#5e626b"], [0.6, "#777b84"], [1, "#24262b"]], false)}${lin(`${u}h`, [[0, "#ffc56b"], [0.35, "#ff8a35"], [0.8, "#e2481f"], [1, "#8d2413"]])}${lin(`${u}e`, [[0, "#ffb264"], [1, "#e0531f"]])}${rad(`${u}g`, [[0, "#ff7a2c", 0.62], [0.55, "#ff6a20", 0.2], [1, "#ff6a20", 0]])}</defs>
${a && L > 0 ? `<ellipse cx="${F(x0 + (L * P) / 2)}" cy="${F(y0 + H * 0.5)}" rx="${F(Math.max(20, L * P * 0.85))}" ry="${F(H * 0.95)}" fill="url(#${u}g)"/>` : ""}${rect(0, y1 - (w ? 6 : 9), b.w, b.h, 0, "#17181b")}${rect(0, y1 - (w ? 6 : 9), b.w, 1, 0, "#fff", 'opacity=".09"')}${feet}
${rect(x0 + 4, y0 + H * 0.13, x1 - x0 - 8, w ? 5 : 7, 2, "#4d5058")}${rect(x0 + 4, y0 + H * 0.81, x1 - x0 - 8, w ? 5 : 7, 2, "#4d5058")}
<path d="M${F(x1 - 4)} ${F(vy)}H${F(vx)}V${F(b.h)}" fill="none" stroke="#7d818a" stroke-width="${w ? 3.5 : 5}" stroke-linejoin="round"/>${rect(cap, vy - (w ? 14 : 23), w ? 8 : 13, w ? 15 : 24, w ? 2.5 : 4, "#eceae5")}${[0, 1, 2, 3].map((i) => rect(cap, vy - (w ? 11.5 : 19) + i * (w ? 2.8 : 4.6), w ? 8 : 13, 1, 0, "#0000002e")).join("")}${ribs}`)}<div class="pad">${row(t, roomName(t), [s.line, s.short], now === "" ? nothing : html`<div class="val ink">${now}</div>`, valueWidth(now, valSize(b)))}</div>`,
  };
};

// ── color chips: a room is one color ─────────────────────────────────────

const colorchip: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = warmOf(t, { now: 67, target: 71 });
  const ground = s.now === undefined ? "#3a3b41" : warmColor(s.now, warmStops(s.celsius));
  const px = b.w - (w ? 14 : 22);
  const size = w ? 16 : 21;
  const arrow = s.now !== undefined && s.act !== 0;
  return {
    vars: `--k:${ground};--i:${inkOn(ground)}`,
    body: html`<div class="pad"><div class="row" style="justify-content:space-between;gap:2px">${s.now === undefined ? html`<div style=${`line-height:${w ? 17 : 22}px`}>${sub(b, px, s.gone ? [s.line, s.short] : [doing(s)], { style: "color:inherit;line-height:inherit" })}</div>` : val(nowOf(s), px - (arrow ? (w ? 11 : 15) : 0), size)}${arrow ? html`<span style="opacity:.75">${t.symbol(s.act > 0 ? "chevron.up" : "chevron.down", w ? 9 : 13)}</span>` : nothing}</div>${nm(b, roomName(t), px)}</div>`,
  };
};

// ── in words ─────────────────────────────────────────────────────────────

/** How far the room is from what is wanted: under is less than zero, and
 * anything between two targets is right. */
function offBy(s: Warm): number | undefined {
  if (s.now === undefined) return undefined;
  if (s.range !== undefined) return s.now < s.range[0] ? s.now - s.range[0] : s.now > s.range[1] ? s.now - s.range[1] : 0;
  return s.target === undefined ? undefined : s.now - s.target;
}
export function feelOf(s: Warm): string {
  if (s.gone) return "No answer";
  if (s.off) return s.now === undefined ? "Off" : s.now < (s.celsius ? 19 : 66) ? "Chilly" : s.now < (s.celsius ? 23.5 : 74) ? "Fine as it is" : "Hot in here";
  const off = offBy(s);
  if (off === undefined) return s.target === undefined ? s.line : s.act > 0 ? "Heating" : s.act < 0 ? "Cooling" : "On";
  const [far, near] = s.celsius ? [3, 0.8] : [5, 1.5];
  return off <= -far ? "Cold" : off <= -near ? "A bit cold" : off < near ? (s.mode === "Cool" ? "Cool enough" : "Warm enough") : off < far ? "A bit warm" : "Too warm";
}
/** "64°, heating to 66°", and why there is none. */
function feelLines(s: Warm): string[] {
  if (s.gone) return ["Not reachable now", "Offline"];
  if (s.now === undefined) return [s.line, s.short];
  // The mode is the big word already.
  if (s.target === undefined && !s.off) return [nowOf(s)];
  return [`${nowOf(s)}, ${s.line.toLowerCase()}`, `${nowOf(s)}, ${s.short.toLowerCase()}`];
}
const feelColor = (s: Warm): string => {
  const off = offBy(s);
  if (s.gone) return "#ffffff80";
  // Further than the room itself, so a bit cold is seen.
  return s.off || off === undefined ? "#ffffff" : mix(warmColor(s.now! + off * 1.4 + (s.celsius ? 0.55 : 1), warmStops(s.celsius)), "#ffffff", 0.26);
};

const warmwords: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = warmOf(t, { now: 64, target: 66 });
  const big = `${feelOf(s)}.`;
  const room = b.w - (w ? 20 : 34);
  // The letters stand closer than those of the lines are measured.
  const size = Math.min(w ? 27 : 39, room / (widthOf(big, 1) - big.length * 0.045));
  const name = roomName(t);
  const lines = feelLines(s);
  const first = name.replace(/\s+room$/i, "");
  const less = s.slides && !s.off;
  const buttons = html`<div class="bt" style=${w ? "flex:1" : ""}><div class=${`btn${less ? "" : " no"}`}>Cooler</div><div class=${`btn${s.slides ? "" : " no"}`}>Warmer</div></div>`;
  const px = room - 8 - 194;
  return {
    vars: `--k:${feelColor(s)}`,
    body: html`<div class="pad" style=${w ? "" : "padding:18px 14px 14px 20px"}><div class="wd" style=${`font-size:${size.toFixed(1)}px`}>${big}</div>${w ? s.gone ? nm(b, name, room, "margin-top:5px", "sub") : sub(b, room, [...lines.map((one) => `${name} ${one}`), ...lines.map((one) => `${first} ${one}`), ...lines].map((one) => one.replace(/ (Set|At|Heating|Cooling|Off)\b/, (word) => word.toLowerCase())), { style: "margin-top:5px" }) : nothing}<div class="end row" style="gap:8px">${w ? nothing : html`<div class="col sp">${nm(b, name, px)}${sub(b, px, lines)}</div>`}${buttons}</div></div>`,
  };
};

const warmwordsPlain = (t: LiveDraw): LivePlain => {
  const s = warmOf(t, { now: 64, target: 66 });
  return {
    kind: { is: "words" }, icon: t.icon, name: roomName(t), value: s.gone ? "?" : feelOf(s), unit: "", line: s.gone ? s.line : feelLines(s)[0]!, tone: s.act > 0 ? "warm" : s.act < 0 ? "cool" : "rest", isGone: s.gone,
    buttons: s.slides ? [{ id: "-", icon: "minus", word: "Cooler" }, { id: "+", icon: "plus", word: "Warmer" }] : [],
  };
};

// ── roller: numbers on a ribbed wheel, half of it out of the wall ─────────

const heatroller: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = warmOf(t, { now: 68, target: 72 });
  const H = b.h - (w ? 34 : 54);
  const R0 = H / 2;
  const cy = H / 2;
  const u = artId("clrol");
  const m = w ? 7 : 10;
  const wd = b.w - 2 * m;
  // Off, it stands at what a slide would start from.
  const kept = s.target ?? (t.entity?.attributes?.temperature as unknown);
  const at = typeof kept === "number" && Number.isFinite(kept) ? kept : Math.round(restOf(s));
  const one = s.step < 1 ? 0.5 : 1;
  const c = at / one;
  const st = 0.42;
  const place = (v: number) => cy + R0 * Math.sin((v - c) * st);
  let wheel = "";
  for (let i = 0; i <= 40; i++) {
    const v = Math.floor(c - 4) + i * 0.2;
    const q = (v - c) * st;
    if (Math.abs(q) > 1.5) continue;
    const yy = place(v);
    const k = Math.cos(q);
    for (const x of [m, m + wd - m]) wheel += `<path d="M${F(x)} ${F(yy)}h${m}" stroke="#000" stroke-opacity="${F(k * 0.75)}" stroke-width="${F((w ? 1.6 : 2.6) * k + 0.3)}"/><path d="M${F(x)} ${F(yy + (w ? 1.1 : 1.9) * k)}h${m}" stroke="#fff" stroke-opacity="${F(k * 0.34)}" stroke-width="${F(0.8 * k + 0.1)}"/>`;
  }
  const label = (v: number) => digits(v * one, 1);
  // The wheel's own room between its ribs.
  const size = Math.min(w ? 20 : 28, (wd - 2 * m - 3) / Math.max(widthOf(label(Math.floor(c) + (one < 1 ? 0.5 : 0)), 1), one < 1 ? widthOf("20.5", 1) : 1.3));
  for (let v = Math.ceil(c - 3.4); v <= c + 3.4; v++) {
    const q = (v - c) * st;
    if (Math.abs(q) > 1.35 || v * one < s.low || v * one > s.high) continue;
    const k = Math.cos(q);
    const here = Math.abs(v - c) < 0.5;
    wheel += `<g transform="translate(${F(b.w / 2)} ${F(place(v))}) scale(1 ${k.toFixed(2)})"><text y="${F(size * 0.36)}" text-anchor="middle" font-size="${F(size)}" font-weight="600" letter-spacing="-.8" fill="${here && s.act !== 0 ? (s.act > 0 ? "#ff9c52" : "#7cc0ff") : "#fff"}" opacity="${here ? (s.target === undefined ? 0.4 : 1) : (0.2 + 0.42 * k ** 3).toFixed(2)}">${label(v)}</text></g>`;
  }
  const [aw, ah] = [w ? 6 : 9, w ? 4 : 6];
  const out = w ? 5 : 7;
  const px = b.w - 8;
  const now = nowOf(s);
  return {
    cls: gone(s),
    body: html`${picture(b, `<defs>${lin(`${u}d`, [[0, "#08090b"], [0.2, "#1d1f25"], [0.44, "#4b4f59"], [0.54, "#474b55"], [0.82, "#1c1e24"], [1, "#08090b"]])}${lin(`${u}e`, [[0, "#0d0e11"], [0.1, "#0d0e11", 0.72], [0.3, "#0d0e11", 0], [0.72, "#0d0e11", 0], [0.9, "#0d0e11", 0.72], [1, "#0d0e11"]])}</defs>${rect(m, 0, wd, H, 3, `url(#${u}d)`)}${wheel}${rect(m, 0, wd, H, 3, `url(#${u}e)`)}<path d="M${m - out} ${F(cy - ah)}l${aw} ${ah}l-${aw} ${ah}z" fill="#fff"/><path d="M${F(b.w - m + out)} ${F(cy - ah)}l-${aw} ${ah}l${aw} ${ah}z" fill="#fff"/>`)}<div class="ft"></div><div class="pad" style=${`padding:0 4px ${w ? 6 : 11}px;text-align:center`}><div class="end">${nm(b, roomName(t), px)}${sub(b, px, s.gone ? [s.line, s.short] : s.off ? [now === "" ? "Off" : `Off, ${now}`, "Off"] : [nowLine(s), now === "" ? doing(s) : now])}</div></div>`,
  };
};

export const roomStills = { radiator, colorchip, warmwords, heatroller };
export const roomPlain = { warmwords: warmwordsPlain };

export const roomStyles = `
.root .k-radiator{background:linear-gradient(#3a3b41,#27282d)}
.root .k-colorchip{background:var(--k);color:var(--i)}.k-colorchip .pad{padding:8px 11px 6px;justify-content:space-between}.wx .k-colorchip .pad{padding:5px 7px}
.k-warmwords .wd{line-height:1;letter-spacing:-.045em;font-weight:500;white-space:nowrap;color:var(--k)}.k-warmwords .bt{display:flex;gap:8px;flex:none}.wx .k-warmwords .bt{gap:5px}.k-warmwords .bt .btn{padding:0 17px}.k-warmwords .bt .no{opacity:.35}.wx .k-warmwords .bt .btn{flex:1;padding:0}
.root .k-heatroller{background:#0d0e11}.k-heatroller .ft{position:absolute;left:0;right:0;bottom:0;height:62px;background:#17181cf2}.wx .k-heatroller .ft{height:38px}
`;
