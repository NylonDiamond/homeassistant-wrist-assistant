// What a finger does on a design, in a word or two, and what a hold and a slide
// sets on a tile (`slide`). The facts are the designs' own (`live-tiles.json`:
// tap, y, x); what a slide can set on each kind of device is `slides` there,
// which the apps read the same way (`TileSlides`). Without any drawing but the
// small signs.

import { html, nothing, svg, type TemplateResult } from "lit";
import type { HassLike } from "../ha-api.js";
import { LIVE_CONTROL, LIVE_SLIDES, type LiveEntity, type LiveSlideSet, isLiveTile, liveFirstFace, liveStart, liveTileFace } from "./live-tiles.js";
import { liveEntityOf } from "./live-home.js";
import { type WatchPageTile, tileEntityId, tileKind } from "./model.js";
import { WATCH_TILE_CONTROL_ABSENT, watchTileControl } from "./tile-control-model.js";
import type { TileLook, TileLooks } from "./tile-looks.js";

/** The kinds that are no device: their tiles have the tap they have, and no
 * other touch of a person's own. */
const NO_DEVICE: ReadonlySet<string> = new Set([
  "divider", "spacer", "designer", "page", "show_page", "status_page", "point_control", "assist", "speak_message", "http_action", "macro",
  "webhook_inbox", "house", "find", "home_map", "photo_scene", "map", "chart", "template", "text_field", "web", "multicam",
]);

/** A tile whose tap, hold and slides a person can pick. */
export function touchable(tile: WatchPageTile): boolean {
  const entityId = tileEntityId(tile);
  return entityId !== "" && (isLiveTile(tile) || !NO_DEVICE.has(tileKind(entityId)));
}

/** One thing a slide sets: its id in `slide`, and its name. */
export interface SlideWay { id: string; label: string }

export interface LookDoes {
  up?: SlideWay;
  side?: SlideWay;
  tap: string;
  /** Parts of it are buttons of their own. */
  buttons: boolean;
  /** Its slide opens a door or starts something: it is never changed. */
  guarded: boolean;
}

const TAPS: Readonly<Record<string, string>> = { light: "Turns it on or off.", switch: "Turns it on or off.", fan: "Turns it on or off.", input_boolean: "Turns it on or off." };
const SWITCHED: ReadonlySet<string> = new Set(["light", "switch", "fan", "input_boolean", "automation", "siren", "humidifier"]);

/** The tap as a person would say it. Undefined where the tile's kind has its
 * own and the settings only say Toggle. */
export function tapWords(entityId: string, tap: string): string | undefined {
  if (!/^(Toggle|None)\b/.test(tap)) return tap === "" ? undefined : tap;
  const kind = tileKind(entityId);
  if (tap.startsWith("None")) return kind === "divider" ? undefined : "Nothing";
  return SWITCHED.has(kind) ? "Turns it on or off" : kind === "lock" ? "Locks or unlocks it" : undefined;
}

const setsOf = (entityId: string): readonly LiveSlideSet[] => LIVE_SLIDES.sets.filter((one) => one.domains.includes(tileKind(entityId)));
/** Whether a tile in a live design can have it too: some design slides it, or it
 * goes round the circle of colors. */
const onLive = (set: LiveSlideSet): boolean => set.face !== undefined || set.circle !== undefined;
/** What a face calls its slide, as the table names the same thing. */
const setNamed = (entityId: string, label: string): LiveSlideSet | undefined => setsOf(entityId).find((one) => one.label === label || one.same?.includes(label) === true);

/** Whether the device can do it. One that says nothing of itself can do the
 * first thing of its kind, and so can a player that is off, which says less
 * then than it can. */
function able(hass: HassLike, entityId: string, set: LiveSlideSet): boolean {
  const entity = hass.states[entityId];
  if (set.modes !== undefined || set.id === "brightness") {
    const modes = entity?.attributes?.["supported_color_modes"];
    if (!Array.isArray(modes) || modes.length === 0) return true;
    return set.modes === undefined ? modes.some((m) => m !== "onoff" && m !== "unknown") : modes.some((m) => set.modes!.includes(String(m)));
  }
  if (set.features === undefined) return true;
  if (tileKind(entityId) === "media_player" && ["off", "standby", "idle", "unavailable", "unknown"].includes(String(entity?.state))) return true;
  const features = entity?.attributes?.["supported_features"];
  return typeof features === "number" ? (features & set.features) !== 0 : setsOf(entityId)[0] === set;
}

