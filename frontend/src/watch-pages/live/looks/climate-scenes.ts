// The stills of the looks that tell how a room feels and has been: the blanket,
// the bed and the test strip. The mock's drawings are in tiles/climate.js.

import { html, nothing } from "lit";
import type { LiveEntity } from "../../live-tiles.js";
import { tileKind } from "../../model.js";
import { inCelsius } from "../car.js";
import { choiceWords, heatOf } from "../climate.js";
import { type LiveStill, artId, clamp, isGone, numberOf } from "../kit.js";
import { digits, hourNow, hourWords, listOf, textOf } from "../words.js";
import { F, NA, lin, mix, nm, nowOf, picture, rect, restOf, roomName, row, spread, sub, valSize, valueWidth, warmColor, warmOf, warmStops } from "./climate-parts.js";

// ── blanket: seven days, a stitch for every hour or half of one ──────────

/** A plain week in a home, in °F: day 0 is six days ago, 6 is today. */
function plainWeek(day: number, hour: number): number {
  const late = day === 2 || day === 3;
  const up = late ? 10 : 9;
  const base = hour < 5.5 ? 62.5 : hour < up ? 62.5 + Math.min(1, (hour - 5.5) / 2.2) * 8 : hour < (late ? 10 : 16) ? 70.5 - (hour - 9) * 0.72 : hour < 22 ? (late ? 70.5 + Math.sin(hour) * 0.8 : 66 + Math.min(1, (hour - 16) / 2) * 5) : 70.5 - (hour - 22) * 3.6;
  return base + Math.sin(day * 2.3 + hour * 0.55) * 1.1 + (day === 4 ? -2.6 : day === 1 ? 1.4 : 0) * (hour > 9 && hour < 17 ? 1 : 0.35);
}

