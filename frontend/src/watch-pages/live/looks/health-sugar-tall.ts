// Blood sugar as the top of a page: the number across a room and the day so far
// under it, with the usual day behind its line. The app's is
// `LiveSugarTall.swift`. A still does not read the history: only the picture of
// its kind has a line.

import { html, nothing } from "lit";
import type { LivePicture } from "../kit.js";
import { REST, dot, f, firstFit, ground, scene, smooth, wordsWidth } from "./calm-kit.js";
import type { LiveBox, LiveDraw } from "./calm-kit.js";
import { artId, clockWords } from "./machines-kit.js";
import type { Sugar } from "./health-sugar.js";

export const isTallSugar = (b: LiveBox): boolean => b.w >= (b.watch ? 170 : 300) && b.h >= (b.watch ? 140 : 236);

/** The mock's day, by the half hour from midnight. */
const DAY = [112, 108, 107, 105, 104, 102, 101, 100, 101, 103, 106, 110, 114, 122, 141, 158, 163, 152, 136, 122, 113, 107, 103, 104, 118, 143, 161, 155, 139, 124, 114, 108, 104, 101, 100, 104, 121, 148, 159, 146, 130, 119, 113];
const LOOKS = {
  in: { stops: [[0, "#0d3b3a"], [0.55, "#0b2a2d"], [1, "#081b20"]], light: "#3fe0a8", word: "#7df0c4", ring: "#5eeab4" },
  high: { stops: [[0, "#43331a"], [0.55, "#2e2415"], [1, "#1e1810"]], light: "#f6bb55", word: "#f6bb55", ring: "#ffd479" },
  low: { stops: [[0, "#4a2622"], [0.55, "#331b1a"], [1, "#211314"]], light: "#ff8e7c", word: "#ff8e7c", ring: "#ff8e7c" },
} as const;
const ARROW = "M-41 0H35M5 -33L38 0L5 33";

/** What the words beside the number are: `old` is how old it is. */
export interface SugarWords { name: string; zone: string; ago: string; short: string; old: string }

