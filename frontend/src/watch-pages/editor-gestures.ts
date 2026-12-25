// The page editor's pointer gestures: a tile (or a pick of several) carried
// over the page, a tile's edge or corner pulled, and a part of the selected
// tile held on the Look card's big tile (`arrange-drag.ts`). From the press to the pointer up, with the
// auto scroll, the words beside the pointer and the line that says what a
// resize took from its tile.
//
// The controller holds the gesture under way. The page, the selection and the
// undo steps stay on the element (`EditorGesturesHost`). What a drop or a pull
// does to the page is the moving rules' (`page-moves.ts`, through
// `page-moving.ts`), asked afresh from the page as it stands at every step, so
// a change from elsewhere that comes in under a drag is simply part of it. The
// stage draws the page a gesture would leave (`gesturePage`); the tile that is
// carried is drawn over the whole editor. The pixels are `stage.ts`.
//
// A device dragged out of Add a tile is the same gesture with a tile that is not
// on the page yet (`MoveGesture.adding`): over the page it shows where the add
// would land, and the drop is the list's own add at that place.

import { html, nothing, type TemplateResult } from "lit";
import { uiIcon } from "../ui-icons.js";
import { pageColumns } from "../page-kind.js";
import { type WatchRect, type WatchResizeHandle, WATCH_EDITOR_MAX_ROWS, sameWatchId, tileRectIn } from "./edit.js";
import { type WatchPage, type WatchPageTile, type WatchScreen, watchPageId, watchPageTiles } from "./model.js";
import { type PartDrag, renderCarry } from "./arrange-drag.js";
import { arrangeFrame, arrangeResizeNote } from "./arrange-model.js";
import { normalizeTileArrange } from "./one-look/arrange.js";
import type { MoveSide } from "./page-moves.js";
import { type AddAt, type PlannedMove, addWords, dropWords, moveChanges, moveIdOf, openSpots, planMove, planPull, pullWords } from "./page-moving.js";
import { type StageGrid, PULL_SCROLL_MAX, PULL_SPARE_ROWS, autoScrollStep, cappedScrollStep, cellRectPx, cornerInCells, draggedCorner, pastDragThreshold, pointInCells, pullScrollLimit, rowTopPx, stageGrid, withFitRows } from "./stage.js";
import { OPTION_KEY, tileIdOf } from "./editor-shared.js";
import type { WaPageEditor } from "./page-editor.js";

/** What the gestures read and set on `<wa-page-editor>`. */
export type EditorGesturesHost = Pick<WaPageEditor,
  | "applyMove" | "capture" | "closePicker" | "context" | "currentPage" | "draft" | "edit" | "editingOff" | "endCoach"
  | "gesture" | "icons" | "isPicked" | "moveNames" | "movePage" | "moves" | "multiPicked" | "note"
  | "pickedIds" | "pressedSelected" | "linkKind" | "previewStates"
  | "renderRoot" | "requestUpdate" | "resizeLoss" | "revealTile" | "screenEl"
  | "selectTile" | "selectedTileId" | "sheetPeek" | "stacked" | "stageGeom" | "swallowTileClick" | "tileOn" | "topHeight"
  | "uiState"> & HTMLElement;

/** How long the pointer rests on a place before the page shows it, ms: a tile
 * carried across the page does not shuffle everything it passes. */
export const DROP_REST_MS = 90;

/** What a drag out of Add a tile asks of the list it came from. */
export interface AddDrag {
  /** The tile the device makes, called once the pointer has left its row.
   * Undefined ends the drag. */
  make: () => WatchPageTile | undefined;
  /** Add it at a place of the page: the list's own add, as a click makes it. */
  drop: (at: AddAt) => void;
}

/** A press on a tile or a resize handle, from pointer down to up. It counts as
 * a drag once it has travelled `STAGE_DRAG_THRESHOLD`. */
interface GestureBase {
  pointerId: number;
  /** A mouse or a pen: a key can be held, so the hints name one. */
  keys: boolean;
  pageId: string;
  tileId: string;
  startX: number;
  startY: number;
  clientX: number;
  clientY: number;
  started: boolean;
  captured?: Element;
  /** The draft's `baseVersion` when the press began. A part drag writes the
   * layout it began from, so a base that moved under it (a merge) ends it. The
   * other gestures read the page as it stands. */
  baseVersion: number;
}

