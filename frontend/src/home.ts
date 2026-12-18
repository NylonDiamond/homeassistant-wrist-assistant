// Home, the panel's front page: what it lists and how it looks. The drawing
// itself is `renderHome` in panel.ts, which owns the state it reads; what can
// be worked out without the panel lives here, where a test can reach it.

import { css } from "lit";
import { type DevicePlatform, gateVersion, ownerIsAndroid, platformModel, platformOf, generalCopy } from "./device-platform.js";
import { litOutline } from "./editor-chrome.js";
import type { OwnerSummary, WatchConfigSummary } from "./ha-api.js";
import { HOME_MAP_CAPABILITY, homeMapCapable } from "./home-map/store.js";
import type { Person } from "./people.js";
import { type DeviceSync, type HomeDevice, agoWords, deviceSync, deviceSyncLabel } from "./send-state.js";
import { BAR_TABS, DEVICES_ALL, DEVICES_PATH, HOME_PATH, IPHONE_SCREENS, type WatchScreen, WATCH_SCREENS, WATCH_SETTINGS_SCREEN, devicePath, deviceRouteOf } from "./shell.js";
import type { SyncPillState } from "./sync-pill.js";
import type { UiIconName } from "./ui-icons.js";
import type { PanelRoute } from "./watch-pages/hook.js";
import { type WatchPage, isHiddenWatchPage, isSystemWatchPage } from "./watch-pages/model.js";
import { type DeviceKind, deviceKindOf } from "./version.js";
import { type WatchAppSync, deviceVerdict, rejectedSaveText, waitingForText } from "./watch-app-sync.js";
import { WAITING_FOR_WATCH_STATUS, WATCH_SEED_LABEL, noRecordStart, waitsForWatchSeed, waitsForWatchUpdate } from "./watch-settings.js";

/** A home device as the sync rule reads it, with the id it came from. */
export interface IdHomeDevice extends HomeDevice {
  id: string;
  /** Its iPhone may still move the watch's setup here (`noRecordStart` is
   * `wait`), so a watch lacking part of it waits for it (`deviceVerdict`). */
  waitsForIphone?: boolean;
  /** Its app is too old for what it holds to come here or for it to read
   * anything from here (`waitsForWatchUpdate`). */
  waitsForUpdate?: boolean;
  /** Its own setup may still come here (`waitsForWatchSeed`). */
  seedWaits?: boolean;
  /** The Wrist Assistant version it reported, which picks that wait's
   * words (`iphoneMoveLabel`). */
  appVersion?: string | null;
  /** What it runs, only for an Android device (its words). */
  platform?: DevicePlatform;
}

/**
 * Every owner as `homeSync` and `deviceSync` read it. Names are the bare
 * device names, unless two devices share one, which then take the longer
 * label (the paired phone, or "(iPhone)") so the two can be told apart.
 * The label functions are the panel's own, passed in.
 */
export function homeDevices(
  owners: readonly OwnerSummary[],
  short: (o: OwnerSummary) => string,
  long: (o: OwnerSummary) => string,
): IdHomeDevice[] {
  const bare = owners.map(short);
  return owners.map((o, i) => ({
    id: o.owner_watch_id,
    name: bare.filter((n) => n === bare[i]).length > 1 ? long(o) : bare[i]!,
    kind: o.device_kind,
    token: o.token,
    appliedToken: o.applied_token,
    count: o.complication_count,
    orphan: o.is_orphan,
    waitsForIphone: noRecordStart(o) === "wait",
    waitsForUpdate: waitsForWatchUpdate(o),
    seedWaits: waitsForWatchSeed(o),
    appVersion: gateVersion(o),
    ...(ownerIsAndroid(o) ? { platform: platformOf(o) } : {}),
  }));
}

/** One row of Home's Devices card. */
export interface HomeDeviceRow {
  id: string;
  name: string;
  kind: Exclude<DeviceKind, "library">;
  /** The worse of its complications and its watch app records (an iPhone's
   * own, on a home with phone pages). */
  sync: DeviceSync;
  /** What it is waiting for, empty unless `sync` is waiting. */
  waitingFor: string[];
  /** The watch app's parts whose last save the device reported it could not
   * use. Absent when there are none. */
  rejected?: string[];
  /** What it runs, only for an Android device (its words). */
  platform?: DevicePlatform;
}

/** The word beside a device on Home and in its sheet: "Not synced" for a
 * watch that could not use the last save of some part (it fetched it, so
 * the delivery numbers alone would call it Synced), else the sync word. */
export function homeDeviceLabel(row: Pick<HomeDeviceRow, "sync" | "rejected">): string {
  return (row.rejected?.length ?? 0) > 0 ? NOT_SYNCED_TEXT : deviceSyncLabel(row.sync);
}

export const NOT_SYNCED_TEXT = "Not synced";

/** Whether a device belongs under Waiting to sync: it waits for something,
 * or the watch could not use a save and needs a look. */
export function needsAttention(row: Pick<HomeDeviceRow, "sync" | "rejected">): boolean {
  return row.sync === "waiting" || (row.rejected?.length ?? 0) > 0;
}

/** A device's line under Waiting to sync: what the watch could not use, then
 * "Waiting for pages", then what its next pull brings. */
export function attentionText(row: Pick<HomeDeviceRow, "sync" | "waitingFor" | "rejected"> & { kind?: HomeDeviceRow["kind"]; platform?: DevicePlatform }, pending: string | undefined): string {
  return [
    (row.rejected?.length ?? 0) > 0 ? rejectedSaveText(row.rejected!, row.kind, row.platform) : undefined,
    row.sync === "waiting" ? `Waiting for ${waitingForText(row.waitingFor)}` : undefined,
    pending,
  ].filter((w): w is string => w !== undefined).join(" · ");
}

/** The line under a device's name on Home: what the watch could not use,
 * then what it waits for, then what its next pull brings. Empty when there
 * is nothing to say. */
export function homeDeviceWhy(row: Pick<HomeDeviceRow, "waitingFor" | "rejected"> & { kind?: HomeDeviceRow["kind"]; platform?: DevicePlatform }, pending: string | undefined): string {
  return [
    (row.rejected?.length ?? 0) > 0 ? rejectedSaveText(row.rejected!, row.kind, row.platform) : undefined,
    row.waitingFor.length === 0 ? undefined : `For ${waitingForText(row.waitingFor)}`,
    pending,
  ].filter((w): w is string => w !== undefined).join(" · ");
}

/** The Devices card's rows: every device the sync rule asks (the Library and
 * orphans left out), watches first and then phones, each group in the
 * order given. A device with a watch app reading in `watchApp` (a watch,
 * or an iPhone on a home with phone pages) takes the worse of that and its
 * complications (`deviceVerdict`); every other device is judged on its
 * complications alone. A watch whose iPhone may still move its setup here,
 * while Home Assistant lacks its pages, status pages or menus, waits for that
 * iPhone. */
export function homeDeviceRows(devices: readonly IdHomeDevice[], watchApp: ReadonlyMap<string, WatchAppSync> = new Map()): HomeDeviceRow[] {
  const rows: HomeDeviceRow[] = [];
  for (const d of devices) {
    const complications = deviceSync(d);
    if (complications === undefined) continue;
    const kind = deviceKindOf({ owner_watch_id: d.id, device_kind: d.kind });
    if (kind === "library") continue;
    const { sync, waitingFor, rejected } = deviceVerdict(complications, watchApp.get(d.id), kind === "watch" && d.waitsForIphone === true, d.appVersion, { waitsForUpdate: kind === "watch" && d.waitsForUpdate === true, seedWaits: kind === "watch" && d.seedWaits === true });
    const row: HomeDeviceRow = rejected === undefined ? { id: d.id, name: d.name, kind, sync, waitingFor } : { id: d.id, name: d.name, kind, sync, waitingFor, rejected };
    rows.push(d.platform === undefined ? row : { ...row, platform: d.platform });
  }
  return [...rows.filter((r) => r.kind === "watch"), ...rows.filter((r) => r.kind === "iphone")];
}

/** The watch config kinds whose items the device sheet counts on a tab. */
export type DeviceCountKind = "pages" | "status_pages" | "control_center";

/** How many items one stored watch config holds, as its editor lists them:
 * the pages (the system ones are the watch's own and never listed), the
 * status pages, or the Control Center controls. Read straight off the
 * document rather than through each editor's model, which would pull the
 * editors into the panel's first bundle. Nothing stored counts as none. */
export function watchConfigCount(kind: DeviceCountKind, document: unknown): number {
  if (!isObject(document)) return 0;
  const list = document[kind === "pages" ? "pages" : kind === "status_pages" ? "statusPages" : "entities"];
  if (!Array.isArray(list)) return 0;
  return list.filter((item) => isObject(item) && !(kind === "pages" && item.isSystemPage === true)).length;
}

/** The pages a page picker offers from a stored pages record: id and name,
 * in the record's order, system pages and pages without an id left out. For
 * a device that reports no page list of its own, an iPhone, whose pages are
 * the ones the panel built. */
