// Copy to the other kind of device: a page, or some of its tiles, from an
// iPhone's page to a watch's or the other way.
//
// A page is for one kind of device (docs/page_editor_plan_2026-12.md, sections
// 1 and 3, in the app repo). "Copy to my watch" and "Copy to my iPhone" make a
// second page once, and from then on neither follows the other. Home
// Assistant makes a page's copy (`library/copy_to_kind`, `_page_copy` in
// `library.py`); `pageForOtherKind` here is the same rule, for the picture in
// the dialog, for what the dialog can say before it is made, and for a pasted
// page. The tiles' copy (`copyTilesToPage`) is made here and saved as any
// edit of that page.
//
// `copy-to-kind-dialog.ts` draws both dialogs and is what a host opens.

import { type DeviceKind, type LibraryObject, libraryErrorCode, libraryErrorText } from "../library/client.js";
import { type Library, type LibraryItem, itemFitsKind, pageForKind, pagesOfKind, sameId } from "../library/model.js";
import type { LibraryStore } from "../library/store.js";
import { ALL_PAGE_KINDS, drawnAs, holdsKind, isPadPage, ownPageKind, withArticle, withKindColumns } from "../page-kind.js";
import { type LinkDevice, joinWords, kindWord, kindWords } from "./devices.js";
import { placeNewWatchTile, sameWatchId, withNewTileIds } from "./edit.js";
import { type WatchPage, type WatchPageTile, isJsonObject, tileDrawsOn, tileEntityId, tileGeometry, tileKind, tileKindLabel, tileLabel, tileTarget, watchPageId, watchPageTiles } from "./model.js";
import { liveTileFaces, liveWithoutPages } from "./live-tiles.js";
import { pageFilledForPad, pageFromPad } from "./pad-copy.js";
import { moveNewSize, moveTileWorks } from "./page-moves.js";
import { keepTileDress } from "./live/dress/list.js";
import { keepTileLook, resolveTileStyles } from "./page-styles.js";
import type { WatchPagesNote } from "./save-note.js";
import { watchTileControl } from "./tile-control-model.js";
import { watchOnceTile } from "./tile-new.js";

const COLUMNS = 12;

/** The kinds a page of `kind` can be copied for in this home: those it has a
 * device of, besides the page's own. None in a home that has no device for the
 * page itself, which is how the choice always was. An iPad holds iPhone pages
 * as they are, but only an iPhone makes them worth a copy. */
export function copyTargets(kind: DeviceKind, devices: readonly LinkDevice[]): DeviceKind[] {
  if (!devices.some((d) => holdsKind(d, kind))) return [];
  return ALL_PAGE_KINDS.filter((k) => k !== kind && devices.some((d) => ownPageKind(d) === k));
}

/** The kinds of which the library has pages, but for `kind`: what a list with
 * none of its own can start from. */
export function copyFromKinds(library: Library, kind: DeviceKind): DeviceKind[] {
  return ALL_PAGE_KINDS.filter((k) => k !== kind && library.pages.some((p) => itemFitsKind(p, k)));
}

/** The button and the menu line: "Copy to my watch", "Copy to my iPad". */
export function copyToKindLabel(kind: DeviceKind, devices: readonly LinkDevice[]): string {
  return `Copy to my ${kindWord(kind, devices)}`;
}

// ── what is left out ─────────────────────────────────────────────────────

/** Why a tile is not in the copy: the kind draws no such tile, or it has not
 * the page the tile opens. On an iPad page made of several (`pad-join.ts`) also:
 * it opens one of those, or another of them has it and a page holds one. */
export type LeftOutWhy = "tile" | "page" | "joined" | "twice";

export interface LeftOutTile {
  name: string;
  why: LeftOutWhy;
}

