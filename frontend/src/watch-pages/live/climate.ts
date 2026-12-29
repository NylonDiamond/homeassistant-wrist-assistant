// The stills of climate, heating modes, numbers, choices, humidifier, water
// heater, watering. The mock's drawings are in 20-climate-number.js.

import { type TemplateResult, html, nothing } from "lit";
import type { LiveEntity } from "../live-tiles.js";
import { tileKind } from "../model.js";
import { type LiveBox, type LiveDraw, type LiveFamily, type LivePicture, type LiveStill, clamp, grown, isGone, level, numberOf } from "./kit.js";
import { isTall, tallClimate } from "./tall.js";
import { art, digits, listOf, minutesOf, stepDigits, textOf } from "./words.js";

const F = (n: number) => n.toFixed(1);
/** A choice in plain words: "eco_plus" is "Eco plus". */
export const choiceWords = (raw: string): string => {
  const plain = raw.replace(/_/g, " ").trim();
  return plain === "" ? "" : plain[0]!.toUpperCase() + plain.slice(1);
};

// ── shared: stops, the grip, water ───────────────────────────────────────

/** A rail cut in pieces: sideways, one of a few. */
const segs = (n: number, at: number) => html`<div class="segs">${Array.from({ length: Math.min(n, 12) }, (_, j) => html`<i class=${j === at ? "on" : ""}></i>`)}</div>`;

/** The grip stays off the words: at the right, in the middle when it is as high
 * as the value, or away. `len` is how many letters the words under it have. */
export function gripOf(b: LiveBox, v: number, right: number, len: number): { right: number; top: number } | undefined {
  if (b.low) return undefined;
  const w = b.watch;
  const gw = w ? 22 : 34;
  const y = b.h * (1 - v / 100);
  const up = y - (w ? 11 : 16);
  const dn = y + (w ? 6 : 9);
  const R = (w ? 12 : 18) + right;
  const T = w ? 31 : 42;
  const B = b.h - (w ? 46 : 62);
  const near = b.h - y < (w ? 20 : 32);
  const free = (g: number) => g >= T && g <= B;
  const side = (w ? 10 : 14) + len * (w ? 6.8 : 7.5) + 7 < b.w - R - gw;
  const at = (r: number, above: boolean) => ({ right: r, top: (above ? up : dn) - y });
  if (!near && free(dn)) return at(R, false);
  if (!near && dn > B && side) return at(R, false);
  if (up >= T && (up <= B || side)) return at(R, true);
  if (dn < T && b.w >= (w ? 110 : 150)) return at(b.w < 220 ? b.w - (w ? 34 : 50) - gw : b.w / 2 - gw / 2, false);
  return undefined;
}
const gripMark = (at: { right: number; top: number } | undefined) => (at === undefined ? nothing : html`<i class="grip" style=${`right:${F(at.right)}px;top:${F(at.top)}px`}></i>`);

const wave = (a: number, c: string) => `<svg class="${c}" viewBox="0 0 400 12" preserveAspectRatio="none" aria-hidden="true"><path d="M0 6Q25 ${6 - a} 50 6T100 6T150 6T200 6T250 6T300 6T350 6T400 6V12H0z"/></svg>`;
const WAVES = art(wave(5, "w2") + wave(-5, "w1"));

/** The tile is the tank: `v` is its level in percent, `now` a small arrow at the
 * edge on the same scale. Not a bar: a bar is a grip. */
function water(b: LiveBox, v: number, o: { now?: number | undefined; len: number; slides: boolean; air?: TemplateResult; inside?: TemplateResult }): TemplateResult {
  if (b.low) return level(v);
  const at = o.slides ? gripOf(b, v, o.now === undefined ? 0 : b.watch ? 6 : 10, o.len) : undefined;
  const y = at === undefined ? -99 : b.h * (1 - v / 100) + at.top + 2;
  const show = o.now !== undefined && Math.abs(b.h * (1 - o.now / 100) - y) >= 10;
  return html`${o.air ?? nothing}<div class="wat" style=${`--v:${F(v)}%`}>${WAVES}${o.inside ?? nothing}${gripMark(at)}</div>${show ? html`<i class="nowm" style=${`bottom:${F(clamp(o.now!, 3, 97))}%`}></i>` : nothing}`;
}

/** The words over water. `value` is as wide as `chars` letters. */
function overWater(t: LiveDraw, o: { icon: string; value: unknown; off: boolean; sub: string; short?: string; segs?: TemplateResult | undefined }): TemplateResult {
  const b = t.box;
  const w = b.watch;
  const x = o.segs === undefined ? "" : " x";
  const icon = html`<span class="ink">${t.symbol(o.icon, b.low ? (w ? 18 : 23) : w ? 20 : 26)}</span>`;
  const cls = o.off ? " dimv" : "";
  const small = b.w < (w ? 130 : 150);
  if (b.low) {
    const narrow = b.w < (w ? 130 : 220);
    return html`<div class=${`pad r${x}`}>${narrow ? nothing : icon}<div class="col sp"><div class="nm ink">${t.name}</div>${o.segs !== undefined ? html`<div class="lsg">${o.segs}</div>` : b.w < (w ? 90 : 150) ? nothing : html`<div class="sub ink" style="color:#fffd">${narrow ? (o.short ?? o.sub) : o.sub}</div>`}</div><div class=${`val ink${cls}`} style=${`font-size:${w ? 16 : 20}px`}>${o.value}</div></div>`;
  }
  const sm = b.w < (w ? 90 : 140);
  const sh = x !== "" && b.h < (w ? 70 : 100);
  return html`<div class="pad" style=${`${sm && !w ? "padding:13px 12px;" : ""}${sh ? `padding-top:${w ? 7 : 11}px;` : ""}${x === "" ? "" : `padding-bottom:${w ? 14 : sh ? 20 : 22}px`}`}><div class="top">${sm && b.w < (w ? 66 : 100) ? nothing : icon}<div class=${`val ink${cls}`} style=${sm ? `font-size:${w ? 17 : 21}px` : ""}>${o.value}</div></div><div class="end"><div class="nm ink">${t.name}</div>${sh ? nothing : html`<div class="sub ink" style="color:#fffd">${small ? (o.short ?? o.sub) : o.sub}</div>`}</div></div>${o.segs ?? nothing}`;
}
const OFFLINE = html`<span style="font-size:.7em;letter-spacing:-.01em">Offline</span>`;

