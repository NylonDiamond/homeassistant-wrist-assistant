// Which watch app the panel will work with, by the version it reports.
//
// The owners reply carries the watch's `app_version` (CFBundleShortVersionString,
// "2.8.0" style). The panel authors documents only the per-shape watch app can
// draw (one shape is enough, Inline is real), and nothing older has ever been
// released with the HA editor, so a watch below the minimum gets no editor at
// all: a message to update, and the watch picker. Rule 8 of app repo
// docs/custom_complication_family_kinds.md, tightened 2026-09-02.
//
// Every gate here is an Apple release number. An Android phone or a Wear OS
// watch reads as `ANDROID_FEATURE_VERSION` instead of the version it reports
// (`gateVersion` in device-platform.ts), so it gets the current feature set.

import { WEAR_BUILD_OFFSET, gateVersion, platformNoun, platformOf } from "./device-platform.js";

/** First watch app version the panel works with: the per-shape release.
 * Bump only when the app's marketing version for that release is known.
 *
 * This is the only version gate. A watch decodes a document whole or not at
 * all, so a layer kind it predates blanks the complication rather than
 * dropping one layer; the answer is to keep the whole editor away from a watch
 * that is too old, not to hide individual controls. So when a release adds a
 * layer kind, bump this to that release. */
export const MIN_WATCH_VERSION_FOR_SHAPES = "2.8.0";

/** First watch app version that draws the chart looks keys (curve, smoothing,
 * and the fill, bar corner, dot, grid and gap keys after them). Not a gate: an
 * older watch ignores those keys and draws the plain chart, so the controls
 * stay usable and only carry a note (`watchVersionNote`). null until the app
 * release that draws them is cut; set it then, not before. */
export const MIN_WATCH_VERSION_FOR_CHART_LOOKS: string | null = null;

/** First app version, on either device, that draws every tile in One Look,
 * the shared tile look of the iPhone and the watch: the 3.2 release, set
 * ahead of it because the integration ships first. An older app keeps the
 * old look in the preview and the old settings. null would mean every
 * device previews One Look. Not a gate on what is stored: a tile keeps every
 * key whichever look draws it. */
export const MIN_VERSION_FOR_ONE_LOOK: string | null = "3.2.0";

/** Whether an app at this version draws One Look, by `MIN_VERSION_FOR_ONE_LOOK`.
 * A version not yet reported reads as new enough, as `deviceSupportsControls`
 * does: guessing "too old" would show the old look to a device that is not. */
export function oneLookFor(appVersion: string | null | undefined): boolean {
  return oneLookAtVersion(appVersion, MIN_VERSION_FOR_ONE_LOOK);
}

/** `oneLookFor` against a given minimum, so the rule can be checked with a
 * version set before the release sets one. A minimum that does not parse
 * reads as none. */
export function oneLookAtVersion(appVersion: string | null | undefined, minimum: string | null): boolean {
  if (minimum === null) return true;
  const need = parseVersion(minimum);
  const have = parseVersion(appVersion);
  if (!need || !have) return true;
  return compareVersions(have, need) >= 0;
}

/** First app version, on either device, that draws a tile's Arrangement
 * (`arrange`). Not a gate: an older app ignores the key and draws the tile's
 * Default arrangement, so the card stays usable and only carries a note.
 * The 3.2 release, set ahead of it as `MIN_VERSION_FOR_ONE_LOOK` is. A
 * development build of the app that still reports 3.0.x carries the note
 * too; null would carry it on no device. */
export const MIN_VERSION_FOR_ARRANGEMENT: string | null = "3.2.0";

/** Whether an app at this version draws a tile's Arrangement. Not yet
 * reported reads as new enough, as `deviceSupportsControls` does, and so does
 * every version while no minimum is set. */
export function arrangementFor(
  appVersion: string | null | undefined,
  minimum: string | null = MIN_VERSION_FOR_ARRANGEMENT,
): boolean {
  return oneLookAtVersion(appVersion, minimum);
}

/** The note the head's Arrange rows show when devices on the page are too
 * old to draw it, naming them: "Needs Wrist Assistant 3.2 on Chen Watch.
 * Until then it draws the Standard layout." (two: "on A and B ... they
 * draw"; more: "on A, B and C"). Undefined for an empty list. */
