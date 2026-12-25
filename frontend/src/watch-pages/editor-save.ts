// Every change of a page is saved, about a second after it is made.
//
// Two parts. `PageSave` is the saving of one kept draft: it outlives the
// element, so an edit made just before the person leaves still goes, and one
// that met no connection is tried again until it lands. `EditorSaves` is what
// `<wa-page-editor>` holds of it: it keeps the save of the open page fed,
// holds it back while something is typed or dragged, asks about speakers once,
// and says how it ended.
//
// The tile card's Quick menu edits are menus of the library and no part of
// the page, but they are made here, so they are saved the same way.

import type { HassLike } from "../ha-api.js";
import { type LibraryItemRef, libraryItemIO } from "../library/item-mode.js";
import type { LibraryStore } from "../library/store.js";
import { quickMenuEdits } from "../watch-menus/tile-quick-menu.js";
import { type PageKind, drawnAs } from "../page-kind.js";
import { type WatchSaveSpeakerWarning, watchSaveSpeakerWarning } from "./app-model.js";
import { Autosave, type AutosaveEnd, type AutosaveState } from "./autosave.js";
import { type WatchPagesDraft, type WatchPagesSaveResult, saveWatchPagesDraft } from "./draft.js";
import { sameWatchId } from "./edit.js";
import { anyWatchPagesDirty, keptWatchPagesDraft, keptWatchPagesDrafts } from "./kept.js";
import { type WatchPagesClash, withTheirWatchPages } from "./merge.js";
import { settleTheirPlaces } from "./merge-places.js";
import { type WatchPagesDocument, asWatchPagesDocument, isJsonObject, pagesAsKind, tileLabel, watchPagesOf, watchPageTiles } from "./model.js";
import type { WaPageEditor } from "./page-editor.js";
import { type PageSaveWords, type WatchPagesNote, mergeNewsText, pageSaveWords, sharedPageText, watchPagesSaveNote } from "./save-note.js";
import { prepareWatchPagesSave } from "./smart-model.js";

/** How long a way out waits for the last save, ms. The save goes on after. */
export const LEAVE_WAITS = 5000;

/** Errors the same save may get past later: Home Assistant starting, busy, or
 * the page changing under three tries in a row. Any other is a refusal. */
const PASSING: ReadonlySet<string> = new Set(["unavailable", "conflict", "timeout", "unknown_command", "unknown_error", "home_assistant_error", "busy", "unknown"]);

function endOf(result: WatchPagesSaveResult): AutosaveEnd {
  if (result.ok) return "saved";
  if (result.code === "offline") return "offline";
  return PASSING.has(result.code ?? "unknown") ? "trouble" : "refused";
}

/** Whether the frontend knows it has no connection now. Read from the
 * connection itself: a `hass` kept from before never changes its mind. */
function isOffline(hass: HassLike): boolean {
  return (hass.connection as { connected?: unknown }).connected === false;
}

const OFFLINE_TEXT = "No connection to Home Assistant.";

/** What a page's save needs of the element that opened it last. */
interface PageSaveEnv {
  hass: HassLike;
  store: LibraryStore | undefined;
  item: LibraryItemRef;
  kind: PageKind;
}

/** The saving of one kept draft. */
class PageSave {
  readonly auto: Autosave;
  /** How the last save ended. */
  last?: WatchPagesSaveResult;
  /** The element showing the page hears each end. */
  onEnd?: (result: WatchPagesSaveResult) => void;

  constructor(private readonly key: string, private readonly draft: WatchPagesDraft, public env: PageSaveEnv) {
    this.auto = new Autosave({
      // A draft dropped or replaced meanwhile (the page deleted, the person
      // left for good) is never sent.
      dirty: () => keptWatchPagesDraft(this.key) === this.draft && this.draft.dirty,
      send: () => this.send(),
    });
    draft.listen(() => this.auto.changed());
    if (draft.dirty) this.auto.changed();
  }

  /** Send it now, for a way out. Undefined when that is of no use: there is
   * nothing to save, Home Assistant refused this very page, or it is away. */
  flush(): Promise<unknown> | undefined {
    if (this.draft.saving) return this.auto.now();
    if (!this.draft.dirty || this.auto.state === "refused" || isOffline(this.env.hass)) return undefined;
    return this.auto.now();
  }

