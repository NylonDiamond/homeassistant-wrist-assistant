// A game as the stills of the score and the stadium board read it from a Team
// Tracker sensor. The app has the same rules in LiveGame.swift: scores are text
// and never added up, a color may be none, and only a clock such as
// "8:42 - 3rd" is split into a time and a period.

import type { LiveEntity } from "../../live-tiles.js";
import type { LiveDraw } from "../kit.js";
import { clockWords, listOf, textOf } from "../words.js";

export type Phase = "before" | "live" | "over" | "free" | "none" | "silent";

export interface Side {
  name: string;
  short: string;
  score: string | undefined;
  record: string | undefined;
  home: boolean | undefined;
  won: boolean | undefined;
  turn: boolean;
  colors: string[];
}
export interface Clock { text: string; seconds?: number | undefined; period?: number | undefined; overtime: boolean }

const PHASES: Readonly<Record<string, Phase>> = { PRE: "before", IN: "live", POST: "over", BYE: "free", NOT_FOUND: "none" };
/** People and not teams: one ground, and nobody is at home. */
const PEOPLE = ["racing", "golf", "tennis", "mma"];

// ── colors ───────────────────────────────────────────────────────────────

const NIGHT = "#0a0d12";
export const NO_COLOR = "#3a414d";
const rgbOf = (color: string): number[] => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
export function mix(a: string, b: string, t: number): string {
  const [x, y] = [rgbOf(a), rgbOf(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i]! - v) * t).toString(16).padStart(2, "0")).join("")}`;
}
const luminance = (color: string): number => {
  const [r, g, b] = rgbOf(color).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const whiteOn = (color: string): number => 1.05 / (luminance(color) + 0.05);
/** Toward the night until white reads on it, 4.5 to 1. */
export function deep(color: string): string {
  let k = 0;
  while (k < 0.9 && whiteOn(mix(color, NIGHT, k)) < 4.5) k += 0.05;
  return mix(color, NIGHT, k);
}
const near = (a: string, b: string): boolean => Math.hypot(...rgbOf(a).map((v, i) => v - rgbOf(b)[i]!)) < 70;

/** Real colors only: "#", "##137dd2" and one color twice are all sent. */
export function colorsOf(list: readonly string[]): string[] {
  const all = list.map((one) => one.replace(/[#\s]/g, "").toLowerCase()).filter((one) => /^[0-9a-f]{6}$/.test(one)).map((one) => `#${one}`);
  return [...new Set(all)].slice(0, 2);
}

export interface Paint { ground: string; stripe: string | undefined }
/** The same color again: as light as white words allow, else darker. */
function apart(first: string, color: string): string {
  for (let k = 0.5; k > 0.09; k -= 0.05) {
    const light = mix(color, "#ffffff", k);
    if (whiteOn(light) >= 4.5 && !near(first, light)) return light;
  }
  const dark = mix(color, NIGHT, 0.62);
  return near(first, dark) ? NO_COLOR : dark;
}
/** Nothing where the line would not be seen on the dark edge of its half. */
const stripe = (color: string | undefined, ground: string): string | undefined => (color === undefined || near(color, mix(ground, "#05070a", 0.5)) ? undefined : color);
export function paintOf(mine: readonly string[], other: readonly string[] | undefined): [Paint, Paint] {
  const first = mine[0] === undefined ? NO_COLOR : deep(mine[0]);
  let second = other?.[0] === undefined ? NO_COLOR : deep(other[0]);
  let line = other?.[1];
  if (other !== undefined && near(first, second)) {
    if (line !== undefined && !near(first, deep(line))) [second, line] = [deep(line), other[0]];
    else second = apart(first, second);
  }
  return [{ ground: first, stripe: stripe(mine[1], first) }, { ground: second, stripe: stripe(line, second) }];
}

// ── reading it ───────────────────────────────────────────────────────────

const said = (entity: LiveEntity | undefined, key: string): string | undefined => {
  const raw = entity?.attributes?.[key];
  const text = typeof raw === "number" && Number.isFinite(raw) ? String(raw) : textOf(entity, key)?.trim();
  return text === undefined || text === "" || /^(null|none)$/i.test(text) ? undefined : text;
};
const flag = (entity: LiveEntity, key: string): boolean | undefined => {
  const raw = entity.attributes?.[key];
  return typeof raw === "boolean" ? raw : undefined;
};

export function clockOf(raw: string | undefined): Clock | undefined {
  if (raw === undefined) return undefined;
  const cut = /^(?:(\d{1,3}):)?(\d{1,2}(?:\.\d)?)\s+-\s+(?:(\d{1,2})(?:st|nd|rd|th)|(\d{0,2})OT)$/i.exec(raw);
  if (cut === null) return { text: raw, overtime: false };
  return {
    text: cut[1] === undefined ? cut[2]! : `${cut[1]}:${cut[2]}`, seconds: Number(cut[1] ?? 0) * 60 + Number(cut[2]),
    period: cut[3] === undefined ? undefined : Number(cut[3]), overtime: cut[4] !== undefined,
  };
}