// ── thermostat ───────────────────────────────────────────────────────────

const HOT = "#ff6a2b";
const COLD = "#2f9bff";
type Mode = "Off" | "Heat" | "Auto" | "Cool" | "Dry" | "Fan";
const MODES: readonly Mode[] = ["Off", "Heat", "Auto", "Cool", "Dry", "Fan"];
const MODE_WORDS: Readonly<Record<string, Mode>> = { off: "Off", heat: "Heat", heat_cool: "Auto", auto: "Auto", cool: "Cool", dry: "Dry", fan_only: "Fan" };
const MODE_ICONS: Readonly<Record<Mode, string>> = { Off: "power", Heat: "flame.fill", Auto: "leaf.fill", Cool: "snowflake", Dry: "humidity.fill", Fan: "fan.fill" };

export interface Heat {
  gone: boolean;
  mode: Mode;
  modes: Mode[];
  now: number | undefined;
  /** The target in use; none while it is off or takes none. */
  target: number | undefined;
  low: number;
  high: number;
  /** 1 while it heats, -1 while it cools. */
  act: -1 | 0 | 1;
  hum: number | undefined;
  /** How long until it is warm, where something says. */
  eta: string;
  step: number;
}

const SAMPLE_HEAT: Heat = { gone: false, mode: "Heat", modes: ["Off", "Heat", "Auto", "Cool"], now: 67, target: 70, low: 55, high: 85, act: 1, hum: 41, eta: "about 25 min", step: 1 };

export function heatOf(entity: LiveEntity | undefined, room?: LiveEntity, humidity?: LiveEntity): Heat {
  const gone = isGone(entity);
  const mode = MODE_WORDS[entity?.state ?? ""] ?? "Off";
  const has = new Set(listOf(entity, "hvac_modes").flatMap((one) => (MODE_WORDS[one] === undefined ? [] : [MODE_WORDS[one]])));
  const modes = MODES.filter((one) => has.has(one));
  const now = numberOf(room) ?? numberOf(entity, "current_temperature");
  const from = numberOf(entity, "target_temp_low");
  const to = numberOf(entity, "target_temp_high");
  const action = textOf(entity, "hvac_action");
  // Two set points at once: the one in use, by what it does or which is nearer.
  const pair = from === undefined || to === undefined ? from ?? to
    : action === "heating" ? from : action === "cooling" ? to : now === undefined || now < (from + to) / 2 ? from : to;
  const target = gone || mode === "Off" ? undefined : numberOf(entity, "temperature") ?? pair;
  let act: Heat["act"] = 0;
  if (!gone && mode !== "Off") {
    if (action !== undefined) act = action === "heating" || action === "preheating" ? 1 : action === "cooling" ? -1 : 0;
    else if (now !== undefined && target !== undefined) {
      const slack = mode === "Auto" ? 0.9 : 0;
      if (mode !== "Cool" && now < target - slack) act = 1;
      else if (mode !== "Heat" && now > target + slack) act = -1;
    }
  }
  const low = numberOf(entity, "min_temp") ?? (now !== undefined && now < 40 ? 7 : 45);
  const high = numberOf(entity, "max_temp") ?? (now !== undefined && now < 40 ? 35 : 95);
  return {
    gone, mode, modes: modes.length > 0 ? modes : ["Off", "Heat"], now, target, low, high: high > low ? high : low + 30, act,
    hum: numberOf(humidity) ?? numberOf(entity, "current_humidity"), eta: "", step: numberOf(entity, "target_temp_step") ?? 1,
  };
}

const degrees = (value: number, step = 1) => digits(value, Math.max(step < 1 ? 1 : 0, stepDigits(step)));
/** What it does, in words; `short` where there is little room. */
export function heatWords(s: Heat, short = false): string {
  if (s.gone) return "Offline";
  if (s.target === undefined) return s.mode;
  const t = degrees(s.target, s.step);
  return s.act !== 0 ? `${short ? "To" : s.act > 0 ? "Heating to" : "Cooling to"} ${t}°` : `${short ? "At" : "Set to"} ${t}°`;
}

const angle = (s: Heat, v: number) => -135 + ((clamp(v, s.low, s.high) - s.low) / (s.high - s.low)) * 270;

/** The dial: a tick for every part of a degree, light only between now and the
 * target. */
export function dial(s: Heat, o: { x: number; y: number; r: number; w: number; h: number }): string {
  const { x, y, r } = o;
  const span = s.high - s.low;
  const a = s.act;
  const off = s.gone || s.mode === "Off";
  const gap = (r * 4.712) / span;
  const st = gap > 16 ? 0.25 : gap > 8 ? 0.5 : gap > 1.6 ? 1 : Math.ceil(2.4 / gap);
  const L = clamp(r * 0.13, 6, 15);
  const now = s.now ?? s.target ?? s.low;
  const target = s.target ?? now;
  const n0 = Math.min(now, target);
  const n1 = Math.max(now, target);
  const per = 270 / span;
  let q = "";
  for (let i = 0; i <= span / st; i++) {
    const v = s.low + i * st;
    const at = (angle(s, v) * Math.PI) / 180;
    const major = v % 5 === 0;
    const l = major ? L : L * 0.72;
    const sn = Math.sin(at);
    const cs = -Math.cos(at);
    const lit = a !== 0 && v >= n0 && v <= n1;
    q += `<line x1="${F(x + sn * r)}" y1="${F(y + cs * r)}" x2="${F(x + sn * (r - l))}" y2="${F(y + cs * (r - l))}" class="${lit ? "lit" : major ? "mj" : ""}"${lit ? ` style="--i:${Math.round((a > 0 ? v - n0 : n1 - v) / st)}"` : ""}/>`;
  }
  const len = a !== 0 ? (n1 - n0) * per : 0;
  const s0 = (clamp(n0, s.low, s.high) - s.low) * per;
  const e = 0.7071 * (r - L / 2);
  const arc = `M${F(x - e)} ${F(y + e)}A${F(r - L / 2)} ${F(r - L / 2)} 0 1 1 ${F(x + e)} ${F(y + e)}`;
  const k = clamp(r * 0.085, 4.5, 10);
  const hand = s.now === undefined || (!off && s.target !== undefined && Math.abs(s.now - s.target) < 0.6) ? 0 : 1;
  return `<svg class="dial${off ? " off" : ""}" viewBox="0 0 ${F(o.w)} ${F(o.h)}" style="--o:${F(x)}px ${F(y)}px;stroke-width:${r > 90 ? 2 : 1.6}" aria-hidden="true"><path class="glo" d="${arc}" pathLength="270" style="stroke-width:${F(L * 2.1)};stroke-dasharray:0 ${F(s0)} ${F(len)} 600;opacity:${a !== 0 ? 0.6 : 0}"/>${q}<g class="ptr" style="transform:rotate(${F(angle(s, now))}deg);opacity:${hand}"><line class="now" x1="${F(x)}" y1="${F(y - r - 1)}" x2="${F(x)}" y2="${F(y - r + L * 1.45)}"/></g><g class="ptr" style="transform:rotate(${F(angle(s, target))}deg);opacity:${s.target === undefined ? 0 : 1}"><circle class="kn" cx="${F(x)}" cy="${F(y - r + L / 2)}" r="${F(k)}"/></g></svg>`;
}

