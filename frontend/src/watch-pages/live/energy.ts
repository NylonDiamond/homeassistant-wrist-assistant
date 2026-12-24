// The stills of energy: where the power comes from, what uses the most, and the
// day in bars. A plug and an appliance are in power.ts. The mock's drawings are
// in 40-weather-sensor-calendar.js.

import { type TemplateResult, html, nothing } from "lit";
import type { LiveEntity } from "../live-tiles.js";
import { art, hourWords, kilowatts, wordsOf } from "./art.js";
import { type LiveFamily, type LiveStill, clamp, isGone, numberOf, rail } from "./kit.js";
import { APPLIANCE_STYLES, PLUG_STYLES, appliance, plug } from "./power.js";

const SUN = "#ffc53d";
const BAT = "#3ecf7c";
const GRID = "#8d9cff";

// ── a day of a home, for the samples ─────────────────────────────────────

/** 9:41 PM, where the mock's day stands. */
const NOW = 21.683;
const USE = [0.4, 0.4, 0.4, 0.4, 0.4, 0.5, 0.9, 1.7, 1.2, 0.7, 0.6, 0.6, 0.8, 0.7, 0.6, 0.7, 1, 1.9, 2.6, 2.2, 1.8, 1.4, 1.4];
const MADE = [0, 0, 0, 0, 0, 0, 0, 0, 0.3, 1.2, 2.4, 3.4, 3.8, 3.5, 2.6, 1.4, 0.3, 0, 0, 0, 0, 0, 0];

/** Power in kilowatts by its way: from the sun to the house, the battery and the
 * grid; from the battery and the grid to the house. */
export interface Flow {
  sh: number;
  sb: number;
  sg: number;
  bh: number;
  gh: number;
  home: number;
}

const DAY: readonly Flow[] = (() => {
  let charge = 2.2;
  return USE.map((use, i) => {
    const made = MADE[i]!;
    const sh = Math.min(use, made);
    const left = made - sh;
    const sb = Math.min(left, 2.4, Math.max(0, 12 - charge));
    const short = use - sh;
    const bh = charge > 1.6 ? short * 0.79 : 0;
    charge += sb - bh;
    return { sh, sb, sg: left - sb, bh, gh: short - bh, home: use };
  });
})();

const ease = (P: readonly number[], at: number): number => {
  const x = clamp(at, 0, P.length - 1);
  const i = Math.min(P.length - 2, Math.floor(x));
  const f = x - i;
  const p = (j: number) => P[clamp(j, 0, P.length - 1)]!;
  const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
  return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
};
const sampleFlow = (hour: number): Flow => {
  const way = (key: "sh" | "sb" | "sg" | "bh" | "gh") => {
    const v = Math.max(0, ease(DAY.map((f) => f[key]), hour));
    return v < 0.04 ? 0 : v;
  };
  const flow = { sh: way("sh"), sb: way("sb"), sg: way("sg"), bh: way("bh"), gh: way("gh") };
  return { ...flow, home: flow.sh + flow.bh + flow.gh };
};

// ── the home's own ───────────────────────────────────────────────────────

/** The ways of the power by what the sources say: the sun is never less than
 * nothing, the battery and the grid are less than nothing when power goes in. */
export function flowOf(solar: number, battery: number, grid: number): Flow {
  const made = Math.max(0, solar);
  const home = Math.max(0, made + battery + grid);
  const sh = Math.min(home, made);
  const bh = Math.min(home - sh, Math.max(0, battery));
  return { sh, bh, gh: Math.max(0, home - sh - bh), sb: Math.max(0, -battery), sg: Math.max(0, -grid), home };
}

const kw = (v: number): string => v.toFixed(1);
/** What most of it comes from. */
function mostly(f: Flow, short = false): string {
  if (f.home <= 0) return "Nothing used now";
  const [most, from] = ([[f.sh, "the sun"], [f.bh, "the battery"], [f.gh, "the grid"]] as const).reduce((a, b) => (b[0] > a[0] ? b : a));
  const all = most > f.home * 0.985;
  return short ? `${all ? "All" : "Mostly"} ${from.slice(4)}` : `${all ? "All" : "Mostly"} from ${from}`;
}

