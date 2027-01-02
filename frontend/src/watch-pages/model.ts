// The watch's page config as Home Assistant keeps it, without any drawing.
//
// The document is the one the iPhone app encodes for its `GridConfiguration`
// and uploads as the `pages` kind: `{"schemaVersion": 1, "pages": [...]}`.
// A page holds tiles (`items`), each placed on a 12 column grid, and about 150
// keys per tile that only the phone understands today.
//
// The rule that shapes this file: the panel never rebuilds a document. It
// keeps the parsed JSON as it came and reads it through the functions here,
// so every key it does not know goes back exactly as it was read. An edit
// replaces only the objects on the path to the key it changes, and a model
// with no edit encodes to the very document it was opened with.
//
// The word `pages` already means complication pages in `../model.ts`, so
// everything here is named `watchPages` / `WatchPage`.
//
// Plan: app repo docs/pages_in_home_assistant_step3.md.

import type { HassEntityState } from "../ha-api.js";
import { type PageKind, PHONE_COLUMNS, drawnAs, pageColumns, withKindColumns } from "../page-kind.js";
import type { SettingDevice } from "../watch-settings.js";
import liveTilesTable from "./live-tiles.json";
import tileApp from "./tile-app.json";
import tileDefaults from "./tile-defaults.json";
import tileDevicesTable from "./tile-devices.json";
import tileSmart from "./tile-smart.json";

export type JsonObject = Record<string, unknown>;

/** The whole document. Every field is `unknown` because it is parsed JSON
 * that nothing has checked; the readers below decide what to make of it. */
export interface WatchPagesDocument {
  schemaVersion?: unknown;
  pages?: unknown;
  [key: string]: unknown;
}

/** One page, as stored. `dynamicConfig` present makes it a smart page whose
 * tiles the watch builds itself, and its `items` is then empty. */
export interface WatchPage {
  id?: unknown;
  name?: unknown;
  items?: unknown;
  groups?: unknown;
  isHidden?: unknown;
  isSystemPage?: unknown;
  dynamicConfig?: unknown;
  backgroundColor?: unknown;
  themeOverride?: unknown;
  fullScreen?: unknown;
  [key: string]: unknown;
}

/** One tile, as stored. There is no type field: the kind of a tile is the
 * part of `entityId` before the first dot. */
export interface WatchPageTile {
  id?: unknown;
  entityId?: unknown;
  gridCol?: unknown;
  gridRow?: unknown;
  colSpan?: unknown;
  rowSpan?: unknown;
  icon?: unknown;
  color?: unknown;
  customLabel?: unknown;
  showLabel?: unknown;
  /** The tile's Arrangement: where its icon, name and state sit, at what
   * size, and which are hidden. Absent is Default. Read only through
   * `normalizeTileArrange` (`one-look/arrange.ts`). */
  arrange?: unknown;
  [key: string]: unknown;
}

/** The watch's columns. Every grid density the app has is 12 columns. */
export const WATCH_GRID_COLUMNS = 12;
/** Points between two grid units, across and down. */
export const WATCH_GRID_SPACING = 2;
/** Points the grid starts below the top of the screen, for the clock, unless
 * the page is full screen. `WatchScreenMetrics.gridTopInset` in the app. */
export const WATCH_GRID_TOP_INSET = 34;
/** Points the grid keeps clear on each side: the watch's side safe area,
 * which the grid's `GeometryReader` does not ignore (`InteractiveGrid.gridBase`
 * ignores only the top), so the 12 columns share the screen less twice this.
 * Measured on the 46 mm simulator: tiles span 2 to 206 of 208 points. */
export const WATCH_GRID_SIDE_INSET = 2;
/** The most Home Assistant keeps of one page config, as compact UTF-8 JSON:
 * `WATCH_CONFIG_MAX_DOCUMENT_BYTES["pages"]` in the integration's const.py,
 * which refuses a save past it. It is what the watch can hold: the watch keeps
 * its pages in its UserDefaults, which watchOS caps at about 1 MiB for the
 * whole store, so a 1 MB page config crashed the app. The watch saves at most
 * 700 KB of pages so the rest of its store keeps room, and this is the same
 * 716,800 bytes, so a save Home Assistant accepts is one the watch uses. It
 * was 900 KB (which the watch refused as too large), 2 MB before that, and
 * 250 KB before that (the phone's old sync to the watch, which no longer
 * carries pages). */
export const WATCH_PAGES_LIMIT_BYTES = 700 * 1024;
/** The same cap for the menus, voice settings, status pages, Control Center
 * list and watch settings (`behavior`). A second home's `rooms` record has
 * its own, smaller one (`HOME_ROOMS_LIMIT_BYTES`). */
export const WATCH_CONFIG_LIMIT_BYTES = 256 * 1024;

export function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The document itself when it is a JSON object, else undefined. Nothing is
 * copied: the model holds what was parsed. */
export function asWatchPagesDocument(value: unknown): WatchPagesDocument | undefined {
  return isJsonObject(value) ? value : undefined;
}

/** The pages in watch order. Anything in the array that is not an object is
 * skipped here and left where it is in the document. */
export function watchPagesOf(document: WatchPagesDocument | undefined): WatchPage[] {
  const pages = document?.pages;
  return Array.isArray(pages) ? pages.filter(isJsonObject) : [];
}

/** A page's tiles in stored order, which is also the order they are drawn
 * in: a later tile is drawn over an earlier one where they overlap. */
export function watchPageTiles(page: WatchPage | undefined): WatchPageTile[] {
  const items = page?.items;
  return Array.isArray(items) ? items.filter(isJsonObject) : [];
}

export function watchPageId(page: WatchPage): string {
  return typeof page.id === "string" ? page.id : "";
}

