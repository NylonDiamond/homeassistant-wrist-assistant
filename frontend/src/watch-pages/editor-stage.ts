// The page editor's stage: the devices with the page on them, the grid the
// tiles are moved on with its handles and ghosts, the tools over it, and the
// Live strip under it.
//
// Functions of the element (`EditorStageHost`). The arithmetic of pixels and
// cells is `stage.ts`, a tile's own face is `preview.ts`, and the presses are
// `editor-gestures.ts`.

import { platformNounTitle } from "../device-platform.js";
import { html, nothing, type TemplateResult } from "lit";
import { live } from "lit/directives/live.js";
import { repeat } from "lit/directives/repeat.js";
import type { HassEntityState, OwnerSummary } from "../ha-api.js";
import { atStart, holdsKind, kindIcon, pageColumns } from "../page-kind.js";
import type { WaLiveStill } from "./live/still.js";
import { watchCameraLiveEntity, watchCameraRows, watchEditorLiveCameras } from "./camera-live.js";
import type { WatchTemplateRender } from "./app-model.js";
import { rangeFill } from "../form-styles.js";
import { SECTION_COLOR } from "../kinds.js";
import { REFERENCE_CASE, caseForScreenSize } from "../renderer.js";
import { type TestControl, testControlFor } from "../test-controls.js";
import { uiIcon } from "../ui-icons.js";
import { type WatchRect, type WatchResizeHandle, WATCH_EDITOR_MAX_ROWS, sameWatchId, tileRectIn } from "./edit.js";
import {
  type PlacedWatchTile,
  type WatchPage,
  type WatchPageTile,
  isMapWatchPage,
  isSmartWatchPage,
  isVirtualTileKind,
  type WatchScreen,
  tileEntityId,
  tileKind,
  tileKindLabel,
  watchPageExtent,
  watchPageHasHeader,
  watchPageId,
  watchPageName,
  watchPageTiles,
  watchPagesOf,
} from "./model.js";
import { WATCH_MAP_PAGE_WORDS } from "./map-page.js";
import { fitDrawnTile, fitPageRows, fitSmallestTile, fitsOnScreen, layoutOnFitRows } from "./fit-rows.js";
import {
  type WatchPagePreviewInput,
  renderPreviewFrame,
  renderWatchPagePreview,
  watchFitHeight,
  renderWatchScreenFold,
  renderWatchTileFace,
  watchPagePreviewScrolls,
  watchPreviewTileLabel,
  previewFramedScreenLayers,
  previewTileCornerRadius,
  renderPreviewPageTitle,
  watchEntityActive,
  watchTileHidden,
  watchTileSymbol,
} from "./preview.js";
import { watchAddThemeOf, watchKindColor } from "./tile-new.js";
import { renderWatchClock, watchPreviewLayout, watchPreviewSideInset, watchPreviewTopInset } from "./preview.js";
import { WATCH_CROWN_RATIO } from "../watch-frame.js";
import { PHONE_STAGE_ZOOM, phonePagesScreen } from "../phone-frame.js";
import { TILE_HEAD_BOX_PARTS, tileHeadPartRects } from "./tile-head.js";
import { watchTriedTile, watchTryLabel } from "./picture-choice.js";
import { watchPageTryLabel } from "./page-settings.js";
import { WATCH_ADD_MAYBE_KEY } from "./add-tile-list.js";
import { GONE_WORDS, goneTileIds, renderGoneLine, tileGone } from "./gone-tiles.js";
import { readSmartConfig } from "./smart-model.js";
import { smartSelectedRuleIndex } from "./smart-settings.js";
import {
  type StageGrid,
  rowTopPx,
  withFitRows,
  cellsPath,
  cellRectPx,
  frameScrollState,
  PAGE_ZOOM_STEPS,
  rowsOnScreen,
  saveStageWhole,
  stageGrid,
  stageRows,
  stageZoomIn,
  stageZoomLabel,
  stageZoomOut,
} from "./stage.js";
import { WATCH_BAND_RATIO, tileIdOf, IS_MAC, NO_TILES_TEXT, OPTION_KEY } from "./editor-shared.js";
import { type MoveGesture, type CarriedTile, type ResizeGesture, gesturePage } from "./editor-gestures.js";
import { PAD_WAYS, UPRIGHT_TEXT, uprightPage } from "./pad-upright.js";
import { type ClosingSpot, type OpenSpot, closingSpots, moveChanges, openSpots } from "./page-moving.js";
import type { WaPageEditor } from "./page-editor.js";

/** What the stage reads and sets on `<wa-page-editor>`. */
export type EditorStageHost = Pick<WaPageEditor,
  | "addTileOpen" | "asOnWatch" | "barDevicesOpen" | "barFold" | "barHost" | "barInlineNeed" | "behavior"
  | "busy" | "clickTile" | "coachDone" | "commitTestValue" | "currentPage" | "draft" | "drawnPageId" | "drawnScales" | "edit"
  | "editableTilePage" | "editingOff" | "editingValue" | "endCoach" | "fitZoom" | "framedPageId"
  | "gesture" | "gestures" | "goToHeadPart" | "goToTile" | "hass" | "headPartAtClick" | "helpOn" | "homeMapDoc"
  | "hoverState" | "icons" | "isPicked" | "item" | "lib" | "linkDevices" | "linkKind"
  | "levels" | "liveStates" | "memoIcons" | "movePage" | "moves" | "multiPicked" | "narrow" | "onTilePointerDown" | "openAddTile" | "pageTray"
  | "peekStageTile" | "phoneLayoutOf" | "phonePlatform" | "phoneWord" | "phones" | "photoGlow" | "photoOn"
  | "photoOnMask" | "photoSize" | "photoUrl" | "pickTileWithNoId" | "pickerCatalog"
  | "pictureOwnerOf" | "pressedSelected" | "previewKind" | "previewStates" | "renderFitState" | "renderRoot"
  | "renderTileGapChoice" | "requestUpdate" | "revealTile" | "screenLookVersion" | "screenNames"
  | "scrub" | "selectTile" | "selectedPageId" | "selectedSmartRuleId" | "selectedTileId"
  | "setLive" | "setTestValue" | "setZoom" | "shown" | "stacked" | "stageFit" | "stageGeom"
  | "stageHoverTileId" | "stageScale" | "stageToast" | "closeToast" | "swallowTileClick" | "templateRenders" | "testStates" | "testedIds"
  | "tileOn" | "uiState" | "untickAsk" | "updateComplete" | "upright" | "uprightOn" | "viewName" | "wholePage" | "zoom">;

const STAGE_WATCH_END_TEXT = "The mark beside the watch shows where its screen ends. The page scrolls on below it.";
const stagePhoneEndText = (phone: string) => `The mark beside the ${phone} shows where its screen ends. The page scrolls on below it.`;

/** Why the watch leaves a tile out right now, for the stage's tag: "off" for
 * a tile set to hide while its own entity is off, "rule" for a Show tile
 * condition or template; undefined while it shows. */
export type StageHiddenReason = "off" | "rule";

/**
 * Why `watchTileHidden` leaves the tile out under `states` and `templates`,
 * or undefined when it shows. Hide when off counts as "off" only when that
 * is what hides it; a tile its Only when or template hides too still says
 * the rule hides it once its entity is on again.
 */
export function stageHiddenReason(
  tile: WatchPageTile,
  states: Readonly<Record<string, HassEntityState>>,
  templates?: ReadonlyMap<string, WatchTemplateRender>,
): StageHiddenReason | undefined {
  if (!watchTileHidden(tile, states, templates)) return undefined;
  const entityId = tileEntityId(tile);
  return tile.hideWhenInactive === true && entityId !== "" && !watchEntityActive(entityId, states) ? "off" : "rule";
}

/** The stage's tag on a hidden tile. */
export function stageHiddenText(reason: StageHiddenReason): string {
  return reason === "off" ? "Hidden while off" : "Hidden by a rule";
}

const HANDLES: readonly WatchResizeHandle[] = ["left", "right", "top", "bottom", "bottomRight"];