export function arrangementUpdateNote(
  deviceNames: readonly string[],
  minimum: string | null = MIN_VERSION_FOR_ARRANGEMENT,
): string | undefined {
  const names = deviceNames.filter((n) => n.trim() !== "");
  if (names.length === 0 || minimum === null) return undefined;
  const version = versionForCopy(minimum);
  const list = names.length === 1 ? names[0]! : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  return `Needs HouseLit ${version} on ${list}. Until then ${names.length === 1 ? "it draws" : "they draw"} the Standard layout.`;
}

/** First app version, on either device, that places a tile's parts by its
 * layout's flow (`arrange.flow`). Not a gate: an older app draws the plainer
 * places written beside it (`arrange.parts`). */
export const MIN_VERSION_FOR_TILE_FLOW = "3.3.0";

/** Whether an app at this version places a tile's parts by the flow. Not yet
 * reported reads as new enough. */
export function tileFlowFor(appVersion: string | null | undefined): boolean {
  return oneLookAtVersion(appVersion, MIN_VERSION_FOR_TILE_FLOW);
}

/** The Look card's line about the devices whose app is older, naming them:
 * "Kitchen Watch shows a simpler version of this look until its app is 3.3 or
 * newer." Undefined for an empty list. */
export function tileFlowNote(deviceNames: readonly string[]): string | undefined {
  const names = deviceNames.filter((n) => n.trim() !== "");
  if (names.length === 0) return undefined;
  const list = names.length === 1 ? names[0]! : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  const version = versionForCopy(MIN_VERSION_FOR_TILE_FLOW);
  return names.length === 1 ? `${list} shows a simpler version of this look until its app is ${version} or newer.`
    : `${list} show a simpler version of this look until their apps are ${version} or newer.`;
}

/** First app version, on either device, that draws live tiles (app repo
 * docs/live_tiles_plan_2026-12.md); an older one draws a button. The
 * integration's own is `live_tiles.MIN_APP_VERSION`. */
export const MIN_VERSION_FOR_LIVE_TILES = "3.3.0";

/** The first build of exactly that version which draws them
 * (`live_tiles.MIN_APP_BUILD`): builds of 3.3.0 without live tiles are out.
 * Build numbers start again with each version, so a later version passes on
 * its own. */
export const MIN_BUILD_FOR_LIVE_TILES = 6;

/** Whether an app at this version and build draws live tiles. A version not
 * yet reported reads as new enough; the first version without a build does
 * not, as every app that draws them reports both. */
export function liveTilesFor(appVersion: string | null | undefined, appBuild: string | null | undefined): boolean {
  return fromBuild(appVersion, appBuild, MIN_BUILD_FOR_LIVE_TILES);
}

/** The first build of the same version that draws the later looks and the
 * whole styles (`live_tiles.MIN_LOOKS_BUILD`): boards 41 to 52, and `dress`. */
export const MIN_BUILD_FOR_LOOKS = 7;

/** Whether an app at this version and build draws the later looks and the
 * styles, read as `liveTilesFor` reads it. */
export function looksFor(appVersion: string | null | undefined, appBuild: string | null | undefined): boolean {
  return fromBuild(appVersion, appBuild, MIN_BUILD_FOR_LOOKS);
}

/** The first builds of the same version that draw the tiles for new subjects
 * (`live_tiles.MIN_SUBJECTS_BUILD`): boards 53 and on,
 * with the looks the ready-made pages are made of. The Android apps count their
 * own. */
export const MIN_BUILD_FOR_SUBJECTS = { apple: 10, android: 8 } as const;

/** Whether an app at this version and build draws the tiles for new subjects,
 * read as `liveTilesFor` reads it. */
export function subjectsFor(appVersion: string | null | undefined, appBuild: string | null | undefined, isAndroid = false): boolean {
  return fromBuild(appVersion, appBuild, MIN_BUILD_FOR_SUBJECTS[isAndroid ? "android" : "apple"]);
}

/** The first builds of the same version that read a tile's own hold and slide
 * (`slide`, `live_tiles.MIN_SLIDES_BUILD`). An older app does what the design
 * does. The Android apps count their own. */
export const MIN_BUILD_FOR_SLIDES = { apple: 11, android: 8 } as const;

/** Whether an app at this version and build reads a tile's own hold and slide,
 * read as `liveTilesFor` reads it. */
export function slidesFor(appVersion: string | null | undefined, appBuild: string | null | undefined, isAndroid = false): boolean {
  return fromBuild(appVersion, appBuild, MIN_BUILD_FOR_SLIDES[isAndroid ? "android" : "apple"]);
}

