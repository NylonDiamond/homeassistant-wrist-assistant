// The stills of the family's day as lines on a map and of a station board. The
// mock's drawings are "ti3lines" and "ti3board".

import { html, nothing } from "lit";
import type { LiveEntity } from "../../live-tiles.js";
import type { LivePlain } from "../dress/plain.js";
import { sizeFor, wholeWords, wordsWidth } from "../fit.js";
import { type LiveDraw, type LiveStill, clamp, isGone } from "../kit.js";
import { textOf } from "../words.js";
import { F, type Stop, clockOfDay, clockWords, comingFor, daysApart, drawing, eventsFor, fitted, midnightOf, momentOf, nameIn, nearDay, said, stopsOf, subIn, thingName, withOwn } from "./time-kit.js";

// ── the family's day as lines ────────────────────────────────────────────

const LINES = ["#5aa2ff", "#ff9d42", "#46cf86", "#ff6f91"] as const;

export interface FamilyDay { names: string[]; stops: Stop[]; next: number; word: string; missing: string; gone: boolean }

/** The mock's day: 8:30 is 8.5. */
const DAY: readonly (readonly [hour: number, title: string, who: number[]])[] = [[8.5, "Work", [1]], [9.5, "Groceries", [0]], [10.5, "Skating", [2]], [13, "Lunch at Grandma's", [0, 1, 2]], [15.25, "Wrap the gifts", [1, 2]], [16.5, "Airport pickup", [0]], [18.75, "Dinner", [0, 1, 2]]];
const mocked = (now: Date): Stop[] => DAY.map(([hour, title, who]) => {
  const start = new Date(midnightOf(now, 1).getTime() + hour * 3_600_000);
  return { title, who, allDay: false, start, end: new Date(start.getTime() + 3_600_000) };
});

export function familyOf(t: LiveDraw): FamilyDay {
  const now = momentOf(t);
  if (t.sample) return { names: ["Alex", "Sam", "Mia"], stops: mocked(now), next: 3, word: "Tomorrow", missing: "", gone: false };
  const calendars = withOwn(t, "calendars", ["calendar"]).slice(0, 4);
  // What goes on all day is not on the lines; what runs since yesterday is on
  // today's.
  const all = stopsOf(calendars.map((one) => eventsFor(t, one, now, 8))).filter((one) => !one.allDay && one.end > midnightOf(now));
  const on = (one: Stop) => Math.max(0, daysApart(now, one.start));
  // The whole day of what comes next, and of too many what is over goes first.
  const soon = all.find((one) => one.end > now);
  const day = soon === undefined ? [] : all.filter((one) => on(one) === on(soon));
  const at = soon === undefined ? 0 : day.indexOf(soon);
  const from = day.length > 7 ? Math.min(at, day.length - 7) : 0;
  const stops = day.slice(from, from + 7);
  return {
    names: calendars.map((one) => (one === t.entity ? t.name : t.nameOf(one))), stops, next: at - from, word: stops.length === 0 ? "" : nearDay(midnightOf(now, on(stops[0]!)), now),
    missing: calendars.length === 0 ? "Pick a calendar for each person" : "Nothing planned", gone: calendars.length > 0 && calendars.every(isGone),
  };
}

