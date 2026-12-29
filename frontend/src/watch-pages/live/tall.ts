// The tall top of a page: what six older faces are as the largest tile of a
// Modern page (`docs/modern-pages-mocks-2026-12` in the app repo). One number is
// read across a room, and the drawing is what it says. The smaller sizes are
// drawn as before. Each face reads its own things and gives them here. The app's
// are LiveClimateTall.swift, LiveRoomTall.swift and so on.

import { type TemplateResult, html, nothing } from "lit";
import { clockWords, lg } from "./art.js";
import { type Pair, CALM, type Three, digitsHigh, f, ground, level, number, scene, worksKit, words } from "./deep.js";
import { firstFit, sizeFor } from "./fit.js";
import { type LiveBox, type LiveDraw, artId, clamp } from "./kit.js";

/** Which tiles are one: a phone's twelve by eight and a watch's twelve by nine. */
export const isTall = (b: LiveBox, phone = 235, watch = 138): boolean => b.w >= (b.watch ? 180 : 300) && b.h >= (b.watch ? watch : phone);

const mix = (a: string, b: string, t: number): string => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("")}`;
const DARK = "#0b0f18";
const padOf = (b: LiveBox): number => (b.watch ? 11 : 17);
/** The foot of the digits. */
const footOf = (b: LiveBox): number => padOf(b) + 2 + digitsHigh(b.watch ? 46 : 88);
const isNumber = (said: string): boolean => /^[\d-]/.test(said);

interface Head { number: string; unit?: string; name: string; line?: string; tint?: string; more?: string; most?: number; share?: number }

/** One large number at the left, and what it is of beside it, or under it on a
 * watch. */
function head(b: LiveBox, o: Head): TemplateResult {
  const w = b.watch,
    pad = padOf(b),
    unit = o.unit ?? "",
    em = [...o.number].reduce((sum, c) => sum + (/\d/.test(c) ? 0.6 : /[.,:°]/.test(c) ? 0.33 : 0.58), 0) + (unit === "%" ? 0.36 : unit === "" ? 0 : unit.length * 0.25 + 0.1),
    room = (b.w - pad * 2) * (w ? 1 : o.share ?? 0.6),
    size = Math.min(o.most ?? (w ? 46 : 88), room / Math.max(0.1, em)),
    x = w ? pad : pad + size * em + 8,
    px = b.w - x - pad;
  let y = w ? pad + 2 + digitsHigh(size) + 5 : pad - 2;
  const row = (said: string | undefined, big: number, style: string) => {
    if (said === undefined || said === "") return nothing;
    const at = y;
    y += big * 1.2 + (w ? 0 : 1);
    return words(said, big, w ? pad : pad, at, px, style, !w);
  };
  return html`${number(o.number, unit === "" || unit === "%" ? unit : ` ${unit}`, size, pad + 2, pad, 0.4)}${row(o.name, w ? 13.5 : 16.5, "")}${row(o.line === undefined ? undefined : firstFit(px, w ? 12.5 : 14.5, o.line, o.line.replace(" from the ", " ")), w ? 12.5 : 14.5, `color:${o.tint ?? "#fff"}`)}${row(o.more, w ? 11.5 : 13, "font-weight:500;opacity:.86")}`;
}

const key = (t: Pick<LiveDraw, "symbol">, icon: string, side: number, style: string): TemplateResult => html`<div class="wkb" style=${`position:absolute;width:${f(side)}px;height:${f(side)}px;${style}`}>${t.symbol(icon, f(side * 0.4))}</div>`;

// ── a thermostat ─────────────────────────────────────────────────────────

export interface TallHeat { act: -1 | 0 | 1; big: string; line: string; more: string; target: string | undefined; word?: string }

export function tallClimate(t: LiveDraw, s: TallHeat): TemplateResult {
  const b = t.box,
    { w: W, h: H, watch: w } = b,
    big = isNumber(s.big) ? (w ? Math.min(84, 72 + (H - 192) * 0.3) : Math.min(150, 116 + (H - 283) * 0.3)) : w ? 28 : 46,
    high = w ? 50 : 74,
    inset = w ? 7 : 13,
    side = high - (w ? 10 : 16),
    end = w ? 5 : 8,
    soft = "background:#ffffff2e;color:#fff;";
  return html`${ground(s.act > 0 ? ["#5b2140", "#d9571f"] : s.act < 0 ? ["#15346e", "#2b8fd6"] : CALM)}
    ${head(b, { number: s.big, name: t.name, line: s.line, tint: s.act > 0 ? "#ffd9a0" : s.act < 0 ? "#bfe4ff" : "#ffffffcc", more: s.more, most: big, share: 0.62 })}
    ${s.target === undefined ? nothing : html`<div style=${`position:absolute;left:${inset}px;bottom:${inset}px;width:${f(W - inset * 2)}px;height:${high}px;border-radius:${high / 2}px;background:#00000038`}>
      ${key(t, "minus", side, `left:${end}px;top:${(high - side) / 2}px;${soft}`)}${key(t, "plus", side, `right:${end}px;top:${(high - side) / 2}px;${soft}`)}
      <div style=${`position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.15`}><div style=${`font-size:${w ? 11.5 : 13}px;font-weight:500;opacity:.86`}>${s.word ?? "Target"}</div><div style=${`font-size:${w ? 21 : 32}px;font-weight:700;letter-spacing:-.025em`}>${s.target}</div></div>
    </div>`}`;
}

