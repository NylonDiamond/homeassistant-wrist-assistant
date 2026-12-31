// The day as a ring, and an airfield's wind sock. Boards 17N and 17O of the mock.

import { type TemplateResult, html, nothing } from "lit";
import { clockParts, spanWords } from "../around.js";
import { type Sun, sunOf } from "../days-dates.js";
import type { LivePlain } from "../dress/plain.js";
import { sizeFor } from "../fit.js";
import { type LiveDraw, type LiveStill, artId, isGone, numberOf } from "../kit.js";
import { hourNow, textOf } from "../words.js";
import { N, type Ramp, behind, count, dayWords, down, knots, lin, mix, picture, rad, ramp, room, said, smooth, tile } from "./sky-kit.js";

// ── the day as a ring ────────────────────────────────────────────────────

const WINTER: Ramp = [[0, "#0a1130"], [5.6, "#131c46"], [6.6, "#4a4478"], [7.25, "#f0a06a"], [8.2, "#8fb9e8"], [12, "#4d9bf0"], [15.4, "#8fb9e8"], [16.63, "#ff9c55"], [17.4, "#5b4480"], [18.4, "#151d49"], [24, "#0a1130"]];
const turned = (h: number) => ((h % 24) + 24) % 24;

/** The colors of the sky from midnight to midnight. */
export function ringOf(s: Pick<Sun, "sr" | "light">, dawn?: number, dusk?: number): Ramp {
  if (s.light === 0 || s.light >= 24) {
    const [low, top] = s.light === 0 ? ["#0a1130", "#131c46"] : ["#8fb9e8", "#4d9bf0"];
    return [[0, low], [12, top], [24, low]];
  }
  const [rise, set] = [s.sr, s.sr + s.light];
  /** Hours of light before the rise and after the set. */
  const span = (hours: number | undefined) => (hours !== undefined && hours > 0.05 && hours < 4 ? hours : 0.5);
  const before = span(dawn === undefined ? undefined : turned(rise - dawn));
  const after = span(dusk === undefined ? undefined : turned(dusk - set));
  const edge = Math.min(1, s.light / 4);
  const all = ([[rise - before - 0.5, "#0a1130"], [rise - before / 2, "#4a4478"], [rise, "#f0a06a"], [rise + edge, "#8fb9e8"], [(rise + set) / 2, "#4d9bf0"], [set - edge, "#8fb9e8"], [set, "#ff9c55"], [set + after, "#5b4480"], [set + after + 1, "#151d49"], [set + after + 2, "#0a1130"]] as const)
    .map(([h, color]) => [turned(h), color] as const).sort((a, b) => a[0] - b[0]);
  const [first, last] = [all[0]!, all.at(-1)!];
  const gap = first[0] + 24 - last[0];
  const middle = gap > 0 ? mix(last[1], first[1], (24 - last[0]) / gap) : first[1];
  return [[0, middle], ...all, [24, middle]];
}

interface DayNow { hour: number; up: boolean; ring: Ramp; title: string; main: string; half: string; line: string }
const SAMPLE_DAY: DayNow = { hour: 21.683, up: false, ring: WINTER, title: "Sunrise", main: "7:15", half: "AM", line: "In 9 h 34 min" };

function dayNow(t: LiveDraw, now = new Date()): DayNow | undefined {
  if (t.sample) return SAMPLE_DAY;
  const entity = t.entity ?? t.state("sun.sun");
  const s = sunOf(entity, now);
  if (s === undefined) return undefined;
  const when = (key: string) => {
    const at = new Date(textOf(entity, key) ?? NaN);
    return Number.isFinite(at.getTime()) ? at : undefined;
  };
  const hour = (at: Date | undefined) => (at === undefined ? undefined : hourNow(at));
  const next = when(s.up ? "next_setting" : "next_rising");
  const title = s.up ? "Sunset" : "Sunrise";
  const about = { hour: s.h, up: s.up, ring: ringOf(s, hour(when("next_dawn")), hour(when("next_dusk"))) };
  // Weeks may go by to the next one: its day says more than a time.
  if (s.left === undefined || next === undefined) return { ...about, title: "", main: s.up ? "Sun all day" : "Dark all day", half: "", line: next === undefined ? "" : `${title} ${dayWords(next)}` };
  const { time, half } = clockParts(next.getHours() * 60 + next.getMinutes());
  return { ...about, title, main: time, half, line: `In ${spanWords(s.left * 60)}` };
}

