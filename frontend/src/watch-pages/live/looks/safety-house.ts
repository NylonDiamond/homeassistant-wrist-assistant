// The stills of the whole house: the warning lights, the bell of each room, and
// the day as a calm line. The mock's drawings are "sa3warn", "sa3bells" and
// "sa3calm" in tiles/safety.js.

import { type TemplateResult, html, nothing } from "lit";
import type { LiveEntity } from "../../live-tiles.js";
import { changedAt, clockWords, wordsOf } from "../art.js";
import type { LivePlain } from "../dress/plain.js";
import { firstFit, sizeFor, wholeWords, wordsWidth } from "../fit.js";
import { type LiveDraw, type LiveStill, isGone, numberOf } from "../kit.js";
import { hourNow } from "../words.js";
import { detectorName, ppmOf } from "./safety-air.js";
import { NO_ANSWER, cls, drawing, f1, lg, moves, pen, rg, small, two } from "./safety-kit.js";

// ── the warning lights ───────────────────────────────────────────────────

interface Lamp { role: string; name: string; icon: string; red: boolean; lit: boolean; gone: boolean }
const LAMPS: readonly (readonly [role: string, name: string, icon: string, red: boolean])[] = [
  ["smoke", "Smoke", "smoke.fill", true], ["gas", "Gas", "carbon.monoxide.cloud.fill", true], ["leaks", "Water", "drop.fill", true], ["cold", "Frost", "snowflake", false],
  ["windows", "Window", "window.vertical.open", false], ["power", "Power", "bolt.fill", false], ["online", "Internet", "wifi", false], ["problems", "Problem", "exclamationmark.triangle.fill", false],
];
const MOST = 7;
const isSensor = (one: LiveEntity): boolean => one.entity_id.startsWith("sensor.");

/** The lights the home has something for: a dark one says all is well, so one
 * with nothing behind it is left out. */
export function lampsOf(t: LiveDraw): Lamp[] {
  if (t.sample) return LAMPS.slice(0, MOST).map(([role, name, icon, red]) => ({ role, name, icon, red, lit: role === "leaks" || role === "windows", gone: false }));
  const high = Number(t.option("high")) || 30;
  const frost = Number(t.option("frost")) || 37;
  const counts = (role: string, one: LiveEntity): boolean => {
    if (!isSensor(one) || isGone(one)) return !(role === "gas" && one.attributes?.device_class === "gas" && isSensor(one));
    if (role === "gas") return one.attributes?.device_class !== "gas" && numberOf(one) !== undefined;
    return role !== "cold" || /°[CF]/.test(String(one.attributes?.unit_of_measurement ?? ""));
  };
  const bad = (role: string, one: LiveEntity): boolean => {
    if (isGone(one)) return false;
    if (isSensor(one)) {
      const v = numberOf(one);
      if (v === undefined) return false;
      if (role === "gas") return (ppmOf(one) ?? 0) > high;
      return role === "cold" && v < (one.attributes?.unit_of_measurement === "°C" ? Math.round(((frost - 32) / 1.8) * 2) / 2 : frost);
    }
    // Power and Internet are lit when they are off; one named outage when it is on.
    const well = role === "online" || (role === "power" && !/\b(outage|failure)\b/.test(wordsOf(one)));
    return well ? one.state === "off" : one.state === "on";
  };
  const all = LAMPS.flatMap(([role, name, icon, red]): Lamp[] => {
    const list = t.role(role).filter((one) => counts(role, one));
    return list.length === 0 ? [] : [{ role, name, icon, red, lit: list.some((one) => bad(role, one)), gone: list.some(isGone) }];
  });
  // The dark ones at the end give way.
  while (all.length > MOST) {
    const i = all.map((one) => !one.lit && !one.gone).lastIndexOf(true);
    if (i < 0) break;
    all.splice(i, 1);
  }
  return all;
}

