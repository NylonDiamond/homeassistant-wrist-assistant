// What the stills of the new looks of machines, cars, garden and health share:
// the pens of the mock (tiles/machines.js of docs/more-looks-mocks-2026-12 in
// the app repo), the words at a tile's foot, and a machine with a program as
// the app reads it (LiveApplianceModel.swift).

import { type TemplateResult, html, nothing } from "lit";
import { liveCountKey } from "../../live-answers.js";
import type { LiveEntity } from "../../live-tiles.js";
import { humanize } from "../../model.js";
import { heard, kilowatts, lg } from "../art.js";
import { line } from "../fit.js";
import { type LiveBox, type LiveDraw, clamp, isGone, numberOf } from "../kit.js";
import { art, changedAt, clockWords, minutesOf } from "../art.js";

export { artId, clamp, grown, isGone, numberOf } from "../kit.js";
export type { LiveBox, LiveDraw, LiveFamily, LivePicture, LiveStill } from "../kit.js";
export { art, changedAt, clockWords, heard, lg, minutesOf, rg } from "../art.js";
export { mix } from "./doors-kit.js";

// ── the pens ─────────────────────────────────────────────────────────────

/** One digit after the point is enough for a drawing. */
export const f = (n: number): number => +n.toFixed(1);
/** From left to right. */
export const lh = (...list: Parameters<typeof lg>): string => lg(...list).replace('x2="0" y2="1"', 'x2="1" y2="0"');
/** Always the same "random" number for a place in a drawing. */
export const rnd = (i: number): number => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
export const times = <T>(n: number, one: (i: number) => T): T[] => Array.from({ length: Math.max(0, n) }, (_, i) => one(i));
/** A point at an angle from the top, by the clock. */
export const pol = (x: number, y: number, r: number, a: number): [number, number] => [f(x + r * Math.sin((a * Math.PI) / 180)), f(y - r * Math.cos((a * Math.PI) / 180))];

/** The drawing that fills its tile. Only numbers and our own words go in: what
 * the home says stands in the words over it. Long numbers are cut short. */
export const scene = (b: Pick<LiveBox, "w" | "h">, drawn: string): TemplateResult => art(`<svg class="art" viewBox="0 0 ${f(b.w)} ${f(b.h)}" aria-hidden="true">${drawn.replace(/\d+\.\d{4,}/g, (long) => String(f(Number(long))))}</svg>`);
/** So many stars in a part of the picture. */
export const stars = (n: number, x: (i: number) => number, y: (i: number) => number, opacity: number): string => `<path d="${times(n, (i) => `M${f(x(i))} ${f(y(i))}h.01`).join("")}" stroke="#fff" stroke-width="1.500" stroke-linecap="round" opacity="${opacity}"/>`;
export const steam = (x: number, y: number, h: number, k = 1): string => `<g fill="none" stroke="#fff" stroke-width="${2.4 * k}" stroke-linecap="round" opacity=".4">${[-7, 0, 7].map((d) => `<path d="M${f(x + d * k)} ${f(y)}q${4 * k} ${f(-h / 4)} 0 ${f(-h / 2)}t0 ${f(-h / 2)}"/>`).join("")}</g>`;

// ── words ────────────────────────────────────────────────────────────────

const SOFT = "color:#ffffffd0";
/** A name, and what it says under it, in `px` points. */
export const two = (b: LiveBox, name: string, sub: string, px: number, style = SOFT): TemplateResult =>
  html`${name === "" ? nothing : line("nm ink", name, px, b.watch ? 13 : 14.5)}${sub === "" ? nothing : line("sub ink", sub, px, b.watch ? 11.5 : 12.5, style)}`;

const upper = (words: string): string => words.charAt(0).toUpperCase() + words.slice(1);
/** A name over the whole width, and under it the words with something short at
 * the right: the name keeps its room. */
