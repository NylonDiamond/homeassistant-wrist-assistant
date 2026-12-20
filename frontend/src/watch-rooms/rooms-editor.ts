// `<wa-rooms-editor>`: a watch's room settings, the room keys of its
// `behavior` record as Home Assistant keeps it, and an editor for them.
//
// It wears the other editors' chrome (`editor-chrome.ts`): the top bar with
// the way back, the watch picker, the sync pill, Save and the panel's Watch
// settings, then the cards (`view.ts`), then the foot bar with the stored
// copy's line and History.
//
// The host pattern of the status page editor
// (`watch-status-pages/status-pages-editor.ts`): watches from the owners
// list, the record read with `watch_config/get` and heard with
// `watch_config/subscribe`, the edits kept in a draft (`draft.ts`) with undo
// and redo, a save over the base revision that merges by key on a conflict,
// the earlier saves with restore, and the delivery check. It reads `pages`
// too, for the page names and the picture of the page a room opens, and
// never writes them.
//
// On a home that is not the watch's main house (`main_house: false` on its
// owner row) the rooms are a `rooms` record of their own instead, and every
// read, save, restore and the subscription use that kind. The four keys that
// stay with the main house are hidden behind one line (`view.ts`) and never
// written. The main house is drawn and saved as before.
//
// While Home Assistant holds no record of the kind, the screen opens ready
// under the new watch line (`watch-menus/new-watch.ts`), unsaved: on the main
// house over Watch settings' defaults (`watchBehaviorDefaults`, what its
// Start used to save), on any other home over no rooms (`homeRoomsStart`).
// The first Save is a save over revision 0, which makes the record: the
// whole `behavior` document with the room edits, or the `rooms` one. Until
// then the watch keeps the rooms it has. While an iPhone may still move the
// setup here the screen waits, and "Start fresh instead", asked first, opens
// the same ready screen.
//
// The room list also reads Home Assistant's area registry and the room
// sensor's states of the last 24 hours, over the same socket.
//
// Loaded on its own, with one `import()`, when the panel's route is `/rooms`
// (`hook.ts`). Nothing it imports may import `icons.ts`.
//
// Plan: app repo docs/pages_in_home_assistant_step4.md, "4d batch 5", 5b.

import { type DevicePlatform, gateVersion, ownerIsAndroid, platformOf } from "../device-platform.js";
import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { canvasStyles, chromeTokens, inspectorStyles, leftCardStyles, topBarStyles } from "../editor-chrome.js";
import { formStyles } from "../form-styles.js";
import { HeadBar, headBarStyles, renderHeadStatus } from "../head-bar.js";
import {
  type HassLike,
  type OwnerSummary,
  type WatchConfigHistoryEntry,
  type WatchConfigRecord,
  fetchOwners,
  fetchWatchConfig,
  fetchWatchConfigHistory,
  restoreWatchConfig,
  saveWatchConfig,
  subscribeWatchConfig,
} from "../ha-api.js";
import { isPhoneId } from "../phone-pages.js";
import { type IconProvider, REFERENCE_CASE, caseForScreenSize } from "../renderer.js";
import { deviceColor, deviceColors } from "../device-colors.js";
import { agoWords } from "../send-state.js";
import { uiIcon } from "../ui-icons.js";
import {
  SavedAgoTicker,
  configFootStatus,
  configFootStyles,
  copyConfigText,
  openConfigDialogs,
  renderConfigFoot,
  renderConfigSyncPill,
  renderViewJsonItem,
  restoreQuestionTitle,
  renderConfigHistoryDialog,
  renderConfigRawDialog,
  renderConfigSaved,
} from "../watch-pages/config-foot.js";
import { NO_ICONS, memoIconNames, watchKeysTypeText } from "../watch-pages/editor-host.js";
import { watchPagePreviewStyles } from "../watch-pages/preview.js";
import { watchFrameStyles } from "../watch-frame.js";
import { phoneFrameStyles, phoneModelForScreenSize, phonePageLookOf, phonePagesLayout } from "../phone-frame.js";
import { WATCH_SETTINGS_SCREEN, deviceScreenPath, navigatePanel } from "../shell.js";
import { askSettingsSearch } from "../watch-settings-page.js";
import { asWatchPagesDocument } from "../watch-pages/model.js";
import { type WatchPagesNote, watchCommandError } from "../watch-pages/save-note.js";
import { friendlyError } from "../friendly-error.js";
import { restoredText } from "../revision-words.js";
import { renderMoveWaitOut } from "../move-wait-out.js";
import {
  type SettingDevice,
  START_FRESH_BUTTON,
  deliveryState,
  deviceNoun,
  followWatch,
  mayFirstSave,
  mayStart,
  noRecordWords,
  noRecordStart,
  noRecordTitle,
  offersStartFresh,
  phoneMovesOf,
  waitForIphoneText,
  savedByLine,
  watchAppDevices,
  watchBehaviorDefaults,
  watchName,
} from "../watch-settings.js";
import {
  chooseStartFresh,
  firstSaveNote,
  newWatchStyles,
  opensReady,
  renderNewWatchBanner,
  renderSaveReason,
  saveBlockedText,
} from "../watch-menus/new-watch.js";
import { type RoomsDraft, anyRoomsDirty, dropAllRooms, forgetRoomsDraft, keptRoomsDraft, newRoomsDraft, saveRoomsDraft, takeRoomsRecord } from "./draft.js";
import { type RoomsEditorMode, navigateWatchRooms, registerWatchRoomsDrafts } from "./hook.js";
import {
  type AreaEntry,
  type BehaviorDocument,
  type FloorEntry,
  type RoomsKind,
  type SensorHistoryEntry,
  HOME_ROOMS_NO_RECORD_TITLE,
  HOME_ROOMS_UNREADABLE_TEXT,
  HOME_ROOMS_UPDATE_TEXT,
  ROOMS_NO_RECORD_TITLE,
  ROOMS_UNREADABLE_TEXT,
  ROOM_HISTORY_HOURS,
  roomsWaitText,
  areasFromHass,
  areasFromReply,
  floorsFromReply,
  historyFromReply,
  homeRoomWrites,
  homeRoomsReadMeansUnsupported,
  homeRoomsStart,
  mergeRoomList,
  readRooms,
  roomDirtyKeys,
  roomPageChoices,
  roomsBudget,
  roomsDocumentOf,
  roomsKindFor,
  roomsSaveNote,
} from "./model.js";
import { type RoomsViewHost, renderRoomsBody, roomsViewStyles } from "./view.js";
import { normalizedRoomKey } from "./rules.js";

/** An owner's Android platform, or undefined for an Apple device or none. */
function androidPlatformOf(owner: Parameters<typeof platformOf>[0]): DevicePlatform | undefined {
  return owner !== undefined && owner !== null && ownerIsAndroid(owner) ? platformOf(owner) : undefined;
}

registerWatchRoomsDrafts({ dirty: anyRoomsDirty, drop: dropAllRooms });

if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", (e: BeforeUnloadEvent) => {
    if (!anyRoomsDirty()) return;
    e.preventDefault();
    e.returnValue = "";
  });
}

/** How often the view asks whether a device has collected a save. */
const DELIVERY_POLL_MS = 15_000;
const NOUN = "watch settings" as const;
/** The noun on a home that is not the main house. */
const HOME_NOUN = "rooms" as const;

