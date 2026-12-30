// A click in Add a tile starts a device as the server does (`new-tiles.json`,
// which test_live_tiles.py reads too).

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { deviceOffer } from "../src/watch-pages/add-tile-devices.js";
import type { AddTileHost } from "../src/watch-pages/editor-host.js";
import type { WatchPage } from "../src/watch-pages/model.js";
import { newWatchTile } from "../src/watch-pages/tile-new.js";

interface Case { device: "iphone" | "watch"; entity?: { entity_id: string; state: string; attributes: Record<string, unknown> }; found?: unknown; tile: Record<string, unknown> }
const CASES = (JSON.parse(readFileSync(new URL("./fixtures-pages/live/new-tiles.json", import.meta.url), "utf8")) as { cases: Case[] }).cases;

describe("a click in Add a tile", () => {
  for (const one of CASES.filter((c) => c.entity !== undefined && c.found === undefined)) {
    it(`${one.entity!.entity_id} on ${one.device}`, () => {
      const page = { id: "P", name: "Den", items: [] } as unknown as WatchPage;
      const entity = one.entity!;
      const host = { hass: { states: { [entity.entity_id]: entity }, entities: {}, devices: {}, areas: {} }, page, device: one.device, uiState: new Map() } as unknown as AddTileHost;
      const made = newWatchTile(deviceOffer(host, { entityId: entity.entity_id, name: entity.entity_id } as Parameters<typeof deviceOffer>[1]).add(page), page) as Record<string, unknown>;
      for (const key of ["tileControl", "live", "colSpan", "rowSpan"]) expect(made[key], key).toEqual(one.tile[key]);
    });
  }
});
