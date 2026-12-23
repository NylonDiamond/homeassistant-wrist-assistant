// Sizes, words and small helpers that more than one part of the page editor
// uses (`page-editor.ts` and the `editor-*.ts` modules that draw parts of it).

import type { WatchPageTile } from "./model.js";

/** How long a section gone to from the head (a fact, a part of its tile,
 * Hide, Change) keeps its amber wash, ms. */
export const FIND_FLASH_MS = 1100;

export function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

export function tileIdOf(tile: WatchPageTile): string {
  return typeof tile.id === "string" ? tile.id : "";
}
