// The home's map as the panel reads, draws and edits it, without any
// drawing: the document's types, the checks a save must pass, where things
// are on the plan, what each pin's entity is doing, and the edits the Home
// map page makes.
//
// The document is the contract of app repo docs/home_map_plan_2026-10.md
// ("Contract"), kept by the integration (`home_map_store.py`) and read by the
// iPhone and the watch too. Units are meters; the plan is seen from above, x
// to the right, y down the screen, z up. The checks here are the store's
// (`check_document`), so the page can say what is wrong before a save is
// refused; the store checks again and has the last word. The shared fixture
// (`tests/fixtures/home_map/basic.json`, a byte copy of the app's) pins the
// shape.
//
// Every edit is a plain value (`HomeMapEdit`) applied to a document
// (`applyHomeMapEdit`), so a save refused `conflict` can put the same edit
// on the map Home Assistant holds now and save again (`save.ts`). The map
// editor's own edits are in `edit-ops.ts`.
//
// The editor's keys (the home style, a room's finish and its floor and wall
// colours, a hidden object, an
// object's furniture piece and its fabric and wood colours, the device a thing
// holds (`device`, once `light`), an opening's style, a pin's name, icon, reading, glow, glow colour, glow
// spill, tap and page) are all optional, and a default is never stored: the key is left
// out, so a map written before them reads the same. A floor's `place`, how
// it sits over the base floor in the iPhone's stacked 3D, is the iPhone's:
// the panel checks it and keeps it through every edit, and never draws or
// changes it.
//
// Beside the map, never in it, Home Assistant keeps each room as the iPhone
// scanned it (`HomeMapScan`, read by `readHomeMapScans`), which Shape draws
// over the plan and puts a room back to.

/** A point on the plan: x, y. */
export type HomePoint = [number, number];

export interface HomeMapWall {
  a: HomePoint;
  b: HomePoint;
  /** Thickness. */
  t: number;
}

export type HomeMapOpeningKind = "door" | "window" | "opening";

/** How a door or window opens: `double`, a door of two leaves meeting in
 * the middle, each with its swing; `sliding`, a door or window of two offset
 * panes with no swing. Absent is a plain hinged door or plain window. */
export type HomeMapOpeningStyle = "sliding" | "double";

export interface HomeMapOpening {
  kind: HomeMapOpeningKind;
  /** Never on an `opening`; `double` never on a window. */
  style?: HomeMapOpeningStyle;
  a: HomePoint;
  b: HomePoint;
  /** Bottom and top. */
  z0: number;
  z1: number;
}

/** Which way a flight of stairs goes (`HomeMapObject.goes`). */
export type HomeMapStairsWay = "up" | "down";

export const HOME_MAP_STAIRS_WAYS: readonly HomeMapStairsWay[] = ["up", "down"];

export interface HomeMapObject {
  /** The RoomPlan category in lower camel case (`sofa`, `television`). A
   * kind nothing knows is drawn as a plain box. */
  kind: string;
  /** The furniture catalog piece its 3D look draws (`bedDouble`), a name in
   * lower camel case never checked against the catalog, so a newer
   * catalog's pieces survive. Absent, the look picks one by `kind`
   * (`furniture.ts`). */
  model?: string;
  /** The colour of its 3D model's fabric parts, `#RRGGBB` in either case
   * (the panel writes upper case). Absent, the model's own colour. Kept on
   * any object, whatever its kind or model. */
  fabric?: string;
  /** The colour of its 3D model's wood parts, as `fabric` is. */
  wood?: string;
  /** The `id` of a pin of the same floor that this thing holds: the device
   * it is or carries (a lamp's light, a TV's media player), any entity.
   * Checked as shaped like a pin id only, never that the pin is there. A
   * reader ignores one that names no pin of the floor or a pin an earlier
   * thing of the floor already holds (`homeMapThingOfPin`, `edit-ops.ts`).
   * Never empty. */
  device?: string;
  /** The old spelling of `device`, from when only a lamp held a light: read
   * (`homeMapHeldIdOf`), never written. The check turns it into `device`
   * (`device` winning when both are sent), as the store does, and
   * `orderedObject` writes it as `device`. */
  light?: string;
  /** Its centre on the plan. */
  c: HomePoint;
  /** Width, depth, height. */
  size: [number, number, number];
  /** The turn around z, in degrees. */
  turn: number;
  /** How far its bottom stands above the floor, in meters, 0 to 100: a TV
   * on the wall, a lamp on a table. Absent on the floor; 0 is never kept. */
  lift?: number;
  /** Which way a flight of stairs goes from this floor: `up`, rising from
   * its front to its back, or `down`, its front at this floor and its steps
   * going down to its back. Absent, the map picks (`homeMapStairsGoDown`,
   * `furniture-rules.ts`). Kept on any object; only `stairs` read it. */
  goes?: HomeMapStairsWay;
  /** Drawn nowhere, but kept so an editor can show it again. Only ever
   * true; shown is the key left out. */
  hidden?: true;
}

/** What a room's floor is laid with. Absent: picked from the room's name
 * and furniture (`homeFloorKind`). */
export type HomeMapFinish = "wood" | "tile" | "stone" | "carpet" | "plain";

export interface HomeMapRoom {
  id: string;
  name?: string;
  /** The Home Assistant area it is. */
  areaId?: string;
  /** The page a tap on the room opens on the watch. */
  pageId?: string;
  finish?: HomeMapFinish;
  /** Its floor's colour, `#RRGGBB` in either case (the panel writes upper
   * case), in the plan, night, warm and clay looks and in 3D. Absent, the
   * finish's own colour. */
  floorColor?: string;
  /** Its walls' face colour, as `floorColor` is. Absent, the look's own. */
  wallColor?: string;
  outline: HomePoint[];
  height: number;
  walls: HomeMapWall[];
  openings: HomeMapOpening[];
  objects: HomeMapObject[];
}

/** A pin's icon in place of the one its entity's domain and device class
 * pick. */
export type HomeMapPinIcon =
  | "bulb" | "lamp" | "ceiling" | "strip" | "plug" | "fan" | "tv" | "speaker"
  | "thermostat" | "sensor" | "motion" | "door" | "lock" | "camera" | "blinds" | "vacuum";

/** What a pin's pill shows in place of its reading: its name, or no pill. */
export type HomeMapPinReading = "none" | "name";

/** What a tap on a pin does in place of the tile's own tap: turn it on or
 * off, open its details, open the page `pageId`, or nothing. */
export type HomeMapPinTap = "toggle" | "details" | "page" | "none";

export interface HomeMapPin {
  id: string;
  entityId: string;
  /** A room of the same floor. */
  roomId?: string;
  /** x, y, z. */
  at: [number, number, number];
  /** The name shown on the map, 1 to 100 characters; absent is the
   * entity's own. */
  name?: string;
  icon?: HomeMapPinIcon;
  reading?: HomeMapPinReading;
  /** A light's pool of light, its radius in meters, 0.2 to 10. */
  glow?: number;
  /** `warm` or `#RRGGBB` in either case; absent follows the light. */
  glowColor?: string;
  /** The pool of light spreads past the walls into the next rooms. Only
   * ever true; absent, the pin's room's walls stop it (a pin in no room is
   * never stopped). */
  glowSpill?: true;
  tap?: HomeMapPinTap;
  /** Only with `tap` page, which needs it. */
  pageId?: string;
}

/** A Home map tile's look: the floor from above (`plan`, `dots`) or as a
 * small model (the rest). */
export type HomeMapLook = "plan" | "night" | "warm" | "lines" | "clay" | "blueprint" | "dots";

/** Which devices a Home map tile draws. */
export type HomeMapDevicesShown = "lights" | "all" | "none";

/** The home style: what every Home map tile starts with when the tile has
 * no key of its own. Each key only when it differs from its default
 * (`HOME_MAP_STYLE_DEFAULTS`). */
export interface HomeMapStyle {
  look?: HomeMapLook;
  /** Whole degrees, -180 to 180. */
  turn?: number;
  names?: boolean;
  devices?: HomeMapDevicesShown;
  furniture?: boolean;
  glow?: boolean;
}

