import { describe, expect, it } from "vitest";
import fixture from "./fixtures-template-layout/column-markers.json";
import { templateColumnMark, templateRichTextSegments } from "../src/watch-pages/rich-text.js";
import { type TemplateCell, templateColumnLook, templateColumnRows, templateColumnsFontSize, templateDrawnAlign, templateRows } from "../src/watch-pages/template-rows.js";
import { alignTemplate, scanTemplateSource } from "../src/watch-pages/template-source.js";
import { templateTextFit } from "../src/watch-pages/template-fit.js";
import { QUICK_ADDS, quickAddEdit } from "../src/watch-pages/template-quick-add.js";

interface FixtureCell { symbol?: string; color?: string; text: string; runs?: { text: string; color: string }[]; align?: string; gap?: number }

const cellOf = (cell: FixtureCell): TemplateCell => ({
  ...(cell.symbol === undefined ? {} : { icon: { symbol: cell.symbol, color: cell.color } }),
  text: cell.text,
  runs: cell.runs ?? [],
  ...(cell.align === undefined ? {} : { align: cell.align as TemplateCell["align"] }),
  ...(cell.gap === undefined ? {} : { gap: cell.gap }),
});

describe("the [col] marker, shared with the app's TemplateRichTextTests", () => {
  expect(fixture.cases.length).toBeGreaterThanOrEqual(10);
  for (const test of fixture.cases) it(test.name, () => {
    const rows = templateRows(test.text);
    expect(rows).toEqual((test.rows as FixtureCell[][]).map((row) => row.map(cellOf)));
    expect(templateColumnRows(test.text, true) !== undefined).toBe(test.columns);
    expect(templateColumnRows(test.text, false)).toBeUndefined();
    const look = templateColumnLook(rows);
    expect(look.aligns).toEqual(test.aligns.map((a) => a ?? undefined));
    expect(look.gaps).toEqual(test.gaps.map((g) => g ?? undefined));
    expect(templateRichTextSegments(test.text).map((s) => (s.kind === "text" ? s.text : "[icon]")).join("")).toBe(test.plain);
  });
});

describe("the [col] marker in the panel", () => {
  it("reads its words as the app does", () => {
    expect(templateColumnMark(" align:RIGHT gap:3.5")).toEqual({ align: "right", gap: 3.5 });
    expect(templateColumnMark(" gap: center")).toEqual({ align: "center" });
    expect(templateColumnMark(" gap:-4")).toEqual({ gap: 0 });
    expect(templateColumnMark("")).toEqual({});
  });

  it("lines a lone row up by its own align, and others by their column", () => {
    const rows = templateRows("[col align:right]Total\na[col align:center]b");
    const look = templateColumnLook(rows);
    expect(templateDrawnAlign(rows[0]!, 0, look)).toBe("right");
    expect(templateDrawnAlign(rows[1]!, 0, look)).toBe("left");
    expect(templateDrawnAlign(rows[1]!, 1, look)).toBe("center");
  });

  it("a smaller gap lets the columns draw larger", () => {
    const wide = templateColumnsFontSize(templateRows("aaaa[col]bbbb[col]cccc\naaaa[col]bbbb[col]cccc"), 60, 200, 15);
    const tight = templateColumnsFontSize(templateRows("aaaa[col gap:0]bbbb[col gap:0]cccc\naaaa[col]bbbb[col]cccc"), 60, 200, 15);
    expect(tight).toBeGreaterThan(wide);
  });

  it("lines the source up with the cells, an empty one too", () => {
    const source = "[icon:clock]20u[col]▬▬[col align:right]82 ct\n[col][icon:bolt]1[col][col]3";
    const aligned = alignTemplate(scanTemplateSource(source), templateRows(source));
    expect(aligned?.map((row) => row.cells.length)).toEqual([3, 3]);
    const first = aligned![0]!.cells;
    expect(source.slice(first[2]!.text!.from, first[2]!.text!.to)).toBe("82 ct");
    expect(aligned![1]!.cells[0]!.icon).toBeDefined();
    expect(aligned![1]!.cells[1]!.tokens).toEqual([]);
    expect(scanTemplateSource("a[col gap:2").open?.text).toBe("This [col has no closing ].");
  });

  it("draws as one space in plain text, its cell counted", () => {
    const fit = templateTextFit("a[col]b", 200, 100, 10, "watch");
    const pieces = fit.lines.flatMap((line) => line.pieces);
    expect(pieces.map((p) => (p.kind === "text" ? p.text : "[icon]")).join("")).toBe("a b");
    expect(pieces.filter((p) => p.kind === "text" && p.marked).map((p) => p.cell)).toEqual([0, 1]);
  });

  it("is in Quick add under Style", () => {
    expect(QUICK_ADDS.find((q) => q.id === "column")?.group).toBe("style");
    expect(quickAddEdit("column", "a", { from: 1, to: 1 } as never)).toMatchObject({ insert: "[col]" });
  });
});
