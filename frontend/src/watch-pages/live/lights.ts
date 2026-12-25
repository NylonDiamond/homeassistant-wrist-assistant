// The stills of the other looks of a light: a lamp that glows, a wall dimmer, a
// round one, levels, colors, and every lamp of a room. The mock's drawings are
// in 1-shade-light.js of the second set.

import { html, nothing } from "lit";
import { type LiveEntity, liveHasWord } from "../live-tiles.js";
import { type LiveDraw, type LiveFamily, type LivePicture, type LiveStill, type Rgb, clamp, fillColor, kelvinRgb, rgbCss } from "./kit.js";
import { lampOf } from "./room.js";
import { lookStyles, marksOf, nameAndValue, nameLine, roomName, segments, wholeName, wordsWidth } from "./shades.js";
import { art } from "./words.js";

type Lamp = ReturnType<typeof lampOf>;
const sampleLamp = (v: number, kelvin: number, on = true, color: Rgb = kelvinRgb(kelvin)): Lamp => ({ on, gone: false, v, slides: true, warm: true, kelvin, color });
const lampIn = (t: LiveDraw): Lamp => (t.sample ? sampleLamp(62, 2700) : lampOf(t.entity));
const valueOf = (s: Lamp): string => (s.gone ? "Offline" : !s.on ? "Off" : s.slides ? `${s.v}%` : "On");
const lampCls = (s: Lamp): string => (s.on ? "on" : s.gone ? "gone" : "");

// ── what kind of lamp it is ──────────────────────────────────────────────

/** By the start of its symbol in Home Assistant, then by the words of its name.
 * The app has the same (`LiveLampIcon`). */
const KINDS: readonly (readonly [string, string])[] = [
  ["ceiling-light", "lamp.ceiling.fill"], ["ceiling-fan-light", "lamp.ceiling.fill"], ["chandelier", "chandelier.fill"], ["floor-lamp", "lamp.floor.fill"],
  ["led-strip", "light.strip.2"], ["string-lights", "light.strip.2"], ["light-recessed", "light.recessed.fill"], ["spotlight", "light.recessed.fill"],
  ["track-light", "light.recessed.3.fill"], ["vanity-light", "light.recessed.3.fill"],
  ["desk-lamp", "lamp.desk.fill"], ["lamp", "lamp.table.fill"], ["tree", "tree.fill"], ["pine-tree", "tree.fill"],
];
const NAMES: readonly (readonly [readonly string[], string])[] = [
  [["chandelier"], "chandelier.fill"], [["floor lamp"], "lamp.floor.fill"], [["desk lamp", "desk light"], "lamp.desk.fill"],
  [["table lamp", "bed lamp", "bedside", "bedside lamp", "nightstand", "night stand"], "lamp.table.fill"],
  [["strip", "led strip", "light strip", "string lights"], "light.strip.2"], [["recessed", "downlight", "downlights", "spots", "spotlights"], "light.recessed.fill"],
  [["ceiling", "ceiling light", "pendant"], "lamp.ceiling.fill"],
];

export function lampIcon(entity: LiveEntity | undefined): string | undefined {
  const own = entity?.attributes?.icon;
  if (typeof own === "string" && own.startsWith("mdi:")) return KINDS.find(([start]) => own.slice(4).startsWith(start))?.[1];
  const name = entity?.attributes?.friendly_name;
  return typeof name === "string" ? NAMES.find(([words]) => liveHasWord(name, words))?.[1] : undefined;
}

/** The tile's own symbol, else what its light is, else a bulb. */
const iconOf = (t: LiveDraw, sample: string): string => (t.icon !== t.face.icon ? t.icon : t.sample ? sample : lampIcon(t.entity) ?? "lightbulb.fill");

// ── a lamp that glows ────────────────────────────────────────────────────

