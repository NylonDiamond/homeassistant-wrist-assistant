// The stills of blood sugar: a line through its band, and a boat between two
// banks (tiles/health.js of docs/new-subjects-mocks-2026-12 in the app repo).
// The rules are the app's (LiveSugar.swift): a quick look, never an alarm.

import { type TemplateResult, html, nothing, svg } from "lit";
import { changedOf } from "../../live-answers.js";
import type { LiveEntity } from "../../live-tiles.js";
import type { LivePlain } from "../dress/plain.js";
import { line, wordsWidth } from "../fit.js";
import { isTallSugar, sugarTall } from "./health-sugar-tall.js";
import { type LiveDraw, type LiveStill, artId, clamp, clockWords, f, grown, isGone, lg, lh, numberOf, rg, rnd, scene, times } from "./machines-kit.js";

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

// ── the river, from above at dusk ────────────────────────────────────────

function tree(x: number, y: number, r: number, n: number, gray: boolean): string {
  const shade = `<ellipse cx="${f(x + r * 0.95)}" cy="${f(y + r * 0.6)}" rx="${f(r * 1.5)}" ry="${f(r * 0.8)}" transform="rotate(30 ${f(x + r * 0.95)} ${f(y + r * 0.6)})" fill="#070b18" opacity=".4"/>`;
  if (n % 3 === 1) {
    const star = (R: number, q: number, dx: number) => `${times(22, (i) => { const a = (i * Math.PI) / 11 + q, z = i % 2 ? R * 0.62 : R * (0.92 + 0.14 * rnd(n + i)); return `${i ? "L" : "M"}${f(x + dx + Math.cos(a) * z)} ${f(y + dx + Math.sin(a) * z)}`; }).join("")}z`;
    return shade + (gray ? ["#262b35", "#363c48", "#4b515e", "#6a707d"] : ["#12262f", "#1e3a40", "#3a5a50", "#8f8a62"]).map((c, i) => `<path d="${star(r * [1.12, 0.84, 0.56, 0.27][i]!, i * 0.2 + rnd(n), -r * 0.07 * i)}" fill="${c}"/>`).join("");
  }
  const colors = gray ? ["#272c36", "#3a404c", "#4d5360", "#717684"] : n % 3 ? ["#2c2733", "#4a3b46", "#7a5650", "#c98a62"] : ["#16292f", "#274540", "#486650", "#a89560"];
  return shade + colors.map((c, j) => {
    const R = r * [0.74, 0.6, 0.46, 0.26][j]!, N = [9, 8, 6, 4][j]!, z = r * [0.42, 0.34, 0.25, 0.17][j]!, d = -r * [0, 0.12, 0.24, 0.42][j]!;
    return `${times(N, (i) => { const q = (i / N) * 6.283 + j + rnd(n + i + j * 7) * 0.5; return `<circle cx="${f(x + d + Math.cos(q) * R * (0.82 + 0.3 * rnd(n + i * 3 + j)))}" cy="${f(y + d + Math.sin(q) * R * (0.82 + 0.3 * rnd(n + i * 5 + j)))}" r="${f(z * (0.85 + 0.3 * rnd(n + i + j * 13)))}" fill="${c}"/>`; }).join("")}<circle cx="${f(x + d)}" cy="${f(y + d)}" r="${f(R * 0.9)}" fill="${c}"/>`;
  }).join("");
}
const boat = (id: string, g: boolean): string => `<ellipse cx="3" cy="6" rx="25" ry="9.5" fill="#071022" opacity=".42"/><g stroke-linecap="round"><path d="M-3 -7L-13 -20M-3 7L-13 20" stroke="${g ? "#8a8d95" : "#dba870"}" stroke-width="1.7"/><path d="M-11.5 -18L-15.5 -23.2M-11.5 18L-15.5 23.2" stroke="${g ? "#a3a6ad" : "#f0c48e"}" stroke-width="4"/></g><path d="M25 0C17 -8.5 2 -10.8 -20 -7.2Q-22.5 0 -20 7.2C2 10.8 17 8.5 25 0z" fill="url(#${id}h)"/><path d="M21 0C14 -6.3 1 -8 -17.8 -5.2Q-19.4 0 -17.8 5.2C1 8 14 6.3 21 0z" fill="url(#${id}i)"/><path d="M19 0H-18.5M15 -2.9C5 -4.2 -6 -4 -18 -2.9M15 2.9C5 4.2 -6 4 -18 2.9" stroke="#000" stroke-opacity=".28" stroke-width=".7" fill="none"/><path d="M-11.5 -6.3v12.6M-1 -7v14M9 -5v10" stroke="#000" stroke-opacity=".35" stroke-width="4" transform="translate(.9 .7)"/><path d="M-11.5 -6.2v12.4M-1 -6.9v13.8M9 -5v10" stroke="${g ? "#9c9fa7" : "#d59a5e"}" stroke-width="3.4"/><path d="M25 0C17 -8.5 2 -10.8 -20 -7.2" fill="none" stroke="${g ? "#c3c5cb" : "#ffd9a3"}" stroke-width="1.3" stroke-linecap="round"/>${g ? "" : `<circle cx="16.5" cy="0" r="15" fill="url(#${id}g)"/><circle cx="16.5" cy="0" r="2.5" fill="#fff3cf"/>`}`;
const PICKED = [[0.565, -34, 9, 4], [0.625, -25, 14, 3], [0.69, -37, 10, 1], [0.735, -24, 8, 2], [0.5, 30, 8, 2], [0.555, 37, 12, 6], [0.62, 29, 9, 1], [0.675, 40, 13, 8], [0.74, 33, 8, 3]] as const;
const ellipse = (x: number, y: number, a: number, c: number, fill: string, more = ""): string => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(a)}" ry="${f(c)}" fill="${fill}"${more}/>`;

