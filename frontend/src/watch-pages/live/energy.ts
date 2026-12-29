// The stills of energy: where the power comes from, what uses the most, and the
// day in bars. A plug and an appliance are in power.ts. The mock's drawings are
// in 40-weather-sensor-calendar.js.

import { type TemplateResult, html, nothing } from "lit";
import { type LiveEnergySettings, type LiveSpan, liveSpanStart } from "../live-energy.js";
import type { LiveEntity, LiveFace } from "../live-tiles.js";
import { art, hourWords, kilowatts, wordsOf } from "./art.js";
import { type LiveBox, type LiveDraw, type LiveFamily, type LivePicture, type LiveStill, clamp, grown, isGone, numberOf, rail } from "./kit.js";
import { type TallEnergy, isTall, tallEnergy } from "./tall.js";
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
 * grid; from the battery to the house and the grid; from the grid to the house
 * and the battery. The energy of an hour or a day in kilowatt hours too. */
export interface Flow {
  sh: number;
  sb: number;
  sg: number;
  bh: number;
  bg: number;
  gh: number;
  gb: number;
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
    return { sh, sb, sg: left - sb, bh, bg: 0, gh: short - bh, gb: 0, home: use };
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
  return { ...flow, bg: 0, gb: 0, home: flow.sh + flow.bh + flow.gh };
};

// ── the home's own ───────────────────────────────────────────────────────

/** Shares out what was measured, as Home Assistant's own Energy page does: what
 * is bought past the use of the home fills the battery, the sun fills the
 * battery and the grid before the home, the rest is used. */
export function shareOut(made: number, fromBattery: number, toBattery: number, bought: number, sold: number): Flow {
  const left = { sun: Math.max(0, made), out: Math.max(0, fromBattery), into: Math.max(0, toBattery), buy: Math.max(0, bought), sell: Math.max(0, sold), use: 0 };
  left.use = Math.max(0, left.sun + left.out + left.buy - left.into - left.sell);
  const home = left.use;
  const move = (from: keyof typeof left, to: keyof typeof left, most = Infinity): number => {
    const part = Math.max(0, Math.min(left[from], left[to], most));
    left[from] -= part;
    left[to] -= part;
    return part;
  };
  let gb = move("buy", "into", Math.max(0, left.buy - left.use));
  const sb = move("sun", "into");
  const sg = move("sun", "sell");
  const bg = move("out", "sell");
  gb += move("buy", "into");
  return { gb, sb, sg, bg, sh: move("sun", "use"), bh: move("out", "use"), gh: move("buy", "use"), home };
}

/** The same by what each source says now: the battery and the grid are less than
 * nothing when power goes in. */
export const flowOf = (solar: number, battery: number, grid: number): Flow => shareOut(solar, battery, -battery, grid, -grid);

export const madeOf = (f: Flow): number => f.sh + f.sb + f.sg;
const givenOf = (f: Flow): number => f.bh + f.bg;
export const boughtOf = (f: Flow): number => f.gh + f.gb;

/** The tiles that say themselves that the home has no Energy settings. */
export const ENERGY_FACES: ReadonlySet<string> = new Set(["energy", "usebar", "daychart"]);
/** Whether a tile is filled by Home Assistant's Energy settings, or draws a past
 * that comes the same way. The candle has the size of its battery from there. */
export const isOfEnergy = (face: LiveFace): boolean => ENERGY_FACES.has(face.id) || face.id === "nightcandle" || PAST_FACES.has(face.id) || face.with.some((role) => role.find.includes("energy"));
const PAST_FACES: ReadonlySet<string> = new Set(["bathtub", "oddoneout"]);

/** Whether the person picked the sensors of the streams: the settings have no
 * say then. */
const isPicked = (t: LiveDraw): boolean => ["solar", "battery", "grid"].some((role) => t.picked(role) && t.role(role).length > 0);
/** The meters of the home as a whole. */
const allMeters = (s: LiveEnergySettings): string[] => [...s.sun, ...s.fromBattery, ...s.toBattery, ...s.bought, ...s.sold];

/** The meters a day chart is about by itself: its own, or the ones picked. None:
 * the home as a whole. */