/** What the whole home is made of in the realistic 3D look (`look/style.ts`),
 * edited on the iPhone and here (`home-decor.ts`). A newer app's style, floor
 * or key is kept as it came: the look reads one it does not know as absent. */
export interface HomeMapDecor {
  /** One of `HOME_MAP_DECOR_STYLES`, or a newer app's. Absent, cozy. */
  style?: HomeMapDecorStyle | (string & {});
  /** Colours are `#RRGGBB`; each key absent, the style's own. */
  walls?: string;
  floor?: HomeMapDecorFloor | (string & {});
  floorColor?: string;
  fabric?: string;
}
export const HOME_MAP_DECOR_STYLES = ["cozy", "oak", "light", "dark"] as const;
export type HomeMapDecorStyle = (typeof HOME_MAP_DECOR_STYLES)[number];
export const HOME_MAP_DECOR_FLOORS = ["carpet", "boards", "herringbone"] as const;
export type HomeMapDecorFloor = (typeof HOME_MAP_DECOR_FLOORS)[number];

/** The home style's defaults, never stored. */
export const HOME_MAP_STYLE_DEFAULTS: Readonly<Required<HomeMapStyle>> = {
  look: "plan",
  turn: -28,
  names: true,
  devices: "lights",
  furniture: true,
  glow: true,
};

export const HOME_MAP_LOOKS: readonly HomeMapLook[] = ["plan", "night", "warm", "lines", "clay", "blueprint", "dots"];
export const HOME_MAP_DEVICES_SHOWN: readonly HomeMapDevicesShown[] = ["lights", "all", "none"];
export const HOME_MAP_FINISHES: readonly HomeMapFinish[] = ["wood", "tile", "stone", "carpet", "plain"];
export const HOME_MAP_OPENING_STYLES: readonly HomeMapOpeningStyle[] = ["sliding", "double"];
export const HOME_MAP_PIN_ICONS: readonly HomeMapPinIcon[] = [
  "bulb", "lamp", "ceiling", "strip", "plug", "fan", "tv", "speaker",
  "thermostat", "sensor", "motion", "door", "lock", "camera", "blinds", "vacuum",
];
export const HOME_MAP_PIN_READINGS: readonly HomeMapPinReading[] = ["none", "name"];
export const HOME_MAP_PIN_TAPS: readonly HomeMapPinTap[] = ["toggle", "details", "page", "none"];
/** A light's pool of light, in meters. */
export const HOME_MAP_GLOW_LOW = 0.2;
export const HOME_MAP_GLOW_HIGH = 10;

/** How a floor sits over the base floor (the lowest `story`, the first of
 * them on a tie), whose plan is the house's frame: a point of the floor's
 * plan is turned round its 0, 0 by `turn` degrees, the same sense as an
 * object's `turn`, then moved by `x` and `y` meters. The iPhone writes and
 * draws it; the panel only keeps it. */
export interface HomeMapFloorPlace {
  /** -500 to 500. */
  x: number;
  /** -500 to 500. */
  y: number;
  /** Degrees, -360 to 360. */
  turn: number;
}

export interface HomeMapFloor {
  id: string;
  name: string;
  story: number;
  /** Left out for a floor centred over the base floor, and on the base
   * floor itself. */
  place?: HomeMapFloorPlace;
  rooms: HomeMapRoom[];
  pins: HomeMapPin[];
}

export interface HomeMapDocument {
  v: 1;
  /** Left out when empty. */
  style?: HomeMapStyle;
  /** Left out when empty. */
  decor?: HomeMapDecor;
  /** Where north is on the base floor's plan, in whole degrees clockwise from
   * the top of the plan, 1 to 359. Left out for the top of the plan. */
  north?: number;
  floors: HomeMapFloor[];
}

/** What `home_map/get` answers: the map, null before the first save, and
 * its rev, 0 before the first save. */
export interface HomeMapRead {
  doc: HomeMapDocument | null;
  rev: number;
}

// ── the checks ───────────────────────────────────────────────────────────

export const HOME_MAP_VERSION = 1;
export const HOME_MAP_MAX_BYTES = 256 * 1024;
export const HOME_MAP_MAX_FLOORS = 8;
export const HOME_MAP_MAX_ROOMS = 40;
export const HOME_MAP_MAX_PINS = 400;
// Per room, as the store keeps them.
const MAX_OUTLINE_POINTS = 256;
const MAX_WALLS = 256;
const MAX_OPENINGS = 128;
const MAX_OBJECTS = 256;
export const HOME_MAP_MAX_NAME = 100;
const MAX_COORDINATE = 10_000;
/** A floor's place: meters either way, degrees either way. */
const FLOOR_PLACE_SHIFT = 500;
const FLOOR_PLACE_TURN = 360;
const OPENING_KINDS: readonly HomeMapOpeningKind[] = ["door", "window", "opening"];

const UUID_RE = /^[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12}$/;
const ENTITY_ID_RE = /^[a-z0-9_]+\.[a-z0-9_]+$/;
const AREA_ID_RE = /^[A-Za-z0-9_-]{1,255}$/;
const OBJECT_KIND_RE = /^[a-z][A-Za-z0-9]{0,39}$/;
/** A furniture catalog piece's id, shaped as a kind is. */
const OBJECT_MODEL_RE = OBJECT_KIND_RE;
const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

/** Whether a value is a pin's glow colour: `warm`, or `#RRGGBB` in either
 * case. */
export function isHomeMapGlowColor(value: unknown): value is string {
  return value === "warm" || (typeof value === "string" && HEX_COLOR_RE.test(value));
}

/** Whether a value is an object's fabric or wood colour, or a room's floor
 * or wall colour: `#RRGGBB` in either case. */
export function isHomeMapPartColor(value: unknown): value is string {
  return typeof value === "string" && HEX_COLOR_RE.test(value);
}

/** Whether a value is shaped like a furniture catalog piece's id, as an
 * object's `model` must be. */
export function isHomeMapModelName(value: unknown): value is string {
  return typeof value === "string" && OBJECT_MODEL_RE.test(value);
}

/** Whether a value is shaped like a UUID, in either case. */
export function isHomeMapId(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

/** Whether a value is shaped like an entity id, as the store reads one. */
export function isHomeMapEntityId(value: unknown): value is string {
  return typeof value === "string" && ENTITY_ID_RE.test(value);
}

/** Whether a value is shaped like a Home Assistant area id. */
export function isHomeMapAreaId(value: unknown): value is string {
  return typeof value === "string" && AREA_ID_RE.test(value);
}

/** How many characters a name has as the store counts them: by code point,
 * as Python's `len` does, so an emoji is one character, not the two UTF-16
 * units `String.length` counts. */
export function homeMapNameLength(name: string): number {
  let count = 0;
  for (const _ of name) count += 1;
  return count;
}

/** A name as the map keeps it: trimmed and cut to at most `most` characters
 * by code point, so a cut never splits an emoji in half and the store,
 * counting the same way, never refuses it. */
export function homeMapTrimName(name: string, most = HOME_MAP_MAX_NAME): string {
  const trimmed = name.trim();
  if (trimmed.length <= most) return trimmed;
  return Array.from(trimmed).slice(0, most).join("").trimEnd();
}

/**
 * Why a map cannot be saved: `invalid` with where it leaves the contract,
 * or `too_large`. `message` is in the store's own words, with the path to
 * the key (`doc.floors[0].rooms[2].name is at most 100 characters`), for
 * the browser console, so a bug can be traced; `text` is the same in plain
 * words that name the thing by its name, for the page.
 */
export type HomeMapCheck = { ok: true; doc: HomeMapDocument } | { ok: false; code: "invalid" | "too_large"; message: string; text: string };

/** What kind of refusal a check made, which picks the plain words: a name
 * too long, a name left empty, a list holding too many, or anything else
 * (`shape`), which only a bug would send. */
export type HomeMapProblem = "long" | "empty" | "many" | "shape";

class CheckError extends Error {
  /** `text` is set when the plain words are known where it is thrown. */
  constructor(
    readonly code: "invalid" | "too_large",
    message: string,
    readonly path = "doc",
    readonly problem: HomeMapProblem = "shape",
    readonly text?: string,
  ) {
    super(message);
  }
}

function fail(path: string, what: string, problem: HomeMapProblem = "shape"): never {
  throw new CheckError("invalid", `${path} ${what}`, path, problem);
}

type Raw = Record<string, unknown>;

function object(raw: unknown, path: string, required: readonly string[], optional: readonly string[] = []): Raw {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) fail(path, "must be an object");
  const o = raw as Raw;
  for (const key of required) if (!Object.hasOwn(o, key)) fail(`${path}.${key}`, "is missing");
  const known = new Set([...required, ...optional]);
  const unknown = Object.keys(o).filter((k) => !known.has(k)).sort();
  if (unknown.length > 0) fail(`${path}.${unknown[0]}`, "is not a key the home map has");
  return o;
}