export const twoBeside = (b: LiveBox, name: string, sub: string, right: TemplateResult | typeof nothing, wide: number, px: number, style = SOFT): TemplateResult =>
  html`${line("nm ink", name, px, b.watch ? 13 : 14.5)}<div class="row" style="gap:4px;align-items:flex-end"><div class="col sp">${sub === "" ? nothing : line("sub ink", sub, px - wide, b.watch ? 11.5 : 12.5, style)}</div>${right}</div>`;

/** The name without the words that only say which sensor it is. */
export function cut(name: string, tails: readonly string[]): string {
  let said = name;
  for (let tail; (tail = tails.find((one) => said.length > one.length + 1 && said.toLowerCase().endsWith(` ${one}`))) !== undefined;) said = said.slice(0, -tail.length - 1);
  return said;
}
const SENSOR = ["status", "state", "job state", "machine state", "operation state", "operation", "remaining time", "time left", "time remaining", "remaining", "power", "progress"];

/** What a person called the tile, in the tile or in its options. A new tile has
 * the look's own name on it, which nobody gave. */
export function given(t: LiveDraw): string {
  if (t.own !== undefined && t.own !== t.face.name) return t.own;
  const name = t.option("name");
  return typeof name === "string" ? name.trim() : "";
}
/** The name of the thing on the tile. `sample` is the mock's. */
export function called(t: LiveDraw, sample: string, tails: readonly string[] = SENSOR, of: LiveEntity | undefined = t.entity): string {
  const own = given(t);
  if (own !== "") return cut(own, tails);
  if (t.sample || of === undefined) return sample;
  return cut(of === t.entity ? t.name : t.nameOf(of), tails);
}

/** What a mark of the tile is kept under: its name, cut so that what it is for
 * still fits (`LiveMachineWords.mark`). */
export const markKey = (t: LiveDraw, use: string, every: "day" | "never" = "never", none = t.face.name, of: LiveEntity | undefined = t.entity): string =>
  liveCountKey(`${(given(t) || called(t, none, SENSOR, of)).slice(0, 44)} ${use}`, every);

export const whole = (v: number): string => String(Math.round(v)).replace("-", "\u2212");
export const degrees = (v: number): string => `${whole(v)}°`;
/** "18 min", "1 h 5 min". */
export const spell = (minutes: number): string => {
  const m = Math.max(1, Math.ceil(minutes));
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 === 0 ? "" : ` ${m % 60} min`}`;
};
/** "at 8:50 PM", from a day on "Monday, 8:50 PM", from a week on "on Dec 3". */
export function moment(at: Date, now = new Date()): string {
  const days = (now.getTime() - at.getTime()) / 86_400_000;
  if (days < 1) return `at ${clockWords(at)}`;
  return days < 6 ? `${at.toLocaleDateString(undefined, { weekday: "long" })}, ${clockWords(at)}` : `on ${at.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
}
export const goneCls = (gone: boolean, more = ""): string => [more, gone ? "gone na" : ""].filter((one) => one !== "").join(" ");

// ── a machine with a program ─────────────────────────────────────────────

const has = (list: string) => { const words = new Set(list.split(" ")); return (one: string) => words.has(one); };
const DONE = has("done finished finish complete completed end ended");
const PAUSED = has("pause paused");
const OFF = has("off idle standby ready none inactive stop stopped not initial unknown nothing no 0 false");
const WAITS = has("delay delayed scheduled waiting reserved");
/** A step in the words of a person, by the words of the makers. */
const STEPS: Readonly<Record<string, string>> = {
  Running: "run running on active started start inuse progress operating", Washing: "wash washing main mainwash", Prewash: "prewash prewashing", Soaking: "soak soaking", Rinsing: "rinse rinsing", Spinning: "spin spinning",
  Draining: "drain draining", Drying: "dry drying tumble", "Cooling down": "cool cooling cooldown", Heating: "heat heating preheat preheating", Baking: "bake baking", Cooking: "cook cooking", Roasting: "roast roasting",
  Broiling: "broil broiling", Grilling: "grill", Steaming: "steam steaming", Weighing: "sensing weighing weightsensing", "Wrinkle care": "wrinkle", Refreshing: "refreshing", Filling: "filling",
};
const STEP = new Map(Object.entries(STEPS).flatMap(([said, words]) => words.split(" ").map((word) => [word, said] as const)));

