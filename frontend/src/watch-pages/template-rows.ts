// A template tile's rendered text as rows and cells, read as the watch reads
// it: a port of `TemplateRichText.rows` in the app's
// `Shared/TemplateRichText.swift`. With the tile's `templateColumns` on, each
// row's cells stand in columns (`Line up columns`).
//
// The one rule: an icon or a `[col]` starts a cell. Words before a row's
// first one are a cell of their own. An icon right after a `[col]` joins its
// cell, and a cell a `[col]` started stays when empty. A `[col]` may line its
// column up and set the gap before it (`templateColumnLook`). The number of columns is the row with the most cells, a
// column is as wide as its widest cell, and a shorter row leaves its last
// columns empty. A row of one cell runs across them all, so a long line does
// not widen the first column.
//
// No DOM here: the preview draws the rows (`preview.ts`), and the app's
// `TemplateRichTextTests.swift` pins the same cases.

import { TEMPLATE_COLUMN_MARKER, type TemplateColumnAlign, type TemplateColumnMark, templateIconDrawnColor, templateStyledSegments } from "./rich-text.js";
import { ONE_LOOK_REFERENCE_BODY } from "./one-look/metrics.js";
import { TEMPLATE_INTER_ROW, type TemplateFitDevice, templateTextUnits } from "./template-fit.js";

/** Words in one colour inside a cell (undefined: the ink). */
export interface TemplateRun {
  text: string;
  color: string | undefined;
}

/** One cell: its icon, when it starts with one, with the colour it draws in
 * (its own, else its run's), and the words after it with the white space
 * around them gone. `runs` holds the words by colour when any of them has
 * one, and is empty otherwise; `text` is always the words alone. */
export interface TemplateCell {
  icon?: { symbol: string; color: string | undefined };
  text: string;
  runs: TemplateRun[];
  /** From the `[col]` that started it, absent when none said. */
  align?: TemplateColumnAlign;
  gap?: number;
}

/** A cell's runs with the white space at its two ends cut, and the runs left
 * empty dropped (`TemplateRichText.trimmed`). */
function trimmedRuns(given: readonly TemplateRun[]): TemplateRun[] {
  const runs = given.map((r) => ({ ...r }));
  while (runs.length > 0) {
    const cut = runs[0]!.text.replace(/^\s+/u, "");
    if (cut === "") runs.shift();
    else { runs[0]!.text = cut; break; }
  }
  while (runs.length > 0) {
    const cut = runs[runs.length - 1]!.text.replace(/\s+$/u, "");
    if (cut === "") runs.pop();
    else { runs[runs.length - 1]!.text = cut; break; }
  }
  return runs.filter((r) => r.text !== "");
}

/** The text's rows of cells, in order (`TemplateRichText.rows`). An icon or
 * a `[col]` starts a cell, and words before a row's first one are a cell of
 * their own. An icon right after a `[col]` joins its cell, and a cell a
 * `[col]` started stays when empty. A line whose text, with the markers gone,
 * is only white space is no row: it is what a template's line breaks leave
 * behind. */
export function templateRows(text: string): TemplateCell[][] {
  const rows: TemplateCell[][] = [];
  for (const line of text.split("\n")) {
    const styled = templateStyledSegments(line);
    if (styled.every((seg) => seg.kind === "column" || (seg.kind === "text" && seg.text.trim() === ""))) continue;
    const cells: { icon?: { symbol: string; color: string | undefined }; runs: TemplateRun[]; mark?: TemplateColumnMark }[] = [];
    for (const seg of styled) {
      if (seg.kind === "icon") {
        const icon = { symbol: seg.symbol, color: templateIconDrawnColor(seg.color, seg.run) };
        const last = cells[cells.length - 1];
        // An icon right after a `[col]` joins its cell.
        if (last !== undefined && last.mark !== undefined && last.icon === undefined && last.runs.every((r) => r.text.trim() === "")) {
          last.icon = icon;
          last.runs = [];
        } else {
          cells.push({ icon, runs: [] });
        }
        continue;
      }
      if (seg.kind === "column") {
        cells.push({ runs: [], mark: seg.mark });
        continue;
      }
      if (cells.length === 0) {
        if (seg.text.trim() === "") continue;
        cells.push({ runs: [] });
      }
      cells[cells.length - 1]!.runs.push({ text: seg.text, color: seg.color });
    }
    const row: TemplateCell[] = [];
    for (const cell of cells) {
      const runs = trimmedRuns(cell.runs);
      if (cell.icon === undefined && runs.length === 0 && cell.mark === undefined) continue;
      row.push({
        ...(cell.icon === undefined ? {} : { icon: cell.icon }),
        text: runs.map((r) => r.text).join(""),
        runs: runs.some((r) => r.color !== undefined) ? runs : [],
        ...(cell.mark?.align === undefined ? {} : { align: cell.mark.align }),
        ...(cell.mark?.gap === undefined ? {} : { gap: cell.mark.gap }),
      });
    }
    rows.push(row);
  }
  return rows;
}

