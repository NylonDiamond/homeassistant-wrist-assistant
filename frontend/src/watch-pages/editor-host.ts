// What `<wa-page-editor>` hands the modules that draw parts of it on their
// own: the tile settings in the side column (`tile-settings.ts`) and the Add
// tile dialog (`add-tile.ts`). Each module is a function of its host and owns
// no state of its own beyond `uiState`, so the element stays the one place
// that holds the draft, the selection and the undo steps.
//
// The modules draw with the panel's own field rows, entity search, symbol
// grid and color box from `editors.ts`, whose rules the element already
// carries (`formStyles`). A field run inside a `.sec-b` looks as it does in
// the panel's inspector.
//
// No DOM here: the scrub bookkeeping below is plain state so it can be
// tested.

import type { DesignerStartWith } from "./designer-start.js";
import { type DevicePlatform, isAndroidPlatform } from "../device-platform.js";
import type { HassLike } from "../ha-api.js";
import type { HomeMapDocument } from "../home-map/model.js";
import type { IconProvider } from "../renderer.js";
import type { SymbolBrowser } from "../symbols.js";
import { type SettingDevice, deviceNoun } from "../watch-settings.js";
import type { WatchTemplateRender } from "./app-model.js";
import type { AddTilePictureFrame } from "./add-tile-visit.js";
import type { ArrangeDraw } from "./arrange-bench.js";
import type { PartDrag, PartScreen } from "./arrange-drag.js";
import type { ArrangeStagePart } from "./arrange-model.js";
import type { WatchCatalog, WatchCatalogVoice } from "./catalog.js";
import type { WatchPagesApplyOptions } from "./draft.js";
import { sameWatchId } from "./edit.js";
import type { HomeLooks } from "./home-looks.js";
import { type WatchPage, type WatchPageTile, type WatchPagesDocument, watchPagesOf } from "./model.js";
import { type SettingMoves, movePageOf, withSettingMoves } from "./page-moving.js";
import type { PagePhotoStore } from "./page-photo-store.js";
import type { WatchDeviceSiblings } from "./special-model.js";
import type { StyleLevel } from "./page-styles.js";
import type { TemplateTilePicture } from "./template-editor.js";

/** What both modules get. Built afresh for every draw; keep none of it across
 * draws except through `uiState`.
 *
 * `document`, `page`, `otherPages`, `catalog`, `busy`, the home's data and
 * the template renders (and a tile host's `tile`) are
 * getters that read the draft every time they are read, never a copy taken at
 * the draw: one task can run two edits (a field's blur commit and then
 * another control's handler, a drag step after a merge, a script), and the
 * second must start from what the first left, or it puts the first back. So
 * a host is never spread (`{...host}` copies a getter's value once and drops
 * the getter); `extendHost` adds fields to one and keeps them. */
