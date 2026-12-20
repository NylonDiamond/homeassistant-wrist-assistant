// `<wa-cameras-editor>`: how each camera's picture is cut in alerts, on
// iPhone and Apple Watch, as Home Assistant keeps it
// (`wrist_assistant/cameras/*`). The crop belongs to the camera, shared by
// every device and person, so the screen is handed no watch and follows none.
//
// The iPhone app's Camera Framing screen, moved here, in the page editor's
// look (the gaps board's screen 2): the cameras in groups under heads like
// the Menus tab's, the framed ones first with a Framed badge on the picture,
// then the rest with a picture, then the ones with no picture yet as one
// short row that opens to list them. An editor for one camera has the
// full still under a crop box, the stream a tap on the alert opens, whether
// the watch opens its live view zoomed to the crop, and a test alert. Left
// behind on the phone: its snapshot delivery probe (it tested the phone's own
// network) and its HD and SD preview switch (the panel draws Home
// Assistant's own full frame).
//
// The open camera and its edit live in `draft.ts`, so the panel's leave
// guards see them and a return finds them as they were. The crop rules are
// `model.ts`. Pictures are Home Assistant's own `entity_picture` for each
// camera, fetched once a visit through `PictureCache`; every crop on screen is
// drawn over that full frame in CSS, never cut by the server.
//
// The panel loads this module on its own, with one `import()`, when its route
// is `/cameras` (`hook.ts`). Nothing it imports may import `icons.ts`.

import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { chromeTokens, inspectorStyles, topBarStyles } from "../editor-chrome.js";
import { formStyles } from "../form-styles.js";
import { HeadBar, headBarStyles, renderHeadStatus } from "../head-bar.js";
import { SHARED_PATH, navigatePanel } from "../shell.js";
import { WATCH_HTTP_ACTIONS_PATH } from "../watch-http-actions/hook.js";
import { pageFrameStyles, renderSaveState } from "../watch-pages/page-frame.js";
import { type CameraFraming, type CameraViewport, type HassLike, fetchCameras, saveCameraFraming, sendCameraTest } from "../ha-api.js";
import { SECTION_COLOR } from "../kinds.js";
import { PictureCache } from "../picture-cache.js";
import { uiIcon } from "../ui-icons.js";
import { watchCommandError } from "../watch-pages/save-note.js";
import {
  type CameraDraft,
  cameraDraftDirty,
  discardCameraEdit,
  dropCameraDraft,
  editCameraDraft,
  openCameraDraft,
  rebaseCameraDraft,
  startCameraDraft,
} from "./draft.js";
import { type CameraTestDevice, registerWatchCamerasDrafts } from "./hook.js";
import { type UiIconName } from "../ui-icons.js";
import {
  CROP_CORNERS,
  type CameraEdit,
  type CropCorner,
  FULL_FRAME,
  autoStreamLabel,
  cameraEditOf,
  cameraSavePayload,
  cameraTestWords,
  cameraWithEdit,
  cropAspect,
  cropImagePlacement,
  effectiveOpenZoomed,
  fitAspect,
  isFullFrame,
  moveViewport,
  resizeViewport,
  shortCameraId,
} from "./model.js";
import { generalCopy } from "../device-platform.js";

registerWatchCamerasDrafts({ dirty: cameraDraftDirty, drop: dropCameraDraft });

if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", (e: BeforeUnloadEvent) => {
    if (!cameraDraftDirty()) return;
    e.preventDefault();
    e.returnValue = "";
  });
}

export function camerasLead(): string {
  return generalCopy(
    "How each camera's picture is cut in alerts, on iPhone and Apple Watch. Tiles on the watch have their own crop.",
    "How each camera's picture is cut in alerts, on the phone and the watch. Tiles on the watch have their own crop.",
  );
}
export const CAMERAS_EMPTY_TEXT = "No cameras in this Home Assistant.";
export const CAMERAS_UPDATE_TEXT = "Update the integration to frame cameras here.";

/** The cameras in the list's three groups: framed, the rest with a
 * picture, and those with no picture yet (framed or not), each in Home
 * Assistant's order. */
export function cameraGroups<T extends { viewport?: CameraViewport | null }>(cameras: readonly T[], hasPicture: (camera: T) => boolean): { framed: T[]; full: T[]; none: T[] } {
  const framed: T[] = [];
  const full: T[] = [];
  const none: T[] = [];
  for (const camera of cameras) {
    if (!hasPicture(camera)) none.push(camera);
    else if (isFullFrame(camera.viewport)) full.push(camera);
    else framed.push(camera);
  }
  return { framed, full, none };
}

/** "2 of 15 framed". */
export function framedCountText(cameras: readonly { viewport?: CameraViewport | null }[]): string {
  const framed = cameras.filter((c) => !isFullFrame(c.viewport)).length;
  return `${framed} of ${cameras.length} framed`;
}

/** The No picture row's names: the first few, then "and N more". */
export function noPictureNames(names: readonly string[], shown = NO_PICTURE_NAMES): string {
  if (names.length <= shown) return names.join(", ");
  return `${names.slice(0, shown).join(", ")}, and ${names.length - shown} more`;
}
/** What the test alert says, as the phone's test did. */
const TEST_MESSAGE = "Motion detected";

/** The proportions of a card's picture well, and the narrowest the alert
 * previews' picture slots get before a tall crop is letterboxed. */
const TILE_ASPECT = 16 / 9;
const WATCH_SLOT_MIN_ASPECT = 176 / 140;
const PHONE_SLOT_MIN_ASPECT = 272 / 300;

/** One arrow key press moves the crop this far; with Shift, five times. */
const NUDGE = 0.01;

/** What a save reaches, for the save state's tooltips. */
const CAMERA_SAVE_REACH = "The framing is the camera's, so a save reaches every device and person.";

/** How many names the No picture row lists before "and N more". */
const NO_PICTURE_NAMES = 8;

type Note = { kind: "ok" | "warn" | "err"; text: string; undo?: () => void };

interface HassConnectionEvents {
  addEventListener?(type: "ready", listener: () => void): void;
  removeEventListener?(type: "ready", listener: () => void): void;
}

function nothingFocused(): boolean {
  let active: Element | null = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active === null || active === document.body || active === document.documentElement;
}

function pct(n: number): string {
  return `${Math.round(n * 1000) / 1000}%`;
}

export class WaCamerasEditor extends LitElement {
  @property({ attribute: false }) hass?: HassLike;
  @property({ type: Boolean, reflect: true }) narrow = false;
  /** The box in the panel's Watch app header the bar is drawn in
   * (`head-bar.ts`). Without one the bar is drawn on top. */
  @property({ attribute: false }) barHost: HTMLElement | undefined = undefined;
  /** The signed in person's devices, for the test's Send to. */
  @property({ attribute: false }) devices: readonly CameraTestDevice[] = [];
  private readonly headBar = new HeadBar(this);

