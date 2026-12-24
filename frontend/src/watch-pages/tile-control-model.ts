// What a tile is under the finger (`tileControl`): a button, its own slider,
// two buttons, or one of the music tiles. Both devices read it. Without any
// drawing: which kind offers which, how big a tile has to be, where the parts
// of each stand, and the setter. The apps read the same rules
// (`TileSliderRules`, `TileStepRules`, `TilePlayerRules`, `TileHubRules`).
//
// The table is `tile-styling.json` `tileControl`; the pictures are
// `one-look/control-faces.ts`.

import tileStyling from "./tile-styling.json";
import type { HassEntityState } from "../ha-api.js";
import { watchMusicHubSpeakerIds } from "./app-model.js";
import { REMOVE, setKey } from "./tile-settings-model.js";
import { isWatchTvRemote, type WatchSpecialStates } from "./special-model.js";
import { LIVE_CONTROL, LIVE_FACES, isLiveEntityId, isLiveTile, liveFacesFor } from "./live-tiles.js";
import { type WatchPageTile, type WatchPagesDocument, tileEntityId, tileKind } from "./model.js";

/** One choice of the card, with the words for it on this kind. */
export interface WatchTileControlChoice {
  value: string;
  label: string;
}

const CONTROL = tileStyling.tileControl as {
  key: "tileControl";
  absent: string;
  labels: Record<string, string>;
  kinds: Record<string, string[]>;
  kindLabels: Record<string, Record<string, string>>;
  slider: { minColumns: number; minRows: number };
};

/** What a tile without the key is. */
export const WATCH_TILE_CONTROL_ABSENT = CONTROL.absent;

/** The kinds with a choice, as the table has them. */
export const WATCH_TILE_CONTROL_KINDS: readonly string[] = Object.keys(CONTROL.kinds);

/** The smallest tile drawn as a slider. */
export const WATCH_TILE_SLIDER_MIN = { columns: CONTROL.slider.minColumns, rows: CONTROL.slider.minRows } as const;

/** What a tile of this kind can be, Button first; none for a kind with no
 * choice. */
export function watchTileControlChoices(kind: string): readonly WatchTileControlChoice[] {
  if (!Object.hasOwn(CONTROL.kinds, kind)) return [];
  const own = Object.hasOwn(CONTROL.kindLabels, kind) ? CONTROL.kindLabels[kind]! : {};
  return [CONTROL.absent, ...CONTROL.kinds[kind]!].map((value) => ({ value, label: own[value] ?? CONTROL.labels[value] ?? value }));
}

/** The kinds of entity a live tile is for, by the table of faces. */
const LIVE_DOMAINS: ReadonlySet<string> = new Set(LIVE_FACES.flatMap((face) => face.fits.flatMap((fit) => fit.domains ?? [])));

/** Whether a tile of this entity can be a live tile. The kind alone says it:
 * which faces it has is `liveFacesFor`. */
export function watchTileCanBeLive(entityId: string): boolean {
  return isLiveEntityId(entityId) || LIVE_DOMAINS.has(tileKind(entityId));
}

/** What "Works as" offers this tile: its live tile first, then what its kind
 * can be. None for a tile with one way only: a live tile with no entity, and
 * a kind with neither. */
export function watchTileControlOffers(tile: WatchPageTile, states?: WatchSpecialStates): readonly WatchTileControlChoice[] {
  const entityId = tileEntityId(tile);
  if (isLiveEntityId(entityId)) return [];
  const others = watchTileHasControl(tile, states) ? watchTileControlChoices(tileKind(entityId)) : [];
  // A sensor of words has no live tile, though its kind has.
  const entity = states !== undefined && Object.hasOwn(states, entityId) ? states[entityId] : undefined;
  const fits = entity === undefined ? watchTileCanBeLive(entityId)
    : liveFacesFor({ entity_id: entityId, state: String(entity.state ?? ""), attributes: entity.attributes ?? {} }).length > 0;
  if (!fits && !isLiveTile(tile)) return others;
  return [{ value: LIVE_CONTROL, label: CONTROL.labels[LIVE_CONTROL]! }, ...(others.length > 0 ? others : [{ value: CONTROL.absent, label: CONTROL.labels[CONTROL.absent]! }])];
}

