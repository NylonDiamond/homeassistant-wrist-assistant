// The Add a tile view (the page editor plan, "Add tile"). It stands in the
// editor's settings column, or in its sheet on a narrow screen, so the page
// stays in view and shows each new tile as it lands.
//
// At its top, which stays in view, the search, what this visit added with Undo,
// and Done. Under it the home's devices by room (`add-tile-devices.ts`), then
// "Other tiles": every kind that is no device (the live tiles for the whole
// home, a room, a day or a thing first), each a card with a picture of
// the tile it adds, drawn by the stage's own tile face from a small page of its
// own (`add-tile-samples.ts`). They stand in groups named for what a tile is
// for: Go somewhere (go to page, peek page, status page) with Layout beside it
// (spacer, header) as two small cards, House buttons (Leaving, Hush,
// Lock Up, Home Check), Do something (Assist, Speak, HTTP action, Point
// control) and Show something (Music, Template, the Home map kinds once the
// home has a map with a floor, Designer). Last, on an iPhone's page, the kinds
// only the iPhone draws: a map, a chart, a text field and a web card. A kind
// that needs an answer first (which page, which floor, which action) opens its
// short list under its row of cards. With no catalog, one line says where the
// library lists come from; without Music Assistant, Music is off and one line
// says why.
//
// Every row and card is added the same three ways (`add-tile-visit.ts`): a
// click, Enter from the search, or a drag onto the page; the page shows it in
// its place while the pointer rests on it. The view stays open, so a person can
// fill a page in one visit, each add an undo step of its own. It ends with
// Done, Escape, the way back to the page, or a click on a tile in the preview,
// which opens that tile's settings (`<wa-page-editor>` does that). A Designer
// tile and a map page end it themselves: the first needs its settings next, the
// second takes no more tiles.
//
// Everything this module needs comes through its host (`AddTileViewHost`); it
// edits only through `host.apply`. The words and the groups are
// `add-tile-list.ts`, the rules `add-tile-styles.ts`, and the view's state is in
// `host.uiState`, which outlives the draws Home Assistant causes several times a
// second.

import { betaPill } from "../editors.js";
import { type TemplateResult, html, nothing, svg } from "lit";
import { goToWatchHttpActions } from "../shell.js";
import { type UiIconName, uiIcon } from "../ui-icons.js";
import {
  type WatchAddCardKey,
  type WatchAddGroupKey,
  type WatchAddPool,
  type WatchAppAddButton,
  type WatchPhoneAddButton,
  WATCH_ADD_BUSY_TEXT,
  WATCH_ADD_GROUPS,
  WATCH_ADD_GROUP_TITLES,
  WATCH_ADD_KIND_WORDS,
  WATCH_ADD_VIEW_WORDS,
  WATCH_APP_ADD_BUTTONS,
  WATCH_DESIGNER_ADD_WORDS,
  WATCH_LIVE_GROUP_FEW,
  WATCH_LIVE_GROUP_KEYS,
  WATCH_PHONE_ADD_BUTTONS,
  watchAddCardFinds,
  watchAddKindFirst,
  watchAddLooks,
  watchAddOnPageText,
  watchAddRefusalText,
  watchAddedCountText,
  watchAppAdd,
  watchAppAddBlockedText,
  watchLiveCardFace,
  watchPhoneAdd,
  watchPhoneGroupTitle,
  watchPhoneLandsText,
} from "./add-tile-list.js";
import { addDevices, addPool, closeLooks, deviceOffer, fewerLooks, renderAddSearch, rowName } from "./add-tile-devices.js";
import { watchPageRoom } from "./add-tile-rooms.js";
import { type WatchAddOpens, type WatchAddSample, watchAddDeviceSample, watchAddSample } from "./add-tile-samples.js";
import {
  type AddOffer,
  type AddTileView,
  type AddTileViewHost,
  type LinkKind,
  type OpenList,
  addOffer,
  addTileView,
  addedHere,
  hideOffer,
  offerEvents,
  sayWhy,
  takeOutOnce,
  visitWatch,
} from "./add-tile-visit.js";
import {
  type WatchCatalog,
  type WatchCatalogEntry,
  type WatchLibraryKind,
  WATCH_LIBRARY_WORDS,
  WATCH_NO_CATALOG_TEXT,
  WATCH_NO_HTTP_ACTIONS_TEXT,
  WATCH_ON_IPHONE_TEXT,
  type WatchCatalogHTTPAction,
  watchCatalogEntries,
  watchCatalogFromWatch,
  watchCatalogKnows,
  watchCatalogListedFor,
  watchCatalogSubtitle,
  watchCatalogWarning,
  watchHttpScreenOffered,
  watchLibraryLister,
  watchNoPhoneLibraryText,
} from "./catalog.js";
import { type AddTileHost, hostDevice, hostDeviceNoun, phoneWordsFor, watchLinkDocument } from "./editor-host.js";
import { type LiveCar, liveAsksCar, liveAsksRoom, liveEntityOf, liveOffers } from "./live-home.js";
import { type LiveFace, PAD_FACES, isLiveEntityId, isLiveTile, liveFaceOff, liveTileFace, readLive } from "./live-tiles.js";
import { type HomeMapFloor, homeMapFloorName } from "../home-map/model.js";
import { WATCH_HOME_MAP_ADD_WORDS, watchHomeMapAddFloors, watchHomeMapAddedText } from "./home-map-tile.js";
import { WATCH_MAP_PAGE_WORDS, makeWatchMapPage, watchMapPageAddRemovedCount } from "./map-page.js";
import { DESIGNER_SIZE_PRESETS } from "./designer-budget.js";
import {
  type WatchPage,
  WATCH_SCREENS_KEY,
  isHiddenWatchPage,
  isSmartWatchPage,
  parseTileColor,
  tileEntityId,
  tileInkColor,
  tileKind,
  watchPageName,
  watchPageTiles,
} from "./model.js";
import { drawTileSample } from "./tile-look-cards.js";
import { liveLook, tileLookFirst } from "./tile-looks.js";
import { type WatchTileAdd, WATCH_TILE_APP, watchAddEntityId, watchAddRefusal, watchLinkTargetPages } from "./tile-new.js";
import { whenSeen } from "./when-seen.js";

export { detectNewCameraRatio } from "./add-tile-devices.js";
export { addTileStyles } from "./add-tile-styles.js";
export type { AddTilePictureFrame, AddTileViewHost } from "./add-tile-visit.js";

