// What a tap, a slide and a hold do on a tile, the same four rows whatever its
// design: what each does now, what it could, in which words, and what a pick
// writes (`tapDoes`, `holdDoes`, `slide`; app repo
// docs/tile_touch_contract_2026-12.md). The apps have the same rules. What a
// slide reads and writes is `look-does.ts`. Without any drawing.

import type { HassLike } from "../ha-api.js";
import { joinWords } from "./devices.js";
import { LIVE_SLIDES, type LiveFace, isLiveEntityId, isLiveTile } from "./live-tiles.js";
import {
  SLIDE_DEVICE, SLIDE_KEY, SLIDE_NONE, SLIDE_OWN, type SlideDevice, type SlideSetup, type SlideWay,
  guardsHome, isDoor, lookDoes, lookOf, slideOnKey, slideSetsAfar, slideSetup, slideStored, touchable,
} from "./look-does.js";
import { type WatchPageTile, type WatchPagesDocument, isJsonObject, tileEntityId, tileKind } from "./model.js";
import { watchTileControlFits } from "./tile-control-model.js";
import {
  editTile, isWatchTriggerMode, isWatchTriggerTarget, watchSingleTapSettings, watchTapActionLabel, watchTileKindEntry, watchTriggerModes, withOptional, withoutKey,
} from "./tile-settings-model.js";

export { touchable };

export const TAP_KEY = "tapDoes";
export const HOLD_KEY = "holdDoes";
/** The tap an older app reads. */
const OLD_TAP_KEY = "singleTapAction";

export const QUICK_MENU = "quickMenu";
export const NOTHING = "none";
/** Another device, for a tap, a hold and a slide. */
export const DEVICE = SLIDE_DEVICE;
const CONTROLS = "openControl";
/** The usual of a design that does something no action says. */
export const USUAL = "";

export type Press = "tap" | "hold";
export type SlideSide = "up" | "side";
const PRESS_KEY: Readonly<Record<Press, string>> = { tap: TAP_KEY, hold: HOLD_KEY };

export interface TouchDoes { do: string; entityId?: string; mode?: string; name?: string }
export interface TouchChoice { value: string; label: string; usual?: boolean }

export const TOUCH_WORDS = {
  tap: "Tap", up: "Slide up or down", side: "Slide left or right", hold: "Keep holding",
  slideHint: "After a short hold", does: "It does", sets: "Sets", usual: "Usual", back: "Back to the usual",
  buttons: "Its buttons keep their own taps. This is for the rest of the tile.",
  guarded: "The slide of a lock or a door stays as it is, so nothing opens by accident.",
  unslid: "A lock or a door has no slide, so nothing opens by accident.",
  either: "Left or right does the same while it is set to Nothing.",
  small: "Make the tile bigger to slide on it.",
} as const;

// ── words ────────────────────────────────────────────────────────────────

const TOGGLE_WORDS: Readonly<Record<string, string>> = {
  ...Object.fromEntries(["light", "switch", "fan", "input_boolean", "climate", "humidifier", "siren", "remote", "water_heater", "automation"].map((kind) => [kind, "Turn on or off"])),
  cover: "Open or close", valve: "Open or close", lock: "Lock or unlock", media_player: "Play or pause", vacuum: "Start or stop", lawn_mower: "Start or stop", timer: "Start or pause",
};

/** What a pick is called on a tile of this entity. */
export function touchWords(entityId: string, value: string): string {
  switch (value) {
    case USUAL: return TOUCH_WORDS.usual;
    case CONTROLS: return "Open controls";
    case NOTHING: return "Nothing";
    case QUICK_MENU: return "Quick menu";
    case DEVICE: return "Another device…";
    case "toggle": if (Object.hasOwn(TOGGLE_WORDS, tileKind(entityId))) return TOGGLE_WORDS[tileKind(entityId)]!;
  }
  return watchTapActionLabel(watchTileKindEntry({ entityId } as WatchPageTile), value);
}

// ── another device ───────────────────────────────────────────────────────

const MODES: Readonly<Record<string, readonly string[]>> = {
  scene: ["activate"], script: ["run"], automation: ["trigger"], button: ["press"], input_button: ["press"],
  lock: ["toggle", "lock", "unlock"], cover: ["toggle", "open", "close", "stop"], valve: ["toggle", "open", "close", "stop"],
  media_player: ["playPause", "nextTrack", "previousTrack", "mute"], vacuum: ["start", "pause", "returnToBase"], lawn_mower: ["start", "pause", "dock"],
};
const MODES_ELSE = ["toggle", "turnOn", "turnOff"] as const;

