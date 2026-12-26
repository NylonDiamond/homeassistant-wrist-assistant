// What the stills of the looks of any thing (20) share: a drawing over the whole
// tile and its gradients, one thing that is on or off, and when something last
// ran. The mock's drawings are in tiles/any.js of docs/more-looks-mocks-2026-12
// in the app repo.

import { type TemplateResult, html } from "lit";
import { liveCountKey } from "../../live-answers.js";
import { type LiveEntity, liveHasWord } from "../../live-tiles.js";
import { tileKind } from "../../model.js";
import { type LiveBox, type LiveDraw, numberOf } from "../kit.js";
import { nameLine, shortened, wordsWidth } from "../shades.js";
import { isOffline, line, symbolOf, widthOf } from "../switch-parts.js";
import { art, clockWords, listOf, plainName, textOf } from "../words.js";

// ── drawing ──────────────────────────────────────────────────────────────

export const R = (n: number): number => +n.toFixed(1);

/** A drawing over the whole tile. No number needs more than three digits after
 * its point. Only for numbers and our own words: a name never goes in here. */
export const drawing = (b: LiveBox, markup: string): TemplateResult =>
  art(`<svg class="art" viewBox="0 0 ${R(b.w)} ${R(b.h)}" aria-hidden="true">${markup.replace(/(\.\d{3})\d+/g, "$1")}</svg>`);

/** A gradient from top to bottom, its colors as far from each other. */
export const down = (id: string, ...colors: string[]): string =>
  `<linearGradient id="${id}" x2="0" y2="1">${colors.map((c, i) => `<stop offset="${R((i / (colors.length - 1)) * 100)}%" stop-color="${c}"/>`).join("")}</linearGradient>`;
