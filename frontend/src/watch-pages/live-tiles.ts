// Live tiles: what a finger does on the tile itself, on both devices
// (`tileControl` `live` and the `live` object beside it). Without any drawing:
// the table of record `live-tiles.json`, typed; which faces an entity has and
// which is its first; how a tile's faces, roles and options are read; the
// setters; and which ready page a home can fill.
//
// Contract: app repo docs/live_tiles_plan_2026-12.md. The apps copy the table,
// so a rule that changes here has to change in its `reads` too.

import type { HassEntityState } from "../ha-api.js";
import liveTiles from "./live-tiles.json";
import padFaces from "./pad-faces.json";
import { type JsonObject, type WatchPageTile, type WatchPagesDocument, isJsonObject, tileEntityId, tileKind } from "./model.js";
import { editTile, sameValue, withKey, withOptional } from "./tile-settings-model.js";

export type LiveDevice = "iphone" | "watch";
/** Columns by rows. */
export type LiveSize = readonly [number, number];
/** Where a role is looked for when the person picked nothing. */
export type LiveFind = "members" | "device" | "area" | "home" | "energy" | "ask";

/** One kind of entity a face is for, or `none`: a tile with a `live.` id. */
export interface LiveFit {
  none?: true;
  domains?: string[];
  classes?: string[];
  noClass?: true;
  features?: number;
  numeric?: true;
  words?: string[];
  /** Fits only when these roles were found by themselves. */
  roles?: string[];
  /** A light with one of these in `supported_color_modes`. */
  modes?: string[];
  /** An attribute that is true (`has_date`). */
  has?: string;
  /** Attributes it must have, whatever they say (`team_abbr`). */
  attributes?: string[];
  /** An attribute that lists one of these (`hvac_modes`). */
  lists?: Record<string, string[]>;
  /** Its number is in one of these units. */
  units?: string[];
  /** A group that says what is in it. */
  group?: true;
  first?: true;
}

export interface LiveRole {
  role: string;
  label: string;
  what?: string;
  domains: string[];
  classes?: string[];
  words?: string[];
  /** One of the words is needed, a class alone is not enough. */
  named?: true;
  /** Words of what it is never: a vacuum's filter has hours left too. Only for
   * what is found by itself. */
  not?: string[];
  /** Groups of words for things easily taken for each other: a pool, a hot tub.
   * Only for what is found by itself (`liveIsApart`). */
  apart?: string[][];
  /** Of its domains, only these are found by themselves. */
  own?: string[];
  /** Those of a device's settings and diagnostics are found too. */
  all?: true;
  many: boolean;
  needed: boolean;
  find: LiveFind[];
}

export interface LiveChoice {
  value: string;
  label: string;
  domains?: string[];
  classes?: string[];
  /** Its number is in one of these units. */
  units?: string[];
  features?: number;
  words?: string[];
  icon?: string;
  color?: string;
  /** A sensor: the band that is good, and what each value means. */
  unit?: string;
  good?: { low: number; high: number };
  levels?: { from: number | null; color: string; words: string }[];
  /** A routine: its steps, and what it sets the heating to in °F. */
  steps?: { key: string; label: string; role: string }[];
  heat?: number;
}

export type LiveOptionKind = "choice" | "several" | "switch" | "number" | "marks" | "area" | "page" | "entities" | "sources" | "steps" | "text" | "date" | "book" | "folder";
export type LiveValue = string | number | boolean | string[];

/** The lists of the family book an option of kind `book` picks from. */
export const LIVE_BOOK_KEYS = ["kid", "baby", "who"] as const;
export type LiveBookKey = (typeof LIVE_BOOK_KEYS)[number];

export interface LiveOption {
  key: string;
  label: string;
  kind: LiveOptionKind;
  default: LiveValue | null;
  /** Absent, it is read from the entity. */
  auto?: true;
  needed?: true;
  why?: string;
  choices?: LiveChoice[];
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  /** A password: never in a page that is shared, exported or logged. */
  secret?: true;
  /** Shown only while another option has this value. */
  when?: Record<string, string>;
  /** Not shown while another option has one of these. */
  unless?: Record<string, string[]>;
}

export interface LiveAxis {
  label: string;
  words: string;
  looks?: true;
  sets?: string;
  when?: string;
}

/** One thing a slide sets. */
export interface LiveSlideSet {
  id: string;
  label: string;
  domains: string[];
  /** The face whose slide sets it, and which of its two; without them only a
   * plain tile has it. */
  face?: string;
  way?: "x" | "y";
  set?: Record<string, string>;
  /** Other names the faces have for it. */
  same?: string[];
  features?: number;
  modes?: string[];
}

export interface LiveSlides {
  key: string;
  none: string;
  own: { up: string; side: string };
  /** Slides that open a door or start something: never changed. */
  guards: string[];
  sets: LiveSlideSet[];
}

/** The kinds of look, for the picker's chips. */
export const LIVE_FEELS = ["clear", "real", "fun", "scenic", "numbers"] as const;
export type LiveFeel = (typeof LIVE_FEELS)[number];

