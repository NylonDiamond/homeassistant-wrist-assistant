// The Add a tile view's devices by room: which room each is in, the rooms on
// the floors the home has, the things a person puts on a page first in each,
// and which room a page is about. Pure, without any drawing.
//
// Floors and rooms keep the order Home Assistant hands them over in, which is
// the one the person gave them there. A home with no floors has a plain list
// of rooms. Nothing here reads a state's value but `watchAddUnavailable`.

import type { HassLike } from "../ha-api.js";
import { homeMapEntityAreaId } from "../home-map/devices-model.js";
import type { WatchAddCandidate } from "./add-tile-list.js";
import { type WatchPage, tileEntityId, tileKind, watchPageTiles } from "./model.js";

/** What the rooms are read from. */
export type AddRoomsHome = Pick<HassLike, "entities" | "devices" | "areas" | "floors">;

/** One room of the list with its devices, best first. */
export interface AddRoom {
  /** The area's id, or `""` for the devices in no room. */
  id: string;
  name: string;
  rows: readonly WatchAddCandidate[];
}

/** One floor of the list with its rooms. */
export interface AddFloor {
  /** The floor's id, or `""` for the rooms on no floor. */
  id: string;
  /** Nothing in a home with no floors, where the rooms stand alone. */
  name: string | undefined;
  rooms: readonly AddRoom[];
}

export interface AddRooms {
  /** The page's own room, first in the list and left out of its floor. */
  page: AddRoom | undefined;
  floors: readonly AddFloor[];
  /** The devices in no room, last. */
  none: AddRoom | undefined;
}

/** The domains a room page starts ticked, and a room's Add all adds: the things
 * a page is for tapping. */
export const ROOM_CONTROL_DOMAINS: ReadonlySet<string> = new Set([
  "light", "switch", "input_boolean", "fan", "cover", "lock", "climate", "media_player", "scene", "script",
]);

/** Whether an entity is one a person sees: not hidden, not a config or
 * diagnostic entity. */
export function roomShows(home: Pick<HassLike, "entities"> | undefined, entityId: string): boolean {
  const reg = home?.entities?.[entityId];
  return reg?.hidden !== true && (reg?.entity_category ?? null) === null;
}

/** What a room's Add all adds: its controls that are not on the page yet. */
export function watchAddRoomControls(room: AddRoom, home: Pick<HassLike, "entities">, onPage: ReadonlySet<string>): WatchAddCandidate[] {
  return room.rows.filter((c) => ROOM_CONTROL_DOMAINS.has(c.entityId.slice(0, c.entityId.indexOf("."))) && roomShows(home, c.entityId) && !onPage.has(c.entityId));
}

/** The title over the devices in no room, and over the rooms on no floor
 * in a home that has floors. */
export const WATCH_ADD_NO_ROOM = "In no room";
export const WATCH_ADD_NO_FLOOR = "On no floor";

/** The kinds in the order a person looks for them in a room: what is worked
 * every day, then what is watched, then the rest by name. */
const KIND_ORDER = [
  "light", "climate", "water_heater", "humidifier", "cover", "valve", "media_player", "fan", "switch", "input_boolean", "lock",
  "alarm_control_panel", "vacuum", "lawn_mower", "camera", "scene", "script", "button", "input_button", "remote", "siren", "person",
  "weather", "calendar", "todo", "input_select", "input_number", "timer", "automation", "binary_sensor", "sensor",
];
const RANK: ReadonlyMap<string, number> = new Map(KIND_ORDER.map((kind, at) => [kind, at]));

/** An entity's place in its room: the kind's, with what Home Assistant calls
 * configuration or diagnostics after everything else. */
function rankOf(entityId: string, home: AddRoomsHome): number {
  const kind = RANK.get(tileKind(entityId)) ?? KIND_ORDER.length;
  return (home.entities?.[entityId]?.entity_category ?? null) === null ? kind : kind + 1000;
}

const nameOf = (name: unknown, fallback: string): string => (typeof name === "string" && name.trim() !== "" ? name.trim() : fallback);

/**
 * The devices to browse, room by room. An entity hidden in Home Assistant is
 * left out, as its own dashboards leave it out; the search finds it. A room
 * with nothing in it, and a floor with no such room, is not listed.
 */
