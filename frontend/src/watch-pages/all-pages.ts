// The Pages tab and the Status pages tab: every page, or every status page,
// of the home's library, one card each. One element draws both, told by its
// `kind` which it lists.
//
// The library is read once, through the library store every tab and editor
// shares (`library/store.ts`, one `library/summary` read), and read again
// after every write and every change Home Assistant tells of. A row opens
// its page in a device's page editor, or a status page in its status pages
// editor (`openDevice`).
//
// The tab draws the board (`library/board.ts`, plan: app repo
// docs/panel_one_board_plan_2026-10.md, step 3): a row per page, a column
// per device, a box where the page is. A box writes at once: tick to put the
// page on that device, untick to take it off. "Cards" in the tool row shows
// the big pictures instead, in the Menus tab's look (mock "Pages tab",
// docs/panel-other-pages-mocks-2026-12 in the app repo): the page on a dotted
// ground, the name and tile count, then its devices as dots that open a box
// per device (`all-pages-devices.ts`). The tool row is Cards or Board, then
// All and a chip per device with its count, then what is on no device. A device's Focus pill focuses its column: that
// device's pages come first, in its own order, numbered, with a drag handle and
// Hide here (a save of the device's own record, `all-pages-picks.ts`), then the
// rest, each with its box to add it. The focus is in the address
// (`/all-pages/<owner>`), never in storage, so a reload keeps it and a new
// visit starts on every device.
//
// A page is one list of tiles that the watch and the iPhone each arrange
// (`screens`), so a row or a card draws both pictures side by side and one
// line about them (`all-pages-screens.ts`), and Screens differ, in the ···
// menu by the search, keeps the pages arranged apart. New page is one sheet with the devices
// and where it starts (`new-page-sheet.ts`); a row's "..." and a card's copy
// button open Make a copy (`make-copy.ts`). Plan: app repo
// docs/pages_two_screens_plan_2026-11.md, step 3.
//
// Multi select (in the ··· menu, or Cmd/Ctrl+click on a card or a row) turns the cards and
// rows into tick boxes, and a bar under the head, as on the Complications
// list, deletes the
// picked items from the library (`all-pages-bulk.ts`). The ticks do the
// rest. The panel loads this file the first time either tab opens
// (`all-pages-hook.ts`). What can be worked out without the element is in
// `all-pages-model.ts`.

import { gateVersion, generalCopy } from "../device-platform.js";
import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { live } from "lit/directives/live.js";
import { type HassLike, type OwnerSummary, fetchWatchConfig } from "../ha-api.js";
import { deviceColor, deviceColorsCache } from "../device-colors.js";
import { LIBRARY_UNSUPPORTED_TEXT } from "../library/client.js";
import {
  type Library,
  type LibraryItem,
  type LibraryPick,
  countFor,
  hasItem,
  holdsRecord,
  itemsFor,
  libraryItems,
  pagesDocumentFor,
  sameId,
} from "../library/model.js";
import { renderPageRowPicture, renderStatusRowPicture, rowPictureStyles } from "../library/row-picture.js";
import { LibraryController } from "../library/store.js";
import { PagePhotoStore } from "./page-photo-store.js";
import type { OneLookPhotoLight } from "./one-look/glow.js";
import { type BoardCell, type BoardColumn, type BoardDrag, type BoardMenuItem, type BoardRow, type BoardSection, COMPACT_PICTURE_PX, type DeviceOwnScreen, type ListView,
  SAVED_FLASH_MS, WideWatch, boardBoxTitle, boardColumnBlock, boardDensity, boardStackStyles, boardStyles, noteViewPick, phoneView, renderBoard, renderDensitySwitch, renderFocusBanner, renderViewSwitch, setBoardDensity } from "../library/board.js";
import { type TicksInput, libraryTicksStyles, tickChips } from "../library/ticks.js";
import { type IconProvider, REFERENCE_CASE } from "../renderer.js";
import { renderTeachCard, teachStyles } from "../teach-loop.js";
import { uiIcon } from "../ui-icons.js";
import { SHELF_TAB, deviceTabsStyles, focusedOnBoard, libraryDeviceTabs, newPageAsked, noteBoardFocus, pickShelf, shelfPicked, takeNewPageAsked } from "../library/device-tabs.js";
import { menuDevicesStyles, menuDevicesWord, renderDeviceDots } from "../watch-menus/menu-device-pick.js";
import { pageDevicesStyles, renderPageDevicesList } from "./all-pages-devices.js";
import { watchFrameStyles } from "../watch-frame.js";
import { keptStatusPagesDraft } from "../watch-status-pages/draft.js";
import { renderStatusPagePicture, statusPagesViewStyles } from "../watch-status-pages/view.js";
import {
  ALL_FILTER,
  type CardKind,
  type DeviceView,
  type PagesFilter,
  aCard,
  allPagesLead,
  cardDetail,
  cardNoun,
  cardsTitle,
  deviceView,
  dropChange,
  emptyLibraryText,
  emptyText,
  footText,
  inOrder,
  movedOrder,
  newCardAdminText,
  noPicksText,
  onDeviceTitle,
  libraryEditTitle,
  openDevice,
  orderHint,
  peekWhereText,
  resolveFilter,
  restHint,
  restTitle,
  showsRest,
  shownItems,
} from "./all-pages-model.js";
import { deleteLater, laterKey } from "../delete-later.js";
import {
  bulkResultText,
  countText,
  deleteAskText,
  deletePlan,
  itemKey,
  keepPresent,
  rangeSelected,
  runDelete,
  toggleSelected,
  withAll,
  withNone,
} from "./all-pages-bulk.js";
import { type PickChange, changeDevicePicks, picksDirtyText } from "./all-pages-picks.js";
import { pagesBulkIO, picksIO } from "./all-pages-io.js";
import { mayAddFirst, mayAddFirstToAny, mayMakeFirst, renderLibraryWaitOuts } from "../move-wait-out.js";
import { NO_ICONS as NO_PICTURE_ICONS } from "./editor-host.js";
import { keptWatchPagesDraft } from "./kept.js";
import { type LinkDevice, type PagesRecordFacts, anyNeedsUpdate, awaitingMove, devicesWaitText, deviceWord, freePlanText, linkDevicesOf, waitingEmptyText, waitingLibraryText, waitingPhoneMoves } from "./devices.js";
import { type UntickAsk, askUntick, tickItem } from "./library-editing-io.js";
import { libraryListStyles } from "./library-list-styles.js";
import { listTabStyles } from "./list-tab-styles.js";
import { type WatchPage, type WatchScreen, isSmartWatchPage, watchPageName, watchPageTiles, watchPagesOf, watchScreenPage } from "./model.js";
import { watchSkippedTileNames } from "./phone-tiles-model.js";
import { newWatchPage, newWatchPageName } from "./edit.js";
import { newMapWatchPage, watchMapPageFloorId, watchMapPageRefusal } from "./map-page.js";
import { type HomeMapDocument } from "../home-map/model.js";
import { homeMapRead } from "../home-map/store.js";
import { newId } from "../model.js";
import { DELETE_EVERY_DEVICE, DELETE_THIS_DEVICE, rememberPreview } from "../library/item-mode.js";
import { type NewItemForm, type NewPreview, newItemDialogStyles, openNewItemDialog, renderNewItemDialog } from "../library/new-dialog.js";
import { newStatusPage, nextStatusPageName } from "../watch-status-pages/model.js";
import { renderWatchPagePreview, renderWatchPageTitle, watchPagePreviewStyles, watchPreviewLayout, watchReflowPage, watchSkippedTilesLayout } from "./preview.js";
import { type WatchPagesNote, watchCommandError } from "./save-note.js";
import {
  noScreensDifferText,
  type PagesScreensFilter,
  SCREENS_DIFFER_TEXT,
  twoScreensCardText,
  cardScreens,
  cardShownScreen,
  dismissTwoScreensCard,
  keepsPage,
  pageScreensLine,
  twoScreensCardDismissed,
} from "./all-pages-screens.js";
import { COPY_NEEDS_TWO_TEXT, type CopyForm, copyDevices, copyDialogStyles, newCopyForm, openCopyDialog, renderCopyDialog, runCopy, tickCopyForm } from "./make-copy.js";
import { libraryErrorText } from "../library/client.js";
import { type ReadySpeaker, fetchReadyChoices, fetchReadyPage } from "./ready-page.js";
import {
  type NewPageForm,
  type NewPageStart,
  newPageAsk,
  roomAreas,
  tickSpeaker,
  keepNewPageDevices,
  NEW_PAGE_LAST_HINT,
  NEW_PAGE_PAIRED_HINT,
  lastNewPageDevices,
  newPageDocument,
  newPageForm,
  newPageOwners,
  newPageRefusal,
  newPageSheetStyles,
  openNewPageSheet,
  renderNewPageSheet,
  tickNewPageDevice,
  tickRoomEntity,
  roomEntities,
  startNewPage,
} from "./new-page-sheet.js";
import { autoPicks, missingEntities, pageEntityIds, pageShareFileName, pageShareText, parsePageShare } from "./page-share.js";
import { type SharePageForm, openSharePageDialog, renderSharePageDialog, sharePageDialogStyles } from "./share-page-dialog.js";

/** How wide a card's picture of its page is, in CSS pixels. */
const PIC_W = 200;
/** The tallest a picture grows before it is cut, in CSS pixels: a card's
 * dotted well is one height for every card (`.ap-well`), so the grid's rows
 * line up. */
const PIC_MAX_H = 232;
/** The two pictures of a row's peek, side by side: the watch's and the
 * iPhone's, in CSS pixels. */
const CARD_WATCH_W = 120;
const CARD_PHONE_W = 80;
/** A card's two pictures under Screens differ, where they are compared. */
const CARD_DIFFER_WATCH_W = 172;
const CARD_DIFFER_PHONE_W = 116;
/** A card's iPhone picture alone, and how tall it is for a page no watch can
 * show. */
const CARD_PHONE_ALONE_W = 190;
const CARD_PHONE_ALONE_H = PIC_MAX_H;
/** The room kept above the top tile and under the lowest, in points. */
const PIC_PAD_PT = 6;

/** A card's watch picture is the page alone, as the watch arranges it: no
 * watch case, laid out on one screen for every card. Its iPhone picture
 * sits beside it (`renderThumbs`). */
const PIC_SCREEN = REFERENCE_CASE.screen;

/**
 * The part of a page's picture a card shows, in points from the top of the
 * page: from its title (or its top tile when it has no title) to just under
 * its lowest tile. A smart page, or one with no tiles, shows one screen.
 */
export function pageCrop(page: WatchPage, states: Record<string, unknown> | undefined, icons: IconProvider | undefined,
  screen: { width: number; height: number } = PIC_SCREEN): { top: number; height: number } {
  if (isSmartWatchPage(page)) return { top: 0, height: screen.height };
  const layout = watchPreviewLayout(watchReflowPage(page, states as Parameters<typeof watchReflowPage>[1]), screen);
  // The outlines of the tiles a watch skips count too: the picture shows
  // where each sits on the iPhone, unless the iPhone leaves it out too.
  const tiles = [...layout.tiles, ...watchSkippedTilesLayout(page, screen, { states: states as Parameters<typeof watchReflowPage>[1] })];
  if (tiles.length === 0) return { top: 0, height: screen.height };
  const titled = renderWatchPageTitle(page, 1, layout.topInset, icons) !== nothing;
  const top = titled ? 0 : Math.max(0, layout.topInset + Math.min(...tiles.map((t) => t.y)) - PIC_PAD_PT);
  const bottom = layout.topInset + Math.max(...tiles.map((t) => t.y + t.height)) + PIC_PAD_PT;
  return { top, height: Math.max(1, bottom - top) };
}
/** How often a stream of state changes draws the pictures again. */
const STATES_EVERY_MS = 2000;
/** How wide a board row's picture is, in CSS pixels: a watch's, and an
 * iPhone's, which is taller for its width, so both rows stay one height. */
const BOARD_PICTURE_W = 44;
const BOARD_PHONE_PICTURE_W = 28;

/** Where each tab's Board or Cards is remembered in this browser, as the
 * Complications list remembers its On device | Shape only toggle. Version 2
 * starts every browser on Cards once: version 1 could hold a Board nobody
 * picked, from when Board came first. */
const VIEW_STORE_KEYS: Record<CardKind, string> = {
  pages: "wrist-assistant-panel.all-pages.v2",
  status_pages: "wrist-assistant-panel.all-status-pages.v2",
};

/** The device kinds a new page's dialog offers to preview on: the ones the
 * home has, the watch first. */
function previewKinds(devices: readonly LinkDevice[]): NewPreview[] {
  return (["watch", "iphone"] as const).filter((kind) => devices.some((d) => d.kind === kind));
}

interface KeptView {
  view: ListView;
}

const kept = new Map<CardKind, KeptView>();

/** A tab's view as last left, read once from storage. A browser with
 * storage off keeps it while the panel is open. */
function keptView(cards: CardKind): KeptView {
  const held = kept.get(cards);
  if (held !== undefined) return held;
  // Cards first: a page is found by its picture. Board once picked.
  const view: KeptView = { view: "cards" };
  try {
    const raw = window.localStorage.getItem(VIEW_STORE_KEYS[cards]);
    const saved = raw ? (JSON.parse(raw) as { view?: unknown }) : {};
    if (saved.view === "board") view.view = "board";
  } catch {
    /* Storage off: the defaults. */
  }
  kept.set(cards, view);
  return view;
}

function keepView(cards: CardKind, change: Partial<KeptView>): void {
  const view = { ...keptView(cards), ...change };
  kept.set(cards, view);
  try {
    window.localStorage.setItem(VIEW_STORE_KEYS[cards], JSON.stringify(view));
  } catch {
    /* Storage off: the choice still holds while the panel is open. */
  }
}

/** Whether a device's page editor, or for status pages its status pages
 * editor, holds unsaved edits in this tab. */
const dirtyHere = (ownerId: string, kind: CardKind = "pages"): boolean =>
  (kind === "status_pages" ? keptStatusPagesDraft(ownerId)?.dirty : keptWatchPagesDraft(ownerId)?.dirty) ?? false;

/** A row's key on a device tab: the device and the item. */
const rowKey = (ownerId: string, id: string): string => `${ownerId}|${id.toUpperCase()}`;

export class WaAllPages extends LitElement {
  /** What the tab lists: pages (the Pages tab), or status pages (the
   * Status pages tab). */
  @property({ attribute: false }) kind: CardKind = "pages";
  @property({ attribute: false }) owners: readonly OwnerSummary[] = [];
  @property({ attribute: false }) ownersReady = false;
  @property({ attribute: false }) phones = false;
  @property({ attribute: false }) icons?: IconProvider;
  @property({ attribute: false }) iconsTick = 0;
  /** Open an item in the one editor, its editor's library mode, with the
   * focused device when there is one. */
  @property({ attribute: false }) onOpenLibrary?: (kind: CardKind, id: string, from?: string) => void;
  /** The focused device, by owner id: the address's (`/all-pages/<owner>`). */
  @property({ attribute: false }) focusOwner?: string;
  /** Focus a device's column, or with undefined every device: the host
   * moves to that address. */
  @property({ attribute: false }) onFocus?: (ownerId: string | undefined) => void;
  /** Open one of a device's own screens: Settings, Rooms or Voice. */
  @property({ attribute: false }) onOpenScreen?: (ownerId: string, kind: "watch" | "iphone", screen: DeviceOwnScreen) => void;
  /** Drawn inside Home's "All devices" (plan step 6): the board alone,
   * with no head, title or New, under the host's one search. */
  @property({ type: Boolean, reflect: true }) embedded = false;
  /** The host's search, when embedded. */
  @property({ attribute: false }) searchText = "";