export const cockpit: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const all = lampsOf(t);
  if (all.length === 0) return { cls: cls(false), body: html`<div class="pad" style="align-items:center;justify-content:center;gap:6px">${t.symbol("light.panel.fill", w ? 22 : 30)}${two(w, ["Choose what to watch", "Choose things"], "", b.w - 28)}</div>` };
  const C = b.w > 240 ? 4 : w && b.w > 150 ? 3 : 2;
  const R = Math.ceil((all.length + 1) / C);
  const m = w ? 6 : 9;
  const gap = w ? 2 : 3;
  const px = (b.w - 2 * m - 6 - gap * (C - 1)) / C - (w ? 6 : 10);
  const high = b.h / R > 46;
  const light = (one: Lamp) => {
    const at = one.lit ? (one.red ? "r" : "a") : one.gone ? "no" : "";
    return html`<div class=${at}>${high ? t.symbol(one.icon, w ? 14 : 17) : nothing}<span style=${`font-size:${sizeFor(one.name, px, w ? 12 : 13)}px`}>${one.name}</span></div>`;
  };
  return { cls: cls(false), body: html`<div class="gd" style=${`inset:${m}px;grid-template:repeat(${R},1fr)/repeat(${C},1fr)`}>${all.map(light)}<div class="ts" style=${`grid-column:span ${C * R - all.length}`}><span>Test</span></div></div>` };
};
export function cockpitPlain(t: LiveDraw): LivePlain {
  // A short list shows only its first rows: what is wrong comes first.
  const rank = (one: Lamp): number => (one.lit ? 0 : one.gone ? 1 : 2);
  const all = lampsOf(t).sort((x, y) => rank(x) - rank(y));
  const lit = all.filter((one) => one.lit);
  const base = { icon: t.icon, name: t.name, unit: "", line: "", buttons: [], isGone: false };
  if (all.length === 0) return { ...base, kind: { is: "words" }, value: "Nothing here", tone: "rest" };
  return { ...base, kind: { is: "list", rows: all.map((one) => ({ id: one.role, icon: one.icon, name: one.name, value: one.lit ? "Look now" : one.gone ? NO_ANSWER : "Fine", tone: one.lit ? (one.red ? "bad" : "open") : "rest" })) }, value: lit.length === 0 ? "All fine" : lit.length === 1 ? lit[0]!.name : `${lit.length} are lit`, tone: lit.some((one) => one.red) ? "bad" : lit.length > 0 ? "open" : "rest" };
}

// ── the bell of each room ────────────────────────────────────────────────

export interface Bell { name: string; now: boolean; gone: boolean; at: number | undefined }
const hour = (h: number, m: number): number => new Date(2026, 0, 5, h, m).getTime();
const BELLS: readonly Bell[] = [["Porch", 20, 52], ["Hall", 21, 31], ["Kitchen", 21, 41], ["Stairs", 21, 33], ["Bedroom", 21, 18]].map(([name, h, m]) => ({ name: String(name), now: name === "Kitchen", gone: false, at: hour(Number(h), Number(m)) }));

/** One bell for each area: its motion sensors together. A door counts by itself
 * only in an area with none of them. */
export function bellsOf(t: LiveDraw): Bell[] {
  const rooms = new Map<string, LiveEntity[]>();
  for (const one of t.role("motion")) {
    const room = t.roomOf(one) ?? (t.picked("motion") ? t.nameOf(one).replace(/\s*\b(motion|occupancy|presence|sensor|door)\b/gi, "").trim() || t.nameOf(one) : undefined);
    if (room !== undefined) rooms.set(room, [...(rooms.get(room) ?? []), one]);
  }
  return [...rooms].map(([name, list]) => {
    const own = list.some(moves) ? list.filter(moves) : list;
    const heard = own.filter((one) => !isGone(one));
    const times = heard.map((one) => changedAt(one)?.getTime()).filter((one) => one !== undefined);
    return { name, now: heard.some((one) => one.state === "on"), gone: heard.length === 0, at: times.length === 0 ? undefined : Math.max(...times) };
  });
}

