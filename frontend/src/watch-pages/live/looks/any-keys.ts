// The stills of what is flipped one by one: levers on brass, the eclipse, the
// knife switch, the lit sign, lit words and the joystick (20A, C, D, I, J, P).

import { type TemplateResult, html, nothing } from "lit";
import type { LiveEntity } from "../../live-tiles.js";
import { tileKind } from "../../model.js";
import { type LiveDraw, type LiveStill, artId, clamp } from "../kit.js";
import { lampOf } from "../room.js";
import { isOffline, line, lines, partName, widthOf } from "../switch-parts.js";
import {
  type Stop, R, across, changedAt, colorOf, down, drawing, goneWords, iconOf, isOn, moment, name, opensHouse, polar, round, sampleName, sub, subSize,
} from "./any-kit.js";

export interface Key { name: string; on: boolean; gone: boolean; icon: string; color: string }
const sample = (called: string, on: boolean, icon = "power", color = colorOf(icon)): Key => ({ name: called, on, gone: false, icon, color });
function keyOf(t: LiveDraw, one: LiveEntity, called = partName(t, one)): Key {
  const icon = iconOf(one);
  return { name: called, on: isOn(one), gone: isOffline(one), icon, color: colorOf(icon) };
}

/** Each thing once, and none that opens the house unless a person picked it. */
function thingsOf(t: LiveDraw, role: string): LiveEntity[] {
  const seen = new Set<string>();
  return t.role(role).filter((one) => !seen.has(one.entity_id) && seen.add(one.entity_id) && (t.picked(role) || !opensHouse(t, one)));
}

// ── a brass switch ───────────────────────────────────────────────────────

/** A lever on its round plate: up, down, or in the middle when it does not
 * answer. */