const knitblanket: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = warmOf(t, { now: 67, target: 70 });
  const u = artId("clknit");
  const [x0, x1] = [w ? 9 : 44, b.w - (w ? 9 : 16)];
  const [y0, y1] = [w ? 41 : 58, b.h - (w ? 10 : 27)];
  const rh = (y1 - y0) / 7;
  // A thermostat's past goes by hours, a sensor's by half hours.
  const n = w || !(s.sensor || t.sample || t.picked("temperature")) ? 24 : 48;
  const sw = (x1 - x0) / n;
  const z = rh * 0.3;
  const sr = rh / 2;
  const hour = t.sample ? 21.5 : clamp(hourNow(), 0.5, 23.5);
  // The past is Home Assistant's to tell and a still does not ask: a plain week
  // that ends at how warm it is now.
  const known = s.now !== undefined;
  const at = known ? s.now! : restOf(s);
  const past = (day: number, h: number) => (t.sample ? plainWeek(day, h) : s.celsius ? (plainWeek(day, h) - plainWeek(6, hour)) / 1.8 + at : plainWeek(day, h) - plainWeek(6, hour) + at);
  const all = known ? Array.from({ length: 7 * 24 }, (_, i) => past(Math.floor(i / 24), i % 24)) : [];
  const [low, high] = [Math.min(...all, at), Math.max(...all, at)];
  const usual = warmStops(s.celsius);
  const stops = high < usual[0]! || low > usual[6]! ? spread(low, high) : usual;
  const today = Date.now();
  let [ends, rows, labels] = ["", "", ""];
  for (let d = 0; d < 7; d++) {
    const cx = x0 + ((x1 - x0) * (d === 6 ? hour : 24)) / 24;
    const ya = y0 + d * rh;
    const yb = ya + rh;
    const q = n === 24 ? 1 : 0.5;
    let st = "";
    for (let h = 0; h < 24; h += q) {
      const c = known || s.gone ? warmColor(past(d, h), stops) : "#4a4c54";
      st += `<stop offset="${F((h / 24) * 100)}%" stop-color="${c}"/><stop offset="${F(((h + q) / 24) * 100)}%" stop-color="${c}"/>`;
    }
    ends += `<linearGradient id="${u}r${d}" gradientUnits="userSpaceOnUse" x1="${F(x0)}" x2="${F(x1)}">${st}</linearGradient>`;
    let hem = "";
    for (let i = Math.round((cx - x0) / sw); i > 0; i--) hem += `L${F(x0 + (i - 0.5) * sw)} ${F(yb + z)}L${F(x0 + (i - 1) * sw)} ${F(yb)}`;
    rows = `<path d="M${F(x0)} ${F(ya)}H${F(cx)}V${F(yb)}${hem}z" fill="url(#${u}r${d})"/>${rows}`;
    if (!w) labels += `<text x="${x0 - 9}" y="${F(ya + rh / 2 + 5)}" text-anchor="end" font-size="12" font-weight="600" fill="#fff" fill-opacity="${d === 6 ? 1 : 0.55}">${d === 6 ? "Now" : new Date(today - (6 - d) * 86_400_000).toLocaleDateString(undefined, { weekday: "short" })}</text>`;
  }
  const nx = x0 + ((x1 - x0) * hour) / 24;
  const ny = y0 + 6 * rh;
  const now = nowOf(s);
  const stitch = `<pattern id="${u}p" patternUnits="userSpaceOnUse" x="${F(x0)}" y="${F(y0)}" width="${sw.toFixed(4)}" height="${sr.toFixed(4)}"><path d="M0 ${F(-sr * 0.1)}L${F(sw / 2)} ${F(sr * 0.55)}L${F(sw)} ${F(-sr * 0.1)}M0 ${F(sr * 0.9)}L${F(sw / 2)} ${F(sr * 1.55)}L${F(sw)} ${F(sr * 0.9)}" fill="none" stroke="#1a0f08" stroke-opacity=".34" stroke-width="${w ? 1.2 : 1.5}"/><path d="M0 0V${F(sr)}M${F(sw)} 0V${F(sr)}" stroke="#1a0f08" stroke-opacity=".28" stroke-width="1"/><path d="M${F(sw / 2)} 0V${F(sr)}" stroke="#1a0f08" stroke-opacity=".16" stroke-width=".8"/><path d="M${F(sw * 0.12)} ${F(sr * 0.28)}L${F(sw * 0.42)} ${F(sr * 0.72)}M${F(sw * 0.88)} ${F(sr * 0.28)}L${F(sw * 0.58)} ${F(sr * 0.72)}" stroke="#fff" stroke-opacity=".3" stroke-width="${w ? 0.8 : 1.1}" stroke-linecap="round"/></pattern>`;
  const hours = w ? "" : [0, 6, 12, 18].map((h) => `<text x="${F(x0 + ((x1 - x0) * h) / 24)}" y="${F(b.h - 9)}" font-size="12" font-weight="500" fill="#fff" fill-opacity=".6">${hourWords(h)}</text>`).join("");
  return {
    cls: s.gone ? NA : "",
    body: html`${picture(b, `<defs>${ends}${stitch}<clipPath id="${u}c"><path d="M${F(x0)} ${F(y0)}H${F(x1)}V${F(ny + z * 0.6)}H${F(nx)}V${F(y1 + z)}H${F(x0)}z"/></clipPath>${lin(`${u}n`, [[0, "#f7e3b6"], [0.5, "#cfa765"], [1, "#8a6632"]])}</defs><g clip-path="url(#${u}c)">${rows}${rect(x0, y0, x1 - x0, y1 - y0 + z, 0, `url(#${u}p)`)}</g>${labels}${hours}
<path d="M${F(nx - 1)} ${F(ny + rh * 0.5)}L${F(b.w + 4)} ${F(ny + rh * 0.5 - (w ? 9 : 11))}" stroke="url(#${u}n)" stroke-width="${w ? 3 : 4.5}" stroke-linecap="round"/><circle cx="${F(nx - 1)}" cy="${F(ny + rh * 0.5)}" r="${w ? 2.5 : 3.4}" fill="${known ? warmColor(at, stops) : "#8e939c"}" stroke="#0006"/>`)}<div class="pad">${row(t, roomName(t), s.gone ? [s.line, s.short] : known ? ["The last 7 days", "7 days"] : ["No history"], now === "" ? nothing : html`<div class="val">${now}</div>`, valueWidth(now, valSize(b)))}</div>`,
  };
};

