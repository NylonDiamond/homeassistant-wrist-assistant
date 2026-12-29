// Add a tile's devices: the home's rooms on their floors, the page's own room
// first, and the answer to a search. Each device is a row with the tile's
// symbol in its color, its name, and a plus, or a check once this visit has
// added it. A click on the row opens every look the device has under it, each a
// picture with the device itself (`tile-look-cards.ts`); a click on one adds it.
// The plus adds the first look at once, and the check takes that tile out again.
// A device may be on a page more than once: one that is there from before says
// so, and its plus adds another.
//
// The search is a combobox over all of it. Enter adds the first match and
// clears the search for the next one; with the arrow keys on a row, Enter opens
// its looks, and on a look adds it or takes it out. While nothing is searched the arrows go by the
// columns the rows stand in, up to the page's room and down to the last.

import { type TemplateResult, html, nothing } from "lit";
import { guard } from "lit/directives/guard.js";
import type { CameraFraming } from "../ha-api.js";
import { uiIcon } from "../ui-icons.js";
import {
  type WatchAddCandidate,
  type WatchAddPool,
  WATCH_ADD_ADDED_TEXT,
  WATCH_ADD_MANY,
  WATCH_ADD_ON_PAGE_TEXT,
  WATCH_ADD_ROWS,
  WATCH_ADD_VIEW_WORDS,
  watchAddEmptyText,
  watchAddManyQuestion,
  watchAddFirstOpen,
  watchAddMoreText,
  watchAddResults,
  watchAddRowCount,
  watchAddStepTo,
  watchLeftOutText,
} from "./add-tile-list.js";
import {
  type AddRoom,
  type AddRooms,
  WATCH_ADD_ROOM_MORE,
  WATCH_ADD_ROOM_ROWS,
  watchAddRoomControls,
  watchAddRoomCount,
  watchAddRoomList,
  watchAddRoomName,
  watchAddRooms,
  watchAddUnavailable,
  watchPageRoom,
} from "./add-tile-rooms.js";
import { type AddMany, type AddOffer, type AddTileView, type AddTileViewHost, addMany, addOffer, addedHere, addedTileId, hideOffer, manyEvents, offerEvents, showMany, showOffer, takeOutAdded } from "./add-tile-visit.js";
import { watchCameraRows, watchHiddenCameraIds } from "./camera-live.js";
import { type AddTileHost, type TileSettingsHost, extendHost, hostDevice } from "./editor-host.js";
import { type WatchPageTile, tileEntityId, tileKind, tileKindLabel, watchPageTiles } from "./model.js";
import { liveEntityOf, liveFoundRoles } from "./live-home.js";
import { isLiveTile, liveFaceOff, liveFirstFace } from "./live-tiles.js";
import { detectCameraRatio } from "./special-settings.js";
import { watchAddDeviceSample } from "./add-tile-samples.js";
import { entityChip } from "./tile-chip.js";
import { WATCH_TILE_CONTROL_ABSENT, watchTileControlOffers } from "./tile-control-model.js";
import { type LooksButton, lookStepTo, looksButtons, renderLookCards } from "./tile-look-cards.js";
import { TILE_LOOKS_CLOSED, type TileLook, type TileLooks, tileLookFirst, tileLookKey, tileLooksFor, tileLooksNote, tileLooksShown } from "./tile-looks.js";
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

/** A device as something to add, in the look picked, else its first one. On a
 * page that has another device's tile of its name already the new one says its
 * room too. */
export function deviceOffer(host: AddTileHost, c: WatchAddCandidate, look?: TileLook): AddOffer {
  const name = rowName(c);
  const plain = host.liveOff !== undefined || (look === undefined ? startsTooNew(host, c.entityId) : look.face === undefined);
  return {
    key: look === undefined ? c.entityId : `${c.entityId}|${look.key}`,
    label: look === undefined ? name : `${name}, ${look.name}`,
    said: `Added ${name}.`,
    ...(look === undefined ? {} : { picked: true }),
    add: (page = host.page) => {
      const add = watchEntityAddFromHass(host.hass, c.entityId);
      const taken = watchPageTiles(page).filter((t) => tileEntityId(t) !== c.entityId).map((t) => (typeof t.customLabel === "string" ? t.customLabel : ""));
      const own = watchAddRoomName(name, taken, c.area);
      return {
        kind: "entity", ...add, ...(own === name ? {} : { friendlyName: own }),
        // Its live tile, when its kind has one, at the size that has here. The
        // plain one where a device of the page does not draw live tiles.
        ...(plain ? {} : { live: { device: hostDevice(host), found: liveFoundRoles(host.hass, c.entityId), off: { looksOff: host.looksOff, subjectsOff: host.subjectsOff }, ...(look?.face === undefined ? {} : { face: look.face.id }) } }),
        ...(look === undefined || look.face !== undefined || look.control === WATCH_TILE_CONTROL_ABSENT ? {} : { control: look.control }),
      };
    },
    after: (tileId) => { if (tileKind(c.entityId) === "camera") detectNewCameraRatio(host, tileId); },
  };
}