const lamp: LiveStill = (t) => {
  const s = lampIn(t);
  const b = t.box;
  const words = nameAndValue(t.name, valueOf(s), b.w - (b.watch ? 20 : 28), b.watch);
  const c = rgbCss(s.color);
  const o = s.on ? 0.25 + (s.v / 100) * 0.75 : 0;
  // A hundred to the width, and in a wide tile to its height: the lamp stands
  // in the middle and stays a lamp.
  const u = Math.min(b.w, b.h * 0.8) / 100;
  const W = b.w / u;
  const H = b.h / u;
  const f = Math.min(H * 0.8, H - ((b.watch ? 9 : 14) + (words.tall ? (b.watch ? 35 : 39) : b.watch ? 17 : 21)) / u);
  const n = (x: number) => x.toFixed(1);
  const foot = s.on ? "#1b1410" : "#55585f";
  const shade = `M39 ${n(f * 0.2125)}h22l9 ${n(f * 0.25)}H30z`;
  const drawn = `<svg class="art" viewBox="${n(50 - W / 2)} 0 ${n(W)} ${n(H)}"><defs><radialGradient id="lp" cx="50" cy="${n(f * 0.375)}" r="${n(H * 0.62)}" gradientUnits="userSpaceOnUse"><stop stop-color="${c}" stop-opacity=".95"/><stop offset=".35" stop-color="${c}" stop-opacity=".42"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><linearGradient id="lpc" x2="0" y2="1"><stop stop-color="${c}" stop-opacity=".75"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs>
<rect x="${n(50 - W / 2)}" width="${n(W)}" height="${n(H)}" fill="url(#lp)" opacity="${o.toFixed(2)}"/><path d="M34 ${n(f * 0.45)}h32l24 ${n(f * 0.55)}H10z" fill="url(#lpc)" opacity="${(o * 0.7).toFixed(2)}"/><ellipse cx="50" cy="${n(f)}" rx="40" ry="5" fill="${c}" opacity="${(o * 0.6).toFixed(2)}"/><path d="M49 ${n(f * 0.425)}h2v${n(f * 0.575)}h-2z" fill="${foot}"/><ellipse cx="50" cy="${n(f)}" rx="10" ry="2.2" fill="${foot}"/><path d="${shade}" fill="${s.on ? c : "#4a4d55"}"/><path d="${shade}" fill="#fff" opacity="${(o * 0.55).toFixed(2)}"/></svg>`;
  return { cls: lampCls(s), body: html`${art(drawn)}<div class="foot"></div><div class="pad"><div class="end">${words.body}</div></div>` };
};

// ── a wall dimmer ────────────────────────────────────────────────────────

const dimmer: LiveStill = (t) => {
  const s = lampIn(t);
  const b = t.box;
  const w = b.watch;
  const pad = w ? 8 : 11;
  const lit = s.on ? Math.max(1, Math.round((s.v / 100) * 8)) : 0;
  const words = nameAndValue(t.name, valueOf(s), b.w - 2 * pad, w);
  return { cls: lampCls(s), vars: `--c:${rgbCss(s.color)}`, body: html`<div class="pad" style=${`padding:${pad}px;gap:${w ? 5 : 8}px`}><div class="bx"><div class=${`led${b.h - 2 * pad - (words.tall ? 36 : 21) < 55 ? " few" : ""}`}>${Array.from({ length: 8 }, (_, i) => html`<i class=${i < lit ? "o" : ""}></i>`)}</div><div class="pd"><div>${t.symbol("plus", w ? 15 : 20)}</div><div>${t.symbol("minus", w ? 15 : 20)}</div></div></div>${words.body}</div>` };
};

// ── small and round ──────────────────────────────────────────────────────

const roundlight: LiveStill = (t) => {
  const s = lampIn(t);
  const b = t.box;
  const w = b.watch;
  const d = Math.max(20, Math.min(b.w, b.h - (w ? 18 : 23)));
  const inner = d - (w ? 8 : 11);
  const size = Math.max(w ? 17 : 24, d * 0.29);
  // A light that does not dim is at 100 while it is on: a whole ring.
  return { cls: `clear ${lampCls(s)}`.trim(), vars: `--c:${rgbCss(s.color)}`, body: html`<div class="ro" style=${`width:${d.toFixed(1)}px;height:${d.toFixed(1)}px;--a:${s.on ? s.v : 0}%`}><div style=${`width:${inner.toFixed(1)}px;height:${inner.toFixed(1)}px`}>${t.symbol(iconOf(t, "lamp.floor.fill"), s.gone ? size * 0.75 : size)}${s.gone ? html`<span class="off">Offline</span>` : nothing}</div></div>${nameLine(t.name, b.w, w, `top:${(d + (w ? 2 : 7)).toFixed(1)}px`)}` };
};

