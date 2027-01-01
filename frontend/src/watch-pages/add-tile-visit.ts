// One visit to Add a tile: what the view remembers while it is open, and the
// one way a device or a kind gets onto the page. A click, the Enter key and a
// drag onto the page all end in `addOffer`; the pointer resting on a row, or the
// arrow keys on it, show the very tile that add would make, in the place it
// would take (`showOffer`), without a step in the history.
//
// What the visit added is read off the page: a tile taken back by Undo, by a
// second click on its row or by Delete is not on it, and not counted. The rows
// and the cards are `add-tile-devices.ts` and `add-tile.ts`.

import { nothing } from "lit";
import { AsyncDirective, directive } from "lit/async-directive.js";
import { WATCH_ADD_BUSY_TEXT, WATCH_ADD_FULL_TEXT, WATCH_ADD_MANY, WATCH_ADD_MANY_FULL_TEXT, WATCH_ADD_MAYBE_KEY, WatchAddListCache, watchAddRefusalText } from "./add-tile-list.js";
import type { WatchAddSample } from "./add-tile-samples.js";
import type { WatchLibraryKind } from "./catalog.js";
import { deleteWatchTile, findWatchPage, sameWatchId } from "./edit.js";
import type { AddDrag } from "./editor-gestures.js";
import type { AddTileHost } from "./editor-host.js";
import { type PlacedWatchTile, type WatchPage, type WatchPageTile, type WatchPagesDocument, tileEntityId, watchPageTiles } from "./model.js";
import { TILE_OWN_KEY } from "./page-styles.js";
import { endPageTry, tryPageEdit } from "./page-settings.js";
import type { WatchPagePreviewInput } from "./preview.js";
import { type WatchTileAdd, addNewWatchTile, addWatchTile, newWatchTile, watchAddEntityId, watchAddRefusal, watchOnceTile } from "./tile-new.js";

export type LinkKind = "pageLink" | "peekLink";
/** Which list is open under the kind buttons: pages to link to, the
 * iPhone's library of one kind, or the home map's floors for a Home map
 * tile or a map page. */
export type OpenList = LinkKind | WatchLibraryKind | "homeMap" | "mapPage" | `live:${string}` | `look:${string}`;

/** How the editor's pictures draw a page: where its tiles stand, and what a
 * tile face is drawn with. */
export interface AddTilePictureFrame {
  layout: { tiles: readonly PlacedWatchTile[]; unit: number };
  /** The face's input at `scale` CSS pixels a point. */
  input(scale: number): WatchPagePreviewInput;
}

/** The view's host: the Add tile host, and what the page editor adds for the
 * pictures, the bar and the stage beside it. Without them a card shows its
 * kind's symbol, nothing is shown before it is added, and nothing drags. */
export interface AddTileViewHost extends AddTileHost {
  /** The frame the editor's pictures draw `page` in. A getter that hands
   * back a function. */
  readonly pictureFrame?: (page: WatchPage) => AddTilePictureFrame | undefined;
  /** Changes whenever the same page would be drawn another way (another
   * device, live states on or off): the pictures are drawn again then. */
  readonly pictureKey?: string;
  /** The draft's own undo. */
  readonly undo?: () => void;
  /** The view is a sheet over the page, on a narrow screen: nothing drags, and
   * the search does not take the keys by itself. */
  readonly sheet?: boolean;
  /** The document with `tile` where an add would put it now, or undefined when
   * the page has no room for it. */
  readonly landing?: (tile: WatchPageTile) => WatchPagesDocument | undefined;
  /** `next`, the document with several new tiles, with each where an add would
   * put it now, or undefined when the page has no room for them all. */
  readonly landingAll?: (next: WatchPagesDocument, ids: readonly string[]) => WatchPagesDocument | undefined;
  /** Bring a tile the page only shows for now into view. */
  readonly reveal?: (tileId: string) => void;
  /** Take a tile off the page again. */
  readonly takeOut?: (tileId: string) => void;
  /** A press on a device or a kind that may become a drag onto the page. */
  readonly dragAdd?: (e: PointerEvent, drag: AddDrag) => void;
  /** Whether this click only ends a drag, asked once per click. */
  readonly dragged?: () => boolean;
}