// ── a room ───────────────────────────────────────────────────────────────

export interface TallRoom { temp: string | undefined; mean: number; lights: number; tints: readonly string[]; line: string; scenes: readonly string[]; scene: number; gone: boolean }

export function tallRoom(t: LiveDraw, s: TallRoom, stops: TemplateResult | undefined): TemplateResult {
  const b = t.box,
    { w: W, h: H, watch: w } = b,
    lit = s.mean > 0,
    said = s.temp !== undefined ? `${s.temp}°` : s.gone ? "Offline" : s.lights === 0 ? "" : lit ? String(s.mean) : "Off",
    line = s.lights === 0 ? "" : s.gone ? (s.temp === undefined ? "Lights" : "Lights offline") : !lit ? (s.temp === undefined ? "Lights" : "Lights off") : s.temp === undefined ? s.line : `Lights ${s.mean}%`,
    soft = w ? 24 : 44,
    high = (H * s.mean) / 100 + soft / 2,
    paint = s.tints.length > 1 ? `linear-gradient(90deg,${s.tints.map((one, i) => `${one} ${Math.round(((i + 0.5) / s.tints.length) * 100)}%`).join(",")})` : s.tints[0] ?? "#fff",
    fade = `linear-gradient(#0000,#000 ${f(Math.min(high, soft))}px)`;
  // All by name where they fit side by side, else the one that is on.
  const roomy = !w && s.scenes.reduce((sum, name) => sum + name.length * 6.8 + 12, 0) <= W - 32,
    n = s.scenes.length;
  return html`${ground(lit ? ["#33302e", "#1b1a1b"] : CALM)}
    ${lit ? html`<div class="wkg" style=${`top:auto;height:${f(high)}px;background:linear-gradient(#ffffff1a,#00000038),${paint};-webkit-mask:${fade};mask:${fade}`}></div>` : nothing}
    ${head(b, { number: said, unit: s.temp === undefined && lit ? "%" : "", name: t.name, line, most: isNumber(said) ? (w ? 50 : 104) : w ? 34 : 60, share: 0.62 })}
    ${n === 0 ? nothing : html`<div class="wkg" style=${`top:auto;height:${w ? 40 : 70}px;background:linear-gradient(#0000,#00000042)`}></div>
      ${w ? words(s.scene >= 0 ? s.scenes[s.scene]! : `${n} scene${n > 1 ? "s" : ""}`, 12.5, padOf(b), H - 30, W * 0.7)
        : s.scenes.map((name, i) => (roomy || i === s.scene ? html`<span style=${`position:absolute;bottom:23px;font-size:12.5px;line-height:1.2;white-space:nowrap;font-weight:600;opacity:${s.scene === i || s.scene < 0 ? 1 : 0.72};${i === 0 ? "left:16px" : i === n - 1 ? "right:16px" : `left:${f(16 + ((W - 32) * i) / Math.max(1, n - 1))}px;transform:translateX(-50%)`}`}>${name}</span>` : nothing))}
      ${stops ?? nothing}`}`;
}