/** The first builds of the same version that read what a tap and a hold do on
 * any tile, and a slide that sets another device (`tapDoes`, `holdDoes`,
 * `upOn`, `sideOn`; `live_tiles.MIN_TOUCH_BUILD`). The Android apps count their
 * own. */
export const MIN_BUILD_FOR_TOUCH = { apple: 12, android: 9 } as const;

/** Whether an app at this version and build reads them, read as `liveTilesFor`
 * reads it. */
export function touchFor(appVersion: string | null | undefined, appBuild: string | null | undefined, isAndroid = false): boolean {
  return fromBuild(appVersion, appBuild, MIN_BUILD_FOR_TOUCH[isAndroid ? "android" : "apple"]);
}

function fromBuild(appVersion: string | null | undefined, appBuild: string | null | undefined, least: number): boolean {
  const have = parseVersion(appVersion);
  const need = parseVersion(MIN_VERSION_FOR_LIVE_TILES);
  if (!have || !need) return true;
  const order = compareVersions(have, need);
  if (order !== 0) return order > 0;
  const build = Number.parseInt(String(appBuild ?? ""), 10);
  return Number.isFinite(build) && build % WEAR_BUILD_OFFSET >= least;
}

/** First app version, on either device, that draws a tile's icon photo
 * (`iconPhotoId`, app repo docs/photo_tiles_plan_2026-10.md). Not a gate: an
 * older app ignores the key and draws the tile's icon, so the Photo rows stay
 * usable and only carry a note. The 3.2 release, set ahead of it as
 * `MIN_VERSION_FOR_ARRANGEMENT` is. */
export const MIN_VERSION_FOR_PHOTO_TILES: string | null = "3.2.0";

/** Whether an app at this version draws a tile's icon photo. Not yet
 * reported reads as new enough, and so does every version while no minimum
 * is set. */
export function photoTilesFor(
  appVersion: string | null | undefined,
  minimum: string | null = MIN_VERSION_FOR_PHOTO_TILES,
): boolean {
  return oneLookAtVersion(appVersion, minimum);
}

/** The note the Icon setting's Photo rows show when devices on the page are
 * too old to draw a photo, naming them: "Needs Wrist Assistant 3.2 on Chen
 * Watch. Until then it draws the icon." (two: "on A and B ... they draw").
 * Undefined for an empty list. */
export function photoTilesUpdateNote(
  deviceNames: readonly string[],
  minimum: string | null = MIN_VERSION_FOR_PHOTO_TILES,
): string | undefined {
  const names = deviceNames.filter((n) => n.trim() !== "");
  if (names.length === 0 || minimum === null) return undefined;
  const version = versionForCopy(minimum);
  const list = names.length === 1 ? names[0]! : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  return `Needs HouseLit ${version} on ${list}. Until then ${names.length === 1 ? "it draws" : "they draw"} the icon.`;
}

/** Whether every one of these devices draws One Look, from the versions they
 * reported: what a setting shared by all of them can be written for. No
 * device at all (a page on none yet) reads as an unreported one. */
export function oneLookForEvery(
  appVersions: readonly (string | null | undefined)[],
  minimum: string | null = MIN_VERSION_FOR_ONE_LOOK,
): boolean {
  return appVersions.length === 0 ? oneLookAtVersion(undefined, minimum) : appVersions.every((v) => oneLookAtVersion(v, minimum));
}

/** The newest of these reported app versions, as a picture of several
 * devices draws: the look of the newest one there. A version not reported, or
 * one that does not parse, reads as new enough (as `oneLookFor` reads it), so
 * it wins and comes back as it is. Undefined for no devices. */
export function newestAppVersion(appVersions: readonly (string | null | undefined)[]): string | null | undefined {
  let best: { raw: string; at: Version } | undefined;
  for (const raw of appVersions) {
    const at = parseVersion(raw);
    if (at === undefined) return raw;
    if (best === undefined || compareVersions(at, best.at) > 0) best = { raw: raw!, at };
  }
  return best?.raw;
}

/** First iPhone app version that draws custom complications on the lock
 * screen. The phone is an owner in its own right from that release: it signs
 * with its own identity, pulls its own records and renders them in the iOS
 * widget extension. An older phone has no widget to draw them, so the editor
 * is held back the same way it is for an old watch. */
