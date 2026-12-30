// What moves tiles in the page editor besides the pointer: the arrow keys, the
// size row, Add a tile, Duplicate, Delete, and the page bar's One screen, Tidy
// up and Look. Each asks the moving rules (`page-moving.ts`) and makes one edit,
// one undo step; the gestures (`editor-gestures.ts`) end in `apply` too.
//
// It also holds the line at the stage's foot that says what just happened, with
// the one thing to do about it ("Make it scroll", "Keep sizes", "Undo"), and
// the pick each step was made with, which an undo brings back.

import { deleteWatchTile, findWatchPage, sameWatchId, setWatchTilePlaces, withNewTileIds } from "./edit.js";
import type { WatchPagesApplyOptions } from "./draft.js";
import { fitsOnScreen } from "./fit-rows.js";
import { type WatchPage, type WatchPageTile, type WatchPagesDocument, isMapWatchPage, isSmartWatchPage, tileEntityId, watchPageId, watchPageTiles, watchPagesOf } from "./model.js";
import { editPickedTiles } from "./multi-pick.js";
import { type PageControl, type PageLook, pageControlChanges, pageControlOf, pageLookChanges, pageLookOf, withPageControl, withPageLook } from "./page-looks.js";
import type { MoveDirection, MovePage, MovePlace, MoveResult, PageMove } from "./page-moves.js";
import { type AddAt, type OpenSpot, type PlannedMove, moveChanges, moveIdOf, movePageOf, pageScreenRows, type SettingMoves, keepPageRoom, placeAddedTiles, planMove, withMove, withMoveScrolling, withSettingMoves, withoutEmptyRows } from "./page-moving.js";
import { setWatchPageFitToScreen } from "./page-settings-model.js";
import { type StyleLevel, TILE_OWN_KEY, resolvePageStyles, resolveTileStyles, shownDocument, storeShownEdit, tileOwnKeys } from "./page-styles.js";
import { LOOK_COPY_KEY, watchTileLookOf, watchTileWithLook } from "./tile-head.js";
import { addWatchTile, watchAddRefusal } from "./tile-new.js";
import { editTile } from "./tile-settings-model.js";
import { fadeTilesOut, flashTile, rippleTiles } from "./editor-stage.js";
import { tileIdOf } from "./editor-shared.js";
import type { WaPageEditor } from "./page-editor.js";

/** What it reads and sets on `<wa-page-editor>`. */
export type EditorMovesHost = Pick<WaPageEditor,
  | "behavior" | "busy" | "contextPages" | "currentPage" | "draft" | "edit" | "editableTilePage" | "editingOff" | "focusTile" | "hass" | "levels" | "multiPicked"
  | "pickedIds" | "pictureOwnerOf" | "previewInput" | "previewKind" | "readingIds" | "renderRoot" | "requestUpdate" | "revealTile"
  | "screenOf" | "selectTile" | "selectedPageId" | "selectedTileId" | "setPick" | "stageToast" | "storedPage" | "tileButton" | "tileOn" | "tileShownName"
  | "uiState" | "undo" | "updateComplete" | "viewName">;

/** The line at the stage's foot. */
export interface StageToast {
  text: string;
  action?: { label: string; run: () => void };
  /** A second thing to do about it. */
  other?: { label: string; run: () => void };
}

/** The tiles picked, and which of them is the primary one. */
export interface TilesPicked {
  ids: readonly string[];
  primary: string | undefined;
  /** What a change of theirs was for (`editor-levels.ts`). */
  level: StyleLevel;
}

/** Where a tile not added yet would land. */
export interface AddLanding {
  plan: PlannedMove;
  /** The document with the tile on its page, or the one now when the screen has
   * no room for it. */
  document: WatchPagesDocument;
  /** The tile as the page would draw it: its size, and the looks the page and
   * its kind give it. */
  tile: WatchPageTile;
}

/** How long the line stays, ms: long enough to press its button. */
const TOAST_MS = 2800;
const TOAST_ACTION_MS = 9000;

