// The settings sheet of a one column editor: the bar at its foot with the
// picked tile, the grabber that is dragged between the two heights, and the
// stage scrolled so the picked tile stays in view over it.
//
// Functions of the element (`EditorSheetHost`), which holds the sheet's state
// beside the selection it follows.

import { html, nothing, type TemplateResult } from "lit";
import { uiIcon } from "../ui-icons.js";
import { sameWatchId } from "./edit.js";
import { type WatchPage, type WatchPageTile, tileEntityId, tileKind, tileKindLabel, watchPagesOf } from "./model.js";
import { watchPreviewTileLabel } from "./preview.js";
import { plural, tileIdOf } from "./editor-shared.js";
import { type EditorTilePicturesHost, renderLookStateFace } from "./editor-tile-pictures.js";
import type { WaPageEditor } from "./page-editor.js";

/** What the sheet reads and sets on `<wa-page-editor>`. */
export type EditorSheetHost = Pick<WaPageEditor,
  | "addTileOpen" | "barHost" | "clientHeight" | "currentPage" | "draft" | "editableTilePage" | "endCoach"
  | "hass" | "multiPicked" | "openAddTile" | "pickedIds" | "pickerCatalog" | "readingIds" | "renderRoot"
  | "scrollBy" | "selectTile" | "selectedTileId" | "sheetDragEnd" | "sheetFull" | "sheetPeek"
  | "sheetTileShown" | "stacked" | "style" | "tileButton" | "tileOn" | "toggleAttribute" | "topHeight"> & EditorTilePicturesHost;

/** The settings sheet's tile, in its bar, on a one column editor. */
const SHEET_TILE_BOX = { width: 60, height: 40 } as const;

/** The sheet as a bar at the foot only, CSS px. */
const SHEET_PEEK = 74;

/** The settings sheet's half height, as a share of the editor's, and the
 * least it is: the stage keeps the rest. */
const SHEET_HALF = 0.56;
const SHEET_HALF_MIN = 280;
/** The gap over the sheet, its top margin in `editorStackStyles`. */
const SHEET_GAP = 12;
/** Room left under the picked tile when the sheet is half up: above the
 * sheet the stage shows that tile and little else (Jesse, 2026-12-19). */
const SHEET_TILE_ROOM = 14;

// ── the settings sheet (a phone) ───────────────────────────────────────

/**
 * Whether the settings are a sheet over the stage (Jesse's pick B,
 * 2026-12-19): on a one column editor while a tile, a pick of several or
 * Add a tile is open. The stage stays in sight above it, so a change shows
 * on the tile at once; the page's own settings stay under the stage.
 */
export function sheetOn(host: EditorSheetHost, page: WatchPage): boolean {
  if (!host.stacked || host.barHost !== undefined) return false;
  if (host.addTileOpen) return true;
  return host.selectedTileId !== undefined && host.tileOn(page, host.selectedTileId) !== undefined;
}

/** The sheet's half and full heights, CSS px, from the editor's. Full
 * reaches up to the bar, less the gap the sheet keeps over the stage.
 * Half leaves the picked tile in sight under the bar and no more (the tile
 * is brought up there, `followSheet`); with no tile, Add a tile, it is a
 * share of the editor. */
function sheetHeights(host: EditorSheetHost): { half: number; full: number } {
  const full = Math.max(SHEET_HALF_MIN, host.clientHeight - host.topHeight - SHEET_GAP);
  const id = host.addTileOpen ? undefined : host.selectedTileId;
  const tile = id === undefined ? null : host.tileButton(id);
  const tileH = tile === null ? 0 : Math.ceil(tile.getBoundingClientRect().height);
  const half = tileH > 0 ? full - tileH - SHEET_TILE_ROOM : Math.round(host.clientHeight * SHEET_HALF);
  return { half: Math.min(full, Math.max(SHEET_HALF_MIN, half)), full };
}

/** The sheet is a bar at the foot: a tile was picked for the person. */
export function sheetPeeking(host: EditorSheetHost): boolean {
  return host.sheetPeek && !host.addTileOpen && !host.multiPicked;
}

/** Bring the sheet up from its bar. */
function openSheet(host: EditorSheetHost): void {
  host.sheetPeek = false;
  host.endCoach();
}