/** The rows to stand in columns, or undefined while there is nothing to line
 * up: the key is off, the text has one row, or it has one column and fewer than
 * two rows start with an icon. Two such rows are worth lining up, as icons of
 * different widths push their words to different places. A text with a
 * `[col]` always stands in columns, one row too. The tile otherwise draws its
 * text as it always did. */
export function templateColumnRows(text: string, on: boolean): TemplateCell[][] | undefined {
  if (!on) return undefined;
  const rows = templateRows(text);
  if (rows.length === 0) return undefined;
  TEMPLATE_COLUMN_MARKER.lastIndex = 0;
  if (TEMPLATE_COLUMN_MARKER.test(text)) return rows;
  if (rows.length < 2) return undefined;
  const hasColumns = rows.some((row) => row.length > 1);
  const hasIconRows = rows.filter((row) => row[0]?.icon !== undefined).length > 1;
  return hasColumns || hasIconRows ? rows : undefined;
}

/** Whether a row runs across all the columns: a row of one cell has nothing
 * to line up, and a long one would push the other columns off the tile. The
 * app's `TemplateRichText.spansColumns` says the same. */
export function templateRowSpans(row: readonly TemplateCell[]): boolean {
  return row.length === 1;
}

/** Each column's alignment and the gap before it, undefined for the usual
 * (`TemplateRichText.ColumnLook`). */
export interface TemplateColumnLook {
  aligns: (TemplateColumnAlign | undefined)[];
  gaps: (number | undefined)[];
}

/** From the first row of more than one cell whose cell there says it
 * (`TemplateRichText.columnLook`). The first column has no gap. */
export function templateColumnLook(rows: readonly (readonly TemplateCell[])[]): TemplateColumnLook {
  const look: TemplateColumnLook = { aligns: [], gaps: [] };
  for (const row of rows) {
    if (templateRowSpans(row)) continue;
    row.forEach((cell, i) => {
      while (look.aligns.length <= i) { look.aligns.push(undefined); look.gaps.push(undefined); }
      if (look.aligns[i] === undefined) look.aligns[i] = cell.align;
      if (i > 0 && look.gaps[i] === undefined) look.gaps[i] = cell.gap;
    });
  }
  return look;
}

/** How a cell lines up: a row of one cell by its own `align`, any other by
 * its column's; left when nothing says (`TemplateRichText.drawnAlign`). */
export function templateDrawnAlign(row: readonly TemplateCell[], cell: number, look: TemplateColumnLook): TemplateColumnAlign {
  if (templateRowSpans(row)) return row[0]?.align ?? "left";
  return look.aligns[cell] ?? "left";
}

/** The gap before `column` as a part of the text size: a `[col gap:N]`'s
 * points at the 15 pt body, else the usual `TEMPLATE_COLUMN_GAP`. */
export function templateColumnGapUnits(look: TemplateColumnLook, column: number): number {
  const gap = column > 0 ? look.gaps[column] : undefined;
  return gap === undefined ? TEMPLATE_COLUMN_GAP : gap / ONE_LOOK_REFERENCE_BODY;
}

