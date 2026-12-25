// What the page editor reads from Home Assistant: the page's own record, and
// beside it what the pickers and the preview need, which is the home's HTTP
// actions, what the home has, the preview device's catalog, status pages,
// behavior and voice, and the page's templates rendered.
//
// The controller holds which read is the newest, the template clocks and the
// live line. The answers land on the element (`EditorContextHost`), whose
// reactive fields draw them.

import { type WatchConfigRecord, fetchCloudStatus, fetchConfigEntries, fetchHttpActions, fetchWatchConfig, renderTemplates, subscribeWatchConfig } from "../ha-api.js";
import { libraryErrorText } from "../library/client.js";
import { fetchLibraryRecord } from "../library/item-mode.js";
import {
  MUSIC_ASSISTANT_DOMAIN,
  WATCH_TEMPLATE_DEBOUNCE_MS,
  WATCH_TEMPLATE_REFRESH_MS,
  watchCloudTTSAvailable,
  watchHasConfigEntry,
  watchMergedRenders,
  watchRefusedRenders,
  watchTemplateRequests,
  watchTemplatesToAsk,
  watchTemplateSignature,
} from "./app-model.js";
import {
  type WatchCatalog,
  type WatchCatalogVoice,
  watchCatalogEventIsNews,
  watchCatalogFromRecord,
  watchCatalogReadMeansNone,
  watchCatalogWithStatusPages,
  watchStatusPagesFromRecord,
} from "./catalog.js";
import { type PageKind } from "../page-kind.js";
import { type WatchHttpLibrary, readWatchHttpLibrary, watchCatalogWithHttpLibrary, watchHttpLibraryReadMeansNone } from "./http-library.js";
import { voiceDocumentOfRecord, watchVoiceFallbacks } from "../watch-voice/defaults.js";
import { takeWatchPagesRecord } from "./kept.js";
import { type WatchPagesDocument, asWatchPagesDocument, isJsonObject, pagesAsKind } from "./model.js";
import { watchCameraRefreshDefaults } from "./special-model.js";
import type { WaPageEditor } from "./page-editor.js";

/** What the reads need of `<wa-page-editor>`, and where their answers land. */
export type EditorContextHost = Pick<WaPageEditor,
  | "behavior" | "cameraRefresh" | "catalog" | "currentPage" | "draft" | "hass" | "holdReload" | "homeData"
  | "httpLibrary" | "isConnected" | "item" | "loadError" | "loading" | "note" | "record" | "recordKey"
  | "previewKind" | "requestUpdate" | "saves" | "statusPagesRecord" | "templateRefused" | "templateRenders" | "voiceDocument"
  | "watchId">;

/** The reads, each dropped when a newer one of its kind went out. One per element. */
export class EditorContext {
  statusPagesSeq = 0;
  httpLibrarySeq = 0;
  private pickerCatalogMemo?: { catalog: WatchCatalog | undefined; record: unknown; library: WatchHttpLibrary | undefined; out: WatchCatalog | undefined };
  behaviorSeq = 0;
  voiceSeq = 0;
  private homeDataAsked = false;
  private musicSeq = 0;
  private cloudSeq = 0;
  /** The `(tile id, text)` set last asked about (`watchTemplateSignature`);
   * a draw that finds another one asks again after the debounce. */
  templateSignature?: string;
  /** The texts last asked about: a pause in typing asks only about what
   * differs from these (`watchTemplatesToAsk`). */
  private templateAsked: Readonly<Record<string, string>> = {};
  /** Bumped by every render call. */
  private templateRun = 0;
  /** The call that last asked about each key: an answer for a key that a newer
   * call asked about again is dropped, and the rest of it lands. */
  private templateKeyRun = new Map<string, number>();
  private templateDebounce?: number;
  /** Whether the debounce waiting to fire asks about everything. */
  private templateDebounceAll = false;
  private templateInterval?: number;
  /** A change from elsewhere arrived during a gesture or a save, and is
   * fetched once it ends. */
  reloadPending = false;

  /** Bumped by every load, so a reply that arrives after another page was
   * opened, or after a newer load, is dropped. */
  loadSeq = 0;
  catalogSeq = 0;
  private subscribeSeq = 0;
  private unsubscribe?: () => Promise<void>;

  constructor(private readonly host: EditorContextHost) {}

  // ── loading ────────────────────────────────────────────────────────────

  /** What the pickers and the preview read beside the page: the home's
   * HTTP actions and what the home has, and the preview device's catalog,
   * status pages, behavior and voice (none of those with no preview
   * device). */
  loadContext(watchId: string | undefined): void {
    void this.loadHttpLibrary();
    if (!this.homeDataAsked && this.host.hass) {
      this.homeDataAsked = true;
      this.loadHomeData();
    }
    if (watchId === undefined) return;
    void this.loadCatalog(watchId);
    void this.loadStatusPages(watchId);
    void this.loadBehavior(watchId);
    void this.loadVoice(watchId);
  }

