// The baby's log as the top of a page: how long since the last bottle, asleep or
// awake and since when, and the three buttons. The app's is `LiveBabyTall.swift`.

import { type TemplateResult, html, nothing } from "lit";
import type { LivePicture } from "../kit.js";
import { clockWords } from "../words.js";
import { REST, f, ground, rnd, scene, times, wordsWidth } from "./calm-kit.js";
import type { LiveBox } from "./calm-kit.js";

export const isTallBaby = (b: LiveBox): boolean => b.w >= (b.watch ? 170 : 300) && b.h >= (b.watch ? 180 : 236);

export interface BabyTall {
  name: string;
  /** "1", "h", "50", "m"; one word where there is no time. */
  span: readonly (readonly [number: string, unit: string])[];
  line: string;
  /** Undefined: nobody wrote a sleep down. */
  asleep: boolean | undefined;
  since: Date | undefined;
  missing: readonly [words: string, more: string] | undefined;
  buttons: readonly { word: string; more: string; picture: TemplateResult }[];
}

/** Night with a moon asleep, morning with the sun awake. */
function sky(b: LiveBox, asleep: boolean, long: boolean): string {
  const w = b.watch, r = w ? 24 : long ? 44 : 52, x = b.w - r * 1.3, y = w ? 34 : 84;
  if (!asleep) return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * (w ? 1.28 : 1.38))}" fill="#ffd98a" opacity=".14"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="#ffd98a"/>`;
  const stars = times(w ? 12 : 26, (i) => { const sx = b.w * ((w ? 0.68 : 0.6) + (w ? 0.32 : 0.4) * rnd(i + 11)), sy = (w ? 60 : 165) * rnd(i + 123); return Math.hypot(sx - x, sy - y) < r * 1.25 ? "" : `<circle cx="${f(sx)}" cy="${f(sy)}" r="${[0.8, 1.1, 1.5][i % 3]}" fill="#fff" opacity="${f(0.3 + 0.5 * rnd(i + 37))}"/>`; }).join("");
  // The disc less another one beside it, as one outline.
  const R = r * 0.86, dx = -r * 0.42, dy = -r * 0.3, d = Math.hypot(dx, dy), a = (r * r - R * R + d * d) / (2 * d), h = Math.sqrt(r * r - a * a), mx = x + (a * dx) / d, my = y + (a * dy) / d;
  const one = `${f(mx - (h * dy) / d)} ${f(my + (h * dx) / d)}`, two = `${f(mx + (h * dy) / d)} ${f(my - (h * dx) / d)}`;
  return `${stars}<path d="M${one}A${f(r)} ${f(r)} 0 1 1 ${two}A${f(R)} ${f(R)} 0 0 0 ${one}z" fill="#dad3ff"/>`;
}

export function babyTall(b: LiveBox, s: BabyTall): LivePicture {
  const w = b.watch, edge = w ? 10 : 16, gone = s.missing !== undefined, isWord = s.span.length === 1 && s.span[0]![1] === "", long = s.span.map(([n]) => n).join("").length > 4;
  const vars = gone ? ground(REST) : s.asleep === true ? ground([[0, "#15123f"], [0.6, "#2a2169"], [1, "#402f85"]]) : s.asleep === false ? ground([[0, "#1f4c88"], [0.55, "#57649a"], [1, "#b97460"]]) : ground([[0, "#2c3150"], [1, "#1e2136"]]);
  const say = (said: string, size: number, style = "") => (said === "" ? nothing : html`<div style=${`font-size:${f(size)}px;font-weight:600;line-height:1.2;white-space:nowrap;letter-spacing:-.01em;${style}`}>${said}</div>`), fit = (said: string, size: number, px: number) => Math.max(w ? 11 : 12, Math.min(size, (size * px) / Math.max(1, wordsWidth(said, size))));
  const size = w ? (isWord ? 28 : long ? 36 : 42) : isWord ? 50 : long ? 66 : 76, px = b.w - 2 * edge;
  const big = html`<div style=${`font-size:${size}px;font-weight:600;letter-spacing:-.03em;line-height:.78;height:${f(size * 0.78)}px;margin-top:${w ? 3 : 6}px;white-space:nowrap`}>${s.span.map(([number, unit], i) => html`<span style=${i === 0 ? "" : "margin-left:.14em"}>${number.trim()}</span>${unit === "" ? nothing : html`<small style="font-size:.42em;opacity:.8;letter-spacing:0;margin-left:.1em">${unit.trim()}</small>`}`)}</div>`;
  const state = s.since === undefined ? "" : `${s.asleep === true ? "Asleep" : "Awake"} since ${clockWords(s.since)}`;
  const words = gone ? html`${say(s.missing![0], w ? 20 : 30, `margin-top:${w ? 6 : 10}px`)}${say(s.missing![1], w ? 11.5 : 12.5, "opacity:.85")}` : html`${big}${say(s.line, fit(s.line, w ? 12 : 15, px), `opacity:.88;margin-top:${isWord ? (w ? 6 : 12) : w ? 3 : 7}px`)}${say(state, w ? 14 : 19, `color:${s.asleep === true ? "#cfc6ff" : "#ffe3b0"};margin-top:${w ? 3 : 9}px`)}`;
  const button = (one: BabyTall["buttons"][number]) => html`<div style=${`flex:1 1 0;min-width:0;height:${w ? 58 : 54}px;border-radius:${w ? 13 : 16}px;background:#ffffff26;display:flex;align-items:center;gap:${w ? 3 : 8}px;${w ? "flex-direction:column;justify-content:center" : "padding:0 3px 0 9px"}${gone ? ";opacity:.5" : ""}`}><div style=${`width:${w ? 32 : 30}px;height:${w ? 30 : 38}px;display:grid;place-items:center;flex:none`}>${one.picture}</div><div style="min-width:0">${say(one.word, w ? 12.5 : 15)}${w ? nothing : say(one.more, 12.5, "opacity:.82;font-weight:500")}</div></div>`;
  return { cls: gone ? "dim" : "", vars, body: html`${gone || s.asleep === undefined ? nothing : scene(b, sky(b, s.asleep, long))}<div style=${`position:absolute;left:${edge}px;top:${w ? 8 : 14}px;color:#fff`}>${say(s.name, w ? 13 : 17)}${words}</div><div style=${`position:absolute;left:${w ? 6 : 10}px;right:${w ? 6 : 10}px;bottom:${w ? 6 : 10}px;display:flex;gap:${w ? 5 : 8}px;color:#fff`}>${s.buttons.map(button)}</div>` };
}
