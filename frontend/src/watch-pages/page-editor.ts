// `<wa-page-editor>`: one page of the home's library, edited in the library
// itself (library mode, `library/item-mode.ts`), on `/library/pages/<id>`.
//
// A page is for one kind of device, a watch or an iPhone (`previewKind`). It is
// drawn at such a device's own size, renamed, and its tiles are moved, swapped,
// resized and deleted on the page, with undo and redo. Every change is saved by
// itself (`editor-save.ts`), merges when another save landed too, and reaches
// every device that has the page.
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
// `form-styles.ts`, and keeps every other rule in
// `editor-styles.ts`. Nothing this module imports may import `icons.ts`: the panel
// hands its symbol provider in through `icons`, and tells of glyphs arriving
// through `iconsTick`.
//
// Parts of this element are modules of their own, each a function or a
// controller of it: the settings sheet (`editor-sheet.ts`), the selected
// tile's pictures (`editor-tile-pictures.ts`), the top bar (`editor-top.ts`),
// the pointer gestures (`editor-gestures.ts`), every other move, the line at
// the stage's foot and the picks an undo brings back (`editor-moves.ts`), the
// stage (`editor-stage.ts`)
// and the reads from Home Assistant (`editor-context.ts`). Each lists what it
// reads and sets here in its host type, so a member without `private` is one
// a part uses. The state and the undo steps stay here.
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

