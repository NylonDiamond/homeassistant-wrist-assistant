// The stills of a number of days, a birthday cake and a street with 24 windows.
// The mock's drawings are "ti3big", "ti3cake" and "ti3adv".

import { type TemplateResult, html } from "lit";
import { liveCountKey, liveDoneKey } from "../../live-answers.js";
import type { LiveEntity } from "../../live-tiles.js";
import { liveHasWord } from "../../live-tiles.js";
import { daysTo, dayIn, untilOf } from "../days-dates.js";
import { type LiveDraw, type LiveStill, artId, isGone } from "../kit.js";
import { art } from "../words.js";
import { F, comingFor, dayWords, daysApart, drawing, fitted, givenName, midnightOf, momentOf, nameIn, subIn, thingName, withOwn } from "./time-kit.js";

const { sin, sqrt, max, min, PI } = Math;

// ── a number that is a window ────────────────────────────────────────────

type Look = "sea" | "snow" | "city" | "party";

/** Where the sun stands on a digit, a third of its height up, so no stroke
 * hides it whole: from the digit's left, in letter sizes. */
const SUN: Readonly<Record<string, number>> = { 0: 0.46, 1: 0.24, 2: 0.23, 3: 0.42, 4: 0.36, 5: 0.42, 6: 0.42, 7: 0.24, 8: 0.42, 9: 0.42 };

/** What is seen through the digits: `x` to `x + wide`, on the line `base`, for
 * letters of `fs`. The mock has the sea; the others have its sky. */