export function pickablePages(document: unknown): { id: string; name: string }[] {
  if (!isObject(document) || !Array.isArray(document.pages)) return [];
  return document.pages.flatMap((page) => {
    if (!isObject(page) || page.isSystemPage === true) return [];
    const id = typeof page.id === "string" ? page.id : "";
    if (id === "") return [];
    const name = typeof page.name === "string" ? page.name.trim() : "";
    return [{ id, name }];
  });
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The count each watch screen's tab wears, by screen. */
const SCREEN_COUNTS: Partial<Record<WatchScreen["id"], DeviceCountKind>> = {
  "pages": "pages",
  "status-pages": "status_pages",
  "control-center": "control_center",
};

/** One tab across the top of the device sheet: the device's complications
 * (all of them, or only its Control Center ones), or one watch screen. */
export type DeviceSheetTab =
  | { kind: "list"; label: string; filter: "all" | "control" }
  | { kind: "screen"; label: string; screen: WatchScreen; count?: DeviceCountKind };

/**
 * The picked device's doors, each opening its page on this device, in the
 * one order Home's doors and the device's header row (`watchRowLinks`) both
 * use: Pages, then its complications (Widgets on an iPhone), Menus, Status
 * pages, its Control Center controls, the rest, and Settings last. A watch
 * has every screen that belongs to one watch; the Library's (HTTP actions
 * and Cameras) are the home's, not a watch's. A watch's old Control Center screen is
 * retired: its tiles are complication controls now, so the door opens the
 * watch's designs that have a control, the way an iPhone's does. An iPhone
 * has its widgets and its Control Center controls, and on a home with phone
 * pages (`phones`) the iPhone app's screens around them.
 */
export function deviceSheetTabs(kind: "watch" | "iphone", phones = false): DeviceSheetTab[] {
  const controls: DeviceSheetTab = { kind: "list", label: "Control Center", filter: "control" };
  const comps: DeviceSheetTab = { kind: "list", label: kind === "watch" ? "Complications" : "Widgets", filter: "all" };
  const screenTab = (screen: WatchScreen): DeviceSheetTab => {
    const count = SCREEN_COUNTS[screen.id];
    return count === undefined ? { kind: "screen", label: screen.label, screen } : { kind: "screen", label: screen.label, screen, count };
  };
  if (kind === "iphone" && !phones) return [comps, controls];
  // The watch's complications are the sheet's own list tab, not a screen.
  const screens = kind === "iphone" ? IPHONE_SCREENS
    : WATCH_SCREENS.filter((s) => s.shared !== true && s.retired !== true && s.id !== "watch-complications");
  const tabs: DeviceSheetTab[] = [];
  for (const screen of screens) {
    tabs.push(screenTab(screen));
    if (screen.id === "pages") tabs.push(comps);
    if (screen.id === "status-pages") tabs.push(controls);
  }
  tabs.push(screenTab(WATCH_SETTINGS_SCREEN));
  return tabs;
}

/** The count tiles on a device's card on Home, each a door to that page on
 * this device: the sheet's tabs that carry a count. A watch has its
 * complications, then its pages and status pages; an iPhone has its
 * widgets, then on a home with phone pages its pages and status pages.
 * Control Center has no count on Home (plan step 6): its controls are
 * complications, on the same board. */
export function deviceCardTiles(kind: "watch" | "iphone", phones = false): DeviceSheetTab[] {
  const tiles = deviceSheetTabs(kind, phones)
    .filter((t) => (t.kind === "list" && t.filter === "all") || (t.kind === "screen" && t.count !== undefined && t.count !== "control_center"));
  const all = tiles.filter((t) => t.kind === "list" && t.filter === "all");
  return [...all, ...tiles.filter((t) => !all.includes(t))];
}

/** A tile's word under its number: the page's name, cut to one short word
 * where it has two, so four tiles fit across a card. */
export function tileWord(label: string): string {
  return label === "Status pages" ? "Status" : label === "Control Center" ? "Controls" : label;
}

/** A count door's word after its number, in small letters, singular for
 * one: "1 widget", "2 widgets", "1 status". */
export function countWord(label: string, n: number | undefined): string {
  const word = tileWord(label).toLocaleLowerCase();
  return n === 1 && word.endsWith("s") && word !== "status" ? word.slice(0, -1) : word;
}

/** Each watch's item counts, read off the watch config summary's `items`;
 * an iPhone's too, on a home with phone pages, whose records it lists the
 * same way.
 * A kind with no record counts none, and so does a watch the summary leaves
 * out, which has no records at all. An integration older than the field
 * sends `items` on no record, and then nothing is given, so the cards show
 * no number rather than a wrong one. */
export function summaryCounts(summary: WatchConfigSummary, watchIds: readonly string[]): Map<string, Partial<Record<DeviceCountKind, number>>> {
  const out = new Map<string, Partial<Record<DeviceCountKind, number>>>();
  const kinds: DeviceCountKind[] = ["pages", "status_pages", "control_center"];
  const counted = Object.values(summary.owners).some((owner) => Object.values(owner).some((k) => typeof k.items === "number"));
  if (!counted) return out;
  for (const id of watchIds) {
    const owner = summary.owners[id] ?? {};
    const counts: Partial<Record<DeviceCountKind, number>> = {};
    for (const kind of kinds) counts[kind] = owner[kind]?.items ?? 0;
    out.set(id, counts);
  }
  return out;
}

/** When a device was last heard from, as Home's card says it: "Online now"
 * for a watch holding a long-poll, else "Seen 5 min ago", aged by the time
 * since the list was read (`elapsed`, seconds). Nothing when the server has
 * not heard from it since it started, or is too old to say. */
export function seenWords(owner: Pick<OwnerSummary, "polling" | "last_seen_seconds"> | undefined, elapsed: number): string | undefined {
  if (owner?.polling === true) return "Online now";
  const seconds = owner?.last_seen_seconds;
  if (typeof seconds !== "number") return undefined;
  return `Seen ${agoWords(seconds + Math.max(0, elapsed))}`;
}

/** The name of the whole home's screens: the Shared tab's title, which the
 * row over those screens says too (`SHARED_ROW_LABEL`). */
export const HOME_LIBRARY_TITLE = "Shared";

/** The Shared tab's one line under its title. */
export function homeLibraryLead(): string {
  return generalCopy("Kept once for the whole home. Every watch and iPhone uses them.", "Kept once for the whole home. Every watch and phone uses them.");
}

/** The screens the Shared tab lists, in order: every screen of the whole
 * home (`shared`) that is not retired and has no bar tab of its own (the
 * Home map has one), and of those that need a capability only the ones the
 * integration advertises. */
export function homeLibraryScreens(capable: (capability: string) => boolean = homeScreenCapable): WatchScreen[] {
  return WATCH_SCREENS.filter((s) => s.shared === true && s.retired !== true && !BAR_TABS.some((t) => t.path === s.path)
    && (s.capability === undefined || capable(s.capability)));
}

/** Whether the integration advertises a screen's capability, as the panel
 * last heard: only the Home map's is known here. */
function homeScreenCapable(capability: string): boolean {
  return capability === HOME_MAP_CAPABILITY && homeMapCapable();
}

/** The line under each of the Library's screens in All devices: what it
 * holds, short enough for one line. */
export const HOME_SHARED_SUB: Partial<Record<WatchScreen["id"], string>> = {
  "http-actions": "Web requests every device can run",
  "cameras": "How each camera is framed in alerts",
};

/** What Synced and Waiting cover, on a device's sync chip as its tooltip: on a
 * watch that is more than its complications. */
export const HOME_SYNC_NOTE = "On a watch, Synced and Waiting cover its complications and the whole watch app: pages, menus and settings.";

/** A device the server holds but that never talked to it: no app version,
 * and no change it ever said it had. A pairing left half done, or a test
 * record. Its card says so rather than leaving its facts line blank. */
export function neverConnected(owner: Pick<OwnerSummary, "app_version" | "applied_token" | "polling" | "last_seen_seconds"> | undefined): boolean {
  if (owner === undefined || owner.polling === true) return false;
  return !owner.app_version && (owner.applied_token === null || owner.applied_token === undefined)
    && typeof owner.last_seen_seconds !== "number";
}

export const NEVER_CONNECTED_TEXT = "Never connected";

/** Whether the Home Assistant user a device was paired to was deleted. Home
 * Assistant then refuses everything the device sends, so its card says so
 * and offers Remove and nothing else. */
export function userGone(owner: Pick<OwnerSummary, "user_gone"> | undefined): boolean {
  return owner?.user_gone === true;
}

export const USER_GONE_TEXT = "Its Home Assistant user was removed";

/** What a device's next pull brings, when it brings anything. */
export function pendingWords(owner: Pick<OwnerSummary, "pending_changes"> | undefined): string | undefined {
  const n = owner?.pending_changes;
  if (typeof n !== "number" || n <= 0) return undefined;
  return `${n} ${n === 1 ? "change" : "changes"} to pick up`;
}

/** Whether a device waits for its own setup to come and for nothing else, and
 * has no save it could not use: what `homeGroupSummary`'s `seedWaits` counts. */
export function waitsOnlyForOwnSetup(row: { waitingFor: readonly string[]; rejected?: readonly string[] }): boolean {
  return row.waitingFor.length === 1 && row.waitingFor[0] === WATCH_SEED_LABEL && (row.rejected?.length ?? 0) === 0;
}

/** What a person's box says of their devices, by each one's state
 * (`syncStateOf`): how many wait, else that all are synced, else how the rest
 * stand. An asleep device never counts as waiting. The tone colors the dot.
 * `seedWaits` is how many of those waiting wait only for their own setup to
 * come: when that is all of them, the box says so. */
export function homeGroupSummary(states: readonly SyncPillState[], seedWaits = 0): { text: string; tone: "waiting" | "synced" | "" } {
  const count = (s: SyncPillState) => states.filter((x) => x === s).length;
  const waiting = count("waiting");
  const synced = count("synced");
  const asleep = count("asleep");
  const all = states.length;
  if (waiting > 0 && seedWaits === waiting) return { text: WAITING_FOR_WATCH_STATUS, tone: "waiting" };
  if (waiting > 0) return { text: `${waiting} waiting`, tone: "waiting" };
  if (synced === all) return { text: "All synced", tone: "synced" };
  if (asleep === all) return { text: `${asleep} asleep`, tone: "" };
  if (asleep > 0 && synced > 0) return { text: `${synced} synced, ${asleep} asleep`, tone: "" };
  if (asleep > 0) return { text: `${asleep} asleep`, tone: "" };
  return { text: `${synced} of ${all} synced`, tone: "" };
}

/** Where the Devices tab stands for an address: the device picked, or every
 * device, and the address to rewrite in place when this one should name
 * something else. */
export interface HomeAddress {
  pick: string | undefined;
  all: boolean;
  rewrite?: string;
}

/**
 * The Devices tab's address and its pick, made to agree (mock-home item 7), so
 * reload, Back and a shared link all land on the same device. `/devices/all`
 * is every device. `/devices/<id>` picks that device while it is in the list;
 * a device that has left falls to the next choice (`homePickOf`) and the
 * address follows. The bare tab (`""`, `/devices`) takes what was picked
 * before, or the device heard from last, and the address then names it, so
 * Back never lands on an address that picks something different. An address
 * the tab does not know stands as it is, and so does any address while there
 * are no devices to pick from: a list that has not loaded must not lose it.
 */
export function homeAddress(
  route: PanelRoute | undefined,
  rows: readonly Pick<HomeDeviceRow, "id">[],
  was: { pick: string | undefined; all: boolean },
  ownerOf: (id: string) => Pick<OwnerSummary, "polling" | "last_seen_seconds"> | undefined,
): HomeAddress {
  const at = deviceRouteOf(route);
  if (at !== undefined && "all" in at) return { pick: was.pick, all: true };
  const path = route?.path ?? "";
  const bare = path === HOME_PATH || path === "/" || path === DEVICES_PATH;
  if (at === undefined && !bare) return { pick: was.pick, all: was.all };
  if (at === undefined && was.all) return { pick: was.pick, all: true, rewrite: devicePath(DEVICES_ALL) };
  const named = at?.owner;
  if (rows.length === 0) return { pick: named ?? was.pick, all: false };
  const pick = homePickOf(rows, named ?? was.pick, ownerOf);
  return pick === undefined || pick === named ? { pick, all: false } : { pick, all: false, rewrite: devicePath(pick) };
}

/**
 * Copy text, for "Copy device address". Home Assistant reached over plain http
 * has no `navigator.clipboard` at all and a browser can refuse the write, so
 * the old `execCommand("copy")` on a hidden box goes second. False when neither
 * worked.
 */
export async function copyPlainText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText !== undefined) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Refused: the selection below may still work.
  }
  const box = document.createElement("textarea");
  box.value = text;
  box.setAttribute("readonly", "");
  box.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;";
  document.body.append(box);
  box.select();
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    box.remove();
  }
}