/** What a mode of another device is called. */
export function modeWords(entityId: string, mode: string): string {
  if (mode === "toggle") return touchWords(entityId, "toggle");
  if (mode === "playPause") return "Play or pause";
  if (mode === "mute") return "Mute";
  return watchTriggerModes(tileKind(entityId)).find((one) => one.value === mode)?.label ?? mode;
}

/** What another device can do from a tap or a hold, the first one the one a new
 * pick has. None for a kind a trigger does nothing sensible with. */
export function deviceModes(entityId: string): TouchChoice[] {
  if (!isWatchTriggerTarget(entityId)) return [];
  const known = watchTriggerModes(tileKind(entityId)).map((one) => one.value);
  return (MODES[tileKind(entityId)] ?? MODES_ELSE).filter((mode) => known.includes(mode)).map((value) => ({ value, label: modeWords(entityId, value) }));
}

/** Whether a tap or a hold can act on this device. */
export const pressTakes = (entityId: string): boolean => deviceModes(entityId).length > 0;
/** Whether a slide can set something on this device. */
export const slideTakes = (hass: HassLike, entityId: string): boolean => slideSetsAfar(hass, entityId).length > 0;

// ── reading ──────────────────────────────────────────────────────────────

/** What a person picked for a tap or a hold. A word nobody here knows, or one
 * the kind does not have, is none. */
export function pressStored(tile: WatchPageTile, press: Press): TouchDoes | undefined {
  const raw = tile[PRESS_KEY[press]];
  if (!isJsonObject(raw) || typeof raw.do !== "string" || !touchable(tile)) return undefined;
  const text = (key: string) => (typeof raw[key] === "string" && raw[key] !== "" ? { [key]: raw[key] } : {});
  if (raw.do === DEVICE) {
    if (typeof raw.entityId !== "string" || !/^[a-z0-9_]+\.[a-z0-9_]+$/i.test(raw.entityId)) return undefined;
    if (raw.mode != null && !isWatchTriggerMode(raw.mode)) return undefined;
    return { do: DEVICE, entityId: raw.entityId, mode: "toggle", ...text("mode"), ...text("name") };
  }
  // A tile of the app's own has no device to do something with.
  if (isLiveEntityId(tileEntityId(tile))) return raw.do === NOTHING ? { do: NOTHING } : undefined;
  return raw.do === QUICK_MENU || watchTileKindEntry(tile).tapActions.includes(raw.do) ? { do: raw.do } : undefined;
}

const PLAIN_TAPS = /^(turns it on or off|plays or pauses)\.?$/i;

/** What a tap does while nothing is picked: an action, or `USUAL` with the
 * sentence of its design (`face`). */
export function usualTap(tile: WatchPageTile, face: LiveFace | undefined): { value: string; says?: string } {
  if (!isLiveTile(tile)) return { value: watchTileKindEntry(tile).absentTap };
  const says = (face?.tap ?? "").trim();
  const beside = /(?:^|\s)Elsewhere:\s*(.+)$/i.exec(says)?.[1] ?? says;
  if (PLAIN_TAPS.test(beside.trim()) && !isLiveEntityId(tileEntityId(tile)) && watchTileKindEntry(tile).tapActions.includes("toggle")) return { value: "toggle" };
  return { value: USUAL, ...(says === "" ? {} : { says }) };
}

/** One row for a tap or a hold: what it does, what it does by itself, and the
 * menu. */
export interface PressRow {
  press: Press;
  value: string;
  usual: string;
  /** The device a pick acts on. */
  device?: TouchDoes;
  options: TouchChoice[];
  /** The design's sentence, where the usual is only called so. */
  says?: string;
}

export function pressRow(tile: WatchPageTile, press: Press, face: LiveFace | undefined): PressRow {
  const entityId = tileEntityId(tile), own = isLiveEntityId(entityId);
  const { value: usual, says } = press === "tap" ? usualTap(tile, face) : { value: own ? USUAL : CONTROLS, says: undefined };
  const picked = pressStored(tile, press);
  const old = press === "tap" && !isLiveTile(tile) && typeof tile[OLD_TAP_KEY] === "string" ? watchSingleTapSettings(tile).resolved : undefined;
  const others = own ? [] : [...new Set([...watchTileKindEntry(tile).tapActions, QUICK_MENU])].filter((one) => one !== NOTHING);
  return {
    press, usual, value: picked?.do ?? old ?? usual,
    ...(picked?.do === DEVICE ? { device: picked } : {}), ...(says === undefined ? {} : { says }),
    options: [usual, ...[...others, DEVICE, NOTHING].filter((one) => one !== usual)].map((value) => ({ value, label: touchWords(entityId, value), ...(value === usual ? { usual: true } : {}) })),
  };
}

