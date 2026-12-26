// The Watch settings view's thinking, without its drawing.
//
// A watch's behavior settings are one JSON document, the app's
// `BehaviorPreferences`. Home Assistant keeps it: the iPhone app moves its
// copy here once, or the panel makes the first one (`watchBehaviorDefaults`),
// and the watch reads it from there. The panel is the only editor: this page
// edits the keys the catalog lists, and Rooms edits the room keys. The
// catalog (`watch-settings-catalog.json`) is shared with the app, whose test
// checks every key and option in it against the Swift types. This file knows
// the kinds of row; the few keys it names are the watch's own rules beside a
// row (`FALLBACKS`, `formLinks`, `linkedWrites`).
//
// Three rules hold for every write, and they are the reason this is its own
// module with its own tests rather than a few lines in the view:
//
// - An absent key means the watch's default. The form shows the default for
//   it, and leaves the key absent unless someone changes it.
// - A key the panel does not show is written back exactly as it was read.
//   The document has room detection and debug flags in it that this page
//   never touches.
// - Nothing is ever written as null.
//
// Plan: app repo docs/pages_in_home_assistant_step2.md.

import catalogJson from "./watch-settings-catalog.json";
import type { OwnerSummary, WatchConfigRecord } from "./ha-api.js";
import { type DevicePlatform, gateVersion, platformModel, platformNoun, platformNounTitle, platformOf, generalCopy } from "./device-platform.js";
import { integrationStoreName } from "./integration-store.js";
import { type SettingsCardId, groupOfCard } from "./watch-settings-nav.js";
import { SETUP_MOVE_PUBLIC_VERSION, deviceKindOf, phoneShowsPages, setupMoveNeedsUpdate, versionForCopy } from "./version.js";

/**
 * The wrist twists' row as the form holds it: the three maps behind the
 * document's three JSON strings, gesture to action, gesture to scene and
 * gesture to script, each read the way the watch reads it.
 */
export interface MotionActions {
  actions: Readonly<Record<string, string>>;
  scenes: Readonly<Record<string, string>>;
  scripts: Readonly<Record<string, string>>;
}

export type SettingValue = string | boolean | number | readonly string[] | MotionActions;

export interface SettingOption {
  value: string;
  label: string;
  /** The devices offered this choice, as `devices` on a setting names
   * them. Absent is every device the setting is for. `catalogFor` keeps
   * only the choices of the device it draws. */
  devices?: CatalogDevice[];
}

/** A device that reads a setting: the watch, or the iPhone for its own pages. */
export type SettingDevice = "watch" | "iphone";

/** A device as the catalog's `devices` names it: the kind for an Apple
 * device, and `wearos` or `android` for the Android apps. */
export type CatalogDevice = SettingDevice | "wearos" | "android" | "ipad";

/** What an Apple phone owner is built like, as its row says it. Absent is a
 * phone. */
export type DeviceForm = "ipad";

/** The catalog's word for a device of this kind on this platform. */
export function catalogDeviceOf(device: SettingDevice, platform?: DevicePlatform | null): CatalogDevice {
  const p = platformOf({ device_kind: device, platform: platform ?? null });
  return p === "wearos" ? "wearos" : p === "android" ? "android" : device;
}

/**
 * One row of the form. `bool` is a switch, `enum` a choice of `options`,
 * `color` a `#RRGGBB` string, `entity` an entity id of `domain` and `number`
 * a number from `min` to `max`, `time` a time of day ("22:00"). `domains` is a list of Home Assistant
 * domains, each of `options`, stored sorted. `motionGestures` is the wrist
 * twists' row: an action of `options` for each of `gestures`, kept as a JSON
 * string under `key`, with the scene and script targets as JSON strings
 * under `sceneKey` and `scriptKey`.
 */
export interface CatalogSetting {
  key: string;
  /** The devices that read this key. Every entry of the catalog says it:
   * `["watch"]` for a watch only setting, `["watch", "iphone"]` for one the
   * iPhone keeps too, `["iphone"]` for one only the iPhone reads (its Page
   * look). The integration keeps only `iphone` keys on a phone's
   * settings (`PHONE_BEHAVIOR_KEYS`, which a test holds to this file).
   * The Android apps read the same rows: `wearos` beside `watch` for a row a
   * Wear OS watch reads (every watch row but the double pinch, which Wear
   * has no gesture for), `android` beside every `iphone` but the Page look.
   * An iPad is an iPhone owner: it reads every `iphone` row, and the
   * `["ipad"]` rows are its own (wall mode, `PAD_BEHAVIOR_KEYS`).
   * Optional for a catalog built in a test. */
  devices?: readonly CatalogDevice[];
  type: "bool" | "enum" | "color" | "entity" | "number" | "time" | "domains" | "motionGestures";
  label: string;
  help?: string;
  /** What the watch does when the key is absent. "" for an `entity` or
   * `motionGestures` row means nothing stored. */
  default: SettingValue;
  /** What a new watch's first document holds, where that is not what an
   * absent key means (`watchBehaviorDefaults`). */
  initial?: SettingValue;
  options?: SettingOption[];
  domain?: string;
  /** An `entity` row: the device classes offered. Absent is every one. */
  classes?: string[];
  min?: number;
  max?: number;
  step?: number;
  /** What a `number` row counts, written behind it ("%"). */
  unit?: string;
  gestures?: SettingOption[];
  sceneKey?: string;
  scriptKey?: string;
  /** Hide the row unless another key, after defaults, holds this value, or
   * holds anything but `notEquals`. */
  showIf?: { key: string; equals?: SettingValue; notEquals?: SettingValue };
  /** On an iPhone, also hide the row unless this holds: the page dots'
   * look and the popup background, which only the phone's Watch look
   * draws. `catalogFor("iphone")` turns it into `andShowIf`. */
  phoneShowIf?: { key: string; equals?: SettingValue; notEquals?: SettingValue };
  /** On an iPhone, the help line in place of `help`, for a row that works
   * differently there. `catalogFor("iphone")` puts it in `help`. */
  phoneHelp?: string;
  /** On an iPhone, the default in place of `default`, where it differs
   * from the watch's. `catalogFor("iphone")` puts it in `default`; an
   * Android phone reads `androidDefault` instead. */
  iphoneDefault?: SettingValue;
  /** On an Android phone, the default in place of `default`, read the way
   * an iPhone reads `iphoneDefault`: `catalogFor("iphone", catalog,
   * "android")` puts it in `default`. Absent, an Android phone keeps
   * `default`. */
  androidDefault?: SettingValue;
  /** On an Android phone, the help line in place of `phoneHelp`, for a row
   * whose iPhone words name iOS or the iPhone. `catalogFor("iphone", catalog, "android")`
   * puts it in `help`. */
  androidHelp?: string;
  /** On a Wear OS watch, the label and help line in place of `label` and
   * `help`, for a row that works differently there: the Digital Crown's
   * rows are the rotary input's (the crown or the bezel).
   * `catalogFor("watch", catalog, "wearos")` puts them in place. */
  wearLabel?: string;
  wearHelp?: string;
  /** A second condition the row must also meet, set only by `catalogFor`. */
  andShowIf?: { key: string; equals?: SettingValue; notEquals?: SettingValue };
}

export interface CatalogSection {
  id: string;
  title: string;
  settings: CatalogSetting[];
}

export interface WatchSettingsCatalog {
  version: number;
  sections: CatalogSection[];
}

export const WATCH_SETTINGS_CATALOG = catalogJson as unknown as WatchSettingsCatalog;

/** A behavior document as stored: a plain JSON object. */
export type BehaviorDocument = Record<string, unknown>;

/** What the form holds that differs from the loaded document, by key. */
export type SettingEdits = ReadonlyMap<string, SettingValue>;

export function catalogSettings(catalog: WatchSettingsCatalog = WATCH_SETTINGS_CATALOG): CatalogSetting[] {
  return catalog.sections.flatMap((s) => s.settings);
}

/** A pointer to a setting, built from the catalog so it never names an old
 * label: its label in quotes, then the Settings group it is under
 * (`SETTINGS_GROUPS`), as `"Run automations right away" in the watch's
 * Settings, under Lights, locks and sliders`. */
export function settingPointer(key: string, device: string, catalog: WatchSettingsCatalog = WATCH_SETTINGS_CATALOG): string {
  const section = catalog.sections.find((sec) => sec.settings.some((set) => set.key === key));
  const setting = section?.settings.find((set) => set.key === key);
  const label = setting?.label ?? key;
  const group = section === undefined ? undefined : groupOfCard(section.id as SettingsCardId);
  return `"${label}" in the ${device}'s Settings${group === undefined ? "" : `, under ${group.title}`}`;
}

const HEX_COLOR = /^#?[0-9a-fA-F]{6}$/;

/** A color as the watch stores it: `#` and six upper-case digits. Anything
 * longer is cut to its first six digits, since the indicator has no opacity
 * and a stored alpha would only be read as a different color. */
