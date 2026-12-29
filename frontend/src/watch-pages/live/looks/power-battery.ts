// What is stored: the home battery as a jar of light and as a candle, and the
// car at an old gas pump. Boards 16D, 16E and 16K of the mock.

import { html, nothing } from "lit";
import type { LiveEntity } from "../../live-tiles.js";
import { minutesOf } from "../art.js";
import { type LiveDraw, type LiveStill, clamp, isGone, numberOf } from "../kit.js";
import { hourWords } from "../words.js";
import { BAT, NO_READING, cls, drums, esc, f, foot, frameOf, hourOf, isLow, lg, lowRow, middle, names, mix, money, numberOption, powerOf, priceUnit, random, readingOf, rg, svg } from "./power-kit.js";

const percentOf = (entity: LiveEntity | undefined): number | undefined => {
  const value = isGone(entity) ? undefined : numberOf(entity);
  return value === undefined ? undefined : clamp(value, 0, 100);
};

// ── a jar of light ───────────────────────────────────────────────────────

export const glowjar: LiveStill = (t) => {
  const v = t.sample ? 68 : percentOf(t.entity);
  const keep = t.sample ? 20 : percentOf(t.role("reserve")[0]);
  const off = v === undefined;
  const value = off ? NO_READING : `${Math.round(v)}%`;
  if (isLow(t)) return lowRow(t, "battery.75percent", names(t, "Battery"), value, off);
  const b = frameOf(t);
  const { W, H, w, id } = b;
  const full = v ?? 0;
  const low = !off && full <= (keep ?? numberOption(t, "under") ?? 20);
  const [c, c2, hi, md] = low ? ["#ff8a3a", "#8f2c14", "#ffe3b0", "#ffc27a"] : ["#d3ec5c", "#4f8a2c", "#fcffd9", "#f1fb9c"];
  const top = w ? 7 : 12;
  const bot = H - (w ? 28 : 57);
  const jw = Math.min(W - (w ? 30 : 28), (bot - top) * 0.76);
  const [cx, l, r] = [W / 2, W / 2 - jw / 2, W / 2 + jw / 2];
  const nk = top + (w ? 9 : 13);
  const sh = nk + (w ? 8 : 13);
  const q = w ? 9 : 14;
  const yy = (n: number) => bot - 3 - ((bot - 3 - sh) * n) / 100;
  const jar = `M${f(l + jw * 0.13)} ${f(nk)}C${f(l + jw * 0.13)} ${f(nk + 6)} ${f(l)} ${f(nk + 4)} ${f(l)} ${f(sh + 4)}V${f(bot - q)}Q${f(l)} ${f(bot)} ${f(l + q)} ${f(bot)}H${f(r - q)}Q${f(r)} ${f(bot)} ${f(r)} ${f(bot - q)}V${f(sh + 4)}C${f(r)} ${f(nk + 4)} ${f(r - jw * 0.13)} ${f(nk + 6)} ${f(r - jw * 0.13)} ${f(nk)}Z`;
  const R = random(13);
  const sparks = Array.from({ length: w ? 12 : 26 }, () => [l + jw * (0.13 + 0.74 * R()), R(), 0.8 + R() * 1.7] as const);
  const [y, ky] = [yy(full), yy(keep ?? 0)];
  const tag = f(Math.min(-1, bot - ky - 20));
  const lit = full > 0;
  return { cls: cls(b, off), body: html`${svg(b, `<defs>${rg(id + "g", [[0, c, 0.42], [1, c, 0]], `cx="${f(cx)}" cy="${f((y + bot) / 2)}" r="${f(jw * 1.05)}" gradientUnits="userSpaceOnUse"`)}${lg(id + "l", [[0, hi, 0.95], [0.07, md, 0.8], [0.3, c, 0.5], [0.75, mix(c, c2, 0.5), 0.36], [1, c2, 0.5]])}${rg(id + "n", [[0, hi, 0.95], [0.25, md, 0.6], [0.6, c, 0.22], [1, c, 0]])}${rg(id + "f", [[0, "#fff"], [0.3, hi, 0.95], [1, c, 0]])}${lg(id + "t", [[0, "#e6d2ae"], [0.5, "#b79664"], [1, "#7f6239"]])}${lg(id + "h", [[0, "#fff", 0.34], [0.16, "#fff", 0.05], [0.8, "#fff", 0], [1, "#fff", 0.2]], 'x2="1" y2="0"')}<clipPath id="${id}c"><path d="${jar}"/></clipPath></defs>
<rect width="${f(W)}" height="${f(H)}" fill="url(#${id}g)" opacity="${f((full / 100) * 0.95 + 0.05, 2)}"/><path d="${jar}" fill="#ffffff12"/><g clip-path="url(#${id}c)">${lit ? `<g transform="translate(0 ${f(y)})"><rect width="${f(W)}" height="${f(H)}" fill="url(#${id}l)" opacity=".95"/><ellipse cx="${f(cx)}" cy="${f((bot - y) * 0.48)}" rx="${f(jw * 0.62)}" ry="${f((bot - y) * 0.5)}" fill="url(#${id}n)"/><ellipse cx="${f(cx)}" cy="0" rx="${f(jw / 2)}" ry="${w ? 2.5 : 4}" fill="${hi}" opacity=".95"/></g>
${sparks.map(([x, k, z]) => `<circle cx="${f(x)}" cy="${f(y + 5 + Math.max(0, bot - y - 12) * k)}" r="${f(z * (w ? 1.7 : 2.5))}" fill="url(#${id}f)" opacity=".9"/>`).join("")}${sparks.slice(0, w ? 3 : 5).map(([x, k, z]) => `<circle cx="${f(x)}" cy="${f(y - 6 - (y - sh) * k * 0.7)}" r="${f(z * (w ? 1.6 : 2.3))}" fill="url(#${id}f)"/>`).join("")}` : ""}</g>
<path d="${jar}" fill="url(#${id}h)" stroke="#ffffff66" stroke-width="1.2"/><rect x="${f(l + jw * 0.09)}" y="${f(top)}" width="${f(jw * 0.82)}" height="${f(nk - top)}" rx="${w ? 2.5 : 3.5}" fill="url(#${id}t)"/>
${keep ? `<g transform="translate(0 ${f(ky)})"><path d="M${f(l - 1)} 0Q${f(cx)} ${w ? 3 : 5} ${f(r + 1)} 0" fill="none" stroke="#f3e4c4" stroke-width="${w ? 1.6 : 2.2}"/>${w ? `<circle cx="${f(cx)}" cy="2" r="3" fill="#fff"/>` : `<rect x="${f(cx - 17)}" y="${tag}" width="34" height="19" rx="4" fill="#f6ead0"/><text x="${f(cx)}" y="${f(tag + 14)}" text-anchor="middle" font-size="12" font-weight="700" fill="#4a3b20">${Math.round(keep)}%</text>`}</g>` : ""}`)}${middle(b, value, off || w ? "" : "in the battery")}` };
};

