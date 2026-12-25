// What the stills of the new looks of people share: who shows, where each is now
// and how far from home, their faces and colors, the words, and the sky. The app
// has the same rules (`LivePeopleLook.swift`).

import { type TemplateResult, html, nothing } from "lit";
import { type LiveEntity, liveFace, liveHasWord, liveRoleFound } from "../../live-tiles.js";
import type { LivePlain, LivePlainRow } from "../dress/plain.js";
import { firstFit, sizeFor } from "../fit.js";
import { type LiveBox, type LiveDraw, clamp, isGone, numberOf } from "../kit.js";
import { facePicture, svgAddress } from "../pictures.js";
import { sunHours } from "../sky.js";
import { art, clockWords, cssUrl, hourNow, listOf, minutesOf, pictureOf, plainName, sinceWords } from "../words.js";
import { LEO, R, mix } from "./people-art.js";

// ── one of them ──────────────────────────────────────────────────────────

export type At = "home" | "way" | "place" | "out" | "unknown";

export interface Member {
  id: string;
  name: string;
  /** Theirs, the same on every tile. */
  color: string;
  at: At;
  /** The name of the place they are at. */
  place: string;
  /** Minutes to home, only while they are on the way. */
  minutes: number | undefined;
  /** What a sensor says of their way, whichever way they go. */
  drive: number | undefined;
  metres: number | undefined;
  /** 0 at home, 1 as far out as is drawn. */
  share: number;
  since: Date | undefined;
  /** How much of the way home is done; undefined when nothing says. */
  along?: number;
  kid: boolean;
  face: string | undefined;
  /** The sign of a thing, which has no letters. */
  icon: string | undefined;
}

export const GRAY = "#7d838f";
const PALETTE = ["#5aa9ff", "#ff8b6a", "#f4c44f", "#69cf93", "#b18cf0", "#4fc9c4", "#ec86c4", "#c7d64f"] as const;

export const tint = (m: Member): string => (m.at === "unknown" ? GRAY : m.color);
export const isHome = (m: Member): boolean => m.at === "home";

/** "Grandma" for "Grandma and Grandpa", where there is no room for more. */
export const shortPlace = (name: string): string => name.split(/\s+/).find((word) => word !== "" && !/^(the|a|at|my)$/i.test(word)) ?? name;

