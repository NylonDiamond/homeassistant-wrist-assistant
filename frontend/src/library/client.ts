// The library's commands, typed: one of every page, status page and menu in
// the home, and each device's picks of them.
//
// Every page, status page and menu lives once in the library, and a device
// picks from it: which pages and status pages, in what order, which are
// hidden there, and one Anywhere menu and one Entity quick menu. Home
// Assistant still writes one `pages`, `status_pages` and `menus` record per
// device from the library and that device's picks, so the editors keep
// saving a device's record as before, and those saves are mapped back to the
// library. These commands are the rest: the summary the Pages, Status pages
// and Menus tabs draw from, a tick on a device, a new menu, a menu's copy,
// name and delete, and a delete from the library.
//
// The keys are the server's exactly (`watch_config_ws.py`): an item is named
// by `item_id`, never `id`, which is the message number. Home Assistant
// rejects an unknown key with `invalid_format`. An integration older than the
// library answers every one with `unknown_command`.
// Plan: app repo docs/one_library_plan_2026-10.md.

import type { HassLike, WatchConfigLinkFailure, WatchConfigTemplateBudget } from "../ha-api.js";
import type { PageKind } from "../page-kind.js";
import { watchCommandError } from "../watch-pages/save-note.js";
import { AWAITING_MOVE_TEXT } from "../watch-settings.js";
import { knowsIpad } from "../page-kind.js";

const LIB = "wrist_assistant/library";

/** What the library holds. */
export type LibraryKind = "pages" | "status_pages" | "menus";

/** The kinds a device ticks on and off: pages and status pages. */
export type LibraryListKind = "pages" | "status_pages";

/** A menu's kind, which is also the unit of the device it fills: the
 * Anywhere menu (with the page switcher) or the Entity quick menu. */
export type MenuUnit = "anywhere" | "entity";

export const MENU_UNITS: readonly MenuUnit[] = ["anywhere", "entity"];

/** The keys of a menus document each unit's menu is made of, as the
 * server's `MENU_UNITS` names them: a menu's `sections` hold exactly these. */
export const MENU_UNIT_SECTIONS: Readonly<Record<MenuUnit, readonly string[]>> = {
  anywhere: ["quickAction", "pageSwitcher"],
  entity: ["entityRadial"],
};

/** The kind of device a page is for (`page-kind.ts`): an Android phone is
 * `iphone`, a Wear OS watch `watch`, and an iPad has pages of its own. */
export type DeviceKind = PageKind;

/** A stored object, parsed JSON nothing has checked. */
export type LibraryObject = Record<string, unknown>;

/** One page or status page in the summary: the item as the library holds
 * it (a page never carries `isHidden` here), and the devices
 * that pick it, sorted. An item no device picks has no owners, and only an
 * administrator hears of it. */
export interface LibraryItemEntry {
  item: LibraryObject;
  owners: string[];
  /** The item's own revision, bumped on every change to its content.
   * Absent from an integration older than library editing. */
  revision?: number;
  /** Pages: the kind of device the page is for. Absent from an integration
   * whose pages were still for both. */
  device_kind?: DeviceKind;
  /** Pages: the id a device, a menu, a link and a complication know the page
   * by. The library's own key is another where a watch's page and an
   * iPhone's page have one id. */
  page_id?: string;
}

/** One menu in the summary. `sections` holds `quickAction` and
 * `pageSwitcher` for an Anywhere menu, `entityRadial` for an Entity quick
 * menu, each only when the menu has it. */
export interface LibraryMenuEntry {
  name: string;
  kind: MenuUnit;
  sections: LibraryObject;
  owners: string[];
  /** As `LibraryItemEntry.revision`; a rename bumps it too. */
  revision?: number;
}

/** One of a device's page picks: a library page (with `isHidden` when it is
 * hidden there), or a system page, which is the device's own and never a
 * library item, carried whole. */
export type LibraryPagePick = { id: string; isHidden?: boolean; page?: undefined } | { id: string; page: LibraryObject; isHidden?: undefined };

