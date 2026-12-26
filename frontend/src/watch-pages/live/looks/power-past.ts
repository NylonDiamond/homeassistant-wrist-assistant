// What was: the last hour drawn by a pen, and the month as a quilt. Boards 16I
// and 16M of the mock. A still does not read the last hour: the line is a plain
// one that ends at the real value. The month is the home's own, by the day.

import { html, nothing } from "lit";
import type { LivePlain } from "../dress/plain.js";
import { liveWeekStart } from "../../live-energy.js";
import { kilowatts, wordsOf } from "../art.js";
import { streamsOf } from "../energy.js";
import { sizeFor } from "../fit.js";
import { type LiveDraw, type LiveStill, clamp, isGone, numberOf } from "../kit.js";
import { digits, hourWords } from "../words.js";
import { NO_READING, called, cls, f, frameOf, hourOf, isLow, names, kw, lg, lowRow, nothingWords, numberOption, pastDays, powerOf, random, readingOf, said, sumOf, svg } from "./power-kit.js";

// ── pen and paper ────────────────────────────────────────────────────────

/** Five hours of a house by the minute, the last one now: 1.4 kW. */
const INK = (() => {
  const r = random(41);
  const line: number[] = [];
  for (let m = 0; m <= 300; m++) {
    let v = 0.62 + 0.1 * Math.sin(m / 11) + 0.05 * Math.sin(m / 3.1);
    const ago = 300 - m;
    if (ago % 31 < 11) v += 0.18;
    if (ago < 50 && ago > 46) v += 2.05;
    if (ago < 24) v += 0.62 + 0.05 * Math.sin(m);
    if (ago > 118 && ago < 160) v += 1.5 + (ago % 12 < 6 ? 0.5 : 0);
    if (ago > 206 && ago < 210) v += 2.1;
    line.push(v + (r() - 0.5) * 0.07);
  }
  line[300] = 1.4;
  return line;
})();
const TAGS = [[47, "Kettle"], [17, "TV"], [139, "Oven"], [207, "Kettle"]] as const;

interface Ink { off: boolean; now: number; words: string; unit: string; line: readonly number[]; least: number; low?: number; high?: number }
function inkOf(t: LiveDraw): Ink {
  const good = { off: false, now: 1.4, words: "1.4", unit: "kW", line: INK, least: 0.5, low: 0.2, high: 3.2 };
  if (t.sample) return good;
  const off = { off: true, now: 0, words: "", unit: "", line: INK, least: 0.5 };
  const kind = t.entity?.attributes?.device_class;
  if (t.entity !== undefined && kind !== "power") {
    const now = isGone(t.entity) ? undefined : numberOf(t.entity);
    if (now === undefined) return off;
    const unit = String(t.entity.attributes?.unit_of_measurement ?? "").trim();
    // How far such a thing goes in an hour, and the least the paper is high.
    const [swing, least] = kind === "temperature" ? [0.7, 2] : kind === "humidity" ? [1.6, 5] : [2.5, 5];
    return { off: false, now, words: digits(now, Math.abs(now) < 100 ? 1 : 0), unit: /^°/.test(unit) ? "°" : unit, line: INK.map((v) => now + (v - 1.4) * swing), least };
  }
  // The house uses what comes from the grid, the roof and the battery.
  // Every source has to say its power, or the sum is not the house. Only the
  // roof may be silent: its inverter sleeps at night.
  const parts = streamsOf(t).map((role) => powerOf(t, role) ?? (role === "solar" && t.role(role).length > 0 ? 0 : undefined));
  const now = t.entity !== undefined ? kilowatts(t.entity) : parts.length > 0 && !parts.includes(undefined) ? Math.max(0, parts.reduce<number>((sum, one) => sum + one!, 0)) : undefined;
  // A card of the kind shows its line, also in a home that uses nothing now.
  if (t.card === true && t.entity === undefined && (now ?? 0) === 0) return good;
  if (now === undefined) return off;
  return { off: false, now, words: kw(now), unit: "kW", line: INK.map((v) => (v * now) / 1.4), least: 0.5 };
}