const dolly = (u: string, x: number, y: number, k: number, on: boolean | undefined): string => `<g transform="translate(${R(x)} ${R(y)}) scale(${k.toFixed(3)})"><circle r="35" cy="2.5" fill="#2a1a06" opacity=".5"/><circle r="34" fill="url(#${u}Rim)"/><circle r="34" fill="none" stroke="#5a3f16" stroke-width="3.2" stroke-dasharray="1.5 1.47" opacity=".55"/><circle r="29.5" fill="url(#${u}Dome)"/><circle r="29.5" fill="none" stroke="#fff3cf" stroke-opacity=".5" stroke-width=".8"/><rect x="-6.5" y="-17" width="13" height="34" rx="6.5" fill="#1c1105"/><rect x="-6.5" y="-17" width="13" height="34" rx="6.5" fill="none" stroke="#f3dca0" stroke-opacity=".55" stroke-width=".8"/>
<ellipse cx="2" cy="${4 + (on === undefined ? 4 : on ? -11 : 22)}" rx="11" ry="14" fill="#1f1204" opacity=".42"/><path d="M-4.6 0L-7.6 -22H7.6L4.6 0Q0 4 -4.6 0z" fill="url(#${u}Stick)" transform="scale(1 ${on === undefined ? 0.05 : on ? 1 : -1})"/><g transform="translate(0 ${on === undefined ? 0 : on ? -24 : 24})"><circle r="10.5" fill="url(#${u}Tip)"/><ellipse cx="-2.6" cy="-4" rx="3.8" ry="2.5" fill="#fffbe8" opacity=".9"/></g></g>`;
const BRASS = (u: string): string => `<defs>${down(`${u}Rim`, "#fbe9b4", "#b18a43", "#6b4c1c")}${round(`${u}Dome`, 0.38, 0.26, 0.85, [0, "#fff2c4"], [0.35, "#dcb866"], [0.8, "#97713a"], [1, "#6d4e20"])}${across(`${u}Stick`, [0, "#7d5a25"], [0.35, "#ffeebb"], [0.7, "#b98f45"], [1, "#5e4118"])}${round(`${u}Tip`, 0.36, 0.3, 0.8, [0, "#fff8dc"], [0.4, "#e3bf6d"], [1, "#7a5723"])}${down(`${u}Screw`, "#e9cf8c", "#8a6630")}${round(`${u}Jw`, 0.42, 0.36, 0.7, [0, "#fff6cf"], [0.4, "#ffb52e"], [1, "#f0640c"])}${round(`${u}Gl`, 0.5, 0.5, 0.5, [0, "#ffd36a", 0.85], [0.35, "#ffbe45", 0.4], [1, "#ffb52e", 0])}</defs>`;
const jewel = (u: string, x: number, y: number, r: number, on: boolean): string => `${on ? `<circle cx="${R(x)}" cy="${R(y)}" r="${R(r * 3.4)}" fill="url(#${u}Gl)"/>` : ""}<circle cx="${R(x)}" cy="${R(y + 0.6)}" r="${R(r + 1.8)}" fill="#3a2609"/><circle cx="${R(x)}" cy="${R(y)}" r="${R(r + 1.4)}" fill="url(#${u}Screw)"/><circle cx="${R(x)}" cy="${R(y)}" r="${R(r)}" fill="${on ? `url(#${u}Jw)` : "#3b1408"}"/><ellipse cx="${R(x - r * 0.3)}" cy="${R(y - r * 0.4)}" rx="${R(r * 0.35)}" ry="${R(r * 0.22)}" fill="#fff" opacity="${on ? 0.95 : 0.35}"/>`;
const screw = (u: string, x: number, y: number, turn: number, r = 5): string => `<g transform="translate(${R(x)} ${R(y)}) rotate(${turn})"><circle r="${r}" cy=".7" fill="#3a2609" opacity=".6"/><circle r="${r}" fill="url(#${u}Screw)"/><path d="M${-r * 0.75} 0H${r * 0.75}" stroke="#3f2a0b" stroke-width="1.5"/></g>`;

/** How many levers a plate has room for. */
export const leversIn = (watch: boolean, cols: number): number => (watch ? (cols >= 12 ? 3 : 1) : clamp(Math.floor(cols / 2.5), 1, 4));

export const brassplate: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const most = leversIn(w, b.cols);
  const own = t.entity;
  const keys: Key[] = t.sample
    ? most === 1 ? [sample(sampleName(t, "Patio"), true)] : [sample(sampleName(t, "Tree"), true), sample("Fan", false), sample("Coffee", true)].slice(0, most)
    : [...(own === undefined ? [] : [keyOf(t, own, t.name)]), ...thingsOf(t, "more").filter((one) => one.entity_id !== own?.entity_id).map((one) => keyOf(t, one))].slice(0, most);
  const n = Math.max(1, keys.length);
  const u = b.w / n;
  const foot = w ? 26 : 36;
  const cy = (b.h - foot) / 2 + (w ? 3 : n > 1 ? 0 : 1);
  const k = Math.min((u - (w ? 10 : 14)) / 70, (b.h - foot - (n > 1 ? (w ? 8 : 27) : w ? 12 : 44)) / 70, 1.35);
  const lit = keys.some((one) => one.on);
  const id = artId("brass");
  const screws = w ? "" : n < 2 ? screw(id, b.w / 2, 14, 28) : screw(id, 13, 13, 20, 4) + screw(id, b.w - 13, 13, -35, 4);
  return {
    body: html`${drawing(b, BRASS(id) + screws + keys.map((one, i) => dolly(id, u * (i + 0.5), cy, k, one.gone ? undefined : one.on) + (w ? "" : jewel(id, u * (i + 0.5), b.h - foot - (n > 1 ? 6 : 7), 4, one.on))).join(""))}
      ${lit ? nothing : html`<div class="sh"></div>`}${keys.map((one, i) => html`<div class="cl" style=${`left:${R(u * i)}px;width:${R(u)}px`}>${name(t, one.name, u - (n > 1 ? 8 : w ? 12 : 18), lit ? `opacity:${one.on ? 1 : 0.68}` : `color:#f7e6bb;text-shadow:0 1px 2px #1a1003${one.gone ? ";opacity:.68" : ""}`)}</div>`)}`,
  };
};

// ── an eclipse ───────────────────────────────────────────────────────────

/** How far the moon has moved, in the sun's radii, so that exactly this part of
 * the sun shows: 0 covers it, 2 is beside it. */
export function moonAt(share: number): number {
  let near = 0;
  let far = 2;
  for (let i = 0; i < 18; i++) {
    const x = (near + far) / 2;
    const shown = 1 - (2 * Math.acos(x / 2) - (x / 2) * Math.sqrt(4 - x * x)) / Math.PI;
    if (shown < share) near = x;
    else far = x;
  }
  return near;
}