/** One of a device's status page picks. */
export interface LibraryStatusPick {
  id: string;
  isHidden?: boolean;
}

/** One device's picks. A kind's key is absent when the device holds no
 * record of that kind. */
export interface LibraryOwnerPicks {
  pages?: LibraryPagePick[];
  status_pages?: LibraryStatusPick[];
  menus?: Partial<Record<MenuUnit, string>>;
}

/** `library/summary`: every item with the devices that pick it, and every
 * device's picks. Anyone but an administrator hears only of the devices
 * they may manage, and of the items those devices pick. A device whose
 * stored file could not be read is left out. */
export interface LibrarySummary {
  pages: Record<string, LibraryItemEntry>;
  status_pages: Record<string, LibraryItemEntry>;
  menus: Record<string, LibraryMenuEntry>;
  picks: Record<string, LibraryOwnerPicks>;
}

/** Every record a library write changed: by device, then kind, the record's
 * revision now. Other devices' records are named too where an item they
 * share came or went. */
export type LibraryRevisions = Record<string, Record<string, number>>;

export interface LibraryPickReply {
  revisions: LibraryRevisions;
}

export interface LibraryMenuCopyReply {
  /** The new menu's id. */
  id: string;
  revisions: LibraryRevisions;
}

/** What `library/menus/create` answers: the new menu's id, and no record
 * changed (no device uses it yet), so `revisions` is empty. */
export type LibraryMenuCreateReply = LibraryMenuCopyReply;

export interface LibraryDeleteReply {
  revisions: LibraryRevisions;
  /** The devices whose record could not take the delete. */
  link_failures: WatchConfigLinkFailure[];
}

/** Every item and every device's picks, in one read. Refusals: `unavailable`
 * (the integration is not up, or the library file could not be read), and
 * `unknown_command` from an integration older than the library. */
export async function fetchLibrarySummary(hass: HassLike) {
  return hass.connection.sendMessagePromise<LibrarySummary>({ type: `${LIB}/summary` });
}

/** Tick a page or status page on a device (`on` true) or untick it. Ticked
 * on, it goes at the end of the device's order, visible, and a page brings
 * the status pages its tiles open. Ticked off, the device no longer has it;
 * the item stays in the library. Refusals: `invalid`, `unknown_device`,
 * `not_for_iphone`, `not_found` (no such item), `no_record`,
 * `awaiting_move`, `wrong_kind` (a watch's page on an iPhone, or the other
 * way round), and `unauthorized` (a device the caller may not manage,
 * or, putting one on, an item none of the caller's devices has, for anyone
 * but an administrator). */
export async function pickLibraryItem(hass: HassLike, ownerId: string, kind: LibraryListKind, itemId: string, on: boolean) {
  return hass.connection.sendMessagePromise<LibraryPickReply>({ type: `${LIB}/pick`, owner_id: ownerId, kind, item_id: itemId, on });
}

/** Make `menuId` the menu a device uses for `unit` from now on. A device
 * with no menus record starts from a device that uses the menu, keeping a
 * copy of that device's other menu as its own. When no device with menus
 * uses it (a menu just made with New menu), it starts from `start`, a whole
 * menus document (the app's defaults), whose other menu becomes a new menu
 * of the device's own; with no `start` that is refused `no_record`. Home
 * Assistant reads `start` only then. Other refusals as `pickLibraryItem`,
 * and `invalid` for a menu of the other kind or a bad `start`. */
export async function pickLibraryMenu(hass: HassLike, ownerId: string, unit: MenuUnit, menuId: string, start?: LibraryObject) {
  return hass.connection.sendMessagePromise<LibraryPickReply>({
    type: `${LIB}/pick`, owner_id: ownerId, kind: "menus", unit, item_id: menuId, ...(start === undefined ? {} : { start }),
  });
}

