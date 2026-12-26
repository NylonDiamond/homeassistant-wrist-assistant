// New page on the Pages tab: one sheet. A name, a chip per device (ticked as
// the last new page was), and where it starts: Empty (the default), From a
// room, Music, From a page, or the home's map (an ALPHA, as before). From a room
// lists a Home Assistant area's entities with a tick each: the controls a
// page is for tapping (lights, switches and plugs, fans, covers, locks,
// climate, media players, scenes, scripts) start ticked, and everything else
// sits under "More in this room", unticked, so a room with thirty sensors
// still makes a short page. Home Assistant lays them out: lights as sliders,
// shades with up and down, what plays (`ready-page.ts`). Music does the same
// with the speakers ticked. Under the starts are the ready-made pages of live
// tiles (`ready-pages.ts`), each with a picture of what this home gets. From a
// page copies a page's tiles and both its
// screens under new ids.
//
// The page is made in the library (`library/item/create`), then put on each
// ticked device, then opened in the editor. The tab holds the form and draws
// the sheet from its own render, as it drew the New dialog; the sheet keeps
// that dialog's look (`newItemDialogStyles`): numbered steps, and the
// starts as its kind cards.
// Spec: integration repo docs/ux-review-2026-10-31/pages-design-v4.md,
// "Pages list", New page and From a room.

import { type TemplateResult, css, html, nothing } from "lit";
import { live } from "lit/directives/live.js";
import type { HassLike } from "../ha-api.js";
import { betaPill } from "../editors.js";
import { homeMapEntityAreaId } from "../home-map/devices-model.js";
import type { DeviceKind } from "../library/client.js";
import { type LibraryItem, sameId } from "../library/model.js";
import type { IconProvider } from "../renderer.js";
import { type UiIconName, uiIcon } from "../ui-icons.js";
import { leftOutLines } from "./copy-to-kind.js";
import { COLUMNS_KEY, PAD_COLUMNS, PAD_LOOK, atStart, holdsKind, homePageKinds, isPad, kindIcon, ownPageKind, pageKindFor } from "../page-kind.js";
import { type LinkDevice, hasBothKinds, joinWords, kindWord } from "./devices.js";
import { newWatchPage, watchPageCopy } from "./edit.js";
import { newMapWatchPage } from "./map-page.js";
import { ROOM_CONTROL_DOMAINS, roomShows } from "./add-tile-rooms.js";
import { entityChip, tileChipStyles } from "./tile-chip.js";
import { AUTO_PAGE_WORDS, convertToSmartPage } from "./smart-model.js";
import { type WatchPage, type WatchPagesDocument, pageAsKind, tileKind, tileKindLabel } from "./model.js";
import type { WatchPagesNote } from "./save-note.js";
import { type ReadyLivePage, type ReadyPageAsk, type ReadySpeaker, dressReadyPage } from "./ready-page.js";
import { copyOffLines, deviceDrawsLive, liveRefusal, readyAsk, readyPagesStyles, renderReadyPages } from "./ready-pages.js";
import type { WatchHassView } from "./tile-new.js";
import { generalCopy } from "../device-platform.js";
import { type MissingEntity, missingEntities, pageForShare, pageFromShare, pageShareFacts, pageShareFactsText, parsePageShare } from "./page-share.js";

/** Where a new page starts. */
export type NewPageStart = "empty" | "room" | "music" | "page" | "auto" | "map" | "shared" | "ready";

/** What a new page is for. `both` is one of every kind the home has: an iPhone
 * page and a watch page, and an iPad page where there is an iPad. */
export type NewPageFor = DeviceKind | "both";

/** What the sheet holds while it is open. The tab owns it. */
export interface NewPageForm {
  name: string;
  busy: boolean;
  note?: WatchPagesNote;
  /** What it is for, in a home with watches and iPhones: one kind, or both,
   * which makes two pages. Without it the ticked devices say. */
  forKind?: NewPageFor;
  /** For more than one kind: those whose page is made already, when a later
   * one was refused. The next press makes the rest. */
  made?: readonly DeviceKind[];
  /** The devices ticked to show it. Those of a kind it is not for are kept,
   * for a change of `forKind`, and are not drawn or used. */
  owners: readonly string[];
  /** The line beside them that says why those are ticked. None when nothing
   * true needs saying. */
  ticksHint?: string;
  start: NewPageStart;
  /** From a room: the Home Assistant area. */
  areaId?: string;
  /** From a room: the entities ticked, or undefined while none was clicked,
   * which is the room's controls. */
  picked?: readonly string[];
  /** Music: the home's speakers, once Home Assistant said which. */
  speakers?: readonly ReadySpeaker[];
  /** Music: the speakers ticked, or undefined while none was clicked, which
   * is all of them, up to `MUSIC_SPEAKERS_MAX`. */
  pickedSpeakers?: readonly string[];
  /** A ready-made page of live tiles: its kind (`ReadyLivePage`). */
  ready?: string;
  /** What was picked where a ready-made page asks (which TV), by its kind. */
  readyPicks?: Readonly<Record<string, string>>;
  /** From a page: the library page it copies. */
  fromPage?: string;
  /** Paste a page: the text pasted (`page-share.ts`). */
  shared?: string;
  /** Paste a page: each missing entity to the one picked here, "" to leave
   * it. */
  sharedPicks?: Readonly<Record<string, string>>;
  /** The ticks and their hint from before Paste a page cleared them, put
   * back when another start is picked. */
  ticksBeforePaste?: { owners: readonly string[]; hint?: string };
}

/** A start picked. Paste a page starts on no device, since a page from
 * someone else is tried before it goes on a watch; leaving it puts the
 * ticks back as they were. */
export function startNewPage(form: NewPageForm, start: NewPageStart): NewPageForm {
  if (start === form.start) return form;
  const { ticksBeforePaste, ticksHint, ...had } = form;
  // Only an iPhone and an iPad draw the map as a page.
  const rest = start === "map" && had.forKind !== undefined && had.forKind !== "ipad" ? { ...had, forKind: "iphone" as const } : had;
  if (start === "shared") {
    return { ...rest, start, owners: [], ticksBeforePaste: { owners: form.owners, ...(ticksHint === undefined ? {} : { hint: ticksHint }) } };
  }
  if (form.start === "shared" && ticksBeforePaste !== undefined && form.owners.length === 0) {
    return { ...rest, start, owners: ticksBeforePaste.owners, ...(ticksBeforePaste.hint === undefined ? {} : { ticksHint: ticksBeforePaste.hint }) };
  }
  return { ...rest, start, ...(ticksHint === undefined ? {} : { ticksHint }) };
}

