// What a finger does on a design, in a word or two, and what a hold and a slide
// sets on a tile (`slide`). The facts are the designs' own (`live-tiles.json`:
// tap, y, x); what a slide can set on each kind of device is `slides` there,
// which the apps read the same way (`TileSlides`). Without any drawing but the
// small signs.

import { html, nothing, svg, type TemplateResult } from "lit";
import type { HassLike } from "../ha-api.js";
import { LIVE_CONTROL, LIVE_SLIDES, type LiveEntity, type LiveSlideSet, liveFirstFace, liveStart, liveTileFace } from "./live-tiles.js";
import { liveEntityOf } from "./live-home.js";
import { type WatchPageTile, tileEntityId, tileKind } from "./model.js";
import { WATCH_TILE_CONTROL_ABSENT, watchTileControl } from "./tile-control-model.js";
import type { TileLook, TileLooks } from "./tile-looks.js";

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

/** What a slide can set on a plain tile of this device, the first one first. */
export const slideSets = (hass: HassLike, entityId: string): SlideWay[] => setsOf(entityId).filter((one) => able(hass, entityId, one)).map(({ id, label }) => ({ id, label }));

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
    buttons: /\b[Aa] tap on a |^Each key /.test(tap ?? "") || /(^|[.;] )(?!On:|Off:|Wide:|Low:|Else:|Elsewhere:|A sensor|The name:|A plant|For a)[^.:]{1,40}:/.test(tap ?? ""),
  };
}

// ── hold and slide, the same on every tile ──────────────────────────────

/** The tile key: `{on, up, side}`. A tile without it does what its design does,
 * and a plain one what its `tileControl` says. */
export const SLIDE_KEY = LIVE_SLIDES.key;
export const SLIDE_OWN = LIVE_SLIDES.own;
export const SLIDE_NONE: SlideWay = { id: LIVE_SLIDES.none, label: "Nothing" };

export interface Slide { on: boolean; up: string; side: string }
/** The tile's own, with a way it does not name left out. Undefined for none, or
 * one no app reads. */
export function slideStored(tile: object): { on: boolean; up?: string; side?: string } | undefined {
  const raw = (tile as Record<string, unknown>)[SLIDE_KEY];
  if (typeof raw !== "object" || raw === null || typeof (raw as { on?: unknown }).on !== "boolean") return undefined;
  const { on, up, side } = raw as { on: boolean; up?: unknown; side?: unknown };
  return { on, ...(typeof up === "string" && up !== "" ? { up } : {}), ...(typeof side === "string" && side !== "" ? { side } : {}) };
}

export interface SlideSetup extends Slide {
  options: readonly SlideWay[];
  /** Its slides are the design's alone. */
  fixed: boolean;
}

/** What a tile in this design slides now, and what it could. Undefined where
 * there is nothing to slide. */
export function slideSetup(hass: HassLike, tile: WatchPageTile, look: Pick<TileLook, "face" | "control">): SlideSetup | undefined {
  const now = readSetup(hass, tile, look);
  return now !== undefined && !now.on && isDoor(hass, tileEntityId(tile)) ? { ...now, fixed: true } : now;
}

function readSetup(hass: HassLike, tile: WatchPageTile, look: Pick<TileLook, "face" | "control">): SlideSetup | undefined {
  const entityId = tileEntityId(tile);
  const does = lookDoes(hass, entityId, look);
  const live = look.face !== undefined;
  const control = live ? LIVE_CONTROL : watchTileControl(tile);
  // A slider with no level to slide does nothing (a shade that only tilts).
  if (control === "slider" && !canSlide(hass, entityId)) return undefined;
  if (!live && control !== "slider" && control !== WATCH_TILE_CONTROL_ABSENT && control !== "player") return undefined;
  // One with no design of its own stands only on a plain tile.
  const able = slideSets(hass, entityId).filter((one) => !live || setsOf(entityId).find((set) => set.id === one.id)!.face !== undefined);
  const own = live ? [does.up, does.side].filter((one): one is SlideWay => one !== undefined) : [];
  const options = [...able, ...own.filter((one) => !able.some((other) => other.id === one.id))];
  if (options.length === 0) return undefined;
  const second = options[1]?.id ?? SLIDE_NONE.id;
  const first: Slide = own.length > 0 ? { on: true, up: does.up?.id ?? SLIDE_NONE.id, side: does.side?.id ?? SLIDE_NONE.id }
    // A slider from before slides one way.
    : control === "slider" ? { on: true, up: options[0]!.id, side: SLIDE_NONE.id }
    : { on: false, up: options[0]!.id, side: second };
  const fixed = does.guarded || setsOf(entityId).length === 0;
  const stored = fixed ? undefined : slideStored(tile);
  if (stored === undefined) return { ...first, options, fixed };
  const read = (id: string | undefined, or: string): string => {
    if (id === undefined) return or;
    if (id === SLIDE_NONE.id) return id;
    const known = id === LIVE_SLIDES.own.up ? does.up?.id : id === LIVE_SLIDES.own.side ? (live ? does.side?.id : undefined) : id;
    if (known !== undefined && options.some((one) => one.id === known)) return known;
    // A thing of the table this device cannot do sets nothing; a word this
    // panel does not know is what the design does.
    return setsOf(entityId).some((set) => set.id === id) ? SLIDE_NONE.id : or;
  };
  const up = read(stored.up, own.length > 0 || control === "slider" ? first.up : SLIDE_NONE.id), side = read(stored.side, own.length > 0 ? first.side : SLIDE_NONE.id);
  return { on: stored.on && (up !== SLIDE_NONE.id || side !== SLIDE_NONE.id), up, side, options, fixed };
}

/** The same for a tile as it is on its page. */
export function tileSlide(hass: HassLike, tile: WatchPageTile): SlideSetup | undefined {
  const control = watchTileControl(tile);
  if (control !== LIVE_CONTROL) return slideSetup(hass, tile, { control });
  const face = liveTileFace(tile, liveEntityOf(hass, tileEntityId(tile)));
  return face === undefined ? undefined : slideSetup(hass, tile, { control, face });
}

/** What a way sets now goes to the other one: two ways never set the same. */
export function withSlideWay(now: SlideSetup, way: "up" | "side", id: string): Slide {
  const other = way === "up" ? "side" : "up";
  const next = { on: now.on, up: now.up, side: now.side, [way]: id, ...(id !== SLIDE_NONE.id && now[other] === id ? { [other]: now[way] } : {}) } as Slide;
  return { ...next, on: now.on && (next.up !== SLIDE_NONE.id || next.side !== SLIDE_NONE.id) };
}

/** The switch the other way. One with nothing to slide starts with what the
 * device has. */
export function slideFlipped(now: SlideSetup): Slide {
  const some = now.up !== SLIDE_NONE.id || now.side !== SLIDE_NONE.id;
  return some ? { on: !now.on, up: now.up, side: now.side } : { on: true, up: now.options[0]!.id, side: now.options[1]?.id ?? SLIDE_NONE.id };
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
export const OWN_DESIGN = "Simple tile";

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