export const MIN_IPHONE_VERSION_FOR_LOCK_SCREEN = "2.8.0";

/** First iPhone app version that draws custom complications on the Home
 * Screen: the four tile sizes (small, medium, large, extra large). Unlike the
 * lock screen gate this never closes the editor. A phone below it simply is
 * not offered the four shapes, so its lock screen shapes keep working. Same
 * release as the lock screen, so the two gates are the same version today. */
export const MIN_IPHONE_VERSION_FOR_HOME_SCREEN = "2.8.0";

/** First app version, on either device, that draws a document's Control
 * Center control. The panel hides the Control Center card below it, since a
 * control saved against an app with no control widget would simply never
 * appear. Same release as the editor's own gate today, so the card is shown to
 * everyone the panel already opens for; bump it when the control ships in a
 * later release, or set it to null to hide the card everywhere while the app
 * half is unbuilt. */
export const MIN_VERSION_FOR_CONTROL_CENTER: string | null = "2.8.0";

/** Whether this device's app draws a Control Center control. A version that
 * has not been reported reads as new enough: the panel only opens for a device
 * at or above its own gate, so guessing "too old" there would hide the card
 * from an orphan that is really fine.
 *
 * This one takes a version string rather than an owner, because most of its
 * callers have only a version to hand. The Library has no version and no app,
 * so it cannot be recognised here: `ownerSupportsControls` below is the
 * overload that takes the owner, and it is what the panel should call
 * wherever an owner is in scope. */
export function deviceSupportsControls(
  appVersion: string | null | undefined,
  minimum: string | null = MIN_VERSION_FOR_CONTROL_CENTER,
): boolean {
  if (minimum === null) return false;
  const need = parseVersion(minimum);
  if (!need) return false;
  const have = parseVersion(appVersion);
  if (!have) return true;
  return compareVersions(have, need) >= 0;
}

/** The same question asked about an owner rather than a version string.
 *
 * The Library always answers yes: a design kept there is not being drawn by
 * anything, so there is nothing to hold back. Holding the control card away
 * from it would mean a design built on the shelf loses its control the moment
 * it is put on a device that draws one, which is the opposite of what a shelf
 * is for. A real device falls through to the version check. */
export function ownerSupportsControls(
  owner: DeviceOwnerLike | null | undefined,
  minimum: string | null = MIN_VERSION_FOR_CONTROL_CENTER,
): boolean {
  if (isLibraryOwner(owner)) return true;
  return deviceSupportsControls(gateVersion(owner), minimum);
}

/** Which device owns a set of records. Absent on the wire means a watch:
 * every owner was one before phones could own records. Null on an orphan,
 * which has no registered device left to ask. `library` is the odd one: it is
 * not a device at all, it is the home's shelf for designs that are on no
 * device yet (see `LIBRARY_OWNER_ID`). */
export type DeviceKind = "watch" | "iphone" | "library";

/** The one owner id that is not a device. Matches `LIBRARY_OWNER_ID` in the
 * integration's const.py, which is where the reserved word is decided. */
export const LIBRARY_OWNER_ID = "library";

/** The part of an owner row these helpers read. Structural on purpose, so
 * the pure modules never have to import the websocket types. */
export interface DeviceOwnerLike {
  app_version?: string | null;
  device_kind?: DeviceKind | null;
  phone_pages?: boolean | null;
  /** What the device runs (`device-platform.ts`). Absent on an Apple app's
   * row from an older integration, which reads as the kind's Apple one. */
  platform?: string | null;
  /** `ipad` on an iPad (`page-kind.ts`). */
  form?: string | null;
  /** The owner's id. Read only to recognise the Library, which an older
   * integration's reply would name without knowing the kind. */
  owner_watch_id?: string;
}

/** Whether this owner is the home's Library rather than a device.
 *
 * Either half proves it. The kind is what a current integration sends, and
 * the id is the reserved word itself, which is true whatever the reply says
 * about the kind. */
export function isLibraryOwner(owner: DeviceOwnerLike | null | undefined): boolean {
  return owner?.device_kind === "library" || owner?.owner_watch_id === LIBRARY_OWNER_ID;
}

/** A device kind with the wire's two absences resolved: no field and null
 * both read as a watch, because that is what every owner used to be. The
 * Library is recognised by either half of `isLibraryOwner`, so a reply that
 * names the id without the kind still reads as the shelf. */
