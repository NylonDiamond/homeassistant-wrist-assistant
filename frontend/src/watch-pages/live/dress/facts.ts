// What a tile shows, in plain facts (`plain.ts`), for a whole style to draw. By
// the kind of thing first: a light, a lock, a thermostat, a sensor, a timer, so
// a face that nobody wrote anything for says what it shows too. Then the faces
// that are with many things or say more. The words and numbers are those of the
// faces' own drawings.

import { humanize, tileKind } from "../../model.js";
import type { LiveEntity } from "../../live-tiles.js";
import { agendaOf, planWhen, plansOf } from "../agenda.js";
import { answering } from "../around.js";
import { minuteWords, sentence } from "../art.js";
import { seenBy } from "../camera.js";
import { carOf, chargeWords } from "../car.js";
import { dayOf, readingWords, roomHeats, scaleOf, stepAt } from "../chart.js";
import { type Heat, amountOf, choiceWords, heatOf, heatWords } from "../climate.js";
import { binWhen, daysTo, nextBins, untilOf } from "../days-dates.js";
import { timeOfDay } from "../days.js";
import { calmWords, looseOf, openingOf, type Opening } from "../doors.js";
import { barsOf, boughtOf, flowNow, madeOf, usersOf } from "../energy.js";
import { garageWords, liftOf } from "../entries.js";
import { type LiveDraw, clamp, isGone, numberOf } from "../kit.js";
import { alarmOf, doorOf } from "../lock.js";
import { somebody } from "../people.js";
import { workOf } from "../power.js";
import { lampOf, sceneNow, shadeOf } from "../room.js";
import { routineLine } from "../scenes.js";
import { weatherOf } from "../sky.js";
import { inputIcon, soundOf, speakersOf } from "../sound.js";
import { lastRan, symbolOf } from "../switch-parts.js";
import { mealsOf, parcelsIn, printOf } from "../things.js";
import { plantsOf } from "../things-water.js";
import { clockFace, clockOf, rowsOf } from "../timer.js";
import { screenOf } from "../tv.js";
import { batteriesOf, megabits, speedWords } from "../upkeep.js";
import { ageWords, clockWords, digits, hourWords, listOf, minutesOf, minutesSince, plainName, seedOf, textOf } from "../words.js";
import type { LivePlain, LivePlainRow, LiveTone } from "./plain.js";

type Says = Partial<LivePlain> & Pick<LivePlain, "kind">;
type Facts = (t: LiveDraw, entity: LiveEntity | undefined) => LivePlain | undefined;

const say = (t: LiveDraw, says: Says): LivePlain => ({ icon: t.icon, name: t.name, value: "", unit: "", line: "", tone: "rest", buttons: [], isGone: false, ...says });

/** Nothing is known of it. Its kind stays, with nothing on it. */
const gone = (t: LiveDraw, kind: LivePlain["kind"], more: Partial<LivePlain> = {}): LivePlain => say(t, { kind, value: "?", line: "Offline", isGone: true, ...more });
const WORDS = { is: "words" } as const;
const BUTTON = { is: "button" } as const;
const share = (v: number, low = 0, high = 100): number => clamp((v - low) / Math.max(1e-6, high - low), 0, 1);
const heard = (list: readonly LiveEntity[]): LiveEntity | undefined => list.find((one) => !isGone(one));
const unitOf = (entity: LiveEntity | undefined): string => textOf(entity, "unit_of_measurement") ?? "";
/** The tile's own symbol, or that of what it shows now. */
const iconOr = (t: LiveDraw, icon: string): string => (t.icon === t.face.icon ? icon : t.icon);

// ── one thing, by its kind ───────────────────────────────────────────────

const light: Facts = (t, e) => {
  if (t.sample) return say(t, { kind: { is: "level", share: 0.7 }, value: "70", unit: "%", tone: "on", light: t.kept ?? [255, 188, 99] });
  const s = lampOf(e);
  if (s.gone) return gone(t, { is: "level", share: undefined });
  if (!s.on) return say(t, { kind: { is: "level", share: s.slides ? 0 : undefined }, value: "Off" });
  return say(t, { kind: { is: "level", share: s.slides ? s.v / 100 : undefined }, value: s.slides ? String(s.v) : "On", unit: s.slides ? "%" : "", tone: "on", light: t.kept ?? s.color });
};

const turnsOn: Facts = (t, e) => {
  const icon = iconOr(t, t.sample ? t.face.icon : symbolOf(e));
  if (t.sample) return say(t, { icon, kind: BUTTON, value: "On", tone: "on" });
  if (isGone(e)) return gone(t, BUTTON, { icon });
  const on = e!.state === "on";
  const power = heard(t.role("power"));
  const watts = numberOf(power);
  const since = minutesSince(e);
  return say(t, {
    icon, kind: BUTTON, value: on ? "On" : "Off", tone: on ? "on" : "rest",
    line: watts !== undefined && on ? `${digits(watts, watts < 10 ? 1 : 0)} ${unitOf(power) || "W"}` : on && since !== undefined && since >= 1 ? `For ${ageWords(since)}` : "",
  });
};

const run: Facts = (t, e) => {
  const icon = iconOr(t, t.sample ? t.face.icon : symbolOf(e));
  if (!t.sample && (e?.state === undefined || e.state === "unavailable")) return gone(t, BUTTON, { icon });
  const busy = tileKind(e?.entity_id ?? "") === "script" && e?.state === "on";
  const last = t.sample ? undefined : lastRan(e);
  return say(t, { icon, kind: BUTTON, value: busy ? "Running" : "Run", line: last === undefined || busy ? "" : sentence(last), tone: busy ? "on" : "rest" });
};

/** What a finger does to a door that goes up or down. A knob that goes to the
 * side would do nothing there, so it is a level. */
const LIFTS: Readonly<Record<string, string>> = { garage: "Slide up to open", bridge: "Pull down to open" };
const canStop = (e: LiveEntity | undefined): boolean => tileKind(e?.entity_id ?? "") === "cover" && (Number(e?.attributes?.supported_features ?? 0) & 8) !== 0;

