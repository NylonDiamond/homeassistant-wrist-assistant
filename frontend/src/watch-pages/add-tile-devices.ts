// Add a tile's devices. On the left the places: the home's rooms on their
// floors with the page's own room first, the kinds of thing, and the tiles that
// are no device. On the right what is in the one picked, each a row with the
// tile's symbol in its color and its name. A click adds the device in the
// design its kind starts with (`recommended`) and shows a check; one more click
// takes that tile out again. How it looks is changed on the page, by a click on
// the tile. A device may be on a page more than once: one that is there from
// before says so, and a click adds another.
//
// The search goes over the whole home. Enter adds the first match and clears
// the search for the next one; with the arrow keys on a row, Enter adds it or
// takes it out.

import { type TemplateResult, css, html, nothing } from "lit";
import { guard } from "lit/directives/guard.js";
import type { CameraFraming } from "../ha-api.js";
import { isActiveState } from "../domain-icons.js";
import { uiIcon } from "../ui-icons.js";
import {
  type WatchAddCandidate,
  type WatchAddPool,
  WATCH_ADD_MANY,
  WATCH_ADD_ON_PAGE_TEXT,
  WATCH_ADD_VIEW_WORDS,
  watchAddEmptyText,
  watchAddFirstOpen,
  watchAddManyQuestion,
  watchAddResults,
  watchAddStep,
  watchLeftOutText,
} from "./add-tile-list.js";
import {
  type AddRooms,
  roomShows,
  watchAddRoomControls,
  watchAddRoomList,
  watchAddRoomName,
  watchAddRooms,
  watchAddUnavailable,
  watchPageRoom,
} from "./add-tile-rooms.js";
import { type AddMany, type AddOffer, type AddPlaceTab, type AddTileView, type AddTileViewHost, addMany, addOffer, addedHere, addedTileId, dropPeek, hideOffer, leavePeek, manyEvents, offerEvents, peekPlace, showOffer, takeOutAdded } from "./add-tile-visit.js";
import { watchCameraRows, watchHiddenCameraIds } from "./camera-live.js";
import { type AddTileHost, type TileSettingsHost, extendHost, hostDevice } from "./editor-host.js";
import { liveFoundRoles } from "./live-home.js";
import { isLiveTile } from "./live-tiles.js";
import { onePlain, slideStart } from "./look-does.js";
import { dressFor, recommended, sizeOnPage } from "./look-groups.js";
import { type WatchPageTile, tileEntityId, tileKind, tileStateText, watchPageTiles } from "./model.js";
import { detectCameraRatio } from "./special-settings.js";
import { entityChip } from "./tile-chip.js";
import { WATCH_TILE_CONTROL_ABSENT } from "./tile-control-model.js";
import { type TileLook, tileLooksFor } from "./tile-looks.js";
import { watchEntityAddFromHass, watchEntityLabel } from "./tile-new.js";

// ── a device ─────────────────────────────────────────────────────────────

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

/** The name a row shows: the label the tile will store (the friendly name,
 * else the object id made readable). */
export function rowName(c: WatchAddCandidate): string {
  return watchEntityLabel(c.entityId, c.name === c.entityId ? undefined : c.name);
}

/** The design a device is added in: the one its kind starts with. Undefined
 * where a device of the page draws no live tiles, or its kind has one way to
 * be drawn: then a new tile says itself what it starts as. */
function startLook(host: AddTileHost, entityId: string): TileLook | undefined {
  if (host.liveOff !== undefined) return undefined;
  return recommended(host.hass, entityId, onePlain(host.hass, entityId, tileLooksFor(host.hass, entityId, host.looksOff === undefined, host.subjectsOff === undefined)));
}

/** A device as something to add, in the look asked for, else the one it starts
 * with. On a page that has another device's tile of its name already the new
 * one says its room too. */
export function deviceOffer(host: AddTileHost, c: WatchAddCandidate, asked?: TileLook): AddOffer {
  const name = rowName(c);
  const look = asked ?? startLook(host, c.entityId);
  const plain = host.liveOff !== undefined || (look !== undefined && look.face === undefined);
  return {
    key: asked === undefined ? c.entityId : `${c.entityId}|${asked.key}`,
    label: asked === undefined ? name : `${name}, ${asked.name}`,
    said: `Added ${name}.`,
    ...(asked === undefined ? {} : { picked: true }),
    add: (page = host.page) => {
      const add = watchEntityAddFromHass(host.hass, c.entityId);
      const taken = watchPageTiles(page).filter((t) => tileEntityId(t) !== c.entityId).map((t) => (typeof t.customLabel === "string" ? t.customLabel : ""));
      const own = watchAddRoomName(name, taken, c.area);
      const dress = look === undefined ? undefined : dressFor(look, page);
      const slide = look?.control === "slider" && host.slidesOff === undefined ? slideStart(host.hass, c.entityId) : undefined;
      return {
        kind: "entity", ...add, ...(own === name ? {} : { friendlyName: own }),
        // Its live tile, when its kind has one, at the size that has here. The
        // plain one where a device of the page does not draw live tiles.
        ...(plain ? {} : { live: { device: hostDevice(host), found: liveFoundRoles(host.hass, c.entityId), off: { looksOff: host.looksOff, subjectsOff: host.subjectsOff }, ...(look?.face === undefined ? {} : { face: look.face.id }) } }),
        ...(look === undefined || look.face !== undefined || look.control === WATCH_TILE_CONTROL_ABSENT ? {} : { control: look.control }),
        ...(dress === undefined ? {} : { dress }),
        ...(slide === undefined ? {} : { slide }),
        ...(look === undefined ? {} : { size: sizeOnPage(page, look, hostDevice(host), tileKind(c.entityId)) }),
      };
    },
    after: (tileId) => { if (tileKind(c.entityId) === "camera") detectNewCameraRatio(host, tileId); },
  };
}

