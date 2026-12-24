// What the live tiles' rules need to know of the home: an entity as they read
// it, the places a role is looked for (`reads.find` in live-tiles.json), and
// which entities a live tile needs that Home Assistant does not have. Read from
// the frontend's `hass`. Without any drawing.

import type { HassLike } from "../ha-api.js";
import { homeMapEntityAreaId } from "../home-map/devices-model.js";
import { liveEnergyPrefs, liveEnergyRole, liveEnergySettings } from "./live-energy.js";
import {
  LIVE_FACES,
  type LiveEntity,
  type LiveFace,
  type LiveFind,
  type LiveRole,
  isLiveEntityId,
  isLiveTile,
  liveFace,
  liveFacesWithoutEntity,
  liveHasWord,
  liveOption,
  liveIsThing,
  liveRoleFound,
  liveTileFace,
  liveWhichRoles,
  readLive,
} from "./live-tiles.js";
import { type WatchPageTile, tileEntityId, tileKind } from "./model.js";

/** An entity as the rules read it: its state when Home Assistant has it. */
export function liveEntityOf(hass: HassLike | undefined, entityId: string): LiveEntity {
  const found = hass !== undefined && Object.hasOwn(hass.states, entityId) ? hass.states[entityId] : undefined;
  return found ?? { entity_id: entityId };
}

/** The face a stored tile is drawn as, its entity read from `states`: a cover
 * says by its class whether it is a garage door or a shade. */
export function liveTileFaceIn(tile: WatchPageTile, states: Readonly<Record<string, LiveEntity>> | undefined): LiveFace | undefined {
  const entityId = tileEntityId(tile);
  return liveTileFace(tile, states !== undefined && Object.hasOwn(states, entityId) ? states[entityId] : undefined);
}

/** The area an entity is in: its own, or its device's. */
export function liveAreaOf(hass: HassLike | undefined, entityId: string): string | undefined {
  return homeMapEntityAreaId(hass, entityId);
}

/** Whether an entity may fill a role by itself: one the registry hides, or
 * keeps for settings, stays out of it. A battery and a sensor for diagnostics
 * are of use on their own device. */
function shows(hass: HassLike, entityId: string, own: boolean): boolean {
  const entry = hass.entities?.[entityId];
  return entry?.hidden !== true && entry?.entity_category !== "config" && (own || entry?.entity_category !== "diagnostic");
}

function entitiesWhere(hass: HassLike | undefined, own: boolean, holds: (entityId: string) => boolean): LiveEntity[] {
  if (hass === undefined) return [];
  return Object.values(hass.states).filter((state) => holds(state.entity_id) && shows(hass, state.entity_id, own));
}

/** The entities of the same device, not the entity itself. */
export function liveBeside(hass: HassLike | undefined, entityId: string): LiveEntity[] {
  const device = hass?.entities?.[entityId]?.device_id;
  return device ? entitiesWhere(hass, true, (id) => id !== entityId && hass!.entities?.[id]?.device_id === device) : [];
}

/** The roles a face of the entity asks for before it fits (a plug's power
 * meter) that its own device can fill. What the face setters and `liveFacesFor`
 * take as `found`. */
export function liveFoundRoles(hass: HassLike | undefined, entityId: string): string[] {
  const asked = LIVE_FACES.flatMap((face) => face.fits
    .filter((fit) => fit.domains?.includes(tileKind(entityId)))
    .flatMap((fit) => fit.roles ?? [])
    .flatMap((name) => face.with.filter((role) => role.role === name && role.find.includes("device"))));
  if (asked.length === 0) return [];
  const device = liveBeside(hass, entityId);
  return [...new Set(asked.filter((role) => liveRoleFound({ ...role, find: ["device"] }, { device }).length > 0).map((role) => role.role))];
}

/** The area of a tile: a room tile's picked one, else its entity's. */
export function liveTileArea(hass: HassLike | undefined, tile: WatchPageTile, face?: LiveFace): string | undefined {
  const picked = face !== undefined && liveOption(face, "area") !== undefined ? readLive(tile).set.area : undefined;
  if (typeof picked === "string" && picked !== "") return picked;
  const entityId = tileEntityId(tile);
  return isLiveEntityId(entityId) ? undefined : liveAreaOf(hass, entityId);
}

/** Where a tile's roles are looked for. `energy` is left out: what Home
 * Assistant's Energy settings name fills a role as it is (`liveEnergyEntities`). */
export function livePlacesOf(hass: HassLike | undefined, tile: WatchPageTile, face: LiveFace): Partial<Record<LiveFind, LiveEntity[]>> {
  const entityId = tileEntityId(tile);
  const area = liveTileArea(hass, tile, face);
  const once = <T>(make: () => T): (() => T) => {
    let held: { value: T } | undefined;
    return () => (held ??= { value: make() }).value;
  };
  // A car's tile has no entity: its device is the one of the role it needs.
  const anchor = !isLiveEntityId(entityId) ? entityId
    : liveWhichRoles(face, tile).map((role) => readLive(tile).with[role.role]?.[0]).find((id) => id !== undefined);
  const device = once(() => (anchor === undefined ? [] : liveBeside(hass, anchor)));
  const inArea = once(() => (area === undefined ? [] : entitiesWhere(hass, false, (id) => id !== entityId && liveAreaOf(hass, id) === area)));
  const home = once(() => entitiesWhere(hass, false, (id) => id !== entityId));
  return { get device() { return device(); }, get area() { return inArea(); }, get home() { return home(); } };
}