/** The handles a selected tile shows: every side and the corner, but no left
 * one on a tile that begins at the page's left edge, and on one a cell and a
 * half across or less only the right one, where two would cover it; the same
 * for the top. None on a header, which is always the page's whole width. */
function shownHandles(tile: WatchPageTile, box: { width: number; height: number }, grid: StageGrid, dragged?: WatchResizeHandle): WatchResizeHandle[] {
  if (tileKind(tileEntityId(tile)) === "divider") return [];
  const noLeft = tileRectIn(tile, grid.columns).col === 0 || box.width < grid.unit * 1.6;
  const noTop = box.height < grid.unit * 1.6;
  // The handle being dragged stays, wherever the tile goes: it holds the
  // pointer capture, and losing it would end the drag.
  return HANDLES.filter((h) => h === dragged || (!(h === "left" && noLeft) && !(h === "top" && noTop)));
}

/** Where a tile is drawn on the edit grid: as stored, but one stored past
 * the last row is pulled up and cut to fit, as the phone's editor draws it
 * (`clampedRenderableItem`), so the stage never grows a million rows. */
function drawnRect(rect: WatchRect): WatchRect {
  if (rect.row + rect.rowSpan <= WATCH_EDITOR_MAX_ROWS) return rect;
  const rowSpan = Math.min(WATCH_EDITOR_MAX_ROWS, rect.rowSpan);
  return { ...rect, rowSpan, row: Math.max(0, Math.min(rect.row, WATCH_EDITOR_MAX_ROWS - rowSpan)) };
}

/** How long the edge handles are: four tenths of the side, 8 to 20 pixels,
 * so even a one cell tile shows its handles apart from the corner. */
function handleSizes(box: { width: number; height: number }): string {
  const along = (side: number) => Math.round(Math.max(8, Math.min(20, side * 0.4)));
  return `--pe-hv:${along(box.height)}px;--pe-hh:${along(box.width)}px;`;
}

/**
 * The canvas card: the stage alone, with no head (the editor bar over it
 * holds the page's name, devices, Undo and Redo, and its ··· menu the
 * page's facts and the tile's Duplicate and Delete). At its top the help
 * while Help is on; in the middle the device, as large as the stage holds
 * (`stageDrawing`), with a dashed + Add tile spot where a new tile lands
 * (`openSpots`), in a frame its page scrolls inside unless Show whole
 * page is on (`renderDevice`); at its foot one floating bar
 * (`renderStageTools`: the picked tile's states to try, the zoom, Fit and
 * Live preview).
 */
export function renderStage(host: EditorStageHost, page: WatchPage, pages: readonly WatchPage[], owner: OwnerSummary | undefined, tile: WatchPageTile | undefined): { canvas: TemplateResult; settings: TemplateResult[] } {
  // An iPhone is drawn as an iPhone, its page laid out in the pages screen's
  // pages area (`phone-frame.ts`), at half the watch's zoom so the taller
  // phone fits the same stage.
  const upright = host.uprightOn;
  const phoneLayout = host.phoneLayoutOf(owner, page, upright);
  const phone = phoneLayout !== undefined;
  const screen = phoneLayout === undefined ? (caseForScreenSize(owner?.screen_size) ?? REFERENCE_CASE).screen : phonePagesScreen(phoneLayout);
  const smart = isSmartWatchPage(page);
  // A map page is drawn, never edited, on the stage: its one tile moves
  // nowhere and is changed in the page's Map card.
  const map = !smart && isMapWatchPage(page);
  const tiles = watchPageTiles(page).length;
  const config = readSmartConfig(page);
  const states = host.previewStates();
  const headers = !smart && !map && watchPageHasHeader(page);
  const asOnWatch = headers && host.asOnWatch;
  const scale = phone ? host.stageScale * PHONE_STAGE_ZOOM : host.stageScale;
  const input: WatchPagePreviewInput = {
    page: upright ? uprightPage(page) : page, pages, screen, states, home: host.hass, icons: host.icons, scale, catalog: host.pickerCatalog, templates: host.templateRenders,
    // The watch's own settings, for its page dots and its page title mode.
    behavior: host.behavior,
    // The look of the newest device of the kind that shows the page.
    appVersion: host.screenLookVersion(host.previewKind),
    ...(phoneLayout === undefined ? {} : { phone: phoneLayout }),
    // Live off: every tile lit, as the page looks in use, but for a state
    // being tried in the Live strip. A smart page is always live.
    stateMode: host.liveStates ? "live" : "all-on",
    testedIds: host.testedIds(),
    // The tiles' icon photos (the page's own photo is drawn apart, below).
    photo: host.photoUrl,
    photoSize: host.photoSize,
    photoGlow: host.photoGlow,
    photoOn: host.photoOn,
    photoOnMask: host.photoOnMask,
  };
  // The home's map, for its Home map tiles.
  const homeMap = host.homeMapDoc();
  if (homeMap !== undefined) input.homeMap = homeMap;
  // An iPhone page's camera tiles play live when the Live video card's
  // switch says so (off by default, kept in this browser).
  const hass = host.hass;
  if (phoneLayout !== undefined && hass !== undefined && watchEditorLiveCameras()) {
    const rows = watchCameraRows(hass, () => host.requestUpdate());
    input.liveCameras = { hass, entityFor: (id) => watchCameraLiveEntity(rows, id) };
  }
  if (config !== undefined) {
    // The selected rule's tiles draw full, the rest faint; a click on a
    // tile selects its rule.
    input.smart = {
      rule: smartSelectedRuleIndex(config, host.selectedSmartRuleId),
      pick: (index: number) => {
        const id = config.rules[index]?.id;
        if (id !== undefined && id !== "") host.selectedSmartRuleId = id;
      },
    };
  }
  // Set again by the selected tile, if the edit screen draws one Free.
  const kind: WatchScreen = phone ? "iphone" : "watch";
  const scrolls = !smart && (asOnWatch || upright || map ? watchPagePreviewScrolls(input.page, screen, phone) : editStage(host, page, input, kind).scrolls);
  const empty = !smart && !map && !asOnWatch && !upright && tiles === 0;
  // Watch view and an empty page are statuses, said whatever Help says;
  // how to use the stage and where the screen ends are help, said only
  // while Help is on (the inspector's switch, `helpOn`).
  const status = upright ? UPRIGHT_TEXT
    : smart ? undefined
    : map ? WATCH_MAP_PAGE_WORDS.stage
    : asOnWatch ? `Shown as the ${phone ? host.phoneWord : "watch"} draws it: headers close up the rows below them. Turn off ${host.viewName} to edit.`
    : empty ? NO_TILES_TEXT
    : undefined;
  const help = !host.helpOn || smart || map || asOnWatch || upright || empty ? undefined
    : `Click a tile to change it, Shift or ${IS_MAC ? "Cmd" : "Ctrl"}-click to pick several. Drag a tile to move it: onto another tile the two trade places, between two rows it gets a row of its own, at another tile's side it sits beside it. Pull an edge or the corner to resize it. Hold ${OPTION_KEY} to keep sizes. Arrow keys move the selected tile, Shift and an arrow resize it, Tab picks the next one. Hidden tiles and spacers show with a dashed edge.`;
  const fold = scrolls && host.helpOn;
  const gone = host.editableTilePage(page) && !asOnWatch && !upright ? goneTileIds(host.hass, page) : [];
  const settings: TemplateResult[] = [];
  // One line over the dock: the note, else the picked tile's states.
  const coach = renderCoach(host, page);
  // What was just done is said in the note's place.
  const isSaid = host.stageToast !== undefined && host.gestures.hint() === undefined;
  const canvas = html`<div class="card canvas-card lit pe-canvas" aria-label="Page">
    <div class="stage-area pe-stage-area">
      <div class="pe-stage-top">${renderTryPill(host)}</div>
      ${status !== undefined || help !== undefined || fold || gone.length > 0 ? html`<div class="under pe-under">
        ${gone.length === 0 ? nothing : renderGoneLine(gone, host.selectedTileId, (id) => host.goToTile(id))}
        ${status !== undefined ? html`<span class="tail">${status}</span>` : nothing}
        ${help !== undefined ? html`<span class="tail pe-hint">${help}</span>` : nothing}
        ${fold ? html`<span class="tail pe-fold-text">${phone ? stagePhoneEndText(host.phoneWord) : STAGE_WATCH_END_TEXT}</span>` : nothing}
      </div>` : nothing}
      <div class="pe-stage-body">
        ${renderDevice(host, page, input, kind, smart || map || asOnWatch || upright ? renderWatchPagePreview(input) : renderEditScreen(host, page, input, kind), settings)}
      </div>
      ${renderStageToast(host)}
      <div class="pe-dock-area${host.previewKind === "ipad" ? " pad" : ""}">
        ${isSaid ? nothing : coach}
        ${renderStageTools(host, headers, smart, phone, coach === nothing ? renderLiveStrip(host, page, tile) : nothing)}
      </div>
    </div>
  </div>`;
  return { canvas, settings };
}

