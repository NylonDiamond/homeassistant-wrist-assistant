// The still of blood sugar: a line through its band
// (tiles/health.js of docs/new-subjects-mocks-2026-12 in the app repo).
// The rules are the app's (LiveSugar.swift): a quick look, never an alarm.

import { type TemplateResult, html, nothing, svg } from "lit";
import { changedOf } from "../../live-answers.js";
import type { LiveEntity } from "../../live-tiles.js";
import type { LivePlain } from "../dress/plain.js";
import { line, wordsWidth } from "../fit.js";
import { isTallSugar, sugarTall } from "./health-sugar-tall.js";
import { type LiveDraw, type LiveStill, artId, clamp, clockWords, f, grown, isGone, lg, numberOf, scene } from "./machines-kit.js";

const PER_MMOL = 18.0182;
/** Minutes: older is an old reading. */
export const FRESH = 15;
type Zone = "in" | "high" | "low";
const COLOR: Readonly<Record<Zone | "old", string>> = { in: "#4fd8a8", high: "#f6bb55", low: "#ff8e7c", old: "#a9adb6" };
const WORD: Readonly<Record<Zone, string>> = { in: "In range", high: "High", low: "Low" };
/** The turn of the arrow, and whether there are two. */
export type Trend = readonly [turn: number, two?: true];
type Point = readonly [ago: number, value: number];

export interface Sugar {
  unit: "mg/dL" | "mmol/L";
  low: number;
  high: number;
  /** The reading now; undefined is none. */
  value: number | undefined;
  ago: number;
  old: boolean;
  zone: Zone;
  /** "112", "6.2", or the sensor's own Low and High. */
  figure: string;
  trend: Trend | undefined;
  /** The past, only where it is an example: a still does not read the history. */
  past: readonly Point[];
}

/** The mock's evening. */
const EVENING: readonly Point[] = [[230, 138], [215, 140], [200, 143], [180, 146], [165, 160], [150, 176], [136, 193], [122, 201], [108, 193], [95, 178], [78, 151], [60, 124], [45, 110], [30, 103], [16, 106], [2, 112]];

const UP: Trend = [-90];
const DOWN: Trend = [90];
/** Only from words: 1 is up for one maker and down for another. */
export function trendOf(words: unknown): Trend | undefined {
  if (typeof words !== "string" || words.trim() === "" || Number.isFinite(Number(words))) return undefined;
  const sign: Readonly<Record<string, Trend>> = { "↑↑": [-90, true], "⇈": [-90, true], "↑": UP, "↗": [-45], "→": [0], "↘": [45], "↓": DOWN, "↓↓": [90, true], "⇊": [90, true] };
  if (sign[words] !== undefined) return sign[words];
  const all = words.toLowerCase().replace(/[^a-z]/g, "");
  if (all === "none" || /notcomputable|rateoutofrange|unknown|unavailable|notdetermined/.test(all)) return undefined;
  if (/flat|steady|stable|nochange|constant/.test(all)) return [0];
  const up = /rising|rise|increas|^up|up$/.test(all), down = /falling|fall|decreas|dropping|^down|down$/.test(all);
  if (up === down) return undefined;
  if (/double|triple|fast|quick|rapid/.test(all)) return [up ? -90 : 90, true];
  return /fortyfive|slight|slow|gradual/.test(all) ? [up ? -45 : 45] : up ? UP : DOWN;
}

/** When a reading was taken: the maker's own time, of the reading or of a
 * sensor beside it, else when the sensor last said it (`said`), which for one
 * that only reads a cloud again may be later than the reading. */
export function agoOf(entity: LiveEntity, now = Date.now(), taken?: LiveEntity, said: (one: LiveEntity) => number | undefined = changedOf): number | undefined {
  const read = (raw: unknown): number | undefined => {
    const at = typeof raw === "number" ? (raw > 1e11 ? raw : raw > 1e9 ? raw * 1000 : NaN) : typeof raw === "string" && raw.includes(":") ? Date.parse(raw) : NaN;
    return Number.isFinite(at) && at <= now + 300_000 ? at : undefined;
  };
  for (const key of ["date", "timestamp", "reading_time", "measured_at", "last_reading", "measurement_timestamp"]) {
    const at = read(entity.attributes?.[key]);
    if (at !== undefined) return Math.max(0, (now - at) / 60_000);
  }
  const at = (isGone(taken) ? undefined : read(taken?.state)) ?? said(entity);
  return at === undefined ? undefined : Math.max(0, (now - at) / 60_000);
}