// ── off, low, half, bright, full ─────────────────────────────────────────

/** The levels the tile has room for. The watch has four: the middle one of
 * five is left out. */
export function levelsThatFit<T>(levels: readonly T[], watch: boolean): T[] {
  return watch && levels.length > 4 ? levels.filter((_, i) => i !== Math.floor(levels.length / 2)) : [...levels];
}

/** The level it is at, or nearest to; -1 for none. A light that is on is never
 * at an "Off", however dim, and one that is off is at no other. */
export function levelAt(levels: readonly { value: number }[], v: number): number {
  let best = -1;
  levels.forEach((one, i) => { if ((one.value > 0) === (v > 0) && (best < 0 || Math.abs(one.value - v) < Math.abs(levels[best]!.value - v))) best = i; });
  return best;
}

const lightlevels: LiveStill = (t) => {
  const s = lampIn(t);
  const b = t.box;
  const w = b.watch;
  const levels = levelsThatFit(marksOf(t, "levels"), w);
  const v = s.on ? s.v : 0;
  const at = s.gone ? -1 : levelAt(levels, v);
  const n = Math.max(1, levels.length);
  const tight = b.h < (w ? 70 : 84);
  const side = w ? (tight ? 8 : 10) : 12;
  const row = segments(levels.map((one) => one.name), b.w - 2 * side - (n - 1) * (w ? 5 : 7), w);
  // The "Off" that is lit says it already.
  const line = s.gone || v > 0 || at < 0 ? valueOf(s) : "";
  return { cls: lampCls(s), vars: `--c:${rgbCss(s.color)};--sz:${row.size.toFixed(1)}px`, body: html`<div class="pad" style=${`padding:${tight ? 5 : w ? 9 : 12}px ${side}px`}><div class="row">${nameLine(wholeName(t), b.w - 2 * side - 10 - wordsWidth(line, 12.5), w, "flex:1")}<div class="sub" style="flex:none">${line}</div></div><div class=${`sg end${row.cls}`}>${levels.map((one, i) => html`<div style=${i === at ? "background:#fff;color:#15171b" : one.value > 0 ? `background:color-mix(in srgb,var(--c) ${Math.round(12 + clamp(one.value, 0, 100) * 0.5)}%,#2a2c32)` : ""}>${one.name}</div>`)}</div></div>` };
};

// ── white and seven colors ───────────────────────────────────────────────

/** Each color with its hue; white has none. */
const COLORS: readonly (readonly [name: string, color: string, hue?: number])[] = [
  ["White", "#ffe2b8"], ["Red", "#ff5147", 0], ["Orange", "#ff9238", 28], ["Yellow", "#f7c62f", 48], ["Green", "#3fcf62", 133], ["Aqua", "#2fc4e6", 192], ["Blue", "#4c7bff", 226], ["Purple", "#a35bff", 267], ["Pink", "#ff5cb0", 329],
];
const HUES = [0, 40, 60, 120, 180, 220, 280, 320, 340] as const;
const HUE_TRACK = `linear-gradient(90deg,${HUES.map((h) => `hsl(${h} 90% 62%) ${((h / 340) * 100).toFixed(1)}%`).join(",")})`;

/** The hue of a light that shows a color; undefined for white. */
export function hueOf(entity: LiveEntity | undefined): number | undefined {
  if (!["hs", "rgb", "rgbw", "rgbww", "xy"].includes(String(entity?.attributes?.color_mode ?? ""))) return undefined;
  const hs = entity?.attributes?.hs_color;
  if (Array.isArray(hs) && typeof hs[0] === "number" && typeof hs[1] === "number") return hs[1] < 20 ? undefined : hs[0];
  const [r, g, b] = lampOf(entity).color;
  const top = Math.max(r, g, b);
  const span = top - Math.min(r, g, b);
  if (top === 0 || span / top < 0.2) return undefined;
  const turn = top === r ? ((g - b) / span + 6) % 6 : top === g ? (b - r) / span + 2 : (r - g) / span + 4;
  return turn * 60;
}

