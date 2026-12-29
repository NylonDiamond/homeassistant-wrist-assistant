// What the live tiles' rules need to know of the home: an entity as they read
// it, the places a role is looked for (`reads.find` in live-tiles.json), and
// which entities a live tile needs that Home Assistant does not have. Read from
// the frontend's `hass`. Without any drawing.

import type { HassLike } from "../ha-api.js";
import { homeMapEntityAreaId } from "../home-map/devices-model.js";
import { type LiveEnergySettings, liveBatteryHolds, liveEnergyPrefs, liveEnergyRole, liveEnergySettings } from "./live-energy.js";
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
  liveInSeason,
  liveOption,
  liveIsThing,
  liveRoleFound,
  liveRoleOffers,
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

/** Which of a home's entities a place gives: `seen`, those a person sees;
 * `own`, on their own device a battery and a sensor for diagnostics too; `all`,
 * settings as well, for a role with `all` (a battery, an update). */
type Among = "seen" | "own" | "all";

/** Whether an entity may fill a role by itself. One the registry hides never
 * does. */
function shows(hass: HassLike, entityId: string, among: Among): boolean {
  const entry = hass.entities?.[entityId];
  if (entry?.hidden === true) return false;
  return among === "all" || (entry?.entity_category !== "config" && (among === "own" || entry?.entity_category !== "diagnostic"));
}

function entitiesWhere(hass: HassLike | undefined, among: Among, holds: (entityId: string) => boolean): LiveEntity[] {
  if (hass === undefined) return [];
  return Object.values(hass.states).filter((state) => holds(state.entity_id) && shows(hass, state.entity_id, among));
}

/** The entities of the same device, not the entity itself; with `all` its
 * settings too. */
export function liveBeside(hass: HassLike | undefined, entityId: string, all = false): LiveEntity[] {
  const device = hass?.entities?.[entityId]?.device_id;
  return device ? entitiesWhere(hass, all ? "all" : "own", (id) => id !== entityId && hass!.entities?.[id]?.device_id === device) : [];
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
  const every = asked.some((role) => role.all) ? liveBeside(hass, entityId, true) : device;
  return [...new Set(asked.filter((role) => liveRoleFound({ ...role, find: ["device"] }, { device: role.all ? every : device }).length > 0).map((role) => role.role))];
}

/** The area of a tile: a room tile's picked one, else its entity's. */
export function liveTileArea(hass: HassLike | undefined, tile: WatchPageTile, face?: LiveFace): string | undefined {
  const picked = face !== undefined && liveOption(face, "area") !== undefined ? readLive(tile).set.area : undefined;
  if (typeof picked === "string" && picked !== "") return picked;
  const entityId = tileEntityId(tile);
  return isLiveEntityId(entityId) ? undefined : liveAreaOf(hass, entityId);
}

/** Where a tile's roles are looked for, for a role with `all` among settings
 * and diagnostics too. `energy` is left out: what Home Assistant's Energy
 * settings name fills a role as it is (`liveEnergyEntities`). */
export function livePlacesOf(hass: HassLike | undefined, tile: WatchPageTile, face: LiveFace, all = false): Partial<Record<LiveFind, LiveEntity[]>> {
  const entityId = tileEntityId(tile);
  const area = liveTileArea(hass, tile, face);
  const once = <T>(make: () => T): (() => T) => {
    let held: { value: T } | undefined;
    return () => (held ??= { value: make() }).value;
  };
  // A car's tile has no entity: its device is the one of the role it needs.
  const device = once(() => {
    const anchor = !isLiveEntityId(entityId) ? entityId
      : liveWhichRoles(face, tile).map((role) => readLive(tile).with[role.role]?.[0]).find((id) => id !== undefined)
        ?? foundByItself(hass, face, tile);
    return anchor === undefined ? [] : liveBeside(hass, anchor, all);
  });
  const inArea = once(() => (area === undefined ? [] : entitiesWhere(hass, all ? "all" : "seen", (id) => id !== entityId && liveAreaOf(hass, id) === area)));
  const home = once(() => entitiesWhere(hass, all ? "all" : "seen", (id) => id !== entityId));
  return { get device() { return device(); }, get area() { return inArea(); }, get home() { return home(); } };
}

