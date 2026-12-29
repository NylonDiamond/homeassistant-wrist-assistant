// The family book as the stills read it: the children and their jobs, the
// dinners, the baby's log. The same rules as in the app (LiveBook.swift): a day
// is the home's own, nobody picked is everybody, and somebody who is not in the
// book any more is nobody, never everybody.

import { dressFamily, dressFontFace } from "../dress/load.js";
import type { LiveBox, LiveDraw } from "../kit.js";

export type BookRow = Readonly<Record<string, unknown>>;

/** Why there is nothing to show. `waiting` says nothing: it is on its way. */
export type Missing = "old" | "waiting" | "nobody" | "nobodyYet" | "gone";
export const missingWords = (why: Missing): readonly [words: string, more: string] => ({
  old: ["Needs an update", "Update HouseLit in Home Assistant"], waiting: ["", ""], nobody: ["No jobs yet", "Add a child first"], nobodyYet: ["No jobs yet", "A parent adds the jobs"], gone: ["Nobody picked", ""],
} as const)[why];

const text = (row: BookRow | undefined, key: string): string | undefined => (typeof row?.[key] === "string" && row[key].trim() !== "" ? row[key] : undefined);
const number = (row: BookRow, key: string): number | undefined => (typeof row[key] === "number" && Number.isFinite(row[key]) ? row[key] : undefined);
const isRow = (one: unknown): one is BookRow => typeof one === "object" && one !== null && !Array.isArray(one);
const rows = (row: BookRow, key: string): BookRow[] => (Array.isArray(row[key]) ? row[key].filter(isRow) : []);

// ── days ─────────────────────────────────────────────────────────────────

const two = (n: number): string => String(n).padStart(2, "0");
/** The clock of a zone: its day, and the minute of it. */
export function clockIn(at: Date, zone?: string): { day: string; minute: number } {
  try {
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(at).map((one) => [one.type, one.value]));
    return { day: `${parts.year}-${parts.month}-${parts.day}`, minute: Number(parts.hour) * 60 + Number(parts.minute) };
  } catch {
    return { day: `${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())}`, minute: at.getHours() * 60 + at.getMinutes() };
  }
}
const noon = (day: string): Date => new Date(`${day}T12:00:00Z`);
export const dayAfter = (day: string, days: number): string => new Date(noon(day).getTime() + days * 86_400_000).toISOString().slice(0, 10);
/** 0 is Monday. */
export const weekdayOf = (day: string): number => (noon(day).getUTCDay() + 6) % 7;
export const dayName = (day: string, isWide: boolean): string => noon(day).toLocaleDateString(undefined, { weekday: isWide ? "long" : "short", timeZone: "UTC" });

/** The home's today: from its zone where it says it, else what it said. */
export const todayOf = (page: BookRow, now: Date): string => {
  const zone = text(page, "time_zone"), said = text(page, "today");
  return zone === undefined && said !== undefined ? said : clockIn(now, zone).day;
};
export const zoneOf = (page: BookRow | undefined): string | undefined => text(page, "time_zone");

/** The mocks' evening: 9:41 PM on Wednesday, December 23. */
const EVENING = new Date(2026, 11, 23, 21, 41);
export const momentOf = (t: Pick<LiveDraw, "sample">): Date => (t.sample ? EVENING : new Date());

/** A page of the book; its good example where nothing of a home stands behind
 * the tile. */
function pageOf(t: LiveDraw, sample: (now: Date) => BookRow, ask: () => BookRow | null | undefined): BookRow | "old" | "waiting" {
  if (t.sample) return sample(EVENING);
  const page = ask();
  return page === null ? "old" : page ?? "waiting";
}
const picked = (t: LiveDraw, key: string): string => {
  const value = t.sample ? undefined : t.option(key);
  return typeof value === "string" ? value : "";
};

// ── the children and their jobs ──────────────────────────────────────────

export type Mark = "open" | "waiting" | "done";
export interface Job { id: string; kid: string; name: string; icon: string; points: number; days: readonly number[]; once?: string | undefined; since?: string | undefined }
export interface JobRow extends Job { mark: Mark }
export interface Child { id: string; name: string; color: string; points: number; streak: number; rows: readonly JobRow[] }
export interface Chores {
  missing?: Missing | undefined;
  today: string;
  isParent: boolean;
  /** A column or a row for each of them. */
  isAll: boolean;
  isPicked: boolean;
  children: readonly Child[];
  /** The one child of the tile. */
  child?: Child | undefined;
  jobs: readonly Job[];
  mark: (job: string, day: string) => Mark;
}