/** Whether the tile has the card: a TV drawn as a remote has none. */
export function watchTileHasControl(tile: WatchPageTile, states?: WatchSpecialStates): boolean {
  const entityId = tileEntityId(tile);
  return watchTileControlChoices(tileKind(entityId)).length > 0 && !isWatchTvRemote(entityId, states);
}

/** What the tile is: the stored choice, else button. A value its kind does
 * not offer reads as button, as the apps read it. Whether a live tile has the
 * room and the face to be drawn as one is `liveFaceShown` in live-still.ts. */
export function watchTileControl(tile: WatchPageTile): string {
  const stored = tile.tileControl;
  if (isLiveTile(tile)) return watchTileCanBeLive(tileEntityId(tile)) ? LIVE_CONTROL : CONTROL.absent;
  return typeof stored === "string" && watchTileControlChoices(tileKind(tileEntityId(tile))).some((c) => c.value === stored) ? stored : CONTROL.absent;
}

/** Writes the choice, or removes the key for Button. A value the tile's kind
 * does not offer is refused. A live tile is made with `setLiveFace`; going back
 * from one keeps its `live` object, so the way back loses nothing. */
export function setWatchTileControl(document: WatchPagesDocument, pageId: string, tileId: string, control: string): WatchPagesDocument {
  return setKey(document, pageId, tileId, CONTROL.key, (tile) =>
    (control === LIVE_CONTROL ? (watchTileCanBeLive(tileEntityId(tile)) ? LIVE_CONTROL : undefined)
      : watchTileControlChoices(tileKind(tileEntityId(tile))).some((c) => c.value === control) || (control === CONTROL.absent && watchTileCanBeLive(tileEntityId(tile))) ? (control === CONTROL.absent ? REMOVE : control) : undefined));
}

// ── how big ──────────────────────────────────────────────────────────────

/** Whether a tile of this size has room for what it is (`fits` of each rule
 * in the app); a smaller one stays a button. */
export function watchTileControlFits(control: string, columns: number, rows: number): boolean {
  switch (control) {
    case "slider":
    case "speaker":
      return columns >= WATCH_TILE_SLIDER_MIN.columns && rows >= WATCH_TILE_SLIDER_MIN.rows;
    case "steps":
      return (columns >= 5 && rows >= 2) || (columns >= 4 && rows >= 3) || (columns >= 3 && rows >= 4);
    case "player":
      return (rows === 2 && columns >= 6) || (rows === 3 && columns >= 8) || (rows === 4 && columns >= 6) || (rows >= 5 && columns >= 4);
    default:
      return true;
  }
}

/** Whether the tile's settings and its size make it a slider, a speaker of a
 * group too. Its entity can still say no (`watchSliderTarget`). */
export function watchTileIsSlider(tile: WatchPageTile, colSpan: number, rowSpan: number): boolean {
  const control = watchTileControl(tile);
  return (control === "slider" || control === "speaker") && watchTileControlFits(control, colSpan, rowSpan);
}

// ── where the parts are ──────────────────────────────────────────────────

export interface WatchControlRect { x: number; y: number; width: number; height: number }

/** Where a tile's two buttons and its words stand (`TileStepRules.places`):
 * beside each other on a wide, low tile, under the words on a square one, at
 * both ends of a tall one. `minusFirst` puts the down button at the left. */
