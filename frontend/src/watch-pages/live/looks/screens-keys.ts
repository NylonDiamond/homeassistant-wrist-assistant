// The stills with keys to press: the slim remote (13D), the number keys (13G),
// the color card (13H), the game pad (13L) and the wall keys (13N).

import { type TemplateResult, html, nothing, svg } from "lit";
import { liveCountKey } from "../../live-answers.js";
import type { LiveEntity } from "../../live-tiles.js";
import { line } from "../fit.js";
import { type LiveDraw, type LiveStill, artId, clamp, isGone, numberOf } from "../kit.js";
import { hueOf } from "../lights.js";
import { lampOf } from "../room.js";
import { partName } from "../switch-parts.js";
import { listOf, plainName, textOf } from "../words.js";
import { channelIn } from "./screens-tv.js";
import { LIVE_SAMPLE, type Tv, bare, can, drawing, f1, lg, raw, rg, tvOf, tvSample } from "./screens-kit.js";

// ── what a remote and a pad share ────────────────────────────────────────

interface Pad { on: boolean; gone: boolean; tv: Tv | undefined; player: LiveEntity | undefined; remote: LiveEntity | undefined; play: string }

/** The player knows best what is on; a remote alone says only itself. */
function padOf(t: LiveDraw, sample: Tv): Pad {
  if (t.sample) return { on: true, gone: false, tv: sample, player: undefined, remote: undefined, play: "pause.fill" };
  const own = t.entity;
  const isPlayer = own?.entity_id.startsWith("media_player.") === true;
  const player = isPlayer ? own : t.role("player")[0];
  const remote = isPlayer ? t.role("remote")[0] : own;
  const tv = player === undefined || isGone(player) ? undefined : tvOf(player);
  const on = tv !== undefined ? tv.on : !isGone(own) && own?.state === "on";
  return { on, gone: !on && isGone(own), tv, player, remote, play: tv?.phase === "playing" ? "pause.fill" : tv?.phase === "paused" ? "play.fill" : "playpause.fill" };
}

const DIRS = [["up", 0], ["right", 90], ["down", 180], ["left", 270]] as const;

// ── the slim remote ──────────────────────────────────────────────────────

/** Four quarters with OK in the middle. */
function ring(n: number, w: boolean): TemplateResult {
  const [R, r] = [n / 2, n * .2];
  const at = (a: number, d: number) => `${f1(R + Math.sin(a) * d)} ${f1(R - Math.cos(a) * d)}`;
  const k = Math.PI / 4;
  return html`<svg viewBox=${`0 0 ${f1(n)} ${f1(n)}`} width=${f1(n)} height=${f1(n)} style="display:block;overflow:visible" aria-hidden="true">${raw(`<circle cx="${f1(R)}" cy="${f1(R)}" r="${f1(R)}" fill="#101114"/>${DIRS.map(([, deg]) => {
    const a = (deg * Math.PI) / 180;
    return `<path d="M${at(a - k, R - 1)}A${f1(R - 1)} ${f1(R - 1)} 0 0 1 ${at(a + k, R - 1)}L${at(a + k, r)}A${f1(r)} ${f1(r)} 0 0 0 ${at(a - k, r)}z" fill="#ffffff12"/><path d="M${f1(-n * .05)} ${f1(n * .026)}L0 ${f1(-n * .026)}L${f1(n * .05)} ${f1(n * .026)}" transform="translate(${at(a, R * .72)}) rotate(${deg})" fill="none" stroke="#fff" stroke-width="${w ? 2 : 2.4}" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>`;
  }).join("")}<circle cx="${f1(R)}" cy="${f1(R)}" r="${f1(r + 3)}" fill="#3a3c43" stroke="#08090a" stroke-width="1.6"/><text x="${f1(R)}" y="${f1(R + n * .052)}" text-anchor="middle" font-size="${w ? 13 : 15}" font-weight="600" fill="#fff">OK</text>`)}</svg>`;
}

const hasVolume = (t: LiveDraw, pad: Pad): boolean => t.sample || pad.remote !== undefined || t.role("speaker").length > 0 || can(pad.player, 4) || can(pad.player, 1024);