export interface WatchPagesEditorHost {
  /** Home Assistant as the panel has it now: `states`, and the `entities`,
   * `devices` and `areas` registries where the frontend has them. What
   * `entityField({ hass }, ...)` reads. A new object several times a second;
   * never compare it by identity. */
  readonly hass: HassLike;
  /** The panel's symbol provider: `names()` lists the SF Symbols once the
   * symbol file is in (undefined until then), `render()` draws one. A glyph
   * that arrives later redraws the element by itself. Never undefined: a
   * provider that draws nothing stands in when the panel passed none. */
  readonly icons: IconProvider;
  /** The element's own symbol browser (open grids, searches, recents), for
   * `symbolField(host, ...)` with this host. */
  readonly symbols: SymbolBrowser;
  /** The whole pages document as edited now. Every edit starts from this. */
  readonly document: WatchPagesDocument;
  /** The device whose pages these are, for the lines that name it ("the
   * iPhone hides the title"). Absent: a watch. */
  readonly device?: SettingDevice;
  /** What that device runs, so an Android phone is "the phone" in those
   * lines. Absent: its kind's Apple platform. */
  readonly platform?: DevicePlatform;
  /** The page is an iPad's, so those lines name the iPad. Its tiles and their
   * settings are an iPhone's (`device`). Absent: any other page. */
  readonly form?: "ipad";
  /** Whether every device that shows the page draws One Look
   * (`oneLookForEvery`, version.ts), so the tile settings speak for it
   * (`one-look-settings.ts`): its lines, and the controls it does not draw
   * greyed. A getter. Absent: the old look's settings, as before. */
  readonly oneLook?: boolean;
  /** The devices that pick the page, as the library has them, each with
   * the app version it reported (null when none), for the notes of settings
   * an older app ignores (the head's Arrange rows). A getter. Absent: none
   * known, so no note. */
  readonly pickers?: readonly { name: string; version?: string | null }[];
  /** Why a live tile on this page is a plain button on a device that shows it
   * (`liveOffText`, ready-pages.ts). A getter. Absent: every one of them
   * draws live tiles. */
  readonly liveOff?: string | undefined;
  /** The same of the later looks (`looksOffText`): these devices draw live
   * tiles, and not all of them. A getter. */
  readonly looksOff?: string | undefined;
  /** The same of the tiles for new subjects (`subjectsOffText`). A getter. */
  readonly subjectsOff?: string | undefined;
  /** Some device here does not read what a hold and a slide sets
   * (`slidesOffText`), so a new tile starts without. A getter. Absent: every
   * device reads it. */
  readonly slidesOff?: string | undefined;
  /** The devices that show the page and do not do what a person picks for a
   * touch of a tile, by name (`touchOffNames`). A getter. Absent: none. */
  readonly touchOff?: { slides: readonly string[]; touch: readonly string[] } | undefined;
  /** The same of a style. A getter. */
  readonly styleOff?: string | undefined;
  /** Take the last edit back, as the editor's Undo button does. Absent where
   * the host keeps no steps. */
  readonly undoEdit?: () => void;
  /** The selected page: its id as the document has it, and the page. */
  readonly pageId: string;
  readonly page: WatchPage;
  /** Every other page a person can pick, in watch order: the targets of a
   * Go to page or Peek page tile. System pages are left out. The editor's
   * document holds only the page being edited, so read targets through
   * `watchLinkDocument`, never from `document`. */
  readonly otherPages: readonly WatchPage[];
  /** The home's page of this id when it is not among `otherPages`: a link
   * to it is not broken, the device shown just lacks the page. Absent: no
   * such pages are known. */
  readonly pageInHome?: (id: string) => WatchPage | undefined;
  /** The iPhone's HTTP actions and status pages (`catalog.ts`), as
   * the element read them last, with the watch's own status pages and the
   * home's HTTP actions joined in; undefined while there is none of them. Held by the element, never in the document: nothing here saves,
   * undoes or merges it. A getter like `document`. */
  readonly catalog: WatchCatalog | undefined;
  /** The voice defaults an Assist or Speak tile falls back to: the watch's
   * `voice` record when Home Assistant holds one, else `catalog.voice`, else
   * undefined. A getter. Absent from a host that predates the voice record;
   * the modules then read `catalog.voice`. */
  readonly voice?: WatchCatalogVoice | undefined;
  /** The watch's own camera setting from its `behavior` document (refresh
   * on page open, and the debounce), with the phone's defaults while there
   * is none: the words of the Camera task's Default. A getter. */
  readonly cameraRefreshDefaults: { on: boolean; debounce: string };
  /** The watch's `behavior` document as the element read it last (the
   * Pointer section's two switches live there); undefined while there is
   * none, before the read is in, and after a read that failed. Read only
   * here: the panel never writes it. A getter. */
  readonly behavior: Readonly<Record<string, unknown>> | undefined;
  /** Whether Music Assistant has a config entry in this home, in any state
   * (the phone's rule for the Music Hub add), or an entity of its platform
   * in the registry; undefined until the element's call is answered, and
   * after a call that failed. Only false turns the Music Hub add off. Asked
   * once for the home, and again after a reconnect. A getter. */
  readonly musicAssistant: boolean | undefined;
  /** The home's map (`home-map/model.ts`) once the integration lists
   * `home_map` and the element has read it: what the Add tile dialog offers
   * a Home map tile for and its Floor menu picks from. Null when the home
   * has no map yet; undefined while unread, or with an integration that
   * keeps none. A getter. */
  readonly homeMap?: HomeMapDocument | null;
  /** Whether Home Assistant Cloud is logged in and connected, so `tts.cloud`
   * is a voice engine; undefined until known or when the call failed (the
   * phone then leaves `tts.cloud` out). A getter, asked as `musicAssistant`. */
  readonly cloudTTS: boolean | undefined;
  /** The shown page's template tiles rendered by Home Assistant
   * (`render_values`, as the watch's `template` op renders them), by tile
   * id, and its tiles' Show tile templates by `watchShowWhenTemplateKey`: a
   * value, or the error Home Assistant gave, with the text it was asked
   * for. A tile is missing until its first answer is in, and keeps its
   * last answer while a newer one is out or after a call failed; read it
   * through `watchTemplateRender`, which shows it only for the same text.
   * Held by the element, never in the draft. A getter. */
  readonly templateRenders: ReadonlyMap<string, WatchTemplateRender>;
  /** The entities on the same device as `entityId` in Home Assistant's
   * entity registry (registry order), for a remote's "Use <player>" and a
   * vacuum's discovery. Empty when the entity has no device. */
  deviceSiblings(entityId: string): WatchDeviceSiblings;
  /** Load a picture (a camera's `entity_picture`) and read its natural size,
   * for ratio detection; undefined when it does not load. The element
   * loads it as an image; a test or the harness stands one in. */
  loadImageSize(url: string): Promise<{ width: number; height: number } | undefined>;
  /** The home's page photos (`page-photo-store.ts`): the built-in ones,
   * the library, each photo's bytes, upload and delete. Absent from a host
   * that has none (a test); the Image decoration then offers no photos. */
  readonly photos?: PagePhotoStore;
  /** True while a save is out, a tile or a page is being dragged, or the page
   * is shown "As on the watch": `apply` refuses every edit then. Draw the
   * fields disabled. */
  readonly busy: boolean;
  /** View state the modules keep between draws (which sections are open,
   * text typed and not committed yet). Owned by the element: it outlives a
   * draw, not a watch switch or the element itself. Prefix keys with the
   * module's name. */
  readonly uiState: Map<string, unknown>;
  /** Make `next` the document: one undo step, or, with `coalesce`, a step
   * that the next edits with the same key replace (typing in one field). A
   * drag on a number's title or box (the panel's scrub) is one step by
   * itself, whatever keys its edits carry. False when nothing changed or the
   * edit was refused (`busy`). */
  apply(next: WatchPagesDocument, options?: WatchPagesApplyOptions): boolean;
  /** `apply` for an edit that made each tile its own value already: it is kept
   * on those tiles, whatever level the settings are on, and never goes from
   * one to the others. Absent where a change has one level alone. */
  readonly applyEach?: (next: WatchPagesDocument) => boolean;
  /** `apply` for an edit that asks for another size of a tile, or takes tiles
   * out for others: the page makes the room by the moving rules, in the same
   * step. A full screen says so at the stage's foot, with a way out. Absent
   * where no device is drawn (a test): the page then scrolls as far as it has
   * to (`applyMoved`). */
  readonly applyMoves?: (next: WatchPagesDocument, moves: SettingMoves, options?: WatchPagesApplyOptions) => boolean;
  /** End the coalesced run, so the next edit is a step of its own. Call it
   * when a field loses focus. */
  endCoalesce(): void;
  /** Select a tile of the selected page by id (one just added), or none. */
  selectTile(id: string | undefined): void;
  /** Open a Designer tile of the selected page in the complication editor
   * (`designerPath`), by its id. Absent where there is no editor to open
   * (a test host): its Edit design button is then off. `start` is how a
   * new tile starts (Add tile): the editor then opens that dialog. */
  readonly openDesigner?: (tileId: string, start?: DesignerStartWith) => void;
  /** On a smart page, the selected rule's id as the document has it (the
   * rule the Rules card shows, the per-domain style edits, and whose tiles
   * the preview draws full); undefined when none is selected or the page is
   * not smart. Held by the element, never in the document: nothing here
   * saves, undoes or merges it. A getter, like `document`; a rule that is
   * gone reads as none. */
  readonly smartRuleId: string | undefined;
  /** Select a rule of the selected smart page by id (one just added, the
   * neighbor of one just deleted, a tile's rule clicked on the stage), or
   * none. */
  selectSmartRule(id: string | undefined): void;
  /** Draw the element again, after a change to `uiState`. */
  requestUpdate(): void;
}

