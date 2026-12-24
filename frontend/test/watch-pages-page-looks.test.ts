// The looks of a whole page against the shared cases
// (`fixtures-arrange/page-looks.json`), which the iPhone's editor runs too
// (`PageEditPageLook`): a page goes through some looks one after another, and
// after each one says which it wears, what its layers hold and how its tiles
// are drawn. To rewrite what is expected:
// WA_WRITE_ARRANGE_FIXTURES=1 npx vitest run test/watch-pages-page-looks.test.ts

import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import type { HassEntityState } from "../src/ha-api.js";
import { readyLookOf } from "../src/watch-pages/arrange-looks.js";
import { type WatchPage, type WatchPageTile, type WatchPagesDocument, watchPageTiles } from "../src/watch-pages/model.js";
import { type PageLook, pageLookChanges, pageLookOf, pageLooksOffered, withPageLook } from "../src/watch-pages/page-looks.js";
import { resolvePageStyles, resolveTileStyles } from "../src/watch-pages/page-styles.js";
import { watchTileControl } from "../src/watch-pages/tile-control-model.js";

interface Drawn { control: string; layout: string; edge: boolean; effect: string }
interface Step { look: PageLook; worn: PageLook | null; styles: unknown; own: Record<string, string[]>; tiles: Record<string, Drawn> }
interface Case { name: string; page: WatchPage; steps: Step[] }
const FILE = new URL("./fixtures-arrange/page-looks.json", import.meta.url);
const file = JSON.parse(readFileSync(FILE, "utf8")) as { version: number; cases: Case[] };

/** Every device of the cases can do what its kind can. */
const states = new Proxy({}, {
  get: (_t, id) => {
    const kind = String(id).split(".")[0]!;
    const attributes = kind === "light" ? { supported_color_modes: ["brightness"], brightness: 120 } : kind === "cover" ? { supported_features: 15, current_position: 50 }
      : kind === "fan" ? { supported_features: 1, percentage: 50 } : kind === "media_player" ? { supported_features: 4, volume_level: 0.4 } : {};
    return { entity_id: String(id), state: "on", attributes };
  },
}) as Record<string, HassEntityState>;

const documentOf = (page: WatchPage) => ({ schemaVersion: 1, pages: [page] }) as unknown as WatchPagesDocument;
const pageIn = (document: WatchPagesDocument) => (document.pages as WatchPage[])[0]!;
const drawn = (t: WatchPageTile): Drawn => ({
  control: watchTileControl(t), layout: readyLookOf(t.arrange)?.id ?? "own",
  edge: typeof t.borderStyle === "string" && t.borderStyle !== "none", effect: typeof t.tileAnimation === "string" ? t.tileAnimation : "none",
});
const read = (look: PageLook, page: WatchPage): Step => ({
  look, worn: pageLookOf(page, states) ?? null, styles: page.styles ?? null,
  own: Object.fromEntries(watchPageTiles(page).filter((t) => Array.isArray(t.own)).map((t) => [String(t.id), [...(t.own as string[])].sort()])),
  tiles: Object.fromEntries(watchPageTiles(resolvePageStyles(page)).map((t) => [String(t.id), drawn(t)])),
});

describe("the shared cases of a page's looks", () => {
  const cases = file.cases.map((c) => {
    let document = documentOf(c.page);
    const steps = c.steps.map(({ look }) => { document = withPageLook(document, String(c.page.id), look, states); return read(look, pageIn(document)); });
    return { ...c, steps };
  });
  if (process.env.WA_WRITE_ARRANGE_FIXTURES) writeFileSync(FILE, `${JSON.stringify({ ...file, cases }, null, 1)}\n`);
  for (const [i, c] of file.cases.entries()) it(c.name, () => expect(cases[i]!.steps).toEqual(c.steps));
});

describe("Cards, Big and Glow", () => {
  const PAGE = "P";
  const page = file.cases[0]!.page;
  const looked = (look: PageLook, from = documentOf(page)) => withPageLook(from, PAGE, look, states);
  const later = (d: WatchPagesDocument, entityId: string) => resolveTileStyles({ id: "N", entityId, gridCol: 0, gridRow: 0, colSpan: 6, rowSpan: 4 } as unknown as WatchPageTile, pageIn(d));

  it("each go back to a plain page, with nothing left behind", () => {
    for (const look of ["cards", "big", "glow"] as const) {
      const back = pageIn(looked("buttons", looked(look)));
      expect(back.styles, look).toBeUndefined();
      expect(watchPageTiles(back).some((t) => "own" in t && t.id !== "K"), look).toBe(false);
      expect(pageLookOf(back, states), look).toBe("buttons");
    }
  });

  it("change nothing on a page that wears them, and say which tiles change on one that does not", () => {
    for (const look of ["cards", "big", "glow"] as const) {
      const on = looked(look);
      expect(looked(look, on), look).toBe(on);
      expect(pageLookChanges(pageIn(on), look, states), look).toEqual([]);
      expect(pageLookChanges(page, look, states).length, look).toBeGreaterThan(2);
    }
  });

  it("are worn by a tile added later", () => {
    expect(readyLookOf(later(looked("cards"), "scene.new").arrange)?.id).toBe("left");
    expect(readyLookOf(later(looked("big"), "scene.new").arrange)?.id).toBe("bigicon");
    expect(readyLookOf(later(looked("big"), "sensor.new").arrange)?.id).toBe("big");
    expect(readyLookOf(later(looked("big"), "person.new").arrange)?.id).toBe("standard");
    expect(later(looked("glow"), "switch.new")).toMatchObject({ borderStyle: "line", borderActiveOnly: true });
    // What the devices never draw as off has no edge.
    for (const id of ["sensor.new", "scene.new", "lock.new", "cover.new"]) expect(later(looked("glow"), id).borderStyle).toBe("none");
  });

  it("are offered to every page", () => {
    expect(pageLooksOffered(undefined).map((l) => l.id)).toEqual(["sliders", "buttons", "cards", "big", "glow", "calm"]);
  });
});