export function normalizeColor(value: string): string | undefined {
  const digits = value.trim().replace(/^#/, "").slice(0, 6);
  return HEX_COLOR.test(digits) ? `#${digits.toUpperCase()}` : undefined;
}

/** A time of day as the devices store it, hours and minutes with two digits
 * each; seconds behind them are dropped. Undefined when it is not one. */
export function normalizeTime(value: string): string | undefined {
  const parts = /^([0-9]{1,2}):([0-9]{1,2})(?::[0-9]{1,2})?$/.exec(value.trim());
  if (parts === null || Number(parts[1]) > 23 || Number(parts[2]) > 59) return undefined;
  return `${parts[1]!.padStart(2, "0")}:${parts[2]!.padStart(2, "0")}`;
}

/**
 * One setting's value as the form shows it: what the document holds when it
 * holds something of the right kind, else the default.
 *
 * A stored value of the wrong kind (a string where a switch belongs, a color
 * that is not a color) is shown as the default but is not rewritten: the key
 * keeps what it had unless someone changes this row.
 */
export function settingValue(setting: CatalogSetting, document: BehaviorDocument | undefined): SettingValue {
  const raw = document?.[setting.key];
  switch (setting.type) {
    case "bool":
      return typeof raw === "boolean" ? raw : setting.default;
    case "color":
      return typeof raw === "string" && normalizeColor(raw) !== undefined ? normalizeColor(raw)! : setting.default;
    case "time":
      return (typeof raw === "string" ? normalizeTime(raw) : undefined) ?? setting.default;
    case "number":
      return typeof raw === "number" && Number.isFinite(raw) ? raw : setting.default;
    case "domains":
      return Array.isArray(raw) && raw.every((d) => typeof d === "string") ? domainList(raw) : domainList(setting.default);
    case "motionGestures":
      return readMotionActions(setting, document);
    case "enum": {
      // A key the watch reads from older keys when it holds nothing the
      // watch knows shows what the watch falls back to.
      const fallback = FALLBACKS[setting.key];
      if (fallback !== undefined) {
        const known = typeof raw === "string" && (setting.options ?? []).some((o) => o.value === raw.trim());
        return known ? (raw as string).trim() : fallback(document ?? {});
      }
      // An enum value the catalog does not list is still the watch's value,
      // so it is shown as it is rather than as the default (see `optionsFor`).
      return typeof raw === "string" ? raw.trim() : setting.default;
    }
    case "entity":
      return typeof raw === "string" ? raw.trim() : setting.default;
  }
}

/**
 * The watch's own fallbacks, for a key it reads from older keys when the key
 * itself is absent or holds no value the watch knows.
 *
 * - `pageTitleMode`: `BehaviorPreferences.resolvedPageTitleMode`, read the
 *   same way in `EntityStateViewModel`. The older `showPageTitle` false is
 *   Off, the older `pageTitleStyle` "Auto" is Auto, anything else is On.
 * - `topSectionDoubleTapAction`: `ConnectionManager.topSectionDoubleTapAction`.
 *   The older room quick jump switch, on, is Room jump; else Disabled.
 */
/** `pageTitleMode` of a behavior record with no such key, from the older
 * keys (`BehaviorPreferences.resolvedPageTitleMode`). */
export function pageTitleModeFallback(doc: Readonly<BehaviorDocument>): string {
  return doc.showPageTitle === false ? "Off" : doc.pageTitleStyle === "Auto" ? "Auto" : "On";
}

const FALLBACKS: Readonly<Record<string, (doc: BehaviorDocument) => string>> = {
  pageTitleMode: pageTitleModeFallback,
  topSectionDoubleTapAction: (doc) => (doc.roomQuickJumpEnabled === true ? "Room Jump" : "Disabled"),
};

/** A list of domains as the phone stores it: each once, sorted. */
export function domainList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((d): d is string => typeof d === "string"))].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

/** Whether two form values say the same. Lists and the twists' maps are
 * compared by what they hold. */
