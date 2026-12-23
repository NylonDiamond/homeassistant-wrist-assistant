// The page editor's pointer gestures: a tile (or a pick of several) moved on
// the stage, a tile resized by a handle, and a part of the selected tile
// dragged on its live picture. From the press to the pointer up, with the
// auto scroll and the line that says what a resize took from its tile.
//
// The controller holds the gesture under way. The page, the selection and the
// undo steps stay on the element (`EditorGesturesHost`), and what a drop does
// to the page is `edit.ts`. The pixels are `stage.ts`.

import { html, nothing, type TemplateResult } from "lit";
import { takeScreenMoveToast } from "./device-differences.js";
import { WATCH_DESIGNER_WORDS, resizeDesignerTile } from "./designer-settings.js";
import { isDesignerTile } from "./designer-budget.js";
import { uiIcon } from "../ui-icons.js";
import {
  type WatchCell,
  type WatchDropOutcome,
  type WatchRect,
  type WatchResizeHandle,
  type WatchResizePreview,
  WATCH_EDITOR_MAX_ROWS,
  canMoveWatchTilesBy,
  dropWatchTile,
  findWatchPage,
  moveWatchTilesBy,
  previewWatchTileResize,
  resizeWatchTile,
  sameWatchId,
  watchDropOutcome,
  watchResizeHandleRect,
  watchScreenTileRect,
  watchTileAtCell,
} from "./edit.js";
import { type WatchPage, type WatchPageTile, type WatchPagesDocument, type WatchScreen, WATCH_SCREENS, watchPageId, watchPageTiles, watchScreenPage } from "./model.js";
import { snappedArrangePart } from "./arrange-snap.js";
import { setWatchTileArrange, watchTileArrange } from "./tile-settings-model.js";
import { type ArrangeStageParts, arrangeFrame, arrangePickedPart, arrangeResizeNote, setArrangePickedPart } from "./arrange-model.js";
import { ARRANGE_PARTS, type ArrangePart, type TileArrange, normalizeTileArrange, withArrangePart } from "./one-look/arrange.js";
import { type StageGrid, autoScrollStep, cappedScrollStep, cellAtPx, withFitRows, cellDelta, cellRectPx, draggedCorner, nearestCell, pastDragThreshold, stageGrid } from "./stage.js";
import { tileIdOf } from "./editor-shared.js";
import type { WaPageEditor } from "./page-editor.js";

/** What the gestures read and set on `<wa-page-editor>`. */
export type EditorGesturesHost = Pick<WaPageEditor,
  | "capture" | "closePicker" | "context" | "currentPage" | "draft" | "edit" | "editScreen" | "editingOff"
  | "gesture" | "icons" | "isPicked" | "lib" | "libraryItem" | "libraryNamesOf" | "multiPicked" | "note"
  | "phonePlatform" | "pickedIds" | "pressedSelected" | "previewKind" | "previewStates" | "refuseGesture"
  | "renderRoot" | "requestUpdate" | "resizeLoss" | "revealTile" | "saving" | "screenEl" | "screenToast"
  | "selectTile" | "selectedTileId" | "sideBySide" | "stageGeom" | "swallowTileClick" | "tileOn" | "topHeight"
  | "uiState"> & HTMLElement;

/** How near a line, in pixels on screen, a dragged part jumps to it. */
const ARRANGE_SNAP_PIXELS = 7;

/** A press on a tile or a resize handle, from pointer down to up. It counts as
 * a drag once it has travelled `STAGE_DRAG_THRESHOLD`. */
interface GestureBase {
  pointerId: number;
  pageId: string;
  tileId: string;
  startX: number;
  startY: number;
  clientX: number;
  clientY: number;
  started: boolean;
  /** The picture the press began on: the screen the gesture arranges, and
   * the only one that draws it. */
  screen: WatchScreen;
  captured?: Element;
  /** The draft's `baseVersion` when the press began. A base that moves
   * under a gesture (a merge) makes its baseline wrong, so it is cancelled. */
  baseVersion: number;
}

