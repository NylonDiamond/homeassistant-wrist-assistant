// The arithmetic under the page editor's pointer gestures, without any DOM.
//
// The editing stage draws a page on a flat grid (`watchPreviewLayout` with
// `flat`): 12 columns of square units 2 points apart across the screen less
// the watch's side safe area (`WATCH_GRID_SIDE_INSET` each side), so a tile
// sits at the same pixel as in the preview and on the watch (an iPhone's
// grid keeps no side room: it fills the phone's pages area); rows one step
// below the last, starting `topInset` points below the top of the screen.
// Every number
// here is in CSS pixels, the points times the scale the stage is drawn at, so
// the view hands in what it measured and gets cells back.
//
// Plan: app repo docs/pages_in_home_assistant_step3.md ("3b build contract").

import { browserStorage, type ColumnStorage } from "../column-split.js";
import type { WatchCell, WatchRect } from "./edit.js";
import { fitRowTop, type FitRows } from "./fit-rows.js";
import { WATCH_GRID_COLUMNS, WATCH_GRID_SIDE_INSET, WATCH_GRID_SPACING } from "./model.js";

const COLUMNS = WATCH_GRID_COLUMNS;

/** A press turns into a drag after this much travel, in pixels, so a click
 * that wobbles a little is still a click. */
export const STAGE_DRAG_THRESHOLD = 4;

/** Rows the stage draws below the lowest tile, so a tile can be dropped
 * under everything. */
export const STAGE_SPARE_ROWS = 3;

/** One grid on screen, in pixels. */
export interface StageGrid {
  /** Pixels per point. */
  scale: number;
  /** A unit (a column, and the height of a row). */
  unit: number;
  /** The gap between two units. */
  spacing: number;
  /** `unit + spacing`: from one column or row to the next. */
  step: number;
  /** From the top of the screen to row 0. */
  top: number;
  /** From the left of the screen to column 0: the side safe area. */
  left: number;
  /** A Fit to screen page's rows, in points, whose heights replace `unit` down
   * the grid (`fit-rows.ts`). */
  fit?: FitRows;
}

/** `grid` with a Fit to screen page's rows, or as it is without any. */
export function withFitRows(grid: StageGrid, fit: FitRows | undefined): StageGrid {
  return fit === undefined ? grid : { ...grid, fit };
}

/** Where `row` starts, in pixels down from row 0. */
export function rowTopPx(grid: StageGrid, row: number): number {
  return grid.fit === undefined ? row * grid.step : fitRowTop(grid.fit, row) * grid.scale;
}

/** How far one more row goes at the foot of the grid. */
function rowStep(grid: StageGrid): number {
  return grid.fit === undefined ? grid.step : grid.fit.tileRow * grid.scale + grid.spacing;
}

/** The row `y` pixels down from row 0 is in (`floor`), or whose top is nearest. */
function rowAtPx(grid: StageGrid, y: number, floor: boolean): number {
  if (grid.fit === undefined || y < 0) {
    const rows = y / rowStep(grid);
    return floor ? Math.floor(rows) : Math.round(rows);
  }
  let row = 0;
  let top = 0;
  for (;;) {
    const next = top + (grid.fit.heights[row] ?? grid.fit.tileRow) * grid.scale + grid.spacing;
    if (y < next) return floor || y - top < next - y ? row : row + 1;
    row += 1;
    top = next;
  }
}

/** The grid of a screen `screenWidth` points wide whose rows start `topInset`
 * points down, drawn at `scale` pixels per point: the 12 columns share the
 * screen less `sideInset` points on each side (the watch's side safe area,
 * none in an iPhone's pages area), and start that far in. */
export function stageGrid(screenWidth: number, topInset: number, scale: number, sideInset = WATCH_GRID_SIDE_INSET): StageGrid {
  const spacing = WATCH_GRID_SPACING * scale;
  const usable = Math.max(1, screenWidth - sideInset * 2);
  const unit = ((usable - (COLUMNS - 1) * WATCH_GRID_SPACING) / COLUMNS) * scale;
  return { scale, unit, spacing, step: unit + spacing, top: topInset * scale, left: sideInset * scale };
}

/** Where a rectangle of cells sits, in pixels from the screen's top left. */
export function cellRectPx(grid: StageGrid, rect: WatchRect): { left: number; top: number; width: number; height: number } {
  return {
    left: grid.left + rect.col * grid.step,
    top: grid.top + rowTopPx(grid, rect.row),
    width: rect.colSpan * grid.unit + (rect.colSpan - 1) * grid.spacing,
    height: rowTopPx(grid, rect.row + rect.rowSpan) - rowTopPx(grid, rect.row) - grid.spacing,
  };
}