const FULL_SCREEN_TEXT = "This screen is full";
const FULL_ROW_TEXT = "This row is full";
const SCROLL_LABEL = "Make it scroll";

/** A copy of a tile to add to the same page: a new id, out of any group, and
 * a new own id in its entity id for the kinds that carry one. */
export function duplicateOfTile(tile: WatchPageTile): WatchPageTile {
  const copy = withNewTileIds(tile);
  delete copy.groupId;
  return copy;
}

export class EditorMoves {
  /** Where Add a tile was opened from: the next tile added lands there. */
  addAt: AddAt = undefined;
  /** The tiles added since Add a tile was opened. Only they make room for the
   * next one: a tile that was there before keeps its size. */
  private arrivals: readonly string[] = [];
  private toastTimer?: ReturnType<typeof setTimeout>;
  /** The document each add gave way to, by the one it left: taking the tile out
   * again right after puts back all it moved. */
  private readonly undoAdd = new WeakMap<WatchPagesDocument, { before: WatchPagesDocument; ids: readonly string[] }>();
  /** The pick each document was left with, for an undo or a redo back to it. */
  private readonly picks = new WeakMap<WatchPagesDocument, TilesPicked>();
  private read?: { page: WatchPage; states: unknown; behavior: unknown; kind: string; width: number; height: number; on: MovePage };

  constructor(private readonly host: EditorMovesHost) {}

  // ── the line at the foot ───────────────────────────────────────────────

  toast(text: string, action?: StageToast["action"], other?: StageToast["other"]): void {
    this.closeToast();
    this.host.stageToast = { text, ...(action === undefined ? {} : { action }), ...(other === undefined ? {} : { other }) };
    this.toastTimer = setTimeout(() => this.closeToast(), action === undefined ? TOAST_MS : TOAST_ACTION_MS);
  }

  closeToast(): void {
    if (this.toastTimer !== undefined) clearTimeout(this.toastTimer);
    this.toastTimer = undefined;
    if (this.host.stageToast !== undefined) this.host.stageToast = undefined;
  }

  /** The page is full: say so, with the way out while the page is as it is
   * now. `make` is the document with the page scrolling, or undefined when even
   * that has no room. */
  private full(text: string, make?: () => WatchPagesDocument | undefined, then?: () => void): void {
    const document = this.host.draft?.document;
    if (document === undefined || make === undefined || make() === undefined) {
      this.toast(text);
      return;
    }
    this.toast(text, {
      label: SCROLL_LABEL,
      run: () => {
        if (this.host.draft?.document !== document) return;
        const next = make();
        if (next !== undefined && this.host.edit(next)) {
          then?.();
          this.host.revealTile = true;
        }
      },
    });
  }

  // ── the pick, kept with each step ──────────────────────────────────────

  pickNow(): TilesPicked {
    return { ids: this.host.pickedIds(), primary: this.host.selectedTileId, level: this.host.levels.held };
  }

  /** The document gave way to another: what was picked on it goes with it. */
  keepPick(document: WatchPagesDocument, pick: TilesPicked): void {
    this.picks.set(document, pick);
  }

  /** The pick the document shown was last left with, when it is another than
   * the one now. */
  pickOf(document: WatchPagesDocument): TilesPicked | undefined {
    const was = this.picks.get(document);
    if (was === undefined) return undefined;
    const now = this.pickNow();
    return was.level === now.level && sameWatchId(was.primary, now.primary) && was.ids.length === now.ids.length && was.ids.every((id) => now.ids.some((n) => sameWatchId(n, id))) ? undefined : was;
  }

  // ── the rules' page ────────────────────────────────────────────────────

  /** The page as the moving rules read it, on the device it is drawn on. */
  movePage(page: WatchPage): MovePage {
    const host = this.host;
    const states = host.hass?.states;
    const screen = host.screenOf(host.pictureOwnerOf(host.previewKind), page);
    const was = this.read;
    if (was !== undefined && was.page === page && was.states === states && was.behavior === host.behavior && was.kind === host.previewKind
      && was.width === screen.width && was.height === screen.height) return was.on;
    const document = host.draft?.document;
    const input = host.previewInput(page, document === undefined ? [page] : watchPagesOf(host.contextPages(document)), screen, 1);
    const on = movePageOf(page, host.previewKind, pageScreenRows(input, page), states);
    this.read = { page, states, behavior: host.behavior, kind: host.previewKind, ...screen, on };
    if (host.draft !== undefined) keepPageRoom(host.draft, on);
    return on;
  }