export interface MoveGesture extends GestureBase {
  kind: "move";
  /** Where on the tile it was grabbed, in pixels from its top left. */
  grab: { x: number; y: number };
  /** The tile's place when the press began. */
  rect: WatchRect;
  /** The dragged tile's top left on the screen now, in pixels. */
  left: number;
  top: number;
  cell?: WatchCell;
  pointerTileId?: string;
  outcome?: WatchDropOutcome;
  /** A pick of several dragged by one of them: every picked tile with its
   * place when the press began, the grabbed one among them. They all move by
   * the grabbed tile's columns and rows, never swap, and go all or nothing
   * (`moveWatchTilesBy`). Absent for a tile dragged alone. */
  group?: { id: string; rect: WatchRect }[];
}

/** How far a drag moves the grabbed tile, in columns and rows: from its
 * place when the press began to the cell it is aimed at. */
export function moveDelta(move: MoveGesture, cell: WatchCell): { dcols: number; drows: number } {
  return { dcols: cell.col - move.rect.col, drows: cell.row - move.rect.row };
}

interface ResizeGesture extends GestureBase {
  kind: "resize";
  handle: WatchResizeHandle;
  startRect: WatchRect;
  /** The page when the press began: what every preview starts from. */
  basePage: WatchPage;
  /** Where the press began, in pixels from the screen's top left. */
  startLocal: { x: number; y: number };
  /** The last rectangle the handle asked for that stays on the grid. */
  rect: WatchRect;
  preview?: WatchResizePreview;
}

/** A drag of the picked part of the selected tile, whose Arrangement is
 * Free (`arrange-model.ts`): the part follows the pointer by shares of the
 * tile, drawn with `arrange` until the pointer up writes it, one undo step. */
interface PartGesture extends GestureBase {
  kind: "part";
  part: ArrangePart;
  /** The tile's arrangement when the press began. */
  from: TileArrange | undefined;
  /** The arrangement the pointer asks for now. */
  arrange: TileArrange | undefined;
  /** The tile's parts when the press began, and the scale they were drawn at. */
  stage: ArrangeStageParts;
  scale: number;
  /** Option or Alt is down: the part goes where the pointer puts it. */
  free: boolean;
  /** The lines it has landed on now, to draw, from the face's top left. */
  guides: { x?: number; y?: number };
}

export type Gesture = MoveGesture | ResizeGesture | PartGesture;

function sameRect(a: WatchRect, b: WatchRect): boolean {
  return a.col === b.col && a.row === b.row && a.colSpan === b.colSpan && a.rowSpan === b.rowSpan;
}

const PAGE_END_TEXT = `The page ends at row ${WATCH_EDITOR_MAX_ROWS}.`;

/** The gesture under way, and the window listeners it runs on. One per element. */
export class EditorGestures {
  gesture?: Gesture;
  private screenToastTimer?: ReturnType<typeof setTimeout>;
  private resizeLossTimer?: ReturnType<typeof setTimeout>;
  private scrollFrame?: number;
  private windowArmed = false;

  constructor(private readonly host: EditorGesturesHost) {}

  // ── pointer gestures ───────────────────────────────────────────────────

  /** One picture's edit screen. */
  screenEl(screen: WatchScreen): HTMLElement | null {
    return this.host.renderRoot.querySelector<HTMLElement>(`.pe-screen[data-screen="${screen}"]`);
  }

  /** The grid of one picture as drawn now, measured, so a zoom or a scale
   * change is still read right. */
  private measuredGrid(el: HTMLElement, screen: WatchScreen): { grid: StageGrid; rect: DOMRect } | undefined {
    const rect = el.getBoundingClientRect();
    const page = this.host.currentPage();
    const geom = this.host.stageGeom[screen];
    if (rect.width <= 0 || page === undefined || geom === undefined) return undefined;
    const scale = rect.width / geom.screen.width;
    const topInset = page.fullScreen === true ? 0 : geom.topInset;
    return { grid: withFitRows(stageGrid(geom.screen.width, topInset, scale, geom.sideInset), geom.fit), rect };
  }