function list(raw: unknown, path: string, most: number, least = 0): unknown[] {
  if (!Array.isArray(raw)) fail(path, "must be a list");
  if (raw.length > most) fail(path, `holds at most ${most}`, "many");
  if (raw.length < least) fail(path, `needs at least ${least}`);
  return raw;
}

/** A number kept to 2 decimals (1 cm), minus zero as zero. */
export function homeMapRound(value: number): number {
  const out = Math.round(value * 100) / 100;
  return out === 0 ? 0 : out;
}

function number(raw: unknown, path: string, low = -MAX_COORDINATE, high = MAX_COORDINATE): number {
  if (typeof raw !== "number") fail(path, "must be a number");
  if (!Number.isFinite(raw)) fail(path, "must be a finite number");
  const value = homeMapRound(raw);
  if (value < low || value > high) fail(path, `must be between ${low} and ${high}`);
  return value;
}

function point<N extends 2 | 3>(raw: unknown, path: string, size: N): N extends 2 ? HomePoint : [number, number, number] {
  if (!Array.isArray(raw) || raw.length !== size) fail(path, `must be a list of ${size} numbers`);
  return raw.map((v, i) => number(v, `${path}[${i}]`)) as N extends 2 ? HomePoint : [number, number, number];
}

function text(raw: unknown, path: string): string {
  if (typeof raw !== "string") fail(path, "must be text");
  // By code point, as the store counts (`_text`), so an emoji is one.
  if (homeMapNameLength(raw) > HOME_MAP_MAX_NAME) fail(path, `is at most ${HOME_MAP_MAX_NAME} characters`, "long");
  return raw;
}

function uuid(raw: unknown, path: string): string {
  if (!isHomeMapId(raw)) fail(path, "must be a UUID");
  return raw;
}

/** `a, b or c`, as the messages name a key's choices. */
function words(choices: readonly string[]): string {
  return `${choices.slice(0, -1).join(", ")} or ${choices[choices.length - 1]}`;
}

function oneOf<T extends string>(raw: unknown, path: string, choices: readonly T[]): T {
  if (typeof raw !== "string" || !choices.includes(raw as T)) fail(path, `must be ${words(choices)}`);
  return raw as T;
}

function bool(raw: unknown, path: string): boolean {
  if (typeof raw !== "boolean") fail(path, "must be true or false");
  return raw;
}

/** A floor's place: exactly `x`, `y` and `turn`, in that order, rounded as
 * the map's other numbers. */
function checkFloorPlace(raw: unknown, path: string): HomeMapFloorPlace {
  const place = object(raw, path, ["x", "y", "turn"]);
  return {
    x: number(place.x, `${path}.x`, -FLOOR_PLACE_SHIFT, FLOOR_PLACE_SHIFT),
    y: number(place.y, `${path}.y`, -FLOOR_PLACE_SHIFT, FLOOR_PLACE_SHIFT),
    turn: number(place.turn, `${path}.turn`, -FLOOR_PLACE_TURN, FLOOR_PLACE_TURN),
  };
}

/** The home style with its defaults dropped, in the contract's order. */
function checkStyle(raw: unknown): HomeMapStyle {
  const style = object(raw, "doc.style", [], Object.keys(HOME_MAP_STYLE_DEFAULTS));
  const out: HomeMapStyle = {};
  if (Object.hasOwn(style, "look")) out.look = oneOf(style.look, "doc.style.look", HOME_MAP_LOOKS);
  if (Object.hasOwn(style, "turn")) {
    const turn = style.turn;
    const whole = typeof turn === "number" && Number.isFinite(turn) ? Math.round(turn) : NaN;
    if (!(whole >= -180 && whole <= 180)) fail("doc.style.turn", "must be a whole number between -180 and 180");
    out.turn = whole === 0 ? 0 : whole;
  }
  if (Object.hasOwn(style, "names")) out.names = bool(style.names, "doc.style.names");
  if (Object.hasOwn(style, "devices")) out.devices = oneOf(style.devices, "doc.style.devices", HOME_MAP_DEVICES_SHOWN);
  if (Object.hasOwn(style, "furniture")) out.furniture = bool(style.furniture, "doc.style.furniture");
  if (Object.hasOwn(style, "glow")) out.glow = bool(style.glow, "doc.style.glow");
  for (const key of Object.keys(out) as (keyof HomeMapStyle)[]) if (out[key] === HOME_MAP_STYLE_DEFAULTS[key]) delete out[key];
  return out;
}

/** The most a newer app's decor may hold: keys beside the known ones,
 * characters in a word of it, and a number of it. */
const MAX_DECOR_EXTRAS = 24;
const MAX_DECOR_WORD = 64;
const MAX_DECOR_NUMBER = 1e9;

/** What the home is made of, its default style dropped, in the contract's
 * order. A style, a floor or a key only a newer app knows is kept: those are
 * looks, and refusing one would keep the whole map from being read. */
function checkDecor(raw: unknown): HomeMapDecor {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) fail("doc.decor", "must be an object");
  const decor = raw as Raw;
  const word = (value: unknown): value is string => typeof value === "string" && value !== "" && [...value].length <= MAX_DECOR_WORD;
  const out: Raw = {};
  for (const key of ["style", "walls", "floor", "floorColor", "fabric"]) {
    if (!Object.hasOwn(decor, key)) continue;
    const value = decor[key];
    if (key === "style" || key === "floor") {
      if (!word(value)) fail(`doc.decor.${key}`, "must be a short word");
      if (key === "style" && value === "cozy") continue;
    } else if (!isHomeMapPartColor(value)) fail(`doc.decor.${key}`, "must be a colour like #8E8E93");
    out[key] = value;
  }
  const extras = Object.keys(decor).filter((key) => !["style", "walls", "floor", "floorColor", "fabric"].includes(key)).sort();
  if (extras.length > MAX_DECOR_EXTRAS) fail("doc.decor", "has too many keys");
  for (const key of extras) {
    const value = decor[key];
    if (!word(key)) fail("doc.decor", "has a key that is too long");
    if (!word(value) && typeof value !== "boolean" && !(typeof value === "number" && Math.abs(value) <= MAX_DECOR_NUMBER)) {
      fail(`doc.decor.${key}`, "must be a short word, a number, true or false");
    }
    out[key] = value;
  }
  return out as HomeMapDecor;
}

/** The floor, room and pin ids seen so far: unique across the document,
 * whatever their case. */
class Ids {
  private readonly seen = new Set<string>();

  take(raw: unknown, path: string): string {
    const value = uuid(raw, path);
    const folded = value.toUpperCase();
    if (this.seen.has(folded)) fail(path, `repeats the id ${value}`);
    this.seen.add(folded);
    return value;
  }
}

