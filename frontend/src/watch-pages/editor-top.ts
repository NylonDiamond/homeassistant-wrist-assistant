// The page editor's top bar: the page's name and its picker, the device chips,
// the hints, undo and redo, Save and the ··· menu.
//
// Functions of the element (`EditorTopHost`), which hands the bar to the
// panel's head (`head-bar.ts`) or draws it itself.

import { html, nothing, type TemplateResult } from "lit";
import { live } from "lit/directives/live.js";
import { repeat } from "lit/directives/repeat.js";
import type { OwnerSummary } from "../ha-api.js";
import { type LibraryItem, devicesFor, pagesOfKind, sameId } from "../library/model.js";
import { SHOWN_ON_TEXT, renderTicks } from "../library/ticks.js";
import { onDevicesQuestion, renderStripSaved } from "../library/item-mode.js";
import { atStart, kindIcon } from "../page-kind.js";
import { dirtyElsewhereText, unsavedTicksText } from "./library-editing.js";
import { type UntickAsk, askUntick, tickItem } from "./library-editing-io.js";
import { REFERENCE_CASE, caseForScreenSize } from "../renderer.js";
import { uiIcon } from "../ui-icons.js";
import { watchName } from "../watch-settings.js";
import { mayAddFirst } from "../move-wait-out.js";
import { PAGE_VERSIONS_WORDS } from "./page-versions.js";
import { COPY_NEEDS_TWO_TEXT } from "./make-copy.js";
import type { WatchPagesDraft } from "./draft.js";
import { keptWatchPagesDraft } from "./kept.js";
import {
  type WatchPage,
  type WatchPageTile,
  isHiddenWatchPage,
  isMapWatchPage,
  isSmartWatchPage,
  isSystemWatchPage,
  pageAsKind,
  watchPageExtent,
  watchPageId,
  watchPageName,
  watchPageTiles,
  watchPagesOf,
} from "./model.js";
import { WATCH_MAP_PAGE_WORDS } from "./map-page.js";
import { kindWord } from "./devices.js";
import { watchSkippedTileNames } from "./phone-tiles-model.js";
import { ANDROID_PHONE_SIZE_TEXT, PHONE_SIZE_TEXT, isAndroidPhoneModel } from "../phone-frame.js";
import { ON_NO_DEVICE_TEXT, pageDevicesText, renderAutosave, renderBarMeta, renderHintsButton, renderNameInPlace, renderSwitcherButton, renderUndoRedo, setHintsOn } from "./page-frame.js";
import { AUTO_PAGE_WORDS, smartStageFacts } from "./smart-settings.js";
import { type Note, IS_MAC, plural } from "./editor-shared.js";
import type { WaPageEditor } from "./page-editor.js";

/** What the top bar reads and sets on `<wa-page-editor>`. */
export type EditorTopHost = Pick<WaPageEditor,
  | "backLabel" | "barActions" | "barDevicesOpen" | "barFold" | "barHost" | "busy" | "clientHeight"
  | "closePicker" | "colorOf" | "contextPages" | "copyEntry" | "copyableCount" | "currentPage" | "deleteTile"
  | "deviceName" | "duplicatePage" | "duplicateRefusal" | "duplicateTile" | "editableTilePage"
  | "copyPageOver" | "copyPageWays" | "editingOff" | "haMenu" | "hasVersions" | "hass" | "headDrawn" | "helpOn" | "hostWidth" | "leave" | "entry" | "item" | "lib"
  | "linkDevices" | "measureTop" | "multiPicked" | "nameField" | "newPickedPage" | "note" | "observeTop"
  | "canCopyPage" | "onBack" | "onHaMenu" | "onPickerFindKey" | "onPickerGridKey" | "openAddTile" | "openCopy"
  | "openPickedPage" | "openShare" | "openVersions" | "ownerList" | "pageDeviceNames" | "phoneLayoutOf" | "pickedIds"
  | "pickerFind" | "pickerMakeRefusal" | "pickerOpen" | "pictureOwnerOf" | "previewKind" | "previewStates"
  | "readingIds" | "redo" | "renderPageThumb" | "save" | "saveMenuOpen" | "saves" | "screenOf" | "selectAll"
  | "selectedTileId" | "sizeObserver" | "stacked" | "style" | "tileOn" | "togglePicker" | "topMenuOpen"
  | "undo" | "untickAsk" | "viewName" | "watches"> & HTMLElement;