export const bellboard: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const g = pen();
  const now = t.sample ? hour(21, 41) : Date.now();
  const every = t.sample ? BELLS : bellsOf(t);
  if (every.length === 0) return { cls: cls(false), body: html`<div class="pad" style="align-items:center;justify-content:center;gap:6px">${t.symbol("bell.fill", w ? 22 : 30)}${two(w, ["Choose your rooms", "Choose rooms"], "", b.w - 28)}</div>` };
  const rank = (one: Bell) => (one.now ? Infinity : one.gone ? -1 : one.at ?? 0);
  const order = [...every].sort((x, y) => (rank(y) > rank(x) ? 1 : rank(y) < rank(x) ? -1 : 0));
  const kept = new Set(order.slice(0, w ? 3 : 5));
  const rooms = every.filter((one) => kept.has(one));
  const old = (one: Bell) => one.at === undefined || now - one.at > 86_400_000;
  // With nobody anywhere the last room glows, and does not swing.
  const last = order[0]!.now || order[0]!.gone || old(order[0]!) ? undefined : order[0];
  const n = rooms.length;
  const [w0, h0] = [b.w, b.h];
  const m = w ? 5 : 9;
  const cw = (w0 - 2 * m) / n;
  const z = Math.min(w ? 0.7 : 1.2, (h0 - (w ? 50 : 70)) / (w ? 60 : 66));
  const y0 = w ? 9.5 : 18;
  const py = y0 + 63 * z;
  const bell = (r: Bell, i: number): string => {
    const x = m + (i + 0.5) * cw;
    const lit = r.now || r === last;
    const [body, rim] = r.gone ? ["x", "s"] : lit ? ["b", "l"] : ["d", "m"];
    return `${lit ? `<ellipse cx="${f1(x)}" cy="${f1(y0 + 38 * z)}" rx="${f1(Math.min(cw, 90) * 0.62)}" ry="${f1(46 * z)}" fill="url(#${g("g")})"/>` : ""}<g transform="translate(${f1(x)} ${f1(y0)}) rotate(${r.now ? -7 : 0}) scale(${z.toFixed(3)})"><path d="M-7 0C-15 12 9 21 10 10C10 1 -7 3 -4 14C-3 18 0 19 0 25" fill="none" stroke="#0007" stroke-width="4"/><path d="M-7 0C-15 12 9 21 10 10C10 1 -7 3 -4 14C-3 18 0 19 0 25" fill="none" stroke="url(#${g("s")})" stroke-width="2.4"/><circle cy="57" r="3.8" fill="${r.gone ? "#5c616b" : lit ? "#b9812f" : "#6d5128"}"/><path d="M-4 24C-10 26 -10.500 32 -11.500 38C-12.500 45 -15 48 -18 51H18C15 48 12.500 45 11.500 38C10.500 32 10 26 4 24C2 23 -2 23 -4 24Z" fill="url(#${g(body)})"/><path d="M-18 51H18Q20.500 51 20.500 53T18 55H-18Q-20.500 55 -20.500 53T-18 51Z" fill="url(#${g(rim)})"/><path d="M-7 29C-8.500 35 -8.500 43 -12 49" fill="none" stroke="#fff" stroke-opacity="${lit ? 0.75 : 0.28}" stroke-width="1.700" stroke-linecap="round"/><circle cy="23" r="3" fill="url(#${g(rim)})"/></g><rect x="${f1(x - (w ? 9 : 13))}" y="${f1(y0 - (w ? 6 : 8))}" width="${w ? 18 : 26}" height="${w ? 9 : 12}" rx="${w ? 2 : 3}" fill="url(#${g("s")})"/><circle cx="${f1(x - (w ? 5.5 : 8))}" cy="${f1(y0 - (w ? 1.5 : 2))}" r="${w ? 1.1 : 1.5}" fill="#2c2f38"/><circle cx="${f1(x + (w ? 5.5 : 8))}" cy="${f1(y0 - (w ? 1.5 : 2))}" r="${w ? 1.1 : 1.5}" fill="#2c2f38"/>`;
  };
  const across = 'x2="1" y2="0"';
  const picture = drawing(b, `<defs>${lg(g("b"), [[0, "#8d6120"], [0.28, "#f9dd92"], [0.52, "#d9a441"], [1, "#7c5215"]], across)}${lg(g("d"), [[0, "#5c421b"], [0.28, "#a88445"], [0.52, "#80602c"], [1, "#3f2c10"]], across)}${lg(g("x"), [[0, "#4b4f58"], [0.28, "#8d929d"], [0.52, "#6b707b"], [1, "#363a42"]], across)}${lg(g("l"), [[0, "#a87628"], [0.35, "#fff0bd"], [1, "#94651f"]], across)}${lg(g("m"), [[0, "#6b4e22"], [0.35, "#bb9a5c"], [1, "#523a17"]], across)}${lg(g("s"), [[0, "#d5d9e2"], [1, "#7c828f"]])}${rg(g("g"), [[0, "#ffd98a", 0.5], [1, "#ffd98a", 0]])}</defs><rect width="${f1(w0)}" height="${f1(y0 - (w ? 2 : 3))}" fill="#0005"/><path d="M0 ${f1(y0 - (w ? 2 : 3))}H${f1(w0)}" stroke="#ffffff1c"/>${rooms.map(bell).join("")}`);
  const plates = rooms.map((r, i): TemplateResult => {
    const lit = r.now || r === last;
    const px = cw - 14;
    const name = firstFit(px, 9.5, r.name, r.name.replace(/\s+room$/i, ""), wholeWords(r.name, px, 9.5));
    const time = r.gone ? NO_ANSWER : r.now ? "Now" : old(r) ? "Quiet" : clockWords(new Date(r.at!));
    return html`<div class="c" style=${`left:${f1(m + i * cw)}px;width:${f1(cw)}px`}><div class=${`nm pl${lit ? "" : " d"}`} style=${`top:${f1(py)}px;height:${w ? 18 : 23}px;font-size:${sizeFor(name, px, w ? 12 : 13)}px`}>${name}</div><div class="sub ink" style=${`top:${f1(py + (w ? 20 : 28))}px;font-size:${sizeFor(time, cw - 4, w ? 11.5 : 12.5)}px;color:${lit ? "#ffdf9c" : "#ffffffb8"}`}>${time}</div></div>`;
  });
  return { cls: cls(false), body: html`${picture}${plates}` };
};