const ownMeters = (t: LiveDraw): string[] => (t.entity !== undefined ? [t.entity.entity_id] : t.picked("meter") ? t.role("meter").map((one) => one.entity_id) : []);
const spanOf = (t: LiveDraw): LiveSpan => (t.face.id === "daychart" && t.option("period") === "week" ? "week" : "today");

/** What flowed in each slot of the span, by the meters of the settings. */
export function flowsOf(t: LiveDraw): (Flow | undefined)[] | undefined {
  const settings = t.energy?.settings;
  if (!settings) return undefined;
  const past = t.energy!.past({ ids: [...new Set(allMeters(settings))], span: spanOf(t) });
  if (past === undefined) return undefined;
  const count = Math.max(0, ...[...past.values()].map((slots) => slots.length));
  return Array.from({ length: count }, (_, slot) => {
    const known = allMeters(settings).some((id) => past.get(id)?.[slot] !== undefined);
    const sum = (ids: readonly string[]) => ids.reduce((all, id) => all + (past.get(id)?.[slot] ?? 0), 0);
    return known ? shareOut(sum(settings.sun), sum(settings.fromBattery), sum(settings.toBattery), sum(settings.bought), sum(settings.sold)) : undefined;
  });
}

/** Now, or, where a source does not say its power, the last whole hour. The sun
 * may sleep: its sensor is silent at night. */
export function flowNow(t: LiveDraw): { flow: Flow; hour: boolean } | undefined {
  const has = streamsOf(t);
  const power = (role: string) => {
    const all = t.role(role).map(kilowatts);
    return all.length === 0 || all.includes(undefined) ? undefined : all.reduce<number>((a, v) => a + v!, 0);
  };
  const [sun, battery, grid] = [power("solar"), power("battery"), power("grid")];
  const live = has.length > 0 && has.every((role) => (role === "solar" ? t.role("solar").length > 0 : power(role) !== undefined));
  if (live) return { flow: flowOf(sun ?? 0, battery ?? 0, grid ?? 0), hour: false };
  const hours = isPicked(t) ? undefined : flowsOf(t);
  const last = hours?.slice(0, -1).filter((one) => one !== undefined).at(-1);
  return last === undefined ? undefined : { flow: last, hour: true };
}

/** The sources the home has, by the role that names them. */
export function streamsOf(t: LiveDraw): ("solar" | "battery" | "grid")[] {
  const settings = t.energy?.settings;
  const all = ["solar", "battery", "grid"] as const;
  if (t.sample) return [...all];
  if (isPicked(t) || !settings) return all.filter((role) => t.role(role).length > 0);
  const has = { solar: settings.sun.length > 0, battery: settings.fromBattery.length + settings.toBattery.length > 0, grid: settings.bought.length + settings.sold.length > 0 };
  return all.filter((role) => has[role]);
}

const night = (t: LiveDraw): boolean => {
  const sun = t.state("sun.sun")?.state;
  const hour = new Date().getHours();
  return t.sample || (sun === "below_horizon" || sun === "above_horizon" ? sun === "below_horizon" : hour < 7 || hour >= 19);
};

/** A home with no Energy settings: what to do about it, in the app's words. */
function missing(t: LiveDraw, name: string): LivePicture {
  const { w, watch } = t.box;
  return { vars: `--c:${SUN}`, body: html`<div class="pad" style=${`flex-direction:row;align-items:center;gap:${watch ? 8 : 12}px`}>${w > (watch ? 120 : 200) ? html`<div class="well">${t.symbol(t.icon, watch ? 15 : 20)}</div>` : nothing}<div class="col sp"><div class="nm">${name}</div><div class="sub">${w > (watch ? 230 : 260) ? "Set up Energy in Home Assistant" : "Energy is not set up"}</div></div></div>` };
}

/** Before the first answer: what the tile is, and no number. */
const waits = (t: LiveDraw, name: string): LivePicture => ({ vars: `--c:${SUN}`, body: html`<div class="pad"><div class="nm">${name}</div></div>` });
const smallBox = (b: LiveBox): boolean => b.w < (b.watch ? 150 : 260) || b.h < (b.watch ? 88 : 140);