export function sameValue(a: SettingValue | undefined, b: SettingValue | undefined): boolean {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object") return false;
  return canonical(a) === canonical(b);
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (typeof value === "object" && value !== null) {
    const entries = Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${canonical((value as Record<string, unknown>)[k])}`);
    return `{${entries.join(",")}}`;
  }
  return JSON.stringify(value);
}

// ── the wrist twists ─────────────────────────────────────────────────────
//
// Three JSON strings in the document, each an object of gesture to string:
// `motionGestureActionsJSON` (the action, a `MotionGestureActionType`),
// and the scene and script targets. The watch reads each with
// `JSONSerialization` as `[String: String]` and takes anything else as
// empty (`EntityStateViewModel.applyBehaviorPreferencesFromiOS`); the phone's
// editor (`MotionGestureSettingsView`, deleted) wrote them with
// `JSONSerialization`, which writes no spaces and escapes `/`.

/** The phone's old name for toggling the aimed entity, which it read as the
 * new one. The watch runs both the same. */
const LEGACY_AIMED_ACTION = "Point Control Toggle";
const AIMED_ACTION = "Toggle Aimed Entity";

/** One of the twists' strings as the watch reads it: an object whose values
 * are all strings, else empty. */
export function decodeMotionMap(raw: unknown): Record<string, string> {
  if (typeof raw !== "string" || raw === "") return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {};
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return {};
  const entries = Object.entries(parsed as Record<string, unknown>);
  if (!entries.every(([, v]) => typeof v === "string")) return {};
  return Object.fromEntries(entries) as Record<string, string>;
}

/** A map as the phone wrote it: keys sorted, no spaces, `/` as `\/`. */
export function encodeMotionMap(map: Readonly<Record<string, string>>): string {
  const sorted: Record<string, string> = {};
  for (const key of Object.keys(map).sort()) sorted[key] = map[key]!;
  return JSON.stringify(sorted).replace(/\//g, "\\/");
}

/** The twists' row read from a document. An action stored under the phone's
 * old name reads as the new one, as the phone's editor read it. */
export function readMotionActions(setting: CatalogSetting, document: BehaviorDocument | undefined): MotionActions {
  const actions = decodeMotionMap(document?.[setting.key]);
  for (const [gesture, action] of Object.entries(actions)) if (action === LEGACY_AIMED_ACTION) actions[gesture] = AIMED_ACTION;
  return {
    actions,
    scenes: setting.sceneKey === undefined ? {} : decodeMotionMap(document?.[setting.sceneKey]),
    scripts: setting.scriptKey === undefined ? {} : decodeMotionMap(document?.[setting.scriptKey]),
  };
}

/** One gesture's action, Disabled when none is stored. */
export function motionAction(value: MotionActions, gesture: string): string {
  return value.actions[gesture] ?? "Disabled";
}

/** The row with one gesture's action picked. Its targets are kept, as the
 * phone kept them. */
export function withMotionAction(value: MotionActions, gesture: string, action: string): MotionActions {
  return { ...value, actions: { ...value.actions, [gesture]: action } };
}

/** The row with one gesture's scene or script picked; an empty one removes
 * the gesture's target, as the phone did. */
export function withMotionTarget(value: MotionActions, kind: "scenes" | "scripts", gesture: string, entityId: string): MotionActions {
  const id = entityId.trim();
  const targets = { ...value[kind] };
  if (id === "") delete targets[gesture];
  else targets[gesture] = id;
  return { ...value, [kind]: targets };
}

/** Every catalog setting's value with the edits laid over the document. */
export function formValues(
  document: BehaviorDocument | undefined,
  edits: SettingEdits = new Map(),
  catalog: WatchSettingsCatalog = WATCH_SETTINGS_CATALOG,
): Map<string, SettingValue> {
  const out = new Map<string, SettingValue>();
  for (const setting of catalogSettings(catalog)) {
    out.set(setting.key, edits.has(setting.key) ? edits.get(setting.key)! : settingValue(setting, document));
  }
  return out;
}

/** Whether a row is drawn, given the form's values after defaults. A row
 * whose `showIf` names a key the form has no value for stays hidden. */
export function isShown(setting: CatalogSetting, values: ReadonlyMap<string, SettingValue>): boolean {
  return conditionHolds(setting.showIf, values) && conditionHolds(setting.andShowIf, values);
}

function conditionHolds(
  condition: CatalogSetting["showIf"],
  values: ReadonlyMap<string, SettingValue>,
): boolean {
  if (condition === undefined) return true;
  if (!values.has(condition.key)) return false;
  const value = values.get(condition.key);
  if (condition.notEquals !== undefined) return !sameValue(value, condition.notEquals);
  return sameValue(value, condition.equals);
}

/** A value as it is kept: a color as `#RRGGBB`, a list of domains sorted. */
function cleanValue(setting: CatalogSetting, value: SettingValue): SettingValue {
  if (setting.type === "color" && typeof value === "string") return normalizeColor(value) ?? value;
  if (setting.type === "time" && typeof value === "string") return normalizeTime(value) ?? value;
  if (setting.type === "domains") return domainList(value);
  return value;
}

function putEdit(next: Map<string, SettingValue>, document: BehaviorDocument | undefined, setting: CatalogSetting, value: SettingValue): void {
  const clean = cleanValue(setting, value);
  if (sameValue(clean, settingValue(setting, document))) next.delete(setting.key);
  else next.set(setting.key, clean);
}

/**
 * The edits after one row changes, with the rows the phone moved beside it
 * (`formLinks`). A row set back to what the document already says is no
 * edit at all, so the form stops being dirty when every change has been
 * undone by hand.
 */
export function withEdit(
  edits: SettingEdits,
  document: BehaviorDocument | undefined,
  setting: CatalogSetting,
  value: SettingValue,
  catalog: WatchSettingsCatalog = WATCH_SETTINGS_CATALOG,
): Map<string, SettingValue> {
  const next = new Map(edits);
  putEdit(next, document, setting, value);
  const byKey = new Map(catalogSettings(catalog).map((s) => [s.key, s]));
  for (const [key, linked] of formLinks(setting.key, value, formValues(document, next, catalog))) {
    const other = byKey.get(key);
    if (other !== undefined) putEdit(next, document, other, linked);
  }
  return next;
}

/** The phone's twist strengths as fine tune levels, and back: Low, Medium
 * and High set 4, 6 and 8, and a level takes the strength nearest it
 * (`tierPresets` and `closestTier` in the phone's deleted
 * `MotionGestureSettingsView`). The watch tells twists apart by the level
 * alone; the strength only turns them on or off. */
export const TWIST_LEVELS: Readonly<Record<string, number>> = { Low: 4, Medium: 6, High: 8 };

export function twistStrength(level: number): string {
  return level < 5 ? "Low" : level < 7 ? "Medium" : "High";
}

/**
 * Rows the phone moved beside one row, inside the form so the page shows
 * them at once: picking a twist strength sets the fine tune to its level,
 * and moving the fine tune picks the strength nearest it while twists are
 * on. Off leaves the fine tune alone.
 */
function formLinks(key: string, value: SettingValue, values: ReadonlyMap<string, SettingValue>): [string, SettingValue][] {
  if (key === "motionGestureSensitivity" && typeof value === "string" && TWIST_LEVELS[value] !== undefined) {
    return [["motionGestureSensitivityLevel", TWIST_LEVELS[value]!]];
  }
  if (key === "motionGestureSensitivityLevel" && typeof value === "number" && values.get("motionGestureSensitivity") !== "Off") {
    return [["motionGestureSensitivity", twistStrength(value)]];
  }
  return [];
}

/** The keys whose edited value differs from the loaded one. Empty means
 * there is nothing to save. */
export function dirtyKeys(
  document: BehaviorDocument | undefined,
  edits: SettingEdits,
  catalog: WatchSettingsCatalog = WATCH_SETTINGS_CATALOG,
): string[] {
  const byKey = new Map(catalogSettings(catalog).map((s) => [s.key, s]));
  return [...edits.entries()]
    .filter(([key, value]) => {
      const setting = byKey.get(key);
      return setting !== undefined && !sameValue(settingValue(setting, document), value);
    })
    .map(([key]) => key);
}

/**
 * Writes the phone makes beside a setting, which the panel has to make too or
 * the watch reads the result differently.
 *
 * - Picking any top-section double-tap other than Room jump turns the older
 *   room quick jump switch off on the phone. The watch still treats that
 *   switch as Room jump for a double-tap with no action of its own, so
 *   leaving it on would make Disabled jump to a room. Only a switch that is
 *   on is touched: the panel changes as little of the document as it can.
 *   Switch house counts as any other action.
 * - The page title is `pageTitleMode`, and the older `showPageTitle` and
 *   `pageTitleStyle` are what the watch reads when it is absent. Picking a
 *   mode writes them as the app's own `setPageTitleMode` does (Off: no
 *   title; On: a title, and an Auto style becomes Pill; Auto: a title in the
 *   Auto style), so the old keys never say something else.
 */
function linkedWrites(key: string, value: SettingValue, doc: Record<string, unknown>): void {
  if (key === "topSectionDoubleTapAction" && value !== "Room Jump" && doc.roomQuickJumpEnabled === true) {
    doc.roomQuickJumpEnabled = false;
  }
  if (key === "pageTitleMode" && (value === "Off" || value === "On" || value === "Auto")) {
    doc.showPageTitle = value !== "Off";
    if (value === "Auto") doc.pageTitleStyle = "Auto";
    else if (value === "On" && doc.pageTitleStyle === "Auto") doc.pageTitleStyle = "Pill";
  }
}

/** The twists' strings a save writes: only a map that changed, and an empty
 * one as no key, as the watch's own encoder stores none. */
function writeMotion(setting: CatalogSetting, document: BehaviorDocument, value: SettingValue, out: Record<string, unknown>): void {
  if (typeof value !== "object" || Array.isArray(value)) return;
  const motion = value as MotionActions;
  const before = readMotionActions(setting, document);
  const parts: [string | undefined, keyof MotionActions][] = [[setting.key, "actions"], [setting.sceneKey, "scenes"], [setting.scriptKey, "scripts"]];
  for (const [key, part] of parts) {
    if (key === undefined || canonical(before[part]) === canonical(motion[part])) continue;
    if (Object.keys(motion[part]).length === 0) delete out[key];
    else out[key] = encodeMotionMap(motion[part]);
  }
}

/**
 * The document a save sends: the whole loaded document, every key kept as it
 * was read, with only the edited keys changed.
 *
 * An entity left empty removes its key, which is how the phone stores "no
 * target", and so does a list of domains left empty, as the phone's encoder
 * did. The twists' row writes only the strings that changed
 * (`writeMotion`). Every other edit is written as its value, a default
 * included: a key set back to its default may be written explicitly.
 */
export function buildSaveDocument(
  document: BehaviorDocument,
  edits: SettingEdits,
  catalog: WatchSettingsCatalog = WATCH_SETTINGS_CATALOG,
): BehaviorDocument {
  const out: Record<string, unknown> = structuredClone(document);
  const byKey = new Map(catalogSettings(catalog).map((s) => [s.key, s]));
  for (const [key, value] of edits) {
    const setting = byKey.get(key);
    if (setting === undefined) continue;
    if (setting.type === "entity" && typeof value === "string" && value.trim() === "") {
      delete out[key];
    } else if (setting.type === "color" && typeof value === "string") {
      const color = normalizeColor(value);
      if (color !== undefined) out[key] = color;
    } else if (setting.type === "domains") {
      const list = domainList(value);
      if (list.length === 0) delete out[key];
      else out[key] = list;
    } else if (setting.type === "motionGestures") {
      writeMotion(setting, document, value, out);
    } else {
      out[key] = typeof value === "string" ? value.trim() : value;
    }
    linkedWrites(key, value, out);
  }
  return out;
}

/** An enum's choices, plus the stored value when it is not among them, so a
 * value from a newer or older app is shown as what it is and kept unless
 * someone picks another. */
export function optionsFor(setting: CatalogSetting, value: SettingValue): SettingOption[] {
  const options = setting.options ?? [];
  if (typeof value !== "string" || value === "" || options.some((o) => o.value === value)) return options;
  return [...options, { value, label: value }];
}

/** Where a saved document has got to. `none`: the watch has no record. */
export type DeliveryState = "none" | "waiting" | "delivered";

/** A device has a revision once the watch's own signed read has carried it
 * there, or the watch's iPhone wrote it in its one-time move, which the
 * store records as `delivered_revision`. */
export function deliveryState(record: Pick<WatchConfigRecord, "revision" | "delivered_revision"> | undefined): DeliveryState {
  if (record === undefined || record.revision <= 0) return "none";
  return record.delivered_revision >= record.revision ? "delivered" : "waiting";
}

/** Whether a device said it could not decode the revision the store holds
 * now. An older rejection is history: a later save replaced what it was
 * about. False on an integration that does not send the field. */
export function rejectedNow(record: Pick<WatchConfigRecord, "revision" | "rejected_revision"> | undefined): boolean {
  if (record === undefined || record.revision <= 0) return false;
  return record.rejected_revision === record.revision;
}

/** Who saved a record, for the head lines: "saved here" for the panel, else
 * "from the watch" (the writer signed as the watch's own pair, whether the
 * watch or its iPhone sent it), or "from the iPhone" for a phone's own
 * record, which only the phone writes. With `ownerId`, a watch's record
 * saved by anyone but the panel and the watch itself is "from the iPhone":
 * an iPhone changing its watch's settings (capability
 * `phone_watch_settings`) saves under its own id. Lower case; the caller
 * capitalises. */
export function savedByWords(
  updatedBy: string | null | undefined,
  device: SettingDevice = "watch",
  ownerId?: string | null,
): string {
  if (updatedBy === "panel") return "saved here";
  if (device === "watch" && ownerId && updatedBy && updatedBy !== ownerId) return "from the iPhone";
  return `from the ${deviceNoun(device)}`;
}

/** The same at the start of a line: "Saved here", "From the iPhone". */
export function savedByLine(updatedBy: string | null | undefined, device: SettingDevice = "watch", ownerId?: string | null): string {
  const words = savedByWords(updatedBy, device, ownerId);
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** The plain line a head or foot shows about the stored copy: "Saved here 3
 * min ago", "Saved from the watch just now". `when` is `agoWords` output, or
 * empty for a time that will not parse. The revision number is jargon to a
 * new user, so callers keep it for a tooltip. */
export function savedLine(
  updatedBy: string | null | undefined,
  when: string,
  device: SettingDevice = "watch",
  ownerId?: string | null,
): string {
  const by = updatedBy === "panel" ? "here" : savedByWords(updatedBy, device, ownerId);
  return `Saved ${by}${when ? ` ${when}` : ""}`;
}

/** While a save waits for a device: the short pill for a tight toolbar, the
 * line that says what to do (its tooltip, and the foot bar after "Waiting"),
 * and the whole sentence where there is room. */
export const WAITING_PILL_TEXT = waitingPillText("watch");
export const COLLECTED_PILL_TEXT = "Synced";
export const WAITING_HELP_TEXT = waitingHelpText("watch");
export const WAITING_TEXT = waitingText("watch");

/** The pill while a save waits, naming the device it waits for. */
export function waitingPillText(device: SettingDevice): string {
  return `Waiting for the ${deviceNoun(device)}`;
}

/** The help line while a save waits, naming the device it waits for. */
export function waitingHelpText(device: SettingDevice): string {
  return `Open HouseLit on the ${deviceNoun(device)} to get it.`;
}

/** The whole sentence while a save waits, naming the device. */
export function waitingText(device: SettingDevice): string {
  return `Waiting. ${waitingHelpText(device)}`;
}

/** An editor's title while Home Assistant holds no record of its kind:
 * "No menus from this watch yet.", or "No menus on this iPhone yet." for a
 * phone, whose records start here and never come from the phone. */
export function noRecordTitle(what: string, device: SettingDevice, platform?: DevicePlatform | null): string {
  return device === "iphone" ? `No ${what} on this ${deviceNoun(device, platform)} yet.` : `No ${what} from this watch yet.`;
}

/** The device in a sentence: "watch" or "iPhone", and "phone" for an Android
 * phone when its `platform` is known. */
export function deviceNoun(device: SettingDevice, platform?: DevicePlatform | null): string {
  return platformNoun(platformOf({ device_kind: device, platform: platform ?? null }));
}

/** The code of a WebSocket error, such as `conflict` or `no_record`. */
export function errorCode(err: unknown): string | undefined {
  const code = (err as { code?: unknown } | null | undefined)?.code;
  return typeof code === "string" ? code : undefined;
}

/**
 * The revision the store holds, read from a `conflict` error.
 *
 * The integration's error carries only a code and a message, and the message
 * begins "stored revision is N". A `revision` field is read first, so a later
 * integration that sends one is understood without a change here. Undefined
 * when neither says.
 */
export function conflictRevision(err: unknown): number | undefined {
  const e = err as { revision?: unknown; data?: { revision?: unknown }; message?: unknown } | null | undefined;
  for (const candidate of [e?.revision, e?.data?.revision]) {
    if (typeof candidate === "number" && Number.isInteger(candidate) && candidate >= 0) return candidate;
  }
  const m = typeof e?.message === "string" ? /stored revision is (\d+)/i.exec(e.message) : null;
  return m ? Number(m[1]) : undefined;
}

/**
 * The devices whose settings this view edits: watches only. A phone has no
 * watch behavior of its own, the Library is not a device, and an orphan is
 * an id no watch answers for any more, so nothing saved under it would ever
 * be read.
 */
export function settingsWatches(owners: readonly OwnerSummary[]): OwnerSummary[] {
  return owners.filter((o) => deviceKindOf(o) === "watch" && !o.is_orphan);
}

/**
 * The devices the Watch app's own screens list: the watches, then the
 * iPhones when the home has phone pages (`phones`, see `phone-pages.ts`)
 * and the phone's app shows them (`phoneShowsPages`).
 * A phone keeps its own pages, status pages, menus, rooms and settings, read
 * and saved like a watch's and never from one. No Library, no orphan.
 */
export function watchAppDevices(owners: readonly OwnerSummary[], phones: boolean): OwnerSummary[] {
  const watches = settingsWatches(owners);
  if (!phones) return watches;
  return [...watches, ...owners.filter((o) => phoneShowsPages(o) && !o.is_orphan)];
}

/** The Settings page's title for the device on it. */
export function settingsTitle(device: SettingDevice, platform?: DevicePlatform | null): string {
  return device === "iphone" ? `${platformNounTitle(platformOf({ device_kind: device, platform: platform ?? null }))} settings` : "Watch settings";
}

/** The setting that gives an iPhone's pages the watch's look. */
const PAGE_LOOK_KEY = "phonePageLook";

/** The catalog's sections as one device reads them: only the settings whose
 * `devices` names it, and no section left empty. A setting that names no
 * device is the watch's alone. A choice with its own `devices` stays only
 * for those. On an iPhone a row's `phoneShowIf` becomes a second condition
 * it must meet (`andShowIf`). With `form` "ipad" the iPhone's rows and the
 * iPad's own, without the choice of a watch's look and what only that look
 * reads: an iPad has the one look (the app's `drawnSections`). */
export function catalogFor(
  device: SettingDevice,
  catalog: WatchSettingsCatalog = WATCH_SETTINGS_CATALOG,
  platform?: DevicePlatform | null,
  form?: DeviceForm | null,
): CatalogSection[] {
  const reader = catalogDeviceOf(device, platform);
  const reads = (devices: readonly CatalogDevice[]) =>
    devices.includes(reader) || (reader === "iphone" && form === "ipad" && devices.includes("ipad"));
  const withOptions = (s: CatalogSetting): CatalogSetting =>
    s.options?.some((o) => o.devices !== undefined)
      ? { ...s, options: s.options.filter((o) => o.devices === undefined || reads(o.devices)) }
      : s;
  const pad = reader === "iphone" && form === "ipad";
  const onThis = (s: CatalogSetting): boolean => reads(s.devices ?? ["watch"])
    && !(pad && (s.key === PAGE_LOOK_KEY || (s.phoneShowIf?.key === PAGE_LOOK_KEY && s.phoneShowIf.equals === "watch")));
  const forDevice = (setting: CatalogSetting): CatalogSetting => {
    const own = withOptions(setting);
    // "this iPhone" is the iPad; another iPhone keeps its name.
    const says = (words: string) => words.replaceAll("his iPhone", "his iPad");
    const s = !pad ? own : {
      ...own,
      ...(own.help === undefined ? {} : { help: says(own.help) }),
      ...(own.phoneHelp === undefined ? {} : { phoneHelp: says(own.phoneHelp) }),
    };
    if (reader === "wearos") {
      if (s.wearLabel === undefined && s.wearHelp === undefined) return s;
      return { ...s, ...(s.wearLabel === undefined ? {} : { label: s.wearLabel }), ...(s.wearHelp === undefined ? {} : { help: s.wearHelp }) };
    }
    if (device !== "iphone") return s;
    return {
      ...s,
      ...(s.phoneShowIf === undefined ? {} : { andShowIf: s.phoneShowIf }),
      ...(s.phoneHelp === undefined ? {} : { help: s.phoneHelp }),
      ...(reader === "android" && s.androidHelp !== undefined ? { help: s.androidHelp } : {}),
      ...(reader === "iphone" && s.iphoneDefault !== undefined ? { default: s.iphoneDefault } : {}),
      ...(reader === "android" && s.androidDefault !== undefined ? { default: s.androidDefault } : {}),
    };
  };
  return catalog.sections
    .map((section) => ({
      ...section,
      settings: section.settings.filter(onThis).map(forDevice),
    }))
    .filter((section) => section.settings.length > 0);
}

/** A watch's name in the tabs and the head. Both real watches report
 * themselves as "Apple Watch", so a name two watches share takes the paired
 * phone's, the way the panel's device list tells them apart. */
export function watchName(watch: OwnerSummary, watches: readonly OwnerSummary[]): string {
  const name = watch.device_name ?? watch.owner_watch_id;
  const shared = watches.filter((w) => (w.device_name ?? w.owner_watch_id) === name).length > 1;
  return shared && watch.paired_iphone_name ? `${name} (${watch.paired_iphone_name})` : name;
}

// ── the main house ───────────────────────────────────────────────────────
//
// A watch with several homes takes its watch settings and notification style
// from one, its main house, and the integration marks the watch on any other
// (`main_house: false` on the owner row). There the page says where to change
// them instead of offering an editor the watch would never read. Plan: app
// repo docs/pages_in_home_assistant_step5_settings_owner.md.

/** What Watch settings shows, in place of both editors, on a home that is not
 * the watch's main house. */
export const SETTINGS_MAIN_HOUSE_TEXT = "This watch takes its settings from its main home. Change them there.";

/** Whether `owner` takes its watch settings and notification style from
 * another home. Only an explicit `false` does: an older integration, and a
 * watch with one home, send nothing. */
export function takesSettingsFromAnotherHome(owner: Pick<OwnerSummary, "main_house"> | undefined): boolean {
  return owner?.main_house === false;
}

// ── no record yet ────────────────────────────────────────────────────────
//
// Home Assistant holds nothing of a kind for the watch yet. The panel makes
// the first record itself, a save over revision 0 that the integration takes
// for a paired watch, or the iPhone app moves its own copy here once, the
// first time the updated app opens. That move sends a kind only while Home
// Assistant holds none, so a save here first would leave the iPhone's setup
// behind for good. While an iPhone may still send it (`has_iphone` on the
// owner row) every watch editor waits, and a small link that asks first
// opens the editor anyway. With no iPhone to wait for, the editor opens
// ready on what its first record would hold (one empty page, the defaults),
// unsaved and only in memory, and its first Save creates the record. Until
// then the watch keeps what it has (`WatchConfigClient`, `.noRecord`). Plans:
// app repo docs/pages_in_home_assistant_step4.md, "4e build contract", and
// docs/phone_watch_link_removal_2026-10.md, step 6, "Panel waits for the
// move".

/** What a watch editor does when Home Assistant holds no record of its kind.
 * `wait`: an iPhone may still move the watch's setup here, so the text says
 * so, and a small link that asks first opens the editor anyway. `start`:
 * nothing is coming, so the editor opens ready and the first Save creates
 * the record. */
export type NoRecordStart = "wait" | "start";

/** What the wait rules read of a watch's row. */
export type MoveWaitFacts = Partial<Pick<OwnerSummary, "app_version" | "device_kind" | "platform" | "has_iphone" | "holds_old_setup" | "owner_iphone_moves" | "another_iphone_moves">>;

/** A watch from before the move whose app is too old to send its setup. It
 * cannot read anything here either, so it waits for that update, whatever its
 * iPhone has done. */
export function waitsForWatchUpdate(owner: MoveWaitFacts | undefined): boolean {
  return owner !== undefined
    && deviceKindOf(owner) === "watch"
    && owner.holds_old_setup === true
    && setupMoveNeedsUpdate(gateVersion(owner));
}

/** The no-record state for the watch being edited. Only an explicit `true`,
 * or a watch that waits for its own update, waits: a watch with no iPhone, and
 * an integration older than the field, open ready, so old data meets no new
 * block. */
export function noRecordStart(owner: MoveWaitFacts | undefined): NoRecordStart {
  return owner?.has_iphone === true || waitsForWatchUpdate(owner) ? "wait" : "start";
}

/** The no-record line while the iPhone's move may still come. */
export const WAIT_FOR_IPHONE_TEXT =
  "Waiting for your iPhone. Update HouseLit on your iPhone and open it once. Your watch setup moves here by itself.";

/** The no-record line while the watch's app is too old for the move
 * (`setupMoveNeedsUpdate`): no iPhone below that release ever sends it, so
 * "open it once" would not help. Worded to stay true before and after the
 * release reaches the App Store. */
export const WAIT_FOR_UPDATE_TEXT =
  `Needs HouseLit ${versionForCopy(SETUP_MOVE_PUBLIC_VERSION)} or later. Until then your watch keeps its current setup. Once your iPhone has it, open the app once and the setup moves here by itself.`;

/** The no-record line while the iPhone that paired the watch already runs an
 * app that moves (`owner_iphone_moves`): telling that person to update it
 * would be false. Its move may still be on the way, or it may have nothing to
 * send, so this says neither. */
export const WAIT_PHONE_MOVES_TEXT =
  "Your iPhone is up to date. Open HouseLit on it once if you have not. If nothing more comes here, use what is on the watch.";

/** The same while the watch itself is what is too old: its iPhone is done, or
 * nearly, and the watch cannot send its own setup yet. */
export const WAIT_WATCH_UPDATE_TEXT =
  `Your iPhone is up to date. Your watch needs HouseLit ${versionForCopy(SETUP_MOVE_PUBLIC_VERSION)} or later to send its setup here. Until then it keeps its current setup.`;

/** The no-record line while the iPhone the watch names does not move, and
 * another iPhone of the same person does: most often the same iPhone, paired
 * again under a new id. Updating or opening it changes nothing here. */
export const WAIT_OTHER_PHONE_TEXT =
  "One of your iPhones is up to date, but it did not set up this watch, so it has nothing to send for it. If nothing more comes here, use what is on the watch.";

/** The same for a too old watch with no iPhone left to wait for, whose iPhone
 * may be old or gone: the wait was ended by hand, or the iPhone was forgotten.
 * It names the watch's update and makes no claim about the iPhone. */
export const WAIT_WATCH_ONLY_UPDATE_TEXT =
  `Your watch needs HouseLit ${versionForCopy(SETUP_MOVE_PUBLIC_VERSION)} or later to send its setup here. Until then it keeps its current setup.`;

/** What the wait lines know of the iPhone. `true`: the iPhone the watch names
 * runs an app that moves, or has finished. `"another"`: it does not, and
 * another iPhone of the same person does. `"watch-only"`: only the watch's own
 * update is awaited, and nothing is known of its iPhone. Anything else says
 * nothing, so an integration older than these fields says what it always
 * said. */
export type PhoneMoves = boolean | null | "another" | "watch-only";

/** `PhoneMoves` from a watch's row. */
export function phoneMovesOf(owner: MoveWaitFacts | undefined): PhoneMoves | undefined {
  if (owner?.owner_iphone_moves === true) return true;
  if (owner?.has_iphone !== true && waitsForWatchUpdate(owner)) return "watch-only";
  if (owner?.another_iphone_moves === true) return "another";
  return owner?.owner_iphone_moves;
}

/** The no-record line for this watch. Every wait line the watch screens and
 * lists show goes through this. `phoneMoves` comes from `phoneMovesOf`. */
export function waitForIphoneText(appVersion: string | null | undefined, phoneMoves?: PhoneMoves): string {
  const tooOld = setupMoveNeedsUpdate(appVersion);
  if (phoneMoves === "watch-only") return WAIT_WATCH_ONLY_UPDATE_TEXT;
  if (phoneMoves === true) return tooOld ? WAIT_WATCH_UPDATE_TEXT : WAIT_PHONE_MOVES_TEXT;
  if (phoneMoves === "another") return tooOld ? WAIT_WATCH_UPDATE_TEXT : WAIT_OTHER_PHONE_TEXT;
  return tooOld ? WAIT_FOR_UPDATE_TEXT : WAIT_FOR_IPHONE_TEXT;
}

/** What a refused write says, where the panel does not know which watch it
 * was about. True whatever that watch's iPhone runs. */
export const AWAITING_MOVE_TEXT =
  "Waiting for your iPhone. Open HouseLit on it once, and update it first if it is older. Try again after that.";

/** The small link that opens the editor anyway while the move may still
 * come. */
export const START_FRESH_BUTTON = "Start fresh instead";

/** What the link asks before it opens the editor. */
export const START_FRESH_CONFIRM_TEXT =
  "Your first Save replaces the setup on your watch, and your iPhone's setup will not move here. Start fresh?";

/** Whether "Start fresh instead" is offered for this watch while it waits.
 * Not while its app is too old for the move: a start there would make the
 * move skip that kind for good once the update arrives, and the watch's own
 * setup would be lost. */
export function offersStartFresh(owner: Pick<OwnerSummary, "app_version"> | undefined): boolean {
  return !setupMoveNeedsUpdate(gateVersion(owner));
}

/** The way out of a wait whose iPhone is gone (`move-wait-out.ts`). "Start
 * fresh instead" replaces the watch's setup. This keeps it: the watch sends
 * its own copy here. */
export const NO_IPHONE_QUESTION = "No longer have that iPhone?";
/** The same when an iPhone of this person is there and already runs an app
 * that moves, so the question does not assume it is gone. */
export const NOTHING_MORE_QUESTION = "Nothing more coming from your iPhone?";
export const USE_WATCH_BUTTON = "Use what is on the watch";

/** The question for this watch's way out. */
export function useWatchQuestion(phoneMoves: PhoneMoves | undefined): string {
  return phoneMoves === true || phoneMoves === "another" ? NOTHING_MORE_QUESTION : NO_IPHONE_QUESTION;
}

/** The part of the way out's ask about settings. A watch may be unable to send
 * them, as it can seed only a copy it took from this home, and then the panel
 * shows the standard ones. */
const USE_WATCH_SETTINGS_TEXT =
  "If it cannot send its settings, it keeps them, and your first Save of settings here replaces them.";

/** What the way out asks first. The watch may hold less than its iPhone: a
 * free plan's watch may keep one page. A kept copy is only the watch's once it
 * has sent it: an iPhone's move still lands for any kind with no record. */
export const USE_WATCH_CONFIRM_TEXT =
  `Use what is on the watch? Open HouseLit on the watch next, before you update or open your iPhone. The watch sends its setup here when its app opens. ${USE_WATCH_SETTINGS_TEXT} Until the watch has sent it, what your iPhone sends lands first.`;

/** The same with an iPhone that already runs an app that moves. It may have
 * nothing left to send, so this does not promise it holds a copy. */
export const USE_WATCH_PHONE_MOVES_CONFIRM_TEXT =
  `Use what is on the watch? Open HouseLit on the watch next. It sends its setup here when its app opens. ${USE_WATCH_SETTINGS_TEXT} Anything your iPhone has not sent yet may be left out.`;

/** What the way out asks for this watch. */
export function useWatchConfirmText(phoneMoves: PhoneMoves | undefined): string {
  return phoneMoves === true || phoneMoves === "another" ? USE_WATCH_PHONE_MOVES_CONFIRM_TEXT : USE_WATCH_CONFIRM_TEXT;
}

/** Fired, composed, when a wait has ended. The panel reads the owners again. */
export const MOVE_WAIT_ENDED_EVENT = "wa-move-wait-ended";

/** Which watch waits, on a screen about several. */
export function waitingWatchText(name: string): string {
  return `${name} is waiting for its iPhone.`;
}

/** Whether a watch can take the way out. Not while its app is too old to send
 * its setup: its line says to update it, and then this is offered. */
export function offersUseWatch(owner: Pick<OwnerSummary, "app_version"> | undefined): boolean {
  return owner !== undefined && !setupMoveNeedsUpdate(gateVersion(owner));
}


/** Whether a start may go ahead. While waiting it asks first, with the one
 * modal the panel uses (`window.confirm`); tests pass their own `ask`. */
export function mayStart(
  state: NoRecordStart,
  ask: (text: string) => boolean = (text) => window.confirm(text),
): boolean {
  return state === "start" || ask(START_FRESH_CONFIRM_TEXT);
}

/** The line over a watch screen while Home Assistant holds no record of its
 * kind for the watch and no iPhone will send one. The screen opens ready, on
 * an empty page or the defaults, and nothing is stored until the first Save.
 * Until then the watch keeps what it has (`WatchConfigClient`, `.noRecord`). */
export const NEW_WATCH_TEXT = newDeviceText("watch");

/** `NEW_WATCH_TEXT` for the device on the screen: an iPhone's own records
 * start here the same way. */
export function newDeviceText(device: SettingDevice, platform?: DevicePlatform | null): string {
  const noun = deviceNoun(device, platform);
  return `New ${noun}. The ${noun} keeps what it has until you save here. Your first Save replaces it.`;
}

// ── a first Save on a watch from before the setup move ───────────────────
//
// A watch the old phone link set up runs a setup of its own. When the wait for
// its iPhone is over, the panel's editors open ready on the defaults, and a
// first Save replaces what the watch has. Two things make that a surprise, and
// the owner row says when each applies.
//
// `seed_pending`: the wait has just ended and the watch has not polled since,
// so its own setup may still come. A record made first stops that seed for
// good, and the watch then takes the record over its own copy. The header says
// so only until that poll, as nothing says when a seed has finished.
//
// `seed_may_land`: that first poll proves nothing by itself, as the seed is
// still on its way, or a short session or a failed put ends it with the seed
// unsent. So for 10 minutes after the poll a first record of a kind the watch
// seeds still asks. A seed pass takes seconds, and the watch reports nothing
// for a kind it has none of, so after that a kind with no record has nothing
// coming, and asking would only send someone to open a watch with nothing to
// send. A record of the kind ends it sooner. This ends a question, and it is
// no timer on the wait.
//
// The settings are apart. `holds_old_setup` with no settings record asks for as
// long as there is none, as the watch cannot always send them and runs its own.
// `standard_settings` ends that, the one kind where the watch reports it has
// nothing of its own.
//
// With no settings record the watch cannot always send its settings, so the
// page shows the standard ones while the watch runs its own.
//
// All of it is an ask, never a refusal: a person can always go on. A watch a
// code first paired has none of it, and reads "New watch" as before.

/** What the watch's seed can make a first record of. */
const SEEDED_KINDS: ReadonlySet<string> = new Set(["behavior", "notification_style", "pages", "menus", "voice", "status_pages", "control_center"]);

/** What a first Save rule reads of a watch's row. */
export type FirstSaveOwner = Pick<OwnerSummary, "app_version" | "device_kind" | "has_iphone" | "holds_old_setup" | "seed_pending" | "seed_may_land" | "standard_settings">;

/** What a device waits for on Home while its own setup may still come. */
export const WATCH_SEED_LABEL = "the watch to send its setup";

/** The header's words while the watch's own setup may still come. */
export const WAITING_FOR_WATCH_STATUS = `Waiting for ${WATCH_SEED_LABEL}`;

/** The line under them. */
export const WAITING_FOR_WATCH_TEXT = "Waiting for the watch to send its setup. Open HouseLit on the watch first.";

/** The same, on a screen about several watches. */
export function waitingForNamedWatchText(name: string): string {
  return `Waiting for ${name} to send its setup. Open HouseLit on that watch first.`;
}

/** What a first Save or a new page asks while the watch's setup may still come. */
export const SEED_PENDING_ASK_TEXT =
  "Your watch has not sent its setup yet. Open HouseLit on the watch first. Saving now replaces what is on the watch. Go on anyway?";

/** A kind's empty line while the watch's seed may still be landing
 * (`seedMayLand`). It holds no claim about what is on the watch. */
export const SEED_MAY_LAND_EMPTY_TEXT = "Nothing here from this watch yet. Open HouseLit on it.";

/** The header's words for a settings page whose watch runs its own settings. */
export const KEEPS_OWN_SETTINGS_STATUS = "Keeps its own settings, not saved here yet";

/** The line under them. */
export const KEEPS_OWN_SETTINGS_TEXT =
  "This watch keeps its own settings until you save here. The settings shown are the standard ones, not the watch's. Your first Save replaces them.";

/** What a first Save of those settings asks. */
export const REPLACE_OWN_SETTINGS_ASK_TEXT =
  "Replace the settings on your watch? It runs its own settings now, and this page shows the standard ones. Saving sends all of them to the watch. Go on?";

/** The header's words for a watch that said it runs the standard settings. */
export const STANDARD_SETTINGS_STATUS = "Using the standard settings, not saved yet";

/** The line under them. */
export const STANDARD_SETTINGS_TEXT = "This watch uses the standard settings. Nothing is saved here until your first Save.";

/** The header's words for another kind on such a watch: it is not a new watch. */
export const NOT_SAVED_HERE_STATUS = "Not saved here yet";

/** The line under them. */
export const NOT_SAVED_HERE_TEXT = "This watch keeps what it has until you save here. Your first Save replaces it.";

/** Whether this watch's own setup may still come here. Not a watch still in
 * the wait, whose lines say so, and not one too old to send anything, as that
 * would say to wait for what never comes. */
export function waitsForWatchSeed(owner: Partial<FirstSaveOwner> | undefined): boolean {
  return owner !== undefined
    && deviceKindOf(owner) === "watch"
    && owner.has_iphone !== true
    && owner.seed_pending === true
    && !setupMoveNeedsUpdate(gateVersion(owner));
}

/** Whether this watch from before the move polled so lately since its wait
 * ended that its seed may still be landing (`seed_may_land`). */
export function seedMayLand(owner: Partial<FirstSaveOwner> | undefined): boolean {
  return owner !== undefined
    && deviceKindOf(owner) === "watch"
    && owner.has_iphone !== true
    && owner.holds_old_setup === true
    && owner.seed_may_land === true
    && !setupMoveNeedsUpdate(gateVersion(owner));
}

/** What the header says of a kind with no record on this watch, in place of
 * "New watch", or undefined when that is right. */
export function noRecordWords(owner: Partial<FirstSaveOwner> | undefined, kind: string): { status: string; title: string } | undefined {
  if (owner === undefined || deviceKindOf(owner) !== "watch") return undefined;
  if (waitsForWatchSeed(owner) && SEEDED_KINDS.has(kind)) return { status: WAITING_FOR_WATCH_STATUS, title: `${WAITING_FOR_WATCH_TEXT} Saving now replaces what is on the watch.` };
  if (kind === "behavior" && owner.standard_settings === false) return { status: KEEPS_OWN_SETTINGS_STATUS, title: KEEPS_OWN_SETTINGS_TEXT };
  if (owner.holds_old_setup !== true) return undefined;
  if (kind !== "behavior") return { status: NOT_SAVED_HERE_STATUS, title: NOT_SAVED_HERE_TEXT };
  return owner.standard_settings === true
    ? { status: STANDARD_SETTINGS_STATUS, title: STANDARD_SETTINGS_TEXT }
    : { status: KEEPS_OWN_SETTINGS_STATUS, title: KEEPS_OWN_SETTINGS_TEXT };
}

/** What a first Save of these kinds asks on this watch, or undefined for none.
 * Not while the wait lasts: "Start fresh instead" has already asked. The
 * caller asks only for kinds with no record, which is what ends this per kind. */
export function firstSaveAskText(owner: Partial<FirstSaveOwner> | undefined, kinds: readonly string[]): string | undefined {
  if (owner === undefined || deviceKindOf(owner) !== "watch" || owner.has_iphone === true) return undefined;
  if (waitsForWatchSeed(owner) && kinds.some((k) => SEEDED_KINDS.has(k))) return SEED_PENDING_ASK_TEXT;
  // The watch's own word that it runs its own settings is a fact, whatever
  // paired it. A watch that has never said (null, or no field) stays below.
  if (kinds.includes("behavior") && owner.standard_settings === false) return REPLACE_OWN_SETTINGS_ASK_TEXT;
  if (owner.holds_old_setup !== true) return undefined;
  if (kinds.includes("behavior") && owner.standard_settings !== true) return REPLACE_OWN_SETTINGS_ASK_TEXT;
  if (!seedMayLand(owner)) return undefined;
  return kinds.some((k) => k !== "behavior" && SEEDED_KINDS.has(k)) ? SEED_PENDING_ASK_TEXT : undefined;
}

/** Whether a first Save of these kinds may go ahead (`firstSaveAskText`). With
 * nothing to ask it does; tests pass their own `ask`. */
export function mayFirstSave(
  owner: Partial<FirstSaveOwner> | undefined,
  kinds: readonly string[],
  ask: (text: string) => boolean = (text) => window.confirm(text),
): boolean {
  const text = firstSaveAskText(owner, kinds);
  return text === undefined || ask(text);
}

/** The header's word when the settings are saved but the notification style
 * is not: the device is not new, only that one record is. */
export const STYLE_NOT_SAVED_STATUS = "Notification style not saved yet";

/** `newDeviceText` for that case, the header's tooltip and the page's note. */
export function styleNotSavedText(device: SettingDevice): string {
  const noun = deviceNoun(device);
  return `Home Assistant does not hold this ${noun}'s notification style yet. Its cards show the defaults until you save here. Your first Save replaces the ${noun}'s own style.`;
}

/** Beside a greyed-out Save on a new watch's screen before any change. */
export const NOTHING_TO_SAVE_TEXT = "Nothing to save yet. Make a change first.";

/** What the page editor says when Home Assistant holds a pages record this
 * panel cannot read, such as one from a newer schema. The editor does not
 * open ready: a save over revision 0 would only meet a conflict. */
export function pagesUnreadableText(device: SettingDevice): string {
  return `Home Assistant holds pages for this ${deviceNoun(device)} that this panel cannot read. Update HouseLit in ${integrationStoreName()}, then reload.`;
}

/** `pagesUnreadableText` for a watch. */
export const PAGES_UNREADABLE_TEXT = pagesUnreadableText("watch");

/** The same for Watch settings. */
export const SETTINGS_UNREADABLE_TEXT = "Home Assistant holds settings for this watch that this panel cannot read. Update the integration.";

/** Whether Home Assistant holds a record (revision above 0) whose document
 * `read` cannot take: not "no record yet", so the editor does not open
 * ready. */
export function watchRecordUnreadable(record: WatchConfigRecord | undefined, read: (document: unknown) => unknown): boolean {
  return record !== undefined && record.revision > 0 && read(record.document) === undefined;
}

/** A first save refused as `no_record`: the integration makes a first record
 * only for a watch it has a key for. The path is the one a new user finds
 * first: + Pair, on the Devices tab. Every watch editor says this same
 * line. */
export const PAIR_FIRST_TEXT = "Pair this watch first: on the Devices tab, press Pair.";

/** The same, said inside Watch settings, whose pairing card is below. */
export const SETTINGS_PAIR_FIRST_TEXT = "Pair this watch first, under Pair a device on this page.";

/** `BehaviorPreferences.currentSchemaVersion` in the app. */
export const BEHAVIOR_SCHEMA_VERSION = 1;

/**
 * Keys the app's decoder needs that the catalog does not show, each at the
 * app's own default (`BehaviorPreferences.init`). They are not optional in
 * Swift, so a document without them does not decode at all. The watch reads
 * none of the four any more (the crown no longer turns pages, and the grid
 * takes neither the double-tap speed nor the haptic strength), so they have
 * no row.
 */
const BEHAVIOR_APP_DEFAULTS: Readonly<Record<string, unknown>> = {
  crownSensitivity: "Normal",
  crownSwitchesPages: false,
  doubleTapSpeed: "Fast",
  hapticIntensity: "Medium",
};

/**
 * The first behavior document of a watch: what Watch settings opens on for
 * a watch Home Assistant holds no settings for, and what its first Save
 * sends with the edits on top. `schemaVersion`, every catalog setting at its
 * `initial` value or else its default, and the keys the app's decoder needs
 * beside them (`BEHAVIOR_APP_DEFAULTS`). A row whose default is nothing stored (an
 * entity with no target, no twist actions) is left out, as the phone stores
 * none, and so is a row only the iPhone reads (`phonePageLook`): a watch
 * never reads it, and on a phone an absent key is its default. Keys in
 * sorted order, as the phone's encoder writes them. A new object on every
 * call.
 */
export function watchBehaviorDefaults(catalog: WatchSettingsCatalog = WATCH_SETTINGS_CATALOG): BehaviorDocument {
  const fields: Record<string, unknown> = { schemaVersion: BEHAVIOR_SCHEMA_VERSION };
  for (const setting of catalogSettings(catalog)) {
    if ((setting.type === "entity" || setting.type === "motionGestures") && setting.default === "") continue;
    if (!(setting.devices ?? ["watch"]).includes("watch")) continue;
    fields[setting.key] = structuredClone(setting.initial ?? setting.default);
  }
  for (const [key, value] of Object.entries(BEHAVIOR_APP_DEFAULTS)) {
    if (!Object.hasOwn(fields, key)) fields[key] = structuredClone(value);
  }
  const sorted: Record<string, unknown> = {};
  for (const key of Object.keys(fields).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))) sorted[key] = fields[key];
  return sorted;
}

// ── pairing a device ─────────────────────────────────────────────────────
//
// A watch, or an iPhone, asks Home Assistant for a pairing and shows a six
// character code; somebody signed in types it into the "Pair a device" card.
// Or, for an iPhone, the card shows a QR code the phone scans. Plans: app
// repo docs/pages_in_home_assistant_step4.md, 4c, and
// docs/iphone_pairing_without_sign_in_2026-10.md, step 1.

/** A pairing code's length. */
export const PAIR_CODE_LENGTH = 6;

/** The card's title, in both places it is drawn. */
export const PAIR_CARD_TITLE = "Pair a device";

/** The card's two ways to pair: Type a code, and Show a QR code for an
 * iPhone. Home's dialog asks which device first (`pair-flow.ts`). */
export type PairMode = "code" | "qr";

// The pairing words below are general copy (`generalCopy`): a phone's in
// every home.

/** The line under the title in each mode. */
export function pairCodeHint(): string {
  return generalCopy(
    "On the watch or iPhone, choose Pair with Home Assistant and type the code it shows.",
    "On the watch or phone, choose Pair with Home Assistant and type the code it shows.",
  );
}
export function pairQrHint(): string {
  return generalCopy("Point the iPhone's Camera at the QR code and tap the link.", "Point the phone's camera at the QR code and tap the link.");
}

const PAIR_QR_STEPS_IPHONE = [
  "Point the iPhone's Camera at this code.",
  "Tap the link. HouseLit opens, or its App Store page when the app is not on the iPhone yet.",
  "Tap Pair in HouseLit.",
] as const;
const PAIR_QR_STEPS_PHONE = [
  "Point the phone's camera at this code.",
  "Tap the link. HouseLit opens, or its App Store or Google Play page when the app is not on the phone yet.",
  "Tap Pair in HouseLit.",
] as const;
/** The same, as numbered steps, the way the card draws them. */
export function pairQrSteps(): readonly string[] {
  return generalCopy(PAIR_QR_STEPS_IPHONE, PAIR_QR_STEPS_PHONE);
}
const PAIR_CODE_STEPS_IPHONE = [
  "Open HouseLit on the watch or iPhone.",
  "Choose Pair with Home Assistant.",
  "Type the code it shows here, then Look up.",
] as const;
const PAIR_CODE_STEPS_PHONE = [
  "Open HouseLit on the watch or phone.",
  "Choose Pair with Home Assistant.",
  "Type the code it shows here, then Look up.",
] as const;
/** The code steps for a device not yet named. */
export function pairCodeStepsForAny(): readonly string[] {
  return generalCopy(PAIR_CODE_STEPS_IPHONE, PAIR_CODE_STEPS_PHONE);
}

/** What kind of device asked for a pairing. */
export type PairDeviceKind = "watch" | "iphone";

/** The kind a lookup names. An integration from before iPhones paired by
 * code sends none, and only a watch could ask then. */
export function pairDeviceKind(lookup: { kind?: string | null }): PairDeviceKind {
  return lookup.kind === "iphone" ? "iphone" : "watch";
}

/** The kind in a sentence: "watch" or "iPhone", and "phone" for an Android
 * phone (`platform`, from the lookup). */
function deviceWord(kind: PairDeviceKind, platform?: string | null): string {
  return platformNoun(platformOf({ device_kind: kind, platform: platform ?? null }));
}

/** The kind as a name, for a device that reports none: "Apple Watch",
 * "iPhone", "Wear OS watch" or "Android phone". */
function deviceName(kind: PairDeviceKind, platform?: string | null): string {
  return platformModel(platformOf({ device_kind: kind, platform: platform ?? null }));
}

/** The title of the found device's row: "Watch", "iPhone" or "Phone". */
export function pairDeviceTitle(kind: PairDeviceKind, platform?: string | null): string {
  return platformNounTitle(platformOf({ device_kind: kind, platform: platform ?? null }));
}

/** What the card says when no device is waiting on the code typed. */
export const PAIR_NOT_FOUND_TEXT = "No pairing with that code. Codes last 10 minutes.";

/** The warning under a device that already has a key here. */
export function pairAlreadyPairedText(kind: PairDeviceKind, platform?: string | null): string {
  return `This ${deviceWord(kind, platform)} is already paired. Pairing again gives it a new key.`;
}
export const PAIR_ALREADY_PAIRED_TEXT = pairAlreadyPairedText("watch");

/** The warning under a device whose key another user made. */
export function pairOtherUserText(kind: PairDeviceKind, platform?: string | null): string {
  return `This ${deviceWord(kind, platform)} was paired by another user.`;
}
export const PAIR_OTHER_USER_TEXT = pairOtherUserText("watch");

/** What a non-admin reads about a device paired to someone else: they can
 * never take it over, so no Replace is offered. */
export function pairOtherPersonText(kind: PairDeviceKind, platform?: string | null): string {
  return `This ${deviceWord(kind, platform)} is paired to another person. Only an administrator can replace that pairing.`;
}
export const PAIR_OTHER_PERSON_TEXT = pairOtherPersonText("watch");

/** Whether the caller can pair this device at all: a device paired to
 * another person needs an administrator, whatever is ticked. */
export function pairNeedsAdmin(lookup: PairLookupFacts, isAdmin: boolean): boolean {
  return lookup.paired_by_other_user === true && !isAdmin;
}

/** A code as the server compares it: trimmed, upper-case, without the spaces
 * and hyphens people type to group it, and nothing that is not a letter or
 * a digit from 2 to 9 (the code's alphabet has no 0 or 1). */
export function normalizePairCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[\s-]+/g, "").replace(/[^A-Z2-9]/g, "");
}