/** Home Assistant's `left_out`, whose reason is a sentence. */
export function leftOutFrom(reply: readonly { name: string; reason: string }[]): LeftOutTile[] {
  const why = (reason: string): LeftOutWhy =>
    (/ on this one$/.test(reason) ? "joined" : / on this page already$/.test(reason) ? "twice" : /\bpage\b/.test(reason) ? "page" : "tile");
  return reply.map(({ name, reason }) => ({ name, why: why(reason) }));
}

/** The tiles left out, in a line for each reason: "Left out: Map and Chart.
 * The watch cannot show them." It reads the same before the copy and after. */
export function leftOutLines(leftOut: readonly LeftOutTile[], kind: DeviceKind, devices: readonly LinkDevice[]): string[] {
  const word = kindWord(kind, devices);
  const line = (why: LeftOutWhy, one: string, many: string) => {
    const names = leftOut.filter((t) => t.why === why).map((t) => t.name);
    return names.length === 0 ? [] : [`Left out: ${joinWords(names)}. ${names.length === 1 ? one : many}`];
  };
  return [
    ...line("tile", `The ${word} cannot show it.`, `The ${word} cannot show them.`),
    ...line("page", `The ${word} does not have the page it opens.`, `The ${word} does not have the pages they open.`),
    ...line("joined", "The page it opens is on the new one.", "The pages they open are on the new one."),
    ...line("twice", "The new page has it once.", "The new page has them once."),
  ];
}

// ── one page ─────────────────────────────────────────────────────────────

/** The kinds that keep whatever size they have: a header line, a spacer, and
 * a designer tile, whose shape is its design's. */
const ANY_SIZE: ReadonlySet<string> = new Set(["divider", "spacer", "designer"]);
/** Those that never get larger to fill a row. */
const KEEPS_SIZE: ReadonlySet<string> = new Set(["divider", "designer"]);

/** Whether the tile, its page's looks in it, is drawn as what it is at this
 * size on that kind of device. */
function sizeWorks(drawn: WatchPageTile, kind: DeviceKind, cols: number, rows: number): boolean {
  if (ANY_SIZE.has(tileKind(tileEntityId(drawn)))) return true;
  const control = typeof drawn.tileControl === "string" ? drawn.tileControl : undefined;
  // A live tile needs what its face needs on that kind of device.
  const faces = liveTileFaces(drawn);
  const works = (live?: string) => moveTileWorks({ ...(control === undefined ? {} : { control }), ...(live === undefined ? {} : { live }) }, drawnAs(kind), cols, rows);
  return faces.length === 0 ? works() : faces.every((face) => works(face.id));
}

/** The size a copied tile gets: its own, or the nearest larger one it needs
 * to be readable and to be drawn as what it is (`_grown` in `library.py`).
 * `drawn` is the tile with its page's looks in it. */
export function copiedTileSize(drawn: WatchPageTile, colSpan: number, rowSpan: number, kind: DeviceKind): { colSpan: number; rowSpan: number } {
  if (ANY_SIZE.has(tileKind(tileEntityId(drawn)))) return { colSpan, rowSpan };
  const cols = Math.max(colSpan, 2);
  const rows = Math.max(rowSpan, 2);
  const faces = liveTileFaces(drawn);
  if (sizeWorks(drawn, kind, cols, rows)) return { colSpan: cols, rowSpan: rows };
  // Five rows and the full width hold every control but a live tile's face,
  // which has the tallest of its least sizes. Of two equal ones the narrower
  // wins: it pushes nothing at its side down.
  const tallest = faces.length === 0 ? 5 : Math.max(...faces.flatMap((face) => face.size[drawnAs(kind)].least.map(([, r]) => r)));
  let best: { colSpan: number; rowSpan: number } | undefined;
  for (let c = cols; c <= COLUMNS; c++) {
    for (let r = rows; r <= Math.max(rows, tallest); r++) {
      if (!sizeWorks(drawn, kind, c, r)) continue;
      if (best === undefined || c * r < best.colSpan * best.rowSpan) best = { colSpan: c, rowSpan: r };
    }
  }
  return best ?? { colSpan: cols, rowSpan: rows };
}

