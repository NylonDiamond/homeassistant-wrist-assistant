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
// "Pictures" draws a card per page (`library/card.ts`): its picture, its name
// and tile count, then the devices that show it, which opens a box per device
// (`all-pages-devices.ts`), and ··· with the rest. "Who has what" draws the
// board (`library/board.ts`): a row per page, a column per device, a box where
// the page is. A box writes at once: tick to put the page on that device,
// untick to take it off. A column's head opens that device's own page, where
// its pages stand in its order. The tool row holds the kind of device and what
// is on no device, then the two views and ···. The search is the top bar's.
//
// A page is for one kind of device, a watch or an iPhone, and the tab lists
// one kind at a time (`shownKind`), with only the devices of that kind; a
// library older than that is one list. New page is made on a device's own page,
// so the button asks for which one; New status page makes one here. Copy to my
// watch or iPhone makes a page of the other kind (`copy-to-kind-dialog.ts`);
// Make a copy is in ··· (`make-copy.ts`).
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
import { repeat } from "lit/directives/repeat.js";
import { type HassLike, type OwnerSummary, fetchWatchConfig } from "../ha-api.js";
import { deviceColor, deviceColorsCache } from "../device-colors.js";
import { type DeviceKind, LIBRARY_UNSUPPORTED_TEXT, keepsPageVersions } from "../library/client.js";
import {
  type Library,
  type LibraryItem,
  countFor,
  hasItem,
  holdsRecord,
  libraryItem,
  libraryItems,
  pageForKind,
  pageKindOf,
  pagesDocumentFor,
  sameId,
} from "../library/model.js";
import { PAD_WIDER, renderPageRowPicture, renderStatusRowPicture, rowPictureStyles } from "../library/row-picture.js";
import { LibraryController } from "../library/store.js";
import { type CardGrid, WATCH_WELL_SIDE, WATCH_WELL_TOP, cardGrid, cardGridStyle, libraryCardStyles, libraryToolsStyles, renderLibraryCard } from "../library/card.js";
import { PagePhotoStore } from "./page-photo-store.js";
import { PageTextStore } from "./page-text-store.js";
import type { OneLookPhotoLight } from "./one-look/glow.js";
import { type BoardCell, type BoardColumn, type BoardMenuItem, type BoardRow, type BoardSection, COMPACT_PICTURE_PX, type ListView,
  WideWatch, boardBoxTitle, boardColumnBlock, boardDensity, boardStackStyles, boardStyles, noteViewPick, phoneView, renderBoard, renderDensitySwitch, renderViewSwitch, setBoardDensity } from "../library/board.js";
import { type TicksInput, libraryTicksStyles, tickChips } from "../library/ticks.js";
import { type IconProvider, REFERENCE_CASE } from "../renderer.js";
import { renderTeachCard, teachStyles } from "../teach-loop.js";
import { drawnAs, holdsKind, isPad, isPadPage, kindIcon, ownPageKind, pageKindFrom } from "../page-kind.js";
import { uiIcon } from "../ui-icons.js";
import { deviceTabsStyles, newPageAsked, pickShelf, shelfPicked, takeNewPageAsked } from "../library/device-tabs.js";
import { menuDevicesStyles } from "../watch-menus/menu-device-pick.js";
import { pageDevicesStyles, renderPageDevicesList } from "./all-pages-devices.js";
import { watchFrameStyles } from "../watch-frame.js";
import { keptStatusPagesDraft } from "../watch-status-pages/draft.js";
import { renderStatusPagePicture, statusPagesViewStyles } from "../watch-status-pages/view.js";
import {
  type CardKind,
  aCard,
  cardDetail,
  cardNoun,
  cardsTitle,
  emptyLibraryText,
  emptyText,
  footText,
  libraryEditTitle,
  forKindText,
  openDevice,
  otherKindText,
  peekWhereText,
  shownItems,
  hasSplitPages,
  noPagesOfKindText,
  pageKindShown,
  pageKindTitle,
  pageKindsHere,
  splitPagesText,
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
import { mayAddFirst, mayMakeFirst, renderLibraryWaitOuts } from "../move-wait-out.js";
import { NO_ICONS as NO_PICTURE_ICONS } from "./editor-host.js";
import { keptWatchPagesDraft } from "./kept.js";
import { type LinkDevice, type PagesRecordFacts, hasBothKinds, kindWord, anyNeedsUpdate, awaitingMove, devicesWaitText, freePlanText, linkDevicesOf, waitingLibraryText, waitingPhoneMoves } from "./devices.js";
import { type UntickAsk, askUntick, tickItem } from "./library-editing-io.js";
import { libraryListStyles } from "./library-list-styles.js";
import { listTabStyles } from "./list-tab-styles.js";
import { type WatchPage, isSmartWatchPage, tileLabel, watchPageTiles, watchPagesOf, watchScreenPage } from "./model.js";
import { watchSkippedTileNames } from "./phone-tiles-model.js";
import { newWatchPage, newWatchPageName } from "./edit.js";
import { newMapWatchPage, watchMapPageFloorId, watchMapPageRefusal } from "./map-page.js";
import { type HomeMapDocument } from "../home-map/model.js";
import { homeMapRead } from "../home-map/store.js";
import { deviceShape } from "../device-column.js";
import { newId } from "../model.js";
import { rememberPreview } from "../library/item-mode.js";
import { type NewItemForm, type NewPreview, newItemDialogStyles, openNewItemDialog, renderNewItemDialog } from "../library/new-dialog.js";
import { newStatusPage, nextStatusPageName } from "../watch-status-pages/model.js";
import { renderWatchPagePreview, renderWatchPageTitle, watchPagePreviewStyles, watchPreviewLayout, watchReflowPage, watchSkippedTilesLayout } from "./preview.js";
import { type WatchPagesNote, watchCommandError } from "./save-note.js";
import { COPY_NEEDS_TWO_TEXT, type CopyForm, copyDevices, copyDialogStyles, newCopyForm, openCopyDialog, renderCopyDialog, runCopy, tickCopyForm } from "./make-copy.js";
import { phoneDrawsLight } from "../phone-frame.js";
import { copyFromKinds, copyTargets, copyToKindLabel } from "./copy-to-kind.js";
import { PAGE_VERSIONS_WORDS, PageVersionsDialog, pageVersionsStyles } from "./page-versions.js";
import { CopyToKindDialogs, copyToKindStyles } from "./copy-to-kind-dialog.js";
import { resolvePageStyles } from "./page-styles.js";
import {
  newPageOfKind,
  newPageSheetStyles,
} from "./new-page-sheet.js";
import { pageEntityIds, pageShareFileName, pageShareText } from "./page-share.js";
import { type SharePageForm, openSharePageDialog, renderSharePageDialog, sharePageDialogStyles } from "./share-page-dialog.js";

/** How wide a card's picture of its page is, in CSS pixels. */
const PIC_W = 200;
/** The tallest a picture grows before it is cut, in CSS pixels: a card's
 * dotted well is one height for every card (`.ap-well`), so the grid's rows
 * line up. */
const PIC_MAX_H = 232;
/** How wide an iPhone page's picture is, in CSS pixels. */
const PHONE_PIC_W = 190;
/** The room kept above the top tile and under the lowest, in points. */
const PIC_PAD_PT = 6;

/** A watch page's picture is the page alone: no watch case, laid out on one
 * screen for every card. */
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

/** iPhone or Watch over the Pages tab, as last picked in this browser. */
const KIND_STORE_KEY = "wrist-assistant-panel.all-pages.device-kind";
/** The line about pages that were split, once closed in this browser. */
const SPLIT_NOTE_KEY = "wrist-assistant-panel.split-pages-seen";

/** A word this browser keeps, or this panel while storage is off. */
const heldWords = new Map<string, string>();

function heldWord(key: string): string | undefined {
  try {
    return window.localStorage.getItem(key) ?? heldWords.get(key);
  } catch {
    return heldWords.get(key);
  }
}

function holdWord(key: string, value: string): void {
  heldWords.set(key, value);
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* Storage off: it holds while the panel is open. */
  }
}