/** A lock, or a door that opens as one: `type` is lock, garage, gate or bridge. */
const bolt = (type: string): Facts => (t, e) => {
  const cover = type !== "lock", lift = LIFTS[type], isTap = t.option("how") === "tap";
  const s = t.sample ? doorOf(cover ? "closed" : "locked", type, false) : doorOf(e?.state, type, heard(t.role("door"))?.state === "on");
  const shut = cover ? "Slide to open" : "Slide to unlock";
  if (s.gone) return gone(t, lift !== undefined ? { is: "level", share: undefined } : isTap ? BUTTON : { is: "slide", share: 0, isOpen: false, hint: "" });
  const at = cover && !t.sample && (type === "garage" || numberOf(e, "current_position") !== undefined) ? liftOf(e) : s.busy ? 0.5 : s.open ? 1 : 0;
  return say(t, {
    icon: iconOr(t, cover ? (s.open ? "door.garage.open" : "door.garage.closed") : s.open ? "lock.open.fill" : "lock.fill"),
    // Where a tap opens it there is no slide to draw.
    kind: lift !== undefined ? { is: "level", share: at } : isTap ? BUTTON : { is: "slide", share: at, isOpen: s.open, hint: s.busy ? "" : s.open ? (cover ? "Tap to close" : "Tap to lock") : shut },
    line: lift === undefined || s.busy || isTap ? "" : s.open ? "Tap to close" : lift,
    buttons: s.busy && !t.sample && canStop(e) ? [{ id: "stop", icon: "stop.fill", word: "Stop", isMain: true }] : [],
    value: cover && !t.sample ? garageWords(e, s.words) : s.words, tone: s.warn ? "bad" : s.open ? "open" : "good",
  });
};

const cover: Facts = (t, e) => {
  if (/^(garage|gate|door)$/.test(String(e?.attributes?.device_class ?? ""))) return bolt(e?.attributes?.device_class === "garage" ? "garage" : "gate")(t, e);
  const s = t.sample ? { gone: false, v: 62, slides: true, words: "62% open" } : shadeOf(e);
  if (s.gone) return gone(t, { is: "level", share: undefined });
  const moves = s.words === "Opening" || s.words === "Closing";
  const v = Math.round(s.v);
  return say(t, {
    kind: { is: "level", share: s.slides || v < 2 || v > 98 ? v / 100 : undefined }, tone: v < 2 ? "rest" : "on", light: undefined,
    ...(v > 1 && v < 99 && s.slides ? { value: String(v), unit: "%", line: moves ? s.words : "Open" } : { value: s.words.replace(/^\d+% /, "") || "Open" }),
    buttons: [{ id: "up", icon: "chevron.up" }, { id: "down", icon: "chevron.down" }],
  });
};

function dialOf(t: LiveDraw, s: Heat): LivePlain {
  if (s.gone) return gone(t, { is: "dial", now: undefined, target: undefined });
  const at = (v: number | undefined) => (v === undefined ? undefined : share(v, s.low, s.high));
  const big = s.target !== undefined && t.option("big") === "target" ? s.target : s.now ?? s.target;
  return say(t, {
    kind: { is: "dial", now: at(s.now), target: at(s.target), ends: [`${digits(s.low, 0)}°`, `${digits(s.high, 0)}°`] },
    value: big === undefined ? s.mode : digits(big, s.step < 1 ? 1 : 0), unit: big === undefined ? "" : "°", line: heatWords(s),
    tone: s.act > 0 ? "warm" : s.act < 0 ? "cool" : "rest", buttons: s.target === undefined ? [] : [{ id: "less", icon: "minus" }, { id: "more", icon: "plus" }],
  });
}
const SAMPLE_HEAT: Heat = { gone: false, mode: "Heat", modes: [], now: 67, target: 70, low: 55, high: 85, act: 1, hum: undefined, eta: "", step: 1 };
const climate: Facts = (t, e) => {
  const s = t.sample ? SAMPLE_HEAT : heatOf(e, heard(t.role("temperature")));
  const plain = dialOf(t, s);
  const low = numberOf(e, "target_temp_low");
  const high = numberOf(e, "target_temp_high");
  if (plain.kind.is !== "dial" || s.target === undefined || low === undefined || high === undefined || numberOf(e, "temperature") !== undefined) return plain;
  return { ...plain, kind: { ...plain.kind, target: share(low, s.low, s.high), high: share(high, s.low, s.high) }, line: s.act === 0 ? `${digits(low)}° to ${digits(high)}°` : plain.line };
};

/** Something with a target of its own that is no thermostat. */
const target = (sample: number, now: string, low: string, high: string, tone: LiveTone, unit: string): Facts => (t, e) => {
  if (t.sample) return say(t, { kind: { is: "dial", now: 0.4, target: 0.6 }, value: String(sample), unit, line: `Set to ${sample}${unit}`, tone });
  if (isGone(e)) return gone(t, { is: "dial", now: undefined, target: undefined });
  const on = e!.state !== "off";
  const [min, max] = [numberOf(e, low) ?? 0, numberOf(e, high) ?? 100];
  const goal = numberOf(e, unit === "%" ? "humidity" : "temperature");
  const is = numberOf(heard(t.role("humidity"))) ?? numberOf(e, now);
  return say(t, {
    kind: { is: "dial", now: is === undefined ? undefined : share(is, min, max), target: !on || goal === undefined ? undefined : share(goal, min, max) },
    ...(is === undefined && goal === undefined ? { value: on ? "On" : "Off" } : { value: digits(is ?? goal!, 0), unit }),
    line: !on ? "Off" : goal === undefined ? "" : `Set to ${digits(goal, 0)}${unit}`, tone: on ? tone : "rest",
  });
};

const fan: Facts = (t, e) => {
  if (t.sample) return say(t, { kind: { is: "level", share: 0.6 }, value: "60", unit: "%", tone: "cool" });
  if (isGone(e)) return gone(t, { is: "level", share: undefined });
  const v = numberOf(e, "percentage");
  const on = e!.state === "on";
  const mode = textOf(e, "preset_mode");
  return say(t, { kind: { is: "level", share: v === undefined ? undefined : on ? v / 100 : 0 }, ...(on && v !== undefined ? { value: String(Math.round(v)), unit: "%" } : { value: on ? "On" : "Off" }), line: on && mode !== undefined ? choiceWords(mode) : "", tone: on ? "cool" : "rest" });
};

const amount: Facts = (t, e) => {
  const s = t.sample ? { gone: false, v: 104, min: 70, max: 130, step: 1, unit: "cm" } : amountOf(e);
  if (s.gone) return gone(t, { is: "level", share: undefined });
  return say(t, { kind: { is: "level", share: share(s.v, s.min, s.max) }, value: digits(s.v, 2), unit: s.unit, tone: "on" });
};