// ── bed from above: each side has its own warmth ─────────────────────────

const LEVELS = ["Off", "Low", "Medium", "High"] as const;
const BLANKET = ["#5b6679", "#d99a52", "#e0713a", "#cf4530"] as const;
export interface Side { gone: boolean; heat: number; words: string }

const isOffWord = (one: string): boolean => /^(off|none|0)$/i.test(one);
/** A side of a heated bed, which Home Assistant has no kind for: a thermostat, a
 * number or a list of words, read as Off, Low, Medium and High. */
export function sideOf(entity: LiveEntity | undefined): Side {
  if (entity === undefined) return { gone: true, heat: 0, words: "Not set" };
  if (isGone(entity)) return { gone: true, heat: 0, words: "Offline" };
  const near = (value: number, low: number, high: number, least: number) => clamp(Math.round(((value - low) / Math.max(1e-6, high - low)) * 3), least, 3);
  const named = (heat: number): Side => ({ gone: false, heat, words: LEVELS[heat]! });
  const kind = tileKind(entity.entity_id);
  if (kind === "climate") {
    const s = heatOf(entity);
    if (s.mode === "Off") return named(0);
    if (s.target === undefined || s.mode === "Cool") return { gone: false, heat: 0, words: s.mode };
    // Nobody sleeps in more than 100 °F.
    return named(near(s.target, s.low, Math.min(s.high, inCelsius(entity) ? 38 : 100), 1));
  }
  if (kind === "select" || kind === "input_select") {
    const state = entity.state ?? "";
    if (isOffWord(state)) return named(0);
    const has = (words: readonly string[], all: readonly string[]) => all.findIndex((one) => words.some((word) => one.toLowerCase().includes(word)));
    const all = listOf(entity, "options").filter((one) => !isOffWord(one));
    const [high, low] = [has(["high", "max"], all), has(["low", "min"], all)];
    const warm = high >= 0 && low >= 0 && high < low ? [...all].reverse() : all;
    const at = warm.indexOf(state);
    return { gone: false, words: choiceWords(state), heat: at < 0 ? 0 : warm.length < 2 ? 3 : 1 + Math.round((at / (warm.length - 1)) * 2) };
  }
  const value = numberOf(entity);
  const low = Math.max(0, numberOf(entity, "min") ?? 0);
  if (value === undefined) return { gone: true, heat: 0, words: "Offline" };
  // Only its lowest number is Off: a little warm is Low, and one that cools
  // says its own number.
  if (value < low) return { gone: false, heat: 0, words: digits(value) };
  return named(value === low ? 0 : near(value, low, numberOf(entity, "max") ?? 100, 1));
}