/**
 * While a choice is tried in the inspector (`tryTileEdit`), a pill at
 * the stage's top naming it: "Previewing Glow: Always · click to keep". It
 * floats over the stage, so the device never moves for it, and lets the
 * pointer through.
 */
function renderTryPill(host: EditorStageHost): TemplateResult | typeof nothing {
  const label = watchTryLabel(host.uiState, host.shown) ?? watchPageTryLabel(host.uiState, host.shown, host.selectedPageId);
  return label === undefined ? nothing : html`<div class="pe-try-pill" role="status">${uiIcon("show")}<span>Previewing ${label} · click to keep</span></div>`;
}

/** The note at the stage's foot, over the dock: while a tile is held, the key that changes what it
 * does; else, for someone new to it, that a tile is clicked to edit it, gone
 * for good after the first click on a tile, or its Close. */
function renderCoach(host: EditorStageHost, page: WatchPage): TemplateResult | typeof nothing {
  const hint = host.gestures.hint();
  if (hint !== undefined) return html`<div class="pe-coach pe-coach-hint" role="note"><span>${hint}</span></div>`;
  if (host.coachDone || !host.editableTilePage(page) || watchPageTiles(page).length === 0 || host.asOnWatch || host.uprightOn) return nothing;
  if (watchTryLabel(host.uiState, host.shown) !== undefined || watchPageTryLabel(host.uiState, host.shown, host.selectedPageId) !== undefined) return nothing;
  return html`<div class="pe-coach" role="note">
    <span class="pe-coach-ic" aria-hidden="true">${uiIcon("tap")}</span>
    <span>${host.stacked ? "Tap a tile to edit it." : "Click a tile to edit it. Drag it to move it."}</span>
    <button type="button" class="pe-coach-x" aria-label="Close" title="Close" @click=${() => host.endCoach()}>${uiIcon("close")}</button>
  </div>`;
}

/** What a move or a delete just did, at the stage's foot, with the one thing
 * to do about it (`EditorMoves.toast`). */
function renderStageToast(host: EditorStageHost): TemplateResult | typeof nothing {
  const toast = host.stageToast;
  if (toast === undefined) return nothing;
  return html`<div class="pe-stage-toast" role="status"><span>${toast.text}</span>${[toast.action, toast.other].map((act) => (act === undefined ? nothing
    : html`<button type="button" @click=${() => { host.closeToast(); act.run(); }}>${act.label}</button>`))}</div>`;
}

/**
 * The stage's body: the page on the kind of device it is for. Beside the
 * settings the device stands in a frame as tall as the stage leaves it, and
 * its page scrolls inside that frame (the wheel, the trackpad, or a drag
 * near its top or foot), fading out at the foot while more is below
 * (`markFrames`); Full page in the toolbar draws it at its page's full
 * height and the stage scrolls instead. A link to add a device stands under it
 * while none shows the page (`renderAddKindLink`). A stacked
 * editor scrolls as one page, so its device is always whole and it has no
 * such button.
 */
function renderDevice(host: EditorStageHost, page: WatchPage, input: WatchPagePreviewInput, kind: WatchScreen, drawn: TemplateResult, settings: TemplateResult[]): TemplateResult {
  const names = host.screenNames();
  const w = input.screen.width * (input.scale ?? 1);
  const parts = kind === "watch" ? `--pe-band:${Math.round(w * WATCH_BAND_RATIO)}px;--pe-crown:${Math.round(w * WATCH_CROWN_RATIO)}px` : nothing;
  settings.push(renderScreenSettings(host, page, input, kind));
  const mode = host.stacked ? "" : host.wholePage ? "pe-whole" : "pe-framed";
  return html`<div class="lib-duo ${mode}"><div class="lib-duo-side ${kind}" data-screen-side=${kind}>
    <div class="pe-frame" data-frame=${kind} @scroll=${(e: Event) => onFrameScroll(host, e)}>
      <div class="pe-device ${kind}" style=${parts} @click=${(e: MouseEvent) => onDeviceClick(host, e)}>
        ${drawn}
        <span class="pe-screen-end" hidden title=${kind === "watch" ? STAGE_WATCH_END_TEXT : stagePhoneEndText(host.phoneWord)}><i></i><b>Screen 1</b></span>
      </div>
    </div>
    ${host.lib.library === undefined || host.item === undefined || names.length > 0 ? nothing : renderAddKindLink(host)}
  </div></div>`;
}

/** The device on the stage, first in its dock: a press opens its Layout. */
function renderCaption(host: EditorStageHost, kind: WatchScreen): TemplateResult {
  const word = kind === "watch" ? "watch" : host.phoneWord;
  return html`<button type="button" class="tb device-caption" title=${`${host.screenNames().join(", ") || word}. Layout`}
    aria-label=${`Layout for ${word}`} @click=${() => openLayout(host)}>
    ${uiIcon(kindIcon(host.previewKind))}<span>${kind === "watch" ? "Watch" : host.phoneWord}</span></button>`;
}

export async function openLayout(host: EditorStageHost): Promise<void> {
  // The tile gap and how the page fits are under More in the page bar; the tile picked stays picked.
  host.addTileOpen = false;
  host.pageTray = "more";
  await host.updateComplete;
  const tray = host.renderRoot?.querySelector<HTMLElement>(".pb-tray[data-tray=more]");
  tray?.querySelector("[data-layout-screen]")?.scrollIntoView({ block: "nearest" });
  host.renderRoot?.querySelector<HTMLElement>("button.pb-btn[data-tray=more]")?.focus({ preventScroll: true });
}

function renderWholeButton(host: EditorStageHost): TemplateResult {
  const whole = host.wholePage;
  return html`<button type="button" class="pe-whole-btn" aria-pressed=${whole ? "true" : "false"}
    title=${whole ? "Draw the preview in its frame again, its page scrolling inside" : "Draw the preview at its page's full height, and scroll the stage"}
    @click=${() => setWholePage(host, !whole)}><span>Full page</span></button>`;
}

/** Full page on or off, kept for the next visit.
 * The selected tile is brought back into view, in its frame or the stage. */
export function setWholePage(host: EditorStageHost, on: boolean): void {
  host.wholePage = on;
  saveStageWhole(on);
  host.gestures.cancelGestures();
  if (host.selectedTileId !== undefined) host.revealTile = true;
}

/** The device's frame scrolled: its fade follows at once, with no draw. */
function onFrameScroll(host: EditorStageHost, e: Event): void {
  const frame = e.currentTarget;
  if (frame instanceof HTMLElement) markFrame(host, frame);
}

/** Fade the foot of a scrollable preview while more remains below. */
export function markFrames(host: EditorStageHost): void {
  // Another page opens at its top, not where the last one was scrolled to.
  const page = host.currentPage();
  const id = page === undefined ? undefined : watchPageId(page);
  const turned = id !== host.framedPageId;
  host.framedPageId = id;
  for (const frame of host.renderRoot?.querySelectorAll?.<HTMLElement>(".pe-frame") ?? []) {
    if (turned) frame.scrollTop = 0;
    markFrame(host, frame);
  }
}

