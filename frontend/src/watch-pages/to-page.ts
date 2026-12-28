// Tiles of a page to another page of the same kind of device: "Copy to
// page..." and "Move to page...". They go to the bottom of that page in the
// arrangement they have here, and look as they did here: what they took from
// this page's looks becomes their own where the other page's differ, as Paste
// look does (`keepTileLook`). A one screen page makes room by the moving
// rules, and scrolls when it cannot.
//
// The other page is read fresh and saved at once; a move takes the tiles off
// this page only after that. The way back is `TilesTrip`: taken off there, or
// put there again, one after the other. `to-page-dialog.ts` asks which page.
// Plan: app repo docs/page_editor_plan_2026-12.md, section 10.

import { type DeviceKind, type LibraryObject, libraryErrorCode, libraryErrorText } from "../library/client.js";
import { type Library, sameId } from "../library/model.js";
import type { LibraryStore } from "../library/store.js";
import { type OtherKindOptions, type TileTarget, pickedTiles, tileTargets, tilesWord } from "./copy-to-kind.js";
import { drawnAs, isPadPage } from "../page-kind.js";
import { type LinkDevice, joinWords } from "./devices.js";
import { deleteWatchTile, randomWatchId, sameWatchId, setWatchTilePlaces, withNewTileIds } from "./edit.js";
import { type WatchPage, type WatchPageTile, type WatchPagesDocument, isJsonObject, tileEntityId, tileGeometry, tileKind, tileKindLabel, tileLabel, watchPageId, watchPageTiles } from "./model.js";
import { moveIdOf, movePageOf, withMove } from "./page-moving.js";
import { sameWatchPagesJson } from "./merge.js";
import { fitPage, moveNeedsRows } from "./page-moves.js";
import { joinPage } from "./pad-moves.js";
import { setWatchPageFitToScreen } from "./page-settings-model.js";
import { keepTileDress } from "./live/dress/list.js";
import { keepTileLook, resolveTileStyles } from "./page-styles.js";
import { watchOnceTile } from "./tile-new.js";

export type ToPageAct = "copy" | "move";

export interface ToPageOptions {
  /** How many rows a page shows on the device's one screen. */
  rowsOf: (page: WatchPage) => number;
  states?: Parameters<typeof movePageOf>[3];
  nameOf?: OtherKindOptions["nameOf"];
}

export interface TilesThere {
  page: WatchPage;
  /** The tiles' ids on that page, in the page's order they came from. */
  added: string[];
  /** The ids here of those that went. */
  went: string[];
  /** The names of those it has already and may hold only once. */
  leftOut: string[];
}

/** The rows of a pick: each tile's, with the rows none of them is on closed. */
function closedRows(tiles: readonly WatchPageTile[]): Map<number, number> {
  const used = new Set(tiles.flatMap((t) => { const g = tileGeometry(t); return Array.from({ length: g.rowSpan }, (_, i) => g.row + i); }));
  return new Map([...used].sort((a, b) => a - b).map((row, i): [number, number] => [row, i]));
}

