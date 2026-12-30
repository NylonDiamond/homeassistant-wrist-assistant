// The moving rules (`page-moves.ts`) for a page as it is stored: a page's
// document goes in as the tiles, the device and the rows the rules know, and
// what a move found goes back as an edit. Pure, with no pointer and no picture.
//
// The stage's gestures (`editor-gestures.ts`), the arrow keys, the size row,
// Add a tile, Delete and the page bar all move tiles through here, so the
// panel has one set of rules, the iPhone editor's.

import { type PageKind, drawnAs, pageColumns } from "../page-kind.js";
import { type WatchEditOptions, WATCH_EDITOR_MAX_ROWS, sameWatchId, setWatchTilePlaces, watchPageWithPlaces, watchTileMoveIds } from "./edit.js";
import { DESIGNER_KIND } from "./designer-budget.js";
import { liveTileFaceIn } from "./live-home.js";
import { LIVE_CONTROL, isLiveTile } from "./live-tiles.js";
import { fitsOnScreen } from "./fit-rows.js";
import type { HassEntityState } from "../ha-api.js";
import {
  type MoveDirection,
  type MoveNewTile,
  type MovePage,
  type MovePlace,
  type MoveResult,
  type MoveSide,
  type MoveTile,
  type PageMove,
  pageAfter,
} from "./page-moves.js";
import { closeGap, closeLeft, makeItScroll, movePage, pageBlanks, pageEnds, pageGaps } from "./pad-moves.js";
import { type WatchPage, type WatchPageTile, type WatchPagesDocument, WATCH_GRID_COLUMNS, WATCH_GRID_SPACING, tileEntityId, tileGeometry, tileKind, watchPageTiles, watchPagesOf } from "./model.js";
import { setWatchPageFitToScreen } from "./page-settings-model.js";
import { resolvePageStyles, resolveTileStyles, shownDocument } from "./page-styles.js";
import { type WatchPagePreviewInput, watchFitHeight, watchPreviewSideInset } from "./preview.js";
import { watchTileControl, watchTileHasControl } from "./tile-control-model.js";
import { WATCH_TILE_DEFAULTS } from "./tile-new.js";

/** A tile's name in the moving rules: its id in capitals. */
export function moveIdOf(id: string): string {
  return id.toUpperCase();
}

/** How many rows the device in the picture shows without a scroll, its rows
 * as tall as a column is wide. */
export function pageScreenRows(input: Pick<WatchPagePreviewInput, "screen" | "pages" | "page" | "phone" | "behavior" | "appVersion">, page: WatchPage): number {
  const whole = { ...input, page };
  const side = watchPreviewSideInset(whole);
  const columns = pageColumns(page);
  const unit = (Math.max(1, input.screen.width - side * 2) - (columns - 1) * WATCH_GRID_SPACING) / columns;
  return Math.max(1, Math.floor((watchFitHeight(whole, page) + WATCH_GRID_SPACING) / (unit + WATCH_GRID_SPACING)));
}

/** What the rules need to know of a tile besides its place. `tile` is one with
 * the page's and its kind's looks on it: a slider set for every light makes a
 * light as tall as a slider asks for. */
function traitsOf(tile: WatchPageTile, id: string, states: Readonly<Record<string, HassEntityState>> | undefined) {
  const now = watchTileControl(tile);
  const control = now === LIVE_CONTROL || watchTileHasControl(tile, states) ? now : "button";
  const live = control === LIVE_CONTROL ? liveTileFaceIn(tile, states)?.id : undefined;
  const group = typeof tile.groupId === "string" && tile.groupId !== "" ? tile.groupId.toUpperCase() : undefined;
  return {
    id,
    kind: tileKind(tileEntityId(tile)),
    ...(control === "button" ? {} : { control }),
    ...(live === undefined ? {} : { live }),
    ...(group === undefined ? {} : { group }),
  };
}