export const eclipse: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const lamp = lampOf(t.entity);
  const s = t.sample ? { on: true, gone: false, dims: true, v: 55 } : { on: lamp.on, gone: lamp.gone, dims: lamp.slides, v: lamp.v };
  const called = t.sample ? sampleName(t, "Reading") : t.name;
  const low = b.h < (w ? 62 : 100);
  const lit = s.on && !s.gone ? (s.dims ? s.v / 100 : 1) : 0;
  const r = low ? b.h * 0.29 : Math.min(b.w * 0.3, (b.h - (w ? 36 : 54)) * (w && b.h < 85 ? 0.34 : 0.38));
  const cx = low ? b.h * 0.52 : b.w / 2;
  const cy = low ? b.h / 2 : (b.h - (w ? 34 : 50)) / 2 + (w ? 2 : 4);
  const away = lit >= 1 ? r * 3.4 : moonAt(lit) * r;
  const word = s.gone ? goneWords(t.entity) : lit === 0 ? "Off" : s.dims ? `${Math.round(s.v)}%` : "On";
  const u = artId("sun");
  const at = `cx="${R(cx)}" cy="${R(cy)}"`;
  const stars = [[0.12, 0.1], [0.84, 0.08], [0.9, 0.42], [0.08, 0.5], [0.7, 0.6], [0.27, 0.05]].filter((_, i) => !low || i !== 4).map(([x, y], i) => `<circle cx="${R(b.w * x!)}" cy="${R(b.h * y!)}" r="${i % 2 === 1 ? 0.8 : 1.2}" fill="#fff" opacity="${i % 2 === 1 ? 0.5 : 0.8}"/>`).join("");
  const corona = `${stars}<circle ${at} r="${R(r * 2.15)}" fill="url(#${u}Cor)"/>${[[-24, 2.7, 0.62], [38, 2.25, 0.5], [96, 1.9, 0.42]].map(([turn, x, y]) => `<ellipse ${at} rx="${R(r * x!)}" ry="${R(r * y!)}" fill="url(#${u}Str)" transform="rotate(${turn} ${R(cx)} ${R(cy)})"/>`).join("")}`;
  const moon = `<g clip-path="url(#${u}C)"><g transform="translate(${R(-away * 0.94)} ${R(-away * 0.34)})"><circle ${at} r="${R(r * 0.985)}" fill="url(#${u}Moon)"/>${[[-0.3, -0.25, 0.2], [0.25, 0.1, 0.28], [-0.15, 0.42, 0.13], [0.38, -0.42, 0.1]].map(([x, y, z]) => `<circle cx="${R(cx + x! * r)}" cy="${R(cy + y! * r)}" r="${R(z! * r)}" fill="#fff" opacity=".045"/>`).join("")}</g></g>`;
  const defs = `<defs>${round(`${u}Glow`, 0.5, 0.5, 0.5, [0, "#ffe2a0", 1], [0.44, "#ffd08a", 0.75], [0.62, "#ffab66", 0.3], [1, "#ff8d4a", 0])}${round(`${u}Cor`, 0.5, 0.5, 0.5, [0, "#fff", 1], [0.44, "#fff6e0", 1], [0.5, "#ffe9c4", 0.62], [0.66, "#cfd4ff", 0.2], [1, "#8f9cff", 0])}${round(`${u}Str`, 0.5, 0.5, 0.5, [0, "#fff", 0.6], [0.45, "#e4e6ff", 0.3], [1, "#cfd4ff", 0])}${round(`${u}Sun`, 0.42, 0.36, 0.75, [0, "#fffdf0"], [0.5, "#ffe7a6"], [1, "#ffc05e"])}${round(`${u}Moon`, 0.35, 0.3, 0.9, [0, "#2a2e44"], [0.7, "#121524"], [1, "#090b15"])}<clipPath id="${u}C"><circle ${at} r="${R(r * (lit > 0 ? 1 : 1.3))}"/></clipPath></defs>`;
  const px = low ? b.w - b.h * 1.05 - (w ? 11 : 15) : b.w - (w ? 16 : 24);
  const words = html`${name(t, called, px, "text-shadow:0 1px 3px #0007")}${sub(t, word, px, "ink", "color:#ffffffd0")}`;
  return {
    cls: s.gone ? "na" : lit > 0 ? "on" : "",
    body: html`${lit > 0 ? html`<div class="day" style=${`opacity:${(0.15 + lit * 0.85).toFixed(2)}`}></div>` : nothing}${drawing(b, `${defs}${lit > 0 ? `<circle ${at} r="${R(r * 2.2)}" fill="url(#${u}Glow)" opacity="${(0.45 + lit * 0.55).toFixed(2)}"/>` : corona}<circle ${at} r="${R(r)}" fill="url(#${u}Sun)"/>${lit >= 1 ? "" : moon}`)}
      ${low ? html`<div class="lw" style=${`left:${R(b.h * 1.05)}px`}>${words}</div>` : html`<div class="pad" style=${`padding-left:${w ? 8 : 12}px;padding-right:${w ? 8 : 12}px`}><div class="end cen">${words}</div></div>`}`,
  };
};