interface Place { col: number; row: number; colSpan: number; rowSpan: number }

function meets(a: Place, b: Place): boolean {
  return a.row < b.row + b.rowSpan && b.row < a.row + a.rowSpan && a.col < b.col + b.colSpan && b.col < a.col + a.colSpan;
}

/** A tile on its way to the other kind of device: where it was, the size it
 * gets there, and its place. */
interface Copied {
  tile: WatchPageTile;
  is: string;
  was: Place;
  size: { colSpan: number; rowSpan: number };
  place: Place;
  works: () => boolean;
}

function copiedTile(tile: WatchPageTile, page: WatchPage, kind: DeviceKind): Copied {
  const was: Place = { ...tileGeometry(tile) };
  const drawn = resolveTileStyles(tile, page);
  const size = copiedTileSize(drawn, was.colSpan, was.rowSpan, kind);
  const place = { ...was, ...size, col: Math.max(0, Math.min(was.col, COLUMNS - size.colSpan)) };
  return { tile, is: tileKind(tileEntityId(tile)), was, size, place, works: () => sizeWorks(drawn, kind, place.colSpan, place.rowSpan) };
}

const endOf = (place: Place): number => place.row + place.rowSpan;

/** Copied tiles in their places: each keeps its place and its size, or grows
 * for what it is drawn as (`copiedTileSize`); one that then lies on another
 * goes down until it is free. The rows no tile is on close, and the list is in
 * reading order.
 *
 * On a page with live tiles that leaves no holes. Such a page is taken in
 * bands, the parts that no tile reaches across, and a band stays as it is
 * unless a tile of it grew or is left out (`placeBand`). The integration has
 * the same rule (`_laid_out` in `library.py`), and both run the cases of
 * `test/fixtures-pages/copy`. */
export function laidOut(tiles: readonly WatchPageTile[], page: WatchPage, kind: DeviceKind): WatchPageTile[] {
  const copied = tiles.map((tile) => copiedTile(tile, page, kind)).sort((a, b) => a.was.row - b.was.row || a.was.col - b.was.col);
  const before = watchPageTiles(page).map((tile): Place => ({ ...tileGeometry(tile) }));
  const live = tiles.some((tile) => liveTileFaces(resolveTileStyles(tile, page)).length > 0);
  let top = 0;
  for (const [start, end] of live ? bandsOf(before) : [[0, Infinity] as const]) {
    const holds = (place: Place): boolean => place.row >= start && place.row < end;
    const inside = copied.filter((one) => holds(one.was));
    if (inside.length === 0) continue;
    placeBand(inside, before.filter(holds), live);
    for (const one of inside) one.place.row += top;
    top = Math.max(...inside.map((one) => endOf(one.place)));
  }
  return copied.sort((a, b) => a.place.row - b.place.row || a.place.col - b.place.col)
    .map(({ place, tile }) => ({ ...tile, gridCol: place.col, gridRow: place.row, colSpan: place.colSpan, rowSpan: place.rowSpan }));
}

/** The parts of a page that no tile reaches across, from row to row. */
function bandsOf(places: readonly Place[]): [number, number][] {
  const bands: [number, number][] = [];
  for (const place of [...places].sort((a, b) => a.row - b.row)) {
    const last = bands.at(-1);
    if (last !== undefined && place.row < last[1]) last[1] = Math.max(last[1], endOf(place));
    else bands.push([place.row, endOf(place)]);
  }
  return bands;
}

/** Places the tiles of one band, given in reading order, from row 0 on.
 * `before` is what was in it, with the tiles that are left out.
 *
 * Each keeps its place, or goes down until it is free. On a `live` page, when
 * a tile of the band grew or was left out:
 *
 * - a band that had room left over stays so while every tile keeps its row;
 * - else tiles get longer to the end of the band, where that fills it;
 * - else the band is laid out anew, row by row (`placeInRows`). */
