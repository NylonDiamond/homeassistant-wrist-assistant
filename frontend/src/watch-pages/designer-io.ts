// The Designer tile's way in and out of its page, for the panel's designer
// editor (`panel.ts`), which loads this module on its own with one
// `import()` so the page editor's drafts stay out of the panel's first
// download.
//
// The design is read from the page's kept draft (`kept.ts`, the one the page
// editor holds under `libraryDraftKey`), or from the library when no draft is
// kept yet. A save sends the page as Home Assistant holds it (the draft's
// base) with only this tile's design changed, through the library and with
// the page editor's own prepare step, so no other unsaved page edit goes with
// it. Only once that save landed is the kept draft moved onto what was saved
// (a rebase), so the page editor, opened again, shows the design, its other
// edits still unsaved; a save that failed leaves the kept draft as it was. A
// conflict with a save from elsewhere merges as any page edit does.
//
// A tile added in the page editor and not saved yet is not in the base, and
// one saved with no design yet may still take a size from its first design:
// then the page goes as the draft holds it, and the note says when other
// unsaved edits went with it.
//
// App repo docs/designer_tile_plan_2026-12.md, "Panel".

import type { HassLike } from "../ha-api.js";
import { fetchLibraryRecord, libraryDraftKey, libraryItemIO, type LibraryItemRef } from "../library/item-mode.js";
import { libraryItem } from "../library/model.js";
import { libraryStore } from "../library/store.js";
import { drawnAs } from "../page-kind.js";
import { watchSaveSpeakerWarning } from "./app-model.js";
import { DESIGNER_KEY, designerConfigOf, findDesignerTile, withDesignerDesign } from "./designer-tile.js";
import { WatchPagesDraft, type WatchPagesSaveResult, saveWatchPagesDraft } from "./draft.js";
import { type DesignerSize, designerSizeOf } from "./designer-budget.js";
import { deleteWatchTile, findWatchPage } from "./edit.js";
import { keptWatchPagesDraft, takeWatchPagesRecord } from "./kept.js";
import { WATCH_PAGES_PLACE_KEYS, sameWatchPagesJson } from "./merge.js";
import { type JsonObject, type WatchPage, type WatchPageTile, type WatchPagesDocument, isJsonObject, watchPageExtent, watchPageId, watchPagesOf } from "./model.js";
import { keptPageRoom, movePageOf, withTileSizes } from "./page-moving.js";
import { watchPagesSaveNote } from "./save-note.js";
import { prepareWatchPagesSave } from "./smart-model.js";

/** The page as the library keys it, which its draft is kept under. Every
 * `itemId` here is this id. */
function pageRef(itemId: string): LibraryItemRef {
  return { kind: "pages", id: itemId };
}

/** The id the page has in its own document, which every edit takes. A draft
 * holds the one page, and an iPhone's page can have another id there than the
 * library's (`LibraryItem.pageId`). */
function pageIdIn(document: WatchPagesDocument, itemId: string): string {
  const only = watchPagesOf(document);
  return findWatchPage(document, itemId) === undefined && only.length === 1 ? watchPageId(only[0]!) : itemId;
}

/** `findDesignerTile` by the page's library id. */
function tileIn(document: WatchPagesDocument | undefined, itemId: string, tileId: string): { page: WatchPage; tile: WatchPageTile } | undefined {
  return document === undefined ? undefined : findDesignerTile(document, pageIdIn(document, itemId), tileId);
}

/** The page and tile as the kept draft holds them now, or undefined while
 * no draft is kept or the tile is not on it. */
export function designerTileNow(itemId: string, tileId: string): { page: WatchPage; tile: WatchPageTile } | undefined {
  const draft = keptWatchPagesDraft(libraryDraftKey(pageRef(itemId)));
  return tileIn(draft?.document, itemId, tileId);
}

/** Whether Home Assistant holds a design of the tile with anything on it. The
 * page editor saves a new tile, with its empty design, about a second after it
 * is added, so being saved says nothing. One that cannot be read counts. */
function hasSavedDesign(base: WatchPagesDocument | undefined, pageId: string, tileId: string): boolean {
  const saved = base === undefined ? undefined : findDesignerTile(base, pageId, tileId);
  if (saved === undefined || !isJsonObject(saved.tile[DESIGNER_KEY])) return false;
  return designerConfigOf(saved.tile)?.elements.length !== 0;
}

/** Whether the tile is on the kept draft and no design of it was saved yet: a
 * tile just added in the page editor, whose size may change with its first
 * design. */
export function designerTileIsNew(itemId: string, tileId: string): boolean {
  const kept = keptWatchPagesDraft(libraryDraftKey(pageRef(itemId)));
  return kept !== undefined
    && tileIn(kept.document, itemId, tileId) !== undefined
    && !hasSavedDesign(kept.base, pageIdIn(kept.base, itemId), tileId);
}

/** Give a new tile (`designerTileIsNew`) `size`, in the kept draft as one page
 * edit, the page making the room by the moving rules. True when it took the
 * size; false for a tile with a saved design, or when its one screen has no
 * room for all of it. */
export function resizeNewDesignerTile(itemId: string, tileId: string, size: DesignerSize, hass?: HassLike): boolean {
  if (!designerTileIsNew(itemId, tileId)) return false;
  const kept = keptWatchPagesDraft(libraryDraftKey(pageRef(itemId)))!;
  const { page, tile } = tileIn(kept.document, itemId, tileId)!;
  const now = designerSizeOf(tile);
  if (now.colSpan === size.colSpan && now.rowSpan === size.rowSpan) return true;
  // With no picture of the page since the panel opened, its screen has the
  // rows its tiles use.
  const library = hass === undefined ? undefined : libraryStore(hass).library;
  const kind = library === undefined ? undefined : libraryItem(library, "pages", itemId)?.deviceKind;
  const room = keptPageRoom(kept) ?? { device: drawnAs(kind ?? "watch"), rows: watchPageExtent(page) };
  const moved = withTileSizes(kept.document, pageIdIn(kept.document, itemId), movePageOf(page, room.device, room.rows, hass?.states), [{ id: tileId, cols: size.colSpan, rows: size.rowSpan }]);
  return moved.document !== undefined && moved.full === undefined && kept.apply(moved.document);
}