// ── a candle ─────────────────────────────────────────────────────────────

interface Wax { off: boolean; v: number; hours: number | undefined; words: string; sub: string }
/** The day it ends: a weekday, and from a week on a date, for the same weekday
 * is then also a nearer one. */
export function lastDay(end: Date, now = new Date()): string {
  const midnight = (day: Date) => new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime();
  const days = Math.round((midnight(end) - midnight(now)) / 86_400_000);
  return end.toLocaleDateString(undefined, days > 6 ? { month: "short", day: "numeric" } : { weekday: "long" });
}
/** How long the battery lasts: what it says itself, else what is in it over what
 * the house takes out now. While it fills or rests it has no end. */
function waxOf(t: LiveDraw): Wax {
  const until = (v: number, hours: number): Wax => {
    const end = hourOf(t) + hours;
    const words = hours > 24 ? `Until ${lastDay(new Date(Date.now() + hours * 3_600_000))}` : `Until ${hours < 3 ? hourWords(Math.round(end * 6) / 6) : hourWords(Math.round(end))}`;
    return { off: false, v, hours, words, sub: `${Math.round(v)}% left` };
  };
  if (t.sample) return until(68, 6.5);
  const v = percentOf(t.entity);
  if (v === undefined) return { off: true, v: 60, hours: undefined, words: NO_READING, sub: "" };
  const plain = (words: string, sub = ""): Wax => ({ off: false, v, hours: undefined, words, sub });
  if (v < 1) return plain("Empty");
  const out = powerOf(t, "battery");
  if (out !== undefined && out < -0.05) return plain(v >= 99 ? "Full" : "Filling", `${Math.round(v)}% full`);
  const left = isGone(t.role("left")[0]) ? undefined : minutesOf(t.role("left")[0]);
  if (left !== undefined && left > 0 && (out === undefined || out >= 0.05)) return until(v, left / 60);
  const stored = readingOf(t.role("stored")[0]);
  // What a person typed goes before the Energy settings.
  const holds = numberOption(t, "holds") ?? t.energy?.holds ?? (stored === undefined ? undefined : stored / (v / 100));
  if (out === undefined || out < 0.05 || holds === undefined) return plain(v >= 99 ? "Full" : `${Math.round(v)}% left`);
  const spare = (stored ?? (v / 100) * holds) - ((percentOf(t.role("reserve")[0]) ?? 0) / 100) * holds;
  return spare <= 0 ? plain(`${Math.round(v)}% left`) : until(v, spare / out);
}