export function watchStepPlaces(width: number, height: number, minusFirst: boolean): {
  arrange: "side" | "foot" | "stack"; up: WatchControlRect; down: WatchControlRect; words: WatchControlRect;
} {
  const w = Math.max(1, width), h = Math.max(1, height);
  const order = (first: WatchControlRect, second: WatchControlRect) => (minusFirst ? { up: second, down: first } : { up: first, down: second });
  if (w / h >= 2.2) {
    const disc = Math.min(h * 0.68, w * 0.19);
    const inset = (h - disc) / 2, gap = disc * 0.16;
    const second = { x: w - Math.min(inset, h * 0.16) - disc, y: inset, width: disc, height: disc };
    const first = { ...second, x: second.x - disc - gap };
    const left = h * 0.2;
    return { arrange: "side", ...order(first, second), words: { x: left, y: 0, width: Math.max(0, first.x - gap - left), height: h } };
  }
  if (w / h >= 0.9) {
    const pad = Math.min(w, h) * 0.1, gap = pad * 0.7;
    const height = h * 0.36, width = (w - pad * 2 - gap) / 2;
    const first = { x: pad, y: h - pad - height, width, height };
    const second = { ...first, x: first.x + width + gap };
    return { arrange: "foot", ...order(first, second), words: { x: pad * 1.5, y: pad * 0.6, width: w - pad * 3, height: Math.max(0, first.y - pad) } };
  }
  const pad = w * 0.1;
  const each = Math.min(h * 0.27, w * 0.8);
  const up = { x: pad, y: pad, width: w - pad * 2, height: each };
  const down = { ...up, y: h - pad - each };
  return { arrange: "stack", up, down, words: { x: pad * 0.5, y: up.y + each, width: w - pad, height: down.y - up.y - each } };
}

export type WatchPlayerButton = "previous" | "playPause" | "next";

/** Where a player tile's art, words and buttons stand
 * (`TilePlayerRules.places`): a low bar, or the art over the whole tile. */
export function watchPlayerPlaces(width: number, height: number): {
  arrange: "bar" | "big"; art: WatchControlRect; words: WatchControlRect; slots: { button: WatchPlayerButton; rect: WatchControlRect }[];
} {
  const w = Math.max(1, width), h = Math.max(1, height);
  if (w / h >= 2.2) {
    const inset = h * 0.13, side = h - inset * 2;
    const buttons: WatchPlayerButton[] = w / h >= 7.5 ? ["previous", "playPause", "next"] : w / h >= 3.6 ? ["playPause", "next"] : ["playPause"];
    // Two or three buttons leave the title its room.
    const disc = Math.min(h * 0.68, w * (buttons.length === 1 ? 0.26 : 0.135)), gap = disc * 0.12;
    let x = w - h * 0.16 - disc;
    const slots: { button: WatchPlayerButton; rect: WatchControlRect }[] = [];
    for (const button of [...buttons].reverse()) {
      slots.unshift({ button, rect: { x, y: (h - disc) / 2, width: disc, height: disc } });
      x -= disc + gap;
    }
    const left = inset + side + h * 0.2;
    return {
      arrange: "bar",
      art: { x: inset, y: inset, width: side, height: side },
      words: { x: left, y: 0, width: Math.max(0, slots[0]!.rect.x - gap - left), height: h },
      slots,
    };
  }
  const play = Math.min(h * 0.28, w * 0.24), small = play * 0.78;
  const pad = Math.min(w, h) * 0.07, middle = h - pad - play / 2;
  const slot = (button: WatchPlayerButton, at: number, side: number) => ({ button, rect: { x: w * at - side / 2, y: middle - side / 2, width: side, height: side } });
  const top = middle - play / 2 - pad * 0.6;
  const words = Math.min(h * 0.32, w * 0.4);
  return {
    arrange: "big",
    art: { x: 0, y: 0, width: w, height: h },
    words: { x: pad * 1.4, y: top - words, width: w - pad * 2.8, height: words },
    slots: [slot("previous", 0.22, small), slot("playPause", 0.5, play), slot("next", 0.78, small)],
  };
}

// ── what each one says ───────────────────────────────────────────────────

/** Whether a light has a level to set (`TileSliderRules.dims`). */
export function watchLightDims(attributes: Readonly<Record<string, unknown>> | undefined): boolean {
  const modes = attributes?.supported_color_modes;
  if (!Array.isArray(modes) || modes.length === 0) return attributes?.color_mode !== "onoff";
  return modes.some((m) => m !== "onoff" && m !== "unknown");
}

/** What a slider tile shows now (`TileSliderTarget`): its level, 0 to 100,
 * its words, and whether its colour is quiet (a player that does not play). */