/** Home's devices by person, in the people's own order: each person with
 * their rows, in the rows' order (watches, then phones). A row no person
 * holds, which only an inconsistent list could give, ends up in a group of
 * its own at the end rather than going missing. */
export function homeGroups(people: readonly Person[], rows: readonly HomeDeviceRow[]): { person?: Person; index: number; rows: HomeDeviceRow[] }[] {
  const out: { person?: Person; index: number; rows: HomeDeviceRow[] }[] = [];
  const placed = new Set<string>();
  people.forEach((person, index) => {
    const ids = new Set(person.owners.map((o) => o.owner_watch_id));
    const mine = rows.filter((r) => ids.has(r.id));
    for (const r of mine) placed.add(r.id);
    if (mine.length > 0) out.push({ person, index, rows: mine });
  });
  const rest = rows.filter((r) => !placed.has(r.id));
  if (rest.length > 0) out.push({ index: -1, rows: rest });
  return out;
}

/** The line under the device sheet's title: what it is, its app version, and
 * on a watch the iPhone that set it up, while that iPhone may still move
 * the watch's setup here (`has_iphone`). Only what the device reported.
 *
 * Not "Paired with": the iPhone and the watch no longer talk to each other,
 * and Home Assistant keeps the iPhone that once paired a watch
 * (`paired_iphone_name`) after the watch was paired again by code, when no
 * iPhone holds its key any more and `has_iphone` is false. */
export function deviceFacts(owner: OwnerSummary | undefined, kind: "watch" | "iphone"): string[] {
  // What it is: "iPhone", "Apple Watch", "Android phone" or "Wear OS watch".
  const facts: string[] = [platformModel(platformOf(owner === undefined ? { device_kind: kind } : { ...owner, device_kind: kind }))];
  if (owner?.app_version) facts.push(`App ${owner.app_version}${owner.app_build ? ` (${owner.app_build})` : ""}`);
  if (kind === "watch" && owner?.paired_iphone_name && owner.has_iphone === true) facts.push(`Set up by ${owner.paired_iphone_name}`);
  return facts;
}

/**
 * The device Home shows on its right: the one asked for while it is still in
 * the list, else the one heard from last (a watch holding a long-poll first),
 * else the first. Undefined only for an empty list.
 */
export function homePickOf(
  rows: readonly Pick<HomeDeviceRow, "id">[],
  wanted: string | undefined,
  ownerOf: (id: string) => Pick<OwnerSummary, "polling" | "last_seen_seconds"> | undefined,
): string | undefined {
  if (wanted !== undefined && rows.some((r) => r.id === wanted)) return wanted;
  let best: { id: string; seconds: number } | undefined;
  for (const r of rows) {
    const owner = ownerOf(r.id);
    const seconds = owner?.polling === true ? 0 : owner?.last_seen_seconds;
    if (typeof seconds !== "number") continue;
    if (best === undefined || seconds < best.seconds) best = { id: r.id, seconds };
  }
  return best?.id ?? rows[0]?.id;
}

/** The device before (`step` -1) or after (+1) one, in the list's order,
 * going round from the last to the first. */
export function homeStep(rows: readonly Pick<HomeDeviceRow, "id">[], current: string | undefined, step: -1 | 1): string | undefined {
  if (rows.length === 0) return undefined;
  const at = rows.findIndex((r) => r.id === current);
  if (at < 0) return rows[0]!.id;
  return rows[(at + step + rows.length) % rows.length]!.id;
}

/** A list row's line under the device's name: what it holds, pages first
 * when it has pages (plan step 6), then when it was heard from.
 * "4 pages, 22 complications · 1 h ago", "1 widget · Online now". `pages`
 * is undefined when nothing has said, or the device has no pages. */
export function homeRowSub(kind: "watch" | "iphone", held: number, heard: string | undefined, pages?: number): string {
  const word = kind === "watch" ? (held === 1 ? "complication" : "complications") : (held === 1 ? "widget" : "widgets");
  const holds = [pages === undefined ? undefined : `${pages} ${pages === 1 ? "page" : "pages"}`, `${held} ${word}`]
    .filter((w): w is string => w !== undefined).join(", ");
  return [holds, heard?.replace(/^Seen /, "")].filter((w): w is string => w !== undefined).join(" · ");
}

/** How one door on the picked device looks: its glyph, the section hue its
 * chip is outlined in, and one line on what the page is for. */
export interface HomeDoorLook {
  icon: UiIconName;
  hue: string;
  blurb: string;
}

const SCREEN_DOORS: Partial<Record<WatchScreen["id"] | "settings", HomeDoorLook>> = {
  "pages": { icon: "pages", hue: "var(--wa-hue-green)", blurb: "The screens you swipe between." },
  "menus": { icon: "radial", hue: "var(--wa-hue-orange)", blurb: "The quick menus and the page switcher." },
  "status-pages": { icon: "checklist", hue: "var(--wa-hue-yellow)", blurb: "Lists to read at a glance." },
  "watch-complications": { icon: "gauge", hue: "var(--wa-hue-blue)", blurb: "On this watch’s faces." },
  "rooms": { icon: "home", hue: "var(--wa-hue-pink)", blurb: "A page for each room." },
  "point": { icon: "tap", hue: "var(--wa-hue-pink)", blurb: "Point at a lamp to control it." },
  "voice": { icon: "mic", hue: "var(--wa-hue-red)", blurb: "How the watch listens and speaks." },
  "settings": { icon: "sliders", hue: "var(--wa-hue-grey)", blurb: "Gestures, wrist twists and how it connects." },
};

/** An iPhone's Settings door: the sections its Settings screen shows
 * (`watch-settings-catalog.json`, the rows for an iPhone), which have no
 * wrist twists and no connection. */
export const IPHONE_SETTINGS_BLURB = "How it connects, gestures, page look and cameras.";

/** The look of one of the device's doors (`deviceSheetTabs`). */
export function homeDoorLook(tab: DeviceSheetTab, kind: "watch" | "iphone"): HomeDoorLook {
  if (tab.kind === "list") {
    if (tab.filter === "control") return { icon: "tap", hue: "var(--wa-hue-orange)", blurb: generalCopy("Buttons in Control Center, from your designs.", "Buttons in Control Center (Quick Settings on Android), from your designs.") };
    return kind === "watch"
      ? { icon: "gauge", hue: "var(--wa-hue-blue)", blurb: "On this watch’s faces." }
      : { icon: "grid", hue: "var(--wa-hue-blue)", blurb: "On the Lock Screen and Home Screen." };
  }
  const look = SCREEN_DOORS[tab.screen.id] ?? { icon: "pages", hue: "var(--wa-hue-grey)", blurb: "" };
  return kind === "iphone" && tab.screen.id === "settings" ? { ...look, blurb: IPHONE_SETTINGS_BLURB } : look;
}

