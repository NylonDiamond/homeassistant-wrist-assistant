// What the stills of the house's gear share (board 57): the pens of the mock
// (tiles/gear.js of docs/new-subjects-mocks-2026-12 in the app repo).

import { type LiveBox, f, rnd } from "./machines-kit.js";

export { type LiveBox, type LiveDraw, type LiveStill, art, artId, called, clamp, cut, f, given, goneCls, heard, isGone, lg, lh, mix, numberOf, rg, rnd, scene, times } from "./machines-kit.js";
export { growth, grown } from "../kit.js";
export type { LivePlain } from "../dress/plain.js";

/** Low: one line of things beside each other. Tiny: low and narrow, so only the
 * number stays. Flat: no room for a third line. */
export const isLow = (b: LiveBox): boolean => b.h < (b.watch ? 62 : 100);
export const isTiny = (b: LiveBox): boolean => isLow(b) && b.w < (b.watch ? 110 : 130);
export const isFlat = (b: LiveBox): boolean => b.h < (b.watch ? 90 : 130);
export const count = (n: number): string => Math.round(n).toLocaleString("en-US");
/** Many grains in one path. */
export const dots = (n: number, x: number, y: number, w: number, h: number, k: number): string => {
  let d = "";
  for (let i = 0; i < n; i++) d += `M${f(x + rnd(i * 3 + k) * w)} ${f(y + rnd(i * 5 + k + 0.4) * h)}h.01`;
  return d;
};