/** As big as it can be without touching minus and plus. */
function dialRadius(b: LiveBox, top: number, bot: number, wide: boolean): number {
  const w = b.watch;
  const k = w ? 19 : 26;
  const m = w ? 8 : 14;
  let r = Math.min((b.h - top - bot) / 1.76, b.w / 2 - (w ? 7 : 11));
  while (wide && r > 20 && Math.hypot(b.w / 2 - m - k, b.h - m - k - (top + r + (b.h - top - bot - r * 1.76) / 2)) < r + k + (w ? 5 : 9)) r -= 0.5;
  return r;
}

/** The small one: a plain arc round its number. */
function miniDial(s: Heat, z: number, inside: unknown): TemplateResult {
  const off = s.target === undefined;
  const c = z / 2;
  const sw = z > 60 ? 6 : z > 38 ? 4 : 3.4;
  const r = c - sw / 2 - 1.5;
  const e = 0.7071 * r;
  const d = `M${F(c - e)} ${F(c + e)}A${F(r)} ${F(r)} 0 1 1 ${F(c + e)} ${F(c + e)}`;
  const now = s.now ?? s.target ?? s.low;
  const target = s.target ?? now;
  const n0 = clamp(Math.min(now, target), s.low, s.high);
  const n1 = clamp(Math.max(now, target), s.low, s.high);
  const per = 270 / (s.high - s.low);
  return html`<div class="mn" style=${`width:${F(z)}px;height:${F(z)}px`}>${art(`<svg viewBox="0 0 ${F(z)} ${F(z)}" width="${F(z)}" height="${F(z)}" aria-hidden="true" style="stroke-width:${sw}"><path d="${d}" stroke="#ffffff30"/><path class="seg" d="${d}" pathLength="270" stroke="var(--c)" style="stroke-dasharray:${s.act !== 0 ? F(Math.max((n1 - n0) * per, 1)) : 1} 600;stroke-dashoffset:${F((s.low - n0) * per)};opacity:${s.act !== 0 ? 1 : 0}"/><g class="ptr" style="--o:${F(c)}px ${F(c)}px;transform:rotate(${F(angle(s, target))}deg)"><circle cx="${F(c)}" cy="${F(c - r)}" r="${F(sw * 0.82)}" class="kn" style="opacity:${off ? 0.55 : 1}"/></g></svg>`)}<span>${inside}</span></div>`;
}

const heatVars = (s: Heat) => `--c:${s.act < 0 ? COLD : s.act > 0 ? HOT : "#dfe3ea"};--lt:${s.act < 0 ? "#b5dbff" : "#ffc3a3"}`;