const mix = (f: Flow): TemplateResult => html`<div class="mx">${([[SUN, f.sh], [BAT, f.bh], [GRID, f.gh]] as const).filter(([, v]) => v > 0).map(([c, v]) => html`<i style=${`background:${c};flex:${(v / (f.home || 1)).toFixed(3)}`}></i>`)}</div>`;

const SUN_TRACK = `linear-gradient(90deg,${Array.from({ length: 23 }, (_, i) => `color-mix(in srgb,${SUN} ${Math.round((MADE[i]! / 3.8) * 100)}%,#ffffff30)`).join(",")})`;

const energy: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const sum = (role: string) => t.role(role).map(kilowatts).filter((v) => v !== undefined).reduce((a, v) => a + v, 0);
  const has = (role: string) => t.sample || t.role(role).length > 0;
  const f = t.sample ? sampleFlow(NOW) : flowOf(sum("solar"), sum("battery"), sum("grid"));
  const gone = !t.sample && ["solar", "battery", "grid"].every((role) => t.role(role).every(isGone));
  const vars = `--c:${SUN}`;
  const cls = gone ? "gone" : "";
  const value = gone ? html`Offline` : html`${kw(f.home)}<small> kW</small>`;
  const called = t.name === t.face.name ? "Home" : t.name;
  if (b.low) {
    const tight = b.w < (w ? 130 : 240);
    return { vars, cls, body: html`<div class="pad r">${tight ? nothing : html`<div class="well" style="--c:#fff">${t.symbol("house.fill", w ? 14 : 18)}</div>`}<div class="col sp" style=${`gap:${w ? 4 : 6}px`}><div class="nm">${tight || w || called !== "Home" ? called : "Home uses now"}</div>${mix(f)}</div><div class="val" style=${w ? "font-size:17px" : tight ? "font-size:19px" : ""}>${value}</div></div>` };
  }
  if (b.w < (w ? 150 : 260) || b.h < (w ? 88 : 140)) {
    return { vars, cls, body: html`<div class="pad"><div class=${b.w < (w ? 120 : 150) ? "val" : "big"}>${value}</div><div class="end col" style=${`gap:${w ? 4 : 6}px`}><div class="nm">${w || b.w < 150 || gone ? called : mostly(f, true)}</div>${mix(f)}</div></div>` };
  }
  const y0 = w ? 8 : 12;
  const H = b.h - (w ? 14 : 22) - y0;
  // Only the sources the home has, each in its own part of the height.
  const sources = ([
    { key: "sun", name: "Sun", icon: "sun.max.fill", color: SUN, value: f.sh + f.sb + f.sg, rest: "Down", role: "solar" },
    { key: "battery", name: "Battery", icon: "battery.75percent", color: BAT, value: f.bh, rest: f.sb > 0 ? "Charging" : "Resting", role: "battery" },
    { key: "grid", name: "Grid", icon: "bolt.fill", color: GRID, value: f.gh, rest: f.sg > 0 ? "Selling" : "Not used", role: "grid" },
  ] as const).filter((one) => has(one.role));
  const yOf = (key: string) => {
    const i = sources.findIndex((one) => one.key === key);
    return i < 0 ? y0 + H / 2 : y0 + (H * (2 * i + 1)) / (2 * sources.length);
  };
  const most = Math.max(f.home, f.sh + f.sb + f.sg, 0.1);
  const K = Math.min(H * (w ? 0.105 : 0.108), (H * 0.52) / most);
  const L = w ? 62 : 112;
  const R = b.w - (w ? 88 : 141);
  const ex = clamp((f.sb + f.sg) / 0.5, 0, 1);
  const hy = y0 + H / 2 + ((w ? 20 : 33) - H / 2) * ex;
  const by = y0 + H * (w ? 0.62 : 0.63);
  const gy = y0 + H * 0.9;
  type Band = readonly [number, number];
  const stack = (center: number, parts: readonly number[]): Band[] => {
    let y = center - (parts.reduce((a, v) => a + v, 0) * K) / 2;
    return parts.map((v) => { const band: Band = [y, y + v * K]; y = band[1]; return band; });
  };
  const S = stack(Math.max(yOf("sun"), y0 + ((f.sh + f.sb + f.sg) * K) / 2), [f.sh, f.sb, f.sg]);
  const home = stack(hy, [f.sh, f.bh, f.gh]);
  const fromBattery = stack(yOf("battery"), [f.bh])[0]!;
  const fromGrid = stack(yOf("grid"), [f.gh])[0]!;
  const toBattery = stack(by, [f.sb])[0]!;
  const toGrid = stack(gy, [f.sg])[0]!;
  const n = (v: number) => v.toFixed(1);
  const ribbon = (a: Band, z: Band, id: string, v: number) => {
    if (v <= 0) return "";
    const m = (L + R) / 2;
    const [ya, yz] = [(a[0] + a[1]) / 2, (z[0] + z[1]) / 2];
    return `<path d="M${L} ${n(a[0])}C${m} ${n(a[0])} ${m} ${n(z[0])} ${R} ${n(z[0])}V${n(z[1])}C${m} ${n(z[1])} ${m} ${n(a[1])} ${L} ${n(a[1])}Z" fill="url(#ef-${id})"/><path class="fw" stroke-width="${n(Math.min(w ? 2.4 : 3.2, v * K * 0.5))}" opacity=".8" d="M${L} ${n(ya)}C${m} ${n(ya)} ${m} ${n(yz)} ${R} ${n(yz)}"/>`;
  };
  const fade = (id: string, c: string) => `<linearGradient id="ef-${id}" x1="${L}" x2="${R}" y1="0" y2="0" gradientUnits="userSpaceOnUse"><stop stop-color="${c}" stop-opacity=".95"/><stop offset="1" stop-color="${c}" stop-opacity=".42"/></linearGradient>`;
  const cap = (x: number, from: number, to: number, c: string) => (to - from > 0.3 ? `<rect x="${x}" y="${n(from - 1)}" width="${w ? 3 : 4}" height="${n(to - from + 2)}" rx="${w ? 1.5 : 2}" fill="${c}"/>` : "");
  const left = L - (w ? 3 : 4);
  const streams = art(`<svg class="fl" width="${b.w}" height="${b.h}" viewBox="0 0 ${b.w} ${b.h}" aria-hidden="true"><defs>${fade("s", SUN)}${fade("b", BAT)}${fade("g", GRID)}</defs>${ribbon(S[2]!, toGrid, "s", f.sg)}${ribbon(S[1]!, toBattery, "s", f.sb)}${ribbon(fromGrid, home[2]!, "g", f.gh)}${ribbon(fromBattery, home[1]!, "b", f.bh)}${ribbon(S[0]!, home[0]!, "s", f.sh)}${cap(left, S[0]![0], S[2]![1], SUN)}${cap(left, fromBattery[0], fromBattery[1], BAT)}${cap(left, fromGrid[0], fromGrid[1], GRID)}${cap(R, home[0]![0], home[2]![1], "#fff")}${cap(R, toBattery[0], toBattery[1], BAT)}${cap(R, toGrid[0], toGrid[1], GRID)}</svg>`);
  const lone = (role: string) => !t.sample && t.role(role).every(isGone);
  const rows = sources.map((one) => {
    const on = one.value >= 0.04;
    const words = on ? `${kw(one.value)}${w ? "" : " kW"}` : w ? "0" : lone(one.role) ? "Offline" : one.rest;
    return html`<div class="sr" style=${`--q:${one.color};left:${w ? 10 : 14}px;top:${n(yOf(one.key))}px;opacity:${on ? 1 : 0.34}`}><span class="q">${t.symbol(one.icon, w ? 15 : 20)}</span><div class="col">${w ? nothing : html`<div class="nm">${one.name}</div>`}<div class=${w ? "nm" : "sub"}>${words}</div></div></div>`;
  });
  const goal = (y: number, name: string, words: string) => html`<div class="sr" style=${`left:${R + (w ? 9 : 14)}px;top:${n(y)}px;opacity:${ex}`}><div class="col"><div class="nm">${name}</div>${w ? nothing : html`<div class="sub">${words}</div>`}</div></div>`;
  return { vars, cls, body: html`${streams}${rows}
    <div class="hm" style=${`left:${R + (w ? 9 : 14)}px;top:${n(hy)}px`}><div class="big" style=${gone ? `font-size:${w ? 17 : 25}px` : w ? "font-size:28px" : ""}>${value}</div><div class="nm" style=${`margin-top:${w ? 1 : 3}px;max-width:${w ? 72 : 118}px`}>${called}</div></div>
    ${f.sb >= 0.04 ? goal(by, "Battery", `+${kw(f.sb)} kW`) : nothing}${f.sg >= 0.04 ? goal(gy, "Grid", `sold ${kw(f.sg)} kW`) : nothing}${rail(1, has("solar") ? SUN_TRACK : undefined)}` };
};

