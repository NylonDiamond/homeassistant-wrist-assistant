// What the made-up home answers to the questions of the live tiles
// (`src/watch-pages/live-answers.ts`, `live-energy.ts`), for the harnesses and
// for tests. Nothing is kept: the same question has the same answer.

import { playAnswer } from "./live-home-play.js";
import type { HassLike } from "../src/ha-api.js";
import { familyAnswer } from "./live-home-family.js";
import { LIVE_STATES } from "./live-home.js";
import { healthBook } from "./live-home-health.js";

type Row = Record<string, unknown>;

const two = (n: number) => String(n).padStart(2, "0");
/** Midnight so many days from today. */
const day = (days: number, hour = 0, minute = 0): Date => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, hour, minute);
};
const date = (at: Date) => `${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())}`;
const seconds = (at: Date | number) => Math.round((typeof at === "number" ? Date.now() - at * 60_000 : at.getTime()) / 1000);

const meets = (summary: string, days: number, from: number, to: number, location = ""): Row => ({ summary, start: day(days, from).toISOString(), end: day(days, to).toISOString(), location });
const whole = (summary: string, days: number, length = 1, description = ""): Row => ({ summary, start: date(day(days)), end: date(day(days + length)), description });
const EVENTS: Readonly<Record<string, readonly Row[]>> = {
  "calendar.family": [meets("Dentist", 0, 16, 17, "Main Street 4"), meets("Swimming", 1, 15, 16), meets("Dinner with Grandma", 2, 18, 20), whole("Trip to Lisbon", 12, 6)],
  "calendar.alex": [meets("Stand-up", 0, 9, 10), meets("Skating", 1, 10, 11, "Ice Rink"), meets("Gym", 3, 18, 19)],
  "calendar.sam": [meets("Wrap the gifts", 1, 9, 10), meets("Book club", 2, 19, 21)],
  "calendar.mia": [meets("Skating", 1, 10, 11, "Ice Rink"), meets("Piano", 4, 16, 17)],
  "calendar.birthdays": [whole("Mia's birthday", 0, 1, "Born 2017"), whole("Sam's birthday", 17, 1, "Born 1986"), whole("Grandpa's birthday", 60, 1)],
  "calendar.trash": [whole("Recycling", 1), whole("Garbage", 4)],
};
const ITEMS: Readonly<Record<string, readonly string[]>> = { "todo.shopping": ["Milk", "2 lb potatoes", "Coffee beans", "Eggs", "Apples", "*Butter"] };
const PICKS = [["Morning Jazz", "playlist"], ["Kind of Blue", "album"], ["Radio Paradise", "radio"], ["Dinner Party", "playlist"], ["Rumours", "album"], ["Deep Focus", "playlist"]] as const;

/** 24 hours of prices, dear in the evening. */
const PRICE = [0.18, 0.16, 0.15, 0.14, 0.14, 0.16, 0.22, 0.29, 0.31, 0.27, 0.23, 0.2, 0.19, 0.19, 0.21, 0.25, 0.32, 0.41, 0.44, 0.4, 0.34, 0.28, 0.24, 0.2];
/** What a house uses in each hour of a day, of 21 kWh. */
const USE = [0.4, 0.34, 0.32, 0.31, 0.35, 0.47, 0.82, 1.07, 0.94, 0.7, 0.64, 0.69, 0.78, 0.72, 0.66, 0.74, 1.02, 1.52, 1.95, 1.8, 1.44, 1.1, 0.8, 0.5];

/** A little more or less from day to day. */
const swing = (n: number) => 1 + 0.35 * Math.sin(n * 2.3) * Math.cos(n * 0.7);

function statistics(message: Row): Row {
  const [from, period] = [new Date(String(message.start_time)), String(message.period)];
  const step = period === "day" ? 24 * 60 : period === "hour" ? 60 : 5;
  const rows: Row[] = [];
  for (let at = from.getTime(); at + step * 60_000 <= Date.now() || (period === "day" && at < Date.now()); at += step * 60_000) {
    const hour = new Date(at).getHours();
    const change = period === "day" ? 21 * swing(Math.round(at / 86_400_000)) : (USE[hour]! * step) / 60;
    rows.push({ start: at, change });
  }
  return Object.fromEntries((message.statistic_ids as string[]).map((id) => {
    // What a roof makes is made by day, and a single device uses a part.
    const isSun = /solar/.test(id), part = /house|day_energy|grid/.test(id) ? 1 : 0.2;
    return [id, rows.map((row) => { const hour = new Date(Number(row.start)).getHours(); return { ...row, change: isSun ? (period === "day" ? 16 * swing(Number(row.start) / 86_400_000) : Math.max(0, Math.sin(((hour - 7) / 11) * Math.PI)) * 2.1 * (step / 60)) : Number(row.change) * part }; })];
  }));
}

