// Sizes, words and small helpers that more than one part of the page editor
// uses (`page-editor.ts` and the `editor-*.ts` modules that draw parts of it).

import { type DevicePlatform, platformNoun, platformNounTitle } from "../device-platform.js";
import type { WatchPage, WatchPageLayout, WatchPageTile, WatchScreen } from "./model.js";
import type { PhonePagesLayout } from "../phone-frame.js";
import type { WatchPagesNote } from "./save-note.js";
import { type TileArrange, encodeTileArrange } from "./one-look/arrange.js";

export const IS_MAC = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/** The key that keeps sizes while a tile is dragged, as this computer names it. */
export const OPTION_KEY = IS_MAC ? "Option" : "Alt";

/** A tile drawn large in the settings is never past this scale, so a small
 * tile does not read as a big one. */
export const HEAD_TILE_MAX_SCALE = 3;

/** The watch's band stubs on the stage, each as a share of its screen's width. */
export const WATCH_BAND_RATIO = 0.1;

/** How long a section gone to from the head (a fact, a part of its tile,
 * Hide, Change) keeps its amber wash, ms. */
export const FIND_FLASH_MS = 1100;

export type Note = WatchPagesNote;

/** "watch", "iPhone" or "phone", as a sentence names the kind of device.
 * `phone` is the phone the editor draws: an iPhone unless the device on show
 * is an Android phone. */
export function screenWord(screen: WatchScreen, phone?: DevicePlatform | null): string {
  return screen === "watch" ? "watch" : platformNoun(phone === "android" ? "android" : "ios");
}

/** "Watch", "iPhone" or "Phone", as a title starts. */
export function screenTitleWord(screen: WatchScreen, phone?: DevicePlatform | null): string {
  return screen === "watch" ? "Watch" : platformNounTitle(phone === "android" ? "android" : "ios");
}

/** The title over a device's layout settings, after its icon: the devices
 * that show the page ("Jesse's Watch, Chen's Watch"), or the kind while none
 * does. */
export function screenTitleText(screen: WatchScreen, names: readonly string[], phone?: DevicePlatform | null): string {
  return names.length === 0 ? screenTitleWord(screen, phone) : names.join(", ");
}

/** The selected tile as the stage draws it, for the inspector's large tiles
 * (`selectedTilePicture`). */
export interface SelectedTilePicture {
  readonly kind: WatchScreen;
  readonly shown: WatchPage;
  readonly screen: { width: number; height: number };
  readonly phone: PhonePagesLayout | undefined;
  readonly appVersion: string | null | undefined;
  readonly layout: WatchPageLayout;
  readonly placed: WatchPageLayout["tiles"][number];
  /** The tile to draw, with any choice being tried. */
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
