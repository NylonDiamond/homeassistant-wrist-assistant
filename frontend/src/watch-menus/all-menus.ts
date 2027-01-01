// The Menus tab: every menu of the home's library, one card each, as the
// Pages tab lists pages (`watch-pages/all-pages.ts`), in two sections:
// Anywhere menus, then Entity quick menus (mock frame 1c).
//
// The library is read once, through the library store every tab and editor
// shares (`library/store.ts`). A card (`library/card.ts`) is a library menu:
// its ring on a watch's screen, its name and slot count, then the devices that
// use it. A press on them opens a small list on the card, a box per device
// (`menu-device-pick.ts`): a device uses one menu of each kind, so ticking one
// has it use this menu from now on, and unticking one sends it back to the
// standard menu. The whole card opens its menu in the menu editor. A menu no
// device uses can be deleted from its ···. "New menu" makes a menu no device
// uses yet, the app's own Anywhere menu or Entity quick menu
// (`library/menus/create`); its card shows with no device ticked, and a tick
// puts it on a device. Nothing here saves a device's menus record.
//
// "Who has what" draws the Pages tab's board (`library/board.ts`): a row per
// menu, in two sections, a column per device and a round dot where the device
// uses the menu. Picking another dot moves the device to that menu, like a
// radio button. A column's head opens that device's own page. The panel loads
// this file the first time the tab opens (`all-menus-hook.ts`).