// ── the day as a calm line ───────────────────────────────────────────────

/** The mock's day: the hour, and how high the line jumps. */
const DAY: readonly (readonly [number, number])[] = [[6.4, 0.35], [6.9, 0.5], [7.6, 1], [8.05, 0.9], [12.3, 0.6], [15.2, 1], [17.8, 0.9], [18.4, 0.8], [19.3, 0.45], [20.87, 1]];
const OPEN: ReadonlySet<string> = new Set(["on", "open", "opening", "closing"]);

export interface Calm {
  tone: "good" | "open" | "bad" | "mute";
  title: string;
  /** Fewer words where the whole would be small, and the line that goes with them. */
  short?: readonly [title: string, line: string];
  /** What it says in a line of its own, the fullest first. */
  lines: string[];
  /** Each jump: the hour of the day and its height. */
  jumps: readonly (readonly [number, number])[];
  hour: number;
}

export function calmOf(t: LiveDraw, now = new Date()): Calm {
  const nothingSince = (at: string) => [`Nothing opened since ${at}`, `Since ${at}`];
  if (t.sample) return { tone: "good", title: "All quiet", lines: nothingSince(clockWords(new Date(2026, 0, 5, 20, 52))), jumps: DAY, hour: 21.68 };
  const doors = t.role("doors");
  const windows = t.role("windows");
  const motion = t.role("motion");
  const watch = [...t.role("smoke"), ...t.role("leaks")];
  const midnight = new Date(now).setHours(0, 0, 0, 0);
  const at = (one: LiveEntity) => changedAt(one)?.getTime() ?? NaN;
  // The still has the last time of each thing, and not the whole day.
  const jump = (list: readonly LiveEntity[], high: (one: LiveEntity) => number) => list.filter((one) => !isGone(one) && at(one) >= midnight && at(one) <= now.getTime()).map((one) => [hourNow(new Date(at(one))), high(one)] as const);
  const garage = (one: LiveEntity) => one.entity_id.startsWith("cover.") || /^(garage|garage_door|gate)$/.test(String(one.attributes?.device_class ?? ""));
  const jumps = [...jump(doors, (one) => (garage(one) ? 0.9 : 1)), ...jump(windows, () => 0.8), ...jump(motion, () => 0.4)];
  const base = { jumps, hour: hourNow(now) };
  const danger = watch.find((one) => one.state === "on");
  if (danger !== undefined) {
    const kind = String(danger.attributes?.device_class ?? "");
    const what = kind === "moisture" ? "Water" : kind === "smoke" ? "Smoke" : kind === "heat" ? "Heat" : "Gas";
    const room = t.roomOf(danger) ?? detectorName(t, danger);
    const since = changedAt(danger);
    return { ...base, tone: "bad", title: `${what} in the ${small(room)}`, short: [`${what}!`, `In the ${small(room)}${what === "Water" ? "" : ", get out"}`], lines: what === "Water" ? (since === undefined ? [] : [`Since ${clockWords(since)}`]) : ["Everybody out, now"] };
  }
  const lost = watch.filter(isGone);
  if (lost.length > 0) {
    const room = small(t.roomOf(lost[0]!) ?? detectorName(t, lost[0]!));
    return { ...base, tone: "mute", title: "Not sure", lines: lost.length > 1 ? [`${lost.length} detectors do not answer`, `${lost.length} do not answer`] : [`The ${room} detector does not answer`, "One does not answer", "No answer"] };
  }
  const openings = [...doors, ...windows];
  // It never calls a house quiet that nothing told it of.
  const heard = [...openings, ...motion, ...watch];
  if (heard.length > 0 && heard.every(isGone)) return { ...base, tone: "mute", title: "Not sure", lines: [heard.length === 1 ? NO_ANSWER : `${heard.length} do not answer`] };
  const open = openings.filter((one) => OPEN.has(one.state ?? ""));
  const quiet = openings.filter(isGone).length;
  const silent = quiet > 0 ? [`${quiet} ${quiet === 1 ? "does" : "do"} not answer`] : [];
  if (open.length > 0) {
    const newest = Math.max(...open.map(at).filter(Number.isFinite));
    return { ...base, tone: "open", title: open.length === 1 ? `${t.nameOf(open[0]!)} is open` : `${open.length} are open`, lines: silent.length > 0 ? silent : Number.isFinite(newest) && newest >= midnight ? [`Since ${clockWords(new Date(newest))}`] : [] };
  }
  const latest = Math.max(...openings.filter((one) => !isGone(one)).map(at).filter(Number.isFinite));
  // With no door or window it never says that nothing opened.
  const lines = silent.length > 0 ? silent : openings.length === 0 ? [] : Number.isFinite(latest) && latest >= midnight ? nothingSince(clockWords(new Date(latest))) : ["Nothing opened today"];
  return { ...base, tone: "good", title: "All quiet", lines };
}
const LINE = { good: "#8ff0c0", open: "#8ff0c0", bad: "#ffd9d2", mute: "#c3c8d1" } as const;