const MOD = IS_MAC ? "⌘" : "Ctrl+";

/** Each page card's picture in the switcher's popover, CSS px wide. */
const CARD_THUMB_W = 76;

/** What the iPhone's picture is: its pages screen, at the size every
 * iPhone is drawn at, since the phone does not report its screen. */
export const PHONE_FRAME_TEXT = `The iPhone's pages screen. ${PHONE_SIZE_TEXT}`;
/** The iPad's: its own size where it has said it. */
export const PAD_FRAME_TEXT = "The iPad's pages screen, on its side.";
/** The same for an Android phone's pages screen. */
export const ANDROID_PHONE_FRAME_TEXT = `The phone's pages screen. ${ANDROID_PHONE_SIZE_TEXT}`;

// ── the library: ticks ─────────────────────────────────────────────────

/**
 * Why a device's tick cannot be clicked: the untick of a device whose
 * page draft in this tab holds unsaved edits, whose next save would put
 * the page back. No device is "here": the preview device ticks as any.
 */
export function pageTickLocked(host: EditorTopHost, pageId: string, ownerId: string): string | undefined {
  const lib = host.lib.library;
  const on = lib !== undefined && devicesFor(lib, "pages", pageId).some((o) => sameId(o, ownerId));
  if (on && (keptWatchPagesDraft(ownerId)?.dirty ?? false)) return dirtyElsewhereText(host.deviceName(ownerId));
  return undefined;
}

/**
 * The page's devices in the editor bar, after the name and a divider:
 * "Shown on", then a checkbox chip per device the page is on, each in its
 * device's color, then the dashed "+ Add to a device" holding the others
 * (and the ticked ones again, to take one off).
 * Ticking puts the page, as saved, on that device
 * (`library/pick`) at once; unticking takes it off there. An edit made a
 * moment ago reaches it with its save, since it is one page. The ticks are the
 * tick row's own (`renderTicks`): the bar only always folds the unticked
 * chips, where the device strip folded them only when they did not fit, so
 * every ticked device's color stays in view however many there are (Jesse,
 * 2026-10-26: no "On 3 devices" picker and no count rule). Nothing for a
 * system page, with no device, or before the library is read; a page the
 * library does not list yet says when they show.
 */
