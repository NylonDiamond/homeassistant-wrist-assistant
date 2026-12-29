// The stills of a bedroom at night: how long you slept, the big clock and the
// sounds to fall asleep to. The app's are `LiveSleepNight.swift`,
// `LiveBigClock.swift` and `LiveWhiteNoise.swift`. What only the history knows,
// the stages of a night and the nights before, a still does not read: they are
// drawn where the tile is a picture of its kind, and no number is said of them.

import type { LiveEntity } from "../../live-tiles.js";
import { changedAt, clockWords, listOf, textOf } from "../art.js";
import type { LivePlain } from "../dress/plain.js";
import { type LiveStill, numberOf } from "../kit.js";
import { soundOf } from "../sound.js";
import { type LiveBox, type LiveDraw, type Pool, REST, type TemplateResult, artId, big, edgeOf, f, given, ground, html, isGone, isWide, line, word, liquid, mix, nameLine, nameSize, nothing, rnd, round, scene, timeParts, timeSpell, times, underLine, wordsWidth, firstFit, subSize } from "./calm-kit.js";
import { isStage } from "./machines-health.js";
import { windowsOf } from "./music-home.js";
import { picksOf, playingPick } from "./music-kit.js";
import { clockOfDay, dayWords, daysApart, midnightOf, momentIn, momentOf, nearDay } from "./time-kit.js";

// ── last night ───────────────────────────────────────────────────────────

type Stage = "deep" | "rem" | "light" | "awake";
const DEPTH: Readonly<Record<Stage, number>> = { awake: 0, rem: 0.34, light: 0.62, deep: 1 };
const STAGES = ["deep", "rem", "light", "awake"] as const;
const STAGE_WORDS: Readonly<Record<Stage, string>> = { deep: "Deep", rem: "Dreaming", light: "Light", awake: "Awake" };
const STAGE_COLORS: Readonly<Record<Stage, string>> = { deep: "#5b4fe0", rem: "#9a6fe8", light: "#8fa2f5", awake: "#f2b49a" };
/** A plain night, each stage with its hours. */
const NIGHT: readonly (readonly [Stage, number])[] = [["light", 0.35], ["deep", 0.8], ["light", 0.47], ["rem", 0.3], ["light", 0.57], ["deep", 0.6], ["light", 0.67], ["rem", 0.5], ["light", 0.77], ["awake", 0.12], ["light", 0.55], ["rem", 0.7], ["deep", 0.3], ["light", 0.6], ["rem", 0.6], ["light", 0.55]];
const WEEK: readonly number[] = [0.88, 0.84, 0.9, 0.98, 0.87, 0.93];

export interface Night {
  picture: "stages" | "totals" | "nights" | "none";
  /** Seconds. Undefined: only the history knows it. */
  asleep: number | undefined;
  title: string;
  second: string;
  /** When it began and ended. */
  ends: readonly [string, string] | undefined;
  totals: readonly (readonly [Stage, number])[];
  empty: string | undefined;
}

/** Of a sensor that says a length of time: "7.9" h, "472" min, "7:52". A part
 * of the night is found by its name, so it has to say that it is one: "Wake
 * Time" is a time of day and "Wake Count" no hours. */
export function sleepSeconds(entity: LiveEntity | undefined, isPart = false): number | undefined {
  if (isGone(entity)) return undefined;
  if (isPart && (textOf(entity, "unit_of_measurement") ?? "") === "" && textOf(entity, "device_class") !== "duration") return undefined;
  const clock = /^(\d{1,2}):(\d{2})(:\d{2})?$/.exec(entity!.state ?? "");
  if (clock !== null) return Number(clock[1]) * 3600 + Number(clock[2]) * 60;
  const v = numberOf(entity);
  if (v === undefined || v < 0) return undefined;
  switch ((textOf(entity, "unit_of_measurement") ?? "").toLowerCase()) {
    case "h": case "hr": case "hrs": case "hour": case "hours": return v <= 24 ? v * 3600 : undefined;
    case "min": case "mins": case "minute": case "minutes": case "m": return v <= 1440 ? v * 60 : undefined;
    case "s": case "sec": case "seconds": return v <= 86_400 ? v : undefined;
    // Without a unit it may be a score. Nobody sleeps for 17 hours.
    case "": return v <= 16 ? v * 3600 : undefined;
    default: return undefined;
  }
}