/** The one line a device's own screen wears as its tooltip in the row under
 * the device's header (`renderDeviceOwnRow`): Settings, Rooms and Voice. */
export function ownScreenBlurb(id: WatchScreen["id"], kind: "watch" | "iphone"): string | undefined {
  if (kind === "iphone" && id === "settings") return IPHONE_SETTINGS_BLURB;
  return SCREEN_DOORS[id]?.blurb;
}

/** How many of a watch's pages its Pages door draws, and how wide each
 * screen is drawn, in CSS pixels. A door too narrow for all of them drops
 * the last whole rather than cutting it; the door's count says how many
 * there are. */
export const HOME_PAGE_THUMBS = 4;
export const HOME_PAGE_THUMB_WIDTH = 38;

/** The pages a watch's Pages door draws, small, in the watch's order: the
 * first `max` the watch swipes between (not hidden, not its own system
 * pages). */
export function homePageThumbs(pages: readonly WatchPage[], max = HOME_PAGE_THUMBS): WatchPage[] {
  return pages.filter((p) => !isHiddenWatchPage(p) && !isSystemWatchPage(p)).slice(0, max);
}

/**
 * Home's look, added to the panel's sheet. A device browser: the household's
 * devices down a side bar, grouped by person, and the picked device on the
 * right, standing on a lit stage over the doors to its pages. Graphite
 * cards, neutral controls each with a one pixel outline, and a hue only on a
 * lit outline, a chip or a dot. Titles are small capitals, weight 500,
 * spaced. Every color is a panel token, so the light skin reads as well as
 * the dark one; the stage's light is the one radial gradient, and it is a
 * token too (`--wa-stage-light`).
 */