export const sunclock: LiveStill = (t) => {
  const { watch: w, w: W, h: H } = t.box;
  const s = dayNow(t);
  const { hour, up, ring } = s ?? SAMPLE_DAY;
  const u = artId("sun");
  const [cx, cy, R0, th] = [W / 2, H / 2, Math.min(W, H) / 2 - (w ? 5 : 9), w ? 11 : 19];
  const at = (h: number, r: number): readonly [number, number] => {
    const a = (((h - 12) * 15 - 90) * Math.PI) / 180;
    return [N(cx + r * Math.cos(a)), N(cy + r * Math.sin(a))];
  };
  const [bx, by] = at(hour, R0 - th / 2);
  const inside = R0 - th;
  const colors = count(49, (i) => `${ramp(ring, (12 + i / 2) % 24)} ${N(i * 7.5)}deg`).join(",");
  const ticks = count(24, (h) => {
    const long = h % 6 === 0;
    return `<path d="M${at(h, inside - (w ? 3 : 5)).join(" ")}L${at(h, inside - (w ? (long ? 7 : 5) : long ? 12 : 8)).join(" ")}" stroke="#fff" stroke-opacity="${long ? 0.85 : 0.35}" stroke-width="${long ? 1.6 : 1}" stroke-linecap="round"/>`;
  }).join("");
  const orb = `${up ? `<circle cx="${bx}" cy="${by}" r="${w ? 17 : 30}" fill="url(#${u}g)"/>` : ""}<circle cx="${bx}" cy="${by}" r="${th / 2 + (w ? 1.5 : 2.5)}" fill="url(#${u}${up ? "s" : "m"})" stroke="#101218" stroke-width="${w ? 1.5 : 2.5}"/>${up ? "" : `<circle cx="${N(bx - (w ? 1 : 2))}" cy="${N(by - 1)}" r="${w ? 1.2 : 2}" fill="#8f99b8" opacity=".5"/><circle cx="${N(bx + (w ? 1.5 : 3))}" cy="${N(by + (w ? 1 : 2.5))}" r="${w ? 0.9 : 1.5}" fill="#8f99b8" opacity=".5"/>`}`;
  const drawn = `<defs>${rad(`${u}g`, [[0, "#ffd98a", 0.85], [1, "#ffb04d", 0]])}${rad(`${u}s`, [[0, "#fff"], [0.6, "#fff0c0"], [1, "#ffce5a"]])}${rad(`${u}m`, [[0, "#fff"], [1, "#c3cbe2"]], 'cx=".4" cy=".35"')}</defs><circle cx="${cx}" cy="${cy}" r="${N(R0)}" fill="none" stroke="#fff" stroke-opacity=".28"/><circle cx="${cx}" cy="${cy}" r="${N(inside)}" fill="none" stroke="#fff" stroke-opacity=".16"/>${ticks}${s === undefined ? "" : orb}`;
  const mask = `radial-gradient(circle,#0000 ${N(inside)}px,#000 ${N(inside + 0.8)}px)`;
  const art = html`${behind(`radial-gradient(circle at 50% 50%,${mix(ramp(ring, hour), "#101218", 0.45)},#101218 78%)`)}<div class="rg" style=${`left:${N(cx - R0)}px;top:${N(cy - R0)}px;width:${N(R0 * 2)}px;height:${N(R0 * 2)}px;background:conic-gradient(${colors});-webkit-mask:${mask};mask:${mask}`}></div>${picture(t.box, drawn)}`;
  /** The room between the lines, in the middle and a line above or below it. */
  const [px, edge] = [2 * (inside - (w ? 9 : 15)), 2 * (inside - (w ? 14 : 22))];
  if (s === undefined) {
    // The watch has room for the first two words.
    const lines = w ? ["No sun"] : ["No sun in", "Home Assistant"];
    return { cls: "gone", body: html`${art}<div class="ct mid">${lines.map((one) => said("nm", one, edge, w ? 12 : 14.5))}</div>` };
  }
  let words: TemplateResult;
  if (s.title === "") words = html`${said("nm", s.main, px, w ? 13 : 16)}${s.line === "" || w ? nothing : said("sub", s.line, edge, 12.5)}`;
  else if (w) words = html`${said("nm", s.title, edge, 13)}<div class="nm" style="color:#ffffffb0">${s.main}</div>`;
  else words = html`<div class="sub">${s.title}</div><div class="val" style=${`margin:2px 0 3px;font-size:${sizeFor(`${s.main} ${s.half}`, px + 10, 25)}px`}>${s.main}${s.half === "" ? nothing : html`<small> ${s.half}</small>`}</div>${said("sub", s.line, edge, 12.5)}`;
  return { body: html`${art}<div class="ct mid">${words}</div>` };
};

export const sunPlain = (t: LiveDraw): LivePlain => {
  const s = dayNow(t);
  const about = { icon: t.icon, name: t.name, unit: "", line: "", buttons: [], isGone: false } as const;
  if (s === undefined) return { ...about, kind: { is: "words" }, value: "No sun in Home Assistant", tone: "rest" };
  return { ...about, kind: { is: "dial", now: s.hour / 24, target: undefined }, name: s.title === "" ? t.name : s.title, value: s.half === "" ? s.main : `${s.main} ${s.half}`, line: s.line, tone: s.up ? "warm" : "rest" };
};

// ── a wind sock ──────────────────────────────────────────────────────────

const WAYS = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"];
/** Where the wind comes from, of degrees or letters: "northwest". */
export function wayOf(raw: unknown): string | undefined {
  const text = String(raw ?? "").trim();
  if (text === "") return undefined;
  const deg = Number(text);
  if (Number.isFinite(deg)) return WAYS[((Math.round(deg / 45) % 8) + 8) % 8];
  const letters = text.toUpperCase().replace(/[^A-Z]/g, "");
  const full = WAYS.indexOf(text.toLowerCase().replace(/[^a-z]/g, ""));
  if (full >= 0) return WAYS[full];
  if (!/^[NESW]{1,3}$/.test(letters)) return undefined;
  // Sixteen directions go to the nearest of eight.
  const at = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"].indexOf(letters);
  return at < 0 ? undefined : WAYS[Math.round(at / 2) % 8];
}
/** How far a joint hangs: about one band more stands up for every 3 knots. */
export const hangs = (joint: number, kn: number): number => 84 * (1 - smooth(1.5 * joint - 5, 1.5 * joint + 4, kn));

export const windsock: LiveStill = (t) => {
  const { watch: w, w: W, h: H } = t.box;
  const weather = t.entity?.entity_id.startsWith("weather.") === true;
  const speed = t.sample ? 11 : isGone(t.entity) ? undefined : numberOf(t.entity, weather ? "wind_speed" : undefined);
  const unit = t.sample ? "mph" : textOf(t.entity, weather ? "wind_speed_unit" : "unit_of_measurement") ?? "";
  const kn = speed === undefined ? 0 : unit === "" ? speed : knots(speed, unit);
  const from = t.role("direction").find((one) => !isGone(one));
  const way = t.sample ? "northwest" : wayOf(weather ? t.entity?.attributes?.wind_bearing : undefined) ?? wayOf(from?.state);
  const u = artId("sock");
  const n = 10;
  const sl = Math.min((W - (w ? 28 : 44)) / 5.15, H * 0.22) / 2;
  const r0 = sl * 1.1;
  const [px, py] = [w ? 14 : 22, Math.max(r0 + (w ? 8 : 14), H * 0.2)];
  const all = count(n, (i) => hangs(i, kn));
  const band = (i: number): string => {
    if (i === n) return "";
    const [a, c] = [r0 * (1 - i * 0.056), r0 * (1 - (i + 1) * 0.056)];
    return `<g transform="translate(${i > 0 ? N(sl) : 0} 0) rotate(${N(all[i]! - (i > 0 ? all[i - 1]! : 0))})">${band(i + 1)}<path d="M0 ${N(-a)}L${N(sl + 0.4)} ${N(-c)}V${N(c)}L0 ${N(a)}${i > 0 ? `A${N(a)} ${N(a)} 0 0 1 0 ${N(-a)}` : ""}z" fill="url(#${u}${(i >> 1) % 2 === 0 ? "o" : "w"})"/>${i > 0 ? "" : `<ellipse rx="${N(r0 * 0.3)}" ry="${N(r0)}" fill="#8c3710"/><ellipse rx="${N(r0 * 0.3)}" ry="${N(r0)}" fill="none" stroke="#e8ebf0" stroke-width="${w ? 1.4 : 2}"/>`}${i === n - 1 ? `<ellipse cx="${N(sl)}" rx="${N(c * 0.28)}" ry="${N(c)}" fill="#a84614"/>` : ""}</g>`;
  };
  const cloud = (x: number, y: number, z: number, o: number) => `<g transform="translate(${N(x)} ${N(y)}) scale(${N(z)})" opacity="${o}"><path d="M-40 8Q-44-4-28-5Q-22-20-6-14Q6-26 20-13Q38-13 38 0Q46 8 34 9H-34Q-39 9-40 8z" fill="#fff"/></g>`;
  const drawn = `<defs>${lin(`${u}o`, [[0, "#ff9a55"], [0.45, "#f2702a"], [1, "#b8450f"]])}${lin(`${u}w`, [[0, "#fff"], [0.5, "#eef0f4"], [1, "#a9b3c4"]])}${lin(`${u}p`, [[0, "#fff"], [0.4, "#d3d9e3"], [1, "#7e8797"]], 1, 0)}</defs>${cloud(W * 0.22, H * 0.42, w ? 0.54 : 0.9, 0.28)}${cloud(W * 0.66, H * 0.62, w ? 0.36 : 0.6, 0.22)}
    <path d="M${N(px - (w ? 1.3 : 2))} ${N(py - r0 - (w ? 3 : 6))}h${w ? 2.6 : 4}V${H}h-${w ? 2.6 : 4}z" fill="url(#${u}p)"/><circle cx="${px}" cy="${N(py - r0 - (w ? 3 : 6))}" r="${w ? 2.2 : 3.4}" fill="#ffd469"/><g transform="translate(${px + (w ? 5 : 8)} ${N(py)})">${band(0)}</g>`;
  const whole = Math.round(speed ?? 0);
  const line = whole < 1 ? "Calm" : way === undefined ? "" : `From the ${way}`;
  const words = html`<div class="pad"><div class="end" style="text-align:right"><div class="val ink">${whole}${unit === "" ? nothing : html`<small> ${unit}</small>`}</div>${w || line === "" ? nothing : said("sub ink", line, room(t.box) - 14, 12.5, "margin-top:3px")}</div></div>`;
  return tile(t, speed === undefined, html`${down("#2f62a8", "#7fa9d6")}${picture(t.box, drawn)}<div class="foot" style="background:linear-gradient(transparent,#123058c0)"></div>`, words);
};

export const DIAL_STYLES = `
.k-sunclock .rg{position:absolute;border-radius:50%}.k-sunclock .ct{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;text-align:center}.k-sunclock .ct>*{overflow:visible}`;
