// What pollen sensors, tide sensors and weather warnings say, and the moon and
// the seasons by the date. No drawing here. The app reads them the same way
// (LivePollen, LiveTide, LiveWeatherWarnings and LiveSkyDates).

import { type LiveEntity, liveHasWord } from "../../live-tiles.js";
import { clamp, isGone, numberOf } from "../kit.js";
import { digits, plainName, textOf } from "../words.js";
import { lerp } from "./sky-kit.js";

const DAY = 86_400_000;
const midnight = (at: Date, days = 0): Date => new Date(at.getFullYear(), at.getMonth(), at.getDate() + days);
/** Whole days from one date to another, by the midnights between. */
export const daysBetween = (from: Date, to: Date): number => Math.round((midnight(to).getTime() - midnight(from).getTime()) / DAY);
const dateIn = (raw: unknown): Date | undefined => {
  if (typeof raw !== "string" || !/^\d{4}-/.test(raw)) return undefined;
  // Not every browser reads a zone with no colon in it.
  const at = new Date(raw.trim().replace(" ", "T").replace(/([+-]\d{2})(\d{2})$/, (all, hour, minute) => (raw.includes(":") ? `${hour}:${minute}` : all)));
  return Number.isFinite(at.getTime()) ? at : undefined;
};
const hasWord = (entity: LiveEntity, words: readonly string[]) => liveHasWord(plainName(entity), words);
export const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

// ── pollen ───────────────────────────────────────────────────────────────

const LEVELS = { none: ["None", 0], low: ["Low", 0.12], some: ["Some", 0.4], high: ["High", 0.78], most: ["Very high", 1] } as const;
type Level = keyof typeof LEVELS;
const LEVEL_WORDS: Readonly<Record<string, Level>> = {
  none: "none", no: "none", "no pollen": "none", "very low": "low", low: "low", minimal: "low", "low medium": "some", "low moderate": "some", medium: "some", moderate: "some",
  "medium high": "high", "moderate high": "high", high: "high", "very high": "most", extreme: "most", "extremely high": "most",
};
const levelIn = (raw: unknown): Level | undefined => (typeof raw === "string" ? LEVEL_WORDS[raw.toLowerCase().replace(/[_-]/g, " ").trim()] : undefined);
/** By turns, the first that stands in the name. */
const PLANTS: readonly (readonly [string, readonly string[]])[] = [
  ["Grass", ["grass", "grasses"]], ["Tree", ["tree", "trees"]], ["Weed", ["weed", "weeds"]], ["Ragweed", ["ragweed", "ragweeds"]], ["Birch", ["birch", "birches"]], ["Hazel", ["hazel", "hazels"]],
  ["Alder", ["alder", "alders"]], ["Ash", ["ash", "ashes"]], ["Oak", ["oak", "oaks"]], ["Mugwort", ["mugwort", "mugworts"]], ["Mold", ["mold", "molds", "mould"]],
];
/** Grains in a cubic meter where Some, High and Very high begin. */
const STARTS: Readonly<Record<string, readonly [number, number, number]>> = { Grass: [5, 20, 200], Ragweed: [5, 20, 200], Tree: [15, 90, 1500] };

export interface Pollen { name: string; short: string; word: string; share: number }

export function pollenOf(entity: LiveEntity, name: string): Pollen | undefined {
  if (isGone(entity)) return undefined;
  const plant = PLANTS.find(([, words]) => hasWord(entity, words))?.[0];
  const index = plant === undefined && hasWord(entity, ["allergy index"]);
  const names = plant === undefined ? (index ? { name: "Allergy index", short: "Allergy" } : { name, short: name }) : { name: plant === "Mold" ? plant : `${plant} pollen`, short: plant };
  const v = numberOf(entity);
  const unit = (textOf(entity, "unit_of_measurement") ?? "").toLowerCase();
  let level = levelIn(entity.state) ?? levelIn(entity.attributes?.level) ?? levelIn(entity.attributes?.rating);
  if (level === undefined && v !== undefined) {
    const [some, high, most] = STARTS[plant ?? ""] ?? [10, 50, 500];
    if (unit === "" && v >= 0 && v <= 5) level = (["none", "low", "low", "some", "high", "most"] as const)[Math.round(v)]!;
    else if (/^(p|grains)\/m[³3]$/.test(unit)) level = v <= 0 ? "none" : v < some ? "low" : v < high ? "some" : v < most ? "high" : "most";
  }
  if (level !== undefined) return { ...names, word: LEVELS[level][0], share: LEVELS[level][1] };
  // A number that nothing explains stands for itself, and no seed flies for it.
  return { ...names, word: v === undefined ? capital((entity.state ?? "").replace(/_/g, " ")) : digits(v, Math.abs(v) < 10 ? 1 : 0), share: 0 };
}
/** The highest first; two that are equal by name. */
export const byAmount = (a: Pollen, b: Pollen): number => b.share - a.share || a.name.localeCompare(b.name);