export const homeStyles = css`
  .home {
    flex: 1 1 auto; min-height: 0; overflow: auto; box-sizing: border-box;
    background: var(--wa-bg); color: var(--wa-ink);
  }
  .home-pad { padding: clamp(20px, 4vh, 40px) clamp(16px, 4vw, 40px) 48px; }
  .home-wrap { width: min(1240px, 100%); margin: 0 auto; display: flex; flex-direction: column; gap: 28px; }
  /* What every Home card shares: a plain card fill on the paper. A card
     rests on a soft shadow (--wa-shadow-card) and a button on a faint one. */
  .home {
    --home-card: var(--wa-card);
    --home-lift: var(--wa-shadow-ctl, none);
  }
  .home-head { display: flex; align-items: flex-end; flex-wrap: wrap; gap: 12px 16px; padding: 0 2px; }
  .home-head-text { flex: 1 1 320px; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
  .home-head h1 { margin: 0; font-family: var(--wa-head-font, inherit); font-size: 32px; font-weight: var(--wa-head-weight, 500); letter-spacing: -.012em; }
  .home-lead { margin: 0; font-size: 14px; color: var(--wa-muted); }
  /* A person who is not an administrator sees only their own devices: one
     quiet line under the lead says so. */
  .home-scope { margin: 0; font-size: 12.5px; color: var(--wa-muted); }
  .home-head-acts { display: flex; flex-wrap: wrap; gap: 8px; }
  .home-title { margin: 0; font-size: 11px; font-weight: 500; letter-spacing: .1em; text-transform: uppercase; color: var(--wa-ink); }
  a.home-btn, button.home-btn {
    display: inline-flex; align-items: center; gap: 6px; box-sizing: border-box; height: 32px; padding: 0 13px;
    border-radius: 999px; font: inherit; font-size: 12.5px; font-weight: 500; cursor: pointer; white-space: nowrap; text-decoration: none;
    color: var(--wa-ink); background: var(--home-card, var(--wa-card)); border: 1px solid var(--wa-line-strong);
    box-shadow: var(--home-lift, none);
  }
  a.home-btn:hover, button.home-btn:hover:not(:disabled) { background: var(--wa-hover); }
  a.home-btn:focus-visible, button.home-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  button.home-btn:disabled { opacity: .5; cursor: default; }
  .home-btn svg.ui-icon { width: 14px; height: 14px; }
  /* Adding something, a device or a complication, is outlined green, the way
     every Add is across the panel. */
  .home-btn.add { border-color: color-mix(in srgb, var(--wa-hue-green) 70%, var(--wa-card)); }
  .home-dot { width: 7px; height: 7px; border-radius: 50%; flex: none; background: var(--wa-muted); }
  .home-dot.synced { background: var(--wa-green); }
  .home-dot.waiting { background: var(--wa-amber); }
  .home-small { margin: 0; font-size: 11.5px; line-height: 1.45; color: var(--wa-muted); }
  .home-empty { margin: 0; font-size: 13px; color: var(--wa-muted); }
  /* The devices drawn on Home and in the pairing dialog light their slots
     in their person's color (--c). */
  .ha-art { display: block; }
  .ha-lit { stroke: var(--c); }
  .ha-lit-fill { fill: var(--c); }
  .ha-edge-wait { stroke: var(--wa-amber); stroke-opacity: .7; }
  /* Pair a device, the only card in a home with no devices yet: a dashed
     outline, nothing lit. */
  .home-devices { margin: 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(240px, 100%), 1fr)); gap: 10px; }
  .home-devices > li:has(> button.home-device-add) { display: flex; }
  button.home-device-add {
    flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; min-height: 120px;
    box-sizing: border-box; padding: 16px; border-radius: 14px; font: inherit; cursor: pointer;
    color: var(--wa-muted); background: transparent; border: 1.5px dashed var(--wa-line-strong);
  }
  button.home-device-add:hover { color: var(--wa-ink); border-color: var(--wa-muted); background: var(--wa-hover); }
  button.home-device-add:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  button.home-device-add b { font-size: 14px; font-weight: 600; color: var(--wa-ink); }
  button.home-device-add span { font-size: 12.5px; }
  button.home-device-add svg.ui-icon { width: 20px; height: 20px; }

  /* ── The device browser ── */
  .hb { display: flex; flex-wrap: wrap; align-items: stretch; min-height: 100%; }
  /* Beside the device, the side bar stays on screen while the device (or
     All devices) scrolls, and scrolls in its own box when it is longer:
     a sticky column one screen tall. The browser is a size container for
     that height, which its parent's flex column gives it. */
  .home.hb { container: hb / size; }
  @container hb (min-width: 820px) {
    .hb-side {
      position: sticky; top: 0; align-self: flex-start; height: 100cqh;
      overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin;
    }
    /* A fixed height must not squeeze its parts: it scrolls instead. */
    .hb-side > * { flex-shrink: 0; }
  }
  /* Overview, picked, is lit like a picked device, in the accent. */
  button.hb-row.hb-all { --c: var(--wa-accent); }
  /* The side bar: the head with + Pair, Overview, then every device by person. */
  .hb-side {
    flex: 1 1 280px; max-width: 340px; min-width: 0; box-sizing: border-box;
    display: flex; flex-direction: column; gap: 14px; padding: 22px 12px 18px;
    background: var(--wa-bg);
  }
  /* Beside a device's column the panes part by their colours alone, so a
     picked row runs into the next pane with no line to cross. On All
     devices the list and the page share a colour: a line parts them. */
  .hb-side { box-shadow: inset -1px 0 0 var(--wa-line); }
  .hb-head { display: flex; flex-direction: column; gap: 4px; padding: 0 8px; }
  /* The three panes' titles (Devices, the device's name, the part on show)
     share one size and one top, so they read as one line across. */
  .hb-head h1 { margin: 0; font-family: var(--wa-head-font, inherit); font-size: 28px; font-weight: var(--wa-head-weight, 500); letter-spacing: -.012em; line-height: 34px; }
  .hb-head .home-lead { font-size: 12px; line-height: 1.45; }
  .hb-head .home-scope { font-size: 11.5px; }
  /* The title with + Pair beside it, where a new device will appear. */
  .hb-head-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  /* + Pair is the screen's one filled button, in the main colour. */
  .hb-head-top .home-btn, .hb-head-top .home-btn:hover:not(:disabled) {
    height: 30px; padding: 0 13px; font-weight: 600;
    color: var(--wa-primary-ink); background: var(--wa-primary-bg); border-color: transparent;
  }
  .hb-head-top .home-btn:hover:not(:disabled) { filter: brightness(1.1); }
  .hb-head-top .home-btn svg.ui-icon { width: 13px; height: 13px; }
  /* One person: their picture (or initial) ringed in grey (the colors are
     the devices'), their
     name in small capitals, how their devices stand, then a row each, all
     in one box. */
  .hb-group { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  /* Flat, as the device's column draws its groups: one look for both. */
  .hb-person { display: flex; align-items: center; gap: 8px; padding: 6px 10px 4px; min-width: 0; }
  .hb-avatar {
    width: 18px; height: 18px; flex: none; box-sizing: border-box; border-radius: 50%; overflow: hidden;
    display: grid; place-items: center; border: 1.5px solid var(--c); background: var(--wa-field);
    font-size: 10px; font-weight: 600; color: var(--c);
  }
  .hb-avatar img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .hb-person-name {
    flex: 1; min-width: 0; margin: 0; overflow-wrap: anywhere;
    font-size: 12.5px; font-weight: 600; letter-spacing: 0; color: var(--wa-muted);
  }
  .hb-person-sum { flex: 0 1 auto; min-width: 0; max-width: 62%; display: flex; align-items: center; justify-content: flex-end; gap: 6px; font-size: 11px; color: var(--wa-muted); text-align: right; }
  .hb-person-sum .home-dot { flex: none; }
  .hb-person-note { padding: 0 8px 4px; font-size: 11px; color: var(--wa-muted); }
  /* A device's row: its small drawing, its name, what it holds and when it
     was heard from, and a dot in its sync color. The picked one is lit in
     its device's color from the top left. */
  button.hb-row {
    --s: var(--wa-muted);
    display: flex; align-items: center; gap: 11px; width: 100%; min-height: 42px; box-sizing: border-box; padding: 5px 10px;
    border-radius: 12px; font: inherit; text-align: left; cursor: pointer; color: var(--wa-ink);
    background: transparent; border: 1px solid transparent;
    transition: background-color .15s ease;
  }
  button.hb-row.synced { --s: var(--wa-green); }
  button.hb-row.waiting { --s: var(--wa-amber); }
  button.hb-row.rejected { --s: var(--error-color); }
  /* Asleep: unseen for a week with changes waiting. Grey, never amber, since
     there is nothing to do about it (\`sync-pill.ts\`). */
  button.hb-row.asleep { --s: var(--wa-faint); }
  .hb-asleep { color: var(--wa-faint); }
  button.hb-row:hover { background-color: var(--wa-hover); }
  button.hb-row:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  /* Picked, on All devices: lit in the card colour. Beside a device's
     column it runs into the column instead (deviceColumnStyles). */
  button.hb-row.on {
    background: color-mix(in srgb, var(--wa-primary-bg) 14%, transparent);
    border-color: color-mix(in srgb, var(--wa-primary-bg) 40%, transparent);
  }
  .hb-icon {
    width: 30px; height: 30px; flex: none; box-sizing: border-box; border-radius: 8px;
    display: grid; place-items: center; background: var(--wa-field);
  }
  .hb-icon svg.ha-mini { width: 14px; height: auto; }
  /* The device's own color (device-colors.ts), as a tint on its box. */
  .hb-icon.tinted { background: color-mix(in srgb, var(--c) 16%, transparent); }
  .hb-row-t { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
  .hb-row-name { display: block; font-size: 14.5px; font-weight: 500; line-height: 1.25; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  button.hb-row.on .hb-row-name { font-weight: 600; }
  .hb-row-sub { font-size: 12px; line-height: 1.3; color: var(--wa-muted); overflow-wrap: anywhere; }
  /* How it stands, one word at the row's end: green words when up to date,
     a soft amber pill while it waits, grey when asleep. */
  .hb-row-word { flex: none; font-size: 12.5px; font-weight: 500; white-space: nowrap; color: var(--wa-muted); }
  .hb-row-word.synced { color: var(--wa-green); }
  .hb-row-word.waiting, .hb-row-word.rejected { padding: 2px 8px; border-radius: 999px; }
  .hb-row-word.waiting { color: var(--wa-amber); background: color-mix(in srgb, var(--wa-amber) 13%, transparent); }
  .hb-row-word.rejected { color: var(--error-color); background: color-mix(in srgb, var(--error-color) 13%, transparent); }
  .hb-row-word.asleep { color: var(--wa-faint); }
  /* "3 asleep": the group's asleep devices, folded. */
  button.hb-sleepers-btn {
    display: flex; align-items: center; gap: 6px; width: 100%; box-sizing: border-box; padding: 6px 10px; margin-top: 2px;
    border: 0; border-radius: 10px; background: none; font: inherit; font-size: 13px; color: var(--wa-muted); cursor: pointer; text-align: left;
  }
  button.hb-sleepers-btn:hover { background: var(--wa-hover); color: var(--wa-ink); }
  button.hb-sleepers-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  button.hb-sleepers-btn svg.ui-icon { width: 13px; height: 13px; }
  /* The Library, the whole home's screens: rows like a device's, as links,
     each glyph in its screen's hue as the watch row draws it, under a line
     that says what they are. */
  .hb-shared { margin-top: 6px; }
  .hb-shared .hb-lead { margin: -2px 0 4px; padding: 0 8px; font-size: 11px; line-height: 1.35; color: var(--wa-muted); }
  a.hb-link {
    display: flex; align-items: center; gap: 11px; width: 100%; box-sizing: border-box; padding: 6px 10px 6px 6px;
    border-radius: 11px; text-decoration: none; color: var(--wa-ink); border: 1px solid transparent;
    transition: background-color .15s ease;
  }
  a.hb-link:hover { background-color: var(--wa-hover); }
  a.hb-link:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .hb-link-ic { color: var(--h); }
  .hb-link-ic svg.ui-icon { width: 18px; height: 18px; }
  .hb-side > .home-small { margin-top: auto; padding: 10px 8px 0; font-size: 11px; }

  /* The picked device. */
  .hb-main { flex: 999 1 520px; min-width: 0; box-sizing: border-box; padding: 18px clamp(16px, 3vw, 32px) 48px; container-type: inline-size; }
  .hb-detail { max-width: 1240px; margin: 0; display: flex; flex-direction: column; gap: 18px; }
  .hb-main > .home-welcome-slot { max-width: 940px; margin: 0 auto 18px; }
  /* Its bar: whose it is and its name, the arrows to the device before and
     after it, Rename and Remove. */
  /* It stays at the top while the device's page scrolls under it, on the
     page's own ground, so whose page it is and its arrows never go. */
  .hb-bar {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; min-height: 34px;
    position: sticky; top: 0; z-index: 6; margin: 0 -8px; padding: 8px;
    background: var(--wa-bg); box-shadow: 0 1px 0 var(--wa-line);
  }
  .hb-crumb { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-width: 0; font-size: 12.5px; color: var(--wa-muted); }
  .hb-crumb i { width: 7px; height: 7px; flex: none; border-radius: 50%; background: var(--c); }
  .hb-crumb b { font-weight: 500; color: var(--wa-ink); overflow-wrap: anywhere; }
  .hb-crumb svg.ui-icon { width: 12px; height: 12px; color: var(--wa-faint); }
  .hb-acts { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
  button.hb-step {
    width: 32px; height: 32px; box-sizing: border-box; border-radius: 999px; display: grid; place-items: center; cursor: pointer;
    color: var(--wa-label); background: var(--home-card); border: 1px solid var(--wa-line-strong); box-shadow: var(--home-lift);
  }
  button.hb-step:hover { background: var(--wa-hover); }
  button.hb-step:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  button.hb-step svg.ui-icon { width: 14px; height: 14px; }
  /* The ··· menu: Rename, Copy device address and, last and in red, Remove. */
  .hb-more { display: inline-flex; }
  .pop-menu.side-pop.hb-menu { min-width: 200px; }
  .pop-menu.side-pop.hb-menu .row { flex-direction: row; align-items: center; gap: 9px; font-weight: 500; font-size: 13px; }
  .hb-menu .row svg.ui-icon { width: 14px; height: 14px; flex: none; color: var(--wa-muted); }
  .hb-menu .row.danger svg.ui-icon { color: inherit; }
  /* A device's own screens, under its bar: the Settings screen's own row
     style, as wide as its tabs, then at the right the save controls of the
     one on show. */
  .hb-subnav { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; min-width: 0; }
  .hb-subnav nav.wa-wr-links { flex: 0 1 auto; order: 0; gap: 4px; padding: 4px; border-radius: 999px; border-color: var(--wa-line); background: var(--wa-field); }
  /* These tabs are how a device's own screens are found, so they are larger
     than the editors' row and each wears its screen's hue on its icon. The one
     on show is raised in white on the track, as every switch is. */
  .hb-subnav nav.wa-wr-links a.wa-wr-link { height: 36px; padding: 0 14px; gap: 8px; border-radius: 999px; font-size: 13.5px; font-weight: 500; color: var(--wa-soft); }
  .hb-subnav nav.wa-wr-links a.wa-wr-link .wa-wr-ic { color: var(--h); }
  .hb-subnav nav.wa-wr-links a.wa-wr-link .wa-wr-ic svg.ui-icon { width: 16px; height: 16px; }
  .hb-subnav nav.wa-wr-links a.wa-wr-link:hover { color: var(--wa-ink); }
  .hb-subnav nav.wa-wr-links a.wa-wr-link.on {
    color: var(--wa-ink); font-weight: 600;
    background: var(--wa-seg-on); box-shadow: var(--wa-shadow-ctl, none);
  }
  .hb-subnav-end { margin-left: auto; }
  /* Settings, Rooms or Voice on show: the screen is the device's page, as wide
     as the page has room for, under the same header and tabs as Overview. */
  .hb-detail.own { max-width: none; }
  /* The foot bar of a device's own screen is a card as wide as the cards
     over it, not a strip past them. */
  .hb-own { min-width: 0; --cf-out: 0px; --cf-r: var(--wa-r-md); --cf-lift: 0 0 0 1px var(--wa-line), var(--wa-shadow-card, 0 0 transparent); }
  /* Settings here scrolls with the device page, not in a box of its own, and
     starts at the tabs' left edge. Its side list sticks under the device's
     header, and only once the page has scrolled that far: measured from its
     own box it would start out pushed down on any long group. */
  .hb-own .ws-page { overflow: visible; }
  .hb-own .ws-split { padding: 16px 0 48px; }
  .hb-own .ws-nav { top: 76px; }
  /* Rooms and Voice start at the tabs' left edge too. Rooms' stage sticks
     under the header, with the page. */
  .hb-own :is(wa-rooms-editor, wa-voice-editor) { padding-left: 0; padding-right: 0; }
  .hb-own wa-rooms-editor { overflow: visible; --rm-side-top: 76px; }
  /* The way back to the list, only where the list does not fit beside it. */
  button.hb-back { display: none; }
  /* The device at the top of its page, small, so its pages and the rest it
     holds below are the page: a stage a hand wide beside its name, its sync
     state and its two counts. The stage is the device standing in a soft
     light from above, on a floor that gives back its reflection, lit along
     its edge in its device's color. */
  /* One slim row: the device small in its lit box, its name and facts, its
     sync state as a pill, and its two counts. The page under it is its
     pages; this row only says which device it is (Jesse, 2026-10-23). */
  .hb-hero { flex: 1 1 auto; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; min-width: 0; }
  .hb-stage {
    position: relative; flex: none; width: 46px; height: 46px; border-radius: 14px; overflow: hidden; box-sizing: border-box;
    border: 1px solid transparent;
    background:
      radial-gradient(46% 70% at 50% 0%, var(--wa-stage-light) 0%, transparent 80%) padding-box,
      linear-gradient(180deg, var(--wa-stage-top) 0%, var(--wa-stage-bottom) 100%) padding-box,
      linear-gradient(140deg, var(--c) 0%, color-mix(in srgb, var(--c) 25%, transparent) 32%,
        var(--wa-card-mid) 64%, color-mix(in srgb, var(--c) 15%, transparent) 100%) border-box;
    box-shadow: var(--home-lift);
  }
  /* In the bar its edge is plain grey: the device's color is the dot in its
     facts line and the slots lit on the drawing, which keep their own --c. */
  .hb-bar .hb-stage { --c: var(--wa-line-strong); }
  .hb-floor {
    display: none; position: absolute; left: 0; right: 0; bottom: 0; height: 42px;
    background: linear-gradient(180deg, color-mix(in srgb, var(--wa-ink) 3%, transparent), transparent);
    border-top: 1px solid color-mix(in srgb, var(--wa-ink) 5%, transparent);
  }
  .hb-device { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; }
  .hb-device svg.ha-art { width: auto; height: 36px; }
  /* The two counts, each a door to its page: a number and its word. */
  .hb-calls { display: flex; flex-wrap: wrap; gap: 6px; }
  button.hb-call {
    display: inline-flex; align-items: baseline; gap: 6px; height: 28px; box-sizing: border-box; padding: 0 10px;
    border-radius: 999px; font: inherit; color: var(--wa-ink); cursor: pointer;
    background: var(--home-card); border: 1px solid var(--wa-line-strong); box-shadow: var(--home-lift);
  }
  button.hb-call:hover { background: var(--wa-hover); }
  button.hb-call:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .hb-call-n { display: inline-flex; align-items: baseline; gap: 5px; line-height: 26px; }
  .hb-call-n b { font-size: 14px; font-weight: 400; font-variant-numeric: tabular-nums; }
  .hb-call-n b.none { color: var(--wa-faint); }
  .hb-call-n span { font-size: 12px; color: var(--wa-muted); }
  button.hb-call:hover .hb-call-n span { color: var(--wa-ink); }
  /* A big screen at normal zoom: the device a little bigger, and its pages
     as wide as the room, so they fill it rather than one narrow column. */
  /* A big screen at normal zoom: its pages as wide as the room, so they
     fill it rather than one narrow column. */
  @container (min-width: 1400px) {
    .hb-detail { max-width: 2200px; }
    .hb-main > .home-welcome-slot { max-width: 2200px; }
  }
  /* ── The picked device (mock A2, 2026-12-18) ──
     The list of devices, then the device's page: its name and how it
     stands, three tabs (What's on it, Settings, Setup), then the tab. */
  .hb { flex-wrap: nowrap; }
  .hb-side { flex: 0 0 280px; max-width: 280px; }
  .hb-main { flex: 1 1 auto; padding-top: 22px; }
  .hb-detail { gap: 22px; }
  .hb-dhero { position: relative; display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 18px; padding-right: 40px; }
  .hb-dstage {
    grid-column: 1; grid-row: 1;
    position: relative; width: 72px; height: 72px; border-radius: 22px; box-sizing: border-box;
    background: linear-gradient(180deg, var(--wa-stage-top) 0%, var(--wa-stage-bottom) 100%);
    box-shadow: inset 0 0 0 1px var(--wa-line), 0 14px 28px -18px color-mix(in srgb, var(--c) 60%, transparent);
  }
  .hb-dstage .hb-device svg.ha-art { height: 50px; }
  .hb-dname { grid-column: 2; grid-row: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
  .hb-dname h2 {
    margin: 0; font-family: var(--wa-head-font, inherit); font-size: 28px; font-weight: 600; line-height: 34px;
    letter-spacing: -.012em; overflow-wrap: anywhere;
  }
  .hb-dstate { display: flex; align-items: center; gap: 7px; font-size: 14.5px; color: var(--wa-ink); }
  .hb-dstate > span { color: var(--wa-soft, var(--wa-ink)); }
  .hb-dstate > span b { font-weight: 500; color: var(--wa-ink); }
  .hb-dstate i { width: 8px; height: 8px; flex: none; border-radius: 50%; background: var(--wa-faint); }
  .hb-dstate.synced i { background: var(--wa-green); }
  .hb-dstate.waiting i { background: var(--wa-amber); }
  .hb-dstate.rejected i { background: var(--error-color); }
  .hb-dsub { font-size: 13.5px; color: var(--wa-muted); }
  .hb-dfacts { font-size: 13.5px; color: var(--wa-muted); overflow-wrap: anywhere; }
  /* The ··· at the right of the name. */
  .hb-dhero .hb-more { position: absolute; top: 4px; right: 0; }
  .hb-ask-h { margin: 0 0 8px; font-size: 19px; font-weight: 600; letter-spacing: -.01em; }
  /* Settings and Setup: the groups down the left, staying in view, and the
     picked group's page beside them. */
  .hb-set { display: grid; grid-template-columns: 220px minmax(0, 1fr); gap: 28px; align-items: start; }
  .hb-set > nav.dt-nav { position: sticky; top: 16px; }
  /* Find a setting: one box over the groups and the group's page, the same
     on every group. */
  .hb-set > .hb-find { grid-column: 1 / -1; }
  .hb-set > .hb-find > .ws-search { max-width: 560px; }
  .hb-setpane { min-width: 0; display: flex; flex-direction: column; gap: 10px; }
  .hb-ctop {
    display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px;
    position: sticky; top: 0; z-index: 6; margin: 0 -8px; padding: 4px 8px 10px;
    background: var(--wa-bg);
  }
  .hb-ctitle { flex: 1 1 320px; min-width: 0; }
  .hb-ctitle h2 { margin: 0; font-family: var(--wa-head-font, inherit); font-size: 22px; font-weight: 600; line-height: 28px; letter-spacing: -.01em; }
  .hb-ctitle p { margin: 4px 0 0; font-size: 14.5px; line-height: 1.45; color: var(--wa-muted); max-width: 70ch; }
  .hb-cend { flex: 0 1 auto; margin-left: auto; display: flex; align-items: center; gap: 8px; }
  /* A narrower page: the groups go across the top as a row that scrolls. */
  @container (max-width: 760px) {
    .hb-set { grid-template-columns: minmax(0, 1fr); gap: 14px; }
    .hb-set > nav.dt-nav { position: static; flex-direction: row; overflow-x: auto; scrollbar-width: none; gap: 6px; }
    .hb-set a.dt-row { flex: none; min-height: 36px; border-radius: 999px; border-color: var(--wa-line); }
  }
  /* A narrower window: the list of devices folds to their pictures. */
  @container hb (max-width: 1179px) and (min-width: 820px) {
    /* Folded to icons, 76px wide. The list keeps the one layout it has
       open, so nothing moves when it opens: each icon sits at the same
       place both ways (its centre 38px in), the words stay on one line and
       are only faded out, and opening only widens the box (Jesse,
       2026-12-18: the words wrapped a letter a line while it opened). */
    .hb .hb-side {
      flex-basis: 76px; max-width: 76px; padding: 14px 12px; gap: 10px; overflow-x: hidden;
      transition: flex-basis .18s ease, max-width .18s ease, margin-right .18s ease, box-shadow .18s ease;
    }
    .hb .hb-side :is(.hb-head, .hb-person-note, .home-small) { display: none; }
    .hb .hb-side :is(.hb-row-name, .hb-row-sub, .hb-person-name, .hb-person-sum, .hb-sleepers-btn > span) {
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis; overflow-wrap: normal;
    }
    .hb .hb-side .hb-person-sum { flex: none; max-width: none; }
    .hb .hb-side .hb-person { padding-left: 17px; }
    .hb .hb-side button.hb-sleepers-btn { padding-left: 19px; }
    .hb .hb-side :is(.hb-row-t, .hb-row-word, .hb-person-name, .hb-person-sum, .hb-sleepers-btn > span) {
      opacity: 0; transition: opacity .08s ease;
    }
    /* Pointed at or tabbed into, the list opens over the page to its full
       width, names and words and all, so no device is a guess. Its place in
       the row stays 76px wide, so the page beside it never moves. A short
       wait first, so a pointer passing over it does not open it. */
    .hb .hb-side:is(:hover, :focus-within) {
      flex-basis: 280px; max-width: 280px; margin-right: -204px; z-index: 30;
      box-shadow: inset -1px 0 0 var(--wa-line), 18px 0 40px -12px rgb(0 0 0 / .55);
      transition: flex-basis .22s cubic-bezier(.2, .8, .2, 1) .1s, max-width .22s cubic-bezier(.2, .8, .2, 1) .1s,
        margin-right .22s cubic-bezier(.2, .8, .2, 1) .1s, box-shadow .22s ease .1s;
    }
    .hb .hb-side:is(:hover, :focus-within) :is(.hb-row-t, .hb-row-word, .hb-person-name, .hb-person-sum, .hb-sleepers-btn > span) {
      opacity: 1; transition: opacity .16s ease .16s;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .hb .hb-side, .hb .hb-side :is(.hb-row-t, .hb-row-word, .hb-person-name, .hb-person-sum, .hb-sleepers-btn > span) { transition: none !important; }
  }
  /* A phone: one pane at a time. The bare tab is the list, a device's
     address the device, with a way back. */
  @container hb (max-width: 819px) {
    .hb { flex-wrap: wrap; }
    .hb > * { flex: 1 1 100%; max-width: none; border: 0; }
    .hb.at-list > .hb-main { display: none; }
    .hb.at-main > .hb-side { display: none; }
    .hb.at-main button.hb-back { display: inline-flex; align-items: center; gap: 4px; align-self: flex-start; }
    .hb-dname h2 { font-size: 24px; line-height: 30px; }
  }
  .hb-lineup.only > .home-title { display: none; }

  /* The welcome, in a home with no devices yet: three numbered steps down
     the page, joined by a thin line. Install the app, pick the device on
     the lit stage, pair it. */
  .hw-wrap { width: min(1040px, 100%); margin: 0 auto; display: flex; flex-direction: column; gap: 28px; }
  .hw-steps { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; }
  .hw-step { display: grid; grid-template-columns: 28px minmax(0, 1fr); column-gap: 16px; }
  .hw-rail { display: flex; flex-direction: column; align-items: center; }
  .hw-num {
    width: 28px; height: 28px; flex: none; box-sizing: border-box; border-radius: 50%; display: grid; place-items: center;
    font-size: 12px; font-weight: 500; color: var(--wa-ink); background: var(--wa-card); border: 1px solid var(--wa-line-strong);
  }
  .hw-line { flex: 1; width: 1px; margin-top: 8px; background: var(--wa-line-strong); }
  .hw-step:last-child .hw-line { display: none; }
  .hw-body { min-width: 0; display: flex; flex-direction: column; gap: 14px; padding-bottom: 30px; }
  .hw-step:last-child .hw-body { padding-bottom: 0; }
  .hw-step-head { display: flex; flex-direction: column; gap: 3px; padding-top: 3px; }
  .hw-step-head h2 { margin: 0; font-size: 17px; font-weight: 500; letter-spacing: -.01em; overflow-wrap: anywhere; }
  .hw-step-head span { font-size: 12.5px; line-height: 1.45; color: var(--wa-muted); overflow-wrap: anywhere; }
  .hw-install {
    display: flex; flex-wrap: wrap; align-items: center; gap: 20px 24px; padding: 16px; border-radius: 16px;
    background: var(--home-card); border: 1px solid var(--wa-line); box-shadow: var(--wa-shadow-card, none);
  }
  .hw-install-t { flex: 1 1 360px; min-width: 0; display: flex; flex-direction: column; align-items: flex-start; gap: 12px; }
  .hw-install-t p { margin: 0; font-size: 13.5px; line-height: 1.55; color: var(--wa-ink); overflow-wrap: anywhere; }
  .hw-qr { flex: none; margin: 0; display: flex; align-items: center; gap: 14px; }
  .hw-qr svg, .hw-qr-empty { display: block; width: 96px; height: 96px; box-sizing: border-box; border-radius: 10px; border: 1px solid var(--wa-line); }
  .hw-qr figcaption { display: flex; flex-direction: column; gap: 3px; max-width: 150px; font-size: 11.5px; line-height: 1.4; color: var(--wa-muted); }
  .hw-qr figcaption b { font-size: 12.5px; font-weight: 500; color: var(--wa-ink); }
  /* Pick one: both devices on Home's lit stage, its edge plain grey. The one
     picked is drawn in full with one thin green arc turning slowly round it;
     the other is faint inside a dashed ring. */
  .hb-stage.hw-stage { --c: var(--wa-line-strong); width: auto; height: auto; border-radius: 24px; display: flex; justify-content: center; padding: 28px 20px 30px; }
  .hw-choices { position: relative; display: flex; flex-wrap: wrap; justify-content: center; align-items: flex-start; gap: 24px 72px; }
  button.hw-choice {
    display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 0; margin: 0;
    border: 0; border-radius: 24px; background: none; font: inherit; color: inherit; cursor: pointer;
  }
  button.hw-choice:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .hw-ring { position: relative; width: 236px; height: 236px; display: grid; place-items: center; }
  .hw-ring > svg.hw-ring-track, .hw-ring > svg.hw-ring-arc { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; fill: none; }
  .hw-ring-track circle { stroke: var(--wa-line-strong); stroke-width: 1; stroke-dasharray: 4 5; transition: stroke .2s ease; }
  .hw-choice:hover:not(.on) .hw-ring-track circle { stroke: var(--wa-muted); }
  .hw-choice.on .hw-ring-track circle { stroke: color-mix(in srgb, var(--wa-hue-green) 28%, transparent); stroke-dasharray: none; }
  .hw-ring-arc { animation: hw-in .45s ease-out both, hw-spin 6s linear infinite; }
  .hw-ring-arc circle { stroke: var(--wa-hue-green); stroke-width: 1.5; stroke-linecap: round; }
  @keyframes hw-spin { to { transform: rotate(360deg); } }
  @keyframes hw-in { from { opacity: 0; } to { opacity: 1; } }
  .hw-ghost-art { position: relative; opacity: .45; transition: opacity .25s ease; }
  .hw-choice:hover .hw-ghost-art { opacity: .9; }
  .hw-choice.on .hw-ghost-art { opacity: 1; }
  .hw-ghost { stroke: color-mix(in srgb, var(--wa-ink) 28%, transparent); }
  .hw-ghost-lit { stroke: color-mix(in srgb, var(--wa-hue-green) 70%, transparent); }
  .hw-ghost-faint { stroke: color-mix(in srgb, var(--wa-ink) 13%, transparent); }
  .hw-ghost-faint-fill { fill: color-mix(in srgb, var(--wa-ink) 13%, transparent); }
  .hw-ghost-fill { fill: color-mix(in srgb, var(--wa-ink) 2.5%, transparent); }
  .hw-ghost-ink { fill: color-mix(in srgb, var(--wa-ink) 45%, transparent); font-family: inherit; }
  .hw-ghost-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .hw-ghost-ink-line { stroke: color-mix(in srgb, var(--wa-ink) 45%, transparent); }
  .hw-choice-t { display: flex; flex-direction: column; align-items: center; gap: 3px; }
  .hw-choice-t b { font-size: 14px; font-weight: 500; }
  .hw-choice.on .hw-choice-t b { color: var(--wa-green); }
  .hw-choice-t span { font-size: 11.5px; color: var(--wa-muted); }
  /* The easy way, over Pick one: one sign in on the iPhone, in a soft
     green card with the phone at its left. */
  .hw-easy {
    display: flex; align-items: flex-start; gap: 14px; padding: 14px 16px; border-radius: 16px;
    background: color-mix(in srgb, var(--wa-hue-green) 8%, transparent);
    border: 1px solid color-mix(in srgb, var(--wa-hue-green) 28%, transparent);
  }
  .hw-easy-i {
    flex: none; width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center;
    background: color-mix(in srgb, var(--wa-hue-green) 16%, transparent); color: var(--wa-green);
  }
  .hw-easy-i svg { width: 18px; height: 18px; }
  .hw-easy-t { min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  .hw-easy-t b { font-size: 14px; font-weight: 500; color: var(--wa-green); }
  .hw-easy-t span { font-size: 13px; line-height: 1.5; color: var(--wa-ink); overflow-wrap: anywhere; }
  /* Pair it: the pairing card for the device picked, lit green. */
  .hw-pair {
    --c: var(--wa-hue-green); --lo-fill: var(--wa-card); --lo-mid: var(--wa-card-mid);
    ${litOutline}
    display: flex; flex-direction: column; gap: 14px; padding: 18px 20px; border-radius: 18px; box-shadow: var(--wa-shadow-card, none);
  }
  .hw-pair-foot {
    display: flex; flex-wrap: wrap; gap: 8px 18px; padding-top: 14px; border-top: 1px solid var(--wa-line);
    font-size: 12.5px; line-height: 1.45; color: var(--wa-muted);
  }
  .hw-pair-foot a { color: var(--wa-ink); }
  @media (prefers-reduced-motion: reduce) {
    .hw-ring-arc { animation: none; }
  }
  /* On a phone the two stay side by side, smaller. */
  @media (max-width: 640px) {
    .hb-stage.hw-stage { padding: 20px 8px 22px; }
    .hw-ring { width: 118px; height: 118px; }
    .hw-ghost-art { transform: scale(.5); }
    .hw-choices { flex-wrap: nowrap; gap: 14px; }
  }
  /* Beside the stage: its name and facts, the sync well, then its counts. */
  /* Under the bar while it shows: the rename field, Remove's question, a
     note. */
  .hb-info { min-width: 0; display: flex; flex-direction: column; gap: 10px; }
  /* A watch's two addresses, always under the bar: a slim hairline card of
     two lines with Edit at the right, and the form in its place while it is
     open. */
  .hb-addrs { min-width: 0; }
  .hb-addrs:not(.editing) {
    padding: 9px 10px 9px 14px; border: 1px solid var(--wa-line); border-radius: 14px; background: var(--home-card, var(--wa-card));
  }
  .hb-name { display: flex; flex-direction: column; gap: 1px; padding: 0 2px; min-width: 0; }
  .hb-name h2 { margin: 0; font-family: var(--wa-head-font, inherit); font-size: 26px; font-weight: var(--wa-head-weight, 500); letter-spacing: -.012em; line-height: 1.15; overflow-wrap: anywhere; }
  .hb-facts i { display: inline-block; width: 7px; height: 7px; margin-right: 6px; border-radius: 50%; background: var(--c); vertical-align: 1px; }
  .hb-facts { font-size: 12px; line-height: 1.45; color: var(--wa-muted); overflow-wrap: anywhere; }
  /* The sync state in a well lit in its color: a chip, its word and what it
     means, and when the device was last heard from. */
  .hb-state {
    --c: var(--wa-muted); --lo-fill: var(--wa-card); --lo-mid: var(--wa-card-mid);
    ${litOutline}
    border-width: 1px;
    display: flex; align-items: center; gap: 8px; min-height: 28px; box-sizing: border-box; padding: 3px 12px 3px 4px; border-radius: 999px;
  }
  .hb-state.synced { --c: var(--wa-green); }
  .hb-state.waiting { --c: var(--wa-amber); }
  .hb-state.rejected { --c: var(--error-color); }
  .hb-state.asleep { --c: var(--wa-faint); }
  /* Only Synced and Not synced wear a glyph; the rest start on their words. */
  .hb-state.plain { padding-left: 12px; }
  .hb-state.asleep .hb-state-t b { color: var(--wa-label); }
  .hb-state-chip {
    width: 20px; height: 20px; flex: none; box-sizing: border-box; border-radius: 50%; display: grid; place-items: center;
    border: 1px solid var(--c); color: var(--c);
  }
  .hb-state-chip svg.ui-icon { width: 11px; height: 11px; }
  .hb-state-t { min-width: 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 6px; }
  .hb-state-t b { font-size: 12.5px; font-weight: 500; color: var(--c); }
  .hb-state-t span { font-size: 12px; color: var(--wa-muted); overflow-wrap: anywhere; }
  .hb-seen { flex: none; display: flex; align-items: baseline; gap: 4px; padding-left: 8px; border-left: 1px solid var(--wa-line); }
  .hb-seen span { font-size: 12px; color: var(--wa-muted); }
  .hb-seen b { font-size: 12px; font-weight: 400; color: var(--wa-label); }
  .hb-detail > .home-title { padding: 6px 2px 0; color: var(--wa-muted); }
  /* A door per page, each opening it on this device: a chip in the page's
     section hue, its name, how many it holds, and a line on what it is for. */
  .hb-doors { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(208px, 100%), 1fr)); gap: 10px; margin-top: -6px; }
  a.hb-door, button.hb-door {
    display: flex; flex-direction: column; gap: 12px; min-height: 104px; box-sizing: border-box; padding: 13px 14px 14px;
    border-radius: 14px; font: inherit; text-align: left; cursor: pointer; text-decoration: none; color: var(--wa-ink);
    background: var(--home-card); border: 1px solid var(--wa-line-strong); box-shadow: var(--home-lift);
    transition: background-color .15s ease, border-color .15s ease, transform .15s ease;
  }
  a.hb-door:hover, button.hb-door:hover { background: var(--wa-hover); transform: translateY(-1px); }
  a.hb-door:focus-visible, button.hb-door:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .hb-door-top { display: flex; align-items: center; gap: 10px; }
  .hb-door-chip {
    width: 26px; height: 26px; flex: none; box-sizing: border-box; border-radius: 7px; display: grid; place-items: center;
    border: 1px solid var(--h); color: var(--h);
  }
  .hb-door-chip svg.ui-icon { width: 14px; height: 14px; }
  .hb-door-l { flex: 1; min-width: 0; font-size: 13.5px; font-weight: 500; overflow-wrap: anywhere; }
  .hb-door-n { flex: none; font-size: 20px; font-weight: 300; line-height: 1; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
  .hb-door-n.none { font-size: 12.5px; font-weight: 400; letter-spacing: 0; color: var(--wa-faint); }
  .hb-door-foot { display: flex; align-items: flex-end; gap: 8px; }
  .hb-door-b { flex: 1; font-size: 12px; line-height: 1.4; color: var(--wa-muted); }
  /* The Pages door draws the watch's first pages instead of its line: one
     screen of each, small, with the screen's corners and no watch case. */
  /* The pictures sit from the left, so two pages read as a pair. The Menus
     door's three spread across instead (\`wa-menu-thumbs\`): there are always
     three, so they line up with both edges. */
  .hb-door-pages {
    flex: 1; min-width: 0; height: var(--hb-screen-h); display: flex; flex-wrap: wrap; align-content: flex-start; gap: 0 5px;
    overflow: hidden; pointer-events: none;
  }
  .hb-page { flex: none; display: block; line-height: 0; }
  /* The Complications door's strip: each complication's card picture on a
     black tile, all one height, a round one cut to a circle. */
  .hb-door-comps {
    flex: 1; min-width: 0; height: var(--hb-comp-h); display: flex; flex-wrap: wrap; align-content: flex-start; gap: 0 5px;
    overflow: hidden; pointer-events: none;
  }
  .hb-comp {
    flex: none; display: block; height: var(--hb-comp-h); box-sizing: border-box; border-radius: 8px;
    background-color: var(--wa-art-screen); background-repeat: no-repeat; background-position: center; background-size: contain;
    box-shadow: 0 0 0 1px var(--wa-line-strong);
  }
  .hb-comp.round { border-radius: 50%; }
  .hb-page .wa-watch { padding: 0; margin: 0; background: none; box-shadow: 0 0 0 1px var(--wa-line-strong); border-radius: var(--wf-radius, 6px); }
  .hb-page .wa-watch::before, .hb-page .wa-watch::after { display: none; }
  .hb-page .wa-watch > .wp-screen { max-height: var(--hb-screen-h); }
  .hb-page .wp-fold { display: none; }
  .hb-door-go { flex: none; display: grid; color: var(--wa-label); opacity: 0; transform: translateX(-3px); transition: opacity .15s ease, transform .15s ease; }
  .hb-door-go svg.ui-icon { width: 14px; height: 14px; }
  a.hb-door:hover .hb-door-go, button.hb-door:hover .hb-door-go,
  a.hb-door:focus-visible .hb-door-go, button.hb-door:focus-visible .hb-door-go { opacity: 1; transform: none; }
  @media (prefers-reduced-motion: reduce) {
    button.hb-row, a.hb-link, a.hb-door, button.hb-door, .hb-door-go { transition: none; }
    a.hb-door:hover, button.hb-door:hover { transform: none; }
  }
  /* The rename field, the Remove step and the notes, in the detail. */
  .dev-paired {
    display: flex; align-items: flex-start; gap: 8px; padding: 9px 11px;
    border: 1px solid var(--wa-green); border-radius: 10px;
    font-size: 13px; line-height: 1.4; color: var(--wa-ink);
  }
  .dev-paired svg { flex: none; width: 16px; height: 16px; margin-top: 1px; color: var(--wa-green); }
  .dev-paired b { font-weight: 600; color: var(--wa-green); }
  .hb-ask {
    display: flex; flex-direction: column; gap: 12px; padding: 14px 16px; border-radius: 14px;
    border: 1px solid color-mix(in srgb, var(--error-color) 45%, var(--wa-line)); background: var(--wa-card);
  }
  .hb-ask p { margin: 0; font-size: 13px; line-height: 1.5; color: var(--wa-ink); }
  .hb-ask p.quiet { color: var(--wa-muted); }
  .dev-acts { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .dev-acts button { height: 32px; padding: 0 14px; border-radius: 999px; }
  .dev-acts button.danger { display: inline-flex; align-items: center; gap: 6px; font-weight: 500; }
  .dev-acts button.danger svg.ui-icon { width: 14px; height: 14px; }
  .dev-rename { display: flex; align-items: center; gap: 8px; }
  .dev-rename input { flex: 1; min-width: 0; height: 32px; box-sizing: border-box; }
  .dev-rename button { height: 32px; }
  .dev-small { margin: 0; font-size: 11.5px; color: var(--wa-muted); }
  .dev-err { margin: 0; font-size: 12.5px; color: var(--error-color); }
  /* Pair a device: the transfer dialogs' frame with Home's sheen, a head
     with the link glyph in an outlined chip. */
  dialog.pair-dialog {
    --home-card: var(--wa-card);
    --home-lift: var(--wa-shadow-ctl, none);
    width: min(580px, calc(100vw - 32px)); border-radius: 16px; border-color: var(--wa-line-strong);
    background: var(--home-card); box-shadow: var(--home-lift), var(--wa-shadow-pop);
  }
  .pair-head { display: flex; align-items: center; gap: 12px; padding: 14px 12px 14px 16px; border-bottom: 1px solid var(--wa-line); flex: none; }
  .pair-chip {
    width: 32px; height: 32px; flex: none; box-sizing: border-box; border-radius: 9px; display: grid; place-items: center;
    border: 1px solid var(--wa-green); color: var(--wa-green);
  }
  .pair-chip svg.ui-icon { width: 16px; height: 16px; }
  .pair-head-t { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .pair-head h2 { margin: 0; font-size: 12px; font-weight: 500; letter-spacing: .1em; text-transform: uppercase; }
  .pair-head-t > span { font-size: 12px; color: var(--wa-muted); overflow-wrap: anywhere; }
  .pair-head > button.icon { width: 30px; height: 30px; flex: none; }
  .pair-head > button.icon svg.ui-icon { width: 16px; height: 16px; }
  @media (max-width: 720px) {
    .hb-side { max-width: none; border-right: 0; border-bottom: 1px solid var(--wa-line); }
    .hb-main { padding: 16px 12px 32px; }
    .hb-name h2 { font-size: 17px; }
  }
  @media (max-width: 640px) {
    .home-pad { padding: 14px 12px 32px; }
    .home-head h1 { font-size: 22px; }
  }
`;