export const inkchart: LiveStill = (t) => {
  const s = inkOf(t);
  const value = s.off ? NO_READING : `${s.words}${s.unit === "°" ? "" : " "}${s.unit}`;
  if (isLow(t)) return lowRow(t, "bolt.fill", names(t, t.entity === undefined ? "House uses" : t.name), value, s.off);
  const b = frameOf(t);
  const { W, H, w, id } = b;
  const side = W > (w ? 150 : 260) ? (w ? 62 : 98) : 0;
  const pw = W - side;
  const hours = clamp(numberOption(t, "hours") ?? 1, 1, 6);
  // Points for a minute of the line, which a longer paper takes in steps.
  const ppm = w ? 2.05 : 3.9;
  const [y0, y1] = [w ? 12 : 27, H - (w ? 21 : 27)];
  const shown = s.line.slice(Math.max(0, 300 - Math.ceil(pw / ppm) - 1));
  const [low, high] = [Math.min(...shown), Math.max(...shown)];
  const spare = Math.max(0, s.least - (high - low)) / 2 + (high - low) * 0.1;
  const bottom = s.low ?? low - spare;
  const top = s.high ?? high + spare;
  const py = (v: number) => y1 - ((v - bottom) / (top - bottom)) * (y1 - y0);
  const pen = pw - 5;
  const points = shown.map((v, i) => [pen - (shown.length - 1 - i) * ppm, py(v)] as const);
  const y = s.off ? y1 : points.at(-1)![1];
  const now = Math.round(hourOf(t) * 60);
  const square = 10 * hours;
  const off = now % square;
  let grid = "";
  for (let k = 0; k * 10 * ppm < pw + 10 * ppm; k++) {
    const x = pen - (k * 10 + off / hours) * ppm;
    grid += `<path d="M${f(x)} 0V${f(H)}" stroke="#b98f6b" stroke-opacity=".42" stroke-width=".8"/>`;
    const time = now - off - k * square;
    if ((time / square) % (w ? 3 : 2) === 0 && x > 18 && x < pw - (w ? 22 : 26)) grid += `<text x="${f(x)}" y="${f(H - (w ? 6 : 8))}" text-anchor="middle" font-size="${w ? 11 : 12}" font-weight="600" fill="#7d6350">${hourWords(time / 60, true).replace(/\s?[AP]M$/i, "")}</text>`;
  }
  for (let k = 0; k <= 3; k++) grid += `<path d="M0 ${f(py(bottom + ((top - bottom) * k) / 3))}H${f(pw)}" stroke="#b98f6b" stroke-opacity=".42" stroke-width=".8"/>`;
  // What came on at a peak is in the history too: only the example names it.
  const tags = !t.sample || w ? "" : TAGS.map(([ago, words]) => {
    const x = pen - ago * ppm;
    const half = words.length * 4.2;
    const over = Math.min(y1, ...points.filter((p) => Math.abs(p[0] - x) <= half + 3).map((p) => p[1]));
    return x > half + 4 && x < pw - half - 14 ? `<text x="${f(x)}" y="${f(Math.max(over - 8, 14))}" text-anchor="middle" font-size="13" font-weight="600" font-style="italic" fill="#29407e">${words}</text>` : "";
  }).join("");
  const [ax, ay] = [W - (w ? 9 : 15), H - (w ? 13 : 17)];
  const full = w ? 17 : 25;
  const size = sizeFor(`${s.words}${w ? "" : " "}`, side - (w ? 16 : 26) - s.unit.length * full * 0.36, full, 10);
  return { cls: cls(b, s.off), body: html`${svg(b, `<defs>${lg(id + "p", [[0, "#efe6d2"], [0.75, "#e6dbc3"], [1, "#c3b698"]], 'x2="1" y2="0"')}${lg(id + "k", [[0, "#3a3c43"], [1, "#1d1e22"]])}${lg(id + "a", [[0, "#f3f4f7"], [1, "#8f949e"]])}<clipPath id="${id}c"><rect width="${f(pw)}" height="${f(H)}"/></clipPath></defs><rect width="${f(pw)}" height="${f(H)}" fill="url(#${id}p)"/>
<g clip-path="url(#${id}c)">${grid}${s.off ? "" : `<path d="${points.map((p, i) => `${i ? "L" : "M"}${f(p[0])} ${f(p[1])}`).join("")}" fill="none" stroke="#2b4699" stroke-width="${w ? 1.7 : 2.1}" stroke-linejoin="round" stroke-linecap="round"/>`}${tags}</g>${side ? `<rect x="${f(pw)}" width="${side}" height="${f(H)}" fill="url(#${id}k)"/><path d="M${f(pw)} 0V${f(H)}" stroke="#000" stroke-opacity=".5" stroke-width="3"/>` : ""}
<path d="M${f(ax)} ${f(ay + 2)}L${f(pw - 4)} ${f(y + 2)}" stroke="#000" stroke-opacity=".3" stroke-width="${w ? 2.5 : 4}" stroke-linecap="round"/><path d="M${f(ax)} ${f(ay)}L${f(pen)} ${f(y)}" stroke="url(#${id}a)" stroke-width="${w ? 2 : 3}" stroke-linecap="round"/><circle cx="${f(pen)}" cy="${f(y)}" r="${w ? 2.4 : 3.4}" fill="#2b4699" stroke="#fff" stroke-width="1"/><circle cx="${f(ax)}" cy="${f(ay)}" r="${w ? 4.5 : 7}" fill="url(#${id}a)"/><circle cx="${f(ax)}" cy="${f(ay)}" r="${w ? 1.5 : 2.5}" fill="#3a3c43"/>`)}
    ${side ? html`<div class="pad" style=${`left:${f(pw)}px;padding:${w ? "8px" : "13px"};text-align:right`}>${s.off ? said("sub", w && nothingWords(t) !== "" ? "Nothing" : nothingWords(t), side - (w ? 14 : 24), b)
      : html`<div class="val" style=${size < full ? `font-size:${size}px` : w ? "font-size:17px" : ""}>${s.words}<small>${w || s.unit === "°" ? "" : " "}${s.unit}</small></div>${w ? nothing : html`<div class="sub" style="margin-top:2px">Now</div>`}`}</div>` : nothing}` };
};

