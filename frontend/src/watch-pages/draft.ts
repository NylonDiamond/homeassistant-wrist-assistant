// The page config being edited in the panel, and how it is saved.
//
// A draft holds the document Home Assistant holds (`base`) at its revision,
// the document as edited now, and the undo and redo steps between. It draws
// nothing and talks to nothing: the view applies edits to it, and
// `saveWatchPagesDraft` saves it through whatever calls it is handed.
//
// When Home Assistant moves on under an open draft (a phone save, or a save
// that met a conflict), the draft is rebased: the edits, and every undo and
// redo step, are merged onto the newer document by the same three-way merge
// the phone runs (`mergeWatchPages`), so no edit is lost and an undo never
// takes the other side's change back.
//
// Plan: app repo docs/pages_in_home_assistant_step3.md ("3b build contract").

import type { WatchConfigLinkFailure, WatchConfigTemplateBudget } from "../ha-api.js";
import { type WatchPagesDocument, isJsonObject } from "./model.js";
import {
  type WatchPagesClash,
  type WatchPagesKeptTile,
  checkWatchPages,
  checkWatchPagesValues,
  mergeWatchPages,
  mergeWatchPagesReport,
  sameWatchPagesJson,
  withRequiredTileKeys,
} from "./merge.js";
import { settleMergedPlaces } from "./merge-places.js";
import type { MoveDevice } from "./page-moves.js";
import { settleMergedWatchPages } from "./page-settings-model.js";
import { linkFailuresOf, templateBudgetOf, watchCommandError } from "./save-note.js";
import { scrubWatchOrphanTriggers } from "./tile-settings-model.js";

/** The most undo steps a draft keeps. The oldest goes first. */
export const WATCH_PAGES_UNDO_LIMIT = 100;

/** The most saves `saveWatchPagesDraft` sends before it gives up on
 * conflicts. */
export const WATCH_PAGES_SAVE_ATTEMPTS = 3;

export interface WatchPagesApplyOptions {
  /**
   * Edits that carry the same key one after another are one undo step: the
   * first makes the step, the rest replace the document in it. For a drag or
   * typing. The run ends at `endCoalesce()`, at an apply with another key or
   * none, and at undo, redo, discard and rebase. A save does not end it: every
   * change is saved while the person goes on.
   */
  coalesce?: string;
}

/** A change made beside the page, from its editor: a quick menu of the
 * library, which is no part of the page's document. It is a step of the
 * page's own undo list (`WatchPagesDraft.aside`). */
export interface WatchPagesSideStep {
  back(): void;
  again(): void;
  /** What has to be done elsewhere before the step is taken back, or made
   * again: tiles leave this page only once the other one has them. Resolves to
   * whether it was. `back` takes back what `beforeAgain` did, and the other
   * way round. */
  beforeBack?(): Promise<boolean>;
  beforeAgain?(): Promise<boolean>;
}

/** What an undo, a redo or Put the page back waits for (`WatchPagesDraft.ahead`). */
export interface WatchPagesAhead {
  step: WatchPagesSideStep;
  run: () => Promise<boolean>;
  /** The step was not made after all. */
  drop: () => void;
}

interface SidePlace {
  step: WatchPagesSideStep;
  /** How many page steps there were when it was made, or taken back. */
  at: number;
  /** Part of the page step before it, which one undo takes back with it. */
  joined?: boolean;
}

type SinceOpened = readonly { step: WatchPagesSideStep; undone: boolean }[];

function aheadOf(step: WatchPagesSideStep, when: "beforeBack" | "beforeAgain"): WatchPagesAhead | undefined {
  const run = step[when];
  return run === undefined ? undefined : { step, run: () => run.call(step), drop: () => (when === "beforeBack" ? step.again() : step.back()) };
}

/** All side steps since the page was opened as one: made again, the page is as
 * it was then. */
