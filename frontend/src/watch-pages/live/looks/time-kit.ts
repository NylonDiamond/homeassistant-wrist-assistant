// What the stills of the looks of time share: the moment they show, the clock's
// words apart, a drawing over the whole tile, a line of words that fits, and
// what each calendar has next. The mock's drawings are in tiles/time.js of
// docs/more-looks-mocks-2026-12 in the app repo.

import { type TemplateResult, html } from "lit";
import type { LiveEntity } from "../../live-tiles.js";
import { clockParts } from "../around.js";
import { type LiveBox, type LiveDraw, isGone } from "../kit.js";
import { sizeFor, wholeWords, wordsWidth } from "../fit.js";
import { art, clockWords, textOf } from "../words.js";

export const F = (n: number): number => +n.toFixed(1);

/** The mock's evening: 9:41 PM on Wednesday, December 23. */
const EVENING = new Date(2026, 11, 23, 21, 41);
/** Now; the mock's evening where nothing of a home stands behind the tile. */
export const momentOf = (t: Pick<LiveDraw, "sample">): Date => (t.sample ? EVENING : new Date());
export const minutesIn = (at: Date): number => at.getHours() * 60 + at.getMinutes();
export const midnightOf = (at: Date, days = 0): Date => new Date(at.getFullYear(), at.getMonth(), at.getDate() + days);
export const daysApart = (from: Date, to: Date): number => Math.round((midnightOf(to).getTime() - midnightOf(from).getTime()) / 86_400_000);
export const dayWords = (day: Date, how: Intl.DateTimeFormatOptions): string => day.toLocaleDateString(undefined, how);
/** "Today", "Tomorrow", then the weekday. */
export const nearDay = (day: Date, now: Date): string => {
  const days = daysApart(now, day);
  return days === 0 ? "Today" : days === 1 ? "Tomorrow" : dayWords(day, days < 7 ? { weekday: "long" } : { month: "short", day: "numeric" });
};

/** "9:41" and "PM", or "21:41" and nothing, as this browser writes a time. */
export const clockOfDay = (at: Date): { time: string; half: string; hour: string; minute: string } => {
  const { time, half } = clockParts(minutesIn(at));
  const [hour = "", minute = ""] = time.split(/[^\d]+/);
  return { time, half, hour, minute };
};
export { clockWords };

/** The moment a thing of the home names: a time with its zone, a date and a
 * time, or a time alone, which is the next one of that time. */
export function momentIn(entity: LiveEntity | undefined, now: Date): Date | undefined {
  const state = (entity?.state ?? "").trim();
  if (isGone(entity) || entity?.attributes?.has_time === false) return undefined;
  if (/^\d{4}-\d\d-\d\d[ T]\d/.test(state)) {
    const at = new Date(state.replace(" ", "T"));
    return Number.isFinite(at.getTime()) ? at : undefined;
  }
  const clock = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(state);
  if (clock === null || Number(clock[1]) > 23 || Number(clock[2]) > 59) return undefined;
  const at = midnightOf(now);
  at.setHours(Number(clock[1]), Number(clock[2]));
  if (at < now) at.setDate(at.getDate() + 1);
  return at;
}

/** A drawing over the whole tile. No number needs more than three digits after
 * its point. */
export const drawing = (b: LiveBox, markup: string): TemplateResult => art(`<svg class="art" viewBox="0 0 ${F(b.w)} ${F(b.h)}" aria-hidden="true">${markup.replace(/(\.\d{3})\d+/g, "$1")}</svg>`);

/** Words in a line of `px`: a little smaller where they must be, then without
 * the last ones. Never cut in a word. */
export function said(cls: string, words: string, px: number, size: number, style = "", least = 9): TemplateResult {
  const short = wholeWords(words, px, least);
  const fits = sizeFor(short, px, size, 6);
  return html`<div class=${cls} style=${`${fits < size ? `font-size:${fits}px;` : ""}${style}`}>${short}</div>`;
}
/** The first of these ways to say it that fits in letters not much smaller,
 * else the last of them. */
export const fitted = (px: number, size: number, ...words: string[]): string => words.find((one) => wordsWidth(one, size * 0.88) <= px) ?? words.at(-1)!;