  @state() private cameras?: CameraFraming[];
  @state() private unsupported = false;
  @state() private loading = false;
  @state() private loadError?: string;
  @state() private note?: Note;
  @state() private saving = false;
  @state() private testing = false;
  @state() private testLine?: { ok: boolean; text: string };
  /** The device the test goes to, by id; empty for every device. */
  @state() private testTo = "";
  /** The No picture yet row is open, listing its cameras. */
  @state() private noPictureOpen = false;
  @state() private topMenuOpen = false;
  @state() private hostWidth = 0;
  private sizeObserver?: ResizeObserver;

  /** Each camera's full frame, by entity, held for this visit. */
  private readonly pictures = new PictureCache({
    fetch: (url) => fetch(url),
    objectUrl: (blob) => URL.createObjectURL(blob),
    revoke: (url) => URL.revokeObjectURL(url),
    changed: () => this.requestUpdate(),
    now: () => Date.now(),
  }, 200);
  /** Each picture's width over its height, once it has drawn. */
  private readonly aspects = new Map<string, number>();
  private loadSeq = 0;
  private askedOnce = false;
  private readyConnection?: HassConnectionEvents;
  private endDrag?: () => void;

  override connectedCallback(): void {
    super.connectedCallback();
    // The bar goes back into the header on the next draw.
    if (this.barHost !== undefined) this.requestUpdate();
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("pointerdown", this.onWindowPointerDown, true);
    this.listenForReconnect();
    this.watchSize();
    if (this.askedOnce) void this.load(true);
  }