  @state() private search = "";
  /** New page's dialog, open: a name for a page the library gets and no
   * device has yet, and the device kind its editor opens on. */
  @state() private newForm?: NewItemForm;
  /** New page's sheet on the Pages tab, open (`new-page-sheet.ts`): the
   * name, the devices and where it starts. */
  @state() private pageForm?: NewPageForm;
  /** Make a copy's dialog, open on one page (`make-copy.ts`). */
  @state() private copyForm?: CopyForm;
  /** Share page's dialog, open on one page (`share-page-dialog.ts`). */
  @state() private shareForm?: SharePageForm;
  /** The Pages tab's filter: every page, or Screens differ. */
  @state() private screensFilter: PagesScreensFilter = "all";
  /** The screen each card was switched to with its icons, by `itemKey`. */
  @state() private cardPicks: ReadonlyMap<string, WatchScreen> = new Map();
  /** The ··· menu beside the search: Multi select, and on the Pages tab All
   * or Screens differ. */
  @state() private moreOpen = false;
  /** The card whose list of devices is open, by `itemKey`. */
  @state() private devicesOpen?: string;
  /** Select mode: a click picks a card instead of opening it. */
  @state() private selecting = false;
  /** The picked cards, by `itemKey`. Only those shown count. */
  @state() private selected: ReadonlySet<string> = new Set();
  /** The bar's delete question is open. */
  @state() private asking = false;
  /** The line while a delete runs, and what the last one did. */
  @state() private bulkBusy?: string;
  /** The item whose own Delete is asking, by `itemKey`. */
  @state() private itemAsk?: string;
  @state() private bulkNote?: WatchPagesNote;
  /** What a tick said beyond the store's refusals (the free plan, what an
   * untick cleared), by `itemKey`. */
  @state() private tickNotes: ReadonlyMap<string, WatchPagesNote> = new Map();
  /** An untick that would clear menu slots or complication taps on its
   * device, asking under its card's row first (`askUntick`). */
  @state() private untickAsk?: UntickAsk;
  /** A device tab's Hide here or order change on its way, and what the last
   * one said. */
  @state() private picksBusy = false;
  @state() private picksNote?: WatchPagesNote;
  /** The order a drag asked for, shown until the read after its save. */
  @state() private orderAsked?: { ownerId: string; kind: CardKind; ids: string[] };
  /** Hide here or Show here asked, by `rowKey`, until the read after. */
  @state() private hiddenAsked: ReadonlyMap<string, boolean> = new Map();
  /** The row being dragged, and the one it is over. */
  @state() private dragId?: string;
  @state() private overId?: string;
  /** Which devices said they are on the free plan, as their pages record
   * last said. */
  @state() private freeFacts: ReadonlyMap<string, boolean> = new Map();
  /** "Saved" beside the head, for a moment after a box's write lands. */
  @state() private saved = false;
  private savedTimer: ReturnType<typeof setTimeout> | undefined;

  private hassNow?: HassLike;
  /** The last card clicked in select mode, where a Shift+click run starts. */
  private anchor?: string;
  private hassDrawnAt = 0;
  /** Bumped when the tab is told to list the other kind, so a delete still
   * running for the old kind says nothing on the new one. */
  private kindSeq = 0;
  private freeAsked = new Set<string>();

  /** The library, shared with every other tab and editor. */
  private readonly lib = new LibraryController(this, () => this.hassNow, () => this.devices.map((d) => d.ownerId));

  /** The tiles' icon photos for the page pictures, each fetched once
   * (`page-photo-store.ts`); `photoTick` moves as they come in. */
  private photoTick = 0;
  private readonly photos = new PagePhotoStore(() => this.hassNow, () => {
    this.photoTick += 1;
    this.requestUpdate();
  });
  private readonly photoUrl = (id: string): string | undefined => this.photos.url(id);
  private readonly photoSize = (id: string): { width: number; height: number } | undefined => this.photos.size(id);
  private readonly photoGlow = (id: string): OneLookPhotoLight | undefined => this.photos.glow(id);
  private readonly photoOn = (id: string): string | undefined => this.photos.onUrl(id);
  private readonly photoOnMask = (id: string): string | undefined => this.photos.onMask(id);

  /** Home Assistant. A new object on every state change: the pictures are
   * drawn again at most every couple of seconds for it. */
  get hass(): HassLike | undefined {
    return this.hassNow;
  }

  set hass(value: HassLike | undefined) {
    const first = this.hassNow === undefined;
    this.hassNow = value;
    const now = Date.now();
    if (first || now - this.hassDrawnAt >= STATES_EVERY_MS) {
      this.hassDrawnAt = now;
      this.requestUpdate();
    }
  }

  override connectedCallback(): void {
    super.connectedCallback();
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("pointerdown", this.onWindowPointerDown, true);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("pointerdown", this.onWindowPointerDown, true);
    clearTimeout(this.savedTimer);
  }

  /** A press outside a card's open list of devices, or outside the ···
   * menu, closes it. */
  private onWindowPointerDown = (e: PointerEvent): void => {
    if (this.devicesOpen === undefined && !this.moreOpen) return;
    const path = e.composedPath();
    const inside = (cls: string) => path.some((n) => n instanceof HTMLElement && n.classList.contains(cls));
    if (this.devicesOpen !== undefined && !inside("ap-on-w")) this.devicesOpen = undefined;
    if (this.moreOpen && !inside("ap-more-w")) this.moreOpen = false;
  };

  protected override willUpdate(changed: PropertyValues): void {
    // Told to list the other kind: what was open, picked or typed was of the
    // old one.
    if (changed.has("kind") && changed.get("kind") !== undefined) this.kindChanged();
    // Focused on another device: a selection belongs to every device.
    // On Cards a device is only a filter: the picks it hides drop out.
    if (changed.has("focusOwner")) {
      if (this.view === "board" && this.focusOwner !== undefined) this.endSelect(true);
      else this.pruneSelected();
    }
    if (this.embedded && changed.has("searchText")) this.search = this.searchText;
    // The board's pages say where a device on the free plan shows only its
    // first page.
    if (this.kind === "pages") for (const d of this.devices) if (!this.freeAsked.has(d.ownerId)) void this.readFree(d.ownerId);
    this.openNewPageAsked();
  }

  /** What next's New page: the form at once, with that watch ticked, as soon
   * as the watch is listed and the library read. Someone who may not make a
   * page, or a watch that cannot be ticked yet, gets the top right New page. */
  private openNewPageAsked(): void {
    if (this.embedded || (this.kind !== "pages" && this.kind !== "status_pages")) return;
    const asked = newPageAsked(this.kind);
    if (asked === undefined) return;
    const readState = this.lib.readState;
    if (readState === "failed" || readState === "unsupported") {
      takeNewPageAsked();
      return;
    }
    const library = this.lib.library;
    const device = this.devices.find((d) => sameId(d.ownerId, asked));
    if (library === undefined || device === undefined) return;
    takeNewPageAsked();
    // A status page is made at once on the device, and opened, as the
    // focused board's own New status page does.
    if (this.kind === "status_pages" || !this.mayMake || this.waiting(library).has(device.ownerId)) {
      void this.newPage(device);
      return;
    }
    this.pageForm = newPageForm(this.nextCardName(), [device.ownerId], NEW_PAGE_PAIRED_HINT);
    void this.updateComplete.then(() => openNewPageSheet(this.renderRoot));
  }

  private kindChanged(): void {
    this.kindSeq++;
    this.search = "";
    this.endSelect(true);
    this.newForm = undefined;
    this.pageForm = undefined;
    this.copyForm = undefined;
    this.screensFilter = "all";
    this.moreOpen = false;
    this.devicesOpen = undefined;
    this.picksNote = undefined;
    this.tickNotes = new Map();
    this.untickAsk = undefined;
  }

  /** The focused device's owner id, or All: the address's, once the device
   * is listed. */
  private get filter(): PagesFilter {
    return resolveFilter(this.focusOwner, this.devices);
  }

  /** The focused device, or undefined on every device. */
  private filterDevice(): LinkDevice | undefined {
    const filter = this.filter;
    return filter === ALL_FILTER ? undefined : this.devices.find((d) => d.ownerId === filter);
  }

  /** Board or Cards, kept for each tab apart (`keptView`). A device's address
   * follows the view: its tab's cards, or on the board its focused column. A
   * click on a column's Focus pill always means the column. */
  private get view(): ListView {
    if (this.embedded || focusedOnBoard(this.kind, this.filterDevice()?.ownerId)) return "board";
    return phoneView(this.kind, keptView(this.kind).view);
  }

  /** Whether this tab is wide enough for big row pictures. */
  private roomy = new WideWatch(this);

  private colorsFor = deviceColorsCache();

  /** A device's color (`device-colors.ts`), the one it wears on every tab. */
  private colorOf = (ownerId: string): string | undefined => deviceColor(this.colorsFor(this.owners), ownerId);

  /** Every device a page can be on. */
  private get devices(): LinkDevice[] {
    return linkDevicesOf(this.owners, this.phones);
  }

  /** The watches that wait for their iPhone to move their pages (or status
   * pages) here: none can go on them yet (`awaitingMove`). Whether a device
   * holds a record is the summary's word. */
  private waiting(library: Library): Set<string> {
    const facts = new Map<string, PagesRecordFacts>();
    for (const d of this.devices) facts.set(d.ownerId, { held: holdsRecord(library, d.ownerId, this.kind), free: false });
    return awaitingMove(this.owners, facts);
  }

  // ── acting ─────────────────────────────────────────────────────────────

  /** A column head clicked: that device focused, or every device. */
  private setFocus(ownerId: string | undefined): void {
    if (ownerId !== undefined) this.endSelect(true);
    this.picksNote = undefined;
    noteBoardFocus(this.kind, ownerId);
    this.onFocus?.(ownerId);
  }

  /** Board or Cards, remembered. A device's tab stays on: Cards draws its
   * cards, Board its focused column. */
  private setView(view: ListView): void {
    noteViewPick(this.kind, view);
    keepView(this.kind, { view });
    if (view === "cards") noteBoardFocus(this.kind, undefined);
    this.requestUpdate();
  }

  /** A device tab, All, or Not on a device, clicked over the cards. */
  private pickTab(key: string): void {
    pickShelf(this.kind, key === SHELF_TAB);
    this.onFocus?.(key === ALL_FILTER || key === SHELF_TAB ? undefined : key);
    this.pruneSelected();
    this.requestUpdate();
  }

  /** The tab on screen over the cards. */
  private currentTab(): string {
    return this.filterDevice()?.ownerId ?? (shelfPicked(this.kind) ? SHELF_TAB : ALL_FILTER);
  }

  /**
   * The tool row's devices, the Menus tab's (mock "Pages tab"): All, then a
   * chip per device in its color with how many it has, then what is on no
   * device, in amber, set apart. The chips scroll sideways when they do not
   * fit.
   */
  private renderTabs(library: Library, devices: readonly LinkDevice[]): TemplateResult {
    const current = this.currentTab();
    const items = libraryItems(library, this.kind);
    const tabs = libraryDeviceTabs({
      devices, current, total: items.length,
      countOf: (ownerId) => countFor(library, ownerId, this.kind),
      shelved: items.filter((e) => e.owners.length === 0).length,
    });
    const chip = (key: string, label: string, count: number | undefined, extra = "") => {
      const on = key === current;
      const color = key === ALL_FILTER || key === SHELF_TAB ? undefined : this.colorOf(key);
      return html`<button type="button" role="tab" class="ap-chip ${extra} ${on ? "on" : ""}" id=${`pk-tab-${key}`} data-tab=${key}
        aria-selected=${on ? "true" : "false"} aria-controls="pk-tabpanel" style=${color === undefined ? nothing : `--dc:${color}`}
        @click=${() => this.pickTab(key)}>${color === undefined ? nothing : html`<i class="ap-chip-dot" aria-hidden="true"></i>`}<span class="ap-chip-name">${label}</span>${count === undefined ? nothing : html`<b class="ap-chip-n">${count}</b>`}</button>`;
    };
    const shelf = tabs.find((t) => t.key === SHELF_TAB);
    return html`<div class="ap-tabs" role="tablist" aria-label="Devices">
      <div class="ap-chips">${tabs.filter((t) => t.key !== SHELF_TAB).map((t) => chip(t.key, t.label, t.count))}</div>
      ${shelf === undefined ? nothing : chip(SHELF_TAB, `${shelf.count} not on a device`, undefined, "amber")}
    </div>`;
  }

  /** "Saved", beside the head, for a moment. */
  private flashSaved(): void {
    clearTimeout(this.savedTimer);
    this.saved = true;
    this.savedTimer = setTimeout(() => { this.saved = false; }, SAVED_FLASH_MS);
  }

  private setSearch(search: string): void {
    this.search = search;
    this.pruneSelected();
  }

  /**
   * New page on a focused device: an empty page named as the app names the
   * next one, put last on that device with a save of its own record, then
   * open in the one editor with the device ringed (plan step 4). Anyone who
   * manages the device may, where a page no device has is an
   * administrator's. On the Status pages tab, the same for a status page.
   */
  private async newPage(device: LinkDevice): Promise<void> {
    const hass = this.hassNow;
    const store = this.lib.store;
    if (hass === undefined || store === undefined || this.picksBusy) return;
    this.newForm = undefined;
    const kind = this.kind;
    if (dirtyHere(device.ownerId, kind)) {
      this.picksNote = { kind: "warn", text: picksDirtyText(kind, device.name) };
      return;
    }
    // Its first record may replace what the watch runs, so that asks first.
    const may = mayMakeFirst(this.owners, this.lib.library, device.ownerId, kind);
    if (!may.go) {
      this.picksNote = may.note === undefined ? undefined : { kind: "warn", text: `Not made on ${device.name}. ${may.note}` };
      return;
    }
    const id = newId();
    const name = this.nextCardName();
    const add = kind === "status_pages" ? newStatusPage(name, id) : newWatchPage(id, name);
    this.picksBusy = true;
    this.picksNote = undefined;
    let made = false;
    try {
      const result = await changeDevicePicks(picksIO(hass), device.ownerId, kind, { add: add as unknown as Extract<PickChange, { add: unknown }>["add"] });
      made = result.ok && result.changed;
      if (!result.ok) this.picksNote = { kind: "err", text: `Not made on ${device.name}. ${result.message}` };
    } catch (err) {
      this.picksNote = { kind: "err", text: watchCommandError(err).message };
    }
    await store.refresh();
    this.picksBusy = false;
    if (made) this.onOpenLibrary?.(kind, id, device.ownerId);
  }

  /** Whether New page may make a page in the library: administrators only,
   * as a page no device has is an administrator's. */
  private get mayMake(): boolean {
    return this.hassNow?.user?.is_admin === true;
  }

  /** Open New page's dialog, named as the app names the next page and set
   * to preview on a watch, or close it. */
  private toggleNew(): void {
    if (this.newForm?.busy || this.pageForm?.busy) return;
    if (this.newForm !== undefined || this.pageForm !== undefined) {
      this.newForm = undefined;
      this.pageForm = undefined;
      return;
    }
    if (this.kind === "pages") {
      // The Pages tab's sheet: the devices ticked as the last new page.
      const library = this.lib.library;
      const waiting = library === undefined ? new Set<string>() : this.waiting(library);
      const kept = lastNewPageDevices();
      this.pageForm = newPageForm(this.nextCardName(), newPageOwners(this.devices, kept, (id) => waiting.has(id)), kept === undefined ? undefined : NEW_PAGE_LAST_HINT);
      void this.updateComplete.then(() => openNewPageSheet(this.renderRoot));
      return;
    }
    this.newForm = { name: this.nextCardName(), busy: false, preview: previewKinds(this.devices)[0] };
    void this.updateComplete.then(() => openNewItemDialog(this.renderRoot));
  }

  /** What New page's sheet reads: Home Assistant's rooms, the library's
   * pages and the home's map. */
  private pageSheetContext() {
    const library = this.lib.library;
    const doc = this.homeMapDoc();
    const floorId = watchMapPageFloorId(doc);
    const refusal = watchMapPageRefusal(doc);
    const pages = library === undefined ? [] : libraryItems(library, "pages").map((e) => e.item as WatchPage);
    return {
      ...(this.hassNow === undefined ? {} : { hass: this.hassNow }),
      pages,
      ...(floorId === undefined ? {} : { mapFloorId: floorId }),
      ...(refusal === undefined ? {} : { mapRefusal: refusal }),
    };
  }