// ── what the cards add ───────────────────────────────────────────────────

/** A Designer tile at the smallest size. It ends the view: the tile's settings
 * then offer how it starts (draw it, from a complication, or a shared design).
 * Its corner on the page sizes it. */
function designerOffer(host: AddTileHost): AddOffer {
  const size = { ...DESIGNER_SIZE_PRESETS[0]! };
  return {
    key: "designer", label: WATCH_DESIGNER_ADD_WORDS.label, add: () => ({ kind: "designer", size }),
    said: `Added a Designer tile, ${size.colSpan} by ${size.rowSpan}.`, after: () => host.close(),
  };
}

function linkOffer(view: AddTileView, kind: LinkKind, target: WatchPage): AddOffer {
  const name = watchPageName(target);
  return {
    key: `${kind}:${target.id}`, label: name, add: () => ({ kind, page: target }), after: () => { view.links = undefined; },
    said: kind === "pageLink" ? `Added a Go to page tile for "${name}".` : `Added a Peek page tile for "${name}".`,
  };
}

/** What each library list asks, and what an add of it is called. The
 * button's words are `WATCH_ADD_KIND_WORDS`. */
const LIBRARY_WORDS: Readonly<Record<WatchLibraryKind, { question: string; tile: string }>> = {
  httpAction: { question: "Which HTTP action should the tile run?", tile: "an HTTP action tile" },
  statusPage: { question: "Which status page should the tile open?", tile: "a status page tile" },
};

/** A tile for one entry of the iPhone's library, as the phone's add makes it:
 * the entry's name as the label. Both kinds may repeat. */
function libraryOffer(view: AddTileView, kind: WatchLibraryKind, entry: WatchCatalogEntry): AddOffer {
  const add: WatchTileAdd = kind === "httpAction"
    ? { kind, action: { id: entry.id, name: entry.name } }
    : { kind, statusPage: { id: entry.id, name: entry.name } };
  return {
    key: `${kind}:${entry.id}`, label: entry.name, add: () => add, said: `Added ${LIBRARY_WORDS[kind].tile} for "${entry.name}".`,
    after: () => { view.links = undefined; },
  };
}

/** One of the app's own tiles. Leaving, Hush, Lock Up and Home Check may be on a
 * page once each; the others may repeat. */
function appOffer(host: AddTileHost, button: WatchAppAddButton): AddOffer {
  return { key: button.key, label: button.label, name: `The ${button.label} tile`, add: () => watchAppAdd(button.key, host.hass), said: button.done };
}

/** A tile only the iPhone draws. Its cards stand on an iPhone's page alone. */
function phoneOffer(button: WatchPhoneAddButton): AddOffer {
  return { key: button.key, label: button.label, add: () => watchPhoneAdd(button.key), said: button.done };
}

/** A Home map tile for one floor. A floor may be on a page once. */
function homeMapOffer(view: AddTileView, floor: HomeMapFloor, floors: number): AddOffer {
  return {
    key: `homeMap:${floor.id}`,
    label: floors > 1 ? homeMapFloorName(floor) : WATCH_HOME_MAP_ADD_WORDS.label,
    name: floors > 1 ? `The Home map tile for ${homeMapFloorName(floor)}` : "The Home map tile",
    add: () => ({ kind: "homeMap", floor: { id: floor.id } }),
    said: watchHomeMapAddedText(floor, floors),
    after: () => { view.links = undefined; },
  };
}

/** A live tile with no single entity. Its roles fill themselves; a room and a
 * car are picked first when the home has several. */
function liveOffer(host: AddTileHost, view: AddTileView, face: LiveFace, of?: { room?: { id: string; name: string }; car?: LiveCar }): AddOffer {
  const name = of?.room?.name ?? of?.car?.name ?? face.name;
  return {
    key: `live:${face.id}:${of?.room?.id ?? of?.car?.level ?? ""}`,
    label: name,
    add: () => ({
      kind: "live", face: face.id, device: hostDevice(host),
      ...(of?.room === undefined ? {} : { area: of.room }),
      ...(of?.car === undefined ? {} : { with: { level: of.car.level }, name: of.car.name }),
    }),
    said: `Added ${name === face.name ? `the ${face.name} tile` : name}.`,
    after: () => { view.links = undefined; },
  };
}

/** Whether an offer's tile is on the page and may be there once only: its card
 * then takes it out again, when this visit added it (`takeOutOnce`). */
function isThere(host: AddTileHost, offer: AddOffer): boolean {
  return watchAddRefusal(host.document, host.pageId, watchAddEntityId(offer.add())) === "onPage";
}

/** The handlers of a card or a short list's button that adds `offer`. */
function eventsOf(host: AddTileViewHost, view: AddTileView, offer: AddOffer, after?: () => void) {
  return offerEvents(host, view, () => offer, () => isThere(host, offer), () => {
    if (isThere(host, offer)) takeOutOnce(host, view, offer);
    else if (addOffer(host, view, offer)) after?.();
  });
}

/** One button of a short list: a page, a floor, an entry of the library. */
function offerButton(host: AddTileViewHost, view: AddTileView, offer: AddOffer, tags: unknown): TemplateResult {
  const on = eventsOf(host, view, offer);
  const there = isThere(host, offer);
  return html`<button type="button" class="at-page ${there ? "on" : ""}" aria-pressed=${there ? "true" : nothing}
    @pointerdown=${on.down} @pointermove=${on.move} @pointerleave=${on.leave} @click=${on.click}>
    <span class="at-page-name">${offer.label}</span>${tags}${there ? html`<span class="at-mark" aria-hidden="true">${uiIcon("check")}</span>` : nothing}
  </button>`;
}

/** The home map's floors to pick from, when it has more than one. */
function renderFloors(question: string, floors: readonly HomeMapFloor[], button: (floor: HomeMapFloor, tag: TemplateResult) => TemplateResult): TemplateResult {
  return html`<div class="at-links" id="at-links">
    <div class="at-sub">${question}</div>
    <div class="at-pages" role="group" aria-label="Floors">
      ${floors.map((f) => button(f, html`<span class="at-tag">${f.rooms.length === 1 ? "1 room" : `${f.rooms.length} rooms`}</span>`))}
    </div>
  </div>`;
}

/** Map page picked on a floor: a page with tiles asks first, since a map
 * page holds only its map; an empty page becomes one at once. */