function checkRoom(raw: unknown, path: string, ids: Ids): HomeMapRoom {
  const room = object(raw, path, ["id", "outline", "height", "walls", "openings", "objects"], ["name", "areaId", "pageId", "finish", "floorColor", "wallColor"]);
  const out: Partial<HomeMapRoom> = { id: ids.take(room.id, `${path}.id`) };
  if (Object.hasOwn(room, "name")) out.name = text(room.name, `${path}.name`);
  if (Object.hasOwn(room, "areaId")) {
    if (!isHomeMapAreaId(room.areaId)) fail(`${path}.areaId`, "must be a Home Assistant area id");
    out.areaId = room.areaId;
  }
  if (Object.hasOwn(room, "pageId")) out.pageId = uuid(room.pageId, `${path}.pageId`);
  if (Object.hasOwn(room, "finish")) out.finish = oneOf(room.finish, `${path}.finish`, HOME_MAP_FINISHES);
  for (const part of ["floorColor", "wallColor"] as const) {
    if (!Object.hasOwn(room, part)) continue;
    const color = room[part];
    if (!isHomeMapPartColor(color)) fail(`${path}.${part}`, "must be a colour like #8E8E93");
    out[part] = color;
  }
  out.outline = list(room.outline, `${path}.outline`, MAX_OUTLINE_POINTS, 3).map((p, i) => point(p, `${path}.outline[${i}]`, 2));
  out.height = number(room.height, `${path}.height`, 0.01, 100);
  out.walls = list(room.walls, `${path}.walls`, MAX_WALLS).map((w, i) => {
    const where = `${path}.walls[${i}]`;
    const wall = object(w, where, ["a", "b", "t"]);
    return { a: point(wall.a, `${where}.a`, 2), b: point(wall.b, `${where}.b`, 2), t: number(wall.t, `${where}.t`, 0, 10) };
  });
  out.openings = list(room.openings, `${path}.openings`, MAX_OPENINGS).map((o, i) => {
    const where = `${path}.openings[${i}]`;
    const opening = object(o, where, ["kind", "a", "b", "z0", "z1"], ["style"]);
    if (!OPENING_KINDS.includes(opening.kind as HomeMapOpeningKind)) fail(`${where}.kind`, "must be door, window or opening");
    const kind = opening.kind as HomeMapOpeningKind;
    const checked: HomeMapOpening = { kind } as HomeMapOpening;
    if (Object.hasOwn(opening, "style")) {
      const style = oneOf(opening.style, `${where}.style`, HOME_MAP_OPENING_STYLES);
      if (kind === "opening") fail(`${where}.style`, "is only for a door or a window");
      if (kind === "window" && style === "double") fail(`${where}.style`, "double is only for a door");
      checked.style = style;
    }
    const z0 = number(opening.z0, `${where}.z0`);
    const z1 = number(opening.z1, `${where}.z1`);
    if (z1 < z0) fail(`${where}.z1`, "must not be below z0");
    checked.a = point(opening.a, `${where}.a`, 2);
    checked.b = point(opening.b, `${where}.b`, 2);
    checked.z0 = z0;
    checked.z1 = z1;
    return checked;
  });
  out.objects = list(room.objects, `${path}.objects`, MAX_OBJECTS).map((o, i) => {
    const where = `${path}.objects[${i}]`;
    const item = object(o, where, ["kind", "c", "size", "turn"], ["model", "fabric", "wood", "device", "light", "lift", "goes", "hidden"]);
    if (typeof item.kind !== "string" || !OBJECT_KIND_RE.test(item.kind)) fail(`${where}.kind`, "must be a RoomPlan category in lower camel case");
    if (!Array.isArray(item.size) || item.size.length !== 3) fail(`${where}.size`, "must be a list of 3 numbers");
    const checked = { kind: item.kind } as HomeMapObject;
    // A name only, never looked up, so a newer catalog's pieces are kept.
    if (Object.hasOwn(item, "model")) {
      if (!isHomeMapModelName(item.model)) fail(`${where}.model`, "must be a furniture piece's name in lower camel case");
      checked.model = item.model;
    }
    // Kept on any object, as sent, whatever its kind: a plain box ignores them.
    for (const part of ["fabric", "wood"] as const) {
      if (!Object.hasOwn(item, part)) continue;
      const color = item[part];
      if (!isHomeMapPartColor(color)) fail(`${where}.${part}`, "must be a colour like #8E8E93");
      checked[part] = color;
    }
    // The pin the thing holds, by its id's shape only, as an entity id is
    // never looked up either. light is its old spelling, kept as device;
    // device wins when both are sent.
    let held: string | undefined;
    for (const key of ["light", "device"] as const) {
      if (!Object.hasOwn(item, key)) continue;
      const value = item[key];
      if (!isHomeMapId(value)) fail(`${where}.${key}`, "must be a pin's id, a UUID");
      held = value;
    }
    if (held !== undefined) checked.device = held;
    checked.c = point(item.c, `${where}.c`, 2);
    checked.size = item.size.map((v, j) => number(v, `${where}.size[${j}]`, 0, 1000)) as [number, number, number];
    checked.turn = number(item.turn, `${where}.turn`);
    // On the floor is the default, so a lift of 0 is left out.
    if (Object.hasOwn(item, "lift")) {
      const lift = number(item.lift, `${where}.lift`, 0, 100);
      if (lift > 0) checked.lift = lift;
    }
    // Kept on any object as sent; only stairs read it.
    if (Object.hasOwn(item, "goes")) checked.goes = oneOf(item.goes, `${where}.goes`, HOME_MAP_STAIRS_WAYS);
    // Shown is the default, so a false hidden is left out.
    if (Object.hasOwn(item, "hidden") && bool(item.hidden, `${where}.hidden`)) checked.hidden = true;
    return checked;
  });
  return out as HomeMapRoom;
}

function checkPin(raw: unknown, path: string, ids: Ids, roomIds: ReadonlySet<string>): HomeMapPin {
  const pin = object(raw, path, ["id", "entityId", "at"], ["roomId", "name", "icon", "reading", "glow", "glowColor", "glowSpill", "tap", "pageId"]);
  const out: Partial<HomeMapPin> = { id: ids.take(pin.id, `${path}.id`) };
  if (!isHomeMapEntityId(pin.entityId)) fail(`${path}.entityId`, "must be an entity id, like light.reading_lamp");
  out.entityId = pin.entityId;
  if (Object.hasOwn(pin, "roomId")) {
    const roomId = uuid(pin.roomId, `${path}.roomId`);
    if (!roomIds.has(roomId)) fail(`${path}.roomId`, "names no room of this floor");
    out.roomId = roomId;
  }
  out.at = point(pin.at, `${path}.at`, 3);
  if (Object.hasOwn(pin, "name")) {
    const name = text(pin.name, `${path}.name`);
    if (name === "") fail(`${path}.name`, "must not be empty", "empty");
    out.name = name;
  }
  if (Object.hasOwn(pin, "icon")) out.icon = oneOf(pin.icon, `${path}.icon`, HOME_MAP_PIN_ICONS);
  if (Object.hasOwn(pin, "reading")) out.reading = oneOf(pin.reading, `${path}.reading`, HOME_MAP_PIN_READINGS);
  if (Object.hasOwn(pin, "glow")) out.glow = number(pin.glow, `${path}.glow`, HOME_MAP_GLOW_LOW, HOME_MAP_GLOW_HIGH);
  if (Object.hasOwn(pin, "glowColor")) {
    if (!isHomeMapGlowColor(pin.glowColor)) fail(`${path}.glowColor`, "must be warm or a colour like #FFB347");
    out.glowColor = pin.glowColor;
  }
  // Staying in the room is the default, so a false glowSpill is left out.
  if (Object.hasOwn(pin, "glowSpill") && bool(pin.glowSpill, `${path}.glowSpill`)) out.glowSpill = true;
  if (Object.hasOwn(pin, "tap")) out.tap = oneOf(pin.tap, `${path}.tap`, HOME_MAP_PIN_TAPS);
  if (Object.hasOwn(pin, "pageId")) {
    if (out.tap !== "page") fail(`${path}.pageId`, "is only for a pin whose tap is page");
    out.pageId = uuid(pin.pageId, `${path}.pageId`);
  } else if (out.tap === "page") fail(`${path}.pageId`, "is missing");
  return out as HomeMapPin;
}

/** The size of a map as stored and sent: compact JSON in UTF-8. */
export function homeMapBytes(doc: unknown): number {
  return new TextEncoder().encode(JSON.stringify(doc)).length;
}

/**
 * The map as the store would keep it: `raw` checked against the contract,
 * its numbers rounded to 2 decimals and its keys in the contract's order,
 * as a new object. Refused `invalid` (the message says where, in the store's
 * words) or `too_large`.
 */