  private async send(): Promise<AutosaveEnd> {
    const { hass, store, item, kind } = this.env;
    let result: WatchPagesSaveResult;
    if (isOffline(hass)) result = { ok: false, revision: this.draft.revision, merged: false, code: "offline", message: OFFLINE_TEXT };
    else {
      const io = libraryItemIO<WatchPagesDocument>(hass, store, item);
      result = await saveWatchPagesDraft(this.draft, {
        // Every `all` rule of a smart page the draft changed is resolved from
        // Home Assistant's states as they are at the send.
        prepare: prepareWatchPagesSave(() => this.draft.base, () => this.env.hass.states),
        ...io,
        // A page still for both kinds is read as the page of this one, as it
        // was when it was opened.
        fetch: async () => {
          const record = await io.fetch();
          const document = asWatchPagesDocument(record.document);
          return document === undefined ? record : { ...record, document: pagesAsKind(document, kind) };
        },
      });
    }
    this.last = result;
    this.onEnd?.(result);
    return endOf(result);
  }
}

const pageSaves = new WeakMap<WatchPagesDraft, PageSave>();

/** The Quick menu edits' save, one for the panel as the edits are. */
let menuEnv: { hass: HassLike; store: LibraryStore } | undefined;
let menuTrouble: string | undefined;
const menuSave = new Autosave({
  dirty: () => quickMenuEdits.dirty,
  send: async () => {
    if (menuEnv === undefined) return "trouble";
    if (isOffline(menuEnv.hass)) return "offline";
    menuTrouble = await quickMenuEdits.save(menuEnv.hass, menuEnv.store);
    return menuTrouble === undefined ? "saved" : isOffline(menuEnv.hass) ? "offline" : "trouble";
  },
});

/** The pages that were asked about their speakers. Once for each page while
 * the panel is open, not for each save. */
const askedPages = new Set<string>();

/** For tests: the panel opened anew. */
export function forgetSpeakerAsks(): void {
  askedPages.clear();
}

/** The saves of the editor on screen, for a name still being typed: it is in
 * no draft before the field is left, so every way out writes it first. */
let onScreen: EditorSaves | undefined;

// ── for the panel's leave guards ─────────────────────────────────────────

/** Whether an edit here needs the person before it can be saved, or cannot
 * be saved now: what a way out has to ask about. The rest goes by itself. */
export function pageEditsStuck(): boolean {
  for (const [, draft] of keptWatchPagesDrafts()) {
    if (draft.dirty && !draft.saving && pageSaves.get(draft)?.auto.onItsWay !== true) return true;
  }
  return quickMenuEdits.dirty && !quickMenuEdits.saving && !menuSave.onItsWay;
}

/** Send every edit that can be sent now. Settles when each save ended or
 * `LEAVE_WAITS` is over; undefined when there is nothing to wait for:
 * everything is saved, or what is left cannot be (`pageEditsStuck`). */
export function flushPageEdits(): Promise<unknown> | undefined {
  onScreen?.writeTyped();
  const out: Promise<unknown>[] = [];
  for (const [, draft] of keptWatchPagesDrafts()) {
    const save = pageSaves.get(draft);
    const running = save === undefined ? draft.saveDone : save.flush();
    if (running !== undefined) out.push(running);
  }
  if (quickMenuEdits.dirty && (menuEnv === undefined || !isOffline(menuEnv.hass))) out.push(menuSave.now());
  return out.length === 0 ? undefined : inTime(Promise.allSettled(out));
}

function inTime(done: Promise<unknown>): Promise<unknown> {
  return Promise.race([done, new Promise((go) => { setTimeout(go, LEAVE_WAITS); })]);
}

if (typeof window !== "undefined") {
  // The tab goes to the background, where a phone may end it at any time.
  window.document?.addEventListener?.("visibilitychange", () => {
    if (window.document.visibilityState === "hidden") void flushPageEdits();
  });
  // The browser's own "Leave site?" question while an edit is not saved yet.
  // The panel asks too, but it removes its listener when it is torn down (a
  // visit to another sidebar page), while the drafts live on in this chunk
  // until the tab closes; so it keeps a listener of its own, added once.
  window.addEventListener("beforeunload", (e: BeforeUnloadEvent) => {
    onScreen?.writeTyped();
    if (!anyWatchPagesDirty() && !quickMenuEdits.dirty) return;
    void flushPageEdits();
    e.preventDefault();
    // Safari ignores `preventDefault` here and reads `returnValue`.
    e.returnValue = "";
  });
}

