// The ready-made pages of live tiles Home Assistant lays out
// (`custom_components/wrist_assistant/live_pages.py`), against this panel's own
// table and Add tile. `tests/fixtures/live_pages/pages.json` is written by
// `tests/test_live_pages.py`.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { HassEntityState } from "../src/ha-api.js";
import { isLiveEntityId, isLiveTile, liveOption, liveRole, liveSizeFits, liveTileFace, readLive } from "../src/watch-pages/live-tiles.js";
import type { WatchPage, WatchPageTile } from "../src/watch-pages/model.js";
import { tileEntityId } from "../src/watch-pages/model.js";
import { dressReadyPage } from "../src/watch-pages/ready-page.js";

const REPO = join(__dirname, "..", "..");
const read = (...path: string[]) => readFileSync(join(REPO, ...path), "utf8");
type Kind = "iphone" | "watch" | "ipad";
type Both = Record<string, Partial<Record<Kind, WatchPage>>>;
const FIXTURE = JSON.parse(read("tests", "fixtures", "live_pages", "pages.json")) as {
  states: Record<string, HassEntityState>; pages: Both; rooms: Both; pad_pages: Both;
};
const PAGES = [FIXTURE.pages, FIXTURE.rooms, FIXTURE.pad_pages].flatMap((both) =>
  Object.entries(both).flatMap(([name, page]) => Object.entries(page).map(([kind, one]) => [`${name} ${kind}`, one] as [string, WatchPage])));

describe("the pages of live tiles", () => {
  it("are laid out by the panel's own table", () => {
    expect(read("custom_components", "wrist_assistant", "live_tiles.json"))
      .toBe(read("frontend", "src", "watch-pages", "live-tiles.json"));
    // Home Assistant leads for the faces only an iPad page has.
    expect(read("frontend", "src", "watch-pages", "pad-faces.json")).toBe(read("custom_components", "wrist_assistant", "pad_faces.json"));
  });

  it.each(PAGES)("%s keeps every tile when the panel dresses it", (_name, page) => {
    expect(dressReadyPage(page, { states: FIXTURE.states })).toEqual(page);
  });

  it.each(PAGES)("%s holds only tiles of the table, none under its face's smallest size", (name, page) => {
    const device = name.endsWith("watch") ? "watch" : "iphone";
    for (const tile of page.items as WatchPageTile[]) {
      if (name.endsWith("ipad") && tile.homeMapLive === true) continue;
      if (!isLiveTile(tile)) {
        // Words somebody wrote, and a script to run, are plain tiles.
        if (!["binary_sensor", "input_text", "script", "sensor"].includes(tileEntityId(tile).split(".")[0]!)) expect(tile.tileControl, tileEntityId(tile)).toBe("player");
        continue;
      }
      const id = tileEntityId(tile);
      const face = liveTileFace(tile, isLiveEntityId(id) ? undefined : { ...FIXTURE.states[id], entity_id: id });
      expect(face, id).toBeDefined();
      expect(liveSizeFits(face!, device, Number(tile.colSpan), Number(tile.rowSpan)), `${id} ${face!.id}`).toBe(true);
      const live = readLive(tile);
      expect(Object.keys(live.with).filter((role) => liveRole(face!, role) === undefined)).toEqual([]);
      expect(Object.keys(live.set).filter((key) => liveOption(face!, key) === undefined)).toEqual([]);
    }
  });
});