export const slimremote: LiveStill = (t) => {
  const b = t.box;
  const { watch: w, h: H } = b;
  const pad = padOf(t, tvSample());
  const key = (icon: string, x: number, y: number, d: number, size: number, cls = "") => html`<div class=${`kb ${cls}`} style=${`left:${f1(x)}px;top:${f1(y)}px;width:${d}px;height:${d}px`}>${t.symbol(icon, size)}</div>`;
  const quiet = hasVolume(t, pad) ? "" : ";opacity:.4";
  const drawn = { cls: `clear${pad.gone ? " gone" : ""}`, vars: "--c:#3d3f46" };
  if (w) {
    const W = b.w;
    const n = Math.min(H - 16, W - 126);
    const row = (H - 2 * 34) / 3;
    return { ...drawn, body: html`<div class="bd" style="left:0;right:0"><i class="ld" style=${`left:${f1(n + 1)}px;top:11px`}></i><div style=${`position:absolute;left:8px;top:${f1((H - n) / 2)}px`}>${ring(n, true)}</div>${key("power", W - 111, row, 34, 15, "pw")}${key("arrow.uturn.backward", W - 75, row, 34, 15)}${key("house.fill", W - 39, row, 34, 15)}${key(pad.play, W - 111, H - row - 34, 34, 14)}<div class="rk" style=${`right:5px;bottom:${f1(row)}px;height:34px;width:70px;flex-direction:row${quiet}`}><div>${t.symbol("minus", 14)}</div><div>${t.symbol("plus", 14)}</div></div></div>` };
  }
  const W = Math.min(b.w, 112);
  const x0 = (b.w - W) / 2;
  const n = W - 14;
  const d = 41;
  const gx = (W - 2 * d) / 3;
  const y2 = 60 + n + 9;
  // A longer remote has its keys further apart.
  const g = clamp(H - y2 - 26 - 2 * d, 4, 24);
  const name = t.sample ? "Living Room" : bare(t.name);
  return { ...drawn, body: html`<div class="bd" style=${`left:${f1(x0)}px;width:${f1(W)}px`}><i class="ld" style=${`left:${f1(W / 2 - 3)}px;top:10px`}></i>${key("power", gx, 12, d, 19, "pw")}${key("house.fill", W - gx - d, 12, d, 18)}<div style="position:absolute;left:7px;top:61px">${ring(n, false)}</div>${key("arrow.uturn.backward", gx, y2, d, 17)}${key(pad.play, gx, y2 + d + g, d, 17)}<div class="rk" style=${`right:${f1(gx)}px;top:${y2}px;width:${d}px;height:${f1(2 * d + g)}px${quiet}`}><div>${t.symbol("plus", 17)}</div><div>${t.symbol("minus", 17)}</div></div>${line("sub", pad.gone ? "Offline" : name, W - 22, 12.5, "position:absolute;left:0;right:0;bottom:7px;text-align:center")}</div>` };
};

// ── the number keys ──────────────────────────────────────────────────────

const LIT = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "afgedc", "abc", "abcdefg", "abcfgd"] as const;
/** One digit of seven strokes; the dark ones stay faintly seen. */
function seven(digit: number | undefined, x: number, y: number, w: number, h: number, color: string): string {
  const t = w * .2;
  const m = h / 2;
  const strokes: Readonly<Record<string, string>> = {
    a: `M${f1(t * .6)} 0H${f1(w - t * .6)}L${f1(w - t * 1.3)} ${f1(t)}H${f1(t * 1.3)}z`, d: `M${f1(t * 1.3)} ${f1(h - t)}H${f1(w - t * 1.3)}L${f1(w - t * .6)} ${h}H${f1(t * .6)}z`,
    g: `M${f1(t * .9)} ${m}l${f1(t * .5)} ${f1(-t / 2)}H${f1(w - t * 1.4)}l${f1(t * .5)} ${f1(t / 2)}l${f1(-t * .5)} ${f1(t / 2)}H${f1(t * 1.4)}z`,
    f: `M0 ${f1(t * .6)}L${f1(t)} ${f1(t * 1.3)}V${f1(m - t * .8)}L0 ${f1(m - t * .2)}z`, b: `M${w} ${f1(t * .6)}L${f1(w - t)} ${f1(t * 1.3)}V${f1(m - t * .8)}L${w} ${f1(m - t * .2)}z`,
    e: `M0 ${f1(m + t * .2)}L${f1(t)} ${f1(m + t * .8)}V${f1(h - t * 1.3)}L0 ${f1(h - t * .6)}z`, c: `M${w} ${f1(m + t * .2)}L${f1(w - t)} ${f1(m + t * .8)}V${f1(h - t * 1.3)}L${w} ${f1(h - t * .6)}z`,
  };
  return `<g transform="translate(${f1(x)} ${f1(y)}) skewX(-5)">${Object.entries(strokes).map(([k, path]) => `<path d="${path}" fill="${color}" opacity="${digit !== undefined && LIT[digit]!.includes(k) ? 1 : .09}"/>`).join("")}</g>`;
}
/** Two places, three where the number needs them. */
const digitsOf = (number: number | undefined): (number | undefined)[] => {
  const list = number === undefined ? [] : [...String(number)].map(Number);
  return [...Array.from({ length: Math.max(0, 2 - list.length) }, () => undefined), ...list];
};