const choice: Facts = (t, e) => {
  if (t.sample) return say(t, { kind: WORDS, value: "Home" });
  return isGone(e) ? gone(t, WORDS) : say(t, { kind: WORDS, value: choiceWords(e!.state!) });
};

const valve: Facts = (t, e) => {
  if (t.sample) return say(t, { kind: BUTTON, value: "Open", line: "12 min left", tone: "cool" });
  if (isGone(e)) return gone(t, BUTTON);
  const open = /^(open|opening|on)$/.test(e!.state!);
  const since = minutesSince(e);
  return say(t, { kind: BUTTON, value: open ? "On" : "Off", line: open && since !== undefined && since >= 1 ? `For ${ageWords(since)}` : "", tone: open ? "cool" : "rest" });
};

const CLEANS = /^(cleaning|mowing|returning|returning_home|on)$/;
const vacuum: Facts = (t, e) => {
  if (t.sample) return say(t, { kind: { is: "level", share: 0.46 }, value: "Cleaning", line: "46% done", tone: "on", buttons: [{ id: "pause", icon: "pause.fill", isMain: true }] });
  if (isGone(e)) return gone(t, { is: "level", share: undefined });
  const runs = CLEANS.test(e!.state!);
  const done = numberOf(heard(t.role("done")));
  const battery = numberOf(heard(t.role("battery"))) ?? numberOf(e, "battery_level");
  return say(t, {
    kind: { is: "level", share: runs && done !== undefined ? done / 100 : battery === undefined ? undefined : battery / 100 }, value: humanize(e!.state!),
    line: runs && done !== undefined ? `${Math.round(done)}% done` : battery === undefined ? "" : `${Math.round(battery)}% battery`,
    tone: e!.state === "error" ? "bad" : runs ? "on" : "rest",
    buttons: runs ? [{ id: "pause", icon: "pause.fill", isMain: true }, { id: "home", icon: "house.fill" }] : [{ id: "start", icon: "play.fill", isMain: true }],
  });
};

/** What a sensor measures, by the table's own option where the face has it. */
const TYPES: Readonly<Record<string, string>> = {
  temperature: "temperature", humidity: "humidity", moisture: "humidity", carbon_dioxide: "co2", pm25: "pm25", pm10: "pm25", illuminance: "light", pressure: "pressure", atmospheric_pressure: "pressure",
};
const LEVELS = /^(battery|humidity|moisture)$/;
const sensor: Facts = (t, e) => {
  const now = new Date().getHours();
  const marks = [hourWords(now), hourWords(now + 12), "Now"];
  const drawnFrom = (past: (at: number) => number) => {
    const all = Array.from({ length: 49 }, (_, i) => past(i / 2 - 24));
    const [low, high] = [Math.min(...all), Math.max(...all)];
    return all.map((v) => 0.06 + 0.88 * share(v, low, high - low < 1e-6 ? low + 1 : high));
  };
  if (t.sample) return say(t, { kind: { is: "chart", values: drawnFrom(dayOf("co2", 1180, false, 0)), marks }, value: "1180", unit: "ppm", line: "A bit stuffy", tone: "warm" });
  if (isGone(e)) return gone(t, { is: "chart", values: [], marks: [] });
  const kind = String(e!.attributes?.device_class ?? "");
  const unit = unitOf(e);
  const v = numberOf(e);
  if (kind === "timestamp") {
    const left = minutesOf(e);
    return say(t, { kind: WORDS, value: left === undefined ? humanize(e!.state!) : left === 0 ? "Now" : clockWords(new Date(e!.state!)), line: left === undefined || left === 0 ? "" : `In ${minuteWords(left)}` });
  }
  if (v === undefined) return say(t, { kind: WORDS, value: humanize(e!.state!) });
  if (kind === "duration") return say(t, { kind: WORDS, value: minuteWords(minutesOf(e) ?? v) });
  if (unit === "%" && (LEVELS.test(kind) || kind === "")) return say(t, { kind: { is: "level", share: v / 100 }, value: digits(v, 0), unit, tone: kind === "battery" && v < 20 ? "bad" : "on" });
  const picked = t.option("type");
  const type = typeof picked === "string" && picked !== "other" ? picked : TYPES[kind] ?? "other";
  const meter = type === "other" && String(e!.attributes?.state_class ?? "").startsWith("total");
  const celsius = unit === "°C";
  const [low, high] = [t.option("low"), t.option("high")];
  const step = stepAt(scaleOf(type, celsius, typeof low === "number" ? low : undefined, typeof high === "number" ? high : undefined), v);
  return say(t, {
    kind: { is: "chart", values: drawnFrom(dayOf(meter ? "meter" : type, v, celsius, seedOf(e!.entity_id), v >= 0 && !unit.startsWith("°") ? 0 : -Infinity)), marks },
    value: readingWords(v, meter ? "meter" : type, celsius), unit, line: type === "other" || step === undefined ? "" : step.words, tone: "on",
  });
};

const OPENINGS: Readonly<Record<string, Opening>> = { window: "glass", motion: "motion", occupancy: "motion", presence: "motion", moisture: "leak" };
const binary: Facts = (t, e) => {
  const kind = String(e?.attributes?.device_class ?? "");
  if (t.sample) return say(t, { kind: WORDS, value: "Closed", tone: "good" });
  if (isGone(e)) return gone(t, WORDS);
  const on = e!.state === "on";
  if (/^(door|window|opening|garage_door|motion|occupancy|presence|moisture)$/.test(kind)) {
    const type = OPENINGS[kind] ?? "door";
    const s = openingOf(e, type);
    return say(t, { icon: iconOr(t, type === "motion" ? "figure.walk.motion" : type === "leak" ? "drop.fill" : type === "glass" ? (on ? "window.casement" : "window.casement.closed") : on ? "door.left.hand.open" : "door.left.hand.closed"), kind: WORDS, value: s.words, tone: !on ? "good" : type === "leak" ? "bad" : type === "motion" ? "on" : "open" });
  }
  const danger = /^(smoke|gas|carbon_monoxide|problem|safety|tamper|heat|cold|battery)$/.test(kind);
  const since = minutesSince(e);
  return say(t, { kind: WORDS, value: danger ? (on ? (kind === "battery" ? "Low" : kind === "problem" ? "Problem" : "Alarm") : kind === "battery" ? "Full" : "All clear") : on ? "On" : "Off", line: on && since !== undefined && since >= 1 ? `For ${ageWords(since)}` : "", tone: danger ? (on ? "bad" : "good") : on ? "on" : "rest" });
};