  /** The picture the handles and the arrow keys are on: the one a tile was
   * last pressed on while it is drawn, else the edited kind's. */
  get clickedScreen(): WatchScreen {
    const shown = this.shownScreens(this.host.currentPage());
    return this.host.editScreen !== undefined && shown.includes(this.host.editScreen) ? this.host.editScreen : (shown[0] ?? this.host.previewKind);
  }

  /** The names of the devices of a kind that show the page. */
  screenNames(screen: WatchScreen): string[] {
    return this.host.libraryNamesOf(screen);
  }

  /**
   * The pictures the stage draws, the watch first: the kind Preview on
   * picks, or both with Both. A kind no device shows the page on gets no
   * picture while the other kind's devices do (a link to add one stands in,
   * `renderAddKindLink`); a page on no device yet draws what is picked.
   */
  shownScreens(page: WatchPage | undefined): WatchScreen[] {
    const picked: WatchScreen[] = this.host.sideBySide ? [...WATCH_SCREENS] : [this.host.previewKind];
    if (page === undefined || this.host.libraryItem === undefined || this.host.lib.library === undefined) return picked;
    const has = (k: WatchScreen) => this.screenNames(k).length > 0;
    if (!WATCH_SCREENS.some(has)) return picked;
    const kept = picked.filter(has);
    return kept.length > 0 ? kept : WATCH_SCREENS.filter(has);
  }

  /** After a drag or a resize that changed the page: the toast, the first
   * time ever (`takeScreenMoveToast`), naming the devices of the kind. */
  private toastScreenMove(screen: WatchScreen): void {
    const text = takeScreenMoveToast(screen, this.screenNames(screen), undefined, this.host.phonePlatform);
    if (text === undefined) return;
    this.host.screenToast = text;
    if (this.screenToastTimer !== undefined) clearTimeout(this.screenToastTimer);
    this.screenToastTimer = setTimeout(() => { this.host.screenToast = undefined; }, 7000);
  }

  private armWindow(): void {
    if (this.windowArmed) return;
    this.windowArmed = true;
    window.addEventListener("pointermove", this.onPointerMove, { passive: false });
    window.addEventListener("pointerup", this.onPointerUp);
    window.addEventListener("pointercancel", this.onPointerCancel);
  }

  private disarmWindow(): void {
    if (!this.windowArmed || this.host.gesture) return;
    this.windowArmed = false;
    window.removeEventListener("pointermove", this.onPointerMove);
    window.removeEventListener("pointerup", this.onPointerUp);
    window.removeEventListener("pointercancel", this.onPointerCancel);
  }

  capture(target: EventTarget | null, pointerId: number): Element | undefined {
    if (!(target instanceof Element)) return undefined;
    try {
      target.setPointerCapture(pointerId);
      target.addEventListener("lostpointercapture", this.onLostCapture);
      return target;
    } catch {
      return undefined;
    }
  }

  private release(element: Element | undefined, pointerId: number): void {
    // Off first: letting go here is no loss of the pointer.
    element?.removeEventListener("lostpointercapture", this.onLostCapture);
    try {
      if (element?.hasPointerCapture(pointerId)) element.releasePointerCapture(pointerId);
    } catch {
      // Already gone from the tree.
    }
  }