  private watchSize(): void {
    if (typeof ResizeObserver === "undefined") return;
    this.sizeObserver ??= new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect;
      if (box !== undefined && Math.abs(box.width - this.hostWidth) >= 1) this.hostWidth = box.width;
    });
    this.sizeObserver.observe(this);
  }

  /** A phone-sized screen: the bar keeps to one row. */
  private get compact(): boolean {
    return this.narrow || (this.hostWidth > 0 && this.hostWidth <= 640);
  }

  /** A press outside the ··· menu closes it. */
  private onWindowPointerDown = (e: PointerEvent): void => {
    if (!this.topMenuOpen) return;
    const inside = e.composedPath().some((n) => n instanceof HTMLElement && n.classList.contains("pe-top-menu"));
    if (!inside) this.topMenuOpen = false;
  };

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.headBar.clear();
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("pointerdown", this.onWindowPointerDown, true);
    this.sizeObserver?.disconnect();
    this.stopListeningForReconnect();
    this.endDrag?.();
    this.pictures.clear();
    this.loadSeq++;
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (!this.hass) return;
    if (changed.has("hass")) this.listenForReconnect();
    if (!this.askedOnce) {
      this.askedOnce = true;
      void this.load();
    }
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
    if (this.isConnected) void this.load(true);
  };

  // ── loading ────────────────────────────────────────────────────────────

  private async load(quiet = false): Promise<void> {
    const hass = this.hass;
    if (!hass) return;
    const seq = ++this.loadSeq;
    if (!quiet) {
      this.loading = this.cameras === undefined;
      this.loadError = undefined;
    }
    try {
      const reply = await fetchCameras(hass);
      if (seq !== this.loadSeq) return;
      this.unsupported = false;
      this.loadError = undefined;
      this.show(Array.isArray(reply?.cameras) ? reply.cameras : []);
    } catch (err) {
      if (seq !== this.loadSeq) return;
      const { code, message } = watchCommandError(err);
      if (code === "unknown_command") {
        this.unsupported = true;
        this.loadError = undefined;
      } else if (!quiet || this.cameras === undefined) {
        this.loadError = message;
      }
    }
    this.loading = false;
  }

  /** A fresh list. The open camera follows it: one with nothing changed
   * takes what Home Assistant now holds, one with edits keeps them, and one
   * that is gone closes. */
  private show(cameras: CameraFraming[]): void {
    this.cameras = cameras;
    const draft = openCameraDraft();
    if (draft === undefined) return;
    const camera = cameras.find((c) => c.entity_id === draft.entityId);
    if (camera === undefined) {
      const lost = cameraDraftDirty();
      dropCameraDraft();
      if (lost) this.note = { kind: "warn", text: "That camera is no longer in Home Assistant, so its unsaved framing was dropped." };
      return;
    }
    rebaseCameraDraft(cameraEditOf(camera), cameraDraftDirty());
  }

  private cameraOf(entityId: string): CameraFraming | undefined {
    return this.cameras?.find((c) => c.entity_id === entityId);
  }

  private pictureAddress(entityId: string): string | undefined {
    const live = this.hass?.states[entityId]?.attributes?.entity_picture;
    return typeof live === "string" && live !== "" ? live : undefined;
  }

  /** "Refresh pictures": a new frame from every camera. What is on screen
   * stays until each one lands. */
  private refreshPictures(): void {
    for (const camera of this.cameras ?? []) {
      const live = this.pictureAddress(camera.entity_id);
      if (live !== undefined) this.pictures.refresh(camera.entity_id, live);
    }
    this.requestUpdate();
  }

  // ── opening and closing a camera ───────────────────────────────────────

  private openCamera(camera: CameraFraming): void {
    const draft = openCameraDraft();
    if (draft?.entityId === camera.entity_id) {
      this.requestUpdate();
      return;
    }
    if (cameraDraftDirty() && !window.confirm("You have unsaved changes. Discard them?")) return;
    startCameraDraft(camera.entity_id, cameraEditOf(camera));
    this.note = undefined;
    this.testLine = undefined;
    this.requestUpdate();
    this.scrollTop = 0;
  }

  private closeCamera(): void {
    if (this.saving || this.testing) return;
    if (cameraDraftDirty() && !window.confirm("You have unsaved changes. Discard them?")) return;
    dropCameraDraft();
    this.note = undefined;
    this.testLine = undefined;
    this.requestUpdate();
  }

  private setEdit(edit: CameraEdit): void {
    if (this.saving) return;
    editCameraDraft(edit);
    // A new edit makes the Discard's Undo stale: it would throw this away.
    if (this.note?.undo !== undefined) this.note = undefined;
    this.requestUpdate();
  }

  /** Back to what Home Assistant holds, with an Undo that puts the thrown
   * edit back while the same camera is still open, as the other editors
   * say "Edits discarded. Undo brings them back." */
  private discard(): void {
    if (this.saving || !cameraDraftDirty()) return;
    const thrown = openCameraDraft();
    discardCameraEdit();
    this.note = {
      kind: "ok",
      text: "Framing discarded. Undo brings it back.",
      ...(thrown === undefined ? {} : {
        undo: () => {
          if (this.saving || openCameraDraft()?.entityId !== thrown.entityId) return;
          editCameraDraft(thrown.edit);
          this.note = undefined;
          this.requestUpdate();
        },
      }),
    };
    this.requestUpdate();
  }

  // ── saving and testing ─────────────────────────────────────────────────

  /** Save the open camera. True when Home Assistant now holds what is on
   * screen, which is also the case when there was nothing to save. */
  private async save(): Promise<boolean> {
    const hass = this.hass;
    const draft = openCameraDraft();
    const camera = draft === undefined ? undefined : this.cameraOf(draft.entityId);
    if (!hass || draft === undefined || camera === undefined || this.saving) return false;
    if (!cameraDraftDirty()) return true;
    const edit = draft.edit;
    this.saving = true;
    this.note = undefined;
    // A read already on the way could land the old framing over this save.
    this.loadSeq++;
    let ok = false;
    try {
      await saveCameraFraming(hass, cameraSavePayload(camera, edit, draft.base));
      ok = true;
      this.cameras = (this.cameras ?? []).map((c) => (c.entity_id === camera.entity_id ? cameraWithEdit(c, edit) : c));
      if (openCameraDraft()?.entityId === camera.entity_id) rebaseCameraDraft(edit, false);
    } catch (err) {
      this.note = { kind: "err", text: `Not saved. ${watchCommandError(err).message}` };
    }
    this.saving = false;
    void this.load(true);
    return ok;
  }

  private async sendTest(): Promise<void> {
    const hass = this.hass;
    const draft = openCameraDraft();
    const camera = draft === undefined ? undefined : this.cameraOf(draft.entityId);
    if (!hass || camera === undefined || this.testing || this.saving) return;
    this.testLine = undefined;
    // The test shows the framing Home Assistant holds, so unsaved edits go
    // in first, as the phone's Send Test did.
    if (cameraDraftDirty() && !(await this.save())) return;
    this.testing = true;
    const to = this.testDevice();
    try {
      const reply = await sendCameraTest(hass, camera.entity_id, camera.name, TEST_MESSAGE, to === undefined ? undefined : [to.id]);
      this.testLine = cameraTestWords(reply, to?.name);
    } catch (err) {
      this.testLine = { ok: false, text: `Not sent. ${watchCommandError(err).message}` };
    }
    this.testing = false;
  }

  /** The picked device the test goes to, or undefined for every device
   * (also when the picked one has gone from the list). */
  private testDevice(): CameraTestDevice | undefined {
    return this.testTo === "" ? undefined : this.devices.find((d) => d.id === this.testTo);
  }

  // ── the crop box ───────────────────────────────────────────────────────

  /** A press on the box moves it; a press on a corner resizes from there.
   * The pointer is captured, so the drag carries on outside the picture, and
   * the travel is measured as a fraction of the picture as drawn. */
  private beginDrag(e: PointerEvent, corner?: CropCorner): void {
    if (e.button !== 0 || this.saving) return;
    const draft = openCameraDraft();
    const overlay = this.renderRoot.querySelector<HTMLElement>(".cm-overlay");
    const rect = overlay?.getBoundingClientRect();
    if (draft === undefined || rect === undefined || rect.width <= 0 || rect.height <= 0) return;
    e.preventDefault();
    e.stopPropagation();
    this.endDrag?.();
    const target = e.currentTarget as HTMLElement;
    const base = draft.edit.viewport;
    const startX = e.clientX;
    const startY = e.clientY;
    try {
      target.setPointerCapture(e.pointerId);
    } catch {
      /* a synthetic press has no pointer to capture */
    }
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      const now = openCameraDraft();
      if (now === undefined || now.entityId !== draft.entityId) return;
      const dx = (ev.clientX - startX) / rect.width;
      const dy = (ev.clientY - startY) / rect.height;
      const viewport = corner === undefined ? moveViewport(base, dx, dy) : resizeViewport(base, corner, dx, dy);
      this.setEdit({ ...now.edit, viewport });
    };
    const finish = (ev: PointerEvent) => {
      if (ev.pointerId === e.pointerId) cleanup();
    };
    const cleanup = () => {
      target.removeEventListener("pointermove", move);
      target.removeEventListener("pointerup", finish);
      target.removeEventListener("pointercancel", finish);
      try {
        target.releasePointerCapture(e.pointerId);
      } catch {
        /* already released */
      }
      if (this.endDrag === cleanup) this.endDrag = undefined;
    };
    target.addEventListener("pointermove", move);
    target.addEventListener("pointerup", finish);
    target.addEventListener("pointercancel", finish);
    this.endDrag = cleanup;
  }

  private onBoxKey(e: KeyboardEvent): void {
    const draft = openCameraDraft();
    if (draft === undefined) return;
    const step = e.shiftKey ? NUDGE * 5 : NUDGE;
    const by: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const d = by[e.key];
    if (d === undefined) return;
    e.preventDefault();
    this.setEdit({ ...draft.edit, viewport: moveViewport(draft.edit.viewport, d[0], d[1]) });
  }

  // ── keys ───────────────────────────────────────────────────────────────

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.defaultPrevented) return;
    const path = e.composedPath();
    if (!path.includes(this) && !this.headBar.holds(path) && !nothingFocused()) return;
    if (e.key === "Escape" && this.topMenuOpen) {
      e.preventDefault();
      this.topMenuOpen = false;
      return;
    }
    if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === "s") {
      e.preventDefault();
      void this.save();
    }
  };

  // ── drawing ────────────────────────────────────────────────────────────

  protected override updated(): void {
    this.headBar.draw(this.barHost, () => {
      const draft = openCameraDraft();
      return this.renderBar(draft, draft === undefined ? undefined : this.cameraOf(draft.entityId));
    });
  }

  override render(): TemplateResult {
    const draft = openCameraDraft();
    const camera = draft === undefined ? undefined : this.cameraOf(draft.entityId);
    // In the panel's header the bar keeps only the save controls: the way
    // back to every camera and the camera's name stay here, on a line.
    return html`
      <div class="cm-top">
        ${this.barHost === undefined ? this.renderBar(draft, camera)
          : draft !== undefined && camera !== undefined ? html`<div class="cm-crumbline">${this.renderCrumb(camera)}</div>` : nothing}
        ${this.note ? html`<div class="cm-note ${this.note.kind}" role="status"><span>${this.note.text}</span>
          ${this.note.undo === undefined ? nothing : html`<button class="cm-link" @click=${this.note.undo}>Undo</button>`}
          <button class="cm-link" @click=${() => { this.note = undefined; }}>Dismiss</button></div>` : nothing}
      </div>
      ${draft !== undefined && camera !== undefined ? this.renderEditor(camera, draft) : this.renderBody()}
    `;
  }

  /** "2 of 15 framed · how each picture is cut in alerts", the whole lead
   * in its tooltip. */
  private renderMeta(): TemplateResult | typeof nothing {
    const cameras = this.cameras;
    if (cameras === undefined || cameras.length === 0) return nothing;
    return html`<span class="pe-bar-meta cm-meta" title=${camerasLead()}>${framedCountText(cameras)} · how each picture is cut in alerts</span>`;
  }

  /**
   * The bar, the page editor's (the gaps board's screen 2). On the list:
   * back to Shared, the name, how many are framed, ··· and Refresh pictures.
   * With a camera open: back to every camera, its name, whether it is
   * framed, the save state, and ··· with Discard edits. ··· also opens the
   * other Shared screen, HTTP actions. In the panel's header the row there
   * already holds the way back and the name, so the bar keeps the rest.
   */
  private renderBar(draft: CameraDraft | undefined, camera: CameraFraming | undefined): TemplateResult {
    const editing = draft !== undefined && camera !== undefined;
    const dirty = editing && cameraDraftDirty();
    const inHead = this.barHost !== undefined;
    const compact = !inHead && this.compact;
    const refresh = !editing && this.cameras !== undefined && this.cameras.length > 0
      ? html`<button class="tb-btn cm-btn cm-refresh" title="Take a new frame from every camera" aria-label="Refresh pictures"
          @click=${() => this.refreshPictures()}>${uiIcon("reset")}<span>Refresh pictures</span></button>` : nothing;
    const save = editing ? renderSaveState({ dirty, saving: this.saving, reach: CAMERA_SAVE_REACH, onSave: () => void this.save() }) : nothing;
    const look = inHead ? "in-head" : `pe-bar cm-bar ${compact ? "pe-compact" : ""}`;
    if (inHead) {
      return html`<div class="wa-bar ${look}" role="toolbar" aria-label="Camera framing">
        ${editing ? renderHeadStatus({ newWatch: false, dirty }) : html`<span class="tb-note" title=${camerasLead()}>${this.cameras === undefined || this.cameras.length === 0 ? nothing : framedCountText(this.cameras)}</span>`}
        ${editing ? save : refresh}
        ${this.renderTopMenu(editing, dirty)}
      </div>`;
    }
    return html`<div class="wa-bar ${look}" role="toolbar" aria-label="Camera framing">
      ${editing
        ? html`<button type="button" class="tb-btn tb-back pe-bar-back" ?disabled=${this.saving || this.testing} title="Back to every camera"
            @click=${() => this.closeCamera()}>${uiIcon("left")}<span>Cameras</span></button>`
        : html`<button type="button" class="tb-btn tb-back pe-bar-back" title="Back to Shared"
            @click=${() => navigatePanel(undefined, SHARED_PATH)}>${uiIcon("left")}<span>Shared</span></button>`}
      <span class="pe-bar-div" aria-hidden="true"></span>
      <h2 class="cm-bar-name">${editing ? camera.name : "Camera framing"}</h2>
      ${editing ? html`<span class="pe-bar-meta cm-meta">${isFullFrame(draft.edit.viewport) ? "Full frame" : "Framed"}</span>` : this.renderMeta()}
      <span class="spacer"></span>
      <div class="pe-bar-right">
        ${editing ? html`<span class="pe-bar-div" aria-hidden="true"></span>${save}` : nothing}
        ${this.renderTopMenu(editing, dirty)}
        ${refresh}
      </div>
    </div>`;
  }

  /** The ··· menu: the other Shared screen, and with a camera open,
   * Discard edits. */
  private renderTopMenu(editing: boolean, dirty: boolean): TemplateResult {
    const close = () => { this.topMenuOpen = false; };
    return html`<span class="pe-top-menu">
      <button type="button" class="tb-btn tb-more" aria-haspopup="menu" aria-expanded=${this.topMenuOpen ? "true" : "false"} aria-label="More" title="More"
        @click=${() => { this.topMenuOpen = !this.topMenuOpen; }}>···</button>
      ${this.topMenuOpen ? html`<div class="pop-menu side-pop pe-menu" role="menu" aria-label="More">
        <div class="pe-menu-facts"><b>Camera framing</b><span>${camerasLead()}</span></div>
        ${editing ? html`<button class="row" role="menuitem" ?disabled=${!dirty || this.saving} title="Go back to the framing Home Assistant holds"
          @click=${() => { close(); this.discard(); }}>Discard edits</button>` : nothing}
        <button class="row" role="menuitem" title="Web requests a watch or a phone asks Home Assistant to send"
          @click=${() => { close(); navigatePanel(undefined, WATCH_HTTP_ACTIONS_PATH); }}>HTTP actions</button>
      </div>` : nothing}
    </span>`;
  }

  /** The way back to every camera and the open camera's name. */
  private renderCrumb(camera: CameraFraming): TemplateResult {
    return html`<span class="cm-crumb">
      <button class="cm-back" ?disabled=${this.saving || this.testing} title="Back to every camera" @click=${() => this.closeCamera()}>${uiIcon("left")}<span>All cameras</span></button>
      <span class="cm-cur">${camera.name}</span></span>`;
  }

  /** Whether a camera has a picture to show: Home Assistant names one and
   * it has not failed to load. One still on the way counts. */
  private hasPicture(camera: CameraFraming): boolean {
    return this.pictureAddress(camera.entity_id) !== undefined && !this.pictures.failing(camera.entity_id);
  }

  private renderBody(): TemplateResult {
    if (this.unsupported) return html`<div class="cm-calm"><div class="cm-empty"><b>${CAMERAS_UPDATE_TEXT}</b></div></div>`;
    if (this.loadError !== undefined) {
      return html`<div class="cm-calm"><div class="cm-empty">
        <span>Could not read the cameras: ${this.loadError}</span>
        <button class="cm-btn" @click=${() => void this.load()}>Try again</button>
      </div></div>`;
    }
    const cameras = this.cameras;
    if (this.loading || cameras === undefined) return html`<div class="cm-calm"><div class="cm-empty">Loading…</div></div>`;
    if (cameras.length === 0) return html`<div class="cm-calm"><div class="cm-empty"><b>${CAMERAS_EMPTY_TEXT}</b></div></div>`;
    const { framed, full, none } = cameraGroups(cameras, (c) => this.hasPicture(c));
    return html`<div class="cm-groups">
      ${framed.length === 0 ? nothing : html`<section class="cm-group" aria-labelledby="cm-g-framed" style="--h: var(--wa-hue-green)">
        ${this.groupHead("cm-g-framed", "check", "Framed", `${framed.length} · cut to fit the alert`)}
        <div class="cm-grid" role="list">${framed.map((camera) => this.renderCard(camera, true))}</div>
      </section>`}
      ${full.length === 0 ? nothing : html`<section class="cm-group" aria-labelledby="cm-g-full" style="--h: var(--wa-hue-grey)">
        ${this.groupHead("cm-g-full", "image", "Full frame", `${full.length} · the whole picture`)}
        <div class="cm-grid" role="list">${full.map((camera) => this.renderCard(camera, false))}</div>
      </section>`}
      ${none.length === 0 ? nothing : this.renderNoPicture(none)}
    </div>`;
  }

  /** A group's head, the Menus tab's: an icon square, the title, how many
   * and what they are, then a thin line in its colour. */
  private groupHead(id: string, icon: UiIconName, title: string, line: string): TemplateResult {
    return html`<div class="cm-ghead">
      <span class="cm-ghead-ic" aria-hidden="true">${uiIcon(icon)}</span>
      <h3 class="cm-ghead-t" id=${id}>${title}</h3>
      <small class="cm-ghead-n">${line}</small>
      <span class="cm-ghead-line" aria-hidden="true"></span>
    </div>`;
  }

  private renderCard(camera: CameraFraming, framed: boolean): TemplateResult {
    const viewport = camera.viewport ?? FULL_FRAME;
    const override = camera.stream?.override ?? null;
    const sub = framed ? (camera.open_zoomed ? "Opens zoomed" : "Edit crop") : "Full frame";
    return html`<button type="button" role="listitem" class="cm-card" data-camera=${camera.entity_id}
      title=${framed ? (camera.open_zoomed ? "Framed, the watch opens its live view zoomed" : "Framed") : "Full frame"}
      @click=${() => this.openCamera(camera)}>
      <span class="cm-card-pic">
        ${this.renderPicture(camera.entity_id, viewport, TILE_ASPECT)}
        ${framed ? html`<span class="cm-badge"><i aria-hidden="true"></i>Framed</span>` : nothing}
      </span>
      <span class="cm-card-text">
        <span class="cm-card-name"><b>${camera.name}</b><small>${sub}</small></span>
        ${override === null ? nothing : html`<span class="cm-card-sub">Tap opens ${shortCameraId(override)}</span>`}
      </span>
    </button>`;
  }

  /** The cameras with no picture yet, as one row: their names and a count.
   * It opens to list them, each still a way to frame it. */
  private renderNoPicture(cameras: readonly CameraFraming[]): TemplateResult {
    const open = this.noPictureOpen;
    return html`<section class="cm-nopic ${open ? "open" : ""}" style="--h: var(--wa-hue-grey)" aria-label="No picture yet">
      <button type="button" class="cm-nopic-h" aria-expanded=${open ? "true" : "false"} aria-controls="cm-nopic-list"
        @click=${() => { this.noPictureOpen = !open; }}>
        <span class="cm-ghead-ic" aria-hidden="true">${uiIcon("image")}</span>
        <span class="cm-nopic-t"><b>No picture yet</b><small>${noPictureNames(cameras.map((c) => c.name))}</small></span>
        <span class="cm-nopic-n">${cameras.length}</span>
        <span class="cm-nopic-ch" aria-hidden="true">${uiIcon("right")}</span>
      </button>
      ${open ? html`<div class="cm-nopic-list" id="cm-nopic-list" role="list">
        ${cameras.map((camera) => {
          const framed = !isFullFrame(camera.viewport);
          return html`<button type="button" role="listitem" class="cm-nopic-row" data-camera=${camera.entity_id} @click=${() => this.openCamera(camera)}>
            <span class="cm-nopic-name">${camera.name}</span>
            <small>${framed ? "Framed" : "Full frame"}</small>
            <span class="cm-nopic-go" aria-hidden="true">${uiIcon("right")}</span>
          </button>`;
        })}
      </div>` : nothing}
    </section>`;
  }

  /** The camera's full frame cut to `viewport`, letterboxed into a well of
   * `wellAspect`: the frame is drawn whole and the well shows only the crop. */
  private renderPicture(entityId: string, viewport: CameraViewport, wellAspect: number, cls = ""): TemplateResult {
    const live = this.pictureAddress(entityId);
    const url = live === undefined ? undefined : this.pictures.urlFor(entityId, live);
    const style = `aspect-ratio: ${wellAspect}`;
    if (url === undefined) {
      const failed = live === undefined || this.pictures.failing(entityId);
      return html`<span class="cm-pic ${cls} ${failed ? "none" : "wait"}" style=${style}>${failed ? html`<span>No picture</span>` : nothing}</span>`;
    }
    const fit = fitAspect(cropAspect(viewport, this.aspects.get(entityId) ?? TILE_ASPECT), wellAspect);
    const place = cropImagePlacement(viewport);
    return html`<span class="cm-pic ${cls}" style=${style}>
      <span class="cm-crop" style=${`width:${pct(fit.width)};height:${pct(fit.height)}`}>
        <img alt="" draggable="false" src=${url} @load=${(e: Event) => this.noteAspect(entityId, e.target as HTMLImageElement)}
          style=${`width:${pct(place.width)};height:${pct(place.height)};left:${pct(place.left)};top:${pct(place.top)}`}>
      </span>
    </span>`;
  }

  private noteAspect(entityId: string, img: HTMLImageElement): void {
    if (!(img.naturalWidth > 0) || !(img.naturalHeight > 0)) return;
    const aspect = img.naturalWidth / img.naturalHeight;
    if (Math.abs((this.aspects.get(entityId) ?? 0) - aspect) < 0.001) return;
    this.aspects.set(entityId, aspect);
    this.requestUpdate();
  }

  // ── the editor ─────────────────────────────────────────────────────────

  private renderEditor(camera: CameraFraming, draft: CameraDraft): TemplateResult {
    const edit = draft.edit;
    const full = isFullFrame(edit.viewport);
    return html`<div class="cm-edit">
      <section class="sec cm-stage-sec" style=${`--c:${SECTION_COLOR.position}`}>
        ${this.secHead(uiIcon("image"), "Framing", full ? "Full frame" : "Cropped")}
        <div class="sec-b">
          ${this.renderStage(camera, edit)}
          <p class="hint keep">Drag a corner to resize the box, or drag inside it to move it. Arrow keys move it too.</p>
          <div class="cm-row">
            <button class="cm-btn" ?disabled=${full || this.saving} @click=${() => this.setEdit({ ...edit, viewport: { ...FULL_FRAME } })}>
              ${uiIcon("reset")}<span>Reset to full frame</span></button>
          </div>
        </div>
      </section>
      <div class="cm-side">
        <section class="sec" style=${`--c:${SECTION_COLOR.tap}`}>
          ${this.secHead(uiIcon("tap"), "Live stream on tap")}
          <div class="sec-b">
            ${this.renderStreamSelect(camera, edit)}
            <p class="hint keep">The stream the watch opens when the alert's picture is tapped.</p>
            <label class="cm-check">
              <input type="checkbox" .checked=${effectiveOpenZoomed(edit)} ?disabled=${full || this.saving}
                @change=${(e: Event) => this.setEdit({ ...edit, openZoomed: (e.target as HTMLInputElement).checked })}>
              <span>Open the watch's live view zoomed to this crop</span>
            </label>
            ${full ? html`<p class="hint keep">Set a crop first.</p>` : nothing}
          </div>
        </section>
        <section class="sec" style=${`--c:${SECTION_COLOR.numbers}`}>
          ${this.secHead(uiIcon("check"), "Test")}
          <div class="sec-b">
            <p class="hint keep">Sends a real alert with this camera's picture to ${this.devices.length > 1 ? "the device you pick" : "every device of yours paired with this Home Assistant"}.${cameraDraftDirty() ? " Your changes are saved first." : ""}</p>
            ${this.devices.length > 1 ? html`<label class="cm-to"><span>Send to</span>
              <select class="cm-select" ?disabled=${this.testing || this.saving}
                @change=${(e: Event) => { this.testTo = (e.target as HTMLSelectElement).value; this.testLine = undefined; }}>
                <option value="" ?selected=${this.testDevice() === undefined}>Every device of yours</option>
                ${this.devices.map((d) => html`<option value=${d.id} ?selected=${this.testDevice()?.id === d.id}>${d.name}</option>`)}
              </select></label>` : nothing}
            <div class="cm-row">
              <button class="cm-btn" ?disabled=${this.testing || this.saving} @click=${() => void this.sendTest()}>
                ${this.testing ? "Sending…" : "Send a test alert"}</button>
            </div>
            ${this.testLine ? html`<p class="cm-result ${this.testLine.ok ? "ok" : "err"}" role="status">${this.testLine.text}</p>` : nothing}
          </div>
        </section>
        <section class="sec" style=${`--c:${SECTION_COLOR.look}`}>
          ${this.secHead(uiIcon("phone"), "Preview")}
          <div class="sec-b cm-previews">
            ${this.renderAlert(camera, edit.viewport, "phone")}
            ${this.renderAlert(camera, edit.viewport, "watch")}
          </div>
        </section>
      </div>
    </div>`;
  }

  /** A section card's header, always open. */
  private secHead(icon: TemplateResult, title: string, summary?: string): TemplateResult {
    return html`<div class="sec-h pinned">
      <span class="swatch">${icon}</span>
      <span class="tt"><h4>${title}</h4>${summary ? html`<span class="sum">${summary}</span>` : nothing}</span>
    </div>`;
  }

  private renderStage(camera: CameraFraming, edit: CameraEdit): TemplateResult {
    const live = this.pictureAddress(camera.entity_id);
    const url = live === undefined ? undefined : this.pictures.urlFor(camera.entity_id, live);
    if (url === undefined) {
      const failed = live === undefined || this.pictures.failing(camera.entity_id);
      return html`<div class="cm-stage"><span class="cm-pic cm-stage-wait ${failed ? "none" : "wait"}">
        <span>${failed ? "No picture from this camera, so there is nothing to frame against." : "Loading the picture…"}</span></span></div>`;
    }
    const v = edit.viewport;
    const box = `left:${pct(v.x * 100)};top:${pct(v.y * 100)};width:${pct(v.w * 100)};height:${pct(v.h * 100)}`;
    return html`<div class="cm-stage">
      <div class="cm-frame">
        <img class="cm-still" alt="" draggable="false" src=${url} @load=${(e: Event) => this.noteAspect(camera.entity_id, e.target as HTMLImageElement)}>
        <div class="cm-dim" aria-hidden="true"><span class="cm-hole" style=${box}></span></div>
        <div class="cm-overlay">
          <div class="cm-box" style=${box} tabindex="0" role="group" aria-label="Crop box"
            @pointerdown=${(e: PointerEvent) => this.beginDrag(e)} @keydown=${(e: KeyboardEvent) => this.onBoxKey(e)}>
            ${CROP_CORNERS.map((corner) => html`<span class="cm-handle ${corner}" aria-hidden="true"
              @pointerdown=${(e: PointerEvent) => this.beginDrag(e, corner)}></span>`)}
          </div>
        </div>
      </div>
    </div>`;
  }

  private renderStreamSelect(camera: CameraFraming, edit: CameraEdit): TemplateResult {
    const choices = [...(camera.stream_choices ?? [])];
    if (edit.stream !== null && !choices.includes(edit.stream)) choices.push(edit.stream);
    return html`<select class="cm-select" aria-label="Live stream on tap" ?disabled=${this.saving}
      @change=${(e: Event) => {
        const value = (e.target as HTMLSelectElement).value;
        this.setEdit({ ...edit, stream: value === "" ? null : value });
      }}>
      <option value="" ?selected=${edit.stream === null}>${autoStreamLabel(camera.stream?.auto)}</option>
      ${choices.map((id) => html`<option value=${id} ?selected=${edit.stream === id}>${id}</option>`)}
    </select>`;
  }

  /** The alert as it lands, with the picture cut to the crop, on a phone and
   * on a watch. */
  private renderAlert(camera: CameraFraming, viewport: CameraViewport, device: "phone" | "watch"): TemplateResult {
    const crop = cropAspect(viewport, this.aspects.get(camera.entity_id) ?? TILE_ASPECT);
    const well = Math.max(crop, device === "watch" ? WATCH_SLOT_MIN_ASPECT : PHONE_SLOT_MIN_ASPECT);
    return html`<figure class="cm-alert ${device}">
      <div class="cm-alert-card">
        <b>${camera.name}</b>
        <span>${TEST_MESSAGE}</span>
        ${this.renderPicture(camera.entity_id, viewport, well, "cm-alert-pic")}
        <span class="cm-alert-done">Done</span>
      </div>
      <figcaption>${device === "watch" ? generalCopy("Apple Watch", "Watch") : generalCopy("iPhone", "Phone")}</figcaption>
    </figure>`;
  }

  static override styles = [formStyles, chromeTokens, topBarStyles, inspectorStyles, pageFrameStyles, css`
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
    .cm-top {
      flex: none; display: flex; flex-direction: column;
      position: sticky; top: calc(-1 * var(--cf-pad, 16px)); z-index: 7;
      margin: calc(-1 * var(--cf-pad, 16px)) calc(-1 * var(--cf-pad, 16px)) 12px;
      padding: 0 0 10px;
      background: var(--wa-bg);
    }
    /* The bar: the page editor's, with the screen's name in its place. */
    .cm-bar-name { flex: 0 1 auto; min-width: 0; margin: 0; padding: 0 6px; font-size: 18px; font-weight: 600; letter-spacing: -.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .cm-meta { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    .pe-bar button.tb-btn.cm-refresh { border: 1px solid var(--wa-line-strong); background: var(--wa-card); color: var(--wa-ink); font-weight: 600; }
    .pe-bar button.tb-btn.cm-refresh:hover { background: var(--wa-hover); }
    .pe-bar button.tb-btn.tb-more { width: 32px; padding: 0; display: inline-grid; place-items: center; letter-spacing: .04em; }
    .pe-bar .pe-bar-right { gap: 6px; }
    /* On a phone: one row, the way back and Refresh without their words. */
    .wa-bar.pe-bar.pe-compact { flex-wrap: nowrap; gap: 2px; min-height: 52px; padding: 6px 8px 6px 4px; }
    .pe-compact .pe-bar-div, .pe-compact .cm-meta { display: none; }
    .pe-compact button.tb-btn.pe-bar-back:has(> svg.ui-icon), .pe-compact button.tb-btn.cm-refresh { width: 32px; padding: 0; justify-content: center; flex: none; }
    .pe-compact button.tb-btn.pe-bar-back > span, .pe-compact button.tb-btn.cm-refresh > span { display: none; }
    .pe-compact .cm-bar-name { flex: 1 1 auto; font-size: 16.5px; padding: 0 4px; }
    .pe-compact .pe-bar-right { gap: 2px; margin-left: 4px; }
    .pe-compact .pe-saved > span, .pe-compact .pe-unsaved {
      position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap;
    }
    .wa-bar.pe-bar.pe-compact button.primary.save.pe-save { padding: 0 12px; margin: 0 2px; }
    .cm-crumb { display: inline-flex; align-items: center; gap: 8px; min-width: 0; }
    button.cm-back {
      display: inline-flex; align-items: center; gap: 4px; height: 26px; padding: 0 8px 0 4px; border-radius: 999px; cursor: pointer;
      font: inherit; font-size: 13px; color: var(--wa-muted); background: transparent; border: 1px solid var(--wa-line-strong);
    }
    button.cm-back:hover:not(:disabled) { color: var(--wa-ink); background: var(--wa-hover); }
    button.cm-back:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    button.cm-back:disabled { opacity: .45; cursor: default; }
    .cm-cur { font-size: 14px; font-weight: 600; min-width: 0; overflow-wrap: anywhere; }
    .cm-crumbline { display: flex; align-items: center; padding: 10px var(--cf-pad, 16px) 0; }
    .wa-bar.in-head button.primary.save:disabled { opacity: .45; cursor: default; }
    .cm-note {
      display: flex; align-items: center; gap: 10px; margin: 10px var(--cf-pad, 16px) 0; padding: 10px 12px;
      border-radius: var(--wa-r-md, 12px); border: 1px solid var(--wa-line); background: var(--wa-card); font-size: 13px;
    }
    .cm-note > span { flex: 1; min-width: 0; }
    .cm-note.ok { border-color: color-mix(in srgb, var(--wa-green) 40%, transparent); }
    .cm-note.warn { border-color: var(--wa-amber-line); background: var(--wa-amber-bg); }
    .cm-note.err { border-color: color-mix(in srgb, var(--wa-need) 45%, transparent); }
    .cm-link { border: 0; background: none; padding: 0; color: var(--wa-accent); font: inherit; font-size: 13px; cursor: pointer; }
    .cm-link:focus-visible { outline: none; box-shadow: var(--wa-ring); border-radius: 4px; }
    .cm-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      flex: none; min-height: 30px; padding: 0 12px; border: 1px solid var(--wa-line-strong); border-radius: var(--wa-r-sm, 8px);
      background: var(--wa-card); color: var(--wa-ink); font: inherit; font-size: 13px; font-weight: 500; cursor: pointer; white-space: nowrap;
    }
    .cm-btn:hover:not(:disabled) { background: var(--wa-hover); }
    .cm-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .cm-btn:disabled { opacity: .5; cursor: default; }
    /* Nothing to list yet: one calm card in the middle. */
    .cm-calm { flex: 1 1 auto; min-height: 280px; display: flex; align-items: center; justify-content: center; padding: 24px 0; }
    .cm-empty {
      display: flex; flex-direction: column; align-items: center; text-align: center; gap: 10px; max-width: 520px;
      padding: 28px 24px; border: 1px solid var(--wa-line); border-radius: var(--wa-r-lg, 16px); background: var(--wa-card);
    }
    .cm-empty > b { font-size: 15px; }

    /* The list: the framed cameras, then the rest with a picture, each
       group under a head like the Menus tab's (an icon square in its
       colour, the title, how many, a thin line), then the cameras with no
       picture as one row that opens. */
    .cm-groups { display: flex; flex-direction: column; gap: 22px; padding: 4px 2px 12px; }
    .cm-group { display: flex; flex-direction: column; gap: 12px; }
    .cm-ghead { display: flex; align-items: center; gap: 11px; padding: 0 2px; }
    .cm-ghead-ic {
      flex: none; display: grid; place-items: center; width: 28px; height: 28px; border-radius: 8px;
      background: var(--h); color: #fff; box-shadow: inset 0 1px 0 rgb(255 255 255 / .22);
    }
    .cm-ghead-ic svg.ui-icon { width: 16px; height: 16px; }
    .cm-ghead-t { margin: 0; font-size: 15px; font-weight: 620; color: var(--wa-ink); }
    .cm-ghead-n { font-size: 13px; color: var(--wa-muted); white-space: nowrap; }
    .cm-ghead-line { flex: 1; min-width: 12px; height: 1px; background: linear-gradient(90deg, color-mix(in srgb, var(--h) 45%, transparent), transparent); }
    .cm-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 14px; align-content: start; }
    button.cm-card {
      display: flex; flex-direction: column; min-width: 0; padding: 0; overflow: hidden; text-align: left;
      border-radius: 18px; border: 1px solid var(--wa-line); background: var(--wa-card);
      font: inherit; color: var(--wa-ink); cursor: pointer;
    }
    button.cm-card:hover { border-color: var(--wa-line-strong); background: var(--wa-hover); }
    button.cm-card:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .cm-card-pic { position: relative; display: block; }
    .cm-card-pic > .cm-pic { border-radius: 0; }
    .cm-badge {
      position: absolute; left: 10px; top: 10px; display: inline-flex; align-items: center; gap: 6px; height: 24px; padding: 0 9px;
      border-radius: 8px; background: rgb(13 16 20 / .8); color: #fff; font-size: 11.5px; font-weight: 600;
    }
    .cm-badge > i { width: 7px; height: 7px; border-radius: 50%; background: var(--wa-hue-green); }
    .cm-card-text { display: flex; flex-direction: column; gap: 3px; min-width: 0; padding: 11px 14px 12px; }
    .cm-card-name { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .cm-card-name b { font-size: 14px; font-weight: 600; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .cm-card-name small { flex: none; margin-left: auto; font-size: 12.5px; color: var(--wa-muted); white-space: nowrap; }
    .cm-card-sub { font-size: 12.5px; color: var(--wa-muted); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    /* No picture yet: one row with the names, that opens to list them. */
    .cm-nopic { border-radius: 18px; border: 1px solid var(--wa-line); background: var(--wa-card); overflow: hidden; }
    button.cm-nopic-h {
      display: flex; align-items: center; gap: 13px; width: 100%; padding: 12px 16px 12px 14px; border: 0; background: none;
      color: var(--wa-ink); font: inherit; text-align: left; cursor: pointer;
    }
    button.cm-nopic-h:hover { background: var(--wa-hover); }
    button.cm-nopic-h:focus-visible { outline: none; box-shadow: inset var(--wa-ring); border-radius: 18px; }
    .cm-nopic-t { display: flex; flex-direction: column; gap: 1px; min-width: 0; flex: 1 1 auto; }
    .cm-nopic-t > b { font-size: 14px; font-weight: 600; }
    .cm-nopic-t > small { font-size: 12.5px; color: var(--wa-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .cm-nopic-n { flex: none; font-size: 12.5px; color: var(--wa-muted); font-variant-numeric: tabular-nums; }
    .cm-nopic-ch { flex: none; display: inline-flex; color: var(--wa-muted); transition: transform .2s ease-out; }
    .cm-nopic.open .cm-nopic-ch { transform: rotate(90deg); }
    .cm-nopic.open .cm-nopic-t > small { display: none; }
    .cm-nopic-list { display: flex; flex-direction: column; border-top: 1px solid var(--wa-line); }
    button.cm-nopic-row {
      display: flex; align-items: center; gap: 10px; min-height: 40px; padding: 0 16px 0 55px; border: 0; background: none;
      color: var(--wa-ink); font: inherit; font-size: 13.5px; text-align: left; cursor: pointer;
    }
    button.cm-nopic-row + button.cm-nopic-row { border-top: 1px solid var(--wa-line); }
    button.cm-nopic-row:hover { background: var(--wa-hover); }
    button.cm-nopic-row:focus-visible { outline: none; box-shadow: inset var(--wa-ring); }
    .cm-nopic-name { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    button.cm-nopic-row small { flex: none; font-size: 12px; color: var(--wa-muted); }
    .cm-nopic-go { flex: none; display: inline-flex; color: var(--wa-muted); }
    @media (prefers-reduced-motion: reduce) { .cm-nopic-ch { transition: none; } }

    /* A picture well: black, the crop centred in it, the full frame drawn
       inside the crop and clipped by it. */
    .cm-pic {
      position: relative; display: flex; align-items: center; justify-content: center; width: 100%;
      overflow: hidden; border-radius: 6px; background: #000;
    }
    .cm-pic.none, .cm-pic.wait { background: var(--wa-field); }
    .cm-pic.none > span { font-size: 12.5px; color: var(--wa-muted); padding: 0 12px; text-align: center; }
    .cm-crop { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); display: block; overflow: hidden; }
    .cm-crop > img { position: absolute; display: block; max-width: none; user-select: none; -webkit-user-drag: none; }

    /* The editor: the still and its box on the left, the rest beside it. */
    .cm-edit { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(280px, 1fr); gap: 12px; align-items: start; }
    .cm-side { display: flex; flex-direction: column; gap: 0; min-width: 0; }
    .cm-edit .sec { margin: 0 0 12px; }
    .cm-edit .sec-b { display: flex; flex-direction: column; gap: 8px; }
    .cm-edit .sec-b > .hint { margin: 0; font-size: 12.5px; color: var(--wa-muted); }
    .cm-row { display: flex; flex-wrap: wrap; gap: 8px; }
    /* Room round the still for the corner handles, which reach past it. */
    .cm-stage { display: flex; justify-content: center; padding: 10px 0; }
    .cm-stage-wait { aspect-ratio: 16 / 9; }
    /* The frame hugs the still, so the box's percentages are the still's. */
    .cm-frame { position: relative; display: inline-block; line-height: 0; max-width: 100%; }
    .cm-still { display: block; max-width: 100%; max-height: min(62vh, 620px); border-radius: 6px; user-select: none; -webkit-user-drag: none; }
    .cm-dim { position: absolute; inset: 0; overflow: hidden; border-radius: 6px; pointer-events: none; }
    .cm-hole { position: absolute; box-shadow: 0 0 0 9999px rgba(0, 0, 0, .55); }
    .cm-overlay { position: absolute; inset: 0; }
    .cm-box { position: absolute; border: 2px solid #fff; cursor: move; touch-action: none; }
    .cm-box:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--wa-accent); }
    .cm-handle { position: absolute; width: 28px; height: 28px; margin: -14px 0 0 -14px; touch-action: none; }
    .cm-handle::after {
      content: ""; position: absolute; left: 6px; top: 6px; width: 16px; height: 16px; border-radius: 50%;
      background: #fff; box-shadow: 0 0 0 1px rgba(0, 0, 0, .35), 0 1px 3px rgba(0, 0, 0, .4);
    }
    .cm-handle.nw { left: 0; top: 0; cursor: nwse-resize; }
    .cm-handle.ne { left: 100%; top: 0; cursor: nesw-resize; }
    .cm-handle.sw { left: 0; top: 100%; cursor: nesw-resize; }
    .cm-handle.se { left: 100%; top: 100%; cursor: nwse-resize; }
    select.cm-select { width: 100%; min-width: 0; }
    .cm-to { display: flex; flex-direction: column; gap: 4px; margin-bottom: 8px; font-size: 12px; color: var(--wa-muted); }
    label.cm-check { display: flex; align-items: center; gap: 10px; font-size: 13px; cursor: pointer; }
    label.cm-check:has(input:disabled) { color: var(--wa-muted); cursor: default; }
    .cm-result { font-size: 13px; }
    .cm-result.ok { color: var(--wa-green); }
    .cm-result.err { color: var(--wa-need); }

    /* The alert previews: the notification's own black card, on either skin. */
    .cm-previews { flex-direction: row !important; flex-wrap: wrap; align-items: flex-start; justify-content: center; gap: 16px !important; }
    figure.cm-alert { margin: 0; display: flex; flex-direction: column; align-items: center; gap: 6px; }
    figure.cm-alert.phone { width: 260px; max-width: 100%; }
    figure.cm-alert.watch { width: 176px; }
    figure.cm-alert figcaption { font-size: 11.5px; color: var(--wa-muted); }
    .cm-alert-card {
      display: flex; flex-direction: column; gap: 2px; width: 100%; padding: 12px; border-radius: 20px;
      background: #000; color: #fff; border: 1px solid rgba(255, 255, 255, .18);
    }
    .watch .cm-alert-card { padding: 9px; border-radius: 24px; }
    .cm-alert-card > b { font-size: 15px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .watch .cm-alert-card > b { font-size: 13.5px; }
    .cm-alert-card > span:not(.cm-pic):not(.cm-alert-done) { font-size: 13px; color: rgba(255, 255, 255, .5); margin-bottom: 6px; }
    .watch .cm-alert-card > span:not(.cm-pic):not(.cm-alert-done) { font-size: 11.5px; }
    .cm-alert-card .cm-pic { border-radius: 12px; }
    .cm-alert-card .cm-pic.none, .cm-alert-card .cm-pic.wait { background: #1c1c1e; }
    .cm-alert-done {
      margin-top: 8px; padding: 8px 0; text-align: center; border-radius: 14px; font-size: 14px; font-weight: 600;
      color: rgba(255, 255, 255, .85); background: rgba(255, 255, 255, .1);
    }
    .watch .cm-alert-done { font-size: 13px; padding: 6px 0; }

    @container (max-width: 820px) {
      .cm-edit { grid-template-columns: minmax(0, 1fr); }
    }
    :host([narrow]) { --cf-pad: 12px; }
  `, headBarStyles];
}

if (!customElements.get("wa-cameras-editor")) {
  customElements.define("wa-cameras-editor", WaCamerasEditor);
}

declare global {
  interface HTMLElementTagNameMap {
    "wa-cameras-editor": WaCamerasEditor;
  }
}