/** Whether a normalized code is whole and worth looking up. */
export function pairCodeIsComplete(code: string): boolean {
  return code.length === PAIR_CODE_LENGTH && /^[A-Z2-9]+$/.test(code);
}

/** The fields of a found pairing that the card describes. */
export interface PairLookupFacts {
  kind?: string | null;
  /** What the device runs; absent is its kind's Apple platform. */
  platform?: string | null;
  device_name?: string | null;
  app_version?: string | null;
  app_build?: string | null;
  already_paired?: boolean;
  paired_by_other_user?: boolean;
  needs_replace?: boolean;
  needs_allow_remote?: boolean;
}

function present(value: string | null | undefined): string | undefined {
  const text = value?.trim();
  return text ? text : undefined;
}

/** The device a code belongs to, as "Apple Watch Series 11, app 3.0.1 (2)".
 * A watch with no name is "Apple Watch", an iPhone "iPhone"; with no app
 * version the app part is left out, and with no build only the version is
 * given. */
export function pairLookupLine(lookup: PairLookupFacts): string {
  const name = present(lookup.device_name) ?? deviceName(pairDeviceKind(lookup), lookup.platform);
  const version = present(lookup.app_version);
  if (version === undefined) return name;
  const build = present(lookup.app_build);
  return `${name}, app ${version}${build === undefined ? "" : ` (${build})`}`;
}