export function renderBarTicks(host: EditorTopHost, page: WatchPage): TemplateResult | typeof nothing {
  const body = pageTicksBody(host, page);
  if (body === undefined) return nothing;
  const entry = host.entry;
  const owners = entry?.owners ?? [];
  const saved = renderStripSaved(entry === undefined ? undefined : host.lib.store?.savedStamp("pages", entry.id));
  const count = owners.length;
  // The ticked devices stand in the bar as chips while they fit with the
  // page's whole name (Jesse, 2026-12-17: "if there's room I want to see
  // and change them easily"); where they do not, one pill folds them and
  // a click opens them under it (`fitBarDevices`).
  if (!host.barFold) {
    return html`<span class="pe-bar-div" aria-hidden="true"></span>
      <div class="pe-bar-on pe-bar-inline ${count === 0 ? "none" : ""}" role="group" aria-label=${onDevicesQuestion("pages")}>
        ${body}${saved}
      </div>`;
  }
  const open = host.barDevicesOpen || host.untickAsk !== undefined;
  return html`<span class="pe-bar-div" aria-hidden="true"></span>
    <div class="pe-bar-devs-w">
      <button type="button" class="pe-bar-devs ${count === 0 ? "none" : ""}" aria-expanded=${open ? "true" : "false"} aria-haspopup="true"
        title="Which devices show this page" @click=${() => { host.barDevicesOpen = !open; if (open) host.untickAsk = undefined; }}>
        <span class="pe-bar-dots" aria-hidden="true">${owners.slice(0, 5).map((o) => html`<i style=${`background:${host.colorOf(o) ?? "var(--wa-muted)"}`}></i>`)}</span>
        ${host.stacked && host.barHost === undefined
          ? html`<span class="pe-bar-n" aria-label=${count === 0 ? ON_NO_DEVICE_TEXT : `On ${plural(count, "device", "devices")}`}>${count}</span>`
          : html`<span>${count === 0 ? ON_NO_DEVICE_TEXT : `On ${plural(count, "device", "devices")}`}</span>${uiIcon("down")}`}
      </button>
      ${open ? html`<div class="pe-bar-devs-back" @click=${() => { host.barDevicesOpen = false; host.untickAsk = undefined; }}></div>
        <div class="pe-bar-on pe-bar-devs-pop ${count === 0 ? "none" : ""}" role="group" aria-label=${onDevicesQuestion("pages")}>
          ${body}${saved}
        </div>` : nothing}
    </div>`;
}

/** The ticks themselves, or the line in place of them; undefined when there is
 * nothing to draw (a system page, no device, the library not read). Every
 * device of the page's kind ticks, one alone too, and none is "here". */
function pageTicksBody(host: EditorTopHost, page: WatchPage): TemplateResult | undefined {
  const lib = host.lib.library;
  const store = host.lib.store;
  const devices = host.linkDevices;
  if (lib === undefined || store === undefined || devices.length < 1 || isSystemWatchPage(page)) return undefined;
  const entry = host.entry;
  const admin = host.hass?.user?.is_admin;
  if (entry === undefined) return html`<p class="pe-lib-hint">${unsavedTicksText("pages")}</p>`;
  const note = store.noteFor("pages", entry.id);
  const asked = host.untickAsk;
  const ask = asked !== undefined && asked.kind === "pages" && sameId(asked.itemId, entry.id) ? asked : undefined;
  return renderTicks({
    library: lib,
    kind: "pages",
    itemId: entry.id,
    devices,
    lead: entry.owners.length === 0 ? ON_NO_DEVICE_TEXT : SHOWN_ON_TEXT,
    ...(host.item?.from === undefined ? {} : { viewing: host.item.from }),
    colorOf: (ownerId) => host.colorOf(ownerId),
    // The page as edited here, so a map added a moment ago counts on the
    // watch chips before it is saved.
    skips: watchSkippedTileNames(page),
    pending: store.pending,
    ...(note === undefined ? {} : { note }),
    ...(admin === undefined ? {} : { admin }),
    locked: (ownerId) => pageTickLocked(host, entry.id, ownerId),
    // A right click on a ticked chip: Make a copy for that device.
    ...(!host.canCopyPage ? {} : { onCopy: (ownerId: string) => host.openCopy([ownerId]) }),
    ...(ask === undefined ? {} : {
      ask: { ownerId: ask.ownerId, text: ask.text, onRemove: () => void untickNow(host, ask), onCancel: () => { host.untickAsk = undefined; } },
    }),
  }, (ownerId, on) => tickPage(host, entry, ownerId, on));
}

/** A click on a chip of the page's tick row: a tick puts the page there
 * at once; an untick that would clear menu slots or complication taps
 * there asks first (`askUntick`), and otherwise takes it off at once. */
export function tickPage(host: EditorTopHost, entry: LibraryItem, ownerId: string, on: boolean): void {
  const store = host.lib.store;
  if (store === undefined) return;
  host.untickAsk = undefined;
  const names = { item: entry.name, device: host.deviceName(ownerId) };
  if (on) {
    if (!mayAddFirst(host.ownerList, host.lib.library, ownerId, "pages")) return;
    void tickItem(host.hass, store, ownerId, "pages", entry.id, true, names);
    return;
  }
  void askUntick(host.hass, store, ownerId, "pages", entry.id, names).then((ask) => { host.untickAsk = ask; });
}