/** Tiles of `source` on `target`, with ids of their own for a copy. */
export function tilesToPage(source: WatchPage, tileIds: readonly string[], target: WatchPage, kind: DeviceKind, act: ToPageAct, options: ToPageOptions): TilesThere {
  const out: TilesThere = { page: target, added: [], went: [], leftOut: [] };
  const going: WatchPageTile[] = [];
  for (const tile of pickedTiles(source, tileIds)) {
    const entityId = tileEntityId(tile);
    const twice = watchOnceTile(target, entityId) ?? (watchOnceTile({ ...target, items: going }, entityId));
    if (twice === undefined) going.push(tile);
    else out.leftOut.push((options.nameOf ?? ((t: WatchPageTile) => tileLabel(t)))(tile).trim() || tileKindLabel(tileKind(entityId)));
  }
  if (going.length === 0) return out;

  // A group goes along when all of it does.
  const groupKey = (tile: WatchPageTile) => (typeof tile.groupId === "string" && tile.groupId !== "" ? tile.groupId.toUpperCase() : undefined);
  const groups = (page: WatchPage) => (Array.isArray(page.groups) ? page.groups.filter(isJsonObject) : []);
  const groupIds = new Map<string, string>();
  const newGroups: LibraryObject[] = [];
  for (const key of new Set(going.map(groupKey).filter((k): k is string => k !== undefined))) {
    const of = (tiles: readonly WatchPageTile[]) => tiles.filter((t) => groupKey(t) === key).length;
    const entry = groups(source).find((g) => String(g.id).toUpperCase() === key);
    if (entry === undefined || of(going) !== of(watchPageTiles(source))) continue;
    const id = randomWatchId().toUpperCase();
    groupIds.set(key, id);
    newGroups.push({ ...structuredClone(entry), id });
  }

  const left = Math.min(...going.map((t) => tileGeometry(t).col));
  const foot = Math.max(0, ...watchPageTiles(target).map((t) => tileGeometry(t).row + tileGeometry(t).rowSpan)), pad = isPadPage(target);
  const rows = closedRows(going);
  const there = watchPageTiles(target);
  const tiles = going.map((tile) => {
    const { groupId: _group, ...drawn } = resolveTileStyles(tile, source);
    const g = tileGeometry(tile);
    const group = groupIds.get(groupKey(tile) ?? "");
    const clash = act === "copy" || typeof tile.id !== "string" || there.some((t) => sameWatchId(t.id, tile.id));
    const own = clash ? withNewTileIds(drawn as WatchPageTile) : structuredClone(drawn) as WatchPageTile;
    out.added.push(String(own.id));
    if (typeof tile.id === "string") out.went.push(tile.id);
    return keepTileLook(keepTileDress({ ...own, gridCol: pad ? g.col : g.col - left, gridRow: foot + rows.get(g.row)!, colSpan: g.colSpan, rowSpan: g.rowSpan, ...(group === undefined ? {} : { groupId: group }) } as WatchPageTile, source, target), target);
  });
  out.page = { ...target, items: [...(Array.isArray(target.items) ? target.items : []), ...tiles], ...(newGroups.length === 0 ? {} : { groups: [...groups(target), ...newGroups] }) } as WatchPage;
  out.page = roomFor(out.page, out.added, kind, options);
  return out;
}

/** The new tiles in their places. On a one screen page that they ran over the
 * others give rows, then the new ones too, else the page scrolls. */
function roomFor(page: WatchPage, added: readonly string[], kind: DeviceKind, options: ToPageOptions): WatchPage {
  const on = movePageOf(page, drawnAs(kind), options.rowsOf(page), options.states);
  if (!isPadPage(page) && (!on.one || !moveNeedsRows(on))) return page;
  const mine = new Set(added.map(moveIdOf));
  const pageId = watchPageId(page);
  const alone: WatchPagesDocument = { schemaVersion: 1, pages: [page] };
  const read = (d: WatchPagesDocument) => (d.pages as WatchPage[])[0]!;
  if (isPadPage(page)) {
    // Under the column that ends first, which gives the rows.
    const { places, scrolls } = joinPage({ ...on, tiles: on.tiles.filter((t) => !mine.has(t.id)) }, on.tiles.filter((t) => mine.has(t.id)));
    const placed = setWatchTilePlaces(alone, pageId, places);
    return read(scrolls ? setWatchPageFitToScreen(placed, pageId, false, drawnAs(kind)) : placed);
  }
  for (const tiles of [on.tiles.map((t) => (mine.has(t.id) ? { ...t, fixed: true } : t)), on.tiles]) {
    const fitted = fitPage({ ...on, tiles });
    if (fitted.how !== "full" && fitted.how !== "none") return read(withMove(alone, pageId, fitted));
  }
  return read(setWatchPageFitToScreen(alone, pageId, false, drawnAs(kind)));
}

/** The pages the tiles can go to: those of the kind, but this one and the ones
 * this person may not change. */
export function toPageTargets(library: Library, kind: DeviceKind, tiles: readonly WatchPageTile[], devices: readonly LinkDevice[], hereId: string, notMine: ReadonlySet<string> = new Set()): TileTarget[] {
  return tileTargets(library, kind, tiles, devices).filter((t) => !sameId(t.itemId, hereId) && !notMine.has(t.itemId));
}