/** "20 min", "1 h 20 min". */
export const minuteWords = (minutes: number): string => {
  const m = Math.max(1, Math.round(minutes));
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 === 0 ? "" : ` ${m % 60} min`}`;
};

/** Where they are, or the minutes. `narrow` is for a few letters. */
export const wordOf = (m: Member, narrow = false, unsure = narrow): string =>
  m.at === "home" ? "Home" : m.at === "place" ? m.place : m.at === "out" ? "Out" : m.at === "unknown" ? (unsure ? "?" : "Unknown")
    : m.minutes !== undefined ? minuteWords(m.minutes) : narrow ? "Moving" : "On the way";

// ── reading them ─────────────────────────────────────────────────────────

/** As far as is drawn: 25 miles, in metres. */
const FARTHEST = 40_234;
/** Near home is drawn wider. What nobody knows is at the end. */
const shareOf = (metres: number | undefined): number => (metres === undefined ? 1 : Math.sqrt(clamp(metres / FARTHEST, 0, 1)));

const METRES: Readonly<Record<string, number>> = { km: 1000, mi: 1609.344, ft: 0.3048, yd: 0.9144, m: 1 };
export function metresOf(entity: LiveEntity | undefined): number | undefined {
  const value = isGone(entity) ? undefined : numberOf(entity);
  return value === undefined || value < 0 ? undefined : value * (METRES[String(entity?.attributes?.unit_of_measurement ?? "m").trim()] ?? 1);
}

/** Metres in a straight line between two that have a place on the map. */
export function straight(a: LiveEntity | undefined, b: LiveEntity | undefined): number | undefined {
  const [la, lo, lb, lp] = [numberOf(a, "latitude"), numberOf(a, "longitude"), numberOf(b, "latitude"), numberOf(b, "longitude")];
  if (la === undefined || lo === undefined || lb === undefined || lp === undefined) return undefined;
  const rad = Math.PI / 180;
  const h = Math.sin(((lb - la) * rad) / 2) ** 2 + Math.cos(la * rad) * Math.cos(lb * rad) * Math.sin(((lp - lo) * rad) / 2) ** 2;
  return 12_742_000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export const friendly = (entity: LiveEntity): string => {
  const name = entity.attributes?.friendly_name;
  const slug = entity.entity_id.split(".")[1]!.replace(/_/g, " ");
  return typeof name === "string" && name.trim() !== "" ? name.trim() : slug.charAt(0).toUpperCase() + slug.slice(1);
};
const slugWords = (id: string): string => id.split(".")[1]!.replace(/_/g, " ");
export const byName = (a: LiveEntity, b: LiveEntity): number => friendly(a).localeCompare(friendly(b)) || (a.entity_id < b.entity_id ? -1 : 1);

/** The home's own list of people, by name. */
export const homePeople = (t: LiveDraw): LiveEntity[] => t.every("person").sort(byName);

/** The zone of a place somebody is at. */
export const zoneNamed = (t: LiveDraw, name: string): LiveEntity | undefined => {
  const wanted = name.toLowerCase();
  return t.every("zone").find((zone) => friendly(zone).toLowerCase() === wanted);
};

/** The sensors of the home that are named for somebody. */
function ownSensors(t: LiveDraw): (id: string, name: string) => LiveEntity[] {
  let all: { entity: LiveEntity; words: string }[] | undefined;
  return (id, name) => {
    all ??= t.every("sensor").map((entity) => ({ entity, words: plainName(entity) }));
    const names = [name, slugWords(id)].filter((one) => one !== "");
    return all.filter(({ words }) => names.some((one) => words.includes(one.toLowerCase())) && liveHasWord(words.replace(/\./g, " "), names)).map(({ entity }) => entity);
  };
}

interface Way { drive: number | undefined; metres: number | undefined; coming: boolean; knows: boolean }

/** What the home's sensors say of somebody's way: the picked ones, else those
 * named for them, as the tile Person finds them. */
function wayOf(t: LiveDraw, entity: LiveEntity, mine: LiveEntity[], picked: { eta?: LiveEntity | undefined; distance?: LiveEntity | undefined }): Way {
  const roles = liveFace("person")?.with ?? [];
  const find = (name: string) => {
    const role = roles.find((one) => one.role === name);
    const id = role === undefined ? undefined : liveRoleFound({ ...role, find: ["home"] }, { home: mine })[0];
    return mine.find((one) => one.entity_id === id);
  };
  const eta = picked.eta ?? find("eta");
  const distance = picked.distance ?? find("distance");
  const heading = mine.find((one) => liveHasWord(plainName(one).replace(/\./g, " "), ["direction", "direction of travel"]))
    ?? (distance === undefined ? undefined : t.state(distance.entity_id.replace(/_distance$/, "_direction_of_travel")));
  const minutes = isGone(eta) ? undefined : minutesOf(eta);
  return {
    drive: minutes === undefined ? undefined : Math.max(1, Math.round(minutes)),
    metres: metresOf(distance) ?? straight(entity, t.state("zone.home")),
    coming: heading?.state === "towards", knows: heading !== undefined && heading.entity_id !== distance?.entity_id,
  };
}

/** Which picked sensor says whose minutes: the one with their name, and the
 * ones with nobody's in the order of who is left. */
function pair(sensors: readonly LiveEntity[], people: readonly { id: string; name: string }[]): Map<string, LiveEntity> {
  const isOf = (sensor: LiveEntity, one: { id: string; name: string }) => liveHasWord(plainName(sensor).replace(/\./g, " "), [one.name, slugWords(one.id)]);
  const pairs = new Map<string, LiveEntity>();
  const loose: LiveEntity[] = [];
  for (const sensor of sensors) {
    const one = people.find((each) => !pairs.has(each.id) && isOf(sensor, each));
    if (one !== undefined) pairs.set(one.id, sensor);
    else if (!people.some((each) => isOf(sensor, each))) loose.push(sensor);
  }
  people.filter((one) => !pairs.has(one.id)).forEach((one, i) => { if (loose[i] !== undefined) pairs.set(one.id, loose[i]!); });
  return pairs;
}

const TAGS: readonly (readonly [string, readonly string[]])[] = [
  ["key.fill", ["key", "keys", "keychain", "keyring"]], ["umbrella.fill", ["umbrella", "parasol"]], ["backpack.fill", ["backpack", "rucksack", "bag", "handbag", "purse", "tote"]],
  ["figure.outdoor.cycle", ["helmet"]], ["suitcase.fill", ["suitcase", "luggage", "trolley"]], ["bicycle", ["bike", "bicycle", "e-bike", "ebike"]], ["camera.fill", ["camera"]], ["car.fill", ["car", "van", "truck"]],
  ["cat.fill", ["cat", "kitty", "kitten"]], ["dog.fill", ["dog", "puppy"]], ["iphone.gen3", ["phone", "iphone", "pixel", "galaxy"]],
];
/** The sign of a tracked thing, by its name. */
export const tagIcon = (name: string, other = "tag.fill"): string => TAGS.find(([, words]) => liveHasWord(name, words))?.[0] ?? other;

/** The sign of a place, by its name and the icon it has in the home. */
export function placeSign(at: At, name = "", icon?: unknown): string {
  if (at !== "place") return at === "home" ? "house.fill" : at === "way" ? "car.fill" : at === "out" ? "location.fill" : "questionmark";
  const words = `${name} ${String(icon ?? "").replace(/^mdi:/, "").replace(/-/g, " ")}`;
  const has = (...list: string[]) => liveHasWord(words, list);
  if (has("piano")) return "pianokeys";
  if (has("studio", "atelier", "palette")) return "paintpalette.fill";
  if (has("grandma", "grandpa", "grandparents", "mom", "dad", "family", "heart")) return "heart.fill";
  if (has("work", "office", "job", "briefcase")) return "briefcase.fill";
  if (has("school", "university", "college", "kindergarten")) return has("music") ? "music.note" : "graduationcap.fill";
  if (has("music")) return "music.note";
  if (has("gym", "sport", "sports", "fitness", "dumbbell")) return "dumbbell.fill";
  if (has("shop", "store", "market", "mall", "cart")) return "cart.fill";
  return "mappin";
}

const FACES: Readonly<Record<string, string>> = { alex: facePicture("alex"), sam: facePicture("sam"), mia: facePicture("mia"), leo: svgAddress(LEO) };
export const sampleFace = (who: "alex" | "sam" | "mia" | "leo"): string => FACES[who]!;

const today = (hour: number): Date => new Date(new Date().setHours(Math.floor(hour), Math.round((hour % 1) * 60), 0, 0));
/** The mock's family at 9:41 in the evening. */
function sampleFamily(): Member[] {
  const one = (id: "alex" | "sam" | "mia" | "leo", i: number, at: At, share: number, since: number, more: Partial<Member> = {}): Member => ({
    id: `person.${id}`, name: id.charAt(0).toUpperCase() + id.slice(1), color: PALETTE[i]!, at, place: "", minutes: undefined, drive: undefined, metres: undefined, share, since: today(since), kid: false, face: FACES[id], icon: undefined, ...more,
  });
  return [one("alex", 0, "home", 0, 17.8), one("sam", 1, "way", 0.78, 21.35, { minutes: 20, drive: 20, metres: 13_518, along: 0.49 }), one("mia", 2, "place", 0.615, 18.4, { place: "Grandma" }), one("leo", 3, "home", 0, 16.6, { kid: true })];
}

export const isSomebody = (entity: LiveEntity): boolean => /^(person|device_tracker)\./.test(entity.entity_id);

export interface Family {
  /** Everybody the tile is about, also those it has no room for. */
  all: Member[];
  /** Something of the home can say who is on the way. */
  knowsWay: boolean;
  sample: boolean;
}

/** Who the tile is about: the picked ones, else its own person, else all people
 * of the home by name. */
export function familyEntities(t: LiveDraw): LiveEntity[] {
  if (t.picked("who")) return t.role("who");
  return t.entity !== undefined ? [t.entity] : t.role("who").filter((one) => one.entity_id.startsWith("person.")).sort(byName);
}

export function readFamily(t: LiveDraw): Family {
  if (t.sample) return { all: sampleFamily(), knowsWay: true, sample: true };
  const who = familyEntities(t);
  const home = homePeople(t).map((one) => one.entity_id);
  const nameOf = (entity: LiveEntity) => (who.length === 1 && entity === t.entity ? t.name : friendly(entity));
  const etas = t.picked("etas") ? pair(t.role("etas"), who.map((one) => ({ id: one.entity_id, name: friendly(one) }))) : undefined;
  const small = t.option("small");
  const sensors = ownSensors(t);
  const taken = new Set(who.map((one) => home.indexOf(one.entity_id)));
  const zoneHome = t.state("zone.home");
  let knowsWay = false;
  const all = who.map((entity, i): Member => {
    let color = home.indexOf(entity.entity_id);
    for (let next = i; color < 0; next++) if (!taken.has(next)) { color = next; taken.add(next); }
    const state = entity.state ?? "";
    const base = { id: entity.entity_id, name: nameOf(entity), color: PALETTE[color % PALETTE.length]!, kid: Array.isArray(small) && small.includes(entity.entity_id), face: pictureOf(entity) };
    const icon = entity.entity_id.startsWith("person.") ? undefined : isSomebody(entity) ? tagIcon(base.name) : "list.bullet";
    const at = new Date(entity.last_changed ?? "");
    const since = isGone(entity) || !Number.isFinite(at.getTime()) ? undefined : at;
    const known = { ...base, icon, since, place: "", minutes: undefined, drive: undefined, metres: undefined };
    if (isGone(entity) || state === "") return { ...known, at: "unknown", share: 1 };
    const way = wayOf(t, entity, sensors(entity.entity_id, friendly(entity)), { eta: etas === undefined ? undefined : etas.get(entity.entity_id) });
    knowsWay ||= way.knows;
    if (state === "home") return { ...known, at: "home", metres: 0, share: 0 };
    const spot: At = way.coming ? "way" : state === "not_home" ? "out" : "place";
    const metres = way.metres ?? (spot === "place" ? straight(zoneNamed(t, state), zoneHome) : undefined);
    return { ...known, at: spot, place: spot === "place" ? state : "", metres, share: shareOf(metres), drive: way.drive, minutes: spot === "way" ? way.drive : undefined };
  });
  return { all, knowsWay, sample: false };
}

// ── how many are home ────────────────────────────────────────────────────

export interface Count {
  home: number;
  out: number;
  unknown: number;
  everyone: boolean;
  nobody: boolean;
  /** "Everyone is home", "2 home", "Nobody is home". */
  title: string;
  /** "Sam, 20 min", when a sensor says it. */
  coming: string | undefined;
  /** Who is home first. */
  soonest: Member | undefined;
  /** Those the title leaves out: "2 out", "1 unknown". */
  others: string;
}

export function countOf(all: readonly Member[]): Count {
  const home = all.filter(isHome).length;
  const unknown = all.filter((one) => one.at === "unknown").length;
  const out = all.length - home - unknown;
  const everyone = all.length > 0 && home === all.length;
  const nobody = all.length > 0 && out === all.length;
  const some = home > 0 ? `${home} home` : out > 0 ? `${out} out` : all.length === 0 ? "Nobody picked" : "Unknown";
  const soonest = all.filter((one) => one.at === "way").sort((a, b) => (a.minutes ?? Infinity) - (b.minutes ?? Infinity))[0];
  const others = [home > 0 && out > 0 ? `${out} out` : "", unknown > 0 && home + out > 0 ? `${unknown} unknown` : ""].filter((one) => one !== "").join(", ");
  return { home, out, unknown, everyone, nobody, title: everyone ? "Everyone is home" : nobody ? "Nobody is home" : some, coming: soonest?.minutes === undefined ? undefined : `${soonest.name}, ${minuteWords(soonest.minutes)}`, soonest, others };
}

/** What a style that draws these looks itself shows of the family. */
export function familyPlain(t: LiveDraw, line?: (count: Count) => string): LivePlain {
  const { all } = readFamily(t);
  const count = countOf(all);
  const rows = all.slice(0, 6).map((one): LivePlainRow => ({ id: one.id, icon: one.icon ?? placeSign(one.at, one.place), name: one.name, value: wordOf(one), tone: isHome(one) ? "good" : one.at === "way" ? "cool" : "rest" }));
  const only = all.length === 1 ? all[0] : undefined;
  return {
    kind: only === undefined ? { is: "list", rows } : { is: "words" }, icon: t.icon, name: t.name === t.face.name ? "Family" : t.name,
    value: only === undefined ? count.title : wordOf(only), unit: "", line: only !== undefined ? (only.at === "way" || only.since === undefined ? "" : `Since ${clockOf(only.since)}`) : line?.(count) ?? count.coming ?? count.others,
    tone: count.home > 0 ? "good" : "rest", buttons: [], isGone: all.length > 0 && count.unknown === all.length,
  };
}

// ── drawing ──────────────────────────────────────────────────────────────

export const clockOf = (at: Date): string => sinceWords({ last_changed: at.toISOString() } as LiveEntity) ?? clockWords(at);

/** A drawing over the whole tile. */
export const picture = (b: LiveBox, markup: string): TemplateResult => art(`<svg class="art" viewBox="0 0 ${R(b.w)} ${R(b.h)}" aria-hidden="true">${markup}</svg>`);

export const face = (t: LiveDraw, m: Member, z: number, style = "", cls = ""): TemplateResult => {
  const back = m.face === undefined ? tint(m) : `${cssUrl(m.face)} center/cover, ${tint(m)}`;
  return html`<i class=${`pf${m.at === "unknown" ? " un" : ""}${cls}`} style=${`width:${R(z)}px;height:${R(z)}px;background:${back};${style}`}>${m.face !== undefined ? nothing
    : m.icon !== undefined ? t.symbol(m.icon, z * 0.54) : html`<b style=${`font-size:${R(z * 0.46)}px`}>${[...m.name.trim()][0]?.toUpperCase() ?? ""}</b>`}</i>`;
};

/** Words in `px`: whole, else the first of the fewer ones that fits, else those
 * smaller. Never cut. */
export function words(cls: string, px: number, size: number, style: string, ...choices: string[]): TemplateResult {
  const said = firstFit(px, size * 0.86, ...choices);
  // Small letters are drawn wider apart.
  const full = sizeFor(said, px, size);
  const fit = full < 10 ? sizeFor(said, px * 0.9, size, 6.4) : full;
  return html`<div class=${cls} style=${`font-size:${fit}px;line-height:${R(size * (cls.includes("sub") ? 1.28 : 1.2))}px;${style}`}>${said}</div>`;
}
/** A name, or its first word where there is no room. */
export const nameWords = (cls: string, name: string, px: number, size: number, style = ""): TemplateResult => words(cls, px, size, style, name, name.trim().split(/\s+/)[0]!);
/** A place, minutes or a word, in a small line. */
export const placeWords = (cls: string, word: string, px: number, size: number, style = ""): TemplateResult => words(cls, px, size, style, word, /\d/.test(word) ? word.replace(/ min$/, "m") : shortPlace(word));

/** A symbol with its middle at a place of the drawing. */
export const signAt = (t: LiveDraw, name: string, x: number, y: number, size: number, color: string): TemplateResult =>
  html`<div class="abs" style=${`left:${R(x - size / 2)}px;top:${R(y - size / 2)}px;width:${R(size)}px;height:${R(size)}px;display:grid;place-items:center;color:${color}`}>${t.symbol(name, size)}</div>`;

/** Where nobody was picked and the home has nobody. */
export const askFor = (t: LiveDraw, text: string, color = "#fff"): TemplateResult =>
  html`<div class="ask"><div class="nm" style=${`color:${color};font-size:${sizeFor(text, t.box.w - 16, t.box.watch ? 13 : 14.5)}px`}>${text}</div></div>`;

// ── the sky by the hour ──────────────────────────────────────────────────

const HOURS: readonly (readonly [number, string, string])[] = [
  [0, "#0b1030", "#1f2a5c"], [6, "#2b3470", "#a8748c"], [7.5, "#5a86c8", "#f0b88a"], [9.5, "#4c98dc", "#a9d4ee"], [15.5, "#4f92d4", "#bcd6e6"], [17, "#545f9e", "#f09a64"],
  [18.6, "#1d2659", "#7a5684"], [20, "#0d1338", "#2b3570"], [24, "#0b1030", "#1f2a5c"],
];
export interface Sky { top: string; low: string; dark: number }

/** The sky at an hour of the mock's day, whose sun rises at 7 and sets at 6. */
function skyOf(hour: number): Sky {
  let i = 0;
  while (i < HOURS.length - 2 && hour > HOURS[i + 1]![0]) i++;
  const [a, b] = [HOURS[i]!, HOURS[i + 1]!];
  const f = (hour - a[0]) / (b[0] - a[0]);
  return { top: mix(a[1], b[1], f), low: mix(a[2], b[2], f), dark: clamp(hour > 12 ? (hour - 17.6) / 1.6 : 7 - hour, 0, 1) };
}

export function skyNow(t: LiveDraw): Sky {
  if (t.sample) return skyOf(21.68);
  const hour = hourNow();
  const sun = t.state("sun.sun");
  // Without the sun it is dark from 6 in the evening to 6 in the morning.
  const { sr, ss } = sun === undefined ? { sr: 6, ss: 17 } : sunHours(sun);
  return skyOf(hour < sr ? (hour / sr) * 6.8 : hour > ss ? 18 + ((hour - ss) / (24 - ss)) * 6 : 6.8 + ((hour - sr) / (ss - sr)) * 11.2);
}

/** Who a zone says is there, else those whose state is its name. */
export function whoIsAt(t: LiveDraw, zone: LiveEntity): LiveEntity[] {
  if (Array.isArray(zone.attributes?.persons)) return listOf(zone, "persons").flatMap((id) => t.state(id) ?? []);
  const name = friendly(zone).toLowerCase();
  return homePeople(t).filter((one) => (zone.entity_id === "zone.home" ? one.state === "home" : one.state?.toLowerCase() === name));
}

/** The color of somebody by their place in the home's list. */
export const colorOf = (t: LiveDraw, entity: LiveEntity): string => PALETTE[Math.max(0, homePeople(t).findIndex((one) => one.entity_id === entity.entity_id)) % PALETTE.length]!;

export const KIT_STYLES = `
.pe3 .abs{position:absolute}.pe3 .art{position:absolute;left:0;top:0;width:100%;height:100%;display:block;overflow:hidden}
.pe3 .pf{display:grid;place-items:center;border-radius:50%;flex:none;font-style:normal;color:#101217}.pe3 .pf b{font-weight:700;line-height:1;letter-spacing:-.02em}.pe3 .pf.un{filter:grayscale(1) brightness(.75)}
.pe3 .foot{position:absolute;left:0;right:0;bottom:0;height:64px;background:linear-gradient(transparent,#000000a8)}.wx .pe3 .foot{height:44px}
.pe3 text{font-weight:600}.pe3 .ask{position:absolute;inset:0;display:grid;place-items:center;text-align:center;z-index:4}.pe3 .ask .nm{padding:4px 8px;border-radius:9px;background:#0009;color:#fff!important}
.pe3.gone{opacity:1}`;