function sinceStep(since: SinceOpened): WatchPagesSideStep {
  /** The steps that go through `beforeAgain`, one after the other, or none. */
  const before = (steps: SinceOpened): (() => Promise<boolean>) | undefined => {
    const waits = steps.map((s) => s.step).filter((s) => s.beforeAgain !== undefined);
    if (waits.length === 0) return undefined;
    return async () => {
      for (const [i, step] of waits.entries()) {
        if (await step.beforeAgain!()) continue;
        for (const made of waits.slice(0, i).reverse()) made.back();
        return false;
      }
      return true;
    };
  };
  const beforeBack = before(since.filter((s) => !s.undone));
  const beforeAgain = before(since.filter((s) => s.undone));
  return {
    back: () => { for (const { step, undone } of since) undone ? step.back() : step.again(); },
    again: () => { for (const { step, undone } of [...since].reverse()) undone ? step.again() : step.back(); },
    ...(beforeBack === undefined ? {} : { beforeBack }),
    ...(beforeAgain === undefined ? {} : { beforeAgain }),
  };
}

export class WatchPagesDraft {
  private _base: WatchPagesDocument;
  private _revision: number;
  private _document: WatchPagesDocument;
  /** Oldest first; the last entry is what undo brings back. */
  private _undo: WatchPagesDocument[] = [];
  /** The last entry is what redo brings back. */
  private _redo: WatchPagesDocument[] = [];
  private _sides: SidePlace[] = [];
  private _sidesUndone: SidePlace[] = [];
  /** What the side steps made and taken back since the page was opened come
   * to, for `putBack`. */
  private _sidesSince: { step: WatchPagesSideStep; undone: boolean }[] = [];
  /** Page steps the limit dropped, so a side step keeps its place. */
  private _dropped = 0;
  private _coalesceKey: string | undefined;
  private _baseVersion = 0;
  private _opened: WatchPagesDocument;
  private _clashes: WatchPagesClash[] = [];
  private _kept: WatchPagesKeptTile[] = [];
  /** What was sent over `base` with no answer yet, or none that says whether
   * it landed. Home Assistant may hold one of these already. */
  private _inDoubt: WatchPagesDocument[] = [];
  private readonly listeners = new Set<() => void>();
  /** The kind of device the page is for, once the editor knows it: a watch's
   * page has no empty room above a tile, so a merge packs it. */
  device?: MoveDevice;
  private _dirty: { document: WatchPagesDocument; base: WatchPagesDocument; value: boolean } | undefined;

  /** A draft of `document`, which Home Assistant holds at `revision`. */
  constructor(document: WatchPagesDocument, revision: number) {
    this._base = document;
    this._revision = revision;
    this._document = document;
    this._opened = document;
  }

  /** Hear every change of the document, whoever made it: an edit, undo, a
   * merge. Returns the way to stop. */
  listen(heard: () => void): () => void {
    this.listeners.add(heard);
    return () => { this.listeners.delete(heard); };
  }

  private told(): void {
    for (const heard of [...this.listeners]) heard();
  }

  /** The document Home Assistant holds at `revision`, as last read or saved. */
  get base(): WatchPagesDocument {
    return this._base;
  }

  /** The revision of `base`, which a save names as its base revision. */
  get revision(): number {
    return this._revision;
  }

  /** The document as edited now. */
  get document(): WatchPagesDocument {
    return this._document;
  }

  get canUndo(): boolean {
    return this._undo.length > 0 || this._sides.length > 0;
  }

  get canRedo(): boolean {
    return this._redo.length > 0 || this._sidesUndone.length > 0;
  }

  /** The document an undo brings back: how the step going on began. */
  get beforeStep(): WatchPagesDocument | undefined {
    return this._undo[this._undo.length - 1];
  }

  /** How many steps undo and redo can take. */
  get undoDepth(): number {
    return this._undo.length;
  }

  get redoDepth(): number {
    return this._redo.length;
  }