const person: Facts = (t, e) => {
  if (t.sample) return say(t, { icon: iconOr(t, "person.fill"), kind: WORDS, value: "Home", line: "Since 5:48 PM", tone: "good" });
  const s = somebody(e, t.name, { eta: heard(t.role("eta")), distance: heard(t.role("distance")), battery: heard(t.role("battery")) });
  if (s.gone) return gone(t, WORDS, { value: "Unknown", line: "" });
  return say(t, { kind: WORDS, value: s.at, line: s.eta > 0 ? `Home in ${minuteWords(s.eta)}` : s.far !== "" ? `${s.far} away` : s.since === undefined ? "" : `Since ${s.since}`, tone: s.home ? "good" : s.eta > 0 ? "cool" : "rest" });
};

const player: Facts = (t, e) => {
  if (t.sample) return say(t, { kind: { is: "player", share: 0.38, past: "1:24", length: "3:41", volume: 0.42, isPlaying: true }, value: "Golden Hour", line: "The Field Day", tone: "on", buttons: [{ id: "play", icon: "pause.fill", isMain: true }, { id: "next", icon: "forward.fill" }] });
  const s = soundOf(e);
  if (s.gone) return gone(t, { is: "player", isPlaying: false });
  const film = screenOf(e);
  const time = (minutes: number | undefined) => (minutes === undefined ? undefined : clockFace(minutes * 60));
  const plays = s.playing || film.plays;
  return say(t, {
    kind: { is: "player", picture: s.picture ?? film.picture, isPlaying: s.playing, volume: s.volume === undefined ? undefined : s.volume / 100, share: film.at === undefined || film.length === undefined ? undefined : film.at / film.length, past: time(film.at), length: time(film.length) },
    value: s.title !== "" ? s.title : film.app !== "" && s.on ? film.app : s.playing ? "Playing" : s.on ? "On" : "Off", line: s.artist !== s.title ? s.artist : "", tone: s.playing ? "on" : "rest",
    buttons: plays || s.on ? [{ id: "play", icon: s.playing ? "pause.fill" : "play.fill", isMain: true }, { id: "next", icon: "forward.fill" }] : [{ id: "on", icon: "power", isMain: true }],
  });
};
/** Of a player only how loud it is. */
const volume: Facts = (t, e) => {
  const s = t.sample ? { gone: false, volume: 42, muted: false, title: "" } : soundOf(e);
  if (s.gone) return gone(t, { is: "level", share: undefined });
  return say(t, { kind: { is: "level", share: s.muted ? 0 : s.volume === undefined ? undefined : s.volume / 100 }, ...(s.muted || s.volume === undefined ? { value: s.muted ? "Muted" : "Off" } : { value: String(s.volume), unit: "%" }), line: s.title, tone: s.muted || s.volume === undefined ? "rest" : "on" });
};

const timer: Facts = (t, e) => {
  const s = t.sample ? { mode: "run" as const, left: 504, length: 660 } : clockOf(e);
  if (!t.sample && isGone(e)) return gone(t, { is: "clock", left: undefined, isRunning: false });
  const runs = s.mode === "run";
  return say(t, {
    kind: { is: "clock", left: s.mode === "idle" || s.length <= 0 ? (s.mode === "idle" ? 1 : undefined) : clamp(s.left / s.length, 0, 1), isRunning: runs },
    value: s.mode === "done" ? "Done" : clockFace(s.left), line: runs ? `Ends at ${clockWords(new Date(Date.now() + s.left * 1000))}` : s.mode === "pause" ? "Paused" : s.mode === "done" ? "Tap to stop" : "Tap to start",
    tone: s.mode === "done" ? "good" : runs ? "warm" : "rest", buttons: s.mode === "idle" ? [{ id: "start", icon: "play.fill", isMain: true }] : [{ id: "pause", icon: runs ? "pause.fill" : "play.fill", isMain: true }, { id: "stop", icon: "xmark" }],
  });
};

const alarm: Facts = (t, e) => {
  if (t.sample) return say(t, { kind: { is: "slide", share: 0, isOpen: false, hint: "Slide to turn off" }, value: "On, Home", tone: "good" });
  const s = alarmOf(e, undefined, t.role("sensors").filter((one) => one.state === "on").map(t.nameOf));
  if (s.gone) return gone(t, BUTTON);
  if (s.state === "off") return say(t, { kind: BUTTON, value: "Off", buttons: s.ways.slice(0, 2).map((way) => ({ id: way.mode, icon: way.icon, word: way.name })) });
  return say(t, {
    kind: { is: "slide", share: 0, isOpen: false, hint: t.option("how") === "tap" ? "" : "Slide to turn off" }, value: s.state === "ring" ? "Alarm" : s.state === "wait" ? "Turning on" : `On, ${s.way}`,
    line: s.what ?? "", tone: s.state === "ring" ? "bad" : s.state === "wait" ? "warm" : "good",
  });
};

const calendar: Facts = (t, e) => {
  const all = t.sample ? [] : plansOf([...(e === undefined ? [] : [e]), ...t.role("calendars").filter((one) => one.entity_id !== e?.entity_id)]);
  if (t.sample) return say(t, { kind: { is: "list", rows: [{ id: "0", name: "Dentist", value: "9:30 AM", tone: "rest" }, { id: "1", name: "Lunch with Ben", value: "12:30 PM", tone: "rest" }] }, value: "2", tone: "on" });
  if (e !== undefined && isGone(e)) return gone(t, WORDS);
  const now = new Date().getHours() + new Date().getMinutes() / 60;
  const plans = agendaOf(all, now).plans.length > 0 ? all : all.slice(0, 6);
  if (plans.length === 0) return say(t, { kind: WORDS, value: "Nothing planned" });
  const rows = plans.slice(0, 8).map((one, i): LivePlainRow => ({ id: String(i), name: one.name, value: planWhen(one, now), tone: "rest" }));
  return rows.length === 1 ? say(t, { kind: WORDS, value: rows[0]!.name, line: rows[0]!.value, tone: "on" }) : say(t, { kind: { is: "list", rows }, value: "", tone: "on" });
};

const todo: Facts = (t, e) => {
  if (t.sample) return say(t, { kind: { is: "list", rows: rowsOf(undefined, 4).map((name, i) => ({ id: String(i), name, value: "", tone: "rest" as const })) }, value: "4", tone: "on" });
  if (isGone(e)) return gone(t, WORDS);
  const n = Math.round(numberOf(e) ?? 0);
  return say(t, { kind: WORDS, value: n === 0 ? "All done" : String(n), line: n === 0 ? "" : "To do", tone: n === 0 ? "good" : "on" });
};