export function checkHomeMap(raw: unknown): HomeMapCheck {
  try {
    const doc = object(raw, "doc", ["v", "floors"], ["style", "decor", "north"]);
    if (doc.v !== HOME_MAP_VERSION) fail("doc.v", `must be ${HOME_MAP_VERSION}`);
    const style = Object.hasOwn(doc, "style") ? checkStyle(doc.style) : {};
    const decor = Object.hasOwn(doc, "decor") ? checkDecor(doc.decor) : {};
    let north = 0;
    if (Object.hasOwn(doc, "north")) {
      const raw = doc.north;
      const whole = typeof raw === "number" && Number.isFinite(raw) ? Math.round(raw) : Number.NaN;
      if (!(whole >= 0 && whole <= 359)) fail("doc.north", "must be a whole number between 0 and 359");
      north = whole;
    }
    const ids = new Ids();
    let rooms = 0;
    let pins = 0;
    const floors = list(doc.floors, "doc.floors", HOME_MAP_MAX_FLOORS).map((f, i): HomeMapFloor => {
      const path = `doc.floors[${i}]`;
      const floor = object(f, path, ["id", "name", "story", "rooms", "pins"], ["place"]);
      const id = ids.take(floor.id, `${path}.id`);
      const name = text(floor.name, `${path}.name`);
      const story = floor.story;
      if (typeof story !== "number" || !Number.isInteger(story) || story < -100 || story > 100) {
        fail(`${path}.story`, "must be a whole number between -100 and 100");
      }
      const place = Object.hasOwn(floor, "place") ? checkFloorPlace(floor.place, `${path}.place`) : undefined;
      const rawRooms = list(floor.rooms, `${path}.rooms`, HOME_MAP_MAX_ROOMS);
      rooms += rawRooms.length;
      if (rooms > HOME_MAP_MAX_ROOMS) throw new CheckError("invalid", `the home map holds at most ${HOME_MAP_MAX_ROOMS} rooms`, "doc.rooms", "many");
      const checkedRooms = rawRooms.map((r, j) => checkRoom(r, `${path}.rooms[${j}]`, ids));
      const rawPins = list(floor.pins, `${path}.pins`, HOME_MAP_MAX_PINS);
      pins += rawPins.length;
      if (pins > HOME_MAP_MAX_PINS) throw new CheckError("invalid", `the home map holds at most ${HOME_MAP_MAX_PINS} pins`, "doc.pins", "many");
      const roomIds = new Set(checkedRooms.map((r) => r.id));
      const checkedPins = rawPins.map((p, j) => checkPin(p, `${path}.pins[${j}]`, ids, roomIds));
      return { id, name, story, ...(place === undefined ? {} : { place }), rooms: checkedRooms, pins: checkedPins };
    });
    const checked = orderedDocument({ v: HOME_MAP_VERSION, style, decor, ...(north === 0 ? {} : { north }), floors });
    const size = homeMapBytes(checked);
    if (size > HOME_MAP_MAX_BYTES) {
      throw new CheckError(
        "too_large",
        `a home map is at most ${HOME_MAP_MAX_BYTES / 1024} KiB; this one is ${Math.ceil(size / 1024)} KiB`,
        "doc",
        "many",
        `The map is too big to save: ${Math.ceil(size / 1024)} KB, and the most is ${HOME_MAP_MAX_BYTES / 1024} KB. Take out some rooms or things.`,
      );
    }
    return { ok: true, doc: checked };
  } catch (err) {
    if (err instanceof CheckError) {
      return { ok: false, code: err.code, message: err.message, text: err.text ?? homeMapProblemText(raw, err.path, err.problem) };
    }
    throw err;
  }
}

// ── the checks in plain words ────────────────────────────────────────────

/** A name as a message quotes it: at most 24 characters, by code point,
 * since a name refused as too long is longer than a sentence wants. */
function quoted(name: string): string {
  const chars = Array.from(name.trim());
  return chars.length <= 24 ? chars.join("") : `${chars.slice(0, 24).join("").trimEnd()}...`;
}

/** A RoomPlan kind as words: `diningTable` is `dining table`. */
function kindWords(kind: unknown): string {
  return typeof kind === "string" && kind !== "" ? kind.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase() : "thing";
}

function at(raw: unknown, key: string, index?: number): unknown {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return undefined;
  const value = (raw as Raw)[key];
  if (index === undefined) return value;
  return Array.isArray(value) ? value[index] : undefined;
}

function nameIn(raw: unknown): string | undefined {
  const name = at(raw, "name");
  return typeof name === "string" && name.trim() !== "" ? quoted(name) : undefined;
}

/**
 * A check's refusal in plain words, naming what it is about by its name in
 * `raw`, the map that was checked: `path` is where the check stopped, in the
 * store's spelling (`doc.floors[0].rooms[2].name`), and `problem` what kind
 * of refusal it was. The store's own message, with the path, is for the
 * console; this is for the page. Also used for a store's `invalid` refusal,
 * whose message starts with the same path.
 */
export function homeMapProblemText(raw: unknown, path: string, problem: HomeMapProblem): string {
  const steps = [...path.matchAll(/\.([A-Za-z]+)(?:\[(\d+)\])?/g)].map((m) => ({ key: m[1]!, index: m[2] === undefined ? undefined : Number(m[2]) }));
  const step = (key: string) => steps.find((s) => s.key === key);
  const last = steps[steps.length - 1];
  const floorStep = step("floors");
  const floor = floorStep?.index === undefined ? undefined : at(raw, "floors", floorStep.index);
  const roomStep = step("rooms");
  const room = roomStep?.index === undefined ? undefined : at(floor, "rooms", roomStep.index);
  const pinStep = step("pins");
  const pin = pinStep?.index === undefined ? undefined : at(floor, "pins", pinStep.index);
  const objectStep = step("objects");
  const thing = objectStep?.index === undefined ? undefined : at(room, "objects", objectStep.index);
  const floorName = floorStep?.index === undefined ? undefined : nameIn(floor) === undefined ? `floor ${floorStep.index + 1}` : `the floor ${nameIn(floor)}`;
  const roomName = room === undefined ? undefined : (nameIn(room) === undefined ? "a room with no name" : `the room ${nameIn(room)}`);
  const pinEntity = at(pin, "entityId");
  const pinName = pin === undefined ? undefined : nameIn(pin) ?? (typeof pinEntity === "string" ? pinEntity : "a device");

  if (problem === "long" && last?.key === "name") {
    const subject = pin !== undefined ? "device" : room !== undefined ? "room" : "floor";
    const name = nameIn(pin ?? room ?? floor);
    return `The ${subject} name${name === undefined ? "" : ` ${name}`} is too long. Use ${HOME_MAP_MAX_NAME} letters or fewer.`;
  }
  if (problem === "empty" && last?.key === "name") {
    return `The name of ${typeof pinEntity === "string" ? pinEntity : "a device"} cannot be empty.`;
  }
  if (problem === "many" && last !== undefined) {
    const inRoom = roomName === undefined ? "A room" : roomName.charAt(0).toUpperCase() + roomName.slice(1);
    switch (last.key) {
      case "floors": return `A home map holds at most ${HOME_MAP_MAX_FLOORS} floors.`;
      case "rooms": return `A home map holds at most ${HOME_MAP_MAX_ROOMS} rooms.`;
      case "pins": return `A home map holds at most ${HOME_MAP_MAX_PINS} devices.`;
      case "outline": return `${inRoom} has too many corners. Use ${MAX_OUTLINE_POINTS} or fewer.`;
      case "walls": return `${inRoom} has too many walls. Use ${MAX_WALLS} or fewer.`;
      case "openings": return `${inRoom} has too many doors and windows. Use ${MAX_OPENINGS} or fewer.`;
      case "objects": return `${inRoom} has too many things in it. Use ${MAX_OBJECTS} or fewer.`;
    }
  }
  // Anything else is a map the editor should never make: say where, by
  // name, and how to get back to a map that saves.
  const where =
    thing !== undefined ? `a ${kindWords(at(thing, "kind"))} in ${roomName ?? "a room"}`
    : pinName !== undefined ? `the device ${pinName}`
    : roomName !== undefined ? roomName
    : step("style") !== undefined ? "the home style"
    : floorName ?? "the map";
  return `Something about ${where} cannot be saved. Undo the last change and try again.`;
}

/** What a store's `invalid` message says, read back into a path and the
 * kind of refusal, for `homeMapProblemText`. The store words its refusals
 * as the checks here do (`_fail`). */