function markFrame(host: EditorStageHost, frame: HTMLElement): void {
  const framed = frame.closest(".lib-duo.pe-framed") !== null;
  const more = framed && frameScrollState(frame.scrollTop, frame.clientHeight, frame.scrollHeight).more;
  frame.toggleAttribute("data-more", more);
}

/**
 * A click on the device that no tile took shows the page's settings. The iPhone's top row and dock sit outside its screen,
 * which is only its pages area, so the click is taken here and the screen
 * gets the focus, as a click on it would.
 */
function onDeviceClick(host: EditorStageHost, e: MouseEvent): void {
  const inScreen = (e.target as Element | null)?.closest?.(".pe-screen") ?? null;
  if (inScreen !== null) return;
  host.selectTile(undefined);
  host.renderRoot.querySelector<HTMLElement>(".pe-screen")?.focus({ preventScroll: true });
}

/** The device's Layout, under More in the page bar: how a one screen page
 * fits it and, on an iPhone, Tile gap, sharing the preview's input. A map page says what it is
 * instead. */
function renderScreenSettings(host: EditorStageHost, page: WatchPage, input: WatchPagePreviewInput, screen: WatchScreen): TemplateResult {
  const title = host.screenNames().join(", ") || atStart(screen === "watch" ? "watch" : host.phoneWord);
  const status = isMapWatchPage(page) ? (screen === "watch" ? WATCH_MAP_PAGE_WORDS.watchDifference : WATCH_MAP_PAGE_WORDS.phoneDifference) : undefined;
  const fit = host.renderFitState(page, input, screen);
  const gap = host.renderTileGapChoice(page, screen);
  const options = status !== undefined || fit !== nothing || gap !== nothing;
  return html`<div class="pe-screen-lines" data-layout-screen=${screen}>
    <span class="lib-duo-l pe-screen-title" title=${title}>${uiIcon(kindIcon(host.previewKind))}${title}</span>
    ${options ? html`<div class="pe-dopts">
      ${status === undefined ? nothing : html`<span class="pe-screen-status">${status}</span>`}
      ${fit}
      ${gap}
    </div>` : nothing}
  </div>`;
}

/** "+ Add an iPhone" (or "+ Add a watch") while no device shows the page: it
 * opens the bar's "+ Add to a
 * device", where the device is ticked. Nothing in a home with no device of
 * that kind. */
function renderAddKindLink(host: EditorStageHost): TemplateResult | typeof nothing {
  const screen = host.previewKind;
  if (!host.linkDevices.some((d) => holdsKind(d, screen))) return nothing;
  const words = screen === "watch" ? "+ Add a watch" : screen === "ipad" ? "+ Add an iPad" : host.linkDevices.some((d) => d.kind === "iphone" && d.platform !== "android") ? "+ Add an iPhone" : "+ Add a phone";
  return html`<button type="button" class="link pe-add-kind" data-add-kind=${screen} title="Show this page on a device"
    @click=${() => openAddDevice(host)}>${words}</button>`;
}

/**
 * Folds the bar's device chips into the pill when they push the page's
 * name short or run into the bar's right side, and unfolds them once the
 * room they took is free again. The 24px between the two keeps a width
 * near the edge from flipping back and forth.
 */
export function fitBarDevices(host: EditorStageHost): void {
  const bar = (host.barHost ?? host.renderRoot).querySelector<HTMLElement>(".pe-bar");
  const right = bar?.querySelector<HTMLElement>(".pe-bar-right");
  if (bar == null || right == null) return;
  // A phone's one row has no room for the chips.
  if (bar.classList.contains("pe-compact")) {
    if (!host.barFold) host.barFold = true;
    return;
  }
  const edge = right.getBoundingClientRect().left;
  if (!host.barFold) {
    const on = bar.querySelector<HTMLElement>(".pe-bar-on.pe-bar-inline");
    if (on === null) return;
    const name = bar.querySelector<HTMLInputElement>(".pe-name-in");
    const cut = name === null ? 0 : Math.max(0, name.scrollWidth - name.clientWidth);
    const clipped = on.scrollWidth - on.clientWidth;
    const free = edge - on.getBoundingClientRect().right;
    if (cut > 1 || clipped > 1 || free < 8) {
      host.barInlineNeed = on.scrollWidth + cut;
      host.barFold = true;
    }
    return;
  }
  const pill = bar.querySelector<HTMLElement>(".pe-bar-devs-w");
  if (pill === null || host.barDevicesOpen || host.untickAsk !== undefined) return;
  const box = pill.getBoundingClientRect();
  if (edge - box.right + box.width >= host.barInlineNeed + 24) host.barFold = false;
}

/** Open the bar's "+ Add to a device" popover. */
function openAddDevice(host: EditorStageHost): void {
  if (host.barFold && !host.barDevicesOpen) {
    host.barDevicesOpen = true;
    void host.updateComplete.then(() => openAddDevice(host));
    return;
  }
  const fold = host.renderRoot.querySelector<HTMLDetailsElement>(".pe-bar-on details.lt-fold");
  if (fold === null) return;
  fold.open = true;
  fold.scrollIntoView({ block: "nearest", inline: "nearest" });
}

/**
 * The stage's dock, one floating bar centred at its foot: the picked
 * tile's states to try (`renderLiveStrip`, absent with no tile to try),
 * the device, whose Layout it opens, the zoom (out, the percent, in, and Fit), Watch view on a page with
 * headers, and the Live preview switch (with an instant hint saying what
 * off and on draw), a thin line between each group. Its words never wrap: a long tile name is cut short, and the
 * states scroll sideways when the bar runs out of room. Fit is the
 * default and fills the stage (`stageDrawing`); a step holds until Fit or
 * the editor closes.
 */
export function renderStageTools(host: EditorStageHost, headers: boolean, smart: boolean, phone = false, states: TemplateResult | typeof nothing = nothing): TemplateResult {
  const sep = html`<span class="tb-sep" aria-hidden="true"></span>`;
  const scale = host.stageScale;
  const fitting = host.zoom === undefined;
  const fit = host.stageFit.fit(host.fitZoom);
  // The percent is of the device's own points: an iPhone is drawn at
  // `PHONE_STAGE_ZOOM` of the watch's zoom.
  const shownAs = (zoom: number): string => stageZoomLabel(phone ? zoom * PHONE_STAGE_ZOOM : zoom);
  const device = phone ? host.phoneWord : "watch";
  return html`<div class="stage-tools pe-dock pe-fbar" role="toolbar" aria-label="Stage tools">
    ${states === nothing ? nothing : html`${states}${sep}`}
    ${renderCaption(host, phone ? "iphone" : "watch")}${sep}
    ${host.previewKind !== "ipad" ? nothing : html`<span class="tb-ways" role="radiogroup" aria-label="How the iPad is held">${PAD_WAYS.map((way) => html`<button
      type="button" role="radio" class="tb ${host.upright === way.upright ? "lit" : ""}" aria-checked=${host.upright === way.upright ? "true" : "false"} title=${way.title}
      @click=${() => { host.upright = way.upright; host.gestures.cancelGestures(); }}>${way.label}</button>`)}</span>${sep}`}
    <span class="tb-zoom" role="group" aria-label="Zoom">
      <button class="tb icon pe-zoom-out" ?disabled=${scale <= stageZoomOut(scale, PAGE_ZOOM_STEPS)} aria-label="Zoom out" title="Zoom out"
        @click=${() => host.setZoom(stageZoomOut(scale, PAGE_ZOOM_STEPS))}>−</button>
      <span class="pe-zoom-pct" role="status" title=${`The ${device} at ${shownAs(scale)} of its own points`}>${shownAs(scale)}</span>
      <button class="tb icon pe-zoom-in" ?disabled=${scale >= stageZoomIn(scale, PAGE_ZOOM_STEPS)} aria-label="Zoom in" title="Zoom in"
        @click=${() => host.setZoom(stageZoomIn(scale, PAGE_ZOOM_STEPS))}>+</button>
      <button class="tb pe-fit ${fitting ? "lit" : ""}" aria-pressed=${fitting ? "true" : "false"}
        title=${fitting ? `Fitting the ${device} to the stage (${shownAs(fit)})` : `Fit the ${device} to the stage again (${shownAs(fit)})`}
        @click=${() => host.setZoom(undefined)}>Fit</button>
    </span>
    ${headers ? html`${sep}<button class="tb pe-watch-view ${host.asOnWatch ? "lit" : ""}" aria-pressed=${host.asOnWatch ? "true" : "false"}
        title=${`Headers pull the rows below them up on the ${host.linkKind === "watch" ? "watch" : host.phoneWord}. Editing is off while this is on.`}
        @click=${() => { host.asOnWatch = !host.asOnWatch; host.gestures.cancelGestures(); }}><span class="word keep">${host.viewName}</span></button>` : nothing}
    ${smart ? nothing : html`${sep}<label class="pe-switch pe-live pe-tip"
        data-tip=${host.liveStates
          ? "Live preview: on. The tiles are drawn with Home Assistant's real states. Turn it off to draw every tile on."
          : "Live preview: off. Every tile is drawn on, as the page looks with everything active. Turn it on to draw the tiles with Home Assistant's real states."}>
        <input type="checkbox" role="switch" .checked=${live(host.liveStates)}
          @change=${(e: Event) => host.setLive((e.target as HTMLInputElement).checked)} />
        <span class="word keep">Live</span>
      </label>`}
    ${host.stacked ? nothing : html`${sep}${renderWholeButton(host)}`}
  </div>`;
}