// ── a lever with two copper blades ───────────────────────────────────────

export const knifeswitch: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const gone = !t.sample && isOffline(t.entity);
  const on = t.sample || isOn(t.entity);
  const called = t.sample ? sampleName(t, "Workshop") : t.name;
  const cx = b.w / 2;
  const foot = w ? 24 : 48;
  const p0 = w ? 7 : 11;
  const ph = b.h - foot - p0 - (w ? 2 : 4);
  const hy = p0 + ph / 2;
  const hh = w ? 12 : 17;
  const long = ph / 2 - hh / 2 - (w ? 4 : 7);
  const jaws = long * (w ? 0.56 : 0.62);
  const gx = Math.min(b.w * 0.17, w ? 17 : 22);
  const bw = w ? 6 : 8;
  const ty = hy + (on ? -long : long);
  const u = artId("lever");
  const jaw = (x: number, y: number, slit: boolean, h = w ? 13 : 18) => `<g transform="translate(${R(x)} ${R(y)})"><rect x="${-bw * 1.5}" y="${-h / 2 + 1.5}" width="${bw * 3}" height="${h}" rx="3" fill="#050607" opacity=".6"/><rect x="${-bw * 1.3}" y="${-h / 2}" width="${bw * 2.6}" height="${h}" rx="2.5" fill="url(#${u}Cu)"/>${slit ? `<path d="M0 ${-h / 2}v${h}" stroke="#1b0d06" stroke-width="${bw * 0.9}"/><path d="M${-bw * 0.45} ${-h / 2}v${h}M${bw * 0.45} ${-h / 2}v${h}" stroke="#ffd9bf" stroke-opacity=".5" stroke-width=".7"/>` : ""}</g>`;
  const blade = (x: number) => `<path d="M${R(x - bw / 2)} ${R(hy)}V${R(ty)}h${bw}V${R(hy)}z" fill="url(#${u}Bl)"/>`;
  const pin = (x: number) => `<circle cx="${R(x)}" cy="${R(hy)}" r="${R(bw * 0.62)}" fill="#f0b391" stroke="#5b2a14" stroke-width="1"/><path d="M${R(x - bw * 0.36)} ${R(hy + bw * 0.2)}L${R(x + bw * 0.36)} ${R(hy - bw * 0.2)}" stroke="#5b2a14" stroke-width="1.2"/>`;
  const hw = gx * 2 + bw * 4;
  const copper: readonly Stop[] = [[0, "#8d4a2c"], [0.3, "#f3b896"], [0.6, "#c97a53"], [1, "#7a3b20"]];
  const markup = `<defs>${across(`${u}Cu`, ...copper)}${across(`${u}Bl`, [0, "#a65c38"], [0.4, "#ffd2b4"], [1, "#94492a"])}${down(`${u}H`, "#ff7460", "#d22f26", "#86150f")}${down(`${u}B`, "#101215", "#1d2024")}${round(`${u}G`, 0.5, 0.5, 0.5, [0, "#ff9a5c", 0.6], [1, "#ff9a5c", 0])}</defs><rect x="${p0}" y="${p0}" width="${R(b.w - 2 * p0)}" height="${R(ph)}" rx="${w ? 10 : 13}" fill="url(#${u}B)" stroke="#ffffff17"/>${[-1, 1].map((q) => `${on && !gone ? `<circle cx="${R(cx + q * gx)}" cy="${R(hy - jaws)}" r="${w ? 17 : 26}" fill="url(#${u}G)"/>` : ""}${jaw(cx + q * gx, hy - jaws, true)}${jaw(cx + q * gx, hy, false)}`).join("")}${blade(cx - gx)}${blade(cx + gx)}${pin(cx - gx)}${pin(cx + gx)}<rect x="${R(cx - hw / 2)}" y="${R(ty - hh / 2 + 1.8)}" width="${R(hw)}" height="${hh}" rx="${hh / 2}" fill="#000" opacity=".45"/><rect x="${R(cx - hw / 2)}" y="${R(ty - hh / 2)}" width="${R(hw)}" height="${hh}" rx="${hh / 2}" fill="url(#${u}H)"/><rect x="${R(cx - hw / 2 + hh * 0.4)}" y="${R(ty - hh * 0.34)}" width="${R(hw - hh * 0.8)}" height="${R(hh * 0.17)}" rx="1.5" fill="#fff" opacity=".6"/>`;
  // The empty half says which way it goes.
  const hint = gone ? nothing : on
    ? html`<div class="go" style=${`top:${R(hy + (w ? 8 : 12))}px;height:${R(ph / 2 - (w ? 8 : 12))}px`}>${w ? t.symbol("chevron.down", 9) : nothing}<span>Pull</span>${w ? nothing : t.symbol("chevron.down", 12)}</div>`
    : html`<div class="go" style=${`top:${R(p0 + 1)}px;height:${R(ph / 2 - jaws - (w ? 6 : 9))}px`}>${t.symbol("chevron.up", w ? 10 : 13)}</div>`;
  const px = b.w - (w ? 12 : 18);
  return {
    cls: gone ? "na" : on ? "on" : "",
    body: html`${drawing(b, markup)}${hint}<div class="pad" style=${`padding-left:${px === b.w - 12 ? 6 : 9}px;padding-right:${w ? 6 : 9}px`}><div class="end cen">${name(t, called, px)}${w ? nothing : sub(t, gone ? goneWords(t.entity) : on ? "On" : "Off", px, "sta")}</div></div>`,
  };
};