/** Colors for a child who has none of their own, as in the app. */
const TINTS = ["#4fa3ff", "#ff8a5b", "#5ed18a", "#c58bff", "#ffc94d", "#ff7fa8", "#4fd3d6", "#a8b4c8"] as const;

export function isOn(job: Job, day: string): boolean {
  if (job.since !== undefined && day < job.since) return false;
  if (job.once !== undefined) return job.once === day;
  return job.days.length === 0 || job.days.includes(weekdayOf(day));
}
export const leftOf = (child: Child): number => child.rows.filter((row) => row.mark === "open").length;
export const waitsOf = (child: Child): number => child.rows.filter((row) => row.mark === "waiting").length;
export const childLine = (child: Child): string => {
  const left = leftOf(child);
  return child.rows.length === 0 ? "No jobs yet" : left > 0 ? `${left} left` : waitsOf(child) > 0 ? "Waiting for a look" : "All done";
};
const PLACE: Readonly<Record<Mark, number>> = { open: 0, waiting: 1, done: 2 };
export const sortedRows = (child: Child): JobRow[] => [...child.rows].sort((a, b) => PLACE[a.mark] - PLACE[b.mark]);
/** More children than fit: those with jobs left first. */
export const shownChildren = (all: readonly Child[], most: number): readonly Child[] => (all.length <= most ? all : [...all.filter((one) => leftOf(one) > 0), ...all.filter((one) => leftOf(one) === 0)].slice(0, most));

export function choresOf(t: LiveDraw): Chores {
  const page = pageOf(t, sampleChores, () => t.answers.book("chores"));
  const none = (missing: Missing, isParent = false): Chores => ({ missing, today: "", isParent, isAll: false, isPicked: false, children: [], jobs: [], mark: () => "open" });
  if (typeof page === "string") return none(page);
  const today = todayOf(page, momentOf(t)), isParent = page.is_parent === true, kid = picked(t, "kid");
  const done = isRow(page.done) ? page.done : {};
  const mark = (job: string, day: string): Mark => {
    const own = isRow(done[day]) ? (done[day] as BookRow)[job] : undefined;
    return isRow(own) ? (own.ok === false ? "waiting" : "done") : "open";
  };
  const jobs = rows(page, "jobs").flatMap((row): Job[] => {
    const id = text(row, "id");
    if (id === undefined) return [];
    const days = Array.isArray(row.days) ? row.days.filter((one): one is number => typeof one === "number" && one >= 0 && one <= 6) : [];
    return [{ id, kid: text(row, "kid") ?? "", name: text(row, "name") ?? "", icon: text(row, "icon") ?? "checkmark.circle", points: number(row, "points") ?? 0, days, once: text(row, "once"), since: text(row, "since") }];
  });
  const children = rows(page, "kids").flatMap((row, i): Child[] => {
    const id = text(row, "id"), color = text(row, "color");
    return id === undefined ? [] : [{
      id, name: text(row, "name") ?? "", color: color !== undefined && /^#[0-9a-f]{6}$/i.test(color) ? color.toLowerCase() : TINTS[i % TINTS.length]!, points: number(row, "points") ?? 0, streak: number(row, "streak") ?? 0,
      rows: jobs.filter((job) => job.kid === id && isOn(job, today)).map((job) => ({ ...job, mark: mark(job.id, today) })),
    }];
  });
  if (children.length === 0) return none(isParent ? "nobody" : "nobodyYet", isParent);
  const child = kid === "" ? (t.sample ? children[0] : children.find((one) => leftOf(one) > 0) ?? children[0]) : children.find((one) => one.id === kid);
  if (child === undefined) return none("gone", isParent);
  // A card of the kind shows one child: it has the most to see.
  return { today, isParent, isAll: kid === "" && children.length > 1 && !t.sample, isPicked: kid !== "" || t.sample, children, child, jobs, mark };
}

// ── the dinners ──────────────────────────────────────────────────────────

export const FOODS = ["fish", "taco", "pizza", "bowl", "pasta", "burger", "cloche"] as const;
export type Food = (typeof FOODS)[number];
export interface Dinner { place: number; day: string; text: string; note: string; food: Food | undefined; isFromCalendar: boolean }
export interface Dinners { missing?: Missing | undefined; week: readonly Dinner[]; often: readonly string[] }