function pickMapPage(host: AddTileHost, view: AddTileView, floor: HomeMapFloor): void {
  if ((watchMapPageAddRemovedCount(host.document, host.pageId) ?? 0) > 0) {
    view.mapAsk = floor.id;
    host.requestUpdate();
    return;
  }
  makeMapPage(host, view, floor.id);
}

/** Make the page a map page on the floor, as one undo step, and end the
 * view: nothing more can be added to a map page. */
function makeMapPage(host: AddTileHost, view: AddTileView, floorId: string): void {
  view.mapAsk = undefined;
  if (host.busy) {
    sayWhy(host, view, WATCH_ADD_BUSY_TEXT);
    return;
  }
  const next = makeWatchMapPage(host.document, host.pageId, floorId);
  if (next === host.document || !host.apply(next)) {
    sayWhy(host, view, WATCH_ADD_BUSY_TEXT);
    return;
  }
  view.links = undefined;
  host.selectTile(undefined);
  host.close();
}

/** Map page's question on a page with tiles: how many go, then Cancel or
 * Make map page. */
function renderMapPageAsk(host: AddTileHost, view: AddTileView, floorId: string): TemplateResult {
  const count = watchMapPageAddRemovedCount(host.document, host.pageId) ?? 0;
  return html`<div class="at-links at-map-ask" id="at-links" role="alertdialog" aria-labelledby="at-map-ask-title">
    <div class="at-sub" id="at-map-ask-title">${WATCH_MAP_PAGE_WORDS.askTitle}</div>
    <div class="at-note err">${WATCH_MAP_PAGE_WORDS.addAsk(count)}</div>
    <div class="at-map-ask-foot">
      <button type="button" class="pe-btn" @click=${() => { view.mapAsk = undefined; host.requestUpdate(); }}>Cancel</button>
      <button type="button" class="pe-btn pe-primary pe-danger"
        @click=${() => makeMapPage(host, view, floorId)}>${WATCH_MAP_PAGE_WORDS.askConfirm}</button>
    </div>
  </div>`;
}

// ── drawing ──────────────────────────────────────────────────────────────

function renderLinks(host: AddTileViewHost, view: AddTileView, kind: LinkKind): TemplateResult {
  const pool = watchLinkDocument(host);
  const pages = watchLinkTargetPages(pool, host.pageId, kind);
  const question = kind === "pageLink" ? "Which page should the tile open?" : "Which page should the tile peek at?";
  let empty = "";
  if (pages.length === 0) {
    const hiddenOnly = kind === "pageLink" && watchLinkTargetPages(pool, host.pageId, "peekLink").length > 0;
    empty = hiddenOnly
      ? "Every other page is hidden, and Go to page cannot open a hidden page. Peek page can show one."
      : "There is no other page yet. Add a page first, then link to it here.";
  }
  return html`<div class="at-links" id="at-links">
    <div class="at-sub">${question}</div>
    ${pages.length === 0
      ? html`<div class="at-muted">${empty}</div>`
      : html`<div class="at-pages" role="group" aria-label=${kind === "pageLink" ? "Pages to go to" : "Pages to peek at"}>
          ${pages.map((p) => offerButton(host, view, linkOffer(view, kind, p), html`
            ${isHiddenWatchPage(p) ? html`<span class="at-tag">Hidden</span>` : nothing}
            ${isSmartWatchPage(p) ? html`<span class="at-tag">Auto</span>` : nothing}`))}
        </div>`}
  </div>`;
}

/** One library list from the catalog, in the phone's order, with the
 * phone's subtitles and warnings; an entry with a warning is offered too,
 * as on the phone. HTTP actions lead with the home's library, and an
 * iPhone action after them says so. Where the HTTP actions screen can add
 * one, an empty list says so and leads there. */
function renderLibrary(host: AddTileViewHost, view: AddTileView, kind: WatchLibraryKind, catalog: WatchCatalog): TemplateResult {
  const entries = watchCatalogEntries(catalog, kind);
  const words = WATCH_LIBRARY_WORDS[kind];
  // The watch's own status pages are made in Status pages, not listed by
  // the iPhone.
  const fromWatch = watchCatalogFromWatch(catalog, kind);
  const listed = watchCatalogListedFor(catalog, kind);
  const screen = kind === "httpAction" && watchHttpScreenOffered(catalog);
  const label = fromWatch ? `This ${hostDeviceNoun(host)}'s ${words.many}` : kind === "httpAction" && catalog.httpLibrary === "held" ? "HTTP actions" : `The iPhone's ${words.many}`;
  const goToScreen = () => {
    host.close();
    goToWatchHttpActions();
  };
  return html`<div class="at-links" id="at-links">
    <div class="at-sub">${LIBRARY_WORDS[kind].question}</div>
    ${entries.length === 0
      ? html`<div class="at-muted">${fromWatch
        ? `${watchLibraryLister(catalog, kind, hostDevice(host))} has no ${words.many} yet. Make one in Status pages and it shows here.`
        : screen ? WATCH_NO_HTTP_ACTIONS_TEXT
        : `The iPhone's list has no ${words.many}.`}</div>
        ${screen ? html`<div><button type="button" class="pe-btn" @click=${goToScreen}>Open HTTP actions</button></div>` : nothing}`
      : html`<div class="at-pages" role="group" aria-label=${label}>
          ${entries.map((e) => {
            const sub = watchCatalogSubtitle(kind, e);
            const warning = watchCatalogWarning(kind, e);
            const phone = kind === "httpAction" && warning === undefined && (e as WatchCatalogHTTPAction).source === "iphone";
            return offerButton(host, view, libraryOffer(view, kind, e), html`
              ${sub === undefined ? nothing : html`<span class="at-tag">${sub}</span>`}
              ${phone ? html`<span class="at-tag">${WATCH_ON_IPHONE_TEXT}</span>` : nothing}
              ${warning === undefined ? nothing : html`<span class="at-tag warn">${warning}</span>`}`);
          })}
        </div>`}
    ${listed === undefined ? nothing : html`<div class="at-muted">${listed}</div>`}
  </div>`;
}

// ── the pictures ─────────────────────────────────────────────────────────

/** The room a card's picture is fitted in, in CSS pixels: a card's, a small
 * card's, and a link's, which shares its card with what the link opens. */
const ROOM = {
  card: { width: 168, height: 96 },
  mini: { width: 76, height: 62 },
  opens: { width: 92, height: 84 },
  phone: { width: 58, height: 96 },
} as const;

/** A card's own colour, which lights its picture from above: the colour of
 * the tile it adds, else a quiet grey. */
