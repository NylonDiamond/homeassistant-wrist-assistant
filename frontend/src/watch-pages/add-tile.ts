// The Add tile view. It stands in the editor's settings column, in place of
// the page's or a tile's settings, so the watch and the iPhone stay in view
// and show each new tile as it lands (the simple editor plan, step 5).
//
// Every device and every kind is a card: a picture, the name, one plain
// line. The picture is the tile the card adds, drawn by the stage's own
// tile face from a small page of its own (`add-tile-samples.ts`). First
// "Your devices": the entity search, which finds kinds too, and a shelf of
// device cards. Then "Other tiles" in groups named for what a tile is for:
// Go somewhere (go to page, peek page, status page) with Layout beside it
// (spacer, header) as two small cards, For the whole house (Leaving, Hush,
// Lock Up, Home Check), Do something (Assist, Speak, HTTP action, Point
// control) and Show something (Music, Template, the Home map kinds once the
// home has a map with a floor, Designer). Last, the "iPhone only" group: a
// map, a chart, a text field and a web card, greyed on a watch's editor and
// hidden on a page no iPhone picks. A kind that needs an answer first (which
// page, which floor, which action) opens its short list under its row of
// cards. With no catalog, one line says where the library lists come from;
// without Music Assistant, Music is off and one line says why.
//
// A click adds and the view stays, so a person can fill a page in one
// visit: each add is its own undo step and selects the new tile on the
// stage. A bar at the top that stays in view counts the adds, says the last
// one, and holds Undo (the draft's own) and Done. The view ends with the
// Page button, Done, Escape, or a click on a tile in the preview, which
// opens that tile's settings (`<wa-page-editor>` does that). A Designer tile
// and a map page end it themselves: the first needs its settings next, the
// second takes no more tiles.
//
// `addTileStyles` goes in the element's sheet last, after the shared form
// rules and the element's own. Everything this module needs comes through
// its host (`editor-host.ts`, and `AddTileViewHost` here for the pictures
// and Undo); it edits only through `host.apply`. The list, the ranking, the
// groups and the words are `add-tile-list.ts`; this file draws them and
// keeps the view state in `host.uiState`, which outlives the draws Home
// Assistant causes several times a second.
//
// Plan: app repo docs/pages_in_home_assistant_step3.md ("3c build contract")
// and docs/panel_simple_editor_plan_2026-12.md (step 5).

import { betaPill } from "../editors.js";
import { css, html, nothing, svg, type TemplateResult } from "lit";
import { AsyncDirective, directive } from "lit/async-directive.js";
import { guard } from "lit/directives/guard.js";
import { watchCameraRows, watchHiddenCameraIds } from "./camera-live.js";
import type { CameraFraming } from "../ha-api.js";
import { goToWatchHttpActions } from "../shell.js";
import { type UiIconName, uiIcon } from "../ui-icons.js";
import {
  type WatchAddCandidate,
  type WatchAddCardKey,
  type WatchAddGroupKey,
  type WatchAppAddButton,
  type WatchPhoneAddButton,
  WATCH_ADD_ADDED_TEXT,
  WATCH_ADD_BUSY_TEXT,
  WATCH_ADD_GROUPS,
  WATCH_ADD_GROUP_TITLES,
  WATCH_ADD_KIND_WORDS,
  WATCH_ADD_ROWS,
  WATCH_ADD_VIEW_WORDS,
  WATCH_APP_ADD_BUTTONS,
  WATCH_PHONE_ADD_BUTTONS,
  watchPhoneAddedText,
  watchPhoneGreyedText,
  watchPhoneLandsText,
  watchPhoneGroupTitle,
  WatchAddListCache,
  watchAppAdd,
  watchPhoneAdd,
  watchPhoneTilesGroupOf,
  watchAppAddBlockedText,
  watchAddEmptyText,
  watchAddCardFinds,
  watchAddHighlightIndex,
  watchAddNextOpen,
  watchAddOnPageText,
  watchAddRefusalText,
  watchAddResults,
  watchAddMoreText,
  watchAddRowCount,
  watchAddStep,
  watchAddedCountText,
  watchLeftOutText,
  WATCH_DESIGNER_ADD_WORDS,
} from "./add-tile-list.js";
import { type WatchAddOpens, type WatchAddSample, watchAddEntitySample, watchAddSample } from "./add-tile-samples.js";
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
import { type AddTileHost, type TileSettingsHost, extendHost, hostDevice, hostDeviceNoun, watchLinkDocument } from "./editor-host.js";
import { type HomeMapFloor, homeMapFloorName } from "../home-map/model.js";
import { WATCH_HOME_MAP_ADD_WORDS, watchHomeMapAddFloors, watchHomeMapAddedText } from "./home-map-tile.js";
import { WATCH_MAP_PAGE_WORDS, makeWatchMapPage, watchMapPageAddRemovedCount } from "./map-page.js";
import { DESIGNER_SIZE_PRESETS } from "./designer-budget.js";
import { detectCameraRatio } from "./special-settings.js";
import {
  type PlacedWatchTile,
  type WatchPage,
  type WatchScreen,
  WATCH_SCREENS_KEY,
  isHiddenWatchPage,
  isSmartWatchPage,
  parseTileColor,
  tileEntityId,
  tileKind,
  tileKindLabel,
  tileInkColor,
  watchPageName,
  watchPageTiles,
} from "./model.js";
import { type WatchPagePreviewInput, renderWatchTileFace } from "./preview.js";
import {
  type WatchTileAdd,
  WATCH_TILE_APP,
  addNewWatchTile,
  watchAddEntityId,
  watchAddRefusal,
  watchEntityAddFromHass,
  watchEntityDefaults,
  watchEntityLabel,
  watchLinkTargetPages,
} from "./tile-new.js";

type LinkKind = "pageLink" | "peekLink";
/** Which list is open under the kind buttons: pages to link to, the
 * iPhone's library of one kind, or the home map's floors for a Home map
 * tile or a map page. */
type OpenList = LinkKind | WatchLibraryKind | "homeMap" | "mapPage";

/** How the editor's pictures draw a page: where its tiles stand, and what a
 * tile face is drawn with. */
export interface AddTilePictureFrame {
  layout: { tiles: readonly PlacedWatchTile[]; unit: number };
  /** The face's input at `scale` CSS pixels a point. */
  input(scale: number): WatchPagePreviewInput;
}

/** The view's host: the Add tile host, and what the page editor adds for
 * the pictures and the bar. Without them a card shows its kind's symbol
 * and the bar has no Undo. */
export interface AddTileViewHost extends AddTileHost {
  /** The frame the editor's pictures draw `page` in: on the screen last
   * clicked, or on `only`. A getter that hands back a function. */
  readonly pictureFrame?: (page: WatchPage, only?: WatchScreen) => AddTilePictureFrame | undefined;
  /** Changes whenever the same page would be drawn another way (another
   * screen, live states on or off): the pictures are drawn again then. */
  readonly pictureKey?: string;
  /** The draft's own undo. */
  readonly undo?: () => void;
}

/** What the view remembers between draws. One object, changed in place
 * and only here. */
interface AddTileView {
  /** The page the view adds to: another page starts a fresh view. */
  pageId: string;
  query: string;
  /** The kind filter's plain name, `""` for all. */
  kind: string;
  /** How many device rows the list draws. */
  shown: number;
  /** The row under the pointer: the picture beside the list shows its
   * tile. Undefined is the highlighted row's. */
  peek?: string;
  /** The last search's rows with the page's own devices among them. */
  found?: { pool: unknown; query: string; kind: string; rows: WatchAddCandidate[] };
  /** The highlighted row's entity; undefined is the first row. */
  highlighted: string | undefined;
  /** Entities added during this search, kept in the list as "Added". */
  keep: Set<string>;
  /** Which list is open under the kind buttons. */
  links: OpenList | undefined;
  /** The tiles added in this visit, in order: each one's id and the line
   * that says it. One taken back (Undo) is no longer on the page, and no
   * longer counted. */
  adds: { id: string; text: string }[];
  /** Why the last click added nothing. */
  note: { tone: "err"; text: string } | undefined;
  /** The card just used, which answers with a short motion. */
  just: string | undefined;
  /** The kinds' pictures, made again when the page's look changes. */
  samples: Map<string, { look: string; from: unknown; sample: WatchAddSample | undefined }>;
  /** The floor a map page waits on while its question shows. */
  mapAsk: string | undefined;
  cache: WatchAddListCache;
}

const VIEW_KEY = "addTile:view";
/** Set when the dialog's body leaves the tree, which is how this module
 * learns that the dialog closed: the next draw is a new visit. */
const ENDED_KEY = "addTile:ended";

function freshView(pageId: string, cache = new WatchAddListCache()): AddTileView {
  return {
    pageId,
    query: "",
    kind: "",
    shown: WATCH_ADD_ROWS,
    highlighted: undefined,
    keep: new Set(),
    links: undefined,
    adds: [],
    note: undefined,
    just: undefined,
    samples: new Map(),
    mapAsk: undefined,
    cache,
  };
}

/** The view for this draw. A visit to another page starts over; a new visit
 * to the same page keeps the search and the filter (a person often comes
 * back for one more of the same kind) and starts the rest over. */