/** "Last night", and from 6 PM on "Tuesday night". */
export function nightTitle(said: Date, now: Date): string {
  const evening = midnightOf(said, said.getHours() >= 18 ? 0 : -1), ago = daysApart(evening, now);
  if (ago > 6) return `${ago} days ago`;
  return ago > 1 || (ago === 1 && now.getHours() >= 18) ? `${dayWords(evening, { weekday: "long" })} night` : "Last night";
}

export function nightOf(t: LiveDraw, now = new Date()): Night {
  const good: Night = { picture: "stages", asleep: 7 * 3600 + 52 * 60, title: "Last night", second: "30 min more than usual", ends: [clockWords(new Date(2026, 11, 22, 23, 8)), clockWords(new Date(2026, 11, 23, 7, 31))], totals: [], empty: undefined };
  if (t.sample || (t.card === true && (isGone(t.entity) || isStage(t.entity!.state ?? "")))) return good;
  const own = sleepSeconds(t.entity);
  const totals = STAGES.flatMap((stage) => { const s = sleepSeconds(t.role(stage)[0], true); return s !== undefined && s > 0 ? [[stage, s] as const] : []; });
  const sum = totals.filter(([stage]) => stage !== "awake").reduce((all, [, s]) => all + s, 0), asleep = own !== undefined && own > 0 ? own : sum > 0 ? sum : undefined;
  const none: Night = { ...good, picture: "none", asleep: undefined, second: "", ends: undefined };
  if (asleep !== undefined) {
    const said = changedAt(own !== undefined && own > 0 ? t.entity : t.role("deep")[0] ?? t.role("light")[0]), deep = totals.find(([stage]) => stage === "deep")?.[1];
    return { ...none, picture: totals.length > 0 ? "totals" : t.card === true ? "nights" : "none", asleep, title: said === undefined ? "Last night" : nightTitle(said, now), second: deep === undefined ? "" : `Deep ${timeSpell(deep)}`, totals };
  }
  if (!isGone(t.entity) && isStage(t.entity!.state ?? "")) return { ...none, picture: "stages" };
  return { ...none, empty: isGone(t.entity) || own !== undefined ? "No sleep yet" : "No hours here" };
}

interface Room { x: number; y: number; w: number; h: number }

/** The way through the night in a room: level steps with soft ways between. */
function nightLine(room: Room): string {
  const whole = NIGHT.reduce((sum, [, h]) => sum + h, 0), y = (stage: Stage) => room.y + room.h * DEPTH[stage];
  let at = 0, d = "";
  NIGHT.forEach(([stage, hours], i) => {
    const from = room.x + (room.w * at) / whole, to = room.x + (room.w * (at + hours)) / whole, before = NIGHT[i - 1], next = NIGHT[i + 1];
    const soft = (other: readonly [Stage, number]) => Math.min(room.w * 0.034, Math.min(to - from, (room.w * other[1]) / whole) * 0.46);
    d += before === undefined ? `M${f(from)} ${f(y(stage))}` : `C${f(from)} ${f(y(before[0]))} ${f(from)} ${f(y(stage))} ${f(from + soft(before))} ${f(y(stage))}`;
    d += `L${f(next === undefined ? to : to - soft(next))} ${f(y(stage))}`;
    at += hours;
  });
  return d;
}