/** A garage door, a gate or a front door. A finger that slides by accident would
 * open it, so no editor gives it a slide; one that has it keeps it until it is
 * turned off. */
export const isDoor = (hass: HassLike, entityId: string): boolean =>
  tileKind(entityId) === "cover" && ["garage", "gate", "door"].includes(String(hass.states[entityId]?.attributes?.["device_class"]));

/** A lock, an alarm or a door: its slide is the design's alone. */
export const guardsHome = (hass: HassLike, entityId: string): boolean => ["lock", "alarm_control_panel"].includes(tileKind(entityId)) || isDoor(hass, entityId);

/** What a slide can set on a plain tile of this device, the first one first. */
export const slideSets = (hass: HassLike, entityId: string): SlideWay[] => setsOf(entityId).filter((one) => able(hass, entityId, one)).map(({ id, label }) => ({ id, label }));

/** What a slide on another tile can set on this device, the first one first. */
export const slideSetsAfar = (hass: HassLike, entityId: string): SlideWay[] =>
  isDoor(hass, entityId) ? [] : setsOf(entityId).filter((one) => onLive(one) && able(hass, entityId, one)).map(({ id, label }) => ({ id, label }));

/** Whether a plain tile of this device slides, with its level drawn. */
export function canSlide(hass: HassLike, entityId: string): boolean {
  const first = setsOf(entityId)[0];
  return first !== undefined && tileKind(entityId) !== "climate" && able(hass, entityId, first);
}

/** What the design does by itself, its slides under the table's own ids. */
export function lookDoes(hass: HassLike, entityId: string, look: Pick<TileLook, "face" | "control">): LookDoes {
  if (look.face === undefined) {
    const slides = look.control === "slider" || look.control === "speaker";
    const sets = slides ? slideSets(hass, entityId) : [];
    return {
      ...(sets[0] === undefined ? {} : { up: sets[0] }), ...(sets[1] === undefined || look.control !== "slider" ? {} : { side: sets[1] }),
      tap: TAPS[tileKind(entityId)] ?? "Its main action.", buttons: look.control !== WATCH_TILE_CONTROL_ABSENT && !slides, guarded: false,
    };
  }
  const { y, x, tap } = look.face;
  const way = (label: string | undefined, own: string): SlideWay | undefined => {
    if (label === undefined) return undefined;
    const set = setNamed(entityId, label);
    if (set !== undefined) return able(hass, entityId, set) ? { id: set.id, label: set.label } : undefined;
    return { id: own, label: /^Its own name/.test(label) ? "Level" : label };
  };
  const up = way(y?.label, LIVE_SLIDES.own.up), side = way(x?.label, LIVE_SLIDES.own.side);
  return {
    // One that sets the same both ways (a radiator) has the second under its own id.
    ...(up === undefined ? {} : { up }), ...(side === undefined ? {} : { side: side.id === up?.id ? { ...side, id: LIVE_SLIDES.own.side } : side }),
    tap: tap ?? "", guarded: [y, x].some((axis) => axis != null && LIVE_SLIDES.guards.includes(axis.label)),
    buttons: /\b[Aa] tap on a |^Each key /.test(tap ?? "") || /(^|[.;] )(?!On:|Off:|Open:|Closed:|Wide:|Low:|Else:|Elsewhere:|A sensor|The name:|A plant|For a)[^.:]{1,40}:/.test(tap ?? ""),
  };
}

// ── hold and slide, the same on every tile ──────────────────────────────

/** The tile key: `{on, up, side}`, and `upOn`, `sideOn` for a way that sets
 * another device (`SLIDE_DEVICE`). A tile without it does what its design does,
 * and a plain one what its `tileControl` says. */
export const SLIDE_KEY = LIVE_SLIDES.key;
export const SLIDE_OWN = LIVE_SLIDES.own;
export const SLIDE_NONE: SlideWay = { id: LIVE_SLIDES.none, label: "Nothing" };

/** The way id of another device. */
export const SLIDE_DEVICE = "device";