function placeBand(tiles: readonly Copied[], before: readonly Place[], live: boolean): void {
  const placed: Place[] = [];
  for (const { place } of tiles) {
    for (;;) {
      const under = placed.filter((other) => meets(other, place));
      if (under.length === 0) break;
      place.row = Math.min(...under.map(endOf));
    }
    placed.push(place);
  }
  const keptRows = tiles.every((one) => one.place.row === one.was.row);
  closeRows(placed);
  const lost = before.length > tiles.length;
  const grew = tiles.some(({ was, size }) => was.colSpan !== size.colSpan || was.rowSpan !== size.rowSpan);
  if (!live || !(lost || grew)) return;
  if (keptRows && !lost && !isFull(before)) return;
  const height = Math.max(...placed.map(endOf));
  for (const { place, is } of tiles) {
    if (KEEPS_SIZE.has(is)) continue;
    while (endOf(place) < height && !placed.some((other) => other !== place && meets(other, { ...place, rowSpan: place.rowSpan + 1 }))) place.rowSpan++;
  }
  if (!isFull(placed) || !tiles.every((one) => one.works())) placeInRows(tiles);
}

/** Tiles side by side in reading order, as many as a row holds: half tiles
 * stand two in a row. The narrowest get the columns that are left, and all are
 * as tall as the tallest. A header has a row for itself, and a designer tile
 * keeps its shape. */
function placeInRows(tiles: readonly Copied[]): void {
  const wide = (row: readonly Copied[]): number => row.reduce((sum, one) => sum + one.place.colSpan, 0);
  const rows: Copied[][] = [];
  for (const one of tiles) {
    Object.assign(one.place, one.size, one.is === "divider" ? { colSpan: COLUMNS } : {});
    const last = rows.at(-1);
    if (last !== undefined && wide(last) + one.place.colSpan <= COLUMNS) last.push(one);
    else rows.push([one]);
  }
  let top = 0;
  for (const row of rows) {
    const free = row.filter((one) => !KEEPS_SIZE.has(one.is));
    for (let left = free.length === 0 ? 0 : COLUMNS - wide(row); left > 0; left--) {
      free.reduce((least, one) => (one.place.colSpan < least.place.colSpan ? one : least)).place.colSpan++;
    }
    const height = Math.max(...row.map((one) => one.place.rowSpan));
    // A player of some widths needs more rows than one that is lower.
    for (let more = 0; more < COLUMNS; more++) {
      for (const one of free) one.place.rowSpan = height + more;
      if (free.every((one) => one.works())) break;
    }
    let col = 0;
    for (const { place } of row) {
      place.row = top;
      place.col = col;
      col += place.colSpan;
    }
    top = Math.max(...row.map((one) => endOf(one.place)));
  }
}

/** Takes out the rows no tile is on, in place. */
function closeRows(places: readonly Place[]): void {
  const used = new Set(places.flatMap((place) => Array.from({ length: place.rowSpan }, (_, i) => place.row + i)));
  const closed = new Map([...used].sort((a, b) => a - b).map((row, i): [number, number] => [row, i]));
  for (const place of places) place.row = closed.get(place.row)!;
}

/** Whether the tiles leave no hole between their first and last row. */
function isFull(places: readonly Place[]): boolean {
  if (places.length === 0) return false;
  const cells = new Set<number>();
  for (const place of places) {
    for (let row = place.row; row < endOf(place); row++) {
      for (let col = place.col; col < Math.min(place.col + place.colSpan, COLUMNS); col++) cells.add(row * COLUMNS + col);
    }
  }
  return cells.size === COLUMNS * (Math.max(...places.map(endOf)) - Math.min(...places.map((place) => place.row)));
}

export interface OtherKindOptions {
  /** Whether the other kind has the page of this page id. Without it every
   * tile that opens a page stays. */
  hasPage?: (pageId: string) => boolean;
  /** A tile's name in the lines (`tileLabel`). */
  nameOf?: (tile: WatchPageTile) => string;
}