function nightDrawing(b: LiveBox, tall: boolean): string {
  const w = b.watch, wide = isWide(b), beside = wide && !tall, id = artId("cn"), { w: W, h: H } = b;
  const room: Room = tall ? { x: 0, y: H * (w ? 0.57 : 0.47), w: W, h: H * (w ? 0.43 : 0.53) } : wide ? { x: W * (w ? 0.5 : 0.4), y: H * (w ? 0.36 : 0.2), w: W * (w ? 0.5 : 0.6), h: H * (w ? 0.64 : 0.8) } : { x: 0, y: H * (w ? 0.66 : 0.62), w: W, h: H * (w ? 0.34 : 0.38) };
  const foot = tall && !w ? 48 : beside ? (w ? 12 : 30) : w ? 8 : 14, top = room.y + (w ? 3 : 5), path = nightLine({ ...room, y: top, h: room.y + room.h - foot - top });
  const under = [2, 1, 0].map((step) => `<path d="${path}V${f(H + 2)}H${f(room.x)}z" transform="translate(0 ${step * (tall && !w ? 10 : 6)})" fill="url(#${id}u)" opacity="${step === 0 ? 0.95 : 0.45}"/>`).join("");
  const stars = tall && !w ? times(18, (i) => `<circle cx="${f(14 + rnd(i + 7) * W * 0.66)}" cy="${f(room.y - 24 + rnd(i + 43) * 30)}" r="${[0.7, 0.9, 1.2][i % 3]}" fill="#fff" opacity="${f(0.25 + 0.45 * (1 - rnd(i + 7)))}"/>`).join("") : "";
  const drawn = `${under}<path d="${path}" fill="none" stroke="url(#${id}l)" stroke-width="${w ? 2.4 : tall ? 3.4 : 2.8}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<defs><linearGradient id="${id}u" gradientUnits="userSpaceOnUse" x1="0" y1="${f(top)}" x2="0" y2="${f(H)}"><stop stop-color="#2f2c86" stop-opacity=".75"/><stop offset="1" stop-color="#0e0d33" stop-opacity=".95"/></linearGradient><linearGradient id="${id}l" gradientUnits="userSpaceOnUse" x1="${f(room.x)}" y1="0" x2="${f(room.x + room.w)}" y2="0"><stop stop-color="#97a2ff"/><stop offset=".6" stop-color="#cdb9ff"/><stop offset="1" stop-color="#ffe9cc"/></linearGradient><linearGradient id="${id}f" gradientUnits="userSpaceOnUse" x1="${f(room.x)}" y1="0" x2="${f(room.x + room.w * 0.28)}" y2="0"><stop stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>${beside ? `<mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="0" width="${f(W)}" height="${f(H)}"><rect x="${f(room.x)}" width="${f(room.w)}" height="${f(H)}" fill="url(#${id}f)"/></mask>` : ""}</defs>${stars}${beside ? `<g mask="url(#${id}m)">${drawn}</g>` : drawn}`;
}

/** Only totals: one bar, wide as long as each was. */
function blocks(b: LiveBox, totals: Night["totals"], tall: boolean): TemplateResult {
  const w = b.watch, sum = totals.reduce((all, [, s]) => all + s, 0), gap = w ? 1.5 : 2.5, free = b.w - gap * (totals.length - 1), high = tall ? b.h * (w ? 0.34 : 0.4) : w ? 14 : 20;
  return html`<div class="cml row" style=${`left:0;right:0;bottom:0;height:${f(high)}px;gap:${gap}px;align-items:stretch`}>${totals.map(([stage, s]) => {
    const wide = Math.max(4, (free * s) / sum), color = STAGE_COLORS[stage];
    return html`<div style=${`width:${f(wide)}px;flex:none;position:relative;background:linear-gradient(${mix(color, "#ffffff", 0.12)},${color})`}>${tall && wide > (w ? 44 : 62) ? html`<div class="cml sub cms" style=${`left:${w ? 9 : 14}px;bottom:${w ? 8 : 12}px;color:${stage === "deep" ? "#fff" : "#17163c"}`}>${STAGE_WORDS[stage]}</div>` : nothing}</div>`;
  })}</div>`;
}

/** Only hours: this night and the six before it. */
function bars(b: LiveBox, asleep: number, tall: boolean): string {
  const w = b.watch, beside = isWide(b) && !tall, y0 = b.h * (tall ? (w ? 0.57 : 0.47) : beside ? (w ? 0.36 : 0.2) : w ? 0.66 : 0.62), left = beside ? b.w * (w ? 0.55 : 0.46) : w ? 10 : 16, right = b.w - (w ? 10 : 16), foot = beside ? (w ? 10 : 16) : 0;
  const step = (right - left) / 7, wide = Math.min(step * 0.62, w ? 18 : 30), list = [...WEEK.map((share) => 8 * 3600 * share), asleep], most = Math.max(8 * 3600, ...list), high = b.h - foot - y0 - (beside ? 0 : 4);
  return list.map((s, i) => { const h = Math.max(6, (high * s) / most); return `<rect x="${f(right - wide - (6 - i) * ((right - left - wide) / 6))}" y="${f(b.h - foot - h)}" width="${f(wide)}" height="${f(h + (foot === 0 ? 12 : 0))}" rx="${f(Math.min(wide / 2, 7))}" fill="${i === 6 ? "#b9a6ff" : "#7e82da"}" opacity="${i === 6 ? 1 : 0.5}"/>`; }).join("");
}

