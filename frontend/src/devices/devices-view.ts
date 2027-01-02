// `wa-devices`: the Devices tab. Its front page is every device of the home as
// a live picture of its first page, in a box per person. A device pressed grows
// into its own page: what is on it in a list at the left, the device itself in
// the middle with the page picked, and its settings at the right (the panel's
// own, put in the `settings` slot). A strip over that page holds every device,
// so another is one press away and a page can be dropped on it.
//
// One element draws both, so the library, the pictures and what is picked are
// shared and the device can move from one to the other. What can be worked out
// without it is in `model.ts`, the pictures in `device-picture.ts`, New page in
// `new-page.ts` and the look in `devices-styles.ts`. Loaded by `hook.ts` the
// first time the tab opens.

import { LitElement, type PropertyValues, type TemplateResult, html, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import { offerUndo, sayDone } from "../delete-later.js";
import { deviceColor, deviceColorAt, deviceColorsCache } from "../device-colors.js";
import { deviceShape } from "../device-column.js";
import { type HassLike, type OwnerSummary, fetchWatchConfig } from "../ha-api.js";
import { type HomeMapDocument } from "../home-map/model.js";
import { homeMapRead } from "../home-map/store.js";
import { type DeviceKind, type LibraryKind, type LibraryListKind, MENU_UNITS } from "../library/client.js";
import { newPageAsked, takeNewPageAsked } from "../library/device-tabs.js";
import { type Library, type LibraryItem, type LibraryMenu, MENU_UNIT_TITLES, fitsDevice, hasItem, holdsRecord, itemsFor, libraryItem, libraryItems, menuFor, pageForKind, pagesDocumentFor, sameId } from "../library/model.js";
import { renderMenuRowPicture, renderPageRowPicture, renderStatusRowPicture, rowPictureStyles } from "../library/row-picture.js";
import { LibraryController } from "../library/store.js";
import { type TickChip, libraryTicksStyles, renderTickAsk, tickChips } from "../library/ticks.js";
import { newId } from "../model.js";
import { mayAddFirst, mayMakeFirst, renderMoveWaitOut } from "../move-wait-out.js";
import { ownPageKind } from "../page-kind.js";
import { phoneDrawsLight, phoneFrameStyles } from "../phone-frame.js";
import type { IconProvider } from "../renderer.js";
import { type UiIconName, uiIcon } from "../ui-icons.js";
import { watchFrameStyles } from "../watch-frame.js";
import { picksIO } from "../watch-pages/all-pages-io.js";
import { inOrder, movedOrder } from "../watch-pages/all-pages-model.js";
import { type PickChange, changeDevicePicks, onRecord, picksDirtyText } from "../watch-pages/all-pages-picks.js";
import { type LinkDevice, devicesWaitText, joinWords, linkDevicesOf, waitingEmptyText } from "../watch-pages/devices.js";
import { watchPageCopy } from "../watch-pages/edit.js";
import { keptWatchPagesDraft } from "../watch-pages/kept.js";
import { type UntickAsk, askUntick, tickItem } from "../watch-pages/library-editing-io.js";
import type { WatchPage } from "../watch-pages/model.js";
import { newPageSheetStyles } from "../watch-pages/new-page-sheet.js";
import type { OneLookPhotoLight } from "../watch-pages/one-look/glow.js";
import { PagePhotoStore } from "../watch-pages/page-photo-store.js";
import { PageTextStore } from "../watch-pages/page-text-store.js";
import { watchSkippedTileNames } from "../watch-pages/phone-tiles-model.js";
import { watchPagePreviewStyles } from "../watch-pages/preview.js";
import { watchCommandError } from "../watch-pages/save-note.js";
import { HOLD_SECONDS, reducedMotion } from "../watch-settings-demo.js";
import { SEED_MAY_LAND_EMPTY_TEXT, WAITING_FOR_WATCH_TEXT } from "../watch-settings.js";
import { keptStatusPagesDraft } from "../watch-status-pages/draft.js";
import { newStatusPage, nextStatusPageName } from "../watch-status-pages/model.js";
import { statusPagesViewStyles } from "../watch-status-pages/view.js";
import { type CompSpot, type PictureDevice, type PictureSources, deviceRatio, devicePictureStyles, renderCompOnDevice, renderEmptyDevice, renderMenuOnDevice, renderPageOnDevice, renderStatusOnDevice } from "./device-picture.js";
import { devicesStyles } from "./devices-styles.js";
import { DEVICE_LISTS, type DeviceListKind, type FrontDevice, type FrontPerson, type FrontPlace, allDevices, baseWidth, deviceById, frontFit, isQuiet, listWords, pagesWord, shortDeviceName, tinyNames, waitingDevices } from "./model.js";
import { NewPageFlow, type NewPageHost, waitingLinks } from "./new-page.js";
import { startRowDrag } from "./row-drag.js";
// Drawn by the panel, over the settings it puts here.
import "./who.js";

/** Pictures are drawn again at most this often for a new `hass`. */
const STATES_EVERY_MS = 2000;
/** How long a trash can waits for its second press. */
const TRASH_ASKS_MS = 4000;
/** Narrower than this, the three columns stand one above the other. */
export const NARROW_PX = 900;
/** From here on the side columns have room for bigger pictures. */
const WIDE_PX = 1640;

/** One complication or widget of a device, as the panel has it. */
export interface CompLine {
  key: string;
  name: string;
  /** What is special about it: "hidden". */
  detail: string;
  /** Its shape: the part of the table it is in. */
  type: { key: string; title: string; color: string; icon: UiIconName };
  /** The other devices that have it, by name. */
  others: readonly string[];
  spot: CompSpot;
  hidden?: boolean;
  picture: (width: number) => unknown;
  onEdit?: () => void;
  onRemove?: () => void;
}

/** The color of a device's model: the device's own, but for the grey one,
 * which would not stand out as a word. */
function modelColor(d: FrontDevice): string {
  return d.color === undefined || d.color === deviceColorAt(3) ? "light-dark(#4d7c0f, #a3e635)" : d.color;
}

/** What a tick puts on a device or takes off it. */
interface TickItem {
  kind: LibraryKind;
  id: string;
  name: string;
}

/** How wide a complication of each type is drawn in the table. */
const COMP_WIDTHS: Readonly<Record<string, number>> = { circular: 62, corner: 84, small: 72, large: 92, control: 72 };

/** A device's complications by their type, in the order they come. */
function compGroups(lines: readonly Line[]): { type: CompLine["type"]; lines: Line[] }[] {
  const groups = new Map<string, { type: CompLine["type"]; lines: Line[] }>();
  for (const line of lines) {
    if (line.comp === undefined) continue;
    const group = groups.get(line.comp.type.key);
    if (group === undefined) groups.set(line.comp.type.key, { type: line.comp.type, lines: [line] });
    else group.lines.push(line);
  }
  return [...groups.values()];
}

/** What the page asks of the panel. */
export interface DevicesActs {
  /** What is on show changed: the address follows, in its own history step
   * unless it only turned a page. False when it stays where it is: edits were
   * kept, or a save is waited for first. */
  onPlace: (place: FrontPlace, replace: boolean) => boolean;
  onEdit: (kind: LibraryKind, id: string, ownerId: string) => void;
  onNewMenu: (ownerId: string) => void;
  onNewComplication: (ownerId: string) => void;
  onPair: () => void;
  /** The device's own name; empty is the name it reports. Words when it could
   * not. */
  onRename: (ownerId: string, name: string) => Promise<string | undefined>;
  onRemove: (ownerId: string) => void;
  onCopyAddress: (ownerId: string) => void;
}

/** One line of a list. */
interface Line {
  id: string;
  name: string;
  detail: string;
  hidden: boolean;
  entry?: LibraryItem;
  menu?: LibraryMenu;
  comp?: CompLine;
}

type Popover =
  | { kind: "page" | "device"; from: DOMRect; back?: HTMLElement }
  | { kind: "ticks"; from: DOMRect; back?: HTMLElement; item: { kind: LibraryKind; id: string; name: string } };

export class WaDevices extends LitElement {
  @property({ attribute: false }) people: readonly FrontPerson[] = [];
  @property({ attribute: false }) owners: readonly OwnerSummary[] = [];
  /** The home keeps phone pages. */
  @property({ attribute: false }) phones = false;
  @property({ attribute: false }) place: FrontPlace = {};
  @property({ attribute: false }) icons?: IconProvider;
  @property({ attribute: false }) iconsTick = 0;
  /** A device's complications or widgets, in its order. */
  @property({ attribute: false }) comps?: (ownerId: string) => readonly CompLine[];
  /** A device's settings with what is changed and not yet saved, when the
   * panel has them open. */
  @property({ attribute: false }) behaviorOf?: (ownerId: string) => Readonly<Record<string, unknown>> | undefined;
  @property({ attribute: false }) acts?: DevicesActs;
  /** The panel's notes stand in the `notes` slot and the device's page gives
   * way to them (a device whose user is gone). */
  @property({ attribute: false }) stopped = false;
  @property({ attribute: false }) scope?: string;

  /** The element's own size, which everything is fitted to. */
  @state() private w = 0;
  @state() private h = 0;
  /** The room for the device in the middle. */
  @state() private stageW = 0;
  @state() private stageH = 0;
  /** How tall the boxes under it are: one row, or more where it is narrow. */
  @state() private placesH = 34;
  @state() private stripFit: "" | "short" | "tight" = "";
  @state() private pop?: Popover;
  /** The row whose trash can was pressed once. The second press takes it off. */
  @state() private trashAsks?: string;
  @state() private orderAsked?: { owner: string; kind: LibraryListKind; ids: string[] };
  @state() private busy = false;
  @state() private ask?: UntickAsk;
  @state() private note?: { owner: string; tone: "warn" | "err"; text: string };
  /** The strip's device a page just landed on, for its flash. */
  @state() private got?: string;

  private hassNow?: HassLike;
  private hassDrawnAt = 0;
  /** What was last on show on each device, for the way back to it. */
  private readonly spots = new Map<string, { list: DeviceListKind; id?: string; at: number }>();
  private readonly colors = deviceColorsCache();
  private readonly behaviors = new Map<string, Readonly<Record<string, unknown>> | null>();
  private watching?: ResizeObserver;
  private moved?: { rect: DOMRect; owner: string; to: "page" | "front" };
  private turning?: { dir: number; old: HTMLElement | undefined };
  private trashTimer?: number;
  /** A row is in hand: nothing is drawn until `done`. */
  private drag?: { done: Promise<void>; end: () => void };
  private dropDrag?: () => void;
  /** The save of the last order asked for, which the next one waits for. */
  private moving?: Promise<void>;
  private flipFrom?: Map<string, DOMRect>;
  private settingsSeen?: { owner: string; hold: unknown; style: unknown; dots: unknown; title: unknown };
  private keepShown = true;
  private photoTick = 0;

  private readonly lib = new LibraryController(this, () => this.hassNow, () => allDevices(this.people).map((d) => d.id));
  private readonly photos = new PagePhotoStore(() => this.hassNow, () => {
    this.photoTick += 1;
    this.requestUpdate();
  });
  private readonly photoUrl = (id: string): string | undefined => this.photos.url(id);
  private readonly photoSize = (id: string): { width: number; height: number } | undefined => this.photos.size(id);
  private readonly photoGlow = (id: string): OneLookPhotoLight | undefined => this.photos.glow(id);
  private readonly photoOn = (id: string): string | undefined => this.photos.onUrl(id);
  private readonly photoOnMask = (id: string): string | undefined => this.photos.onMask(id);
  private readonly texts = new PageTextStore(() => this.hassNow, () => this.requestUpdate());
  private readonly flow: NewPageFlow;

  constructor() {
    super();
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const el = this;
    const host: NewPageHost = {
      get hass() { return el.hassNow; },
      get store() { return el.lib.store; },
      get owners() { return el.owners; },
      get links() { return el.links; },
      get icons() { return el.icons; },
      get iconsTick() { return el.iconsTick; },
      get homeMap() { return el.homeMap; },
      colorOf: (id) => el.colorOf(id),
      redraw: () => el.requestUpdate(),
      onMade: (ownerId, pageId) => {
        if (!el.showing(ownerId)) return;
        el.keepShown = true;
        el.show(ownerId, "pages", pageId, true);
      },
      onUndone: () => el.requestUpdate(),
    };
    this.flow = new NewPageFlow(host);
  }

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

  // ── what is on show ────────────────────────────────────────────────────

  private get library(): Library | undefined {
    return this.lib.library;
  }

  private get links(): LinkDevice[] {
    return linkDevicesOf(this.owners, this.phones);
  }

  private get homeMap(): HomeMapDocument | null | undefined {
    return homeMapRead(this.hassNow, () => this.requestUpdate())?.doc;
  }

  private colorOf(ownerId: string): string | undefined {
    return deviceColor(this.colors(this.owners), ownerId);
  }

  private get device(): FrontDevice | undefined {
    return deviceById(this.people, this.place.owner);
  }

  /** The lists a device has: an iPhone in a home that keeps no phone pages has
   * its widgets alone. */
  private listsOf(d: FrontDevice): readonly DeviceListKind[] {
    return d.widgetsOnly === true || d.noPages !== undefined ? ["complications"] : DEVICE_LISTS;
  }

  private spotOf(d: FrontDevice): { list: DeviceListKind; id?: string; at: number } {
    let spot = this.spots.get(d.id);
    if (spot === undefined) this.spots.set(d.id, spot = { list: this.listsOf(d)[0]!, at: 0 });
    return spot;
  }

  /** Every line of one of a device's lists, in its order. */
  private linesOf(d: FrontDevice, list: DeviceListKind): Line[] {
    if (list === "complications") {
      return (this.comps?.(d.id) ?? []).map((comp) => ({ id: comp.key, name: comp.name, detail: comp.detail, hidden: comp.hidden === true, comp }));
    }
    const library = this.library;
    if (library === undefined) return [];
    if (list === "menus") {
      return MENU_UNITS.flatMap((unit) => {
        const menu = menuFor(library, d.id, unit);
        return menu === undefined ? [] : [{ id: menu.id, name: menu.name, detail: menu.name.trim().toLowerCase() === MENU_UNIT_TITLES[unit].toLowerCase() ? "" : MENU_UNIT_TITLES[unit], hidden: false, menu }];
      });
    }
    const moved = this.orderAsked;
    const asked = moved?.kind === list && sameId(moved.owner, d.id) ? moved.ids : undefined;
    return inOrder(itemsFor(library, d.id, list), asked).map((pick) => ({
      id: pick.id, name: pick.entry.name, hidden: pick.hidden, entry: pick.entry,
      detail: [pick.entry.detail, d.pad && pick.entry.deviceKind !== undefined ? (pick.entry.deviceKind === "ipad" ? "iPad" : "iPhone") : undefined, pick.hidden ? "hidden" : undefined].filter((x) => x).join(", "),
    }));
  }

  /** The line on show among `lines`, and where: the one picked, or what took
   * its place once it is gone. */
  private at(d: FrontDevice, lines: readonly Line[]): number {
    const spot = this.spotOf(d);
    const found = spot.id === undefined ? -1 : lines.findIndex((l) => sameId(l.id, spot.id));
    const at = found >= 0 ? found : Math.max(0, Math.min(spot.at, lines.length - 1));
    spot.at = at;
    return at;
  }

  /** Whether this device's page is on screen still, for work that ends after
   * somebody may have gone elsewhere. */
  private showing(ownerId: string): boolean {
    return this.isConnected && this.place.owner !== undefined && sameId(this.place.owner, ownerId);
  }

  /** Show one thing of a device, and say so to the panel. False when the panel
   * stays where it is. */
  private show(ownerId: string, list?: DeviceListKind, id?: string, replace = false): boolean {
    const d = deviceById(this.people, ownerId);
    if (d !== undefined && list !== undefined) {
      const spot = this.spotOf(d);
      if (spot.list !== list) this.spots.set(d.id, { list, at: 0, ...(id === undefined ? {} : { id }) });
      else if (id !== undefined) spot.id = id;
    }
    const spot = d === undefined ? undefined : this.spotOf(d);
    const place = { owner: ownerId, ...(spot === undefined ? {} : { list: spot.list, ...(spot.id === undefined ? {} : { item: spot.id }) }) };
    if (this.acts?.onPlace(place, replace) === false) return false;
    this.place = place;
    this.requestUpdate();
    return true;
  }

  private open(d: FrontDevice, from?: Element | null): void {
    if (this.place.owner !== undefined && sameId(this.place.owner, d.id)) return;
    const rect = from?.getBoundingClientRect();
    if (!this.show(d.id)) return;
    this.leave();
    if (rect !== undefined) this.moved = { rect, owner: d.id, to: "page" };
    this.keepShown = true;
  }

  private home(): void {
    const d = this.device;
    const rect = this.renderRoot.querySelector("#dv .dp")?.getBoundingClientRect();
    if (this.acts?.onPlace({}, false) === false) return;
    this.leave();
    if (d !== undefined && rect !== undefined) this.moved = { rect, owner: d.id, to: "front" };
    this.place = {};
  }

  /** What goes when another device comes: a form, a question, a menu. */
  private leave(): void {
    this.flow.close(true);
    this.pop = undefined;
    this.ask = undefined;
    this.note = undefined;
  }

  private openList(d: FrontDevice, list: DeviceListKind): void {
    if (this.spotOf(d).list === list && !this.flow.open) return;
    this.flow.close();
    this.ask = undefined;
    this.show(d.id, list, undefined, true);
  }

  /** Show the line at `at`; past the end comes back round when the device
   * loops its pages. */
  private pick(d: FrontDevice, list: DeviceListKind, at: number): void {
    const lines = this.linesOf(d, list);
    const was = this.spotOf(d).list === list ? this.at(d, lines) : -1;
    if (lines.length === 0) return;
    let to = at;
    let dir = was < 0 ? 0 : Math.sign(at - was);
    if (to < 0 || to >= lines.length) {
      if (!this.loops(d, list)) return;
      to = (to + lines.length) % lines.length;
    }
    if (to === was && !this.flow.open) return;
    if (this.flow.open) dir = 0;
    this.flow.close();
    this.turn(dir);
    this.keepShown = true;
    this.show(d.id, list, lines[to]!.id, true);
  }

  private step(by: number): void {
    const d = this.device;
    if (d === undefined || this.flow.open || this.spotOf(d).list === "complications") return;
    const list = this.spotOf(d).list;
    this.pick(d, list, this.at(d, this.linesOf(d, list)) + by);
  }

  private loops(d: FrontDevice, list: DeviceListKind): boolean {
    return list === "pages" && this.behavior(d)?.wrapPages === true;
  }

  // ── what a device is drawn with ────────────────────────────────────────

  /** A device's settings, for its page names and dots: the panel's while it
   * has them open, else the record, read once. */
  private behavior(d: FrontDevice): Readonly<Record<string, unknown>> | undefined {
    const live = this.behaviorOf?.(d.id);
    if (live !== undefined) {
      this.behaviors.set(d.id, live);
      return live;
    }
    const held = this.behaviors.get(d.id);
    if (held !== undefined) return held ?? undefined;
    const hass = this.hassNow;
    if (hass === undefined || (d.kind === "iphone" && !this.phones)) return undefined;
    this.behaviors.set(d.id, null);
    void fetchWatchConfig(hass, d.id, "behavior").then((record) => {
      if (record.revision > 0 && record.document !== null && typeof record.document === "object" && this.behaviors.get(d.id) === null) {
        this.behaviors.set(d.id, record.document as Readonly<Record<string, unknown>>);
        this.requestUpdate();
      }
    }, () => undefined);
    return undefined;
  }

  private pictureDevice(d: FrontDevice): PictureDevice {
    const behavior = this.behavior(d);
    return {
      kind: d.kind, pad: d.pad,
      ...(d.platform === undefined ? {} : { platform: d.platform }),
      ...(d.screenSize === undefined ? {} : { screenSize: d.screenSize }),
      ...(d.appVersion === undefined ? {} : { appVersion: d.appVersion }),
      ...(behavior === undefined ? {} : { behavior }),
    };
  }

  private sources(): PictureSources {
    return {
      hass: this.hassNow, icons: this.icons, tick: this.iconsTick,
      photo: this.photoUrl, photoSize: this.photoSize, photoGlow: this.photoGlow, photoOn: this.photoOn, photoOnMask: this.photoOnMask, photoTick: this.photoTick,
      templatesOf: this.texts.rendersOf, homeMap: this.homeMap,
    };
  }

  private pagesOf(d: FrontDevice): WatchPage[] {
    const library = this.library;
    return library === undefined ? [] : itemsFor(library, d.id, "pages").filter((p) => !p.hidden).map((p) => p.entry.item as WatchPage);
  }

  private pageThumb(d: Pick<FrontDevice, "kind" | "appVersion">, page: WatchPage, width: number, maxHeight: number): TemplateResult {
    const hass = this.hassNow;
    return renderPageRowPicture({
      page, width, maxHeight, iphone: d.kind === "iphone", light: phoneDrawsLight(hass), tick: this.iconsTick, photoTick: this.photoTick,
      photo: this.photoUrl, photoSize: this.photoSize, photoGlow: this.photoGlow, photoOn: this.photoOn, photoOnMask: this.photoOnMask,
      templates: this.texts.rendersOf(page),
      ...(hass === undefined ? {} : { states: hass.states, home: hass }),
      ...(this.icons === undefined ? {} : { icons: this.icons }),
      ...(d.appVersion === undefined ? {} : { appVersion: d.appVersion }),
      ...(d.kind === "iphone" && this.homeMap !== undefined ? { homeMap: this.homeMap } : {}),
    });
  }

  private thumb(d: FrontDevice, line: Line): TemplateResult {
    const big = this.w >= WIDE_PX;
    if (line.menu !== undefined) {
      return html`<span class="th">${renderMenuRowPicture({
        menu: line.menu, hass: this.hassNow, icons: this.icons, height: big ? 66 : 54, tick: this.iconsTick, onReady: () => this.requestUpdate(),
        ...(line.menu.unit === "anywhere" && this.library !== undefined ? { pages: pagesDocumentFor(this.library, d.id) } : {}),
      })}</span>`;
    }
    if (line.entry?.kind === "status_pages") {
      return html`<span class="th">${renderStatusRowPicture({ page: line.entry.item, hass: this.hassNow, width: big ? 54 : 44, tick: this.iconsTick, ...(this.icons === undefined ? {} : { icons: this.icons }) })}</span>`;
    }
    const pad = line.entry?.deviceKind === "ipad";
    return html`<span class="th ${pad ? "pad" : ""}">${this.pageThumb(d, line.entry!.item as WatchPage, pad ? (big ? 34 : 28) : big ? 54 : 44, big ? 72 : 58)}</span>`;
  }

  /** What is on show, on the device, `width` wide. */
  private bigPicture(d: FrontDevice, line: Line | undefined, width: number): TemplateResult {
    const device = this.pictureDevice(d);
    const sources = this.sources();
    if (this.flow.open) {
      const page = this.flow.preview;
      const pages = this.pagesOf(d);
      return renderPageOnDevice({ ...sources, device, width, page, pages: page === undefined ? pages : [...pages.slice(0, this.flow.at), page, ...pages.slice(this.flow.at)], scrolls: true, empty: this.flow.emptyText });
    }
    if (line === undefined) return renderEmptyDevice({ ...sources, device, width, empty: "Nothing here yet." });
    if (line.menu !== undefined) {
      return renderMenuOnDevice({ ...sources, device, width, menu: line.menu, onReady: () => this.requestUpdate(), ...(this.library === undefined ? {} : { pagesDocument: pagesDocumentFor(this.library, d.id) }) });
    }
    if (line.entry!.kind === "status_pages") return renderStatusOnDevice({ ...sources, device, width, page: line.entry!.item, scrolls: true });
    return renderPageOnDevice({ ...sources, device, width, page: line.entry!.item as WatchPage, pages: this.pagesOf(d), scrolls: true });
  }

  // ── drawing: the front page ────────────────────────────────────────────

  protected override render(): TemplateResult {
    const d = this.device;
    const narrow = this.w > 0 && this.w < NARROW_PX;
    return html`<div class="root ${narrow ? "narrow" : this.w <= 1040 ? "w1 w2 w3" : this.w <= 1244 ? "w1 w2" : this.w <= 1424 ? "w1" : this.w >= WIDE_PX ? "wide" : ""}">${this.w === 0 ? nothing : d === undefined ? this.renderFront(narrow) : this.renderDevice(d, narrow)}</div>
      ${this.renderPop(d)}`;
  }

  private renderFront(narrow: boolean): TemplateResult {
    const waits = waitingDevices(this.people).map((x) => shortDeviceName(x.name));
    const gap = this.w < 1344 ? 16 : this.w < 1644 ? 30 : 56;
    const fit = narrow ? { size: Math.min(0.72, (this.w - 80) / 340), stacked: false } : frontFit(this.people, this.w - 112, this.h - 164, gap);
    return html`<div class="front ${fit.stacked ? "stacked" : ""}">
      <div class="lead"><div><h1>Your devices</h1>
        <p>${waits.length > 0 ? html`Open HouseLit on ${waits.map((name, i) => html`${i === 0 ? "" : i === waits.length - 1 ? " and " : ", "}<b>${name}</b>`)} to send over the changes you made.` : "Everything is up to date."}${this.scope === undefined ? nothing : html` ${this.scope}`}</p></div>
        <button type="button" class="go" @click=${() => this.acts?.onPair()}>${uiIcon("plus")}Pair a device</button></div>
      <div class="people">${repeat(this.people, (p) => p.key, (p) => {
        const quiet = p.devices.filter(isQuiet);
        return html`<section class="person" aria-label=${p.name}>
          <h2>${this.face(p)}<span>${p.name}</span>${p.note === undefined ? nothing : html`<small>${p.note}</small>`}</h2>
          <div class="table" style=${`column-gap:${gap}px`}>${repeat(p.devices.filter((x) => !isQuiet(x)), (x) => x.id, (x) => this.renderOnTable(x, Math.round(baseWidth(x) * fit.size)))}</div>
          ${quiet.length === 0 ? nothing : html`<div class="asleep"><span>Asleep</span>${quiet.map((x) => html`<button type="button" title=${`Not seen for ${x.asleepFor ?? "a while"}`} @click=${() => this.open(x)}>${deviceShape(x.kind, x.pad)}${shortDeviceName(x.name)}</button>`)}</div>`}
        </section>`;
      })}</div>
    </div>`;
  }

  private face(p: FrontPerson): TemplateResult {
    return p.picture === undefined ? html`<i class="face" aria-hidden="true">${p.key === "" ? uiIcon("phone") : p.name.slice(0, 1).toLocaleUpperCase()}</i>` : html`<img class="face" src=${p.picture} alt="">`;
  }

  private renderOnTable(d: FrontDevice, width: number): TemplateResult {
    const pages = this.pagesOf(d);
    const first = pages[0];
    const comp = first === undefined ? this.comps?.(d.id)[0] : undefined;
    const waits = d.state === "waiting" || d.state === "rejected";
    const sources = this.sources();
    const device = this.pictureDevice(d);
    const count = d.widgetsOnly === true || d.noPages !== undefined ? this.comps?.(d.id).length ?? 0 : this.library === undefined ? undefined : itemsFor(this.library, d.id, "pages").length;
    const small = d.state === "gone" ? { text: "No user", warn: true } : waits ? { text: d.state === "rejected" ? "Needs a look" : "Changes waiting", warn: true }
      : { text: count === undefined ? "" : d.widgetsOnly === true || d.noPages !== undefined ? `${count} ${count === 1 ? "widget" : "widgets"}` : pagesWord(count), warn: false };
    return html`<button type="button" class="ob" data-owner=${d.id} aria-label=${`${d.name}, ${d.model.name}. ${small.text}`} title=${d.why ?? nothing}
      @click=${(e: Event) => this.open(d, (e.currentTarget as HTMLElement).querySelector(".dp"))}>
      <span class="md ${d.model.sure ? "" : "kind"}" style=${d.model.sure ? `color:${modelColor(d)}` : nothing}>${d.model.name}</span>
      <span class="fr" inert><span class="gl" aria-hidden="true">${first === undefined ? nothing : this.pageThumb(d, first, 60, 110)}</span>${first !== undefined
        ? renderPageOnDevice({ ...sources, device, width, page: first, pages })
        : comp !== undefined ? renderCompOnDevice({ ...sources, device, width, spot: comp.spot, picture: comp.picture })
        : renderEmptyDevice({ ...sources, device, width, ...(this.library === undefined ? {} : { empty: "No pages yet" }) })}</span>
      <span class="ln"><b>${shortDeviceName(d.name)}</b><small class=${small.warn ? "warn" : ""}>${small.text}</small></span>
    </button>`;
  }

  // ── drawing: one device ────────────────────────────────────────────────

  private renderDevice(d: FrontDevice, narrow: boolean): TemplateResult {
    const list = this.spotOf(d).list;
    const lines = this.linesOf(d, list);
    const at = this.at(d, lines);
    const line = this.flow.open ? undefined : lines[at];
    return html`<div class="device ${this.flow.open ? "adding" : ""}">
      ${this.renderStrip(d)}
      <section class="lst" aria-label=${`What is on ${d.name}`}>
        ${this.stopped ? nothing : this.listsOf(d).map((k) => this.renderList(d, k, k === list ? lines : undefined, at))}</section>
      <section class="stage ${list === "complications" ? "tbl" : ""}">${this.renderStage(d, list, lines, at, line, narrow)}</section>
      <section class="insp ${this.stopped ? "off" : ""}">${this.flow.open ? this.renderNewPage(d) : nothing}<div class="sets" ?hidden=${this.flow.open}><slot name="settings"></slot></div></section>
    </div>`;
  }

  private renderStrip(here: FrontDevice): TemplateResult {
    return html`<nav class="strip ${this.stripFit}" aria-label="Devices">
      <button type="button" class="all" @click=${() => this.home()}>${uiIcon("left")}<span>All devices</span></button>
      ${repeat(this.people.filter((p) => p.devices.some((d) => !isQuiet(d) || d === here)), (p) => p.key, (p) => {
        const tiny = tinyNames(p);
        return html`<div class="pb" role="group" aria-label=${p.name}><span class="pf" title=${p.name}>${this.face(p)}</span>${repeat(p.devices.filter((d) => !isQuiet(d) || d === here), (d) => d.id, (d) => {
          const waits = d.state === "waiting" || d.state === "rejected";
          return html`<button type="button" class="dv ${d === here ? "on" : ""} ${this.got === d.id ? "got" : ""}" data-owner=${d.id} data-name=${d.name}
            aria-current=${d === here ? "page" : "false"} title=${`${d.name}${waits ? `. ${d.why ?? "Changes waiting"}` : ""}`}
            @click=${() => this.open(d)}>
            ${deviceShape(d.kind, d.pad)}<span class="nf">${shortDeviceName(d.name)}</span><span class="ns">${tiny.get(d.id)}</span>${waits ? html`<i aria-label="Changes waiting"></i>` : nothing}</button>`;
        })}</div>`;
      })}
    </nav>`;
  }

  private takes(d: FrontDevice, entry: LibraryItem): boolean {
    const link = this.links.find((l) => sameId(l.ownerId, d.id));
    return link !== undefined && this.library !== undefined && fitsDevice(entry, link) && !hasItem(this.library, d.id, entry.kind, entry.id)
      && !waitingLinks(this.library, this.owners, this.links, entry.kind).has(link.ownerId);
  }

  private renderList(d: FrontDevice, kind: DeviceListKind, open: readonly Line[] | undefined, at: number): TemplateResult {
    const words = listWords(kind, d);
    const count = open?.length ?? this.linesOf(d, kind).length;
    const on = open !== undefined;
    const may = !this.busy && (kind === "complications" || this.library !== undefined);
    return html`<section class="sec ${on ? "open" : ""}" data-list=${kind}>
      <div class="sh"><button type="button" aria-expanded=${on ? "true" : "false"} @click=${() => this.openList(d, kind)}><span>${words.title}</span><small>${kind !== "complications" && this.library === undefined ? "" : count}</small>${on ? nothing : html`<span class="ch">${uiIcon("right")}</span>`}</button>
        ${kind === "pages" ? html`<button type="button" class="go" ?disabled=${!may || this.flow.open} @click=${() => this.begin(d)}>${uiIcon("plus")}New page</button>`
          : html`<button type="button" class="ib" title=${`New ${words.one}`} aria-label=${`New ${words.one}`} ?disabled=${!may} @click=${() => this.startNew(d, kind)}>${uiIcon("plus")}</button>`}</div>
      ${!on ? nothing : kind === "complications" ? this.renderTypes(open) : html`<div class="rows" role="list">${this.renderRows(d, kind, open, at)}</div>`}
    </section>`;
  }

  /** The types a device's complications are of, each a way to its part of the
   * table. */
  private renderTypes(lines: readonly Line[]): TemplateResult | typeof nothing {
    const groups = compGroups(lines);
    if (groups.length === 0) return nothing;
    return html`<div class="rows types">${groups.map((g) => html`<button type="button" @click=${() => this.renderRoot.querySelector(`.bt[data-type="${g.type.key}"]`)?.scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" })}>
      <i style=${`color:${g.type.color}`}>${uiIcon(g.type.icon)}</i><span>${g.type.title}</span><small>${g.lines.length}</small></button>`)}</div>`;
  }

  /** Every complication or widget of a device in one table, a part per type. */
  private renderTable(d: FrontDevice, lines: readonly Line[]): TemplateResult {
    const words = listWords("complications", d);
    const picked = this.spotOf(d).id;
    return html`<div class="board">
      <div class="bh"><h2>${words.title}</h2><small>${lines.length === 0 ? "" : lines.length}</small><button type="button" class="go" ?disabled=${this.busy} @click=${() => this.acts?.onNewComplication(d.id)}>${uiIcon("plus")}New ${words.one}</button></div>
      ${lines.length === 0 ? html`<p class="empty">${this.emptyWords(d, "complications")}</p>` : compGroups(lines).map((g) => html`<section class="bt" data-type=${g.type.key} aria-label=${g.type.title}>
        <h3><i style=${`color:${g.type.color}`}>${uiIcon(g.type.icon)}</i>${g.type.title}<small>${g.lines.length}</small></h3>
        <div role="list">${repeat(g.lines, (l) => l.id, (l) => this.renderTableRow(d, l, picked !== undefined && sameId(picked, l.id)))}</div></section>`)}
    </div>`;
  }

  private renderTableRow(d: FrontDevice, line: Line, on: boolean): TemplateResult {
    const comp = line.comp!;
    const edit = comp.onEdit === undefined ? undefined : () => {
      // In the address, so the way back from the editor stands at it.
      if (!this.show(d.id, "complications", line.id, true)) return;
      comp.onEdit!();
    };
    const tight = this.w <= 1424;
    const width = COMP_WIDTHS[comp.type.key] ?? 150;
    const others = comp.others.length === 0 ? "" : `Also on ${joinWords(comp.others)}`;
    return html`<div class="br ${tight ? "tight" : ""} ${on ? "on" : ""} ${line.hidden ? "hid" : ""} ${edit === undefined ? "" : "can"}" role="listitem" @click=${edit ?? nothing}>
      <span class="bp">${comp.picture(tight ? Math.min(width, 104) : width)}</span>
      <span class="bn"><b>${line.name}</b>${line.detail === "" ? nothing : html`<small>${line.detail}</small>`}${tight && others !== "" ? html`<small>${others}</small>` : nothing}</span>
      ${tight ? nothing : html`<span class="bo">${others}</span>`}
      ${edit === undefined ? nothing : html`<button type="button" class="be" aria-label=${`Edit ${line.name}`} @click=${(e: Event) => { e.stopPropagation(); edit(); }}>${uiIcon("pencil")}<span>Edit</span></button>`}
      ${comp.onRemove === undefined ? nothing : this.renderTrash(d, line, () => comp.onRemove!(), false)}
    </div>`;
  }

  private renderRows(d: FrontDevice, kind: DeviceListKind, lines: readonly Line[], at: number): TemplateResult | typeof nothing {
    const adding = this.flow.open && kind === "pages";
    if (kind !== "complications" && this.library === undefined) {
      const read = this.lib.readState;
      return html`<p class="empty">${read === "failed" ? (this.lib.store?.readError ?? "Could not read the library.") : read === "unsupported" ? "This integration has no library to read." : "Reading the pages…"}</p>`;
    }
    if (lines.length === 0 && !adding) return html`<p class="empty">${this.emptyWords(d, kind)}</p>${this.waitOut(d, kind)}`;
    const ids = lines.map((l) => l.id);
    const row = (l: Line, i: number) => this.renderRow(d, kind, l, i, ids, !this.flow.open && i === at, adding && i >= this.flow.at ? i + 2 : i + 1);
    const keyed = adding ? [...lines.slice(0, this.flow.at), undefined, ...lines.slice(this.flow.at)] : lines;
    return html`${repeat(keyed, (l) => l?.id ?? "new", (l) => l === undefined ? this.renderGhost(d, lines.length) : row(l, lines.indexOf(l)))}${this.waitOut(d, kind)}`;
  }

  /** The page being made, where it will go. */
  private renderGhost(d: FrontDevice, count: number): TemplateResult {
    const flow = this.flow;
    const page = flow.preview;
    return html`<div class="ghost" role="listitem"><span class="no">${flow.at + 1}</span><i>${page === undefined ? uiIcon("plus") : this.pageThumb(d, page, flow.kind === "ipad" ? 28 : 44, 58)}</i><b>${flow.form?.name.trim() || "New page"}</b>
      <button type="button" class="ib" aria-label="Earlier" ?disabled=${flow.at === 0} @click=${() => flow.move(-1, count)}>${uiIcon("up")}</button>
      <button type="button" class="ib" aria-label="Later" ?disabled=${flow.at >= count} @click=${() => flow.move(1, count)}>${uiIcon("down")}</button></div>`;
  }

  private renderRow(d: FrontDevice, kind: DeviceListKind, line: Line, i: number, ids: readonly string[], on: boolean, no: number): TemplateResult {
    const pages = kind === "pages";
    const sorts = pages || kind === "status_pages";
    const edit = () => this.edit(d, line);
    return html`<div class="row ${on ? "on" : ""} ${line.hidden ? "hid" : ""}" role="listitem" data-line=${line.id}
      @pointerdown=${sorts ? (e: PointerEvent) => this.press(e, d, line, ids) : nothing} @dragstart=${(e: DragEvent) => e.preventDefault()}>
      <button type="button" class="rb" aria-current=${on ? "true" : "false"} aria-label=${pages ? `${line.name}, page ${no}` : line.name} @click=${() => this.pick(d, kind, i)} @dblclick=${edit}
        @keydown=${(e: KeyboardEvent) => this.rowKey(e, d, kind, i, ids)}>
        <span class="no">${pages ? no : ""}</span>${this.thumb(d, line)}<span class="rt"><b>${line.name}</b><small>${line.detail}</small></span>
      </button>
      ${line.entry === undefined ? nothing : this.renderTrash(d, line, () => void this.takeOff(d, line.entry!.kind, line), (this.busy && this.moving === undefined) || this.flow.open)}
      ${sorts ? html`<span class="gr" title="Drag to change the order, or onto another device. Alt and the arrow keys move it too." aria-hidden="true">${uiIcon("grip")}</span>` : nothing}
    </div>`;
  }

  /** A row's trash can. One press asks and a second takes it off, in the same
   * spot, so a stray press does nothing and a double one is enough. */
  private renderTrash(d: FrontDevice, line: Line, act: () => void, off: boolean): TemplateResult {
    const key = `${d.id}/${line.id}`;
    const asks = this.trashAsks === key;
    return html`<button type="button" class="ib rm ${asks ? "sure" : ""}" title=${asks ? "Press again to take it off" : `Take off this ${d.noun}`} ?disabled=${off}
      aria-label=${asks ? `Press again to take ${line.name} off this ${d.noun}` : `Take ${line.name} off this ${d.noun}`}
      @click=${(e: Event) => {
        e.stopPropagation();
        this.askTrash(asks ? undefined : key);
        if (asks) act();
      }}>${uiIcon("delete")}${asks ? html`<span>Take off?</span>` : nothing}</button>`;
  }

  private askTrash(key: string | undefined): void {
    window.clearTimeout(this.trashTimer);
    this.trashAsks = key;
    if (key !== undefined) this.trashTimer = window.setTimeout(() => { this.trashAsks = undefined; }, TRASH_ASKS_MS);
  }

  private emptyWords(d: FrontDevice, kind: DeviceListKind): string {
    const words = listWords(kind, d);
    const what = words.title.toLowerCase();
    if (d.noPages !== undefined && kind !== "complications") return d.noPages;
    const held = kind !== "complications" && this.library !== undefined && holdsRecord(this.library, d.id, kind);
    if (kind !== "complications" && !held && d.waitsForIphone) return waitingEmptyText(what, `this ${d.noun}`, d.appVersion, d.phoneMoves);
    if (kind !== "complications" && !held && (d.seedMayLand || d.seedWaits)) return SEED_MAY_LAND_EMPTY_TEXT;
    return `No ${what} on this ${d.noun} yet.`;
  }

  /** A watch that waits for its first setup: what for, and the way out. */
  private waitOut(d: FrontDevice, kind: DeviceListKind): TemplateResult | typeof nothing {
    const library = this.library;
    if (d.noPages !== undefined && kind === "complications") return html`<p class="empty">${d.noPages}</p>`;
    if (library === undefined || kind === "complications" || holdsRecord(library, d.id, kind)) return nothing;
    return html`<div class="wait">${d.waitsForIphone ? renderMoveWaitOut(this.hassNow, { owner_watch_id: d.id, device_name: d.name, app_version: d.appVersion ?? null, owner_iphone_moves: d.phoneMoves === true, another_iphone_moves: d.phoneMoves === "another" }) : nothing}
      ${d.seedWaits ? html`<p role="status">${WAITING_FOR_WATCH_TEXT}</p>` : nothing}</div>`;
  }

  /** How wide the big device is, in the room it has. */
  private stageWidth(d: FrontDevice, narrow: boolean): number {
    const w = (this.stageW || this.w - 704) - (narrow ? 96 : 150);
    const h = narrow ? 600 : Math.max(240, (this.stageH || this.h - 190) - 110 - this.placesH);
    const ratio = deviceRatio(this.pictureDevice(d));
    const most = d.pad ? Math.min(w + 20, (h - 24) / ratio, 760) : d.kind === "watch" ? Math.min(w * 0.7, h / (ratio + 0.56), 300) : Math.min(w, (h - 20) / (ratio * 1.03), 390);
    return Math.max(120, Math.floor(most));
  }

  private renderStage(d: FrontDevice, list: DeviceListKind, lines: readonly Line[], at: number, line: Line | undefined, narrow: boolean): TemplateResult {
    const words = listWords(list, d);
    const many = !this.flow.open && lines.length > 1;
    const loop = this.loops(d, list);
    const editable = line !== undefined && (line.comp === undefined || line.comp.onEdit !== undefined);
    const glow = this.flow.open ? this.flow.preview : line?.entry?.kind === "pages" ? line.entry.item as WatchPage : undefined;
    return html`<div class="lit" aria-hidden="true">${glow === undefined ? nothing : this.pageThumb(d, glow, 72, 130)}</div>
      <div class="shead"><div><h1>${this.nameBox("device", d.id, d.name, (name) => this.renameDevice(d, name), "Clear it to use the name the device reports.")}</h1>
        <p class=${d.state === "rejected" || d.state === "gone" ? "bad" : ""}>${d.model.sure && d.model.name !== d.name ? html`<b class="md" style=${`color:${modelColor(d)}`}>${d.model.name}</b>` : nothing}${d.state === "waiting" ? html`<span class="warn" title=${d.why ?? nothing}>Changes waiting.</span> Open HouseLit on it to send them over.` : d.status}</p></div>
        <button type="button" class="ib" aria-haspopup="menu" aria-label=${`More for ${d.name}`} @click=${(e: Event) => this.openPop(e, { kind: "device" })}>${uiIcon("more")}</button></div>
      <slot name="notes"></slot>
      ${this.note !== undefined && sameId(this.note.owner, d.id) ? html`<p class="said ${this.note.tone}" role="alert">${this.note.text}<button type="button" class="ib" aria-label="Close" @click=${() => { this.note = undefined; }}>${uiIcon("close")}</button></p>` : nothing}
      ${this.ask === undefined ? nothing : renderTickAsk({ ownerId: this.ask.ownerId, text: this.ask.text, onRemove: () => void this.removeAsked(this.ask!), onCancel: () => { this.ask = undefined; } })}
      ${this.stopped ? nothing : list === "complications" && !this.flow.open ? this.renderTable(d, lines) : html`<div class="mid">
        <div class="hold"><button type="button" class="fl" aria-label="Before" ?disabled=${!many || (!loop && at === 0)} @click=${() => this.step(-1)}>${uiIcon("left")}</button>
          <div id="dv" class=${editable ? "ed" : ""} title=${editable ? `Edit ${line.name}` : nothing} @click=${editable ? () => this.edit(d, line) : nothing}><div class="dvi">${this.bigPicture(d, line, this.stageWidth(d, narrow))}</div></div>
          <button type="button" class="fl" aria-label="Next" ?disabled=${!many || (!loop && at >= lines.length - 1)} @click=${() => this.step(1)}>${uiIcon("right")}</button></div>
        <div class="foot">${this.flow.open ? html`<div class="ctr"><b>${this.flow.form?.name.trim() || "New page"}</b><small>This is how it will look. Nothing is saved yet.</small></div>`
          : line === undefined ? html`<div class="ctr"><small>${this.emptyWords(d, list)}</small></div>` : this.renderFoot(d, list, line, at, lines.length, words.one, editable)}</div>
        ${this.flow.open || line === undefined ? nothing : this.renderPlaces(d, line)}
      </div>`}`;
  }

  private renderFoot(d: FrontDevice, list: DeviceListKind, line: Line, at: number, count: number, one: string, editable: boolean): TemplateResult {
    return html`<div><span class="nl">${this.nameBox("line", line.id, line.name, (name) => this.renameLine(line, name))}<button type="button" class="pen" aria-label="Rename" title="Rename" @click=${() => this.editName("line")}>${uiIcon("pencil")}</button></span>
        <small>${list === "pages" ? `Page ${at + 1} of ${count}. ` : ""}${line.detail}</small></div>
      <button type="button" class="ib" aria-haspopup="menu" aria-label=${`More for this ${one}`} @click=${(e: Event) => this.openPop(e, { kind: "page" })}>${uiIcon("more")}</button>
      ${editable ? html`<button type="button" class="edit" @click=${() => this.edit(d, line)}>${uiIcon("pencil")}Edit ${one}</button>` : nothing}`;
  }

  /** Under the device: every device that can have what is on show, ticked
   * where it is. An asleep one without it waits behind a button. */
  private renderPlaces(here: FrontDevice, line: Line): TemplateResult | typeof nothing {
    const kind = line.menu !== undefined ? "menus" : line.entry?.kind;
    if (kind === undefined) return nothing;
    const item: TickItem = { kind, id: line.id, name: line.name };
    const all = this.chipsOf(item);
    if (all.length < 2) return nothing;
    const first = (c: TickChip) => sameId(c.ownerId, here.id);
    const chips = [...all.filter(first), ...all.filter((c) => !first(c))];
    const quiet = chips.filter((c) => !c.on && !c.busy && isQuiet(deviceById(this.people, c.ownerId) ?? here) && !first(c));
    const refused = this.lib.store?.noteFor(kind, line.id);
    // Two that are both "Apple Watch" say whose they are.
    const short = (c: TickChip) => shortDeviceName(c.name);
    const label = (c: TickChip) => all.some((o) => o !== c && short(o) === short(c)) ? c.name : short(c);
    return html`<div class="pl" role="group" aria-label=${kind === "menus" ? "Used on" : "Shown on"}><span>${kind === "menus" ? "Used on" : "Shown on"}</span>
      ${repeat(chips.filter((c) => !quiet.includes(c)), (c) => c.ownerId, (c) => {
        const d = deviceById(this.people, c.ownerId);
        return html`<button type="button" class="pc" role="checkbox" aria-checked=${c.on ? "true" : "false"} aria-disabled=${c.next === undefined ? "true" : "false"} title=${c.title} @click=${() => { if (c.next !== undefined) void this.tick(item, c.ownerId, c.next); }}>
          <span class="ck">${uiIcon("check")}</span>${label(c)}${c.busy ? html`<small>Saving…</small>` : c.hidden ? html`<small>hidden</small>` : d !== undefined && isQuiet(d) ? html`<small>asleep</small>` : nothing}</button>`;
      })}
      ${quiet.length === 0 ? nothing : html`<button type="button" class="pc more" aria-haspopup="dialog" @click=${(e: Event) => this.openTicks(e, item)}>${quiet.length} asleep</button>`}
      ${refused === undefined ? nothing : html`<p class="bad" role="alert">${refused}</p>`}</div>`;
  }

  private nameBox(key: string, of: string, name: string, save: (name: string) => void, hint?: string): TemplateResult {
    return html`<b class="name can" data-name=${key} data-of=${of} role="textbox" aria-label="Name" contenteditable="plaintext-only" spellcheck="false" title=${hint ?? nothing} .textContent=${name}
      @keydown=${(e: KeyboardEvent) => {
        e.stopPropagation();
        const box = e.currentTarget as HTMLElement;
        if (e.key === "Escape") box.textContent = name;
        if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); box.blur(); }
      }}
      @blur=${(e: FocusEvent) => {
        const box = e.currentTarget as HTMLElement;
        const now = (box.textContent ?? "").trim();
        box.scrollLeft = 0;
        box.textContent = now === "" ? name : now;
        if (now !== name) save(now);
      }}></b>`;
  }

  /** Put the cursor in a name, all of it picked. */
  private editName(key: "device" | "line"): void {
    void this.updateComplete.then(() => {
      const box = this.renderRoot.querySelector<HTMLElement>(`.name[data-name="${key}"]`);
      if (box === null) return;
      box.focus();
      const range = document.createRange();
      range.selectNodeContents(box);
      const sel = getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    });
  }

  private renderNewPage(d: FrontDevice): TemplateResult {
    const flow = this.flow;
    const count = this.linesOf(d, "pages").length;
    const busy = flow.form?.busy === true;
    const refusal = flow.refusal;
    return html`<form class="np" @submit=${(e: Event) => { e.preventDefault(); void flow.make(); }}>
      <div class="ih"><button type="button" class="back" ?disabled=${busy} @click=${() => this.cancelNew()}>${uiIcon("left")}Cancel</button></div>
      <div class="ib2"><h2>New page</h2>${flow.renderForm()}</div>
      <div class="stick"><span class="step"><button type="button" class="ib" aria-label="Earlier" ?disabled=${busy || flow.at === 0} @click=${() => flow.move(-1, count)}>${uiIcon("minus")}</button><span>Page <b>${flow.at + 1}</b></span><button type="button" class="ib" aria-label="Later" ?disabled=${busy || flow.at >= count} @click=${() => flow.move(1, count)}>${uiIcon("plus")}</button></span>
        <button type="submit" class="go" ?disabled=${busy || refusal !== undefined} title=${refusal ?? nothing}>${busy ? "Adding…" : "Add page"}</button></div>
    </form>`;
  }

  // ── menus over the page ────────────────────────────────────────────────

  private openPop(e: Event, pop: { kind: "page" | "device" }): void {
    const back = e.currentTarget as HTMLElement;
    this.pop = this.pop?.kind === pop.kind ? undefined : { ...pop, from: back.getBoundingClientRect(), back };
  }

  private openTicks(e: Event, item: TickItem): void {
    const back = e.currentTarget as HTMLElement;
    this.pop = this.pop?.kind === "ticks" ? undefined : { kind: "ticks", from: back.getBoundingClientRect(), back, item };
  }

  private closePop(focus = false): void {
    const back = this.pop?.back;
    this.pop = undefined;
    if (focus) back?.focus();
  }

  private renderPop(d: FrontDevice | undefined): TemplateResult | typeof nothing {
    const pop = this.pop;
    if (pop === undefined || d === undefined) return nothing;
    if (pop.kind === "ticks") return this.renderTicksPop(pop.item);
    const act = (text: string, run: () => void, cls = "") => html`<button type="button" role="menuitem" class=${cls} @click=${() => { this.closePop(); run(); }}>${text}</button>`;
    if (pop.kind === "device") {
      return html`<div class="menu" role="menu">${act("Rename", () => this.editName("device"))}${act("Copy device address", () => this.acts?.onCopyAddress(d.id))}<hr>${act("Remove device…", () => this.acts?.onRemove(d.id), "bad")}</div>`;
    }
    const list = this.spotOf(d).list;
    const lines = this.linesOf(d, list);
    const at = this.at(d, lines);
    const line = lines[at];
    if (line === undefined) return nothing;
    const pages = list === "pages";
    const kind = line.entry?.kind;
    const sorts = kind !== undefined;
    return html`<div class="menu" role="menu">
      ${act("Rename", () => this.editName("line"))}
      ${pages ? act("Duplicate", () => void this.duplicate(d, line, at, lines)) : nothing}
      ${sorts && at > 0 ? act("Move to the front", () => void this.move(d, kind, { id: line.id, before: lines[0]!.id }, lines.map((l) => l.id))) : nothing}
      ${sorts && at < lines.length - 1 ? act("Move to the end", () => void this.move(d, kind, { id: line.id, before: null }, lines.map((l) => l.id))) : nothing}
      ${pages ? act(line.hidden ? `Show on this ${d.noun} again` : `Hide on this ${d.noun}`, () => void this.hide(d, line)) : nothing}
      ${kind !== undefined ? html`<hr>${act(`Take off this ${d.noun}`, () => void this.takeOff(d, kind, line), "bad")}` : nothing}
    </div>`;
  }

  /** A box per device that can have a thing, ticked where it is. */
  private chipsOf(item: TickItem): TickChip[] {
    const library = this.library;
    const store = this.lib.store;
    if (library === undefined || store === undefined) return [];
    const entry = item.kind === "menus" ? undefined : libraryItem(library, item.kind, item.id);
    const waiting = waitingLinks(library, this.owners, this.links, item.kind);
    return tickChips({
      library, kind: item.kind, itemId: item.id, devices: this.links, colorOf: (id) => this.colorOf(id), pending: store.pending,
      ...(this.hassNow?.user?.is_admin === undefined ? {} : { admin: this.hassNow.user.is_admin }),
      skips: item.kind === "pages" && entry !== undefined ? watchSkippedTileNames(entry.item as WatchPage) : [],
      locked: (ownerId) => {
        if (waiting.has(ownerId)) {
          const link = this.links.find((l) => l.ownerId === ownerId);
          return devicesWaitText(link?.appVersion, link?.phoneMoves);
        }
        const dirty = item.kind === "pages" ? keptWatchPagesDraft(ownerId)?.dirty : item.kind === "status_pages" ? keptStatusPagesDraft(ownerId)?.dirty : false;
        return dirty === true ? picksDirtyText(item.kind as LibraryListKind, this.links.find((l) => l.ownerId === ownerId)?.name ?? "it") : undefined;
      },
    });
  }

  private renderTicksPop(item: TickItem): TemplateResult | typeof nothing {
    const library = this.library;
    const store = this.lib.store;
    if (library === undefined || store === undefined) return nothing;
    const entry = item.kind === "menus" ? undefined : libraryItem(library, item.kind, item.id);
    const chips = this.chipsOf(item);
    const kind: DeviceKind | undefined = entry?.deviceKind;
    const refused = store.noteFor(item.kind, item.id);
    return html`<div class="menu ticks" role="dialog" aria-label=${`Show ${item.name} on`}><p>${item.kind === "menus" ? `Use ${item.name} on` : `Show ${item.name} on`}</p>
      ${chips.map((c) => {
        const d = deviceById(this.people, c.ownerId);
        return html`<button type="button" role="checkbox" aria-checked=${c.on ? "true" : "false"} aria-disabled=${c.next === undefined ? "true" : "false"} title=${c.title} @click=${() => { if (c.next !== undefined) void this.tick(item, c.ownerId, c.next); }}>
          <span class="ck">${uiIcon("check")}</span>${deviceShape(c.device, d?.pad === true)}<span>${c.name}</span>${c.busy ? html`<small>Saving…</small>` : c.skips !== undefined ? html`<small title=${c.skips.title}>${c.skips.text}</small>` : d !== undefined && isQuiet(d) ? html`<small>Asleep</small>` : nothing}</button>`;
      })}
      ${refused === undefined ? nothing : html`<p class="nt bad" role="alert">${refused}</p>`}
      ${kind === undefined || chips.length === this.links.length ? nothing : html`<p class="nt">${kind === "watch" ? "A phone needs its own version of a watch page. Copy it from the Library." : kind === "ipad" ? "This page is made for an iPad." : "A watch needs its own version of an iPhone page. Copy it from the Library."}</p>`}</div>`;
  }

  // ── doing ──────────────────────────────────────────────────────────────

  private edit(d: FrontDevice, line: Line): void {
    if (line.comp !== undefined) line.comp.onEdit?.();
    else this.acts?.onEdit(line.menu !== undefined ? "menus" : line.entry!.kind, line.id, d.id);
  }

  private begin(d: FrontDevice, at?: number): void {
    const lines = this.linesOf(d, "pages");
    const spot = this.spotOf(d);
    const place = at ?? (spot.list === "pages" && lines.length > 0 ? this.at(d, lines) + 1 : lines.length);
    this.pop = undefined;
    this.ask = undefined;
    if (spot.list !== "pages") this.show(d.id, "pages", undefined, true);
    this.flow.start(d.id, place);
    this.keepShown = true;
    void this.updateComplete.then(() => {
      this.renderRoot.querySelector(".insp")?.scrollTo({ top: 0 });
      this.renderRoot.querySelector<HTMLInputElement>(".np-name input")?.select();
    });
  }

  private cancelNew(): void {
    this.flow.close();
    this.keepShown = true;
  }

  private startNew(d: FrontDevice, kind: DeviceListKind): void {
    if (kind === "complications") this.acts?.onNewComplication(d.id);
    else if (kind === "menus") this.acts?.onNewMenu(d.id);
    else if (kind === "pages") this.begin(d);
    else void this.newStatus(d);
  }

  private say(d: Pick<FrontDevice, "id">, text: string, tone: "warn" | "err" = "err"): void {
    this.note = { owner: d.id, tone, text };
  }

  /** Whether the device's editor holds unsaved edits a save here would land
   * under; says so when it does. */
  private heldBack(d: FrontDevice, kind: LibraryListKind): boolean {
    const dirty = (kind === "status_pages" ? keptStatusPagesDraft(d.id)?.dirty : keptWatchPagesDraft(d.id)?.dirty) === true;
    if (dirty) this.say(d, picksDirtyText(kind, d.name), "warn");
    return dirty;
  }

  /** New status page: made on the device at once, and opened. */
  private async newStatus(d: FrontDevice): Promise<void> {
    const hass = this.hassNow;
    const store = this.lib.store;
    if (hass === undefined || store === undefined || this.busy || this.heldBack(d, "status_pages")) return;
    const may = mayMakeFirst(this.owners, this.library, d.id, "status_pages");
    if (!may.go) {
      if (may.note !== undefined) this.say(d, `Not made on ${d.name}. ${may.note}`, "warn");
      return;
    }
    const id = newId();
    const items = this.library === undefined ? [] : libraryItems(this.library, "status_pages").map((e) => e.item);
    const page = newStatusPage(nextStatusPageName({ schemaVersion: 1, statusPages: items }), id);
    this.busy = true;
    const made = await this.change(d, "status_pages", { add: page as unknown as Extract<PickChange, { add: unknown }>["add"] }, `Not made on ${d.name}.`);
    this.busy = false;
    if (!made) return;
    if (!this.showing(d.id)) return sayDone(`Made ${page.name} on ${d.name}.`);
    this.show(d.id, "status_pages", id, true);
    this.acts?.onEdit("status_pages", id, d.id);
  }

  /** One save of the device's own record, then the library read again. */
  private async change(d: FrontDevice, kind: LibraryListKind, change: PickChange, not: string): Promise<boolean> {
    const hass = this.hassNow;
    const store = this.lib.store;
    if (hass === undefined || store === undefined) return false;
    let ok = false;
    try {
      const result = await changeDevicePicks(picksIO(hass), d.id, kind, onRecord(store.library, kind, change));
      ok = result.ok;
      if (!result.ok) this.say(d, `${not} ${result.message}`);
    } catch (err) {
      this.say(d, watchCommandError(err).message);
    }
    await store.refresh();
    return ok;
  }

  private async move(d: FrontDevice, kind: LibraryListKind, change: { id: string; before: string | null }, ids: readonly string[], dropped = false): Promise<void> {
    if ((this.busy && this.moving === undefined) || this.heldBack(d, kind)) return;
    const asked = { owner: d.id, kind, ids: movedOrder([...ids], change.id, change.before) };
    this.note = undefined;
    // What is on show stays on show, also when it was only the first of the list.
    const spot = this.spotOf(d);
    if (spot.list === kind) spot.id ??= ids[spot.at];
    // One that was dragged stands where it goes already.
    if (!dropped) {
      this.flipFrom = this.linePlaces();
      this.keepShown = true;
    }
    this.orderAsked = asked;
    const before = this.moving;
    const mine = (async () => {
      await before;
      this.busy = true;
      await this.change(d, kind, change, `Not moved on ${d.name}.`);
    })();
    this.moving = mine;
    await mine;
    if (this.orderAsked === asked) this.orderAsked = undefined;
    if (this.moving !== mine) return;
    this.moving = undefined;
    this.busy = false;
  }

  private async hide(d: FrontDevice, line: Line): Promise<void> {
    if (this.busy || this.heldBack(d, "pages")) return;
    this.busy = true;
    const hidden = !line.hidden;
    if (await this.change(d, "pages", { id: line.id, hidden }, `Not changed on ${d.name}.`)) sayDone(hidden ? `${line.name} is hidden on ${d.name}. It stays in the list.` : `${line.name} shows on ${d.name} again.`);
    this.busy = false;
  }

  /** A copy of a page right after it. In the library for an administrator,
   * else in the device's own record. */
  private async duplicate(d: FrontDevice, line: Line, at: number, lines: readonly Line[]): Promise<void> {
    const store = this.lib.store;
    if (store === undefined || line.entry === undefined || this.busy || this.heldBack(d, "pages")) return;
    this.busy = true;
    const id = newId();
    const name = `${line.name} copy`;
    const copy = watchPageCopy(line.entry.item as WatchPage, id, name);
    let made: string | undefined;
    const admin = this.hassNow?.user?.is_admin === true;
    if (admin) {
      const link = this.links.find((l) => sameId(l.ownerId, d.id));
      const result = await store.createItem("pages", { schemaVersion: 1, pages: [copy] }, line.entry.deviceKind ?? (link === undefined ? undefined : ownPageKind(link)));
      if (!result.ok) this.say(d, `Not copied. ${result.text}`);
      else {
        const put = await store.pick(d.id, "pages", result.reply.id, true);
        if (put.ok) made = result.reply.id;
        else this.say(d, `The copy is in the library, not on ${d.name}. ${put.text}`);
      }
    } else if (await this.change(d, "pages", { add: copy as unknown as Extract<PickChange, { add: unknown }>["add"] }, "Not copied.")) {
      // The library lists it under its own id.
      made = (store.library === undefined || line.entry.deviceKind === undefined ? undefined : pageForKind(store.library, line.entry.deviceKind, id)?.id) ?? id;
    }
    const next = lines[at + 1]?.id;
    if (made !== undefined && next !== undefined) await this.change(d, "pages", { id: made, before: next }, "The copy is at the end.");
    this.busy = false;
    if (made === undefined) return;
    const id2 = made;
    if (this.showing(d.id)) {
      this.keepShown = true;
      this.show(d.id, "pages", id2, true);
    }
    if (!admin) return sayDone(`Made ${name}.`);
    offerUndo({
      text: `Made ${name}.`,
      undo: async () => {
        const gone = await store.deleteItem("pages", id2);
        return gone.ok ? undefined : gone.text;
      },
    });
  }

  private async takeOff(d: FrontDevice, kind: LibraryListKind, line: Line): Promise<void> {
    while (this.moving !== undefined) await this.moving;
    const store = this.lib.store;
    if (store === undefined || this.busy || this.heldBack(d, kind)) return;
    this.busy = true;
    try {
      this.ask = await askUntick(this.hassNow, store, d.id, kind, line.id, { item: line.name, device: d.name });
      const refused = this.ask === undefined ? store.noteFor(kind, line.id) : undefined;
      if (refused !== undefined) this.say(d, refused);
    } finally {
      this.busy = false;
    }
  }

  private async removeAsked(ask: UntickAsk): Promise<void> {
    const store = this.lib.store;
    this.ask = undefined;
    if (store === undefined || this.busy) return;
    this.busy = true;
    try {
      const result = await tickItem(this.hassNow, store, ask.ownerId, ask.kind, ask.itemId, false, ask.names);
      if (!result.ok) this.say({ id: this.place.owner ?? ask.ownerId }, result.text);
      else if (result.note !== undefined && result.note.kind !== "ok") this.say({ id: this.place.owner ?? ask.ownerId }, result.note.text, "warn");
    } finally {
      this.busy = false;
    }
  }

  /** A tick in "Show it on": it saves at once, with Undo in the toast. */
  private async tick(item: TickItem, ownerId: string, on: boolean): Promise<void> {
    const store = this.lib.store;
    const library = this.library;
    if (store === undefined || library === undefined) return;
    if (on && !mayAddFirst(this.owners, library, ownerId, item.kind)) return;
    const device = this.links.find((l) => sameId(l.ownerId, ownerId))?.name ?? "the device";
    const here = this.place.owner !== undefined && sameId(this.place.owner, ownerId);
    if (here && !on) this.closePop();
    if (item.kind === "menus") {
      const unit = library.menus.find((m) => sameId(m.id, item.id))?.unit;
      if (unit === undefined) return;
      if (on) await store.pickMenu(ownerId, unit, item.id, { device });
      else await store.unpickMenu(ownerId, unit, item.id, { device });
      return;
    }
    if (on) {
      await tickItem(this.hassNow, store, ownerId, item.kind, item.id, true, { item: item.name, device });
      return;
    }
    const ask = await askUntick(this.hassNow, store, ownerId, item.kind, item.id, { item: item.name, device });
    if (ask !== undefined) {
      this.closePop();
      this.ask = ask;
    }
  }

  private async renameLine(line: Line, name: string): Promise<void> {
    const store = this.lib.store;
    const d = this.device;
    if (store === undefined || d === undefined) return;
    if (name === "") return;
    const not = (text: string) => {
      this.say(d, `Not renamed. ${text}`);
      this.nameBack("line", line.id, line.name);
    };
    if (line.menu !== undefined) {
      const result = await store.renameMenu(line.menu.id, name);
      if (!result.ok) return not(result.text);
    } else if (line.entry !== undefined) {
      const kind = line.entry.kind;
      if (this.heldBack(d, kind)) return not("Save or discard its edits first.");
      try {
        const held = await store.readItem(kind, line.id);
        if (held.editable === false) return not("Somebody else has it too, so only an administrator can change it.");
        const key = kind === "pages" ? "pages" : "statusPages";
        const list = held.document[key];
        if (!Array.isArray(list) || list.length === 0) return not("It could not be read.");
        await store.saveItem(kind, line.id, held.revision, { ...held.document, [key]: list.map((p, i) => (i === 0 ? { ...(p as object), name } : p)) });
      } catch (err) {
        return not(watchCommandError(err).message);
      }
    }
    sayDone(`Renamed it ${name}.`);
  }

  private async renameDevice(d: FrontDevice, name: string): Promise<void> {
    const failed = await this.acts?.onRename(d.id, name);
    if (failed === undefined) return;
    this.say(d, failed);
    this.nameBack("device", d.id, d.name);
  }

  /** A name that was not saved goes back, where its box is still on show. */
  private nameBack(key: "device" | "line", of: string, name: string): void {
    const box = this.renderRoot.querySelector<HTMLElement>(`.name[data-name="${key}"]`);
    if (box !== null && box.dataset.of === of) box.textContent = name;
  }

  // ── dragging a page: in the list its order, on a device that device ────

  /** A press on a row: with the mouse anywhere on it, with a finger on its
   * grip, so the rest of it still scrolls the list. */
  private press(e: PointerEvent, d: FrontDevice, line: Line, ids: readonly string[]): void {
    const entry = line.entry;
    const from = e.target as HTMLElement;
    if (entry === undefined || e.button !== 0 || !e.isPrimary || this.drag !== undefined || this.flow.open || (this.busy && this.moving === undefined)) return;
    if (from.closest(".rm") !== null || (e.pointerType === "touch" && from.closest(".gr") === null)) return;
    const row = e.currentTarget as HTMLElement;
    const rows = [...row.parentElement!.querySelectorAll<HTMLElement>(":scope > .row")];
    const layer = this.renderRoot.querySelector<HTMLElement>(".root");
    if (layer === null) return;
    const chips = [...this.renderRoot.querySelectorAll<HTMLElement>(".strip .dv")];
    this.dropDrag?.();
    this.dropDrag = startRowDrag(e, {
      row, rows, layer, still: reducedMotion(),
      onLift: () => {
        let end = (): void => undefined;
        const done = new Promise<void>((go) => { end = go; });
        this.drag = { done, end };
        this.pop = undefined;
        for (const chip of chips) {
          const to = deviceById(this.people, chip.dataset.owner);
          if (to !== undefined && !sameId(to.id, d.id)) chip.classList.add(this.takes(to, entry) ? "can" : "cant");
        }
      },
      target: (x, y) => {
        const strip = this.renderRoot.querySelector(".strip")?.getBoundingClientRect();
        if (strip === undefined || y < strip.top || y > strip.bottom) return undefined;
        return chips.find((chip) => {
          const r = chip.getBoundingClientRect();
          return chip.classList.contains("can") && x >= r.left && x <= r.right;
        }) ?? "none";
      },
      onEnd: ({ spot, target }) => {
        for (const chip of chips) chip.classList.remove("can", "cant");
        this.drag?.end();
        this.drag = undefined;
        this.dropDrag = undefined;
        this.requestUpdate();
        const to = deviceById(this.people, target?.dataset.owner);
        if (to !== undefined) void this.give(to, { kind: entry.kind, id: line.id, name: line.name });
        else if (spot !== undefined) void this.move(d, entry.kind, { id: line.id, before: ids.filter((id) => !sameId(id, line.id))[spot] ?? null }, ids, true);
      },
    });
  }

  /** Nothing is drawn while a row is in hand: what came in meanwhile is drawn
   * once it is let go. */
  protected override async scheduleUpdate(): Promise<void> {
    while (this.drag !== undefined) await this.drag.done;
    super.scheduleUpdate();
  }

  /** A page dropped on another device goes there too. */
  private async give(to: FrontDevice, held: { kind: LibraryListKind; id: string; name: string }): Promise<void> {
    while (this.moving !== undefined) await this.moving;
    const store = this.lib.store;
    if (store === undefined || this.busy || !mayAddFirst(this.owners, this.library, to.id, held.kind)) return;
    this.busy = true;
    const result = await tickItem(this.hassNow, store, to.id, held.kind, held.id, true, { item: held.name, device: to.name });
    this.busy = false;
    if (!result.ok) return this.say({ id: this.place.owner ?? to.id }, result.text);
    this.got = to.id;
    setTimeout(() => { if (this.got === to.id) this.got = undefined; }, 950);
  }

  private rowKey(e: KeyboardEvent, d: FrontDevice, kind: DeviceListKind, i: number, ids: readonly string[]): void {
    const up = e.key === "ArrowUp";
    const down = e.key === "ArrowDown";
    if (!up && !down) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.altKey) {
      if (kind !== "pages" && kind !== "status_pages") return;
      if (up && i > 0) void this.move(d, kind, { id: ids[i]!, before: ids[i - 1]! }, ids);
      if (down && i < ids.length - 1) void this.move(d, kind, { id: ids[i]!, before: ids[i + 2] ?? null }, ids);
      return;
    }
    const to = ids[i + (down ? 1 : -1)];
    if (to === undefined) return;
    this.pick(d, kind, i + (down ? 1 : -1));
    void this.updateComplete.then(() => this.rowOf(to)?.querySelector<HTMLElement>(".rb")?.focus());
  }

  private rowOf(id: string): HTMLElement | undefined {
    return [...this.renderRoot.querySelectorAll<HTMLElement>(".row")].find((r) => r.dataset.line === id);
  }

  private linePlaces(): Map<string, DOMRect> {
    return new Map([...this.renderRoot.querySelectorAll<HTMLElement>(".row")].map((r) => [r.dataset.line ?? "", r.getBoundingClientRect()]));
  }

  private slideRows(): void {
    const from = this.flipFrom;
    this.flipFrom = undefined;
    if (from === undefined || reducedMotion()) return;
    for (const row of this.renderRoot.querySelectorAll<HTMLElement>(".row")) {
      const was = from.get(row.dataset.line ?? "");
      if (was === undefined || typeof row.animate !== "function") continue;
      for (const running of row.getAnimations()) running.cancel();
      const dy = was.top - row.getBoundingClientRect().top;
      if (Math.abs(dy) >= 1) row.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 190, easing: "cubic-bezier(.2, .8, .2, 1)" });
    }
  }

  // ── motion ─────────────────────────────────────────────────────────────

  private get screenNow(): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>("#dv .wa-phone-area") ?? this.renderRoot.querySelector<HTMLElement>("#dv .wa-watch > :is(.wp-screen, .sp-screen, .dp-empty, .dp-menu, .dp-face)");
  }

  /** Keep what is on the screen now, to slide or fade away once the next page
   * is drawn. */
  private turn(dir: number): void {
    const d = this.device;
    if (d === undefined || reducedMotion()) return;
    const style = this.behavior(d)?.pageTransitionStyle;
    if (style === "None" || d.pad) return;
    this.turning = { dir: style === "Fade" ? 0 : dir, old: this.screenNow?.cloneNode(true) as HTMLElement | undefined };
  }

  /** The old page out and the new one in, in a window over the screen. */
  private playTurn(): void {
    const turning = this.turning;
    this.turning = undefined;
    const now = this.screenNow;
    const frame = now?.parentElement;
    if (turning?.old === undefined || now === null || frame == null || typeof now.animate !== "function") return;
    frame.querySelector(":scope > .dp-over")?.remove();
    const over = document.createElement("div");
    over.className = "dp-over";
    over.style.cssText = `left:${now.offsetLeft}px;top:${now.offsetTop}px;width:${now.offsetWidth}px;height:${now.offsetHeight}px;border-radius:${getComputedStyle(now).borderRadius}`;
    const next = now.cloneNode(true) as HTMLElement;
    over.append(turning.old, next);
    frame.append(over);
    const { dir } = turning;
    const options: KeyframeAnimationOptions = { duration: dir === 0 ? 220 : 340, easing: "cubic-bezier(.2, .8, .2, 1)", fill: "both" };
    if (dir === 0) {
      next.animate([{ opacity: 0 }, { opacity: 1 }], options).finished.finally(() => over.remove());
      return;
    }
    turning.old.animate([{ transform: "none" }, { transform: `translateX(${-dir * 100}%)` }], options);
    next.animate([{ transform: `translateX(${dir * 100}%)` }, { transform: "none" }], options).finished.finally(() => over.remove());
  }

  /** The device pressed on the front page grows into its page, and goes back to
   * its place there. */
  private playMoved(): void {
    const moved = this.moved;
    if (moved === undefined) return;
    this.moved = undefined;
    if (reducedMotion()) return;
    const at = moved.to === "page" ? this.renderRoot.querySelector<HTMLElement>("#dv .dp")
      : [...this.renderRoot.querySelectorAll<HTMLElement>(".ob")].find((b) => sameId(b.dataset.owner ?? "", moved.owner))?.querySelector<HTMLElement>(".dp");
    if (at == null || typeof at.animate !== "function") return;
    const now = at.getBoundingClientRect();
    if (now.width === 0) return;
    const scale = moved.rect.width / now.width;
    at.animate([{ transformOrigin: "0 0", transform: `translate(${moved.rect.left - now.left}px, ${moved.rect.top - now.top}px) scale(${scale})`, zIndex: 9 }, { transformOrigin: "0 0", transform: "none", zIndex: 9 }],
      { duration: 420, easing: "cubic-bezier(.3, .8, .2, 1)" });
    const rest = moved.to === "page" ? [".strip", ".lst", ".insp", ".shead", ".foot", ".lit", ".fl"] : [".lead", ".person > h2", ".asleep", ".ln"];
    for (const part of this.renderRoot.querySelectorAll<HTMLElement>(rest.join())) part.animate([{ opacity: 0 }, {}], { duration: 280, easing: "ease-out" });
    if (moved.to === "front") {
      for (const other of this.renderRoot.querySelectorAll<HTMLElement>(".ob .fr")) if (!other.contains(at)) other.animate([{ opacity: 0 }, {}], { duration: 280, easing: "ease-out" });
    }
  }

  /** A setting just changed plays on the device: the hold ring at its real
   * speed, a page turned, the dots or the name. */
  private playSettings(): void {
    const d = this.device;
    const b = d === undefined ? undefined : this.behaviorOf?.(d.id);
    if (d === undefined || b === undefined) {
      this.settingsSeen = undefined;
      return;
    }
    const was = this.settingsSeen;
    const now = { owner: d.id, hold: b.longPressDuration, style: b.pageTransitionStyle, dots: b.showPageIndicator, title: b.pageTitleMode };
    this.settingsSeen = now;
    if (was === undefined || was.owner !== d.id || this.flow.open || this.spotOf(d).list !== "pages" || reducedMotion()) return;
    if (was.hold !== now.hold) this.playHold((HOLD_SECONDS[String(now.hold)] ?? HOLD_SECONDS.Normal!) * 1000);
    if (was.style !== now.style && now.style !== "None") {
      const at = this.at(d, this.linesOf(d, "pages"));
      const count = this.linesOf(d, "pages").length;
      if (count > 1) {
        const by = at + 1 < count ? 1 : -1;
        this.step(by);
        setTimeout(() => { if (this.showing(d.id)) this.step(-by); }, 800);
      }
    }
    const pulse = (what: string) => this.renderRoot.querySelector(what)?.animate([{ transform: "scale(1)" }, { transform: "scale(1.16)" }, { transform: "scale(1)" }], { duration: 380, easing: "ease-out" });
    if (was.dots !== now.dots) pulse("#dv :is(.wa-phone-dots, .wp-pages)");
    if (was.title !== now.title) pulse("#dv :is(.wp-title, .wa-phone-title)");
  }

  private playHold(ms: number): void {
    const dp = this.renderRoot.querySelector("#dv .dp");
    if (dp === null) return;
    dp.querySelector(".ring")?.remove();
    const ring = document.createElement("div");
    ring.className = "ring";
    ring.style.setProperty("--t", `${ms}ms`);
    ring.innerHTML = '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="10" fill="#fff" opacity=".9"/><circle class="go1" cx="20" cy="20" r="16" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" pathLength="100" stroke-dasharray="100" transform="rotate(-90 20 20)"/></svg>';
    dp.append(ring);
    setTimeout(() => ring.classList.add("done"), ms + 240);
    setTimeout(() => ring.remove(), ms + 800);
  }

  // ── fitting and listening ──────────────────────────────────────────────

  override connectedCallback(): void {
    super.connectedCallback();
    window.addEventListener("keydown", this.onKey);
    window.addEventListener("pointerdown", this.onPointer, true);
    if (typeof ResizeObserver === "undefined") {
      this.w = this.w || 1200;
      this.h = this.h || 800;
      return;
    }
    this.watching = new ResizeObserver(() => this.measure());
    this.watching.observe(this);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    window.removeEventListener("keydown", this.onKey);
    window.removeEventListener("pointerdown", this.onPointer, true);
    this.dropDrag?.();
    this.askTrash(undefined);
    this.watching?.disconnect();
    this.watching = undefined;
    this.leave();
  }

  /** Another list, page or device from the address, and not one shown from
   * here. */
  protected override willUpdate(changed: PropertyValues): void {
    if (changed.has("place")) {
      const d = this.device;
      const { list, item } = this.place;
      if (d !== undefined && list !== undefined && this.listsOf(d).includes(list)) {
        const spot = this.spotOf(d);
        if (spot.list !== list) this.spots.set(d.id, { list, at: 0, ...(item === undefined ? {} : { id: item }) });
        else if (item !== undefined) spot.id = item;
      }
      const was = changed.get("place") as FrontPlace | undefined;
      if (was?.owner !== this.place.owner) {
        this.stageW = 0;
        this.stageH = 0;
        this.keepShown = true;
        if (was !== undefined) this.leave();
      }
    }
    if (this.flow.open && !sameId(this.flow.here, this.place.owner)) this.flow.close(true);
  }

  protected override updated(): void {
    this.measure();
    this.takeNewPage();
    this.slideRows();
    this.playTurn();
    if (this.moved !== undefined && (this.moved.to === "front" || this.stageW > 0)) this.playMoved();
    this.playSettings();
    this.placePop();
    if (this.keepShown && this.device !== undefined) {
      const row = this.renderRoot.querySelector<HTMLElement>(".row.on, .ghost, .br.on");
      // Nothing drawn yet: at the next draw.
      if (row !== null) this.keepShown = false;
      const rows = row?.closest<HTMLElement>(".rows, .board");
      if (row != null && rows != null && rows.scrollHeight > rows.clientHeight) row.scrollIntoView({ block: "nearest" });
    }
  }

  private measure(): void {
    const w = this.clientWidth;
    const h = this.clientHeight;
    if (w !== this.w) this.w = w;
    if (h !== this.h) this.h = h;
    const mid = this.renderRoot.querySelector<HTMLElement>(".mid");
    if (mid !== null) {
      if (mid.clientWidth !== this.stageW) this.stageW = mid.clientWidth;
      if (mid.clientHeight !== this.stageH) this.stageH = mid.clientHeight;
      const places = mid.querySelector<HTMLElement>(".pl")?.offsetHeight ?? 0;
      if (places !== this.placesH) this.placesH = places;
    }
    this.fitStrip();
  }

  /** The strip's names, shorter and then gone when they do not fit. Not while
   * a page is dragged over it: a name unfolding moves what is aimed at. */
  private fitStrip(): void {
    const strip = this.renderRoot.querySelector<HTMLElement>(".strip");
    if (strip === null || this.drag !== undefined) return;
    const was = this.stripFit;
    let fit: "" | "short" | "tight" = "";
    for (const next of ["", "short", "tight"] as const) {
      fit = next;
      strip.classList.remove("short", "tight");
      if (next !== "") strip.classList.add(next);
      if (strip.scrollWidth <= strip.clientWidth + 1) break;
    }
    strip.classList.remove("short", "tight");
    if (was !== "") strip.classList.add(was);
    if (fit !== was) this.stripFit = fit;
    else if (fit === "tight") strip.querySelector(".dv.on")?.scrollIntoView({ inline: "nearest", block: "nearest" });
  }

  /** The menu beside its button, inside the window. */
  private placePop(): void {
    const menu = this.renderRoot.querySelector<HTMLElement>(".menu");
    if (menu === null || this.pop === undefined) return;
    const r = this.pop.from;
    const w = menu.offsetWidth;
    const h = menu.offsetHeight;
    const left = this.pop.kind === "ticks" ? r.left : r.right - w;
    menu.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, left))}px`;
    menu.style.top = `${r.bottom + 6 + h > innerHeight - 8 ? Math.max(8, r.top - h - 6) : r.bottom + 6}px`;
    if (menu.dataset.in === undefined) {
      menu.dataset.in = "";
      menu.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
    }
  }

  /** New page asked for from somewhere else: What next, or the Library. */
  private takeNewPage(): void {
    const asked = newPageAsked("pages");
    const d = this.device;
    if (asked === undefined || d === undefined || !sameId(asked, d.id) || this.library === undefined || this.flow.open) return;
    takeNewPageAsked();
    queueMicrotask(() => this.begin(d, this.linesOf(d, "pages").length));
  }

  private readonly onPointer = (e: PointerEvent): void => {
    if (this.trashAsks !== undefined && !e.composedPath().some((at) => at instanceof HTMLElement && at.classList.contains("sure"))) this.askTrash(undefined);
    if (this.pop === undefined) return;
    const path = e.composedPath();
    const menu = this.renderRoot.querySelector(".menu");
    if (menu !== null && path.includes(menu)) return;
    // Its own button closes it by itself.
    if (this.pop.back !== undefined && path.includes(this.pop.back)) return;
    this.pop = undefined;
  };

  private readonly onKey = (e: KeyboardEvent): void => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    const from = e.composedPath()[0];
    if (e.key === "Escape" && this.trashAsks !== undefined) {
      e.preventDefault();
      return this.askTrash(undefined);
    }
    const typing = from instanceof HTMLElement && (from.isContentEditable || from.matches("input:not([type=checkbox]), textarea, select"));
    if (this.pop !== undefined) {
      if (e.key === "Escape") {
        e.preventDefault();
        this.closePop(true);
      } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const items = [...this.renderRoot.querySelectorAll<HTMLElement>(".menu button")];
        const at = items.indexOf((this.renderRoot as ShadowRoot).activeElement as HTMLElement);
        items[(at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
      }
      return;
    }
    if (this.flow.open && e.key === "Escape" && from instanceof HTMLElement && from.closest(".np-col") !== null) {
      e.preventDefault();
      this.cancelNew();
      return;
    }
    if (typing || this.device === undefined || from instanceof HTMLElement && from.closest("dialog, [role=dialog], [role=radiogroup], [role=slider]") !== null) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      if (this.flow.open || this.stopped) return;
      e.preventDefault();
      this.step(e.key === "ArrowRight" ? 1 : -1);
    } else if (e.key === "Escape") {
      e.preventDefault();
      if (this.ask !== undefined) this.ask = undefined;
      else if (this.flow.open) this.cancelNew();
      // An open setting closes first: the panel has it in the slot.
      else if (this.dispatchEvent(new CustomEvent("wa-devices-escape", { bubbles: true, composed: true, cancelable: true }))) this.home();
    }
  };

  static override styles = [watchPagePreviewStyles, watchFrameStyles, phoneFrameStyles, statusPagesViewStyles, rowPictureStyles, libraryTicksStyles, newPageSheetStyles, devicePictureStyles, devicesStyles];
}

if (!customElements.get("wa-devices")) customElements.define("wa-devices", WaDevices);

declare global {
  interface HTMLElementTagNameMap {
    "wa-devices": WaDevices;
  }
}