/** The words of a dish: inside a word, a word of its own, a word's end. The
 * dish goes before what is in it, so a fish soup is a soup. The same lists as
 * the app's (LiveFood). */
const DISHES: readonly (readonly [Food, inside: readonly string[], whole: readonly string[], ends: readonly string[]])[] = [
  ["taco", ["burrito", "quesadilla"], ["taco", "tacos"], []],
  ["pizza", ["pizza", "пицц", "πιτσα"], ["pizze"], []],
  ["burger", ["burger", "бургер"], [], []],
  ["pasta", ["spaghetti", "espagueti", "spagetti", "tagliatelle", "linguin", "fettuccin", "bolognes", "carbonara", "спагетти", "макарон"], ["pasta", "pastas", "noodles", "nudeln", "pates", "паста", "makaron"], ["nudeln"]],
  ["bowl", ["borscht", "borsch", "goulash", "gulasch", "minestron", "eintopf", "борщ"], ["soup", "soups", "stew", "curry", "chili", "ramen", "chowder", "gumbo", "pho", "suppe", "sopa", "soupe", "zuppa", "soep", "suppen", "soppa", "zupa", "суп", "caldo", "rice", "reis", "arroz", "riz", "riso", "risotto"], ["suppe", "soppa", "soep"]],
  ["fish", ["salmon", "lachs", "saumon", "лосос"], ["fish", "tuna", "cod", "trout", "shrimp", "shrimps", "sushi", "fisch", "fischstabchen", "forelle", "thunfisch", "poisson", "pescado", "pesce", "peixe", "vis", "fisk", "lax", "laks", "ryba", "рыба"], ["fisch"]],
];
const SOUPS: ReadonlySet<string> = new Set(["soup", "stew", "curry", "chowder", "soupe", "sopa", "zuppa", "soep"]);

/** What lies on the plate. In doubt the silver cover: never a food nobody
 * wrote. */
export function foodOf(words: string): Food {
  const plain = words.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const tokens = plain.split(/[^\p{L}]+/u).filter((one) => one !== "");
  const says = ([, inside, whole, ends]: (typeof DISHES)[number]): boolean => inside.some((one) => plain.includes(one)) || tokens.some((token) => whole.includes(token) || ends.some((one) => token.endsWith(one)));
  const found = DISHES.filter(says).map(([food]) => food);
  // Rice beside a fish is its side.
  if (found.includes("bowl") && found.includes("fish") && !tokens.some((token) => SOUPS.has(token) || token.endsWith("suppe") || token.endsWith("soppa"))) return "fish";
  return found[0] ?? "cloche";
}
export const dinnerDay = (one: Dinner, isWide: boolean): string => (one.place === 0 ? "Tonight" : one.place === 1 && isWide ? "Tomorrow" : dayName(one.day, isWide));

export function dinnersOf(t: LiveDraw): Dinners {
  const calendar = t.role("calendar")[0]?.entity_id;
  const page = pageOf(t, sampleMeals, () => t.answers.book("meals", { days: 7, ...(calendar === undefined ? {} : { entity_id: calendar }) }));
  const now = momentOf(t);
  const today = typeof page === "string" ? clockIn(now).day : todayOf(page, now);
  const meals = typeof page !== "string" && isRow(page.meals) ? page.meals : {};
  const week = Array.from({ length: 7 }, (_, place): Dinner => {
    const day = dayAfter(today, place), meal = isRow(meals[day]) ? (meals[day] as BookRow) : undefined, said = text(meal, "text") ?? "", icon = text(meal, "icon");
    return { place, day, text: said, note: text(meal, "note") ?? "", food: said === "" ? undefined : FOODS.find((one) => one === icon) ?? foodOf(said), isFromCalendar: text(meal, "from") === "calendar" };
  });
  if (typeof page === "string") return { missing: page, week, often: [] };
  return { week, often: Array.isArray(page.often) ? page.often.filter((one): one is string => typeof one === "string") : [] };
}

// ── the baby ─────────────────────────────────────────────────────────────

export type BabyKind = "bottle" | "breast" | "wet" | "dirty" | "sleep" | "pump" | "bath" | "medicine";
/** The times are in minutes from 1970: only spans and hours are asked. */
export interface BabyLine { kind: BabyKind; at: number; end?: number | undefined; amount?: number | undefined; unit?: string | undefined; side?: string | undefined }
export interface Baby {
  missing?: Missing | undefined;
  now: number;
  /** The minute of the home's day at a time. */
  minute: (at: number) => number;
  /** Whose it is, in a home with more than one. */
  name?: string | undefined;
  /** Newest first. */
  log: readonly BabyLine[];
}
export const isMilk = (one: BabyLine): boolean => one.kind === "bottle" || one.kind === "breast";
export const isDiaper = (one: BabyLine): boolean => one.kind === "wet" || one.kind === "dirty";
export const isAsleep = (one: BabyLine): boolean => one.kind === "sleep" && one.end === undefined;