export const allquiet: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const g = pen();
  const s = calmOf(t);
  const [w0, h0, low] = [b.w, b.h, b.low];
  const px = w0 - (w ? 20 : 28);
  const title = [s.title, ...(s.short === undefined ? [] : [s.short[0]])];
  const said = low ? firstFit(px - (w0 > 240 ? 60 : 0), w ? 13 : 14.5, ...title) : s.title;
  const base = low ? h0 * 0.62 : h0 - (w ? 12 : 16);
  const flat = w && !low && h0 < 84;
  const amp = low ? h0 * 0.42 : flat ? 9 : w ? 16 : 20;
  const rx = w0 - (w ? 16 : 24);
  const x0 = low ? Math.max(w ? 84 : 92, wordsWidth(said, w ? 13 : 14.5) + (w ? 20 : 28)) : 0;
  const at = (h: number) => x0 + (h / Math.max(0.5, s.hour)) * (rx - x0);
  const q = low ? 1.3 : w ? 2 : 3;
  const pulse = (u: number, a: number) => (u < -3 || u > 2.4 ? 0 : u < -1 ? -(u + 3) * (u + 1) * 0.14 * a : u < 0 ? a * (u + 1) : u < 1 ? a * (1 - u * 1.24) : -0.24 * a * (1 - (u - 1) / 1.4));
  // In danger it beats fast at its end.
  const jumps = s.tone === "bad" ? [...s.jumps.filter(([h]) => h < s.hour * (low ? 0.55 : 0.88)), ...[2, 3, 4, 5, 6].map((i) => [s.hour - i * (low ? 1.7 : 0.62) * (s.hour / 21.68), 1] as const)] : s.jumps;
  let d = "";
  if (rx - x0 > 24) {
    let rests = false;
    for (let x = x0; x <= rx; x += 0.5) {
      let up = 0;
      let down = 0;
      for (const [h, a] of jumps) {
        const v = pulse((x - at(h)) / q, a);
        if (v > 0) up = Math.max(up, v);
        else down = Math.min(down, v);
      }
      const y = f1(base - amp * (up > 0.02 ? up : down));
      // A flat stretch is one line.
      const next = x + 0.5 > rx || jumps.some(([h, a]) => pulse((x + 0.5 - at(h)) / q, a) !== 0);
      const rested = rests;
      rests = up === 0 && down === 0;
      if (!rests || !rested || next) d += `${d === "" ? "M" : "L"}${f1(x)} ${y}`;
    }
  }
  const c = LINE[s.tone];
  const picture = d === "" ? nothing : drawing(b, `<defs>${lg(g("l"), [[0, c, 0.18], [0.5, c, 0.55], [1, c, 1]], `gradientUnits="userSpaceOnUse" x1="${f1(x0)}" y1="0" x2="${f1(rx)}" y2="0"`)}</defs><path d="${d}" fill="none" stroke="url(#${g("l")})" stroke-width="${w ? 1.8 : 2.4}" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${f1(rx)}" cy="${f1(base)}" r="${w ? 7 : 11}" fill="${s.tone === "open" ? "#ffb340" : c}" opacity=".45"/><circle cx="${f1(rx)}" cy="${f1(base)}" r="${w ? 3.4 : 4.8}" fill="${s.tone === "open" ? "#ffb340" : "#fff"}"/>`);
  const look = s.tone === "bad" ? "bad" : s.tone === "mute" ? "mute" : "";
  if (low) return { cls: `sf ${look}`.trim(), body: html`${picture}<div class="pad r">${two(w, said, "", px)}</div>` };
  const big = s.tone !== "bad" && s.tone !== "open" && w0 >= (w ? 150 : 300);
  const most = big ? (flat ? 26 : w ? 33 : 44) : w ? 20 : 25;
  const full = s.short === undefined || firstFit(px, w ? 14 : 17, ...title) === s.title;
  const shown = full ? wholeWords(s.title, px, w ? 12 : 14) : s.short![0];
  const lines = full ? (w ? s.lines.slice(-1) : s.lines) : [s.short![1]];
  const under = lines.length === 0 ? "" : firstFit(px, 11, ...lines);
  return {
    cls: `sf ${look}`.trim(),
    body: html`${picture}<div class="pad" style=${w ? "padding-top:7px" : ""}><div class=${big ? "big" : "val"} style=${`line-height:1.08;font-size:${sizeFor(shown, px, most, 11)}px`}>${shown}</div>${under === "" ? nothing : html`<div class="sub" style=${`margin-top:${w ? 1 : 3}px;color:#ffffffd0;font-size:${sizeFor(under, px, w ? 11.5 : 12.5)}px`}>${under}</div>`}</div>`,
  };
};
export function allquietPlain(t: LiveDraw): LivePlain {
  const s = calmOf(t);
  // The look's own name would say All quiet under an alarm.
  const name = t.own ?? (s.tone === "good" ? t.name : "House");
  return { kind: { is: "words" }, icon: t.icon, name, value: s.title, unit: "", line: s.lines[0] ?? "", tone: s.tone === "mute" ? "rest" : s.tone, buttons: [], isGone: false };
}