/** The warnings to read before pairing, in the order the card shows them.
 * For a non-admin looking at a device paired to someone else, only that it
 * needs an administrator (`pairNeedsAdmin`). */
export function pairLookupWarnings(lookup: PairLookupFacts, isAdmin = true): string[] {
  const kind = pairDeviceKind(lookup);
  const platform = lookup.platform;
  if (pairNeedsAdmin(lookup, isAdmin)) return [pairOtherPersonText(kind, platform)];
  const out: string[] = [];
  if (lookup.already_paired === true) out.push(pairAlreadyPairedText(kind, platform));
  if (lookup.paired_by_other_user === true) out.push(pairOtherUserText(kind, platform));
  return out;
}

/** The warning under a request from an address outside the home network. */
function pairRemoteWarningText(kind: PairDeviceKind, platform?: string | null): string {
  const noun = deviceWord(kind, platform);
  return `The request came from outside your network. Only pair ${noun === "iPhone" ? "an iPhone" : `a ${noun}`} you expect.`;
}
export const PAIR_REMOTE_WARNING_TEXT = pairRemoteWarningText("watch");

/** When and from where the watch asked: "Requested 12 s ago from
 * 172.16.43.50", or "Requested 2 min ago" past 90 seconds and without an
 * address. Undefined when the reply carries neither, as an integration from
 * before these fields sends. */
