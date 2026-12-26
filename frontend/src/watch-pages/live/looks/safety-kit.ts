// What the stills of the new looks of safety share: the pens of the mock
// (tiles/safety.js of docs/more-looks-mocks-2026-12 in the app repo), an alarm as
// these looks read it (the app: LiveAlarmState), and the words at a tile's foot.

import { type SVGTemplateResult, type TemplateResult, html, nothing } from "lit";
import { unsafeSVG } from "lit/directives/unsafe-svg.js";
import type { LiveEntity } from "../../live-tiles.js";
import { bareName, spanWords } from "../around.js";
import { changedAt } from "../art.js";
import { firstFit, line } from "../fit.js";
import { type LiveBox, type LiveDraw, artId, clamp, isGone, numberOf } from "../kit.js";
import { alarmOf } from "../lock.js";
import { listOf } from "../words.js";

export const NO_ANSWER = "No answer";
/** The same where a tile is too narrow for it. */
export const SILENT: readonly string[] = [NO_ANSWER, "Offline"];

// ── the pens ─────────────────────────────────────────────────────────────

export const f1 = (n: number): string => n.toFixed(1);
/** Offset, color, and opacity where it is not whole. */
type Stop = readonly [offset: number, color: string, opacity?: number];
const stops = (list: readonly Stop[]): string => list.map(([o, c, p]) => `<stop offset="${o}" stop-color="${c}"${p === undefined ? "" : ` stop-opacity="${p}"`}/>`).join("");
export const lg = (id: string, list: readonly Stop[], way = 'x2="0" y2="1"'): string => `<linearGradient id="${id}" ${way}>${stops(list)}</linearGradient>`;
export const rg = (id: string, list: readonly Stop[], way = ""): string => `<radialGradient id="${id}" ${way}>${stops(list)}</radialGradient>`;
/** The ids of one drawing: no other on the page has them. */
export function pen(): (name: string) => string {
  const id = artId("sf");
  return (name) => `${id}${name}`;
}

/** The drawing that fills its tile. Its strings are only numbers and colors. */
export const drawing = (b: Pick<LiveBox, "w" | "h">, ...parts: readonly (string | SVGTemplateResult)[]): TemplateResult =>
  html`<svg class="art" viewBox=${`0 0 ${f1(b.w)} ${f1(b.h)}`} aria-hidden="true">${parts.map((one) => (typeof one === "string" ? unsafeSVG(one) : one))}</svg>`;

// ── the words ────────────────────────────────────────────────────────────

/** Two signs that say it slides, and which way. */
export const chevrons = (t: LiveDraw): TemplateResult => {
  const one = t.symbol("chevron.compact.right", t.box.watch ? 12 : 16);
  return html`<div class="sfc">${one}${t.symbol("chevron.compact.right", t.box.watch ? 12 : 16)}</div>`;
};
const SIGN = (w: boolean): number => (w ? 23 : 31);

/** A name and a line under it in `px`: of several lines the first that fits. */
export function two(w: boolean, name: string | readonly string[], sub: string | readonly string[], px: number): TemplateResult {
  const [n, s] = w ? [13, 11.5] : [14.5, 12.5];
  const under = pick(sub, px, s);
  return html`${line("nm ink", pick(name, px, n), px, n)}${under === "" ? nothing : line("sub ink sfs", under, px, s)}`;
}
/** Longer words, a little smaller, go before shorter ones. */
const pick = (words: string | readonly string[], px: number, size: number): string => (typeof words === "string" ? words : words.length === 0 ? "" : firstFit(px, Math.max(10.5, size - 1.5), ...words));