export const sugarFigure = (value: number, unit: Sugar["unit"]): string => (unit === "mmol/L" ? value.toFixed(1) : String(Math.round(value)));

/** The two limits in the tile's unit. A limit over 35 is mg/dL, whatever the
 * unit: nobody's sugar is 36 mmol/L. */
export function bandOf(low: unknown, high: unknown, unit: Sugar["unit"]): readonly [number, number] {
  const usual = unit === "mg/dL" ? ([70, 180] as const) : ([3.9, 10] as const);
  const own = (raw: unknown) => {
    const value = typeof raw === "number" ? raw : typeof raw === "string" && raw.trim() !== "" ? Number(raw) : NaN;
    if (!Number.isFinite(value) || value <= 0) return undefined;
    const mg = value > 35;
    return mg === (unit === "mg/dL") ? value : mg ? value / PER_MMOL : value * PER_MMOL;
  };
  const a = own(low) ?? usual[0], b = own(high) ?? usual[1];
  return b > a * 1.05 ? [a, b] : usual;
}

export function sugarOf(t: LiveDraw, now = Date.now()): Sugar {
  const of = t.entity;
  const mine: Sugar["unit"] = String(of?.attributes?.unit_of_measurement ?? "mg/dL").replace(/\s/g, "").toLowerCase() === "mmol/l" ? "mmol/L" : "mg/dL";
  const asked = t.option("unit");
  const unit: Sugar["unit"] = asked === "mgdl" ? "mg/dL" : asked === "mmol" ? "mmol/L" : mine;
  const [low, high] = bandOf(t.option("low"), t.option("high"), unit);
  const from = (value: number, is: Sugar["unit"]) => (is === unit ? value : unit === "mg/dL" ? value * PER_MMOL : value / PER_MMOL);
  const past = EVENING.map(([ago, value]): Point => [ago, from(value, "mg/dL")]);
  const none: Sugar = { unit, low, high, value: undefined, ago: 0, old: false, zone: "in", figure: "", trend: undefined, past: [] };
  if (t.sample || (t.card === true && isGone(of))) return { ...none, value: from(112, "mg/dL"), ago: 2, figure: sugarFigure(from(112, "mg/dL"), unit), trend: [-45], past };
  if (of === undefined || isGone(of)) return none;
  t.answers.ages();
  const word = { low: "Low", lo: "Low", high: "High", hi: "High" }[(of.state ?? "").toLowerCase()];
  const number = numberOf(of);
  const value = word !== undefined ? from(word === "Low" ? 39 : 401, "mg/dL") : number === undefined ? undefined : from(number, mine);
  const ago = agoOf(of, now, t.role("taken")[0], t.answers.said);
  if (value === undefined || ago === undefined || value * (unit === "mg/dL" ? 1 : PER_MMOL) < 10 || value * (unit === "mg/dL" ? 1 : PER_MMOL) > 1000) return none;
  const figure = word ?? sugarFigure(value, unit);
  const shown = word === undefined ? Number(figure) : value;
  const beside = t.role("trend")[0];
  const trend = [of.attributes?.trend_description, of.attributes?.direction, of.attributes?.trend, ...(isGone(beside) ? [] : [beside?.state, beside?.attributes?.trend_description])].map(trendOf).find((one) => one !== undefined);
  const old = ago > FRESH;
  return { unit, low, high, value, ago, old, zone: shown < low ? "low" : shown > high ? "high" : "in", figure, trend: old ? undefined : trend, past: [] };
}

const spellOld = (minutes: number): string => {
  const m = Math.floor(minutes);
  return m >= 2880 ? `${Math.floor(m / 1440)} days old` : m < 60 ? `${m} min old` : `${Math.floor(m / 60)} h${m % 60 === 0 ? "" : ` ${m % 60} min`} old`;
};
const colorOf = (s: Sugar): string => COLOR[s.value === undefined || s.old ? "old" : s.zone];
const nameOf = (t: LiveDraw): string => t.own ?? (t.sample || t.entity === undefined ? "Blood sugar" : t.name);

