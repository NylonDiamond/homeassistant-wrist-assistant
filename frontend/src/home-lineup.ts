// `wa-home-lineup`: the part of Home's lineup for one device that comes
// from the library (plan step 6): its pages in swipe order with their
// pictures (hidden ones faded), its status pages, and the two menus it
// uses. Its own chunk, loaded by `home-lineup-hook.ts`, since the library
// store and the pictures are not in the panel's first download.

import { type DevicePlatform, nounFor } from "./device-platform.js";
import { LitElement, html, nothing, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import type { HassLike } from "./ha-api.js";
import { type LineupDrag, type LineupGroup, type LineupLine, type LineupLook, homeLineupStyles, lineupLookStyles, renderLineupGroup } from "./home-lineup-look.js";
import type { LibraryKind, MenuUnit } from "./library/client.js";
import { MENU_UNIT_TITLES, holdsRecord, itemsFor, menuFor, pagesDocumentFor, sameId, type Library, type LibraryPick } from "./library/model.js";
import { PAD_WIDER, renderMenuRowPicture, renderPageRowPicture, renderStatusRowPicture, rowPictureStyles, watchPictureHeight } from "./library/row-picture.js";
import { LibraryController } from "./library/store.js";
import { PagePhotoStore } from "./watch-pages/page-photo-store.js";
import { PageTextStore } from "./watch-pages/page-text-store.js";
import type { WatchTemplateRender } from "./watch-pages/app-model.js";
import type { OneLookPhotoLight } from "./watch-pages/one-look/glow.js";
import { libraryTicksStyles, renderTickAsk } from "./library/ticks.js";
import type { IconProvider } from "./renderer.js";
import { watchFrameStyles } from "./watch-frame.js";
import { inOrder, movedOrder } from "./watch-pages/all-pages-model.js";
import { changeDevicePicks, picksDirtyText } from "./watch-pages/all-pages-picks.js";
import { waitingEmptyText } from "./watch-pages/devices.js";
import { renderMoveWaitOut } from "./move-wait-out.js";
import { type PhoneMoves, SEED_MAY_LAND_EMPTY_TEXT, SEED_PENDING_ASK_TEXT, WAITING_FOR_WATCH_TEXT } from "./watch-settings.js";
import { picksIO } from "./watch-pages/all-pages-io.js";
import { keptWatchPagesDraft } from "./watch-pages/kept.js";
import { type UntickAsk, askUntick, tickItem } from "./watch-pages/library-editing-io.js";
import type { WatchPage } from "./watch-pages/model.js";
import { watchPagePreviewStyles } from "./watch-pages/preview.js";
import { watchCommandError } from "./watch-pages/save-note.js";
import { keptStatusPagesDraft } from "./watch-status-pages/draft.js";
import { statusPagesViewStyles } from "./watch-status-pages/view.js";
import { phoneDrawsLight } from "./phone-frame.js";

/** Pictures are drawn again at most this often for a new `hass`. */
const STATES_EVERY_MS = 2000;
/** A page card's picture: as wide as its card lets it be (`fitPictures`),
 * between these, in CSS pixels. An iPhone's is `PHONE_PICTURE_RATIO` of
 * that, so its taller page keeps the cards one height. */
const PAGE_PICTURE_MIN = 56;
const PAGE_PICTURE_MAX = 200;
const PHONE_PICTURE_RATIO = 40 / 56;
/** The share of a page card's width its picture takes. */
const PAGE_PICTURE_SHARE = 0.8;

export class WaHomeLineup extends LitElement {
  @property({ attribute: false }) ownerId = "";
  @property({ attribute: false }) kind: "watch" | "iphone" = "watch";
  /** What the device runs, for its noun ("iPhone", "phone", "watch"). */
  @property({ attribute: false }) platform?: DevicePlatform;
  /** The device is an iPad: iPad pages stand among its iPhone pages. */
  @property({ attribute: false }) pad = false;
  /** The home keeps phone pages: an iPhone has pages, status pages and
   * menus. Without them an iPhone has none, and nothing is drawn. */
  @property({ attribute: false }) phones = false;
  @property({ attribute: false }) icons?: IconProvider;
  @property({ attribute: false }) iconsTick = 0;
  /** Edit: open the thing in its tab's one editor, from this device. */
  @property({ attribute: false }) onEdit?: (kind: LibraryKind, id: string) => void;
  /** "Open in Pages" and the empty boxes' buttons: that tab's board, focused
   * on this device. */
  @property({ attribute: false }) onChange?: (kind: LibraryKind) => void;
  /** New page and New status page: made on this device and opened. */
  @property({ attribute: false }) onNew?: (kind: OrderedKind) => void;
  /** The device's name, for what a move or a remove says. */
  @property({ attribute: false }) deviceName = "";
  /** The watch's iPhone may still move its setup here (`LineupDraw`). */
  @property({ attribute: false }) waitsForIphone = false;
  /** What the wait lines know of that iPhone (`LineupDraw`). */
  @property({ attribute: false }) phoneMoves: PhoneMoves | undefined = false;
  /** The watch's own setup may still come here (`waitsForWatchSeed`). */
  @property({ attribute: false }) seedWaits = false;
  /** Its seed may still be landing (`seedMayLand`). */
  @property({ attribute: false }) seedMayLand = false;
  /** A first record on this watch asks first (`firstSaveAskText`). */
  @property({ attribute: false }) asksFirst = false;
  /** The app version the device reported (`LineupDraw`). */
  @property({ attribute: false }) appVersion?: string | null;
  /** Only this kind's group, for a part of the device's page that names one
   * (`devicePartOf`). Undefined: every group. */
  @property({ attribute: false }) only?: LibraryKind;
  @property({ attribute: false }) initialGroup?: string;
  /** Only these kinds' groups, in the library's order. Undefined: every
   * group (or `only`'s). */
  @property({ attribute: false }) kinds?: readonly LibraryKind[];
  /** How each group is drawn (`LineupLook`): a shelf on its own, a quiet
   * row in a list. Undefined: the folds. */
  @property({ attribute: false }) look?: LineupLook;

  /** The line being dragged: its kind, the order when it was picked up,
   * the order it would land in now (the cards it passes move aside), and
   * whether its slot has faded yet (after the browser drew the card it
   * drags, so that picture is the card at full strength). */
  @state() private drag?: { kind: OrderedKind; id: string; from: readonly string[]; order?: string[]; lifted: boolean };
  /** The order a drag asked for, shown until the read after its save. */
  @state() private orderAsked?: { kind: OrderedKind; ids: string[] };
  /** A move or a remove is on its way: nothing else starts. */
  @state() private busy?: string;
  /** A remove's question, when it would clear menu slots or taps. */
  @state() private ask?: UntickAsk;
  /** What the last move or remove did, under its group; a remove can be undone. */
  @state() private said?: { kind: OrderedKind; tone: "ok" | "warn" | "err"; text: string; undo?: () => void };

  private hassNow?: HassLike;
  private hassDrawnAt = 0;
  /** The page pictures' width, fitted to the cards (`fitPictures`). */
  private pageW = 112;
  private seen?: ResizeObserver;

  private readonly lib = new LibraryController(this, () => this.hassNow, () => (this.ownerId === "" ? [] : [this.ownerId]));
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

  protected override render(): TemplateResult {
    if (this.kind === "iphone" && !this.phones) return html``;
    const library = this.lib.library;
    if (library === undefined) {
      const state = this.lib.readState;
      return html`<p class="hl-empty">${state === "failed" ? (this.lib.store?.readError ?? "Could not read the library.") : state === "unsupported" ? "This integration has no library to read." : "Reading the pages…"}</p>`;
    }
    // The page's notes go once, with its pages, when its groups are drawn in
    // more than one place.
    const notes = this.kinds === undefined || this.kinds.includes("pages");
    const waits = notes && this.waitsForIphone && (["pages", "status_pages", "menus"] as const).some((k) => !holdsRecord(library, this.ownerId, k));
    return html`${waits ? renderMoveWaitOut(this.hassNow, { owner_watch_id: this.ownerId, device_name: this.deviceName, app_version: this.appVersion ?? null, owner_iphone_moves: this.phoneMoves === true, another_iphone_moves: this.phoneMoves === "another" }) : nothing}${notes && this.seedWaits && (["pages", "status_pages", "menus"] as const).some((k) => !holdsRecord(library, this.ownerId, k)) ? html`<p class="hl-empty hl-seed-wait" role="status">${WAITING_FOR_WATCH_TEXT}</p>` : nothing}<div class="hl-groups" style=${`--preview-scale:${62 / this.pageW}`}>${lineupGroups(library, this.ownerId, this.kind, {
      ...(this.hassNow === undefined ? {} : { hass: this.hassNow }),
      ...(this.icons === undefined ? {} : { icons: this.icons }),
      tick: this.iconsTick,
      ...(this.platform === undefined ? {} : { platform: this.platform }),
      pad: this.pad,
      photo: this.photoUrl,
      photoSize: this.photoSize,
      photoGlow: this.photoGlow,
      photoOn: this.photoOn,
      photoOnMask: this.photoOnMask,
      photoTick: this.photoTick,
      templatesOf: this.texts.rendersOf,
      pageWidth: this.pageW,
      onMenuPictureReady: () => this.requestUpdate(),
      waitsForIphone: this.waitsForIphone,
      phoneMoves: this.phoneMoves,
      seedMayLand: this.seedMayLand || this.seedWaits,
      ...(this.appVersion === undefined ? {} : { appVersion: this.appVersion }),
      arrange: {
        order: (kind) => (this.drag?.kind === kind && this.drag.order !== undefined ? this.drag.order
          : this.orderAsked?.kind === kind ? this.orderAsked.ids : undefined),
        // Only pages: their order is the order the device swipes them. A
        // status page opens from a tile or a menu slot, so its order shows
        // nowhere on the device.
        drag: (kind, pick, index, ids) => (kind === "pages" ? this.lineDrag(kind, pick, index, ids) : undefined),
        zone: (kind) => (kind === "pages" ? {
          onOver: (e) => { if (this.drag?.kind === kind) e.preventDefault(); },
          onDrop: (e) => { if (this.drag?.kind !== kind) return; e.preventDefault(); this.dropDrag(); },
        } : undefined),
        remove: (kind, pick, next) => ({
          title: `Take ${pick.entry.name} off ${this.device}`,
          busy: this.busy !== undefined,
          onClick: () => void this.takeOff(kind, pick, next),
        }),
        under: (kind) => this.renderUnder(kind),
      },
      onEdit: (kind, id) => this.onEdit?.(kind, id),
      onChange: (kind) => this.onChange?.(kind),
      ...(this.onNew === undefined ? {} : { onNew: this.onNew }),
    }).filter((g) => (this.only === undefined || g.key === this.only) && (this.kinds === undefined || (this.kinds as readonly string[]).includes(g.key)))
      .map((g) => renderLineupGroup(g, this.look === "row" ? g.key === this.initialGroup : g.key === this.initialGroup || this.only !== undefined, this.look))}</div>`;
  }

  /** A device's name for the words, or "this watch". */
  private get device(): string {
    return this.deviceName || `this ${this.pad ? "iPad" : nounFor(this.kind, this.platform)}`;
  }

  /** Under a group: a remove's question, or what the last change did. */
  private renderUnder(kind: OrderedKind): TemplateResult | undefined {
    const ask = this.ask;
    if (ask !== undefined && ask.kind === kind) {
      return renderTickAsk({ ownerId: ask.ownerId, text: ask.text, onRemove: () => void this.removeAsked(ask), onCancel: () => { this.ask = undefined; } });
    }
    const said = this.said;
    if (said === undefined || said.kind !== kind) return undefined;
    return html`<p class="hl-note ${said.tone}" role=${said.tone === "err" ? "alert" : "status"}>
      <span>${said.text}</span>
      ${said.undo === undefined ? nothing : html`<button type="button" ?disabled=${this.busy !== undefined} @click=${said.undo}>Undo</button>`}
    </p>`;
  }

  /** A line's drag in its kind's order: the cards it passes move aside to
   * show where it would land, and letting go there moves it; let go
   * anywhere else and they slide back. Alt and the arrow keys move it a
   * step. Off while a change is on its way. */
  private lineDrag(kind: OrderedKind, pick: LibraryPick, index: number, ids: readonly string[]): LineupDrag {
    const on = this.busy === undefined;
    const now = this.drag;
    return {
      on,
      dragging: now !== undefined && now.kind === kind && now.lifted && sameId(now.id, pick.id),
      onStart: (e) => {
        if (!on) return;
        this.drag = { kind, id: pick.id, from: [...ids], lifted: false };
        e.dataTransfer?.setData("text/plain", pick.id);
        if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
        requestAnimationFrame(() => {
          if (this.drag !== undefined && sameId(this.drag.id, pick.id)) this.drag = { ...this.drag, lifted: true };
        });
      },
      onOver: (e) => {
        const held = this.drag;
        if (held?.kind !== kind) return;
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
        if (sameId(held.id, pick.id)) return;
        const at = ids.findIndex((id) => sameId(id, held.id));
        if (at < 0) return;
        // Into the place of the card it is over: past it going forward,
        // before it going back. That card is then where the dragged one
        // was, away from the pointer, so the two never swap back and forth.
        const order = movedOrder(ids, held.id, at < index ? ids[index + 1] ?? null : pick.id);
        if (order.every((id, i) => id === ids[i])) return;
        this.flipFrom = this.linePlaces();
        this.drag = { ...held, order };
      },
      onDrop: (e) => {
        if (this.drag?.kind !== kind) return;
        e.preventDefault();
        this.dropDrag();
      },
      onEnd: () => {
        if (this.drag === undefined) return;
        // Let go outside the cards: they slide back.
        this.flipFrom = this.linePlaces();
        this.drag = undefined;
      },
      onKey: (e) => {
        if (!e.altKey || !on) return;
        const back = e.key === "ArrowUp" || e.key === "ArrowLeft";
        const forth = e.key === "ArrowDown" || e.key === "ArrowRight";
        if (!back && !forth) return;
        e.preventDefault();
        this.flipFrom = this.linePlaces();
        if (back && index > 0) void this.move(kind, { id: pick.id, before: ids[index - 1]! }, ids);
        if (forth && index < ids.length - 1) void this.move(kind, { id: pick.id, before: ids[index + 2] ?? null }, ids);
      },
    };
  }

  /** Let go over the cards: the order shown is the one saved. */
  private dropDrag(): void {
    const held = this.drag;
    this.drag = undefined;
    if (held?.order === undefined || held.order.every((id, i) => sameId(id, held.from[i]))) return;
    const at = held.order.findIndex((id) => sameId(id, held.id));
    void this.move(held.kind, { id: held.id, before: held.order[at + 1] ?? null }, held.from);
  }

  /** Where each page card is now, by its id, for `flip`. */
  private flipFrom?: Map<string, DOMRect>;

  private linePlaces(): Map<string, DOMRect> {
    const places = new Map<string, DOMRect>();
    for (const li of this.renderRoot.querySelectorAll<HTMLElement>(".hl-lines.strip > .hl-line")) {
      places.set(li.dataset.line ?? "", li.getBoundingClientRect());
    }
    return places;
  }

  /** Slide each page card from where it was (`flipFrom`) to its new place,
   * so a card moving aside is seen to move rather than to jump. */
  private flip(): void {
    const from = this.flipFrom;
    this.flipFrom = undefined;
    if (from === undefined || typeof window.matchMedia !== "function" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const li of this.renderRoot.querySelectorAll<HTMLElement>(".hl-lines.strip > .hl-line")) {
      const was = from.get(li.dataset.line ?? "");
      if (was === undefined || typeof li.animate !== "function") continue;
      for (const running of li.getAnimations()) running.cancel();
      const place = li.getBoundingClientRect();
      const dx = was.left - place.left;
      const dy = was.top - place.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
      li.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: 200, easing: "cubic-bezier(.2, .7, .2, 1)" });
    }
  }

  /** Move a pick in the device's order: one save of its record, as the
   * focused board does, then the library read again. Not while the
   * device's editor holds unsaved edits, which the save would land under. */
  private async move(kind: OrderedKind, change: { id: string; before: string | null }, ids: readonly string[]): Promise<void> {
    const hass = this.hassNow;
    const store = this.lib.store;
    if (hass === undefined || store === undefined || this.busy !== undefined) return;
    const dirty = (kind === "status_pages" ? keptStatusPagesDraft(this.ownerId)?.dirty : keptWatchPagesDraft(this.ownerId)?.dirty) ?? false;
    if (dirty) {
      this.said = { kind, tone: "warn", text: picksDirtyText(kind, this.device) };
      return;
    }
    this.busy = change.id;
    this.said = undefined;
    this.ask = undefined;
    this.orderAsked = { kind, ids: movedOrder([...ids], change.id, change.before) };
    try {
      const result = await changeDevicePicks(picksIO(hass), this.ownerId, kind, change);
      if (!result.ok) this.said = { kind, tone: "err", text: `Not moved on ${this.device}: ${result.message.replace(/\.$/, "")}.` };
    } catch (err) {
      this.said = { kind, tone: "err", text: watchCommandError(err).message };
    }
    await store.refresh();
    this.orderAsked = undefined;
    this.busy = undefined;
  }

  /** Take a pick off the device. When that would clear menu slots or taps
   * that open it, ask first (`askUntick`); else it goes at once, with Undo. */
  private async takeOff(kind: OrderedKind, pick: LibraryPick, next: string | null): Promise<void> {
    const store = this.lib.store;
    if (store === undefined || this.busy !== undefined) return;
    this.busy = pick.id;
    this.said = undefined;
    this.ask = undefined;
    const names = { item: pick.entry.name, device: this.device };
    try {
      // The line under the lineup offers its own Undo (`saidRemoved`).
      this.ask = await askUntick(this.hassNow, store, this.ownerId, kind, pick.id, names, { undo: false });
      if (this.ask === undefined) this.saidRemoved(kind, pick.id, names.item, next, store.noteFor(kind, pick.id));
    } finally {
      this.busy = undefined;
    }
  }

  /** Remove under its question, then say what it cleared. */
  private async removeAsked(ask: UntickAsk): Promise<void> {
    const store = this.lib.store;
    this.ask = undefined;
    if (store === undefined || this.busy !== undefined) return;
    const kind = ask.kind as OrderedKind;
    this.busy = ask.itemId;
    try {
      const result = await tickItem(this.hassNow, store, ask.ownerId, ask.kind, ask.itemId, false, ask.names, { undo: false });
      if (!result.ok) this.said = { kind, tone: "err", text: result.text };
      else if (result.note !== undefined) this.said = { kind, tone: result.note.kind === "ok" ? "ok" : "warn", text: result.note.text };
      else this.saidRemoved(kind, ask.itemId, ask.names.item, null, undefined);
    } finally {
      this.busy = undefined;
    }
  }

  /** "Took X off the watch", with Undo: put it back, where it was. */
  private saidRemoved(kind: OrderedKind, id: string, name: string, next: string | null, failed: string | undefined): void {
    if (failed !== undefined) {
      this.said = { kind, tone: "err", text: failed };
      return;
    }
    this.said = { kind, tone: "ok", text: `Took ${name} off ${this.device}.`, undo: () => void this.putBack(kind, id, next) };
  }

  /** Undo a remove: the pick goes back on, at the end, then before the one
   * that followed it. */
  private async putBack(kind: OrderedKind, id: string, next: string | null): Promise<void> {
    const store = this.lib.store;
    if (store === undefined || this.busy !== undefined) return;
    const read = this.lib.library;
    if (this.asksFirst && read !== undefined && !holdsRecord(read, this.ownerId, kind) && !window.confirm(SEED_PENDING_ASK_TEXT)) return;
    this.busy = id;
    this.said = undefined;
    try {
      const result = await tickItem(this.hassNow, store, this.ownerId, kind, id, true);
      if (!result.ok) {
        this.said = { kind, tone: "err", text: result.text };
        return;
      }
    } finally {
      this.busy = undefined;
    }
    const library = this.lib.library;
    const ids = library === undefined ? [] : itemsFor(library, this.ownerId, kind).map((p) => p.id);
    if (next !== null && ids.some((o) => sameId(o, next))) await this.move(kind, { id, before: next }, ids);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (typeof ResizeObserver === "undefined") return;
    this.seen = new ResizeObserver(() => this.fitPictures());
    this.seen.observe(this);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.seen?.disconnect();
    this.seen = undefined;
  }

  protected override updated(): void {
    this.flip();
    this.fitPictures();
  }

  /** Size the page pictures to the cards they stand in: the cards' width
   * comes from the grid, not from the pictures, so this settles at once. */
  private fitPictures(): void {
    const card = this.renderRoot.querySelector<HTMLElement>(":is(.collection[open], .hl-shelf) .hl-lines.strip .hl-line:not(.hl-new)")
      ?? this.renderRoot.querySelector<HTMLElement>(":is(.collection[open], .hl-shelf) .hl-lines.strip .hl-line");
    if (!card?.clientWidth) return;
    const inner = card.clientWidth - 16;
    // A phone's page is narrower than a watch's at one width: its picture
    // fills the card as a watch's does, so the width asked for is the
    // watch's that gives it.
    const share = this.kind === "iphone" ? PAGE_PICTURE_SHARE / PHONE_PICTURE_RATIO * 0.9 : PAGE_PICTURE_SHARE;
    const width = Math.max(PAGE_PICTURE_MIN, Math.min(PAGE_PICTURE_MAX, Math.floor((inner * share) / 4) * 4));
    if (width === this.pageW) return;
    this.pageW = width;
    this.requestUpdate();
  }

  static override styles = [watchPagePreviewStyles, watchFrameStyles, statusPagesViewStyles, rowPictureStyles, libraryTicksStyles, homeLineupStyles, lineupLookStyles];
}