// ── tides ────────────────────────────────────────────────────────────────

export interface Turn { at: number; high: boolean; height: number }
export interface Tide { turns: readonly Turn[]; metric: boolean }
/** From one turn to the next: 6 h 13 min. So near to a turn the water stands. */
const HALF = 373 * 60_000;
const STILL = 36 * 60_000;

/** High and low water from what a tide sensor says; undefined for one that has
 * only words, or times that are over. `metric` is the home's. */
export function tideOf(entity: LiveEntity | undefined, now: Date, metric: boolean): Tide | undefined {
  if (isGone(entity)) return undefined;
  const world = ["high", "low"].some((one) => entity!.attributes?.[`${one}_tide_time_utc`] !== undefined);
  const turn = (one: "high" | "low"): Turn | undefined => {
    const at = dateIn(entity!.attributes?.[`${one}_tide_time${world ? "_utc" : ""}`]);
    const height = numberOf(entity, `${one}_tide_height`);
    return at === undefined || height === undefined ? undefined : { at: at.getTime(), high: one === "high", height };
  };
  const [high, low] = [turn("high"), turn("low")];
  if (high === undefined || low === undefined) return undefined;
  const turns = [high, low].sort((a, b) => a.at - b.at);
  // The turn of its words comes before the two it has heights of.
  const said = /^(high|low)\b.*?(\d{1,2}):(\d{2})\s*(am|pm)?/i.exec(entity!.state ?? "");
  if (said !== null) {
    const isHigh = said[1]!.toLowerCase() === "high";
    const hour = said[4] === undefined ? Number(said[2]) : (Number(said[2]) % 12) + (said[4].toLowerCase() === "pm" ? 12 : 0);
    const clock = (back: number) => midnight(new Date(turns[0]!.at), -back).getTime() + (hour * 60 + Number(said[3])) * 60_000;
    const at = clock(0) <= turns[0]!.at ? clock(0) : clock(1);
    if (isHigh !== turns[0]!.high && turns[0]!.at - at > 3_600_000) turns.unshift({ at, high: isHigh, height: isHigh ? high.height : low.height });
  }
  if (turns.at(-1)!.at <= now.getTime() || turns[0]!.at - now.getTime() >= 2 * DAY) return undefined;
  while (turns[0]!.at > now.getTime()) turns.unshift({ at: turns[0]!.at - HALF, high: !turns[0]!.high, height: turns[0]!.high ? low.height : high.height });
  return { turns, metric: world || metric };
}

/** A smooth half wave from one turn to the next, and where it goes. */
export function tideNow({ turns }: Tide, now: number): { height: number; move: "high" | "low" | "rising" | "falling"; next: Turn } {
  const i = turns.findIndex((one) => one.at > now);
  const [a, b] = [turns[Math.max(0, i - 1)]!, turns[i]!];
  const f = b.at === a.at ? 1 : clamp((now - a.at) / (b.at - a.at), 0, 1);
  const near = turns.find((one) => Math.abs(one.at - now) <= STILL);
  return { height: lerp(a.height, b.height, (1 - Math.cos(Math.PI * f)) / 2), move: near === undefined ? (b.high ? "rising" : "falling") : near.high ? "high" : "low", next: b };
}

/** The nine marks of the post: the lowest one and the step between two. */
export function postOf({ turns, metric }: Tide): { from: number; step: number } {
  const [low, high] = [Math.min(...turns.map((one) => one.height)), Math.max(...turns.map((one) => one.height))];
  const steps = metric ? [0.25, 0.5, 1, 2, 5] : [1, 2, 5, 10];
  const start = (step: number) => (low < 0 ? Math.floor(low / step) * step : 0);
  const step = steps.find((one) => start(one) + 8 * one >= high) ?? steps.at(-1)!;
  return { from: start(step), step };
}

// ── weather warnings ─────────────────────────────────────────────────────

/** 1 yellow, 2 orange, 3 red. */
export interface Warning { title: string; level: 1 | 2 | 3; start: Date | undefined; end: Date | undefined }
const levelWord = (raw: unknown): 1 | 2 | 3 | undefined => (typeof raw !== "string" ? undefined : ({ minor: 1, moderate: 1, yellow: 1, severe: 2, orange: 2, extreme: 3, red: 3 } as const)[raw.toLowerCase().trim() as "minor"]);
const grade = (v: number | undefined): 1 | 2 | 3 | undefined => (v === undefined ? undefined : v >= 3 ? 3 : v >= 2 ? 2 : 1);
const sentence = (text: string): string => capital(text.replace(/_/g, " ").trim().toLowerCase());
const CALM = new Set(["off", "none", "no", "ok", "green", "clear", "normal", "safe", "false", "no warnings", "no warning", "no alerts", "no alert"]);