export const channelpad: LiveStill = (t) => {
  const b = t.box;
  const { watch: w, w: W, h: H } = b;
  const pad = padOf(t, LIVE_SAMPLE);
  const said = channelIn(t, pad.player);
  const thing = (pad.player ?? t.entity)?.entity_id.split(".")[1];
  // A TV that says no channel has the number that was sent last.
  const sent = t.sample || !pad.on || said.number !== undefined || said.name !== undefined || thing === undefined ? undefined : t.answers.mark(liveCountKey(`channel ${thing}`, "never"))?.n;
  const at = sent === undefined || sent < 1 ? said : { ...said, number: Math.round(sent), name: said.list.find((one) => one.number === Math.round(sent))?.name ?? "Sent" };
  const digits = digitsOf(pad.on ? at.number : undefined);
  const three = digits.length > 2;
  // From four on they stand closer, all in the room of three.
  const close = Math.min(1, 3 / digits.length);
  // One that knows no channel shows none, and never the word On.
  const known = at.name ?? (pad.tv?.title || undefined);
  const word = pad.gone ? "Offline" : !pad.on ? "Off" : known ?? (at.number === undefined ? "None yet" : "Live");
  const m = w ? 7 : 13;
  const dh = w ? 0 : 52;
  const x0 = w ? 66 : m - 3;
  const y0 = w ? 5 : m + dh + 7;
  const cw = (W - x0 - (w ? 5 : m - 3)) / 3;
  const ch = (H - y0 - (w ? 5 : 8)) / 4;
  const d = Math.min(cw, ch) - (w ? 3 : 6);
  const RED = "#ff4a35";
  const from = three ? 78 : 70;
  const px = W - 2 * m - from - 8;
  const name = t.sample ? "Bedroom" : bare(t.name);
  const show = w
    ? html`<div class="dp" style="left:7px;top:8px;width:55px;bottom:8px"><svg width="55" height="60" viewBox="0 0 55 60" style=${`display:block;margin-top:${f1(Math.max(8, (H - 16) / 2 - 47))}px`} aria-hidden="true">${raw(digits.map((one, i) => (three ? seven(one, 5 + i * 15.5 * close, 14, 11.5 * close, 28, RED) : seven(one, 7 + i * 22, 10, 17, 34, RED))).join(""))}</svg>${line("sub", word, 49, 11.5, "position:absolute;left:3px;right:3px;bottom:12px;text-align:center;color:#ff8b7a")}</div>`
    : html`<div class="dp" style=${`left:${m}px;top:${m}px;width:${f1(W - 2 * m)}px;height:${dh}px`}><svg width="78" height=${dh} viewBox=${`0 0 78 ${dh}`} style="position:absolute;left:0;top:0" aria-hidden="true">${raw(digits.map((one, i) => (three ? seven(one, 12 + i * 20.5 * close, 11, 15 * close, 30, RED) : seven(one, 13 + i * 25, 10, 18, 32, RED))).join(""))}</svg><div style=${`position:absolute;left:${from}px;right:6px;top:10px`}>${line("nm", word, px, 14.5)}${line("sub", name, px, 12.5)}</div></div>`;
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "last", "0", "power"];
  return {
    cls: pad.gone ? "gone" : "", vars: "--c:#d8412c",
    body: html`${show}${keys.map((k, i) => html`<div class=${`ky ${k === "power" ? "p" : k === "last" ? "y" : ""}`} style=${`left:${f1(x0 + (i % 3) * cw)}px;top:${f1(y0 + Math.floor(i / 3) * ch)}px;width:${f1(cw)}px;height:${f1(ch)}px`}><i style=${`width:${f1(d)}px;height:${f1(d)}px;font-size:${w ? 17 : 20}px`}>${k === "power" ? t.symbol("power", w ? 15 : 18) : k === "last" ? t.symbol("arrow.uturn.backward", w ? 14 : 16) : k}</i></div>`)}`,
  };
};