/** The kind of page the Pages tab was last on. */
function heldKind(): DeviceKind | undefined {
  const kind = heldWord(KIND_STORE_KEY);
  return pageKindFrom(kind);
}

/** For tests: forget the switch and the closed line. */
export function resetPagesListForTest(): void {
  heldWords.clear();
}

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
  /** New page on a device: its own page, with the form open. */
  @property({ attribute: false }) onNewPage?: (ownerId: string) => void;
  /** Open a device's own page, at this list: where its order is. */
  @property({ attribute: false }) onDevice?: (ownerId: string) => void;
  /** What the search in the top bar holds. */
  @property({ attribute: false }) searchText = "";

  /** New page's dialog, open: a name for a page the library gets and no
   * device has yet, and the device kind its editor opens on. */
  @state() private newForm?: NewItemForm;
  /** New page's "For which device?", open. */
  @state() private askWhere = false;
  /** Make a copy's dialog, open on one page (`make-copy.ts`). */
  @state() private copyForm?: CopyForm;
  /** Share page's dialog, open on one page (`share-page-dialog.ts`). */
  @state() private shareForm?: SharePageForm;
  /** The ··· menu beside the search: Multi select. */
  @state() private moreOpen = false;
  /** The card whose list of devices is open, by `itemKey`. */
  @state() private devicesOpen?: string;
  /** The page card whose ··· menu is open, by `itemKey`. */
  @state() private cardMenu?: string;
  /** Copy to my watch, or to my iPhone (`copy-to-kind-dialog.ts`). */
  private readonly versions = new PageVersionsDialog(this, () => ({
    hass: this.hassNow, store: this.lib.store,
    picture: (page, kind, width, maxHeight) => this.pagePicture(page, kind, width, maxHeight),
  }));
  private readonly copyKind = new CopyToKindDialogs(this, () => {
    const library = this.lib.library;
    const waiting = library === undefined ? new Set<string>() : this.waiting(library);
    return {
      store: this.lib.store, library, devices: this.devices, admin: this.mayMake, colorOf: this.colorOf,
      locked: (ownerId) => waiting.has(ownerId),
      nameOf: (tile) => tileLabel(tile, this.hassNow?.states, library?.pages.map((p) => p.item as WatchPage)),
      picture: (page, kind, width) => this.pagePicture(page, kind, width, Math.round(width * 1.42)),
      onOpen: (itemId) => this.openMade(itemId),
    };
  });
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
  /** What Home Assistant makes of the pages' templates, each asked for once
   * (`page-text-store.ts`). */
  private readonly texts = new PageTextStore(() => this.hassNow, () => this.requestUpdate());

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
    if (this.devicesOpen === undefined && !this.moreOpen && this.cardMenu === undefined && !this.askWhere) return;
    const path = e.composedPath();
    const inside = (cls: string) => path.some((n) => n instanceof HTMLElement && n.classList.contains(cls));
    if (this.devicesOpen !== undefined && !inside("ap-on-w")) this.devicesOpen = undefined;
    if (this.moreOpen && !inside("ap-more-w")) this.moreOpen = false;
    if (this.askWhere && !inside("ap-new")) this.askWhere = false;
    if (this.cardMenu !== undefined && !inside("ap-menu-w")) this.cardMenu = undefined;
  };

  protected override willUpdate(changed: PropertyValues): void {
    // Told to list the other kind: what was open, picked or typed was of the
    // old one.
    if (changed.has("kind") && changed.get("kind") !== undefined) this.kindChanged();
    // The picks a search hides drop out.
    if (changed.has("searchText")) this.pruneSelected();
    // The board's pages say where a device on the free plan shows only its
    // first page.
    if (this.kind === "pages") for (const d of this.devices) if (!this.freeAsked.has(d.ownerId)) void this.readFree(d.ownerId);
    this.openNewPageAsked();
  }

  /** New status page asked for from elsewhere: made on that device at once,
   * as soon as it is listed and the library read. */
  private openNewPageAsked(): void {
    if (this.kind !== "status_pages") return;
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
    void this.newPage(device);
  }

  private kindChanged(): void {
    this.kindSeq++;
    this.endSelect(true);
    this.newForm = undefined;
    this.askWhere = false;
    this.copyForm = undefined;
    this.moreOpen = false;
    this.cardMenu = undefined;
    this.copyKind.close();
    this.devicesOpen = undefined;
    this.picksNote = undefined;
    this.tickNotes = new Map();
    this.untickAsk = undefined;
  }

  /** Board or Cards, kept for each list apart (`keptView`). */
  private get view(): ListView {
    return phoneView(this.kind, keptView(this.kind).view);
  }

  /** Whether this tab is wide enough for big row pictures. */
  private roomy = new WideWatch(this, true);

  private colorsFor = deviceColorsCache();

  /** A device's color (`device-colors.ts`), the one it wears on every tab. */
  private colorOf = (ownerId: string): string | undefined => deviceColor(this.colorsFor(this.owners), ownerId);

  /** The kind of page on screen, iPhone or Watch; undefined where the tab is
   * one list of them all: the Status pages tab, Home's board, and a library
   * whose pages have no kind yet. */
  private shownKind(library: Library | undefined): DeviceKind | undefined {
    if (this.kind !== "pages" || library === undefined) return undefined;
    return pageKindShown(library, this.devices, heldKind());
  }

  /** The devices the list is about: those of the kind on screen. */
  private listDevices(library: Library | undefined): LinkDevice[] {
    const kind = this.shownKind(library);
    return kind === undefined || shelfPicked(this.kind) ? this.devices : this.devices.filter((d) => holdsKind(d, kind));
  }

  /** A filter clicked: the pages for one kind of device, all of them, or
   * what no device has. */
  private pickFilter(kind: DeviceKind | "all" | "none"): void {
    if (kind !== "all" && kind !== "none") holdWord(KIND_STORE_KEY, kind);
    pickShelf(this.kind, kind === "none");
    this.devicesOpen = undefined;
    this.cardMenu = undefined;
    this.picksNote = undefined;
    this.pruneSelected();
    this.requestUpdate();
  }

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

  /** Pictures or Who has what, remembered. */
  private setView(view: ListView): void {
    noteViewPick(this.kind, view);
    keepView(this.kind, { view });
    this.requestUpdate();
  }

  /** What to list: the pages for each kind of device the home has, or every
   * status page, then what is on no device. */
  private renderFilters(library: Library): TemplateResult {
    const now = this.shownKind(library);
    const shelf = shelfPicked(this.kind);
    const all = shownItems(library, this.kind, this.searchText);
    const shelved = all.filter((e) => e.owners.length === 0).length;
    const pill = (id: DeviceKind | "all" | "none", label: string, count: number, kind?: DeviceKind) => {
      const on = id === "none" ? shelf : !shelf && (id === "all" || id === now);
      return html`<button type="button" class="lt-pill ${on ? "on" : ""}" data-page-kind=${id} aria-pressed=${on ? "true" : "false"}
        @click=${() => this.pickFilter(id)}>${kind === undefined ? nothing : deviceShape(drawnAs(kind), kind === "ipad")}${label}<small>${count}</small></button>`;
    };
    return html`<div class="lt-pills" role="group" aria-label="What to list">${now === undefined ? pill("all", "All", all.length)
      : pageKindsHere(library, this.devices).map((kind) => pill(kind, pageKindTitle(kind, this.devices), shownItems(library, this.kind, this.searchText, kind).length, kind))}
      ${shelf || libraryItems(library, this.kind).some((e) => e.owners.length === 0) ? pill("none", "Not on a device", shelved) : nothing}</div>`;
  }

  /** The line a home sees once after its pages for both kinds became two. */
  private renderSplitNote(library: Library): TemplateResult | typeof nothing {
    if (this.kind !== "pages" || !hasSplitPages(library) || heldWord(SPLIT_NOTE_KEY) !== undefined) return nothing;
    return html`<div class="ap-split" role="status"><span>${splitPagesText(this.devices)}</span>
      <button type="button" class="ap-split-x" title="Close" aria-label="Close"
        @click=${() => { holdWord(SPLIT_NOTE_KEY, "1"); this.requestUpdate(); }}>${uiIcon("close")}</button></div>`;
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
    const add = kind === "status_pages" ? newStatusPage(name, id) : newPageOfKind(id, name, ownPageKind(device));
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
    const library = store.library;
    if (made) this.onOpenLibrary?.(kind, (kind === "pages" && library !== undefined ? pageForKind(library, ownPageKind(device), id)?.id : undefined) ?? id, device.ownerId);
  }

  /** Whether New page may make a page in the library: administrators only,
   * as a page no device has is an administrator's. */
  private get mayMake(): boolean {
    return this.hassNow?.user?.is_admin === true;
  }

  /** Open New page's dialog, named as the app names the next page and set
   * to preview on a watch, or close it. */
  private toggleNew(): void {
    if (this.newForm?.busy) return;
    if (this.newForm !== undefined) {
      this.newForm = undefined;
      return;
    }
    if (this.kind === "pages" || !this.mayMake) {
      // A page is made on a device, which is where its picture is: asked for
      // which, unless there is only one.
      if (this.devices.length === 1) this.newPageHere(this.devices[0]!);
      else this.askWhere = !this.askWhere;
      return;
    }
    this.newForm = { name: this.nextCardName(), busy: false, preview: previewKinds(this.devices)[0] };
    void this.updateComplete.then(() => openNewItemDialog(this.renderRoot));
  }

  /** New page on one device: a page's form is on that device's own page, for
   * everyone. A status page is made at once. */
  private newPageHere(device: LinkDevice): void {
    this.askWhere = false;
    if (this.kind !== "pages" || this.onNewPage === undefined) {
      void this.newPage(device);
      return;
    }
    this.onNewPage(device.ownerId);
  }

  /** Open a page just made, and leave the tab on its kind for the way back. */
  private openMade(itemId: string, kind?: DeviceKind): void {
    const made = kind ?? (this.lib.library === undefined ? undefined : libraryItem(this.lib.library, "pages", itemId)?.deviceKind);
    if (made !== undefined) holdWord(KIND_STORE_KEY, made);
    this.onOpenLibrary?.("pages", itemId);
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
      text: pageShareText(page, states, entry.deviceKind),
      fileName: pageShareFileName(page),
      entities: pageEntityIds(page, (id) => Object.hasOwn(states, id)).length,
    };
    void this.updateComplete.then(() => openSharePageDialog(this.renderRoot));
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
      onName: (name) => { if (this.copyForm !== undefined) this.copyForm = { ...this.copyForm, copyName: name }; },
      onMake: () => void this.makeCopy(),
      onOpen: (itemId) => { this.copyForm = undefined; this.onOpenLibrary?.("pages", itemId); },
      onClose: () => { if (!this.copyForm?.busy) this.copyForm = undefined; },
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
    const deviceKind = form.preview ?? previewKinds(this.devices)[0] ?? "watch";
    const made = await store.createItem(this.kind, document, this.kind === "pages" ? deviceKind : undefined);
    if (!made.ok) {
      this.newForm = { ...form, busy: false, note: { kind: "err", text: `Not made. ${made.text}` } };
      return;
    }
    this.newForm = undefined;
    rememberPreview(deviceKind);
    // Straight into the new page, in the library: no device has it yet.
    this.onOpenLibrary?.(this.kind, made.reply.id);
  }

  /** Open an item in the one editor, the library's, whichever devices have
   * it. */
  private open(entry: LibraryItem): void {
    this.onOpenLibrary?.(entry.kind, entry.id);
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

  /** Escape closes the newest thing open: a card's list of devices, the ···
   * menu, the delete question, then Multi select. */
  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.key !== "Escape") return;
    if (this.devicesOpen !== undefined) {
      e.preventDefault();
      this.devicesOpen = undefined;
    } else if (this.cardMenu !== undefined) {
      e.preventDefault();
      this.cardMenu = undefined;
    } else if (this.askWhere) {
      e.preventDefault();
      this.askWhere = false;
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

  /** The library's items the filter leaves, under the search. */
  private shownOf(library: Library): LibraryItem[] {
    if (shelfPicked(this.kind)) return shownItems(library, this.kind, this.searchText).filter((e) => e.owners.length === 0);
    return shownItems(library, this.kind, this.searchText, this.shownKind(library));
  }

  /** What the list says with nothing shown. */
  private emptyHere(devices: readonly LinkDevice[]): string {
    if (this.searchText.trim() === "" && shelfPicked(this.kind)) return `Every ${cardNoun(this.kind)} is on a device.`;
    const kind = this.shownKind(this.lib.library);
    if (kind !== undefined && this.searchText.trim() === "") return noPagesOfKindText(kind, this.devices, copyFromKinds(this.lib.library!, kind));
    return emptyText(devices, this.searchText, this.kind);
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

  /** One item's delete question: what goes with it, then Really delete. An
   * item a device with unsaved edits has says so, with only Close. */
  private renderItemAsk(entry: LibraryItem, devices: readonly LinkDevice[]): TemplateResult {
    const plan = deletePlan([entry], devices, dirtyHere);
    const ask = deleteAskText(plan, devices);
    const close = () => { this.itemAsk = undefined; };
    const can = plan.items.length > 0;
    return html`<div class="ap-ask" role="alertdialog" aria-label=${`Delete ${entry.name}?`} @click=${(e: Event) => e.stopPropagation()}>
      <span><b>Delete ${entry.name}?</b> ${ask.body}</span>
      <span class="ap-ask-acts">
        ${can ? html`<button type="button" class="ap-ask-btn danger" @click=${() => { close(); this.deleteEntries([entry]); }}>Really delete</button>` : nothing}
        <button type="button" class="ap-ask-btn" @click=${close}>${can ? "Cancel" : "Close"}</button>
      </span>
    </div>`;
  }

  // ── drawing ────────────────────────────────────────────────────────────

  protected override render(): TemplateResult {
    const devices = this.devices;
    if (devices.length === 0 && !this.ownersReady) return html`<div class="ap-page"><div class="ap-wrap"><p class="ap-empty">Loading…</p></div></div>`;
    const what = this.kind;
    const library = this.lib.library;
    const readState = this.lib.readState;
    const many = cardNoun(what, 2);
    const view = this.view;
    const reading = readState === "unsupported" ? LIBRARY_UNSUPPORTED_TEXT : readState === "failed" ? (this.lib.store?.readError ?? "Could not read the library.") : `Reading the ${many}…`;
    const stale = library !== undefined && readState === "failed";
    // iPhone or Watch: the list, its devices and its columns are one kind's.
    const listed = this.listDevices(library);
    return html`<div class="ap-page"><div class="ap-wrap">
      <div class="ap-head">
        <h1>${cardsTitle(what)}</h1>
        ${devices.length === 0 ? nothing : this.renderNew()}
      </div>
      ${this.newForm === undefined ? nothing : this.renderNewDialog(this.newForm, devices)}
      ${this.copyForm === undefined ? nothing : this.renderCopy(this.copyForm)}
      ${this.copyKind.render()}
      ${this.versions.render()}
      ${this.shareForm === undefined ? nothing : renderSharePageDialog(this.shareForm, {
        onSaid: (said) => { if (this.shareForm !== undefined) this.shareForm = { ...this.shareForm, ...(said === undefined ? {} : { said }) }; },
        onClose: () => { this.shareForm = undefined; },
      })}
      ${stale ? html`<p class="ap-warn" role="status">Could not read the library again: ${this.lib.store?.readError ?? ""} It shows as last read.</p>` : nothing}
      ${library === undefined ? nothing : html`${renderLibraryWaitOuts(this.hassNow, this.owners, library, what)}${this.renderSplitNote(library)}`}
      <div class="ap-surface ${view === "board" ? "on-board" : "on-cards"}" role="region" aria-label=${`Your ${many}`}>
        ${this.renderTools(library, view)}
        ${this.selecting && view !== "board" ? this.renderBar(devices) : nothing}
        <div class="ap-body" id=${view === "cards" ? "pk-tabpanel" : nothing} role=${view === "cards" ? "tabpanel" : nothing}>
          ${library === undefined ? html`<p class="ap-empty">${reading}</p>`
            : html`${this.renderPicksNote()}${view === "cards" ? this.renderAll(library, listed) : this.renderBoardAll(library, listed)}`}
        </div>
        ${this.selecting ? html`<p class="ap-foot-line">${footText(what)}</p>` : nothing}
      </div>
    </div></div>`;
  }

  /** The room the cards have: the list's own, less the page's edges. */
  private get cardRoom(): number {
    const width = this.roomy.width || 1100;
    return width - (width <= 640 ? 32 : 72);
  }

  /** Cards: one card per item of the library, in its order. */
  private renderAll(library: Library, devices: readonly LinkDevice[]): TemplateResult {
    const empty = this.renderEmptyLibrary(library, this.devices);
    if (empty !== undefined) return empty;
    const shown = this.shownOf(library);
    if (shown.length === 0) return html`<p class="ap-empty">${this.emptyHere(this.devices)}</p>`;
    const waiting = this.waiting(library);
    const kinds = new Set(shown.map((entry) => entry.kind !== "pages" ? "watch" : isPadPage(entry.item) ? "pad" : this.thumbKind(entry, openDevice(entry, devices), devices) === "watch" ? "watch" : "phone"));
    // Several kinds together are all cut to one shape, so the rows line up.
    const grid = cardGrid(kinds.size === 1 ? [...kinds][0]! : "watch", this.cardRoom, shown.length);
    return html`<div class="ap-grid" role="list" style=${cardGridStyle(grid)}>${repeat(shown, (entry) => itemKey(entry), (entry, i) => this.renderCard(library, entry, devices, waiting, grid, i))}</div>`;
  }

  /** An empty library's block: how a page works, with New page for whoever
   * may make one, and while a watch waits for its iPhone, that its pages
   * move here by themselves. Undefined while the library holds some. */
  private renderEmptyLibrary(library: Library, devices: readonly LinkDevice[]): TemplateResult | undefined {
    if (devices.length === 0 || libraryItems(library, this.kind).length > 0) return undefined;
    const may = this.mayMake;
    const waitingIds = this.waiting(library);
    const waiting = waitingIds.size > 0;
    // The teach card: a small watch playing how the screen's work is used,
    // with this tab's own words and New button inside it (`teach-loop.ts`).
    return html`<div class="ap-empty-lib">${renderTeachCard(this.kind === "pages" ? "pages" : "status-pages", {
      note: html`<p class="ap-empty-note">${emptyLibraryText(this.kind, may)}</p>
        ${waiting ? html`<p class="ap-empty-wait">${waitingLibraryText(cardNoun(this.kind, 2), anyNeedsUpdate(devices, waitingIds), waitingPhoneMoves(devices, waitingIds))}</p>` : nothing}`,
      actions: this.renderNew(),
    })}</div>`;
  }

  /** The one tool row: what to list, then Pictures or Who has what, how big
   * its rows are, and ···. "Saved" shows there for a moment after a box's
   * write. */
  private renderTools(library: Library | undefined, view: ListView): TemplateResult {
    const many = cardNoun(this.kind, 2);
    return html`<div class="lt-tools">
      ${library === undefined ? nothing : this.renderFilters(library)}<span class="lt-right">
      ${this.saved ? html`<span class="bd-saved" role="status">${uiIcon("check")}<span>Saved</span></span>` : nothing}
      ${view === "board" ? renderDensitySwitch(boardDensity(), (d) => { setBoardDensity(d); this.requestUpdate(); }) : nothing}
      ${renderViewSwitch(view, (v) => this.setView(v), many)}
      ${this.renderMore(library)}</span>
    </div>`;
  }

  /** The ··· menu at the tool row's end: Multi select. */
  private renderMore(library: Library | undefined): TemplateResult {
    const open = this.moreOpen;
    const on = this.selecting;
    const busy = this.bulkBusy !== undefined;
    const many = cardNoun(this.kind, 2);
    const close = () => { this.moreOpen = false; };
    return html`<span class="ap-more-w">
      <button type="button" class="ap-more-btn ${open || on ? "on" : ""}" aria-haspopup="menu" aria-expanded=${open ? "true" : "false"}
        title="More" aria-label="More"
        @click=${() => { this.moreOpen = !open; }}>${uiIcon("more")}</button>
      ${open ? html`<div class="ap-more-pop" role="menu" aria-label="More">
        <button type="button" class="ap-more-row" role="menuitemcheckbox" aria-checked=${on ? "true" : "false"}
          title=${on ? `Back to opening one ${cardNoun(this.kind)} at a time` : `Pick several ${many} to delete together`}
          ?disabled=${busy || library === undefined}
          @click=${() => { close(); if (on) this.endSelect(); else this.startSelect(); }}>
          <span class="ap-more-mark" aria-hidden="true">${on ? uiIcon("check") : uiIcon("checklist")}</span><span>Multi select</span></button>
      </div>` : nothing}
    </span>`;
  }

  /**
   * New page, at the head's right, or New status page. A page is made on a
   * device, which is where its picture is, so it asks for which; a status
   * page is made in the library, where no device has it until one is ticked,
   * by an administrator, and on a device by anyone else.
   */
  private renderNew(): TemplateResult {
    const label = `New ${cardNoun(this.kind)}`;
    const pages = this.kind === "pages" || !this.mayMake;
    const open = this.newForm !== undefined || this.askWhere;
    return html`<div class="ap-new">
      <button type="button" class="lt-new ${open ? "on" : ""}" aria-expanded=${open ? "true" : "false"}
        ?disabled=${this.picksBusy || this.lib.library === undefined || this.newForm?.busy === true}
        title=${pages ? `Make ${aCard(this.kind)} on one of your devices` : `Make ${aCard(this.kind)} no device has yet`}
        @click=${() => this.toggleNew()}>
        ${uiIcon("plus")}<span>${label}</span></button>
      ${this.askWhere ? html`<div class="ap-more-pop ap-where" role="menu" aria-label="For which device?"><p>For which device?</p>
        ${this.devices.map((d) => html`<button type="button" class="ap-more-row" role="menuitem" @click=${() => this.newPageHere(d)}><span class="ap-more-mark" aria-hidden="true">${deviceShape(d.kind, isPad(d))}</span><span>${d.name}</span></button>`)}</div>` : nothing}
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

  /** A card (`library/card.ts`): the page's or the status page's picture, its
   * name and how much is on it, then the devices it is on. A press on them
   * opens the list with a tick per device; an untick that asks first, or what
   * the last tick said, keeps it open. ··· has the rest. In Multi select a
   * press anywhere picks it. */
  private renderCard(library: Library, entry: LibraryItem, devices: readonly LinkDevice[], waiting: ReadonlySet<string>, grid: CardGrid, index: number): TemplateResult {
    const key = itemKey(entry);
    const selecting = this.selecting;
    const picked = selecting && this.selected.has(key);
    const title = this.openTitle(entry);
    const input = this.ticksInput(library, entry, devices, waiting);
    const open = !selecting && (this.devicesOpen === key || input.ask !== undefined);
    return renderLibraryCard({
      key, name: entry.name, detail: cardDetail(entry), title, grid, index, owners: entry.owners, devices,
      picture: entry.kind === "pages" ? this.renderPageThumb(library, entry, openDevice(entry, devices), devices, grid) : this.renderStatusThumb(entry, grid),
      kind: this.renderCardKind(entry, devices),
      onOpen: (e) => this.cardClick(e, entry),
      devicesOpen: open, devicesTitle: `Which devices ${entry.kind === "status_pages" ? "have" : "show"} ${entry.name}`,
      onDevices: () => {
        this.devicesOpen = open ? undefined : key;
        this.cardMenu = undefined;
        if (open) this.untickAsk = undefined;
      },
      devicesList: () => renderPageDevicesList({
        kind: entry.kind === "status_pages" ? "status_pages" : "pages",
        rows: tickChips(input),
        ...(input.ask === undefined ? {} : { ask: input.ask }),
        ...(input.note === undefined ? {} : { note: input.note }),
        ...(input.noteKind === undefined ? {} : { noteKind: input.noteKind }),
        onPick: (ownerId, on) => void this.tick(entry, ownerId, on),
      }),
      ...(input.note === undefined ? {} : { note: { text: input.note, ok: input.noteKind === "ok" } }),
      more: [...this.rowMore(entry), { label: "Delete…", danger: true, disabled: this.bulkBusy !== undefined, onPick: () => { this.itemAsk = key; } }],
      moreOpen: this.cardMenu === key,
      onMore: (on) => {
        this.cardMenu = on ? key : undefined;
        this.devicesOpen = undefined;
      },
      ...(selecting ? { pick: { on: picked, box: this.renderCardPick(entry, title, picked) } } : {}),
      ...(!selecting && this.itemAsk === key ? { ask: this.renderItemAsk(entry, devices) } : {}),
    });
  }

  /** A card's box in Multi select. */
  private renderCardPick(entry: LibraryItem, title: string, picked: boolean): TemplateResult | typeof nothing {
    if (!this.selecting) return nothing;
    return html`<input type="checkbox" class="pk-card-pick" .checked=${live(picked)} ?disabled=${this.bulkBusy !== undefined} aria-label=${title}
      @click=${(e: MouseEvent) => {
        e.stopPropagation();
        this.pick(entry, e.shiftKey);
      }} />`;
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
    const empty = this.renderEmptyLibrary(library, this.devices);
    if (empty !== undefined) return empty;
    if (this.devices.length === 0) return html`<p class="ap-empty">${emptyText(devices, this.searchText, this.kind)}</p>`;
    const waiting = this.waiting(library);
    const shown = this.shownOf(library);
    return this.renderBoardOf(library, devices, [{
      key: "all", rows: shown.map((entry) => this.boardRow(library, entry, devices, waiting)),
      empty: this.emptyHere(devices),
    }]);
  }

  private renderBoardOf(library: Library, devices: readonly LinkDevice[], sections: BoardSection[]): TemplateResult {
    const one = cardNoun(this.kind);
    const many = cardNoun(this.kind, 2);
    return renderBoard({
      label: `${cardsTitle(this.kind)} on each device`,
      thing: one.charAt(0).toUpperCase() + one.slice(1),
      columns: this.boardColumns(library, devices),
      onDevice: (ownerId) => this.onDevice?.(ownerId),
      wide: this.roomy.wide,
      deviceTitle: (d) => `See ${d.name}'s ${many} in its order, and drag to change it`,
      sections,
      legend: { tick: "On that device", device: "See a device's pages", saves: "Saves at once, with Undo" },
      // Multi select's bar stays with the heads while a long board scrolls.
      ...(this.selecting ? { pinned: this.renderBar(devices) } : {}),
    });
  }

  /**
   * One item's row: its picture, name and facts, then a box per device
   * of the page's kind (`tickChips`) and a dash for the rest, each with
   * what is special there: the tiles a watch skips, "shows nothing" when a watch skips every tile, and on a device
   * on the free plan which page is its one page. On the focused device a
   * picked row also drags and has Hide here.
   */
  private boardRow(library: Library, entry: LibraryItem, devices: readonly LinkDevice[], waiting: ReadonlySet<string>): BoardRow {
    const input = this.ticksInput(library, entry, devices, waiting);
    const chips = tickChips(input);
    const page = entry.kind === "pages" ? (entry.item as WatchPage) : undefined;
    const tiles = page === undefined ? 0 : watchPageTiles(page).length;
    const skipsAll = page !== undefined && tiles > 0 && (input.skips?.length ?? 0) >= tiles;
    const cells = devices.map((device): BoardCell => {
      // A device of the other kind has no box: the page is not for it.
      const chip = chips.find((c) => sameId(c.ownerId, device.ownerId));
      if (chip === undefined) return { dashTitle: otherKindText(entry.name, pageKindOf(entry, devices)) };
      // A watch that cannot take a page yet: a dash, not a box that reads as
      // unticked. Its head says why.
      if (!chip.on && !chip.busy && waiting.has(chip.ownerId)) return { dashTitle: chip.title };
      const cell: BoardCell = { chip: { ...chip, title: boardBoxTitle(chip) }, onPick: (on) => void this.tick(entry, chip.ownerId, on) };
      if (chip.on && chip.device === "watch" && skipsAll) {
        cell.note = "shows nothing";
        cell.noteWarn = true;
        cell.noteTitle = `Every tile on ${entry.name} is ${generalCopy("iPhone", "phone")} only, so ${chip.name} shows an empty page.`;
      } else if (chip.skips !== undefined) {
        cell.note = chip.skips.text;
        cell.noteTitle = chip.skips.title;
      }
      return cell;
    });
    const selecting = this.selecting;
    const key = itemKey(entry);
    const row: BoardRow = {
      key, name: entry.name, detail: this.rowDetail(entry, devices),
      picture: this.rowPictures(entry, devices),
      openTitle: this.openTitle(entry),
      onOpen: (e) => this.cardClick(e, entry),
      cells,
      ...(input.ask === undefined ? {} : { ask: input.ask }),
      ...(input.note === undefined ? {} : { note: { text: input.note, kind: input.noteKind ?? "warn" } }),
      peek: () => ({
        picture: entry.kind === "status_pages" ? this.renderStatusThumb(entry) : this.renderPageThumb(library, entry, openDevice(entry, devices), devices),
        where: peekWhereText(entry, devices),
      }),
    };
    if (selecting) {
      row.select = { picked: this.selected.has(key), disabled: this.bulkBusy !== undefined, label: this.openTitle(entry), onPick: (e) => this.pick(entry, e.shiftKey) };
    } else {
      row.actions = this.renderItemDelete(entry, "bd-act danger");
      row.more = this.rowMore(entry);
      if (this.itemAsk === key) row.under = this.renderItemAsk(entry, devices);
    }
    return row;
  }

  /** Whether the pages on screen are of more than one kind, so each says which:
   * what is on no device, and a library whose pages have no kind yet.
   * Everywhere else the filter says it. */
  private mixesKinds(devices: readonly LinkDevice[]): boolean {
    return hasBothKinds(devices) && (shelfPicked(this.kind) || !devices.some(isPad) || this.shownKind(this.lib.library) === undefined);
  }

  /** A row's line: what it holds and, in a list of more than one kind of page,
   * the kind it is for. */
  private rowDetail(entry: LibraryItem, devices: readonly LinkDevice[]): string {
    if (entry.kind !== "pages" || !this.mixesKinds(devices)) return cardDetail(entry);
    const kind = pageKindOf(entry, devices);
    return `${cardDetail(entry)} · ${kind === "iphone" ? generalCopy("iPhone", "phone") : kindWord(kind, devices)}`;
  }

  /** A row's "...": open it, what else can be done with it, and a way into
   * Multi select. */
  private rowMore(entry: LibraryItem): BoardMenuItem[] {
    const items: BoardMenuItem[] = [{ label: "Open", onPick: () => this.open(entry) }];
    if (entry.kind === "pages") {
      items.push({
        label: "Make a copy…", disabled: entry.owners.length < 2,
        title: entry.owners.length < 2 ? COPY_NEEDS_TWO_TEXT : `Make a copy of ${entry.name} for some of its devices`,
        onPick: () => this.openCopy(entry),
      });
      for (const kind of entry.deviceKind === undefined ? [] : copyTargets(entry.deviceKind, this.devices)) {
        items.push({
          label: `${copyToKindLabel(kind, this.devices)}…`, title: `A new ${kindWord(kind, this.devices)} page with the same tiles, arranged for that screen`,
          onPick: () => this.copyKind.openPage(entry, kind),
        });
      }
      if (keepsPageVersions()) {
        items.push({
          label: `${PAGE_VERSIONS_WORDS.title}…`, title: PAGE_VERSIONS_WORDS.hint,
          onPick: () => void this.versions.openPage({ id: entry.id, name: entry.name, kind: pageKindOf(entry, this.devices) }),
        });
      }
      items.push({ label: "Share page…", title: `${entry.name} as text, to send to someone else`, onPick: () => this.openShare(entry) });
    }
    items.push({ label: "Pick several", title: `Pick several ${cardNoun(this.kind, 2)} to delete together`, onPick: () => this.pick(entry, false) });
    return items;
  }

  /** A row's small picture for its own kind of device: a page as a watch or
   * as an iPhone draws it, in the watch's width either way, so the names
   * line up. */
  private rowPictures(entry: LibraryItem, devices: readonly LinkDevice[]): TemplateResult {
    if (entry.kind === "status_pages") return this.rowPicture(entry, undefined);
    const kind = entry.deviceKind ?? pageKindOf(entry, devices);
    const holder = devices.find((d) => holdsKind(d, kind) && entry.owners.some((o) => sameId(o, d.ownerId)));
    const width = boardDensity() === "compact" ? COMPACT_PICTURE_PX : this.roomy.size(BOARD_PICTURE_W);
    return html`<span class="ap-row-pic" style=${`width:${width}px`}>${this.rowPicture(entry, holder, kind)}</span>`;
  }

  /** A row's small picture: the page as a watch draws it, or as an iPhone
   * does (`kind`, else the device's). Compact draws them all one small
   * size. */
  private rowPicture(entry: LibraryItem, device: LinkDevice | undefined, screenKind?: DeviceKind): TemplateResult {
    const compact = boardDensity() === "compact";
    if (entry.kind === "status_pages") {
      return renderStatusRowPicture({ page: entry.item, hass: this.hassNow, width: compact ? COMPACT_PICTURE_PX : this.roomy.size(BOARD_PICTURE_W), tick: this.iconsTick, ...(this.icons === undefined ? {} : { icons: this.icons }) });
    }
    const appVersion = this.appVersionOf(device);
    const iphone = drawnAs(screenKind ?? device?.kind ?? "watch") === "iphone";
    // An iPhone is narrower for the same height, so a row keeps one height.
    const width = compact
      ? (iphone ? Math.round((COMPACT_PICTURE_PX * BOARD_PHONE_PICTURE_W) / BOARD_PICTURE_W) : COMPACT_PICTURE_PX)
      : this.roomy.size(iphone ? BOARD_PHONE_PICTURE_W : BOARD_PICTURE_W);
    return renderPageRowPicture({
      page: entry.item as WatchPage, width, tick: this.iconsTick, iphone, light: phoneDrawsLight(this.hassNow),
      ...(this.hassNow === undefined ? {} : { states: this.hassNow.states, home: this.hassNow }),
      ...(this.icons === undefined ? {} : { icons: this.icons }),
      ...(appVersion === undefined ? {} : { appVersion }),
      photo: this.photoUrl,
      photoSize: this.photoSize,
      photoGlow: this.photoGlow,
      photoOn: this.photoOn,
      photoOnMask: this.photoOnMask,
      photoTick: this.photoTick,
      templates: this.texts.rendersOf(entry.item as WatchPage),
      ...(iphone ? { homeMap: this.homeMapDoc() } : {}),
    });
  }

  /** The app version a device reported, which decides whether a picture of
   * its page draws One Look; undefined for none or a page on no device. */
  private appVersionOf(device: LinkDevice | undefined): string | null | undefined {
    return device === undefined ? undefined : gateVersion(this.owners.find((o) => sameId(o.owner_watch_id, device.ownerId)));
  }

  /** What the last New page or change on a device said. */
  private renderPicksNote(): TemplateResult | typeof nothing {
    return this.picksNote === undefined ? nothing : html`<p class="lt-line ${this.picksNote.kind}" role="status">${this.picksNote.text}</p>`;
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
   * A watch page alone, with a plain outline: no watch case, no clock and no
   * page dots. One screen width for every card. Only as tall as its tiles
   * (`pageCrop`), and cut with a fade past `PIC_MAX_H`. The tiles that open
   * a page are named from the pages of the device it opens on.
   */
  private renderThumb(library: Library, entry: LibraryItem, on: LinkDevice | undefined, width = PIC_W, maxHeight = PIC_MAX_H): TemplateResult {
    const listed = on === undefined ? [] : watchPagesOf(pagesDocumentFor(library, on.ownerId));
    return this.watchPicture(entry.item as WatchPage, listed, on, width, maxHeight);
  }

  /** A page as a watch draws it, `width` wide and cut at `maxHeight`. */
  private watchPicture(held: WatchPage, listed: readonly WatchPage[], on: LinkDevice | undefined, width: number, maxHeight: number): TemplateResult {
    const page = watchScreenPage(resolvePageStyles(held), "watch");
    const pages = listed.length === 0 ? [page] : listed;
    const states = this.hassNow?.states;
    const icons = this.icons;
    const scale = width / PIC_SCREEN.width;
    const tall = this.thumbHeight(page, width);
    const cut = tall > maxHeight;
    const crop = pageCrop(page, states, icons);
    const px = (n: number) => `${Math.round(n * 100) / 100}px`;
    // A watch picture: drawn in the look of the watch it opens on, if any.
    const appVersion = on?.kind === "watch" ? this.appVersionOf(on) : undefined;
    return html`<span class="ap-pic ${cut ? "cut" : ""}" style=${`width:${px(width)};height:${px(Math.min(tall, maxHeight))}`}>
      <span class="ap-pic-in" style=${`transform:translateY(${px(-crop.top * scale)})`}>${renderWatchPagePreview({
        page, pages, screen: PIC_SCREEN, scale,
        ...(states === undefined ? {} : { states }), ...(icons === undefined ? {} : { icons }),
        ...(appVersion === undefined ? {} : { appVersion }),
        // The tiles' icon photos, as the iPhone's picture draws them.
        photo: this.photoUrl, photoSize: this.photoSize, photoGlow: this.photoGlow, photoOn: this.photoOn, photoOnMask: this.photoOnMask,
        templates: this.texts.rendersOf(held),
      })}</span>
    </span>`;
  }

  /** How tall a card's watch picture of `page` is at `width`, before the
   * cut. */
  private thumbHeight(page: WatchPage, width: number): number {
    return pageCrop(page, this.hassNow?.states, this.icons).height * (width / PIC_SCREEN.width);
  }

  /** A page's picture on a card (`grid`) or in a row's peek: as the kind of
   * device it is for draws it. */
  private renderPageThumb(library: Library, entry: LibraryItem, on: LinkDevice | undefined, devices: readonly LinkDevice[], grid?: CardGrid): TemplateResult {
    if (this.thumbKind(entry, on, devices) === "watch") {
      const watch = on?.kind === "watch" ? on : undefined;
      return grid === undefined ? this.renderThumb(library, entry, watch)
        : this.renderThumb(library, entry, watch, grid.width - 2 * WATCH_WELL_SIDE, grid.height - WATCH_WELL_TOP);
    }
    const phone = devices.find((d) => holdsKind(d, entry.deviceKind ?? "iphone") && entry.owners.some((o) => sameId(o, d.ownerId)));
    const width = grid === undefined ? PHONE_PIC_W : grid.width - (grid.well === "watch" ? 2 * WATCH_WELL_SIDE : 0);
    return this.phonePicture(entry.item as WatchPage, phone, isPadPage(entry.item) && grid !== undefined ? width / PAD_WIDER : width, grid?.height ?? PIC_MAX_H);
  }

  /** The kind of device a page's picture is drawn for. */
  private thumbKind(entry: LibraryItem, on: LinkDevice | undefined, devices: readonly LinkDevice[]): DeviceKind {
    return entry.deviceKind ?? on?.kind ?? pageKindOf(entry, devices);
  }

  /** A page that is in no list yet: the copy a dialog shows before it is made. */
  private pagePicture(page: WatchPage, kind: DeviceKind, width: number, maxHeight: number): TemplateResult {
    return kind === "watch" ? this.watchPicture(page, [], undefined, width, maxHeight) : this.phonePicture(page, undefined, width, maxHeight);
  }

  /** The icon in the corner of a page's card picture, in a list of more than
   * one kind of page: the kind the page is for. */
  private renderCardKind(entry: LibraryItem, devices: readonly LinkDevice[]): TemplateResult | typeof nothing {
    if (entry.kind !== "pages" || !this.mixesKinds(devices)) return nothing;
    const kind = pageKindOf(entry, devices);
    return html`<span class="ap-kind ${kind}" data-card-kind=${kind} title=${forKindText(kind)}>${uiIcon(kindIcon(kind))}</span>`;
  }

  /** An iPhone's page, as `phone`, one that shows it, draws it. */
  private phonePicture(page: WatchPage, phone: LinkDevice | undefined, width: number, maxHeight: number): TemplateResult {
    const appVersion = this.appVersionOf(phone);
    return html`<span class="ap-pic ap-pic-phone ${isPadPage(page) ? "pad" : ""}">${renderPageRowPicture({
      page, width, maxHeight, tick: this.iconsTick, iphone: true, light: phoneDrawsLight(this.hassNow),
      ...(this.hassNow === undefined ? {} : { states: this.hassNow.states, home: this.hassNow }),
      ...(this.icons === undefined ? {} : { icons: this.icons }),
      ...(appVersion === undefined ? {} : { appVersion }),
      photo: this.photoUrl, photoSize: this.photoSize, photoGlow: this.photoGlow, photoOn: this.photoOn, photoOnMask: this.photoOnMask, photoTick: this.photoTick,
      templates: this.texts.rendersOf(page), homeMap: this.homeMapDoc(),
    })}</span>`;
  }

  /**
   * A status page alone, as the watch draws it from the states now
   * (`renderStatusPagePicture`), with the same plain outline as a page: one
   * screen tall, cut with a fade when its rows go on past it.
   */
  private renderStatusThumb(entry: LibraryItem, grid?: CardGrid): TemplateResult {
    const hass = this.hassNow;
    const width = grid === undefined ? PIC_W : grid.width - 2 * WATCH_WELL_SIDE;
    const scale = width / PIC_SCREEN.width;
    const px = (n: number) => `${Math.round(n * 100) / 100}px`;
    const rows = Array.isArray(entry.item.rows) ? entry.item.rows.length : 0;
    // About as many rows as one screen holds before the fade is needed.
    const cut = rows > 5;
    return html`<span class="ap-pic ap-pic-status ${cut ? "cut" : ""}" style=${`width:${px(width)};height:${px(Math.min(PIC_SCREEN.height * scale, grid === undefined ? PIC_MAX_H : grid.height - WATCH_WELL_TOP))}`}>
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
    libraryTicksStyles, rowPictureStyles, newItemDialogStyles, newPageSheetStyles, sharePageDialogStyles, copyDialogStyles, copyToKindStyles, pageVersionsStyles, boardStyles, boardStackStyles, deviceTabsStyles, teachStyles,
    menuDevicesStyles, pageDevicesStyles, libraryToolsStyles, libraryCardStyles, css`
    /* A board row's picture: one width for a watch's and an iPhone's. */
    .ap-row-pic { display: inline-flex; justify-content: center; }
    .ap-pic.ap-pic-phone { box-shadow: none; border-radius: 0; }
    /* Glass tiles are drawn as on the dark page, so a small iPhone page keeps
       it in the light skin too, as the editor's phone does. */
    .ap-pic-phone, .ap-row-pic { --wa-phone-grouped: #0e0f11; }
    /* The icon in the corner of a card's picture: the kind of device the
       page is for. */
    .ap-kind {
      position: absolute; top: 10px; right: 10px; z-index: 2; display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%;
      background: rgb(28 30 35 / .86); color: #c9ced7;
    }
    .ap-kind svg.ui-icon { width: 15px; height: 15px; }
    /* On the board the device heads are what stays on screen, right under
       the tab bar, so the tool row scrolls away (\`.bd-pin\`). */
    .ap-page { --bd-pin-top: calc(-1 * var(--ap-top, 0px)); }
    /* New page asks which device it is for. */
    .ap-new { position: relative; flex: none; }
    .ap-new .ap-more-pop { width: 280px; }
    .ap-where p { margin: 0; padding: 8px 12px 6px; font-size: 13px; color: var(--wa-muted); }
    .ap-where .ap-more-row > span:last-child { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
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
    .ap-well .ap-pic { border-radius: 0; box-shadow: none; }
    .ap-well .ap-pic-phone .lr-pic { border-radius: 0; box-shadow: none; }
    .ap-surface { display: flex; flex-direction: column; gap: 22px; min-width: 0; }
    .ap-body { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
    .ap-foot-line { margin: 0; font-size: 12.5px; color: var(--wa-muted); }
    /* What a home sees once after its pages for both kinds became two. */
    .ap-split {
      display: flex; align-items: center; gap: 10px; padding: 9px 8px 9px 14px; border-radius: 11px; font-size: 13px;
      background: var(--wa-card); border: 1px solid var(--wa-line-strong);
    }
    .ap-split span { flex: 1; min-width: 0; }
    .ap-split-x { flex: none; display: inline-grid; place-items: center; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 8px; background: none; color: var(--wa-muted); cursor: pointer; }
    .ap-split-x:hover { background: var(--wa-hover); color: var(--wa-ink); }
    .ap-split-x:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .ap-split-x svg { width: 13px; height: 13px; }
  `];
}

if (!customElements.get("wa-all-pages")) customElements.define("wa-all-pages", WaAllPages);

declare global {
  interface HTMLElementTagNameMap {
    "wa-all-pages": WaAllPages;
  }
}