import { type PageKind, atStart, drawnAs, holdsKind, ipadPagesHere, ownPageKind, pageColumns } from "../page-kind.js";
import { padDrawnSize, padModel } from "../pad-frame.js";
import { newPageOfKind } from "./new-page-sheet.js";
import type { DesignerStartWith } from "./designer-start.js";
import { fitFolds, foldSwatch } from "./fit-folds.js";
import { type DevicePlatform, gateVersion, platformNoun, platformOf } from "../device-platform.js";
import { LitElement, html, noChange, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { live } from "lit/directives/live.js";
import { type HassEntityState, type HassLike, type OwnerSummary, type WatchConfigRecord, type WatchConfigSummary, fetchOwners, fetchWatchConfigSummary } from "../ha-api.js";
import type { HomeMapDocument } from "../home-map/model.js";
import { homeMapRead } from "../home-map/store.js";
import { beginColumnDrag } from "../column-split.js";
import { deviceColor, deviceColorsCache } from "../device-colors.js";
import { keepsPageVersions } from "../library/client.js";
import { type LibraryItem, addressedPage, libraryItem, openablePages, pageForKind, pageKindOf, pagesDocumentFor, pagesOfKind, sameId } from "../library/model.js";
import { deviceKindOf, newestAppVersion, oneLookForEvery } from "../version.js";
import { LibraryController } from "../library/store.js";
import {
  DELETE_EVERY_DEVICE,
  DELETE_THIS_DEVICE,
  libraryDeleteText,
  libraryDeleteTitle,
  libraryDraftKey,
  type LibraryItemRef,
  libraryOwners,
  previewOwner,
  sameLibraryItem,
  startPreviewKind,
  summaryRevision,
} from "../library/item-mode.js";
import { followDeliveries, onEachDeviceLines, renderOnEachDevice } from "../library/on-each-device.js";
import { changeDevicePicks } from "./all-pages-picks.js";
import { picksIO } from "./all-pages-io.js";
import { type UntickAsk, clearComplicationTaps } from "./library-editing-io.js";
import { type WatchHomeData, type WatchTemplateRender, watchMusicAssistantPresent, watchSaveSpeakerWarning, watchTemplateRowLimit } from "./app-model.js";
import type { TemplateTilePicture } from "./template-editor.js";
import { SCRUB_END, SCRUB_START, checkField } from "../editors.js";
import { watchHomeMapFloorSummary } from "./home-map-tile.js";
import { sectionCard } from "../editor-chrome.js";
import { HeadBar } from "../head-bar.js";
import { SECTION_COLOR } from "../kinds.js";
import { type IconProvider, REFERENCE_CASE, caseForScreenSize } from "../renderer.js";
import { SymbolBrowser } from "../symbols.js";
import { uiIcon } from "../ui-icons.js";
import { type SettingDevice, pagesUnreadableText, watchAppDevices, watchRecordUnreadable } from "../watch-settings.js";
import { renderLibraryWaitOuts } from "../move-wait-out.js";
import { joinWords, type LinkDevice, kindWord, linkDevicesOf, pictureOwnerId } from "./devices.js";
import { liveOffText, looksOffText, subjectsOffText } from "./ready-pages.js";
import { renderPageRowPicture } from "../library/row-picture.js";
import { copyToKindLabel, copyTargets } from "./copy-to-kind.js";
import { ToPageDialog, renderGoMenu } from "./to-page-dialog.js";
import { type TilesGone, type TilesStay, type TilesTrip, type ToPageAct, toPageSaid } from "./to-page.js";
import { renderGoneCard, tileGone } from "./gone-tiles.js";
import { PAGE_VERSIONS_WORDS, PageVersionsDialog } from "./page-versions.js";
import { CopyToKindDialogs } from "./copy-to-kind-dialog.js";
import { pageEntityIds, pageShareFileName, pageShareText } from "./page-share.js";
import { type SharePageForm, openSharePageDialog, renderSharePageDialog } from "./share-page-dialog.js";
import { COPY_NEEDS_TWO_TEXT, type CopyForm, copyDevices, newCopyForm, openCopyDialog, renderCopyDialog, runCopy, tickCopyForm } from "./make-copy.js";
import { type AddTilePictureFrame, type AddTileViewHost, renderAddTile } from "./add-tile.js";
import type { WatchCatalog } from "./catalog.js";
import type { WatchHttpLibrary } from "./http-library.js";
import type { WatchPagesApplyOptions, WatchPagesDraft, WatchPagesSaveResult } from "./draft.js";
import { EditorSaves, flushPageEdits, pageEditsStuck } from "./editor-save.js";
import { type TileSettingsHost, type WatchPagesEditorHost, NO_ICONS, ScrubRun, extendHost, memoIconNames, watchKeysTypeText } from "./editor-host.js";
import {
  findWatchPage,
  giveWatchTileId,
  listedWatchPages,
  newWatchPageName,
  randomWatchId,
  watchPageCopy,
  sameWatchId,
  setWatchPageName,
  tileRectIn,
} from "./edit.js";
import { registerWatchPagesDrafts } from "./hook.js";
import {
  anyWatchPagesDirty,
  dropAllWatchPages,
  forgetWatchPagesDraft,
  keepWatchPagesSelection,
  keptWatchPagesDraft,
  keptWatchPagesSelection,
} from "./kept.js";
import {
  type PlacedWatchTile,
  type WatchPage,
  type WatchPageTile,
  type WatchPagesDocument,
  asWatchPagesDocument,
  isMapWatchPage,
  isSmartWatchPage,
  isSystemWatchPage,
  isVirtualTileKind,
  type WatchScreen,
  tileEntityId,
  tileKind,
  tileKindLabel,
  tileLabel,
  watchPageHasHeader,
  watchPageId,
  watchPageName,
  watchMapPageTile,
  watchPageTiles,
  watchPagesOf,
} from "./model.js";
import { WATCH_MAP_PAGE_WORDS, setWatchMapPage } from "./map-page.js";
import { SLIDE_RIGHT_AWAY_WORDS, setWatchPageSlideRightAway, setWatchPageTileGap, watchPageSlidesRightAway } from "./page-settings-model.js";
import { phoneTileGapOfPage } from "./one-look/metrics.js";
import { fitsOnScreen, fitStateWords, fitTileNote, type FitRows } from "./fit-rows.js";
import {
  type WatchPagePreviewInput,
  renderMapPageArt,
  watchFitState,
  watchTileSquashed,
  renderWatchTileFace,
  watchTemplateTextScale,
  watchTemplateTileLook,
  watchPreviewTileLabel,
  previewScreenLayers,
  watchScreenColor,
} from "./preview.js";
import { PagePhotoStore } from "./page-photo-store.js";
import { PageTextStore } from "./page-text-store.js";
import { watchAddThemeOf, watchKindColor } from "./tile-new.js";
import { phonePageShowsTitle, watchPreviewLayout, watchPreviewSideInset, watchPreviewTopInset } from "./preview.js";
import { WATCH_BEZEL_RATIO, WATCH_CROWN_RATIO, WATCH_RIM_RATIO } from "../watch-frame.js";
import {
  type PhonePagesLayout,
  PHONE_BEZEL_RATIO,
  PHONE_RIM_RATIO,
  PHONE_STAGE_ZOOM,
  type PhoneModel,
  phoneDrawsLight,
  phoneModelForScreenSize,
  phonePageLookOf,
  phonePagesDotsOf,
  phonePagesLayout,
  phonePagesScreen,
  phoneTopRowTakesRoom,
} from "../phone-frame.js";
import { watchCommandError } from "./save-note.js";
import {
  forgetTileSettingsNotes,
  renderHomeMapLooks,
  renderHomeMapPlace,
  renderTileInspector,
  tileHeadHasEntity,
  tileInspectorParts,
  openTileFoldOf,
  type TileInspectorPart,
  type TileSettingsExtras,
  stylingEnumField,
} from "./tile-settings.js";
import { TILE_HEAD_GOES_TO, type TileHeadPart, renderTileName, tileHeadPartAt } from "./tile-head.js";
import { forgetTileTry } from "./picture-choice.js";
import { type WatchGroupActions, renderPickedGroupCard } from "./group-settings.js";
import {
  PAGE_DEVICES_FOLD,
  PAGE_MAP_FOLD,
  PAGE_SWITCHER_FOLD,
  PAGE_WATCH_FOLD,
  WATCH_PAGE_CHIP_COLOR,
  pageCard,
  pageLookTint,
  pageSettingSummary,
  renderPageReset,
  endPageTry,
  renderPageSettingBody,
  tryPageEdit,
  watchPageSectionChanged,
  watchTriedPage,
} from "./page-settings.js";
import { type NameFieldInput, type TypedName, hintsOn, pageDevicesText, renderNameRow } from "./page-frame.js";
import { type SwitcherSettingsHost, renderSwitcherLine } from "./switcher-settings.js";
import { sectionOpen, setSectionOpen } from "./fold-memory.js";
import { watchCameraRefreshDefaults, watchDeviceSiblings, watchObjectName } from "./special-model.js";
import { readSmartConfig } from "./smart-model.js";
import { AUTO_PAGE_WORDS, renderSmartPageBody, renderSmartRulesCard, smartSwitchPressed } from "./smart-settings.js";
import { arrangePickedPart, forgetArrangePickedPart } from "./arrange-model.js";
import { ArrangeBenchTile } from "./arrange-bench.js";
import { partKey } from "./arrange-drag.js";
import { EditorParts } from "./editor-parts.js";
import { EditorLevels } from "./editor-levels.js";
import { type StoreOptions, resolvePageStyles, shownDocument, storeShownEdit } from "./page-styles.js";
import type { OneLookPhotoLight } from "./one-look/glow.js";
import {
  loadPageInspectorWidth,
  loadStageLive,
  loadStageWhole,
  PAGE_INSPECTOR_MAX,
  PAGE_INSPECTOR_MIN,
  PAGE_INSPECTOR_WIDTH,
  PAGE_WIDE_WIDTH_KEY,
  PAGE_STAGE_MIN,
  savePageInspectorWidth,
  saveStageLive,
  stageFitZoom,
} from "./stage.js";
import { STAGE_FILL_MAX, type StageFillDrawing, StageFitWatch } from "./stage-fit.js";
import { quickMenuEdits, tileHasQuickMenu } from "../watch-menus/tile-quick-menu.js";
import type { MenuTargets } from "../watch-menus/model.js";
import { type Note, type SelectedTilePicture, IS_MAC, HEAD_TILE_MAX_SCALE, WATCH_BAND_RATIO, FIND_FLASH_MS, plural, tileIdOf, NO_TILES_TEXT } from "./editor-shared.js";
import { pageEditorStyles } from "./editor-styles.js";
import { followSheet, sheetOn, sheetPeeking, renderSheetBar } from "./editor-sheet.js";
import {
  renderTileStrip,
  selectedTileInput,
  renderLookStateFace,
  tileStateNow,
  renderTileFootRow,
  selectedTilePicture,
  renderArrangePicture,
  renderArrangeStates,
  renderArrangeLookPicture,
} from "./editor-tile-pictures.js";
import { watchSize, pageTickLocked, renderBarTicks, tickPage, untickNow, renderTopBar, renderTopMenu, renderPagePicker } from "./editor-top.js";
import { type AddDrag, type Gesture, EditorGestures, gesturePage } from "./editor-gestures.js";
import { EditorMoves, type StageToast } from "./editor-moves.js";
import type { MovePage } from "./page-moves.js";
import type { SettingMoves } from "./page-moving.js";
import { MOVE_ARROWS, type OpenSpot, type PlannedMove, moveChanges, pageScreenRows } from "./page-moving.js";
import { PAGE_CONTROLS, PAGE_LOOKS, type PageLook, pageControlOf, pageHasControls, pageLookOf, pageLooksOffered, withPageLook } from "./page-looks.js";
import { markFrames, fitBarDevices, renderStage, setWholePage, renderStageTools, editStage, renderStageHeadParts } from "./editor-stage.js";
import { EditorContext } from "./editor-context.js";

// The entry file asks whether a page draft holds edits before it lets the
// person leave; it cannot import this chunk to find out, so the chunk tells it.
// The tile card's Quick menu edits are saved with the page's, so they count
// too (`quickMenuEdits`). Edits go out by themselves, so a move away sends
// what is left and waits for it, and only what is stuck is asked about.
registerWatchPagesDrafts({
  dirty: () => anyWatchPagesDirty() || quickMenuEdits.dirty,
  unsent: pageEditsStuck,
  savesDone: flushPageEdits,
  drop: () => { quickMenuEdits.discard(); dropAllWatchPages(); },
});

/** The keys held back while a number is dragged (`onKeyDown`). */
const SCRUB_HELD_KEYS: ReadonlySet<string> = new Set(["Escape", "Delete", "Backspace", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);

/** At or below this content width the stage stacks over the settings, the
 * editor scrolls as one page and the top bar wraps onto more rows (the
 * `@container` rules on `.layout.pe-layout` say the same). Since the side
 * card is one column wide (`PAGE_INSPECTOR_WIDTH`), it stays beside the
 * stage down to here: stacked, a click on a tile opened settings out of
 * sight below it (the judges of 2026-12-17, at a 1100px window). */
const PE_STACK_WIDTH = 800;
/** What stands beside an iPad on a stacked stage. */
const PAD_STACK_AIR = 56;
/** From this width up to the wide look (2000px) the tile's settings take
 * half the editor (Jesse's pick B, 2026-12-20), and the stage keeps at
 * least `PE_ROOMY_STAGE_MIN`. The dragged width has its own key, since a
 * width saved for the narrow card would pin this one narrow. */
const PE_ROOMY_WIDTH = 1200;
const PE_ROOMY_STAGE_MIN = 440;
const PE_ROOMY_WIDTH_KEY = "wrist-assistant-panel.pages.roomy-inspector-width.v1";

/** The picked tiles' row thumbnails' box, CSS px: the complication editor's
 * layer thumbs. */
const THUMB_W = 44;
const THUMB_H = 22;
/** A picked tile's picture: the tile's own face, as large as fits this box,
 * with no well around it. */
const TILE_THUMB_H = 30;
/** A page's picture is at most this many times as tall as it is wide: an
 * iPhone's tall pages area shows its top. */
const PAGE_THUMB_MAX_RATIO = 1.4;
/** The tallest a tile can be typed, in rows. */
const TILE_MOST_ROWS = 60;
/** A page in one of the four looks, in the Look tray, px wide. */
const LOOK_THUMB_WIDTH = 78;
/** The tile at the top of its settings while it has no live one to drag on. */
const BENCH_TILE_BOX = { width: 240, height: 150 } as const;
/** The page bar's buttons, by what each opens. */
type PageTray = "look" | "style" | "theme" | "background" | "title" | "more";
const PAGE_TRAY_TITLES: Readonly<Record<PageTray, string>> = {
  look: "A look for every tile on the page",
  style: "A whole style for the page and its tiles",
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
/** The box of the picked tile's picture beside its name, CSS px. */
const TOP_TILE_BOX = { width: 54, height: 38 } as const;
/** The room the Screen 1 mark takes beside a device, px. */
const SCREEN_END_ROOM = 56;
/** Height left free around the device for its shadow, the frame's padding. */
const STAGE_LINES_ROOM = 24;

export { watchPageCopy };

export { pageDevicesText };

/** The page's tiles in reading order: by row, then by column. */
function tilesInReadingOrder(page: WatchPage): WatchPageTile[] {
  return watchPageTiles(page)
    .map((tile, index) => ({ tile, index, rect: tileRectIn(tile, pageColumns(page)) }))
    .sort((a, b) => a.rect.row - b.rect.row || a.rect.col - b.rect.col || a.index - b.index)
    .map((t) => t.tile);
}

/** The part of `home-assistant-js-websocket`'s connection that tells of a
 * reconnect. Both optional: a test double or another frontend may lack them. */
export interface HassConnectionEvents {
  addEventListener?(type: "ready", listener: () => void): void;
  removeEventListener?(type: "ready", listener: () => void): void;
}

/** Fields where keys type text: the editor's own keys stay out of them. A
 * slider or a menu is not one, so Cmd+Z there undoes the edit it made
 * (`watchKeysTypeText`). */
function isTextField(node: EventTarget | undefined): boolean {
  if (!(node instanceof HTMLElement)) return false;
  return watchKeysTypeText(node.tagName, node instanceof HTMLInputElement ? node.type : undefined, node.isContentEditable);
}

/** The roles whose widgets read the arrow keys or Delete themselves. */
const KEYED_ROLES: ReadonlySet<string> = new Set(["listbox", "option", "menu", "menuitem", "slider", "spinbutton", "combobox", "textbox", "tree", "grid", "tab"]);

/** Whether the keys are something's own between the focus and the editor: a
 * slider, a menu, a list, or a box that says so (`data-own-keys`). */
function readsKeys(path: readonly EventTarget[]): boolean {
  for (const node of path) {
    if (!(node instanceof HTMLElement)) continue;
    if (node.classList.contains("inspector")) return false;
    if (node.tagName === "SELECT" || (node.tagName === "INPUT" && ["range", "color", "date", "time"].includes((node as HTMLInputElement).type))) return true;
    if (KEYED_ROLES.has(node.getAttribute?.("role") ?? "") || node.dataset?.["ownKeys"] !== undefined) return true;
  }
  return false;
}

/** Whether no element has focus: the active element, followed through shadow
 * roots, is the body or the document element. */
function nothingFocused(): boolean {
  let active: Element | null = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active === null || active === document.body || active === document.documentElement;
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

export { type StageHiddenReason, stageHiddenReason, stageHiddenText } from "./editor-stage.js";

export { PHONE_FRAME_TEXT, ANDROID_PHONE_FRAME_TEXT } from "./editor-top.js";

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
   * a page can be for and ticked on too. Off, watches only. */
  @property({ attribute: false }) phones = false;
  /** The box in the panel's Watch app header the bar is drawn in
   * (`head-bar.ts`). Without one the bar is drawn on top, as it always was. */
  @property({ attribute: false }) barHost: HTMLElement | undefined = undefined;
  /** The page's address (`library/item-mode.ts`): this one page, edited in
   * the library with no device. Its `id` is the library's, or the page id an
   * app knows the page by, so everything here reads `item`, the address
   * resolved. `watchId` is only the device the page is drawn on, which also
   * lends its catalog, behavior, voice, status pages and pages; the draft is
   * kept under `libraryDraftKey`, and nothing of a device's own (order, Hide
   * here, history) is shown. */
  @property({ attribute: false }) libraryItem: LibraryItemRef | undefined = undefined;
  /** Library mode: open another page of the library, from the page picker. */
  @property({ attribute: false }) onOpenItem?: (id: string) => void;
  /** Library mode: open a device's board focused on it, where its order is
   * changed (the On each device card). */
  @property({ attribute: false }) onOpenBoard?: (ownerId: string) => void;
  /** Open a Designer tile of the page in the complication editor, by the
   * page's library id and the tile's id. The page's draft stays kept, so the
   * editor reads the tile as it is here, saved or not. */
  @property({ attribute: false }) onOpenDesigner?: (itemId: string, tileId: string, start?: DesignerStartWith) => void;
  private readonly headBar = new HeadBar(this);

  @state() watchId?: string;
  /** The kind of device the page is for, which is the one kind it is drawn
   * and edited on (`pageKind`). `watchId` is the first device of that kind
   * that shows it, else the home's first, or undefined with none. */
  @state() previewKind: PageKind = "watch";
  /** Library mode: an On each device Hide here write is running. */
  @state() private hideBusy = false;
  /** The inspector's Help: plain hints under the rows show only while it is
   * on. Off by default, kept in this browser. */
  @state() helpOn = hintsOn();
  /** Library mode: the delivery numbers of every device's records, for the
   * On each device card's sync words; read on open, after each write and
   * on each delivery of pages (`followDeliveries`). */
  @state() private configSummary?: WatchConfigSummary;
  private configSummarySeq = 0;
  /** Stops hearing deliveries; set while a library page is open. */
  private stopDeliveries?: () => void;
  /** The library page open now, in library mode. */
  private openedItem?: LibraryItemRef;
  /** The page's kind was read with the library, so it stands until another
   * page is opened. */
  private kindSettled = false;
  /** The address last resolved, with what it resolved to (`item`). */
  private resolved?: { key: string; item: LibraryItemRef };
  /** The summary revision a quiet read was last asked for. */
  private followedRevision?: number;
  /** Library mode's delete question is open, on this page. */
  @state() private libraryDeleteAsk?: string;
  @state() record?: WatchConfigRecord & { device_kind?: PageKind };
  /** The iPhone's library (`catalog.ts`) for the watch on screen, undefined
   * while there is none. Kept here and never in the draft: it is read only,
   * never saved, undone or merged. */
  @state() catalog?: WatchCatalog;
  /** The watch's own status pages record (the `status_pages` kind), read
   * only, for the status page pickers; undefined before the first read and
   * after one that failed. Its revision 0 means none: the pickers then read
   * the iPhone's list. */
  @state() statusPagesRecord?: { revision: number; document: unknown };
  /** The home's HTTP action library (`http-library.ts`), the same for every
   * watch, read when a watch opens and on a reconnect (it has no live line);
   * undefined before the first read and with an integration older than it. */
  @state() httpLibrary?: WatchHttpLibrary;
  /** The watch's camera refresh setting from its behavior document, for the
   * Camera task's Default words; the phone's defaults until it is read. */
  @state() cameraRefresh: { on: boolean; debounce: string } = watchCameraRefreshDefaults(undefined);
  /** The watch's behavior document as last read, for the Pointer section's
   * read only switches; undefined while there is none or the read failed. */
  @state() behavior?: Readonly<Record<string, unknown>>;
  /** The watch's voice settings document (the `voice` record) as last read,
   * for the voice defaults behind an Assist or Speak tile; undefined while
   * there is none, before the read is in, and after a read that failed. Read
   * only here: the Voice editor writes it. */
  @state() voiceDocument?: Readonly<Record<string, unknown>>;
  /** What the element knows of the home beyond its states (part 3f batch
   * 2): asked the first time a watch is opened and again after a reconnect.
   * Each field undefined until in; a failed call keeps what was known. */
  @state() homeData: WatchHomeData = { musicAssistant: undefined, cloudTTS: undefined };
  /** The shown page's template tiles as Home Assistant renders them, by
   * tile id, each with the text it was asked for. Never in the draft;
   * cleared when another page is opened. */
  @state() templateRenders: ReadonlyMap<string, WatchTemplateRender> = new Map();
  /** The keys Home Assistant refused to render for now, which keep their last
   * value. While there are any the page says so. */
  @state() templateRefused: ReadonlySet<string> = new Set();
  @state() loading = false;
  @state() loadError?: string;
  @state() note?: Note;
  /** An untick of a device in the tick row that would clear menu slots or
   * complication taps there, asking under the row first (`askUntick`). */
  @state() untickAsk?: UntickAsk;
  /** Whether the bar's devices pill has its chips open under it. */
  @state() barDevicesOpen = false;
  /** Whether the bar's device chips are folded into the pill: they did not
   * fit beside the page's whole name. */
  @state() barFold = false;
  /** The width the chips took in the bar when they last stood there, so the
   * pill unfolds only once that much room is free again. */
  barInlineNeed = 0;
  /** The library (`library/store.ts`): every page once, with the devices
   * that have it, read from `library/summary` and read again when any
   * device's pages change. It draws the tick row over the stage, the Pages
   * card's other pages, the On each device card and the delete question.
   * Undefined before the first read and on an integration older than the
   * library, which leaves all of them off. */
  readonly lib = new LibraryController(this, () => this.hass, () => this.linkDevices.map((d) => d.ownerId));
  /** A delete from the library is out. */
  @state() private deletingAll = false;
  /** The panel's list arrives after the panel's first draw. Until it does,
   * the view asks for the devices itself, to tell "none yet" from "not
   * loaded yet". */
  @state() private ownList?: readonly OwnerSummary[];
  private ownListAsked = false;

  @state() selectedPageId?: string;
  @state() selectedTileId?: string;
  /** The tiles picked together (Cmd or Ctrl-click, Shift-click, Select all),
   * the complication editor's `multi`: two or more ids on the shown page, with
   * `selectedTileId` among them as the primary (the last one clicked, and the
   * anchor of a Shift range). Empty for a single selection or none. */
  @state() private multi: ReadonlySet<string> = new Set();
  /** The tile under the pointer on the stage, which the stage tints. */
  @state() stageHoverTileId?: string;
  /** The selected rule of a smart page (`WatchPagesEditorHost.smartRuleId`). */
  @state() selectedSmartRuleId?: string;
  /** The page's name being typed, in the bar or in the inspector's Page.
   * Both fields show it and either's Enter or blur writes it, in one undo
   * step. */
  @state() private renaming?: TypedName;
  /** The page picker's popover is open, and what its find field holds. */
  @state() pickerOpen = false;
  @state() pickerFind = "";
  /** The page picker's New page or Duplicate is making a page. */
  @state() private pickerBusy = false;
  /** The save question (part 3f batch 2): Speak or Assist tiles that will
   * fall back to the default speakers. Worked out again at each draw from
   * the draft, so an edit made meanwhile is shown. */
  @state() saveAsk = false;
  /** Draw the page as the watch does, headers pulling the rows up. Read
   * only. */
  @state() asOnWatch = false;
  /** Draw an iPad page as the iPad turns it upright (`pad-upright.ts`). Read
   * only. */
  @state() upright = false;
  /** Draw the tiles in Home Assistant's real states (the Live switch);
   * off, every tile is drawn lit. Remembered between visits. */
  @state() liveStates = loadStageLive();
  /** Full page: each preview drawn at its page's full height, the
   * stage scrolling, rather than standing in a frame of a set height that
   * its page scrolls inside. One choice for both previews, remembered
   * between visits. */
  @state() wholePage = loadStageWhole();
  /** The page the pictures' frames were last drawn for. */
  framedPageId?: string;
  /** The settings column's width as dragged by the gutter beside it, CSS
   * px, or undefined for the default. Remembered between visits. */
  @state() private inspectorWidth = loadPageInspectorWidth();
  @state() private wideInspectorWidth = loadPageInspectorWidth(undefined, PAGE_WIDE_WIDTH_KEY);
  @state() private roomyInspectorWidth = loadPageInspectorWidth(undefined, PE_ROOMY_WIDTH_KEY);
  /** Test states typed or picked in the Live strip, entity id to state: the
   * previews draw as if Home Assistant said so, Live or all on. Never saved,
   * not part of undo, dropped with another page. */
  @state() testStates = new Map<string, string>();
  /** The state chip the pointer rests on (or that holds focus) in the Live
   * strip: the previews draw its entity in that state, over any pinned test
   * state, until the pointer leaves. */
  @state() hoverState?: { entityId: string; state: string };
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
  pressedSelected = false;
  /** The entity whose test value is being typed in the Live strip. */
  @state() editingValue?: string;
  /** The stage's scale as stepped with the zoom buttons, undefined while it
   * fits. Never remembered between visits: the editor opens on Fit (see
   * `stage.ts`), and a step holds only while it is open. */
  @state() zoom: number | undefined = undefined;
  /** Fit, filling the stage's width and height both (`stage-fit.ts`, the
   * device's size from `stageDrawing`), held while a tile is dragged. No
   * device is measured: each preview stands in a frame and its page scrolls
   * inside it (or, shown whole, the stage scrolls), so Fit fits one screen
   * of the device, never a long page's length. */
  stageFit = new StageFitWatch(this, ".pe-stage-body", () => this.stageScale, () => this.stageDrawing(), () => this.gesture !== undefined);
  /** The top bar's ··· menu is open. */
  @state() topMenuOpen = false;
  /** Copy or move, in the tile's foot and with several picked. */
  @state() goMenuOpen = false;
  /** The menu under Saved is open. */
  @state() saveMenuOpen = false;
  /** Make a copy's dialog, open on the page (`make-copy.ts`). */
  @state() private copyForm?: CopyForm;
  /** Share page's dialog, on the page as shown (`share-page-dialog.ts`). */
  @state() private shareForm?: SharePageForm;
  /** The Add a tile view is open, in the settings column, for the selected
   * page. */
  @state() addTileOpen = false;

  /** The host's measured content width, which decides whether the stage
   * and the settings stack. Zero before the first measurement. */
  @state() hostWidth = 0;
  sizeObserver?: ResizeObserver;
  /** The settings sheet (a phone, a tile picked) pulled up to the bar. */
  @state() sheetFull = false;
  /** The sheet as a bar at the foot only: the tile picked for the person
   * when the page opened (`firstPickDue`), until they open it. */
  @state() sheetPeek = false;
  /** Which of the page's settings is open under the page bar. */
  @state() pageTray?: PageTray;
  /** The note on the stage that says a tile is clicked to edit it, until
   * the first click on one (kept in this browser). */
  @state() coachDone = readCoachDone();
  /** A page was just opened: its first tile is picked once it is read. */
  private firstPickDue = false;
  /** The tile the sheet last brought into view on the stage. */
  sheetTileShown: string | undefined;
  /** When the sheet's last drag ended, so the click that follows it on the
   * grabber does not also toggle the height. */
  sheetDragEnd = 0;
  /** The sticky block at the top (the bar and a note under it) the observer
   * measures, and its height: written to `--pe-top-h` on the host for the
   * sticky columns under it, and kept here for the drag's auto-scroll. */
  private observedTop?: HTMLElement;
  topHeight = 0;

  /** The symbol grids' state (open, searched, recent) for the modules'
   * symbol fields. Not the panel's: its changes must draw this element. */
  private readonly symbols = new SymbolBrowser(() => this.requestUpdate());
  /** The home's page photos: the list, each photo's bytes, upload and
   * delete (`page-photo-store.ts`). */
  private readonly photos = new PagePhotoStore(() => this.hass, () => this.requestUpdate());
  /** A photo's URL for the pictures, once its bytes are in. */
  readonly photoUrl = (id: string): string | undefined => this.photos.url(id);
  /** A listed photo's size, for fitting a tile's icon photo. */
  readonly photoSize = (id: string): { width: number; height: number } | undefined => this.photos.size(id);
  /** The light saved in a tile's icon photo (Light Look). */
  readonly photoGlow = (id: string): OneLookPhotoLight | undefined => this.photos.glow(id);
  /** The On photo a tile's icon photo carries (photo tiles plan, "On photo"). */
  readonly photoOn = (id: string): string | undefined => this.photos.onUrl(id);
  /** That On photo's tint mask (photo tiles plan, "On photo tint"). */
  readonly photoOnMask = (id: string): string | undefined => this.photos.onMask(id);
  /** The modules' view state (`WatchPagesEditorHost.uiState`). */
  readonly uiState = new Map<string, unknown>();
  /** A drag on a number field running now: one undo step. */
  readonly scrub = new ScrubRun();
  /** The title or box that drag holds: when it leaves the tree (its tile
   * went, its section folded) no end can come from it. */
  private scrubHandle?: Element;
  /** `memoIcons`: the provider and tick the memo was made for. */
  private iconMemo?: { provider: IconProvider; tick: number; icons: IconProvider };

  /** The gesture under way, which `editor-gestures.ts` holds. */
  get gesture(): Gesture | undefined {
    return this.gestures.gesture;
  }

  set gesture(value: Gesture | undefined) {
    this.gestures.gesture = value;
  }
  /** A control to focus once drawn, by selector: the page picker's find
   * field when it opens, its button when it shuts. */
  private focusAfter?: string;
  revealTile = false;
  /** A pick of several was just dragged: the click the browser sends after
   * the pointer up is no plain click, and must not collapse the pick. Cleared
   * by that click, the next press, or the next task. */
  swallowTileClick = false;
  /** The looks the Look card drew last, kept for a running drag. */
  readonly arrangeLookPictures = new Map<string, TemplateResult>();
  /** The picture's grid as last drawn, by its kind of device, for the pointer arithmetic: its
   * screen in points, its side room (the watch's side safe area, none on an
   * iPhone) and its room above on a page that is not full screen (the
   * watch's 34 for its clock, the iPhone's 4). */
  stageGeom: Partial<Record<WatchScreen, { screen: { width: number; height: number }; sideInset: number; topInset: number; fit: FitRows | undefined; columns?: number }>> = {};
  /** The page the stage drew last, so its tiles do not glide on the draw that
   * opens another. */
  drawnPageId?: string;
  /** What just happened, at the stage's foot (`EditorMoves.toast`). */
  @state() stageToast?: StageToast;
  /** The scale the picture was drawn at last, by its kind of device, so a scale change draws once
   * without the fade. */
  drawnScales: Partial<Record<WatchScreen, number>> = {};
  /** What a resize took from its tile, floating over the settings so nothing
   * moves. It holds for that tile and that document: any edit or undo ends it. */
  @state() resizeLoss?: { tileId: string; text: string; document: WatchPagesDocument };
  private shownDialog?: HTMLDialogElement;
  /** The connection whose `ready` event this element listens to. */
  private readyConnection?: HassConnectionEvents;

  /** The pointer gestures on the stage (`editor-gestures.ts`). */
  readonly gestures: EditorGestures = new EditorGestures(this);

  /** Every move the pointer does not make (`editor-moves.ts`). */
  readonly moves: EditorMoves = new EditorMoves(this);

  /** The Look card's side of the editor (`editor-parts.ts`). */
  readonly parts: EditorParts = new EditorParts(this);

  /** Which tiles a change of the settings is for (`editor-levels.ts`). */
  readonly levels: EditorLevels = new EditorLevels(this);

  /** The saving of every change (`editor-save.ts`). */
  readonly saves: EditorSaves = new EditorSaves(this);

  /** What the editor reads from Home Assistant (`editor-context.ts`). */
  readonly context: EditorContext = new EditorContext(this);

  get watches(): OwnerSummary[] {
    return watchAppDevices(this.owners.length > 0 ? this.owners : (this.ownList ?? []), this.phones);
  }

  /** The page's draft, while there is a record to edit. */
  get draft(): WatchPagesDraft | undefined {
    const key = this.recordKey;
    if (key === undefined || this.record === undefined || this.record.revision <= 0) return undefined;
    return keptWatchPagesDraft(key);
  }

  /** What the page's record, its kept draft and its kept selection are
   * keyed by: the page's `libraryDraftKey`. */
  get recordKey(): string | undefined {
    const item = this.item;
    return item === undefined ? undefined : libraryDraftKey(item);
  }

  /**
   * The page the address names, by its library id. The apps open the panel at
   * `/library/pages/<page id>/<device>`, and a watch's page and an iPhone's
   * page can have one page id, so the device's kind says which of the two is
   * meant (`addressedPage`). Undefined while an address with a device waits
   * for the library or for the devices. Once found it stays, so a page
   * deleted meanwhile never turns into the other kind's page of the same id.
   * A library that cannot be read leaves the id as it came.
   */
  get item(): LibraryItemRef | undefined {
    const ref = this.libraryItem;
    if (ref === undefined) return undefined;
    const key = `${ref.id}|${ref.from ?? ""}`.toUpperCase();
    if (this.resolved?.key === key) return this.resolved.item;
    const lib = this.lib.library;
    const state = this.lib.readState;
    if (lib === undefined) return ref.from !== undefined && (state === "idle" || state === "loading") ? undefined : ref;
    if (ref.from !== undefined && this.owners.length === 0 && this.ownList === undefined) return undefined;
    const entry = addressedPage(lib, ref.id, this.kindOfDevice(ref.from));
    if (entry === undefined) return ref;
    this.resolved = { key, item: sameId(entry.id, ref.id) ? ref : { ...ref, id: entry.id } };
    return this.resolved.item;
  }

  /** The library's entry for the open page; undefined before the library is
   * read, or for a page it does not list yet. */
  get entry(): LibraryItem | undefined {
    const lib = this.lib.library;
    const item = this.item;
    return lib === undefined || item === undefined ? undefined : libraryItem(lib, "pages", item.id);
  }

  /** The kind of page one of the home's devices is for, or undefined for one it does not
   * list. */
  private kindOfDevice(ownerId: string | undefined): PageKind | undefined {
    const owner = ownerId === undefined ? undefined : this.ownerList.find((o) => sameId(o.owner_watch_id, ownerId));
    return owner === undefined ? undefined : ownPageKind({ kind: deviceKindOf(owner) === "iphone" ? "iphone" : "watch", form: ipadPagesHere() ? owner.form : undefined });
  }

  /** An iPad page is shown as it is upright. */
  get uprightOn(): boolean {
    return this.upright && this.onPad;
  }

  /** Editing is off while a page with headers is shown as on the watch, and
   * while an iPad page is shown upright. */
  editingOff(page = this.currentPage()): boolean {
    if (this.uprightOn) return page !== undefined;
    return this.asOnWatch && page !== undefined && watchPageHasHeader(page);
  }

  /** A tile is being moved or resized: an edit from anywhere else waits. A
   * save out makes nothing wait, since every change is saved while the person
   * goes on. */
  get busy(): boolean {
    return this.gesture !== undefined;
  }

  /** A change from elsewhere waits: `busy`, a number being dragged, or a
   * save out, which merges by itself. The drag edits (it is no gesture of
   * `busy`), but a merge under it would be undone by its next step, and the
   * next save would write that back. */
  get holdReload(): boolean {
    return this.busy || this.scrub.active || (this.draft?.saving ?? false);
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
    watchSize(this);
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
    this.saves.detach();
    this.headBar.clear();
    this.sizeObserver?.disconnect();
    this.observedTop = undefined;
    if (this.findFlash !== undefined) clearTimeout(this.findFlash.timer);
    this.findFlash = undefined;
    this.stopListeningForReconnect();
    this.context.reloadPending = false;
    this.gestures.cancelGestures();
    this.moves.closeToast();
    this.endScrub();
    this.context.endSubscription();
    this.stopDeliveries?.();
    this.stopDeliveries = undefined;
    this.stopTemplates();
    this.context.loadSeq++;
    this.context.catalogSeq++;
    this.context.statusPagesSeq++;
    this.context.httpLibrarySeq++;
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
      const item = this.item;
      if (item !== undefined) this.followLibraryItem(item);
    }
    this.saves.follow();
    this.reconcileSelection();
    this.levels.settle();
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
    this.saves.wake();
    // Deliveries while the socket was down sent no event either.
    if (this.isConnected) void this.readConfigSummary();
    const watchId = this.watchId;
    if (!this.isConnected || watchId === undefined) return;
    // A catalog the phone published while the socket was down sent no event.
    void this.context.loadCatalog(watchId);
    void this.loadHttpLibrary();
    void this.context.loadVoice(watchId);
    void this.context.loadStatusPages(watchId);
    // A photo the phone handed over meanwhile, or a read that failed.
    if (this.photos.listState !== "idle") void this.photos.refreshList();
    // Music Assistant or the cloud may have come or gone meanwhile, and a
    // template's entities moved without the preview hearing.
    this.context.loadHomeData();
    if (this.context.templateSignature !== undefined) this.context.scheduleTemplates(0, true);
  };

  /** A save of the page ended (`EditorSaves`). What was sent is what the
   * record holds now, so it is not read again; what came in meanwhile is. */
  pageSaved(result: WatchPagesSaveResult): void {
    const draft = this.draft;
    const key = this.recordKey;
    if (draft === undefined || key === undefined || this.record === undefined) return;
    if (!result.ok) {
      if (result.code !== "offline") void this.load(key, true);
      return;
    }
    this.record = { ...this.record, revision: draft.revision, document: draft.base };
    // The save is still out until its promise settles, a moment from now.
    void Promise.resolve(draft.saveDone).then(() => this.context.flushPending());
    // A save reaches every device that has the page: their sync words follow.
    void this.readConfigSummary();
    // Which photos a page uses has moved: the delete buttons follow.
    if (this.photos.listState !== "idle") void this.photos.refreshList();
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
    // The library's store is there only after the first `willUpdate`, so an
    // address that waited for a library already read is opened now.
    if (this.hass !== undefined && this.openedItem === undefined && this.item !== undefined) this.requestUpdate();
    this.placeScreenEnds();
    markFrames(this);
    this.gestures.placeOver();
    this.headBar.draw(this.barHost, () => this.renderTopBar(this.draft));
    fitBarDevices(this);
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
    followSheet(this);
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
  isPicked(id: string): boolean {
    if (id === "") return false;
    if (this.multi.size === 0) return sameWatchId(id, this.selectedTileId);
    for (const picked of this.multi) if (sameWatchId(picked, id)) return true;
    return false;
  }

  /** Whether several tiles are picked together. */
  get multiPicked(): boolean {
    return this.multi.size >= 2;
  }

  /** The page's tile ids in reading order, each once; tiles with no id are
   * left out, since no edit can name them. */
  readingIds(page: WatchPage): string[] {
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
  pickedIds(page: WatchPage | undefined = this.currentPage()): string[] {
    if (page === undefined) return [];
    if (this.multi.size === 0) {
      const id = this.selectedTileId;
      return id !== undefined && this.tileOn(page, id) !== undefined ? [id] : [];
    }
    return this.readingIds(page).filter((id) => this.isPicked(id));
  }

  /** Pick these tiles, `primary` the selected one among them. Two or more
   * are a pick of several; one is a plain selection of it; none, nothing. */
  setPick(ids: readonly string[], primary: string | undefined): void {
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
  clickTile(id: string, e: { shiftKey: boolean; metaKey: boolean; ctrlKey: boolean }): void {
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
  selectAll(): void {
    const page = this.currentPage();
    if (page === undefined || isSmartWatchPage(page) || isMapWatchPage(page)) return;
    const ids = this.readingIds(page);
    if (ids.length === 0) return;
    this.setPick(ids, this.selectedTileId ?? ids[0]);
  }

  /** The document as the devices get it, each tile with the looks its kind and
   * its page give it (`page-styles.ts`): what is drawn and what the settings
   * read. */
  get shown(): WatchPagesDocument | undefined {
    return this.draft === undefined ? undefined : shownDocument(this.draft.document);
  }

  /** The page shown, as the devices get it. */
  currentPage(): WatchPage | undefined {
    const document = this.shown;
    return document === undefined || this.selectedPageId === undefined ? undefined : findWatchPage(document, this.selectedPageId);
  }

  /** The page shown, as the library keeps it: with its layers, and what each
   * tile keeps for itself. */
  storedPage(): WatchPage | undefined {
    const document = this.draft?.document;
    return document === undefined || this.selectedPageId === undefined ? undefined : findWatchPage(document, this.selectedPageId);
  }

  tileOn(page: WatchPage, tileId: string): WatchPageTile | undefined {
    return watchPageTiles(page).find((t) => sameWatchId(t.id, tileId));
  }

  /** The stage's tint on the tile under the pointer (`stageHoverTileId`).
   * Another tile's leave does not take it away. */
  peekStageTile(id: string, on: boolean): void {
    if (id === "") return;
    if (on) this.stageHoverTileId = id;
    else if (sameWatchId(id, this.stageHoverTileId)) this.stageHoverTileId = undefined;
  }

  /** Select one tile, or none; a pick of several collapses to it. */
  selectTile(tileId: string | undefined): void {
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

  endCoach(): void {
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
    // A choice tried on the old tiles is not one for the new, nor is a part.
    forgetTileTry(this.uiState);
    forgetArrangePickedPart(this.uiState);
    this.endScrub();
  }

  /** A tile's button on the stage. */
  tileButton(tileId: string): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>(`.pe-tile[data-tile="${CSS.escape(tileId)}"]`);
  }

  // ── library mode ───────────────────────────────────────────────────────

  /**
   * The kind of device the open page is for: what Home Assistant says, in the
   * library or with the page itself; else the device it was opened from; else
   * the devices that have it (`pageKindOf`). The last two are for a page from
   * when one page was for both kinds, which is opened as the page of one.
   */
  private pageKind(ref: LibraryItemRef): PageKind {
    const entry = this.entry;
    return entry?.deviceKind ?? (sameLibraryItem(ref, this.openedItem) ? this.record?.device_kind : undefined)
      ?? this.kindOfDevice(ref.from)
      ?? (entry === undefined ? startPreviewKind(this.watches, ref, undefined) : pageKindOf(entry, this.linkDevices));
  }

  /** Follow the open page: its kind and the device it is drawn on, the page
   * read when the address moves to another, and read again quietly once the
   * summary says it moved on elsewhere. */
  private followLibraryItem(ref: LibraryItemRef): void {
    const owners = libraryOwners(this.lib.library, ref);
    const another = !sameLibraryItem(ref, this.openedItem);
    const kind = this.pageKind(ref);
    // The kind is the page's own. Only a page still for both kinds takes the
    // one its devices say, once, so a tick does not turn it over.
    const fixed = (this.entry?.deviceKind ?? this.record?.device_kind) !== undefined;
    if (another || !this.kindSettled || fixed) {
      const turned = !another && kind !== this.previewKind;
      this.previewKind = kind;
      this.kindSettled = owners !== undefined;
      if ((another || turned) && !fixed) this.forgetOtherKind(ref);
      if (turned && !fixed) this.openItem();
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

  /** A page still for both kinds is one draft for each: a draft with no edits
   * in it, kept from the other kind, is read again as this one's. */
  private forgetOtherKind(ref: LibraryItemRef): void {
    const key = libraryDraftKey(ref);
    if (keptWatchPagesDraft(key)?.dirty === false) forgetWatchPagesDraft(key);
  }

  /** Read every device's delivery numbers, for the On each device card. An
   * integration older than the summary leaves the sync words out. */
  private async readConfigSummary(): Promise<void> {
    const hass = this.hass;
    if (hass === undefined || this.item === undefined) return;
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
    const ref = this.item;
    if (hass === undefined || ref === undefined || this.hideBusy) return;
    this.hideBusy = true;
    const name = this.linkDevices.find((d) => sameId(d.ownerId, ownerId))?.name ?? "the device";
    try {
      const result = await changeDevicePicks(picksIO(hass), ownerId, "pages", { hidden, id: this.entry?.pageId ?? ref.id });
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
    this.context.catalogSeq++;
    this.statusPagesRecord = undefined;
    this.context.statusPagesSeq++;
    this.cameraRefresh = watchCameraRefreshDefaults(undefined);
    this.behavior = undefined;
    this.context.behaviorSeq++;
    this.voiceDocument = undefined;
    this.context.voiceSeq++;
    if (watchId === undefined) this.context.endSubscription();
    else this.context.startSubscription(watchId);
    this.context.loadContext(watchId);
  }

  /** Open the library page: everything about the page shown before is
   * dropped, and its record read. A quiet open (back in the tree) keeps what
   * is on screen until the read is in. */
  private openItem(quiet = false): void {
    const key = this.recordKey;
    if (key === undefined) return;
    if (!quiet) {
      this.context.reloadPending = false;
      this.gestures.cancelGestures();
      this.note = undefined;
      // What "Put the page back" goes back to.
      keptWatchPagesDraft(key)?.opened();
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
  contextPages(document: WatchPagesDocument): WatchPagesDocument {
    const lib = this.lib.library;
    const watchId = this.watchId;
    const item = this.item;
    if (item === undefined || lib === undefined || watchId === undefined) return document;
    const editing = watchPagesOf(document);
    const theirs = (pagesDocumentFor(lib, watchId).pages as WatchPage[]).filter((p) => !editing.some((e) => sameWatchId(watchPageId(e), watchPageId(p)))).map(resolvePageStyles);
    return { ...document, pages: [...editing, ...theirs] };
  }

  /** The pages a Go to page or Peek page tile can pick: `contextPages`, or
   * with no device of the kind shown (an iPhone preview in a home with no
   * iPhone), every page of the home for that kind, since none of them is any
   * less there. */
  private linkPages(document: WatchPagesDocument): WatchPagesDocument {
    const lib = this.lib.library;
    if (lib === undefined || this.watchId !== undefined) return this.contextPages(document);
    const editing = watchPagesOf(document);
    const rest = (openablePages(lib, this.previewKind).map((e) => e.item) as WatchPage[]).filter((p) => !editing.some((e) => sameWatchId(watchPageId(e), watchPageId(p)))).map(resolvePageStyles);
    return { ...document, pages: [...editing, ...rest] };
  }

  // ── editing ────────────────────────────────────────────────────────────

  /** Every edit goes through here: one undo step, or a step of a coalesced
   * run. */
  edit(next: WatchPagesDocument, options?: WatchPagesApplyOptions): boolean {
    const draft = this.draft;
    if (!draft) return false;
    const was = draft.document;
    // Read now: a tile the edit deletes is no longer on the page after it.
    const pick = this.moves.pickNow();
    const changed = draft.apply(next, options);
    if (changed) {
      // An undo back to here brings this pick with it.
      this.moves.keepPick(was, pick);
      this.moves.closeToast();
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
    this.context.flushPending();
  }

  /** What the two 3c modules are handed on each draw, for the selected page
   * (`editor-host.ts`). Undefined while there is nothing to edit. It reads the
   * page as it is shown, and what is made of it is stored by `store`: a change
   * of the page keeps each look where it is set, one of a tile is the tile's
   * own, or goes to the level its settings are on (`editor-levels.ts`). */
  private editorHost(page: WatchPage | undefined, store: StoreOptions = { level: "held" }): WatchPagesEditorHost | undefined {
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
      const document = shownDocument(draft.document);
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
      ...(this.previewKind === "ipad" ? { form: "ipad" as const } : {}),
      pageId,
      uiState: this.uiState,
      // A refused edit (`busy`) changes nothing: the drag under way began on
      // the document as it is.
      apply: (next: WatchPagesDocument, options?: WatchPagesApplyOptions) => {
        if (this.draft !== draft || busyNow()) return false;
        const before = draft.document;
        if (!this.edit(this.moves.keepScreen(before, storeShownEdit(before, next, store)), this.scrub.options(options))) return false;
        this.levels.stored(before, pageNow(), store);
        return true;
      },
      applyMoves: (next: WatchPagesDocument, moves: SettingMoves, options?: WatchPagesApplyOptions) => {
        if (this.draft !== draft || busyNow()) return false;
        const before = draft.document;
        if (!this.moves.applySetting(storeShownEdit(before, next, store), moves, (d) => this.edit(d, this.scrub.options(options)))) return false;
        this.levels.stored(before, pageNow(), store);
        return true;
      },
      endCoalesce: () => this.draft?.endCoalesce(),
      selectTile: (id: string | undefined) => {
        this.selectTile(id);
        if (id !== undefined) this.revealTile = true;
      },
      selectSmartRule: (id: string | undefined) => {
        this.selectedSmartRuleId = id;
      },
      ...(this.onOpenDesigner === undefined ? {} : {
        openDesigner: (tileId: string, start?: DesignerStartWith) => this.onOpenDesigner?.(this.item?.id ?? pageId, tileId, start),
      }),
      requestUpdate: () => this.requestUpdate(),
      deviceSiblings: (entityId: string) => watchDeviceSiblings(this.hass?.entities, entityId),
      loadImageSize: (url: string) => this.loadImageSize(url),
      photos: this.photos,
      pageInHome: (id: string) => {
        const lib = this.lib.library;
        return lib === undefined ? undefined : pageForKind(lib, this.previewKind, id)?.item as WatchPage | undefined;
      },
    };
    return extendHost(base, {
      document: () => shownDocument(draft.document),
      page: pageNow,
      otherPages: () => listedWatchPages(this.linkPages(shownDocument(draft.document))).filter((p) => !sameWatchId(p.id, pageId)),
      // The element's, read live: a catalog that arrives while a picker is
      // open is the one its next pick reads.
      catalog: () => this.pickerCatalog,
      voice: () => this.context.voiceDefaults,
      cameraRefreshDefaults: () => this.cameraRefresh,
      behavior: () => this.behavior,
      musicAssistant: () => watchMusicAssistantPresent(this.homeData.musicAssistant, this.hass?.entities),
      cloudTTS: () => this.homeData.cloudTTS,
      homeMap: () => this.homeMapDoc(),
      templateRenders: () => this.templateRenders,
      oneLook: () => this.oneLookOn(),
      pickers: () => this.pagePickers(),
      liveOff: () => this.liveOff(),
      looksOff: () => this.looksOff(),
      subjectsOff: () => subjectsOffText(this.drawnOn()),
      styleOff: () => this.looksOff("a style"),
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
  memoIcons(): IconProvider {
    const provider = this.icons ?? NO_ICONS;
    const memo = this.iconMemo;
    if (memo !== undefined && memo.provider === provider && memo.tick === this.iconsTick) return memo.icons;
    const icons = memoIconNames(provider);
    this.iconMemo = { provider, tick: this.iconsTick, icons };
    return icons;
  }

  /** Open Add a tile: from a dashed spot, the tile picked there lands in it. */
  openAddTile(spot?: OpenSpot): void {
    const page = this.currentPage();
    if (this.busy || this.editingOff() || page === undefined || isSmartWatchPage(page) || isMapWatchPage(page)) return;
    this.pickerOpen = false;
    this.moves.openedAt(spot);
    this.addTileOpen = true;
    this.sheetPeek = false;
    // The view stands in the settings column; its search takes the keys. In the
    // sheet it does not: a phone's keyboard would come up over the page.
    if (!this.stacked) this.focusAfter = "#at-search";
  }

  undo(): void {
    this.across("undo", () => this.stepBack((draft) => draft.undo()));
  }

  redo(): void {
    this.across("redo", () => this.stepBack((draft) => draft.redo()));
  }

  /** Tiles are on their way to another page: no other step until they are there. */
  private crossing = false;

  /** `go`, after what has to be done elsewhere first (`WatchPagesDraft.ahead`):
   * tiles that leave this page again are on the other one by then. When they
   * could not go there, or this page is another one meanwhile, nothing is done. */
  across(way: "undo" | "redo" | "putBack", go: () => void): void {
    const draft = this.draft;
    if (draft === undefined || this.crossing) return;
    const ahead = draft.ahead(way);
    if (ahead === undefined) return go();
    this.crossing = true;
    this.moves.closeToast();
    void ahead.run().then((done) => {
      this.crossing = false;
      if (!done) return this.requestUpdate();
      if (this.draft === draft && (way === "putBack" || draft.ahead(way)?.step === ahead.step)) go();
      else ahead.drop();
    });
  }

  /** One step through the history, with the pick it was left with. */
  private stepBack(go: (draft: WatchPagesDraft) => boolean): void {
    const draft = this.draft;
    if (draft === undefined) return;
    const was = draft.document;
    this.moves.keepPick(was, this.moves.pickNow());
    if (!go(draft)) return;
    this.moves.closeToast();
    const pick = this.moves.pickOf(draft.document);
    if (pick !== undefined) {
      this.leaveTile();
      this.multi = new Set(pick.ids.length > 1 ? pick.ids : []);
      this.selectedTileId = pick.primary;
      this.levels.restore(pick.level);
      // The keys go with it, when they were a tile's.
      if ((this.renderRoot as ShadowRoot).activeElement?.classList?.contains("pe-tile")) this.focusTile();
    }
    this.requestUpdate();
  }

  /** A page as the moving rules read it. */
  movePage(page: WatchPage): MovePage {
    return this.moves.movePage(page);
  }

  /** The tiles' names by their ids in the moving rules. */
  moveNames(page: WatchPage): (moveId: string) => string {
    return this.moves.names(page);
  }

  /** Make a move, one undo step (`EditorMoves.apply`). */
  applyMove(planned: PlannedMove, options?: { offerKeep?: boolean }): boolean {
    return this.moves.apply(planned, options);
  }

  closeToast(): void {
    this.moves.closeToast();
  }

  /** Save now (⌘S, and the speakers question's answer). Every change is
   * saved by itself; this only does not wait (`EditorSaves.now`). */
  save(anyway = false): Promise<WatchPagesSaveResult | undefined> {
    return this.saves.now(anyway);
  }

  // ── the page ───────────────────────────────────────────────────────────

  /** What a name field draws and calls, in the bar or in the inspector. */
  nameField(page: WatchPage): NameFieldInput {
    const pageId = watchPageId(page);
    const typed = this.renaming !== undefined && sameWatchId(this.renaming.pageId, pageId) ? this.renaming.value : undefined;
    return {
      name: typeof page.name === "string" ? page.name : "",
      typed,
      label: "Page name",
      placeholder: "Page name",
      disabled: false,
      onInput: (value) => { this.renaming = { pageId, value }; },
      onCommit: () => this.commitRename(),
      onCancel: () => { this.renaming = undefined; },
    };
  }

  /** All pages, once the last change is saved. */
  leave(): void {
    this.saves.go(() => this.onBack?.());
  }

  /** Whether a name field holds another name than the page has, which only
   * Enter or leaving the field writes. */
  get nameTyped(): boolean {
    const document = this.draft?.document;
    return this.renaming !== undefined && document !== undefined
      && setWatchPageName(document, this.renaming.pageId, this.renaming.value) !== document;
  }

  /** The typed name into the draft, one undo step. Empty, or the name it
   * already had, writes nothing and the field goes back. Whether it wrote. */
  writeTypedName(): boolean {
    const renaming = this.renaming;
    if (!renaming) return false;
    this.renaming = undefined;
    const document = this.draft?.document;
    if (document === undefined) return false;
    this.draft?.endCoalesce();
    return this.edit(setWatchPageName(document, renaming.pageId, renaming.value));
  }

  /** Enter, or clicking away from a name field: one undo step, saved as
   * every change is. */
  private commitRename(): void {
    this.writeTypedName();
  }

  // ── the page picker ────────────────────────────────────────────────────

  /** Open the page picker's popover with its find field empty and focused,
   * or shut it. */
  togglePicker(): void {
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
  closePicker(refocus: boolean): void {
    if (!this.pickerOpen) return;
    this.pickerOpen = false;
    if (refocus) this.focusAfter = ".pe-pp";
  }

  /** Open another page of the library in this editor, once this one is
   * saved. The open page itself just shuts the popover. */
  openPickedPage(id: string): void {
    this.closePicker(false);
    if (sameId(id, this.item?.id)) {
      this.focusAfter = ".pe-pp";
      return;
    }
    this.saves.go(() => this.onOpenItem?.(id));
  }

  /** Why New page and Duplicate cannot make a page now, or undefined when
   * they can: a page the library makes is on no device, an
   * administrator's, as on the Pages board. */
  pickerMakeRefusal(): string | undefined {
    if (this.lib.store === undefined) return "The library is not read yet.";
    if (this.hass?.user?.is_admin !== true) return "Only an administrator can make a page.";
    if (this.pickerBusy) return "Making the page…";
    return undefined;
  }

  /** The picker's New page: an empty page in the library for the same kind
   * of device, named as the app names the next page (`newWatchPageName` over
   * that kind's pages), on no device yet, then open here. */
  async newPickedPage(): Promise<void> {
    const store = this.lib.store;
    if (store === undefined || this.pickerMakeRefusal() !== undefined) return;
    const lib = this.lib.library;
    const name = newWatchPageName({ schemaVersion: 1, pages: lib === undefined ? [] : pagesOfKind(lib, this.previewKind).map((e) => e.item) });
    await this.makeLibraryPage(store, newPageOfKind(randomWatchId().toUpperCase(), name, this.previewKind), "Not made");
  }

  /** The picker's Duplicate: the open page as it stands here, unsaved edits
   * and all, as a new page in the library named "<name> copy", on no device
   * yet (`watchPageCopy`), then open here. */
  async duplicatePage(): Promise<void> {
    const store = this.lib.store;
    const page = this.storedPage();
    if (store === undefined || page === undefined || this.pickerMakeRefusal() !== undefined) return;
    this.writeTypedName();
    const now = this.storedPage() ?? page;
    await this.makeLibraryPage(store, watchPageCopy(now, randomWatchId(), `${watchPageName(now)} copy`), "Not copied");
  }

  private async makeLibraryPage(store: NonNullable<LibraryController["store"]>, page: WatchPage, failed: string): Promise<void> {
    this.pickerBusy = true;
    const made = await store.createItem("pages", { schemaVersion: 1, pages: [page] }, this.previewKind);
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
  onPickerGridKey(e: KeyboardEvent): void {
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
  onPickerFindKey(e: KeyboardEvent): void {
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
  pickTileWithNoId(tile: WatchPageTile): void {
    const document = this.draft?.document;
    const page = this.currentPage();
    if (document === undefined || page === undefined || this.busy || this.editingOff(page)) return;
    // The tile clicked is the one drawn; the id goes on the one it is drawn of.
    const stored = watchPageTiles(this.storedPage() ?? page)[watchPageTiles(page).indexOf(tile)] ?? tile;
    const given = giveWatchTileId(document, watchPageId(page), stored);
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
    const entry = this.entry;
    const owners = [...(entry?.owners ?? [])];
    const name = entry?.name ?? "the page";
    this.closeAsk();
    store.deleteItemLater("pages", this.item?.id ?? pageId, `Deleted ${name}.`, async () => {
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
    const entry = this.entry;
    const owners = entry?.owners ?? [];
    const from = this.item?.from;
    const here = from !== undefined && entry !== undefined && owners.length > 1 && owners.some((o) => sameId(o, from)) ? from : undefined;
    const busy = this.deletingAll;
    return html`<dialog class="pe-ask pe-lib-del-ask" aria-labelledby="pe-lib-del-title"
      @cancel=${(e: Event) => { if (busy) e.preventDefault(); }}
      @close=${() => { if (!this.deletingAll) this.libraryDeleteAsk = undefined; }}>
      <h3 id="pe-lib-del-title">${libraryDeleteTitle(watchPageName(page))}</h3>
      <p>${libraryDeleteText(owners.length, here === undefined ? undefined : this.deviceName(here))}</p>
      <div class="pe-ask-foot">
        <button class="pe-btn" ?disabled=${busy} @click=${() => this.closeAsk()}>Cancel</button>
        ${here === undefined || entry === undefined ? nothing : html`<button class="pe-btn pe-danger pe-del-here" ?disabled=${busy}
          title=${`Take it off ${this.deviceName(here)} only`}
          @click=${() => { this.closeAsk(); this.tickPage(entry, here, false); }}>${DELETE_THIS_DEVICE}</button>`}
        <button class="pe-btn pe-primary pe-danger pe-del-all" ?disabled=${busy}
          @click=${() => void this.deleteItemFromLibrary()}>${busy ? "Deleting…" : owners.length > 1 ? DELETE_EVERY_DEVICE : "Delete"}</button>
      </div>
    </dialog>`;
  }

  // ── tiles ──────────────────────────────────────────────────────────────

  /** Delete the one tile named, or else every picked tile, in one edit. */
  deleteTile(tileId?: string): void {
    this.moves.remove(tileId);
  }

  /** How many of these tiles may be copied onto their page now. */
  copyableCount(page: WatchPage, ids: readonly string[]): number {
    return ids.filter((id) => {
      const tile = this.tileOn(page, id);
      return tile !== undefined && this.duplicateRefusal(page, tile) === undefined;
    }).length;
  }

  /** Why a tile cannot be copied onto its own page, or undefined when it can. */
  duplicateRefusal(page: WatchPage, tile: WatchPageTile): string | undefined {
    return this.moves.duplicateRefusal(page, tile);
  }

  /** Copy the one tile named, or else every picked tile that may be copied, and
   * pick the copies. */
  duplicateTile(tileId?: string): void {
    this.moves.duplicate(tileId);
  }

  /** Give the stage the keys: a tile's button there, or the screen itself. On a
   * phone, or with Add a tile's search open, the focus stays where it is. */
  focusTile(id: string | undefined = this.selectedTileId): void {
    if (this.stacked || this.addTileOpen) return;
    void this.updateComplete.then(() => {
      const to = (id === undefined ? null : this.tileButton(id)) ?? this.renderRoot.querySelector<HTMLElement>(".pe-screen");
      to?.focus({ preventScroll: true });
    });
  }

  // ── keyboard ───────────────────────────────────────────────────────────

  /** The editor's keys work while focus is inside it, and while nothing has
   * focus (a click on an empty part of the page leaves it on the body), so a
   * click beside the editor does not switch it off. The keys that act on
   * the picked tiles (arrows, Delete, Backspace) go to them from the stage (a
   * tile, a handle, the screen), with nothing focused, and after a press on
   * something in their settings, but for a field, a slider, a menu or a list,
   * which reads those keys itself. On the bars, the page picker or a link they
   * keep their own meaning. Shift and an arrow is the size. Tab picks the next
   * tile from the stage (`stepPick`). Escape steps out one thing at a time
   * (`stepOut`). */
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
      this.gestures.cancelGestures();
      return;
    }
    if (e.key === "Escape" && this.pickerOpen) {
      // From its find field too.
      e.preventDefault();
      this.closePicker(true);
      return;
    }
    if (e.key === "Escape" && this.saveMenuOpen) {
      e.preventDefault();
      this.saveMenuOpen = false;
      void this.updateComplete.then(() => this.headBar.query(this.renderRoot, ".pe-sv")?.focus());
      return;
    }
    if (e.key === "Escape" && this.topMenuOpen) {
      e.preventDefault();
      this.topMenuOpen = false;
      void this.updateComplete.then(() => this.headBar.query(this.renderRoot, ".wa-bar .tb-more")?.focus());
      return;
    }
    const inPanel = path.some((n) => n instanceof HTMLElement && n.classList.contains("inspector"));
    if (isTextField(path[0])) {
      // Out of a field of the settings, back to the tile: its text is kept, as
      // a click elsewhere keeps it.
      if (e.key === "Escape" && inPanel && !this.addTileOpen && this.selectedTileId !== undefined) {
        e.preventDefault();
        this.focusTile();
        return;
      }
      // An empty search has nothing of its own to undo.
      const find = path[0] as HTMLInputElement;
      if (!(mod && !e.altKey && key === "z" && find.id === "at-search" && find.value === "")) return;
    }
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
    const onStage = path.some((n) => n instanceof HTMLElement && n.classList.contains("pe-screen"));
    // The template's large window lies over the page: nothing under it is meant.
    if (this.renderRoot.querySelector(".te-d:popover-open") !== null) return;
    const free = onStage || nothingFocused();
    const forTile = (free || (inPanel && !this.addTileOpen && !readsKeys(path))) && this.selectedTileId !== undefined && !this.editingOff() && !dragging;
    if (forTile && mod && !e.shiftKey) {
      // The letter by its place on the keyboard: Option turns C and V into
      // other characters on a Mac.
      const look = e.altKey ? { KeyC: () => this.moves.copyLook(), KeyV: () => this.moves.pasteLook() }[e.code] : undefined;
      const run = look ?? (!e.altKey && key === "d" ? () => this.duplicateTile() : undefined);
      if (run !== undefined) {
        e.preventDefault();
        run();
        return;
      }
    }
    if (mod || e.altKey || dragging) return;
    // A part is picked on the Look card and the focus went with what it was
    // on: the key is still the part's. On the stage it is the tile's.
    if (!onStage && forTile && nothingFocused() && this.keyForPart(e)) {
      e.preventDefault();
      return;
    }
    if (e.key === "Escape") {
      if (this.stepOut(inPanel, free)) e.preventDefault();
      return;
    }
    if (!free && !forTile) return;
    if (e.key === "Tab") {
      // Tab and Shift-Tab pick the next or the last tile in reading order (the
      // arrow keys move the picked tile). Past either end the key is the
      // browser's again, so focus can leave the stage; and with nothing
      // focused and no tile picked it never was the stage's.
      if (!free || this.editingOff() || (!onStage && this.selectedTileId === undefined)) return;
      if (this.stepPick(e.shiftKey ? -1 : 1)) e.preventDefault();
      return;
    }
    if (!forTile) return;
    const direction = MOVE_ARROWS[e.key];
    if (direction !== undefined) {
      // Even when the step is refused: the arrow is the editor's here, and
      // the page under it must not scroll instead.
      e.preventDefault();
      if (!e.shiftKey) this.moves.step(direction);
      else if (direction === "left" || direction === "right") this.moves.size({ cols: direction === "right" ? 1 : -1, by: true });
      else this.moves.size({ rows: direction === "down" ? 1 : -1, by: true });
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      this.deleteTile();
    }
  };

  /** A key for the part picked on the Look card. False with none picked. */
  private keyForPart(e: KeyboardEvent): boolean {
    const page = this.currentPage();
    const tile = page === undefined || this.selectedTileId === undefined ? undefined : this.tileOn(page, this.selectedTileId);
    if (page === undefined || tile === undefined || this.multiPicked || arrangePickedPart(this.uiState, tileIdOf(tile)) === undefined) return false;
    const host = this.levels.hands(page);
    const draw = host?.parts?.draw();
    return host !== undefined && draw !== undefined && partKey(host, new ArrangeBenchTile(draw), e.key, e.shiftKey);
  }

  /**
   * Escape, with no field, menu or drag to take it: closes the page bar's tray,
   * then Add a tile, makes a pick of several one tile, goes from the settings
   * back to the tile, and last lets the tile go. False when it was none of the
   * editor's.
   */
  private stepOut(inPanel: boolean, free: boolean): boolean {
    if (this.pageTray !== undefined) {
      this.pageTray = undefined;
      return true;
    }
    if (this.addTileOpen) {
      this.addTileOpen = false;
      this.focusTile();
      return true;
    }
    if (this.selectedTileId === undefined || (!free && !inPanel)) return false;
    if (this.multiPicked) {
      this.selectTile(this.selectedTileId);
      this.focusTile();
      return true;
    }
    if (inPanel) this.focusTile();
    else this.selectTile(undefined);
    return true;
  }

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
    if (!this.pickerOpen && !this.topMenuOpen && !this.saveMenuOpen && !this.goMenuOpen) return;
    const path = e.composedPath();
    const within = (...names: string[]) => path.some((n) => n instanceof HTMLElement && names.some((c) => n.classList.contains(c)));
    if (this.pickerOpen && !within("pe-pp-wrap")) this.closePicker(false);
    if (this.topMenuOpen && !within("pe-top-menu")) this.topMenuOpen = false;
    if (this.goMenuOpen && !within("pe-go-menu")) this.goMenuOpen = false;
    if (this.saveMenuOpen && !within("pe-sv-w")) this.saveMenuOpen = false;
  };

  // ── the devices ────────────────────────────────────────────────────────

  /** Every device this element may list, from the panel or read itself. */
  get ownerList(): readonly OwnerSummary[] {
    return this.owners.length > 0 ? this.owners : (this.ownList ?? []);
  }

  private colorsFor = deviceColorsCache();

  /** A device's color (`device-colors.ts`), the one it wears on every tab. */
  colorOf(ownerId: string): string | undefined {
    return deviceColor(this.colorsFor(this.ownerList), ownerId);
  }

  /** The page is an iPhone's or an iPad's, whose tiles are an iPhone's. Its
   * kind decides, so an iPhone is drawn with no iPhone in the home too. */
  private get onPhone(): boolean {
    return drawnAs(this.previewKind) === "iphone";
  }

  /** The page is an iPad's: a wide picture, beside which the settings keep one
   * column. */
  private get onPad(): boolean {
    return this.previewKind === "ipad";
  }

  /** The shown device, for the lines that name it. */
  private get device(): SettingDevice {
    return this.onPhone ? "iphone" : "watch";
  }

  /** The name on the stage's view toggle, for the lines that point at it. */
  get viewName(): string {
    if (this.uprightOn) return "Upright";
    return this.onPhone ? `${atStart(this.phoneWord)} view` : "Watch view";
  }

  /** The phone this editor draws and names: an Android phone when the device
   * on show is one, else an iPhone, as every phone was drawn before. */
  get phonePlatform(): DevicePlatform {
    const owner = this.ownerList.find((o) => o.owner_watch_id === this.watchId);
    return owner !== undefined && platformOf(owner) === "android" ? "android" : "ios";
  }

  /** `phonePlatform` in a sentence: "iPhone" or "phone", and "iPad" for an iPad
   * page. */
  get phoneWord(): string {
    return this.previewKind === "ipad" ? "iPad" : platformNoun(this.phonePlatform);
  }

  /** The shown device as the link rules name it. */
  get linkKind(): LinkDevice["kind"] {
    return this.onPhone ? "iphone" : "watch";
  }

  /** Every device a page can be on (`devices.ts`): the Watch app's devices,
   * the watches and, on a home that keeps phone pages, the iPhones. */
  get linkDevices(): LinkDevice[] {
    return linkDevicesOf(this.ownerList, this.phones);
  }

  deviceName(ownerId: string): string {
    return this.linkDevices.find((d) => sameId(d.ownerId, ownerId))?.name ?? "the other device";
  }

  // ── drawing ────────────────────────────────────────────────────────────

  override render(): TemplateResult {
    const watches = this.watches;
    const draft = this.draft;
    return html`
      <div class="pe-top">
        ${this.barHost === undefined ? this.renderTopBar(draft) : nothing}
        ${this.note ? html`<div class="pe-note ${this.note.kind}" role="status"><span>${this.note.text}</span>
          ${this.note.action === undefined ? nothing : html`<button class="pe-link pe-note-act" @click=${this.note.action.run}>${this.note.action.label}</button>`}
          <button class="pe-link" @click=${() => { this.note = undefined; }}>Dismiss</button></div>` : nothing}
        ${this.templateRefused.size > 0 ? html`<div class="pe-note warn" role="status"><span>Home Assistant is busy with slow templates, so some tiles keep their last value here. The preview asks again within 30 seconds.</span></div>` : nothing}
      </div>
      ${this.renderBody(watches)}
      ${this.gestures.renderOver()}
      ${this.libraryDeleteAsk !== undefined && draft ? this.renderLibraryDeleteAsk(this.libraryDeleteAsk, draft.document) : nothing}
      ${this.saveAsk && draft ? this.renderSaveAsk(draft.document, draft.base) : nothing}
      ${this.copyForm === undefined ? nothing : this.renderCopy(this.copyForm)}
      ${this.shareForm === undefined ? nothing : renderSharePageDialog(this.shareForm, {
        onSaid: (said) => { if (this.shareForm !== undefined && said !== undefined) this.shareForm = { ...this.shareForm, said }; },
        onClose: () => { this.shareForm = undefined; },
      })}
      ${this.copyKind.render()}
      ${this.versions.render()}
      ${this.toPage.render()}
    `;
  }

  // ── copies ─────────────────────────────────────────────────────────────

  /** The template texts of a copy's picture: its tiles have ids of their own,
   * so the stage's renders are not theirs. */
  private readonly copyTexts = new PageTextStore(() => this.hass, () => this.requestUpdate());

  /** Copy to my watch, or to my iPhone, for the page and for its tiles
   * (`copy-to-kind-dialog.ts`). */
  private readonly copyKind = new CopyToKindDialogs(this, () => {
    const library = this.lib.library;
    return {
      store: this.lib.store, library, devices: this.linkDevices, admin: this.hass?.user?.is_admin !== false, colorOf: (o) => this.colorOf(o),
      nameOf: (tile) => this.tileShownName(tile),
      picture: (page, kind, width) => this.otherPicture(page, kind, width, Math.round(width * 1.42)),
      onOpen: (itemId) => this.openPickedPage(itemId),
    };
  });

  /** A page that is not the one open, as a device of `kind` draws it. */
  private otherPicture(page: WatchPage, kind: PageKind, width: number, maxHeight: number): TemplateResult {
    const states = this.hass?.states;
    const icons = this.memoIcons();
    return renderPageRowPicture({
      page, width, maxHeight, iphone: drawnAs(kind) === "iphone", light: phoneDrawsLight(this.hass), appVersion: this.screenLookVersion(kind) ?? null,
      ...(states === undefined ? {} : { states, home: this.hass }), ...(icons === undefined ? {} : { icons }),
      photo: this.photoUrl, photoSize: this.photoSize, photoGlow: this.photoGlow, photoOn: this.photoOn, photoOnMask: this.photoOnMask,
      templates: this.copyTexts.rendersOf(page),
    });
  }

  /** Earlier versions (`page-versions.ts`). */
  private readonly versions = new PageVersionsDialog(this, () => ({
    hass: this.hass, store: this.lib.store,
    picture: (page, kind, width, maxHeight) => this.otherPicture(page, kind, width, maxHeight),
    wentBack: (itemId, document, revision) => {
      if (!sameId(itemId, this.item?.id)) return;
      // Its Undo was a step of the page before.
      this.closeToast();
      this.context.wentBack(document, revision);
    },
  }));

  /** Whether Home Assistant keeps earlier versions of the open page, and this
   * person may go back to one. */
  get hasVersions(): boolean {
    return keepsPageVersions() && this.entry !== undefined && !this.sharedWithOthers;
  }

  openVersions(): void {
    const entry = this.entry;
    if (entry === undefined || !this.hasVersions) return;
    this.saves.go(() => void this.versions.openPage({ id: entry.id, name: entry.name, kind: this.previewKind }));
  }

  /** Copy to page and Move to page (`to-page-dialog.ts`). */
  private readonly toPage = new ToPageDialog(this, () => ({
    store: this.lib.store, library: this.lib.library, devices: this.linkDevices, admin: this.hass?.user?.is_admin !== false, hereId: this.entry?.id ?? "",
    rowsOf: (page) => pageScreenRows(this.previewInput(page, [page], this.screenOf(this.pictureOwnerOf(this.previewKind), page), 1), page),
    ...(this.hass?.states === undefined ? {} : { states: this.hass.states }),
    nameOf: (tile) => this.tileShownName(tile),
    flush: () => flushPageEdits(),
    done: (act, trip, gone) => this.tilesWent(act, trip, gone),
  }));

  /** The tiles are on the other page: a move takes them off here now, as one
   * step whose undo takes them off there too. */
  private tilesWent(act: ToPageAct, trip: TilesTrip, gone: TilesGone): void {
    const said = (stay: TilesStay | undefined) => { if (stay !== undefined) this.note = { kind: stay.failed ? "err" : "warn", text: stay.text }; };
    const draft = this.draft;
    const go = { label: "Go to page", run: () => this.openPickedPage(trip.itemId) };
    // On a phone the sheet goes down to its bar, with the page and the note in view.
    const inView = () => { if (this.stacked) { this.sheetFull = false; this.sheetPeek = true; this.revealTile = true; } };
    if (act === "copy") {
      inView();
      this.moves.toast(toPageSaid(act, gone), go, { label: "Undo", run: () => void trip.back().then(said) });
      return;
    }
    if (draft === undefined || !this.moves.takeOff(gone.went)) {
      this.note = { kind: "warn", text: `The tiles are on ${gone.pageName} now, and still here too.` };
      return;
    }
    draft.alongside({
      back: () => void trip.back().then(said),
      again: () => undefined,
      beforeAgain: async () => {
        const again = await trip.go();
        if (typeof again !== "string" && again.went.length === gone.went.length) return true;
        // All of them or none: that page may have one of them already now.
        if (typeof again !== "string") await trip.back();
        const why = typeof again === "string" ? again : `${gone.pageName} has ${joinWords(again.leftOut)} already.`;
        this.note = { kind: "err", text: `Not moved to ${gone.pageName} again. ${why}` };
        return false;
      },
    });
    inView();
    this.moves.toast(toPageSaid(act, gone), go, { label: "Undo", run: () => this.undo() });
  }

  /** The menu for everywhere else tiles can go (`renderGoMenu`). */
  renderGoMenu(page: WatchPage, ids: readonly string[], look: string, moveRefusal: string | undefined): TemplateResult | typeof nothing {
    if (this.entry === undefined && this.copyTileWays.length === 0) return nothing;
    return renderGoMenu({
      open: this.goMenuOpen, look, others: this.copyTileWays, moveRefusal,
      toggle: (open) => { this.goMenuOpen = open; },
      toPage: (act) => void this.toPage.openTiles(act, this.currentPage() ?? page, this.previewKind, ids),
      toOther: (kind) => this.copyTilesOver(ids, kind),
    });
  }

  /** "Copy to my watch", "Copy to my iPad": the other kinds of device the home
   * has, for a page the library holds. */
  get copyPageWays(): { kind: PageKind; word: string }[] {
    const page = this.currentPage();
    if (page === undefined || this.copyEntry(page) === undefined) return [];
    return copyTargets(this.previewKind, this.linkDevices).map((kind) => ({ kind, word: copyToKindLabel(kind, this.linkDevices) }));
  }

  /** "Copy to watch", a tile's own. */
  get copyTileWays(): { kind: PageKind; word: string }[] {
    const page = this.currentPage();
    if (page === undefined || !this.editableTilePage(page)) return [];
    return copyTargets(this.previewKind, this.linkDevices).map((kind) => ({ kind, word: `Copy to ${kindWord(kind, this.linkDevices)}` }));
  }

  /** The page's copy is made from the page Home Assistant holds, so an edit
   * made a moment ago is saved first. */
  copyPageOver(kind?: PageKind): void {
    const page = this.currentPage();
    const entry = page === undefined ? undefined : this.copyEntry(page);
    if (entry === undefined) return;
    if (this.draft?.dirty === true) {
      this.saves.go(() => {
        if (this.draft?.dirty === true) this.note = { kind: "warn", text: "A copy is made from the saved page, and your last change is not saved yet." };
        else this.copyPageOver(kind);
      });
      return;
    }
    this.copyKind.openPage(entry, kind);
  }

  /** The tiles as they are shown go to a page of another kind. */
  copyTilesOver(ids: readonly string[], kind?: PageKind): void {
    const page = this.currentPage();
    if (page !== undefined) this.copyKind.openTiles(page, this.previewKind, ids, kind);
  }

  /** The library's entry for the page, which Make a copy forks; undefined
   * for a system page or one the library does not list yet. */
  copyEntry(page: WatchPage): LibraryItem | undefined {
    return isSystemWatchPage(page) ? undefined : this.entry;
  }

  /** Share page's dialog for the page as it is shown, unsaved edits
   * included. */
  openShare(): void {
    const page = this.currentPage();
    if (page === undefined || isSystemWatchPage(page)) return;
    const states = this.hass?.states ?? {};
    this.shareForm = {
      name: watchPageName(page),
      text: pageShareText(page, states, this.previewKind),
      fileName: pageShareFileName(page),
      entities: pageEntityIds(page, (id) => Object.hasOwn(states, id)).length,
    };
    void this.updateComplete.then(() => openSharePageDialog(this.renderRoot));
  }

  /** Make a copy's dialog for the open page, with `ticked` ticked (a
   * device chip's device). The copy is made from the page Home Assistant
   * holds, so an edit made a moment ago is saved first. */
  /** The page is on devices of other people too, and this person may not
   * change it for them. */
  get sharedWithOthers(): boolean {
    return (this.record as { editable?: boolean } | undefined)?.editable === false;
  }

  /** Whether Make a copy has a device to give the copy and one to keep the
   * page. */
  get canCopyPage(): boolean {
    return (this.entry?.owners.length ?? 0) >= (this.sharedWithOthers ? 1 : 2);
  }

  openCopy(ticked: readonly string[] = []): void {
    const page = this.currentPage();
    const entry = page === undefined ? undefined : this.copyEntry(page);
    if (entry === undefined) return;
    // A page somebody else has too takes no change here, so there is no save
    // to wait for.
    if (this.draft?.dirty === true && !this.sharedWithOthers) {
      this.saves.go(() => {
        if (this.draft?.dirty === true) this.note = { kind: "warn", text: "A copy is made from the saved page, and your last change is not saved yet." };
        else this.openCopy(ticked);
      });
      return;
    }
    if (!this.canCopyPage) {
      this.note = { kind: "warn", text: COPY_NEEDS_TWO_TEXT };
      return;
    }
    this.copyForm = newCopyForm(entry.id, entry.name, copyDevices(entry.owners, this.linkDevices), ticked, this.sharedWithOthers);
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
      onName: (name) => { if (this.copyForm !== undefined) this.copyForm = { ...this.copyForm, copyName: name }; },
      onMake: () => void this.makeCopy(),
      ...(this.onOpenItem === undefined ? {} : { onOpen: (itemId: string) => { this.copyForm = undefined; this.onOpenItem?.(itemId); } }),
      onClose: () => { if (!this.copyForm?.busy) this.copyForm = undefined; },
    });
  }

  /** Whether the editor is one column: the measured width, or Home
   * Assistant saying it is a phone. Before the first measurement it is not. */
  get stacked(): boolean {
    return this.narrow || (this.hostWidth > 0 && this.hostWidth <= PE_STACK_WIDTH);
  }

  /** Leave room for the preview beside two columns of tile controls. */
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
    if (this.stacked || this.splitLook || this.onPad || this.hostWidth < PE_ROOMY_WIDTH) return false;
    const page = this.currentPage();
    return page !== undefined && (this.editableTilePage(page) || isSmartWatchPage(page));
  }

  private get roomyInspectorLimits() {
    return { min: PAGE_INSPECTOR_WIDTH, max: Math.max(PAGE_INSPECTOR_WIDTH, Math.floor(this.hostWidth - 8 - PE_ROOMY_STAGE_MIN)) };
  }

  /** Whether the page's head (`renderPageHead`) is drawn, with its way back
   * to the Pages board: a page is open and read. */
  get headDrawn(): boolean {
    return !this.loading && this.loadError === undefined && this.record !== undefined && this.draft !== undefined && this.currentPage() !== undefined;
  }

  /** Watch the sticky top block's height too. It is drawn once and kept, but
   * a reconnect starts the observer over, so this runs after every draw and
   * does nothing when the same block is watched already. */
  observeTop(): void {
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
  measureTop(top: HTMLElement): void {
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
    const document = shownDocument(draft.document);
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
    const sheet = page !== undefined && sheetOn(this, page);
    const columns = this.stacked ? "cols-1" : this.splitLook ? "pe-wide split-look" : "pe-wide";
    return html`<div class="layout pe-layout ${columns}${sheet ? " pe-sheeted" : ""}${sheet && sheetPeeking(this) ? " pe-peek" : ""}"
      style=${`${this.inspectorColumnStyle()}`} @pointerdown=${this.onLayoutPress} @keydown=${this.onLayoutKey}>
      ${page === undefined || this.stacked ? nothing : this.renderPageBar(page, stage?.settings ?? [])}
      <div class="column canvas">
        ${page === undefined || !this.stacked ? nothing : this.renderPageBar(page, stage?.settings ?? [])}
        ${stage?.canvas ?? html`<div class="card canvas-card pe-no-page">
            <p class="pe-muted">${listed.length === 0 ? "Add a page to start." : "Pick a page."}</p>
          </div>`}
      </div>
      ${this.renderGutter()}
      <div class="column inspector card">
        ${sheet && page !== undefined ? renderSheetBar(this, page, tile) : nothing}
        ${page ? this.drawInspector(page, tile, pages) : nothing}
      </div>
    </div>`;
  }

  // ── the page picker ────────────────────────────────────────────────────

  /** The settings, which stand still while a tile is carried: nothing in them
   * can change before the drop, and drawing them at every step is most of what
   * a step costs. Drawn once as the tile is taken up, which turns them off. */
  private drawInspector(page: WatchPage, tile: WatchPageTile | undefined, pages: readonly WatchPage[]): TemplateResult | typeof noChange {
    const g = this.gesture;
    const carried = g?.kind === "move" && g.started && g.adding === undefined ? g : undefined;
    if (carried !== undefined && carried === this.settingsHeld) return noChange;
    this.settingsHeld = carried;
    return this.renderInspector(page, tile, pages);
  }

  /** The carried tile the settings were last drawn for. */
  private settingsHeld: object | undefined;

  /** The devices the library says have the open page, by name. */
  pageDeviceNames(): string[] {
    return (this.entry?.owners ?? []).map((o) => this.deviceName(o));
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
  editableTilePage(page: WatchPage): boolean {
    return !isSmartWatchPage(page) && !isMapWatchPage(page) && !this.editingOff(page);
  }

  /** An empty page's Add a tile in the inspector, beside the line saying
   * the page has none. */
  private renderAddFirstTile(page: WatchPage): TemplateResult {
    const off = this.busy || this.editingOff(page);
    return html`<button type="button" class="pe-btn pe-add-first" ?disabled=${off}
      title="Add a tile to this page" @click=${() => this.openAddTile()}>${uiIcon("plus")}<span>Add a tile</span></button>`;
  }

  // ── sizes and pictures ─────────────────────────────────────────────────

  /** The page code's screen in points: the watch's case, else the
   * reference case; on an iPhone its pages screen's pages area, less when
   * `page` (the shown one) has a title over it. */
  screenOf(owner: OwnerSummary | undefined, page?: WatchPage): { width: number; height: number } {
    const phone = this.phoneLayoutOf(owner, page);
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
   * picture, so a 3.1 watch the page was opened from never draws the old
   * look over a 3.2 watch that shows the page too. With none of that kind
   * showing it, the home's first device of the kind; with none of the kind
   * at all, the device the page is drawn on (`watchId`). Until the library is read, the device the
   * picture is drawn on (`pictureOwnerOf`). The screen size follows the
   * device the title names (`pictureOwnerOf`); the catalog, the behaviour
   * and the cameras stay the device's it is drawn on.
   */
  screenLookVersion(screen: PageKind): string | null | undefined {
    const ref = this.item;
    const owners = ref === undefined ? undefined : libraryOwners(this.lib.library, ref);
    if (owners === undefined) return this.previewAppVersion(this.pictureOwnerOf(screen));
    const versionOf = (ownerId: string) => gateVersion(this.ownerList.find((o) => sameId(o.owner_watch_id, ownerId)));
    const ofKind = this.linkDevices.filter((d) => holdsKind(d, screen));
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
   * (`pictureOwnerOf`). `upright` for the stage alone: a tile's own pictures
   * have the size it has on its side. */
  phoneLayoutOf(owner: OwnerSummary | undefined, page: WatchPage | undefined = this.currentPage(), upright = false): PhonePagesLayout | undefined {
    if (!this.onPhone) return undefined;
    const shown = owner ?? this.pictureOwnerOf(this.previewKind) ?? this.ownerList.find((o) => o.owner_watch_id === this.watchId);
    const document = this.draft?.document;
    const visible = document === undefined ? 0
      : watchPagesOf(this.contextPages(document)).filter((p) => p.isHidden !== true && p.isSystemPage !== true).length;
    const look = phonePageLookOf(this.behavior);
    return phonePagesLayout(this.onPad ? padModel(shown?.screen_size, upright) : phoneModelForScreenSize(shown?.screen_size, shown?.platform), {
      look, light: phoneDrawsLight(this.hass),
      // Before a draft, the phone's own defaults.
      ...(document === undefined ? {} : { dots: phonePagesDotsOf(this.behavior, visible, look) }),
      // The iPhone look's top row takes room only for the page's name.
      ...(page === undefined ? {} : { titleRow: phoneTopRowTakesRoom(this.behavior, phonePageShowsTitle(page)) }),
    });
  }

  /** What a picture of `page` is drawn with at `scale`, the stage's own
   * states, symbols and renders. */
  previewInput(page: WatchPage, pages: readonly WatchPage[], screen: { width: number; height: number }, scale: number): WatchPagePreviewInput {
    const phone = this.phoneLayoutOf(undefined, page);
    const homeMap = this.homeMapDoc();
    return {
      page, pages, screen, states: this.previewStates(), home: this.hass, icons: this.icons, scale, catalog: this.pickerCatalog, templates: this.templateRenders,
      behavior: this.behavior, stateMode: this.liveStates ? "live" : "all-on", testedIds: this.testedIds(), photo: this.photoUrl, photoSize: this.photoSize, photoGlow: this.photoGlow, photoOn: this.photoOn, photoOnMask: this.photoOnMask,
      appVersion: this.screenLookVersion(this.previewKind),
      ...(phone === undefined ? {} : { phone }),
      ...(homeMap === undefined ? {} : { homeMap }),
    };
  }

  /** The home's map for the Home map tiles (`home-map/store.ts`): read once
   * the integration lists `home_map`, and again once the read is a minute
   * old; undefined until then. */
  homeMapDoc(): HomeMapDocument | null | undefined {
    return homeMapRead(this.hass, () => this.requestUpdate())?.doc;
  }

  /** A page as one screen of the device it is drawn on, `width` CSS pixels
   * wide and as tall as the screen at that width (an iPhone's tall pages
   * area only its top, `PAGE_THUMB_MAX_RATIO`): its background and the tiles
   * that reach onto it. A smart page, which fills itself, shows its glyph
   * instead. */
  renderPageThumb(page: WatchPage, pages: readonly WatchPage[], screen: { width: number; height: number }, width: number): TemplateResult {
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
      const width = Math.min(max, Math.max(min, this.wideInspectorWidth ?? Math.round(this.hostWidth * (this.onPad ? 0.42 : 0.5))));
      // Grow the controls on 4K displays while keeping both columns usable.
      const scale = Math.min(1.36, Math.max(1, width / 1200));
      return `--pe-insp-col:${width}px;--pe-inspector-scale:${scale}`;
    }
    if (this.roomyLook) {
      const { min, max } = this.roomyInspectorLimits;
      // The stage holds one upright device, so a third of the width draws it as
      // large as the height allows, and the settings take what is left.
      const stage = Math.min(720, Math.max(PE_ROOMY_STAGE_MIN, Math.round(this.hostWidth * 0.35)));
      return `--pe-insp-col:${Math.min(max, Math.max(min, this.roomyInspectorWidth ?? Math.round(this.hostWidth - 8 - stage)))}px`;
    }
    const most = `calc(100% - ${PAGE_STAGE_MIN + 8}px)`;
    const dragged = this.inspectorWidth;
    if (dragged !== undefined) return `--pe-insp-col:clamp(${PAGE_INSPECTOR_MIN}px, ${Math.min(dragged, PAGE_INSPECTOR_MAX)}px, ${most})`;
    // One side card's width (Jesse's pick A, 2026-12-17): the preview takes
    // the rest, so the device draws large.
    return `--pe-insp-col:clamp(${PAGE_INSPECTOR_MIN}px, ${PAGE_INSPECTOR_WIDTH}px, ${most})`;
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
  get stageScale(): number {
    return this.zoom ?? this.stageFit.fit(this.fitZoom);
  }

  /** What Fit asks for. An iPad under a phone's width of stage would run off it
   * at a phone's zoom, so there it is as wide as the stage. */
  get fitZoom(): number {
    const base = stageFitZoom(this.narrow || this.stacked);
    if (!this.onPad || !this.stacked || this.hostWidth <= 0) return base;
    return Math.min(base, Math.floor(((this.hostWidth - PAD_STACK_AIR) / padDrawnSize(this.padSize()).width) * 100) / 100);
  }

  /** The iPad the page is drawn on. */
  private padSize(): PhoneModel {
    return padModel(this.pictureOwnerOf(this.previewKind)?.screen_size, this.upright);
  }

  /** A zoom step, or undefined for Fit. Kept while the editor is open only. */
  setZoom(scale: number | undefined): void {
    this.zoom = scale;
    this.gestures.cancelGestures();
  }

  /**
   * The device a picture of `kind` is drawn for, the one its title names
   * (`pictureOwnerId`): the first device of that kind that shows the page,
   * else the home's first of the kind, else, as before the library is read,
   * `stageOwnerOf`. Its screen size sizes every picture of the page, the
   * stage's, the page picker's thumbnails and the inspector's tile
   * pictures, so a page opened from Chen's 42 mm watch that only Jesse's
   * Ultra shows is drawn at the Ultra's size. The things that are
   * not a picture (the catalog, the behaviour, the live states, the smart
   * rule pick, the picks) stay the device's it is drawn on (`watchId`).
   */
  pictureOwnerOf(kind: PageKind): OwnerSummary | undefined {
    const ref = this.item;
    const showing = ref === undefined ? undefined : libraryOwners(this.lib.library, ref);
    const id = pictureOwnerId(this.linkDevices, kind, showing);
    const found = id === undefined ? undefined
      : this.watches.find((w) => sameId(w.owner_watch_id, id)) ?? this.ownerList.find((o) => sameId(o.owner_watch_id, id));
    return found ?? this.stageOwnerOf(kind);
  }

  /** The device of `kind` the stage worked from before the pictures took
   * their own (`pictureOwnerOf`), and still does until the library is read:
   * the preview device for the page's kind, else the first device of that
   * kind that has the page, else the home's first of the kind. */
  private stageOwnerOf(kind: PageKind): OwnerSummary | undefined {
    if (kind === this.previewKind) return this.watches.find((w) => w.owner_watch_id === this.watchId);
    const ref = this.item;
    const id = previewOwner(this.watches, kind, [ref?.from, ...(ref === undefined ? [] : libraryOwners(this.lib.library, ref) ?? [])]);
    return this.watches.find((w) => w.owner_watch_id === id);
  }

  /**
   * How big the stage's drawing is at zoom 1, for Fit to fill the stage's
   * width and height with it (`stageFillZoom`): the watch's case, or the
   * iPhone's whole phone at its half zoom. The frame grows evenly with the
   * zoom (its bezel, rim and crown are shares of the screen's width,
   * `watch-frame.ts` and `phone-frame.ts`). A page that runs on below the
   * screen draws the device taller, and that scrolls in the device's frame,
   * so only one screen of it is fitted. A watch is drawn at most at 300% of its points, an iPhone at 300%
   * of its own. Undefined on a stacked editor, whose stage grows with what it
   * holds: there Fit takes the width alone, as before.
   */
  private stageDrawing(): StageFillDrawing | undefined {
    if (this.stacked || this.currentPage() === undefined) return undefined;
    const owner = this.pictureOwnerOf(this.previewKind);
    // The Screen 1 mark's room on one side, and the same on the other, so the
    // device stays centered.
    const fixedWidth = 16 + SCREEN_END_ROOM * 2;
    const fixedHeight = STAGE_LINES_ROOM;
    if (this.onPad) {
      return { ...padDrawnSize(this.padSize()), fixedWidth: fixedWidth + 6, fixedHeight, max: STAGE_FILL_MAX / PHONE_STAGE_ZOOM };
    }
    if (this.onPhone) {
      const model = phoneModelForScreenSize(owner?.screen_size, owner?.platform);
      const grow = (1 + 2 * (PHONE_BEZEL_RATIO + PHONE_RIM_RATIO)) * PHONE_STAGE_ZOOM;
      return {
        width: model.screen.width * grow,
        height: model.screen.height * grow,
        fixedWidth: fixedWidth + 6,
        fixedHeight,
        max: STAGE_FILL_MAX / PHONE_STAGE_ZOOM,
      };
    }
    const screen = (caseForScreenSize(owner?.screen_size) ?? REFERENCE_CASE).screen;
    return {
      width: screen.width * (1 + 2 * (WATCH_BEZEL_RATIO + WATCH_RIM_RATIO) + WATCH_CROWN_RATIO),
      height: screen.height + screen.width * 2 * (WATCH_BEZEL_RATIO + WATCH_RIM_RATIO + WATCH_BAND_RATIO),
      fixedWidth,
      fixedHeight,
      max: STAGE_FILL_MAX,
    };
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
  setLive(on: boolean): void {
    this.liveStates = on;
    saveStageLive(on);
  }

  /** Home Assistant's states as the previews draw them: the real ones, with
   * each test state from the Live strip standing in for its entity's, and the
   * state chip under the pointer over those. The tile settings read
   * `this.hass` itself, never this. */
  previewStates(): Record<string, HassEntityState> | undefined {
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
  testedIds(): ReadonlySet<string> | undefined {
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
  setTestValue(id: string, raw: string | undefined): void {
    const v = raw?.trim() ?? "";
    const next = new Map(this.testStates);
    if (v === "" || (this.liveStates && v === this.hass?.states?.[id]?.state)) next.delete(id);
    else next.set(id, v);
    this.testStates = next;
  }

  commitTestValue(id: string, raw: string): void {
    this.editingValue = undefined;
    this.setTestValue(id, raw);
  }

  /** The names of the devices of `kind` that have the library page. */
  libraryNamesOf(kind: PageKind): string[] {
    const ref = this.item;
    if (ref === undefined) return [];
    const owners = libraryOwners(this.lib.library, ref) ?? [];
    return this.linkDevices.filter((d) => holdsKind(d, kind) && owners.some((o) => sameId(o, d.ownerId))).map((d) => d.name);
  }

  // ── the inspector ──────────────────────────────────────────────────────

  /**
   * The inspector column, the complication editor's. With no tile selected:
   * a sticky head with the breadcrumb (the page's kind chip and name) and
   * Collapse all, then the page's own cards (`renderPageCards`). With one
   * tile: which tile it is, the Change row (what a change is for,
   * `editor-levels.ts`), its size, then its settings (`renderTileCard`). On a
   * wider level or with several picked, the settings of all of them. Help is
   * the editor bar's alone.
   */
  private renderInspector(page: WatchPage, tile: WatchPageTile | undefined, pages: readonly WatchPage[]): TemplateResult {
    // Add a tile takes the column, whatever is selected (`add-tile.ts`).
    if (this.addTileOpen) return html`${this.renderAddTileView()}`;
    const name = watchPageName(page);
    const picked = this.multiPicked ? this.pickedIds(page) : [];
    // Back to the page's own cards, from a tile or a pick of several.
    const back = html`<button type="button" class="pe-back" title="Back to the page's settings" @click=${() => this.selectTile(undefined)}>${uiIcon("left")}<span>Page</span></button>`;
    if (tile !== undefined && this.levels.wide(page)) return this.renderWideCard(page, tile, back);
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
        <div class="insp-body pe-tile-body" data-help=${this.helpOn ? "on" : "off"}>${this.renderTileTop(page, tile)}${this.renderGone(page, tile)}${this.levels.render(page, this.renderSizeRow(page, [tileIdOf(tile)]))}${this.renderTileCard(page, tile, renderTileStrip(this, page, tile, pages, true, true))}</div>`;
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
      <button type="button" class="pe-pick-add" ?disabled=${this.busy} title="Add a tile to this page"
        @click=${() => this.openAddTile()}>${uiIcon("plus")}<span>Add a tile</span></button>
    </div>`;
  }

  /** More opens over the stage and the settings: a press outside the page bar
   * closes it. */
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
   * is the tile's alone. On a page of tiles: Look and Theme, which say what
   * each is now and open in a tray under the bar (it moves the stage down, so
   * nothing covers the page while one is pointed at), One screen or Scrolls,
   * and Tidy up. More holds the rest: Background, Title, the space between tiles, each
   * device, the page switcher, an auto or map page's options, Reset page and
   * Delete page.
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
    const editable = this.editableTilePage(page);
    const look = editable ? pageLookOf(this.storedPage() ?? page) : undefined;
    const one = fitsOnScreen(page, this.previewKind);
    const inMore = (one && page.slideRightAway === true) || watchPageSectionChanged(page, "page") || watchPageSectionChanged(page, "background") || watchPageSectionChanged(page, "title");
    const seg = (on: boolean, label: string, title: string) => html`<button type="button" role="radio" class=${one === on ? "on" : ""} aria-checked=${one === on ? "true" : "false"} title=${title}
      ?disabled=${this.busy} @click=${() => this.moves.oneScreen(on)}>${label}</button>`;
    return html`<div class="pe-pbar-w">
      <div class="pe-pbar" role="group" aria-label="This page">
        <span class="pb-me">${uiIcon("pages")}<span>This page</span></span>
        <div class="pb-btns">
          ${!editable || host === undefined ? nothing : button("look", "Look", PAGE_LOOKS.find((l) => l.id === look)?.label ?? "Your own", false)}
          ${host === undefined ? nothing : html`
            ${button("style", "Style", pageSettingSummary(page, "style"), watchPageSectionChanged(page, "style"))}
            ${button("theme", "Theme", html`${tint === undefined ? nothing : foldSwatch(tint)}${pageSettingSummary(page, "theme")}`, watchPageSectionChanged(page, "theme"))}`}
          ${!editable ? nothing : html`<div class="pb-seg" role="radiogroup" aria-label="How long the page is">
              ${seg(true, "One screen", "The whole page shows at once, without scrolling")}${seg(false, "Scrolls", "The page can be longer than the screen")}
            </div>
            ${!one ? nothing : html`<button type="button" class=${`pb-btn pb-slide${watchPageSlidesRightAway(page, this.previewKind) ? " on" : ""}`} role="switch"
              aria-checked=${watchPageSlidesRightAway(page, this.previewKind) ? "true" : "false"} title=${SLIDE_RIGHT_AWAY_WORDS.line} ?disabled=${this.busy}
              @click=${() => this.slideRightAway(page, !watchPageSlidesRightAway(page, this.previewKind))}><i class="pb-dot" aria-hidden="true"></i><span>${SLIDE_RIGHT_AWAY_WORDS.label}</span></button>`}
            <button type="button" class="pb-btn pb-tidy" title="Close the gaps and make every row as wide as the page" ?disabled=${this.busy || watchPageTiles(page).length === 0}
              @click=${() => this.moves.tidy()}>${uiIcon("grid")}<span>Tidy up</span></button>`}
          ${button("more", "", "More", inMore)}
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
    if (tray === "look") return host === undefined || !this.editableTilePage(page) ? nothing : this.renderLookTray(page, host);
    if (tray === "theme" || tray === "style") {
      // The styles are pictures, drawn as Add a tile draws its own.
      const frame = (sample: WatchPage) => this.addPictureFrame(sample);
      const drawn = host === undefined || tray === "theme" ? host : extendHost(host, { pictureFrame: () => frame, pictureKey: () => this.pictureKey() });
      return drawn === undefined ? nothing : html`<div class="ts-root ts-insp pe-pg pe-pg-list pb-set" style=${style}>
        <div class="ps-part" data-section=${tray}>${renderPageSettingBody(drawn, tray)}</div>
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
      ${host === undefined ? nothing : html`
        ${card("pb-bg", "Background", html`<div class="ps-part" data-section="background">${renderPageSettingBody(host, "background")}</div>`)}
        ${card("pb-title", "Title", html`<div class="ps-part" data-section="title">${renderPageSettingBody(host, "title")}</div>`)}`}
      ${settings.length === 0 ? nothing : card("pb-lay", !editable ? "Screen options" : this.onPhone ? "Screen and space" : "Screen", html`<div class="settings-devices">${settings}</div>`)}
      ${host === undefined ? nothing : card("pb-sw", "Page switcher", this.renderSwitcherRow(host))}
      ${card("pb-kind", isSmartWatchPage(page) ? "Auto page options" : WATCH_MAP_PAGE_WORDS.kind, options)}
      <div class="pb-end" role="group" aria-label="The whole page">
        ${!this.hasVersions ? nothing : html`<button type="button" class="ghost pe-versions" title=${PAGE_VERSIONS_WORDS.hint} @click=${() => this.openVersions()}>${PAGE_VERSIONS_WORDS.title}</button>`}
        ${host === undefined ? nothing : renderPageReset(host)}
        <button type="button" class="ghost pe-strip-del pe-del-page" title="Delete the page from every device" @click=${() => this.askDelete(id)}>Delete page</button>
      </div>
    </div>`;
  }

  /** The looks, each as this page would be in it. Pointing at one draws
   * the page in it on the stage; a press keeps it. */
  private renderLookTray(page: WatchPage, host: WatchPagesEditorHost): TemplateResult {
    const states = this.hass?.states;
    const stored = this.storedPage() ?? page;
    const now = pageLookOf(stored);
    const control = pageControlOf(stored);
    const pages = watchPagesOf(this.contextPages(host.document));
    const screen = this.screenOf(this.pictureOwnerOf(this.previewKind));
    const id = watchPageId(page);
    const made = (look: PageLook) => shownDocument(withPageLook(this.draft?.document ?? host.document, id, look));
    return html`<div class="pb-looks" role="radiogroup" aria-label="Look" @pointerleave=${() => endPageTry(host)}
      @focusout=${(e: FocusEvent) => { const to = e.relatedTarget; if (!(to instanceof Node && (e.currentTarget as HTMLElement).contains(to))) endPageTry(host); }}>
      ${pageLooksOffered(now).map(({ id: look, label, title }) => {
        const on = look === now;
        const tryIt = () => { if (on) endPageTry(host); else tryPageEdit(host, () => made(look), `Look: ${label}`); };
        return html`<button type="button" role="radio" class="pb-look ${on ? "on" : ""}" data-look=${look} aria-checked=${on ? "true" : "false"} title=${title} ?disabled=${this.busy}
          @pointerenter=${tryIt} @focus=${tryIt} @click=${() => { endPageTry(host); this.moves.look(look); }}>
          ${this.renderPageThumb(findWatchPage(made(look), id) ?? page, pages, screen, LOOK_THUMB_WIDTH)}<span>${label}</span></button>`;
      })}
    </div>
    ${!pageHasControls(stored) ? nothing : html`<div class="pb-works"><span id="pb-works-l">Lights, fans and shades</span>
      <div class="pb-seg" role="radiogroup" aria-labelledby="pb-works-l">${PAGE_CONTROLS.map(({ id: to, label, title }) => html`<button type="button" role="radio"
        class=${control === to ? "on" : ""} data-control=${to} aria-checked=${control === to ? "true" : "false"} title=${title} ?disabled=${this.busy}
        @click=${() => { if (control !== to) this.moves.control(to); }}>${label}</button>`)}</div></div>`}`;
  }

  /** The tile's name as its pictures say it, else its kind's word. */
  tileShownName(tile: WatchPageTile): string {
    return watchPreviewTileLabel(tile, { states: this.hass?.states, pages: this.draft === undefined ? [] : watchPagesOf(this.draft.document), catalog: this.pickerCatalog })
      || tileKindLabel(tileKind(tileEntityId(tile)));
  }

  /** The first line of a tile's settings: its picture and its name to type in,
   * which one of the page's it is, and the tiles before and after it in reading
   * order. On a phone the sheet's bar holds the same (`renderSheetBar`). */
  private renderTileTop(page: WatchPage, tile: WatchPageTile): TemplateResult {
    const ids = this.readingIds(page);
    const at = ids.findIndex((id) => sameWatchId(id, tileIdOf(tile)));
    const step = (by: number) => {
      const next = ids[at + by];
      if (next === undefined) return;
      this.selectTile(next);
      this.revealTile = true;
    };
    const host = this.tileSettingsHost(page, tile);
    return html`<div class="pe-tile-top">
      <span class="pe-tile-pic" aria-hidden="true">${renderLookStateFace(this, page, tile, tileStateNow(this, tile), TOP_TILE_BOX)}</span>
      ${(host === undefined ? undefined : renderTileName(host)) ?? html`<b class="pe-tile-name">${this.tileShownName(tile)}</b>`}
      ${at < 0 ? nothing : html`<span class="pe-tile-of">${at + 1} of ${ids.length}</span>
        <button type="button" class="pe-step" title="The tile before" aria-label="The tile before" ?disabled=${at <= 0} @click=${() => step(-1)}>${uiIcon("left")}</button>
        <button type="button" class="pe-step" title="The tile after" aria-label="The tile after" ?disabled=${at >= ids.length - 1} @click=${() => step(1)}>${uiIcon("right")}</button>`}
    </div>`;
  }

  /** How wide and tall the picked tiles are, in cells of the page: a number to
   * type, or one step at a time. Empty where they differ; each step then makes
   * every one of them that much bigger. */
  private renderSizeRow(page: WatchPage, ids: readonly string[]): TemplateResult | typeof nothing {
    if (!this.editableTilePage(page)) return nothing;
    // While an edge is pulled, the size it asks for.
    const shown = gesturePage(this.gesture) ?? page;
    const places = ids.flatMap((id) => { const tile = this.tileOn(shown, id); return tile === undefined ? [] : [tileRectIn(tile, pageColumns(page))]; });
    const first = places[0];
    if (first === undefined) return nothing;
    const headers = ids.every((id) => tileKind(tileEntityId(this.tileOn(page, id) ?? {} as WatchPageTile)) === "divider");
    const number = (label: string, side: "colSpan" | "rowSpan", most: number, off: boolean) => {
      const same = places.every((p) => p[side] === first[side]) ? first[side] : undefined;
      const to = (n: number, by = false) => this.moves.size({ ...(side === "colSpan" ? { cols: n } : { rows: n }), ...(by ? { by } : {}) });
      const typed = (e: Event) => {
        const box = e.target as HTMLInputElement;
        const n = Math.round(Number(box.value));
        if (box.value.trim() !== "" && Number.isFinite(n) && n > 0) to(Math.min(most, n));
        // A size with no room, or no size at all: the box says what it is.
        this.requestUpdate();
      };
      return html`<div class="pe-num" role="group" aria-label=${label}><span>${label}</span>
        <button type="button" aria-label=${`${label} less`} title=${`${label} less`} ?disabled=${off || this.busy || same === 1} @click=${() => to(-1, true)}><i aria-hidden="true">−</i></button>
        <input type="text" inputmode="numeric" autocomplete="off" aria-label=${label} placeholder=${same === undefined ? "Mixed" : nothing} .value=${live(same === undefined ? "" : String(same))} ?disabled=${off || this.busy}
          @focus=${(e: Event) => (e.target as HTMLInputElement).select()} @change=${typed}
          @keydown=${(e: KeyboardEvent) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} />
        <button type="button" aria-label=${`${label} more`} title=${`${label} more`} ?disabled=${off || this.busy || same === most} @click=${() => to(1, true)}>${uiIcon("plus")}</button></div>`;
    };
    return html`<div class="pe-size" role="group" aria-label="Size">${number("Width", "colSpan", pageColumns(page), headers)}${number("Height", "rowSpan", TILE_MOST_ROWS, false)}</div>`;
  }

  /** On each device, in the page's card under its name: each device that
   * has the page, its place there, Hide here and whether it has the last
   * save. */
  private renderDevicesCard(): TemplateResult | typeof nothing {
    const ref = this.item;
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
      ? () => this.leaveMapPage(page)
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
   * On a page of one screen, what the device does to its rows now, and Fill the
   * screen, in the device's Layout. One screen itself is in the page bar. Never
   * on a smart page or a map page, which have no rows to fit.
   */
  renderFitState(page: WatchPage, input: WatchPagePreviewInput, screen: WatchScreen): TemplateResult | typeof nothing {
    if (isSmartWatchPage(page) || isMapWatchPage(page) || !fitsOnScreen(page, screen)) return nothing;
    const device = screen === "iphone" ? this.phoneWord : "watch";
    return html`<span class="pe-screen-status pe-screen-fit-state">${fitStateWords(watchFitState({ ...input, page }), device)}</span>
      <button type="button" class="ghost pe-screen-fill" ?disabled=${this.busy || watchPageTiles(page).length === 0}
        title="Makes the tiles taller until they reach the foot of the screen" @click=${() => this.moves.fill()}>Fill the screen</button>
      <div class="pe-slide">${checkField(SLIDE_RIGHT_AWAY_WORDS.label, page.slideRightAway === true, (on) => this.slideRightAway(page, on), false, { disabled: this.busy })}
        <p class="hint keep">${SLIDE_RIGHT_AWAY_WORDS.line}</p></div>`;
  }

  /** The page's tiles slide at once, with no hold: one undo step. */
  private slideRightAway(page: WatchPage, on: boolean): void {
    const document = this.draft?.document;
    if (document === undefined || this.busy) return;
    const next = setWatchPageSlideRightAway(document, watchPageId(page), on);
    if (next !== document) this.edit(next);
  }

  /**
   * The Space between tiles choice in an iPhone page's Layout: how far
   * apart the iPhone draws this page's tiles. The watch's gap is always 3, so
   * it has no such choice. Never on a map page, which has no tiles to space.
   */
  renderTileGapChoice(page: WatchPage, screen: WatchScreen): TemplateResult | typeof nothing {
    if (screen !== "iphone" || isMapWatchPage(page)) return nothing;
    return stylingEnumField("Space between tiles", "tileGap", phoneTileGapOfPage(page), (gap) => {
      const document = this.draft?.document;
      if (document === undefined || this.busy) return;
      const next = setWatchPageTileGap(document, watchPageId(page), gap);
      if (next !== document) this.edit(next);
    });
  }

  /** The line above Inside the tile while Fit to screen squashes the selected
   * tile: its settings stay editable, and draw in full once it is off. */
  private renderFitTileNote(page: WatchPage, tile: WatchPageTile): TemplateResult | typeof nothing {
    const picture = this.selectedTilePicture(page, tile);
    if (picture === undefined) return nothing;
    if (!watchTileSquashed(selectedTileInput(this, page, picture, 1), picture.placed.tile)) return nothing;
    return html`<p class="pe-fit-note" role="note">${fitTileNote(picture.kind, this.phoneWord)}</p>`;
  }

  /** A map page becomes a normal one that keeps its Home map tile, one undo
   * step. */
  private leaveMapPage(page: WatchPage): void {
    const document = this.draft?.document;
    if (document !== undefined && !this.busy) this.edit(setWatchMapPage(document, watchPageId(page), false));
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
      ...(host.form === undefined ? {} : { form: host.form }),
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
    const host = this.levels.settings(page);
    const name = labels.length > 0 && labels.every((l) => l === labels[0]) ? labels[0] : undefined;
    return html`<div class="pe-tile-insp pe-picked-insp">
    <div class="pe-picked-head">
      ${this.levels.render(page, this.renderSizeRow(page, ids))}
      <label class="field pe-picked-name"><span>Name</span><input type="text" readonly aria-readonly="true" .value=${name ?? ""} placeholder=${name === undefined ? "Mixed" : nothing}
        title="Each tile keeps its own name. Click one tile on its own to rename it." /></label>
    </div>
    ${host === undefined ? nothing : renderTileInspector(host, this.pickedExtras(page))}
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
          ${this.renderGoMenu(page, ids, "pe-btn", off ? "Turn off the view to move tiles." : undefined)}
          <button class="pe-btn pe-danger pe-picked-del" ?disabled=${off} title="Delete or Backspace" @click=${() => this.deleteTile()}>
            ${uiIcon("delete")}<span>Remove ${n} tiles</span></button>
        </div>
        <p class="hint">${IS_MAC ? "⌘" : "Ctrl"}-click a tile to add it or take it out, Shift-click to pick a run. Drag one to move them all together. Click one on its own to edit it alone.</p>
      </div>
    </section>
    ${this.renderPickedGroup(page, ids)}
    </div>`;
  }

  /** What only the editor draws of a tile's layout. */
  private arrangeExtras(page: WatchPage, tile: WatchPageTile): TileSettingsExtras {
    return {
      arrangePicture: () => this.renderArrangePicture(page, tile),
      arrangeNote: () => this.renderFitTileNote(page, tile),
      arrangeLookPicture: (key, make) => this.renderArrangeLookPicture(page, tile, key, make),
      arrangeStates: () => this.renderArrangeStates(tile),
    };
  }

  /** What only the editor draws, for the settings of several tiles: their layout
   * is made on the primary one, on its own big tile. */
  private pickedExtras(page: WatchPage): TileSettingsExtras {
    const tile = this.selectedTileId === undefined ? undefined : this.tileOn(page, this.selectedTileId);
    if (tile === undefined) return { tabs: true };
    return { ...this.arrangeExtras(page, tile), benchHead: html``, benchThumb: renderLookStateFace(this, page, tile, undefined, BENCH_TILE_BOX), tabs: true, splitLook: this.splitLook };
  }

  /**
   * The settings on a wider level: every light of the page, or every tile. The
   * tile in hand leads, and what is one tile's (its name, what it controls, its
   * size, Duplicate and Delete) is not here.
   */
  private renderWideCard(page: WatchPage, tile: WatchPageTile, back: TemplateResult): TemplateResult {
    const host = this.levels.settings(page);
    const names = this.levels.names(page);
    return html`${this.multiPicked ? html`<div class="insp-head">${back}</div>` : nothing}
      <div class="insp-body pe-tile-body" data-help=${this.helpOn ? "on" : "off"}>
        <div class="pe-tile-top"><span class="pe-tile-kick">Changing</span><b class="pe-tile-name">${this.levels.title(page) ?? this.tileShownName(tile)}</b></div>
        <p class="pe-chg-names" title=${names}>${names}</p>
        ${this.levels.render(page)}
        <div class="pe-tile-insp pe-wide-insp" @pointerover=${this.onInspectorHover} @pointerleave=${this.onInspectorLeave}>
          ${host === undefined ? nothing : renderTileInspector(host, this.pickedExtras(page))}
        </div>
      </div>`;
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
  groupActions: WatchGroupActions = {
    pick: (ids) => this.setPick(ids, this.selectedTileId),
  };

  /**
   * The selected tile's settings under its head strip: the tile settings'
   * four groups, with the large live tile of Layout's Arrangement handed in
   * (so it looks as the other sections do). No Size section: Jesse cut the
   * presets and the typed place on 2026-10-26, since dragging a tile or its
   * corner on the stage moves and sizes it, and the arrow keys still do.
   */
  private renderTileCard(page: WatchPage, tile: WatchPageTile, head: TemplateResult | typeof nothing): TemplateResult {
    const host = this.levels.settings(page) ?? this.tileSettingsHost(page, tile);
    // The top card, then the cards of every other setting, which lay
    // themselves out by the inspector's width. A settings row under the
    // pointer lights its part of the selected tile on the stage.
    return html`<div class="pe-tile-insp" @pointerover=${this.onInspectorHover} @pointerleave=${this.onInspectorLeave}>
      ${host === undefined ? head : renderTileInspector(host, {
        ...this.arrangeExtras(page, tile),
        lookStates: {
          face: (state) => renderLookStateFace(this, page, tile, state),
          show: (state) => { this.editingValue = undefined; this.hoverState = undefined; this.setTestValue(tileEntityId(tile), state); },
        },
        head,
        benchHead: renderTileStrip(this, page, tile, [], true, true),
        benchThumb: renderLookStateFace(this, page, tile, undefined, BENCH_TILE_BOX),
        foot: renderTileFootRow(this, page, tile),
        tabs: true,
        splitLook: this.splitLook,
        quickMenu: () => this.renderQuickMenu(tile),
      })}
      ${this.gestures.renderResizeLoss(tile)}
    </div>`;
  }

  /** The card for a tile whose device Home Assistant does not have
   * (`gone-tiles.ts`). */
  private renderGone(page: WatchPage, tile: WatchPageTile): TemplateResult | typeof nothing {
    const entityId = tileGone(this.hass, tile);
    if (entityId === undefined) return nothing;
    return renderGoneCard({ entityId, off: this.busy || this.editingOff(page), pick: () => this.changeDevice(), remove: () => this.deleteTile(tileIdOf(tile)) });
  }

  /** Go to a tile and its own settings, from a line that speaks of it. */
  goToTile(id: string): void {
    this.addTileOpen = false;
    this.selectTile(id);
    this.levels.pick("tile");
    this.revealTile = true;
  }

  /** The picked tile's Device row, opened to pick another. */
  private changeDevice(): void {
    if (this.stacked) this.sheetFull = true;
    void this.updateComplete.then(() => {
      // A live tile with no Device row has its devices in its own card.
      const row = this.renderRoot.querySelector<HTMLElement>(".pe-tile-insp .ts-entity-pick") ?? this.renderRoot.querySelector<HTMLElement>(".pe-tile-insp .lv-role");
      row?.scrollIntoView({ block: "center" });
      row?.querySelector<HTMLElement>(".ent-pick")?.click();
    });
  }

  /** The tile's Quick menu under Interaction (`wa-tile-quick-menu`): the
   * Entity quick menu its entity opens on the page's devices. Nothing for a
   * tile with no entity. Never drawn on the previews. */
  private renderQuickMenu(tile: WatchPageTile): TemplateResult | typeof nothing {
    const entityId = tileEntityId(tile);
    if (!tileHasQuickMenu(entityId) || isVirtualTileKind(tileKind(entityId)) || this.hass === undefined) return nothing;
    const lib = this.lib.library;
    const owners = this.entry?.owners ?? [];
    return html`<wa-tile-quick-menu data-own-keys .hass=${this.hass} .icons=${this.memoIcons()} .entityId=${entityId}
      .library=${lib} .store=${this.lib.store} .owners=${owners} .devices=${this.linkDevices} .device=${this.watchId ?? ""}
      .targets=${this.quickMenuTargets()} .catalogKnown=${this.catalog !== undefined}
      .statusPagesKnown=${this.statusPagesRecord !== undefined}
      .httpLibrary=${this.httpLibrary === undefined ? undefined : this.httpLibrary.revision > 0 ? "held" : "empty"}></wa-tile-quick-menu>`;
  }

  /** What a quick menu slot can point at: the library's pages for this kind
   * of device, by the id a menu knows them by, and the status pages and HTTP
   * actions the preview device knows. */
  private quickMenuTargets(): MenuTargets {
    const catalog = this.pickerCatalog;
    const pages = this.lib.library === undefined ? [] : openablePages(this.lib.library, this.previewKind).map((p) => ({ id: p.pageId, name: p.name }));
    return { pages, statusPages: catalog?.statusPages ?? [], httpActions: catalog?.httpActions ?? [] };
  }

  /** The selected tile on the stage, where its lit part is marked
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
  goToHeadPart(part: TileHeadPart): void {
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
  headPartAtClick(button: HTMLElement, e: MouseEvent): TileHeadPart | undefined {
    const boxes = [...button.querySelectorAll<HTMLElement>(".pe-hp[data-head-part]")].reverse();
    const hit = boxes.find((b) => {
      const r = b.getBoundingClientRect();
      return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    });
    return hit?.dataset["headPart"] as TileHeadPart | undefined;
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
  tileSettingsHost(page: WatchPage, tile: WatchPageTile, store: StoreOptions = { level: "tile" }): TileSettingsHost | undefined {
    const host = this.editorHost(page, store);
    const tileId = tileIdOf(tile);
    if (host === undefined || tileId === "") return undefined;
    // Live as the host's own fields are: the tile as the page has it when
    // read, the one drawn once it is gone; looked up again only when the
    // page moved.
    let seen: { page: WatchPage; tile: WatchPageTile } | undefined;
    const tileNow = (): WatchPageTile => {
      const now = host.page;
      if (seen?.page !== now) seen = { page: now, tile: this.tileOn(now, tileId) ?? tile };
      return seen.tile;
    };
    const parts = this.parts.tools(() => host.page, tileNow);
    const frame = (sample: WatchPage) => this.addPictureFrame(sample);
    return extendHost(host, {
      pictureFrame: () => frame,
      pictureKey: () => this.pictureKey(),
      undoEdit: () => () => this.undo(),
      parts: () => parts,
      templatePicture: () => (maxWidth: number, maxHeight: number) => this.templatePicture(host.page, tileId, maxWidth, maxHeight),
      tileId: () => tileId,
      tile: tileNow,
    });
  }

  /** The selected template tile as its device draws it, for the template editor. */
  private templatePicture(page: WatchPage, tileId: string, maxWidth: number, maxHeight: number): TemplateTilePicture | undefined {
    const tile = this.tileOn(page, tileId);
    const picture = tile === undefined ? undefined : this.selectedTilePicture(page, tile);
    if (picture === undefined) return undefined;
    const { layout, placed, drawn } = picture;
    const s = Math.min(maxWidth / placed.width, maxHeight / placed.height, HEAD_TILE_MAX_SCALE);
    const input = selectedTileInput(this, page, picture, s);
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
   * tile's settings, so the picture stays in view (`add-tile.ts`). Its
   * head and body are the module's; the editor gives it the picture's frame
   * and the draft's undo. */
  private renderAddTileView(): TemplateResult | typeof nothing {
    const page = this.currentPage();
    const host = this.editorHost(page);
    if (page === undefined || host === undefined) return nothing;
    const selectedTile = (): WatchPageTile | undefined => {
      const id = this.selectedTileId;
      return id === undefined ? undefined : this.tileOn(host.page, id);
    };
    // The last tile added stays selected. Beside the page its settings take the
    // column; over it the sheet goes down to a bar, so the page is in view.
    const close = () => {
      this.addTileOpen = false;
      if (this.stacked) this.sheetPeek = true;
      else if (this.selectedTileId !== undefined) this.focusTile();
    };
    const drag = (e: PointerEvent, adding: AddDrag) => {
      this.gestures.onAddPointerDown(e, {
        ...adding,
        drop: (at) => {
          this.moves.addAt = at;
          adding.drop(at);
          this.moves.addAt = undefined;
        },
      });
    };
    const dragged = () => {
      const was = this.swallowTileClick;
      this.swallowTileClick = false;
      return was;
    };
    const reveal = (id: string) => void this.updateComplete.then(() => {
      const reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
      this.tileButton(id)?.scrollIntoView?.({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
    });
    const landing = (tile: WatchPageTile) => {
      const there = this.moves.landing(tile);
      return there === undefined || !moveChanges(there.plan.result) ? undefined : shownDocument(there.document);
    };
    const landingAll = (next: WatchPagesDocument, ids: readonly string[]) => {
      const before = this.draft?.document;
      const there = before === undefined ? undefined : this.moves.landingAll(storeShownEdit(before, next, { level: "held" }), ids);
      return there === undefined ? undefined : shownDocument(there);
    };
    const takeOut = (id: string) => this.moves.takeOut(id);
    const frame = (sample: WatchPage) => this.addPictureFrame(sample);
    const undo = () => this.undo();
    const addHost: AddTileViewHost = extendHost(host, {
      tileId: () => (selectedTile() === undefined ? undefined : this.selectedTileId),
      tile: selectedTile,
      close: () => close,
      pictureFrame: () => frame,
      pictureKey: () => this.pictureKey(),
      undo: () => undo,
      sheet: () => this.stacked,
      landing: () => landing,
      landingAll: () => landingAll,
      reveal: () => reveal,
      takeOut: () => takeOut,
      dragAdd: () => drag,
      dragged: () => dragged,
      // Placed on the page as the library keeps it, the rest of it as it was.
      apply: () => (next: WatchPagesDocument, options?: WatchPagesApplyOptions) => {
        const before = this.draft?.document;
        return before !== undefined && !host.busy
          && this.moves.applyAdd(storeShownEdit(before, next, { level: "held" }), (d, o) => this.edit(d, this.scrub.options(o)), options);
      },
    });
    return renderAddTile(addHost);
  }

  /** Changes whenever the same page would be drawn another way. */
  private pictureKey(): string {
    return `${this.previewKind}:${this.liveStates}:${this.watchId ?? ""}`;
  }

  /** The frame the Add tile view's pictures draw a sample page in: its
   * tiles placed for the device the page is drawn on, and the stage's own
   * states, symbols and renders to draw them with. Laid out as
   * `selectedTilePicture` lays a tile's page out, with no drag's part. */
  private addPictureFrame(page: WatchPage): AddTilePictureFrame | undefined {
    const phone = this.phoneLayoutOf(undefined, page);
    const screen = phone !== undefined ? phonePagesScreen(phone) : (caseForScreenSize(this.pictureOwnerOf(this.previewKind)?.screen_size) ?? REFERENCE_CASE).screen;
    const appVersion = this.screenLookVersion(this.previewKind);
    const layout = watchPreviewLayout(page, screen, { flat: true, sideInset: watchPreviewSideInset({ ...(phone === undefined ? {} : { phone }), page, appVersion }) });
    if (layout.tiles.length === 0) return undefined;
    const pages = this.shown === undefined ? [page] : watchPagesOf(this.contextPages(this.shown));
    return { layout, input: (scale: number) => this.previewInput(page, pages, screen, scale) };
  }

  /** The devices that pick the open page. */
  private pageDevices(): LinkDevice[] {
    const owners = new Set((this.entry?.owners ?? []).map((o) => o.toUpperCase()));
    return this.linkDevices.filter((d) => owners.has(d.ownerId.toUpperCase()));
  }

  /** Why the open page's live tiles are plain buttons on one of its devices. A
   * page on no device yet goes by the one it is previewed on. */
  private liveOff(): string | undefined {
    return liveOffText(this.drawnOn());
  }

  /** The same of the later looks, and of a style. */
  private looksOff(what?: string): string | undefined {
    return looksOffText(this.drawnOn(), what);
  }

  private drawnOn(): LinkDevice[] {
    const shown = this.pageDevices();
    return shown.length > 0 ? shown : this.linkDevices.filter((d) => this.watchId !== undefined && sameId(d.ownerId, this.watchId));
  }

  /** The devices that pick the open page, as the library has them, each with
   * the app version it reported. */
  private pagePickers(): { kind: LinkDevice["kind"]; name: string; version: string | null }[] {
    return this.pageDevices()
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
  oneLookOn(): boolean {
    const versions = this.pagePickers().map((p) => p.version);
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
    const warning = watchSaveSpeakerWarning(document, this.context.voiceDefaults, base);
    const pages = watchPagesOf(document);
    const states = this.hass?.states;
    const speaker = (id: string) => {
      const name = states?.[id]?.attributes?.friendly_name;
      return typeof name === "string" && name.trim() !== "" ? name : watchObjectName(id);
    };
    return html`<dialog class="pe-ask" aria-labelledby="pe-save-title"
      @close=${() => { if (this.saveAsk) this.saves.answered(false); }}>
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
        <button class="pe-btn" @click=${() => this.saves.answered(false)}>${warning?.cancel ?? "Cancel"}</button>
        <button class="pe-btn pe-primary" @click=${() => this.saves.answered(true)}>${warning?.saveAnyway ?? "Save"}</button>
      </div>
    </dialog>`;
  }

  // ── the parts, by name ─────────────────────────────────────────────────
  //
  // What the `editor-*.ts` modules draw and do, under the names this element
  // and the tests that stand it up call them by.

  private followTemplates(): void {
    this.context.followTemplates();
  }

  private stopTemplates(forget = true): void {
    this.context.stopTemplates(forget);
  }

  private loadHttpLibrary(): Promise<void> {
    return this.context.loadHttpLibrary();
  }

  get pickerCatalog(): WatchCatalog | undefined {
    return this.context.pickerCatalog;
  }

  private load(key: string, quiet = false): Promise<void> {
    return this.context.load(key, quiet);
  }

  screenEl(): HTMLElement | null {
    return this.gestures.screenEl();
  }

  screenNames(): string[] {
    return this.libraryNamesOf(this.previewKind);
  }

  capture(target: EventTarget | null, pointerId: number): Element | undefined {
    return this.gestures.capture(target, pointerId);
  }

  onTilePointerDown(e: PointerEvent, tileId: string): void {
    this.gestures.onTilePointerDown(e, tileId);
  }

  private onPointerMove(e: PointerEvent): void {
    this.gestures.onPointerMove(e);
  }

  private onPointerUp(e: PointerEvent): void {
    this.gestures.onPointerUp(e);
  }

  private endGesture(): void {
    this.gestures.endGesture();
  }

  private pageTickLocked(pageId: string, ownerId: string): string | undefined {
    return pageTickLocked(this, pageId, ownerId);
  }

  private renderBarTicks(page: WatchPage): TemplateResult | typeof nothing {
    return renderBarTicks(this, page);
  }

  private tickPage(entry: LibraryItem, ownerId: string, on: boolean): void {
    tickPage(this, entry, ownerId, on);
  }

  private untickNow(ask: UntickAsk): Promise<void> {
    return untickNow(this, ask);
  }

  private renderTopBar(draft: WatchPagesDraft | undefined): TemplateResult {
    return renderTopBar(this, draft);
  }

  private renderTopMenu(draft: WatchPagesDraft | undefined): TemplateResult | typeof nothing {
    return renderTopMenu(this, draft);
  }

  private renderPagePicker(page: WatchPage, pages: readonly WatchPage[], owner: OwnerSummary | undefined): TemplateResult {
    return renderPagePicker(this, page, pages, owner);
  }

  private renderStage(page: WatchPage, pages: readonly WatchPage[], owner: OwnerSummary | undefined, tile: WatchPageTile | undefined): { canvas: TemplateResult; settings: TemplateResult[] } {
    return renderStage(this, page, pages, owner, tile);
  }

  private setWholePage(on: boolean): void {
    setWholePage(this, on);
  }

  private renderStageTools(headers: boolean, smart: boolean, phone = false, states: TemplateResult | typeof nothing = nothing): TemplateResult {
    return renderStageTools(this, headers, smart, phone, states);
  }

  private editStage(page: WatchPage, input: WatchPagePreviewInput, on: WatchScreen) {
    return editStage(this, page, input, on);
  }

  private selectedTilePicture(page: WatchPage, tile: WatchPageTile): SelectedTilePicture | undefined {
    return selectedTilePicture(this, page, tile);
  }

  private renderStageHeadParts(tile: WatchPageTile, cell: { width: number; height: number }, input: WatchPagePreviewInput, unit: number, s: number): TemplateResult | typeof nothing {
    return renderStageHeadParts(this, tile, cell, input, unit, s);
  }

  private renderArrangePicture(page: WatchPage, tile: WatchPageTile): TemplateResult | typeof nothing {
    return renderArrangePicture(this, page, tile);
  }

  private renderArrangeStates(tile: WatchPageTile): TemplateResult | typeof nothing {
    return renderArrangeStates(this, tile);
  }

  private renderArrangeLookPicture(page: WatchPage, tile: WatchPageTile, key: string, make: (tile: WatchPageTile) => WatchPageTile): TemplateResult | typeof nothing {
    return renderArrangeLookPicture(this, page, tile, key, make);
  }

  static override styles = pageEditorStyles;
}

if (!customElements.get("wa-page-editor")) {
  customElements.define("wa-page-editor", WaPageEditor);
}

declare global {
  interface HTMLElementTagNameMap {
    "wa-page-editor": WaPageEditor;
  }
}