  /** A tile's name by its id in the moving rules. */
  names(page: WatchPage): (moveId: string) => string {
    return (moveId) => {
      const tile = watchPageTiles(page).find((t) => moveIdOf(tileIdOf(t)) === moveId);
      return tile === undefined ? "the other tile" : this.host.tileShownName(tile);
    };
  }

  /**
   * Make a move, one undo step. Says when the page or the row had no room left,
   * with "Make it scroll" when that helps, and offers "Keep sizes" after a swap
   * that traded them (`offerKeep`). Whether the page changed.
   */
  apply(planned: PlannedMove, options: { offerKeep?: boolean } = {}): boolean {
    const host = this.host;
    const before = host.draft?.document;
    const page = host.currentPage();
    if (before === undefined || page === undefined) return false;
    const pageId = watchPageId(page);
    const on = this.movePage(page);
    const { move, result } = planned;
    const changed = host.edit(withMove(before, pageId, result));
    if (result.full === "screen") this.full(FULL_SCREEN_TEXT, () => withMoveScrolling(before, pageId, on, move));
    else if (result.full === "row" && !changed) this.toast(FULL_ROW_TEXT);
    else if (changed && options.offerKeep === true && result.sized === true && result.keep !== undefined) this.offerKeep(pageId, result.keep);
    return changed;
  }

  /** Make a setting's edit with its places (`withSettingMoves`), one undo step,
   * `next` as the library keeps it. A full screen says so, and offers to let
   * the page scroll. */
  applySetting(next: WatchPagesDocument, moves: SettingMoves, apply: (next: WatchPagesDocument) => boolean): boolean {
    const page = this.canMove();
    if (page === undefined) return false;
    const moved = withSettingMoves(page, next, watchPageId(page), (p) => this.movePage(p), moves, this.host.hass?.states);
    const done = moved.document !== undefined && apply(moved.document);
    if (moved.full === "screen") this.full(FULL_SCREEN_TEXT, () => moved.scrolling);
    else if (moved.full === "row" && !done) this.toast(FULL_ROW_TEXT);
    return done;
  }

  private offerKeep(pageId: string, keep: Record<string, MovePlace>): void {
    const after = this.host.draft?.document;
    if (after === undefined) return;
    this.toast("They took each other's size", {
      label: "Keep sizes",
      run: () => { if (this.host.draft?.document === after) this.host.edit(setWatchTilePlaces(after, pageId, keep)); },
    });
  }

  private canMove(): WatchPage | undefined {
    const page = this.host.currentPage();
    return page === undefined || this.host.busy || !this.host.editableTilePage(page) ? undefined : page;
  }

  /** Any move of the page shown, by name. */
  private run(move: PageMove): MoveResult | undefined {
    const page = this.canMove();
    if (page === undefined) return undefined;
    const planned = planMove(page, this.movePage(page), move);
    this.apply(planned);
    return planned.result;
  }

  // ── the picked tiles ───────────────────────────────────────────────────

  /** An arrow key: the picked tiles one place on, trading with what is there. */
  step(to: MoveDirection): void {
    const ids = this.host.pickedIds().map(moveIdOf);
    if (ids.length > 0 && moveChanges(this.run({ do: "step", ids, to }))) this.host.revealTile = true;
  }

  /** The picked tiles' width or height, or with `by` that much more of it. */
  size(to: { cols?: number; rows?: number; by?: boolean }): void {
    const ids = this.host.pickedIds().map(moveIdOf);
    if (ids.length > 0 && moveChanges(this.run({ do: "size", ids, ...to }))) this.host.revealTile = true;
    else this.host.requestUpdate();
  }