/** A camera just added gets its ratio and size from its snapshot, as
 * Detect camera ratio in its Camera card does, as an undo step of its own.
 * A snapshot that does not load leaves the tile as it was added. */
export function detectNewCameraRatio(host: AddTileHost, tileId: string): void {
  const tile = watchPageTiles(host.page).find((t) => t.id === tileId);
  // A live camera has the size and the shape of its face.
  if (tile === undefined || isLiveTile(tile)) return;
  const find = () => watchPageTiles(host.page).find((t) => t.id === tileId) ?? tile;
  const at = extendHost<AddTileHost, Pick<TileSettingsHost, "tileId" | "tile">>(host, { tileId: () => tileId, tile: find });
  void detectCameraRatio(at as unknown as TileSettingsHost, tileId);
}

// ── the devices ──────────────────────────────────────────────────────────

/** The kinds a person puts on a page, by the words over them, in their order. */
const FAMILIES: readonly { title: string; kinds: readonly string[] }[] = [
  { title: "Lights", kinds: ["light"] },
  { title: "Climate", kinds: ["climate", "water_heater", "humidifier", "fan"] },
  { title: "Shades and doors", kinds: ["cover", "valve", "lock"] },
  { title: "Music and TV", kinds: ["media_player", "remote"] },
  { title: "Cameras and safety", kinds: ["camera", "alarm_control_panel", "siren"] },
  { title: "Switches", kinds: ["switch", "input_boolean"] },
  { title: "Cleaning and garden", kinds: ["vacuum", "lawn_mower"] },
  { title: "Scenes and scripts", kinds: ["scene", "script", "automation", "button", "input_button"] },
  { title: "People and weather", kinds: ["person", "device_tracker", "weather", "calendar", "todo", "zone"] },
  { title: "Sensors", kinds: ["binary_sensor", "sensor"] },
];
const NAMED: ReadonlySet<string> = new Set(["light", "cover", "climate", "fan", "media_player", "switch", "lock", "camera", "scene", "script"]);
const MAIN: ReadonlySet<string> = new Set(["Lights", "Climate", "Shades and doors", "Music and TV", "Cameras and safety", "Switches", "Cleaning and garden", "Scenes and scripts", "People and weather"]);
const SETUP = "Setup and other";
const TITLES: readonly string[] = [...FAMILIES.map((f) => f.title), SETUP];
const ALL = "Everything";
const MAIN_WORD = "Controls";

/** The title a device stands under. A setting of a device, and a kind that is
 * no part of a page, are under the last one. */
const familyOf = (host: AddTileHost, c: WatchAddCandidate): string => {
  if (!roomShows(host.hass, c.entityId)) return SETUP;
  return FAMILIES.find((f) => f.kinds.includes(tileKind(c.entityId)))?.title ?? SETUP;
};

/** The rooms of a pool, made again only when the home changed. */
const roomLists = new WeakMap<WatchAddPool, { room: string | undefined; floors: unknown; rooms: AddRooms }>();

function roomsOf(pool: WatchAddPool, host: AddTileHost, room: string | undefined): AddRooms {
  const { floors } = host.hass;
  const held = roomLists.get(pool);
  if (held !== undefined && held.room === room && held.floors === floors) return held.rooms;
  const rooms = watchAddRooms(pool.candidates, host.hass, room);
  roomLists.set(pool, { room, floors, rooms });
  return rooms;
}

/** The devices that can be added, built again only when the home changed. */
export function addPool(host: AddTileHost, view: AddTileView): WatchAddPool {
  return view.cache.poolFor({ hass: host.hass, onPage: new Set(watchPageTiles(host.page).map(tileEntityId)), hidden: hiddenCameras(host) });
}

// ── what a search finds ──────────────────────────────────────────────────

/** How many rows a search draws at first, and how many more a press adds. */
const FOUND_ROWS = 120;
const FOUND_MORE = 96;

/** The id of a device's row, for `aria-activedescendant`. Entity ids are
 * letters, digits, `_` and one dot, all fine in an id. */
const optionId = (entityId: string): string => `at-o-${entityId}`;

const isAway = (host: AddTileHost, c: WatchAddCandidate): boolean => watchAddUnavailable((host.hass.states ?? {})[c.entityId]) !== undefined;

/** A search's rows over the devices, ranked. Made again only when the pool or
 * the search changes. */
const answers = new WeakMap<WatchAddPool, { query: string; room: string | undefined; rows: WatchAddCandidate[] }>();

function answerOf(host: AddTileHost, pool: WatchAddPool, query: string, room: string | undefined): WatchAddCandidate[] {
  const held = answers.get(pool);
  if (held !== undefined && held.query === query && held.room === room) return held.rows;
  const rows = asDrawn(host, watchAddResults(pool.candidates, query, "", room));
  answers.set(pool, { query, room, rows });
  return rows;
}

/** The answer in the order it is drawn, so Enter takes the first one seen: what
 * one controls by kind, then the rest, and what is offline last. */
function asDrawn(host: AddTileHost, rows: readonly WatchAddCandidate[]): WatchAddCandidate[] {
  const at = (c: WatchAddCandidate): number => {
    const family = familyOf(host, c);
    return (MAIN.has(family) ? 0 : 200) + (isAway(host, c) ? 400 : 0) + TITLES.indexOf(family);
  };
  return rows.map((c, i) => ({ c, i, at: at(c) })).sort((a, b) => a.at - b.at || a.i - b.i).map((one) => one.c);
}