export function pairRequestLine(lookup: { remote?: string | null; age_seconds?: number | null }): string | undefined {
  const remote = present(lookup.remote);
  const age = lookup.age_seconds;
  let when = "";
  if (typeof age === "number" && Number.isFinite(age)) {
    const seconds = Math.max(0, Math.round(age));
    when = seconds > 90 ? ` ${Math.floor(seconds / 60)} min ago` : ` ${seconds} s ago`;
  }
  if (when === "" && remote === undefined) return undefined;
  return `Requested${when}${remote === undefined ? "" : ` from ${remote}`}`;
}

/** Whether an address is on the home network or the machine itself:
 * 10/8, 172.16/12, 192.168/16 and loopback for IPv4, loopback, link local
 * and unique local for IPv6. An IPv4 address written in IPv6 form counts as
 * its IPv4 self. */
export function isPrivateAddress(address: string): boolean {
  let a = address.trim().toLowerCase();
  if (a.startsWith("[") && a.endsWith("]")) a = a.slice(1, -1);
  if (a.startsWith("::ffff:") && a.includes(".")) a = a.slice("::ffff:".length);
  if (a.startsWith("10.") || a.startsWith("192.168.") || a.startsWith("127.")) return true;
  const v4 = /^172\.(\d{1,3})\./.exec(a);
  if (v4) {
    const second = Number(v4[1]);
    return second >= 16 && second <= 31;
  }
  return a === "::1" || a.startsWith("fe80:") || (a.includes(":") && (a.startsWith("fc") || a.startsWith("fd")));
}

