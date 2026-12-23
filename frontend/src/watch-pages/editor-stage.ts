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
import { watchCameraLiveEntity, watchCameraRows, watchEditorLiveCameras } from "./camera-live.js";
import type { PreviewKind } from "../library/item-mode.js";
import { screenOffChips, screenOffLead, screenOnlyText, screenOnlyTileIds, screenStatus, screenTitleText, screenWord } from "./device-differences.js";
import type { WatchTemplateRender } from "./app-model.js";
import { rangeFill } from "../form-styles.js";
import { SECTION_COLOR } from "../kinds.js";
import { REFERENCE_CASE, caseForScreenSize } from "../renderer.js";
import { type TestControl, testControlFor } from "../test-controls.js";
import { uiIcon } from "../ui-icons.js";
import { deviceWord } from "./devices.js";
import { type WatchRect, type WatchResizeHandle, WATCH_EDITOR_MAX_ROWS, lastFreeWatchCell, sameWatchId, setTileOnScreen, useOtherScreensOrder, watchTileRect } from "./edit.js";
import {
  type PlacedWatchTile,
  type WatchPage,
  type WatchPageTile,
  WATCH_GRID_COLUMNS,
  isMapWatchPage,
  isSmartWatchPage,
  isVirtualTileKind,
  type WatchScreen,
  WATCH_SCREENS,
  otherWatchScreen,
  watchScreensAlike,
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
import { WATCH_TILE_DEFAULTS, watchAddThemeOf, watchKindColor } from "./tile-new.js";
import { phonePageShowsTitle, renderWatchClock, watchPreviewLayout, watchPreviewSideInset, watchPreviewTopInset } from "./preview.js";
import { WATCH_CROWN_RATIO } from "../watch-frame.js";
import { PHONE_STAGE_ZOOM, phoneModelForScreenSize, phonePageLookOf, phonePagesLayout, phoneTopRowTakesRoom, phonePagesScreen } from "../phone-frame.js";
import { TILE_HEAD_BOX_PARTS, tileHeadPartRects } from "./tile-head.js";
import { watchTriedTile, watchTryLabel } from "./picture-choice.js";
import { watchPageTryLabel } from "./page-settings.js";
import { renderPreviewSeg } from "./page-frame.js";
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
  stageFitZoom,
  stageGrid,
  stageRows,
  stageZoomIn,
  stageZoomLabel,
  stageZoomOut,
} from "./stage.js";
import { WATCH_BAND_RATIO, screenDrawnPage, withArrange, tileIdOf, SAVING_TEXT, NO_TILES_TEXT } from "./editor-shared.js";
import { type MoveGesture, moveDelta } from "./editor-gestures.js";
import type { WaPageEditor } from "./page-editor.js";

/** What the stage reads and sets on `<wa-page-editor>`. */
export type EditorStageHost = Pick<WaPageEditor,
  | "addTileOpen" | "asOnWatch" | "barDevicesOpen" | "barFold" | "barHost" | "barInlineNeed" | "behavior"
  | "busy" | "clickTile" | "coachDone" | "commitTestValue" | "currentPage" | "draft" | "drawnScales" | "edit"
  | "editScreen" | "editableTilePage" | "editingOff" | "editingValue" | "endCoach" | "framedPageId"
  | "gesture" | "gestures" | "goToHeadPart" | "hass" | "headPartAtClick" | "helpOn" | "homeMapDoc"
  | "hoverState" | "icons" | "isPicked" | "layoutArrange" | "lib" | "libraryItem" | "linkDevices" | "linkKind"
  | "liveStates" | "memoIcons" | "multiPicked" | "narrow" | "onTilePointerDown" | "openAddTile" | "pageTray"
  | "peekStageTile" | "phoneLayoutOf" | "phonePlatform" | "phoneWord" | "phones" | "photoGlow" | "photoOn"
  | "photoOnMask" | "photoSize" | "photoUrl" | "pickPreview" | "pickTileWithNoId" | "pickerCatalog"
  | "pictureOwnerOf" | "pressedSelected" | "previewKind" | "previewStates" | "renderFitSwitch" | "renderRoot"
  | "renderTileGapChoice" | "requestUpdate" | "revealTile" | "saving" | "screenLookVersion" | "screenNames"
  | "screenToast" | "scrub" | "selectTile" | "selectedPageId" | "selectedSmartRuleId" | "selectedTileId"
  | "setLive" | "setTestValue" | "setZoom" | "sideBySide" | "stacked" | "stageFit" | "stageGeom"
  | "stageHoverTileId" | "stageScale" | "swallowTileClick" | "templateRenders" | "testStates" | "testedIds"
  | "tileOn" | "uiState" | "untickAsk" | "updateComplete" | "viewName" | "wholePage" | "zoom">;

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

/** The handles a selected tile of this size shows. A tile under two and a
 * half units across has no room for two side handles that do not cover its
 * content, so it keeps the right one (and the corner); the same for the top
 * on a short tile. Each axis keeps one handle and the corner does both. */