/** What the search finds among the devices. */
export interface AddDevices {
  searching: boolean;
  /** The answer in the order it is drawn; none while nothing is searched. */
  results: readonly WatchAddCandidate[];
  /** The rows that show now, which the arrow keys go through. */
  shown: readonly WatchAddCandidate[];
  /** The one of them the keys are on, or -1. */
  at: number;
  /** The devices this visit added: a click on one takes its tile out. */
  added: ReadonlySet<string>;
}

export function addDevices(host: AddTileViewHost, view: AddTileView): AddDevices {
  const pool = addPool(host, view);
  if (view.pageRoom === undefined) view.pageRoom = watchPageRoom(host.page, host.hass) ?? null;
  const area = view.pageRoom === null ? undefined : host.hass.areas?.[view.pageRoom]?.name ?? undefined;
  const searching = view.query.trim() !== "";
  const results = searching ? answerOf(host, pool, view.query, area) : [];
  const shown = results.slice(0, view.shown || FOUND_ROWS).filter((c) => view.away || !isAway(host, c));
  return { searching, results, shown, at: shown.findIndex((c) => optionId(c.entityId) === view.highlighted), added: new Set(addedHere(host, view).map((a) => a.entityId)) };
}

/** A press on a device: added, or taken out again when this visit added it. */
function pressDevice(host: AddTileViewHost, view: AddTileView, c: WatchAddCandidate): void {
  // The page as it is now, not as drawn: a second click on a row before it was
  // drawn as added finds it there.
  const id = addedTileId(host, view, c.entityId);
  if (id !== undefined) takeOutAdded(host, view, id, c.entityId);
  else addOffer(host, view, deviceOffer(host, c));
}

// ── the search ───────────────────────────────────────────────────────────

/** Scroll the option the keys are on into view once it is drawn. */
function revealOption(root: ShadowRoot | undefined): void {
  if (root === undefined) return;
  requestAnimationFrame(() => {
    const id = root.querySelector("#at-search")?.getAttribute("aria-activedescendant");
    if (id) root.getElementById(id)?.scrollIntoView({ block: "nearest" });
  });
}

function rootOf(target: EventTarget | null): ShadowRoot | undefined {
  const root = typeof Node !== "undefined" && target instanceof Node ? target.getRootNode() : undefined;
  return typeof ShadowRoot !== "undefined" && root instanceof ShadowRoot ? root : undefined;
}

/** Bring the start of what a peek shows into view. Hands back the way to where
 * the column was, for when the one picked shows again. */
function peekStart(panel: HTMLElement): (() => void) | undefined {
  const head = (panel.getRootNode() as ParentNode).querySelector(".at-bar");
  let scroller = panel.parentElement;
  while (scroller !== null && !/auto|scroll/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement;
  if (head === null || scroller === null) return undefined;
  const at = scroller.scrollTop, under = panel.getBoundingClientRect().top - head.getBoundingClientRect().bottom - 8;
  if (under >= 0) return undefined;
  const held = scroller;
  held.scrollTop = at + under;
  // Once it is drawn, and as tall again as it was.
  return () => requestAnimationFrame(() => { held.scrollTop = at; });
}

/** What is found is read from its start, however far down the list was. */
function toStart(root: ShadowRoot): void {
  requestAnimationFrame(() => {
    const list = root.querySelector<HTMLElement>(".at-view"), head = root.querySelector(".at-bar");
    if (list === null || head === null) return;
    const under = list.getBoundingClientRect().top - head.getBoundingClientRect().bottom;
    if (under >= 0) return;
    let scroller = list.parentElement;
    while (scroller !== null && !/auto|scroll/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement;
    scroller?.scrollBy({ top: under });
  });
}

/** The search. `kinds` is the first kind the search finds besides devices, and
 * whether it comes before them. */
export function renderAddSearch(host: AddTileViewHost, view: AddTileView, devices: AddDevices, kinds: { first: boolean; press: (() => void) | undefined }): TemplateResult {
  const { searching, results, shown, at, added } = devices;
  const change = (query: string) => {
    hideOffer(host, view);
    Object.assign(view, { query, shown: 0, highlighted: undefined, note: undefined, asking: undefined });
    host.requestUpdate();
  };
  const step = (e: KeyboardEvent) => {
    const down = e.key === "ArrowDown";
    const next = shown[at < 0 ? (down ? 0 : shown.length - 1) : watchAddStep(at, down ? 1 : -1, shown.length)];
    if (next === undefined) return;
    view.highlighted = optionId(next.entityId);
    view.quiet = undefined;
    if (added.has(next.entityId)) hideOffer(host, view);
    else showOffer(host, view, deviceOffer(host, next));
    host.requestUpdate();
    revealOption(rootOf(e.target));
  };
  const enter = () => {
    const on = shown[at];
    if (on !== undefined) {
      pressDevice(host, view, on);
      return;
    }
    if (!searching) return;
    // The first one that shows, else one that is offline.
    const open = [...shown, ...results][watchAddFirstOpen([...shown, ...results], added)];
    if (kinds.press !== undefined && (kinds.first || open === undefined)) {
      kinds.press();
      return;
    }
    if (open === undefined || !addOffer(host, view, deviceOffer(host, open))) return;
    // On to the next one: several are added by typing one after the other.
    Object.assign(view, { query: "", shown: 0, highlighted: undefined, quiet: undefined });
    host.requestUpdate();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.isComposing) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      step(e);
    } else if (e.key === "Enter") {
      e.preventDefault();
      // A held Enter repeats: one press, one tile.
      if (!e.repeat) enter();
    }
  };
  return html`<div class="at-find">
    <div class="at-box">
      <span class="at-glass" aria-hidden="true">${uiIcon("search")}</span>
      <input id="at-search" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint=${searching ? "done" : "search"}
        role="combobox" aria-autocomplete="list" aria-expanded=${shown.length > 0 ? "true" : "false"} aria-controls="at-listbox"
        aria-activedescendant=${at >= 0 ? optionId(shown[at]!.entityId) : nothing} aria-label=${WATCH_ADD_VIEW_WORDS.search} aria-describedby="at-how"
        placeholder=${WATCH_ADD_VIEW_WORDS.search}
        .value=${view.query}
        @input=${(e: Event) => {
          change((e.target as HTMLInputElement).value);
          const root = rootOf(e.target);
          if (root !== undefined) toStart(root);
        }}
        @blur=${() => hideOffer(host, view)}
        @keydown=${onKey} />
      ${view.query === "" ? nothing : html`<button type="button" class="at-clear" aria-label="Clear the search" title="Clear the search"
        @mousedown=${(e: MouseEvent) => e.preventDefault()} @click=${() => change("")}>${uiIcon("close")}</button>`}
      <span id="at-how" class="at-hide">Enter adds the first match. The arrow keys go through the list, and Enter on a device adds it or takes it out again.</span>
    </div>
  </div>`;
}

