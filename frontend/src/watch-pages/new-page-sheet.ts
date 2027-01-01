// New page, in the right column of a device's page (`devices/new-page.ts` holds
// the form and makes the page): a name, where it starts, and the ready-made
// pages. Empty is the default. From a room lists a Home Assistant area's
// entities with a tick each: the controls a page is for tapping (lights,
// switches and plugs, fans, covers, locks, climate, media players, scenes,
// scripts) start ticked, and everything else sits under "More in this room",
// unticked, so a room with thirty sensors still makes a short page. Home
// Assistant lays them out: lights as sliders, shades with up and down, what
// plays (`ready-page.ts`). Music does the same with the speakers ticked. Under
// the starts are the ready-made pages of live tiles (`ready-pages.ts`), each
// with a picture of what this home gets. Copy a page copies a page's tiles and
// both its screens under new ids.
//
// The page is made in the library (`library/item/create`), then put on each
// ticked device: the one it was started on, and any other under "Also on".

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
import { COLUMNS_KEY, PAD_COLUMNS, PAD_LOOK, holdsKind, homePageKinds, isPad, ownPageKind, pageKindFor } from "../page-kind.js";
import { type LinkDevice, hasBothKinds, kindWord } from "./devices.js";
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
  if (form.start === "map" && form.forKind !== undefined) return [form.forKind === "ipad" ? "ipad" : "iphone"];
  if (form.forKind !== undefined) return form.forKind === "both" ? bothKinds(devices).filter((kind) => !form.made?.includes(kind)) : [form.forKind];
  const kinds = (list: readonly LinkDevice[]) => (["watch", "iphone", "ipad"] as const).filter((kind) => list.some((d) => ownPageKind(d) === kind));
  const ticked = kinds(devices.filter((d) => drawsStart(form, d) && form.owners.some((o) => sameId(o, d.ownerId))));
  if (ticked.length > 0) return ticked;
  if (form.start === "map") return [devices.length > 0 && devices.every(isPad) ? "ipad" : "iphone"];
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

/** Whether a device can show what the page starts with: no watch draws a map. */
const drawsStart = (form: Pick<NewPageForm, "start">, d: LinkDevice): boolean => form.start !== "map" || ownPageKind(d) !== "watch";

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
}

/** What the sheet draws beside the form. */
export interface NewPageSheetInput extends NewPageContext {
  devices: readonly LinkDevice[];
  /** The device it is made on. */
  here: string;
  /** Only Empty may be made: not an administrator, who alone may add to the
   * library. */
  plain?: boolean;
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
  /** The kind of page this device gets, which the pictures show. */
  pictureKind: DeviceKind;
}

const START_TITLES: Record<NewPageStart, string> = { empty: "Empty", room: "From a room", music: "Music", page: "Copy a page", auto: AUTO_PAGE_WORDS.kind, map: "Home map", shared: "Paste a page", ready: "Ready-made" };

function startNote(start: NewPageStart, mapRefusal: string | undefined, pad: boolean): string {
  switch (start) {
    case "empty": return "Add tiles yourself.";
    case "room": return "Everything in one room, already in place.";
    case "music": return "What plays, your speakers and search.";
    case "page": return "A copy of a page's tiles, to change on its own.";
    case "auto": return AUTO_PAGE_WORDS.note;
    case "map": return mapRefusal ?? (pad ? "The whole screen is your home's live map." : "The whole page is your home's live map.");
    case "shared": return "A page someone shared with you.";
    case "ready": return "Filled with your own devices.";
  }
}