/** Where one looks for a tile: a room, a kind of thing, or the tiles that are no
 * device. */
export type AddPlaceTab = "rooms" | "kinds" | "other";

/** What the view remembers between draws. One object, changed in place
 * and only here and in the modules that draw it. */
export interface AddTileView {
  /** The page the view adds to: another page starts a fresh view. */
  pageId: string;
  query: string;
  /** Where the view is: undefined until its first draw, which starts at the
   * page's own room. */
  tab: AddPlaceTab | undefined;
  /** The place picked there: a room's id, a kind, a group of special tiles. */
  place: string | undefined;
  /** The place the pointer rests on in the list: what is in it shows until the
   * pointer leaves, and the one picked stays picked. */
  peek: string | undefined;
  /** The one the wait is for. */
  peekNext: string | undefined;
  peekWait: ReturnType<typeof setTimeout> | undefined;
  /** Puts the column back where it was before the first peek. */
  peekBack: (() => void) | undefined;
  /** The kind picked over a room's devices. */
  chip: string | undefined;
  /** On a narrow screen: what is in the place shows, not the list of them. */
  inside: boolean;
  /** What does not answer now shows too. */
  away: boolean;
  /** How many rows a long list draws, 0 for its first ones. */
  shown: number;
  /** The room the page is about, worked out once a visit, so the list does not
   * turn round while tiles are added. Null for none. */
  pageRoom: string | null | undefined;
  /** The option the arrow keys are on; undefined until they are used. */
  highlighted: string | undefined;
  /** Which list is open under the kind buttons. */
  links: OpenList | undefined;
  /** What each tile this visit added is said to be, by its id, in order. */
  said: Map<string, string>;
  /** Why the last press added nothing, while the page is as it was then. */
  note: { text: string; document: WatchPagesDocument } | undefined;
  /** The card just used, which answers with a short motion. */
  just: string | undefined;
  /** The kinds' pictures, made again when the page's look changes. */
  samples: Map<string, { look: string; from: unknown; sample: WatchAddSample | undefined }>;
  /** The floor a map page waits on while its question shows. */
  mapAsk: string | undefined;
  /** The tile last made for a row or a card: what it shows is what it adds. */
  made: { key: string; document: WatchPagesDocument; tile: WatchPageTile } | undefined;
  /** The tiles last made for an Add all, as `made`. */
  madeAll: { key: string; offers: string; document: WatchPagesDocument; all: ManyTiles } | undefined;
  /** The Add all that asks first, by its key. */
  asking: string | undefined;
  /** What the pointer is on, and the wait before the page shows it. */
  over: string | undefined;
  wait: ReturnType<typeof setTimeout> | undefined;
  /** What was just clicked: it shows nothing until the pointer has left it. */
  quiet: string | undefined;
  cache: WatchAddListCache;
}

export const ADD_VIEW_KEY = "addTile:view";
/** Set when the view's body leaves the tree, which is how this module learns
 * that it closed: the next draw is a new visit. */
const ENDED_KEY = "addTile:ended";

/** What a visit starts without, whether the page is another or not. */
const newVisit = () => ({
  shown: 0,
  inside: false,
  peek: undefined,
  peekNext: undefined,
  peekBack: undefined,
  away: false,
  pageRoom: undefined,
  highlighted: undefined,
  links: undefined,
  said: new Map<string, string>(),
  note: undefined,
  just: undefined,
  mapAsk: undefined,
  made: undefined,
  madeAll: undefined,
  asking: undefined,
  over: undefined,
  quiet: undefined,
});

/** The view for this draw. A visit to another page starts over; a new visit
 * to the same page keeps the place (a person often comes back for one more
 * from the same room) and starts the rest over. */
