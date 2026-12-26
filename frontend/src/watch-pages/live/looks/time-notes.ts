// The stills of a shopping list on a receipt, the fridge's door, a greeting in
// words and a hand counter. The mock's drawings are "ti3rec", "ti3fridge",
// "ti3hello" and "ti3tally".

import { type TemplateResult, html, nothing } from "lit";
import { liveCountKey } from "../../live-answers.js";
import type { LiveEntity } from "../../live-tiles.js";
import type { LivePlain } from "../dress/plain.js";
import { wordsWidth } from "../fit.js";
import { type LiveDraw, type LiveStill, artId, isGone, numberOf } from "../kit.js";
import { rowsOf } from "../timer.js";
import { art } from "../words.js";
import { eachLamp } from "./lights-kit.js";
import { F, capital, drawing, eventsFor, givenName, midnightOf, momentOf, nameIn, subIn, thingName } from "./time-kit.js";

// ── a list on a receipt ──────────────────────────────────────────────────

interface Line { name: string; count: number; done: boolean }
/** Words after a number that make it a weight, a time or a length and no count,
 * as in the app (LiveReceipt.swift). */
const UNITS: ReadonlySet<string> = new Set(["g", "kg", "mg", "ml", "cl", "dl", "l", "oz", "lb", "lbs", "cup", "cups", "tbsp", "tsp", "gram", "grams", "kilo", "kilos", "liter", "liters", "pound", "pounds", "ounce", "ounces", "percent", "pack", "packs", "%", "am", "pm", "min", "mins", "minute", "minutes", "h", "hr", "hrs", "hour", "hours", "day", "days", "week", "weeks", "month", "months", "year", "years", "mm", "cm", "m", "km", "inch", "inches", "mile", "miles", "people", "person"]);
const howMany = (text: string): number | undefined => (/^\d{1,3}$/.test(text) && Number(text) > 0 ? Number(text) : undefined);
/** "2 milk", "milk x2" and "milk (2)" are Milk and 2. */
export function amountIn(title: string): { name: string; count: number } {
  const words = title.trim().split(/\s+/);
  const found = (rest: readonly string[], count: number) => ({ name: capital(rest.join(" ")), count });
  if (words.length < 2) return { name: title.trim(), count: 1 };
  const first = howMany(words[0]!.replace(/x$/i, ""));
  if (first !== undefined) {
    const rest = words.slice(words[1]!.toLowerCase() === "x" && words.length > 2 ? 2 : 1);
    return UNITS.has(rest[0]!.toLowerCase()) ? { name: title.trim(), count: 1 } : found(rest, first);
  }
  const last = howMany(/^(?:x(\d+)|\((\d+)\))$/i.exec(words.at(-1)!)?.slice(1).find((one) => one !== undefined) ?? "");
  return last === undefined ? { name: title.trim(), count: 1 } : found(words.slice(0, -1), last);
}
const SHOPPING: readonly Line[] = ([["Milk", 2, false], ["Eggs", 12, true], ["Bread", 1, false], ["Coffee", 1, false], ["Lemons", 4, false]] as const).map(([name, count, done]) => ({ name, count, done }));
const BARS = [3, 1.4, 2, 1.2, 1, 2.4, 1, 1.6, 2, 1.2, 3, 1.4, 1, 1.8, 1, 2.4, 2, 1.2, 1, 1.6, 3, 1.4, 2, 1.2, 1, 2, 3, 1.2, 1, 1.6, 2.8];
const BARCODE = (() => {
  let x = 0;
  return BARS.map((v, i) => {
    const bar = i % 2 === 1 ? "" : `<path d="M${F(x)} 0h${v}v24h${-v}z" fill="#23211e"/>`;
    x += v;
    return bar;
  }).join("");
})();