export const sleepnight: LiveStill = (t) => {
  const b = t.box, w = b.watch, s = nightOf(t), wide = isWide(b), tall = wide && b.h >= (w ? 108 : 190), edge = edgeOf(b), stages = s.picture === "stages";
  const title = given(t) || s.title;
  const dawn: Pool = { color: "#ffd9a8", strength: 0.9, x: 1, y: tall ? 0.46 : 0.42, wide: wide ? (tall ? 0.4 : 0.3) : 0.5, high: 0.6 };
  const vars = s.empty !== undefined ? ground([[0, "#23234a"], [1, "#15152e"]]) : stages ? ground([[0, "#17143c"], [0.3, "#1f1e58"], [0.62, "#4a3486"], [0.86, "#a8568a"], [1, "#ec9a7c"]], 96, dawn) : ground([[0, "#1b1948"], [1, "#2c2768"]], 150);
  const drawn = stages ? scene(b, nightDrawing(b, tall)) : s.picture === "totals" ? blocks(b, s.totals, tall) : s.picture === "nights" && s.asleep !== undefined ? scene(b, bars(b, s.asleep, tall)) : nothing;
  if (s.empty !== undefined) return { vars, body: html`<div class="pad" style=${`padding:${edge}px;gap:${w ? 1 : 3}px`}>${nameLine(b, title, b.w - 2 * edge)}${word(s.empty, b.w - 2 * edge, w ? (wide ? 20 : 13.5) : wide ? 26 : 19)}</div>` };
  const short = s.second.replace(" than usual", "");
  const number = (size: number) => (s.asleep === undefined ? nothing : big(timeParts(s.asleep), size));
  if (tall && !w) {
    const size = 60 * Math.min(1.35, Math.max(1, Math.min(b.w / 361, b.h / 218))), left = b.w - 2 * edge - (s.asleep === undefined ? 0 : wordsWidth(timeParts(s.asleep).map(([n, u]) => n + u).join(""), size * 0.78)) - 14;
    return { vars, body: html`${drawn}<div class="pad" style=${`padding:16px ${edge}px`}><div class="row" style="align-items:flex-start">${number(size)}<div class="col sp" style=${s.asleep === undefined ? "" : "align-items:flex-end;padding-top:2px"}>${line("nm", title, left, 17)}${underLine(b, firstFit(left, 12.5, s.second, short), left)}</div></div></div>${s.ends === undefined ? nothing : html`<div class="cml sub cms" style=${`left:${edge}px;bottom:12px`}>${s.ends[0]}</div><div class="cml sub cms" style=${`right:${edge}px;bottom:12px`}>${s.ends[1]}</div>`}` };
  }
  const size = wide ? (w ? (tall ? 38 : 30) : 40) : w ? 25 : 36, px = b.w - 2 * edge, third = wide && s.second !== "", free = px - wordsWidth(title, nameSize(b)) - 8, beside = firstFit(free, subSize(b), short, wordsWidth(short, subSize(b)) <= free ? short : "");
  return { vars, body: html`${drawn}<div class="pad" style=${`padding:${w ? (tall ? 10 : 7) : 13}px ${edge}px`}><div class="row" style="gap:6px;justify-content:space-between">${nameLine(b, title, px)}${third && w ? underLine(b, beside, free) : nothing}</div><div style=${`margin-top:${w ? (tall ? 5 : 3) : 6}px`}>${number(size)}</div>${third && !w ? html`<div class="end" style=${s.picture === "totals" ? "margin-bottom:12px" : ""}>${underLine(b, s.second, b.w * 0.5)}</div>` : nothing}</div>` };
};

export function nightPlain(t: LiveDraw): LivePlain {
  const s = nightOf(t), base = { icon: t.icon, name: given(t) || s.title, unit: "", buttons: [] };
  if (s.asleep === undefined) return { ...base, kind: { is: "words" }, name: given(t) || t.name, value: s.empty ?? "Last night", line: "", tone: "rest", isGone: false };
  const whole = NIGHT.reduce((sum, [, h]) => sum + h, 0);
  const at = (share: number): number => { let sum = 0; for (const [stage, h] of NIGHT) { sum += h; if (sum >= share * whole) return 1 - DEPTH[stage]; } return 0.5; };
  return { ...base, kind: s.picture === "stages" ? { is: "chart", values: times(48, (i) => at((i + 0.5) / 48)), marks: [] } : s.picture === "nights" ? { is: "chart", values: [...WEEK.map((share) => share * 0.8), Math.min(1, s.asleep / 36_000)], marks: [], isBars: true } : { is: "words" }, value: timeSpell(s.asleep), line: s.second, tone: "cool", isGone: false };
}

