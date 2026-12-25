// Every look a device's tile can have, in the order both Add a tile and "Works
// as" show them: its live tiles, the first one in front, then the plain ones
// (a button, a slider, two buttons). A person picks one by its picture
// (`tile-look-cards.ts`). Without any drawing.

import type { HassLike } from "../ha-api.js";
import { liveEntityOf, liveFoundRoles } from "./live-home.js";
import { LIVE_CONTROL, type LiveDevice, type LiveEntity, type LiveFace, isLiveEntityId, liveFacesFor, liveRole, liveSizeFits, liveTileFace, readLive, setLiveFace, setLiveRole } from "./live-tiles.js";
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

/** Every look of the entity's tile. Both lists are empty for one with a single
 * way to be drawn: a tile that is for no single entity, or a kind of its own. */
export function tileLooksFor(hass: HassLike, entityId: string): TileLooks {
  if (isLiveEntityId(entityId)) return { live: [], plain: [] };
  const live = liveFacesFor(liveEntityOf(hass, entityId), liveFoundRoles(hass, entityId)).map(liveLook);
  const offers = watchTileControlOffers({ entityId } as WatchPageTile, hass.states).filter((one) => one.value !== LIVE_CONTROL);
  const own = offers.length > 0 ? offers : live.length > 0 ? [{ value: WATCH_TILE_CONTROL_ABSENT, label: "Button" }] : [];
  const plain = own.map((one): TileLook => ({ key: plainKey(one.value), name: one.label, hint: watchTileControlHelp(tileKind(entityId), one.value), control: one.value }));
  return { live, plain };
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