  /** Ask Home Assistant what the whole home has: a Music Assistant entry,
   * and whether its cloud can speak. Each call on its own, never in the
   * way of anything: a failed one keeps what was known (undefined at
   * first), and only the newest answer of each lands. */
  loadHomeData(): void {
    const hass = this.host.hass;
    if (!hass) return;
    const music = ++this.musicSeq;
    fetchConfigEntries(hass, MUSIC_ASSISTANT_DOMAIN).then(
      (entries) => {
        if (music === this.musicSeq) this.host.homeData = { ...this.host.homeData, musicAssistant: watchHasConfigEntry(entries, MUSIC_ASSISTANT_DOMAIN) };
      },
      () => undefined,
    );
    const cloud = ++this.cloudSeq;
    fetchCloudStatus(hass).then(
      (status) => {
        if (cloud === this.cloudSeq) this.host.homeData = { ...this.host.homeData, cloudTTS: watchCloudTTSAvailable(status) };
      },
      () => undefined,
    );
  }

  // ── template renders ───────────────────────────────────────────────────

  /** After a draw: when the shown page's set of template tiles and texts is
   * not the one last asked about, ask about what changed after the debounce.
   * The 30 second clock, which asks about all of them, runs on through typing.
   * A page with no template stops the clock. */
  followTemplates(): void {
    if (!this.host.isConnected || !this.host.hass) return;
    const page = this.host.draft === undefined ? undefined : this.host.currentPage();
    const requests = watchTemplateRequests(page);
    const signature = watchTemplateSignature(requests);
    if (signature === this.templateSignature) return;
    this.templateSignature = signature;
    if (Object.keys(requests).length === 0) {
      this.stopTemplates(false);
      return;
    }
    this.scheduleTemplates(WATCH_TEMPLATE_DEBOUNCE_MS, false);
  }

  scheduleTemplates(delay: number, all: boolean): void {
    if (this.templateDebounce !== undefined) window.clearTimeout(this.templateDebounce);
    this.templateDebounceAll ||= all;
    this.templateDebounce = window.setTimeout(() => {
      const askAll = this.templateDebounceAll;
      this.templateDebounce = undefined;
      this.templateDebounceAll = false;
      void this.refreshTemplates(askAll);
    }, delay);
    this.templateInterval ??= window.setInterval(() => void this.refreshTemplates(true), WATCH_TEMPLATE_REFRESH_MS);
  }

  /** Stop both clocks and drop any answer still out. `forget` also forgets
   * the set last asked about, so the next draw asks afresh. */
  stopTemplates(forget = true): void {
    if (this.templateDebounce !== undefined) window.clearTimeout(this.templateDebounce);
    if (this.templateInterval !== undefined) window.clearInterval(this.templateInterval);
    this.templateDebounce = undefined;
    this.templateDebounceAll = false;
    this.templateInterval = undefined;
    this.templateRun++;
    this.templateAsked = {};
    this.templateKeyRun.clear();
    this.host.templateRefused = new Set();
    if (forget) this.templateSignature = undefined;
  }

  /** Render the shown page's templates now, all of them or only those whose
   * text changed. A newer call asking about a key drops this one's answer for
   * it; a failed call or a refusal keeps the last values. */
  private async refreshTemplates(all: boolean): Promise<void> {
    const hass = this.host.hass;
    if (!hass || !this.host.isConnected) return;
    const watchId = this.host.watchId;
    const page = watchTemplateRequests(this.host.draft === undefined ? undefined : this.host.currentPage());
    const requests = all ? page : watchTemplatesToAsk(this.templateAsked, page);
    this.templateAsked = page;
    if (Object.keys(requests).length === 0) return;
    const run = ++this.templateRun;
    for (const key of Object.keys(requests)) this.templateKeyRun.set(key, run);
    try {
      const reply = await renderTemplates(hass, requests);
      if (watchId !== this.host.watchId) return;
      const answer = Object.fromEntries(Object.entries(reply).filter(([key]) => this.templateKeyRun.get(key) === run));
      this.host.templateRenders = watchMergedRenders(this.host.templateRenders, requests, answer);
      this.host.templateRefused = watchRefusedRenders(this.host.templateRefused, page, answer);
    } catch {
      // Kept: a dropped socket is no news about the templates.
    }
  }