// ── the big clock ────────────────────────────────────────────────────────

const SKIES: readonly (readonly [hour: number, top: string, foot: string])[] = [[0, "#0b0d20", "#17173a"], [5, "#12132e", "#2a2350"], [6.5, "#332c63", "#a0596c"], [8.5, "#23589a", "#5a93c4"], [12, "#1d5fae", "#4c92cf"], [16.5, "#24589c", "#6c8fb9"], [18.5, "#30306e", "#a7616b"], [20.5, "#17183e", "#3a2c5e"], [22, "#0d0f26", "#1b1a40"], [24, "#0b0d20", "#17173a"]];
function skyOf(hour: number): readonly [string, string] {
  const i = Math.max(1, SKIES.findIndex(([h]) => h > hour)), a = SKIES[i - 1]!, b = SKIES[i]!, share = (hour - a[0]) / (b[0] - a[0]);
  return [mix(a[1], b[1], share), mix(a[2], b[2], share)];
}

export interface BigTime { time: string; half: string; left: string; right: string; alarm: boolean; hour: number; night: boolean }
export function bigTime(t: LiveDraw): BigTime | undefined {
  const own = t.entity === undefined, now = momentOf(t), at = own ? now : momentIn(t.entity, now), wide = isWide(t.box);
  if (at === undefined) return undefined;
  const clock = clockOfDay(at), hour = at.getHours() + at.getMinutes() / 60, night = hour >= 21 || hour < 6, base = { time: clock.time, hour, night };
  if (!own) return { ...base, half: clock.half, left: t.name, right: wide ? nearDay(at, now) : "", alarm: false };
  const ring = t.sample ? new Date(2026, 11, 24, 6, 30) : momentIn(t.role("alarm")[0], now), soon = wide && ring !== undefined && ring.getTime() - now.getTime() < 86_400_000 && ring > now;
  return { ...base, half: "", left: given(t) || dayWords(at, wide && !t.box.watch ? { weekday: "long", month: "long", day: "numeric" } : { weekday: "short", month: "short", day: "numeric" }), right: soon ? clockWords(ring) : "", alarm: soon };
}
/** How wide the digits are for letters one point high. */
const clockWide = (s: BigTime): number => [...s.time].reduce((sum, c) => sum + (c === ":" ? 0.29 : 0.61), 0) + (s.half === "" ? 0 : 0.6);

export const bigclock: LiveStill = (t) => {
  const b = t.box, w = b.watch, edge = edgeOf(b), s = bigTime(t), wide = isWide(b), px = b.w - 2 * edge;
  if (s === undefined) return { vars: ground(REST), body: html`<div class="pad" style=${`padding:${edge}px`}>${nameLine(b, t.name, px)}<div class="cmc">${word("No time set", px, w ? (wide ? 22 : 15) : wide ? 30 : 22)}</div></div>` };
  const [top, foot] = skyOf(s.hour), hasLine = s.left !== "" || s.right !== "", high = hasLine ? (w ? 15 : wide ? 20 : 17) : 0;
  const size = Math.max(18, Math.min(px / clockWide(s), (b.h - 2 * edge - high - (hasLine ? (w ? 5 : 9) : 0)) / 0.76)), right = s.right === "" ? 0 : wordsWidth(s.right, nameSize(b)) + (s.alarm ? 20 : 0) + 8;
  return { vars: `${ground([[0, top], [1, foot]])};color:${s.night ? "#9c9ac0" : "#fff"}`, body: html`<div class="pad" style=${`padding:${edge}px`}>${hasLine ? html`<div class="row" style=${`gap:6px;height:${high}px;justify-content:space-between`}>${nameLine(b, s.left, px - right)}${s.right === "" ? nothing : html`<div class="row nm" style="gap:5px;flex:none">${s.alarm ? t.symbol("alarm.fill", w ? 11 : 15) : nothing}${s.right}</div>`}</div>` : nothing}<div class="cmc" style=${hasLine ? `padding-top:${w ? 5 : 9}px` : ""}><div class="cmk" style=${`font-size:${f(size)}px;line-height:${f(size * 0.76)}px`}>${s.time}${s.half === "" ? nothing : html`<small style=${`font-size:${f(Math.max(w ? 12 : 14, size * 0.3))}px`}>${s.half}</small>`}</div></div></div>` };
};