// ── there, back and there again ──────────────────────────────────────────

/** How often a save starts over when the page changed while it was made. */
const TRIES = 4;

type Held = { page: WatchPage; name: string; revision: number };

/** Read a page, change it, save it; again when somebody saved it in between.
 * `failed` hears of each save that failed: `lost` when no answer came, so it
 * may be stored all the same. */
async function changePage(store: LibraryStore, itemId: string, change: (held: Held) => WatchPage | undefined, failed?: (lost: boolean) => void): Promise<(Held & { saved: number }) | string> {
  try {
    for (let left = TRIES; ; left--) {
      const read = await store.readItem("pages", itemId);
      const pages = Array.isArray(read.document.pages) ? read.document.pages : [];
      const page = pages.find(isJsonObject) as WatchPage | undefined;
      if (page === undefined) return "That page is gone.";
      const held: Held = { page, name: read.name ?? (typeof page.name === "string" ? page.name : "the page"), revision: read.revision };
      const next = change(held);
      if (next === undefined) return { ...held, saved: read.revision };
      try {
        const { revision } = await store.saveItem("pages", itemId, read.revision, { ...read.document, pages: pages.map((p) => (p === page ? next : p)) } as LibraryObject);
        return { ...held, saved: revision };
      } catch (err) {
        // A refusal of Home Assistant has a code. A dropped connection has none.
        failed?.(libraryErrorCode(err) === undefined);
        if (libraryErrorCode(err) !== "conflict" || left <= 1) throw err;
      }
    }
  } catch (err) {
    return libraryErrorText(err);
  }
}

export interface TilesGone {
  pageName: string;
  went: string[];
  leftOut: string[];
}

/** What a way back left there. */
export interface TilesStay {
  /** They could not be taken off. Else somebody changed them there, and those stay. */
  failed: boolean;
  text: string;
}

/** One copy or move: there, and for Undo and Redo back and there again. The
 * steps wait for each other, however fast they are pressed. */
export class TilesTrip {
  /** `tiles`: those that went, as that page holds them, once it was read again. */
  private there: { added: string[]; before: WatchPage; revision: number; name: string; tiles?: WatchPageTile[] } | undefined;
  private last: Promise<unknown> = Promise.resolve();
  /** What was sent when no answer came: the next `go` looks for it first. */
  private sent: { made: TilesThere; before: WatchPage; revision: number } | undefined;

  constructor(
    private readonly store: LibraryStore, private readonly source: WatchPage, private readonly tileIds: readonly string[],
    readonly itemId: string, private readonly kind: DeviceKind, private readonly act: ToPageAct, private readonly options: ToPageOptions,
  ) {}

  private then<T>(step: () => Promise<T>): Promise<T> {
    const next = this.last.then(step);
    this.last = next.catch(() => undefined);
    return next;
  }

  /** No answer came to the save, so the tiles may be there all the same.
   * Another `go` finds out, and never puts them there twice. */
  get unsure(): boolean {
    return this.sent !== undefined;
  }

  /** Put the tiles there. What came of it, or why it could not. */
  go(): Promise<TilesGone | string> {
    const went = this.then(async () => {
      // A way back that failed may have got through all the same: first it does.
      const stay = await this.off();
      if (stay?.failed === true) return stay.text;
      let made: TilesThere | undefined;
      let arrived: WatchPage | undefined;
      let lost = false;
      const put = () => changePage(this.store, this.itemId, ({ page, revision }) => {
        const { sent } = this;
        if (sent !== undefined && revision !== sent.revision && pickedTiles(page, sent.made.added).length === sent.made.added.length) {
          made = sent.made;
          arrived = page;
          return undefined;
        }
        made = tilesToPage(this.source, this.tileIds, page, this.kind, this.act, this.options);
        if (made.added.length === 0) return undefined;
        this.sent = { made, before: page, revision };
        return made.page;
      }, (noAnswer) => {
        lost = noAnswer;
        if (!noAnswer) this.sent = undefined;
      });
      let done = await put();
      if (lost) done = await put();
      if (typeof done === "string") return done;
      const { sent } = this;
      this.sent = undefined;
      if (arrived !== undefined && sent !== undefined) {
        // Which revision that save got is not known, so a way back takes the
        // tiles off rather than putting the whole page back.
        this.there = { added: made!.added, before: sent.before, revision: -1, name: done.name, tiles: pickedTiles(arrived, made!.added) };
      } else if (made!.added.length > 0) this.there = { added: made!.added, before: done.page, revision: done.saved, name: done.name };
      return { pageName: done.name, went: made!.went, leftOut: made!.leftOut };
    });
    void this.then(() => this.look());
    return went;
  }