/**
 * The picked tile's states to try, first in the stage's dock (it was a
 * row of its own over the dock, and before that a bar under the stage):
 * its name, then
 * each state its entity can take as a chip (every word a light, a lock or
 * a select can say, unknown and unavailable too), or for a number a slider
 * and its reading, for free text a reading to type, then a reset while one
 * is kept. The chip under the pointer shows in the previews (the stage, the
 * tile pictures and the rows) as if Home Assistant said so; a click keeps
 * it there until clicked again (`setTestValue`, which the inspector head's
 * state tiles can call to pin one too). Nothing is saved. Nothing at all
 * with no tile picked, several picked, or a tile with no entity: the dock
 * holds it only while it has something to try.
 */
function renderLiveStrip(host: EditorStageHost, page: WatchPage, tile: WatchPageTile | undefined): TemplateResult | typeof nothing {
  if (tile === undefined || host.multiPicked) return nothing;
  const entityId = tileEntityId(tile);
  if (entityId === "" || isVirtualTileKind(tileKind(entityId))) return nothing;
  const real = host.hass?.states?.[entityId];
  const states = host.previewStates();
  const entity = states?.[entityId];
  const color = watchKindColor(entityId, watchAddThemeOf(page)) ?? SECTION_COLOR.content;
  const symbol = watchTileSymbol(tile, entity);
  const glyph = symbol === undefined ? undefined : host.memoIcons().render(symbol, 13, color);
  const label = watchPreviewTileLabel(tile, { states, pages: host.draft === undefined ? [] : watchPagesOf(host.draft.document), catalog: host.pickerCatalog })
    || tileKindLabel(tileKind(entityId));
  const unit = typeof real?.attributes?.unit_of_measurement === "string" ? ` ${real.attributes.unit_of_measurement}` : "";
  const live = real !== undefined ? `${real.state}${unit}` : "Not in Home Assistant";
  const override = host.testStates.get(entityId);
  const control = testControlFor(entityId, real, override);
  return html`<div class="pe-try" role="group" aria-label="Try the tile's states"><div class="vchip vpill ctl ${control.kind === "choice" ? "pe-states" : ""} ${override !== undefined ? "testing" : ""}"
    style=${`--k:${color}`} title=${override !== undefined ? `Home Assistant's state now: ${live}` : entityId}>
    <span class="vp-icon">${glyph ?? uiIcon("states")}</span><b>${label}</b>
    ${control.kind === "choice"
      ? renderStateChips(host, entityId, label, control.options, real?.state, override)
      : renderTestControl(host, entityId, label, real, override, unit, live, control)}
    ${override !== undefined
      ? html`<button type="button" class="live-reset" title="Back to Home Assistant's state" aria-label=${`Back to Home Assistant's state for ${label}`}
          @click=${() => { host.editingValue = undefined; host.setTestValue(entityId, undefined); }}>${uiIcon("reset")}</button>`
      : html`<span class="live-reset-slot" aria-hidden="true"></span>`}
  </div></div>`;
}

/** Every state an entity with a known set of words can take, as a row of
 * chips on one line, scrolled sideways when they outgrow the pill. The chip the pointer rests on (or that holds focus) shows in the
 * previews while it is there; a click keeps it, and a click on the kept
 * chip lets it go. A dot marks Home Assistant's state now. */
export function renderStateChips(host: EditorStageHost, id: string, name: string, options: readonly string[], real: string | undefined, pinned: string | undefined): TemplateResult {
  const show = (state: string): void => { host.hoverState = { entityId: id, state }; };
  const hide = (state: string): void => {
    if (host.hoverState?.entityId === id && host.hoverState.state === state) host.hoverState = undefined;
  };
  const pick = (state: string): void => {
    if (state === pinned) {
      host.setTestValue(id, undefined);
      host.hoverState = undefined;
    } else host.setTestValue(id, state);
  };
  // The chips stay on one line and scroll sideways past the pill's width;
  // a mouse's wheel only scrolls up and down, so it scrolls them across.
  const across = (e: WheelEvent): void => {
    const row = e.currentTarget as HTMLElement;
    if (row.scrollWidth <= row.clientWidth || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
    e.preventDefault();
    row.scrollLeft += e.deltaY;
  };
  return html`<div class="pe-state-chips" role="group" aria-label=${`States to try for ${name}`} @wheel=${across}>
    ${options.map((o) => {
      const isLive = o === real;
      const on = o === pinned;
      const title = on ? `Kept in the preview. Click to go back to Home Assistant's state.`
        : isLive ? "Home Assistant's state now"
        : "Point here to preview this state, click to keep it";
      return html`<button type="button" class="pe-state-chip ${on ? "on" : ""}" aria-pressed=${on ? "true" : "false"} title=${title}
        @pointerenter=${() => show(o)} @pointerleave=${() => hide(o)} @focus=${() => show(o)} @blur=${() => hide(o)}
        @click=${() => pick(o)}>${o}${isLive ? html`<i class="pe-state-live" aria-hidden="true"></i>` : nothing}</button>`;
    })}
  </div>`;
}

/** The control for the selected tile's test state when its entity has no
 * known set of words, the complication editor's: a slider and its reading
 * for a number, and a reading that opens a box for the rest. */
function renderTestControl(host: EditorStageHost, id: string, name: string, s: HassEntityState | undefined, override: string | undefined, unit: string, live: string, control: Exclude<TestControl, { kind: "choice" }>): TemplateResult {
  const shown = override ?? s?.state ?? "";
  const reading = host.editingValue === id
    ? html`<input type="text" .value=${shown} aria-label=${`Test state for ${name}`}
        @keydown=${(e: KeyboardEvent) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          if (e.key === "Escape") { e.stopPropagation(); host.editingValue = undefined; }
        }}
        @blur=${(e: FocusEvent) => { if (host.editingValue === id) host.commitTestValue(id, (e.target as HTMLInputElement).value); }} />`
    : html`<button type="button" class="val" title="Click to type a state"
        @click=${() => { host.editingValue = id; void host.updateComplete.then(() => host.renderRoot.querySelector<HTMLInputElement>(".vchip input[type=text]")?.focus()); }}>${override !== undefined ? `${override}${unit}` : live}</button>`;
  if (control.kind === "text") return html`<span class="test-ctl">${reading}</span>`;
  const n = Number(shown);
  const at = shown.trim() !== "" && Number.isFinite(n) ? n : control.min;
  return html`<span class="test-ctl">
    <input type="range" min=${control.min} max=${control.max} step=${control.step} .value=${String(at)}
      style=${rangeFill(at, control.min, control.max)}
      aria-label=${`Slide the test state for ${name}`}
      @input=${(e: Event) => host.setTestValue(id, (e.target as HTMLInputElement).value)} />
    ${reading}
  </span>`;
}

/** What the edit screen draws: the page (as the tile held over it would leave
 * it, while one is), its grid, and how many rows and pixels it takes. */
export function editStage(host: EditorStageHost, page: WatchPage, input: WatchPagePreviewInput, on: WatchScreen) {
  const s = input.scale ?? 1.5;
  const screen = input.screen;
  const g = host.gesture?.started ? host.gesture : undefined;
  const move = g?.kind === "move" ? g : undefined;
  const resize = g?.kind === "resize" ? g : undefined;
  const shown = gesturePage(g) ?? page;
  const topInset = page.fullScreen === true ? 0 : watchPreviewTopInset(input);
  const square = stageGrid(screen.width, topInset, s, watchPreviewSideInset(input), pageColumns(page));
  const one = fitsOnScreen(page, on);
  // A Fit to screen page is edited as its device draws it. Its rows are the
  // stored page's, so they hold still under a drag and move at the drop.
  const fit = one
    ? fitPageRows(page, square.unit / s, watchFitHeight(input, page), fitSmallestTile(on))
    : undefined;
  const grid = withFitRows(square, fit);
  // The open spots of the stored page. Their rows are kept while they hide (a
  // tile is held), so the device never changes height under the pointer.
  const spots = stageSpots(host, page);
  const onScreen = rowsOnScreen(grid, screen.height * s);
  const extent = Math.max(watchPageExtent(page), watchPageExtent(shown));
  // Never more rows than an edit may reach: a tile stored past the last
  // row would otherwise draw a million of them. One screen has no rows under
  // its last tile to drop on.
  const rows = Math.min(WATCH_EDITOR_MAX_ROWS, one ? Math.max(extent, onScreen) : stageRows(extent, onScreen));
  const gridHeight = rowTopPx(grid, rows) - grid.spacing;
  const height = Math.max(screen.height * s, grid.top + gridHeight);
  return { s, screen, move, resize, shown, grid, rows, gridHeight, height, spots, scrolls: height > screen.height * s + 0.5 };
}

/** The dashed spots to add a tile in (`openSpots`). None where a tile cannot be
 * added: a smart page, a map page, or Watch view on. */
function stageSpots(host: EditorStageHost, page: WatchPage): OpenSpot[] {
  if (isSmartWatchPage(page) || isMapWatchPage(page) || host.editingOff(page)) return [];
  return openSpots(host.movePage(page), WATCH_EDITOR_MAX_ROWS);
}

/** The empty places with a minus: none where a tile cannot be moved. */
function stageClosing(host: EditorStageHost, page: WatchPage): ClosingSpot[] {
  if (isSmartWatchPage(page) || isMapWatchPage(page) || host.editingOff(page)) return [];
  return closingSpots(host.movePage(page));
}

/** A minus on every empty place the tiles around it can take: at the corner of
 * a dashed spot, or in the middle of one too small for a tile, which is all
 * button. Hidden while anything is dragged, as the spots. */
function renderCloseSpots(host: EditorStageHost, grid: StageGrid, page: WatchPage): TemplateResult | typeof nothing {
  if (host.gesture?.started === true) return nothing;
  return html`${stageClosing(host, page).map(({ place, small }) => {
    const box = cellRectPx(grid, place);
    const at = small ? `left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px;border-radius:${Math.min(22 * grid.scale, box.height * 0.3)}px` : `left:${box.left}px;top:${box.top}px`;
    return html`<button type="button" class="pe-close-spot ${small ? "strip" : ""}" title="Close this empty place" aria-label="Close this empty place" style=${at}
      @pointerdown=${(e: PointerEvent) => e.stopPropagation()}
      @click=${(e: MouseEvent) => { e.stopPropagation(); host.moves.close(place); }}><i>${uiIcon("minus")}</i></button>`;
  })}`;
}

/**
 * The dashed spots on the edit screen: every gap between the tiles, and the
 * end of a page that scrolls. A press on one opens Add a tile, and the tile
 * picked there lands in it. They are no tiles: nothing on the page holds them,
 * so they are never picked, dragged, counted or saved, and a press on one never
 * starts a drag or clears the pick. Not drawn while a tile, an edge or a part
 * is dragged. A press on a tile that has not moved yet leaves them, so a plain
 * click on a tile never makes them blink.
 */
function renderAddSpots(host: EditorStageHost, grid: StageGrid, spots: readonly OpenSpot[]): TemplateResult | typeof nothing {
  const g = host.gesture;
  // A device carried in from Add a tile may be dropped in one, so they stay
  // until the page shows it somewhere.
  const adding = g?.kind === "move" && g.adding !== undefined && !moveChanges(g.shown?.result);
  if (spots.length === 0 || (g?.started === true && !adding)) return nothing;
  return html`${spots.map((spot) => {
    const box = cellRectPx(grid, spot.place);
    const radius = Math.min(22 * grid.scale, box.height * 0.3);
    return html`<button type="button" class="pe-add-slot ${spot.end === true ? "end" : ""}" title="Add a tile here" aria-label="Add a tile here"
      style=${`left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px;border-radius:${radius}px`}
      @pointerdown=${(e: PointerEvent) => e.stopPropagation()}
      @click=${(e: MouseEvent) => { e.stopPropagation(); host.openAddTile(spot); }}>${uiIcon("plus")}${box.width > 150 ? html`<span>Add a tile</span>` : nothing}</button>`;
  })}`;
}

/**
 * The edit screen, on the kind of device `on`: the page with every tile
 * pressable and draggable. A picked tile is ringed, with its handles and
 * its parts.
 */
function renderEditScreen(host: EditorStageHost, page: WatchPage, input: WatchPagePreviewInput, on: WatchScreen): TemplateResult {
  const { s, screen, move, resize, shown, grid, rows, gridHeight, height, spots } = editStage(host, page, input, on);
  // The pointer arithmetic reads the grid as drawn here.
  host.stageGeom[on] = { screen, sideInset: watchPreviewSideInset(input), topInset: watchPreviewTopInset(input), fit: grid.fit, columns: grid.columns };
  // The preview's own layout on the flat grid: the same side safe area and
  // unit as the watch, so each tile sits where `cellRectPx` puts its cells.
  const flat = watchPreviewLayout(shown, screen, { flat: true, sideInset: watchPreviewSideInset(input), topInset: watchPreviewTopInset(input) });
  const layout = grid.fit === undefined ? flat : layoutOnFitRows(flat, grid.fit, true);
  const phone = input.phone !== undefined;
  const width = screen.width * s;
  const selected = host.selectedTileId;
  const seen = new Set<string>();
  const keyOf = (placed: PlacedWatchTile): string => {
    const id = tileIdOf(placed.tile).toUpperCase();
    const key = id === "" || seen.has(id) ? `#${placed.index}` : id;
    seen.add(key);
    return key;
  };
  // The handles are a single tile's: a pick of several is ringed, not sized.
  const selectedPlaced = selected === undefined || host.multiPicked ? undefined : layout.tiles.find((t) => sameWatchId(t.tile.id, selected));
  const selBox = resize?.box ?? (selectedPlaced && !move ? cellRectPx(grid, drawnRect(tileRectIn(selectedPlaced.tile, grid.columns))) : undefined);
  const back = previewFramedScreenLayers(input, shown, s, screen, host.photoUrl);
  // The tile faces fade from one look to the next (a color, a glow, a
  // state tried), but not while anything is dragged, a tile, an edge, a
  // part or a number, where the fade would trail the pointer; nor on the
  // draw that changes the scale (a Fit after a resize, a zoom step), where
  // every glow and shadow grows at once.
  const still = host.gesture?.started !== true && !host.scrub.active && host.drawnScales[on] === s;
  // Tiles glide to a new place, but not when the scale or the page changes,
  // where every one of them moves at once.
  const pageId = watchPageId(page);
  const glides = !host.scrub.active && host.drawnScales[on] === s && host.drawnPageId === pageId;
  host.drawnScales[on] = s;
  host.drawnPageId = pageId;
  if (move) host.gestures.carried = carriedTile(host, move, page, input, layout.unit, grid);
  // The grid's cells show only while a tile is moved or resized.
  return renderPreviewFrame(input, s, html`<div class="wp-screen pe-screen ${move || resize ? "moving" : ""} ${still ? "pe-fades" : ""} ${glides ? "pe-glide" : ""}" tabindex="-1" role="group"
    data-screen=${on} aria-label=${`${phone ? (input.phone?.model.pad === true ? "iPad" : platformNounTitle(host.phonePlatform)) : "Watch"} layout of ${watchPageName(page)}`}
    style=${`width:${width}px;height:${height}px;background:${back.background}`}
    @click=${() => host.selectTile(undefined)}>
    ${back.layers}
    ${phone ? nothing : renderWatchClock(screen, s, layout.topInset, input.icons)}
    ${renderPreviewPageTitle(input, shown, s, layout.topInset)}
    <svg class="pe-cells" width=${width} height=${gridHeight} viewBox=${`0 0 ${width} ${gridHeight}`}
      style=${`top:${grid.top}px`} aria-hidden="true"><path d=${cellsPath(grid, rows, 3 * s)} /></svg>
    ${height > screen.height * s + 0.5 ? renderWatchScreenFold(screen.height * s, phone, input.phone?.model.pad) : nothing}
    ${renderAddSpots(host, grid, spots)}
    ${renderCloseSpots(host, grid, page)}
    ${renderGhosts(host, move, resize, shown, grid, input, layout.unit)}
    ${repeat(layout.tiles, keyOf, (placed) => renderStageTile(host, placed, input, layout.unit, grid, move, resize))}
    ${selBox && selectedPlaced ? html`<div class="pe-sel ${resize ? "pulled" : ""}" aria-hidden="true"
        style=${`left:${selBox.left}px;top:${selBox.top}px;width:${selBox.width}px;height:${selBox.height}px;${handleSizes(selBox)}`}>
        ${repeat(shownHandles(selectedPlaced.tile, selBox, grid, resize?.handle), (h) => h, (h) => html`<span class="pe-handle ${h}" title="Drag to resize"
          @pointerdown=${(e: PointerEvent) => host.gestures.onHandlePointerDown(e, h)}
          @click=${(e: Event) => e.stopPropagation()}></span>`)}
      </div>` : nothing}
  </div>`, `${phone ? platformNounTitle(host.phonePlatform) : "Watch"} showing ${watchPageName(page)}`);
}