/** The warnings of one sensor; undefined when it does not answer, which is not
 * the same as none. */
export function warningsOf(entity: LiveEntity): Warning[] | undefined {
  if (isGone(entity)) return undefined;
  const own = entity.attributes ?? {};
  // Environment Canada's sensor of the warnings that are over.
  if (hasWord(entity, ["endings"])) return [];
  const name = textOf(entity, "friendly_name") ?? "Weather warning";
  const list = [own.Alerts, own.alerts].flatMap((one) => (Array.isArray(one) ? one : [])).filter((one): one is Record<string, unknown> => typeof one === "object" && one !== null);
  if (list.length > 0) return list.map((row) => {
    const text = (key: string) => { const raw = row[key] ?? row[key.toLowerCase()]; return typeof raw === "string" && raw.trim() !== "" && raw !== "None" ? raw : undefined; };
    return { title: sentence(text("Event") ?? text("Headline") ?? name), level: levelWord(text("Severity")) ?? 1, start: dateIn(text("Onset")) ?? dateIn(text("Effective")), end: dateIn(text("Ends")) ?? dateIn(text("Expires")) };
  });
  const many = numberOf(entity, "warning_count");
  if (many !== undefined) return Array.from({ length: clamp(Math.round(many), 0, 20) }, (_, i) => `warning_${i + 1}`).flatMap((key) => {
    const title = textOf(entity, `${key}_name`) ?? textOf(entity, `${key}_headline`);
    return title === undefined ? [] : [{ title: sentence(title), level: grade(numberOf(entity, `${key}_level`)) ?? 1, start: dateIn(own[`${key}_start`]), end: dateIn(own[`${key}_end`]) }];
  });
  const v = numberOf(entity);
  if (v !== undefined ? v <= 0 : CALM.has((entity.state ?? "").toLowerCase().replace(/_/g, " "))) return [];
  const canada = Array.from({ length: 20 }, (_, i) => i + 1).flatMap((i) => {
    const title = textOf(entity, `alert_${i}`);
    return title === undefined ? [] : [{ title: sentence(title), level: 1 as const, start: dateIn(own[`alert_time_${i}`]), end: undefined }];
  });
  if (canada.length > 0) return canada;
  // MeteoAlarm counts green as 1, and a level sensor's state is the level.
  const aware = /^\s*(\d)/.exec(textOf(entity, "awareness_level") ?? "")?.[1];
  const isLevel = hasWord(entity, ["level"]);
  const word = v === undefined && entity.state !== "on" && levelWord(entity.state) === undefined && !isLevel ? entity.state : undefined;
  return [{
    title: sentence(textOf(entity, "event") ?? textOf(entity, "headline") ?? word ?? name), level: grade(aware === undefined ? undefined : Number(aware) - 1) ?? levelWord(own.severity) ?? levelWord(entity.state) ?? (isLevel ? grade(v) : undefined) ?? 1,
    start: dateIn(own.onset) ?? dateIn(own.effective), end: dateIn(own.expires) ?? dateIn(own.ends),
  }];
}

/** Those that are not over: the worst first, then the earliest, each once. */
export function warningsNow(all: readonly Warning[], now: Date): Warning[] {
  const seen = new Set<string>();
  return all.filter((one) => one.end === undefined || one.end > now).sort((a, b) => b.level - a.level || (a.start ?? now).getTime() - (b.start ?? now).getTime())
    .filter((one) => { const key = `${one.title}|${one.start?.getTime()}|${one.end?.getTime()}|${one.level}`; return !seen.has(key) && seen.add(key) !== undefined; });
}

// ── the moon ─────────────────────────────────────────────────────────────

/** Where the moon and the sun really are (Meeus, short form): 0 is new, 90 the
 * first quarter, 180 full; and the part that is lit. */