// ── a lit sign ───────────────────────────────────────────────────────────

/** What a sensor says while it is off, in Home Assistant's own words. */
const CALM: Readonly<Record<string, string>> = {
  door: "Closed", garage_door: "Closed", window: "Closed", opening: "Closed", moisture: "Dry", lock: "Locked", motion: "Clear", occupancy: "Clear", presence: "Away", smoke: "Clear", gas: "Clear",
  carbon_monoxide: "Clear", sound: "Clear", vibration: "Clear", tamper: "Clear", problem: "OK", safety: "Safe", battery: "Normal", cold: "Normal", heat: "Normal", light: "No light", plug: "Unplugged",
  connectivity: "Disconnected", running: "Not running", battery_charging: "Not charging", moving: "Not moving", update: "Up to date",
};
export function signOff(one: LiveEntity | undefined): string {
  const kind = tileKind(one?.entity_id ?? "");
  return kind === "calendar" ? "No event" : (kind === "binary_sensor" ? CALM[String(one?.attributes?.device_class ?? "")] : undefined) ?? "Off";
}

export const litsign: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const gone = !t.sample && (isOffline(t.entity) || t.entity?.state === "unknown");
  const on = t.sample || isOn(t.entity);
  const given = t.option("words");
  const said = (typeof given === "string" && given.trim() !== "" ? given.trim() : t.sample ? "On air" : t.name).toLocaleUpperCase();
  const foot = b.h > (w ? 50 : 70);
  // Wide apart: every letter has a sixth of its height more.
  const wide = (words: string) => widthOf(words, 1.02) + 0.17 * (words.length + 1);
  const room = b.w - (w ? 20 : 34);
  const most = b.h * 0.42;
  // Two lines where one would be small, and never a part of a word.
  const parts = said.split(/\s+/);
  const halves = parts.slice(1).map((_, i) => [parts.slice(0, i + 1).join(" "), parts.slice(i + 1).join(" ")]);
  const both = (two: readonly string[]) => Math.min(most * 0.62, room / Math.max(...two.map(wide)));
  const two = halves.reduce<string[] | undefined>((best, one) => (best === undefined || both(one) > both(best) ? one : best), undefined);
  const one = Math.min(most, room / wide(said));
  const rows = two !== undefined && both(two) > one * 1.15 ? two : [said];
  const size = rows.length === 1 ? one : both(rows);
  const since = t.sample ? undefined : changedAt(t.entity);
  const under = gone ? goneWords(t.entity) : !on ? signOff(t.entity) : t.sample ? "Since 9:12 PM" : since === undefined ? "On" : `Since ${moment(since)}`;
  return {
    cls: gone ? "na" : on ? "on" : "",
    body: html`<div class="gl"><div class="lt"></div><div class="tu"></div></div><div class="tx" style=${`font-size:${size.toFixed(1)}px;${foot ? `bottom:${w ? 19 : 25}px` : ""}`}>${rows.map((row) => html`<span>${row}</span>`)}</div>${foot ? sub(t, under, b.w - (w ? 20 : 34), "ft") : nothing}`,
  };
};