const bedhalves: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const sides = t.sample ? [{ gone: false, heat: 2, words: "Medium" }, { gone: false, heat: 0, words: "Off" }] : [sideOf(t.role("left")[0]), sideOf(t.role("right")[0])];
  const text = (key: string) => { const one = t.option(key); return typeof one === "string" && one.trim() !== "" ? one.trim() : undefined; };
  const names = t.sample ? ["Alex", "Sam"] : [text("leftname") ?? "Left", text("rightname") ?? "Right"];
  const u = artId("clbed");
  const m = w ? 7 : 13;
  const hd = w ? 9 : 15;
  const W2 = b.w - 2 * m;
  const top = hd + (w ? 5 : 9);
  const ph = w ? 21 : 38;
  const qy = top + ph + (w ? 6 : 11);
  const qh = b.h - qy;
  const cx = b.w / 2;
  const fold = w ? 9 : 17;
  const st = w ? 11 : 17;
  let quilt = "";
  for (let i = -Math.ceil(qh / st); i * st < W2; i++) quilt += `M${F(m + i * st)} ${F(qy)}l${F(qh)} ${F(qh)}M${F(m + W2 - i * st)} ${F(qy)}l${F(-qh)} ${F(qh)}`;
  const cloth = (one: Side, i: number) => {
    const c = one.gone ? "#64676d" : BLANKET[one.heat]!;
    return lin(`${u}q${i}`, [[0, mix(c, "#ffffff", one.heat > 0 ? 0.16 : 0.08)], [0.55, c], [1, mix(c, "#120c0a", 0.45)]]);
  };
  const pillow = (x: number) => {
    const W3 = W2 / 2 - (w ? 7 : 14);
    return `<rect x="${F(x + 2)}" y="${F(top + ph - 7)}" width="${F(W3 - 4)}" height="${w ? 8 : 12}" rx="${w ? 4 : 6}" fill="#6d6352" fill-opacity=".3"/><path d="M${F(x)} ${F(top + 4)}q-1 -4 5 -4q${F(W3 / 2 - 5)} 3 ${F(W3 - 10)} 0q6 0 5 4q-2.5 ${F(ph / 2 - 4)} 0 ${F(ph - 8)}q1 4 -5 4q-${F(W3 / 2 - 5)} -3 -${F(W3 - 10)} 0q-6 0 -5 -4q2.5 -${F(ph / 2 - 4)} 0 -${F(ph - 8)}z" fill="url(#${u}p)"/><path d="M${F(x + 5)} ${F(top + 5)}q${F(W3 * 0.1)} ${F(ph * 0.1)} ${F(W3 * 0.13)} ${F(ph * 0.24)}M${F(x + W3 - 5)} ${F(top + 5)}q${F(-W3 * 0.1)} ${F(ph * 0.1)} ${F(-W3 * 0.13)} ${F(ph * 0.24)}M${F(x + 5)} ${F(top + ph - 6)}q${F(W3 * 0.09)} ${F(-ph * 0.05)} ${F(W3 * 0.14)} ${F(-ph * 0.18)}M${F(x + W3 - 5)} ${F(top + ph - 6)}q${F(-W3 * 0.09)} ${F(-ph * 0.05)} ${F(-W3 * 0.14)} ${F(-ph * 0.18)}" fill="none" stroke="#8d816b" stroke-opacity=".5" stroke-width="${w ? 0.8 : 1.1}" stroke-linecap="round"/>`;
  };
  const px = b.w / 2 - (w ? 12 : 18);
  return {
    cls: sides.every((one) => one.gone) ? NA : "",
    body: html`${picture(b, `<defs>${sides.map(cloth).join("")}${lin(`${u}p`, [[0, "#fffefa"], [0.6, "#f3eee4"], [1, "#d5cdbe"]])}${lin(`${u}h`, [[0, "#8a5f3d"], [1, "#5b3b24"]])}${lin(`${u}v`, [[0, "#000", 0], [0.5, "#000", 0.38], [1, "#000", 0]], false)}<clipPath id="${u}c"><rect x="${m}" y="${F(qy)}" width="${F(W2)}" height="${F(qh + 20)}" rx="3"/></clipPath></defs>
${rect(m - (w ? 3 : 5), 0, W2 + (w ? 6 : 10), hd, w ? 3 : 5, `url(#${u}h)`)}${rect(m, hd - 2, W2, b.h, 3, "#d9d2c4")}${rect(m, hd - 2, W2, w ? 4 : 7, 0, "#00000026")}${pillow(m + (w ? 3.5 : 7))}${pillow(cx + (w ? 3.5 : 7))}
<g clip-path="url(#${u}c)">${rect(m, qy, W2 / 2, qh + 10, 0, `url(#${u}q0)`)}${rect(cx, qy, W2 / 2, qh + 10, 0, `url(#${u}q1)`)}<path d="${quilt}" stroke="#000" stroke-opacity=".2" stroke-width="${w ? 1 : 1.3}"/><path d="${quilt}" stroke="#fff" stroke-opacity=".13" stroke-width="${w ? 0.8 : 1}" transform="translate(0 1.3)"/>${rect(cx - (w ? 6 : 11), qy, w ? 12 : 22, qh + 10, 0, `url(#${u}v)`)}${rect(m, qy + fold, W2, w ? 5 : 9, 0, "#00000030")}${rect(m, qy - 2, W2, fold + 2, 0, "#f3eee3")}${rect(m, qy + fold - (w ? 2 : 3), W2, w ? 2 : 3, 0, "#0000001c")}</g>`)}<div class="ft"></div>${sides.map((one, i) => html`<div class="sd" style=${`left:${i * 50}%;bottom:${w ? 6 : 12}px`}>${nm(b, names[i]!, px, "", "nm ink")}${sub(b, px, [one.words], { cls: "sub ink", style: "color:#fff" })}</div>`)}`,
  };
};