/** Why `kind` cannot have a tile of a page `ownId`, or undefined. */
function leftOutWhy(tile: WatchPageTile, kind: DeviceKind, options: OtherKindOptions, ownId?: string): LeftOutWhy | undefined {
  if (!tileDrawsOn(tile, drawnAs(kind))) return "tile";
  const entityId = tileEntityId(tile);
  const opens = tileKind(entityId) === "page" || tileKind(entityId) === "show_page" ? tileTarget(entityId) : undefined;
  if (opens === undefined || (ownId !== undefined && sameId(opens, ownId))) return undefined;
  return options.hasPage?.(opens) === false ? "page" : undefined;
}

/** A live tile that opens a page the other kind lacks stays, and its tap does
 * what the tile does by itself. */
function withoutLostPages(tile: WatchPageTile, options: OtherKindOptions, ownId?: string): WatchPageTile {
  return liveWithoutPages(tile, (id) => options.hasPage?.(id) === false && !(ownId !== undefined && sameId(id, ownId)));
}

/** A tile in the lines: its name, else what kind of tile it is. */
export function nameOfTile(tile: WatchPageTile, options: OtherKindOptions): string {
  const name = (options.nameOf ?? ((t: WatchPageTile) => tileLabel(t)))(tile).trim();
  return name === "" ? tileKindLabel(tileKind(tileEntityId(tile))) : name;
}

/** The tiles of a page a copy for `kind` takes along, and what stays behind. */
export function copiedTilesOf(page: WatchPage, kind: DeviceKind, options: OtherKindOptions = {}): { tiles: WatchPageTile[]; leftOut: LeftOutTile[] } {
  const leftOut: LeftOutTile[] = [];
  const tiles: WatchPageTile[] = [];
  for (const tile of watchPageTiles(page)) {
    const why = leftOutWhy(tile, kind, options, watchPageId(page));
    if (why === undefined) tiles.push(withoutLostPages(tile, options, watchPageId(page)));
    else leftOut.push({ name: nameOfTile(tile, options), why });
  }
  return { tiles, leftOut };
}

/** A page as `kind` gets it when it is copied there: without what that kind
 * cannot draw or open, at sizes that work there. For an iPad it fills the
 * screen, and an iPad's page gets its lanes under each other. Its ids are
 * still the page's own. */
export function pageForOtherKind(page: WatchPage, kind: DeviceKind, options: OtherKindOptions = {}): { page: WatchPage; leftOut: LeftOutTile[] } {
  if (!Array.isArray(page.items)) return { page: withKindColumns(page, kind), leftOut: [] };
  // Laid out once with every tile, and again without those left out, as Home
  // Assistant does: a hole one leaves is closed as in any copy.
  const narrow = isPadPage(page) ? pageFromPad(page) : undefined;
  const from = narrow === undefined ? page : { ...narrow, items: laidOut(watchPageTiles(narrow), narrow, "iphone") };
  const { tiles, leftOut } = copiedTilesOf(from, kind, options);
  const made: WatchPage = { ...from, items: laidOut(tiles, from, kind) };
  return { page: kind === "ipad" ? pageFilledForPad(made) : made, leftOut };
}

// ── the dialog's form: a page ────────────────────────────────────────────

/** What the dialog holds while it is open. */
export interface CopyPageForm {
  what: "page";
  /** The library's id of the page, its name, and the kind it is copied for. */
  itemId: string;
  name: string;
  kind: DeviceKind;
  /** The devices ticked for the copy. */
  owners: readonly string[];
  /** For an iPad: the pages it stands beside on the new one, by the library's
   * id. Undefined when the page fills the screen by itself. */
  beside?: readonly string[];
  /** The joined page's name as typed. Undefined while it is the pages' names
   * (`joinedName`). */
  joinName?: string;
  busy: boolean;
  note?: WatchPagesNote;
  done?: CopyKindDone;
}

export interface CopyKindDone {
  /** The page to open, by the library's id. */
  itemId: string;
  said: string;
  /** What was left out, a line for each reason. */
  leftOut: string[];
}

