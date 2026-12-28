// `<wa-home-map-editor>`: the home's map editor in the panel, built from the
// approved mock boards of one edit page (A: one edit page, B: a room's walls,
// C: the Home style panel). The map is made by the iPhone's scan; here it is
// arranged, reshaped, dressed with devices and styled, all on one page with
// no modes.
//
// The page is a shell round one editing part (`edit-page.ts`). The shell
// owns:
//
// - the bar, one row in the page editor's shape: ‹ Shared, the title and its
//   Alpha tag, the floor picker as a pill where the page editor's page
//   switcher sits (the floor's name and counts; its menu lists each floor
//   with its picture and counts, and adds, renames and deletes a floor), then
//   at the right the view switch, Home style, undo, redo, Saved and ?.
//   ＋ Add (also the key A), on the plan, opens the Add dialog of devices
//   and furniture (`add-dialog.ts`). In the bar: the Flat | Model | Both
//   view switch, Home style with a swatch of the home style's look, which opens the Home
//   style panel (`mode-style.ts`) over the page, closed by ✕, Escape or a
//   click outside it, Undo and Redo (also Cmd or Ctrl Z, Shift for redo,
//   whenever no text field has focus; every other key does nothing while
//   any control of a form has focus), whether the map is saved, and ?,
//   which opens the list of every key by group (also the key ?, ignored
//   while typing; closed by Escape, ?, Done or a press outside it);
// - the side panel on the left, the page's;
// - the stage, which fills all the space the side panel leaves and grows
//   with the window: the floor drawn as the plan look of `tile-art.ts` (floors by
//   finish, walls, doors with their swing, windows, furniture, pools of
//   light, pins), each room's name and size, and over it the page's overlay
//   and its tool rail. Drag empty space, hold Space and drag, or scroll to
//   pan; Ctrl or Cmd and scroll, a pinch, or the dock's buttons to zoom; Fit
//   shows the floor. The floating pill at the top is the page's; the dock at
//   the bottom has the zoom,
//   Fit, the page's Snap and the View menu (the page's switches and Live
//   states), closed by Escape or a press on the stage. Measure (the tool
//   rail's M) clicks
//   two points. Model shows the floor as the tiles' small model (read only,
//   dragged to turn); editing happens in Flat. Both puts the model beside
//   the plan, the
//   plan on the left edited as in Flat and the model on the right following
//   every edit and drag as it happens. The model outlines the picked room or
//   thing in blue. The model's dock has Lights and Daylight in 3D, Turn
//   back, and the Look menu, which picks its look: the tiles' five, or 3D,
//   the whole floor drawn for real by three.js (`scene3d.ts`, loaded only
//   when first picked) with the catalog's furniture and each light lit as
//   Home Assistant says, orbited by dragging and zoomed by scrolling, at
//   night (Lights) or by day (Daylight), at the 3D quality the View menu
//   and the Look menu pick (`quality.ts`: Auto, High or Low, kept in this
//   browser), paused with a quiet note while the browser holds back its
//   drawing context and made again where its camera was when it is back;
// - the hover (`ctx.hover`), as the complication editor's: the pointer
//   resting on the plan or the 3D view, or on a list row, names what a
//   click there would pick (`plan-pick.ts` finds it on the plan, as the
//   page's presses do), and the plan and the 3D view mark it in a paler
//   blue than the pick, never on what is picked; it never picks or saves;
// - the selection, the undo stack and the saves (`editor-session.ts`):
//   every edit is made at once on the page and saved soon after, a drag
//   once on the drop;
// - the page's own dialogs for a yes or no and for one line of text.
//
// The edit page implements `HomeMapPart` (`editor-mode.ts` has the contract
// and the rules). On each draw the shell makes a `HomeMapEditorContext` (the
// map, the floor shown with any drag's preview, the selection, the room
// whose walls are edited, the view and its coordinate helpers, the
// switches, each room's scan as the iPhone made it, read with the map,
// apply, preview, select, editWalls, drag, undo, the dialogs) and asks the
// page for its side panel, overlay, pill, dock and View menu; presses on
// the stage and keys go to the page first, and what it leaves pans, clears
// the selection or zooms. The page draws its own pins while the floor is
// edited (the plan then leaves them out), puts its tool rail and the side
// view over the stage, and takes a device dragged onto the plan.
//
// With no map yet, or a map with no floors, the page is its first run: Start
// a map by hand makes one floor (named after the home's lowest Home
// Assistant floor, which links the two by name as the iPhone does) and
// opens the editor on it with the draw-room tool out; a scan from the iPhone
// fills it as well.
//
// The page follows saves made anywhere else while it is open: it listens on
// `home_map/subscribe`, which names the rev of every save, and checks with
// `home_map/get` (naming the rev it holds, so an unchanged map costs
// nothing) when the tab is shown again or the socket reconnects. With no
// edit of its own waiting, the new map is swapped in quietly, the floor,
// the view and the pick kept where they still exist; with one, the save's
// own conflict path puts the edit on top of the new map. A save that could
// not reach Home Assistant is sent again (`editor-session.ts`) at once when
// the socket is back or the tab is shown, and while any edit is unsaved,
// leaving the page asks first.
//
// The panel loads this module on its own, with one `import()`, when its route
// is `/home-map` (`hook.ts`). Nothing it imports may import `icons.ts`.

import { LitElement, type PropertyValues, type TemplateResult, html, nothing, svg } from "lit";
import { property, state } from "lit/decorators.js";
import { live } from "lit/directives/live.js";
import { chromeTokens } from "../editor-chrome.js";
import { uiIcon } from "../ui-icons.js";
import { fitFoldStyles, fitFolds } from "../watch-pages/fit-folds.js";
import { formStyles, rangeFill } from "../form-styles.js";
import { type HassLike, type OwnerSummary, fetchHomeMap, fetchHomeMapIfChanged, subscribeHomeMap } from "../ha-api.js";
import type { Library } from "../library/model.js";
import type { IconProvider } from "../renderer.js";
import { randomWatchId } from "../watch-pages/edit.js";
import { watchCommandError } from "../watch-pages/save-note.js";
import { type HomeMapOp, addFloor, deleteFloor, homeMapFirstFloor, homeMapThingOfPin, homeStyleOf, renameFloor, setHomeNorth, startHomeMap } from "./edit-ops.js";
import { HomeMapEditPage, homeMapKeyGroups } from "./edit-page.js";
import {
  HOME_MAP_SPLIT_MAX,
  HOME_MAP_SPLIT_MIN,
  homeMapClampSplit,
  homeMapSplitPercent,
  homeMapSplitStacked,
  homeMapStoreSplit,
  homeMapStoreTips,
  homeMapStoredSplit,
  homeMapStoredTips,
} from "./editor-view.js";
import { type HomeMapAddTab, HomeMapAddDialog, homeMapAddDialogStyles } from "./add-dialog.js";
import {
  type HomeMapApplyOptions,
  type HomeMapDeviceChoice,
  type HomeMapDragHandlers,
  type HomeMapEditorContext,
  type HomeMapPageChoice,
  type HomeMapSelection,
  type HomeMapToggles,
  homeMapLampPick,
  homeMapPickedThings,
  homeMapPiecePicked,
  homeMapRoomsPicked,
  homeMapSelectionRoom,
  homeMapSelectionThere,
  homeMapToggleThing,
  sameHomeMapSelection,
} from "./editor-mode.js";
import { type HomeMapDeviceEntry, homeMapDevices, homeMapTogglePick } from "./devices-model.js";
import { HomeMapPageStep, homeMapPageChoices } from "./page-step.js";
import { hmeFloorThumb } from "./editor-parts.js";
import { type HomeMapSaveState, HomeMapSession, homeMapUnsaved } from "./editor-session.js";
import { editorStyles } from "./editor-styles.js";
import {
  type HomeMapView,
  HOME_MAP_ZOOM_STEP,
  homeMapCount,
  homeMapFitView,
  homeMapIsFormControl,
  homeMapIsTypingTarget,
  homeMapOnMac,
  homeMapRoomSizeText,
  homeMapShortcut,
  homeMapToPlan,
  homeMapToScreen,
  homeMapZoomAt,
  homeMapZoomPercent,
} from "./editor-view.js";
import { HOME_MAP_ARRANGE_GRID, HOME_MAP_SHAPE_GRID } from "./draw-tool.js";
import { homeLabelPoint, homePointBounds } from "./geometry.js";
import { homeMapLabelObstacles, homeMapPlaceLabel } from "./free-spot.js";
import { homeMapRoomWaiting, homeMapWaitLabel } from "./waiting.js";
import { HomeStylePanel } from "./mode-style.js";
import {
  type HomeMapDocument,
  type HomeMapFloor,
  type HomeMapLook,
  type HomeMapRead,
  type HomeMapScans,
  type HomePoint,
  homeMapAreaChoices,
  homeMapFloorDeviceCount,
  homeMapFloorName,
  homeMapRoomName,
  readHomeMap,
  sameHomeMapId,
} from "./model.js";
import { homeMapClickPick, homeMapHoverMark, homeMapLiveHover } from "./plan-pick.js";
import { homeMapApi, homeMapReadFailText } from "./save.js";
import type { HomeMap3DInput, HomeMap3DPick, HomeMapScene3D } from "./scene3d.js";
import { homeMapFurnitureBase, homeMapLoad3D } from "./scene3d-load.js";
import {
  type HomeMapQuality,
  type HomeMapQualityChoice,
  homeMapDeviceHints,
  homeMapQualityOf,
  homeMapReadQualityChoice,
  homeMapWriteQualityChoice,
} from "./quality.js";
import { homeMapFloorStairsGoDown, homeMapPlanLook } from "./furniture.js";
import { type HomeMapSkyChoice, type HomeMapSunPlace, homeMapFloorNorth, homeMapSkyFor, homeMapSunPlace } from "./sun.js";
import { keepHomeMap, readHomeMapScansFrom } from "./store.js";
import { homeMapOpenEdgeMarks } from "./open-edges.js";
import { homeMapSwingClashMarks } from "./mode-doors.js";
import { homeMapFloorBelowMarks } from "./floor-stack.js";
import { HOME_TILE_DEFAULT_TURN, HOME_TILE_MODEL_LOOKS, homeTileArt, homeTileGround } from "./tile-art.js";

export const HOME_MAP_UPDATE_TEXT = "Update the HouseLit integration to see the home map here.";
/** The first run: the title, the main button and the line under it. */
export const HOME_MAP_EMPTY_TEXT = "No home map yet";
export const HOME_MAP_START_TEXT = "Start a map by hand";
import { HOME_MAP_SCAN_TEXT } from "./hook.js";
export { HOME_MAP_SCAN_TEXT };

/** A drag shorter than this, in screen pixels, is a click. */
export const HOME_MAP_DRAG_SLOP = 4;
/** How long the zoom must rest before the plan is drawn again at its new
 * scale; meanwhile the last drawing is scaled. */
const REDRAW_AFTER_ZOOM_MS = 140;

/** The words for where the saves stand. */
export function homeMapSaveWords(state: HomeMapSaveState): string {
  return state.kind === "saving" ? "Saving…" : state.kind === "waiting" ? state.text : state.kind === "error" ? "Not saved" : "Saved";
}

// Leaving the page (closing the tab, a reload) with an edit Home Assistant
// does not hold yet asks first, as Home Assistant's own editors do. Moving
// to another screen of the panel or of Home Assistant keeps the page alive,
// and its saves go on trying.
if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", (e: BeforeUnloadEvent) => {
    if (!homeMapUnsaved()) return;
    e.preventDefault();
    e.returnValue = "";
  });
}

/** What `connection` offers to hear it come back, where it does. */
interface HassConnectionEvents {
  addEventListener?(type: "ready", listener: () => void): void;
  removeEventListener?(type: "ready", listener: () => void): void;
}

const MODEL_LOOK_NAMES: Readonly<Record<string, string>> = { night: "Night", warm: "Warm", lines: "Lines", clay: "Clay", blueprint: "Blueprint" };

/** A choice in a dock's View or Look menu. */
interface HomeMapDockItem {
  label: string;
  on: boolean;
  title?: string | undefined;
  /** A heading over the first item of a run with the same group. */
  group?: string;
  /** One of a group's choices, whatever the menu's own items are. */
  radio?: boolean;
  pick(): void;
}

type Dialog =
  | { kind: "confirm"; title: string; text?: string; ok: string; danger?: boolean; done: (v: boolean) => void }
  | { kind: "ask"; title: string; label: string; value: string; ok: string; done: (v: string | undefined) => void };

/** The stage element's part the shell reads: where it is on screen, and
 * pointer capture. A stand-in in tests. */
type StageEl = Pick<Element, "getBoundingClientRect" | "addEventListener" | "removeEventListener"> & Partial<Pick<Element, "setPointerCapture" | "releasePointerCapture">>;

/** The Sky menu's words. */
const SKY_NAMES: Readonly<Record<HomeMapSkyChoice, string>> = { now: "Now", night: "Lights", day: "Daylight" };