  /** The tile nearest to one of `ids`, by where they stand on the page, that
   * is not one of them. */
  private nearest(page: WatchPage, ids: readonly string[]): string | undefined {
    const on = this.movePage(page);
    const middle = (t: MovePlace) => [t.col + t.colSpan / 2, t.row + t.rowSpan / 2] as const;
    const gone = new Set(ids.map(moveIdOf));
    const from = on.tiles.find((t) => t.id === moveIdOf(ids[0] ?? ""));
    if (from === undefined) return undefined;
    const [x, y] = middle(from);
    const far = (id: string): number => {
      const t = on.tiles.find((o) => o.id === moveIdOf(id));
      if (t === undefined) return Infinity;
      const [a, b] = middle(t);
      return Math.hypot(a - x, b - y);
    };
    return this.host.readingIds(page).filter((id) => !gone.has(moveIdOf(id))).sort((a, b) => far(a) - far(b))[0];
  }

  /** Delete the tile named, or every picked one, in one edit: its row mates take
   * its width, a row that was its alone closes, and the nearest tile is picked. */
  remove(tileId?: string): void {
    const page = this.canMove();
    if (page === undefined) return;
    const ids = tileId === undefined ? this.host.pickedIds(page) : [tileId];
    const first = ids[0] === undefined ? undefined : this.host.tileOn(page, ids[0]);
    if (first === undefined) return;
    const name = this.host.tileShownName(first);
    if (this.takeOff(ids)) this.toast(ids.length > 1 ? `${ids.length} tiles removed` : `${name} removed`, { label: "Undo", run: () => this.host.undo() });
  }

  /** Tiles off the page in one step, as Delete does it. Whether they went. */
  takeOff(ids: readonly string[]): boolean {
    const host = this.host;
    const page = this.canMove();
    const document = host.draft?.document;
    if (page === undefined || document === undefined || ids.length === 0) return false;
    const pageId = watchPageId(page);
    const { result } = planMove(page, this.movePage(page), { do: "remove", ids: ids.map(moveIdOf) });
    let next = withMove(document, pageId, result);
    for (const id of ids) next = deleteWatchTile(next, pageId, id);
    if (next === document) return false;
    const near = this.nearest(page, ids);
    const gone = ids.some((id) => sameWatchId(id, host.selectedTileId));
    const left = host.pickedIds(page).filter((id) => !ids.some((other) => sameWatchId(other, id)));
    fadeTilesOut(host, ids);
    if (!host.edit(next)) return false;
    // Others of the pick stay picked; with none left, the nearest tile is.
    if (gone && left.length === 0) host.selectTile(near);
    host.focusTile(left[0] ?? near);
    return true;
  }

  /** Why a tile cannot be copied onto its own page, or undefined when it can. */
  duplicateRefusal(page: WatchPage, tile: WatchPageTile): string | undefined {
    const document = this.host.draft?.document;
    if (document === undefined || tileIdOf(tile) === "") return "This tile cannot be copied.";
    if (this.host.busy || this.host.editingOff(page)) return `Turn off ${this.host.viewName} to copy a tile.`;
    const refusal = watchAddRefusal(document, watchPageId(page), tileEntityId(duplicateOfTile(tile)));
    if (refusal === undefined) return undefined;
    return refusal === "onPage" ? "A page holds this tile once only." : "This page takes no more tiles.";
  }