/** The kept draft of a watch's `rooms` record, apart from its `behavior` one
 * should the watch's main house move while the editor is open. */
function homeDraftKey(watchId: string): string {
  return `${watchId}\u0000rooms`;
}

const IS_MAC = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const MOD = IS_MAC ? "⌘" : "Ctrl+";
/** At or below this content width the columns stack. */
const RM_STACK_WIDTH = 820;

type Note = WatchPagesNote;
type HistoryState = "loading" | "ready" | "error" | "unsupported";

interface RestoreAsk {
  entry: WatchConfigHistoryEntry;
  baseRevision: number;
}

interface HassConnectionEvents {
  addEventListener?(type: "ready", listener: () => void): void;
  removeEventListener?(type: "ready", listener: () => void): void;
}

function errText(err: unknown): string {
  return watchCommandError(err).message;
}

function errCode(err: unknown): string | undefined {
  return watchCommandError(err).code;
}

function flatError(err: unknown): Error {
  const { code, message } = watchCommandError(err);
  return Object.assign(new Error(message), code === undefined ? {} : { code });
}

function kb(bytes: number): string {
  return bytes < 1000 ? `${bytes} bytes` : `${Number((bytes / 1000).toFixed(1))} KB`;
}

function ago(iso: string | null | undefined): string {
  const at = iso ? Date.parse(iso) : NaN;
  return Number.isNaN(at) ? "" : agoWords(Math.max(0, (Date.now() - at) / 1000));
}

function isTextField(node: EventTarget | undefined): boolean {
  if (!(node instanceof HTMLElement)) return false;
  return watchKeysTypeText(node.tagName, node instanceof HTMLInputElement ? node.type : undefined, node.isContentEditable);
}

function nothingFocused(): boolean {
  let active: Element | null = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active === null || active === document.body || active === document.documentElement;
}

/** Rooms added by name here, per watch, until they have a page or a target. */
const addedRooms = new Map<string, string[]>();

export class WaRoomsEditor extends LitElement {
  @property({ attribute: false }) hass?: HassLike;
  @property({ attribute: false }) owners: readonly OwnerSummary[] = [];
  @property({ attribute: false }) ownerId?: string;
  @property({ type: Boolean, reflect: true }) narrow = false;
  @property({ attribute: false }) haMenu = false;
  @property({ attribute: false }) onHaMenu?: () => void;
  /** Back to the complication editor. Without it, the address less `/rooms`. */
  @property({ attribute: false }) onBack?: () => void;
  /** The panel's own buttons for the bar's right end: Watch settings. */
  @property({ attribute: false }) barActions: TemplateResult | typeof nothing = nothing;
  /** The panel's Watch app row owns the watch: it picks the watch (this
   * element follows `ownerId` wherever it goes) and holds the ways to the
   * other screens, so the bar leaves out its own watch picker and the way
   * back to complications. Off, the bar is as it always was. */
  @property({ attribute: false }) shellOwnsWatch = false;
  /** The home keeps phone pages (`phone-pages.ts`): an iPhone is a device
   * this element opens too, on its own `rooms` record (`roomsKindFor`). */
  @property({ attribute: false }) phones = false;
  /** Rooms (pages per room) or Point control: one record, two tabs. */
  @property({ attribute: false }) mode: RoomsEditorMode = "rooms";
  /** The box in the panel's Watch app header the bar is drawn in
   * (`head-bar.ts`). Without one the bar is drawn on top, as it always was. */
  @property({ attribute: false }) barHost: HTMLElement | undefined = undefined;
  /** The panel's symbols, for the picture of the page a room opens. */
  @property({ attribute: false }) icons?: IconProvider;
  @property({ attribute: false }) iconsTick = 0;
  private iconMemo?: { provider: IconProvider; tick: number; icons: IconProvider };
  private readonly headBar = new HeadBar(this);

  @state() private watchId?: string;
  @state() private record?: WatchConfigRecord;
  @state() private pagesRecord?: WatchConfigRecord;
  /** An iPhone's double-tap on the page title, from its `behavior` record:
   * whether it jumps to a room. Undefined until read, and on a watch. */
  @state() private titleJump?: boolean;
  @state() private loading = false;
  @state() private loadError?: string;
  @state() private history: WatchConfigHistoryEntry[] = [];
  @state() private historyState: HistoryState = "loading";
  @state() private note?: Note;
  @state() private restoreAsk?: RestoreAsk;
  @state() private restoring = false;
  @state() private historyOpen = false;
  @state() private rawOpen = false;
  @state() private rawCopied = false;
  @state() private ownList?: readonly OwnerSummary[];
  @state() private topMenuOpen = false;
  @state() private watchMenuOpen = false;
  @state() private hostWidth = 0;
  @state() private areas: AreaEntry[] = [];
  @state() private areasRead = false;
  @state() private floors: FloorEntry[] = [];
  @state() private sensorHistory: SensorHistoryEntry[] = [];
  @state() private sensorHistoryFor?: string;
  /** This integration does not keep the `rooms` kind. */
  @state() private unsupported = false;
  /** The kind the shown record was read as. */
  private shownKind?: RoomsKind;
  private readonly shownFootDialogs = new WeakSet<HTMLDialogElement>();
  private ownListAsked = false;
  private areasAsked?: HassLike["connection"];
  private sizeObserver?: ResizeObserver;
  private readonly savedTicker = new SavedAgoTicker(this);
  private readonly uiState = new Map<string, unknown>();
  private reloadPending = false;
  private shownDialog?: HTMLDialogElement;
  private loadSeq = 0;
  private historySeq = 0;
  private sensorSeq = 0;
  private subscribeSeq = 0;
  private unsubscribe?: () => Promise<void>;
  private pollTimer?: number;
  private readyConnection?: HassConnectionEvents;

  private get watches(): OwnerSummary[] {
    return watchAppDevices(this.owners.length > 0 ? this.owners : (this.ownList ?? []), this.phones);
  }

  /** The shown device, for the lines that name it. */
  private get device(): SettingDevice {
    return isPhoneId(this.watches, this.watchId) ? "iphone" : "watch";
  }

  /** The record the shown watch's rooms live in on this home: `behavior` on
   * its main house, `rooms` on any other (`roomsKindFor`). */
  private get kind(): RoomsKind {
    return this.kindOf(this.watchId);
  }

  private kindOf(watchId: string | undefined, watches: readonly OwnerSummary[] = this.watches): RoomsKind {
    return roomsKindFor(watchId === undefined ? undefined : watches.find((w) => w.owner_watch_id === watchId));
  }

  /** Where the shown watch's draft is kept: its id on the main house, as it
   * always was. */
  private get draftKey(): string | undefined {
    const watchId = this.watchId;
    if (watchId === undefined) return undefined;
    return this.kind === "rooms" ? homeDraftKey(watchId) : watchId;
  }

  /** The shown watch's draft, made from the record when none is kept (the
   * panel's leave guard may have dropped it). While Home Assistant holds no
   * record of the kind it is the new watch's ready draft (`newWatchBase`) at
   * revision 0, once the screen opens ready; none while it waits for the
   * iPhone. */
  private get draft(): RoomsDraft | undefined {
    const record = this.record;
    const key = this.draftKey;
    if (key === undefined || record === undefined) return undefined;
    if (record.revision <= 0) {
      if ((this.kind === "rooms" && this.unsupported) || !this.opensReady()) return undefined;
      return keptRoomsDraft(key) ?? newRoomsDraft(key, this.newWatchBase());
    }
    const document = roomsDocumentOf(record);
    if (document === undefined) return undefined;
    return keptRoomsDraft(key) ?? takeRoomsRecord(key, document, record.revision).draft;
  }