// ── only names ───────────────────────────────────────────────────────────

const NAMES: readonly (readonly [string, boolean])[] = [["Coffee", true], ["Heater", false], ["Tree", true], ["Fountain", false], ["Patio", true], ["Iron", false], ["Speakers", true], ["Fan", false], ["Router", true]];

/** The names in rows, each whole. Where they do not all fit the last place says
 * how many more there are. */
export function wordRows<T extends { name: string }>(all: readonly T[], room: number, rows: number, wide: (words: string) => number): { rows: T[][]; more: number } {
  const laid = (list: readonly T[], tail: string | undefined) => {
    const out: T[][] = [[]];
    let left = room;
    for (const one of [...list, ...(tail === undefined ? [] : [{ name: tail } as T])]) {
      const px = Math.min(room, wide(one.name));
      if (px > left && out.at(-1)!.length > 0) { out.push([]); left = room; }
      out.at(-1)!.push(one);
      left -= px;
    }
    return out;
  };
  for (let count = all.length; count >= 0; count--) {
    const more = all.length - count;
    const out = laid(all.slice(0, count), more === 0 ? undefined : `+${more}`);
    if (out.length <= rows) return { rows: out, more };
  }
  return { rows: [], more: all.length };
}

export const litwords: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const all: Pick<Key, "name" | "on">[] = t.sample ? NAMES.map(([called, on]) => ({ name: called, on })) : thingsOf(t, "keys").map((one) => keyOf(t, one));
  if (all.length === 0) return { cls: "clear", body: html`<div class="fl" style="justify-content:center"><p><b>No names yet</b></p></div>` };
  const size = w ? 20 : 28;
  const high = w ? 35 : 42;
  const rows = Math.max(1, Math.round(b.h / high));
  // Set tight, with a little room at both sides.
  const wide = (words: string) => widthOf(words, size) - (w ? 0.045 : 0.035) * size * words.length + (w ? 6 : 8);
  const laid = wordRows(all, b.w, rows, wide);
  return {
    cls: "clear",
    body: html`<div class="fl">${laid.rows.map((row) => html`<p style=${`height:${R(Math.min(high, b.h / rows))}px`}>${row.map((one) => {
      const small = Math.min(1, b.w / wide(one.name));
      return html`<b class=${one.on ? "o" : ""} style=${small < 1 ? `font-size:${R(size * small)}px` : ""}>${one.name}</b>`;
    })}</p>`)}</div>`,
  };
};

// ── a joystick ───────────────────────────────────────────────────────────

const PUSHED: readonly Key[] = [sample("Coffee", true, "cup.and.saucer.fill"), sample("Fan", false, "fan.fill"), sample("Heater", false, "flame.fill", "#ff6b4a"), sample("Router", true, "wifi")];