  /** Read the watch's camera setting from its behavior document. A failed
   * read keeps the phone's defaults; only the newest read lands. */
  private async loadBehavior(watchId: string): Promise<void> {
    const hass = this.host.hass;
    if (!hass) return;
    const seq = ++this.behaviorSeq;
    try {
      const record = await fetchWatchConfig(hass, watchId, "behavior");
      if (seq !== this.behaviorSeq || watchId !== this.host.watchId) return;
      this.host.cameraRefresh = watchCameraRefreshDefaults(record.revision > 0 ? record.document : undefined);
      this.host.behavior = record.revision > 0 && isJsonObject(record.document) ? record.document : undefined;
    } catch {
      if (seq !== this.behaviorSeq || watchId !== this.host.watchId) return;
      this.host.cameraRefresh = watchCameraRefreshDefaults(undefined);
      this.host.behavior = undefined;
    }
  }

  /** Read the watch's voice settings, whose defaults stand behind an Assist
   * or Speak tile (`voiceDefaults`). A failed read (an integration older
   * than the kind refuses it) is the same as none; only the newest read
   * lands. */
  async loadVoice(watchId: string): Promise<void> {
    const hass = this.host.hass;
    if (!hass) return;
    const seq = ++this.voiceSeq;
    try {
      const record = await fetchWatchConfig(hass, watchId, "voice");
      if (seq !== this.voiceSeq || watchId !== this.host.watchId) return;
      this.host.voiceDocument = voiceDocumentOfRecord(record);
    } catch {
      if (seq !== this.voiceSeq || watchId !== this.host.watchId) return;
      this.host.voiceDocument = undefined;
    }
  }

  /** The voice defaults behind an Assist or Speak tile: the watch's voice
   * settings when Home Assistant holds them, else the iPhone's catalog's,
   * else undefined (neither says). */
  get voiceDefaults(): WatchCatalogVoice | undefined {
    return watchVoiceFallbacks(this.host.voiceDocument, this.host.catalog);
  }

  /** Read the iPhone's library beside the pages record. Never in the way of
   * the pages: a failed read (an integration older than the kind refuses
   * it) is the same as none, and only the newest read for the watch on
   * screen lands. */
  async loadCatalog(watchId: string): Promise<void> {
    const hass = this.host.hass;
    if (!hass) return;
    const seq = ++this.catalogSeq;
    try {
      const record = await fetchWatchConfig(hass, watchId, "catalog");
      if (seq !== this.catalogSeq || watchId !== this.host.watchId) return;
      this.host.catalog = watchCatalogFromRecord(record);
    } catch (error) {
      if (seq !== this.catalogSeq || watchId !== this.host.watchId) return;
      // An integration too old to know the kind refuses it: no catalog, and
      // nothing to tell anyone. Anything else keeps what is shown: a dropped
      // socket is not news that the phone took its library away.
      if (watchCatalogReadMeansNone(error)) this.host.catalog = undefined;
    }
  }

  /** Read the watch's own status pages record beside the pages, for the
   * status page pickers, which list it first and fall back to the iPhone's
   * catalog. An integration too old for the kind refuses it: none. Any other
   * failure keeps what is shown. */
  async loadStatusPages(watchId: string): Promise<void> {
    const hass = this.host.hass;
    if (!hass) return;
    const seq = ++this.statusPagesSeq;
    try {
      const record = await fetchWatchConfig(hass, watchId, "status_pages");
      if (seq !== this.statusPagesSeq || watchId !== this.host.watchId) return;
      this.host.statusPagesRecord = { revision: record.revision, document: record.document };
    } catch (error) {
      if (seq !== this.statusPagesSeq || watchId !== this.host.watchId) return;
      if (watchCatalogReadMeansNone(error)) this.host.statusPagesRecord = undefined;
    }
  }

  /** Read the home's HTTP action library, for the HTTP action pickers. An
   * integration older than it does not know the command: none, and the
   * pickers list the iPhone's catalog alone. Any other failure keeps what is
   * shown. Only the newest read lands. */
  async loadHttpLibrary(): Promise<void> {
    const hass = this.host.hass;
    if (!hass) return;
    const seq = ++this.httpLibrarySeq;
    try {
      const record = await fetchHttpActions(hass);
      if (seq !== this.httpLibrarySeq) return;
      this.host.httpLibrary = readWatchHttpLibrary(record);
    } catch (error) {
      if (seq !== this.httpLibrarySeq) return;
      if (watchHttpLibraryReadMeansNone(error)) this.host.httpLibrary = undefined;
    }
  }

