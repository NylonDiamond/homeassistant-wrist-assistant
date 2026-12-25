// The devices the Watch app's lists and editors name: every watch and, on a
// home that keeps phone pages, every iPhone, with the few facts the lists
// read about each one and the words they put them in.
//
// Pages, status pages and menus live once in the home's library and each
// device picks from it (`library/model.ts`); this module knows nothing of
// the library. It holds the device side the tabs and editors share: the
// device list, "watch" or "iPhone", "A, B and C", the badge naming the other
// devices an item is on, and whether a device waits for its iPhone to move
// its pages here or is on the free plan.

import { type DevicePlatform, gateVersion, nounFor, ownerIsAndroid, platformOf } from "../device-platform.js";
import type { OwnerSummary, WatchConfigRecord } from "../ha-api.js";
import { type PageKind, homePageKinds, ipadPagesHere, isPad, ownPageKind } from "../page-kind.js";
import { SETUP_MOVE_PUBLIC_VERSION, deviceKindOf, setupMoveNeedsUpdate, versionForCopy } from "../version.js";
import { type PhoneMoves, WAIT_OTHER_PHONE_TEXT, noRecordStart, phoneMovesOf, waitForIphoneText, watchAppDevices, watchName } from "../watch-settings.js";

/** One device as the lists and editors name it. */
export interface LinkDevice {
  ownerId: string;
  /** The name the editor shows for it, "Jesse's iPhone". */
  name: string;
  kind: "watch" | "iphone";
  /** The Wrist Assistant version it last reported, for the wait lines
   * (`waitForIphoneText`). Absent when not known. */
  appVersion?: string | null;
  /** The build beside it, for what came part-way through a version
   * (`liveTilesFor`). Absent when not known. */
  appBuild?: string | null;
  /** What the wait lines know of this watch's iPhone (`phoneMovesOf`). Absent
   * when not known. */
  phoneMoves?: PhoneMoves;
  /** What it runs (`device-platform.ts`), for its noun. Absent reads as the
   * kind's Apple platform. */
  platform?: DevicePlatform;
  /** `ipad` on an iPad, which holds iPad pages and iPhone pages
   * (`page-kind.ts`). Only from a Home Assistant that keeps iPad pages: with an
   * older one an iPad is the iPhone it always was. */
  form?: "ipad";
}

/** Every device a page can be on: the Watch app's devices (the watches
 * and, on a home that keeps phone pages, the iPhones), named as the editor
 * names them. */
export function linkDevicesOf(owners: readonly OwnerSummary[], phones: boolean): LinkDevice[] {
  const devices = watchAppDevices(owners, phones);
  return devices.map((o) => {
    const phoneMoves = phoneMovesOf(o);
    return {
      ownerId: o.owner_watch_id,
      name: watchName(o, devices),
      kind: deviceKindOf(o) === "iphone" ? "iphone" : "watch",
      ...(gateVersion(o) === undefined ? {} : { appVersion: gateVersion(o) }),
      ...(o.app_build === undefined ? {} : { appBuild: o.app_build }),
      ...(phoneMoves === undefined ? {} : { phoneMoves }),
      // Only an Android device carries it, so an Apple device's row is the
      // one it always was.
      ...(ownerIsAndroid(o) ? { platform: platformOf(o) } : {}),
      ...(o.form === "ipad" && deviceKindOf(o) === "iphone" && ipadPagesHere() ? { form: "ipad" as const } : {}),
    };
  });
}

/**
 * The device a picture of `kind` is drawn for, by owner id, so the picture
 * is the size of the device its title names: the first device of that kind
 * that shows the page (`showing`, the page's owners, read in `devices`'
 * order, so the first name under the picture), else the home's first device
 * of that kind. Undefined with no device of the kind, or before the library
 * says who shows the page (`showing` undefined): the caller then draws on
 * the device it reads from. An iPhone page is drawn as an iPhone wherever the
 * home has one: an iPad only when nothing else does.
 */
export function pictureOwnerId(devices: readonly LinkDevice[], kind: PageKind, showing: readonly string[] | undefined): string | undefined {
  if (showing === undefined) return undefined;
  const own = devices.filter((d) => ownPageKind(d) === kind);
  const ofKind = own.length > 0 || kind !== "iphone" ? own : devices.filter((d) => isPad(d));
  const up = (id: string) => id.toUpperCase();
  const shows = ofKind.find((d) => showing.some((o) => up(o) === up(d.ownerId)));
  return (shows ?? ofKind[0])?.ownerId;
}