/** The page's name, or "Untitled page" when it has none. */
export function watchPageName(page: WatchPage): string {
  const name = typeof page.name === "string" ? page.name.trim() : "";
  return name === "" ? "Untitled page" : name;
}

export function isHiddenWatchPage(page: WatchPage): boolean {
  return page.isHidden === true;
}

export function isSystemWatchPage(page: WatchPage): boolean {
  return page.isSystemPage === true;
}

/** A smart page is one the watch fills itself from `dynamicConfig`. */
export function isSmartWatchPage(page: WatchPage): boolean {
  return isJsonObject(page.dynamicConfig);
}

/** The page key that makes a map page (`page-keys.json`), written only
 * while true. */
export const WATCH_MAP_PAGE_KEY = "mapPage";

/** A page's first Home map tile (`home_map.<floor id>`), the one a map page
 * draws, or undefined when it has none. */
export function watchMapPageTile(page: WatchPage): WatchPageTile | undefined {
  return watchPageTiles(page).find((t) => tileKind(tileEntityId(t)) === "home_map");
}

/** A map page (app repo docs/home_map_plan_2026-10.md, "Map page"): `mapPage`
 * is true and the page has a Home map tile. The iPhone draws the whole page
 * as that tile's live map; the watch, and an app that does not know the key,
 * draw the tile in the page's grid. A page with the key and no Home map tile
 * is a normal page. */
export function isMapWatchPage(page: WatchPage): boolean {
  return page[WATCH_MAP_PAGE_KEY] === true && watchMapPageTile(page) !== undefined;
}

/** The page key that makes a photo page (`page-keys.json`), written only
 * while true. */
export const WATCH_PHOTO_PAGE_KEY = "photoPage";

/** A page's first photo you can control (`photo_scene.<scene id>`). */
export function watchPhotoPageTile(page: WatchPage): WatchPageTile | undefined {
  return watchPageTiles(page).find((t) => tileKind(tileEntityId(t)) === "photo_scene");
}

/** A photo page: `photoPage` is true and the page has a photo you can
 * control, which every device draws over the whole page. */
export function isPhotoWatchPage(page: WatchPage): boolean {
  return page[WATCH_PHOTO_PAGE_KEY] === true && watchPhotoPageTile(page) !== undefined;
}

/** A page that is one picture, a map or a photo: drawn, never edited as
 * tiles. */
export function isPictureWatchPage(page: WatchPage): boolean {
  return isMapWatchPage(page) || isPhotoWatchPage(page);
}

// ── tile kinds ─────────────────────────────────────────────────────────────

export function tileEntityId(tile: WatchPageTile): string {
  return typeof tile.entityId === "string" ? tile.entityId : "";
}

/** The part of an entity id before the first dot: a Home Assistant domain
 * for an entity tile, or one of the app's own kinds (`page`, `spacer`, ...). */
export function tileKind(entityId: string): string {
  const dot = entityId.indexOf(".");
  return dot < 0 ? entityId : entityId.slice(0, dot);
}

/** The part after the first dot: the entity's object id, or the id of what a
 * virtual tile points at (a page's id for `page.` and `show_page.`). */
export function tileTarget(entityId: string): string {
  const dot = entityId.indexOf(".");
  return dot < 0 ? "" : entityId.slice(dot + 1);
}

/** The app's own tile kinds, which are not Home Assistant entities, with
 * their one name: the tile list, the Add task's buttons and the settings
 * title all read it from here. */
export const VIRTUAL_TILE_KINDS: Readonly<Record<string, string>> = {
  page: "Go to page",
  show_page: "Peek page",
  status_page: "Status page",
  http_action: "HTTP action",
  template: "Template",
  designer: "Designer",
  spacer: "Space",
  multicam: "Multi camera",
  point_control: "Point control",
  music_hub: "Music",
  assist: "Assist",
  speak_message: "Speak",
  house: "House",
  find: "Find",
  webhook_inbox: "Webhook inbox",
  divider: "Header",
  map: "Map",
  chart: "Chart",
  text_field: "Text field",
  web: "Web card",
  home_map: "Home map",
  photo_scene: "Photo you can control",
  live: "Live tile",
};

// ── which device draws a tile ────────────────────────────────────────────

/** Both devices, the answer for a kind or key the table does not list. */
const BOTH_DEVICES: readonly SettingDevice[] = ["watch", "iphone"];

const TILE_DEVICES = tileDevicesTable as unknown as {
  kinds: Readonly<Record<string, readonly SettingDevice[]>>;
  keys: Readonly<Record<string, readonly SettingDevice[]>>;
};

/** The devices that draw a tile of this kind (`tile-devices.json` `kinds`):
 * both, or the iPhone only. A kind the table does not list reads as both.
 * The server copies every tile to every device that picks its page; a device
 * skips a kind it does not draw and packs the page as if the tile were
 * hidden. App repo docs/phone_native_pages_plan_2026-10.md, decision 2. */
export function tileDevices(kind: string): readonly SettingDevice[] {
  return Object.hasOwn(TILE_DEVICES.kinds, kind) ? TILE_DEVICES.kinds[kind]! : BOTH_DEVICES;
}

/** The devices that read a tile key (`tile-devices.json` `keys`): the iPhone
 * only for the keys that add to a tile both devices draw (a live camera, a
 * chart under a sensor), both for every other key. A watch keeps a phone
 * only key as stored and ignores it. */
export function keyDevices(key: string): readonly SettingDevice[] {
  return Object.hasOwn(TILE_DEVICES.keys, key) ? TILE_DEVICES.keys[key]! : BOTH_DEVICES;
}

/** Whether `device` draws this tile, by the kind in its entity id. */
export function tileDrawsOn(tile: { entityId?: unknown }, device: SettingDevice): boolean {
  const entityId = typeof tile.entityId === "string" ? tile.entityId : "";
  return tileDevices(tileKind(entityId)).includes(device);
}

