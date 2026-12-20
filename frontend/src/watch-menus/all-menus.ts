// The Menus tab: every menu of the home's library, one card each, as the
// Pages tab lists pages (`watch-pages/all-pages.ts`), in two sections:
// Anywhere menus, then Entity quick menus (mock frame 1c).
//
// The library is read once, through the library store every tab and editor
// shares (`library/store.ts`). A card is a library menu: its ring on a dotted
// ground, its name and slot count, then the devices that use it as colored
// dots (mock "Menus tab", docs/panel-other-pages-mocks-2026-12 in the app
// repo). A press on the dots opens a small list on the card, a box per device
// (`menu-device-pick.ts`): a device uses one menu of each kind, so ticking one has
// it use this menu from now on, and unticking one sends it back to the
// standard menu. The whole card opens its menu in the menu editor. A menu no
// device uses can be deleted from its card. Each section, Anywhere menus and
// Entity quick menus, has a head in its own color. "+ New menu" in the tab's head makes a menu
// no device uses yet, the app's own Anywhere menu or Entity quick menu
// (`library/menus/create`); its card shows with no device ticked, and a tick
// puts it on a device. Nothing here saves a device's menus record.
//
// The tab draws the Pages tab's board (`library/board.ts`): a row per menu,
// in two sections, a column per device and a round dot where the device uses
// the menu. Picking another dot moves the device to that menu, like a radio
// button. "Cards" shows the big pictures instead. One tool row holds Cards
// or Board, then All and a chip per device in its color with its count, then
// the menus on no device in amber. A device's Focus pill on the board
// focuses its column: the menus it uses first, then the rest.
// The focus is in the address (`/all-menus/<owner>`). The panel loads this
// file the first time the tab opens (`all-menus-hook.ts`).