export class WaHomeMapEditor extends LitElement {
  @property({ attribute: false }) hass?: HassLike;
  @property({ type: Boolean, reflect: true }) narrow = false;
  @property({ attribute: false }) icons: IconProvider | undefined = undefined;
  @property({ attribute: false }) iconsTick = 0;
  @property({ attribute: false }) capable = false;
  /** Where the panel's bundle was served from, for the furniture models
   * beside it; no 3D look without it. */
  @property({ attribute: false }) bundleUrl: string | undefined = undefined;
  /** Back to the panel's Home; no ‹ Home without it. */
  @property({ attribute: false }) onHome: (() => void) | undefined = undefined;
  /** Open a library page in the page editor (Style's Used on, Edit). */
  @property({ attribute: false }) onOpenPage: ((pageId: string) => void) | undefined = undefined;
  /** The home's watches and iPhones, for the checklist's On a page. */
  @property({ attribute: false }) owners: readonly OwnerSummary[] = [];
  /** Whether iPhones show pages (the panel's word), so they are listed. */
  @property({ attribute: false }) phones = false;

  @state() private unsupported = false;
  @state() private loading = false;
  @state() private loadError?: string;
  @state() private floorId?: string;
  @state() private selection?: HomeMapSelection;
  /** The room whose walls are being edited; undefined while the floor is. */
  @state() private walls?: string;
  /** The Home style panel is open. */
  @state() private styleOpen = false;
  /** Opens on Both, the plan to edit beside the model in 3D. */
  @state() private viewKind: "flat" | "model" | "both" = "both";
  /** Both shows the plan over the model, as that draws the plan bigger. */
  @state() private splitStack = false;
  /** How much of Both the plan takes, in percent (`homeMapSplitPercent`). */
  @state() private split = homeMapStoredSplit();
  /** The how-to lines under the side panel's options show. */
  @state() private tipsShown = homeMapStoredTips();
  @state() private view?: HomeMapView;
  @state() private artScale = 0;
  @state() private stageSize = { width: 0, height: 0 };
  @state() private toggles: HomeMapToggles = { snap: true, grid: false, measure: false, live: true, scan: false };
  /** Each room as the iPhone scanned it; undefined from an integration
   * that keeps none. */
  @state() private scans?: HomeMapScans;
  @state() private measure: { a?: HomePoint; b?: HomePoint; hover?: HomePoint } = {};
  @state() private floorMenu = false;
  /** The dock's View menu (the plan's) or Look menu (the model's) is open. */
  @state() private dockMenu?: "view" | "look" | "sky" | "north";
  @state() private dialog?: Dialog;
  @state() private modelLook?: HomeMapLook;
  /** The model is drawn in real 3D rather than as one of the looks. */
  @state() private model3d = true;
  /** The 3D look by day, a sun coming in; else at night, lights only. */
  /** What the 3D view's sky shows. */
  @state() private skyChoice: HomeMapSkyChoice = "now";
  /** North while its slider is dragged, before it is saved. */
  @state() private northLive: number | undefined;
  @state() private modelTurn?: number;
  @state() private spaceHeld = false;
  /** Bumped to draw again after a change the shell cannot see. */
  @state() private tick = 0;
  /** What a click would pick under the pointer (the context's `hover`). */
  @state() private hover?: HomeMapSelection;
  /** The Add dialog is open, on this tab. */
  @state() private addOpen?: "devices" | "furniture";

  /** The map, its undo stack and its saves; made on the first read. */
  session?: HomeMapSession;
  /** The one edit page, and the Home style panel. */
  readonly page = new HomeMapEditPage();
  readonly stylePanel = new HomeStylePanel();
  /** The checklist's On a page: the library's pages and Add page. */
  readonly pageStep = new HomeMapPageStep(() => {
    this.tick++;
  });

  /** The home's devices, read again only when Home Assistant's own lists
   * change. */
  private devicesHeld: { key: readonly unknown[]; list: HomeMapDeviceEntry[] } | undefined;

  private homeDevices(): HomeMapDeviceEntry[] {
    const h = this.hass;
    const key = [h?.states, h?.entities, h?.devices, h?.areas];
    const held = this.devicesHeld;
    if (held !== undefined && held.key.every((v, i) => v === key[i])) return held.list;
    const list = homeMapDevices(h);
    this.devicesHeld = { key, list };
    return list;
  }

  /** The Add dialog (`add-dialog.ts`): it adds devices through the page's
   * devices part and draws pieces with its furniture pictures. */
  readonly addDialog = new HomeMapAddDialog(this.page.devices, (ctx, piece, cls) => this.page.arrange.piecePic(ctx, piece, cls));

  /** A drag's live result (`ctx.preview`), never saved. */
  private previewDoc?: HomeMapDocument;
  private loadSeq = 0;
  private askedOnce = false;
  /** The view needs fitting to the floor at the next draw. */
  private needFit = true;
  /** The user panned or zoomed, so a resize keeps the view. */
  private userMoved = false;
  private stageEl?: StageEl;
  private observer?: ResizeObserver;
  private observed?: Element;
  private zoomTimer?: ReturnType<typeof setTimeout>;
  private endDrag?: () => void;
  private touches = new Map<number, HomePoint>();
  private artKey = "";
  private artHeld: unknown = nothing;
  private focusedDialog?: Element;
  /** The 3D look while it is on screen; let go, with all it holds on the
   * GPU, as soon as it is not. */
  private scene3d?: HomeMapScene3D;
  private loading3d = false;
  /** Why there is no 3D look: no WebGL to be had, or its chunk would not
   * load. */
  private failed3d?: "webgl" | "load";
  /** The View menu's 3D quality, as kept in this browser. */
  @state() private quality3d: HomeMapQualityChoice = homeMapReadQualityChoice();
  /** The 3D look's first frames came slowly here, so Auto is Low for as
   * long as the page is open. */
  private slow3d = false;
  /** The browser took the 3D look's context away; it stands still. */
  @state() private lost3d = false;
  /** The camera a 3D view made again takes over. */
  private view3d?: { position: [number, number, number]; target: [number, number, number] };
  /** The keys overlay is open. */
  @state() private keysOpen = false;
  /** The connection `home_map/subscribe` and the reconnect listener are on,
   * and the subscription's end. */
  private listenedTo?: unknown;
  private readyConnection?: HassConnectionEvents;
  private unsubscribe?: Promise<(() => Promise<void>) | undefined>;
  /** The rev a save elsewhere was last heard at, until the map at it is
   * read or a save of this page's own brings it. */
  private heardRev?: number;
  /** A check for a newer map is out. */
  private checking = false;

