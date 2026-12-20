// `<wa-page-editor>`: one page of the home's library, edited in the library
// itself (library mode, `library/item-mode.ts`), on `/library/pages/<id>`.
//
// The page is drawn at a device's own size (Preview on), renamed, and its
// tiles are moved, swapped, resized and deleted on the page, with undo, redo
// and a save that merges when another save landed too. A save reaches every
// device that has the page.
//
// Every edit is a function of `edit.ts` applied to a `WatchPagesDraft`
// (`draft.ts`), which keeps the undo steps and merges a change from elsewhere
// into the edits (`rebase`). The drafts live in `kept.ts`, keyed by
// `libraryDraftKey`, so they outlast this element: the panel makes a new one
// each time the route opens. Tiles are selected by id, never by place, so a
// merge that reorders them keeps the selection on the same thing.
//
// The pointer arithmetic (pixels to cells, the drag threshold, the auto
// scroll) is in `stage.ts`, without any DOM.
//
// A tile's own parts move only on the Inside the tile section's live tile: the
// part picked there is outlined, and a press on a part picks it and drags it,
// while the stage's tile draws where it lands. On the stage a drag or an arrow
// key always moves the tile. The pick is the section's own (`arrangePickedPart`
// in `arrange-model.ts`), and the math is `one-look/arrange.ts`.
//
// The panel loads this module on its own, with one `import()`, when its route
// is a library page, and draws the element in its own shadow tree. The element has
// a shadow root of its own, so none of the panel's rules reach it; it reads
// the panel's `--wa-*` colors, which do, takes the panel's form rules from
// `form-styles.ts`, and keeps every other rule here. Nothing this module
// imports may import `icons.ts`: the panel hands its symbol provider in
// through `icons`, and tells of glyphs arriving through `iconsTick`.
//
// Part 3c's two views, the tile settings and the Add tile dialog, are
// modules of their own (`tile-settings.ts`, `add-tile.ts`) that this element
// calls with a host (`editor-host.ts`). They draw with the panel's field rows
// from `editors.ts`, whose drags on a number (`SCRUB_START`, `SCRUB_END`)
// stop here: the panel hears them as gestures on the complication draft.
//
// Every page lives once in the home's library (`library/`), and a device
// picks from it: the page's stage carries a tick per device
// (`library/pick`), and its delete asks "This device" or "Every device".
// The words are `library-editing.ts`.
//
// Plan: app repo docs/pages_in_home_assistant_step3.md, and
// docs/one_library_plan_2026-10.md, step 3.

import type { DesignerStartWith } from "./designer-start.js";
import { editorStackStyles } from "./editor-stacks.js";
import { fitFoldStyles, fitFolds, foldSwatch } from "./fit-folds.js";
import { type DevicePlatform, gateVersion, platformNoun, platformNounTitle, platformOf } from "../device-platform.js";
import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { live } from "lit/directives/live.js";
import { repeat } from "lit/directives/repeat.js";
import {
  type HassEntityState,
  type HassLike,
  type OwnerSummary,
  type WatchConfigRecord,
  type WatchConfigSummary,
  fetchCloudStatus,
  fetchConfigEntries,
  fetchOwners,
  fetchHttpActions,
  fetchWatchConfig,
  fetchWatchConfigSummary,
  renderTemplates,
  subscribeWatchConfig,
} from "../ha-api.js";
import { watchCameraLiveEntity, watchCameraRows, watchEditorLiveCameras } from "./camera-live.js";
import type { HomeMapDocument } from "../home-map/model.js";
import { homeMapRead } from "../home-map/store.js";
import { beginColumnDrag } from "../column-split.js";
import { deviceColor, deviceColorsCache } from "../device-colors.js";
import { type LibraryItem, devicesFor, libraryItem, libraryItems, pagesDocumentFor, sameId } from "../library/model.js";
import { newestAppVersion, oneLookForEvery } from "../version.js";
import { LibraryController } from "../library/store.js";
import { SHOWN_ON_TEXT, type TickChip, libraryTicksStyles, renderTickChip, renderTicks } from "../library/ticks.js";
import { libraryErrorText } from "../library/client.js";
import {
  fetchLibraryRecord,
  DELETE_EVERY_DEVICE,
  DELETE_THIS_DEVICE,
  libraryDeleteText,
  libraryDeleteTitle,
  libraryDraftKey,
  libraryItemIO,
  type LibraryItemRef,
  libraryModeStyles,
  libraryOwners,
  type PreviewKind,
  onDevicesQuestion,
  previewOwner,
  renderStripSaved,
  sameLibraryItem,
  startPreviewKind,
  startSideBySide,
  summaryRevision,
} from "../library/item-mode.js";
import { followDeliveries, onEachDeviceLines, onEachDeviceStyles, renderOnEachDevice } from "../library/on-each-device.js";
import { changeDevicePicks } from "./all-pages-picks.js";
import { picksIO } from "./all-pages-io.js";
import {
  TILE_ON_TEXT,
  screenOffChips,
  screenOffLead,
  screenOnlyText,
  screenOnlyTileIds,
  screenStatus,
  screenTitleText,
  screenTitleWord,
  screenWord,
  takeScreenMoveToast,
  tileOnChipTitle,
} from "./device-differences.js";
import { dirtyElsewhereText, unsavedTicksText } from "./library-editing.js";
import { type UntickAsk, askUntick, clearComplicationTaps, tickItem } from "./library-editing-io.js";
import {
  MUSIC_ASSISTANT_DOMAIN,
  WATCH_TEMPLATE_DEBOUNCE_MS,
  WATCH_TEMPLATE_REFRESH_MS,
  type WatchHomeData,
  type WatchTemplateRender,
  watchCloudTTSAvailable,
  watchHasConfigEntry,
  watchMergedRenders,
  watchRefusedRenders,
  watchMusicAssistantPresent,
  watchSaveSpeakerWarning,
  watchTemplateRowLimit,
  watchTemplateRequests,
  watchTemplatesToAsk,
  watchTemplateSignature,
} from "./app-model.js";
import { appSettingsStyles } from "./app-settings.js";
import { WATCH_DESIGNER_WORDS, designerSettingsStyles, resizeDesignerTile } from "./designer-settings.js";
import { isDesignerTile } from "./designer-budget.js";
import { type TemplateTilePicture, templateEditorStyles } from "./template-editor.js";
import { SCRUB_END, SCRUB_START, betaPill } from "../editors.js";
import { watchHomeMapFloorSummary } from "./home-map-tile.js";
import {
  canvasStyles,
  chromeTokens,
  columnStyles,
  inspectorStyles,
  leftCardStyles,
  rowListStyles,
  topBarStyles,
} from "../editor-chrome.js";
import { sectionCard } from "../editor-chrome.js";
import { formStyles, rangeFill } from "../form-styles.js";
import { HeadBar, headBarStyles } from "../head-bar.js";
import { SECTION_COLOR } from "../kinds.js";
import { type IconProvider, REFERENCE_CASE, caseForScreenSize } from "../renderer.js";
import { SymbolBrowser } from "../symbols.js";
import { type TestControl, testControlFor } from "../test-controls.js";
import { type UiIconName, uiIcon } from "../ui-icons.js";
import {
  type SettingDevice,
  pagesUnreadableText,
  watchAppDevices,
  watchName,
  watchRecordUnreadable,
} from "../watch-settings.js";
import { mayAddFirst, renderLibraryWaitOuts } from "../move-wait-out.js";
import { type LinkDevice, deviceWord, linkDevicesOf, pictureOwnerId } from "./devices.js";
import { pageEntityIds, pageShareFileName, pageShareText } from "./page-share.js";
import { type SharePageForm, openSharePageDialog, renderSharePageDialog, sharePageDialogStyles } from "./share-page-dialog.js";
import { COPY_NEEDS_TWO_TEXT, type CopyForm, copyDevices, copyDialogStyles, newCopyForm, openCopyDialog, renderCopyDialog, runCopy, tickCopyForm } from "./make-copy.js";
import { newItemDialogStyles } from "../library/new-dialog.js";
import { type AddTilePictureFrame, type AddTileViewHost, addTileStyles, renderAddTile } from "./add-tile.js";
import { type WatchPhoneTilesGroup, type WatchPhoneTilesPicker, watchAddRefusalText, watchPhoneTilesGroup } from "./add-tile-list.js";
import {
  type WatchCatalog,
  type WatchCatalogVoice,
  watchCatalogEventIsNews,
  watchCatalogFromRecord,
  watchCatalogReadMeansNone,
  watchCatalogWithStatusPages,
  watchStatusPagesFromRecord,
} from "./catalog.js";
import { type WatchHttpLibrary, readWatchHttpLibrary, watchCatalogWithHttpLibrary, watchHttpLibraryReadMeansNone } from "./http-library.js";
import { voiceDocumentOfRecord, watchVoiceFallbacks } from "../watch-voice/defaults.js";
import { type WatchPagesApplyOptions, type WatchPagesDraft, type WatchPagesSaveResult, saveWatchPagesDraft } from "./draft.js";
import { type TilePick, type TileSettingsHost, type WatchPagesEditorHost, NO_ICONS, ScrubRun, extendHost, memoIconNames, watchKeysTypeText } from "./editor-host.js";
import {
  type WatchCell,
  type WatchDropOutcome,
  type WatchNudgeDirection,
  type WatchRect,
  type WatchResizeHandle,
  type WatchResizePreview,
  WATCH_EDITOR_MAX_ROWS,
  canMoveWatchTilesBy,
  deleteWatchTile,
  dropWatchTile,
  findWatchPage,
  giveWatchTileId,
  lastFreeWatchCell,
  listedWatchPages,
  moveWatchTilesBy,
  newWatchPage,
  newWatchPageName,
  nudgeWatchTile,
  previewWatchTileResize,
  randomWatchId,
  resizeWatchTile,
  watchPageCopy,
  withNewTileIds,
  sameWatchId,
  setTileOnScreen,
  setWatchPageName,
  tileOnlyOnScreen,
  useOtherScreensOrder,
  watchDropOutcome,
  watchResizeHandleRect,
  watchScreenTileRect,
  watchTileAtCell,
  watchTileRect,
} from "./edit.js";
import { registerWatchPagesDrafts } from "./hook.js";
import {
  anyWatchPagesDirty,
  anyWatchPagesUnsent,
  dropAllWatchPages,
  forgetWatchPagesDraft,
  keepWatchPagesSelection,
  keptWatchPagesDraft,
  keptWatchPagesSelection,
  takeWatchPagesRecord,
  watchPagesSavesDone,
} from "./kept.js";
import {
  type PlacedWatchTile,
  type WatchPage,
  type WatchPageTile,
  type WatchPagesDocument,
  WATCH_GRID_COLUMNS,
  asWatchPagesDocument,
  isHiddenWatchPage,
  isJsonObject,
  isMapWatchPage,
  isSmartWatchPage,
  isSystemWatchPage,
  isVirtualTileKind,
  type WatchPageLayout,
  type WatchScreen,
  WATCH_SCREENS,
  otherWatchScreen,
  watchScreensAlike,
  tileGeometry,
  tileDrawsOn,
  tileEntityId,
  tileKind,
  tileKindLabel,
  tileLabel,
  watchPageExtent,
  watchPageHasHeader,
  watchPageId,
  watchPageName,
  watchMapPageTile,
  watchPageTiles,
  watchPagesOf,
  watchScreenPage,
} from "./model.js";
import { WATCH_MAP_PAGE_WORDS, setWatchMapPage, watchMapPageFloorId, watchMapPageRefusal, watchMapPageRemovedCount } from "./map-page.js";
import { setWatchPageFitToScreen, setWatchPageTileGap, watchPageSettings } from "./page-settings-model.js";
import { phoneTileGapOfPage } from "./one-look/metrics.js";
import { fitDrawnTile, fitPageRows, fitSmallestTile, fitsOnScreen, fitStateWords, fitTileNote, layoutOnFitRows, type FitRows } from "./fit-rows.js";
import { watchSkippedTileNames } from "./phone-tiles-model.js";
import {
  type WatchPagePreviewInput,
  renderMapPageArt,
  renderPreviewFrame,
  renderWatchPagePreview,
  watchFitHeight,
  watchFitState,
  watchTileSquashed,
  renderWatchScreenFold,
  renderWatchTileFace,
  watchTemplateTextScale,
  watchTemplateTileLook,
  type WatchTilePreviewAs,
  watchTileStatesAs,
  watchTileOneLookModel,
  watchPagePreviewScrolls,
  watchPagePreviewStyles,
  watchPreviewTileLabel,
  previewFramedScreenLayers,
  previewScreenLayers,
  previewTileCornerRadius,
  renderPreviewPageTitle,
  watchEntityActive,
  watchScreenColor,
  watchTileHidden,
  watchTileSymbol,
} from "./preview.js";
import { PagePhotoStore } from "./page-photo-store.js";
import { WATCH_TILE_DEFAULTS, addWatchTile, watchAddRefusal, watchAddThemeOf, watchKindColor, watchThemeDisplayName } from "./tile-new.js";
import { phonePageShowsTitle, renderWatchClock, watchPreviewLayout, watchPreviewSideInset, watchPreviewTopInset } from "./preview.js";
import { WATCH_BEZEL_RATIO, WATCH_CROWN_RATIO, WATCH_RIM_RATIO, watchFrameStyles } from "../watch-frame.js";
import {
  PHONE_BEZEL_RATIO,
  PHONE_RIM_RATIO,
  ANDROID_PHONE_SIZE_TEXT,
  PHONE_SIZE_TEXT,
  isAndroidPhoneModel,
  PHONE_STAGE_ZOOM,
  type PhonePagesLayout,
  phoneFrameStyles,
  phoneModelForScreenSize,
  phonePageLookOf,
  phonePagesDotsOf,
  phonePagesLayout,
  phoneTopRowTakesRoom,
  phonePagesScreen,
} from "../phone-frame.js";
import { type WatchPagesNote, watchCommandError, watchPagesSaveNote } from "./save-note.js";
import {
  forgetTileSettingsNotes,
  renderHomeMapLooks,
  renderHomeMapPlace,
  renderTileInspector,
  tileHeadHasEntity,
  tileInspectorParts,
  openTileFoldOf,
  type TileInspectorPart,
  tileSettingsStyles,
  stylingEnumField,
} from "./tile-settings.js";
import {
  TILE_HEAD_BOX_PARTS,
  TILE_HEAD_GOES_TO,
  type TileHeadPart,
  renderTileFoot,
  renderTileHead,
  tileHeadPartAt,
  tileHeadPartRects,
  tileHeadStyles,
} from "./tile-head.js";
import { forgetTileTry, watchTriedTile, watchTryLabel } from "./picture-choice.js";
import { type WatchGroupActions, renderPickedGroupCard, renderTileGroupLine } from "./group-settings.js";
import {
  PAGE_DEVICES_FOLD,
  PAGE_MAP_FOLD,
  PAGE_SWITCHER_FOLD,
  PAGE_WATCH_FOLD,
  WATCH_PAGE_CHIP_COLOR,
  pageLookFoldIds,
  pageSettingsStyles,
  pageCard,
  pageLookTint,
  pageSettingSummary,
  renderPageReset,
  renderPageSettingBody,
  watchPageSectionChanged,
  watchPageTryLabel,
  watchTriedPage,
} from "./page-settings.js";
import {
  type NameFieldInput,
  type TypedName,
  ON_NO_DEVICE_TEXT,
  hintsOn,
  pageDevicesText,
  pageFrameStyles,
  renderBarMeta,
  renderHintsButton,
  renderNameInPlace,
  renderNameRow,
  renderPreviewSeg,
  renderSaveState,
  renderSwitcherButton,
  renderUndoRedo,
  setHintsOn,
} from "./page-frame.js";
import { type SwitcherSettingsHost, renderSwitcherLine } from "./switcher-settings.js";
import { watchTileKindColor } from "./tile-settings-options.js";
import { ARRANGE_GRID, snappedArrangePart } from "./arrange-snap.js";
import type { OneLookPreviewModel } from "./one-look/render.js";
import { type FoldId, anySectionOpen, sectionOpen, setSectionOpen, setSectionsOpen } from "./fold-memory.js";
import { specialSettingsStyles } from "./special-settings.js";
import { watchCameraRefreshDefaults, watchDeviceSiblings, watchObjectName } from "./special-model.js";
import { prepareWatchPagesSave, readSmartConfig } from "./smart-model.js";
import {
  AUTO_PAGE_WORDS,
  renderSmartPageBody,
  renderSmartRulesCard,
  smartFoldIds,
  smartSelectedRuleIndex,
  smartSettingsStyles,
  smartStageFacts,
  smartSwitchPressed,
} from "./smart-settings.js";
import { setWatchTileArrange, watchTileArrange } from "./tile-settings-model.js";
import {
  type ArrangeStageParts,
  arrangeFrame,
  arrangePickedPart,
  arrangeResizeNote,
  arrangeStageParts,
  arrangeStartFor,
  setArrangePickedPart,
} from "./arrange-model.js";
import { ARRANGE_PARTS, type ArrangePart, type TileArrange, encodeTileArrange, normalizeTileArrange, withArrangePart } from "./one-look/arrange.js";
import type { OneLookPhotoLight } from "./one-look/glow.js";
import {
  type StageGrid,
  autoScrollStep,
  cappedScrollStep,
  cellAtPx,
  rowTopPx,
  withFitRows,
  cellsPath,
  cellDelta,
  cellRectPx,
  draggedCorner,
  frameScrollState,
  loadPageInspectorWidth,
  loadStageLive,
  loadStageWhole,
  nearestCell,
  PAGE_INSPECTOR_MAX,
  PAGE_INSPECTOR_MIN,
  PAGE_INSPECTOR_WIDTH,
  PAGE_WIDE_WIDTH_KEY,
  PAGE_STAGE_MIN,
  pastDragThreshold,
  PAGE_ZOOM_STEPS,
  rowsOnScreen,
  savePageInspectorWidth,
  saveStageLive,
  saveStageWhole,
  stageFitZoom,
  stageGrid,
  stageRows,
  stageZoomIn,
  stageZoomLabel,
  stageZoomOut,
} from "./stage.js";
import { STAGE_FILL_MAX, type StageFillDrawing, StageFitWatch } from "./stage-fit.js";
import { quickMenuEdits, tileHasQuickMenu } from "../watch-menus/tile-quick-menu.js";
import type { MenuTargets } from "../watch-menus/model.js";

// The entry file asks whether a page draft holds edits before it lets the
// person leave; it cannot import this chunk to find out, so the chunk tells it.
// The tile card's Quick menu edits wait for the page's Save too, so they
// count as edits to leave (`quickMenuEdits`).
registerWatchPagesDrafts({
  dirty: () => anyWatchPagesDirty() || quickMenuEdits.dirty,
  unsent: () => anyWatchPagesUnsent() || (quickMenuEdits.dirty && !quickMenuEdits.saving),
  savesDone: watchPagesSavesDone,
  drop: () => { quickMenuEdits.discard(); dropAllWatchPages(); },
});

// The browser's own "Leave site?" question while any kept draft holds edits.
// The panel asks too, but it removes its listener when it is torn down (a
// visit to another sidebar page), while the drafts live on in this module
// until the tab closes; so the chunk keeps a listener of its own, added once.
if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", (e: BeforeUnloadEvent) => {
    if (!anyWatchPagesDirty() && !quickMenuEdits.dirty) return;
    e.preventDefault();
    // Safari ignores `preventDefault` here and reads `returnValue`.
    e.returnValue = "";
  });
}

/** The keys held back while a number is dragged (`onKeyDown`). */
const SCRUB_HELD_KEYS: ReadonlySet<string> = new Set(["Escape", "Delete", "Backspace", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);

const IS_MAC = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const MOD = IS_MAC ? "⌘" : "Ctrl+";

/** At or below this content width the stage stacks over the settings, the
 * editor scrolls as one page and the top bar wraps onto more rows (the
 * `@container` rules on `.layout.pe-layout` say the same). Since the side
 * card is one column wide (`PAGE_INSPECTOR_WIDTH`), it stays beside the
 * stage down to here: stacked, a click on a tile opened settings out of
 * sight below it (the judges of 2026-12-17, at a 1100px window). */
/** The least gap between two devices side by side on the stage, CSS px. */
const DUO_GAP = 28;
const PE_STACK_WIDTH = 800;
/** From this width up to the wide look (2000px) the tile's settings take
 * half the editor (Jesse's pick B, 2026-12-20), and the stage keeps at
 * least `PE_ROOMY_STAGE_MIN`. The dragged width has its own key, since a
 * width saved for the narrow card would pin this one narrow. */
const PE_ROOMY_WIDTH = 1200;
const PE_ROOMY_STAGE_MIN = 520;
const PE_ROOMY_WIDTH_KEY = "wrist-assistant-panel.pages.roomy-inspector-width.v1";

/** The picked tiles' row thumbnails' box, CSS px: the complication editor's
 * layer thumbs. */
const THUMB_W = 44;
const THUMB_H = 22;
/** A picked tile's picture: the tile's own face, as large as fits this box,
 * with no well around it. */
const TILE_THUMB_H = 30;
/** Each page card's picture in the switcher's popover, CSS px wide. */
const CARD_THUMB_W = 76;
/** A page's picture is at most this many times as tall as it is wide: an
 * iPhone's tall pages area shows its top. */
const PAGE_THUMB_MAX_RATIO = 1.4;
/** A tile drawn large in the settings is never past this scale, so a small
 * tile does not read as a big one. */
const HEAD_TILE_MAX_SCALE = 3;
/** The Arrangement section's live tile, which the parts are dragged on, is
 * larger: as large as fits this box. */
const ARRANGE_TILE_W = 300;
const ARRANGE_TILE_H = 150;
/** A small tile is drawn this large at most there, so its parts can be grabbed. */
const ARRANGE_TILE_MAX_SCALE = 6;
/** How near a line, in pixels on screen, a dragged part jumps to it. */
const ARRANGE_SNAP_PIXELS = 7;
/** The shortest a part's box is drawn on screen, so a thin bar can be pressed. */
const ARRANGE_PART_MIN_PIXELS = 12;
/** A look's card in that section. */
const ARRANGE_LOOK_W = 72;
const ARRANGE_LOOK_H = 44;
/** The box a state's tile is drawn in, in the Look card's strip of states. */
const LOOK_STATE_W = 84;
/** The box the side card's head draws the selected tile in, CSS px. */
const HEAD_TILE_BOX = { width: 112, height: 84 } as const;
/** The settings sheet's tile, in its bar, on a one column editor. */
const SHEET_TILE_BOX = { width: 60, height: 40 } as const;
/** The tile at the top of its settings while it has no live one to drag on. */
const BENCH_TILE_BOX = { width: 240, height: 150 } as const;
/** The sheet as a bar at the foot only, CSS px. */
const SHEET_PEEK = 74;
/** The page bar's buttons, by what each opens. */
type PageTray = "theme" | "background" | "title" | "more";
const PAGE_TRAY_TITLES: Readonly<Record<PageTray, string>> = {
  theme: "The page's theme",
  background: "The page's background",
  title: "The page's title",
  more: "More of the page's settings",
};
/** Where this browser keeps that the stage's first note was read. */
const COACH_KEY = "wa-page-editor-coach";
function readCoachDone(): boolean {
  try { return globalThis.localStorage?.getItem(COACH_KEY) === "1"; } catch { return false; }
}
/** The settings sheet's half height, as a share of the editor's, and the
 * least it is: the stage keeps the rest. */
const SHEET_HALF = 0.56;
const SHEET_HALF_MIN = 280;
/** The gap over the sheet, its top margin in `editorStackStyles`. */
const SHEET_GAP = 12;
/** Room left under the picked tile when the sheet is half up: above the
 * sheet the stage shows that tile and little else (Jesse, 2026-12-19). */
const SHEET_TILE_ROOM = 14;
const LOOK_STATE_H = 48;
/** The watch's band stubs on the stage, each as a share of its screen's width. */
const WATCH_BAND_RATIO = 0.1;
/** The room the Screen 1 mark takes beside a device, px. */
const SCREEN_END_ROOM = 56;
/** Height reserved for the device caption and its gap. */
const STAGE_LINES_ROOM = 44;
const STAGE_WATCH_END_TEXT = "The mark beside the watch shows where its screen ends. The page scrolls on below it.";
const stagePhoneEndText = (phone: string) => `The mark beside the ${phone} shows where its screen ends. The page scrolls on below it.`;
/** How long a section gone to from the head (a fact, a part of its tile,
 * Hide, Change) keeps its amber wash, ms. */
const FIND_FLASH_MS = 1100;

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

/** A copy of a tile with ids of its own (`withNewTileIds` in `edit.ts`). */
const withNewIds = withNewTileIds;

export { watchPageCopy };

export { pageDevicesText };

/** The page's tiles in reading order: by row, then by column. */
function tilesInReadingOrder(page: WatchPage): WatchPageTile[] {
  return watchPageTiles(page)
    .map((tile, index) => ({ tile, index, rect: watchTileRect(tile) }))
    .sort((a, b) => a.rect.row - b.rect.row || a.rect.col - b.rect.col || a.index - b.index)
    .map((t) => t.tile);
}

/** A copy of a tile to add to the same page: a new id, out of any group, and
 * a new own id in its entity id for the kinds that carry one. Placed by the
 * add (`addWatchTile`). */
function duplicateOf(tile: WatchPageTile): WatchPageTile {
  const copy = withNewIds(tile);
  delete copy.groupId;
  return copy;
}

type Note = WatchPagesNote;

/** A press on a tile or a resize handle, from pointer down to up. It counts as
 * a drag once it has travelled `STAGE_DRAG_THRESHOLD`. */
interface GestureBase {
  pointerId: number;
  pageId: string;
  tileId: string;
  startX: number;
  startY: number;
  clientX: number;
  clientY: number;
  started: boolean;
  /** The picture the press began on: the screen the gesture arranges, and
   * the only one that draws it. */
  screen: WatchScreen;
  captured?: Element;
  /** The draft's `baseVersion` when the press began. A base that moves
   * under a gesture (a merge) makes its baseline wrong, so it is cancelled. */
  baseVersion: number;
}

interface MoveGesture extends GestureBase {
  kind: "move";
  /** Where on the tile it was grabbed, in pixels from its top left. */
  grab: { x: number; y: number };
  /** The tile's place when the press began. */
  rect: WatchRect;
  /** The dragged tile's top left on the screen now, in pixels. */
  left: number;
  top: number;
  cell?: WatchCell;
  pointerTileId?: string;
  outcome?: WatchDropOutcome;
  /** A pick of several dragged by one of them: every picked tile with its
   * place when the press began, the grabbed one among them. They all move by
   * the grabbed tile's columns and rows, never swap, and go all or nothing
   * (`moveWatchTilesBy`). Absent for a tile dragged alone. */
  group?: { id: string; rect: WatchRect }[];
}

/** How far a drag moves the grabbed tile, in columns and rows: from its
 * place when the press began to the cell it is aimed at. */
function moveDelta(move: MoveGesture, cell: WatchCell): { dcols: number; drows: number } {
  return { dcols: cell.col - move.rect.col, drows: cell.row - move.rect.row };
}

interface ResizeGesture extends GestureBase {
  kind: "resize";
  handle: WatchResizeHandle;
  startRect: WatchRect;
  /** The page when the press began: what every preview starts from. */
  basePage: WatchPage;
  /** Where the press began, in pixels from the screen's top left. */
  startLocal: { x: number; y: number };
  /** The last rectangle the handle asked for that stays on the grid. */
  rect: WatchRect;
  preview?: WatchResizePreview;
}

/** A drag of the picked part of the selected tile, whose Arrangement is
 * Free (`arrange-model.ts`): the part follows the pointer by shares of the
 * tile, drawn with `arrange` until the pointer up writes it, one undo step. */
interface PartGesture extends GestureBase {
  kind: "part";
  part: ArrangePart;
  /** The tile's arrangement when the press began. */
  from: TileArrange | undefined;
  /** The arrangement the pointer asks for now. */
  arrange: TileArrange | undefined;
  /** The tile's parts when the press began, and the scale they were drawn at. */
  stage: ArrangeStageParts;
  scale: number;
  /** Option or Alt is down: the part goes where the pointer puts it. */
  free: boolean;
  /** The lines it has landed on now, to draw, from the face's top left. */
  guides: { x?: number; y?: number };
}

type Gesture = MoveGesture | ResizeGesture | PartGesture;

/** The page as one picture of the stage draws it: that screen's places in
 * the tile fields (`watchScreenPage`), and only the tiles on that screen, so
 * a kind the watch cannot draw is left out of the watch's picture (its chip
 * names it) on a page without `screens` too. A tile that needs no change is
 * the page's own object, so a click on one with no id still finds it. */
function screenDrawnPage(page: WatchPage, screen: WatchScreen): WatchPage {
  const drawn = watchScreenPage(page, screen);
  if (!Array.isArray(drawn.items)) return drawn;
  const items = drawn.items.filter((raw) => !isJsonObject(raw) || tileDrawsOn(raw, screen));
  return items.length === drawn.items.length ? drawn : { ...drawn, items };
}

/** The selected tile in one picture of the stage, for the inspector's large
 * tiles (`selectedTilePicture`). */
interface SelectedTilePicture {
  readonly kind: WatchScreen;
  /** The page with that screen's places in its tile fields. */
  readonly shown: WatchPage;
  readonly screen: { width: number; height: number };
  readonly phone: PhonePagesLayout | undefined;
  readonly appVersion: string | null | undefined;
  readonly layout: WatchPageLayout;
  readonly placed: WatchPageLayout["tiles"][number];
  /** The tile to draw: that screen's places, and any choice being tried. */
  readonly drawn: WatchPageTile;
}

/** `tile` drawn with `arrange` in place of its own (Default removes it). */
function withArrange(tile: WatchPageTile, arrange: TileArrange | undefined): WatchPageTile {
  const out: WatchPageTile = { ...tile };
  const encoded = encodeTileArrange(arrange);
  if (encoded === undefined) delete out.arrange;
  else out.arrange = encoded;
  return out;
}

const PART_WORDS: Readonly<Record<ArrangePart, string>> = { icon: "icon", name: "name", state: "state", bar: "bar", button: "button" };

/** The part of `home-assistant-js-websocket`'s connection that tells of a
 * reconnect. Both optional: a test double or another frontend may lack them. */
interface HassConnectionEvents {
  addEventListener?(type: "ready", listener: () => void): void;
  removeEventListener?(type: "ready", listener: () => void): void;
}

function errText(err: unknown): string {
  return watchCommandError(err).message;
}

function errCode(err: unknown): string | undefined {
  return watchCommandError(err).code;
}

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

function tileIdOf(tile: WatchPageTile): string {
  return typeof tile.id === "string" ? tile.id : "";
}

function sameRect(a: WatchRect, b: WatchRect): boolean {
  return a.col === b.col && a.row === b.row && a.colSpan === b.colSpan && a.rowSpan === b.rowSpan;
}

/** Fields where keys type text: the editor's own keys stay out of them. A
 * slider or a menu is not one, so Cmd+Z there undoes the edit it made
 * (`watchKeysTypeText`). */
function isTextField(node: EventTarget | undefined): boolean {
  if (!(node instanceof HTMLElement)) return false;
  return watchKeysTypeText(node.tagName, node instanceof HTMLInputElement ? node.type : undefined, node.isContentEditable);
}

/** Whether no element has focus: the active element, followed through shadow
 * roots, is the body or the document element. */
function nothingFocused(): boolean {
  let active: Element | null = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active === null || active === document.body || active === document.documentElement;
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

const PAGE_END_TEXT = `The page ends at row ${WATCH_EDITOR_MAX_ROWS}.`;
const SAVING_TEXT = "Saving. Tiles and pages move again once the save is done.";

/** What the iPhone's picture is: its pages screen, at the size every
 * iPhone is drawn at, since the phone does not report its screen. */
export const PHONE_FRAME_TEXT = `The iPhone's pages screen. ${PHONE_SIZE_TEXT}`;
/** The same for an Android phone's pages screen. */
export const ANDROID_PHONE_FRAME_TEXT = `The phone's pages screen. ${ANDROID_PHONE_SIZE_TEXT}`;

/** An empty page's line, beside its Add a tile button. */
const NO_TILES_TEXT = "No tiles yet.";

/** How long the edge handles are: four tenths of the side, 8 to 20 pixels,
 * so even a one cell tile shows its handles apart from the corner. */
function handleSizes(box: { width: number; height: number }): string {
  const along = (side: number) => Math.round(Math.max(8, Math.min(20, side * 0.4)));
  return `--pe-hv:${along(box.height)}px;--pe-hh:${along(box.width)}px;`;
}

/** A picture's natural size, loaded as an image (a camera's snapshot, whose
 * `entity_picture` is a tokened path on Home Assistant itself). Undefined
 * when it does not load within 15 seconds. */
function loadImageNaturalSize(url: string): Promise<{ width: number; height: number } | undefined> {
  return new Promise((resolve) => {
    const image = new Image();
    const done = (size: { width: number; height: number } | undefined) => {
      window.clearTimeout(timer);
      image.onload = null;
      image.onerror = null;
      resolve(size);
    };
    const timer = window.setTimeout(() => done(undefined), 15_000);
    image.onload = () => done(image.naturalWidth > 0 && image.naturalHeight > 0 ? { width: image.naturalWidth, height: image.naturalHeight } : undefined);
    image.onerror = () => done(undefined);
    image.src = url;
  });
}

export class WaPageEditor extends LitElement {
  @property({ attribute: false }) hass?: HassLike;
  /** The home's devices, as the panel holds them. */
  @property({ attribute: false }) owners: readonly OwnerSummary[] = [];
  @property({ type: Boolean, reflect: true }) narrow = false;
  /** The panel's symbol provider, shared so the symbol file is read once. */
  @property({ attribute: false }) icons?: IconProvider;
  /** Bumped by the panel each time `icons` has something new to draw: the
   * symbol file, or a glyph fetched on its own. The provider tells the
   * panel, not this element; a new number here is what draws again. */
  @property({ attribute: false }) iconsTick = 0;
  /** Loads a picture and reads its natural size, for a camera's ratio
   * detection. The default loads it as an image; the harness and tests
   * stand one in so nothing goes to the network. */
  @property({ attribute: false }) loadImageSize: (url: string) => Promise<{ width: number; height: number } | undefined> = loadImageNaturalSize;
  /** The top bar offers Home Assistant's menu, as the panel's own bar does on
   * a phone or with the sidebar hidden (`hook.ts`). */
  @property({ attribute: false }) haMenu = false;
  @property({ attribute: false }) onHaMenu?: () => void;
  /** Back to the Pages tab. */
  @property({ attribute: false }) onBack?: () => void;
  /** The way back's words when it goes somewhere other than the list: the
   * device's name, when the editor was opened from that device's page. */
  @property({ attribute: false }) backLabel?: string;
  /** The panel's own buttons for the bar's right end. */
  @property({ attribute: false }) barActions: TemplateResult | typeof nothing = nothing;
  /** The home keeps phone pages (`phone-pages.ts`): an iPhone is a device
   * the page can be drawn on (Preview on) and ticked on too. Off, watches
   * only. */
  @property({ attribute: false }) phones = false;
  /** The box in the panel's Watch app header the bar is drawn in
   * (`head-bar.ts`). Without one the bar is drawn on top, as it always was. */
  @property({ attribute: false }) barHost: HTMLElement | undefined = undefined;
  /** Library mode (`library/item-mode.ts`): this one page, edited in the
   * library with no device. `watchId` is then only the device it is drawn
   * on ("Preview on"), which also lends its catalog, behavior, voice,
   * status pages and pages; the draft is kept under `libraryDraftKey`, and
   * nothing of a device's own (order, Hide here, history) is shown. */
  @property({ attribute: false }) libraryItem: LibraryItemRef | undefined = undefined;
  /** Library mode: open another page of the library, from the page picker. */
  @property({ attribute: false }) onOpenItem?: (id: string) => void;
  /** Library mode: open a device's board focused on it, where its order is
   * changed (the On each device card). */
  @property({ attribute: false }) onOpenBoard?: (ownerId: string) => void;
  /** Open a Designer tile of the page in the complication editor, by the
   * page's library id and the tile's id. The page's draft stays kept, so the
   * editor reads the tile as it is here, saved or not. */
  @property({ attribute: false }) onOpenDesigner?: (pageId: string, tileId: string, start?: DesignerStartWith) => void;
  private readonly headBar = new HeadBar(this);

  @state() private watchId?: string;
  /** Library mode's Preview on: the kind of device drawn on. `watchId` is
   * then the home's first device of that kind, or undefined with none. */
  @state() private previewKind: PreviewKind = "watch";
  /** Library mode's Side by side: the other kind is drawn beside the edited
   * preview, from the reference of that kind's first device. */
  @state() private sideBySide = false;
  /** Library mode: an On each device Hide here write is running. */
  @state() private hideBusy = false;
  /** The inspector's Help: plain hints under the rows show only while it is
   * on. Off by default, kept in this browser. */
  @state() private helpOn = hintsOn();
  /** Library mode: the delivery numbers of every device's records, for the
   * On each device card's sync words; read on open, after each write and
   * on each delivery of pages (`followDeliveries`). */
  @state() private configSummary?: WatchConfigSummary;
  private configSummarySeq = 0;
  /** Stops hearing deliveries; set while a library page is open. */
  private stopDeliveries?: () => void;
  /** The library page open now, in library mode. */
  private openedItem?: LibraryItemRef;
  /** Library mode's preview kind was picked with the library read. */
  private previewSettled = false;
  /** The summary revision a quiet read was last asked for. */
  private followedRevision?: number;
  /** Library mode's delete question is open, on this page. */
  @state() private libraryDeleteAsk?: string;
  @state() private record?: WatchConfigRecord;
  /** The iPhone's library (`catalog.ts`) for the watch on screen, undefined
   * while there is none. Kept here and never in the draft: it is read only,
   * never saved, undone or merged. */
  @state() private catalog?: WatchCatalog;
  /** The watch's own status pages record (the `status_pages` kind), read
   * only, for the status page pickers; undefined before the first read and
   * after one that failed. Its revision 0 means none: the pickers then read
   * the iPhone's list. */
  @state() private statusPagesRecord?: { revision: number; document: unknown };
  private statusPagesSeq = 0;
  /** The home's HTTP action library (`http-library.ts`), the same for every
   * watch, read when a watch opens and on a reconnect (it has no live line);
   * undefined before the first read and with an integration older than it. */
  @state() private httpLibrary?: WatchHttpLibrary;
  private httpLibrarySeq = 0;
  private pickerCatalogMemo?: { catalog: WatchCatalog | undefined; record: unknown; library: WatchHttpLibrary | undefined; out: WatchCatalog | undefined };
  /** The watch's camera refresh setting from its behavior document, for the
   * Camera task's Default words; the phone's defaults until it is read. */
  @state() private cameraRefresh: { on: boolean; debounce: string } = watchCameraRefreshDefaults(undefined);
  /** The watch's behavior document as last read, for the Pointer section's
   * read only switches; undefined while there is none or the read failed. */
  @state() private behavior?: Readonly<Record<string, unknown>>;
  private behaviorSeq = 0;
  /** The watch's voice settings document (the `voice` record) as last read,
   * for the voice defaults behind an Assist or Speak tile; undefined while
   * there is none, before the read is in, and after a read that failed. Read
   * only here: the Voice editor writes it. */
  @state() private voiceDocument?: Readonly<Record<string, unknown>>;
  private voiceSeq = 0;
  /** What the element knows of the home beyond its states (part 3f batch
   * 2): asked the first time a watch is opened and again after a reconnect.
   * Each field undefined until in; a failed call keeps what was known. */
  @state() private homeData: WatchHomeData = { musicAssistant: undefined, cloudTTS: undefined };
  private homeDataAsked = false;
  private musicSeq = 0;
  private cloudSeq = 0;
  /** The shown page's template tiles as Home Assistant renders them, by
   * tile id, each with the text it was asked for. Never in the draft;
   * cleared when another page is opened. */
  @state() private templateRenders: ReadonlyMap<string, WatchTemplateRender> = new Map();
  /** The `(tile id, text)` set last asked about (`watchTemplateSignature`);
   * a draw that finds another one asks again after the debounce. */
  private templateSignature?: string;
  /** The texts last asked about: a pause in typing asks only about what
   * differs from these (`watchTemplatesToAsk`). */
  private templateAsked: Readonly<Record<string, string>> = {};
  /** Bumped by every render call. */
  private templateRun = 0;
  /** The call that last asked about each key: an answer for a key that a newer
   * call asked about again is dropped, and the rest of it lands. */
  private templateKeyRun = new Map<string, number>();
  /** The keys Home Assistant refused to render for now, which keep their last
   * value. While there are any the page says so. */
  @state() private templateRefused: ReadonlySet<string> = new Set();
  private templateDebounce?: number;
  /** Whether the debounce waiting to fire asks about everything. */
  private templateDebounceAll = false;
  private templateInterval?: number;
  @state() private loading = false;
  @state() private loadError?: string;
  @state() private note?: Note;
  /** An untick of a device in the tick row that would clear menu slots or
   * complication taps there, asking under the row first (`askUntick`). */
  @state() private untickAsk?: UntickAsk;
  /** Whether the bar's devices pill has its chips open under it. */
  @state() private barDevicesOpen = false;
  /** Whether the bar's device chips are folded into the pill: they did not
   * fit beside the page's whole name. */
  @state() private barFold = false;
  /** The width the chips took in the bar when they last stood there, so the
   * pill unfolds only once that much room is free again. */
  private barInlineNeed = 0;
  /** The library (`library/store.ts`): every page once, with the devices
   * that have it, read from `library/summary` and read again when any
   * device's pages change. It draws the tick row over the stage, the Pages
   * card's other pages, the On each device card and the delete question.
   * Undefined before the first read and on an integration older than the
   * library, which leaves all of them off. */
  private readonly lib = new LibraryController(this, () => this.hass, () => this.linkDevices.map((d) => d.ownerId));
  /** A delete from the library is out. */
  @state() private deletingAll = false;
  /** The panel's list arrives after the panel's first draw. Until it does,
   * the view asks for the devices itself, to tell "none yet" from "not
   * loaded yet". */
  @state() private ownList?: readonly OwnerSummary[];
  private ownListAsked = false;

  @state() private selectedPageId?: string;
  @state() private selectedTileId?: string;
  /** The tiles picked together (Cmd or Ctrl-click, Shift-click, Select all),
   * the complication editor's `multi`: two or more ids on the shown page, with
   * `selectedTileId` among them as the primary (the last one clicked, and the
   * anchor of a Shift range). Empty for a single selection or none. */
  @state() private multi: ReadonlySet<string> = new Set();
  /** The tile under the pointer on the stage, which the stage tints. */
  @state() private stageHoverTileId?: string;
  /** The selected rule of a smart page (`WatchPagesEditorHost.smartRuleId`). */
  @state() private selectedSmartRuleId?: string;
  /** The page's name being typed, in the bar or in the inspector's Page.
   * Both fields show it and either's Enter or blur writes it, in one undo
   * step. */
  @state() private renaming?: TypedName;
  /** The page picker's popover is open, and what its find field holds. */
  @state() private pickerOpen = false;
  @state() private pickerFind = "";
  /** The page picker's New page or Duplicate is making a page. */
  @state() private pickerBusy = false;
  /** The save question (part 3f batch 2): Speak or Assist tiles that will
   * fall back to the default speakers. Worked out again at each draw from
   * the draft, so an edit made meanwhile is shown. */
  @state() private saveAsk = false;
  /** Draw the page as the watch does, headers pulling the rows up. Read
   * only. */
  @state() private asOnWatch = false;
  /** Draw the tiles in Home Assistant's real states (the Live switch);
   * off, every tile is drawn lit. Remembered between visits. */
  @state() private liveStates = loadStageLive();
  /** Full page: each preview drawn at its page's full height, the
   * stage scrolling, rather than standing in a frame of a set height that
   * its page scrolls inside. One choice for both previews, remembered
   * between visits. */
  @state() private wholePage = loadStageWhole();
  /** The page the pictures' frames were last drawn for. */
  private framedPageId?: string;
  /** The settings column's width as dragged by the gutter beside it, CSS
   * px, or undefined for the default. Remembered between visits. */
  @state() private inspectorWidth = loadPageInspectorWidth();
  @state() private wideInspectorWidth = loadPageInspectorWidth(undefined, PAGE_WIDE_WIDTH_KEY);
  @state() private roomyInspectorWidth = loadPageInspectorWidth(undefined, PE_ROOMY_WIDTH_KEY);
  /** Test states typed or picked in the Live strip, entity id to state: the
   * previews draw as if Home Assistant said so, Live or all on. Never saved,
   * not part of undo, dropped with another page. */
  @state() private testStates = new Map<string, string>();
  /** The state chip the pointer rests on (or that holds focus) in the Live
   * strip: the previews draw its entity in that state, over any pinned test
   * state, until the pointer leaves. */
  @state() private hoverState?: { entityId: string; state: string };
  /** The section the head took the inspector to (a fact, a part of its
   * tile, Hide or Change), washed amber for a moment, and the timer that
   * lets it go. */
  private findFlash?: { el: HTMLElement; timer: ReturnType<typeof setTimeout> };
  /** The part of the head's tile lit for the settings row under the
   * pointer, set straight on the tile's box (`onInspectorHover`), so a
   * hover never redraws the editor. */
  private headLit?: TileHeadPart;
  /** The pointer is on When it is off, so `hoverState` is that row's. */
  private offWhileHovered = false;
  /** The press now under way began on the tile already selected. */
  private pressedSelected = false;
  /** The entity whose test value is being typed in the Live strip. */
  @state() private editingValue?: string;
  /** The stage's scale as stepped with the zoom buttons, undefined while it
   * fits. Never remembered between visits: the editor opens on Fit (see
   * `stage.ts`), and a step holds only while it is open. */
  @state() private zoom: number | undefined = undefined;
  /** Fit, filling the stage's width and height both (`stage-fit.ts`, the
   * device's size from `stageDrawing`), held while a tile is dragged. No
   * device is measured: each preview stands in a frame and its page scrolls
   * inside it (or, shown whole, the stage scrolls), so Fit fits one screen
   * of the device, never a long page's length. */
  private stageFit = new StageFitWatch(this, ".pe-stage-body", () => this.stageScale, () => this.stageDrawing(), () => this.gesture !== undefined);
  /** The scale the stage was last drawn at, so a draw at a new one (a Fit
   * after a resize, a zoom step) turns the tile faces' fades off for that
   * draw: a glow growing with the zoom should not trail the window's edge. */
  private drawnScale?: number;
  /** The top bar's ··· menu is open. */
  @state() private topMenuOpen = false;
  /** Make a copy's dialog, open on the page (`make-copy.ts`). */
  @state() private copyForm?: CopyForm;
  /** Share page's dialog, on the page as shown (`share-page-dialog.ts`). */
  @state() private shareForm?: SharePageForm;
  /** The note a refused drag or resize on the stage put in the line under
   * the bar, so the next edit can take it away again. */
  private stageRefusal?: Note;
  /** The Add a tile view is open, in the settings column, for the selected
   * page. */
  @state() private addTileOpen = false;
  /** The Map page switch's question is open, for the page with this id: it
   * would remove the page's other tiles. */
  @state() private mapAsk?: string;

  /** The host's measured content width, which decides whether the stage
   * and the settings stack. Zero before the first measurement. */
  @state() private hostWidth = 0;
  private sizeObserver?: ResizeObserver;
  /** The settings sheet (a phone, a tile picked) pulled up to the bar. */
  @state() private sheetFull = false;
  /** The sheet as a bar at the foot only: the tile picked for the person
   * when the page opened (`firstPickDue`), until they open it. */
  @state() private sheetPeek = false;
  /** Which of the page's settings is open under the page bar. */
  @state() private pageTray?: PageTray;
  /** The note on the stage that says a tile is clicked to edit it, until
   * the first click on one (kept in this browser). */
  @state() private coachDone = readCoachDone();
  /** A page was just opened: its first tile is picked once it is read. */
  private firstPickDue = false;
  /** The tile the sheet last brought into view on the stage. */
  private sheetTileShown: string | undefined;
  /** When the sheet's last drag ended, so the click that follows it on the
   * grabber does not also toggle the height. */
  private sheetDragEnd = 0;
  /** The sticky block at the top (the bar and a note under it) the observer
   * measures, and its height: written to `--pe-top-h` on the host for the
   * sticky columns under it, and kept here for the drag's auto-scroll. */
  private observedTop?: HTMLElement;
  private topHeight = 0;

  /** The symbol grids' state (open, searched, recent) for the modules'
   * symbol fields. Not the panel's: its changes must draw this element. */
  private readonly symbols = new SymbolBrowser(() => this.requestUpdate());
  /** The home's page photos: the list, each photo's bytes, upload and
   * delete (`page-photo-store.ts`). */
  private readonly photos = new PagePhotoStore(() => this.hass, () => this.requestUpdate());
  /** A photo's URL for the pictures, once its bytes are in. */
  private readonly photoUrl = (id: string): string | undefined => this.photos.url(id);
  /** A listed photo's size, for fitting a tile's icon photo. */
  private readonly photoSize = (id: string): { width: number; height: number } | undefined => this.photos.size(id);
  /** The light saved in a tile's icon photo (Light Look). */
  private readonly photoGlow = (id: string): OneLookPhotoLight | undefined => this.photos.glow(id);
  /** The On photo a tile's icon photo carries (photo tiles plan, "On photo"). */
  private readonly photoOn = (id: string): string | undefined => this.photos.onUrl(id);
  /** That On photo's tint mask (photo tiles plan, "On photo tint"). */
  private readonly photoOnMask = (id: string): string | undefined => this.photos.onMask(id);
  /** The modules' view state (`WatchPagesEditorHost.uiState`). */
  private readonly uiState = new Map<string, unknown>();
  /** A drag on a number field running now: one undo step. */
  private readonly scrub = new ScrubRun();
  /** The title or box that drag holds: when it leaves the tree (its tile
   * went, its section folded) no end can come from it. */
  private scrubHandle?: Element;
  /** `memoIcons`: the provider and tick the memo was made for. */
  private iconMemo?: { provider: IconProvider; tick: number; icons: IconProvider };

  private gesture?: Gesture;
  /** A change from elsewhere arrived during a gesture or a save, and is
   * fetched once it ends. */
  private reloadPending = false;
  /** The save whose end this element waits for (its own, or one an earlier
   * element for the same page started). */
  private followedSave?: Promise<unknown>;
  /** A control to focus once drawn, by selector: the page picker's find
   * field when it opens, its button when it shuts. */
  private focusAfter?: string;
  private revealTile = false;
  /** A pick of several was just dragged: the click the browser sends after
   * the pointer up is no plain click, and must not collapse the pick. Cleared
   * by that click, the next press, or the next task. */
  private swallowTileClick = false;
  /** The selected tile's parts as the stage drew them last, while its
   * Arrangement is Free and the tile can use it: what a press, a click or an
   * arrow key on the stage reads to grab, pick or nudge a part. Drawn
   * afresh with every stage. */
  /** The same for the Arrangement section's live tile, while it draws its
   * parts. */
  private layoutArrange?: { tileId: string; stage: ArrangeStageParts; scale: number; base?: TileArrange };
  /** The look cards the Layout section drew last, kept for a running drag. */
  private readonly arrangeLookPictures = new Map<string, TemplateResult>();
  /** A press landed on a part of the selected Free tile: the click it ends
   * with picks that part in the Arrangement section's Part row, unless it
   * became a drag. */
  /** Each picture's grid as last drawn, for the pointer arithmetic: its
   * screen in points, its side room (the watch's side safe area, none on an
   * iPhone) and its room above on a page that is not full screen (the
   * watch's 34 for its clock, the iPhone's 4). */
  private stageGeom: Partial<Record<WatchScreen, { screen: { width: number; height: number }; sideInset: number; topInset: number; fit: FitRows | undefined }>> = {};
  /** The scale each picture was drawn at last, so a scale change draws once
   * without the fade. */
  private drawnScales: Partial<Record<WatchScreen, number>> = {};
  /** The picture a tile was last pressed or clicked on: where the handles
   * show, what the arrow keys move and which picture's status line holds
   * "Use the iPhone's order". Undefined until the first press, when the
   * edited kind stands in (`clickedScreen`). */
  @state() private editScreen?: WatchScreen;
  /** The one toast of a first drag or resize (`takeScreenMoveToast`). */
  @state() private screenToast?: string;
  private screenToastTimer?: ReturnType<typeof setTimeout>;
  /** What a resize took from its tile, floating over the settings so nothing
   * moves. It holds for that tile and that document: any edit or undo ends it. */
  @state() private resizeLoss?: { tileId: string; text: string; document: WatchPagesDocument };
  private resizeLossTimer?: ReturnType<typeof setTimeout>;
  /** A tile taken off its last screen: the inspector asks "Delete this
   * tile?" in place of the Tile on chips. */
  @state() private screenOffAsk?: { tileId: string; screen: WatchScreen };
  private scrollFrame?: number;
  private windowArmed = false;
  private shownDialog?: HTMLDialogElement;

  /** Bumped by every load, so a reply that arrives after another page was
   * opened, or after a newer load, is dropped. */
  private loadSeq = 0;
  private catalogSeq = 0;
  private subscribeSeq = 0;
  private unsubscribe?: () => Promise<void>;
  /** The connection whose `ready` event this element listens to. */
  private readyConnection?: HassConnectionEvents;

  private get watches(): OwnerSummary[] {
    return watchAppDevices(this.owners.length > 0 ? this.owners : (this.ownList ?? []), this.phones);
  }

  /** The page's draft, while there is a record to edit. */
  private get draft(): WatchPagesDraft | undefined {
    const key = this.recordKey;
    if (key === undefined || this.record === undefined || this.record.revision <= 0) return undefined;
    return keptWatchPagesDraft(key);
  }

  /** What the page's record, its kept draft and its kept selection are
   * keyed by: the page's `libraryDraftKey`. */
  private get recordKey(): string | undefined {
    return this.libraryItem === undefined ? undefined : libraryDraftKey(this.libraryItem);
  }

  /** Editing is off while a page with headers is shown as on the watch. */
  private editingOff(page = this.currentPage()): boolean {
    return this.asOnWatch && page !== undefined && watchPageHasHeader(page);
  }

  /** Whether the page is being saved. The save belongs to the kept draft,
   * not to this element, so another page's save never shows here and an
   * element made during a save still knows of it. */
  private get saving(): boolean {
    const key = this.recordKey;
    return (key !== undefined && (keptWatchPagesDraft(key)?.saving ?? false)) || quickMenuEdits.saving;
  }

  /** The page or the tile card's Quick menu holds edits for Save. */
  private get unsaved(): boolean {
    return (this.draft?.dirty ?? false) || quickMenuEdits.dirty;
  }

  private stopQuickMenu: (() => void) | undefined;

  private get busy(): boolean {
    return this.saving || this.gesture !== undefined;
  }

  /** A change from elsewhere waits: `busy`, or a number being dragged. The
   * drag edits (it is no gesture of `busy`), but a merge under it would be
   * undone by its next step, and the next save would write that back. */
  private get holdReload(): boolean {
    return this.busy || this.scrub.active;
  }

  constructor() {
    super();
    // On the element itself: the field rows dispatch these from inside the
    // shadow root, bubbling and composed, and they go no further than here.
    this.addEventListener(SCRUB_START, this.onScrubStart);
    this.addEventListener(SCRUB_END, this.onScrubEnd);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("pointerdown", this.onWindowPointerDown, true);
    this.stopQuickMenu = quickMenuEdits.listen(() => this.requestUpdate());
    this.watchSize();
    this.listenForReconnect();
    // Back in the tree after a visit elsewhere: the record may have moved.
    if (this.openedItem !== undefined) {
      this.openPreview(this.watchId);
      this.openItem(true);
    }
    // The bar goes back into the header on the next draw.
    if (this.barHost !== undefined) this.requestUpdate();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("pointerdown", this.onWindowPointerDown, true);
    this.stopQuickMenu?.();
    this.stopQuickMenu = undefined;
    this.headBar.clear();
    this.sizeObserver?.disconnect();
    this.observedTop = undefined;
    if (this.findFlash !== undefined) clearTimeout(this.findFlash.timer);
    this.findFlash = undefined;
    this.stopListeningForReconnect();
    this.reloadPending = false;
    this.cancelGestures();
    this.endScrub();
    this.endSubscription();
    this.stopDeliveries?.();
    this.stopDeliveries = undefined;
    this.stopTemplates();
    this.loadSeq++;
    this.catalogSeq++;
    this.statusPagesSeq++;
    this.httpLibrarySeq++;
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (this.hass) {
      if (changed.has("hass")) this.listenForReconnect();
      if (this.owners.length === 0 && !this.ownListAsked) {
        this.ownListAsked = true;
        fetchOwners(this.hass).then(
          (reply) => { this.ownList = reply.owners; },
          () => { this.ownList = []; },
        );
      }
      if (this.libraryItem !== undefined) this.followLibraryItem(this.libraryItem);
    }
    this.followSave();
    this.reconcileSelection();
    this.closeStaleAsks();
  }

  /** Hear Home Assistant's connection come back. The live line subscribes
   * again by itself, but saves made while the socket was down sent no event
   * this element heard, so the record is read again, quietly, and merged. The
   * frontend keeps one connection object across reconnects; a new one (a new
   * `hass` from another frontend) moves the listener over. */
  private listenForReconnect(): void {
    const connection = this.hass?.connection as unknown as HassConnectionEvents | undefined;
    if (connection === this.readyConnection) return;
    this.stopListeningForReconnect();
    if (!this.isConnected || typeof connection?.addEventListener !== "function") return;
    connection.addEventListener("ready", this.onReconnect);
    this.readyConnection = connection;
  }

  private stopListeningForReconnect(): void {
    this.readyConnection?.removeEventListener?.("ready", this.onReconnect);
    this.readyConnection = undefined;
  }

  private onReconnect = (): void => {
    const key = this.recordKey;
    if (this.isConnected && key !== undefined) void this.load(key, true);
    // Deliveries while the socket was down sent no event either.
    if (this.isConnected) void this.readConfigSummary();
    const watchId = this.watchId;
    if (!this.isConnected || watchId === undefined) return;
    // A catalog the phone published while the socket was down sent no event.
    void this.loadCatalog(watchId);
    void this.loadHttpLibrary();
    void this.loadVoice(watchId);
    void this.loadStatusPages(watchId);
    // A photo the phone handed over meanwhile, or a read that failed.
    if (this.photos.listState !== "idle") void this.photos.refreshList();
    // Music Assistant or the cloud may have come or gone meanwhile, and a
    // template's entities moved without the preview hearing.
    this.loadHomeData();
    if (this.templateSignature !== undefined) this.scheduleTemplates(0, true);
  };

  /** Follow the save of the page on screen to its end, whoever started it:
   * an element made while a save was out shows "Saving…" and must learn when
   * it ended. */
  private followSave(): void {
    const key = this.recordKey;
    const done = key === undefined ? undefined : keptWatchPagesDraft(key)?.saveDone;
    if (key === undefined || done === undefined || done === this.followedSave) return;
    this.followedSave = done;
    const ended = (): void => this.saveEnded(key);
    void done.then(ended, ended);
  }

  /** A save ended. Read the shown page's record back (and whatever came in
   * meanwhile); for another page, fetch what was held back while it was
   * busy. */
  private saveEnded(key: string): void {
    this.requestUpdate();
    if (!this.isConnected) return;
    if (key === this.recordKey) {
      this.reloadPending = false;
      void this.load(key, true);
    } else {
      this.flushPending();
    }
  }

  /** Close a question whose subject is gone: the page the Add tile dialog
   * adds to was removed or turned smart by a merge. Closed properly, rather
   * than the dialog vanishing from under the focus while it is still
   * modal. */
  private closeStaleAsks(): void {
    if (this.addTileOpen) {
      // The page the dialog adds to went away, or turned into a smart page
      // or a map page, in a merge from another save.
      const page = this.currentPage();
      if (page === undefined || isSmartWatchPage(page) || isMapWatchPage(page)) this.closeAsk();
    }
  }

  protected override updated(): void {
    this.placeScreenEnds();
    this.markFrames();
    this.headBar.draw(this.barHost, () => this.renderTopBar(this.draft));
    this.fitBarDevices();
    // The dragged number's field was drawn away (an undo, a merge, a folded
    // section): its drag can send no end any more.
    if (this.scrub.active && this.scrubHandle?.isConnected !== true) this.endScrub();
    // The shown page's templates may have changed (an edit, an undo, a merge,
    // another page picked): ask Home Assistant again after the debounce.
    this.followTemplates();
    // Open each question once, when it is first drawn. Opening any closed
    // one on every draw reopened a question that was just answered: the
    // draw after the answer came before the dialog's own close event.
    const dialog = this.renderRoot.querySelector<HTMLDialogElement>("dialog.pe-ask") ?? undefined;
    if (dialog !== this.shownDialog) {
      this.shownDialog = dialog;
      if (dialog && !dialog.open) dialog.showModal();
    }
    if (this.focusAfter !== undefined) {
      const selector = this.focusAfter;
      this.focusAfter = undefined;
      this.renderRoot.querySelector<HTMLElement>(selector)?.focus();
    }
    this.observeTop();
    fitFolds(this.renderRoot.querySelector<HTMLElement>(".pe-layout > .column.inspector"), this.uiState, () => this.requestUpdate());
    this.followSheet();
    if (this.revealTile) {
      this.revealTile = false;
      // On every picture that draws it: an added tile lands last on both.
      const id = this.selectedTileId;
      const tiles = id === undefined ? [] : this.renderRoot.querySelectorAll<HTMLElement>(`.pe-tile[data-tile="${CSS.escape(id)}"]`);
      for (const tile of tiles) tile.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }

  // ── selection ──────────────────────────────────────────────────────────

  /** Keep the selection on things that still exist: the selected page, else
   * the first listed page; the selected tile when it is still on that page.
   * Runs before every draw, so an undo, a redo or a merge needs nothing of
   * its own. */
  private reconcileSelection(): void {
    const document = this.draft?.document;
    const key = this.recordKey;
    if (document === undefined || key === undefined) return;
    let page = this.selectedPageId === undefined ? undefined : findWatchPage(document, this.selectedPageId);
    const had = this.selectedTileId;
    if (page === undefined) {
      page = listedWatchPages(document)[0];
      this.selectedPageId = page === undefined ? undefined : watchPageId(page);
      this.selectedTileId = undefined;
    }
    // A map page's tile is never selected: the page's Map card holds it.
    if (this.selectedTileId !== undefined && (page === undefined || isMapWatchPage(page) || this.tileOn(page, this.selectedTileId) === undefined)) {
      this.selectedTileId = undefined;
    }
    // A page just opened shows its first tile's settings (Jesse, 2026-12-20:
    // a new person sees a tile and what can be changed on it). On a phone it
    // waits as a bar at the foot, so the page is in full view.
    if (this.firstPickDue && page !== undefined) {
      this.firstPickDue = false;
      if (this.selectedTileId === undefined && this.multi.size === 0 && this.editableTilePage(page)) {
        const first = this.readingIds(page)[0];
        if (first !== undefined) {
          this.selectedTileId = first;
          this.sheetPeek = true;
        }
      }
    }
    if (page !== undefined && isMapWatchPage(page) && this.multi.size > 0) this.multi = new Set();
    this.reconcilePick(page);
    // A tile that goes away (a delete, an undo) takes its pointerleave with it.
    if (this.stageHoverTileId !== undefined && (page === undefined || this.tileOn(page, this.stageHoverTileId) === undefined)) {
      this.stageHoverTileId = undefined;
    }
    if (had !== undefined && this.selectedTileId === undefined) {
      // The tile went (an undo, a merge): its refusals and a drag on its
      // numbers go with it. Its fields are drawn away, so no blur is due.
      forgetTileSettingsNotes(this.uiState);
      this.endScrub();
    }
    keepWatchPagesSelection(key, { pageId: this.selectedPageId, tileId: this.selectedTileId });
  }

  /** Keep a pick of several tiles on tiles the shown page still has (an
   * undo, a merge, a delete took some away): two or more left stay picked,
   * the primary moving to the last of them when it went; one left is a plain
   * selection of it; none, nothing. */
  private reconcilePick(page: WatchPage | undefined): void {
    if (this.multi.size === 0) return;
    const kept = page === undefined ? [] : [...this.multi].filter((id) => this.tileOn(page, id) !== undefined);
    const primaryKept = kept.some((id) => sameWatchId(id, this.selectedTileId));
    if (kept.length === this.multi.size && primaryKept) return;
    if (kept.length >= 2) {
      if (!primaryKept) this.selectedTileId = kept[kept.length - 1];
      this.multi = new Set(kept);
      return;
    }
    this.multi = new Set();
    this.selectedTileId = kept[0];
  }

  /** Whether a tile is picked: one of a pick of several, or the selected one. */
  private isPicked(id: string): boolean {
    if (id === "") return false;
    if (this.multi.size === 0) return sameWatchId(id, this.selectedTileId);
    for (const picked of this.multi) if (sameWatchId(picked, id)) return true;
    return false;
  }

  /** Whether several tiles are picked together. */
  private get multiPicked(): boolean {
    return this.multi.size >= 2;
  }

  /** The page's tile ids in reading order, each once; tiles with no id are
   * left out, since no edit can name them. */
  private readingIds(page: WatchPage): string[] {
    const seen = new Set<string>();
    const ids: string[] = [];
    for (const tile of tilesInReadingOrder(page)) {
      const id = tileIdOf(tile);
      if (id === "" || seen.has(id.toUpperCase())) continue;
      seen.add(id.toUpperCase());
      ids.push(id);
    }
    return ids;
  }

  /** The picked tiles' ids in reading order: the pick of several, else the
   * selected tile, else none. */
  private pickedIds(page: WatchPage | undefined = this.currentPage()): string[] {
    if (page === undefined) return [];
    if (this.multi.size === 0) {
      const id = this.selectedTileId;
      return id !== undefined && this.tileOn(page, id) !== undefined ? [id] : [];
    }
    return this.readingIds(page).filter((id) => this.isPicked(id));
  }

  /** Pick these tiles, `primary` the selected one among them. Two or more
   * are a pick of several; one is a plain selection of it; none, nothing. */
  private setPick(ids: readonly string[], primary: string | undefined): void {
    if (ids.length < 2) {
      this.selectTile(ids[0]);
      return;
    }
    // The single tile's cards make way for the pick's card: a field still
    // holding text there commits first.
    if (!this.multiPicked) this.leaveTile();
    else forgetTileTry(this.uiState);
    this.selectedTileId = primary !== undefined && ids.some((id) => sameWatchId(id, primary)) ? primary : ids[ids.length - 1];
    this.multi = new Set(ids);
  }

  /**
   * A click on a tile on the stage, as the complication
   * editor's `clickRow`. Shift picks every tile in reading order from the
   * selected one (the anchor, which stays the anchor) to this one. Cmd or
   * Ctrl adds this tile to the pick or takes it out. A plain click selects
   * this tile alone.
   */
  private clickTile(id: string, e: { shiftKey: boolean; metaKey: boolean; ctrlKey: boolean }): void {
    const page = this.currentPage();
    if (id === "" || page === undefined) return;
    const toggle = e.metaKey || e.ctrlKey;
    if (e.shiftKey && !toggle) {
      const order = this.readingIds(page);
      const anchor = this.selectedTileId !== undefined && this.tileOn(page, this.selectedTileId) !== undefined ? this.selectedTileId : id;
      const from = order.findIndex((t) => sameWatchId(t, anchor));
      const to = order.findIndex((t) => sameWatchId(t, id));
      if (from < 0 || to < 0) {
        this.selectTile(id);
        return;
      }
      this.setPick(order.slice(Math.min(from, to), Math.max(from, to) + 1), anchor);
      return;
    }
    if (toggle) {
      const picked = this.pickedIds(page);
      const had = picked.some((t) => sameWatchId(t, id));
      const next = had ? picked.filter((t) => !sameWatchId(t, id)) : [...picked, id];
      // Added, it is the primary; taken out, the primary stays unless it was
      // the one taken out.
      const primary = !had ? id : sameWatchId(id, this.selectedTileId) ? next[next.length - 1] : this.selectedTileId;
      this.setPick(next, primary);
      return;
    }
    this.selectTile(id);
  }

  /** Cmd or Ctrl+A, and Select all tiles in the ··· menu: every tile on the
   * shown page. One tile is a plain selection of it; none, nothing. */
  private selectAll(): void {
    const page = this.currentPage();
    if (page === undefined || isSmartWatchPage(page) || isMapWatchPage(page)) return;
    const ids = this.readingIds(page);
    if (ids.length === 0) return;
    this.setPick(ids, this.selectedTileId ?? ids[0]);
  }

  private currentPage(): WatchPage | undefined {
    const document = this.draft?.document;
    return document === undefined || this.selectedPageId === undefined ? undefined : findWatchPage(document, this.selectedPageId);
  }

  private tileOn(page: WatchPage, tileId: string): WatchPageTile | undefined {
    return watchPageTiles(page).find((t) => sameWatchId(t.id, tileId));
  }

  /** The stage's tint on the tile under the pointer (`stageHoverTileId`).
   * Another tile's leave does not take it away. */
  private peekStageTile(id: string, on: boolean): void {
    if (id === "") return;
    if (on) this.stageHoverTileId = id;
    else if (sameWatchId(id, this.stageHoverTileId)) this.stageHoverTileId = undefined;
  }

  /** Select one tile, or none; a pick of several collapses to it. */
  private selectTile(tileId: string | undefined): void {
    const wasMulti = this.multi.size > 0;
    if (wasMulti) this.multi = new Set();
    // A tile picked by the person opens its settings, and the note that
    // says how is no longer needed.
    this.sheetPeek = false;
    if (tileId !== undefined) this.endCoach();
    if (tileId === this.selectedTileId && !wasMulti) return;
    this.leaveTile();
    this.selectedTileId = tileId;
  }

  private endCoach(): void {
    if (this.coachDone) return;
    this.coachDone = true;
    try { globalThis.localStorage?.setItem(COACH_KEY, "1"); } catch { /* a private window */ }
  }

  /**
   * The selected tile is about to change. A settings field still holding
   * text (an entity typed in full, not picked) is let go first, so its blur
   * commit lands on its own tile now, before the press that changes the
   * selection starts a drag and makes every edit wait. A field of the page's
   * own cards (`.pe-page-insp`) is let go the same way, since they go when a
   * tile is selected. Then the old tile's refusals go and a drag on one of
   * its numbers ends.
   */
  private leaveTile(): void {
    const focused = (this.renderRoot as ShadowRoot).activeElement;
    if (focused instanceof HTMLElement && focused.closest(".ts-root, .pe-page-insp") !== null) focused.blur();
    forgetTileSettingsNotes(this.uiState);
    // A choice tried on the old tiles is not one for the new.
    forgetTileTry(this.uiState);
    // So is a question about switching the old tile off.
    this.screenOffAsk = undefined;
    this.endScrub();
  }

  /** A tile's button, on the picture it was last pressed on where it is
   * drawn there, else on the first picture that draws it. */
  private tileButton(tileId: string): HTMLElement | null {
    const tile = `.pe-tile[data-tile="${CSS.escape(tileId)}"]`;
    return this.renderRoot.querySelector<HTMLElement>(`.pe-screen[data-screen="${this.clickedScreen}"] ${tile}`)
      ?? this.renderRoot.querySelector<HTMLElement>(tile);
  }

  // ── library mode ───────────────────────────────────────────────────────

  /** Library mode: the preview device (the home's first device of the kind
   * remembered for the session, a watch to start), the page read when it
   * changes, and read again quietly once the summary says it moved on
   * elsewhere. */
  private followLibraryItem(ref: LibraryItemRef): void {
    // The kind is decided once per item, when the library says who has it.
    const owners = libraryOwners(this.lib.library, ref);
    if (!sameLibraryItem(ref, this.openedItem) || !this.previewSettled) {
      this.previewKind = startPreviewKind(this.watches, ref, owners);
      this.sideBySide = startSideBySide(this.watches, owners, this.phones);
      this.previewSettled = owners !== undefined;
    }
    const preview = previewOwner(this.watches, this.previewKind, [ref.from, ...(owners ?? [])]);
    if (preview !== this.watchId || (preview === undefined && this.openedItem === undefined)) this.openPreview(preview);
    // A device picking the save up is no change, so the live line never
    // says it: the sync words follow the deliveries, as Home's do.
    if (this.stopDeliveries === undefined && this.hass !== undefined && this.isConnected) {
      this.stopDeliveries = followDeliveries(this.hass, "pages", () => void this.readConfigSummary());
    }
    if (!sameLibraryItem(ref, this.openedItem)) {
      this.openedItem = ref;
      this.openItem();
      void this.readConfigSummary();
      return;
    }
    const moved = summaryRevision(this.lib.library, ref);
    const shown = this.record?.revision;
    if (moved !== undefined && shown !== undefined && moved > shown && moved !== this.followedRevision) {
      this.followedRevision = moved;
      void this.load(libraryDraftKey(ref), true);
    }
  }

  /** Preview on: the kind picked, drawn on the home's first device of it.
   * `keepBoth` keeps Side by side on (a click on the other preview swaps
   * which kind is edited); otherwise a kind's thumbnail shows it alone. */
  private pickPreview(kind: PreviewKind, keepBoth = false): void {
    this.sideBySide = keepBoth;
    if (kind === this.previewKind) return;
    this.previewKind = kind;
    this.openPreview(previewOwner(this.watches, kind, [this.libraryItem?.from, ...(libraryOwners(this.lib.library, this.libraryItem!) ?? [])]));
  }

  /** Read every device's delivery numbers, for the On each device card. An
   * integration older than the summary leaves the sync words out. */
  private async readConfigSummary(): Promise<void> {
    const hass = this.hass;
    if (hass === undefined || this.libraryItem === undefined) return;
    const seq = ++this.configSummarySeq;
    try {
      const summary = await fetchWatchConfigSummary(hass);
      if (seq === this.configSummarySeq) this.configSummary = summary;
    } catch {
      if (seq === this.configSummarySeq) this.configSummary = undefined;
    }
  }

  /** On each device's Hide here: the device's own pick, saved at once as on
   * its board, then the library read again. */
  private async hideOn(ownerId: string, hidden: boolean): Promise<void> {
    const hass = this.hass;
    const ref = this.libraryItem;
    if (hass === undefined || ref === undefined || this.hideBusy) return;
    this.hideBusy = true;
    const name = this.linkDevices.find((d) => sameId(d.ownerId, ownerId))?.name ?? "the device";
    try {
      const result = await changeDevicePicks(picksIO(hass), ownerId, "pages", { hidden, id: ref.id });
      if (!result.ok) this.note = { kind: "err", text: `Not changed on ${name}: ${result.message.replace(/\.$/, "")}.` };
    } catch (err) {
      this.note = { kind: "err", text: watchCommandError(err).message };
    }
    await this.lib.store?.refresh();
    this.hideBusy = false;
    void this.readConfigSummary();
  }

  /** Library mode's device to draw on: its catalog, HTTP actions, status
   * pages, behavior and voice are read and followed, for the pickers and
   * the preview. Its pages record is never read: the other pages a tile
   * can open come from the summary (`contextPages`). */
  private openPreview(watchId: string | undefined): void {
    this.watchId = watchId;
    this.catalog = undefined;
    this.catalogSeq++;
    this.statusPagesRecord = undefined;
    this.statusPagesSeq++;
    this.cameraRefresh = watchCameraRefreshDefaults(undefined);
    this.behavior = undefined;
    this.behaviorSeq++;
    this.voiceDocument = undefined;
    this.voiceSeq++;
    if (watchId === undefined) this.endSubscription();
    else this.startSubscription(watchId);
    this.loadContext(watchId);
  }

  /** Open the library page: everything about the page shown before is
   * dropped, and its record read. A quiet open (back in the tree) keeps what
   * is on screen until the read is in. */
  private openItem(quiet = false): void {
    const key = this.recordKey;
    if (key === undefined) return;
    if (!quiet) {
      this.reloadPending = false;
      this.cancelGestures();
      this.note = undefined;
      const selection = keptWatchPagesSelection(key);
      this.selectedPageId = selection.pageId;
      this.selectedTileId = selection.tileId;
      this.firstPickDue = true;
      this.sheetPeek = false;
      this.pageTray = undefined;
      this.multi = new Set();
      this.renaming = undefined;
      this.pickerOpen = false;
      this.pickerFind = "";
      this.closeAsk();
      this.endScrub();
      this.uiState.clear();
      this.stopTemplates();
      this.templateRenders = new Map();
      this.testStates = new Map();
      this.hoverState = undefined;
      this.editingValue = undefined;
      this.followedRevision = undefined;
    }
    void this.load(key, quiet);
  }

  /** The pages a tile can open and a link's label names: the preview
   * device's (from the summary, as `pagesDocumentFor` lays them out) with
   * the page being edited in its own place; the draft's alone before the
   * summary is read or with no preview device. */
  private contextPages(document: WatchPagesDocument): WatchPagesDocument {
    const lib = this.lib.library;
    const watchId = this.watchId;
    const item = this.libraryItem;
    if (item === undefined || lib === undefined || watchId === undefined) return document;
    const editing = watchPagesOf(document);
    const theirs = (pagesDocumentFor(lib, watchId).pages as WatchPage[]).filter((p) => !editing.some((e) => sameWatchId(watchPageId(e), watchPageId(p))));
    return { ...document, pages: [...editing, ...theirs] };
  }

  /** The pages a Go to page or Peek page tile can pick: `contextPages`, or
   * with no device of the kind shown (an iPhone preview in a home with no
   * iPhone), every page of the home, since none of them is any less there. */
  private linkPages(document: WatchPagesDocument): WatchPagesDocument {
    const lib = this.lib.library;
    if (lib === undefined || this.watchId !== undefined) return this.contextPages(document);
    const editing = watchPagesOf(document);
    const rest = (libraryItems(lib, "pages").map((e) => e.item) as WatchPage[]).filter((p) => !editing.some((e) => sameWatchId(watchPageId(e), watchPageId(p))));
    return { ...document, pages: [...editing, ...rest] };
  }

  // ── loading ────────────────────────────────────────────────────────────

  /** What the pickers and the preview read beside the page: the home's
   * HTTP actions and what the home has, and the preview device's catalog,
   * status pages, behavior and voice (none of those with no preview
   * device). */
  private loadContext(watchId: string | undefined): void {
    void this.loadHttpLibrary();
    if (!this.homeDataAsked && this.hass) {
      this.homeDataAsked = true;
      this.loadHomeData();
    }
    if (watchId === undefined) return;
    void this.loadCatalog(watchId);
    void this.loadStatusPages(watchId);
    void this.loadBehavior(watchId);
    void this.loadVoice(watchId);
  }

  /** Ask Home Assistant what the whole home has: a Music Assistant entry,
   * and whether its cloud can speak. Each call on its own, never in the
   * way of anything: a failed one keeps what was known (undefined at
   * first), and only the newest answer of each lands. */
  private loadHomeData(): void {
    const hass = this.hass;
    if (!hass) return;
    const music = ++this.musicSeq;
    fetchConfigEntries(hass, MUSIC_ASSISTANT_DOMAIN).then(
      (entries) => {
        if (music === this.musicSeq) this.homeData = { ...this.homeData, musicAssistant: watchHasConfigEntry(entries, MUSIC_ASSISTANT_DOMAIN) };
      },
      () => undefined,
    );
    const cloud = ++this.cloudSeq;
    fetchCloudStatus(hass).then(
      (status) => {
        if (cloud === this.cloudSeq) this.homeData = { ...this.homeData, cloudTTS: watchCloudTTSAvailable(status) };
      },
      () => undefined,
    );
  }

  // ── template renders ───────────────────────────────────────────────────

  /** After a draw: when the shown page's set of template tiles and texts is
   * not the one last asked about, ask about what changed after the debounce.
   * The 30 second clock, which asks about all of them, runs on through typing.
   * A page with no template stops the clock. */
  private followTemplates(): void {
    if (!this.isConnected || !this.hass) return;
    const page = this.draft === undefined ? undefined : this.currentPage();
    const requests = watchTemplateRequests(page);
    const signature = watchTemplateSignature(requests);
    if (signature === this.templateSignature) return;
    this.templateSignature = signature;
    if (Object.keys(requests).length === 0) {
      this.stopTemplates(false);
      return;
    }
    this.scheduleTemplates(WATCH_TEMPLATE_DEBOUNCE_MS, false);
  }

  private scheduleTemplates(delay: number, all: boolean): void {
    if (this.templateDebounce !== undefined) window.clearTimeout(this.templateDebounce);
    this.templateDebounceAll ||= all;
    this.templateDebounce = window.setTimeout(() => {
      const askAll = this.templateDebounceAll;
      this.templateDebounce = undefined;
      this.templateDebounceAll = false;
      void this.refreshTemplates(askAll);
    }, delay);
    this.templateInterval ??= window.setInterval(() => void this.refreshTemplates(true), WATCH_TEMPLATE_REFRESH_MS);
  }

  /** Stop both clocks and drop any answer still out. `forget` also forgets
   * the set last asked about, so the next draw asks afresh. */
  private stopTemplates(forget = true): void {
    if (this.templateDebounce !== undefined) window.clearTimeout(this.templateDebounce);
    if (this.templateInterval !== undefined) window.clearInterval(this.templateInterval);
    this.templateDebounce = undefined;
    this.templateDebounceAll = false;
    this.templateInterval = undefined;
    this.templateRun++;
    this.templateAsked = {};
    this.templateKeyRun.clear();
    this.templateRefused = new Set();
    if (forget) this.templateSignature = undefined;
  }

  /** Render the shown page's templates now, all of them or only those whose
   * text changed. A newer call asking about a key drops this one's answer for
   * it; a failed call or a refusal keeps the last values. */
  private async refreshTemplates(all: boolean): Promise<void> {
    const hass = this.hass;
    if (!hass || !this.isConnected) return;
    const watchId = this.watchId;
    const page = watchTemplateRequests(this.draft === undefined ? undefined : this.currentPage());
    const requests = all ? page : watchTemplatesToAsk(this.templateAsked, page);
    this.templateAsked = page;
    if (Object.keys(requests).length === 0) return;
    const run = ++this.templateRun;
    for (const key of Object.keys(requests)) this.templateKeyRun.set(key, run);
    try {
      const reply = await renderTemplates(hass, requests);
      if (watchId !== this.watchId) return;
      const answer = Object.fromEntries(Object.entries(reply).filter(([key]) => this.templateKeyRun.get(key) === run));
      this.templateRenders = watchMergedRenders(this.templateRenders, requests, answer);
      this.templateRefused = watchRefusedRenders(this.templateRefused, page, answer);
    } catch {
      // Kept: a dropped socket is no news about the templates.
    }
  }

  /** Read the watch's camera setting from its behavior document. A failed
   * read keeps the phone's defaults; only the newest read lands. */
  private async loadBehavior(watchId: string): Promise<void> {
    const hass = this.hass;
    if (!hass) return;
    const seq = ++this.behaviorSeq;
    try {
      const record = await fetchWatchConfig(hass, watchId, "behavior");
      if (seq !== this.behaviorSeq || watchId !== this.watchId) return;
      this.cameraRefresh = watchCameraRefreshDefaults(record.revision > 0 ? record.document : undefined);
      this.behavior = record.revision > 0 && isJsonObject(record.document) ? record.document : undefined;
    } catch {
      if (seq !== this.behaviorSeq || watchId !== this.watchId) return;
      this.cameraRefresh = watchCameraRefreshDefaults(undefined);
      this.behavior = undefined;
    }
  }

  /** Read the watch's voice settings, whose defaults stand behind an Assist
   * or Speak tile (`voiceDefaults`). A failed read (an integration older
   * than the kind refuses it) is the same as none; only the newest read
   * lands. */
  private async loadVoice(watchId: string): Promise<void> {
    const hass = this.hass;
    if (!hass) return;
    const seq = ++this.voiceSeq;
    try {
      const record = await fetchWatchConfig(hass, watchId, "voice");
      if (seq !== this.voiceSeq || watchId !== this.watchId) return;
      this.voiceDocument = voiceDocumentOfRecord(record);
    } catch {
      if (seq !== this.voiceSeq || watchId !== this.watchId) return;
      this.voiceDocument = undefined;
    }
  }

  /** The voice defaults behind an Assist or Speak tile: the watch's voice
   * settings when Home Assistant holds them, else the iPhone's catalog's,
   * else undefined (neither says). */
  private get voiceDefaults(): WatchCatalogVoice | undefined {
    return watchVoiceFallbacks(this.voiceDocument, this.catalog);
  }

  /** Read the iPhone's library beside the pages record. Never in the way of
   * the pages: a failed read (an integration older than the kind refuses
   * it) is the same as none, and only the newest read for the watch on
   * screen lands. */
  private async loadCatalog(watchId: string): Promise<void> {
    const hass = this.hass;
    if (!hass) return;
    const seq = ++this.catalogSeq;
    try {
      const record = await fetchWatchConfig(hass, watchId, "catalog");
      if (seq !== this.catalogSeq || watchId !== this.watchId) return;
      this.catalog = watchCatalogFromRecord(record);
    } catch (error) {
      if (seq !== this.catalogSeq || watchId !== this.watchId) return;
      // An integration too old to know the kind refuses it: no catalog, and
      // nothing to tell anyone. Anything else keeps what is shown: a dropped
      // socket is not news that the phone took its library away.
      if (watchCatalogReadMeansNone(error)) this.catalog = undefined;
    }
  }

  /** Read the watch's own status pages record beside the pages, for the
   * status page pickers, which list it first and fall back to the iPhone's
   * catalog. An integration too old for the kind refuses it: none. Any other
   * failure keeps what is shown. */
  private async loadStatusPages(watchId: string): Promise<void> {
    const hass = this.hass;
    if (!hass) return;
    const seq = ++this.statusPagesSeq;
    try {
      const record = await fetchWatchConfig(hass, watchId, "status_pages");
      if (seq !== this.statusPagesSeq || watchId !== this.watchId) return;
      this.statusPagesRecord = { revision: record.revision, document: record.document };
    } catch (error) {
      if (seq !== this.statusPagesSeq || watchId !== this.watchId) return;
      if (watchCatalogReadMeansNone(error)) this.statusPagesRecord = undefined;
    }
  }

  /** Read the home's HTTP action library, for the HTTP action pickers. An
   * integration older than it does not know the command: none, and the
   * pickers list the iPhone's catalog alone. Any other failure keeps what is
   * shown. Only the newest read lands. */
  private async loadHttpLibrary(): Promise<void> {
    const hass = this.hass;
    if (!hass) return;
    const seq = ++this.httpLibrarySeq;
    try {
      const record = await fetchHttpActions(hass);
      if (seq !== this.httpLibrarySeq) return;
      this.httpLibrary = readWatchHttpLibrary(record);
    } catch (error) {
      if (seq !== this.httpLibrarySeq) return;
      if (watchHttpLibraryReadMeansNone(error)) this.httpLibrary = undefined;
    }
  }

  /** The library the pickers and the preview read: the iPhone's catalog with
   * the watch's own status pages in place of the phone's list when Home
   * Assistant holds them, and the home's HTTP actions ahead of the phone's
   * (`http-library.ts`). The same object while none of them changed. */
  private get pickerCatalog(): WatchCatalog | undefined {
    const memo = this.pickerCatalogMemo;
    const record = this.statusPagesRecord;
    const library = this.httpLibrary;
    if (memo !== undefined && memo.catalog === this.catalog && memo.record === record && memo.library === library) return memo.out;
    const out = watchCatalogWithHttpLibrary(watchCatalogWithStatusPages(this.catalog, watchStatusPagesFromRecord(record)), library);
    this.pickerCatalogMemo = { catalog: this.catalog, record, library, out };
    return out;
  }

  /** Read the page's record (`key`, its `recordKey`). A quiet load keeps
   * what is on screen until the answer is in, which is how a change from
   * elsewhere arrives. A quiet load during a gesture or a save waits for it
   * to end, so the document never moves under the pointer or under a save.
   * A load for a page no longer open is dropped. A library page has no
   * delivery and no earlier saves of its own. */
  private async load(key: string, quiet = false): Promise<void> {
    const hass = this.hass;
    const item = this.libraryItem;
    if (!hass || item === undefined || key !== this.recordKey) return;
    if (quiet && this.holdReload) {
      this.reloadPending = true;
      return;
    }
    const seq = ++this.loadSeq;
    if (!quiet) {
      this.record = undefined;
      this.loading = true;
      this.loadError = undefined;
    }
    try {
      const record = await fetchLibraryRecord(hass, item);
      if (seq !== this.loadSeq) return;
      if (quiet && this.holdReload) {
        this.reloadPending = true;
        return;
      }
      this.show(record);
      this.loadError = undefined;
    } catch (err) {
      if (seq !== this.loadSeq) return;
      if (!quiet) this.loadError = libraryErrorText(err);
    }
    this.loading = false;
  }

  /** A gesture or a save ended: fetch what arrived meanwhile. */
  private flushPending(): void {
    const key = this.recordKey;
    if (!this.reloadPending || this.holdReload || key === undefined) return;
    this.reloadPending = false;
    void this.load(key, true);
  }

  /** Put a record on screen, merging it into the kept draft. */
  private show(record: WatchConfigRecord): void {
    const key = this.recordKey;
    this.record = record;
    const document = record.revision > 0 ? asWatchPagesDocument(record.document) : undefined;
    if (key === undefined || document === undefined) return;
    const taken = takeWatchPagesRecord(key, document, record.revision);
    if (taken.mergedIntoEdits) this.note = { kind: "warn", text: "The pages changed elsewhere. Your edits are kept." };
    this.requestUpdate();
  }

  /** Hear every save of the preview device's config, for what the pickers
   * and the preview read from it: a new `catalog` revision reads the
   * library again, and so on. Its `pages` are not what is open: the page
   * edited follows the library summary (`followLibraryItem`). */
  private startSubscription(watchId: string): void {
    const hass = this.hass;
    this.endSubscription();
    if (!hass) return;
    const seq = ++this.subscribeSeq;
    subscribeWatchConfig(hass, watchId, (event) => {
      if (seq !== this.subscribeSeq) return;
      if (event.kind === "catalog") {
        if (watchCatalogEventIsNews(event, this.catalog)) void this.loadCatalog(watchId);
        return;
      }
      if (event.kind === "behavior") {
        void this.loadBehavior(watchId);
        return;
      }
      if (event.kind === "voice") {
        void this.loadVoice(watchId);
        return;
      }
      if (event.kind === "status_pages") void this.loadStatusPages(watchId);
    }).then(
      (unsubscribe) => {
        if (seq === this.subscribeSeq) this.unsubscribe = unsubscribe;
        else void unsubscribe().catch(() => undefined);
      },
      () => {
        // No live line (an older integration, or the store is not ready):
        // reopening still brings changes in.
      },
    );
  }

  private endSubscription(): void {
    this.subscribeSeq++;
    const unsubscribe = this.unsubscribe;
    this.unsubscribe = undefined;
    void unsubscribe?.().catch(() => undefined);
  }

  // ── editing ────────────────────────────────────────────────────────────

  /** Every edit goes through here: one undo step, or a step of a coalesced
   * run. */
  private edit(next: WatchPagesDocument, options?: WatchPagesApplyOptions): boolean {
    const draft = this.draft;
    if (!draft) return false;
    const changed = draft.apply(next, options);
    if (changed) {
      if (this.stageRefusal !== undefined && this.note === this.stageRefusal) this.note = undefined;
      this.stageRefusal = undefined;
      this.requestUpdate();
    }
    return changed;
  }

  /** A drag on a number field's title or box began, in a module's field
   * row. Stopped here, so the panel never opens a gesture on the
   * complication draft under this editor. */
  private onScrubStart = (e: Event): void => {
    e.stopPropagation();
    this.endScrub();
    this.draft?.endCoalesce();
    this.scrub.start();
    const handle = e.composedPath()[0];
    this.scrubHandle = handle instanceof Element ? handle : undefined;
    // The handle's own end never comes when the field goes from under the
    // pointer, so the pointer's release anywhere ends the run too: a run
    // never outlives its pointer.
    window.addEventListener("pointerup", this.onScrubPointerUp, true);
    window.addEventListener("pointercancel", this.onScrubPointerUp, true);
  };

  private onScrubEnd = (e: Event): void => {
    e.stopPropagation();
    this.endScrub();
  };

  private onScrubPointerUp = (): void => {
    this.endScrub();
  };

  /** End the drag's run, if one is going, and fetch a change that waited
   * for it. */
  private endScrub(): void {
    window.removeEventListener("pointerup", this.onScrubPointerUp, true);
    window.removeEventListener("pointercancel", this.onScrubPointerUp, true);
    this.scrubHandle = undefined;
    if (!this.scrub.end()) return;
    this.draft?.endCoalesce();
    this.flushPending();
  }

  /** What the two 3c modules are handed on each draw, for the selected page
   * (`editor-host.ts`). Undefined while there is nothing to edit. */
  private editorHost(page: WatchPage | undefined): WatchPagesEditorHost | undefined {
    const draft = this.draft;
    const hass = this.hass;
    if (draft === undefined || hass === undefined || page === undefined) return undefined;
    const pageId = watchPageId(page);
    // Read live (`editor-host.ts`): the draft object stays this watch's for
    // as long as the host can be called, and its document moves with every
    // edit, undo and merge. The page drawn stands in only once the page is
    // gone, when every edit to it is refused anyway.
    // Looked up again only when the document moved: a draw reads it often.
    let seen: { document: WatchPagesDocument; page: WatchPage } | undefined;
    const pageNow = (): WatchPage => {
      const document = draft.document;
      if (seen?.document !== document) seen = { document, page: findWatchPage(document, pageId) ?? page };
      return seen.page;
    };
    const busyNow = (): boolean => this.busy || this.editingOff(pageNow());
    const base = {
      hass,
      icons: this.memoIcons(),
      symbols: this.symbols,
      device: this.linkKind,
      platform: platformOf(this.ownerList.find((o) => o.owner_watch_id === this.watchId) ?? { device_kind: this.linkKind }),
      pageId,
      uiState: this.uiState,
      // A refused edit (`busy`) changes nothing, as a drag during a save
      // does: a save that merges must not find the document moved under it.
      apply: (next: WatchPagesDocument, options?: WatchPagesApplyOptions) =>
        this.draft === draft && !busyNow() && this.edit(next, this.scrub.options(options)),
      endCoalesce: () => this.draft?.endCoalesce(),
      selectTile: (id: string | undefined) => {
        this.selectTile(id);
        if (id !== undefined) this.revealTile = true;
      },
      selectSmartRule: (id: string | undefined) => {
        this.selectedSmartRuleId = id;
      },
      ...(this.onOpenDesigner === undefined ? {} : {
        openDesigner: (tileId: string, start?: DesignerStartWith) => this.onOpenDesigner?.(this.libraryItem?.id ?? pageId, tileId, start),
      }),
      requestUpdate: () => this.requestUpdate(),
      deviceSiblings: (entityId: string) => watchDeviceSiblings(this.hass?.entities, entityId),
      loadImageSize: (url: string) => this.loadImageSize(url),
      photos: this.photos,
      pageInHome: (id: string) => {
        const lib = this.lib.library;
        return lib === undefined ? undefined : libraryItem(lib, "pages", id)?.item as WatchPage | undefined;
      },
    };
    return extendHost(base, {
      document: () => draft.document,
      page: pageNow,
      otherPages: () => listedWatchPages(this.linkPages(draft.document)).filter((p) => !sameWatchId(p.id, pageId)),
      // The element's, read live: a catalog that arrives while a picker is
      // open is the one its next pick reads.
      catalog: () => this.pickerCatalog,
      voice: () => this.voiceDefaults,
      cameraRefreshDefaults: () => this.cameraRefresh,
      behavior: () => this.behavior,
      musicAssistant: () => watchMusicAssistantPresent(this.homeData.musicAssistant, this.hass?.entities),
      cloudTTS: () => this.homeData.cloudTTS,
      homeMap: () => this.homeMapDoc(),
      templateRenders: () => this.templateRenders,
      oneLook: () => this.oneLookOn(pageId),
      pickers: () => this.pagePickers(pageId),
      smartRuleId: () => {
        const id = this.selectedSmartRuleId;
        const rules = readSmartConfig(pageNow())?.rules ?? [];
        return id !== undefined && rules.some((r) => sameWatchId(r.id, id)) ? id : undefined;
      },
      busy: busyNow,
    });
  }

  /** The panel's provider with its names answered once per provider and
   * tick (`memoIconNames`). */
  private memoIcons(): IconProvider {
    const provider = this.icons ?? NO_ICONS;
    const memo = this.iconMemo;
    if (memo !== undefined && memo.provider === provider && memo.tick === this.iconsTick) return memo.icons;
    const icons = memoIconNames(provider);
    this.iconMemo = { provider, tick: this.iconsTick, icons };
    return icons;
  }

  private openAddTile(): void {
    const page = this.currentPage();
    if (this.busy || this.editingOff() || page === undefined || isSmartWatchPage(page) || isMapWatchPage(page)) return;
    this.pickerOpen = false;
    this.addTileOpen = true;
    // The view stands in the settings column; its search takes the keys.
    this.focusAfter = "#at-search";
  }

  private undo(): void {
    if (this.draft?.undo()) this.requestUpdate();
  }

  private redo(): void {
    if (this.draft?.redo()) this.requestUpdate();
  }

  private discard(): void {
    if (this.saving) return;
    this.renaming = undefined;
    const menus = quickMenuEdits.discard();
    if (this.draft?.discard()) {
      this.note = { kind: "ok", text: "Edits discarded. Undo brings them back." };
      this.requestUpdate();
    } else if (menus) {
      this.note = { kind: "ok", text: "Quick menu edits discarded." };
      this.requestUpdate();
    }
  }

  /** Save the tile card's Quick menu edits (`quickMenuEdits`): after the
   * page's own save, or alone when only they changed. */
  private async saveQuickMenus(): Promise<void> {
    const hass = this.hass;
    const store = this.lib.store;
    if (hass === undefined || store === undefined || !quickMenuEdits.dirty) return;
    const text = await quickMenuEdits.save(hass, store);
    if (text !== undefined) this.note = { kind: "warn", text };
    else if (this.note === undefined) this.note = { kind: "ok", text: "Saved. The quick menu reaches its devices the next time they check." };
    this.requestUpdate();
  }

  /**
   * Save the draft. Speak or Assist tiles left on Choose Speakers with no
   * speakers first ask, as the phone's save does: a warning, never a
   * refusal. `anyway` is the answer "Save Anyway".
   */
  private async save(anyway = false): Promise<WatchPagesSaveResult | undefined> {
    const hass = this.hass;
    const key = this.recordKey;
    const item = this.libraryItem;
    // A name or number still being typed is part of what gets saved.
    this.writeTypedName();
    const draft = this.draft;
    if (!hass || key === undefined || item === undefined || !draft || draft.saving || quickMenuEdits.saving || this.gesture) return;
    if (!draft.dirty) {
      this.note = undefined;
      await this.saveQuickMenus();
      return;
    }
    if (anyway) this.closeAsk();
    else if (watchSaveSpeakerWarning(draft.document, this.voiceDefaults, draft.base) !== undefined) {
      this.closeAsk();
      this.saveAsk = true;
      return undefined;
    }
    this.note = undefined;
    // A library page's save never takes it off a device: its Delete is the
    // library's own, never an edit. A hold and slide direction left on
    // Trigger entity with nothing picked is saved as None, as the phone
    // saves it. Every `all` rule of a smart page the draft changed is
    // resolved from Home Assistant's states as they are at the send (part
    // 3f batch 3).
    const prepare = prepareWatchPagesSave(() => draft.base, () => this.hass?.states);
    const running = saveWatchPagesDraft(draft, { prepare, ...libraryItemIO(hass, this.lib.store, item) });
    // This element follows its own save as it would another's; the reload
    // after it happens there (`saveEnded`).
    this.followedSave = draft.saveDone;
    this.requestUpdate();
    const result = await running.catch((err: unknown) => ({
      ok: false,
      revision: draft.revision,
      merged: false,
      code: errCode(err) ?? "unknown",
      message: errText(err),
    }));
    if (key === this.recordKey) this.note = watchPagesSaveNote(result, this.device);
    this.saveEnded(key);
    if (result.ok) await this.saveQuickMenus();
    // A library save reaches every device that has the page: their sync
    // words follow.
    if (result.ok) void this.readConfigSummary();
    // Which photos a page uses has moved: the delete buttons follow.
    if (result.ok && this.photos.listState !== "idle") void this.photos.refreshList();
    return result;
  }

  // ── the page ───────────────────────────────────────────────────────────

  /** What a name field draws and calls, in the bar or in the inspector. */
  private nameField(page: WatchPage): NameFieldInput {
    const pageId = watchPageId(page);
    const typed = this.renaming !== undefined && sameWatchId(this.renaming.pageId, pageId) ? this.renaming.value : undefined;
    return {
      name: typeof page.name === "string" ? page.name : "",
      typed,
      label: "Page name",
      placeholder: "Page name",
      disabled: this.saving,
      onInput: (value) => { this.renaming = { pageId, value }; },
      onCommit: () => this.commitRename(),
      onCancel: () => { this.renaming = undefined; },
    };
  }

  /** All pages. A press on it lets go of a name being typed, which starts
   * that name's save: it goes once the save has landed, so the way out never
   * asks about edits that are on their way. */
  private leave(): void {
    const running = this.saving ? this.draft?.saveDone : undefined;
    if (running === undefined) {
      this.onBack?.();
      return;
    }
    const go = (): void => this.onBack?.();
    void running.then(go, go);
  }

  /** The typed name into the draft, one undo step. Empty, or the name it
   * already had, writes nothing and the field goes back. Whether it wrote. */
  private writeTypedName(): boolean {
    const renaming = this.renaming;
    if (!renaming) return false;
    this.renaming = undefined;
    const document = this.draft?.document;
    if (document === undefined) return false;
    this.draft?.endCoalesce();
    return this.edit(setWatchPageName(document, renaming.pageId, renaming.value));
  }

  /**
   * Enter, or clicking away from a name field. Like the device chips, the
   * name saves at once, and Undo steps it back: with no other edit waiting
   * it goes straight out. With edits waiting it joins them, since a save
   * sends the page whole, and the bar's Save says so.
   */
  private commitRename(): void {
    const clean = this.draft?.dirty === false;
    if (this.writeTypedName() && clean) void this.save(true);
  }

  // ── the page picker ────────────────────────────────────────────────────

  /** Open the page picker's popover with its find field empty and focused,
   * or shut it. */
  private togglePicker(): void {
    if (this.pickerOpen) {
      this.closePicker(true);
      return;
    }
    this.topMenuOpen = false;
    this.pickerOpen = true;
    this.pickerFind = "";
    this.focusAfter = ".pe-pp-find";
  }

  /** Shut the popover. `refocus` puts focus back on the picker's button
   * (Escape, a second click), where a press outside leaves it be. */
  private closePicker(refocus: boolean): void {
    if (!this.pickerOpen) return;
    this.pickerOpen = false;
    if (refocus) this.focusAfter = ".pe-pp";
  }

  /** Open another page of the library in this editor. The open page's
   * edits stay in its kept draft until it is opened again. The open page
   * itself just shuts the popover. */
  private openPickedPage(id: string): void {
    this.closePicker(false);
    if (this.libraryItem !== undefined && sameId(id, this.libraryItem.id)) {
      this.focusAfter = ".pe-pp";
      return;
    }
    this.onOpenItem?.(id);
  }

  /** Why New page and Duplicate cannot make a page now, or undefined when
   * they can: a page the library makes is on no device, an
   * administrator's, as on the Pages board. */
  private pickerMakeRefusal(): string | undefined {
    if (this.lib.store === undefined) return "The library is not read yet.";
    if (this.hass?.user?.is_admin !== true) return "Only an administrator can make a page.";
    if (this.pickerBusy) return "Making the page…";
    return undefined;
  }

  /** The picker's New page: an empty page in the library, named as the app
   * names the next page (`newWatchPageName` over the library's pages), on
   * no device yet, then open here. */
  private async newPickedPage(): Promise<void> {
    const store = this.lib.store;
    if (store === undefined || this.pickerMakeRefusal() !== undefined) return;
    const lib = this.lib.library;
    const name = newWatchPageName({ schemaVersion: 1, pages: lib === undefined ? [] : libraryItems(lib, "pages").map((e) => e.item) });
    await this.makeLibraryPage(store, newWatchPage(randomWatchId().toUpperCase(), name), "Not made");
  }

  /** The picker's Duplicate: the open page as it stands here, unsaved edits
   * and all, as a new page in the library named "<name> copy", on no device
   * yet (`watchPageCopy`), then open here. */
  private async duplicatePage(): Promise<void> {
    const store = this.lib.store;
    const page = this.currentPage();
    if (store === undefined || page === undefined || this.pickerMakeRefusal() !== undefined) return;
    this.writeTypedName();
    const now = this.currentPage() ?? page;
    await this.makeLibraryPage(store, watchPageCopy(now, randomWatchId(), `${watchPageName(now)} copy`), "Not copied");
  }

  private async makeLibraryPage(store: NonNullable<LibraryController["store"]>, page: WatchPage, failed: string): Promise<void> {
    this.pickerBusy = true;
    const made = await store.createItem("pages", { schemaVersion: 1, pages: [page] });
    this.pickerBusy = false;
    if (!made.ok) {
      this.note = { kind: "err", text: `${failed}. ${made.text}` };
      return;
    }
    this.pickerOpen = false;
    this.onOpenItem?.(made.reply.id);
  }

  /** The popover's page cards, New page last, in the order they are drawn. */
  private pickerCards(): HTMLElement[] {
    return Array.from(this.renderRoot.querySelectorAll<HTMLElement>(".pe-pp-grid .pe-pp-card"));
  }

  /** Arrow keys among the popover's page cards, as they sit in its grid:
   * left and right one card, up and down one row, Up from the first row
   * back to the find field. Enter and Space are the cards' own (buttons). */
  private onPickerGridKey(e: KeyboardEvent): void {
    const keys: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -2, ArrowDown: 2 };
    const step = keys[e.key];
    if (step === undefined || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const grid = e.currentTarget as HTMLElement;
    const cards = this.pickerCards();
    const at = cards.findIndex((c) => c === (this.renderRoot as ShadowRoot).activeElement);
    if (at < 0) return;
    e.preventDefault();
    e.stopPropagation();
    const across = Math.max(1, getComputedStyle(grid).gridTemplateColumns.split(" ").filter((t) => t !== "").length);
    const to = Math.abs(step) === 1 ? at + step : at + Math.sign(step) * across;
    if (to < 0 && step === -2) {
      this.renderRoot.querySelector<HTMLElement>(".pe-pp-find")?.focus();
      return;
    }
    cards[Math.max(0, Math.min(cards.length - 1, to))]!.focus();
  }

  /** The find field's keys: Down goes to the first card, Enter opens the
   * first page that matches. */
  private onPickerFindKey(e: KeyboardEvent): void {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      this.pickerCards()[0]?.focus();
    } else if (e.key === "Enter") {
      e.preventDefault();
      const first = this.renderRoot.querySelector<HTMLElement>(".pe-pp-grid .pe-pp-card[data-pick-page]");
      first?.click();
    }
  }

  // ── a tile with no id ──────────────────────────────────────────────────

  /** A click on a tile stored with no id: it gets one of its own
   * (`giveWatchTileId`, one undo step), so an edit can name it, and is
   * picked alone. */
  private pickTileWithNoId(tile: WatchPageTile): void {
    const document = this.draft?.document;
    const page = this.currentPage();
    if (document === undefined || page === undefined || this.busy || this.editingOff(page)) return;
    const given = giveWatchTileId(document, watchPageId(page), tile);
    if (given.id === undefined || !this.edit(given.document)) return;
    this.selectTile(given.id);
  }

  /** Delete is always out of the library: no device's menus, complications
   * or rooms are read for it. */
  private askDelete(pageId: string): void {
    this.pickerOpen = false;
    this.closeAsk();
    this.libraryDeleteAsk = pageId;
  }

  /** Close the open question. Its state goes at once, not on the dialog's
   * close event, which comes a task later. A copy under way keeps its
   * question open until it ends (its pages save closes questions too). */
  private closeAsk(): void {
    if (this.deletingAll) return;
    this.renderRoot.querySelector<HTMLDialogElement>("dialog.pe-ask")?.close();
    this.libraryDeleteAsk = undefined;
    this.saveAsk = false;
    this.addTileOpen = false;
    this.mapAsk = undefined;
  }

  /**
   * Delete from the library: the page goes from every device
   * that has it (none, for a page no device has), with every tile and menu
   * slot that opened it, and those devices' complication taps that opened
   * it are cleared. The way is back to the Pages tab at once, with Undo:
   * the delete is sent when its toast goes (`delete-later.ts`), and the
   * kept draft goes with it then.
   */
  private deleteItemFromLibrary(): void {
    const pageId = this.libraryDeleteAsk;
    const hass = this.hass;
    const key = this.recordKey;
    const store = this.lib.store;
    if (pageId === undefined || !hass || key === undefined || store === undefined || this.deletingAll) return;
    const library = store.library;
    const owners = library === undefined ? [] : [...devicesFor(library, "pages", pageId)];
    const name = (library === undefined ? undefined : libraryItem(library, "pages", pageId)?.name) ?? "the page";
    this.closeAsk();
    store.deleteItemLater("pages", pageId, `Deleted ${name}.`, async () => {
      forgetWatchPagesDraft(key);
      if (owners.length === 0) return undefined;
      const taps = await clearComplicationTaps(hass, owners, [pageId]);
      return taps?.kind === "warn" ? taps.text : undefined;
    });
    this.onBack?.();
  }

  /** Library mode's delete question: "This device" (an untick, on the
   * device the page was opened from, when another device has it too) or
   * "Every device" (out of the library), or not at all (plan step 8). */
  private renderLibraryDeleteAsk(pageId: string, document: WatchPagesDocument): TemplateResult | typeof nothing {
    const page = findWatchPage(document, pageId);
    if (page === undefined) return nothing;
    const owners = this.lib.library === undefined ? [] : devicesFor(this.lib.library, "pages", pageId);
    const from = this.libraryItem?.from;
    const entry = this.lib.library === undefined ? undefined : libraryItem(this.lib.library, "pages", pageId);
    const here = from !== undefined && entry !== undefined && owners.length > 1 && owners.some((o) => sameId(o, from)) ? from : undefined;
    const busy = this.deletingAll;
    return html`<dialog class="pe-ask pe-lib-del-ask" aria-labelledby="pe-lib-del-title"
      @cancel=${(e: Event) => { if (busy) e.preventDefault(); }}
      @close=${() => { if (!this.deletingAll) this.libraryDeleteAsk = undefined; }}>
      <h3 id="pe-lib-del-title">${libraryDeleteTitle(watchPageName(page))}</h3>
      <p>${libraryDeleteText(owners.length, here === undefined ? undefined : this.deviceName(here))}</p>
      <div class="pe-ask-foot">
        <button class="pe-btn" ?disabled=${busy} @click=${() => this.closeAsk()}>Cancel</button>
        ${here === undefined || entry === undefined ? nothing : html`<button class="pe-btn pe-danger pe-del-here" ?disabled=${busy || this.saving}
          title=${`Take it off ${this.deviceName(here)} only`}
          @click=${() => { this.closeAsk(); this.tickPage(entry, here, false); }}>${DELETE_THIS_DEVICE}</button>`}
        <button class="pe-btn pe-primary pe-danger pe-del-all" ?disabled=${busy || this.saving}
          @click=${() => void this.deleteItemFromLibrary()}>${busy ? "Deleting…" : owners.length > 1 ? DELETE_EVERY_DEVICE : "Delete"}</button>
      </div>
    </dialog>`;
  }

  // ── tiles ──────────────────────────────────────────────────────────────

  /** Move the selected tile one step, or every picked tile together. */
  private nudge(direction: WatchNudgeDirection): void {
    const document = this.draft?.document;
    const pageId = this.selectedPageId;
    const tileId = this.selectedTileId;
    if (document === undefined || pageId === undefined || tileId === undefined) return;
    if (this.multiPicked) {
      const page = this.currentPage();
      const next = page === undefined ? undefined : this.nudgeAll(document, pageId, this.pickedIds(page), direction);
      if (next !== undefined && this.edit(next)) this.revealTile = true;
      return;
    }
    if (this.edit(nudgeWatchTile(document, pageId, tileId, direction, { screen: this.clickedScreen }))) this.revealTile = true;
  }

  /** Every picked tile one step, all or nothing (`moveWatchTilesBy`): the
   * document with all of them moved, or undefined when any one of them cannot
   * go. They move together, so a picked tile is never in the way of another
   * picked one, and none swaps with a tile that is not picked. */
  private nudgeAll(document: WatchPagesDocument, pageId: string, ids: readonly string[], direction: WatchNudgeDirection): WatchPagesDocument | undefined {
    const dcols = direction === "left" ? -1 : direction === "right" ? 1 : 0;
    const drows = direction === "up" ? -1 : direction === "down" ? 1 : 0;
    return moveWatchTilesBy(document, pageId, ids, dcols, drows, { screen: this.clickedScreen });
  }

  /** Delete the one tile named, or else every picked tile, in one edit (one
   * undo step). */
  private deleteTile(tileId?: string): void {
    const document = this.draft?.document;
    const pageId = this.selectedPageId;
    if (document === undefined || pageId === undefined) return;
    const ids = tileId !== undefined ? [tileId] : this.pickedIds();
    if (ids.length === 0) return;
    const hadFocus = ids.some((id) => this.tileButton(id)?.matches(":focus") ?? false);
    let next = document;
    for (const id of ids) next = deleteWatchTile(next, pageId, id);
    if (this.edit(next) && hadFocus) {
      void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>(".pe-screen")?.focus());
    }
  }

  /** How many of these tiles may be copied onto their page now. */
  private copyableCount(page: WatchPage, ids: readonly string[]): number {
    return ids.filter((id) => {
      const tile = this.tileOn(page, id);
      return tile !== undefined && this.duplicateRefusal(page, tile) === undefined;
    }).length;
  }

  /** Why a tile cannot be copied onto its own page, or undefined when it
   * can. A page holds one tile per entity of most kinds (`watchAddRefusal`),
   * so a light's tile has nowhere to go; a spacer, a header, a template and
   * the like copy freely. */
  private duplicateRefusal(page: WatchPage, tile: WatchPageTile): string | undefined {
    const document = this.draft?.document;
    if (document === undefined || tileIdOf(tile) === "") return "This tile cannot be copied.";
    if (this.busy || this.editingOff(page)) return this.saving ? SAVING_TEXT : `Turn off ${this.viewName} to copy a tile.`;
    const refusal = watchAddRefusal(document, watchPageId(page), tileEntityId(duplicateOf(tile)));
    if (refusal === undefined) return undefined;
    return refusal === "onPage" ? "This page already has a tile for that entity." : "This page takes no more tiles.";
  }

  /** Copy a tile onto its page, at the first free place for its size, and
   * select the copy. With no tile named and several picked, every picked
   * tile that may be copied, in one edit, and the copies are picked. */
  private duplicateTile(tileId?: string): void {
    if (tileId === undefined && this.multiPicked) {
      this.duplicatePicked();
      return;
    }
    tileId ??= this.selectedTileId;
    const document = this.draft?.document;
    const page = this.currentPage();
    const tile = page === undefined || tileId === undefined ? undefined : this.tileOn(page, tileId);
    if (document === undefined || page === undefined || tile === undefined || this.duplicateRefusal(page, tile) !== undefined) return;
    const copy = duplicateOf(tile);
    if (!this.edit(addWatchTile(document, watchPageId(page), copy))) return;
    this.selectTile(copy.id as string);
    this.revealTile = true;
  }

  /** Copy every picked tile that may be copied, in reading order, each at
   * the first free place, as one edit; then pick the copies. A tile refused
   * (`duplicateRefusal`) is left out and the rest still go. */
  private duplicatePicked(): void {
    const document = this.draft?.document;
    const page = this.currentPage();
    if (document === undefined || page === undefined) return;
    const pageId = watchPageId(page);
    let next = document;
    const copies: string[] = [];
    for (const id of this.pickedIds(page)) {
      const tile = this.tileOn(page, id);
      if (tile === undefined || this.duplicateRefusal(page, tile) !== undefined) continue;
      const copy = duplicateOf(tile);
      const added = addWatchTile(next, pageId, copy);
      if (added === next) continue;
      next = added;
      copies.push(copy.id as string);
    }
    if (copies.length === 0 || !this.edit(next)) return;
    this.setPick(copies, copies[copies.length - 1]);
    this.revealTile = true;
  }

  /** Refuse a drag or resize on the stage: the tile snaps back, with the
   * reason in the line under the bar, which shows whatever card is open. */
  private refuseGesture(reason: string): void {
    const note: Note = { kind: "warn", text: reason };
    this.stageRefusal = note;
    this.note = note;
  }

  // ── keyboard ───────────────────────────────────────────────────────────

  /** The editor's keys work while focus is inside it, and while nothing has
   * focus (a click on an empty part of the page leaves it on the body), so a
   * click beside the editor does not switch Save off. The keys that act on
   * the selected tile (arrows, Delete, Backspace, Escape) work only from the
   * stage itself (a tile, a handle, the screen) or with nothing focused: on a
   * watch tab, a toolbar button, the page picker or a link they keep their
   * own meaning. Tab picks the next tile from the stage (`stepPick`). */
  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.defaultPrevented) return;
    const path = e.composedPath();
    if (!path.includes(this) && !this.headBar.holds(path) && !nothingFocused()) return;
    if (this.renderRoot.querySelector("dialog[open]")) return;
    if (this.scrub.active && SCRUB_HELD_KEYS.has(e.key)) {
      // While a number is dragged, a key that would take its tile away
      // (Escape, Delete) or move it waits for the drag to end: the field
      // would go from under the pointer.
      e.preventDefault();
      return;
    }
    const mod = e.metaKey || e.ctrlKey;
    const key = e.key.toLowerCase();
    if (mod && !e.altKey && key === "s") {
      // Never the browser's own save dialog, even when there is nothing to
      // save, and from a field too: the field is committed first (`save`).
      e.preventDefault();
      void this.save();
      return;
    }
    if (e.key === "Escape" && this.gesture) {
      e.preventDefault();
      this.cancelGestures();
      return;
    }
    if (e.key === "Escape" && this.pickerOpen) {
      // From its find field too.
      e.preventDefault();
      this.closePicker(true);
      return;
    }
    if (e.key === "Escape" && this.topMenuOpen) {
      e.preventDefault();
      this.topMenuOpen = false;
      void this.updateComplete.then(() => this.headBar.query(this.renderRoot, ".wa-bar .tb-more")?.focus());
      return;
    }
    if (isTextField(path[0])) return;
    const dragging = this.gesture !== undefined;
    if (mod && !e.altKey && key === "z") {
      e.preventDefault();
      if (dragging) return;
      if (e.shiftKey) this.redo();
      else this.undo();
      return;
    }
    if (e.ctrlKey && !e.metaKey && !e.altKey && key === "y") {
      e.preventDefault();
      if (!dragging) this.redo();
      return;
    }
    // Cmd or Ctrl+A picks every tile on the page, from anywhere in the editor
    // but a text field; while Watch view draws the page, the browser keeps it.
    if (mod && !e.altKey && !e.shiftKey && key === "a" && !dragging && !this.editingOff()) {
      const page = this.currentPage();
      if (page !== undefined && !isSmartWatchPage(page) && !isMapWatchPage(page)) {
        e.preventDefault();
        this.selectAll();
        return;
      }
    }
    if (mod || e.altKey || dragging) return;
    const onStage = path.some((n) => n instanceof HTMLElement && n.classList.contains("pe-screen"));
    if (!onStage && !nothingFocused()) return;
    if (e.key === "Tab") {
      // Tab and Shift-Tab pick the next or the last tile in reading order (the
      // arrow keys move the picked tile). Past either end the key is the
      // browser's again, so focus can leave the stage; and with nothing
      // focused and no tile picked it never was the stage's.
      if (this.editingOff() || (!onStage && this.selectedTileId === undefined)) return;
      if (this.stepPick(e.shiftKey ? -1 : 1)) e.preventDefault();
      return;
    }
    if (this.selectedTileId === undefined || this.editingOff()) return;
    const arrows: Record<string, WatchNudgeDirection> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
    const direction = arrows[e.key];
    if (direction !== undefined) {
      // Even when the step is refused: the arrow is the editor's here, and
      // the page under it must not scroll instead.
      e.preventDefault();
      this.nudge(direction);
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      this.deleteTile();
    } else if (e.key === "Escape") {
      e.preventDefault();
      this.selectTile(undefined);
    }
  };

  /**
   * Tab on the stage: pick the tile `step` places on in reading order from
   * the selected one (from the start, or the end going back, with none),
   * alone, and focus it. False, picking nothing, past either end, on a page
   * with no tiles or a smart page. A tile with no id has no place in the
   * order: a click picks it (`pickTileWithNoId`).
   */
  private stepPick(step: 1 | -1): boolean {
    const page = this.currentPage();
    if (page === undefined || isSmartWatchPage(page) || isMapWatchPage(page)) return false;
    const order = this.readingIds(page);
    const at = this.selectedTileId === undefined ? -1 : order.findIndex((id) => sameWatchId(id, this.selectedTileId));
    const next = at < 0 ? (step === 1 ? 0 : order.length - 1) : at + step;
    const id = order[next];
    if (id === undefined) return false;
    this.selectTile(id);
    this.revealTile = true;
    void this.updateComplete.then(() => this.tileButton(id)?.focus());
    return true;
  }

  /** A press anywhere outside an open menu (the page picker's popover, or
   * the top bar's ···) closes it. */
  private onWindowPointerDown = (e: PointerEvent): void => {
    if (!this.pickerOpen && !this.topMenuOpen) return;
    const path = e.composedPath();
    const within = (...names: string[]) => path.some((n) => n instanceof HTMLElement && names.some((c) => n.classList.contains(c)));
    if (this.pickerOpen && !within("pe-pp-wrap")) this.closePicker(false);
    if (this.topMenuOpen && !within("pe-top-menu")) this.topMenuOpen = false;
  };

  // ── pointer gestures ───────────────────────────────────────────────────

  /** One picture's edit screen. */
  private screenEl(screen: WatchScreen): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>(`.pe-screen[data-screen="${screen}"]`);
  }

  /** The grid of one picture as drawn now, measured, so a zoom or a scale
   * change is still read right. */
  private measuredGrid(el: HTMLElement, screen: WatchScreen): { grid: StageGrid; rect: DOMRect } | undefined {
    const rect = el.getBoundingClientRect();
    const page = this.currentPage();
    const geom = this.stageGeom[screen];
    if (rect.width <= 0 || page === undefined || geom === undefined) return undefined;
    const scale = rect.width / geom.screen.width;
    const topInset = page.fullScreen === true ? 0 : geom.topInset;
    return { grid: withFitRows(stageGrid(geom.screen.width, topInset, scale, geom.sideInset), geom.fit), rect };
  }

  /** The picture the handles and the arrow keys are on: the one a tile was
   * last pressed on while it is drawn, else the edited kind's. */
  private get clickedScreen(): WatchScreen {
    const shown = this.shownScreens(this.currentPage());
    return this.editScreen !== undefined && shown.includes(this.editScreen) ? this.editScreen : (shown[0] ?? this.previewKind);
  }

  /** The names of the devices of a kind that show the page. */
  private screenNames(screen: WatchScreen): string[] {
    return this.libraryNamesOf(screen);
  }

  /**
   * The pictures the stage draws, the watch first: the kind Preview on
   * picks, or both with Both. A kind no device shows the page on gets no
   * picture while the other kind's devices do (a link to add one stands in,
   * `renderAddKindLink`); a page on no device yet draws what is picked.
   */
  private shownScreens(page: WatchPage | undefined): WatchScreen[] {
    const picked: WatchScreen[] = this.sideBySide ? [...WATCH_SCREENS] : [this.previewKind];
    if (page === undefined || this.libraryItem === undefined || this.lib.library === undefined) return picked;
    const has = (k: WatchScreen) => this.screenNames(k).length > 0;
    if (!WATCH_SCREENS.some(has)) return picked;
    const kept = picked.filter(has);
    return kept.length > 0 ? kept : WATCH_SCREENS.filter(has);
  }

  /** After a drag or a resize that changed the page: the toast, the first
   * time ever (`takeScreenMoveToast`), naming the devices of the kind. */
  private toastScreenMove(screen: WatchScreen): void {
    const text = takeScreenMoveToast(screen, this.screenNames(screen), undefined, this.phonePlatform);
    if (text === undefined) return;
    this.screenToast = text;
    if (this.screenToastTimer !== undefined) clearTimeout(this.screenToastTimer);
    this.screenToastTimer = setTimeout(() => { this.screenToast = undefined; }, 7000);
  }

  private armWindow(): void {
    if (this.windowArmed) return;
    this.windowArmed = true;
    window.addEventListener("pointermove", this.onPointerMove, { passive: false });
    window.addEventListener("pointerup", this.onPointerUp);
    window.addEventListener("pointercancel", this.onPointerCancel);
  }

  private disarmWindow(): void {
    if (!this.windowArmed || this.gesture) return;
    this.windowArmed = false;
    window.removeEventListener("pointermove", this.onPointerMove);
    window.removeEventListener("pointerup", this.onPointerUp);
    window.removeEventListener("pointercancel", this.onPointerCancel);
  }

  private capture(target: EventTarget | null, pointerId: number): Element | undefined {
    if (!(target instanceof Element)) return undefined;
    try {
      target.setPointerCapture(pointerId);
      target.addEventListener("lostpointercapture", this.onLostCapture);
      return target;
    } catch {
      return undefined;
    }
  }

  private release(element: Element | undefined, pointerId: number): void {
    // Off first: letting go here is no loss of the pointer.
    element?.removeEventListener("lostpointercapture", this.onLostCapture);
    try {
      if (element?.hasPointerCapture(pointerId)) element.releasePointerCapture(pointerId);
    } catch {
      // Already gone from the tree.
    }
  }

  /** A press on a tile. A mouse or a pen selects it and may drag it at once;
   * pressed on one of a pick of several, it drags the whole pick. A finger
   * drags only a selected or picked tile (the only ones with `touch-action:
   * none`); on any other tile it scrolls the page, and a tap selects. */
  private onTilePointerDown(e: PointerEvent, tileId: string, on: WatchScreen): void {
    if (e.button !== 0 || !e.isPrimary || this.gesture || this.editingOff()) return;
    this.editScreen = on;
    // Shift, Cmd or Ctrl held: no drag, the click picks (`clickTile`).
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    // No drag while a save is out: a conflict merges under the save, and a
    // drag that ended on the old base would put the merged tiles back.
    if (this.saving) return;
    const draft = this.draft;
    if (draft === undefined) return;
    this.swallowTileClick = false;
    // A plain press on one of a pick of several keeps the pick and drags all
    // of it (a click without a drag still collapses it, in `clickTile`); on a
    // tile outside the pick it collapses to that tile, as a plain click does,
    // and drags it alone. A finger drags only a picked tile.
    const group = this.multiPicked && this.isPicked(tileId);
    const selected = group || (sameWatchId(tileId, this.selectedTileId) && !this.multiPicked);
    if (e.pointerType === "touch" && !selected) return;
    this.pressedSelected = selected && !group;
    const page = this.currentPage();
    const tile = page === undefined ? undefined : this.tileOn(page, tileId);
    const button = e.currentTarget as HTMLElement;
    if (page === undefined || tile === undefined) return;
    if (!selected) this.selectTile(tileId);
    const rectOn = (t: WatchPageTile) => watchScreenTileRect(page, t, on);
    const own = rectOn(tile);
    if (own === undefined) return;
    const members = group
      ? this.pickedIds(page).flatMap((id) => {
        const t = this.tileOn(page, id);
        const rect = t === undefined ? undefined : rectOn(t);
        return rect === undefined ? [] : [{ id, rect }];
      })
      : [];
    const box = button.getBoundingClientRect();
    const screen = this.screenEl(on)?.getBoundingClientRect();
    this.gesture = {
      kind: "move",
      pointerId: e.pointerId,
      pageId: watchPageId(page),
      tileId,
      startX: e.clientX,
      startY: e.clientY,
      clientX: e.clientX,
      clientY: e.clientY,
      started: false,
      screen: on,
      grab: { x: e.clientX - box.left, y: e.clientY - box.top },
      rect: own,
      left: screen ? box.left - screen.left : 0,
      top: screen ? box.top - screen.top : 0,
      captured: this.capture(button, e.pointerId),
      baseVersion: draft.baseVersion,
      ...(members.length >= 2 ? { group: members } : {}),
    };
    this.armWindow();
  }

  // ── a tile's own parts (Arrangement, Free) ─────────────────────────────

  /** A press on a part of the Inside the tile section's live tile: it picks
   * the part and starts its drag, so one press does both. */
  private onPartPointerDown(e: PointerEvent, tileId: string, part: ArrangePart, at: { stage: ArrangeStageParts; scale: number; base?: TileArrange } | undefined): void {
    if (e.button !== 0 || !e.isPrimary || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (at === undefined || this.multiPicked || !sameWatchId(this.selectedTileId, tileId)) return;
    e.stopPropagation();
    if (this.gesture || this.saving || this.editingOff()) return;
    if (part !== arrangePickedPart(this.uiState, tileId)) {
      setArrangePickedPart(this.uiState, tileId, part);
      this.draft?.endCoalesce();
      this.requestUpdate();
    }
    const draft = this.draft;
    const page = this.currentPage();
    const tile = page === undefined ? undefined : this.tileOn(page, tileId);
    if (draft === undefined || page === undefined || tile === undefined) return;
    const from = watchTileArrange(tile) ?? at.base;
    this.gesture = {
      kind: "part",
      pointerId: e.pointerId,
      pageId: watchPageId(page),
      tileId,
      startX: e.clientX,
      startY: e.clientY,
      clientX: e.clientX,
      clientY: e.clientY,
      started: false,
      screen: this.clickedScreen,
      part,
      from,
      arrange: from,
      stage: at.stage,
      scale: at.scale,
      free: e.altKey,
      guides: {},
      captured: this.capture(e.currentTarget, e.pointerId),
      baseVersion: draft.baseVersion,
    };
    this.armWindow();
  }

  private onHandlePointerDown(e: PointerEvent, handle: WatchResizeHandle, on: WatchScreen): void {
    e.stopPropagation();
    if (e.button !== 0 || !e.isPrimary || this.gesture || this.editingOff()) return;
    e.preventDefault();
    const draft = this.draft;
    if (this.saving || draft === undefined) return;
    const page = this.currentPage();
    const tileId = this.selectedTileId;
    const tile = page === undefined || tileId === undefined ? undefined : this.tileOn(page, tileId);
    const screen = this.screenEl(on);
    if (page === undefined || tileId === undefined || tile === undefined || !screen) return;
    const rect = screen.getBoundingClientRect();
    const startRect = watchScreenTileRect(page, tile, on);
    if (startRect === undefined) return;
    this.gesture = {
      kind: "resize",
      pointerId: e.pointerId,
      pageId: watchPageId(page),
      tileId,
      startX: e.clientX,
      startY: e.clientY,
      clientX: e.clientX,
      clientY: e.clientY,
      started: false,
      screen: on,
      handle,
      startRect,
      basePage: page,
      startLocal: { x: e.clientX - rect.left, y: e.clientY - rect.top },
      rect: startRect,
      captured: this.capture(e.currentTarget, e.pointerId),
      baseVersion: draft.baseVersion,
    };
    this.armWindow();
  }

  /** The browser took the pointer away without a pointer up (a system
   * gesture, a scroll it took over, the window losing it): the gesture ends
   * where it is and changes nothing, as on Escape. */
  private onLostCapture = (e: Event): void => {
    const pointerId = (e as PointerEvent).pointerId;
    if (this.gesture?.pointerId === pointerId) this.endGesture();
    this.flushPending();
  };

  /** Whether the draft's base moved since a gesture began. Saves are held
   * off during gestures and reloads wait for their end, so this is the last
   * guard: such a gesture is cancelled, never committed on the old base. */
  private baseMoved(baseVersion: number): boolean {
    const draft = this.draft;
    if (draft !== undefined && draft.baseVersion === baseVersion) return false;
    this.cancelGestures();
    this.note = { kind: "warn", text: "The pages changed while you were dragging, so the drag was stopped. Try it again." };
    return true;
  }

  private onPointerMove = (e: PointerEvent): void => {
    const g = this.gesture;
    if (g && e.pointerId === g.pointerId) {
      if (this.baseMoved(g.baseVersion)) return;
      g.clientX = e.clientX;
      g.clientY = e.clientY;
      if (g.kind === "part") g.free = e.altKey;
      if (!g.started) {
        if (!pastDragThreshold(e.clientX - g.startX, e.clientY - g.startY)) return;
        g.started = true;
        this.closePicker(false);
        // A part stays inside its tile: nothing to scroll to.
        if (g.kind !== "part") this.startAutoScroll();
      }
      e.preventDefault();
      this.trackGesture();
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    const g = this.gesture;
    if (g && e.pointerId === g.pointerId) {
      if (this.baseMoved(g.baseVersion)) return;
      this.endGesture();
      if (g.started && g.kind === "move" && g.group !== undefined) {
        // The click after this pointer up lands on a picked tile; it is the
        // drag's, not a plain click that would collapse the pick.
        this.swallowTileClick = true;
        setTimeout(() => { this.swallowTileClick = false; }, 0);
      }
      if (g.started) {
        this.pressedSelected = false;
        this.finishGesture(g);
      }
      this.flushPending();
    }
  };

  /** The browser cancelled the pointer (a touch turned into a scroll, a
   * palm, the page hidden): as a lost capture, the gesture ends unmade. */
  private onPointerCancel = (e: PointerEvent): void => {
    this.onLostCapture(e);
  };

  /** Follow the pointer: where the dragged tile is, what dropping it would
   * do; or the rectangle a handle asks for and the page it would leave. */
  private trackGesture(): void {
    const g = this.gesture;
    if (g?.kind === "part") {
      // The part from where it was by the pointer's travel, snapped, as the
      // drop writes it (`arrange-snap.ts`).
      const drawn = g.stage.parts[g.part];
      const native = g.stage.native[g.part];
      if (drawn === undefined || native === undefined) return;
      const landed = snappedArrangePart({
        tile: g.stage.size,
        content: g.stage.content,
        native,
        part: g.part,
        entry: g.from?.parts[g.part],
        drawn,
        others: ARRANGE_PARTS.flatMap((p) => { const r = g.stage.parts[p]; return p === g.part || r === undefined ? [] : [r]; }),
        threshold: ARRANGE_SNAP_PIXELS / g.scale,
        free: g.free,
      }, (g.clientX - g.startX) / g.scale, (g.clientY - g.startY) / g.scale);
      g.arrange = withArrangePart(g.from, g.part, () => landed.entry);
      g.guides = landed.guides;
      this.requestUpdate();
      return;
    }
    if (!g) return;
    const screen = this.screenEl(g.screen);
    const page = this.currentPage();
    const measured = screen ? this.measuredGrid(screen, g.screen) : undefined;
    if (!measured || page === undefined) return;
    const { grid, rect } = measured;
    const local = { x: g.clientX - rect.left, y: g.clientY - rect.top };
    if (g.kind === "move") {
      const corner = draggedCorner(local, g.grab);
      const size = cellRectPx(grid, g.rect);
      // The picture stays over the screen sideways, so the card never grows
      // a scroll bar under the drag; the cell is clamped the same way.
      g.left = Math.max(0, Math.min(rect.width - size.width, corner.left));
      g.top = Math.max(0, corner.top);
      const cell = nearestCell(grid, g.left, g.top, g.rect.colSpan);
      // No deeper than the phone's editor draws, however long the auto
      // scroll runs.
      g.cell = { ...cell, row: Math.min(cell.row, Math.max(0, WATCH_EDITOR_MAX_ROWS - g.rect.rowSpan)) };
      if (g.group !== undefined) {
        // A pick of several moves by the grabbed tile's delta; it never swaps.
        g.pointerTileId = undefined;
        g.outcome = this.groupDropOutcome(g, g.cell);
        this.requestUpdate();
        return;
      }
      const under = watchTileAtCell(page, cellAtPx(grid, local.x, local.y), g.screen);
      const underId = under === undefined ? "" : tileIdOf(under);
      g.pointerTileId = underId !== "" && !sameWatchId(underId, g.tileId) ? underId : undefined;
      g.outcome = watchDropOutcome(page, g.tileId, g.cell, g.pointerTileId, g.screen);
    } else {
      const delta = cellDelta(grid, local.x - g.startLocal.x, local.y - g.startLocal.y);
      const asked = watchResizeHandleRect(g.startRect, g.handle, delta) ?? g.rect;
      if (g.preview === undefined || !sameRect(asked, g.rect)) {
        g.rect = asked;
        g.preview = previewWatchTileResize(g.basePage, g.tileId, asked, g.basePage, g.screen);
      }
    }
    this.requestUpdate();
  }

  private finishGesture(g: Gesture): void {
    const document = this.draft?.document;
    if (document === undefined) return;
    if (g.kind === "part") {
      // The whole drag is one edit: one undo step.
      this.edit(setWatchTileArrange(document, g.pageId, g.tileId, g.arrange));
      return;
    }
    if (g.kind === "move") {
      if (g.cell === undefined || g.outcome === undefined) return;
      if (g.group !== undefined) {
        this.finishGroupMove(document, g, g.cell, g.group);
        return;
      }
      if (g.outcome.kind === "move" || g.outcome.kind === "swap") {
        if (this.edit(dropWatchTile(document, g.pageId, g.tileId, g.cell, g.pointerTileId, { screen: g.screen }))) this.toastScreenMove(g.screen);
      } else if (g.outcome.kind === "none" && g.cell.row + g.rect.rowSpan > WATCH_EDITOR_MAX_ROWS) {
        this.refuseGesture(`${PAGE_END_TEXT} A tile this high cannot go that far down.`);
      }
      return;
    }
    const preview = g.preview;
    if (preview === undefined || sameRect(g.rect, g.startRect)) return;
    if (preview.refused === "end") {
      this.refuseGesture(`${PAGE_END_TEXT} That size would push a tile below it past the end, so the tile kept its size.`);
      return;
    }
    if (preview.overlaps) {
      this.refuseGesture("That size would cover a tile above or beside it, so the tile kept its size.");
      return;
    }
    // A Designer tile has one size on every screen (its design has one box).
    const designer = watchPageTiles(findWatchPage(document, g.pageId)).find((t) => sameWatchId(t.id, g.tileId));
    if (designer !== undefined && isDesignerTile(designer)) {
      const done = resizeDesignerTile(document, g.pageId, g.tileId, g.rect, { baseline: g.basePage, screen: g.screen });
      if (done.refusedOn !== undefined) {
        this.refuseGesture(WATCH_DESIGNER_WORDS.noRoomOn[done.refusedOn]);
        return;
      }
      if (this.edit(done.document)) {
        this.toastScreenMove(g.screen);
        this.noteResizeLoss(g, preview.page);
      }
      return;
    }
    if (this.edit(resizeWatchTile(document, g.pageId, g.tileId, g.rect, { baseline: g.basePage, screen: g.screen }))) {
      this.toastScreenMove(g.screen);
      this.noteResizeLoss(g, preview.page);
    }
  }

  /** Say what a resize took from its tile, over the tile's settings. */
  private noteResizeLoss(g: ResizeGesture, after: WatchPage): void {
    const model = (page: WatchPage) => {
      const tile = watchPageTiles(watchScreenPage(page, g.screen)).find((t) => sameWatchId(tileIdOf(t), g.tileId));
      if (tile === undefined) return undefined;
      const states = this.previewStates();
      return arrangeFrame({
        page, pages: [page], device: g.screen,
        ...(states === undefined ? {} : { states }),
        ...(this.icons === undefined ? {} : { icons: this.icons }),
      }, tile)?.model;
    };
    const tile = watchPageTiles(after).find((t) => sameWatchId(tileIdOf(t), g.tileId));
    const said = arrangeResizeNote(model(g.basePage), model(after), normalizeTileArrange(tile?.arrange));
    const document = this.draft?.document;
    if (said === undefined || document === undefined) return;
    this.resizeLoss = { tileId: g.tileId, text: said, document };
    if (this.resizeLossTimer !== undefined) clearTimeout(this.resizeLossTimer);
    this.resizeLossTimer = setTimeout(() => { this.resizeLoss = undefined; }, 8000);
  }

  /** The resize's line over the settings of the tile it is about: no height
   * of its own, so it covers what is under it and moves nothing. */
  private renderResizeLoss(tile: WatchPageTile): TemplateResult | typeof nothing {
    const loss = this.resizeLoss;
    if (loss === undefined || loss.document !== this.draft?.document || !sameWatchId(loss.tileId, tileIdOf(tile))) return nothing;
    return html`<div class="pe-insp-toast"><div class="pe-screen-toast" role="status">
      <span>${loss.text}</span>
      <button type="button" class="pe-screen-toast-x" aria-label="Close" title="Close" @click=${() => { this.resizeLoss = undefined; }}>${uiIcon("close")}</button>
    </div></div>`;
  }

  /** What dropping a pick of several would do: `same` with no delta, `move`
   * when every picked tile may go (`canMoveWatchTilesBy`), else `none`. Never
   * a swap. `cell` is the grabbed tile's target. */
  private groupDropOutcome(g: MoveGesture, cell: WatchCell): WatchDropOutcome {
    const { dcols, drows } = moveDelta(g, cell);
    if (dcols === 0 && drows === 0) return { kind: "same", cell };
    const document = this.draft?.document;
    const ids = (g.group ?? []).map((m) => m.id);
    const ok = document !== undefined && canMoveWatchTilesBy(document, g.pageId, ids, dcols, drows, g.screen);
    return { kind: ok ? "move" : "none", cell };
  }

  /** Drop a pick of several: every picked tile moved by the grabbed tile's
   * delta, in one edit (one undo step). The pick stays, the grabbed tile its
   * primary, brought into view. A refused drop changes nothing. */
  private finishGroupMove(document: WatchPagesDocument, g: MoveGesture, cell: WatchCell, group: readonly { id: string; rect: WatchRect }[]): void {
    const { dcols, drows } = moveDelta(g, cell);
    if (dcols === 0 && drows === 0) return;
    const next = moveWatchTilesBy(document, g.pageId, group.map((m) => m.id), dcols, drows, { screen: g.screen });
    if (next === undefined) {
      if (group.some((m) => m.rect.row + drows + m.rect.rowSpan > WATCH_EDITOR_MAX_ROWS)) {
        this.refuseGesture(`${PAGE_END_TEXT} These tiles cannot go that far down.`);
      }
      return;
    }
    if (!this.edit(next)) return;
    this.toastScreenMove(g.screen);
    if (this.isPicked(g.tileId)) this.selectedTileId = g.tileId;
    this.revealTile = true;
  }

  private endGesture(): void {
    const g = this.gesture;
    if (!g) return;
    this.gesture = undefined;
    this.release(g.captured, g.pointerId);
    this.stopAutoScroll();
    this.disarmWindow();
    this.requestUpdate();
  }

  /** Escape, another page opened, or the element leaving the tree: every
   * gesture stops where it is and changes nothing. */
  private cancelGestures(): void {
    this.endGesture();
    this.stopAutoScroll();
    this.flushPending();
  }

  /** The box a drag on `screen`'s picture scrolls: the nearest box that
   * scrolls down from the picture, across shadow roots, else the document.
   * Beside the settings that is the picture's own frame while its page runs
   * past it, else the stage's box (Full page); stacked, the editor or
   * the page around it. */
  private scroller(screen?: WatchScreen): HTMLElement | undefined {
    let node: Node | null = (screen === undefined ? null : this.renderRoot?.querySelector<HTMLElement>(`.pe-frame[data-frame="${screen}"]`))
      ?? this.renderRoot?.querySelector<HTMLElement>(".pe-stage-body") ?? this;
    while (node) {
      if (node instanceof HTMLElement) {
        const overflow = getComputedStyle(node).overflowY;
        if ((overflow === "auto" || overflow === "scroll") && node.scrollHeight > node.clientHeight) return node;
      }
      node = node.parentNode ?? (node instanceof ShadowRoot ? node.host : null);
    }
    const root = document.scrollingElement;
    return root instanceof HTMLElement ? root : undefined;
  }

  /** While a tile is dragged, scroll when the pointer is near the top or the
   * bottom of the scrolling box, and follow the pointer as the page moves. */
  private startAutoScroll(): void {
    if (this.scrollFrame !== undefined) return;
    const tick = (): void => {
      const g = this.gesture;
      if (!g?.started) {
        this.scrollFrame = undefined;
        return;
      }
      this.scrollFrame = window.requestAnimationFrame(tick);
      const box = this.scroller(g.screen);
      if (!box) return;
      const whole = box === document.scrollingElement;
      const rect = whole ? { top: 0, bottom: window.innerHeight } : box.getBoundingClientRect();
      // The sticky top block covers the top of the editor's own box: the
      // edge to scroll up from is under it.
      const covered = box === this ? this.topHeight : 0;
      let step = autoScrollStep(g.clientY, Math.max(0, rect.top + covered), Math.min(window.innerHeight, rect.bottom));
      // A picture's frame scrolls no further than its device reaches.
      const device = box.classList.contains("pe-frame") ? box.querySelector<HTMLElement>(":scope > .pe-device") : null;
      if (device !== null) step = cappedScrollStep(step, box.scrollTop, device.offsetTop + device.offsetHeight - box.clientHeight);
      if (step === 0) return;
      const before = box.scrollTop;
      box.scrollTop += step;
      if (box.scrollTop !== before) this.trackGesture();
    };
    this.scrollFrame = window.requestAnimationFrame(tick);
  }

  private stopAutoScroll(): void {
    if (this.scrollFrame !== undefined) window.cancelAnimationFrame(this.scrollFrame);
    this.scrollFrame = undefined;
  }

  // ── the devices ────────────────────────────────────────────────────────

  /** Every device this element may list, from the panel or read itself. */
  private get ownerList(): readonly OwnerSummary[] {
    return this.owners.length > 0 ? this.owners : (this.ownList ?? []);
  }

  private colorsFor = deviceColorsCache();

  /** A device's color (`device-colors.ts`), the one it wears on every tab. */
  private colorOf(ownerId: string): string | undefined {
    return deviceColor(this.colorsFor(this.ownerList), ownerId);
  }

  /** The page is drawn on an iPhone. Preview on decides, so an iPhone is
   * drawn with no iPhone in the home too. */
  private get onPhone(): boolean {
    return this.previewKind === "iphone";
  }

  /** The shown device, for the lines that name it. */
  private get device(): SettingDevice {
    return this.onPhone ? "iphone" : "watch";
  }

  /** The name on the stage's view toggle, for the lines that point at it. */
  private get viewName(): string {
    return this.onPhone ? `${platformNounTitle(this.phonePlatform)} view` : "Watch view";
  }

  /** The phone this editor draws and names: an Android phone when the device
   * on show is one, else an iPhone, as every phone was drawn before. */
  private get phonePlatform(): DevicePlatform {
    const owner = this.ownerList.find((o) => o.owner_watch_id === this.watchId);
    return owner !== undefined && platformOf(owner) === "android" ? "android" : "ios";
  }

  /** `phonePlatform` in a sentence: "iPhone" or "phone". */
  private get phoneWord(): string {
    return platformNoun(this.phonePlatform);
  }

  /** The shown device as the link rules name it. */
  private get linkKind(): LinkDevice["kind"] {
    return this.onPhone ? "iphone" : "watch";
  }

  /** Every device a page can be on (`devices.ts`): the Watch app's devices,
   * the watches and, on a home that keeps phone pages, the iPhones. */
  private get linkDevices(): LinkDevice[] {
    return linkDevicesOf(this.ownerList, this.phones);
  }

  private deviceName(ownerId: string): string {
    return this.linkDevices.find((d) => sameId(d.ownerId, ownerId))?.name ?? "the other device";
  }

  // ── the library: ticks ─────────────────────────────────────────────────

  /**
   * Why a device's tick cannot be clicked: the untick of a device whose
   * page draft in this tab holds unsaved edits, whose next save would put
   * the page back. No device is "here": the preview device ticks as any.
   */
  private pageTickLocked(pageId: string, ownerId: string): string | undefined {
    const lib = this.lib.library;
    const on = lib !== undefined && devicesFor(lib, "pages", pageId).some((o) => sameId(o, ownerId));
    if (on && (keptWatchPagesDraft(ownerId)?.dirty ?? false)) return dirtyElsewhereText(this.deviceName(ownerId));
    return undefined;
  }

  /**
   * The page's devices in the editor bar, after the name and a divider:
   * "Shown on", then a checkbox chip per device the page is on, each in its
   * device's color, then the dashed "+ Add to a device" holding the others
   * (and the ticked ones again, to take one off); a tick skips Save.
   * Ticking puts the page, as saved, on that device
   * (`library/pick`) at once; unticking takes it off there. Unsaved edits
   * here reach it with the next save, since it is one page. The ticks are the
   * tick row's own (`renderTicks`): the bar only always folds the unticked
   * chips, where the device strip folded them only when they did not fit, so
   * every ticked device's color stays in view however many there are (Jesse,
   * 2026-10-26: no "On 3 devices" picker and no count rule). Nothing for a
   * system page, with no device, or before the library is read; a page the
   * library does not list yet says to save first.
   */
  private renderBarTicks(page: WatchPage): TemplateResult | typeof nothing {
    const body = this.pageTicksBody(page);
    if (body === undefined) return nothing;
    const lib = this.lib.library;
    const owners = lib === undefined ? [] : (libraryItem(lib, "pages", watchPageId(page))?.owners ?? []);
    const count = owners.length;
    // The ticked devices stand in the bar as chips while they fit with the
    // page's whole name (Jesse, 2026-12-17: "if there's room I want to see
    // and change them easily"); where they do not, one pill folds them and
    // a click opens them under it (`fitBarDevices`).
    if (!this.barFold) {
      return html`<span class="pe-bar-div" aria-hidden="true"></span>
        <div class="pe-bar-on pe-bar-inline ${count === 0 ? "none" : ""}" role="group" aria-label=${onDevicesQuestion("pages")}>
          ${body}${renderStripSaved(this.lib.store?.savedStamp("pages", watchPageId(page)))}
        </div>`;
    }
    const open = this.barDevicesOpen || this.untickAsk !== undefined;
    return html`<span class="pe-bar-div" aria-hidden="true"></span>
      <div class="pe-bar-devs-w">
        <button type="button" class="pe-bar-devs ${count === 0 ? "none" : ""}" aria-expanded=${open ? "true" : "false"} aria-haspopup="true"
          title="Which devices show this page" @click=${() => { this.barDevicesOpen = !open; if (open) this.untickAsk = undefined; }}>
          <span class="pe-bar-dots" aria-hidden="true">${owners.slice(0, 5).map((o) => html`<i style=${`background:${this.colorOf(o) ?? "var(--wa-muted)"}`}></i>`)}</span>
          ${this.stacked && this.barHost === undefined
            ? html`<span class="pe-bar-n" aria-label=${count === 0 ? ON_NO_DEVICE_TEXT : `On ${plural(count, "device", "devices")}`}>${count}</span>`
            : html`<span>${count === 0 ? ON_NO_DEVICE_TEXT : `On ${plural(count, "device", "devices")}`}</span>${uiIcon("down")}`}
        </button>
        ${open ? html`<div class="pe-bar-devs-back" @click=${() => { this.barDevicesOpen = false; this.untickAsk = undefined; }}></div>
          <div class="pe-bar-on pe-bar-devs-pop ${count === 0 ? "none" : ""}" role="group" aria-label=${onDevicesQuestion("pages")}>
            ${body}${renderStripSaved(this.lib.store?.savedStamp("pages", watchPageId(page)))}
          </div>` : nothing}
      </div>`;
  }

  /** The ticks themselves, or the save-first line; undefined when there is
   * nothing to draw (a system page, no device, the library not read). Every
   * device ticks, one alone too, and none is "here". */
  private pageTicksBody(page: WatchPage): TemplateResult | undefined {
    const lib = this.lib.library;
    const store = this.lib.store;
    const devices = this.linkDevices;
    if (lib === undefined || store === undefined || devices.length < 1 || isSystemWatchPage(page)) return undefined;
    const entry = libraryItem(lib, "pages", watchPageId(page));
    const admin = this.hass?.user?.is_admin;
    if (entry === undefined) return html`<p class="pe-lib-hint">${unsavedTicksText("pages")}</p>`;
    const note = store.noteFor("pages", entry.id);
    const asked = this.untickAsk;
    const ask = asked !== undefined && asked.kind === "pages" && sameId(asked.itemId, entry.id) ? asked : undefined;
    return renderTicks({
      library: lib,
      kind: "pages",
      itemId: entry.id,
      devices,
      lead: entry.owners.length === 0 ? ON_NO_DEVICE_TEXT : SHOWN_ON_TEXT,
      ...(this.libraryItem?.from === undefined ? {} : { viewing: this.libraryItem.from }),
      colorOf: (ownerId) => this.colorOf(ownerId),
      // The page as edited here, so a map added a moment ago counts on the
      // watch chips before it is saved.
      skips: watchSkippedTileNames(page),
      pending: store.pending,
      ...(note === undefined ? {} : { note }),
      ...(admin === undefined ? {} : { admin }),
      locked: (ownerId) => this.pageTickLocked(entry.id, ownerId),
      // A right click on a ticked chip: Make a copy for that device.
      ...(entry.owners.length < 2 ? {} : { onCopy: (ownerId: string) => this.openCopy([ownerId]) }),
      ...(ask === undefined ? {} : {
        ask: { ownerId: ask.ownerId, text: ask.text, onRemove: () => void this.untickNow(ask), onCancel: () => { this.untickAsk = undefined; } },
      }),
    }, (ownerId, on) => this.tickPage(entry, ownerId, on));
  }

  /** A click on a chip of the page's tick row: a tick puts the page there
   * at once; an untick that would clear menu slots or complication taps
   * there asks first (`askUntick`), and otherwise takes it off at once. */
  private tickPage(entry: LibraryItem, ownerId: string, on: boolean): void {
    const store = this.lib.store;
    if (store === undefined) return;
    this.untickAsk = undefined;
    const names = { item: entry.name, device: this.deviceName(ownerId) };
    if (on) {
      if (!mayAddFirst(this.ownerList, this.lib.library, ownerId, "pages")) return;
      void tickItem(this.hass, store, ownerId, "pages", entry.id, true, names);
      return;
    }
    void askUntick(this.hass, store, ownerId, "pages", entry.id, names).then((ask) => { this.untickAsk = ask; });
  }

  /** Remove under the untick's question: take the page off, then say what
   * was cleared there. */
  private async untickNow(ask: UntickAsk): Promise<void> {
    const store = this.lib.store;
    this.untickAsk = undefined;
    if (store === undefined) return;
    let said: Note | undefined;
    const result = await tickItem(this.hass, store, ask.ownerId, ask.kind, ask.itemId, false, ask.names, {
      onUndone: () => { if (said !== undefined && this.note === said) this.note = undefined; },
    });
    if (result.note !== undefined) {
      said = result.note;
      this.note = said;
    }
  }

  // ── drawing ────────────────────────────────────────────────────────────

  override render(): TemplateResult {
    const watches = this.watches;
    const draft = this.draft;
    return html`
      <div class="pe-top">
        ${this.barHost === undefined ? this.renderTopBar(draft) : nothing}
        ${this.note ? html`<div class="pe-note ${this.note.kind}" role="status"><span>${this.note.text}</span>
          <button class="pe-link" @click=${() => { this.note = undefined; }}>Dismiss</button></div>` : nothing}
        ${this.templateRefused.size > 0 ? html`<div class="pe-note warn" role="status"><span>Home Assistant is busy with slow templates, so some tiles keep their last value here. The preview asks again within 30 seconds.</span></div>` : nothing}
      </div>
      ${this.renderBody(watches)}
      ${this.libraryDeleteAsk !== undefined && draft ? this.renderLibraryDeleteAsk(this.libraryDeleteAsk, draft.document) : nothing}
      ${this.saveAsk && draft ? this.renderSaveAsk(draft.document, draft.base) : nothing}
      ${this.copyForm === undefined ? nothing : this.renderCopy(this.copyForm)}
      ${this.shareForm === undefined ? nothing : renderSharePageDialog(this.shareForm, {
        onSaid: (said) => { if (this.shareForm !== undefined && said !== undefined) this.shareForm = { ...this.shareForm, said }; },
        onClose: () => { this.shareForm = undefined; },
      })}
    `;
  }

  // ── make a copy ────────────────────────────────────────────────────────

  /** The library's entry for the page, which Make a copy forks; undefined
   * for a system page or one the library does not list yet. */
  private copyEntry(page: WatchPage): LibraryItem | undefined {
    const lib = this.lib.library;
    if (lib === undefined || isSystemWatchPage(page)) return undefined;
    return libraryItem(lib, "pages", watchPageId(page));
  }

  /** Share page's dialog for the page as it is shown, unsaved edits
   * included. */
  private openShare(): void {
    const page = this.currentPage();
    if (page === undefined || isSystemWatchPage(page)) return;
    const states = this.hass?.states ?? {};
    this.shareForm = {
      name: watchPageName(page),
      text: pageShareText(page, states),
      fileName: pageShareFileName(page),
      entities: pageEntityIds(page, (id) => Object.hasOwn(states, id)).length,
    };
    void this.updateComplete.then(() => openSharePageDialog(this.renderRoot));
  }

  /** Make a copy's dialog for the open page, with `ticked` ticked (a
   * device chip's device). The copy is made from the page Home Assistant
   * holds, so unsaved edits are saved first. */
  private openCopy(ticked: readonly string[] = []): void {
    const page = this.currentPage();
    const entry = page === undefined ? undefined : this.copyEntry(page);
    if (entry === undefined) return;
    if (this.draft?.dirty === true) {
      this.note = { kind: "warn", text: "Save first: a copy is made from the saved page." };
      return;
    }
    if (entry.owners.length < 2) {
      this.note = { kind: "warn", text: COPY_NEEDS_TWO_TEXT };
      return;
    }
    this.copyForm = newCopyForm(entry.id, entry.name, copyDevices(entry.owners, this.linkDevices), ticked);
    void this.updateComplete.then(() => openCopyDialog(this.renderRoot));
  }

  /** The devices the open copy dialog offers: those that show the page. */
  private copyHolders(form: CopyForm): LinkDevice[] {
    const lib = this.lib.library;
    const entry = lib === undefined ? undefined : libraryItem(lib, "pages", form.itemId);
    return copyDevices(entry?.owners ?? [], this.linkDevices);
  }

  private async makeCopy(): Promise<void> {
    const form = this.copyForm;
    const store = this.lib.store;
    if (form === undefined || form.busy || store === undefined) return;
    const holders = this.copyHolders(form);
    this.copyForm = { ...form, busy: true };
    const next = await runCopy(store, form, holders, this.linkDevices);
    if (this.copyForm?.itemId === form.itemId) this.copyForm = next;
  }

  private renderCopy(form: CopyForm): TemplateResult {
    const holders = this.copyHolders(form);
    return renderCopyDialog(form, holders, {
      onTick: (ownerId, on) => { if (this.copyForm !== undefined) this.copyForm = tickCopyForm(this.copyForm, holders, ownerId, on); },
      onName: (name) => { if (this.copyForm !== undefined) this.copyForm = { ...this.copyForm, copyName: name, named: true }; },
      onMake: () => void this.makeCopy(),
      ...(this.onOpenItem === undefined ? {} : { onOpen: (itemId: string) => { this.copyForm = undefined; this.onOpenItem?.(itemId); } }),
      onClose: () => { if (!this.copyForm?.busy) this.copyForm = undefined; },
    });
  }

  /** Whether the editor is one column: the measured width, or Home
   * Assistant saying it is a phone. Before the first measurement it is not. */
  private get stacked(): boolean {
    return this.narrow || (this.hostWidth > 0 && this.hostWidth <= PE_STACK_WIDTH);
  }

  /** Leave room for both previews beside two columns of tile controls. */
  private get splitLook(): boolean {
    return !this.stacked && this.hostWidth >= 2000;
  }

  private get wideInspectorLimits() {
    return { min: 880, max: Math.min(2200, Math.floor(this.hostWidth * 0.58)) };
  }

  /** A screen from a laptop's width up to the wide look, on a page whose
   * tiles are edited: the tile's settings take half of it, so the tile to
   * drag on stands beside what it does and how it looks, or over them. */
  private get roomyLook(): boolean {
    if (this.stacked || this.splitLook || this.hostWidth < PE_ROOMY_WIDTH) return false;
    const page = this.currentPage();
    return page !== undefined && this.editableTilePage(page);
  }

  private get roomyInspectorLimits() {
    return { min: PAGE_INSPECTOR_WIDTH, max: Math.max(PAGE_INSPECTOR_WIDTH, Math.floor(this.hostWidth - 8 - PE_ROOMY_STAGE_MIN)) };
  }

  /** Whether the page's head (`renderPageHead`) is drawn, with its way back
   * to the Pages board: a page is open and read. */
  private get headDrawn(): boolean {
    return !this.loading && this.loadError === undefined && this.record !== undefined && this.draft !== undefined && this.currentPage() !== undefined;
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
   * Redo, the save status with Save, the ··· menu and Hints.
   *
   * Saving stays manual for edits: nothing else is written until Save, which
   * reaches every device that has the page; only the chips and the name go at
   * once. With nothing to save the bar says "Saved" quietly; with edits it
   * says "Unsaved changes" beside the blue Save (⌘S does the same). A refusal
   * or a warning comes back in the note under the bar, and the Choose
   * Speakers question still asks first. The preview device and the page's
   * facts (rows, the device's model), the old canvas head's Duplicate and
   * Delete for the picked tile, Select all and Discard edits are in the ···
   * menu; Duplicate page and the Pages board in the switcher's popover. Drawn
   * in every state, so a page still loading can still be left by All pages.
   */
  private renderTopBar(draft: WatchPagesDraft | undefined): TemplateResult {
    const page = this.headDrawn ? this.currentPage() : undefined;
    const document = draft?.document;
    const pages = document === undefined ? [] : watchPagesOf(this.contextPages(document));
    // The picker's thumbnails are drawn at the edited picture's size.
    const owner = this.pictureOwnerOf(this.previewKind);
    // A phone keeps the bar to one row (Jesse, 2026-12-19): the way back
    // without its words, the devices as dots and a count, the save state as
    // its sign, and Hints in the ··· menu. Add a tile is in the settings
    // sheet and the page's settings there.
    const compact = this.stacked && this.barHost === undefined;
    return html`<div class="wa-bar pe-bar${compact ? " pe-compact" : ""}" role="group" aria-label="Page editor">
      ${this.haMenu ? html`<button class="icon tb-icon tb-menu" title="Home Assistant menu" aria-label="Home Assistant menu"
        @click=${() => this.onHaMenu?.()}>${uiIcon("menu")}</button>` : nothing}
      <button type="button" class="tb-btn tb-back pe-bar-back" title=${this.backLabel === undefined ? "Back to the Pages board" : `Back to ${this.backLabel}`} @click=${() => this.leave()}>${uiIcon("left")}<span>${this.backLabel ?? "All pages"}</span></button>
      ${page === undefined ? nothing : html`<span class="pe-bar-div" aria-hidden="true"></span>
        ${this.renderPagePicker(page, pages, owner)}
        ${this.renderBarTicks(page)}`}
      <span class="spacer"></span>
      <div class="pe-bar-right">
        ${compact || page === undefined || !this.editableTilePage(page) ? nothing
          : html`<button type="button" class="tb-btn pe-bar-add" title="Add a tile to this page" ?disabled=${this.saving}
              @click=${() => this.openAddTile()}>${uiIcon("plus")}<span>Add a tile</span></button>`}
        <span class="pe-bar-div" aria-hidden="true"></span>
        ${draft === undefined ? nothing : html`${renderUndoRedo({ canUndo: draft.canUndo, canRedo: draft.canRedo, onUndo: () => this.undo(), onRedo: () => this.redo() })}
          ${renderSaveState({ dirty: this.unsaved, saving: this.saving, reach: "A save reaches every device that has this page.", onSave: () => void this.save() })}`}
        ${this.renderTopMenu(draft)}
        ${compact ? nothing : renderHintsButton(this.helpOn, () => this.toggleHints())}
        ${this.barActions}
      </div>
    </div>`;
  }

  private toggleHints(): void {
    this.helpOn = !this.helpOn;
    setHintsOn(this.helpOn);
  }

  /**
   * The ··· menu: what the preview is drawn on and the page's facts, as a
   * line at its top ("Jesse's Watch · 4 tiles · 8 rows · 46 mm"), then
   * Select all tiles, Duplicate and Delete for the picked tile (or every
   * picked tile), and Discard edits.
   */
  private renderTopMenu(draft: WatchPagesDraft | undefined): TemplateResult | typeof nothing {
    if (draft === undefined) return nothing;
    const open = this.topMenuOpen;
    const run = (fn: () => void) => () => { this.topMenuOpen = false; fn(); };
    // Select all needs two tiles to make a pick of several, and a page drawn
    // to edit.
    const page = open ? this.currentPage() : undefined;
    const selectable = page === undefined || isSmartWatchPage(page) || isMapWatchPage(page) || this.editingOff(page) ? 0 : this.readingIds(page).length;
    const tile = page === undefined || this.selectedTileId === undefined ? undefined : this.tileOn(page, this.selectedTileId);
    const owner = this.pictureOwnerOf(this.previewKind);
    const facts = page === undefined ? undefined : this.pageFacts(page, owner);
    const acts = page === undefined ? undefined : this.tileActs(page, tile);
    return html`<span class="side-menu pe-top-menu">
      <button class="tb-btn tb-more" aria-haspopup="menu" aria-expanded=${open ? "true" : "false"} aria-label="More actions" title="More"
        @click=${() => { this.topMenuOpen = !open; }}>···</button>
      ${open ? html`<div class="pop-menu side-pop pe-menu" role="menu" aria-label="More actions">
        ${facts === undefined ? nothing : html`<div class="pe-menu-facts" title=${facts.title}>
          ${facts.device === undefined ? nothing : html`<b class="pe-watch-crumb">${facts.device}</b>`}
          <span>${facts.facts.join(" · ")}</span>
        </div>`}
        <button class="row pe-select-all" role="menuitem" ?disabled=${selectable < 2}
          title=${`Pick every tile on this page (${MOD}A)`}
          @click=${run(() => this.selectAll())}>Select all tiles</button>
        ${acts === undefined ? nothing : html`
          <button class="row pe-menu-dup" role="menuitem" ?disabled=${acts.dupRefusal !== undefined} title=${acts.dupRefusal ?? acts.dupLabel}
            @click=${run(() => this.duplicateTile())}>${acts.dupLabel}</button>
          <button class="row pe-menu-del" role="menuitem" ?disabled=${acts.delRefusal !== undefined}
            title=${acts.delRefusal ?? `${acts.delLabel} (Delete or Backspace)`}
            @click=${run(() => this.deleteTile())}>${acts.delLabel}</button>`}
        ${page === undefined || this.copyEntry(page) === undefined ? nothing : html`<button class="row pe-menu-copy" role="menuitem"
          ?disabled=${(this.copyEntry(page)?.owners.length ?? 0) < 2}
          title=${(this.copyEntry(page)?.owners.length ?? 0) < 2 ? COPY_NEEDS_TWO_TEXT : "Make a copy of this page for some of its devices, to change on its own"}
          @click=${run(() => this.openCopy())}>Make a copy…</button>`}
        ${page === undefined || isSystemWatchPage(page) ? nothing : html`<button class="row pe-menu-share" role="menuitem"
          title="This page as text, to send to someone else"
          @click=${run(() => this.openShare())}>Share page…</button>`}
        <button class="row" role="menuitem" ?disabled=${!this.unsaved || this.saving}
          title="Go back to the copy Home Assistant holds. Undo brings the edits back."
          @click=${run(() => this.discard())}>Discard edits</button>
        ${this.stacked && this.barHost === undefined ? html`<button class="row pe-menu-hints" role="menuitemcheckbox" aria-checked=${this.helpOn ? "true" : "false"}
          title="Hints on the stage and under the settings" @click=${run(() => this.toggleHints())}>${this.helpOn ? "Hide hints" : "Show hints"}</button>` : nothing}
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
  private pageFacts(page: WatchPage, owner: OwnerSummary | undefined): { device?: string; facts: string[]; title: string } {
    const phoneLayout = this.phoneLayoutOf(owner, page);
    const phone = phoneLayout !== undefined;
    const found = phone ? undefined : caseForScreenSize(owner?.screen_size);
    const watchCase = found ?? REFERENCE_CASE;
    const facts = smartStageFacts(page, this.previewStates())
      ?? [plural(watchPageTiles(page).length, "tile", "tiles"), plural(watchPageExtent(page), "row", "rows")];
    facts.push(phoneLayout === undefined ? watchCase.label : phoneLayout.model.label);
    const androidPhone = phoneLayout !== undefined && isAndroidPhoneModel(phoneLayout.model);
    if (isHiddenWatchPage(page)) facts.push(phone ? (androidPhone ? "hidden on the phone" : "hidden on the iPhone") : "hidden on the watch");
    const title = phone ? (androidPhone ? ANDROID_PHONE_FRAME_TEXT : PHONE_FRAME_TEXT) : found === undefined ? `${watchCase.label}, this watch's size is not known` : facts.join(" · ");
    return { ...(owner === undefined ? {} : { device: watchName(owner, this.watches) }), facts, title };
  }

  /**
   * Duplicate and Delete for the picked tile, or for every picked tile with
   * several, with the reason each is refused: what the canvas head's two
   * buttons offered, now in the ··· menu.
   */
  private tileActs(page: WatchPage, tile: WatchPageTile | undefined): { dupLabel: string; dupRefusal?: string; delLabel: string; delRefusal?: string } {
    const picked = this.multiPicked ? this.pickedIds(page) : [];
    const many = picked.length >= 2 ? `${picked.length} tiles` : undefined;
    const dupRefusal = many !== undefined
      ? (this.copyableCount(page, picked) > 0 ? undefined : "None of these tiles can be copied here.")
      : tile === undefined ? "Select a tile to duplicate it." : this.duplicateRefusal(page, tile);
    const delRefusal = tile === undefined ? "Select a tile to delete it."
      : this.saving ? SAVING_TEXT
      : this.busy || this.editingOff(page) ? `Turn off ${this.viewName} to delete a tile.`
      : undefined;
    return {
      dupLabel: many !== undefined ? `Duplicate ${many}` : "Duplicate tile",
      ...(dupRefusal === undefined ? {} : { dupRefusal }),
      delLabel: many !== undefined ? `Delete ${many}` : "Delete tile",
      ...(delRefusal === undefined ? {} : { delRefusal }),
    };
  }

  // ── the columns ────────────────────────────────────────────────────────

  /** Measure the host, not the window: the Home Assistant sidebar changes
   * the editor's width without changing the window's. Its height caps the
   * stage and the cards, which scroll on their own past it. */
  private watchSize(): void {
    if (typeof ResizeObserver === "undefined") return;
    this.sizeObserver ??= new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.target !== this) {
          this.measureTop(entry.target as HTMLElement);
          continue;
        }
        const box = entry.contentRect;
        if (Math.abs(box.width - this.hostWidth) >= 1) this.hostWidth = box.width;
        this.style.setProperty("--pe-host-h", `${this.clientHeight}px`);
      }
    });
    this.sizeObserver.observe(this);
    this.observeTop();
  }

  /** Watch the sticky top block's height too. It is drawn once and kept, but
   * a reconnect starts the observer over, so this runs after every draw and
   * does nothing when the same block is watched already. */
  private observeTop(): void {
    const observer = this.sizeObserver;
    if (observer === undefined) return;
    const top = this.renderRoot?.querySelector<HTMLElement>(".pe-top") ?? undefined;
    if (top === this.observedTop) return;
    if (this.observedTop !== undefined) observer.unobserve(this.observedTop);
    this.observedTop = top;
    if (top !== undefined) observer.observe(top);
  }


  /** The top block's whole height, edge to edge, onto the host: no draw
   * follows, the sticky columns read it straight from CSS. */
  private measureTop(top: HTMLElement): void {
    const height = top.offsetHeight;
    if (height === this.topHeight) return;
    this.topHeight = height;
    this.style.setProperty("--pe-top-h", `${height}px`);
  }

  private renderBody(watches: readonly OwnerSummary[]): TemplateResult {
    if (this.loading) return html`<div class="pe-empty">Loading…</div>`;
    if (this.loadError !== undefined) {
      const id = this.recordKey;
      return html`<div class="pe-empty">
        <span>Could not read this page: ${this.loadError}</span>
        ${id === undefined ? nothing : html`<button class="pe-btn" @click=${() => void this.load(id)}>Try again</button>`}
      </div>`;
    }
    const record = this.record;
    if (record === undefined) return html`<div class="pe-empty">Loading…</div>`;
    const draft = this.draft;
    if (draft === undefined) {
      // A record that is there but unreadable (a newer schema): a save would
      // only meet a conflict.
      return html`<div class="pe-empty">${watchRecordUnreadable(record, asWatchPagesDocument) ? html`<span>${pagesUnreadableText(this.device)}</span>` : nothing}</div>`;
    }
    const document = draft.document;
    const listed = listedWatchPages(document);
    // The pages a link's label names: the preview device's too, so a Go to
    // page tile reads as it would there.
    const pages = watchPagesOf(this.contextPages(document));
    const page = this.currentPage();
    // The device the edited picture is drawn for, the one its title names.
    const owner = this.pictureOwnerOf(this.previewKind) ?? watches.find((w) => w.owner_watch_id === this.watchId);
    const tile = page === undefined || this.selectedTileId === undefined ? undefined : this.tileOn(page, this.selectedTileId);
    // Two columns under the editor bar (the way back, the page picker, the
    // devices): the canvas card and the inspector. The editor is one screen
    // tall and each column scrolls independently. The inspector keeps its width
    // (`PAGE_INSPECTOR_WIDTH`), until the gutter between the two is dragged,
    // and the stage takes the rest.
    // A theme pointed at in the page's settings draws the stage in it.
    const drawnPage = page === undefined ? undefined : watchTriedPage(this.uiState, document, this.selectedPageId) ?? page;
    const stage = drawnPage ? this.renderStage(drawnPage, pages, owner, tile) : undefined;
    const sheet = page !== undefined && this.sheetOn(page);
    const columns = this.stacked ? "cols-1" : this.splitLook ? "pe-wide split-look" : "pe-wide";
    return html`<div class="layout pe-layout ${columns}${sheet ? " pe-sheeted" : ""}${sheet && this.sheetPeeking ? " pe-peek" : ""}"
      style=${`${this.inspectorColumnStyle()}${this.duoGapStyle()}`} @pointerdown=${this.onLayoutPress} @keydown=${this.onLayoutKey}>
      <div class="column canvas">
        ${page === undefined ? nothing : this.renderPageBar(page, stage?.settings ?? [])}
        ${stage?.canvas ?? html`<div class="card canvas-card pe-no-page">
            <p class="pe-muted">${listed.length === 0 ? "Add a page to start." : "Pick a page."}</p>
          </div>`}
      </div>
      ${this.renderGutter()}
      <div class="column inspector card">
        ${sheet && page !== undefined ? this.renderSheetBar(page, tile) : nothing}
        ${page ? this.renderInspector(page, tile, pages) : nothing}
      </div>
    </div>`;
  }

  // ── the page picker ────────────────────────────────────────────────────

  /** The devices the library says have the page, by name. */
  private pageDeviceNames(pageId: string): string[] {
    const lib = this.lib.library;
    return lib === undefined ? [] : devicesFor(lib, "pages", pageId).map((o) => this.deviceName(o));
  }

  /**
   * The page's head in the editor bar: the small grid button that opens the
   * switcher's popover (`renderPickerPopover`: every page in the library as a
   * card with its picture, to open another in this editor or copy this one),
   * the page's name as a text field in place (`renderNameInPlace`), and how
   * many tiles it holds (which devices show it is the chips beside it).
   */
  private renderPagePicker(page: WatchPage, pages: readonly WatchPage[], owner: OwnerSummary | undefined): TemplateResult {
    const name = watchPageName(page);
    const tiles = watchPageTiles(page).length;
    const what = isSmartWatchPage(page) ? AUTO_PAGE_WORDS.kind : isMapWatchPage(page) ? WATCH_MAP_PAGE_WORDS.kind : plural(tiles, "tile", "tiles");
    const open = this.pickerOpen;
    return html`<div class="pe-pp-wrap">
        ${renderSwitcherButton({ open, title: "Pick a page to edit, or make one", label: `Switch page. Editing ${name}`, onClick: () => this.togglePicker() })}
        ${open ? this.renderPickerPopover(page, pages, owner) : nothing}
      </div>
      ${renderNameInPlace(this.nameField(page))}
      ${renderBarMeta(what)}`;
  }

  /**
   * The switcher's popover: "Pick a page to edit" with the page count and a
   * find field (by name), the library's pages as cards in its order, each
   * with a watch-shaped picture, its name and the devices it is on, the open
   * one tagged Editing, then New page; under them Duplicate for the open page
   * and Open the Pages board.
   */
  private renderPickerPopover(page: WatchPage, pages: readonly WatchPage[], owner: OwnerSummary | undefined): TemplateResult {
    const ref = this.libraryItem;
    const openId = ref?.id ?? watchPageId(page);
    const lib = this.lib.library;
    const items = lib === undefined ? [] : libraryItems(lib, "pages");
    // The open page from the draft, so its card shows the edits; in its own
    // place, or first when the library does not list it yet (a page just made).
    type Card = { id: string; page: WatchPage; name: string; sub: string };
    const own: Card = {
      id: openId, page, name: watchPageName(page),
      sub: pageDevicesText(this.pageDeviceNames(openId)),
    };
    const cards: Card[] = items.map((entry) => (sameId(entry.id, openId) ? own : {
      id: entry.id, page: entry.item as WatchPage, name: entry.name,
      sub: pageDevicesText(entry.owners.map((o) => this.deviceName(o))),
    }));
    if (!cards.includes(own)) cards.unshift(own);
    const find = this.pickerFind.trim().toLowerCase();
    const shown = find === "" ? cards : cards.filter((c) => c.name.toLowerCase().includes(find));
    const screen = this.screenOf(owner);
    const makeRefusal = this.pickerMakeRefusal();
    return html`<div class="pe-pp-pop" role="dialog" aria-label="Switch page">
      <div class="pe-pp-top">
        <strong>Pick a page to edit</strong>
        <span class="pe-pp-count">${plural(cards.length, "page", "pages")}</span>
        <input type="search" class="pe-pp-find" placeholder="Find a page" aria-label="Find a page" .value=${live(this.pickerFind)}
          @input=${(e: Event) => { this.pickerFind = (e.target as HTMLInputElement).value; }}
          @keydown=${(e: KeyboardEvent) => this.onPickerFindKey(e)} />
      </div>
      <div class="pe-pp-grid" role="group" aria-label="Pages" @keydown=${(e: KeyboardEvent) => this.onPickerGridKey(e)}>
        ${repeat(shown, (c) => c.id.toUpperCase(), (c) => {
          const current = sameId(c.id, openId);
          return html`<button type="button" class="pe-pp-card ${current ? "on" : ""}" data-pick-page=${c.id}
            aria-current=${current ? "true" : "false"} title=${current ? `Editing ${c.name}` : `Open ${c.name}`}
            @click=${() => this.openPickedPage(c.id)}>
            ${this.renderPageThumb(c.page, pages, screen, CARD_THUMB_W)}
            <span class="pe-pp-card-name">${c.name}</span>
            <span class="pe-pp-card-sub">${c.sub}</span>
            ${current ? html`<span class="pe-pp-tag">Editing</span>` : nothing}
          </button>`;
        })}
        <button type="button" class="pe-pp-card pe-pp-new" ?disabled=${makeRefusal !== undefined}
          title=${makeRefusal ?? "An empty page in the library, on no device yet"} @click=${() => void this.newPickedPage()}>
          <span class="pe-pp-plus" aria-hidden="true">${uiIcon("plus")}</span><span class="pe-pp-card-name">New page</span>
        </button>
      </div>
      ${shown.length === 0 ? html`<p class="pe-pp-none">No page's name has "${this.pickerFind.trim()}" in it.</p>` : nothing}
      <div class="pe-pp-foot">
        <button type="button" class="pe-btn pe-pp-dup" ?disabled=${makeRefusal !== undefined}
          title=${makeRefusal ?? "A copy of this page as it is now, in the library, on no device yet"}
          @click=${() => void this.duplicatePage()}>${uiIcon("duplicate")}<span>Duplicate</span></button>
        <button type="button" class="pe-link pe-pp-board" @click=${() => { this.closePicker(false); this.onBack?.(); }}>Open the Pages board</button>
      </div>
    </div>`;
  }

  /** The inspector's line under the page's cards with no tile selected:
   * how to reach a tile, or on a smart page a rule. */
  private renderNoTileCard(page: WatchPage): TemplateResult {
    const empty = !isSmartWatchPage(page) && watchPageTiles(page).length === 0;
    const text = isSmartWatchPage(page) ? "Click a tile to pick its rule."
      : isMapWatchPage(page) ? WATCH_MAP_PAGE_WORDS.stage
      : empty ? NO_TILES_TEXT
      : "Click a tile to edit it.";
    return html`<div class="pe-no-tile">
      <span class="pe-no-tile-ic" aria-hidden="true">${uiIcon("tap")}</span>
      <p>${text}</p>
      ${empty ? this.renderAddFirstTile(page) : nothing}
    </div>`;
  }

  /** Whether the page holds manually placed tiles we can edit here. */
  private editableTilePage(page: WatchPage): boolean {
    return !isSmartWatchPage(page) && !isMapWatchPage(page) && !this.editingOff(page);
  }

  /** An empty page's Add a tile in the inspector, beside the line saying
   * the page has none. */
  private renderAddFirstTile(page: WatchPage): TemplateResult {
    const off = this.busy || this.editingOff(page);
    return html`<button type="button" class="pe-btn pe-add-first" ?disabled=${off}
      title=${this.saving ? SAVING_TEXT : "Add a tile to this page"} @click=${() => this.openAddTile()}>${uiIcon("plus")}<span>Add a tile</span></button>`;
  }

  // ── sizes and pictures ─────────────────────────────────────────────────

  /** The page code's screen in points: the watch's case, else the
   * reference case; on an iPhone its pages screen's pages area. */
  private screenOf(owner: OwnerSummary | undefined): { width: number; height: number } {
    const phone = this.phoneLayoutOf(owner);
    if (phone !== undefined) return phonePagesScreen(phone);
    return (caseForScreenSize(owner?.screen_size) ?? REFERENCE_CASE).screen;
  }

  /** The grid's room each side in points, as the stage draws it
   * (`watchPreviewSideInset`): the watch's side safe area, none in an
   * iPhone's pages area, or One Look's own grid padding when the edited
   * picture draws it (`screenLookVersion`), so a drag lands where it is
   * drawn. */
  private get gridSideInset(): number {
    const phone = this.phoneLayoutOf(undefined);
    const page = this.currentPage();
    return watchPreviewSideInset({ ...(phone === undefined ? {} : { phone }), ...(page === undefined ? {} : { page }), appVersion: this.screenLookVersion(this.previewKind) });
  }

  /** The app version the preview device reported, which decides whether
   * its tiles draw One Look (`previewOneLook`). */
  private previewAppVersion(owner: OwnerSummary | undefined): string | null | undefined {
    return gateVersion(owner ?? this.ownerList.find((o) => o.owner_watch_id === this.watchId));
  }

  /**
   * The app version a picture of `screen` is drawn at, which decides its
   * look (One Look or the old one): the newest of the devices of that kind
   * that show the page (`newestAppVersion`), the devices named under the
   * picture, so a 3.1 watch picked in Preview on never draws the old look
   * over a 3.2 watch that shows the page too. With none of that kind
   * showing it, the home's first device of the kind; with none of the kind
   * at all, the Preview on device. Until the library is read, the device the
   * picture is drawn on (`pictureOwnerOf`). The screen size follows the
   * device the title names (`pictureOwnerOf`); the catalog, the behaviour
   * and the cameras stay the Preview on device's.
   */
  private screenLookVersion(screen: WatchScreen): string | null | undefined {
    const ref = this.libraryItem;
    const owners = ref === undefined ? undefined : libraryOwners(this.lib.library, ref);
    if (owners === undefined) return this.previewAppVersion(this.pictureOwnerOf(screen));
    const versionOf = (ownerId: string) => gateVersion(this.ownerList.find((o) => sameId(o.owner_watch_id, ownerId)));
    const ofKind = this.linkDevices.filter((d) => d.kind === screen);
    const showing = ofKind.filter((d) => owners.some((o) => sameId(o, d.ownerId)));
    if (showing.length > 0) return newestAppVersion(showing.map((d) => versionOf(d.ownerId)));
    const first = ofKind[0];
    return first !== undefined ? versionOf(first.ownerId) : this.previewAppVersion(undefined);
  }

  /** On an iPhone, where its pages screen lays itself out (`phone-frame.ts`),
   * in the Page look its own settings ask for (the iPhone look until they
   * are read, as the phone draws with none), its pages ending at the bar
   * its dots settings and its shown pages size; undefined on a watch. The
   * model is `owner`'s, else the one the iPhone picture is drawn for
   * (`pictureOwnerOf`). */
  private phoneLayoutOf(owner: OwnerSummary | undefined, page: WatchPage | undefined = this.currentPage()): PhonePagesLayout | undefined {
    if (!this.onPhone) return undefined;
    const shown = owner ?? this.pictureOwnerOf("iphone") ?? this.ownerList.find((o) => o.owner_watch_id === this.watchId);
    const document = this.draft?.document;
    const visible = document === undefined ? 0
      : watchPagesOf(this.contextPages(document)).filter((p) => p.isHidden !== true && p.isSystemPage !== true).length;
    const look = phonePageLookOf(this.behavior);
    return phonePagesLayout(phoneModelForScreenSize(shown?.screen_size, shown?.platform), {
      look,
      // Before a draft, the phone's own defaults.
      ...(document === undefined ? {} : { dots: phonePagesDotsOf(this.behavior, visible, look) }),
      // The iPhone look's top row takes room only for the page's name.
      ...(page === undefined ? {} : { titleRow: phoneTopRowTakesRoom(this.behavior, phonePageShowsTitle(page)) }),
    });
  }

  /** What a picture of `page` is drawn with at `scale`, the stage's own
   * states, symbols and renders. */
  private previewInput(page: WatchPage, pages: readonly WatchPage[], screen: { width: number; height: number }, scale: number): WatchPagePreviewInput {
    const phone = this.phoneLayoutOf(undefined, page);
    const homeMap = this.homeMapDoc();
    return {
      page, pages, screen, states: this.previewStates(), icons: this.icons, scale, catalog: this.pickerCatalog, templates: this.templateRenders,
      behavior: this.behavior, stateMode: this.liveStates ? "live" : "all-on", testedIds: this.testedIds(), photo: this.photoUrl, photoSize: this.photoSize, photoGlow: this.photoGlow, photoOn: this.photoOn, photoOnMask: this.photoOnMask,
      appVersion: this.screenLookVersion(this.previewKind),
      ...(phone === undefined ? {} : { phone }),
      ...(homeMap === undefined ? {} : { homeMap }),
    };
  }

  /** The home's map for the Home map tiles (`home-map/store.ts`): read once
   * the integration lists `home_map`, and again once the read is a minute
   * old; undefined until then. */
  private homeMapDoc(): HomeMapDocument | null | undefined {
    return homeMapRead(this.hass, () => this.requestUpdate())?.doc;
  }

  /** A page as one screen of the device it is drawn on, `width` CSS pixels
   * wide and as tall as the screen at that width (an iPhone's tall pages
   * area only its top, `PAGE_THUMB_MAX_RATIO`): its background and the tiles
   * that reach onto it. A smart page, which fills itself, shows its glyph
   * instead. */
  private renderPageThumb(page: WatchPage, pages: readonly WatchPage[], screen: { width: number; height: number }, width: number): TemplateResult {
    const s = width / screen.width;
    const height = Math.round(Math.min(screen.height * s, width * PAGE_THUMB_MAX_RATIO));
    const box = `width:${width}px;height:${height}px;border-radius:${Math.round(width * 0.16)}px;`;
    if (isSmartWatchPage(page)) {
      return html`<span class="pe-pic pe-pic-smart" style=${`${box}background:${watchScreenColor(page)}`} aria-hidden="true">${uiIcon("states")}</span>`;
    }
    const input = this.previewInput(page, pages, screen, s);
    if (input.phone !== undefined && isMapWatchPage(page)) {
      // A map page on an iPhone: the map is the whole picture.
      return html`<span class="pe-pic" style=${box} aria-hidden="true">${renderMapPageArt(input, screen.width, height / s, s)}</span>`;
    }
    const layout = watchPreviewLayout(page, screen, { sideInset: watchPreviewSideInset(input), topInset: watchPreviewTopInset(input) });
    // Only what reaches onto the picture: a long page costs no more than a short one.
    const shown = layout.tiles.filter((t) => (layout.topInset + t.y) * s < height);
    const back = previewScreenLayers(input, page, s, screen, this.photoUrl);
    return html`<span class="pe-pic" style=${`${box}background:${back.background}`} aria-hidden="true">
      ${back.layers}
      ${shown.map((t) => html`<span class="pe-thumb-tile"
        style=${`left:${t.x * s}px;top:${(layout.topInset + t.y) * s}px;width:${t.width * s}px;height:${t.height * s}px`}>${renderWatchTileFace(t.tile, { width: t.width, height: t.height }, input, layout.unit)}</span>`)}
    </span>`;
  }

  /** A tile's face in a 44 by 30 box, at the largest scale that fits,
   * centred, in its own shape rather than on a black well. */
  private renderTileThumb(
    page: WatchPage,
    tile: WatchPageTile,
    pages: readonly WatchPage[],
    screen: { width: number; height: number },
    placed: PlacedWatchTile | undefined,
    unit: number,
  ): TemplateResult {
    const box = `width:${THUMB_W}px;height:${TILE_THUMB_H}px`;
    if (placed === undefined || placed.width <= 0 || placed.height <= 0) {
      return html`<span class="thumb pe-thumb pe-tile-thumb empty" style=${`${box};background:${watchScreenColor(page)}`} aria-hidden="true"></span>`;
    }
    const s = Math.min(THUMB_W / placed.width, TILE_THUMB_H / placed.height);
    const w = placed.width * s;
    const h = placed.height * s;
    const input = this.previewInput(page, pages, screen, s);
    return html`<span class="thumb pe-thumb pe-tile-thumb" style=${box} aria-hidden="true">
      <span class="pe-thumb-tile" style=${`left:${(THUMB_W - w) / 2}px;top:${(TILE_THUMB_H - h) / 2}px;width:${w}px;height:${h}px`}>${renderWatchTileFace(tile, { width: placed.width, height: placed.height }, input, unit)}</span>
    </span>`;
  }

  /**
   * The settings column's width, as `--pe-insp-col` on the layout: the
   * width last dragged, else `PAGE_INSPECTOR_WIDTH`, either held between the
   * inspector's least and the stage's least. A stacked editor has one
   * column and no width.
   */
  private inspectorColumnStyle(): string {
    if (this.stacked) return "";
    if (this.splitLook) {
      const { min, max } = this.wideInspectorLimits;
      const width = Math.min(max, Math.max(min, this.wideInspectorWidth ?? Math.round(this.hostWidth * 0.5)));
      // Grow the controls on 4K displays while keeping both columns usable.
      const scale = Math.min(1.36, Math.max(1, width / 1200));
      return `--pe-insp-col:${width}px;--pe-inspector-scale:${scale}`;
    }
    if (this.roomyLook) {
      const { min, max } = this.roomyInspectorLimits;
      // Half at a laptop's width, a little more where both devices still
      // draw large beside it.
      const share = 0.5 + 0.06 * Math.min(1, Math.max(0, (this.hostWidth - PE_ROOMY_WIDTH) / 420));
      return `--pe-insp-col:${Math.min(max, Math.max(min, this.roomyInspectorWidth ?? Math.round(this.hostWidth * share)))}px`;
    }
    const most = `calc(100% - ${PAGE_STAGE_MIN + 8}px)`;
    const dragged = this.inspectorWidth;
    if (dragged !== undefined) return `--pe-insp-col:clamp(${PAGE_INSPECTOR_MIN}px, ${Math.min(dragged, PAGE_INSPECTOR_MAX)}px, ${most})`;
    // One side card's width (Jesse's pick A, 2026-12-17): the previews take
    // the rest, so both devices draw large side by side.
    return `--pe-insp-col:clamp(${PAGE_INSPECTOR_MIN}px, ${PAGE_INSPECTOR_WIDTH}px, ${most})`;
  }

  /** The gap between two devices side by side, as `--pe-duo-gap`: the 28px
   * `stageDrawing` counts, and up to 64px more of the width the fitted
   * stage has left. Empty until the stage is measured. */
  private duoGapStyle(): string {
    const spare = this.stageFit.spareWidth(this.stageScale);
    return spare === undefined ? "" : `;--pe-duo-gap:${Math.round(DUO_GAP + Math.min(64, Math.max(0, spare)))}px`;
  }

  /** The gutter between the stage and the settings: dragged, it sets the
   * settings column's width (the stage refits to what is left); a double
   * click goes back to the default width. Hidden on a stacked editor. */
  private renderGutter(): TemplateResult {
    return html`<div class="gutter right pe-gutter" role="separator" aria-orientation="vertical"
      aria-label="Resize the settings column" title="Drag to resize. Double-click to reset."
      @pointerdown=${(e: PointerEvent) => {
        const bar = e.currentTarget as HTMLElement;
        const layout = bar.parentElement;
        const column = bar.nextElementSibling;
        if (layout === null || !(column instanceof HTMLElement)) return;
        const wide = this.splitLook;
        const roomy = this.roomyLook;
        // Start from the width on screen.
        beginColumnDrag(e, {
          side: "right",
          base: column.getBoundingClientRect().width,
          limits: wide ? this.wideInspectorLimits : roomy ? this.roomyInspectorLimits
            : { min: PAGE_INSPECTOR_MIN, max: Math.max(PAGE_INSPECTOR_MIN, Math.min(PAGE_INSPECTOR_MAX, layout.clientWidth - 8 - PAGE_STAGE_MIN)) },
          onWidth: (w) => {
            if (wide) this.wideInspectorWidth = w;
            else if (roomy) this.roomyInspectorWidth = w;
            else this.inspectorWidth = w;
          },
          onEnd: () => wide ? savePageInspectorWidth(this.wideInspectorWidth, undefined, PAGE_WIDE_WIDTH_KEY)
            : roomy ? savePageInspectorWidth(this.roomyInspectorWidth, undefined, PE_ROOMY_WIDTH_KEY)
            : savePageInspectorWidth(this.inspectorWidth),
        });
      }}
      @dblclick=${() => {
        if (this.splitLook) {
          this.wideInspectorWidth = undefined;
          savePageInspectorWidth(undefined, undefined, PAGE_WIDE_WIDTH_KEY);
        } else if (this.roomyLook) {
          this.roomyInspectorWidth = undefined;
          savePageInspectorWidth(undefined, undefined, PE_ROOMY_WIDTH_KEY);
        } else {
          this.inspectorWidth = undefined;
          savePageInspectorWidth(undefined);
        }
      }}></div>`;
  }

  // ── the stage ──────────────────────────────────────────────────────────

  /** The stage's scale now: as stepped, else the fit, which fills the
   * stage (`stageDrawing`). */
  private get stageScale(): number {
    return this.zoom ?? this.stageFit.fit(stageFitZoom(this.narrow || this.stacked));
  }

  /** A zoom step, or undefined for Fit. Kept while the editor is open only. */
  private setZoom(scale: number | undefined): void {
    this.zoom = scale;
    this.cancelGestures();
  }

  /**
   * The device a picture of `kind` is drawn for, the one its title names
   * (`pictureOwnerId`): the first device of that kind that shows the page,
   * else the home's first of the kind, else, as before the library is read,
   * `stageOwnerOf`. Its screen size sizes every picture of the page, the
   * stage's both, the page picker's thumbnails and the inspector's tile
   * pictures, so a page Chen's 42 mm watch is picked to preview but only
   * Jesse's Ultra shows is drawn at the Ultra's size. The things that are
   * not a picture (the catalog, the behaviour, the live states, the smart
   * rule pick, the picks) stay the Preview on device's.
   */
  private pictureOwnerOf(kind: PreviewKind): OwnerSummary | undefined {
    const ref = this.libraryItem;
    const showing = ref === undefined ? undefined : libraryOwners(this.lib.library, ref);
    const id = pictureOwnerId(this.linkDevices, kind, showing);
    const found = id === undefined ? undefined
      : this.watches.find((w) => sameId(w.owner_watch_id, id)) ?? this.ownerList.find((o) => sameId(o.owner_watch_id, id));
    return found ?? this.stageOwnerOf(kind);
  }

  /** The device of `kind` the stage worked from before the pictures took
   * their own (`pictureOwnerOf`), and still does until the library is read:
   * the preview device for the edited kind, else (Side by side's other
   * preview) the first device of that kind that has the page, else the
   * home's first of the kind. */
  private stageOwnerOf(kind: PreviewKind): OwnerSummary | undefined {
    if (kind === this.previewKind) return this.watches.find((w) => w.owner_watch_id === this.watchId);
    const ref = this.libraryItem;
    const id = previewOwner(this.watches, kind, [ref?.from, ...(ref === undefined ? [] : libraryOwners(this.lib.library, ref) ?? [])]);
    return this.watches.find((w) => w.owner_watch_id === id);
  }

  /**
   * How big the stage's drawing is at zoom 1, for Fit to fill the stage's
   * width and height with it (`stageFillZoom`): the watch's case, or the
   * iPhone's whole phone at its half zoom, and with Side by side both, one
   * beside the other. Each frame grows evenly with the zoom (its bezel, rim
   * and crown are shares of the screen's width, `watch-frame.ts` and
   * `phone-frame.ts`). A page that runs on below the screen draws the device
   * taller, and that scrolls in the device's frame, so only one screen of it
   * is fitted. Each device reserves a fixed caption height. A watch is
   * drawn at most at 300% of its points, an iPhone alone at 300% of its own.
   * Undefined on a stacked editor, whose stage grows with what it holds:
   * there Fit takes the width alone, as before.
   */
  private stageDrawing(): StageFillDrawing | undefined {
    if (this.stacked) return undefined;
    const page = this.currentPage();
    if (page === undefined) return undefined;
    const kinds: PreviewKind[] = this.shownScreens(page);
    let width = 0;
    let height = 0;
    // Each frame stands a few pixels past its side of the pair, so two
    // side by side keep 16px more, or a stage held by its width scrolls.
    let fixedWidth = 16 + (kinds.length - 1) * (DUO_GAP + 16);
    for (const kind of kinds) {
      const owner = this.pictureOwnerOf(kind);
      if (kind === "iphone") {
        const model = phoneModelForScreenSize(owner?.screen_size, owner?.platform);
        const grow = 1 + 2 * (PHONE_BEZEL_RATIO + PHONE_RIM_RATIO);
        width += model.screen.width * grow * PHONE_STAGE_ZOOM;
        height = Math.max(height, model.screen.height * grow * PHONE_STAGE_ZOOM);
        fixedWidth += 6;
      } else {
        const screen = (caseForScreenSize(owner?.screen_size) ?? REFERENCE_CASE).screen;
        width += screen.width * (1 + 2 * (WATCH_BEZEL_RATIO + WATCH_RIM_RATIO) + WATCH_CROWN_RATIO);
        height = Math.max(height, screen.height + screen.width * 2 * (WATCH_BEZEL_RATIO + WATCH_RIM_RATIO + WATCH_BAND_RATIO));
      }
      // The Screen 1 mark on the device's outer side (one device alone keeps
      // the same room on its other side, so it stays centered).
      fixedWidth += kinds.length === 1 ? SCREEN_END_ROOM * 2 : SCREEN_END_ROOM;
    }
    const fixedHeight = STAGE_LINES_ROOM;
    const max = kinds.includes("watch") ? STAGE_FILL_MAX : STAGE_FILL_MAX / PHONE_STAGE_ZOOM;
    return { width, height, fixedWidth, fixedHeight, max };
  }

  /**
   * Each device's Screen 1 mark, level with where its screen ends, read off
   * the picture's fold (`renderWatchScreenFold`), which the stage keeps but
   * does not show. The mark stands outside the frame, past what the screen
   * clips. Hidden on a page that fits one screen, which has no fold.
   */
  private placeScreenEnds(): void {
    for (const device of this.renderRoot?.querySelectorAll?.<HTMLElement>(".pe-device") ?? []) {
      const mark = device.querySelector<HTMLElement>(":scope > .pe-screen-end");
      if (mark === null) continue;
      const fold = device.querySelector<HTMLElement>(".wp-fold");
      mark.hidden = fold === null;
      if (fold !== null) mark.style.top = `${Math.round(fold.getBoundingClientRect().top - device.getBoundingClientRect().top)}px`;
    }
  }

  /** The Live preview switch: Home Assistant's real states, or every tile
   * drawn on. A state tried in the Live strip shows either way. */
  private setLive(on: boolean): void {
    this.liveStates = on;
    saveStageLive(on);
  }

  /** Home Assistant's states as the previews draw them: the real ones, with
   * each test state from the Live strip standing in for its entity's, and the
   * state chip under the pointer over those. The tile settings read
   * `this.hass` itself, never this. */
  private previewStates(): Record<string, HassEntityState> | undefined {
    const states = this.hass?.states;
    const hover = this.hoverState;
    if (this.testStates.size === 0 && hover === undefined) return states;
    const out: Record<string, HassEntityState> = { ...states };
    const tried: [string, string][] = [...this.testStates];
    if (hover !== undefined) tried.push([hover.entityId, hover.state]);
    for (const [id, value] of tried) {
      const entity = states?.[id];
      out[id] = entity !== undefined
        ? { ...entity, state: value }
        : { entity_id: id, state: value, attributes: {}, last_changed: "", last_updated: "" };
    }
    return out;
  }

  /** The entities `previewStates` draws in a tried state (pinned or under
   * the pointer), which the all-on picture leaves as tried. */
  private testedIds(): ReadonlySet<string> | undefined {
    const hover = this.hoverState?.entityId;
    if (this.testStates.size === 0 && hover === undefined) return undefined;
    const ids = new Set(this.testStates.keys());
    if (hover !== undefined) ids.add(hover);
    return ids;
  }

  /** Try a state for one entity in the previews, or go back to its live
   * state with undefined or an empty value. It shows whether Live preview is
   * on or off. With Live preview on, the live state itself is no test; off,
   * the tile would draw lit without it, so it stays. */
  private setTestValue(id: string, raw: string | undefined): void {
    const v = raw?.trim() ?? "";
    const next = new Map(this.testStates);
    if (v === "" || (this.liveStates && v === this.hass?.states?.[id]?.state)) next.delete(id);
    else next.set(id, v);
    this.testStates = next;
  }

  private commitTestValue(id: string, raw: string): void {
    this.editingValue = undefined;
    this.setTestValue(id, raw);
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
  private renderStage(
    page: WatchPage,
    pages: readonly WatchPage[],
    owner: OwnerSummary | undefined,
    tile: WatchPageTile | undefined,
  ): { canvas: TemplateResult; settings: TemplateResult[] } {
    // An iPhone is drawn as an iPhone, its page laid out in the pages screen's
    // pages area (`phone-frame.ts`), at half the watch's zoom so the taller
    // phone fits the same stage.
    const phoneLayout = this.phoneLayoutOf(owner, page);
    const phone = phoneLayout !== undefined;
    const screen = phoneLayout === undefined ? (caseForScreenSize(owner?.screen_size) ?? REFERENCE_CASE).screen : phonePagesScreen(phoneLayout);
    const smart = isSmartWatchPage(page);
    // A map page is drawn, never edited, on the stage: its one tile moves
    // nowhere and is changed in the page's Map card.
    const map = !smart && isMapWatchPage(page);
    const tiles = watchPageTiles(page).length;
    const config = readSmartConfig(page);
    const states = this.previewStates();
    const headers = !smart && !map && watchPageHasHeader(page);
    const asOnWatch = headers && this.asOnWatch;
    const scale = phone ? this.stageScale * PHONE_STAGE_ZOOM : this.stageScale;
    const input: WatchPagePreviewInput = {
      page, pages, screen, states, icons: this.icons, scale, catalog: this.pickerCatalog, templates: this.templateRenders,
      // The watch's own settings, for its page dots and its page title mode.
      behavior: this.behavior,
      // The look of the newest device of the kind that shows the page.
      appVersion: this.screenLookVersion(this.previewKind),
      ...(phoneLayout === undefined ? {} : { phone: phoneLayout }),
      // Live off: every tile lit, as the page looks in use, but for a state
      // being tried in the Live strip. A smart page is always live.
      stateMode: this.liveStates ? "live" : "all-on",
      testedIds: this.testedIds(),
      // The tiles' icon photos (the page's own photo is drawn apart, below).
      photo: this.photoUrl,
      photoSize: this.photoSize,
      photoGlow: this.photoGlow,
      photoOn: this.photoOn,
      photoOnMask: this.photoOnMask,
    };
    // The home's map, for its Home map tiles.
    const homeMap = this.homeMapDoc();
    if (homeMap !== undefined) input.homeMap = homeMap;
    // An iPhone page's camera tiles play live when the Live video card's
    // switch says so (off by default, kept in this browser).
    const hass = this.hass;
    if (phoneLayout !== undefined && hass !== undefined && watchEditorLiveCameras()) {
      const rows = watchCameraRows(hass, () => this.requestUpdate());
      input.liveCameras = { hass, entityFor: (id) => watchCameraLiveEntity(rows, id) };
    }
    if (config !== undefined) {
      // The selected rule's tiles draw full, the rest faint; a click on a
      // tile selects its rule.
      input.smart = {
        rule: smartSelectedRuleIndex(config, this.selectedSmartRuleId),
        pick: (index: number) => {
          const id = config.rules[index]?.id;
          if (id !== undefined && id !== "") this.selectedSmartRuleId = id;
        },
      };
    }
    // Set again by the selected tile, if the edit screen draws one Free.
    this.layoutArrange = undefined;
    const kind: WatchScreen = phone ? "iphone" : "watch";
    const scrolls = !smart && (asOnWatch || map ? watchPagePreviewScrolls(page, screen, phone) : this.editStage(page, input, kind).scrolls);
    const empty = !smart && !map && !asOnWatch && tiles === 0;
    // Watch view and an empty page are statuses, said whatever Help says;
    // how to use the stage and where the screen ends are help, said only
    // while Help is on (the inspector's switch, `helpOn`).
    const status = smart ? undefined
      : map ? WATCH_MAP_PAGE_WORDS.stage
      : asOnWatch ? `Shown as the ${phone ? this.phoneWord : "watch"} draws it: headers close up the rows below them. Turn off ${this.viewName} to edit.`
      : empty ? NO_TILES_TEXT
      : undefined;
    const help = !this.helpOn || smart || map || asOnWatch || empty ? undefined
      : "Click a tile to change it, Shift or Cmd-click to pick several. Drag a tile to move it, or onto another tile to swap the two; drag an edge or the corner of the selected tile to resize it. Arrow keys move the selected tile, Tab picks the next one. Hidden tiles and spacers show with a dashed edge.";
    const fold = scrolls && this.helpOn;
    const settings: TemplateResult[] = [];
    const canvas = html`<div class="card canvas-card lit pe-canvas" aria-label="Page">
      <div class="stage-area pe-stage-area">
        <div class="pe-stage-top">${this.renderTryPill()}${this.renderCoach(page)}</div>
        ${status !== undefined || help !== undefined || fold ? html`<div class="under pe-under">
          ${status !== undefined ? html`<span class="tail">${status}</span>` : nothing}
          ${help !== undefined ? html`<span class="tail pe-hint">${help}</span>` : nothing}
          ${fold ? html`<span class="tail pe-fold-text">${phone ? stagePhoneEndText(this.phoneWord) : STAGE_WATCH_END_TEXT}</span>` : nothing}
        </div>` : nothing}
        <div class="pe-stage-body">
          ${this.renderLibraryStage(page, pages, input, kind, (at, on) => smart || map || asOnWatch ? renderWatchPagePreview(at) : this.renderEditScreen(page, at, on), settings)}
        </div>
        ${this.screenToast === undefined ? nothing : html`<div class="pe-screen-toast" role="status">
          <span>${this.screenToast}</span>
          <button type="button" class="pe-screen-toast-x" aria-label="Close" title="Close" @click=${() => { this.screenToast = undefined; }}>${uiIcon("close")}</button>
        </div>`}
        <div class="pe-dock-area">
          ${this.renderStageTools(headers, smart, phone, this.renderLiveStrip(page, tile))}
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
  private renderTryPill(): TemplateResult | typeof nothing {
    const label = watchTryLabel(this.uiState, this.draft?.document) ?? watchPageTryLabel(this.uiState, this.draft?.document, this.selectedPageId);
    return label === undefined ? nothing : html`<div class="pe-try-pill" role="status">${uiIcon("show")}<span>Previewing ${label} · click to keep</span></div>`;
  }

  /** The note over the stage for someone new to it: a tile is clicked to
   * edit it. Gone for good after the first click on a tile, or its Close. */
  private renderCoach(page: WatchPage): TemplateResult | typeof nothing {
    if (this.coachDone || !this.editableTilePage(page) || watchPageTiles(page).length === 0 || this.asOnWatch) return nothing;
    if (watchTryLabel(this.uiState, this.draft?.document) !== undefined || watchPageTryLabel(this.uiState, this.draft?.document, this.selectedPageId) !== undefined) return nothing;
    return html`<div class="pe-coach" role="note">
      <span class="pe-coach-ic" aria-hidden="true">${uiIcon("tap")}</span>
      <span>${this.stacked ? "Tap a tile to edit it." : "Click a tile to edit it. Drag it to move it."}</span>
      <button type="button" class="pe-coach-x" aria-label="Close" title="Close" @click=${() => this.endCoach()}>${uiIcon("close")}</button>
    </div>`;
  }

  /** Preview on, last in the stage's dock beside Live preview
   * (`renderPreviewSeg`): a click on the other kind of Both edits there. */
  private renderPreviewOn(): TemplateResult {
    return renderPreviewSeg({
      kind: this.previewKind,
      duo: this.sideBySide,
      phones: this.phones,
      onPick: (k) => this.pickPreview(k),
      onBoth: () => { this.sideBySide = true; },
    });
  }

  /** The names of the devices of `kind` that have the library page. */
  private libraryNamesOf(kind: PreviewKind): string[] {
    const ref = this.libraryItem;
    if (ref === undefined) return [];
    const owners = libraryOwners(this.lib.library, ref) ?? [];
    return this.linkDevices.filter((d) => d.kind === kind && owners.some((o) => sameId(o, d.ownerId))).map((d) => d.name);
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
  private renderLibraryStage(
    page: WatchPage,
    pages: readonly WatchPage[],
    input: WatchPagePreviewInput,
    edited: WatchScreen,
    draw: (input: WatchPagePreviewInput, screen: WatchScreen) => TemplateResult,
    settings: TemplateResult[],
  ): TemplateResult {
    const shown = this.shownScreens(page);
    // A kind no device of which shows the page; one Preview on hides is not.
    const missing = this.lib.library === undefined || this.libraryItem === undefined ? []
      : WATCH_SCREENS.filter((k) => !shown.includes(k) && this.screenNames(k).length === 0);
    const side = (k: WatchScreen, last: boolean) => {
      // A picture that is no edit screen (Watch view, a smart or a map page)
      // draws the tile being tried in the inspector too.
      const at = k === edited ? input : this.companionInput(this.withTriedTiles(page), pages, input, k);
      const w = at.screen.width * (at.scale ?? 1);
      const parts = k === "watch" ? `--pe-band:${Math.round(w * WATCH_BAND_RATIO)}px;--pe-crown:${Math.round(w * WATCH_CROWN_RATIO)}px` : nothing;
      settings.push(this.renderScreenSettings(page, at, k, shown.length > 1));
      return html`<div class="lib-duo-side ${k}" data-screen-side=${k}>
        <div class="pe-frame" data-frame=${k} @scroll=${this.onFrameScroll}>
          <div class="pe-device ${k}" style=${parts} @click=${(e: MouseEvent) => this.onDeviceClick(e, k)}>
            ${draw(at, k)}
            <span class="pe-screen-end" hidden title=${k === "watch" ? STAGE_WATCH_END_TEXT : stagePhoneEndText(this.phoneWord)}><i></i><b>Screen 1</b></span>
          </div>
        </div>
        <button type="button" class="device-caption" title=${this.screenNames(k).join(", ")}
          aria-label=${`Layout for ${screenWord(k, this.phonePlatform)}`} @click=${() => this.openLayout(k)}>
          ${uiIcon(k === "watch" ? "watch" : "phone")}${k === "watch" ? "Watch" : this.phoneWord}${uiIcon("sliders")}
        </button>
        ${last ? missing.map((m) => this.renderAddKindLink(m)) : nothing}
      </div>`;
    };
    const mode = this.stacked ? "" : this.wholePage ? "pe-whole" : "pe-framed";
    return html`<div class="lib-duo ${mode}">${shown.map((k, i) => side(k, i === shown.length - 1))}</div>`;
  }

  private async openLayout(screen: WatchScreen): Promise<void> {
    // The device's order, Fit to screen and tile gap are under More in the
    // page bar; the tile picked stays picked.
    this.addTileOpen = false;
    this.editScreen = screen;
    this.pageTray = "more";
    await this.updateComplete;
    const tray = this.renderRoot?.querySelector<HTMLElement>(".pb-tray[data-tray=more]");
    tray?.querySelector(`[data-layout-screen="${screen}"]`)?.scrollIntoView({ block: "nearest" });
    this.renderRoot?.querySelector<HTMLElement>("button.pb-btn[data-tray=more]")?.focus({ preventScroll: true });
  }

  private renderWholeButton(): TemplateResult {
    const whole = this.wholePage;
    return html`<button type="button" class="pe-whole-btn" aria-pressed=${whole ? "true" : "false"}
      title=${whole ? "Draw each preview in its frame again, its page scrolling inside" : "Draw each preview at its page's full height, and scroll the stage"}
      @click=${() => this.setWholePage(!whole)}><span>Full page</span></button>`;
  }

  /** Full page on or off, for both pictures, kept for the next visit.
   * The selected tile is brought back into view, in its frame or the stage. */
  private setWholePage(on: boolean): void {
    this.wholePage = on;
    saveStageWhole(on);
    this.cancelGestures();
    if (this.selectedTileId !== undefined) this.revealTile = true;
  }

  /** A picture's frame scrolled: its fade follows at once, with no draw. */
  private onFrameScroll = (e: Event): void => {
    const frame = e.currentTarget;
    if (frame instanceof HTMLElement) this.markFrame(frame);
  };

  /** Fade the foot of each scrollable preview while more remains below. */
  private markFrames(): void {
    // Another page opens at its top, not where the last one was scrolled to.
    const page = this.currentPage();
    const id = page === undefined ? undefined : watchPageId(page);
    const turned = id !== this.framedPageId;
    this.framedPageId = id;
    for (const frame of this.renderRoot?.querySelectorAll?.<HTMLElement>(".pe-frame") ?? []) {
      if (turned) frame.scrollTop = 0;
      this.markFrame(frame);
    }
  }

  private markFrame(frame: HTMLElement): void {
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
  private onDeviceClick(e: MouseEvent, on: WatchScreen): void {
    this.editScreen = on;
    const inScreen = (e.target as Element | null)?.closest?.(".pe-screen") ?? null;
    if (inScreen !== null) return;
    this.selectTile(undefined);
    this.renderRoot.querySelector<HTMLElement>(`.pe-screen[data-screen="${on}"]`)?.focus({ preventScroll: true });
  }

  /** Layout shares each preview's input for fit, spacing, order and hidden tiles. */
  private renderScreenSettings(page: WatchPage, input: WatchPagePreviewInput, screen: WatchScreen, both: boolean): TemplateResult {
    const title = screenTitleText(screen, this.screenNames(screen), this.phonePlatform);
    // Said while the other kind is drawn too, or shows the page somewhere;
    // a map page's line, how this kind draws it, always.
    const sameInView = both && !isMapWatchPage(page) && watchScreensAlike(page);
    const status = !sameInView && (both || isMapWatchPage(page) || this.screenNames(otherWatchScreen(screen)).length > 0) ? screenStatus(page, screen, this.phonePlatform) : undefined;
    // One button for the two pictures: "Use the iPhone's order" sits under
    // the picture last pressed or dragged on (`clickedScreen`, the watch's
    // until then); the other says "Arranged differently" alone.
    const useWords = screen === this.clickedScreen ? status?.useOther : undefined;
    const chips = screenOffChips(page, screen, this.phonePlatform);
    const off = this.busy || this.editingOff(page);
    const pageId = watchPageId(page);
    const putOn = (tileId: string) => {
      const document = this.draft?.document;
      if (document === undefined || off) return;
      if (this.edit(setTileOnScreen(document, pageId, tileId, screen, true))) {
        this.editScreen = screen;
        this.selectTile(tileId);
        this.revealTile = true;
      }
    };
    const useOther = () => {
      const document = this.draft?.document;
      if (document !== undefined && !off) this.edit(useOtherScreensOrder(document, pageId, screen));
    };
    // The device's options on one centred line that wraps where it must:
    // its order, Fit to screen and, on the iPhone, Tile gap.
    const fit = this.renderFitSwitch(page, input, screen);
    const gap = this.renderTileGapChoice(page, screen);
    const options = status !== undefined || fit !== nothing || gap !== nothing;
    return html`<div class="pe-screen-lines" data-layout-screen=${screen}>
      <span class="lib-duo-l pe-screen-title" title=${title}>${uiIcon(screen === "watch" ? "watch" : "phone")}${title}</span>
      ${options ? html`<div class="pe-dopts">
        ${status === undefined ? nothing : html`<span class="pe-screen-status">${status.text}${useWords === undefined ? nothing : html` · <button type="button" class="link pe-screen-use" ?disabled=${off}
          title=${`Arrange the ${screenWord(screen, this.phonePlatform)} in the ${screenWord(otherWatchScreen(screen), this.phonePlatform)}'s order. Undo takes it back.`} @click=${useOther}>${useWords}</button>`}</span>`}
        ${fit}
        ${gap}
      </div>` : nothing}
      ${chips.length === 0 ? nothing : html`<div class="pe-screen-off" role="group" aria-label=${screenOffLead(screen, this.phonePlatform)}>
        <span class="pe-screen-off-l">${screenOffLead(screen, this.phonePlatform)}:</span>
        ${chips.map((c) => {
          const name = watchPreviewTileLabel(c.tile, input) || tileKindLabel(tileKind(tileEntityId(c.tile)));
          return c.canPutOn
            ? html`<button type="button" class="pe-off-chip" ?disabled=${off} data-off-tile=${c.id} title=${`Put ${name} on the ${screenWord(screen, this.phonePlatform)}`}
              @click=${() => putOn(c.id)}>${name}</button>`
            : html`<span class="pe-off-chip grey" data-off-tile=${c.id} title=${`The ${screenWord(screen, this.phonePlatform)} cannot draw this kind of tile`}>${name}<em>${c.tag}</em></span>`;
        })}
      </div>`}
    </div>`;
  }

  /** "+ Add an iPhone" (or "+ Add a watch") where a kind shows no picture
   * because no device of it shows the page: it opens the bar's "+ Add to a
   * device", where the device is ticked. Nothing in a home with no device of
   * that kind. */
  private renderAddKindLink(screen: WatchScreen): TemplateResult | typeof nothing {
    if (!this.linkDevices.some((d) => d.kind === screen)) return nothing;
    const words = screen === "watch" ? "+ Add a watch" : this.linkDevices.some((d) => d.kind === "iphone" && d.platform !== "android") ? "+ Add an iPhone" : "+ Add a phone";
    return html`<button type="button" class="link pe-add-kind" data-add-kind=${screen} title="Show this page on another device"
      @click=${() => this.openAddDevice()}>${words}</button>`;
  }

  /**
   * Folds the bar's device chips into the pill when they push the page's
   * name short or run into the bar's right side, and unfolds them once the
   * room they took is free again. The 24px between the two keeps a width
   * near the edge from flipping back and forth.
   */
  private fitBarDevices(): void {
    const bar = (this.barHost ?? this.renderRoot).querySelector<HTMLElement>(".pe-bar");
    const right = bar?.querySelector<HTMLElement>(".pe-bar-right");
    if (bar == null || right == null) return;
    // A phone's one row has no room for the chips.
    if (bar.classList.contains("pe-compact")) {
      if (!this.barFold) this.barFold = true;
      return;
    }
    const edge = right.getBoundingClientRect().left;
    if (!this.barFold) {
      const on = bar.querySelector<HTMLElement>(".pe-bar-on.pe-bar-inline");
      if (on === null) return;
      const name = bar.querySelector<HTMLInputElement>(".pe-name-in");
      const cut = name === null ? 0 : Math.max(0, name.scrollWidth - name.clientWidth);
      const clipped = on.scrollWidth - on.clientWidth;
      const free = edge - on.getBoundingClientRect().right;
      if (cut > 1 || clipped > 1 || free < 8) {
        this.barInlineNeed = on.scrollWidth + cut;
        this.barFold = true;
      }
      return;
    }
    const pill = bar.querySelector<HTMLElement>(".pe-bar-devs-w");
    if (pill === null || this.barDevicesOpen || this.untickAsk !== undefined) return;
    const box = pill.getBoundingClientRect();
    if (edge - box.right + box.width >= this.barInlineNeed + 24) this.barFold = false;
  }

  /** Open the bar's "+ Add to a device" popover. */
  private openAddDevice(): void {
    if (this.barFold && !this.barDevicesOpen) {
      this.barDevicesOpen = true;
      void this.updateComplete.then(() => this.openAddDevice());
      return;
    }
    const fold = this.renderRoot.querySelector<HTMLDetailsElement>(".pe-bar-on details.lt-fold");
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
  private withTriedTiles(page: WatchPage): WatchPage {
    const items = Array.isArray(page.items) ? page.items : [];
    let tried = false;
    const drawn = items.map((item) => {
      const id = (item as WatchPageTile | null)?.id;
      const swap = typeof id === "string" ? watchTriedTile(this.uiState, id, this.draft?.document) : undefined;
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
  private companionInput(page: WatchPage, pages: readonly WatchPage[], input: WatchPagePreviewInput, kind: PreviewKind): WatchPagePreviewInput {
    const owner = this.pictureOwnerOf(kind);
    // The edited stage's own: its phone frame, its live cameras and its
    // smart rule pick.
    const rest: WatchPagePreviewInput = { ...input };
    delete rest.phone;
    delete rest.liveCameras;
    delete rest.smart;
    // The look of the newest device of its kind that shows the page.
    rest.appVersion = this.screenLookVersion(kind);
    if (kind === "iphone") {
      const phone = phonePagesLayout(phoneModelForScreenSize(owner?.screen_size, owner?.platform), { look: phonePageLookOf(undefined), titleRow: phoneTopRowTakesRoom(undefined, phonePageShowsTitle(page)) });
      return { ...rest, page, pages, behavior: undefined, phone, screen: phonePagesScreen(phone), scale: this.stageScale * PHONE_STAGE_ZOOM };
    }
    const screen = (caseForScreenSize(owner?.screen_size) ?? REFERENCE_CASE).screen;
    return { ...rest, page, pages, behavior: undefined, screen, scale: this.stageScale };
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
  private renderStageTools(headers: boolean, smart: boolean, phone = false, states: TemplateResult | typeof nothing = nothing): TemplateResult {
    const sep = html`<span class="tb-sep" aria-hidden="true"></span>`;
    const scale = this.stageScale;
    const fitting = this.zoom === undefined;
    const fit = this.stageFit.fit(stageFitZoom(this.narrow || this.stacked));
    // The percent is of the device's own points: an iPhone is drawn at
    // `PHONE_STAGE_ZOOM` of the watch's zoom.
    const shownAs = (zoom: number): string => stageZoomLabel(phone ? zoom * PHONE_STAGE_ZOOM : zoom);
    const device = phone ? this.phoneWord : "watch";
    return html`<div class="stage-tools pe-dock pe-fbar" role="toolbar" aria-label="Stage tools">
      ${states === nothing ? nothing : html`${states}${sep}`}
      <span class="tb-zoom" role="group" aria-label="Zoom">
        <button class="tb icon pe-zoom-out" ?disabled=${scale <= stageZoomOut(scale, PAGE_ZOOM_STEPS)} aria-label="Zoom out" title="Zoom out"
          @click=${() => this.setZoom(stageZoomOut(scale, PAGE_ZOOM_STEPS))}>−</button>
        <span class="pe-zoom-pct" role="status" title=${`The ${device} at ${shownAs(scale)} of its own points`}>${shownAs(scale)}</span>
        <button class="tb icon pe-zoom-in" ?disabled=${scale >= stageZoomIn(scale, PAGE_ZOOM_STEPS)} aria-label="Zoom in" title="Zoom in"
          @click=${() => this.setZoom(stageZoomIn(scale, PAGE_ZOOM_STEPS))}>+</button>
        <button class="tb pe-fit ${fitting ? "lit" : ""}" aria-pressed=${fitting ? "true" : "false"}
          title=${fitting ? `Fitting the ${device} to the stage (${shownAs(fit)})` : `Fit the ${device} to the stage again (${shownAs(fit)})`}
          @click=${() => this.setZoom(undefined)}>Fit</button>
      </span>
      ${headers ? html`${sep}<button class="tb pe-watch-view ${this.asOnWatch ? "lit" : ""}" aria-pressed=${this.asOnWatch ? "true" : "false"}
          title=${`Headers pull the rows below them up on the ${deviceWord(this.linkKind, this.phonePlatform)}. Editing is off while this is on.`}
          @click=${() => { this.asOnWatch = !this.asOnWatch; this.cancelGestures(); }}><span class="word keep">${this.viewName}</span></button>` : nothing}
      ${smart ? nothing : html`${sep}<label class="pe-switch pe-live pe-tip"
          data-tip=${this.liveStates
            ? "Live preview: on. The tiles are drawn with Home Assistant's real states. Turn it off to draw every tile on."
            : "Live preview: off. Every tile is drawn on, as the page looks with everything active. Turn it on to draw the tiles with Home Assistant's real states."}>
          <input type="checkbox" role="switch" .checked=${live(this.liveStates)}
            @change=${(e: Event) => this.setLive((e.target as HTMLInputElement).checked)} />
          <span class="word keep">Live preview</span>
        </label>`}
      ${this.stacked ? nothing : html`${sep}${this.renderWholeButton()}`}
      ${sep}${this.renderPreviewOn()}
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
  private renderLiveStrip(page: WatchPage, tile: WatchPageTile | undefined): TemplateResult | typeof nothing {
    if (tile === undefined || this.multiPicked) return nothing;
    const entityId = tileEntityId(tile);
    if (entityId === "" || isVirtualTileKind(tileKind(entityId))) return nothing;
    const real = this.hass?.states?.[entityId];
    const states = this.previewStates();
    const entity = states?.[entityId];
    const color = watchKindColor(entityId, watchAddThemeOf(page)) ?? SECTION_COLOR.content;
    const symbol = watchTileSymbol(tile, entity);
    const glyph = symbol === undefined ? undefined : this.memoIcons().render(symbol, 13, color);
    const label = watchPreviewTileLabel(tile, { states, pages: this.draft === undefined ? [] : watchPagesOf(this.draft.document), catalog: this.pickerCatalog })
      || tileKindLabel(tileKind(entityId));
    const unit = typeof real?.attributes?.unit_of_measurement === "string" ? ` ${real.attributes.unit_of_measurement}` : "";
    const live = real !== undefined ? `${real.state}${unit}` : "Not in Home Assistant";
    const override = this.testStates.get(entityId);
    const control = testControlFor(entityId, real, override);
    return html`<div class="pe-try" role="group" aria-label="Try the tile's states"><div class="vchip vpill ctl ${control.kind === "choice" ? "pe-states" : ""} ${override !== undefined ? "testing" : ""}"
      style=${`--k:${color}`} title=${override !== undefined ? `Home Assistant's state now: ${live}` : entityId}>
      <span class="vp-icon">${glyph ?? uiIcon("states")}</span><b>${label}</b>
      ${control.kind === "choice"
        ? this.renderStateChips(entityId, label, control.options, real?.state, override)
        : this.renderTestControl(entityId, label, real, override, unit, live, control)}
      ${override !== undefined
        ? html`<button type="button" class="live-reset" title="Back to Home Assistant's state" aria-label=${`Back to Home Assistant's state for ${label}`}
            @click=${() => { this.editingValue = undefined; this.setTestValue(entityId, undefined); }}>${uiIcon("reset")}</button>`
        : html`<span class="live-reset-slot" aria-hidden="true"></span>`}
    </div></div>`;
  }

  /** Every state an entity with a known set of words can take, as a row of
   * chips on one line, scrolled sideways when they outgrow the pill. The chip the pointer rests on (or that holds focus) shows in the
   * previews while it is there; a click keeps it, and a click on the kept
   * chip lets it go. A dot marks Home Assistant's state now. */
  private renderStateChips(
    id: string,
    name: string,
    options: readonly string[],
    real: string | undefined,
    pinned: string | undefined,
  ): TemplateResult {
    const show = (state: string): void => { this.hoverState = { entityId: id, state }; };
    const hide = (state: string): void => {
      if (this.hoverState?.entityId === id && this.hoverState.state === state) this.hoverState = undefined;
    };
    const pick = (state: string): void => {
      if (state === pinned) {
        this.setTestValue(id, undefined);
        this.hoverState = undefined;
      } else this.setTestValue(id, state);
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
  private renderTestControl(
    id: string,
    name: string,
    s: HassEntityState | undefined,
    override: string | undefined,
    unit: string,
    live: string,
    control: Exclude<TestControl, { kind: "choice" }>,
  ): TemplateResult {
    const shown = override ?? s?.state ?? "";
    const reading = this.editingValue === id
      ? html`<input type="text" .value=${shown} aria-label=${`Test state for ${name}`}
          @keydown=${(e: KeyboardEvent) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            if (e.key === "Escape") { e.stopPropagation(); this.editingValue = undefined; }
          }}
          @blur=${(e: FocusEvent) => { if (this.editingValue === id) this.commitTestValue(id, (e.target as HTMLInputElement).value); }} />`
      : html`<button type="button" class="val" title="Click to type a state"
          @click=${() => { this.editingValue = id; void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLInputElement>(".vchip input[type=text]")?.focus()); }}>${override !== undefined ? `${override}${unit}` : live}</button>`;
    if (control.kind === "text") return html`<span class="test-ctl">${reading}</span>`;
    const n = Number(shown);
    const at = shown.trim() !== "" && Number.isFinite(n) ? n : control.min;
    return html`<span class="test-ctl">
      <input type="range" min=${control.min} max=${control.max} step=${control.step} .value=${String(at)}
        style=${rangeFill(at, control.min, control.max)}
        aria-label=${`Slide the test state for ${name}`}
        @input=${(e: Event) => this.setTestValue(id, (e.target as HTMLInputElement).value)} />
      ${reading}
    </span>`;
  }

  /** The page on a flat grid, with every tile a button. While a handle is
   * dragged, the page drawn is the resize's preview, so the pushed tiles move
   * live. */
  /** What the edit screen draws: the page (the resize's preview while a
   * handle is dragged), its grid, and how many rows and pixels it takes. */
  private editStage(page: WatchPage, input: WatchPagePreviewInput, on: WatchScreen) {
    const s = input.scale ?? 1.5;
    const screen = input.screen;
    // A gesture is drawn on the picture it began on only.
    const g = this.gesture?.started && this.gesture.screen === on ? this.gesture : undefined;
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
    const slot = this.addSlotRect(page, on);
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
  private addSlotRect(page: WatchPage, on: WatchScreen): WatchRect | undefined {
    if (isSmartWatchPage(page) || isMapWatchPage(page) || this.editingOff(page)) return undefined;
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
  private renderAddSlot(grid: StageGrid, slot: WatchRect | undefined): TemplateResult | typeof nothing {
    // A smart page, a map page and Watch view have no spot (`addSlotRect`).
    if (slot === undefined || this.saving || this.gesture?.started === true) return nothing;
    const box = cellRectPx(grid, slot);
    const radius = Math.min(box.width, box.height) * 0.18;
    return html`<button type="button" class="pe-add-slot" title="Add a tile here"
      style=${`left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px;border-radius:${radius}px;font-size:${Math.max(10, Math.min(15, box.height * 0.16))}px`}
      @pointerdown=${(e: PointerEvent) => e.stopPropagation()}
      @click=${(e: MouseEvent) => { e.stopPropagation(); this.openAddTile(); }}><b aria-hidden="true">+</b><span>Add tile</span></button>`;
  }

  /**
   * One picture's edit screen, for screen `on`: the page as that screen
   * arranges it (`screenDrawnPage`), every tile pressable and draggable
   * there. A picked tile is ringed on every picture; its handles and its
   * parts show on the picture it was pressed on (`clickedScreen`) only.
   */
  private renderEditScreen(
    page: WatchPage,
    input: WatchPagePreviewInput,
    on: WatchScreen,
  ): TemplateResult {
    const { s, screen, move, resize, shown, grid, rows, gridHeight, height, slot } = this.editStage(page, input, on);
    // The pointer arithmetic reads the grid as this picture drew it.
    this.stageGeom[on] = { screen, sideInset: watchPreviewSideInset(input), topInset: watchPreviewTopInset(input), fit: grid.fit };
    // The preview's own layout on the flat grid: the same side safe area and
    // unit as the watch, so each tile sits where `cellRectPx` puts its cells.
    const flat = watchPreviewLayout(shown, screen, { flat: true, sideInset: watchPreviewSideInset(input), topInset: watchPreviewTopInset(input) });
    const layout = grid.fit === undefined ? flat : layoutOnFitRows(flat, grid.fit, true);
    const phone = input.phone !== undefined;
    const width = screen.width * s;
    const handles = on === this.clickedScreen;
    const selected = handles ? this.selectedTileId : undefined;
    const seen = new Set<string>();
    const keyOf = (placed: PlacedWatchTile): string => {
      const id = tileIdOf(placed.tile).toUpperCase();
      const key = id === "" || seen.has(id) ? `#${placed.index}` : id;
      seen.add(key);
      return key;
    };
    // The handles are a single tile's: a pick of several is ringed, not sized.
    const selectedPlaced = selected === undefined || this.multiPicked ? undefined : layout.tiles.find((t) => sameWatchId(t.tile.id, selected));
    const selBox = resize?.preview
      ? cellRectPx(grid, resize.preview.rect)
      : selectedPlaced && !move
        ? cellRectPx(grid, drawnRect(watchTileRect(selectedPlaced.tile)))
        : undefined;
    const back = previewFramedScreenLayers(input, shown, s, screen, this.photoUrl);
    // The tile faces fade from one look to the next (a color, a glow, a
    // state tried), but not while anything is dragged, a tile, an edge, a
    // part or a number, where the fade would trail the pointer; nor on the
    // draw that changes the scale (a Fit after a resize, a zoom step), where
    // every glow and shadow grows at once.
    const still = this.gesture?.started !== true && !this.scrub.active && this.drawnScales[on] === s;
    this.drawnScales[on] = s;
    // The tiles the other screen does not show wear this screen's badge.
    const only = screenOnlyTileIds(page, on);
    // The grid's cells show only while a tile is moved or resized.
    return renderPreviewFrame(input, s, html`<div class="wp-screen pe-screen ${this.saving ? "saving" : ""} ${move || resize ? "moving" : ""} ${still ? "pe-fades" : ""}" tabindex="-1" role="group"
      data-screen=${on} aria-label=${`${phone ? platformNounTitle(this.phonePlatform) : "Watch"} layout of ${watchPageName(page)}`}
      style=${`width:${width}px;height:${height}px;background:${back.background}`}
      @click=${() => this.selectTile(undefined)}>
      ${back.layers}
      ${phone ? nothing : renderWatchClock(screen, s, layout.topInset, input.icons)}
      ${renderPreviewPageTitle(input, shown, s, layout.topInset)}
      <svg class="pe-cells" width=${width} height=${gridHeight} viewBox=${`0 0 ${width} ${gridHeight}`}
        style=${`top:${grid.top}px`} aria-hidden="true"><path d=${cellsPath(grid, rows, 3 * s)} /></svg>
      ${height > screen.height * s + 0.5 ? renderWatchScreenFold(screen.height * s, phone) : nothing}
      ${move ? this.renderMoveGhosts(move, shown, grid) : nothing}
      ${repeat(layout.tiles, keyOf, (placed) => this.renderStageTile(placed, input, layout.unit, grid, move, on, handles, only))}
      ${this.renderAddSlot(grid, slot)}
      ${selBox ? html`<div class="pe-sel ${resize?.preview?.overlaps ? "no" : ""}" aria-hidden="true"
          style=${`left:${selBox.left}px;top:${selBox.top}px;width:${selBox.width}px;height:${selBox.height}px;${handleSizes(selBox)}`}>
          ${repeat(shownHandles(selBox, grid, resize?.handle), (h) => h, (h) => html`<span class="pe-handle ${h}" title=${this.saving ? SAVING_TEXT : "Drag to resize"}
            @pointerdown=${(e: PointerEvent) => this.onHandlePointerDown(e, h, on)}
            @click=${(e: Event) => e.stopPropagation()}></span>`)}
        </div>` : nothing}
    </div>`, `${phone ? platformNounTitle(this.phonePlatform) : "Watch"} showing ${watchPageName(page)}`);
  }

  private renderStageTile(
    placed: PlacedWatchTile,
    input: WatchPagePreviewInput,
    unit: number,
    grid: StageGrid,
    move: MoveGesture | undefined,
    on: WatchScreen,
    handles: boolean,
    only: ReadonlySet<string> = new Set(),
  ): TemplateResult {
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
    const selected = this.isPicked(id);
    const inMulti = selected && this.multiPicked;
    // Tinted while it is under the pointer; not while a tile is being
    // dragged, when the ghosts say what will happen.
    const hovered = id !== "" && move === undefined && sameWatchId(id, this.stageHoverTileId);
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
    const partDrag = this.gesture?.kind === "part" && this.gesture.started && sameWatchId(this.gesture.tileId, id) ? this.gesture : undefined;
    // A choice pointed at in the inspector draws in place of the stored look
    // (`tryTileEdit`), on every picked tile, and fades in as any edit does.
    const drawnTile = partDrag === undefined ? (watchTriedTile(this.uiState, id, this.draft?.document) ?? tile) : withArrange(tile, partDrag.arrange);
    const cell = { width: width / s, height: height / s };
    // On a Fit to screen page the face is the short tile the iPhone draws;
    // `tile` keeps the rows a move and a resize read.
    const faceTile = grid.fit === undefined ? drawnTile : fitDrawnTile(drawnTile, cell.height, unit);
    const face = renderWatchTileFace(faceTile, cell, input, unit);
    const headParts = selected && handles && !inMulti && id !== "" ? this.renderStageHeadParts(faceTile, cell, input, unit, s) : nothing;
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
    const alone = id !== "" && only.has(id.toUpperCase()) ? screenOnlyText(on, this.phonePlatform) : undefined;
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
        @click=${(e: MouseEvent) => { e.stopPropagation(); this.editScreen = on; this.pickTileWithNoId(tile); }}>${face}${word}${tag}</button>`;
    }
    return html`<button type="button" class="pe-tile ${looks} ${selected ? "sel" : ""} ${hovered ? "hov" : ""} ${moving ? "moving" : ""} ${partner ? "partner" : ""} ${inMulti ? "multi" : ""}"
      data-tile=${id} style=${box}
      aria-label=${label !== "" && label !== kindLabel ? `${label}, ${kindLabel}` : kindLabel} aria-pressed=${selected ? "true" : "false"}
      title=${[...names, this.saving ? SAVING_TEXT : ""].filter((t, i, all) => t !== "" && all.indexOf(t) === i).join(" · ")}
      @pointerdown=${(e: PointerEvent) => this.onTilePointerDown(e, id, on)}
      @pointerenter=${() => this.peekStageTile(id, true)}
      @pointerleave=${() => this.peekStageTile(id, false)}
      @click=${(e: MouseEvent) => {
        e.stopPropagation();
        this.editScreen = on;
        if (this.swallowTileClick) {
          this.swallowTileClick = false;
          return;
        }
        // A click on a tile ends Add a tile and opens that tile's settings.
        if (this.addTileOpen) {
          this.addTileOpen = false;
          this.pressedSelected = false;
          this.clickTile(id, e);
          return;
        }
        // A plain click on the tile already selected goes to the settings of
        // the part under it. A drag's click is no such click.
        const already = this.pressedSelected;
        this.pressedSelected = false;
        const part = already && selected && !this.multiPicked && !e.shiftKey && !e.metaKey && !e.ctrlKey ? this.headPartAtClick(e.currentTarget as HTMLElement, e) : undefined;
        if (part !== undefined) {
          this.goToHeadPart(part);
          return;
        }
        this.clickTile(id, e);
      }}>${face}${headParts}${word}${tag}${badge}</button>`;
  }

  /** The grid a part snaps to over a tile's face, and the lines the part being
   * dragged has landed on. */
  private renderArrangeGrid(stage: ArrangeStageParts, s: number): TemplateResult {
    const g = this.gesture;
    const guides = g?.kind === "part" && g.started ? g.guides : {};
    const px = (v: number) => Math.round(v * s * 100) / 100;
    return html`<span class="pe-arr-grid" aria-hidden="true"
      style=${`left:${px(stage.inset)}px;top:${px(stage.inset)}px;width:${px(stage.size.width)}px;height:${px(stage.size.height)}px;border-radius:${px(stage.radius)}px;background-size:calc(100% / ${ARRANGE_GRID.across}) calc(100% / ${ARRANGE_GRID.down})`}>
      ${guides.x === undefined ? nothing : html`<i class="pe-arr-guide x" style=${`left:${px(guides.x)}px`}></i>`}
      ${guides.y === undefined ? nothing : html`<i class="pe-arr-guide y" style=${`top:${px(guides.y)}px`}></i>`}
    </span>`;
  }

  /** A box over each part `stage` holds, drawn at scale `s`, on the Inside the
   * tile section's live tile: a press picks the part and drags it. */
  private renderPartBoxes(id: string, stage: ArrangeStageParts, s: number, base?: TileArrange): TemplateResult {
    const g = this.gesture;
    const picked = arrangePickedPart(this.uiState, id);
    const px = (v: number) => Math.round(v * s * 100) / 100;
    return html`${ARRANGE_PARTS.map((part) => {
      const r = stage.parts[part];
      if (r === undefined) return nothing;
      const on = part === picked;
      const word = PART_WORDS[part];
      // A thin part, the bar above all, still gets a box a pointer can press.
      const height = Math.max(px(r.height), ARRANGE_PART_MIN_PIXELS);
      const top = px(stage.inset + r.y + r.height / 2) - height / 2;
      return html`<span class="pe-part ${on ? "on" : ""} ${on && g?.kind === "part" && g.started ? "dragging" : ""}" data-part=${part} aria-hidden="true"
        title=${`Drag to move the ${word}.`}
        style=${`left:${px(stage.inset + r.x)}px;top:${top}px;width:${px(r.width)}px;height:${height}px`}
        @pointerdown=${(e: PointerEvent) => this.onPartPointerDown(e, id, part, { stage, scale: s, ...(base === undefined ? {} : { base }) })}></span>`;
    })}`;
  }

  /** Where a drop would put the tile: the target place, green for a move,
   * accent for a swap with where the other tile goes, red when refused. */
  private renderMoveGhosts(move: MoveGesture, page: WatchPage, grid: StageGrid): TemplateResult | typeof nothing {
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
      const other = this.tileOn(page, outcome.targetId);
      if (other !== undefined) {
        const r = watchTileRect(other);
        partner = html`<div class="pe-ghost swap-to" style=${box(cellRectPx(grid, { ...outcome.targetCell, colSpan: r.colSpan, rowSpan: r.rowSpan }))}></div>`;
      }
    }
    return html`<div class="pe-ghost ${kind}" style=${box(at)}></div>${partner}`;
  }

  // ── the inspector ──────────────────────────────────────────────────────

  /**
   * The inspector column, the complication editor's. With no tile selected:
   * a sticky head with the breadcrumb (the page's kind chip and name) and
   * Collapse all, then the page's own cards (`renderPageCards`). With one
   * tile: the tile's head strip (`renderTileStrip`: the path back to the
   * page, the live tile, Name, Shows, the facts and the actions), then its
   * four groups (`renderTileCard`), which never fold. Help is the
   * editor bar's alone.
   */
  private renderInspector(page: WatchPage, tile: WatchPageTile | undefined, pages: readonly WatchPage[]): TemplateResult {
    // Add a tile takes the column, whatever is selected (`add-tile.ts`).
    if (this.addTileOpen) return html`${this.renderAddTileView()}`;
    const name = watchPageName(page);
    const picked = this.multiPicked ? this.pickedIds(page) : [];
    // Back to the page's own cards, from a tile or a pick of several.
    const back = html`<button type="button" class="pe-back" title="Back to the page's settings" @click=${() => this.selectTile(undefined)}>${uiIcon("left")}<span>Page</span></button>`;
    if (picked.length >= 2) {
      return html`
        <div class="insp-head">
          ${back}
          <div class="crumbs"><span class="kchip" style=${`--k:${WATCH_PAGE_CHIP_COLOR}`}>${picked.length} tiles</span><span class="nm">${name}</span></div>
        </div>
        <div class="insp-body">${this.renderPickedCard(page, picked, pages)}</div>`;
    }
    if (tile !== undefined) {
      return html`
        <div class="insp-body pe-tile-body" data-help=${this.helpOn ? "on" : "off"}>${this.renderTileTop(page, tile)}${this.renderTileCard(page, tile, this.renderTileStrip(page, tile, pages))}</div>`;
    }
    // The page's own view has no head of its own, as a tile's has none: its
    // first card is the page (`renderPageCards`).
    return html`
      <div class="insp-body pe-tile-body" data-help=${this.helpOn ? "on" : "off"}>
        ${this.renderPageCards(page)}
      </div>`;
  }

  /**
   * The inspector with no tile selected (Jesse's pick B, 2026-12-20: the
   * right side is always the tile, the page's own settings are the bar over
   * the stage, `renderPageBar`). A page of tiles says in large words to click
   * a tile, or, empty, what a tile is, with Add a tile. An auto page shows
   * its rules (`renderRulesCard`) and the line that a click on a tile picks
   * its rule, a map page its Map card (`renderMapCard`).
   */
  private renderPageCards(page: WatchPage): TemplateResult {
    const editable = this.editableTilePage(page);
    const tint = pageLookTint(page);
    return html`<div class="pe-page-insp">
      ${this.lib.library === undefined ? nothing : renderLibraryWaitOuts(this.hass, this.ownerList, this.lib.library, "pages")}
      <div class="ts-root ts-insp pe-pg pe-pg-list" style=${tint === undefined ? nothing : `--ts-tile:${tint}`}>
        ${this.renderRulesCard(page)}
        ${this.renderMapCard(page)}
        ${editable ? this.renderPickATile(page) : isMapWatchPage(page) ? nothing : this.renderNoTileCard(page)}
      </div>
    </div>`;
  }

  /** The right side of a page of tiles while none is picked: how to pick
   * one, or on an empty page what a tile is, and Add a tile. */
  private renderPickATile(page: WatchPage): TemplateResult {
    const empty = watchPageTiles(page).length === 0;
    return html`<div class="pe-pick ${empty ? "empty" : ""}">
      <span class="pe-pick-pic" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
      <h3 class="pe-pick-h">${empty ? "This page has no tiles yet" : "Click a tile to edit it"}</h3>
      <p class="pe-pick-p">${empty
        ? "A tile is one button for one thing in your home: a light, a lock, a camera. Add one, then click it to change what it does and how it looks."
        : "Its settings show here. Drag a tile to move it, or its corner to resize it. The page's own settings are in the bar over the preview."}</p>
      <button type="button" class="pe-pick-add" ?disabled=${this.busy} title=${this.saving ? SAVING_TEXT : "Add a tile to this page"}
        @click=${() => this.openAddTile()}>${uiIcon("plus")}<span>Add a tile</span></button>
    </div>`;
  }

  /** More opens over the stage beside the settings: a press outside the
   * page bar closes it. */
  private readonly onLayoutPress = (e: PointerEvent): void => {
    if (this.pageTray !== "more" || this.stacked) return;
    const inBar = e.composedPath().some((n) => n instanceof HTMLElement && n.classList.contains("pe-pbar-w"));
    if (!inBar) this.pageTray = undefined;
  };

  /** Escape closes the page bar's open button. */
  private readonly onLayoutKey = (e: KeyboardEvent): void => {
    if (e.key !== "Escape" || this.pageTray === undefined) return;
    if (!e.composedPath().some((n) => n instanceof HTMLElement && n.classList.contains("pe-pbar-w"))) return;
    e.stopPropagation();
    this.pageTray = undefined;
  };

  /**
   * The page bar over the stage: the page's own settings, so the right side
   * is the tile's alone. Theme, Background and Title say what each is now;
   * a press opens it in a tray under the bar, which moves the stage down, so
   * nothing covers the page while a theme is pointed at. More holds the
   * rest: each device, the order and Fit to screen, the page switcher, an
   * auto or map page's options, Reset page and Delete page.
   */
  private renderPageBar(page: WatchPage, settings: readonly TemplateResult[]): TemplateResult {
    const host = this.editorHost(page);
    const open = this.pageTray;
    const tint = pageLookTint(page);
    const flip = (id: PageTray) => () => { this.pageTray = open === id ? undefined : id; };
    const button = (id: PageTray, label: string, now: TemplateResult | string, changed: boolean) => html`<button type="button" class=${`pb-btn${open === id ? " on" : ""}`} data-tray=${id}
        aria-expanded=${open === id ? "true" : "false"} aria-controls="pb-tray" title=${PAGE_TRAY_TITLES[id]} @click=${flip(id)}>
        ${label === "" ? nothing : html`<span class="pb-l">${label}</span>`}<span class="pb-v">${now}</span>${changed ? html`<i class="ff-dot" title="Not the default" aria-label="changed"></i>` : nothing}
        <span class="pb-ch" aria-hidden="true">${uiIcon("down")}</span></button>`;
    return html`<div class="pe-pbar-w">
      <div class="pe-pbar" role="group" aria-label="This page">
        <span class="pb-me">${uiIcon("pages")}<span>This page</span></span>
        <div class="pb-btns">
          ${host === undefined ? nothing : html`
            ${button("theme", "Theme", html`${tint === undefined ? nothing : foldSwatch(tint)}${pageSettingSummary(page, "theme")}`, watchPageSectionChanged(page, "theme"))}
            ${button("background", "Background", pageSettingSummary(page, "background"), watchPageSectionChanged(page, "background"))}
            ${button("title", "Title", pageSettingSummary(page, "title"), watchPageSectionChanged(page, "title"))}`}
          ${button("more", "", "More", watchPageSectionChanged(page, "page"))}
        </div>
      </div>
      ${open === undefined ? nothing : html`<div class="pb-tray" id="pb-tray" data-tray=${open} role="group" aria-label=${PAGE_TRAY_TITLES[open]}>
        ${this.renderPageTray(page, host, open, settings)}
      </div>`}
    </div>`;
  }

  /** What the page bar's open button holds. */
  private renderPageTray(page: WatchPage, host: WatchPagesEditorHost | undefined, tray: PageTray, settings: readonly TemplateResult[]): TemplateResult | typeof nothing {
    const tint = pageLookTint(page);
    const style = tint === undefined ? nothing : `--ts-tile:${tint}`;
    if (tray !== "more") {
      return host === undefined ? nothing : html`<div class="ts-root ts-insp pe-pg pe-pg-list pb-set" style=${style}>
        <div class="ps-part" data-section=${tray}>${renderPageSettingBody(host, tray)}</div>
        ${tray === "theme" ? nothing : renderPageReset(host)}
      </div>`;
    }
    const id = watchPageId(page);
    const editable = this.editableTilePage(page);
    const options = this.renderOnWatchCard(page, host);
    const devices = this.renderDevicesCard();
    const card = (cls: string, title: string, body: TemplateResult | typeof nothing) => (body === nothing ? nothing
      : html`<section class=${`pb-card ${cls}`} aria-label=${title}><h4 class="pb-card-h">${title}</h4>${body}</section>`);
    return html`<div class="ts-root ts-insp pe-pg pe-pg-list pb-more" style=${style}>
      ${editable && this.headDrawn ? nothing : card("pb-name", "Name", html`<div class="pe-rows"><div class="pe-row pe-row-name">${renderNameRow(this.nameField(page))}</div></div>`)}
      ${card("pb-devs", "On each device", devices === nothing ? nothing : html`<p class="pb-note">The chips at the top put this page on a device. Hide here keeps the page on a device, but leaves it out of that device's list.</p>${devices}`)}
      ${settings.length === 0 ? nothing : card("pb-lay", editable ? "Order, Fit to screen and tile gap" : "Screen options", html`<div class="settings-devices">${settings}</div>`)}
      ${host === undefined ? nothing : card("pb-sw", "Page switcher", this.renderSwitcherRow(host))}
      ${card("pb-kind", isSmartWatchPage(page) ? "Auto page options" : WATCH_MAP_PAGE_WORDS.kind, options)}
      <div class="pb-end" role="group" aria-label="The whole page">
        ${host === undefined ? nothing : renderPageReset(host)}
        <button type="button" class="ghost pe-strip-del pe-del-page" title="Delete the page from every device" @click=${() => this.askDelete(id)}>Delete page</button>
      </div>
    </div>`;
  }

  /** The tile's name as its pictures say it, else its kind's word. */
  private tileShownName(tile: WatchPageTile): string {
    return watchPreviewTileLabel(tile, { states: this.hass?.states, pages: this.draft === undefined ? [] : watchPagesOf(this.draft.document), catalog: this.pickerCatalog })
      || tileKindLabel(tileKind(tileEntityId(tile)));
  }

  /** The first line of a tile's settings: that it is a tile, its name, which
   * one of the page's it is, and the tiles before and after it in reading
   * order. On a phone the sheet's bar says the same (`renderSheetBar`). */
  private renderTileTop(page: WatchPage, tile: WatchPageTile): TemplateResult {
    const ids = this.readingIds(page);
    const at = ids.findIndex((id) => sameWatchId(id, tileIdOf(tile)));
    const step = (by: number) => {
      const next = ids[at + by];
      if (next !== undefined) this.selectTile(next);
    };
    return html`<div class="pe-tile-top">
      <span class="pe-tile-kick">Tile</span>
      <b class="pe-tile-name">${this.tileShownName(tile)}</b>
      ${at < 0 ? nothing : html`<span class="pe-tile-of">${at + 1} of ${ids.length}</span>
        <button type="button" class="pe-step" title="The tile before" aria-label="The tile before" ?disabled=${at <= 0} @click=${() => step(-1)}>${uiIcon("left")}</button>
        <button type="button" class="pe-step" title="The tile after" aria-label="The tile after" ?disabled=${at >= ids.length - 1} @click=${() => step(1)}>${uiIcon("right")}</button>`}
    </div>`;
  }

  /** On each device, in the page's card under its name: each device that
   * has the page, its place there, Hide here and whether it has the last
   * save. */
  private renderDevicesCard(): TemplateResult | typeof nothing {
    const ref = this.libraryItem;
    if (ref === undefined) return nothing;
    const { module, section } = PAGE_DEVICES_FOLD;
    const lines = onEachDeviceLines(this.lib.library, "pages", ref.id, this.linkDevices, this.configSummary);
    return html`<div class="pe-pg-devs" data-sec=${`${module}:${section}`}>
      <div class="ts-top-lab">On each device</div>
      ${renderOnEachDevice({
        kind: "pages",
        lines,
        colorOf: (o) => this.colorOf(o),
        busy: this.hideBusy,
        onHide: (ownerId, on) => void this.hideOn(ownerId, on),
        ...(this.onOpenBoard === undefined ? {} : { onOpenBoard: this.onOpenBoard }),
      })}
    </div>`;
  }

  /**
   * The On the watch card: the Smart Page switch with a line saying what it
   * does, and on a smart page its own rows under the switch
   * (`renderSmartPageBody`). Hide here is each device's own, on the On each
   * device card. The changed dot while the page is hidden.
   */
  private renderOnWatchCard(page: WatchPage, host: WatchPagesEditorHost | undefined): TemplateResult | typeof nothing {
    const { module, section } = PAGE_WATCH_FOLD;
    const map = isMapWatchPage(page);
    if (host === undefined || (!map && !isSmartWatchPage(page))) return nothing;
    const back = map
      ? () => this.mapSwitchPressed(page, false)
      : () => smartSwitchPressed(host, false);
    return pageCard({
      title: map ? WATCH_MAP_PAGE_WORDS.kind : AUTO_PAGE_WORDS.kind,
      group: "watch",
      dot: watchPageSectionChanged(page, "page"),
      id: `${module}:${section}`,
    }, html`<div class="pe-ow">
      ${map ? nothing : renderSmartPageBody(host)}
      <div class="pe-ow-back"><button type="button" class="ghost ts-reset-btn" ?disabled=${this.busy}
        title=${map ? "Make it a page of tiles again. Undo brings the map back." : "Make it a page of tiles again. Its rules go; undo brings them back."}
        @click=${back}>Make it a normal page</button></div>
    </div>`);
  }


  /**
   * The Fit to screen switch under a device's picture, which it changes, with
   * what it does to this page while on. Each device has its own: the page
   * keeps its width and its rows get shorter until they all show without
   * scrolling. Never on a smart page or a map page, which have no rows to fit.
   */
  private renderFitSwitch(page: WatchPage, input: WatchPagePreviewInput, screen: WatchScreen): TemplateResult | typeof nothing {
    if (isSmartWatchPage(page) || isMapWatchPage(page)) return nothing;
    const on = fitsOnScreen(page, screen);
    const device = screen === "iphone" ? this.phoneWord : "watch";
    return html`<label class="pe-switch pe-screen-fit" title="Keeps the page's width and makes its rows shorter, so every row shows without scrolling.">
      <span>Fit to screen</span>
      <input type="checkbox" role="switch" .checked=${live(on)} ?disabled=${this.busy}
        @change=${(e: Event) => this.applyFitToScreen(watchPageId(page), (e.target as HTMLInputElement).checked, screen)} />
    </label>
    ${on ? html`<span class="pe-screen-status pe-screen-fit-state">${fitStateWords(watchFitState({ ...input, page: screenDrawnPage(page, screen) }), device)}</span>` : nothing}`;
  }

  /**
   * The Tile gap choice under the iPhone's picture, which it changes: how far
   * apart the iPhone draws this page's tiles. The watch's gap is always 3, so
   * it has no such choice. Never on a map page, which has no tiles to space.
   */
  private renderTileGapChoice(page: WatchPage, screen: WatchScreen): TemplateResult | typeof nothing {
    if (screen !== "iphone" || isMapWatchPage(page)) return nothing;
    return stylingEnumField("Tile gap", "tileGap", phoneTileGapOfPage(page), (gap) => {
      const document = this.draft?.document;
      if (document === undefined || this.busy) return;
      const next = setWatchPageTileGap(document, watchPageId(page), gap);
      if (next !== document) this.edit(next);
    });
  }

  /** The line above Inside the tile while Fit to screen squashes the selected
   * tile on the picture it was last pressed on: the tile's settings stay
   * editable, as they also apply on the other device. */
  private renderFitTileNote(page: WatchPage, tile: WatchPageTile): TemplateResult | typeof nothing {
    const picture = this.selectedTilePicture(page, tile);
    if (picture === undefined) return nothing;
    if (!watchTileSquashed(this.selectedTileInput(page, picture, 1), picture.placed.tile)) return nothing;
    return html`<p class="pe-fit-note" role="note">${fitTileNote(picture.kind, this.phoneWord)}</p>`;
  }

  /** Turn Fit to screen on or off, as one undo step. */
  private applyFitToScreen(pageId: string, on: boolean, screen: WatchScreen): void {
    const document = this.draft?.document;
    if (document === undefined || this.busy) {
      this.requestUpdate();
      return;
    }
    const next = setWatchPageFitToScreen(document, pageId, on, screen);
    if (next === document) {
      this.requestUpdate();
      return;
    }
    this.edit(next);
  }

  /**
   * The Map page switch, a row of the On the iPhone card (a BETA): on, the
   * page becomes a map page, which the iPhone draws as one live 3D map
   * (`map-page.ts`); off, a normal page keeping its Home map tile. On asks
   * first when it would remove other tiles. Only in iPhone view, and never
   * on a smart page. It cannot be turned on while the page has no Home map
   * tile and the home's map has no floor to add one on.
   */
  private renderMapPageSwitch(page: WatchPage): TemplateResult | typeof nothing {
    if (!this.onPhone || isSmartWatchPage(page)) return nothing;
    const map = isMapWatchPage(page);
    const refusal = map || watchMapPageTile(page) !== undefined ? undefined : watchMapPageRefusal(this.homeMapDoc());
    const off = this.busy || refusal !== undefined;
    const detail = refusal ?? WATCH_MAP_PAGE_WORDS.switchDetail;
    const asking = this.mapAsk !== undefined && sameWatchId(this.mapAsk, watchPageId(page));
    return html`<label class="pe-switch pe-ow-row pe-map-switch">
        <span class="pe-ow-t"><span class="pe-ow-l">${WATCH_MAP_PAGE_WORDS.kind}${betaPill("ALPHA")}</span><span class="pe-ow-d">${detail}</span></span>
        <input type="checkbox" role="switch" .checked=${live(map)} ?disabled=${off}
          @change=${(e: Event) => this.mapSwitchPressed(page, (e.target as HTMLInputElement).checked)} />
      </label>
      ${asking ? this.renderMapAsk(page) : nothing}`;
  }

  /** The Map page switch was pressed. Off makes the page a normal one at
   * once; on does too when nothing but its Home map tile would go, and
   * otherwise asks first. Undo brings either back. */
  private mapSwitchPressed(page: WatchPage, on: boolean): void {
    const id = watchPageId(page);
    const document = this.draft?.document;
    if (document === undefined || this.busy) {
      this.requestUpdate();
      return;
    }
    if (on && (watchMapPageRemovedCount(document, id) ?? 0) > 0) {
      this.mapAsk = id;
      return;
    }
    this.applyMapPage(id, on);
  }

  /** Make the page a map page, or a normal one again, as one undo step. */
  private applyMapPage(pageId: string, on: boolean): void {
    const document = this.draft?.document;
    if (document === undefined || this.busy) return;
    const next = setWatchMapPage(document, pageId, on, watchMapPageFloorId(this.homeMapDoc()));
    if (next === document) {
      this.requestUpdate();
      return;
    }
    if (on) this.selectTile(undefined);
    this.edit(next);
  }

  /** The Map page switch's question: "This removes N tiles", as the Smart
   * Page switch asks. */
  private renderMapAsk(page: WatchPage): TemplateResult {
    const id = watchPageId(page);
    const count = this.draft === undefined ? 0 : watchMapPageRemovedCount(this.draft.document, id) ?? 0;
    const end = (e?: Event) => {
      this.mapAsk = undefined;
      (e?.currentTarget as HTMLElement | undefined)?.closest?.("dialog")?.close();
    };
    return html`<dialog class="pe-ask pe-map-ask" aria-labelledby="pe-map-ask-title" @close=${() => { this.mapAsk = undefined; }}>
      <h3 id="pe-map-ask-title">${WATCH_MAP_PAGE_WORDS.askTitle}</h3>
      <p>${WATCH_MAP_PAGE_WORDS.ask(count)}</p>
      <div class="pe-ask-foot">
        <button type="button" class="pe-btn" @click=${(e: Event) => end(e)}>Cancel</button>
        <button type="button" class="pe-btn pe-primary pe-danger" @click=${(e: Event) => { end(e); this.applyMapPage(id, true); }}>${WATCH_MAP_PAGE_WORDS.askConfirm}</button>
      </div>
    </dialog>`;
  }

  /**
   * A map page's Map card: its Home map tile's Floor and Room (the tile's
   * own controls, `renderHomeMapPlace`), what the iPhone draws in iPhone
   * view, then under "On the watch" the tile's look keys
   * (`renderHomeMapLooks`), which draw the tile on the watch and on an
   * iPhone app before map pages. The tile is reached nowhere else: the stage
   * never selects it. Nothing on a page that is not a map page.
   */
  private renderMapCard(page: WatchPage): TemplateResult | typeof nothing {
    if (!isMapWatchPage(page)) return nothing;
    const tile = watchMapPageTile(page)!;
    const { module, section } = PAGE_MAP_FOLD;
    const open = sectionOpen(this.uiState, module, section);
    const host = this.tileSettingsHost(page, tile);
    const summary = watchHomeMapFloorSummary(tile, this.homeMapDoc()) || "Home map";
    return sectionCard({
      color: SECTION_COLOR.content,
      icon: uiIcon("home"),
      title: "Map",
      open,
      onToggle: () => { setSectionOpen(this.uiState, module, section, !open); this.requestUpdate(); },
      ...(open ? {} : { summary }),
      id: `${module}:${section}`,
    }, open ? html`<fieldset class="ts-body pe-map-card" ?disabled=${this.busy} aria-label="Map">
      ${host === undefined ? html`<div class="ts-target-now">${summary}</div>` : html`
        ${renderHomeMapPlace(host)}
        ${this.onPhone ? html`<p class="hint keep">${WATCH_MAP_PAGE_WORDS.phoneNote}</p>` : nothing}
        <div class="pe-map-sub">On the watch</div>
        <p class="hint keep">${WATCH_MAP_PAGE_WORDS.watchNote}</p>
        ${renderHomeMapLooks(host, { tapLights: false })}`}
    </fieldset>` : html``);
  }

  /** The page switcher's one line under the page's title
   * (`renderSwitcherLine`), its label, icon and color opened under it. */
  private renderSwitcherRow(host: WatchPagesEditorHost): TemplateResult {
    const key = `pe-switcher-open:${host.pageId.toUpperCase()}`;
    const open = this.uiState.get(key) === true;
    return html`<div class="pe-sw-row" data-sec=${`${PAGE_SWITCHER_FOLD.module}:${PAGE_SWITCHER_FOLD.section}`}>${renderSwitcherLine(this.switcherHost(host), open, () => {
      if (open) this.uiState.delete(key); else this.uiState.set(key, true);
      this.requestUpdate();
    })}</div>`;
  }

  private switcherHost(host: WatchPagesEditorHost): SwitcherSettingsHost {
    return {
      get page() { return host.page; },
      pageId: host.pageId,
      icons: host.icons,
      symbols: host.symbols,
      uiState: host.uiState,
      ...(host.device === undefined ? {} : { device: host.device }),
      ...(host.platform === undefined ? {} : { platform: host.platform }),
      get busy() { return host.busy; },
      edit: (change, opts) => {
        host.apply(change(host.document), opts?.typing === true ? { coalesce: `switcher:${host.pageId.toUpperCase()}` } : undefined);
      },
      endCoalesce: () => host.endCoalesce(),
      requestUpdate: () => host.requestUpdate(),
    };
  }

  /**
   * The inspector with several tiles picked: a line saying a change goes to
   * every picked tile, the Name they share or Mixed (read only: each tile
   * keeps its own), then the tile settings' groups over all of them
   * (`pickHost`: each setting shows the value they share or Mixed, and a
   * pick writes it to every one in one undo step; what is one tile's is
   * named on a grey line instead). Under them the complication editor's
   * `multiEditor` card naming the picked tiles in reading order, each with
   * its face, name and kind, with Duplicate and Delete for all of them, and
   * the Group card.
   */
  private renderPickedCard(page: WatchPage, ids: readonly string[], pages: readonly WatchPage[]): TemplateResult {
    const n = ids.length;
    const off = this.busy || this.editingOff(page);
    const copyable = this.copyableCount(page, ids);
    const screen = this.screenOf(this.pictureOwnerOf(this.previewKind));
    const layout = watchPreviewLayout(page, screen, { flat: true, sideInset: this.gridSideInset });
    const states = this.previewStates();
    const labels: string[] = [];
    const rows = ids.flatMap((id) => {
      const tile = this.tileOn(page, id);
      if (tile === undefined) return [];
      const entityId = tileEntityId(tile);
      const kindLabel = tileKindLabel(tileKind(entityId));
      const label = watchPreviewTileLabel(tile, { states, pages, catalog: this.pickerCatalog }) || kindLabel;
      labels.push(label);
      const placed = layout.tiles.find((t) => t.tile === tile) ?? layout.tiles.find((t) => sameWatchId(tileIdOf(t.tile), id));
      const color = watchKindColor(entityId, watchAddThemeOf(page)) ?? SECTION_COLOR.content;
      return [html`<div class="layer pe-picked-row" style=${`--k:${color}`} role="listitem" data-picked-tile=${id}>
        <span class="grip" aria-hidden="true"></span>
        ${this.renderTileThumb(page, tile, pages, screen, placed, layout.unit)}
        <span class="name"><b><span class="nm-t">${label}</span></b><small><span class="kind">${kindLabel}</span></small></span>
      </div>`];
    });
    const dupTitle = copyable === 0 ? "None of these tiles can be copied here."
      : copyable < n ? `${plural(copyable, "tile", "tiles")} of ${n} can be copied here; the rest cannot.` : `Duplicate ${n} tiles`;
    const host = this.pickHost(page);
    const name = labels.length > 0 && labels.every((l) => l === labels[0]) ? labels[0] : undefined;
    return html`<div class="pe-tile-insp pe-picked-insp">
    <div class="pe-picked-head">
      <p class="hint keep">A change here goes to every picked tile. Settings that differ show Mixed.</p>
      <label class="field pe-picked-name"><span>Name</span><input type="text" readonly aria-readonly="true" .value=${name ?? ""} placeholder=${name === undefined ? "Mixed" : nothing}
        title="Each tile keeps its own name. Click one tile on its own to rename it." /></label>
    </div>
    ${host === undefined ? nothing : renderTileInspector(host)}
    <section class="sec pe-picked" data-open="true" data-help="on" style="--c: var(--wa-accent)">
      <div class="sec-h pinned">
        <span class="swatch">${uiIcon("layers")}</span>
        <span class="tt"><h4>${n} tiles picked</h4></span>
      </div>
      <div class="sec-b">
        <div class="layers pe-picked-list" role="list" aria-label="Picked tiles" style=${`--thumb-w: ${THUMB_W}px; --thumb-h: ${THUMB_H}px`}>${rows}</div>
        <div class="pe-picked-acts">
          <button class="pe-btn pe-picked-dup" ?disabled=${copyable === 0} title=${dupTitle} @click=${() => this.duplicateTile()}>
            ${uiIcon("duplicate")}<span>Duplicate ${n} tiles</span></button>
          <button class="pe-btn pe-danger pe-picked-del" ?disabled=${off} title=${this.saving ? SAVING_TEXT : "Delete or Backspace"} @click=${() => this.deleteTile()}>
            ${uiIcon("delete")}<span>Delete ${n} tiles</span></button>
        </div>
        <p class="hint">${IS_MAC ? "⌘" : "Ctrl"}-click a tile to add it or take it out, Shift-click to pick a run. Drag one to move them all together. Click one on its own to edit it alone.</p>
      </div>
    </section>
    ${this.renderPickedGroup(page, ids)}
    </div>`;
  }

  /**
   * The tile settings' host over every picked tile (`TilePick`), for the
   * settings several tiles share: its `tileId` and `tile` are the primary
   * picked tile's, or, inside `as`, the picked tile named, so an edit written
   * for one tile is made on each of them (`multi-pick.ts`). Undefined with
   * no host for the page or no primary tile on it.
   */
  private pickHost(page: WatchPage): TileSettingsHost | undefined {
    const base = this.editorHost(page);
    const primary = this.selectedTileId;
    const first = primary === undefined ? undefined : this.tileOn(page, primary);
    if (base === undefined || primary === undefined || first === undefined) return undefined;
    // Read again only when the page moved: every row asks.
    let seen: { page: WatchPage; ids: string[]; tiles: WatchPageTile[] } | undefined;
    const now = (): { ids: string[]; tiles: WatchPageTile[] } => {
      const p = base.page;
      if (seen?.page !== p) {
        const ids = this.pickedIds(p);
        const tiles: WatchPageTile[] = [];
        for (const id of ids) {
          const t = this.tileOn(p, id);
          if (t !== undefined) tiles.push(t);
        }
        seen = { page: p, ids, tiles };
      }
      return seen;
    };
    let at: string | undefined;
    const pick: TilePick = {
      get ids() { return now().ids; },
      get tiles() { return now().tiles; },
      as: (id, run) => {
        const was = at;
        at = id;
        try {
          return run();
        } finally {
          at = was;
        }
      },
    };
    return extendHost(base, {
      tileId: () => at ?? primary,
      tile: () => this.tileOn(base.page, at ?? primary) ?? first,
      picked: () => pick,
    });
  }

  /** The Group card under the picked tiles (`group-settings.ts`), on the
   * primary picked tile's host. */
  private renderPickedGroup(page: WatchPage, ids: readonly string[]): TemplateResult | typeof nothing {
    if (this.editingOff(page)) return nothing;
    const primary = this.selectedTileId === undefined ? undefined : this.tileOn(page, this.selectedTileId);
    const host = primary === undefined ? undefined : this.tileSettingsHost(page, primary);
    return host === undefined ? nothing : renderPickedGroupCard(host, ids, this.groupActions);
  }

  /** What the group rows ask of the editor: a new pick. */
  private groupActions: WatchGroupActions = {
    pick: (ids) => this.setPick(ids, this.selectedTileId),
  };

  /**
   * The selected tile's settings under its head strip: the tile settings'
   * four groups, with the large live tile of Layout's Arrangement handed in
   * (so it looks as the other sections do). No Size section: Jesse cut the
   * presets and the typed place on 2026-10-26, since dragging a tile or its
   * corner on the stage moves and sizes it, and the arrow keys still do.
   */
  private renderTileCard(page: WatchPage, tile: WatchPageTile, head: TemplateResult): TemplateResult {
    const host = this.tileSettingsHost(page, tile);
    // The top card, then the cards of every other setting, which lay
    // themselves out by the inspector's width. A settings row under the
    // pointer lights its part of the selected tile on the stage.
    return html`<div class="pe-tile-insp" @pointerover=${this.onInspectorHover} @pointerleave=${this.onInspectorLeave}>
      ${host === undefined ? head : renderTileInspector(host, {
        arrangePicture: () => this.renderArrangePicture(page, tile),
        arrangeNote: () => this.renderFitTileNote(page, tile),
        arrangeLookPicture: (key, make) => this.renderArrangeLookPicture(page, tile, key, make),
        arrangePhoneModel: () => this.arrangePhoneModel(page, tile),
        arrangeStates: () => this.renderArrangeStates(tile),
        lookStates: {
          face: (state) => this.renderLookStateFace(page, tile, state),
          show: (state) => { this.editingValue = undefined; this.hoverState = undefined; this.setTestValue(tileEntityId(tile), state); },
        },
        head,
        benchHead: this.renderTileStrip(page, tile, [], true),
        benchThumb: this.renderLookStateFace(page, tile, undefined, BENCH_TILE_BOX),
        foot: this.renderTileFootRow(page, tile),
        tabs: true,
        splitLook: this.splitLook,
        quickMenu: () => this.renderQuickMenu(page, tile),
      })}
      ${this.renderResizeLoss(tile)}
    </div>`;
  }

  // ── the settings sheet (a phone) ───────────────────────────────────────

  /**
   * Whether the settings are a sheet over the stage (Jesse's pick B,
   * 2026-12-19): on a one column editor while a tile, a pick of several or
   * Add a tile is open. The stage stays in sight above it, so a change shows
   * on the tile at once; the page's own settings stay under the stage.
   */
  private sheetOn(page: WatchPage): boolean {
    if (!this.stacked || this.barHost !== undefined) return false;
    if (this.addTileOpen) return true;
    return this.selectedTileId !== undefined && this.tileOn(page, this.selectedTileId) !== undefined;
  }

  /** The sheet's half and full heights, CSS px, from the editor's. Full
   * reaches up to the bar, less the gap the sheet keeps over the stage.
   * Half leaves the picked tile in sight under the bar and no more (the tile
   * is brought up there, `followSheet`); with no tile, Add a tile, it is a
   * share of the editor. */
  private sheetHeights(): { half: number; full: number } {
    const full = Math.max(SHEET_HALF_MIN, this.clientHeight - this.topHeight - SHEET_GAP);
    const id = this.addTileOpen ? undefined : this.selectedTileId;
    const tile = id === undefined ? null : this.tileButton(id);
    const tileH = tile === null ? 0 : Math.ceil(tile.getBoundingClientRect().height);
    const half = tileH > 0 ? full - tileH - SHEET_TILE_ROOM : Math.round(this.clientHeight * SHEET_HALF);
    return { half: Math.min(full, Math.max(SHEET_HALF_MIN, half)), full };
  }

  /** Close the sheet: Add a tile closes, else the tile is let go. */
  /** The sheet is a bar at the foot: a tile was picked for the person. */
  private get sheetPeeking(): boolean {
    return this.sheetPeek && !this.addTileOpen && !this.multiPicked;
  }

  /** Bring the sheet up from its bar. */
  private openSheet(): void {
    this.sheetPeek = false;
    this.endCoach();
  }

  /** In the sheet, go to a part of the tile's settings. */
  private sheetJump(selector: string): void {
    const column = this.renderRoot.querySelector<HTMLElement>(".pe-layout > .column.inspector");
    const to = column?.querySelector<HTMLElement>(selector);
    if (column === null || column === undefined || to === null || to === undefined) return;
    const bar = column.querySelector<HTMLElement>(".pe-sheet-bar");
    const reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
    const top = column.scrollTop + to.getBoundingClientRect().top - column.getBoundingClientRect().top - (bar?.offsetHeight ?? 0) - 8;
    column.scrollTo({ top: Math.max(0, top), behavior: reduced ? "auto" : "smooth" });
  }

  private closeSheet(): void {
    this.sheetFull = false;
    this.sheetPeek = false;
    if (this.addTileOpen) this.addTileOpen = false;
    else this.selectTile(undefined);
  }

  /**
   * The sheet's bar, which stays at its top while the settings scroll: the
   * grabber (a press makes the sheet taller or shorter, a drag moves it and
   * a drag down closes it), then the tile, small and live, with its name,
   * Add a tile, the tiles before and after it in reading order, and Close.
   */
  private renderSheetBar(page: WatchPage, tile: WatchPageTile | undefined): TemplateResult {
    const adding = this.addTileOpen;
    const picked = this.multiPicked ? this.pickedIds(page) : [];
    const one = !adding && picked.length < 2 ? tile : undefined;
    const ids = one === undefined ? [] : this.readingIds(page);
    const at = one === undefined ? -1 : ids.findIndex((id) => sameWatchId(id, tileIdOf(one)));
    const name = adding ? "Add a tile"
      : picked.length >= 2 ? plural(picked.length, "tile", "tiles")
      : one === undefined ? ""
      : watchPreviewTileLabel(one, { states: this.hass?.states, pages: this.draft === undefined ? [] : watchPagesOf(this.draft.document), catalog: this.pickerCatalog })
        || tileKindLabel(tileKind(tileEntityId(one)));
    const step = (by: number) => {
      const next = ids[at + by];
      if (next !== undefined) this.selectTile(next);
    };
    const full = this.sheetFull;
    // As a bar at the foot: the tile, its name and Edit, which brings the
    // sheet up. A press on the grabber does the same.
    if (this.sheetPeeking && one !== undefined) {
      return html`<div class="pe-sheet-bar peek" @pointerdown=${this.onSheetGrab}>
        <button type="button" class="pe-sheet-grab" aria-label="Open the tile's settings" title="Open the tile's settings"
          @click=${() => { if (Date.now() - this.sheetDragEnd > 300) this.openSheet(); }}><i aria-hidden="true"></i></button>
        <div class="pe-sheet-row">
          <span class="pe-pin-pic" aria-hidden="true">${this.renderLookStateFace(page, one, undefined, SHEET_TILE_BOX)}</span>
          <b class="pe-sheet-name">${name}</b>
          <button type="button" class="pe-sheet-edit" title="Open this tile's settings" @click=${() => this.openSheet()}>Edit</button>
        </div>
      </div>`;
    }
    const jumps: readonly (readonly [string, string])[] = one === undefined ? [] : [
      ["The tile", ".ts-tab-head"], ["What it does", '.ff[data-fit="tile-fold:tap"]'], ["How it looks", '.ff[data-fit="tile-fold:look"]'],
    ];
    return html`<div class="pe-sheet-bar" @pointerdown=${this.onSheetGrab}>
      <button type="button" class="pe-sheet-grab" aria-label=${full ? "Make the settings shorter" : "Make the settings taller"}
        title=${full ? "Shorter, to see the page" : "Taller, for more settings"}
        @click=${() => { if (Date.now() - this.sheetDragEnd > 300) this.sheetFull = !full; }}><i aria-hidden="true"></i></button>
      ${jumps.length === 0 ? nothing : html`<nav class="pe-sheet-jump" aria-label="Go to a part of the settings">
        ${jumps.map(([label, to]) => html`<button type="button" class="pe-sheet-j" @click=${() => this.sheetJump(to)}>${label}</button>`)}
      </nav>`}
      <div class="pe-sheet-row">
        ${one === undefined ? nothing : html`<span class="pe-pin-pic" aria-hidden="true">${this.renderLookStateFace(page, one, undefined, SHEET_TILE_BOX)}</span>`}
        <b class="pe-sheet-name">${name}</b>
        ${adding || !this.editableTilePage(page) ? nothing : html`<button type="button" class="pe-sheet-btn pe-sheet-add" title="Add a tile to this page" aria-label="Add a tile"
          ?disabled=${this.saving} @click=${() => this.openAddTile()}>${uiIcon("plus")}</button>`}
        ${at < 0 ? nothing : html`<button type="button" class="pe-sheet-btn" title="The tile before" aria-label="The tile before"
            ?disabled=${at <= 0} @click=${() => step(-1)}>${uiIcon("left")}</button>
          <button type="button" class="pe-sheet-btn" title="The tile after" aria-label="The tile after"
            ?disabled=${at >= ids.length - 1} @click=${() => step(1)}>${uiIcon("right")}</button>`}
        <button type="button" class="pe-sheet-btn pe-sheet-close" title=${adding ? "Close Add a tile" : "Back to the page (Esc)"} aria-label="Close"
          @click=${() => this.closeSheet()}>${uiIcon("close")}</button>
      </div>
    </div>`;
  }

  /** A press on the sheet's bar, away from its buttons (the grabber
   * aside), drags the sheet. Let go, it settles at half or full height, or
   * closes when dragged well under half. */
  private onSheetGrab = (e: PointerEvent): void => {
    if (e.button !== 0 || !e.isPrimary) return;
    const target = e.target as Element;
    if (target.closest("button:not(.pe-sheet-grab)") !== null) return;
    const sheet = (e.currentTarget as HTMLElement).closest<HTMLElement>(".column.inspector");
    if (sheet === null) return;
    const startY = e.clientY;
    const startH = sheet.getBoundingClientRect().height;
    const { half, full } = this.sheetHeights();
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
      this.sheetDragEnd = Date.now();
      const height = sheet.getBoundingClientRect().height;
      sheet.classList.remove("dragging");
      sheet.style.removeProperty("height");
      if (u.type === "pointercancel") return;
      if (this.sheetPeeking) {
        // Pulled up from the bar at the foot: open, at the height let go at.
        if (height > SHEET_PEEK + 40) {
          this.openSheet();
          this.sheetFull = height > (half + full) / 2;
        }
        return;
      }
      if (height < half * 0.62) this.closeSheet();
      else this.sheetFull = height > (half + full) / 2;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  /**
   * After a draw: say on the host whether the sheet is up and how tall, for
   * its rules and for the scroll padding that keeps a tile brought into view
   * clear of it, and bring a newly picked tile into view above it.
   */
  private followSheet(): void {
    const page = this.currentPage();
    const on = page !== undefined && this.sheetOn(page);
    const { half, full } = this.sheetHeights();
    this.toggleAttribute("sheeted", on);
    const peek = on && this.sheetPeeking;
    this.style.setProperty("--pe-sheet-h", `${peek ? SHEET_PEEK : this.sheetFull ? full : half}px`);
    if (!on) this.sheetFull = false;
    // A tile waiting in the bar at the foot is not brought up: the page
    // stays where it is until its settings are opened.
    const id = on && !peek && !this.addTileOpen ? this.selectedTileId : undefined;
    if (id === this.sheetTileShown) return;
    this.sheetTileShown = id;
    if (id === undefined) return;
    const reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
    // Up under the bar, where the half sheet leaves it room. The editor is
    // scrolled itself: scrollIntoView also slid the whole page up in Safari
    // on an iPhone, taking the panel's tabs off the top and leaving a blank
    // under the sheet (Jesse, 2026-12-19).
    requestAnimationFrame(() => {
      const tile = this.tileButton(id);
      const bar = this.renderRoot.querySelector<HTMLElement>(".pe-top");
      if (tile === null || bar === null) return;
      const by = tile.getBoundingClientRect().top - bar.getBoundingClientRect().bottom - 4;
      if (Math.abs(by) >= 1) this.scrollBy({ top: by, behavior: reduced ? "auto" : "smooth" });
    });
  }

  /** The tile's Quick menu under Interaction (`wa-tile-quick-menu`): the
   * Entity quick menu its entity opens on the page's devices. Nothing for a
   * tile with no entity. Never drawn on the previews. */
  private renderQuickMenu(page: WatchPage, tile: WatchPageTile): TemplateResult | typeof nothing {
    const entityId = tileEntityId(tile);
    if (!tileHasQuickMenu(entityId) || isVirtualTileKind(tileKind(entityId)) || this.hass === undefined) return nothing;
    const lib = this.lib.library;
    const owners = lib === undefined ? [] : devicesFor(lib, "pages", watchPageId(page));
    return html`<wa-tile-quick-menu .hass=${this.hass} .icons=${this.memoIcons()} .entityId=${entityId}
      .library=${lib} .store=${this.lib.store} .owners=${owners} .devices=${this.linkDevices} .device=${this.watchId ?? ""}
      .targets=${this.quickMenuTargets()} .catalogKnown=${this.catalog !== undefined}
      .statusPagesKnown=${this.statusPagesRecord !== undefined}
      .httpLibrary=${this.httpLibrary === undefined ? undefined : this.httpLibrary.revision > 0 ? "held" : "empty"}></wa-tile-quick-menu>`;
  }

  /** What a quick menu slot can point at: the library's pages, and the
   * status pages and HTTP actions the preview device knows. */
  private quickMenuTargets(): MenuTargets {
    const catalog = this.pickerCatalog;
    const pages = this.lib.library === undefined ? [] : libraryItems(this.lib.library, "pages").map((p) => ({ id: p.id, name: p.name }));
    return { pages, statusPages: catalog?.statusPages ?? [], httpActions: catalog?.httpActions ?? [] };
  }

  /** The selected tile on each picture, where its lit part is marked
   * (`data-lit`). */
  private selectedTileEls(): HTMLElement[] {
    return [...(this.renderRoot?.querySelectorAll<HTMLElement>(".pe-tile.sel") ?? [])];
  }

  /** Light `part` of the selected tile, or none: an attribute on its box the
   * template never binds, so the next draw keeps it and nothing redraws. */
  private lightHeadPart(part: TileHeadPart | undefined): void {
    const els = this.selectedTileEls();
    if (part === this.headLit && els.every((el) => (part === undefined ? el.dataset["lit"] === undefined : el.dataset["lit"] === part))) return;
    this.headLit = part;
    for (const el of els) {
      if (part === undefined) delete el.dataset["lit"];
      else el.dataset["lit"] = part;
    }
  }

  /** The pointer moved onto something in the tile inspector: the part of the
   * selected tile its settings row stands for lights (`tileHeadPartAt`), none
   * outside the settings. On a row about the off look, the stage shows the
   * tile off (`showOffWhileHovered`). */
  private onInspectorHover = (e: PointerEvent): void => {
    const target = e.target instanceof Element ? e.target : null;
    this.lightHeadPart(tileHeadPartAt(target));
    this.showOffWhileHovered(target?.closest(".ts-sec[data-part=\"whenOff\"]") !== null && target !== null);
  };

  private onInspectorLeave = (): void => {
    this.lightHeadPart(undefined);
    this.showOffWhileHovered(false);
  };

  /** While the pointer is on When it is off, the selected tile's entity is
   * tried as off on the stage, as the Live strip's states are while they are
   * pointed at. */
  private showOffWhileHovered(on: boolean): void {
    const page = this.currentPage();
    const tile = page === undefined || this.selectedTileId === undefined ? undefined : this.tileOn(page, this.selectedTileId);
    const id = tile === undefined || !tileHeadHasEntity(tile) ? undefined : tileEntityId(tile);
    if (on && id !== undefined) {
      if (this.hoverState?.entityId !== id || this.hoverState.state !== "off") this.hoverState = { entityId: id, state: "off" };
      this.offWhileHovered = true;
    } else if (this.offWhileHovered) {
      this.offWhileHovered = false;
      this.hoverState = undefined;
    }
  }

  /** A press on a part of the selected tile: its section, gone to and washed
   * (`TILE_HEAD_GOES_TO`), the first one of them the tile has. */
  private goToHeadPart(part: TileHeadPart): void {
    const to = TILE_HEAD_GOES_TO[part];
    const page = this.currentPage();
    const tile = page === undefined || this.selectedTileId === undefined ? undefined : this.tileOn(page, this.selectedTileId);
    const host = page === undefined || tile === undefined ? undefined : this.tileSettingsHost(page, tile);
    if (host === undefined) return;
    const parts = tileInspectorParts(host).flatMap((g) => g.parts);
    const section = to.sections.find((s) => parts.includes(s));
    if (section !== undefined) this.goToSetting(section, to.within);
  }

  /** The part of the selected tile under a click, from the boxes drawn over
   * it (`renderStageHeadParts`), the last drawn on top; none on the tile's bare
   * ground. */
  private headPartAtClick(button: HTMLElement, e: MouseEvent): TileHeadPart | undefined {
    const boxes = [...button.querySelectorAll<HTMLElement>(".pe-hp[data-head-part]")].reverse();
    const hit = boxes.find((b) => {
      const r = b.getBoundingClientRect();
      return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    });
    return hit?.dataset["headPart"] as TileHeadPart | undefined;
  }

  /**
   * The color of a screen's chip: the one its kind's device wears in the
   * device strip over the stage (`device-colors.ts`), the first device of
   * the kind that shows the page, else the first of the kind in the home.
   * None in a home with no device of the kind.
   */
  private screenColor(screen: WatchScreen): string | undefined {
    const devices = this.linkDevices.filter((d) => d.kind === screen);
    const ref = this.libraryItem;
    const owners = ref === undefined ? [] : (libraryOwners(this.lib.library, ref) ?? []);
    const device = devices.find((d) => owners.some((o) => sameId(o, d.ownerId))) ?? devices[0];
    return device === undefined ? undefined : this.colorOf(device.ownerId);
  }

  /** The inspector's Watch and iPhone chips (`renderTileScreens`), as the
   * device strip's chips: ticked in the kind's color where the tile shows,
   * hollow and grey where it does not, and locked for a kind the screen
   * cannot draw. */
  private tileScreenChips(page: WatchPage, tile: WatchPageTile): TickChip[] {
    return WATCH_SCREENS.map((screen): TickChip => {
      const draws = tileDrawsOn(tile, screen);
      const on = watchScreenTileRect(page, tile, screen) !== undefined;
      const title = tileOnChipTitle(screen, on, draws, this.phonePlatform);
      const word = screenTitleWord(screen, this.phonePlatform);
      const color = on ? this.screenColor(screen) : undefined;
      return {
        ownerId: screen, name: word, device: screen, color, shape: "square", on, hidden: false,
        busy: this.busy, add: false, label: word, title,
        next: !draws || this.busy ? undefined : !on,
        ...(draws ? {} : { stuck: title }),
      };
    });
  }

  /**
   * The tile's "Tile on" line, right under its Name: a Watch chip and an
   * iPhone chip, ticked where the tile shows, each click putting it on that
   * screen or taking it off. A tile is always on at least one screen:
   * taking it off the last one asks "Delete this tile?" in the line's place
   * (`screenOffAsk`), and a yes deletes it from every device. A kind a
   * screen cannot draw has that chip off and locked, its tooltip saying
   * which kind draws it. Nothing on a smart or a map page, or while Watch
   * view is on.
   */
  private renderTileScreens(page: WatchPage, tile: WatchPageTile): TemplateResult | typeof nothing {
    const id = typeof tile.id === "string" ? tile.id : "";
    if (id === "" || isSmartWatchPage(page) || isMapWatchPage(page) || this.editingOff(page)) return nothing;
    const ask = this.screenOffAsk !== undefined && sameWatchId(this.screenOffAsk.tileId, id) ? this.screenOffAsk : undefined;
    if (ask !== undefined) {
      return html`<div class="pe-screen-ask" role="alertdialog" aria-label="Delete this tile?">
        <span>Delete this tile? It is on no other screen.</span>
        <button type="button" class="pe-btn pe-danger" ?disabled=${this.busy} @click=${() => { this.screenOffAsk = undefined; this.deleteTile(id); }}>Delete</button>
        <button type="button" class="pe-btn" @click=${() => { this.screenOffAsk = undefined; }}>Keep</button>
      </div>`;
    }
    const pick = (screen: string, on: boolean) => this.setTileScreen(id, screen as WatchScreen, on);
    return html`<div class="pe-tile-screens" role="group" aria-label=${TILE_ON_TEXT}>
      <span class="lt-lead">${TILE_ON_TEXT}</span>${this.tileScreenChips(page, tile).map((c) => renderTickChip(c, pick))}
    </div>`;
  }

  /** Switch a tile on or off on one screen; off on its last screen asks to
   * delete it instead (`tileOnlyOnScreen`). */
  private setTileScreen(tileId: string, screen: WatchScreen, on: boolean): void {
    const document = this.draft?.document;
    const page = this.currentPage();
    const tile = page === undefined ? undefined : this.tileOn(page, tileId);
    if (document === undefined || page === undefined || tile === undefined || this.busy) return;
    if (!on && tileOnlyOnScreen(page, tile, screen)) {
      this.screenOffAsk = { tileId, screen };
      return;
    }
    this.screenOffAsk = undefined;
    this.edit(setTileOnScreen(document, watchPageId(page), tileId, screen, on));
  }

  /**
   * The first row of the top card (`tile-head.ts`): the way back to the page's
   * settings, the tile's Name, its Tile on chips, how many parts are changed and Reset all,
   * Duplicate, Copy look, Paste look and Delete, and the group line while the
   * tile is in a group. With no host (no draft yet), the way back alone.
   */
  private renderTileStrip(page: WatchPage, tile: WatchPageTile, _pages: readonly WatchPage[], bench = false): TemplateResult {
    // The line the head keeps what is changed and Reset all on.
    const path = html``;
    const host = this.tileSettingsHost(page, tile);
    if (host === undefined) return html`<div class="pe-strip"><div class="ts-head ts-root" role="group" aria-label="Tile"></div></div>`;
    return html`<div class="pe-strip">${renderTileHead(host, {
      path,
      // The live tile is the picture where the Layout section leads.
      ...(bench ? {} : { picture: this.renderLookStateFace(page, tile, undefined, HEAD_TILE_BOX) }),
      below: this.editingOff(page) ? nothing : renderTileGroupLine(host, this.groupActions),
      screens: this.editingOff(page) ? nothing : this.renderTileScreens(page, tile),
    })}</div>`;
  }

  /** The top card's last row: what is changed with Reset all, then
   * Duplicate, Copy look, Paste look and Delete (`renderTileFoot`). */
  private renderTileFootRow(page: WatchPage, tile: WatchPageTile): TemplateResult | typeof nothing {
    const host = this.tileSettingsHost(page, tile);
    if (host === undefined) return nothing;
    const acts = this.tileActs(page, tile);
    const id = typeof tile.id === "string" ? tile.id : "";
    const actions = html`
      <button type="button" class="ghost pe-strip-dup" ?disabled=${acts.dupRefusal !== undefined} title=${acts.dupRefusal ?? "Duplicate the tile"}
        @click=${() => this.duplicateTile()}>Duplicate</button>`;
    const remove = id === "" ? nothing : html`<button type="button" class="ghost pe-strip-del pe-del-tile" ?disabled=${acts.delRefusal !== undefined}
        title=${acts.delRefusal ?? "Delete the tile from every device (Delete or Backspace)"} @click=${() => this.deleteTile(id)}>Delete tile</button>`;
    return renderTileFoot(host, { actions, remove });
  }

  /**
   * The selected tile as the picture being edited draws it: the picture the
   * handles are on (`clickedScreen`), or the other when the tile is not on
   * that one, on the device that picture's title names, with that screen's
   * own places (`screenDrawnPage`). While a resize runs, the shape the handle
   * asks for. The tile comes back with those places in its fields, the
   * arrangement a part drag asks for and any choice being tried. Undefined
   * for a tile with no place on either. With `only`, that picture alone.
   */
  private selectedTilePicture(page: WatchPage, tile: WatchPageTile, only?: WatchScreen): SelectedTilePicture | undefined {
    const g = this.gesture;
    const raw = g?.kind === "resize" && g.started && g.preview !== undefined ? g.preview.page : page;
    const id = tileIdOf(tile);
    const clicked = this.clickedScreen;
    for (const kind of only === undefined ? [clicked, otherWatchScreen(clicked)] : [only]) {
      const owner = this.pictureOwnerOf(kind);
      const phone = kind === this.previewKind ? this.phoneLayoutOf(undefined, raw)
        : kind === "iphone" ? phonePagesLayout(phoneModelForScreenSize(owner?.screen_size, owner?.platform), { look: phonePageLookOf(undefined), titleRow: phoneTopRowTakesRoom(undefined, phonePageShowsTitle(raw)) })
        : undefined;
      const screen = phone !== undefined ? phonePagesScreen(phone) : (caseForScreenSize(owner?.screen_size) ?? REFERENCE_CASE).screen;
      const appVersion = this.screenLookVersion(kind);
      const sideInset = watchPreviewSideInset({ ...(phone === undefined ? {} : { phone }), page: raw, appVersion });
      const shown = screenDrawnPage(raw, kind);
      const layout = watchPreviewLayout(shown, screen, { flat: true, sideInset });
      const placed = layout.tiles.find((t) => t.tile === tile) ?? layout.tiles.find((t) => sameWatchId(tileIdOf(t.tile), id));
      if (placed === undefined || !(placed.width > 0 && placed.height > 0)) continue;
      const tried = watchTriedTile(this.uiState, id);
      const here = tileGeometry(placed.tile);
      const drawn = tried !== undefined
        ? { ...tried, gridCol: here.col, gridRow: here.row, colSpan: here.colSpan, rowSpan: here.rowSpan }
        : g?.kind === "part" && sameWatchId(g.tileId, id) ? withArrange(placed.tile, g.arrange) : placed.tile;
      return { kind, shown, screen, phone, appVersion, layout, placed, drawn };
    }
    return undefined;
  }

  /** What `selectedTilePicture`'s tile is drawn with at `scale`: the stage's
   * states, symbols and renders, with that picture's page, device and look.
   * The other kind's picture reads no device settings (`companionInput`). */
  private selectedTileInput(page: WatchPage, picture: SelectedTilePicture, scale: number): WatchPagePreviewInput {
    const pages = this.draft === undefined ? [page] : watchPagesOf(this.contextPages(this.draft.document));
    const { phone: _phone, ...rest } = this.previewInput(picture.shown, pages, picture.screen, scale);
    return {
      ...rest,
      appVersion: picture.appVersion,
      ...(picture.phone === undefined ? {} : { phone: picture.phone }),
      ...(picture.kind === this.previewKind ? {} : { behavior: undefined }),
    };
  }

  /**
   * The selected tile's parts on the stage as boxes over it, to light from a
   * settings row under the pointer (`onInspectorHover`) and to find a press on
   * (`headPartAtClick`), where One Look lays them out (`tileHeadPartRects`).
   * They take no pointer: the press is the tile's, which also drags it.
   */
  private renderStageHeadParts(tile: WatchPageTile, cell: { width: number; height: number }, input: WatchPagePreviewInput, unit: number, s: number): TemplateResult | typeof nothing {
    if (this.gesture?.started === true) return nothing;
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

  /**
   * The Arrangement section's live tile: the selected tile as large as fits
   * `ARRANGE_TILE_W` by `ARRANGE_TILE_H`, drawn as the stage draws it (Live
   * preview, a state tried), with its parts as boxes to pick and drag, as on
   * the stage, only larger. An iPhone tile whose size gives it a layout of few
   * parts is drawn from what it draws now (`arrangeStartFor`), so it has parts
   * to grab; nothing is written until one moves. Nothing while another drag
   * runs, or for a tile with no place.
   */
  private renderArrangePicture(page: WatchPage, tile: WatchPageTile): TemplateResult | typeof nothing {
    this.layoutArrange = undefined;
    const g = this.gesture;
    const free = this.oneLookOn(watchPageId(page)) && !this.multiPicked && !this.editingOff(page)
      && !(g?.started === true && g.kind !== "part");
    if (!free) return nothing;
    // The picture being edited, or the other where only that one can place
    // the parts: a short watch tile keeps its row, and its iPhone tile moves.
    const id = tileIdOf(tile);
    let shown: { picture: SelectedTilePicture; input: WatchPagePreviewInput; s: number; stage: ArrangeStageParts | undefined; start: TileArrange | undefined } | undefined;
    for (const kind of [this.clickedScreen, otherWatchScreen(this.clickedScreen)]) {
      const picture = this.selectedTilePicture(page, tile, kind);
      if (picture === undefined) continue;
      const { placed, layout, drawn } = picture;
      const s = Math.min(ARRANGE_TILE_W / placed.width, ARRANGE_TILE_H / placed.height, ARRANGE_TILE_MAX_SCALE);
      const input = this.selectedTileInput(page, picture, s);
      const cell = { width: placed.width, height: placed.height };
      const start = kind === "iphone" && watchTileArrange(drawn) === undefined ? arrangeStartFor(watchTileOneLookModel(drawn, cell, input, layout.unit)) : undefined;
      const stage = arrangeStageParts(start === undefined ? drawn : withArrange(drawn, start), cell, input, layout.unit);
      if (shown === undefined || (shown.stage === undefined && stage !== undefined)) shown = { picture, input, s, stage, start };
      if (stage !== undefined) break;
    }
    if (shown === undefined) return nothing;
    const { picture, input, s, stage, start } = shown;
    const { layout, placed, drawn } = picture;
    this.layoutArrange = stage === undefined ? undefined : { tileId: id, stage, scale: s, ...(start === undefined ? {} : { base: start }) };
    return html`<span class="pe-head-tile ${stage === undefined ? "" : "arr"}" style=${`width:${Math.round(placed.width * s)}px;height:${Math.round(placed.height * s)}px`}>${
      renderWatchTileFace(start === undefined ? drawn : withArrange(drawn, start), { width: placed.width, height: placed.height }, input, layout.unit)}${stage === undefined ? nothing : html`${this.renderArrangeGrid(stage, s)}${this.renderPartBoxes(id, stage, s, start)}`}</span>`;
  }

  /** Under the section's live tile: the words its entity can say, to see how
   * each fits, as the states to try under the stage do and shared with them.
   * Nothing for an entity with no known set of words. */
  private renderArrangeStates(tile: WatchPageTile): TemplateResult | typeof nothing {
    const entityId = tileEntityId(tile);
    if (entityId === "" || this.multiPicked || isVirtualTileKind(tileKind(entityId))) return nothing;
    const real = this.hass?.states?.[entityId];
    const override = this.testStates.get(entityId);
    const control = testControlFor(entityId, real, override);
    if (control.kind !== "choice") return nothing;
    const name = watchPreviewTileLabel(tile, { states: this.previewStates(), pages: this.draft === undefined ? [] : watchPagesOf(this.draft.document), catalog: this.pickerCatalog })
      || tileKindLabel(tileKind(entityId));
    return this.renderStateChips(entityId, name, control.options, real?.state, override);
  }

  /** The tile as the iPhone's picture draws it, with no layout of its own, for
   * Custom to start from (`arrangeStartFor`). */
  private arrangePhoneModel(page: WatchPage, tile: WatchPageTile): OneLookPreviewModel | undefined {
    const picture = this.selectedTilePicture(page, tile, "iphone");
    if (picture === undefined) return undefined;
    const { layout, placed, drawn } = picture;
    return watchTileOneLookModel(drawn, { width: placed.width, height: placed.height }, this.selectedTileInput(page, picture, 1), layout.unit);
  }

  /**
   * A look's card in the Layout section: the selected tile drawn small with
   * `make` over it. While a drag runs the card it drew before stands, so a
   * drag does not draw five more tiles on every move.
   */
  private renderArrangeLookPicture(page: WatchPage, tile: WatchPageTile, key: string, make: (tile: WatchPageTile) => WatchPageTile): TemplateResult | typeof nothing {
    const cacheKey = `${tileIdOf(tile)}:${key}`;
    if (this.gesture?.started === true) {
      const kept = this.arrangeLookPictures.get(cacheKey);
      if (kept !== undefined) return kept;
    }
    const picture = this.selectedTilePicture(page, tile);
    if (picture === undefined) return nothing;
    const { layout, placed, drawn } = picture;
    const s = Math.min(ARRANGE_LOOK_W / placed.width, ARRANGE_LOOK_H / placed.height, HEAD_TILE_MAX_SCALE);
    const input = this.selectedTileInput(page, picture, s);
    const cell = { width: placed.width, height: placed.height };
    const out = html`<span class="pe-head-tile" style=${`width:${Math.round(placed.width * s)}px;height:${Math.round(placed.height * s)}px`}>${
      renderWatchTileFace(make(drawn), cell, input, layout.unit)}</span>`;
    this.arrangeLookPictures.set(cacheKey, out);
    return out;
  }

  /**
   * The selected tile drawn small in `state`, for the Look card's strip of
   * states; in the state the previews show when `state` is undefined. As a
   * look's card, the one drawn before stands while a drag runs.
   */
  private renderLookStateFace(page: WatchPage, tile: WatchPageTile, state: string | undefined, box: { width: number; height: number } = { width: LOOK_STATE_W, height: LOOK_STATE_H }): TemplateResult | typeof nothing {
    const cacheKey = `${tileIdOf(tile)}:state:${state ?? ""}:${box.width}x${box.height}`;
    if (this.gesture?.started === true) {
      const kept = this.arrangeLookPictures.get(cacheKey);
      if (kept !== undefined) return kept;
    }
    const picture = this.selectedTilePicture(page, tile);
    if (picture === undefined) return nothing;
    const { layout, placed, drawn } = picture;
    const s = Math.min(box.width / placed.width, box.height / placed.height, HEAD_TILE_MAX_SCALE);
    const base = this.selectedTileInput(page, picture, s);
    const id = tileEntityId(tile);
    const entity = base.states?.[id];
    // The tile's own look is the one it has lit, whatever state the previews
    // hold: Home Assistant's own state for it, drawn as on.
    const live = this.hass?.states?.[id];
    const rest = new Set(base.testedIds ?? []);
    rest.delete(id);
    const own: WatchPagePreviewInput = { ...base, stateMode: "all-on", testedIds: rest, states: live === undefined ? base.states : { ...base.states, [id]: live } };
    const input: WatchPagePreviewInput = id === "" ? base : state === undefined ? own : {
      ...base,
      states: { ...base.states, [id]: entity !== undefined ? { ...entity, state } : { entity_id: id, state, attributes: {}, last_changed: "", last_updated: "" } },
      testedIds: new Set([...(base.testedIds ?? []), id]),
    };
    const out = html`<span class="pe-head-tile" style=${`width:${Math.round(placed.width * s)}px;height:${Math.round(placed.height * s)}px`}>${
      renderWatchTileFace(drawn, { width: placed.width, height: placed.height }, input, layout.unit)}</span>`;
    this.arrangeLookPictures.set(cacheKey, out);
    return out;
  }

  // ── going to a section ─────────────────────────────────────────────────

  /** The tile inspector's settings as drawn now, or null. */
  private inspectorGroupsEl(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>(".pe-tile-insp .ts-insp") ?? null;
  }

  /**
   * Go to the section of a part of the selected tile: the section
   * scrolled into view inside the inspector's own scroll, washed amber for a
   * moment (not with reduced motion), and the section's first control
   * focused. With `within`, the element of the section it picks (the State
   * section's bar card) is the one gone to.
   */
  private goToSetting(part: string, within?: (section: HTMLElement) => HTMLElement | null, again = true): void {
    const groups = this.inspectorGroupsEl();
    const found = groups?.querySelector<HTMLElement>(`.ts-sec[data-part="${part}"]`) ?? null;
    if (groups === null) return;
    if (found === null || found.closest?.(".ff-b[hidden]")) {
      // Open its section before scrolling to the control.
      if (!again || this.selectedTileId === undefined) return;
      openTileFoldOf(this.uiState, part as TileInspectorPart);
      this.requestUpdate();
      void this.updateComplete.then(() => this.goToSetting(part, within, false));
      return;
    }
    const section = within?.(found) ?? found;
    const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    section.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" });
    if (this.findFlash !== undefined) {
      clearTimeout(this.findFlash.timer);
      this.findFlash.el.classList.remove("pe-found");
    }
    if (!reduced) {
      // Off and on again, so a second go to the same section washes again.
      void section.offsetWidth;
      section.classList.add("pe-found");
      this.findFlash = { el: section, timer: setTimeout(() => { section.classList.remove("pe-found"); this.findFlash = undefined; }, FIND_FLASH_MS) };
    }
    const control = section.querySelector<HTMLElement>(
      "input:not([type=hidden]):not(:disabled), select:not(:disabled), textarea:not(:disabled), button:not(:disabled):not(.ts-sec-reset), [tabindex]:not([tabindex='-1'])",
    );
    control?.focus({ preventScroll: true });
  }

  /** The tile settings' host for the selected tile, or undefined with no
   * host for the page or a tile with no id. */
  private tileSettingsHost(page: WatchPage, tile: WatchPageTile): TileSettingsHost | undefined {
    const host = this.editorHost(page);
    const tileId = tileIdOf(tile);
    if (host === undefined || tileId === "") return undefined;
    // Live as the host's own fields are: the tile as the page has it when
    // read, the one drawn once it is gone; looked up again only when the
    // page moved.
    let seen: { page: WatchPage; tile: WatchPageTile } | undefined;
    return extendHost(host, {
      undoEdit: () => () => this.undo(),
      templatePicture: () => (device: "watch" | "iphone" | undefined, maxWidth: number, maxHeight: number) => this.templatePicture(host.page, tileId, device, maxWidth, maxHeight),
      tileId: () => tileId,
      tile: () => {
        const now = host.page;
        if (seen?.page !== now) seen = { page: now, tile: this.tileOn(now, tileId) ?? tile };
        return seen.tile;
      },
    });
  }

  /** The selected template tile as a device draws it, for the template editor. */
  private templatePicture(page: WatchPage, tileId: string, device: "watch" | "iphone" | undefined, maxWidth: number, maxHeight: number): TemplateTilePicture | undefined {
    const tile = this.tileOn(page, tileId);
    const picture = tile === undefined ? undefined : this.selectedTilePicture(page, tile, device);
    if (picture === undefined) return undefined;
    const { layout, placed, drawn } = picture;
    const s = Math.min(maxWidth / placed.width, maxHeight / placed.height, HEAD_TILE_MAX_SCALE);
    const input = this.selectedTileInput(page, picture, s);
    const cell = { width: placed.width, height: placed.height };
    const look = watchTemplateTileLook(drawn, input);
    return {
      device: picture.kind === "iphone" ? "iphone" : "watch",
      face: html`<span class="pe-head-tile" style=${`width:${Math.round(placed.width * s)}px;height:${Math.round(placed.height * s)}px`}>${renderWatchTileFace(drawn, cell, input, layout.unit)}</span>`,
      textScale: watchTemplateTextScale(drawn, cell.width, cell.height, input, layout.unit),
      rowLimit: watchTemplateRowLimit(drawn),
      stale: look.kind === "error" || (look.kind === "text" && look.pending),
    };
  }

  /** The Add tile view, in the settings column in place of the page's or a
   * tile's settings, so both pictures stay in view (`add-tile.ts`). Its
   * head and body are the module's; the editor gives it the pictures' frame
   * and the draft's undo. */
  private renderAddTileView(): TemplateResult | typeof nothing {
    const page = this.currentPage();
    const host = this.editorHost(page);
    if (page === undefined || host === undefined) return nothing;
    const selectedTile = (): WatchPageTile | undefined => {
      const id = this.selectedTileId;
      return id === undefined ? undefined : this.tileOn(host.page, id);
    };
    const close = () => { this.addTileOpen = false; };
    const frame = (sample: WatchPage, only?: WatchScreen) => this.addPictureFrame(sample, only);
    const undo = () => this.undo();
    const addHost: AddTileViewHost = extendHost(host, {
      tileId: () => (selectedTile() === undefined ? undefined : this.selectedTileId),
      tile: selectedTile,
      phoneTiles: () => this.phoneTilesGroup(watchPageId(page)),
      close: () => close,
      pictureFrame: () => frame,
      pictureKey: () => `${this.clickedScreen}:${this.previewKind}:${this.liveStates}:${this.watchId ?? ""}`,
      undo: () => undo,
    });
    return renderAddTile(addHost);
  }

  /** The frame the Add tile view's pictures draw a sample page in: its
   * tiles placed for the screen last clicked, or for `only`, and the
   * stage's own states, symbols and renders to draw them with. Laid out as
   * `selectedTilePicture` lays a tile's page out, with no drag's part. */
  private addPictureFrame(page: WatchPage, only?: WatchScreen): AddTilePictureFrame | undefined {
    const kind = only ?? this.clickedScreen;
    const owner = this.pictureOwnerOf(kind);
    const phone = kind === this.previewKind ? this.phoneLayoutOf(undefined, page)
      : kind === "iphone" ? phonePagesLayout(phoneModelForScreenSize(owner?.screen_size, owner?.platform), { look: phonePageLookOf(undefined), titleRow: phoneTopRowTakesRoom(undefined, phonePageShowsTitle(page)) })
      : undefined;
    const screen = phone !== undefined ? phonePagesScreen(phone) : (caseForScreenSize(owner?.screen_size) ?? REFERENCE_CASE).screen;
    const appVersion = this.screenLookVersion(kind);
    const shown = screenDrawnPage(page, kind);
    const layout = watchPreviewLayout(shown, screen, { flat: true, sideInset: watchPreviewSideInset({ ...(phone === undefined ? {} : { phone }), page, appVersion }) });
    if (layout.tiles.length === 0) return undefined;
    const pages = this.draft === undefined ? [page] : watchPagesOf(this.contextPages(this.draft.document));
    return {
      layout,
      input: (scale: number) => {
        const { phone: _phone, ...rest } = this.previewInput(shown, pages, screen, scale);
        return {
          ...rest,
          appVersion,
          ...(phone === undefined ? {} : { phone }),
          ...(kind === this.previewKind ? {} : { behavior: undefined }),
        };
      },
    };
  }

  /**
   * How the Add tile dialog's "iPhone only" group shows for a page
   * (`watchPhoneTilesGroup`): from the Preview on device and the devices
   * that pick the page, as the library has them. Each watch carries the app
   * version it reported, for the version gate.
   */
  private phoneTilesGroup(pageId: string): WatchPhoneTilesGroup {
    // Such a tile lands on the iPhone's screen whichever picture is edited,
    // so the group is open while the iPhone's picture is drawn or an iPhone
    // shows the page.
    const pickers = this.pagePickers(pageId);
    const page = this.currentPage();
    const iphone = pickers.some((p) => p.kind === "iphone") || (page !== undefined && sameWatchId(watchPageId(page), pageId) && this.shownScreens(page).includes("iphone"));
    return watchPhoneTilesGroup(iphone ? "iphone" : this.device, pickers);
  }

  /** The devices that pick a page, as the library has them, each with the
   * app version it reported. */
  private pagePickers(pageId: string): WatchPhoneTilesPicker[] {
    const lib = this.lib.library;
    const owners = new Set((lib === undefined ? [] : devicesFor(lib, "pages", pageId)).map((o) => o.toUpperCase()));
    return this.linkDevices
      .filter((d) => owners.has(d.ownerId.toUpperCase()))
      .map((d) => ({
        kind: d.kind,
        name: d.name,
        version: gateVersion(this.ownerList.find((o) => sameId(o.owner_watch_id, d.ownerId))) ?? null,
      }));
  }

  /**
   * Whether the tile settings speak for One Look on a page: every device
   * that picks it draws One Look (`oneLookForEvery`), since a tile's settings
   * are one set for all of them, and a device on an older app still draws
   * what One Look greys. A page on no device yet goes by the device it is
   * previewed on, whose version may be unknown too.
   */
  private oneLookOn(pageId: string): boolean {
    const versions = this.pagePickers(pageId).map((p) => p.version);
    if (versions.length > 0) return oneLookForEvery(versions);
    const preview = this.watchId === undefined ? undefined : this.ownerList.find((o) => sameId(o.owner_watch_id, this.watchId!));
    return oneLookForEvery(preview === undefined ? [] : [gateVersion(preview) ?? null]);
  }

  /** On a smart page, its Rules cards (`smart-settings.ts`): the Rules card,
   * the selected rule's Header and its style. */
  private renderRulesCard(page: WatchPage): TemplateResult | typeof nothing {
    if (!isSmartWatchPage(page)) return nothing;
    const host = this.editorHost(page);
    return host === undefined ? nothing : renderSmartRulesCard(host);
  }

  // ── questions ──────────────────────────────────────────────────────────

  /** The save question: the Speak and Assist tiles on the pages changed
   * since `base` that have no speakers, in the phone's words. An edit that
   * fixes every tile while it is open leaves nothing to ask: the dialog then
   * says so and still saves. */
  private renderSaveAsk(document: WatchPagesDocument, base: WatchPagesDocument): TemplateResult {
    const warning = watchSaveSpeakerWarning(document, this.voiceDefaults, base);
    const pages = watchPagesOf(document);
    const states = this.hass?.states;
    const speaker = (id: string) => {
      const name = states?.[id]?.attributes?.friendly_name;
      return typeof name === "string" && name.trim() !== "" ? name : watchObjectName(id);
    };
    return html`<dialog class="pe-ask" aria-labelledby="pe-save-title"
      @close=${() => { this.saveAsk = false; }}>
      <h3 id="pe-save-title">${warning?.title ?? "Save"}</h3>
      ${warning === undefined
        ? html`<p>Every Speak and Assist tile has its speakers now.</p>`
        : html`${warning.messages.map((m) => html`<p>${m}</p>`)}
          <ul class="pe-ask-list">${warning.tiles.map((t) => {
            const label = tileLabel(t.tile, states, pages);
            return html`<li><b>${watchPageName(t.page)}</b>: ${tileKindLabel(tileKind(tileEntityId(t.tile)))}${label !== "" ? ` "${label}"` : ""}</li>`;
          })}</ul>
          ${warning.fallback.length > 0
            ? html`<p class="pe-muted">Until then Choose Speakers tiles use the default speakers: ${warning.fallback.map(speaker).join(", ")}.</p>`
            : nothing}
          ${warning.chooseOnWatch !== undefined ? html`<p class="pe-muted">${warning.chooseOnWatch}</p>` : nothing}`}
      <div class="pe-ask-foot">
        <button class="pe-btn" @click=${() => this.closeAsk()}>${warning?.cancel ?? "Cancel"}</button>
        <button class="pe-btn pe-primary" @click=${() => void this.save(true)}>${warning?.saveAnyway ?? "Save"}</button>
      </div>
    </dialog>`;
  }

  // The panel's form rules first, so the field rows of `editors.ts` look as
  // they do in the panel; then the complication editor's chrome
  // (`editor-chrome.ts`: the top bar, the columns, the left cards and their
  // rows, the canvas card, the inspector); this element's own rules come
  // after and win the ties. The two modules' rules come last, so a module can
  // size its own parts of this element (its dialog, say) without outranking
  // anything.
  static override styles = [formStyles, chromeTokens, topBarStyles, columnStyles, leftCardStyles, rowListStyles, canvasStyles, inspectorStyles, watchPagePreviewStyles, watchFrameStyles, phoneFrameStyles, libraryTicksStyles, pageFrameStyles, newItemDialogStyles, copyDialogStyles, sharePageDialogStyles, css`
    /* A column; --cf-pad is the padding the sticky top reaches through to
       sit edge to edge. */
    :host {
      display: flex;
      flex-direction: column;
      flex: 1 1 auto;
      min-height: 0;
      overflow: auto;
      container-type: inline-size;
      --cf-pad: 16px;
      padding: var(--cf-pad);
      /* A tile or field brought into view lands under the sticky top. */
      scroll-padding-top: var(--pe-top-h, 0px);
      color: var(--wa-ink);
      background: var(--wa-bg);
      font-size: 14px;
    }
    * { box-sizing: border-box; }
    svg.ui-icon { width: 14px; height: 14px; display: block; flex: none; }
    h2, h3, p { margin: 0; }

    /* The top bar, and a note under it while there is one, stay at the top
       of the editor: one block, sticky to the host's top edge and edge to
       edge, on the host's own background so the editor scrolls under it. Above the cards and their menus; the
       dialogs are modal, in the top layer, above it. Its measured height is
       --pe-top-h on the host (measureTop). */
    .pe-top {
      flex: none; display: flex; flex-direction: column;
      position: sticky; top: calc(-1 * var(--cf-pad, 16px)); z-index: 7;
      margin: calc(-1 * var(--cf-pad, 16px)) calc(-1 * var(--cf-pad, 16px)) 0;
      padding: 0 0 10px;
      background: var(--wa-bg);
    }
    h2 { font-size: 20px; font-weight: 650; }
    h3 { font-size: 13px; font-weight: 650; text-transform: uppercase; letter-spacing: .04em; color: var(--wa-muted); }
    /* The browser's own monospace, not the shared sheet's family. */
    code { font-family: monospace; font-size: 12px; overflow-wrap: anywhere; }
    .pe-muted { color: var(--wa-muted); font-size: 13px; }
    .pe-warn { color: var(--wa-amber); font-size: 13px; font-weight: 600; }

    .pe-top > .pe-note { margin: 10px var(--cf-pad, 16px) 0; }

    .pe-note {
      display: flex; align-items: center; gap: 10px; margin-bottom: 12px; padding: 10px 12px;
      border-radius: var(--wa-r-md, 12px); border: 1px solid var(--wa-line); background: var(--wa-card); font-size: 13px;
    }
    .pe-note > span { flex: 1; min-width: 0; }
    .pe-note.ok { border-color: color-mix(in srgb, var(--wa-green) 40%, transparent); }
    .pe-note.warn { border-color: var(--wa-amber-line); background: var(--wa-amber-bg); }
    .pe-note.err { border-color: color-mix(in srgb, var(--wa-need) 45%, transparent); }
    .pe-link { border: 0; background: none; padding: 0; color: var(--wa-accent); font: inherit; font-size: 13px; cursor: pointer; }
    .pe-link:focus-visible { outline: none; box-shadow: var(--wa-ring); border-radius: 4px; }

    .pe-empty {
      display: flex; flex-direction: column; align-items: flex-start; gap: 8px; max-width: 560px;
      padding: 20px; border: 1px solid var(--wa-line); border-radius: var(--wa-r-lg, 16px); background: var(--wa-card);
    }

    /* Two columns, the canvas card and the inspector, under the page's head:
       the editor is one viewport tall and never scrolls as a whole. Each
       column scrolls in its own box, so every card stays on screen (Jesse,
       2026-10-23: two scroll bars, one inside the other, read as broken).
       No gutter: neither column is dragged wider. The inspector takes up to
       62% of the editor (at most 2200px) while the stage keeps at least
       640px, and keeps that width whether it shows a tile or the page, so
       picking a tile never moves the stage; its cards stand in as many
       columns as that width holds, by container queries on the column. On
       a screen about 3800px wide that is 2200px, room for a tile's four
       groups side by side (1560px and up), and the stage, which fits the
       device to its height, keeps about 1500px. That is only the first
       draw's width: --pe-insp-col on the layout gives the settings one side
       card's width (PAGE_INSPECTOR_WIDTH), and a dragged width wins. */
    /* Its own layer under the sticky top (.pe-top, z-index 7): the stage's
       dock (z-index 8) and the stage's floating bits scrolled over the top
       bar on a phone, where the editor scrolls as one page. */
    .layout.pe-layout { padding: 0; align-items: stretch; isolation: isolate; }
    .layout.pe-layout.pe-wide {
      grid-template-columns: minmax(0, 1fr) 8px var(--pe-insp-col, clamp(340px, max(38%, min(62%, 100% - 640px)), 2200px)); column-gap: 0;
      flex: 1 1 0; min-height: 0; overflow: hidden;
    }
    .layout.pe-layout.cols-1 { flex: none; min-height: auto; overflow: visible; }
    .pe-layout.pe-wide > .column.inspector { overflow-y: auto; overscroll-behavior: contain; }
    /* The canvas card fills its column: the dock stays put, and only the
       devices scroll above it, each page in its own frame, or the stage with
       Full page, so a long page can still be dragged down its length.
       The column itself
       scrolls only on a screen too short for the card. The stage's body is
       as tall as the column leaves it whatever it holds (a basis of 0), so
       Fit can fill it without the drawing ever growing the box it fits. */
    .pe-layout.pe-wide > .column.canvas { overflow-y: auto; overflow-x: hidden; scrollbar-width: thin; overscroll-behavior: contain; }
    .pe-layout.pe-wide > .column.canvas > .card.canvas-card.pe-canvas { flex: 1 1 0; min-height: 420px; }
    .pe-layout.pe-wide .pe-canvas > :not(.pe-stage-area) { flex: none; }
    .pe-layout.pe-wide .pe-stage-area { flex: 1 1 0; min-height: 0; }
    .pe-layout.pe-wide .pe-stage-body { flex: 1 1 0; min-height: 0; overflow-y: auto; scrollbar-width: thin; overscroll-behavior: contain; }
    .pe-layout.pe-wide .pe-stage-area > :not(.pe-stage-body) { flex: none; }
    /* Beside the settings the two pictures stay in one row: Fit shrinks them
       to the stage's width, and only the words under them could have pushed
       one below the other. So a side narrows to its device at the least, and
       its words wrap. */
    .pe-layout.pe-wide .lib-duo { flex-wrap: nowrap; justify-content: safe center; }
    .pe-layout.pe-wide .lib-duo-side { min-width: min-content; }
    /* The Screen 1 mark stands outside its device, 49px past its outer edge.
       A side holds that room, so the stage's edge never cuts the mark. */
    .pe-layout.pe-wide .lib-duo-side.watch { padding-left: 49px; }
    .pe-layout.pe-wide .lib-duo-side.iphone { padding-right: 49px; }
    .pe-layout.pe-wide .lib-duo-side:only-child { padding-inline: 49px; }
    .pe-layout.pe-wide .pe-screen-title { white-space: normal; }
    /* Each picture stands in a frame (.pe-frame) and its page scrolls inside
       it. Beside the settings the frame is as tall as the stage leaves it:
       the row of pictures fills the stage's height, each side is held to
       it, and the frame gives way to the lines under it, which keep their
       height. Fit sizes one screen of the device to that frame
       (STAGE_LINES_ROOM), and a zoom changes the drawing, never the frame.
       The frame reaches into its side's room for the Screen 1 mark, so its
       sideways clip never cuts the mark. With Full page each picture
       is as tall as its page and the stage scrolls. */
    .pe-layout.pe-wide .lib-duo.pe-framed { align-self: stretch; align-items: flex-start; }
    .pe-layout.pe-wide .lib-duo.pe-framed > .lib-duo-side { max-height: 100%; min-height: 0; }
    .pe-layout.pe-wide .lib-duo-side > * { flex: none; }
    .pe-layout.pe-wide .lib-duo.pe-framed .pe-frame {
      position: relative; flex: 0 1 auto; min-height: 160px; overflow: hidden auto; overscroll-behavior: contain;
      scrollbar-width: thin; scrollbar-color: var(--wa-line-strong) transparent;
    }
    .pe-layout.pe-wide .lib-duo-side.watch > .pe-frame { margin-left: -64px; padding-left: 64px; }
    .pe-layout.pe-wide .lib-duo-side.iphone > .pe-frame { margin-right: -64px; padding-right: 64px; }
    .pe-layout.pe-wide .lib-duo-side:only-child > .pe-frame { margin-inline: -64px; padding-inline: 64px; }
    /* While more of the page is below the frame's foot, the foot fades out. */
    .pe-frame[data-more] {
      -webkit-mask-image: linear-gradient(to bottom, #000 calc(100% - 64px), transparent);
      mask-image: linear-gradient(to bottom, #000 calc(100% - 64px), transparent);
    }
    /* Full page applies to all visible previews. */
    .pe-whole-btn {
      display: inline-flex; align-items: center; gap: 6px; height: 30px; margin: 0; padding: 0 12px;
      border: 0; border-radius: 999px; background: transparent; color: var(--wa-muted);
      font: inherit; font-size: 13.5px; font-weight: 500; white-space: nowrap; cursor: pointer;
    }
    .pe-whole-btn:hover { background: var(--wa-hover); color: var(--wa-ink); }
    .pe-whole-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    /* A device on the stage. The watch has band stubs that fade out, and each
       device a quiet mark on its outer side where its first screen ends, in
       place of the dashed line across the tiles. */
    .pe-device { position: relative; display: flex; flex: none; isolation: isolate; }
    .pe-device.watch { padding-block: var(--pe-band, 0px); }
    .pe-device > .wa-watch, .pe-device > .wa-phone { z-index: 1; }
    .pe-device.watch::before, .pe-device.watch::after {
      content: ""; position: absolute; z-index: 0; left: 20%; right: calc(20% + var(--pe-crown, 0px));
      height: calc(var(--pe-band, 0px) + 14px); pointer-events: none;
    }
    .pe-device.watch::before { top: 0; border-radius: 6px 6px 0 0; background: linear-gradient(to top, var(--wa-art-case, #2b2f3d) 45%, transparent); }
    .pe-device.watch::after { bottom: 0; border-radius: 0 0 6px 6px; background: linear-gradient(to bottom, var(--wa-art-case, #2b2f3d) 45%, transparent); }
    .pe-device .wp-fold { visibility: hidden; }
    .pe-screen-end {
      position: absolute; z-index: 2; display: flex; align-items: center; gap: 4px; transform: translateY(-50%);
      font-size: 10.5px; line-height: 1; white-space: nowrap; color: var(--wa-muted);
    }
    .pe-screen-end[hidden] { display: none; }
    .pe-screen-end > b { font-weight: 500; }
    .pe-screen-end > i { display: block; width: 10px; height: 1px; background: currentColor; }
    .pe-device.watch > .pe-screen-end { right: calc(100% - 7px); flex-direction: row-reverse; }
    .pe-device.iphone > .pe-screen-end { left: calc(100% - 7px); }
    .pe-screen-title > svg.ui-icon { width: 13px; height: 13px; margin-right: 4px; vertical-align: -2px; }
    .lib-duo-side.watch .pe-screen-title > svg.ui-icon { color: var(--wa-hue-purple); }
    .lib-duo-side.iphone .pe-screen-title > svg.ui-icon { color: var(--wa-hue-pink); }
    /* One column under 800px (PE_STACK_WIDTH): the stage, then the
       settings, and the editor scrolls as one page. Beside each other there
       the stage and four groups of settings were both too narrow. Nothing
       sticks there: a sticky inspector slid over what was under it and took
       its clicks. The selectors are as strong as the wide rules, so they win;
       .cols-1 is the same width as the element measures it. */
    @container (max-width: 800px) {
      .layout.pe-layout { grid-template-columns: minmax(0, 1fr); }
      .pe-layout > .column.canvas, .pe-layout > .column.inspector {
        grid-column: auto; position: static; max-height: none; overflow: visible;
      }
      .pe-layout > .column.canvas { order: 1; }
      .pe-layout > .column.inspector { order: 2; }
      .pe-layout > .gutter { display: none; }
    }
    .layout.pe-layout.cols-1 { grid-template-columns: minmax(0, 1fr); }
    .layout.pe-layout.cols-1 > .column.canvas, .layout.pe-layout.cols-1 > .column.inspector {
      grid-column: auto; position: static; max-height: none; overflow: visible;
    }


    /* A page's picture: one screen of the device, in its corners. */
    .pe-pic {
      position: relative; display: block; flex: none; overflow: hidden;
      box-shadow: 0 0 0 1px var(--wa-line-strong);
    }
    .pe-pic.pe-pic-smart { display: grid; place-items: center; color: rgba(255, 255, 255, .7); }
    .pe-pic-smart svg.ui-icon { width: 16px; height: 16px; }
    .pe-thumb-tile { position: absolute; overflow: hidden; pointer-events: none; }
    /* A picked tile's thumb is the tile alone, in its own shape and corners. */
    .layer .thumb.pe-thumb { position: relative; }
    .layer .thumb.pe-tile-thumb:not(.empty) { background: none; border-radius: 0; overflow: visible; }
    .pe-icon-btn {
      display: inline-flex; align-items: center; justify-content: center; flex: none; width: 28px; height: 28px; padding: 0;
      border: 0; border-radius: 999px; background: none; color: var(--wa-muted); cursor: pointer;
    }
    .pe-icon-btn:hover { background: var(--wa-panel); color: var(--wa-ink); }
    .pe-icon-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .pe-icon-btn.off { color: var(--wa-amber); }
    .pe-icon-btn svg.ui-icon { width: 16px; height: 16px; }

    /* The canvas card: the complication editor's head, dotted stage, tool
       strip and values bar. Its stage is not the fitted box of a face but
       the watch at a set scale, as tall as the page: the stage grows with
       it and the editor scrolls. */
    .column.canvas > .card.canvas-card.pe-canvas { min-height: 0; flex: none; }
    /* The lit stage's edge in Pages' hue, Home's Pages door. */
    .canvas-card.pe-canvas { --wa-stage-hue: var(--wa-hue-green); }
    .card.canvas-card.pe-no-page { min-height: 0; padding: 24px; }

    /* An instant hint under a switch (the stage tools' Live preview), from
       its data-tip, shown the moment the pointer is on it or it holds focus. */
    .pe-tip { position: relative; }
    .pe-tip::after {
      content: attr(data-tip); position: absolute; top: calc(100% + 6px); left: 0; z-index: 30;
      width: max-content; max-width: 280px; white-space: normal; padding: 6px 9px; border-radius: 7px;
      font-size: 11.5px; font-weight: 400; line-height: 1.35; color: var(--wa-ink); background: var(--wa-card);
      border: 1px solid var(--wa-line-strong); box-shadow: var(--wa-shadow-pop);
      opacity: 0; visibility: hidden; pointer-events: none; transition: opacity .08s ease-out;
    }
    /* Under the pointer, or reached by keyboard. Not after a click: the
       switch keeps focus then, and the hint stayed up until a click away. */
    .pe-tip:hover::after, .pe-tip:has(:focus-visible)::after { opacity: 1; visibility: visible; }
    /* The stage, top to bottom: the help while Help is on, the devices in
       the middle at the size Fit gives them (filling the box, stage-fit.ts),
       each in its frame, then at the foot the dock, one bar that holds the
       picked tile's states, the zoom, Live preview and Preview on. */
    .canvas-card.lit .stage-area.pe-stage-area { position: relative; padding: 14px 12px 14px; gap: 8px; }
    /* A phone: the watch at its fit size needs every pixel of the width. */
    @container (max-width: 460px) {
      .canvas-card.lit .stage-area.pe-stage-area { padding-inline: 4px; }
    }
    /* What a choice pointed at in the inspector tries, at the stage's top:
       over the stage, out of the flow and the pointer's way. */
    .pe-try-pill {
      position: absolute; top: calc(100% + 8px); left: 50%; z-index: 9; transform: translateX(-50%);
      display: inline-flex; align-items: center; gap: 7px; height: 28px; padding: 0 12px; max-width: calc(100% - 16px);
      border-radius: 14px; background: var(--wa-accent); color: var(--wa-accent-ink); box-shadow: var(--wa-shadow-float, var(--wa-shadow-pop));
      font-size: 12px; font-weight: 500; white-space: nowrap; pointer-events: none;
    }
    .pe-try-pill > span { overflow: hidden; text-overflow: ellipsis; }
    .pe-try-pill > svg { flex: none; width: 13px; height: 13px; }
    /* Under each picture: the title, the status line with its one button,
       and "Not on the watch:" with a chip per tile Off there; then, under
       the last picture, the link that adds a kind no device shows. */
    .pe-screen-lines { display: flex; flex-direction: column; align-items: center; gap: 8px; max-width: 420px; text-align: center; }
    .pe-screen-title { font-size: 14px; font-weight: 600; color: var(--wa-ink); }
    .pe-screen-status { font-size: 12px; line-height: 1.4; color: var(--wa-muted); }
    .pe-screen-fit { display: inline-flex; align-items: center; gap: 8px; font-size: 12px; line-height: 1.4; cursor: pointer; }
    /* A device's options on one centred line, wrapping only where they must:
       each a muted label, then its control. */
    .pe-dopts {
      display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 8px 16px;
      font-size: 13.5px; line-height: 1.35; color: var(--wa-muted);
    }
    .pe-dopts .pe-screen-status, .pe-dopts .pe-screen-fit { font-size: 13.5px; color: var(--wa-muted); }
    .pe-dopts .pe-screen-status button.link.pe-screen-use:focus-visible { outline: none; border-radius: 4px; box-shadow: var(--wa-ring); }
    .pe-dopts .pe-screen-fit:hover { color: var(--wa-ink); }
    .pe-dopts > .seg-field { display: inline-flex; flex-direction: row; align-items: center; gap: 8px; margin: 0; padding: 0; min-width: 0; }
    .pe-dopts > .seg-field > :not(.seg) { margin: 0; font-size: 13.5px; font-weight: 400; color: var(--wa-muted); }
    .pe-dopts > .seg-field > .seg { width: auto; flex: none; }
    .pe-dopts > .seg-field > .seg > button { font-size: 13px; white-space: nowrap; }
    .pe-dopts > .seg-field > .seg > button:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .pe-fit-note { margin: 0 0 10px; padding: 7px 10px; border-radius: 8px; font-size: 12px; line-height: 1.4; color: var(--wa-muted); background: color-mix(in srgb, var(--wa-accent) 12%, transparent); }
    .pe-screen-status button.link.pe-screen-use { padding: 0; border: 0; background: none; font: inherit; font-weight: 600; color: var(--wa-accent); cursor: pointer; }
    .pe-screen-status button.link.pe-screen-use:disabled { opacity: .5; cursor: default; }
    .pe-screen-off { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 4px 5px; margin-top: 2px; font-size: 12px; }
    .pe-screen-off-l { color: var(--wa-muted); }
    .pe-off-chip {
      display: inline-flex; align-items: center; gap: 5px; height: 24px; padding: 0 9px; border: 1px dashed var(--wa-line-strong); border-radius: 14px;
      background: transparent; color: var(--wa-ink); font: inherit; font-size: 12px; cursor: pointer;
    }
    button.pe-off-chip:hover:not(:disabled) { border-style: solid; background: var(--wa-hover); }
    button.pe-off-chip:disabled { opacity: .5; cursor: default; }
    .pe-off-chip.grey { color: var(--wa-muted); cursor: default; border-style: solid; border-color: var(--wa-line); background: var(--wa-hover); }
    .pe-off-chip > em { font-style: normal; font-size: 10.5px; font-weight: 600; color: var(--wa-muted); }
    button.link.pe-add-kind { margin-top: 2px; padding: 0; border: 0; background: none; font: inherit; font-size: 12px; font-weight: 600; color: var(--wa-accent); cursor: pointer; }
    /* The one toast of a first drag or resize, over the foot of the stage. */
    .pe-screen-toast {
      position: absolute; left: 50%; bottom: 72px; z-index: 12; transform: translateX(-50%);
      display: inline-flex; align-items: center; gap: 8px; max-width: calc(100% - 24px); padding: 8px 8px 8px 14px;
      border-radius: 12px; background: var(--wa-ink); color: var(--wa-card); box-shadow: var(--wa-shadow-float, var(--wa-shadow-pop));
      font-size: 12.5px; line-height: 1.35;
    }
    .pe-screen-toast-x { flex: none; display: inline-grid; place-items: center; width: 22px; height: 22px; padding: 0; border: 0; border-radius: 6px; background: transparent; color: inherit; cursor: pointer; }
    .pe-screen-toast-x svg.ui-icon { width: 13px; height: 13px; }
    /* A resize's line, at the foot of the settings in view. No height of its
       own: its card hangs upward over the settings, so nothing moves. */
    .pe-insp-toast { position: sticky; bottom: 12px; z-index: 12; flex: none; display: flex; justify-content: flex-end; height: 0; padding-right: 12px; }
    .pe-insp-toast > .pe-screen-toast { position: static; transform: none; align-self: flex-end; max-width: min(380px, 100%); }
    /* The inspector's "Tile on" line under the Name: the words, then the
       Watch and iPhone chips, drawn by the device strip's own chip
       (renderTickChip, libraryTicksStyles), and the question that stands in
       for them when the last one is taken off. */
    .pe-tile-screens { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; min-width: 0; }
    .pe-screen-ask { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; font-size: 12.5px; }
    .pe-screen-ask > span { flex: 1 1 100%; }
    /* The badge in the top-right corner of a tile on one picture that the
       other screen does not show: that screen's glyph, small and half
       clear. Inside the tile's button, so a press on it still drags the
       tile; under the selection's handles, which are drawn over the tiles. */
    .pe-only {
      position: absolute; top: 3px; right: 3px; z-index: 2; display: inline-grid; place-items: center;
      width: 14px; height: 14px; border-radius: 4px; box-sizing: border-box;
      background: rgba(0, 0, 0, .45); color: #fff; opacity: .8;
    }
    .pe-only svg.ui-icon { width: 11px; height: 11px; stroke-width: 2.2; }
    /* The inspector's foot: Delete tile from every device. */
    /* The picture keeps its size and the stage scrolls under it when it is
       bigger than the stage (a step past Fit, or a long page). "safe": a
       watch wider or taller than the stage starts at its top left edge, so
       all of it can be scrolled to, instead of hanging off both sides. The
       foot's padding keeps the lines under each device off the dock; Fit
       counts it out (stage-fit.ts). */
    .pe-stage-body {
      display: flex; justify-content: safe center; align-items: safe center; padding: 0 4px 4px; overflow-x: auto; overflow-y: hidden;
    }
    .canvas-card.lit .stage-area > .pe-stage-body { padding-bottom: 14px; margin-bottom: 0; }
    .pe-stage-area > .under.pe-under {
      display: flex; flex-direction: column; align-items: center; gap: 4px; flex: none; align-self: center; max-width: 520px;
      font-size: 12px; font-weight: 400; line-height: 16px; text-align: center; color: var(--wa-hint, var(--wa-muted));
    }
    /* The Live preview switch, sized as the strip's button words. */
    .stage-tools .pe-switch.pe-live { gap: 7px; height: 26px; padding: 0 8px; font-size: 11.5px; font-weight: 500; white-space: nowrap; }
    /* In the lit stage's pill: a 30px control with its own outline, a small
       switch in it, and its hint rising above the pill rather than under
       it, since the pill sits at the stage's foot. */
    .canvas-card.lit .stage-tools .pe-switch.pe-live {
      height: 30px; padding: 0 10px; border: 1px solid var(--wa-line-strong); border-radius: 8px;
      font-size: 12px; color: var(--wa-label, var(--wa-ink));
    }
    .canvas-card.lit .stage-tools .pe-switch.pe-live:hover { background: var(--wa-hover); color: var(--wa-ink); }
    .canvas-card.lit .stage-tools .pe-switch.pe-live > input { width: 26px; height: 16px; }
    .canvas-card.lit .stage-tools .pe-switch.pe-live > input::after { width: 12px; height: 12px; }
    .canvas-card.lit .stage-tools .pe-switch.pe-live > input:checked::after { transform: translateX(10px); }
    .canvas-card.lit .stage-tools .pe-tip::after { top: auto; bottom: calc(100% + 8px); }
    /* The dock: one floating bar at the stage's foot, in glass. First the
       picked tile's states, then the zoom, Watch view, Live preview and
       Preview on, a thin line between each group. It stays on one line:
       its words never wrap, a long tile name is cut short, and the states
       give way first, scrolling sideways (.pe-state-chips). It sticks to
       the foot of the window on a stacked editor, which scrolls as one
       page. */
    .pe-stage-area > .pe-dock-area { position: sticky; bottom: 12px; z-index: 8; container: pe-dock / inline-size; }
    .pe-dock-area > .stage-tools.pe-dock.pe-fbar {
      flex-wrap: nowrap; justify-content: flex-start; gap: 10px; min-height: 0; max-width: calc(100% - 16px);
      padding: 7px 8px 7px 12px; border-radius: 18px; border: 1px solid var(--wa-line-strong);
      background: color-mix(in srgb, var(--wa-card) 94%, transparent);
      -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px);
      box-shadow: 0 18px 40px -18px rgba(0, 0, 0, .55);
    }
    .pe-fbar, .pe-fbar * { white-space: nowrap; }
    .pe-fbar > * { flex: none; }
    .pe-fbar > .pe-try { display: flex; flex: 0 1 auto; min-width: 0; }
    .canvas-card.lit .pe-fbar .tb-sep { flex: none; width: 1px; height: 24px; margin: 0; background: var(--wa-line-strong); }
    .pe-fbar > .pe-try > .vchip.vpill {
      flex: 0 1 auto; min-width: 0; height: 30px; padding: 0; gap: 8px; border: 0; border-radius: 0;
      background: transparent; box-shadow: none; font-size: 14px;
    }
    .pe-fbar > .pe-try > .vchip.vpill.testing { box-shadow: none; }
    .pe-fbar .vchip.vpill b { flex: 0 1 auto; max-width: 180px; font-weight: 600; color: var(--wa-ink); }
    .pe-fbar .vchip.vpill .test-ctl { width: 180px; }
    .pe-fbar button.pe-state-chip { height: 26px; padding: 0 9px; font-size: 13px; background: transparent; }
    .pe-fbar button.pe-state-chip:hover { background: var(--wa-hover); }
    .canvas-card.lit .pe-fbar button.tb { font-size: 13.5px; }
    .canvas-card.lit .pe-fbar button.tb.icon { font-size: 16px; }
    .pe-fbar .pe-zoom-pct { min-width: 46px; font-size: 13.5px; }
    .canvas-card.lit .pe-fbar .pe-switch.pe-live { height: 30px; padding: 0 6px; border-color: transparent; font-size: 13.5px; color: var(--wa-muted); }
    .canvas-card.lit .pe-fbar .pe-switch.pe-live:hover { color: var(--wa-ink); }
    .pe-fbar .pe-seg-btn { padding: 6px 12px; font-size: 13.5px; }
    .pe-fbar button:focus-visible, .pe-fbar input:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .canvas-card.lit .pe-fbar .pe-tip::after { font-size: 13px; }
    /* A stage too narrow for the whole bar floats the states in a pill of
       their own just over it, in a row the bar keeps whether a tile is
       picked or not, so picking one never refits the device; the tile's
       name and its chips keep their room there. Narrower still, the tools
       wrap between their groups, never inside a word. */
    @container pe-dock (max-width: 960px) {
      .pe-dock-area > .stage-tools.pe-dock.pe-fbar { flex-wrap: wrap; justify-content: center; margin-top: 46px; }
      .pe-fbar > .pe-try {
        position: absolute; left: 50%; bottom: calc(100% + 6px); transform: translateX(-50%);
        width: max-content; max-width: calc(100cqw - 16px); padding: 4px 10px 4px 12px; border-radius: 16px;
        border: 1px solid var(--wa-line-strong); background: color-mix(in srgb, var(--wa-card) 94%, transparent);
        -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); box-shadow: 0 12px 30px -16px rgba(0, 0, 0, .5);
      }
      .pe-fbar > .pe-try + .tb-sep { display: none; }
    }
    .vchip.vpill .val {
      flex: none; max-width: 50%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
      font-weight: 700; font-variant-numeric: tabular-nums; color: var(--wa-ink);
    }
    .vchip.vpill b { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .vpill .vp-icon > svg { width: 13px; height: 13px; }
    /* The test state's control at the end of the Live strip's chip, as the
       complication editor's values row lays it out (editor-chrome sizes it). */
    .vchip.vpill .test-ctl { display: flex; align-items: center; min-width: 0; }
    .vchip.vpill .test-ctl input[type=range] { margin: 0; accent-color: var(--wa-testing); cursor: pointer; }
    .vchip.vpill button.val { background: none; border: 0; padding: 0; cursor: text; }
    /* A state with a known set of words: the name, then every state as a
       chip in one line. The pill is as tall as its row under the device, and
       chips past its width scroll sideways (a mouse wheel scrolls them too,
       \`renderStateChips\`) rather than wrap to a line over the device. */
    .vchip.vpill.pe-states { height: 32px; padding-top: 4px; padding-bottom: 4px; }
    .vchip.vpill.pe-states b { flex: 0 1 auto; max-width: 180px; }
    .pe-state-chips {
      display: flex; flex: 1 1 auto; flex-wrap: nowrap; align-items: center; gap: 6px; min-width: 0;
      overflow-x: auto; overflow-y: hidden; scrollbar-width: none; overscroll-behavior-x: contain;
    }
    .pe-state-chips::-webkit-scrollbar { display: none; }
    button.pe-state-chip {
      display: inline-flex; flex: none; align-items: center; gap: 5px; height: 24px; padding: 0 9px; border: 1px solid var(--wa-line-strong); border-radius: 999px;
      background: var(--wa-card); color: var(--wa-ink); font: inherit; font-size: 11.5px; white-space: nowrap; cursor: pointer;
    }
    button.pe-state-chip:hover { background: var(--wa-panel); }
    button.pe-state-chip:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    button.pe-state-chip.on {
      background: color-mix(in srgb, var(--wa-testing) 18%, transparent); border-color: var(--wa-testing); color: var(--wa-testing); font-weight: 600;
    }
    /* Home Assistant's state now. */
    .pe-state-live { display: block; flex: none; width: 5px; height: 5px; border-radius: 50%; background: var(--wa-live, #2f9e6a); }
    .pe-screen { overflow: visible; user-select: none; -webkit-user-select: none; }
    .pe-screen.saving .pe-tile, .pe-screen.saving .pe-handle { cursor: progress; }
    .pe-screen:focus { outline: none; }
    /* The cells stay inside the screen's round bottom corners, and show only
       while a tile is moved or resized. */
    .pe-cells {
      position: absolute; left: 0; pointer-events: none; clip-path: inset(0 round 0 0 var(--wf-radius, 28px) var(--wf-radius, 28px));
      opacity: 0; transition: opacity .12s;
    }
    .pe-screen.moving .pe-cells { opacity: 1; }
    .pe-cells > path { fill: rgba(255, 255, 255, 0.07); }
    /* The marks drawn on the watch's screen (selection, handles, swap) are a
       light form of the accent: the screen is black in both skins, where the
       light skin's own accent is too dark to see. */
    .pe-screen { --pe-mark: color-mix(in srgb, var(--wa-accent) 55%, #fff); --pe-edge: rgba(255, 255, 255, 0.16); }
    /* The iPhone look puts the page on the grouped background, light in the
       light skin, so when the page has no color of its own (the ink class)
       its marks, cells and handle rings are built from the phone's label
       ink and ground instead. */
    .wa-phone.ios.ink .pe-screen { --pe-mark: color-mix(in srgb, var(--wa-phone-ink, #14161a) 70%, var(--wa-accent)); }
    .wa-phone.ios.ink .pe-cells > path { fill: color-mix(in srgb, var(--wa-phone-ink, #14161a) 7%, transparent); }
    .wa-phone.ios.ink .pe-handle { box-shadow: 0 0 0 1.5px var(--wa-phone-grouped, #f1f2f5), 0 1px 3px rgba(0, 0, 0, .35); }
    /* A tile has no ground of its own: the screen draws the page's
       background (color, brightness, pattern) under it, as the watch does,
       and the face draws the tile, with no edge of the editor's own, so an
       unlit tile reads as faintly as it does on the watch. */
    .pe-tile {
      position: absolute; display: block; margin: 0; padding: 0; border: 0; border-radius: 6px;
      background: transparent;
      color: inherit; font: inherit; text-align: left; cursor: grab;
      touch-action: manipulation;
    }
    .pe-tile:focus-visible { outline: none; box-shadow: 0 0 0 2px #000, 0 0 0 4px var(--pe-mark); }
    .pe-tile.sel { touch-action: none; box-shadow: 0 0 0 2px var(--pe-mark); z-index: 2; }
    .pe-tile.sel:focus-visible { box-shadow: 0 0 0 2px var(--pe-mark), 0 0 0 4px #000, 0 0 0 6px var(--pe-mark); }
    /* Quiet but there to pick: a spacer, which draws next to nothing, and a
       tile the watch hides now, faded, both inside a dashed edge. A tile
       with no id is picked with a click, which gives it one, and never drags. */
    .pe-screen { --pe-dash: rgba(255, 255, 255, .4); }
    .wa-phone.ios.ink .pe-screen { --pe-dash: color-mix(in srgb, var(--wa-phone-ink, #14161a) 40%, transparent); }
    .pe-tile.spacer::before, .pe-tile.faded::before {
      content: ""; position: absolute; inset: 0; z-index: 1; border-radius: inherit; pointer-events: none;
      border: 1.5px dashed var(--pe-dash);
    }
    .pe-tile.faded > :not(.pe-hid-tag):not(.pe-spacer-word) { opacity: .38; }
    /* A stage tile's look fades from one to the next (its color, glow,
       state, edge, pattern, a state being tried) over a quarter second
       rather than jumping. Only on its face, never on the tile's own box,
       whose ring and drag shift answer the pointer at once; and only while
       the screen says so (pe-fades: nothing dragged, the scale unchanged).
       Not at all for a reader who asks the system for less motion. A part
       of the face drawn new (another kind of look) still appears at once. */
    @media (prefers-reduced-motion: no-preference) {
      .pe-screen.pe-fades .pe-tile > :not(.pe-part),
      .pe-screen.pe-fades .pe-tile > :not(.pe-part) * {
        transition: background-color .25s ease, color .25s ease, border-color .25s ease, fill .25s ease, stroke .25s ease,
          opacity .25s ease, filter .25s ease, box-shadow .25s ease, text-shadow .25s ease, transform .25s ease;
      }
    }
    /* The parts of the selected tile while its Arrangement is Free: a box
       over each, the picked one outlined thinly and dragged, the others
       picked with a click. */
    .pe-part { position: absolute; z-index: 1; box-sizing: border-box; border-radius: 3px; cursor: move; touch-action: none; }
    /* The grid a part snaps to, and in amber the lines it has landed on. */
    .pe-arr-grid {
      position: absolute; display: block; pointer-events: none; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .22);
      background-image: linear-gradient(to right, rgba(255, 255, 255, .24) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, .24) 1px, transparent 1px);
    }
    .pe-arr-guide { position: absolute; display: block; background: rgb(255, 179, 64); }
    .pe-arr-guide.x { top: 0; bottom: 0; width: 1px; }
    .pe-arr-guide.y { left: 0; right: 0; height: 1px; }
    .pe-part:hover { outline: 1px dashed var(--pe-mark); outline-offset: 1px; }
    .pe-part.on { outline: 1px solid var(--pe-mark); outline-offset: 1px; cursor: move; touch-action: none; }
    .pe-part.on.dragging { cursor: grabbing; }
    .pe-tile.noid { cursor: pointer; }
    .pe-spacer-word {
      position: absolute; inset: 0; display: grid; place-items: center; overflow: hidden; pointer-events: none;
      font-size: 10.5px; font-weight: 500; color: var(--pe-dash); white-space: nowrap;
    }
    .pe-hid-tag {
      position: absolute; left: 50%; bottom: 4px; z-index: 1; transform: translateX(-50%);
      max-width: calc(100% - 6px); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; pointer-events: none;
      padding: 1px 7px; border-radius: 999px; border: 1px solid rgba(255, 255, 255, .22);
      background: rgba(0, 0, 0, .78); color: #fff; font-size: 10px; font-weight: 600; line-height: 14px;
    }
    /* Add a tile in the editor bar: always in reach, however long the page. */
    button.tb-btn.pe-bar-add {
      display: inline-flex; align-items: center; gap: 5px; padding: 0 12px; border-radius: 999px;
      color: var(--wa-primary-ink); background: var(--wa-primary-bg); border-color: transparent; font-weight: 500;
    }
    button.tb-btn.pe-bar-add:hover:not(:disabled) { filter: brightness(1.08); }
    button.tb-btn.pe-bar-add svg.ui-icon { width: 13px; height: 13px; }
    /* Under a wide screen the bar is full: it keeps its place as a round +. */
    @media (max-width: 1599px) {
      button.tb-btn.pe-bar-add span { display: none; }
      button.tb-btn.pe-bar-add { padding: 0; width: 32px; justify-content: center; }
      button.tb-btn.pe-bar-add svg.ui-icon { width: 15px; height: 15px; }
    }
    /* The dashed + Add tile spot on the device, one tile's cell where a new
       tile lands: no fill, a dashed edge and words in the accent, tinted
       under the pointer. Over the screen's own drawing, under the selection
       and the drag ghosts. A press on it is its own, never a tile's. */
    .pe-add-slot {
      position: absolute; z-index: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
      margin: 0; padding: 0; overflow: hidden; box-sizing: border-box;
      border: 2px dashed color-mix(in srgb, var(--wa-hue-blue) 60%, transparent); background: transparent;
      color: color-mix(in srgb, var(--wa-hue-blue) 55%, #fff); font: inherit; font-weight: 600; line-height: 1.1; white-space: nowrap; cursor: pointer;
      touch-action: manipulation;
    }
    .pe-add-slot > b { font-size: 1.8em; font-weight: 400; line-height: 1; }
    .pe-add-slot:hover { background: color-mix(in srgb, var(--wa-hue-blue) 12%, transparent); border-color: var(--wa-hue-blue); }
    .pe-add-slot:focus-visible { outline: none; border-style: solid; border-color: var(--wa-hue-blue); }
    .pe-screen.moving .pe-add-slot { visibility: hidden; }
    /* The inspector's card for a pick of several: the picked tiles as rows
       (no buttons of their own), then Duplicate and Delete for all. */
    .pe-picked-list { display: flex; flex-direction: column; gap: 2px; margin-bottom: 10px; }
    .pe-picked-list > .layer { cursor: default; }
    .pe-picked-acts { display: flex; flex-wrap: wrap; gap: 6px; }
    /* A tile group: its card under the picked tiles, and the line under a
       grouped tile's name (group-settings.ts). */
    .pe-group .ts-body { border: 0; margin: 0 0 8px; padding: 0; min-width: 0; }
    .pe-group-line { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; margin: 0 0 8px; padding: 6px 10px; border-radius: 10px; background: var(--wa-panel); font-size: 12px; color: var(--wa-muted); }
    .pe-group-words { display: inline-flex; align-items: center; gap: 6px; margin-right: auto; }
    .pe-group-words .ui-icon { width: 14px; height: 14px; }
    /* The tile under the pointer: a solid tint and a thin ring, the
       complication editor's hover on a layer, so it never reads as the
       selection's ring. */
    .pe-tile.hov::after {
      content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
      background: color-mix(in srgb, var(--pe-mark) 22%, transparent);
      box-shadow: inset 0 0 0 1px var(--pe-mark);
    }
    .pe-tile.moving { z-index: 4; opacity: .9; cursor: grabbing; box-shadow: 0 8px 22px rgba(0, 0, 0, .6), 0 0 0 2px var(--pe-mark); }
    .pe-tile.partner { opacity: .6; box-shadow: 0 0 0 2px var(--pe-mark); }
    .pe-ghost { position: absolute; z-index: 3; border-radius: 6px; pointer-events: none; border: 2px dashed; }
    .pe-ghost.ok { border-color: #34c759; background: rgba(52, 199, 89, .16); }
    .pe-ghost.swap { border-color: var(--pe-mark); background: color-mix(in srgb, var(--pe-mark) 20%, transparent); }
    .pe-ghost.swap-to { border-color: var(--pe-mark); border-style: dotted; background: color-mix(in srgb, var(--pe-mark) 10%, transparent); }
    .pe-ghost.no { border-color: #ff6b6b; background: rgba(255, 107, 107, .16); }
    .pe-sel { position: absolute; z-index: 3; border-radius: 6px; pointer-events: none; }
    .pe-fold-text { font-size: 12px; }
    .pe-sel.no { outline: 2px dashed #ff6b6b; outline-offset: 2px; background: rgba(255, 107, 107, .14); }
    /* Filled grab points straddling the outline, half in and half out, so
       they cover as little of the tile as they can. */
    .pe-handle {
      position: absolute; pointer-events: auto; touch-action: none; border-radius: 3px;
      background: var(--pe-mark); box-shadow: 0 0 0 1.5px #fff, 0 1px 3px rgba(0, 0, 0, .6);
    }
    /* Each handle catches the pointer a little beyond what it draws. */
    .pe-handle::before { content: ""; position: absolute; inset: -6px; }
    .pe-handle.left, .pe-handle.right { top: 50%; width: 6px; height: var(--pe-hv, 18px); margin-top: calc(var(--pe-hv, 18px) / -2); cursor: ew-resize; }
    .pe-handle.left { left: -3px; }
    .pe-handle.right { right: -3px; }
    .pe-handle.top, .pe-handle.bottom { left: 50%; width: var(--pe-hh, 18px); height: 6px; margin-left: calc(var(--pe-hh, 18px) / -2); cursor: ns-resize; }
    .pe-handle.top { top: -3px; }
    .pe-handle.bottom { bottom: -3px; }
    .pe-handle.bottomRight { right: -5px; bottom: -5px; width: 10px; height: 10px; border-radius: 50%; cursor: nwse-resize; }

    .pe-switch { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; cursor: pointer; }
    .pe-switch > input {
      appearance: none; position: relative; flex: none; width: 34px; height: 20px; margin: 0; border-radius: 999px;
      background: var(--wa-line-strong); cursor: pointer; transition: background .15s;
    }
    .pe-switch > input::after {
      content: ""; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%;
      background: #fff; box-shadow: 0 1px 2px rgba(0, 0, 0, .3); transition: transform .15s;
    }
    .pe-switch > input:checked { background: var(--wa-accent); }
    .pe-switch > input:checked::after { transform: translateX(14px); }
    .pe-switch > input:focus-visible { outline: none; box-shadow: var(--wa-ring); }

    /* The side cards. */
    .pe-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
    .pe-field { display: flex; flex-direction: column; gap: 3px; min-width: 0; font-size: 12px; color: var(--wa-muted); }
    .pe-field > input {
      width: 100%; min-height: 32px; padding: 0 8px; border: 1px solid var(--wa-line-strong); border-radius: var(--wa-r-sm, 8px);
      background: var(--wa-input, var(--wa-card)); color: var(--wa-ink); font: inherit; font-size: 14px;
      transition: all 0s;
    }
    /* The shared sheet's input rules tie with these or outrank them: no
       hover tint, and the focus ring still wins while hovered. */
    .pe-field > input:hover:not(:disabled) { border-color: var(--wa-line-strong); }
    .pe-field > input:focus:not(:disabled) { outline: none; box-shadow: var(--wa-ring); border-color: var(--wa-sel-ring); }
    .pe-field > input:disabled { opacity: .55; }
    .pe-presets { display: flex; flex-direction: column; }
    /* A tile's inspector: the head strip (\`renderTileStrip\`, its own rules
       in \`tileHeadStyles\`, tile-head.ts), then the four groups, which lay
       themselves out by the inspector's width. */
    .pe-tile-insp { container: pe-tile / inline-size; display: flex; flex-direction: column; min-width: 0; }
    /* Several tiles picked: what a change does and the Name they share, over
       the groups; the list of them and their actions under. */
    .pe-picked-head { display: flex; flex-direction: column; gap: 8px; padding: 4px 2px 12px; max-width: 440px; }
    .pe-picked-head .hint { margin: 0; }
    .pe-picked-name input[readonly] { color: var(--wa-muted); cursor: default; }
    .pe-picked-insp > .sec.pe-picked { margin-top: 12px; }
    /* The strip spans the inspector over the group columns
       (\`renderTileCard\`). */
    .pe-strip { position: relative; min-width: 0; }
    /* Delete in red. */
    .ts-head-acts > button.pe-strip-del:not(:disabled) { color: var(--wa-need); }
    .ts-insp .ts-sec { scroll-margin-top: 12px; }
    /* The way back to the page's settings, over the top card's rows. */
    .pe-path-back {
      display: inline-flex; align-items: center; gap: 3px; flex: none; padding: 2px 6px 2px 2px; border: 0; border-radius: 6px; background: none;
      font: inherit; font-size: 12px; color: var(--wa-muted); cursor: pointer;
    }
    .pe-path-back:hover { color: var(--wa-ink); background: var(--wa-hover); }
    .pe-path-back:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .pe-path-sep { display: inline-flex; flex: none; opacity: .7; }
    .pe-path-sep svg.ui-icon { width: 12px; height: 12px; }
    /* The selected tile's parts on the stage (\`renderStageHeadParts\`): the
       part a settings row under the pointer stands for wears an amber ring
       (\`data-lit\`, set by \`lightHeadPart\`), the whole tile an amber edge. */
    .pe-tile > .pe-hp { position: absolute; border-radius: 4px; pointer-events: none; transition: box-shadow .15s ease-out, background-color .15s ease-out; }
    .pe-tile[data-lit="icon"] > .pe-hp[data-head-part="icon"],
    .pe-tile[data-lit="name"] > .pe-hp[data-head-part="name"],
    .pe-tile[data-lit="state"] > .pe-hp[data-head-part="state"],
    .pe-tile[data-lit="bar"] > .pe-hp[data-head-part="bar"] {
      box-shadow: 0 0 0 2px rgb(255, 179, 64); background-color: rgba(255, 179, 64, .18);
    }
    .pe-tile[data-lit="tile"] { outline: 2px solid rgb(255, 179, 64); outline-offset: 1px; }
    @media (prefers-reduced-motion: reduce) { .pe-tile > .pe-hp { transition: none; } }
    /* The section the head went to: an amber wash that fades. None with
       reduced motion (the script does not add it then either). */
    .ts-insp .pe-found { animation: pe-found ${FIND_FLASH_MS}ms ease-out; }
    @keyframes pe-found {
      0%, 55% { background-color: rgba(255, 179, 64, .22); }
      100% { background-color: transparent; }
    }
    @media (prefers-reduced-motion: reduce) { .ts-insp .pe-found { animation: none; } }
    .pe-head-tile { position: relative; display: block; flex: none; pointer-events: none; }
    /* With Free on, the Arrangement's live tile takes presses on its parts
       only. */
    .pe-head-tile.arr { --pe-mark: color-mix(in srgb, var(--wa-accent) 55%, #fff); }
    .pe-head-tile.arr > .pe-part { pointer-events: auto; }
    /* The line under the presets that opens the four boxes: where the tile
       is, behind a chevron that turns, so it reads as a disclosure. The
       text arrow it had read as a list bullet. */
    .pe-size-more {
      display: inline-flex; align-items: center; gap: 5px; align-self: flex-start; margin-top: 6px; padding: 3px 8px 3px 4px;
      border: 0; border-radius: 6px; background: transparent; color: var(--wa-muted); font: inherit; font-size: 12px; cursor: pointer;
    }
    .pe-size-more:hover { color: var(--wa-ink); background: var(--wa-hover); }
    .pe-size-more:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .pe-size-more[aria-expanded="true"] { color: var(--wa-ink); }
    .pe-size-chev { display: inline-flex; width: 14px; height: 14px; transform: rotate(-90deg); transition: transform .15s ease-out; }
    .pe-size-chev svg { width: 14px; height: 14px; }
    .pe-size-more[aria-expanded="true"] .pe-size-chev { transform: none; }
    /* The names in the inspector head wrap rather than being cut. */
    .insp-head .crumbs { white-space: normal; }
    .insp-head .crumbs .nm { overflow: visible; text-overflow: clip; overflow-wrap: anywhere; }
    /* Page, at the head's start with a tile or several picked: back to the
       page's own cards. */
    .insp-head button.pe-back {
      flex: none; display: inline-flex; align-items: center; gap: 2px; min-height: 24px; padding: 0 8px 0 4px;
      font: inherit; font-size: 12px; color: var(--wa-soft); cursor: pointer;
      background: transparent; border: 1px solid var(--wa-line-strong); border-radius: 999px;
    }
    .insp-head button.pe-back:hover { background: var(--wa-panel); color: var(--wa-ink); }
    .insp-head button.pe-back:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .insp-head button.pe-back svg.ui-icon { width: 13px; height: 13px; }
    /* The On the watch card's rows: the name over a line saying what it does,
       the switch at the row's end. */
    .pe-ow { display: flex; flex-direction: column; gap: 10px; padding: 4px 0 2px; }
    .pe-ow > fieldset.ts-body { margin-top: -2px; }
    .pe-switch.pe-ow-row { display: flex; align-items: center; gap: 10px; }
    .pe-ow-t { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
    .pe-ow-l { font-size: 12.5px; color: var(--wa-ink); }
    .pe-ow-d { font-size: 11.5px; line-height: 1.35; color: var(--wa-muted); overflow-wrap: anywhere; }
    .pe-ow-row > input { flex: none; }
    /* A map page's Map card: the tile's floor and room, then its look keys
       under a small "On the watch" label. */
    .pe-map-card .pe-map-sub {
      margin-top: 6px; padding-top: 10px; border-top: 1px solid var(--wa-line);
      font-size: 11px; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; color: var(--wa-muted);
    }
    .pe-chip {
      min-height: 28px; padding: 0 10px; border: 1px solid var(--wa-line-strong); border-radius: 999px;
      background: var(--wa-card); color: var(--wa-ink); font: inherit; font-size: 12px; cursor: pointer;
    }
    .pe-chip:hover:not(:disabled) { background: var(--wa-panel); }
    .pe-chip:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .pe-chip.on { background: var(--wa-sel-bg); border-color: var(--wa-sel-ring); font-weight: 600; }
    .pe-chip:disabled { opacity: .55; cursor: default; }

    .pe-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      flex: none; min-height: 32px; padding: 0 12px; border: 1px solid var(--wa-line-strong); border-radius: 999px;
      background: var(--wa-card); color: var(--wa-ink); font: inherit; font-size: 13px; cursor: pointer;
    }
    .pe-btn:hover:not(:disabled) { background: var(--wa-panel); }
    .pe-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .pe-btn:disabled { opacity: .55; cursor: default; }
    /* Not "primary" and "danger": the shared sheet's button.primary and
       button.danger outrank .pe-btn and would restyle these. */
    .pe-btn.pe-primary { border-color: transparent; background: var(--wa-primary-bg); color: var(--wa-primary-ink); }
    .pe-btn.pe-primary:hover:not(:disabled) { background: var(--wa-primary-bg); filter: brightness(1.1); }
    .pe-btn.pe-danger { color: var(--wa-need); align-self: flex-start; }
    .pe-btn.pe-primary.pe-danger { color: #fff; background: var(--wa-need); align-self: auto; }
    .pe-btn.pe-primary.pe-danger:hover:not(:disabled) { background: var(--wa-need); }

    dialog.pe-ask {
      width: min(460px, calc(100vw - 32px)); padding: 20px; border: 1px solid var(--wa-line); border-radius: var(--wa-r-lg, 16px);
      background: var(--wa-card); color: var(--wa-ink); box-shadow: var(--wa-shadow-pop);
    }
    dialog.pe-ask::backdrop { background: rgba(0, 0, 0, .45); }
    dialog.pe-ask > * + * { margin-top: 10px; }
    dialog.pe-ask h3 { font-size: 17px; text-transform: none; letter-spacing: 0; color: var(--wa-ink); overflow-wrap: anywhere; }
    dialog.pe-ask p { font-size: 14px; line-height: 1.4; }
    dialog.pe-ask p.pe-muted { font-size: 13px; }
    .pe-ask-list { margin-top: 4px; padding-left: 20px; font-size: 14px; line-height: 1.45; }
    .pe-ask-foot { display: flex; justify-content: flex-end; gap: 8px; padding-top: 6px; }

    /* The page's tick row, over the stage (renderPageTicks): a chip per
       device, the library's ticks (libraryTicksStyles). */
    .pe-lib-hint { margin: 0; font-size: 12px; line-height: 1.4; color: var(--wa-muted); }
    /* The delete question's two long answers wrap under each other. */
    .pe-ask-foot:has(.pe-del-all) { flex-wrap: wrap; }
    /* The Add tile dialog (dialog.pe-add-dialog): its title and a close
       button, then the module's body. */
    .pe-ask-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
    .pe-ask-head > .pe-icon-btn { margin: -4px -6px 0 0; }

    :host([narrow]) { --cf-pad: 12px; }
    @container (max-width: 820px) {
      .pe-hint { display: none; }
    }
  `, tileSettingsStyles, tileHeadStyles, specialSettingsStyles, appSettingsStyles, designerSettingsStyles, templateEditorStyles, pageSettingsStyles, addTileStyles, smartSettingsStyles, libraryModeStyles, onEachDeviceStyles, headBarStyles, editorStackStyles, fitFoldStyles];
}

if (!customElements.get("wa-page-editor")) {
  customElements.define("wa-page-editor", WaPageEditor);
}

declare global {
  interface HTMLElementTagNameMap {
    "wa-page-editor": WaPageEditor;
  }
}