const count: Facts = (t, e) => {
  if (e !== undefined && isGone(e)) return gone(t, WORDS);
  const v = e === undefined ? undefined : numberOf(e);
  const of = t.option("of");
  return say(t, { kind: typeof of === "number" && of > 0 && v !== undefined ? { is: "level", share: v / of } : WORDS, value: v === undefined ? (t.sample ? "5" : "0") : digits(v), line: typeof of === "number" && of > 0 ? `Of ${of}` : "", tone: "on", buttons: [{ id: "more", icon: "plus", isMain: true }] });
};

const weather: Facts = (t, e) => {
  const s = weatherOf(e, heard(t.role("temperature")), t.state("sun.sun"));
  if (t.sample) return say(t, { icon: iconOr(t, "cloud.sun.fill"), kind: WORDS, value: "64", unit: "°", line: "Partly cloudy", tone: "on" });
  return s.gone ? gone(t, WORDS) : say(t, { kind: WORDS, value: s.deg === undefined ? s.words : digits(s.deg, 0), unit: s.deg === undefined ? "" : "°", line: s.deg === undefined ? s.fact : s.words, tone: "on" });
};

const update: Facts = (t, e) => {
  if (isGone(e)) return gone(t, WORDS);
  const waits = e!.state === "on";
  return say(t, { kind: WORDS, value: waits ? "Update" : "Up to date", line: waits ? (textOf(e, "latest_version") ?? "") : "", tone: waits ? "warm" : "good" });
};

const time: Facts = (t, e) => {
  if (!t.sample && isGone(e)) return gone(t, WORDS);
  const minutes = t.sample ? 405 : timeOfDay(e);
  const key = heard(t.role("switch"));
  const on = key === undefined || key.state === "on";
  return say(t, { kind: WORDS, value: minutes === undefined ? "No time yet" : hourWords(minutes / 60, true), line: on ? sentence(t.role("days").map((one) => (isGone(one) ? "" : one.state ?? "")).find((one) => one !== "") ?? "") : "Off", tone: on ? "warm" : "rest" });
};

const sun: Facts = (t, e) => {
  if (isGone(e)) return gone(t, WORDS);
  const next = (key: string) => { const at = new Date(textOf(e, key) ?? ""); return Number.isFinite(at.getTime()) ? clockWords(at) : ""; };
  const up = e!.state === "above_horizon";
  return say(t, { kind: WORDS, value: next(up ? "next_setting" : "next_rising") || (up ? "Up" : "Down"), line: up ? "Sunset" : "Sunrise", tone: up ? "warm" : "cool" });
};

const plainWords: Facts = (t, e) => (isGone(e) ? gone(t, WORDS) : say(t, { kind: WORDS, value: humanize(e!.state!) }));

/** What the panel can say of any entity, by its kind. */
export const FACTS_BY_KIND: Readonly<Record<string, Facts>> = {
  light, switch: turnsOn, input_boolean: turnsOn, siren: turnsOn, automation: turnsOn, group: turnsOn, remote: turnsOn,
  button: run, input_button: run, script: run, scene: run,
  lock: bolt("lock"), cover, climate, fan, valve, vacuum, lawn_mower: vacuum, sensor, binary_sensor: binary, person, device_tracker: person,
  humidifier: target(45, "current_humidity", "min_humidity", "max_humidity", "cool", "%"), water_heater: target(122, "current_temperature", "min_temp", "max_temp", "warm", "°"),
  media_player: player, timer, alarm_control_panel: alarm, calendar, todo, counter: count, number: amount, input_number: amount, select: choice, input_select: choice,
  weather, update, input_datetime: time, time, date: (t, e) => until(t, e), sun,
};

// ── a list, and tiles with many things ───────────────────────────────────

const listed = (t: LiveDraw, rows: readonly LivePlainRow[], more: Partial<LivePlain> = {}, empty = "Nothing here"): LivePlain =>
  (rows.length === 0 ? say(t, { kind: WORDS, value: empty, ...more }) : say(t, { kind: { is: "list", rows }, tone: "on", ...more }));

/** Several things in rows: what each says of itself. */
export function rowsFor(t: LiveDraw, all: readonly LiveEntity[]): LivePlainRow[] {
  return all.map((one) => {
    const own: LiveDraw = { ...t, entity: one, name: t.nameOf(one), icon: t.face.icon, sample: false, role: () => [], option: () => undefined };
    const plain = byKind(own, one);
    return { id: one.entity_id, icon: symbolOf(one), name: own.name, value: plain === undefined ? "" : plain.isGone ? "Offline" : `${plain.value}${plain.unit === "" ? "" : /^[%°]/.test(plain.unit) ? plain.unit.slice(0, 1) : ` ${plain.unit}`}`, tone: plain?.tone ?? "rest" };
  });
}

const rooms: Facts = (t) => {
  const heats = t.sample ? [["Living Room", 71], ["Kitchen", 72], ["Bedroom", 66], ["Office", 74]].map(([name, v]) => ({ name: String(name), v: Number(v) })) : roomHeats(t);
  const of = t.role("rooms");
  const each = heats.length > 0 ? heats.map((one, i): LivePlainRow => ({ id: String(i), name: one.name, value: `${digits(one.v, one.v < 45 ? 1 : 0)}°`, tone: "rest" })) : [];
  return listed(t, each, of.length > 0 && of.every(isGone) ? { isGone: true, line: "Offline" } : {}, "No rooms yet");
};

const lights: Facts = (t) => {
  const all = t.sample ? [] : answering(t.role("lights")).map(lampOf);
  if (t.sample) return say(t, { kind: { is: "level", share: 0.62 }, value: "3 on", tone: "on", light: [255, 188, 99] });
  if (all.length === 0) return gone(t, { is: "level", share: undefined }, { line: t.role("lights").length === 0 ? "No lights" : "Offline" });
  const on = all.filter((one) => one.on);
  const mean = on.reduce((sum, one) => sum + one.v, 0) / Math.max(1, on.length);
  return say(t, { kind: { is: "level", share: on.length === 0 ? 0 : mean / 100 }, value: on.length === 0 ? "Off" : `${on.length} on`, line: on.length === 0 ? "" : `${Math.round(mean)}%`, tone: on.length === 0 ? "rest" : "on", light: on[0]?.color });
};