const KINDS: ReadonlySet<string> = new Set(["bottle", "breast", "wet", "dirty", "sleep", "pump", "bath", "medicine"]);
export function babyOf(t: LiveDraw): Baby {
  // Every baby in one page, so two tiles never tell another story, and a baby
  // that was taken out is known as gone.
  const page = pageOf(t, sampleBaby, () => t.answers.book("baby", { hours: 48 }));
  const at = momentOf(t), zone = typeof page === "string" ? undefined : zoneOf(page), now = at.getTime() / 60_000, base = clockIn(at, zone).minute;
  const minute = (time: number): number => ((((base + time - now) % 1440) + 1440) % 1440);
  if (typeof page === "string") return { missing: page, now, minute, log: [] };
  const babies = rows(page, "babies"), id = picked(t, "baby"), baby = id === "" ? babies[0] : babies.find((one) => one.id === id);
  if (id !== "" && baby === undefined) return { missing: "gone", now, minute, log: [] };
  const time = (row: BookRow, key: string): number | undefined => { const seconds = number(row, key); return seconds === undefined ? undefined : seconds / 60; };
  const log = rows(page, "log").flatMap((row): BabyLine[] => {
    const kind = text(row, "kind"), from = time(row, "at"), own = text(row, "baby");
    if (kind === undefined || !KINDS.has(kind) || from === undefined || !(own === baby?.id || (own === undefined && babies.length === 1))) return [];
    return [{ kind: kind as BabyKind, at: from, end: time(row, "end"), amount: number(row, "amount"), unit: text(row, "unit"), side: text(row, "side") }];
  }).sort((a, b) => b.at - a.at);
  return { now, minute, name: babies.length > 1 ? text(baby, "name") : undefined, log };
}