  /**
   * Whether the document differs from `base` by JSON equality, so an edit
   * undone by hand is no edit. A hold and slide direction on Trigger entity
   * with nothing picked yet is saved as None (`scrubWatchOrphanTriggers`) and
   * is no edit beside that, so the page is saved while the person still looks
   * for the entity. A save in doubt keeps the draft dirty, even undone: only
   * Home Assistant knows whether it holds it. Worked out once per pair of
   * documents: it is read on every render.
   */
  get dirty(): boolean {
    if (this._inDoubt.length > 0) return true;
    const cached = this._dirty;
    if (cached !== undefined && cached.document === this._document && cached.base === this._base) return cached.value;
    const value = this._document !== this._base && !sameWatchPagesJson(this._document, this._base)
      && !sameWatchPagesJson(scrubWatchOrphanTriggers(this._document), this._base);
    this._dirty = { document: this._document, base: this._base, value };
    return value;
  }

  /** Whether an edit is still going on: typing in a field, a drag on a number
   * (`WatchPagesApplyOptions.coalesce`). */
  get inRun(): boolean {
    return this._coalesceKey !== undefined;
  }

  /**
   * Makes `next` the document, as one undo step, and clears redo. `next` that
   * is the document itself, or the same JSON, changes nothing. With
   * `options.coalesce`, see `WatchPagesApplyOptions`; an edit in such a run
   * that brings the document back to where the run began takes its step away
   * again. Returns whether the document changed.
   */
  apply(next: WatchPagesDocument, options?: WatchPagesApplyOptions): boolean {
    const key = options?.coalesce;
    if (next === this._document || sameWatchPagesJson(next, this._document)) {
      if (key === undefined || key !== this._coalesceKey) this._coalesceKey = undefined;
      return false;
    }
    if (key !== undefined && key === this._coalesceKey && this._undo.length > 0) {
      const start = this._undo[this._undo.length - 1]!;
      if (sameWatchPagesJson(next, start)) {
        // Back where the run began: no step at all. A further edit in the
        // run makes a new one.
        this._undo.pop();
        this._document = start;
        this._coalesceKey = undefined;
      } else {
        this._document = next;
      }
      this.dropRedo();
      this.told();
      return true;
    }
    this.pushUndo(this._document);
    this.dropRedo();
    this._document = next;
    this._coalesceKey = key;
    this.told();
    return true;
  }

  /**
   * Makes `next` the document with no undo step of its own and redo kept:
   * for what a save sends in place of the document (`WatchPagesSaveIO.prepare`),
   * which `saved` makes the base anyway. An undo after it takes back the
   * last edit, not the save's tidying. A change ends a run of coalesced
   * edits. Returns whether the document changed.
   */
  amend(next: WatchPagesDocument): boolean {
    if (next === this._document || sameWatchPagesJson(next, this._document)) return false;
    this._coalesceKey = undefined;
    this._document = next;
    this.told();
    return true;
  }

  /** Ends a run of coalesced edits, so the next edit is a step of its own. */
  endCoalesce(): void {
    this._coalesceKey = undefined;
  }

  /** A change beside the page was made: one undo step among the page's own. */
  aside(step: WatchPagesSideStep): void {
    this._coalesceKey = undefined;
    this.dropRedo();
    this.pushSide({ step, at: this.place });
    this.sideWent(step, false);
    this.told();
  }

  /** The same, made with the page's last step: one undo takes both back, and
   * one redo makes both again. The change itself is made already. */
  alongside(step: WatchPagesSideStep): void {
    this._coalesceKey = undefined;
    this.pushSide({ step, at: this.place, joined: true });
    this.sideWent(step, false);
    this.told();
  }

  /** How many page steps there are, the dropped ones too. */
  private get place(): number {
    return this._dropped + this._undo.length;
  }

  private pushSide(side: SidePlace): void {
    this._sides.push(side);
    if (this._sides.length > WATCH_PAGES_UNDO_LIMIT) this._sides.shift();
  }