function renderStageTile(host: EditorStageHost, placed: PlacedWatchTile, input: WatchPagePreviewInput, unit: number, grid: StageGrid, move: MoveGesture | undefined, resize: ResizeGesture | undefined): TemplateResult {
  const s = grid.scale;
  const { tile } = placed;
  const id = tileIdOf(tile);
  // The flat layout puts a tile where `cellRectPx` does; one stored past
  // the last row is drawn pulled up and cut, as the phone's editor does.
  const stored = tileRectIn(tile, grid.columns);
  const drawn = drawnRect(stored);
  // The tile whose edge is pulled is drawn with that edge at the pointer.
  const pulled = resize !== undefined && sameWatchId(id, resize.tileId) ? resize.box : undefined;
  const box0 = pulled ?? (drawn === stored ? undefined : cellRectPx(grid, drawn));
  const left = box0?.left ?? placed.x * s;
  const top = box0?.top ?? grid.top + placed.y * s;
  const width = box0?.width ?? placed.width * s;
  const height = box0?.height ?? placed.height * s;
  const kindLabel = tileKindLabel(tileKind(tileEntityId(tile)));
  const label = watchPreviewTileLabel(tile, input);
  // Every picked tile wears the ring; one of a pick of several also takes
  // `multi`.
  const selected = host.isPicked(id);
  const inMulti = selected && host.multiPicked;
  // Tinted while it is under the pointer; not while a tile is being
  // dragged, when the ghosts say what will happen.
  const hovered = id !== "" && move === undefined && sameWatchId(id, host.stageHoverTileId);
  // The tiles being carried stand in the page where they would land, unseen
  // under their ghosts; the one the pointer holds is drawn over the editor.
  const lifted = move !== undefined && move.ids.some((m) => sameWatchId(m, id));
  // A choice pointed at in the inspector draws in place of the stored look
  // (`tryTileEdit`), on every picked tile, and fades in as any edit does. So
  // does a part held on the Look card's big tile, where it would land.
  const drawnTile = watchTriedTile(host.uiState, id, host.shown) ?? tile;
  const cell = { width: width / s, height: height / s };
  // On a Fit to screen page the face is the short tile the iPhone draws;
  // `tile` keeps the rows a move and a resize read.
  const faceTile = grid.fit === undefined ? drawnTile : fitDrawnTile(drawnTile, cell.height, unit);
  const face = renderWatchTileFace(faceTile, cell, input, unit);
  const headParts = selected && !inMulti && id !== "" ? renderStageHeadParts(host, faceTile, cell, input, unit, s) : nothing;
  // The ring of a selected tile follows the tile's own corners, which are
  // the watch's, or 22 points in an iPhone's iPhone look
  // (`previewTileCornerRadius`).
  const radius = previewTileCornerRadius(input, width / s, height / s, undefined, unit) * s;
  const box = `left:${left}px;top:${top}px;width:${width}px;height:${height}px;border-radius:${radius}px`;
  const spacer = tileKind(tileEntityId(tile)) === "spacer";
  // A tile the watch leaves out now, as Live preview draws the states: faded
  // with a dashed edge and a tag saying why, still there to be picked. Off
  // Live preview every tile is drawn on, so none is.
  const hiddenBy = input.stateMode === "live" && input.states !== undefined ? stageHiddenReason(tile, input.states, input.templates) : undefined;
  // Home Assistant does not have its device any more, which comes first.
  const gone = tileGone(host.hass, tile) !== undefined;
  const tag = gone ? html`<span class="pe-hid-tag pe-gone-tag">${GONE_WORDS.tag}</span>` : hiddenBy === undefined ? nothing : html`<span class="pe-hid-tag">${stageHiddenText(hiddenBy)}</span>`;
  // A spacer draws next to nothing on the watch: a dashed outline and its
  // word show where it is.
  const word = spacer ? html`<span class="pe-spacer-word" aria-hidden="true">Space</span>` : nothing;
  const names = [label, kindLabel, tileEntityId(tile), gone ? GONE_WORDS.tag : hiddenBy === undefined ? "" : stageHiddenText(hiddenBy)];
  // One Add a tile only shows: the row under the pointer would put it there.
  const maybe = id !== "" && (host.uiState.get(WATCH_ADD_MAYBE_KEY) as ReadonlySet<string> | undefined)?.has(id) === true;
  const looks = `${spacer ? "spacer" : ""} ${gone || hiddenBy !== undefined ? "faded" : ""} ${maybe ? "maybe" : ""}`;
  if (id === "") {
    // A tile stored with no id: no edit can name it until it has one, which
    // a click gives it (`pickTileWithNoId`). It never drags.
    return html`<button type="button" class="pe-tile noid ${looks}" style=${box}
      aria-label=${`${label !== "" && label !== kindLabel ? `${label}, ${kindLabel}` : kindLabel}, with no id`}
      title=${[...names, "This tile has no id yet. Click it to give it one and edit it."].filter((t, i, all) => t !== "" && all.indexOf(t) === i).join(" · ")}
      @click=${(e: MouseEvent) => { e.stopPropagation(); host.pickTileWithNoId(tile); }}>${face}${word}${tag}</button>`;
  }
  return html`<button type="button" class="pe-tile ${looks} ${selected ? "sel" : ""} ${hovered ? "hov" : ""} ${lifted ? "lifted" : ""} ${pulled ? "pulled" : ""} ${inMulti ? "multi" : ""}${id !== "" && host.levels.reaches(id) ? " aff" : ""}"
    data-tile=${id} style=${box}
    aria-label=${[label !== kindLabel ? label : "", kindLabel, gone ? GONE_WORDS.tag : ""].filter((t) => t !== "").join(", ")} aria-pressed=${selected ? "true" : "false"}
    title=${names.filter((t, i, all) => t !== "" && all.indexOf(t) === i).join(" · ")}
    @pointerdown=${(e: PointerEvent) => host.onTilePointerDown(e, id)}
    @pointerenter=${() => host.peekStageTile(id, true)}
    @pointerleave=${() => host.peekStageTile(id, false)}
    @click=${(e: MouseEvent) => {
      e.stopPropagation();
      if (host.swallowTileClick) {
        host.swallowTileClick = false;
        return;
      }
      // A click on a tile ends Add a tile and opens that tile's settings.
      if (host.addTileOpen) {
        host.addTileOpen = false;
        host.pressedSelected = false;
        host.clickTile(id, e);
        return;
      }
      // A plain click on the tile already selected goes to the settings of
      // the part under it. A drag's click is no such click.
      const already = host.pressedSelected;
      host.pressedSelected = false;
      const part = already && selected && !host.multiPicked && !e.shiftKey && !e.metaKey && !e.ctrlKey ? host.headPartAtClick(e.currentTarget as HTMLElement, e) : undefined;
      if (part !== undefined) {
        host.goToHeadPart(part);
        return;
      }
      host.clickTile(id, e);
    }}>${face}${headParts}${word}${tag}</button>`;
}