export interface WatchSliderTarget {
  level: number;
  words: string;
  quiet: boolean;
  /** Whether a player that is on plays, for its play and pause button. */
  playing?: boolean;
}

const finite = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
const clamp = (v: number, low = 0) => Math.min(100, Math.max(low, v));

/** What the entity gives a slider to set, as the apps read it
 * (`TileSliderTarget`): a light's brightness, a fan's speed, how far a cover
 * or valve is open, a player's volume. Undefined for one with no level (an
 * on and off light, a fan with no speeds, a cover that only opens and
 * closes, a player that takes no volume): its tile stays a button. */
export function watchSliderTarget(kind: string, rawState: unknown, attributes: Readonly<Record<string, unknown>> | undefined): WatchSliderTarget | undefined {
  const state = String(rawState ?? "").toLowerCase();
  const a = attributes ?? {};
  const features = finite(a.supported_features) ?? 0;
  const at = (level: number, words: string, quiet = false): WatchSliderTarget => ({ level, words, quiet });
  switch (kind) {
    case "light": {
      if (!watchLightDims(a)) return undefined;
      if (state !== "on") return at(0, "Off");
      const raw = finite(a.brightness);
      const level = raw !== undefined && raw > 0 ? clamp(Math.round(raw / 255 * 100), 1) : 100;
      return at(level, `${level}%`);
    }
    case "fan": {
      if (features !== 0 && (features & 1) === 0) return undefined;
      if (state !== "on") return at(0, "Off");
      const percent = finite(a.percentage) ?? 0;
      if (percent > 0) return at(clamp(percent), `${Math.max(1, Math.floor(clamp(percent)))}%`);
      // On with no speed named (a preset): its lowest, and the word.
      const step = finite(a.percentage_step);
      return at(step !== undefined && step >= 5 && step <= 100 ? 100 / Math.round(100 / step) : 1, "On");
    }
    case "cover":
    case "valve": {
      if (features !== 0 && (features & 4) === 0) return undefined;
      const level = clamp(Math.round(finite(a.current_position) ?? (state === "closed" ? 0 : 100)));
      if (state === "opening") return at(level, "Opening");
      if (state === "closing") return at(level, "Closing");
      return at(level, level <= 0 ? "Closed" : level >= 100 ? "Open" : `${level}%`);
    }
    case "media_player": {
      const volume = finite(a.volume_level);
      if (features !== 0 ? (features & 4) === 0 : volume === undefined) return undefined;
      if (state === "off" || state === "standby") return at(0, "Off", true);
      const playing = state === "playing";
      const on = (level: number, words: string): WatchSliderTarget => ({ ...at(level, words, !playing), playing });
      if (volume === undefined) return on(0, "On");
      if (a.is_volume_muted === true) return on(0, "Muted");
      const level = clamp(Math.trunc(volume * 100 + 1e-9));
      return on(level, `${level}%`);
    }
    default:
      return undefined;
  }
}

/** The symbol of a slider, a speaker and a player tile: the tile's own or
 * its state's, else a speaker, for a hub's slider the sound of all. The play
 * and pause symbols a plain media tile has would read as a button here. */
export function watchControlSymbol(tile: WatchPageTile, drawn: string): string {
  const kind = tileKind(tileEntityId(tile));
  const own = typeof tile.icon === "string" ? tile.icon.trim() : "";
  // Add tile gives a player "play.circle", which is nobody's pick.
  if (drawn === "" || (own !== "" && !(kind === "media_player" && own === "play.circle"))) return drawn;
  if (kind === "music_hub") return watchTileControl(tile) === "slider" ? "speaker.wave.2" : "music.note.house";
  if (kind === "media_player" && /^(play|pause)(\.circle)?(\.fill)?$/.test(drawn)) return "hifispeaker.fill";
  return drawn;
}

type States = Readonly<Record<string, HassEntityState>> | undefined;

/** Whether a speaker is in the music (`MusicGroup.isIn`): it plays, or it is
 * in a group. One paused by itself is not. */
export function watchSpeakerIsIn(entity: HassEntityState | undefined): boolean {
  if (entity === undefined) return false;
  const members = entity.attributes?.group_members;
  const state = String(entity.state ?? "").toLowerCase();
  return (Array.isArray(members) && members.length > 1) || state === "playing";
}