/** Which of these colors a hue is: the nearest within 20 degrees, else none. */
export function colorAt(list: readonly (readonly [string, string, number?])[], hue: number | undefined): number {
  if (hue === undefined) return 0;
  const far = list.map(([, , h]) => (h === undefined ? 360 : Math.min(Math.abs(h - hue), 360 - Math.abs(h - hue))));
  const near = Math.min(...far);
  return near <= 20 ? far.indexOf(near) : -1;
}

const lightcolors: LiveStill = (t) => {
  const s = t.sample ? sampleLamp(70, 2700, true, [163, 91, 255]) : lampOf(t.entity);
  const hue = t.sample ? 267 : hueOf(t.entity);
  const b = t.box;
  const w = b.watch;
  const list = w ? COLORS.filter((_, i) => i % 2 === 0) : COLORS.filter((_, i) => i !== 3);
  const at = s.on ? colorAt(list, hue) : -1;
  const value = valueOf(s);
  const icon = w ? 17 : 22;
  // White and a light that is off have no place on the line of colors.
  const place = s.on && hue !== undefined ? html`<i></i>` : nothing;
  return { cls: lampCls(s), vars: `--c:${rgbCss(s.color)}`, body: html`<div class="tint" style=${`opacity:${s.on ? (0.12 + (s.v / 100) * 0.5).toFixed(2) : 0}`}></div><div class="pad" style=${`padding-bottom:${w ? 18 : 27}px`}><div class="row" style=${`gap:${w ? 6 : 9}px`}>${t.symbol(iconOf(t, "light.strip.2"), icon)}${nameLine(t.name, b.w - (w ? 32 : 46) - icon - wordsWidth(value, 14.5), w, "flex:1")}<div class="nm" style="flex:none">${value}</div></div><div class="dots end">${list.map(([, color], i) => html`<b class=${i === at ? "o" : ""} style=${`background:${color}`}></b>`)}</div></div><div class="rail" style=${`--x:${((clamp(hue ?? 0, 0, 340) / 340) * 100).toFixed(1)}%;--rail:${HUE_TRACK}`}>${place}</div>` };
};

// ── every lamp of a room ─────────────────────────────────────────────────

interface RoomLamp { s: Lamp; name: string; icon: string }
const SAMPLE_ROOM: readonly RoomLamp[] = [
  { s: sampleLamp(75, 3000), name: "Ceiling", icon: "lamp.ceiling.fill" }, { s: sampleLamp(62, 2700), name: "Sofa", icon: "lamp.floor.fill" }, { s: sampleLamp(40, 4800), name: "Desk", icon: "lamp.table.fill" },
  { s: sampleLamp(60, 3200, false), name: "Island", icon: "light.recessed.fill" }, { s: sampleLamp(28, 2400), name: "Hall", icon: "light.panel.fill" },
];

const roomlights: LiveStill = (t): LivePicture => {
  const all: readonly RoomLamp[] = t.sample ? SAMPLE_ROOM : t.role("lights").map((one) => ({ s: lampOf(one), name: t.nameOf(one), icon: lampIcon(one) ?? "lightbulb.fill" }));
  const b = t.box;
  const w = b.watch;
  const list = all.slice(0, w ? 4 : 5);
  const on = all.some(({ s }) => s.on);
  const gone = all.length > 0 && all.every(({ s }) => s.gone);
  const line = all.length === 0 ? "No lights" : gone ? "Offline" : "All off";
  const inner = b.w - (w ? 18 : 28);
  const each = (inner - (list.length - 1) * (w ? 5 : 8)) / Math.max(1, list.length);
  const off = on ? html`<div class="btn" style=${`height:${w ? 24 : 28}px;padding:0 12px;margin:${w ? -3 : -5}px 0`}>All off</div>` : html`<div class="sub" style="flex:none">${line}</div>`;
  const cells = list.map(({ s, name, icon }) => html`<div class=${`cc${s.gone ? " out" : ""}`} style=${`--c:${rgbCss(s.color)};--f1:${fillColor(s.color)};--f2:${fillColor(s.color, 4.8)}`}><div class="cb"><i style=${`height:${s.on ? s.v : 0}%`}></i><span class=${s.on ? "" : "o"}>${t.symbol(icon, w ? 15 : 21)}</span></div>${w ? nothing : nameLine(name, each, w, "", "sub")}</div>`);
  return { cls: gone ? "gone" : "", body: html`<div class="pad" style=${w ? "padding:8px 9px" : ""}><div class="row">${nameLine(roomName(t, "Lights"), inner - (w ? 70 : 78), w, "flex:1")}${off}</div><div class="cs">${cells}</div></div>` };
};