export function clockPlain(t: LiveDraw): LivePlain {
  const s = bigTime(t), base = { icon: t.icon, buttons: [], kind: { is: "words" } } as const;
  if (s === undefined) return { ...base, name: t.name, value: "?", unit: "", line: "No time set", tone: "rest", isGone: true };
  return { ...base, name: s.left, value: s.time, unit: s.half === "" ? "" : ` ${s.half}`, line: s.right === "" ? "" : s.alarm ? `Alarm ${s.right}` : s.right, tone: "rest", isGone: false };
}

// ── sounds for sleep ─────────────────────────────────────────────────────

type Scene = "rain" | "waves" | "forest" | "fire";
const SOUND_SCENES: readonly (readonly [Scene, string, RegExp, icon: string, top: string, foot: string])[] = [
  ["rain", "Rain", /\b(rain|rainy|rainfall|raindrops|storm|thunder|thunderstorm|shower)\b/i, "cloud.rain.fill", "#17506f", "#0d2738"],
  ["waves", "Waves", /\b(waves?|ocean|sea|surf|beach|seaside|shore)\b/i, "water.waves", "#146072", "#0a2a3c"],
  ["forest", "Forest", /\b(forest|woods|birds|crickets|jungle|nature|rainforest)\b/i, "tree.fill", "#1f5a3e", "#0c2a20"],
  ["fire", "Fire", /\b(fire|fireplace|campfire|bonfire|fireside)\b/i, "flame.fill", "#7a3a1c", "#331610"],
];
const PLAIN_SOUND = ["#3b3f78", "#1b1d3c"] as const;
const SILENCE = /^(off|none|stop|stopped|silence|no sound|mute)$/i;

export interface Noise { name: string; word: string; line: string; scene: number; on: boolean; gone: boolean; picks: readonly { name: string; icon: string; on: boolean }[] }
export function noiseOf(t: LiveDraw): Noise {
  const machine = /^(input_)?select\./.test(t.entity?.entity_id ?? ""), option = t.option("sounds"), picked = Array.isArray(option) && option.length > 0;
  const options = listOf(t.entity, "options").filter((one) => !SILENCE.test(one));
  const sounds = t.sample ? ["Rain", "Waves", "Forest", "Fire"] : picked ? option.map(String).filter((one) => !machine || options.includes(one)) : machine ? options : picksOf(t, "sounds", 200);
  const windows = windowsOf(sounds, picked).map((one, i) => ({ ...one, scene: one.name === SOUND_SCENES[i]![1] ? i : SOUND_SCENES.findIndex(([, , words]) => words.test(one.name)) === i ? i : -1 }));
  const wide = isWide(t.box) && t.box.h >= (t.box.watch ? 100 : 140), gone = !t.sample && isGone(t.entity), power = t.role("switch")[0];
  const on = t.sample || (!gone && (machine ? !SILENCE.test(t.entity?.state ?? "") && power?.state !== "off" : soundOf(t.entity).playing));
  const heard = windows.map((one) => one.sound ?? ""), has = windows.filter((one) => one.sound !== undefined);
  const now = t.sample ? 0 : machine ? heard.indexOf(t.entity?.state ?? "") : playingPick(t.entity, heard), here = windows[now] ?? (on ? undefined : has[0]);
  // When it stops is the timer's, which a still does not know.
  return { name: given(t) || (gone ? t.name : ""), word: gone ? "No answer" : here?.name ?? (on ? "Playing" : "No sounds"), line: gone ? (wide ? "" : given(t) || t.name) : t.sample ? "Stops in 30 min" : !on ? "Off" : here === undefined ? "" : "Playing", scene: here?.scene ?? -1, on, gone, picks: has.map((one) => ({ name: one.name, icon: one.scene < 0 ? "waveform" : SOUND_SCENES[one.scene]![3], on: on && one === here })) };
}