/** The Home Assistant domains a tile is likely to hold, by plain name. A
 * domain missing here is still an entity tile when Home Assistant has the
 * entity; see `tileClass`. */
const DOMAIN_LABELS: Readonly<Record<string, string>> = {
  alarm_control_panel: "Alarm",
  assist_satellite: "Voice assistant",
  automation: "Automation",
  binary_sensor: "On/off sensor",
  button: "Button",
  calendar: "Calendar",
  camera: "Camera",
  climate: "Climate",
  conversation: "Voice assistant",
  counter: "Counter",
  cover: "Cover",
  date: "Date",
  datetime: "Date and time",
  device_tracker: "Tracker",
  event: "Event",
  fan: "Fan",
  humidifier: "Humidifier",
  image: "Image",
  input_boolean: "Toggle",
  input_button: "Button",
  input_datetime: "Date and time",
  input_number: "Number",
  input_select: "Choice",
  input_text: "Text",
  lawn_mower: "Lawn mower",
  light: "Light",
  lock: "Lock",
  media_player: "Media player",
  number: "Number",
  person: "Person",
  remote: "Remote",
  scene: "Scene",
  script: "Script",
  select: "Choice",
  sensor: "Sensor",
  siren: "Siren",
  stt: "Voice assistant",
  sun: "Sun",
  switch: "Switch",
  text: "Text",
  time: "Time",
  timer: "Timer",
  todo: "To-do list",
  tts: "Voice assistant",
  update: "Update",
  vacuum: "Vacuum",
  valve: "Valve",
  wake_word: "Voice assistant",
  water_heater: "Water heater",
  weather: "Weather",
  zone: "Zone",
};

/** The plural of each name in `DOMAIN_LABELS`, from the same word ("Person",
 * "People"): what the panel calls a kind when it names many of it, in the
 * Add tile kind menu and its row tags and in a smart page's chips. A name
 * that is not counted ("Climate", "Text", "Weather") stays as it is. The
 * Home Assistant voice pieces (an agent, a satellite, speech in and out, a
 * wake word) are one kind, as Home Assistant's own Voice assistants page
 * keeps them. The apps keep their own names (`tile-defaults.json`
 * `addable`, `tile-smart.json`); these are the panel's alone. */
const DOMAIN_PLURALS: Readonly<Record<string, string>> = {
  alarm_control_panel: "Alarms",
  assist_satellite: "Voice assistants",
  automation: "Automations",
  binary_sensor: "On/off sensors",
  button: "Buttons",
  calendar: "Calendars",
  camera: "Cameras",
  climate: "Climate",
  conversation: "Voice assistants",
  counter: "Counters",
  cover: "Covers",
  date: "Dates",
  datetime: "Dates and times",
  device_tracker: "Trackers",
  event: "Events",
  fan: "Fans",
  humidifier: "Humidifiers",
  image: "Images",
  input_boolean: "Toggles",
  input_button: "Buttons",
  input_datetime: "Dates and times",
  input_number: "Numbers",
  input_select: "Choices",
  input_text: "Text",
  lawn_mower: "Lawn mowers",
  light: "Lights",
  lock: "Locks",
  media_player: "Media players",
  number: "Numbers",
  person: "People",
  remote: "Remotes",
  scene: "Scenes",
  script: "Scripts",
  select: "Choices",
  sensor: "Sensors",
  siren: "Sirens",
  stt: "Voice assistants",
  sun: "Sun",
  switch: "Switches",
  text: "Text",
  time: "Times",
  timer: "Timers",
  todo: "To-do lists",
  tts: "Voice assistants",
  update: "Updates",
  vacuum: "Vacuums",
  valve: "Valves",
  wake_word: "Voice assistants",
  water_heater: "Water heaters",
  weather: "Weather",
  zone: "Zones",
};

/**
 * The name the watch draws on an app tile with no label of its own, where
 * it differs from the kind's name: "Assist" and "Speak" from
 * `tile-defaults.json` `label`, "Point Control" and "Music" from the adds
 * in `tile-app.json`. A webhook inbox is named by its topic
 * (`watchInboxFallbackLabel`); a template draws no name.
 */
export const WATCH_KIND_FALLBACK_LABELS: Readonly<Record<string, string>> = {
  assist: tileDefaults.label.assist,
  speak_message: tileDefaults.label.speak_message,
  point_control: tileApp.pointControl.add.customLabel,
  music_hub: tileApp.musicHub.add.customLabel,
};

/** The whole-house tiles (`house.leaving`, `house.hush`, `house.lockup`,
 * `house.check`, app repo docs/leaving_hush_plan_2026-12.md,
 * docs/lock_up_plan_2026-12.md and docs/home_check_plan_2026-12.md),
 * by entity id: the name and SF Symbol
 * each draws with none of its own (`tile-app.json` `house.add`). */
export const WATCH_HOUSE_TILES: Readonly<Record<string, { customLabel: string; icon: string }>> = Object.fromEntries(
  Object.values(tileApp.house.add).map((a) => [a.entityId, { customLabel: a.customLabel, icon: a.icon }]),
);

/** The name a webhook inbox tile with no label draws: "#<topic>", else
 * "Inbox" for every topic. */
export function watchInboxFallbackLabel(entityId: string): string {
  const topic = tileTarget(entityId);
  return topic === "" || topic === "all" ? "Inbox" : `#${topic}`;
}

/** The app kinds the watch draws with no second line under the name (no
 * kind, no state): a template draws only its text. */
const NO_KIND_LINE: ReadonlySet<string> = new Set(["assist", "speak_message", "house", "find", "point_control", "template", "designer", "live"]);

/** Whether the preview draws a virtual kind's name as a second line under
 * the tile's name, as the watch does for a page link and the like. */