  /** Home Assistant holds no record of the rooms' kind for the watch: the
   * ready screen's banner, and Save's reason while there is nothing to save. */
  private get newWatch(): boolean {
    const record = this.record;
    return record !== undefined && record.revision <= 0 && !(this.kind === "rooms" && this.unsupported);
  }

  /** What a new watch's rooms open on, what a Start used to save: Watch
   * settings' defaults on the main house (`watchBehaviorDefaults`), no
   * rooms on any other home (`homeRoomsStart`). A new object each call. */
  private newWatchBase(): BehaviorDocument {
    return this.kind === "rooms" ? homeRoomsStart() : watchBehaviorDefaults();
  }

  /** With no record of the rooms' kind, whether the screen opens ready
   * (`new-watch.ts`) rather than wait for the iPhone. The main house's
   * choice is kept under `behavior`, the record its rooms ride in. */
  private opensReady(watches: readonly OwnerSummary[] = this.watches): boolean {
    const watchId = this.watchId;
    const state = noRecordStart(watches.find((w) => w.owner_watch_id === watchId));
    return opensReady(state, this.kindOf(watchId, watches), watchId);
  }

  /** "Start fresh instead", asked first: while an iPhone may still move the
   * setup here, open the same ready screen a watch without one opens on.
   * Nothing is written until Save. */
  private startFresh(): void {
    const watchId = this.watchId;
    if (watchId === undefined) return;
    const shown = this.watches.find((w) => w.owner_watch_id === watchId);
    if (!offersStartFresh(shown) || !mayStart(noRecordStart(shown))) return;
    chooseStartFresh(this.kind, watchId);
    this.note = undefined;
    this.requestUpdate();
  }

  private get saving(): boolean {
    return this.draft?.saving ?? false;
  }

  private get dirty(): boolean {
    return this.draft?.dirty ?? false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // The bar goes back into the header on the next draw.
    if (this.barHost !== undefined) this.requestUpdate();
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("pointerdown", this.onWindowPointerDown, true);
    this.watchSize();
    this.listenForReconnect();
    if (this.watchId !== undefined) this.openWatch(this.watchId, true);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.headBar.clear();
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("pointerdown", this.onWindowPointerDown, true);
    this.sizeObserver?.disconnect();
    this.stopListeningForReconnect();
    this.reloadPending = false;
    this.endSubscription();
    this.stopPolling();
    this.loadSeq++;
    this.historySeq++;
    this.sensorSeq++;
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (this.hass) {
      if (changed.has("hass")) this.listenForReconnect();
      if (this.owners.length === 0 && !this.ownListAsked) {
        this.ownListAsked = true;
        fetchOwners(this.hass).then(
          (reply) => { this.ownList = reply.owners; },
          () => { this.ownList = []; },
        );
      }
      const id = followWatch(this.watches, this.watchId, this.ownerId, this.shellOwnsWatch || changed.has("ownerId"));
      if (id !== undefined) this.openWatch(id);
      // The shown watch's main house moved: read its rooms from the other kind.
      else if (this.watchId !== undefined && this.shownKind !== undefined && this.kind !== this.shownKind) this.openWatch(this.watchId);
      if (this.areasAsked !== this.hass.connection) void this.loadAreas();
      const sensor = this.currentSensor();
      if (sensor !== this.sensorHistoryFor) void this.loadSensorHistory(sensor);
    }
    const ask = this.restoreAsk;
    if (ask !== undefined && !this.restoring && this.historyState === "ready" && !this.history.some((e) => e.revision === ask.entry.revision)) {
      this.closeAsk();
    }
  }

  protected override updated(): void {
    this.headBar.draw(this.barHost, () => this.renderTopBar(this.draft, this.watches));
    const dialog = this.renderRoot.querySelector<HTMLDialogElement>("dialog.pe-ask") ?? undefined;
    if (dialog !== this.shownDialog) {
      this.shownDialog = dialog;
      if (dialog && !dialog.open) dialog.showModal();
    }
    openConfigDialogs(this.renderRoot, this.shownFootDialogs);
    this.savedTicker.show(this.headBar.query(this.renderRoot, ".cf-saved") !== null
      || this.renderRoot.querySelector(".cf-saved") !== null);
  }

  private watchSize(): void {
    if (typeof ResizeObserver === "undefined") return;
    this.sizeObserver ??= new ResizeObserver((entries) => {
      for (const entry of entries) {
        const width = entry.contentRect.width;
        if (Math.abs(width - this.hostWidth) >= 1) this.hostWidth = width;
      }
    });
    this.sizeObserver.observe(this);
  }

  private listenForReconnect(): void {
    const connection = this.hass?.connection as unknown as HassConnectionEvents | undefined;
    if (connection === this.readyConnection) return;
    this.stopListeningForReconnect();
    if (!this.isConnected || typeof connection?.addEventListener !== "function") return;
    connection.addEventListener("ready", this.onReconnect);
    this.readyConnection = connection;
  }

  private stopListeningForReconnect(): void {
    this.readyConnection?.removeEventListener?.("ready", this.onReconnect);
    this.readyConnection = undefined;
  }

  private onReconnect = (): void => {
    const watchId = this.watchId;
    if (!this.isConnected || watchId === undefined) return;
    void this.load(watchId, true);
  };

  // ── loading ────────────────────────────────────────────────────────────

  private openWatch(watchId: string, quiet = false): void {
    const kind = this.kindOf(watchId);
    if (watchId !== this.watchId || kind !== this.shownKind) {
      this.reloadPending = false;
      this.watchId = watchId;
      this.note = undefined;
      this.history = [];
      this.pagesRecord = undefined;
      this.titleJump = undefined;
      if (this.historyState !== "unsupported") this.historyState = "loading";
      this.closeAsk();
      this.uiState.clear();
      this.unsupported = false;
      quiet = false;
    }
    this.shownKind = kind;
    this.startSubscription(watchId);
    void this.load(watchId, quiet);
    void this.loadPages(watchId);
    void this.loadTitleJump(watchId);
  }

  /** A phone's double-tap on the page title, read from its settings, so
   * Rooms knows whether anything opens its room pages with Switch
   * automatically off. */
  private async loadTitleJump(watchId: string): Promise<void> {
    const hass = this.hass;
    if (!hass || this.watches.find((w) => w.owner_watch_id === watchId)?.device_kind !== "iphone") return;
    try {
      const record = await fetchWatchConfig(hass, watchId, "behavior");
      if (watchId !== this.watchId) return;
      const doc = record.document as Record<string, unknown> | null | undefined;
      this.titleJump = doc?.topSectionDoubleTapAction === "Room Jump";
    } catch {
      // Unread, Rooms says what turns the double-tap on and folds nothing for it.
    }
  }

