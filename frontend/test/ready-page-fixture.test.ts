// The ready-made Room and Music pages Home Assistant lays out
// (`custom_components/wrist_assistant/ready_page.py`), against this panel's
// own Add tile. `tests/fixtures/ready_page/ready_page.json` is written by
// `tests/test_ready_page.py`.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { HassEntityState } from "../src/ha-api.js";
import { newWatchPage } from "../src/watch-pages/edit.js";
import { type WatchPage, type WatchPageTile, tileEntityId, tileKind } from "../src/watch-pages/model.js";
import { dressReadyPage } from "../src/watch-pages/ready-page.js";
import { watchTileControl, watchTileControlFits } from "../src/watch-pages/tile-control-model.js";
import { newWatchAppTile, newWatchEntityTile, watchEntityAddFromHass } from "../src/watch-pages/tile-new.js";

const FIXTURE = JSON.parse(readFileSync(join(__dirname, "..", "..", "tests", "fixtures", "ready_page", "ready_page.json"), "utf8")) as {
  states: Record<string, HassEntityState>; room: WatchPage; music: WatchPage;
};
const view = { states: FIXTURE.states };
const PLACE = new Set(["id", "gridCol", "gridRow", "colSpan", "rowSpan", "customLabel", "tileControl"]);
const own = (tile: WatchPageTile) => Object.fromEntries(Object.entries(tile).filter(([key]) => !PLACE.has(key)));

describe("a ready-made page", () => {
  it("is a new page's keys, and a control in it is one its tile has and has room for", () => {
    for (const page of [FIXTURE.room, FIXTURE.music]) {
      const fresh = newWatchPage(String(page.id), String(page.name)) as Record<string, unknown>;
      const { switcherIcon, ...plain } = page as Record<string, unknown>;
      expect(typeof switcherIcon).toBe("string");
      expect({ ...plain, items: [] }).toEqual({ ...fresh, items: [] });
      for (const tile of page.items as WatchPageTile[]) {
        expect(watchTileControl(tile), tileEntityId(tile)).toBe(tile.tileControl ?? "button");
        expect(watchTileControlFits(watchTileControl(tile), Number(tile.colSpan), Number(tile.rowSpan)), tileEntityId(tile)).toBe(true);
      }
    }
  });

  it("holds each entity's tile as Add tile makes it", () => {
    for (const page of [FIXTURE.room, FIXTURE.music]) {
      for (const tile of page.items as WatchPageTile[]) {
        if (!Object.hasOwn(FIXTURE.states, tileEntityId(tile))) continue;
        const added = newWatchEntityTile(watchEntityAddFromHass(view, tileEntityId(tile)), page);
        expect(own(tile), tileEntityId(tile)).toEqual(own(added));
      }
    }
  });

  it("holds the hub's and the template's tiles with the keys Add tile gives them", () => {
    for (const tile of [...FIXTURE.room.items as WatchPageTile[], ...FIXTURE.music.items as WatchPageTile[]]) {
      const kind = tileKind(tileEntityId(tile));
      if (kind !== "music_hub" && kind !== "template") continue;
      const added = newWatchAppTile(kind === "template" ? "template" : "musicHub");
      const keys = Object.keys(own(tile)).filter((key) => key !== "templateTaps").sort();
      expect(keys).toEqual(Object.keys(own(added)).sort());
    }
  });

  it("keeps the layout when the panel dresses it", () => {
    const dressed = dressReadyPage(FIXTURE.room, view);
    expect(dressed).toEqual(FIXTURE.room);
  });
});