/** From left to right: where, the color, and how much of it. */
export type Stop = readonly [at: number, color: string, opacity?: number];
const stops = (all: readonly Stop[]) => all.map(([at, color, opacity]) => `<stop offset="${at}" stop-color="${color}"${opacity === undefined ? "" : ` stop-opacity="${opacity}"`}/>`).join("");
export const across = (id: string, ...all: Stop[]): string => `<linearGradient id="${id}">${stops(all)}</linearGradient>`;
export const round = (id: string, cx: number, cy: number, r: number, ...all: Stop[]): string => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(all)}</radialGradient>`;

/** A place on a circle: 0 degrees is up, on clockwise. */
export const polar = (cx: number, cy: number, r: number, degrees: number): readonly [number, number] => {
  const a = (degrees * Math.PI) / 180;
  return [R(cx + r * Math.sin(a)), R(cy - r * Math.cos(a))];
};

// ── words ────────────────────────────────────────────────────────────────

export const nameSize = (b: LiveBox): number => (b.watch ? 13 : 14.5);
export const subSize = (b: LiveBox): number => (b.watch ? 11.5 : 12.5);
/** A word at the end that only says what kind of thing it is. */
const KIND_WORD = /\s+(maker|power|switch|plug|outlet|lights?|speed|level|humidity|temperature|moisture|sensor)$/i;
/** A name as a line has room for it: "Coffee Maker" is "Coffee" and not
 * "Maker", then it goes smaller or without its first words. */
export function shortName(words: string, px: number, size: number): string {
  let said = words.trim();
  while (wordsWidth(said, size * 0.85) > px && KIND_WORD.test(said)) said = said.replace(KIND_WORD, "");
  return said;
}
export function name(t: LiveDraw, words: string, px: number, style = ""): TemplateResult {
  const size = nameSize(t.box);
  const said = shortened(shortName(words, px, size), px, size);
  // One long word that is too wide also in small letters ends in three dots.
  return widthOf(said, size * 0.6) > px ? line(said, px, { size, style }) : nameLine(said, px, t.box.watch, style);
}
export const sub = (t: LiveDraw, words: string, px: number, cls = "", style = ""): TemplateResult => line(words, px, { size: subSize(t.box), cls: `sub ${cls}`.trim(), style });

/** The name a person gave the tile, else that of the mock's thing. */
export const sampleName = (t: LiveDraw, mock: string): string => (t.own === undefined || t.own === t.face.name ? mock : t.own);

/** The name of a tile that counts by itself: its own, else the option's. */
export function countName(t: LiveDraw, mock: string): string {
  const given = t.option("name");
  if (t.own !== undefined && t.own !== t.face.name) return t.own;
  if (typeof given === "string" && given.trim() !== "") return given.trim();
  return t.sample ? mock : t.name;
}

/** What such a tile's count is kept under. */
export function countKey(t: LiveDraw, every: unknown): string {
  const given = t.option("name");
  const said = t.own !== undefined && t.own !== t.face.name ? t.own : typeof given === "string" && given.trim() !== "" ? given.trim() : t.face.name;
  return liveCountKey(said, every === "day" || every === "week" ? every : "never");
}

/** The tile's name where it is about a room: its own, else the room's. */
export function placeName(t: LiveDraw, mock: string): string {
  const area = t.option("area");
  return t.name === t.face.name ? (t.sample ? undefined : typeof area === "string" ? t.areaName(area) : undefined) ?? mock : t.name;
}

export const NO_ANSWER = "No answer";
export const goneWords = (one: LiveEntity | undefined): string => (isOffline(one) ? NO_ANSWER : "Unknown");

// ── when ─────────────────────────────────────────────────────────────────

/** "7:30 PM" today, then "yesterday", "Friday", "Dec 3". */
export function moment(at: Date, now = new Date()): string {
  const day = (one: Date) => new Date(one.getFullYear(), one.getMonth(), one.getDate()).getTime();
  const days = Math.round((day(now) - day(at)) / 86_400_000);
  if (days <= 0) return clockWords(at);
  if (days === 1) return "yesterday";
  return at.toLocaleDateString(undefined, days < 7 ? { weekday: "long" } : { month: "short", day: "numeric" });
}

const dateOf = (text: string | undefined): Date | undefined => {
  const at = new Date(text ?? "");
  return Number.isFinite(at.getTime()) ? at : undefined;
};
export const changedAt = (one: LiveEntity | undefined): Date | undefined => dateOf(one?.last_changed);
/** When a scene, a script or a button ran last; undefined when it never did. */
export const ranAt = (one: LiveEntity | undefined): Date | undefined => dateOf(textOf(one, "last_triggered") ?? (/^\d{4}-/.test(one?.state ?? "") ? one!.state : undefined));

// ── one thing ────────────────────────────────────────────────────────────

/** On or off as a tap leaves it. A player with a power button is on when it is
 * not off, one without while it plays. */
export function isOn(one: LiveEntity | undefined): boolean {
  if (one === undefined || isOffline(one)) return false;
  if (tileKind(one.entity_id) !== "media_player") return one.state === "on";
  const power = ((numberOf(one, "supported_features") ?? 0) & 384) !== 0;
  return power ? !["off", "standby", "unknown"].includes(one.state ?? "") : one.state === "playing";
}

const COLORS: Readonly<Record<string, string>> = {
  "cup.and.saucer.fill": "#ff9f43", "fan.fill": "#39c5e6", "heater.vertical.fill": "#ff6b4a", wifi: "#4c8dff", "lightbulb.fill": "#ffc94d", "lamp.desk.fill": "#ffc94d",
  "tree.fill": "#35c469", "sun.max.fill": "#ffb340", "sunrise.fill": "#ffb066", "sunset.fill": "#ff9f3d", "moon.fill": "#6f86dd", "film.fill": "#8a63d8", "drop.fill": "#4aa8ff", "sofa.fill": "#d9874a",
  "fork.knife": "#c9623f", "party.popper.fill": "#c14fae", "book.fill": "#2f8a74", "tv.fill": "#6f7cf0", "speaker.wave.2.fill": "#c14fae", "powerplug.fill": "#35c469", "bell.fill": "#ff6b57", power: "#35c469",
};
/** The color a thing glows in, by its symbol. */
export const colorOf = (icon: string): string => COLORS[icon] ?? "#7d86e8";
/** The mock's symbols, where the kit's own has another for the thing. */
export const iconOf = (one: LiveEntity | undefined): string => {
  const said = plainName(one);
  return /\btree\b/.test(said) ? "tree.fill" : /\bmusic\b/.test(said) ? "music.note" : symbolOf(one);
};

/** What opens the house or sounds an alarm: never put there by itself. The app
 * has the same words in more languages (`LiveDoorWords`), and so has the list
 * of what a page finds. */
const OPENS = ["open", "unlock", "lock", "door", "gate", "garage", "alarm", "disarm", "siren", "öffnen", "aufschließen", "tür", "tor", "ouvrir", "porte", "portail", "abrir", "puerta", "aprire", "porta", "cancello", "deur", "poort"];
export const opensHouse = (t: LiveDraw, one: LiveEntity): boolean => liveHasWord(`${one.entity_id.replace(/[._]/g, " ")} ${t.nameOf(one)}`, OPENS) || setsLock(t, one);
const SHADES = /^(awning|blind|curtain|shade|shutter)$/;
/** A scene that sets a lock, the alarm or a door, whatever its name is. */
function setsLock(t: LiveDraw, one: LiveEntity): boolean {
  if (tileKind(one.entity_id) !== "scene") return false;
  return listOf(one, "entity_id").some((id) => /^(lock|alarm_control_panel|siren|valve)\./.test(id)
    || (id.startsWith("cover.") && !SHADES.test(String(t.state(id)?.attributes?.device_class ?? ""))));
}

// ── the look ─────────────────────────────────────────────────────────────

/** What the faces of this board share in CSS, for these faces only. */
export function sharedStyles(faces: readonly string[]): string {
  const k = `:is(${faces.map((face) => `.k-${face}`).join(",")})`;
  return `
${k} .art{position:absolute;inset:0;width:100%;height:100%;display:block;overflow:visible}${k}.na .art,${k}.na .gl{filter:saturate(.12) brightness(.72)}
${k} .sy{position:absolute;display:grid;place-items:center}${k} .cen{text-align:center}
${k} .pad.r{flex-direction:row;align-items:center;gap:12px;padding:0 15px}.wx ${k} .pad.r{gap:8px;padding:0 11px}`;
}

/** A symbol with its middle at a place of the drawing. */
export const signAt = (t: LiveDraw, icon: string, x: number, y: number, size: number, style = ""): TemplateResult =>
  html`<div class="sy" style=${`left:${R(x - size / 2)}px;top:${R(y - size / 2)}px;width:${R(size)}px;height:${R(size)}px;${style}`}>${t.symbol(icon, R(size))}</div>`;