export function deviceKindOf(owner: DeviceOwnerLike | null | undefined): DeviceKind {
  if (isLibraryOwner(owner)) return "library";
  return owner?.device_kind === "iphone" ? "iphone" : "watch";
}

/** First iPhone app version with pages of its own, for the words only: the
 * panel tells a phone that has them by `phone_pages`, not by version
 * (`phoneShowsPages`). The 3.2 release. */
export const MIN_IPHONE_VERSION_FOR_PAGES = "3.2.0";

/** Whether the panel offers this owner for pages as an iPhone: an iPhone
 * whose app has polled Home Assistant as itself, which only an app with phone
 * pages does. An iPhone on an older app has no pages to show, so it is left
 * out until it updates. */
export function phoneShowsPages(owner: DeviceOwnerLike | null | undefined): boolean {
  return deviceKindOf(owner) === "iphone" && owner?.phone_pages === true;
}

/** Whether this owner is an iPad: it runs the iPhone app and says so by its
 * `form`. */
export function isPadOwner(owner: DeviceOwnerLike | null | undefined): boolean {
  return deviceKindOf(owner) === "iphone" && owner?.form === "ipad";
}

/** The word for the device in copy the owner reads. The Library is a place
 * rather than a device, so it is named as one, the way the picker names it
 * (`UNASSIGNED_LIST` in pickerRows.ts, which this file cannot import).
 * "Library" is the store's word and appears nowhere on screen, so a sentence
 * built on it ("Save. The library picks it up.") named a place nobody could
 * find. */
export function deviceNoun(owner: DeviceOwnerLike | null | undefined): string {
  const kind = deviceKindOf(owner);
  if (kind === "library") return "Not on a device list";
  return isPadOwner(owner) ? "iPad" : platformNoun(platformOf(owner));
}

export type Version = [number, number, number];

/** The first three integers of a version string. "2.8" reads as 2.8.0, a
 * beta or build suffix ("2.8.0b3", "2.8.0 (12)", "2.8.0-beta.1") counts as its
 * version. Anything with no leading `major.minor` is undefined, which callers
 * treat as old. */
export function parseVersion(s: string | null | undefined): Version | undefined {
  if (typeof s !== "string") return undefined;
  const m = /^\s*v?(\d+)\.(\d+)(?:\.(\d+))?/.exec(s);
  if (!m) return undefined;
  return [Number(m[1]), Number(m[2]), Number(m[3] ?? 0)];
}

export function compareVersions(a: Version, b: Version): number {
  for (let i = 0; i < 3; i++) {
    if (a[i]! !== b[i]!) return a[i]! < b[i]! ? -1 : 1;
  }
  return 0;
}

/** Whether a watch reporting `appVersion` can use the panel. Unknown or
 * unparseable reads as no. */
export function watchSupportsShapes(appVersion: string | null | undefined, minimum = MIN_WATCH_VERSION_FOR_SHAPES): boolean {
  const have = parseVersion(appVersion);
  const need = parseVersion(minimum);
  if (!have || !need) return false;
  return compareVersions(have, need) >= 0;
}

/** The one line under a control whose setting this watch is too old to draw,
 * or undefined for no line: when there is no minimum yet, when the watch is
 * new enough, and when its version is unknown (a guess would nag every watch
 * that has not reported). The setting still saves either way. */
export function watchVersionNote(
  appVersion: string | null | undefined,
  minimum: string | null = MIN_WATCH_VERSION_FOR_CHART_LOOKS,
  device: "watch" | "iPhone" = "watch",
): string | undefined {
  if (minimum === null) return undefined;
  const have = parseVersion(appVersion);
  const need = parseVersion(minimum);
  if (!have || !need || compareVersions(have, need) >= 0) return undefined;
  const named = need[2] === 0 ? `${need[0]}.${need[1]}` : need.join(".");
  return `Needs HouseLit ${named} or later on your ${device}.`;
}

/** First app version that honours a tap layer's "Ask before running"
 * (`confirm`). An older app has no such key on its tap and runs the action on
 * the first tap, so the option carries the `watchVersionNote` line. */
export const MIN_VERSION_FOR_TAP_CONFIRM = "3.2.0";