export interface Machine {
  gone: boolean;
  mode: "off" | "run" | "paused" | "done";
  /** "Rinsing", "Paused", "Done", "Off", or the maker's own word. */
  word: string;
  /** Minutes until it is done. */
  left: number | undefined;
  /** How far it is, 0 to 1. Undefined when nothing says. */
  share: number | undefined;
  /** When it came into this state. */
  since: Date | undefined;
  /** Something says whether it runs. */
  told: boolean;
}

function modeOf(state: string): { mode: Machine["mode"] | undefined; word: string } {
  const words = state.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((one) => one !== "");
  if (words.length === 0 || words.some(OFF)) return { mode: "off", word: "Off" };
  if (words.some(DONE)) return { mode: "done", word: "Done" };
  if (words.some(PAUSED)) return { mode: "paused", word: "Paused" };
  const steps = words.some(WAITS) ? [] : words.flatMap((one) => STEP.get(one) ?? []);
  const step = steps.find((one) => one !== "Running") ?? steps[0];
  return step === undefined ? { mode: undefined, word: upper(humanize(words.join(" "))) } : { mode: "run", word: step };
}

/** What the sensors of a machine say now. `own` is the tile's own entity where
 * it is one of them. A run that was over before now is in the history, which a
 * still does not read. */
export function machineOf(t: Pick<LiveDraw, "role">, own: LiveEntity | undefined, now = Date.now()): Machine {
  const role = (name: string) => t.role(name).find((one) => !isGone(one));
  const isTime = /^(duration|timestamp)$/.test(String(own?.attributes?.device_class ?? ""));
  const all = [own, ...["state", "left", "done", "power"].flatMap((name) => t.role(name))].filter((one) => one !== undefined);
  const said = isGone(own) || isTime || own!.entity_id.startsWith("switch.") ? role("state") : own;
  const left = minutesOf(role("left") ?? (isTime && !isGone(own) ? own : undefined), now);
  const done = numberOf(role("done"));
  const watts = kilowatts(role("power"));
  const plug = watts !== undefined ? watts > 0.01 : own?.entity_id.startsWith("switch.") === true ? undefined : left !== undefined && left > 0 ? true : undefined;
  const machine: Machine = { gone: isGone(own) && all.length > 0 && all.every(isGone), mode: "off", word: "Off", left: undefined, share: undefined, since: changedAt(said), told: said !== undefined || watts !== undefined };
  const is = said === undefined ? { mode: plug === true ? ("run" as const) : ("off" as const), word: plug === true ? "Running" : "Off" } : modeOf(said.state!);
  // A word nobody knows, with time left and some of it done: it runs.
  const mode = is.mode ?? (left !== undefined && left > 0 && (done ?? 0) > 0 ? "run" : "off");
  Object.assign(machine, { mode, word: is.word });
  if (mode !== "run" && mode !== "paused") return machine;
  machine.left = left !== undefined && left > 0 ? left : undefined;
  if (done !== undefined && (done > 0 || left !== undefined)) machine.share = clamp(done / 100, 0, 1);
  else if (machine.left !== undefined && machine.since !== undefined) {
    const past = Math.max(0, now - machine.since.getTime()) / 60_000;
    machine.share = past / Math.max(1, past + machine.left);
  }
  return machine;
}

/** The entity of the tile where it is a sensor of a machine or its plug, and
 * not one of the other things the look fits. */
export const sensorOf = (t: LiveDraw, ...kinds: string[]): LiveEntity | undefined => (t.entity !== undefined && kinds.includes(t.entity.entity_id.split(".")[0]!) ? t.entity : undefined);
export const isOn = (t: LiveDraw, role: string): boolean => heard(t, role)?.state === "on";