function sceneOf(look: Look, id: string, x: number, wide: number, base: number, fs: number, sx: number): string {
  const Y = (up: number) => F(base - fs * up);
  const sky = `<rect x="${F(x - 4)}" y="${Y(0.76)}" width="${F(wide + fs * 0.3)}" height="${F(fs * 0.86)}" fill="url(#${id}s)"/>`;
  const sun = `<circle cx="${F(sx)}" cy="${Y(0.3)}" r="${F(fs * 0.145)}" fill="#fff1bd"/>`;
  const each = (n: number, draw: (i: number, at: number) => string) => Array.from({ length: n }, (_, i) => draw(i, x + ((i + 0.5) * wide) / n)).join("");
  if (look === "snow") {
    const hill = (up: number, bend: number, from: number, color: string) => `<path d="M${F(x - 4)} ${F(base + 9)}V${Y(up)}q${F(wide * from)} ${F(-fs * bend)} ${F(wide * 0.5)} 0t${F(wide * 0.6)} ${F(-fs * bend * 0.4)}V${F(base + 9)}z" fill="${color}"/>`;
    return `${sky}${sun}${hill(0.3, 0.2, 0.25, "#8f9fd6")}${hill(0.18, 0.16, 0.3, "#c9d6f4")}${hill(0.08, 0.1, 0.2, "#ffffff")}${each(16, (i, at) => `<circle cx="${F(at)}" cy="${Y(0.7 - ((i * 7) % 11) * 0.058)}" r="${F(fs * (i % 3 ? 0.012 : 0.018))}" fill="#fff"/>`)}`;
  }
  if (look === "city") {
    const n = max(7, Math.round(wide / (fs * 0.13)));
    const step = wide / n;
    return `${sky}${sun}${each(n, (i, at) => {
      const tall = [0.3, 0.42, 0.24, 0.5, 0.34, 0.27, 0.45][i % 7]!;
      const lamps = [0, 1, 2, 3].map((k) => ((i + k) % 3 === 0 ? "" : `<rect x="${F(at + (k % 2 ? 0.08 : -0.28) * step)}" y="${Y(tall - 0.06 - (k >> 1) * 0.09)}" width="${F(step * 0.2)}" height="${F(fs * 0.04)}" fill="#ffd27a"/>`)).join("");
      return `<rect x="${F(at - step / 2)}" y="${Y(tall)}" width="${F(step + 0.5)}" height="${F(fs * tall + 9)}" fill="${i % 2 ? "#2b2a5e" : "#3a3474"}"/>${lamps}`;
    })}`;
  }
  if (look === "party") {
    const colors = ["#ffd35c", "#7fe0c0", "#8fc0ff", "#ff9ac2", "#ffffff"];
    const flags = max(6, Math.round(wide / (fs * 0.15)));
    const step = wide / flags;
    return `${sky}${sun}<rect x="${F(x - 4)}" y="${Y(0.12)}" width="${F(wide + fs * 0.3)}" height="${F(fs * 0.2)}" fill="#7a2f6e"/><path d="M${F(x)} ${Y(0.7)}q${F(wide / 2)} ${F(fs * 0.12)} ${F(wide)} 0" fill="none" stroke="#fff" stroke-width="${F(fs * 0.014)}"/>${each(flags, (i, at) => {
      const y = base - fs * (0.7 - 0.24 * ((i + 0.5) / flags) * (1 - (i + 0.5) / flags));
      return `<path d="M${F(at - step * 0.42)} ${F(y)}h${F(step * 0.84)}l${F(-step * 0.42)} ${F(fs * 0.13)}z" fill="${colors[i % 5]}"/>`;
    })}${each(26, (i, at) => `<rect x="${F(at)}" y="${Y(0.5 - ((i * 5) % 13) * 0.035)}" width="${F(fs * 0.03)}" height="${F(fs * 0.018)}" fill="${colors[(i * 3) % 5]}" transform="rotate(${(i * 47) % 90} ${F(at)} ${Y(0.4)})"/>`)}`;
  }
  const waves = Math.ceil((wide + 60) / 40);
  return `${sky}${sun}<rect x="${F(x - 4)}" y="${Y(0.25)}" width="${F(wide + fs * 0.3)}" height="${F(fs * 0.34)}" fill="url(#${id}m)"/>${[0, 1, 2].map((i) => `<rect x="${F(sx - fs * (0.13 - i * 0.03))}" y="${Y(0.225 - i * 0.055)}" width="${F(fs * (0.26 - i * 0.06))}" height="${F(fs * 0.018)}" rx="1" fill="#ffe9b0" opacity="${F(0.9 - i * 0.2)}"/>`).join("")}<path d="M${F(x - 22)} ${Y(0.1)}${"q10 -6 20 0t20 0".repeat(waves)}V${F(base + 9)}H${F(x - 22)}z" fill="#24358c" opacity=".7"/>`;
}

const wideOf = (digits: string): number => [...digits].reduce((sum, c) => sum + (c === "1" ? 0.44 : 0.6), 0);

export const horizondays: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const calendar = t.entity?.entity_id.startsWith("calendar.") === true;
  const gone = t.entity !== undefined && isGone(t.entity) && t.entity.state !== "unknown";
  const now = momentOf(t);
  const word = calendar ? String(t.option("word") ?? "").trim() : "";
  // With a word it is the first event that has it.
  const has = word === "" || gone ? undefined : comingFor(t, t.entity!, now, 365).find((one) => one.title.toLowerCase().includes(word.toLowerCase()));
  const until = gone ? { day: undefined, what: undefined } : has !== undefined ? { day: midnightOf(has.start), what: has.title } : untilOf(t, now);
  const other = word !== "" && !(until.what ?? "").toLowerCase().includes(word.toLowerCase());
  const mocked = t.sample && until.day === undefined;
  const day = mocked ? new Date(2027, 0, 4) : other ? undefined : until.day;
  const d = day === undefined ? undefined : daysTo(day, now);
  const set = givenName(t);
  const name = set ?? (mocked ? "Lisbon" : other ? "" : until.what ?? (t.entity === undefined ? "" : t.name));
  const words = t.face.set.find((one) => one.key === "look")?.choices ?? [];
  // A tile with no thing of its own goes by the words of the name on it.
  const read = String(t.option("look") ?? "sea") as Look;
  const look = (t.entity === undefined || calendar) && t.chosen("look") === undefined ? ((words.find((one) => one.words !== undefined && liveHasWord(name, one.words))?.value as Look | undefined) ?? read) : read;
  const low = !w && b.rows < 5;
  const side = w ? 8 : 12;
  const px = b.w - (w ? 18 : 26);
  const pad = `padding:${w ? "9px" : "14px 13px"}`;
  if (d === undefined || d === 0) {
    const title = gone ? "Offline" : d === 0 ? "Today" : other ? `Nothing with ${word} yet` : t.entity === undefined ? "Pick a date" : calendar ? "Nothing planned" : "No date yet";
    const icon = d === 0 ? "sun.horizon.fill" : t.icon;
    return { cls: gone ? "gone" : "", body: html`<div class="pad" style=${pad}><div class=${d === 0 ? "now" : "none"}>${t.symbol(icon, low ? 26 : w ? 30 : 46)}</div><div class="end">${nameIn(b, title, px)}${name === "" || low ? "" : subIn(b, name, px)}</div></div>` };
  }
  const digits = String(min(9999, Math.abs(d)));
  const long = wideOf(digits);
  const most = w ? 84 : min(152, b.h * (low ? 0.76 : 0.83));
  const fs = min(most, (b.w - (w ? 18 : low ? 24 : 28)) / long);
  const base = (w ? 70 : b.h * (low ? 0.655 : 0.665)) - (most - fs) * 0.3;
  const id = artId("days");
  // The digits stand a little into each other: the last one begins there.
  const sx = side + fs * (wideOf(digits.slice(0, -1)) - 0.028 * (digits.length - 1) + SUN[digits.at(-1)!]!);
  const unit = d < 0 ? (d === -1 ? "day ago" : "days ago") : d === 1 ? "day until" : "days until";
  const title = name === "" ? unit : d < 0 ? `${unit}, ${name}` : `${unit} ${name}`;
  const date = fitted(px, 12.5, dayWords(day!, { weekday: "long", month: "long", day: "numeric" }), dayWords(day!, { weekday: "short", month: "short", day: "numeric" }));
  const said = w ? html`${subIn(b, unit, px)}${nameIn(b, name === "" ? dayWords(day!, { month: "short", day: "numeric" }) : name, px)}` : low ? nameIn(b, name === "" ? unit : name, px, "margin-bottom:-4px") : html`${nameIn(b, fitted(px, 14.5, title, name === "" ? unit : name), px)}${subIn(b, date, px)}`;
  const markup = `<defs><clipPath id="${id}"><text x="${side}" y="${F(base)}" font-size="${F(fs)}" font-weight="700" letter-spacing="${F(-fs * 0.055)}">${digits}</text></clipPath><linearGradient id="${id}s" x2="0" y2="1"><stop stop-color="#4d3c92"/><stop offset=".26" stop-color="#e2607a"/><stop offset=".46" stop-color="#ffb063"/><stop offset=".62" stop-color="#ffd98c"/></linearGradient><linearGradient id="${id}m" x2="0" y2="1"><stop stop-color="#e98a6a"/><stop offset=".35" stop-color="#5a5fae"/><stop offset="1" stop-color="#3346a0"/></linearGradient></defs><g clip-path="url(#${id})">${sceneOf(look, id, side, fs * long, base, fs, sx)}</g>`;
  return { body: html`${drawing(b, markup)}<div class="pad" style=${pad}><div class="end">${said}</div></div>` };
};

// ── a birthday cake ──────────────────────────────────────────────────────

export interface Birthday { name: string; day: Date; age: number | undefined }

/** The first number of four digits that can be a year somebody was born in. */
const yearIn = (words: string, before: number): number | undefined => (words.match(/\d+/g) ?? []).filter((one) => one.length === 4).map(Number).find((one) => one >= 1900 && one < before);

/** "Mia" of "Mia's birthday (2017)"; `other` where nothing is left. */
export function whoseIn(title: string, other: string): string {
  const words = title.split(/[\s(),:]+/).map((one) => one.replace(/['\u2019]s$/i, "")).filter((one) => /[\p{L}\p{N}]/u.test(one) && !/^\W*(birthdays?|bdays?|\d+(st|nd|rd|th)|(19|20)\d\d)\W*$/i.test(one));
  return words.length === 0 ? other : words.join(" ");
}

/** The next one of a day somebody was born on, and how old they get. The 29th
 * of February is the 28th in a year without one. */
export function birthdayOn(name: string, born: Date, now: Date): Birthday {
  const today = midnightOf(now);
  const inYear = (year: number) => {
    const day = new Date(year, born.getMonth(), born.getDate());
    return day.getMonth() === born.getMonth() ? day : new Date(year, born.getMonth() + 1, 0);
  };
  const first = inYear(now.getFullYear());
  const day = first < today ? inYear(now.getFullYear() + 1) : first;
  const year = born.getFullYear();
  return { name, day, age: year >= 1900 && year < now.getFullYear() ? day.getFullYear() - year : undefined };
}

/** Everybody's next one: the tile's own, a date helper each, and what each
 * calendar has in a year. */
export function birthdaysOf(t: LiveDraw, from: readonly LiveEntity[], now: Date): Birthday[] {
  const all: Birthday[] = [];
  const set = t.option("date");
  const own = typeof set === "string" && t.entity === undefined ? dayIn(set) : undefined;
  if (own !== undefined) all.push(birthdayOn(givenName(t) ?? "Birthday", own, now));
  for (const one of from) {
    const name = thingName(one);
    if (one.entity_id.startsWith("calendar.")) {
      for (const next of comingFor(t, one, now, 365)) {
        const day = midnightOf(next.start) < midnightOf(now) ? midnightOf(now) : midnightOf(next.start);
        const born = yearIn(next.title, day.getFullYear()) ?? yearIn(next.details, day.getFullYear());
        all.push({ name: whoseIn(next.title, whoseIn(name, name)), day, age: born === undefined ? undefined : day.getFullYear() - born });
      }
    } else {
      const born = isGone(one) ? undefined : dayIn(one.state);
      const given = one === t.entity ? givenName(t) : undefined;
      if (born !== undefined) all.push(birthdayOn(given === undefined || given === name ? whoseIn(name, name) : whoseIn(given, given), born, now));
    }
  }
  return all.map((one, i) => ({ one, i })).sort((a, b) => a.one.day.getTime() - b.one.day.getTime() || a.i - b.i).map(({ one }) => one);
}

/** "Mia is 9 today", what is under it, and the watch's two lines. */
export function cakeWords(one: Birthday, now: Date, isOut = false): { title: string; line: string; short: readonly [string, string] } {
  const d = daysApart(now, one.day);
  if (d === 0) return { title: one.age === undefined ? `${one.name}'s birthday` : `${one.name} is ${one.age} today`, line: isOut ? "Happy birthday" : `Tap to blow ${one.age === undefined || one.age === 1 ? "it" : "them"} out`, short: [one.age === undefined ? one.name : `${one.name} is ${one.age}`, "Today"] };
  const ahead = d === 1 ? "tomorrow" : `in ${d} days`;
  return { title: one.age === undefined ? `${one.name}'s birthday` : `${one.name} turns ${one.age}`, line: `${dayWords(one.day, { month: "long", day: "numeric" })}, ${ahead}`, short: [one.name, d === 1 ? "Tomorrow" : ahead] };
}

