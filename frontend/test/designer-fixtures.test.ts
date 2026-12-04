// The Designer tile's shared fixtures: each JSON under
// test/fixtures-designer/ holds a whole tile item, the states it is drawn
// with, Home Assistant's answer to its compiled template, and the texts, tap
// frames (in box points) and icon colours a device draws. The app runs the
// same files (`WristAssistantTests/Fixtures/designer`, its copy is canonical
// once synced); a fixture that passes here and fails there is a drift
// between the two resolvers.
//
// App repo docs/designer_tile_plan_2026-12.md, "Tests".

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  DESIGNER_KEY,
  designerBoxOf,
  designerBudgetOf,
  designerBudgetProblems,
  designerConfigOf,
  designerDesignOf,
  designerDrawnElements,
  designerLayout,
  designerTaps,
  designerTexts,
  designerTileBox,
  type DesignerHassState,
} from "../src/watch-pages/designer-tile.js";
import type { WatchPageTile } from "../src/watch-pages/model.js";

interface Fixture {
  name: string;
  box: { width: number; height: number };
  page?: number;
  tile: WatchPageTile & { design: Record<string, unknown> };
  states: Record<string, DesignerHassState>;
  templateAnswer: string | null;
  expected: {
    texts: string[];
    taps: { id: string; action: unknown; frame: { x: number; y: number; width: number; height: number }; confirm?: boolean }[];
    icons?: { id: string; symbol: string; colorHex: string }[];
  };
}

const dir = join(__dirname, "fixtures-designer");
const files = readdirSync(dir).filter((f) => f.endsWith(".json")).sort();

describe("designer fixtures", () => {
  it("are there", () => {
    expect(files.length).toBeGreaterThanOrEqual(3);
  });

  for (const file of files) {
    const fx = JSON.parse(readFileSync(join(dir, file), "utf8")) as Fixture;
    describe(file, () => {
      const cfg = designerConfigOf(fx.tile);
      const box = designerBoxOf(fx.tile);

      it("is a designer tile whose design reads and is within its budget", () => {
        expect(String(fx.tile.entityId)).toMatch(/^designer\./);
        expect(cfg).toBeDefined();
        expect(box).toEqual(designerTileBox(Number(fx.tile.colSpan), Number(fx.tile.rowSpan)));
        expect(box).toEqual(fx.box);
        expect(designerBudgetProblems(designerBudgetOf(fx.tile[DESIGNER_KEY]))).toEqual([]);
      });

      it("stores the template and entities a save compiles today", () => {
        const again = designerDesignOf(cfg!);
        expect(again.template).toBe(fx.tile.design.template);
        expect(again.entities).toEqual(fx.tile.design.entities);
        expect(fx.tile.design.version).toBe(1);
      });

      it("resolves to the expected texts, taps and icons", () => {
        const layout = designerLayout(cfg!, box, {
          states: fx.states,
          ...(fx.templateAnswer === null ? {} : { templateAnswer: fx.templateAnswer }),
          ...(fx.page === undefined ? {} : { page: fx.page }),
        });
        expect(designerTexts(layout, box)).toEqual(fx.expected.texts);
        const taps = designerTaps(layout, box);
        expect(taps.map((t) => t.id)).toEqual(fx.expected.taps.map((t) => t.id));
        taps.forEach((tap, i) => {
          const want = fx.expected.taps[i]!;
          expect(tap.action).toEqual(want.action);
          expect(tap.confirm === true).toBe(want.confirm === true);
          for (const k of ["x", "y", "width", "height"] as const) expect(tap.frame[k]).toBeCloseTo(want.frame[k], 2);
        });
        if (fx.expected.icons !== undefined) {
          const icons = designerDrawnElements(layout, box).flatMap(({ el }) => (el.kind === "icon" ? [{ id: el.id, symbol: el.symbol, colorHex: el.colorHex }] : []));
          expect(icons).toEqual(fx.expected.icons);
        }
      });
    });
  }

  it("draws the literal layers and no values before the template answer is in", () => {
    const fx = JSON.parse(readFileSync(join(dir, "03-two-pages.json"), "utf8")) as Fixture;
    const cfg = designerConfigOf(fx.tile)!;
    const box = designerBoxOf(fx.tile);
    const texts = designerTexts(designerLayout(cfg, box, { states: fx.states }), box);
    expect(texts[0]).toBe("Lights");
    expect(texts[1]).not.toBe("2 on");
  });
});