  private dropRedo(): void {
    this._redo = [];
    this._sidesUndone = [];
  }

  private sideWent(step: WatchPagesSideStep, undone: boolean): void {
    const last = this._sidesSince[this._sidesSince.length - 1];
    if (last !== undefined && last.step === step && last.undone !== undone) this._sidesSince.pop();
    else this._sidesSince.push({ step, undone });
  }

  /** What has to be done elsewhere before this one is made, undefined for the
   * most: nothing. */
  ahead(way: "undo" | "redo" | "putBack"): WatchPagesAhead | undefined {
    if (way === "undo") {
      const side = this._sides[this._sides.length - 1];
      return side !== undefined && side.at >= this.place ? aheadOf(side.step, "beforeBack") : undefined;
    }
    if (way === "putBack") return this._sidesSince.length === 0 ? undefined : aheadOf(sinceStep(this._sidesSince), "beforeAgain");
    const side = this._sidesUndone[this._sidesUndone.length - 1];
    if (side === undefined || side.at > this.place + (side.joined === true ? 1 : 0)) return undefined;
    return aheadOf(side.step, "beforeAgain");
  }

  /** Takes the last step back. Returns whether there was one. */
  undo(): boolean {
    this._coalesceKey = undefined;
    const side = this._sides[this._sides.length - 1];
    if (side !== undefined && side.at >= this.place) {
      this._sides.pop();
      this._sidesUndone.push({ ...side, at: this.place });
      side.step.back();
      this.sideWent(side.step, true);
      if (side.joined !== true) {
        this.told();
        return true;
      }
    }
    const previous = this._undo.pop();
    if (previous === undefined) return false;
    this._redo.push(this._document);
    this._document = previous;
    this.told();
    return true;
  }

  /** Takes the last undone step again. Returns whether there was one. */
  redo(): boolean {
    this._coalesceKey = undefined;
    if (this.redoSide(false)) {
      this.told();
      return true;
    }
    const next = this._redo.pop();
    if (next === undefined) return false;
    this.pushUndo(this._document);
    this._document = next;
    this.redoSide(true);
    this.told();
    return true;
  }

  private redoSide(joined: boolean): boolean {
    const side = this._sidesUndone[this._sidesUndone.length - 1];
    if (side === undefined || side.at > this.place || (side.joined === true) !== joined) return false;
    this._sidesUndone.pop();
    this._sides.push({ ...side, at: this.place });
    side.step.again();
    this.sideWent(side.step, false);
    return true;
  }

  /** Makes `base` the document again, as one step that undo takes back.
   * Returns whether the document changed. */
  discard(): boolean {
    this._coalesceKey = undefined;
    return this.apply(this._base);
  }

  /** The page is opened: as it is now is what `putBack` goes back to. */
  opened(): void {
    this._opened = this._document;
    this._sidesSince = [];
  }

  /** Whether the page, or something set beside it, is another than when it
   * was opened. */
  get canPutBack(): boolean {
    if (this._sidesSince.length > 0) return true;
    return this._document !== this._opened && !sameWatchPagesJson(this._document, this._opened);
  }

  /** The page as it was when it was opened, as one step that undo takes back.
   * What came in from elsewhere since stays, as with undo. Returns whether
   * anything changed. */
  putBack(): boolean {
    this._coalesceKey = undefined;
    const changed = this.apply(this._opened);
    const since = this._sidesSince;
    if (since.length === 0) return changed;
    const all = sinceStep(since);
    this.dropRedo();
    all.again();
    this.pushSide({ step: all, at: this.place, joined: changed });
    this._sidesSince = [];
    this.told();
    return true;
  }

  /** What the merges since the last call kept out (`WatchPagesClash`) and the
   * tiles they kept, for the words that say so. */
  takeMergeNews(): { clashes: WatchPagesClash[]; kept: WatchPagesKeptTile[] } {
    const news = { clashes: this._clashes, kept: this._kept };
    this._clashes = [];
    this._kept = [];
    return news;
  }