function viewOf(host: AddTileHost): AddTileView {
  let view = host.uiState.get(VIEW_KEY) as AddTileView | undefined;
  if (view === undefined || view.pageId !== host.pageId) {
    view = freshView(host.pageId, view?.cache);
    host.uiState.set(VIEW_KEY, view);
  } else if (host.uiState.get(ENDED_KEY) === true) {
    Object.assign(view, {
      shown: WATCH_ADD_ROWS,
      highlighted: undefined,
      keep: new Set<string>(),
      links: undefined,
      adds: [],
      note: undefined,
      just: undefined,
      mapAsk: undefined,
    });
  }
  host.uiState.delete(ENDED_KEY);
  return view;
}

/** Marks the visit ended when the view leaves the tree (it was closed),
 * and not when the whole editor only left and came back. */
class VisitWatch extends AsyncDirective {
  private state: Map<string, unknown> | undefined;

  render(state: Map<string, unknown>) {
    this.state = state;
    return nothing;
  }

  protected override disconnected(): void {
    this.state?.set(ENDED_KEY, true);
  }

  protected override reconnected(): void {
    this.state?.delete(ENDED_KEY);
  }
}

const visitWatch = directive(VisitWatch);

// ── adding ───────────────────────────────────────────────────────────────

/** Add one tile, select it, count it. False, with the reason in the note,
 * when nothing was added. */
function commit(host: AddTileHost, view: AddTileView, add: WatchTileAdd, done: string, name?: string, onAdded?: (tileId: string) => void): boolean {
  if (host.busy) {
    view.note = { tone: "err", text: WATCH_ADD_BUSY_TEXT };
    host.requestUpdate();
    return false;
  }
  // Last on every screen that draws it, as the stage's + Add tile spot
  // shows; both pictures scroll to it once it is selected.
  const result = addNewWatchTile(host.document, host.pageId, add, { last: true });
  if (result.refusal !== undefined) {
    view.note = { tone: "err", text: watchAddRefusalText(result.refusal, name) };
    host.requestUpdate();
    return false;
  }
  if (!host.apply(result.document)) {
    view.note = { tone: "err", text: WATCH_ADD_BUSY_TEXT };
    host.requestUpdate();
    return false;
  }
  view.note = undefined;
  const id = result.tile?.id;
  if (typeof id === "string") {
    view.adds.push({ id, text: done });
    host.selectTile(id);
  }
  host.requestUpdate();
  if (typeof id === "string") onAdded?.(id);
  return true;
}

// ── the Designer tile ────────────────────────────────────────────────────

/** Add a Designer tile at the smallest size, selected, and end the view:
 * the tile's settings then offer how it starts (draw it, from a
 * complication, or a shared design). Its corner on the page sizes it. */
function addDesigner(host: AddTileHost, view: AddTileView): void {
  const size = { ...DESIGNER_SIZE_PRESETS[0]! };
  commit(host, view, { kind: "designer", size }, `Added a Designer tile, ${size.colSpan} by ${size.rowSpan}.`, undefined, () => host.close());
}

/** The name a row shows: the label the tile will store (the friendly name,
 * else the object id made readable). */
/** Each list of camera rows' hidden entities, built once per list so the
 * pool cache sees the same set while nothing changed. */
const hiddenByRows = new WeakMap<readonly CameraFraming[], { key: number; hidden: ReadonlySet<string> }>();

/** A camera's other streams, left out of the list: each camera is one row,
 * its SD stream. Undefined until the integration has listed the cameras. */
function hiddenCameras(host: AddTileHost): ReadonlySet<string> | undefined {
  const rows = watchCameraRows(host.hass, () => host.requestUpdate());
  if (rows === undefined) return undefined;
  // Built again only when the rows or the set of entities change.
  const key = Object.keys(host.hass.states ?? {}).length;
  const cached = hiddenByRows.get(rows);
  if (cached !== undefined && cached.key === key) return cached.hidden;
  const hidden = watchHiddenCameraIds(rows, host.hass.states ?? {});
  hiddenByRows.set(rows, { key, hidden });
  return hidden;
}

function rowName(c: WatchAddCandidate): string {
  return watchEntityLabel(c.entityId, c.name === c.entityId ? undefined : c.name);
}

function addEntity(
  host: AddTileHost,
  view: AddTileView,
  results: readonly WatchAddCandidate[],
  index: number,
  onPage: ReadonlySet<string>,
): void {
  const c = results[index];
  if (c === undefined) return;
  view.highlighted = c.entityId;
  const name = rowName(c);
  // The page as it is now, not as drawn: a second click on a row before it
  // was drawn as added finds it there and adds nothing.
  if (onPage.has(c.entityId) || watchPageTiles(host.page).some((t) => tileEntityId(t) === c.entityId)) {
    view.note = { tone: "err", text: watchAddRefusalText("onPage", name) };
    host.requestUpdate();
    return;
  }
  const add: WatchTileAdd = { kind: "entity", ...watchEntityAddFromHass(host.hass, c.entityId) };
  if (!commit(host, view, add, `Added ${name}.`, name)) return;
  view.keep.add(c.entityId);
  if (tileKind(c.entityId) === "camera") detectNewCameraRatio(host, c.entityId);
  // On to the next row that can still be added, so Enter, Enter, Enter adds
  // three in a row.
  const next = watchAddNextOpen(results, index, (id) => id === c.entityId || onPage.has(id));
  view.highlighted = results[next]?.entityId;
}

/** What a row says for a device the page had before the view opened. */
const WATCH_ADD_ON_PAGE_TEXT = watchAddOnPageText(1, true);

/** A search's rows over the devices left to add and the page's own, ranked
 * as one list. Made again only when the pool or the search changes. */
function foundWithOnPage(view: AddTileView, pool: ReturnType<WatchAddListCache["poolFor"]>): WatchAddCandidate[] {
  const held = view.found;
  if (held !== undefined && held.pool === pool && held.query === view.query && held.kind === view.kind) return held.rows;
  const rows = watchAddResults([...pool.candidates, ...pool.onPage], view.query, view.kind);
  view.found = { pool, query: view.query, kind: view.kind, rows };
  return rows;
}

/** A camera just added gets its ratio and size from its snapshot, as
 * Detect camera ratio in its Camera card does, as an undo step of its own.
 * A snapshot that does not load leaves the tile as it was added. */
export function detectNewCameraRatio(host: AddTileHost, entityId: string): void {
  const tile = watchPageTiles(host.page).find((t) => tileEntityId(t) === entityId);
  const tileId = tile?.id;
  if (typeof tileId !== "string") return;
  const find = () => watchPageTiles(host.page).find((t) => t.id === tileId) ?? tile!;
  const at = extendHost<AddTileHost, Pick<TileSettingsHost, "tileId" | "tile">>(host, { tileId: () => tileId, tile: find });
  void detectCameraRatio(at as unknown as TileSettingsHost, tileId);
}

function addLink(host: AddTileHost, view: AddTileView, kind: LinkKind, target: WatchPage): void {
  const name = watchPageName(target);
  const words = kind === "pageLink" ? `Added a Go to page tile for "${name}".` : `Added a Peek page tile for "${name}".`;
  if (commit(host, view, { kind, page: target }, words)) view.links = undefined;
}

/** What each library list asks, and what an add of it is called. The
 * button's words are `WATCH_ADD_KIND_WORDS`. */
const LIBRARY_WORDS: Readonly<Record<WatchLibraryKind, { question: string; tile: string }>> = {
  httpAction: { question: "Which HTTP action should the tile run?", tile: "an HTTP action tile" },
  statusPage: { question: "Which status page should the tile open?", tile: "a status page tile" },
};

/** Add a tile for one entry of the iPhone's library, as the phone's add
 * does: the entry's name as the label. Both kinds may repeat. */
function addLibrary(host: AddTileHost, view: AddTileView, kind: WatchLibraryKind, entry: WatchCatalogEntry): void {
  const add: WatchTileAdd = kind === "httpAction"
    ? { kind, action: { id: entry.id, name: entry.name } }
    : { kind, statusPage: { id: entry.id, name: entry.name } };
  if (commit(host, view, add, `Added ${LIBRARY_WORDS[kind].tile} for "${entry.name}".`)) view.links = undefined;
}

/** Add one of the app's own tiles. All of them may repeat. A button that
 * cannot add (Music Hub without Music Assistant) says why instead. */
function addApp(host: AddTileHost, view: AddTileView, button: WatchAppAddButton): void {
  const blocked = watchAppAddBlockedText(button.key, host.musicAssistant);
  if (blocked !== undefined) {
    view.note = { tone: "err", text: blocked };
    host.requestUpdate();
    return;
  }
  // Leaving, Hush, Lock Up and Home Check may be on a page once each: a second add names the tile.
  const once =
    button.key === "leaving" || button.key === "hush" || button.key === "lockup" || button.key === "check" ? `The ${button.label} tile` : undefined;
  commit(host, view, watchAppAdd(button.key, host.hass), button.done, once);
}

/** Add a Home map tile for one floor. A floor may be on a page once. */
function addHomeMap(host: AddTileHost, view: AddTileView, floor: HomeMapFloor, floors: number): void {
  const name = floors > 1 ? `The Home map tile for ${homeMapFloorName(floor)}` : "The Home map tile";
  if (commit(host, view, { kind: "homeMap", floor: { id: floor.id } }, watchHomeMapAddedText(floor, floors), name)) view.links = undefined;
}