/** Another device, and which of its things a slide sets (an id of the table). */
export interface SlideDevice { entityId: string; sets: string; name?: string }
export interface Slide { on: boolean; up: string; side: string; upOn?: SlideDevice; sideOn?: SlideDevice }
/** The key a way's other device is under. */
export const slideOnKey = (way: "up" | "side"): "upOn" | "sideOn" => (way === "up" ? "upOn" : "sideOn");

function readDevice(raw: unknown): SlideDevice | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const { entityId, sets, name } = raw as Record<string, unknown>;
  if (typeof entityId !== "string" || !/^[a-z0-9_]+\.[a-z0-9_]+$/i.test(entityId) || typeof sets !== "string" || sets === "") return undefined;
  return { entityId, sets, ...(typeof name === "string" && name !== "" ? { name } : {}) };
}

/** The tile's own, with a way it does not name left out. Undefined for none, or
 * one no app reads. */
export function slideStored(tile: object): Pick<Slide, "on"> & Partial<Slide> | undefined {
  const raw = (tile as Record<string, unknown>)[SLIDE_KEY];
  if (typeof raw !== "object" || raw === null || typeof (raw as { on?: unknown }).on !== "boolean") return undefined;
  const { on, up, side, upOn, sideOn } = raw as { on: boolean } & Record<string, unknown>;
  const overUp = up === SLIDE_DEVICE ? readDevice(upOn) : undefined, overSide = side === SLIDE_DEVICE ? readDevice(sideOn) : undefined;
  return {
    on, ...(typeof up === "string" && up !== "" ? { up } : {}), ...(typeof side === "string" && side !== "" ? { side } : {}),
    ...(overUp === undefined ? {} : { upOn: overUp }), ...(overSide === undefined ? {} : { sideOn: overSide }),
  };
}

export interface SlideSetup extends Slide {
  /** What its device can do and the design's own, without another device. */
  options: readonly SlideWay[];
  /** What each way sets on the tile without the key. */
  usual: { up: string; side: string };
  /** Its slides are the design's alone. */
  fixed: boolean;
  /** It is only what a new tile starts with, so no pick. */
  start: boolean;
}

/** What a tile in this design slides now, and what it could. Undefined where a
 * finger that slides has no part in it (two buttons, one speaker). */
export function slideSetup(hass: HassLike, tile: WatchPageTile, look: Pick<TileLook, "face" | "control">): SlideSetup | undefined {
  if (!touchable(tile)) return undefined;
  const entityId = tileEntityId(tile);
  const does = lookDoes(hass, entityId, look);
  const live = look.face !== undefined;
  const control = live ? LIVE_CONTROL : watchTileControl(tile);
  if (!live && control !== "slider" && control !== WATCH_TILE_CONTROL_ABSENT && control !== "player") return undefined;
  // One with no design of its own stands only on a plain tile.
  const able = slideSets(hass, entityId).filter((one) => !live || setsOf(entityId).some((set) => set.id === one.id && onLive(set)));
  const own = live ? [does.up, does.side].filter((one): one is SlideWay => one !== undefined) : [];
  const options = [...able, ...own.filter((one) => !able.some((other) => other.id === one.id))];
  const none = SLIDE_NONE.id;
  // A slider with no level to slide does nothing (a shade that only tilts).
  const slider = control === "slider" && canSlide(hass, entityId);
  const first: Slide = own.length > 0 ? { on: true, up: does.up?.id ?? none, side: does.side?.id ?? none }
    // A slider from before slides one way.
    : slider ? { on: true, up: options[0]!.id, side: none }
    : { on: false, up: options[0]?.id ?? none, side: options[1]?.id ?? none };
  const usual = first.on ? { up: first.up, side: first.side } : { up: none, side: none };
  const door = isDoor(hass, entityId), always = does.guarded || (guardsHome(hass, entityId) && !door), start = slideIsStart(hass, tile);
  // A door that has a slide from before keeps it until it is turned off.
  const stored = always ? undefined : slideStored(tile);
  if (stored === undefined) return { ...first, usual, options, fixed: always || (door && !first.on), start };
  const read = (id: string | undefined, or: string, on: SlideDevice | undefined): string => {
    if (id === undefined) return or;
    if (id === none) return id;
    if (id === SLIDE_DEVICE) return on !== undefined && !isDoor(hass, on.entityId) && setsOf(on.entityId).some((set) => set.id === on.sets && onLive(set)) ? id : none;
    const known = id === LIVE_SLIDES.own.up ? does.up?.id : id === LIVE_SLIDES.own.side ? (live ? does.side?.id : undefined) : id;
    if (known !== undefined && options.some((one) => one.id === known)) return known;
    // A thing of the table this device cannot do sets nothing; a word this
    // panel does not know is what the design does.
    return setsOf(entityId).some((set) => set.id === id) ? none : or;
  };
  const up = read(stored.up, own.length > 0 || slider ? first.up : none, stored.upOn), side = read(stored.side, own.length > 0 ? first.side : none, stored.sideOn);
  const on = stored.on && (up !== none || side !== none);
  return {
    on, up, side, usual, options, fixed: door && !on, start,
    ...(up === SLIDE_DEVICE ? { upOn: stored.upOn! } : {}), ...(side === SLIDE_DEVICE ? { sideOn: stored.sideOn! } : {}),
  };
}