/** A fir of three skirts, its foot at y. */
function fir(x: number, y: number, high: number, wide: number): string {
  const top = y - high, side = (way: 1 | -1): readonly string[] => [`${f(x + way * wide * 0.27)} ${f(top + high * 0.36)}`, `${f(x + way * wide * 0.13)} ${f(top + high * 0.33)}`, `${f(x + way * wide * 0.4)} ${f(top + high * 0.68)}`, `${f(x + way * wide * 0.2)} ${f(top + high * 0.64)}`, `${f(x + way * wide * 0.5)} ${f(y + 2)}`];
  return `M${f(x)} ${f(top)}L${side(1).join("L")}L${[...side(-1)].reverse().join("L")}z`;
}

/** The sound as a picture, beside the words. */
function soundDrawing(b: LiveBox, scene: number, foot: number, clear: number): string {
  const w = b.watch, { w: W, h: H } = b, from = isWide(b) ? clear : 0, x0 = W * from, rw = W - x0, rh = H - foot, id = artId("ns"), what = SOUND_SCENES[scene]?.[0];
  let drawn = "";
  if (what === "rain") drawn = times(w ? 34 : 80, (i) => { const long = (w ? 6 : 9) + rnd(i + 6) * (w ? 6 : 11), way = rnd(i + 202), y = -long + way * (rh + long * 2), x = x0 + rnd(i + 401) * (rw + 20) - way * rh * 0.28; return `<path d="M${f(x)} ${f(y)}l${f(-long * 0.28)} ${f(long)}" stroke="#a5e0ff" stroke-opacity="${f(0.25 + 0.6 * rnd(i + 80))}" stroke-width="${f([1.1, 1.5, 2][i % 3]! * (w ? 0.8 : 1))}" stroke-linecap="round"/>`; }).join("");
  else if (what === "waves") drawn = [0.62, 0.46, 0.3].map((share, i) => `<path d="${liquid(W, H, share, i * 0.3, w ? 3 : 5, W * [0.42, 0.34, 0.27][i]!)}" fill="url(#${id}${i})"/>`).join("");
  else if (what === "forest") drawn = [0, 1].map((row) => times(w ? 6 : 8, (i) => { const n = w ? 6 : 8, h = H * ([0.74, 0.52][row]! + 0.2 * rnd(i + row * 20 + 3)), wd = h * 0.5, x = x0 + (rw * (i + 0.5 * row + 0.4 * rnd(i + 70 + row))) / (n - 1); return `<path d="${fir(x, H, h, wd)}" fill="${["#3b8a5f", "#1b5a3c"][row]}" opacity="${[0.55, 0.85][row]}"/>`; }).join("")).join("");
  else if (what === "fire") drawn = times(w ? 18 : 40, (i) => { const way = rnd(i + 2); return `<circle cx="${f(x0 + rw * (0.1 + 0.8 * rnd(i + 101)))}" cy="${f(rh - way * rh)}" r="${f((0.9 + 1.5 * rnd(i + 6)) * (w ? 0.8 : 1))}" fill="#ffc27a" opacity="${f((1 - way) * (0.4 + 0.6 * rnd(i + 9)))}"/>`; }).join("");
  else drawn = times(w ? 24 : 52, (i) => `<circle cx="${f(x0 + rw * rnd(i + 101))}" cy="${f(rh * rnd(i + 202))}" r="${f(1 + rnd(i + 6))}" fill="#c9cdff" opacity="${f(0.2 + 0.5 * rnd(i + 44))}"/>`).join("");
  const grads = what !== "waves" ? "" : [0.62, 0.46, 0.3].map((share, i) => `<linearGradient id="${id}${i}" gradientUnits="userSpaceOnUse" x1="0" y1="${f(H * (1 - share))}" x2="0" y2="${f(H)}"><stop stop-color="${["#2e93a8", "#3fb0c2", "#7fd6de"][i]}" stop-opacity="${[0.5, 0.5, 0.42][i]}"/><stop offset="1" stop-color="#0a2a3c" stop-opacity=".2"/></linearGradient>`).join("");
  return `<defs>${grads}<linearGradient id="${id}f" gradientUnits="userSpaceOnUse" ${from > 0 ? `x1="${f(x0)}" y1="0" x2="${f(x0 + rw * 0.3)}" y2="0"` : `x1="0" y1="${f(H * 0.5)}" x2="0" y2="${f(H * 0.72)}"`}><stop stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="0" width="${f(W)}" height="${f(H)}"><rect x="${f(x0)}" width="${f(rw)}" height="${f(H)}" fill="url(#${id}f)"/></mask></defs><g mask="url(#${id}m)">${drawn}</g>`;
}