function until(t: LiveDraw, e: LiveEntity | undefined): LivePlain {
  if (e !== undefined && isGone(e)) return gone(t, WORDS);
  const { day, what } = untilOf(t);
  const days = day === undefined ? (t.sample ? 12 : undefined) : daysTo(day);
  const set = t.option("name");
  const name = t.own ?? (typeof set === "string" && set.trim() !== "" ? set.trim() : what ?? (t.sample ? "Vacation" : t.name));
  return days === undefined ? say(t, { name, kind: WORDS, value: "No date yet" }) : say(t, { name, kind: WORDS, value: days === 0 ? "Today" : String(Math.abs(days)), line: days === 0 ? "" : days < 0 ? (days === -1 ? "Day ago" : "Days ago") : days === 1 ? "Day to go" : "Days to go", tone: "on" });
}

/** What a house uses in each hour of a day, most in the evening. */
const SAMPLE_DAY = [0.2, 0.17, 0.16, 0.16, 0.18, 0.24, 0.42, 0.55, 0.48, 0.36, 0.33, 0.35, 0.4, 0.37, 0.34, 0.38, 0.52, 0.78, 1, 0.92, 0.74, 0.56, 0.4, 0.25];

/** The faces that say more than their entity's kind does, or have none. */
const FACES: Readonly<Record<string, Facts>> = {
  light, dimmer: light, roundlight: light, lightlevels: light, lightcolors: light, roomlights: lights,
  garagedoor: bolt("garage"),
  drawbridge: bolt("bridge"),
  lock: (t, e) => bolt(typeof t.option("type") === "string" ? String(t.option("type")) : "lock")(t, e),
  room: (t) => {
    const all = lights(t, undefined);
    const rows: LivePlainRow[] = all === undefined ? [] : [{ id: "lights", icon: "lightbulb.fill", name: "Lights", value: all.isGone ? all.line : all.value, tone: all.tone }];
    const heat = heard(t.role("temperature"));
    const v = numberOf(heat, heat?.entity_id.startsWith("climate.") ? "current_temperature" : undefined);
    if (t.sample || v !== undefined) rows.push({ id: "heat", icon: "thermometer.medium", name: "Temperature", value: `${t.sample ? 71 : digits(v!, 0)}°`, tone: "rest" });
    const music = heard(t.role("music"));
    if (music !== undefined) rows.push({ id: "music", icon: "music.note", name: "Music", value: soundOf(music).playing ? soundOf(music).title || "Playing" : "Off", tone: soundOf(music).playing ? "on" : "rest" });
    return listed(t, rows);
  },
  climode: (t, e) => {
    const s = t.sample ? { ...SAMPLE_HEAT, modes: ["Off", "Heat", "Auto", "Cool"] as Heat["modes"] } : heatOf(e);
    return s.gone ? gone(t, BUTTON) : say(t, { kind: BUTTON, value: s.mode, line: heatWords(s) === s.mode ? "" : heatWords(s), tone: s.act > 0 ? "warm" : s.act < 0 ? "cool" : "rest" });
  },
  heatrooms: rooms, temps: rooms,
  fanlight: (t, e) => {
    const plain = fan(t, e);
    const lamp = heard(t.role("light"));
    return plain === undefined || (lamp === undefined && !t.sample) ? plain : { ...plain, buttons: [{ id: "light", icon: "lightbulb.fill", isOn: t.sample || lamp?.state === "on" }] };
  },
  alldoors: (t) => (t.sample ? listed(t, [{ id: "0", name: "Front Door", value: "Locked", tone: "good" }, { id: "1", name: "Back Door", value: "Unlocked", tone: "open" }]) : listed(t, rowsFor(t, t.role("locks")), {}, "No locks yet")),
  calendar, energy: (t) => {
    const now = t.sample || t.energy === undefined ? undefined : flowNow(t);
    const [made, home, grid] = now === undefined ? [2.9, 1.4, -0.6] : [madeOf(now.flow), now.flow.home, boughtOf(now.flow) - now.flow.sg - now.flow.bg];
    if (!t.sample && now === undefined) return undefined;
    const kw = (v: number) => `${digits(Math.abs(v))} kW`;
    return listed(t, [{ id: "home", icon: "house.fill", name: "Home", value: kw(home), tone: "rest" }, { id: "made", icon: "sun.max.fill", name: "Solar", value: kw(made), tone: made > 0.05 ? "good" : "rest" }, { id: "grid", icon: "bolt.fill", name: grid < 0 ? "To the grid" : "From the grid", value: kw(grid), tone: grid > 0.05 ? "warm" : "rest" }]);
  },
  usebar: (t) => {
    const all = t.sample ? [{ name: "Dryer", watts: 2140, icon: "dryer.fill" }, { name: "Coffee", watts: 1180, icon: "cup.and.saucer.fill" }, { name: "Fridge", watts: 96, icon: "refrigerator.fill" }] : usersOf(t.role("devices"), t.nameOf, t.picked("devices"));
    return listed(t, all.map((one, i) => ({ id: String(i), icon: one.icon, name: one.name, value: one.watts >= 1000 ? `${digits(one.watts / 1000)} kW` : `${one.watts} W`, tone: "rest" })), {}, "Nothing runs");
  },
  daychart: (t) => {
    const all = barsOf(t, (flow) => [["", flow.home]]);
    if (all === undefined) return t.sample ? say(t, { kind: { is: "chart", values: SAMPLE_DAY, marks: [hourWords(0), hourWords(12), hourWords(24)], isBars: true }, value: "21.4", unit: "kWh", line: "Today", tone: "on" }) : undefined;
    const sums = all.map((parts) => parts?.reduce((sum, [, v]) => sum + v, 0));
    const most = Math.max(0.01, ...sums.map((v) => v ?? 0));
    const week = t.option("period") === "week";
    const total = sums.reduce<number>((sum, v) => sum + (v ?? 0), 0);
    return say(t, { kind: { is: "chart", values: sums.map((v) => (v === undefined ? undefined : v / most)), marks: week ? [] : [hourWords(0), hourWords(12), hourWords(24)], isBars: true }, value: digits(total, total < 100 ? 1 : 0), unit: "kWh", line: week ? "This week" : "Today", tone: "on" });
  },
  sliderun: (t, e) => {
    const plain = run(t, e);
    return plain === undefined || plain.isGone ? plain : { ...plain, kind: { is: "slide", share: plain.tone === "on" ? 1 : 0, isOpen: false, hint: "Slide to run" }, value: plain.tone === "on" ? plain.value : plain.line === "" ? "Ready" : plain.line, line: "" };
  },
  fourkeys: (t) => (t.sample ? listed(t, ["Lamp", "Fan", "Coffee", "Shades"].map((name, i) => ({ id: String(i), name, value: i % 2 === 0 ? "On" : "Off", tone: i % 2 === 0 ? "on" as const : "rest" as const }))) : listed(t, rowsFor(t, t.role("keys")), {}, "No keys yet")),
  appliance: (t) => {
    const s = t.sample ? { mode: "run" as const, phase: "Rinsing", left: 24, part: 0.63 } : workOf(t);
    if (!t.sample && isGone(t.entity)) return gone(t, { is: "clock", left: undefined, isRunning: false });
    if (s.mode === "off") return say(t, { kind: { is: "clock", left: undefined, isRunning: false }, value: "Off" });
    if (s.mode === "done") return say(t, { kind: { is: "clock", left: 0, isRunning: false }, value: "Done", tone: "good" });
    return say(t, { kind: { is: "clock", left: s.part === undefined ? undefined : 1 - s.part, isRunning: true }, ...(s.left === undefined ? { value: s.phase } : { value: minuteWords(s.left), line: s.phase }), tone: "on" });
  },
  printer: (t) => {
    const s = t.sample ? { gone: false, part: 0.62, words: "Printing" } : printOf(heard(t.role("progress")) ?? t.entity, heard(t.role("status")), heard(t.role("left")));
    if (s.gone) return gone(t, { is: "level", share: undefined });
    const left = heard(t.role("left"));
    const minutes = left === undefined ? undefined : minutesOf(left);
    return s.part === undefined ? say(t, { kind: WORDS, value: s.words }) : say(t, { kind: { is: "level", share: s.part }, value: String(Math.round(s.part * 100)), unit: "%", line: s.part < 1 && minutes !== undefined && minutes > 0 ? `${minuteWords(minutes)} left` : s.words, tone: s.part >= 1 ? "good" : "on" });
  },
  packages: (t) => {
    const [today, coming] = t.sample ? [{ n: 2 }, { n: 1 }] : [parcelsIn(t.role("today")), parcelsIn(t.role("coming"))];
    return say(t, { kind: WORDS, value: today.n === 0 ? "None today" : String(today.n), line: today.n > 0 ? (today.n === 1 ? "Package today" : "Packages today") : coming.n > 0 ? `${coming.n} on the way` : "", tone: today.n > 0 ? "on" : "rest" });
  },
  petfeeder: (t) => {
    const of = Number(t.option("of")) || 2;
    const meals = t.sample ? { words: "Fed 1 of 2" } : mealsOf(heard(t.role("meals")), heard(t.role("last")), of);
    return say(t, { kind: BUTTON, value: "Feed", line: meals.words, tone: "on" });
  },
  pool: (t, e) => {
    const heater = t.sample || /^(climate|water_heater)\./.test(e?.entity_id ?? "") ? e : heard(t.role("heater"));
    if (heater !== undefined || t.sample) return dialOf(t, t.sample ? { ...SAMPLE_HEAT, now: 82, target: 84, low: 70, high: 104 } : heatOf(heater, heard(t.role("temperature"))));
    return sensor(t, e ?? heard(t.role("temperature")));
  },
  plants: (t) => {
    const dry = Number(t.option("dry")) || 30;
    const all = t.sample ? [{ name: "Monstera", wet: 22, dry: true, gone: false }, { name: "Basil", wet: 48, dry: false, gone: false }] : plantsOf([...(t.entity === undefined ? [] : [t.entity]), ...t.role("plants").filter((one) => one.entity_id !== t.entity?.entity_id)], dry, 8, t.nameOf).shown;
    return listed(t, all.map((one, i) => ({ id: String(i), icon: "leaf.fill", name: one.name, value: one.gone || one.wet === undefined ? (one.dry ? "Dry" : "Offline") : `${Math.round(one.wet)}%`, tone: one.dry ? "warm" as const : "rest" as const })), {}, "No plants yet");
  },
  internet: (t) => {
    const [down, up] = [megabits(heard(t.role("down"))), megabits(heard(t.role("up")))];
    if (t.sample) return say(t, { kind: WORDS, value: "412", unit: "Mbit/s", line: "38 up", tone: "good" });
    const online = heard(t.role("online"));
    if (online?.state === "off") return say(t, { kind: WORDS, value: "Offline", tone: "bad" });
    return down === undefined ? (online === undefined ? undefined : say(t, { kind: WORDS, value: "Online", tone: "good" })) : say(t, { kind: WORDS, value: speedWords(down), unit: "Mbit/s", line: up === undefined ? "" : `${speedWords(up)} up`, tone: "good" });
  },
  batteries: (t) => {
    const under = Number(t.option("under")) || 20;
    const all = t.sample ? [{ name: "Front Door Lock", percent: 9, low: true }, { name: "Hall Motion", percent: 17, low: true }] : batteriesOf(t.role("batteries"), under, t.nameOf);
    const low = all.filter((one) => one.low);
    return listed(t, (low.length > 0 ? low : all).slice(0, 8).map((one, i) => ({ id: String(i), name: one.name, value: one.percent === undefined ? "Low" : `${Math.round(one.percent)}%`, tone: one.low ? "bad" as const : "good" as const })), { tone: low.length > 0 ? "bad" : "good", value: low.length > 0 ? `${low.length} low` : "All good" }, "No batteries");
  },
  updates: (t, e) => {
    const all = t.sample ? [] : [...(e === undefined ? [] : [e]), ...t.role("updates").filter((one) => one.entity_id !== e?.entity_id)].filter((one) => one.state === "on");
    if (t.sample) return listed(t, [{ id: "0", name: "Home Assistant", value: "2026.12", tone: "warm" }, { id: "1", name: "Router", value: "7.2", tone: "warm" }], { value: "2" });
    return listed(t, all.map((one) => ({ id: one.entity_id, name: t.nameOf(one), value: textOf(one, "latest_version") ?? "", tone: "warm" })), all.length === 0 ? { tone: "good" } : { value: String(all.length) }, "Up to date");
  },
  nursery: (t) => {
    const asleep = heard(t.role("asleep"));
    const sound = heard(t.role("sound"));
    if (t.sample) return say(t, { kind: WORDS, value: "Asleep", line: "32 dB", tone: "good" });
    if (asleep === undefined && sound === undefined) return undefined;
    const v = numberOf(sound);
    return say(t, { kind: WORDS, value: asleep === undefined ? (v === undefined ? "Quiet" : digits(v, 0)) : asleep.state === "on" ? "Asleep" : "Awake", unit: asleep === undefined && v !== undefined ? unitOf(sound) : "", line: asleep !== undefined && v !== undefined ? `${digits(v, 0)} ${unitOf(sound)}` : "", tone: asleep?.state === "off" ? "warm" : "good" });
  },
  tv: player, knob: volume, tvrockers: (t, e) => volume(t, tileKind(e?.entity_id ?? "") === "media_player" ? e : heard(t.role("speaker"))),
  speakers: (t) => {
    const all = t.sample ? [{ name: "Kitchen", on: true, gone: false, volume: 42 }, { name: "Living Room", on: true, gone: false, volume: 30 }, { name: "Office", on: false, gone: false, volume: undefined }] : speakersOf(t.role("speakers"), t.roomOf, t.nameOf);
    return listed(t, all.map((one, i) => ({ id: String(i), icon: "hifispeaker.fill", name: one.name, value: one.gone ? "Offline" : !one.on ? "Off" : one.volume === undefined ? "On" : `${one.volume}%`, tone: one.on ? "on" as const : "rest" as const })), {}, "No speakers yet");
  },
  inputs: (t, e) => {
    if (!t.sample && isGone(e)) return gone(t, WORDS);
    const picked = t.option("inputs");
    const all = t.sample ? ["Apple TV", "Game console", "Radio"] : Array.isArray(picked) && picked.length > 0 ? picked : listOf(e, "source_list");
    const now = t.sample ? "Apple TV" : textOf(e, "source");
    return listed(t, all.slice(0, 8).map((name) => ({ id: name, icon: inputIcon(name), name, value: name === now ? "On" : "", tone: name === now ? "on" as const : "rest" as const })), {}, "No inputs");
  },
  camlog: (t) => (t.sample ? listed(t, [{ id: "0", icon: "figure.walk", name: "Person", value: "9:12 PM", tone: "rest" }, { id: "1", icon: "car.fill", name: "Car", value: "5:46 PM", tone: "rest" }]) : listed(t, seenBy(t.role("events")).slice(0, 8).map((one, i) => ({ id: String(i), icon: one.icon, name: one.words, value: clockWords(new Date(one.at)), tone: "rest" })), {}, "Nothing seen")),
  opening: binary,
  still: (t) => {
    const s = looseOf(t);
    if (!t.sample && s.rows.length > 0) return listed(t, s.rows.map((one, i) => ({ id: String(i), icon: one.icon, name: one.name, value: one.words, tone: one.type === "leak" ? "bad" as const : "open" as const })), { tone: "open", value: String(s.rows.length) });
    const calm = calmWords(t.sample ? ["doors", "windows", "locks"] : s.watched, false, s.lost);
    return say(t, { kind: WORDS, value: calm.short, line: calm.sub, tone: "good" });
  },
  house: (t, e) => say(t, { kind: BUTTON, value: "Run", isGone: !t.sample && e?.state === "unavailable" }),
  routine: (t) => say(t, { kind: BUTTON, value: "Start", line: routineLine(t, false) }),
  scenes: (t) => {
    const all = t.role("scenes");
    const on = t.sample ? 0 : sceneNow(all, t.role("lights"));
    return listed(t, t.sample ? [{ id: "0", name: "Relax", value: "On", tone: "on" }, { id: "1", name: "Bright", value: "", tone: "rest" }] : all.slice(0, 8).map((one, i) => ({ id: one.entity_id, name: t.nameOf(one), value: i === on ? "On" : "", tone: i === on ? "on" as const : "rest" as const })), {}, "No scenes yet");
  },
  wakeup: time, count, daysuntil: (t, e) => until(t, e),
  trashday: (t, e) => {
    const next = t.sample ? { bins: [{ name: "Recycling" }], days: 1 } : nextBins([...(e === undefined ? [] : [e]), ...t.role("days").filter((one) => one.entity_id !== e?.entity_id)], (one) => one.entity_id === e?.entity_id || t.picked("days") || /trash|garbage|waste|recycl|bin|rubbish/.test(plainName(one)));
    return next === undefined ? say(t, { kind: WORDS, value: "Nothing planned" }) : say(t, { kind: WORDS, value: t.sample ? "Tonight" : binWhen(next.days), line: next.bins.map((one) => one.name).join(", "), tone: next.days <= 1 ? "warm" : "rest" });
  },
  car: (t) => {
    const s = carOf(t);
    if (s.gone || s.level === undefined) return gone(t, { is: "level", share: undefined });
    return say(t, { kind: { is: "level", share: s.level / 100 }, value: String(Math.round(s.level)), unit: "%", line: s.charging ? chargeWords(s, true) : s.range === undefined ? "" : `${Math.round(s.range)} ${s.unit}`, tone: s.charging ? "good" : s.level < 15 ? "bad" : "on" });
  },
};