/** The home map's floors to pick from, when it has more than one. */
function renderHomeMapFloors(
  host: AddTileHost,
  floors: readonly HomeMapFloor[],
  question: string,
  pick: (floor: HomeMapFloor) => void,
): TemplateResult {
  return html`<div class="at-links" id="at-links">
    <div class="at-sub">${question}</div>
    <div class="at-pages" role="group" aria-label="Floors">
      ${floors.map((f) => html`<button type="button" class="at-page" ?disabled=${host.busy}
        @click=${() => pick(f)}>
        <span class="at-page-name">${homeMapFloorName(f)}</span>
        <span class="at-tag">${f.rooms.length === 1 ? "1 room" : `${f.rooms.length} rooms`}</span>
      </button>`)}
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
    view.note = { tone: "err", text: WATCH_ADD_BUSY_TEXT };
    host.requestUpdate();
    return;
  }
  const next = makeWatchMapPage(host.document, host.pageId, floorId);
  if (next === host.document || !host.apply(next)) {
    view.note = { tone: "err", text: WATCH_ADD_BUSY_TEXT };
    host.requestUpdate();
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
      <button type="button" class="pe-btn pe-primary pe-danger" ?disabled=${host.busy}
        @click=${() => makeMapPage(host, view, floorId)}>${WATCH_MAP_PAGE_WORDS.askConfirm}</button>
    </div>
  </div>`;
}

/** Add a tile only the iPhone draws. Refused on a watch's editor, where the
 * group is greyed, and while a watch that picks the page runs an app too old
 * to skip it, which the note then names. */
function addPhone(host: AddTileHost, view: AddTileView, button: WatchPhoneAddButton): void {
  const group = watchPhoneTilesGroupOf(host.phoneTiles, hostDevice(host));
  if (group.state !== "open") {
    view.note = { tone: "err", text: watchPhoneGreyedText() };
    host.requestUpdate();
    return;
  }
  const blocked = watchAppAddBlockedText(button.key, host.musicAssistant, group.oldWatch);
  if (blocked !== undefined) {
    view.note = { tone: "err", text: blocked };
    host.requestUpdate();
    return;
  }
  commit(host, view, watchPhoneAdd(button.key), `${button.done} ${watchPhoneAddedText()}`);
}

// ── drawing ──────────────────────────────────────────────────────────────

/** The id of an entity's row, for `aria-activedescendant`. Entity ids are
 * letters, digits, `_` and one dot, all fine in an id. */
function optionId(entityId: string): string {
  return `at-o-${entityId}`;
}

/** Scroll the highlighted row into the list's view once it is drawn. */
function revealHighlight(from: EventTarget | null): void {
  const root = from instanceof Node ? from.getRootNode() : undefined;
  if (!(root instanceof ShadowRoot)) return;
  requestAnimationFrame(() => {
    const id = root.querySelector("#at-search")?.getAttribute("aria-activedescendant");
    if (id) root.getElementById(id)?.scrollIntoView({ block: "nearest" });
  });
}

/** The tile a row will make, small: its symbol in its color on the watch's
 * black, or a dot when there is no symbol to draw. */
function tileChip(host: AddTileHost, c: WatchAddCandidate): TemplateResult {
  const look = watchEntityDefaults(watchEntityAddFromHass({ states: host.hass.states }, c.entityId), host.page);
  const color = parseTileColor(look.color);
  const ink = tileInkColor(color, "#8E8E93");
  const ground =
    color === undefined || color.kind === "rainbow"
      ? "rgba(255, 255, 255, 0.12)"
      : color.kind === "gradient"
        ? `linear-gradient(135deg, color-mix(in srgb, ${color.from} 38%, transparent), color-mix(in srgb, ${color.to} 38%, transparent))`
        : `color-mix(in srgb, ${color.hex} 30%, transparent)`;
  const px = 16;
  const glyph = look.icon === undefined ? undefined : host.icons.render(look.icon, px, ink);
  return html`<span class="ent-ico at-chip" style=${`background-image:${ground.startsWith("linear") ? ground : `linear-gradient(${ground}, ${ground})`}`}>
    <svg width=${px} height=${px} viewBox=${`0 0 ${px} ${px}`} aria-hidden="true">${glyph
      ?? svg`<circle cx=${px / 2} cy=${px / 2} r=${px / 5} fill=${ink} />`}</svg>
  </span>`;
}

function renderLinks(host: AddTileHost, view: AddTileView, kind: LinkKind): TemplateResult {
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
          ${pages.map((p) => html`<button type="button" class="at-page" ?disabled=${host.busy}
            @click=${() => addLink(host, view, kind, p)}>
            <span class="at-page-name">${watchPageName(p)}</span>
            ${isHiddenWatchPage(p) ? html`<span class="at-tag">Hidden</span>` : nothing}
            ${isSmartWatchPage(p) ? html`<span class="at-tag">Smart</span>` : nothing}
          </button>`)}
        </div>`}
  </div>`;
}

/** One library list from the catalog, in the phone's order, with the
 * phone's subtitles and warnings; an entry with a warning is offered too,
 * as on the phone. HTTP actions lead with the home's library, and an
 * iPhone action after them says so. Where the HTTP actions screen can add
 * one, an empty list says so and leads there. */