/** What the panel reads of a face. The table says more (`mock`, `code`,
 * `hold`, `gives`, `lacks`, `note`), which the bundle leaves out
 * (`build.mjs`). */
export interface LiveFace {
  id: string;
  board: number | null;
  name: string;
  for: string;
  icon: string;
  color: string;
  colors?: Record<string, string>;
  feel: LiveFeel;
  /** Month and day, then month and day: offered only between them. */
  season?: [number, number, number, number];
  partOf?: string;
  fits: LiveFit[];
  with: LiveRole[];
  set: LiveOption[];
  size: Record<LiveDevice, { least: LiveSize[]; first: LiveSize; drawn: LiveSize[] }>;
  y: LiveAxis | null;
  x: LiveAxis | null;
  tap: string;
  /** For the tests and the harness alone: the bundle leaves it out too. */
  example: JsonObject;
}

export interface LivePageFit {
  domains: string[];
  classes?: string[];
  nameWords?: string[];
  /** Only a thing that has every one of these attributes. */
  attributes?: string[];
  outside?: true;
  least?: number;
}

/** One thing a page asks of a home: any of its lines is enough. */
export interface LivePageNeed {
  words: string;
  any?: LivePageFit[];
  rooms?: number;
  energy?: true;
  /** The family book, which HouseLit keeps in Home Assistant. */
  book?: true;
  device?: string;
}

export interface LivePage {
  id: string;
  board: number;
  name: string;
  icon: string;
  line: string;
  wash: [string, string];
  faces: Record<LiveDevice, string[]>;
  needs: LivePageNeed[];
  better: LivePageNeed[];
  fills: string;
  note?: string;
}

const TABLE = liveTiles as unknown as {
  key: "live";
  control: "live";
  idPrefix: string;
  faces: LiveFace[];
  pages: LivePage[];
  outsideWords: string[];
  modern: Record<string, string>;
  slides: LiveSlides;
  starts: { plain: Record<LiveDevice, [number, number]>; instead: Record<string, string | null>; else: Record<string, string>; controls: Record<string, { control: string; size: Record<LiveDevice, [number, number]> }> };
};

/** What a hold and a slide can set on each kind of device (`slide` of a tile),
 * read the same way by the apps (`TileSlides`); how it is written and read is in
 * the table itself. */
export const LIVE_SLIDES: LiveSlides = TABLE.slides;

/** The value of `tileControl`, the key beside it, and how the id of a tile
 * with no single entity starts. */
export const LIVE_CONTROL = TABLE.control;
export const LIVE_KEY = TABLE.key;
export const LIVE_ID_PREFIX = TABLE.idPrefix;
export const LIVE_FACES: readonly LiveFace[] = TABLE.faces;
/** The faces only an iPad page has, a copy of the integration's `pad_faces.json`:
 * the table gives every face a size for the iPhone and the watch. */
export const PAD_FACES: readonly LiveFace[] = padFaces.faces as unknown as LiveFace[];
export const LIVE_PAGES: readonly LivePage[] = TABLE.pages;
export const LIVE_OUTSIDE_WORDS: readonly string[] = TABLE.outsideWords;

const BY_ID = new Map([...LIVE_FACES, ...PAD_FACES].map((face) => [face.id, face]));

export function liveFace(id: string): LiveFace | undefined {
  return BY_ID.get(id);
}

export function livePage(id: string): LivePage | undefined {
  return LIVE_PAGES.find((page) => page.id === id);
}

/** Whether the tile has no single entity (`live.<UUID>`). */
export function isLiveEntityId(entityId: string): boolean {
  return entityId.startsWith(LIVE_ID_PREFIX);
}

// ── an entity ────────────────────────────────────────────────────────────

/** What the rules read of an entity. */
export type LiveEntity = Pick<HassEntityState, "entity_id"> & Partial<Pick<HassEntityState, "state" | "attributes" | "last_changed">>;

function deviceClass(entity: LiveEntity): string {
  const raw = entity.attributes?.device_class;
  return typeof raw === "string" ? raw.trim().toLowerCase() : "";
}

function hasFeatures(entity: LiveEntity, bits: number): boolean {
  const raw = entity.attributes?.supported_features;
  return typeof raw === "number" && (raw & bits) === bits;
}

/** The texts of a list among the attributes; none where there is no list. */
function attributeList(entity: LiveEntity, key: string): string[] {
  const own = entity.attributes?.[key];
  return Array.isArray(own) ? own.filter((one): one is string => typeof one === "string") : [];
}

function hasColorMode(entity: LiveEntity, modes: readonly string[]): boolean {
  const own = entity.attributes?.supported_color_modes;
  return Array.isArray(own) && own.some((mode) => modes.includes(mode as string));
}

function isNumeric(entity: LiveEntity): boolean {
  if (typeof entity.attributes?.unit_of_measurement === "string") return true;
  const state = entity.state?.trim() ?? "";
  return state !== "" && Number.isFinite(Number(state));
}

