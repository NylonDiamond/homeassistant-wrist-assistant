// Every look a device's tile can have: its live tiles, the first one in front,
// then the plain ones (a button, a slider, two buttons). A person picks one by
// its picture (`tile-look-cards.ts`), under the titles of `look-groups.ts`.
// Without any drawing.

import type { HassLike } from "../ha-api.js";
import { FOLLOWS_LIGHT_KEY, becomesFollowing } from "./light-color.js";
import { liveEntityOf, liveFoundRoles } from "./live-home.js";
import { LIVE_CONTROL, LIVE_FEELS, PAD_FACES, type LiveDevice, type LiveEntity, type LiveFace, type LiveOff, isLiveEntityId, liveFaceFits, liveFacesFor, liveIsLook, liveIsSubject, liveModernFace, liveRole, liveSizeFits, liveTileFace, readLive, setLiveFace, setLiveRole } from "./live-tiles.js";
import { type WatchPageTile, type WatchPagesDocument, tileEntityId, tileKind, watchPageTiles, watchPagesOf } from "./model.js";
import { sameWatchId } from "./edit.js";
import { OWN_DESIGN } from "./look-does.js";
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
  /** The whole style it is drawn in; none is the page's. */
  dress?: string;
}

/** The two parts of the list. */
export interface TileLooks {
  live: readonly TileLook[];
  plain: readonly TileLook[];
}

const plainKey = (control: string): string => `plain:${control}`;

export function liveLook(face: LiveFace): TileLook {
  return { key: face.id, name: face.name, hint: face.for, control: LIVE_CONTROL, face };
}

/** Every look of the entity's tile. Both
 * lists are empty for one with a single way to be drawn: a tile that is for no
 * single entity, or a kind of its own. Without `later`, only what an app from
 * before the later looks draws, and without `subjects` what one from before the
 * tiles for new subjects does. With `pad`, for an iPad's page, also those only
 * such a page has, right behind the first. */
export function tileLooksFor(hass: HassLike, entityId: string, later = true, subjects = true, pad = false): TileLooks {
  if (isLiveEntityId(entityId)) return { live: [], plain: [] };
  const entity = liveEntityOf(hass, entityId);
  const faces = liveFacesFor(entity, liveFoundRoles(hass, entityId))
    .filter((face) => (later || !liveIsLook(face)) && (subjects || !liveIsSubject(face)));
  // The one a new tile starts as is in front.
  const start = faces[0] && liveModernFace(faces[0], entity);
  const ofPad = pad ? PAD_FACES.filter((face) => liveFaceFits(face, entity)).map(liveLook) : [];
  const [lead, ...rest] = byFeel((start !== undefined && faces.includes(start) ? [start, ...faces.filter((face) => face !== start)] : faces).map(liveLook));
  const live = lead === undefined ? ofPad : [lead, ...ofPad, ...rest];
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
  // The Solid tile is drawn at any size: one with no room for its level is a
  // button that slides.
  if (look.name === OWN_DESIGN) return undefined;
  if (look.face === undefined ? watchTileControlFits(look.control, cols, rows) : liveSizeFits(look.face, device, cols, rows)) return undefined;
  const size = tileLookFirst(look, device, tileKind(tileEntityId(tile)));
  return { id: String(tile.id ?? ""), cols: size.colSpan, rows: size.rowSpan, whole: true };
}

/** The other sizes several tiles of one size can all take in a look, the
 * nearest to what they have first. None where they differ to begin with. */
export function tileLookSizesInstead(look: TileLook, device: LiveDevice, tiles: readonly WatchPageTile[]): (readonly [number, number])[] {
  const { face } = look, cols = Number(tiles[0]?.colSpan) || 1, rows = Number(tiles[0]?.rowSpan) || 1;
  if (face === undefined || tiles.length < 2 || !tiles.every((t) => Number(t.colSpan) === cols && Number(t.rowSpan) === rows)) return [];
  const { first, drawn } = face.size[device];
  const near = [...drawn].map(([c, r]) => [c, r] as const).sort((a, z) => Math.abs(a[0] - cols) - Math.abs(z[0] - cols));
  return [[cols, first[1]] as const, ...near].filter(([c, r]) => liveSizeFits(face, device, c, r));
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
  // A button and a slider are both the Solid tile: it stays the one it is.
  if (look.name === OWN_DESIGN && typeof tile.id === "string" && [WATCH_TILE_CONTROL_ABSENT, "slider"].includes(watchTileControl(tile)) && tile.tileControl !== LIVE_CONTROL) look = { ...look, control: watchTileControl(tile) };
  const alone = { pages: [{ id: "P", items: [{ ...tile, id }] }] } as unknown as WatchPagesDocument;
  const made = watchPageTiles(watchPagesOf(withTileLook(hass, alone, "P", id, look))[0]!)[0]!;
  return { ...made, ...(look.name === OWN_DESIGN && becomesFollowing(tile) ? { [FOLLOWS_LIGHT_KEY]: true } : {}), gridCol: 0, gridRow: 0, ...tileLookFirst(look, device, tileKind(tileEntityId(tile))) };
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
