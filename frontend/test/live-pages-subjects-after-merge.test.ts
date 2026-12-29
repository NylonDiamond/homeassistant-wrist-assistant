// The six pages of the new subjects (`live_pages_subjects.py`), as far as only
// the table with every new face can tell. Until all of them are there these
// tests are skipped, and the skipped one names those that are not. Then
// `PAGES_THAT_WAIT` is empty and the tests of all pages hold these too.

import { describe, expect, it } from "vitest";
import raw from "../src/watch-pages/live-tiles.json";
import { LIVE_PAGES, liveFace, liveIsSubject, liveNeedHolds, livePage } from "../src/watch-pages/live-tiles.js";
import { READY_GROUPS, readyGroupOf, readyNeedsSubjects } from "../src/watch-pages/ready-pages.js";
import { FACES_THAT_WAIT, PAGES_THAT_WAIT } from "./live-subject-faces.js";

const pages = LIVE_PAGES.filter((page) => readyNeedsSubjects(page.id));

describe.skipIf(FACES_THAT_WAIT.length > 0)(`the six pages, once the table has ${FACES_THAT_WAIT.join(", ") || "every face"}`, () => {
  it("name faces that are there", () => {
    expect(PAGES_THAT_WAIT.size).toBe(0);
    for (const page of pages) for (const id of [...page.faces.iphone, ...page.faces.watch]) expect(liveFace(id) !== undefined || id in raw.plain, `${page.id} ${id}`).toBe(true);
  });

  it("each show at least one tile of a new subject", () => {
    for (const page of pages) for (const ids of [page.faces.iphone, page.faces.watch]) {
      expect(ids.some((id) => { const face = liveFace(id); return face !== undefined && liveIsSubject(face); }), page.id).toBe(true);
    }
  });
});

describe("the six pages", () => {
  const nothing = { entities: [], rooms: 0, energy: false, devices: [] };
  const holds = (id: string, home: Partial<Parameters<typeof liveNeedHolds>[1]>) => livePage(id)!.needs.every((need) => liveNeedHolds(need, { ...nothing, ...home }));

  it("stand in a group that is there", () => {
    expect(pages).toHaveLength(6);
    expect(pages.filter((page) => !READY_GROUPS.some(({ key }) => key === readyGroupOf({ kind: page.id })))).toEqual([]);
  });

  it("of the family book are ready as soon as Home Assistant keeps one", () => {
    expect(["chores", "health", "baby"].map((id) => [holds(id, {}), holds(id, { book: true })])).toEqual([[false, true], [false, true], [false, true]]);
  });

  it("know a team by what its sensor says, not by its name", () => {
    const sensor = (attributes: Record<string, unknown>) => ({ entities: [{ entity_id: "sensor.broncos", state: "PRE", attributes: { friendly_name: "Broncos", ...attributes } }] });
    expect(holds("gameday", sensor({}))).toBe(false);
    expect(holds("gameday", sensor({ team_abbr: "DEN" }))).toBe(false);
    expect(holds("gameday", sensor({ team_abbr: "DEN", opponent_abbr: "KC", date: "2026-12-29T18:15Z" }))).toBe(true);
  });
});