// ── a TV ─────────────────────────────────────────────────────────────────

export interface TallScreen { on: boolean; gone: boolean; playing: boolean; plays: boolean; title: string; at: number | undefined; length: number | undefined; volume: number | undefined }

/** "1h 12m" and "42 min" in their parts. */
export const filmTime = (minutes: number): [string, string][] => {
  const all = Math.max(1, Math.round(minutes)),
    [h, m] = [Math.floor(all / 60), all % 60];
  return h === 0 ? [[String(m), " min"]] : m === 0 ? [[String(h), " h"]] : [[String(h), "h"], [String(m), "m"]];
};

export function tallTV(t: LiveDraw, s: TallScreen, picture: TemplateResult): TemplateResult {
  const b = t.box,
    { w: W, watch: w } = b,
    pad = padOf(b);
  if (!s.on) {
    return html`${ground(CALM)}${head(b, { number: s.gone ? "Offline" : "Off", name: t.name, most: w ? (s.gone ? 26 : 34) : s.gone ? 44 : 60 })}${s.gone ? nothing : key(t, "power", w ? 44 : 64, `right:${pad}px;bottom:${pad}px`)}`;
  }
  const left = s.at === undefined || s.length === undefined ? undefined : Math.max(0, s.length - s.at),
    size = w ? 42 : 76,
    side = w ? 38 : 54,
    titled = s.title !== "On",
    foot = w ? 7 : 13,
    bar = left === undefined ? 0 : w ? 12 : 38;
  const sound = s.volume === undefined ? nothing : html`<div style=${`display:flex;align-items:center;gap:5px;font-size:${w ? 12 : 13}px;font-weight:500`}>${t.symbol(s.volume === 0 ? "speaker.slash.fill" : "speaker.wave.2.fill", w ? 11 : 13)}${s.volume === 0 ? "Muted" : `${s.volume}%`}</div>`;
  const long = W - pad * 2,
    thick = w ? 3.5 : 5,
    share = left === undefined ? 0 : 1 - left / s.length!;
  return html`<div class="wkg">${picture}</div><div class="wkg" style="background:linear-gradient(90deg,#0000006b,#0000004d 35%,#0000 70%),linear-gradient(#0000009e,#00000080 22%,#0000001f 52%,#000000b3)"></div>
    ${left === undefined
      ? html`${words(s.title, w ? 20 : 26, pad, pad - 2, long, "font-weight:700")}${titled ? words(t.name, w ? 12.5 : 14.5, pad, pad + (w ? 22 : 30), long) : nothing}`
      : html`<div class="wkn" style=${`left:${f(pad - size * 0.05)}px;top:${f(pad + 2 - size * 0.262)}px;font-size:${size}px`}>${filmTime(left).map(([n, unit], i) => html`${i > 0 ? " " : ""}${n}<small style="font-size:.42em;opacity:.9">${unit}</small>`)}</div>${words(s.playing || !s.plays ? "left to watch" : "left, paused", w ? 12.5 : 15.5, pad, pad + 2 + digitsHigh(size) + (w ? 4 : 8), long)}`}
    <div style=${`position:absolute;left:${pad}px;right:${pad}px;bottom:${foot + bar}px;display:flex;align-items:flex-end;gap:8px`}><div class="col sp">${left === undefined ? sound : html`<div class="nm" style=${`font-size:${w ? 14.5 : 19}px`}>${titled ? s.title : t.name}</div>${titled && t.name !== "" ? html`<div class="sub" style=${`color:#ffffffdb;font-size:${w ? 12 : 14}px`}>${t.name}</div>` : nothing}`}</div>${s.plays ? html`<div class="wkb" style=${`width:${side}px;height:${side}px`}>${t.symbol(s.playing ? "pause.fill" : "play.fill", side * 0.4)}</div>` : nothing}</div>
    ${left === undefined ? nothing : html`<div style=${`position:absolute;left:${pad}px;bottom:${foot + (w ? 3 : 22)}px;width:${long}px;height:${thick}px;border-radius:9px;background:#ffffff47`}><div style=${`width:${f(long * share)}px;height:100%;border-radius:9px;background:#fff`}></div><i style=${`position:absolute;width:${thick * 2.6}px;height:${thick * 2.6}px;border-radius:50%;background:#fff;top:${-thick * 0.8}px;left:${f(clamp(long * share - thick * 1.3, 0, long - thick * 2.6))}px`}></i></div>
      ${w ? nothing : html`<div style=${`position:absolute;left:${pad}px;right:${pad}px;bottom:${foot - 2}px;display:flex;justify-content:space-between;font-size:13px;font-weight:500;line-height:17px`}>${s.volume === undefined ? html`<i></i>` : sound}${s.playing ? html`<div>Ends at ${clockWords(new Date(Date.now() + left * 60_000))}</div>` : nothing}</div>`}`}`;
}

// ── a machine ────────────────────────────────────────────────────────────

export interface TallWork { mode: "run" | "done" | "off"; word: string; phase: string; minutes: number | undefined; part: number | undefined; name: string; color: string; still: string; button: string }

export function tallAppliance(t: LiveDraw, s: TallWork): TemplateResult {
  const b = t.box,
    { h: H, watch: w } = b,
    run = s.mode === "run",
    done = s.mode === "done",
    base = done ? "#2fa65a" : s.color,
    pad = padOf(b);
  let [said, unit] = [s.word, ""];
  if (run && s.minutes !== undefined) [said, unit] = s.minutes < 100 ? [String(s.minutes), "min left"] : [`${Math.floor(s.minutes / 60)}:${String(s.minutes % 60).padStart(2, "0")}`, "h left"];
  else if (run && s.part !== undefined) [said, unit] = [String(Math.round(s.part * 100)), "%"];
  else if (run) said = s.phase;
  const digits = isNumber(said),
    top = footOf(b) + (w ? 44 : 26),
    high = (s.part ?? 0) * (H - top),
    end = !run || s.minutes === undefined || s.minutes >= 1440 ? "" : `Done at ${clockWords(new Date(Date.now() + s.minutes * 60_000))}`;
  const colors: Three = [mix(base, "#ffffff", 0.18), base, mix(base, DARK, 0.45)],
    deep: Pair = done ? [mix(base, DARK, 0.12), mix(base, DARK, 0.5)] : run ? [mix(base, DARK, 0.62), mix(base, DARK, 0.82)] : CALM;
  return html`${ground(deep)}${run && s.part !== undefined ? level(b, high, colors) : nothing}
    ${head(b, { number: said, unit, name: s.name, line: done ? s.still : run && said !== s.phase ? s.phase : "", tint: done ? "#fff" : mix(base, "#ffffff", 0.62), more: end, most: digits ? (w ? 46 : 88) : w ? 30 : 56, share: 0.62 })}
    ${done ? html`<div class="btn" style=${`position:absolute;${w ? "left" : "right"}:${w ? 10 : pad}px;bottom:${w ? 10 : pad}px;padding:0 ${w ? 12 : 16}px`}>${s.button}</div>` : nothing}`;
}

// ── the energy of a home ─────────────────────────────────────────────────

export interface TallEnergy {
  value: string; unit: string; name: string; line: string; spare: boolean; hasSun: boolean; now: { sun: number; home: number } | undefined;
  /** kW by the hour of today up to now. */
  hours: readonly { at: number; sun: number; home: number }[]; rise: number; set: number;
}

function skyStops(s: TallEnergy, until: number, room: number): string {
  const [night, dawn, day] = ["#141a44", "#9a5a92", "#2b72b8"];
  const color = (hour: number): string => {
    const up = Math.min((hour - s.rise) / 1.5, (s.set - hour) / 1.5);
    return up <= -1 ? night : up >= 1 ? day : up < 0 ? mix(night, dawn, up + 1) : mix(dawn, day, up);
  };
  return Array.from({ length: 25 }, (_, i) => `${color(Math.min(until, ((i / 24) * until) / room))} ${f((i / 24) * 100)}%`).join(",");
}

export function tallEnergy(t: LiveDraw, s: TallEnergy): TemplateResult {
  const b = t.box,
    { w: W, h: H, watch: w } = b,
    room = W * (w ? 0.65 : 0.73),
    top = footOf(b) + (w ? 46 : 22),
    foot = H - (w ? 8 : 12),
    until = s.hours.at(-1)?.at ?? 21,
    from = Math.min(s.hours[0]?.at ?? 0, until - 0.5),
    peak = Math.max(0.3, ...s.hours.map((one) => Math.max(one.sun, one.home))),
    y = (v: number) => foot - (foot - top) * clamp(v / peak, 0, 1),
    x = (at: number) => (room * (at - from)) / (until - from),
    id = artId("wkd"),
    digits = isNumber(s.value);
  /** Its area, its line and its end, each over those of the other. */
  const curve = (key: "sun" | "home", color: string, light: string): [string, string, string] => {
    const p = s.hours.map((one): [number, number] => [f(x(one.at)), f(y(one[key]))]),
      last = p.at(-1)!,
      dot = w ? 4 : 6;
    // Level where it turns, so the line never leaves its two hours.
    const rise = p.slice(1).map(([px, py], i) => (py - p[i]![1]) / Math.max(0.1, px - p[i]![0])),
      lean = p.map((_, i) => { const [a, z] = [rise[i - 1] ?? 0, rise[i] ?? 0]; return a * z <= 0 ? 0 : (2 * a * z) / (a + z); }),
      d = p.map(([px, py], i) => {
        if (i === 0) return `M${px} ${py}`;
        const [ax, ay] = p[i - 1]!, third = (px - ax) / 3;
        return `C${f(ax + third)} ${f(ay + lean[i - 1]! * third)} ${f(px - third)} ${f(py - lean[i]! * third)} ${px} ${py}`;
      }).join("");
    return [`<defs>${lg(`${id}${key}`, [0, color, 0.92], [1, color, 0.55])}</defs><path d="${d}V${f(H)}H0z" fill="url(#${id}${key})"/>`, `<path d="${d}" fill="none" stroke="${light}" stroke-width="${w ? 2 : 3}" stroke-linecap="round" stroke-linejoin="round"/>`, `<circle cx="${last[0]}" cy="${last[1]}" r="${dot * 1.55}" fill="${color}"/><circle cx="${last[0]}" cy="${last[1]}" r="${dot}" fill="#fff"/>`];
  };
  const labels = (): TemplateResult | typeof nothing => {
    if (s.now === undefined || s.hours.length < 2) return nothing;
    const high = w ? 15 : 19,
      size = w ? 12 : 14.5,
      left = room + (w ? 8 : 15),
      px = W - left - 3,
      kw = (v: number) => (v >= 9.95 ? v.toFixed(0) : v.toFixed(1));
    let [home, sun] = [y(s.now.home), y(s.now.sun)];
    if (s.hasSun && Math.abs(home - sun) < high) {
      const middle = Math.min(H - high * 1.2, Math.max(top + high * 0.5, (home + sun) / 2));
      [home, sun] = sun <= home ? [middle + high / 2, middle - high / 2] : [middle - high / 2, middle + high / 2];
    }
    const place = (at: number) => Math.min(H - high - 3, at - high / 2);
    return html`${s.hasSun ? words(`Sun ${kw(s.now.sun)}`, size, left, place(sun), px, "color:#ffdd8a") : nothing}${words(`Home ${kw(s.now.home)}`, size, left, place(home), px)}`;
  };
  // The larger one stands behind.
  const sum = (key: "sun" | "home") => s.hours.reduce((all, one) => all + one[key], 0),
    day = s.hours.length < 2 ? [] : [...(s.hasSun ? [curve("sun", "#ffb52e", "#ffdd8a")] : []), curve("home", "#3e7bea", "#bbd8ff")];
  if (sum("home") > sum("sun")) day.reverse();
  return html`<div class="wkg" style=${`background:linear-gradient(#00000024,#0000 50%,#00000038),linear-gradient(98deg,${skyStops(s, until, room / W)})`}></div>
    ${s.hours.length < 2 ? nothing : scene(b, [0, 1, 2].map((part) => day.map((one) => one[part]!).join("")).join(""))}
    ${head(b, { number: s.value, unit: s.unit, name: s.name, line: s.line, tint: s.spare ? "#ffdd8a" : "#ffffffe6", ...(digits ? {} : { most: w ? 22 : 34 }), share: 0.56 })}${labels()}`;
}

// ── a game ───────────────────────────────────────────────────────────────

export interface TallTeam { name: string; short: string; score: string | undefined; note: string; ground: string; lost: boolean; ball: boolean }
export interface TallGame { before: boolean; long: boolean; big: string; line: string; teams: readonly [TallTeam, TallTeam] }

export function tallGame(t: LiveDraw, s: TallGame, ball: TemplateResult, count: number): TemplateResult {
  const b = t.box,
    { w: W, h: H, watch: w } = b,
    band = H * (s.before ? (w ? 0.46 : 0.42) : w ? 0.29 : 0.27),
    high = H - band,
    half = W / 2,
    pad = padOf(b),
    most = (w ? Math.min(66, high * 0.62) : Math.min(132, high * 0.66)) * (s.long ? 0.74 : 1),
    label = w ? (s.before ? 16 : 13.5) : s.before ? 21 : 17;
  const side = (one: TallTeam, i: number) => {
    const px = half - pad * 1.2 - (one.ball ? (w ? 18 : 25) : 0);
    return html`<div class="wkc" style=${`left:${f(i * half)}px;top:0;width:${f(half)}px;height:${f(high)}px;background:linear-gradient(${mix(one.ground, "#ffffff", 0.06)},${mix(one.ground, "#05070a", 0.38)})`}>${one.lost ? html`<div class="wkg" style="background:#00000073"></div>` : nothing}
      <div style=${`position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;${one.lost ? "opacity:.66" : ""}`}><div style=${`display:flex;align-items:center;gap:${w ? 4 : 6}px;font-size:${label}px;font-weight:600;line-height:1.2;white-space:nowrap`}>${firstFit(px, label, one.name, one.short)}${one.ball ? ball : nothing}</div>
      ${s.before ? (one.note === "" ? nothing : html`<div style=${`font-size:${w ? 11.5 : 13.5}px;font-weight:500;opacity:.86;margin-top:${w ? 1 : 4}px;white-space:nowrap`}>${one.note}</div>`)
        : html`<div style=${`font-size:${f(sizeFor(one.score ?? "", half - pad, most))}px;font-weight:700;letter-spacing:-.045em;line-height:.86;padding-top:.06em`}>${one.score ?? ""}</div>`}</div></div>`;
  };
  const clock = w ? (s.before ? 27 : s.line === "" ? 24 : 20) : s.before ? 48 : s.line === "" ? 38 : 32,
    parts = /^\d/.test(s.big) ? s.big.split(" ") : [s.big],
    fits = Math.min(clock, (W - pad * 2) / (parts.reduce((sum, one) => sum + one.length * (/^\d/.test(one) || parts.length === 1 ? 0.6 : 0.32) + 0.12, 0) || 1));
  return html`<div class="wkg" style="background:#12151c"></div>${s.teams.map(side)}
    <div style=${`position:absolute;left:${pad}px;right:${pad}px;top:${f(high)}px;height:${f(band)}px;display:flex;flex-direction:column;align-items:center;justify-content:center`}>
      <div style=${`font-size:${f(fits)}px;font-weight:700;letter-spacing:-.03em;line-height:1.2;white-space:nowrap`}>${parts.map((one, i) => (/^\d/.test(one) || parts.length === 1 ? html`${i > 0 ? " " : ""}${one}` : html`<small style="font-size:.5em;font-weight:500;letter-spacing:0"> ${one}</small>`))}</div>
      ${s.line === "" ? nothing : html`<div style=${`font-size:${w ? 12 : 14.5}px;font-weight:500;opacity:.86;line-height:1.2;white-space:nowrap`}>${s.line}</div>`}</div>
    ${count > 1 ? html`<div class="dots" style=${`right:${pad}px;top:${f(high + band / 2 - 3)}px`}>${Array.from({ length: count }, (_, i) => html`<i class=${i === 0 ? "o" : ""}></i>`)}</div>` : nothing}`;
}

export const TALL_STYLES = worksKit(["climate", "room", "tv", "appliance", "energy", "gamescore"]);
