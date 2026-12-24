// The line at the edge of a slider's fill, over the cases the apps share.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { FlowPart } from "../src/watch-pages/one-look/arrange.js";
import { sliderEdge, sliderEdgeCss } from "../src/watch-pages/one-look/slider-edge.js";

interface Case {
  name: string;
  size: { w: number; h: number };
  level: number;
  parts: { part: string; x: number; y: number; w: number; h: number }[];
  expected: { crossed: string[]; edge: { from: number; to: number }[] };
}

const { cases } = JSON.parse(readFileSync(join(__dirname, "fixtures-arrange", "slider-edge.json"), "utf8")) as { cases: Case[] };

describe("the edge of a slider", () => {
  for (const c of cases) {
    it(c.name, () => {
      const parts = c.parts.map((p) => ({ part: (p.part === "value" ? "state" : p.part) as FlowPart, rect: { x: p.x, y: p.y, width: p.w, height: p.h } }));
      const { crossed, edge } = sliderEdge({ width: c.size.w, height: c.size.h }, c.level, parts);
      expect(crossed.map((p) => (p === "state" ? "value" : p))).toEqual(c.expected.crossed);
      expect(edge).toHaveLength(c.expected.edge.length);
      edge.forEach((piece, i) => {
        expect(piece.from).toBeCloseTo(c.expected.edge[i]!.from, 3);
        expect(piece.to).toBeCloseTo(c.expected.edge[i]!.to, 3);
      });
    });
  }

  it("is soft where it stops at a part and not at the tile's sides", () => {
    expect(sliderEdgeCss({ from: 0, to: 60 }, 60, 1, "#fff")).toBe("#fff");
    expect(sliderEdgeCss({ from: 0, to: 20 }, 60, 1, "#fff")).toBe("linear-gradient(90deg, #fff, #fff 14px, transparent)");
    expect(sliderEdgeCss({ from: 40, to: 60 }, 60, 2, "#fff")).toBe("linear-gradient(90deg, transparent, #fff 12px, #fff)");
    expect(sliderEdgeCss({ from: 20, to: 28 }, 60, 1, "#fff")).toBe("linear-gradient(90deg, transparent, #fff 4px, #fff 4px, transparent)");
  });
});
