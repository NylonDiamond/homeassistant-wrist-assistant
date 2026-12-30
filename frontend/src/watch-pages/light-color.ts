// Whether a light's tile is drawn in the color its light has now, or always in
// its own (`followsLight` in the tile). The light's own live tile and the
// simple tile have the choice; the others draw the lamp itself. A tile that
// does not say it is what it was before there was a choice. The iPhone has the
// same rules (`PageEditLightColor`). Without any drawing.

import type { HassEntityState } from "../ha-api.js";
import type { LiveEntity } from "./live-tiles.js";
import { isLiveTile, liveTileFace } from "./live-tiles.js";
import { type Rgb, kelvinRgb } from "./live/kit.js";
import { type WatchPageTile, tileEntityId, tileKind } from "./model.js";
import { ONE_LOOK_AMBER, oneLookColourStops, oneLookHex } from "./one-look/colour.js";

export const FOLLOWS_LIGHT_KEY = "followsLight";
/** The live tile that has the choice. */
const FACE = "light";

const COLOR_MODES: ReadonlySet<string> = new Set(["hs", "rgb", "rgbw", "rgbww", "xy"]);

const isLight = (tile: WatchPageTile): boolean => tileKind(tileEntityId(tile)) === "light";

/** Whether the tile, as it is drawn, has the choice. */
export function lightColorOffered(tile: WatchPageTile, entity?: LiveEntity): boolean {
  return isLight(tile) && (!isLiveTile(tile) || liveTileFace(tile, entity)?.id === FACE);
}

/** Whether it follows its light. */
export function followsLight(tile: WatchPageTile): boolean {
  const said = tile[FOLLOWS_LIGHT_KEY];
  return typeof said === "boolean" ? said : isLiveTile(tile);
}

/** Whether a live tile of a light that becomes a simple one starts to follow
 * it: where nothing says yet whether it does. */
export function becomesFollowing(tile: WatchPageTile): boolean {
  return isLight(tile) && isLiveTile(tile) && tile[FOLLOWS_LIGHT_KEY] === undefined;
}

/** The color a person gave the light's own live tile, which it keeps whatever
 * the light's is; undefined for one that follows its light. Of a gradient it is
 * the first color, and amber where the tile has none. */
export function keptLightColor(tile: WatchPageTile, face: string): Rgb | undefined {
  return face === FACE && tile[FOLLOWS_LIGHT_KEY] === false ? (oneLookColourStops(tile.color)?.[0] ?? ONE_LOOK_AMBER) : undefined;
}

/** What a light with a color or a warmth is in the pictures of a lit page, whose
 * made up state says neither (`allOnEntity`): the warm white its own live tile
 * is drawn in there too. */
const EXAMPLE_KELVIN = 2700;

/** The color a light has now, as `#RRGGBB`; undefined while it is off or says
 * none. */
export function lightColorNow(entity: LiveEntity | HassEntityState | undefined): string | undefined {
  if (entity?.state !== "on") return undefined;
  const { color_mode: mode, rgb_color: rgb, color_temp_kelvin: kelvin, supported_color_modes: modes } = (entity.attributes ?? {}) as Record<string, unknown>;
  if (mode === undefined && Array.isArray(modes) && modes.some((m) => m === "color_temp" || COLOR_MODES.has(String(m)))) return oneLookHex(kelvinRgb(EXAMPLE_KELVIN));
  if (COLOR_MODES.has(String(mode))) {
    if (!Array.isArray(rgb) || rgb.length !== 3 || !rgb.every((c) => typeof c === "number")) return undefined;
    return oneLookHex(rgb as unknown as Rgb);
  }
  return mode === "color_temp" && typeof kelvin === "number" && kelvin > 0 ? oneLookHex(kelvinRgb(kelvin)) : undefined;
}

/** A plain light tile that follows its light, in the color the light has now. So
 * is the light's own live tile where it is too small for its face and is drawn
 * as a plain one.
 * It keeps its own while the light says none, and so does every other tile. */
export function tileInLightColor(tile: WatchPageTile, states: Readonly<Record<string, LiveEntity | HassEntityState>> | undefined): WatchPageTile {
  const id = tileEntityId(tile);
  if (!isLight(tile) || states === undefined || !Object.hasOwn(states, id)) return tile;
  const said = tile[FOLLOWS_LIGHT_KEY];
  if (said !== true && (said !== undefined || !isLiveTile(tile) || liveTileFace(tile, states[id])?.id !== FACE)) return tile;
  const color = lightColorNow(states[id]);
  return color === undefined ? tile : { ...tile, color };
}
