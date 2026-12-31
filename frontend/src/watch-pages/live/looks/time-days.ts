// The stills of a number of days and a birthday cake. The mock's drawings are
// "ti3big" and "ti3cake".

import { html } from "lit";
import { liveDoneKey } from "../../live-answers.js";
import type { LiveEntity } from "../../live-tiles.js";
import { liveHasWord } from "../../live-tiles.js";
import { daysTo, dayIn, untilOf } from "../days-dates.js";
import { type LiveDraw, type LiveStill, artId, isGone } from "../kit.js";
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

export const DAY_STYLES = `
.root .k-horizondays{background:linear-gradient(150deg,#2a2028,#151218)}.k-horizondays text{font-feature-settings:normal}.k-horizondays .none{color:#ffffff59}.k-horizondays .now{color:#ffb063}`;