export const whitenoise: LiveStill = (t) => {
  const b = t.box, w = b.watch, s = noiseOf(t), wide = isWide(b), edge = edgeOf(b), hasPicks = wide && b.h >= (w ? 100 : 140) && s.picks.length > 1 && !s.gone, chip = w ? 32 : 38;
  const [top, foot] = s.scene < 0 ? PLAIN_SOUND : [SOUND_SCENES[s.scene]![4], SOUND_SCENES[s.scene]![5]];
  const vars = s.gone ? ground(REST) : s.on ? ground([[0, top], [1, foot]], 165, SOUND_SCENES[s.scene]?.[0] === "fire" ? { color: "#ff9a3c", strength: 0.6, x: 0.68, y: 1, wide: 0.5, high: 0.9 } : undefined) : ground([[0, mix(top, "#24262c", 0.72)], [1, mix(foot, "#1b1c20", 0.7)]], 165);
  const size = wide ? (w ? (hasPicks ? 28 : 26) : hasPicks ? 38 : 32) : w ? 22 : 32, button = wide ? (w ? 38 : hasPicks ? 52 : 48) : w ? 32 : 42, icon = s.on ? "pause.fill" : "play.fill";
  const px = b.w - 2 * edge - (wide && !s.gone ? button + 10 : 0), large = word(s.word, px, size, `line-height:1.08;letter-spacing:-.03em;${s.gone ? "opacity:.75" : ""}`);
  // The picture begins where the longest of its words ends.
  const clear = Math.min(0.72, Math.max(0.38, (edge + Math.max(wordsWidth(s.word, size), wordsWidth(s.line, 13)) + 8) / b.w));
  const drawn = s.gone ? nothing : html`<div style=${`position:absolute;inset:0;opacity:${s.on ? 1 : 0.3}`}>${scene(b, soundDrawing(b, s.scene, hasPicks ? chip + (w ? 12 : 18) : 0, clear))}</div>`;
  if (!wide) return { vars, body: html`${drawn}<div class="pad" style=${`padding:${edge - 2}px`}>${large}${underLine(b, s.line, px)}${s.gone ? nothing : html`<div class="end" style="align-self:flex-end">${round(t, icon, button, foot)}</div>`}</div>` };
  const plate = s.on ? top : "#34363d";
  return { vars, body: html`${drawn}<div class="pad" style=${`padding:${hasPicks ? (w ? 5 : 8) : 0}px ${edge}px ${hasPicks ? (w ? 8 : 12) : 0}px`}><div class="row" style="flex:1;gap:8px"><div class="col sp" style=${`gap:${w ? 0 : 1}px`}>${b.h >= (w ? 100 : 140) ? underLine(b, s.name, px) : nothing}${large}${underLine(b, s.line, px)}</div>${s.gone ? nothing : round(t, icon, button, foot)}</div>${hasPicks ? html`<div class="row" style=${`gap:${w ? 5 : 7}px;margin:0 ${w ? -2 : -4}px`}>${s.picks.map((one) => html`<div class="cmp" style=${`height:${chip}px;${one.on ? `background:#fff;color:${foot}` : `background:linear-gradient(${mix(plate, "#ffffff", 0.1)},${mix(plate, "#ffffff", 0.06)})`}`}>${t.symbol(one.icon, 15)}${w ? nothing : line("", one.name, (b.w - 2 * edge) / s.picks.length - 36, 14)}</div>`)}</div>` : nothing}</div>` };
};

export function noisePlain(t: LiveDraw): LivePlain {
  const s = noiseOf(t);
  return { kind: { is: "words" }, icon: t.icon, name: s.name || t.name, value: s.gone ? "?" : s.word, unit: "", line: s.gone ? s.word : s.line, tone: s.on ? "cool" : "rest", isGone: s.gone, buttons: s.gone ? [] : [{ id: "top", icon: s.on ? "pause.fill" : "play.fill", isOn: s.on, isMain: true }] };
}

export const NIGHT_STYLES = `
.cmc{flex:1;min-height:0;display:flex;align-items:center}
.cmk{font-weight:600;letter-spacing:-.035em;white-space:nowrap}.cmk small{font-weight:600;letter-spacing:0;opacity:.85;margin-left:.25em;line-height:0}
.cmp{flex:1 1 0;min-width:0;border-radius:99px;display:flex;align-items:center;justify-content:center;gap:5px;font-size:14px;font-weight:600;white-space:nowrap}`;