  private async load(watchId: string, quiet = false): Promise<void> {
    const hass = this.hass;
    if (!hass) return;
    if (quiet && this.saving) {
      this.reloadPending = true;
      return;
    }
    const seq = ++this.loadSeq;
    this.stopPolling();
    if (!quiet) {
      this.record = undefined;
      this.loading = true;
      this.loadError = undefined;
    }
    const kind = this.kind;
    try {
      const record = await fetchWatchConfig(hass, watchId, kind);
      if (seq !== this.loadSeq) return;
      if (quiet && this.saving) {
        this.reloadPending = true;
        return;
      }
      this.unsupported = false;
      this.show(record);
      this.loadError = undefined;
    } catch (err) {
      if (seq !== this.loadSeq) return;
      if (kind === "rooms" && homeRoomsReadMeansUnsupported(err)) {
        this.unsupported = true;
        this.loadError = undefined;
      } else if (!quiet) this.loadError = errText(err);
    }
    this.loading = false;
    if (this.unsupported) return;
    this.pollIfWaiting();
    void this.loadHistory(watchId);
  }

  private show(record: WatchConfigRecord): void {
    const key = this.draftKey;
    this.record = record;
    // No record of the kind here: a kept draft from an earlier record moves
    // onto the new watch's base at revision 0, its edits kept, so its first
    // save makes the record (`newRoomsDraft`).
    if (key !== undefined && record.revision <= 0) newRoomsDraft(key, this.newWatchBase());
    const document = roomsDocumentOf(record);
    if (key === undefined || document === undefined) return;
    const taken = takeRoomsRecord(key, document, record.revision);
    if (taken.mergedIntoEdits) {
      this.note = { kind: "warn", text: `${this.kind === "rooms" ? "This home's rooms" : "The watch's settings"} changed elsewhere. Your edits are kept on top.` };
    }
    this.requestUpdate();
  }

  private async loadPages(watchId: string): Promise<void> {
    const hass = this.hass;
    if (!hass) return;
    try {
      const record = await fetchWatchConfig(hass, watchId, "pages");
      if (watchId === this.watchId) this.pagesRecord = record;
    } catch {
      // Without pages the page pickers offer none; a stored page still shows.
    }
  }

  private async loadHistory(watchId: string): Promise<void> {
    const hass = this.hass;
    if (!hass || this.historyState === "unsupported") return;
    const seq = ++this.historySeq;
    try {
      const reply = await fetchWatchConfigHistory(hass, watchId, this.kind);
      if (seq !== this.historySeq || watchId !== this.watchId) return;
      this.history = Array.isArray(reply?.entries) ? reply.entries : [];
      this.historyState = "ready";
    } catch (err) {
      if (seq !== this.historySeq || watchId !== this.watchId) return;
      this.historyState = errCode(err) === "unknown_command" ? "unsupported" : "error";
    }
  }

  /** Home Assistant's areas (names, aliases and floors) and its floors,
   * once per connection. The rooms are grouped by floor; without floors
   * they stand in one list. */
  private async loadAreas(): Promise<void> {
    const hass = this.hass;
    if (!hass) return;
    this.areasAsked = hass.connection;
    const [areas, floors] = await Promise.allSettled([
      hass.connection.sendMessagePromise<unknown>({ type: "config/area_registry/list" }),
      hass.connection.sendMessagePromise<unknown>({ type: "config/floor_registry/list" }),
    ]);
    // Without a registry, what the frontend already has on `hass`.
    this.areas = areas.status === "fulfilled" ? areasFromReply(areas.value) : areasFromHass(hass.areas);
    const read = floors.status === "fulfilled" ? floorsFromReply(floors.value) : [];
    this.floors = read.length > 0 ? read : floorsFromReply(hass.floors);
    this.areasRead = true;
  }

  /** The room sensor's states of the last 24 hours, read again when the
   * sensor changes. */
  private async loadSensorHistory(sensor: string): Promise<void> {
    const hass = this.hass;
    this.sensorHistoryFor = sensor;
    const seq = ++this.sensorSeq;
    this.sensorHistory = [];
    if (!hass || sensor === "") return;
    try {
      const reply = await hass.connection.sendMessagePromise<unknown>({
        type: "history/history_during_period",
        start_time: new Date(Date.now() - ROOM_HISTORY_HOURS * 3600_000).toISOString(),
        entity_ids: [sensor],
        minimal_response: true,
        no_attributes: true,
        significant_changes_only: false,
      });
      if (seq !== this.sensorSeq) return;
      this.sensorHistory = historyFromReply(reply, sensor);
    } catch {
      // The rooms the sensor reported are a help, not a need.
    }
  }

  /** Hear every save of this watch's config: a new revision of the rooms'
   * kind (`behavior`, or `rooms` on a home that is not the main house) is
   * read and laid under the edits, a new `pages` one read for the names. */
  private startSubscription(watchId: string): void {
    const hass = this.hass;
    this.endSubscription();
    if (!hass) return;
    const seq = ++this.subscribeSeq;
    subscribeWatchConfig(hass, watchId, (event) => {
      if (seq !== this.subscribeSeq) return;
      if (event.kind === this.kind && event.revision !== (this.record?.revision ?? 0)) void this.load(watchId, true);
      if (event.kind === "pages" && event.revision !== (this.pagesRecord?.revision ?? 0)) void this.loadPages(watchId);
    }).then(
      (unsubscribe) => {
        if (seq === this.subscribeSeq) this.unsubscribe = unsubscribe;
        else void unsubscribe().catch(() => undefined);
      },
      () => undefined,
    );
  }

  private endSubscription(): void {
    this.subscribeSeq++;
    const unsubscribe = this.unsubscribe;
    this.unsubscribe = undefined;
    void unsubscribe?.().catch(() => undefined);
  }

  private pollIfWaiting(): void {
    this.stopPolling();
    if (!this.isConnected || deliveryState(this.record) !== "waiting") return;
    this.pollTimer = window.setTimeout(() => void this.poll(), DELIVERY_POLL_MS);
  }

  private async poll(): Promise<void> {
    this.pollTimer = undefined;
    const hass = this.hass;
    const watchId = this.watchId;
    const shown = this.record;
    if (!hass || watchId === undefined || shown === undefined) return;
    if (this.saving) {
      this.pollIfWaiting();
      return;
    }
    try {
      const fresh = await fetchWatchConfig(hass, watchId, this.kind);
      if (watchId !== this.watchId || this.record !== shown) return;
      if (fresh.revision === shown.revision) {
        this.record = {
          ...shown,
          delivered_revision: fresh.delivered_revision,
          delivered_at: fresh.delivered_at,
          rejected_revision: fresh.rejected_revision,
          rejected_at: fresh.rejected_at,
          rejected_reason: fresh.rejected_reason,
        };
      } else if (this.saving) {
        this.reloadPending = true;
      } else {
        this.show(fresh);
        void this.loadHistory(watchId);
      }
    } catch {
      // A missed check is not news.
    }
    this.pollIfWaiting();
  }

  private stopPolling(): void {
    if (this.pollTimer !== undefined) window.clearTimeout(this.pollTimer);
    this.pollTimer = undefined;
  }

  // ── editing ────────────────────────────────────────────────────────────

  /** The sensor as the editor shows it now, edits and all. */
  private currentSensor(): string {
    const draft = this.draft;
    return draft === undefined ? "" : readRooms(draft.effective).sensor;
  }