  /**
   * New page from the sheet: the page made in the library from where it
   * starts (`newPageDocument`), then put on each ticked device, then open in
   * the one editor. The ticks are remembered for the next new page, and the
   * editor first draws the kind of the first device ticked.
   */
  private async makePage(): Promise<void> {
    const form = this.pageForm;
    const store = this.lib.store;
    if (form === undefined || form.busy || store === undefined) return;
    const ctx = this.pageSheetContext();
    const refusal = newPageRefusal(form, ctx);
    if (refusal !== undefined) {
      this.pageForm = { ...form, note: { kind: "warn", text: form.name.trim() === "" ? `Give the ${cardNoun(this.kind)} a name.` : refusal } };
      return;
    }
    if (!mayAddFirstToAny(this.owners, this.lib.library, form.owners, "pages")) return;
    const id = newId();
    const { note: _dropped, ...asked } = form;
    this.pageForm = { ...asked, busy: true };
    // Home Assistant lays a Room or Music page out.
    const ask = newPageAsk(form, ctx, id);
    let laid: WatchPage | undefined;
    if (ask !== undefined && this.hassNow !== undefined) {
      try {
        laid = await fetchReadyPage(this.hassNow, ask);
      } catch (err) {
        this.pageForm = { ...form, busy: false, note: { kind: "err", text: `Not made. ${libraryErrorText(err)}` } };
        return;
      }
    }
    const document = newPageDocument(form, ctx, id, laid);
    if (document === undefined) {
      this.pageForm = form;
      return;
    }
    const made = await store.createItem("pages", document);
    if (!made.ok) {
      this.pageForm = { ...form, busy: false, note: { kind: "err", text: `Not made. ${made.text}` } };
      return;
    }
    // A pasted page's ticks are not the usual ones: keep those for next time.
    if (form.start !== "shared") keepNewPageDevices(form.owners);
    for (const ownerId of form.owners) await store.pick(ownerId, "pages", made.reply.id, true);
    this.pageForm = undefined;
    const first = this.devices.find((d) => form.owners.some((o) => sameId(o, d.ownerId)));
    rememberPreview(first?.kind ?? previewKinds(this.devices)[0] ?? "watch");
    this.onOpenLibrary?.("pages", made.reply.id);
  }

  /** Make a copy's dialog for a page, with `ticked` ticked (a device chip's
   * device), or closed. */
  private openCopy(entry: LibraryItem, ticked: readonly string[] = []): void {
    if (entry.kind !== "pages") return;
    this.copyForm = newCopyForm(entry.id, entry.name, copyDevices(entry.owners, this.devices), ticked);
    void this.updateComplete.then(() => openCopyDialog(this.renderRoot));
  }

  /** Share page's dialog for a page: the page as text with its entities. */
  private openShare(entry: LibraryItem): void {
    if (entry.kind !== "pages") return;
    const page = entry.item as WatchPage;
    const states = this.hassNow?.states ?? {};
    this.shareForm = {
      name: entry.name,
      text: pageShareText(page, states),
      fileName: pageShareFileName(page),
      entities: pageEntityIds(page, (id) => Object.hasOwn(states, id)).length,
    };
    void this.updateComplete.then(() => openSharePageDialog(this.renderRoot));
  }

  /** Paste a page's text changed: the picks this home can make itself, and
   * the shared page's name while the name is still the one made up. */
  private pastedPage(form: NewPageForm, text: string): NewPageForm {
    const parsed = parsePageShare(text);
    if (!parsed.ok) return { ...form, shared: text };
    const states = this.hassNow?.states ?? {};
    const picks = { ...autoPicks(missingEntities(parsed.share, states)), ...(form.sharedPicks ?? {}) };
    const name = form.name.trim() === "" || form.name === this.nextCardName() ? watchPageName(parsed.share.page) : form.name;
    return { ...form, shared: text, sharedPicks: picks, name };
  }

  /** Music picked: the home's speakers, asked once, and the name while it is
   * still the one made up. */
  private async startPage(form: NewPageForm, start: NewPageStart): Promise<void> {
    const next = startNewPage(form, start);
    this.pageForm = start === "music" ? this.namedAs(next, "Music") : next;
    if (start !== "music" || next.speakers !== undefined || this.hassNow === undefined) return;
    let speakers: readonly ReadySpeaker[] = [];
    let note: WatchPagesNote | undefined;
    try {
      speakers = (await fetchReadyChoices(this.hassNow)).speakers;
    } catch (err) {
      note = { kind: "err", text: libraryErrorText(err) };
    }
    if (this.pageForm !== undefined) this.pageForm = { ...this.pageForm, speakers, ...(note === undefined ? {} : { note }) };
  }

  /** The form named `name` while its name is one the sheet made up: New Page
   * N, Music, or a room's. */
  private namedAs(form: NewPageForm, name: string): NewPageForm {
    const now = form.name.trim();
    const made = now === "" || now === this.nextCardName() || now === "Music" || roomAreas(this.hassNow).some((a) => a.name === now);
    return made ? { ...form, name } : form;
  }

  /** The devices the open copy dialog offers: those that show the page. */
  private copyHolders(form: CopyForm): LinkDevice[] {
    const library = this.lib.library;
    const entry = library === undefined ? undefined : libraryItems(library, "pages").find((e) => sameId(e.id, form.itemId));
    return copyDevices(entry?.owners ?? [], this.devices);
  }

  private async makeCopy(): Promise<void> {
    const form = this.copyForm;
    const store = this.lib.store;
    if (form === undefined || form.busy || store === undefined) return;
    const holders = this.copyHolders(form);
    this.copyForm = { ...form, busy: true };
    const next = await runCopy(store, form, holders, this.devices);
    if (this.copyForm?.itemId === form.itemId) this.copyForm = next;
  }

  private renderCopy(form: CopyForm): TemplateResult {
    const holders = this.copyHolders(form);
    return renderCopyDialog(form, holders, {
      onTick: (ownerId, on) => { if (this.copyForm !== undefined) this.copyForm = tickCopyForm(this.copyForm, holders, ownerId, on); },
      onName: (name) => { if (this.copyForm !== undefined) this.copyForm = { ...this.copyForm, copyName: name, named: true }; },
      onMake: () => void this.makeCopy(),
      onOpen: (itemId) => { this.copyForm = undefined; this.onOpenLibrary?.("pages", itemId); },
      onClose: () => { if (!this.copyForm?.busy) this.copyForm = undefined; },
    });
  }

  /** New page's sheet, drawn from the tab's form. */
  private renderPageSheet(form: NewPageForm, devices: readonly LinkDevice[]): TemplateResult {
    const library = this.lib.library;
    const waiting = library === undefined ? new Set<string>() : this.waiting(library);
    const set = (next: NewPageForm) => { this.pageForm = next; };
    const ctx = this.pageSheetContext();
    return renderNewPageSheet(form, {
      ...ctx, devices, colorOf: this.colorOf,
      locked: (ownerId) => {
        if (!waiting.has(ownerId)) return undefined;
        const device = devices.find((d) => d.ownerId === ownerId);
        return devicesWaitText(device?.appVersion, device?.phoneMoves);
      },
      waitOuts: library === undefined ? nothing : renderLibraryWaitOuts(this.hassNow, this.owners, library, "pages"),
    }, {
      onName: (name) => set({ ...form, name }),
      onDevice: (ownerId, on) => set(tickNewPageDevice(form, devices, ownerId, on)),
      onStart: (start) => void this.startPage(form, start),
      onArea: (areaId) => {
        const { picked: _picked, ...rest } = form;
        const room = roomAreas(ctx.hass).find((a) => a.id === areaId)?.name;
        set(room === undefined ? { ...rest, areaId } : this.namedAs({ ...rest, areaId }, room));
      },
      onEntity: (entityId, on) => set(tickRoomEntity(form, roomEntities(ctx.hass, form.areaId), entityId, on)),
      onSpeaker: (entityId, on) => set(tickSpeaker(form, entityId, on)),
      onFromPage: (pageId) => set({ ...form, fromPage: pageId }),
      onShared: (text) => set(this.pastedPage(form, text)),
      onSharedPick: (entityId, picked) => set({ ...form, sharedPicks: { ...(form.sharedPicks ?? {}), [entityId]: picked } }),
      onMake: () => void this.makePage(),
      onClose: () => { if (!form.busy) this.pageForm = undefined; },
    });
  }

  /** "New Page N", counting the library's pages as the app counts a
   * device's, so a page made here is named as one made on a watch. */
  private nextCardName(): string {
    const library = this.lib.library;
    const items = library === undefined ? [] : libraryItems(library, this.kind).map((e) => e.item);
    return this.kind === "status_pages"
      ? nextStatusPageName({ schemaVersion: 1, statusPages: items })
      : newWatchPageName({ schemaVersion: 1, pages: items });
  }

  /**
   * New page: a page in the library under the name given, empty, that no
   * device has (`library/item/create`), then its editor in library mode,
   * where a tick puts it on a device. The library is read again after it,
   * so its card shows with no device ticked. The dialog's Preview on names
   * the kind of device the editor first draws it on, remembered as the
   * editor's Preview on.
   */
  private async makeCard(): Promise<void> {
    const form = this.newForm;
    const store = this.lib.store;
    if (form === undefined || form.busy || store === undefined) return;
    const name = form.name.trim();
    if (name === "") {
      this.newForm = { ...form, note: { kind: "warn", text: `Give the ${cardNoun(this.kind)} a name.` } };
      return;
    }
    const { note: _dropped, ...asked } = form;
    this.newForm = { ...asked, busy: true };
    const id = newId();
    // A map page on the map's first floor with a room; without one the
    // choice could not be picked, and a plain page is made.
    const floorId = form.mapPage === true ? watchMapPageFloorId(this.homeMapDoc()) : undefined;
    const document = this.kind === "status_pages"
      ? { schemaVersion: 1, statusPages: [newStatusPage(name, id)] }
      : { schemaVersion: 1, pages: [floorId === undefined ? newWatchPage(id, name) : newMapWatchPage(id, name, floorId)] };
    const made = await store.createItem(this.kind, document);
    if (!made.ok) {
      this.newForm = { ...form, busy: false, note: { kind: "err", text: `Not made. ${made.text}` } };
      return;
    }
    this.newForm = undefined;
    rememberPreview(form.preview ?? previewKinds(this.devices)[0] ?? "watch");
    // Straight into the new page, in the library: no device has it yet.
    this.onOpenLibrary?.(this.kind, made.reply.id);
  }

  /** Open an item in the one editor, the library's, whichever devices have
   * it (plan step 4). From a focused board the device goes along, so the
   * editor rings it and Back comes back to that board. */
  private open(entry: LibraryItem): void {
    this.onOpenLibrary?.(entry.kind, entry.id, this.focusOwner);
  }

  /** A tick: put the item on the device, or take it off, with that device's
   * menu slots and complication taps that opened it (`tickItem`). An untick
   * that would clear some asks under the card first (`askUntick`). A second
   * page put on a device on the free plan says, in grey, that it shows a
   * Get Pro mark in the apps: every page works on every plan, so nothing
   * here blocks or warns. */
  private async tick(entry: LibraryItem, ownerId: string, on: boolean): Promise<void> {
    const store = this.lib.store;
    if (store === undefined) return;
    if (on && !mayAddFirst(this.owners, this.lib.library, ownerId, entry.kind)) return;
    this.dropTickNote(itemKey(entry));
    this.untickAsk = undefined;
    const names = { item: entry.name, device: this.devices.find((d) => d.ownerId === ownerId)?.name ?? "the device" };
    if (!on) {
      this.untickAsk = await askUntick(this.hassNow, store, ownerId, entry.kind, entry.id, names);
      return;
    }
    const key = itemKey(entry);
    const result = await tickItem(this.hassNow, store, ownerId, entry.kind, entry.id, true, names, { onUndone: () => this.dropTickNote(key) });
    if (!result.ok || entry.kind !== "pages") return;
    const free = await this.readFree(ownerId);
    const library = this.lib.library;
    const name = this.devices.find((d) => d.ownerId === ownerId)?.name;
    if (!free || library === undefined || name === undefined || countFor(library, ownerId, "pages") < 2) return;
    const text = freePlanText([name]);
    // "ok" draws as a plain grey line (`.lt-note.ok`), not a warning.
    if (text !== undefined) this.tickNotes = new Map(this.tickNotes).set(key, { kind: "ok", text });
  }

  /** Remove under an untick's question: take the item off, then say under
   * its card what was cleared there. */
  private async untickNow(ask: UntickAsk): Promise<void> {
    const store = this.lib.store;
    this.untickAsk = undefined;
    if (store === undefined) return;
    const key = itemKey({ id: ask.itemId });
    // Undo puts the item back, so a line saying it was taken off goes too. What
    // Undo does not bring back, the toast has already said.
    const result = await tickItem(this.hassNow, store, ask.ownerId, ask.kind, ask.itemId, false, ask.names, { onUndone: () => this.dropTickNote(key) });
    if (result.note !== undefined) this.tickNotes = new Map(this.tickNotes).set(key, result.note);
  }

  private dropTickNote(key: string): void {
    if (!this.tickNotes.has(key)) return;
    const notes = new Map(this.tickNotes);
    notes.delete(key);
    this.tickNotes = notes;
  }

  /** Whether a device is on the free plan, as its pages record says now. */
  private async readFree(ownerId: string): Promise<boolean> {
    const hass = this.hassNow;
    if (hass === undefined) return false;
    this.freeAsked.add(ownerId);
    try {
      const record = await fetchWatchConfig(hass, ownerId, "pages");
      const free = record.multiple_pages === false;
      if (this.freeFacts.get(ownerId) !== free) this.freeFacts = new Map(this.freeFacts).set(ownerId, free);
      return free;
    } catch {
      return this.freeFacts.get(ownerId) ?? false;
    }
  }

  /** A device tab's Hide here, Show here or a move: one save of that
   * device's record, then the library read again. Not while the device's
   * editor holds unsaved edits, which the save would land under. */
  private async changePicks(device: LinkDevice, change: Exclude<PickChange, { add: unknown }>, order?: string[]): Promise<void> {
    const hass = this.hassNow;
    const store = this.lib.store;
    if (hass === undefined || store === undefined || this.picksBusy) return;
    const kind = this.kind;
    if (dirtyHere(device.ownerId, kind)) {
      this.picksNote = { kind: "warn", text: picksDirtyText(kind, device.name) };
      return;
    }
    const view = this.kindSeq;
    const hide = "hidden" in change;
    const at = rowKey(device.ownerId, change.id);
    this.picksBusy = true;
    this.picksNote = undefined;
    if (hide) this.hiddenAsked = new Map(this.hiddenAsked).set(at, change.hidden);
    else if (order !== undefined) this.orderAsked = { ownerId: device.ownerId, kind, ids: movedOrder(order, change.id, change.before) };
    const asked = this.orderAsked;
    let note: WatchPagesNote | undefined;
    try {
      const result = await changeDevicePicks(picksIO(hass), device.ownerId, kind, change);
      if (result.ok) this.flashSaved();
      if (!result.ok) note = { kind: "err", text: `${hide ? "Not changed" : "Not moved"} on ${device.name}: ${result.message.replace(/\.$/, "")}.` };
    } catch (err) {
      note = { kind: "err", text: watchCommandError(err).message };
    }
    await store.refresh();
    this.picksBusy = false;
    if (hide) {
      const next = new Map(this.hiddenAsked);
      next.delete(at);
      this.hiddenAsked = next;
    } else if (this.orderAsked === asked) this.orderAsked = undefined;
    if (view === this.kindSeq) this.picksNote = note;
  }