// ── test strip: up to four colors to compare ─────────────────────────────

const SQUARES = ["#62b98a", "#e3b84c", "#e27a3c", "#a9406f"] as const;
interface Row { kind: number; value: number | undefined; level: number; wrong: string }
const VALUES = ["CO₂", "Dust", "Humidity", "Fumes"] as const;
const step = (v: number, a: number, b: number, c: number) => (v < a ? 0 : v < b ? 1 : v < c ? 2 : 3);

/** What one sensor says of the air; undefined for another kind of sensor. */
export function airRow(entity: LiveEntity): Row | undefined {
  const cls = textOf(entity, "device_class") ?? "";
  const kind = cls === "carbon_dioxide" ? 0 : cls === "pm25" ? 1 : cls === "humidity" ? 2 : cls.startsWith("volatile_organic_compounds") ? 3 : -1;
  if (kind < 0) return undefined;
  const v = isGone(entity) ? undefined : numberOf(entity);
  if (v === undefined) return { kind, value: undefined, level: -1, wrong: "" };
  if (kind === 0) return { kind, value: v, level: step(v, 900, 1300, 2000), wrong: "Stuffy" };
  if (kind === 1) return { kind, value: v, level: step(v, 12, 35, 55), wrong: "Dusty" };
  if (kind === 2) return { kind, value: v, level: v >= 38 && v <= 60 ? 0 : v >= 30 && v <= 68 ? 1 : 2, wrong: v < 50 ? "Too dry" : "Too damp" };
  const unit = textOf(entity, "unit_of_measurement") ?? "";
  const many = v * (/^(ppm|mg)/i.test(unit) ? 1000 : 1);
  return { kind, value: v, level: /\/m/.test(unit) ? step(many, 300, 1000, 3000) : step(many, 250, 500, 1000), wrong: "Fumes" };
}
const EXAMPLE: readonly Row[] = [{ kind: 0, value: 1460, level: 2, wrong: "Stuffy" }, { kind: 1, value: 9, level: 0, wrong: "Dusty" }, { kind: 2, value: 36, level: 1, wrong: "Too dry" }, { kind: 3, value: 180, level: 0, wrong: "Fumes" }];