/** A Music Hub's speakers the panel can read, the one that takes the
 * commands, and those that play together (`MusicGroup`). */
export function watchMusicGroup(tile: WatchPageTile, states: States): { leader?: HassEntityState; together: HassEntityState[] } {
  const all = watchMusicHubSpeakerIds(tile).flatMap((id) => (states !== undefined && Object.hasOwn(states, id) ? [states[id]!] : []));
  const is = (want: string) => all.find((e) => String(e.state ?? "").toLowerCase() === want);
  const grouped = all.map((e) => e.attributes?.group_members).find((m): m is string[] => Array.isArray(m) && m.length > 1);
  const leader = all.find((e) => e.entity_id === grouped?.[0]) ?? is("playing") ?? is("paused") ?? all[0];
  const together = all.filter(watchSpeakerIsIn);
  return leader === undefined ? { together } : { leader, together: together.length === 0 ? [leader] : together };
}

/** What the slider of this tile shows: its entity's own, a hub's all
 * speakers together, or one speaker of the music. Undefined for a tile that
 * stays a button. */
export function watchTileSliderTarget(tile: WatchPageTile, states: States): WatchSliderTarget | undefined {
  const entityId = tileEntityId(tile);
  const kind = tileKind(entityId);
  if (kind === "music_hub") {
    const { leader, together } = watchMusicGroup(tile, states);
    if (leader === undefined) return undefined;
    const levels = together.flatMap((e) => finite(e.attributes?.volume_level) ?? []);
    const mean = levels.length === 0 ? undefined : levels.reduce((a, b) => a + b, 0) / levels.length;
    return watchSliderTarget("media_player", leader.state, {
      supported_features: 4,
      ...(mean === undefined ? {} : { volume_level: Math.round(mean * 100) / 100 }),
      is_volume_muted: together.every((e) => e.attributes?.is_volume_muted === true),
    });
  }
  const entity = states !== undefined && Object.hasOwn(states, entityId) ? states[entityId] : undefined;
  if (entity === undefined) return undefined;
  if (watchTileControl(tile) !== "speaker") return watchSliderTarget(kind, entity.state, entity.attributes);
  if (!watchSpeakerIsIn(entity)) {
    const paused = String(entity.state ?? "").toLowerCase() === "paused" ? watchSliderTarget(kind, entity.state, entity.attributes) : undefined;
    return paused === undefined ? { level: 0, words: "Off", quiet: true } : { level: paused.level, words: paused.words, quiet: true };
  }
  const target = watchSliderTarget(kind, entity.state, entity.attributes) ?? { level: 100, words: "On", quiet: false };
  return { level: target.level, words: target.words, quiet: false };
}

/** What a tile's two buttons and its words are now (`TileStepTarget`). A
 * button with nothing to do has no symbol of its own state: it is faint. */
export interface WatchStepTarget {
  value: string;
  note?: string;
  up: { symbol: string; on: boolean };
  down: { symbol: string; on: boolean };
  isNumber: boolean;
}

/** The next value one step up or down, undefined at the end. */
function canStep(value: number, step: number, low: number, high: number, up: boolean): boolean {
  if (!(step > 0) || !(low < high)) return false;
  return up ? value < high - step * 1e-6 : value > low + step * 1e-6;
}

