// Add all in the Add list: which devices a room's adds, and all of them on the
// page in one step, each with an id and a name of its own.

import { describe, expect, it } from "vitest";

import type { AddTileViewHost } from "../src/watch-pages/add-tile-visit.js";
import { type AddMany, addMany, addTileView, addedHere } from "../src/watch-pages/add-tile-visit.js";
import { WATCH_ADD_MANY_FULL_TEXT, watchAddManyQuestion } from "../src/watch-pages/add-tile-list.js";
import { type AddRoom, watchAddRoomControls } from "../src/watch-pages/add-tile-rooms.js";
import { findWatchPage } from "../src/watch-pages/edit.js";
import { type WatchPagesDocument, tileEntityId, watchPageTiles } from "../src/watch-pages/model.js";

const row = (entityId: string) => ({ entityId, name: entityId, area: "Kitchen", kind: "" });

it("a room's Add all takes its controls that are not on the page, as a room page does", () => {
  const room = { id: "k", name: "Kitchen", rows: ["light.a", "light.on_page", "climate.c", "sensor.heat", "switch.led", "camera.door", "script.tidy", "lock.hidden"].map(row) } as unknown as AddRoom;
  const home = { entities: { "switch.led": { entity_id: "switch.led", entity_category: "config" }, "lock.hidden": { entity_id: "lock.hidden", hidden: true } } } as never;
  expect(watchAddRoomControls(room, home, new Set(["light.on_page"])).map((c) => c.entityId)).toEqual(["light.a", "climate.c", "script.tidy"]);
});

describe("several at once", () => {
  function stand(takes = true) {
    let document = { schemaVersion: 1, pages: [{ id: "P", name: "Home", items: [{ id: "T", entityId: "light.old", gridCol: 0, gridRow: 0, colSpan: 4, rowSpan: 2 }] }] } as unknown as WatchPagesDocument;
    let steps = 0;
    let selected: string | undefined;
    const host = {
      get document() { return document; }, get page() { return findWatchPage(document, "P")!; }, pageId: "P", uiState: new Map(), busy: false, hass: { states: {} },
      apply: (next: WatchPagesDocument) => { if (takes) { document = next; steps++; } return takes; },
      selectTile: (id: string) => { selected = id; }, requestUpdate: () => {},
    } as unknown as AddTileViewHost;
    const many: AddMany = { key: "all:k", label: "3 tiles", offers: ["light.a", "light.b", "light.c"].map((entityId) => ({
      key: entityId, label: entityId, said: `Added ${entityId}.`,
      // The name says how many tiles were there when it was made.
      add: (page) => ({ kind: "entity", entityId, friendlyName: `Lamp ${watchPageTiles(page!).length}` }),
    })) };
    return { host, many, tiles: () => watchPageTiles(host.page), steps: () => steps, selected: () => selected };
  }

  it("are one step, each made for the page with the ones before it", () => {
    const s = stand();
    const view = addTileView(s.host);
    expect(addMany(s.host, view, s.many)).toBe(true);
    expect(s.steps()).toBe(1);
    expect(s.tiles().map(tileEntityId)).toEqual(["light.old", "light.a", "light.b", "light.c"]);
    expect(s.tiles().slice(1).map((t) => t.customLabel)).toEqual(["Lamp 1", "Lamp 2", "Lamp 3"]);
    expect(new Set(s.tiles().map((t) => t.id)).size).toBe(4);
    expect(addedHere(s.host, view)).toHaveLength(3);
    expect(s.selected()).toBe(s.tiles()[3]!.id);
  });

  it("add none on a full screen, and say so", () => {
    const s = stand(false);
    const view = addTileView(s.host);
    expect(addMany(s.host, view, s.many)).toBe(false);
    expect(view.note?.text).toBe(WATCH_ADD_MANY_FULL_TEXT);
    expect(s.tiles()).toHaveLength(1);
  });

  // The search has one key: what was drawn for "lamp" is not what "fan" adds.
  it("are those of the search as it is now", () => {
    const s = stand();
    const view = addTileView(s.host);
    view.madeAll = { key: "all:k", offers: "light.x", document: s.host.document, all: { next: s.host.document, ids: ["X"], said: new Map() } };
    addMany(s.host, view, s.many);
    expect(s.tiles().map(tileEntityId)).toEqual(["light.old", "light.a", "light.b", "light.c"]);
  });

  it("ask with the count", () => expect(watchAddManyQuestion(31)).toBe("Add 31 tiles?"));
});