  /**
   * Home Assistant holds a newer document, `server` at `revision`. Every
   * document the draft holds (the current one and each undo and redo step)
   * becomes the three-way merge of itself onto `server` against the old
   * `base` (each page then made whole by `settleMergedWatchPages`, and tiles
   * that came to lie on each other put right by `settleMergedPlaces`), and
   * `server` becomes the base. So the edits stay, the other side's
   * changes come in, and an undo after the rebase keeps the other side's
   * change. A merged document that is the same JSON as `server` is `server`
   * itself, so a clean draft stays clean and holds the server's very object.
   * Steps that come out the same as their neighbour are one step.
   *
   * A revision older than the draft's is stale and changes nothing (a store
   * that started over is `restart`'s case). Returns whether the current
   * document changed.
   */
  rebase(server: WatchPagesDocument, revision: number): boolean {
    if (revision < this._revision) return false;
    return this.mergeOnto(server, revision);
  }

  /** `document` goes out over `base` now. Until `answered` or `saved` it is in
   * doubt: a connection lost on the way does not say whether it landed. */
  sending(document: WatchPagesDocument): void {
    if (!this.isInDoubt(document)) this._inDoubt.push(document);
  }

  /** Home Assistant answered that it did not take `document`. */
  answered(document: WatchPagesDocument): void {
    this._inDoubt = this._inDoubt.filter((sent) => !sameWatchPagesJson(sent, document));
  }

  /** Whether `document` is a save of this draft that was never answered. */
  isInDoubt(document: WatchPagesDocument): boolean {
    return this._inDoubt.some((sent) => sameWatchPagesJson(sent, document));
  }

  /** The record was read again and is still at the draft's revision: no save
   * in doubt landed, unless one is out now. */
  readSame(): void {
    if (this._inDoubt.length === 0 || this.saving) return;
    this._inDoubt = [];
    this.told();
  }

  /** The save in doubt that `server` holds, with or without another change on
   * top. Any part of it that is missing there says it did not land, or was
   * changed since, and then the edits are merged as edits. */
  private landed(server: WatchPagesDocument): WatchPagesDocument | undefined {
    const exact = this._inDoubt.find((sent) => sameWatchPagesJson(sent, server));
    if (exact !== undefined) return exact;
    return this._inDoubt.find((sent) => {
      if (sameWatchPagesJson(sent, this._base)) return false;
      const { document, clashes, kept } = mergeWatchPagesReport(this._base, sent, server);
      return clashes.length === 0 && kept.length === 0 && sameWatchPagesJson(document, server);
    });
  }

  /**
   * Home Assistant's store started over: the record was removed and uploaded
   * again, so it holds `server` at a revision lower than the draft's. A plain
   * `rebase` would take that for a stale read and keep the draft at a
   * revision the store no longer has, so every save would meet a conflict.
   * This merges the same way as `rebase` (the edits onto `server`, against the
   * old base, which is the best guess at what the edits started from) and
   * takes the lower revision. Returns whether the current document changed.
   */
  restart(server: WatchPagesDocument, revision: number): boolean {
    return this.mergeOnto(server, revision);
  }

  /** Bumped whenever another document comes in (`rebase`, `restart`), so a
   * gesture that began before can tell the page moved under it. A save of
   * the draft's own edits moves nothing on the page and is not counted. */
  get baseVersion(): number {
    return this._baseVersion;
  }