export const SAFETY_HOUSE_STYLES = `
.k-cockpit{background:linear-gradient(160deg,#3b3e46,#1e2025)!important}.k-cockpit .gd{position:absolute;display:grid;gap:3px;padding:3px;background:#0a0b0d;border-radius:14px;box-shadow:inset 0 2px 6px #000,0 1px 0 #ffffff24}.wx .k-cockpit .gd{border-radius:11px;gap:2px}.k-cockpit .gd>div{border-radius:6px;display:grid;place-items:center;align-content:center;gap:4px;min-width:0;background:linear-gradient(#24262c,#191a1f);color:#ffffff85;font-size:13px;font-weight:600;white-space:nowrap;box-shadow:inset 0 1px 0 #ffffff14}.wx .k-cockpit .gd>div{font-size:12px;gap:2px}.k-cockpit .gd>div:first-child{border-top-left-radius:11px}
.k-cockpit .gd>.r{background:radial-gradient(120% 130% at 50% 40%,#dc3029,#c4131f 70%);color:#fff;box-shadow:0 0 14px #ff3b30a0,inset 0 1px 0 #ffffff80}.k-cockpit .gd>.a{background:radial-gradient(120% 130% at 50% 40%,#ffd98a,#f39a12 72%);color:#2b1700;box-shadow:0 0 14px #ffa01f80,inset 0 1px 0 #ffffffa0}.k-cockpit .gd>.no{background:repeating-linear-gradient(135deg,#2c2f36 0 5px,#1b1c21 5px 10px);color:#ffffffb0}.k-cockpit .gd>.ts{color:#fff;background:linear-gradient(#565b66,#393c44)}
.k-bellboard{background:linear-gradient(#2a3040,#161a24)!important}.k-bellboard .c{position:absolute;top:0;bottom:0;text-align:center}.k-bellboard .pl{position:absolute;left:3px;right:3px;border-radius:5px;background:linear-gradient(#fbf7ea,#ddd5c0);color:#2a2620;display:grid;place-items:center;box-shadow:0 1px 3px #0009,inset 0 0 0 1px #0000001f}.k-bellboard .pl.d{background:linear-gradient(#b9b3a4,#9c9687)}.k-bellboard .sub{position:absolute;left:0;right:0}
.k-allquiet{background:linear-gradient(160deg,#23423c,#142724)!important}.k-allquiet.bad{background:linear-gradient(160deg,#ee4c3c,#96101d)!important}.k-allquiet.mute{background:linear-gradient(160deg,#4a4d55,#25272c)!important}.k-allquiet.mute .art{opacity:.45;filter:saturate(0)}.k-allquiet .big{letter-spacing:-.045em;font-weight:500}.k-allquiet .pad.r>.nm{text-shadow:none}`;