export interface MoveGesture extends GestureBase {
  kind: "move";
  /** Where on the tile it was grabbed, in pixels from its top left. */
  grab: { x: number; y: number };
  /** The grabbed tile's place when the press began: the size it is carried in. */
  rect: WatchRect;
  /** Every tile it takes along, the grabbed one among them: the pick of
   * several it is one of, else itself. */
  ids: string[];
  /** Option or Alt is down: the tile keeps its size, and so does the one it
   * trades with. */
  keepSizes: boolean;
  /** The tile is a new one, dragged out of Add a tile: `tile` as made, `face` as
   * the page would draw it, and where a drop would add it. */
  adding?: AddDrag & { tile?: WatchPageTile; face?: WatchPageTile; at?: AddAt };
  /** What a drop would do now. */
  plan?: PlannedMove;
  words: string;
  /** What the stage draws: `plan`, once the pointer has rested. */
  shown?: PlannedMove;
  shownWords: string;
}

export interface ResizeGesture extends GestureBase {
  kind: "resize";
  handle: WatchResizeHandle;
  /** The tile's place when the press began. */
  startRect: WatchRect;
  /** Where the press began, in cells of the page. */
  startAt: { x: number; y: number };
  /** How far from the edge it was pressed, in pixels. */
  off: { x: number; y: number };
  /** How tall the device stood when the press began, and how far past its foot
   * the pull may scroll, in pixels (`pullScrollLimit`). */
  deviceHeight: number;
  spare: number;
  /** Option or Alt is down: only this tile changes size. */
  onlyThis: boolean;
  shown?: PlannedMove;
  shownWords: string;
  /** Where the pulled tile is drawn, in pixels: its edge follows the pointer
   * within half a cell of the size it will take. */
  box?: { left: number; top: number; width: number; height: number };
}

/** A press on a part of the selected tile, on the Look card's big tile. What a
 * step does and what the drop writes are the drag's own (`arrange-drag.ts`). */
interface PartGesture extends GestureBase {
  kind: "part";
  drag: PartDrag;
  /** Option or Alt is down: the part goes exactly where it is held. */
  free: boolean;
  shownWords: string;
}

export type Gesture = MoveGesture | ResizeGesture | PartGesture;

/** Which side of a tile each handle pulls, as the moving rules name it. */
const HANDLE_SIDES: Readonly<Record<WatchResizeHandle, MoveSide>> = { left: "left", right: "right", top: "top", bottom: "bottom", bottomRight: "corner" };

/** The page the stage draws while a tile is carried or pulled: as the drop
 * would leave it. Undefined with no such gesture. */
export function gesturePage(gesture: Gesture | undefined): WatchPage | undefined {
  return gesture?.started === true && gesture.kind !== "part" ? gesture.shown?.page : undefined;
}

/** The face of the carried tile, as the stage drew it last (`renderCarry`). */
export interface CarriedTile {
  face: TemplateResult;
  width: number;
  height: number;
  radius: number;
}

function samePlaces(a: PlannedMove | undefined, b: PlannedMove | undefined): boolean {
  if (a === undefined || b === undefined) return a === b;
  if (a.page === b.page) return true;
  const places = (p: PlannedMove) => (moveChanges(p.result) ? JSON.stringify(p.result.places) : "");
  return places(a) === places(b);
}

/** The gesture under way, and the window listeners it runs on. One per element. */
export class EditorGestures {
  gesture?: Gesture;
  /** Drawn by the stage for `renderCarry`, while a tile is carried. */
  carried?: CarriedTile;
  private resizeLossTimer?: ReturnType<typeof setTimeout>;
  private restTimer?: ReturnType<typeof setTimeout>;
  private scrollFrame?: number;
  private windowArmed = false;

  constructor(private readonly host: EditorGesturesHost) {}

  // ── pointer gestures ───────────────────────────────────────────────────

  /** The edit screen the stage draws. */
  screenEl(): HTMLElement | null {
    return this.host.renderRoot.querySelector<HTMLElement>(".pe-screen");
  }

  /** The grid as drawn now, measured, so a zoom or a scale
   * change is still read right. */
  private measuredGrid(el: HTMLElement, screen: WatchScreen): { grid: StageGrid; rect: DOMRect } | undefined {
    const rect = el.getBoundingClientRect();
    const page = this.host.currentPage();
    const geom = this.host.stageGeom[screen];
    if (rect.width <= 0 || page === undefined || geom === undefined) return undefined;
    const scale = rect.width / geom.screen.width;
    const topInset = page.fullScreen === true ? 0 : geom.topInset;
    return { grid: withFitRows(stageGrid(geom.screen.width, topInset, scale, geom.sideInset, geom.columns), geom.fit), rect };
  }