/** The devices a copy for `kind` can go on: `locked` ones wait for their
 * iPhone's move. */
export function copyKindDevices(kind: DeviceKind, devices: readonly LinkDevice[], locked?: (ownerId: string) => boolean): LinkDevice[] {
  return devices.filter((d) => holdsKind(d, kind) && locked?.(d.ownerId) !== true);
}

/** A new form: the first device of the kind ticked, as most homes have one. */
export function newCopyPageForm(entry: Pick<LibraryItem, "id" | "name">, kind: DeviceKind, on: readonly LinkDevice[]): CopyPageForm {
  return { what: "page", itemId: entry.id, name: entry.name, kind, owners: on.slice(0, 1).map((d) => d.ownerId), busy: false };
}

export function tickCopyPageForm(form: CopyPageForm, on: readonly LinkDevice[], ownerId: string, tick: boolean): CopyPageForm {
  const { note: _note, ...rest } = form;
  return { ...rest, owners: on.filter((d) => (sameId(d.ownerId, ownerId) ? tick : form.owners.some((o) => sameId(o, d.ownerId)))).map((d) => d.ownerId) };
}

/** The form with the page beside others (`beside`, none picked yet), or filling
 * the screen by itself. */
export function setCopyBeside(form: CopyPageForm, beside: readonly string[] | undefined): CopyPageForm {
  const { note: _note, beside: _beside, ...rest } = form;
  return { ...rest, ...(beside === undefined ? {} : { beside }) };
}

/** The name a page made of several starts with: "Kitchen and Hall". */
export function joinedName(names: readonly string[]): string {
  return joinWords(names.map((name) => name.trim()).filter((name) => name !== "")).slice(0, 80).trim();
}

/** The form with the joined page's name typed. */
export function nameJoined(form: CopyPageForm, joinName: string): CopyPageForm {
  const { note: _note, ...rest } = form;
  return { ...rest, joinName };
}

/** Why the copy cannot be made now, or undefined. A page no device has is an
 * administrator's. */
export function copyPageRefusal(form: CopyPageForm, on: readonly LinkDevice[], admin: boolean): string | undefined {
  if (form.beside?.length === 0) return "Pick a page to put beside it.";
  if (form.beside !== undefined && form.joinName?.trim() === "") return "Give the page a name.";
  if (form.owners.length > 0 || admin) return undefined;
  return on.length === 0 ? "Only a Home Assistant administrator can make a page no device has." : "Tick a device for the copy.";
}

/** Make the page's copy, and say how it went. `prefilled` names a joined page
 * nobody typed a name for. */
export async function runCopyPage(store: LibraryStore, form: CopyPageForm, devices: readonly LinkDevice[], admin: boolean, prefilled?: string): Promise<CopyPageForm> {
  const refusal = copyPageRefusal(form, copyKindDevices(form.kind, devices), admin);
  if (refusal !== undefined) return { ...form, busy: false, note: { kind: "warn", text: refusal } };
  const name = form.beside === undefined ? undefined : form.joinName?.trim() ?? prefilled;
  const made = await store.copyToKind(form.itemId, form.kind, {
    ownerIds: form.owners,
    ...(form.beside === undefined ? {} : { withItemIds: form.beside }),
    ...(name ? { name } : {}),
  });
  if (!made.ok) return { ...form, busy: false, note: { kind: "err", text: `Not copied. ${made.text}` } };
  const { note: _note, ...rest } = form;
  const names = devices.filter((d) => form.owners.some((o) => sameId(o, d.ownerId))).map((d) => d.name);
  const word = kindWord(form.kind, devices);
  const where = names.length === 0 ? ", on no device yet" : `, on ${joinWords(names)}`;
  return {
    ...rest,
    busy: false,
    done: {
      itemId: made.reply.id,
      said: form.beside === undefined
        ? `${form.name} is now ${withArticle(word)} page too${where}.`
        : name
          ? `${name} is a new ${word} page, with the ${form.beside.length === 1 ? "two" : "three"} pages side by side${where}.`
          : `${form.name} and ${form.beside.length === 1 ? "the other page" : "the two others"} are side by side on a new ${word} page${where}.`,
      leftOut: leftOutLines(leftOutFrom(made.reply.left_out ?? []), form.kind, devices),
    },
  };
}