export const nightcandle: LiveStill = (t) => {
  const s = waxOf(t);
  if (isLow(t)) return lowRow(t, "flame.fill", s.hours === undefined ? names(t, "Battery") : [...names(t, "Battery lasts"), "Battery"], s.words, s.off);
  const b = frameOf(t);
  const { W, H, w, id } = b;
  const base = H - (w ? 40 : 65);
  const tall = Math.max(10, ((base - (w ? 28 : 45)) * s.v) / 100);
  const cw = w ? 20 : 28;
  const cx = w ? 30 : 40;
  const y = base - tall;
  const lit = !s.off && s.v > 1;
  const now = hourOf(t);
  const marks: [number, string][] = [];
  if (s.hours !== undefined && s.hours <= 24) {
    const k = tall / s.hours;
    const step = [1, 2, 3, 4, 6].find((n) => n * k >= (w ? 14 : 15)) ?? 6;
    for (let h = Math.ceil(now / step) * step; h < now + s.hours - 0.3; h += step) {
      const my = y + (h - now) * k;
      if (my - y > 5 && base - my > (w ? 12 : 15)) marks.push([my, hourWords(h)]);
    }
  }
  const [x0, x1] = [cx - cw / 2, cx + cw / 2];
  const flame = `M0 0C${w ? -5 : -7} -3 ${w ? -4 : -6} ${w ? -10 : -14} 0 ${w ? -19 : -28}C${w ? 4 : 6} ${w ? -10 : -14} ${w ? 5 : 7} -3 0 0Z`;
  const lip = w ? 8 : 11;
  return { cls: cls(b, s.off), body: html`${svg(b, `<defs>${rg(id + "g", [[0, "#ffb454", 0.75], [0.4, "#ff9838", 0.25], [1, "#ff8a2a", 0]], `cx="${cx}" cy="${f(y - 12)}" r="${w ? 62 : 98}" gradientUnits="userSpaceOnUse"`)}${lg(id + "c", [[0, "#fff1d2"], [0.14, "#f8dfb0"], [1, "#c9b08a"]])}${lg(id + "e", [[0, "#000", 0], [0.65, "#000", 0], [1, "#000", 0.32]], 'x2="1" y2="0"')}${lg(id + "f", [[0, "#fff3b8"], [0.45, "#ffc24a"], [0.85, "#ff8a2a"], [1, "#5d8bff"]])}${lg(id + "b", [[0, "#e5bd6c"], [0.5, "#a87a31"], [1, "#5d4119"]])}</defs>${lit ? `<rect width="${f(W)}" height="${f(H)}" fill="url(#${id}g)"/>` : ""}
${marks.map(([my, words]) => `<path d="M${x0} ${f(my)}H${x1 + (w ? 5 : 8)}" stroke="#a98e64" stroke-width="1.3"/><text x="${x1 + (w ? 9 : 13)}" y="${f(my + 4)}" font-size="${w ? 11 : 12}" font-weight="600" fill="#f5dfb8" opacity=".85">${words}</text>`).join("")}
<rect x="${x0}" y="${f(y)}" width="${cw}" height="${f(tall)}" fill="url(#${id}c)"/>${marks.map(([my]) => `<path d="M${x0} ${f(my)}q${cw / 2} 2.5 ${cw} 0" stroke="#a58a5e" stroke-width="1.3" fill="none"/>`).join("")}<rect x="${x0}" y="${f(y)}" width="${cw}" height="${f(tall)}" fill="url(#${id}e)"/>
<path d="M${x0} ${f(y)}h${cw}v${w ? 5 : 8}q0 3-2.5 3t-2.5-3q0-3-3-3t-3 2H${x0}Z" fill="#fff3d6"/><ellipse cx="${cx}" cy="${f(y)}" rx="${cw / 2}" ry="${w ? 2.6 : 3.8}" fill="${lit ? "#ffe3a0" : "#e8d7b2"}"/><path d="M${cx} ${f(y)}v${w ? -5 : -7}" stroke="#3a2a1c" stroke-width="${w ? 1.5 : 2}" stroke-linecap="round"/>${lit ? `<path transform="translate(${cx} ${f(y - (w ? 3 : 4))})" d="${flame}" fill="url(#${id}f)"/>` : ""}
<path d="M${f(cx - cw * 0.95)} ${f(base - 1)}h${f(cw * 1.9)}q0 ${w ? 6 : 8}-${lip} ${w ? 6 : 8}H${f(cx - cw * 0.95 + lip)}q-${lip} 0-${lip}-${w ? 6 : 8}Z" fill="url(#${id}b)"/><path d="M${f(cx + cw * 0.9)} ${f(base + 2)}q${w ? 9 : 13}-${w ? 7 : 10} ${w ? 10 : 14} 1t-${w ? 13 : 18} ${w ? 3 : 4}" fill="none" stroke="#c4953f" stroke-width="${w ? 2 : 2.6}" stroke-linecap="round"/>`)}${foot(b, s.words, w ? "" : s.sub)}` };
};

