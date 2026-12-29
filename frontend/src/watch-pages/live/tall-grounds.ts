// The tall drawing of a face that is older than it: the weather, the calendar
// and the grill as the big tile on top of a page. The drawings come with a board
// of the newer looks (`looks/grounds-tall.ts`), so the first load has only this:
// from which size on a tile is the tall one. Until they came the older drawing
// stands there.

import type { LiveBox, LiveDraw, LivePicture, LiveStill } from "./kit.js";
import { loadLooks } from "./looks/index.js";

export type TallFace = "weather" | "calendar" | "grill";

/** The board that brings them. */
const BOARD = 59;
/** From this height on, for a phone and a watch, as in the app. */
const FROM: Readonly<Record<TallFace, readonly [phone: number, watch: number]>> = { weather: [268, 118], calendar: [238, 118], grill: [268, 136] };
const drawings = new Map<TallFace, LiveStill>();

export const giveTall = (face: TallFace, still: LiveStill): void => void drawings.set(face, still);
export const isTall = (face: TallFace, b: Pick<LiveBox, "watch" | "w" | "h">): boolean => b.w > (b.watch ? 150 : 260) && b.h >= FROM[face][b.watch ? 1 : 0];

/** The tall drawing where the tile is one; undefined for the older one. */
export function tallOf(face: TallFace, t: LiveDraw): LivePicture | undefined {
  if (!isTall(face, t.box)) return undefined;
  const still = drawings.get(face);
  if (still === undefined) void loadLooks(BOARD);
  return still?.(t);
}
