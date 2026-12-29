// What a copy of a page says of the devices whose app is too old for its live
// tiles, its newer looks or its style.

import { describe, expect, it } from "vitest";
import type { LinkDevice } from "../src/watch-pages/devices.js";
import type { WatchPage } from "../src/watch-pages/model.js";
import { type NewPageContext, type NewPageForm, newPageForm, newPageOffLines } from "../src/watch-pages/new-page-sheet.js";
import { pageShareText } from "../src/watch-pages/page-share.js";
import { liveFace } from "../src/watch-pages/live-tiles.js";
import { copyOffLines } from "../src/watch-pages/ready-pages.js";

const device = (name: string, appVersion: string, appBuild: string): LinkDevice => ({ ownerId: name, name, kind: "iphone", appVersion, appBuild });
const NOW = device("New iPhone", "3.3.0", "7");
const BEFORE = device("Old iPhone", "3.3.0", "6");
const LONG_AGO = device("Den iPhone", "3.2.0", "1");
const page = (face: string | undefined, more: Record<string, unknown> = {}): WatchPage => ({
  id: "P", name: "Home", ...more,
  items: [{ id: "T", entityId: "light.a", gridCol: 0, gridRow: 0, colSpan: 6, rowSpan: 6, ...(face === undefined ? {} : { tileControl: "live", live: { face } }) }],
}) as WatchPage;

describe("a page on its way to another device", () => {
  it("says nothing where every app draws all of it", () => {
    expect(copyOffLines(page("waxcandle", { dress: "paper" }), [NOW])).toEqual([]);
    expect(copyOffLines(page(undefined), [LONG_AGO])).toEqual([]);
    expect(copyOffLines(page("light"), [BEFORE])).toEqual([]);
  });

  it("says a line for each reason, with the devices it is about", () => {
    expect(copyOffLines(page("light"), [NOW, LONG_AGO])).toEqual(["Den iPhone needs HouseLit 3.3 for live tiles. Live tiles are buttons there."]);
    expect(copyOffLines(page("waxcandle"), [NOW, BEFORE])).toEqual(["Old iPhone needs a newer HouseLit for the newer looks. Those tiles are buttons there."]);
    expect(copyOffLines(page(undefined, { dress: "paper" }), [BEFORE])).toEqual(["Old iPhone needs a newer HouseLit for the style. The app's own look is drawn there."]);
    expect(copyOffLines(page(undefined, { dress: "none" }), [BEFORE])).toEqual([]);
  });

  it("says it of the tiles for new subjects, to apps that draw the later looks", () => {
    const newest = device("Newest iPhone", "3.3.0", "10");
    const candle = liveFace("waxcandle")!, board = candle.board;
    candle.board = 53;
    try {
      expect(copyOffLines(page("waxcandle"), [newest])).toEqual([]);
      expect(copyOffLines(page("waxcandle"), [newest, NOW])).toEqual(["New iPhone needs a newer HouseLit for the newest tiles. Those tiles are buttons there."]);
      // One line for a device, whatever it lacks.
      expect(copyOffLines(page("waxcandle"), [BEFORE])).toEqual(["Old iPhone needs a newer HouseLit for the newer looks. Those tiles are buttons there."]);
      expect(copyOffLines(page("light"), [NOW])).toEqual([]);
    } finally {
      candle.board = board;
    }
  });

  it("is said for a new page made from another page or from shared text", () => {
    const ctx: NewPageContext = { pages: [{ id: "S", name: "Home", deviceKind: "iphone", item: page("waxcandle") } as unknown as NewPageContext["pages"][number]], devices: [NOW, BEFORE] };
    const form: NewPageForm = { ...newPageForm("Copy", [NOW.ownerId, BEFORE.ownerId]), kinds: "iphone" } as unknown as NewPageForm;
    const lines = ["Old iPhone needs a newer HouseLit for the newer looks. Those tiles are buttons there."];
    expect(newPageOffLines({ ...form, start: "page", fromPage: "S" }, ctx)).toEqual(lines);
    expect(newPageOffLines({ ...form, start: "shared", shared: pageShareText(page("waxcandle"), {}, "iphone") }, ctx)).toEqual(lines);
    expect(newPageOffLines({ ...form, start: "page", fromPage: "S", owners: [NOW.ownerId] }, ctx)).toEqual([]);
    expect(newPageOffLines({ ...form, start: "empty" }, ctx)).toEqual([]);
  });
});