export const arcadestick: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const ways: (string | undefined)[] = t.sample ? ["Bright", "Dim", "Movie", "Music"] : thingsOf(t, "scenes").slice(0, 4).map((one) => partName(t, one));
  const keys = (t.sample ? PUSHED : thingsOf(t, "keys").map((one) => keyOf(t, one))).slice(0, w ? 2 : 4);
  // Without buttons the stick has the whole tile.
  const jw = keys.length === 0 ? b.w : w ? 148 : 204;
  const cx = jw / 2;
  const cy = b.h / 2;
  const g = w ? 21 : 35;
  const r = w ? 15 : 23;
  const u = artId("stick");
  const arrows = [0, 180, 270, 90].map((turn, i) => (ways[i] === undefined ? "" : `<path d="M${polar(cx, cy, g + 1, turn - 9).join(" ")}L${polar(cx, cy, g + 6, turn).join(" ")}L${polar(cx, cy, g + 1, turn + 9).join(" ")}z" fill="#ffffff50"/>`)).join("");
  const markup = `<defs>${round(`${u}B`, 0.36, 0.28, 0.85, [0, "#ffb3a5"], [0.28, "#f4473a"], [0.8, "#b3141a"], [1, "#7a0a12"])}${round(`${u}D`, 0.5, 0.42, 0.6, [0, "#050506"], [0.7, "#1b1c21"], [1, "#3a3d46"])}</defs>${arrows}<circle cx="${R(cx)}" cy="${R(cy)}" r="${g - 2}" fill="url(#${u}D)" stroke="#4a4d57" stroke-width="1.5"/><ellipse cx="${R(cx)}" cy="${R(cy + r * 0.55)}" rx="${r}" ry="${R(r * 0.62)}" fill="#000" opacity=".5"/><circle cx="${R(cx)}" cy="${R(cy)}" r="${r}" fill="url(#${u}B)"/><ellipse cx="${R(cx - r * 0.33)}" cy="${R(cy - r * 0.42)}" rx="${R(r * 0.3)}" ry="${R(r * 0.2)}" fill="#fff" opacity=".85"/>`;
  const side = Math.min(cx - g - 7, 90);
  const over = keys.length === 0 ? 150 : w ? 104 : 128;
  const high = w ? 35 : 41;
  const size = subSize(b);
  const way = (i: number, x: number, y: number, wide: number, tall: number, pad = "", two = false): TemplateResult | typeof nothing => {
    const said = ways[i];
    return said === undefined ? nothing : html`<div class="q" style=${`left:${R(x)}px;top:${R(y)}px;width:${R(wide)}px;height:${tall}px;${pad}`}><div>${(two ? lines : line)(said, wide - 4, { size, cls: "qn" })}</div></div>`;
  };
  const from = jw + (w ? 2 : 4);
  const cols = w ? 1 : keys.length < 3 ? 1 : 2;
  const each = (b.w - from - (w ? 6 : 8)) / cols;
  const z = Math.min(each - (w ? 6 : 8), w ? 36 : 46);
  const rows = Math.ceil(keys.length / cols);
  const tall = rows === 0 ? 0 : (b.h - (w ? 6 : 12)) / Math.max(2, rows);
  const top = rows === 1 ? (b.h - tall) / 2 : w ? 4 : 9;
  return {
    body: html`${drawing(b, markup)}${way(0, cx - over / 2, 0, over, high, `padding-bottom:${w ? 9 : 5}px`)}${way(1, cx - over / 2, b.h - high, over, high, `padding-top:${w ? 9 : 5}px`)}${way(2, cx - g - 7 - side, cy - 20, side, 40, "", true)}${way(3, cx + g + 7, cy - 20, side, 40, "", true)}
      ${keys.map((one, i) => html`<div class=${`ab${one.on ? " o" : ""}`} style=${`--b:${one.color};left:${R(from + (i % cols) * each)}px;width:${R(each)}px;top:${R(top + Math.floor(i / cols) * tall)}px;height:${R(tall)}px`}><u style=${`width:${R(z)}px;height:${R(z)}px`}><i style=${one.gone ? "opacity:.45" : ""}>${t.symbol(one.icon, w ? 14 : 17)}</i></u>${w ? nothing : line(one.name, each - 6, { size: 12.5, style: `margin-top:5px${one.gone ? ";opacity:.6" : ""}` })}</div>`)}`,
  };
};


