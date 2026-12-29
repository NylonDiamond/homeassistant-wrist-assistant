// Every look a device's tile can have, in the order both Add a tile and "Works
// as" show them: its live tiles, the first one in front, then the plain ones
// (a button, a slider, two buttons). A person picks one by its picture
// (`tile-look-cards.ts`). Without any drawing.

import type { HassLike } from "../ha-api.js";
import { liveEntityOf, liveFoundRoles, liveInSeasonOf } from "./live-home.js";
import { LIVE_CONTROL, LIVE_FEELS, type LiveFeel, type LiveDevice, type LiveEntity, type LiveFace, type LiveOff, isLiveEntityId, liveFacesFor, liveIsLook, liveIsSubject, liveModernFace, liveRole, liveSizeFits, liveTileFace, readLive, setLiveFace, setLiveRole } from "./live-tiles.js";
import { type WatchPageTile, type WatchPagesDocument, tileEntityId, tileKind, watchPageTiles, watchPagesOf } from "./model.js";
import { sameWatchId } from "./edit.js";
import { moveNewSize } from "./page-moves.js";
import type { TileSize } from "./page-moving.js";
import { WATCH_TILE_CONTROL_ABSENT, setWatchTileControl, watchTileControl, watchTileControlFits, watchTileControlOffers } from "./tile-control-model.js";
import { watchTileControlHelp } from "./tile-settings-options.js";

export interface TileLook {
  /** The face's id, or `plain:` and what the tile is under the finger. */
  key: string;
  name: string;
  /** One line on what it does. */
  hint: string;
  /** Its value of `tileControl`. */
  control: string;
  /** The live tile it is; none for a plain one. */
  face?: LiveFace;
}

/** The two parts of the list. */
export interface TileLooks {
  live: readonly TileLook[];
  plain: readonly TileLook[];
}

/** The title over the plain ones. */
export const TILE_LOOKS_PLAIN = "Plain";

const plainKey = (control: string): string => `plain:${control}`;

export function liveLook(face: LiveFace): TileLook {
  return { key: face.id, name: face.name, hint: face.for, control: LIVE_CONTROL, face };
}

/** Every look of the entity's tile, the ones for another season left out. Both
 * lists are empty for one with a single way to be drawn: a tile that is for no
 * single entity, or a kind of its own. Without `later`, only what an app from
 * before the later looks draws, and without `subjects` what one from before the
 * tiles for new subjects does. */
export function tileLooksFor(hass: HassLike, entityId: string, later = true, subjects = true): TileLooks {
  if (isLiveEntityId(entityId)) return { live: [], plain: [] };
  const entity = liveEntityOf(hass, entityId);
  const faces = liveFacesFor(entity, liveFoundRoles(hass, entityId))
    .filter((face) => (later || !liveIsLook(face)) && (subjects || !liveIsSubject(face)) && liveInSeasonOf(hass, face));
  // The one a new tile starts as is in front.
  const start = faces[0] && liveModernFace(faces[0], entity);
  const live = byFeel((start !== undefined && faces.includes(start) ? [start, ...faces.filter((face) => face !== start)] : faces).map(liveLook));
  const offers = watchTileControlOffers({ entityId } as WatchPageTile, hass.states).filter((one) => one.value !== LIVE_CONTROL);
  const own = offers.length > 0 ? offers : live.length > 0 ? [{ value: WATCH_TILE_CONTROL_ABSENT, label: "Button" }] : [];
  const plain = own.map((one): TileLook => ({ key: plainKey(one.value), name: one.label, hint: watchTileControlHelp(tileKind(entityId), one.value), control: one.value }));
  return { live, plain };
}

/** Why some looks of the entity are not among them; undefined where none is
 * left out for an older app's sake. */
export function tileLooksNote(host: { hass: HassLike } & LiveOff, entityId: string): string | undefined {
  if (host.looksOff !== undefined || host.subjectsOff === undefined) return host.looksOff;
  return liveFacesFor(liveEntityOf(host.hass, entityId), liveFoundRoles(host.hass, entityId)).some(liveIsSubject) ? host.subjectsOff : undefined;
}

/** The device's first look, then the first of each other kind of look, then the
 * rest as the table has them: the few shown first are as unlike as can be. */
function byFeel(live: readonly TileLook[]): TileLook[] {
  const first = live[0];
  if (first === undefined) return [];
  const each = LIVE_FEELS.filter((feel) => feel !== first.face?.feel).flatMap((feel) => live.find((look) => look.face?.feel === feel) ?? []);
  const lead = [first, ...each];
  return [...lead, ...live.filter((look) => !lead.includes(look))];
}

/** How many live tiles show before All looks. */
export const TILE_LOOKS_FEW = 6;

/** Whether all of them are open, and which kind of look is picked there. */
export interface LooksOpen {
  all: boolean;
  feel?: LiveFeel | undefined;
}

export const TILE_LOOKS_CLOSED: LooksOpen = { all: false };

/** The names of the kinds of look, on the chips over all of them. */
export const TILE_LOOK_FEELS: Readonly<Record<LiveFeel, string>> = { clear: "Clear", real: "Real", fun: "Fun", scenic: "Scenic", numbers: "Numbers" };