/** The words at a tile's foot, with a sign at the right of the lower line. */
export function foot(t: LiveDraw, name: string | readonly string[], sub: string | readonly string[], slides = false): TemplateResult {
  const { watch: w } = t.box;
  const px = t.box.w - (w ? 20 : 28);
  const [n, s] = w ? [13, 11.5] : [14.5, 12.5];
  const room = slides ? px - SIGN(w) : px;
  const words = pick(name, px, n);
  const under = pick(sub, room, s);
  return html`<div class="pad"><div class="end">${line("nm ink", words, px, n)}<div class="row" style="gap:4px"><div class="sp">${line("sub ink sfs", under, room, s)}</div>${slides ? chevrons(t) : nothing}</div></div></div>`;
}
/** The words in the middle at the foot of a narrow tile. */
export const middle = (t: LiveDraw, name: string | readonly string[], sub: string | readonly string[]): TemplateResult =>
  html`<div class="pad" style="padding-left:3px;padding-right:3px"><div class="end" style="text-align:center">${two(t.box.watch, name, sub, t.box.w - 8)}</div></div>`;
export const shade = html`<div class="foot"></div>`;

/** The class of a tile whose thing does not answer: gray and still. */
export const cls = (gone: boolean, ...more: (string | false | undefined)[]): string => ["sf", gone ? "na" : "", ...(gone ? [] : more)].filter(Boolean).join(" ");

/** What the tile is called: a person's own name, and in a picture of the kind
 * the mock's. */
export const called = (t: LiveDraw, sample: string, plain?: RegExp): string => {
  const name = t.sample ? t.own ?? sample : t.name;
  return plain === undefined ? name : bareName(name, plain);
};
/** "Kitchen Window" in the middle of a sentence is "kitchen window"; a name of
 * capitals keeps them. */
export const small = (name: string): string => name.replace(/\b[A-Z][a-z]+/g, (word) => word.toLowerCase());

/** For how long it is on: seconds, and minutes from a minute and a half on. */
export function secondsWords(at: Date | undefined, now = Date.now()): string | undefined {
  if (at === undefined) return undefined;
  const s = Math.max(1, Math.round((now - at.getTime()) / 1000));
  return s <= 90 ? `${s} s` : spanWords(s / 60);
}

// ── the alarm ────────────────────────────────────────────────────────────

export interface Guard {
  mode: "off" | "wait" | "on" | "come" | "ring";
  gone: boolean;
  /** How it is on: Away, Home, Night, Vacation, On. */
  way: string;
  /** Seconds left, of how many, where that is known. */
  left: number | undefined;
  all: number;
  /** What is left of that time, 1 to 0. Undefined where it is not known; 0 when
   * it is over and the alarm has not said so yet. */
  share: number | undefined;
  since: Date | undefined;
  /** What set it off: "Front Door opened", and short, "Front Door". */
  cause: string | undefined;
  what: string | undefined;
  /** The ways to turn it on that it has, as Home Assistant's bits. */
  can: number;
  /** It is turned off with a slide. */
  slides: boolean;
}

const MOVES = /^(motion|occupancy|presence)$/;
const OTHER = /^(smoke|gas|moisture|tamper|vibration|sound)$/;
export const moves = (one: LiveEntity): boolean => MOVES.test(String(one.attributes?.device_class ?? ""));
/** What a sensor did: "Side Door opened", "Hall motion". */
export function didWords(one: LiveEntity, name: string): string {
  if (moves(one)) return /motion/i.test(name) ? name : `${name} motion`;
  return OTHER.test(String(one.attributes?.device_class ?? "")) ? name : `${name} opened`;
}

/** The sensor that set it off: one the alarm names, else the one that opened
 * last in the five minutes before. */
function culprit(t: LiveDraw, rang: Date | undefined): LiveEntity | undefined {
  const raw = t.entity?.attributes?.["open_sensors"];
  const ids = typeof raw === "object" && raw !== null && !Array.isArray(raw) ? Object.keys(raw) : listOf(t.entity, "open_sensors");
  const named = ids.map((id) => t.state(id)).find((one) => one !== undefined);
  if (named !== undefined || rang === undefined) return named;
  const at = (one: LiveEntity) => changedAt(one)?.getTime() ?? NaN;
  return t.role("sensors").filter((one) => one.state === "on" && at(one) >= rang.getTime() - 300_000 && at(one) <= rang.getTime() + 2000).sort((a, b) => at(b) - at(a))[0];
}