/** A cell's icon slot and the gap after it, as parts of the text size. */
export const TEMPLATE_ICON_SLOT = 1.45;
export const TEMPLATE_CELL_GAP = 0.22;
export const TEMPLATE_COLUMN_GAP = 0.35;
/** A row's height as a part of the text size: Inter's line, from its
 * metrics (`TEMPLATE_INTER_ROW`). */
export const TEMPLATE_COLUMN_ROW = TEMPLATE_INTER_ROW;
/** A cell's icon fits a box this tall, as a part of the text size. */
export const TEMPLATE_ICON_TALL = 1.1;
/** The smallest share of the full size columns are drawn at, to fit their rows. */
export const TEMPLATE_COLUMNS_SMALLEST = 0.2;

/** A cell's icon slot and the gap after it, as parts of the text size. */
function iconUnits(cell: TemplateCell): number {
  return cell.icon === undefined ? 0 : TEMPLATE_ICON_SLOT + (cell.text === "" ? 0 : TEMPLATE_CELL_GAP);
}

function cellUnits(cell: TemplateCell, device: TemplateFitDevice): number {
  return iconUnits(cell) + templateTextUnits(cell.text, device);
}

/**
 * The size the columns are drawn at, in points: `largest`, shrunk until the
 * widest cell of each column (to 40% at most, as the plain text) and the rows
 * (to 20% at most, so every row picked with Lines shows) fit the box. Widths are the device's own (`template-fit.ts`), and a row is
 * as tall as its font's line, as a grid of `.system(size:)` text is.
 *
 * Beside real columns a row of one cell takes no part in the width: its own
 * words shrink instead (`templateSpanFontSize`), so one long line no longer
 * shrinks the whole grid (R5-050). With no columns, every row is one cell
 * and they set the size. The app's `TemplateColumnsText` does the same.
 */
export function templateColumnsFontSize(rows: readonly (readonly TemplateCell[])[], widthPt: number, heightPt: number, largest: number, device: TemplateFitDevice = "watch", look: TemplateColumnLook = templateColumnLook(rows)): number {
  const widths: number[] = [];
  let across = 0;
  for (const row of rows) {
    if (templateRowSpans(row)) {
      across = Math.max(across, ...row.map((cell) => cellUnits(cell, device)));
      continue;
    }
    row.forEach((cell, i) => {
      widths[i] = Math.max(widths[i] ?? 0, cellUnits(cell, device));
    });
  }
  let total = across;
  if (widths.length > 0) {
    total = widths.reduce((sum, w) => sum + w, 0);
    for (let i = 1; i < widths.length; i++) total += templateColumnGapUnits(look, i);
  }
  const wide = Math.max(largest * 0.4, Math.max(1, widthPt) / Math.max(1, total));
  const fit = Math.min(largest, wide, Math.max(1, heightPt) / (Math.max(1, rows.length) * TEMPLATE_COLUMN_ROW));
  return Math.round(Math.max(largest * TEMPLATE_COLUMNS_SMALLEST, fit) * 10) / 10;
}

/**
 * The rows that fit `heightPt` at the smallest size, 20% of `largest`: the
 * rest are dropped from the end, so no row is cut in half. At least one. The app's `TemplateColumnsText.rowsInRoom`.
 */
export function templateColumnsInRoom<Row>(rows: readonly Row[], heightPt: number, largest: number): Row[] {
  const fits = Math.floor(heightPt / (largest * TEMPLATE_COLUMNS_SMALLEST * TEMPLATE_COLUMN_ROW) + 0.001);
  return rows.slice(0, Math.max(1, fits));
}

/**
 * The size, in points, the words of a row of one cell beside columns draw at:
 * the grid's `size`, or less so the row fits `widthPt`, but never under 40%
 * of `largest`. Its icon keeps the grid's size. Past that floor the row ends
 * in an ellipsis, as the app's `minimumScaleFactor` and tail truncation do.
 */
export function templateSpanFontSize(cell: TemplateCell, widthPt: number, size: number, largest: number, device: TemplateFitDevice = "watch"): number {
  const text = templateTextUnits(cell.text, device);
  if (text <= 0) return size;
  const fit = (Math.max(0, widthPt) - iconUnits(cell) * size) / text;
  return Math.round(Math.max(largest * 0.4, Math.min(size, fit)) * 10) / 10;
}