// ── the car at the pump ──────────────────────────────────────────────────

interface Pump {
  off: boolean;
  /** Charging; and whether a car is there at all. */
  on: boolean;
  here: boolean;
  full: boolean;
  v: number | undefined;
  limit: number | undefined;
  /** What the rollers show, the upper one with one digit after its point. */
  kwh: number | undefined;
  power: number | undefined;
  cost: number | undefined;
  code: string;
  by: string;
}
const CHARGES = /^(on|charging|true|active|in[ _]?progress)$/i;
const DONE = /^(charged|complete[d]?|full|finished|done)$/i;
export function pumpOf(t: LiveDraw): Pump {
  if (t.sample) return { off: false, on: true, here: true, full: false, v: 62, limit: 80, kwh: 3.2, power: undefined, cost: 1.02, code: "$", by: "1:17 AM" };
  // The tile's own thing is the switch, or what says that it charges.
  const own = t.entity;
  const isSwitch = own !== undefined && /^(switch|input_boolean)\./.test(own.entity_id);
  const charging = isSwitch || own === undefined ? t.role("charging")[0] : own;
  const start = isSwitch ? own : t.role("start")[0];
  const known = [charging, start].filter((one) => !isGone(one));
  const power = powerOf(t, "power");
  const v = percentOf(t.role("level")[0]);
  // "Charging target current" is a number of amps and no limit in percent.
  const limit = /^%?$/.test(String(t.role("limit")[0]?.attributes?.unit_of_measurement ?? "").trim()) ? percentOf(t.role("limit")[0]) : undefined;
  const plug = t.role("plug")[0];
  const here = isGone(plug) || plug?.state !== "off";
  const says = isGone(charging) ? undefined : String(charging!.state);
  const watts = charging?.attributes?.device_class === "power" ? numberOf(charging) : undefined;
  const flows = power === undefined ? undefined : power > 0.05;
  const on = here && (watts !== undefined ? watts > 0 : says !== undefined ? CHARGES.test(says) || (charging!.entity_id.startsWith("sensor.") && !DONE.test(says) && (power ?? 0) > 0.1) : flows ?? start?.state === "on");
  const full = here && ((says !== undefined && DONE.test(says)) || (v !== undefined && limit !== undefined && v >= limit));
  const kwh = readingOf(t.role("energy")[0]);
  // The price of each hour it charged is in the history: by the price now.
  const tariff = t.role("price")[0];
  const price = isGone(tariff) ? undefined : numberOf(tariff);
  const { code, per } = priceUnit(tariff);
  const ready = isGone(t.role("ready")[0]) ? undefined : minutesOf(t.role("ready")[0]);
  return {
    off: known.length === 0 && power === undefined, on: on && !full, here, full, v, limit, kwh, power: kwh === undefined ? power : undefined,
    cost: price === undefined || kwh === undefined ? undefined : price * per * kwh, code: money(0, code, true).replace(/[\d.,\s]/g, "").slice(0, 3),
    by: ready === undefined || ready <= 0 ? "" : hourWords(hourOf(t) + ready / 60, true),
  };
}