export function addTileView(host: AddTileHost): AddTileView {
  let view = host.uiState.get(ADD_VIEW_KEY) as AddTileView | undefined;
  if (view === undefined || view.pageId !== host.pageId) {
    view = { pageId: host.pageId, query: "", tab: undefined, place: undefined, chip: undefined, samples: new Map(), wait: undefined, peekWait: undefined, cache: view?.cache ?? new WatchAddListCache(), ...newVisit() };
    host.uiState.set(ADD_VIEW_KEY, view);
  } else if (host.uiState.get(ENDED_KEY) === true) {
    Object.assign(view, newVisit(), { query: "" });
  }
  host.uiState.delete(ENDED_KEY);
  return view;
}

/** Marks the visit ended when the view leaves the tree (it was closed),
 * and not when the whole editor only left and came back. The page then shows
 * nothing that is not on it. */
class VisitWatch extends AsyncDirective {
  private host: AddTileHost | undefined;

  render(host: AddTileHost) {
    this.host = host;
    return nothing;
  }

  protected override disconnected(): void {
    const host = this.host;
    if (host === undefined) return;
    host.uiState.set(ENDED_KEY, true);
    const view = host.uiState.get(ADD_VIEW_KEY) as AddTileView | undefined;
    if (view === undefined) return;
    hideOffer(host, view);
    dropPeek(view);
  }

  protected override reconnected(): void {
    this.host?.uiState.delete(ENDED_KEY);
  }
}

export const visitWatch = directive(VisitWatch);

/** The tiles this visit added that are on the page, in the order added. */
export function addedHere(host: AddTileHost, view: AddTileView): { id: string; entityId: string; text: string }[] {
  const tiles = new Map(watchPageTiles(host.page).map((t) => [t.id, t]));
  return [...view.said].flatMap(([id, text]) => {
    const tile = tiles.get(id);
    return tile === undefined ? [] : [{ id, entityId: tileEntityId(tile), text }];
  });
}

/** The tile this visit added for an entity, the last one when there are more:
 * the one a second click takes out. The page may hold others for it, which were
 * there before. */
export function addedTileId(host: AddTileHost, view: AddTileView, entityId: string): string | undefined {
  return addedHere(host, view).filter((a) => a.entityId === entityId).pop()?.id;
}

export function sayWhy(host: AddTileHost, view: AddTileView, text: string): void {
  view.note = { text, document: host.document };
  host.requestUpdate();
}

// ── a place under the pointer ─────────────────────────────────────────────

/** How long the pointer rests on a place before what is in it shows, ms, how
 * long on the next one, and how long it stays once the pointer left the list. */
const PEEK_REST_MS = 70;
const PEEK_NEXT_MS = 30;
const PEEK_HIDE_MS = 110;

/** Show what is in `place` while the pointer is on it. `toStart` brings its
 * start into view and hands back the way to where the column was. */
export function peekPlace(host: AddTileHost, view: AddTileView, place: string, toStart: () => (() => void) | undefined): void {
  // A pointer that moves about on one row does not start the wait again.
  if (view.peekNext === place) return;
  const next = place === view.place ? undefined : place;
  clearTimeout(view.peekWait);
  view.peekWait = undefined;
  view.peekNext = undefined;
  if (view.peek === next) return;
  view.peekNext = place;
  view.peekWait = setTimeout(() => {
    view.peekWait = undefined;
    view.peekNext = undefined;
    if (view.query.trim() !== "") return;
    if (next === undefined) return endPeek(host, view);
    view.peek = next;
    view.peekBack ??= toStart();
    host.requestUpdate();
  }, view.peek === undefined ? PEEK_REST_MS : PEEK_NEXT_MS);
}

/** The pointer left the list: the place picked shows again. */
export function leavePeek(host: AddTileHost, view: AddTileView): void {
  clearTimeout(view.peekWait);
  view.peekNext = undefined;
  view.peekWait = view.peek === undefined ? undefined : setTimeout(() => endPeek(host, view), PEEK_HIDE_MS);
}