const climateIn: LiveStill = (t): LivePicture => {
  const s = t.sample ? SAMPLE_HEAT : heatOf(t.entity, t.role("temperature")[0], t.role("humidity")[0]);
  const b = t.box;
  const w = b.watch;
  const off = s.target === undefined;
  const line = b.w > (w ? 170 : 290) && b.h < (w ? 100 : 140);
  const now = s.now === undefined ? undefined : Math.round(s.now);
  // The big number is how warm it is, or the target: the person's choice, and
  // the target too on a thermostat that does not say how warm it is.
  const showsTarget = !off && ((t.option("big") === "set" && !b.low && !line) || now === undefined);
  const N = showsTarget ? degrees(s.target!, s.step) : now;
  const nowWords = now === undefined ? heatWords(s) : `Now ${now}°`;
  const target = off ? "" : `${degrees(s.target!, s.step)}°`;
  const cls = `${s.act !== 0 ? "run" : ""}${b.low ? " lo" : ""}${s.gone ? " gone" : ""}`;
  const vars = heatVars(s);
  const button = (icon: string, size: number) => html`<div class="btn">${t.symbol(icon, size)}</div>`;
  const degree = N === undefined ? nothing : html`${N}°`;
  if (isTall(b, 270, 186)) {
    const does = s.gone ? "" : off ? (now === undefined ? "" : s.mode) : s.act > 0 ? "Heating" : s.act < 0 ? "Cooling" : `${s.mode}, resting`;
    return { cls: `tl${s.gone ? " gone" : ""}`, vars, body: tallClimate(t, { act: s.act, big: s.gone ? "Offline" : now === undefined ? s.mode : `${now}°`, line: does, more: s.eta.charAt(0).toUpperCase() + s.eta.slice(1), target: off ? undefined : target }) };
  }
  if (b.low) {
    const z = w ? 35 : 43;
    return { cls, vars, body: html`<div class="pad r" style=${`padding-left:${w ? 6 : 8}px`}>${miniDial(s, z, N ?? t.symbol(MODE_ICONS[s.mode], w ? 13 : 16))}<div class="col sp"><div class="nm">${t.name}</div><div class="sub">${heatWords(s, b.w < (w ? 130 : 200))}</div></div>${off || b.w < (w ? 150 : 290) ? nothing : w ? html`<div class="val" style="font-size:17px">${target}</div>` : html`<div class="tg">${button("minus", 15)}<div class="val">${target}</div>${button("plus", 15)}</div>`}</div>` };
  }
  if (line) {
    const z = b.h - (w ? 18 : 28);
    return { cls, vars, body: html`<div class="pad r wd" style=${`padding:0 ${w ? 10 : 16}px 0 ${w ? 9 : 14}px;gap:${w ? 10 : 15}px`}>${miniDial(s, z, html`<b style=${`font-size:${w ? 22 : F(clamp(z * 0.36, 22, 34))}px`}>${degree}</b>`)}<div class="col sp"><div class="nm">${t.name}</div><div class="sub">${w || off ? heatWords(s) : s.act > 0 ? "Heating" : s.act < 0 ? "Cooling" : s.mode}</div>${s.eta !== "" && b.h > 70 ? html`<div class="sub">${w ? s.eta : s.eta.replace("about ", "")}</div>` : nothing}</div>${off ? nothing : w ? nothing : html`<div class="tg">${button("minus", 17)}<div class="val">${target}</div>${button("plus", 17)}</div>`}</div>` };
  }
  if (b.h >= (w ? 100 : 140) && b.w >= (w ? 90 : 150)) {
    const wide = b.w >= (w ? 180 : 300);
    const top = w ? 9 : wide ? 17 : 13;
    const bot = wide ? (w ? 10 : 20) : w ? 13 : 18;
    const r = dialRadius(b, top, bot, wide);
    const y = top + r + (b.h - top - bot - r * 1.76) / 2;
    const fs = clamp(r * (wide ? 0.66 : 0.62), w ? 30 : 42, w ? 46 : 78);
    const two = r > 88;
    const lg = r > (w ? 58 : 62);
    const words = showsTarget ? nowWords : heatWords(s, !lg);
    const name = (inset: number, bottom: number) => html`<div class="nm" style=${`position:absolute;left:${inset}px;right:${inset}px;bottom:${bottom}px;text-align:center`}>${t.name}</div>`;
    return { cls, vars, body: html`${art(dial(s, { x: b.w / 2, y, r, w: b.w, h: b.h }))}<div class="ct" style=${`top:${F(y + (w ? 2 : 3))}px`}>${N === undefined ? nothing : html`<div class="nb" style=${`font-size:${F(fs * (String(N).length > 3 ? 0.78 : 1))}px`}><div class="big" style="font-size:1em">${N}</div><sup>°</sup></div>`}<div class=${two && !w ? "nm" : "sub"} style=${`margin-top:${w ? 1 : two ? 6 : 2}px${two ? "" : ";color:#ffffffd0"}`}>${words}</div>${two && s.eta !== "" ? html`<div class="sub">${s.eta}</div>` : nothing}</div>
${wide ? html`${w ? nothing : html`<div class="co"><div class="nm">${t.name}</div>${s.hum === undefined ? nothing : html`<div class="sub">${t.symbol("humidity.fill", 14)}${Math.round(s.hum)}%</div>`}</div>`}${off ? nothing : html`<div class="btn pm" style=${`left:${w ? 8 : 14}px`}>${t.symbol("minus", w ? 15 : 19)}</div><div class="btn pm" style=${`right:${w ? 8 : 14}px`}>${t.symbol("plus", w ? 15 : 19)}</div>`}${w ? name(50, 14) : s.gone ? nothing : html`<div class="mds">${s.modes.map((m) => html`<div class=${m === s.mode ? "on" : ""}><b>${t.symbol(MODE_ICONS[m], 15)}</b></div>`)}</div>`}`
    : name(w ? 6 : 30, w ? 9 : 15)}` };
  }
  const narrow = b.w < (w ? 70 : 100);
  const sh = !w && b.h < 100;
  return { cls, vars, body: html`<div class="pad x" style=${`${narrow ? (w ? "padding:8px 7px;" : "padding:12px 10px;") : sh ? "padding-top:10px;" : ""}padding-bottom:${w ? 14 : sh ? 20 : 22}px`}><div class="top">${narrow ? nothing : miniDial(s, w ? 30 : sh ? 36 : 42, t.symbol(MODE_ICONS[s.mode], w ? 12 : sh ? 14 : 16))}<div class=${`val${off ? " dimv" : ""}`} style=${`font-size:${w ? 22 : b.w < 150 ? 25 : 30}px`}>${degree}</div></div><div class="end"><div class="nm">${t.name}</div>${b.h < (w ? 70 : 100) ? nothing : html`<div class="sub">${showsTarget ? nowWords : heatWords(s, b.w < (w ? 110 : 150))}</div>`}</div></div>${s.gone ? nothing : segs(s.modes.length, s.modes.indexOf(s.mode))}` };
};

const climode: LiveStill = (t) => {
  const s = t.sample ? SAMPLE_HEAT : heatOf(t.entity);
  const w = t.box.watch;
  return {
    cls: `clear${s.gone ? " gone" : ""}`,
    vars: `--c:${s.mode === "Cool" ? COLD : s.mode === "Heat" ? HOT : "#5d6470"}`,
    body: html`<div class="ms">${s.modes.map((m) => html`<div class=${!s.gone && m === s.mode ? "on" : ""}>${t.symbol(MODE_ICONS[m], w ? 17 : 21)}<span>${m}</span></div>`)}</div>`,
  };
};

// ── number: a fill with a ruler ──────────────────────────────────────────

export interface Amount {
  gone: boolean;
  v: number;
  min: number;
  max: number;
  step: number;
  unit: string;
}

export function amountOf(entity: LiveEntity | undefined): Amount {
  const gone = isGone(entity);
  if (tileKind(entity?.entity_id ?? "") === "media_player") {
    const sound = numberOf(entity, "volume_level");
    return { gone: gone || sound === undefined, v: Math.round((sound ?? 0) * 100), min: 0, max: 100, step: 1, unit: "%" };
  }
  const min = numberOf(entity, "min") ?? 0;
  const max = numberOf(entity, "max") ?? 100;
  const v = numberOf(entity);
  return { gone: gone || v === undefined, v: v ?? min, min, max: max > min ? max : min + 1, step: Math.abs(numberOf(entity, "step") ?? 1) || 1, unit: (textOf(entity, "unit_of_measurement") ?? "").trim() };
}

/** The lines of the ruler: one for each step, or at even places when the steps
 * are finer than the eye; a long one at every fifth. */