  private mergeOnto(server: WatchPagesDocument, revision: number): boolean {
    // The draft's own save, whose answer never came, is no change from
    // elsewhere: it is the base the later edits and undo steps stand on.
    const landed = this.landed(server);
    this._inDoubt = [];
    if (landed !== undefined) {
      this._base = landed;
      if (sameWatchPagesJson(landed, server)) {
        this._revision = revision;
        this.told();
        return false;
      }
    }
    const oldBase = this._base;
    if (sameWatchPagesJson(server, oldBase) && this._document !== oldBase) {
      // The same page at another revision: the draft's own save read back.
      // Nothing on the page moves, so what is being typed or dragged goes on.
      this._revision = revision;
      return false;
    }
    this._baseVersion++;
    this._coalesceKey = undefined;
    const done = new Map<WatchPagesDocument, WatchPagesDocument>();
    const merged = (document: WatchPagesDocument): WatchPagesDocument => {
      const known = done.get(document);
      if (known !== undefined) return known;
      let out: WatchPagesDocument;
      if (document === oldBase) out = server;
      else {
        // The key by key merge, then each page made whole again: a theme
        // change or the gradient switch rewrites every tile, which a merge
        // key by key can leave half done.
        const report = document === this._document ? mergeWatchPagesReport(oldBase, document, server) : undefined;
        if (report !== undefined) {
          this._clashes.push(...report.clashes);
          this._kept.push(...report.kept);
        }
        out = settleMergedWatchPages(oldBase, document, server, report?.document ?? mergeWatchPages(oldBase, document, server));
        out = settleMergedPlaces(oldBase, document, server, out, this.device);
        if (out !== server && sameWatchPagesJson(out, server)) out = server;
      }
      done.set(document, out);
      return out;
    };

    const before = this._document;
    // The whole history in time order, oldest first, with the current
    // document at `current`.
    const timeline = [...this._undo, this._document, ...this._redo.slice().reverse()].map(merged);
    const current = this._undo.length;
    const kept: WatchPagesDocument[] = [];
    let keptCurrent = 0;
    const places: number[] = [];
    timeline.forEach((document, index) => {
      const last = kept[kept.length - 1];
      if (last !== undefined && (last === document || sameWatchPagesJson(last, document))) {
        // One step with its neighbour. The current document keeps its own
        // object in the run it falls in.
        if (index === current) kept[kept.length - 1] = document;
      } else {
        kept.push(document);
      }
      if (index === current) keptCurrent = kept.length - 1;
      places.push(kept.length - 1);
    });
    const moved = (side: SidePlace): SidePlace => ({ ...side, at: this._dropped + (places[side.at - this._dropped] ?? Math.max(0, side.at - this._dropped)) });
    this._sides = this._sides.map(moved);
    this._sidesUndone = this._sidesUndone.map(moved);

    this._opened = merged(this._opened);
    this._undo = kept.slice(0, keptCurrent);
    this._document = kept[keptCurrent]!;
    this._redo = kept.slice(keptCurrent + 1).reverse();
    this._base = server;
    this._revision = revision;
    this.told();
    return this._document !== before && !sameWatchPagesJson(this._document, before);
  }

  /**
   * A save of `document` succeeded and Home Assistant now holds it at
   * `revision`. `document` is what was sent, which is not the current
   * document when editing went on during the save; the edits made since stay
   * dirty. Undo and redo stay, so an undo after a save makes the draft dirty
   * again, and so does a run of typing or a drag, which goes on. A revision older than the draft's (a newer one already came in
   * from elsewhere) changes nothing.
   */
  saved(document: WatchPagesDocument, revision: number): void {
    if (revision < this._revision) return;
    this._inDoubt = [];
    this._base = document;
    this._revision = revision;
    this.told();
  }

  /** Whether `saveWatchPagesDraft` is saving this draft now. */
  get saving(): boolean {
    return saves.has(this);
  }

  /** The save out now, which settles when it ends; undefined when none is.
   * A view made while the save is out learns of its end this way. */
  get saveDone(): Promise<WatchPagesSaveResult> | undefined {
    return saves.get(this);
  }