/** What a tile with no entity has, or found, for its one needed role, so that the rest
 * of the same device is found too: a pet feeder's button, then its meals; a
 * cat, then the flap that knows it. */
function foundByItself(hass: HassLike | undefined, face: LiveFace, tile: WatchPageTile): string | undefined {
  const held = readLive(tile).with;
  const picked = face.with.filter((role) => role.needed).map((role) => held[role.role]?.[0]).find((id) => id !== undefined);
  if (picked !== undefined) return picked;
  const needed = face.with.filter((role) => role.needed && !role.many && role.find.includes("home"));
  const role = needed.length === 1 && face.with.some((one) => one !== needed[0] && one.find.includes("device")) ? needed[0] : undefined;
  return role && liveRoleFound({ ...role, find: ["home"] }, { home: entitiesWhere(hass, role.all === true ? "all" : "seen", () => true) })[0];
}

/** The entities of a role on the tile: the picked ones, else what is found by
 * itself. `leftOut` where one of the home was found and is not on the tile. */
export function liveRoleEntities(hass: HassLike | undefined, tile: WatchPageTile, face: LiveFace, role: LiveRole): { ids: string[]; picked: boolean; leftOut?: true } {
  const picked = readLive(tile).with[role.role];
  if (picked !== undefined) return { ids: picked, picked: true };
  const energyAt = role.find.indexOf("energy");
  if (energyAt >= 0) {
    // Places before it in `find` go first: a meter of the tile's own device.
    const before = energyAt === 0 ? [] : liveRoleFound({ ...role, find: role.find.slice(0, energyAt) }, livePlacesOf(hass, tile, face, role.all === true), liveEntityOf(hass, tileEntityId(tile)));
    const ids = before.length > 0 ? before : liveEnergyEntities(hass, role.role);
    if (ids.length > 0) return { ids, picked: false };
  }
  if (face.id === "energy" && role.find.includes("device")) return { ids: onHomeBattery(hass, tile, face, role), picked: false };
  const places = livePlacesOf(hass, tile, face, role.all === true);
  if (ONE_LOCK.has(face.id) && role.role === "door") {
    const door = doorWords(liveEntityOf(hass, tileEntityId(tile)));
    const beside = places.area?.filter((entity) => door.length > 0 && door.every((word) => doorWords(entity).includes(word)));
    return { ids: liveRoleFound(role, { device: places.device, area: beside }), picked: false };
  }
  // The scale of the rooms draws no fridge and no car, so none is named.
  if (face.id === "temps") return { ids: liveRoleFound(role, { home: places.home?.filter((entity) => !liveIsThing(entity)) }), picked: false };
  // One light touch runs a key, so none that opens a door is there unpicked.
  if (face.id === "fourkeys") return { ids: liveRoleFound(role, places).filter((id) => !liveHasWord(`${id.replace(/[._]/g, " ")} ${liveEntityOf(hass, id)?.attributes?.friendly_name ?? ""}`, OPENS)), picked: false };
  // One in no room is not on the tile: a car's, or one nobody placed. That one
  // may stand open, so the tile must know of it.
  if (EVERY_LOCK.has(face.id)) {
    const all = liveRoleFound(role, places);
    const placed = (id: string) => !["lock", "cover"].includes(tileKind(id)) || liveAreaOf(hass, id) !== undefined;
    const leftOut = all.some((id) => !placed(id) && !hasPlace(hass, id));
    return { ids: all.filter(placed), picked: false, ...(leftOut ? { leftOut } : {}) };
  }
  if (role.role === "scenes") return { ids: ownScenes(liveRoleFound(role, places), places.area), picked: false };
  // A role that has to be named is of the thing itself: a fridge's own.
  const own = role.role === "temperature" && role.named !== true && role.find.includes("area") ? { device: places.device, area: places.area?.filter((entity) => !liveIsOfThing(entity)), home: places.home } : places;
  return { ids: liveRoleFound(role, own, liveEntityOf(hass, tileEntityId(tile))), picked: false };
}