/** "2h 21m": its numbers, and its letters to be small. */
export function spanOf(minutes: number): readonly (readonly [number: string, unit: string])[] {
  const m = Math.max(0, Math.floor(minutes)), h = Math.floor(m / 60);
  if (m < 1) return [["Now", ""]];
  if (h > 23) return [[String(Math.floor(h / 24)), h > 47 ? " days" : " day"]];
  return h > 0 ? [[String(h), "h"], [` ${m % 60}`, "m"]] : [[String(m), " min"]];
}
/** "1:12:08", by the second. */
export function runningOf(minutes: number): string {
  const s = Math.max(0, Math.floor(minutes * 60 + 0.5));
  return `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
}
/** "11 h 7 min". */
export function longSpan(minutes: number): string {
  const m = Math.max(0, Math.round(minutes)), h = Math.floor(m / 60);
  return h === 0 ? `${m} min` : m % 60 === 0 ? `${h} h` : `${h} h ${m % 60} min`;
}
export const amountText = (amount: number): string => String(Number(amount.toFixed(1)));
const amountOf = (one: BabyLine): string | undefined => (one.amount === undefined ? undefined : `${amountText(one.amount)} ${one.unit ?? "oz"}`);
/** "Bottle, 5 oz", "Diaper, wet". */
export function babyLine(one: BabyLine): string {
  const amount = amountOf(one), after = (word: string, more: string | undefined) => (more === undefined ? word : `${word}, ${more}`);
  switch (one.kind) {
    case "bottle": return after("Bottle", amount);
    case "breast": return after("Breast", one.side);
    case "wet": return "Diaper, wet";
    case "dirty": return "Diaper, dirty";
    case "sleep": return one.end === undefined ? "Asleep" : `Slept ${longSpan(one.end - one.at)}`;
    case "pump": return after("Pumped", amount);
    case "bath": return "Bath";
    case "medicine": return "Medicine";
  }
}
/** The bottles of some lines in one unit; undefined where they have two: that
 * is two sums, and one of them would be a lie. */
export function drunkOf(lines: readonly BabyLine[]): { amount: number; unit: string } | undefined {
  const bottles = lines.filter((one) => one.kind === "bottle" && one.amount !== undefined), unit = bottles[0]?.unit ?? "oz";
  if (bottles.length === 0 || bottles.some((one) => (one.unit ?? "oz") !== unit)) return undefined;
  return { amount: bottles.reduce((sum, one) => sum + one.amount!, 0), unit };
}

// ── drawing ──────────────────────────────────────────────────────────────

/** A number that is always the same for the same seed, 0 to 1. */
export const noise = (seed: number): number => {
  const wave = Math.sin(seed * 127.1 + 31.7) * 43758.5453;
  return wave - Math.floor(wave);
};
export const f1 = (n: number): string => (+n).toFixed(1);
export const f2 = (n: number): string => (+n).toFixed(2);
export const esc = (words: string): string => words.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** A line drawn by hand: the same every time. */
export function handLine(x1: number, y1: number, x2: number, y2: number, seed: number, shake = 1): string {
  const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / 34)), nx = -(y2 - y1), ny = x2 - x1, long = Math.hypot(nx, ny) || 1;
  let d = "", px = 0, py = 0;
  for (let i = 0; i <= n; i++) {
    const share = i / n, off = (noise(seed + i * 3.7) - 0.5) * 2 * shake, x = x1 + (x2 - x1) * share + (nx / long) * off, y = y1 + (y2 - y1) * share + (ny / long) * off;
    d += i > 0 ? `Q${f1(px)} ${f1(py)} ${f1((px + x) / 2)} ${f1((py + y) / 2)}` : `M${f1(x)} ${f1(y)}`;
    px = x;
    py = y;
  }
  return `${d}L${f1(px)} ${f1(py)}`;
}

/** The hand of the star chart and of the chalkboard's other alphabets: Playpen
 * Sans, the app's own cut of it. A tile asks for it with its first drawing. */
const HAND_FILE = "family-hand";
export const HAND = `'${dressFamily(HAND_FILE)}','Bradley Hand','Noteworthy','Comic Sans MS',cursive`;
/** It is wider than the mock's hand: nine tenths of the size reads the same. */
export const HAND_SHARE = 0.9;
let isAsked = false;
export function askHand(): void {
  if (isAsked || typeof document === "undefined" || typeof document.fonts?.load !== "function") return;
  isAsked = true;
  const style = document.createElement("style");
  style.textContent = dressFontFace(HAND_FILE);
  document.head.append(style);
}
/** How wide the hand sets some words, about, at the mock's size. */
export const handWidth = (words: string, size: number): number => [...words].reduce((sum, c) => sum + (/[ijlI.,:;'!|]/.test(c) ? 0.3 : c === " " ? 0.3 : /[mwMW]/.test(c) ? 0.86 : /[A-Z]/.test(c) ? 0.68 : /[\u3000-\u9fff\uac00-\ud7af]/.test(c) ? 1 : 0.57), 0) * size * HAND_SHARE;

/**
 * Words in the hand in a room: smaller down to a size that can still be read,
 * on two lines where they are given, and then cut with dots.
 */
export function handFit(words: string, size: number, room: number, most = 1, least = 0.74): { lines: string[]; size: number } {
  const wide = handWidth(words, size), small = size * least;
  if (wide * least <= room || room < 10) return { lines: [words], size: Math.min(size, (size * room) / Math.max(wide, 1)) };
  const lines = [""], rest = words.split(" ").filter((word) => word !== "");
  while (rest.length > 0) {
    const last = lines[lines.length - 1]!, longer = last === "" ? rest[0]! : `${last} ${rest[0]!}`;
    if (handWidth(longer, small) > room && last !== "") {
      if (lines.length >= most) break;
      lines.push("");
      continue;
    }
    lines[lines.length - 1] = longer;
    rest.shift();
  }
  return { size: small, lines: lines.map((whole, at) => {
    let line = whole, isCut = at === lines.length - 1 && rest.length > 0;
    while (line !== "" && handWidth(line + (isCut ? "…" : ""), small) > room) { line = [...line].slice(0, -1).join(""); isCut = true; }
    return isCut ? `${line.trim()}…` : line;
  }) };
}

/** A child's color dark enough for paper: three to one at least. */
export function onPaper(color: string): string {
  let rgb = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  const part = (v: number) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  for (let i = 0; i < 12 && 0.2126 * part(rgb[0]!) + 0.7152 * part(rgb[1]!) + 0.0722 * part(rgb[2]!) > 0.27; i++) rgb = rgb.map((v) => Math.round(v * 0.92));
  return `#${rgb.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}
export const isNarrow = (b: LiveBox, phone = 240): boolean => b.w < (b.watch ? 150 : phone);

// ── good examples ────────────────────────────────────────────────────────

/** The mocks' three children, on any day: what is on Wednesday there is on
 * today. */
export function sampleChores(now: Date): BookRow {
  const today = clockIn(now).day, turn = weekdayOf(today) - 2, days = (list: readonly number[]) => list.map((one) => (((one + turn) % 7) + 7) % 7);
  const every: readonly number[] = [];
  const jobs = ([
    ["m1", "mia", "Make the bed", "bed.double.fill", 5, every], ["m2", "mia", "Feed Rex", "dog.fill", 5, every], ["m3", "mia", "Set the table", "fork.knife", 5, [0, 1, 2, 3, 4]], ["m4", "mia", "Read 20 min", "book.fill", 10, every], ["m5", "mia", "Tidy your room", "sparkles", 15, [2, 5]],
    ["l1", "leo", "Pack the bag", "backpack.fill", 5, every], ["l2", "leo", "Water the plants", "leaf.fill", 5, every], ["l3", "leo", "Practice piano", "pianokeys", 10, every], ["l4", "leo", "Take out the trash", "trash.fill", 10, [0, 2, 4]],
    ["a1", "ava", "Brush teeth", "sparkles", 5, every], ["a2", "ava", "Put toys away", "teddybear.fill", 5, every], ["a3", "ava", "Feed the fish", "fish.fill", 5, every], ["a4", "ava", "Lay out clothes", "tag.fill", 5, every],
  ] as const).map(([id, kid, name, icon, points, on]) => ({ id, kid, name, icon, points, days: days(on), check: id === "m5" }));
  const done: Record<string, Record<string, { ok: boolean }>> = { [today]: Object.fromEntries(["m1", "m2", "l1", "l2", "l3", "l4", "a1"].map((id) => [id, { ok: true }])) };
  done[today]!.m5 = { ok: false };
  for (let i = 1; i <= 8; i++) done[dayAfter(today, -i)] = Object.fromEntries(jobs.filter((job) => !(job.id === "a3" && i % 2 === 1)).map((job) => [job.id, { ok: true }]));
  return {
    today, is_parent: true, jobs, done, rewards: [],
    kids: [{ id: "mia", name: "Mia", color: "#9A7BFF", points: 85, streak: 6 }, { id: "leo", name: "Leo", color: "#2FB99A", points: 42, streak: 12 }, { id: "ava", name: "Ava", color: "#F5824E", points: 18, streak: 1 }],
  };
}

/** Seven days from today, two of them with nothing. */
export function sampleMeals(now: Date): BookRow {
  const today = clockIn(now).day;
  const week: readonly (BookRow | undefined)[] = [{ text: "Salmon and rice", note: "Lemons are in the garage" }, { text: "Tacos" }, undefined, { text: "Pizza" }, { text: "At Grandma's", from: "calendar" }, { text: "Tomato soup" }, undefined];
  return { today, meals: Object.fromEntries(week.flatMap((meal, i) => (meal === undefined ? [] : [[dayAfter(today, i), meal]]))), often: ["Tacos", "Pizza", "Spaghetti", "Tomato soup", "Salmon and rice", "Chicken curry"] };
}

/** A night and a day of a baby, as if it were 9:41 PM. */
export function sampleBaby(now: Date): BookRow {
  const at = (minute: number) => Math.round(now.getTime() / 1000) - (1301 - minute) * 60;
  const lines: readonly (readonly [BabyKind, number, number?])[] = [
    ["sleep", -110, 140], ["bottle", 150, 4], ["wet", 160], ["sleep", 175, 370], ["bottle", 380, 5], ["dirty", 395], ["sleep", 480, 530], ["wet", 570], ["bottle", 605, 5], ["sleep", 640, 735], ["wet", 750], ["bottle", 790, 4], ["sleep", 860, 940], ["dirty", 965], ["bottle", 980, 5], ["sleep", 1050, 1085], ["bottle", 1160, 5], ["wet", 1205], ["sleep", 1229],
  ];
  return {
    babies: [{ id: "noah", name: "Noah" }],
    log: lines.map(([kind, from, more], i) => ({ id: `n${i}`, baby: "noah", kind, at: at(from), ...(kind === "sleep" ? (more === undefined ? {} : { end: at(more) }) : more === undefined ? {} : { amount: more, unit: "oz" }) })).reverse(),
  };
}
