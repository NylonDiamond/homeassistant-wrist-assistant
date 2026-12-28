// Setting and taking away one key of a stored object, for every document the
// panel edits (pages, menus, status pages, voice, HTTP actions). A key keeps
// its place and unknown keys stay, so an edit changes nothing else.

import { sameWatchPagesJson } from "./merge.js";
import type { JsonObject } from "./model.js";

/** Set a key in place, also one named `__proto__`. */
export function putKey(object: JsonObject, key: string, value: unknown): void {
  if (key === "__proto__") Object.defineProperty(object, key, { value, enumerable: true, writable: true, configurable: true });
  else object[key] = value;
}

/** `object` with `key` set. A key it holds keeps its place; a new key goes at
 * its sorted place, as the phone's sorted-key encoder writes it. The object
 * itself when the value is the same JSON. */
export function withKey(object: JsonObject, key: string, value: unknown): JsonObject {
  if (Object.hasOwn(object, key)) {
    if (sameWatchPagesJson(object[key], value) && typeof object[key] === typeof value) return object;
    const out: JsonObject = {};
    for (const k of Object.keys(object)) putKey(out, k, k === key ? value : object[k]);
    return out;
  }
  const out: JsonObject = {};
  let placed = false;
  for (const k of Object.keys(object)) {
    if (!placed && k > key) {
      putKey(out, key, value);
      placed = true;
    }
    putKey(out, k, object[k]);
  }
  if (!placed) putKey(out, key, value);
  return out;
}

/** `object` without `key`, or the object itself when it has none. */
export function withoutKey(object: JsonObject, key: string): JsonObject {
  if (!Object.hasOwn(object, key)) return object;
  const out: JsonObject = {};
  for (const k of Object.keys(object)) if (k !== key) putKey(out, k, object[k]);
  return out;
}