/** The warning for a request from outside the home network. An unknown
 * address gets none: there is nothing to say about it. */
export function pairRemoteWarning(remote: string | null | undefined, kind: PairDeviceKind = "watch", platform?: string | null): string | undefined {
  const address = present(remote);
  if (address === undefined || isPrivateAddress(address)) return undefined;
  return pairRemoteWarningText(kind, platform);
}

/** The boxes to tick before Pair. */
export interface PairChecks {
  /** "Replace its pairing": the device has a key here already, or one
   * another user made. Sent as `replace: true`. */
  replace: boolean;
  /** "I expect this watch": the request came from outside the home
   * network. Sent as `allow_remote: true`. */
  remote: boolean;
}

/** The boxes a found device calls for. `asked` adds a box the server asked
 * for (`needs_replace`, `needs_allow_remote`) that the lookup did not
 * foresee, an address the panel took for a home one, say. */
export function pairChecksNeeded(
  lookup: PairLookupFacts & { remote?: string | null },
  asked: Partial<PairChecks> = {},
): PairChecks {
  return {
    replace: lookup.needs_replace === true || lookup.already_paired === true || lookup.paired_by_other_user === true || asked.replace === true,
    remote: lookup.needs_allow_remote === true || pairRemoteWarning(lookup.remote) !== undefined || asked.remote === true,
  };
}

/** The label of the Replace box. */
export const PAIR_REPLACE_LABEL = "Replace its pairing";

/** The label of the box that owns up to a request from outside. */
export function pairExpectLabel(kind: PairDeviceKind, platform?: string | null): string {
  return `I expect this ${deviceWord(kind, platform)}`;
}

/** Whether a person is picked, where the card asks for one: with more than
 * one to choose from, nobody is picked at first. No menu (one person, or an
 * integration whose confirm takes no user) asks nothing. */
export function pairPersonPicked(users: readonly PairUserChoice[] | undefined, userId: string | undefined): boolean {
  if (users === undefined || users.length < 2) return true;
  return userId !== undefined && users.some((u) => u.id === userId);
}

/** Whether Pair can be pressed: a person picked, and every box shown ticked. */
export function pairCanConfirm(
  needed: PairChecks,
  ticked: PairChecks,
  users: readonly PairUserChoice[] | undefined,
  userId: string | undefined,
): boolean {
  return pairPersonPicked(users, userId) && (!needed.replace || ticked.replace) && (!needed.remote || ticked.remote);
}

/** What the card says once a device is paired, naming the person when one
 * was picked from the menu. */
export function pairedText(deviceNameText: string | null | undefined, forWhom?: string, kind: PairDeviceKind = "watch"): string {
  const whom = present(forWhom);
  return `Paired ${present(deviceNameText) ?? deviceName(kind)}${whom === undefined ? "" : ` for ${whom}`}.`;
}

/** The title of the card's user menu. */
export function pairUserTitle(kind: PairDeviceKind, platform?: string | null): string {
  return `Whose ${pairUserWord(kind, platform)} is this?`;
}

/** The device in the user menu's words. `platform` "any" is a QR code's
 * phone, which may be an iPhone or an Android phone: "phone". */
function pairUserWord(kind: PairDeviceKind, platform?: string | null): string {
  return platform === "any" ? (kind === "iphone" ? generalCopy("iPhone", "phone") : "watch") : deviceWord(kind, platform);
}
export const PAIR_USER_TITLE = pairUserTitle("watch");