export function watchStepTarget(kind: string, entity: HassEntityState): WatchStepTarget | undefined {
  const a = entity.attributes ?? {};
  const state = String(entity.state ?? "").toLowerCase();
  if (kind === "cover" || kind === "valve") {
    const features = finite(a.supported_features) ?? 0;
    const has = (bit: number) => features === 0 || (features & bit) !== 0;
    const position = finite(a.current_position);
    const level = clamp(Math.round(position ?? (state === "closed" ? 0 : 100)));
    const open = has(1), close = has(2), stop = features !== 0 && (features & 8) !== 0;
    const button = (symbol: string, on: boolean) => ({ symbol, on });
    if (state === "opening") return { value: "Opening", up: button(stop ? "stop.fill" : "chevron.up", stop), down: button("chevron.down", close), isNumber: false };
    if (state === "closing") return { value: "Closing", up: button("chevron.up", open), down: button(stop ? "stop.fill" : "chevron.down", stop), isNumber: false };
    return {
      value: level <= 0 ? "Closed" : level >= 100 ? "Open" : `${level}%`,
      up: button("chevron.up", open && !(position !== undefined && level >= 100)),
      down: button("chevron.down", close && level > 0),
      isNumber: false,
    };
  }
  const pair = (value: string, up: boolean, down: boolean, note?: string): WatchStepTarget =>
    ({ value, up: { symbol: "plus", on: up }, down: { symbol: "minus", on: down }, isNumber: true, ...(note === undefined ? {} : { note }) });
  const text = (v: number) => String(Math.round(v * 10) / 10);
  if (kind === "climate") {
    const now = finite(a.current_temperature);
    const note = now === undefined ? undefined : `Now ${text(now)}°`;
    if (state === "off") return pair("Off", false, false, note);
    const step = finite(a.target_temp_step) ?? 1, low = finite(a.min_temp) ?? 7, high = finite(a.max_temp) ?? 35;
    const from = finite(a.target_temp_low), to = finite(a.target_temp_high);
    if (from !== undefined && to !== undefined) {
      return pair(`${text(from)}–${text(to)}°`, canStep(from, step, low, high - (to - from), true), canStep(from, step, low, high - (to - from), false), note);
    }
    const target = finite(a.temperature);
    const mode = state.replace(/_/g, " ");
    if (target === undefined) return pair(mode.charAt(0).toUpperCase() + mode.slice(1), false, false, note);
    return pair(`${text(target)}°`, canStep(target, step, low, high, true), canStep(target, step, low, high, false), note);
  }
  if (kind === "number" || kind === "input_number") {
    const value = Number(entity.state);
    if (!Number.isFinite(value) || String(entity.state).trim() === "") return pair("–", false, false);
    const step = finite(a.step) ?? 1, low = finite(a.min) ?? 0, high = finite(a.max) ?? 100;
    const unit = typeof a.unit_of_measurement === "string" ? a.unit_of_measurement : "";
    return pair(`${text(value)}${unit === "" ? "" : /^[%°]/.test(unit) ? unit : ` ${unit}`}`, canStep(value, step, low, high, true), canStep(value, step, low, high, false));
  }
  return undefined;
}

/** What a player tile says (`TilePlayerTile`): what plays, who by, and how
 * many speakers, else the tile's own name. */
export interface WatchPlayerTarget {
  title: string;
  line: string;
  playing: boolean;
  hasMusic: boolean;
  art?: string;
}

export function watchPlayerTarget(tile: WatchPageTile, states: States, name: string): WatchPlayerTarget {
  const hub = tileKind(tileEntityId(tile)) === "music_hub";
  const group = hub ? watchMusicGroup(tile, states) : undefined;
  const entityId = tileEntityId(tile);
  const player = hub ? group?.leader : states !== undefined && Object.hasOwn(states, entityId) ? states[entityId] : undefined;
  const state = String(player?.state ?? "").toLowerCase();
  const playing = state === "playing", hasMusic = playing || state === "paused";
  const text = (v: unknown) => (typeof v === "string" && v.trim() !== "" ? v.trim() : undefined);
  if (!hasMusic) return { title: name, line: state === "unavailable" ? "Not available" : "Nothing playing", playing: false, hasMusic: false };
  const title = text(player?.attributes?.media_title) ?? name;
  const count = group?.together.length ?? 1;
  const parts = [text(player?.attributes?.media_artist), count > 1 ? `${count} speakers` : undefined].filter((p): p is string => p !== undefined);
  const art = tile.showAlbumArt === false ? undefined : text(player?.attributes?.entity_picture);
  return {
    title,
    line: parts.length > 0 ? parts.join(" · ") : title === name ? (playing ? "Playing" : "Paused") : name,
    playing, hasMusic,
    ...(art === undefined ? {} : { art }),
  };
}