/** One row for a slide. */
export interface SlideRow { side: SlideSide; value: string; usual: string; device?: SlideDevice; options: TouchChoice[] }

export function slideRow(setup: SlideSetup, side: SlideSide): SlideRow {
  const value = setup.on ? setup[side] : SLIDE_NONE.id, usual = setup.usual[side], device = setup[slideOnKey(side)];
  // A design that sets one thing both ways has it twice: each way lists its own.
  const own = setup.options.filter((o) => o.id === value || o.id === usual || !setup.options.some((other) => other !== o && other.label === o.label && (o.id === SLIDE_OWN.side) === (side === "up")));
  return {
    side, value, usual, ...(value === DEVICE && device !== undefined ? { device } : {}),
    options: [...own, { id: DEVICE, label: touchWords("", DEVICE) }, SLIDE_NONE].map(({ id, label }: SlideWay) => ({ value: id, label, ...(id === usual ? { usual: true } : {}) })),
  };
}

/** The four rows of a tile and the lines under them. Undefined for a tile that
 * is no device. */
export interface TouchRows {
  tap: PressRow;
  hold: PressRow;
  /** Absent where a finger that slides has no part in the tile. */
  slide?: SlideSetup;
  /** Parts of the design are buttons with taps of their own. */
  buttons: boolean;
  /** It is a lock, an alarm or a door. */
  guarded: boolean;
  /** It is too small to slide on. */
  small: boolean;
  /** Something is not the usual. */
  changed: boolean;
}

export function touchRows(hass: HassLike, tile: WatchPageTile): TouchRows | undefined {
  if (!touchable(tile)) return undefined;
  const entityId = tileEntityId(tile), live = isLiveTile(tile), look = lookOf(hass, tile);
  const tap = pressRow(tile, "tap", look.face), hold = pressRow(tile, "hold", look.face), slide = slideSetup(hass, tile, look);
  return {
    tap, hold, ...(slide === undefined ? {} : { slide }),
    buttons: (!live || look.face !== undefined) && lookDoes(hass, entityId, look).buttons, guarded: guardsHome(hass, entityId),
    small: !live && slide !== undefined && !slide.fixed && !watchTileControlFits("slider", Number(tile.colSpan) || 1, Number(tile.rowSpan) || 1),
    changed: tap.value !== tap.usual || hold.value !== hold.usual || slideChanged(tile, slide),
  };
}

/** Whether a slide is not the usual. The two ways a new tile starts with are no
 * pick. */
function slideChanged(tile: WatchPageTile, setup: SlideSetup | undefined): boolean {
  if (setup === undefined || setup.start || slideStored(tile) === undefined) return false;
  return (["up", "side"] as const).some((side) => (setup.on ? setup[side] : SLIDE_NONE.id) !== setup.usual[side]);
}

// ── what an older app does not do ────────────────────────────────────────

/** What of a tile's picks an older app passes over: `touch` needs one that reads
 * `tapDoes`, `slides` one that reads `slide`. */
export function touchNeeds(tile: WatchPageTile, rows: TouchRows): { touch: boolean; slides: boolean } {
  const { tap, hold, slide } = rows;
  // The old key says the same tap, on a tile that has no design of its own.
  const oldTap = !isLiveTile(tile) && tile[OLD_TAP_KEY] === tap.value;
  const slid = slideChanged(tile, slide);
  const far = slid && slide!.on && (slide!.up === DEVICE || slide!.side === DEVICE);
  // An older app reads `slide` only on the kinds of the table.
  const fresh = slid && (far || !SLIDE_KINDS.has(tileKind(tileEntityId(tile))));
  return { touch: (tap.value !== tap.usual && !oldTap) || hold.value !== hold.usual || fresh, slides: slid };
}

const SLIDE_KINDS: ReadonlySet<string> = new Set(LIVE_SLIDES.sets.flatMap((set) => set.domains));

/** The line under the rows. */
export function touchOldNote(names: readonly string[]): string | undefined {
  const all = [...new Set(names)];
  if (all.length === 0) return undefined;
  return `${joinWords(all)} ${all.length === 1 ? "needs" : "need"} a newer HouseLit for this. Until then the tile works the old way there.`;
}

// ── asking first ─────────────────────────────────────────────────────────

/** Whether a pick opens a lock, a garage door, a gate or a door. */
function opensHome(hass: HassLike, tile: WatchPageTile, does: TouchDoes): boolean {
  const far = does.do === DEVICE;
  const id = far ? does.entityId! : tileEntityId(tile);
  if (tileKind(id) !== "lock" && !isDoor(hass, id)) return false;
  return (far ? ["toggle", "open", "unlock"] : ["toggle", "openCover", "unlockEntity"]).includes(far ? does.mode! : does.do);
}