function plainWords(text: string): string {
  return ` ${text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
}

/** Whether one of the words stands in the text as a word of its own:
 * "washer" is in "Washer Status" and not in "Dishwasher". */
export function liveHasWord(text: string, words: readonly string[]): boolean {
  const plain = plainWords(text);
  return words.some((word) => plain.includes(plainWords(word)));
}

function nameText(entity: LiveEntity): string {
  const name = entity.attributes?.friendly_name;
  return `${typeof name === "string" ? name : ""} ${entity.entity_id}`;
}

function fitHolds(fit: LiveFit, entity: LiveEntity, roles: ReadonlySet<string>): boolean {
  if (fit.none) return isLiveEntityId(entity.entity_id);
  if (!fit.domains?.includes(tileKind(entity.entity_id))) return false;
  if (fit.classes && !fit.classes.includes(deviceClass(entity))) return false;
  if (fit.noClass && deviceClass(entity) !== "") return false;
  if (fit.features !== undefined && !hasFeatures(entity, fit.features)) return false;
  if (fit.numeric && !isNumeric(entity)) return false;
  if (fit.words && !liveHasWord(nameText(entity), fit.words)) return false;
  if (fit.modes && !hasColorMode(entity, fit.modes)) return false;
  if (fit.has !== undefined && entity.attributes?.[fit.has] !== true) return false;
  if (fit.attributes && !fit.attributes.every((key) => entity.attributes !== undefined && key in entity.attributes)) return false;
  if (fit.lists && !Object.entries(fit.lists).every(([key, values]) => attributeList(entity, key).some((one) => values.includes(one)))) return false;
  if (fit.units && !fit.units.includes(entity.attributes?.unit_of_measurement as string)) return false;
  if (fit.group && attributeList(entity, "entity_id").length === 0) return false;
  return !fit.roles || fit.roles.every((role) => roles.has(role));
}

/** Whether the face is for the entity. `found` are the roles something was
 * found for (a switch with a power meter is a plug). */
export function liveFaceFits(face: LiveFace, entity: LiveEntity, found: Iterable<string> = []): boolean {
  const roles = new Set(found);
  return face.fits.some((fit) => fitHolds(fit, entity, roles));
}

/** The face a new tile of the entity starts as; none for a kind that has only
 * faces to pick, and for a tile with no single entity. */
export function liveFirstFace(entity: LiveEntity, found: Iterable<string> = []): LiveFace | undefined {
  const roles = new Set(found);
  return LIVE_FACES.find((face) => face.fits.some((fit) => fit.first === true && fitHolds(fit, entity, roles)));
}

/** The look a new tile of the entity takes in place of this one: the table's
 * `modern` when it fits the entity and every device of the page draws it, else
 * the same (`modern_face` in live_tiles.py). */
export function liveModernFace(face: LiveFace, entity: LiveEntity, off: LiveOff = {}): LiveFace {
  const modern = liveFace(TABLE.modern[face.id] ?? "");
  return modern !== undefined && liveFaceOff(off, modern) === undefined && liveFaceFits(modern, entity) ? modern : face;
}

/** The size of a new plain button. */
export const livePlainSize = (device: LiveDevice): { colSpan: number; rowSpan: number } => ({ colSpan: TABLE.starts.plain[device][0], rowSpan: TABLE.starts.plain[device][1] });

/** What a new tile of the entity starts as: a face, or a plain tile's size with
 * its `tileControl`, none for a plain button (`start_as` in live_tiles.py). */
export function liveStart(entity: LiveEntity, found: readonly string[] = [], off: LiveOff = {}): { face?: LiveFace; control?: string; size?: Record<LiveDevice, [number, number]> } {
  const kind = tileKind(entity.entity_id);
  const first = liveFirstFace(entity, found);
  if (first === undefined) {
    const other = liveFace(TABLE.starts.else[kind] ?? "");
    return other !== undefined && liveFaceFits(other, entity, found) ? { face: other } : TABLE.starts.controls[kind] ?? { size: TABLE.starts.plain };
  }
  const instead = TABLE.starts.instead[first.id];
  if (instead === null) return { size: TABLE.starts.plain };
  const face = instead === undefined ? undefined : liveFace(instead);
  return { face: face !== undefined && liveFaceFits(face, entity, found) ? face : liveModernFace(first, entity, off) };
}

/** Month and day as one number, in the home's own time zone. */
function dayOf(now: Date, timeZone: string | undefined): number {
  try {
    const parts = new Intl.DateTimeFormat("en-US", { month: "numeric", day: "numeric", ...(timeZone === undefined ? {} : { timeZone }) }).formatToParts(now);
    const of = (type: string) => Number(parts.find((part) => part.type === type)?.value);
    return of("month") * 100 + of("day");
  } catch {
    // A zone this browser does not know.
    return (now.getMonth() + 1) * 100 + now.getDate();
  }
}

/** Whether the face is offered today. One that is on a tile stays all year. */
export function liveInSeason(face: LiveFace, timeZone?: string, now = new Date()): boolean {
  if (face.season === undefined) return true;
  const [fromMonth, fromDay, toMonth, toDay] = face.season;
  const day = dayOf(now, timeZone), from = fromMonth * 100 + fromDay, to = toMonth * 100 + toDay;
  // Over New Year the last day stands before the first.
  return from <= to ? day >= from && day <= to : day >= from || day <= to;
}

/** Every face for the entity, its first one in front, whatever the season. */
export function liveFacesFor(entity: LiveEntity, found: Iterable<string> = []): LiveFace[] {
  const roles = new Set(found);
  const first = liveFirstFace(entity, roles);
  const all = LIVE_FACES.filter((face) => liveFaceFits(face, entity, roles));
  return first === undefined ? all : [first, ...all.filter((face) => face !== first)];
}

/** The faces of a tile with no single entity, for Add tile. Those of an iPad
 * page come first: Add tile leaves them out on any other page. */
export function liveFacesWithoutEntity(): LiveFace[] {
  return [...PAD_FACES, ...LIVE_FACES].filter((face) => face.fits.some((fit) => fit.none));
}

// ── how big ──────────────────────────────────────────────────────────────

/** Whether a tile of this size has room for the face; a smaller one is drawn
 * as a button. */
export function liveSizeFits(face: LiveFace, device: LiveDevice, columns: number, rows: number): boolean {
  return face.size[device].least.some(([c, r]) => columns >= c && rows >= r);
}

// ── a tile ───────────────────────────────────────────────────────────────

/** The `live` object as the devices read it. */
export interface LiveRead {
  face?: string;
  with: Record<string, string[]>;
  set: Record<string, unknown>;
}

/** Whether the tile is drawn and used as a live tile. One with no single entity
 * is never anything else, whatever its `tileControl` says. */
export function isLiveTile(tile: WatchPageTile): boolean {
  return tile.tileControl === LIVE_CONTROL || isLiveEntityId(tileEntityId(tile));
}

/** What the tile stores, whether or not this table knows it. A role's value
 * is always a list here. */
export function readLive(tile: WatchPageTile): LiveRead {
  const raw = isJsonObject(tile[LIVE_KEY]) ? tile[LIVE_KEY] : {};
  const picked: Record<string, string[]> = {};
  for (const [role, value] of Object.entries(isJsonObject(raw.with) ? raw.with : {})) {
    const ids = (Array.isArray(value) ? value : [value]).filter((id): id is string => typeof id === "string" && id !== "");
    if (ids.length > 0 || Array.isArray(value)) picked[role] = ids;
  }
  return {
    ...(typeof raw.face === "string" && raw.face !== "" ? { face: raw.face } : {}),
    with: picked,
    set: isJsonObject(raw.set) ? raw.set : {},
  };
}

/** The face the tile is drawn as, or none: not a live tile, a face this table
 * does not know or that is not for its kind of entity, or no first face. A
 * button is drawn then. A stored face goes by the kind alone, so an entity
 * that is offline keeps its tile. */
export function liveTileFace(tile: WatchPageTile, entity?: LiveEntity): LiveFace | undefined {
  if (!isLiveTile(tile)) return undefined;
  const entityId = tileEntityId(tile);
  const named = readLive(tile).face;
  if (named === undefined) return liveFirstFace(entity ?? { entity_id: entityId });
  return liveFace(named)?.fits.some((fit) => (fit.none ? isLiveEntityId(entityId) : fit.domains!.includes(tileKind(entityId)))) ? liveFace(named) : undefined;
}

/** The first board of the later looks: apps from build 7 draw them. */
const LOOKS_FROM = 41;

/** Whether the face is one of the later looks (`looksFor`, version.ts). */
export function liveIsLook(face: LiveFace): boolean {
  return (face.board ?? 0) >= LOOKS_FROM;
}

/** The first board of the tiles for new subjects. */
const SUBJECTS_FROM = 53;

/** Whether the face is one of those (`subjectsFor`, version.ts). They are later
 * looks too: an app that draws them draws all of them. */
export function liveIsSubject(face: LiveFace): boolean {
  return (face.board ?? 0) >= SUBJECTS_FROM;
}

/** What of the live tiles a device of the page does not draw, each with why. */
export interface LiveOff {
  readonly liveOff?: string | undefined;
  readonly looksOff?: string | undefined;
  readonly subjectsOff?: string | undefined;
}

/** Why this face is a plain button on a device of the page; undefined where all
 * of them draw it. */
export function liveFaceOff(off: LiveOff, face: LiveFace): string | undefined {
  return off.liveOff ?? (liveIsLook(face) ? off.looksOff : undefined) ?? (liveIsSubject(face) ? off.subjectsOff : undefined);
}

/** The faces the tile may be drawn as, by its entity id alone: the one it
 * stores, or every first face of its kind, since a cover, a temperature or a TV
 * is told by its device class. A later look is among them only when its words
 * are in the id (a moon) or the kind has no other: else every sensor would get
 * the room a moon needs. */
export function liveTileFaces(tile: WatchPageTile): LiveFace[] {
  if (!isLiveTile(tile) || readLive(tile).face !== undefined) {
    const face = liveTileFace(tile);
    return face === undefined ? [] : [face];
  }
  const entityId = tileEntityId(tile), kind = tileKind(entityId);
  const found = LIVE_FACES.flatMap((face) => face.fits
    .filter((fit) => fit.first === true && fit.domains?.includes(kind) === true && (fit.words === undefined || liveHasWord(entityId, fit.words)))
    .map((fit) => ({ face, named: fit.words !== undefined })));
  const older = found.some(({ face }) => !liveIsLook(face));
  return [...new Set(found.filter(({ face, named }) => named || !older || !liveIsLook(face)).map(({ face }) => face))];
}

// ── roles ────────────────────────────────────────────────────────────────

export function liveRole(face: LiveFace, role: string): LiveRole | undefined {
  return face.with.find((one) => one.role === role);
}

/** The roles that say which thing a tile with no entity is for: which car. The
 * tile's device is theirs, so they are never found by themselves. */
export function liveWhichRoles(face: LiveFace, tile: WatchPageTile): LiveRole[] {
  return isLiveEntityId(tileEntityId(tile)) ? face.with.filter((role) => role.needed === true && role.find.includes("device")) : [];
}

/** Whether a person can pick the entity for the role: its kind is enough when
 * its class says nothing. */
export function liveRoleOffers(role: LiveRole, entity: LiveEntity): boolean {
  if (!role.domains.includes(tileKind(entity.entity_id))) return false;
  const own = deviceClass(entity);
  return !role.classes || own === "" || role.classes.includes(own) || (role.words !== undefined && liveHasWord(nameText(entity), role.words));
}

/** How well the entity fills the role by itself: 0 not at all. */
function roleScore(role: LiveRole, entity: LiveEntity): number {
  if (!(role.own ?? role.domains).includes(tileKind(entity.entity_id))) return 0;
  const word = role.words !== undefined && liveHasWord(nameText(entity), role.words);
  if (role.named && !word) return 0;
  if (role.not !== undefined && liveHasWord(nameText(entity), role.not)) return 0;
  // A thermostat gives a temperature, and an area's weather too: only a sensor
  // is told by its class.
  const classed = role.classes !== undefined && (role.classes.includes(deviceClass(entity)) || !CLASSED.has(tileKind(entity.entity_id)));
  if (!role.classes && !role.words) return 1;
  return (word ? 2 : 0) + (classed ? 1 : 0);
}

/** Whether the entity is of another thing of the same kind than the tile's own:
 * the hot tub's heater is no pool's. */
export function liveIsApart(role: LiveRole, own: LiveEntity | undefined, entity: LiveEntity): boolean {
  if (own === undefined || role.apart === undefined) return false;
  const groups = (one: LiveEntity) => role.apart!.map((words) => liveHasWord(nameText(one), words));
  const mine = groups(own);
  const theirs = groups(entity);
  return mine.includes(true) && theirs.includes(true) && !mine.some((has, i) => has && theirs[i]);
}

/** How many such words the entity has that the tile's own has not: beside a
 * fridge its own sensor comes before the one of its freezer. */
function strays(role: LiveRole, own: LiveEntity | undefined, entity: LiveEntity): number {
  if (own === undefined) return 0;
  return (role.apart ?? []).filter((words) => liveHasWord(nameText(entity), words) && !liveHasWord(nameText(own), words)).length;
}

/** The domains whose entities are told apart by their device class. */
const CLASSED: ReadonlySet<string> = new Set(["sensor", "binary_sensor", "cover", "media_player", "event"]);

/** What fills the role when the person picked nothing: the first place of its
 * `find` that has one, best first; every one there for a role of many. Among
 * equals of a role of one the earlier domain wins: a car's thermostat before a
 * switch. */
export function liveRoleFound(role: LiveRole, places: Partial<Record<LiveFind, readonly LiveEntity[]>>, own?: LiveEntity): string[] {
  for (const place of role.find) {
    if (place === "ask") continue;
    // A group names what is in it: no word and no class is asked of these.
    if (place === "members") {
      const members = own === undefined ? [] : attributeList(own, "entity_id").filter((id) => role.domains.includes(tileKind(id)));
      if (members.length > 0) return role.many ? members : members.slice(0, 1);
      continue;
    }
    const fits = (places[place] ?? [])
      .filter((entity) => !liveIsApart(role, own, entity))
      .map((entity) => ({ id: entity.entity_id, score: roleScore(role, entity), far: strays(role, own, entity), kind: role.many ? 0 : role.domains.indexOf(tileKind(entity.entity_id)), name: nameText(entity) }))
      .filter((one) => one.score > 0)
      .sort((a, b) => b.score - a.score || a.far - b.far || a.kind - b.kind || a.name.localeCompare(b.name) || (a.id < b.id ? -1 : 1));
    if (fits.length > 0) return (role.many ? fits : fits.slice(0, 1)).map((one) => one.id);
  }
  return [];
}

// ── options ──────────────────────────────────────────────────────────────

export function liveOption(face: LiveFace, key: string): LiveOption | undefined {
  return face.set.find((one) => one.key === key);
}

/** The choice of an `auto` option read from the entity (`reads.auto`). */
export function liveChoiceFor(option: LiveOption, entity: LiveEntity): string | undefined {
  let best: { value: string; rank: number } | undefined;
  for (const choice of option.choices ?? []) {
    if (choice.domains && !choice.domains.includes(tileKind(entity.entity_id))) continue;
    if (choice.classes && !choice.classes.includes(deviceClass(entity))) continue;
    if (choice.units && !choice.units.includes(entity.attributes?.unit_of_measurement as string)) continue;
    if (choice.features !== undefined && !hasFeatures(entity, choice.features)) continue;
    if (choice.words && !liveHasWord(nameText(entity), choice.words)) continue;
    const rank = choice.words ? 2 : choice.classes || choice.domains || choice.features !== undefined ? 1 : 0;
    if (best === undefined || rank > best.rank) best = { value: choice.value, rank };
  }
  return best?.value ?? option.choices?.[0]?.value;
}

/** A stored value as the devices read it; undefined for one that is no value
 * of the option. */
export function liveOptionAccepts(option: LiveOption, value: unknown): LiveValue | undefined {
  const values = option.choices?.map((choice) => choice.value) ?? [];
  switch (option.kind) {
    case "choice":
      return typeof value === "string" && values.includes(value) ? value : undefined;
    case "switch":
      return typeof value === "boolean" ? value : undefined;
    case "number":
      if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
      // "-0", on the way to -0.5, is 0.
      return Math.min(option.max ?? Infinity, Math.max(option.min ?? -Infinity, value)) + 0;
    case "area":
    case "page":
    // An id the book has no more stays: the tile then shows nobody. Read as
    // none it would show everybody.
    case "book":
    case "folder":
      return typeof value === "string" && value !== "" ? value : undefined;
    case "text":
      return typeof value === "string" ? value.trim().slice(0, option.max) : undefined;
    case "date":
      return typeof value === "string" && isLiveDate(value) ? value : undefined;
    default: {
      if (!Array.isArray(value)) return undefined;
      const list = [...new Set(value.filter((one): one is string => typeof one === "string" && one !== ""))];
      const kept = option.kind === "several" ? list.filter((one) => values.includes(one))
        : option.kind === "marks" ? list.filter((one) => liveMark(one) !== undefined) : list;
      return option.max === undefined ? kept : kept.slice(0, option.max);
    }
  }
}

/** Things whose temperature is no room's: 37 degrees in a fridge are not "Cold".
 * The app has the same words (`LiveTempRoom.things`). */
const THING_WORDS = [
  "fridge", "refrigerator", "freezer", "oven", "plug", "outlet", "phone", "watch", "tablet", "cpu", "processor", "chip", "device", "battery", "water", "boiler", "washer",
  "dryer", "dishwasher", "printer", "server", "router", "disk", "target", "setpoint", "dew", "feels", "underfloor", "supply", "return", "max", "min", "highest", "lowest",
  "stove", "kettle", "grill", "smoker", "meat", "probe", "pool", "spa", "hot tub", "aquarium", "tank", "car", "engine", "motor", "coolant", "tire", "charger", "inverter", "gpu", "nas",
  "compressor", "sauna", "soil",
];

/** Whether a temperature is of a thing and not of a room, by its name. */
export function liveIsThing(entity: LiveEntity): boolean {
  return liveHasWord(nameText(entity), THING_WORDS);
}

/** The roles that say what a tile with no entity is about: what the price tile
 * starts, whose pills the lids are. */
const ABOUT = ["start", "taken"];
function liveAbout(face: LiveFace, tile: WatchPageTile, of?: (role: string) => readonly LiveEntity[]): LiveEntity | undefined {
  const role = isLiveEntityId(tileEntityId(tile)) ? ABOUT.find((name) => liveRole(face, name) !== undefined) : undefined;
  if (role === undefined) return undefined;
  const id = readLive(tile).with[role]?.[0];
  return of?.(role)[0] ?? (id === undefined ? undefined : { entity_id: id });
}

/** The option's value on the tile: the stored one, else the default, and for
 * an `auto` one what the entity says. A tile with no entity is told by the one
 * it is about (`of`, what fills a role), where a choice goes by it: the washer
 * the price tile starts. Undefined: nothing says. */
export function liveOptionValue(face: LiveFace, tile: WatchPageTile, key: string, entity?: LiveEntity, of?: (role: string) => readonly LiveEntity[]): LiveValue | undefined {
  const option = liveOption(face, key);
  if (option === undefined) return undefined;
  const stored = liveOptionAccepts(option, readLive(tile).set[key]);
  if (stored !== undefined) return stored;
  if (option.auto && option.kind === "choice") {
    const own = entity ?? liveAbout(face, tile, of) ?? { entity_id: tileEntityId(tile) };
    const said = liveChoiceFor(option, own);
    // A fridge, an oven or a car is no room: a plain line until the person says
    // what it measures.
    return face.id === "sensor" && key === "type" && said === "temp" && liveIsThing(own) ? "other" : said;
  }
  return option.default ?? undefined;
}

/** Whether the option shows beside the others now (`when`, `unless`). */
export function liveOptionShows(face: LiveFace, tile: WatchPageTile, option: LiveOption, entity?: LiveEntity): boolean {
  return Object.entries(option.when ?? {}).every(([key, value]) => liveOptionValue(face, tile, key, entity) === value)
    && !Object.entries(option.unless ?? {}).some(([key, values]) => values.includes(String(liveOptionValue(face, tile, key, entity))));
}

/** Whether the text is a day there is, as YYYY-MM-DD. */
export function isLiveDate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const day = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(day.getTime()) && day.toISOString().slice(0, 10) === text;
}

/** A mark, written name=number: "Sit=29". */
export function liveMark(text: string): { name: string; value: number } | undefined {
  const at = text.lastIndexOf("=");
  const name = text.slice(0, at).trim();
  const digits = text.slice(at + 1).trim();
  const value = Number(digits);
  return at > 0 && name !== "" && digits !== "" && Number.isFinite(value) ? { name, value } : undefined;
}

// ── setters ──────────────────────────────────────────────────────────────

/** The tile with one key of `live` set, or removed for undefined, and an empty
 * `live` removed with it. Every key it does not know stays. */
function changeLive(tile: WatchPageTile, key: string, value: unknown): WatchPageTile {
  const live = withOptional(isJsonObject(tile[LIVE_KEY]) ? tile[LIVE_KEY] : {}, key, value);
  return withOptional(tile, LIVE_KEY, Object.keys(live).length === 0 ? undefined : live);
}

/** The same for one key of its `with` or `set`. */
function changePart(tile: WatchPageTile, part: "with" | "set", key: string, value: unknown): WatchPageTile {
  const live = isJsonObject(tile[LIVE_KEY]) ? tile[LIVE_KEY] : {};
  const next = withOptional(isJsonObject(live[part]) ? live[part] : {}, key, value);
  return changeLive(tile, part, Object.keys(next).length === 0 ? undefined : next);
}

/** Makes the tile a live tile with this face. The entity's own first face is
 * left out of the JSON, unless only a found role makes it the first; roles and options stay, as a face passes over those
 * it does not know. A face that is not for the entity changes nothing. */
/** When a count starts again is part of which count it is. Looks start with
 * different answers, so what the look before did by itself is written out. */
function keepsCounting(tile: WatchPageTile, own: LiveEntity, face: LiveFace): WatchPageTile {
  const live = readLive(tile), before = live.face === undefined ? liveFirstFace(own) : liveFace(live.face);
  const was = before && liveOption(before, "every"), next = liveOption(face, "every");
  if (!was || !next || live.set.every !== undefined || was.default === next.default || typeof was.default !== "string") return tile;
  return next.choices?.some((one) => one.value === was.default) ? changePart(tile, "set", "every", was.default) : tile;
}

export function setLiveFace(document: WatchPagesDocument, pageId: string, tileId: string, faceId: string, entity?: LiveEntity, found: Iterable<string> = []): WatchPagesDocument {
  const roles = [...found];
  return editTile(document, pageId, tileId, (tile) => {
    const face = liveFace(faceId);
    const own = entity ?? { entity_id: tileEntityId(tile) };
    if (face === undefined || !liveFaceFits(face, own, roles)) return tile;
    const written = liveFirstFace(own) === face ? undefined : faceId;
    return changeLive(withKey(keepsCounting(tile, own, face), "tileControl", LIVE_CONTROL), "face", written);
  });
}

/** What fills a role: a list for one of many, the first for the others. An
 * empty list on a role of many is written, since it means none; null puts the
 * role back to what is found by itself. */
export function setLiveRole(document: WatchPagesDocument, pageId: string, tileId: string, role: LiveRole, entityIds: readonly string[] | null): WatchPagesDocument {
  return editTile(document, pageId, tileId, (tile) => {
    const ids = [...new Set((entityIds ?? []).filter((id) => role.domains.includes(tileKind(id))))];
    const value = entityIds === null ? undefined : role.many ? ids : ids[0];
    return changePart(tile, "with", role.role, value);
  });
}

/** An option's value; null, the default and a value that is none remove it. */
export function setLiveOption(document: WatchPagesDocument, pageId: string, tileId: string, option: LiveOption, value: LiveValue | null): WatchPagesDocument {
  return editTile(document, pageId, tileId, (tile) => {
    const taken = value === null ? undefined : liveOptionAccepts(option, value);
    const written = taken === undefined || sameValue(taken, option.default) ? undefined : taken;
    return changePart(tile, "set", option.key, written);
  });
}

/** The tile without the person's own pages it opens that `gone` says are not
 * there: its tap does what its face does by itself. The very tile when it has
 * none. The integration does the same (`live_tiles.drop_page`). */
export function liveWithoutPages(tile: WatchPageTile, gone: (pageId: string) => boolean): WatchPageTile {
  const live = readLive(tile);
  const face = live.face === undefined ? undefined : liveFace(live.face);
  let out = tile;
  for (const option of face?.set ?? []) {
    const page = option.kind === "page" ? live.set[option.key] : undefined;
    if (typeof page !== "string" || page === "" || !gone(page)) continue;
    for (const key of [option.key, ...Object.keys(option.when ?? {})]) out = changePart(out, "set", key, undefined);
  }
  return out;
}

/** The options that hold a password, of any face: a tile may still hold one of
 * the look it had before. */
const SECRET_KEYS: ReadonlySet<string> = new Set(LIVE_FACES.flatMap((face) => face.set.filter((option) => option.secret).map((option) => option.key)));

/** What only this home knows: who of the family book, and a folder of its
 * pictures. */
const HOME_KEYS: readonly string[] = [...LIVE_BOOK_KEYS, "folder"];

/** The tile without a password typed on it, without who of the family book it
 * is about and without its folder of pictures, for a page that leaves the home: shared, exported or sent to the
 * gallery. The very tile when it has none. The
 * integration does the same (`live_tiles.strip_secrets`). */
export function liveWithoutSecrets(tile: WatchPageTile): WatchPageTile {
  let out = tile;
  const live = readLive(tile);
  // Another face may have words under such a key ("Who it calls").
  const words = new Set((live.face === undefined ? undefined : liveFace(live.face))?.set.filter((option) => option.kind !== "book" && option.kind !== "folder").map((option) => option.key));
  const isPrivate = (key: string) => SECRET_KEYS.has(key) || (HOME_KEYS.includes(key) && !words.has(key));
  for (const key of Object.keys(live.set)) if (isPrivate(key)) out = changePart(out, "set", key, undefined);
  return out;
}

/** Which live tile it is, of what it stores: its room or its car. Undefined for
 * a face this table does not know, whose parts say nothing here. */
function whichOf(tile: WatchPageTile): { with: ReadonlySet<string>; set: ReadonlySet<string> } | undefined {
  const face = liveTileFace(tile);
  return face === undefined ? undefined : {
    with: new Set(liveWhichRoles(face, tile).map((role) => role.role)),
    set: new Set(face.set.filter((option) => option.needed === true).map((option) => option.key)),
  };
}

/** Whether a person changed anything of the live tile, so there is something
 * for `resetLive` to take back. */
export function liveChanged(tile: WatchPageTile): boolean {
  const live = readLive(tile);
  const which = whichOf(tile);
  return which !== undefined && (Object.keys(live.with).some((role) => !which.with.has(role)) || Object.keys(live.set).some((key) => !which.set.has(key)));
}

/** The tile's live tile as it is by itself: the devices picked for it and its
 * options go, and which live tile it is stays, with the room or the car it is
 * for. */
export function resetLive(document: WatchPagesDocument, pageId: string, tileId: string): WatchPagesDocument {
  return editTile(document, pageId, tileId, (tile) => {
    const which = whichOf(tile);
    if (which === undefined) return tile;
    let next = tile;
    for (const part of ["with", "set"] as const) {
      const live = next[LIVE_KEY];
      const held = isJsonObject(live) && isJsonObject(live[part]) ? live[part] : {};
      const kept = Object.fromEntries(Object.entries(held).filter(([key]) => which[part].has(key)));
      next = changeLive(next, part, Object.keys(kept).length === 0 ? undefined : kept);
    }
    return sameValue(next[LIVE_KEY], tile[LIVE_KEY]) ? tile : next;
  });
}

// ── the pages ────────────────────────────────────────────────────────────

/** What the rules read of a home. */
export interface LiveHome {
  entities: readonly (LiveEntity & { area_name?: string })[];
  /** Areas with a light in them. */
  rooms: number;
  /** Whether Home Assistant's Energy settings have a source. */
  energy: boolean;
  /** Whether Home Assistant keeps the family book. */
  book?: boolean;
  /** The kinds of device found: `car`, `appliance`. */
  devices: readonly string[];
}

function pageFitHolds(fit: LivePageFit, home: LiveHome): boolean {
  const count = home.entities.filter((entity) =>
    fit.domains.includes(tileKind(entity.entity_id)) &&
    (!fit.classes || fit.classes.includes(deviceClass(entity))) &&
    (!fit.nameWords || liveHasWord(nameText(entity), fit.nameWords)) &&
    (fit.attributes ?? []).every((name) => entity.attributes?.[name] !== undefined) &&
    (!fit.outside || (entity.area_name !== undefined && liveHasWord(entity.area_name, LIVE_OUTSIDE_WORDS)))).length;
  return count >= (fit.least ?? 1);
}

/** Whether the home has what one line asks. */
export function liveNeedHolds(need: LivePageNeed, home: LiveHome): boolean {
  if (need.rooms !== undefined) return home.rooms >= need.rooms;
  if (need.energy) return home.energy;
  if (need.book) return home.book === true;
  if (need.device !== undefined) return home.devices.includes(need.device);
  return (need.any ?? []).some((fit) => pageFitHolds(fit, home));
}

/** The words of what the home lacks for the page; empty when it can be
 * offered. */
export function livePageMissing(page: LivePage, home: LiveHome): string[] {
  return page.needs.filter((need) => !liveNeedHolds(need, home)).map((need) => need.words);
}