  /** Copy the tile named, or every picked one that may be copied, onto the page
   * in one edit, each the size it is, and pick the copies. */
  duplicate(tileId?: string): void {
    const host = this.host;
    const page = this.canMove();
    const document = host.draft?.document;
    if (page === undefined || document === undefined) return;
    const pageId = watchPageId(page);
    let next = document;
    let refused: string | undefined;
    let name = "";
    const copies: string[] = [];
    for (const id of tileId === undefined ? host.pickedIds(page) : [tileId]) {
      const tile = host.tileOn(page, id);
      if (tile === undefined) continue;
      const refusal = this.duplicateRefusal(page, tile);
      if (refusal !== undefined) {
        refused ??= refusal;
        continue;
      }
      // As the library keeps it, so the copy follows what the tile follows.
      const copy = duplicateOfTile(watchPageTiles(host.storedPage() ?? page).find((t) => sameWatchId(tileIdOf(t), id)) ?? tile);
      const added = addWatchTile(next, pageId, copy);
      if (added === next) continue;
      next = added;
      name ||= host.tileShownName(tile);
      copies.push(copy.id as string);
    }
    if (copies.length === 0) {
      if (refused !== undefined) this.toast(refused);
      return;
    }
    this.place(page, next, pageId, { keepSize: true }, (d) => host.edit(d), () => {
      host.setPick(copies, copies[copies.length - 1]);
      host.revealTile = true;
      host.focusTile(copies[copies.length - 1]);
      this.flash(copies);
      this.toast(copies.length > 1 ? `${copies.length} tiles duplicated` : `${name} duplicated`);
    });
  }

  // ── adding ─────────────────────────────────────────────────────────────

  /** Add a tile opened, from a dashed spot or not. */
  openedAt(spot: OpenSpot | undefined): void {
    this.addAt = spot === undefined ? undefined : spot.end === true ? "end" : spot.place;
    this.arrivals = [];
  }

  /** The Add a tile view's edit: a tile it added goes where the view was opened
   * from, else where the rules find it room. */
  applyAdd(next: WatchPagesDocument, apply: (next: WatchPagesDocument, options?: WatchPagesApplyOptions) => boolean, options?: WatchPagesApplyOptions): boolean {
    const page = this.host.currentPage();
    const pageId = page === undefined ? "" : watchPageId(page);
    const nextPage = page === undefined ? undefined : findWatchPage(next, pageId);
    if (page === undefined || nextPage === undefined || isMapWatchPage(nextPage) || isSmartWatchPage(nextPage)) return apply(next, options);
    const had = new Set(watchPageTiles(page).map((t) => moveIdOf(tileIdOf(t))));
    const added = watchPageTiles(nextPage).map(tileIdOf).filter((id) => id !== "" && !had.has(moveIdOf(id)));
    if (added.length === 0) return apply(next, options);
    const at = this.addAt;
    const before = this.host.draft?.document;
    return this.place(page, this.dressed(next, pageId, added), pageId, { mates: this.arrivals, ...(at === undefined ? {} : { at }) }, (d) => apply(d, options), (scrolled) => {
      this.addAt = undefined;
      this.arrivals = [...this.arrivals, ...added.map(moveIdOf)];
      this.closeToast();
      const now = this.host.draft?.document;
      if (now !== undefined && before !== undefined) this.undoAdd.set(now, { before, ids: added });
      if (scrolled) this.host.selectTile(added[added.length - 1]);
      this.flash(added);
    });
  }

  /** The new tiles `ids` in the look the page wears, when it wears one a new
   * tile does not come in, and sliders where the page's own are. Only they
   * change. */
  private dressed(document: WatchPagesDocument, pageId: string, ids: readonly string[]): WatchPagesDocument {
    const page = this.host.storedPage();
    const look = page === undefined || watchPageTiles(page).length === 0 ? undefined : pageLookOf(page);
    const looks = look !== undefined && look !== "standard" && look !== "color";
    const slides = page !== undefined && pageControlOf(page) === "slider";
    const picked = ids.filter((id) => tileOwnKeys(this.newTile(document, pageId, id)).includes("tileControl"));
    if (!looks && !slides) return this.settled(document, pageId, picked);
    const controlled = slides ? withPageControl(document, pageId, "slider") : document;
    const worn = findWatchPage(looks ? withPageLook(controlled, pageId, look) : controlled, pageId);
    const wears = (id: string) => (worn === undefined ? undefined : watchPageTiles(worn).find((t) => sameWatchId(tileIdOf(t), id)));
    const dressed = ids.reduce((d, id) => editTile(d, pageId, id, (tile) => {
      const there = wears(id);
      if (there === undefined || !picked.includes(id)) return there ?? tile;
      // Picked by its look: it wears the page's, and stays what it is.
      const { tileControl: _page, ...rest } = there;
      const own = [...new Set([...tileOwnKeys(there), "tileControl"])];
      return { ...rest, ...(tile.tileControl === undefined ? {} : { tileControl: tile.tileControl }), [TILE_OWN_KEY]: own } as WatchPageTile;
    }), document);
    return this.settled(dressed, pageId, picked);
  }