export const birthdaycake: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const now = momentOf(t);
  const from = withOwn(t, "birthdays", ["calendar", "input_datetime", "date"]);
  // A thing's own tile is of that one alone.
  const found = birthdaysOf(t, t.entity === undefined ? from : from.slice(0, 1), now);
  const gone = t.entity === undefined ? from.length > 0 && found.length === 0 && from.every(isGone) : isGone(t.entity);
  const one = gone ? undefined : found[0] ?? (t.sample ? { name: "Mia", day: midnightOf(now), age: 9 } : undefined);
  // Blown out on a device, it is out here too.
  const isOut = !t.sample && one !== undefined && daysApart(now, one.day) === 0 && t.answers.mark(liveDoneKey(`birthday ${one.name}`, one.day))?.on === true;
  const burns = one !== undefined && !isOut && daysApart(now, one.day) === 0;
  const age = one?.age;
  const u = w ? 0.52 : 1;
  const cx = b.w / 2;
  const oy = w ? 1.5 : 0;
  const id = artId("cake");
  const X = (x: number) => F(cx + x * u);
  const Y = (y: number) => F(oy + y * u);
  let candles = "";
  if (age !== undefined && age > 12) candles = `<path d="M${X(-12)} ${Y(52)}v${12 * u}M${X(12)} ${Y(52)}v${12 * u}" stroke="#d8cfc0" stroke-width="${2.5 * u}"/><text x="${X(0)}" y="${Y(54)}" text-anchor="middle" font-size="${F(44 * u)}" font-weight="700" fill="#ff8f7a" stroke="#fff" stroke-width="${2.2 * u}" paint-order="stroke">${age}</text>`;
  else {
    const n = max(1, age ?? 1);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * (76 / max(n - 1, 1));
      const y = 56 - (i % 2 ? 6 : 0) + sin(((i + 0.5) / n) * PI) * 4;
      candles += `<rect x="${X(x - 2.2)}" y="${Y(y - 22)}" width="${4.4 * u}" height="${23 * u}" rx="${1.2 * u}" fill="${["#f2efe6", "#ff8f7a", "#8fc7ff"][i % 3]}"/><path d="M${X(x - 2.2)} ${Y(y - 15)}l${4.4 * u} ${-3.5 * u}M${X(x - 2.2)} ${Y(y - 7)}l${4.4 * u} ${-3.5 * u}" stroke="#00000030" stroke-width="${1.5 * u}"/>`;
      if (burns) candles += `<path d="M${X(x)} ${Y(y - 22)}c${-5.5 * u} 0 ${-4 * u} ${-6 * u} 0 ${-13 * u}c${4 * u} ${7 * u} ${5.5 * u} ${13 * u} 0 ${13 * u}z" fill="url(#${id}f)"/>`;
    }
  }
  const drip = (r: number, y: number, e: number, n: number): string => {
    let p = `M${X(-r)} ${Y(y)}`;
    const edge = (x: number) => y + sqrt(max(0, 1 - (x * x) / r / r)) * e;
    for (let i = 0; i < n; i++) {
      const [a, z] = [-r + (2 * r * i) / n, -r + (2 * r * (i + 1)) / n];
      const c = (a + z) / 2;
      const long = [9, 5, 12, 6, 10, 4, 11, 7][i % 8]!;
      p += `L${X(a)} ${Y(edge(a) + long * 0.35)}Q${X(a + 1)} ${Y(edge(c) + long)} ${X(c)} ${Y(edge(c) + long)}T${X(z)} ${Y(edge(z) + long * 0.2)}`;
    }
    return `${p}L${X(r)} ${Y(y)}A${r * u} ${e * u} 0 0 0 ${X(-r)} ${Y(y)}z`;
  };
  const markup = `<defs><linearGradient id="${id}a"><stop stop-color="#8d4f3a"/><stop offset=".35" stop-color="#d88f6c"/><stop offset="1" stop-color="#74392a"/></linearGradient><linearGradient id="${id}s"><stop stop-color="#7d8792"/><stop offset=".4" stop-color="#f2f5f7"/><stop offset="1" stop-color="#6b7580"/></linearGradient><linearGradient id="${id}f" x2="0" y2="1"><stop stop-color="#ffe58a"/><stop offset="1" stop-color="#ff9a2b"/></linearGradient><radialGradient id="${id}g"><stop stop-color="#ffbe5c" stop-opacity=".5"/><stop offset="1" stop-color="#ff9a2b" stop-opacity="0"/></radialGradient></defs>${burns ? `<ellipse cx="${X(0)}" cy="${Y(34)}" rx="${100 * u}" ry="${62 * u}" fill="url(#${id}g)"/>` : ""}
  <path d="M${X(-9)} ${Y(112)}h${18 * u}l${8 * u} ${17 * u}h${-34 * u}z" fill="url(#${id}s)"/><ellipse cx="${X(0)}" cy="${Y(111)}" rx="${70 * u}" ry="${10 * u}" fill="url(#${id}s)"/><ellipse cx="${X(0)}" cy="${Y(108.5)}" rx="${67 * u}" ry="${8.5 * u}" fill="#cfd6db"/>
  <path d="M${X(-55)} ${Y(64)}V${Y(104)}A${55 * u} ${9 * u} 0 0 0 ${X(55)} ${Y(104)}V${Y(64)}z" fill="url(#${id}a)"/><path d="M${X(-55)} ${Y(85)}A${55 * u} ${9 * u} 0 0 0 ${X(55)} ${Y(85)}v${6 * u}A${55 * u} ${9 * u} 0 0 1 ${X(-55)} ${Y(91)}z" fill="#fff1df"/><ellipse cx="${X(0)}" cy="${Y(63)}" rx="${56 * u}" ry="${10 * u}" fill="#fff6ea"/><path d="${drip(56, 63, 10, 9)}" fill="#fff6ea"/><ellipse cx="${X(0)}" cy="${Y(61.5)}" rx="${50 * u}" ry="${7.5 * u}" fill="#ffe9d4"/>${one === undefined ? "" : candles}`;
  const px = b.w - (w ? 16 : 26);
  const said = one !== undefined ? cakeWords(one, now, isOut) : gone ? { title: t.entity === undefined ? "Birthdays" : t.name, line: "Offline", short: [t.entity === undefined ? "Birthdays" : t.name, "Offline"] as const }
    : from.length === 0 ? { title: "Whose birthday?", line: "Add a name and a date", short: ["Birthdays", "None yet"] as const } : { title: "No birthdays yet", line: "", short: ["Birthdays", "None yet"] as const };
  const words = w ? said.short : [said.title, said.line];
  return { cls: gone ? "gone" : "", body: html`${drawing(b, markup)}<div class="pad" style=${w ? "padding:9px 8px;text-align:center" : "padding:14px 13px"}><div class="end">${nameIn(b, words[0]!, px)}${words[1] === "" ? "" : subIn(b, words[1]!, px)}</div></div>` };
};