function endPeek(host: AddTileHost, view: AddTileView): void {
  const back = view.peekBack;
  dropPeek(view);
  host.requestUpdate();
  back?.();
}

/** Forget it, and stay where the column is: a place was picked, or the view
 * closed. */
export function dropPeek(view: AddTileView): void {
  clearTimeout(view.peekWait);
  Object.assign(view, { peek: undefined, peekNext: undefined, peekWait: undefined, peekBack: undefined });
}

// ── one device or kind ───────────────────────────────────────────────────

/** Something the view can add. */
export interface AddOffer {
  /** Its own name in the view. */
  key: string;
  /** `page` is the page as the add finds it, when that is not the host's. */
  add: (page?: WatchPage) => WatchTileAdd;
  /** The name on the stage's pill while the page only shows it. */
  label: string;
  /** What the bar says once it is there. */
  said: string;
  /** Its name in "is already on this page", for a tile a page holds once. */
  name?: string | undefined;
  /** The person picked what it is under the finger, so it stays that on a page
   * whose tiles of the kind are another. */
  picked?: boolean;
  after?: (tileId: string) => void;
}

/** The key of what a tile is under the finger. */
const CONTROL_KEY = "tileControl";

function made(offer: AddOffer, page: WatchPage | undefined): WatchPageTile {
  const tile = newWatchTile(offer.add(), page);
  // Where the page needs no word of it, `dressed` (editor-moves.ts) drops it.
  return offer.picked === true ? { ...tile, [TILE_OWN_KEY]: [CONTROL_KEY] } : tile;
}

/** The tile an offer makes on the page as it is: made once, so the one shown
 * under the pointer is the one a click adds. */
function tileOf(host: AddTileHost, view: AddTileView, offer: AddOffer): WatchPageTile {
  const { document } = host;
  if (view.made?.key !== offer.key || view.made.document !== document) {
    view.made = { key: offer.key, document, tile: made(offer, findWatchPage(document, host.pageId)) };
  }
  return view.made.tile;
}

/** Add one tile, select it, count it. False, with the reason in the bar, when
 * nothing was added. */
export function addOffer(host: AddTileViewHost, view: AddTileView, offer: AddOffer): boolean {
  hideOffer(host, view);
  // It shows its tile again once the pointer has been off it.
  view.quiet = offer.key;
  if (host.busy) {
    sayWhy(host, view, WATCH_ADD_BUSY_TEXT);
    return false;
  }
  const { document, pageId } = host;
  const add = offer.add();
  const refusal = watchAddRefusal(document, pageId, watchAddEntityId(add));
  if (refusal !== undefined) {
    sayWhy(host, view, watchAddRefusalText(refusal, offer.name));
    return false;
  }
  const result = addNewWatchTile(document, pageId, add, { last: true, tile: tileOf(host, view, offer) });
  const id = result.tile?.id;
  // Before the edit: "Make it scroll", pressed later, adds this very tile.
  if (typeof id === "string") view.said.set(id, offer.said);
  view.made = undefined;
  if (!host.apply(result.document)) {
    sayWhy(host, view, WATCH_ADD_FULL_TEXT);
    return false;
  }
  view.note = undefined;
  if (typeof id === "string") host.selectTile(id);
  host.requestUpdate();
  if (typeof id === "string") offer.after?.(id);
  return true;
}

// ── several at once ──────────────────────────────────────────────────────

/** Several devices added with one press, in one undo step. */
export interface AddMany {
  key: string;
  offers: readonly AddOffer[];
  /** The name on the stage's pill while the page only shows them. */
  label: string;
}

interface ManyTiles {
  /** The document with all of them, not placed yet. */
  next: WatchPagesDocument;
  ids: string[];
  said: Map<string, string>;
}

/** The tiles an Add all makes, once for the page as it is: those shown are
 * those added. Each is made for the page with the ones before it. */