const together = (names: readonly string[]): string => (names.length < 2 ? names[0] ?? "" : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
export const whoWords = (day: FamilyDay, stop: Stop): string => (day.names.length > 2 && stop.who.length === day.names.length ? "everybody" : together(stop.who.map((i) => day.names[i]!)));

export const familylines: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = familyOf(t);
  const { stops, names } = s;
  const lines = Math.max(1, names.length === 0 ? 3 : names.length);
  const letter = w ? 11.5 : 12.5;
  const side = w ? 10 : 15;
  // The mock's three names need no more than it gives them; longer ones do.
  const x0 = clamp(side + 10 + Math.max(0, ...names.map((one) => wordsWidth(one, letter - 1))), w ? 42 : 60, w ? 66 : 104);
  // The names are all as big as the longest one may be.
  const small = Math.min(letter, ...names.map((one) => sizeFor(wholeWords(one, x0 - side - 7, 9), x0 - side - 7, letter, 6)));
  const n = Math.max(1, stops.length);
  const step = (b.w - x0 - (w ? 10 : 14)) / n;
  const X = (i: number) => x0 + step * (i + 0.5);
  // Four lines stand closer, so the times under them stay free.
  const gap = lines > 3 ? (w ? 13 : 24) : w ? 17 : 29;
  const spread = w ? 6 : 8.5;
  const wide = w ? 4.5 : 6.5;
  const half = w ? 5 : 8;
  const middle = (w ? 60 : 107) + (b.h - (w ? 110.1 : 185.6)) / 2;
  const Y = Array.from({ length: lines }, (_, i) => middle + (i - (lines - 1) / 2) * gap);
  const mean = (who: readonly number[]) => who.reduce((sum, p) => sum + Y[p]!, 0) / who.length;
  const at = (who: readonly number[], p: number) => (who.length < 2 ? Y[p]! : mean(who) + (who.indexOf(p) - (who.length - 1) / 2) * spread);
  const lineOf = (p: number): string => {
    let d = `M${F(x0)} ${F(Y[p]!)}`;
    let x = x0;
    let y = Y[p]!;
    stops.forEach((stop, i) => {
      if (!stop.who.includes(p)) return;
      const to = at(stop.who, p);
      const c = X(i);
      const before = c - half - step * 0.9;
      if (y !== to && x < before && stop.who.length > 1) {
        d += `H${F(before)}`;
        x = before;
      }
      const bend = Math.min(c - half - x, Math.abs(to - y));
      const q = x + (c - half - x - bend) / 2;
      const later = stops.findIndex((other, k) => k > i && other.who.includes(p));
      x = c + half;
      d += `H${F(q)}L${F(q + bend)} ${F(to)}H${F(c - half)}H${F(later > 0 ? x : c)}`;
      y = to;
      // Alone again it goes back to its own line.
      if (later > 0 && stop.who.length > 1 && (later - i > 1 || stops[later]!.who.length < 2)) {
        const back = Math.abs(to - Y[p]!);
        d += `L${F(x + back)} ${F(Y[p]!)}`;
        x += back;
        y = Y[p]!;
      }
    });
    if (stops.length === 0) d += `H${F(b.w - side)}`;
    return `<path d="${d}" fill="none" stroke="${names.length === 0 ? "#ffffff" : LINES[p]!}"${stops.length === 0 ? ' stroke-opacity=".45"' : ""} stroke-width="${wide}" stroke-linecap="round" stroke-linejoin="round"/>`;
  };
  const r = w ? 5 : 7.5;
  const boxOf = (stop: Stop, i: number) => {
    const [a, z] = [at(stop.who, stop.who[0]!), at(stop.who, stop.who.at(-1)!)];
    return { x: X(i) - r, y: a - r, w: r * 2, h: z - a + r * 2 };
  };
  const pills = stops.map((stop, i) => {
    const one = boxOf(stop, i);
    return `<rect x="${F(one.x)}" y="${F(one.y)}" width="${one.w}" height="${F(one.h)}" rx="${r}" fill="${i === s.next ? "#fff" : "#1b1c21"}" stroke="#fff" stroke-width="${w ? 2 : 2.6}"/>${i === s.next ? `<rect x="${F(one.x - 5)}" y="${F(one.y - 5)}" width="${one.w + 10}" height="${F(one.h + 10)}" rx="${r + 5}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.500"/>` : ""}`;
  }).join("");
  // Every time has room on the iPhone; on the watch every second one.
  const times = stops.map((stop, i) => (w && n > 4 && i % 2 === 1 ? "" : `<text x="${F(X(i))}" y="${F(b.h - (w ? 8 : 15))}" text-anchor="middle" fill="${i === s.next ? "#fff" : "#ffffff8c"}">${clockOfDay(stop.start).time}</text>`)).join("");
  // The last line drawn lies on top: the third is under the others.
  const order = Y.map((_, p) => p).sort((p, q) => (p === 2 ? -1 : q === 2 ? 1 : p - q));
  const chosen = stops[s.next];
  const hx = w ? 11 : 15;
  const px = b.w - hx * 2;
  const clock = chosen === undefined ? "" : w ? clockOfDay(chosen.start).time : s.word;
  const rest = clock === "" ? 0 : wordsWidth(clock, w ? 13 : 12.5) + 10;
  const title = chosen?.title ?? (s.gone ? "Offline" : fitted(px, w ? 13 : 14.5, s.missing, "Pick calendars"));
  const sub = chosen === undefined ? "" : [clockWords(chosen.start), whoWords(s, chosen)].join(", ");
  return {
    cls: s.gone ? "gone" : "",
    body: html`${drawing(b, `${order.map(lineOf).join("")}${pills}${times}`)}${names.map((name, i) => html`<div class="who" style=${`left:${side}px;top:${F(Y[i]! - 8)}px;color:${LINES[i]}`}>${said("wh", name, x0 - side - 7, small)}</div>`)}
      <div class="hd"><div class="col sp">${nameIn(b, title, px - rest)}${w || sub === "" ? nothing : subIn(b, sub, px - rest)}</div>${clock === "" ? nothing : html`<div class=${w ? "nm" : "sub"}>${clock}</div>`}</div>`,
  };
};