/** The number and its arrow, one mark. */
const ARROW = "M-41 0H35M5 -33L38 0L5 33";
function mark(s: Sugar, px: number): TemplateResult | typeof nothing {
  if (s.value === undefined) return nothing;
  const a = s.trend;
  return html`<div class="he4mk ink" style=${`font-size:${px}px${s.old ? ";color:#a9adb6" : ""}`}>${s.figure}${a === undefined ? nothing : html`<svg viewBox="-50 -50 100 100" style=${`color:${colorOf(s)}${a[1] ? ";margin-left:.24em" : ""}`} aria-hidden="true"><g transform=${`rotate(${a[0]})`}>${a[1] ? svg`<path d=${ARROW} transform="translate(0 -27) scale(.8)"/><path d=${ARROW} transform="translate(0 27) scale(.8)"/>` : svg`<path d=${ARROW}/>`}</g></svg>`}</div>`;
}

/** Name and word; of an old one its age is the biggest. */
function says(t: LiveDraw, s: Sugar, px: number, room: "full" | "short" | "word"): TemplateResult {
  const w = t.box.watch, name = nameOf(t), age = w ? 15.5 : 23;
  const big = (words: string) => line("he4age ink", words, px, age);
  const under = (words: string) => (words === "" ? nothing : line("sub ink", words, px, w ? 11.5 : 12.5));
  if (s.value === undefined) return html`${big("No reading")}${under(name)}`;
  if (s.old) return html`${big(spellOld(s.ago))}${under(name)}`;
  const m = Math.floor(s.ago);
  const tail = room === "word" ? "" : `, ${room === "short" ? (m < 1 ? "now" : `${m} min`) : m < 1 ? "just now" : `${m} min ago`}`;
  const fits = wordsWidth(WORD[s.zone] + tail, w ? 11.5 : 12.5) <= px;
  return html`${line("nm ink", name, px, w ? 13 : 14.5)}<div class="sub ink" style="color:#ffffffc4;white-space:nowrap"><b style=${`font-weight:600;color:${COLOR[s.zone]}`}>${WORD[s.zone]}</b>${fits ? tail : ""}</div>`;
}