/** Open a Designer tile: the kept draft's copy, else the library's read into
 * a new kept draft. Undefined when the page has no such tile. Rejects as the
 * library read does. */
export async function openDesignerTile(hass: HassLike, itemId: string, tileId: string): Promise<{ page: WatchPage; tile: WatchPageTile } | undefined> {
  const held = designerTileNow(itemId, tileId);
  if (held !== undefined) return held;
  const ref = pageRef(itemId);
  const record = await fetchLibraryRecord(hass, ref);
  const taken = takeWatchPagesRecord(libraryDraftKey(ref), record.document as WatchPagesDocument, record.revision);
  return tileIn(taken.draft.document, itemId, tileId);
}

/** How a designer save ended: saved, or why not in words. */
export type DesignerSaveOutcome = { ok: true; note?: string } | { ok: false; message: string };

/** The note when a new tile's save took the page's other unsaved edits. */
export const DESIGNER_SAVED_OTHER_EDITS = "This tile was new, so the page was saved with it, the page's other unsaved edits too.";

/**
 * What a designer save sends, from the kept draft: the page as Home Assistant
 * holds it (`base`) with only this tile's design changed, when a design
 * of it is saved there; else the draft's document with the design, and `others` says whether it holds other unsaved edits beside the
 * new tile. Undefined when the draft has no such tile.
 */
export function designerSaveDocument(
  base: WatchPagesDocument,
  document: WatchPagesDocument,
  pageId: string,
  tileId: string,
  design: JsonObject,
): { document: WatchPagesDocument; whole: boolean; others: boolean } | undefined {
  if (findDesignerTile(document, pageId, tileId) === undefined) return undefined;
  const saved = findDesignerTile(base, pageId, tileId);
  const same = (key: string): boolean => saved?.tile[key] === findDesignerTile(document, pageId, tileId)?.tile[key];
  if (saved !== undefined && (hasSavedDesign(base, pageId, tileId) || WATCH_PAGES_PLACE_KEYS.every(same))) {
    return { document: withDesignerDesign(base, pageId, tileId, design), whole: false, others: false };
  }
  const others = !sameWatchPagesJson(deleteWatchTile(document, pageId, tileId), saved === undefined ? base : deleteWatchTile(base, pageId, tileId));
  return { document: withDesignerDesign(document, pageId, tileId, design), whole: true, others };
}

/**
 * Save `design` into its tile (`designerSaveDocument`), through the library
 * with the page editor's prepare step. On a save that landed, the kept draft
 * is rebased onto what was saved; on any other end it is left as it was.
 */
export async function saveDesignerTile(hass: HassLike, itemId: string, tileId: string, design: JsonObject): Promise<DesignerSaveOutcome> {
  const ref = pageRef(itemId);
  let kept = keptWatchPagesDraft(libraryDraftKey(ref));
  if (kept === undefined) {
    await openDesignerTile(hass, itemId, tileId);
    kept = keptWatchPagesDraft(libraryDraftKey(ref));
  }
  const planned = kept === undefined ? undefined : designerSaveDocument(kept.base, kept.document, pageIdIn(kept.document, itemId), tileId, design);
  if (kept === undefined || planned === undefined) {
    return { ok: false, message: "This tile is not on its page any more, so the design has nowhere to go." };
  }
  if (planned.others) {
    const warning = watchSaveSpeakerWarning(planned.document, undefined, kept.base);
    if (warning !== undefined) {
      return {
        ok: false,
        message: `Not saved. This tile is new, so it is saved with the page, and the page's other unsaved edits need a look first: ${warning.messages.join(" ")} Save the page, then the design.`,
      };
    }
  }
  // A draft of its own, so the kept draft takes nothing until the save landed.
  const draft = new WatchPagesDraft(kept.base, kept.revision);
  draft.apply(planned.document);
  if (!draft.dirty) return { ok: true };
  let result: WatchPagesSaveResult;
  try {
    result = await saveWatchPagesDraft(draft, {
      prepare: prepareWatchPagesSave(() => draft.base, () => hass.states),
      ...libraryItemIO(hass, libraryStore(hass), ref),
    });
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : String(err) };
  }
  const note = watchPagesSaveNote(result);
  if (!result.ok) return { ok: false, message: note?.text ?? "Not saved." };
  // The kept draft takes what was saved: the design (and, for a new tile,
  // what went with it), its other edits merged on top and still unsaved. The
  // design goes into its document first, with no undo step, so the merge
  // never weighs the draft's old design against the saved one (a new tile
  // is an add on both sides). A kept draft dropped meanwhile starts again
  // from what was saved.
  const still = keptWatchPagesDraft(libraryDraftKey(ref));
  still?.amend(withDesignerDesign(still.document, pageIdIn(still.document, itemId), tileId, design));
  takeWatchPagesRecord(libraryDraftKey(ref), draft.base, draft.revision);
  const notes = [planned.others ? DESIGNER_SAVED_OTHER_EDITS : undefined, note?.text].filter((t): t is string => t !== undefined);
  return notes.length === 0 ? { ok: true } : { ok: true, note: notes.join(" ") };
}