  /** The library the pickers and the preview read: the iPhone's catalog with
   * the watch's own status pages in place of the phone's list when Home
   * Assistant holds them, and the home's HTTP actions ahead of the phone's
   * (`http-library.ts`). The same object while none of them changed. */
  get pickerCatalog(): WatchCatalog | undefined {
    const memo = this.pickerCatalogMemo;
    const record = this.host.statusPagesRecord;
    const library = this.host.httpLibrary;
    if (memo !== undefined && memo.catalog === this.host.catalog && memo.record === record && memo.library === library) return memo.out;
    const out = watchCatalogWithHttpLibrary(watchCatalogWithStatusPages(this.host.catalog, watchStatusPagesFromRecord(record)), library);
    this.pickerCatalogMemo = { catalog: this.host.catalog, record, library, out };
    return out;
  }

  /** Read the page's record (`key`, its `recordKey`). A quiet load keeps
   * what is on screen until the answer is in, which is how a change from
   * elsewhere arrives. A quiet load during a gesture or a save waits for it
   * to end, so the document never moves under the pointer or under a save.
   * A load for a page no longer open is dropped. A library page has no
   * delivery and no earlier saves of its own. */
  async load(key: string, quiet = false): Promise<void> {
    const hass = this.host.hass;
    const item = this.host.item;
    if (!hass || item === undefined || key !== this.host.recordKey) return;
    if (quiet && this.host.holdReload) {
      this.reloadPending = true;
      return;
    }
    const seq = ++this.loadSeq;
    if (!quiet) {
      this.host.record = undefined;
      this.host.loading = true;
      this.host.loadError = undefined;
    }
    try {
      const record = await fetchLibraryRecord(hass, item);
      if (seq !== this.loadSeq) return;
      if (quiet && this.host.holdReload) {
        this.reloadPending = true;
        return;
      }
      this.show(record);
      this.host.loadError = undefined;
    } catch (err) {
      if (seq !== this.loadSeq) return;
      if (!quiet) this.host.loadError = libraryErrorText(err);
    }
    this.host.loading = false;
  }

  /** A gesture or a save ended: fetch what arrived meanwhile. */
  flushPending(): void {
    const key = this.host.recordKey;
    if (!this.reloadPending || this.host.holdReload || key === undefined) return;
    this.reloadPending = false;
    void this.load(key, true);
  }

  /** The page went back to an earlier version, which its new draft holds
   * already: a read still out is of the page before it. */
  wentBack(document: WatchPagesDocument, revision: number): void {
    if (this.host.record === undefined) return;
    this.loadSeq++;
    this.reloadPending = false;
    this.host.record = { ...this.host.record, revision, document };
    this.host.saves.follow();
    this.host.requestUpdate();
  }

  /** Put a record on screen, merging it into the kept draft. */
  private show(record: WatchConfigRecord & { device_kind?: PageKind; editable?: boolean }): void {
    const key = this.host.recordKey;
    this.host.record = record;
    // The page can come before the library does: it says its kind too.
    if (record.device_kind !== undefined) this.host.previewKind = record.device_kind;
    const read = record.revision > 0 ? asWatchPagesDocument(record.document) : undefined;
    if (key === undefined || read === undefined) return;
    const document = pagesAsKind(read, this.host.previewKind);
    const taken = takeWatchPagesRecord(key, document, record.revision);
    this.host.saves.follow();
    this.host.saves.cameIn(taken.mergedIntoEdits);
    if (record.editable === false) this.host.saves.notYours();
    this.host.requestUpdate();
  }

  /** Hear every save of the preview device's config, for what the pickers
   * and the preview read from it: a new `catalog` revision reads the
   * library again, and so on. Its `pages` are not what is open: the page
   * edited follows the library summary (`followLibraryItem`). */
  startSubscription(watchId: string): void {
    const hass = this.host.hass;
    this.endSubscription();
    if (!hass) return;
    const seq = ++this.subscribeSeq;
    subscribeWatchConfig(hass, watchId, (event) => {
      if (seq !== this.subscribeSeq) return;
      if (event.kind === "catalog") {
        if (watchCatalogEventIsNews(event, this.host.catalog)) void this.loadCatalog(watchId);
        return;
      }
      if (event.kind === "behavior") {
        void this.loadBehavior(watchId);
        return;
      }
      if (event.kind === "voice") {
        void this.loadVoice(watchId);
        return;
      }
      if (event.kind === "status_pages") void this.loadStatusPages(watchId);
    }).then(
      (unsubscribe) => {
        if (seq === this.subscribeSeq) this.unsubscribe = unsubscribe;
        else void unsubscribe().catch(() => undefined);
      },
      () => {
        // No live line (an older integration, or the store is not ready):
        // reopening still brings changes in.
      },
    );
  }

  endSubscription(): void {
    this.subscribeSeq++;
    const unsubscribe = this.unsubscribe;
    this.unsubscribe = undefined;
    void unsubscribe?.().catch(() => undefined);
  }
}