export function tileDrawsKindLine(kind: string): boolean {
  return !NO_KIND_LINE.has(kind);
}

export function isVirtualTileKind(kind: string): boolean {
  return Object.hasOwn(VIRTUAL_TILE_KINDS, kind);
}

/** The app kinds that were removed, by name: a macro tile (`macro.<id>`),
 * which ran a macro kept on the iPhone. A page may still hold one. The panel
 * keeps it as stored, draws it as a tile it does not know (`tileClass`
 * gives `unknown`) and offers nothing for it but a line that says why
 * (`WATCH_REMOVED_TILE_TEXT`). */
const REMOVED_TILE_KINDS: Readonly<Record<string, string>> = {
  macro: "Macro",
};

/** Whether a tile kind (`tileKind`) is one that was removed. */
export function isWatchRemovedTileKind(kind: string): boolean {
  return Object.hasOwn(REMOVED_TILE_KINDS, kind);
}

/** What the settings of a removed kind's tile say, in place of its own. */
export const WATCH_REMOVED_TILE_TEXT = "Macros were removed. Use a Home Assistant script instead.";

/** "media_player" as "Media player": what a kind with no name of its own is
 * called. */
export function humanize(word: string): string {
  const spaced = word.replace(/_/g, " ").trim();
  return spaced === "" ? "" : spaced[0]!.toUpperCase() + spaced.slice(1);
}

/** A tile kind in plain words: the app's name for its own kinds, a plain name
 * for a known Home Assistant domain, else the kind itself made readable. */
export function tileKindLabel(kind: string): string {
  if (isVirtualTileKind(kind)) return VIRTUAL_TILE_KINDS[kind]!;
  if (isWatchRemovedTileKind(kind)) return `${REMOVED_TILE_KINDS[kind]!} (removed)`;
  return DOMAIN_LABELS[kind] ?? (humanize(kind) || "Tile");
}

/** A Home Assistant domain in plain words when the panel names many of it
 * (`DOMAIN_PLURALS`): "People", "Toggles", "To-do lists". A domain with no
 * plural of its own is made readable as `tileKindLabel` does. */
export function tileKindPlural(kind: string): string {
  return DOMAIN_PLURALS[kind] ?? (humanize(kind) || "Tiles");
}

/** The watch's names of the domains a smart page fills from ("Binary
 * Sensors"), from `tile-smart.json`. */
const WATCH_DOMAIN_NAMES: Readonly<Record<string, string>> = Object.fromEntries(
  (Array.isArray(tileSmart.domains?.list) ? tileSmart.domains.list : []).flatMap((d: { domain?: unknown; displayName?: unknown }) =>
    typeof d.domain === "string" && typeof d.displayName === "string" ? [[d.domain, d.displayName]] : [],
  ),
);

/** Letters that have a title case form of their own (the Latin digraphs). */
const TITLE_CASE: Readonly<Record<string, string>> = {
  "Ǆ": "ǅ",
  "ǅ": "ǅ",
  "ǆ": "ǅ",
  "Ǉ": "ǈ",
  "ǈ": "ǈ",
  "ǉ": "ǈ",
  "Ǌ": "ǋ",
  "ǋ": "ǋ",
  "ǌ": "ǋ",
  "Ǳ": "ǲ",
  "ǲ": "ǲ",
  "ǳ": "ǲ",
};

function titleCase(ch: string): string {
  const digraph = TITLE_CASE[ch];
  if (digraph !== undefined) return digraph;
  const upper = [...ch.toUpperCase()];
  // "ß" upper cases to "SS"; its title case is "Ss".
  return upper[0]! + upper.slice(1).join("").toLowerCase();
}

/**
 * Foundation's `capitalized`, as the label samples show it: a letter right
 * after anything that is not a letter (a space, digit, dot, hyphen, the
 * start) takes its title case, every other letter its lower case. An
 * apostrophe does not end a word ("o'brien" is "O'brien"), and a combining
 * mark counts as a letter. Everything else is kept. Here rather than in
 * `tile-new.ts`, which re-exports it, so the header names below need no
 * import back into this module.
 */
export function watchCapitalized(text: string): string {
  let out = "";
  let inWord = false;
  for (const ch of text) {
    if (ch === "'" || ch === "’") {
      out += ch;
      continue;
    }
    const letter = /^[\p{L}\p{M}]$/u.test(ch);
    if (letter) out += inWord ? ch.toLowerCase() : titleCase(ch);
    else out += ch;
    inWord = letter;
  }
  return out;
}

/** The words a header with no label of its own draws for its domain, as
 * the watch draws them: the domain's display name, else the domain
 * capitalized ("water_softener" is "Water_Softener"). */
export function watchHeaderDomainName(domain: string): string {
  return WATCH_DOMAIN_NAMES[domain] ?? watchCapitalized(domain);
}

/**
 * How the preview draws a tile:
 *
 * - `divider`: a header row, a line or a label across the grid.
 * - `spacer`: an empty place.
 * - `virtual`: one of the app's own kinds, drawn as a tile with its kind.
 * - `entity`: a Home Assistant entity, by a known domain or by being in
 *   `states`.
 * - `unknown`: neither, so a neutral tile that names the kind. A removed
 *   kind's tile (a macro) is always this one.
 */
export type WatchTileClass = "divider" | "spacer" | "virtual" | "entity" | "unknown";

export function tileClass(entityId: string, states?: Readonly<Record<string, unknown>>): WatchTileClass {
  const kind = tileKind(entityId);
  if (kind === "divider") return "divider";
  if (kind === "spacer") return "spacer";
  if (isVirtualTileKind(kind)) return "virtual";
  if (isWatchRemovedTileKind(kind)) return "unknown";
  if (Object.hasOwn(DOMAIN_LABELS, kind) || (states !== undefined && Object.hasOwn(states, entityId))) return "entity";
  return "unknown";
}