// ── some tiles ───────────────────────────────────────────────────────────

/** The tiles of `page` with these ids, in the page's order. */
export function pickedTiles(page: WatchPage, tileIds: readonly string[]): WatchPageTile[] {
  return watchPageTiles(page).filter((t) => tileIds.some((id) => sameWatchId(id, t.id)));
}

export interface CopiedTiles {
  page: WatchPage;
  /** The new tiles' ids, in the order they were put. */
  added: string[];
  /** How many of the tiles the page had already and holds once only. */
  there: number;
  leftOut: LeftOutTile[];
}

/**
 * Tiles of `source` on `target`, a page of `kind`, after its last tile. A copy
 * looks as the tile does on its own page: what that page's looks give it goes
 * with it, and where `target` has other looks the tile keeps its own
 * (`keepTileLook`). It has the size a new tile of its kind has there, ids of
 * its own, and no group. A tile the page has already and holds once only
 * (`watchOnceTile`), one the kind cannot draw, and one that opens a page the kind has not are left out.
 */
export function copyTilesToPage(source: WatchPage, tileIds: readonly string[], target: WatchPage, kind: DeviceKind, options: OtherKindOptions = {}): CopiedTiles {
  const out: CopiedTiles = { page: target, added: [], there: 0, leftOut: [] };
  for (const tile of pickedTiles(source, tileIds)) {
    const why = leftOutWhy(tile, kind, options);
    if (why !== undefined) {
      out.leftOut.push({ name: nameOfTile(tile, options), why });
      continue;
    }
    if (watchOnceTile(out.page, tileEntityId(tile)) !== undefined) {
      out.there += 1;
      continue;
    }
    const { groupId: _group, ...drawn } = resolveTileStyles(tile, source);
    const copy = withNewTileIds({ ...withoutLostPages(drawn as WatchPageTile, options), ...sizeThere(drawn as WatchPageTile, kind) } as WatchPageTile);
    out.page = placeNewWatchTile(out.page, keepTileLook(keepTileDress(copy, source, out.page), out.page), true);
    out.added.push(String(copy.id));
  }
  return out;
}

function liveTrait(tile: WatchPageTile): { live?: string } {
  const [face] = liveTileFaces(tile);
  return face === undefined ? {} : { live: face.id };
}

function sizeThere(drawn: WatchPageTile, kind: DeviceKind): { colSpan: number; rowSpan: number } {
  const g = tileGeometry(drawn);
  const name = tileKind(tileEntityId(drawn));
  return ANY_SIZE.has(name) ? { colSpan: g.colSpan, rowSpan: g.rowSpan } : moveNewSize({ id: "", kind: name, control: watchTileControl(drawn), ...liveTrait(drawn) }, drawnAs(kind));
}

/** A page the tiles can go to, as the dialog lists it. */
export interface TileTarget {
  itemId: string;
  name: string;
  /** "On 2 watches", a device's name, or why it cannot be picked. */
  where: string;
  /** Every tile is on it already and may be there once only. */
  off: boolean;
}

/** "Jesse's Watch", "On 2 watches", "Not shown yet": where a page is, in a
 * few words. */
export function shownOnText(owners: readonly string[], devices: readonly LinkDevice[]): string {
  const on = devices.filter((d) => owners.some((o) => sameId(o, d.ownerId)));
  if (on.length === 0) return "Not shown yet";
  if (on.length === 1) return on[0]!.name;
  const kind = ownPageKind(on[0]!);
  const word = on.every((d) => ownPageKind(d) === kind) ? kindWords(kind, on) : "devices";
  return `On ${on.length} ${word}`;
}