/** Untick `menuId` on a device: it goes back to the standard menu of
 * `unit`, the library menu made of `defaults` (the app's defaults, a whole
 * menus document), which Home Assistant makes the first time and shares.
 * A device that does not use `menuId` for `unit` changes nothing. */
export async function unpickLibraryMenu(hass: HassLike, ownerId: string, unit: MenuUnit, menuId: string, defaults: LibraryObject) {
  return hass.connection.sendMessagePromise<LibraryPickReply>({
    type: `${LIB}/pick`, owner_id: ownerId, kind: "menus", unit, item_id: menuId, on: false, start: defaults,
  });
}

/** "Make a copy for this watch": a new library menu named `name` with the
 * slots of the menu the device uses for `unit`, which the device then uses
 * in its place. Refusals: `invalid` (an empty name, an unknown unit),
 * `unknown_device`, `not_found` (the device uses no menu for the unit),
 * `unauthorized`. */
export async function copyLibraryMenu(hass: HassLike, ownerId: string, unit: MenuUnit, name: string) {
  return hass.connection.sendMessagePromise<LibraryMenuCopyReply>({ type: `${LIB}/menus/copy`, owner_id: ownerId, unit, name });
}

/** New menu: a library menu named `name` that no device uses yet, made of
 * `sections`, which hold exactly the unit's keys (`MENU_UNIT_SECTIONS`) as a
 * menus document holds them. A tick then puts it on a device. Administrators
 * only, unless `on` names a device the caller manages: then it is that
 * device's first menu of the unit, with `on.start` as its menus record when it
 * holds none. Refusals: `invalid` (an empty name, an unknown unit, sections of
 * the wrong shape), `unauthorized`, `in_use` (the device already uses a menu
 * of the unit), and `unknown_command` from an integration older than it. */
export async function createLibraryMenu(hass: HassLike, unit: MenuUnit, name: string, sections: LibraryObject, on?: { ownerId: string; start?: LibraryObject }) {
  return hass.connection.sendMessagePromise<LibraryMenuCreateReply>({
    type: `${LIB}/menus/create`, unit, name, sections,
    ...(on === undefined ? {} : { owner_id: on.ownerId }),
    ...(on?.start === undefined ? {} : { start: on.start }),
  });
}

/** Rename a library menu. No device's record holds a menu's name, so no
 * record changes and no `watch_config/subscribe` event follows: read the
 * summary again after it. Refusals: `not_found`, `invalid` (an empty
 * name), `unauthorized` (a menu used by a device the caller may not
 * manage, or used by none, for anyone but an administrator). */
export async function renameLibraryMenu(hass: HassLike, menuId: string, name: string) {
  return hass.connection.sendMessagePromise<Record<string, never>>({ type: `${LIB}/menus/rename`, item_id: menuId, name });
}

/** Delete a menu no device uses. Refusals: `in_use`, `not_found`,
 * `unauthorized`. */
export async function deleteLibraryMenu(hass: HassLike, menuId: string) {
  return hass.connection.sendMessagePromise<LibraryDeleteReply>({ type: `${LIB}/menus/delete`, item_id: menuId });
}

/** Take a device back to no menus: the Undo of its first menu pick.
 * `revision` is its menus record's as that pick left it. Refusals: `stale`
 * (the record moved on since), `unknown_device`, `not_for_iphone`,
 * `unauthorized`. */
export async function clearLibraryMenus(hass: HassLike, ownerId: string, revision: number) {
  return hass.connection.sendMessagePromise<LibraryPickReply>({ type: `${LIB}/menus/clear`, owner_id: ownerId, revision });
}

/** Delete a page, status page or menu from the library. A page or status
 * page goes from every device that has it, with every menu slot and tile
 * that opened it, everywhere; complication taps that opened it are not
 * touched (they are the complications' own store). A menu is refused
 * `in_use` while any device uses it. Other refusals: `invalid`,
 * `not_found`, `unauthorized`. */