// ── a station board ──────────────────────────────────────────────────────

/** One row: the time, what, and who or how long; no last one gives its flaps
 * to the words. */
export interface BoardRow { time: string; what: string; last: string | undefined; name: string }
export interface Board { icon: string; title: string; short: string; when: string; rows: BoardRow[] }

const capitals = (words: string): string => words.toUpperCase().split(/\s+/).filter((one) => one !== "").join(" ");

/** What the calendars have next, on the day that comes first. */
export function calendarBoard(t: LiveDraw, calendars: readonly LiveEntity[], now: Date): Board {
  const all = stopsOf(calendars.map((one) => comingFor(t, one, now, 8))).filter((one) => one.start > now);
  const day = all[0] === undefined ? 0 : daysApart(now, all[0].start);
  const rows = all.filter((one) => daysApart(now, one.start) === day);
  return {
    icon: "calendar", title: "What is next", short: "What is next", when: rows.length === 0 ? "" : nearDay(midnightOf(now, day), now),
    // A day alone has no time: it goes last.
    rows: [...rows.filter((one) => !one.allDay), ...rows.filter((one) => one.allDay)].map((one) => ({ time: one.allDay ? "" : clockOfDay(one.start).time, what: capitals(one.title), last: calendars.length < 2 ? undefined : calendars.length > 2 && one.who.length === calendars.length ? "ALL" : capitals(t.nameOf(calendars[one.who[0]!]!)), name: one.title })),
  };
}

/** When a sensor's bus or train goes: a time, a number of minutes, or 21:48. */
export function departsAt(one: LiveEntity, now: Date): Date | undefined {
  const state = (one.state ?? "").trim();
  if (/^-?\d+(\.\d+)?$/.test(state)) return /^m(in(ute)?s?)?$/i.test(String(one.attributes?.unit_of_measurement ?? "").trim()) ? new Date(now.getTime() + Number(state) * 60_000) : undefined;
  if (/^\d{4}-\d\d-\d\d[ T]/.test(state)) {
    const at = new Date(state.replace(" ", "T"));
    return Number.isFinite(at.getTime()) ? at : undefined;
  }
  const clock = /^(\d{1,2}):(\d{2})(:\d{2})?$/.exec(state);
  if (clock === null || Number(clock[1]) > 23 || Number(clock[2]) > 59) return undefined;
  const at = new Date(midnightOf(now).getTime());
  at.setHours(Number(clock[1]), Number(clock[2]));
  if (at.getTime() - now.getTime() < -3_600_000) at.setDate(at.getDate() + 1);
  return at;
}