// ── a street with 24 windows ─────────────────────────────────────────────

const BEHIND = ["snowflake", "star.fill", "", "bell.fill", "cat.fill", "gift.fill", "mug.fill", "bird.fill", "heart.fill", "teddybear.fill", "music.note", "moon.stars.fill", "birthday.cake.fill", "cup.and.saucer.fill", "house.fill", "popcorn.fill", "carrot.fill", "film.fill", "party.popper.fill", "lightbulb.fill", "fireplace.fill", "book.fill", "flame.fill", "sparkles"] as const;
const FIR = '<svg width="19" height="19" viewBox="0 0 20 20"><path d="M10 1l4.500 6h-2.300l3.800 5h-2.600l3.600 4.500H3L6.600 12H4l3.800-5H5.500zM8.800 16.500h2.400V19H8.800z" fill="currentColor"/></svg>';
interface House { x: number; cols: number; rows: number; from: string; to: string; roof: "gable" | "steps" | "flat"; windows: readonly number[] }
export const STREET: readonly House[] = [
  { x: 0, cols: 2, rows: 3, from: "#7a3b34", to: "#5b2a26", roof: "gable", windows: [5, 17, 11, 2, 20, 8] },
  { x: 2, cols: 2, rows: 4, from: "#3f5570", to: "#2c3d53", roof: "steps", windows: [14, 3, 23, 9, 6, 18, 12, 21] },
  { x: 4, cols: 2, rows: 3, from: "#7c6a43", to: "#5b4d2f", roof: "gable", windows: [1, 16, 19, 10, 7, 13] },
  { x: 6, cols: 2, rows: 2, from: "#4d6650", to: "#374a3a", roof: "flat", windows: [22, 4, 24, 15] },
];