/** Remove under the untick's question: take the page off, then say what
 * was cleared there. */
export async function untickNow(host: EditorTopHost, ask: UntickAsk): Promise<void> {
  const store = host.lib.store;
  host.untickAsk = undefined;
  if (store === undefined) return;
  let said: Note | undefined;
  const result = await tickItem(host.hass, store, ask.ownerId, ask.kind, ask.itemId, false, ask.names, {
    onUndone: () => { if (said !== undefined && host.note === said) host.note = undefined; },
  });
  if (result.note !== undefined) {
    said = result.note;
    host.note = said;
  }
}

/**
 * The editor bar, the one row over the stage and the inspector (Jesse,
 * 2026-10-26: it stands in for three, the panel's head with Shared, ···
 * and Save, the page's head with All pages, the picker and the devices,
 * and the canvas head with the preview device, the page's facts and the
 * edit buttons). Left to right (mock-pages, view 2): All pages, a divider,
 * the switcher's grid button, the name in place, what the page holds and
 * Shared (`renderPagePicker`), the devices the page is on
 * (`renderBarTicks`), then a divider and the fixed right cluster: Undo and
 * Redo, where the saving stands, the ··· menu and Hints.
 *
 * Every change is saved by itself (`editor-save.ts`), and reaches every
 * device that has the page. The bar says "Saved", "Saving…", or why it is not
 * saved yet; behind it is "Put the page back". A refusal or a warning comes
 * back in the note under the bar, and the Choose Speakers question is asked
 * once. The preview device and the page's facts (rows, the device's model),
 * the old canvas head's Duplicate and Delete for the picked tile and Select
 * all are in the ··· menu; Duplicate page and the Pages board in the
 * switcher's popover. Drawn in every state, so a page still loading can still
 * be left by All pages.
 */
export function renderTopBar(host: EditorTopHost, draft: WatchPagesDraft | undefined): TemplateResult {
  const page = host.headDrawn ? host.currentPage() : undefined;
  const document = draft?.document;
  const pages = document === undefined ? [] : watchPagesOf(host.contextPages(document));
  // The picker's thumbnails are drawn at the edited picture's size.
  const owner = host.pictureOwnerOf(host.previewKind);
  // A phone keeps the bar to one row (Jesse, 2026-12-19): the way back
  // without its words, the devices as dots and a count, the save state as
  // its sign, and Hints in the ··· menu.
  const compact = host.stacked && host.barHost === undefined;
  return html`<div class="wa-bar pe-bar${compact ? " pe-compact" : ""}" role="group" aria-label="Page editor">
    ${host.haMenu ? html`<button class="icon tb-icon tb-menu" title="Home Assistant menu" aria-label="Home Assistant menu"
      @click=${() => host.onHaMenu?.()}>${uiIcon("menu")}</button>` : nothing}
    <button type="button" class="tb-btn tb-back pe-bar-back" title=${host.backLabel === undefined ? "Back to the Pages board" : `Back to ${host.backLabel}`} @click=${() => host.leave()}>${uiIcon("left")}<span>${host.backLabel ?? "All pages"}</span></button>
    ${page === undefined ? nothing : html`<span class="pe-bar-div" aria-hidden="true"></span>
      ${renderPagePicker(host, page, pages, owner)}
      ${renderBarTicks(host, page)}`}
    <span class="spacer"></span>
    <div class="pe-bar-right">
      ${page === undefined || !host.editableTilePage(page) ? nothing
        : html`<button type="button" class="tb-btn pe-bar-add" title="Add a tile to this page" aria-label="Add a tile"
            @click=${() => host.openAddTile()}>${uiIcon("plus")}<span>Add a tile</span></button>`}
      ${compact || page === undefined ? nothing : host.copyPageWays.map((way) => html`<button type="button" class="tb-btn pe-bar-copy" title="A new page with the same tiles, arranged for that screen. After that they are two pages."
            @click=${() => host.copyPageOver(way.kind)}>${uiIcon(kindIcon(way.kind))}<span>${way.word}</span></button>`)}
      <span class="pe-bar-div" aria-hidden="true"></span>
      ${draft === undefined ? nothing : html`${renderUndoRedo({ canUndo: draft.canUndo, canRedo: draft.canRedo, onUndo: () => host.undo(), onRedo: () => host.redo() })}
        ${renderSaving(host, draft)}`}
      ${renderTopMenu(host, draft)}
      ${compact ? nothing : renderHintsButton(host.helpOn, () => toggleHints(host))}
      ${host.barActions}
    </div>
  </div>`;
}