export const chargepump: LiveStill = (t) => {
  const s = pumpOf(t);
  const lim = s.limit === undefined ? "" : `${Math.round(s.limit)}%`;
  const title = s.off ? NO_READING : !s.here ? "No car here" : s.full ? "Charged" : s.on ? "Charging the car" : "Not charging";
  const short = s.off ? NO_READING : !s.here ? "No car" : s.full ? "Charged" : s.on ? (lim === "" ? "Charging" : `To ${lim}`) : "Stopped";
  if (isLow(t)) return lowRow(t, "ev.charger.fill", names(t, "Car"), s.off || !s.here || s.v === undefined ? short : `${Math.round(s.v)}%`, s.off);
  const b = frameOf(t, t.box.h < 180);
  const { W, H, w, id } = b;
  const k = w ? 0.62 : 1;
  const [bw, x, gl] = [w ? 58 : 106, w ? 9 : 16, w ? 9 : 15];
  const ty = (w ? 6 : 12) + gl * 1.55;
  const by = H - (w ? 30 : 57);
  const body = by - ty;
  const cx = x + bw / 2;
  const [dh, dw, z, q, pad] = w ? [13, 12, 11, 8, 5] : [20, 14, 14.5, 14, 8];
  const wy = ty + pad;
  const has = s.off || !s.here ? undefined : s.v;
  const both = s.cost !== undefined || s.off;
  const winH = w ? dh + 8 : both ? dh * 2 + 25 : dh + 16;
  const gy = wy + winH + (w ? 5 : 9);
  const gh = Math.max(8, by - gy - (w ? 6 : 10));
  const gw = w ? 14 : 22;
  const gx = x + bw - pad - gw - (w ? 1 : 3);
  const lv = (v: number) => gy + gh - (gh * v) / 100;
  const hx = x + bw;
  const hose = s.on ? `M${f(hx)} ${f(ty + body * 0.3)}C${f(hx + 22 * k)} ${f(ty + body * 0.34)} ${f(hx + 10 * k)} ${f(by - 2 * k)} ${f(hx + 30 * k)} ${f(by - 6 * k)}S${f(W - 22 * k)} ${f(ty + body * 0.62)} ${f(W + 6)} ${f(ty + body * 0.52)}`
    : `M${f(hx)} ${f(ty + body * 0.3)}C${f(hx + 16 * k)} ${f(ty + body * 0.5)} ${f(hx + 4 * k)} ${f(by - 3 * k)} ${f(hx + 20 * k)} ${f(by - 6 * k)}S${f(hx + 36 * k)} ${f(ty + body * 0.5)} ${f(hx + 22 * k)} ${f(ty + body * 0.34)}`;
  // The kWh, or with no meter for them the power now.
  const upper = Math.min(999.9, s.kwh ?? s.power ?? 0).toFixed(1).padStart(4, "0");
  const lower = Math.min(99.99, s.cost ?? 0).toFixed(2);
  const unit = s.kwh === undefined && s.power !== undefined ? "kW" : "kWh";
  const wide = (digits: string) => digits.replace(".", "").length * dw + 9;
  const rolls = w ? (s.cost !== undefined ? drums(lower, cx - wide(lower) / 2, wy + 2, dw, dh, z, 2) : drums(upper, cx - wide(upper) / 2, wy + 2, dw, dh, z, 1))
    : html`${drums(upper, x + pad + 4, wy + 5, dw, dh, z, 1)}${both ? drums(lower, x + pad + 4, wy + dh + 13, dw, dh, z, 2) : nothing}`;
  const label = (y: number, words: string) => `<text x="${f(x + bw - pad - 5)}" y="${f(y)}" text-anchor="end" font-size="12" font-weight="600" fill="#ffffffb0">${esc(words)}</text>`;
  const sign = gl * 1.24;
  return { cls: cls(b, s.off, s.on ? "on" : ""), body: html`${svg(b, `<defs>${lg(id + "e", [[0, "#fbf8ef"], [0.35, "#e9e4d6"], [1, "#a49d8b"]], 'x2="1" y2=".25"')}${lg(id + "g", [[0, "#2f7d58"], [1, "#144430"]], 'x2="1" y2=".4"')}${rg(id + "l", s.on ? [[0, "#fff"], [0.55, "#d6ffe6"], [1, "#6fe0a0"]] : [[0, "#c9cdd4"], [1, "#7c818b"]])}${rg(id + "a", [[0, BAT, 0.65], [1, BAT, 0]])}${lg(id + "f", [[0, "#9df5c1"], [0.1, BAT], [1, "#1d8a50"]])}${lg(id + "t", [[0, "#fff", 0.55], [0.35, "#fff", 0.05], [1, "#fff", 0.2]], 'x2="1" y2="0"')}<clipPath id="${id}c"><rect x="${f(gx)}" y="${f(gy)}" width="${gw}" height="${f(gh)}" rx="${w ? 4 : 7}"/></clipPath></defs>
${s.on ? `<circle cx="${f(cx)}" cy="${f(ty - gl * 0.55)}" r="${f(gl * 2.6)}" fill="url(#${id}a)" opacity=".9"/>` : ""}<path d="${hose}" fill="none" stroke="#000" stroke-width="${f(8 * k)}" stroke-linecap="round" opacity=".35" transform="translate(1 3)"/><path d="${hose}" fill="none" stroke="#33363d" stroke-width="${f(7.5 * k)}" stroke-linecap="round"/><path d="${hose}" fill="none" stroke="#ffffff30" stroke-width="${f(1.5 * k)}" transform="translate(-1.5 -1.5)"/>${s.on ? `<path d="${hose}" fill="none" stroke="${BAT}" stroke-width="${w ? 2.2 : 3}" stroke-dasharray="7 33" stroke-linecap="round"/>` : `<path transform="translate(${f(hx + 13 * k)} ${f(ty + body * 0.2)}) scale(${k})" d="M0 0h13l3 9-4 20H2L4 12-6 9v-6z" fill="#4a4e57"/>`}
<ellipse cx="${f(cx)}" cy="${f(by + 1)}" rx="${f(bw * 0.62)}" ry="${w ? 2.5 : 4}" fill="#000" opacity=".4"/><rect x="${f(cx - gl * 0.55)}" y="${f(ty - 4)}" width="${f(gl * 1.1)}" height="6" fill="#8d8878"/><circle cx="${f(cx)}" cy="${f(ty - gl * 0.62)}" r="${gl}" fill="url(#${id}l)" stroke="#e9e4d6" stroke-width="${w ? 1.2 : 2}"/>
<path d="M${f(x)} ${f(ty + q)}q0-${q} ${q}-${q}h${f(bw - 2 * q)}q${q} 0 ${q} ${q}V${f(by)}H${f(x)}Z" fill="url(#${id}e)"/><path d="M${f(x)} ${f(gy - (w ? 2 : 4))}h${f(bw)}V${f(by)}H${f(x)}Z" fill="url(#${id}g)"/><rect x="${f(x - (w ? 2 : 4))}" y="${f(by - (w ? 3 : 5))}" width="${f(bw + (w ? 4 : 8))}" height="${w ? 4 : 7}" rx="2" fill="#6d6a60"/>
<rect x="${f(x + pad)}" y="${f(wy)}" width="${f(bw - 2 * pad)}" height="${f(winH - (w ? 0 : 4))}" rx="${w ? 3 : 5}" fill="#1b1c20"/>${w ? "" : label(wy + 20, unit) + (both ? label(wy + dh + 28, s.code) : "")}
${has === undefined && !s.off ? "" : `<rect x="${f(gx)}" y="${f(gy)}" width="${gw}" height="${f(gh)}" rx="${w ? 4 : 7}" fill="#07130d"/><g clip-path="url(#${id}c)"><rect x="${f(gx)}" y="${f(lv(has ?? 0))}" width="${gw}" height="${f(gh)}" fill="url(#${id}f)"/></g><rect x="${f(gx)}" y="${f(gy)}" width="${gw}" height="${f(gh)}" rx="${w ? 4 : 7}" fill="url(#${id}t)" stroke="#ffffff70" stroke-width="1"/>${s.limit === undefined ? "" : `<rect x="${f(gx - (w ? 3 : 5))}" y="${f(lv(s.limit) - 1.5)}" width="${gw + (w ? 6 : 10)}" height="3" rx="1.5" fill="#fff"/>`}`}
${has === undefined ? "" : `<text x="${f(x + pad + (w ? 0 : 2))}" y="${f(gy + gh / 2 + (w ? 4 : 7))}" font-size="${w ? 13 : 20}" font-weight="600" letter-spacing="-.5" fill="#fff">${Math.round(has)}<tspan font-size="${w ? 11 : 12}" fill="#ffffffc0">%</tspan></text>`}`)}
    <div class="pwb" style=${`left:${f(cx - sign / 2)}px;top:${f(ty - gl * 0.62 - sign / 2)}px;color:${s.on ? "#0f6b3c" : "#3a3d44"}`}>${t.symbol("bolt.fill", f(sign))}</div>${rolls}${w ? foot(b, short, "", "", "")
      : foot(b, title, s.off ? "" : !s.here ? "Plug it in to start" : s.full || lim === "" ? "" : s.on ? (s.by === "" ? `To ${lim}` : [`To ${lim} by ${s.by}`, `To ${lim}`]) : `Stops at ${lim}`, "", "")}` };
};

export const BATTERY_STYLES = `
.root .k-glowjar{background:linear-gradient(#23252b,#16171b)}.root .k-nightcandle{background:linear-gradient(#1f1c1c,#141214)}
.k-chargepump .pwb{position:absolute}`;