/** A header's look, read from `divider.<style>.<domain>[.g<NN>]`. A style
 * other than `label` is drawn as a line, as the watch does. `glow` is read as
 * the watch reads it (`glowIntensity`): the first dot part that starts with
 * `g` and whose rest is a Swift `Int` (a sign allowed), over 100, with no cap
 * either way; 0 when there is none. */
export function dividerParts(entityId: string): { style: "line" | "label"; domain: string; glow: number } {
  const parts = entityId.split(".");
  const style = parts[1] === "label" ? "label" : "line";
  let glow = 0;
  for (const part of parts) {
    if (!part.startsWith("g")) continue;
    const value = swiftInt(part.slice(1));
    if (value !== undefined) {
      glow = value / 100;
      break;
    }
  }
  return { style, domain: parts[2] ?? "", glow };
}

const INT64_MAX = 9223372036854775807n;

/** `Int(text)` in Swift: an optional `+` or `-`, then decimal digits and
 * nothing else, within 64 bits; undefined otherwise. */
function swiftInt(text: string): number | undefined {
  if (!/^[+-]?[0-9]+$/.test(text)) return undefined;
  const value = BigInt(text.startsWith("+") ? text.slice(1) : text);
  if (value > INT64_MAX || value < -INT64_MAX - 1n) return undefined;
  return Number(value);
}

/** The SF Symbol a kind is drawn with when its tile names none: the app's
 * own choice for the smart page domains, and a plain one for its own kinds. */
const DEFAULT_SYMBOLS: Readonly<Record<string, string>> = {
  light: "lightbulb.fill",
  switch: "switch.2",
  fan: "fan.fill",
  input_boolean: "togglepower",
  automation: "gearshape.2.fill",
  cover: "blinds.vertical.open",
  valve: "spigot.fill",
  lock: "lock.fill",
  climate: "thermometer.medium",
  media_player: "hifispeaker.fill",
  vacuum: "fan.floor.fill",
  humidifier: "humidity.fill",
  water_heater: "flame.fill",
  remote: "av.remote.fill",
  siren: "speaker.wave.3.fill",
  binary_sensor: "sensor.fill",
  sensor: "chart.line.uptrend.xyaxis",
  alarm_control_panel: "shield.fill",
  camera: "video.fill",
  scene: "sparkles",
  script: "scroll.fill",
  person: "person.fill",
  weather: "cloud.sun.fill",
  page: "arrow.right.circle.fill",
  show_page: "eye.fill",
  status_page: "list.bullet.rectangle",
  http_action: "network",
  template: "chevron.left.forwardslash.chevron.right",
  multicam: "video.fill",
  point_control: "hand.point.up.left.fill",
  music_hub: "music.note.house.fill",
  assist: "microphone.fill",
  speak_message: "speaker.wave.2.fill",
  webhook_inbox: "tray.fill",
};

/** The name and symbol of each live tile (`live-tiles.json`), by its face. */
const LIVE_LOOKS: ReadonlyMap<string, { name: string; icon: string }> = new Map(liveTilesTable.faces.map((face) => [face.id, face]));

/** What a live tile with no single entity is called and drawn with, when its
 * own words say nothing: its face's. */
function liveOwnLook(tile: WatchPageTile): { name: string; icon: string } | undefined {
  if (tileKind(tileEntityId(tile)) !== "live" || !isJsonObject(tile.live)) return undefined;
  return typeof tile.live.face === "string" ? LIVE_LOOKS.get(tile.live.face) : undefined;
}

/** The SF Symbol a tile is drawn with: its own, else its kind's. Undefined
 * when neither says. */
export function tileSymbol(tile: WatchPageTile): string | undefined {
  const own = typeof tile.icon === "string" ? tile.icon.trim() : "";
  if (own !== "") return own;
  const entityId = tileEntityId(tile);
  return WATCH_HOUSE_TILES[entityId]?.icon ?? liveOwnLook(tile)?.icon ?? DEFAULT_SYMBOLS[tileKind(entityId)];
}

// ── labels and state ─────────────────────────────────────────────────────

/**
 * The words a tile shows as its name.
 *
 * A custom label first. Then, for an entity, its friendly name in Home
 * Assistant, else its entity id. A header with no label is named after its
 * domain, as the watch names it. A page link is named after the page it opens
 * when that page is in `pages`. An app tile is named as the watch names it
 * (`WATCH_KIND_FALLBACK_LABELS`, an inbox by its topic). Any other virtual
 * kind is named by its kind.
 */
export function tileLabel(
  tile: WatchPageTile,
  states?: Readonly<Record<string, HassEntityState>>,
  pages?: readonly WatchPage[],
): string {
  const custom = typeof tile.customLabel === "string" ? tile.customLabel.trim() : "";
  if (custom !== "") return custom;
  const entityId = tileEntityId(tile);
  const kind = tileKind(entityId);
  if (kind === "divider") {
    const { domain } = dividerParts(entityId);
    return domain === "" || domain === "custom" ? "" : watchHeaderDomainName(domain);
  }
  if (kind === "live") return liveOwnLook(tile)?.name ?? VIRTUAL_TILE_KINDS.live!;
  if (kind === "page" || kind === "show_page") {
    const target = tileTarget(entityId).toUpperCase();
    const page = pages?.find((p) => watchPageId(p).toUpperCase() === target);
    if (page) return watchPageName(page);
  }
  if (kind === "webhook_inbox") return watchInboxFallbackLabel(entityId);
  if (Object.hasOwn(WATCH_HOUSE_TILES, entityId)) return WATCH_HOUSE_TILES[entityId]!.customLabel;
  if (isVirtualTileKind(kind)) return WATCH_KIND_FALLBACK_LABELS[kind] ?? tileKindLabel(kind);
  if (isWatchRemovedTileKind(kind)) return REMOVED_TILE_KINDS[kind]!;
  const name =states?.[entityId]?.attributes?.friendly_name;
  if (typeof name === "string" && name.trim() !== "") return name.trim();
  return entityId;
}

