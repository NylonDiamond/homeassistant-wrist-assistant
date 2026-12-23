// Sizes, words and small helpers that more than one part of the page editor
// uses (`page-editor.ts` and the `editor-*.ts` modules that draw parts of it).

import { type WatchPage, type WatchPageTile, isJsonObject, type WatchPageLayout, type WatchScreen, tileDrawsOn, watchScreenPage } from "./model.js";
import type { PhonePagesLayout } from "../phone-frame.js";
import type { WatchPagesNote } from "./save-note.js";
import { type TileArrange, encodeTileArrange } from "./one-look/arrange.js";

export const IS_MAC = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/** A tile drawn large in the settings is never past this scale, so a small
 * tile does not read as a big one. */
export const HEAD_TILE_MAX_SCALE = 3;

/** The watch's band stubs on the stage, each as a share of its screen's width. */
export const WATCH_BAND_RATIO = 0.1;

/** How long a section gone to from the head (a fact, a part of its tile,
 * Hide, Change) keeps its amber wash, ms. */
export const FIND_FLASH_MS = 1100;

export type Note = WatchPagesNote;

/** The page as one picture of the stage draws it: that screen's places in
 * the tile fields (`watchScreenPage`), and only the tiles on that screen, so
 * a kind the watch cannot draw is left out of the watch's picture (its chip
 * names it) on a page without `screens` too. A tile that needs no change is
 * the page's own object, so a click on one with no id still finds it. */
export function screenDrawnPage(page: WatchPage, screen: WatchScreen): WatchPage {
  const drawn = watchScreenPage(page, screen);
  if (!Array.isArray(drawn.items)) return drawn;
  const items = drawn.items.filter((raw) => !isJsonObject(raw) || tileDrawsOn(raw, screen));
  return items.length === drawn.items.length ? drawn : { ...drawn, items };
}

/** The selected tile in one picture of the stage, for the inspector's large
 * tiles (`selectedTilePicture`). */
export interface SelectedTilePicture {
  readonly kind: WatchScreen;
  /** The page with that screen's places in its tile fields. */
  readonly shown: WatchPage;
  readonly screen: { width: number; height: number };
  readonly phone: PhonePagesLayout | undefined;
  readonly appVersion: string | null | undefined;
  readonly layout: WatchPageLayout;
  readonly placed: WatchPageLayout["tiles"][number];
  /** The tile to draw: that screen's places, and any choice being tried. */
  readonly drawn: WatchPageTile;
}

/** `tile` drawn with `arrange` in place of its own (Default removes it). */
export function withArrange(tile: WatchPageTile, arrange: TileArrange | undefined): WatchPageTile {
  const out: WatchPageTile = { ...tile };
  const encoded = encodeTileArrange(arrange);
  if (encoded === undefined) delete out.arrange;
  else out.arrange = encoded;
  return out;
}

export function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

export function tileIdOf(tile: WatchPageTile): string {
  return typeof tile.id === "string" ? tile.id : "";
}

export const SAVING_TEXT = "Saving. Tiles and pages move again once the save is done.";

/** An empty page's line, beside its Add a tile button. */
export const NO_TILES_TEXT = "No tiles yet.";