  private newTile(document: WatchPagesDocument, pageId: string, id: string): WatchPageTile {
    const page = findWatchPage(document, pageId);
    return (page === undefined ? undefined : watchPageTiles(page).find((t) => sameWatchId(tileIdOf(t), id))) ?? {};
  }

  /** The tiles `ids`, whose control was picked, without that word where no
   * layer of the page would change it. */
  private settled(document: WatchPagesDocument, pageId: string, ids: readonly string[]): WatchPagesDocument {
    const page = findWatchPage(document, pageId);
    return page === undefined ? document : ids.reduce((d, id) => editTile(d, pageId, id, (tile) => {
      const own = tileOwnKeys(tile).filter((key) => key !== "tileControl");
      const { [TILE_OWN_KEY]: _own, ...bare } = tile;
      const free = (own.length === 0 ? bare : { ...bare, [TILE_OWN_KEY]: own }) as WatchPageTile;
      return resolveTileStyles(free, page).tileControl === tile.tileControl ? free : tile;
    }), document);
  }

  /** Where `tile`, one not on the page, would land if it were added at `at`, by
   * the rules that place it when it is. Undefined where none can be added. */
  landing(tile: WatchPageTile, at: AddAt = this.addAt): AddLanding | undefined {
    const host = this.host;
    const page = host.currentPage();
    const document = host.draft?.document;
    if (page === undefined || document === undefined || !host.editableTilePage(page)) return undefined;
    const pageId = watchPageId(page);
    const id = tileIdOf(tile);
    const added = addWatchTile(document, pageId, tile, true);
    if (added === document) return undefined;
    const next = this.dressed(added, pageId, [id]);
    const nextPage = findWatchPage(next, pageId);
    if (nextPage === undefined) return undefined;
    const states = host.hass?.states;
    const placed = placeAddedTiles(page, next, nextPage, pageId, this.movePage(page), { mates: this.arrivals, ...this.nearPicked(), ...(at === undefined ? {} : { at }), ...(states === undefined ? {} : { states }) });
    const after = placed.document === undefined ? undefined : findWatchPage(placed.document, pageId);
    const there = host.tileOn(after ?? nextPage, id) ?? tile;
    return {
      plan: { move: { do: "add", tile: { id: moveIdOf(id), kind: "" } }, result: placed.result ?? { how: "none", places: {}, changed: [] }, page: after === undefined ? page : resolvePageStyles(after) },
      document: placed.document ?? document,
      tile: resolveTileStyles(there, after ?? nextPage),
    };
  }

  /** The same for several at once: `next` has them on the page, not placed yet.
   * Undefined where they do not all fit. */
  landingAll(next: WatchPagesDocument, ids: readonly string[]): WatchPagesDocument | undefined {
    const page = this.host.currentPage();
    if (page === undefined || !this.host.editableTilePage(page)) return undefined;
    const pageId = watchPageId(page);
    const dressed = this.dressed(next, pageId, ids);
    const nextPage = findWatchPage(dressed, pageId);
    const states = this.host.hass?.states;
    const at = this.addAt;
    return nextPage === undefined ? undefined
      : placeAddedTiles(page, dressed, nextPage, pageId, this.movePage(page), { mates: this.arrivals, ...this.nearPicked(), ...(at === undefined ? {} : { at }), ...(states === undefined ? {} : { states }) }).document;
  }