/** The cell a point is in. A point in the gap after a cell counts as that
 * cell. Nothing is clamped: a point above row 0 or beside the grid gives a
 * cell no tile covers. */
export function cellAtPx(grid: StageGrid, x: number, y: number): WatchCell {
  return { col: Math.floor((x - grid.left) / grid.step), row: rowAtPx(grid, y - grid.top, true) };
}

/** A point in cells from the page's top left, with its fractions: the line
 * between two rows (or columns) is a whole number, in the middle of the gap.
 * What the moving rules take a finger as (`page-moves.ts`). */
export function pointInCells(grid: StageGrid, x: number, y: number): { x: number; y: number } {
  const corner = cornerInCells(grid, x + grid.spacing / 2, y + grid.spacing / 2);
  return { x: corner.left, y: corner.top };
}

/** A tile's top left corner in cells, with its fractions: a whole number where
 * a cell begins. */
export function cornerInCells(grid: StageGrid, left: number, top: number): { left: number; top: number } {
  const down = top - grid.top;
  const across = (left - grid.left) / grid.step;
  if (grid.fit === undefined || down < 0) return { left: across, top: down / rowStep(grid) };
  const row = rowAtPx(grid, down, true);
  const from = rowTopPx(grid, row);
  return { left: across, top: row + (down - from) / (rowTopPx(grid, row + 1) - from) };
}

/** The cell nearest a dragged tile's top left corner, kept inside the grid
 * for a tile `colSpan` columns wide: rows from 0 down, columns 0 to
 * `12 - colSpan`. */
export function nearestCell(grid: StageGrid, left: number, top: number, colSpan: number): WatchCell {
  const span = Math.max(1, Math.min(COLUMNS, Math.trunc(colSpan)));
  const col = Math.round((left - grid.left) / grid.step);
  const row = rowAtPx(grid, top - grid.top, false);
  return { col: Math.max(0, Math.min(COLUMNS - span, col)), row: Math.max(0, row) };
}

/** A dragged tile's top left corner: the pointer less where on the tile it
 * was grabbed. A mouse keeps the grab; the phone centers the tile under a
 * finger, which the panel does not copy. */
export function draggedCorner(
  pointer: { x: number; y: number },
  grab: { x: number; y: number },
): { left: number; top: number } {
  return { left: pointer.x - grab.x, top: pointer.y - grab.y };
}

/** A drag in pixels as cells, not rounded: `watchResizeHandleRect` rounds. */
export function cellDelta(grid: StageGrid, dx: number, dy: number): { cols: number; rows: number } {
  return { cols: dx / grid.step, rows: dy / rowStep(grid) };
}

/** Whether a press has travelled far enough to be a drag. */
export function pastDragThreshold(dx: number, dy: number, threshold = STAGE_DRAG_THRESHOLD): boolean {
  return Math.hypot(dx, dy) >= threshold;
}

/**
 * How far to scroll this frame while a drag is near an edge of the scrolling
 * box from `top` to `bottom` (pixels, the pointer's `y` in the same frame):
 * negative near the top, positive near the bottom, faster the closer it is,
 * up to `max` at the edge and past it. 0 elsewhere, and in a box too short to
 * have two edge bands.
 */
export function autoScrollStep(y: number, top: number, bottom: number, edge = 48, max = 18): number {
  if (!(bottom - top > edge * 2)) return 0;
  if (y < top + edge) return -Math.round(max * Math.min(1, (top + edge - y) / edge));
  if (y > bottom - edge) return Math.round(max * Math.min(1, (y - (bottom - edge)) / edge));
  return 0;
}

/**
 * `step` held so a scroll down never runs past `limit`, the farthest the box
 * scrolls for what it holds without the drag: a dragged tile hanging below a
 * preview's frame grows what the frame scrolls over, and the frame would
 * otherwise follow it down for as long as the pointer stays at its foot. A
 * box already past it (the tile still hanging there) stays where it is.
 * Scrolling up is never held.
 */
export function cappedScrollStep(step: number, top: number, limit: number): number {
  if (step <= 0) return step;
  return Math.max(0, Math.min(step, limit - top));
}

/** The whole rows that fit in `height` pixels of screen below the grid's
 * top, at least 1. */
export function rowsOnScreen(grid: StageGrid, height: number): number {
  if (grid.fit !== undefined) {
    let rows = 0;
    while (rowTopPx(grid, rows + 1) - grid.spacing <= height - grid.top) rows += 1;
    return Math.max(1, rows);
  }
  return Math.max(1, Math.floor((height - grid.top + grid.spacing) / grid.step));
}