export function guardOf(t: LiveDraw, sample: Pick<Guard, "mode" | "way">, now = Date.now()): Guard {
  const tap = t.option("how") === "tap";
  if (t.sample) return { mode: sample.mode, way: sample.way, gone: false, left: undefined, all: 30, share: undefined, since: new Date(2026, 0, 5, 20, 10), cause: undefined, what: undefined, can: 7, slides: !tap && sample.mode !== "off" };
  const leave = t.option("leave");
  const s = alarmOf(t.entity, typeof leave === "number" && leave > 0 ? leave : undefined, [], now);
  const state = t.entity?.state;
  const mode = state === "pending" ? "come" : s.state;
  const delay = numberOf(t.entity, "delay");
  const left = mode === "wait" ? s.left : mode === "come" && delay !== undefined && delay > 0 && s.since !== undefined ? Math.ceil(delay - (now - s.since.getTime()) / 1000) : undefined;
  const all = mode === "come" ? Math.max(1, delay ?? 1) : s.all;
  const share = mode === "wait" ? s.share : left === undefined ? undefined : clamp(left / all, 0, 1);
  const why = mode === "ring" ? culprit(t, s.since) : undefined;
  return {
    mode, gone: s.gone, way: mode === "on" ? s.way : "On", left: left !== undefined && left > 0 ? left : undefined, all, share, since: s.since,
    cause: why === undefined ? undefined : didWords(why, t.nameOf(why)), what: why === undefined ? undefined : t.nameOf(why),
    can: numberOf(t.entity, "supported_features") ?? 7, slides: !tap && !s.gone && (mode === "on" || mode === "come" || mode === "ring"),
  };
}

export const guardColor = (s: Guard): string => (s.mode === "ring" ? "#ff453a" : s.mode === "wait" || s.mode === "come" ? "#ffb340" : s.mode === "on" ? "#6f97ff" : "#8b909b");
export const guardCls = (s: Guard): string => cls(s.gone, s.mode === "ring" && "ring", s.mode === "on" && "on");
/** What the alarm says of itself, the fullest first. */
export function guardSays(s: Guard, b: LiveBox, since = ""): string[] {
  const w = b.watch;
  if (s.gone) return [...SILENT];
  if (s.mode === "ring") return s.cause === undefined ? ["Alarm!"] : [s.cause, s.what!, "Alarm!"];
  if (s.mode === "wait") return s.left === undefined ? ["Leaving"] : w ? [`${s.left} s to go`] : [`${s.left} s to leave`];
  if (s.mode === "come") return s.left === undefined ? ["Turn it off"] : [`Turn it off, ${s.left} s`, "Turn it off"];
  if (s.mode === "on") return since !== "" && b.w >= 200 ? [`${s.way} since ${since}`] : [s.way];
  return w ? ["Off"] : ["Off, tap to turn on", "Off"];
}
/** Where there is little room the word alarm is left off the name. */
export const guardName = (t: LiveDraw, sample: string): string[] => [...(t.box.w < 130 ? [] : [called(t, sample)]), called(t, sample, /\balarm$/i)];

/** Whether a thing has told that it is on. */
export const isOn = (one: LiveEntity | undefined): boolean => !isGone(one) && one!.state === "on";

export const SAFETY_STYLES = `
[class*="k-"].sf .art{position:absolute;left:0;top:0;width:100%;height:100%;display:block}
.sf .foot{position:absolute;left:0;right:0;bottom:0;height:64px;background:linear-gradient(transparent,#000000a8)}.wx .sf .foot{height:44px}
.sf.na{filter:saturate(.12) brightness(.72)}.sf .sfs{color:#ffffffd0}.sf .sfc{display:flex;flex:none;color:#ffffffc0;margin:0 -4px 1px 0}.sf .sfc svg{opacity:.55}.sf .sfc svg+svg{margin-left:-5px;opacity:.85}
.sf .pad.r{flex-direction:row;align-items:center;gap:10px;padding:0 14px}.wx .sf .pad.r{gap:7px;padding:0 10px}`;