/** Where the Look card asks the focus to go after an edit, once it is drawn:
 * a part on the big tile, one that waits beside it, or the tile. */
export interface PartFocus {
  part?: ArrangeStagePart;
  waiting?: ArrangeStagePart;
  tile?: true;
}

/** What the Look card (`arrange-card.ts`) needs of the whole editor
 * (`editor-parts.ts`). */
export interface TilePartTools {
  /** The tile as the stage draws it, a try and a resize with it. Undefined
   * for a tile with no place on the page. */
  draw(): ArrangeDraw | undefined;
  /** A press on the big tile or beside it. `make` gets where the tile is on
   * screen, and what it gives is told every move. */
  press(e: PointerEvent, make: (screen: PartScreen) => PartDrag | undefined): void;
  /** The parts are about to move: let them glide there. */
  glide(): void;
  focus(at: PartFocus): void;
  /** The line at the stage's foot. */
  toast(text: string, action?: { label: string; run: () => void }): void;
  /** Go to a part's own colors and sizes. */
  more(part: ArrangeStagePart): void;
  /** The tiles of this one's kind on the page, when another look is on one of
   * them: how many and what they are called ("lights"). */
  kind(): { count: number; word: string } | undefined;
  /** Give all of them this tile's look. */
  useOnKind(): void;
  /** The home's own looks. */
  readonly looks: HomeLooks;
}