// ── what uses the most ───────────────────────────────────────────────────

interface User {
  name: string;
  watts: number;
  icon: string;
}

const TOP: readonly User[] = [
  { name: "Dishwasher", watts: 620, icon: "dishwasher.fill" }, { name: "Heating", watts: 310, icon: "thermometer.medium" }, { name: "Fridge", watts: 140, icon: "refrigerator.fill" },
  { name: "TV", watts: 118, icon: "tv.fill" }, { name: "Lights", watts: 96, icon: "lightbulb.fill" }, { name: "Computer", watts: 74, icon: "desktopcomputer" },
];
/** The symbol of a thing by the words in its name. */
const THINGS: readonly (readonly [RegExp, string])[] = [
  [/dish/, "dishwasher.fill"], [/dryer|drier/, "dryer.fill"], [/wash/, "washer.fill"], [/fridge|refrig|freez/, "refrigerator.fill"], [/oven|stove|hob|cook/, "oven.fill"],
  [/coffee|kettle|espresso/, "cup.and.saucer.fill"], [/\btv\b|televis/, "tv.fill"], [/heat|boiler|radiator|hvac|air con/, "thermometer.medium"], [/light|lamp/, "lightbulb.fill"],
  [/computer|\bpc\b|desk|server|\bnas\b/, "desktopcomputer"], [/\bcar\b|\bev\b|charger|wallbox/, "car.fill"],
];
/** A meter of the whole home, or of where the power comes from, uses nothing. */
const SOURCES = /grid|solar|\bpv\b|inverter|mains|total|whole|battery|house|\bhome power\b|\bphase\b/;