export const receiptlist: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const gone = !t.sample && isGone(t.entity);
  const items = t.sample || gone || t.entity === undefined ? undefined : t.answers.items(t.entity.entity_id);
  // Until the lines are here only their number is known: words of the list's
  // kind stand for them, as on the To-do tile.
  const open = t.sample ? 4 : gone ? 0 : items !== undefined ? items.filter((one) => !one.done).length : Math.max(0, Math.round(numberOf(t.entity) ?? 0));
  const all: readonly Line[] = t.sample ? SHOPPING : items?.map((one) => ({ ...amountIn(one.name), done: one.done })) ?? rowsOf(t.entity, open).map((name) => ({ name, count: 1, done: false }));
  const shop = t.sample || /\b(shop|shopping|grocery|groceries)\b/i.test(t.name);
  const top = w ? 11 : 18;
  const space = b.h - top - (w ? 7 : 12);
  const room = Math.max(1, Math.floor((b.h - (w ? 39 : 78)) / (w ? 34 : 40)));
  const total = Math.max(all.length, open);
  const sorted = all.length > room ? [...all.filter((one) => !one.done), ...all.filter((one) => one.done)] : all;
  const shown = sorted.slice(0, total > room ? Math.max(1, room - 1) : room);
  const more = total > room && room > 1 ? total - shown.length : 0;
  const rows = Math.max(1, shown.length + (more > 0 ? 1 : 0));
  const head = w ? 28 : 40;
  const pad = w ? 8 : 14;
  const high = w ? Math.min(34, (space - pad - head - 2) / room) : 40;
  const used = pad + head + rows * high;
  // A bar code only where it stays off the torn edge.
  const bars = !w && space - used >= 31;
  const H = Math.min(space, used + (bars ? 34 : w ? 6 : 12));
  const m = w ? 9 : 14;
  const W = b.w - m * 2;
  const k = Math.round(W / (w ? 6 : 8));
  const torn = Array.from({ length: k + 1 }, (_, i) => `${F(((k - i) * W) / k)}px ${F(i % 2 ? H - 5 : H)}px`).join(",");
  const size = w ? 12 : 14;
  const px = W - (w ? 16 : 24);
  // Every letter of this type is as wide as the next.
  const line = (words: string, space_: number) => {
    const parts = words.split(/\s+/);
    while (parts.length > 1 && parts.join(" ").length * 0.61 * size * 0.72 > space_) parts.pop();
    const fit = Math.min(size, space_ / (parts.join(" ").length * 0.61));
    return html`<span class="sp" style=${fit < size ? `font-size:${F(fit)}px` : ""}>${parts.join(" ")}</span>`;
  };
  const title = gone || total === 0 ? t.name : open === 0 ? "All done" : shop && !w ? `${open} to buy` : `${open} left`;
  const row = (inside: unknown, cls = "", style = "") => html`<div class=${`rw${cls}`} style=${`height:${F(high)}px;${style}`}>${inside}</div>`;
  return {
    cls: gone ? "gone" : "",
    body: html`<div class="pp" style=${`left:${m}px;width:${F(W)}px;top:${top}px;height:${F(H)}px;padding:${pad}px ${w ? 8 : 12}px 0;clip-path:polygon(0 0,100% 0,${torn})`}><div class="rw" style=${`height:${head}px;border-bottom:2px solid #23211e`}>${line(title, px - (gone ? 0 : w ? 17 : 23))}${gone ? nothing : t.symbol("plus", w ? 13 : 16)}</div>${gone ? row("Offline", "", "color:#23211ea0") : total === 0 ? row(line(shop ? "Nothing to buy" : "Nothing here", px), "", "color:#23211ea0")
      : shown.map((one) => row(html`${line(one.name, px - (one.count > 1 ? 30 : 0))}${one.count > 1 ? html`<span>x${one.count}</span>` : nothing}${one.done ? html`<u></u>` : nothing}`, one.done ? " x" : ""))}${more > 0 ? row(line(`${more} more`, px), "", "color:#23211ea0") : nothing}${bars ? art(`<svg class="bc" width="100%" height="15" viewBox="0 0 54.400 24" preserveAspectRatio="none">${BARCODE}</svg>`) : nothing}</div><div class="slot"></div>`,
  };
};

// ── the fridge's door ────────────────────────────────────────────────────

const MAGNETS = ["#e5493a", "#2f7fd6", "#f0a81e", "#2f9e58", "#8a56c9"] as const;

/** The dinner in capitals, in two rows at its spaces, as even as they go. */
export function magnetRows(dinner: string): string[] {
  const words = dinner.toUpperCase().split(/\s+/).filter((one) => one !== "");
  if (words.length < 2) return words;
  const cuts = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")]);
  return cuts.reduce((best, cut) => (Math.max(cut[0]!.length, cut[1]!.length) < Math.max(best[0]!.length, best[1]!.length) ? cut : best));
}

/** Tonight's, as the home has it; undefined for none. */
export function dinnerOf(t: LiveDraw, entity: LiveEntity | undefined, now: Date): string | undefined {
  if (isGone(entity)) return undefined;
  if (entity!.entity_id.startsWith("calendar.")) {
    // Of today, and no breakfast: the dinner stays on the door till midnight.
    return eventsFor(t, entity!, now, 1).find((one) => one.start < midnightOf(now, 1) && one.end > midnightOf(now) && !/breakfast|lunch/i.test(one.title))?.title;
  }
  const words = (entity!.state ?? "").trim();
  return words === "" || words.toLowerCase() === "none" ? undefined : words;
}

/** The note's own lines, broken at spaces to stand in `px`. */
function wrapped(text: string, px: number, size: number): string[] {
  const wide = (words: string) => wordsWidth(words, size) * 0.88;
  return text.split("\n").flatMap((line) => {
    const out: string[] = [];
    let now = "";
    for (const word of line.split(/\s+/)) {
      const next = now === "" ? word : `${now} ${word}`;
      if (now !== "" && wide(next) > px) {
        out.push(now);
        now = word;
      } else now = next;
    }
    return [...out, now];
  });
}

export const fridgedoor: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const own = t.entity;
  const meal = own ?? t.role("dinner")[0];
  const paper = t.role("note").find((one) => one.entity_id !== meal?.entity_id);
  const gone = !t.sample && meal !== undefined && meal.state === "unavailable";
  const dinner = t.sample ? "Tacos" : dinnerOf(t, meal, momentOf(t));
  const note = t.sample ? "Back at 10.\nKeep me\na plate!" : paper === undefined || paper.state === "unavailable" ? undefined : isGone(paper) ? "" : (paper.state ?? "").trim();
  const options = meal?.attributes?.options;
  const shift = Math.max(0, Array.isArray(options) && !t.sample ? options.indexOf(meal?.state) : 0);
  const rows = dinner === undefined ? [] : magnetRows(dinner);
  const [most, least, side] = w ? [24, 13, 18] : [42, 20, 36];
  const px = b.w - side;
  const size = Math.min(rows.length > 1 ? (w ? 18 : 30) : most, px / Math.max(1, ...rows.map((row) => row.length)) / 0.72);
  let place = 0;
  const magnets = (row: string) => html`<div class="mg" style=${`gap:${w ? 1 : 1.5}px`}>${[...row].map((letter) => {
    const i = place++;
    return letter === " " ? html`<b style=${`width:${F(size * 0.3)}px`}></b>` : html`<b style=${`--q:${MAGNETS[(i * 2 + shift) % 5]};transform:rotate(${[-7, 4, -3, 8, -5][i % 5]}deg) translateY(${F(([0, 3, -2, 2, -1][i % 5]! * size) / most)}px)`}>${letter}</b>`;
  })}</div>`;
  const words = gone ? "Offline" : dinner === undefined ? "What is for dinner?" : "for dinner";
  // Too long for magnets, it is written on a strip of paper.
  const strip = dinner !== undefined && size < least;
  const top = dinner === undefined ? nothing : strip ? html`<div class="st">${nameIn(b, dinner, px - 16)}</div>` : rows.map(magnets);
  const [nx, ny, nb] = w ? [9, 84, 12] : [22, 149, 24];
  const [upper, foot, left] = w ? [18, 4, 7] : [32, 8, 13];
  const nw = b.w - nx * 2 - left * 2;
  const nh = b.h - ny - nb - upper - foot;
  const lh = w ? 1.25 : 1.3;
  let letters = w ? 13 : 20;
  const text = note === "" ? "Leave a note" : note ?? "";
  const longest = Math.max(1, ...text.split(/\s+/).map((one) => wordsWidth(one, 1) * 0.88));
  // A little smaller before a line of the note is broken in two.
  while (letters > (w ? 11 : 17) && wrapped(text, nw, letters).length > text.split("\n").length) letters -= 0.5;
  if (wrapped(text, nw, letters).length > text.split("\n").length) letters = w ? 13 : 20;
  while (letters > 8 && (wrapped(text, nw, letters).length * letters * lh > nh || longest * letters > nw)) letters -= 0.5;
  const lines = wrapped(text, nw, letters);
  const fit = Math.max(1, Math.floor(nh / (letters * lh)));
  const drawn = lines.length <= fit ? lines : [...lines.slice(0, fit - 1), `${lines[fit - 1]!.replace(/[\s,.]+$/, "")}\u2026`];
  return {
    cls: gone ? "gone" : "",
    body: html`<div class="br"></div><div class="lt" style=${`top:${w ? 12 : 22}px;height:${w ? 40 : 70}px;font-size:${F(size)}px`}>${top}</div>${nameIn(b, words, px, `left:${side / 2}px;right:${side / 2}px;top:${dinner === undefined ? (w ? 26 : 50) : w ? 48 : 88}px`, "cp nm")}<div class="gp" style=${`top:${w ? 70 : 126}px`}></div>
      ${note === undefined ? nothing : html`<div class="nt" style=${`left:${nx}px;right:${nx}px;top:${ny}px;bottom:${nb}px;padding:${upper}px ${left}px ${foot}px;font-size:${letters}px;line-height:${lh}`}><i style=${`width:${w ? 12 : 19}px;height:${w ? 12 : 19}px;margin-left:${w ? -6 : -9.5}px;top:${w ? 3 : 7}px`}></i><span style=${note === "" ? "opacity:.6" : ""}>${drawn.join("\n")}</span></div>`}`,
  };
};

// ── a greeting ───────────────────────────────────────────────────────────

/** Gray words between, white facts, and orange words a finger taps. */
export interface Piece { text: string; kind: "" | "b" | "u" }
const quiet = (text: string): Piece => ({ text, kind: "" });
const fact = (text: string): Piece => ({ text, kind: "b" });
const touch = (text: string): Piece => ({ text, kind: "u" });

const OUTSIDE: Readonly<Record<string, string>> = {
  sunny: "clear", "clear-night": "clear", partlycloudy: "partly cloudy", cloudy: "cloudy", fog: "foggy", windy: "windy", "windy-variant": "windy", rainy: "raining", pouring: "raining hard", snowy: "snowing", "snowy-rainy": "sleeting", hail: "hailing", lightning: "stormy", "lightning-rainy": "stormy",
};

interface Entrance { word: string; is: string; at: "open" | "moving" | "shut" | "lost"; lock: boolean; shuts: boolean }
/** What the greeting knows. What does not answer is left out, and never counted
 * as off, closed or home. */
export interface Facts {
  hour: number;
  reader: string | undefined;
  /** undefined: not known. Away, "everybody" would count the reader too. */
  readerHome: boolean | undefined;
  degrees: string | undefined;
  sky: string;
  people: { name: string; home: boolean | undefined }[];
  lamps: number;
  lit: number;
  lost: number;
  doors: Entrance[];
}

const firstName = (name: string): string => name.split(/\s+/)[0]!;

function entranceOf(one: LiveEntity, name: string): Entrance {
  const lock = one.entity_id.startsWith("lock.");
  const features = numberOf(one, "supported_features");
  const words = name.toLowerCase();
  const at = isGone(one) ? "lost" : ["closed", "locked"].includes(one.state!) ? "shut" : ["closing", "locking"].includes(one.state!) ? "moving" : "open";
  return { word: lock ? words.replace(/ lock$/, "") : words, is: one.state ?? "", at, lock, shuts: lock || features === undefined || (features & 2) !== 0 };
}

export function factsOf(t: LiveDraw): Facts {
  if (t.sample) return { hour: 21, reader: "Alex", readerHome: true, degrees: "28\u00b0", sky: "snowing", people: [{ name: "Sam", home: true }, { name: "Mia", home: true }], lamps: 5, lit: 3, lost: 0, doors: [{ word: "garage", is: "open", at: "open", lock: false, shuts: true }] };
  const tells = t.option("watch");
  const wants = (what: string) => Array.isArray(tells) && (tells as readonly unknown[]).includes(what);
  const me = t.role("me")[0];
  const weather = wants("weather") ? t.role("weather")[0] : undefined;
  const own = wants("weather") ? t.role("temperature")[0] : undefined;
  const degrees = isGone(own) ? (own === undefined && !isGone(weather) ? numberOf(weather, "temperature") : undefined) : numberOf(own);
  const lamps = wants("lights") ? eachLamp(t, t.role("lights")) : [];
  const doors = !wants("doors") ? [] : (["garages", "locks"] as const).flatMap((role) => t.role(role)
    // Of those found, a car's lock is in no room of the house. A garage in no
    // room is still the house's own: open, it must be said.
    .filter((one) => t.picked(role) || role !== "locks" || t.roomOf(one) !== undefined));
  return {
    hour: momentOf(t).getHours(), reader: me === undefined ? undefined : firstName(thingName(me)), readerHome: isGone(me) ? undefined : me!.state === "home", degrees: degrees === undefined ? undefined : `${Math.round(degrees)}\u00b0`, sky: isGone(weather) ? "" : OUTSIDE[weather!.state!] ?? "",
    people: wants("who") ? t.role("who").filter((one) => one.entity_id !== me?.entity_id).map((one) => ({ name: firstName(thingName(one)), home: isGone(one) ? undefined : one.state === "home" })) : [],
    lamps: lamps.length, lit: lamps.filter((one) => one.state === "on").length, lost: lamps.filter(isGone).length, doors: doors.map((one) => entranceOf(one, thingName(one))),
  };
}

const helloOf = (f: Facts): string => (f.hour >= 5 && f.hour < 12 ? "Good morning" : f.hour >= 12 && f.hour < 18 ? "Good afternoon" : "Good evening");

function whoIs(f: Facts): [string, string] | undefined {
  const home = f.people.filter((one) => one.home === true);
  const sure = f.people.every((one) => one.home !== undefined);
  if (f.people.length === 0) return undefined;
  if (home.length === 0) return sure ? [f.reader === undefined || f.readerHome === false ? "nobody" : "nobody else", "is"] : undefined;
  if (home.length === 1) return [home[0]!.name, "is"];
  if (sure && home.length === f.people.length) return [f.reader === undefined || f.readerHome === true ? "everybody" : "everybody else", "is"];
  return [home.length === 2 ? `${home[0]!.name} and ${home[1]!.name}` : `${home.length} people`, "are"];
}

function lightPieces(f: Facts, line: boolean): Piece[] | undefined {
  if (f.lamps <= f.lost) return undefined;
  if (f.lit > 0) return [touch(f.lit === 1 ? "1 light" : `${f.lit} lights`), quiet(line ? " on" : f.lit === 1 ? " is still on" : " are still on")];
  // One that does not answer may be on.
  return f.lost > 0 ? undefined : [fact(line ? "lights" : "all lights"), quiet(line ? " off" : " are off")];
}

function doorPieces(f: Facts, line: boolean): Piece[] | undefined {
  const open = f.doors.filter((one) => one.at === "open");
  const the = line ? [] : [quiet("the ")];
  const is = line ? " " : " is ";
  if (open.length > 1) {
    const word = open.every((one) => one.lock) ? "unlocked" : open.some((one) => one.lock) ? "open or unlocked" : "open";
    return [touch(`${open.length} doors`), quiet(`${line ? "" : " are"} ${word}`)];
  }
  if (open.length === 1) return [...the, open[0]!.shuts ? touch(open[0]!.word) : fact(open[0]!.word), quiet(is + open[0]!.is)];
  const moving = f.doors.find((one) => one.at === "moving");
  if (moving !== undefined) return [...the, fact(moving.word), quiet(is + moving.is)];
  if (f.doors.length === 0 || f.doors.some((one) => one.at === "lost")) return undefined;
  if (f.doors.length === 1) return [...the, fact(f.doors[0]!.word), quiet(is + f.doors[0]!.is)];
  const word = f.doors.every((one) => one.lock) ? "locked" : "closed";
  return line ? [fact("doors"), quiet(` ${word}`)] : [fact("all doors"), quiet(` are ${word}`)];
}

function joined(parts: readonly Piece[][], last: string): Piece[] {
  const out = parts.flatMap((part, i) => (i === 0 ? part : [quiet(i === parts.length - 1 ? last : ", "), ...part]));
  // It begins a sentence.
  return out.map((one, i) => (i === 0 ? { ...one, text: capital(one.text) } : one));
}
const there = <T>(one: T | undefined): one is T => one !== undefined;

/** "Good evening, Alex. It is 28 degrees and snowing. Everybody is home, 3
 * lights are still on and the garage is open." */
export function sentenceOf(f: Facts, weather: boolean, who = true): Piece[] {
  const out = [quiet(f.reader === undefined ? helloOf(f) : `${helloOf(f)}, `), ...(f.reader === undefined ? [] : [fact(f.reader)]), quiet(".")];
  if (weather && (f.degrees !== undefined || f.sky !== "")) out.push(quiet(" It is "), ...(f.degrees === undefined ? [quiet(`${f.sky}.`)] : [fact(f.degrees), quiet(f.sky === "" ? "." : ` and ${f.sky}.`)]));
  const well = f.lamps > 0 && f.doors.length > 0 && f.lit === 0 && f.lost === 0 && f.doors.every((one) => one.at === "shut");
  const home = who ? whoIs(f) : undefined;
  const parts = [home === undefined ? undefined : [fact(home[0]), quiet(` ${home[1]} home`)], ...(well ? [] : [lightPieces(f, false), doorPieces(f, false)])].filter(there);
  if (parts.length > 0) out.push(quiet(" "), ...joined(parts, " and "), quiet("."));
  if (well) out.push(quiet(" All is well."));
  return out;
}
/** "3 lights on, garage open, everybody home". */
export function lineOf(f: Facts, who = true): Piece[] {
  const home = who ? whoIs(f) : undefined;
  const parts = [lightPieces(f, true), doorPieces(f, true), home === undefined ? undefined : [fact(home[0]), quiet(" home")]].filter(there);
  return parts.length === 0 ? [fact(f.reader === undefined ? helloOf(f) : `${helloOf(f)}, ${f.reader}`)] : joined(parts, ", ");
}
export const plainWords = (pieces: readonly Piece[]): string => pieces.map((one) => one.text).join("");

/** How many lines these words need. */
function linesIn(words: string, px: number, size: number): number {
  let [lines, x] = [1, 0];
  const space = size * 0.27;
  for (const word of words.split(" ")) {
    const wide = wordsWidth(word, size) * 0.97;
    if (x > 0 && x + space + wide > px) {
      lines++;
      x = wide;
    } else x += (x > 0 ? space : 0) + wide;
  }
  return lines;
}

export const greeting: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const f = factsOf(t);
  const draw = (pieces: readonly Piece[]): TemplateResult[] => pieces.map(({ text, kind }) => (kind === "b" ? html`<b>${text}</b>` : kind === "u" ? html`<u>${text}</u>` : html`${text}`));
  if (!w && b.rows < 5) {
    const px = b.w - 34;
    // Who is home goes before a word would be too small.
    const wide = (pieces: readonly Piece[]) => wordsWidth(plainWords(pieces), 1) * 0.97;
    const all = lineOf(f);
    const pieces = px / wide(all) >= 12.5 ? all : lineOf(f, false);
    return { body: html`<div class="pad" style="padding:0 17px;justify-content:center"><p style=${`font-size:${F(Math.min(16, Math.max(11, px / wide(pieces))))}px;white-space:nowrap`}>${draw(pieces)}</p></div>` };
  }
  const [px, high] = [b.w - (w ? 24 : 36), b.h - (w ? 16 : 26)];
  const [size, lh] = w ? [15.5, 1.42] : [22, 1.4];
  const fits = (pieces: readonly Piece[], at: number) => linesIn(plainWords(pieces), px, at) * at * lh <= high + 1;
  // Smaller letters first, down to 0.8; then the weather goes, then who is home.
  const ways = [...(w ? [] : [sentenceOf(f, true)]), sentenceOf(f, false), sentenceOf(f, false, false)];
  let pick = { pieces: ways.at(-1)!, at: size * 0.8 };
  for (const pieces of ways) {
    const at = [1, 0.95, 0.9, 0.85, 0.8].map((k) => k * size).find((one) => fits(pieces, one));
    if (at !== undefined) {
      pick = { pieces, at };
      break;
    }
  }
  return { body: html`<div class="pad" style=${`padding:${w ? "8px 12px" : "13px 18px"};justify-content:center`}><p style=${`font-size:${F(pick.at)}px`}>${draw(pick.pieces)}</p></div>` };
};

// ── a hand counter ───────────────────────────────────────────────────────

export const handtally: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const gone = t.entity !== undefined && isGone(t.entity);
  const every = t.option("every");
  // The tile's own count is kept by the integration. Until it says it the wheels
  // are empty, and never show a number of nobody.
  const n = t.sample ? 638 : t.entity !== undefined ? numberOf(t.entity) : t.answers.mark(liveCountKey(givenName(t) ?? t.face.name, every === "week" || every === "never" ? every : "day"))?.n;
  const name = t.entity === undefined ? givenName(t) ?? (t.sample ? (w || b.rows < 6 ? "Coffee" : "Cups of coffee") : t.name) : t.name;
  const low = !w && b.rows < 6;
  const u = w ? 0.62 : 1;
  const cx = b.w / 2;
  const cy = w ? 48 : low ? b.h * 0.365 : 80;
  const R = 54 * u;
  const whole = n === undefined ? undefined : Math.round(n);
  const wheels = whole === undefined ? ["", "", "", ""] : whole < 0 ? ["\u2212", ...String(-whole).padStart(3, "0")] : [...String(whole).padStart(4, "0")];
  const cw = (w ? 48 : low ? 84 : 76) / wheels.length;
  const ch = w ? 22 : 34;
  const wide = cw * wheels.length + 2 * wheels.length + 4;
  const id = artId("tally");
  const steel = low ? nothing : drawing(b, `<defs><linearGradient id="${id}a" x2="1" y2="1"><stop stop-color="#fbfcfd"/><stop offset=".3" stop-color="#b4bac3"/><stop offset=".5" stop-color="#eef1f4"/><stop offset=".75" stop-color="#868d98"/><stop offset="1" stop-color="#c3c8cf"/></linearGradient><linearGradient id="${id}b" x2="0" y2="1"><stop stop-color="#d7dbe0"/><stop offset=".5" stop-color="#a4abb5"/><stop offset="1" stop-color="#777e89"/></linearGradient><linearGradient id="${id}c"><stop stop-color="#70767f"/><stop offset=".4" stop-color="#f4f6f8"/><stop offset="1" stop-color="#6a7079"/></linearGradient></defs>
  <ellipse cx="${F(cx)}" cy="${F(cy + R - u)}" rx="${42 * u}" ry="${6 * u}" fill="#0007"/><rect x="${F(cx - 6 * u)}" y="${F(cy - R - 9 * u)}" width="${12 * u}" height="${16 * u}" fill="url(#${id}c)"/><rect x="${F(cx - 19 * u)}" y="${F(cy - R - 14 * u)}" width="${38 * u}" height="${9 * u}" rx="${4.5 * u}" fill="url(#${id}c)"/>
  <rect x="${F(cx + R - 3 * u)}" y="${F(cy - 9 * u)}" width="${13 * u}" height="${18 * u}" rx="${3 * u}" fill="url(#${id}b)"/>${[0, 1, 2, 3].map((i) => `<path d="M${F(cx + R + u)} ${F(cy + (-6 + i * 4) * u)}h${8 * u}" stroke="#4d535c" stroke-width="${1.2 * u}"/>`).join("")}
  <circle cx="${F(cx)}" cy="${F(cy)}" r="${F(R)}" fill="url(#${id}a)"/><circle cx="${F(cx)}" cy="${F(cy)}" r="${F(R - 5 * u)}" fill="url(#${id}b)" stroke="#ffffffb0" stroke-width=".8"/><path d="M${F(cx - R + 14 * u)} ${F(cy - 19 * u)}A${44 * u} ${44 * u} 0 0 1 ${F(cx + 16 * u)} ${F(cy - 43 * u)}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="${5 * u}" stroke-linecap="round"/>`);
  const px = b.w - (w ? 14 : 18);
  const most = numberOf(t.entity, "maximum");
  const sub = gone ? "Offline" : n !== undefined && most !== undefined && n >= most ? "Full" : "Tap for one more";
  const digit = F(Math.min(w ? 15 : 25, cw * 1.25));
  return {
    cls: gone ? "gone" : "",
    body: html`${steel}<div class="wn" style=${`left:${F(cx - wide / 2)}px;top:${F(cy - ch / 2 - 3)}px`}>${wheels.map((one) => html`<div class="wh" style=${`width:${F(cw)}px;height:${ch}px;line-height:${ch}px;font-size:${digit}px`}>${one}</div>`)}</div><div class="pad" style=${`text-align:center;padding-left:${w ? 7 : 9}px;padding-right:${w ? 7 : 9}px`}><div class="end">${w || low ? nameIn(b, gone ? "Offline" : name, px) : html`${nameIn(b, name, px)}${subIn(b, sub, px)}`}</div></div>`,
  };
};