  /** Take a tile added a moment ago out again: with nothing changed since, the
   * page is as it was before the add, else as Delete leaves it. */
  takeOut(tileId: string): void {
    const host = this.host;
    const now = host.draft?.document;
    const page = this.canMove();
    const was = now === undefined ? undefined : this.undoAdd.get(now);
    const tile = page === undefined ? undefined : host.tileOn(page, tileId);
    if (was === undefined || was.ids.length !== 1 || !sameWatchId(was.ids[0], tileId) || page === undefined || tile === undefined) {
      // A check taken off leaves the tiles around it as they are.
      if (now !== undefined && page !== undefined && tile !== undefined) {
        const on = this.movePage(page), pageId = watchPageId(page), near = this.nearest(page, [tileId]);
        const name = host.tileShownName(tile);
        fadeTilesOut(host, [tileId]);
        if (!host.edit(withoutEmptyRows(deleteWatchTile(now, pageId, tileId), pageId, on, on.tiles.filter((t) => t.id === moveIdOf(tileId))))) return;
        if (sameWatchId(host.selectedTileId, tileId)) host.selectTile(near);
        this.toast(`${name} taken out again`, { label: "Undo", run: () => host.undo() });
        return;
      }
      this.remove(tileId);
      return;
    }
    const name = host.tileShownName(tile);
    const near = this.nearest(page, [tileId]);
    fadeTilesOut(host, [tileId]);
    if (!host.edit(was.before)) return;
    if (sameWatchId(host.selectedTileId, tileId)) host.selectTile(near);
    this.toast(`${name} taken out again`, { label: "Undo", run: () => host.undo() });
  }

  /** Make the edit with the new tiles of `next` in their places. On a full
   * screen nothing is added, and the line at the foot offers to let it scroll. */
  private place(page: WatchPage, next: WatchPagesDocument, pageId: string, how: { at?: AddAt; keepSize?: boolean; mates?: readonly string[] },
    apply: (next: WatchPagesDocument) => boolean, then: (scrolled: boolean) => void): boolean {
    const nextPage = findWatchPage(next, pageId);
    if (nextPage === undefined) return false;
    const states = this.host.hass?.states;
    const placed = placeAddedTiles(page, next, nextPage, pageId, this.movePage(page), { ...how, ...this.nearPicked(), ...(states === undefined ? {} : { states }) });
    if (placed.document === undefined) {
      const { scrolling } = placed;
      this.full(FULL_SCREEN_TEXT, () => scrolling, () => then(true));
      return false;
    }
    if (!apply(placed.document)) return false;
    then(false);
    return true;
  }

  /** On an iPad page a new tile goes to the column of the picked one. */
  private nearPicked(): { near?: string } {
    const id = this.host.selectedTileId;
    return id === undefined ? {} : { near: moveIdOf(id) };
  }

  private flash(ids: readonly string[]): void {
    void this.host.updateComplete.then(() => { for (const id of ids) flashTile(this.host, id); });
  }

  /** A change to several tiles spreads out from the picked one, once drawn. */
  private ripple(ids: readonly string[]): void {
    const from = this.host.selectedTileId;
    void this.host.updateComplete.then(() => rippleTiles(this.host, ids, from));
  }

  // ── a tile's look, copied ──────────────────────────────────────────────

  copyLook(): void {
    const page = this.host.currentPage();
    const id = this.host.selectedTileId;
    const tile = page === undefined || id === undefined ? undefined : this.host.tileOn(page, id);
    if (tile === undefined) return;
    this.host.uiState.set(LOOK_COPY_KEY, watchTileLookOf(tile));
    this.host.requestUpdate();
    this.toast("Look copied. Pick other tiles, then paste it.");
  }

  pasteLook(): void {
    const look = this.host.uiState.get(LOOK_COPY_KEY) as Record<string, unknown> | undefined;
    const page = this.canMove();
    const document = this.host.draft?.document;
    if (page === undefined || document === undefined) return;
    if (look === undefined) {
      this.toast("Copy a tile's look first");
      return;
    }
    const pageId = watchPageId(page);
    const ids = this.host.pickedIds(page);
    const next = editPickedTiles(shownDocument(document), pageId, ids, (d, id) => editTile(d, pageId, id, (tile) => watchTileWithLook(tile, look)));
    if (this.host.edit(storeShownEdit(document, next, { level: "tile" }))) this.ripple(ids);
  }