/** The tile settings' host: the selected tile, which is always on `page`. */
export interface TileSettingsHost extends WatchPagesEditorHost {
  readonly tileId: string;
  readonly tile: WatchPageTile;
  /** The frame the editor's pictures draw a page in, for the looks a tile can
   * have (`tile-look-cards.ts`), and what changes when the same page would be
   * drawn another way. Getters. Absent where no device is drawn. */
  readonly pictureFrame?: (page: WatchPage) => AddTilePictureFrame | undefined;
  readonly pictureKey?: string;
  /** The selected template tile drawn for the template editor; undefined
   * when it has no place on the page. Absent where no device is drawn. */
  readonly templatePicture?: (maxWidth: number, maxHeight: number) => TemplateTilePicture | undefined;
  /** For the Look card's big tile. Absent where no whole editor is (a rule's
   * style, a test): the card then only shows its looks and the parts' bar. */
  readonly parts?: TilePartTools;
  /** Set when the tile stands in for a smart page rule's style (part 3f
   * batch 3, `smart-settings.ts`): the sections leave out every row whose
   * key a rule's `tileStyle` cannot hold (the name, the per state icons and
   * colors, the target temperature switches, dim when off, every action but
   * the confirmation). */
  readonly domainStyle?: true;
  /** Set while several tiles are picked together, so the settings edit all
   * of them at once (`multi-pick.ts`). `tileId` and `tile` are then the
   * primary picked tile's, except inside `as`. Absent: one tile. */
  readonly picked?: TilePick;
  /** What is set at the level a change is for (`editor-levels.ts`). Absent
   * where a change has one level alone (a rule's style, a test). */
  readonly styles?: TileStylesHost;
  /** The primary tile alone, for the part of the settings that is made on one
   * tile and given to all the others (its layout). Absent for one tile. */
  readonly alone?: TileSettingsHost;
  /** On `alone`: every tile that gets what is made on it, for what differs
   * between them now (Mixed). */
  readonly peers?: readonly WatchPageTile[];
}

/** What the settings know of the level a change is for: this tile or the picked
 * ones, every tile of their kind, or the whole page (`page-styles.ts`). */