/** Whether the tile asks before it runs while nothing says whether it does. A
 * design's own tap asks where the design wants it. */
export function asksByItself(hass: HassLike, tile: WatchPageTile): boolean {
  const byKind = watchTileKindEntry(tile).defaultRequiresConfirmation;
  if (!touchable(tile)) return byKind;
  const picked = (["tap", "hold"] as const).flatMap((press) => {
    // A plain tile's own tap opens a door as one that was picked does.
    const does = pressStored(tile, press) ?? (press === "tap" && !isLiveTile(tile) ? { do: watchSingleTapSettings(tile).resolved } : undefined);
    return does === undefined ? [] : [does];
  });
  return (byKind && (!isLiveTile(tile) || picked.length > 0)) || picked.some((does) => opensHome(hass, tile, does));
}

// ── writing ──────────────────────────────────────────────────────────────

/** A tap or a hold set to `does`; the usual (undefined) clears it. A tap an
 * older app knows is written for it too. */
export function setPress(document: WatchPagesDocument, pageId: string, tileId: string, press: Press, does: TouchDoes | undefined): WatchPagesDocument {
  return editTile(document, pageId, tileId, (tile) => {
    if (!touchable(tile)) return tile;
    const next = withOptional(tile, PRESS_KEY[press], does === undefined ? undefined : { ...does });
    if (press === "hold") return next;
    const old = does !== undefined && does.do !== DEVICE && !isLiveEntityId(tileEntityId(tile)) && watchTileKindEntry(tile).tapActions.includes(does.do);
    return withOptional(next, OLD_TAP_KEY, old ? does.do : undefined);
  });
}

/** The pick of a device for a tap or a hold: the first thing it can do. */
export function deviceDoes(entityId: string, name: string | undefined): TouchDoes {
  return { do: DEVICE, entityId, mode: deviceModes(entityId)[0]?.value ?? "toggle", ...(name === undefined ? {} : { name }) };
}

/** Every touch back to the usual. */
export function clearTouches(document: WatchPagesDocument, pageId: string, tileId: string): WatchPagesDocument {
  return editTile(document, pageId, tileId, (tile) => [TAP_KEY, OLD_TAP_KEY, HOLD_KEY, SLIDE_KEY].reduce(withoutKey, tile));
}

/** A plain tile with a tap of its own that gets a live design keeps the tap. */
export function keepTap(document: WatchPagesDocument, pageId: string, tileId: string, was: WatchPageTile): WatchPagesDocument {
  const tap = was[OLD_TAP_KEY];
  if (isLiveTile(was) || !touchable(was) || typeof tap !== "string" || was[TAP_KEY] !== undefined || !watchTileKindEntry(was).tapActions.includes(tap)) return document;
  return editTile(document, pageId, tileId, (tile) => withOptional(tile, TAP_KEY, { do: tap }));
}

// ── several tiles ────────────────────────────────────────────────────────

/** One row for several tiles: only what all of them can do, and their value when
 * they share it (undefined: Mixed). Where each has another usual, all of them at
 * it are on "Usual", and picking that gives each its own. */
export interface SharedRow { value: string | undefined; options: TouchChoice[]; device?: { entityId: string; name?: string; mode?: string; sets?: string } }

export function sharedRow(rows: readonly (PressRow | SlideRow)[]): SharedRow {
  const first = rows[0]!;
  const oneUsual = rows.every((row) => row.usual === first.usual);
  const said = (value: string) => rows.map((row) => row.options.find((o) => o.value === value));
  const options = first.options.flatMap((o): TouchChoice[] => {
    const all = said(o.value), oneWord = all.every((one) => one?.label === o.label);
    // Two designs' own slides are not the same thing. Lights turn on and shades
    // open: the one word for both.
    if (all.some((one) => one === undefined) || (!oneWord && o.value !== "toggle")) return [];
    return [{ value: o.value, label: oneWord ? o.label : "Toggle", ...(oneUsual && o.value === first.usual ? { usual: true } : {}) }];
  });
  if (!oneUsual && !options.some((o) => o.value === USUAL)) options.unshift({ value: USUAL, label: TOUCH_WORDS.usual });
  const device = first.device;
  const same = rows.every((row) => row.value === first.value && JSON.stringify(row.device) === JSON.stringify(device));
  const value = !oneUsual && rows.every((row) => row.value === row.usual) ? USUAL : same && options.some((o) => o.value === first.value) ? first.value : undefined;
  return { value, options, ...(value === DEVICE && device?.entityId !== undefined ? { device: { ...device, entityId: device.entityId } } : {}) };
}