/** Whether the tile draws its name. Absent means it does. */
export function tileShowsLabel(tile: WatchPageTile): boolean {
  return tile.showLabel !== false;
}

/**
 * One line of what an entity is doing now, from Home Assistant's state: the
 * state with its unit when it has one ("21.5 °C"), else the state in plain
 * words ("Unlocked", "Armed away"). Undefined for a tile that is not an
 * entity, and "Not found" for an entity Home Assistant does not have.
 */
export function tileStateText(
  tile: WatchPageTile,
  states?: Readonly<Record<string, HassEntityState>>,
): string | undefined {
  const entityId = tileEntityId(tile);
  if (tileClass(entityId, states) !== "entity") return undefined;
  const entity = states?.[entityId];
  if (entity === undefined) return states === undefined ? undefined : "Not found";
  const state = String(entity.state ?? "");
  if (state === "unavailable") return "Unavailable";
  if (state === "unknown" || state === "") return "Unknown";
  const unit = entity.attributes?.unit_of_measurement;
  if (typeof unit === "string" && unit.trim() !== "") return `${state} ${unit.trim()}`;
  return humanize(state);
}

// ── colors ───────────────────────────────────────────────────────────────

/** A tile color the way the watch reads it. `opacity` is 0 to 1. */
export type WatchTileColor =
  | { kind: "solid"; hex: string; opacity: number }
  | { kind: "gradient"; from: string; to: string }
  | { kind: "rainbow" };

/** The names the app accepts besides hex, as SwiftUI's system colors. */
const NAMED_COLORS: Readonly<Record<string, string>> = {
  yellow: "#FFCC00",
  blue: "#007AFF",
  red: "#FF3B30",
  green: "#34C759",
  purple: "#AF52DE",
  orange: "#FF9500",
  white: "#FFFFFF",
};

const HEX = /^#?([0-9a-fA-F]{6})([0-9a-fA-F]{2})?$/;

function solid(value: string): WatchTileColor | undefined {
  const m = HEX.exec(value.trim());
  if (m) return { kind: "solid", hex: `#${m[1]!.toUpperCase()}`, opacity: m[2] === undefined ? 1 : parseInt(m[2], 16) / 255 };
  const named = NAMED_COLORS[value.trim()];
  return named === undefined ? undefined : { kind: "solid", hex: named, opacity: 1 };
}

/** `#RRGGBB`, `#RRGGBBAA`, `GRADIENT|#AAAAAA|#BBBBBB`, `#RAINBOW` or a named
 * color. Undefined for anything else, which the watch draws in its default. */
export function parseTileColor(value: unknown): WatchTileColor | undefined {
  if (typeof value !== "string") return undefined;
  if (value.trim().toUpperCase() === "#RAINBOW") return { kind: "rainbow" };
  if (value.startsWith("GRADIENT|")) {
    const [, a = "", b = ""] = value.split("|");
    const from = solid(a);
    const to = solid(b);
    if (from?.kind === "solid" && to?.kind === "solid") return { kind: "gradient", from: from.hex, to: to.hex };
    return undefined;
  }
  return solid(value);
}

/** One plain color standing for any tile color: a gradient's first stop,
 * white for the rainbow. What an icon is drawn in. */
export function tileInkColor(color: WatchTileColor | undefined, fallback = "#FFFFFF"): string {
  if (color === undefined || color.kind === "rainbow") return fallback;
  return color.kind === "gradient" ? color.from : color.hex;
}

// ── placement ────────────────────────────────────────────────────────────

/** A whole number, or `fallback` for anything else. */
function whole(value: unknown, fallback: number, min: number): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.max(min, Math.trunc(value)) : fallback;
}

/** Where a tile sits in grid units, by its own fields. Placement is absolute:
 * nothing stops two tiles from overlapping, and the later one is drawn on
 * top. A page from before that holds `screens` is read as a page of one kind
 * first (`pageAsKind`), whose tile fields are that kind's places. */
export function tileGeometry(tile: WatchPageTile): { col: number; row: number; colSpan: number; rowSpan: number } {
  return {
    col: whole(tile.gridCol, 0, 0),
    row: whole(tile.gridRow, 0, 0),
    colSpan: whole(tile.colSpan, 1, 1),
    rowSpan: whole(tile.rowSpan, 1, 1),
  };
}

// ── a page from when it was for both kinds ───────────────────────────────
//
// A page is for one kind of device, and its tile fields are its places. Until
// library version 3 a page was one list of tiles that the watch and the iPhone
// each arranged, in the page key `screens`, by tile id:
//
//   "screens": {"watch": {"<tileId>": {"col": 0, "row": 0, "colSpan": 6, "rowSpan": 4}},
//               "iphone": {...}}
//
// A tile absent from a screen's map was Off there. An integration that is not
// updated yet, an older version in a device's history and an older shared page
// still hold it, so it is read here, one kind at a time (`watchScreenPage`,
// `pageAsKind`). Nothing writes it.

/** A kind of device, as a page is drawn for it. */
export type WatchScreen = "watch" | "iphone";

/** The page key that holds the two arrangements. */
export const WATCH_SCREENS_KEY = "screens";

/** A tile's place and size on one screen, in grid units. */
export interface WatchScreenRect {
  col: number;
  row: number;
  colSpan: number;
  rowSpan: number;
}

/** Whether a page carries its own `screens`. Without it every screen reads
 * from the tile fields. */
export function hasWatchPageScreens(page: WatchPage): boolean {
  return isJsonObject(page[WATCH_SCREENS_KEY]);
}