/** First app version whose iPhone moves a watch's setup (pages, menus,
 * settings and the rest) into Home Assistant, the one time it opens. Below
 * it nothing will ever move, so the panel names the update rather than
 * telling the person to open the app.
 *
 * The move shipped in the 3.1.0 TestFlight builds (app repo fc734f08,
 * 2026-10-08), and 3.1 never reached the App Store: the gate is 3.1.0 so a
 * tester still on one is not told to update, while the words name the first
 * release anyone can install (`SETUP_MOVE_PUBLIC_VERSION`), as the 2.8.0
 * gates name 3.0. */
export const MIN_VERSION_FOR_SETUP_MOVE = "3.1.0";

/** The first App Store release with the setup move, as the words name it. */
export const SETUP_MOVE_PUBLIC_VERSION = "3.2.0";

/** Whether a device reporting `appVersion` is too old for the setup move.
 * Unknown or unparseable reads as no, as `watchVersionNote` does: a guess
 * would tell a device that has not reported to update. */
export function setupMoveNeedsUpdate(
  appVersion: string | null | undefined,
  minimum: string = MIN_VERSION_FOR_SETUP_MOVE,
): boolean {
  const have = parseVersion(appVersion);
  const need = parseVersion(minimum);
  if (!have || !need) return false;
  return compareVersions(have, need) < 0;
}

/** The first version anyone outside TestFlight can install. The per-shape
 * release was 2.8.0 during the beta and was renamed 3.0 before it shipped, so
 * the gates above stay at 2.8.0 (testers on a 2.8.0 build keep working) while
 * the words people read name 3.0. */
export const FIRST_PUBLIC_VERSION = "3.0.0";

/** A minimum as the update messages name it: never below the first public
 * version, since nobody can install a version that only testers had, and
 * without a trailing ".0" patch. */
export function versionForCopy(minimum: string): string {
  const need = parseVersion(minimum);
  if (!need) return minimum;
  const first = parseVersion(FIRST_PUBLIC_VERSION)!;
  const shown = compareVersions(need, first) < 0 ? first : need;
  return shown[2] === 0 ? `${shown[0]}.${shown[1]}` : shown.join(".");
}

/** The lead line of the whole-panel gate, worded for what the watch reported.
 * The steps that follow it live in the panel's gate screen. */
export function updateWatchMessage(appVersion: string | null | undefined, minimum = MIN_WATCH_VERSION_FOR_SHAPES): string {
  const have = parseVersion(appVersion);
  const reported = have
    ? `This watch runs HouseLit ${appVersion}.`
    : "This watch has not reported its HouseLit version yet.";
  return `${reported} The editor needs ${versionForCopy(minimum)} or later. Update HouseLit on your iPhone; the watch app updates with it.`;
}

/** The same lead line for a phone owner. Its own sentence rather than a
 * substitution, because what the phone is missing is the widget extension,
 * not a watch app. Both places that extension draws are named, since the gate
 * release brings the Lock Screen and the Home Screen at once. */
export function updateIPhoneMessage(appVersion: string | null | undefined, minimum = MIN_IPHONE_VERSION_FOR_LOCK_SCREEN): string {
  const have = parseVersion(appVersion);
  const reported = have
    ? `This iPhone runs HouseLit ${appVersion}.`
    : "This iPhone has not reported its HouseLit version yet.";
  return `${reported} Lock Screen and Home Screen complications need ${versionForCopy(minimum)} or later. Update HouseLit on your iPhone.`;
}

/** Whether the panel opens for this owner, whichever device it is. A watch
 * needs the per-shape release, a phone needs the lock screen release.
 *
 * The Library opens for everyone. The gate is about what a device can draw,
 * and the Library draws nothing: it is a place to keep a design, so it holds
 * every shape and nothing on it is waiting on an App Store release. A home
 * whose only watch is too old can still build there and place it later. */
export function deviceSupportsShapes(owner: DeviceOwnerLike | null | undefined): boolean {
  const kind = deviceKindOf(owner);
  if (kind === "library") return true;
  return kind === "iphone"
    ? watchSupportsShapes(gateVersion(owner), MIN_IPHONE_VERSION_FOR_LOCK_SCREEN)
    : watchSupportsShapes(gateVersion(owner));
}

/** The gate's lead line for whichever device the owner is, and nothing at all
 * for the Library: there is no app behind it to update. */
export function updateDeviceMessage(owner: DeviceOwnerLike | null | undefined): string {
  const kind = deviceKindOf(owner);
  if (kind === "library") return "";
  return kind === "iphone"
    ? updateIPhoneMessage(gateVersion(owner))
    : updateWatchMessage(gateVersion(owner));
}