export function homeMapProblemOf(message: string): { path: string; problem: HomeMapProblem } {
  const rooms = /holds at most \d+ rooms/.test(message);
  const pins = /holds at most \d+ pins/.test(message);
  if (rooms || pins) return { path: rooms ? "doc.rooms" : "doc.pins", problem: "many" };
  const path = /^doc[\w.[\]]*/.exec(message)?.[0] ?? "doc";
  const what = message.slice(path.length);
  const problem: HomeMapProblem = /is at most \d+ characters/.test(what) ? "long" : /must not be empty/.test(what) ? "empty" : /holds at most/.test(what) ? "many" : "shape";
  return { path, problem };
}

/** The map when `raw` is one the store would keep, else undefined: how a
 * read is taken in, so a damaged reply draws nothing rather than throwing. */
export function readHomeMap(raw: unknown): HomeMapDocument | undefined {
  const checked = checkHomeMap(raw);
  return checked.ok ? checked.doc : undefined;
}

// ── scans ────────────────────────────────────────────────────────────────

/** A room as the iPhone scanned it, kept by Home Assistant beside the map
 * and never part of it (`home_map_store.py`, "Scans"): the room's shape as
 * the map held it then, and when it was kept. A map scanned before the
 * scans were kept has each room as first seen. */
export interface HomeMapScan {
  outline: HomePoint[];
  walls: HomeMapWall[];
  openings: HomeMapOpening[];
  objects: HomeMapObject[];
  /** When it was kept, ISO 8601 in UTC. */
  at: string;
}

/** Each room's scan, by the room's id as the map spells it. A room drawn
 * by hand and never scanned has none. */
export type HomeMapScans = Readonly<Record<string, HomeMapScan>>;

/** The records of a `home_map/scans` reply, each checked as a room of the
 * map is; one the checks refuse is left out, so a damaged record draws
 * nothing rather than throwing. */
export function readHomeMapScans(raw: unknown): Record<string, HomeMapScan> {
  const out: Record<string, HomeMapScan> = {};
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return out;
  for (const [id, value] of Object.entries(raw as Raw)) {
    if (!isHomeMapId(id) || typeof value !== "object" || value === null) continue;
    const record = value as Raw;
    try {
      // Checked as a room with this id and a stand-in height, which the
      // record does not keep.
      const room = checkRoom({ id, outline: record.outline, height: 1, walls: record.walls, openings: record.openings, objects: record.objects }, `scans.${id}`, new Ids());
      out[id] = { outline: room.outline, walls: room.walls, openings: room.openings, objects: room.objects, at: typeof record.at === "string" ? record.at : "" };
    } catch (err) {
      if (!(err instanceof CheckError)) throw err;
    }
  }
  return out;
}

/** The scan of a room, by its id whatever its case. */
export function homeMapScanOf(scans: HomeMapScans | undefined, roomId: string): HomeMapScan | undefined {
  if (scans === undefined) return undefined;
  const own = scans[roomId];
  if (own !== undefined) return own;
  const key = Object.keys(scans).find((k) => sameHomeMapId(k, roomId));
  return key === undefined ? undefined : scans[key];
}

// ── finding things ───────────────────────────────────────────────────────

/** Ids compared as the store compares them: whatever their case. */
export function sameHomeMapId(a: string | undefined, b: string | undefined): boolean {
  return a !== undefined && b !== undefined && a.toUpperCase() === b.toUpperCase();
}

/** The floors that have at least one room, in the map's order: the ones a
 * Home map tile can show. */
export function homeMapFloorsWithRooms(doc: HomeMapDocument | null | undefined): HomeMapFloor[] {
  return (doc?.floors ?? []).filter((f) => f.rooms.length > 0);
}

export function homeMapFloor(doc: HomeMapDocument | null | undefined, floorId: string | undefined): HomeMapFloor | undefined {
  return doc?.floors.find((f) => sameHomeMapId(f.id, floorId));
}

/** A floor's name, or "Floor N" (its story, the ground floor 1) for one
 * with a blank name. */
export function homeMapFloorName(floor: Pick<HomeMapFloor, "name" | "story">): string {
  const name = floor.name.trim();
  return name !== "" ? name : `Floor ${floor.story + 1}`;
}

/** How many devices a floor shows: one per entity, so a light pinned in
 * two lamps counts once. */
export function homeMapFloorDeviceCount(floor: Pick<HomeMapFloor, "pins">): number {
  return new Set(floor.pins.map((p) => p.entityId)).size;
}

/** A room's name, or "Room" for one with none. */
export function homeMapRoomName(room: Pick<HomeMapRoom, "name">): string {
  const name = room.name?.trim() ?? "";
  return name !== "" ? name : "Room";
}

/** The plan's box: every outline, wall and pin of the floor. */
export interface HomeMapBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export function homeMapBounds(floor: HomeMapFloor): HomeMapBounds {
  const xs: number[] = [];
  const ys: number[] = [];
  const add = (p: readonly number[]) => {
    xs.push(p[0]!);
    ys.push(p[1]!);
  };
  for (const room of floor.rooms) {
    room.outline.forEach(add);
    for (const w of room.walls) {
      add(w.a);
      add(w.b);
    }
  }
  for (const pin of floor.pins) add(pin.at);
  if (xs.length === 0) return { minX: 0, minY: 0, maxX: 1, maxY: 1 };
  return { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) };
}

/** The middle of a room: its outline's centroid, or the mean of its corners
 * for an outline with no area. */
export function homeMapRoomCenter(room: Pick<HomeMapRoom, "outline">): HomePoint {
  const pts = room.outline;
  let area = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < pts.length; i += 1) {
    const [x0, y0] = pts[i]!;
    const [x1, y1] = pts[(i + 1) % pts.length]!;
    const cross = x0 * y1 - x1 * y0;
    area += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }
  if (Math.abs(area) < 1e-9) {
    const n = Math.max(1, pts.length);
    return [pts.reduce((s, p) => s + p[0], 0) / n, pts.reduce((s, p) => s + p[1], 0) / n];
  }
  return [cx / (3 * area), cy / (3 * area)];
}