/** One screen's map of a page, as stored: tile id to place. Empty when the
 * page has `screens` but not this screen (every tile Off there), undefined
 * when the page has no `screens` at all. */
function watchScreenMap(page: WatchPage, screen: WatchScreen): JsonObject | undefined {
  const screens = page[WATCH_SCREENS_KEY];
  if (!isJsonObject(screens)) return undefined;
  const map = screens[screen];
  return isJsonObject(map) ? map : {};
}

/** The key a tile has in a screen's map, without regard to case, or
 * undefined when the map does not hold it. */
function watchScreenKey(map: JsonObject, tileId: unknown): string | undefined {
  if (typeof tileId !== "string" || tileId === "") return undefined;
  if (Object.hasOwn(map, tileId)) return tileId;
  const want = tileId.toUpperCase();
  return Object.keys(map).find((k) => k.toUpperCase() === want);
}

/** A stored place read as whole numbers, as `tileGeometry` reads the tile
 * fields; undefined for anything that is not an object. */
function screenRectOf(value: unknown): WatchScreenRect | undefined {
  if (!isJsonObject(value)) return undefined;
  return {
    col: whole(value.col, 0, 0),
    row: whole(value.row, 0, 0),
    colSpan: whole(value.colSpan, 1, 1),
    rowSpan: whole(value.rowSpan, 1, 1),
  };
}

/**
 * Where a tile sits on one screen, or undefined when it is Off there. From
 * the page's `screens` when it has them, else from the tile fields, with a
 * kind the watch cannot draw Off on the watch. A kind the watch cannot draw
 * is Off on the watch whatever `screens` holds. A tile with no id cannot be
 * named in `screens`, so it reads from its own fields on every screen that
 * draws it.
 */
export function screenGeometry(page: WatchPage, tile: WatchPageTile, screen: WatchScreen): WatchScreenRect | undefined {
  if (!tileDrawsOn(tile, screen)) return undefined;
  const map = watchScreenMap(page, screen);
  if (map === undefined || typeof tile.id !== "string" || tile.id === "") return tileGeometry(tile);
  const key = watchScreenKey(map, tile.id);
  return key === undefined ? undefined : screenRectOf(map[key]);
}

/**
 * The page as one screen draws it, the way Home Assistant stamps a device's
 * record: each tile on the screen with that screen's place in its own
 * fields, each tile Off there left out, and no `screens` key. Tiles keep
 * their order in `items`. A tile already at its place is the very object
 * that came in, so a layout of this page hands back the page's own tiles.
 * A page without `screens` comes back itself: its tile fields are both
 * screens already, and a drawing skips the kinds the watch cannot draw as
 * it always has (`tileDrawsOn`).
 */
export function watchScreenPage(page: WatchPage, screen: WatchScreen): WatchPage {
  if (!hasWatchPageScreens(page)) return page;
  const items = Array.isArray(page.items) ? page.items : [];
  const out: unknown[] = [];
  for (const raw of items) {
    if (!isJsonObject(raw)) {
      out.push(raw);
      continue;
    }
    const g = screenGeometry(page, raw, screen);
    if (g === undefined) continue;
    const own = tileGeometry(raw);
    if (own.col === g.col && own.row === g.row && own.colSpan === g.colSpan && own.rowSpan === g.rowSpan) {
      out.push(raw);
      continue;
    }
    out.push({ ...raw, gridCol: g.col, gridRow: g.row, colSpan: g.colSpan, rowSpan: g.rowSpan });
  }
  const { [WATCH_SCREENS_KEY]: _screens, ...rest } = page;
  return Array.isArray(page.items) ? { ...rest, items: out } : rest;
}

/**
 * The page as a page of one kind: its places in the tile fields, no
 * `screens`, and only tiles that kind draws, as Home Assistant splits an
 * older page (`library.stamp_page`): in the screen's order when the page had
 * `screens`. A page that is one already comes back itself.
 */
export function pageAsKind(page: WatchPage, kind: PageKind): WatchPage {
  const screen = drawnAs(kind);
  const drawn = withKindColumns(watchScreenPage(page, screen), kind);
  if (!Array.isArray(drawn.items)) return drawn;
  const items = drawn.items.filter((raw) => !isJsonObject(raw) || tileDrawsOn(raw as WatchPageTile, screen));
  if (hasWatchPageScreens(page)) {
    const at = (raw: unknown) => (isJsonObject(raw) ? tileGeometry(raw as WatchPageTile) : { row: 0, col: 0 });
    items.sort((a, b) => at(a).row - at(b).row || at(a).col - at(b).col);
    return { ...drawn, items };
  }
  return items.length === drawn.items.length ? drawn : { ...drawn, items };
}

/** A pages document with every page as a page of one kind (`pageAsKind`):
 * the document itself when they all are already. */
export function pagesAsKind(document: WatchPagesDocument, kind: PageKind): WatchPagesDocument {
  const pages = watchPagesOf(document);
  const next = pages.map((p) => pageAsKind(p, kind));
  return next.every((p, i) => p === pages[i]) ? document : { ...document, pages: next };
}

/** The rows a page uses: one past the bottom of its lowest tile. 0 for a page
 * with no tiles. */
export function watchPageExtent(page: WatchPage): number {
  let rows = 0;
  for (const tile of watchPageTiles(page)) {
    const g = tileGeometry(tile);
    rows = Math.max(rows, g.row + g.rowSpan);
  }
  return rows;
}