/** What uses power now, the most first: the picked meters as they are, those
 * found in the home without its sources. */
export function usersOf(meters: readonly LiveEntity[], nameOf: (entity: LiveEntity) => string): User[] {
  return meters.filter((one) => !SOURCES.test(wordsOf(one))).flatMap((one) => {
    const watts = kilowatts(one);
    if (watts === undefined || watts <= 0) return [];
    return [{ name: nameOf(one).replace(/\s+(current\s+)?(power|watts?)(\s+(consumption|usage|draw))?$/i, "") || nameOf(one), watts: Math.round(watts * 1000), icon: THINGS.find(([word]) => word.test(wordsOf(one)))?.[1] ?? "powerplug.fill" }];
  }).sort((a, b) => b.watts - a.watts);
}

const usebar: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const all = t.sample ? TOP : usersOf(t.role("devices"), t.nameOf);
  const vars = "--c:#ffb02e";
  const watts = (v: number) => html`${v >= 1000 ? (v / 1000).toFixed(1) : v}<small style="opacity:.7;font-weight:500"> ${v >= 1000 ? "kW" : "W"}</small>`;
  const title = b.h >= (w ? 92 : 140);
  const wide = b.w > (w ? 150 : 260);
  const own = t.name !== t.face.name;
  const head = title ? html`<div class=${wide ? "nm" : "sub"} style=${`height:${w ? 17 : 23}px`}>${own ? t.name : wide ? "Using the most now" : "Using most"}</div>` : nothing;
  if (all.length === 0) {
    const quiet = t.role("devices").length > 0;
    return { vars, body: html`<div class="pad">${head}<div class="end"><div class="well">${t.symbol(t.icon, w ? 15 : 20)}</div><div class="nm" style=${`margin-top:${w ? 6 : 10}px`}>${quiet ? "Nothing now" : "No meters yet"}</div><div class="sub">${quiet ? "All is quiet" : "Pick what to show"}</div></div></div>` };
  }
  const pd = w ? 18 : 28;
  const least = wide ? (w ? 20 : 26) : w ? 26 : 33;
  const room = b.h - pd - (title ? (w ? 17 : 23) : 0);
  const fit = Math.max(1, Math.floor((room + 1) / least));
  const list = all.slice(0, fit);
  // With few of them the rows keep their height and stand together.
  const row = Math.min(room / list.length, room / Math.min(fit, TOP.length));
  const bar = (v: number) => html`<div class="bk"><i style=${`width:${((v / all[0]!.watts) * 100).toFixed(1)}%`}></i></div>`;
  return { vars, body: html`<div class="pad">${head}<div style=${`--rh:${row.toFixed(1)}px`}>${list.map((r) => (wide
    ? html`<div class="ur"><span class="q">${t.symbol(r.icon, w ? 14 : 18)}</span><div class="nm" style=${`width:${w ? 74 : 86}px;font-weight:500`}>${r.name}</div>${bar(r.watts)}<div class="nm wt" style=${`width:${w ? 42 : 48}px`}>${watts(r.watts)}</div></div>`
    : html`<div class="v2"><p><span class="nm" style="font-weight:500">${r.name}</span><span class="nm wt">${watts(r.watts)}</span></p>${bar(r.watts)}</div>`))}</div></div>` };
};