/** The page as the rules read it. `rows` is `pageScreenRows`. */
export function movePageOf(page: WatchPage, kind: PageKind, rows: number, states?: Readonly<Record<string, HassEntityState>>): MovePage {
  const ids = watchTileMoveIds(page);
  const tiles: MoveTile[] = watchPageTiles(resolvePageStyles(page)).map((tile, index) => ({ ...traitsOf(tile, ids[index]!, states), ...tileGeometry(tile) }));
  const columns = pageColumns(page);
  return { device: drawnAs(kind), rows, one: fitsOnScreen(page, kind), ...(columns === WATCH_GRID_COLUMNS ? {} : { columns }), tiles };
}

/** Whether a move leaves the page another than it was. */
export function moveChanges(result: MoveResult | undefined): boolean {
  return result !== undefined && result.changed.length > 0 && result.how !== "none" && result.how !== "full";
}

/** A move on a page: its result, the page to draw and the edit to make. */
export interface PlannedMove {
  move: PageMove;
  result: MoveResult;
  /** The page as the move leaves it, or as it was when it changes nothing. */
  page: WatchPage;
}

/** What `move` would do to `page`. */
export function planMove(page: WatchPage, on: MovePage, move: PageMove): PlannedMove {
  const result = movePage(on, move);
  return { move, result, page: moveChanges(result) ? watchPageWithPlaces(page, result.places) : page };
}

/** The document after a move. The very document when it changes nothing. */
export function withMove(document: WatchPagesDocument, pageId: string, result: MoveResult | undefined, options?: WatchEditOptions): WatchPagesDocument {
  return result !== undefined && moveChanges(result) ? setWatchTilePlaces(document, pageId, result.places, options) : document;
}

/** `planMove` for an edge pulled down, which goes as far as the page does. The
 * rules refuse a page that would run past its last row; a pull that asks for
 * more stops there, rather than give the tile back the size it had. */
export function planPull(page: WatchPage, on: MovePage, move: Extract<PageMove, { do: "pull" }>): PlannedMove {
  const asked = planMove(page, on, move);
  const rows = move.rows ?? 0;
  const end = Math.max(0, ...on.tiles.map((t) => t.row + t.rowSpan));
  if (rows <= 0 || (move.side !== "bottom" && move.side !== "corner") || on.one || end + rows <= WATCH_EDITOR_MAX_ROWS || moveChanges(asked.result)) return asked;
  // The rows it can have run from none to some number: halve in on the last.
  let best = planMove(page, on, { ...move, rows: 0 });
  for (let low = 1, high = Math.min(rows, WATCH_EDITOR_MAX_ROWS); low <= high;) {
    const middle = (low + high) >> 1;
    const got = planMove(page, on, { ...move, rows: middle });
    if (moveChanges(got.result)) {
      best = got;
      low = middle + 1;
    } else high = middle - 1;
  }
  return best;
}

/** "Make it scroll": the move again on the page as one that scrolls, with the
 * page's One screen off, in one document. Undefined when the move still finds
 * no room. */
export function withMoveScrolling(document: WatchPagesDocument, pageId: string, on: MovePage, move: PageMove, options?: WatchEditOptions): WatchPagesDocument | undefined {
  const result = makeItScroll(on, move);
  if (!moveChanges(result)) return undefined;
  return setWatchPageFitToScreen(setWatchTilePlaces(document, pageId, result.places, options), pageId, false, on.device);
}

// ── the open spots ───────────────────────────────────────────────────────

/** A dashed spot on the page to add a tile in: a gap between the tiles, or
 * the end of a page that scrolls. */
export interface OpenSpot {
  place: MovePlace;
  end?: true;
}

/** How tall the spot at the end of a page is. */
export const END_SPOT_ROWS = 3;

/** The page's open spots, from the top: every gap a tile fits in, and one
 * under the last tile while the page scrolls. One at the top of an empty page. */