const teststrip: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const things = [...(t.entity === undefined ? [] : [t.entity]), ...t.role("values")];
  const read = things.flatMap((one) => airRow(one) ?? []);
  // One of each kind, in the strip's order.
  const rows = t.sample ? EXAMPLE : [0, 1, 2, 3].flatMap((kind) => read.find((one) => one.kind === kind) ?? []);
  const worst = rows.reduce<Row | undefined>((a, one) => (one.level > (a?.level ?? -1) ? one : a), undefined);
  const word = rows.length === 0 ? "No sensors" : worst === undefined ? "No answer" : worst.level === 0 ? "Good air" : worst.wrong;
  const area = t.option("area");
  const name = t.own ?? (t.sample ? "Office Air" : (typeof area === "string" ? t.areaName(area) : undefined) ?? (things[0] === undefined ? undefined : t.roomOf(things[0])) ?? "Air");
  const u = artId("clstrip");
  const x = w ? 9 : 14;
  const sw = w ? 25 : 39;
  const top = w ? 31 : 55;
  const each = (b.h - top - (w ? 5 : 9)) / Math.max(2, rows.length);
  const p = Math.min(w ? 15 : 25, each - (w ? 3 : 5));
  const places = rows.map((_, i) => (rows.length === 1 ? top : top + i * each));
  const left = x + sw + (w ? 8 : 13);
  const px = b.w - left - (w ? 10 : 14);
  const said = (one: Row) => (one.value === undefined ? "" : `${(one.value < 10 && one.kind !== 2 ? Number(one.value.toFixed(1)) : Math.round(one.value)).toLocaleString()}${one.kind === 2 ? "%" : ""}`);
  return {
    cls: worst === undefined ? NA : "",
    body: html`${picture(b, `<defs>${lin(`${u}p`, [[0, "#e9e6de"], [0.2, "#fdfcf8"], [0.75, "#f4f1e9"], [1, "#cfcabe"]], false)}<pattern id="${u}t" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 .5h3M.5 0v3" stroke="#000" stroke-opacity=".07" stroke-width=".8"/></pattern></defs>${rect(x + 3, -10, sw, b.h + 30, 3, "#0005")}${rect(x, -10, sw, b.h + 30, 3, `url(#${u}p)`)}${rows.map((one, i) => {
      const [sx, sy] = [x + (sw - p) / 2, places[i]! + (each - p) / 2];
      return `${rect(sx, sy, p, p, 2.5, one.level < 0 ? "#d9d5ca" : SQUARES[one.level]!)}${rect(sx, sy, p, p, 2.5, `url(#${u}t)`)}${rect(sx, sy, p, w ? 2 : 3, 1.5, "#0000001f")}`;
    }).join("")}`)}<div class="wn" style=${`left:${x}px;width:${sw}px;top:${w ? 7 : 17}px`}>${t.symbol("wind", w ? 15 : 22)}</div><div class="pad" style=${`padding-left:${left}px;padding-top:${w ? 8 : 14}px`}>${w ? html`<div class="row" style="justify-content:space-between">${nm(b, word, px * 0.56)}${nm(b, name.replace(/ Air$/, ""), px * 0.44 - 7, "", "sub")}</div>` : html`${nm(b, word, px)}${nm(b, name, px, "", "sub")}`}</div>${rows.map((one, i) => {
      const number = said(one);
      const wide = valueWidth(number, w ? 13 : 14.5);
      return html`<div class="rw" style=${`left:${left}px;right:${w ? 9 : 14}px;top:${F(places[i]!)}px;height:${F(each)}px`}>${sub(b, px - wide - 5, [VALUES[one.kind]!], { style: "color:#ffffffc8" })}<div class="nm">${number}</div></div>`;
    })}`,
  };
};

export const sceneStills = { knitblanket, bedhalves, teststrip };

export const sceneStyles = `
.root .k-knitblanket{background:linear-gradient(#25262b,#1a1b1f)}
.root .k-bedhalves{background:linear-gradient(#4a3a2f,#2c231e)}.k-bedhalves .sd{position:absolute;width:50%;text-align:center}.k-bedhalves .ft{position:absolute;left:0;right:0;bottom:0;height:70px;background:linear-gradient(transparent,#000000a8)}.wx .k-bedhalves .ft{height:46px}
.k-teststrip .rw{position:absolute;display:flex;align-items:center;justify-content:space-between;gap:4px}.k-teststrip .wn{position:absolute;display:grid;place-items:center;color:#2f6fb0}
`;