// ── for the element ──────────────────────────────────────────────────────

/** What the saves read and set on `<wa-page-editor>`. */
export type EditorSavesHost = Pick<WaPageEditor,
  | "across" | "context" | "draft" | "edit" | "gesture" | "hass" | "item" | "lib" | "note" | "previewKind"
  | "record" | "recordKey" | "renderRoot" | "requestUpdate" | "saveAsk" | "scrub" | "selectedTileId" | "undo"
  | "nameTyped" | "openCopy" | "pageSaved" | "writeTypedName"> & HTMLElement;

const TYPED_INPUTS: ReadonlySet<string> = new Set(["text", "search", "url", "email", "password", "number", "tel", ""]);

/** Whether the focus in `root`, followed through shadow roots, is in a field
 * that takes typed text. */
function isTyping(root: Node | undefined): boolean {
  let active = (root as Partial<ShadowRoot> | undefined)?.activeElement ?? null;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  if (active === null || active === undefined) return false;
  const tag = active.tagName.toUpperCase();
  return tag === "TEXTAREA" || (tag === "INPUT" && TYPED_INPUTS.has((active as HTMLInputElement).type)) || (active as HTMLElement).isContentEditable;
}

/** The states in the order they matter, the page's and the quick menus' as
 * one. */
const LOUDEST: readonly AutosaveState[] = ["refused", "asking", "offline", "trouble", "saving", "editing", "soon", "saved"];

export class EditorSaves {
  private page?: PageSave;
  private stopMenus?: () => void;
  /** Notes said since the page was opened: a save a second would say the same
   * thing each time. */
  private readonly said = new Set<string>();
  /** The note this wrote last, to take away once it is no longer so. */
  private mine?: WatchPagesNote;
  /** Where to go once the speakers question is answered. */
  private after?: () => void;

  constructor(private readonly host: EditorSavesHost) {}

  /** Keep to the open page. Called before every draw. */
  follow(): void {
    const { draft, hass, item, recordKey: key } = this.host;
    if (this.stopMenus === undefined && this.host.isConnected) {
      onScreen = this;
      this.stopMenus = quickMenuEdits.listen(() => menuSave.changed());
      // Cmd+Z and Put the page back take a quick menu's change back too.
      quickMenuEdits.onStep = (step) => this.host.draft?.aside(step);
      menuSave.hold = () => this.holding();
      menuSave.onState = () => this.menusMoved();
    }
    if (hass !== undefined && this.host.lib.store !== undefined) menuEnv = { hass, store: this.host.lib.store };
    if (draft === undefined || hass === undefined || item === undefined || key === undefined) {
      this.leavePage();
      return;
    }
    const env: PageSaveEnv = { hass, store: this.host.lib.store, item, kind: this.host.previewKind };
    draft.device = drawnAs(env.kind);
    let page = pageSaves.get(draft);
    if (page === undefined) {
      page = new PageSave(key, draft, env);
      pageSaves.set(draft, page);
    }
    page.env = env;
    if (page === this.page) return;
    this.leavePage();
    this.said.clear();
    this.page = page;
    page.auto.hold = () => this.holding();
    page.auto.ask = () => this.mustAsk() && this.ask();
    page.auto.onState = () => {
      // An undo put the page as Home Assistant has it: nothing is refused.
      if (page.auto.state === "saved") this.unsay();
      this.host.requestUpdate();
    };
    page.onEnd = (result) => this.ended(result);
  }

  /** The element is gone from the page. What it was holding back goes. */
  detach(): void {
    this.writeTyped();
    if (onScreen === this) onScreen = undefined;
    this.leavePage();
    this.after = undefined;
    this.stopMenus?.();
    if (this.stopMenus !== undefined) quickMenuEdits.onStep = undefined;
    this.stopMenus = undefined;
    menuSave.hold = undefined;
    menuSave.onState = undefined;
  }