export function rulerMarks(s: Amount, height: number): { at: number; cls: string }[] {
  const n = (s.max - s.min) / s.step;
  const place = (v: number) => ((v - s.min) / (s.max - s.min)) * 100;
  if (n <= 8) return Array.from({ length: Math.max(0, Math.ceil(n) - 1) }, (_, i) => ({ at: ((i + 1) / n) * 100, cls: "m f" }));
  const least = s.step * Math.max(1, Math.ceil(n / (height / 6.5)));
  const ten = 10 ** Math.floor(Math.log10(least));
  const every = [1, 2, 2.5, 5, 10].map((k) => k * ten).find((k) => k >= least - 1e-9)!;
  const marks: { at: number; cls: string }[] = [];
  for (let i = Math.floor(s.min / every) + 1; i * every < s.max - every * 0.01; i++) marks.push({ at: place(i * every), cls: i % 5 === 0 ? "m" : "" });
  return marks;
}

/** A desk that stands as high as it is set, `k` from 0 to 1. */
const desk = (z: number, k: number) => {
  const y = 17.5 - k * 5.5;
  return art(`<svg class="desk" viewBox="0 0 26 26" width="${z}" height="${z}" style="display:block;fill:none;stroke:#fff;stroke-linecap:round;stroke-linejoin:round" aria-hidden="true"><path stroke-width="2.600" d="M1.800 ${F(y)}H24.200"/><path stroke-width="2.200" d="M5 ${F(y)}V24.400M21 ${F(y)}V24.400"/><rect x="8.500" y="${F(y - 9)}" width="9" height="5.600" rx="1.200" fill="#fff" stroke="none"/><path stroke-width="1.800" d="M13 ${F(y - 4)}V${F(y)}"/></svg>`);
};

const number: LiveStill = (t) => {
  const s: Amount = t.sample ? { gone: false, v: 42, min: 29, max: 49, step: 1, unit: "in" } : amountOf(t.entity);
  const b = t.box;
  const w = b.watch;
  const p = clamp(((s.v - s.min) / (s.max - s.min)) * 100, 0, 100);
  const V = s.gone ? 0 : p;
  const shortUnit = s.unit.length < 4;
  const words = digits(s.v, stepDigits(s.step));
  const mark = /^°[CF]$/.test(s.unit) ? "°" : s.unit;
  const sm = b.w < (w ? 66 : 100);
  // In a very narrow tile a unit that would reach the ruler is left out.
  const bare = sm && !b.low && words.length * (w ? 11.5 : 14.5) + mark.length * 8 > b.w - (w ? 22 : 30);
  const value = s.gone ? OFFLINE : html`${words}${shortUnit && !bare && mark !== "" ? html`<small>${mark}</small>` : nothing}`;
  const size = b.low ? (w ? 18 : 23) : w ? 20 : 26;
  const icon = html`<span class="ink">${t.option("look") === "desk" ? desk(size, V / 100) : t.symbol(t.icon, size)}</span>`;
  const unit = shortUnit || s.gone ? nothing : html`<div class="sub ink" style="color:#fffd">${s.v === 1 ? s.unit.replace(/s$/, "") : s.unit}</div>`;
  const vars = `--c:${t.face.color}`;
  const cls = s.gone ? "gone" : "";
  if (b.low) return { cls, vars, body: html`${level(V)}<div class="pad r">${icon}<div class="nm ink sp">${t.name}</div><div class="val ink" style=${`font-size:${w ? 15 : 19}px`}>${value}</div>${b.w > 280 ? unit : nothing}</div>` };
  // A number as wide as its tile goes without the symbol beside it.
  const long = !sm && size + (s.gone ? (w ? 52 : 68) : words.length * (w ? 11.5 : 14.5) + (shortUnit ? mark.length * 7 : 0)) > b.w - (w ? 32 : 42);
  const fill = html`<div class="fill" style=${`--v:${F(V)}%`}>${s.gone ? nothing : gripMark(gripOf(b, p, w ? 8 : 10, Math.max(t.name.length, shortUnit ? 0 : s.unit.length)))}</div>`;
  return { cls, vars, body: html`${fill}<div class="mk">${rulerMarks(s, b.h).map((m) => html`<i class=${m.cls} style=${`bottom:${F(m.at)}%`}></i>`)}</div><div class="pad" style=${sm ? `padding:${w ? "9px 8px" : "13px 11px"}` : ""}><div class="top">${sm || long ? nothing : icon}<div class="val ink" style=${sm ? "" : `margin-right:${w ? 6 : 9}px`}>${value}</div></div><div class="end"><div class="nm ink">${t.name}</div>${b.h < (w ? 60 : 84) ? nothing : unit}</div></div>` };
};

// ── choice: a wheel, the finger rolls it ─────────────────────────────────

/** The choices beside the one in use that fit side by side, from the next one
 * on and round. */
export function chipsThatFit(options: readonly string[], at: number, room: number, letter: number, extra: number): number[] {
  const out: number[] = [];
  let used = 0;
  for (let k = 1; k < options.length; k++) {
    const i = (at + k) % options.length;
    const wide = options[i]!.length * letter + extra;
    if (used + wide > room) break;
    used += wide;
    out.push(i);
  }
  return out.sort((a, b) => a - b);
}