function renderLibrary(host: AddTileHost, view: AddTileView, kind: WatchLibraryKind, catalog: WatchCatalog): TemplateResult {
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
            return html`<button type="button" class="at-page" ?disabled=${host.busy}
              @click=${() => addLibrary(host, view, kind, e)}>
              <span class="at-page-name">${e.name}</span>
              ${sub === undefined ? nothing : html`<span class="at-tag">${sub}</span>`}
              ${phone ? html`<span class="at-tag">${WATCH_ON_IPHONE_TEXT}</span>` : nothing}
              ${warning === undefined ? nothing : html`<span class="at-tag warn">${warning}</span>`}
            </button>`;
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

/** No picture draws a tile larger than this many pixels a point. */
const PICTURE_MAX_SCALE = 2.6;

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

/** The sample's tiles as the stage's tile face draws them, fitted in
 * `room`. Undefined when the editor gives no frame for it. */
function drawSample(host: AddTileViewHost, sample: WatchAddSample, room: { width: number; height: number }): TemplateResult | undefined {
  const frame = host.pictureFrame?.(sample.page, sample.iphone ? "iphone" : undefined);
  const tiles = frame?.layout.tiles ?? [];
  if (frame === undefined || tiles.length === 0) return undefined;
  const left = Math.min(...tiles.map((t) => t.x));
  const top = Math.min(...tiles.map((t) => t.y));
  const width = Math.max(...tiles.map((t) => t.x + t.width)) - left;
  const height = Math.max(...tiles.map((t) => t.y + t.height)) - top;
  if (!(width > 0 && height > 0)) return undefined;
  const s = Math.min(room.width / width, room.height / height, PICTURE_MAX_SCALE);
  const base = frame.input(s);
  const made = Object.keys(sample.states);
  // The made up things go over the home's own, and are drawn as given
  // whatever state the previews hold.
  const input: WatchPagePreviewInput = made.length === 0 && sample.templates.size === 0 && sample.pages.length === 0 ? base : {
    ...base,
    pages: [...base.pages, ...sample.pages],
    states: { ...base.states, ...sample.states },
    testedIds: new Set([...(base.testedIds ?? []), ...made]),
    templates: new Map([...(base.templates ?? []), ...sample.templates]),
  };
  const px = (v: number) => Math.round(v * s * 100) / 100;
  return html`<span class="at-pic" style=${`width:${px(width)}px;height:${px(height)}px`}>${tiles.map((t) => html`<span
    class="at-pic-tile ${sample.outline === true && t.tile.id === sample.tile.id ? "outline" : ""}"
    style=${`left:${px(t.x - left)}px;top:${px(t.y - top)}px;width:${px(t.width)}px;height:${px(t.height)}px`}>${
      renderWatchTileFace(t.tile, { width: t.width, height: t.height }, input, frame.layout.unit)}</span>`)}</span>`;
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
  const tile = drawSample(host, sample, mini ? ROOM.mini : sample.frame === "phone" ? ROOM.phone : sample.opens !== undefined ? ROOM.opens : ROOM.card);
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
  disabled: boolean;
  onClick: () => void;
  /** "Added" or "On the page": the card's tile is on the page and cannot
   * be added again. */
  done?: string;
  /** "2 on the page", for a kind that may repeat. */
  count?: string;
  /** The card opens a list: whether it is open. */
  expanded?: boolean;
  mini?: boolean;
  pill?: TemplateResult | typeof nothing;
  why?: string | undefined;
  whyId?: string;
  /** A device card in the search's list: its row id, its place and whether
   * the keys are on it. */
  option?: { id: string; label: string; highlighted: boolean };
}

/** One card: the picture in its well with the mark that says what a click
 * does, the name and one plain line. A click that adds answers with a
 * short motion of the picture. */
function card(host: AddTileViewHost, view: AddTileView, words: { label: string; hint: string }, o: CardOptions): TemplateResult {
  const mark = o.done ?? o.count ?? "";
  const click = () => {
    const before = view.adds.length;
    o.onClick();
    if (view.adds.length > before) {
      view.just = o.id;
      host.requestUpdate();
    }
  };
  const settled = () => {
    if (view.just !== o.id) return;
    view.just = undefined;
    host.requestUpdate();
  };
  const classes = `at-card ${o.mini === true ? "mini" : ""} ${o.done !== undefined ? "done" : ""} ${view.just === o.id ? "jt" : ""} ${o.option?.highlighted === true ? "hl" : ""}`;
  return html`<button type="button" class=${classes} style=${`--k:${o.tint}`} ?disabled=${o.disabled}
    id=${o.option?.id ?? nothing} role=${o.option === undefined ? nothing : "option"}
    aria-selected=${o.option === undefined ? nothing : o.option.highlighted ? "true" : "false"}
    aria-label=${o.option?.label ?? nothing}
    title=${o.why ?? nothing} aria-describedby=${o.why === undefined ? nothing : (o.whyId ?? nothing)}
    aria-expanded=${o.expanded === undefined ? nothing : o.expanded ? "true" : "false"}
    aria-controls=${o.expanded === true ? "at-links" : nothing}
    @click=${click} @animationend=${settled}>
    <span class="at-well">${guard(o.art.deps, o.art.draw)}<span class="at-plus" aria-hidden="true">${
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

/** The view: the bar that stays at the top of the column, then the cards.
 * The visit watch sits outside the part that changes, so swapping the body
 * for a refusal is not taken for a close. */
export function renderAddTile(host: AddTileViewHost): TemplateResult | typeof nothing {
  const view = viewOf(host);
  return html`${visitWatch(host.uiState)}${renderView(host, view)}`;
}

/** An alert's role, bound so every refusal reads the same way. */
const ALERT = "alert";

function renderView(host: AddTileViewHost, view: AddTileView): TemplateResult {
  const words = WATCH_ADD_VIEW_WORDS;
  // Back to the page's own settings: the Page button, Done and Escape.
  const leave = () => {
    host.selectTile(undefined);
    host.close();
  };
  const busy = host.busy;
  const pageTiles = watchPageTiles(host.page);
  // An add that Undo took back is not on the page, and not counted.
  const here = new Set(pageTiles.map((t) => t.id));
  const alive = view.adds.filter((a) => here.has(a.id));
  const last = alive[alive.length - 1];
  // The line at the top says it while the editor is busy, and once it is
  // not, the refusal no longer holds.
  const note = view.note?.text === WATCH_ADD_BUSY_TEXT ? undefined : view.note;
  const undo = host.undo;
  const bar = (status: boolean) => html`<div class="insp-head at-bar">
      <button type="button" class="pe-back" title=${words.backTitle} @click=${leave}>${uiIcon("left")}<span>${words.back}</span></button>
      <div class="crumbs"><span class="sep">/</span><span class="nm">${words.title}</span></div>
      ${status ? html`<div class="at-status ${last === undefined ? "" : "some"}">
        ${last === undefined ? nothing : html`<i class="at-tick" aria-hidden="true">${uiIcon("check")}</i>`}
        <span class="at-count" role="status">${watchAddedCountText(alive.length)}</span>
        <span class="at-last">${last === undefined ? words.start : last.text}</span>
        ${last === undefined || undo === undefined ? nothing : html`<button type="button" class="at-undo" ?disabled=${busy} @click=${() => undo()}>${words.undo}</button>`}
      </div>` : html`<div class="at-status"></div>`}
      <button type="button" class="pe-btn pe-primary at-done" @click=${leave}>${words.done}</button>
      ${status && busy ? html`<div class="at-note" role="status">${WATCH_ADD_BUSY_TEXT}</div>` : nothing}
      ${!status || note === undefined ? nothing : html`<div class="at-note err" role=${ALERT}><span>${note.text}</span></div>`}
    </div>`;

  // A page nothing can be added to (a smart page, say) says why and no more.
  // The spacer stands for any kind that may repeat, so only the page's own
  // reasons come back.
  const pageRefusal = watchAddRefusal(host.document, host.pageId, "spacer.");
  if (pageRefusal !== undefined) {
    return html`${bar(false)}<div class="insp-body at-view">
      <div class="at-note err" role="alert">${watchAddRefusalText(pageRefusal)}</div>
    </div>`;
  }

  const look = lookKeyOf(host.page);
  const onPage = new Set(pageTiles.map(tileEntityId));
  const pool = view.cache.poolFor({ hass: host.hass, onPage, keep: view.keep, hidden: hiddenCameras(host) });
  const searching = view.query.trim() !== "";
  // Your devices is one big search box. The list stands under it only while
  // there is something to list: a search, or a kind picked beside it. An
  // empty box shows no list, so the view opens on the search and the cards.
  const listOpen = searching || view.kind !== "";
  // A search finds the devices on the page too, marked as on it: a device
  // that is missing from the list reads as one the panel does not know.
  // With no search the list is what is left to add.
  const results = searching && pool.onPage.length > 0 ? foundWithOnPage(view, pool) : view.cache.resultsOf(pool, view.query, view.kind);
  const hl = watchAddHighlightIndex(results, view.highlighted);
  const count = watchAddRowCount(results.length, view.shown, hl);
  const left = results.length - count;
  const leftOut = watchLeftOutText(pool.leftOut, hostDevice(host));
  const kinds = view.kind !== "" && !pool.kinds.some((k) => k.name === view.kind)
    ? [...pool.kinds, { name: view.kind, count: 0 }]
    : pool.kinds;

  const toggleLinks = (kind: OpenList) => {
    view.links = view.links === kind ? undefined : kind;
    view.mapAsk = undefined;
    host.requestUpdate();
  };
  const searchChanged = (query: string, kind: string) => {
    view.query = query;
    view.kind = kind;
    view.shown = WATCH_ADD_ROWS;
    view.highlighted = undefined;
    view.peek = undefined;
    view.note = undefined;
    // Cards added during the last search leave the shelf now.
    view.keep = new Set();
    host.requestUpdate();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.isComposing || !listOpen) return;
    const steps: Record<string, number> = { ArrowDown: 1, ArrowUp: -1, PageDown: 10, PageUp: -10 };
    const step = steps[e.key];
    if (step !== undefined) {
      e.preventDefault();
      const next = watchAddStep(hl, step, results.length);
      if (next < 0) return;
      view.highlighted = results[next]!.entityId;
      view.peek = undefined;
      view.shown = watchAddRowCount(results.length, view.shown, next);
      host.requestUpdate();
      revealHighlight(e.target);
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      // A held Enter repeats: one press, one tile.
      if (e.repeat) return;
      if (hl >= 0) addEntity(host, view, results, hl, onPage);
      revealHighlight(e.target);
    }
  };
  // Escape shuts an open list first, then ends the view.
  const onEscape = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || e.isComposing) return;
    e.preventDefault();
    if (view.links !== undefined || view.mapAsk !== undefined) {
      view.links = undefined;
      view.mapAsk = undefined;
      host.requestUpdate();
      return;
    }
    leave();
  };
  const showMore = (e: Event) => {
    view.shown = count + WATCH_ADD_ROWS;
    host.requestUpdate();
    // The button may go with the press; the search keeps the keys.
    const root = (e.currentTarget as Node).getRootNode() as ShadowRoot;
    requestAnimationFrame(() => root.querySelector<HTMLInputElement>("#at-search")?.focus());
  };

  // ── the devices ──
  // A list of rows under the search, as the dialog had: the tile's symbol in
  // its color, the name, the room and the id, and the kind at the right, so
  // two devices of one name are told apart. The rows are drawn again only
  // when what they show moved; a new `hass` alone redraws none of them.
  const states = host.hass.states ?? {};
  const onPageKey = [...onPage].sort().join("\n");
  const peekAt = (id: string | undefined) => {
    if (view.peek === id) return;
    view.peek = id;
    host.requestUpdate();
  };
  const rows = () => results.slice(0, count).map((c, i) => {
    const added = onPage.has(c.entityId);
    const name = rowName(c);
    const label = [name, c.kind, c.area, added ? "added" : undefined].filter(Boolean).join(", ");
    return html`<button type="button" role="option" tabindex="-1" id=${optionId(c.entityId)}
      class="ent at-row ${i === hl ? "hl" : ""} ${added ? "added" : ""}"
      aria-selected=${i === hl ? "true" : "false"} aria-disabled=${added || busy ? "true" : "false"} aria-label=${label}
      @mousedown=${(e: MouseEvent) => e.preventDefault()}
      @mouseenter=${() => peekAt(c.entityId)}
      @click=${() => addEntity(host, view, results, i, onPage)}>
      ${tileChip(host, c)}
      <span class="ent-main">
        <span class="ent-name">${name}</span>
        <span class="ent-sub">
          ${c.area ? html`<span class="ent-area">${c.area}</span>` : nothing}
          <span class="ent-id">${c.entityId}</span>
        </span>
      </span>
      <span class="ent-right">
        ${added
          ? html`<span class="at-added">${uiIcon("check")}${view.keep.has(c.entityId) ? WATCH_ADD_ADDED_TEXT : WATCH_ADD_ON_PAGE_TEXT}</span>`
          : html`<span class="ent-type">${c.kind}</span><span class="at-row-plus" aria-hidden="true">${uiIcon("plus")}</span>`}
      </span>
    </button>`;
  });
  // Beside the list, the tile the row under the pointer (else the
  // highlighted row, else the first) will make, drawn as the device draws it.
  const peekIndex = view.peek === undefined ? -1 : results.findIndex((c) => c.entityId === view.peek);
  const shownRow = results[peekIndex >= 0 ? peekIndex : hl >= 0 ? hl : 0];
  const peekPane = (() => {
    if (shownRow === undefined) return nothing;
    const c = shownRow;
    const now = states[c.entityId];
    const sample = sampleOf(view, `e:${c.entityId}`, look, now, () => watchAddEntitySample(host.page, watchEntityAddFromHass(host.hass, c.entityId)));
    const kind = tileKindLabel(tileKind(c.entityId));
    return html`<div class="at-peek" style=${`--k:${tintOf(sample)}`} aria-hidden="true">
      <span class="at-well">${guard([sample, now, host.icons, host.pictureKey], () => pictureOf(host, sample, false) ?? tileChip(host, c))}</span>
      <span class="at-peek-name">${rowName(c)}</span>
      <span class="at-peek-sub">${c.area ? `${kind} in ${c.area}` : kind}</span>
      <span class="at-peek-tip">${onPage.has(c.entityId) ? "This tile is on the page." : "This is the tile you get."}</span>
    </div>`;
  })();

  // ── the other kinds ──
  const catalog = host.catalog;
  const floors = watchHomeMapAddFloors(host.homeMap);
  const canMapPage = watchMapPageAddRemovedCount(host.document, host.pageId) !== undefined;
  const phone = watchPhoneTilesGroupOf(host.phoneTiles, hostDevice(host));
  const phoneGreyed = phone.state === "greyed";
  const phoneBlocked = phoneGreyed ? undefined : watchAppAddBlockedText(WATCH_PHONE_ADD_BUTTONS[0]!.key, host.musicAssistant, phone.oldWatch);
  const phoneOff = phoneGreyed || phoneBlocked !== undefined;
  const phoneWhy = phoneGreyed ? watchPhoneGreyedText() : phoneBlocked;
  // The one app card that can be off says why under its group.
  const appBlocked = WATCH_APP_ADD_BUTTONS.map((b) => watchAppAddBlockedText(b.key, host.musicAssistant)).find((t) => t !== undefined);

  /** One kind's card and the list it opens, or nothing where the kind is
   * not offered or the search does not find it. */
  const kindCard = (key: WatchAddCardKey, group: string, mini: boolean): unknown => {
    const sample = sampleOf(view, key, look, key === "homeMap" || key === "mapPage" ? host.homeMap : undefined, () => watchAddSample(key, host.page, host.homeMap));
    const art = (icon: string | undefined) => ({
      deps: [sample, host.icons, host.pictureKey, mini],
      draw: () => pictureOf(host, sample, mini) ?? kindChip(host, key, icon),
    });
    const base = { id: key, tint: tintOf(sample), mini };
    const found = (w: { label: string; hint: string }) => watchAddCardFinds(view.query, w, group);
    // "On the page" for a kind a page holds once, a count for the others.
    const marks = (): { done?: string; count?: string } => {
      const on = onPageOf(host, sample);
      const text = watchAddOnPageText(on.count, on.once);
      return text === "" ? {} : on.once ? { done: text } : { count: text };
    };
    switch (key) {
      case "spacer":
      case "header": {
        const w = WATCH_ADD_KIND_WORDS[key];
        if (!found(w)) return nothing;
        const done = key === "spacer" ? "Added a spacer." : "Added a header line. Pick Label in its Header card to add a title.";
        return card(host, view, w, { ...base, ...marks(), art: art(w.icon), disabled: busy, onClick: () => commit(host, view, { kind: key }, done) });
      }
      case "pageLink":
      case "peekLink": {
        const w = WATCH_ADD_KIND_WORDS[key];
        if (!found(w)) return nothing;
        const open = view.links === key;
        return html`${card(host, view, w, { ...base, ...marks(), art: art(w.icon), disabled: false, expanded: open, onClick: () => toggleLinks(key) })}${
          open ? renderLinks(host, view, key) : nothing}`;
      }
      case "httpAction":
      case "statusPage": {
        const w = WATCH_ADD_KIND_WORDS[key];
        if (catalog === undefined || !watchCatalogKnows(catalog, key) || !found(w)) return nothing;
        const open = view.links === key;
        return html`${card(host, view, w, { ...base, ...marks(), art: art(w.icon), disabled: false, expanded: open, onClick: () => toggleLinks(key) })}${
          open ? renderLibrary(host, view, key, catalog) : nothing}`;
      }
      case "designer": {
        const w = WATCH_DESIGNER_ADD_WORDS;
        if (!found(w)) return nothing;
        return card(host, view, w, { ...base, ...marks(), art: art(WATCH_TILE_APP.designer.add.icon), disabled: false, pill: betaPill(), onClick: () => addDesigner(host, view) });
      }
      case "homeMap": {
        const w = WATCH_HOME_MAP_ADD_WORDS;
        if (floors.length === 0 || !found(w)) return nothing;
        const icon = WATCH_TILE_APP.homeMap.add.icon;
        // One floor adds at once, and a page holds it once; several open
        // the floors under the card.
        if (floors.length === 1) {
          const m = marks();
          return card(host, view, w, { ...base, ...m, art: art(icon), disabled: busy || m.done !== undefined, pill: betaPill("ALPHA"), onClick: () => addHomeMap(host, view, floors[0]!, 1) });
        }
        const open = view.links === "homeMap";
        const m = marks();
        return html`${card(host, view, w, {
          ...base, ...(m.count === undefined ? {} : { count: m.count }), art: art(icon), disabled: false, expanded: open, pill: betaPill("ALPHA"), onClick: () => toggleLinks("homeMap"),
        })}${open ? renderHomeMapFloors(host, floors, WATCH_HOME_MAP_ADD_WORDS.question, (f) => addHomeMap(host, view, f, floors.length)) : nothing}`;
      }
      case "mapPage": {
        // The whole page becomes the map, so a page with tiles asks first.
        // A page that cannot be one (system, smart) has no card.
        const w = { label: WATCH_MAP_PAGE_WORDS.addLabel, hint: WATCH_MAP_PAGE_WORDS.addHint };
        if (floors.length === 0 || !canMapPage || !found(w)) return nothing;
        const icon = WATCH_TILE_APP.homeMap.add.icon;
        const ask = view.mapAsk === undefined ? nothing : renderMapPageAsk(host, view, view.mapAsk);
        if (floors.length === 1) {
          return html`${card(host, view, w, { ...base, art: art(icon), disabled: busy, pill: betaPill("ALPHA"), onClick: () => pickMapPage(host, view, floors[0]!) })}${ask}`;
        }
        const open = view.links === "mapPage";
        return html`${card(host, view, w, { ...base, art: art(icon), disabled: false, expanded: open, pill: betaPill("ALPHA"), onClick: () => toggleLinks("mapPage") })}${
          view.mapAsk !== undefined ? ask : open ? renderHomeMapFloors(host, floors, WATCH_MAP_PAGE_WORDS.addQuestion, (f) => pickMapPage(host, view, f)) : nothing}`;
      }
      case "map":
      case "chart":
      case "textField":
      case "web": {
        const b = WATCH_PHONE_ADD_BUTTONS.find((x) => x.key === key);
        if (b === undefined || !found(b)) return nothing;
        return card(host, view, b, {
          ...base, ...(phoneOff ? {} : marks()), art: art(b.icon), disabled: busy || phoneOff, why: phoneWhy, whyId: "at-phone-why", onClick: () => addPhone(host, view, b),
        });
      }
      default: {
        const b = WATCH_APP_ADD_BUTTONS.find((x) => x.key === key);
        if (b === undefined || !found(b)) return nothing;
        const blocked = watchAppAddBlockedText(b.key, host.musicAssistant);
        const m = marks();
        return card(host, view, b, {
          ...base, ...m, art: art(b.icon), disabled: busy || blocked !== undefined || m.done !== undefined, why: blocked, whyId: "at-app-blocked", onClick: () => addApp(host, view, b),
        });
      }
    }
  };

  /** One group: its title, then its cards, four to a row where there is
   * room. Nothing when the search leaves it empty. */
  const group = (key: WatchAddGroupKey, cls: string, after: unknown = nothing): TemplateResult | typeof nothing => {
    const title = WATCH_ADD_GROUP_TITLES[key];
    const mini = cls === "n1";
    const cards = (WATCH_ADD_GROUPS.find((g) => g.key === key)?.cards ?? []).map((c) => kindCard(c, title, mini)).filter((c) => c !== nothing);
    if (cards.length === 0) return nothing;
    return html`<div class="at-group ${cls}" role="group" aria-label=${title}>
      <div class="at-sub">${title}</div>
      ${mini ? html`<div class="at-stack">${cards}</div>` : cards}
      ${after}
    </div>`;
  };
  // Where the library lists come from, under the group that holds one.
  const libraryNote = searching ? nothing
    : catalog === undefined ? html`<div class="at-muted at-lib-none">${WATCH_NO_CATALOG_TEXT}</div>`
    : catalog.noPhone === true ? noPhoneLine(watchNoPhoneLibraryText(catalog))
    : nothing;
  const go = group("go", searching ? "" : "n3");
  const groups = [
    go,
    // Beside Go somewhere as two small cards; alone, cards like the rest.
    group("layout", searching || go === nothing ? "" : "n1"),
    group("house", ""),
    group("do", "", libraryNote),
    group("show", "", appBlocked === undefined || searching ? nothing : html`<div class="at-muted" id="at-app-blocked">${appBlocked}</div>`),
  ];
  const phoneTitle = watchPhoneGroupTitle();
  const phoneCards = phone.state === "hidden" ? [] : WATCH_PHONE_ADD_BUTTONS.map((b) => kindCard(b.key, phoneTitle, false)).filter((c) => c !== nothing);
  const phoneGroup = phoneCards.length === 0 ? nothing : html`<div class="at-group at-phone ${phoneOff ? "greyed" : ""}" role="group" aria-label=${phoneTitle}>
      <div class="at-sub at-phone-h">${uiIcon("phone")}<span>${phoneTitle}</span></div>
      ${phoneCards}
      <div class="at-muted" id="at-phone-why">${phoneWhy ?? watchPhoneLandsText()}</div>
    </div>`;
  const anyKind = groups.some((g) => g !== nothing) || phoneGroup !== nothing;

  return html`${bar(true)}<div class="insp-body at-view ${listOpen ? "at-open" : ""}" @keydown=${onEscape}>
    <section class="at-sec at-devs">
      <div class="at-sec-h"><label for="at-search">${words.devices}</label></div>
      <div class="at-find">
        <div class="ent-box open">
          <span class="ent-glass">${uiIcon("search")}</span>
          <input id="at-search" type="text" autocomplete="off" spellcheck="false"
            role="combobox" aria-autocomplete="list" aria-expanded=${listOpen ? "true" : "false"} aria-controls="at-listbox"
            aria-activedescendant=${listOpen && hl >= 0 ? optionId(results[hl]!.entityId) : nothing}
            placeholder=${words.search}
            .value=${view.query}
            @input=${(e: Event) => searchChanged((e.target as HTMLInputElement).value, view.kind)}
            @keydown=${onKey} />
        </div>
        <select class="at-filter" aria-label="Kind of device"
          @change=${(e: Event) => searchChanged(view.query, (e.target as HTMLSelectElement).value)}>
          <option value="" ?selected=${view.kind === ""}>All kinds</option>
          ${kinds.map((k) => html`<option value=${k.name} ?selected=${view.kind === k.name}>${k.name} (${k.count})</option>`)}
        </select>
      </div>
      ${!listOpen ? nothing : html`<div class="at-pick">
        <div class="at-list" @mouseleave=${() => peekAt(undefined)}>
          <div role="listbox" id="at-listbox" aria-label=${words.devices}>${guard([results, count, hl, onPageKey, host.page, host.icons, busy], rows)}</div>
          ${results.length === 0
            ? html`<div class="at-empty">${searching && anyKind
                // A search that finds only kinds points at them: they are below.
                ? "No device matches. The tiles that match are below."
                : watchAddEmptyText(view.query, view.kind, pool.candidates.length,
                    view.query.trim() === "" ? [] : watchAddResults(pool.onPage, view.query, view.kind), pool.onPage.length, hostDevice(host))}</div>`
            : nothing}
          ${left > 0
            ? html`<button type="button" class="at-more" @click=${showMore}>${watchAddMoreText(left)}</button>`
            : nothing}
        </div>
        ${peekPane}
      </div>`}
      ${leftOut === undefined || searching || !listOpen ? nothing : html`<div class="at-muted at-left-out">${leftOut}</div>`}
    </section>

    ${anyKind ? html`<section class="at-sec at-other" aria-labelledby="at-other-h">
      <div class="at-sec-h"><h3 class="at-other-h" id="at-other-h">${words.others}</h3><span>${words.othersLine}</span></div>
      <div class="at-board">
        ${groups}
        ${phoneGroup}
      </div>
    </section>` : nothing}
  </div>`;
}

/** This module's rules, last in the page editor's sheet: after the shared
 * form rules and the editor's own. Prefix classes with `at-`. The view
 * stands in the settings column (`.column.inspector`, the container
 * `insp`): its bar is the column's head, which stays at the top, and its
 * cards are the column's body. */
export const addTileStyles = css`
  /* The bar: the way back, the view's name, what this visit added, Undo and
     Done. A refusal takes a line of its own under them. */
  .insp-head.at-bar { flex: none; flex-wrap: wrap; gap: 6px 10px; padding: 6px 8px 6px 10px; }
  .at-bar .crumbs { flex: none; }
  .at-status {
    flex: 1 1 160px; min-width: 0; display: flex; align-items: center; justify-content: flex-end; gap: 8px;
    font-size: 13px; color: var(--wa-muted);
  }
  .at-count { flex: none; font-weight: 600; color: var(--wa-ink); }
  .at-count:empty { display: none; }
  .at-last { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .at-tick {
    flex: none; width: 18px; height: 18px; border-radius: 50%; display: grid; place-items: center;
    background: var(--at-go, #1f9d63); color: #fff;
  }
  .at-tick > svg.ui-icon { width: 11px; height: 11px; }
  button.at-undo {
    flex: none; min-height: 26px; padding: 0 8px; border: 0; border-radius: 7px; background: none;
    font: inherit; font-size: 13px; font-weight: 600; color: var(--wa-ink); cursor: pointer;
    text-decoration: underline; text-decoration-color: var(--wa-line-strong); text-underline-offset: 3px;
  }
  button.at-undo:hover:not(:disabled) { background: var(--wa-panel); }
  button.at-undo:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  button.at-undo:disabled { opacity: .5; cursor: default; }
  .at-bar > .pe-btn.at-done { flex: none; min-height: 30px; padding: 0 16px; }
  .at-bar > .at-note { flex: 1 0 100%; padding: 0 2px 2px; }

  /* The body: two cards on the page ground, the devices and the other
     kinds. */
  .insp-head.at-bar, .insp-body.at-view { --at-green: var(--wa-hue-green, #1d8455); --at-go: #1f9d63; }
  .insp-body.at-view { display: flex; flex-direction: column; gap: 12px; padding-top: 12px; min-width: 0; --at-cols: 4; }
  .at-sec {
    min-width: 0; padding: 14px 16px 18px; background: var(--wa-card);
    border: 1px solid var(--wa-frame, var(--wa-line)); border-radius: var(--wa-lc-r, 14px);
  }
  .at-sec-h { display: flex; align-items: baseline; flex-wrap: wrap; gap: 2px 12px; margin: 0 0 12px; }
  .at-sec-h > label, .at-sec-h > h3.at-other-h {
    margin: 0; font-family: var(--wa-head-font, inherit); font-size: 16px; font-weight: 600; letter-spacing: -.01em;
    text-transform: none; color: var(--wa-ink);
  }
  .at-sec-h > span { font-size: 12.5px; color: var(--wa-muted); }
  .at-sec.at-other > .at-sec-h { margin-bottom: 0; }
  .at-sub { font-size: 12.5px; font-weight: 600; color: var(--wa-soft, var(--wa-muted)); }
  .at-muted { font-size: 12px; line-height: 1.4; color: var(--wa-muted); }
  .at-left-out { margin-top: 12px; }

  /* The search is the section's one large thing: it has the keys when the
     view opens, and the list under it answers each letter. */
  .at-find { display: flex; gap: 8px; min-width: 0; }
  .at-open .at-find { margin-bottom: 10px; }
  .at-find > .ent-box { flex: 1 1 220px; min-width: 0; }
  .at-find > .ent-box input { height: 56px; padding-left: 50px; font-size: 17px; border-radius: 16px; color: var(--wa-ink); }
  .at-find > .ent-box .ent-glass { left: 18px; }
  .at-find > .ent-box .ent-glass svg { width: 20px; height: 20px; }
  .at-find > select.at-filter { flex: 0 1 auto; height: 56px; max-width: 34%; min-width: 0; border-radius: 16px; text-overflow: ellipsis; }

  /* The rows, and beside them the picture of the tile a row makes. The
     list shows about 14 rows, then scrolls; a short answer gives its room
     back to the cards under it. */
  .at-find, .at-pick { max-width: 1280px; }
  .at-pick { display: grid; grid-template-columns: minmax(0, 1fr) 250px; align-items: start; gap: 12px; min-width: 0; }
  .at-pick > .at-list:only-child { grid-column: 1 / -1; }
  .at-list {
    min-height: 336px; max-height: min(660px, 62vh); overflow: auto; overscroll-behavior: contain; padding: 4px; min-width: 0;
    border: 1px solid var(--wa-line); border-radius: 14px; background: var(--wa-raised, var(--wa-card));
  }
  .at-list button.ent { padding: 7px 10px; }
  .at-list button.ent .ent-right { flex-direction: row; align-items: center; gap: 10px; max-width: 46%; }
  .at-list button.ent .ent-type { overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
  /* The tile as the device draws it: its color, faint, over black, in both
     skins, so a pale yellow symbol reads on the light one too. */
  .at-list .ent-ico.at-chip { background-color: #0b0b0d; }
  .at-list .ent-ico.at-chip svg { width: 16px; height: 16px; }
  .at-list button.ent.added .ent-name, .at-list button.ent.added .ent-sub { opacity: .6; }
  .at-added { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; font-weight: 600; color: var(--at-green); white-space: nowrap; }
  .at-added > svg.ui-icon { width: 12px; height: 12px; }
  .at-row-plus {
    flex: none; display: grid; place-items: center; width: 22px; height: 22px; border-radius: 50%;
    color: var(--wa-muted); box-shadow: inset 0 0 0 1px var(--wa-line-strong); transition: background-color .12s ease-out, color .12s ease-out;
  }
  .at-row-plus > svg.ui-icon { width: 12px; height: 12px; }
  .at-list button.ent:is(:hover, .hl) .at-row-plus { background: var(--at-go); color: #fff; box-shadow: none; }
  button.at-more {
    display: block; width: 100%; margin-top: 2px; padding: 8px 10px; border: 0; border-radius: 10px; background: transparent;
    font: inherit; font-size: 12.5px; font-weight: 600; color: var(--at-green); text-align: left; cursor: pointer;
  }
  button.at-more:hover { background: color-mix(in srgb, var(--wa-ink) 6%, transparent); }
  .at-peek {
    display: flex; flex-direction: column; gap: 3px; min-width: 0; height: 336px; box-sizing: border-box; padding: 7px 7px 12px;
    border: 1px solid var(--wa-line); border-radius: 14px; background: var(--wa-raised, var(--wa-card));
  }
  .at-peek > .at-well { flex: 1 1 auto; height: auto; min-height: 150px; margin-bottom: 8px; }
  .at-peek-name { padding: 0 6px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13.5px; font-weight: 600; }
  .at-peek-sub { padding: 0 6px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; color: var(--wa-muted); }
  .at-peek-tip { padding: 2px 6px 0; font-size: 11.5px; color: var(--wa-soft, var(--wa-muted)); }

  /* The board: four columns where there is room, two in a narrow column,
     eight in a very wide one. A group takes four of them and lays its cards
     on the board's own columns, so the cards of every group line up. */
  .at-board { display: grid; grid-template-columns: repeat(var(--at-cols), minmax(0, 1fr)); gap: 0 14px; min-width: 0; }
  .at-group {
    grid-column: span 4; display: grid; grid-template-columns: subgrid; grid-auto-flow: row dense;
    gap: 12px 14px; align-content: start; min-width: 0;
  }
  .at-group.n3 { grid-column: span 3; }
  .at-group.n1 { grid-column: span 1; grid-template-rows: auto 1fr; }
  .at-group.shelf { grid-column: 1 / -1; }
  .at-group > :is(.at-sub, .at-links, .at-muted, .at-empty) { grid-column: 1 / -1; }
  .at-group > .at-sub { margin: 18px 2px -2px; }
  /* Layout's two small cards, one over the other beside Go somewhere. */
  .at-stack { display: grid; grid-template-rows: 1fr 1fr; gap: 12px; min-width: 0; max-height: 250px; }
  @container insp (max-width: 900px) {
    .insp-body.at-view { --at-cols: 2; }
    .at-group, .at-group.n3, .at-group.n1 { grid-column: span 2; }
    .at-stack { grid-column: 1 / -1; grid-template-rows: auto; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); max-height: none; }
    .at-sec { padding: 12px 12px 14px; }
  }
  /* A narrow column: the bar says only how many, and a link's picture,
     the widest, is a little smaller. */
  @container insp (max-width: 620px) {
    .at-pick { grid-template-columns: minmax(0, 1fr); }
    .at-peek { display: none; }
    .at-well > .at-go { zoom: .85; }
    .at-last { display: none; }
    .at-status { flex-basis: 110px; }
  }
  /* A column as narrow as a phone: smaller pictures, and the two small
     cards one over the other. */
  @container insp (max-width: 420px) {
    .at-well { height: 96px; }
    .at-well > :is(.at-pic, .at-go) { zoom: .7; }
    .at-stack { grid-template-columns: minmax(0, 1fr); }
  }
  @container insp (min-width: 1700px) {
    .insp-body.at-view { --at-cols: 8; }
  }
  /* A very wide column (a 4K screen): while the list is open the devices
     stand at the left with a tall list, and the other tiles take the rest,
     so no row runs the whole width of the screen. A lone search box keeps
     its place over the cards. */
  @container insp (min-width: 2100px) {
    .insp-body.at-view.at-open { display: grid; grid-template-columns: minmax(0, 780px) minmax(0, 1fr); align-items: start; }
    .insp-body.at-view.at-open > .at-note { grid-column: 1 / -1; }
    .at-list { max-height: min(840px, 70vh); }
  }

  /* A card: the picture in its well, the name, one plain line. The well is
     the watch's black in both skins, lit from above in the card's colour. */
  button.at-card {
    --k: #8E8E93;
    position: relative; display: grid; grid-template-rows: auto 1fr; gap: 9px; align-content: start; min-width: 0;
    padding: 7px 7px 12px; border: 1px solid var(--wa-line); border-radius: 18px;
    background: var(--wa-raised, var(--wa-card)); color: var(--wa-ink); font: inherit; text-align: left; cursor: pointer;
    transition: transform .2s cubic-bezier(.2, .9, .3, 1.2), border-color .15s ease-out, box-shadow .2s ease-out;
  }
  button.at-card:hover:not(:disabled) {
    transform: translateY(-3px); border-color: color-mix(in srgb, var(--k) 55%, var(--wa-line));
    box-shadow: 0 16px 26px -20px var(--k);
  }
  button.at-card:active:not(:disabled) { transform: translateY(-1px) scale(.985); }
  button.at-card:focus-visible { outline: none; border-color: var(--wa-line-strong); box-shadow: var(--wa-ring); }
  /* A card that is off dims its own parts; one that is on the page keeps
     its words clear. */
  button.at-card:disabled { cursor: default; opacity: 1; }
  button.at-card:disabled:not(.done) > * { opacity: .5; }
  /* The device the search's keys are on, while they are in the search. */
  .at-devs:has(#at-search:focus-visible) button.at-card.hl { border-color: var(--wa-line-strong); box-shadow: var(--wa-ring); }
  .at-well {
    position: relative; height: 124px; border-radius: 13px; display: grid; place-items: center; overflow: hidden;
    background: radial-gradient(85% 100% at 50% -12%, color-mix(in srgb, var(--k) 34%, transparent), transparent 72%), #08090a;
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .06);
  }
  /* The tiles' words are the watch's white in both skins, and an iPhone's
     own tiles draw as on its dark page. */
  .at-pic {
    --wa-phone-ink: #f2f4f7; --wa-phone-grouped: #0e0f11; --wa-phone-glass: rgba(44, 46, 51, 0.52);
    position: relative; display: block; flex: none; color: #fff;
    transition: transform .26s cubic-bezier(.2, .9, .3, 1.2);
  }
  .at-pic-tile { position: absolute; display: block; }
  /* A spacer draws nothing: its place is outlined. */
  .at-pic-tile.outline::after {
    content: ""; position: absolute; inset: 1px; border: 1.5px dashed rgba(255, 255, 255, .5); border-radius: 9px;
  }
  button.at-card:hover:not(:disabled) .at-pic { transform: scale(1.05); }
  .at-plus {
    position: absolute; right: 8px; top: 8px; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center;
    color: rgba(255, 255, 255, .82); background: rgba(255, 255, 255, .13); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .16);
    transition: background-color .15s ease-out, color .15s ease-out, transform .2s cubic-bezier(.2, .9, .3, 1.2);
  }
  .at-plus > svg.ui-icon { width: 12px; height: 12px; }
  button.at-card:hover:not(:disabled) .at-plus { transform: scale(1.12); background: var(--at-go); color: #fff; box-shadow: none; }
  button.at-card[aria-expanded=true] { border-color: var(--wa-sel-ring, var(--wa-line-strong)); background: var(--wa-sel-bg, var(--wa-panel)); }
  button.at-card[aria-expanded=true] .at-plus { transform: rotate(180deg); background: var(--at-go); color: #fff; box-shadow: none; }
  /* On the page already: the picture rests and the mark is a tick. */
  button.at-card.done { border-color: color-mix(in srgb, var(--at-green) 50%, var(--wa-line)); }
  button.at-card.done :is(.at-pic, .at-go, .at-kind-ico) { opacity: .5; }
  button.at-card.done .at-plus { background: var(--at-go); color: #fff; box-shadow: none; }
  button.at-card.done .at-kind-name { color: var(--wa-soft, var(--wa-muted)); }
  .at-kind-text { display: flex; flex-direction: column; gap: 3px; min-width: 0; padding: 0 6px; }
  .at-kind-top { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .at-kind-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13.5px; font-weight: 600; }
  .at-onp { flex: none; margin-left: auto; font-size: 11.5px; font-weight: 600; color: var(--at-green); white-space: nowrap; }
  .at-kind-hint { font-size: 12px; line-height: 1.4; color: var(--wa-muted); }
  /* Where a picture cannot be drawn: the kind's symbol on the watch's black. */
  .at-kind-ico, .at-well > .ent-ico.at-chip {
    width: 44px; height: 44px; border-radius: 11px; display: grid; place-items: center;
    background: linear-gradient(rgba(255, 255, 255, .12), rgba(255, 255, 255, .12)), #0b0b0d; color: #E5E5EA;
  }
  .at-kind-ico > svg, .at-well > .ent-ico.at-chip > svg { width: 22px; height: 22px; display: block; }
  .at-well > .ent-ico.at-chip { background-color: #0b0b0d; }

  /* A small card: the picture beside the words. */
  button.at-card.mini { grid-template-rows: none; grid-template-columns: 88px minmax(0, 1fr); align-items: center; gap: 10px; padding: 7px; }
  button.at-card.mini .at-well { height: 100%; min-height: 80px; }
  /* Beside the picture the words have little room: the mark goes under
     the name, and the line keeps to three rows. */
  button.at-card.mini .at-kind-top { flex-direction: column; align-items: flex-start; gap: 1px; }
  button.at-card.mini .at-kind-name { max-width: 100%; }
  button.at-card.mini .at-onp { margin-left: 0; }
  button.at-card.mini .at-kind-hint { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; }
  button.at-card.mini .at-plus { right: 5px; top: 5px; width: 18px; height: 18px; }
  button.at-card.mini .at-plus > svg.ui-icon { width: 10px; height: 10px; }
  button.at-card.mini .at-kind-text { padding: 0 4px 0 0; }
  button.at-card.mini .at-kind-ico { width: 32px; height: 32px; border-radius: 8px; }

  /* The last card of the shelf: how many more devices there are. */
  button.at-card.at-more-card {
    border-style: dashed; border-color: var(--wa-line-strong); background: none; grid-template-rows: none;
    place-content: center; justify-items: center; text-align: center; gap: 3px; min-height: 150px;
    color: var(--wa-muted); font-size: 12.5px;
  }
  button.at-card.at-more-card > b { font-size: 24px; font-weight: 600; line-height: 1.1; color: var(--wa-ink); }
  button.at-card.at-more-card > u { margin-top: 4px; text-decoration: none; font-weight: 600; color: var(--at-green); }
  button.at-card.at-more-card:hover { transform: none; box-shadow: none; border-color: var(--at-green); }
  .at-empty { padding: 14px 10px; font-size: 13px; color: var(--wa-muted); }

  /* A link's picture: its tile, an arrow, and what it opens, drawn small. */
  .at-go { display: flex; align-items: center; gap: 9px; transition: transform .26s cubic-bezier(.2, .9, .3, 1.2); }
  .at-go > .at-pic { transition: none; }
  button.at-card:hover:not(:disabled) .at-go { transform: scale(1.05); }
  button.at-card:hover:not(:disabled) .at-go > .at-pic { transform: none; }
  .at-arr { flex: none; position: relative; width: 15px; height: 2px; border-radius: 2px; background: rgba(255, 255, 255, .7); }
  .at-arr::after {
    content: ""; position: absolute; right: -1px; top: -3px; width: 6px; height: 6px;
    border-top: 2px solid rgba(255, 255, 255, .7); border-right: 2px solid rgba(255, 255, 255, .7); transform: rotate(45deg);
  }
  /* A page in a phone's frame: the kind that fills the whole page. */
  .at-phone {
    position: relative; display: grid; place-items: center; padding: 9px 5px 6px; border-radius: 13px; background: #000;
    box-shadow: inset 0 0 0 1.5px #4a4e57, 0 6px 16px rgba(0, 0, 0, .5); transition: transform .26s cubic-bezier(.2, .9, .3, 1.2);
  }
  .at-phone::before { content: ""; position: absolute; top: 3.5px; left: 50%; width: 16px; height: 3px; margin-left: -8px; border-radius: 2px; background: #2a2d33; }
  .at-phone > .at-pic { transition: none; border-radius: 6px; overflow: hidden; }
  button.at-card:hover:not(:disabled) .at-phone { transform: scale(1.05); }
  button.at-card:hover:not(:disabled) .at-phone > .at-pic { transform: none; }
  button.at-card.done .at-phone { opacity: .5; }
  .at-pg {
    flex: none; position: relative; box-sizing: border-box; width: 48px; height: 78px; padding: 6px 4px; border-radius: 10px; overflow: hidden;
    display: grid; grid-template-columns: 1fr 1fr; grid-auto-rows: 13px; gap: 3px; align-content: start;
    background: #000; box-shadow: 0 0 0 1.5px #3d4149;
  }
  .at-pg > i, .at-sheet > i { border-radius: 3px; background: var(--c, #3a3e46); }
  .at-sheet {
    position: absolute; left: 0; right: 0; bottom: 0; height: 64%; box-sizing: border-box; padding: 9px 4px 0; border-radius: 9px 9px 0 0;
    display: grid; grid-template-columns: 1fr 1fr; grid-auto-rows: 13px; gap: 3px; align-content: start;
    background: #2c2f35; box-shadow: 0 -6px 12px rgba(0, 0, 0, .65);
  }
  .at-sheet::before {
    content: ""; position: absolute; left: 50%; top: 3px; width: 14px; height: 2px; border-radius: 2px; background: #747984; transform: translateX(-50%);
  }
  .at-pg.ls { grid-template-columns: 1fr; grid-auto-rows: 8px; gap: 6px; padding: 10px 6px; }
  .at-pg.ls > i { display: flex; align-items: center; gap: 4px; background: none; }
  .at-pg.ls > i::before { content: ""; flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--c); }
  .at-pg.ls > i::after { content: ""; flex: 1; height: 3px; border-radius: 2px; background: #555a64; }

  /* A kind's short list, open under its row of cards: the pages to link
     to, the floors, the iPhone's library. */
  .at-links {
    display: flex; flex-direction: column; gap: 8px; padding: 10px 12px; min-width: 0;
    border: 1px solid var(--wa-sel-ring, var(--wa-line-strong)); border-radius: 14px; background: var(--wa-raised, var(--wa-panel));
  }
  .at-pages { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(220px, 100%), 1fr)); gap: 2px 8px; max-height: 190px; overflow: auto; }
  .at-map-ask-foot { display: flex; justify-content: flex-end; gap: 8px; }
  button.at-page {
    display: flex; align-items: center; gap: 8px; width: 100%; min-height: 32px; padding: 4px 10px;
    border: 0; border-radius: 999px; background: none; color: var(--wa-ink); font: inherit; font-size: 13px;
    text-align: left; cursor: pointer;
  }
  button.at-page:hover:not(:disabled) { background: color-mix(in srgb, var(--wa-accent) 14%, var(--wa-card)); }
  button.at-page:focus-visible { outline: none; box-shadow: inset 0 0 0 2px var(--wa-accent); }
  button.at-page:disabled { opacity: .5; cursor: default; }
  .at-page-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
  .at-tag {
    flex: none; padding: 1px 7px; border-radius: 999px; font-size: 11px; color: var(--wa-muted);
    background: color-mix(in srgb, var(--wa-ink) 8%, transparent);
  }
  .at-tag.warn { color: var(--wa-need); background: color-mix(in srgb, var(--wa-need) 12%, transparent); }

  /* The "iPhone only" group, last: titled with the phone glyph; greyed
     on a watch's editor, and on an iPhone's while an old watch holds the
     page. */
  .at-phone-h { display: inline-flex; align-items: center; gap: 5px; }
  .at-phone-h > svg.ui-icon { width: 13px; height: 13px; flex: none; }

  .at-note { display: flex; align-items: flex-start; gap: 6px; font-size: 13px; line-height: 1.4; color: var(--wa-muted); }
  .at-note.err { color: var(--wa-need); }

  /* More room: larger pictures. */
  @container insp (min-width: 1240px) and (max-width: 1699.98px) {
    .at-well { height: 146px; }
    .at-well > :is(.at-pic, .at-go) { zoom: 1.18; }
    button.at-card.mini .at-well > .at-pic { zoom: 1.5; }
    button.at-card.mini { grid-template-columns: 132px minmax(0, 1fr); }
  }
  @container insp (min-width: 2300px) {
    .at-well { height: 152px; }
    .at-well > :is(.at-pic, .at-go) { zoom: 1.24; }
    button.at-card.mini .at-well > .at-pic { zoom: 1.5; }
    button.at-card.mini { grid-template-columns: 132px minmax(0, 1fr); }
  }

  /* The answer to an add: the picture goes off toward the page and comes
     back, and the mark turns to the colour of done. Nothing else moves by
     itself. */
  button.at-card.jt :is(.at-pic, .at-go, .at-kind-ico) { animation: at-sent .5s cubic-bezier(.2, .9, .3, 1.2); }
  button.at-card.jt .at-go > .at-pic { animation: none; }
  button.at-card.jt .at-plus { animation: at-dot .45s cubic-bezier(.2, .9, .3, 1.2); }
  .at-status.some > .at-tick { animation: at-dot .4s cubic-bezier(.2, .9, .3, 1.2); }
  @keyframes at-sent {
    0% { transform: scale(1.05); }
    35% { transform: scale(.84) translateX(-8px); opacity: .5; }
    100% { transform: none; opacity: 1; }
  }
  @keyframes at-dot {
    0% { transform: scale(.5); background: var(--at-go); color: #fff; }
    60% { transform: scale(1.25); background: var(--at-go); color: #fff; }
    100% { transform: none; }
  }
  @media (prefers-reduced-motion: reduce) {
    button.at-card, .at-pic, .at-go, .at-plus { transition: none; }
    button.at-card:hover:not(:disabled), button.at-card:active:not(:disabled),
    button.at-card:hover:not(:disabled) :is(.at-pic, .at-go, .at-plus) { transform: none; }
    button.at-card.jt :is(.at-pic, .at-go, .at-kind-ico, .at-plus), .at-status.some > .at-tick { animation: none; }
  }
`;