  // ── the page bar ───────────────────────────────────────────────────────

  /** One screen or Scrolls. Going to one screen the tiles give rows until the
   * page fits, in the same step. A page with too much on it stays as it is, and
   * may still be drawn smaller on the device. */
  oneScreen(one: boolean): void {
    const page = this.canMove();
    const document = this.host.draft?.document;
    if (page === undefined || document === undefined || fitsOnScreen(page, this.host.previewKind) === one) {
      this.host.requestUpdate();
      return;
    }
    const pageId = watchPageId(page);
    const keyed = (d: WatchPagesDocument) => setWatchPageFitToScreen(d, pageId, one, this.host.previewKind);
    if (!one) {
      this.host.edit(keyed(document));
      return;
    }
    const { result } = planMove(page, { ...this.movePage(page), one: true }, { do: "fit" });
    if (result.how !== "full") {
      this.host.edit(keyed(withMove(document, pageId, result)));
      return;
    }
    this.host.requestUpdate();
    this.toast("This is too much for one screen", {
      label: "Shrink it",
      run: () => { if (this.host.draft?.document === document) this.host.edit(keyed(document)); },
    });
  }

  /** A setting of the page took room from its tiles, or gave some back (a title
   * over them): a one screen page that fitted fits again, and a full one is
   * full again, in the same step as the setting. `next` as it is otherwise. */
  keepScreen(before: WatchPagesDocument, next: WatchPagesDocument): WatchPagesDocument {
    const id = watchPageId(this.host.currentPage() ?? {} as WatchPage);
    const was = findWatchPage(before, id);
    const now = findWatchPage(next, id);
    if (was === undefined || now === undefined || !fitsOnScreen(was, this.host.previewKind) || !fitsOnScreen(now, this.host.previewKind)) return next;
    const on = this.movePage(now);
    const from = this.movePage(was);
    if (on.rows === from.rows || on.tiles.length !== from.tiles.length) return next;
    const same = on.tiles.every((t, i) => { const f = from.tiles[i]!; return t.id === f.id && t.col === f.col && t.row === f.row && t.colSpan === f.colSpan && t.rowSpan === f.rowSpan; });
    const foot = Math.max(0, ...from.tiles.map((t) => t.row + t.rowSpan));
    if (!same || foot > from.rows || (on.rows > from.rows ? foot < from.rows : foot <= on.rows)) return next;
    return withMove(next, id, planMove(now, on, { do: on.rows > from.rows ? "fill" : "fit" }).result);
  }

  /** An empty place goes: the tiles around it take it. */
  close(at: MovePlace): void {
    this.run({ do: "close", at });
  }

  tidy(): void {
    const result = this.run({ do: "tidy" });
    if (result !== undefined && !moveChanges(result) && result.full === undefined) this.toast("Already tidy");
  }

  /** A one screen page's tiles taller until they reach the screen's foot. */
  fill(): void {
    const result = this.run({ do: "fill" });
    if (result !== undefined && !moveChanges(result)) this.toast("The page already fills the screen");
  }

  look(look: PageLook, also: (document: WatchPagesDocument) => WatchPagesDocument = (d) => d): void {
    const page = this.canMove();
    const document = this.host.draft?.document;
    if (page === undefined || document === undefined) return;
    const ids = pageLookChanges(this.host.storedPage() ?? page, look);
    if (!this.host.edit(also(withPageLook(document, watchPageId(page), look)))) return;
    this.ripple(ids);
    this.host.levels.offerKeep(document, watchPageId(page), ids);
  }

  /** The page's lights, fans and shades as buttons or as sliders. */
  control(control: PageControl): void {
    const page = this.canMove();
    const document = this.host.draft?.document;
    if (page === undefined || document === undefined) return;
    const ids = pageControlChanges(this.host.storedPage() ?? page, control);
    if (!this.host.edit(withPageControl(document, watchPageId(page), control))) return;
    this.ripple(ids);
    this.host.levels.offerKeep(document, watchPageId(page), ids);
  }
}