const select: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const wide = b.w > (w ? 170 : 290);
  const gone = !t.sample && isGone(t.entity);
  const of = t.sample ? (wide ? ["Home", "Away", "Guests", "Vacation"] : ["Relax", "Movie", "Dinner", "Bright"]) : listOf(t.entity, "options").map(choiceWords);
  const i = t.sample ? (wide ? 0 : 1) : Math.max(0, listOf(t.entity, "options").indexOf(t.entity?.state ?? ""));
  const word = gone ? "Offline" : of[i] ?? choiceWords(t.entity?.state ?? "");
  const vars = `--c:${t.face.color}`;
  const cls = gone ? "gone" : "";
  const well = html`<div class="well">${t.symbol(t.icon, w ? 15 : 19)}</div>`;
  const ud = gone ? nothing : html`<div class="ud">${t.symbol("chevron.compact.up", w ? 12 : 15)}${t.symbol("chevron.compact.down", w ? 12 : 15)}</div>`;
  if (b.low) return { cls, vars, body: html`<div class="pad r" style=${`padding-left:${w ? 8 : 9}px`}>${b.w < (w ? 110 : 160) ? nothing : well}<div class="col sp"><div class="nm">${word}</div><div class="sub">${t.name}</div></div>${ud}</div>` };
  if (wide && b.h >= (w ? 70 : 110)) {
    const chips = gone ? [] : chipsThatFit(of, i, b.w - (w ? 14 : 21), w ? 7 : 7.6, w ? 19 : 27);
    return { cls, vars, body: html`<div class="pad"><div class="row" style=${`gap:${w ? 8 : 12}px`}>${well}<div class="col sp"><div class="sub">${t.name}</div><div class="val ell">${word}</div></div>${ud}</div><div class="end chs">${chips.map((n) => html`<div class="chip">${of[n]}</div>`)}</div></div>` };
  }
  if (wide) return { cls, vars, body: html`<div class="pad r">${well}<div class="col sp"><div class="val ell">${word}</div><div class="sub">${t.name}</div></div>${ud}</div>` };
  const nh = w ? 28 : 36;
  const rh = w ? 23 : 29;
  // The wheel shows three: the ones far away are left out of a long list.
  const from = Math.max(0, i - 3);
  const rows = gone || of.length === 0 ? [word] : of.slice(from, i + 4);
  const at = gone || of.length === 0 ? 0 : i - from;
  const shrink = word.length * (w ? 10.4 : 13) > b.w - (w ? 14 : 22);
  return { cls, vars, body: html`<div class="wh" style=${`--r:${F(Math.min(rh, (b.h - nh) / 2.9))}px;bottom:${nh}px`}><div class=${`wc${shrink ? " s" : ""}`} style=${`transform:translateY(${-at * rh - rh / 2}px)`}>${rows.map((o, n) => html`<div class=${n === at ? "on" : ""} style=${`height:${rh}px`}><span>${o}</span></div>`)}</div></div><div class="pad"><div class="end row" style="justify-content:space-between"><div class="nm" style="color:#ffffffc8">${t.name}</div></div></div>` };
};

// ── water: humidifier, water heater, watering ────────────────────────────

const humid: LiveStill = (t) => {
  const e = t.entity;
  const gone = !t.sample && isGone(e);
  const on = t.sample || e?.state === "on";
  const modes = t.sample ? ["sleep", "auto", "high"] : listOf(e, "available_modes");
  const mode = t.sample ? "auto" : textOf(e, "mode") ?? "";
  const target = t.sample ? 50 : numberOf(e, "humidity");
  const now = t.sample ? 38 : numberOf(t.role("humidity")[0]) ?? numberOf(e, "current_humidity");
  const low = Math.max(0, (t.sample ? 30 : numberOf(e, "min_humidity") ?? 30) - 10);
  const high = Math.min(100, (t.sample ? 65 : numberOf(e, "max_humidity") ?? 65) + 5);
  const place = (v: number) => clamp(((v - low) / Math.max(1, high - low)) * 100, 4, 100);
  const len = t.name.length;
  const value = gone ? OFFLINE : !on ? "Off" : target === undefined ? "On" : html`${Math.round(target)}<small>%</small>`;
  return {
    cls: `${on ? "go" : "idle"}${gone ? " gone" : ""}`,
    vars: "--c:#2f8fe8",
    body: html`${water(t.box, gone ? 0 : place(target ?? low), { now: t.box.low || now === undefined || gone ? undefined : place(now), len, slides: !gone && target !== undefined })}${overWater(t, { icon: t.icon, value, off: !on, sub: gone ? "" : now === undefined ? (on ? choiceWords(mode) : "") : `Now ${Math.round(now)}%`, segs: on && modes.length > 1 ? segs(modes.length, modes.indexOf(mode)) : undefined })}`,
  };
};

/** How warm water of so many degrees looks: from amber to red. */
export function warmth(degrees: number, celsius: boolean): string {
  const f = celsius ? degrees * 1.8 + 32 : degrees;
  return `color-mix(in oklab,#f0922f,#e2382a ${Math.round(clamp((f - 105) / 35, 0, 1) * 100)}%)`;
}
const BUBBLES = art(`<div class="bub">${[[77, 0], [85, 2.1], [92, 1.1]].map(([x, d]) => `<i style="left:${x}%;animation-delay:-${d}s"></i>`).join("")}</div>`);

const heater: LiveStill = (t) => {
  const e = t.entity;
  const gone = !t.sample && isGone(e);
  const off = !t.sample && e?.state === "off";
  const target = t.sample ? 125 : numberOf(e, "temperature");
  const now = t.sample ? 112 : numberOf(e, "current_temperature");
  const min = t.sample ? 100 : numberOf(e, "min_temp") ?? 110;
  const max = t.sample ? 140 : numberOf(e, "max_temp") ?? 140;
  const modes = t.sample ? ["eco", "normal", "boost"] : listOf(e, "operation_list");
  const mode = t.sample ? "normal" : textOf(e, "operation_mode") ?? e?.state ?? "";
  const quarter = Math.max(1, (max - min) / 4);
  const place = (v: number) => clamp(((v - min + quarter) / (max - min + 2 * quarter)) * 100, 4, 100);
  const power = numberOf(t.role("power")[0]);
  const heats = !gone && !off && now !== undefined && target !== undefined && now < target && (power === undefined || power > 20);
  const minutes = t.sample ? 25 : minutesOf(t.role("minutes")[0]);
  const at = now === undefined ? "" : `Now ${Math.round(now)}°`;
  const ready = now !== undefined && target !== undefined && now >= target;
  const sub = gone ? "" : off ? at : heats && minutes !== undefined && minutes > 0 ? `${at}, ${Math.round(minutes)} min left` : ready ? "Hot and ready" : at === "" ? choiceWords(mode) : at;
  return {
    cls: gone ? "idle gone" : heats ? "go" : "rest",
    vars: `--c:${warmth(target ?? min, max <= 100)}`,
    body: html`${water(t.box, gone || target === undefined ? 0 : place(target), { now: heats && !t.box.low ? place(now!) : undefined, len: t.name.length, slides: !gone && target !== undefined, ...(heats && !t.box.low ? { inside: BUBBLES } : {}) })}${overWater(t, { icon: t.icon, value: gone ? OFFLINE : off || target === undefined ? (off ? "Off" : "On") : html`${Math.round(target)}°`, off: off || gone, sub, short: gone ? "" : ready && !off ? "Ready" : at === "" ? sub : at, segs: !gone && modes.length > 1 ? segs(modes.length, modes.indexOf(mode)) : undefined })}`,
  };
};