/** Saved, or where it stands, with "Put the page back" behind it. */
function renderSaving(host: EditorTopHost, draft: WatchPagesDraft): TemplateResult {
  const run = (fn: () => void) => () => { host.saveMenuOpen = false; fn(); };
  return renderAutosave({
    words: host.saves.words,
    open: host.saveMenuOpen,
    onToggle: () => { host.saveMenuOpen = !host.saveMenuOpen; },
    onNow: host.saves.state === "saved" ? undefined : run(() => void host.save()),
    onPutBack: draft.canPutBack ? run(() => host.saves.putBack()) : undefined,
  });
}

function toggleHints(host: EditorTopHost): void {
  host.helpOn = !host.helpOn;
  setHintsOn(host.helpOn);
}

/**
 * The ··· menu: what the preview is drawn on and the page's facts, as a
 * line at its top ("Jesse's Watch · 4 tiles · 8 rows · 46 mm"), then
 * Select all tiles, and Duplicate and Delete for the picked tile (or every
 * picked tile).
 */
export function renderTopMenu(host: EditorTopHost, draft: WatchPagesDraft | undefined): TemplateResult | typeof nothing {
  if (draft === undefined) return nothing;
  const open = host.topMenuOpen;
  const run = (fn: () => void) => () => { host.topMenuOpen = false; fn(); };
  // Select all needs two tiles to make a pick of several, and a page drawn
  // to edit.
  const page = open ? host.currentPage() : undefined;
  const selectable = page === undefined || isSmartWatchPage(page) || isMapWatchPage(page) || host.editingOff(page) ? 0 : host.readingIds(page).length;
  const tile = page === undefined || host.selectedTileId === undefined ? undefined : host.tileOn(page, host.selectedTileId);
  const owner = host.pictureOwnerOf(host.previewKind);
  const facts = page === undefined ? undefined : pageFacts(host, page, owner);
  const acts = page === undefined ? undefined : tileActs(host, page, tile);
  return html`<span class="side-menu pe-top-menu">
    <button class="tb-btn tb-more" aria-haspopup="menu" aria-expanded=${open ? "true" : "false"} aria-label="More actions" title="More"
      @click=${() => { host.topMenuOpen = !open; }}>···</button>
    ${open ? html`<div class="pop-menu side-pop pe-menu" role="menu" aria-label="More actions">
      ${facts === undefined ? nothing : html`<div class="pe-menu-facts" title=${facts.title}>
        ${facts.device === undefined ? nothing : html`<b class="pe-watch-crumb">${facts.device}</b>`}
        <span>${facts.facts.join(" · ")}</span>
      </div>`}
      <button class="row pe-select-all" role="menuitem" ?disabled=${selectable < 2}
        title=${`Pick every tile on this page (${MOD}A)`}
        @click=${run(() => host.selectAll())}>Select all tiles</button>
      ${acts === undefined ? nothing : html`
        <button class="row pe-menu-dup" role="menuitem" ?disabled=${acts.dupRefusal !== undefined} title=${acts.dupRefusal ?? acts.dupLabel}
          @click=${run(() => host.duplicateTile())}>${acts.dupLabel}</button>
        <button class="row pe-menu-del" role="menuitem" ?disabled=${acts.delRefusal !== undefined}
          title=${acts.delRefusal ?? `${acts.delLabel} (Delete or Backspace)`}
          @click=${run(() => host.deleteTile())}>${acts.delLabel}</button>`}
      ${!host.hasVersions ? nothing : html`<button class="row pe-menu-versions" role="menuitem" title=${PAGE_VERSIONS_WORDS.hint}
        @click=${run(() => host.openVersions())}>${PAGE_VERSIONS_WORDS.title}…</button>`}
      ${page === undefined || host.copyEntry(page) === undefined ? nothing : html`<button class="row pe-menu-copy" role="menuitem"
        ?disabled=${!host.canCopyPage}
        title=${!host.canCopyPage ? COPY_NEEDS_TWO_TEXT : "Make a copy of this page for some of its devices, to change on its own"}
        @click=${run(() => host.openCopy())}>Make a copy…</button>`}
      ${page === undefined ? nothing : host.copyPageWays.map((way) => html`<button class="row pe-menu-over" role="menuitem"
        title="A new page with the same tiles, arranged for that screen"
        @click=${run(() => host.copyPageOver(way.kind))}>${way.word}…</button>`)}
      ${page === undefined || isSystemWatchPage(page) ? nothing : html`<button class="row pe-menu-share" role="menuitem"
        title="This page as text, to send to someone else"
        @click=${run(() => host.openShare())}>Share page…</button>`}
      ${host.stacked && host.barHost === undefined ? html`<button class="row pe-menu-hints" role="menuitemcheckbox" aria-checked=${host.helpOn ? "true" : "false"}
        title="Hints on the stage and under the settings" @click=${run(() => toggleHints(host))}>${host.helpOn ? "Hide hints" : "Show hints"}</button>` : nothing}
    </div>` : nothing}
  </span>`;
}