export function watchAddRooms(candidates: readonly WatchAddCandidate[], home: AddRoomsHome, pageRoom?: string): AddRooms {
  const areas = home.areas ?? {};
  const byArea = new Map<string, WatchAddCandidate[]>();
  for (const c of candidates) {
    if (home.entities?.[c.entityId]?.hidden === true) continue;
    const found = homeMapEntityAreaId(home, c.entityId);
    const id = found !== undefined && Object.hasOwn(areas, found) ? found : "";
    const rows = byArea.get(id);
    if (rows === undefined) byArea.set(id, [c]);
    else rows.push(c);
  }
  const roomOf = (id: string, name: string): AddRoom | undefined => {
    const rows = byArea.get(id);
    if (rows === undefined) return undefined;
    // The candidates come by name, and the sort keeps that within a kind.
    const ranked = rows.map((c) => ({ c, at: rankOf(c.entityId, home) })).sort((a, b) => a.at - b.at);
    return { id, name, rows: ranked.map((r) => r.c) };
  };
  const rooms = Object.entries(areas).flatMap(([id, area]) => {
    const room = roomOf(id, nameOf(area?.name, id));
    return room === undefined ? [] : [{ room, floor: area?.floor_id ?? "" }];
  });
  const page = pageRoom === undefined ? undefined : rooms.find((r) => r.room.id === pageRoom)?.room;
  const left = rooms.filter((r) => r.room !== page);
  const known = Object.entries(home.floors ?? {}).map(([id, floor]) => ({ id, name: nameOf(floor?.name, id) }));
  const listed = new Set(known.map((f) => f.id));
  const floors = known.flatMap((f): AddFloor[] => {
    const on = left.filter((r) => r.floor === f.id).map((r) => r.room);
    return on.length === 0 ? [] : [{ ...f, rooms: on }];
  });
  const loose = left.filter((r) => !listed.has(r.floor)).map((r) => r.room);
  if (loose.length > 0) floors.push({ id: "", name: floors.length === 0 ? undefined : WATCH_ADD_NO_FLOOR, rooms: loose });
  return { page, floors, none: roomOf("", WATCH_ADD_NO_ROOM) };
}

/** How many devices a room shows at first, and how many more each "Show more"
 * adds: a room can hold hundreds, most of them sensors, which come last. */
export const WATCH_ADD_ROOM_ROWS = 8;
export const WATCH_ADD_ROOM_MORE = 24;

/** How many of a room's devices to draw. One left over is drawn too, in the
 * place of the line that would say so. */
export function watchAddRoomCount(total: number, shown = WATCH_ADD_ROOM_ROWS): number {
  return total - shown <= 1 ? total : shown;
}

/** The rooms of the list in the order they are drawn. */
export function watchAddRoomList(rooms: AddRooms): AddRoom[] {
  return [...(rooms.page === undefined ? [] : [rooms.page]), ...rooms.floors.flatMap((f) => f.rooms), ...(rooms.none === undefined ? [] : [rooms.none])];
}

const words = (text: string): string => ` ${text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;

/**
 * The room a page is about, by its area's id: the one with the page's name,
 * else the one the page's name holds ("Kitchen lights"), the longest such
 * name, else the one most of the page's devices are in, from two of them on.
 * Undefined for a page about no one room.
 */
export function watchPageRoom(page: WatchPage, home: AddRoomsHome): string | undefined {
  const areas = Object.entries(home.areas ?? {}).map(([id, area]) => ({ id, said: words(nameOf(area?.name, id)) })).filter((a) => a.said.trim() !== "");
  const title = words(typeof page.name === "string" ? page.name : "");
  const named = areas.find((a) => a.said === title)
    ?? areas.filter((a) => title.includes(a.said)).sort((a, b) => b.said.length - a.said.length)[0];
  if (named !== undefined) return named.id;
  const counts = new Map<string, number>();
  let total = 0;
  for (const tile of watchPageTiles(page)) {
    const id = homeMapEntityAreaId(home, tileEntityId(tile));
    if (id === undefined || !Object.hasOwn(home.areas ?? {}, id)) continue;
    total += 1;
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  const most = [...counts].sort((a, b) => b[1] - a[1])[0];
  return most !== undefined && most[1] >= 2 && most[1] * 2 > total ? most[0] : undefined;
}

/** What a row says of a device Home Assistant cannot reach now, or undefined
 * for one it can. It can be added all the same. */
export function watchAddUnavailable(state: { state?: unknown } | undefined): string | undefined {
  return state?.state === "unavailable" ? "Unavailable" : undefined;
}

/** A new tile's name on a page that has one of that name already: with its
 * room before it, unless the name says the room itself. */
export function watchAddRoomName(name: string, taken: readonly string[], room: string | undefined): string {
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  if (room === undefined || !taken.some((t) => same(t, name)) || words(name).includes(words(room))) return name;
  return `${room} ${name}`;
}