const STOP_WORDS = /\b(next|departures?|bus|buses|train|tram|night|leaves?|time)\b/gi;
/** The stop: what the names of all the sensors begin with, or of the only one. */
export function stopName(names: readonly string[]): string | undefined {
  const first = names[0]?.split(/\s+/) ?? [];
  let same = first.length;
  for (const name of names) {
    const words = name.split(/\s+/);
    while (same > 0 && first.slice(0, same).join(" ") !== words.slice(0, same).join(" ")) same--;
  }
  const bare = first.slice(0, same).join(" ").replace(STOP_WORDS, " ").replace(/\s+/g, " ").trim();
  return bare === "" ? undefined : bare;
}

export function departureBoard(sensors: readonly LiveEntity[], now: Date): Board {
  const word = (one: LiveEntity, ...keys: string[]) => keys.map((key) => (typeof one.attributes?.[key] === "number" ? String(one.attributes[key]) : textOf(one, key))).find((found) => found !== undefined);
  const all = sensors.filter((one) => !isGone(one)).map((one) => {
    const at = departsAt(one, now);
    const name = [word(one, "route", "line"), word(one, "headsign", "destination", "direction")].filter((found) => found !== undefined).join(" ") || thingName(one);
    const minutes = at === undefined ? undefined : Math.round(Math.max(0, at.getTime() - now.getTime()) / 60_000);
    // Over an hour the time is enough.
    const last = minutes === undefined ? capitals(one.state ?? "") : minutes === 0 ? "NOW" : minutes <= 60 ? `${minutes} MIN` : "";
    return { at, row: { time: at === undefined ? "" : clockOfDay(at).time, what: capitals(name), last, name } };
  }).filter(({ at }) => at === undefined || at.getTime() - now.getTime() >= -60_000).sort((a, b) => (a.at?.getTime() ?? Infinity) - (b.at?.getTime() ?? Infinity));
  const stop = stopName(sensors.map(thingName));
  const first = all[0]?.at ?? now;
  const days = daysApart(now, first);
  return { icon: "bus.fill", title: stop === undefined ? "Next departures" : `From ${stop}`, short: stop ?? "Departures", when: days === 0 ? (now.getHours() >= 17 ? "Tonight" : "Today") : nearDay(first, now), rows: all.map((one) => one.row) };
}

/** Words on so many flaps: without the last ones that do not fit. Only one word
 * alone that is too long goes to the last flap. */
export function onFlaps(words: string, count: number): string {
  if (words.length <= count) return words;
  const kept = words.split(" ");
  while (kept.length > 1 && kept.join(" ").length > count) kept.pop();
  // "Dinner at" says no more than "Dinner".
  while (kept.length > 1 && /^(AT|THE|A|AN|OF|FOR|TO|WITH|AND|IN|ON|&|\+)$/.test(kept.at(-1)!)) kept.pop();
  return kept.join(" ").slice(0, count);
}

const MOCK: Board = {
  icon: "calendar", title: "What is next", short: "What is next", when: "Tomorrow",
  rows: ([["8:30", "WORK", "SAM"], ["9:30", "GROCERIES", "ALEX"], ["10:30", "SKATING", "MIA"], ["1:00", "LUNCH", "ALL"]] as const).map(([time, what, last]) => ({ time, what, last, name: what })),
};