/**
 * What the preview is drawn on and the page's facts, for the ··· menu's
 * top line: the name of the device the picture is drawn for
 * (`pictureOwnerOf`), then "6 tiles · 16 rows · 46 mm"
 * (a smart page names itself as the watch does, from its fill), and the
 * longer words for its tooltip where the size needs saying.
 */
function pageFacts(host: EditorTopHost, page: WatchPage, owner: OwnerSummary | undefined): { device?: string; facts: string[]; title: string } {
  const phoneLayout = host.phoneLayoutOf(owner, page);
  const phone = phoneLayout !== undefined;
  const found = phone ? undefined : caseForScreenSize(owner?.screen_size);
  const watchCase = found ?? REFERENCE_CASE;
  const facts = smartStageFacts(page, host.previewStates())
    ?? [plural(watchPageTiles(page).length, "tile", "tiles"), plural(watchPageExtent(page), "row", "rows")];
  facts.push(phoneLayout === undefined ? watchCase.label : phoneLayout.model.label);
  const androidPhone = phoneLayout !== undefined && isAndroidPhoneModel(phoneLayout.model);
  const pad = phoneLayout?.model.pad === true;
  if (isHiddenWatchPage(page)) facts.push(phone ? (androidPhone ? "hidden on the phone" : pad ? "hidden on the iPad" : "hidden on the iPhone") : "hidden on the watch");
  const title = phone ? (androidPhone ? ANDROID_PHONE_FRAME_TEXT : pad ? PAD_FRAME_TEXT : PHONE_FRAME_TEXT) : found === undefined ? `${watchCase.label}, this watch's size is not known` : facts.join(" · ");
  return { ...(owner === undefined ? {} : { device: watchName(owner, host.watches) }), facts, title };
}

/**
 * Duplicate and Delete for the picked tile, or for every picked tile with
 * several, with the reason each is refused: what the canvas head's two
 * buttons offered, now in the ··· menu.
 */