  /** How that page holds them, to know later whether somebody changed one. */
  private async look(): Promise<void> {
    const { there } = this;
    if (there === undefined) return;
    const read = await this.store.readItem("pages", this.itemId);
    const page = Array.isArray(read.document.pages) ? read.document.pages.find(isJsonObject) as WatchPage | undefined : undefined;
    if (page !== undefined && read.revision === there.revision) there.tiles = pickedTiles(page, there.added);
  }

  /** Take them off there again. A page nobody changed since is as it was, with
   * the rows its tiles gave; a tile somebody changed there stays. What stayed,
   * or undefined. */
  back(): Promise<TilesStay | undefined> {
    return this.then(() => this.off());
  }

  private async off(): Promise<TilesStay | undefined> {
    const { there } = this;
    if (there === undefined) return undefined;
    let stays: WatchPageTile[] = [];
    const done = await changePage(this.store, this.itemId, ({ page, revision }) => {
      stays = [];
      if (revision === there.revision) return there.before;
      const pageId = watchPageId(page);
      stays = pickedTiles(page, there.added).filter((now) => {
        const was = there.tiles?.find((t) => sameWatchId(t.id, now.id));
        return was !== undefined && !sameWatchPagesJson(was, now);
      });
      const go = there.added.filter((id) => !stays.some((t) => sameWatchId(t.id, id)));
      const without = go.reduce<WatchPagesDocument>((d, id) => deleteWatchTile(d, pageId, id), { schemaVersion: 1, pages: [page] });
      const next = (without.pages as WatchPage[])[0]!;
      return next === page ? undefined : next;
    });
    if (typeof done === "string") return { failed: true, text: `${there.name} was not changed back. ${done}` };
    this.there = undefined;
    if (stays.length === 0) return undefined;
    const names = joinWords(stays.map((t) => (this.options.nameOf ?? ((x: WatchPageTile) => tileLabel(x)))(t).trim() || tileKindLabel(tileKind(tileEntityId(t)))));
    return { failed: false, text: `${there.name} keeps ${names}, since somebody changed ${stays.length === 1 ? "it" : "them"} there.` };
  }
}

/** "Moved to Kitchen.", and what stayed behind. */
export function toPageSaid(act: ToPageAct, gone: TilesGone): string {
  const { pageName, leftOut } = gone;
  const has = `${pageName} has ${leftOut.length === 1 ? "it" : "them"} already.`;
  if (gone.went.length === 0) return `${act === "move" ? "Not moved" : "Not copied"}. ${has}`;
  const said = `${act === "move" ? "Moved" : "Copied"} to ${pageName}.`;
  return leftOut.length === 0 ? said : `${said} Left out: ${joinWords(leftOut)}. ${has}`;
}

/** The line under the dialog's title. */
export function toPageHint(act: ToPageAct, count: number): string {
  if (count === 1) return `${act === "move" ? "It leaves this page and goes" : "A copy goes"} to the bottom of that page, and looks as it does here.`;
  return `${act === "move" ? "They leave this page and go" : "The copies go"} to the bottom of that page, and look as they do here.`;
}

/** The dialog's title: "Move Sofa Lamp to which page?" */
export function toPageTitle(act: ToPageAct, tiles: readonly WatchPageTile[], options: Pick<ToPageOptions, "nameOf">): string {
  return `${act === "move" ? "Move" : "Copy"} ${tilesWord(tiles, options.nameOf === undefined ? {} : { nameOf: options.nameOf })} to which page?`;
}