export interface PlacedWatchTile {
  tile: WatchPageTile;
  /** Its place in `items`, which is also its place in the drawing order. */
  index: number;
  /** Points from the grid's top left corner, below the top inset. A header
   * at row 0 sits a little above the grid, under the clock. */
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface WatchPageLayout {
  /** One grid unit, in points: a column, and the height of a row. */
  unit: number;
  spacing: number;
  /** Points between the top of the screen and the grid. */
  topInset: number;
  screen: { width: number; height: number };
  tiles: PlacedWatchTile[];
  /** The grid's own height, as the watch scrolls it: never shorter than the
   * screen, less what the headers take back. */
  contentHeight: number;
  /** What a picture of the page needs: the inset and the grid, and at least
   * the screen. More than the screen's height means the page scrolls. */
  height: number;
}

/** Whether a page holds a header (`divider.` tile), which the watch pulls the
 * rows below up for, so the flat editing grid and the watch differ. Never on
 * an iPad page, whose headers pull nothing up. */
export function watchPageHasHeader(page: WatchPage): boolean {
  return pageColumns(page) === PHONE_COLUMNS && watchPageTiles(page).some((t) => tileKind(tileEntityId(t)) === "divider");
}

export interface WatchPageLayoutOptions {
  /** Every row one step below the last, with no pull up at headers, so a
   * cell maps to points by plain multiplication. What the editor drags on. */
  flat?: boolean;
}

/**
 * Every tile of a page placed in points on a screen of `screen` points, by
 * the watch's own arithmetic (`GridLayout` in the app's `InteractiveGrid`).
 *
 * The screen's width is cut into 12 square units (as many as an iPad page has
 * columns) with 2 points between them and no margin at the edges. A tile spans
 * whole units and the gaps inside it. Header rows are pulled up: everything below the first header moves up
 * by 0.6 of a unit and by 0.4 more for each later one, and a header moves up
 * with the headers at its own row too. A tile that hides itself when off is
 * drawn where it is stored; the watch closes such gaps, the editor does not.
 * With `flat`, and on an iPad page, nothing is pulled up.
 */
export function watchPageLayout(
  page: WatchPage,
  screen: { width: number; height: number },
  options?: WatchPageLayoutOptions,
): WatchPageLayout {
  const spacing = WATCH_GRID_SPACING;
  const columns = pageColumns(page);
  const unit = (screen.width - (columns - 1) * spacing) / columns;
  const step = unit + spacing;
  const items = watchPageTiles(page);
  const geometry = items.map(tileGeometry);
  const isDivider = items.map((t) => tileKind(tileEntityId(t)) === "divider");
  const headerRows = options?.flat === true || columns !== PHONE_COLUMNS
    ? []
    : [...new Set(geometry.filter((_, i) => isDivider[i]).map((g) => g.row))].sort((a, b) => a - b);
  const shift = (count: number) => (count === 0 ? 0 : unit * 0.6 + (count - 1) * unit * 0.4);
  const headersAbove = (row: number) => shift(headerRows.filter((r) => r < row).length);
  const headersAtOrAbove = (row: number) => shift(headerRows.filter((r) => r <= row).length);

  let maxBottom = 0;
  const tiles = items.map((tile, index): PlacedWatchTile => {
    const g = geometry[index]!;
    const width = unit * g.colSpan + spacing * (g.colSpan - 1);
    const height = unit * g.rowSpan + spacing * (g.rowSpan - 1);
    maxBottom = Math.max(maxBottom, g.row * step + height);
    const y = g.row * step - (isDivider[index] ? headersAtOrAbove(g.row) : headersAbove(g.row));
    return { tile, index, x: g.col * step, y, width, height };
  });
  const base = items.length === 0 ? screen.height : Math.max(maxBottom, screen.height);
  const contentHeight = base - shift(headerRows.length);
  const topInset = page.fullScreen === true ? 0 : WATCH_GRID_TOP_INSET;
  return {
    unit,
    spacing,
    topInset,
    screen: { ...screen },
    tiles,
    contentHeight,
    height: Math.max(screen.height, topInset + contentHeight),
  };
}

// ── size, and saving back ────────────────────────────────────────────────

/** The document's size as compact JSON in UTF-8 bytes, which is how the
 * phone and the watch sync measure it. */
export function sizeOf(document: WatchPagesDocument): number {
  return new TextEncoder().encode(JSON.stringify(document)).length;
}

/** A document as it was loaded, and as it is now. The two are the same
 * object until something is edited. */
export interface WatchPagesModel {
  readonly loaded: WatchPagesDocument;
  readonly document: WatchPagesDocument;
}

export function openWatchPages(document: WatchPagesDocument): WatchPagesModel {
  return { loaded: document, document };
}

/** Whether the document differs from the one loaded. An edit made and then
 * undone by hand is no edit. */
export function isWatchPagesEdited(model: WatchPagesModel): boolean {
  return model.document !== model.loaded && JSON.stringify(model.document) !== JSON.stringify(model.loaded);
}

/** What a save sends: the loaded document itself when nothing was edited,
 * else the edited one. Neither is ever rebuilt from typed fields. */
export function encodeWatchPages(model: WatchPagesModel): WatchPagesDocument {
  return isWatchPagesEdited(model) ? model.document : model.loaded;
}

/**
 * Rename one page, by id. Only that page and the `pages` array are new
 * objects; every key keeps its place, so the encoded JSON differs in the name
 * alone. A blank name, a name that is already the page's, or an id no page
 * has leaves the model as it is.
 */
export function renameWatchPage(model: WatchPagesModel, pageId: string, name: string): WatchPagesModel {
  const clean = name.trim();
  const pages = model.document.pages;
  if (clean === "" || !Array.isArray(pages)) return model;
  const index = pages.findIndex((p) => isJsonObject(p) && p.id === pageId);
  if (index < 0) return model;
  const page = pages[index] as JsonObject;
  if (page.name === clean) return model;
  const nextPages = pages.slice();
  nextPages[index] = { ...page, name: clean };
  return { loaded: model.loaded, document: { ...model.document, pages: nextPages } };
}