const kw = (v: number): string => (v >= 9.95 ? v.toFixed(0) : v.toFixed(1));
/** What most of it comes from. */
function mostly(f: Flow, short = false): string {
  if (f.home <= 0) return "Nothing used now";
  const [most, from] = ([[f.sh, "the sun"], [f.bh, "the battery"], [f.gh, "the grid"]] as const).reduce((a, b) => (b[0] > a[0] ? b : a));
  const all = most > f.home * 0.985;
  return short ? `${all ? "All" : "Mostly"} ${from.slice(4)}` : `${all ? "All" : "Mostly"} from ${from}`;
}

const mix = (f: Flow): TemplateResult => html`<div class="mx">${([[SUN, f.sh], [BAT, f.bh], [GRID, f.gh]] as const).filter(([, v]) => v > 0.004).map(([c, v]) => html`<i style=${`background:${c};flex:${(v / (f.home || 1)).toFixed(3)}`}></i>`)}</div>`;

const SUN_TRACK = `linear-gradient(90deg,${Array.from({ length: 23 }, (_, i) => `color-mix(in srgb,${SUN} ${Math.round((MADE[i]! / 3.8) * 100)}%,#ffffff30)`).join(",")})`;

/** As full as the battery is now. */
function batteryIcon(t: LiveDraw): string {
  const level = t.sample ? undefined : numberOf(t.role("level")[0]);
  return `battery.${level === undefined ? 75 : Math.round(clamp(level, 0, 100) / 25) * 25}percent`;
}

/** The rail of the day, lit where the sun gave power; none before the day came. */
function sunTrack(t: LiveDraw): string | undefined {
  if (t.sample) return SUN_TRACK;
  const hours = isPicked(t) ? undefined : flowsOf(t)?.map((one) => (one === undefined ? 0 : madeOf(one)));
  const most = Math.max(0.1, ...(hours ?? []));
  return hours === undefined || hours.length < 2 ? undefined
    : `linear-gradient(90deg,${hours.map((v) => `color-mix(in srgb,${SUN} ${Math.round((v / most) * 100)}%,#ffffff30)`).join(",")})`;
}

/** Today up to now, for the curve of the tall one, and when the sun is up. */
function dayOf(t: LiveDraw, now: Flow | undefined): Pick<TallEnergy, "hours" | "rise" | "set"> {
  const of = (at: number, f: Flow) => ({ at, sun: madeOf(f), home: f.home });
  if (t.sample) return { hours: Array.from({ length: 45 }, (_, i) => of((NOW * i) / 44, sampleFlow((NOW * i) / 44))), rise: 7, set: 17.5 };
  const clock = (key: string) => { const at = new Date(String(t.state("sun.sun")?.attributes?.[key] ?? "")); return at.getHours() + at.getMinutes() / 60; };
  const [rise, set] = [clock("next_rising"), clock("next_setting")];
  const hours = (isPicked(t) ? undefined : flowsOf(t)) ?? [];
  const date = t.energy?.now ?? new Date();
  const until = date.getHours() + date.getMinutes() / 60;
  // The hour that runs has only a part of its sum: now stands in its place.
  const past = hours.flatMap((one, i) => (one !== undefined && i + 0.5 < until && i < hours.length - 1 ? [of(i + 0.5, one)] : []));
  const last = now === undefined ? past.at(-1) : of(until, now);
  return { hours: past.length === 0 || last === undefined ? [] : [{ ...past[0]!, at: 0 }, ...past, { ...last, at: until }], ...(set > rise + 1 ? { rise, set } : { rise: 6.5, set: 19 }) };
}

const NO_FLOW: Flow = { sh: 0, sb: 0, sg: 0, bh: 0, bg: 0, gh: 0, gb: 0, home: 0 };

const energyIn: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const streams = streamsOf(t);
  const has = (role: "solar" | "battery" | "grid") => streams.includes(role);
  const called = t.name === t.face.name ? "Home" : t.name;
  if (t.energy !== undefined && streams.length === 0) return t.energy.settings === undefined ? waits(t, called) : missing(t, called);
  const shown = t.sample ? { flow: sampleFlow(NOW), hour: false } : flowNow(t);
  const f = shown?.flow ?? NO_FLOW;
  const powers = streams.flatMap((role) => t.role(role));
  const gone = !t.sample && powers.length > 0 && powers.every(isGone);
  const vars = `--c:${SUN}`;
  const cls = gone ? "gone" : "";
  // The last whole hour is an amount, now is a speed.
  const unit = shown?.hour === true ? "kWh" : "kW";
  const value = gone ? html`Offline` : shown === undefined ? html`?` : html`${kw(f.home)}<small> ${unit}</small>`;
  const name = shown?.hour === true ? "Last hour" : called;
  if (isTall(b)) {
    const spare = f.sb + f.sg,
      isSpare = has("solar") && spare > 0.1,
      known = !gone && shown !== undefined;
    return { vars, cls, body: tallEnergy(t, { value: gone ? "Offline" : known ? kw(f.home) : "?", unit: known ? unit : "", name: called, line: !known ? "" : shown.hour ? "Last hour" : isSpare ? `${kw(spare)} kW to spare` : mostly(f), spare: isSpare && shown?.hour !== true, hasSun: has("solar"), now: known ? { sun: madeOf(f), home: f.home } : undefined, ...dayOf(t, known && !shown.hour ? f : undefined) }) };
  }
  if (b.low) {
    const tight = b.w < (w ? 130 : 240);
    return { vars, cls, body: html`<div class="pad r">${tight ? nothing : html`<div class="well" style="--c:#fff">${t.symbol("house.fill", w ? 14 : 18)}</div>`}<div class="col sp" style=${`gap:${w ? 4 : 6}px`}><div class="nm">${tight || w || name !== "Home" ? name : "Home uses now"}</div>${mix(f)}</div><div class="val" style=${w ? "font-size:17px" : tight ? "font-size:19px" : ""}>${value}</div></div>` };
  }
  if (smallBox(b)) {
    return { vars, cls, body: html`<div class="pad"><div class=${b.w < (w ? 120 : 150) ? "val" : "big"}>${value}</div><div class="end col" style=${`gap:${w ? 4 : 6}px`}><div class="nm">${w || b.w < 150 || gone || shown === undefined || shown.hour ? name : mostly(f, true)}</div>${mix(f)}</div></div>` };
  }
  const y0 = w ? 8 : 12;
  const H = b.h - (w ? 14 : 22) - y0;
  // Only the sources the home has, each in its own part of the height.
  const sources = ([
    { key: "sun", name: "Sun", icon: "sun.max.fill", color: SUN, value: madeOf(f), rest: night(t) ? "Down" : "0 kW", role: "solar" },
    { key: "battery", name: "Battery", icon: batteryIcon(t), color: BAT, value: givenOf(f), rest: f.sb + f.gb > 0 ? "Charging" : "Resting", role: "battery" },
    { key: "grid", name: "Grid", icon: "bolt.fill", color: GRID, value: boughtOf(f), rest: f.sg + f.bg > 0 ? "Selling" : "Not used", role: "grid" },
  ] as const).filter((one) => has(one.role));
  const yOf = (key: string) => {
    const i = sources.findIndex((one) => one.key === key);
    return i < 0 ? y0 + H / 2 : y0 + (H * (2 * i + 1)) / (2 * sources.length);
  };
  const most = Math.max(f.home, madeOf(f), givenOf(f), boughtOf(f), 0.1);
  const K = Math.min(H * (w ? 0.105 : 0.108), (H * 0.52) / most);
  const L = w ? 62 : 112;
  const R = b.w - (w ? 88 : 141);
  const ex = clamp((f.sb + f.sg + f.gb + f.bg) / 0.5, 0, 1);
  const hy = y0 + H / 2 + ((w ? 20 : 33) - H / 2) * ex;
  const by = y0 + H * (w ? 0.62 : 0.63);
  const gy = y0 + H * 0.9;
  type Band = readonly [number, number];
  const stack = (center: number, parts: readonly number[]): Band[] => {
    let y = center - (parts.reduce((a, v) => a + v, 0) * K) / 2;
    return parts.map((v) => { const band: Band = [y, y + v * K]; y = band[1]; return band; });
  };
  const S = stack(Math.max(yOf("sun"), y0 + (madeOf(f) * K) / 2), [f.sh, f.sb, f.sg]);
  const home = stack(hy, [f.sh, f.bh, f.gh]);
  const fromBattery = stack(yOf("battery"), [f.bh, f.bg]);
  const fromGrid = stack(yOf("grid"), [f.gb, f.gh]);
  const toBattery = stack(by, [f.sb, f.gb]);
  const toGrid = stack(gy, [f.sg, f.bg]);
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
  const drawn = art(`<svg class="fl" width="${b.w}" height="${b.h}" viewBox="0 0 ${b.w} ${b.h}" aria-hidden="true"><defs>${fade("s", SUN)}${fade("b", BAT)}${fade("g", GRID)}</defs>${ribbon(S[2]!, toGrid[0]!, "s", f.sg)}${ribbon(fromBattery[1]!, toGrid[1]!, "b", f.bg)}${ribbon(fromGrid[0]!, toBattery[1]!, "g", f.gb)}${ribbon(S[1]!, toBattery[0]!, "s", f.sb)}${ribbon(fromGrid[1]!, home[2]!, "g", f.gh)}${ribbon(fromBattery[0]!, home[1]!, "b", f.bh)}${ribbon(S[0]!, home[0]!, "s", f.sh)}${cap(left, S[0]![0], S[2]![1], SUN)}${cap(left, fromBattery[0]![0], fromBattery[1]![1], BAT)}${cap(left, fromGrid[0]![0], fromGrid[1]![1], GRID)}${cap(R, home[0]![0], home[2]![1], "#fff")}${cap(R, toBattery[0]![0], toBattery[1]![1], BAT)}${cap(R, toGrid[0]![0], toGrid[1]![1], GRID)}</svg>`);
  const lone = (role: string) => !t.sample && shown?.hour !== true && t.role(role).every(isGone) && !(role === "solar" && night(t));
  const rows = sources.map((one) => {
    const on = one.value >= 0.04;
    const words = on ? `${kw(one.value)}${w ? "" : ` ${unit}`}` : lone(one.role) ? (w ? "?" : "No answer") : w ? "0" : one.rest;
    return html`<div class="sr" style=${`--q:${one.color};left:${w ? 10 : 14}px;top:${n(yOf(one.key))}px;opacity:${on ? 1 : 0.34}`}><span class="q">${t.symbol(one.icon, w ? 15 : 20)}</span><div class="col">${w ? nothing : html`<div class="nm">${one.name}</div>`}<div class=${w ? "nm" : "sub"}>${words}</div></div></div>`;
  });
  const goal = (y: number, name: string, words: string) => html`<div class="sr" style=${`left:${R + (w ? 9 : 14)}px;top:${n(y)}px;opacity:${ex}`}><div class="col"><div class="nm">${name}</div>${w ? nothing : html`<div class="sub">${words}</div>`}</div></div>`;
  return { vars, cls, body: html`${drawn}${rows}
    <div class="hm" style=${`left:${R + (w ? 9 : 14)}px;top:${n(hy)}px`}><div class="big" style=${gone ? `font-size:${w ? 17 : 25}px` : w ? "font-size:28px" : ""}>${value}</div><div class="nm" style=${`margin-top:${w ? 1 : 3}px;max-width:${w ? 72 : 118}px`}>${name}</div></div>
    ${f.sb + f.gb >= 0.04 ? goal(by, "Battery", `+${kw(f.sb + f.gb)} ${unit}`) : nothing}${f.sg + f.bg >= 0.04 ? goal(gy, "Grid", `sold ${kw(f.sg + f.bg)} ${unit}`) : nothing}${rail(1, has("solar") ? sunTrack(t) : undefined)}` };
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

/** What uses power now, the most first: those the person or the Energy settings
 * chose as they are (`chosen`), those found in the home without its sources. */
export function usersOf(meters: readonly LiveEntity[], nameOf: (entity: LiveEntity) => string, chosen = false): User[] {
  return meters.filter((one) => chosen || !SOURCES.test(wordsOf(one))).flatMap((one) => {
    const watts = kilowatts(one);
    if (watts === undefined || watts < 0.0005) return [];
    const name = nameOf(one);
    return [{ name: name.replace(/\s+((current|active)\s+)?(power|watts?)(\s+(consumption|usage|draw))?$/i, "") || name, watts: Math.round(watts * 1000), icon: THINGS.find(([word]) => word.test(`${wordsOf(one)} ${name.toLowerCase()}`))?.[1] ?? "powerplug.fill" }];
  }).sort((a, b) => b.watts - a.watts);
}

const usebar: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const settings = t.energy?.settings;
  // Without a name in the settings a thing keeps its sensor's.
  const nameOf = (one: LiveEntity) => settings?.devices.find((row) => row.power === one.entity_id)?.name ?? t.nameOf(one);
  const chosen = t.picked("devices") || (settings?.devices.length ?? 0) > 0;
  const all = t.sample ? TOP : usersOf(t.role("devices"), nameOf, chosen);
  const vars = "--c:#ffb02e";
  const watts = (v: number) => html`${v >= 1000 ? (v / 1000).toFixed(1) : v}<small style="opacity:.7;font-weight:500"> ${v >= 1000 ? "kW" : "W"}</small>`;
  const title = b.h >= (w ? 92 : 140);
  const wide = b.w > (w ? 150 : 260);
  const own = t.name !== t.face.name;
  const head = title ? html`<div class=${wide ? "nm" : "sub"} style=${`height:${w ? 17 : 23}px`}>${own ? t.name : wide ? "Using the most now" : "Using most"}</div>` : nothing;
  if (t.energy !== undefined && t.energy.settings === undefined && !t.picked("devices")) return { vars, body: html`<div class="pad">${head}</div>` };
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
function bars(o: { w: number; h: number; l: number; top: number; bot: number; ty: number; count: number; parts: readonly (Parts | undefined)[]; ticks: readonly (readonly [number, string])[] }): TemplateResult {
  const st = (o.w - 2 * o.l) / o.count;
  const bw = Math.max(3, st * 0.62);
  const highest = Math.max(0.01, ...o.parts.map((part) => part?.reduce((a, [, v]) => a + v, 0) ?? 0));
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

/** A tile's bars up to now: of the home's flows, or of its own meters. */
export function barsOf(t: LiveDraw, partsOf: (f: Flow) => Parts): (Parts | undefined)[] | undefined {
  const own = ownMeters(t);
  if (own.length === 0) return flowsOf(t)?.map((flow) => flow && partsOf(flow));
  const past = t.energy?.past({ ids: [...new Set(own)], span: spanOf(t) });
  if (past === undefined) return undefined;
  const all = [...past.values()];
  return Array.from({ length: Math.max(0, ...all.map((slots) => slots.length)) }, (_, slot) => {
    const known = all.map((slots) => slots[slot]).filter((one) => one !== undefined);
    return known.length === 0 ? undefined : [[SUN, Math.max(0, known.reduce((a, v) => a + v, 0))]];
  });
}

const daychart: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const wide = b.w > (w ? 150 : 260);
  const show = t.option("show");
  const week = t.option("period") === "week";
  const partsOf = (f: Flow): Parts => (show === "made" ? [[SUN, madeOf(f)]] : show === "grid" ? [[GRID, boughtOf(f)]] : [[SUN, f.sh], [BAT, f.bh], [GRID, f.gh]]);
  const named = t.name !== t.face.name;
  const span = week ? "this week" : "today";
  const small = w || !wide;
  const name = named ? t.name : show === "grid" ? (small ? "From the grid" : `From the grid ${span}`) : show === "made" ? `Made ${span}` : small && week ? "This week" : `Used ${span}`;
  if (t.energy !== undefined && ownMeters(t).length === 0) {
    if (t.energy.settings === undefined) return waits(t, name);
    if (t.energy.settings === null || allMeters(t.energy.settings).length === 0) return missing(t, name);
  }
  const hours = DAY.slice(0, 22).map(partsOf);
  const total = (list: readonly (Parts | undefined)[]) => list.reduce((a, part) => a + (part?.reduce((c, [, v]) => c + v, 0) ?? 0), 0);
  const days: Parts[] = WEEK.slice(0, 5).map((factor) => hours[0]!.map(([color], j) => [color, factor * hours.reduce((a, part) => a + part[j]![1], 0)] as const));
  const real = t.energy !== undefined;
  // Before the answer: the tile and its empty day.
  const parts = real ? barsOf(t, partsOf) : week ? days : hours;
  const known = parts === undefined || parts.some((part) => part !== undefined);
  // A meter that starts again every day says today by itself.
  const meter = t.entity ?? t.role("meter")[0];
  const today = !real && !week && /\b(today|daily|day)\b/.test(wordsOf(meter)) && !isGone(meter) ? numberOf(meter) : undefined;
  const kwh = today ?? total(parts ?? []);
  const value = parts === undefined ? nothing : known ? html`${kwh.toFixed(kwh < 99.95 ? 1 : 0)}<small> kWh</small>` : html`<span class="sub">No data</span>`;
  const tall = wide ? (w ? 30 : 46) : w ? 44 : 58;
  const first = real ? liveSpanStart("week", t.energy!.now) : new Date(2026, 0, 5);
  const letter = (day: number) => new Date(first.getFullYear(), first.getMonth(), first.getDate() + day).toLocaleDateString([], { weekday: wide && !w ? "short" : "narrow" });
  const ticks: (readonly [number, string])[] = week ? WEEK.map((_, i) => [i, letter(i)] as const) : (wide ? (w ? [0, 12, 18] : [0, 6, 12, 18]) : w ? [0, 18] : [0, 12]).map((h) => [h, hourWords(h)] as const);
  const chart = bars({ w: b.w, h: b.h - tall, l: w ? 10 : 14, top: 2, bot: w ? 20 : 28, ty: w ? 6 : 10, count: week ? 7 : 24, parts: parts ?? [], ticks });
  // The past of a meter that is offline is still true.
  return { vars: `--c:${SUN}`, cls: !real && isGone(meter) && meter !== undefined ? "gone" : "", body: html`${chart}<div class="pad">${wide
    ? html`<div class="row"><div class="nm sp">${name}</div><div class="val" style=${w ? "font-size:17px" : ""}>${value}</div></div>`
    : html`<div class="nm">${name}</div><div class="val" style=${`margin-top:2px${w ? ";font-size:17px" : ""}`}>${value}</div>`}</div>` };
};

/** Larger than its tall size it is drawn as there and made larger as a whole. */
const energy = grown(361, 252, energyIn);

export const energyFamily: LiveFamily = {
  stills: { energy, usebar, daychart, plug, appliance },
  styles: `
.k-energy .fl{position:absolute;left:0;top:0}.k-energy .fl .fw{fill:none;stroke:#fff;stroke-linecap:round;stroke-dasharray:.1 26;animation:efl 2.6s linear infinite}@keyframes efl{to{stroke-dashoffset:-52.2}}
.k-energy .sr{position:absolute;display:flex;align-items:center;gap:9px;transform:translateY(-50%)}.wx .k-energy .sr{gap:6px}.k-energy .sr .q{color:var(--q)}.k-energy .hm{position:absolute;transform:translateY(-50%)}.k-energy .mx{display:flex;gap:3px;height:8px;border-radius:4px;overflow:hidden}.wx .k-energy .mx{height:6px;gap:2px}.k-energy .mx i{min-width:0;border-radius:2px}
.k-energy .pad.r{flex-direction:row;align-items:center;gap:12px;padding:0 16px 0 12px}.wx .k-energy .pad.r{gap:8px;padding:0 12px 0 9px}.eb{display:block;position:absolute;left:0;bottom:0}.eb text{fill:#ffffffa8;font-size:12px;font-weight:500}.wx .eb text{font-size:11px}
.k-usebar .ur{display:flex;align-items:center;gap:11px;min-width:0;height:var(--rh)}.k-usebar .ur .q{color:#ffc766}.wx .k-usebar .ur{gap:8px}.k-usebar .bk{height:6px;border-radius:3px;background:#ffffff18;flex:1;min-width:0}.k-usebar .bk i{display:block;height:100%;border-radius:3px;background:linear-gradient(90deg,#d97a12,#ffb938)}.k-usebar .wt{font-weight:600;text-align:right;white-space:nowrap;flex:none}.k-usebar .v2{display:flex;flex-direction:column;justify-content:center;height:var(--rh);gap:5px}.wx .k-usebar .v2{gap:3px}.k-usebar .v2 .bk{flex:none;height:5px}.wx .k-usebar .v2 .bk{height:4px}.k-usebar .v2 p{margin:0;display:flex;justify-content:space-between;gap:8px;align-items:baseline}
${PLUG_STYLES}${APPLIANCE_STYLES}`,
};