  private pushUndo(document: WatchPagesDocument): void {
    this._undo.push(document);
    if (this._undo.length <= WATCH_PAGES_UNDO_LIMIT) return;
    this._undo.shift();
    this._dropped++;
  }
}

// ── saving ───────────────────────────────────────────────────────────────

/** The calls a save needs, so the save itself has no network of its own. */
export interface WatchPagesSaveIO {
  /** Saves `document` over `baseRevision`. Rejects with an error whose `code`
   * is `conflict` when Home Assistant holds a newer revision. */
  save(baseRevision: number, document: WatchPagesDocument): Promise<{ revision: number; link_failures?: unknown; template_budget?: unknown }>;
  /** Reads the record Home Assistant holds now. */
  fetch(): Promise<{ revision: number; document: unknown }>;
  /** What the document is turned into before each send, as the phone's own
   * save tidies a page before it writes it. A hold and slide direction with
   * no entity picked yet is not this one's work: `runSave` sends it as None
   * and leaves it in the draft, where the person may still pick one. The result, when it differs,
   * replaces the draft's document with no undo step (`amend`), so the draft
   * holds what was sent and is clean after the save, and the first undo
   * after it takes back an edit. Return the document itself for no change. */
  prepare?(document: WatchPagesDocument): WatchPagesDocument;
}

/**
 * How a save ended. `code` and `message` are there when it failed. The codes
 * are the server's (`conflict`, `no_record`, `invalid`, `unavailable`), any
 * other code an error carried, `offline` for a connection that is down or went
 * down on the way, `unknown` for an error with no code, and `busy`
 * when the draft was already being saved (nothing is sent then).
 * `problems` lists what `checkWatchPages` or `checkWatchPagesValues` found
 * when the draft was not sent.
 */
export interface WatchPagesSaveResult {
  ok: boolean;
  /** The revision the draft is based on when the save ended. */
  revision: number;
  /** A newer document was merged into the draft on the way. */
  merged: boolean;
  /** After the merge the draft was the very copy Home Assistant holds, so
   * nothing more was sent: the edits were already there. */
  alreadySaved?: boolean;
  /** The devices whose linked copies the save could not update, as its
   * reply named them (`link_failures`). Only when there is one. */
  linkFailures?: WatchConfigLinkFailure[];
  /** The templates the saved pages ask a device for, as the reply counted
   * them (`template_budget`). Only when it was there and readable. */
  templateBudget?: WatchConfigTemplateBudget;
  code?: string;
  message?: string;
  problems?: string[];
}

/** The drafts being saved now, each with its save. A draft is shared by every
 * element made for its watch, so the guard lives here and not in one view. */
const saves = new WeakMap<WatchPagesDraft, Promise<WatchPagesSaveResult>>();

/** Ends that do not say whether Home Assistant stored what was sent. */
const IN_DOUBT: ReadonlySet<string> = new Set(["offline", "timeout", "unknown", "unknown_error", "home_assistant_error"]);

/** What the frontend's connection rejects with when Home Assistant cannot be
 * reached: 1 is no connection, 3 a lost one, bare or as the error's code. */
const LOST_CONNECTION: ReadonlySet<unknown> = new Set([1, 3]);

function errorCode(error: unknown): string {
  const inner = typeof error === "object" && error !== null ? (error as { error?: unknown }).error : undefined;
  const code = (of: unknown): unknown => (typeof of === "object" && of !== null ? (of as { code?: unknown }).code : undefined);
  if (LOST_CONNECTION.has(error) || LOST_CONNECTION.has(code(error)) || LOST_CONNECTION.has(code(inner))) return "offline";
  return watchCommandError(error).code ?? "unknown";
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : watchCommandError(error).message;
}