  writeTyped(): void {
    this.host.writeTypedName();
  }

  private leavePage(): void {
    const page = this.page;
    this.page = undefined;
    if (page === undefined) return;
    page.auto.hold = undefined;
    page.auto.ask = undefined;
    page.auto.onState = undefined;
    page.onEnd = undefined;
    // A question nobody answered never keeps an edit from being saved.
    if (page.auto.state === "asking") page.auto.changed();
  }

  /** An edit still going on: a drag, text half typed, or a new speaker tile
   * whose speakers are picked next. */
  private holding(): boolean {
    const { draft, gesture, scrub, selectedTileId: picked } = this.host;
    if (gesture !== undefined || scrub.active) return true;
    if (draft?.inRun === true && isTyping(this.host.renderRoot)) return true;
    return picked !== undefined && this.speakerWarning()?.tiles.some((t) => sameWatchId(t.tile.id, picked)) === true;
  }

  /** Where the saving stands, for the bar. */
  get state(): AutosaveState {
    const page = this.page?.auto.state ?? "saved";
    const name: AutosaveState = this.host.nameTyped ? "editing" : "saved";
    return LOUDEST.find((state) => state === page || state === menuSave.state || state === name) ?? "saved";
  }

  get words(): PageSaveWords {
    const last = this.page?.last;
    const why = this.state === "refused" && last !== undefined ? watchPagesSaveNote(last, this.host.previewKind)?.text : undefined;
    return pageSaveWords(this.state, why);
  }

  // ── the speakers question ───────────────────────────────────────────────

  /** Speak or Assist tiles left on Choose Speakers with no speakers: a
   * warning, never a refusal, asked once for a page. */
  private speakerWarning(): WatchSaveSpeakerWarning | undefined {
    const { draft, recordKey: key } = this.host;
    if (draft?.dirty !== true || key === undefined || askedPages.has(key)) return undefined;
    return watchSaveSpeakerWarning(draft.document, this.host.context.voiceDefaults, draft.base);
  }

  private mustAsk(): boolean {
    return this.speakerWarning() !== undefined;
  }

  private ask(): boolean {
    this.host.saveAsk = true;
    this.host.requestUpdate();
    return true;
  }

  /** The question went away: "Save Anyway" saves, anything else waits for the
   * next change. Either way it was asked. */
  answered(anyway: boolean): void {
    const key = this.host.recordKey;
    if (key !== undefined) askedPages.add(key);
    this.host.saveAsk = false;
    const after = this.after;
    this.after = undefined;
    if (!anyway) return;
    if (after === undefined) void this.now(true);
    else this.go(after);
  }

  // ── saving ──────────────────────────────────────────────────────────────

  /** Save now: Cmd+S, and the end of the question. How the page's save ended,
   * or undefined when there was nothing to send or the question came first. */
  async now(anyway = false): Promise<WatchPagesSaveResult | undefined> {
    this.follow();
    this.host.writeTypedName();
    if (this.host.gesture !== undefined) return undefined;
    if (!anyway && this.mustAsk()) {
      this.ask();
      return undefined;
    }
    // The person asked, so what was said before is said again.
    this.said.clear();
    const page = this.page;
    const sent = page !== undefined && (this.host.draft?.dirty === true || this.host.draft?.saving === true);
    if (page !== undefined && sent) await page.auto.now();
    if (quickMenuEdits.dirty) await menuSave.now();
    return sent ? page.last : undefined;
  }

  /** Go somewhere else once the last save landed, so the way out never asks
   * about edits on their way. The speakers question comes first. */
  go(then: () => void): void {
    this.follow();
    this.host.writeTypedName();
    if (this.mustAsk()) {
      this.after = then;
      this.ask();
      return;
    }
    const running = flushPageEdits();
    if (running === undefined) then();
    else void running.then(then, then);
  }

  /** The connection is back. */
  wake(): void {
    this.page?.auto.wake();
    menuSave.wake();
  }

  private menusMoved(): void {
    this.host.requestUpdate();
    if (menuSave.state === "trouble" && menuTrouble !== undefined) this.say({ kind: "warn", text: menuTrouble });
    else if (menuSave.state === "saved" && !quickMenuEdits.dirty && this.host.note === undefined) {
      this.say({ kind: "ok", text: "The quick menu is saved. It reaches its devices the next time they check." });
    }
  }