  override connectedCallback(): void {
    super.connectedCallback();
    window.addEventListener("keydown", this.onKey);
    window.addEventListener("keyup", this.onKeyUp);
    this.addEventListener("pointerdown", this.onAnyDown, true);
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", this.onVisible);
    if (this.askedOnce) {
      void this.load(true);
      this.listen();
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.pageStep.stop();
    window.removeEventListener("keydown", this.onKey);
    window.removeEventListener("keyup", this.onKeyUp);
    this.removeEventListener("pointerdown", this.onAnyDown, true);
    if (typeof document !== "undefined") document.removeEventListener("visibilitychange", this.onVisible);
    this.stopListening();
    this.endDrag?.();
    this.observer?.disconnect();
    this.observed = undefined;
    if (this.zoomTimer !== undefined) clearTimeout(this.zoomTimer);
    this.loadSeq++;
    this.drop3d();
  }

  protected override willUpdate(_changed: PropertyValues): void {
    if (this.hass && this.capable && !this.askedOnce) {
      this.askedOnce = true;
      void this.load();
    }
    // Once per connection: a new one (Home Assistant hands the panel a new
    // `hass` after a reload of the frontend) is listened on afresh.
    if (this.askedOnce) this.listen();
    // The checklist's On a page follows the library while the page is open.
    this.pageStep.owners = this.owners;
    this.pageStep.phones = this.phones;
    if (this.askedOnce) this.pageStep.follow(this.hass);
    const floor = this.baseFloor();
    if (this.needFit && floor !== undefined && this.stageSize.width > 0) this.fit();
  }

  protected override updated(): void {
    // A dialog just opened takes the focus: its field, else its button.
    const dialog = this.renderRoot.querySelector?.(".hme-dialog");
    if (dialog instanceof Element && dialog !== this.focusedDialog) {
      this.focusedDialog = dialog;
      (dialog.querySelector("input") ?? dialog.querySelector(".primary"))?.focus?.();
      dialog.querySelector("input")?.select?.();
    } else if (dialog === null) {
      this.focusedDialog = undefined;
    }
    const stage = this.renderRoot.querySelector?.(".hme-stage");
    if (stage instanceof Element && stage !== this.observed && typeof ResizeObserver !== "undefined") {
      this.observer ??= new ResizeObserver((entries) => {
        const box = entries[entries.length - 1]?.contentRect;
        if (box !== undefined) this.resizeStage(box.width, box.height);
      });
      if (this.observed !== undefined) this.observer.unobserve(this.observed);
      this.observer.observe(stage);
      this.observed = stage;
    }
    this.syncSplit();
    // Nothing picked: the side panel's sections open while the column has
    // room for them (`fit-folds.ts`).
    fitFolds(this.renderRoot.querySelector?.<HTMLElement>(".hme-insp") ?? null, this.page.folds, () => this.requestUpdate());
    // Draw the plan again at its new scale once the zoom rests.
    if (this.view !== undefined && this.view.scale !== this.artScale && this.zoomTimer === undefined) {
      this.zoomTimer = setTimeout(() => {
        this.zoomTimer = undefined;
        if (this.view !== undefined) this.artScale = this.view.scale;
      }, REDRAW_AFTER_ZOOM_MS);
    }
    this.sync3d();
  }

  // ── the 3D look ────────────────────────────────────────────────────────

  /** What the 3D look draws now: the floor shown with any drag's preview,
   * the live states, the picked room or thing. */
  private input3d(): HomeMap3DInput | undefined {
    const floor = this.shownFloor();
    if (floor === undefined) return undefined;
    const sel = this.selection;
    const things = homeMapPickedThings(sel);
    const roomId = homeMapSelectionRoom(sel);
    const mark = things.length > 0 ? { things }
      : sel?.kind === "wall" || sel?.kind === "opening" ? { piece: sel }
      : roomId === undefined ? undefined : { roomId };
    const place = homeMapSunPlace(this.hass?.states);
    const north = homeMapFloorNorth(this.doc === null ? null : { ...this.doc, north: this.northLive ?? this.doc.north }, floor);
    return { floor, states: this.toggles.live ? this.hass?.states : undefined, decor: (this.previewDoc ?? this.doc)?.decor, mark, sky: homeMapSkyFor(this.skyChoiceNow(place), place, north), stairsDown: this.stairsDown(floor) };
  }

  /** Which way Both splits, for the stage's size and the floor's shape. */
  private syncSplit(): void {
    if (this.viewKind !== "both") return;
    const wrap = this.renderRoot.querySelector?.(".hme-stage-wrap");
    const floor = this.baseFloor();
    const bounds = floor === undefined ? undefined : homePointBounds(floor.rooms.flatMap((r) => r.outline));
    if (!(wrap instanceof Element) || bounds === undefined) return;
    const box = wrap.getBoundingClientRect();
    const stack = homeMapSplitStacked(box.width, box.height, bounds.maxX - bounds.minX, bounds.maxY - bounds.minY);
    if (stack !== this.splitStack) this.splitStack = stack;
  }

  /** After each draw: the 3D look in its place on the page and drawing what
   * the page shows, loaded the first time; let go when it is off the
   * page. */
  private sync3d(): void {
    const host = this.renderRoot.querySelector?.(".hme-3d-host");
    const input = this.input3d();
    if (!(host instanceof HTMLElement) || input === undefined || this.bundleUrl === undefined) {
      this.drop3d();
      return;
    }
    if (this.scene3d !== undefined) {
      this.scene3d.attach(host);
      this.scene3d.update(input, this.modelTurnNow());
      this.scene3d.setHover(this.hoverFor3d());
      // A view made again after the context came back takes the old one's
      // camera, once the floor is framed.
      if (this.view3d !== undefined) {
        this.scene3d.setView(this.view3d);
        this.view3d = undefined;
      }
      return;
    }
    if (this.loading3d || this.failed3d !== undefined) return;
    this.loading3d = true;
    const base = homeMapFurnitureBase(this.bundleUrl);
    void homeMapLoad3D().then(
      (m) => {
        this.loading3d = false;
        if (!this.isConnected) return;
        try {
          if (this.scene3d === undefined) {
            const quality = this.quality3dNow();
            // Auto times the first frames at High, and drops to Low when
            // they come slowly.
            const scene = new m.HomeMapScene3D(base, quality, this.quality3d === "auto" && quality === "high");
            scene.onPick = (pick, keys) => this.pick3d(pick, keys);
            scene.onHover = (pick) => this.hover3d(pick);
            scene.onFaceDrag = (drag) => {
              const ctx = this.context();
              if (ctx !== undefined) this.page.shape.faceDrag(ctx, drag);
              this.tick++;
            };
            scene.onContextLost = () => { this.lost3d = true; };
            scene.onContextRestored = () => this.restart3d();
            scene.onSlow = () => {
              this.slow3d = true;
              if (this.quality3d === "auto") this.scene3d?.setQuality(this.quality3dNow());
              this.tick++;
            };
            this.scene3d = scene;
          }
        } catch {
          // No WebGL here: the browser has it turned off, or the chip has
          // none to give.
          this.failed3d = "webgl";
        }
        this.tick++;
      },
      () => {
        this.loading3d = false;
        this.failed3d = "load";
        this.tick++;
      },
    );
  }

  /** What the 3D look draws at now: the View menu's choice, Auto read for
   * this device and what its first frames showed. */
  private quality3dNow(): HomeMapQuality {
    return homeMapQualityOf(this.quality3d, homeMapDeviceHints(this.slow3d));
  }

  /** The View menu's 3D quality: kept in this browser, and the view on
   * screen switched to it as it runs. */
  setQuality3d(choice: HomeMapQualityChoice): void {
    this.quality3d = choice;
    homeMapWriteQualityChoice(choice);
    this.scene3d?.setQuality(this.quality3dNow());
  }

  /** A new 3D view in place of one whose context was lost: made from the
   * map shown, with the old one's camera, by the next draw (`sync3d`). Also
   * the 3D paused note's Start again, for a browser that never gives the
   * context back. */
  restart3d(): void {
    if (this.scene3d !== undefined) this.view3d = this.scene3d.view();
    this.drop3d();
    this.lost3d = false;
    this.tick++;
  }

  /** A click on the 3D look picks what it found, as a click on the plan
   * does: a thing, a light's pin, a wall, a door or window, or a room, empty
   * space picking nothing. A click on a door with no partner starts Connect,
   * and a click on a door Connect offers connects it. With Cmd or Ctrl
   * (`keys.add`) a thing or a light is added to the pick or taken out, as on
   * the plan, and anything else leaves the pick as it is. A pin a thing holds
   * is its thing, picked or added as the thing. */
  pick3d(found: HomeMap3DPick | undefined, keys: { add: boolean } = { add: false }): void {
    if (this.dialog !== undefined) return;
    this.floorMenu = false;
    const floor = this.baseFloor();
    const lamp = found?.kind === "pin" && floor !== undefined ? homeMapThingOfPin(floor, found.pinId) : undefined;
    const pick: HomeMap3DPick | undefined = lamp === undefined ? found : { kind: "object", roomId: lamp.roomId, object: lamp.object };
    if (keys.add) {
      if (pick?.kind === "object") this.select(homeMapToggleThing(this.selection, { roomId: pick.roomId, object: pick.object }));
      else if (pick?.kind === "pin") this.select(homeMapTogglePick(this.selection, pick.pinId));
      return;
    }
    const ctx = this.context();
    if (ctx !== undefined) {
      if (pick?.kind === "opening" && this.page.doors.pickDoor(ctx, pick.roomId, pick.opening)) return;
      this.page.doors.stop(ctx);
    }
    this.select(pick);
    if (pick?.kind === "opening" && ctx !== undefined) this.page.doors.clicked(this.context() ?? ctx, pick.roomId, pick.opening);
  }

  private drop3d(): void {
    this.scene3d?.dispose();
    this.scene3d = undefined;
    this.lost3d = false;
  }

  // ── the hover ──────────────────────────────────────────────────────────

  /** Set or clear what a click would pick under the pointer (`ctx.hover`);
   * the same again draws nothing. It never changes the pick or saves. */
  setHover(hover: HomeMapSelection | undefined): void {
    if (!sameHomeMapSelection(hover, this.hover)) this.hover = hover;
  }

  /** The pointer resting on the 3D look over what a click there would
   * pick, as `pick3d` reads a click: a light a lamp holds is its lamp.
   * Nothing while a dialog is open. */
  hover3d(found: HomeMap3DPick | undefined): void {
    if (this.dialog !== undefined) {
      this.setHover(undefined);
      return;
    }
    this.setHover(found?.kind === "pin" ? homeMapLampPick(this.baseFloor(), { kind: "pin", pinId: found.pinId }) : found);
  }

  /** The hover as the 3D look marks it: a room, a thing, a wall, a door or
   * window, or a light's pin, unless it is picked already (the pick's own
   * outline shows it). */
  private hoverFor3d(): HomeMap3DPick | undefined {
    const h = homeMapLiveHover(this.hover, this.selection);
    if (h === undefined) return undefined;
    if (h.kind === "pin") return { kind: "pin", pinId: h.pinId };
    if (h.kind === "object") return { kind: "object", roomId: h.roomId, object: h.object };
    if (h.kind === "wall") return { kind: "wall", roomId: h.roomId, wall: h.wall };
    if (h.kind === "opening") return { kind: "opening", roomId: h.roomId, opening: h.opening };
    return h.kind === "room" ? { kind: "room", roomId: h.roomId } : undefined;
  }

  /** What a click at plan point `at` would pick, for the plan's hover:
   * nothing for a finger, while Space pans, while a tool other than Pick is
   * out (Measure, drawing, a door or window to place), while the lamp chooser
   * or a dialog is open, or over the handles of what is picked, which take the
   * press. */
  private planHoverAt(ctx: HomeMapEditorContext, e: PointerEvent, at: HomePoint): HomeMapSelection | undefined {
    if (e.pointerType === "touch" || this.spaceHeld || this.dialog !== undefined) return undefined;
    if (this.page.tool(ctx) !== "pick" || this.page.devices.choosing) return undefined;
    const target = e.target as Element | null;
    if (typeof target?.closest === "function" && target.closest("[data-hme=turn], [data-hme=resize], [data-hme^=corner], [data-hme^=mid], [data-hme^=end]") !== null) return undefined;
    return homeMapClickPick(ctx.floor, ctx.toScreen, at, homeMapSelectionRoom(ctx.selection));
  }

  /** Back to the home style's turn: the model looks' turn, and the 3D
   * look's camera framing the whole floor from there. */
  private turnBack(): void {
    this.modelTurn = undefined;
    this.scene3d?.frameFloor(homeStyleOf(this.doc).turn ?? HOME_TILE_DEFAULT_TURN);
  }

  // ── loading ────────────────────────────────────────────────────────────

  private async load(quiet = false): Promise<void> {
    const hass = this.hass;
    if (!hass || !this.capable) return;
    const seq = ++this.loadSeq;
    if (!quiet) {
      this.loading = this.session === undefined;
      this.loadError = undefined;
    }
    try {
      const reply = await fetchHomeMap(hass);
      if (seq !== this.loadSeq) return;
      this.unsupported = false;
      this.loadError = undefined;
      this.show({ doc: readHomeMap(reply?.doc) ?? null, rev: typeof reply?.rev === "number" ? reply.rev : 0 });
      void this.loadScans();
    } catch (err) {
      if (seq !== this.loadSeq) return;
      const { code } = watchCommandError(err);
      if (code === "unknown_command") this.unsupported = true;
      else if (!quiet || this.session === undefined) this.loadError = homeMapReadFailText(err);
    }
    this.loading = false;
  }

  /** Each room as the iPhone scanned it, for Shape's Show scan as it was
   * and Back to the scan: read with the map and again when the switch is
   * turned on, so a scan saved meanwhile shows. A failed read keeps the
   * last one. */
  private async loadScans(): Promise<void> {
    const hass = this.hass;
    if (!hass) return;
    try {
      this.scans = await readHomeMapScansFrom(hass);
    } catch {
      // Kept as last read; the map itself is unaffected.
    }
  }

  /** The library's pages, for a room's Tap opens menu, from the one read
   * the checklist's On a page follows (`page-step.ts`). A room names a page
   * by its page id, which each device opens as its own kind's page: a
   * watch's and an iPhone's page of one id are one choice. A home without
   * the library offers none. */
  private libraryPages(): HomeMapPageChoice[] {
    const lib = this.pageStep.library;
    if (lib === undefined) return [];
    if (this.pagesHeld?.lib !== lib) this.pagesHeld = { lib, pages: homeMapPageChoices(lib) };
    return this.pagesHeld.pages;
  }

  private pagesHeld: { lib: Library; pages: HomeMapPageChoice[] } | undefined;

  private show(read: HomeMapRead): void {
    const hass = this.hass;
    if (hass) keepHomeMap(hass, read);
    if (this.session === undefined) {
      this.session = new HomeMapSession(homeMapApi(this.hassOrThrow()), read, () => {
        this.afterChange();
        this.catchUp();
      }, (saved) => {
        if (this.hass) keepHomeMap(this.hass, saved);
      });
      this.needFit = true;
    } else if (!this.session.load(read)) {
      return;
    }
    this.afterChange();
  }

  // ── saves made elsewhere ───────────────────────────────────────────────

  /** Listen on the current connection, once: `home_map/subscribe` for each
   * save made anywhere, and the socket's `ready` for its coming back. Only
   * while on the page. An integration older than the subscription refuses
   * it, and the page then hears of a save when the tab is shown again. */
  private listen(): void {
    const hass = this.hass;
    const connection = hass?.connection;
    if (hass === undefined || connection === undefined || !this.capable || !this.isConnected) return;
    if (connection === this.listenedTo) return;
    this.stopListening();
    this.listenedTo = connection;
    const events = connection as unknown as HassConnectionEvents;
    if (typeof events.addEventListener === "function") {
      events.addEventListener("ready", this.onReconnect);
      this.readyConnection = events;
    }
    if (typeof connection.subscribeMessage !== "function") return;
    this.unsubscribe = subscribeHomeMap(hass, (rev) => this.heard(rev)).catch(() => undefined);
  }

  private stopListening(): void {
    this.readyConnection?.removeEventListener?.("ready", this.onReconnect);
    this.readyConnection = undefined;
    this.listenedTo = undefined;
    const unsubscribe = this.unsubscribe;
    this.unsubscribe = undefined;
    // A socket already closed has nothing left to end.
    void unsubscribe?.then((off) => off?.()).catch(() => undefined);
  }

  /** The socket is back: send a save that waits at once, and look for a map
   * saved elsewhere meanwhile. */
  private readonly onReconnect = (): void => {
    this.session?.retryNow();
    void this.recheck();
  };

  /** The tab is shown again: the same as the socket coming back, since a
   * hidden tab's socket may have been closed and its timers held back. */
  private readonly onVisible = (): void => {
    if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
    this.session?.retryNow();
    void this.recheck();
  };

  /** `home_map/subscribe` named a rev: the map is read again when it is not
   * the one shown, unless an edit of this page waits to be saved, whose
   * save meets the new map on its own (a conflict, then the edit made again
   * on top of it). A save of this page's own is heard too, before its
   * answer, and is not read again: by then the session holds its rev. */
  heard(rev: number): void {
    this.heardRev = rev;
    this.catchUp();
  }

  /** Read the map a heard rev names, once nothing of this page's is waiting
   * to be saved. Called again each time the session changes. */
  private catchUp(): void {
    const session = this.session;
    const rev = this.heardRev;
    if (session === undefined || rev === undefined || session.busy || this.checking) return;
    if (rev === session.confirmed.rev) {
      this.heardRev = undefined;
      return;
    }
    void this.recheck();
  }

  /**
   * Ask Home Assistant for the map unless it still holds the rev shown
   * (`not_modified`), and swap a newer one in quietly: the floor, the view,
   * the room whose walls are edited and the pick stay while they are still
   * on it (`afterChange`). Nothing while an edit of this page waits to be
   * saved. A failed check changes nothing; the next save heard, the socket
   * coming back or the tab shown tries again.
   */
  async recheck(): Promise<void> {
    const hass = this.hass;
    const session = this.session;
    if (hass === undefined || session === undefined || !this.capable || session.busy || this.checking) return;
    this.checking = true;
    const asked = this.heardRev;
    let answered = false;
    try {
      const reply = await fetchHomeMapIfChanged(hass, session.confirmed.rev);
      answered = true;
      if (reply !== undefined && this.session === session && !session.busy) {
        this.previewDoc = undefined;
        this.show({ doc: readHomeMap(reply.doc) ?? null, rev: typeof reply.rev === "number" ? reply.rev : 0 });
        void this.loadScans();
      }
    } catch {
      // Kept as shown; tried again on the next save heard.
    } finally {
      this.checking = false;
    }
    // Home Assistant answered with the map it holds now, so the rev heard
    // before asking is dealt with; one heard while the check was out may
    // name a newer map still. A check that failed is not tried again here,
    // or a dropped socket would be asked in a loop.
    if (!answered) return;
    if (this.heardRev === asked) this.heardRev = undefined;
    else this.catchUp();
  }

  private hassOrThrow(): HassLike {
    const hass = this.hass;
    if (hass === undefined) throw new Error("no hass");
    return hass;
  }

  /** After the map changed: the floor shown still on it, the room whose
   * walls are edited still on that floor, the selection still there, and a
   * draw. */
  private afterChange(): void {
    const floors = this.session?.doc?.floors ?? [];
    if (!floors.some((f) => sameHomeMapId(f.id, this.floorId))) {
      this.floorId = floors[0]?.id;
      this.needFit = true;
    }
    if (!homeMapSelectionThere(this.baseFloor(), this.selection)) this.selection = undefined;
    if (!homeMapSelectionThere(this.baseFloor(), this.hover)) this.hover = undefined;
    this.tick++;
  }

  // ── the map and the floor ──────────────────────────────────────────────

  private get doc(): HomeMapDocument | null {
    return this.session?.doc ?? null;
  }

  /** The floor shown, without a preview. */
  private baseFloor(): HomeMapFloor | undefined {
    const floors = this.doc?.floors ?? [];
    return floors.find((f) => sameHomeMapId(f.id, this.floorId)) ?? floors[0];
  }

  /** Which way the map picks for stairs on `floor` that have no `goes` of
   * their own (`homeMapFloorStairsGoDown`), read against the map's floors. */
  private stairsDown(floor: HomeMapFloor): boolean {
    const floors = (this.doc?.floors ?? []).map((f) => (sameHomeMapId(f.id, floor.id) ? floor : f));
    return homeMapFloorStairsGoDown(floors.some((f) => sameHomeMapId(f.id, floor.id)) ? floors : [...floors, floor], floor.id);
  }

  /** The floor shown with a drag's preview made on it. */
  private shownFloor(): HomeMapFloor | undefined {
    const base = this.baseFloor();
    if (base === undefined || this.previewDoc === undefined) return base;
    return this.previewDoc.floors.find((f) => sameHomeMapId(f.id, base.id)) ?? base;
  }

  // ── edits ──────────────────────────────────────────────────────────────

  /** Make an edit (`ctx.apply`). */
  apply(op: HomeMapOp, options: HomeMapApplyOptions = {}): boolean {
    const session = this.session;
    if (session === undefined) return false;
    this.previewDoc = undefined;
    if (!session.apply(op)) {
      this.tick++;
      return false;
    }
    if (options.floorId !== undefined) this.floorId = options.floorId;
    if (options.select !== undefined) this.selection = homeMapLampPick(this.baseFloor(), options.select ?? undefined);
    this.afterChange();
    return true;
  }

  preview(op: HomeMapOp | undefined): void {
    const doc = this.doc;
    this.previewDoc = op === undefined || doc === null ? undefined : op(doc) ?? this.previewDoc;
    this.tick++;
  }

  undo(): void {
    this.previewDoc = undefined;
    if (this.session?.undo() === true) this.afterChange();
  }

  redo(): void {
    this.previewDoc = undefined;
    if (this.session?.redo() === true) this.afterChange();
  }

  /** Pick something (`ctx.select`); a light a lamp holds picks its lamp. */
  select(selection: HomeMapSelection | undefined): void {
    this.selection = homeMapLampPick(this.baseFloor(), selection);
  }

  setFloor(floorId: string): void {
    const ctx = this.context();
    if (ctx !== undefined) this.page.leave?.(ctx);
    this.floorId = floorId;
    this.selection = undefined;
    this.floorMenu = false;
    this.measure = {};
    this.needFit = true;
    this.userMoved = false;
  }

  setToggle(key: keyof HomeMapToggles, on: boolean): void {
    this.toggles = { ...this.toggles, [key]: on };
    if (key === "measure") this.measure = {};
    if (key === "scan" && on) void this.loadScans();
  }

  /** The page's own yes or no. */
  confirm(o: { title: string; text?: string; ok: string; danger?: boolean }): Promise<boolean> {
    this.dialog?.kind === "confirm" ? this.dialog.done(false) : this.dialog?.done(undefined);
    return new Promise((resolve) => {
      this.dialog = { kind: "confirm", ...o, done: (v) => { this.dialog = undefined; resolve(v); } };
    });
  }

  /** The page's own line of text. */
  ask(o: { title: string; label: string; value: string; ok: string }): Promise<string | undefined> {
    this.dialog?.kind === "confirm" ? this.dialog.done(false) : this.dialog?.done(undefined);
    return new Promise((resolve) => {
      this.dialog = { kind: "ask", ...o, done: (v) => { this.dialog = undefined; resolve(v); } };
    });
  }

  /** The stage's size, from its observer; the first one fits the floor. */
  resizeStage(width: number, height: number): void {
    const first = this.stageSize.width === 0;
    this.stageSize = { width, height };
    if (first || !this.userMoved) this.needFit = true;
  }

  /** Show the whole floor. */
  fit(): void {
    const { width, height } = this.stageSize;
    if (width <= 0) return;
    this.view = homeMapFitView(this.baseFloor(), width, height);
    this.artScale = this.view.scale;
    this.needFit = false;
    this.userMoved = false;
  }

  /** Show the rooms of what is picked; nothing with none. Kept through a
   * resize of the stage, as a pan or a zoom is. */
  fitPicked(): void {
    const { width, height } = this.stageSize;
    const floor = this.baseFloor();
    if (width <= 0 || floor === undefined) return;
    const rooms = homeMapRoomsPicked(floor, this.selection);
    if (rooms.length === 0) return;
    this.view = homeMapFitView({ ...floor, rooms, pins: [] }, width, height);
    this.artScale = this.view.scale;
    this.needFit = false;
    this.userMoved = true;
  }

  zoomBy(factor: number, at?: HomePoint): void {
    if (this.view === undefined) return;
    this.view = homeMapZoomAt(this.view, factor, at ?? [this.stageSize.width / 2, this.stageSize.height / 2]);
    this.userMoved = true;
  }

  // ── the context the page is handed ─────────────────────────────────────

  /** The context for the page, or undefined before a map with a floor is
   * in. */
  context(): HomeMapEditorContext | undefined {
    const doc = this.doc;
    const floor = this.shownFloor();
    if (doc === null || floor === undefined) return undefined;
    const view = this.view ?? { scale: 40, ox: 0, oy: 0 };
    const session = this.session;
    return {
      hass: this.hass,
      icons: this.icons,
      doc,
      floor,
      selection: this.selection,
      view,
      stage: this.stageSize,
      toggles: this.toggles,
      pages: this.libraryPages(),
      areas: homeMapAreaChoices(this.hass),
      scans: this.scans,
      furnitureBase: this.bundleUrl === undefined ? undefined : homeMapFurnitureBase(this.bundleUrl),
      canUndo: session?.canUndo ?? false,
      canRedo: session?.canRedo ?? false,
      toScreen: (p) => homeMapToScreen(view, p),
      px: (m) => m * view.scale,
      toPlan: (x, y) => this.toPlan(x, y),
      apply: (op, options) => this.apply(op, options),
      preview: (op) => this.preview(op),
      decor: (this.previewDoc ?? this.doc)?.decor,
      showModel: this.viewKind !== "flat" || !this.model3d || this.bundleUrl === undefined ? undefined : () => { this.viewKind = "both"; },
      select: (sel) => this.select(sel),
      setFloor: (id) => this.setFloor(id),
      setToggle: (key, on) => this.setToggle(key, on),
      drag: (e, handlers) => this.drag(e, handlers),
      undo: () => this.undo(),
      redo: () => this.redo(),
      confirm: (o) => this.confirm(o),
      ask: (o) => this.ask(o),
      newId: () => randomWatchId(),
      note: (kind, text) => {
        if (this.session !== undefined) this.session.note = { kind, text };
        this.tick++;
      },
      redraw: () => {
        this.tick++;
      },
      hover: this.hover,
      setHover: (hover) => this.setHover(hover),
      openAdd: (tab, choice) => this.openAdd(tab, choice),
      openPage: this.onOpenPage,
      devices: this.homeDevices(),
      pageStep: this.pageStep,
      roomNameBoxes: () => this.labelsHeld?.taken ?? [],
    };
  }

  /** Open the Add dialog on a tab (`ctx.openAdd`, the bar's ＋ Add, the key
   * A), or to choose a thing's device (`choice`): the floor menu and the
   * Home style panel close first. */
  openAdd(tab: HomeMapAddTab = "devices", choice?: HomeMapDeviceChoice): void {
    const ctx = this.context();
    if (ctx === undefined) return;
    this.floorMenu = false;
    if (this.styleOpen) this.closeStyle();
    this.addDialog.open(ctx, tab, choice);
    this.addOpen = tab;
  }

  /** Close the Add dialog, the focus going back to ＋ Add (a lamp chooser
   * an add opened takes it from there). */
  closeAdd(): void {
    if (this.addOpen === undefined) return;
    this.addOpen = undefined;
    void this.updateComplete.then(() => {
      const button = this.renderRoot?.querySelector?.(".hme-add-btn") as { focus?: () => void } | null | undefined;
      button?.focus?.();
    });
  }

  private toPlan(clientX: number, clientY: number): HomePoint {
    const rect = this.stageEl?.getBoundingClientRect() ?? { left: 0, top: 0 };
    return homeMapToPlan(this.view ?? { scale: 40, ox: 0, oy: 0 }, [clientX - rect.left, clientY - rect.top]);
  }

  private stagePoint(e: { clientX: number; clientY: number }): HomePoint {
    const rect = this.stageEl?.getBoundingClientRect() ?? { left: 0, top: 0 };
    return [e.clientX - rect.left, e.clientY - rect.top];
  }

  /** Follow a press as a drag (`ctx.drag`): the pointer captured, moves
   * past the slop reported once a frame, then the end, or the cancel when
   * the drag is dropped first (`endDrag`: a pinch, another drag, the page
   * closing), with no move left waiting for its frame. */
  private drag(e: PointerEvent, handlers: HomeMapDragHandlers): void {
    const el = this.stageEl;
    if (el === undefined) return;
    this.endDrag?.();
    const sx = e.clientX;
    const sy = e.clientY;
    let moved = false;
    let last: PointerEvent | undefined;
    let frame = 0;
    const raf = typeof requestAnimationFrame === "function" ? requestAnimationFrame : undefined;
    const flush = () => {
      frame = 0;
      if (last !== undefined) handlers.move(this.toPlan(last.clientX, last.clientY), last);
    };
    try {
      el.setPointerCapture?.(e.pointerId);
    } catch {
      /* a synthetic press has no pointer to capture */
    }
    const move = (ev: Event) => {
      const p = ev as PointerEvent;
      if (p.pointerId !== e.pointerId) return;
      if (!moved && Math.hypot(p.clientX - sx, p.clientY - sy) < HOME_MAP_DRAG_SLOP) return;
      moved = true;
      last = p;
      if (raf === undefined) flush();
      else if (frame === 0) frame = raf(flush);
    };
    const finish = (ev: Event) => {
      const p = ev as PointerEvent;
      if (p.pointerId !== e.pointerId) return;
      cleanup();
      if (frame !== 0) {
        cancelAnimationFrame(frame);
        flush();
      }
      handlers.end(this.toPlan(p.clientX, p.clientY), p, moved);
    };
    const cleanup = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", finish);
      el.removeEventListener("pointercancel", finish);
      try {
        el.releasePointerCapture?.(e.pointerId);
      } catch {
        /* already released */
      }
      if (this.endDrag === drop) this.endDrag = undefined;
    };
    const drop = () => {
      cleanup();
      if (frame !== 0) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      handlers.cancel?.();
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", finish);
    el.addEventListener("pointercancel", finish);
    this.endDrag = drop;
  }

  // ── the stage's presses ────────────────────────────────────────────────

  /** A press on the stage: a pinch's second finger, the model's turn, a
   * pan (middle button, Space, or a press the page leaves), a measure, or
   * the page's. */
  onStageDown(e: PointerEvent): void {
    this.stageEl = e.currentTarget as unknown as StageEl;
    this.floorMenu = false;
    this.dockMenu = undefined;
    // A press lets go of the hover: what it picks is lit as the pick.
    this.setHover(undefined);
    if (this.dialog !== undefined) return;
    if (e.pointerType === "touch") {
      this.touches.set(e.pointerId, [e.clientX, e.clientY]);
      if (this.touches.size === 2) {
        this.endDrag?.();
        this.preview(undefined);
        this.pinch();
        return;
      }
    }
    if (this.viewKind === "model") {
      this.turnModel(e);
      return;
    }
    if (e.button === 1 || this.spaceHeld) {
      e.preventDefault?.();
      this.pan(e, false);
      return;
    }
    if (e.button !== 0) return;
    const ctx = this.context();
    if (ctx === undefined) return;
    if (this.toggles.measure) {
      const at = this.toPlan(e.clientX, e.clientY);
      const m = this.measure;
      this.measure = m.a === undefined || m.b !== undefined ? { a: at } : { a: m.a, b: at };
      return;
    }
    const at = this.toPlan(e.clientX, e.clientY);
    if (this.page.pointerDown?.(ctx, e, at) === true) {
      e.preventDefault?.();
      return;
    }
    this.pan(e, true);
  }

  /** The pointer over the plan: the measure's loose end, the page's hover,
   * and what a click there would pick, tinted (none while a button is
   * down, so a drag or a pan shows none). */
  onStageMove(e: PointerEvent): void {
    this.stageEl = e.currentTarget as unknown as StageEl;
    if (this.touches.has(e.pointerId)) this.touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (e.buttons !== 0 || this.viewKind === "model") {
      this.setHover(undefined);
      return;
    }
    const at = this.toPlan(e.clientX, e.clientY);
    if (this.toggles.measure && this.measure.a !== undefined && this.measure.b === undefined) this.measure = { ...this.measure, hover: at };
    const ctx = this.context();
    if (ctx === undefined) return;
    this.page.hover?.(ctx, at);
    this.setHover(this.planHoverAt(ctx, e, at));
  }

  onStageLeave(): void {
    this.setHover(undefined);
    const ctx = this.context();
    if (ctx !== undefined) this.page.hover?.(ctx, undefined);
  }

  onStageUp(e: PointerEvent): void {
    this.touches.delete(e.pointerId);
  }

  /** Something dragged from the rail over the plan: the page says whether
   * it takes a drop there. */
  onStageDrag(e: DragEvent): void {
    this.stageEl = e.currentTarget as unknown as StageEl;
    const ctx = this.context();
    if (ctx === undefined || this.viewKind === "model" || this.dialog !== undefined) return;
    if (this.page.dragOver?.(ctx, this.toPlan(e.clientX, e.clientY), e) === true) {
      e.preventDefault?.();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
    }
  }

  onStageDragLeave(e: DragEvent): void {
    // Leaving for one of the plan's own parts is not leaving the plan.
    const to = e.relatedTarget as Node | null;
    const from = e.currentTarget as Node | null;
    if (to !== null && from !== null && typeof from.contains === "function" && from.contains(to)) return;
    const ctx = this.context();
    if (ctx !== undefined) this.page.dragOver?.(ctx, undefined, e);
  }

  onStageDrop(e: DragEvent): void {
    this.stageEl = e.currentTarget as unknown as StageEl;
    const ctx = this.context();
    if (ctx === undefined || this.viewKind === "model") return;
    e.preventDefault?.();
    this.page.drop?.(ctx, this.toPlan(e.clientX, e.clientY), e);
  }

  /** Drag the plan about. A click (no move) on empty space clears the
   * selection when `clears`. */
  private pan(e: PointerEvent, clears: boolean): void {
    const start = this.view;
    if (start === undefined) return;
    const sx = e.clientX;
    const sy = e.clientY;
    this.drag(e, {
      move: (_p, ev) => {
        this.view = { ...start, ox: start.ox + ev.clientX - sx, oy: start.oy + ev.clientY - sy };
        this.userMoved = true;
      },
      end: (_p, _ev, moved) => {
        if (!moved && clears) this.selection = undefined;
      },
    });
  }

  /** Two fingers on the stage: they pan and zoom it. */
  private pinch(): void {
    const el = this.stageEl;
    const start = this.view;
    const ids = [...this.touches.keys()];
    if (el === undefined || start === undefined || ids.length < 2) return;
    const at = () => ids.map((id) => this.touches.get(id)!);
    const [p0, q0] = at();
    const d0 = Math.max(Math.hypot(q0![0] - p0![0], q0![1] - p0![1]), 1);
    const rect = el.getBoundingClientRect();
    const m0: HomePoint = [(p0![0] + q0![0]) / 2 - rect.left, (p0![1] + q0![1]) / 2 - rect.top];
    const move = (ev: Event) => {
      const p = ev as PointerEvent;
      if (!this.touches.has(p.pointerId)) return;
      this.touches.set(p.pointerId, [p.clientX, p.clientY]);
      const [a, b] = at();
      const d = Math.max(Math.hypot(b![0] - a![0], b![1] - a![1]), 1);
      const m: HomePoint = [(a![0] + b![0]) / 2 - rect.left, (a![1] + b![1]) / 2 - rect.top];
      const zoomed = homeMapZoomAt(start, d / d0, m0);
      this.view = { ...zoomed, ox: zoomed.ox + m[0] - m0[0], oy: zoomed.oy + m[1] - m0[1] };
      this.userMoved = true;
    };
    const up = (ev: Event) => {
      this.touches.delete((ev as PointerEvent).pointerId);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  }

  /** Drag across the model to turn it. */
  private turnModel(e: PointerEvent): void {
    const start = this.modelTurnNow();
    const sx = e.clientX;
    this.drag(e, {
      move: (_p, ev) => {
        let turn = start + (ev.clientX - sx) * 0.5;
        turn = ((((turn + 180) % 360) + 360) % 360) - 180;
        this.modelTurn = Math.round(turn);
      },
      end: () => undefined,
    });
  }

  private modelTurnNow(): number {
    return this.modelTurn ?? homeStyleOf(this.doc).turn ?? HOME_TILE_DEFAULT_TURN;
  }

  private modelLookNow(): HomeMapLook {
    if (this.modelLook !== undefined) return this.modelLook;
    const look = homeStyleOf(this.doc).look;
    return HOME_TILE_MODEL_LOOKS.includes(look) ? look : "night";
  }

  /** Scroll pans; with Ctrl or Cmd (a trackpad's pinch too) it zooms about
   * the pointer. */
  onWheel(e: WheelEvent): void {
    if (this.viewKind === "model" || this.view === undefined) return;
    this.stageEl = e.currentTarget as unknown as StageEl;
    e.preventDefault?.();
    const scale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
    if (e.ctrlKey || e.metaKey) {
      this.zoomBy(Math.exp(-e.deltaY * scale * 0.0025), this.stagePoint(e));
      return;
    }
    this.view = { ...this.view, ox: this.view.ox - e.deltaX * scale, oy: this.view.oy - e.deltaY * scale };
    this.userMoved = true;
  }

  // ── keys ───────────────────────────────────────────────────────────────

  /** A key anywhere on the page while it is open: nothing while a text
   * field has focus or a dialog is open; undo and redo; nothing more while
   * any other control of a form has focus (a slider, a colour, a menu), so
   * Delete there never removes the picked things; Escape closes the Home style
   * panel, and its map tiles, over the page, take every other key; then Space for panning, the page's
   * keys, then Escape, zoom and fit. */
  readonly onKey = (e: KeyboardEvent): void => {
    // The Add dialog keeps its own keys.
    if (this.dialog !== undefined || this.addOpen !== undefined || this.session === undefined) return;
    // A sheet keeps its own keys.
    if ((this.renderRoot as ParentNode | undefined)?.querySelector?.(".hme-sheet") != null) return;
    const target = (typeof e.composedPath === "function" ? e.composedPath()[0] : undefined) ?? e.target;
    if (homeMapIsTypingTarget(target)) return;
    const shortcut = homeMapShortcut(e, false);
    // The keys overlay takes every key while open: Escape or ? closes it,
    // and nothing else reaches the map behind it.
    if (this.keysOpen) {
      if (e.key === "Escape" || shortcut === "help") {
        e.preventDefault?.();
        this.closeKeys();
      }
      return;
    }
    if (shortcut === "undo" || shortcut === "redo") {
      e.preventDefault?.();
      if (shortcut === "undo") this.undo();
      else this.redo();
      return;
    }
    if (this.styleOpen) {
      if (e.key === "Escape") {
        if (!this.closeMenus()) this.closeStyle();
        return;
      }
      // Over the page it takes every key; beside the stage only those of its
      // own buttons, and the map keeps the rest.
      const at = this.context();
      if (at === undefined || !this.stylePanel.docked(at)) return;
      if ((e.key === " " || e.key === "Enter") && (target as { tagName?: string } | undefined)?.tagName === "BUTTON") return;
    }
    if (homeMapIsFormControl(target)) return;
    if (shortcut === "help") {
      e.preventDefault?.();
      this.openKeys();
      return;
    }
    if (e.key === "Escape" && this.closeMenus()) return;
    if (e.key === " " && !e.repeat) {
      this.spaceHeld = true;
      e.preventDefault?.();
      return;
    }
    // A opens the Add dialog, in any view, unless the lamp chooser is open.
    if (typeof shortcut === "object" && "letter" in shortcut && shortcut.letter === "a" && !this.page.devices.choosing) {
      e.preventDefault?.();
      this.openAdd();
      return;
    }
    if (typeof shortcut === "object" && "letter" in shortcut && shortcut.letter === "z" && this.viewKind !== "model") {
      e.preventDefault?.();
      this.fitPicked();
      return;
    }
    const ctx = this.context();
    const clipKey = shortcut === "copy" || shortcut === "paste" || shortcut === "duplicate";
    if (ctx !== undefined && (this.viewKind !== "model" || clipKey) && this.page.keyDown?.(ctx, e) === true) {
      e.preventDefault?.();
      return;
    }
    switch (shortcut) {
      case "cancel":
        if (this.floorMenu) this.floorMenu = false;
        else if (this.toggles.measure) this.setToggle("measure", false);
        else this.selection = undefined;
        return;
      case "zoomIn":
        this.zoomBy(HOME_MAP_ZOOM_STEP);
        return;
      case "zoomOut":
        this.zoomBy(1 / HOME_MAP_ZOOM_STEP);
        return;
      case "fit":
        this.fit();
        return;
    }
  };

  /** Close every open menu (the Draw list, the dock's View, Look and Sky,
   * the floor menu); whether one was open. */
  private closeMenus(): boolean {
    const any = this.dockMenu !== undefined || this.page.drawOpen || this.floorMenu;
    this.dockMenu = undefined;
    this.floorMenu = false;
    if (this.page.drawOpen) {
      this.page.drawOpen = false;
      this.requestUpdate();
    }
    return any;
  }

  /** Any press in the editor, before its own handler: an open menu closes
   * unless the press is on it or its button, so only one menu is ever open
   * and a press anywhere else puts it away. */
  private readonly onAnyDown = (e: PointerEvent): void => {
    const path = typeof e.composedPath === "function" ? e.composedPath() : [];
    const on = (selector: string) => path.some((n) => typeof (n as Element).matches === "function" && (n as Element).matches(selector));
    if (this.dockMenu !== undefined && !on(".hme-dock-pop, [data-hme-menu]")) this.dockMenu = undefined;
    if (this.floorMenu && !on(".hme-floor-wrap")) this.floorMenu = false;
    if (this.page.drawOpen && !on(".hme-drawlist, .hme-rtool-draw")) {
      this.page.drawOpen = false;
      this.requestUpdate();
    }
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    if (e.key === " ") this.spaceHeld = false;
  };

  // ── the keys overlay ───────────────────────────────────────────────────

  /** Open the list of every key, closing any menu that was open; its Done
   * button takes the focus, so Enter or Space closes it too. */
  openKeys(): void {
    this.floorMenu = false;
    this.dockMenu = undefined;
    this.spaceHeld = false;
    this.keysOpen = true;
    void this.updateComplete.then(() => {
      ((this.renderRoot as ParentNode | undefined)?.querySelector?.(".hme-keys-box .hme-keys-done") as HTMLElement | null | undefined)?.focus?.();
    });
  }

  closeKeys(): void {
    this.keysOpen = false;
  }

  /** The keys overlay: every shortcut by group (`homeMapKeyGroups`). It
   * closes with Escape, ?, its Done button, the bar's ? button or a press
   * outside it. */
  private renderKeys(): TemplateResult | typeof nothing {
    if (!this.keysOpen) return nothing;
    const groups = homeMapKeyGroups(homeMapOnMac());
    return html`<div class="hme-scrim" @pointerdown=${(e: Event) => { if (e.target === e.currentTarget) this.closeKeys(); }}>
      <div class="hme-keys-box" role="dialog" aria-modal="true" aria-labelledby="hme-keys-title">
        <div class="hme-keys-top"><h3 id="hme-keys-title">Keys</h3><span class="hme-flex"></span>
          <button type="button" class="hme-tb hme-keys-done" @click=${() => this.closeKeys()}>Done</button></div>
        <div class="hme-keys-groups">
          ${groups.map((g) => html`<section class="hme-keys-group" aria-label=${g.title}><h4>${g.title}</h4>
            <dl class="hme-keys">${g.keys.map(([k, what]) => html`<dt><kbd>${k}</kbd></dt><dd>${what}</dd>`)}</dl></section>`)}
        </div>
      </div>
    </div>`;
  }

  // ── the Home style panel ───────────────────────────────────────────────

  /** Open or close the Home style panel. */
  toggleStyle(): void {
    if (this.styleOpen) {
      this.closeStyle();
      return;
    }
    this.floorMenu = false;
    this.styleOpen = true;
  }

  closeStyle(): void {
    this.styleOpen = false;
    this.stylePanel.leave();
  }

  // ── drawing ────────────────────────────────────────────────────────────

  override render(): TemplateResult {
    void this.tick;
    if (!this.capable || this.unsupported) return this.calm(html`<b>${HOME_MAP_UPDATE_TEXT}</b>`);
    if (this.loadError !== undefined) {
      return this.calm(html`<span>Could not read the home map. ${this.loadError}</span>
        <button class="hme-tb" @click=${() => void this.load()}>Try again</button>`);
    }
    if (this.loading || this.session === undefined) return this.calm(html`Loading…`);
    const doc = this.doc;
    if (doc === null || doc.floors.length === 0) return this.renderFirstRun();
    const ctx = this.context()!;
    const note = this.session.note;
    return html`<div class="hme">
      ${this.renderBar(doc, ctx)}
      ${note === undefined ? nothing : html`<div class="hme-note ${note.kind}" role="status"><span>${note.text}</span>
        <button class="hme-link" @click=${() => this.session?.dismissNote()}>Dismiss</button></div>`}
      <div class=${this.tipsShown ? "hme-body tips" : "hme-body"}>
        <aside class="hme-insp" aria-label="Side panel">
          ${this.styleOpen && this.stylePanel.docked(ctx) ? this.stylePanel.panel(ctx, () => this.closeStyle()) : this.page.inspector(ctx)}
          <button type="button" class="hme-link hme-tips-link" aria-pressed=${this.tipsShown ? "true" : "false"} @click=${() => this.toggleTips()}>${this.tipsShown ? "Hide tips" : "Show tips"}</button>
        </aside>
        <section class="hme-stage-wrap ${this.viewKind === "both" && this.splitStack ? "stack" : ""}" style=${`--hme-split:${this.split}%`}>${this.renderStage(ctx)}</section>
      </div>
      ${this.page.sheet?.(ctx) ?? nothing}
      ${this.renderDialog()}
      ${this.addOpen === undefined ? nothing : this.addDialog.render(ctx, () => this.closeAdd())}
      ${this.renderKeys()}
    </div>`;
  }

  private calm(body: TemplateResult): TemplateResult {
    return html`<div class="hme-calm"><div class="hme-empty">${body}</div></div>`;
  }

  /** No map yet, or one with no floors: one button that starts a map by
   * hand, and the line that a scan makes one too. A note from a start that
   * was refused (a map saved elsewhere meanwhile) shows above it. */
  private renderFirstRun(): TemplateResult {
    const note = this.session?.note;
    return html`<div class="hme-calm"><div class="hme-empty hme-first">
      <b>${HOME_MAP_EMPTY_TEXT}</b>
      ${note === undefined ? nothing : html`<span class="hme-first-note ${note.kind}" role="status">${note.text}</span>`}
      <button type="button" class="hme-tb primary hme-start-btn" @click=${() => this.startByHand()}>${HOME_MAP_START_TEXT}</button>
      <span class="hme-first-line">${HOME_MAP_SCAN_TEXT}</span>
      ${this.onHome === undefined ? nothing : html`<button type="button" class="hme-link" @click=${() => this.onHome?.()}>‹ Shared</button>`}
    </div></div>`;
  }

  /**
   * Start a map by hand: one floor, named after the home's lowest Home
   * Assistant floor (`homeMapFirstFloor`), saved as the home's first map,
   * and the editor open on it with the draw-room tool out. Nothing when the
   * map has a floor already.
   */
  startByHand(): void {
    const session = this.session;
    if (session === undefined) return;
    const id = randomWatchId();
    const first = homeMapFirstFloor(this.hass?.floors);
    if (!session.begin((d) => startHomeMap(d, { id, name: first.name, story: first.story }))) return;
    session.note = undefined;
    this.floorId = id;
    this.selection = undefined;
    this.needFit = true;
    this.userMoved = false;
    this.afterChange();
    const ctx = this.context();
    if (ctx !== undefined) this.page.startDrawing(ctx);
  }

  private renderBar(doc: HomeMapDocument, ctx: HomeMapEditorContext): TemplateResult {
    const floor = this.baseFloor()!;
    const state = this.session?.state ?? { kind: "saved" };
    const mac = homeMapOnMac();
    const look = homeStyleOf(doc).look;
    return html`<header class="hme-bar">
      ${this.onHome === undefined ? nothing : html`<button type="button" class="hme-back" @click=${() => this.onHome?.()}>${uiIcon("left")}<span>Shared</span></button><span class="hme-vsep"></span>`}
      <strong class="hme-title">Home map</strong><span class="hme-beta">Alpha</span>
      <span class="hme-vsep" aria-hidden="true"></span>
      <div class="hme-floor-wrap">
        <button type="button" class="hme-floor-btn" aria-label=${`Switch floor: ${homeMapFloorName(floor)}`} aria-haspopup="menu" aria-expanded=${this.floorMenu ? "true" : "false"}
          @click=${() => { this.floorMenu = !this.floorMenu; }}>
          ${uiIcon("layers")}
          <span class="hme-floor-line"><b>${homeMapFloorName(floor)}</b><span class="hme-floor-meta"> · ${homeMapCount(floor.rooms.length, "room")} · ${homeMapCount(homeMapFloorDeviceCount(floor), "device")}</span></span>
          <span class="hme-caret" aria-hidden="true">${uiIcon("down")}</span>
        </button>
        ${this.floorMenu ? this.renderFloorMenu(doc, floor) : nothing}
      </div>
      <span class="hme-flex"></span>
      <div class="hme-seg" role="group" aria-label="View">
        <button type="button" class=${this.viewKind === "flat" ? "on" : ""} aria-pressed=${this.viewKind === "flat" ? "true" : "false"} @click=${() => { this.viewKind = "flat"; }}>Flat</button>
        <button type="button" class=${this.viewKind === "model" ? "on" : ""} aria-pressed=${this.viewKind === "model" ? "true" : "false"} @click=${() => { this.viewKind = "model"; }}>Model</button>
        <button type="button" class=${this.viewKind === "both" ? "on" : ""} aria-pressed=${this.viewKind === "both" ? "true" : "false"}
          title="The plan to edit and the model following it, split the way that draws the plan biggest" @click=${() => { this.viewKind = "both"; }}>Both</button>
      </div>
      <div class="hme-style-wrap">
        ${this.renderStyleButton(look)}
        ${this.styleOpen && !this.stylePanel.docked(ctx) ? this.stylePanel.panel(ctx, () => this.closeStyle()) : nothing}
      </div>
      <span class="hme-undo">
        <button type="button" class="hme-ico" aria-label="Undo" title=${`Undo (${mac ? "⌘Z" : "Ctrl+Z"})`} ?disabled=${!ctx.canUndo} @click=${() => this.undo()}>${uiIcon("undo")}</button>
        <button type="button" class="hme-ico" aria-label="Redo" title=${`Redo (${mac ? "⇧⌘Z" : "Ctrl+Shift+Z"})`} ?disabled=${!ctx.canRedo} @click=${() => this.redo()}>${uiIcon("redo")}</button>
      </span>
      <span class="hme-status ${state.kind}" role="status" title=${state.kind === "error" ? state.text : nothing}>${state.kind === "saved" ? uiIcon("check") : html`<span class="hme-status-dot"></span>`}<span class="hme-status-t">${homeMapSaveWords(state)}</span></span>
      ${this.renderKeysButton()}
    </header>`;
  }

  /** The bar's ?, which opens the keys overlay or closes it. */
  private renderKeysButton(): TemplateResult {
    return html`<button type="button" class="hme-more hme-keys-btn ${this.keysOpen ? "on" : ""}" aria-label="Keys" aria-haspopup="dialog"
      aria-expanded=${this.keysOpen ? "true" : "false"} title="Every key (?)" @click=${() => (this.keysOpen ? this.closeKeys() : this.openKeys())}>?</button>`;
  }

  /** Home style, with a swatch of the home style's look: opens its panel. */
  private renderStyleButton(look: HomeMapLook): TemplateResult {
    return html`<button type="button" class="hme-tb hme-style-btn ${this.styleOpen ? "on" : ""}" aria-haspopup="dialog" aria-expanded=${this.styleOpen ? "true" : "false"}
      title="What the home is made of in 3D, and how the map tiles look" @click=${() => this.toggleStyle()}>
      <span class="hme-style-sw" style=${`background:${homeTileGround(look, 0.2)}`} aria-hidden="true"></span>Home style</button>`;
  }

  private renderFloorMenu(doc: HomeMapDocument, on: HomeMapFloor): TemplateResult {
    return html`<div class="hme-pop" role="menu" aria-label="Floors">
      ${doc.floors.map((f) => html`<div class="hme-pop-row ${sameHomeMapId(f.id, on.id) ? "on" : ""}">
        <button type="button" role="menuitem" class="hme-pop-main" @click=${() => this.setFloor(f.id)}>
          ${hmeFloorThumb(f)}<span class="hme-floor-t"><span>${homeMapFloorName(f)}</span><small>${homeMapCount(f.rooms.length, "room")} · ${homeMapCount(homeMapFloorDeviceCount(f), "device")}</small></span></button>
        <button type="button" class="hme-pop-act" title="Rename" aria-label=${`Rename ${homeMapFloorName(f)}`} @click=${() => void this.renameFloorAsk(f)}>Rename</button>
        <button type="button" class="hme-pop-act danger" title=${doc.floors.length === 1 ? "The map keeps at least one floor" : "Delete"} aria-label=${`Delete ${homeMapFloorName(f)}`}
          ?disabled=${doc.floors.length === 1} @click=${() => void this.deleteFloorAsk(f)}>Delete</button>
      </div>`)}
      <button type="button" class="hme-pop-add" @click=${() => void this.addFloorAsk()}>＋ Add a floor</button>
    </div>`;
  }

  private async addFloorAsk(): Promise<void> {
    this.floorMenu = false;
    const doc = this.doc;
    if (doc === null) return;
    const story = Math.max(...doc.floors.map((f) => f.story)) + 1;
    const name = await this.ask({ title: "Add a floor", label: "Name", value: story === 1 ? "Upstairs" : `Floor ${story + 1}`, ok: "Add floor" });
    if (name === undefined) return;
    const id = randomWatchId();
    if (this.apply((d) => addFloor(d, { id, name, story }), { floorId: id, select: null })) this.needFit = true;
  }

  private async renameFloorAsk(floor: HomeMapFloor): Promise<void> {
    this.floorMenu = false;
    const name = await this.ask({ title: "Rename floor", label: "Name", value: floor.name || homeMapFloorName(floor), ok: "Rename" });
    if (name !== undefined) this.apply((d) => renameFloor(d, floor.id, name));
  }

  private async deleteFloorAsk(floor: HomeMapFloor): Promise<void> {
    this.floorMenu = false;
    const sure = await this.confirm({
      title: `Delete ${homeMapFloorName(floor)}?`,
      text: `Its ${homeMapCount(floor.rooms.length, "room")} and ${homeMapCount(homeMapFloorDeviceCount(floor), "device")} come off the map. Undo brings them back while this page is open.`,
      ok: "Delete floor",
      danger: true,
    });
    if (sure) this.apply((d) => deleteFloor(d, floor.id), { select: null });
  }

  // ── the stage ──────────────────────────────────────────────────────────

  private renderStage(ctx: HomeMapEditorContext): TemplateResult {
    const page = this.page;
    const { width, height } = this.stageSize;
    const model = this.viewKind === "model";
    const both = this.viewKind === "both";
    const pill = model ? nothing : page.pill?.(ctx) ?? nothing;
    const cursor = this.spaceHeld ? "grab" : model ? "ew-resize" : this.toggles.measure ? "crosshair" : page.cursor?.(ctx) ?? "default";
    const empty = ctx.floor.rooms.length === 0;
    const real = this.model3d && this.bundleUrl !== undefined;
    // The model beside the plan, the same size as it; the stage's observer
    // measures the plan, the first stage.
    const side = !both ? nothing : real ? html`<div class="hme-stage model hme-split-r hme-3d">
      ${this.render3d(ctx)}
      ${this.renderModelDock(false)}
    </div>` : html`<div class="hme-stage model hme-split-r" style=${`background:${homeTileGround(this.modelLookNow())}`}>
      <svg class="hme-svg" width="100%" height="100%" viewBox=${`0 0 ${Math.max(width, 1)} ${Math.max(height, 1)}`} style="cursor:ew-resize"
        role="img" aria-label=${`Model of ${homeMapFloorName(ctx.floor)}`}
        @pointerdown=${(e: PointerEvent) => this.onModelDown(e)}>
        ${this.renderModel(ctx, width, height)}
      </svg>
      ${this.renderModelDock(false)}
    </div>`;
    if (model && real) {
      return html`<div class="hme-stage model hme-3d">
        ${this.render3d(ctx)}
        ${this.renderAddButton()}
        ${this.renderDock(ctx)}
      </div>`;
    }
    return html`<div class="hme-stage ${model ? "model" : "rail"} ${both ? "hme-split-l" : ""}" style=${model ? `background:${homeTileGround(this.modelLookNow())}` : ""}>
      <svg class="hme-svg" width="100%" height="100%" viewBox=${`0 0 ${Math.max(width, 1)} ${Math.max(height, 1)}`} style=${`cursor:${cursor}`}
        role="img" aria-label=${`Plan of ${homeMapFloorName(ctx.floor)}`}
        @pointerdown=${(e: PointerEvent) => this.onStageDown(e)}
        @contextmenu=${(e: MouseEvent) => { if (e.ctrlKey) e.preventDefault(); }}
        @pointermove=${(e: PointerEvent) => this.onStageMove(e)}
        @pointerup=${(e: PointerEvent) => this.onStageUp(e)}
        @pointercancel=${(e: PointerEvent) => this.onStageUp(e)}
        @pointerleave=${() => this.onStageLeave()}
        @wheel=${(e: WheelEvent) => this.onWheel(e)}
        @dragover=${(e: DragEvent) => this.onStageDrag(e)}
        @dragleave=${(e: DragEvent) => this.onStageDragLeave(e)}
        @drop=${(e: DragEvent) => this.onStageDrop(e)}>
        ${model ? this.renderModel(ctx, width, height) : this.renderPlan(ctx, width, height)}
      </svg>
      ${pill === nothing ? nothing : html`<div class="hme-pill beside">${pill}</div>`}
      ${model ? nothing : page.stageExtra?.(ctx) ?? nothing}
      ${empty && !model && !page.arrange.draw.active ? html`<div class="hme-stage-empty"><b>No rooms on this floor yet.</b>
        <span>Draw one by hand, or scan this floor with the iPhone.</span>
        <button type="button" class="hme-tb" @click=${() => { const c = this.context(); if (c) page.startDrawing(c); }}>＋ Draw a room by hand</button></div>` : nothing}
      ${this.renderAddButton(pill !== nothing)}
      ${this.renderDock(ctx)}
    </div>${both ? this.renderSplitHandle() : nothing}${side}`;
  }

  /** The Add button, floating in the plan's top left corner (the 3D view's
   * in Model): the one way in for devices and furniture, where the eye
   * already is rather than in the bar, where it was easy to miss. */
  private renderAddButton(compact = false): TemplateResult {
    return html`<button type="button" class="hme-add-btn ${compact ? "compact" : ""}" aria-haspopup="dialog" aria-expanded=${this.addOpen === undefined ? "false" : "true"}
      aria-label="Add device or furniture" title="Add a device or a piece of furniture (A)" @click=${() => this.openAdd()}>
      <span aria-hidden="true">＋</span>${compact ? "Add" : "Add device or furniture"}</button>`;
  }

  /** The bar between the plan and the model: drag it to give one more room,
   * arrow keys step it, a double-click evens them. Kept in this browser. */
  private renderSplitHandle(): TemplateResult {
    const follow = (e: PointerEvent) => {
      const handle = e.currentTarget as HTMLElement;
      const wrap = handle.parentElement?.getBoundingClientRect();
      if (wrap === undefined) return;
      this.split = this.splitStack ? homeMapSplitPercent(e.clientY, wrap.top, wrap.height) : homeMapSplitPercent(e.clientX, wrap.left, wrap.width);
    };
    const save = () => homeMapStoreSplit(this.split);
    return html`<div class="hme-split-handle" role="separator" tabindex="0" aria-orientation=${this.splitStack ? "horizontal" : "vertical"}
      aria-label="Size of the plan and the model" aria-valuemin=${HOME_MAP_SPLIT_MIN} aria-valuemax=${HOME_MAP_SPLIT_MAX} aria-valuenow=${Math.round(this.split)}
      title="Drag to give the plan or the model more room. Double-click to even them."
      @pointerdown=${(e: PointerEvent) => { (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); }}
      @pointermove=${(e: PointerEvent) => { if (e.buttons !== 0) follow(e); }}
      @pointerup=${save}
      @dblclick=${() => { this.split = 50; save(); }}
      @keydown=${(e: KeyboardEvent) => {
        const less = this.splitStack ? "ArrowUp" : "ArrowLeft";
        const more = this.splitStack ? "ArrowDown" : "ArrowRight";
        if (e.key !== less && e.key !== more) return;
        e.preventDefault();
        e.stopPropagation();
        this.split = homeMapClampSplit(this.split + (e.key === less ? -5 : 5));
        save();
      }}><span aria-hidden="true"></span></div>`;
  }

  private toggleTips(): void {
    this.tipsShown = !this.tipsShown;
    homeMapStoreTips(this.tipsShown);
  }

  /** A press on the model beside the plan turns it, as in Model. */
  onModelDown(e: PointerEvent): void {
    if (this.dialog !== undefined || e.button !== 0) return;
    this.stageEl = e.currentTarget as unknown as StageEl;
    this.floorMenu = false;
    this.dockMenu = undefined;
    this.turnModel(e);
  }

  /** The plan, its names and sizes, the page's overlay and the measure. */
  private renderPlan(ctx: HomeMapEditorContext, width: number, height: number) {
    const view = this.view;
    if (view === undefined || width <= 0) return nothing;
    const art = this.planArt(ctx.floor, width, height, this.page.drawsPins?.(ctx) === true ? "none" : "all");
    const k = view.scale / (this.artScale || view.scale);
    return svg`${this.background(view, width, height)}
      <g class="hme-art" transform=${`translate(${view.ox.toFixed(2)} ${view.oy.toFixed(2)}) scale(${k.toFixed(5)})`} pointer-events="none">${art}</g>
      <g class="hme-floor-below" pointer-events="none">${homeMapFloorBelowMarks(ctx)}</g>
      <g class="hme-open-edges" pointer-events="none">${homeMapOpenEdgeMarks(ctx)}</g>
      <g class="hme-swing-clashes" pointer-events="none">${homeMapSwingClashMarks(ctx)}</g>
      ${homeMapHoverMark(ctx.floor, this.hover, this.selection, ctx.toScreen)}
      <g class="hme-labels" pointer-events="none">${this.labels(ctx)}</g>
      <g class="hme-overlay">${this.page.overlay(ctx)}</g>
      ${this.toggles.measure ? this.measureMarks(ctx) : nothing}`;
  }

  /** The plan look drawn at the resting scale, kept while nothing it shows
   * changed (a hover draws the page again but not the plan). `devices`
   * none leaves the pins to the page, which draws its own. */
  private planArt(floor: HomeMapFloor, width: number, height: number, devices: "all" | "none"): unknown {
    const states = this.toggles.live ? this.hass?.states : undefined;
    const scale = this.artScale || this.view!.scale;
    const stairsDown = this.stairsDown(floor);
    const fabric = (this.previewDoc ?? this.doc)?.decor?.fabric;
    const key = `${floorKey(floor)}|${objectKey(states)}|${scale}|${width}|${height}|${this.iconsTick}|${objectKey(this.icons)}|${devices}|${stairsDown}|${fabric}`;
    if (key !== this.artKey) {
      this.artKey = key;
      this.artHeld = homeTileArt({
        floor,
        states,
        look: "plan",
        names: false,
        devices,
        furniture: true,
        // Each thing as the piece the 3D view draws, in its own colours.
        furnitureLook: (object) => homeMapPlanLook(object, stairsDown, fabric),
        furnitureFabric: fabric,
        stairsDown,
        // The wall between two rooms, which each scan measures on its own.
        oneWall: true,
        glow: true,
        width,
        height,
        icons: this.icons,
        frame: { scale, ox: 0, oy: 0 },
      });
    }
    return this.artHeld;
  }

  /** Dots that move with the plan, or the grid while it is on. */
  private background(view: HomeMapView, width: number, height: number) {
    const step = homeMapPiecePicked(this.selection) ? HOME_MAP_SHAPE_GRID : HOME_MAP_ARRANGE_GRID;
    let size = 20;
    if (this.toggles.grid) {
      size = step * view.scale;
      while (size < 8) size *= 10;
    }
    const ox = ((view.ox % size) + size) % size;
    const oy = ((view.oy % size) + size) % size;
    return svg`<defs><pattern id="hme-bg" width=${size} height=${size} patternUnits="userSpaceOnUse" patternTransform=${`translate(${ox.toFixed(1)} ${oy.toFixed(1)})`}>
        ${this.toggles.grid ? svg`<path d=${`M${size} 0V${size}H0`} fill="none" stroke="rgba(255,255,255,0.07)" stroke-width="1" />` : svg`<circle cx="1" cy="1" r="1" fill="rgba(255,255,255,0.09)" />`}
      </pattern></defs>
      <rect class="hme-bg" width=${width} height=${height} fill="url(#hme-bg)" />`;
  }

  /** Each room's name on a dark pill, with how many of its devices wait
   * ("Bedroom · 5 wait") and its size when there is room, standing in free
   * floor: off the furniture, the pins and the names placed before it, with
   * floor showing between them where the room has it, as near the room's
   * label point as it can (`homeMapPlaceLabel`). A name with no free spot
   * is left out. Kept while nothing it reads changed. */
  private labels(ctx: HomeMapEditorContext) {
    const devices = ctx.devices ?? homeMapDevices(ctx.hass);
    const key = `${floorKey(ctx.floor)}|${objectKey(ctx.doc)}|${ctx.view.scale}|${ctx.view.ox}|${ctx.view.oy}|${objectKey(devices)}`;
    if (this.labelsHeld?.key === key) return this.labelsHeld.art;
    const taken: { c: HomePoint; half: readonly [number, number] }[] = [];
    const circles = ctx.floor.pins.map((p) => ({ c: ctx.toScreen(p.at), r: 15 }));
    const art = ctx.floor.rooms.map((room) => {
      const at = homeLabelPoint(room);
      const b = homePointBounds(room.outline);
      if (at === undefined || b === undefined) return nothing;
      const wait = homeMapRoomWaiting(room, devices, ctx.doc).main.length;
      const name = homeMapWaitLabel(homeMapRoomName(room), wait);
      const size = homeMapRoomSizeText(room);
      const roomW = (b.maxX - b.minX) * ctx.view.scale;
      const roomH = (b.maxY - b.minY) * ctx.view.scale;
      const nameW = name.length * 7.4 + 22;
      if (nameW > roomW * 0.95 || roomH < 26) return nothing;
      const both = Math.max(nameW, size.length * 5.8 + 22) <= roomW * 0.95 && roomH >= 48;
      const w = both ? Math.max(nameW, size.length * 5.8 + 22) : nameW;
      const h = both ? 36 : 22;
      const obstacles = homeMapLabelObstacles(room, ctx.toScreen, circles, taken);
      // With its size if it finds a spot, else the name alone; floor
      // showing round it before a spot that only touches the furniture.
      const pills: (readonly [number, number])[] = both ? [[w / 2, h / 2], [nameW / 2, 11]] : [[nameW / 2, 11]];
      const placed = homeMapPlaceLabel(ctx.toScreen(at), pills, obstacles);
      if (placed === undefined) return nothing;
      const show = both && placed.pill === 0;
      const pill = pills[placed.pill]!;
      taken.push({ c: placed.at, half: pill });
      const [x, y] = placed.at;
      const pw = pill[0] * 2;
      const ph = pill[1] * 2;
      return svg`<g class="hme-label"><rect x=${(x - pw / 2).toFixed(1)} y=${(y - ph / 2).toFixed(1)} width=${pw.toFixed(1)} height=${ph} rx=${show ? 9 : 7} fill="rgba(0,0,0,0.6)" />
        <text x=${x.toFixed(1)} y=${(y + (show ? -3 : 4.5)).toFixed(1)} fill="#fff" font-size=${show ? 13 : 12} font-weight="600" text-anchor="middle">${name}</text>
        ${show ? svg`<text x=${x.toFixed(1)} y=${(y + 11).toFixed(1)} fill="#aeaeb2" font-size="10" text-anchor="middle">${size}</text>` : nothing}</g>`;
    });
    this.labelsHeld = { key, art, taken };
    return art;
  }

  /** The names last drawn, what they were drawn from, and their pills'
   * boxes on the stage, which the pins' pills stay off (`roomNameBoxes`). */
  private labelsHeld: { key: string; art: unknown; taken: readonly { c: HomePoint; half: readonly [number, number] }[] } | undefined;

  private measureMarks(ctx: HomeMapEditorContext) {
    const m = this.measure;
    if (m.a === undefined) return svg`<g class="hme-measure"></g>`;
    const end = m.b ?? m.hover;
    const a = ctx.toScreen(m.a);
    if (end === undefined) return svg`<g class="hme-measure" pointer-events="none"><circle cx=${a[0]} cy=${a[1]} r="5" fill="#ff9f0a" /></g>`;
    const b = ctx.toScreen(end);
    const length = Math.hypot(end[0] - m.a[0], end[1] - m.a[1]);
    const mid: HomePoint = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    return svg`<g class="hme-measure" pointer-events="none">
      <line x1=${a[0]} y1=${a[1]} x2=${b[0]} y2=${b[1]} stroke="#ff9f0a" stroke-width="2" stroke-dasharray=${m.b === undefined ? "6 4" : "none"} />
      <circle cx=${a[0]} cy=${a[1]} r="5" fill="#ff9f0a" /><circle cx=${b[0]} cy=${b[1]} r="5" fill="#ff9f0a" />
      <g class="hme-tag"><rect x=${(mid[0] - 32).toFixed(1)} y=${(mid[1] - 22).toFixed(1)} width="64" height="20" rx="10" fill="#ff9f0a" />
      <text x=${mid[0].toFixed(1)} y=${(mid[1] - 8).toFixed(1)} fill="#2a1a00" text-anchor="middle">${length.toFixed(2)} m</text></g></g>`;
  }

  /** The model look, read only, turned by dragging, the picked room or
   * thing outlined in blue. */
  private renderModel(ctx: HomeMapEditorContext, width: number, height: number) {
    if (width <= 0) return nothing;
    const sel = this.selection;
    const roomId = homeMapSelectionRoom(sel);
    const room = roomId === undefined ? undefined : ctx.floor.rooms.find((r) => sameHomeMapId(r.id, roomId));
    const boxes = homeMapPickedThings(sel).flatMap((t) => ctx.floor.rooms.find((r) => sameHomeMapId(r.id, t.roomId))?.objects[t.object] ?? []);
    const mark = boxes.length > 0 ? { boxes } : room !== undefined ? { outline: room.outline } : undefined;
    return homeTileArt({
      mark,
      floor: ctx.floor,
      states: this.toggles.live ? this.hass?.states : undefined,
      look: this.modelLookNow(),
      turn: this.modelTurnNow(),
      names: true,
      devices: "lights",
      furniture: true,
      glow: true,
      width,
      height,
      stairsDown: this.stairsDown(ctx.floor),
    });
  }

  /** The 3D look's place: the scene's canvas goes in it after the draw
   * (`sync3d`), with a word while it loads or when it cannot. */
  private render3d(ctx: HomeMapEditorContext): TemplateResult {
    const words = this.failed3d === "webgl" ? "The 3D view is not available on this device. The plan still works."
      : this.failed3d === "load" ? "The 3D view could not be loaded. Reload the page to try again. The plan still works."
      : this.scene3d === undefined ? "Loading the 3D view…" : undefined;
    return html`<div class="hme-3d-host" role="img" aria-label=${`3D model of ${homeMapFloorName(ctx.floor)}. Drag to turn it, scroll to zoom, click a thing to pick it.`}></div>
      ${words === undefined ? nothing : html`<div class="hme-3d-note">${words}</div>`}
      ${this.page.shape.sizeTag === undefined ? nothing : html`<div class="hme-3d-size" role="status">${this.page.shape.sizeTag}</div>`}
      ${!this.lost3d ? nothing : html`<div class="hme-3d-note hme-3d-paused" role="status"><span>3D paused</span>
        <button type="button" class="hme-link" title="Make the 3D view again now" @click=${() => this.restart3d()}>Start again</button></div>`}`;
  }

  /** The 3D quality choices, for the View menu and the Look menu: Auto
   * says what it picked here. */
  private qualityItems(): HomeMapDockItem[] {
    const now = this.quality3dNow() === "low" ? "Low" : "High";
    const pick = (choice: HomeMapQualityChoice) => () => this.setQuality3d(choice);
    return [
      { group: "3D quality", radio: true, label: this.quality3d === "auto" ? `Auto (${now} here)` : "Auto", on: this.quality3d === "auto", title: "High on a strong computer, Low on a tablet or slower hardware", pick: pick("auto") },
      { group: "3D quality", radio: true, label: "High", on: this.quality3d === "high", title: "Soft shading in the corners, glowing bulbs and every shadow", pick: pick("high") },
      { group: "3D quality", radio: true, label: "Low", on: this.quality3d === "low", title: "Fewer effects and shadows, for a smoother view on slower hardware", pick: pick("low") },
    ];
  }

  /** The model's dock: the Sky menu in 3D (Now, Lights, Daylight and where
   * north is), the Look menu (the tiles' looks and 3D) and Turn back, with Live
   * states when no plan's dock is beside it. */
  private renderModelDock(withLive: boolean, live?: TemplateResult): TemplateResult {
    const real = this.model3d && this.bundleUrl !== undefined;
    const look = real ? undefined : this.modelLookNow();
    const place = homeMapSunPlace(this.hass?.states);
    const sky = this.skyChoiceNow(place);
    const north = this.northLive ?? this.doc?.north ?? 0;
    const looks: HomeMapDockItem[] = HOME_TILE_MODEL_LOOKS.map((l) => ({
      label: MODEL_LOOK_NAMES[l] ?? l,
      on: l === look,
      pick: () => { this.modelLook = l; this.model3d = false; this.dockMenu = undefined; },
    }));
    if (this.bundleUrl !== undefined) {
      looks.push({ label: "3D", on: real, title: "The floor in real 3D, with its furniture and each light lit as it is now", pick: () => { this.model3d = true; this.dockMenu = undefined; } });
    }
    if (real) looks.push(...this.qualityItems());
    const skyItem = (choice: HomeMapSkyChoice, title: string): HomeMapDockItem => ({
      label: SKY_NAMES[choice],
      on: sky === choice,
      title,
      pick: () => { this.skyChoice = choice; this.dockMenu = undefined; },
    });
    const skies: HomeMapDockItem[] = [
      ...(place === undefined ? [] : [skyItem("now", "The sun where it is now: it moves through the day, and at night only the lights that are on light the rooms")]),
      skyItem("night", "Night: only the lights that are on light the rooms"),
      skyItem("day", "Day: the sun comes in through the windows"),
      ...(place === undefined ? [] : [{ label: `North ${north}°…`, on: false, title: "Where north is on the plan, so the sun comes in on the right side", pick: () => { this.dockMenu = "north"; } } satisfies HomeMapDockItem]),
    ];
    return html`<div class="hme-dock">
      ${real ? this.dockMenuButton("sky", `Sky: ${SKY_NAMES[sky]}`, "The sun and the sky in 3D, and where north is") : nothing}
      ${real && (this.selection?.kind === "wall" || this.selection?.kind === "opening") ? html`<button type="button" class="hme-tb hme-blue" title="Move the camera in front of it, to resize it. Turn back goes back." @click=${() => this.scene3d?.lookAtPiece()}>Look at it</button>` : nothing}
      ${this.dockMenuButton("look", `Look: ${real ? "3D" : MODEL_LOOK_NAMES[look ?? "night"] ?? look}`, "How the model is drawn: the tiles' looks, or real 3D")}
      <button type="button" class="hme-tb" title=${real ? "Show the whole floor from the home style's turn" : "Back to the home style's turn"} @click=${() => this.turnBack()}>⟲ Turn back</button>
      ${withLive && live !== undefined ? html`<span class="hme-vsep"></span>${live}` : nothing}
      ${this.dockMenuList("look", "Look", looks, "menuitemradio")}${this.dockMenuList("sky", "Sky", skies, "menuitemradio")}${this.renderNorthMenu(north)}
    </div>`;
  }

  /** What the sky shows now: Now with no sun to go by is the night. */
  private skyChoiceNow(place: HomeMapSunPlace | undefined): HomeMapSkyChoice {
    return this.skyChoice === "now" && place === undefined ? "night" : this.skyChoice;
  }

  /** The North menu while it is open: a compass that turns with its slider.
   * The top of the compass is the top of the plan. */
  private renderNorthMenu(north: number): TemplateResult | typeof nothing {
    if (this.dockMenu !== "north") return nothing;
    return html`<div class="hme-dock-pop hme-north" role="group" aria-label="North">
      <svg class="hme-north-dial" viewBox="-20 -20 40 40" aria-hidden="true">
        <circle r="18" />
        <g transform=${`rotate(${north})`}><path class="n" d="M0 -15 L4 0 L-4 0 Z" /><path d="M0 15 L4 0 L-4 0 Z" /></g>
      </svg>
      <label class="hme-north-row">Where north is on the plan
        <input type="range" class="hme-range" min="0" max="359" step="1" .value=${live(String(north))} style=${rangeFill(north, 0, 359)}
          @input=${(e: Event) => { this.northLive = Number((e.target as HTMLInputElement).value); }}
          @change=${(e: Event) => {
            const degrees = Number((e.target as HTMLInputElement).value);
            this.northLive = undefined;
            this.context()?.apply((d) => setHomeNorth(d, degrees));
          }} />
      </label>
      <span class="hme-val mono">${north}°</span>
    </div>`;
  }

  /** The plan's dock: the zoom, Fit, the page's Snap and the View menu (the
   * page's switches and Live states). */
  private renderDock(ctx: HomeMapEditorContext): TemplateResult {
    const liveTitle = "Draw what Home Assistant's devices are doing now";
    const flipLive = () => this.setToggle("live", !this.toggles.live);
    if (this.viewKind === "model") {
      return this.renderModelDock(true, html`<button type="button" class="hme-tb ${this.toggles.live ? "on" : ""}" aria-pressed=${this.toggles.live ? "true" : "false"}
        title=${liveTitle} @click=${flipLive}><span class="hme-live-dot"></span>Live states</button>`);
    }
    const fit = this.stageSize.width > 0 ? homeMapFitView(this.baseFloor(), this.stageSize.width, this.stageSize.height) : undefined;
    const percent = this.view === undefined || fit === undefined ? 100 : homeMapZoomPercent(this.view, fit);
    const items: HomeMapDockItem[] = [
      ...(this.page.viewItems?.(ctx) ?? []).map((v) => ({ label: v.label, on: v.on, title: v.title, pick: () => v.flip() })),
      { label: "Live states", on: this.toggles.live, title: liveTitle, pick: flipLive },
      // The 3D look's quality is a View setting, so it is here whatever the
      // view; the model's Look menu has it too while the model is in 3D,
      // as Model shows no View menu.
      ...(this.bundleUrl === undefined ? [] : this.qualityItems()),
    ];
    return html`<div class="hme-dock">
      <button type="button" class="hme-tb hme-icon" aria-label="Zoom out" title="Zoom out (−)" @click=${() => this.zoomBy(1 / HOME_MAP_ZOOM_STEP)}>−</button>
      <span class="hme-zoom mono">${percent}%</span>
      <button type="button" class="hme-tb hme-icon" aria-label="Zoom in" title="Zoom in (+)" @click=${() => this.zoomBy(HOME_MAP_ZOOM_STEP)}>＋</button>
      <button type="button" class="hme-tb" title="Fit the floor (0)" @click=${() => this.fit()}>Fit</button>
      ${homeMapRoomsPicked(ctx.floor, ctx.selection).length === 0 ? nothing : html`<button type="button" class="hme-tb" title="Fit the picked room (Z)" @click=${() => this.fitPicked()}>Fit room</button>`}
      <span class="hme-vsep"></span>
      ${this.page.dock?.(ctx) ?? nothing}
      ${this.dockMenuButton("view", "View", "What the plan shows: the grid, names, live states and more")}
      ${this.dockMenuList("view", "View", items, "menuitemcheckbox")}
    </div>`;
  }

  /** A dock's menu button, View or Look, opening or closing its list. */
  private dockMenuButton(which: "view" | "look" | "sky", label: string, title: string): TemplateResult {
    const open = this.dockMenu === which;
    return html`<button type="button" class="hme-tb ${open ? "on" : ""}" data-hme-menu=${which} aria-haspopup="menu" aria-expanded=${open ? "true" : "false"} title=${title}
      @click=${() => { this.dockMenu = open ? undefined : which; }}>${label} <span class="hme-caret" aria-hidden="true">▾</span></button>`;
  }

  /** A dock's menu while it is open, drawn inside the dock and placed just
   * above it, so a dock that wraps to two rows keeps it clear: each switch
   * ticked when on. A View switch keeps the menu open; a look closes it. */
  private dockMenuList(which: "view" | "look" | "sky", label: string, items: readonly HomeMapDockItem[], role: "menuitemcheckbox" | "menuitemradio"): TemplateResult | typeof nothing {
    if (this.dockMenu !== which) return nothing;
    return html`<div class="hme-dock-pop" role="menu" aria-label=${label}>
      ${items.map((it, i) => html`${it.group !== undefined && it.group !== items[i - 1]?.group
          ? html`<div class="hme-dock-head" role="presentation">${it.group}</div>` : nothing}
        <button type="button" role=${it.radio === true ? "menuitemradio" : role} aria-checked=${it.on ? "true" : "false"} class="hme-dock-item ${it.on ? "on" : ""}"
        title=${it.title ?? it.label} @click=${() => it.pick()}><span class="hme-check" aria-hidden="true">${it.on ? "✓" : ""}</span>${it.label}</button>`)}
    </div>`;
  }

  private renderDialog(): TemplateResult | typeof nothing {
    const d = this.dialog;
    if (d === undefined) return nothing;
    const cancel = () => (d.kind === "confirm" ? d.done(false) : d.done(undefined));
    const ok = (root: Element | null) => {
      if (d.kind === "confirm") d.done(true);
      else d.done(((root?.querySelector("input") as HTMLInputElement | null)?.value ?? d.value).trim() || d.value);
    };
    return html`<div class="hme-scrim" @pointerdown=${(e: Event) => { if (e.target === e.currentTarget) cancel(); }}>
      <div class="hme-dialog" role="dialog" aria-modal="true" aria-label=${d.title}
        @keydown=${(e: KeyboardEvent) => {
          if (e.key === "Escape") { e.stopPropagation(); cancel(); }
          if (e.key === "Enter") { e.preventDefault(); ok(e.currentTarget as Element); }
        }}>
        <h3>${d.title}</h3>
        ${d.kind === "confirm" ? (d.text === undefined ? nothing : html`<p>${d.text}</p>`)
          : html`<label class="hme-dialog-field"><span>${d.label}</span><input type="text" maxlength="100" .value=${d.value} autofocus /></label>`}
        <div class="hme-dialog-row">
          <button type="button" class="hme-tb" @click=${cancel}>Cancel</button>
          <button type="button" class="hme-tb primary ${d.kind === "confirm" && d.danger === true ? "danger-fill" : ""}"
            @click=${(e: Event) => ok((e.currentTarget as Element).closest(".hme-dialog"))}>${d.ok}</button>
        </div>
      </div>
    </div>`;
  }

  static override styles = [formStyles, chromeTokens, fitFoldStyles, editorStyles, homeMapAddDialogStyles];
}

/** A cheap key for a floor drawn: the object itself, by identity. */
const ids = new WeakMap<object, number>();
let nextId = 1;
function objectKey(o: object | undefined): number {
  if (o === undefined) return 0;
  let id = ids.get(o);
  if (id === undefined) ids.set(o, (id = nextId++));
  return id;
}
const floorKey = (floor: HomeMapFloor) => objectKey(floor);

if (!customElements.get("wa-home-map-editor")) {
  customElements.define("wa-home-map-editor", WaHomeMapEditor);
}

declare global {
  interface HTMLElementTagNameMap {
    "wa-home-map-editor": WaHomeMapEditor;
  }
}