// ── the quilt ────────────────────────────────────────────────────────────

const MONTH = [18.2, 15.1, 17, 19.3, 26.4, 28.8, 16.5, 14.9, 15.6, 17.8, 20.1, 29.3, 31.2, 18, 15.5, 15.2, 17.1, 22.4, 27.2, 30.4, 18.6, 17.3, 21];
/** Five equal steps from the least to the most whole day, as in the app
 * (LiveMonthQuilt.swift): of this month once 7 of its days are known, else of all
 * that is known. Days that are all alike are all the middle one. */
function fabrics(days: readonly (number | undefined)[], today: number): (v: number) => number {
  const known = (some: readonly (number | undefined)[]) => some.filter((v) => v !== undefined);
  const whole = days.slice(0, -1), month = known(whole.slice(Math.max(0, whole.length - today + 1)));
  const of = month.length >= 7 ? month : known(whole);
  const [least, most] = [Math.min(...of), Math.max(...of)];
  return (v) => (of.length === 0 || most <= 0 || most < least * 1.2 ? 2 : clamp(Math.floor(((v - least) / (most - least)) * 5), 0, 4));
}
const DYES = [["#22385f", "#35548a"], ["#3d6d92", "#6a9cbd"], ["#c7b48c", "#e2d3b0"], ["#d08b45", "#eab377"], ["#b1442f", "#dc7a5c"]] as const;