  private ended(result: WatchPagesSaveResult): void {
    const draft = this.host.draft;
    if (result.ok) this.unsay();
    this.host.pageSaved(result);
    const news = this.news();
    let note = quietNote(result) ? undefined : watchPagesSaveNote(result, this.host.previewKind);
    if (note !== undefined && result.code === "unauthorized") note = { ...note, action: this.copyAction };
    if (news !== undefined) this.say(news);
    // A merge the news already told of, or one that touched nothing here.
    if (note !== undefined && !(news !== undefined && note.kind === "ok")) this.say(news === undefined ? note : { ...news, kind: note.kind, text: `${news.text} ${note.text}` });
    if (draft !== undefined) this.host.requestUpdate();
  }

  /** Take away what was said of a save that was refused. */
  private unsay(): void {
    if (this.mine !== undefined && this.host.note === this.mine && this.mine.kind === "err") this.host.note = undefined;
  }

  private get copyAction(): { label: string; run: () => void } {
    return { label: "Make a copy", run: () => { this.host.note = undefined; this.host.openCopy(); } };
  }

  /** The page opened is one somebody else has too, and this person is no
   * administrator: said before they change it. */
  notYours(): void {
    const text = sharedPageText(this.host.previewKind);
    if (this.said.has(text) || this.host.note !== undefined) return;
    this.say({ kind: "warn", text, action: this.copyAction });
  }

  /** A note in the line under the bar, once for each text. */
  private say(note: WatchPagesNote): void {
    if (note.action === undefined && this.said.has(note.text)) return;
    this.said.add(note.text);
    this.mine = note;
    this.host.note = note;
  }

  // ── two people on one page ──────────────────────────────────────────────

  /** A change from elsewhere came in under unsaved edits: say what both sides
   * changed, or only that it came. */
  cameIn(intoEdits: boolean): void {
    const news = this.news();
    if (news !== undefined) this.say(news);
    else if (intoEdits) this.say({ kind: "ok", text: "Changes made somewhere else came in. Yours are kept." });
  }

  private news(): WatchPagesNote | undefined {
    const draft = this.host.draft;
    if (draft === undefined) return undefined;
    const news = draft.takeMergeNews();
    const text = mergeNewsText(news, (tile) => this.nameOf(tile));
    if (text === undefined) return undefined;
    if (news.clashes.length === 0) return { kind: "warn", text };
    return { kind: "warn", text, action: { label: "Use theirs", run: () => this.useTheirs(news.clashes) } };
  }

  private nameOf(tileId: string): string {
    const pages = watchPagesOf(this.host.draft?.document ?? { schemaVersion: 1, pages: [] });
    const tile = pages.flatMap((page) => watchPageTiles(page)).find((t) => isJsonObject(t) && t.id === tileId);
    const label = tile === undefined ? "" : tileLabel(tile, this.host.hass?.states, pages);
    return label === "" ? "A tile" : label;
  }

  private useTheirs(clashes: readonly WatchPagesClash[]): void {
    const draft = this.host.draft;
    if (draft === undefined) return;
    draft.endCoalesce();
    const next = settleTheirPlaces(draft.document, withTheirWatchPages(draft.document, clashes), draft.device);
    this.host.note = this.host.edit(next) ? this.undoable("Theirs is used now.") : { kind: "ok", text: "That was changed again meanwhile." };
  }

  /** The page as it was when it was opened, as one step. */
  putBack(): void {
    this.host.across("putBack", () => {
      if (this.host.draft?.putBack() !== true) return;
      this.host.note = this.undoable("Back to how it was when you opened it.");
      this.host.requestUpdate();
    });
  }

  private undoable(text: string): WatchPagesNote {
    return { kind: "ok", text, action: { label: "Undo", run: () => { this.host.note = undefined; this.host.undo(); } } };
  }
}

/** Ends the bar's own words already say, or nobody needs to hear of when they
 * did not press Save. */
function quietNote(result: WatchPagesSaveResult): boolean {
  if (result.ok) return result.alreadySaved === true;
  return endOf(result) !== "refused";
}