const steadyriver: LiveStill = (t) => {
  const s = sugarOf(t), b = t.box, w = b.watch, { w: W, h: H } = b, id = artId("ri"), none = s.value === undefined, g = none || s.old;
  const flat = H < (w ? 78 : 110), wide = W > (w ? 150 : 260), k = flat ? 0.52 : w ? 0.6 : wide ? 1 : 0.78;
  const head = flat ? 0 : none ? (w ? 20 : 26) : w ? (wide ? 42 : 46) : wide ? 77 : 64, foot = flat ? 0 : w ? 34 : wide ? 36 : 44;
  const RW = flat ? H * 0.6 : (H - head - foot) * (wide ? 0.84 : 0.8), yc = flat ? H / 2 : head + (H - head - foot) / 2 + (wide ? 3 : 4), x1 = W * (flat ? 0.58 : wide ? 0.72 : 0.81);
  const pos = (v: number) => (Math.log(v) - Math.log(s.low)) / (Math.log(s.high) - Math.log(s.low));
  // Without a past the water bends a little, as water does.
  const slow = (ago: number) => {
    if (s.past.length === 0) return Math.sin(ago / 38) * 0.26;
    let a = 0, n = 0;
    for (const [q, v] of s.past) { const e = Math.exp(-(((q - Math.max(ago, 0)) / 26) ** 2)); a += (clamp(pos(v), -0.4, 1.4) - 0.5) * e; n += e; }
    return n > 0.0001 ? a / n : 0;
  };
  const px = (ago: number) => x1 - ((x1 + 10) * ago) / 180;
  const Y = (x: number, p: number) => yc - slow(((x1 - x) / (x1 + 10)) * 180) * RW * (flat ? 0.2 : 0.34) + (0.5 - p) * RW;
  const xs = times(27, (i) => -14 + ((W + 28) * i) / 26);
  const wob = (x: number, q: number) => (Math.sin((x * 0.05) / k + q) * 1.6 + Math.sin((x * 0.13) / k + q * 2)) * k;
  const shape = (o: number, q: number) => `${smooth(xs.map((x) => [x, Y(x, 1) - o + wob(x, q)] as const))}L${smooth(xs.map((x) => [x, Y(x, 0) + o + wob(x, q + 2)] as const).reverse()).slice(1)}z`;
  const most = flat ? 0.3 : 0.36;
  const place = (v: number) => { const p = pos(v); return p > 1 ? 1 + Math.min(most, (p - 1) * 0.8) : p < 0 ? -Math.min(most, -p * 0.8) : p; };
  const way = s.past.filter(([ago]) => ago <= 190 && ago >= s.ago).map(([ago, v]) => [px(ago), Y(px(ago), place(v))] as const);
  const bx = px(Math.min(s.ago, 162)), by = none ? 0 : Y(bx, place(s.value!));
  const before = way.length > 2 ? way[way.length - 3] : undefined, path = before === undefined ? 0 : (Math.atan2(by - before[1], bx - before[0]) * 180) / Math.PI;
  const turn = clamp(s.trend === undefined ? path : s.trend[0] * 0.42 + path * 0.25, -44, 44), land = !none && (s.value! > s.high * 1.03 || s.value! < s.low * 0.98);
  let shore = "";
  if (!flat) {
    let grass = "";
    for (let i = 0; i < (w ? 14 : wide ? 46 : 26); i++) { const up = i % 2, x = rnd(i + 201) * W, y = Y(x, up ? 1 : 0) + (up ? -1 : 1) * (15 + rnd(i + 261) * 34) * k; grass += `M${f(x - 2 * k)} ${f(y - 3.4 * k)}L${f(x)} ${f(y)}L${f(x + 0.6 * k)} ${f(y - 4.4 * k)}M${f(x)} ${f(y)}L${f(x + 3 * k)} ${f(y - 3 * k)}`; }
    shore += `<path d="${grass}" fill="none" stroke="${g ? "#7b818e" : "#b08d74"}" stroke-opacity=".34" stroke-width="${f(k + 0.1)}" stroke-linecap="round"/>`;
    for (let i = 0; i < (w ? 8 : wide ? 20 : 12); i++) { const up = i % 2, x = rnd(i + 91) * W, y = Y(x, up ? 1 : 0) + (up ? -1 : 1) * (4.5 + rnd(i + 17) * 4) * k, z = (1.3 + 1.7 * rnd(i + 37)) * k; shore += ellipse(x + z * 0.5, y + z * 0.5, z * 1.3, z, "#1a1a26", ' opacity=".45"') + ellipse(x, y, z * 1.3, z, g ? "#8a8e98" : i % 3 ? "#a58f8c" : "#cbb0a0"); }
    const picked = wide && !w && !none, count = w ? 9 : picked ? 0 : 15;
    for (let i = 0; i < count; i++) {
      const up = i % 2 === 0, x = ((i + 0.5) / count) * (W + 20) - 10 + rnd(i + 3) * 8, z = (w ? 6.5 : 11) * (0.72 + 0.6 * rnd(i + 31)) * (wide || w ? 1 : 0.86), edge = Y(x, up ? 1 : 0);
      const y = up ? edge - (w ? 12 : 20) * (1.05 + rnd(i + 77) * 1.6) * k ** 0.3 - z * 0.3 : edge + (w ? 11 : 19) * (1.05 + rnd(i + 77) * 1.1) * k ** 0.3 + z * 0.3;
      if (up ? (x < W * (wide ? 0.5 : 0.8) && y < head + 4) || y < -z : (x < W * (wide ? 0.46 : 0.8) && y > H - foot - 8) || y > H + z) continue;
      if (wide && !w && x > W - 78) continue;
      shore += tree(x, y, z, i * 7 + 3, g);
    }
    if (picked) for (const [q, o, z, n] of PICKED) shore += tree(W * q, Y(W * q, o < 0 ? 1 : 0) + o, z, n, g);
  }
  let light = "", sun = "";
  for (let i = 0; i < (flat ? 6 : w ? 8 : wide ? 22 : 12); i++) { const x = rnd(i + 5) * (W + 30) - 15, l = (5 + 9 * rnd(i + 66)) * k; light += `M${f(x)} ${f(Y(x, 0.1 + 0.8 * rnd(i + 41)))}q${f(l / 2)} ${f(-1.8 * k)} ${f(l)} 0`; }
  if (!g) for (let i = 0; i < (flat ? 4 : w ? 7 : wide ? 16 : 10); i++) { const x = rnd(i + 301) ** 1.7 * W * 0.42, l = (7 + 12 * rnd(i + 361)) * k; sun += `M${f(x)} ${f(Y(x, 0.12 + 0.76 * rnd(i + 331)))}q${f(l / 2)} ${f(-1.6 * k)} ${f(l)} 0`; }
  const pal = g ? { l: ["#454a56", "#2d323d", "#1f242e"], s: ["#7b7d85", "#5a5d67"], w: ["#8b93a3", "#5b6578", "#3c4659", "#323b4d"] } : { l: ["#7a5560", "#3d3d55", "#1f2b3d"], s: ["#d9a183", "#8c7078"], w: ["#ffb48a", "#b57c9c", "#466da2", "#295384"] };
  const across = (name: string, x1: number, y1: number, x2: number, y2: number, ...list: (readonly [number, string])[]) => `<linearGradient id="${id}${name}" gradientUnits="userSpaceOnUse" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}">${list.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>`;
  const defs = across("l", 0, 0, W, H, [0, pal.l[0]!], [0.45, pal.l[1]!], [1, pal.l[2]!]) + across("s", 0, 0, W, 0, [0, pal.s[0]!], [1, pal.s[1]!]) + across("w", 0, yc - RW / 2, W, yc + RW / 2, [0, pal.w[0]!], [0.3, pal.w[1]!], [0.68, pal.w[2]!], [1, pal.w[3]!])
    + lh(`${id}t`, [0, "#fff", 0], [0.35, "#fff", 0.35], [1, "#fff", 0.95]) + lg(`${id}h`, [0, g ? "#83868e" : "#a5683a"], [1, g ? "#4a4d55" : "#4c2914"]) + lg(`${id}i`, [0, g ? "#55585f" : "#6d3f20"], [1, g ? "#74777e" : "#a86c3c"]) + rg(`${id}g`, 16.5, 0, 15, [0, "#ffdf9a", 0.85], [0.4, "#ffb65a", 0.3], [1, "#ff9d3a", 0])
    + rg(`${id}k`, 0, 0, +f(flat ? W * 0.5 : Math.min(W * 0.6, head * 2.1)), [0, "#0b0f1c", flat ? 0.5 : 0.66], [0.45, "#0b0f1c", flat ? 0.3 : 0.36], [1, "#0b0f1c", 0]) + lg(`${id}f`, [0, "#0a0e1a", 0], [1, "#0a0e1a", 0.72]) + `<clipPath id="${id}c"><path d="${shape(0, 0)}"/></clipPath>`;
  const d = way.length > 1 ? smooth(way) : "";
  const label = (y: number, words: string) => `<text x="${f(W - (w ? 8 : 14))}" y="${f(clamp(y, 13, H - 5))}" text-anchor="end">${words}</text>`;
  const wake = g || land ? "" : `<g fill="none" stroke="#fff" stroke-linecap="round" stroke-width="1.3" opacity=".3"><path d="M-20 -6Q-36 -8 -54 -17M-20 6Q-36 8 -54 17M-23 -3Q-34 -4 -43 -8M-23 3Q-34 4 -43 8"/></g>`;
  const drawn = `<defs>${defs}</defs><rect width="${f(W)}" height="${f(H)}" fill="url(#${id}l)"/>${flat ? "" : times(w ? 5 : 11, (i) => ellipse(rnd(i + 13) * W, rnd(i + 53) * H, 30 * k + 30 * k * rnd(i), 9 * k + 8 * k * rnd(i + 8), i % 2 ? "#fff" : "#000", ` transform="rotate(-8 ${f(W / 2)} ${f(H / 2)})" opacity="${i % 2 ? 0.045 : 0.09}"`)).join("")}<path d="${shape(15 * k, 1)}" fill="${g ? "#3b404b" : "#5d5a5c"}" opacity=".6"/><path d="${shape(9.5 * k, 1.5)}" fill="url(#${id}s)"/><path d="${shape(3.4 * k, 0.4)}" fill="${g ? "#4c515d" : "#6d5a68"}"/><path d="${shape(1.2 * k, 0)}" fill="#fff" opacity="${g ? 0.25 : 0.5}"/><path d="${shape(0, 0)}" fill="url(#${id}w)"/><g clip-path="url(#${id}c)"><path d="${shape(-RW * 0.13, 0.6)}" fill="#1c3a66" opacity="${g ? 0.12 : 0.2}"/><path d="${shape(-RW * 0.27, 1.8)}" fill="#152d56" opacity="${g ? 0.12 : 0.2}"/><path d="${light}" fill="none" stroke="#fff" stroke-opacity="${g ? 0.2 : 0.42}" stroke-width="${f(1.3 * k + 0.2)}" stroke-linecap="round"/>${sun === "" ? "" : `<path d="${sun}" fill="none" stroke="#ffd9ae" stroke-opacity=".62" stroke-width="${f(1.7 * k + 0.2)}" stroke-linecap="round"/>`}${d === "" ? "" : `<path d="${d}" fill="none" stroke="url(#${id}t)" stroke-opacity=".2" stroke-width="${f(11 * k)}" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="url(#${id}t)" stroke-width="${f(2.4 * k)}" stroke-linejoin="round"/>`}</g>${shore}<rect width="${f(W)}" height="${f(H)}" fill="url(#${id}k)"/>${flat ? "" : `<rect y="${f(H - foot - 26)}" width="${f(W)}" height="${f(foot + 26)}" fill="url(#${id}f)"/>`}${wide && !flat ? label(Y(W - 20, 1) - (w ? 9 : 17), (w ? "" : "High ") + sugarFigure(s.high, s.unit)) + label(Y(W - 20, 0) + (w ? 17 : 27), (w ? "" : "Low ") + sugarFigure(s.low, s.unit)) : ""}${none ? "" : `<g transform="translate(${f(bx)} ${f(by)}) rotate(${f(turn)}) scale(${k})">${wake}<g${g ? ' opacity=".85"' : ""}>${boat(id, g)}</g></g>`}`;
  const cls = none ? "na" : "", vars = "--c:#f2a37c";
  if (flat) return { cls, vars, body: html`${scene(b, drawn)}<div class="pad r"><div class="col sp">${says(t, s, W - (w ? 27 : 38) - markWide(s, w ? 27 : 34), w || W > 280 ? "short" : "word")}</div>${mark(s, w ? 27 : 34)}</div>` };
  return { cls, vars, body: html`${scene(b, drawn)}<div class="pad" style=${w ? "padding:8px 11px" : ""}>${mark(s, w ? (wide ? 37 : 27) : wide ? 52 : W < 150 ? 33 : 40)}<div class="end col">${says(t, s, W - (w ? 22 : 28), W < (w ? 90 : 120) ? "word" : w || W < 200 ? "short" : "full")}</div></div>` };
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
export const sugarStills = { glucose: grown(361, 186, glucose), steadyriver: grown(361, 218, steadyriver) };

export const SUGAR_STYLES = `
.he4mk{display:flex;align-items:baseline;flex:none;font-weight:600;letter-spacing:-.045em;line-height:.98;white-space:nowrap}.he4mk svg{width:.7em;height:.7em;margin-left:.14em;overflow:visible;flex:none;transform:translateY(.01em)}.he4mk path{fill:none;stroke:currentColor;stroke-width:17.5;stroke-linecap:round;stroke-linejoin:round}
.he4age{font-size:23px;line-height:1.1;font-weight:600;letter-spacing:-.02em;white-space:nowrap}.wx .he4age{font-size:15.5px}
.k-glucose .pad.r,.k-steadyriver .pad.r{flex-direction:row;align-items:center;gap:10px;padding:0 14px}.wx .k-glucose .pad.r,.wx .k-steadyriver .pad.r{gap:7px;padding:0 10px}
.root .k-glucose{background:linear-gradient(160deg,#2b3136,#191c20)}.k-glucose text{font-weight:500;font-size:12px;fill:#fff;fill-opacity:.6}.wx .k-glucose text{font-size:11px}
.root .k-steadyriver{background:#232a3d}.k-steadyriver text{font-weight:600;font-size:12px;fill:#fff;fill-opacity:.82;text-shadow:0 1px 3px #000a}.wx .k-steadyriver text{font-size:11px}
`;