function byKind(t: LiveDraw, entity: LiveEntity | undefined): LivePlain | undefined {
  return (FACTS_BY_KIND[tileKind(entity?.entity_id ?? "")] ?? plainWords)(t, entity);
}

/** What a face shows. By what is written for it, else by the kind of its thing,
 * so a new look needs nothing here. With no thing of its own: by its first role
 * that has one, several in a list. Undefined: only its own drawing says it. */
export function plainOf(t: LiveDraw, own?: (draw: LiveDraw) => LivePlain | undefined): LivePlain | undefined {
  if (own !== undefined) return own(t);
  const written = FACES[t.face.id];
  if (written !== undefined) return written(t, t.entity);
  if (t.entity !== undefined) return byKind(t, t.entity);
  for (const role of t.face.with) {
    const all = t.role(role.role);
    if (all.length > 1 || (all.length === 1 && role.many)) return listed(t, rowsFor(t, all.slice(0, 8)));
    if (all.length === 1) return byKind({ ...t, icon: t.icon }, all[0]);
  }
  if (!t.sample) return undefined;
  // The picture of the kind: a good example by what it is for.
  const kind = t.face.fits.flatMap((fit) => fit.domains ?? [])[0] ?? t.face.with[0]?.domains[0];
  return kind === undefined ? undefined : FACTS_BY_KIND[kind]?.(t, undefined);
}