export interface TileStylesHost {
  readonly level: StyleLevel;
  /** The tiles a change reaches. A getter. */
  readonly ids: readonly string[];
  /** Whether one of `keys` is set at the level itself. */
  here(keys: readonly string[]): boolean;
  /** Whether one of `keys` comes from a wider level. */
  follows(keys: readonly string[]): boolean;
  /** What `keys` follow once they are taken off the level ("all lights"), or
   * undefined for their default. */
  over(keys: readonly string[]): string | undefined;
  /** Take `keys` off the level, one undo step. `make` puts the host's tile at
   * its defaults, for the tiles nothing wider speaks for. */
  back(keys: readonly string[], make: (document: WatchPagesDocument) => WatchPagesDocument): void;
  /** The document an edit of what is shown would leave, for a try. */
  tried(next: WatchPagesDocument): WatchPagesDocument;
  /** Every look off the level and the narrower ones, one undo step. */
  reset(): void;
}

/** The tiles picked together on a tile host. */
export interface TilePick {
  /** The picked tiles' ids in reading order, two or more. A getter. */
  readonly ids: readonly string[];
  /** The picked tiles as the page has them now, in the same order. A
   * getter. */
  readonly tiles: readonly WatchPageTile[];
  /** Run `run` with the host's `tileId` and `tile` reading the picked tile
   * `id`, so an edit written for one tile makes it on that one. */
  as<T>(id: string, run: () => T): T;
}

/** The Add tile dialog's host. The selected tile, when there is one, is the
 * one the dialog was opened over. */
export interface AddTileHost extends WatchPagesEditorHost {
  readonly tileId: string | undefined;
  readonly tile: WatchPageTile | undefined;
  /** Close the dialog, as Cancel or Escape does. */
  close(): void;
}

/** Make an edit that moves tiles (`WatchPagesEditorHost.applyMoves`). */
export function applyMoved(host: WatchPagesEditorHost, next: WatchPagesDocument, moves: SettingMoves, options?: WatchPagesApplyOptions): boolean {
  if (host.applyMoves !== undefined) return host.applyMoves(next, moves, options);
  const states = host.hass.states;
  const on = (page: WatchPage) => ({ ...movePageOf(page, hostDevice(host), 1, states), one: false });
  const moved = withSettingMoves(host.page, next, host.pageId, on, moves, states);
  return moved.document !== undefined && host.apply(moved.document, options);
}

/** The device showing the host's page: a watch unless the host names an
 * iPhone. */
export function hostDevice(host: Pick<WatchPagesEditorHost, "device">): SettingDevice {
  return host.device ?? "watch";
}

/** A table's iPhone words as an Android device's editor says them. The
 * tables (tile-app.json, the phone keys) name the iPhone, which the Apple
 * app reads and every Apple device keeps; on an Android phone's or a Wear OS
 * watch's editor the phone these lines are about is an Android phone, and on
 * an iPad page it is the iPad. */
export function phoneWordsFor(host: Pick<WatchPagesEditorHost, "platform" | "form">, words: string): string {
  if (host.form === "ipad") return words.replaceAll("iPhone", "iPad");
  if (!isAndroidPlatform(host.platform)) return words;
  return words
    .replaceAll("an iPhone", "a phone")
    .replaceAll("The iPhone", "The phone")
    .replaceAll("the iPhone", "the phone");
}

/** "watch", "iPhone" or "iPad", for the lines that name the device showing the
 * page: `The ${hostDeviceNoun(host)} picks the icon`. */
export function hostDeviceNoun(host: Pick<WatchPagesEditorHost, "device" | "platform" | "form">): string {
  return host.form === "ipad" ? "iPad" : deviceNoun(hostDevice(host), host.platform);
}

/** `document` (the one being edited, by default) with the host's other pages
 * after its own: what a Go to page or Peek page tile can open and be named
 * after. The draft holds only the page being edited, so a link read from it
 * alone finds no target at all. Never saved: edits go to `document`. */