/** Where the first of a month stands in its week, how many days it has, and
 * which one is today. */
export function monthOf(t: LiveDraw, now = new Date()): { name: string; short: string; first: number; days: number; today: number } {
  const day = t.sample ? new Date(2026, 11, 23) : now;
  const start = new Date(day.getFullYear(), day.getMonth(), 1);
  return {
    name: day.toLocaleDateString(undefined, { month: "long" }), short: day.toLocaleDateString(undefined, { month: "short" }),
    first: (start.getDay() - (t.sample ? 0 : liveWeekStart()) + 7) % 7, days: new Date(day.getFullYear(), day.getMonth() + 1, 0).getDate(), today: day.getDate(),
  };
}

/** The days of the month and what they come to. */
function quiltOf(t: LiveDraw) {
  const m = monthOf(t);
  const e = t.entity ?? t.role("meter")[0];
  // Only a counter has an amount for each day.
  const counts = t.sample || (!isGone(e) && (e?.attributes?.state_class === undefined ? t.entity === undefined : /^total/.test(String(e.attributes.state_class))));
  const meters = t.entity === undefined ? t.role("meter") : [t.entity];
  const kept = t.sample ? MONTH : counts ? pastDays(t, meters.map((one) => one.entity_id), 31) : undefined;
  const month = kept?.slice(-m.today);
  const fabric = kept === undefined ? () => 0 : fabrics(kept, m.today);
  const unit = t.sample ? "kWh" : e?.attributes?.device_class === "energy" ? "kWh" : String(e?.attributes?.unit_of_measurement ?? "").trim();
  // Until its days are here a meter of the month still says what it came to.
  const total = t.sample ? 473 : month !== undefined ? sumOf(month) : counts && /\bmonth(ly)?\b/.test(wordsOf(e)) ? readingOf(e) : undefined;
  const value = total === undefined ? "" : `${Math.round(total).toLocaleString()} ${unit}`.trim();
  const name = called(t, t.entity === undefined ? "Used" : t.name);
  return { m, counts, month, fabric, unit, total, value, name };
}
export const PAST_PLAIN = {
  monthquilt: (t: LiveDraw): LivePlain => {
    const s = quiltOf(t);
    const none = s.total === undefined;
    return { kind: { is: "words" }, icon: t.icon, name: t.own ?? s.m.name, value: !s.counts ? (t.box.watch ? "Nothing" : "No history") : none ? "" : Math.round(s.total!).toLocaleString(), unit: none ? "" : s.unit, line: !s.counts ? "" : none ? "This month" : "So far", tone: none ? "rest" : "warm", buttons: [], isGone: !s.counts };
  },
};