/** The kinds of look there are among these, with how many of each. */
export function tileLookFeels(live: readonly TileLook[]): { feel: LiveFeel; label: string; count: number }[] {
  return LIVE_FEELS.map((feel) => ({ feel, label: TILE_LOOK_FEELS[feel], count: live.filter((look) => look.face?.feel === feel).length })).filter((one) => one.count > 0);
}

/** Whether there are more than show at first. */
export const tileLooksMany = (looks: TileLooks): boolean => looks.live.length > TILE_LOOKS_FEW;

/** The looks that show: the first few, the one in use always among them, or
 * all, or all of one kind. The plain ones are of no kind of look. */
export function tileLooksShown(looks: TileLooks, open: LooksOpen, on?: string): TileLooks {
  if (!tileLooksMany(looks)) return looks;
  if (open.all) {
    const live = open.feel === undefined ? [] : looks.live.filter((look) => look.face?.feel === open.feel);
    return live.length === 0 ? looks : { live, plain: [] };
  }
  const few = looks.live.slice(0, TILE_LOOKS_FEW);
  const used = few.some((look) => look.key === on) ? undefined : looks.live.find((look) => look.key === on);
  return { live: used === undefined ? few : [...few.slice(0, -1), used], plain: looks.plain };
}

/** The look a tile has now; undefined for a live tile this panel does not know. */
export function tileLookKey(tile: WatchPageTile, entity?: LiveEntity): string | undefined {
  return tile.tileControl === LIVE_CONTROL ? liveTileFace(tile, entity)?.id : plainKey(watchTileControl(tile));
}

/** The document with the tile in another look. What was picked for it and its
 * options stay where the new look has them too; what it does not know waits for
 * the way back. A role both have under one name but for other kinds is left to
 * be found again. */
export function withTileLook(hass: HassLike, document: WatchPagesDocument, pageId: string, tileId: string, look: TileLook): WatchPagesDocument {
  const page = watchPagesOf(document).find((one) => sameWatchId(one.id, pageId));
  const tile = page === undefined ? undefined : watchPageTiles(page).find((one) => sameWatchId(one.id, tileId));
  if (tile === undefined) return document;
  if (look.face === undefined) return setWatchTileControl(document, pageId, tileId, look.control);
  const entityId = tileEntityId(tile);
  let next = setLiveFace(document, pageId, tileId, look.face.id, liveEntityOf(hass, entityId), liveFoundRoles(hass, entityId));
  for (const [name, ids] of Object.entries(readLive(tile).with)) {
    const role = liveRole(look.face, name);
    if (role === undefined || ids.every((id) => role.domains.includes(tileKind(id)))) continue;
    const kept = ids.filter((id) => role.domains.includes(tileKind(id)));
    next = setLiveRole(next, pageId, tileId, role, kept.length === 0 ? null : kept);
  }
  return next;
}

/** The size a tile asks for in a look its own size is too small for: the one a
 * new tile of that look has. Undefined when it fits as it is. */
export function tileLookSize(look: TileLook, device: LiveDevice, tile: WatchPageTile): TileSize | undefined {
  const cols = Number(tile.colSpan) || 1, rows = Number(tile.rowSpan) || 1;
  if (look.face === undefined ? watchTileControlFits(look.control, cols, rows) : liveSizeFits(look.face, device, cols, rows)) return undefined;
  const size = tileLookFirst(look, device, tileKind(tileEntityId(tile)));
  return { id: String(tile.id ?? ""), cols: size.colSpan, rows: size.rowSpan };
}

/** How big a new tile of the look is. */
export function tileLookFirst(look: TileLook, device: LiveDevice, kind: string): { colSpan: number; rowSpan: number } {
  if (look.face !== undefined) {
    const [colSpan, rowSpan] = look.face.size[device].first;
    return { colSpan, rowSpan };
  }
  return moveNewSize({ id: "", kind, ...(look.control === WATCH_TILE_CONTROL_ABSENT ? {} : { control: look.control }) }, device);
}

/** The tile as its picture shows it: in the look, at the look's own size. */
export function tileInLook(hass: HassLike, tile: WatchPageTile, look: TileLook, device: LiveDevice): WatchPageTile {
  const id = typeof tile.id === "string" && tile.id !== "" ? tile.id : "T";
  const alone = { pages: [{ id: "P", items: [{ ...tile, id }] }] } as unknown as WatchPagesDocument;
  const made = watchPageTiles(watchPagesOf(withTileLook(hass, alone, "P", id, look))[0]!)[0]!;
  return { ...made, gridCol: 0, gridRow: 0, ...tileLookFirst(look, device, tileKind(tileEntityId(tile))) };
}

/** Whether a look is wide and low, so its picture takes two places of the grid. */
export function tileLookWide(look: TileLook, device: LiveDevice, kind: string): boolean {
  const { colSpan, rowSpan } = tileLookFirst(look, device, kind);
  return colSpan >= rowSpan * 1.9;
}

/** Whether a look is a whole iPhone's width and high too (a floor plan, a
 * list), so its picture takes two places and more height: in one place its
 * words are too small to read. */
export function tileLookBig(look: TileLook, device: LiveDevice, kind: string): boolean {
  return device === "iphone" && tileLookFirst(look, device, kind).colSpan > 9 && !tileLookWide(look, device, kind);
}