// ── the look ─────────────────────────────────────────────────────────────

export const lightsFamily: LiveFamily = {
  stills: { lamp, dimmer, roundlight, lightlevels, lightcolors, roomlights },
  styles: `${lookStyles(["lamp", "dimmer", "roundlight", "lightlevels", "lightcolors", "roomlights"])}
.root .k-lamp{background:linear-gradient(#24262c,#17181c)}.k-lamp .nm{text-shadow:0 1px 3px #0007}
.k-dimmer .bx{flex:1;display:flex;gap:9px;min-height:0}.wx .k-dimmer .bx{gap:7px}.k-dimmer .led{display:flex;flex-direction:column-reverse;justify-content:space-between;width:5px;padding:5px 0}.k-dimmer .led i{height:5px;border-radius:3px;background:#ffffff26}.wx .k-dimmer .led{width:4px}.wx .k-dimmer .led i{height:4px}.wx .k-dimmer .led.few{padding:3px 0;align-items:center}.wx .k-dimmer .led.few i{width:3px;height:3px}.k-dimmer .led i.o{background:var(--c);box-shadow:0 0 6px var(--c)}
.k-dimmer .pd{flex:1;border-radius:14px;overflow:hidden;display:flex;flex-direction:column;background:linear-gradient(#565962,#34363d 49%,#1d1e23 50%,#3b3d45);box-shadow:0 3px 8px #0007,inset 0 1px 0 #ffffff50}.k-dimmer .pd>div{flex:1;min-height:0;display:grid;place-items:center;color:#ffffffd0}
.k-roundlight .ro{position:absolute;left:50%;top:0;transform:translateX(-50%);border-radius:50%;display:grid;place-items:center;background:conic-gradient(var(--c) var(--a),#ffffff24 0)}.k-roundlight .ro div{border-radius:50%;display:grid;place-items:center;align-content:center;gap:2px;background:#26282e;color:#ffffffa0}.k-roundlight.on .ro div{background:color-mix(in srgb,var(--c) 34%,#1d1e23);color:#fff}
.k-roundlight .nm{position:absolute;left:0;right:0;text-align:center}.k-roundlight .off{font-size:11px;font-weight:600}.wx .k-roundlight .off{font-size:9.5px}.solid .k-roundlight .nm{color:#000}.solid .k-roundlight .ro{background:conic-gradient(var(--c) var(--a),#0000002e 0)}
.k-lightcolors .dots{display:flex;justify-content:space-between}.k-lightcolors .dots b{width:32px;height:32px;border-radius:50%;box-shadow:inset 0 0 0 1px #ffffff30}.wx .k-lightcolors .dots b{width:28px;height:28px}.k-lightcolors .dots b.o{box-shadow:0 0 0 2.5px #1c1d22,0 0 0 5px #fff}.k-lightcolors .tint{position:absolute;inset:0;background:radial-gradient(120% 130% at 100% 0,var(--c),transparent 70%)}
.k-roomlights .cs{flex:1;display:flex;gap:8px;min-height:0;margin-top:11px}.wx .k-roomlights .cs{gap:5px;margin-top:6px}.k-roomlights .cc{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:5px}.k-roomlights .cb{flex:1;position:relative;border-radius:14px;overflow:hidden;background:#ffffff17}.wx .k-roomlights .cb{border-radius:11px}
.k-roomlights .cb i{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(var(--f1),var(--f2));box-shadow:inset 0 2px 0 var(--c)}.k-roomlights .cb span{position:absolute;left:50%;bottom:9px;transform:translateX(-50%)}.k-roomlights .cb span.o{opacity:.5}.wx .k-roomlights .cb span{bottom:7px}.k-roomlights .cc .sub{text-align:center}.k-roomlights .cc.out{opacity:.45}
`,
};