export const KEYS_STYLES = `
.k-brassplate{background:repeating-linear-gradient(91deg,#ffffff0b 0 1px,#0000000d 1px 2px,transparent 2px 3px),linear-gradient(152deg,#cfae69,#a9843f 42%,#8d6b30 62%,#b7924c)!important;box-shadow:inset 0 0 0 1px #f8e2a866,inset 0 1.5px 0 #fff2c8a0,inset 0 -2px 3px #3a260a80!important}
.k-brassplate .nm{color:#251703;text-shadow:0 1px 0 #ffe9ae80;text-align:center;overflow:visible}.k-brassplate .sh{position:absolute;inset:0;background:#120b02;opacity:.36}.k-brassplate .cl{position:absolute;top:0;bottom:0}.k-brassplate .cl .nm{position:absolute;left:0;right:0;bottom:13px}.wx .k-brassplate .cl .nm{bottom:8px}
.k-eclipse{background:linear-gradient(#0a0d1c,#171a2e)!important}.k-eclipse .day{position:absolute;inset:0;background:linear-gradient(#e9854a,#8f3d3f 58%,#3d2338)}.k-eclipse .lw{position:absolute;top:0;bottom:0;right:0;display:flex;flex-direction:column;justify-content:center}
.k-knifeswitch{background:linear-gradient(150deg,#3b4046,#22252a 60%,#2b2f34)!important}.k-knifeswitch .sta{color:#ffffff90}.k-knifeswitch.on .sta{color:#ffb98c}.k-knifeswitch .go{position:absolute;left:0;right:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:12.5px;font-weight:600;color:#ffffff9c}.wx .k-knifeswitch .go{flex-direction:row;font-size:11.5px;gap:3px}
.k-litsign{background:linear-gradient(#585c65,#2c2e34 12%,#1d1e22 88%,#43464d)!important}.k-litsign .gl{position:absolute;inset:7px;border-radius:15px;overflow:hidden;background:linear-gradient(#3a1512,#260d0c);box-shadow:inset 0 2px 7px #000c,0 0 0 1px #0009}.k-litsign .lt{position:absolute;inset:0;background:radial-gradient(75% 130% at 50% 46%,#ff6a4d,#e8261c 48%,#a50f10);opacity:0}.k-litsign.on .lt{opacity:1}.k-litsign .tu{position:absolute;inset:0;background:linear-gradient(#ffffff30,transparent 34%,transparent 76%,#0000003d)}
.k-litsign .tx{position:absolute;inset:7px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:700;line-height:1.12;white-space:nowrap;letter-spacing:.17em;padding-left:.17em;color:#ffffff66}.k-litsign.on .tx{color:#fff;text-shadow:0 0 14px #ffd9c8b0}.k-litsign .ft{position:absolute;left:0;right:0;bottom:15px;text-align:center;color:#ffffffa0}.k-litsign.on .ft{color:#fff}
.wx .k-litsign .gl{inset:5px;border-radius:11px}.wx .k-litsign .tx{inset:5px}.wx .k-litsign .ft{bottom:10px}
.k-litwords .fl{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:space-between}.k-litwords p{margin:0;display:flex;justify-content:space-between;align-items:center}.k-litwords b{font-size:28px;line-height:1;font-weight:600;letter-spacing:-.035em;white-space:nowrap;padding:0 4px;opacity:.36}.k-litwords b.o{opacity:1}.wx .k-litwords b{font-size:20px;padding:0 3px;letter-spacing:-.045em;opacity:.4}.wx .k-litwords b.o{opacity:1}.solid .k-litwords{color:#000}
.k-arcadestick{background:radial-gradient(130% 120% at 30% 0,#2a2c34,#131418)!important}.k-arcadestick .q{position:absolute;display:grid;place-items:center;text-align:center;font-weight:600;color:#ffffffb8;white-space:nowrap}
.k-arcadestick .ab{position:absolute;text-align:center}.k-arcadestick .ab u{display:block;margin:0 auto;border-radius:50%;background:#08090b;padding:4px;box-shadow:0 1px 0 #ffffff26}.wx .k-arcadestick .ab u{padding:3px}.k-arcadestick .ab i{display:grid;place-items:center;width:100%;height:100%;border-radius:50%;background:radial-gradient(circle at 50% 26%,color-mix(in srgb,var(--b) 22%,#5c5f68),color-mix(in srgb,var(--b) 16%,#2b2d33) 62%,color-mix(in srgb,var(--b) 10%,#101114));box-shadow:inset 0 2px 2px #ffffff30,inset 0 -3px 5px #0006;color:#ffffff96}.k-arcadestick .ab.o i{background:radial-gradient(circle at 50% 30%,color-mix(in srgb,var(--b) 40%,#fff),var(--b) 60%,color-mix(in srgb,var(--b) 72%,#000));color:#fff}`;
