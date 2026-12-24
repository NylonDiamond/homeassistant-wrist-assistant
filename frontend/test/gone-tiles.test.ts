// Tiles whose device Home Assistant does not have: which count, and which
// never do.

import { describe, expect, it } from "vitest";

import type { HassLike } from "../src/ha-api.js";
import { entityGone, goneLineText, goneTileIds } from "../src/watch-pages/gone-tiles.js";
import type { WatchPage } from "../src/watch-pages/model.js";

const state = (value: string) => ({ state: value, attributes: {} });
const home = (more: Record<string, unknown> = {}) => ({ states: { "light.here": state("on"), "light.away": state("unavailable"), "light.lost": state("unknown") }, entities: { "light.late": {} }, ...more }) as unknown as HassLike;

describe("a device that is gone", () => {
  it("is one Home Assistant has no state and no entry of", () => {
    expect(entityGone(home(), "light.deleted")).toBe(true);
    for (const id of ["light.here", "light.away", "light.lost", "light.late", "Light.Here"]) expect(entityGone(home(), id)).toBe(false);
  });

  it("is never one before the states came, while Home Assistant starts or with no connection", () => {
    expect(entityGone(undefined, "light.deleted")).toBe(false);
    for (const more of [{ states: {} }, { states: undefined }, { config: { state: "STARTING" } }, { config: { state: "NOT_RUNNING" } }, { connected: false }]) {
      expect(entityGone(home(more), "light.deleted")).toBe(false);
    }
    expect(entityGone(home({ config: { state: "RUNNING" }, connected: true }), "light.deleted")).toBe(true);
  });

  it("is never one of the app's own kinds", () => {
    const items = ["spacer.1", "divider.1", "page.X", "house.leaving", "template.1", "map.home", "macro.1", "", "light.deleted"].map((entityId, i) => ({ id: `T${i}`, entityId }));
    expect(goneTileIds(home(), { id: "P", items } as unknown as WatchPage)).toEqual(["T8"]);
  });

  it("is counted in words", () => {
    expect([goneLineText(1), goneLineText(2)]).toEqual(["1 tile is not in Home Assistant", "2 tiles are not in Home Assistant"]);
  });
});