export function moonAt(at: number): { angle: number; lit: number } {
  const T = (at / DAY + 2_440_587.5 + 69.2 / 86_400 - 2_451_545) / 36_525;
  const [D, S, M, F] = [297.8501921 + 445267.1114034 * T, 357.5291092 + 35999.0502909 * T, 134.9633964 + 477198.8675055 * T, 93.272095 + 483202.0175233 * T];
  const rad = Math.PI / 180;
  const sum = (waves: readonly (readonly [number, number, number, number, number])[]) => waves.reduce((all, [size, d, s, m, f]) => all + size * Math.sin((d * D + s * S + m * M + f * F) * rad), 0);
  const long = 218.3164477 + 481267.88123421 * T + sum([
    [6.288774, 0, 0, 1, 0], [1.274027, 2, 0, -1, 0], [0.658314, 2, 0, 0, 0], [0.213618, 0, 0, 2, 0], [-0.185116, 0, 1, 0, 0], [-0.114332, 0, 0, 0, 2], [0.058793, 2, 0, -2, 0], [0.057066, 2, -1, -1, 0],
    [0.053322, 2, 0, 1, 0], [0.045758, 2, -1, 0, 0], [-0.040923, 0, 1, -1, 0], [-0.03472, 1, 0, 0, 0], [-0.030383, 0, 1, 1, 0], [0.015327, 2, 0, 0, -2], [-0.012528, 0, 0, 1, 2], [0.01098, 0, 0, 1, -2],
  ]);
  const high = sum([[5.128122, 0, 0, 0, 1], [0.280602, 0, 0, 1, 1], [0.277693, 0, 0, 1, -1], [0.173237, 2, 0, 0, -1], [0.055413, 2, 0, -1, 1], [0.046271, 2, 0, -1, -1]]);
  const sun = 280.46646 + 36000.76983 * T - 0.00569 + sum([[1.914602 - 0.004817 * T, 0, 1, 0, 0], [0.019993, 0, 2, 0, 0], [0.000289, 0, 3, 0, 0]]);
  const angle = (((long - sun) % 360) + 360) % 360;
  const apart = Math.acos(Math.cos(high * rad) * Math.cos(angle * rad)) / rad;
  return { angle, lit: (1 + Math.cos((180 - apart - 0.1468 * Math.sin(apart * rad)) * rad)) / 2 };
}

/** The next time after `at` that it stands at an angle. */
export function moonNext(angle: number, at: number): number {
  const DEGREES = 12.190749 / DAY;
  let when = at + ((((angle - moonAt(at).angle) % 360) + 360) % 360) / DEGREES;
  for (let i = 0; i < 8; i++) {
    const off = (angle - moonAt(when).angle) % 360;
    when += (off > 180 ? off - 360 : off < -180 ? off + 360 : off) / DEGREES;
  }
  return when;
}

/** What people call it. */
export function moonName(at: number): string {
  const hours = (angle: number) => Math.abs(moonNext(angle, at - 15 * DAY) - at) / 3_600_000;
  if (hours(0) <= 24) return "New moon";
  if (hours(180) <= 24) return "Full moon";
  if (hours(90) <= 14 || hours(270) <= 14) return "Half moon";
  const { angle } = moonAt(at);
  return angle < 90 ? "Waxing crescent" : angle < 180 ? "Waxing moon" : angle < 270 ? "Waning moon" : "Waning crescent";
}

/** "Full in 7 days", by the nights between. Full an hour ago is still full
 * tonight. */
export function fullWords(now: Date): string {
  const days = daysBetween(now, new Date(moonNext(180, now.getTime() - DAY / 2)));
  return days <= 0 ? "Full tonight" : days === 1 ? "Full in 1 day" : `Full in ${days} days`;
}

// ── the seasons ──────────────────────────────────────────────────────────

const SEASONS = ["Spring", "Summer", "Fall", "Winter"] as const;
/** The first day of each in the north. */
const STARTS_ON = [[2, 20], [5, 21], [8, 22], [11, 21]] as const;

/** The word of a day: "Late fall" in the last 30 days of a season. */
export function seasonOf(now: Date, south: boolean): string {
  const today = midnight(now);
  const starts = [-1, 0, 1].flatMap((year) => STARTS_ON.map(([month, day], i) => ({ i, at: new Date(now.getFullYear() + year, month, day) })));
  const next = starts.findIndex((one) => one.at > today);
  const word = SEASONS[(starts[next - 1]!.i + (south ? 2 : 0)) % 4]!;
  return daysBetween(today, starts[next]!.at) <= 30 ? `Late ${word.toLowerCase()}` : word;
}
/** The Season sensor's own word. */
export const seasonWord = (state: string | undefined): string | undefined => (state === "autumn" ? "Fall" : SEASONS.find((one) => one.toLowerCase() === state));
/** The month from 0 (Jan 1) to 12, half a year on in the south. */
export function monthOf(now: Date, south: boolean): number {
  const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  return (now.getMonth() + (now.getDate() - 1 + now.getHours() / 24) / days + (south ? 6 : 0)) % 12;
}