// ── the places, and what is there ────────────────────────────────────────

/** A group of the tiles that are no device. */
export interface OtherGroup { key: string; title: string; count: number }

/** The body: the list of places, and what is in the one picked. */
export function renderAddPlaces(host: AddTileViewHost, view: AddTileView, groups: readonly OtherGroup[], drawGroup: (key: string) => unknown, found: { rows: readonly WatchAddCandidate[]; none: string; other: unknown }): TemplateResult {
  const pool = addPool(host, view);
  if (view.pageRoom === undefined) view.pageRoom = watchPageRoom(host.page, host.hass) ?? null;
  const rooms = roomsOf(pool, host, view.pageRoom ?? undefined);
  const list = watchAddRoomList(rooms);
  // A light in no room whose name says one belongs with that room's lights.
  const words = list.filter((r) => r.id !== "" && r.name.trim().length >= 4).map((r) => ({ id: r.id, name: r.name, word: r.name.trim().toLowerCase() })).sort((a, b) => b.word.length - a.word.length);
  const says = new Map((rooms.none?.rows ?? []).filter((c) => NAMED.has(tileKind(c.entityId))).flatMap((c) => { const r = words.find((w) => rowName(c).toLowerCase().includes(w.word)); return r === undefined ? [] : [[c.entityId, r] as const]; }));
  const rowsIn = (r: { id: string; rows: readonly WatchAddCandidate[] } | undefined): readonly WatchAddCandidate[] => (r === undefined ? [] : r.id === "" ? r.rows.filter((c) => !says.has(c.entityId)) : [...r.rows, ...(rooms.none?.rows ?? []).filter((c) => says.get(c.entityId)?.id === r.id)]);
  const areaOf = (c: WatchAddCandidate): string => c.area ?? says.get(c.entityId)?.name ?? "";
  const tiles = watchPageTiles(host.page);
  const onPage = new Set(tiles.map(tileEntityId));
  const states = host.hass.states ?? {};
  const kinds = FAMILIES.map((f) => ({ id: f.title, name: f.title, rows: pool.candidates.filter((c) => familyOf(host, c) === f.title) })).filter((k) => k.rows.length > 0);
  // A page of one kind of thing starts at that kind, any other at a room.
  if (view.tab === undefined) {
    const own = kinds.find((k) => tiles.length >= 3 && tiles.filter((t) => k.rows.some((c) => c.entityId === tileEntityId(t))).length >= tiles.length * 0.6);
    view.tab = view.pageRoom === null && own !== undefined ? "kinds" : "rooms";
    view.place = view.tab === "kinds" ? own!.id : list[0]?.id;
  }
  const searching = view.query.trim() !== "";
  if (searching && view.peek !== undefined) dropPeek(view);
  const peeking = view.peek !== undefined;
  // What the right side shows: the place under the pointer, from its start, or
  // the one picked as it was left.
  const at = peeking ? { place: view.peek, chip: undefined, shown: 0 } : { place: view.place, chip: view.chip, shown: view.shown };
  const go = (tab: AddPlaceTab, place: string | undefined, inside: boolean) => {
    hideOffer(host, view);
    dropPeek(view);
    Object.assign(view, { tab, place, inside, chip: undefined, links: undefined, mapAsk: undefined, shown: 0, query: "", highlighted: undefined, asking: undefined });
    host.requestUpdate();
  };
  const toTop = (e: Event) => (e.currentTarget as HTMLElement).closest(".adp")?.querySelector(".adp-main")?.scrollTo({ top: 0 });
  const first: Readonly<Record<AddPlaceTab, string | undefined>> = { rooms: list[0]?.id, kinds: kinds[0]?.id, other: groups[0]?.key };
  const tab = (id: AddPlaceTab, word: string) => html`<button type="button" role="tab" class=${view.tab === id ? "on" : ""} aria-selected=${view.tab === id ? "true" : "false"} @click=${() => go(id, first[id], false)}>${word}</button>`;
  const line = (id: string, name: string, count: number) => {
    const on = !searching && view.place === id;
    const rest = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.buttons !== 0 || searching) return;
      const panel = (e.currentTarget as HTMLElement).closest(".adp")?.querySelector<HTMLElement>(".adp-main");
      // On a narrow screen the list stands alone.
      if (panel != null && panel.getClientRects().length > 0) peekPlace(host, view, id, () => peekStart(panel));
    };
    return html`<button type="button" class="tp-row ${on ? "on" : ""} ${view.peek === id ? "peek" : ""}" data-place=${id} aria-current=${on ? "true" : nothing} @pointermove=${rest} @click=${(e: Event) => { toTop(e); go(view.tab!, id, true); }}><span class="tp-n">${name}</span><span class="tp-v">${count === 0 ? "" : count}</span></button>`;
  };
  // Beside a room stands how many things one can control there, not its sensors.
  const controls = (r: { id: string; rows: readonly WatchAddCandidate[] }) => rowsIn(r).filter((c) => MAIN.has(familyOf(host, c))).length;
  const side = view.tab === "rooms" ? html`
      ${rooms.page === undefined ? nothing : html`<h4 class="tp-g">This page's room</h4>${line(rooms.page.id, rooms.page.name, controls(rooms.page))}`}
      ${rooms.floors.map((f) => html`${f.name === undefined ? nothing : html`<h4 class="tp-g">${f.name}</h4>`}${f.rooms.map((r) => line(r.id, r.name, controls(r)))}`)}
      ${rooms.none === undefined ? nothing : html`<h4 class="tp-g">Everywhere else</h4>${line("", rooms.none.name, controls(rooms.none))}`}`
    : view.tab === "kinds" ? kinds.map((k) => line(k.id, k.name, k.rows.length))
    : groups.map((g) => line(g.key, g.title, g.count));
  const place = view.tab === "rooms" ? list.find((r) => r.id === at.place)?.name : view.tab === "kinds" ? at.place : groups.find((g) => g.key === at.place)?.title;

  const deviceCard = (c: WatchAddCandidate, withRoom: boolean, twins: ReadonlySet<string>): TemplateResult => {
    const name = rowName(c);
    const there = addedTileId(host, view, c.entityId) !== undefined;
    const gone = isAway(host, c);
    const on = offerEvents(host, view, () => deviceOffer(host, c), () => addedTileId(host, view, c.entityId) !== undefined, () => pressDevice(host, view, c));
    // A click adds it in its best design, and one more takes it out again. The
    // second click of a double click is no change of mind.
    const press = (e: MouseEvent) => {
      if (host.dragged?.() === true || e.detail > 1) return;
      pressDevice(host, view, c);
    };
    const state = String(states[c.entityId]?.state ?? "");
    const value = ["sensor", "weather", "person", "device_tracker"].includes(tileKind(c.entityId)) && !gone ? tileStateText({ entityId: c.entityId } as WatchPageTile, states)?.replace(/^-?\d+\.\d{2,}/, (n) => String(Math.round(Number(n) * 10) / 10)) : undefined;
    // Two of one name are told apart by their id.
    const twin = twins.has(name.toLowerCase());
    const said = [value, withRoom ? c.area : undefined, twin ? c.entityId.split(".")[1] : undefined, !there && onPage.has(c.entityId) ? WATCH_ADD_ON_PAGE_TEXT : undefined].filter(Boolean).join(" · ");
    return html`<button type="button" id=${optionId(c.entityId)} class="adp-row ${view.highlighted === optionId(c.entityId) ? "hl" : ""} ${there ? "added" : ""} ${gone ? "gone" : ""} ${isActiveState(state) ? "live" : ""}" title=${`${name}${c.area ? `, ${c.area}` : ""} (${c.entityId})`} data-e=${c.entityId}
      role=${searching ? "option" : nothing} aria-selected=${searching ? (there ? "true" : "false") : nothing} aria-pressed=${searching ? nothing : there ? "true" : "false"}
      @pointerdown=${on.down} @pointermove=${on.move} @pointerleave=${on.leave} @click=${press}>
      ${entityChip(host.icons, host.hass.states, c.entityId, host.page)}
      <span class="adp-t"><span class="adp-n">${name}</span>${said === "" ? nothing : html`<span class="adp-s">${said}</span>`}</span>
      <span class="at-plus" aria-hidden="true" title=${there ? WATCH_ADD_VIEW_WORDS.takeOut : WATCH_ADD_VIEW_WORDS.addFirst}>${uiIcon(there ? "check" : "plus")}</span>
    </button>`;
  };
  /** Titled lists that fill the width in columns. What does not answer now
   * waits under one line at the end. */
  const columns = (parts0: readonly { title?: string | undefined; rows: readonly WatchAddCandidate[] }[], withRoom = false): unknown => {
    const parts = parts0.filter((p) => p.rows.length > 0);
    if (parts.length === 0) return nothing;
    const all = parts.flatMap((p) => p.rows);
    const names = (searching ? found.rows : all).map((c) => rowName(c).toLowerCase());
    const twins = new Set(names.filter((n, k) => names.indexOf(n) !== k));
    const off = all.filter((c) => isAway(host, c));
    const draw = (title: string | undefined, rows: readonly WatchAddCandidate[]) => (rows.length === 0 ? nothing
      : html`<section class="adp-g ${rows.length > 9 ? "long" : ""}">${title === undefined ? nothing : html`<h4 class="adp-sec">${title}</h4>`}${
        // Drawn again only when what they show changed: a new `hass` comes several times a second.
        guard([host.document, host.icons, view.highlighted, withRoom, searching, ...rows, ...rows.map((c) => states[c.entityId])], () => rows.map((c) => deviceCard(c, withRoom, twins)))}</section>`);
    const here = parts.map((p) => draw(p.title, p.rows.filter((c) => !isAway(host, c))));
    return html`${off.length === all.length ? nothing : html`<div class="adp-cols">${here}</div>`}
      ${off.length === 0 ? nothing : html`<button type="button" class="adp-more adp-away" aria-expanded=${view.away ? "true" : "false"} @click=${() => { view.away = !view.away; host.requestUpdate(); }}>${view.away ? "Hide" : "Show"} ${off.length} that ${off.length === 1 ? "is" : "are"} offline now</button>
        ${view.away ? html`<div class="adp-cols">${draw(undefined, off)}</div>` : nothing}`}`;
  };

  const addAllOf = (where: { id: string; name: string }, rows: readonly WatchAddCandidate[]) => {
    if (rows.length < 2) return nothing;
    const many: AddMany = { key: `all:${where.id}`, label: `${rows.length} tiles`, offers: rows.map((c) => deviceOffer(host, c)) };
    const asking = view.asking === many.key;
    const press = () => {
      if (!asking && rows.length > WATCH_ADD_MANY) { view.asking = many.key; host.requestUpdate(); } else addMany(host, view, many);
    };
    const on = manyEvents(host, view, () => many, press);
    return html`${asking ? html`<span class="adp-ask">${watchAddManyQuestion(rows.length)}</span><button type="button" class="adp-all" @click=${() => { view.asking = undefined; host.requestUpdate(); }}>Cancel</button>` : nothing}
      <button type="button" class="adp-all" title="Every one that is not on the page yet" @pointermove=${on.move} @pointerleave=${on.leave} @click=${on.click}>${asking ? "Add" : `Add ${rows.length} devices`}</button>`;
  };

  const leftOut = watchLeftOutText(pool.leftOut, hostDevice(host));
  let main: unknown;
  if (searching) {
    const most = view.shown || FOUND_ROWS;
    const some = found.rows.slice(0, most).filter((c) => !isAway(host, c));
    const away = found.rows.slice(0, most).filter((c) => isAway(host, c));
    const part = (main: boolean) => columns(TITLES.filter((title) => MAIN.has(title) === main).map((title) => ({ title, rows: some.filter((c) => familyOf(host, c) === title) })), true);
    // Devices one controls, then the tiles that are no device, then sensors.
    const special = found.other === nothing ? nothing : html`<div class="adp-found">${found.other}</div>`;
    main = html`${found.none === "" ? nothing : html`<div class="at-empty">${found.none}</div>`}${part(true)}${special}${part(false)}${columns([{ rows: away }], true)}
      ${found.rows.length <= most ? nothing : html`<button type="button" class="adp-more" @click=${() => { view.shown = most + FOUND_MORE; host.requestUpdate(); }}>Show more (${found.rows.length - most} left)</button>`}`;
  } else if (view.tab === "other") main = html`<div class="adp-h"><h3>${place}</h3></div><div class="at-other adp-other">${drawGroup(at.place ?? "")}</div>`;
  else if (view.tab === "kinds") {
    const k = kinds.find((x) => x.id === at.place);
    const rows = [...(k?.rows ?? [])].sort((x, y) => Number(areaOf(x) === "") - Number(areaOf(y) === "") || areaOf(x).localeCompare(areaOf(y)));
    // Hundreds of sensors: the rooms first, one opens at a time.
    const closed = rows.length > 120;
    const most = closed ? rows.length : at.shown || 180;
    const by = new Map<string, WatchAddCandidate[]>();
    for (const c of rows.slice(0, most)) by.set(areaOf(c), [...(by.get(areaOf(c)) ?? []), c]);
    const order = [...by].sort(([a], [b]) => Number(a === "") - Number(b === "") || a.localeCompare(b));
    main = html`<div class="adp-h"><h3>${k?.name}</h3><span>${rows.length}</span></div>
      ${closed ? html`<div class="adp-rooms">${order.map(([area, some]) => { const on = at.chip === `r:${area}`; return html`<button type="button" class="adp-room ${on ? "on" : ""}" aria-expanded=${on ? "true" : "false"} @click=${() => { view.chip = on ? undefined : `r:${area}`; host.requestUpdate(); }}><span>${area === "" ? "In no room" : area}</span><i>${some.length}</i>${uiIcon("right")}</button>${on ? html`<div class="adp-in">${columns([{ rows: some }])}</div>` : nothing}`; })}</div>` : columns(order.map(([area, some]) => ({ title: area === "" ? "In no room" : area, rows: some })))}
      ${rows.length <= most ? nothing : html`<button type="button" class="adp-more" @click=${() => { view.shown = most + 120; host.requestUpdate(); }}>Show more (${rows.length - most} left)</button>`}`;
  } else if (list.length === 0) main = html`<div class="at-empty">${watchAddEmptyText("", "", pool.candidates.length, hostDevice(host))}</div>`;
  else {
    const room = list.find((r) => r.id === at.place) ?? list[0];
    const rows = rowsIn(room);
    const fams = TITLES.map((title) => ({ title, rows: rows.filter((c) => familyOf(host, c) === title) })).filter((f) => f.rows.length > 0);
    const main1 = fams.filter((f) => MAIN.has(f.title));
    const chips = fams.length < 2 ? [] : [...(main1.length > 0 ? [MAIN_WORD] : []), ...fams.map((f) => f.title).filter((one) => one !== SETUP || at.chip === SETUP), ...(main1.length === 0 || at.chip === ALL ? [ALL] : [])];
    const chip = at.chip ?? (main1.length > 0 ? MAIN_WORD : ALL);
    const shown = chip === MAIN_WORD ? main1 : chip === ALL ? fams : fams.filter((f) => f.title === chip);
    const count = (one: string) => (one === MAIN_WORD ? main1.reduce((n, f) => n + f.rows.length, 0) : one === ALL ? rows.length : fams.find((f) => f.title === one)?.rows.length ?? 0);
    const left = chip === MAIN_WORD ? rows.length - count(MAIN_WORD) : 0;
    // A home without rooms has everything in one list.
    const most = at.shown || 180;
    const all = shown.reduce((n, f) => n + f.rows.length, 0);
    let free = most;
    const cut = shown.map((f) => { const some = f.rows.slice(0, Math.max(0, free)); free -= f.rows.length; return { title: shown.length > 1 ? f.title : undefined, rows: some }; });
    main = html`<div class="adp-h"><h3>${room?.name}</h3><span class="adp-r">${room === undefined || room.id === "" ? nothing : addAllOf(room, watchAddRoomControls({ ...room, rows } as never, host.hass, onPage))}</span></div>
      ${chips.length === 0 ? nothing : html`<div class="adp-chips" role="group" aria-label="Kinds">${chips.map((one) => html`<button type="button" class=${one === chip ? "on" : ""} aria-pressed=${one === chip ? "true" : "false"}
        @click=${() => { view.chip = one; host.requestUpdate(); }}>${one}<i>${count(one)}</i></button>`)}</div>`}
      ${columns(cut)}
      ${all <= most ? nothing : html`<button type="button" class="adp-more" @click=${() => { view.shown = most + 120; host.requestUpdate(); }}>Show more (${all - most} left)</button>`}
      ${left <= 0 ? nothing : html`<button type="button" class="adp-more" @click=${() => { view.chip = ALL; host.requestUpdate(); }}>Show sensors and everything else (${left})</button>`}`;
  }
  const inPlace = searching || view.inside;
  const out = searching ? nothing : html`<button type="button" class="adp-back adp-out" @click=${() => { view.inside = false; host.requestUpdate(); }}>${uiIcon("left")}<span>${view.tab === "rooms" ? "All rooms" : view.tab === "kinds" ? "All kinds" : "Special tiles"}</span></button>`;
  return html`<div class="adp" data-at=${inPlace ? "in" : "list"}>
    <aside class="adp-side">
      <div class="adp-tabs" role="tablist" aria-label="Where to look">${tab("rooms", "Rooms")}${tab("kinds", "Kinds")}${tab("other", "Special tiles")}</div>
      <nav class="adp-list" aria-label="Places" @pointerleave=${() => leavePeek(host, view)}>${side}</nav>
      ${leftOut === undefined || view.tab === "other" ? nothing : html`<p class="adp-left">${leftOut}</p>`}
    </aside>
    <section class="adp-main" id=${searching ? "at-listbox" : nothing} role=${searching ? "listbox" : nothing} aria-multiselectable=${searching ? "true" : nothing} aria-label=${searching ? WATCH_ADD_VIEW_WORDS.devices : nothing}>${out}${main}</section>
  </div>`;
}

export const addPlacesStyles = css`
  .adp { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; min-width: 0; container: adp / inline-size; }
  .insp-body.at-view:has(> .adp) { display: block; padding-top: 12px; }
  .adp-side, .adp-main { min-width: 0; border: 1px solid var(--edge); border-radius: 18px; background: var(--sheet); }
  .adp-side { padding: 10px; }
  .adp-main { padding: 16px 18px 20px; }
  .adp-tabs { display: flex; gap: 2px; padding: 3px; border-radius: 12px; background: color-mix(in srgb, var(--wa-ink) 7%, transparent); }
  .adp-tabs button { flex: 1 1 auto; height: 32px; margin: 0; padding: 0 8px; border: 0; border-radius: 9px; background: none; color: var(--wa-muted); font: 560 13px var(--wa-font); cursor: pointer; white-space: nowrap; }
  .adp-tabs button:hover { color: var(--wa-ink); }
  .adp-tabs button.on { background: light-dark(#d2eee7, #28443f); color: light-dark(#14594a, #b7f6e4); }
  .adp-list { display: flex; flex-direction: column; gap: 1px; margin-top: 8px; }
  .adp-list button.tp-row.peek { background: var(--wa-hover); }
  .adp-list h4.tp-g:first-child { margin-top: 2px; }
  .adp-h { display: flex; align-items: center; gap: 12px; min-height: 34px; margin-bottom: 10px; }
  .adp-h h3 { margin: 0; text-transform: none; font: 620 19px/1.2 var(--wa-font); letter-spacing: -.015em; color: var(--wa-ink); }
  .adp-h > span:not(.adp-r):last-child { color: var(--wa-muted); font-size: 14px; }
  .adp-h p { margin: 3px 0 0; font-size: 12.5px; color: var(--wa-muted); }
  .adp-h p code { margin-left: 8px; font-size: 11.5px; opacity: .8; }
  .adp-r { display: flex; align-items: center; gap: 8px; margin-left: auto; font-size: 13px; }
  button.adp-all { height: 30px; margin: 0; padding: 0 12px; border: 1px solid var(--edge); border-radius: 9px; background: none; color: var(--mint); font: 560 13px var(--wa-font); cursor: pointer; white-space: nowrap; }
  button.adp-all:hover { background: var(--wa-hover); }
  .adp-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
  .adp-chips button { display: inline-flex; align-items: center; gap: 6px; height: 30px; margin: 0; padding: 0 11px; border: 1px solid var(--edge); border-radius: 999px; background: none; color: var(--wa-ink); font: 520 13px var(--wa-font); cursor: pointer; }
  .adp-chips button:hover { background: var(--wa-hover); }
  .adp-chips button.on { background: light-dark(#d2eee7, #28443f); border-color: transparent; color: light-dark(#14594a, #b7f6e4); }
  .adp-chips i { font-style: normal; font-size: 12px; opacity: .6; }
  .adp-left { margin: 12px 8px 4px; font-size: 12px; line-height: 1.4; color: var(--wa-muted); }
  h4.adp-sec { margin: 18px 0 8px; font: 600 13px/1.3 var(--wa-font); color: var(--wa-muted); }
  .adp-chips + h4.adp-sec, .adp-h + h4.adp-sec { margin-top: 0; }
  .adp-rooms { display: flex; flex-direction: column; }
  button.adp-room { display: flex; align-items: center; gap: 10px; min-height: 42px; margin: 0; padding: 0 6px; border: 0; border-top: 1px solid var(--wa-line); background: none; color: var(--wa-ink); font: 560 14px var(--wa-font); text-align: left; cursor: pointer; }
  button.adp-room:hover { background: var(--wa-hover); }
  .adp-room i { margin-left: auto; font-style: normal; font-weight: 450; font-size: 13px; color: var(--wa-muted); }
  .adp-room svg.ui-icon { width: 12px; height: 12px; opacity: .55; transition: rotate .15s; }
  .adp-room.on svg.ui-icon { rotate: 90deg; }
  .adp-in { padding: 4px 0 6px; }
  .adp-found { margin-bottom: 14px; }
  .adp-cols { columns: 216px; column-gap: 12px; }
  .adp-g { break-inside: avoid; padding-bottom: 14px; }
  .adp-g.long { break-inside: auto; }
  .adp-g h4.adp-sec { margin: 0 0 4px 6px; break-after: avoid; }
  button.adp-row { display: grid; grid-template-columns: 28px minmax(0, 1fr) auto; align-items: center; gap: 10px; width: 100%; min-height: 38px; margin: 0; padding: 4px 4px 4px 6px; border: 0; border-radius: 10px; background: none; color: var(--wa-ink); text-align: left; font: 520 13.5px/1.25 var(--wa-font); cursor: pointer; break-inside: avoid; touch-action: manipulation; }
  button.adp-row:hover { background: var(--wa-hover); }
  button.adp-row.hl { background: var(--wa-hover); box-shadow: inset 0 0 0 1.5px var(--wa-sel-ring, var(--mint)); }
  button.adp-row:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .adp-row .at-chip { width: 28px; height: 28px; background: color-mix(in srgb, var(--k, #8E8E93) 90%, #17191d); }
  .adp-t { display: flex; flex-direction: column; min-width: 0; }
  .adp-n { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; }
  .adp-s { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11.5px; font-weight: 450; color: var(--wa-muted); }
  .adp-row .at-plus { position: static; display: grid; place-items: center; width: 28px; height: 28px; border: 0; border-radius: 9px; background: none; color: var(--wa-muted); box-shadow: none; }
  .adp-row:hover .at-plus { background: color-mix(in srgb, var(--wa-ink) 9%, transparent); color: var(--wa-ink); }
  .adp-row .at-plus:hover { background: var(--at-go); color: var(--at-on-go); }
  .adp-row .at-plus > svg.ui-icon { width: 14px; height: 14px; }
  .adp-row.added .at-plus { width: 22px; height: 22px; margin: 0 3px; border-radius: 50%; background: var(--at-go); color: var(--at-on-go); }
  .adp-row.added .at-plus > svg.ui-icon { width: 11px; height: 11px; }
  .adp-row.gone { color: var(--wa-muted); }
  .adp-row.gone .at-chip { opacity: .6; }
  button.adp-more { display: block; margin: 16px 0 0; padding: 8px 12px; border: 1px solid var(--edge); border-radius: 10px; background: none; color: var(--mint); font: 560 13.5px var(--wa-font); cursor: pointer; }
  button.adp-more:hover { background: var(--wa-hover); }
  button.adp-back { display: inline-flex; align-items: center; gap: 6px; margin: -4px 0 8px -6px; padding: 6px 10px 6px 6px; border: 0; border-radius: 9px; background: none; color: var(--mint); font: 560 14px var(--wa-font); cursor: pointer; }
  button.adp-back svg.ui-icon { width: 14px; height: 14px; }
  .adp-other .at-group > .at-sub { display: none; }
  .adp-other .at-group { --at-cols: 3; }
  @container insp (max-width: 639.9px) {
    .adp[data-at="list"] > .adp-main, .adp[data-at="in"] > .adp-side { display: none; }
    .adp-main { padding: 14px 12px 16px; }
    .adp-list button.tp-row { min-height: 42px; }
    .adp-list button.tp-row.on { background: none; color: inherit; }
    button.adp-row { min-height: 46px; }
    .adp-other .at-group { --at-cols: 2; }
  }
  @container insp (min-width: 640px) {
    button.adp-out { display: none; }
    .adp { grid-template-columns: 236px minmax(0, 1fr); align-items: start; }
    .adp-side { position: sticky; top: calc(var(--at-head-h, 112px) + 8px); max-height: calc(100vh - 330px); overflow: auto; scrollbar-width: thin; }
  }
`;