/** The dashes where the tiles being carried would land, and round the size a
 * pulled tile will take. */
function renderGhosts(host: EditorStageHost, move: MoveGesture | undefined, resize: ResizeGesture | undefined, shown: WatchPage, grid: StageGrid, input: WatchPagePreviewInput, unit: number): TemplateResult | typeof nothing {
  const ids = move?.ids ?? (resize?.shown === undefined ? [] : [resize.tileId]);
  return ids.length === 0 ? nothing : html`${ids.map((id) => {
    const tile = host.tileOn(shown, id);
    if (tile === undefined) return nothing;
    const box = cellRectPx(grid, drawnRect(tileRectIn(tile, grid.columns)));
    const radius = previewTileCornerRadius(input, box.width / grid.scale, box.height / grid.scale, undefined, unit) * grid.scale;
    return html`<div class="pe-ghost" data-ghost-tile=${id} aria-hidden="true"
      style=${`left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px;border-radius:${radius}px`}></div>`;
  })}`;
}

/** The carried tile's face at the size it was picked up in, for the picture
 * over the editor (`renderOver`). */
function carriedTile(host: EditorStageHost, move: MoveGesture, page: WatchPage, input: WatchPagePreviewInput, unit: number, grid: StageGrid): CarriedTile | undefined {
  const tile = move.adding?.face ?? host.tileOn(page, move.tileId);
  if (tile === undefined) return undefined;
  const box = cellRectPx(grid, drawnRect(move.rect));
  const cell = { width: box.width / grid.scale, height: box.height / grid.scale };
  return {
    face: renderWatchTileFace(grid.fit === undefined ? tile : fitDrawnTile(tile, cell.height, unit), cell, input, unit),
    width: box.width,
    height: box.height,
    radius: previewTileCornerRadius(input, cell.width, cell.height, undefined, unit) * grid.scale,
  };
}