// ── the day in bars ──────────────────────────────────────────────────────

type Parts = readonly (readonly [color: string, value: number])[];

/** The bars of a day by the hour, or of a week by the day. */
function bars(o: { w: number; h: number; l: number; top: number; bot: number; ty: number; count: number; parts: readonly Parts[]; ticks: readonly (readonly [number, string])[] }): TemplateResult {
  const st = (o.w - 2 * o.l) / o.count;
  const bw = Math.max(3, st * 0.62);
  const highest = Math.max(...o.parts.map((part) => part.reduce((a, [, v]) => a + v, 0)));
  const k = (o.h - o.bot - o.top) / (highest * (2.7 / 2.6));
  const n = (v: number) => v.toFixed(1);
  let g = "";
  for (let i = 0; i < o.count; i++) {
    const x = o.l + i * st + (st - bw) / 2;
    const part = o.parts[i];
    if (part === undefined) { g += `<circle cx="${n(x + bw / 2)}" cy="${n(o.h - o.bot - 2)}" r="1.500" fill="#fff" opacity=".28"/>`; continue; }
    let y = o.h - o.bot;
    const whole = part.reduce((a, [, v]) => a + v, 0) * k;
    if (whole <= 0) continue;
    g += `<clipPath id="db${i}"><rect x="${n(x)}" y="${n(y - whole)}" width="${n(bw)}" height="${n(whole)}" rx="${n(Math.min(3.5, bw / 2.4))}"/></clipPath><g clip-path="url(#db${i})">${part.map(([c, v]) => { y -= v * k; return `<rect x="${n(x)}" y="${n(y)}" width="${n(bw)}" height="${n(v * k)}" fill="${c}"/>`; }).join("")}</g>`;
  }
  const ax = o.ticks.map(([at, words]) => `<text x="${n(o.l + at * st + (at > 0 || o.count === 7 ? st / 2 : 0))}" y="${n(o.h - o.ty)}" text-anchor="${at > 0 || o.count === 7 ? "middle" : "start"}">${words}</text>`).join("");
  return art(`<svg class="eb" width="${n(o.w)}" height="${n(o.h)}" viewBox="0 0 ${n(o.w)} ${n(o.h)}" aria-hidden="true">${g}<g>${ax}</g></svg>`);
}

/** How a week of the mock's day goes, Monday first. */
const WEEK = [0.86, 0.97, 0.78, 1.04, 0.92, 1.3, 1.18];