/** "iPhone", "phone" (an Android phone) or "watch", as the lines name the
 * device on screen. */
export function deviceWord(kind: LinkDevice["kind"], platform?: DevicePlatform | null): string {
  return nounFor(kind, platform);
}

/** `deviceWord` for one device of the lists: "iPad" for an iPad. */
export function deviceWordOf(device: Pick<LinkDevice, "kind" | "platform" | "form">): string {
  return isPad(device) ? "iPad" : deviceWord(device.kind, device.platform);
}

/** What the home calls its phones or its watches where a line names a kind of
 * page or device: "watch", "iPad", and "iPhone" unless an Android phone is one
 * of them. */
export function kindWord(kind: PageKind, devices: readonly LinkDevice[]): string {
  if (kind === "ipad") return "iPad";
  const phone = devices.find((d) => d.kind === kind && d.platform !== undefined);
  return deviceWord(kind, phone?.platform);
}

/** "watches", "iPhones", "iPads" or "phones" (`kindWord`). */
export function kindWords(kind: PageKind, devices: readonly LinkDevice[]): string {
  return kind === "watch" ? "watches" : `${kindWord(kind, devices)}s`;
}

/** Whether the home has pages of more than one kind, so a line has to say
 * which: watches and iPhones, or an iPad, which holds two kinds by itself. */
export function hasBothKinds(devices: readonly LinkDevice[]): boolean {
  return homePageKinds(devices).length > 1;
}

/** "A, B and C". */
export function joinWords(words: readonly string[]): string {
  if (words.length <= 1) return words[0] ?? "";
  return `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]!}`;
}

/** One switch of a Devices menu: the voice editor's, for a watch's phrases
 * (`watch-voice/links.ts`, drawn by `devices-menu.ts`). */
export interface PageDevicePlace {
  device: LinkDevice;
  /** The phrases are on this device. */
  on: boolean;
  /** This is the device the editor is on. */
  here: boolean;
  /** Why the switch cannot be flipped, or undefined when it can. */
  stuck?: string;
  /** A few words drawn on the switch's row for why, when its title alone
   * would hide them: "waiting for iPhone". */
  tag?: string;
}

/** The small badge on a row for an item on other devices too: "Also on
 * Jesse's iPhone", or "On 3 devices" once there are more than two.
 * Undefined for an item on this device alone. */
export function linkBadgeText(holders: readonly string[], here: string, devices: readonly LinkDevice[]): string | undefined {
  const others = holders.filter((id) => id !== here);
  if (others.length === 0) return undefined;
  if (others.length === 1) {
    const name = devices.find((d) => d.ownerId === others[0])?.name;
    return name === undefined ? "On 2 devices" : `Also on ${name}`;
  }
  return `On ${holders.length} devices`;
}

// ── what a device's own pages record says ─────────────────────────────────
//
// A watch whose iPhone may still move its pages here (`noRecordStart` is
// `wait`) while Home Assistant holds no pages for it cannot take a page from
// the library yet: its page editor waits for that move, and a page put there
// first would make the move skip its pages for good. Home Assistant refuses
// such a pick too (`awaiting_move`). A watch that told Home Assistant it is
// on the free plan (`multiple_pages` false) shows only its first page, so a
// page added there says so.

/** What the panel read of one device's pages record. */
export interface PagesRecordFacts {
  /** Home Assistant holds a pages record for it (revision above 0). */
  held: boolean;
  /** The device said it is on the free plan. */
  free: boolean;
}

/** The facts of one pages record as read. */
export function pagesRecordFacts(record: Pick<WatchConfigRecord, "revision" | "multiple_pages">): PagesRecordFacts {
  return { held: record.revision > 0, free: record.multiple_pages === false };
}

/** A watch that waits for its iPhone, in the page editor's own wait words. */
export const DEVICES_WAIT_TEXT = devicesWaitText(undefined);

/** `DEVICES_WAIT_TEXT` for a watch reporting `appVersion`, in the wait
 * words for its version (`waitForIphoneText`). */
export function devicesWaitText(appVersion: string | null | undefined, phoneMoves?: PhoneMoves): string {
  return `${waitForIphoneText(appVersion, phoneMoves)} Pages can go on this watch after that.`;
}