  private armWindow(): void {
    if (this.windowArmed) return;
    this.windowArmed = true;
    window.addEventListener("pointermove", this.onPointerMove, { passive: false });
    window.addEventListener("pointerup", this.onPointerUp);
    window.addEventListener("pointercancel", this.onPointerCancel);
    window.addEventListener("keydown", this.onOptionKey);
    window.addEventListener("keyup", this.onOptionKey);
  }

  private disarmWindow(): void {
    if (!this.windowArmed || this.host.gesture) return;
    this.windowArmed = false;
    window.removeEventListener("pointermove", this.onPointerMove);
    window.removeEventListener("pointerup", this.onPointerUp);
    window.removeEventListener("pointercancel", this.onPointerCancel);
    window.removeEventListener("keydown", this.onOptionKey);
    window.removeEventListener("keyup", this.onOptionKey);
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

  /** The settings are only a bar at the foot of a phone. */
  private sheetDown(): boolean {
    return this.host.stacked && this.host.sheetPeek;
  }

  /** A press on a tile. A mouse or a pen selects it and may carry it at once;
   * pressed on one of a pick of several, it carries the whole pick. A finger
   * carries only a selected or picked tile (the only ones with `touch-action:
   * none`); on any other tile it scrolls the page, and a tap selects. */
  onTilePointerDown(e: PointerEvent, tileId: string): void {
    if (e.button !== 0 || !e.isPrimary || this.host.gesture || this.host.editingOff()) return;
    // Shift, Cmd or Ctrl held: no drag, the click picks (`clickTile`).
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    const draft = this.host.draft;
    if (draft === undefined) return;
    this.host.swallowTileClick = false;
    // A plain press on one of a pick of several keeps the pick and carries all
    // of it (a click without a drag still collapses it, in `clickTile`); on a
    // tile outside the pick it collapses to that tile, as a plain click does,
    // and carries it alone.
    const group = this.host.multiPicked && this.host.isPicked(tileId);
    const selected = group || (sameWatchId(tileId, this.host.selectedTileId) && !this.host.multiPicked);
    if (e.pointerType === "touch" && !selected) return;
    // A tile whose settings wait as a bar at the foot opens them with a click.
    this.host.pressedSelected = selected && !group && !this.sheetDown();
    const page = this.host.currentPage();
    const tile = page === undefined ? undefined : this.host.tileOn(page, tileId);
    const button = e.currentTarget as HTMLElement;
    if (page === undefined || tile === undefined) return;
    // On a phone the settings come up with the click, not under a press that
    // may carry the tile over the page they would cover.
    if (!selected) {
      this.host.selectTile(tileId);
      if (this.host.stacked) this.host.sheetPeek = true;
    }
    const box = button.getBoundingClientRect();
    this.host.gesture = {
      kind: "move",
      pointerId: e.pointerId,
      keys: e.pointerType !== "touch",
      pageId: watchPageId(page),
      tileId,
      startX: e.clientX,
      startY: e.clientY,
      clientX: e.clientX,
      clientY: e.clientY,
      started: false,
      grab: { x: e.clientX - box.left, y: e.clientY - box.top },
      rect: tileRectIn(tile, pageColumns(page)),
      ids: group ? this.host.pickedIds(page) : [tileId],
      keepSizes: e.altKey,
      words: "",
      shownWords: "",
      captured: this.host.capture(button, e.pointerId),
      baseVersion: draft.baseVersion,
    };
    this.armWindow();
  }

  /** A press on a device of Add a tile, which carries it to the page once it has
   * travelled. A finger scrolls the list instead, and taps to add. Whether the
   * press may become a drag. */
  onAddPointerDown(e: PointerEvent, adding: AddDrag): boolean {
    if (e.button !== 0 || !e.isPrimary || e.pointerType === "touch" || this.host.gesture || this.host.editingOff()) return false;
    if (e.metaKey || e.ctrlKey || e.shiftKey) return false;
    const draft = this.host.draft;
    const page = this.host.currentPage();
    if (draft === undefined || page === undefined || this.host.screenEl() === null) return false;
    this.host.swallowTileClick = false;
    this.host.gesture = {
      kind: "move",
      pointerId: e.pointerId,
      keys: true,
      pageId: watchPageId(page),
      tileId: "",
      startX: e.clientX,
      startY: e.clientY,
      clientX: e.clientX,
      clientY: e.clientY,
      started: false,
      grab: { x: 0, y: 0 },
      rect: { col: 0, row: 0, colSpan: 1, rowSpan: 1 },
      ids: [],
      keepSizes: false,
      adding: { ...adding },
      words: "",
      shownWords: "",
      captured: this.host.capture(e.currentTarget, e.pointerId),
      baseVersion: draft.baseVersion,
    };
    this.armWindow();
    return true;
  }

  /** The new tile, once its drag has begun: carried by its middle, in the size
   * it would have on the page. False when there is none to carry. */
  private takeUp(g: MoveGesture): boolean {
    const adding = g.adding!;
    const tile = adding.make();
    const id = tile === undefined ? "" : tileIdOf(tile);
    const landing = tile === undefined || id === "" ? undefined : this.host.moves.landing(tile, undefined);
    if (tile === undefined || landing === undefined) return false;
    g.tileId = id;
    g.ids = [id];
    g.rect = tileRectIn(landing.tile, pageColumns(this.host.currentPage()));
    adding.tile = tile;
    adding.face = landing.tile;
    const screen = this.host.screenEl();
    const measured = screen ? this.measuredGrid(screen, this.host.linkKind) : undefined;
    if (measured !== undefined) {
      const box = cellRectPx(measured.grid, { ...g.rect, row: 0 });
      g.grab = { x: box.width / 2, y: Math.min(box.height / 2, 40) };
    }
    return true;
  }

  // ── a tile's own parts ─────────────────────────────────────────────────

  /** A press on a part of the Look card's big tile, on its corner dot or on a
   * part that waits beside the tile: one press picks it and starts its drag. */
  onPartPointerDown(e: PointerEvent, tileId: string, make: () => PartDrag | undefined): void {
    if (e.button !== 0 || !e.isPrimary || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (this.host.multiPicked || !sameWatchId(this.host.selectedTileId, tileId)) return;
    e.stopPropagation();
    if (this.host.gesture || this.host.editingOff()) return;
    const draft = this.host.draft;
    const page = this.host.currentPage();
    if (draft === undefined || page === undefined || this.host.tileOn(page, tileId) === undefined) return;
    const drag = make();
    if (drag === undefined) return;
    this.host.gesture = {
      kind: "part",
      pointerId: e.pointerId,
      keys: e.pointerType !== "touch",
      pageId: watchPageId(page),
      tileId,
      startX: e.clientX,
      startY: e.clientY,
      clientX: e.clientX,
      clientY: e.clientY,
      started: false,
      drag,
      free: e.altKey,
      shownWords: "",
      // The card, not the part: the part's button goes while it is held.
      captured: this.host.capture((e.currentTarget as Element | null)?.closest?.(".lk-card") ?? e.currentTarget, e.pointerId),
      baseVersion: draft.baseVersion,
    };
    this.armWindow();
  }

  /** A press on an edge or the corner of the selected tile. */
  onHandlePointerDown(e: PointerEvent, handle: WatchResizeHandle): void {
    e.stopPropagation();
    if (e.button !== 0 || !e.isPrimary || this.host.gesture || this.host.editingOff()) return;
    e.preventDefault();
    const draft = this.host.draft;
    const page = this.host.currentPage();
    const tileId = this.host.selectedTileId;
    const tile = page === undefined || tileId === undefined ? undefined : this.host.tileOn(page, tileId);
    const screen = this.host.screenEl();
    const measured = screen ? this.measuredGrid(screen, this.host.linkKind) : undefined;
    if (draft === undefined || page === undefined || tileId === undefined || tile === undefined || measured === undefined) return;
    const startRect = tileRectIn(tile, pageColumns(page));
    const box = cellRectPx(measured.grid, startRect);
    const local = { x: e.clientX - measured.rect.left, y: e.clientY - measured.rect.top };
    this.host.gesture = {
      kind: "resize",
      pointerId: e.pointerId,
      keys: e.pointerType !== "touch",
      pageId: watchPageId(page),
      tileId,
      startX: e.clientX,
      startY: e.clientY,
      clientX: e.clientX,
      clientY: e.clientY,
      started: false,
      handle,
      startRect,
      startAt: pointInCells(measured.grid, local.x, local.y),
      off: { x: local.x - (handle === "left" ? box.left : box.left + box.width), y: local.y - (handle === "top" ? box.top : box.top + box.height) },
      deviceHeight: this.device()?.offsetHeight ?? 0,
      spare: rowTopPx(measured.grid, PULL_SPARE_ROWS),
      onlyThis: e.altKey,
      shownWords: "",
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
    if (this.host.gesture?.pointerId === pointerId) this.cancelGestures();
    else this.host.context.flushPending();
  };

  /** Whether a change from elsewhere ended the gesture: the tile it holds is
   * gone, or a part drag's base moved. Any other change is taken along, since
   * a drag reads the page as it stands. */
  private stopped(g: Gesture): boolean {
    const draft = this.host.draft;
    const page = this.host.currentPage();
    const there = draft !== undefined && page !== undefined && sameWatchId(watchPageId(page), g.pageId)
      && ((g.kind === "move" && g.adding !== undefined) || this.host.tileOn(page, g.tileId) !== undefined);
    if (there && (g.kind !== "part" || draft.baseVersion === g.baseVersion)) return false;
    this.cancelGestures();
    this.host.note = { kind: "warn", text: "The pages changed while you were dragging, so the drag was stopped. Try it again." };
    return true;
  }

  onPointerMove = (e: PointerEvent): void => {
    const g = this.host.gesture;
    if (g && e.pointerId === g.pointerId) {
      if (this.stopped(g)) return;
      g.clientX = e.clientX;
      g.clientY = e.clientY;
      if (g.kind === "part") g.free = e.altKey;
      else if (g.kind === "move") g.keepSizes = e.altKey;
      else g.onlyThis = e.altKey;
      if (!g.started) {
        if (!pastDragThreshold(e.clientX - g.startX, e.clientY - g.startY)) return;
        if (g.kind === "move" && g.adding !== undefined && !this.takeUp(g)) {
          this.endGesture();
          return;
        }
        g.started = true;
        this.host.closePicker(false);
        // A part stays by its tile: nothing to scroll to.
        if (g.kind !== "part") {
          this.host.endCoach();
          if (this.host.stacked) this.host.sheetPeek = true;
          this.holdDevice();
          this.startAutoScroll();
          this.host.requestUpdate();
        }
      }
      e.preventDefault();
      this.trackGesture();
    }
  };

  /** Option or Alt pressed or let go while a tile or a part is held: the page
   * shows the other way at once. */
  private onOptionKey = (e: KeyboardEvent): void => {
    const g = this.host.gesture;
    if (e.key !== "Alt" || g === undefined || !g.started) return;
    e.preventDefault();
    const down = e.type === "keydown";
    if (g.kind === "part") g.free = down;
    else if (g.kind === "move") g.keepSizes = down;
    else g.onlyThis = down;
    if (!this.stopped(g)) this.trackGesture(true);
  };

  onPointerUp = (e: PointerEvent): void => {
    const g = this.host.gesture;
    if (g && e.pointerId === g.pointerId) {
      if (this.stopped(g)) return;
      // Where the pointer is now, not where it last rested.
      if (g.started && g.kind !== "part") this.trackGesture(true);
      this.endGesture();
      if (g.started && g.kind === "move") {
        // The click after this pointer up lands on the carried tile; it is the
        // drag's, not a plain click.
        this.host.swallowTileClick = true;
        setTimeout(() => { this.host.swallowTileClick = false; }, 0);
      }
      if (g.started) {
        this.host.pressedSelected = false;
        this.finishGesture(g);
      } else if (g.kind === "part") g.drag.tap();
      this.host.context.flushPending();
    }
  };

  /** The browser cancelled the pointer (a touch turned into a scroll, a
   * palm, the page hidden): as a lost capture, the gesture ends unmade. */
  private onPointerCancel = (e: PointerEvent): void => {
    this.onLostCapture(e);
  };

  /** Follow the pointer: what a drop here would do, shown once the pointer has
   * rested (`now`: at once); or the size an edge asks for. */
  private trackGesture(now = false): void {
    const g = this.host.gesture;
    if (g?.kind === "part") {
      const words = g.drag.to({ x: g.clientX, y: g.clientY }, g.free && g.drag.takesFree);
      if (words !== g.shownWords) {
        g.shownWords = words;
        this.host.requestUpdate();
      }
      this.placeOver();
      return;
    }
    if (!g) return;
    const screen = this.host.screenEl();
    const page = this.host.currentPage();
    const measured = screen ? this.measuredGrid(screen, this.host.linkKind) : undefined;
    if (!measured || page === undefined) return;
    const local = { x: g.clientX - measured.rect.left, y: g.clientY - measured.rect.top };
    if (g.kind === "move" && g.adding !== undefined) this.trackAdd(g, page, measured, local, now);
    else if (g.kind === "move") this.trackMove(g, page, measured.grid, local, now);
    else this.trackResize(g, page, measured.grid, local);
  }

  private trackMove(g: MoveGesture, page: WatchPage, grid: StageGrid, local: { x: number; y: number }, now: boolean): void {
    const on = this.host.movePage(page);
    const id = moveIdOf(g.tileId);
    const at = on.tiles.find((t) => t.id === id);
    if (at === undefined) return;
    const corner = draggedCorner(local, g.grab);
    const held = cornerInCells(grid, corner.left, corner.top);
    const finger = pointInCells(grid, local.x, local.y);
    const ids = g.ids.map(moveIdOf);
    g.plan = planMove(page, on, ids.length > 1
      ? { do: "dropMany", ids, cols: Math.round(held.left - at.col), rows: Math.round(held.top - at.row), y: finger.y }
      : { do: "drop", id, ...finger, ...held, ...(g.keepSizes ? { keepSizes: true } : {}) });
    g.words = dropWords(g.plan, on, { ids, keepSizes: g.keepSizes, key: OPTION_KEY, nameOf: this.host.moveNames(page) });
    this.follow(g, now);
  }

  /** A device carried in from Add a tile: over a dashed spot it takes that spot,
   * elsewhere over the page the place the pointer asks for, off the page none. */
  private trackAdd(g: MoveGesture, page: WatchPage, on: { grid: StageGrid; rect: DOMRect }, local: { x: number; y: number }, now: boolean): void {
    const adding = g.adding!;
    // The part of the page that shows: a page that scrolls runs on under the
    // edge of its frame.
    const frame = this.host.renderRoot.querySelector<HTMLElement>(".pe-frame")?.getBoundingClientRect();
    const over = (box: { left: number; top: number; width: number; height: number } | undefined) =>
      box === undefined || (g.clientX >= box.left && g.clientX <= box.left + box.width && g.clientY >= box.top && g.clientY <= box.top + box.height);
    if (over(on.rect) && over(frame)) {
      const spot = openSpots(this.host.movePage(page), WATCH_EDITOR_MAX_ROWS).find((s) => {
        const box = cellRectPx(on.grid, s.place);
        return local.x >= box.left && local.x <= box.left + box.width && local.y >= box.top && local.y <= box.top + box.height;
      });
      adding.at = spot === undefined ? pointInCells(on.grid, local.x, local.y) : spot.end === true ? "end" : spot.place;
      g.plan = this.host.moves.landing(adding.tile!, adding.at)?.plan;
    } else {
      delete adding.at;
      delete g.plan;
    }
    g.words = addWords(g.plan?.result);
    // Off the page nothing waits: the tiles go back at once.
    this.follow(g, now || g.plan === undefined);
  }

  /** The held tile follows the pointer, and the page shows what a drop would do
   * once the pointer has rested (`now`: at once). */
  private follow(g: MoveGesture, now: boolean): void {
    this.placeOver();
    if (g.words === g.shownWords && samePlaces(g.plan, g.shown)) {
      this.stopRest();
      return;
    }
    if (now) {
      this.showPlan(g);
      return;
    }
    // A step that asks for the same new place keeps the rest it has had.
    if (this.restTimer !== undefined && this.resting !== undefined && this.resting.words === g.words && samePlaces(g.plan, this.resting.plan)) return;
    this.stopRest();
    this.resting = { plan: g.plan, words: g.words };
    this.restTimer = setTimeout(() => {
      this.restTimer = undefined;
      if (this.host.gesture === g) this.showPlan(g);
    }, DROP_REST_MS);
  }

  /** The place the pointer rests on, not shown yet. */
  private resting?: { plan: PlannedMove | undefined; words: string };

  private showPlan(g: MoveGesture): void {
    this.stopRest();
    if (g.plan === undefined) delete g.shown;
    else g.shown = g.plan;
    g.shownWords = g.words;
    this.host.requestUpdate();
  }

  private stopRest(): void {
    if (this.restTimer !== undefined) clearTimeout(this.restTimer);
    this.restTimer = undefined;
    this.resting = undefined;
  }

  private trackResize(g: ResizeGesture, page: WatchPage, grid: StageGrid, local: { x: number; y: number }): void {
    const on = this.host.movePage(page);
    const id = moveIdOf(g.tileId);
    const side = HANDLE_SIDES[g.handle];
    const at = pointInCells(grid, local.x, local.y);
    const wide = side !== "top" && side !== "bottom";
    const tall = side !== "left" && side !== "right";
    const cols = wide ? Math.round(at.x - g.startAt.x) : 0;
    const rows = tall ? Math.round(at.y - g.startAt.y) : 0;
    g.shown = planPull(page, on, { do: "pull", id, side, cols, rows, ...(g.onlyThis ? { onlyThis: true } : {}) });
    g.shownWords = pullWords(g.shown, on, id, side);
    const place = g.shown.result.places[id];
    if (place !== undefined) {
      // The edge under the pointer, held within half a cell of where the tile
      // will end.
      const to = cellRectPx(grid, place);
      const near = (v: number, end: number, reach: number) => Math.max(end - reach, Math.min(end + reach, v));
      const across = grid.step / 2;
      const down = (rowTopPx(grid, place.row + 1) - rowTopPx(grid, place.row)) / 2;
      const x = local.x - g.off.x;
      const y = local.y - g.off.y;
      const left = side === "left" ? near(x, to.left, across) : to.left;
      const right = side === "right" || side === "corner" ? near(x, to.left + to.width, across) : to.left + to.width;
      const top = side === "top" ? near(y, to.top, down) : to.top;
      const bottom = side === "bottom" || side === "corner" ? near(y, to.top + to.height, down) : to.top + to.height;
      g.box = { left, top, width: Math.max(20, right - left), height: Math.max(16, bottom - top) };
    }
    this.host.requestUpdate();
    this.placeOver();
  }

  private finishGesture(g: Gesture): void {
    const document = this.host.draft?.document;
    if (document === undefined) return;
    if (g.kind === "part") {
      // The whole drag is one edit: one undo step.
      g.drag.drop();
      return;
    }
    if (g.kind === "move" && g.adding !== undefined) {
      if (g.plan !== undefined) g.adding.drop(g.adding.at);
      return;
    }
    if (g.kind === "move") {
      if (g.plan === undefined || !this.host.applyMove(g.plan, { offerKeep: true })) return;
      // The pick stays, the grabbed tile its primary, brought into view.
      if (this.host.isPicked(g.tileId)) this.host.selectedTileId = g.tileId;
      this.host.revealTile = true;
      return;
    }
    const before = this.host.currentPage();
    if (g.shown !== undefined && this.host.applyMove(g.shown) && before !== undefined) this.noteResizeLoss(g, before, g.shown.page);
  }

  /** Say what a resize took from its tile, over the tile's settings. */
  private noteResizeLoss(g: ResizeGesture, before: WatchPage, after: WatchPage): void {
    const model = (page: WatchPage) => {
      const tile = watchPageTiles(page).find((t) => sameWatchId(tileIdOf(t), g.tileId));
      if (tile === undefined) return undefined;
      const states = this.host.previewStates();
      return arrangeFrame({
        page, pages: [page], device: this.host.linkKind,
        ...(states === undefined ? {} : { states }),
        ...(this.host.icons === undefined ? {} : { icons: this.host.icons }),
      }, tile)?.model;
    };
    const tile = watchPageTiles(after).find((t) => sameWatchId(tileIdOf(t), g.tileId));
    const said = arrangeResizeNote(model(before), model(after), normalizeTileArrange(tile?.arrange));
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

  // ── what is drawn over the editor ──────────────────────────────────────

  /** The line at the stage's top while a tile is held: the key that changes
   * what it does. Only for a mouse or a pen. */
  hint(): string | undefined {
    const g = this.gesture;
    if (g === undefined || !g.started || !g.keys) return undefined;
    if (g.kind === "resize") return g.onlyThis ? undefined : `Hold ${OPTION_KEY} to change only this tile`;
    if (g.kind === "part") return g.drag.takesFree && !g.free ? `Hold ${OPTION_KEY} to put it exactly here` : undefined;
    if (g.adding !== undefined || g.ids.length > 1 || g.keepSizes) return undefined;
    return g.shown?.result.sized === true && g.shown.result.keep !== undefined ? `Hold ${OPTION_KEY} to keep both sizes` : undefined;
  }

  /** The carried tile and the words beside the pointer, over the whole editor
   * so nothing cuts them off. Where they stand is set on the box itself
   * (`placeOver`), which the template never binds, so following the pointer
   * draws nothing again. */
  renderOver(): TemplateResult | typeof nothing {
    const g = this.gesture;
    if (g === undefined || !g.started) return nothing;
    const carried = g.kind === "move" ? this.carried : undefined;
    return html`<div class="pe-over">
      ${carried === undefined || g.kind !== "move" ? nothing : html`<div class="pe-carry" aria-hidden="true"
        style=${`width:${carried.width}px;height:${carried.height}px;border-radius:${carried.radius}px`}>${carried.face}${g.ids.length > 1 ? html`<b class="pe-carry-n">${g.ids.length}</b>` : nothing}</div>`}
      ${g.kind === "part" ? renderCarry(g.drag) : nothing}
      ${g.shownWords === "" ? nothing : html`<div class="pe-tag" role="status">${g.shownWords}</div>`}
    </div>`;
  }

  /** Put the carried tile and the words where the pointer is. */
  placeOver(): void {
    const g = this.gesture;
    if (g === undefined || !g.started) return;
    const over = this.host.renderRoot?.querySelector?.<HTMLElement>(".pe-over");
    if (over == null || typeof over.getBoundingClientRect !== "function") return;
    const box = over.getBoundingClientRect();
    const x = g.clientX - box.left;
    const y = g.clientY - box.top;
    if (g.kind === "move") {
      over.style.setProperty("--pe-cx", `${x - g.grab.x}px`);
      over.style.setProperty("--pe-cy", `${y - g.grab.y}px`);
    }
    if (g.kind === "part" && g.drag.carry.copy !== undefined) {
      const { grab } = g.drag.carry.copy;
      over.style.setProperty("--pe-cx", `${x - grab.x}px`);
      over.style.setProperty("--pe-cy", `${y - grab.y}px`);
    }
    const tag = over.querySelector<HTMLElement>(".pe-tag");
    if (tag === null) return;
    // Right of the pointer, left of it near the edge, over a finger.
    const wide = tag.offsetWidth;
    const across = x + wide + 26 > box.width ? x - wide - 16 : x + 18;
    const down = y + (g.keys ? 16 : -64);
    over.style.setProperty("--pe-tx", `${Math.max(6, Math.min(box.width - wide - 6, across))}px`);
    over.style.setProperty("--pe-ty", `${Math.max(6, Math.min(box.height - 38, down))}px`);
  }

  endGesture(): void {
    const g = this.host.gesture;
    if (!g) return;
    this.host.gesture = undefined;
    this.carried = undefined;
    this.stopRest();
    this.letDevice();
    this.release(g.captured, g.pointerId);
    this.stopAutoScroll();
    this.disarmWindow();
    this.host.requestUpdate();
  }

  /** Escape, another page opened, or the element leaving the tree: every
   * gesture stops where it is and changes nothing. */
  cancelGestures(): void {
    const g = this.host.gesture;
    this.endGesture();
    if (g?.kind === "part") g.drag.cancel();
    this.stopAutoScroll();
    this.host.context.flushPending();
  }

  /** The box a drag scrolls: the nearest box that scrolls down from the
   * device, across shadow roots, else the document. Beside the settings that
   * is the device's own frame while its page runs past it, else the stage's
   * box (Full page); stacked, the editor or the page around it. */
  private scroller(): HTMLElement | undefined {
    let node: Node | null = this.host.renderRoot?.querySelector<HTMLElement>(".pe-frame")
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

  /** The device on the stage, as tall as its page. */
  private device(): HTMLElement | undefined {
    return this.host.renderRoot?.querySelector<HTMLElement>(".pe-frame > .pe-device") ?? undefined;
  }

  /** The device stands where it is while a tile is held. It is centered on the
   * stage, so a page that grows by the held tile's row would slide up under the
   * pointer, and the drop would land on another place than the one shown. */
  private holdDevice(): void {
    const frame = this.host.renderRoot?.querySelector<HTMLElement>(".pe-frame");
    const held = frame?.closest(".pe-whole") ?? frame;
    const around = held?.parentElement;
    if (!(held instanceof HTMLElement) || around === null || around === undefined || held.closest(".pe-wide") === null) return;
    const top = held.getBoundingClientRect().top - around.getBoundingClientRect().top + around.scrollTop - (parseFloat(getComputedStyle(around).paddingTop) || 0);
    held.style.marginTop = `${Math.max(0, top)}px`;
    held.style.marginBottom = "auto";
    held.style.alignSelf = held === frame ? "" : "flex-start";
    this.heldDevice = held;
  }

  private letDevice(): void {
    if (this.heldDevice === undefined) return;
    for (const name of ["margin-top", "margin-bottom", "align-self"]) this.heldDevice.style.removeProperty(name);
    this.heldDevice = undefined;
  }

  private heldDevice: HTMLElement | undefined;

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
      const box = this.scroller();
      if (!box) return;
      const whole = box === document.scrollingElement;
      const rect = whole ? { top: 0, bottom: window.innerHeight } : box.getBoundingClientRect();
      // The sticky top block covers the top of the editor's own box: the
      // edge to scroll up from is under it.
      const covered = box === this.host ? this.host.topHeight : 0;
      let step = autoScrollStep(g.clientY, Math.max(0, rect.top + covered), Math.min(window.innerHeight, rect.bottom), undefined, g.kind === "resize" ? PULL_SCROLL_MAX : undefined);
      // The device's frame scrolls no further than its device reaches.
      const device = this.device();
      const framed = device !== undefined && box.classList.contains("pe-frame");
      const limit = (framed ? device.offsetTop + device.offsetHeight : box.scrollHeight) - box.clientHeight;
      if (g.kind === "resize") step = cappedScrollStep(step, box.scrollTop, pullScrollLimit(limit, (device?.offsetHeight ?? g.deviceHeight) - g.deviceHeight, g.spare));
      else if (framed) step = cappedScrollStep(step, box.scrollTop, limit);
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