const daychart: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const wide = b.w > (w ? 150 : 260);
  const show = t.option("show");
  const week = t.option("period") === "week";
  const partsOf = (f: Flow): Parts => (show === "made" ? [[SUN, f.sh + f.sb + f.sg]] : show === "grid" ? [[GRID, f.gh]] : [[SUN, f.sh], [BAT, f.bh], [GRID, f.gh]]);
  const hours = DAY.slice(0, 22).map(partsOf);
  const total = (list: readonly Parts[]) => list.reduce((a, part) => a + part.reduce((c, [, v]) => c + v, 0), 0);
  const days: Parts[] = WEEK.slice(0, 5).map((factor) => partsOf({ sh: 0, sb: 0, sg: 0, bh: 0, gh: 0, home: 0 }).map(([color], j) => [color, factor * hours.reduce((a, part) => a + part[j]![1], 0)] as const));
  const parts = week ? days : hours;
  // A meter that starts again every day says today by itself.
  const meter = t.entity ?? t.role("meter")[0];
  const today = !week && /\b(today|daily|day)\b/.test(wordsOf(meter)) && !isGone(meter) ? numberOf(meter) : undefined;
  const kwh = today ?? total(parts);
  const value = html`${kwh.toFixed(kwh < 99.95 ? 1 : 0)}<small> kWh</small>`;
  const span = week ? "this week" : "today";
  const own = t.name !== t.face.name;
  const small = w || !wide;
  const name = own ? t.name : show === "grid" ? (small ? "From the grid" : `From the grid ${span}`) : show === "made" ? `Made ${span}` : small && week ? "This week" : `Used ${span}`;
  const tall = wide ? (w ? 30 : 46) : w ? 44 : 58;
  const letter = (day: number) => new Date(2026, 0, 5 + day).toLocaleDateString([], { weekday: wide && !w ? "short" : "narrow" });
  const ticks: (readonly [number, string])[] = week ? WEEK.map((_, i) => [i, letter(i)] as const) : (wide ? (w ? [0, 12, 18] : [0, 6, 12, 18]) : w ? [0, 18] : [0, 12]).map((h) => [h, hourWords(h)] as const);
  const chart = bars({ w: b.w, h: b.h - tall, l: w ? 10 : 14, top: 2, bot: w ? 20 : 28, ty: w ? 6 : 10, count: week ? 7 : 24, parts, ticks });
  return { vars: `--c:${SUN}`, cls: isGone(meter) && meter !== undefined ? "gone" : "", body: html`${chart}<div class="pad">${wide
    ? html`<div class="row"><div class="nm sp">${name}</div><div class="val" style=${w ? "font-size:17px" : ""}>${value}</div></div>`
    : html`<div class="nm">${name}</div><div class="val" style=${`margin-top:2px${w ? ";font-size:17px" : ""}`}>${value}</div>`}</div>` };
};

export const energyFamily: LiveFamily = {
  stills: { energy, usebar, daychart, plug, appliance },
  styles: `
.k-energy .fl{position:absolute;left:0;top:0}.k-energy .fl .fw{fill:none;stroke:#fff;stroke-linecap:round;stroke-dasharray:.1 26;animation:efl 2.6s linear infinite}@keyframes efl{to{stroke-dashoffset:-52.2}}
.k-energy .sr{position:absolute;display:flex;align-items:center;gap:9px;transform:translateY(-50%)}.wx .k-energy .sr{gap:6px}.k-energy .sr .q{color:var(--q)}.k-energy .hm{position:absolute;transform:translateY(-50%)}.k-energy .mx{display:flex;gap:3px;height:8px;border-radius:4px;overflow:hidden}.wx .k-energy .mx{height:6px;gap:2px}.k-energy .mx i{min-width:0;border-radius:2px}
.k-energy .pad.r{flex-direction:row;align-items:center;gap:12px;padding:0 16px 0 12px}.wx .k-energy .pad.r{gap:8px;padding:0 12px 0 9px}.eb{display:block;position:absolute;left:0;bottom:0}.eb text{fill:#ffffffa8;font-size:12px;font-weight:500}.wx .eb text{font-size:11px}
.k-usebar .ur{display:flex;align-items:center;gap:11px;min-width:0;height:var(--rh)}.k-usebar .ur .q{color:#ffc766}.wx .k-usebar .ur{gap:8px}.k-usebar .bk{height:6px;border-radius:3px;background:#ffffff18;flex:1;min-width:0}.k-usebar .bk i{display:block;height:100%;border-radius:3px;background:linear-gradient(90deg,#d97a12,#ffb938)}.k-usebar .wt{font-weight:600;text-align:right;white-space:nowrap;flex:none}.k-usebar .v2{display:flex;flex-direction:column;justify-content:center;height:var(--rh);gap:5px}.wx .k-usebar .v2{gap:3px}.k-usebar .v2 .bk{flex:none;height:5px}.wx .k-usebar .v2 .bk{height:4px}.k-usebar .v2 p{margin:0;display:flex;justify-content:space-between;gap:8px;align-items:baseline}
${PLUG_STYLES}${APPLIANCE_STYLES}`,
};
