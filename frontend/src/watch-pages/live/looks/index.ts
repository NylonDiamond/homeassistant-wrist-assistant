// The newer looks' stills, a file for each board of the mocks (the table's
// `board` 41 and on). None of them is in the first load: the first tile that
// wants a look of a board fetches that board, and every still that waited for
// it is drawn again.
//
// A board's file exports one family, `<board>Looks`: its stills by the face's
// id, and their CSS. Files beside it (`lights-more.ts`) are its own.

import type { LiveFamily } from "../kit.js";

/** By the table's `board`. */
export const LOOKS_BOARDS: Readonly<Record<number, () => Promise<LiveFamily>>> = {
  41: () => import("./lights.js").then((m) => m.lightsLooks),
  42: () => import("./doors.js").then((m) => m.doorsLooks),
  43: () => import("./climate.js").then((m) => m.climateLooks),
  44: () => import("./music.js").then((m) => m.musicLooks),
  45: () => import("./screens.js").then((m) => m.screensLooks),
  46: () => import("./people.js").then((m) => m.peopleLooks),
  47: () => import("./safety.js").then((m) => m.safetyLooks),
  48: () => import("./power.js").then((m) => m.powerLooks),
  49: () => import("./sky.js").then((m) => m.skyLooks),
  50: () => import("./time.js").then((m) => m.timeLooks),
  51: () => import("./machines.js").then((m) => m.machinesLooks),
  52: () => import("./any.js").then((m) => m.anyLooks),
  53: () => import("./play.js").then((m) => m.playLooks),
  54: () => import("./family.js").then((m) => m.familyLooks),
  55: () => import("./health.js").then((m) => m.healthLooks),
  56: () => import("./yard.js").then((m) => m.yardLooks),
  57: () => import("./gear.js").then((m) => m.gearLooks),
  58: () => import("./calm.js").then((m) => m.calmLooks),
  59: () => import("./grounds.js").then((m) => m.groundsLooks),
  60: () => import("./works.js").then((m) => m.worksLooks),
};

const loaded = new Map<number, LiveFamily>();
const loading = new Map<number, Promise<void>>();
const listeners = new Set<() => void>();

export const isLooksBoard = (board: number | null | undefined): board is number => typeof board === "number" && Object.hasOwn(LOOKS_BOARDS, board);

/** A board's family, once it is there. */
export const loadedLooks = (board: number | null | undefined): LiveFamily | undefined => (typeof board === "number" ? loaded.get(board) : undefined);

/** Fetches a board once. One that fails is asked for again by the next tile
 * that wants it. */
export function loadLooks(board: number): Promise<void> {
  const fetch = LOOKS_BOARDS[board];
  if (fetch === undefined || loaded.has(board)) return Promise.resolve();
  let run = loading.get(board);
  if (run === undefined) {
    run = fetch().then((family) => {
      loaded.set(board, family);
      for (const listener of [...listeners]) listener();
    }, () => undefined).finally(() => loading.delete(board));
    loading.set(board, run);
  }
  return run;
}

/** All of them: for a test, and a harness that draws them side by side. */
export const loadAllLooks = (): Promise<unknown> => Promise.all(Object.keys(LOOKS_BOARDS).map((board) => loadLooks(Number(board))));

/** Call `listener` when a board has come. Returns the way to stop. */
export function onLooks(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