const smooth = (p: readonly (readonly [number, number])[]): string => {
  let d = `M${f(p[0]![0])} ${f(p[0]![1])}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)]!, b = p[i]!, c = p[i + 1]!, e = p[Math.min(p.length - 1, i + 2)]!;
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return d;
};

interface Graph { svg: string; defs: string; py: (value: number) => number; px: (ago: number) => number }
function graph(s: Sugar, id: string, wide: number, x0: number, x1: number, y0: number, y1: number, minutes: number, k = 1, bx = 0): Graph {
  const u = s.unit === "mmol/L" ? PER_MMOL : 1;
  const least = Math.min(52 / u, s.low * 0.85), most = Math.max(235 / u, s.high * 1.06, (s.value ?? 0) * 1.06);
  const py = (v: number) => y1 - ((y1 - y0) * (Math.log(Math.max(v, least)) - Math.log(least))) / (Math.log(most) - Math.log(least));
  const px = (ago: number) => x1 - ((x1 - x0) * ago) / minutes;
  const H = py(s.high), L = py(s.low), none = s.value === undefined, gray = none || s.old, tint = gray ? "#fff" : COLOR.in;
  const points = s.past.filter(([ago]) => ago <= minutes + 5).map(([ago, v]) => [px(ago), py(v)] as const);
  const d = points.length > 1 ? smooth(points) : "";
  const cut = (y: number, c: string) => `<stop offset="${f(((y - y0) / (y1 - y0)) * 100)}%" stop-color="${c}"/>`;
  const X = px(s.ago), Y = none ? 0 : py(s.value!), c = colorOf(s);
  return {
    py, px,
    defs: `${lg(`${id}b`, [0, tint, gray ? 0.05 : 0.2], [0.5, tint, gray ? 0.03 : 0.09], [1, tint, gray ? 0.05 : 0.2])}<linearGradient id="${id}l" gradientUnits="userSpaceOnUse" x1="0" y1="${f(y0)}" x2="0" y2="${f(y1)}">${cut(H - 5, COLOR.high)}${cut(H + 5, COLOR.in)}${cut(L - 5, COLOR.in)}${cut(L + 5, COLOR.low)}</linearGradient>`,
    svg: `<rect x="${f(bx)}" y="${f(H)}" width="${f(wide)}" height="${f(L - H)}" fill="url(#${id}b)"/><path d="M${f(bx)} ${f(H)}h${f(wide)}M${f(bx)} ${f(L)}h${f(wide)}" stroke="${tint}" stroke-opacity="${gray ? 0.2 : 0.34}"${none ? ' stroke-dasharray="3 5"' : ""}/>${d === "" ? "" : `<path d="${d}" fill="none" stroke="url(#${id}l)" stroke-width="${f(9 * k)}" stroke-linecap="round" stroke-linejoin="round" opacity=".16"/><path d="${d}" fill="none" stroke="url(#${id}l)" stroke-width="${f(3 * k)}" stroke-linecap="round" stroke-linejoin="round"/>`}${none ? "" : `${s.old ? (X + 9 * k < x1 ? `<path d="M${f(X + 9 * k)} ${f(Y)}H${f(x1)}" stroke="#a9adb6" stroke-width="${f(2 * k)}" stroke-linecap="round" stroke-dasharray=".1 ${f(5 * k)}" opacity=".7"/>` : "") : `<circle cx="${f(X)}" cy="${f(Y)}" r="${f(11 * k)}" fill="${c}" opacity=".22"/>`}<circle cx="${f(X)}" cy="${f(Y)}" r="${f(5.6 * k)}" fill="${s.old ? "#24262b" : "#fff"}" stroke="${c}" stroke-width="${f(3 * k)}"/>`}`,
  };
}
/** How wide the number and its arrow are. */
const markWide = (s: Sugar, px: number): number => (s.value === undefined ? 0 : wordsWidth(s.figure, px) - s.figure.length * px * 0.045 + (s.trend === undefined ? 0 : px * (s.trend[1] ? 0.94 : 0.84)));

const glucose: LiveStill = (t) => {
  const s = sugarOf(t), b = t.box;
  if (isTallSugar(b)) { const m = Math.floor(s.ago); return sugarTall(t, s, { name: nameOf(t), zone: WORD[s.zone], ago: m < 1 ? "just now" : `${m} min ago`, short: m < 1 ? "now" : `${m} min`, old: spellOld(s.ago) }); }
  const w = b.watch, { w: W, h: H } = b, id = artId("gl"), wide = W > (w ? 150 : 260);
  const vars = `--c:${colorOf(s)}`, gone = s.value === undefined ? "na" : "";
  const y0 = wide ? (w ? 46 : 72) : w ? 41 : 62, gray = s.old || s.value === undefined;
  const y1 = wide ? H - (w ? 20 : 28) : H - (w ? (gray ? 46 : 38) : gray ? 58 : 50);
  if (H < (w ? 78 : 118)) {
    const nw = w ? 0 : clamp(W - 262, 0, 130), x1 = W - (w ? 86 : 122), px = w ? 27 : 34;
    const g = nw > 40 ? graph(s, id, nw, x1 - nw, x1 - 8, 7, H - 7, 180, 0.72, x1 - nw) : undefined;
    const room = g === undefined ? W - (w ? 27 : 38) - markWide(s, px) : x1 - nw - 24;
    return { cls: gone, vars, body: html`${g === undefined ? nothing : scene(b, `<defs>${g.defs}<clipPath id="${id}c"><rect x="${f(x1 - nw)}" width="${f(nw)}" height="${f(H)}" rx="8"/></clipPath></defs><g clip-path="url(#${id}c)">${g.svg}</g>`)}<div class="pad r"><div class="col sp">${says(t, s, room, w || W > 280 ? "short" : "word")}</div>${mark(s, px)}</div>` };
  }
  const x1 = W - (wide ? (w ? 34 : 48) : w ? 14 : 20), hours = t.option("hours"), minutes = hours === "6" ? 360 : hours === "12" ? 720 : 180;
  const g = graph(s, id, W, w ? -4 : -6, x1, y0, y1, minutes, w ? 0.8 : 1);
  const label = (x: number, y: number, words: string, end = "middle") => `<text x="${f(x)}" y="${f(y)}" text-anchor="${end}">${words}</text>`;
  let more = "";
  if (wide) {
    const now = t.sample ? new Date(2026, 11, 16, 21, 41) : new Date(), step = minutes > 360 ? 3 : minutes > 180 ? 2 : 1;
    const at = new Date(now); at.setMinutes(0, 0, 0);
    while (at.getHours() % step !== 0) at.setHours(at.getHours() - 1);
    for (; (now.getTime() - at.getTime()) / 60_000 < minutes; at.setHours(at.getHours() - step)) {
      const x = g.px((now.getTime() - at.getTime()) / 60_000);
      more += `<path d="M${f(x)} ${f(y0)}V${f(y1)}" stroke="#fff" stroke-opacity=".07"/>`;
      if (x > 22 && x < W - (w ? 30 : 74)) more += label(x, H - (w ? 6 : 11), clockWords(at).replace(/:00(?= )/, ""));
    }
    const top = g.py(s.high), foot = g.py(s.low), edge = W - (w ? 8 : 14);
    more += label(edge, top + 4, sugarFigure(s.high, s.unit), "end") + (foot - top >= 13 ? label(edge, foot + 4, sugarFigure(s.low, s.unit), "end") : "") + (w ? "" : label(edge, H - 11, s.unit, "end"));
  }
  const drawn = scene(b, `<defs>${g.defs}</defs>${more}${g.svg}`), size = wide ? (w ? 35 : 56) : w ? (W >= 80 ? 33 : 27) : W < 120 ? 30 : W < 150 ? 34 : 46;
  if (wide) return { cls: gone, vars, body: html`${drawn}<div class="pad" style=${w ? "padding:8px 11px" : ""}><div class="row" style="align-items:flex-start"><div class="col sp" style=${`padding-top:${w ? 1 : 3}px;gap:1px`}>${says(t, s, W - (w ? 29 : 38) - markWide(s, size), w ? "word" : "full")}</div>${mark(s, size)}</div></div>` };
  return { cls: gone, vars, body: html`${drawn}<div class="pad">${mark(s, size)}<div class="end col">${says(t, s, W - (w ? 20 : 28), W < (w ? 90 : 120) ? "word" : w || W < 200 ? "short" : "full")}</div></div>` };
};

/** The same in plain facts, for a whole style. */
export function sugarPlain(t: LiveDraw): LivePlain {
  const s = sugarOf(t), m = Math.floor(s.ago);
  if (s.value === undefined) return { kind: { is: "words" }, icon: t.icon, name: nameOf(t), value: "?", unit: "", line: "No reading", tone: "rest", buttons: [], isGone: true };
  return {
    kind: { is: "chart", values: s.past.filter(([ago]) => ago <= 180).map(([, v]) => clamp((Math.log(v) - Math.log(s.low * 0.74)) / (Math.log(s.high * 1.3) - Math.log(s.low * 0.74)), 0, 1)), marks: [] }, icon: t.icon, name: nameOf(t), value: s.figure, unit: /\d/.test(s.figure) ? ` ${s.unit}` : "",
    line: s.old ? spellOld(s.ago) : `${WORD[s.zone]}, ${m < 1 ? "just now" : `${m} min ago`}`, tone: s.old ? "rest" : s.zone === "in" ? "good" : s.zone === "high" ? "warm" : "bad", buttons: [], isGone: false,
  };
}

/** On an iPad both are what the mock drew, larger. */
export const sugarStills = { glucose: grown(361, 186, glucose) };

export const SUGAR_STYLES = `
.he4mk{display:flex;align-items:baseline;flex:none;font-weight:600;letter-spacing:-.045em;line-height:.98;white-space:nowrap}.he4mk svg{width:.7em;height:.7em;margin-left:.14em;overflow:visible;flex:none;transform:translateY(.01em)}.he4mk path{fill:none;stroke:currentColor;stroke-width:17.5;stroke-linecap:round;stroke-linejoin:round}
.he4age{font-size:23px;line-height:1.1;font-weight:600;letter-spacing:-.02em;white-space:nowrap}.wx .he4age{font-size:15.5px}
.k-glucose .pad.r{flex-direction:row;align-items:center;gap:10px;padding:0 14px}.wx .k-glucose .pad.r{gap:7px;padding:0 10px}
.root .k-glucose{background:linear-gradient(160deg,#2b3136,#191c20)}.k-glucose text{font-weight:500;font-size:12px;fill:#fff;fill-opacity:.6}.wx .k-glucose text{font-size:11px}
`;