function startIcon(start: NewPageStart): UiIconName {
  return start === "room" ? "home" : start === "music" ? "music" : start === "page" ? "duplicate" : start === "auto" ? "states" : start === "map" ? "place" : start === "shared" ? "paste" : "plus";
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

/** An iPad's own page, or an iPhone page that stands beside others there. */
function renderFor(form: NewPageForm, h: NewPageSheetHandlers): TemplateResult {
  const on = form.forKind === "iphone" ? "iphone" : "ipad";
  const one = (kind: "ipad" | "iphone", title: string) => html`<button type="button" role="radio" class=${on === kind ? "on" : ""} aria-checked=${on === kind ? "true" : "false"}
    data-for=${kind} ?disabled=${form.busy} @click=${() => h.onFor(kind)}>${title}</button>`;
  return html`<div class="np-seg" role="radiogroup" aria-label="What the page is for">${one("ipad", "Fills the iPad")}${one("iphone", "iPhone page")}</div>`;
}

/** A device as a chip: its color dot and name, filled in its color while
 * ticked. A press flips it. */
function deviceChip(on: boolean, d: LinkDevice, color: string | undefined, disabled: boolean, onChange: (on: boolean) => void, title?: string): TemplateResult {
  return html`<button type="button" class="np-chip ${on ? "on" : ""}" aria-pressed=${on ? "true" : "false"} data-owner=${d.ownerId}
    title=${title ?? nothing} style=${color === undefined ? nothing : `--c:${color}`} ?disabled=${disabled} @click=${() => onChange(!on)}>
    <i class="np-dot" aria-hidden="true"></i><span class="np-chip-n">${d.name}</span>
  </button>`;
}

/** The other devices, to put the page on too. One of another kind gets a page
 * of its own, made from the same start. */
function renderOthers(form: NewPageForm, input: NewPageSheetInput, h: NewPageSheetHandlers): TemplateResult | typeof nothing {
  const kinds = form.forKind === undefined ? undefined : newPageKinds(form, input, input.devices);
  const others = input.devices.filter((d) => !sameId(d.ownerId, input.here) && drawsStart(form, d) && (kinds === undefined || pageKindFor(d, kinds) !== undefined));
  if (others.length === 0) return nothing;
  const on = others.filter((d) => form.owners.some((o) => sameId(o, d.ownerId))).length;
  return html`<details class="np-also"><summary>${on === 0 ? "Put it on other devices too" : `Also on ${on} other ${on === 1 ? "device" : "devices"}`}${uiIcon("right")}</summary>
    <div class="np-chips">${others.map((d) => {
      const locked = input.locked?.(d.ownerId);
      return deviceChip(form.owners.some((o) => sameId(o, d.ownerId)), d, input.colorOf?.(d.ownerId), form.busy || locked !== undefined, (tick) => h.onDevice(d.ownerId, tick), locked);
    })}</div>
  </details>`;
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

/** Name, starts and ready-made pages, for the column beside the device. */
export function renderNewPageForm(form: NewPageForm, input: NewPageSheetInput, h: NewPageSheetHandlers): TemplateResult {
  const here = input.devices.find((d) => sameId(d.ownerId, input.here));
  const starts: NewPageStart[] = ["empty", "room", "music", "page", "shared", "auto", ...(here?.kind === "iphone" ? ["map" as const] : [])];
  return html`<label class="np-name"><span>Name</span>
      <input type="text" .value=${live(form.name)} maxlength="80" aria-label="New page name" ?disabled=${form.busy} @input=${(e: Event) => h.onName((e.target as HTMLInputElement).value)} /></label>
    ${input.plain === true ? nothing : html`
    ${here !== undefined && isPad(here) ? renderFor(form, h) : nothing}
    <h3>Start with</h3>
    <div class="np-starts" role="radiogroup" aria-label="Start with">${starts.map((start) => {
      const on = form.start === start;
      // Greyed until the home has a map, and then it says so.
      const noMap = start === "map" && input.mapFloorId === undefined;
      return html`<button type="button" class="np-start ${on ? "on" : ""}" role="radio" aria-checked=${on ? "true" : "false"} data-start=${start} ?disabled=${form.busy || noMap}
        title=${startNote(start, noMap ? newPageRefusal({ ...form, start }, input) : undefined, here !== undefined && isPad(here) && form.forKind !== "iphone")} @click=${() => h.onStart(start)}>${uiIcon(startIcon(start))}${START_TITLES[start]}${start === "map" ? betaPill("ALPHA") : nothing}</button>`;
    })}</div>
    ${form.start === "room" ? renderRoom(form, input, h) : form.start === "music" ? renderMusic(form, input, h) : form.start === "page" ? renderFromPage(form, input, h) : form.start === "shared" ? renderShared(form, input, h)
      : form.start === "auto" ? html`<p class="np-none">${AUTO_PAGE_WORDS.note}</p>` : nothing}
    ${renderOthers(form, input, h)}
    ${renderReadyPages({
      pages: input.ready, on: form.start === "ready" ? form.ready : undefined, picks: form.readyPicks, kinds: [input.pictureKind],
      busy: form.busy, icons: input.icons, onPage: h.onReady, onPick: h.onReadyPick, ...(input.readyPicture === undefined ? {} : { picture: input.readyPicture }),
      ...(input.readyPictureKey === undefined ? {} : { pictureKey: input.readyPictureKey }),
    })}`}
    ${newPageOffLines(form, input).map((line) => html`<p class="np-line warn" role="status">${line}</p>`)}`;
}

/** The form's own look. */
export const newPageSheetStyles = css`
  ${tileChipStyles}
  ${readyPagesStyles}
  .np-name { display: block; margin: 12px 0 2px; }
  .np-name > span { font-size: 13px; color: var(--wa-muted); }
  .np-name input {
    width: 100%; height: 42px; box-sizing: border-box; margin-top: 5px; padding: 0 13px; border: 0; border-radius: 10px; outline: 0;
    font: inherit; font-size: 15px; color: var(--wa-ink); background: var(--wa-field); box-shadow: inset 0 0 0 1px var(--wa-line-strong);
  }
  .np-name input:focus { box-shadow: 0 0 0 2px var(--wa-accent); }
  .np-seg { display: flex; gap: 2px; margin-top: 12px; padding: 3px; border-radius: 11px; background: var(--wa-field); box-shadow: inset 0 0 0 1px var(--wa-line); }
  .np-seg button {
    flex: 1; height: 32px; padding: 0 12px; border: 0; border-radius: 8px; background: none; color: var(--wa-muted);
    font: inherit; font-size: 13.5px; font-weight: 500; cursor: pointer;
  }
  .np-seg button:hover:not(:disabled) { color: var(--wa-ink); }
  .np-seg button.on { background: var(--wa-hover); color: var(--wa-ink); font-weight: 600; }
  .np-also { margin-top: 14px; font-size: 13px; color: var(--wa-muted); }
  .np-also > summary { display: inline-flex; align-items: center; gap: 5px; min-height: 28px; cursor: pointer; list-style: none; }
  .np-also > summary::-webkit-details-marker { display: none; }
  .np-also > summary:hover { color: var(--wa-ink); }
  .np-also > summary svg { width: 12px; height: 12px; transition: transform .15s; }
  .np-also[open] > summary svg { transform: rotate(90deg); }
  .np-also .np-chips { padding-top: 6px; }
  .np-line { margin: 12px 0 0; font-size: 13px; line-height: 1.4; color: var(--wa-muted); }
  .np-line.warn { color: var(--wa-amber); } .np-line.err { color: var(--error-color, #e5484d); }
  .np-starts { display: flex; flex-wrap: wrap; gap: 7px; padding-top: 4px; }
  .np-start {
    display: flex; align-items: center; gap: 7px; height: 36px; padding: 0 13px 0 10px; border: 0; border-radius: 10px; background: var(--wa-field);
    color: var(--wa-soft); font: inherit; font-size: 13.5px; font-weight: 500; white-space: nowrap; cursor: pointer;
  }
  .np-start svg { width: 16px; height: 16px; color: var(--wa-muted); }
  .np-start:hover { color: var(--wa-ink); }
  .np-start.on { background: var(--wa-hover); color: var(--wa-ink); box-shadow: inset 0 0 0 1.5px var(--wa-accent); }
  .np-start .beta-pill { margin-left: 2px !important; }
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
  .np-area { display: flex; align-items: center; margin-top: 14px; gap: 8px; font-size: 12.5px; color: var(--wa-muted); }
  .np-area select {
    flex: 1; min-width: 0; height: 30px; padding: 0 8px; border-radius: 9px; border: 1px solid var(--wa-line-strong);
    font: inherit; font-size: 13px; color: var(--wa-ink); background: var(--wa-input, var(--wa-field));
  }
  .np-room {
    display: grid; grid-template-columns: repeat(auto-fill, minmax(min(200px, 100%), 1fr)); align-content: start; gap: 6px;
    max-height: 300px; overflow-y: auto; margin: 10px -3px 0; padding: 3px;
  }
  .np-room > :is(.np-more, .np-none) { grid-column: 1 / -1; }
  .np-more { margin: 8px 0 0; font-size: 11.5px; font-weight: 600; color: var(--wa-muted); }
  .np-none { margin: 0; font-size: 12.5px; line-height: 1.4; color: var(--wa-muted); }
  .np-bad { color: var(--wa-danger, #d33); }
  .np-paste {
    width: 100%; box-sizing: border-box; margin-top: 14px; min-height: 96px; max-height: 200px; resize: vertical; padding: 8px; border-radius: 9px;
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
  /* The ready-made pages: pictures in the column, three to a row. */
  .np-col .rp { gap: 0; margin-top: 20px; padding-top: 18px; border-top: 1px solid var(--wa-line); }
  .np-col .rp-head { display: block; font-size: 13px; } .np-col .rp-head b { display: block; margin-bottom: 2px; font-size: 15px; font-weight: 600; }
  .np-col .rp p.rp-group { margin: 16px 0 8px; } .np-col .rp-group b { font-size: 13px; font-weight: 400; color: var(--wa-faint); } .np-col .rp-group span { display: none; }
  .np-col .rp-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px 12px; padding-top: 6px; }
  .np-col .rp-grid.wide { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .np-col .rp-card, .np-col .rp-card.on { border: 0; border-radius: 14px; background: none; box-shadow: none; }
  .np-col .rp-b { padding: 0; border-radius: 14px; text-align: left; }
  .np-col .rp-art { height: auto; margin: 0; overflow: hidden; border-radius: 14px; background: #000; box-shadow: 0 0 0 1px var(--wa-line); align-items: flex-start; transition: transform .18s, box-shadow .18s; }
  .np-col .rp-art:not(.w, .p) { aspect-ratio: 109 / 200; background: #0e0f11; } .np-col .rp-art.w { aspect-ratio: 109 / 130; border-radius: 22px; } .np-col .rp-art.p { aspect-ratio: 170 / 103; background: #0e0f11; border-radius: 10px; }
  .np-col .rp-art :is(.lr-pic, .rp-wait) { border-radius: 0 !important; box-shadow: none; }
  .np-col .rp-wait { width: 100% !important; height: 100% !important; background: none; }
  .np-col .rp-b:hover .rp-art { transform: translateY(-3px); box-shadow: 0 0 0 2px var(--wa-line-strong); }
  .np-col .rp-card.on .rp-art { box-shadow: 0 0 0 3px var(--wa-accent); }
  .np-col .rp-n { padding: 7px 2px 0; font-size: 13.5px; font-weight: 500; } .np-col .rp-n .at-chip, .np-col .rp-line, .np-col .pick-tick { display: none; }
  .np-col .rp-ask { padding: 6px 2px 0; }
  .np-col .rp-none { margin-top: 18px; } .np-col .rp-no { padding-top: 8px; grid-template-columns: minmax(0, 1fr); }
`;