export function openSpots(on: MovePage, lastRow: number): OpenSpot[] {
  if (on.tiles.length === 0) return [{ place: { col: 0, row: 0, colSpan: WATCH_GRID_COLUMNS, rowSpan: END_SPOT_ROWS }, end: true }];
  const spots: OpenSpot[] = pageGaps(on).map((place) => ({ place }));
  // An iPad page has an end under each of its columns: that one is a place.
  const end = (on.columns ?? WATCH_GRID_COLUMNS) === WATCH_GRID_COLUMNS ? { end: true as const } : {};
  if (!on.one) for (const place of pageEnds(on, END_SPOT_ROWS)) if (place.row + END_SPOT_ROWS <= lastRow) spots.push({ place, ...end });
  return spots;
}

/** An empty place the tiles around it can take, for its minus. */
export interface ClosingSpot {
  place: MovePlace;
  /** Too small for a new tile: it has no dashed spot to add one in. */
  small?: true;
}

/** The empty places that can go, the small ones too. */
export function closingSpots(on: MovePage): ClosingSpot[] {
  const all: ClosingSpot[] = [...pageGaps(on).map((place) => ({ place })), ...pageBlanks(on).map((place) => ({ place, small: true as const }))];
  return all.filter((spot) => moveChanges(closeGap(on, spot.place)));
}

// ── adding ───────────────────────────────────────────────────────────────

/** The new tile as the rules take it. A tile that came with a size of its own
 * (a designer tile, a Home map, one taken from another page) asks for that
 * size; a plain new one takes its kind's. A live tile keeps its face's own
 * width too: lights stand beside each other, each as narrow as it is meant. */
function newTileOf(tile: WatchPageTile, page: WatchPage, states: Readonly<Record<string, HassEntityState>> | undefined, keepSize: boolean): MoveNewTile {
  const g = tileGeometry(tile);
  const plain = WATCH_TILE_DEFAULTS.tile;
  // A tile made the size of the page's others keeps it.
  const inLine = watchPageTiles(page).filter((t) => t.colSpan === tile.colSpan && t.rowSpan === tile.rowSpan).length > 3;
  const own = keepSize || inLine || g.colSpan !== plain.colSpan || g.rowSpan !== plain.rowSpan;
  return { ...traitsOf(resolveTileStyles(tile, page), moveIdOf(typeof tile.id === "string" ? tile.id : ""), states), ...(own ? { colSpan: g.colSpan, rowSpan: g.rowSpan } : {}), ...(keepSize || isLiveTile(tile) ? { keepsWidth: true } : {}) };
}

export type AddAt = MovePlace | { x: number; y: number } | "end" | undefined;

export interface PlacedAdd {
  /** The document with the new tiles in place, or undefined when the page's
   * one screen has no room for them. */
  document?: WatchPagesDocument;
  /** The same with the page made to scroll, when it is full. */
  scrolling?: WatchPagesDocument;
  /** What the rules made of the last tile. Undefined when there was none. */
  result?: MoveResult;
}

/**
 * Place the tiles `next` has over `before` by the moving rules: the first at
 * `at`, the rest where they fit best, sharing rows with each other and with `mates`
 * but with no tile that was there before those, and on an iPad page in the
 * column of `near`, the picked tile. A tile
 * the rules give no place to keeps the one it came with.
 */
export function placeAddedTiles(
  before: WatchPage,
  next: WatchPagesDocument,
  nextPage: WatchPage,
  pageId: string,
  on: MovePage,
  options: { at?: AddAt; keepSize?: boolean; states?: Readonly<Record<string, HassEntityState>>; mates?: readonly string[]; near?: string } = {},
): PlacedAdd {
  const had = new Set(watchTileMoveIds(before));
  const ids = watchTileMoveIds(nextPage);
  const added = watchPageTiles(nextPage).filter((tile, index) => !had.has(ids[index]!) && typeof tile.id === "string" && tile.id !== "");
  if (added.length === 0) return { document: next };
  let result: MoveResult | undefined;
  const run = (page: MovePage): { places: Record<string, MovePlace>; full: boolean } => {
    let now = page;
    let places: Record<string, MovePlace> = {};
    let at = options.at;
    const mates = [...(options.mates ?? [])];
    for (const tile of added) {
      const asks = { ...newTileOf(tile, nextPage, options.states, options.keepSize === true), mates: [...mates], ...(options.near === undefined ? {} : { near: options.near }) };
      result = movePage(now, { do: "add", tile: asks, ...(at === undefined ? {} : { at }) });
      at = undefined;
      if (result.how === "full") return { places, full: true };
      if (!moveChanges(result)) continue;
      places = result.places;
      now = pageAfter(now, result, asks);
      mates.push(asks.id);
    }
    return { places, full: false };
  };
  const got = run(on);
  const said = result === undefined ? {} : { result };
  if (!got.full) return { document: setWatchTilePlaces(next, pageId, got.places), ...said };
  const wide = run({ ...on, one: false });
  if (wide.full) return said;
  return { ...said, scrolling: setWatchPageFitToScreen(setWatchTilePlaces(next, pageId, wide.places), pageId, false, on.device) };
}