/** Whether a point is inside a room's outline. */
export function homeMapRoomHolds(room: Pick<HomeMapRoom, "outline">, at: readonly number[]): boolean {
  const [x, y] = at as [number, number];
  const pts = room.outline;
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i += 1) {
    const [xi, yi] = pts[i]!;
    const [xj, yj] = pts[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** The room of the floor a point is in, the first one when rooms overlap. */
export function homeMapRoomAt(floor: HomeMapFloor, at: readonly number[]): HomeMapRoom | undefined {
  return floor.rooms.find((r) => homeMapRoomHolds(r, at));
}

/** The room a pin belongs to: the one it names, else the one it stands in. */
export function homeMapPinRoom(floor: HomeMapFloor, pin: HomeMapPin): HomeMapRoom | undefined {
  if (pin.roomId !== undefined) {
    const named = floor.rooms.find((r) => sameHomeMapId(r.id, pin.roomId));
    if (named !== undefined) return named;
  }
  return homeMapRoomAt(floor, pin.at);
}

/** A floor cut down to one of its rooms, for a Home map tile that shows one
 * room (`homeMapRoomId`): that room alone, and the pins that belong to it
 * by `homeMapPinRoom` on the whole floor (the room a pin names when the
 * floor has it, else the room it stands in). Everything drawn from a floor
 * then reads the room alone. Undefined when the floor has no such room. */
export function homeMapRoomFloor(floor: HomeMapFloor, roomId: string | undefined): HomeMapFloor | undefined {
  const room = floor.rooms.find((r) => sameHomeMapId(r.id, roomId));
  if (room === undefined) return undefined;
  return { ...floor, rooms: [room], pins: floor.pins.filter((p) => homeMapPinRoom(floor, p) === room) };
}

/** A room's objects that are drawn: every one not `hidden`. */
export function homeMapObjectsShown(room: Pick<HomeMapRoom, "objects">): HomeMapObject[] {
  return room.objects.filter((o) => o.hidden !== true);
}

/** A floor as it is drawn: each room without its hidden objects. The same
 * floor when nothing is hidden, so drawing code can take it in once. */
export function homeMapShownFloor(floor: HomeMapFloor): HomeMapFloor {
  if (!floor.rooms.some((r) => r.objects.some((o) => o.hidden === true))) return floor;
  return { ...floor, rooms: floor.rooms.map((r) => (r.objects.some((o) => o.hidden === true) ? { ...r, objects: homeMapObjectsShown(r) } : r)) };
}

/** The floor that holds a pin, or a room, by id. */
export function homeMapFloorOf(doc: HomeMapDocument, id: string): HomeMapFloor | undefined {
  return doc.floors.find((f) => f.pins.some((p) => sameHomeMapId(p.id, id)) || f.rooms.some((r) => sameHomeMapId(r.id, id)));
}

// ── what each pin is doing ───────────────────────────────────────────────

/** The states the map reads: Home Assistant's, by entity id. */
export type HomeMapStates = Readonly<Record<string, { state?: unknown; attributes?: Readonly<Record<string, unknown>> } | undefined>>;

/**
 * How a pin draws (plan, "Drawing"): a light that is on is lit, with its
 * brightness from 0 to 1 when Home Assistant gives one; a lock locked or not;
 * every other kind on or off in its own colour; an entity the home no longer
 * has is gone, and drawn gray.
 */
export type HomeMapPinLook =
  | { kind: "light"; on: true; brightness: number | undefined }
  | { kind: "light"; on: false }
  | { kind: "lock"; locked: boolean }
  | { kind: "other"; on: boolean }
  | { kind: "gone" };

const OFF_STATES: ReadonlySet<string> = new Set(["off", "closed", "idle", "standby", "paused", "unavailable", "unknown", "not_home", "docked", "disarmed", "locked"]);

export function homeMapPinLook(entityId: string, states: HomeMapStates | undefined): HomeMapPinLook {
  const entity = states === undefined || !Object.hasOwn(states, entityId) ? undefined : states[entityId];
  if (entity === undefined) return { kind: "gone" };
  const state = String(entity.state ?? "").toLowerCase();
  const domain = entityId.slice(0, entityId.indexOf("."));
  if (domain === "light") {
    if (state !== "on") return { kind: "light", on: false };
    const raw = entity.attributes?.brightness;
    const brightness = typeof raw === "number" && Number.isFinite(raw) ? Math.max(0, Math.min(1, raw / 255)) : undefined;
    return { kind: "light", on: true, brightness };
  }
  if (domain === "lock") return { kind: "lock", locked: state === "locked" };
  return { kind: "other", on: state !== "" && !OFF_STATES.has(state) };
}

/** Whether a pin is a light that is on. */
function lit(pin: HomeMapPin, states: HomeMapStates | undefined): boolean {
  const look = homeMapPinLook(pin.entityId, states);
  return look.kind === "light" && look.on;
}

/** The rooms of the floor with a light on, by id. */
export function homeMapLitRooms(floor: HomeMapFloor, states: HomeMapStates | undefined): Set<string> {
  const out = new Set<string>();
  for (const pin of floor.pins) {
    if (!lit(pin, states)) continue;
    const room = homeMapPinRoom(floor, pin);
    if (room !== undefined) out.add(room.id);
  }
  return out;
}

/** How many lights on the floor are on, each light once however many pins
 * it has. */
export function homeMapLightsOn(floor: HomeMapFloor, states: HomeMapStates | undefined): number {
  return new Set(floor.pins.filter((p) => lit(p, states)).map((p) => p.entityId)).size;
}

/** "No lights on", "1 light on", "3 lights on". */
export function homeMapLightsOnWords(n: number): string {
  return n === 0 ? "No lights on" : n === 1 ? "1 light on" : `${n} lights on`;
}

// ── edits ────────────────────────────────────────────────────────────────

/** One change the Home map page makes. Pins and rooms are named by their
 * ids alone, which are unique across the whole map. */
export type HomeMapEdit =
  | { kind: "movePin"; pinId: string; at: HomePoint }
  | { kind: "addPin"; floorId: string; pin: HomeMapPin }
  | { kind: "removePin"; pinId: string }
  | { kind: "renameRoom"; roomId: string; name: string }
  | { kind: "setRoomArea"; roomId: string; areaId: string | undefined }
  | { kind: "setRoomPage"; roomId: string; pageId: string | undefined }
  | { kind: "deleteRoom"; roomId: string };

/** A room with its keys in the contract's order, the optional ones only
 * when set. */
export function orderedRoom(room: HomeMapRoom): HomeMapRoom {
  const out: HomeMapRoom = { id: room.id } as HomeMapRoom;
  if (room.name !== undefined) out.name = room.name;
  if (room.areaId !== undefined) out.areaId = room.areaId;
  if (room.pageId !== undefined) out.pageId = room.pageId;
  if (room.finish !== undefined) out.finish = room.finish;
  if (room.floorColor !== undefined && room.floorColor !== "") out.floorColor = room.floorColor;
  if (room.wallColor !== undefined && room.wallColor !== "") out.wallColor = room.wallColor;
  out.outline = room.outline;
  out.height = room.height;
  out.walls = room.walls;
  out.openings = room.openings;
  out.objects = room.objects;
  return out;
}

/** An opening with its keys in the contract's order. */
export function orderedOpening(opening: HomeMapOpening): HomeMapOpening {
  const out = { kind: opening.kind } as HomeMapOpening;
  if (opening.style !== undefined) out.style = opening.style;
  out.a = opening.a;
  out.b = opening.b;
  out.z0 = opening.z0;
  out.z1 = opening.z1;
  return out;
}

/** The pin a thing names as held: its `device`, else its old `light`;
 * undefined for none or an empty one. Whether a reader takes the link is
 * `homeMapHeldPins`' (`edit-ops.ts`). */
export function homeMapHeldIdOf(object: Pick<HomeMapObject, "device" | "light">): string | undefined {
  const id = object.device !== undefined && object.device !== "" ? object.device : object.light;
  return id === "" ? undefined : id;
}

/** An object with its keys in the contract's order, `model` only when it
 * names a piece, `fabric`, `wood` and `device` only when set (an old
 * `light` written as `device`), `goes` only when set and `hidden` only when
 * true. */
export function orderedObject(object: HomeMapObject): HomeMapObject {
  const out = { kind: object.kind } as HomeMapObject;
  if (object.model !== undefined && object.model !== "") out.model = object.model;
  if (object.fabric !== undefined && object.fabric !== "") out.fabric = object.fabric;
  if (object.wood !== undefined && object.wood !== "") out.wood = object.wood;
  const held = homeMapHeldIdOf(object);
  if (held !== undefined) out.device = held;
  out.c = object.c;
  out.size = object.size;
  out.turn = object.turn;
  if (object.lift !== undefined && object.lift > 0) out.lift = object.lift;
  if (object.goes === "up" || object.goes === "down") out.goes = object.goes;
  if (object.hidden === true) out.hidden = true;
  return out;
}

/** A pin with its keys in the contract's order, the optional ones only
 * when set. */
export function orderedPin(pin: HomeMapPin): HomeMapPin {
  const out = { id: pin.id, entityId: pin.entityId } as HomeMapPin;
  if (pin.roomId !== undefined) out.roomId = pin.roomId;
  out.at = pin.at;
  if (pin.name !== undefined) out.name = pin.name;
  if (pin.icon !== undefined) out.icon = pin.icon;
  if (pin.reading !== undefined) out.reading = pin.reading;
  if (pin.glow !== undefined) out.glow = pin.glow;
  if (pin.glowColor !== undefined) out.glowColor = pin.glowColor;
  if (pin.glowSpill === true) out.glowSpill = true;
  if (pin.tap !== undefined) out.tap = pin.tap;
  if (pin.pageId !== undefined) out.pageId = pin.pageId;
  return out;
}

/** A map with its keys in the contract's order, the style only when it
 * holds a key. */
export function orderedDocument(doc: HomeMapDocument): HomeMapDocument {
  return {
    v: doc.v,
    ...(doc.style !== undefined && Object.keys(doc.style).length > 0 ? { style: doc.style } : {}),
    ...(doc.decor !== undefined && Object.keys(doc.decor).length > 0 ? { decor: doc.decor } : {}),
    ...(doc.north === undefined || doc.north === 0 ? {} : { north: doc.north }),
    floors: doc.floors,
  };
}

/** The pin with its room set to the one it now stands in, or none. */
function placed(floor: HomeMapFloor, pin: HomeMapPin): HomeMapPin {
  const room = homeMapRoomAt(floor, pin.at);
  const { roomId: _old, ...rest } = pin;
  return orderedPin(room === undefined ? rest : { ...rest, roomId: room.id });
}

function withFloor(doc: HomeMapDocument, index: number, floor: HomeMapFloor): HomeMapDocument {
  const floors = doc.floors.slice();
  floors[index] = floor;
  return { ...doc, floors };
}

function editRoom(doc: HomeMapDocument, roomId: string, change: (room: HomeMapRoom) => HomeMapRoom): HomeMapDocument | undefined {
  for (const [i, floor] of doc.floors.entries()) {
    const at = floor.rooms.findIndex((r) => sameHomeMapId(r.id, roomId));
    if (at < 0) continue;
    const rooms = floor.rooms.slice();
    rooms[at] = orderedRoom(change(floor.rooms[at]!));
    return withFloor(doc, i, { ...floor, rooms });
  }
  return undefined;
}

function editPin(doc: HomeMapDocument, pinId: string, change: (pin: HomeMapPin, floor: HomeMapFloor) => HomeMapPin | undefined): HomeMapDocument | undefined {
  for (const [i, floor] of doc.floors.entries()) {
    const at = floor.pins.findIndex((p) => sameHomeMapId(p.id, pinId));
    if (at < 0) continue;
    const next = change(floor.pins[at]!, floor);
    const pins = floor.pins.slice();
    if (next === undefined) pins.splice(at, 1);
    else pins[at] = next;
    return withFloor(doc, i, { ...floor, pins });
  }
  return undefined;
}

/** A name as a room keeps it: trimmed, at most 100 characters by code
 * point, and none when blank. */
function roomNameOf(name: string): string | undefined {
  const trimmed = homeMapTrimName(name);
  return trimmed === "" ? undefined : trimmed;
}

/**
 * The map with one edit made, as a new document in which only the path to
 * what changed is new; undefined when the edit no longer fits the map (its
 * pin or room is gone, a new pin's id is taken, a value the store would
 * refuse). That is how a save refused `conflict` learns that the edit
 * cannot go on top of the map Home Assistant holds now.
 *
 * - `movePin`: to a new x and y (its height stays), rounded to 1 cm, and
 *   into the room it now stands in (none outside every room).
 * - `addPin`: at the end of its floor's pins, in the room it stands in.
 * - `removePin`.
 * - `renameRoom`: trimmed; a blank name removes it.
 * - `setRoomArea`, `setRoomPage`: undefined removes it.
 * - `deleteRoom`: the room goes; its pins stay where they are, in no room.
 */
export function applyHomeMapEdit(doc: HomeMapDocument, edit: HomeMapEdit): HomeMapDocument | undefined {
  switch (edit.kind) {
    case "movePin": {
      const [x, y] = edit.at;
      if (!Number.isFinite(x) || !Number.isFinite(y)) return undefined;
      return editPin(doc, edit.pinId, (pin, floor) => placed(floor, { ...pin, at: [homeMapRound(x), homeMapRound(y), pin.at[2]] }));
    }
    case "addPin": {
      const index = doc.floors.findIndex((f) => sameHomeMapId(f.id, edit.floorId));
      const pin = edit.pin;
      if (index < 0 || !isHomeMapId(pin.id) || !isHomeMapEntityId(pin.entityId)) return undefined;
      if (homeMapFloorOf(doc, pin.id) !== undefined || doc.floors.some((f) => sameHomeMapId(f.id, pin.id))) return undefined;
      const floor = doc.floors[index]!;
      const at: [number, number, number] = [homeMapRound(pin.at[0]), homeMapRound(pin.at[1]), homeMapRound(pin.at[2])];
      return withFloor(doc, index, { ...floor, pins: [...floor.pins, placed(floor, { ...pin, at })] });
    }
    case "removePin":
      return editPin(doc, edit.pinId, () => undefined);
    case "renameRoom":
      return editRoom(doc, edit.roomId, (room) => {
        const { name: _old, ...rest } = room;
        const name = roomNameOf(edit.name);
        return name === undefined ? rest : { ...rest, name };
      });
    case "setRoomArea":
      if (edit.areaId !== undefined && !isHomeMapAreaId(edit.areaId)) return undefined;
      return editRoom(doc, edit.roomId, (room) => {
        const { areaId: _old, ...rest } = room;
        return edit.areaId === undefined ? rest : { ...rest, areaId: edit.areaId };
      });
    case "setRoomPage":
      if (edit.pageId !== undefined && !isHomeMapId(edit.pageId)) return undefined;
      return editRoom(doc, edit.roomId, (room) => {
        const { pageId: _old, ...rest } = room;
        return edit.pageId === undefined ? rest : { ...rest, pageId: edit.pageId };
      });
    case "deleteRoom":
      for (const [i, floor] of doc.floors.entries()) {
        const room = floor.rooms.find((r) => sameHomeMapId(r.id, edit.roomId));
        if (room === undefined) continue;
        const pins = floor.pins.map((p) => {
          if (!sameHomeMapId(p.roomId, room.id)) return p;
          const { roomId: _gone, ...rest } = p;
          return orderedPin(rest);
        });
        return withFloor(doc, i, { ...floor, rooms: floor.rooms.filter((r) => r !== room), pins });
      }
      return undefined;
  }
}

/** The height a new pin starts at, by its kind (plan, "Place devices"): a
 * lamp's 1.5 m for a light (the panel cannot tell a ceiling light from a
 * lamp), 1.0 m for a lock, 1.2 m for any other kind. */
export function homeMapPinHeight(entityId: string): number {
  const domain = entityId.slice(0, entityId.indexOf("."));
  return domain === "light" ? 1.5 : domain === "lock" ? 1.0 : 1.2;
}

/** A new pin for an entity: in the middle of `room` when one is given,
 * else of the floor, at its kind's height, with an upper case id as the
 * phone writes them. */
export function newHomeMapPin(floor: HomeMapFloor, entityId: string, room: HomeMapRoom | undefined, newId: () => string): HomeMapPin {
  let x: number;
  let y: number;
  if (room !== undefined) [x, y] = homeMapRoomCenter(room);
  else {
    const b = homeMapBounds(floor);
    [x, y] = [(b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2];
  }
  return { id: newId().toUpperCase(), entityId, at: [homeMapRound(x), homeMapRound(y), homeMapPinHeight(entityId)] };
}

/** How many pins stand in a room by its id, for the words before a delete. */
export function homeMapRoomPinCount(floor: HomeMapFloor, roomId: string): number {
  return floor.pins.filter((p) => sameHomeMapId(homeMapPinRoom(floor, p)?.id, roomId)).length;
}

// ── the page's words ─────────────────────────────────────────────────────

/** The home's areas by name, for a room's Area menu. */
export function homeMapAreaChoices(hass: { areas?: Readonly<Record<string, { name?: string | null } | undefined>> } | undefined): { id: string; name: string }[] {
  return Object.entries(hass?.areas ?? {})
    .map(([id, a]) => ({ id, name: typeof a?.name === "string" && a.name.trim() !== "" ? a.name.trim() : id }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** A pin's name: its own `name` when it has one, else its entity's friendly
 * name, else its id. */
export function homeMapPinName(pin: Pick<HomeMapPin, "entityId" | "name">, hass: { states?: HomeMapStates } | undefined): string {
  const own = pin.name?.trim() ?? "";
  if (own !== "") return own;
  const friendly = hass?.states?.[pin.entityId]?.attributes?.friendly_name;
  return typeof friendly === "string" && friendly.trim() !== "" ? friendly.trim() : pin.entityId;
}

/** The words before a room is deleted. */
export function homeMapDeleteRoomQuestion(room: Pick<HomeMapRoom, "name">, pins: number): string {
  const name = homeMapRoomName(room);
  if (pins === 0) return `Delete ${name} from the map? Scan it again on the iPhone to bring it back.`;
  return `Delete ${name} from the map? ${pins === 1 ? "Its pin stays" : `Its ${pins} pins stay`} on the plan, in no room. Scan it again on the iPhone to bring it back.`;
}