/** The form for another kind of device. A map page is an iPhone's or an
 * iPad's, so any other choice goes back to Empty. */
export function newPageFor(form: NewPageForm, forKind: NewPageFor): NewPageForm {
  const { note: _note, made: _made, ...rest } = form;
  return { ...rest, forKind, ...(form.start === "map" && forKind !== "iphone" && forKind !== "ipad" ? { start: "empty" as const } : {}) };
}

/** The selector the tab opens the sheet by (`openNewPageSheet`). */
export const NEW_PAGE_SHEET = "dialog.lib-new-page";

/** One entity of a room. */
export interface RoomEntity {
  entityId: string;
  name: string;
}

/** A room's entities: the controls first, then the rest. */
export interface RoomEntities {
  controls: RoomEntity[];
  more: RoomEntity[];
}

/** The rooms a page can start from: the areas that hold an entity Home
 * Assistant shows, by name. */
export function roomAreas(hass: Pick<HassLike, "states" | "entities" | "devices" | "areas"> | undefined): { id: string; name: string }[] {
  const used = new Set<string>();
  for (const entityId of Object.keys(hass?.states ?? {})) {
    if (!roomShows(hass, entityId)) continue;
    const area = homeMapEntityAreaId(hass, entityId);
    if (area !== undefined) used.add(area);
  }
  return Object.entries(hass?.areas ?? {})
    .filter(([id]) => used.has(id))
    .map(([id, a]) => ({ id, name: typeof a?.name === "string" && a.name.trim() !== "" ? a.name.trim() : id }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** A room's entities, each list by name. */
export function roomEntities(hass: Pick<HassLike, "states" | "entities" | "devices"> | undefined, areaId: string | undefined): RoomEntities {
  const out: RoomEntities = { controls: [], more: [] };
  if (areaId === undefined) return out;
  for (const [entityId, entity] of Object.entries(hass?.states ?? {})) {
    if (!roomShows(hass, entityId) || homeMapEntityAreaId(hass, entityId) !== areaId) continue;
    const friendly = entity?.attributes?.friendly_name;
    const name = typeof friendly === "string" && friendly.trim() !== "" ? friendly.trim() : entityId;
    const domain = entityId.slice(0, entityId.indexOf("."));
    (ROOM_CONTROL_DOMAINS.has(domain) ? out.controls : out.more).push({ entityId, name });
  }
  const byName = (a: RoomEntity, b: RoomEntity) => a.name.localeCompare(b.name) || a.entityId.localeCompare(b.entityId);
  out.controls.sort(byName);
  out.more.sort(byName);
  return out;
}

/** The entities a room page is made of, in the order the sheet lists them. */
export function roomPicked(form: Pick<NewPageForm, "picked">, room: RoomEntities): string[] {
  const all = [...room.controls, ...room.more].map((e) => e.entityId);
  if (form.picked === undefined) return room.controls.map((e) => e.entityId);
  return all.filter((id) => form.picked!.includes(id));
}

/** The form after a click on a room's entity. */
export function tickRoomEntity(form: NewPageForm, room: RoomEntities, entityId: string, on: boolean): NewPageForm {
  const now = roomPicked(form, room);
  const picked = on ? [...now.filter((id) => id !== entityId), entityId] : now.filter((id) => id !== entityId);
  const { note: _note, ...rest } = form;
  return { ...rest, picked };
}

/** The most speakers a Music page holds (`ready_page.MAX_SPEAKERS`). */
export const MUSIC_SPEAKERS_MAX = 12;

/** The speakers a Music page is made of, in the order the sheet lists them.
 * Before a click: those that play, else all (`ReadyPages.firstPick`). */
export function musicPicked(form: Pick<NewPageForm, "speakers" | "pickedSpeakers">): string[] {
  const speakers = form.speakers ?? [];
  const all = speakers.map((s) => s.entity_id);
  const playing = speakers.filter((s) => s.on === true).map((s) => s.entity_id);
  const first = playing.length === 0 ? all : playing;
  return (form.pickedSpeakers === undefined ? first : all.filter((id) => form.pickedSpeakers!.includes(id))).slice(0, MUSIC_SPEAKERS_MAX);
}

/** The form after a click on a speaker. */
export function tickSpeaker(form: NewPageForm, entityId: string, on: boolean): NewPageForm {
  const now = musicPicked(form);
  const { note: _note, ...rest } = form;
  return { ...rest, pickedSpeakers: on ? [...now.filter((id) => id !== entityId), entityId] : now.filter((id) => id !== entityId) };
}

// ── the devices, as the last new page ─────────────────────────────────────

/** Where this browser remembers the devices the last new page went on. */
export const NEW_PAGE_DEVICES_KEY = "wa-new-page-devices";

/** The last new page's devices while the panel is open, for a browser with
 * storage off. */
let keptHere: string[] | undefined;

/** The devices the last new page went on, by owner id; undefined before
 * the first. */
export function lastNewPageDevices(storage?: Pick<Storage, "getItem">): string[] | undefined {
  try {
    const raw = (storage ?? globalThis.localStorage)?.getItem(NEW_PAGE_DEVICES_KEY);
    const ids = raw ? (JSON.parse(raw) as unknown) : undefined;
    if (Array.isArray(ids)) return ids.filter((id): id is string => typeof id === "string");
  } catch {
    /* Storage off: what this panel kept. */
  }
  return keptHere === undefined ? undefined : [...keptHere];
}

/** Remember the devices a new page went on. */
export function keepNewPageDevices(ids: readonly string[], storage?: Pick<Storage, "setItem">): void {
  keptHere = [...ids];
  try {
    (storage ?? globalThis.localStorage)?.setItem(NEW_PAGE_DEVICES_KEY, JSON.stringify(ids));
  } catch {
    /* Storage off: kept while the panel is open. */
  }
}

/** For tests: forget the devices kept with storage off. */
export function resetNewPageDevicesForTest(): void {
  keptHere = undefined;
}

/** The devices a new sheet starts ticked: the last new page's that are
 * still here, or with none before it every device that can take a page. */
export function newPageOwners(devices: readonly LinkDevice[], kept: readonly string[] | undefined, locked?: (ownerId: string) => boolean): string[] {
  const free = devices.filter((d) => locked?.(d.ownerId) !== true);
  if (kept === undefined) return free.map((d) => d.ownerId);
  return free.filter((d) => kept.some((k) => sameId(k, d.ownerId))).map((d) => d.ownerId);
}

/** The hint when the ticks did follow the last new page. */
export const NEW_PAGE_LAST_HINT = "Ticked like your last new page.";

/** The hint on What next's form, which ticks the watch just paired. */
export const NEW_PAGE_PAIRED_HINT = "Ticked for the watch you just paired.";

/** The same for a home with watches and iPhones, where a page is for one of
 * them: the last new page's of each kind, and every device of a kind the last
 * one was not for. */
export function newPageOwnersByKind(devices: readonly LinkDevice[], kept: readonly string[] | undefined, locked?: (ownerId: string) => boolean): string[] {
  return (["watch", "iphone", "ipad"] as const).flatMap((kind) => {
    const mine = devices.filter((d) => ownPageKind(d) === kind);
    return newPageOwners(mine, kept?.some((k) => mine.some((d) => sameId(k, d.ownerId))) === true ? kept : undefined, locked);
  });
}

/** A new form: the name, the devices to start ticked and what to say of them,
 * Empty, and the kind of device it is for in a home with both. */
export function newPageForm(name: string, owners: readonly string[], ticksHint?: string, forKind?: NewPageFor): NewPageForm {
  return { name, busy: false, owners, start: "empty", ...(ticksHint === undefined ? {} : { ticksHint }), ...(forKind === undefined ? {} : { forKind }) };
}

/** The form with a device ticked or unticked, in device order. */
export function tickNewPageDevice(form: NewPageForm, devices: readonly LinkDevice[], ownerId: string, on: boolean): NewPageForm {
  const owners = on
    ? devices.filter((d) => sameId(d.ownerId, ownerId) || form.owners.some((o) => sameId(o, d.ownerId))).map((d) => d.ownerId)
    : form.owners.filter((o) => !sameId(o, ownerId));
  return { ...form, owners };
}

// ── making it ─────────────────────────────────────────────────────────────

/** A library page a new one can start from. */
export type NewPageSource = Pick<LibraryItem, "id" | "name" | "item" | "deviceKind">;

/** What the sheet reads to make a page. */
export interface NewPageContext {
  hass?: Pick<HassLike, "states" | "entities" | "devices" | "areas">;
  /** The library's pages, for From a page. */
  pages: readonly NewPageSource[];
  /** The home map's first floor with a room, for a map page; undefined
   * while the home has none. */
  mapFloorId?: string;
  /** Why a map page cannot be made, when it cannot. */
  mapRefusal?: string;
  /** The ready-made pages of live tiles, once Home Assistant said which. */
  ready?: readonly ReadyLivePage[];
  /** The home's devices, for whether those ticked draw live tiles. */
  devices?: readonly LinkDevice[];
}

/** The ready-made page picked, or undefined. */
export function newPageReady(form: Pick<NewPageForm, "start" | "ready">, ctx: Pick<NewPageContext, "ready">): ReadyLivePage | undefined {
  return form.start === "ready" ? ctx.ready?.find((page) => page.kind === form.ready) : undefined;
}

/** The devices the new page goes on: those ticked, of a kind it is for. */
function newPageOn(form: NewPageForm, ctx: Pick<NewPageContext, "pages">, devices: readonly LinkDevice[]): LinkDevice[] {
  const kinds = newPageKinds(form, ctx, devices);
  return devices.filter((d) => pageKindFor(d, kinds) !== undefined && form.owners.some((o) => sameId(o, d.ownerId)));
}

/** From a page: the page it copies, or undefined. */
export function newPageSource(form: Pick<NewPageForm, "fromPage">, ctx: Pick<NewPageContext, "pages">): NewPageSource | undefined {
  return form.fromPage === undefined ? undefined : ctx.pages.find((p) => sameId(p.id, form.fromPage!));
}

/**
 * The kinds of device Create makes a page for, one page each: what the form
 * is for, Both the iPhone's first. A form that does not say (a home with one
 * kind of device) goes by the devices ticked, the watch first; with none
 * ticked, the kind of the page it starts from, else the first kind the home
 * has. A map page is an iPhone's or an iPad's: no watch draws a map.
 */
export function newPageKinds(form: NewPageForm, ctx: Pick<NewPageContext, "pages">, devices: readonly LinkDevice[]): DeviceKind[] {
  if (form.start === "map") return [form.forKind === "ipad" || (form.forKind === undefined && devices.length > 0 && devices.every(isPad)) ? "ipad" : "iphone"];
  if (form.forKind !== undefined) return form.forKind === "both" ? bothKinds(devices).filter((kind) => !form.made?.includes(kind)) : [form.forKind];
  const kinds = (list: readonly LinkDevice[]) => (["watch", "iphone", "ipad"] as const).filter((kind) => list.some((d) => ownPageKind(d) === kind));
  const ticked = kinds(devices.filter((d) => form.owners.some((o) => sameId(o, d.ownerId))));
  if (ticked.length > 0) return ticked;
  if (form.start === "page") {
    const kind = newPageSource(form, ctx)?.deviceKind;
    if (kind !== undefined) return [kind];
  }
  if (form.start === "shared") {
    const parsed = parsePageShare(form.shared ?? "");
    if (parsed.ok && parsed.share.deviceKind !== undefined) return [parsed.share.deviceKind];
  }
  return [kinds(devices)[0] ?? "watch"];
}

/** What Both makes, and in which order: an iPhone page and a watch page, as in
 * every home with the two, and with an iPad one of each kind there is. */
function bothKinds(devices: readonly LinkDevice[]): DeviceKind[] {
  const here = homePageKinds(devices);
  return here.includes("ipad") ? here : ["iphone", "watch"];
}

/** From a page: whether the new page is for the other kind of device than
 * the page it starts from, which Home Assistant copies (`copyToKind`), since
 * it leaves out what that kind cannot draw. */
export function newPageCrossesKind(form: NewPageForm, ctx: Pick<NewPageContext, "pages">, kind: DeviceKind): boolean {
  if (form.start !== "page") return false;
  const from = newPageSource(form, ctx)?.deviceKind;
  return from !== undefined && from !== kind;
}

/** Why Create cannot run now, or undefined. */
export function newPageRefusal(form: NewPageForm, ctx: NewPageContext): string | undefined {
  if (form.name.trim() === "") return "Type a name to start.";
  if (form.start === "ready") {
    const page = newPageReady(form, ctx);
    if (page === undefined) return "Pick a ready-made page.";
    if (!page.ready) return page.why ?? "Your home has nothing for this page yet.";
    const old = liveRefusal(newPageOn(form, ctx, ctx.devices ?? []), page.kind);
    if (old !== undefined) return old;
  }
  if (form.start === "room") {
    if (form.areaId === undefined) return "Pick a room.";
    if (roomPicked(form, roomEntities(ctx.hass, form.areaId)).length === 0) return "Tick something in the room.";
  }
  if (form.start === "music") {
    if (form.speakers === undefined) return speakersWait(form);
    if (form.speakers.length === 0) return "Home Assistant has no speaker yet.";
    if (musicPicked(form).length === 0) return "Tick at least one speaker.";
  }
  if (form.start === "page" && (form.fromPage === undefined || newPageSource(form, ctx) === undefined)) return "Pick a page to start from.";
  if (form.start === "map" && ctx.mapFloorId === undefined) return ctx.mapRefusal ?? "No rooms on the map yet. Draw them on the Home map tab, or scan them with HouseLit on an iPhone Pro or iPad Pro.";
  if (form.start === "shared") {
    const parsed = parsePageShare(form.shared ?? "");
    if (!parsed.ok) return parsed.error;
  }
  return undefined;
}

/** What the devices ticked do not draw of the page it starts from. */
export function newPageOffLines(form: NewPageForm, ctx: NewPageContext): string[] {
  const shared = form.start === "shared" ? parsePageShare(form.shared ?? "") : undefined;
  const page = form.start === "page" ? newPageSource(form, ctx)?.item as WatchPage | undefined : shared?.ok === true ? shared.share.page : undefined;
  return page === undefined ? [] : copyOffLines(page, newPageOn(form, ctx, ctx.devices ?? []));
}

/** What Home Assistant is asked to lay out for a Room or Music page under
 * `id` for a kind of device (`fetchReadyPage`). Undefined for any other
 * start, or when the form is refused. */
export function newPageAsk(form: NewPageForm, ctx: NewPageContext, id: string, deviceKind: DeviceKind): ReadyPageAsk | undefined {
  if (newPageRefusal(form, ctx) !== undefined) return undefined;
  const ask = { page_id: id.toUpperCase(), name: form.name.trim(), device_kind: deviceKind };
  const ready = newPageReady(form, ctx);
  if (ready !== undefined) return { ...ask, ...readyAsk(ready, form.readyPicks) };
  if (form.start === "room") {
    // Of live tiles where every device it goes on draws them.
    const live = newPageOn(form, ctx, ctx.devices ?? []).filter((d) => holdsKind(d, deviceKind)).every(deviceDrawsLive);
    return { ...ask, kind: "room", area_id: form.areaId!, entity_ids: roomPicked(form, roomEntities(ctx.hass, form.areaId)), live };
  }
  if (form.start === "music") return { ...ask, kind: "music", entity_ids: musicPicked(form) };
  return undefined;
}

/** The new page's document, holding the one page for `deviceKind` under
 * `id`. A Room, Music or ready-made page is the one Home Assistant laid out (`laid`,
 * `newPageAsk`). Undefined when the form is refused (`newPageRefusal`). */
export function newPageDocument(form: NewPageForm, ctx: NewPageContext, id: string, deviceKind: DeviceKind, laid?: WatchPage): WatchPagesDocument | undefined {
  if (newPageRefusal(form, ctx) !== undefined) return undefined;
  const name = form.name.trim();
  const pageId = id.toUpperCase();
  if (form.start === "map") return { schemaVersion: 1, pages: [newMapWatchPage(pageId, name, ctx.mapFloorId!, undefined, deviceKind === "ipad")] };
  if (form.start === "shared") {
    const parsed = parsePageShare(form.shared ?? "");
    if (!parsed.ok) return undefined;
    return { schemaVersion: 1, pages: [watchPageCopy(pageFromShare(parsed.share, form.sharedPicks ?? {}, deviceKind), pageId, name)] };
  }
  if (form.start === "page") {
    const from = newPageSource(form, ctx)!;
    return { schemaVersion: 1, pages: [watchPageCopy(pageAsKind(from.item as WatchPage, deviceKind), pageId, name)] };
  }
  if (form.start === "room" || form.start === "music" || form.start === "ready") {
    if (laid === undefined) return undefined;
    const view: WatchHassView = { states: ctx.hass?.states ?? {}, ...(ctx.hass?.entities === undefined ? {} : { entities: ctx.hass.entities }) };
    return { schemaVersion: 1, pages: [dressReadyPage(laid, view)] };
  }
  const document: WatchPagesDocument = { schemaVersion: 1, pages: [newPageOfKind(pageId, name, deviceKind)] };
  // An auto page starts with the standard rules; the person changes them in its settings.
  return form.start === "auto" ? convertToSmartPage(document, pageId) : document;
}

/** An empty page of a kind: an iPad's has its columns, and fills the screen it
 * is made for. */
export function newPageOfKind(pageId: string, name: string, kind: DeviceKind): WatchPage {
  const page = newWatchPage(pageId, name);
  return kind === "ipad" ? { ...page, [COLUMNS_KEY]: PAD_COLUMNS, ...PAD_LOOK } : page;
}

/** The footer's one line: what is missing, or what Create makes and where. */
export function newPageSummary(form: NewPageForm, ctx: NewPageContext, devices: readonly LinkDevice[]): string {
  const refusal = newPageRefusal(form, ctx);
  if (refusal !== undefined) return refusal;
  const name = form.name.trim();
  const kinds = newPageKinds(form, ctx, devices);
  const on = newPageOn(form, ctx, devices);
  const where = on.length === 0 ? "on no device yet. Tick a device any time." : on.length === 1 ? `on ${on[0]!.name}.` : `on ${on.length} devices.`;
  if (form.start === "room") {
    const n = roomPicked(form, roomEntities(ctx.hass, form.areaId)).length;
    return `${name}, ${n} ${n === 1 ? "thing" : "things"}, ${where}`;
  }
  if (form.start === "music") {
    const n = musicPicked(form).length;
    return `${name}, ${n} ${n === 1 ? "speaker" : "speakers"}, ${where}`;
  }
  if (form.start === "shared") {
    const parsed = parsePageShare(form.shared ?? "");
    const n = parsed.ok ? pageShareFacts(parsed.share, ctx.hass?.states ?? {}).tiles : 0;
    return `${name}, ${n} ${n === 1 ? "tile" : "tiles"}, ${where}`;
  }
  if (form.start === "ready") return `${name}, ${kinds.length > 1 ? "a page for each, " : ""}filled from your home, ${where}`;
  if (form.start === "map") return `${name}, a map page ${where}`;
  // Several kinds of device: a page for each, arranged on its own.
  if (kinds.length > 1) {
    const [first, ...rest] = (["watch", "iphone", "ipad"] as const).filter((kind) => kinds.includes(kind)).map((kind) => kindWord(kind, devices));
    return `${name}, a page for the ${joinWords([first!, ...rest.map((word) => `one for the ${word}`)])}, ${where}`;
  }
  return `${name}, ${form.start === "auto" ? "an auto page" : "a page"} ${where}`;
}

// ── drawing ───────────────────────────────────────────────────────────────

export interface NewPageSheetHandlers {
  onName: (name: string) => void;
  /** iPhone, Watch or Both. */
  onFor: (forKind: NewPageFor) => void;
  onDevice: (ownerId: string, on: boolean) => void;
  onStart: (start: NewPageStart) => void;
  onArea: (areaId: string) => void;
  onEntity: (entityId: string, on: boolean) => void;
  /** Music: a speaker ticked or unticked. */
  onSpeaker: (entityId: string, on: boolean) => void;
  /** A ready-made page picked, by its kind. */
  onReady: (kind: string) => void;
  /** What a ready-made page asks: which one of the home's. */
  onReadyPick: (kind: string, id: string) => void;
  onFromPage: (pageId: string) => void;
  /** Paste a page: new text in the box, or a file read into it. */
  onShared: (text: string) => void;
  /** Paste a page: a missing entity picked, "" to leave it. */
  onSharedPick: (entityId: string, picked: string) => void;
  onMake: () => void;
  onClose: () => void;
}

/** What the sheet draws beside the form. */
export interface NewPageSheetInput extends NewPageContext {
  devices: readonly LinkDevice[];
  /** Each device's color (`device-colors.ts`), for its chip's dot and tint. */
  colorOf?: (ownerId: string) => string | undefined;
  /** Why a device cannot take a page now (a watch waiting for its
   * iPhone's move), or undefined. */
  locked?: (ownerId: string) => string | undefined;
  /** Draws the rows' symbols. */
  icons?: IconProvider;
  /** A ready-made page as this home gets it, small. */
  readyPicture?: (page: ReadyLivePage, kind: DeviceKind) => TemplateResult | undefined;
  /** Changes when a page's picture does. */
  readyPictureKey?: (page: ReadyLivePage) => unknown;
  /** What goes under the devices: the way out of a watch's wait. */
  waitOuts?: TemplateResult | typeof nothing;
}

const START_TITLES: Record<NewPageStart, string> = { empty: "Empty", room: "Room", music: "Music", page: "From a page", auto: AUTO_PAGE_WORDS.kind, map: "Home map", shared: "Paste a page", ready: "Ready-made" };

function startNote(start: NewPageStart, mapRefusal: string | undefined, pad: boolean): string {
  switch (start) {
    case "empty": return "Add tiles yourself.";
    case "room": return "Everything in one room, already in place.";
    case "music": return "What plays, your speakers and search.";
    case "page": return "A copy of a page's tiles, to change on its own.";
    case "auto": return AUTO_PAGE_WORDS.note;
    case "map": return mapRefusal ?? (pad ? "The whole screen is your home's live map." : "On the iPhone the whole page is your home's live map. The watch shows it as one tile.");
    case "shared": return "A page someone shared with you.";
    case "ready": return "Filled with your own devices.";
  }
}

function startIcon(start: NewPageStart): UiIconName {
  return start === "room" ? "home" : start === "music" ? "music" : start === "page" ? "duplicate" : start === "auto" ? "states" : start === "map" ? "place" : start === "shared" ? "paste" : "grid";
}

/** A device to tick: the tile it makes, small, its name and what it is, so
 * two things of one name can be told apart, and its tick. */
function checkRow(input: NewPageSheetInput, on: boolean, entityId: string, name: string, disabled: boolean, onChange: (on: boolean) => void): TemplateResult {
  return html`<label class="np-check" title=${entityId}>
    ${entityChip(input.icons, input.hass?.states ?? {}, entityId)}
    <span class="np-check-t"><span class="np-check-n">${name}</span><span class="np-check-k">${tileKindLabel(tileKind(entityId))}</span></span>
    <input type="checkbox" .checked=${live(on)} ?disabled=${disabled} @change=${(e: Event) => onChange((e.target as HTMLInputElement).checked)} />
    <span class="np-check-m" aria-hidden="true">${uiIcon("check")}</span>
  </label>`;
}

/** A step's numbered head, as the New menu dialog draws its steps
 * (`library/new-dialog.ts`, whose look this sheet wears). */
function stepHead(step: number, title: string, hint: string): TemplateResult {
  return html`<div class="new-step-head">
    <span class="new-step-num" aria-hidden="true">${step}</span>
    <span class="new-step-title">${title}</span>
    <span class="new-step-hint">${hint}</span>
  </div>`;
}

/** The picked start's tick in its corner, an empty ring on the others. */
function pickTick(on: boolean): TemplateResult {
  return on
    ? html`<span class="pick-tick" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg></span>`
    : html`<span class="pick-tick off" aria-hidden="true"></span>`;
}

/** iPhone, iPad, Watch or all of them, in a home with more than one kind. */
function renderFor(form: NewPageForm, input: NewPageSheetInput, h: NewPageSheetHandlers): TemplateResult {
  const kinds = homePageKinds(input.devices);
  const choices: [NewPageFor, string][] = [...kinds.map((kind): [NewPageFor, string] => [kind, atStart(kindWord(kind, input.devices))]), ["both", kinds.length > 2 ? "All three" : "Both"]];
  return html`<div class="np-for">
      <div class="np-seg" role="radiogroup" aria-label="What the page is for">${choices.map(([kind, title]) => html`<button type="button" role="radio"
        class=${form.forKind === kind ? "on" : ""} aria-checked=${form.forKind === kind ? "true" : "false"} data-for=${kind} ?disabled=${form.busy}
        @click=${() => h.onFor(kind)}>${title}</button>`)}</div>
      ${form.forKind === "both" ? html`<p class="np-none">${form.made !== undefined ? "This makes the pages that are left" : kinds.length > 2 ? "All three makes three pages" : "Both makes two pages"}, one for each. You can change them apart.</p>`
        : form.forKind === "ipad" ? html`<p class="np-none">One page that fills the iPad. iPhone pages stand side by side there.</p>` : nothing}
    </div>`;
}

/** A device as a chip: its color dot and name, filled in its color while
 * ticked. A press flips it. */
function deviceChip(on: boolean, d: LinkDevice, color: string | undefined, disabled: boolean, onChange: (on: boolean) => void, title?: string): TemplateResult {
  return html`<button type="button" class="np-chip ${on ? "on" : ""}" aria-pressed=${on ? "true" : "false"} data-owner=${d.ownerId}
    title=${title ?? nothing} style=${color === undefined ? nothing : `--c:${color}`} ?disabled=${disabled} @click=${() => onChange(!on)}>
    <i class="np-dot" aria-hidden="true"></i><span class="np-chip-n">${d.name}</span>
  </button>`;
}

function renderDevices(form: NewPageForm, input: NewPageSheetInput, h: NewPageSheetHandlers): TemplateResult {
  const kinds = form.forKind === undefined ? undefined : newPageKinds(form, input, input.devices);
  const group = (kind: DeviceKind, title: string) => {
    const list = input.devices.filter((d) => ownPageKind(d) === kind && (kinds === undefined || pageKindFor(d, kinds) !== undefined));
    if (list.length === 0) return nothing;
    return html`<div class="np-group" role="group" aria-label=${title}>
      <span class="np-kind">${uiIcon(kindIcon(kind))}<span>${title}</span></span>
      <div class="np-chips">${list.map((d) => {
        const locked = input.locked?.(d.ownerId);
        return deviceChip(form.owners.some((o) => sameId(o, d.ownerId)), d, input.colorOf?.(d.ownerId), form.busy || locked !== undefined, (on) => h.onDevice(d.ownerId, on), locked);
      })}</div>
    </div>`;
  };
  return html`<div class="np-devices">${group("watch", "Watches")}${group("iphone", generalCopy("iPhones", "Phones"))}${group("ipad", "iPads")}</div>`;
}

function renderRoom(form: NewPageForm, input: NewPageSheetInput, h: NewPageSheetHandlers): TemplateResult {
  const areas = roomAreas(input.hass);
  if (areas.length === 0) return html`<p class="np-none">No room in Home Assistant has anything in it yet. Give your devices an area there first.</p>`;
  const room = roomEntities(input.hass, form.areaId);
  const picked = new Set(roomPicked(form, room));
  const list = (entities: readonly RoomEntity[]) => entities.map((e) => checkRow(input, picked.has(e.entityId), e.entityId, e.name, form.busy, (on) => h.onEntity(e.entityId, on)));
  return html`<label class="np-area"><span>Room</span>
      <select ?disabled=${form.busy} @change=${(e: Event) => h.onArea((e.target as HTMLSelectElement).value)}>
        <option value="" ?selected=${form.areaId === undefined} disabled>Pick a room</option>
        ${areas.map((a) => html`<option value=${a.id} ?selected=${a.id === form.areaId}>${a.name}</option>`)}
      </select></label>
    ${form.areaId === undefined ? nothing : html`<div class="np-room">
      ${room.controls.length === 0 ? html`<p class="np-none">Nothing to tap in this room.</p>` : list(room.controls)}
      ${room.more.length === 0 ? nothing : html`<p class="np-more">More in this room</p>${list(room.more)}`}
    </div>`}`;
}

/** Music before Home Assistant said which speakers it has. */
function speakersWait(form: NewPageForm): string {
  return form.note?.kind === "err" ? "Home Assistant did not say which speakers it has. Press Music to ask again." : "Looking for your speakers…";
}

function renderMusic(form: NewPageForm, input: NewPageSheetInput, h: NewPageSheetHandlers): TemplateResult {
  if (form.speakers === undefined) return html`<p class="np-none" role="status">${speakersWait(form)}</p>`;
  if (form.speakers.length === 0) return html`<p class="np-none">Home Assistant has no speaker yet. Add one there first.</p>`;
  const picked = new Set(musicPicked(form));
  const full = picked.size >= MUSIC_SPEAKERS_MAX;
  return html`<div class="np-room">
    ${form.speakers.map((s) => checkRow(input, picked.has(s.entity_id), s.entity_id, s.name, form.busy || (full && !picked.has(s.entity_id)), (on) => h.onSpeaker(s.entity_id, on)))}
  </div>`;
}

/** A page's name in From a page: with its kind of device in a home that has
 * both, where a watch's page and an iPhone's may have one name. */
function sourceName(page: NewPageSource, devices: readonly LinkDevice[]): string {
  return page.deviceKind === undefined || !hasBothKinds(devices) ? page.name : `${page.name} (${kindWord(page.deviceKind, devices)})`;
}

function renderFromPage(form: NewPageForm, input: NewPageSheetInput, h: NewPageSheetHandlers): TemplateResult {
  if (input.pages.length === 0) return html`<p class="np-none">Your home has no page to start from yet.</p>`;
  return html`<label class="np-area"><span>Page</span>
    <select ?disabled=${form.busy} @change=${(e: Event) => h.onFromPage((e.target as HTMLSelectElement).value)}>
      <option value="" ?selected=${form.fromPage === undefined} disabled>Pick a page</option>
      ${input.pages.map((p) => html`<option value=${p.id} ?selected=${form.fromPage !== undefined && sameId(form.fromPage, p.id)}>${sourceName(p, input.devices)}</option>`)}
    </select></label>`;
}

function renderMissing(row: MissingEntity, picked: string, form: NewPageForm, h: NewPageSheetHandlers): TemplateResult {
  const title = row.name === "" ? row.entityId : `${row.name} (${row.entityId})`;
  return html`<label class="np-miss" title=${row.entityId}>
    <span class="np-miss-n">${title}</span>
    <select ?disabled=${form.busy} aria-label=${`Use for ${title}`} @change=${(e: Event) => h.onSharedPick(row.entityId, (e.target as HTMLSelectElement).value)}>
      <option value="" ?selected=${picked === ""}>Leave it (shows as missing)</option>
      ${row.choices.map((c) => html`<option value=${c.entityId} ?selected=${c.entityId === picked}>${c.name}</option>`)}
    </select>
  </label>`;
}

/** Paste a page: what each kind the page is made for leaves out, in words. */
function sharedLeftOut(form: NewPageForm, input: NewPageSheetInput): string[] {
  const parsed = parsePageShare(form.shared ?? "");
  if (!parsed.ok) return [];
  return newPageKinds(form, input, input.devices).flatMap((kind) =>
    leftOutLines(pageForShare(parsed.share, kind).leftOut, kind, input.devices));
}

function renderShared(form: NewPageForm, input: NewPageSheetInput, h: NewPageSheetHandlers): TemplateResult {
  const text = form.shared ?? "";
  const parsed = text.trim() === "" ? undefined : parsePageShare(text);
  const states = input.hass?.states ?? {};
  const missing = parsed?.ok === true ? missingEntities(parsed.share, states) : [];
  const readFile = (e: Event) => {
    const box = e.target as HTMLInputElement;
    const file = box.files?.[0];
    box.value = "";
    if (file !== undefined) void file.text().then((t) => h.onShared(t));
  };
  return html`<textarea class="np-paste" spellcheck="false" placeholder="Paste the shared page here" aria-label="Shared page text"
      .value=${live(text)} ?disabled=${form.busy} @input=${(e: Event) => h.onShared((e.target as HTMLTextAreaElement).value)}></textarea>
    <div class="np-paste-row">
      <label class="lib-new-btn np-file">Open a file…<input type="file" accept=".json,application/json,text/plain" hidden ?disabled=${form.busy} @change=${readFile} /></label>
      ${parsed === undefined ? html`<span class="np-none">In Pages, a page's ··· has Share page.</span>`
        : parsed.ok ? html`<span class="np-none">${[pageShareFactsText(pageShareFacts(parsed.share, states)), ...sharedLeftOut(form, input)].join(" ")}</span>`
        : html`<span class="np-none np-bad">${parsed.error}</span>`}
    </div>
    ${missing.length === 0 ? nothing : html`<div class="np-room np-misses">
      ${missing.map((row) => renderMissing(row, form.sharedPicks?.[row.entityId] ?? "", form, h))}
    </div>`}`;
}

/** The sheet. Rendered only while the tab holds a form; the tab calls
 * `openNewPageSheet` once it is in the tree. */
export function renderNewPageSheet(form: NewPageForm, input: NewPageSheetInput, h: NewPageSheetHandlers): TemplateResult {
  const refusal = newPageRefusal(form, input);
  const starts: NewPageStart[] = ["empty", "room", "music", "page", "shared", "auto", "map"];
  const devices = input.devices.length > 0;
  const makes = newPageKinds(form, input, input.devices).length;
  const make = makes > 2 ? "Make all three pages" : makes > 1 ? "Make both pages" : "Make the page";
  return html`<dialog class="new-dialog lib-new lib-new-page" aria-label="New page" @close=${() => h.onClose()}
    @cancel=${(e: Event) => { e.preventDefault(); if (!form.busy) h.onClose(); }}>
    <form class="lib-new-form" @submit=${(e: Event) => { e.preventDefault(); if (refusal === undefined && !form.busy) h.onMake(); }}>
      <div class="new-head">
        <h2>New page</h2>
        <span class="new-head-note">${devices ? "Name it, tick its devices, pick a start." : "Name it, pick a start."}</span>
        <span class="spacer"></span>
        <button type="button" class="icon lib-new-x" title="Cancel" aria-label="Cancel" ?disabled=${form.busy} @click=${() => h.onClose()}>${uiIcon("close")}</button>
      </div>
      <div class="new-body">
        <section class="new-step step-name">
          ${stepHead(1, "Name it", "The name the page's card and the device show.")}
          <input type="text" class="new-name" .value=${live(form.name)} maxlength="80" autofocus aria-label="New page name"
            ?disabled=${form.busy} @input=${(e: Event) => h.onName((e.target as HTMLInputElement).value)} />
        </section>
        ${!devices ? nothing : html`<section class="new-step np-step-devices">
          ${stepHead(2, form.forKind === undefined ? "Which devices" : "What it is for", form.ticksHint ?? "The devices that show it. Change it any time.")}
          ${form.forKind === undefined ? nothing : renderFor(form, input, h)}
          ${renderDevices(form, input, h)}
          ${input.waitOuts ?? nothing}
        </section>`}
        <section class="new-step step-shapes">
          ${stepHead(devices ? 3 : 2, "How it starts", "Empty, from something you have, or a ready-made page.")}
          <div class="np-starts" role="radiogroup" aria-label="How it starts">
            ${starts.map((start) => {
              const on = form.start === start;
              const off = start === "map" && input.mapFloorId === undefined;
              return html`<button type="button" class="shape-card np-start ${on ? "on" : ""}" role="radio" aria-checked=${on ? "true" : "false"}
                data-start=${start} ?disabled=${form.busy || off} title=${startNote(start, input.mapRefusal, form.forKind === "ipad")} @click=${() => h.onStart(start)}>
                ${start === "map" ? betaPill("ALPHA") : nothing}
                <span class="shape-arts">${uiIcon(startIcon(start))}</span>
                <span class="shape-card-name">${START_TITLES[start]}</span>
                <span class="shape-card-note np-start-n">${startNote(start, start === "map" ? input.mapRefusal : undefined, form.forKind === "ipad")}</span>
                ${pickTick(on)}
              </button>`;
            })}
          </div>
          ${form.start === "room" ? renderRoom(form, input, h) : form.start === "music" ? renderMusic(form, input, h) : form.start === "page" ? renderFromPage(form, input, h) : form.start === "shared" ? renderShared(form, input, h) : nothing}
          ${renderReadyPages({
            pages: input.ready, on: form.start === "ready" ? form.ready : undefined, picks: form.readyPicks, kinds: newPageKinds(form, input, input.devices),
            busy: form.busy, icons: input.icons, onPage: h.onReady, onPick: h.onReadyPick, ...(input.readyPicture === undefined ? {} : { picture: input.readyPicture }),
            ...(input.readyPictureKey === undefined ? {} : { pictureKey: input.readyPictureKey }),
          })}
        </section>
        ${newPageOffLines(form, input).map((line) => html`<p class="lt-line warn" role="status">${line}</p>`)}
        ${form.note === undefined ? nothing : html`<p class="lt-line ${form.note.kind}" role="status">${form.note.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count">${newPageSummary(form, input, input.devices)}</span>
        <button type="button" class="lib-new-btn" ?disabled=${form.busy} @click=${() => h.onClose()}>Cancel</button>
        <button type="submit" class="lib-new-btn primary" ?disabled=${refusal !== undefined || form.busy} title=${refusal ?? make}>${form.busy ? "Making…" : make}</button>
      </div>
    </form>
  </dialog>`;
}

/** Show the sheet as a modal once it is in the tree, the name selected. */
export function openNewPageSheet(root: { querySelector?: (s: string) => Element | null } | undefined): void {
  const dialog = root?.querySelector?.(NEW_PAGE_SHEET) as HTMLDialogElement | null | undefined;
  if (!dialog) return;
  if (!dialog.open && typeof dialog.showModal === "function") dialog.showModal();
  dialog.querySelector<HTMLInputElement>("input.new-name")?.select();
}

/** The sheet's own look, on top of the New dialog's. */
export const newPageSheetStyles = css`
  ${tileChipStyles}
  ${readyPagesStyles}
  /* Wider than New menu, so the starts sit in one row. */
  dialog.lib-new.lib-new-page { width: min(880px, calc(100vw - 32px)); }
  /* Step 2, the devices, in blue between the name's accent and the start's green. */
  .lib-new .new-step.np-step-devices {
    background: color-mix(in srgb, var(--wa-hue-blue, #5e9beb) 10%, var(--wa-card));
    border-color: color-mix(in srgb, var(--wa-hue-blue, #5e9beb) 30%, var(--wa-line));
  }
  .lib-new .np-step-devices .new-step-num { background: var(--wa-hue-blue, #5e9beb); }
  .np-devices { display: flex; flex-direction: column; gap: 10px; }
  .np-group { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
  .np-kind { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; font-weight: 600; color: var(--wa-muted); }
  .np-kind svg { width: 13px; height: 13px; }
  /* iPhone, Watch or Both. */
  .np-for { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
  .np-seg { display: inline-flex; gap: 2px; padding: 3px; border-radius: 11px; background: var(--wa-field); box-shadow: inset 0 0 0 1px var(--wa-line-strong); }
  .np-seg button {
    height: 28px; padding: 0 14px; border: 0; border-radius: 8px; background: none; color: var(--wa-muted);
    font: inherit; font-size: 13px; font-weight: 500; cursor: pointer;
  }
  .np-seg button:hover:not(:disabled) { color: var(--wa-ink); }
  .np-seg button.on { background: var(--wa-card); color: var(--wa-ink); font-weight: 600; box-shadow: 0 1px 3px rgb(0 0 0 / .22), inset 0 0 0 1px var(--wa-line); }
  .np-seg button:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .np-seg button:disabled { cursor: default; }
  /* A device chip: its dot and name, tinted in its color while ticked. */
  .np-chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .np-chip {
    display: inline-flex; align-items: center; gap: 7px; height: 28px; max-width: 100%; box-sizing: border-box; padding: 0 12px 0 10px;
    border-radius: 999px; border: 1px solid var(--wa-line-strong); background: var(--wa-raised, var(--wa-card)); color: var(--wa-muted);
    font: inherit; font-size: 12.5px; font-weight: 500; cursor: pointer;
    transition: border-color .12s ease-out, background-color .12s ease-out, color .12s ease-out;
  }
  .np-chip:hover:not(:disabled) { color: var(--wa-ink); border-color: color-mix(in srgb, var(--c, var(--wa-accent)) 55%, var(--wa-line-strong)); }
  .np-chip:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .np-chip.on {
    color: var(--wa-ink);
    background: color-mix(in srgb, var(--c, var(--wa-accent)) 22%, var(--wa-card));
    border-color: color-mix(in srgb, var(--c, var(--wa-accent)) 70%, transparent);
  }
  .np-chip:disabled { opacity: .5; cursor: default; }
  .np-dot { flex: none; width: 9px; height: 9px; border-radius: 50%; background: var(--c, var(--wa-muted)); }
  .np-chip:not(.on) .np-dot { opacity: .6; }
  .np-chip-n { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  /* A device to tick, as a row of Add a tile: its symbol, name and kind. */
  .np-check {
    position: relative; display: grid; grid-template-columns: 30px minmax(0, 1fr) 22px; align-items: center; gap: 10px; min-width: 0; min-height: 44px;
    box-sizing: border-box; padding: 5px 8px 5px 6px; border: 1px solid var(--wa-line); border-radius: 12px; background: var(--wa-raised, var(--wa-card));
    color: var(--wa-ink); font-size: 13.5px; cursor: pointer; transition: border-color .12s ease-out, background-color .12s ease-out;
  }
  .np-check:hover { border-color: var(--wa-line-strong); }
  .np-check:has(input:checked) { border-color: color-mix(in srgb, var(--wa-accent) 55%, transparent); background: color-mix(in srgb, var(--wa-accent) 10%, var(--wa-raised, var(--wa-card))); }
  .np-check:has(input:focus-visible) { box-shadow: var(--wa-ring); }
  .np-check:has(input:disabled) { opacity: .5; cursor: default; }
  .np-check input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: inherit; }
  .np-check-t { min-width: 0; display: flex; flex-direction: column; }
  .np-check-n, .np-check-k { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .np-check-n { font-weight: 500; line-height: 1.3; }
  .np-check-k { font-size: 11.5px; line-height: 1.3; color: var(--wa-muted); }
  .np-check-m {
    display: grid; place-items: center; width: 20px; height: 20px; box-sizing: border-box; border-radius: 50%; border: 1.5px solid var(--wa-line-strong); color: transparent;
  }
  .np-check-m > svg.ui-icon { width: 12px; height: 12px; }
  .np-check input:checked + .np-check-m { border-color: transparent; background: var(--wa-accent); color: var(--wa-accent-ink); }
  /* The starts: New menu's kind cards, even across, one height. */
  .np-starts { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 8px; }
  .lib-new .np-start.shape-card { width: auto; min-width: 0; justify-content: flex-start; padding: 20px 6px 9px; }
  .lib-new .np-start .shape-arts { height: 28px; }
  .lib-new .np-start .shape-arts svg { width: 22px; height: 22px; }
  .lib-new .np-start:disabled { opacity: .5; }
  .np-start-n { display: -webkit-box; -webkit-line-clamp: 5; -webkit-box-orient: vertical; overflow: hidden; }
  .np-start .beta-pill { position: absolute; top: 5px; left: 6px; margin-left: 0 !important; }
  @media (max-width: 760px) {
    .np-starts { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  }
  @media (max-width: 400px) {
    .np-starts { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  .np-area { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: var(--wa-muted); }
  .np-area select {
    flex: 1; min-width: 0; height: 30px; padding: 0 8px; border-radius: 9px; border: 1px solid var(--wa-line-strong);
    font: inherit; font-size: 13px; color: var(--wa-ink); background: var(--wa-input, var(--wa-field));
  }
  .np-room {
    display: grid; grid-template-columns: repeat(auto-fill, minmax(min(200px, 100%), 1fr)); align-content: start; gap: 6px;
    max-height: 300px; overflow-y: auto; margin: -3px; padding: 3px;
  }
  .np-room > :is(.np-more, .np-none) { grid-column: 1 / -1; }
  .np-more { margin: 8px 0 0; font-size: 11.5px; font-weight: 600; color: var(--wa-muted); }
  .np-none { margin: 0; font-size: 12.5px; line-height: 1.4; color: var(--wa-muted); }
  .np-bad { color: var(--wa-danger, #d33); }
  .np-paste {
    width: 100%; box-sizing: border-box; min-height: 96px; max-height: 200px; resize: vertical; padding: 8px; border-radius: 9px;
    border: 1px solid var(--wa-line-strong); font: 11.5px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--wa-ink);
    background: var(--wa-input, var(--wa-field));
  }
  .np-paste-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .np-file { cursor: pointer; display: inline-flex; align-items: center; }
  .np-misses { grid-template-columns: minmax(0, 1fr); }
  .np-miss { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: center; gap: 8px; font-size: 12.5px; }
  .np-miss-n { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .np-miss select {
    min-width: 0; height: 28px; padding: 0 6px; border-radius: 9px; border: 1px solid var(--wa-line-strong);
    font: inherit; font-size: 12.5px; color: var(--wa-ink); background: var(--wa-input, var(--wa-field));
  }
`;