const nameSize = (b: LiveBox): number => (b.watch ? 13 : 14.5);
const subSize = (b: LiveBox): number => (b.watch ? 11.5 : 12.5);
export const nameIn = (b: LiveBox, words: string, px: number, style = "", cls = "nm"): TemplateResult => said(cls, words, px, nameSize(b), style);
export const subIn = (b: LiveBox, words: string, px: number, style = "", cls = "sub"): TemplateResult => said(cls, words, px, subSize(b), style);

/** The name a person gave the tile, else the one in its option, else its
 * thing's. A new tile has the kind's name, which nobody gave. */
export function givenName(t: LiveDraw): string | undefined {
  const own = t.own === undefined || t.own === t.face.name ? undefined : t.own;
  const set = t.option("name");
  return own ?? (typeof set === "string" && set.trim() !== "" ? set.trim() : undefined);
}
export const thingName = (entity: LiveEntity): string => textOf(entity, "friendly_name") ?? entity.entity_id;
export const capital = (words: string): string => words.charAt(0).toUpperCase() + words.slice(1);

// ── calendars ────────────────────────────────────────────────────────────

/** An event of a calendar. */
export interface Coming { title: string; start: Date; end: Date; allDay: boolean; details: string }

const dateIn = (words: string | undefined): Date | undefined => {
  if (words === undefined) return undefined;
  const at = new Date(/^\d{4}-\d\d-\d\d$/.test(words) ? `${words}T00:00:00` : words.replace(" ", "T"));
  return Number.isFinite(at.getTime()) ? at : undefined;
};

/** The next event, which a calendar says by itself. */
export function comingOf(calendar: LiveEntity | undefined, now: Date): Coming | undefined {
  const start = dateIn(textOf(calendar, "start_time"));
  if (isGone(calendar) || start === undefined) return undefined;
  const end = dateIn(textOf(calendar, "end_time")) ?? new Date(start.getTime() + 3_600_000);
  if (end <= now) return undefined;
  return { title: textOf(calendar, "message") ?? "Busy", start, end, allDay: calendar!.attributes?.all_day === true, details: textOf(calendar, "description") ?? "" };
}

/** What a calendar has from this morning on for so many days, also what is over
 * today; until that came the next one alone. */
export function eventsFor(t: LiveDraw, calendar: LiveEntity, now: Date, days: number): readonly Coming[] {
  const known = isGone(calendar) ? undefined : t.answers.events([calendar.entity_id], days);
  if (known !== undefined) return known;
  const next = comingOf(calendar, now);
  return next === undefined ? [] : [next];
}
/** The same without what is over. */
export const comingFor = (t: LiveDraw, calendar: LiveEntity, now: Date, days: number): Coming[] => eventsFor(t, calendar, now, days).filter((one) => one.end > now);

/** Something that begins, and whose calendars have it. */
export interface Stop { title: string; start: Date; end: Date; who: number[]; allDay: boolean }

/** What several calendars have, one stop where the same title begins at
 * the same time in more than one. */
export function stopsOf(calendars: readonly (readonly Coming[])[]): Stop[] {
  const stops: Stop[] = [];
  calendars.forEach((events, i) => events.forEach((one) => {
    const same = stops.find((stop) => stop.start.getTime() === one.start.getTime() && stop.title.toLowerCase() === one.title.toLowerCase());
    if (same !== undefined) same.who = [...new Set([...same.who, i])];
    else stops.push({ title: one.title, start: one.start, end: one.end, who: [i], allDay: one.allDay || one.end.getTime() - one.start.getTime() >= 20 * 3_600_000 });
  }));
  return stops.sort((a, b) => a.start.getTime() - b.start.getTime());
}

/** The tile's own thing first, then the others of a role, none twice. */
export function withOwn(t: LiveDraw, role: string, domains: readonly string[]): LiveEntity[] {
  const all = [...(t.entity === undefined ? [] : [t.entity]), ...t.role(role)].filter((one) => domains.includes(one.entity_id.split(".")[0]!));
  return all.filter((one, i) => all.findIndex((other) => other.entity_id === one.entity_id) === i);
}