/** The design a tile is in on its page. */
export function lookOf(hass: HassLike, tile: WatchPageTile): Pick<TileLook, "face" | "control"> {
  const face = liveTileFace(tile, liveEntityOf(hass, tileEntityId(tile)));
  return { control: watchTileControl(tile), ...(face === undefined ? {} : { face }) };
}

/** The same for a tile as it is on its page. */
export const tileSlide = (hass: HassLike, tile: WatchPageTile): SlideSetup | undefined => slideSetup(hass, tile, lookOf(hass, tile));

/** A way that sets something else. What it sets now goes to the other way when
 * that one has the new thing: two ways never set the same. A tile whose slides
 * are off sets nothing the other way. */
export function withSlideWay(now: Slide, way: "up" | "side", id: string, device?: SlideDevice): Slide {
  const other = way === "up" ? "side" : "up", none = SLIDE_NONE.id;
  const from: Slide = now.on ? now : { on: false, up: none, side: none };
  const swaps = id !== none && id !== SLIDE_DEVICE && from[other] === id;
  const next: Record<"up" | "side", [string, SlideDevice | undefined]> = {
    [way]: [id, id === SLIDE_DEVICE ? device : undefined],
    [other]: swaps ? [from[way], from[slideOnKey(way)]] : [from[other], from[slideOnKey(other)]],
  } as Record<"up" | "side", [string, SlideDevice | undefined]>;
  return slideOf(next.up[0] !== none || next.side[0] !== none, next.up, next.side);
}

/** The key as it is stored. */
const slideOf = (on: boolean, [up, upOn]: readonly [string, SlideDevice | undefined], [side, sideOn]: readonly [string, SlideDevice | undefined]): Slide =>
  ({ on, up, side, ...(up === SLIDE_DEVICE && upOn !== undefined ? { upOn } : {}), ...(side === SLIDE_DEVICE && sideOn !== undefined ? { sideOn } : {}) });
/** What `setup` says, as the key. */
export const slideKept = (setup: Slide, on = setup.on): Slide => slideOf(on, [setup.up, setup.upOn], [setup.side, setup.sideOn]);

/** Whether the page's own switch means this tile: it has something to slide. */
export const slidesSome = (setup: SlideSetup): boolean => setup.options.length > 0 || setup.up !== SLIDE_NONE.id || setup.side !== SLIDE_NONE.id;

/** The switch the other way. One with nothing to slide starts with what the
 * device has. */
export function slideFlipped(now: SlideSetup): Slide {
  const some = now.up !== SLIDE_NONE.id || now.side !== SLIDE_NONE.id;
  return some ? slideKept(now, !now.on) : { on: now.options.length > 0, up: now.options[0]?.id ?? SLIDE_NONE.id, side: now.options[1]?.id ?? SLIDE_NONE.id };
}

/** The slide a new slider tile starts with: a second thing sideways, where the
 * device has one. Undefined where it has none, as the tile slides without it. */
export function slideStart(hass: HassLike, entityId: string): Slide | undefined {
  const [up, side] = canSlide(hass, entityId) && !isDoor(hass, entityId) ? slideSets(hass, entityId) : [];
  return up === undefined || side === undefined ? undefined : { on: true, up: up.id, side: side.id };
}