import { LitElement, type PropertyValues, css, html, nothing, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import type { HassLike, OwnerSummary } from "../ha-api.js";
import { deviceColor, deviceColorsCache } from "../device-colors.js";
import { LIBRARY_UNSUPPORTED_TEXT, type MenuUnit } from "../library/client.js";
import { MENU_UNITS } from "../library/client.js";
import { UNDO_AFTER_TEXT } from "../delete-later.js";
import { type Library, type LibraryMenu, countFor, hasItem, holdsRecord, libraryMenus, menuDocument, menuFor, pagesDocumentFor, sameId } from "../library/model.js";
import { renderMenuRowPicture, rowPictureStyles } from "../library/row-picture.js";
import { LibraryController } from "../library/store.js";
import { newItemDialogStyles, openNewItemDialog, renderNewItemDialog } from "../library/new-dialog.js";
import { type BoardCell, type BoardMenuItem, type BoardRow, type BoardSection, COMPACT_PICTURE_PX, type DeviceOwnScreen, type ListView,
  WideWatch, boardColumnBlock, boardDensity, boardStackStyles, boardStyles, noteViewPick, phoneView, renderBoard, renderDensitySwitch, renderFocusBanner, renderViewSwitch, setBoardDensity } from "../library/board.js";
import { type TicksInput, libraryTicksStyles, tickChips } from "../library/ticks.js";
import { type IconProvider, REFERENCE_CASE } from "../renderer.js";
import { renderTeachCard, teachStyles } from "../teach-loop.js";
import { uiIcon } from "../ui-icons.js";
import { SHELF_TAB, deviceTabsStyles, focusedOnBoard, libraryDeviceTabs, noteBoardFocus, pickShelf, shelfPicked } from "../library/device-tabs.js";
import { ALL_FILTER, type PagesFilter, libraryEditTitle, onDeviceTitle, resolveFilter, restTitle } from "../watch-pages/all-pages-model.js";
import { mayAddFirst, mayMakeFirst, renderLibraryWaitOuts } from "../move-wait-out.js";
import { libraryListStyles } from "../watch-pages/library-list-styles.js";
import { listTabStyles } from "../watch-pages/list-tab-styles.js";
import { type LinkDevice, type PagesRecordFacts, awaitingMove, joinWords, linkDevicesOf } from "../watch-pages/devices.js";
import type { WatchPagesNote } from "../watch-pages/save-note.js";
import {
  MENU_SECTION_TITLES,
  MENUS_BOARD_FOOT,
  MENUS_BOARD_HINT,
  MENUS_FOOT,
  MENUS_FOOT_ON_DEVICE,
  newMenuAdminText,
  newMenuFullText,
  makeFirstMenuText,
  allMenusLead,
  duplicateMenuTitle,
  duplicatedMenuText,
  menuDetail,
  menuMatches,
  menuSections,
  menusDeviceFoot,
  menusDirtyText,
  menusEmptyText,
  menusWaitText,
  noMenuText,
  menuInUseText,
  newMenuMadeText,
  newMenuName,
  newMenuSections,
  openMenuDevice,
  restMenus,
  shownMenus,
} from "./all-menus-model.js";
import { copyMenuName } from "../watch-pages/library-editing.js";
import { keptWatchMenusDraft } from "./draft.js";
import "./menu-thumbs.js";
import { MENU_KIND_HUE, MENU_KIND_ICON } from "./menu-hues.js";
import { menuDeviceRows, menuDevicesStyles, menuDevicesWord, renderDeviceDots, renderMenuDevicesList } from "./menu-device-pick.js";
import type { MenusDocument } from "./model.js";

/** How tall a card's picture of its menu is, in CSS pixels. */
const PIC_H = 180;
/** A menu is one menu on every device, so its picture is drawn on one
 * screen for every card, as the Pages tab draws its pages. */
const PIC_SCREEN = REFERENCE_CASE.screen;
/** How often a stream of state changes draws the pictures again. */
const STATES_EVERY_MS = 2000;
/** How tall a board row's menu picture is, in CSS pixels. */
const BOARD_PICTURE_H = 50;

/** Where the tab's view is remembered in this browser, as the Pages tab
 * remembers its. */
const VIEW_STORE_KEY = "wrist-assistant-panel.all-menus.v2";

/** Board or Cards, as last left. */
interface KeptView {
  view: ListView;
}

let kept: KeptView | undefined;

/** The view as last left, read once from storage. A browser with storage
 * off keeps it while the panel is open. */
function keptView(): KeptView {
  if (kept !== undefined) return kept;
  // Cards first, as on every list tab. Board once picked.
  const view: KeptView = { view: "cards" };
  try {
    const raw = window.localStorage.getItem(VIEW_STORE_KEY);
    const saved = raw ? (JSON.parse(raw) as { view?: unknown }) : {};
    if (saved.view === "board") view.view = "board";
  } catch {
    /* Storage off: the defaults. */
  }
  kept = view;
  return view;
}

function keepView(change: Partial<KeptView>): void {
  kept = { ...keptView(), ...change };
  try {
    window.localStorage.setItem(VIEW_STORE_KEY, JSON.stringify(kept));
  } catch {
    /* Storage off: the choice still holds while the panel is open. */
  }
}

/** Whether a device's menu editor holds unsaved edits in this tab. */
const dirtyHere = (ownerId: string): boolean => keptWatchMenusDraft(ownerId)?.dirty ?? false;

/** New menu's form, under the tab's head. */
interface NewForm {
  unit: MenuUnit;
  name: string;
  busy: boolean;
  note?: WatchPagesNote;
}

/** What a section's head says after its count: when its menus open. */
const MENU_SECTION_WHEN: Readonly<Record<MenuUnit, string>> = {
  anywhere: "open on any screen",
  entity: "open over a tile",
};

/** Who uses a menu, under a Compact row's big picture. */
function usedByText(menu: LibraryMenu, devices: readonly LinkDevice[]): string {
  const names = devices.filter((d) => menu.owners.some((o) => sameId(o, d.ownerId))).map((d) => d.name);
  return names.length === 0 ? "No device uses it yet" : `Used by ${joinWords(names)}`;
}

/** Each menu's document for its card picture, made once per menu object. */
const cardDocs = new WeakMap<object, MenusDocument>();

export class WaAllMenus extends LitElement {
  @property({ attribute: false }) owners: readonly OwnerSummary[] = [];
  @property({ attribute: false }) ownersReady = false;
  @property({ attribute: false }) phones = false;
  @property({ attribute: false }) icons?: IconProvider;
  @property({ attribute: false }) iconsTick = 0;
  /** Open a menu in the one editor, the menu editor's library mode, with
   * the focused device when there is one. A menu New menu has just made
   * opens there too. */
  @property({ attribute: false }) onOpenLibrary?: (menuId: string, from?: string) => void;
  /** The focused device, by owner id: the address's (`/all-menus/<owner>`). */
  @property({ attribute: false }) focusOwner?: string;
  /** Focus a device's column, or with undefined every device. */
  @property({ attribute: false }) onFocus?: (ownerId: string | undefined) => void;
  /** Open one of a device's own screens: Settings, Rooms or Voice. */
  @property({ attribute: false }) onOpenScreen?: (ownerId: string, kind: "watch" | "iphone", screen: DeviceOwnScreen) => void;
  /** Drawn inside Home's "All devices" (plan step 6): the board alone,
   * with no head, title or New, under the host's one search. */
  @property({ type: Boolean, reflect: true }) embedded = false;
  /** The host's search, when embedded. */
  @property({ attribute: false }) searchText = "";

  @state() private search = "";
  /** New menu's form, open under the tab's head. */
  @state() private newForm?: NewForm;
  /** What the last New menu said, under the head, once its form closed. */
  @state() private newNote?: WatchPagesNote;
  /** The menu whose delete is being asked about. */
  @state() private deleteAsk?: string;
  /** The menu a Duplicate is copying, while it is out. */
  @state() private copying?: string;
  /** The card whose list of devices is open. */
  @state() private devicesOpen?: string;

  private hassNow?: HassLike;
  private hassDrawnAt = 0;

  /** The library, shared with every other tab and editor. */
  private readonly lib = new LibraryController(this, () => this.hassNow, () => this.devices.map((d) => d.ownerId));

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
  }

  /** A press outside a card's open list of devices closes it. */
  private onWindowPointerDown = (e: PointerEvent): void => {
    if (this.devicesOpen === undefined) return;
    const path = e.composedPath();
    if (!path.some((n) => n instanceof HTMLElement && n.classList.contains("am-on-w"))) this.devicesOpen = undefined;
  };

  protected override willUpdate(changed: PropertyValues): void {
    if (this.embedded && changed.has("searchText")) this.search = this.searchText;
  }

  /** Whether this tab is wide enough for big row pictures. */
  private roomy = new WideWatch(this);

  private colorsFor = deviceColorsCache();

  /** A device's color (`device-colors.ts`), the one it wears on every tab. */
  private colorOf = (ownerId: string): string | undefined => deviceColor(this.colorsFor(this.owners), ownerId);

  /** Every device that uses menus. */
  private get devices(): LinkDevice[] {
    return linkDevicesOf(this.owners, this.phones);
  }

  /** The focused device's owner id, or All. */
  private get filter(): PagesFilter {
    return resolveFilter(this.focusOwner, this.devices);
  }

  private filterDevice(): LinkDevice | undefined {
    const filter = this.filter;
    return filter === ALL_FILTER ? undefined : this.devices.find((d) => d.ownerId === filter);
  }

  /** Board or Cards. A device's address follows the view: its tab's cards, or
   * on the board its focused column. A click on a column's Focus pill always
   * means the column. */
  private get view(): ListView {
    if (this.embedded || focusedOnBoard("menus", this.filterDevice()?.ownerId)) return "board";
    return phoneView("menus", keptView().view);
  }

  /** The watches that wait for their iPhone to move their menus here: none
   * can move to another menu yet. */
  private waiting(library: Library): Set<string> {
    const facts = new Map<string, PagesRecordFacts>();
    for (const d of this.devices) facts.set(d.ownerId, { held: holdsRecord(library, d.ownerId, "menus"), free: false });
    return awaitingMove(this.owners, facts);
  }

  // ── acting ─────────────────────────────────────────────────────────────

  /** A column head clicked: that device focused, or every device. */
  private setFocus(ownerId: string | undefined): void {
    this.newForm = undefined;
    this.deleteAsk = undefined;
    noteBoardFocus("menus", ownerId);
    this.onFocus?.(ownerId);
  }

  /** Board or Cards, remembered. A device's tab stays on: Cards draws its
   * cards, Board its focused column. */
  private setView(view: ListView): void {
    noteViewPick("menus", view);
    keepView({ view });
    if (view === "cards") noteBoardFocus("menus", undefined);
    this.requestUpdate();
  }

  /** A device tab, All, or Not on a device, clicked over the cards. */
  private pickTab(key: string): void {
    this.deleteAsk = undefined;
    pickShelf("menus", key === SHELF_TAB);
    this.onFocus?.(key === ALL_FILTER || key === SHELF_TAB ? undefined : key);
    this.requestUpdate();
  }

  /**
   * The tool row's devices (mock "Menus tab"): All, then a chip per device in
   * its color with how many menus it uses, then the menus on no device, in
   * amber, set apart. The row scrolls sideways when the devices do not fit.
   */
  private renderTabs(library: Library, devices: readonly LinkDevice[]): TemplateResult {
    const current = this.filterDevice()?.ownerId ?? (shelfPicked("menus") ? SHELF_TAB : ALL_FILTER);
    const menus = libraryMenus(library);
    const tabs = libraryDeviceTabs({
      devices, current, total: menus.length,
      countOf: (ownerId) => countFor(library, ownerId, "menus"),
      shelved: menus.filter((m) => m.owners.length === 0).length,
    });
    const chip = (key: string, label: TemplateResult | string, count: number | undefined, extra = "") => {
      const on = key === current;
      const color = key === ALL_FILTER || key === SHELF_TAB ? undefined : this.colorOf(key);
      return html`<button type="button" role="tab" class="am-chip ${extra} ${on ? "on" : ""}" id=${`pk-tab-${key}`}
        aria-selected=${on ? "true" : "false"} aria-controls="pk-tabpanel" style=${color === undefined ? nothing : `--dc:${color}`}
        @click=${() => this.pickTab(key)}>${color === undefined ? nothing : html`<i class="am-chip-dot" aria-hidden="true"></i>`}<span class="am-chip-name">${label}</span>${count === undefined ? nothing : html`<b class="am-chip-n">${count}</b>`}</button>`;
    };
    const shelf = tabs.find((t) => t.key === SHELF_TAB);
    return html`<div class="am-tabs" role="tablist" aria-label="Devices">
      <div class="am-chips">${tabs.filter((t) => t.key !== SHELF_TAB).map((t) => chip(t.key, t.label, t.count))}</div>
      ${shelf === undefined ? nothing : chip(SHELF_TAB, `${shelf.count} not on a device`, undefined, "amber")}
    </div>`;
  }

  /** Open a menu in the one editor, the library's, whichever devices use
   * it (plan step 4). From a focused board the device goes along, so the
   * editor rings it and Back comes back to that board. */
  private open(menu: LibraryMenu): void {
    this.onOpenLibrary?.(menu.id, this.focusOwner);
  }

  /** Duplicate: a copy of `menu` named "<device>'s menu", which `device`
   * uses in its place from now on; the other devices keep `menu`. */
  private async duplicate(menu: LibraryMenu, device: LinkDevice): Promise<void> {
    const store = this.lib.store;
    if (store === undefined || this.copying !== undefined) return;
    if (!mayAddFirst(this.owners, this.lib.library, device.ownerId, "menus")) return;
    const name = copyMenuName(device.name);
    this.copying = menu.id;
    this.newNote = undefined;
    let said: WatchPagesNote | undefined;
    const result = await store.copyMenu(device.ownerId, menu.unit, name, {
      device: device.name,
      // Undo takes the copy back: the line saying it was made goes with it.
      onUndone: () => { if (this.newNote === said) this.newNote = undefined; },
    });
    this.copying = undefined;
    said = result.ok ? { kind: "ok", text: duplicatedMenuText(name, device.name) } : { kind: "err", text: `Not copied. ${result.text}` };
    this.newNote = said;
  }

  /** A tick, or a pick in a device's menu: the device uses this menu for
   * its unit from now on. It saves at once, so the toast offers Undo, back
   * to the menu the device used (`LibraryStore.pickMenu`). */
  private use(menu: LibraryMenu, ownerId: string): void {
    const store = this.lib.store;
    if (store === undefined) return;
    if (!mayAddFirst(this.owners, this.lib.library, ownerId, "menus")) return;
    const device = this.devices.find((d) => sameId(d.ownerId, ownerId))?.name ?? "The device";
    void store.pickMenu(ownerId, menu.unit, menu.id, { device });
  }

  /** An untick: the device goes back to the standard menu of this menu's
   * kind (`LibraryStore.unpickMenu`), with Undo in the toast. */
  private unuse(menu: LibraryMenu, ownerId: string): void {
    const store = this.lib.store;
    if (store === undefined) return;
    const device = this.devices.find((d) => sameId(d.ownerId, ownerId))?.name ?? "The device";
    void store.unpickMenu(ownerId, menu.unit, menu.id, { device });
  }

  /** A tick or an untick on a menu's box. */
  private tick(menu: LibraryMenu, ownerId: string, on: boolean): void {
    if (on) this.use(menu, ownerId);
    else this.unuse(menu, ownerId);
  }

  /** Whether this Home Assistant user may make a menu: an administrator.
   * Unknown (no user read yet) offers it, and Home Assistant still refuses
   * anyone else. */
  private get mayMake(): boolean {
    return this.hassNow?.user?.is_admin !== false;
  }

  /** The focused device a person who is no administrator may make a first
   * menu on, as New page makes a page there. The list holds only devices they
   * manage. An administrator's New menu goes on no device, so none moves. */
  private get makesOn(): LinkDevice | undefined {
    return this.mayMake ? undefined : this.filterDevice();
  }

  /** What an empty list adds for someone who is no administrator. */
  private get makeHint(): string | undefined {
    return this.mayMake ? undefined : makeFirstMenuText(this.makesOn !== undefined);
  }

  /** The kinds of menu `device` already uses, which New menu leaves alone:
   * moving off one would leave it where only an administrator can reach it. */
  private usedUnits(device: LinkDevice): MenuUnit[] {
    const library = this.lib.library;
    return library === undefined ? [] : MENU_UNITS.filter((u) => menuFor(library, device.ownerId, u) !== undefined);
  }

  /** Open New menu's form, or close it. */
  private toggleNew(): void {
    if (this.newForm?.busy) return;
    if (this.newForm !== undefined) {
      this.newForm = undefined;
      return;
    }
    const device = this.makesOn;
    const used = device === undefined ? [] : this.usedUnits(device);
    const unit: MenuUnit = MENU_UNITS.find((u) => !used.includes(u)) ?? "anywhere";
    this.newNote = undefined;
    this.newForm = {
      unit, name: newMenuName(this.lib.library, unit), busy: false,
      ...(device === undefined ? {} : { onDevice: device.name, usedUnits: used }),
    };
    void this.updateComplete.then(() => openNewItemDialog(this.renderRoot));
  }

  /** The form's For: another unit, and its offered name when the name was
   * still the one offered for the old unit. */
  private setNewUnit(form: NewForm, unit: MenuUnit): void {
    const library = this.lib.library;
    const name = form.name === newMenuName(library, form.unit) ? newMenuName(library, unit) : form.name;
    this.newForm = { ...form, unit, name };
  }

  /**
   * New menu: a library menu under the name given, the app's own menu for
   * the unit (`library/menus/create`), that no device uses yet. The library
   * is read again after it, so its card shows with no device ticked. No
   * device moves off its menu. For someone who is no administrator it is the
   * focused device's first menu of the kind instead (`makesOn`).
   */
  private async makeMenu(): Promise<void> {
    const form = this.newForm;
    const store = this.lib.store;
    if (form === undefined || form.busy || store === undefined) return;
    const name = form.name.trim();
    if (name === "") {
      this.newForm = { ...form, note: { kind: "warn", text: "Give the menu a name." } };
      return;
    }
    const device = this.makesOn;
    if (device !== undefined) {
      // Its first record may replace what the watch runs, so that asks first.
      const may = mayMakeFirst(this.owners, this.lib.library, device.ownerId, "menus");
      if (!may.go) {
        if (may.note !== undefined) this.newForm = { ...form, note: { kind: "warn", text: `Not made on ${device.name}. ${may.note}` } };
        return;
      }
    }
    const { note: _dropped, ...asked } = form;
    this.newForm = { ...asked, busy: true };
    const made = await store.createMenu(form.unit, name, newMenuSections(form.unit), device?.ownerId);
    if (!made.ok) {
      this.newForm = { ...form, busy: false, note: { kind: "err", text: `Not made. ${made.text}` } };
      return;
    }
    this.newForm = undefined;
    // Straight into the new menu, in the library.
    if (this.onOpenLibrary !== undefined) {
      if (device === undefined) this.onOpenLibrary(made.reply.id);
      else this.onOpenLibrary(made.reply.id, device.ownerId);
    } else this.newNote = { kind: "ok", text: newMenuMadeText(name) };
  }

  /** Delete a menu no device uses, after its question, with Undo: it hides
   * at once and the delete is sent when its toast goes (`delete-later.ts`). */
  private deleteMenu(menu: LibraryMenu): void {
    const store = this.lib.store;
    if (store === undefined) return;
    this.deleteAsk = undefined;
    store.deleteItemLater("menus", menu.id, `Deleted ${menu.name}.`);
  }

  /** Escape closes a card's list of devices, New menu's form, then a delete
   * question. */
  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.key !== "Escape") return;
    if (this.devicesOpen !== undefined) {
      e.preventDefault();
      this.devicesOpen = undefined;
    } else if (this.newForm !== undefined && !this.newForm.busy) {
      e.preventDefault();
      this.newForm = undefined;
    } else if (this.deleteAsk !== undefined) {
      e.preventDefault();
      this.deleteAsk = undefined;
    }
  };

  // ── drawing ────────────────────────────────────────────────────────────

  protected override render(): TemplateResult {
    const devices = this.devices;
    if (devices.length === 0 && !this.ownersReady) return html`<div class="ap-page"><div class="ap-wrap"><p class="ap-empty">Loading…</p></div></div>`;
    if (this.embedded) return this.renderEmbedded();
    const library = this.lib.library;
    const readState = this.lib.readState;
    const device = this.filterDevice();
    const view = this.view;
    const lead = library === undefined
      ? (readState === "unsupported" ? LIBRARY_UNSUPPORTED_TEXT : readState === "failed" ? (this.lib.store?.readError ?? "Could not read the library.") : "Reading the menus…")
      : allMenusLead(libraryMenus(library).length);
    const stale = library !== undefined && readState === "failed";
    return html`<div class="ap-page"><div class="ap-wrap am-wrap">
      <div class="ap-head am-head">
        <div class="ap-head-text">
          <h1>Menus</h1>
          <p class="ap-lead">${lead}</p>
        </div>
        <div class="am-head-acts">
          ${this.renderSearch()}
          ${library === undefined ? nothing : this.renderNewButton()}
        </div>
      </div>
      ${this.newForm === undefined ? nothing : this.renderNewDialog(this.newForm)}
      ${this.newNote === undefined ? nothing : html`<p class="lt-line ${this.newNote.kind}" role="status">${this.newNote.text}</p>`}
      ${stale ? html`<p class="ap-warn" role="status">Could not read the library again: ${this.lib.store?.readError ?? ""} It shows as last read.</p>` : nothing}
      ${library === undefined ? nothing : renderLibraryWaitOuts(this.hassNow, this.owners, library, "menus")}
      ${library !== undefined && devices.length > 0 && libraryMenus(library).length === 0 ? this.renderTeach() : nothing}
      <div class="am-surface ${view === "board" ? "on-board" : "on-cards"}" role="region" aria-label="Your menus">
        ${this.renderTools(view, library, devices)}
        <div class="am-body" id=${view === "cards" ? "pk-tabpanel" : nothing} role=${view === "cards" ? "tabpanel" : nothing}>
          ${library === undefined ? html`<p class="ap-empty">${lead}</p>`
            : devices.length === 0 ? html`<p class="ap-empty">${menusEmptyText(devices, this.search)}</p>`
            : view === "cards" ? this.renderSections(library, devices)
            : device !== undefined ? this.renderFocus(library, device, devices)
            : this.renderBoardAll(library, devices)}
        </div>
        <p class="am-foot">${view === "cards" ? (this.makesOn !== undefined ? MENUS_FOOT_ON_DEVICE : MENUS_FOOT) : device === undefined ? MENUS_BOARD_FOOT : menusDeviceFoot(device)}</p>
      </div>
    </div></div>`;
  }

  /** Inside Home's "All devices": the board on every device, a dot a
   * pick as on the tab. */
  private renderEmbedded(): TemplateResult {
    const library = this.lib.library;
    const devices = this.devices;
    const readState = this.lib.readState;
    if (library === undefined) {
      const why = readState === "unsupported" ? LIBRARY_UNSUPPORTED_TEXT : readState === "failed" ? (this.lib.store?.readError ?? "Could not read the library.") : "Reading the menus…";
      return html`<p class="ap-empty">${why}</p>`;
    }
    if (devices.length === 0) return html`<p class="ap-empty">No device can have menus.</p>`;
    return html`${renderLibraryWaitOuts(this.hassNow, this.owners, library, "menus")}${this.renderBoardAll(library, devices)}`;
  }

  /** Cards: the menus in two sections, Anywhere menus first, each under a
   * head in its own color: an icon, the title, how many and when it opens,
   * then a thin line. */
  private renderSections(library: Library, devices: readonly LinkDevice[]): TemplateResult {
    const device = this.filterDevice();
    const shelf = shelfPicked("menus");
    const shown = shownMenus(library, this.search, devices).filter((m) => (device !== undefined
      ? m.owners.some((o) => sameId(o, device.ownerId))
      : !shelf || m.owners.length === 0));
    const waiting = this.waiting(library);
    return html`${menuSections(shown).map(({ unit, menus }) => html`<section class="am-section" aria-labelledby=${`am-section-${unit}`}
      style=${`--h: ${MENU_KIND_HUE[unit]}`}>
      <div class="am-ghead">
        <span class="am-ghead-ic" aria-hidden="true">${uiIcon(MENU_KIND_ICON[unit])}</span>
        <h2 class="am-section-title" id=${`am-section-${unit}`}>${MENU_SECTION_TITLES[unit]}</h2>
        <small class="am-section-n">${menus.length} · ${MENU_SECTION_WHEN[unit]}</small>
        <span class="am-ghead-line" aria-hidden="true"></span>
      </div>
      ${menus.length === 0 ? html`<p class="ap-empty">${menusEmptyText(devices, this.search, waiting, this.makeHint)}</p>`
        : html`<div class="am-grid" role="list">${menus.map((menu) => this.renderCard(library, menu, devices, waiting))}</div>`}
    </section>`)}`;
  }

  /** Before the home's first menu: a small watch playing how a tile's menu
   * and the Anywhere menu open, with the three kinds (`teach-loop.ts`). */
  private renderTeach(): TemplateResult {
    return html`<div class="am-teach">${renderTeachCard("menus", {
      note: html`<p class="am-teach-note">Until you make one, each watch uses its starting menus.</p>`,
      actions: this.mayMake ? html`<button type="button" class="am-new-btn" ?disabled=${this.newForm?.busy === true} @click=${() => this.toggleNew()}>
        ${uiIcon("plus")}<span>New menu</span></button>` : nothing,
    })}</div>`;
  }

  /** "+ New menu", beside the lead (mock frame 1c). Greyed for anyone who
   * is not an administrator, but for the first menu of a focused device. */
  private renderNewButton(): TemplateResult {
    const device = this.makesOn;
    const room = device !== undefined && this.usedUnits(device).length < MENU_UNITS.length;
    const may = this.mayMake || room;
    const open = this.newForm !== undefined;
    const title = this.mayMake ? "Make a new menu no device uses yet"
      : device === undefined ? newMenuAdminText()
      : room ? `Make a menu for ${device.name}`
      : newMenuFullText(device.name);
    return html`<button type="button" class="am-new-btn ${open ? "on" : ""}" aria-expanded=${open ? "true" : "false"}
      ?disabled=${!may || this.newForm?.busy === true} title=${title}
      @click=${() => this.toggleNew()}>${uiIcon("plus")}<span>New menu</span></button>`;
  }

  /** New menu's dialog: a name and which kind of menu it is. No device: a
   * dot on its row puts it on one. */
  private renderNewDialog(form: NewForm): TemplateResult {
    return renderNewItemDialog("menus", form, [], {
      onName: (name) => { this.newForm = { ...form, name }; },
      onUnit: (unit) => this.setNewUnit(form, unit),
      onMake: () => void this.makeMenu(),
      onClose: () => { if (!form.busy) this.newForm = undefined; },
    });
  }

  /** The search, at the head's right beside New menu. */
  private renderSearch(): TemplateResult {
    return html`<label class="pk-search am-search">
      ${uiIcon("search")}
      <input type="search" class="pk-search-input" .value=${this.search} placeholder="Search by menu or device" aria-label="Search menus"
        @input=${(e: InputEvent) => { this.search = (e.target as HTMLInputElement).value; }} />
    </label>`;
  }

  /** One tool row: Cards or Board, then on the cards All and every device
   * as a chip with its count, and on the board Compact or Large. */
  private renderTools(view: ListView, library: Library | undefined, devices: readonly LinkDevice[]): TemplateResult {
    return html`<div class="am-tools">
      ${renderViewSwitch(view, (v) => this.setView(v), "menus")}
      ${view === "board" ? renderDensitySwitch(boardDensity(), (d) => { setBoardDensity(d); this.requestUpdate(); }) : nothing}
      ${view === "cards" && library !== undefined && devices.length > 0 ? this.renderTabs(library, devices) : nothing}
    </div>`;
  }

  /** What a menu's ticks are drawn from. */
  private ticksInput(library: Library, menu: LibraryMenu, devices: readonly LinkDevice[], waiting: ReadonlySet<string>): TicksInput {
    const store = this.lib.store;
    const note = store?.noteFor("menus", menu.id);
    const admin = this.hassNow?.user?.is_admin;
    return {
      library, kind: "menus", itemId: menu.id, devices, colorOf: this.colorOf,
      ...(store === undefined ? {} : { pending: store.pending }),
      ...(note === undefined ? {} : { note }),
      ...(admin === undefined ? {} : { admin }),
      locked: (ownerId) => {
        if (hasItem(library, ownerId, "menus", menu.id)) return undefined;
        if (dirtyHere(ownerId)) return menusDirtyText(devices.find((d) => d.ownerId === ownerId)?.name ?? "This device");
        if (waiting.has(ownerId)) {
          const device = devices.find((d) => d.ownerId === ownerId);
          return menusWaitText(device?.appVersion, device?.phoneMoves);
        }
        return undefined;
      },
    };
  }

  /** A card's devices: the dots of the devices that use it and a word, and
   * pressed, a small list on the card with a check per device. Ticking one
   * moves that device here, unticking sends it back to its standard menu. */
  private renderCardDevices(library: Library, menu: LibraryMenu, devices: readonly LinkDevice[], waiting: ReadonlySet<string>): TemplateResult {
    const open = this.devicesOpen === menu.id;
    const input = this.ticksInput(library, menu, devices, waiting);
    const note = input.note;
    const word = menuDevicesWord(menu.owners, devices);
    return html`<div class="am-on-w">
      <button type="button" class="am-on ${open ? "open" : ""}" aria-expanded=${open ? "true" : "false"}
        title=${`Which devices use ${menu.name}`}
        @click=${(e: Event) => { e.stopPropagation(); this.devicesOpen = open ? undefined : menu.id; }}>
        ${renderDeviceDots(menu.owners, this.colorOf)}
        <span class="am-on-t ${menu.owners.length === 0 ? "none" : ""}">${word}</span>
        ${note === undefined ? nothing : html`<span class="am-on-note" title=${note}>${uiIcon("info")}</span>`}
      </button>
      <span class="am-go" aria-hidden="true">${uiIcon("right")}</span>
      ${open ? html`<div class="am-pop" @click=${(e: Event) => e.stopPropagation()}>
        ${renderMenuDevicesList({
          rows: menuDeviceRows(input),
          ...(note === undefined ? {} : { note }),
          onPick: (ownerId, on) => this.tick(menu, ownerId, on),
        })}
      </div>` : nothing}
    </div>`;
  }

  /** A card: the ring picture, then the name, how many slots, the devices
   * and a chevron. The whole card opens the editor. */
  private renderCard(library: Library, menu: LibraryMenu, devices: readonly LinkDevice[], waiting: ReadonlySet<string>): TemplateResult {
    // On a device's tab the picture is that device's.
    const opensOn = this.filterDevice() ?? openMenuDevice(menu, devices);
    const title = libraryEditTitle(menu.name);
    const asking = this.deleteAsk === menu.id;
    const none = menu.owners.length === 0;
    return html`<div class="am-card ${none ? "none" : ""} ${asking ? "asking" : ""} ${this.devicesOpen === menu.id ? "over" : ""}"
      role="listitem" data-card=${menu.id} title=${title} @click=${() => this.open(menu)}>
      <div class="am-well">
        <div class="am-pic" aria-hidden="true">${this.renderThumb(library, menu, opensOn, PIC_H)}</div>
        ${this.renderDeleteButton(menu, "ap-del am-del")}
      </div>
      <div class="am-meta">
        <button type="button" class="am-open" title=${title}>
          <b class="ap-name">${menu.name}</b>
          <small class="ap-detail">${menuDetail(menu)}</small>
        </button>
        ${this.renderCardDevices(library, menu, devices, waiting)}
      </div>
      ${asking ? html`<div class="am-ask-w" @click=${(e: Event) => e.stopPropagation()}>${this.renderDeleteAsk(menu, devices)}</div>` : nothing}
    </div>`;
  }

  /** Delete, at the end of a card's name row or after a board row's name:
   * one press asks in place, as a Complications card does. */
  private renderDeleteButton(menu: LibraryMenu, cls: string): TemplateResult {
    return html`<button type="button" class=${cls} title=${`Delete ${menu.name}`} aria-label=${`Delete ${menu.name}`}
      @click=${(e: Event) => { e.stopPropagation(); this.deleteAsk = menu.id; }}>${uiIcon("delete")}</button>`;
  }

  /** The question. A menu a device uses cannot go (`in_use`), so for one
   * the question says which devices use it and how to free it, with only
   * Close. */
  private renderDeleteAsk(menu: LibraryMenu, devices: readonly LinkDevice[]): TemplateResult {
    const close = () => { this.deleteAsk = undefined; };
    const users = [...new Set(menu.owners.map((o) => devices.find((d) => sameId(d.ownerId, o))?.name ?? "A device"))];
    const free = users.length === 0;
    return html`<div class="ap-ask" role="alertdialog" aria-label=${`Delete ${menu.name}?`} @click=${(e: Event) => e.stopPropagation()}>
      ${free
        ? html`<span><b>Delete ${menu.name}?</b> It is on no device yet. ${UNDO_AFTER_TEXT}</span>`
        : html`<span><b>${menu.name} is in use.</b> ${menuInUseText(users)}</span>`}
      <span class="ap-ask-acts">
        ${free ? html`<button type="button" class="ap-ask-btn danger" @click=${() => this.deleteMenu(menu)}>Really delete</button>` : nothing}
        <button type="button" class="ap-ask-btn" @click=${close}>${free ? "Cancel" : "Close"}</button>
      </span>
    </div>`;
  }

  /** The menu on its own, as the menu editor's stage draws it, on one
   * watch screen. The page switcher names the pages of the device it opens
   * on. */
  private renderThumb(library: Library, menu: LibraryMenu, on: LinkDevice | undefined, height: number): TemplateResult | typeof nothing {
    const hass = this.hassNow;
    if (hass === undefined || this.icons === undefined) return nothing;
    let doc = cardDocs.get(menu);
    if (doc === undefined) {
      doc = menuDocument(menu);
      cardDocs.set(menu, doc);
    }
    const pages = on === undefined ? undefined : pagesDocumentFor(library, on.ownerId);
    return html`<wa-menu-thumbs .hass=${hass} .icons=${this.icons} .tick=${this.iconsTick} .menus=${doc}
      .pages=${pages} .screen=${PIC_SCREEN} .height=${height} menu=${menu.unit}></wa-menu-thumbs>`;
  }

  // ── the board ──────────────────────────────────────────────────────────

  private renderBoardOf(library: Library, devices: readonly LinkDevice[], sections: BoardSection[], focus?: string): TemplateResult {
    const waiting = this.waiting(library);
    return renderBoard({
      label: "Menus on each device",
      thing: "Menu",
      columns: devices.map((device) => ({
        device, color: this.colorOf(device.ownerId),
        count: MENU_UNITS.filter((u) => menuFor(library, device.ownerId, u) !== undefined).length,
        ...(waiting.has(device.ownerId) ? { blocked: boardColumnBlock(device.appVersion, menusWaitText(device.appVersion, device.phoneMoves)) } : {}),
      })),
      ...(focus === undefined ? {} : { focus }),
      onFocus: (ownerId) => this.setFocus(ownerId),
      wide: this.roomy.wide,
      focusTitle: (d) => `Show the menus ${d.name} uses first`,
      sections,
      ...(this.embedded ? {} : {
        legend: { round: true, tick: "The menu that device uses", focus: "See a device's menus first", saves: "Saves at once, with Undo" },
      }),
    });
  }

  /** The board on every device: Anywhere menus, then Entity quick menus, a
   * row each, a round dot per device. */
  private renderBoardAll(library: Library, devices: readonly LinkDevice[]): TemplateResult {
    const shown = shownMenus(library, this.search, devices);
    const waiting = this.waiting(library);
    return this.renderBoardOf(library, devices, menuSections(shown).map(({ unit, menus }) => ({
      key: unit, title: MENU_SECTION_TITLES[unit], count: menus.length, hint: MENUS_BOARD_HINT,
      rows: menus.map((menu) => this.boardRow(library, menu, devices, waiting)),
      empty: menusEmptyText(devices, this.search, waiting, this.makeHint),
    })));
  }

  /**
   * One menu's row: its picture, name and slot count, then a round dot per
   * device. A dot not taken says which menu it replaces there. A menu no
   * device uses has Delete after its name.
   */
  private boardRow(library: Library, menu: LibraryMenu, devices: readonly LinkDevice[], waiting: ReadonlySet<string>, focus?: LinkDevice): BoardRow {
    const input = this.ticksInput(library, menu, devices, waiting);
    const cells = tickChips(input).map((chip): BoardCell => {
      // A watch that cannot move yet: a dash, not a dot that reads as free.
      if (!chip.on && !chip.busy && waiting.has(chip.ownerId)) return { dashTitle: chip.title };
      const now = chip.on ? undefined : menuFor(library, chip.ownerId, menu.unit);
      const title = now === undefined || chip.next === undefined ? chip.title : `${chip.title.replace(/\.$/, "")}. Replaces ${now.name} there.`;
      return { chip: { ...chip, title }, onPick: () => this.tick(menu, chip.ownerId, chip.next !== false) };
    });
    const opensOn = focus !== undefined && menu.owners.some((o) => sameId(o, focus.ownerId)) ? focus : openMenuDevice(menu, devices);
    const compact = boardDensity() === "compact";
    const row: BoardRow = {
      key: menu.id, name: menu.name, detail: menuDetail(menu),
      picture: renderMenuRowPicture({
        menu, hass: this.hassNow, icons: this.icons, tick: this.iconsTick, onReady: () => this.requestUpdate(), height: compact ? COMPACT_PICTURE_PX : this.roomy.size(BOARD_PICTURE_H),
        ...(menu.unit === "anywhere" && opensOn !== undefined ? { pages: pagesDocumentFor(library, opensOn.ownerId) } : {}),
      }),
      openTitle: libraryEditTitle(menu.name),
      onOpen: () => this.open(menu),
      cells,
      ...(focus !== undefined && !menu.owners.some((o) => sameId(o, focus.ownerId)) ? { dim: true } : {}),
      ...(input.note === undefined ? {} : { note: { text: input.note, kind: "warn" as const } }),
      peek: () => ({ picture: this.renderThumb(library, menu, opensOn, PIC_H), where: usedByText(menu, devices) }),
    };
    const more: BoardMenuItem[] = [{ label: "Open", onPick: () => this.open(menu) }];
    // Duplicate, on a focused device sharing this menu with another: a copy
    // only it uses from now on (`library/menus/copy`). It was the device
    // Menus screen's "Duplicate" (plan step 4).
    const shared = focus !== undefined && menu.owners.some((o) => sameId(o, focus.ownerId)) && menu.owners.some((o) => !sameId(o, focus.ownerId));
    if (shared && focus !== undefined) {
      const busy = this.copying !== undefined;
      more.push({
        label: busy ? "Duplicating…" : `Duplicate for ${focus.name}`, disabled: busy, title: duplicateMenuTitle(menu.name, focus.name),
        onPick: () => void this.duplicate(menu, focus),
      });
    }
    row.more = more;
    row.actions = this.renderDeleteButton(menu, "bd-act danger");
    if (this.deleteAsk === menu.id) row.under = this.renderDeleteAsk(menu, devices);
    return row;
  }

  /**
   * A focused device: the menus it uses first, one of each kind, then the
   * library's other menus, dimmed. A dot in its column moves it to that
   * menu.
   */
  private renderFocus(library: Library, device: LinkDevice, devices: readonly LinkDevice[]): TemplateResult {
    const waiting = this.waiting(library);
    const used = MENU_UNITS.map((u) => menuFor(library, device.ownerId, u)).filter((m): m is LibraryMenu => m !== undefined && menuMatches(m, this.search, devices));
    const rest = restMenus(library, device.ownerId, this.search, devices);
    const names = MENU_UNITS.map((u) => menuFor(library, device.ownerId, u)?.name).filter((n): n is string => n !== undefined);
    return html`${renderFocusBanner({
        device, color: this.colorOf(device.ownerId),
        text: names.length === 0 ? "uses no menu yet" : `uses ${joinWords(names)}`,
        ...(this.onOpenScreen === undefined ? {} : { onOwn: (screen: DeviceOwnScreen) => this.onOpenScreen?.(device.ownerId, device.kind, screen) }),
        onAll: () => this.setFocus(undefined),
      })}
      ${this.renderBoardOf(library, devices, [
        { key: "on", title: onDeviceTitle(device), count: used.length, hint: `One of each kind. Untick one to go back to the standard menu.`,
          rows: used.map((menu) => this.boardRow(library, menu, devices, waiting, device)),
          empty: noMenuText(device, this.search, waiting.has(device.ownerId)) },
        { key: "rest", title: restTitle(device), count: rest.length, hint: `Tick its box under ${device.name} to use it there.`,
          rows: rest.map((menu) => this.boardRow(library, menu, devices, waiting, device)),
          empty: this.search.trim() === "" ? `${device.name} uses every menu in your home.` : "No other menu has that name." },
      ], device.ownerId)}`;
  }

  static override styles = [listTabStyles, libraryListStyles, libraryTicksStyles, rowPictureStyles, newItemDialogStyles, boardStyles, boardStackStyles, deviceTabsStyles, teachStyles, menuDevicesStyles, css`
    .am-teach { margin: 0 0 16px; }
    .am-teach-note { margin: 0 0 6px; font-size: 12.5px; color: var(--wa-muted); }
    :host([embedded]) { position: relative; }
    /* On the board the device heads are what stays on screen, right under
       the tab bar, so the tool row scrolls away (\`.bd-pin\`). */
    .ap-page { --bd-pin-top: calc(-1 * var(--ap-top, 0px)); }
    /* The head: the title and lead, then the search and New menu at the
       right (mock "Menus tab"). */
    .am-head-acts { display: flex; align-items: center; gap: 8px; flex: 0 1 auto; min-width: 0; margin-left: auto; }
    .am-search { flex: 0 1 260px; min-width: 150px; }
    .am-head-acts .am-new-btn { margin-left: 0; }
    .am-surface { display: flex; flex-direction: column; gap: 16px; margin-top: 14px; }
    /* One tool row: Cards or Board, then the device chips. */
    /* The chips drop to a line of their own when less than 320px is left
       beside the view switch, as on a phone, where they had squeezed to a
       sliver between the switch and the amber chip. */
    .am-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; min-width: 0; }
    .am-tools .bd-view { padding: 3px; border-radius: 11px; }
    .am-tools .bd-view-opt { height: 28px; padding: 0 11px; border-radius: 8px; font-size: 12.5px; }
    .am-tools .bd-view-opt.on {
      background: light-dark(#d2eee7, #28443f); color: light-dark(#14594a, #b7f6e4);
    }
    .am-tabs { flex: 1 1 320px; min-width: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    /* The amber "not on a device" chip goes under them when the chips
       would keep less than 300px. */
    .am-chips {
      flex: 1 1 300px; min-width: 0; display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none;
      -webkit-mask: linear-gradient(90deg, #000 92%, transparent); mask: linear-gradient(90deg, #000 92%, transparent);
    }
    .am-chips::-webkit-scrollbar { display: none; }
    .am-chip {
      flex: none; display: inline-flex; align-items: center; gap: 7px; height: 32px; padding: 0 12px 0 10px; border-radius: 999px;
      border: 1px solid var(--wa-line); background: var(--wa-card); color: var(--wa-muted);
      font: inherit; font-size: 12.5px; white-space: nowrap; cursor: pointer;
    }
    .am-chip:hover:not(.on) { background: var(--wa-hover); }
    .am-chip:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .am-chip-dot { width: 9px; height: 9px; border-radius: 50%; background: var(--dc, var(--wa-muted)); }
    .am-chip-n { font-weight: 500; color: var(--wa-muted); font-variant-numeric: tabular-nums; }
    .am-chip.on { background: light-dark(#d2eee7, #28443f); border-color: transparent; color: light-dark(#14594a, #b7f6e4); font-weight: 600; }
    .am-chip.on .am-chip-n { color: inherit; opacity: .8; }
    .am-chip.amber { border-color: var(--wa-amber-line); color: var(--wa-amber); }
    .am-chip.amber.on { background: var(--wa-amber-bg); border-color: var(--wa-amber-line); }
    .am-body { display: flex; flex-direction: column; gap: 22px; min-width: 0; }
    .am-foot { margin: 0; font-size: 12px; color: var(--wa-muted); }
    /* The two sections, Anywhere menus and Entity quick menus, each under
       a head in its own color: an icon square, the title, the count and when
       its menus open, then a thin line. */
    .am-section { display: flex; flex-direction: column; gap: 12px; }
    .am-ghead { display: flex; align-items: center; gap: 11px; padding: 0 2px; }
    .am-ghead-ic {
      flex: none; display: grid; place-items: center; width: 28px; height: 28px; border-radius: 8px;
      background: var(--h); color: #fff; box-shadow: inset 0 1px 0 rgb(255 255 255 / .22);
    }
    .am-ghead-ic svg { width: 16px; height: 16px; }
    .am-section-title { margin: 0; font-size: 15px; font-weight: 620; color: var(--wa-ink); }
    .am-section-n { font-size: 13px; color: var(--wa-muted); white-space: nowrap; }
    .am-ghead-line { flex: 1; min-width: 12px; height: 1px; background: linear-gradient(90deg, color-mix(in srgb, var(--h) 45%, transparent), transparent); }
    /* The cards: the ring on a dotted ground, then the name and slot count,
       then the devices as dots and a chevron. The whole card opens it. */
    .am-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; align-items: start; }
    .am-card {
      --md-ring: var(--wa-card);
      position: relative; z-index: 1; display: flex; flex-direction: column; min-width: 0; overflow: visible;
      border: 1px solid var(--wa-line); border-radius: 20px; background: var(--wa-card); box-shadow: var(--wa-shadow-card, none);
      cursor: pointer; transition: border-color .12s ease-out;
    }
    .am-card:hover { border-color: color-mix(in srgb, var(--wa-ink) 34%, var(--wa-card)); }
    .am-card.over { z-index: 6; }
    .am-card.none { border-style: dashed; }
    .am-well {
      position: relative; display: grid; place-items: center; height: 212px; overflow: hidden; border-radius: 19px 19px 0 0;
      border-bottom: 1px solid var(--wa-line);
      background:
        radial-gradient(circle, color-mix(in srgb, var(--wa-ink) 9%, transparent) .8px, transparent 1px) center / 16px 16px,
        radial-gradient(ellipse at 50% 30%, var(--wa-card), var(--wa-bg) 80%);
    }
    .am-pic { display: grid; place-items: center; width: 100%; }
    .am-pic wa-menu-thumbs { flex: none; width: 100%; }
    .am-del { position: absolute; top: 10px; right: 10px; }
    .am-card:hover .ap-del, .am-card:focus-within .ap-del, .am-card.asking .ap-del { opacity: 1; }
    .am-meta { display: grid; gap: 7px; padding: 11px 14px 12px; min-width: 0; }
    .am-open {
      display: flex; align-items: baseline; gap: 8px; min-width: 0; padding: 0; border: 0; background: none;
      color: inherit; font: inherit; text-align: left; cursor: pointer;
    }
    .am-open .ap-name { font-size: 14.5px; font-weight: 620; letter-spacing: -.01em; }
    .am-open .ap-detail { margin-left: auto; flex: none; font-size: 12px; }
    .am-open:focus-visible { outline: none; box-shadow: var(--wa-ring); border-radius: 6px; }
    .am-card:hover .am-open .ap-name { text-decoration: underline; text-underline-offset: 2px; }
    .am-on-w { position: relative; display: flex; align-items: center; gap: 8px; min-width: 0; }
    .am-on {
      display: inline-flex; align-items: center; gap: 8px; min-width: 0; height: 26px; margin: 0 0 0 -6px; padding: 0 8px 0 6px;
      border: 0; border-radius: 999px; background: none; color: var(--wa-muted); font: inherit; font-size: 12.5px; cursor: pointer;
    }
    .am-on:hover, .am-on.open { background: var(--wa-hover); }
    .am-on:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .am-on-t { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .am-card.none .am-on-t { color: var(--wa-amber); }
    .am-on-note { display: inline-flex; color: var(--wa-need); }
    .am-on-note svg { width: 13px; height: 13px; }
    .am-go { margin-left: auto; display: inline-flex; color: var(--wa-muted); }
    .am-go svg { width: 14px; height: 14px; }
    .am-pop { position: absolute; z-index: 8; left: -8px; top: calc(100% + 6px); }
    .am-ask-w { padding: 0 12px 12px; cursor: default; }
    @media (max-width: 600px) {
      .am-head-acts { flex: 1 1 100%; }
      .am-search { flex: 1 1 auto; }
      .am-grid { grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 10px; }
      .am-pop { left: auto; right: -8px; }
    }
    /* "+ New menu", at the right of the tab's head, beside the lead. */
    .am-new-btn {
      display: inline-flex; align-items: center; gap: 5px; margin-left: auto; height: 30px; padding: 0 11px; border-radius: 999px;
      border: 1px solid transparent; background: var(--wa-primary-bg); color: var(--wa-primary-ink);
      font: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer; flex: none;
    }
    .am-new-btn svg { width: 13px; height: 13px; }
    .am-new-btn:hover:not(:disabled), .am-new-btn.on { filter: brightness(1.1); }
    .am-new-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .am-new-btn:disabled { opacity: .45; cursor: default; }
    .am-new-acts { display: inline-flex; gap: 6px; flex: none; }
    .am-btn {
      display: inline-flex; align-items: center; gap: 5px; height: 28px; padding: 0 10px; border-radius: 999px;
      border: 1px solid var(--wa-line-strong); background: var(--wa-panel, var(--wa-card)); color: var(--wa-ink);
      font: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer;
    }
    .am-btn svg { width: 13px; height: 13px; }
    .am-btn:hover:not(:disabled) { background: var(--wa-hover); }
    .am-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .am-btn:disabled { opacity: .45; cursor: default; }
    .am-btn.primary { background: var(--wa-primary-bg); color: var(--wa-primary-ink); border-color: transparent; }
    .am-btn.danger {
      color: var(--error-color, #b42318);
      border-color: color-mix(in srgb, var(--error-color, #b42318) 45%, var(--wa-line));
      background: color-mix(in srgb, var(--error-color, #b42318) 10%, var(--wa-panel, var(--wa-card)));
    }
  `];
}

if (!customElements.get("wa-all-menus")) customElements.define("wa-all-menus", WaAllMenus);

declare global {
  interface HTMLElementTagNameMap {
    "wa-all-menus": WaAllMenus;
  }
}