/** How many rows the stage draws: the page's rows and `STAGE_SPARE_ROWS`
 * more, at least a screen's worth, and while a gesture reaches down to row
 * `reach` (one past its bottom), that and the spare rows too. */
export function stageRows(extent: number, onScreen: number, reach = 0): number {
  return Math.max(extent + STAGE_SPARE_ROWS, onScreen, reach + STAGE_SPARE_ROWS);
}

/** The empty cells of `rows` rows as one SVG path, each a square with
 * corners of `radius` pixels, with row 0 at y 0 and column 0 at the grid's
 * `left`, so the path is drawn from the screen's left edge. One path rather than a
 * pattern, whose `url(#id)` is not found the same way in every browser inside
 * a shadow root. */
export function cellsPath(grid: StageGrid, rows: number, radius: number): string {
  const u = grid.unit;
  const n = (v: number) => Math.round(v * 100) / 100;
  const parts: string[] = [];
  let y = 0;
  for (let row = 0; row < rows; row++) {
    const next = rowTopPx(grid, row + 1);
    const tall = next - y - grid.spacing;
    const r = Math.max(0, Math.min(radius, u / 2, tall / 2));
    const wide = u - 2 * r;
    const down = tall - 2 * r;
    for (let col = 0; col < COLUMNS; col++) {
      const x = grid.left + col * grid.step;
      parts.push(
        r === 0
          ? `M${n(x)} ${n(y)}h${n(u)}v${n(tall)}h${n(-u)}z`
          : `M${n(x + r)} ${n(y)}h${n(wide)}a${n(r)} ${n(r)} 0 0 1 ${n(r)} ${n(r)}v${n(down)}a${n(r)} ${n(r)} 0 0 1 ${n(-r)} ${n(r)}h${n(-wide)}a${n(r)} ${n(r)} 0 0 1 ${n(-r)} ${n(-r)}v${n(-down)}a${n(r)} ${n(r)} 0 0 1 ${n(r)} ${n(-r)}z`,
      );
    }
    y = next;
  }
  return parts.join("");
}

/**
 * Where a dragged row of a list lands: the number of rows whose middle is
 * above the pointer, 0 to `middles.length`. The line that shows it is drawn
 * above that row, or under the last.
 */
export function listDropIndex(middles: readonly number[], y: number): number {
  let index = 0;
  for (const middle of middles) if (y > middle) index++;
  return index;
}

/** Where the stage's Live switch is remembered: "1" on, "0" off. */
export const STAGE_LIVE_KEY = "wrist-assistant-panel.pages.live.v1";

/** Whether the stage draws Home Assistant's real states (Live on) rather
 * than every tile lit: as last switched, on when never switched or when the
 * browser keeps nothing, so the page looks as it does on the device. */
export function loadStageLive(storage: ColumnStorage | undefined = browserStorage()): boolean {
  try {
    return storage?.getItem(STAGE_LIVE_KEY) !== "0";
  } catch {
    return true;
  }
}

/** Remember the Live switch for the next visit. A browser that keeps
 * nothing just forgets it. */
export function saveStageLive(on: boolean, storage: ColumnStorage | undefined = browserStorage()): void {
  try {
    storage?.setItem(STAGE_LIVE_KEY, on ? "1" : "0");
  } catch {
    // Private windows and full storage keep the switch for this visit only.
  }
}

/** Where the stage's Show whole page is remembered: "1" while each preview
 * is drawn at its page's full height, "0" or nothing while each stands in a
 * frame of a set height and scrolls inside it. */
export const STAGE_WHOLE_KEY = "wrist-assistant-panel.pages.whole.v1";

/** Whether the stage shows each page whole (Show whole page), as last
 * pressed: off, so each preview scrolls in its frame, when never pressed or
 * when the browser keeps nothing. */
export function loadStageWhole(storage: ColumnStorage | undefined = browserStorage()): boolean {
  try {
    return storage?.getItem(STAGE_WHOLE_KEY) === "1";
  } catch {
    return false;
  }
}

/** Remember Show whole page for the next visit. A browser that keeps
 * nothing just forgets it. */
export function saveStageWhole(on: boolean, storage: ColumnStorage | undefined = browserStorage()): void {
  try {
    storage?.setItem(STAGE_WHOLE_KEY, on ? "1" : "0");
  } catch {
    // Private windows and full storage keep it for this visit only.
  }
}