// ── a setting that moves tiles ───────────────────────────────────────────

/** The size a setting asks for one tile: a camera's to fit its picture, a
 * design's to fit its shape. */
export interface TileSize {
  id: string;
  cols?: number;
  rows?: number;
  /** It must be that wide: where its row has no room it gets one of its own. */
  whole?: true;
}

/** What else an edit in the settings does to the page's places: the sizes it
 * asks for, or `replaced`, tiles taken out for others that take their place. */
export interface SettingMoves {
  sizes?: readonly TileSize[];
  /** Other sizes for all of `sizes`, tried in turn where a row leaves some of
   * them another size than the rest. */
  instead?: readonly (readonly [cols: number, rows: number])[];
  replaced?: true;
}

export interface MovedEdit {
  /** The edit with its places. Undefined when it needs room the page's one
   * screen does not have. */
  document?: WatchPagesDocument;
  /** Room ran out: `document` then has the tile grown part of the way. */
  full?: "screen" | "row";
  /** The same with the page made to scroll, when its screen is full. */
  scrolling?: WatchPagesDocument;
}

/** The page with the designer tile `id` as one that takes any size. A pull of
 * its edge keeps its shape, but a size picked by name is a shape picked too. */
function anyShape(on: MovePage, id: string): MovePage {
  return { ...on, tiles: on.tiles.map((t) => (t.id === id && t.kind === DESIGNER_KIND ? { ...t, kind: "template" } : t)) };
}

/** `document` with its tiles at `sizes`, one after the other, each making the
 * room it needs. `on` is the page as `document` has it. */
export function withTileSizes(document: WatchPagesDocument, pageId: string, on: MovePage, sizes: readonly TileSize[]): MovedEdit {
  const run = (page: MovePage) => {
    let now = page;
    let next = document;
    let full: MoveResult["full"];
    const make = (move: PageMove, id: string): MoveResult => {
      const result = movePage(anyShape(now, id), move);
      if (moveChanges(result)) {
        next = withMove(next, pageId, result);
        now = pageAfter(now, result);
      }
      return result;
    };
    for (const { id: of, cols, rows, whole } of sizes) {
      const id = moveIdOf(of), size: PageMove = { do: "size", ids: [id], ...(cols === undefined ? {} : { cols }), ...(rows === undefined ? {} : { rows }) };
      const had = { next, now }, result = make(size, id), first = { next, now };
      full ??= result.full;
      // A row that has other tiles gives only so much at once. Then the tile
      // gets one of its own, if that makes it as wide as it asked to be.
      const isShort = () => whole === true && cols !== undefined && (now.tiles.find((t) => t.id === id)?.colSpan ?? cols) < cols;
      if (!isShort() || result.full !== undefined) continue;
      if (make(size, id).full === undefined && !isShort()) continue;
      ({ next, now } = had);
      make({ do: "step", ids: [id], to: "up" }, id);
      if (make(size, id).full !== undefined || isShort()) ({ next, now } = first);
    }
    return { document: next, ...(full === undefined ? {} : { full }) };
  };
  const got = run(on);
  if (got.full !== "screen") return got;
  return { ...got, scrolling: setWatchPageFitToScreen(run({ ...on, one: false }).document, pageId, false, on.device) };
}