function shownHandles(box: { width: number; height: number }, grid: StageGrid, dragged?: WatchResizeHandle): WatchResizeHandle[] {
  const narrow = box.width < grid.unit * 2.5;
  const short = box.height < grid.unit * 2.5;
  // The handle being dragged stays, however small the tile gets: it holds
  // the pointer capture, and losing it would end the drag.
  return HANDLES.filter((h) => h === dragged || (!(h === "left" && narrow) && !(h === "top" && short)));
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
 * (`renderAddSlot`), in a frame its page scrolls inside unless Show whole
 * page is on (`renderLibraryStage`); at its foot one floating bar
 * (`renderStageTools`: the picked tile's states to try, the zoom, Fit,
 * Live preview, then Preview on: Watch, iPhone, Both).
 */
export function renderStage(host: EditorStageHost, page: WatchPage, pages: readonly WatchPage[], owner: OwnerSummary | undefined, tile: WatchPageTile | undefined): { canvas: TemplateResult; settings: TemplateResult[] } {
  // An iPhone is drawn as an iPhone, its page laid out in the pages screen's
  // pages area (`phone-frame.ts`), at half the watch's zoom so the taller
  // phone fits the same stage.
  const phoneLayout = host.phoneLayoutOf(owner, page);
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
    page, pages, screen, states, icons: host.icons, scale, catalog: host.pickerCatalog, templates: host.templateRenders,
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
  host.layoutArrange = undefined;
  const kind: WatchScreen = phone ? "iphone" : "watch";
  const scrolls = !smart && (asOnWatch || map ? watchPagePreviewScrolls(page, screen, phone) : editStage(host, page, input, kind).scrolls);
  const empty = !smart && !map && !asOnWatch && tiles === 0;
  // Watch view and an empty page are statuses, said whatever Help says;
  // how to use the stage and where the screen ends are help, said only
  // while Help is on (the inspector's switch, `helpOn`).
  const status = smart ? undefined
    : map ? WATCH_MAP_PAGE_WORDS.stage
    : asOnWatch ? `Shown as the ${phone ? host.phoneWord : "watch"} draws it: headers close up the rows below them. Turn off ${host.viewName} to edit.`
    : empty ? NO_TILES_TEXT
    : undefined;
  const help = !host.helpOn || smart || map || asOnWatch || empty ? undefined
    : "Click a tile to change it, Shift or Cmd-click to pick several. Drag a tile to move it, or onto another tile to swap the two; drag an edge or the corner of the selected tile to resize it. Arrow keys move the selected tile, Tab picks the next one. Hidden tiles and spacers show with a dashed edge.";
  const fold = scrolls && host.helpOn;
  const settings: TemplateResult[] = [];
  const canvas = html`<div class="card canvas-card lit pe-canvas" aria-label="Page">
    <div class="stage-area pe-stage-area">
      <div class="pe-stage-top">${renderTryPill(host)}${renderCoach(host, page)}</div>
      ${status !== undefined || help !== undefined || fold ? html`<div class="under pe-under">
        ${status !== undefined ? html`<span class="tail">${status}</span>` : nothing}
        ${help !== undefined ? html`<span class="tail pe-hint">${help}</span>` : nothing}
        ${fold ? html`<span class="tail pe-fold-text">${phone ? stagePhoneEndText(host.phoneWord) : STAGE_WATCH_END_TEXT}</span>` : nothing}
      </div>` : nothing}
      <div class="pe-stage-body">
        ${renderLibraryStage(host, page, pages, input, kind, (at, on) => smart || map || asOnWatch ? renderWatchPagePreview(at) : renderEditScreen(host, page, at, on), settings)}
      </div>
      ${host.screenToast === undefined ? nothing : html`<div class="pe-screen-toast" role="status">
        <span>${host.screenToast}</span>
        <button type="button" class="pe-screen-toast-x" aria-label="Close" title="Close" @click=${() => { host.screenToast = undefined; }}>${uiIcon("close")}</button>
      </div>`}
      <div class="pe-dock-area">
        ${renderStageTools(host, headers, smart, phone, renderLiveStrip(host, page, tile))}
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
  const label = watchTryLabel(host.uiState, host.draft?.document) ?? watchPageTryLabel(host.uiState, host.draft?.document, host.selectedPageId);
  return label === undefined ? nothing : html`<div class="pe-try-pill" role="status">${uiIcon("show")}<span>Previewing ${label} · click to keep</span></div>`;
}

/** The note over the stage for someone new to it: a tile is clicked to
 * edit it. Gone for good after the first click on a tile, or its Close. */
function renderCoach(host: EditorStageHost, page: WatchPage): TemplateResult | typeof nothing {
  if (host.coachDone || !host.editableTilePage(page) || watchPageTiles(page).length === 0 || host.asOnWatch) return nothing;
  if (watchTryLabel(host.uiState, host.draft?.document) !== undefined || watchPageTryLabel(host.uiState, host.draft?.document, host.selectedPageId) !== undefined) return nothing;
  return html`<div class="pe-coach" role="note">
    <span class="pe-coach-ic" aria-hidden="true">${uiIcon("tap")}</span>
    <span>${host.stacked ? "Tap a tile to edit it." : "Click a tile to edit it. Drag it to move it."}</span>
    <button type="button" class="pe-coach-x" aria-label="Close" title="Close" @click=${() => host.endCoach()}>${uiIcon("close")}</button>
  </div>`;
}

/** Preview on, last in the stage's dock beside Live preview
 * (`renderPreviewSeg`): a click on the other kind of Both edits there. */
export function renderPreviewOn(host: EditorStageHost): TemplateResult {
  return renderPreviewSeg({
    kind: host.previewKind,
    duo: host.sideBySide,
    phones: host.phones,
    onPick: (k) => host.pickPreview(k),
    onBoth: () => { host.sideBySide = true; },
  });
}

/**
 * The stage's body: a picture per kind of device the page shows on
 * (`shownScreens`), the watch first, each one editable: a drag or a resize
 * on a picture arranges that screen only. The edited kind's picture is
 * drawn with `input`; the other's on the first device of its kind
 * (`companionInput`). Beside the settings each picture stands in a frame
 * as tall as the stage leaves it, and its page scrolls inside that frame
 * (the wheel, the trackpad, or a drag near its top or foot), fading out at
 * the foot while more is below (`markFrames`); Full page in the toolbar
 * draws every picture at its page's full height and the stage scrolls
 * instead. The caption opens Layout. Where a kind
 * has no device showing the page, offer a link to add
 * one (`renderAddKindLink`). A stacked editor scrolls as one page, so its
 * pictures are always whole and it has no such button.
 */
function renderLibraryStage(host: EditorStageHost, page: WatchPage, pages: readonly WatchPage[], input: WatchPagePreviewInput, edited: WatchScreen, draw: (input: WatchPagePreviewInput, screen: WatchScreen) => TemplateResult, settings: TemplateResult[]): TemplateResult {
  const shown = host.gestures.shownScreens(page);
  // A kind no device of which shows the page; one Preview on hides is not.
  const missing = host.lib.library === undefined || host.libraryItem === undefined ? []
    : WATCH_SCREENS.filter((k) => !shown.includes(k) && host.screenNames(k).length === 0);
  const side = (k: WatchScreen, last: boolean) => {
    // A picture that is no edit screen (Watch view, a smart or a map page)
    // draws the tile being tried in the inspector too.
    const at = k === edited ? input : companionInput(host, withTriedTiles(host, page), pages, input, k);
    const w = at.screen.width * (at.scale ?? 1);
    const parts = k === "watch" ? `--pe-band:${Math.round(w * WATCH_BAND_RATIO)}px;--pe-crown:${Math.round(w * WATCH_CROWN_RATIO)}px` : nothing;
    settings.push(renderScreenSettings(host, page, at, k, shown.length > 1));
    return html`<div class="lib-duo-side ${k}" data-screen-side=${k}>
      <div class="pe-frame" data-frame=${k} @scroll=${(e: Event) => onFrameScroll(host, e)}>
        <div class="pe-device ${k}" style=${parts} @click=${(e: MouseEvent) => onDeviceClick(host, e, k)}>
          ${draw(at, k)}
          <span class="pe-screen-end" hidden title=${k === "watch" ? STAGE_WATCH_END_TEXT : stagePhoneEndText(host.phoneWord)}><i></i><b>Screen 1</b></span>
        </div>
      </div>
      <button type="button" class="device-caption" title=${host.screenNames(k).join(", ")}
        aria-label=${`Layout for ${screenWord(k, host.phonePlatform)}`} @click=${() => openLayout(host, k)}>
        ${uiIcon(k === "watch" ? "watch" : "phone")}${k === "watch" ? "Watch" : host.phoneWord}${uiIcon("sliders")}
      </button>
      ${last ? missing.map((m) => renderAddKindLink(host, m)) : nothing}
    </div>`;
  };
  const mode = host.stacked ? "" : host.wholePage ? "pe-whole" : "pe-framed";
  return html`<div class="lib-duo ${mode}">${shown.map((k, i) => side(k, i === shown.length - 1))}</div>`;
}

export async function openLayout(host: EditorStageHost, screen: WatchScreen): Promise<void> {
  // The device's order, Fit to screen and tile gap are under More in the
  // page bar; the tile picked stays picked.
  host.addTileOpen = false;
  host.editScreen = screen;
  host.pageTray = "more";
  await host.updateComplete;
  const tray = host.renderRoot?.querySelector<HTMLElement>(".pb-tray[data-tray=more]");
  tray?.querySelector(`[data-layout-screen="${screen}"]`)?.scrollIntoView({ block: "nearest" });
  host.renderRoot?.querySelector<HTMLElement>("button.pb-btn[data-tray=more]")?.focus({ preventScroll: true });
}

function renderWholeButton(host: EditorStageHost): TemplateResult {
  const whole = host.wholePage;
  return html`<button type="button" class="pe-whole-btn" aria-pressed=${whole ? "true" : "false"}
    title=${whole ? "Draw each preview in its frame again, its page scrolling inside" : "Draw each preview at its page's full height, and scroll the stage"}
    @click=${() => setWholePage(host, !whole)}><span>Full page</span></button>`;
}

/** Full page on or off, for both pictures, kept for the next visit.
 * The selected tile is brought back into view, in its frame or the stage. */
export function setWholePage(host: EditorStageHost, on: boolean): void {
  host.wholePage = on;
  saveStageWhole(on);
  host.gestures.cancelGestures();
  if (host.selectedTileId !== undefined) host.revealTile = true;
}

/** A picture's frame scrolled: its fade follows at once, with no draw. */
function onFrameScroll(host: EditorStageHost, e: Event): void {
  const frame = e.currentTarget;
  if (frame instanceof HTMLElement) markFrame(host, frame);
}

/** Fade the foot of each scrollable preview while more remains below. */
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
 * A click on a device that no tile took: it picks that picture and shows the
 * page's settings. The iPhone's top row and dock sit outside its screen,
 * which is only its pages area, so the click is taken here and the screen
 * gets the focus, as a click on it would.
 */
function onDeviceClick(host: EditorStageHost, e: MouseEvent, on: WatchScreen): void {
  host.editScreen = on;
  const inScreen = (e.target as Element | null)?.closest?.(".pe-screen") ?? null;
  if (inScreen !== null) return;
  host.selectTile(undefined);
  host.renderRoot.querySelector<HTMLElement>(`.pe-screen[data-screen="${on}"]`)?.focus({ preventScroll: true });
}

/** Layout shares each preview's input for fit, spacing, order and hidden tiles. */
function renderScreenSettings(host: EditorStageHost, page: WatchPage, input: WatchPagePreviewInput, screen: WatchScreen, both: boolean): TemplateResult {
  const title = screenTitleText(screen, host.screenNames(screen), host.phonePlatform);
  // Said while the other kind is drawn too, or shows the page somewhere;
  // a map page's line, how this kind draws it, always.
  const sameInView = both && !isMapWatchPage(page) && watchScreensAlike(page);
  const status = !sameInView && (both || isMapWatchPage(page) || host.screenNames(otherWatchScreen(screen)).length > 0) ? screenStatus(page, screen, host.phonePlatform) : undefined;
  // One button for the two pictures: "Use the iPhone's order" sits under
  // the picture last pressed or dragged on (`clickedScreen`, the watch's
  // until then); the other says "Arranged differently" alone.
  const useWords = screen === host.gestures.clickedScreen ? status?.useOther : undefined;
  const chips = screenOffChips(page, screen, host.phonePlatform);
  const off = host.busy || host.editingOff(page);
  const pageId = watchPageId(page);
  const putOn = (tileId: string) => {
    const document = host.draft?.document;
    if (document === undefined || off) return;
    if (host.edit(setTileOnScreen(document, pageId, tileId, screen, true))) {
      host.editScreen = screen;
      host.selectTile(tileId);
      host.revealTile = true;
    }
  };
  const useOther = () => {
    const document = host.draft?.document;
    if (document !== undefined && !off) host.edit(useOtherScreensOrder(document, pageId, screen));
  };
  // The device's options on one centred line that wraps where it must:
  // its order, Fit to screen and, on the iPhone, Tile gap.
  const fit = host.renderFitSwitch(page, input, screen);
  const gap = host.renderTileGapChoice(page, screen);
  const options = status !== undefined || fit !== nothing || gap !== nothing;
  return html`<div class="pe-screen-lines" data-layout-screen=${screen}>
    <span class="lib-duo-l pe-screen-title" title=${title}>${uiIcon(screen === "watch" ? "watch" : "phone")}${title}</span>
    ${options ? html`<div class="pe-dopts">
      ${status === undefined ? nothing : html`<span class="pe-screen-status">${status.text}${useWords === undefined ? nothing : html` · <button type="button" class="link pe-screen-use" ?disabled=${off}
        title=${`Arrange the ${screenWord(screen, host.phonePlatform)} in the ${screenWord(otherWatchScreen(screen), host.phonePlatform)}'s order. Undo takes it back.`} @click=${useOther}>${useWords}</button>`}</span>`}
      ${fit}
      ${gap}
    </div>` : nothing}
    ${chips.length === 0 ? nothing : html`<div class="pe-screen-off" role="group" aria-label=${screenOffLead(screen, host.phonePlatform)}>
      <span class="pe-screen-off-l">${screenOffLead(screen, host.phonePlatform)}:</span>
      ${chips.map((c) => {
        const name = watchPreviewTileLabel(c.tile, input) || tileKindLabel(tileKind(tileEntityId(c.tile)));
        return c.canPutOn
          ? html`<button type="button" class="pe-off-chip" ?disabled=${off} data-off-tile=${c.id} title=${`Put ${name} on the ${screenWord(screen, host.phonePlatform)}`}
            @click=${() => putOn(c.id)}>${name}</button>`
          : html`<span class="pe-off-chip grey" data-off-tile=${c.id} title=${`The ${screenWord(screen, host.phonePlatform)} cannot draw this kind of tile`}>${name}<em>${c.tag}</em></span>`;
      })}
    </div>`}
  </div>`;
}

/** "+ Add an iPhone" (or "+ Add a watch") where a kind shows no picture
 * because no device of it shows the page: it opens the bar's "+ Add to a
 * device", where the device is ticked. Nothing in a home with no device of
 * that kind. */
function renderAddKindLink(host: EditorStageHost, screen: WatchScreen): TemplateResult | typeof nothing {
  if (!host.linkDevices.some((d) => d.kind === screen)) return nothing;
  const words = screen === "watch" ? "+ Add a watch" : host.linkDevices.some((d) => d.kind === "iphone" && d.platform !== "android") ? "+ Add an iPhone" : "+ Add a phone";
  return html`<button type="button" class="link pe-add-kind" data-add-kind=${screen} title="Show this page on another device"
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
 * The page with each tile being tried in the inspector (`tryTileEdit`)
 * in place of the stored one, for the other kind's picture of Side by
 * side: the edited stage draws the try tile by tile, and without this the
 * picture beside it kept the stored look while the pointer rested on a
 * choice. The page itself while no try is on.
 */
function withTriedTiles(host: EditorStageHost, page: WatchPage): WatchPage {
  const items = Array.isArray(page.items) ? page.items : [];
  let tried = false;
  const drawn = items.map((item) => {
    const id = (item as WatchPageTile | null)?.id;
    const swap = typeof id === "string" ? watchTriedTile(host.uiState, id, host.draft?.document) : undefined;
    if (swap === undefined) return item;
    tried = true;
    return swap;
  });
  return tried ? { ...page, items: drawn } : page;
}

/**
 * What the other kind's preview of Side by side is drawn with: the
 * edited preview's states, symbols and renders, on the screen of the
 * device its title names (`pictureOwnerOf`: the first device of that kind
 * that has the page, else the home's first of the kind, else the
 * reference one), at the zoom that kind is drawn at.
 * That device's own settings are not read: an iPhone takes its look's
 * defaults, as the phone does before its settings load.
 */
export function companionInput(host: EditorStageHost, page: WatchPage, pages: readonly WatchPage[], input: WatchPagePreviewInput, kind: PreviewKind): WatchPagePreviewInput {
  const owner = host.pictureOwnerOf(kind);
  // The edited stage's own: its phone frame, its live cameras and its
  // smart rule pick.
  const rest: WatchPagePreviewInput = { ...input };
  delete rest.phone;
  delete rest.liveCameras;
  delete rest.smart;
  // The look of the newest device of its kind that shows the page.
  rest.appVersion = host.screenLookVersion(kind);
  if (kind === "iphone") {
    const phone = phonePagesLayout(phoneModelForScreenSize(owner?.screen_size, owner?.platform), { look: phonePageLookOf(undefined), titleRow: phoneTopRowTakesRoom(undefined, phonePageShowsTitle(page)) });
    return { ...rest, page, pages, behavior: undefined, phone, screen: phonePagesScreen(phone), scale: host.stageScale * PHONE_STAGE_ZOOM };
  }
  const screen = (caseForScreenSize(owner?.screen_size) ?? REFERENCE_CASE).screen;
  return { ...rest, page, pages, behavior: undefined, screen, scale: host.stageScale };
}

/**
 * The stage's dock, one floating bar centred at its foot: the picked
 * tile's states to try (`renderLiveStrip`, absent with no tile to try),
 * the zoom (out, the percent, in, and Fit), Watch view on a page with
 * headers, the Live preview switch (with an instant hint saying what off
 * and on draw), and Preview on (`renderPreviewOn`), a thin line between
 * each group. Its words never wrap: a long tile name is cut short, and the
 * states scroll sideways when the bar runs out of room. Fit is the
 * default and fills the stage (`stageDrawing`); a step holds until Fit or
 * the editor closes.
 */
export function renderStageTools(host: EditorStageHost, headers: boolean, smart: boolean, phone = false, states: TemplateResult | typeof nothing = nothing): TemplateResult {
  const sep = html`<span class="tb-sep" aria-hidden="true"></span>`;
  const scale = host.stageScale;
  const fitting = host.zoom === undefined;
  const fit = host.stageFit.fit(stageFitZoom(host.narrow || host.stacked));
  // The percent is of the device's own points: an iPhone is drawn at
  // `PHONE_STAGE_ZOOM` of the watch's zoom.
  const shownAs = (zoom: number): string => stageZoomLabel(phone ? zoom * PHONE_STAGE_ZOOM : zoom);
  const device = phone ? host.phoneWord : "watch";
  return html`<div class="stage-tools pe-dock pe-fbar" role="toolbar" aria-label="Stage tools">
    ${states === nothing ? nothing : html`${states}${sep}`}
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
        title=${`Headers pull the rows below them up on the ${deviceWord(host.linkKind, host.phonePlatform)}. Editing is off while this is on.`}
        @click=${() => { host.asOnWatch = !host.asOnWatch; host.gestures.cancelGestures(); }}><span class="word keep">${host.viewName}</span></button>` : nothing}
    ${smart ? nothing : html`${sep}<label class="pe-switch pe-live pe-tip"
        data-tip=${host.liveStates
          ? "Live preview: on. The tiles are drawn with Home Assistant's real states. Turn it off to draw every tile on."
          : "Live preview: off. Every tile is drawn on, as the page looks with everything active. Turn it on to draw the tiles with Home Assistant's real states."}>
        <input type="checkbox" role="switch" .checked=${live(host.liveStates)}
          @change=${(e: Event) => host.setLive((e.target as HTMLInputElement).checked)} />
        <span class="word keep">Live preview</span>
      </label>`}
    ${host.stacked ? nothing : html`${sep}${renderWholeButton(host)}`}
    ${sep}${renderPreviewOn(host)}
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

/** The page on a flat grid, with every tile a button. While a handle is
 * dragged, the page drawn is the resize's preview, so the pushed tiles move
 * live. */
/** What the edit screen draws: the page (the resize's preview while a
 * handle is dragged), its grid, and how many rows and pixels it takes. */
export function editStage(host: EditorStageHost, page: WatchPage, input: WatchPagePreviewInput, on: WatchScreen) {
  const s = input.scale ?? 1.5;
  const screen = input.screen;
  // A gesture is drawn on the picture it began on only.
  const g = host.gesture?.started && host.gesture.screen === on ? host.gesture : undefined;
  const move = g?.kind === "move" ? g : undefined;
  const resize = g?.kind === "resize" ? g : undefined;
  const raw = resize?.preview?.page ?? page;
  const shown = screenDrawnPage(raw, on);
  const topInset = page.fullScreen === true ? 0 : watchPreviewTopInset(input);
  const square = stageGrid(screen.width, topInset, s, watchPreviewSideInset(input));
  // A Fit to screen page is edited as its device draws it. Its rows are the
  // stored page's, so they hold still under a drag and move at the drop.
  const fit = fitsOnScreen(page, on)
    ? fitPageRows(screenDrawnPage(page, on), square.unit / s, watchFitHeight(input, page), fitSmallestTile(on))
    : undefined;
  const grid = withFitRows(square, fit);
  // A pick of several reaches as deep as its lowest tile moved.
  const reach = move?.cell && move.group !== undefined
    ? Math.max(...move.group.map((m) => m.rect.row + moveDelta(move, move.cell!).drows + m.rect.rowSpan))
    : move?.cell ? move.cell.row + move.rect.rowSpan : resize?.preview ? resize.preview.rect.row + resize.preview.rect.rowSpan : 0;
  // The Add tile spot, at the place a new tile would land on the stored
  // page. Its rows are kept whether or not it is drawn just now (it hides
  // while a tile moves or a save runs), so the device never changes height
  // under the pointer.
  const slot = addSlotRect(host, page, on);
  // Never more rows than an edit may reach: a tile stored past the last
  // row would otherwise draw a million of them.
  const rows = Math.min(WATCH_EDITOR_MAX_ROWS, stageRows(watchPageExtent(raw, on), rowsOnScreen(grid, screen.height * s), Math.max(reach, slot === undefined ? 0 : slot.row + slot.rowSpan)));
  const gridHeight = rowTopPx(grid, rows) - grid.spacing;
  const height = Math.max(screen.height * s, grid.top + gridHeight);
  return { s, screen, move, resize, shown, grid, rows, gridHeight, height, slot, scrolls: height > screen.height * s + 0.5 };
}

/**
 * Where a picture's dashed "+ Add tile" spot sits: one plain tile's size
 * (the app's own new tile, `WATCH_TILE_DEFAULTS.tile`) after the screen's
 * last tile (`lastFreeWatchCell`), which is where `addWatchTile` puts a
 * new tile of that size on that screen, so the spot shows where the
 * dialog's tile lands. Undefined where a tile cannot be added: a smart
 * page, a map page, Watch view on, or past the last row an edit may reach.
 */
function addSlotRect(host: EditorStageHost, page: WatchPage, on: WatchScreen): WatchRect | undefined {
  if (isSmartWatchPage(page) || isMapWatchPage(page) || host.editingOff(page)) return undefined;
  const { colSpan, rowSpan } = WATCH_TILE_DEFAULTS.tile;
  const cell = lastFreeWatchCell(page, colSpan, rowSpan, on);
  if (cell.row + rowSpan > WATCH_EDITOR_MAX_ROWS) return undefined;
  return { col: cell.col, row: cell.row, colSpan, rowSpan };
}

/**
 * The dashed "+ Add tile" spot on the edit screen (`addSlotRect`): one
 * tile's cell drawn in the accent, the stage's way to the Add a tile view.
 * It is no tile: nothing on the page holds it, so it is never picked,
 * dragged, counted, saved or dropped on, and a press on it never starts a
 * drag or clears the pick. Not drawn while a save runs or while a tile, an
 * edge or a part is dragged, though its rows stay (`editStage`). A
 * press on a tile that has not moved yet leaves it, so a plain click on a
 * tile never makes it blink.
 */
function renderAddSlot(host: EditorStageHost, grid: StageGrid, slot: WatchRect | undefined): TemplateResult | typeof nothing {
  // A smart page, a map page and Watch view have no spot (`addSlotRect`).
  if (slot === undefined || host.saving || host.gesture?.started === true) return nothing;
  const box = cellRectPx(grid, slot);
  const radius = Math.min(box.width, box.height) * 0.18;
  return html`<button type="button" class="pe-add-slot" title="Add a tile here"
    style=${`left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px;border-radius:${radius}px;font-size:${Math.max(10, Math.min(15, box.height * 0.16))}px`}
    @pointerdown=${(e: PointerEvent) => e.stopPropagation()}
    @click=${(e: MouseEvent) => { e.stopPropagation(); host.openAddTile(); }}><b aria-hidden="true">+</b><span>Add tile</span></button>`;
}

/**
 * One picture's edit screen, for screen `on`: the page as that screen
 * arranges it (`screenDrawnPage`), every tile pressable and draggable
 * there. A picked tile is ringed on every picture; its handles and its
 * parts show on the picture it was pressed on (`clickedScreen`) only.
 */
function renderEditScreen(host: EditorStageHost, page: WatchPage, input: WatchPagePreviewInput, on: WatchScreen): TemplateResult {
  const { s, screen, move, resize, shown, grid, rows, gridHeight, height, slot } = editStage(host, page, input, on);
  // The pointer arithmetic reads the grid as this picture drew it.
  host.stageGeom[on] = { screen, sideInset: watchPreviewSideInset(input), topInset: watchPreviewTopInset(input), fit: grid.fit };
  // The preview's own layout on the flat grid: the same side safe area and
  // unit as the watch, so each tile sits where `cellRectPx` puts its cells.
  const flat = watchPreviewLayout(shown, screen, { flat: true, sideInset: watchPreviewSideInset(input), topInset: watchPreviewTopInset(input) });
  const layout = grid.fit === undefined ? flat : layoutOnFitRows(flat, grid.fit, true);
  const phone = input.phone !== undefined;
  const width = screen.width * s;
  const handles = on === host.gestures.clickedScreen;
  const selected = handles ? host.selectedTileId : undefined;
  const seen = new Set<string>();
  const keyOf = (placed: PlacedWatchTile): string => {
    const id = tileIdOf(placed.tile).toUpperCase();
    const key = id === "" || seen.has(id) ? `#${placed.index}` : id;
    seen.add(key);
    return key;
  };
  // The handles are a single tile's: a pick of several is ringed, not sized.
  const selectedPlaced = selected === undefined || host.multiPicked ? undefined : layout.tiles.find((t) => sameWatchId(t.tile.id, selected));
  const selBox = resize?.preview
    ? cellRectPx(grid, resize.preview.rect)
    : selectedPlaced && !move
      ? cellRectPx(grid, drawnRect(watchTileRect(selectedPlaced.tile)))
      : undefined;
  const back = previewFramedScreenLayers(input, shown, s, screen, host.photoUrl);
  // The tile faces fade from one look to the next (a color, a glow, a
  // state tried), but not while anything is dragged, a tile, an edge, a
  // part or a number, where the fade would trail the pointer; nor on the
  // draw that changes the scale (a Fit after a resize, a zoom step), where
  // every glow and shadow grows at once.
  const still = host.gesture?.started !== true && !host.scrub.active && host.drawnScales[on] === s;
  host.drawnScales[on] = s;
  // The tiles the other screen does not show wear this screen's badge.
  const only = screenOnlyTileIds(page, on);
  // The grid's cells show only while a tile is moved or resized.
  return renderPreviewFrame(input, s, html`<div class="wp-screen pe-screen ${host.saving ? "saving" : ""} ${move || resize ? "moving" : ""} ${still ? "pe-fades" : ""}" tabindex="-1" role="group"
    data-screen=${on} aria-label=${`${phone ? platformNounTitle(host.phonePlatform) : "Watch"} layout of ${watchPageName(page)}`}
    style=${`width:${width}px;height:${height}px;background:${back.background}`}
    @click=${() => host.selectTile(undefined)}>
    ${back.layers}
    ${phone ? nothing : renderWatchClock(screen, s, layout.topInset, input.icons)}
    ${renderPreviewPageTitle(input, shown, s, layout.topInset)}
    <svg class="pe-cells" width=${width} height=${gridHeight} viewBox=${`0 0 ${width} ${gridHeight}`}
      style=${`top:${grid.top}px`} aria-hidden="true"><path d=${cellsPath(grid, rows, 3 * s)} /></svg>
    ${height > screen.height * s + 0.5 ? renderWatchScreenFold(screen.height * s, phone) : nothing}
    ${move ? renderMoveGhosts(host, move, shown, grid) : nothing}
    ${repeat(layout.tiles, keyOf, (placed) => renderStageTile(host, placed, input, layout.unit, grid, move, on, handles, only))}
    ${renderAddSlot(host, grid, slot)}
    ${selBox ? html`<div class="pe-sel ${resize?.preview?.overlaps ? "no" : ""}" aria-hidden="true"
        style=${`left:${selBox.left}px;top:${selBox.top}px;width:${selBox.width}px;height:${selBox.height}px;${handleSizes(selBox)}`}>
        ${repeat(shownHandles(selBox, grid, resize?.handle), (h) => h, (h) => html`<span class="pe-handle ${h}" title=${host.saving ? SAVING_TEXT : "Drag to resize"}
          @pointerdown=${(e: PointerEvent) => host.gestures.onHandlePointerDown(e, h, on)}
          @click=${(e: Event) => e.stopPropagation()}></span>`)}
      </div>` : nothing}
  </div>`, `${phone ? platformNounTitle(host.phonePlatform) : "Watch"} showing ${watchPageName(page)}`);
}

function renderStageTile(host: EditorStageHost, placed: PlacedWatchTile, input: WatchPagePreviewInput, unit: number, grid: StageGrid, move: MoveGesture | undefined, on: WatchScreen, handles: boolean, only: ReadonlySet<string> = new Set()): TemplateResult {
  const s = grid.scale;
  const { tile } = placed;
  const id = tileIdOf(tile);
  // The flat layout puts a tile where `cellRectPx` does; one stored past
  // the last row is drawn pulled up and cut, as the phone's editor does.
  const stored = watchTileRect(tile);
  const drawn = drawnRect(stored);
  const box0 = drawn === stored ? undefined : cellRectPx(grid, drawn);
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
  const grabbed = move !== undefined && sameWatchId(id, move.tileId);
  // A pick of several follows the pointer together: each picked tile
  // shifts as far as the grabbed one has from its own place.
  const follower = !grabbed && move?.group !== undefined && id !== "" && move.group.some((m) => sameWatchId(m.id, id));
  const moving = grabbed || follower;
  const partner = move?.outcome?.kind === "swap" && sameWatchId(id, move.outcome.targetId);
  let shift = "";
  if (grabbed) shift = `transform:translate(${move.left - left}px, ${move.top - top}px);`;
  else if (follower) {
    const from = cellRectPx(grid, drawnRect(move.rect));
    shift = `transform:translate(${move.left - from.left}px, ${move.top - from.top}px);`;
  }
  // A part being dragged is drawn where the pointer puts it, the tile
  // otherwise as stored, until the drop writes it.
  const partDrag = host.gesture?.kind === "part" && host.gesture.started && sameWatchId(host.gesture.tileId, id) ? host.gesture : undefined;
  // A choice pointed at in the inspector draws in place of the stored look
  // (`tryTileEdit`), on every picked tile, and fades in as any edit does.
  const drawnTile = partDrag === undefined ? (watchTriedTile(host.uiState, id, host.draft?.document) ?? tile) : withArrange(tile, partDrag.arrange);
  const cell = { width: width / s, height: height / s };
  // On a Fit to screen page the face is the short tile the iPhone draws;
  // `tile` keeps the rows a move and a resize read.
  const faceTile = grid.fit === undefined ? drawnTile : fitDrawnTile(drawnTile, cell.height, unit);
  const face = renderWatchTileFace(faceTile, cell, input, unit);
  const headParts = selected && handles && !inMulti && id !== "" ? renderStageHeadParts(host, faceTile, cell, input, unit, s) : nothing;
  // The ring of a selected tile follows the tile's own corners, which are
  // the watch's, or 22 points in an iPhone's iPhone look
  // (`previewTileCornerRadius`).
  const radius = previewTileCornerRadius(input, width / s, height / s, undefined, unit) * s;
  const box = `left:${left}px;top:${top}px;width:${width}px;height:${height}px;border-radius:${radius}px;${shift}`;
  const spacer = tileKind(tileEntityId(tile)) === "spacer";
  // A tile the watch leaves out now, as Live preview draws the states: faded
  // with a dashed edge and a tag saying why, still there to be picked. Off
  // Live preview every tile is drawn on, so none is.
  const hiddenBy = input.stateMode === "live" && input.states !== undefined ? stageHiddenReason(tile, input.states, input.templates) : undefined;
  const tag = hiddenBy === undefined ? nothing : html`<span class="pe-hid-tag">${stageHiddenText(hiddenBy)}</span>`;
  // A spacer draws next to nothing on the watch: a dashed outline and its
  // word show where it is.
  const word = spacer ? html`<span class="pe-spacer-word" aria-hidden="true">Spacer</span>` : nothing;
  // A tile the other screen does not show: a small badge in its top-right
  // corner naming this screen, "Watch only" (`screenOnlyTileIds`).
  const alone = id !== "" && only.has(id.toUpperCase()) ? screenOnlyText(on, host.phonePlatform) : undefined;
  const badge = alone === undefined ? nothing
    : html`<span class="pe-only" data-only=${on} title=${alone} aria-hidden="true">${uiIcon(on === "watch" ? "watch" : "phone")}</span>`;
  const names = [label, kindLabel, tileEntityId(tile), hiddenBy === undefined ? "" : stageHiddenText(hiddenBy), alone ?? ""];
  const looks = `${spacer ? "spacer" : ""} ${hiddenBy === undefined ? "" : "faded"}`;
  if (id === "") {
    // A tile stored with no id: no edit can name it until it has one, which
    // a click gives it (`pickTileWithNoId`). It never drags.
    return html`<button type="button" class="pe-tile noid ${looks}" style=${box}
      aria-label=${`${label !== "" && label !== kindLabel ? `${label}, ${kindLabel}` : kindLabel}, with no id`}
      title=${[...names, "This tile has no id yet. Click it to give it one and edit it."].filter((t, i, all) => t !== "" && all.indexOf(t) === i).join(" · ")}
      @click=${(e: MouseEvent) => { e.stopPropagation(); host.editScreen = on; host.pickTileWithNoId(tile); }}>${face}${word}${tag}</button>`;
  }
  return html`<button type="button" class="pe-tile ${looks} ${selected ? "sel" : ""} ${hovered ? "hov" : ""} ${moving ? "moving" : ""} ${partner ? "partner" : ""} ${inMulti ? "multi" : ""}"
    data-tile=${id} style=${box}
    aria-label=${label !== "" && label !== kindLabel ? `${label}, ${kindLabel}` : kindLabel} aria-pressed=${selected ? "true" : "false"}
    title=${[...names, host.saving ? SAVING_TEXT : ""].filter((t, i, all) => t !== "" && all.indexOf(t) === i).join(" · ")}
    @pointerdown=${(e: PointerEvent) => host.onTilePointerDown(e, id, on)}
    @pointerenter=${() => host.peekStageTile(id, true)}
    @pointerleave=${() => host.peekStageTile(id, false)}
    @click=${(e: MouseEvent) => {
      e.stopPropagation();
      host.editScreen = on;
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
    }}>${face}${headParts}${word}${tag}${badge}</button>`;
}

/** Where a drop would put the tile: the target place, green for a move,
 * accent for a swap with where the other tile goes, red when refused. */
function renderMoveGhosts(host: EditorStageHost, move: MoveGesture, page: WatchPage, grid: StageGrid): TemplateResult | typeof nothing {
  const outcome = move.outcome;
  if (outcome === undefined || outcome.kind === "same") return nothing;
  const box = (b: { left: number; top: number; width: number; height: number }) =>
    `left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px`;
  const kind = outcome.kind === "none" ? "no" : outcome.kind === "swap" ? "swap" : "ok";
  if (move.group !== undefined) {
    // One ghost per picked tile, at its own place moved by the grabbed
    // tile's delta; held inside the columns, so a refused aim off the side
    // never widens the card.
    const { dcols, drows } = moveDelta(move, outcome.cell);
    return html`${move.group.map((m) => {
      const col = Math.max(0, Math.min(WATCH_GRID_COLUMNS - m.rect.colSpan, m.rect.col + dcols));
      const row = Math.max(0, m.rect.row + drows);
      return html`<div class="pe-ghost ${kind}" data-ghost-tile=${m.id} style=${box(cellRectPx(grid, { col, row, colSpan: m.rect.colSpan, rowSpan: m.rect.rowSpan }))}></div>`;
    })}`;
  }
  const at = cellRectPx(grid, { ...outcome.cell, colSpan: move.rect.colSpan, rowSpan: move.rect.rowSpan });
  let partner: TemplateResult | typeof nothing = nothing;
  if (outcome.kind === "swap") {
    const other = host.tileOn(page, outcome.targetId);
    if (other !== undefined) {
      const r = watchTileRect(other);
      partner = html`<div class="pe-ghost swap-to" style=${box(cellRectPx(grid, { ...outcome.targetCell, colSpan: r.colSpan, rowSpan: r.rowSpan }))}></div>`;
    }
  }
  return html`<div class="pe-ghost ${kind}" style=${box(at)}></div>${partner}`;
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