  private memoIcons(): IconProvider {
    const provider = this.icons ?? NO_ICONS;
    const memo = this.iconMemo;
    if (memo !== undefined && memo.provider === provider && memo.tick === this.iconsTick) return memo.icons;
    const icons = memoIconNames(provider);
    this.iconMemo = { provider, tick: this.iconsTick, icons };
    return icons;
  }

  /** The shown watch's screen in points: the size it reported, else the
   * 46 mm reference. */
  private screen(): { width: number; height: number } {
    const owner = this.watches.find((w) => w.owner_watch_id === this.watchId);
    return (caseForScreenSize(owner?.screen_size) ?? REFERENCE_CASE).screen;
  }

  /** Where an iPhone's pages screen sits, in the look it draws with no
   * settings read, as the Pages editor's thumbnails do. */
  private phoneLayout(watchId: string) {
    const owner = this.watches.find((w) => w.owner_watch_id === watchId);
    return phonePagesLayout(phoneModelForScreenSize(owner?.screen_size, owner?.platform), { look: phonePageLookOf(undefined) });
  }

  private viewHost(): RoomsViewHost | undefined {
    const draft = this.draft;
    const hass = this.hass;
    const watchId = this.watchId;
    if (draft === undefined || hass === undefined || watchId === undefined) return undefined;
    const document = draft.effective;
    const view = readRooms(document);
    const added = addedRooms.get(watchId) ?? [];
    const home = this.kind === "rooms";
    const rooms = mergeRoomList({
      areas: this.areas,
      mappingKeys: Object.keys(view.mappings),
      zoneKeys: view.zones.ok ? view.zones.rooms.map(([key]) => key) : [],
      history: this.sensorHistory,
      added,
    });
    return {
      hass,
      document,
      view,
      dirty: new Set(roomDirtyKeys(draft.document, draft.pending)),
      pages: roomPageChoices(asWatchPagesDocument(this.pagesRecord?.document)),
      rooms,
      floors: this.floors,
      roomsState: this.areasRead ? "ready" : "loading",
      busy: draft.saving,
      uiState: this.uiState,
      mode: this.mode,
      write: (writes, coalesce) => {
        if (this.draft !== draft) return;
        // A home that is not the main house never writes the main house's keys.
        draft.apply(home ? homeRoomWrites(writes) : writes, coalesce);
        this.requestUpdate();
      },
      endCoalesce: () => draft.endCoalesce(),
      addRoom: (name) => {
        const list = addedRooms.get(watchId) ?? [];
        if (!list.includes(name)) addedRooms.set(watchId, [...list, name]);
        this.requestUpdate();
      },
      added,
      forgetRoom: (key) => {
        const list = addedRooms.get(watchId) ?? [];
        addedRooms.set(watchId, list.filter((name) => normalizedRoomKey(name) !== key));
      },
      pagesDocument: asWatchPagesDocument(this.pagesRecord?.document),
      screen: this.screen(),
      appVersion: gateVersion(this.watches.find((w) => w.owner_watch_id === watchId)),
      icons: this.memoIcons(),
      narrow: this.stacked,
      requestUpdate: () => this.requestUpdate(),
      ...(home ? { home: true } : {}),
      ...(this.watches.find((w) => w.owner_watch_id === watchId)?.device_kind === "iphone" ? {
        phone: true,
        phoneLayout: this.phoneLayout(watchId),
        ...(this.titleJump === undefined ? {} : { titleJump: this.titleJump }),
        openSettings: () => {
          askSettingsSearch("double-tap");
          navigatePanel(undefined, deviceScreenPath("iphone", WATCH_SETTINGS_SCREEN, watchId));
        },
      } : {}),
      ...(androidPlatformOf(this.watches.find((w) => w.owner_watch_id === watchId)) === "android" ? { android: true } : {}),
      ...(androidPlatformOf(this.watches.find((w) => w.owner_watch_id === watchId)) === "wearos" ? { wear: true } : {}),
    };
  }

  private undo(): void {
    if (this.draft?.undo()) this.requestUpdate();
  }

  private redo(): void {
    if (this.draft?.redo()) this.requestUpdate();
  }

  private discard(): void {
    if (this.saving) return;
    if (this.draft?.discard()) {
      this.note = { kind: "ok", text: "Edits discarded. Undo brings them back." };
      this.requestUpdate();
    }
  }

  private async save(): Promise<void> {
    const hass = this.hass;
    const watchId = this.watchId;
    const draft = this.draft;
    const record = this.record;
    if (!hass || watchId === undefined || !draft || !record || draft.saving || !draft.dirty) return;
    this.note = undefined;
    draft.endCoalesce();
    const kind = this.kind;
    // A first save over revision 0 that Home Assistant refuses as
    // `no_record` means the watch is not paired (`firstSaveNote`).
    const first = draft.revision <= 0;
    // On the main house the rooms ride in the settings record, so its first
    // Save replaces the watch's settings and asks first.
    if (first && !mayFirstSave(this.watches.find((w) => w.owner_watch_id === watchId), [kind])) return;
    const running = saveRoomsDraft(draft, {
      save: (base, document) => saveWatchConfig(hass, watchId, kind, base, document).catch((err: unknown) => {
        throw flatError(err);
      }),
      fetch: () => fetchWatchConfig(hass, watchId, kind).catch((err: unknown) => {
        throw flatError(err);
      }),
    });
    this.requestUpdate();
    const result = await running;
    if (watchId !== this.watchId) return;
    if (result.ok) {
      const base = result.fresh ?? record;
      this.record = result.alreadySaved
        ? base
        : { ...base, revision: result.revision, updated_at: new Date().toISOString(), updated_by: "panel", document: result.document };
    } else if (result.fresh !== undefined) {
      this.record = result.fresh;
    }
    this.note = firstSaveNote(first, result.ok ? undefined : result.code, roomsSaveNote(result, kind));
    if (this.reloadPending) {
      this.reloadPending = false;
      void this.load(watchId, true);
    } else {
      this.pollIfWaiting();
      void this.loadHistory(watchId);
    }
    this.requestUpdate();
  }

  // ── restore ────────────────────────────────────────────────────────────

  private closeAsk(): void {
    this.renderRoot?.querySelector<HTMLDialogElement>("dialog.pe-ask")?.close();
    this.restoreAsk = undefined;
  }

  private askRestore(entry: WatchConfigHistoryEntry): void {
    const record = this.record;
    if (this.watchId === undefined || record === undefined || this.dirty) return;
    this.restoreAsk = { entry, baseRevision: record.revision };
  }

  private async restore(): Promise<void> {
    const hass = this.hass;
    const watchId = this.watchId;
    const ask = this.restoreAsk;
    if (!hass || watchId === undefined || ask === undefined || this.restoring) return;
    this.restoring = true;
    const home = this.kind === "rooms";
    const key = this.draftKey ?? watchId;
    let note: Note;
    try {
      await restoreWatchConfig(hass, watchId, this.kind, ask.entry.revision, ask.baseRevision);
      note = { kind: "ok", text: restoredText(ask.entry.updated_at) };
      if (!(keptRoomsDraft(key)?.dirty ?? false)) forgetRoomsDraft(key);
    } catch (err) {
      const code = errCode(err);
      if (code === "conflict") note = { kind: "warn", text: `Not restored. ${home ? "This home's rooms" : "The watch's settings"} changed somewhere else, so the newest copy is shown.` };
      else if (code === "no_record") note = { kind: "warn", text: home ? "Not restored. Home Assistant no longer holds rooms for this home." : "Not restored. Home Assistant no longer holds settings for this watch." };
      else if (code === "not_found") note = { kind: "warn", text: "Not restored. That save is no longer kept." };
      else if (code === "unknown_command") {
        this.historyState = "unsupported";
        note = { kind: "warn", text: "This version of the integration cannot restore an earlier save. Update it to restore one." };
      } else note = { kind: "err", text: `Could not restore: ${friendlyError(err)}` };
    } finally {
      this.restoring = false;
      if (this.restoreAsk === ask) this.closeAsk();
    }
    if (watchId !== this.watchId) return;
    this.note = note;
    void this.load(watchId, true);
  }