function tilesOfMany(host: AddTileHost, view: AddTileView, many: AddMany): ManyTiles {
  const { document, pageId } = host;
  // The search has one key whatever is typed: the offers say which they are.
  const offers = many.offers.map((offer) => offer.key).join("\n");
  if (view.madeAll?.key === many.key && view.madeAll.offers === offers && view.madeAll.document === document) return view.madeAll.all;
  const all: ManyTiles = { next: document, ids: [], said: new Map() };
  for (const offer of many.offers) {
    const page = findWatchPage(all.next, pageId);
    const add = offer.add(page);
    if (page === undefined || watchAddRefusal(all.next, pageId, watchAddEntityId(add)) !== undefined) continue;
    const tile = newWatchTile(add, page);
    if (typeof tile.id !== "string") continue;
    all.next = addWatchTile(all.next, pageId, tile, true);
    all.ids.push(tile.id);
    all.said.set(tile.id, offer.said);
  }
  view.madeAll = { key: many.key, offers, document, all };
  return all;
}

/** Add them all, and select the last. */
export function addMany(host: AddTileViewHost, view: AddTileView, many: AddMany): boolean {
  hideOffer(host, view);
  view.quiet = many.key;
  view.asking = undefined;
  if (host.busy) {
    sayWhy(host, view, WATCH_ADD_BUSY_TEXT);
    return false;
  }
  const { next, ids, said } = tilesOfMany(host, view, many);
  if (ids.length === 0) return false;
  for (const [id, text] of said) view.said.set(id, text);
  view.madeAll = undefined;
  if (!host.apply(next)) {
    sayWhy(host, view, WATCH_ADD_MANY_FULL_TEXT);
    return false;
  }
  view.note = undefined;
  host.selectTile(ids[ids.length - 1]!);
  host.requestUpdate();
  return true;
}

/** Draw the page as they would leave it, as `showOffer` does for one. More than
 * an add asks about first are not shown. */
export function showMany(host: AddTileViewHost, view: AddTileView, many: AddMany): void {
  const land = host.landingAll;
  if (land === undefined || many.offers.length > WATCH_ADD_MANY) return;
  restOn(host, view, many.key, many.label, () => {
    const { next, ids } = tilesOfMany(host, view, many);
    const placed = ids.length === 0 ? undefined : land(next, ids);
    return placed === undefined ? undefined : { next: placed, ids };
  });
}

/** The handlers of an Add all: `press` is the click. */
export function manyEvents(host: AddTileViewHost, view: AddTileView, many: () => AddMany, press: () => void) {
  return {
    move: (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.buttons === 0) showMany(host, view, many());
    },
    leave: () => leaveOffer(host, view),
    click: press,
  };
}

/** A press on a card whose tile a page holds once, while it is there: taken
 * out when this visit added it. One that was there before stays, with all that
 * is set on it: it is picked, so the person sees where it is. */
export function takeOutOnce(host: AddTileViewHost, view: AddTileView, offer: AddOffer): void {
  const id = watchOnceTile(host.page, watchAddEntityId(offer.add()))?.id;
  if (typeof id !== "string") return;
  if (!addedHere(host, view).some((a) => a.id === id)) {
    hideOffer(host, view);
    view.quiet = offer.key;
    host.selectTile(id);
    host.reveal?.(id);
    sayWhy(host, view, watchAddRefusalText("onPage", offer.name ?? offer.label));
    return;
  }
  takeOutAdded(host, view, id, offer.key);
}

/** Take a tile this visit added off the page again. `key` is its row or card. */
export function takeOutAdded(host: AddTileViewHost, view: AddTileView, id: string, key: string): void {
  hideOffer(host, view);
  if (host.busy) {
    sayWhy(host, view, WATCH_ADD_BUSY_TEXT);
    return;
  }
  // Taken out is taken out: it is not shown again until the pointer comes back.
  view.quiet = key;
  view.note = undefined;
  if (host.takeOut !== undefined) host.takeOut(id);
  else if (host.apply(deleteWatchTile(host.document, host.pageId, id)) && sameWatchId(host.tileId, id)) host.selectTile(undefined);
  // The one added before it is what the person goes on with.
  const last = addedHere(host, view).pop();
  if (last !== undefined && !host.busy) host.selectTile(last.id);
  host.requestUpdate();
}