  /** A press on a tile. A mouse or a pen selects it and may drag it at once;
   * pressed on one of a pick of several, it drags the whole pick. A finger
   * drags only a selected or picked tile (the only ones with `touch-action:
   * none`); on any other tile it scrolls the page, and a tap selects. */
  onTilePointerDown(e: PointerEvent, tileId: string, on: WatchScreen): void {
    if (e.button !== 0 || !e.isPrimary || this.host.gesture || this.host.editingOff()) return;
    this.host.editScreen = on;
    // Shift, Cmd or Ctrl held: no drag, the click picks (`clickTile`).
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    // No drag while a save is out: a conflict merges under the save, and a
    // drag that ended on the old base would put the merged tiles back.
    if (this.host.saving) return;
    const draft = this.host.draft;
    if (draft === undefined) return;
    this.host.swallowTileClick = false;
    // A plain press on one of a pick of several keeps the pick and drags all
    // of it (a click without a drag still collapses it, in `clickTile`); on a
    // tile outside the pick it collapses to that tile, as a plain click does,
    // and drags it alone. A finger drags only a picked tile.
    const group = this.host.multiPicked && this.host.isPicked(tileId);
    const selected = group || (sameWatchId(tileId, this.host.selectedTileId) && !this.host.multiPicked);
    if (e.pointerType === "touch" && !selected) return;
    this.host.pressedSelected = selected && !group;
    const page = this.host.currentPage();
    const tile = page === undefined ? undefined : this.host.tileOn(page, tileId);
    const button = e.currentTarget as HTMLElement;
    if (page === undefined || tile === undefined) return;
    if (!selected) this.host.selectTile(tileId);
    const rectOn = (t: WatchPageTile) => watchScreenTileRect(page, t, on);
    const own = rectOn(tile);
    if (own === undefined) return;
    const members = group
      ? this.host.pickedIds(page).flatMap((id) => {
        const t = this.host.tileOn(page, id);
        const rect = t === undefined ? undefined : rectOn(t);
        return rect === undefined ? [] : [{ id, rect }];
      })
      : [];
    const box = button.getBoundingClientRect();
    const screen = this.host.screenEl(on)?.getBoundingClientRect();
    this.host.gesture = {
      kind: "move",
      pointerId: e.pointerId,
      pageId: watchPageId(page),
      tileId,
      startX: e.clientX,
      startY: e.clientY,
      clientX: e.clientX,
      clientY: e.clientY,
      started: false,
      screen: on,
      grab: { x: e.clientX - box.left, y: e.clientY - box.top },
      rect: own,
      left: screen ? box.left - screen.left : 0,
      top: screen ? box.top - screen.top : 0,
      captured: this.host.capture(button, e.pointerId),
      baseVersion: draft.baseVersion,
      ...(members.length >= 2 ? { group: members } : {}),
    };
    this.armWindow();
  }

  // ── a tile's own parts (Arrangement, Free) ─────────────────────────────