/** One calm drop, from the symbol down to the water. */
const drip = (b: LiveBox, v: number, tap: boolean) => {
  const w = b.watch;
  const sm = b.w < (w ? 66 : 100);
  return art(`<div class="air" style="top:${w ? 30 : sm ? 38 : 42}px;bottom:${F(v)}%;left:${(sm ? b.w / 2 : w ? 19 : b.w < 140 ? 25 : 27) + (tap && !sm ? (w ? 6 : 8) : 0)}px"><i class="dr"><svg viewBox="0 0 10 15"><path d="M5 0C6.500 4 10 6.600 10 10A5 5 0 0 1 0 10C0 6.600 3.500 4 5 0z"/></svg></i><i class="rp"></i></div>`);
};

const valve: LiveStill = (t) => {
  const b = t.box;
  const state = t.entity?.state ?? "";
  const gone = !t.sample && isGone(t.entity);
  const runs = t.sample || state === "on" || state === "open" || state === "opening";
  const minutes = Number(t.option("minutes") ?? 10);
  const max = Math.max(minutes, Number(t.option("max") ?? 30));
  // The time left lives in the timer that stops it, which the panel does not
  // read: a real one says the minutes it is set to.
  const v = t.sample ? 48 : clamp((minutes / max) * 100, 4, 100);
  const value = gone ? OFFLINE : t.sample ? "14:32" : html`${minutes}<small>${" "}min</small>`;
  const words = gone ? "" : runs ? "Watering" : "Off";
  return {
    cls: `${runs ? "go" : "idle"}${gone ? " gone" : ""}`,
    vars: "--c:#12a5b8",
    body: html`${water(b, gone ? 0 : v, { len: Math.max(t.name.length, runs ? 8 : 3), slides: !gone, ...(runs && !b.low && b.h * (1 - v / 100) > (b.watch ? 44 : 62) ? { air: drip(b, v, t.icon === "spigot.fill") } : {}) })}${overWater(t, { icon: t.icon, value, off: !runs, sub: words })}`,
  };
};

const K = ":is(.k-climate,.k-climode,.k-number,.k-select,.k-humid,.k-heater,.k-valve)";
const W3 = ":is(.k-humid,.k-heater,.k-valve)";

/** Larger than its tall size it is drawn as there and made larger as a whole. */
const climate = grown(361, 285, climateIn);