/** `next`, an edit that took tiles off `before` and put others on: the first
 * new one goes where the first of the others was, the rest beside it or where
 * they fit. With none new, the page closes up as Delete closes it. `on` is the
 * page as it was before. */
export function withTilesReplaced(before: WatchPage, next: WatchPagesDocument, pageId: string, on: MovePage, states?: Readonly<Record<string, HassEntityState>>): MovedEdit {
  const nextPage = watchPagesOf(next).find((p) => sameWatchId(p.id, pageId));
  if (nextPage === undefined) return { document: next };
  const kept = new Set(watchTileMoveIds(nextPage));
  const had = new Set(watchTileMoveIds(before));
  const gone = on.tiles.filter((t) => !kept.has(t.id));
  const added = watchPageTiles(nextPage).find((t) => typeof t.id === "string" && !had.has(moveIdOf(t.id)));
  if (added === undefined) return { document: withMove(next, pageId, movePage(on, { do: "remove", ids: gone.map((t) => t.id) })) };
  const at = [...gone].sort((a, z) => a.row - z.row || a.col - z.col)[0];
  const size = tileGeometry(added);
  const placed = placeAddedTiles(before, next, nextPage, pageId, { ...on, tiles: on.tiles.filter((t) => kept.has(t.id)) }, {
    ...(at === undefined ? {} : { at: { col: at.col, row: at.row, colSpan: Math.min(at.colSpan, size.colSpan), rowSpan: Math.min(at.rowSpan, size.rowSpan) } }),
    keepSize: true,
    ...(states === undefined ? {} : { states }),
  });
  const closed = (document: WatchPagesDocument | undefined) => (document === undefined ? undefined : withoutEmptyRows(document, pageId, on, gone));
  const document = closed(placed.document);
  const scrolling = closed(placed.scrolling);
  return { ...(document === undefined ? { full: "screen" as const } : { document }), ...(scrolling === undefined ? {} : { scrolling }) };
}

/** The page with the rows `gone` tiles left wholly empty taken out, on an iPad
 * page those of a column. `on` knows the tiles that were there before. */
export function withoutEmptyRows(document: WatchPagesDocument, pageId: string, on: MovePage, gone: readonly MovePlace[]): WatchPagesDocument {
  const page = watchPagesOf(document).find((p) => sameWatchId(p.id, pageId));
  if (page === undefined) return document;
  const ids = watchTileMoveIds(page);
  const tiles = watchPageTiles(page).map((tile, i) => ({ id: ids[i]!, ...tileGeometry(tile) }));
  if ((on.columns ?? WATCH_GRID_COLUMNS) !== WATCH_GRID_COLUMNS) {
    const now = tiles.map((t) => ({ kind: "", ...on.tiles.find((was) => was.id === t.id), ...t }));
    return setWatchTilePlaces(document, pageId, closeLeft({ ...on, tiles: now }, gone));
  }
  const rows = new Set(gone.flatMap((g) => Array.from({ length: g.rowSpan }, (_, i) => g.row + i)));
  const empty = [...rows].filter((row) => !tiles.some((t) => t.row <= row && row < t.row + t.rowSpan));
  if (empty.length === 0) return document;
  return setWatchTilePlaces(document, pageId, Object.fromEntries(tiles.map(({ id, ...t }) => [id, { ...t, row: t.row - empty.filter((row) => row < t.row).length }])));
}

/** The device a page was last drawn on and the rows its screen shows. */
export type PageRoom = Pick<MovePage, "device" | "rows">;

const rooms = new WeakMap<object, PageRoom>();

/** Keep the room of `draft`'s page, for an edit made of it away from its
 * picture: a design started in the complication editor. */
export function keepPageRoom(draft: object, room: PageRoom): void {
  rooms.set(draft, { device: room.device, rows: room.rows });
}

export function keptPageRoom(draft: object): PageRoom | undefined {
  return rooms.get(draft);
}

/** A setting's edit with its places by the moving rules. `before` is the page
 * as it was, `on` gives any page of the document as the rules read it. */