/** What a watch's empty list says while it waits for its iPhone to move
 * its setup here, as its Settings screen says it of the settings: "No pages
 * from this watch yet. Waiting for your iPhone. …". `what` is the list's
 * noun, `device` the watch as the line names it, `appVersion` the version
 * it reported. */
export function waitingEmptyText(what: string, device = "this watch", appVersion?: string | null, phoneMoves?: PhoneMoves): string {
  return `No ${what} from ${device} yet. ${waitForIphoneText(appVersion, phoneMoves)}`;
}

/** What an empty tab adds while a watch waits for its iPhone, as the HTTP
 * actions tab says it of its actions. `needsUpdate` when a waiting watch's
 * app is too old for the move (`setupMoveNeedsUpdate`), so the line names
 * the release rather than only "open it once". `phoneMoves` is what the waiting
 * watches share (`waitingPhoneMoves`), so no line says to update an iPhone that
 * is up to date, or that an iPhone with nothing to send may still send it. */
export function waitingLibraryText(what: string, needsUpdate = false, phoneMoves?: PhoneMoves): string {
  if (phoneMoves === "watch-only") {
    return `Your watch needs HouseLit ${versionForCopy(SETUP_MOVE_PUBLIC_VERSION)} or later to send its ${what} here.`;
  }
  if (phoneMoves === "another" && !needsUpdate) return WAIT_OTHER_PHONE_TEXT;
  if (phoneMoves === true || phoneMoves === "another") {
    return needsUpdate
      ? `Your iPhone is up to date. Your watch needs HouseLit ${versionForCopy(SETUP_MOVE_PUBLIC_VERSION)} or later to send its ${what} here.`
      : `Your iPhone is up to date. If its ${what} do not come here, use what is on the watch.`;
  }
  if (needsUpdate) {
    return `Needs HouseLit ${versionForCopy(SETUP_MOVE_PUBLIC_VERSION)} or later. Once your iPhone has it, open the app once and its ${what} move here by themselves.`;
  }
  return `Update HouseLit on your iPhone and open it once. Its ${what} move here by themselves.`;
}

/** Whether any of these waiting devices is too old for the move, for
 * `waitingLibraryText`. */
export function anyNeedsUpdate(devices: readonly LinkDevice[], waiting: ReadonlySet<string>): boolean {
  return devices.some((d) => waiting.has(d.ownerId) && setupMoveNeedsUpdate(d.appVersion));
}

/** Whether every one of these waiting devices has an iPhone that already runs
 * an app that moves. False with none waiting. */
export function allPhonesMove(devices: readonly LinkDevice[], waiting: ReadonlySet<string>): boolean {
  const shown = devices.filter((d) => waiting.has(d.ownerId));
  return shown.length > 0 && shown.every((d) => d.phoneMoves === true || d.phoneMoves === "another");
}

/** What one line about all these waiting devices may say of their iPhones, for
 * `waitingLibraryText`. A word only when every one of them shares it, and
 * `true` when each iPhone runs an app that moves in one way or the other. */
export function waitingPhoneMoves(devices: readonly LinkDevice[], waiting: ReadonlySet<string>): PhoneMoves {
  const shown = devices.filter((d) => waiting.has(d.ownerId));
  if (shown.length > 0 && shown.every((d) => d.phoneMoves === "another")) return "another";
  if (shown.length > 0 && shown.every((d) => d.phoneMoves === "watch-only")) return "watch-only";
  return allPhonesMove(devices, waiting);
}

/**
 * The watches that wait for their iPhone to move their pages here: the page
 * editor's rule (`noRecordStart` is `wait`) while Home Assistant holds no
 * pages record for them. A device whose record was not read does not wait
 * here; Home Assistant still refuses it if it should.
 */
export function awaitingMove(owners: readonly OwnerSummary[], facts: ReadonlyMap<string, PagesRecordFacts>): Set<string> {
  return new Set(owners
    .filter((o) => facts.get(o.owner_watch_id)?.held === false && noRecordStart(o) === "wait")
    .map((o) => o.owner_watch_id));
}

/** The line after pages went on devices on the free plan: "On the free
 * plan, Jesse's Watch shows only its first page." Undefined for none. */
export function freePlanText(names: readonly string[]): string | undefined {
  if (names.length === 0) return undefined;
  return `On the free plan, ${joinWords(names)} ${names.length === 1 ? "shows" : "show"} a small Get Pro mark on every page after the first, in the apps.`;
}
