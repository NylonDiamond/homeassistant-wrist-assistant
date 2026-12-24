// Words and numbers the drawings share: a time of day, how long ago, a value
// with its digits, and drawings made of nothing but numbers.

import type { TemplateResult } from "lit";
import { html } from "lit";
import { unsafeHTML } from "lit/directives/unsafe-html.js";
import type { LiveEntity } from "../live-tiles.js";

/** A drawing written as markup, as the mocks write theirs. Only for numbers and
 * the drawer's own words, never for a name from the home. */
export const art = (markup: string): TemplateResult => html`${unsafeHTML(markup)}`;

const WITH_MINUTES = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
const HOUR_ONLY = new Intl.DateTimeFormat(undefined, { hour: "numeric" });

/** "9:41 PM", or as the person's own clock writes it. */
export const clockWords = (at: Date): string => WITH_MINUTES.format(at).replace(/\s/g, " ");

/** An hour of the day from 0 to 24 and on: "9 PM", or "9:30 PM" when it is not
 * a whole one or `minutes` asks. */
export function hourWords(hour: number, minutes = false): string {
  const total = ((Math.round(hour * 60) % 1440) + 1440) % 1440;
  const at = new Date(2026, 0, 5, Math.floor(total / 60), total % 60);
  return (total % 60 !== 0 || minutes ? WITH_MINUTES : HOUR_ONLY).format(at).replace(/\s/g, " ");
}

/** The hour of the day now, with its minutes as a part: 21.68. */
export const hourNow = (now = new Date()): number => now.getHours() + now.getMinutes() / 60;

/** Minutes since the entity came into its state; undefined when unknown. */
export function minutesSince(entity: LiveEntity | undefined, now = Date.now()): number | undefined {
  const at = Date.parse(entity?.last_changed ?? "");
  return Number.isFinite(at) ? Math.max(0, (now - at) / 60_000) : undefined;
}

/** How long: "12 min", "3 h", "2 days". */
export function ageWords(minutes: number): string {
  if (minutes < 1) return "now";
  if (minutes < 60) return `${Math.floor(minutes)} min`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} h`;
  const days = Math.floor(minutes / 1440);
  return days === 1 ? "a day" : `${days} days`;
}

/** Since when: "5:48 PM" in the last hours, "Monday" (`short`: "Mon") this week,
 * "Dec 3" before. */
export function sinceWords(entity: LiveEntity | undefined, now = new Date(), short = false): string | undefined {
  const at = new Date(entity?.last_changed ?? "");
  if (!Number.isFinite(at.getTime())) return undefined;
  const days = (now.getTime() - at.getTime()) / 86_400_000;
  if (days < 0.75 || at.toDateString() === now.toDateString()) return clockWords(at);
  return at.toLocaleDateString(undefined, days < 6 ? { weekday: short ? "short" : "long" } : { month: "short", day: "numeric" });
}

/** A number with at most `digits` after the point, and none it does not need. */
export const digits = (value: number, most = 1): string => String(Number(value.toFixed(most)));

/** How many digits after the point a step has. */
export const stepDigits = (step: number): number => Math.min(3, (String(step).split(".")[1] ?? "").length);

/** A number of its own for each entity, so two drawings are not the same. */
export function seedOf(id: string): number {
  let seed = 0;
  for (const c of id) seed = (seed * 31 + c.charCodeAt(0)) | 0;
  return Math.abs(seed);
}

/** The words of a list: "Doors, windows and locks". */
export const andWords = (words: readonly string[]): string => (words.length < 2 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`);

/** An attribute that is a list of words. */
export function listOf(entity: LiveEntity | undefined, attribute: string): string[] {
  const raw = entity?.attributes?.[attribute];
  return Array.isArray(raw) ? raw.filter((one): one is string => typeof one === "string") : [];
}

/** An attribute that is a text with something in it. */
export function textOf(entity: LiveEntity | undefined, attribute: string): string | undefined {
  const raw = entity?.attributes?.[attribute];
  return typeof raw === "string" && raw.trim() !== "" ? raw.trim() : undefined;
}

/** Minutes until a time, or in a duration, as a sensor writes either: a number
 * in its unit, "0:25:00", or a date and time. */
export function minutesOf(entity: LiveEntity | undefined, now = Date.now()): number | undefined {
  const state = (entity?.state ?? "").trim();
  const value = Number(state);
  if (state !== "" && Number.isFinite(value)) {
    const each: Readonly<Record<string, number>> = { ms: 1 / 60_000, s: 1 / 60, h: 60, d: 1440 };
    return Math.max(0, value * (each[String(entity?.attributes?.unit_of_measurement ?? "min").trim()] ?? 1));
  }
  const clock = /^(\d+):(\d{2})(?::(\d{2}))?$/.exec(state);
  if (clock !== null) return Number(clock[1]) * 60 + Number(clock[2]) + Number(clock[3] ?? 0) / 60;
  const at = /^\d{4}-/.test(state) ? Date.parse(state) : NaN;
  return Number.isFinite(at) ? Math.max(0, (at - now) / 60_000) : undefined;
}

/** An entity's name and id in small letters, to look for words in. */
export const plainName = (entity: LiveEntity | undefined): string => `${entity?.entity_id ?? ""} ${typeof entity?.attributes?.friendly_name === "string" ? entity.attributes.friendly_name : ""}`.toLowerCase().replace(/_/g, " ");

/** A picture's address in quotes for CSS, whatever is in it. */
export const cssUrl = (address: string): string => `url("${address.replace(/["\\\n\r]/g, encodeURIComponent)}")`;

/** The address of an entity's own picture. */
export function pictureOf(entity: LiveEntity | undefined): string | undefined {
  const raw = entity?.attributes?.entity_picture;
  return typeof raw === "string" && raw.trim() !== "" ? raw.trim() : undefined;
}
