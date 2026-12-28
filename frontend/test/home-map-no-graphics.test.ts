// A device with no 3D graphics: the picker's pictures stay out, and it is asked
// for them once, not once for every piece.

import { afterEach, expect, it, vi } from "vitest";
import { homeMapPieceThumb } from "../src/home-map/scene3d.js";
import { HOME_MAP_FURNITURE } from "../src/home-map/furniture.js";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("asks for 3D graphics once for the whole picker", async () => {
  let canvases = 0;
  const canvas = { style: {}, addEventListener: () => undefined, removeEventListener: () => undefined, getContext: () => null };
  vi.stubGlobal("document", { createElementNS: () => { canvases += 1; return canvas; } });
  const said = vi.spyOn(console, "error").mockImplementation(() => undefined);
  const ids = HOME_MAP_FURNITURE.pieces.slice(0, 20).map((piece) => piece.id);
  expect(await Promise.all(ids.map((id) => homeMapPieceThumb("http://home/furniture/", id)))).toEqual(ids.map(() => undefined));
  expect(await homeMapPieceThumb("http://home/furniture/", ids[0]!, { style: "oak" })).toBeUndefined();
  expect(canvases).toBe(1);
  expect(said).toHaveBeenCalledTimes(1);
});