export function watchLinkDocument(
  host: Pick<WatchPagesEditorHost, "document" | "otherPages">,
  document: WatchPagesDocument = host.document,
): WatchPagesDocument {
  const own = watchPagesOf(document);
  const more = host.otherPages.filter((p) => !own.some((o) => sameWatchId(o.id, p.id)));
  return more.length === 0 ? document : { ...document, pages: [...own, ...more] };
}

/** A provider that draws nothing, for an element the panel gave no icons. */
export const NO_ICONS: IconProvider = {
  render: () => undefined,
  available: () => false,
  names: () => [],
};

/** The input types keys type text into, where Cmd+Z and the editor's own
 * keys belong to the field. */
const TEXT_INPUT_TYPES: ReadonlySet<string> = new Set(["text", "number", "search", "email", "url", "tel", "password"]);

/**
 * Whether a focused element takes typed text, so the editor leaves its keys
 * (undo, redo) to it: a text-like input, a text area, or an editable
 * element. A slider, a menu, a switch or a button is not one, and an undo
 * there is the editor's. Takes the element's tag name (any case), its
 * `type` for an input, and whether it is editable.
 */
export function watchKeysTypeText(tag: string, type: string | undefined, editable: boolean): boolean {
  const name = tag.toLowerCase();
  if (name === "textarea") return true;
  if (name === "input") return TEXT_INPUT_TYPES.has((type ?? "text").toLowerCase() || "text");
  return editable;
}

/**
 * `base` with more fields, each a getter read every time. The base is the
 * new object's prototype, so its own getters (`document`, `busy`) stay
 * getters and its functions stay reachable. A spread would have copied each
 * getter's value of that moment instead.
 */
export function extendHost<B extends object, X extends object>(
  base: B,
  extra: { readonly [K in keyof X]: () => X[K] },
): B & X {
  const out = Object.create(base) as B & X;
  for (const key of Object.keys(extra) as (keyof X & string)[]) {
    Object.defineProperty(out, key, { get: extra[key], enumerable: true, configurable: true });
  }
  return out;
}

/**
 * The provider with its `names()` answered once. The panel's provider sorts a
 * fresh copy of every name on each call, and the settings and the symbol
 * field ask on every draw (several a second while Home Assistant ticks); the
 * same array also lets the symbol field's own caches, which go by the
 * array's identity, hold. Make a new one whenever the provider or its tick
 * changes (names that arrived later). An undefined answer (still loading) is
 * asked again next time.
 */
export function memoIconNames(provider: IconProvider): IconProvider {
  let names: string[] | undefined;
  const out: IconProvider = {
    render: (symbol, size, colorHex) => provider.render(symbol, size, colorHex),
    available: () => provider.available(),
    names: () => (names ??= provider.names()),
  };
  if (typeof provider.mdiNames === "function") out.mdiNames = () => provider.mdiNames!();
  if (typeof provider.mdiPath === "function") out.mdiPath = (name) => provider.mdiPath!(name);
  return out;
}

/**
 * A drag on a number field (`SCRUB_START` to `SCRUB_END`) as one undo step.
 *
 * The panel opens a gesture on its draft for the drag. The page draft has no
 * gestures, only coalesced runs, so each drag gets a key of its own and every
 * edit made during it carries that key, whatever key the field asked for. A
 * drag ends the run that was going before it, and its own run at the end.
 */
export class ScrubRun {
  private seq = 0;
  private key: string | undefined;

  /** Whether a drag is going on. */
  get active(): boolean {
    return this.key !== undefined;
  }

  /** A drag began. The caller ends the draft's run first. */
  start(): void {
    this.key = `scrub:${++this.seq}`;
  }

  /** The drag ended. Returns whether one was going. */
  end(): boolean {
    const was = this.key !== undefined;
    this.key = undefined;
    return was;
  }

  /** The options an edit is applied with: the drag's key during a drag, the
   * edit's own otherwise. */
  options(own?: WatchPagesApplyOptions): WatchPagesApplyOptions | undefined {
    return this.key === undefined ? own : { ...own, coalesce: this.key };
  }
}