// ── the color card ───────────────────────────────────────────────────────

interface CardKey { name: string; color: string; icon?: string; hue?: number; effect?: RegExp }
const STEP = "#f4f3ef";
const MODE = "#8b8c94";
export const CARD: readonly CardKey[] = [
  { name: "Brighter", color: STEP, icon: "sun.max.fill" }, { name: "Dimmer", color: STEP, icon: "sun.min.fill" }, { name: "Off", color: "#2a2b2f" }, { name: "On", color: "#e2382f" },
  { name: "Red", color: "#f0322c", hue: 2 }, { name: "Green", color: "#1fae4b", hue: 138 }, { name: "Blue", color: "#2458e8", hue: 224 }, { name: "White", color: "#ffffff" },
  { name: "Orange", color: "#ff7a2a", hue: 23 }, { name: "Mint", color: "#3fd58d", hue: 151 }, { name: "Sky", color: "#35a4ff", hue: 207 }, { name: "Fade", color: MODE, icon: "waveform", effect: /fade|breathe|smooth|color ?loop/i },
  { name: "Amber", color: "#ffaa2b", hue: 36 }, { name: "Teal", color: "#17b8b0", hue: 177 }, { name: "Violet", color: "#7d4dff", hue: 256 }, { name: "Flash", color: MODE, icon: "bolt.fill", effect: /flash|strobe|blink/i },
  { name: "Yellow", color: "#ffd52e", hue: 48 }, { name: "Aqua", color: "#5fdcf2", hue: 189 }, { name: "Pink", color: "#ff5bb0", hue: 329 }, { name: "Party", color: MODE, icon: "sparkles", effect: /party|disco|rainbow/i },
];
const ON_WATCH = [0, 1, 2, 3, 4, 8, 12, 5, 13, 6, 14, 7, 11, 15, 19];

/** The key a light stands on: its effect, else the color nearest to its own. */
export function cardKey(light: LiveEntity | undefined): string | undefined {
  if (isGone(light) || light?.state !== "on") return undefined;
  const effect = textOf(light, "effect");
  const mode = effect === undefined ? undefined : CARD.find((one) => one.effect?.test(effect));
  if (mode !== undefined) return mode.name;
  const hue = hueOf(light);
  if (hue === undefined) return textOf(light, "color_mode") === undefined || ["onoff", "brightness"].includes(textOf(light, "color_mode")!) ? undefined : "White";
  const away = (one: CardKey) => Math.min(Math.abs(one.hue! - hue), 360 - Math.abs(one.hue! - hue));
  return CARD.filter((one) => one.hue !== undefined).reduce((a, c) => (away(c) < away(a) ? c : a)).name;
}