/** The line under the user menu: what the answer decides. */
export function pairUserHint(kind: PairDeviceKind, platform?: string | null): string {
  if (kind === "iphone") return `The ${pairUserWord(kind, platform)} runs with this person's rights.`;
  // An Apple Watch's Fast alerts go to its person's iPhone, a Wear OS
  // watch's to their Android phone.
  return platform === "wearos"
    ? "The watch runs with this person's rights, and their phone gets its Fast alerts."
    : "The watch runs with this person's rights, and their iPhone gets its Fast alerts.";
}
export const PAIR_USER_HINT = pairUserHint("watch");

/** The menu's first entry while nobody is picked. */
export const PAIR_USER_PLACEHOLDER = "Choose a person";

/** The user fields the menu reads, as `config/auth/list` reports them. */
export interface PairUserFacts {
  id: string;
  name?: string | null;
  username?: string | null;
  is_active?: boolean;
  system_generated?: boolean;
  is_owner?: boolean;
  group_ids?: readonly string[] | null;
}

/** One entry in the "Whose watch is this?" menu. `label` is the menu's
 * line, "Jesse (you) · Admin"; `name` is the person alone, for "Paired
 * <device> for <name>." */
export interface PairUserChoice {
  id: string;
  label: string;
  name: string;
  admin: boolean;
}

/** Whether Home Assistant counts a user an administrator: its owner, or a
 * member of the administrators group. */
export function pairUserIsAdmin(user: PairUserFacts): boolean {
  return user.is_owner === true || (user.group_ids ?? []).includes("system-admin");
}

/** Whether the person at the card may pair a device (or keep a certificate)
 * for somebody else, and so is offered the "Whose watch is this?" menu. Only
 * an administrator: the server refuses anyone else naming another user, and
 * the list of people comes from `config/auth/list`, which Home Assistant
 * keeps to administrators. Anyone else pairs for themselves, with no menu. */
export function mayPairForOthers(user: { is_admin?: boolean } | undefined): boolean {
  return user?.is_admin === true;
}

/** The people a device can be paired for: active users Home Assistant did
 * not make for itself (the server refuses the others), the administrator at
 * the card first as "Name (you)", then the rest by name. Each line ends with
 * the account type, Admin or User. */
export function pairUserChoices(users: readonly PairUserFacts[], adminId: string | undefined): PairUserChoice[] {
  const people = users.filter((u) => u.is_active !== false && u.system_generated !== true);
  const choice = (u: PairUserFacts): PairUserChoice => {
    const name = present(u.name) ?? present(u.username) ?? u.id;
    const admin = pairUserIsAdmin(u);
    return { id: u.id, label: `${name}${u.id === adminId ? " (you)" : ""} · ${admin ? "Admin" : "User"}`, name, admin };
  };
  const you = people.filter((u) => u.id === adminId).map(choice);
  const rest = people
    .filter((u) => u.id !== adminId)
    .map(choice)
    .sort((a, b) => a.name.localeCompare(b.name));
  return [...you, ...rest];
}

/** Who the menu starts on: the user a known device is bound to, so pairing
 * it again does not quietly hand it to someone else, else the only person
 * there is. With more than one, nobody: the administrator picks. */
export function pairDefaultUser(
  choices: readonly PairUserChoice[],
  boundUserId: string | null | undefined,
): string | undefined {
  if (boundUserId != null && choices.some((c) => c.id === boundUserId)) return boundUserId;
  return choices.length === 1 ? choices[0]?.id : undefined;
}

/** The `user_id` the confirm sends: none for the person at the card, which
 * is the server's default and the only form an older integration takes. */
export function pairUserToSend(picked: string | undefined, adminId: string | undefined): string | undefined {
  return picked === undefined || picked === adminId ? undefined : picked;
}

/** Who "Paired <device> for <name>." names: the person picked in the menu,
 * when there was a menu to pick from. */
export function pairedFor(users: readonly PairUserChoice[] | undefined, userId: string | null | undefined): string | undefined {
  if (users === undefined || users.length < 2 || userId == null) return undefined;
  return users.find((u) => u.id === userId)?.name;
}

/** The card's line for a refusal. An integration from before pairing does
 * not know the command at all, which HA reports as `unknown_command`. A
 * confirm the server wants a box ticked for says which. */
export function pairErrorText(err: unknown, step: "lookup" | "confirm" | "offer", kind: PairDeviceKind = "watch", platform?: string | null): string {
  const code = errorCode(err);
  if (code === "unknown_command") {
    return step === "offer"
      ? generalCopy("Update the HouseLit integration to pair an iPhone with a QR code.", "Update the HouseLit integration to pair a phone with a QR code.")
      : "Update the HouseLit integration to pair a watch with a code.";
  }
  if (code === "needs_replace") return `This ${deviceWord(kind, platform)} is already paired. Tick ${PAIR_REPLACE_LABEL} to pair it again.`;
  if (code === "paired_by_other_user") return pairOtherPersonText(kind, platform);
  if (code === "needs_allow_remote") return `The request came from outside your network. Tick ${pairExpectLabel(kind, platform)} to pair it.`;
  const message = String((err as { message?: string } | null | undefined)?.message ?? err);
  if (step === "offer") return `Could not show a QR code: ${message}`;
  return step === "lookup" ? `Could not look up that code: ${message}` : `Could not pair: ${message}`;
}

// ── pairing an iPhone by a QR code ───────────────────────────────────────

/** How often an open QR code's state is asked, in milliseconds. */
export const PAIR_OFFER_POLL_MS = 2000;

/** The QR mode's button, and the box that lets a QR code take over an iPhone
 * paired for someone else (`replace` on the offer). */
export const PAIR_SHOW_QR_TEXT = "Show QR code";
export function pairQrReplaceLabel(): string {
  return generalCopy("Replace an iPhone paired for someone else", "Replace a phone paired for someone else");
}
/** What Replace is for, under it. It is rarely needed, so the QR mode keeps
 * it folded under More options until asked for. */
export function pairQrReplaceHint(): string {
  return generalCopy(
    "Only for an iPhone already paired here for another person, such as a phone handed on. Without it, that iPhone is refused.",
    "Only for a phone already paired here for another person, such as one handed on. Without it, that phone is refused.",
  );
}
export const PAIR_MORE_TEXT = "More options";

/** The link beside the QR code, for the panel open on the iPhone itself,
 * which cannot scan its own screen. Shown only there (`pairOnIPhone`). */
export const PAIR_OPEN_APP_TEXT = "Pair this iPhone instead";
/** The same link on an Android phone, whose app opens the same pair link. */
export const PAIR_OPEN_ANDROID_APP_TEXT = "Pair this phone instead";

/** The panel is open on an iPhone, in Safari or the Home Assistant app:
 * the one place the QR code cannot be scanned, so the card offers the link
 * that opens Wrist Assistant on it. */
export function pairOnIPhone(userAgent: string | undefined): boolean {
  return userAgent !== undefined && /\biPhone\b/.test(userAgent);
}

/** The panel is open on an Android phone (Chrome or the Home Assistant app
 * there say "Android" and "Mobile"; an Android tablet says no "Mobile").
 * The Android app opens the same `wristassistant://pair` link. */
export function pairOnAndroidPhone(userAgent: string | undefined): boolean {
  return userAgent !== undefined && /\bAndroid\b/.test(userAgent) && /\bMobile\b/.test(userAgent);
}

/** The words of the link that pairs the phone the panel is open on, or
 * undefined on any other device. */
export function pairOpenAppText(userAgent: string | undefined): string | undefined {
  if (pairOnIPhone(userAgent)) return PAIR_OPEN_APP_TEXT;
  if (pairOnAndroidPhone(userAgent)) return PAIR_OPEN_ANDROID_APP_TEXT;
  return undefined;
}

/** What the card says once an open QR code has run out. */
export const PAIR_QR_EXPIRED_TEXT = "This code ran out. Show a new one.";

/** The countdown under an open QR code: "Runs out in 4:59". */
export function pairCountdownText(secondsLeft: number): string {
  const s = Math.max(0, Math.ceil(secondsLeft));
  return `Runs out in ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** The watch the view opens on: the one being edited when it is a watch,
 * else the first. Undefined when the home has none. */
export function initialWatch(watches: readonly OwnerSummary[], current: string | undefined): string | undefined {
  return watches.find((w) => w.owner_watch_id === current)?.owner_watch_id ?? watches[0]?.owner_watch_id;
}

/**
 * The watch a watch screen should open next, or undefined to stay on the one
 * it shows.
 *
 * With none shown, or one that has left the list, it opens the one the panel
 * hands it (`ownerId`), else the first, as `initialWatch` decides. Once a
 * listed watch is open it moves only when asked to follow the panel's choice
 * (`follow`), and then only to a listed watch: a screen whose own picker the
 * panel has taken over follows every change, and one with its own picker
 * follows a new `ownerId` but keeps a watch the person picked in it. Kept
 * drafts are per watch, so moving loses nothing.
 */
export function followWatch(
  watches: readonly OwnerSummary[],
  shown: string | undefined,
  ownerId: string | undefined,
  follow: boolean,
): string | undefined {
  if (shown === undefined || !watches.some((w) => w.owner_watch_id === shown)) {
    const id = initialWatch(watches, ownerId);
    return id !== shown ? id : undefined;
  }
  if (!follow || ownerId === undefined || ownerId === shown) return undefined;
  return watches.some((w) => w.owner_watch_id === ownerId) ? ownerId : undefined;
}

/**
 * The visible rows of one section, cut into runs: a row on its own, or the
 * rows that show only because of the row just before them, which the view
 * draws in one box under their parent (the page indicator's five settings
 * under Page dots, a scene under Activate scene).
 */
export function sectionRuns(
  section: CatalogSection,
  values: ReadonlyMap<string, SettingValue>,
): { setting: CatalogSetting; dependents: CatalogSetting[] }[] {
  const runs: { setting: CatalogSetting; dependents: CatalogSetting[] }[] = [];
  for (const setting of section.settings) {
    if (!isShown(setting, values)) continue;
    const parent = runs[runs.length - 1];
    if (setting.showIf !== undefined && parent !== undefined && setting.showIf.key === parent.setting.key) {
      parent.dependents.push(setting);
    } else {
      runs.push({ setting, dependents: [] });
    }
  }
  return runs;
}