/**
 * Saves the draft. A document `checkWatchPages` finds fault with, or then
 * `checkWatchPagesValues` (a value the phone and the watch cannot read), is
 * not sent (`invalid`). A save that meets `conflict` reads the newest record, rebases
 * the draft onto it and saves again, sending at most
 * `WATCH_PAGES_SAVE_ATTEMPTS` saves in all. A record that cannot be read back
 * (revision 0, or no document object) fails with `no_record`. Every other
 * error ends the save with its own code.
 *
 * The draft may change while a call is out: what is recorded as saved is the
 * document that was sent, so edits made meanwhile stay dirty.
 *
 * After a merge the draft may be the very copy Home Assistant holds (another
 * save had the same edits): then nothing more is sent, and the save is ok
 * at the server's revision with `alreadySaved`. A draft runs one save at a
 * time; a call while one is out sends nothing and ends `busy`.
 */
export function saveWatchPagesDraft(draft: WatchPagesDraft, io: WatchPagesSaveIO): Promise<WatchPagesSaveResult> {
  if (saves.has(draft)) {
    return Promise.resolve({
      ok: false,
      revision: draft.revision,
      merged: false,
      code: "busy",
      message: "This draft is being saved already.",
    });
  }
  const running = runSave(draft, io).finally(() => saves.delete(draft));
  saves.set(draft, running);
  return running;
}

async function runSave(draft: WatchPagesDraft, io: WatchPagesSaveIO): Promise<WatchPagesSaveResult> {
  let merged = false;
  const failed = (code: string, message: string, problems?: string[]): WatchPagesSaveResult => ({
    ok: false,
    revision: draft.revision,
    merged,
    code,
    message,
    ...(problems === undefined ? {} : { problems }),
  });

  for (let attempt = 1; ; attempt++) {
    const prepared = io.prepare?.(draft.document);
    if (prepared !== undefined && prepared !== draft.document) draft.amend(prepared);
    // A tile missing a required key would make both devices refuse the
    // whole save: put each one's default back first.
    const complete = withRequiredTileKeys(draft.document);
    if (complete !== draft.document) draft.amend(complete);
    const sent = scrubWatchOrphanTriggers(draft.document);
    const shape = checkWatchPages(sent);
    const problems = shape.length > 0 ? shape : checkWatchPagesValues(sent);
    if (problems.length > 0) return failed("invalid", problems.join(" "), problems);
    let revision: number;
    let linkFailures: WatchConfigLinkFailure[];
    let budget: WatchConfigTemplateBudget | undefined;
    draft.sending(sent);
    try {
      const reply = await io.save(draft.revision, sent);
      revision = reply.revision;
      linkFailures = linkFailuresOf(reply);
      budget = templateBudgetOf(reply);
    } catch (error) {
      const code = errorCode(error);
      if (!IN_DOUBT.has(code)) draft.answered(sent);
      if (code !== "conflict" || attempt >= WATCH_PAGES_SAVE_ATTEMPTS) return failed(code, errorMessage(error));
      let record: { revision: number; document: unknown };
      try {
        record = await io.fetch();
      } catch (fetchError) {
        return failed(errorCode(fetchError), errorMessage(fetchError));
      }
      const usable =
        isJsonObject(record) &&
        typeof record.revision === "number" &&
        record.revision > 0 &&
        isJsonObject(record.document);
      if (!usable) return failed("no_record", "Home Assistant holds no page config for this watch.");
      // A store that started over is a restart; a newer record a rebase.
      // The draft's own save read back is no change from elsewhere.
      if (!draft.isInDoubt(record.document as WatchPagesDocument)) merged = true;
      if (record.revision < draft.revision) draft.restart(record.document as WatchPagesDocument, record.revision);
      else draft.rebase(record.document as WatchPagesDocument, record.revision);
      if (!draft.dirty) return { ok: true, revision: draft.revision, merged, alreadySaved: true };
      continue;
    }
    draft.saved(sent, revision);
    return {
      ok: true,
      revision: draft.revision,
      merged,
      ...(linkFailures.length === 0 ? {} : { linkFailures }),
      ...(budget === undefined ? {} : { templateBudget: budget }),
    };
  }
}