export function tileActs(host: EditorTopHost, page: WatchPage, tile: WatchPageTile | undefined): { dupLabel: string; dupRefusal?: string; delLabel: string; delRefusal?: string } {
  const picked = host.multiPicked ? host.pickedIds(page) : [];
  const many = picked.length >= 2 ? `${picked.length} tiles` : undefined;
  const dupRefusal = many !== undefined
    ? (host.copyableCount(page, picked) > 0 ? undefined : "None of these tiles can be copied here.")
    : tile === undefined ? "Select a tile to duplicate it." : host.duplicateRefusal(page, tile);
  const delRefusal = tile === undefined ? "Select a tile to remove it."
    : host.busy || host.editingOff(page) ? `Turn off ${host.viewName} to remove a tile.`
    : undefined;
  return {
    dupLabel: many !== undefined ? `Duplicate ${many}` : "Duplicate tile",
    ...(dupRefusal === undefined ? {} : { dupRefusal }),
    delLabel: many !== undefined ? `Remove ${many}` : "Remove tile",
    ...(delRefusal === undefined ? {} : { delRefusal }),
  };
}

// ── the columns ────────────────────────────────────────────────────────

/** Measure the host, not the window: the Home Assistant sidebar changes
 * the editor's width without changing the window's. Its height caps the
 * stage and the cards, which scroll on their own past it. */
export function watchSize(host: EditorTopHost): void {
  if (typeof ResizeObserver === "undefined") return;
  host.sizeObserver ??= new ResizeObserver((entries) => {
    for (const entry of entries) {
      if (entry.target !== host) {
        host.measureTop(entry.target as HTMLElement);
        continue;
      }
      const box = entry.contentRect;
      if (Math.abs(box.width - host.hostWidth) >= 1) host.hostWidth = box.width;
      host.style.setProperty("--pe-host-h", `${host.clientHeight}px`);
    }
  });
  host.sizeObserver.observe(host);
  host.observeTop();
}

/** "Watch", "iPhone", "iPad" or "Phone": what the open page is drawn for. */
function kindTitle(host: EditorTopHost): string {
  return atStart(kindWord(host.previewKind, host.linkDevices));
}

/**
 * The page's head in the editor bar: the small grid button that opens the
 * switcher's popover (`renderPickerPopover`: every page in the library as a
 * card with its picture, to open another in this editor or copy this one),
 * the page's name as a text field in place (`renderNameInPlace`), whether it
 * is a watch's page or a phone's, and how many tiles it holds (which devices
 * show it is the chips beside it).
 */
export function renderPagePicker(host: EditorTopHost, page: WatchPage, pages: readonly WatchPage[], owner: OwnerSummary | undefined): TemplateResult {
  const name = watchPageName(page);
  const tiles = watchPageTiles(page).length;
  const what = isSmartWatchPage(page) ? AUTO_PAGE_WORDS.kind : isMapWatchPage(page) ? WATCH_MAP_PAGE_WORDS.kind : plural(tiles, "tile", "tiles");
  const open = host.pickerOpen;
  return html`<div class="pe-pp-wrap">
      ${renderSwitcherButton({ open, title: "Pick a page to edit, or make one", label: `Switch page. Editing ${name}`, onClick: () => host.togglePicker() })}
      ${open ? renderPickerPopover(host, page, pages, owner) : nothing}
    </div>
    ${renderNameInPlace(host.nameField(page))}
    <span class="pe-bar-kind">${uiIcon(kindIcon(host.previewKind))}<span>${kindTitle(host)} page</span></span>
    ${renderBarMeta(what)}`;
}

/**
 * The switcher's popover: "Pick a page to edit" with the page count and a
 * find field (by name), the library's pages for the same kind of device as
 * cards in its order, each with its picture, its name and the devices it is on, the open
 * one tagged Editing, then New page; under them Duplicate for the open page
 * and Open the Pages board.
 */