/** Whether the device's first live tile is one that a device of the page does
 * not draw yet (a siren's): it starts as a button there. */
function startsTooNew(host: AddTileHost, entityId: string): boolean {
  if (host.looksOff === undefined && host.subjectsOff === undefined) return false;
  const first = liveFirstFace(liveEntityOf(host.hass, entityId), liveFoundRoles(host.hass, entityId));
  return first !== undefined && liveFaceOff({ looksOff: host.looksOff, subjectsOff: host.subjectsOff }, first) !== undefined;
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

// ── the list ─────────────────────────────────────────────────────────────

/** One thing the keys can be on: a device, a room's Show more, a button among a
 * device's looks (`of`), or an Add all with what it would add. */
type Option =
  | { id: string; c: WatchAddCandidate; look?: TileLook }
  | { id: string; more: () => void; all: AddMany }
  | { id: string; more: () => void; of?: string };

/** The id of an entity's row, for `aria-activedescendant`. Entity ids are
 * letters, digits, `_` and one dot, all fine in an id. */
const optionId = (entityId: string): string => `at-o-${entityId}`;
/** The id of one of its looks: `plain:button` has a colon, fine in an id. */
const lookId = (entityId: string, look: TileLook): string => `at-l-${entityId}-${look.key}`;

/** The looks a device's row opens. None where a click adds at once: a device
 * with one look, and one whose page is on a device that draws no live tiles. */
function looksOf(host: AddTileHost, entityId: string): TileLooks {
  const looks = host.liveOff === undefined ? tileLooksFor(host.hass, entityId, host.looksOff === undefined, host.subjectsOff === undefined) : { live: [], plain: [] };
  return looks.live.length + looks.plain.length < 2 ? { live: [], plain: [] } : looks;
}

const allLooks = (looks: TileLooks): TileLook[] => [...looks.live, ...looks.plain];

/** The start of the ids of the buttons among a device's looks. */
const buttonIds = (entityId: string): string => `at-b-${entityId}-`;

/** Open all the looks, or those of one kind, or shut them to the first few. */
function openLooks(host: AddTileViewHost, view: AddTileView, one: LooksButton): void {
  hideOffer(host, view);
  // The keys stay on what they pressed, or go to what stands in its place.
  if (view.highlighted === one.id && one.to.feel === undefined) {
    const start = one.id.slice(0, one.id.lastIndexOf("-") + 1).replace(/feel-$/, "");
    view.highlighted = one.to.all ? `${start}feel-all` : `${start}all`;
  }
  view.looks = one.to;
  host.requestUpdate();
}

/** Back to the first few looks of the device that is open. The keys stay on
 * what is still there, else go to the button that opens all. */
export function fewerLooks(host: AddTileViewHost, view: AddTileView): void {
  const id = view.open, at = view.highlighted;
  if (id === undefined) return;
  view.looks = TILE_LOOKS_CLOSED;
  const looks = looksOf(host, id), shown = allLooks(tileLooksShown(looks, view.looks, addedLook(host, view, id, looks)));
  const among = (some: readonly TileLook[]) => some.some((look) => lookId(id, look) === at);
  if (at !== undefined && (at.startsWith(buttonIds(id)) || (among(allLooks(looks)) && !among(shown)))) view.highlighted = `${buttonIds(id)}all`;
  host.requestUpdate();
}

/** The look of the device's tile this visit added last. */
function addedLook(host: AddTileHost, view: AddTileView, entityId: string, looks: TileLooks): string | undefined {
  return allLooks(looks).find((look) => addedLookId(host, view, entityId, look) !== undefined)?.key;
}

/** The tile this visit added for the device in this look. */
function addedLookId(host: AddTileHost, view: AddTileView, entityId: string, look: TileLook): string | undefined {
  const tiles = new Map(watchPageTiles(host.page).map((t) => [t.id, t]));
  const entity = liveEntityOf(host.hass, entityId);
  return addedHere(host, view).filter((a) => a.entityId === entityId && tileLookKey(tiles.get(a.id)!, entity) === look.key).pop()?.id;
}

/** The devices as the view shows them now. */
export interface AddDevices {
  searching: boolean;
  /** The search's answer, best first; none while nothing is searched. */
  results: readonly WatchAddCandidate[];
  pool: WatchAddPool;
  options: readonly Option[];
  /** The option the arrow keys are on, or -1. */
  at: number;
  /** The devices this visit added: a click on one takes its tile out. */
  added: ReadonlySet<string>;
  body: TemplateResult;
}

/** A search's rows over the devices, ranked. Made again only when the pool or the search changes. */
const answers = new WeakMap<WatchAddPool, { query: string; kind: string; room: string | undefined; rows: WatchAddCandidate[] }>();

function answerOf(pool: WatchAddPool, query: string, kind: string, room: string | undefined): WatchAddCandidate[] {
  const held = answers.get(pool);
  if (held !== undefined && held.query === query && held.kind === kind && held.room === room) return held.rows;
  const rows = watchAddResults(pool.candidates, query, kind, room);
  answers.set(pool, { query, kind, room, rows });
  return rows;
}

/** The rooms of a pool, made again only when the home or the filter changed. */
const roomLists = new WeakMap<WatchAddPool, { kind: string; room: string | undefined; floors: unknown; rooms: AddRooms; under: Map<string, string> }>();

function roomsOf(pool: WatchAddPool, host: AddTileHost, kind: string, room: string | undefined): { rooms: AddRooms; under: Map<string, string> } {
  const { floors } = host.hass;
  const held = roomLists.get(pool);
  if (held !== undefined && held.kind === kind && held.room === room && held.floors === floors) return held;
  const rooms = watchAddRooms(kind === "" ? pool.candidates : pool.candidates.filter((c) => c.kind === kind), host.hass, room);
  const made = { kind, room, floors, rooms, under: new Map(watchAddRoomList(rooms).flatMap((r) => [...toldApart(r.rows)])) };
  roomLists.set(pool, made);
  return made;
}

/** What tells a room's devices of one name apart: the kind, or the id where the
 * kind is the same too. */
function toldApart(rows: readonly WatchAddCandidate[]): Map<string, string> {
  const byName = new Map<string, WatchAddCandidate[]>();
  for (const c of rows) {
    const name = rowName(c).toLowerCase();
    byName.set(name, [...(byName.get(name) ?? []), c]);
  }
  const out = new Map<string, string>();
  for (const same of byName.values()) {
    if (same.length < 2) continue;
    const kindOf = (c: WatchAddCandidate) => tileKindLabel(tileKind(c.entityId));
    const kinds = new Set(same.map(kindOf));
    for (const c of same) out.set(c.entityId, kinds.size === same.length ? kindOf(c) : c.entityId);
  }
  return out;
}

/** The devices that can be added, built again only when the home changed. */
export function addPool(host: AddTileHost, view: AddTileView): WatchAddPool {
  return view.cache.poolFor({ hass: host.hass, onPage: new Set(watchPageTiles(host.page).map(tileEntityId)), hidden: hiddenCameras(host) });
}

/** The devices, drawn. `hint` is what an empty list says in place of its own
 * words, `""` for nothing. */
export function addDevices(host: AddTileViewHost, view: AddTileView, hint: (searching: boolean) => string | undefined): AddDevices {
  const tiles = watchPageTiles(host.page);
  const onPage = new Set(tiles.map(tileEntityId));
  const added = new Set(addedHere(host, view).map((a) => a.entityId));
  const pool = addPool(host, view);
  view.pageRoom ??= watchPageRoom(host.page, host.hass) ?? null;
  const roomId = view.pageRoom ?? undefined;
  const area = roomId === undefined ? undefined : host.hass.areas?.[roomId]?.name ?? undefined;
  const searching = view.query.trim() !== "";
  const states = host.hass.states ?? {};
  const options: Option[] = [];

  const row = (c: WatchAddCandidate, under: string | undefined): TemplateResult => {
    const id = optionId(c.entityId);
    const there = added.has(c.entityId);
    const before = !there && onPage.has(c.entityId) ? WATCH_ADD_ON_PAGE_TEXT : undefined;
    const hl = view.highlighted === id;
    const name = rowName(c);
    const gone = watchAddUnavailable(states[c.entityId]);
    const open = view.open === c.entityId;
    const picks = host.liveOff === undefined && watchTileControlOffers({ entityId: c.entityId } as WatchPageTile, states).length > 1;
    const label = [name, c.product, tileKindLabel(tileKind(c.entityId)), searching ? c.area : undefined, gone, there ? WATCH_ADD_ADDED_TEXT : before, open ? WATCH_ADD_VIEW_WORDS.looksOpen : picks ? WATCH_ADD_VIEW_WORDS.pickLook : undefined].filter(Boolean).join(", ");
    const on = offerEvents(host, view, () => deviceOffer(host, c), () => addedTileId(host, view, c.entityId) !== undefined, () => pressDevice(host, view, c));
    // The plus adds the first look at once, the rest of the row shows them all.
    // A press that may become a drag holds the pointer on the row, so its click
    // names the row alone: where it went down says which it was.
    const onMark = (e: Event) => (e.target as Element | null)?.closest?.(".at-mark") != null;
    const down = (e: PointerEvent) => {
      view.onMark = onMark(e);
      on.down(e);
    };
    const press = (e: Event) => {
      const mark = view.onMark === true || onMark(e);
      view.onMark = undefined;
      if (host.dragged?.() === true) return;
      if (mark) pressDevice(host, view, c);
      else pressRow(host, view, c, e);
    };
    const second = [gone, before, under].filter(Boolean).join(" · ");
    return html`<button type="button" role="option" tabindex="-1" id=${id} class="at-row ${hl ? "hl" : ""} ${there ? "on" : ""} ${open ? "open" : ""} ${gone === undefined ? "" : "gone"}"
      aria-selected=${there ? "true" : "false"} aria-label=${label} title=${`${name}${c.area ? `, ${c.area}` : ""} (${c.entityId})`}
      @mousedown=${(e: MouseEvent) => e.preventDefault()}
      @pointerdown=${down} @pointermove=${on.move} @pointerleave=${on.leave} @click=${press}>
      ${entityChip(host.icons, host.hass.states, c.entityId, host.page)}
      <span class="at-row-t"><span class="at-row-name">${name}</span>${second === "" ? nothing : html`<span class="at-row-sub">${second}</span>`}</span>
      <span class="at-mark" aria-hidden="true" title=${there ? WATCH_ADD_VIEW_WORDS.takeOut : WATCH_ADD_VIEW_WORDS.addFirst}>${uiIcon(there ? "check" : "plus")}</span>
    </button>${open ? looksPanel(c, name) : nothing}`;
  };
  /** Every look of the device under its row, drawn with it. */
  const looksPanel = (c: WatchAddCandidate, name: string): TemplateResult | typeof nothing => {
    const looks = looksOf(host, c.entityId);
    if (allLooks(looks).length === 0) return nothing;
    const device = hostDevice(host), kind = tileKind(c.entityId);
    return html`<div class="at-looks" id="at-looks">${renderLookCards({
      looks, device, kind, frame: host.pictureFrame, role: "option", label: `Looks for ${name}`,
      open: { now: view.looks, to: (next) => { const one = looksButtonTo(looks, view, c.entityId, next); if (one !== undefined) openLooks(host, view, one); } },
      idStart: buttonIds(c.entityId), litId: view.highlighted, note: tileLooksNote(host, c.entityId),
      deps: [host.page, states[c.entityId], host.icons, host.pictureKey],
      sample: (look) => watchAddDeviceSample(host.page, deviceOffer(host, c, look).add(), tileLookFirst(look, device, kind)),
      on: (look) => addedLookId(host, view, c.entityId, look) !== undefined,
      id: (look) => lookId(c.entityId, look),
      lit: (look) => view.highlighted === lookId(c.entityId, look),
      events: (look) => offerEvents(host, view, () => deviceOffer(host, c, look), () => addedLookId(host, view, c.entityId, look) !== undefined, () => pressLook(host, view, c, look)),
    })}</div>`;
  };
  /** A device and, while they are open, its looks: what the keys go through. */
  const pushDevice = (c: WatchAddCandidate) => {
    options.push({ id: optionId(c.entityId), c });
    if (view.open !== c.entityId) return;
    const looks = looksOf(host, c.entityId);
    const shown = tileLooksShown(looks, view.looks, addedLook(host, view, c.entityId, looks));
    const { chips, foot } = looksButtons(looks, view.looks, buttonIds(c.entityId));
    const button = (one: LooksButton) => options.push({ id: one.id, more: () => openLooks(host, view, one), of: c.entityId });
    const pictures = (all: readonly TileLook[]) => { for (const look of all) options.push({ id: lookId(c.entityId, look), c, look }); };
    // As they are drawn.
    chips.forEach(button);
    pictures(shown.live);
    if (foot !== undefined) button(foot);
    pictures(shown.plain);
  };
  const more = (id: string, left: number, step: number, where: string, press: () => void): TemplateResult => {
    options.push({ id, more: press });
    const words = watchAddMoreText(left, step);
    return html`<button type="button" role="option" tabindex="-1" id=${id} class="at-more ${view.highlighted === id ? "hl" : ""}" aria-selected="false"
      aria-label=${where === "" ? words : `${words} in ${where}`}
      @mousedown=${(e: MouseEvent) => e.preventDefault()} @click=${press}>${words}</button>`;
  };

  /** Add all, in place beside a title: every one of `rows`. `where` is the room,
   * or undefined for the whole list, which says how many. Many ask first. */
  const addAll = (where: { id: string; name: string } | undefined, rows: readonly WatchAddCandidate[]): TemplateResult | typeof nothing => {
    if (rows.length < 2) return nothing;
    const key = `all:${where?.id ?? ""}`;
    const id = `at-a-${where?.id ?? ""}`;
    const many: AddMany = { key, label: `${rows.length} tiles`, offers: rows.map((c) => deviceOffer(host, c)) };
    const asking = view.asking === key;
    const press = () => {
      if (!asking && rows.length > WATCH_ADD_MANY) {
        view.asking = key;
        host.requestUpdate();
      } else addMany(host, view, many);
    };
    const on = manyEvents(host, view, () => many, press);
    options.push({ id, more: press, all: many });
    const stay = (e: MouseEvent) => e.preventDefault();
    const hl = (o: string) => (view.highlighted === o ? "hl" : "");
    const question = watchAddManyQuestion(rows.length);
    if (!asking) {
      const label = `Add all ${rows.length}${where === undefined ? "" : ` in ${where.name}`}`;
      return html`<button type="button" role="option" tabindex="-1" id=${id} class="at-all ${hl(id)}" aria-selected="false" aria-label=${label} title=${`${label}: every one that is not on the page yet`}
        @mousedown=${stay} @pointermove=${on.move} @pointerleave=${on.leave} @click=${on.click}>${where === undefined ? `${WATCH_ADD_VIEW_WORDS.all} ${rows.length}` : WATCH_ADD_VIEW_WORDS.all}</button>`;
    }
    const no = () => {
      view.asking = undefined;
      host.requestUpdate();
    };
    options.push({ id: `${id}-no`, more: no });
    return html`<span class="at-ask" role="status">${question}</span>
      <button type="button" role="option" tabindex="-1" id=${`${id}-no`} class="at-all quiet ${hl(`${id}-no`)}" aria-selected="false" aria-label="Cancel, add none" @mousedown=${stay} @click=${no}>${WATCH_ADD_VIEW_WORDS.cancel}</button>
      <button type="button" role="option" tabindex="-1" id=${id} class="at-all go ${hl(id)}" aria-selected="false" aria-label=${`Add ${rows.length} tiles`} @mousedown=${stay} @click=${press}>${WATCH_ADD_VIEW_WORDS.add}</button>`;
  };
  /** The line over a list with a search or a kind picked. */
  const wholeList = (rows: readonly WatchAddCandidate[]): TemplateResult => html`<div class="at-room-top whole"><div class="at-room-h" aria-hidden="true"><b>${rows.length === 1 ? "1 device" : `${rows.length} devices`}</b></div>${addAll(undefined, rows.filter((c) => !onPage.has(c.entityId)))}</div>`;

  // The rows are drawn again only when what they show changed: a new `hass`
  // several times a second draws none of them, unless one lost its device.
  const drawnFrom = (rows: readonly WatchAddCandidate[]): unknown[] => [
    host.document, host.icons, view.highlighted, host.sheet, host.pictureKey, host.liveOff, host.looksOff, host.subjectsOff,
    ...(rows.some((c) => c.entityId === view.open) ? [view.open, states[view.open!], view.looks] : [undefined, undefined, undefined]), rows.map((c) => (watchAddUnavailable(states[c.entityId]) === undefined ? "" : c.entityId)).join(),
  ];

  let list: TemplateResult;
  let results: readonly WatchAddCandidate[] = [];
  let empty = false;
  if (searching) {
    results = answerOf(pool, view.query, view.kind, area);
    const found = results;
    const count = watchAddRowCount(found.length, view.shown, found.findIndex((c) => optionId(c.entityId) === view.highlighted));
    const left = found.length - count;
    const shown = found.slice(0, count);
    empty = found.length === 0;
    const showMore = () => {
      view.shown = count + WATCH_ADD_ROWS;
      host.requestUpdate();
    };
    const top = found.length === 0 ? nothing : wholeList(found);
    for (const c of shown) pushDevice(c);
    list = html`${top}<div class="at-rows wide">${guard([...drawnFrom(shown), found, count], () => shown.map((c) => row(c, [c.area, c.product, c.entityId].filter(Boolean).join(" · "))))}</div>${left > 0 ? more("at-m-search", left, WATCH_ADD_ROWS, "", showMore) : nothing}`;
  } else {
    const { rooms, under } = roomsOf(pool, host, view.kind, roomId);
    // A home with no rooms has one list, of all its devices.
    const alone = rooms.page === undefined && rooms.floors.length === 0;
    empty = alone && rooms.none === undefined;
    const drawRoom = (room: AddRoom, floor: string | undefined, suggested = false): TemplateResult => {
      const first = alone ? WATCH_ADD_ROOM_MORE : WATCH_ADD_ROOM_ROWS;
      const count = watchAddRoomCount(room.rows.length, view.rooms.get(room.id) ?? first);
      const shown = room.rows.slice(0, count);
      const name = alone ? WATCH_ADD_VIEW_WORDS.devices : room.name;
      const all = alone || room.id === "" || view.kind !== "" ? nothing : addAll(room, watchAddRoomControls(room, host.hass, onPage));
      for (const c of shown) pushDevice(c);
      const showMore = () => {
        view.rooms.set(room.id, count + WATCH_ADD_ROOM_MORE);
        host.requestUpdate();
      };
      const left = room.rows.length - count;
      return html`<div class="at-room ${suggested ? "first" : ""}" role="group" aria-label=${[name, floor, suggested ? WATCH_ADD_VIEW_WORDS.suggested : undefined].filter(Boolean).join(", ")}>
        <div class="at-room-top"><div class="at-room-h" aria-hidden="true"><b>${name}</b>${suggested ? html`<span>${WATCH_ADD_VIEW_WORDS.suggested}</span>` : nothing}</div>${all}</div>
        <div class="at-rows">${guard([...drawnFrom(shown), room, count], () => shown.map((c) => row(c, [c.product, under.get(c.entityId)].filter(Boolean).join(" · "))))}</div>
        ${left > 0 ? more(`at-m-${room.id}`, left, WATCH_ADD_ROOM_MORE, name, showMore) : nothing}
      </div>`;
    };
    const top = view.kind === "" || empty ? nothing : wholeList(watchAddRoomList(rooms).flatMap((r) => r.rows));
    list = html`${top}${rooms.page === undefined ? nothing : drawRoom(rooms.page, undefined, true)}
      ${rooms.floors.map((f) => html`${f.name === undefined ? nothing : html`<div class="at-floor" aria-hidden="true">${f.name}</div>`}${f.rooms.map((r) => drawRoom(r, f.name))}`)}
      ${rooms.none === undefined ? nothing : drawRoom(rooms.none, undefined)}`;
  }
  const at = options.findIndex((o) => o.id === view.highlighted);
  const leftOut = watchLeftOutText(pool.leftOut, hostDevice(host));
  const body = html`<section class="at-devs">
    <div role="listbox" id="at-listbox" aria-multiselectable="true" aria-label=${WATCH_ADD_VIEW_WORDS.devices}>${list}</div>
    ${empty && hint(searching) !== "" ? html`<div class="at-empty">${hint(searching) ?? watchAddEmptyText(view.query, view.kind, pool.candidates.length, hostDevice(host))}</div>` : nothing}
    ${leftOut === undefined || searching ? nothing : html`<div class="at-muted at-left-out">${leftOut}</div>`}
  </section>`;
  return { searching, results, pool, options, at, added, body };
}

/** The button that leads from what is open to `to`. */
function looksButtonTo(looks: TileLooks, view: AddTileView, entityId: string, to: AddTileView["looks"]): LooksButton | undefined {
  const { chips, foot } = looksButtons(looks, view.looks, buttonIds(entityId));
  return [...chips, ...(foot === undefined ? [] : [foot])].find((one) => one.to.all === to.all && one.to.feel === to.feel);
}

/** A press on a device's row: added, or taken out again when this visit added
 * it. */
function pressDevice(host: AddTileViewHost, view: AddTileView, c: WatchAddCandidate): void {
  // The page as it is now, not as drawn: a second click on a row before it was
  // drawn as added finds it there.
  const id = addedTileId(host, view, c.entityId);
  if (id !== undefined) takeOutAdded(host, view, id, c.entityId);
  else addOffer(host, view, deviceOffer(host, c));
}

/** A press on the row itself: its looks open under it, or shut again. A device
 * with one look is added, as its plus does. */
function pressRow(host: AddTileViewHost, view: AddTileView, c: WatchAddCandidate, e?: Event): void {
  const looks = allLooks(looksOf(host, c.entityId));
  if (looks.length === 0) {
    pressDevice(host, view, c);
    return;
  }
  hideOffer(host, view);
  // A click shows its tile again once the pointer has been off the row.
  view.quiet = c.entityId;
  const opens = view.open !== c.entityId;
  view.open = opens ? c.entityId : undefined;
  view.looks = TILE_LOOKS_CLOSED;
  // From the keys, on to the first of them.
  if (view.highlighted !== undefined) view.highlighted = opens && view.highlighted === optionId(c.entityId) ? lookId(c.entityId, looks[0]!) : optionId(c.entityId);
  host.requestUpdate();
  if (!opens) return;
  const root = rootOf(e?.target ?? null);
  if (root !== undefined) requestAnimationFrame(() => showLooks(root, c.entityId));
}

function scrollerOf(el: HTMLElement): HTMLElement | null {
  let scroller = el.parentElement;
  while (scroller !== null && !/auto|scroll/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement;
  return scroller;
}

/** What is found is read from its start, however far down the list was. */
function toStart(root: ShadowRoot): void {
  requestAnimationFrame(() => {
    const list = root.querySelector<HTMLElement>(".at-view"), head = root.querySelector(".at-bar");
    if (list === null || head === null) return;
    const under = list.getBoundingClientRect().top - head.getBoundingClientRect().bottom;
    if (under < 0) scrollerOf(list)?.scrollBy({ top: under });
  });
}

/** Bring the looks just opened into view: all of them where they fit under
 * their row, else from the row down. */
function showLooks(root: ShadowRoot | Document, entityId: string): void {
  const looks = root.getElementById("at-looks"), row = root.getElementById(optionId(entityId));
  if (looks === null || row === null) return;
  const scroller = scrollerOf(row);
  // What the search over the list leaves free: a phone's sheet has little.
  const free = Math.min(scroller?.clientHeight ?? innerHeight, innerHeight) - (parseFloat(getComputedStyle(row).scrollMarginTop) || 0) - 12;
  const fits = looks.getBoundingClientRect().bottom - row.getBoundingClientRect().top <= free;
  if (fits) looks.scrollIntoView({ block: "nearest" });
  else row.scrollIntoView({ block: "start" });
}

/** Shut the looks that are open, back to their row. */
export function closeLooks(host: AddTileViewHost, view: AddTileView): void {
  hideOffer(host, view);
  if (view.highlighted !== undefined && view.open !== undefined) view.highlighted = optionId(view.open);
  view.open = undefined;
  host.requestUpdate();
}

/** A press on a look: added in that look, or taken out again when this visit
 * added it. */
function pressLook(host: AddTileViewHost, view: AddTileView, c: WatchAddCandidate, look: TileLook): void {
  const id = addedLookId(host, view, c.entityId, look);
  if (id !== undefined) takeOutAdded(host, view, id, `${c.entityId}|${look.key}`);
  else addOffer(host, view, deviceOffer(host, c, look));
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

/** The search and the kind filter. `kinds` is the first kind the search finds
 * besides devices, and whether it comes before them. */
export function renderAddSearch(host: AddTileViewHost, view: AddTileView, devices: AddDevices, kinds: { first: boolean; press: (() => void) | undefined }): TemplateResult {
  const { searching, results, options, at, added, pool } = devices;
  const change = (query: string, kind: string) => {
    hideOffer(host, view);
    Object.assign(view, { query, kind, shown: 0, highlighted: undefined, open: undefined, note: undefined, asking: undefined });
    host.requestUpdate();
  };
  const step = (e: KeyboardEvent) => {
    const root = rootOf(e.target);
    // The rows of a search are one column; the rooms' stand in several.
    const boxes = options.map((o, i) => (searching ? undefined : root?.getElementById(o.id)?.getBoundingClientRect()) ?? { left: 0, top: i * 50, width: 1 });
    const first = Math.max(0, options.findIndex((o) => "c" in o));
    // Among a device's looks by where they stand; past them, on in the list.
    const looks = options.flatMap((o, i) => (("look" in o && o.look !== undefined) || ("of" in o && o.of !== undefined) ? [i] : []));
    const from = looks.indexOf(at);
    const firstLook = looks[0] ?? -2;
    const inLooks = (): number => {
      const to = lookStepTo(e.key, from, looks.map((i) => root?.getElementById(options[i]!.id)?.getBoundingClientRect() ?? { left: 0, top: i * 50, width: 1 }));
      return looks[to] ?? (to < 0 ? firstLook - 1 : Math.min(options.length - 1, looks[looks.length - 1]! + 1));
    };
    const next = options[from >= 0 ? inLooks() : at >= 0 && at === firstLook - 1 && e.key === "ArrowDown" ? firstLook : at < 0 ? (e.key === "ArrowUp" ? options.length - 1 : first) : watchAddStepTo(e.key, at, boxes)];
    if (next === undefined) return;
    view.highlighted = next.id;
    view.quiet = undefined;
    if ("c" in next && (next.look === undefined ? !added.has(next.c.entityId) : addedLookId(host, view, next.c.entityId, next.look) === undefined)) showOffer(host, view, deviceOffer(host, next.c, next.look));
    else if ("all" in next && view.asking !== next.all.key) showMany(host, view, next.all);
    else hideOffer(host, view);
    host.requestUpdate();
    revealOption(root);
  };
  const enter = (e: KeyboardEvent) => {
    const on = options[at];
    if (on !== undefined) {
      if ("more" in on) on.more();
      else if (on.look !== undefined) pressLook(host, view, on.c, on.look);
      else {
        pressRow(host, view, on.c, e);
        revealOption(rootOf(e.target));
      }
      return;
    }
    if (!searching) return;
    const open = watchAddFirstOpen(results, added);
    if (kinds.press !== undefined && (kinds.first || open < 0)) {
      kinds.press();
      return;
    }
    const c = results[open];
    if (c === undefined || !addOffer(host, view, deviceOffer(host, c))) return;
    // On to the next one: several are added by typing one after the other.
    Object.assign(view, { query: "", shown: 0, highlighted: undefined, quiet: undefined });
    host.requestUpdate();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.isComposing) return;
    const across = at >= 0 && ((!searching && view.query === "") || "look" in options[at]! || "of" in options[at]!) && (e.key === "ArrowLeft" || e.key === "ArrowRight");
    if (e.key === "ArrowDown" || e.key === "ArrowUp" || across) {
      e.preventDefault();
      step(e);
    } else if (e.key === "Enter") {
      e.preventDefault();
      // A held Enter repeats: one press, one tile.
      if (!e.repeat) enter(e);
    }
  };
  const chosen = view.kind !== "" && !pool.kinds.some((k) => k.name === view.kind) ? [...pool.kinds, { name: view.kind, count: 0 }] : pool.kinds;
  return html`<div class="at-find">
    <div class="at-box">
      <span class="at-glass" aria-hidden="true">${uiIcon("search")}</span>
      <input id="at-search" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint=${searching ? "done" : "search"}
        role="combobox" aria-autocomplete="list" aria-expanded=${options.length > 0 ? "true" : "false"} aria-controls="at-listbox"
        aria-activedescendant=${at >= 0 ? options[at]!.id : nothing} aria-label=${WATCH_ADD_VIEW_WORDS.search} aria-describedby="at-how"
        placeholder=${WATCH_ADD_VIEW_WORDS.search}
        .value=${view.query}
        @input=${(e: Event) => {
          change((e.target as HTMLInputElement).value, view.kind);
          const root = rootOf(e.target);
          if (root !== undefined) toStart(root);
        }}
        @blur=${() => hideOffer(host, view)}
        @keydown=${onKey} />
      ${view.query === "" ? nothing : html`<button type="button" class="at-clear" aria-label="Clear the search" title="Clear the search"
        @mousedown=${(e: MouseEvent) => e.preventDefault()} @click=${() => change("", view.kind)}>${uiIcon("close")}</button>`}
      <span id="at-how" class="at-hide">Enter adds the first match. The arrow keys go through the list, and Enter on a device shows its looks.</span>
    </div>
    <select class="at-filter ${view.kind === "" ? "" : "on"}" aria-label="Kind of device"
      @change=${(e: Event) => change(view.query, (e.target as HTMLSelectElement).value)}>
      <option value="" ?selected=${view.kind === ""}>All kinds</option>
      ${chosen.map((k) => html`<option value=${k.name} ?selected=${view.kind === k.name}>${k.name} (${k.count})</option>`)}
    </select>
  </div>`;
}