/** In the sheet, go to a part of the tile's settings. */
function sheetJump(host: EditorSheetHost, selector: string): void {
  const column = host.renderRoot.querySelector<HTMLElement>(".pe-layout > .column.inspector");
  const to = column?.querySelector<HTMLElement>(selector);
  if (column === null || column === undefined || to === null || to === undefined) return;
  const bar = column.querySelector<HTMLElement>(".pe-sheet-bar");
  const reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
  const top = column.scrollTop + to.getBoundingClientRect().top - column.getBoundingClientRect().top - (bar?.offsetHeight ?? 0) - 8;
  column.scrollTo({ top: Math.max(0, top), behavior: reduced ? "auto" : "smooth" });
}

/** Close the sheet: Add a tile closes, else the tile is let go. */
function closeSheet(host: EditorSheetHost): void {
  host.sheetFull = false;
  host.sheetPeek = false;
  if (host.addTileOpen) host.addTileOpen = false;
  else host.selectTile(undefined);
}

/**
 * The sheet's bar, which stays at its top while the settings scroll: the
 * grabber (a press makes the sheet taller or shorter, a drag moves it and
 * a drag down closes it), then the tile, small and live, with its name,
 * Add a tile, the tiles before and after it in reading order, and Close.
 */
export function renderSheetBar(host: EditorSheetHost, page: WatchPage, tile: WatchPageTile | undefined): TemplateResult {
  const adding = host.addTileOpen;
  const picked = host.multiPicked ? host.pickedIds(page) : [];
  const one = !adding && picked.length < 2 ? tile : undefined;
  const ids = one === undefined ? [] : host.readingIds(page);
  const at = one === undefined ? -1 : ids.findIndex((id) => sameWatchId(id, tileIdOf(one)));
  const wide = adding || page === undefined ? undefined : host.levels.title(page);
  const name = adding ? "Add a tile"
    : wide !== undefined ? wide
    : picked.length >= 2 ? plural(picked.length, "tile", "tiles")
    : one === undefined ? ""
    : watchPreviewTileLabel(one, { states: host.hass?.states, pages: host.draft === undefined ? [] : watchPagesOf(host.draft.document), catalog: host.pickerCatalog })
      || tileKindLabel(tileKind(tileEntityId(one)));
  const step = (by: number) => {
    const next = ids[at + by];
    if (next !== undefined) host.selectTile(next);
  };
  const full = host.sheetFull;
  // As a bar at the foot: the tile, its name and Edit, which brings the
  // sheet up. A press on the grabber does the same.
  if (sheetPeeking(host) && one !== undefined) {
    return html`<div class="pe-sheet-bar peek" @pointerdown=${(e: PointerEvent) => onSheetGrab(host, e)}>
      <button type="button" class="pe-sheet-grab" aria-label="Open the tile's settings" title="Open the tile's settings"
        @click=${() => { if (Date.now() - host.sheetDragEnd > 300) openSheet(host); }}><i aria-hidden="true"></i></button>
      <div class="pe-sheet-row">
        <span class="pe-pin-pic" aria-hidden="true">${renderLookStateFace(host, page, one, undefined, SHEET_TILE_BOX)}</span>
        <b class="pe-sheet-name">${name}</b>
        <button type="button" class="pe-sheet-edit" title="Open this tile's settings" @click=${() => openSheet(host)}>Edit</button>
      </div>
    </div>`;
  }
  const jumps: readonly (readonly [string, string])[] = one === undefined ? [] : [
    ["The tile", ".ts-tab-head"], ["What it does", '.ff[data-fit="tile-fold:tap"]'], ["How it looks", '.ff[data-fit="tile-fold:look"]'],
  ];
  return html`<div class="pe-sheet-bar" @pointerdown=${(e: PointerEvent) => onSheetGrab(host, e)}>
    <button type="button" class="pe-sheet-grab" aria-label=${full ? "Make the settings shorter" : "Make the settings taller"}
      title=${full ? "Shorter, to see the page" : "Taller, for more settings"}
      @click=${() => { if (Date.now() - host.sheetDragEnd > 300) host.sheetFull = !full; }}><i aria-hidden="true"></i></button>
    ${jumps.length === 0 ? nothing : html`<nav class="pe-sheet-jump" aria-label="Go to a part of the settings">
      ${jumps.map(([label, to]) => html`<button type="button" class="pe-sheet-j" @click=${() => sheetJump(host, to)}>${label}</button>`)}
    </nav>`}
    <div class="pe-sheet-row">
      ${one === undefined ? nothing : html`<span class="pe-pin-pic" aria-hidden="true">${renderLookStateFace(host, page, one, undefined, SHEET_TILE_BOX)}</span>`}
      <b class="pe-sheet-name">${name}</b>
      ${adding || !host.editableTilePage(page) ? nothing : html`<button type="button" class="pe-sheet-btn pe-sheet-add" title="Add a tile to this page" aria-label="Add a tile"
        @click=${() => host.openAddTile()}>${uiIcon("plus")}</button>`}
      ${at < 0 ? nothing : html`<button type="button" class="pe-sheet-btn" title="The tile before" aria-label="The tile before"
          ?disabled=${at <= 0} @click=${() => step(-1)}>${uiIcon("left")}</button>
        <button type="button" class="pe-sheet-btn" title="The tile after" aria-label="The tile after"
          ?disabled=${at >= ids.length - 1} @click=${() => step(1)}>${uiIcon("right")}</button>`}
      <button type="button" class="pe-sheet-btn pe-sheet-close" title=${adding ? "Close Add a tile" : "Back to the page (Esc)"} aria-label="Close"
        @click=${() => closeSheet(host)}>${uiIcon("close")}</button>
    </div>
  </div>`;
}