const CARD_TINT = "#8E8E93";

function tintOf(sample: WatchAddSample | undefined): string {
  const color = parseTileColor(sample?.tile.color);
  return color === undefined ? CARD_TINT : tileInkColor(color, CARD_TINT);
}

/** The page's look as one string: its keys but the tiles and their places.
 * A picture is made again only when this changes. */
const lookKeys = new WeakMap<WatchPage, string>();

function lookKeyOf(page: WatchPage): string {
  let key = lookKeys.get(page);
  if (key === undefined) {
    const look: Record<string, unknown> = { ...page };
    delete look.items;
    delete look[WATCH_SCREENS_KEY];
    key = JSON.stringify(look);
    lookKeys.set(page, key);
  }
  return key;
}

/** A kind's picture, or an entity's, made once for the page's look and for
 * what it is made from (the home's map, the entity's state). */
function sampleOf(
  view: AddTileView,
  key: string,
  look: string,
  from: unknown,
  make: () => WatchAddSample | undefined,
): WatchAddSample | undefined {
  const held = view.samples.get(key);
  if (held !== undefined && held.look === look && held.from === from) return held.sample;
  // A long search through a large home leaves many behind.
  if (view.samples.size > 400) view.samples.clear();
  const sample = make();
  view.samples.set(key, { look, from, sample });
  return sample;
}

/** What a link opens, drawn small: a page of tiles, a page that slides up
 * over this one, or a list of things with their states. */
function opensArt(opens: WatchAddOpens): TemplateResult {
  const cell = (c: string) => html`<i style=${`--c:${c}`}></i>`;
  const dim = "#3a3e46";
  if (opens === "page") return html`<span class="at-pg">${["#dc9a1e", "#2fa866", "#e8507a", "#2f9fd6", "#8a6be6", dim].map(cell)}</span>`;
  if (opens === "peek") {
    return html`<span class="at-pg">${[dim, dim].map(cell)}<span class="at-sheet">${["#e8743b", "#19a7a0", "#4c8dff", "#c65bd6"].map(cell)}</span></span>`;
  }
  return html`<span class="at-pg ls">${["#30d158", "#30d158", "#f0a23b", "#30d158", "#ff453a"].map(cell)}</span>`;
}

/** A card's picture: the tile it adds, and beside a link what it opens.
 * Undefined when there is none to draw. */
function pictureOf(host: AddTileViewHost, sample: WatchAddSample | undefined, mini: boolean): TemplateResult | undefined {
  if (sample === undefined) return undefined;
  const tile = drawTileSample(host.pictureFrame, sample, mini ? ROOM.mini : sample.frame === "phone" ? ROOM.phone : sample.opens !== undefined ? ROOM.opens : ROOM.card);
  if (tile === undefined) return undefined;
  if (sample.frame === "phone" && !mini) return html`<span class="at-phone">${tile}</span>`;
  return sample.opens === undefined ? tile : html`<span class="at-go">${tile}<i class="at-arr"></i>${opensArt(sample.opens)}</span>`;
}

// ── the cards ────────────────────────────────────────────────────────────

/** The panel's own glyph for a kind whose tile carries no symbol (a spacer,
 * a header), and for the others until the symbols have loaded. It stands in
 * for the picture where there is none. */
const KIND_GLYPH: Readonly<Partial<Record<WatchAddCardKey, UiIconName>>> = {
  spacer: "shape",
  header: "text",
  pageLink: "arrow",
  peekLink: "pages",
  httpAction: "globe",
  statusPage: "list",
  template: "braces",
  assist: "mic",
  pointControl: "tap",
  homeMap: "home",
  mapPage: "home",
  designer: "shape",
  chart: "chart",
  textField: "keyboard",
  web: "globe",
};

/** The symbol's color on the watch's black, in both skins. */
const KIND_INK = "#E5E5EA";

/** A kind's symbol on the watch's black, where its picture cannot be
 * drawn: the symbol its new tile carries. */
function kindChip(host: AddTileHost, key: WatchAddCardKey, icon: string | undefined): TemplateResult {
  const px = 16;
  const glyph = icon === undefined ? undefined : host.icons.render(icon, px, KIND_INK);
  const fallback = KIND_GLYPH[key];
  return html`<span class="at-kind-ico">${glyph !== undefined
    ? html`<svg width=${px} height=${px} viewBox=${`0 0 ${px} ${px}`} aria-hidden="true">${glyph}</svg>`
    : fallback !== undefined
      ? uiIcon(fallback)
      : html`<svg width=${px} height=${px} viewBox=${`0 0 ${px} ${px}`} aria-hidden="true">${svg`<circle cx=${px / 2} cy=${px / 2} r=${px / 5} fill=${KIND_INK} />`}</svg>`}</span>`;
}

interface CardOptions {
  /** The card's own name in the view: the motion after an add finds it. */
  id: string;
  tint: string;
  /** Drawn again only when one of these changes. */
  art: { deps: unknown[]; draw: () => TemplateResult };
  /** What the card adds, or what its click does instead (open its list). */
  does: AddOffer | (() => void);
  disabled?: boolean;
  /** "On the page": the tile is there and may be there once only, so a click
   * takes it out. */
  done?: string;
  /** "2 on the page", for a kind that may repeat. */
  count?: string;
  /** The card opens a list: whether it is open. */
  expanded?: boolean;
  mini?: boolean;
  /** Enter in the search takes this card. */
  next?: boolean;
  pill?: TemplateResult | typeof nothing;
  why?: string | undefined;
  whyId?: string;
}

/** One card: the picture in its well with the mark that says what a click
 * does, the name and one plain line. A click that adds answers with a
 * short motion of the picture. */