/**
 * What a preview's frame shows of its page, from the frame's scroll box (CSS
 * pixels, as `scrollTop`, `clientHeight` and `scrollHeight` read): `cut`
 * while the page is taller than the frame, so Show whole page has something
 * to show, and `more` while some of it is still below the frame's foot, which
 * fades out then. A pixel of rounding counts as nothing.
 */
export function frameScrollState(top: number, height: number, full: number): { cut: boolean; more: boolean } {
  const cut = full - height > 1;
  return { cut, more: cut && full - (top + height) > 1 };
}

/** Where the page editor's settings column width is remembered, CSS px,
 * as last dragged; empty for the default width. */
export const PAGE_INSPECTOR_WIDTH_KEY = "wrist-assistant-panel.pages.inspector-width.v2";

/** The narrowest the settings column is dragged to, and the least the
 * stage keeps beside it, CSS px. */
export const PAGE_INSPECTOR_MIN = 340;
export const PAGE_WIDE_WIDTH_KEY = "wrist-assistant-panel.pages.wide-inspector-width.v1";
/** The settings column's width until its gutter is dragged. */
export const PAGE_INSPECTOR_WIDTH = 446;
/** The widest the settings card goes, dragged or not: past it the tabs'
 * rows spread into wide gaps (Jesse, 2026-12-17). */
export const PAGE_INSPECTOR_MAX = 540;
export const PAGE_STAGE_MIN = 420;

/** The settings column's width as last dragged, or undefined for the
 * default (never dragged, reset, or a browser that keeps nothing). */
export function loadPageInspectorWidth(storage: ColumnStorage | undefined = browserStorage(), key = PAGE_INSPECTOR_WIDTH_KEY): number | undefined {
  try {
    const n = Number(storage?.getItem(key) ?? "");
    return Number.isFinite(n) && n >= PAGE_INSPECTOR_MIN ? Math.round(n) : undefined;
  } catch {
    return undefined;
  }
}

/** Remember the settings column's width; undefined goes back to the
 * default. */
export function savePageInspectorWidth(width: number | undefined, storage: ColumnStorage | undefined = browserStorage(), key = PAGE_INSPECTOR_WIDTH_KEY): void {
  try {
    storage?.setItem(key, width === undefined ? "" : String(Math.round(width)));
  } catch {
    // Private windows and full storage keep the width for this visit only.
  }
}

/** The scales the zoom buttons step through, pixels per point. The tool
 * strip shows each as a percent of the watch's own points: 100% to 200%.
 * The status page and menu editors step through these, and read their own
 * remembered zoom against them. */
export const STAGE_ZOOM_STEPS: readonly number[] = [1, 1.25, 1.5, 2];

/** The page editor's steps: further both ways, since its Fit fills the
 * stage's height as well as its width (`stageFillZoom`), which on a 4K
 * screen draws the watch near 300% and beside an iPhone on a laptop under
 * 100%. A step from a fitted scale between two of these goes to the next. */
export const PAGE_ZOOM_STEPS: readonly number[] = [0.75, 1, 1.25, 1.5, 2, 2.5, 3];

/** The scale that fits: 150%, or 125% on a narrow screen. */
export function stageFitZoom(narrow: boolean): number {
  return narrow ? 1.25 : 1.5;
}

/** The zoom as the tool strip says it: "150%". */
export function stageZoomLabel(scale: number): string {
  return `${Math.round(scale * 100)}%`;
}

/** One step in from `scale`, or `scale` when it is the largest already. A
 * scale between two steps goes to the next one up. */
export function stageZoomIn(scale: number, steps: readonly number[] = STAGE_ZOOM_STEPS): number {
  return steps.find((step) => step > scale + 1e-9) ?? scale;
}

/** One step out from `scale`, or `scale` when it is the smallest already. */
export function stageZoomOut(scale: number, steps: readonly number[] = STAGE_ZOOM_STEPS): number {
  return [...steps].reverse().find((step) => step < scale - 1e-9) ?? scale;
}

/**
 * Where the page editor once remembered its zoom. It is no longer read or
 * written: the editor opens on Fit every time, and a step holds only while
 * it is open. A kept 150% (its old Fit, written by a click on a step) drew a
 * small watch in a big stage on every visit until % was clicked, long after
 * Fit had learned to fill a 4K stage. The other editors keep zooms under
 * keys of their own, never this one.
 */
export const STAGE_ZOOM_KEY = "wrist-assistant-panel.pages.zoom.v1";

/** The index a row dragged from `from` takes in the list without itself,
 * for a drop at `drop` (as `listDropIndex` gives it). */
export function listMoveIndex(from: number, drop: number): number {
  return drop > from ? drop - 1 : drop;
}