export const colorcard: LiveStill = (t) => {
  const b = t.box;
  const { watch: w, w: W, h: H } = b;
  const own = t.entity;
  const light = !t.sample && own?.entity_id.startsWith("light.") === true ? own : undefined;
  const gone = !t.sample && isGone(own);
  const device = t.option("device");
  const which = typeof device === "string" && device.trim() !== "" ? device.trim() : undefined;
  // A remote only sends: which key went last is a mark, its place on the card.
  const sent = t.sample || gone || light !== undefined || own === undefined ? undefined : t.answers.mark(liveCountKey(`card ${which ?? own.entity_id.split(".")[1] ?? ""}`, "never"));
  const last = sent === undefined ? undefined : CARD[Math.round(sent.n) - 1]?.name;
  const lit = t.sample ? "Violet" : last ?? cardKey(light);
  const lamp = lampOf(light);
  const words = gone ? "Offline" : t.sample ? "Sent violet" : light === undefined ? (last !== undefined ? `Sent ${last.toLowerCase()}` : sent !== undefined ? "Nothing sent yet" : "Tap a color") : !lamp.on ? "Off" : [lit, lamp.slides ? `${lamp.v}%` : undefined].filter((one) => one !== undefined).join(", ") || "On";
  const name = t.sample ? "Shelf strip" : t.own ?? (light === undefined ? which : undefined) ?? t.name;
  const effects = listOf(light, "effect_list");
  const works = (one: CardKey) => light === undefined || one.effect === undefined || effects.some((effect) => one.effect!.test(effect));
  const keys = w ? ON_WATCH.map((i) => CARD[i]!) : CARD;
  const cols = w ? 5 : 4;
  const m = w ? 8 : 10;
  const top = w ? 10 : 14;
  const cw = (W - 2 * m) / cols;
  const ch = (H - top - (w ? 33 : 50)) / (keys.length / cols);
  const d = Math.min(cw, ch) - (w ? 6 : 7);
  const px = W - (w ? 28 : 30);
  const size = w ? 13 : 14.5;
  const icon = (one: CardKey) => (one.name === "Dimmer" ? (w ? 12 : 13) : one.name === "Brighter" ? (w ? 17 : 21) : w ? 14 : 17);
  const nameLine = line(w ? "nm sp" : "nm", name, w ? px * .56 : px, size);
  return {
    cls: gone ? "gone" : "", vars: "--c:#7d4dff",
    body: html`<div class="ir" style=${`left:50%;width:${w ? 30 : 38}px;margin-left:${w ? -15 : -19}px;top:0;height:${w ? 6 : 8}px`}></div>${keys.map((one, i) => html`<div class=${`ky${one.name === lit ? " o" : ""}`} style=${`left:${f1(m + (i % cols) * cw)}px;top:${f1(top + Math.floor(i / cols) * ch)}px;width:${f1(cw)}px;height:${f1(ch)}px;--k:${one.color}${works(one) ? "" : ";opacity:.35"}`}><i style=${`width:${f1(d)}px;height:${f1(d)}px${one.color === STEP ? ";color:#1d1e22" : ""}`}>${one.icon !== undefined ? t.symbol(one.icon, icon(one)) : one.name === "On" || one.name === "Off" ? one.name : nothing}</i></div>`)}<div style=${`position:absolute;left:${w ? 14 : 16}px;right:14px;bottom:${w ? 7 : 9}px;${w ? "display:flex;justify-content:space-between;align-items:baseline;gap:8px" : ""}`}>${nameLine}${line("sub", words, w ? px * .44 - 8 : px, w ? 11.5 : 12.5, w ? "flex:none" : "")}</div>`,
  };
};

// ── the game pad ─────────────────────────────────────────────────────────

const BODY = "M74 12C100 8 118 15 136 17H225C243 15 261 8 287 12 326 18 342 62 353 114 362 160 348 184 323 182 296 180 286 143 258 140 225 137 136 137 103 140 75 143 65 180 38 182 13 184-1 160 8 114 19 62 35 18 74 12z";
const LETTERS = [["Y", 0], ["B", 90], ["A", 180], ["X", 270]] as const;

interface PadWords { letters: boolean; game: string; word: string }
function padWords(t: LiveDraw, pad: Pad): PadWords {
  const w = t.box.watch;
  if (t.sample) return { letters: true, game: "Orbit Nine", word: w ? "On" : "Battery 70%" };
  const battery = t.role("battery")[0];
  const charge = isGone(battery) ? undefined : numberOf(battery);
  const game = pad.on && pad.tv !== undefined && pad.tv.title !== "" ? pad.tv.title : t.name;
  const app = pad.tv?.app ?? "";
  const word = pad.gone ? "Offline" : !pad.on ? (w ? "Off" : "Off, tap to turn on") : w ? "On" : charge !== undefined ? `Battery ${Math.round(charge)}%` : app !== "" && app !== game ? app : "On";
  return { letters: [pad.remote, pad.player].some((one) => /\bxbox\b/.test(plainName(one))), game, word };
}