/** A press on the sheet's bar, away from its buttons (the grabber
 * aside), drags the sheet. Let go, it settles at half or full height, or
 * closes when dragged well under half. */
function onSheetGrab(host: EditorSheetHost, e: PointerEvent): void {
  if (e.button !== 0 || !e.isPrimary) return;
  const target = e.target as Element;
  if (target.closest("button:not(.pe-sheet-grab)") !== null) return;
  const sheet = (e.currentTarget as HTMLElement).closest<HTMLElement>(".column.inspector");
  if (sheet === null) return;
  const startY = e.clientY;
  const startH = sheet.getBoundingClientRect().height;
  const { half, full } = sheetHeights(host);
  let moved = false;
  const move = (m: PointerEvent) => {
    if (m.pointerId !== e.pointerId) return;
    const dy = m.clientY - startY;
    if (!moved && Math.abs(dy) < 6) return;
    moved = true;
    sheet.classList.add("dragging");
    sheet.style.height = `${Math.round(Math.max(96, Math.min(full, startH - dy)))}px`;
  };
  const end = (u: PointerEvent) => {
    if (u.pointerId !== e.pointerId) return;
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", end);
    window.removeEventListener("pointercancel", end);
    if (!moved) return;
    host.sheetDragEnd = Date.now();
    const height = sheet.getBoundingClientRect().height;
    sheet.classList.remove("dragging");
    sheet.style.removeProperty("height");
    if (u.type === "pointercancel") return;
    if (sheetPeeking(host)) {
      // Pulled up from the bar at the foot: open, at the height let go at.
      if (height > SHEET_PEEK + 40) {
        openSheet(host);
        host.sheetFull = height > (half + full) / 2;
      }
      return;
    }
    if (height < half * 0.62) closeSheet(host);
    else host.sheetFull = height > (half + full) / 2;
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", end);
  window.addEventListener("pointercancel", end);
}

/**
 * After a draw: say on the host whether the sheet is up and how tall, for
 * its rules and for the scroll padding that keeps a tile brought into view
 * clear of it, and bring a newly picked tile into view above it.
 */
export function followSheet(host: EditorSheetHost): void {
  const page = host.currentPage();
  const on = page !== undefined && sheetOn(host, page);
  const { half, full } = sheetHeights(host);
  host.toggleAttribute("sheeted", on);
  const peek = on && sheetPeeking(host);
  host.style.setProperty("--pe-sheet-h", `${peek ? SHEET_PEEK : host.sheetFull ? full : half}px`);
  if (!on) host.sheetFull = false;
  // A tile waiting in the bar at the foot is not brought up: the page
  // stays where it is until its settings are opened.
  const id = on && !peek && !host.addTileOpen ? host.selectedTileId : undefined;
  if (id === host.sheetTileShown) return;
  host.sheetTileShown = id;
  if (id === undefined) return;
  const reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
  // Up under the bar, where the half sheet leaves it room. The editor is
  // scrolled itself: scrollIntoView also slid the whole page up in Safari
  // on an iPhone, taking the panel's tabs off the top and leaving a blank
  // under the sheet (Jesse, 2026-12-19).
  requestAnimationFrame(() => {
    const tile = host.tileButton(id);
    const bar = host.renderRoot.querySelector<HTMLElement>(".pe-top");
    if (tile === null || bar === null) return;
    const by = tile.getBoundingClientRect().top - bar.getBoundingClientRect().bottom - 4;
    if (Math.abs(by) >= 1) host.scrollBy({ top: by, behavior: reduced ? "auto" : "smooth" });
  });
}