export async function deleteLibraryItem(hass: HassLike, kind: LibraryKind, itemId: string) {
  return hass.connection.sendMessagePromise<LibraryDeleteReply>({ type: `${LIB}/delete`, kind, item_id: itemId });
}

/** `library/item`: one item as a whole document of its kind, in the shape a
 * device's record of that kind has, so the editors read it as they read a
 * record. A page or status page document holds that one page; a menus
 * document holds the menu's sections, the other unit's sections blank.
 * `revision` is the item's own (it starts at 1). A menu also has `name`. */
export interface LibraryItemReply {
  document: LibraryObject;
  revision: number;
  name?: string;
  /** Pages: as in `LibraryItemEntry`. */
  device_kind?: DeviceKind;
  page_id?: string;
  /** False when the caller may read it and not save it: somebody else has it
   * too, and the caller is no administrator. Else not there. */
  editable?: boolean;
}

/** What `library/item/save` answers: the item's revision now. */
export interface LibraryItemSaveReply {
  revision: number;
  /** On a page's save, the templates that page alone asks for (`scope`
   * "page"). Absent from integrations older than tile layers. */
  template_budget?: WatchConfigTemplateBudget;
}

/** Read one item for its editor's library mode. Refusals: `not_found`,
 * `invalid` (an unknown kind), `unauthorized` (an item none of the caller's
 * devices picks, for anyone but an administrator), `unavailable`. */
export async function fetchLibraryItem(hass: HassLike, kind: LibraryKind, itemId: string) {
  return hass.connection.sendMessagePromise<LibraryItemReply>({ type: `${LIB}/item`, kind, item_id: itemId });
}

/** Save one item edited in the library: `document` is a whole document of
 * the kind holding only this item (for a menu, its unit's sections; the
 * other unit's are ignored). Every device that picks it is written again.
 * Refusals: `conflict` (the item moved past `baseRevision`; the message
 * says "stored revision is N", as a record save's does), `invalid` (a bad
 * document, another item's id in it), `not_found`, `unauthorized`.
 * `knows_kinds` tells Home Assistant this panel knows a page is for one kind
 * of device, and `knows_styles` that it reads a page's `styles` and a tile's
 * `own`; the save of a page from an older panel, a tab open since before,
 * is refused instead of losing what that panel never saw. The same for an
 * iPad's page (`knowsIpad`). */
export async function saveLibraryItem(hass: HassLike, kind: LibraryKind, itemId: string, baseRevision: number, document: LibraryObject) {
  return hass.connection.sendMessagePromise<LibraryItemSaveReply>({
    type: `${LIB}/item/save`, kind, item_id: itemId, base_revision: baseRevision, document, knows_kinds: true, knows_styles: true,
    ...(kind === "pages" ? knowsIpad() : {}),
  });
}

/** What `library/item/create` answers: the new page's id and its revision,
 * which is 1. */
export interface LibraryItemCreateReply {
  id: string;
  revision: number;
}

/** New page, or New status page: a page in the library that no device has
 * yet. A page is for one kind of device, `deviceKind`. `document` is a whole
 * document of the kind holding the one new page, as `library/item` would give
 * it back. No record is written, so no
 * `watch_config/subscribe` event follows: read the summary again after it.
 * Administrators only. Refusals: `invalid` (a menu, another shape, other
 * than one page, a page with no kind, an id the library holds),
 * `unauthorized`, and `unknown_command` from an integration older than it. */
export async function createLibraryItem(hass: HassLike, kind: LibraryListKind, document: LibraryObject, deviceKind?: DeviceKind) {
  return hass.connection.sendMessagePromise<LibraryItemCreateReply>({
    type: `${LIB}/item/create`, kind, document, ...(deviceKind === undefined ? {} : { device_kind: deviceKind }),
  });
}

/** What `library/copy_to_kind` answers: the new page's library id, the id
 * devices know it by, its revision, and each tile the other kind of device
 * cannot draw, left out of the copy. */