export const monthquilt: LiveStill = (t) => {
  const { m, counts, month, fabric, unit, total, value, name } = quiltOf(t);
  if (isLow(t)) return lowRow(t, "calendar", total === undefined && counts ? [name, "Used"] : m.name, !counts ? "No history" : total === undefined ? m.name : value, !counts);
  const b = frameOf(t);
  const { W, H, w, id } = b;
  const side = W > (w ? 150 : 260);
  const head = side ? 0 : w ? 17 : 24;
  const rows = Math.ceil((m.first + m.days) / 7);
  const mg = w ? 8 : 12;
  const q = Math.min((H - mg * 2 - head) / rows, (W - mg * 2 - (side ? (w ? 56 : 116) : 0)) / 7);
  const x0 = W - mg - q * 7 - (side ? 0 : Math.max(0, (W - mg * 2 - q * 7) / 2));
  const y0 = mg + head + Math.max(0, (H - mg * 2 - head - q * rows) / 2);
  const z = w ? 6 : 8;
  const half = z / 2;
  const cloth = [
    (c: string) => `<circle cx="${half}" cy="${half}" r="${w ? 0.9 : 1.2}" fill="${c}"/>`,
    (c: string) => `<path d="M0 ${z * 0.25}H${z}M0 ${z * 0.75}H${z}" stroke="${c}" stroke-width="${w ? 1 : 1.4}"/>`,
    (c: string) => `<path d="M${half} 0V${z}M0 ${half}H${z}" stroke="${c}" stroke-width="${w ? 1.2 : 1.8}"/>`,
    (c: string) => `<path d="M-1 ${z + 1}L${z + 1}-1M-1 1L1-1M${z - 1} ${z + 1}L${z + 1} ${z - 1}" stroke="${c}" stroke-width="${w ? 1.4 : 2}"/>`,
    (c: string) => `<path d="M0 ${half}L${half} 0L${z} ${half}M0 ${z + half}L${half} ${z}L${z} ${z + half}" stroke="${c}" stroke-width="${w ? 1.3 : 1.9}" fill="none"/>`,
  ];
  const cells = Array.from({ length: m.days }, (_, day) => {
    const x = x0 + ((day + m.first) % 7) * q;
    const y = y0 + Math.floor((day + m.first) / 7) * q;
    const now = day === m.today - 1;
    const patch = `x="${f(x + 0.4)}" y="${f(y + 0.4)}" width="${f(q - 0.8)}" height="${f(q - 0.8)}" rx="2.5"`;
    const amount = month?.[day];
    if (amount === undefined) return `<rect x="${f(x + 1.5)}" y="${f(y + 1.5)}" width="${f(q - 3)}" height="${f(q - 3)}" rx="2.5" fill="none" stroke="#ffffff30" stroke-dasharray="3 3"/>`;
    return `<rect ${patch} fill="url(#${id}${fabric(amount)})"/><rect x="${f(x + 3)}" y="${f(y + 3)}" width="${f(q - 6)}" height="${f(q - 6)}" rx="1.5" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="${w ? 0.8 : 1}" stroke-dasharray="${w ? "2 2" : "3 2.4"}"/>${now ? `<rect ${patch} fill="none" stroke="#fff" stroke-width="2"/>` : ""}`;
  }).join("");
  const left = x0 - 4 - (w ? 10 : 14);
  const sub = !counts ? (w ? "Nothing" : "No history") : w ? unit : total === undefined ? name : "So far";
  const number = Math.round(total ?? 0).toLocaleString();
  const large = sizeFor(number, left - (w ? 0 : unit.length * 9), w ? 20 : 25, 10);
  return { cls: cls(b, false), body: html`${svg(b, `<defs>${DYES.map(([a, c], i) => `<pattern id="${id}${i}" width="${z}" height="${z}" patternUnits="userSpaceOnUse"><rect width="${z}" height="${z}" fill="${a}"/>${cloth[i]!(c)}</pattern>`).join("")}</defs>${cells}${side && !w ? DYES.map((_, i) => `<rect x="${14 + i * 17}" y="${f(H - 47)}" width="15" height="15" rx="2" fill="url(#${id}${i})"/>`).join("") : ""}`)}${side
    ? html`<div class="pad" style=${`right:auto;width:${f(x0 - 4)}px${w ? "" : ";padding-right:0"}`}>${said("nm", w ? m.short : m.name, left, b)}${total === undefined ? nothing : html`<div class="val" style=${`margin-top:3px;font-size:${large}px`}>${number}${w ? nothing : html`<small> ${unit}</small>`}</div>`}${said("sub", sub, left, b, `margin-top:${w ? 0 : 3}px`)}${w ? nothing : html`<div class="end sub" style="width:83px;display:flex;justify-content:space-between"><span>Less</span><span>More</span></div>`}</div>`
    : html`<div class="pad" style=${`padding:${b.watch ? "7px 11px" : "10px 14px"}`}><div class="row" style="justify-content:space-between">${said("nm", w ? m.short : m.name, W * 0.45, b)}${said("nm", !counts ? (w ? "Nothing" : "No history") : total === undefined ? "" : w ? number : value, W * 0.5 - 12, b, "flex:none")}</div></div>`}` };
};
