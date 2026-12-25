// What the stills of switches and of heating share: a name that fits without
// cutting a word, the symbol a thing goes by, when it last ran, and the mocks'
// row of buttons and switch (`0-lib.js`).

import { type TemplateResult, html } from "lit";
import { type LiveEntity, type LiveValue, liveMark } from "../live-tiles.js";
import { tileKind } from "../model.js";
import type { LiveDraw } from "./kit.js";
import { plainName, sinceWords, textOf } from "./words.js";

// ── names ────────────────────────────────────────────────────────────────

/** How wide a letter is in the tiles' font, Inter at weight 600; the fonts that
 * stand in for it are narrower. */
const WIDTHS: readonly (readonly [RegExp, number])[] = [
  [/[ijlI\s]/, 0.27], [/[.,:;!|'’]/, 0.33], [/[ftr()/]/, 0.39], [/[-°]/, 0.47], [/[abdeghnopqucksvxyz]/, 0.6], [/[0-9]/, 0.65], [/[EFJL]/, 0.61], [/[BPRSTZ]/, 0.66],
  [/[MmW%@…]/, 1], [/w/, 0.84], [/[A-Z]/, 0.75],
];

/** How wide words are, so nothing that is said to fit is cut. */
export function widthOf(words: string, size: number): number {
  let em = 0;
  // A letter is as wide as without its accent.
  for (const c of words.normalize("NFD").replace(/[\u0300-\u036f]/g, "")) em += WIDTHS.find(([one]) => one.test(c))?.[1] ?? (c.charCodeAt(0) > 0x2e7f ? 1 : 0.7);
  return em * size;
}

/** A name does not end on one of these. */
const LOOSE = /\s+(the|a|an|of|on|in|at|to|and|for|with|my|&|\+)$/i;
const without = (words: string): string => words.replace(/\s+\S+$/, "").replace(LOOSE, "").replace(LOOSE, "");

/** The words that fit in `px`: first without what says nothing ("Living Room"
 * is "Living"), then without its last words. */
export function fitWords(name: string, px: number, size: number): string {
  // Home Assistant keeps a space someone left at the end of a name.
  let words = name.trim();
  if (widthOf(words, size) <= px) return words;
  words = words.replace(/\s+(room|thermostat|climate)$/i, "");
  while (widthOf(words, size) > px) {
    const fewer = without(words);
    if (fewer === words) break;
    words = fewer;
  }
  return words;
}

interface Words { size: number; cls?: string; style?: string; least?: number }
const LEAST = 0.82;

/** One line of words, a little smaller before any is left out. One long word
 * goes smaller still, and ends early only where it could not be read. */
export function line(words: string, px: number, o: Words): TemplateResult {
  const least = o.least ?? o.size * 0.62;
  let said = widthOf(words, o.size * LEAST) <= px ? words : fitWords(words, px, o.size * LEAST);
  if (widthOf(said, least) > px) {
    while (said.length > 1 && widthOf(`${said}…`, least) > px) said = said.slice(0, -1);
    said = `${said.trimEnd()}…`;
  }
  const size = Math.min(o.size, px / Math.max(0.1, widthOf(said, 1)));
  return html`<div class=${o.cls ?? "nm"} style=${`font-size:${Math.max(least, size).toFixed(1)}px;${o.style ?? ""}`}>${said}</div>`;
}

/** The words on two lines where one is too short for them. */
export function lines(name: string, px: number, o: Words): TemplateResult {
  const words = name.trim().split(/\s+/);
  if (widthOf(name, o.size * 0.92) <= px || words.length < 2) return line(name, px, o);
  const small = o.size * 0.9;
  const wide = (two: readonly string[]) => Math.max(...two.map((one) => widthOf(one, 1)));
  // The whole name on two lines about as long, where it goes.
  const halves = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")]);
  let two = halves.reduce((a, b) => (wide(b) < wide(a) ? b : a));
  if (px / wide(two) < o.size * 0.76) {
    // Else the first line takes what fits, the second what fits of the rest.
    let first = words.shift()!;
    while (words.length > 1 && widthOf(`${first} ${words[0]}`, small) <= px) first += ` ${words.shift()}`;
    const rest = fitWords(words.join(" "), px, small);
    if (LOOSE.test(` ${rest}`)) return line(first, px, o);
    two = [first, rest];
  }
  const size = Math.min(small, px / wide(two));
  // A long word would make both small: then one line says less, and larger.
  if (size < o.size * 0.7) return line(name, px, o);
  return html`<div class=${o.cls ?? "nm"} style=${`font-size:${size.toFixed(1)}px;line-height:1.12;${o.style ?? ""}`}>${two[0]}<br />${two[1]}</div>`;
}

/** What an entity is called on a part of a tile; one with no name is gone. */
export const partName = (t: LiveDraw, one: LiveEntity): string => (textOf(one, "friendly_name") === undefined && one.state === "unavailable" ? "Offline" : t.nameOf(one));

// ── symbols ──────────────────────────────────────────────────────────────

const THINGS: readonly (readonly [RegExp, string])[] = [
  [/coffee|kettle|espresso|tea\b/, "cup.and.saucer.fill"], [/heater|radiator|heating|towel/, "heater.vertical.fill"], [/router|wi-?fi|modem|network/, "wifi"],
  [/doorbell|\bbell\b|chime/, "bell.fill"], [/sunset/, "sunset.fill"], [/sunrise|morning|wake/, "sunrise.fill"], [/night|sleep|bedtime/, "moon.fill"],
  [/movie|cinema|film/, "film.fill"], [/bright|\bday\b/, "sun.max.fill"], [/dinner|dining|\bcook/, "fork.knife"], [/party/, "party.popper.fill"], [/read|book/, "book.fill"],
  [/relax|cozy|cosy|chill/, "sofa.fill"], [/leav|away|goodbye/, "figure.walk.departure"], [/all off|everything off|turn off|\boff\b/, "power"], [/\btv\b|televis/, "tv.fill"],
  [/plug|outlet/, "powerplug.fill"], [/desk lamp|lamp/, "lamp.desk.fill"], [/light/, "lightbulb.fill"], [/fan\b/, "fan.fill"], [/pump|water|sprinkl/, "drop.fill"], [/restart|reboot/, "arrow.clockwise"],
];
const KINDS: Readonly<Record<string, string>> = {
  light: "lightbulb.fill", fan: "fan.fill", scene: "sparkles", script: "play.fill", button: "hand.tap.fill", input_button: "hand.tap.fill", automation: "gearshape.2.fill",
  media_player: "speaker.wave.2.fill", siren: "bell.fill", humidifier: "humidity.fill", switch: "power", input_boolean: "power",
};

/** The symbol of a thing: by its name, else by its kind. */
export function symbolOf(one: LiveEntity | undefined): string {
  const kind = tileKind(one?.entity_id ?? "");
  const found = THINGS.find(([word]) => word.test(plainName(one)))?.[1];
  const kindly = one?.attributes?.device_class === "outlet" ? "powerplug.fill" : one?.attributes?.device_class === "restart" ? "arrow.clockwise" : KINDS[kind] ?? "power";
  // A light and a fan are what they are, whatever they are called.
  return kind === "light" || kind === "fan" ? KINDS[kind]! : found ?? kindly;
}

/** The tile's symbol: the one a person gave it, else the thing's. */
export const tileSymbol = (t: LiveDraw, sample: string): string => (t.icon !== t.face.icon ? t.icon : t.entity === undefined ? sample : symbolOf(t.entity));

// ── when it last ran ─────────────────────────────────────────────────────

/** Whether the thing is out of reach. One never pressed is "unknown", and works. */
export const isOffline = (one: LiveEntity | undefined): boolean => one?.state === undefined || one.state === "unavailable";

/** Since when it has not run: a button and a scene are that time themselves, a
 * script and an automation keep it beside. Undefined: it never ran. */
export function lastRan(one: LiveEntity | undefined, now = new Date()): string | undefined {
  const at = textOf(one, "last_triggered") ?? (/^\d{4}-/.test(one?.state ?? "") ? one!.state : undefined);
  if (one === undefined || at === undefined) return undefined;
  const days = Math.floor((now.getTime() - Date.parse(at)) / 86_400_000);
  return days >= 7 && days < 14 ? "Last week" : sinceWords({ ...one, last_changed: at } as LiveEntity, now);
}

/** Whether it runs now: a script is on while it does, an automation counts. */
export const runsNow = (one: LiveEntity | undefined): boolean => (tileKind(one?.entity_id ?? "") === "script" && one?.state === "on") || Number(one?.attributes?.current ?? 0) > 0;

// ── buttons ──────────────────────────────────────────────────────────────

/** An option's names and numbers: "1 hour=60". */
export const marksOf = (value: LiveValue | undefined, most: number): { name: string; value: number }[] =>
  (Array.isArray(value) ? value : []).flatMap((one) => (typeof one === "string" ? liveMark(one) ?? [] : [])).slice(0, most);

export interface Key { name: string; cls?: string; icon?: TemplateResult | undefined }

/** A row of buttons as wide as `px`, each with its words whole and all of one
 * size. */
export function keyRow(keys: readonly Key[], px: number, o: { gap: number; size: number; high: number }): TemplateResult {
  const gap = keys.length > 3 ? Math.min(o.gap, 5) : o.gap;
  const wide = (px - (keys.length - 1) * gap) / Math.max(1, keys.length);
  const each = (key: Key) => wide - (wide < 60 ? 3 : 8) - (key.icon === undefined ? 0 : 24);
  // The longest word of one button sets the size of all.
  const size = keys.reduce((least, key) => Math.min(least, ...key.name.split(/\s+/).map((word) => (o.size * each(key)) / Math.max(1, widthOf(word, o.size)))), o.size);
  return html`<div class="sg end" style=${`gap:${gap}px`}>${keys.map((key) => html`<div class=${key.cls ?? ""} style=${`min-height:${o.high}px`}>${key.icon ?? ""}${lines(key.name, each(key), { size: Math.max(o.size * 0.62, size), least: o.size * 0.62, cls: "kw" })}</div>`)}</div>`;
}

/** The switch: on when it is, at the size of the device. */
export const toggleMark = (on: boolean): TemplateResult => html`<div class=${`tg${on ? " o" : ""}`}><i></i></div>`;

const each = (faces: readonly string[], rule: (k: string) => string): string => faces.map((face) => rule(`.k-${face}`)).join("");
export const keyStyles = (...faces: string[]): string => each(faces, (k) => `
${k} .sg{display:flex}${k} .sg>div{flex:1 1 0;min-width:0;border-radius:14px;background:#ffffff1f;display:flex;align-items:center;justify-content:center;gap:7px;color:#ffffffd8;text-align:center}.wx ${k} .sg>div{border-radius:11px}
${k} .kw{font-size:13px;font-weight:600;line-height:1.2;white-space:nowrap}.wx ${k} .kw{font-size:12px}${k} .sg>.o{background:#fff;color:#15171b}${k} .sg>.c{background:var(--c);color:#fff}`);
export const toggleStyles = (...faces: string[]): string => each(faces, (k) => `
${k} .pad.r{flex-direction:row;align-items:center;gap:11px;padding:0 12px}.wx ${k} .pad.r{gap:8px;padding:0 9px}
${k} .tg{width:52px;height:32px;border-radius:16px;background:#ffffff2b;position:relative;flex:none}${k} .tg i{position:absolute;left:3px;top:3px;width:26px;height:26px;border-radius:50%;background:#fff;box-shadow:0 2px 6px #0006}${k} .tg.o{background:var(--c)}${k} .tg.o i{left:23px}.wx ${k} .tg{width:40px;height:25px}.wx ${k} .tg i{width:19px;height:19px}.wx ${k} .tg.o i{left:18px}`);