function renderPickerPopover(host: EditorTopHost, page: WatchPage, pages: readonly WatchPage[], owner: OwnerSummary | undefined): TemplateResult {
  const openId = host.item?.id ?? watchPageId(page);
  const lib = host.lib.library;
  const items = lib === undefined ? [] : pagesOfKind(lib, host.previewKind);
  // The open page from the draft, so its card shows the edits; in its own
  // place, or first when the library does not list it yet (a page just made).
  type Card = { id: string; page: WatchPage; name: string; sub: string };
  const own: Card = {
    id: openId, page, name: watchPageName(page),
    sub: pageDevicesText(host.pageDeviceNames()),
  };
  const cards: Card[] = items.map((entry) => (sameId(entry.id, openId) ? own : {
    id: entry.id, page: pageAsKind(entry.item as WatchPage, host.previewKind), name: entry.name,
    sub: pageDevicesText(entry.owners.map((o) => host.deviceName(o))),
  }));
  if (!cards.includes(own)) cards.unshift(own);
  const find = host.pickerFind.trim().toLowerCase();
  const shown = find === "" ? cards : cards.filter((c) => c.name.toLowerCase().includes(find));
  const screen = host.screenOf(owner);
  const makeRefusal = host.pickerMakeRefusal();
  return html`<div class="pe-pp-pop" role="dialog" aria-label="Switch page">
    <div class="pe-pp-top">
      <strong>Pick a page to edit</strong>
      <span class="pe-pp-count">${plural(cards.length, "page", "pages")}</span>
      <input type="search" class="pe-pp-find" placeholder="Find a page" aria-label="Find a page" .value=${live(host.pickerFind)}
        @input=${(e: Event) => { host.pickerFind = (e.target as HTMLInputElement).value; }}
        @keydown=${(e: KeyboardEvent) => host.onPickerFindKey(e)} />
    </div>
    <div class="pe-pp-grid" role="group" aria-label="Pages" @keydown=${(e: KeyboardEvent) => host.onPickerGridKey(e)}>
      ${repeat(shown, (c) => c.id.toUpperCase(), (c) => {
        const current = sameId(c.id, openId);
        return html`<button type="button" class="pe-pp-card ${current ? "on" : ""}" data-pick-page=${c.id}
          aria-current=${current ? "true" : "false"} title=${current ? `Editing ${c.name}` : `Open ${c.name}`}
          @click=${() => host.openPickedPage(c.id)}>
          ${host.renderPageThumb(c.page, pages, screen, CARD_THUMB_W)}
          <span class="pe-pp-card-name">${c.name}</span>
          <span class="pe-pp-card-sub">${c.sub}</span>
          ${current ? html`<span class="pe-pp-tag">Editing</span>` : nothing}
        </button>`;
      })}
      <button type="button" class="pe-pp-card pe-pp-new" ?disabled=${makeRefusal !== undefined}
        title=${makeRefusal ?? "An empty page in the library, on no device yet"} @click=${() => void host.newPickedPage()}>
        <span class="pe-pp-plus" aria-hidden="true">${uiIcon("plus")}</span><span class="pe-pp-card-name">New page</span>
      </button>
    </div>
    ${shown.length === 0 ? html`<p class="pe-pp-none">No page's name has "${host.pickerFind.trim()}" in it.</p>` : nothing}
    <div class="pe-pp-foot">
      <button type="button" class="pe-btn pe-pp-dup" ?disabled=${makeRefusal !== undefined}
        title=${makeRefusal ?? "A copy of this page as it is now, in the library, on no device yet"}
        @click=${() => void host.duplicatePage()}>${uiIcon("duplicate")}<span>Duplicate</span></button>
      <button type="button" class="pe-link pe-pp-board" @click=${() => { host.closePicker(false); host.onBack?.(); }}>Open the Pages board</button>
    </div>
  </div>`;
}