/** The looks of one lock, and those of every lock of the house. The same in
 * `live_home.py`. */
const ONE_LOCK: ReadonlySet<string> = new Set(["lock", "bolt", "letin", "streetdoor", "keypins", "doorhanger"]);
const EVERY_LOCK: ReadonlySet<string> = new Set(["alldoors", "housefront", "vaultbars", "waxseal", "doorplan"]);

/** Whether the entity's device says where it is, as a car does. */
function hasPlace(hass: HassLike | undefined, entityId: string): boolean {
  const device = hass?.entities?.[entityId]?.device_id;
  return !!device && Object.entries(hass?.entities ?? {}).some(([id, entry]) => entry?.device_id === device && tileKind(id) === "device_tracker");
}

/** What opens something, by name (`_OPENS` in live_pages_more.py). */
const OPENS = ["unlock", "open", "garage", "gate", "door", "lock", "disarm", "alarm"];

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

/** kWh the home's battery holds by the Energy settings, for a tile of its
 * charge; undefined for another battery of the home. `power` is what the tile
 * has for its power in and out. */
export function liveHomeBatteryHolds(hass: HassLike | undefined, entityId: string, power: readonly string[], settings: LiveEnergySettings): number | undefined {
  const device = hass?.entities?.[entityId]?.device_id;
  const meters = [...settings.fromBattery, ...settings.toBattery, ...power.filter((id) => settings.rates.includes(id))];
  const isIts = settings.level === entityId || (!!device && meters.some((id) => hass?.entities?.[id]?.device_id === device));
  return isIts ? liveBatteryHolds(settings.sizes, (id) => liveEntityOf(hass, id)) : undefined;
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
const THINGS = ["fridge", "refrigerator", "freezer", "oven", "kettle", "printer", "grill", "water", "pool", "aquarium", "battery", "chip", "cpu", "processor", "outlet", "plug", "phone"];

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

/** Whether the face is offered today, by the home's own day. */
export function liveInSeasonOf(hass: HassLike | undefined, face: LiveFace, now?: Date): boolean {
  if (face.season === undefined) return true;
  const zone = (hass?.config as { time_zone?: unknown } | undefined)?.time_zone;
  return liveInSeason(face, typeof zone === "string" && zone !== "" ? zone : undefined, now);
}

// ── the ones with no entity ──────────────────────────────────────────────

const needsRoom = (face: LiveFace): boolean => face.set.some((option) => option.kind === "area" && option.needed === true);

/** Whether Add asks which room a face is for: it has to know it, or finds
 * nothing in the rest of the home (a nursery). The app has the same rule. */
export function liveAsksRoom(face: LiveFace): boolean {
  return needsRoom(face) || (face.set.some((option) => option.kind === "area") && !face.with.some((role) => role.find.includes("home") || role.find.includes("energy")));
}

/** The rooms such a face can be for: the areas with something for what it
 * shows first (a light, a shade), in the order of Home Assistant. For one that
 * can do without a room, something for any of it. */
export function liveRooms(hass: HassLike | undefined, face: LiveFace): { id: string; name: string }[] {
  const roles = face.with.filter((one) => one.find.includes("area")).slice(0, needsRoom(face) ? 1 : undefined);
  // The iPad's pane asks for nothing by itself: any room with something in it.
  const any = face.with.length === 0;
  const seen = roles.length === 0 && !any ? [] : entitiesWhere(hass, "seen", () => true);
  const things = any ? seen.map((one) => one.entity_id) : roles.flatMap((role) => liveRoleFound({ ...role, many: true, find: ["home"] }, { home: role.all === true ? entitiesWhere(hass, "all", () => true) : seen }));
  const filled = new Set(things.map((id) => liveAreaOf(hass, id)));
  return Object.entries(hass?.areas ?? {}).filter(([id]) => filled.has(id)).map(([id, area]) => ({ id, name: area?.name ?? id }));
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
    if (!device || !shows(hass, state.entity_id, "own")) continue;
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

/** Whether a face is of a car: what it needs first is only on a device that a
 * person has to name, by its battery or fuel sensor. Add then asks which car. */
export const liveAsksCar = (face: LiveFace): boolean => face.with.some((role) => role.role === "level" && role.needed && role.find.length === 1 && role.find[0] === "device");

/** Whether the home has something for a face with no entity to show: a scene,
 * a camera, a person. One that only a person fills (a heading) always has. */
export function liveFaceOffered(hass: HassLike | undefined, face: LiveFace): boolean {
  if (hass === undefined) return false;
  if (liveAsksCar(face)) return liveCars(hass).length > 0;
  if (liveAsksRoom(face)) return liveRooms(hass, face).length > 0;
  const needed = face.with.filter((role) => role.needed);
  // Not by what only goes with another: a light is no camera's, and the salt of
  // a water softener is no pool's. The app has the same rule.
  const whole = face.with.filter((role) => role.find.includes("home") || role.find.includes("energy"));
  const asked = needed.length > 0 ? needed : whole.length > 0 ? whole : face.with;
  const seen = entitiesWhere(hass, "seen", () => true);
  // What the person has to pick must be there to pick. Home Assistant calls
  // every tracker a diagnostic one by itself.
  if (asked.every((role) => role.find.every((where) => where === "ask"))) {
    return needed.every((role) => (role.domains.includes("device_tracker") ? entitiesWhere(hass, "all", () => true) : seen).some((entity) => liveRoleOffers(role, entity)));
  }
  const every = asked.some((role) => role.all) ? entitiesWhere(hass, "all", () => true) : seen;
  const there = (role: LiveRole) => liveRoleFound({ ...role, find: ["home"] }, { home: role.all ? every : seen }).length > 0;
  // Of what it needs all must be there: a dinner bell with no voice says nothing.
  return needed.length > 0 ? asked.every(there) : asked.some(there);
}

/** What Add tile offers of the faces with no entity, for this home. */
export interface LiveOffers {
  faces: ReadonlySet<string>;
  /** The rooms of each face that is for one. */
  rooms: ReadonlyMap<string, readonly { id: string; name: string }[]>;
  cars: readonly LiveCar[];
}

const offersOf = new WeakMap<object, { count: number; areas: unknown; off: string; offers: LiveOffers }>();

/** The offers, looked up again only when the home's devices or rooms changed,
 * not at every new state. */
export function liveOffers(hass: HassLike): LiveOffers {
  const count = Object.keys(hass.states).length;
  const key = hass.entities ?? hass.states;
  const held = offersOf.get(key);
  // A panel left open goes from one season to the next.
  const out = liveFacesWithoutEntity().filter((face) => !liveInSeasonOf(hass, face));
  const off = out.map((face) => face.id).join();
  if (held !== undefined && held.count === count && held.areas === hass.areas && held.off === off) return held.offers;
  const offers: LiveOffers = {
    faces: new Set(liveFacesWithoutEntity().filter((face) => !out.includes(face) && liveFaceOffered(hass, face)).map((face) => face.id)),
    rooms: new Map(liveFacesWithoutEntity().filter(liveAsksRoom).map((face) => [face.id, liveRooms(hass, face)])),
    cars: liveCars(hass),
  };
  offersOf.set(key, { count, areas: hass.areas, off, offers });
  return offers;
}
