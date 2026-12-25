// What the stills of days.ts, things.ts and upkeep.ts share: the mocks' switch,
// round keys and dark foot (0-lib.js of the second round), the sky of an hour,
// and a clock's hour apart from its AM or PM.

import { type TemplateResult, html } from "lit";
import type { LiveEntity } from "../live-tiles.js";
import { isGone, numberOf } from "./kit.js";

export const toggle = (on: boolean): TemplateResult => html`<div class=${`tg${on ? " o" : ""}`}><i></i></div>`;

/** The dark at the foot of a drawing, for the words on it. */
export const foot = (px: number): TemplateResult => html`<div class="foot" style=${`height:${px}px`}></div>`;

type Color = readonly [number, number, number];
/** The sky from the top down, by the hour of a day with sunrise at 7:15 and
 * sunset at 4:38 PM. */
const SKY: readonly (readonly [hour: number, top: Color, low: Color])[] = [
  [0, [11, 16, 48], [28, 38, 88]], [5, [24, 30, 78], [92, 72, 128]], [6.5, [74, 84, 150], [240, 150, 104]], [8, [84, 146, 214], [238, 206, 168]],
  [12, [58, 140, 220], [150, 204, 240]], [17, [86, 96, 164], [242, 158, 96]], [19, [26, 30, 76], [86, 70, 130]], [24, [11, 16, 48], [28, 38, 88]],
];
export function skyAt(hour: number): readonly [string, string] {
  let i = 0;
  while (i < SKY.length - 2 && hour > SKY[i + 1]![0]) i++;
  const [a, b] = [SKY[i]!, SKY[i + 1]!];
  const f = Math.max(0, Math.min(1, (hour - a[0]) / (b[0] - a[0])));
  const mix = (from: Color, to: Color) => `rgb(${from.map((v, k) => Math.round(v + (to[k]! - v) * f)).join(",")})`;
  return [mix(a[1], b[1]), mix(a[2], b[2])];
}

/** "6:45" and "AM", or "06:45" and nothing, as the person's own clock writes it. */
export function clockParts(minutes: number): { time: string; half: string } {
  const parts = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).formatToParts(new Date(2026, 0, 5, Math.floor(minutes / 60), minutes % 60));
  return { time: parts.filter((one) => one.type !== "dayPeriod").map((one) => one.value).join("").trim(), half: parts.find((one) => one.type === "dayPeriod")?.value ?? "" };
}

/** How long, to the minute: "1 h 20 min", "48 min"; only hours from ten on,
 * and days from two on. */
export function spanWords(minutes: number): string {
  const m = Math.max(1, Math.round(minutes));
  if (m < 60) return `${m} min`;
  if (m >= 2880) return `${Math.floor(m / 1440)} days`;
  return `${Math.floor(m / 60)} h${m % 60 === 0 || m >= 600 ? "" : ` ${m % 60} min`}`;
}

/** A name without the words that say what its entity measures: "Monstera Soil
 * Moisture" is "Monstera". */
export function bareName(name: string, words: RegExp): string {
  const bare = name.replace(words, " ").replace(/\s+/g, " ").replace(/^[\s,.:-]+|[\s,.:-]+$/g, "");
  return bare === "" ? name : bare;
}

/** Those of them that answer. */
export const answering = (list: readonly LiveEntity[]): LiveEntity[] => list.filter((one) => !isGone(one));

/** The first number any of them holds. */
export const firstNumber = (...list: (LiveEntity | undefined)[]): number | undefined => list.map((one) => (isGone(one) ? undefined : numberOf(one))).find((n) => n !== undefined);

/** The mocks' own words for these parts, under `.ar` so they meet no other face. */
export const AROUND_STYLES = `
.ar .sg{display:flex;gap:7px}.ar .sg>div{flex:1 1 0;min-width:0;height:40px;border-radius:14px;background:#ffffff1f;display:grid;place-items:center;color:#ffffffd8}
.ar .pad.r{flex-direction:row;align-items:center;gap:11px;padding:0 12px}.wx .ar .pad.r{gap:8px;padding:0 9px}
.ar .tg{width:52px;height:32px;border-radius:16px;background:#ffffff2b;position:relative;flex:none}.ar .tg i{position:absolute;left:3px;top:3px;width:26px;height:26px;border-radius:50%;background:#fff;box-shadow:0 2px 6px #0006}.ar .tg.o{background:var(--c)}.ar .tg.o i{left:23px}.wx .ar .tg{width:40px;height:25px}.wx .ar .tg i{width:19px;height:19px}.wx .ar .tg.o i{left:18px}
.ar .art{position:absolute;inset:0;width:100%;height:100%;display:block}.ar .foot{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(transparent,#000000a8)}
.ar .wrap{white-space:normal;overflow:visible;text-overflow:clip}`;