export const stationboard: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const now = momentOf(t);
  const calendars = withOwn(t, "calendars", ["calendar"]);
  const sensors = withOwn(t, "departures", ["sensor"]);
  const own = t.entity?.entity_id.split(".")[0];
  const all = t.entity !== undefined ? [t.entity] : [...calendars, ...sensors];
  const gone = !t.sample && all.length > 0 && all.every((one) => one.state === "unavailable");
  // A sensor's own tile starts with its buses.
  const buses = own === "sensor" || calendars.length === 0;
  const s = t.sample ? MOCK : buses && sensors.length > 0 ? departureBoard(sensors, now) : calendarBoard(t, calendars, now);
  const count = w || b.rows < 5 ? 3 : 4;
  const flaps = w ? 15 : 22;
  const text = (i: number): string => {
    const row = s.rows[i];
    if (row === undefined) return s.rows.length === 0 && i === 0 ? (gone ? "OFFLINE" : "NOTHING YET") : "";
    const wide = w ? 10 : 11;
    const what = onFlaps(row.what, row.last === undefined && !w ? wide + 6 : wide).padEnd(wide);
    return `${row.time.slice(0, 5).padStart(5)}${what}${w || row.last === undefined ? "" : onFlaps(row.last, 6).padStart(6)}`;
  };
  const pad = w ? 8 : 13;
  const px = b.w - pad * 2 - (w ? 21 : 27);
  const rest = w || s.when === "" ? 0 : wordsWidth(s.when, 12.5) + 8;
  return {
    cls: gone ? "gone" : "",
    body: html`<div class="pad" style=${`padding:${w ? "8px 8px" : "12px 13px 13px"}`}><div class="row"><div style="color:#ffcf45">${t.symbol(s.icon, w ? 14 : 17)}</div>${nameIn(b, w ? s.short : s.title, px - rest, "", "nm sp")}${rest === 0 ? nothing : html`<div class="sub">${s.when}</div>`}</div>
      <div class="bd" style=${`font-size:${w ? 12 : 14.5}px`}>${Array.from({ length: count }, (_, r) => {
        const row = text(r).padEnd(flaps);
        // The words of an empty board are of one color.
        const plain = s.rows[r] === undefined;
        return html`<div class="ln">${[...row].slice(0, flaps).map((c, i) => html`<b class=${`${!plain && (i < 5 || (i > 15 && s.rows[r]!.last !== undefined)) ? "y" : ""}${i === 5 || i === 16 ? " g" : ""}`}>${c === "W" || c === "M" ? html`<i>${c}</i>` : c}</b>`)}</div>`;
      })}</div></div>`,
  };
};

// ── in a whole style ─────────────────────────────────────────────────────

export const BOARD_PLAIN = {
  familylines: (t: LiveDraw): LivePlain => {
    const s = familyOf(t);
    const base = { icon: t.icon, unit: "", buttons: [], isGone: s.gone } as const;
    const stop = s.stops[s.next];
    if (stop === undefined) return { ...base, kind: { is: "words" }, name: t.own ?? "Family", value: s.gone ? "?" : s.missing, line: s.gone ? "Offline" : "", tone: "rest" };
    const rows = s.stops.slice(Math.min(s.next, Math.max(0, s.stops.length - 3))).map((one, i) => ({ id: String(i), icon: one.who.length > 1 ? "person.2.fill" : "person.fill", name: one.title, value: clockWords(one.start), tone: one === stop ? "on" as const : "rest" as const }));
    return { ...base, kind: { is: "list", rows }, name: s.word, value: clockWords(stop.start), line: t.box.watch ? stop.title : `${stop.title}, ${whoWords(s, stop)}`, tone: "on", light: [90, 162, 255] };
  },
};

export const BOARD_STYLES = `
.k-familylines .hd{position:absolute;left:15px;right:15px;top:12px;display:flex;align-items:flex-start;gap:10px}.wx .k-familylines .hd{left:11px;right:11px;top:8px}.k-familylines text{font-size:12.5px;font-weight:600}.wx .k-familylines text{font-size:11.5px}
.k-familylines .who{position:absolute;height:16px;display:flex;align-items:center;font-weight:600;white-space:nowrap}
.root .k-stationboard{background:linear-gradient(#17181b,#0b0c0e)}.k-stationboard .bd{flex:1;display:flex;flex-direction:column;gap:5px;margin-top:9px}.wx .k-stationboard .bd{gap:4px;margin-top:6px}.k-stationboard .ln{flex:1;display:flex;gap:1.5px}
.k-stationboard .ln b{position:relative;flex:1 1 0;min-width:0;border-radius:3.5px;display:grid;place-items:center;font-weight:600;color:#f4f1e8;background:linear-gradient(#34363b 0 48%,#0c0d0f 48% 52%,#26282c 52%)}.k-stationboard .ln b:after{content:"";position:absolute;left:0;right:0;top:50%;height:1px;background:#0c0d0f80}
.k-stationboard .ln i{font-style:normal;transform:scaleX(.82)}.k-stationboard .ln b.y{color:#ffcf45}.k-stationboard .ln b.g{margin-left:7px}.wx .k-stationboard .ln b.g{margin-left:4px}`;