/** Whether a tile's slide is only that start, so another design brings its own. */
export function slideIsStart(hass: HassLike, tile: WatchPageTile): boolean {
  const stored = slideStored(tile), start = slideStart(hass, tileEntityId(tile));
  return stored !== undefined && start !== undefined && stored.on && stored.up === start.up && stored.side === start.side;
}

// ── the design to start with ────────────────────────────────────────────

/** The design a new tile starts in, the first of the list: the clean one of its
 * kind (`starts` of the table). */
export function bestLook(looks: TileLooks, entity: LiveEntity, found: readonly string[]): TileLook | undefined {
  const own = looks.plain.find((l) => l.name === OWN_DESIGN);
  const start = liveStart(entity, found);
  if (start.face !== undefined) return looks.live.find((l) => l.key === start.face!.id) ?? (liveFirstFace(entity, found) === undefined ? own : looks.live[0]) ?? own;
  return (start.control === undefined ? undefined : looks.plain.find((l) => l.control === start.control)) ?? own ?? looks.live[0];
}

/** The one design whose every part a person sets. */
export const OWN_DESIGN = "Solid";

/** The plain tile is one design: a slider where the device has something to
 * slide, and a button where not. */
export function onePlain(hass: HassLike, entityId: string, looks: TileLooks): TileLooks {
  const slide = looks.plain.find((l) => l.control === "slider"), button = looks.plain.find((l) => l.control === WATCH_TILE_CONTROL_ABSENT);
  const one = slide !== undefined && canSlide(hass, entityId) && !isDoor(hass, entityId) ? slide : button ?? slide;
  if (one === undefined) return looks;
  return { ...looks, plain: [{ ...one, name: OWN_DESIGN }, ...looks.plain.filter((l) => l !== slide && l !== button)] };
}

export type Way = "tap" | "up" | "side" | "hold" | "slide" | "device";
const PATHS: Readonly<Record<Way, TemplateResult>> = {
  up: svg`<path d="M8 2v12M4.8 5 8 1.8 11.2 5M4.8 11 8 14.2 11.2 11"/>` as unknown as TemplateResult,
  side: svg`<path d="M2 8h12M5 4.8 1.8 8 5 11.2M11 4.8 14.2 8 11 11.2"/>` as unknown as TemplateResult,
  tap: svg`<circle cx="8" cy="8" r="2.4" fill="currentColor" stroke="none"/><circle cx="8" cy="8" r="5.6"/>` as unknown as TemplateResult,
  hold: svg`<circle cx="8" cy="8" r="2.4" fill="currentColor" stroke="none"/><path d="M8 1.9a6.1 6.1 0 1 1-6.1 6.1" stroke-width="2"/>` as unknown as TemplateResult,
  slide: svg`<circle cx="8" cy="8" r="2.2" fill="currentColor" stroke="none"/><path d="M8 4V1.6M8 14.4V12M4 8H1.6M14.4 8H12"/>` as unknown as TemplateResult,
  device: svg`<path d="M2.5 7.5 8 2.8l5.5 4.7M4 6.6v6.6h8V6.6"/>` as unknown as TemplateResult,
};
export const wayIcon = (way: Way): TemplateResult => html`<svg class="way" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[way]}</svg>`;

/** What stands under a design with no slide and no buttons of its own. */
export const JUST_TAP = "Just tap";

/** Under a design's name: what it does. */
export function doesLine(d: LookDoes): TemplateResult {
  const slides = d.up !== undefined || d.side !== undefined;
  return html`<span class="tl-does">${d.up === undefined ? nothing : html`<span>${wayIcon("up")}${d.up.label}</span>`}${d.side === undefined || d.side.label === d.up?.label ? nothing : html`<span>${wayIcon("side")}${d.side.label}</span>`}${slides ? nothing : html`<span>${wayIcon("tap")}${d.buttons ? "Tap its buttons" : JUST_TAP}</span>`}</span>`;
}

/** The same settings host, for another tile. The host's fields are getters, so a copy or an assign loses or breaks them. */
export const hostFor = <H extends object>(host: H, tile: { id?: unknown }): H =>
  Object.create(host, { tile: { value: tile, enumerable: true }, tileId: { value: String(tile.id), enumerable: true } }) as H;