// ── shown before it is added ─────────────────────────────────────────────

/** How long the pointer rests on a row before the page shows its tile, ms, and
 * how long once the page shows another's: reading down the list, each follows
 * at once. */
const SHOW_REST_MS = 90;
const SHOW_NEXT_MS = 25;
/** How long the tile stays once the pointer has left, ms: the gap to the next
 * row does not put the page back in between. */
const HIDE_MS = 50;

function showing(host: AddTileHost): boolean {
  return host.uiState.has(WATCH_ADD_MAYBE_KEY);
}

/** Put the page back as it is. */
export function hideOffer(host: AddTileHost, view: AddTileView): void {
  if (view.wait !== undefined) clearTimeout(view.wait);
  view.wait = undefined;
  view.over = undefined;
  if (host.uiState.delete(WATCH_ADD_MAYBE_KEY)) endPageTry(host);
}

/** Draw the page as adding it would leave it, once the pointer or the keys have
 * rested on it. A page with no room for it stays as it is. */
export function showOffer(host: AddTileViewHost, view: AddTileView, offer: AddOffer): void {
  const landing = host.landing;
  if (landing === undefined) return;
  restOn(host, view, offer.key, offer.label, () => {
    if (watchAddRefusal(host.document, host.pageId, watchAddEntityId(offer.add())) !== undefined) return undefined;
    const tile = tileOf(host, view, offer);
    const next = landing(tile);
    return next === undefined || typeof tile.id !== "string" ? undefined : { next, ids: [tile.id] };
  });
}

/** Show what `land` gives once the pointer or the keys have rested on `key`. */
function restOn(host: AddTileViewHost, view: AddTileView, key: string, label: string, land: () => { next: WatchPagesDocument; ids: readonly string[] } | undefined): void {
  if (view.over === key || view.quiet === key) return;
  view.quiet = undefined;
  view.over = key;
  if (view.wait !== undefined) clearTimeout(view.wait);
  view.wait = setTimeout(() => {
    view.wait = undefined;
    if (host.uiState.delete(WATCH_ADD_MAYBE_KEY)) endPageTry(host);
    const landed = host.busy ? undefined : land();
    if (landed === undefined) return;
    host.uiState.set(WATCH_ADD_MAYBE_KEY, new Set(landed.ids));
    tryPageEdit(host, () => landed.next, label);
    host.reveal?.(landed.ids[0]!);
  }, showing(host) ? SHOW_NEXT_MS : SHOW_REST_MS);
}

/** The pointer left it. */
function leaveOffer(host: AddTileHost, view: AddTileView): void {
  view.quiet = undefined;
  view.over = undefined;
  if (view.wait !== undefined) clearTimeout(view.wait);
  view.wait = setTimeout(() => hideOffer(host, view), HIDE_MS);
}

/** The handlers of a row or a card that adds. `press` is the click itself: the
 * add, or taking the tile out again while a click does that (`there`). */
export function offerEvents(host: AddTileViewHost, view: AddTileView, offer: () => AddOffer, there: () => boolean, press: () => void) {
  return {
    down: (e: PointerEvent) => {
      if (there() || host.sheet === true) return;
      host.dragAdd?.(e, {
        make: () => {
          hideOffer(host, view);
          const o = offer();
          return watchAddRefusal(host.document, host.pageId, watchAddEntityId(o.add())) === undefined ? tileOf(host, view, o) : undefined;
        },
        drop: () => { addOffer(host, view, offer()); },
      });
    },
    // A move, not an enter: a row the list slid under a still pointer is not
    // one the person pointed at.
    move: (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.buttons !== 0 || there()) return;
      showOffer(host, view, offer());
    },
    leave: () => leaveOffer(host, view),
    click: () => {
      if (host.dragged?.() === true) return;
      press();
    },
  };
}