/** The street on a day, with the last window that was opened. Until that is
 * known every one before today's is, and today's waits. */
export function adventOn(now: Date, opened?: number): { day: number | undefined; open: number; title: string; line: string } {
  const [month, date] = [now.getMonth(), now.getDate()];
  if (month !== 11) return { day: undefined, open: 0, title: "Starts December 1", line: "" };
  if (date > 24) return { day: undefined, open: 24, title: "Merry Christmas", line: "" };
  const open = Math.min(date, Math.max(0, opened ?? date - 1)), left = 24 - date;
  return { day: date, open, title: `Window ${date} is ${open < date ? "waiting" : "open"}`, line: open < date ? "Tap to open" : left === 0 ? "Merry Christmas" : left === 1 ? "One more to open" : `${left} more to open` };
}

export const adventstreet: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const now = momentOf(t);
  const s = adventOn(now, t.sample ? undefined : t.answers.mark(liveCountKey(`advent ${now.getFullYear()} ${String(t.option("name") ?? "")}`, "never"))?.n);
  const id = artId("advent");
  // The watch has one house with the six windows that today is in.
  const first = Math.floor(((s.day ?? max(1, s.open)) - 1) / 6) * 6 + 1;
  const houses: readonly House[] = w ? [{ ...STREET[0]!, cols: 3, rows: 2, windows: [0, 1, 2, 3, 4, 5].map((i) => first + i) }] : STREET;
  const [cw, rh, ww, wh] = w ? [38, 37, 30, 28] : [40, 41, 30, 30];
  const ground = b.h - (w ? 16 : 24);
  const gap = w ? 0 : 3.5;
  const x0 = w ? (b.w - cw * 3 - 16) / 2 : (b.w - 347) / 2;
  let walls = "";
  const windows: TemplateResult[] = [];
  houses.forEach((h, k) => {
    const wide = h.cols * cw + (w ? 16 : 3.5);
    const x = x0 + h.x * cw + k * (3.5 + gap);
    const high = h.rows * rh + (w ? 10 : 17);
    const top = ground - high;
    const roof = h.roof === "gable" ? `M${F(x - 3)} ${F(top + 1)}L${F(x + wide / 2)} ${F(top - (w ? 28 : 34))}L${F(x + wide + 3)} ${F(top + 1)}` : h.roof === "steps" ? `M${F(x)} ${F(top + 1)}v-10h11v-10h11v-10h${F(wide - 44)}v10h11v10h11v10` : `M${F(x - 3)} ${F(top + 1)}L${F(x + 13)} ${F(top - 26)}H${F(x + wide - 13)}L${F(x + wide + 3)} ${F(top + 1)}`;
    const chimney = h.roof === "steps" ? "" : `<path d="M${F(x + wide * 0.7)} ${F(top - 34)}h11v30h-11z" fill="${h.to}"/><path d="M${F(x + wide * 0.7 - 1.5)} ${F(top - 37)}h14v5h-14z" fill="#eef3fb"/>`;
    walls += `<linearGradient id="${id}${k}" x2="0" y2="1"><stop stop-color="${h.from}"/><stop offset="1" stop-color="${h.to}"/></linearGradient>${chimney}<path d="M${F(x)} ${F(top)}h${F(wide)}v${F(high + 2)}h${F(-wide)}z" fill="url(#${id}${k})"/><path d="${roof}z" fill="${h.roof === "steps" ? h.from : "#2a2430"}"/><path d="${roof}" fill="none" stroke="#eef3fb" stroke-width="${w ? 5 : 5.5}" stroke-linejoin="round" stroke-linecap="round"/>`;
    h.windows.forEach((n, i) => {
      const cx = x + (w ? 8 : 1.7) + (i % h.cols) * cw + cw / 2;
      const cy = top + (w ? 9 : 10) + Math.floor(i / h.cols) * rh + wh / 2;
      const open = n <= s.open;
      windows.push(html`<div class=${`wd${open ? " o" : ""}${n === s.day ? " now" : ""}`} style=${`--s:color-mix(in srgb,${h.from} 70%,#fff);left:${F(cx - ww / 2)}px;top:${F(cy - wh / 2)}px;width:${ww}px;height:${wh}px`}>${open ? (n === 3 ? art(FIR) : t.symbol(BEHIND[n - 1]!, w ? 16 : 17)) : html`<i class="s l"></i><i class="s r"></i><b>${n}</b>`}</div>`);
    });
  });
  const flakes = [[0.022, 0.1], [0.19, 0.4], [0.3, 0.04], [0.42, 0.2], [0.52, 0.38], [0.63, 0.1], [0.74, 0.28], [0.85, 0.06], [0.93, 0.36], [0.24, 0.55], [0.68, 0.5], [0.97, 0.6]] as const;
  // They keep off the words at the upper left.
  const snow = [0, 1, 2].map((q) => flakes.map(([u, v], i) => (!w && u < 0.46 && (v + q) * 120 < 52 ? "" : `<circle cx="${F(b.w * u)}" cy="${F((v + q) * 120)}" r="${i % 3 ? 1.2 : 1.9}" fill="#fff" opacity="${i % 2 ? 0.5 : 0.8}"/>`)).join("")).join("");
  const firs = !w ? "" : ([[17, 1], [b.w - 17, 0.86]] as const).map(([x, k]) => `<g transform="translate(${F(x)} ${F(ground + 4)}) scale(${k})"><path d="M-2.500 0v-9h5v9z" fill="#3b2a26"/><path d="M0 -50L9 -35H5.500L12 -22H7.500L14 -8H-14L-7.500 -22H-12L-5.500 -35H-9z" fill="#1f4a40"/><path d="M0 -50L9 -35Q4 -39 0 -36T-9 -35zM5.500 -35L12 -22Q8 -26 3 -24L-1 -30zM7.500 -22L14 -8Q9 -13 3 -10L-2 -17z" fill="#eaf0fa"/></g>`).join("");
  const markup = `<defs><linearGradient id="${id}s" x2="0" y2="1"><stop stop-color="#0e1638"/><stop offset="1" stop-color="#40518f"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#${id}s)"/>${w ? "" : `<path d="M${F(b.w - 46)} 42a17 17 0 1 0 20 22a14.500 14.500 0 0 1 -20 -22z" fill="#eef1fb"/>`}${snow}${walls}${firs}<path d="M0 ${F(ground)}q${F(b.w * 0.25)} -7 ${F(b.w * 0.5)} -1t${F(b.w * 0.5)} -1V${F(b.h)}H0z" fill="#eaf0fa"/>`;
  return { body: html`${drawing(b, markup)}${windows}${w ? "" : html`<div class="pad" style="padding:13px 16px">${nameIn(b, s.title, 190, "", "nm ink")}${s.line === "" ? "" : subIn(b, s.line, 190, "color:#ffffffc8", "sub ink")}</div>`}` };
};

export const DAY_STYLES = `
.root .k-horizondays{background:linear-gradient(150deg,#2a2028,#151218)}.k-horizondays text{font-feature-settings:normal}.k-horizondays .none{color:#ffffff59}.k-horizondays .now{color:#ffb063}
.k-adventstreet .wd{position:absolute;border-radius:5px 5px 2px 2px;background:#10131f;box-shadow:0 2px 0 #ffffffd8,inset 0 0 0 1.5px #00000050;overflow:hidden;display:grid;place-items:center;color:#5b2f0c}.k-adventstreet .wd.o{background:linear-gradient(#ffe7a0,#ffb84a)}
.k-adventstreet .wd .s{position:absolute;top:0;bottom:0;width:50%;background:repeating-linear-gradient(#ffffff26 0 2px,#ffffff0c 2px 5px),var(--s)}.k-adventstreet .wd .l{left:0;border-right:.5px solid #0007}.k-adventstreet .wd .r{right:0;border-left:.5px solid #0007}
.k-adventstreet .wd b{position:relative;font-size:13px;font-weight:700;color:#fff;text-shadow:0 1px 2px #000a}.k-adventstreet .wd.now{box-shadow:0 0 0 2.5px #ffd27a,0 0 16px 3px #ffb84a80}`;
