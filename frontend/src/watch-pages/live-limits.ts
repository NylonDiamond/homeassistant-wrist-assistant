// What the `live` object of a tile may hold. The integration checks the same
// on a save (`_check_live` in watch_config_store.py, whose numbers are
// `LIVE_MAX_BYTES`, `LIVE_MAX_LIST` and `LIVE_MAX_TEXT` in const.py): over a limit is refused,
// never cut.

import { LIVE_KEY } from "./live-tiles.js";
import { type WatchPageTile, isJsonObject } from "./model.js";

export const LIVE_MAX_BYTES = 32 * 1024;
export const LIVE_MAX_LIST = 500;
export const LIVE_MAX_TEXT = 500;

const isStrings = (value: unknown): boolean => Array.isArray(value) && value.every((one) => typeof one === "string");

function depth(value: unknown): number {
  const inside = Array.isArray(value) ? value : isJsonObject(value) ? Object.values(value) : undefined;
  return inside === undefined ? 0 : 1 + Math.max(0, ...inside.map(depth));
}

/** Why a tile's `live` cannot be saved, one line each, or none. */
export function liveTileProblems(tile: WatchPageTile): string[] {
  const out: string[] = [];
  const live = tile[LIVE_KEY];
  // Null is nothing changed, as the integration reads it.
  if (live === undefined || live === null) return out;
  if (!isJsonObject(live)) return ["live must be an object"];
  const bytes = new TextEncoder().encode(JSON.stringify(live)).length;
  if (bytes > LIVE_MAX_BYTES) out.push(`The live tile holds ${bytes} bytes; the most is ${LIVE_MAX_BYTES}. Pick fewer devices.`);
  if (live.face !== undefined && live.face !== null && typeof live.face !== "string") out.push("live.face must be a name");
  for (const part of ["with", "set"] as const) {
    const held = live[part];
    if (held === undefined || held === null) continue;
    if (!isJsonObject(held)) { out.push(`live.${part} must be an object`); continue; }
    for (const [key, value] of Object.entries(held)) {
      const single = typeof value === "string" || (part === "set" && (typeof value === "number" || typeof value === "boolean"));
      if (value !== null && !single && !isStrings(value)) out.push(`live.${part}.${key} has a value no live tile reads`);
      // The text itself is not repeated: it can be a password.
      if ((Array.isArray(value) ? value : [value]).some((one) => typeof one === "string" && [...one].length > LIVE_MAX_TEXT)) out.push(`live.${part}.${key} has a text over ${LIVE_MAX_TEXT} characters`);
      if (Array.isArray(value) && value.length > LIVE_MAX_LIST) out.push(`live.${part}.${key} has ${value.length} values; the most is ${LIVE_MAX_LIST}`);
    }
  }
  for (const [key, value] of Object.entries(live)) {
    if (key !== "face" && key !== "with" && key !== "set" && depth(value) > 2) out.push(`live.${key} is too deep`);
  }
  return out;
}