// ── in a whole style ─────────────────────────────────────────────────────

export const NOTE_PLAIN = {
  greeting: (t: LiveDraw): LivePlain => {
    const f = factsOf(t);
    const [value = "", ...rest] = plainWords(lineOf(f)).split(", ");
    const open = f.doors.some((one) => one.at === "open");
    const hello = f.reader === undefined ? helloOf(f) : `${helloOf(f)}, ${f.reader}`;
    return { kind: { is: "words" }, icon: t.icon, name: hello, value: value === hello.split(", ")[0] ? "" : value, unit: "", line: capital(rest.join(", ")), tone: open ? "open" : f.lit > 0 ? "warm" : "rest", buttons: [], isGone: false };
  },
};

export const NOTE_STYLES = `
.root .k-receiptlist{background:linear-gradient(#3a3c43,#232428)}.k-receiptlist .slot{position:absolute;left:0;right:0;top:0;height:24px;background:linear-gradient(#4a4d55,#2b2d32);z-index:2;box-shadow:0 3px 5px #0009}.k-receiptlist .slot:after{content:"";position:absolute;left:9px;right:9px;bottom:5px;height:5px;border-radius:3px;background:#08090a}
.wx .k-receiptlist .slot{height:15px}.wx .k-receiptlist .slot:after{bottom:3px;height:4px;left:5px;right:5px}.k-receiptlist .pp{position:absolute;background:linear-gradient(#b9b4a8,#f7f4ec 14px,#f7f4ec 80%,#eae5d8);color:#23211e;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;display:flex;flex-direction:column;overflow:hidden}
.k-receiptlist .rw{display:flex;align-items:center;gap:7px;font-size:14px;font-weight:600;border-bottom:1px dashed #23211e30;flex:none;overflow:hidden;position:relative;white-space:nowrap}.wx .k-receiptlist .rw{font-size:12px;gap:4px}.k-receiptlist .rw u{position:absolute;left:0;right:0;top:50%;height:2px;background:#d1432c;border-radius:1px;transform:rotate(-1.2deg)}.k-receiptlist .rw.x{color:#23211e70}.k-receiptlist .bc{margin-top:9px;flex:none}
.root .k-fridgedoor{background:linear-gradient(100deg,#aeb4bb,#dfe3e7 32%,#c9ced4 60%,#a3a9b1)}.k-fridgedoor .br{position:absolute;inset:0;background:repeating-linear-gradient(0deg,#ffffff1c 0 1px,transparent 1px 3px,#0000000a 3px 4px,transparent 4px 7px)}
.k-fridgedoor .lt{position:absolute;left:0;right:0;display:flex;flex-direction:column;align-items:center;justify-content:center}.k-fridgedoor .mg{display:flex;justify-content:center}.k-fridgedoor .mg b{font-weight:700;line-height:1.04;text-shadow:0 1px 0 #ffffff70,1px 1.5px 0 color-mix(in srgb,var(--q) 72%,#000),1.5px 2.5px 0 color-mix(in srgb,var(--q) 60%,#000),3px 6px 5px #0006;color:var(--q)}
.k-fridgedoor .st{background:#f6f3ea;color:#2a2c30;padding:6px 8px;border-radius:2px;box-shadow:0 2px 5px #0005;transform:rotate(-1.5deg)}.k-fridgedoor .cp{position:absolute;color:#33373d;text-align:center}.k-fridgedoor .gp{position:absolute;left:0;right:0;height:3px;background:linear-gradient(#4b5058,#ffffffc0)}
.k-fridgedoor .nt{position:absolute;transform:rotate(-2.5deg);background:linear-gradient(165deg,#ffe873,#f8d548);color:#33302a;box-shadow:0 1px 1px #0003,4px 9px 13px -2px #0006;border-radius:2px 2px 16px 2px;font-family:'Bradley Hand','Noteworthy','Marker Felt',cursive;white-space:pre;font-weight:700}.k-fridgedoor .nt i{position:absolute;left:50%;border-radius:50%;background:radial-gradient(circle at 38% 30%,#6d737d,#1c1e22);box-shadow:1px 3px 4px #0007}
.k-greeting p{margin:0;font-weight:600;letter-spacing:-.022em;color:#ffffff8c;line-height:1.4}.wx .k-greeting p{line-height:1.42}.k-greeting p b{color:#fff;font-weight:600}.k-greeting p u{color:#ffc46b;text-decoration:underline;text-decoration-thickness:2px;text-decoration-color:#ffc46b60;text-underline-offset:4px;white-space:nowrap}
.k-handtally .wn{position:absolute;display:flex;gap:2px;border-radius:8px;padding:3px;background:#0a0b0c;box-shadow:0 0 0 2px #5a5e66,0 1px 0 3px #ffffff80,inset 0 0 6px #000}.k-handtally .wh{overflow:hidden;position:relative;border-radius:4px;background:#f3efe4;text-align:center;color:#17181a;font-weight:700}.k-handtally .wh:after{content:"";position:absolute;inset:0;background:linear-gradient(#000000b0,transparent 30%,transparent 68%,#000000a0)}`;
