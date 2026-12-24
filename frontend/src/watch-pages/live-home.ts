// What the live tiles' rules need to know of the home: an entity as they read
// it, the places a role is looked for (`reads.find` in live-tiles.json), and
// which entities a live tile needs that Home Assistant does not have. Read from
// the frontend's `hass`. Without any drawing.

import type { HassLike } from "../ha-api.js";
import { homeMapEntityAreaId } from "../home-map/devices-model.js";
import {
  LIVE_FACES,
  type LiveEntity,
  type LiveFace,
  type LiveFind,
  type LiveRole,
  isLiveEntityId,
  isLiveTile,
  liveFace,
  liveOption,
  liveRoleFound,
  liveTileFace,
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

/** Where a tile's roles are looked for. `energy` is left out: only Home
 * Assistant's Energy settings say it, which the panel does not read. */
export function livePlacesOf(hass: HassLike | undefined, tile: WatchPageTile, face: LiveFace): Partial<Record<LiveFind, LiveEntity[]>> {
  const entityId = tileEntityId(tile);
  const area = liveTileArea(hass, tile, face);
  const once = <T>(make: () => T): (() => T) => {
    let held: { value: T } | undefined;
    return () => (held ??= { value: make() }).value;
  };
  const device = once(() => liveBeside(hass, entityId));
  const inArea = once(() => (area === undefined ? [] : entitiesWhere(hass, false, (id) => id !== entityId && liveAreaOf(hass, id) === area)));
  const home = once(() => entitiesWhere(hass, false, (id) => id !== entityId));
  return { get device() { return device(); }, get area() { return inArea(); }, get home() { return home(); } };
}

/** The entities of a role on the tile: the picked ones, else what is found by
 * itself. */
export function liveRoleEntities(hass: HassLike | undefined, tile: WatchPageTile, face: LiveFace, role: LiveRole): { ids: string[]; picked: boolean } {
  const picked = readLive(tile).with[role.role];
  return picked !== undefined ? { ids: picked, picked: true } : { ids: liveRoleFound(role, livePlacesOf(hass, tile, face)), picked: false };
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