/** The pages of `kind` the tiles can go to, in the library's order. A page
 * that fills itself has no tiles to add to, and a map page draws none. */
export function tileTargets(library: Library, kind: DeviceKind, tiles: readonly WatchPageTile[], devices: readonly LinkDevice[]): TileTarget[] {
  return pagesOfKind(library, kind)
    .filter((p) => !isJsonObject((p.item as WatchPage).dynamicConfig) && (p.item as WatchPage).mapPage !== true && (p.item as WatchPage).photoPage !== true)
    .map((p) => {
      const has = tiles.length > 0 && tiles.every((t) => watchOnceTile(p.item as WatchPage, tileEntityId(t)) !== undefined);
      return { itemId: p.id, name: p.name, off: has, where: has ? "Already there" : shownOnText(p.owners, devices) };
    });
}

export type CopyTilesOutcome =
  | { ok: true; itemId: string; pageName: string; added: string[]; there: number; leftOut: LeftOutTile[] }
  | { ok: false; text: string };

/** How often a copy starts over when the page changed while it was made. */
const COPY_TRIES = 4;

/**
 * Copy tiles to a page of the other kind and save it. `source` is the page as
 * the caller has it, unsaved edits and all; the other page is read fresh, and
 * read again when somebody saved it in between. This is what the tile menu
 * calls, through `CopyToKindDialogs` or on its own.
 */
export async function copyTilesToKind(store: LibraryStore, source: WatchPage, tileIds: readonly string[], targetItemId: string, kind: DeviceKind, options: OtherKindOptions = {}): Promise<CopyTilesOutcome> {
  try {
    for (let left = COPY_TRIES; ; left--) {
      const held = await store.readItem("pages", targetItemId);
      const pages = Array.isArray(held.document.pages) ? held.document.pages : [];
      const target = pages.find(isJsonObject) as WatchPage | undefined;
      if (target === undefined) return { ok: false, text: "That page is gone." };
      const made = copyTilesToPage(source, tileIds, target, kind, options);
      const pageName = held.name ?? (typeof target.name === "string" ? target.name : "the page");
      const outcome: CopyTilesOutcome = { ok: true, itemId: targetItemId, pageName, added: made.added, there: made.there, leftOut: made.leftOut };
      if (made.added.length === 0) return outcome;
      try {
        await store.saveItem("pages", targetItemId, held.revision, { ...held.document, pages: pages.map((p) => (p === target ? made.page : p)) } as LibraryObject);
        return outcome;
      } catch (err) {
        if (libraryErrorCode(err) !== "conflict" || left <= 1) throw err;
      }
    }
  } catch (err) {
    return { ok: false, text: libraryErrorText(err) };
  }
}

/** "Sofa Lamp", or "3 tiles". */
export function tilesWord(tiles: readonly WatchPageTile[], options: OtherKindOptions = {}): string {
  return tiles.length === 1 ? nameOfTile(tiles[0]!, options) : `${tiles.length} tiles`;
}

/** What a copy of tiles says once it is made. */
export function copiedTilesText(outcome: Extract<CopyTilesOutcome, { ok: true }>, what: string): string {
  const n = outcome.added.length;
  if (n === 0) return outcome.there > 0 ? `${outcome.pageName} has ${outcome.there === 1 ? "it" : "them"} already.` : `Nothing went to ${outcome.pageName}.`;
  // Some of several stayed behind: the count is the news, not the first words.
  const some = outcome.there > 0 || outcome.leftOut.length > 0;
  return some ? `${n} ${n === 1 ? "tile is" : "tiles are"} on ${outcome.pageName} too.` : `${what} ${n === 1 ? "is" : "are"} on ${outcome.pageName} too.`;
}

/** Whether `kind` has a page of this page id, for `OtherKindOptions`. */
export function kindHasPage(library: Library, kind: DeviceKind): (pageId: string) => boolean {
  return (pageId) => pageForKind(library, kind, pageId) !== undefined;
}