export interface LibraryCopyToKindReply {
  id: string;
  page_id: string;
  revision: number;
  left_out: { name: string; reason: string }[];
}

/** What a copy for another kind of device can be told. */
export interface CopyToKindOptions {
  name?: string;
  ownerIds?: readonly string[];
  withItemIds?: readonly string[];
}

/** Copy to my watch, to my iPhone or to my iPad: a new page for the other kind of
 * device, made once from `itemId`; neither page follows the other after
 * that. It goes on `ownerIds`, devices of that kind, or on none yet. `name`
 * names it; without it the copy keeps the page's name. `withItemIds`, one or
 * two more pages, stand beside it on an iPad page, each with its name over it. Refusals: `invalid`,
 * `wrong_kind`, `not_found`, `unknown_device`, `unauthorized`. */
export async function copyLibraryPageToKind(hass: HassLike, itemId: string, deviceKind: DeviceKind, options: CopyToKindOptions = {}) {
  return hass.connection.sendMessagePromise<LibraryCopyToKindReply>({
    type: `${LIB}/copy_to_kind`, item_id: itemId, device_kind: deviceKind,
    ...(options.name === undefined ? {} : { name: options.name }),
    ...(options.ownerIds === undefined ? {} : { owner_ids: [...options.ownerIds] }),
    ...(options.withItemIds === undefined || options.withItemIds.length === 0 ? {} : { with_item_ids: [...options.withItemIds] }),
  });
}

/** How a page was before somebody changed it: until when, in seconds, and the
 * device that changed it, null for the panel. */
export interface LibraryPageVersion {
  id: string;
  until: number;
  by: string | null;
}

/** What Home Assistant's owners reply lists when it keeps earlier versions of
 * the library's pages. */
const PAGE_VERSIONS_CAPABILITY = "page_versions";
let pageVersionsHere = false;

/** Note what an owners reply says. Called with each of them. */
export function notePageVersions(capabilities: readonly string[] | undefined): void {
  pageVersionsHere = capabilities?.includes(PAGE_VERSIONS_CAPABILITY) ?? false;
}

/** Whether this Home Assistant keeps earlier versions of a page. */
export function keepsPageVersions(): boolean {
  return pageVersionsHere;
}

/** A page's earlier versions, the newest first, less the page as it is now. */
export async function fetchPageVersions(hass: HassLike, itemId: string) {
  return hass.connection.sendMessagePromise<{ versions: LibraryPageVersion[] }>({ type: `${LIB}/page/versions`, item_id: itemId });
}

/** One of them, whole. Refused `not_found` once it is not kept any more. */
export async function fetchPageVersion(hass: HassLike, itemId: string, versionId: string) {
  return hass.connection.sendMessagePromise<{ page: LibraryObject }>({ type: `${LIB}/page/version`, item_id: itemId, version_id: versionId });
}

/** What going back answers: the page as it is now, and the version that takes
 * it back again, null when nothing changed. */
export interface LibraryRestoreReply {
  revision: number;
  page: LibraryObject;
  undo: string | null;
  template_budget?: WatchConfigTemplateBudget | null;
}

/** Make a page what it was in one of its versions, on every device that has
 * it. Refusals: `not_found`, `unauthorized` (a page somebody else has too). */
export async function restorePageVersion(hass: HassLike, itemId: string, versionId: string) {
  return hass.connection.sendMessagePromise<LibraryRestoreReply>({ type: `${LIB}/page/restore`, item_id: itemId, version_id: versionId, ...knowsIpad() });
}

/** A look the home keeps for itself: a named layout of a tile's parts, the
 * tile key `arrange`. Deleting one changes no tile. */
export interface HomeLook {
  id: string;
  name: string;
  arrange: LibraryObject;
}

export interface HomeLooksReply {
  looks: HomeLook[];
}

/** The home's own looks for a tile, in the order they were made. */
export async function fetchHomeLooks(hass: HassLike) {
  return hass.connection.sendMessagePromise<HomeLooksReply>({ type: `${LIB}/looks` });
}