export const climateFamily: LiveFamily = {
  stills: { climate, climode, number, select, humid, heater, valve },
  styles: `
${K} .segs{position:absolute;left:16px;right:16px;bottom:9px;height:4px;display:flex;gap:4px}.wx ${K} .segs{left:13px;right:13px;bottom:6px;height:3px;gap:3px}${K} .segs i{flex:1;border-radius:2px;background:#ffffff42}${K} .segs i.on{background:#fff;box-shadow:0 0 4px #0004}
${K} .pad.r{flex-direction:row;align-items:center;gap:12px;padding:0 15px}.wx ${K} .pad.r{gap:8px;padding:0 11px}${K} .pad.r.x{padding-bottom:8px}.wx ${K} .pad.r.x{padding-bottom:5px}
${K} .lsg{position:relative;height:5px;margin-top:6px;width:96px;max-width:100%}.wx ${K} .lsg{height:4px;margin-top:4px;width:70px}${K} .lsg .segs{left:0!important;right:0!important;bottom:0!important}
${K} .top{display:flex;justify-content:space-between;align-items:flex-start}${K} .dimv{opacity:.62}
.k-climate.tl:before{display:none}.k-climate:before{content:"";position:absolute;inset:0;opacity:0;background:radial-gradient(85% 90% at 50% 106%,color-mix(in srgb,var(--c) 62%,transparent),color-mix(in srgb,var(--c) 20%,transparent) 62%,transparent 100%)}.k-climate.run:before{opacity:1}.k-climate.lo:before{background:linear-gradient(90deg,color-mix(in srgb,var(--c) 40%,transparent),transparent 75%)}
.k-climate .dial{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.k-climate .dial line{stroke:#ffffff45;stroke-linecap:round}.k-climate .dial .mj{stroke:#ffffff85}.k-climate .dial.off line{stroke:#ffffff26}.k-climate .dial .lit{stroke:var(--lt);animation:cl 3.4s calc(var(--i)*.12s) infinite}@keyframes cl{0%,50%,100%{stroke-opacity:.72}20%{stroke-opacity:1}}
.k-climate .glo{fill:none;stroke:var(--c);filter:blur(9px)}.k-climate .ptr{transform-origin:var(--o)}.k-climate .dial .now{stroke:#fff;stroke-width:3}.k-climate .dial.off .now{stroke:#fffc}.k-climate .kn{fill:#fff;filter:drop-shadow(0 1px 3px #0009)}
.k-climate .mn{position:relative;flex:none}.k-climate .mn>svg{display:block;fill:none;stroke-linecap:round}.k-climate .mn .kn{stroke:none}.k-climate .mn>span{position:absolute;inset:0;display:grid;place-items:center;font-size:15px;font-weight:600;letter-spacing:-.02em}.wx .k-climate .mn>span{font-size:13px}
.k-climate .ct{position:absolute;left:0;right:0;display:flex;flex-direction:column;align-items:center;text-align:center;transform:translateY(-50%)}.k-climate .nb{position:relative}.k-climate .nb sup{position:absolute;left:100%;top:.02em;font-size:.62em;line-height:1;font-weight:500;letter-spacing:0;opacity:.85}
.k-climate .co{position:absolute;top:15px;left:16px;right:16px;display:flex;justify-content:space-between;gap:110px}.k-climate .co .sub{display:flex;gap:3px;align-items:center;height:18px;color:#ffffffc0;flex:none}.k-climate .pm{position:absolute;bottom:14px;width:52px;height:52px;border-radius:26px}.wx .k-climate .pm{width:38px;height:38px;border-radius:19px;bottom:8px}
.k-climate .mds{position:absolute;left:50%;transform:translateX(-50%);bottom:7px;display:flex}.k-climate .mds div{width:36px;height:42px;display:grid;place-items:center;color:#ffffff80}.k-climate .mds b{width:30px;height:30px;border-radius:15px;display:grid;place-items:center}.k-climate .mds .on b{background:#fff;color:#1b1c20}.k-climate.run .mds .on b{color:color-mix(in srgb,var(--c) 88%,#000)}
.k-climate .tg{display:flex;align-items:center;gap:2px}.k-climate .tg .val{min-width:44px;text-align:center;font-size:19px}.k-climate .tg .btn{width:40px}.k-climate .wd .btn{width:46px;height:46px;border-radius:23px}.k-climate .wd .val{font-size:25px;min-width:56px}.k-climate .wd b{font-weight:600;letter-spacing:-.03em}
.k-climode .ms{position:absolute;inset:0;display:flex;gap:4px;padding:4px;border-radius:26px;background:#ffffff14}.solid .k-climode .ms{background:#2b2b30}.k-climode .ms div{flex:1;border-radius:22px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;font-size:13.5px;font-weight:600;color:#ffffffb0}.k-climode .ms .on{background:var(--c);color:#fff}.wx .k-climode .ms{display:grid;grid-template-columns:1fr 1fr;background:none;padding:4px 0 0}.wx .k-climode .ms div{background:#26262b;border-radius:17px;font-size:12.5px;gap:3px}.wx .k-climode .ms .on{background:var(--c)}
.k-number .mk{position:absolute;right:0;top:0;bottom:0;width:20px}.k-number .mk i{position:absolute;right:0;height:1.500px;margin-bottom:-.75px;width:7px;background:#ffffff80;border-radius:1px 0 0 1px}.k-number .mk .m{width:13px;background:#ffffffd0}.k-number .mk .f{width:15px;height:2px}.wx .k-number .mk .m{width:11px}
.k-select .wh{position:absolute;left:0;right:0;top:0;overflow:hidden;--m:linear-gradient(#0000 calc(50% - var(--r)*1.45),#000 calc(50% - var(--r)*.55),#000 calc(50% + var(--r)*.55),#0000 calc(50% + var(--r)*1.45));-webkit-mask:var(--m);mask:var(--m)}.k-select .wc{position:absolute;left:14px;right:8px;top:50%}.wx .k-select .wc{left:10px;right:4px}.k-select .wc div{display:flex;align-items:center;font-size:25px;font-weight:600;letter-spacing:-.025em;white-space:nowrap;opacity:.36;transform:scale(.68);transform-origin:0 50%}.k-select .wc .on{opacity:1;transform:none}.wx .k-select .wc div{font-size:20px}
.k-select .wc span,.k-select .ell{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.k-select .wc span{line-height:1.2}.k-select .wc.s .on{font-size:18px}.wx .k-select .wc.s .on{font-size:15px}
.k-select .chs{display:flex;gap:7px}.k-select .chs .chip{flex:1 1 auto;justify-content:center;height:40px;border-radius:20px;padding:0 10px}.k-select .ud{display:flex;flex-direction:column;color:#ffffff90;margin-right:-3px}.k-select .ud svg+svg{margin-top:-2px}.wx .k-select .chs .chip{height:34px;border-radius:17px;padding:0 6px}
${W3} .wat{position:absolute;left:0;right:0;bottom:0;height:var(--v);--wt:color-mix(in srgb,var(--c) 90%,#fff);background:linear-gradient(var(--wt),color-mix(in srgb,var(--c) 52%,#04101c))}${W3}.idle .wat{background:linear-gradient(#ffffff2b,#ffffff12)}${W3} .wat svg{position:absolute;left:0;bottom:calc(100% - 1px);width:200%;height:9px;fill:var(--wt);display:block}${W3} .wat .w2{opacity:.45;bottom:calc(100% + 1px)}${W3}.go .wat .w1{animation:wv 6s linear infinite}${W3}.go .wat .w2{animation:wv 9s linear infinite reverse}@keyframes wv{to{transform:translateX(-50%)}}${W3}.idle .wat svg{display:none}${W3}.idle .lvt{background:#fff;opacity:.1}.wx ${W3} .wat svg{height:6px}
${W3} .wat .grip,.k-number .fill .grip{left:auto;margin:0}${W3} .nowm{position:absolute;right:0;width:0;height:0;margin-bottom:-5px;border:5px solid transparent;border-left:0;border-right:7px solid #fff;filter:drop-shadow(0 1px 1px #0006)}.wx ${W3} .nowm{margin-bottom:-4px;border-width:4px 6px 4px 0}
.k-heater.rest .wat{background:linear-gradient(#ffffff1f,#ffffff17)}.k-heater.rest .wat svg{display:none}.k-heater.rest .wat:before{content:"";position:absolute;left:0;right:0;top:0;height:2px;background:var(--c)}.k-heater.rest .val:not(.dimv){color:color-mix(in oklab,var(--c) 58%,#ffc48f)}.k-heater.rest .lvt{background:#fff;opacity:.1}.k-heater .bub{position:absolute;inset:0;overflow:hidden}.k-heater .bub i{position:absolute;bottom:0;width:6px;height:6px;border-radius:50%;box-shadow:inset 0 0 0 1px #ffffffa0;background:#ffffff26;animation:bb 4.2s linear infinite}.wx .k-heater .bub i{width:4px;height:4px}@keyframes bb{0%{transform:none;bottom:-6%;opacity:0}15%{opacity:.9}85%{opacity:.7}100%{bottom:94%;opacity:0}}
.k-valve .air{position:absolute;width:0}.k-valve .dr{position:absolute;width:7px;height:11px;margin:-8px 0 0 -3.5px;top:0;transform-origin:50% 0;animation:dr 2.4s cubic-bezier(.55,0,.9,.55) infinite}.k-valve .dr svg{display:block;width:100%;height:100%;fill:#7fe3ef}.wx .k-valve .dr{width:5px;height:8px;margin:-6px 0 0 -2.5px}@keyframes dr{0%{top:0;transform:scale(0)}30%{top:0;transform:none;opacity:1}62%{top:100%;opacity:1}63%,100%{top:100%;opacity:0}}
.k-valve .rp{position:absolute;top:100%;left:-13px;width:26px;height:7px;margin-top:-4px;border-radius:50%;box-shadow:inset 0 0 0 1.5px #d5fbff;z-index:1;opacity:0;animation:rp 2.4s infinite}.wx .k-valve .rp{width:18px;left:-9px;height:5px;margin-top:-3px}@keyframes rp{0%,61%{transform:scale(.15);opacity:0}64%{opacity:.9}92%,100%{transform:scale(1);opacity:0}}
`,
};