interface Part { word: "quarter" | "period" | "half"; count: number; minutes: number }
function partOf(sport: string, league: string): Part | undefined {
  switch (sport) {
    case "football": return { word: "quarter", count: 4, minutes: 15 };
    case "basketball": return league.includes("NCAAM") ? { word: "half", count: 2, minutes: 20 } : { word: "quarter", count: 4, minutes: 12 };
    case "hockey": return { word: "period", count: 3, minutes: 20 };
    case "soccer": return { word: "half", count: 2, minutes: 45 };
    default: return undefined;
  }
}
const nth = (n: number): string => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;

/** "49 min", "21 h 49 min", "3 days"; undefined once it should have begun. */
export function until(start: number, now: number): string | undefined {
  const m = Math.ceil((start - now) / 60_000);
  if (m <= 0) return undefined;
  if (m < 60) return `${m} min`;
  if (m < 2880) return m % 60 === 0 ? `${m / 60} h` : `${Math.floor(m / 60)} h ${m % 60} min`;
  return `${Math.round(m / 1440)} days`;
}
function dayOf(at: Date, now: Date, short = false): string {
  const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((midnight(at) - midnight(now)) / 86_400_000);
  if (short && days === 0) return "";
  if (Math.abs(days) > 6) return at.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  if (!short && Math.abs(days) < 2) return days === 0 ? "Today" : days === 1 ? "Tomorrow" : "Yesterday";
  return at.toLocaleDateString("en-US", { weekday: short ? "short" : "long" });
}

export interface Team extends Side, Paint { lost: boolean; ball: boolean }
export interface Game {
  phase: Phase;
  people: boolean;
  left: Team;
  right: Team | undefined;
  /** Two teams in two halves. */
  match: boolean;
  hasGame: boolean;
  event: string | undefined;
  venue: string | undefined;
  /** "8:42", "21 h 49 min", "Final"; below it "3rd quarter", and the same short. */
  big: string;
  line: string;
  lineShort: string;
  whole: string;
  day: string;
  /** The start without AM and PM, for the bulbs. */
  time: string;
  foot: string;
  clock: Clock | undefined;
  /** How full each piece of the line is; empty for a sport with none. */
  pieces: number[];
  period: number | undefined;
  overtime: boolean;
  part: string;
  /** A score of three figures makes both smaller. */
  long: boolean;
}

function sideOf(entity: LiveEntity, key: string, turn: string | undefined): Side | undefined {
  const [name, short] = [said(entity, `${key}_name`), said(entity, `${key}_abbr`)];
  if (name === undefined && short === undefined) return undefined;
  const at = said(entity, `${key}_homeaway`)?.toLowerCase();
  return {
    name: (name ?? short)!, short: (short ?? name)!, score: said(entity, `${key}_score`), record: said(entity, `${key}_record`), home: at === "home" ? true : at === "away" ? false : undefined,
    won: flag(entity, `${key}_winner`), turn: turn !== undefined && turn === said(entity, `${key}_id`), colors: colorsOf(listOf(entity, `${key}_colors`)),
  };
}