function card(host: AddTileViewHost, view: AddTileView, words: { label: string; hint: string }, o: CardOptions): TemplateResult {
  const mark = o.done ?? o.count ?? "";
  const { does } = o;
  const on = typeof does === "function" ? undefined : eventsOf(host, view, does, () => {
    view.just = o.id;
    host.requestUpdate();
  });
  const settled = () => {
    if (view.just !== o.id) return;
    view.just = undefined;
    host.requestUpdate();
  };
  const classes = `at-card ${o.mini === true ? "mini" : ""} ${o.done !== undefined ? "done" : ""} ${view.just === o.id ? "jt" : ""} ${o.next === true ? "hl" : ""}`;
  return html`<button type="button" class=${classes} style=${`--k:${o.tint}`} ?disabled=${o.disabled === true}
    title=${o.why ?? nothing} aria-describedby=${o.why === undefined ? nothing : (o.whyId ?? nothing)}
    aria-expanded=${o.expanded === undefined ? nothing : o.expanded ? "true" : "false"}
    aria-controls=${o.expanded === true ? "at-links" : nothing} aria-pressed=${o.done === undefined ? nothing : "true"}
    @pointerdown=${on?.down} @pointermove=${on?.move} @pointerleave=${on?.leave} @focusout=${on === undefined ? undefined : () => hideOffer(host, view)}
    @click=${o.disabled === true ? () => { if (o.why !== undefined) sayWhy(host, view, o.why); } : on === undefined ? does as () => void : on.click} @animationend=${settled}>
    <span class="at-well"><span class="at-art">${whenSeen(o.art.deps, o.art.draw)}</span><span class="at-plus" aria-hidden="true">${
      uiIcon(o.done !== undefined ? "check" : o.expanded !== undefined ? "chevron" : "plus")}</span></span>
    <span class="at-kind-text">
      <span class="at-kind-top"><span class="at-kind-name">${words.label}${o.pill ?? nothing}</span>${mark === "" ? nothing : html`<span class="at-onp">${mark}</span>`}</span>
      <span class="at-kind-hint">${words.hint}</span>
    </span>
  </button>`;
}

/** The line under the library cards without an iPhone catalog, naming
 * the list Home Assistant does not know; nothing when it knows both. */
function noPhoneLine(text: string | undefined): TemplateResult | typeof nothing {
  return text === undefined ? nothing : html`<div class="at-muted at-lib-none">${text}</div>`;
}

/** How many tiles of a card's kind the page holds, and whether one is all
 * it may hold. A tile with a fixed entity id (Assist, Leaving) is counted
 * by that id; any other by its kind. */
function onPageOf(host: AddTileHost, sample: WatchAddSample | undefined): { count: number; once: boolean } {
  if (sample === undefined) return { count: 0, once: false };
  const id = watchAddEntityId(sample.add);
  const kind = tileKind(id);
  const tiles = watchPageTiles(host.page);
  const count = sample.add.kind === "entity"
    ? tiles.filter((t) => tileEntityId(t) === id).length
    : tiles.filter((t) => tileKind(tileEntityId(t)) === kind).length;
  return { count, once: watchAddRefusal(host.document, host.pageId, id) === "onPage" };
}


// ── the view ─────────────────────────────────────────────────────────────

/** The view: the head that stays at the top of the column, then the devices and
 * the cards. The visit watch sits outside the part that changes, so swapping the
 * body for a refusal is not taken for a close. */
export function renderAddTile(host: AddTileViewHost): TemplateResult | typeof nothing {
  const view = addTileView(host);
  return html`${visitWatch(host)}${renderView(host, view)}`;
}

/** An alert's role, bound so every refusal reads the same way. */
const ALERT = "alert";

function renderView(host: AddTileViewHost, view: AddTileView): TemplateResult {
  const words = WATCH_ADD_VIEW_WORDS;
  const added = addedHere(host, view);
  // Done and Escape leave the last tile added selected, so what comes next is
  // its settings; the way back goes to the page's own.
  const leave = () => {
    if (addedHere(host, view).length === 0) host.selectTile(undefined);
    host.close();
  };
  const toPage = () => {
    host.selectTile(undefined);
    host.close();
  };
  // Escape shuts all the looks, then the few that are open, empties the search,
  // then shuts an open list, then ends the view. A tile held over the page is
  // the editor's to let go of.
  const onEscape = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || e.isComposing || host.busy) return;
    e.preventDefault();
    if (view.open !== undefined && view.looks.all) {
      fewerLooks(host, view);
      return;
    }
    if (view.open !== undefined) {
      closeLooks(host, view);
      return;
    }
    if (view.query !== "") {
      hideOffer(host, view);
      Object.assign(view, { query: "", shown: 0, highlighted: undefined, note: undefined });
    } else if (view.asking !== undefined) {
      view.asking = undefined;
    } else if (view.links !== undefined || view.mapAsk !== undefined) {
      view.links = undefined;
      view.mapAsk = undefined;
    } else {
      leave();
      return;
    }
    host.requestUpdate();
  };
  const head = (find: TemplateResult | typeof nothing) => {
    const last = added[added.length - 1];
    const undo = host.undo;
    // What an edit made since answers no longer holds.
    const note = view.note?.document === host.document ? view.note.text : undefined;
    return html`<div class="insp-head at-bar" @keydown=${onEscape}>
      <div class="at-top">
        <div class="at-ttl">
          <button type="button" class="pe-back at-from" title=${words.backTitle} @click=${toPage}>${uiIcon("left")}<span>${watchPageName(host.page) || words.back}</span></button>
          <h2>${words.title}</h2>
        </div>
        <div class="at-status ${last === undefined ? "" : "some"}">
          ${last === undefined ? nothing : html`<i class="at-tick" aria-hidden="true">${uiIcon("check")}</i>`}
          <span class="at-count" role="status">${watchAddedCountText(added.length)}</span>
          <span class="at-last">${last !== undefined ? last.text : find === nothing ? "" : host.sheet === true ? words.startTouch : words.start}</span>
          ${last === undefined || undo === undefined ? nothing : html`<button type="button" class="at-undo" @click=${() => undo()}>${words.undo}</button>`}
        </div>
        <button type="button" class="pe-btn pe-primary at-done" @click=${leave}>${words.done}</button>
      </div>
      ${find}
      ${note === undefined ? nothing : html`<div class="at-note err" role=${ALERT}><span>${note}</span></div>`}
    </div>`;
  };

  // A page nothing can be added to (a smart page, say) says why and no more.
  // The spacer stands for any kind that may repeat, so only the page's own
  // reasons come back.
  const pageRefusal = watchAddRefusal(host.document, host.pageId, "spacer.");
  if (pageRefusal !== undefined) {
    return html`${head(nothing)}<div class="insp-body at-view" @keydown=${onEscape}>
      <div class="at-note err" role="alert">${watchAddRefusalText(pageRefusal)}</div>
    </div>`;
  }

  // The kinds first: the search says in the devices' place that only they match.
  const kinds = otherTiles(host, view, addPool(host, view));
  const devices = addDevices(host, view, (searching) => (!searching || kinds.found.length === 0 ? undefined : watchAddKindFirst(view.query, kinds.found.map((k) => k.label), []) ? "" : "No device matches. The tiles that match are below."));
  const { searching } = devices;
  const kindFirst = searching && watchAddKindFirst(view.query, kinds.found.map((k) => k.label), devices.results);
  const other = kinds.draw(searching && view.highlighted === undefined && (kindFirst || devices.results.every((c) => devices.added.has(c.entityId))));
  const find = renderAddSearch(host, view, devices, { first: kindFirst, press: kinds.found[0]?.press });
  const toOther = (e: Event) => {
    const root = (e.currentTarget as HTMLElement).getRootNode() as ShadowRoot;
    const reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
    root.querySelector<HTMLElement>("#at-other")?.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" });
    root.querySelector<HTMLElement>("#at-other button")?.focus({ preventScroll: true });
  };
  return html`${head(find)}<div class="insp-body at-view" @keydown=${onEscape}>
    ${searching ? nothing : html`<button type="button" class="at-jump" @click=${toOther}>${words.others}${uiIcon("chevron")}</button>`}
    ${kindFirst ? other : nothing}
    ${devices.body}
    ${kindFirst ? nothing : other}
  </div>`;
}