/** The entities of a role on the tile: the picked ones, else what is found by
 * itself. */
export function liveRoleEntities(hass: HassLike | undefined, tile: WatchPageTile, face: LiveFace, role: LiveRole): { ids: string[]; picked: boolean } {
  const picked = readLive(tile).with[role.role];
  if (picked !== undefined) return { ids: picked, picked: true };
  if (role.find.includes("energy")) {
    const ids = liveEnergyEntities(hass, role.role);
    if (ids.length > 0) return { ids, picked: false };
  }
  if (face.id === "energy" && role.find.includes("device")) return { ids: onHomeBattery(hass, tile, face, role), picked: false };
  const places = livePlacesOf(hass, tile, face);
  if (face.id === "lock" && role.role === "door") {
    const door = doorWords(liveEntityOf(hass, tileEntityId(tile)));
    const beside = places.area?.filter((entity) => door.length > 0 && door.every((word) => doorWords(entity).includes(word)));
    return { ids: liveRoleFound(role, { device: places.device, area: beside }), picked: false };
  }
  // The scale of the rooms draws no fridge and no car, so none is named.
  if (face.id === "temps") return { ids: liveRoleFound(role, { home: places.home?.filter((entity) => !liveIsThing(entity)) }), picked: false };
  if (role.role === "scenes") return { ids: ownScenes(liveRoleFound(role, places), places.area), picked: false };
  const own = role.role === "temperature" && role.find.includes("area") ? { area: places.area?.filter((entity) => !liveIsOfThing(entity)) } : places;
  return { ids: liveRoleFound(role, own), picked: false };
}

const WHOLE_HOME = /^(whole (home|house)|entire (home|house)|all rooms) /i;

/** A room's scenes without those named after the whole home, which had to go in
 * some room; all where it has no others. The app has the same words
 * (`LiveRoomScenes`), and the server (`live_home.py`). */
function ownScenes(ids: string[], area: readonly LiveEntity[] | undefined): string[] {
  const name = new Map((area ?? []).map((entity) => [entity.entity_id, String(entity.attributes?.friendly_name ?? "")]));
  const own = ids.filter((id) => !WHOLE_HOME.test(name.get(id) ?? ""));
  return own.length > 0 ? own : ids;
}

/** What the Energy settings fill a role with; nothing before they came. */
export function liveEnergyEntities(hass: HassLike | undefined, role: string): string[] {
  const prefs = liveEnergyPrefs(hass?.connection);
  return prefs ? liveEnergyRole(role, prefs, (meter) => liveBeside(hass, meter).find((one) => one.attributes?.device_class === "power")?.entity_id) : [];
}

/** The charge of the home's battery, and how much to keep in it: what the
 * settings name, else one of the battery's own device. */
function onHomeBattery(hass: HassLike | undefined, tile: WatchPageTile, face: LiveFace, role: LiveRole): string[] {
  const prefs = liveEnergyPrefs(hass?.connection);
  const settings = prefs ? liveEnergySettings(prefs) : undefined;
  if (role.role === "level" && settings?.level !== undefined) return [settings.level];
  const battery = face.with.find((one) => one.role === "battery");
  for (const id of [...(battery === undefined ? [] : liveRoleEntities(hass, tile, face, battery).ids), ...(settings?.fromBattery ?? [])]) {
    const found = liveRoleFound({ ...role, find: ["device"] }, { device: liveBeside(hass, id) });
    if (found.length > 0) return found.slice(0, 1);
  }
  return [];
}

/** The words that say nothing about which door it is. */
const ANY_DOOR: ReadonlySet<string> = new Set(["door", "lock", "smart", "deadbolt", "bolt", "the", "sensor", "contact", "opening", "gate", "garage"]);

/** Which door it is, by its name: "front" of "Front Door Lock", and nothing of
 * "Garage Door". A sensor of the same room is this door's only when it has all
 * of these words: the wrong one would say the garage is open when the door to
 * the house is. The app has the same words (`LiveDoor.sensor`). */
function doorWords(entity: LiveEntity): string[] {
  const name = entity.attributes?.friendly_name;
  return (typeof name === "string" ? name.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [] : []).filter((word) => !ANY_DOOR.has(word));
}

/** The things in a room whose temperature is not the room's. The app has the
 * same words (`LiveRoomWarmth` in LiveRoom.swift). */
const THINGS = ["fridge", "refrigerator", "freezer", "oven", "grill", "water", "pool", "aquarium", "battery", "chip", "cpu", "processor", "outlet", "plug", "phone"];