/** The two kinds a device keeps in an order of its own. */
export type OrderedKind = "pages" | "status_pages";

/** A device's own order and picks, changed from Home: drag, remove, and
 * what to draw under a group while one is asked or done. */
export interface LineupArrange {
  /** The order a drag asked for, shown until the read after its save. */
  order?: (kind: OrderedKind) => readonly string[] | undefined;
  drag?: (kind: OrderedKind, pick: LibraryPick, index: number, ids: readonly string[]) => LineupDrag | undefined;
  /** The list's own drop: a card let go in a gap between cards still lands. */
  zone?: (kind: OrderedKind) => LineupGroup["zone"];
  /** `next` is the id after it, so an undo can put it back in its place. */
  remove?: (kind: OrderedKind, pick: LibraryPick, next: string | null) => LineupLine["remove"];
  under?: (kind: OrderedKind) => TemplateResult | undefined;
}

/** What the groups draw with. */
export interface LineupDraw {
  hass?: HassLike;
  icons?: IconProvider;
  tick?: number;
  /** A tile's icon photo's URL by its id once its bytes are in, and a
   * value that moves as more come in. */
  photo?: (id: string) => string | undefined;
  /** Its size, the light saved in it (Light Look), its On photo and that
   * photo's tint mask. */
  photoSize?: (id: string) => { width: number; height: number } | undefined;
  photoGlow?: (id: string) => OneLookPhotoLight | undefined;
  photoOn?: (id: string) => string | undefined;
  photoOnMask?: (id: string) => string | undefined;
  photoTick?: number;
  /** What Home Assistant made of a page's templates (`PageTextStore`). */
  templatesOf?: (page: WatchPage) => ReadonlyMap<string, WatchTemplateRender>;
  /** A watch page picture's width; an iPhone's is narrower. */
  pageWidth?: number;
  /** What the device runs, for its noun. Absent: the kind's Apple one. */
  platform?: DevicePlatform;
  /** The device is an iPad: each page says which kind it is. */
  pad?: boolean;
  /** Called once the menu pictures' code is in, to draw again. With none, a
   * menu's card has no picture. */
  onMenuPictureReady?: () => void;
  arrange?: LineupArrange;
  /** The watch's iPhone may still move its setup here (`noRecordStart` is
   * `wait`): a kind Home Assistant holds no record of says it waits for
   * that iPhone rather than that there is none. */
  waitsForIphone?: boolean;
  /** What the wait line knows of that iPhone (`phoneMovesOf`). */
  phoneMoves?: PhoneMoves;
  /** The watch's seed may still be landing (`seedMayLand`): a kind Home
   * Assistant holds no record of says nothing flat about what is on the watch,
   * as the watch may well hold some. */
  seedMayLand?: boolean;
  /** The app version the device reported, which decides whether its page
   * pictures draw One Look (`previewOneLook`). */
  appVersion?: string | null;
  onEdit: (kind: LibraryKind, id: string) => void;
  onChange: (kind: LibraryKind) => void;
  /** New page and New status page: one made on this device and opened. With
   * none, the last card opens the board, as Open in does. */
  onNew?: (kind: OrderedKind) => void;
}