  /** Escape closes the newest thing open: a card's list of devices, the ···
   * menu, the delete question, then Multi select. */
  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.key !== "Escape") return;
    if (this.devicesOpen !== undefined) {
      e.preventDefault();
      this.devicesOpen = undefined;
    } else if (this.moreOpen) {
      e.preventDefault();
      this.moreOpen = false;
    } else if (this.itemAsk !== undefined) {
      e.preventDefault();
      this.itemAsk = undefined;
    } else if (this.asking && this.bulkBusy === undefined) {
      e.preventDefault();
      this.asking = false;
    } else if (this.selecting && this.bulkBusy === undefined) {
      e.preventDefault();
      this.endSelect();
    }
  };

  // ── picking ────────────────────────────────────────────────────────────

  /** The cards or rows shown now on every device, under the search. */
  private shownNow(): LibraryItem[] {
    const library = this.lib.library;
    return library === undefined ? [] : this.shownOf(library);
  }

  /** The items of the tab on screen under the search. On Cards a device's tab
   * lists its picks in its own order. The board's every-device list has no tab. */
  private onTab(library: Library): LibraryItem[] {
    if (this.view === "cards") {
      const device = this.filterDevice();
      if (device !== undefined) return deviceView(library, device, this.kind, this.search).picks.map((p) => p.entry);
      if (shelfPicked(this.kind)) return shownItems(library, this.kind, this.search).filter((e) => e.owners.length === 0);
    }
    return shownItems(library, this.kind, this.search);
  }

  /** The library's items on the tab, under the search and, on the Pages tab,
   * its Screens differ filter. */
  private shownOf(library: Library): LibraryItem[] {
    const shown = this.onTab(library);
    if (this.kind !== "pages" || this.screensFilter === "all") return shown;
    return shown.filter((e) => keepsPage(this.screensFilter, e.item as WatchPage));
  }

  /** What the list says with nothing shown: Screens differ's own words when
   * it is what left nothing. */
  private emptyHere(devices: readonly LinkDevice[]): string {
    if (this.kind === "pages" && this.screensFilter !== "all" && this.search.trim() === "") return noScreensDifferText();
    if (this.view === "cards" && this.search.trim() === "") {
      const device = this.filterDevice();
      const many = cardNoun(this.kind, 2);
      const library = this.lib.library;
      if (device !== undefined) {
        return library !== undefined && this.waiting(library).has(device.ownerId)
          ? waitingEmptyText(many, device.name, device.appVersion, device.phoneMoves)
          : `No ${many} on ${device.name} yet.`;
      }
      if (shelfPicked(this.kind)) return `Every ${cardNoun(this.kind)} is on a device.`;
    }
    return emptyText(devices, this.search, this.kind);
  }

  /** The picked cards among those shown, in the order shown. */
  private pickedItems(): LibraryItem[] {
    return this.shownNow().filter((e) => this.selected.has(itemKey(e)));
  }

  /** Unpick the cards a search or a delete hides. */
  private pruneSelected(): void {
    if (this.selected.size === 0) return;
    this.selected = keepPresent(this.selected, this.shownNow().map(itemKey));
  }

  private startSelect(): void {
    this.selecting = true;
    this.itemAsk = undefined;
    this.bulkNote = undefined;
  }

  private endSelect(force = false): void {
    if (this.bulkBusy !== undefined && !force) return;
    this.selecting = false;
    this.selected = new Set();
    this.anchor = undefined;
    this.asking = false;
    this.bulkNote = undefined;
  }

  /**
   * A click on a card. Outside Multi select it opens the page, unless
   * Cmd/Ctrl is held: that picks it and turns Multi select on. In Multi
   * select it picks or unpicks the card, and Shift+click picks every card
   * from the last one clicked.
   */
  private cardClick(e: MouseEvent, entry: LibraryItem): void {
    const toggle = e.metaKey || e.ctrlKey;
    if (!this.selecting && !toggle) {
      this.open(entry);
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    this.pick(entry, e.shiftKey && this.selecting && !toggle);
  }

  private pick(entry: LibraryItem, range: boolean): void {
    if (this.bulkBusy !== undefined) return;
    if (!this.selecting) this.startSelect();
    const key = itemKey(entry);
    this.selected = range ? rangeSelected(this.selected, this.shownNow().map(itemKey), this.anchor, key) : toggleSelected(this.selected, key);
    this.anchor = key;
    this.bulkNote = undefined;
    if (this.selected.size === 0) this.asking = false;
  }

  /** The bar's All shown, or None: every card on screen picked, or let go. */
  private selectShown(all: boolean): void {
    if (this.bulkBusy !== undefined) return;
    const keys = this.shownNow().map(itemKey);
    this.selected = all ? withAll(this.selected, keys) : withNone(this.selected, keys);
    this.bulkNote = undefined;
    if (this.selected.size === 0) this.asking = false;
  }

  /** Open the delete question in the bar, or close it. */
  private toggleAsk(): void {
    if (this.bulkBusy !== undefined) return;
    this.asking = !this.asking;
    this.bulkNote = undefined;
    if (!this.asking) return;
    void this.updateComplete.then(() => {
      this.renderRoot.querySelector?.<HTMLElement>(".pk-bar .pk-bar-cancel")?.focus();
    });
  }

  /**
   * Delete the picked items, with Undo: they hide at once and a toast says
   * so (`delete-later.ts`). When it goes, each is deleted from the library,
   * the complication taps that opened a deleted page are cleared, and the
   * library is read again; anything that went wrong is the toast's to say.
   * An item a device with unsaved edits has stays, and the bar says why.
   */
  private runDelete(): void {
    const picked = this.pickedItems();
    if (picked.length === 0) return;
    this.asking = false;
    this.anchor = undefined;
    this.deleteEntries(picked);
    this.pruneSelected();
  }

  /** `runDelete` for any items: Multi select's, or one card's or row's. */
  private deleteEntries(entries: readonly LibraryItem[]): void {
    const hass = this.hassNow;
    const store = this.lib.store;
    if (hass === undefined || store === undefined || this.bulkBusy !== undefined) return;
    const devices = this.devices;
    const plan = deletePlan(entries, devices, dirtyHere);
    const kept = bulkResultText({ kind: plan.kind, gone: [], kept: plan.kept, failed: [], stuck: [], taps: [] });
    this.bulkNote = plan.kept.length > 0 ? kept : undefined;
    if (plan.items.length === 0) return;
    const n = plan.items.length;
    deleteLater({
      text: `Deleted ${n === 1 ? plan.items[0]!.name : countText(plan.kind, n)}.`,
      hide: plan.items.map((item) => laterKey(plan.kind, item.id)),
      send: async () => {
        let note: WatchPagesNote;
        try {
          note = bulkResultText(await runDelete(pagesBulkIO(hass), { ...plan, kept: [] }, devices));
        } catch (err) {
          note = { kind: "err", text: watchCommandError(err).message };
        }
        await store.refresh();
        return note.kind === "ok" ? undefined : note.text;
      },
    });
  }

  /** Delete, at the end of a card's name row or after a board row's name:
   * one press asks in place, as a Complications card does. */
  private renderItemDelete(entry: LibraryItem, cls: string): TemplateResult {
    return html`<button type="button" class=${cls} title=${`Delete ${entry.name}`} aria-label=${`Delete ${entry.name}`}
      ?disabled=${this.bulkBusy !== undefined}
      @click=${(e: Event) => { e.stopPropagation(); this.itemAsk = itemKey(entry); }}>${uiIcon("delete")}</button>`;
  }

  /**
   * One item's delete question: what goes with it, then Really delete. On
   * a focused device that shares it with another, This device (an untick
   * there) or Every device, as the editor asks. An item a device with
   * unsaved edits has says so, with only Close.
   */
  private renderItemAsk(entry: LibraryItem, devices: readonly LinkDevice[], focus?: LinkDevice): TemplateResult {
    const plan = deletePlan([entry], devices, dirtyHere);
    const ask = deleteAskText(plan, devices);
    const close = () => { this.itemAsk = undefined; };
    const gone = () => { close(); this.deleteEntries([entry]); };
    const here = focus !== undefined && entry.owners.some((o) => sameId(o, focus.ownerId)) && entry.owners.some((o) => !sameId(o, focus.ownerId))
      ? focus : undefined;
    const can = plan.items.length > 0;
    return html`<div class="ap-ask" role="alertdialog" aria-label=${`Delete ${entry.name}?`} @click=${(e: Event) => e.stopPropagation()}>
      <span><b>Delete ${entry.name}?</b> ${ask.body}</span>
      <span class="ap-ask-acts">
        ${!can ? nothing : here === undefined
          ? html`<button type="button" class="ap-ask-btn danger" @click=${gone}>Really delete</button>`
          : html`<button type="button" class="ap-ask-btn danger" title=${`Take it off ${here.name} only`}
              @click=${() => { close(); void this.tick(entry, here.ownerId, false); }}>${DELETE_THIS_DEVICE}</button>
            <button type="button" class="ap-ask-btn danger" title="Delete it on every device" @click=${gone}>${DELETE_EVERY_DEVICE}</button>`}
        <button type="button" class="ap-ask-btn" @click=${close}>${can ? "Cancel" : "Close"}</button>
      </span>
    </div>`;
  }

  // ── drawing ────────────────────────────────────────────────────────────

  protected override render(): TemplateResult {
    const devices = this.devices;
    if (devices.length === 0 && !this.ownersReady) return html`<div class="ap-page"><div class="ap-wrap"><p class="ap-empty">Loading…</p></div></div>`;
    if (this.embedded) return this.renderEmbedded();
    const what = this.kind;
    const library = this.lib.library;
    const readState = this.lib.readState;
    const device = this.filterDevice();
    const many = cardNoun(what, 2);
    const view = this.view;
    const lead = library === undefined
      ? (readState === "unsupported" ? LIBRARY_UNSUPPORTED_TEXT : readState === "failed" ? (this.lib.store?.readError ?? "Could not read the library.") : `Reading the ${many}…`)
      : allPagesLead(libraryItems(library, what).length, what);
    const stale = library !== undefined && readState === "failed";
    return html`<div class="ap-page"><div class="ap-wrap">
      <div class="ap-head">
        <div class="ap-head-text">
          <h1>${cardsTitle(what)}</h1>
          <p class="ap-lead">${lead}</p>
        </div>
        <div class="ap-head-acts">
          ${this.renderSearch()}
          ${this.renderMore(library, device, view)}
          ${devices.length === 0 ? nothing : this.renderNew(device, devices)}
        </div>
      </div>
      ${this.renderTwoScreensCard(library)}
      ${this.newForm === undefined ? nothing : this.renderNewDialog(this.newForm, devices)}
      ${this.pageForm === undefined ? nothing : this.renderPageSheet(this.pageForm, devices)}
      ${this.copyForm === undefined ? nothing : this.renderCopy(this.copyForm)}
      ${this.shareForm === undefined ? nothing : renderSharePageDialog(this.shareForm, {
        onSaid: (said) => { if (this.shareForm !== undefined) this.shareForm = { ...this.shareForm, ...(said === undefined ? {} : { said }) }; },
        onClose: () => { this.shareForm = undefined; },
      })}
      ${stale ? html`<p class="ap-warn" role="status">Could not read the library again: ${this.lib.store?.readError ?? ""} It shows as last read.</p>` : nothing}
      ${library === undefined ? nothing : renderLibraryWaitOuts(this.hassNow, this.owners, library, what)}
      <div class="ap-surface ${view === "board" ? "on-board" : "on-cards"}" role="region" aria-label=${`Your ${many}`}>
        ${this.renderTools(library, devices, view)}
        ${this.selecting && view !== "board" ? this.renderBar(devices) : nothing}
        <div class="ap-body" id=${view === "cards" ? "pk-tabpanel" : nothing} role=${view === "cards" ? "tabpanel" : nothing}>
          ${library === undefined ? html`<p class="ap-empty">${lead}</p>`
            : view === "cards" ? html`${this.renderPicksNote()}${this.renderAll(library, devices)}`
            : device !== undefined ? this.renderFocus(library, deviceView(library, device, what, this.search), devices)
            : this.renderBoardAll(library, devices)}
        </div>
        <p class="ap-foot-line">${footText(what, device, this.selecting && (device === undefined || view === "cards"), view)}</p>
      </div>
    </div></div>`;
  }

  /** The one note after the update that gave each page a watch screen and
   * an iPhone screen, on the Pages tab of a home that has pages: a small line
   * under the head, until it is dismissed in this browser. */
  private renderTwoScreensCard(library: Library | undefined): TemplateResult | typeof nothing {
    if (this.kind !== "pages" || library === undefined || libraryItems(library, "pages").length === 0 || twoScreensCardDismissed()) return nothing;
    return html`<p class="ap-tip" role="note">
      ${uiIcon("info")}<span>${twoScreensCardText()}</span>
      <button type="button" class="ap-tip-x" title="Dismiss" aria-label="Dismiss"
        @click=${() => { dismissTwoScreensCard(); this.requestUpdate(); }}>Got it</button>
    </p>`;
  }

  /** Inside Home's "All devices": the board on every device, a box a
   * tick as on the tab, with "Saved" over it for a moment after a write. */
  private renderEmbedded(): TemplateResult {
    const library = this.lib.library;
    const devices = this.devices;
    const many = cardNoun(this.kind, 2);
    const readState = this.lib.readState;
    if (library === undefined) {
      const why = readState === "unsupported" ? LIBRARY_UNSUPPORTED_TEXT : readState === "failed" ? (this.lib.store?.readError ?? "Could not read the library.") : `Reading the ${many}…`;
      return html`<p class="ap-empty">${why}</p>`;
    }
    if (devices.length === 0) return html`<p class="ap-empty">No device can have ${many}.</p>`;
    const body = libraryItems(library, this.kind).length === 0
      ? html`<p class="ap-empty">No ${many} yet.</p>`
      : this.renderBoardAll(library, devices);
    return html`${this.saved ? html`<span class="bd-saved ap-embed-saved" role="status">${uiIcon("check")}<span>Saved</span></span>` : nothing}${renderLibraryWaitOuts(this.hassNow, this.owners, library, this.kind)}${body}`;
  }

  /** Cards: one card per item of the library, in its order. */
  private renderAll(library: Library, devices: readonly LinkDevice[]): TemplateResult {
    const empty = this.renderEmptyLibrary(library, devices);
    if (empty !== undefined) return empty;
    const shown = this.shownOf(library);
    if (shown.length === 0) return html`<p class="ap-empty">${this.emptyHere(devices)}</p>`;
    const waiting = this.waiting(library);
    return html`<div class="ap-grid ${this.comparingScreens() ? "differ" : ""}" role="list">${shown.map((entry) => this.renderCard(library, entry, devices, waiting))}</div>`;
  }

  /** An empty library's block: how a page works, with New page for whoever
   * may make one, and while a watch waits for its iPhone, that its pages
   * move here by themselves. Undefined while the library holds some. */
  private renderEmptyLibrary(library: Library, devices: readonly LinkDevice[]): TemplateResult | undefined {
    if (devices.length === 0 || libraryItems(library, this.kind).length > 0) return undefined;
    const may = this.mayMake;
    // Not an administrator, but a device is picked: a page made there is
    // theirs to make (`may_take_item`), as the head's New page says.
    const mine = may ? undefined : this.filterDevice();
    const waitingIds = this.waiting(library);
    const waiting = waitingIds.size > 0;
    // The teach card: a small watch playing how the screen's work is used,
    // with this tab's own words and New button inside it (`teach-loop.ts`).
    return html`<div class="ap-empty-lib">${renderTeachCard(this.kind === "pages" ? "pages" : "status-pages", {
      note: html`<p class="ap-empty-note">${emptyLibraryText(this.kind, may, mine?.name)}</p>
        ${waiting ? html`<p class="ap-empty-wait">${waitingLibraryText(cardNoun(this.kind, 2), anyNeedsUpdate(devices, waitingIds), waitingPhoneMoves(devices, waitingIds))}</p>` : nothing}`,
      actions: may ? html`<button type="button" class="ap-new-btn" ?disabled=${this.newForm?.busy === true} @click=${() => this.toggleNew()}>
        ${uiIcon("plus")}<span>New ${cardNoun(this.kind)}</span></button>`
        : mine !== undefined ? html`<button type="button" class="ap-new-btn" ?disabled=${this.picksBusy || this.lib.library === undefined} @click=${() => void this.newPage(mine)}>
        ${uiIcon("plus")}<span>New ${cardNoun(this.kind)}</span></button>` : nothing,
    })}</div>`;
  }

  /**
   * The one tool row, the Menus tab's (mock "Pages tab"): Cards or Board,
   * Compact or Large on the board, then on the cards All and every device as
   * a chip with its count, and the ones on no device in amber. Screens differ,
   * picked in the ··· menu, shows as a chip of its own while it is on, and
   * "Saved" for a moment after a box's write.
   */
  private renderTools(library: Library | undefined, devices: readonly LinkDevice[], view: ListView): TemplateResult {
    const many = cardNoun(this.kind, 2);
    const differ = this.kind === "pages" && this.screensFilter === "differ" && (this.filterDevice() === undefined || view === "cards");
    return html`<div class="ap-tools">
      ${renderViewSwitch(view, (v) => this.setView(v), many)}
      ${view === "board" ? renderDensitySwitch(boardDensity(), (d) => { setBoardDensity(d); this.requestUpdate(); }) : nothing}
      ${differ ? html`<button type="button" class="ap-chip ap-filter-chip on" data-filter="differ"
        title=${`Showing only the pages the watch and the ${generalCopy("iPhone", "phone")} arrange apart. Click to show every page.`}
        @click=${() => this.setScreensFilter("all")}><span class="ap-chip-name">${SCREENS_DIFFER_TEXT}</span>${uiIcon("close")}</button>` : nothing}
      ${this.saved ? html`<span class="bd-saved" role="status">${uiIcon("check")}<span>Saved</span></span>` : nothing}
      ${view === "cards" && library !== undefined && devices.length > 0 ? this.renderTabs(library, devices) : nothing}
    </div>`;
  }

  /** The search, at the head's right beside ··· and New page. */
  private renderSearch(): TemplateResult {
    return html`<label class="pk-search ap-search">
      ${uiIcon("search")}
      <input type="search" class="pk-search-input" .value=${this.search} placeholder="Search by name" aria-label=${`Search ${cardNoun(this.kind, 2)}`}
        @input=${(e: InputEvent) => this.setSearch((e.target as HTMLInputElement).value)} />
    </label>`;
  }

  /** All, or Screens differ (the pages arranged apart on the watch and the
   * iPhone, or with a tile off on one). */
  private setScreensFilter(filter: PagesScreensFilter): void {
    this.screensFilter = filter;
    this.pruneSelected();
  }

  /**
   * The ··· menu beside the search: Multi select on every device or on the
   * cards, and on the Pages tab which pages show, All or Screens differ.
   * None on a focused device's board, which has neither.
   */
  private renderMore(library: Library | undefined, device: LinkDevice | undefined, view: ListView): TemplateResult | typeof nothing {
    const everyDevice = device === undefined || view === "cards";
    if (!everyDevice) return nothing;
    const open = this.moreOpen;
    const on = this.selecting;
    const busy = this.bulkBusy !== undefined;
    const many = cardNoun(this.kind, 2);
    const close = () => { this.moreOpen = false; };
    const filter = (value: PagesScreensFilter, label: string, title: string) => html`<button type="button" class="ap-more-row" role="menuitemradio"
      aria-checked=${this.screensFilter === value ? "true" : "false"} data-filter=${value} title=${title}
      @click=${() => { close(); this.setScreensFilter(value); }}>
      <span class="ap-more-mark" aria-hidden="true">${this.screensFilter === value ? uiIcon("check") : nothing}</span><span>${label}</span></button>`;
    return html`<span class="ap-more-w">
      <button type="button" class="ap-more-btn ${open || on || this.screensFilter !== "all" ? "on" : ""}" aria-haspopup="menu" aria-expanded=${open ? "true" : "false"}
        title="More" aria-label="More"
        @click=${() => { this.moreOpen = !open; }}>${uiIcon("more")}</button>
      ${open ? html`<div class="ap-more-pop" role="menu" aria-label="More">
        <button type="button" class="ap-more-row" role="menuitemcheckbox" aria-checked=${on ? "true" : "false"}
          title=${on ? `Back to opening one ${cardNoun(this.kind)} at a time` : `Pick several ${many} to delete together`}
          ?disabled=${busy || library === undefined}
          @click=${() => { close(); if (on) this.endSelect(); else this.startSelect(); }}>
          <span class="ap-more-mark" aria-hidden="true">${on ? uiIcon("check") : uiIcon("checklist")}</span><span>Multi select</span></button>
        ${this.kind === "pages" ? html`<span class="ap-more-sep" aria-hidden="true"></span>
          <span class="ap-more-q">Show</span>
          ${filter("all", "All pages", "Every page")}
          ${filter("differ", SCREENS_DIFFER_TEXT, `The pages the watch and the ${generalCopy("iPhone", "phone")} arrange apart, or with a tile off on one`)}` : nothing}
      </div>` : nothing}
    </span>`;
  }

  /**
   * New page, at the head's right as New complication is on its tab, or
   * New status page on the Status pages tab. On a focused device it adds
   * the page there. On every device it asks for a name and makes the page
   * in the library, where no device has it until one is ticked, as New
   * menu does.
   */
  private renderNew(device: LinkDevice | undefined, _devices: readonly LinkDevice[]): TemplateResult {
    const label = `New ${cardNoun(this.kind)}`;
    if (device !== undefined) {
      return html`<div class="ap-new">
        <button type="button" class="ap-new-btn" title=${`Add ${aCard(this.kind)} on ${device.name}`}
          ?disabled=${this.picksBusy || this.lib.library === undefined} @click=${() => void this.newPage(device)}>
          ${uiIcon("plus")}<span>${label}</span></button>
      </div>`;
    }
    const may = this.mayMake;
    const open = this.newForm !== undefined || this.pageForm !== undefined;
    return html`<div class="ap-new">
      <button type="button" class="ap-new-btn ${open ? "on" : ""}" aria-expanded=${open ? "true" : "false"}
        ?disabled=${!may || this.newForm?.busy === true || this.pageForm?.busy === true}
        title=${may ? `Make ${aCard(this.kind)} no device has yet` : newCardAdminText(this.kind)}
        @click=${() => this.toggleNew()}>
        ${uiIcon("plus")}<span>${label}</span></button>
    </div>`;
  }

  /** New page's dialog: a name, and on a home with watches and iPhones the
   * kind of device to preview on. No device: a tick in the editor puts the
   * page on one. */
  private renderNewDialog(form: NewItemForm, devices: readonly LinkDevice[]): TemplateResult {
    // A page may be a map page, once the home's map has a floor with a room.
    const refusal = watchMapPageRefusal(this.homeMapDoc());
    return renderNewItemDialog(this.kind, form, previewKinds(devices), {
      onName: (name) => { this.newForm = { ...form, name }; },
      onPreview: (preview) => { this.newForm = { ...form, preview }; },
      onMapPage: (on) => { this.newForm = { ...form, mapPage: on }; },
      onMake: () => void this.makeCard(),
      onClose: () => { if (!form.busy) this.newForm = undefined; },
    }, this.kind === "pages" ? (refusal === undefined ? {} : { refusal }) : undefined);
  }

  /** The home's map (`home-map/store.ts`), for the Map page choice and the
   * map pages' pictures: read once the integration lists `home_map`;
   * undefined until then. */
  private homeMapDoc(): HomeMapDocument | null | undefined {
    return homeMapRead(this.hassNow, () => this.requestUpdate())?.doc;
  }

  /** What a tick row or a board row of one item is drawn from: its chips'
   * input, with its last note and an untick asking first. */
  private ticksInput(library: Library, entry: LibraryItem, devices: readonly LinkDevice[], waiting: ReadonlySet<string>): TicksInput {
    const store = this.lib.store;
    const key = itemKey(entry);
    const refusal = store?.noteFor(entry.kind, entry.id);
    const note: WatchPagesNote | undefined = refusal === undefined ? this.tickNotes.get(key) : { kind: "warn", text: refusal };
    const asked = this.untickAsk;
    const ask = asked !== undefined && asked.kind === entry.kind && sameId(asked.itemId, entry.id) ? asked : undefined;
    const admin = this.hassNow?.user?.is_admin;
    const skips = entry.kind === "pages" ? watchSkippedTileNames(entry.item as WatchPage) : [];
    return {
      library, kind: entry.kind, itemId: entry.id, devices, colorOf: this.colorOf, skips,
      ...(store === undefined ? {} : { pending: store.pending }),
      ...(note === undefined ? {} : { note: note.text, noteKind: note.kind }),
      ...(ask === undefined ? {} : {
        ask: { ownerId: ask.ownerId, text: ask.text, onRemove: () => void this.untickNow(ask), onCancel: () => { this.untickAsk = undefined; } },
      }),
      ...(admin === undefined ? {} : { admin }),
      locked: (ownerId) => {
        const on = hasItem(library, ownerId, entry.kind, entry.id);
        if (on && dirtyHere(ownerId, entry.kind)) return picksDirtyText(entry.kind, devices.find((d) => d.ownerId === ownerId)?.name ?? "This device");
        if (!on && waiting.has(ownerId)) {
          const device = devices.find((d) => d.ownerId === ownerId);
          return devicesWaitText(device?.appVersion, device?.phoneMoves);
        }
        return undefined;
      },
    };
  }

  /**
   * A card's devices, the Menus tab's (mock "Pages tab"): the dots of the
   * devices that have it and a word ("2 devices", the one device's name, or
   * "Not on a device"), then a chevron. Pressed, a small list on the card with
   * a box per device (`all-pages-devices.ts`): a tick puts the item on that
   * device, an untick takes it off. A page's watch rows count the tiles a
   * watch skips. An untick that asks first, or what the last tick said, keeps
   * the list open under it.
   */
  private renderCardDevices(library: Library, entry: LibraryItem, devices: readonly LinkDevice[], waiting: ReadonlySet<string>): TemplateResult {
    const key = itemKey(entry);
    const input = this.ticksInput(library, entry, devices, waiting);
    const open = !this.selecting && (this.devicesOpen === key || input.ask !== undefined);
    const word = menuDevicesWord(entry.owners, devices);
    return html`<div class="ap-on-w">
      <button type="button" class="ap-on ${open ? "open" : ""}" aria-expanded=${open ? "true" : "false"}
        title=${`Which devices ${entry.kind === "status_pages" ? "have" : "show"} ${entry.name}`} tabindex=${this.selecting ? "-1" : "0"}
        @click=${(e: Event) => {
          // In Multi select the click goes on to the card, which picks it.
          if (this.selecting) return;
          e.stopPropagation();
          this.devicesOpen = open ? undefined : key;
          if (open) this.untickAsk = undefined;
        }}>
        ${renderDeviceDots(entry.owners, this.colorOf)}
        <span class="ap-on-t ${entry.owners.length === 0 ? "none" : ""}">${word}</span>
        ${input.note === undefined ? nothing : html`<span class="ap-on-note ${input.noteKind ?? "warn"}" title=${input.note}>${uiIcon("info")}</span>`}
      </button>
      <span class="ap-go" aria-hidden="true">${uiIcon("right")}</span>
      ${open ? html`<div class="ap-pop" @click=${(e: Event) => e.stopPropagation()}>
        ${renderPageDevicesList({
          kind: entry.kind === "status_pages" ? "status_pages" : "pages",
          rows: tickChips(input),
          ...(input.ask === undefined ? {} : { ask: input.ask }),
          ...(input.note === undefined ? {} : { note: input.note }),
          ...(input.noteKind === undefined ? {} : { noteKind: input.noteKind }),
          onPick: (ownerId, on) => void this.tick(entry, ownerId, on),
        })}
      </div>` : nothing}
    </div>`;
  }

  /**
   * A card (mock "Pages tab"): the page's picture on its dotted ground, with
   * a small tag about its two screens and the screen icons on it, then the
   * name and the tile count on one line, then the devices as dots and a
   * chevron. The whole card opens the editor. Make a copy and Delete sit on
   * the picture, out on hover. A page on no device is dashed. In Multi select
   * a click picks the card, and its box sits before the name.
   */
  private renderCard(library: Library, entry: LibraryItem, devices: readonly LinkDevice[], waiting: ReadonlySet<string>): TemplateResult {
    const selecting = this.selecting;
    const key = itemKey(entry);
    const picked = selecting && this.selected.has(key);
    // On a device's tab the picture is that device's.
    const opensOn = this.filterDevice() ?? openDevice(entry, devices);
    const title = this.openTitle(entry);
    const asking = !selecting && this.itemAsk === key;
    const none = entry.owners.length === 0;
    const tag = this.screensLineOf(entry, devices);
    const over = this.devicesOpen === key || (this.untickAsk !== undefined && sameId(this.untickAsk.itemId, entry.id) && this.untickAsk.kind === entry.kind);
    return html`<div class="ap-card ${none ? "none" : ""} ${selecting ? "picking" : ""} ${picked ? "picked" : ""} ${asking ? "asking" : ""} ${over ? "over" : ""}"
      role="listitem" data-card=${key} title=${title} @click=${(e: MouseEvent) => this.cardClick(e, entry)}>
      <div class="ap-well">
        <div class="ap-thumb" aria-hidden="true">
          ${entry.kind === "status_pages" ? this.renderStatusThumb(entry) : this.renderCardPictures(library, entry, opensOn, devices)}
        </div>
        ${tag === undefined ? nothing : html`<span class="ap-tag ap-screens">${tag}</span>`}
        ${entry.kind === "status_pages" ? nothing : this.renderCardScreenIcons(entry, devices)}
        ${selecting ? nothing : html`<span class="ap-well-acts">
          ${entry.kind !== "pages" ? nothing : this.renderCopyButton(entry)}
          ${this.renderItemDelete(entry, "ap-del")}
        </span>`}
      </div>
      <div class="ap-meta">
        <div class="ap-name-row">
          ${selecting ? html`<input type="checkbox" class="pk-card-pick" .checked=${live(picked)} ?disabled=${this.bulkBusy !== undefined}
            aria-label=${title}
            @click=${(e: MouseEvent) => {
              e.stopPropagation();
              this.pick(entry, e.shiftKey);
            }} />` : nothing}
          <button type="button" class="ap-open" title=${title} tabindex=${selecting ? "-1" : "0"}>
            <b class="ap-name">${entry.name}</b>
            <small class="ap-detail">${cardDetail(entry)}</small>
          </button>
        </div>
        ${this.renderCardDevices(library, entry, devices, waiting)}
      </div>
      ${asking ? html`<div class="ap-ask-w" @click=${(e: Event) => e.stopPropagation()}>${this.renderItemAsk(entry, devices)}</div>` : nothing}
    </div>`;
  }

  /** The one line a page wears about its two screens (`pageScreensLine`),
   * or undefined; never for a status page. */
  private screensLineOf(entry: LibraryItem, devices: readonly LinkDevice[]): string | undefined {
    return entry.kind === "pages" ? pageScreensLine(entry.item as WatchPage, entry.owners, devices) : undefined;
  }

  /** A card's Make a copy, beside its Delete. */
  private renderCopyButton(entry: LibraryItem): TemplateResult {
    return html`<button type="button" class="ap-del ap-copy" title=${entry.owners.length < 2 ? COPY_NEEDS_TWO_TEXT : `Make a copy of ${entry.name} for some devices`} aria-label=${`Make a copy of ${entry.name}`}
      ?disabled=${entry.owners.length < 2}
      @click=${(e: Event) => { e.stopPropagation(); this.openCopy(entry); }}>${uiIcon("duplicate")}</button>`;
  }

  /** What a card's or a row's name says it opens: Pick in Multi select,
   * else the item in the one editor. */
  private openTitle(entry: LibraryItem): string {
    if (this.selecting) {
      const picked = this.selected.has(itemKey(entry));
      return `${picked ? "Let" : "Pick"} ${entry.name}${picked ? " go" : ""}`;
    }
    return libraryEditTitle(entry.name);
  }

  // ── the board ──────────────────────────────────────────────────────────

  /** The board's columns: every device, with how many of the kind it has,
   * and a badge on a watch that cannot take any yet. */
  private boardColumns(library: Library, devices: readonly LinkDevice[]): BoardColumn[] {
    const waiting = this.waiting(library);
    return devices.map((device) => ({
      device, color: this.colorOf(device.ownerId), count: countFor(library, device.ownerId, this.kind),
      ...(waiting.has(device.ownerId) ? { blocked: boardColumnBlock(device.appVersion, devicesWaitText(device.appVersion, device.phoneMoves)) } : {}),
    }));
  }

  /** The board on every device: a row per item, in the library's order. */
  private renderBoardAll(library: Library, devices: readonly LinkDevice[]): TemplateResult {
    const empty = this.renderEmptyLibrary(library, devices);
    if (empty !== undefined) return empty;
    if (devices.length === 0) return html`<p class="ap-empty">${emptyText(devices, this.search, this.kind)}</p>`;
    const waiting = this.waiting(library);
    const shown = this.shownOf(library);
    return this.renderBoardOf(library, devices, [{
      key: "all", rows: shown.map((entry) => this.boardRow(library, entry, devices, waiting)),
      empty: this.emptyHere(devices),
    }]);
  }

  private renderBoardOf(library: Library, devices: readonly LinkDevice[], sections: BoardSection[], focus?: string): TemplateResult {
    const one = cardNoun(this.kind);
    const many = cardNoun(this.kind, 2);
    return renderBoard({
      label: `${cardsTitle(this.kind)} on each device`,
      thing: one.charAt(0).toUpperCase() + one.slice(1),
      columns: this.boardColumns(library, devices),
      ...(focus === undefined ? {} : { focus }),
      onFocus: (ownerId) => this.setFocus(ownerId),
      wide: this.roomy.wide,
      ordered: true,
      focusTitle: (d) => `See ${d.name}'s ${many} in its order, and drag to change it`,
      sections,
      ...(this.embedded ? {} : {
        legend: {
          tick: "On that device", focus: "See a device's order and drag it", saves: "Saves at once, with Undo",
          ...(this.kind === "pages" ? { eye: "Hidden there, keeps its place" } : {}),
        },
      }),
      // Multi select's bar stays with the heads while a long board scrolls.
      ...(this.selecting && focus === undefined ? { pinned: this.renderBar(devices) } : {}),
    });
  }

  /**
   * One item's row: its picture, name and facts, then a box per device
   * (`tickChips`), each with what is special there: the tiles a watch
   * skips, "shows nothing" when a watch skips every tile, and on a device
   * on the free plan which page is its one page. On the focused device a
   * picked row also drags and has Hide here.
   */
  private boardRow(library: Library, entry: LibraryItem, devices: readonly LinkDevice[], waiting: ReadonlySet<string>,
    focus?: { device: LinkDevice; pick?: LibraryPick; drag?: BoardDrag; order?: { at: number; ids: readonly string[] } }): BoardRow {
    const input = this.ticksInput(library, entry, devices, waiting);
    const chips = tickChips(input);
    const page = entry.kind === "pages" ? (entry.item as WatchPage) : undefined;
    const tiles = page === undefined ? 0 : watchPageTiles(page).length;
    const skipsAll = page !== undefined && tiles > 0 && (input.skips?.length ?? 0) >= tiles;
    const cells = chips.map((chip): BoardCell => {
      // A watch that cannot take a page yet: a dash, not a box that reads as
      // unticked. Its head says why.
      if (!chip.on && !chip.busy && waiting.has(chip.ownerId)) return { dashTitle: chip.title };
      const cell: BoardCell = { chip: { ...chip, title: boardBoxTitle(chip) }, onPick: (on) => void this.tick(entry, chip.ownerId, on) };
      if (focus?.order !== undefined && chip.on && sameId(chip.ownerId, focus.device.ownerId)) cell.order = focus.order.at + 1;
      if (chip.on && chip.device === "watch" && skipsAll) {
        cell.note = "shows nothing";
        cell.noteWarn = true;
        cell.noteTitle = `Every tile on ${entry.name} is ${generalCopy("iPhone", "phone")} only, so ${chip.name} shows an empty page.`;
      } else if (chip.skips !== undefined) {
        cell.note = chip.skips.text;
        cell.noteTitle = chip.skips.title;
      }
      if (focus?.pick !== undefined && sameId(chip.ownerId, focus.device.ownerId) && entry.kind === "pages") {
        const at = rowKey(focus.device.ownerId, entry.id);
        const hidden = this.hiddenAsked.get(at) ?? focus.pick.hidden;
        cell.eye = {
          hidden, busy: this.picksBusy,
          title: hidden ? `Show ${entry.name} on ${focus.device.name} again` : `Hide here: keep ${entry.name} on ${focus.device.name} without showing it`,
          onToggle: () => void this.changePicks(focus.device, { id: entry.id, hidden: !hidden }),
        };
      }
      return cell;
    });
    const selecting = this.selecting && focus === undefined;
    const key = itemKey(entry);
    const line = this.screensLineOf(entry, devices);
    const row: BoardRow = {
      key, name: entry.name, detail: line === undefined ? cardDetail(entry) : `${cardDetail(entry)} · ${line}`,
      picture: this.rowPictures(entry, devices, focus?.pick !== undefined ? focus.device : undefined),
      openTitle: focus?.pick !== undefined ? `${libraryEditTitle(entry.name)}. Alt+Up or Alt+Down moves it.` : this.openTitle(entry),
      onOpen: (e) => {
        if (focus?.pick !== undefined && !e.metaKey && !e.ctrlKey) {
          this.open(entry);
          return;
        }
        this.cardClick(e, entry);
      },
      cells,
      ...(focus !== undefined && focus.pick === undefined ? { dim: true } : {}),
      ...(focus?.drag === undefined ? {} : { drag: focus.drag }),
      ...(input.ask === undefined ? {} : { ask: input.ask }),
      ...(input.note === undefined ? {} : { note: { text: input.note, kind: input.noteKind ?? "warn" } }),
      peek: () => ({
        picture: entry.kind === "status_pages" ? this.renderStatusThumb(entry) : this.renderThumbs(library, entry, openDevice(entry, devices), devices),
        where: peekWhereText(entry, devices, focus?.order === undefined ? undefined : { device: focus.device, at: focus.order.at }),
      }),
    };
    if (selecting) {
      row.select = { picked: this.selected.has(key), disabled: this.bulkBusy !== undefined, label: this.openTitle(entry), onPick: (e) => this.pick(entry, e.shiftKey) };
    } else {
      row.actions = this.renderItemDelete(entry, "bd-act danger");
      row.more = this.rowMore(entry, focus);
      if (this.itemAsk === key) row.under = this.renderItemAsk(entry, devices, focus?.device);
    }
    return row;
  }

  /** A row's "...": open it, then on a focused device's row the long moves a
   * drag makes hard, and on every device a way into Multi select. */
  private rowMore(entry: LibraryItem, focus?: { device: LinkDevice; order?: { at: number; ids: readonly string[] } }): BoardMenuItem[] {
    const items: BoardMenuItem[] = [{ label: "Open", onPick: () => this.open(entry) }];
    if (entry.kind === "pages") {
      items.push({
        label: "Make a copy…", disabled: entry.owners.length < 2,
        title: entry.owners.length < 2 ? COPY_NEEDS_TWO_TEXT : `Make a copy of ${entry.name} for some of its devices`,
        onPick: () => this.openCopy(entry, focus === undefined ? [] : [focus.device.ownerId]),
      });
      items.push({ label: "Share page…", title: `${entry.name} as text, to send to someone else`, onPick: () => this.openShare(entry) });
    }
    const order = focus?.order;
    if (focus !== undefined && order !== undefined) {
      // No ids while a search narrows the list or a move is out: no moves.
      const top = order.ids[0];
      const move = (before: string | null) => void this.changePicks(focus.device, { id: entry.id, before }, [...order.ids]);
      if (order.at > 0 && top !== undefined) items.push({ label: "Move to top", onPick: () => move(top) });
      if (order.at < order.ids.length - 1) items.push({ label: "Move to bottom", onPick: () => move(null) });
    } else if (focus === undefined) {
      items.push({ label: "Pick several", title: `Pick several ${cardNoun(this.kind, 2)} to delete together`, onPick: () => this.pick(entry, false) });
    }
    return items;
  }

  /** A row's small pictures: a page as the watch arranges it and as the
   * iPhone does, side by side, for each kind of device the home has; a
   * status page as the watch draws it. A focused device's own picture is
   * drawn for it (its look). */
  private rowPictures(entry: LibraryItem, devices: readonly LinkDevice[], focused: LinkDevice | undefined): TemplateResult {
    if (entry.kind === "status_pages") return this.rowPicture(entry, focused);
    const kinds = previewKinds(devices);
    const shown = kinds.length === 0 ? (["watch"] as const) : kinds;
    const holder = (kind: LinkDevice["kind"]) => (focused?.kind === kind ? focused : devices.find((d) => d.kind === kind && entry.owners.some((o) => sameId(o, d.ownerId))));
    return html`<span class="ap-pics">${shown.map((kind) => this.rowPicture(entry, holder(kind), kind))}</span>`;
  }

  /** A row's small picture: the page as a watch draws it, or as an iPhone
   * does (`kind`, else the device's). Compact draws them all one small
   * size. */
  private rowPicture(entry: LibraryItem, device: LinkDevice | undefined, screenKind?: LinkDevice["kind"]): TemplateResult {
    const compact = boardDensity() === "compact";
    if (entry.kind === "status_pages") {
      return renderStatusRowPicture({ page: entry.item, hass: this.hassNow, width: compact ? COMPACT_PICTURE_PX : this.roomy.size(BOARD_PICTURE_W), tick: this.iconsTick, ...(this.icons === undefined ? {} : { icons: this.icons }) });
    }
    const appVersion = this.appVersionOf(device);
    const iphone = (screenKind ?? device?.kind) === "iphone";
    // An iPhone is narrower for the same height, so a row keeps one height.
    const width = compact
      ? (iphone ? Math.round((COMPACT_PICTURE_PX * BOARD_PHONE_PICTURE_W) / BOARD_PICTURE_W) : COMPACT_PICTURE_PX)
      : this.roomy.size(iphone ? BOARD_PHONE_PICTURE_W : BOARD_PICTURE_W);
    return renderPageRowPicture({
      page: entry.item as WatchPage, width, tick: this.iconsTick, iphone,
      ...(this.hassNow === undefined ? {} : { states: this.hassNow.states }),
      ...(this.icons === undefined ? {} : { icons: this.icons }),
      ...(appVersion === undefined ? {} : { appVersion }),
      photo: this.photoUrl,
      photoSize: this.photoSize,
      photoGlow: this.photoGlow,
      photoOn: this.photoOn,
      photoOnMask: this.photoOnMask,
      photoTick: this.photoTick,
      ...(iphone ? { homeMap: this.homeMapDoc() } : {}),
    });
  }

  /** The app version a device reported, which decides whether a picture of
   * its page draws One Look; undefined for none or a page on no device. */
  private appVersionOf(device: LinkDevice | undefined): string | null | undefined {
    return device === undefined ? undefined : gateVersion(this.owners.find((o) => sameId(o.owner_watch_id, device.ownerId)));
  }

  /**
   * A focused device (mock screen 4): its own screens one click away, then
   * the board with its picks first, in its own order, each with a drag
   * handle and, for a page, Hide here in its column; then the rest of the
   * library, dimmed, where its box adds one. Dragging is off while a search
   * narrows the list.
   */
  private renderFocus(library: Library, view: DeviceView, devices: readonly LinkDevice[]): TemplateResult {
    const { device } = view;
    const asked = this.orderAsked;
    const order = asked !== undefined && asked.ownerId === device.ownerId && asked.kind === this.kind ? asked.ids : undefined;
    const picks = inOrder(view.picks, order);
    const ids = picks.map((p) => p.id);
    const total = countFor(library, device.ownerId, this.kind);
    const drag = this.search.trim() === "" && !this.picksBusy;
    const waiting = this.waiting(library);
    const many = cardNoun(this.kind, 2);
    const rows = picks.map((pick, i) => this.boardRow(library, pick.entry, devices, waiting, { device, pick, drag: this.rowDrag(pick, i, ids, device, drag), order: { at: i, ids: drag ? ids : [] } }));
    const rest = view.rest.map((entry) => this.boardRow(library, entry, devices, waiting, { device }));
    return html`${this.renderFocusHead(device, total)}
      ${this.renderPicksNote()}
      ${this.renderBoardOf(library, devices, [
        {
          key: "on", title: onDeviceTitle(device), count: total, hint: orderHint(device), rows,
          empty: waiting.has(device.ownerId) && this.search.trim() === ""
            ? waitingEmptyText(many, device.name, device.appVersion, device.phoneMoves)
            // A focused device's New page works for anyone who manages it.
            : noPicksText(device, this.kind, this.search, view.rest.length),
        },
        // A home with nothing in it has no rest to list.
        ...(showsRest(total, view.rest.length, this.search) ? [{
          key: "rest", title: restTitle(device), count: view.rest.length, hint: restHint(device), rows: rest,
          empty: this.search.trim() === "" ? `Every ${cardNoun(this.kind)} in your home is on ${device.name}.` : `No other ${cardNoun(this.kind)} has that name.`,
        }] : []),
      ], device.ownerId)}
      <p class="lt-line bd-foot-line">${total} ${total === 1 ? cardNoun(this.kind) : many} on ${device.name}.</p>`;
  }

  /** What the last New page or change on a device said. */
  private renderPicksNote(): TemplateResult | typeof nothing {
    return this.picksNote === undefined ? nothing : html`<p class="lt-line ${this.picksNote.kind}" role="status">${this.picksNote.text}</p>`;
  }

  /** The focused device's banner: which device comes first, its order, its
   * own screens, and the way back to every device. */
  private renderFocusHead(device: LinkDevice, total: number): TemplateResult {
    const word = deviceWord(device.kind, device.platform);
    const noun = cardNoun(this.kind, total);
    return renderFocusBanner({
      device, color: this.colorOf(device.ownerId),
      text: `${total} ${noun}, in the order the ${word} ${this.kind === "pages" ? "shows" : "keeps"} them`,
      ...(this.onOpenScreen === undefined ? {} : { onOwn: (screen: DeviceOwnScreen) => this.onOpenScreen?.(device.ownerId, device.kind, screen) }),
      onAll: () => this.setFocus(undefined),
    });
  }

  /** A focused device's row moves: drag it onto another, or Alt+Up and
   * Alt+Down from the keyboard. */
  private rowDrag(pick: LibraryPick, index: number, ids: readonly string[], device: LinkDevice, on: boolean): BoardDrag {
    const over = this.overId !== undefined && sameId(this.overId, pick.id) && this.dragId !== undefined && !sameId(this.dragId, pick.id);
    const move = (before: string | null | undefined) => {
      if (before === undefined) return;
      void this.changePicks(device, { id: pick.id, before }, [...ids]);
    };
    return {
      on,
      dragging: this.dragId !== undefined && sameId(this.dragId, pick.id),
      over,
      below: over && ids.findIndex((id) => sameId(id, this.dragId!)) < index,
      onStart: (e) => {
        if (!on) return;
        this.dragId = pick.id;
        e.dataTransfer?.setData("text/plain", pick.id);
        if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
      },
      onOver: (e) => {
        if (this.dragId === undefined) return;
        e.preventDefault();
        if (this.overId !== pick.id) this.overId = pick.id;
      },
      onDrop: (e) => {
        e.preventDefault();
        const dragged = this.dragId;
        this.dragId = undefined;
        this.overId = undefined;
        // The dragged row moves, not the one it lands on.
        const change = dragged === undefined ? undefined : dropChange(ids, dragged, pick.id);
        if (change !== undefined) void this.changePicks(device, change, [...ids]);
      },
      onEnd: () => { this.dragId = undefined; this.overId = undefined; },
      onKey: (e) => {
        if (!e.altKey || !on || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
        e.preventDefault();
        if (e.key === "ArrowUp") move(index > 0 ? ids[index - 1]! : undefined);
        else move(index < ids.length - 1 ? (ids[index + 2] ?? null) : undefined);
      },
    };
  }

  /**
   * The bar under the head while Multi select is on, the Complications
   * list's: how many are picked (or what is running), All shown or None,
   * what the last delete did, then Delete and Done. Delete asks in the bar
   * itself.
   */
  private renderBar(devices: readonly LinkDevice[]): TemplateResult {
    const shown = this.shownNow();
    const picked = shown.filter((e) => this.selected.has(itemKey(e)));
    const n = picked.length;
    const busy = this.bulkBusy !== undefined;
    const none = n === 0;
    const allShown = shown.length > 0 && shown.every((e) => this.selected.has(itemKey(e)));
    const note = busy ? undefined : this.bulkNote;
    const one = cardNoun(this.kind);
    const many = cardNoun(this.kind, 2);
    return html`<div class="pk-bar" role="group" aria-label=${`Act on the picked ${many}`}>
      <span class="pk-bar-count" role="status">${this.bulkBusy ?? (none ? `Pick ${aCard(this.kind)} to start.` : `${n} picked`)}</span>
      <button type="button" class="ghost small" ?disabled=${busy || shown.length === 0}
        title=${allShown ? `Let the ${many} on screen go` : `Pick every ${one} the search has left`}
        @click=${() => this.selectShown(!allShown)}>${allShown ? "None" : "All shown"}</button>
      ${note === undefined ? nothing : html`<span class="pk-bar-said ${note.kind}">${note.text}</span>`}
      <span class="pk-bar-gap" aria-hidden="true"></span>
      ${this.asking && !none
        ? this.renderDeleteAsk(picked, devices)
        : html`<button type="button" class="ghost danger small" ?disabled=${busy || none}
            title=${`Delete these ${many} from every device they are on`}
            @click=${() => this.toggleAsk()}>${uiIcon("delete")}<span>Delete…</span></button>`}
      <button type="button" class="primary small pk-bar-done" ?disabled=${busy}
        title=${`Stop picking and go back to opening one ${one} at a time`}
        @click=${() => this.endSelect()}>${uiIcon("check")}<span>Done</span></button>
    </div>`;
  }

  /** The delete question, in the bar where Delete was: how many, from the
   * library and which devices. */
  private renderDeleteAsk(picked: readonly LibraryItem[], devices: readonly LinkDevice[]): TemplateResult {
    const plan = deletePlan(picked, devices, dirtyHere);
    const ask = deleteAskText(plan, devices);
    return html`<span class="pk-bar-ask" id="ap-del-ask"><b>${ask.title}</b> ${ask.body}</span>
      <button type="button" class="ghost danger small" aria-describedby="ap-del-ask" ?disabled=${plan.items.length === 0}
        @click=${() => this.runDelete()}>Really delete</button>
      <button type="button" class="ghost small pk-bar-cancel" @click=${() => { this.asking = false; }}>Cancel</button>`;
  }

  /**
   * The page alone, with a plain outline: no watch case, no iPhone, no
   * clock and no page dots, since the same page is on a watch and on an
   * iPhone. One screen width for every card. Only as tall as its tiles
   * (`pageCrop`), and cut with a fade past `PIC_MAX_H`. The tiles that open
   * a page are named from the pages of the device it opens on.
   */
  private renderThumb(library: Library, entry: LibraryItem, on: LinkDevice | undefined, width = PIC_W): TemplateResult {
    // The watch's own arrangement: its places, and no tile it has off.
    const page = watchScreenPage(entry.item as WatchPage, "watch");
    const listed = on === undefined ? [] : watchPagesOf(pagesDocumentFor(library, on.ownerId));
    const pages = listed.length === 0 ? [page] : listed;
    const states = this.hassNow?.states;
    const icons = this.icons;
    const scale = width / PIC_SCREEN.width;
    const tall = this.thumbHeight(page, width);
    const cut = tall > PIC_MAX_H;
    const crop = pageCrop(page, states, icons);
    const px = (n: number) => `${Math.round(n * 100) / 100}px`;
    // A watch picture: drawn in the look of the watch it opens on, if any.
    const appVersion = on?.kind === "watch" ? this.appVersionOf(on) : undefined;
    return html`<span class="ap-pic ${cut ? "cut" : ""}" style=${`width:${px(width)};height:${px(Math.min(tall, PIC_MAX_H))}`}>
      <span class="ap-pic-in" style=${`transform:translateY(${px(-crop.top * scale)})`}>${renderWatchPagePreview({
        page, pages, screen: PIC_SCREEN, scale,
        ...(states === undefined ? {} : { states }), ...(icons === undefined ? {} : { icons }),
        ...(appVersion === undefined ? {} : { appVersion }),
        // The tiles' icon photos, as the iPhone's picture draws them.
        photo: this.photoUrl, photoSize: this.photoSize, photoGlow: this.photoGlow, photoOn: this.photoOn, photoOnMask: this.photoOnMask,
      })}</span>
    </span>`;
  }

  /** How tall a card's watch picture of `page` is at `width`, before the
   * cut at `PIC_MAX_H`. */
  private thumbHeight(page: WatchPage, width: number): number {
    return pageCrop(page, this.hassNow?.states, this.icons).height * (width / PIC_SCREEN.width);
  }

  /** Whether the list is comparing the two screens: Screens differ is on. */
  private comparingScreens(): boolean {
    return this.kind === "pages" && this.screensFilter === "differ";
  }

  /** A page's card draws both screens at once: Screens differ is on and two
   * kinds of device can show it. */
  private cardDrawsBoth(kinds: readonly WatchScreen[]): boolean {
    return kinds.length === 2 && this.comparingScreens();
  }

  /** How tall the watch's picture of a page is at a card's `width`. */
  private cardWatchHeight(entry: LibraryItem, width: number): number {
    return Math.min(this.thumbHeight(watchScreenPage(entry.item as WatchPage, "watch"), width), PIC_MAX_H);
  }

  /**
   * A page's card picture: one screen, the first the page shows on or the one
   * picked with the card's icons (`renderCardScreenIcons`). Under Screens
   * differ, which is for comparing, the watch's and the iPhone's side by side.
   */
  private renderCardPictures(library: Library, entry: LibraryItem, on: LinkDevice | undefined, devices: readonly LinkDevice[]): TemplateResult {
    const kinds = cardScreens(entry.owners, devices);
    if (this.cardDrawsBoth(kinds)) return this.renderThumbs(library, entry, on, devices, true);
    if (cardShownScreen(kinds, this.cardPick(entry)) === "watch") {
      return this.renderThumb(library, entry, on?.kind === "watch" ? on : undefined);
    }
    const height = kinds.includes("watch") ? this.cardWatchHeight(entry, PIC_W) : CARD_PHONE_ALONE_H;
    return html`<span class="ap-pic ap-pic-phone">${this.renderPhoneThumb(entry, devices, CARD_PHONE_ALONE_W, height)}</span>`;
  }

  /** The screen a card asks for: the one picked on it, else the kind of
   * device whose tab is on. */
  private cardPick(entry: LibraryItem): WatchScreen | undefined {
    return this.cardPicks.get(itemKey(entry)) ?? this.filterDevice()?.kind;
  }

  /**
   * The icons in the corner of a page's card picture, in a home with both
   * kinds of device: a button per screen on a page both can show, a click on
   * which draws that screen; one plain icon on a page only one kind shows.
   * None while the card draws both.
   */
  private renderCardScreenIcons(entry: LibraryItem, devices: readonly LinkDevice[]): TemplateResult | typeof nothing {
    const kinds = cardScreens(entry.owners, devices);
    if (previewKinds(devices).length < 2 || this.cardDrawsBoth(kinds)) return nothing;
    const key = itemKey(entry);
    const shown = cardShownScreen(kinds, this.cardPick(entry));
    const icon = (kind: WatchScreen) => uiIcon(kind === "watch" ? "watch" : "phone");
    const word = (kind: WatchScreen) => (kind === "watch" ? "watch" : generalCopy("iPhone", "phone"));
    if (kinds.length < 2) {
      const a = shown === "watch" ? "a" : generalCopy("an", "a");
      return html`<span class="ap-screen-icons"><span class="ap-screen-icon on ${shown}" data-card-screen=${shown} title=${`On ${a} ${word(shown)} only`}>${icon(shown)}</span></span>`;
    }
    return html`<span class="ap-screen-icons" role="group" aria-label="Show this page on">${kinds.map((kind) => html`<button type="button"
      class="ap-screen-icon ${kind} ${kind === shown ? "on" : ""}" data-card-screen=${kind} aria-pressed=${kind === shown ? "true" : "false"}
      title=${`Show it on the ${word(kind)}`} aria-label=${`Show it on the ${word(kind)}`}
      @click=${(e: Event) => { e.stopPropagation(); this.cardPicks = new Map(this.cardPicks).set(key, kind); }}>${icon(kind)}</button>`)}</span>`;
  }

  /** The iPhone's arrangement of a page, as a device that shows it draws it. */
  private renderPhoneThumb(entry: LibraryItem, devices: readonly LinkDevice[], width: number, maxHeight: number): TemplateResult {
    const phone = devices.find((d) => d.kind === "iphone" && entry.owners.some((o) => sameId(o, d.ownerId)));
    const appVersion = this.appVersionOf(phone);
    return renderPageRowPicture({
      page: entry.item as WatchPage, width, maxHeight: Math.max(1, Math.round(maxHeight)), tick: this.iconsTick, iphone: true,
      ...(this.hassNow === undefined ? {} : { states: this.hassNow.states }),
      ...(this.icons === undefined ? {} : { icons: this.icons }),
      ...(appVersion === undefined ? {} : { appVersion }),
      photo: this.photoUrl, photoSize: this.photoSize, photoGlow: this.photoGlow, photoOn: this.photoOn, photoOnMask: this.photoOnMask, photoTick: this.photoTick,
      homeMap: this.homeMapDoc(),
    });
  }

  /**
   * A page's two pictures, the watch's arrangement and the iPhone's, side by
   * side and one height, for a row's peek and a card under Screens differ
   * (`large`). A home of watches alone, or of iPhones alone, shows that one.
   */
  private renderThumbs(library: Library, entry: LibraryItem, on: LinkDevice | undefined, devices: readonly LinkDevice[], large = false): TemplateResult {
    const kinds = previewKinds(devices);
    if (!kinds.includes("iphone")) return this.renderThumb(library, entry, on);
    const both = kinds.includes("watch");
    const watchW = large ? CARD_DIFFER_WATCH_W : CARD_WATCH_W;
    const phoneW = !both ? CARD_PHONE_ALONE_W : large ? CARD_DIFFER_PHONE_W : CARD_PHONE_W;
    const height = both ? this.cardWatchHeight(entry, watchW) : CARD_PHONE_ALONE_H;
    return html`<span class="ap-pics ap-card-pics ${large ? "large" : ""}">
      ${both ? this.renderThumb(library, entry, on?.kind === "watch" ? on : undefined, watchW) : nothing}
      <span class="ap-pic ap-pic-phone">${this.renderPhoneThumb(entry, devices, phoneW, height)}</span>
    </span>`;
  }

  /**
   * A status page alone, as the watch draws it from the states now
   * (`renderStatusPagePicture`), with the same plain outline as a page: one
   * screen tall, cut with a fade when its rows go on past it.
   */
  private renderStatusThumb(entry: LibraryItem): TemplateResult {
    const hass = this.hassNow;
    const scale = PIC_W / PIC_SCREEN.width;
    const px = (n: number) => `${Math.round(n * 100) / 100}px`;
    const rows = Array.isArray(entry.item.rows) ? entry.item.rows.length : 0;
    // About as many rows as one screen holds before the fade is needed.
    const cut = rows > 5;
    return html`<span class="ap-pic ap-pic-status ${cut ? "cut" : ""}" style=${`width:${px(PIC_W)};height:${px(Math.min(PIC_SCREEN.height * scale, PIC_MAX_H))}`}>
      <span class="ap-pic-in">${hass === undefined ? nothing : renderStatusPagePicture({
        page: entry.item, hass, icons: this.icons ?? NO_PICTURE_ICONS, screen: PIC_SCREEN, scale,
      })}</span>
    </span>`;
  }

  /** The look the list tabs share (`list-tab-styles.ts`), a device tab's
   * rows (`library-list-styles.ts`), the ticks and the row pictures, the
   * Menus tab's device dots and list (`menu-device-pick.ts`), then this
   * tab's own: the head, the tool row, the cards, New page, the ··· menu,
   * Multi select's bar, and a page's picture. */
  static override styles = [watchPagePreviewStyles, watchFrameStyles, statusPagesViewStyles, listTabStyles, libraryListStyles,
    libraryTicksStyles, rowPictureStyles, newItemDialogStyles, newPageSheetStyles, sharePageDialogStyles, copyDialogStyles, boardStyles, boardStackStyles, deviceTabsStyles, teachStyles,
    menuDevicesStyles, pageDevicesStyles, css`
    .ap-embed-saved { position: absolute; right: 0; top: -26px; }
    /* A page's two pictures, the watch's and the iPhone's, side by side. */
    .ap-pics { display: inline-flex; align-items: flex-start; gap: 4px; }
    .ap-card-pics { gap: 8px; }
    .ap-pic.ap-pic-phone { box-shadow: none; border-radius: 0; }
    /* Screens differ: cards wide enough for both pictures at a size to read,
       and on a screen narrower than that, one under the other. */
    .ap-grid.differ { grid-template-columns: repeat(auto-fill, minmax(min(336px, 100%), 1fr)); }
    .ap-card-pics.large { flex-wrap: wrap; justify-content: center; max-width: 100%; }
    /* The icons in the corner of a card's picture: which screen it draws. */
    .ap-screen-icons {
      position: absolute; top: 10px; right: 10px; z-index: 2; display: inline-flex; gap: 2px; padding: 2px; border-radius: 10px;
      background: color-mix(in srgb, var(--wa-card) 88%, transparent); border: 1px solid var(--wa-line-strong);
    }
    .ap-screen-icon {
      display: inline-grid; place-items: center; width: 24px; height: 24px; padding: 0; border: 0; border-radius: 6px;
      background: none; color: var(--wa-muted);
    }
    button.ap-screen-icon { cursor: pointer; }
    button.ap-screen-icon:hover { color: var(--wa-ink); }
    button.ap-screen-icon:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .ap-screen-icon.on { background: var(--wa-field); }
    .ap-screen-icon.on.watch { color: var(--wa-hue-purple); }
    .ap-screen-icon.on.iphone { color: var(--wa-hue-pink); }
    .ap-screen-icon svg.ui-icon { width: 14px; height: 14px; }
    /* Make a copy, beside Delete: the same small button, not red. */
    .ap-del.ap-copy:hover:not(:disabled) { color: var(--wa-ink); border-color: var(--wa-line-strong); }
    .ap-card .ap-del.ap-copy:disabled { opacity: .35; }
    :host([embedded]) { position: relative; }
    /* On the board the device heads are what stays on screen, right under
       the tab bar, so the tool row scrolls away (\`.bd-pin\`). */
    .ap-page { --bd-pin-top: calc(-1 * var(--ap-top, 0px)); }
    /* New page: filled, as New complication is, the one way to start a page
       from this tab. On All it opens the New dialog (new-dialog.ts). */
    .ap-new { position: relative; flex: none; }
    .ap-new-btn {
      display: inline-flex; align-items: center; gap: 6px; font: inherit; font-size: 12.5px; font-weight: 600;
      height: 30px; padding: 0 11px; border-radius: 999px; cursor: pointer;
      border: 1px solid transparent; background: var(--wa-primary-bg); color: var(--wa-primary-ink);
    }
    .ap-new-btn:hover:not(:disabled) { filter: brightness(1.1); }
    .ap-new-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .ap-new-btn:disabled { opacity: .45; cursor: default; }
    .ap-new-btn svg { width: 16px; height: 16px; }
    /* An empty library: how a page works, centered, with New page. */
    .ap-empty-lib { padding: 24px 16px 32px; }
    .ap-empty-lib .ap-empty-note, .ap-empty-lib .ap-empty-wait { margin: 0 0 6px; font-size: 12.5px; line-height: 1.45; color: var(--wa-muted); }

    /* A status page's picture: the watch's black screen, one screen tall. */
    .ap-pic-status .sp-screen { pointer-events: none; }
    /* The panel's small buttons (form-styles.ts), for the bar. */
    button.small {
      display: inline-flex; align-items: center; gap: 5px;
      font: inherit; font-size: 13px; font-weight: 600; padding: 0 9px; min-height: 26px; border-radius: 999px; cursor: pointer;
      border: 1px solid transparent; background: var(--wa-field); color: var(--wa-ink);
      transition: background-color .12s ease-out, border-color .12s ease-out, box-shadow .12s ease-out;
    }
    button.small:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    button.small:disabled { opacity: .45; cursor: default; }
    button.small > svg { width: 13px; height: 13px; flex: none; }
    button.primary { background: var(--wa-primary-bg); color: var(--wa-primary-ink); border-color: transparent; }
    button.primary:hover:not(:disabled) { background: color-mix(in srgb, var(--wa-primary-bg) 85%, var(--wa-muted)); }

    /* The bar under the tabs while cards are picked, the Complications
       list's. */
    .pk-bar {
      display: flex; align-items: center; flex-wrap: wrap; gap: 8px; flex: none;
      padding: 8px 12px; border: 1px solid var(--wa-line); border-radius: 14px; background: var(--wa-card);
    }
    .bd-pin > .pk-bar { margin: 8px; }
    .pk-bar-count { font-size: 12px; color: var(--wa-muted); min-width: 90px; }
    .pk-bar-said { min-width: 0; font-size: 12px; line-height: 1.4; color: var(--wa-ink); }
    .pk-bar-said.ok { color: var(--wa-ok, var(--wa-ink)); }
    .pk-bar-said.warn, .pk-bar-said.err { color: var(--wa-need); }
    .pk-bar-ask { flex: 1 1 260px; min-width: 0; font-size: 12px; line-height: 1.4; color: var(--wa-ink); }
    .pk-bar-ask b { font-weight: 600; }
    .pk-bar-gap { flex: 1; min-width: 0; }
    .pk-bar button.ghost {
      font-size: 12.5px; min-height: 28px; padding: 0 10px; border-radius: 999px;
      border-color: var(--wa-line); background: var(--wa-panel); color: var(--wa-ink);
    }
    .pk-bar button.ghost:hover:not(:disabled), .pk-bar button.ghost.on { border-color: var(--wa-line-strong); background: var(--wa-card); }
    .pk-bar button.ghost.danger {
      color: var(--error-color, #b42318);
      border-color: color-mix(in srgb, var(--error-color, #b42318) 45%, var(--wa-line));
      background: color-mix(in srgb, var(--error-color, #b42318) 10%, var(--wa-panel));
    }
    .pk-bar button.ghost.danger:hover:not(:disabled) {
      background: color-mix(in srgb, var(--error-color, #b42318) 18%, var(--wa-panel));
    }
    .pk-bar button.ghost svg { width: 14px; height: 14px; color: var(--wa-muted); }
    .pk-bar button.ghost.danger svg { color: inherit; }
    .pk-bar-done { margin-left: 4px; }
    .pk-bar-done svg { width: 14px; height: 14px; }
    /* A card's tick while picking: a box, not the panel's switch. */
    input.pk-card-pick {
      appearance: none; -webkit-appearance: none; position: relative; flex: none; margin: 0; cursor: pointer;
      width: 17px; height: 17px; border-radius: 7px; border: 0;
      background: color-mix(in srgb, var(--wa-ink) 8%, transparent);
      box-shadow: inset 0 0 0 1.5px var(--wa-line-strong);
    }
    input.pk-card-pick::after {
      content: ""; position: absolute; top: 2px; left: 6px; width: 4px; height: 8.5px; opacity: 0;
      border: solid var(--wa-primary-ink, #fff); border-width: 0 2px 2px 0;
      transform: rotate(45deg); transition: opacity .1s ease-out;
    }
    input.pk-card-pick:checked { background: var(--wa-accent); box-shadow: inset 0 0 0 1.5px var(--wa-accent); }
    input.pk-card-pick:checked::after { opacity: 1; }
    input.pk-card-pick:hover:not(:disabled) { box-shadow: inset 0 0 0 1.5px var(--wa-accent); }
    input.pk-card-pick:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    input.pk-card-pick:disabled { opacity: .45; cursor: default; }

    /* The page alone in a plain outline: no case, no clock, no page dots,
       no fold line. */
    .ap-pic {
      position: relative; display: block; max-width: 100%; overflow: hidden; line-height: 0; pointer-events: none;
      border-radius: 10px; box-shadow: 0 0 0 1px var(--wa-line-strong);
    }
    .ap-pic-in { display: block; }
    .ap-pic .wa-watch { padding: 0; margin: 0; background: none; box-shadow: none; border-radius: 0; }
    .ap-pic .wa-watch::before, .ap-pic .wa-watch::after { display: none; }
    .ap-pic .wa-watch > .wp-screen { border-radius: 0; }
    .ap-pic :is(.wp-clock, .wp-pages, .wp-fold) { display: none; }
    /* A page taller than the picture fades out at its foot. */
    .ap-pic.cut::after {
      content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 36px;
      background: linear-gradient(to bottom, transparent, rgba(0, 0, 0, .75));
    }
    /* Picking: every click on the card picks it, and a picked card wears
       the Complications card's ink ring. */
    .ap-card.picking { cursor: pointer; user-select: none; }
    .ap-card.picked { border-color: var(--wa-ink); box-shadow: 0 0 0 1px var(--wa-ink); }

    /* The head (mock "Pages tab"): the title and its line, then the search,
       ··· and New page at the right, on one line while they fit. */
    .ap-head-acts { display: flex; align-items: center; gap: 8px; flex: 0 1 auto; min-width: 0; margin-left: auto; }
    .ap-search { flex: 0 1 260px; width: auto; max-width: none; min-width: 150px; }
    /* A one time tip, a small line under the head. */
    .ap-tip { display: flex; align-items: center; gap: 8px; margin: -8px 0 0; padding: 0 2px; font-size: 12.5px; line-height: 1.4; color: var(--wa-muted); }
    .ap-tip > svg { width: 14px; height: 14px; flex: none; color: var(--wa-accent); }
    .ap-tip > span { min-width: 0; }
    .ap-tip-x {
      flex: none; padding: 0 4px; border: 0; border-radius: 6px; background: none; cursor: pointer;
      font: inherit; font-size: 12.5px; font-weight: 600; color: var(--wa-accent);
    }
    .ap-tip-x:hover { text-decoration: underline; text-underline-offset: 2px; }
    .ap-tip-x:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    /* ··· beside the search: Multi select, and All or Screens differ. */
    .ap-more-w { position: relative; flex: none; }
    .ap-more-btn {
      display: inline-grid; place-items: center; width: 30px; height: 30px; padding: 0; border-radius: 999px; cursor: pointer;
      border: 1px solid var(--wa-line-strong); background: var(--wa-field); color: var(--wa-ink);
    }
    .ap-more-btn:hover, .ap-more-btn[aria-expanded="true"] { background: var(--wa-hover); }
    .ap-more-btn.on { border-color: color-mix(in srgb, var(--wa-accent) 60%, var(--wa-line-strong)); }
    .ap-more-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .ap-more-btn svg { width: 15px; height: 15px; }
    .ap-more-pop {
      position: absolute; z-index: 20; right: 0; top: calc(100% + 6px); display: flex; flex-direction: column; gap: 2px;
      min-width: 210px; padding: 6px; border-radius: 14px; background: var(--wa-card); color: var(--wa-ink);
      box-shadow: inset 0 0 0 1px var(--wa-line-strong), var(--wa-shadow-pop);
    }
    .ap-more-row {
      display: flex; align-items: center; gap: 9px; width: 100%; min-height: 32px; padding: 4px 8px; border: 0; border-radius: 8px;
      background: none; color: var(--wa-ink); font: inherit; font-size: 13px; text-align: left; cursor: pointer;
    }
    .ap-more-row:hover:not(:disabled) { background: var(--wa-hover); }
    .ap-more-row:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .ap-more-row:disabled { opacity: .45; cursor: default; }
    .ap-more-mark { display: inline-grid; place-items: center; flex: none; width: 16px; color: var(--wa-accent); }
    .ap-more-mark svg { width: 14px; height: 14px; }
    .ap-more-row[role="menuitemcheckbox"][aria-checked="false"] .ap-more-mark { color: var(--wa-muted); }
    .ap-more-sep { height: 1px; margin: 4px 2px; background: var(--wa-line); }
    .ap-more-q { padding: 2px 8px; font-size: 11.5px; color: var(--wa-muted); }

    /* One tool row, the Menus tab's: Cards or Board, then the chips. */
    .ap-surface { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
    /* The chips drop to a line of their own when less than 320px is left
       beside the view switch, as on a phone, where they had squeezed to a
       sliver between the switch and the amber chip. */
    .ap-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; min-width: 0; }
    .ap-tools .bd-view { padding: 3px; border-radius: 11px; }
    .ap-tools .bd-view-opt { height: 28px; padding: 0 11px; border-radius: 8px; font-size: 12.5px; }
    .ap-tools .bd-view-opt.on { background: light-dark(#d2eee7, #28443f); color: light-dark(#14594a, #b7f6e4); }
    .ap-tabs { flex: 1 1 320px; min-width: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    /* The amber "not on a device" chip goes under them when the chips
       would keep less than 300px. */
    .ap-chips {
      flex: 1 1 300px; min-width: 0; display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none;
      -webkit-mask: linear-gradient(90deg, #000 92%, transparent); mask: linear-gradient(90deg, #000 92%, transparent);
    }
    .ap-chips::-webkit-scrollbar { display: none; }
    .ap-chip {
      flex: none; display: inline-flex; align-items: center; gap: 7px; height: 32px; padding: 0 12px 0 10px; border-radius: 999px;
      border: 1px solid var(--wa-line); background: var(--wa-card); color: var(--wa-muted);
      font: inherit; font-size: 12.5px; white-space: nowrap; cursor: pointer;
    }
    .ap-chip:hover:not(.on) { background: var(--wa-hover); }
    .ap-chip:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .ap-chip-dot { width: 9px; height: 9px; border-radius: 50%; background: var(--dc, var(--wa-muted)); }
    .ap-chip-n { font-weight: 500; color: var(--wa-muted); font-variant-numeric: tabular-nums; }
    .ap-chip.on { background: light-dark(#d2eee7, #28443f); border-color: transparent; color: light-dark(#14594a, #b7f6e4); font-weight: 600; }
    .ap-chip.on .ap-chip-n { color: inherit; opacity: .8; }
    .ap-chip.amber { border-color: var(--wa-amber-line); color: var(--wa-amber); }
    .ap-chip.amber.on { background: var(--wa-amber-bg); border-color: var(--wa-amber-line); }
    .ap-filter-chip { padding: 0 10px 0 12px; }
    .ap-filter-chip svg { width: 12px; height: 12px; }
    .ap-body { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
    .ap-foot-line { margin: 0; font-size: 12px; color: var(--wa-muted); }

    /* The cards, the Menus tab's: the page on a dotted ground, then the
       name and the tile count, then the devices as dots and a chevron. The
       whole card opens it. Every well is one height, so the rows line up. */
    .ap-grid { grid-template-columns: repeat(auto-fill, minmax(min(228px, 100%), 1fr)); gap: 16px; }
    .ap-card {
      --md-ring: var(--wa-card);
      gap: 0; padding: 0; overflow: visible; border-radius: 20px; cursor: pointer;
    }
    .ap-card.none { border-style: dashed; }
    .ap-well {
      position: relative; display: grid; place-items: start center; height: 264px; padding: 16px 0 0; overflow: hidden;
      border-radius: 19px 19px 0 0; border-bottom: 1px solid var(--wa-line);
      background:
        radial-gradient(circle, color-mix(in srgb, var(--wa-ink) 9%, transparent) .8px, transparent 1px) center / 16px 16px,
        radial-gradient(ellipse at 50% 30%, var(--wa-card), var(--wa-bg) 80%);
    }
    .ap-grid.differ .ap-well { height: auto; min-height: 264px; padding-bottom: 16px; }
    .ap-well .ap-thumb { display: grid; place-items: start center; width: 100%; padding: 0 12px; border-radius: 0; background: none; overflow: visible; cursor: inherit; }
    .ap-well .ap-pic:not(.ap-pic-phone) { border-radius: 14px; box-shadow: 0 0 0 1px var(--wa-line-strong), 0 12px 24px rgb(0 0 0 / .28); }
    .ap-tag {
      position: absolute; z-index: 2; left: 10px; top: 10px; display: flex; align-items: center; height: 22px; max-width: calc(100% - 96px);
      padding: 0 8px; border-radius: 7px; border: 1px solid var(--wa-line);
      background: color-mix(in srgb, var(--wa-card) 90%, transparent); color: var(--wa-muted);
      font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .ap-well-acts { position: absolute; z-index: 2; right: 10px; bottom: 10px; display: inline-flex; gap: 4px; }
    .ap-meta { display: grid; gap: 7px; padding: 11px 14px 12px; min-width: 0; }
    .ap-name-row { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .ap-card .ap-open .ap-name { font-size: 14.5px; font-weight: 620; letter-spacing: -.01em; }
    .ap-card .ap-open .ap-detail { font-size: 12px; }
    .ap-card:not(.picking):hover .ap-open .ap-name { text-decoration: underline; text-underline-offset: 2px; }
    .ap-on-w { position: relative; display: flex; align-items: center; gap: 8px; min-width: 0; }
    .ap-on {
      display: inline-flex; align-items: center; gap: 8px; min-width: 0; height: 26px; margin: 0 0 0 -6px; padding: 0 8px 0 6px;
      border: 0; border-radius: 999px; background: none; color: var(--wa-muted); font: inherit; font-size: 12.5px; cursor: pointer;
    }
    .ap-card:not(.picking) .ap-on:hover, .ap-on.open { background: var(--wa-hover); }
    .ap-on:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .ap-on-t { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ap-on-t.none { color: var(--wa-amber); }
    .ap-on-note { display: inline-flex; color: var(--wa-need); }
    .ap-on-note.ok { color: var(--wa-muted); }
    .ap-on-note svg { width: 13px; height: 13px; }
    .ap-go { margin-left: auto; display: inline-flex; color: var(--wa-muted); }
    .ap-go svg { width: 14px; height: 14px; }
    .ap-pop { position: absolute; z-index: 8; left: -8px; top: calc(100% + 6px); cursor: default; }
    .ap-card.over { z-index: 6; }
    .ap-ask-w { padding: 0 12px 12px; cursor: default; }
    /* A phone: the head's search takes the line, and a card's list of
       devices opens from the right. */
    @media (max-width: 640px) {
      .ap-head-acts { flex: 1 1 100%; }
      .ap-search { flex: 1 1 auto; }
      .ap-grid { gap: 10px; }
      .ap-pop { left: auto; right: -8px; }
      .pk-bar { padding: 8px 10px; }
    }
  `];
}

if (!customElements.get("wa-all-pages")) customElements.define("wa-all-pages", WaAllPages);

declare global {
  interface HTMLElementTagNameMap {
    "wa-all-pages": WaAllPages;
  }
}