/** A kind the search finds, in the order of its cards, and what its card does. */
interface FoundKind {
  label: string;
  press: () => void;
}

/** The kinds that are no device: the ones the search finds, and their cards.
 * `draw(next)` marks the first as the one Enter takes. */
function otherTiles(host: AddTileViewHost, view: AddTileView, pool: WatchAddPool): { found: FoundKind[]; draw: (next: boolean) => TemplateResult | typeof nothing } {
  const searching = view.query.trim() !== "";
  const look = lookKeyOf(host.page);
  const catalog = host.catalog;
  const home = liveOffers(host.hass);
  view.pageRoom ??= watchPageRoom(host.page, host.hass) ?? null;
  const floors = watchHomeMapAddFloors(host.homeMap);
  const canMapPage = watchMapPageAddRemovedCount(host.document, host.pageId) !== undefined;
  // The one app card that can be off says why under its group.
  const appBlocked = WATCH_APP_ADD_BUTTONS.map((b) => watchAppAddBlockedText(b.key, host.musicAssistant)).find((t) => t !== undefined);
  const toggleLinks = (kind: OpenList) => {
    view.links = view.links === kind ? undefined : kind;
    view.mapAsk = undefined;
    host.requestUpdate();
  };

  type Spec = { key: WatchAddCardKey; words: { label: string; hint: string }; options: Omit<CardOptions, "id" | "tint" | "art">; icon: string | undefined; list?: () => unknown;
    /** A look's own picture and how many are on the page, by the device it is drawn with. */
    look?: { from: unknown; sample: () => WatchAddSample | undefined; count: number } };

  /** A live tile's card. A room and a car are picked from a short list when the
   * home has several; the page's own room stands first. */
  const liveSpec = (key: WatchAddCardKey, face: LiveFace, found: (w: { label: string; hint: string }) => boolean): Spec | undefined => {
    const words = { label: face.name, hint: face.for };
    if (!found(words) || !home.faces.has(face.id)) return undefined;
    // Beside the live map of an iPad page: no other device draws it.
    if (PAD_FACES.includes(face) && host.form !== "ipad") return undefined;
    // A device of the page that does not draw it would show a button that does
    // nothing: the card stays, off, and says why.
    const why = liveFaceOff(host, face);
    const base = { key, words, icon: face.icon };
    const own = view.pageRoom ?? undefined;
    const asksRoom = liveAsksRoom(face);
    const offers = asksRoom
      ? [...(home.rooms.get(face.id) ?? [])].sort((a, b) => Number(b.id === own) - Number(a.id === own)).map((room) => ({ offer: liveOffer(host, view, face, { room }), tag: room.id === own ? "This page's room" : undefined }))
      : liveAsksCar(face) ? home.cars.map((car) => ({ offer: liveOffer(host, view, face, { car }), tag: undefined }))
      : [{ offer: liveOffer(host, view, face), tag: undefined }];
    if (offers.length === 1 || why !== undefined) return { ...base, options: { does: offers[0]!.offer, disabled: why !== undefined, why, whyId: "at-live-off" } };
    const list = `live:${face.id}` as const;
    const question = asksRoom ? WATCH_ADD_VIEW_WORDS.whichRoom : WATCH_ADD_VIEW_WORDS.whichCar;
    return {
      ...base, options: { does: () => toggleLinks(list), expanded: view.links === list },
      list: () => html`<div class="at-links" id="at-links">
        <div class="at-sub">${question}</div>
        <div class="at-pages" role="group" aria-label=${asksRoom ? "Rooms" : "Cars"}>
          ${offers.map(({ offer, tag }) => offerButton(host, view, offer, tag === undefined ? nothing : html`<span class="at-tag">${tag}</span>`))}
        </div>
      </div>`,
    };
  };

  /** The looks of single devices whose name the search finds. One that several
   * devices have asks which, the page's own room first. */
  const lookSpecs = (): Spec[] => {
    if (!searching || host.liveOff !== undefined) return [];
    const room = view.pageRoom == null ? undefined : host.hass.areas?.[view.pageRoom]?.name ?? undefined;
    const tiles = watchPageTiles(host.page);
    return watchAddLooks(view.query, view.kind === "" ? pool.candidates : pool.candidates.filter((c) => c.kind === view.kind), host.hass, { room, later: host.looksOff === undefined, subjects: host.subjectsOff === undefined }).map(({ face, devices }): Spec => {
      const look = liveLook(face), key = `look:${face.id}` as const, first = devices[0]!;
      const list = `look:${face.id}` as const;
      const offers = devices.map((c) => ({ offer: { ...deviceOffer(host, c, look), label: rowName(c), after: (tileId: string) => { view.links = undefined; deviceOffer(host, c, look).after?.(tileId); } }, room: c.area }));
      const state = host.hass.states[first.entityId];
      return {
        key, words: { label: face.name, hint: devices.length === 1 ? `${face.for} For ${rowName(first)}.` : face.for }, icon: face.icon,
        options: devices.length === 1 ? { does: offers[0]!.offer } : { does: () => toggleLinks(list), expanded: view.links === list },
        ...(devices.length === 1 ? {} : { list: () => html`<div class="at-links" id="at-links">
          <div class="at-sub">${WATCH_ADD_VIEW_WORDS.whichDevice}</div>
          <div class="at-pages" role="group" aria-label=${WATCH_ADD_VIEW_WORDS.devices}>
            ${offers.map(({ offer, room: area }) => offerButton(host, view, offer, area ? html`<span class="at-tag">${area}</span>` : nothing))}
          </div>
        </div>` }),
        look: {
          from: state,
          sample: () => watchAddDeviceSample(host.page, deviceOffer(host, first, look).add(), tileLookFirst(look, hostDevice(host), tileKind(first.entityId))),
          count: tiles.filter((tile) => isLiveTile(tile) && liveTileFace(tile, liveEntityOf(host.hass, tileEntityId(tile))) === face).length,
        },
      };
    });
  };

  /** One kind's card and the list it opens, or nothing where the kind is
   * not offered or the search does not find it. */
  const spec = (key: WatchAddCardKey, group: string): Spec | undefined => {
    const found = (w: { label: string; hint: string; also?: string }) => watchAddCardFinds(view.query, w, group);
    const live = watchLiveCardFace(key);
    if (live !== undefined) return liveSpec(key, live, found);
    switch (key) {
      case "spacer":
      case "header": {
        const words = WATCH_ADD_KIND_WORDS[key];
        if (!found(words)) return undefined;
        const said = key === "spacer" ? "Added a space." : "Added a header line. Pick Label in its Header card to add a title.";
        return { key, words, icon: words.icon, options: { does: { key, label: words.label, add: () => ({ kind: key }), said } } };
      }
      case "pageLink":
      case "peekLink": {
        const words = WATCH_ADD_KIND_WORDS[key];
        if (!found(words)) return undefined;
        return { key, words, icon: words.icon, options: { does: () => toggleLinks(key), expanded: view.links === key }, list: () => renderLinks(host, view, key) };
      }
      case "httpAction":
      case "statusPage": {
        const words = WATCH_ADD_KIND_WORDS[key];
        if (catalog === undefined || !watchCatalogKnows(catalog, key) || !found(words)) return undefined;
        return { key, words, icon: words.icon, options: { does: () => toggleLinks(key), expanded: view.links === key }, list: () => renderLibrary(host, view, key, catalog) };
      }
      case "designer": {
        const words = WATCH_DESIGNER_ADD_WORDS;
        if (!found(words)) return undefined;
        return { key, words, icon: WATCH_TILE_APP.designer.add.icon, options: { does: designerOffer(host), pill: betaPill() } };
      }
      case "homeMap": {
        const words = WATCH_HOME_MAP_ADD_WORDS;
        if (floors.length === 0 || !found(words)) return undefined;
        const icon = WATCH_TILE_APP.homeMap.add.icon;
        // One floor adds at once, and a page holds it once; several open
        // the floors under the card.
        if (floors.length === 1) return { key, words, icon, options: { does: homeMapOffer(view, floors[0]!, 1), pill: betaPill("ALPHA") } };
        return {
          key, words, icon, options: { does: () => toggleLinks("homeMap"), expanded: view.links === "homeMap", pill: betaPill("ALPHA") },
          list: () => renderFloors(words.question, floors, (f, tag) => offerButton(host, view, homeMapOffer(view, f, floors.length), tag)),
        };
      }
      case "mapPage": {
        // The whole page becomes the map, so a page with tiles asks first.
        // A page that cannot be one (system, smart) has no card.
        const words = { label: WATCH_MAP_PAGE_WORDS.addLabel, hint: WATCH_MAP_PAGE_WORDS.addHint };
        // A page is for one kind of device, and only an iPhone draws a map page:
        // on an iPad page the map is a tile, as large as the page if wanted.
        if (hostDevice(host) !== "iphone" || host.form === "ipad" || floors.length === 0 || !canMapPage || !found(words)) return undefined;
        const icon = WATCH_TILE_APP.homeMap.add.icon;
        if (floors.length === 1) return { key, words, icon, options: { does: () => pickMapPage(host, view, floors[0]!), pill: betaPill("ALPHA") } };
        return {
          key, words, icon, options: { does: () => toggleLinks("mapPage"), expanded: view.links === "mapPage", pill: betaPill("ALPHA") },
          list: () => (view.mapAsk !== undefined ? nothing : renderFloors(WATCH_MAP_PAGE_WORDS.addQuestion, floors, (f, tag) =>
            html`<button type="button" class="at-page" @click=${() => pickMapPage(host, view, f)}><span class="at-page-name">${homeMapFloorName(f)}</span>${tag}</button>`)),
        };
      }
      case "map":
      case "chart":
      case "textField":
      case "web": {
        const b = WATCH_PHONE_ADD_BUTTONS.find((x) => x.key === key);
        return b === undefined || !found(b) ? undefined : { key, words: b, icon: b.icon, options: { does: phoneOffer(b) } };
      }
      default: {
        const b = WATCH_APP_ADD_BUTTONS.find((x) => x.key === key);
        if (b === undefined || !found(b)) return undefined;
        const why = watchAppAddBlockedText(b.key, host.musicAssistant);
        return { key, words: b, icon: b.icon, options: { does: appOffer(host, b), disabled: why !== undefined, why, whyId: "at-app-blocked" } };
      }
    }
  };

  const cardOf = (s: Spec, mini: boolean, next: boolean): unknown => {
    const { key } = s;
    const sample = s.look !== undefined ? sampleOf(view, `${key} ${view.query}`, look, s.look.from, s.look.sample)
      : sampleOf(view, key, look, key === "homeMap" || key === "mapPage" ? host.homeMap : undefined, () => watchAddSample(key, host.page, host.homeMap, hostDevice(host)));
    // "On the page" for a kind a page holds once, a count for the others.
    const live = watchLiveCardFace(key);
    const on = s.look !== undefined ? { count: s.look.count, once: false } : key === "mapPage" ? { count: 0, once: false }
      : live !== undefined ? { count: watchPageTiles(host.page).filter((t) => isLiveTile(t) && isLiveEntityId(tileEntityId(t)) && readLive(t).face === live.id).length, once: false }
      : onPageOf(host, sample);
    const text = watchAddOnPageText(on.count, on.once);
    const marks = text === "" ? {} : on.once && typeof s.options.does !== "function" ? { done: text } : { count: text };
    return html`${card(host, view, s.words, {
      ...s.options, ...marks, id: key, tint: tintOf(sample), mini, next,
      art: { deps: [sample, host.icons, host.pictureKey, mini], draw: () => pictureOf(host, sample, mini) ?? kindChip(host, key, s.icon) },
    })}${key === "mapPage" && view.mapAsk !== undefined ? renderMapPageAsk(host, view, view.mapAsk) : nothing}${s.options.expanded === true ? s.list?.() : nothing}`;
  };

  const phoneTitle = phoneWordsFor(host, watchPhoneGroupTitle());
  const groups = WATCH_ADD_GROUPS.map((g) => {
    const title = WATCH_ADD_GROUP_TITLES[g.key];
    return { key: g.key, title, cards: g.cards.flatMap((c) => spec(c, title) ?? []) };
  });
  const phoneCards = hostDevice(host) !== "iphone" ? [] : WATCH_PHONE_ADD_BUTTONS.flatMap((b) => spec(b.key, phoneTitle) ?? []);
  const lookCards = lookSpecs();
  const all = [...lookCards, ...groups.flatMap((g) => g.cards), ...phoneCards];
  // The one whose name starts with what is typed is the likely one.
  const typed = view.query.trim().toLowerCase();
  const likely = all.find((s) => s.words.label.toLowerCase().startsWith(typed)) ?? all[0];
  const found = !searching ? [] : (likely === undefined ? [] : [likely, ...all.filter((s) => s !== likely)]).map((s): FoundKind => {
    const { does } = s.options;
    return {
      label: s.words.label,
      press: () => {
        if (s.options.disabled === true) {
          if (s.options.why !== undefined) sayWhy(host, view, s.options.why);
          return;
        }
        if (typeof does === "function") {
          does();
          return;
        }
        if (isThere(host, does)) sayWhy(host, view, watchAddRefusalText("onPage", does.name));
        else if (addOffer(host, view, does)) {
          Object.assign(view, { query: "", shown: 0, highlighted: undefined });
          host.requestUpdate();
        }
      },
    };
  });

  const draw = (next: boolean): TemplateResult | typeof nothing => {
    if (all.length === 0) return nothing;
    /** One group: its title, then its cards, four to a row where there is
     * room. Nothing when the search leaves it empty. */
    const group = (key: WatchAddGroupKey, cls: string, after: unknown = nothing): TemplateResult | typeof nothing => {
      const g = groups.find((x) => x.key === key);
      if (g === undefined || g.cards.length === 0) return nothing;
      const mini = cls === "n1";
      // The tiles of a subject are many: the first few, then all of them.
      const few = cls === "many" && !searching && !view.whole.has(key) && g.cards.length > WATCH_LIVE_GROUP_FEW + 1;
      const left = g.cards.length - WATCH_LIVE_GROUP_FEW;
      const shut = cls === "many" && !searching && view.whole.has(key);
      const turn = (e: Event) => {
        const box = (e.currentTarget as HTMLElement).closest<HTMLElement>(".at-group");
        if (few) view.whole.add(key);
        else view.whole.delete(key);
        host.requestUpdate();
        if (box === null) return;
        // The button moves away under the finger: the keys go to the first of
        // the new ones, and a group that shuts stays in view.
        requestAnimationFrame(() => {
          if (few) box.querySelectorAll<HTMLElement>("button.at-card")[WATCH_LIVE_GROUP_FEW]?.focus({ preventScroll: true });
          else box.scrollIntoView({ block: "nearest" });
        });
      };
      const cards = (few ? g.cards.slice(0, WATCH_LIVE_GROUP_FEW) : g.cards).map((c) => cardOf(c, mini, next && c === likely));
      return html`<div class="at-group ${cls}" role="group" aria-label=${g.title}>
        <div class="at-sub">${g.title}</div>
        ${mini ? html`<div class="at-stack">${cards}</div>` : cards}
        ${!few && !shut ? nothing : html`<button type="button" class="at-more" aria-label=${few ? `Show ${left} more of ${g.title}` : `Show fewer of ${g.title}`} @click=${turn}>${few ? `Show ${left} more` : "Show fewer"}</button>`}
        ${after}
      </div>`;
    };
    // Where the library lists come from, under the group that holds one.
    const libraryNote = searching ? nothing
      : catalog === undefined ? html`<div class="at-muted at-lib-none">${WATCH_NO_CATALOG_TEXT}</div>`
      : catalog.noPhone === true ? noPhoneLine(watchNoPhoneLibraryText(catalog))
      : nothing;
    const go = group("go", searching ? "" : "n3");
    // The line the cards that are off point to.
    const off = host.liveOff ?? host.looksOff ?? (WATCH_LIVE_GROUP_KEYS.some((key) => groups.some((g) => g.key === key && g.cards.some((c) => c.options.why === host.subjectsOff))) ? host.subjectsOff : undefined);
    return html`<section class="at-other" id="at-other" aria-labelledby="at-other-h">
      <div class="at-sec-h"><h3 class="at-other-h" id="at-other-h">${WATCH_ADD_VIEW_WORDS.others}</h3>${searching ? nothing : html`<span>${WATCH_ADD_VIEW_WORDS.othersLine}</span>`}</div>
      <div class="at-board">
        ${lookCards.length === 0 ? nothing : html`<div class="at-group many" role="group" aria-label=${WATCH_ADD_VIEW_WORDS.looks}>
          <div class="at-sub">${WATCH_ADD_VIEW_WORDS.looks}</div>
          ${lookCards.map((c) => cardOf(c, false, next && c === likely))}
        </div>`}
        ${off === undefined || searching || !WATCH_LIVE_GROUP_KEYS.some((key) => groups.some((g) => g.key === key && g.cards.length > 0)) ? nothing : html`<div class="at-muted at-off" id="at-live-off">${off}</div>`}
        ${WATCH_LIVE_GROUP_KEYS.map((key) => group(key, "many"))}
        ${go}
        ${
          // Beside Go somewhere as two small cards; alone, cards like the rest.
          group("layout", searching || go === nothing ? "" : "n1")}
        ${group("house", "")}
        ${group("do", "", libraryNote)}
        ${group("show", "", appBlocked === undefined || searching ? nothing : html`<div class="at-muted" id="at-app-blocked">${appBlocked}</div>`)}
        ${phoneCards.length === 0 ? nothing : html`<div class="at-group at-phone" role="group" aria-label=${phoneTitle}>
          <div class="at-sub at-phone-h">${uiIcon("phone")}<span>${phoneTitle}</span></div>
          ${phoneCards.map((c) => cardOf(c, false, next && c === likely))}
          <div class="at-muted">${phoneWordsFor(host, watchPhoneLandsText())}</div>
        </div>`}
      </div>
    </section>`;
  };
  return { found, draw };
}