/** The library's three groups for one device: pages, status pages, menus. */
export function lineupGroups(library: Library, ownerId: string, kind: "watch" | "iphone", draw: LineupDraw): LineupGroup[] {
  const word = draw.pad === true ? "iPad" : nounFor(kind, draw.platform);
  const iphone = kind === "iphone";
  const states = draw.hass?.states;
  const watchW = draw.pageWidth ?? PAGE_PICTURE_MIN;
  const pageW = iphone ? Math.round(watchW * PHONE_PICTURE_RATIO) : watchW;
  const arrange = draw.arrange;
  /** A kind's picks in the device's order, each with its drag and remove. */
  const linesOf = (k: OrderedKind, line: (pick: LibraryPick) => LineupLine): LineupLine[] => {
    const picks = inOrder(itemsFor(library, ownerId, k), arrange?.order?.(k));
    const ids = picks.map((p) => p.id);
    return picks.map((pick, i) => {
      const drag = arrange?.drag?.(k, pick, i, ids);
      const remove = arrange?.remove?.(k, pick, ids[i + 1] ?? null);
      return { ...line(pick), ...(drag === undefined ? {} : { drag }), ...(remove === undefined ? {} : { remove }) };
    });
  };
  const pageLines = linesOf("pages", (pick) => ({
    key: pick.id,
    name: pick.entry.name,
    // An iPad has iPhone pages too, so each says what it is.
    detail: draw.pad === true && pick.entry.deviceKind !== undefined ? `${pick.entry.detail} · ${pick.entry.deviceKind === "ipad" ? "iPad" : "iPhone"}` : pick.entry.detail,
    hidden: pick.hidden,
    picture: renderPageRowPicture({
      // As wide as an iPhone page beside it, so it fits the card.
      page: pick.entry.item as WatchPage, width: pick.entry.deviceKind === "ipad" ? Math.floor(pageW / PAD_WIDER) : pageW, iphone, light: phoneDrawsLight(draw.hass),
      ...(states === undefined ? {} : { states, home: draw.hass }),
      ...(draw.icons === undefined ? {} : { icons: draw.icons }),
      ...(draw.tick === undefined ? {} : { tick: draw.tick }),
      ...(draw.appVersion === undefined ? {} : { appVersion: draw.appVersion }),
      ...(draw.photo === undefined ? {} : { photo: draw.photo }),
      ...(draw.photoSize === undefined ? {} : { photoSize: draw.photoSize }),
      ...(draw.photoGlow === undefined ? {} : { photoGlow: draw.photoGlow }),
      ...(draw.photoOn === undefined ? {} : { photoOn: draw.photoOn }),
      ...(draw.photoOnMask === undefined ? {} : { photoOnMask: draw.photoOnMask }),
      ...(draw.photoTick === undefined ? {} : { photoTick: draw.photoTick }),
      ...(draw.templatesOf === undefined ? {} : { templates: draw.templatesOf(pick.entry.item as WatchPage) }),
    }),
    action: { label: "Edit", title: `Edit ${pick.entry.name}`, onClick: () => draw.onEdit("pages", pick.id) },
  }));
  const statusLines = linesOf("status_pages", (pick) => ({
    key: pick.id,
    name: pick.entry.name,
    detail: pick.entry.detail,
    hidden: pick.hidden,
    picture: renderStatusRowPicture({
      page: pick.entry.item, hass: draw.hass, width: pageW,
      ...(draw.icons === undefined ? {} : { icons: draw.icons }),
      ...(draw.tick === undefined ? {} : { tick: draw.tick }),
    }),
    action: { label: "Edit", title: `Edit ${pick.entry.name}`, onClick: () => draw.onEdit("status_pages", pick.id) },
  }));
  /** Whether a kind is empty only for now: this watch's iPhone may still move
   * its setup here. Its box says so and offers no button to start another. */
  const moving = (k: LibraryKind): boolean => draw.waitsForIphone === true && !holdsRecord(library, ownerId, k);
  /** A kind's empty line: its iPhone's move still to come, the watch's own
   * seed perhaps still landing, or none yet. */
  const empty = (k: LibraryKind, what: string, none: string): string =>
    moving(k) ? waitingEmptyText(what, `this ${word}`, draw.appVersion, draw.phoneMoves)
      : draw.seedMayLand === true && !holdsRecord(library, ownerId, k) ? SEED_MAY_LAND_EMPTY_TEXT
      : none;
  /** A kind's button in its empty box: its board, on this device. */
  const add = (k: LibraryKind, label: string, title: string): Pick<LineupGroup, "add"> => {
    if (moving(k)) return {};
    const make = draw.onNew;
    if (make !== undefined && (k === "pages" || k === "status_pages")) {
      const noun = k === "pages" ? "page" : "status page";
      return { add: { label: `New ${noun}`, title: `Make a ${noun} on this ${word} and open it`, onClick: () => make(k) } };
    }
    return { add: { label, title, onClick: () => draw.onChange(k) } };
  };
  const underPages = arrange?.under?.("pages");
  const zonePages = arrange?.zone?.("pages");
  const underStatus = arrange?.under?.("status_pages");
  const units: MenuUnit[] = ["anywhere", "entity"];
  const menuLines = units.flatMap((unit): LineupLine[] => {
    const menu = menuFor(library, ownerId, unit);
    if (menu === undefined) return [];
    return [{
      key: unit,
      name: menu.name,
      // Its kind under its name, unless the name says it already.
      ...(menu.name.trim().toLowerCase() === MENU_UNIT_TITLES[unit].toLowerCase() ? {} : { detail: MENU_UNIT_TITLES[unit] }),
      ...(draw.onMenuPictureReady === undefined ? {} : {
        // As tall as a page's picture beside it. Only the Anywhere menu's
        // page switcher names pages.
        picture: renderMenuRowPicture({
          menu, hass: draw.hass, icons: draw.icons, onReady: draw.onMenuPictureReady,
          height: watchPictureHeight(watchW),
          ...(draw.tick === undefined ? {} : { tick: draw.tick }),
          ...(unit === "anywhere" ? { pages: pagesDocumentFor(library, ownerId) } : {}),
        }),
      }),
      action: { label: "Edit", title: `Edit ${menu.name}`, onClick: () => draw.onEdit("menus", menu.id) },
    }];
  });
  return [
    {
      key: "pages", title: "Pages", icon: "pages", hue: "var(--wa-hue-green)", sub: `What you swipe through on the ${word}, in this order.`,
      lines: pageLines, strip: true, empty: empty("pages", "pages", `No pages on this ${word} yet.`),
      change: { label: "Open in Pages", title: `Add, order and hide pages on this ${word}, on the Pages tab`, onClick: () => draw.onChange("pages") },
      ...add("pages", "Add pages", `Open the Pages tab, focused on this ${word}`),
      ...(underPages === undefined ? {} : { under: underPages }),
      ...(zonePages === undefined ? {} : { zone: zonePages }),
    },
    {
      key: "status_pages", title: "Status pages", icon: "checklist", hue: "var(--wa-hue-yellow)", sub: "Lists that show the state of many things at once.",
      // Cards with their pictures as big as a page's, but no numbers: a
      // status page's order shows nowhere on the device.
      lines: statusLines, strip: true, numbered: false, empty: empty("status_pages", "status pages", `No status pages on this ${word} yet.`),
      ...(underStatus === undefined ? {} : { under: underStatus }),
      change: { label: "Open in Status pages", title: `Add, order and hide status pages on this ${word}, on the Status pages tab`, onClick: () => draw.onChange("status_pages") },
      ...add("status_pages", "Add status pages", `Open the Status pages tab, focused on this ${word}`),
    },
    {
      key: "menus", title: "Menus", icon: "radial", hue: "var(--wa-hue-orange)", sub: "The round menus that open when you hold.",
      // Cards like the status pages': a menu's order means nothing.
      lines: menuLines, strip: true, numbered: false, empty: empty("menus", "menus", `This ${word} uses no menu yet.`),
      change: { label: "Open in Menus", title: `Pick the menus this ${word} uses, on the Menus tab`, onClick: () => draw.onChange("menus") },
      ...add("menus", "Pick a menu", `Open the Menus tab, focused on this ${word}`),
    },
  ];
}

if (!customElements.get("wa-home-lineup")) customElements.define("wa-home-lineup", WaHomeLineup);

declare global {
  interface HTMLElementTagNameMap {
    "wa-home-lineup": WaHomeLineup;
  }
}