/** Keep a layout as a look of the home; answers it, and all of them. Without a
 * name Home Assistant calls it "My look 1", and so on. Refusals: `invalid` (a
 * name another look has, one look too many), `unauthorized`. */
export async function saveHomeLook(hass: HassLike, arrange: LibraryObject, name?: string) {
  return hass.connection.sendMessagePromise<HomeLooksReply & { look: HomeLook }>({ type: `${LIB}/looks/save`, arrange, ...(name === undefined ? {} : { name }) });
}

/** Take one of the home's looks away, and get the rest back. Refusals:
 * `not_found`, `unauthorized`. */
export async function deleteHomeLook(hass: HassLike, lookId: string) {
  return hass.connection.sendMessagePromise<HomeLooksReply>({ type: `${LIB}/looks/delete`, look_id: lookId });
}

/** One thing on a device that opened the original page and now opens its
 * copy, in Home Assistant's words: "menu slot Up in Anywhere menu". */
export interface LibraryForkLine {
  owner_id: string;
  what: string;
}

/** What `library/fork_page` answers: the copy's id, what on the devices
 * now opens it, and what stayed on the original (a link on a page another
 * device shares). Integrations without `kept` answer only `rewritten`. */
export interface LibraryForkReply {
  item_id: string;
  rewritten: LibraryForkLine[];
  kept?: LibraryForkLine[];
  revisions?: LibraryRevisions;
}

/** Make a copy: a new library page with the content of `itemId`, which the devices `ownerIds` use in its place from now on, each
 * at the same spot in its order. What opened the original on them (menu
 * slots, page links, rooms, complications) opens the copy; a menu shared
 * with another device is copied for them. The original keeps its id and
 * stays on every other device. `name` names the copy; without it the copy
 * keeps the original's name. Refusals: `invalid` (no devices, a device that
 * does not use the page, an empty name), `unknown_device`, `not_found`,
 * `unauthorized`, and `unknown_command` from an integration older than it. */
export async function forkLibraryPage(hass: HassLike, itemId: string, ownerIds: readonly string[], name?: string) {
  return hass.connection.sendMessagePromise<LibraryForkReply>({
    type: `${LIB}/fork_page`, item_id: itemId, owner_ids: [...ownerIds], ...(name === undefined ? {} : { name }),
  });
}

/** What Make a copy says on an integration older than it. */
export const FORK_UNSUPPORTED_TEXT = "This version of the integration cannot make a copy yet. Update it first.";

/** What a copy for the other kind of device says on an integration older
 * than pages for one kind. */
export const COPY_TO_KIND_UNSUPPORTED_TEXT = "This version of the integration cannot copy a page to the other kind of device yet. Update it first.";

/** What the tabs say on an integration older than the library. */
export const LIBRARY_UNSUPPORTED_TEXT = "This version of the integration has no library yet. Update it first.";

/** A library refusal in plain words. */
export function libraryErrorText(err: unknown): string {
  const { code, message } = watchCommandError(err);
  switch (code) {
    case "unknown_command": return LIBRARY_UNSUPPORTED_TEXT;
    case "unknown_device": return "That device is not paired with this Home Assistant any more.";
    case "not_found": return "That is not in the library any more.";
    case "wrong_kind": return "That page is for the other kind of device. Copy it to that device instead.";
    case "in_use": return "A device still uses this menu. Pick another menu for it first.";
    case "conflict": return "Someone else changed this in the meantime. It was read again.";
    case "no_record": return "No device uses this menu yet, so it cannot start this device's menus.";
    case "awaiting_move": return AWAITING_MOVE_TEXT;
    case "unauthorized": return "Your Home Assistant user is not allowed to change that device.";
    case "unavailable": return "Home Assistant could not read the library. Try again in a moment.";
    default: return message;
  }
}

/** The refusal's code alone, when it has one. */
export function libraryErrorCode(err: unknown): string | undefined {
  return watchCommandError(err).code;
}
