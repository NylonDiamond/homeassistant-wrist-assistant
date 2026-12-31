// The stills of the whole house: the warning lights and the bell of each room.
// The mock's drawings are "sa3warn" and "sa3bells" in tiles/safety.js.

import { type TemplateResult, html, nothing } from "lit";
import type { LiveEntity } from "../../live-tiles.js";
import { changedAt, clockWords, wordsOf } from "../art.js";
import type { LivePlain } from "../dress/plain.js";
import { firstFit, sizeFor, wholeWords } from "../fit.js";
import { type LiveDraw, type LiveStill, isGone, numberOf } from "../kit.js";
import { ppmOf } from "./safety-air.js";
import { NO_ANSWER, cls, drawing, f1, lg, moves, pen, rg, two } from "./safety-kit.js";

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

export const SAFETY_HOUSE_STYLES = `
.k-cockpit{background:linear-gradient(160deg,#3b3e46,#1e2025)!important}.k-cockpit .gd{position:absolute;display:grid;gap:3px;padding:3px;background:#0a0b0d;border-radius:14px;box-shadow:inset 0 2px 6px #000,0 1px 0 #ffffff24}.wx .k-cockpit .gd{border-radius:11px;gap:2px}.k-cockpit .gd>div{border-radius:6px;display:grid;place-items:center;align-content:center;gap:4px;min-width:0;background:linear-gradient(#24262c,#191a1f);color:#ffffff85;font-size:13px;font-weight:600;white-space:nowrap;box-shadow:inset 0 1px 0 #ffffff14}.wx .k-cockpit .gd>div{font-size:12px;gap:2px}.k-cockpit .gd>div:first-child{border-top-left-radius:11px}
.k-cockpit .gd>.r{background:radial-gradient(120% 130% at 50% 40%,#dc3029,#c4131f 70%);color:#fff;box-shadow:0 0 14px #ff3b30a0,inset 0 1px 0 #ffffff80}.k-cockpit .gd>.a{background:radial-gradient(120% 130% at 50% 40%,#ffd98a,#f39a12 72%);color:#2b1700;box-shadow:0 0 14px #ffa01f80,inset 0 1px 0 #ffffffa0}.k-cockpit .gd>.no{background:repeating-linear-gradient(135deg,#2c2f36 0 5px,#1b1c21 5px 10px);color:#ffffffb0}.k-cockpit .gd>.ts{color:#fff;background:linear-gradient(#565b66,#393c44)}
.k-bellboard{background:linear-gradient(#2a3040,#161a24)!important}.k-bellboard .c{position:absolute;top:0;bottom:0;text-align:center}.k-bellboard .pl{position:absolute;left:3px;right:3px;border-radius:5px;background:linear-gradient(#fbf7ea,#ddd5c0);color:#2a2620;display:grid;place-items:center;box-shadow:0 1px 3px #0009,inset 0 0 0 1px #0000001f}.k-bellboard .pl.d{background:linear-gradient(#b9b3a4,#9c9687)}.k-bellboard .sub{position:absolute;left:0;right:0}`;