export function sugarTall(t: LiveDraw, s: Sugar, words: SugarWords): LivePicture {
  const b = t.box, w = b.watch, { w: W, h: H } = b, id = artId("gt"), none = s.value === undefined, gray = none || s.old, look = LOOKS[s.zone], edge = w ? 10 : 16;
  const now = t.sample ? new Date(2026, 11, 16, 21, 41) : new Date(), minutes = Math.max(720, now.getHours() * 60 + now.getMinutes()), u = s.unit === "mmol/L" ? 18.0182 : 1, v = s.value ?? 0;
  // One over its limit goes higher, and still stays under the words.
  const low = none ? s.low : Math.min(s.low, v), high = none ? s.high : Math.max(s.high, v), x1 = W - (w ? 36 : 50), y1 = H - (w ? 24 : 34), y0 = H * (high > s.high ? (w ? 0.49 : 0.44) : w ? 0.54 : 0.5);
  const y = (value: number): number => y1 - ((y1 - y0) * (value - low)) / (high - low), x = (ago: number): number => x1 - (x1 * ago) / minutes;
  const hasPast = s.past.length > 0, day = hasPast ? [...DAY.slice(0, -1).map((value, i) => [(x1 * i) / (DAY.length - 1), y(value / u)] as const), [x1, y(v)] as const] : [];
  const band = hasPast ? `<path d="${smooth(day.map(([px], i) => [px, y((DAY[Math.max(0, i - 1)]! * 1.13) / u)] as const))}${smooth(day.map(([px], i) => [px, y((DAY[Math.max(0, i - 1)]! * 0.88) / u)] as const).reverse()).replace("M", "L")}z" fill="#8ff5d2" opacity=".2" filter="url(#${id}b)"/>` : "";
  const line = hasPast ? `<g mask="url(#${id}m)"><path d="${smooth(day)}V${f(H)}H0z" fill="url(#${id}a)"/>${band}</g><path d="${smooth(day)}" fill="none" stroke="url(#${id}l)" stroke-width="${w ? 2.6 : 3.6}" stroke-linecap="round" stroke-linejoin="round"/>` : "";
  const at = none ? "" : `${s.old ? "" : `<circle cx="${f(x(s.ago))}" cy="${f(y(v))}" r="${w ? 10 : 15}" fill="#fff" opacity=".2"/>`}${dot(x(s.ago), y(v), w ? 3.4 : 5.2, gray ? "#a9adb6" : look.ring)}`;
  const label = (px: number, py: number, said: string, end = "end"): string => `<text x="${f(px)}" y="${f(py + 4)}" text-anchor="${end}">${said}</text>`, figure = (value: number): string => (s.unit === "mmol/L" ? value.toFixed(1) : String(Math.round(value)));
  let hours = "";
  const hour = new Date(now);
  hour.setMinutes(0, 0, 0);
  while (hour.getHours() % 6 !== 0) hour.setHours(hour.getHours() - 1);
  for (; (now.getTime() - hour.getTime()) / 60_000 < minutes; hour.setHours(hour.getHours() - 6)) {
    const said = hour.getHours() === 0 ? "Midnight" : hour.getHours() === 12 ? "Noon" : clockWords(hour).replace(/:00(?= )/, ""), px = x((now.getTime() - hour.getTime()) / 60_000), half = wordsWidth(said, 12) / 2;
    if (px - half > (w ? 7 : 14) && px + half < W - (w ? 7 : 22 + wordsWidth(s.unit, 12))) hours += label(px, H - (w ? 10 : 15), said, "middle");
  }
  const limits = `<path d="M0 ${f(y(s.high))}H${f(x1 + (w ? 5 : 10))}M0 ${f(y(s.low))}H${f(x1 + (w ? 5 : 10))}" stroke="#fff" stroke-opacity=".3" stroke-width="1.5" stroke-linecap="round" stroke-dasharray=".1 ${w ? 4.5 : 6}"/>${label(W - (w ? 7 : 14), y(s.high), figure(s.high))}${label(W - (w ? 7 : 14), Math.min(y(s.low), H - (w ? 23 : 29)), figure(s.low))}${w ? "" : label(W - 14, H - 15, s.unit)}`;
  const drawn = scene(b, `<defs><filter id="${id}b" x="-.05" y="-.2" width="1.1" height="1.4"><feGaussianBlur stdDeviation="${w ? 1.2 : 2}"/></filter><linearGradient id="${id}a" gradientUnits="userSpaceOnUse" x1="0" y1="${f(y0)}" x2="0" y2="${f(H)}"><stop stop-color="#5eeab4" stop-opacity=".42"/><stop offset="1" stop-color="#5eeab4" stop-opacity=".12"/></linearGradient><linearGradient id="${id}l" gradientUnits="userSpaceOnUse" x1="0" y1="${f(y(s.high))}" x2="0" y2="${f(y(s.low))}"><stop stop-color="#ffd479"/><stop offset=".3" stop-color="#5eeab4"/><stop offset=".96" stop-color="#5eeab4"/><stop offset="1" stop-color="#ff8e7c"/></linearGradient><linearGradient id="${id}f" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${f(x1)}" y2="0"><stop offset=".7" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="0" width="${f(W)}" height="${f(H)}"><rect width="${f(x1)}" height="${f(H)}" fill="url(#${id}f)"/></mask></defs>${line}${limits}${hours}${at}`);

  const vars = gray ? ground(REST) : ground(look.stops, 180, { color: look.light, strength: 0.4, x: 0.94, y: 0.66, wide: 0.62, high: 0.62 });
  const say = (said: string, size: number, style = "") => (said === "" ? nothing : html`<div style=${`font-size:${size}px;font-weight:600;line-height:1.2;white-space:nowrap;letter-spacing:-.01em;${style}`}>${said}</div>`);
  const size = w ? 48 : s.figure.length > 3 ? 76 : 84, plate = w ? 22 : 32, a = s.trend;
  const number = html`<div style=${`font-size:${size}px;font-weight:600;letter-spacing:-.042em;line-height:.76;height:${f(size * 0.76)}px;font-variant-numeric:tabular-nums${s.old ? ";opacity:.62" : ""}`}>${s.figure}</div>`;
  const arrow = a === undefined ? nothing : html`<div style=${`width:${plate}px;height:${plate}px;border-radius:50%;flex:none;background:${look.word}33;color:${look.word}`}>${scene({ ...b, w: plate, h: plate }, `<g transform="translate(${plate / 2} ${plate / 2}) scale(${f((plate * 0.56) / 100 * (a[1] ? 0.8 : 1))}) rotate(${a[0]})" fill="none" stroke="currentColor" stroke-width="19" stroke-linecap="round" stroke-linejoin="round">${a[1] ? `<path d="${ARROW}" transform="translate(0 -34)"/><path d="${ARROW}" transform="translate(0 34)"/>` : `<path d="${ARROW}"/>`}</g>`)}</div>`;
  const left = W - 2 * edge - wordsWidth(s.figure, size) - (a === undefined ? 0 : plate + 14) - 12;
  if (w) return { cls: none ? "na" : "", vars, body: html`${drawn}<div style=${`position:absolute;left:${edge}px;right:${edge}px;top:8px`}><div class="row" style="height:17px;justify-content:space-between;gap:6px">${s.old ? say(words.old, 15.5) : say(firstFit(W - 2 * edge - 44, 13, words.name, ""), 13)}${gray ? nothing : say(words.short, 11.5, "opacity:.8;font-weight:500")}</div><div class="row" style="height:40px;margin-top:5px;gap:8px">${none ? say("No reading", 24, "opacity:.75") : html`${number}${arrow}<div style="flex:1"></div>${s.old ? nothing : say(words.zone, 12, `color:${look.word}`)}`}</div></div>` };
  if (none) return { cls: "na", vars, body: html`${drawn}<div style="position:absolute;left:16px;top:14px">${say("No reading", 34, "opacity:.75")}${say(words.name, 14.5)}</div>` };
  return { vars, body: html`${drawn}<div class="row" style=${`position:absolute;left:16px;right:16px;top:14px;align-items:flex-start;gap:12px`}><div class="row" style="gap:14px;padding-top:6px">${number}${arrow}</div><div style="flex:1;display:flex;flex-direction:column;align-items:flex-end;gap:2px">${s.old ? html`${say(words.old, wordsWidth(words.old, 23) > left ? 17 : 23)}${say(words.name, 14.5)}` : html`${say(words.name, wordsWidth(words.name, 17) > left ? 14 : 17)}${say(words.zone, 14.5, `color:${look.word}`)}${say(words.ago, 12.5, "opacity:.75;font-weight:500")}`}</div></div>` };
}