function forecast(kind: unknown): Row[] {
  if (kind === "hourly") {
    return Array.from({ length: 30 }, (_, i) => {
      const at = new Date(Math.floor(Date.now() / 3_600_000 + i) * 3_600_000);
      const wet = i >= 4 && i <= 8;
      return { datetime: at.toISOString(), condition: wet ? "rainy" : i < 4 ? "partlycloudy" : "sunny", temperature: 58 + Math.round(7 * Math.sin((at.getHours() - 8) / 4)), precipitation: wet ? 0.08 : 0, precipitation_probability: wet ? 80 : 10, wind_speed: 8 };
    });
  }
  return ["partlycloudy", "rainy", "sunny", "snowy", "cloudy", "sunny", "partlycloudy"].map((condition, i) =>
    ({ datetime: day(i).toISOString(), condition, temperature: 64 - i * 3 + (i % 2) * 5, templow: 49 - i * 2, precipitation: condition === "rainy" ? 0.4 : 0, precipitation_probability: condition === "rainy" ? 80 : condition === "snowy" ? 60 : 10, wind_speed: 6 + i }));
}

/** The answer to a message; undefined for one this home knows nothing of. */
export function answerLive(message: Row): unknown {
  const id = String(message.entity_id ?? "");
  switch (message.type) {
    case "call_service": {
      const ids = [(message.target as Row | undefined)?.entity_id].flat() as string[];
      if (message.domain === "calendar" && message.service === "get_events") {
        const data = message.service_data as Row;
        const [from, to] = [Date.parse(String(data.start_date_time)), Date.parse(String(data.end_date_time))];
        const inside = (row: Row) => Date.parse(String(row.end)) > from && new Date(`${String(row.start)}${String(row.start).includes("T") ? "" : "T00:00:00"}`).getTime() < to;
        return { context: {}, response: Object.fromEntries(ids.map((one) => [one, { events: (EVENTS[one] ?? []).filter(inside) }])) };
      }
      if (message.domain === "weather" && message.service === "get_forecasts") return { context: {}, response: Object.fromEntries(ids.map((one) => [one, { forecast: forecast((message.service_data as Row).type) }])) };
      return undefined;
    }
    case "todo/item/list": return { items: (ITEMS[id] ?? []).map((name, i) => ({ uid: String(i), summary: name.replace("*", ""), status: name.startsWith("*") ? "completed" : "needs_action" })) };
    case "wrist_assistant/tile_marks_get": return { marks: Object.fromEntries((message.entity_ids as string[]).map((key) => [key, mark(key)])) };
    // Every sensor of this home said the same again a moment ago.
    case "wrist_assistant/reported_get": return { reported: Object.fromEntries((message.entity_ids as string[]).flatMap((key) => { const since = Date.parse(String((LIVE_STATES[key] as { last_changed?: unknown } | undefined)?.last_changed)); return Number.isFinite(since) ? [[key, { at: Math.max(since, Date.now() - 20_000) / 1000, changed: since / 1000 }]] : []; })) };
    case "wrist_assistant/media_picks": return { picks: PICKS.map(([name, kind], i) => ({ id: `pick-${i}`, name, kind })), now: "Morning Jazz", started: seconds(24) };
    case "wrist_assistant/script_fields_get": return { fields: id === "script.set_the_evening" ? [{ key: "mood", name: "Mood", default: "calm", choices: [{ value: "calm", name: "Calm" }, { value: "party", name: "Party" }] }, { key: "music", name: "Music", default: true, choices: [{ value: true, name: "On" }, { value: false, name: "Off" }] }] : [] };
    case "wrist_assistant/prices_get": return { unit: "USD/kWh", prices: Array.from({ length: 48 }, (_, i) => [seconds(day(0, i)), PRICE[i % 24]]) };
    case "wrist_assistant/usual_get": {
      const now = Number(LIVE_STATES[id]?.state) || 0;
      return { today: now, by_now: now / 1.3, day: (now / 1.3) * 1.6, days: 28 };
    }
    case "wrist_assistant/medicines_get": return healthBook();
    case "energy/get_prefs": return {
      energy_sources: [{ type: "solar", stat_energy_from: "sensor.solar_energy", stat_rate: "sensor.solar_power" }, { type: "grid", stat_energy_from: "sensor.house_energy", stat_rate: "sensor.grid_power", entity_energy_price: "sensor.electricity_price" }],
      device_consumption: [{ stat_consumption: "sensor.car_charger_session", name: "Car" }],
    };
    case "recorder/statistics_during_period": return statistics(message);
    default: return familyAnswer(message) ?? playAnswer(message);
  }
}

/** A count that was set, by what its key says. */
function mark(key: string): Row {
  if (/eggs$/.test(key)) return { n: 4, on: true, at: seconds(30), times: [] };
  if (/evening-pills|pills-\d/.test(key)) return { n: 1, on: true, at: seconds(600), times: [] };
  if (key.includes("barometer")) return { n: 700, on: true, at: seconds(600), times: [] };
  if (key.startsWith("count:")) return { n: 3, on: true, at: seconds(200), times: [seconds(200), seconds(1500), seconds(3000)] };
  return { n: 0, on: false, at: null, times: [] };
}

/** The made-up home's socket: it answers `delay` milliseconds later. */
export const liveConnection = (delay = 0, sent?: (message: Row) => void): NonNullable<HassLike["connection"]> => ({
  sendMessagePromise: async (message: Row) => {
    sent?.(message);
    await new Promise((done) => setTimeout(done, delay));
    const answer = answerLive(message);
    if (answer === undefined) throw { code: "unknown_command", message: "Unknown command." };
    return answer;
  },
}) as unknown as NonNullable<HassLike["connection"]>;