  /** A press on a part of the Inside the tile section's live tile: it picks
   * the part and starts its drag, so one press does both. */
  onPartPointerDown(e: PointerEvent, tileId: string, part: ArrangePart, at: { stage: ArrangeStageParts; scale: number; base?: TileArrange } | undefined): void {
    if (e.button !== 0 || !e.isPrimary || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (at === undefined || this.host.multiPicked || !sameWatchId(this.host.selectedTileId, tileId)) return;
    e.stopPropagation();
    if (this.host.gesture || this.host.saving || this.host.editingOff()) return;
    if (part !== arrangePickedPart(this.host.uiState, tileId)) {
      setArrangePickedPart(this.host.uiState, tileId, part);
      this.host.draft?.endCoalesce();
      this.host.requestUpdate();
    }
    const draft = this.host.draft;
    const page = this.host.currentPage();
    const tile = page === undefined ? undefined : this.host.tileOn(page, tileId);
    if (draft === undefined || page === undefined || tile === undefined) return;
    const from = watchTileArrange(tile) ?? at.base;
    this.host.gesture = {
      kind: "part",
      pointerId: e.pointerId,
      pageId: watchPageId(page),
      tileId,
      startX: e.clientX,
      startY: e.clientY,
      clientX: e.clientX,
      clientY: e.clientY,
      started: false,
      screen: this.clickedScreen,
      part,
      from,
      arrange: from,
      stage: at.stage,
      scale: at.scale,
      free: e.altKey,
      guides: {},
      captured: this.host.capture(e.currentTarget, e.pointerId),
      baseVersion: draft.baseVersion,
    };
    this.armWindow();
  }

  onHandlePointerDown(e: PointerEvent, handle: WatchResizeHandle, on: WatchScreen): void {
    e.stopPropagation();
    if (e.button !== 0 || !e.isPrimary || this.host.gesture || this.host.editingOff()) return;
    e.preventDefault();
    const draft = this.host.draft;
    if (this.host.saving || draft === undefined) return;
    const page = this.host.currentPage();
    const tileId = this.host.selectedTileId;
    const tile = page === undefined || tileId === undefined ? undefined : this.host.tileOn(page, tileId);
    const screen = this.host.screenEl(on);
    if (page === undefined || tileId === undefined || tile === undefined || !screen) return;
    const rect = screen.getBoundingClientRect();
    const startRect = watchScreenTileRect(page, tile, on);
    if (startRect === undefined) return;
    this.host.gesture = {
      kind: "resize",
      pointerId: e.pointerId,
      pageId: watchPageId(page),
      tileId,
      startX: e.clientX,
      startY: e.clientY,
      clientX: e.clientX,
      clientY: e.clientY,
      started: false,
      screen: on,
      handle,
      startRect,
      basePage: page,
      startLocal: { x: e.clientX - rect.left, y: e.clientY - rect.top },
      rect: startRect,
      captured: this.host.capture(e.currentTarget, e.pointerId),
      baseVersion: draft.baseVersion,
    };
    this.armWindow();
  }

  /** The browser took the pointer away without a pointer up (a system
   * gesture, a scroll it took over, the window losing it): the gesture ends
   * where it is and changes nothing, as on Escape. */
  private onLostCapture = (e: Event): void => {
    const pointerId = (e as PointerEvent).pointerId;
    if (this.host.gesture?.pointerId === pointerId) this.endGesture();
    this.host.context.flushPending();
  };

  /** Whether the draft's base moved since a gesture began. Saves are held
   * off during gestures and reloads wait for their end, so this is the last
   * guard: such a gesture is cancelled, never committed on the old base. */
  private baseMoved(baseVersion: number): boolean {
    const draft = this.host.draft;
    if (draft !== undefined && draft.baseVersion === baseVersion) return false;
    this.cancelGestures();
    this.host.note = { kind: "warn", text: "The pages changed while you were dragging, so the drag was stopped. Try it again." };
    return true;
  }

  onPointerMove = (e: PointerEvent): void => {
    const g = this.host.gesture;
    if (g && e.pointerId === g.pointerId) {
      if (this.baseMoved(g.baseVersion)) return;
      g.clientX = e.clientX;
      g.clientY = e.clientY;
      if (g.kind === "part") g.free = e.altKey;
      if (!g.started) {
        if (!pastDragThreshold(e.clientX - g.startX, e.clientY - g.startY)) return;
        g.started = true;
        this.host.closePicker(false);
        // A part stays inside its tile: nothing to scroll to.
        if (g.kind !== "part") this.startAutoScroll();
      }
      e.preventDefault();
      this.trackGesture();
    }
  };

  onPointerUp = (e: PointerEvent): void => {
    const g = this.host.gesture;
    if (g && e.pointerId === g.pointerId) {
      if (this.baseMoved(g.baseVersion)) return;
      this.endGesture();
      if (g.started && g.kind === "move" && g.group !== undefined) {
        // The click after this pointer up lands on a picked tile; it is the
        // drag's, not a plain click that would collapse the pick.
        this.host.swallowTileClick = true;
        setTimeout(() => { this.host.swallowTileClick = false; }, 0);
      }
      if (g.started) {
        this.host.pressedSelected = false;
        this.finishGesture(g);
      }
      this.host.context.flushPending();
    }
  };

  /** The browser cancelled the pointer (a touch turned into a scroll, a
   * palm, the page hidden): as a lost capture, the gesture ends unmade. */
  private onPointerCancel = (e: PointerEvent): void => {
    this.onLostCapture(e);
  };

  /** Follow the pointer: where the dragged tile is, what dropping it would
   * do; or the rectangle a handle asks for and the page it would leave. */
  private trackGesture(): void {
    const g = this.host.gesture;
    if (g?.kind === "part") {
      // The part from where it was by the pointer's travel, snapped, as the
      // drop writes it (`arrange-snap.ts`).
      const drawn = g.stage.parts[g.part];
      const native = g.stage.native[g.part];
      if (drawn === undefined || native === undefined) return;
      const landed = snappedArrangePart({
        tile: g.stage.size,
        content: g.stage.content,
        native,
        part: g.part,
        entry: g.from?.parts[g.part],
        drawn,
        others: ARRANGE_PARTS.flatMap((p) => { const r = g.stage.parts[p]; return p === g.part || r === undefined ? [] : [r]; }),
        threshold: ARRANGE_SNAP_PIXELS / g.scale,
        free: g.free,
      }, (g.clientX - g.startX) / g.scale, (g.clientY - g.startY) / g.scale);
      g.arrange = withArrangePart(g.from, g.part, () => landed.entry);
      g.guides = landed.guides;
      this.host.requestUpdate();
      return;
    }
    if (!g) return;
    const screen = this.host.screenEl(g.screen);
    const page = this.host.currentPage();
    const measured = screen ? this.measuredGrid(screen, g.screen) : undefined;
    if (!measured || page === undefined) return;
    const { grid, rect } = measured;
    const local = { x: g.clientX - rect.left, y: g.clientY - rect.top };
    if (g.kind === "move") {
      const corner = draggedCorner(local, g.grab);
      const size = cellRectPx(grid, g.rect);
      // The picture stays over the screen sideways, so the card never grows
      // a scroll bar under the drag; the cell is clamped the same way.
      g.left = Math.max(0, Math.min(rect.width - size.width, corner.left));
      g.top = Math.max(0, corner.top);
      const cell = nearestCell(grid, g.left, g.top, g.rect.colSpan);
      // No deeper than the phone's editor draws, however long the auto
      // scroll runs.
      g.cell = { ...cell, row: Math.min(cell.row, Math.max(0, WATCH_EDITOR_MAX_ROWS - g.rect.rowSpan)) };
      if (g.group !== undefined) {
        // A pick of several moves by the grabbed tile's delta; it never swaps.
        g.pointerTileId = undefined;
        g.outcome = this.groupDropOutcome(g, g.cell);
        this.host.requestUpdate();
        return;
      }
      const under = watchTileAtCell(page, cellAtPx(grid, local.x, local.y), g.screen);
      const underId = under === undefined ? "" : tileIdOf(under);
      g.pointerTileId = underId !== "" && !sameWatchId(underId, g.tileId) ? underId : undefined;
      g.outcome = watchDropOutcome(page, g.tileId, g.cell, g.pointerTileId, g.screen);
    } else {
      const delta = cellDelta(grid, local.x - g.startLocal.x, local.y - g.startLocal.y);
      const asked = watchResizeHandleRect(g.startRect, g.handle, delta) ?? g.rect;
      if (g.preview === undefined || !sameRect(asked, g.rect)) {
        g.rect = asked;
        g.preview = previewWatchTileResize(g.basePage, g.tileId, asked, g.basePage, g.screen);
      }
    }
    this.host.requestUpdate();
  }

  private finishGesture(g: Gesture): void {
    const document = this.host.draft?.document;
    if (document === undefined) return;
    if (g.kind === "part") {
      // The whole drag is one edit: one undo step.
      this.host.edit(setWatchTileArrange(document, g.pageId, g.tileId, g.arrange));
      return;
    }
    if (g.kind === "move") {
      if (g.cell === undefined || g.outcome === undefined) return;
      if (g.group !== undefined) {
        this.finishGroupMove(document, g, g.cell, g.group);
        return;
      }
      if (g.outcome.kind === "move" || g.outcome.kind === "swap") {
        if (this.host.edit(dropWatchTile(document, g.pageId, g.tileId, g.cell, g.pointerTileId, { screen: g.screen }))) this.toastScreenMove(g.screen);
      } else if (g.outcome.kind === "none" && g.cell.row + g.rect.rowSpan > WATCH_EDITOR_MAX_ROWS) {
        this.host.refuseGesture(`${PAGE_END_TEXT} A tile this high cannot go that far down.`);
      }
      return;
    }
    const preview = g.preview;
    if (preview === undefined || sameRect(g.rect, g.startRect)) return;
    if (preview.refused === "end") {
      this.host.refuseGesture(`${PAGE_END_TEXT} That size would push a tile below it past the end, so the tile kept its size.`);
      return;
    }
    if (preview.overlaps) {
      this.host.refuseGesture("That size would cover a tile above or beside it, so the tile kept its size.");
      return;
    }
    // A Designer tile has one size on every screen (its design has one box).
    const designer = watchPageTiles(findWatchPage(document, g.pageId)).find((t) => sameWatchId(t.id, g.tileId));
    if (designer !== undefined && isDesignerTile(designer)) {
      const done = resizeDesignerTile(document, g.pageId, g.tileId, g.rect, { baseline: g.basePage, screen: g.screen });
      if (done.refusedOn !== undefined) {
        this.host.refuseGesture(WATCH_DESIGNER_WORDS.noRoomOn[done.refusedOn]);
        return;
      }
      if (this.host.edit(done.document)) {
        this.toastScreenMove(g.screen);
        this.noteResizeLoss(g, preview.page);
      }
      return;
    }
    if (this.host.edit(resizeWatchTile(document, g.pageId, g.tileId, g.rect, { baseline: g.basePage, screen: g.screen }))) {
      this.toastScreenMove(g.screen);
      this.noteResizeLoss(g, preview.page);
    }
  }

  /** Say what a resize took from its tile, over the tile's settings. */
  private noteResizeLoss(g: ResizeGesture, after: WatchPage): void {
    const model = (page: WatchPage) => {
      const tile = watchPageTiles(watchScreenPage(page, g.screen)).find((t) => sameWatchId(tileIdOf(t), g.tileId));
      if (tile === undefined) return undefined;
      const states = this.host.previewStates();
      return arrangeFrame({
        page, pages: [page], device: g.screen,
        ...(states === undefined ? {} : { states }),
        ...(this.host.icons === undefined ? {} : { icons: this.host.icons }),
      }, tile)?.model;
    };
    const tile = watchPageTiles(after).find((t) => sameWatchId(tileIdOf(t), g.tileId));
    const said = arrangeResizeNote(model(g.basePage), model(after), normalizeTileArrange(tile?.arrange));
    const document = this.host.draft?.document;
    if (said === undefined || document === undefined) return;
    this.host.resizeLoss = { tileId: g.tileId, text: said, document };
    if (this.resizeLossTimer !== undefined) clearTimeout(this.resizeLossTimer);
    this.resizeLossTimer = setTimeout(() => { this.host.resizeLoss = undefined; }, 8000);
  }

  /** The resize's line over the settings of the tile it is about: no height
   * of its own, so it covers what is under it and moves nothing. */
  renderResizeLoss(tile: WatchPageTile): TemplateResult | typeof nothing {
    const loss = this.host.resizeLoss;
    if (loss === undefined || loss.document !== this.host.draft?.document || !sameWatchId(loss.tileId, tileIdOf(tile))) return nothing;
    return html`<div class="pe-insp-toast"><div class="pe-screen-toast" role="status">
      <span>${loss.text}</span>
      <button type="button" class="pe-screen-toast-x" aria-label="Close" title="Close" @click=${() => { this.host.resizeLoss = undefined; }}>${uiIcon("close")}</button>
    </div></div>`;
  }

  /** What dropping a pick of several would do: `same` with no delta, `move`
   * when every picked tile may go (`canMoveWatchTilesBy`), else `none`. Never
   * a swap. `cell` is the grabbed tile's target. */
  groupDropOutcome(g: MoveGesture, cell: WatchCell): WatchDropOutcome {
    const { dcols, drows } = moveDelta(g, cell);
    if (dcols === 0 && drows === 0) return { kind: "same", cell };
    const document = this.host.draft?.document;
    const ids = (g.group ?? []).map((m) => m.id);
    const ok = document !== undefined && canMoveWatchTilesBy(document, g.pageId, ids, dcols, drows, g.screen);
    return { kind: ok ? "move" : "none", cell };
  }

  /** Drop a pick of several: every picked tile moved by the grabbed tile's
   * delta, in one edit (one undo step). The pick stays, the grabbed tile its
   * primary, brought into view. A refused drop changes nothing. */
  private finishGroupMove(document: WatchPagesDocument, g: MoveGesture, cell: WatchCell, group: readonly { id: string; rect: WatchRect }[]): void {
    const { dcols, drows } = moveDelta(g, cell);
    if (dcols === 0 && drows === 0) return;
    const next = moveWatchTilesBy(document, g.pageId, group.map((m) => m.id), dcols, drows, { screen: g.screen });
    if (next === undefined) {
      if (group.some((m) => m.rect.row + drows + m.rect.rowSpan > WATCH_EDITOR_MAX_ROWS)) {
        this.host.refuseGesture(`${PAGE_END_TEXT} These tiles cannot go that far down.`);
      }
      return;
    }
    if (!this.host.edit(next)) return;
    this.toastScreenMove(g.screen);
    if (this.host.isPicked(g.tileId)) this.host.selectedTileId = g.tileId;
    this.host.revealTile = true;
  }

  endGesture(): void {
    const g = this.host.gesture;
    if (!g) return;
    this.host.gesture = undefined;
    this.release(g.captured, g.pointerId);
    this.stopAutoScroll();
    this.disarmWindow();
    this.host.requestUpdate();
  }

  /** Escape, another page opened, or the element leaving the tree: every
   * gesture stops where it is and changes nothing. */
  cancelGestures(): void {
    this.endGesture();
    this.stopAutoScroll();
    this.host.context.flushPending();
  }

  /** The box a drag on `screen`'s picture scrolls: the nearest box that
   * scrolls down from the picture, across shadow roots, else the document.
   * Beside the settings that is the picture's own frame while its page runs
   * past it, else the stage's box (Full page); stacked, the editor or
   * the page around it. */
  private scroller(screen?: WatchScreen): HTMLElement | undefined {
    let node: Node | null = (screen === undefined ? null : this.host.renderRoot?.querySelector<HTMLElement>(`.pe-frame[data-frame="${screen}"]`))
      ?? this.host.renderRoot?.querySelector<HTMLElement>(".pe-stage-body") ?? this.host;
    while (node) {
      if (node instanceof HTMLElement) {
        const overflow = getComputedStyle(node).overflowY;
        if ((overflow === "auto" || overflow === "scroll") && node.scrollHeight > node.clientHeight) return node;
      }
      node = node.parentNode ?? (node instanceof ShadowRoot ? node.host : null);
    }
    const root = document.scrollingElement;
    return root instanceof HTMLElement ? root : undefined;
  }

  /** While a tile is dragged, scroll when the pointer is near the top or the
   * bottom of the scrolling box, and follow the pointer as the page moves. */
  private startAutoScroll(): void {
    if (this.scrollFrame !== undefined) return;
    const tick = (): void => {
      const g = this.host.gesture;
      if (!g?.started) {
        this.scrollFrame = undefined;
        return;
      }
      this.scrollFrame = window.requestAnimationFrame(tick);
      const box = this.scroller(g.screen);
      if (!box) return;
      const whole = box === document.scrollingElement;
      const rect = whole ? { top: 0, bottom: window.innerHeight } : box.getBoundingClientRect();
      // The sticky top block covers the top of the editor's own box: the
      // edge to scroll up from is under it.
      const covered = box === this.host ? this.host.topHeight : 0;
      let step = autoScrollStep(g.clientY, Math.max(0, rect.top + covered), Math.min(window.innerHeight, rect.bottom));
      // A picture's frame scrolls no further than its device reaches.
      const device = box.classList.contains("pe-frame") ? box.querySelector<HTMLElement>(":scope > .pe-device") : null;
      if (device !== null) step = cappedScrollStep(step, box.scrollTop, device.offsetTop + device.offsetHeight - box.clientHeight);
      if (step === 0) return;
      const before = box.scrollTop;
      box.scrollTop += step;
      if (box.scrollTop !== before) this.trackGesture();
    };
    this.scrollFrame = window.requestAnimationFrame(tick);
  }

  private stopAutoScroll(): void {
    if (this.scrollFrame !== undefined) window.cancelAnimationFrame(this.scrollFrame);
    this.scrollFrame = undefined;
  }
}