// ── motion ───────────────────────────────────────────────────────────────

/** Whether the system asks for less motion: then nothing here moves. */
function lessMotion(): boolean {
  return typeof matchMedia !== "function" || matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** The picture of a tile on the stage: the face inside its button, whose box
 * keeps its own glide. */
function tileFaces(host: Pick<EditorStageHost, "renderRoot">, id: string): HTMLElement[] {
  const button = host.renderRoot?.querySelector?.<HTMLElement>(`.pe-tile[data-tile="${CSS.escape(id)}"]`);
  return button == null || typeof button.animate !== "function" ? [] : [button];
}

/**
 * A change to several tiles spreads out from one of them, `fromId`: each
 * lights up a little later the farther it is. For an edit that writes to the
 * picked tiles, a kind or the whole page, after it is drawn. Nothing for a
 * reader who asks the system for less motion.
 */
export function rippleTiles(host: Pick<EditorStageHost, "renderRoot">, ids: readonly string[], fromId: string | undefined): void {
  if (lessMotion() || ids.length < 2) return;
  const middle = (el: HTMLElement) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const first = tileFaces(host, fromId ?? ids[0]!)[0];
  if (first === undefined) return;
  const from = middle(first);
  for (const id of ids) {
    for (const el of tileFaces(host, id)) {
      const at = middle(el);
      el.animate(
        [{ filter: "brightness(1)", scale: "1" }, { filter: "brightness(1.4)", scale: ".965", offset: 0.35 }, { filter: "brightness(1)", scale: "1" }],
        { duration: 300, delay: Math.min(240, Math.hypot(at.x - from.x, at.y - from.y) * 0.55), easing: "ease-out" },
      );
    }
  }
}

/** Light a tile up for a moment: the one just added or copied. */
export function flashTile(host: Pick<EditorStageHost, "renderRoot">, id: string): void {
  if (lessMotion()) return;
  for (const el of tileFaces(host, id)) {
    el.animate([{ filter: "brightness(1)", scale: ".9" }, { filter: "brightness(1.5)", scale: "1.02", offset: 0.4 }, { filter: "brightness(1)", scale: "1" }], { duration: 420, easing: "ease-out" });
  }
}

/** Let deleted tiles go with a short fade where they stood, over the others
 * as they close up. Called before the edit, while they are still drawn. */
export function fadeTilesOut(host: Pick<EditorStageHost, "renderRoot">, ids: readonly string[]): void {
  if (lessMotion()) return;
  for (const id of ids) {
    for (const el of tileFaces(host, id)) {
      const gone = el.cloneNode(true) as HTMLElement;
      // A live tile's picture is a property, which a clone does not take over.
      const stills = [...el.querySelectorAll<WaLiveStill>("wa-live-still")];
      gone.querySelectorAll<WaLiveStill>("wa-live-still").forEach((copy, i) => {
        const { input, scale, radius, solid } = stills[i]!;
        Object.assign(copy, { input, scale, radius, solid });
      });
      delete gone.dataset["tile"];
      gone.setAttribute("aria-hidden", "true");
      gone.tabIndex = -1;
      gone.className = "pe-tile pe-gone";
      el.parentElement?.append(gone);
      const run = gone.animate([{ opacity: 1, scale: "1" }, { opacity: 0, scale: ".8" }], { duration: 150, easing: "ease-in", fill: "forwards" });
      run.onfinish = () => gone.remove();
      run.oncancel = () => gone.remove();
    }
  }
}

/**
 * The selected tile's parts on the stage as boxes over it, to light from a
 * settings row under the pointer (`onInspectorHover`) and to find a press on
 * (`headPartAtClick`), where One Look lays them out (`tileHeadPartRects`).
 * They take no pointer: the press is the tile's, which also drags it.
 */
export function renderStageHeadParts(host: EditorStageHost, tile: WatchPageTile, cell: { width: number; height: number }, input: WatchPagePreviewInput, unit: number, s: number): TemplateResult | typeof nothing {
  if (host.gesture?.started === true) return nothing;
  const rects = tileHeadPartRects(tile, cell, input, unit);
  if (rects === undefined) return nothing;
  const px = (v: number) => Math.round(v * s * 100) / 100;
  return html`${TILE_HEAD_BOX_PARTS.map((part) => {
    const r = rects.parts[part];
    return r === undefined ? nothing
      : html`<span class="pe-hp" data-head-part=${part} aria-hidden="true"
          style=${`left:${px(rects.inset + r.x)}px;top:${px(rects.inset + r.y)}px;width:${px(r.width)}px;height:${px(r.height)}px`}></span>`;
  })}`;
}