/** Whether a temperature is of a thing in the room and not of its air. */
function liveIsOfThing(entity: LiveEntity): boolean {
  const name = entity.attributes?.friendly_name;
  return liveHasWord(`${entity.entity_id} ${typeof name === "string" ? name : ""}`, THINGS);
}

/** Every entity a live tile is with, as picked, for whoever has to look after
 * them: its roles and the entities one of its options names. None for a tile
 * that is not live. */
export function livePickedEntities(tile: WatchPageTile): string[] {
  if (!isLiveTile(tile)) return [];
  const live = readLive(tile);
  const face = liveTileFace(tile) ?? (live.face === undefined ? undefined : liveFace(live.face));
  const named = (face?.set ?? []).filter((option) => option.kind === "entities").flatMap((option) => {
    const value = live.set[option.key];
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
  });
  return [...new Set([...Object.values(live.with).flat(), ...named])].filter((id) => /^[a-z0-9_]+\.[a-z0-9_]+$/i.test(id));
}

// ── the ones with no entity ──────────────────────────────────────────────

/** The rooms a room tile can be for: the areas with a light in them, in the
 * order of Home Assistant. */
export function liveRooms(hass: HassLike | undefined): { id: string; name: string }[] {
  const lit = new Set(entitiesWhere(hass, false, (id) => tileKind(id) === "light").map((light) => liveAreaOf(hass, light.entity_id)));
  return Object.entries(hass?.areas ?? {}).filter(([id]) => lit.has(id)).map(([id, area]) => ({ id, name: area?.name ?? id }));
}

/** A thing on wheels, by its battery or fuel sensor. */
export interface LiveCar {
  level: string;
  name: string;
}

/** The home's cars: a battery or fuel sensor whose own device says how far it
 * goes, or both locks and has a place (a phone has a place too, a door lock a
 * battery). */
export function liveCars(hass: HassLike | undefined): LiveCar[] {
  const face = liveFace("car");
  const level = face?.with.find((role) => role.role === "level");
  const range = face?.with.find((role) => role.role === "range");
  if (hass === undefined || level === undefined || range === undefined) return [];
  const byDevice = new Map<string, LiveEntity[]>();
  for (const state of Object.values(hass.states)) {
    const device = hass.entities?.[state.entity_id]?.device_id;
    if (!device || !shows(hass, state.entity_id, true)) continue;
    const held = byDevice.get(device);
    if (held === undefined) byDevice.set(device, [state]);
    else held.push(state);
  }
  const cars: LiveCar[] = [];
  for (const [id, device] of byDevice) {
    const found = liveRoleFound(level, { device })[0];
    if (found === undefined) continue;
    const has = (kind: string) => device.some((entity) => tileKind(entity.entity_id) === kind);
    if (liveRoleFound(range, { device }).length === 0 && !(has("lock") && has("device_tracker"))) continue;
    const own = hass.devices?.[id] as { name?: string | null; name_by_user?: string | null } | undefined;
    const friendly = hass.states[found]?.attributes?.friendly_name;
    cars.push({ level: found, name: own?.name_by_user || own?.name || (typeof friendly === "string" ? friendly : found) });
  }
  return cars;
}

/** Whether the home has something for a face with no entity to show: a scene,
 * a camera, a person. One that only a person fills (a heading) always has. */
export function liveFaceOffered(hass: HassLike | undefined, face: LiveFace): boolean {
  if (hass === undefined) return false;
  if (face.id === "car") return liveCars(hass).length > 0;
  if (face.set.some((option) => option.kind === "area" && option.needed === true)) return liveRooms(hass).length > 0;
  const needed = face.with.filter((role) => role.needed);
  const asked = needed.length > 0 ? needed : face.with;
  if (asked.every((role) => role.find.every((where) => where === "ask"))) return true;
  const home = entitiesWhere(hass, false, () => true);
  return asked.some((role) => liveRoleFound({ ...role, find: ["home"] }, { home }).length > 0);
}

/** What Add tile offers of the faces with no entity, for this home. */
export interface LiveOffers {
  faces: ReadonlySet<string>;
  rooms: readonly { id: string; name: string }[];
  cars: readonly LiveCar[];
}

const offersOf = new WeakMap<object, { count: number; areas: unknown; offers: LiveOffers }>();

/** The offers, looked up again only when the home's devices or rooms changed,
 * not at every new state. */
export function liveOffers(hass: HassLike): LiveOffers {
  const count = Object.keys(hass.states).length;
  const key = hass.entities ?? hass.states;
  const held = offersOf.get(key);
  if (held !== undefined && held.count === count && held.areas === hass.areas) return held.offers;
  const offers: LiveOffers = {
    faces: new Set(liveFacesWithoutEntity().filter((face) => liveFaceOffered(hass, face)).map((face) => face.id)),
    rooms: liveRooms(hass),
    cars: liveCars(hass),
  };
  offersOf.set(key, { count, areas: hass.areas, offers });
  return offers;
}