export function withSettingMoves(before: WatchPage, next: WatchPagesDocument, pageId: string, on: (page: WatchPage) => MovePage, moves: SettingMoves, states?: Readonly<Record<string, HassEntityState>>): MovedEdit {
  const page = watchPagesOf(shownDocument(next)).find((p) => sameWatchId(p.id, pageId));
  if (page === undefined) return { document: next };
  if (moves.replaced === true) return withTilesReplaced(before, next, pageId, on(before), states);
  const { sizes = [], instead = [] } = moves;
  const got = withTileSizes(next, pageId, on(page), sizes);
  if (sizes.length < 2 || instead.length === 0 || spansOf(got, pageId, sizes).size === 1) return got;
  for (const [cols, rows] of instead) {
    const other = withTileSizes(next, pageId, on(page), sizes.map((size) => ({ ...size, cols, rows })));
    const [span = "", ...others] = spansOf(other, pageId, sizes), [wide = 0, tall = 0] = span.split(" ").map(Number);
    if (others.length === 0 && wide >= cols && tall >= rows) return other;
  }
  return got;
}

/** Every size the tiles of `sizes` came out at. */
function spansOf({ document }: MovedEdit, pageId: string, sizes: readonly TileSize[]): Set<string> {
  const page = document === undefined ? undefined : watchPagesOf(document).find((p) => sameWatchId(p.id, pageId));
  const tiles = page === undefined ? [] : watchPageTiles(page).filter((t) => sizes.some(({ id }) => sameWatchId(t.id, id)));
  return new Set(tiles.map((t) => `${t.colSpan} ${t.rowSpan}`));
}

// ── the words ────────────────────────────────────────────────────────────

/** The words beside the pointer while a tile is held over the page. `key` is
 * the key that keeps the sizes, as this computer names it. */
export function dropWords(planned: PlannedMove, on: MovePage, options: { ids: readonly string[]; keepSizes: boolean; key: string; nameOf: (id: string) => string }): string {
  const { result } = planned;
  const several = options.ids.length > 1;
  if (!moveChanges(result)) {
    if (result.how === "full") return result.full === "row" ? "This row is full" : "This screen is full";
    if (!several && options.keepSizes && planned.move.do === "drop" && movePage(on, { ...planned.move, keepSizes: false }).how === "swap") return `No room at this size. Let go of ${options.key} to swap`;
    return "Back where it was";
  }
  if (several) return `Move ${options.ids.length} tiles here`;
  switch (result.how) {
    case "swap":
      if (result.sides === true) return `Trade sides with ${options.nameOf(result.with ?? "")}`;
      if (result.changed.length > 2 && !options.keepSizes) return "Swap with this row";
      return `Swap with ${options.nameOf(result.with ?? "")}`;
    case "line": return "A row of its own";
    case "beside": return "Sit beside it";
    default: return "Put it here";
  }
}

/** The words beside the pointer while a device is carried in from Add a tile,
 * `result` being what a drop here would do, or undefined off the page. */
export function addWords(result: MoveResult | undefined): string {
  if (result === undefined) return "Drop it on the page";
  if (result.how === "full") return "This screen is full";
  return result.how === "line" ? "A row of its own" : result.how === "beside" ? "Sit beside it" : "Put it here";
}

/** The words beside the pointer while an edge or the corner is pulled. */
export function pullWords(planned: PlannedMove, on: MovePage, id: string, side: MoveSide): string {
  if (planned.result.full === "screen") return "This screen is full";
  const at = planned.result.places[id] ?? on.tiles.find((t) => t.id === id);
  if (at === undefined) return "";
  if (side === "corner") return `${at.colSpan} wide, ${at.rowSpan} tall`;
  return side === "left" || side === "right" ? `${at.colSpan} of ${on.columns ?? WATCH_GRID_COLUMNS}` : `${at.rowSpan} tall`;
}

/** The arrow keys' directions. */
export const MOVE_ARROWS: Readonly<Record<string, MoveDirection>> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