export const gamepad: LiveStill = (t) => {
  const b = t.box;
  const { watch: w, w: W, h: H } = b;
  const pad = padOf(t, tvSample({ scene: 5 }));
  const s = padWords(t, pad);
  const id = artId("gp");
  const on = pad.on;
  const [kx, ky] = [W / 361, H / 186];
  const D = w ? 32 : 48;
  const dx = w ? 50 : 83;
  const dy = (w ? 46 : 74) * (w ? H / 110 : ky);
  const ex = W - dx;
  const a = D * .33;
  const [br, bo, hr] = w ? [12.5, 21, 14] : [17.5, 30, 19];
  const hx = W / 2;
  const hy = (w ? 35 : 50) * (w ? H / 110 : ky);
  const arms = DIRS.map(([, deg]) => `<g transform="translate(${dx} ${f1(dy)})"><path d="M${f1(-a)} ${f1(-a * .9)}V${f1(-D + 4)}Q${f1(-a)} ${-D} ${f1(-a + 4)} ${-D}H${f1(a - 4)}Q${f1(a)} ${-D} ${f1(a)} ${f1(-D + 4)}V${f1(-a * .9)}L0 0z" fill="url(#${id}k)" stroke="#fff" stroke-opacity=".22" transform="rotate(${deg})"/><path d="M${f1(-a * .42)} ${f1(-D * .62)}L0 ${f1(-D * .76)}L${f1(a * .42)} ${f1(-D * .62)}z" fill="#fff" opacity=".7" transform="rotate(${deg})"/></g>`).join("");
  const places = LETTERS.map(([letter, deg]) => ({ letter, x: ex + Math.sin((deg * Math.PI) / 180) * bo, y: dy - Math.cos((deg * Math.PI) / 180) * bo, color: letter === "A" ? "#7fdcff" : "#eef0f5" }));
  // A box without letters has the four as what they do.
  const signs: Readonly<Record<string, string>> = { A: "checkmark", B: "arrow.uturn.backward", X: pad.play, Y: "line.3.horizontal" };
  const sign = w ? 13 : 17;
  const side = dx + D - 2;
  const px = W - 2 * side - 2;
  return {
    cls: `clear${on ? " on" : ""}${pad.gone ? " gone" : ""}`, vars: "--c:#54c7ff",
    body: html`${drawing(b, raw(`<defs>${lg(`${id}b`, [0, "#7d838f"], [.3, "#565b66"], [1, "#2a2d34"])}${lg(`${id}k`, [0, "#33363e"], [1, "#15161a"])}${lg(`${id}e`, [0, "#fff", .75], [1, "#fff", .05])}${rg(`${id}h`, "", [0, "#fff"], [.5, "#9fe3ff"], [1, "#2f9be0"])}${rg(`${id}w`, "", [0, "#54c7ff", .7], [1, "#54c7ff", 0])}${lg(`${id}u`, [0, "#24262c"], [1, "#3b3f48"])}<clipPath id="${id}c"><path d="${BODY}" transform="scale(${kx.toFixed(3)} ${ky.toFixed(3)})"/></clipPath></defs>
<g transform="scale(${kx.toFixed(3)} ${ky.toFixed(3)})"><path d="M62 5h44q9 0 12 13H50q3-13 12-13zM255 5h44q9 0 12 13h-68q3-13 12-13z" fill="#3a3d46" stroke="#fff" stroke-opacity=".25"/><path d="${BODY}" fill="url(#${id}b)"/><path d="M9 114C20 62 36 19 74 13 100 9 118 16 136 18H225C243 16 261 9 287 13 325 19 341 62 352 114" fill="none" stroke="url(#${id}e)" stroke-width="1.6"/><path d="M13 122C4 160 16 178 38 177 60 175 70 141 103 137 82 117 44 108 13 122zM348 122C357 160 345 178 323 177 301 175 291 141 258 137 279 117 317 108 348 122z" fill="#0b0c0f" opacity=".3"/><path d="M8 118C-1 160 13 182 38 181 65 179 75 142 103 139 136 136 225 136 258 139 286 142 296 179 323 181 348 182 362 160 353 118" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="2"/></g>
<g clip-path="url(#${id}c)">${[dx, ex].map((x) => `<circle cx="${f1(x)}" cy="${f1(dy)}" r="${D + (w ? 4 : 6)}" fill="url(#${id}u)" stroke="#fff" stroke-opacity=".1"/>`).join("")}</g>${arms}<circle cx="${dx}" cy="${f1(dy)}" r="${f1(a * .55)}" fill="#0b0c0e"/>
${places.map(({ x, y, letter, color }) => `<circle cx="${f1(x)}" cy="${f1(y + 1.6)}" r="${br}" fill="#000" opacity=".5"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${br}" fill="url(#${id}k)" stroke="#fff" stroke-opacity=".18"/>${s.letters ? `<text x="${f1(x)}" y="${f1(y + (w ? 5 : 6.4))}" text-anchor="middle" font-size="${w ? 14 : 18}" font-weight="700" fill="${color}">${letter}</text>` : ""}`).join("")}
${on ? `<circle cx="${f1(hx)}" cy="${f1(hy)}" r="${f1(hr * 1.9)}" fill="url(#${id}w)"/>` : ""}<circle cx="${f1(hx)}" cy="${f1(hy)}" r="${hr}" fill="${on ? `url(#${id}h)` : "#17181c"}" stroke="#fff" stroke-opacity=".3"/>`),
      s.letters ? "" : places.map(({ x, y, letter, color }) => svg`<g transform=${`translate(${f1(x - sign / 2)} ${f1(y - sign / 2)})`} style=${`color:${color}`}>${t.symbol(signs[letter]!, sign)}</g>`),
      svg`<g transform=${`translate(${f1(hx - hr * .5)} ${f1(hy - hr * .5)})`} style=${`color:${on ? "#0b3350" : "#fff"}`}>${t.symbol(on ? "house.fill" : "power", hr)}</g>`)}<div class="cn" style=${`left:${side}px;right:${side}px;top:${f1(hy + (w ? 19 : 40))}px`}>${w ? line("sub ink", s.word, px, 11.5, "color:#fff") : html`${line("nm ink", s.game, px, 14.5)}${line("sub ink", s.word, px, 12.5, "color:#ffffffc8")}`}</div>`,
  };
};
// ── the wall keys ────────────────────────────────────────────────────────

/** When a key ran last: a scene and a button are that time themselves, a script
 * and an automation keep it beside, a switch counts only when it turned on. */
export function ranAt(one: LiveEntity | undefined): number | undefined {
  if (one === undefined || isGone(one)) return undefined;
  const kind = one.entity_id.split(".")[0]!;
  const said1 = ["scene", "button", "input_button", "event"].includes(kind) ? one.state : ["script", "automation"].includes(kind) ? textOf(one, "last_triggered") : ["off", "idle", "standby"].includes(one.state ?? "") ? undefined : one.last_changed;
  const at = Date.parse(said1 ?? "");
  return Number.isFinite(at) ? at : undefined;
}

export const bronzekeys: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const found = t.sample ? [] : t.role("keys").slice(0, 4);
  const wall = t.sample ? [] : t.role("wall");
  const names = t.sample ? ["Movie", "Dinner", "Bright", "Off"] : found.map((one) => partName(t, one));
  const times = found.map((one, i) => Math.max(ranAt(one) ?? 0, ranAt(wall[i]) ?? 0));
  const last = Math.max(0, ...times);
  const lit = t.sample ? 1 : last > 0 ? times.indexOf(last) : -1;
  const p = w ? 6 : 10;
  if (names.length === 0) return { vars: "--c:#c9a063", body: html`<div class="g" style=${`inset:${p}px`}><div class="ky">${line("kw", "No buttons yet", b.w - 2 * p - 20, w ? 13.5 : 15.5)}</div></div>` };
  const two = w && names.length > 1;
  // The words stand in the middle and stop before the light.
  const px = (b.w - 2 * p) / (two ? 2 : 1) - 2 * (w ? 18 : 26);
  return {
    vars: "--c:#c9a063",
    body: html`<div class="g" style=${`inset:${p}px;grid-template-columns:${two ? "1fr 1fr" : "1fr"}`}>${names.map((name, i) => html`<div class=${`ky${i === lit ? " o" : ""}${found[i]?.state === "unavailable" ? " off" : ""}`} style=${two && names.length === 3 && i === 2 ? "grid-column:1/-1" : ""}><i></i>${line("kw", name, px, w ? 13.5 : 15.5)}</div>`)}</div>`,
  };
};

export const KEYS_STYLES = `
.k-slimremote .bd{position:absolute;top:0;bottom:0;border-radius:34px;background:linear-gradient(90deg,#1b1c20,#3d3f46 12%,#34363c 50%,#2a2b30 88%,#141518);box-shadow:0 10px 22px #000a,inset 0 1.5px 0 #ffffff55,inset 0 -2px 3px #000a,inset 0 0 0 .7px #ffffff30}.wx .k-slimremote .bd{border-radius:30px;background:linear-gradient(#3d3f46,#303238 50%,#1b1c20)}
.k-slimremote .kb{position:absolute;border-radius:50%;display:grid;place-items:center;background:linear-gradient(#4c4f57,#2b2d33);box-shadow:0 2px 4px #0009,inset 0 1px 0 #ffffff48}.k-slimremote .pw{color:#ff6a5c}.k-slimremote .rk{position:absolute;border-radius:99px;overflow:hidden;display:flex;flex-direction:column;background:linear-gradient(#4c4f57,#2b2d33);box-shadow:0 2px 4px #0009,inset 0 1px 0 #ffffff48}.k-slimremote .rk>div{flex:1;display:grid;place-items:center}
.k-slimremote .ld{position:absolute;width:6px;height:6px;border-radius:50%;background:#0b0b0c;box-shadow:inset 0 0 0 1px #ffffff20}
.k-channelpad{background:linear-gradient(150deg,#34332f,#1b1a18 55%,#121110)!important;box-shadow:inset 0 1.5px 0 #ffffff40,inset 0 0 0 1px #ffffff1a!important}.k-channelpad .dp{position:absolute;border-radius:12px;background:linear-gradient(#170504,#240807);box-shadow:inset 0 2px 6px #000,0 1px 0 #ffffff2e;overflow:hidden}.k-channelpad .dp:after{content:"";position:absolute;inset:0;background:linear-gradient(105deg,#ffffff1c,#ffffff08 40%,transparent 40.5%)}.k-channelpad .dp .nm{color:#ff8b7a}.k-channelpad .dp .sub{color:#ff8b7ab0}
.k-channelpad .ky,.k-colorcard .ky{position:absolute;display:grid;place-items:center}.k-channelpad .ky i{border-radius:50%;display:grid;place-items:center;font-style:normal;font-weight:600;background:radial-gradient(circle at 40% 24%,#7a7167,#4a433c 45%,#2b2622);box-shadow:0 3px 5px #000c,inset 0 1px 1px #ffffff50}.k-channelpad .ky.p i{background:radial-gradient(circle at 40% 24%,#ff8a6a,#d8412c 45%,#96200f)}.k-channelpad .ky.y i{background:radial-gradient(circle at 40% 24%,#ffe08a,#e8b02f 45%,#a8730f);color:#2a1a02}
.k-colorcard{background:linear-gradient(155deg,#fbfaf7,#e2e0da 60%,#cfccc4)!important;box-shadow:inset 0 1.5px 0 #fff,inset 0 -2px 2px #0002!important;color:#1d1e22!important}.k-colorcard .nm{color:#1d1e22}.k-colorcard .sub{color:#55565d}
.k-colorcard .ky i{border-radius:50%;display:grid;place-items:center;font-style:normal;font-weight:700;font-size:12.5px;color:#fff;background:radial-gradient(circle at 38% 26%,color-mix(in srgb,var(--k) 55%,#fff),var(--k) 48%,color-mix(in srgb,var(--k) 78%,#000));box-shadow:0 2px 3px #0005,0 0 0 1px #0002}.k-colorcard .ky.o i{box-shadow:0 0 0 2px #f0efea,0 0 0 4.3px #1d1e22}.k-colorcard .ir{position:absolute;border-radius:0 0 8px 8px;background:linear-gradient(#571a1a,#1d0606)}
.k-gamepad .cn{position:absolute;text-align:center}
.k-bronzekeys{background:repeating-linear-gradient(0deg,#ffffff0d 0 .7px,transparent .7px 2px),linear-gradient(118deg,#8a7350,#d9c7a2 22%,#a68e66 40%,#7d6744 62%,#c3ad84 84%,#8e7853)!important;box-shadow:0 5px 12px #0008,inset 0 1.5px 0 #fff3d8c0,inset 0 -1.5px 0 #3d2f18!important}
.k-bronzekeys .g{position:absolute;display:grid;grid-auto-rows:1fr;border-radius:12px;overflow:hidden;background:#2c1d09;gap:2px;padding:2px;box-shadow:0 1px 0 #ffe9c080}.k-bronzekeys .ky{position:relative;min-width:0;display:flex;align-items:center;justify-content:center;color:#33210a;text-shadow:0 1px 0 #ffe7bd90;background:repeating-linear-gradient(0deg,#ffffff10 0 .7px,transparent .7px 2px),linear-gradient(112deg,#a8916a,#eadbbb 26%,#bda57c 46%,#94794f 70%,#cdb78e);box-shadow:inset 0 1px 0 #fff2d4a0}.k-bronzekeys .kw{font-size:15.5px;font-weight:600;letter-spacing:.01em;white-space:nowrap}.wx .k-bronzekeys .kw{font-size:13.5px}
.k-bronzekeys .ky:first-child{border-radius:10px 10px 0 0}.k-bronzekeys .ky:last-child{border-radius:0 0 10px 10px}.k-bronzekeys .ky:only-child{border-radius:10px}.wx .k-bronzekeys .ky{border-radius:9px!important}
.k-bronzekeys .ky i{position:absolute;left:14px;width:6px;height:6px;border-radius:50%;background:#4a3414;box-shadow:inset 0 1px 1px #0008}.wx .k-bronzekeys .ky i{left:9px;width:5px;height:5px}.k-bronzekeys .ky.o i{background:#fffbe8;box-shadow:0 0 5px 2px #fff0b8}.k-bronzekeys .ky.off .kw{opacity:.6}`;