import { LitElement, css, html, nothing, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import type { HassLike, OwnerSummary } from "../ha-api.js";
import { deviceColor, deviceColorsCache } from "../device-colors.js";
import { LIBRARY_UNSUPPORTED_TEXT, type MenuUnit } from "../library/client.js";
import { MENU_UNITS } from "../library/client.js";
import { UNDO_AFTER_TEXT } from "../delete-later.js";
import { type Library, type LibraryMenu, hasItem, holdsRecord, libraryMenus, menuDocument, menuFor, pagesDocumentFor, sameId } from "../library/model.js";
import { renderMenuRowPicture, rowPictureStyles } from "../library/row-picture.js";
import { LibraryController } from "../library/store.js";
import { type CardGrid, cardGrid, cardGridStyle, libraryCardStyles, libraryToolsStyles, renderLibraryCard } from "../library/card.js";
import { newItemDialogStyles, openNewItemDialog, renderNewItemDialog } from "../library/new-dialog.js";
import { type BoardCell, type BoardMenuItem, type BoardRow, type BoardSection, COMPACT_PICTURE_PX, type ListView,
  WideWatch, boardColumnBlock, boardDensity, boardStyles, noteViewPick, phoneView, renderBoard, renderDensitySwitch, renderViewSwitch, setBoardDensity } from "../library/board.js";
import { type TicksInput, libraryTicksStyles, tickChips } from "../library/ticks.js";
import { type IconProvider, REFERENCE_CASE } from "../renderer.js";
import { renderTeachCard, teachStyles } from "../teach-loop.js";
import { uiIcon } from "../ui-icons.js";
import { newPageAsked, pickShelf, shelfPicked, takeNewPageAsked } from "../library/device-tabs.js";
import { libraryEditTitle } from "../watch-pages/all-pages-model.js";
import { mayAddFirst, mayMakeFirst, renderLibraryWaitOuts } from "../move-wait-out.js";
import { libraryListStyles } from "../watch-pages/library-list-styles.js";
import { listTabStyles } from "../watch-pages/list-tab-styles.js";
import { type LinkDevice, type PagesRecordFacts, awaitingMove, joinWords, linkDevicesOf } from "../watch-pages/devices.js";
import type { WatchPagesNote } from "../watch-pages/save-note.js";
import {
  MENU_SECTION_TITLES,
  MENUS_BOARD_HINT,
  newMenuAdminText,
  newMenuFullText,
  makeFirstMenuText,
  duplicateMenuTitle,
  duplicatedMenuText,
  menuDetail,
  menuSections,
  menusDirtyText,
  menusEmptyText,
  menusWaitText,
  menuInUseText,
  newMenuMadeText,
  newMenuName,
  newMenuSections,
  openMenuDevice,
  shownMenus,
} from "./all-menus-model.js";
import { copyMenuName } from "../watch-pages/library-editing.js";
import { keptWatchMenusDraft } from "./draft.js";
import "./menu-thumbs.js";
import { menuDeviceRows, menuDevicesStyles, renderMenuDevicesList } from "./menu-device-pick.js";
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
  /** Open a device's own page, at its menus. */
  @property({ attribute: false }) onDevice?: (ownerId: string) => void;
  /** What the search in the top bar holds. */
  @property({ attribute: false }) searchText = "";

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
  /** The card whose ··· is open. */
  @state() private cardMenu?: string;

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

  /** A press outside a card's open list of devices or ··· closes it. */
  private onWindowPointerDown = (e: PointerEvent): void => {
    if (this.devicesOpen === undefined && this.cardMenu === undefined) return;
    const inside = (cls: string) => e.composedPath().some((n) => n instanceof HTMLElement && n.classList.contains(cls));
    if (!inside("ap-on-w")) this.devicesOpen = undefined;
    if (!inside("ap-menu-w")) this.cardMenu = undefined;
  };

  /** Whether this tab is wide enough for big row pictures. */
  private roomy = new WideWatch(this, true);

  private colorsFor = deviceColorsCache();

  /** A device's color (`device-colors.ts`), the one it wears on every tab. */
  private colorOf = (ownerId: string): string | undefined => deviceColor(this.colorsFor(this.owners), ownerId);

  /** Every device that uses menus. */
  private get devices(): LinkDevice[] {
    return linkDevicesOf(this.owners, this.phones);
  }


  /** Pictures or Who has what, as last picked. */
  private get view(): ListView {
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

  /** Pictures or Who has what, remembered. */
  private setView(view: ListView): void {
    noteViewPick("menus", view);
    keepView({ view });
    this.requestUpdate();
  }

  /** Open a menu in the one editor, the library's, whichever devices use
   * it. */
  private open(menu: LibraryMenu): void {
    this.onOpenLibrary?.(menu.id);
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

  /** The device New menu was asked for on (its own page's New menu), while
   * it has room: a menu of a kind it does not use yet, which it uses from then
   * on. Anyone who manages the device may. */
  @state() private newOn?: string;
  private get makesOn(): LinkDevice | undefined {
    const device = this.devices.find((d) => sameId(d.ownerId, this.newOn));
    return device !== undefined && this.usedUnits(device).length < MENU_UNITS.length ? device : undefined;
  }

  /** New menu asked for on a device's page: its form, once the library and
   * the devices are read. */
  protected override updated(): void {
    const asked = newPageAsked("menus");
    if (asked === undefined || this.lib.library === undefined || !this.devices.some((d) => sameId(d.ownerId, asked))) return;
    takeNewPageAsked();
    this.newForm = undefined;
    this.newOn = asked;
    if (this.mayMake || this.makesOn !== undefined) this.toggleNew();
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

  /** Close New menu's form. The next one is for no device, as the button
   * says, but for someone who may only make a device's own first menu. */
  private closeNew(): void {
    this.newForm = undefined;
    if (this.mayMake) this.newOn = undefined;
  }

  /** Open New menu's form, or close it. */
  private toggleNew(): void {
    if (this.newForm?.busy) return;
    if (this.newForm !== undefined) {
      this.closeNew();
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
   * device moves off its menu. Asked for on a device's page it is that
   * device's first menu of the kind instead (`makesOn`).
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
    const on = this.newOn;
    this.closeNew();
    // Straight into the new menu, in the library.
    if (this.onOpenLibrary !== undefined) {
      this.onOpenLibrary(made.reply.id, on);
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
      this.closeNew();
    } else if (this.cardMenu !== undefined) {
      e.preventDefault();
      this.cardMenu = undefined;
    } else if (this.deleteAsk !== undefined) {
      e.preventDefault();
      this.deleteAsk = undefined;
    }
  };

  // ── drawing ────────────────────────────────────────────────────────────

  protected override render(): TemplateResult {
    const devices = this.devices;
    if (devices.length === 0 && !this.ownersReady) return html`<div class="ap-page"><div class="ap-wrap"><p class="ap-empty">Loading…</p></div></div>`;
    const library = this.lib.library;
    const readState = this.lib.readState;
    const view = this.view;
    const reading = readState === "unsupported" ? LIBRARY_UNSUPPORTED_TEXT : readState === "failed" ? (this.lib.store?.readError ?? "Could not read the library.") : "Reading the menus…";
    const stale = library !== undefined && readState === "failed";
    return html`<div class="ap-page"><div class="ap-wrap am-wrap">
      <div class="ap-head">
        <h1>Menus</h1>
        ${library === undefined ? nothing : this.renderNewButton()}
      </div>
      ${this.newForm === undefined ? nothing : this.renderNewDialog(this.newForm)}
      ${this.newNote === undefined ? nothing : html`<p class="lt-line ${this.newNote.kind}" role="status">${this.newNote.text}</p>`}
      ${stale ? html`<p class="ap-warn" role="status">Could not read the library again: ${this.lib.store?.readError ?? ""} It shows as last read.</p>` : nothing}
      ${library === undefined ? nothing : renderLibraryWaitOuts(this.hassNow, this.owners, library, "menus")}
      ${library !== undefined && devices.length > 0 && libraryMenus(library).length === 0 ? this.renderTeach() : nothing}
      <div class="am-surface ${view === "board" ? "on-board" : "on-cards"}" role="region" aria-label="Your menus">
        ${this.renderTools(view, library)}
        <div class="am-body" id=${view === "cards" ? "pk-tabpanel" : nothing} role=${view === "cards" ? "tabpanel" : nothing}>
          ${library === undefined ? html`<p class="ap-empty">${reading}</p>`
            : devices.length === 0 ? html`<p class="ap-empty">${menusEmptyText(devices, this.searchText)}</p>`
            : view === "cards" ? this.renderSections(library, devices)
            : this.renderBoardAll(library, devices)}
        </div>
      </div>
    </div></div>`;
  }

  /** Pictures: the menus in two groups, Anywhere menus first, each under its
   * name, how many and when it opens. */
  private renderSections(library: Library, devices: readonly LinkDevice[]): TemplateResult {
    const shown = this.shown(library, devices);
    const waiting = this.waiting(library);
    const width = this.roomy.width || 1100;
    return html`${menuSections(shown).map(({ unit, menus }) => {
      const grid = cardGrid("watch", width - (width <= 640 ? 32 : 72), menus.length);
      return html`<section class="lt-group" aria-labelledby=${`am-section-${unit}`}>
        <h2 class="lt-group-h" id=${`am-section-${unit}`}>${MENU_SECTION_TITLES[unit]} <small>${menus.length}</small><em>${MENU_SECTION_WHEN[unit]}</em></h2>
        ${menus.length === 0 ? html`<p class="ap-empty">${menusEmptyText(devices, this.searchText, waiting, this.makeHint)}</p>`
          : html`<div class="ap-grid" role="list" style=${cardGridStyle(grid)}>${repeat(menus, (m) => m.id, (menu, i) => this.renderCard(library, menu, devices, waiting, grid, i))}</div>`}
      </section>`;
    })}`;
  }

  /** Before the home's first menu: a small watch playing how a tile's menu
   * and the Anywhere menu open, with the three kinds (`teach-loop.ts`). */
  private renderTeach(): TemplateResult {
    return html`<div class="am-teach">${renderTeachCard("menus", {
      note: html`<p class="am-teach-note">Until you make one, each watch uses its starting menus.</p>`,
      actions: this.mayMake ? html`<button type="button" class="lt-new" ?disabled=${this.newForm?.busy === true} @click=${() => this.toggleNew()}>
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
    return html`<button type="button" class="lt-new ${open ? "on" : ""}" aria-expanded=${open ? "true" : "false"}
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
      onClose: () => { if (!form.busy) this.closeNew(); },
    });
  }

  /** The tool row: which menus to list, then Compact or Large on the board,
   * and Pictures or Who has what. */
  private renderTools(view: ListView, library: Library | undefined): TemplateResult {
    return html`<div class="lt-tools">
      ${library === undefined ? nothing : this.renderFilters(library)}<span class="lt-right">
      ${view === "board" ? renderDensitySwitch(boardDensity(), (d) => { setBoardDensity(d); this.requestUpdate(); }) : nothing}
      ${renderViewSwitch(view, (v) => this.setView(v), "menus")}</span>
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

  /** A card (`library/card.ts`): the menu on a watch's screen, its name and
   * how many slots, then the devices that use it. A press on them opens the
   * list: ticking one moves that device here, unticking sends it back to its
   * standard menu. */
  private renderCard(library: Library, menu: LibraryMenu, devices: readonly LinkDevice[], waiting: ReadonlySet<string>, grid: CardGrid, index: number): TemplateResult {
    const input = this.ticksInput(library, menu, devices, waiting);
    const open = this.devicesOpen === menu.id;
    return renderLibraryCard({
      key: menu.id, name: menu.name, detail: menuDetail(menu), title: libraryEditTitle(menu.name), grid, index, owners: menu.owners, devices,
      picture: html`<div class="am-pic">${this.renderThumb(library, menu, openMenuDevice(menu, devices), grid.height - 28)}</div>`,
      onOpen: () => this.open(menu),
      devicesOpen: open, devicesTitle: `Which devices use ${menu.name}`,
      onDevices: () => { this.devicesOpen = open ? undefined : menu.id; this.cardMenu = undefined; },
      devicesList: () => renderMenuDevicesList({
        rows: menuDeviceRows(input),
        ...(input.note === undefined ? {} : { note: input.note }),
        onPick: (ownerId, on) => this.tick(menu, ownerId, on),
      }),
      ...(input.note === undefined ? {} : { note: { text: input.note, ok: false } }),
      more: [...this.menuMore(menu, devices), { label: "Delete…", danger: true, onPick: () => { this.deleteAsk = menu.id; } }],
      moreOpen: this.cardMenu === menu.id,
      onMore: (on) => { this.cardMenu = on ? menu.id : undefined; this.devicesOpen = undefined; },
      ...(this.deleteAsk === menu.id ? { ask: this.renderDeleteAsk(menu, devices) } : {}),
    });
  }

  /** What a menu's ··· has, on its card and on its row: Open, and Duplicate
   * for a device sharing it with another, a copy only that device uses from
   * then on (`library/menus/copy`). */
  private menuMore(menu: LibraryMenu, devices: readonly LinkDevice[]): BoardMenuItem[] {
    const more: BoardMenuItem[] = [{ label: "Open", onPick: () => this.open(menu) }];
    const users = devices.filter((d) => menu.owners.some((o) => sameId(o, d.ownerId)));
    const busy = this.copying !== undefined;
    if (users.length > 1) for (const device of users) {
      more.push({
        label: busy ? "Duplicating…" : `Duplicate for ${device.name}`, disabled: busy, title: duplicateMenuTitle(menu.name, device.name),
        onPick: () => void this.duplicate(menu, device),
      });
    }
    return more;
  }

  /** Delete, after a board row's name:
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

  private renderBoardOf(library: Library, devices: readonly LinkDevice[], sections: BoardSection[]): TemplateResult {
    const waiting = this.waiting(library);
    return renderBoard({
      label: "Menus on each device",
      thing: "Menu",
      columns: devices.map((device) => ({
        device, color: this.colorOf(device.ownerId),
        count: MENU_UNITS.filter((u) => menuFor(library, device.ownerId, u) !== undefined).length,
        ...(waiting.has(device.ownerId) ? { blocked: boardColumnBlock(device.appVersion, menusWaitText(device.appVersion, device.phoneMoves)) } : {}),
      })),
      onDevice: (ownerId) => this.onDevice?.(ownerId),
      wide: this.roomy.wide,
      deviceTitle: (d) => `See the menus ${d.name} uses`,
      sections,
      legend: { round: true, tick: "The menu that device uses", device: "See a device's menus", saves: "Saves at once, with Undo" },
    });
  }

  /** The menus the filter and the search leave. */
  private shown(library: Library, devices: readonly LinkDevice[]): LibraryMenu[] {
    return shownMenus(library, this.searchText, devices).filter((m) => !shelfPicked("menus") || m.owners.length === 0);
  }

  /** Every menu, or the ones no device uses. */
  private renderFilters(library: Library): TemplateResult {
    const shelf = shelfPicked("menus");
    const all = shownMenus(library, this.searchText, this.devices);
    const shelved = all.filter((m) => m.owners.length === 0).length;
    const pill = (none: boolean, label: string, count: number) => html`<button type="button" class="lt-pill ${none === shelf ? "on" : ""}" aria-pressed=${none === shelf ? "true" : "false"}
      @click=${() => { pickShelf("menus", none); this.deleteAsk = undefined; this.requestUpdate(); }}>${label}<small>${count}</small></button>`;
    return html`<div class="lt-pills" role="group" aria-label="What to list">${pill(false, "All", all.length)}${shelf || libraryMenus(library).some((m) => m.owners.length === 0) ? pill(true, "Not on a device", shelved) : nothing}</div>`;
  }

  /** The board on every device: Anywhere menus, then Entity quick menus, a
   * row each, a round dot per device. */
  private renderBoardAll(library: Library, devices: readonly LinkDevice[]): TemplateResult {
    const shown = this.shown(library, devices);
    const waiting = this.waiting(library);
    return this.renderBoardOf(library, devices, menuSections(shown).map(({ unit, menus }) => ({
      key: unit, title: MENU_SECTION_TITLES[unit], count: menus.length, hint: MENUS_BOARD_HINT,
      rows: menus.map((menu) => this.boardRow(library, menu, devices, waiting)),
      empty: menusEmptyText(devices, this.searchText, waiting, this.makeHint),
    })));
  }

  /**
   * One menu's row: its picture, name and slot count, then a round dot per
   * device. A dot not taken says which menu it replaces there. A menu no
   * device uses has Delete after its name.
   */
  private boardRow(library: Library, menu: LibraryMenu, devices: readonly LinkDevice[], waiting: ReadonlySet<string>): BoardRow {
    const input = this.ticksInput(library, menu, devices, waiting);
    const cells = tickChips(input).map((chip): BoardCell => {
      // A watch that cannot move yet: a dash, not a dot that reads as free.
      if (!chip.on && !chip.busy && waiting.has(chip.ownerId)) return { dashTitle: chip.title };
      const now = chip.on ? undefined : menuFor(library, chip.ownerId, menu.unit);
      const title = now === undefined || chip.next === undefined ? chip.title : `${chip.title.replace(/\.$/, "")}. Replaces ${now.name} there.`;
      return { chip: { ...chip, title }, onPick: () => this.tick(menu, chip.ownerId, chip.next !== false) };
    });
    const opensOn = openMenuDevice(menu, devices);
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
      ...(input.note === undefined ? {} : { note: { text: input.note, kind: "warn" as const } }),
      peek: () => ({ picture: this.renderThumb(library, menu, opensOn, PIC_H), where: usedByText(menu, devices) }),
    };
    row.more = this.menuMore(menu, devices);
    row.actions = this.renderDeleteButton(menu, "bd-act danger");
    if (this.deleteAsk === menu.id) row.under = this.renderDeleteAsk(menu, devices);
    return row;
  }

  static override styles = [listTabStyles, libraryListStyles, libraryTicksStyles, rowPictureStyles, newItemDialogStyles, boardStyles, teachStyles, menuDevicesStyles, libraryToolsStyles, libraryCardStyles, css`
    .am-teach { margin: 0 0 16px; }
    .am-teach-note { margin: 0 0 6px; font-size: 12.5px; color: var(--wa-muted); }
    /* On the board the device heads are what stays on screen, right under
       the tab bar, so the tool row scrolls away (\`.bd-pin\`). */
    .ap-page { --bd-pin-top: calc(-1 * var(--ap-top, 0px)); }
    .am-surface { display: flex; flex-direction: column; gap: 22px; min-width: 0; }
    .am-body { display: flex; flex-direction: column; gap: 32px; min-width: 0; }
    .am-pic { display: grid; place-items: center; width: 100%; }
    .am-pic wa-menu-thumbs { flex: none; width: 100%; }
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