export function gameOf(entity: LiveEntity | undefined, name: string, where: string, showsPlay: boolean, now = new Date()): Game {
  const state = (entity?.state ?? "").toUpperCase();
  const phase = PHASES[state] ?? "silent";
  const turn = said(entity, "possession");
  const mine = (entity === undefined ? undefined : sideOf(entity, "team", turn)) ?? { name, short: name, score: undefined, record: undefined, home: undefined, won: undefined, turn: false, colors: [] };
  const hasGame = phase === "before" || phase === "live" || phase === "over";
  const other = hasGame && entity !== undefined ? sideOf(entity, "opponent", turn) : undefined;
  const [sport, league] = [(said(entity, "sport") ?? "").toLowerCase(), (said(entity, "league") ?? "").toUpperCase()];
  const people = PEOPLE.includes(sport);
  if (phase === "over" && !people && other !== undefined && mine.won === undefined && other.won === undefined) {
    const [a, b] = [Number(mine.score ?? NaN), Number(other.score ?? NaN)];
    if (a !== b && Number.isFinite(a) && Number.isFinite(b)) [mine.won, other.won] = [a > b, b > a];
  }
  const [p1, p2] = paintOf(mine.colors, other?.colors);
  const team = (side: Side, paint: Paint, rival: Side | undefined): Team => ({ ...side, ...paint, lost: phase === "over" && side.won === false && rival?.won === true, ball: phase === "live" && sport === "football" && side.turn });
  const own = team(mine, p1, other);
  const rival = other === undefined ? undefined : team(other, p2, mine);
  const right = rival !== undefined && !people && (where === "right" || (where === "home" && mine.home === true));

  const clock = phase === "live" ? clockOf(said(entity, "clock")) : undefined;
  const quarter = Number(said(entity, "quarter") ?? NaN);
  const part = partOf(sport, league);
  const period = clock?.overtime === true ? (part === undefined ? undefined : part.count + 1) : clock?.period ?? (quarter > 0 ? Math.round(quarter) : undefined);
  const overtime = clock?.overtime === true || (part !== undefined && (period ?? 1) > part.count);
  const running = (): number => {
    if (overtime || period === undefined || part === undefined) return 1;
    if (sport === "soccer") {
      const minute = parseInt(clock?.text ?? "", 10);
      return Number.isFinite(minute) ? Math.min(1, Math.max(0, (minute - (period - 1) * part.minutes) / part.minutes)) : 1;
    }
    return clock?.seconds === undefined || clock.seconds > part.minutes * 60 ? 1 : 1 - clock.seconds / (part.minutes * 60);
  };
  const count = part === undefined ? 0 : part.count + (overtime ? 1 : 0);
  const pieces = phase !== "live" || period === undefined ? [] : Array.from({ length: count }, (_, i) => (i < Math.min(period, count) - 1 ? 1 : i > Math.min(period, count) - 1 ? 0 : running()));

  const at = Date.parse(said(entity, "date") ?? "");
  const start = Number.isFinite(at) ? new Date(at) : undefined;
  const day = start === undefined ? "" : dayOf(start, now);
  const time = start === undefined ? "" : clockWords(start);
  const [play, venue] = [said(entity, "last_play"), said(entity, "venue")];
  let [big, line, lineShort, whole, foot] = ["No answer", "", "", "No answer", ""];
  if (phase === "before") {
    const left = start === undefined ? undefined : until(start.getTime(), now.getTime());
    big = left ?? (start === undefined ? "Still to come" : "Starts now");
    if (start !== undefined) [line, lineShort] = [`${day}, ${time}`, [dayOf(start, now, true), time.replace(/ [AP]M$/, "")].filter((one) => one !== "").join(" ")];
    [whole, foot] = [left === undefined ? big : `In ${left}`, venue ?? ""];
  } else if (phase === "live") {
    // "Round 4 - In Progress" is the sensor's own.
    big = clock?.text.replace(" - ", ", ") ?? "Live";
    if (period !== undefined) {
      if (part === undefined) line = lineShort = clock?.period === undefined ? "" : nth(period);
      else [line, lineShort] = overtime ? ["Overtime", "OT"] : [`${nth(period)} ${part.word}`, `${part.word[0]!.toUpperCase()}${period}`];
    }
    [whole, foot] = [[lineShort, big].filter((one) => one !== "").join(", "), play ?? venue ?? ""];
  } else if (phase === "over") [big, line, lineShort, whole, foot] = ["Final", day, day, ["Final", day].filter((one) => one !== "").join(", "), play ?? venue ?? ""];
  else if (phase === "free") [big, whole] = ["No game this week", "No game"];
  else if (phase === "none") [big, whole] = ["No game now", "No game"];
  const [left, far] = right ? [rival, own] : [own, rival];
  return {
    phase, people, left, right: far, match: far !== undefined && !people, hasGame, event: said(entity, "event_name"), venue, big, line, lineShort, whole, day, time: time.replace(/ [AP]M$/, ""), foot: showsPlay ? foot : "", clock, pieces,
    period, overtime, part: part?.word ?? "", long: phase !== "before" && Math.max(left.score?.length ?? 0, far?.score?.length ?? 0) > 2,
  };
}

// ── the mock's games ─────────────────────────────────────────────────────

const HERONS = { team_name: "Herons", team_abbr: "HAR", team_id: "1", team_colors: ["#0c7f8f", "#ffd166"], team_record: "9-4", team_homeaway: "home" };
/** The mock's game, for a tile with no home behind it. */
export const SAMPLE_GAME = {
  entity_id: "sensor.team_tracker_herons", state: "IN", attributes: {
    ...HERONS, sport: "football", clock: "8:42 - 3rd", quarter: 3, possession: "1", last_play: "Bell runs for 12 yards", venue: "Harbor Field", team_score: "21", opponent_score: "17",
    opponent_name: "Foxes", opponent_abbr: "RDG", opponent_id: "2", opponent_colors: ["#cf4a1c", "#ffe3c2"], opponent_record: "8-5", opponent_homeaway: "away",
  },
} as unknown as LiveEntity;

/** The tile's game. */
export const gameIn = (t: LiveDraw): Game => gameOf(t.sample ? SAMPLE_GAME : t.entity, t.name, String(t.option("mine") ?? "left"), t.option("play") !== "hide");