  // ── keys ───────────────────────────────────────────────────────────────

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.defaultPrevented) return;
    const path = e.composedPath();
    if (!path.includes(this) && !this.headBar.holds(path) && !nothingFocused()) return;
    if (this.renderRoot.querySelector("dialog[open]")) return;
    const mod = e.metaKey || e.ctrlKey;
    const key = e.key.toLowerCase();
    if (mod && !e.altKey && key === "s") {
      e.preventDefault();
      void this.save();
      return;
    }
    if (e.key === "Escape" && (this.topMenuOpen || this.watchMenuOpen)) {
      e.preventDefault();
      this.topMenuOpen = false;
      this.watchMenuOpen = false;
      return;
    }
    if (isTextField(path[0])) return;
    if (mod && !e.altKey && key === "z") {
      e.preventDefault();
      if (e.shiftKey) this.redo();
      else this.undo();
      return;
    }
    if (e.ctrlKey && !e.metaKey && !e.altKey && key === "y") {
      e.preventDefault();
      this.redo();
    }
  };

  private onWindowPointerDown = (e: PointerEvent): void => {
    if (!this.topMenuOpen && !this.watchMenuOpen) return;
    const path = e.composedPath();
    const within = (name: string) => path.some((n) => n instanceof HTMLElement && n.classList.contains(name));
    if (this.topMenuOpen && !within("pe-top-menu")) this.topMenuOpen = false;
    if (this.watchMenuOpen && !within("rm-watch-picker")) this.watchMenuOpen = false;
  };

  // ── drawing ────────────────────────────────────────────────────────────

  override render(): TemplateResult {
    const watches = this.watches;
    const draft = this.draft;
    return html`
      <div class="pe-top">
        ${this.barHost === undefined ? this.renderTopBar(draft, watches) : nothing}
        ${this.note ? html`<div class="pe-note ${this.note.kind}" role="status"><span>${this.note.text}</span>
          <button class="pe-link" @click=${() => { this.note = undefined; }}>Dismiss</button></div>` : nothing}
      </div>
      ${this.renderBody(watches)}
      ${this.restoreAsk ? this.renderRestoreAsk(this.restoreAsk) : nothing}
    `;
  }

  private get stacked(): boolean {
    return this.narrow || (this.hostWidth > 0 && this.hostWidth <= RM_STACK_WIDTH);
  }

  private renderTopBar(draft: RoomsDraft | undefined, watches: readonly OwnerSummary[]): TemplateResult {
    const editing = draft !== undefined;
    const dirty = editing && this.dirty;
    return html`<div class="wa-bar ${this.barHost !== undefined ? "in-head" : this.stacked ? "stacked" : ""}" role="toolbar" aria-label="Watch rooms">
      ${this.haMenu ? html`<button class="icon tb-icon tb-menu" title="Home Assistant menu" aria-label="Home Assistant menu"
        @click=${() => this.onHaMenu?.()}>${uiIcon("menu")}</button>` : nothing}
      ${this.shellOwnsWatch ? nothing : html`<button class="tb-btn tb-back" title="Back to complications"
        @click=${() => (this.onBack ? this.onBack() : navigateWatchRooms(undefined, false))}>${uiIcon("left")}<span>Complications</span></button>`}
      ${this.barHost === undefined ? html`<span class="rm-title">Rooms</span>` : nothing}
      <span class="spacer"></span>
      ${this.shellOwnsWatch ? nothing : this.renderWatchPicker(watches)}
      ${this.barHost !== undefined && editing ? renderHeadStatus({ newWatch: this.newWatch, dirty, saved: renderConfigSaved(this.record, undefined, this.device), device: this.device, newWords: noRecordWords(this.watches.find((w) => w.owner_watch_id === this.watchId), this.kind) }) : nothing}
      ${this.renderSyncPill(draft)}
      ${editing ? html`
        <button class="tb-btn icon rm-undo" ?disabled=${!draft.canUndo || this.saving} title=${`Undo (${MOD}Z)`} aria-label="Undo"
          @click=${() => this.undo()}>${uiIcon("undo")}</button>
        <button class="tb-btn icon rm-undo" ?disabled=${!draft.canRedo || this.saving} title=${IS_MAC ? "Redo (⇧⌘Z)" : "Redo (Ctrl+Y)"} aria-label="Redo"
          @click=${() => this.redo()}>${uiIcon("redo")}</button>` : nothing}
      ${this.renderTopMenu(draft)}
      ${editing ? html`<button class="primary save ${dirty ? "dirty" : ""}" ?disabled=${!dirty || this.saving}
          title=${dirty ? `Save (${MOD}S). A save reaches the ${deviceNoun(this.device)} the next time it checks.` : `Nothing to save (${MOD}S)`}
          @click=${() => void this.save()}>${this.saving ? "Saving…" : "Save"}</button>
        ${this.barHost !== undefined ? nothing : html`<span class="tb-saved" title=${dirty ? "Unsaved changes" : ""}>${renderConfigSaved(this.record, undefined, this.device)}</span>
        ${renderSaveReason(saveBlockedText({ newWatch: this.newWatch, dirty, saving: this.saving }))}`}` : nothing}
      ${this.barActions}
    </div>`;
  }

  private get noun(): typeof NOUN | typeof HOME_NOUN {
    return this.kind === "rooms" ? HOME_NOUN : NOUN;
  }

  private renderSyncPill(draft: RoomsDraft | undefined): TemplateResult | typeof nothing {
    const record = this.record;
    if (record === undefined || record.revision <= 0 || draft === undefined) return nothing;
    const budget = roomsBudget(draft.effective, this.kind);
    const status = configFootStatus({ record, size: budget.size, limit: budget.limit, noun: this.noun, historyState: this.historyState, device: this.device });
    return renderConfigSyncPill(status, draft.dirty, this.barHost !== undefined);
  }

  private renderTopMenu(draft: RoomsDraft | undefined): TemplateResult | typeof nothing {
    if (draft === undefined) return nothing;
    const open = this.topMenuOpen;
    const run = (fn: () => void) => () => { this.topMenuOpen = false; fn(); };
    return html`<span class="side-menu pe-top-menu">
      <button class="tb-btn tb-more" aria-haspopup="menu" aria-expanded=${open ? "true" : "false"} aria-label="More actions" title="More"
        @click=${() => { this.topMenuOpen = !open; }}>···</button>
      ${open ? html`<div class="pop-menu side-pop" role="menu" aria-label="More actions">
        <button class="row" role="menuitem" ?disabled=${!this.dirty || this.saving}
          title=${this.newWatch ? "Go back to how the screen opened. Undo brings the edits back." : "Go back to the copy Home Assistant holds. Undo brings the edits back."}
          @click=${run(() => this.discard())}>Discard edits</button>
        ${(this.record?.revision ?? 0) > 0
          ? renderViewJsonItem(run(() => { this.rawCopied = false; this.rawOpen = true; })) : nothing}
      </div>` : nothing}
    </span>`;
  }

  /** A watch's device color (`device-colors.ts`), for its glyph. */
  private colorOf(watchId: string): string | undefined {
    return deviceColor(deviceColors(this.owners.length > 0 ? this.owners : (this.ownList ?? [])), watchId);
  }

  private renderWatchPicker(watches: readonly OwnerSummary[]): TemplateResult | typeof nothing {
    if (watches.length < 2) return nothing;
    const current = watches.find((w) => w.owner_watch_id === this.watchId);
    const open = this.watchMenuOpen;
    const glyph = (id: string | undefined) => {
      const color = id === undefined ? undefined : this.colorOf(id);
      return html`<span class="pe-chip-glyph" style=${color ? `--pe-person: ${color}` : nothing} aria-hidden="true">${uiIcon("watch")}</span>`;
    };
    return html`<span class="picker rm-watch-picker">
      <button type="button" class="tb-browse rm-watch-btn" aria-haspopup="menu" aria-expanded=${open ? "true" : "false"}
        title="Choose the watch whose rooms are shown" @click=${() => { this.watchMenuOpen = !open; }}>
        ${glyph(current?.owner_watch_id)}<span class="tb-browse-l">${current ? watchName(current, watches) : "Choose a watch"}</span>
        <span class="rm-caret" aria-hidden="true">${uiIcon("chevron")}</span>
      </button>
      ${open ? html`<div class="pop-menu rm-watch-menu" role="menu" aria-label="Watches">
        ${watches.map((w) => {
          const on = w.owner_watch_id === this.watchId;
          return html`<button type="button" class="row rm-watch-row" role="menuitemradio" aria-checked=${on ? "true" : "false"}
            @click=${() => { this.watchMenuOpen = false; if (!on) this.openWatch(w.owner_watch_id); }}>
            ${glyph(w.owner_watch_id)}<span class="rm-watch-name">${watchName(w, watches)}</span>
            <span class="rm-watch-check" aria-hidden="true">${on ? uiIcon("check") : nothing}</span>
          </button>`;
        })}
      </div>` : nothing}
    </span>`;
  }

  private renderBody(watches: readonly OwnerSummary[]): TemplateResult {
    if (watches.length === 0) {
      const waiting = this.owners.length === 0 && this.ownList === undefined;
      return html`<div class="pe-empty">${waiting ? "Loading…" : "No watch has connected to this Home Assistant yet. Pair one on the Devices tab."}</div>`;
    }
    const home = this.kindOf(this.watchId, watches) === "rooms";
    if (home && this.unsupported) return html`<div class="pe-empty"><b>${HOME_ROOMS_UPDATE_TEXT}</b></div>`;
    if (this.loading) return html`<div class="pe-empty">Loading…</div>`;
    if (this.loadError !== undefined) {
      const id = this.watchId;
      return html`<div class="pe-empty">
        <span>Could not read this ${home ? "home's rooms" : "watch's settings"}: ${this.loadError}</span>
        ${id === undefined ? nothing : html`<button class="pe-btn" @click=${() => void this.load(id)}>Try again</button>`}
      </div>`;
    }
    const record = this.record;
    if (record === undefined) return html`<div class="pe-empty">Loading…</div>`;
    if (record.revision <= 0 && !this.opensReady(watches)) {
      // No record here and the screen does not open ready: the iPhone's move
      // may still bring the settings (on the main house) or this home's
      // rooms, so it waits, and "Start fresh instead" is a small link that
      // asks first.
      const shown = watches.find((w) => w.owner_watch_id === this.watchId);
      return html`<div class="pe-empty"><b>${this.device === "iphone" ? noRecordTitle("rooms", "iphone") : home ? HOME_ROOMS_NO_RECORD_TITLE : ROOMS_NO_RECORD_TITLE}</b>
        <span>${home ? waitForIphoneText(gateVersion(shown), phoneMovesOf(shown)) : roomsWaitText(gateVersion(shown), phoneMovesOf(shown))}</span>
        ${offersStartFresh(shown) ? html`<button class="link start-fresh" @click=${() => this.startFresh()}>${START_FRESH_BUTTON}</button>` : nothing}
        ${renderMoveWaitOut(this.hass, shown)}
      </div>`;
    }
    const draft = this.draft;
    const host = this.viewHost();
    if (draft === undefined || host === undefined) {
      return html`<div class="pe-empty"><b>${home ? HOME_ROOMS_UNREADABLE_TEXT : ROOMS_UNREADABLE_TEXT}</b></div>`;
    }
    // A new watch: the ready screen under the new watch line, with no stored
    // copy for the foot bar to tell of.
    if (record.revision <= 0) return html`${this.barHost === undefined ? renderNewWatchBanner(this.device) : nothing}${renderRoomsBody(host)}`;
    // History is the last row of the body's last list, not a bar of its own.
    return renderRoomsBody({ ...host, foot: this.renderFoot(record, draft) });
  }

  private renderFoot(record: WatchConfigRecord, draft: RoomsDraft): TemplateResult {
    const document = draft.effective;
    const budget = roomsBudget(document, this.kind);
    const noun = this.noun;
    const status = configFootStatus({ record, size: budget.size, limit: budget.limit, noun, historyState: this.historyState, device: this.device });
    const watchId = this.watchId;
    return html`${renderConfigFoot({
      status,
      historyState: this.historyState,
      historyOpen: this.historyOpen,
      onHistory: () => { this.historyOpen = true; },
    })}
    ${this.historyOpen ? renderConfigHistoryDialog({
      noun,
      device: this.device,
      record,
      entries: this.history,
      historyState: this.historyState,
      dirty: draft.dirty,
      restoring: this.restoring,
      onRetry: () => {
        if (watchId === undefined) return;
        this.historyState = "loading";
        void this.loadHistory(watchId);
      },
      onRestore: (entry) => { this.historyOpen = false; this.askRestore(entry); },
      onClosed: () => { this.historyOpen = false; },
    }) : nothing}
    ${this.rawOpen ? renderConfigRawDialog({
      noun,
      document,
      revision: record.revision,
      dirty: draft.dirty,
      copied: this.rawCopied,
      onCopy: (text) => { void copyConfigText(text).then((ok) => { this.rawCopied = ok; }); },
      onClosed: () => { this.rawOpen = false; },
    }) : nothing}`;
  }

  private renderRestoreAsk(ask: RestoreAsk): TemplateResult {
    const record = this.record;
    const when = ago(ask.entry.updated_at);
    return html`<dialog class="pe-ask" aria-labelledby="rm-ask-title"
      @cancel=${(e: Event) => { if (this.restoring) e.preventDefault(); }}
      @close=${() => { this.restoreAsk = undefined; }}>
      <h3 id="rm-ask-title" title=${`Revision ${ask.entry.revision}`}>${restoreQuestionTitle(ask.entry)}</h3>
      <p>${savedByLine(ask.entry.updated_by, this.device)}${when ? ` ${when}` : ""}, ${kb(ask.entry.size)}.</p>
      <p>${this.kind === "rooms" ? "This home's rooms come back as they were in that save." : "Every watch setting comes back as it was in that save, not only the rooms."} It is saved again as the newest save, and the copy shown now stays in the earlier saves.</p>
      <div class="pe-ask-foot">
        <button class="pe-btn" ?disabled=${this.restoring} @click=${() => this.closeAsk()}>Cancel</button>
        <button class="pe-btn pe-primary" ?disabled=${this.restoring} @click=${() => void this.restore()}>${this.restoring ? "Restoring…" : "Restore"}</button>
      </div>
    </dialog>`;
  }

  static override styles = [formStyles, chromeTokens, topBarStyles, leftCardStyles, canvasStyles, inspectorStyles, watchFrameStyles, phoneFrameStyles, watchPagePreviewStyles, newWatchStyles, css`
    :host {
      display: flex;
      flex-direction: column;
      flex: 1 1 auto;
      min-height: 0;
      overflow: auto;
      container-type: inline-size;
      --cf-pad: 16px;
      padding: var(--cf-pad);
      color: var(--wa-ink);
      background: var(--wa-bg);
      font-size: 14px;
    }
    * { box-sizing: border-box; }
    svg.ui-icon { width: 14px; height: 14px; display: block; flex: none; }
    h2, h3, h4, p { margin: 0; }
    .pe-top {
      flex: none; display: flex; flex-direction: column;
      position: sticky; top: calc(-1 * var(--cf-pad, 16px)); z-index: 7;
      margin: calc(-1 * var(--cf-pad, 16px)) calc(-1 * var(--cf-pad, 16px)) 0;
      padding: 0 0 10px;
      background: var(--wa-bg);
    }
    h3 { font-size: 13px; font-weight: 650; text-transform: uppercase; letter-spacing: .04em; color: var(--wa-muted); }
    code { font-family: monospace; font-size: 12px; overflow-wrap: anywhere; }
    .pe-muted { color: var(--wa-muted); font-size: 13px; }
    .pe-warn { color: var(--wa-amber); font-size: 13px; font-weight: 600; }
    .rm-title { font-size: 14px; font-weight: 600; letter-spacing: -.01em; padding: 0 4px; white-space: nowrap; }
    .wa-bar button.tb-btn:has(> svg.ui-icon) { display: inline-flex; align-items: center; gap: 6px; padding: 0 11px 0 9px; }
    .wa-bar button.tb-btn.icon { padding: 0 8px; }
    .wa-bar button.tb-btn svg.ui-icon { width: 14px; height: 14px; }
    .wa-bar button.tb-btn:disabled, .wa-bar button.primary.save:disabled { opacity: .45; cursor: default; }
    .wa-bar .tb-saved .cf-saved { margin: 0; font-size: inherit; color: inherit; }
    .wa-bar .pop-menu .row:disabled { opacity: .5; cursor: default; }
    .wa-bar .pop-menu .row:disabled:hover { background: transparent; }
    .pe-top > .pe-note { margin: 10px var(--cf-pad, 16px) 0; }
    .pe-note {
      display: flex; align-items: center; gap: 10px; margin-bottom: 12px; padding: 10px 12px;
      border-radius: var(--wa-r-md, 12px); border: 1px solid var(--wa-line); background: var(--wa-card); font-size: 13px;
    }
    .pe-note > span { flex: 1; min-width: 0; }
    .pe-note.ok { border-color: color-mix(in srgb, var(--wa-green) 40%, transparent); }
    .pe-note.warn { border-color: var(--wa-amber-line); background: var(--wa-amber-bg); }
    .pe-note.err { border-color: color-mix(in srgb, var(--wa-need) 45%, transparent); }
    .pe-link { border: 0; background: none; padding: 0; color: var(--wa-accent); font: inherit; font-size: 13px; cursor: pointer; }
    .pe-link:focus-visible { outline: none; box-shadow: var(--wa-ring); border-radius: 4px; }
    .pe-empty {
      display: flex; flex-direction: column; align-items: flex-start; gap: 8px; max-width: 560px;
      padding: 20px; border: 1px solid var(--wa-line); border-radius: var(--wa-r-lg, 16px); background: var(--wa-card);
    }
    .pe-chip-glyph { display: inline-flex; flex: none; color: var(--pe-person, var(--wa-muted)); }
    .pe-chip-glyph svg.ui-icon { width: 13px; height: 13px; }
    .picker > button.rm-watch-btn { max-width: 260px; }
    .rm-watch-btn .tb-browse-l { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .rm-watch-btn .rm-caret { display: inline-flex; flex: none; color: var(--wa-muted); }
    .picker > button.rm-watch-btn .rm-caret svg { width: 11px; height: 11px; }
    .pop-menu.rm-watch-menu { left: 0; right: auto; min-width: 220px; }
    .rm-watch-menu .row.rm-watch-row { display: flex; align-items: center; gap: 8px; }
    .rm-watch-row .rm-watch-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    .rm-watch-row[aria-checked="true"] { font-weight: 700; }
    .rm-watch-check { display: inline-flex; flex: none; width: 14px; color: var(--wa-accent); }
    .rm-watch-check svg.ui-icon { width: 14px; height: 14px; }
    .pe-history { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
    .pe-history > li { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-top: 1px solid var(--wa-line); }
    .pe-history > li:first-child { border-top: 0; }
    .pe-h-text { display: flex; flex-direction: column; gap: 2px; flex: 1; min-width: 0; }
    .pe-h-text > .pe-muted { font-size: 12px; }
    .pe-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      flex: none; min-height: 32px; padding: 0 12px; border: 1px solid var(--wa-line-strong); border-radius: 999px;
      background: var(--wa-card); color: var(--wa-ink); font: inherit; font-size: 13px; cursor: pointer;
    }
    .pe-btn:hover:not(:disabled) { background: var(--wa-panel); }
    .pe-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .pe-btn:disabled { opacity: .55; cursor: default; }
    .pe-btn.pe-primary { border-color: transparent; background: var(--wa-primary-bg); color: var(--wa-primary-ink); }
    .pe-btn.pe-primary:hover:not(:disabled) { background: var(--wa-primary-bg); filter: brightness(1.1); }
    dialog.pe-ask {
      width: min(460px, calc(100vw - 32px)); padding: 20px; border: 1px solid var(--wa-line); border-radius: var(--wa-r-lg, 16px);
      background: var(--wa-card); color: var(--wa-ink); box-shadow: var(--wa-shadow-pop);
    }
    dialog.pe-ask::backdrop { background: rgba(0, 0, 0, .45); }
    dialog.pe-ask > * + * { margin-top: 10px; }
    dialog.pe-ask h3 { font-size: 17px; text-transform: none; letter-spacing: 0; color: var(--wa-ink); overflow-wrap: anywhere; }
    dialog.pe-ask p { font-size: 14px; line-height: 1.4; }
    .pe-ask-foot { display: flex; justify-content: flex-end; gap: 8px; padding-top: 6px; }
    :host([narrow]) { --cf-pad: 12px; }
  `, roomsViewStyles, configFootStyles, headBarStyles];
}

if (!customElements.get("wa-rooms-editor")) {
  customElements.define("wa-rooms-editor", WaRoomsEditor);
}

declare global {
  interface HTMLElementTagNameMap {
    "wa-rooms-editor": WaRoomsEditor;
  }
}
