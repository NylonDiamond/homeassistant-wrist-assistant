// The Quick menu box in the page editor's tile card (Interaction tab, Jesse's
// pick, 2026-12-17): the round menu that opens when the tile is held on the
// watch and slid to the middle. It shows the menu this entity gets on the
// page's devices: its type's menu, read only, or a menu of its own, edited
// right here with the ring as the editor and the Menus screen's own slot
// card under it.
//
// An entity's own menu lives in the device's Entity quick menu, a library
// menu (`entityRadial.entityOverrides[entityId]`), so it shows on every tile
// of the entity on every device that uses that menu. The devices of one page
// may use different menus: then a chip picks the one to edit. The page editor
// saves the edits by itself, as it does the page's own (`quickMenuEdits`); a
// save that meets a newer menu reads it again and puts this entity's menu back
// in.
//
// Nothing here draws on the watch or iPhone previews (Jesse, 2026-12-17).

import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import { inspectorStyles } from "../editor-chrome.js";
import { formStyles } from "../form-styles.js";
import type { HassLike } from "../ha-api.js";
import type { IconProvider } from "../renderer.js";
import { SymbolBrowser } from "../symbols.js";
import { uiIcon } from "../ui-icons.js";
import { navigatePanel, libraryItemPath } from "../shell.js";
import { colorField, segField, symbolField } from "../editors.js";
import type { LinkDevice } from "../watch-pages/devices.js";
import type { JsonObject } from "../watch-pages/model.js";
import { fetchLibraryItem, libraryErrorCode, libraryErrorText } from "../library/client.js";
import { type Library, libraryMenu, ownerNames, picksOf, sameId } from "../library/model.js";
import type { LibraryStore } from "../library/store.js";
import { newMenuSections } from "./all-menus-model.js";
import { actionTiles, menuInspectorLookStyles } from "./menu-inspector-look.js";
import {
  type MenusViewHost,
  menuActionTileGroups,
  menuGlyph,
  menuSlotDefaultLook,
  menuSlotDetails,
  menuSlotLook,
  menuSlotName,
  menuViewStyles,
} from "./menu-view.js";
import {
  type MenuListRef,
  type MenuTargets,
  type MenusDocument,
  NO_MENU_TARGETS,
  addWatchMenuOverride,
  addWatchMenuSlot,
  entityDomain,
  moveWatchMenuSlot,
  removeWatchMenuOverride,
  removeWatchMenuSlot,
  setWatchMenuSlotAction,
  setWatchMenuSlotColor,
  setWatchMenuSlotIcon,
  setWatchMenuSlotVisible,
  slotActionType,
  watchMenuActionLabel,
  scrubWatchMenuOrphanTriggers,
  watchMenuDomain,
  watchMenuShownSlots,
  watchMenuOverrideIds,
  watchMenuPositionLabel,
  watchMenuPositions,
  watchMenuSlotId,
  watchMenuSlots,
  watchMenusDefaults,
  withWatchMenuSlots,
} from "./model.js";

/** The ring's size and where its slots sit, in pixels. */
const RING = 236;
const RING_R = 86;

/** Each place's angle on the ring, in degrees from the right, clockwise. */
const ANGLES: Readonly<Record<string, number>> = {
  topCenter: -90, topRight: -45, rightCenter: 0, bottomRight: 45,
  bottomCenter: 90, bottomLeft: 135, leftCenter: 180, topLeft: -135,
};

/** The places in ring order, clockwise from the top. */
const RING_ORDER: readonly string[] = ["topCenter", "topRight", "rightCenter", "bottomRight", "bottomCenter", "bottomLeft", "leftCenter", "topLeft"];

/** The place a point lands on, given from the ring's centre in pixels: the
 * nearest by angle, or none in the middle, where the tile is. */
export function ringPlaceAt(dx: number, dy: number): string | undefined {
  if (Math.hypot(dx, dy) < 44) return undefined;
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  let best: string | undefined;
  let gap = Infinity;
  for (const [place, at] of Object.entries(ANGLES)) {
    const d = Math.abs(((angle - at + 540) % 360) - 180);
    if (d < gap) { gap = d; best = place; }
  }
  return best;
}

/** One menu the page's devices use for the entity quick menu: a library
 * menu, or none (`menuId` undefined: the app's own menu, until a change
 * makes one). */
export interface TileQuickMenuSet {
  menuId: string | undefined;
  name: string;
  owners: string[];
}

/** The page's devices grouped by the Entity quick menu each one uses, in the
 * devices' order. */
export function tileQuickMenuSets(library: Library | undefined, owners: readonly string[]): TileQuickMenuSet[] {
  const sets: TileQuickMenuSet[] = [];
  for (const owner of owners) {
    const raw = library === undefined ? undefined : picksOf(library, owner)?.menus?.entity;
    const menu = library === undefined ? undefined : libraryMenu(library, raw);
    const at = sets.find((s) => (s.menuId === undefined ? menu === undefined : menu !== undefined && sameId(s.menuId, menu.id)));
    if (at !== undefined) at.owners.push(owner);
    else sets.push({ menuId: menu?.id, name: menu?.name ?? "The app's own menu", owners: [owner] });
  }
  return sets;
}

/** The menu list an entity's quick menu reads: its type's, or the All
 * menu's for a type the watch has no menu of its own for. */
export function tileQuickMenuDomain(entityId: string): string {
  const domain = entityDomain(entityId);
  return watchMenuDomain(domain) === undefined ? "all" : domain;
}

/** Its type's menu, by name: "Light menu", "All menu". */
export function tileQuickMenuTypeName(entityId: string): string {
  return `${watchMenuDomain(tileQuickMenuDomain(entityId))?.label ?? "All"} menu`;
}

/** Whether the tile's entity has a quick menu worth a box: any entity tile. */
export function tileHasQuickMenu(entityId: string): boolean {
  return entityDomain(entityId) !== "";
}

/** The document with `entityId`'s own menu as `from` holds it, or without
 * one when `from` has none: how a save that met a newer menu puts this
 * entity's menu back in, leaving everything else as the newer menu has it. */
export function withEntityMenuOf(document: MenusDocument, from: MenusDocument, entityId: string): MenusDocument {
  if (!watchMenuOverrideIds(from).includes(entityId)) return removeWatchMenuOverride(document, entityId);
  const ref: MenuListRef = { list: "entity", entityId };
  return withWatchMenuSlots(document, ref, structuredClone(watchMenuSlots(from, ref)));
}

/** The document with `entityId` given its own menu, seeded with the slots
 * its tile shows now, the app's Timer and Tell me bell among them
 * (`watchMenuShownSlots`): the panel's `addWatchMenuOverride` seeds from
 * the stored slots only, and the app draws an own menu as stored, so those
 * two would go missing from the tile. */
export function withOwnMenu(document: MenusDocument, entityId: string): MenusDocument {
  if (watchMenuOverrideIds(document).includes(entityId)) return document;
  const seed = structuredClone(watchMenuShownSlots(document, entityDomain(entityId)));
  if (seed.length === 0) return addWatchMenuOverride(document, entityId);
  return withWatchMenuSlots(document, { list: "entity", entityId }, seed);
}

/** Whether two menus hold the same own menu for `entityId`, or both none. */
export function sameEntityMenu(a: MenusDocument, b: MenusDocument, entityId: string): boolean {
  const has = (d: MenusDocument) => watchMenuOverrideIds(d).includes(entityId);
  if (has(a) !== has(b)) return false;
  if (!has(a)) return true;
  const ref: MenuListRef = { list: "entity", entityId };
  return JSON.stringify(watchMenuSlots(a, ref)) === JSON.stringify(watchMenuSlots(b, ref));
}

/** A list of names in words: "A", "A and B", "A, B and C". */
function andList(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

interface Held {
  revision: number;
  document: MenusDocument;
}

/** One menu's edits waiting for the page's Save: on a library menu (its
 * revision when read), or on the app's own menu of some devices, which the
 * Save makes into a library menu for them. `entities` are the entities whose
 * own menus changed, which a Save that meets a newer menu puts back in. */
interface Pending {
  menuId: string | undefined;
  owners: readonly string[];
  document: MenusDocument;
  base: number | undefined;
  entities: Set<string>;
}

/** One edit of an entity's quick menu, which can be taken back and made again
 * also once it is saved. */
export interface QuickMenuStep {
  back(): void;
  again(): void;
}

/** One menu an edit changed: as it was, and as it became. */
interface StepPart {
  set: TileQuickMenuSet;
  before: MenusDocument;
  after: MenusDocument;
}

/**
 * The Quick menu's edits, saved by the page editor with the page's own
 * (`editor-save.ts`), whose bar says where both stand. One for the panel, so
 * edits live on when the tile card is drawn again or another tile is picked,
 * as the page's own draft does.
 */
export class QuickMenuEdits {
  private held = new Map<string, Held>();
  private pending = new Map<string, Pending>();
  private reading = new Set<string>();
  private listeners = new Set<() => void>();
  saving = false;
  /** Told of every edit, so the page editor puts it among its undo steps. */
  onStep: ((step: QuickMenuStep) => void) | undefined;
  /** The step a run of typing goes on in (`editEvery`'s `coalesce`). */
  private run: { key: string; parts: StepPart[] } | undefined;
  /** The library menus made for devices that had none, by the devices' key. */
  private made = new Map<string, string>();
  /** Steps taken back while a menu was being made or read. */
  private waiting: (() => boolean)[] = [];
  /** A menu is being made for devices that had none. Its id is not known yet,
   * so an edit waits for it. */
  private making = false;

  listen(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private changed(): void {
    if (!this.making) this.waiting = this.waiting.filter((go) => !go());
    for (const fn of [...this.listeners]) fn();
  }

  get dirty(): boolean {
    return this.pending.size > 0;
  }

  private static keyOf(set: TileQuickMenuSet): string {
    return set.menuId === undefined ? `app:${set.owners.map((o) => o.toUpperCase()).join(",")}` : set.menuId.toUpperCase();
  }

  /** Whether an edit waits for the save that is out. */
  get waits(): boolean {
    return this.making;
  }

  /** A library menu as read, or as saved last. */
  heldDocument(menuId: string): MenusDocument | undefined {
    return this.held.get(menuId.toUpperCase())?.document;
  }

  /** The menu as shown now: with its edits, else as read, else the app's
   * own. Undefined while a library menu is read. */
  documentOf(set: TileQuickMenuSet): MenusDocument | undefined {
    const pending = this.pending.get(QuickMenuEdits.keyOf(set));
    if (pending !== undefined) return pending.document;
    if (set.menuId === undefined) return watchMenusDefaults();
    return this.heldDocument(set.menuId);
  }

  /** Read a library menu when it is not read yet, or Home Assistant holds a
   * newer one than was read (and it has no edits waiting). */
  follow(hass: HassLike, menuId: string, known: number | undefined, failed: (text: string) => void): void {
    const key = menuId.toUpperCase();
    const have = this.held.get(key);
    if (have !== undefined && (known === undefined || have.revision >= known)) return;
    if (this.pending.has(key) || this.saving || this.reading.has(key)) return;
    this.reading.add(key);
    fetchLibraryItem(hass, "menus", menuId).then((reply) => {
      this.held.set(key, { revision: reply.revision, document: reply.document });
      this.changed();
    }, (err: unknown) => failed(libraryErrorText(err))).finally(() => this.reading.delete(key));
  }

  /** The menus of `sets` that give `entityId` an own menu other than the one
   * `shown` gives it (or `shown` gives it none): an edit leaves these as they
   * are unless the person asks for them too. Empty while a menu is read. */
  ownElsewhere(sets: readonly TileQuickMenuSet[], shown: TileQuickMenuSet, entityId: string): TileQuickMenuSet[] {
    const mine = this.documentOf(shown);
    if (mine === undefined) return [];
    const key = QuickMenuEdits.keyOf(shown);
    return sets.filter((s) => {
      if (QuickMenuEdits.keyOf(s) === key) return false;
      const d = this.documentOf(s);
      return d !== undefined && watchMenuOverrideIds(d).includes(entityId) && !sameEntityMenu(d, mine, entityId);
    });
  }

  /** Apply `change` to the menu of `shown`, and give the other menus of
   * `sets` the same own menu for `entityId`: one menu for every device of
   * the page (Jesse, 2026-12-17: a chip per menu sent his edit to Chen's
   * devices, not his iPhone). A menu that gives the entity an own menu of
   * its own, set in the Menus tab, is left as it is unless `alsoOwn`: the
   * person said yes to making it the same. Whether anything changed.
   * Nothing changes while a menu of `sets` is still being read. Edits with
   * one `coalesce` key after another are one step to take back. */
  editEvery(sets: readonly TileQuickMenuSet[], shown: TileQuickMenuSet, entityId: string, change: (d: MenusDocument) => MenusDocument, alsoOwn = false, coalesce?: string): boolean {
    if (this.making) return false;
    const documents = sets.map((s) => this.documentOf(s));
    // `sets` is made again on every draw, so the shown one is found by key.
    const at = sets.findIndex((s) => QuickMenuEdits.keyOf(s) === QuickMenuEdits.keyOf(shown));
    if (at < 0 || documents.some((d) => d === undefined)) return false;
    const keep = alsoOwn ? new Set<string>() : new Set(this.ownElsewhere(sets, shown, entityId).map((s) => QuickMenuEdits.keyOf(s)));
    const next = change(documents[at]!);
    const parts: StepPart[] = [];
    sets.forEach((set, i) => {
      if (keep.has(QuickMenuEdits.keyOf(set))) return;
      const document = documents[i]!;
      const want = i === at ? next : withEntityMenuOf(document, next, entityId);
      if (i !== at && sameEntityMenu(document, want, entityId)) return;
      if (this.put(set, entityId, document, want)) parts.push({ set, before: document, after: want });
    });
    if (parts.length === 0) return false;
    this.noteStep(entityId, parts, coalesce);
    this.changed();
    return true;
  }

  /** The next edit is a step of its own. */
  endRun(): void {
    this.run = undefined;
  }

  private noteStep(entityId: string, parts: StepPart[], coalesce: string | undefined): void {
    const key = coalesce === undefined ? undefined : `${entityId}|${coalesce}|${parts.map((p) => QuickMenuEdits.keyOf(p.set)).join("|")}`;
    if (key !== undefined && this.run?.key === key) {
      this.run.parts.forEach((part, i) => { part.after = parts[i]!.after; });
      return;
    }
    this.run = key === undefined ? undefined : { key, parts };
    const go = (to: "before" | "after") => () => {
      this.run = undefined;
      for (const part of parts) this.waiting.push(() => this.restore(part.set, entityId, part[to]));
      this.changed();
    };
    this.onStep?.({ back: go("before"), again: go("after") });
  }

  /** Give the entity the own menu `from` gives it, or none, in the menu `was`
   * is now. False while that menu is being read. */
  private restore(was: TileQuickMenuSet, entityId: string, from: MenusDocument): boolean {
    const made = was.menuId === undefined ? this.made.get(QuickMenuEdits.keyOf(was)) : undefined;
    const set = made === undefined ? was : { ...was, menuId: made };
    const document = this.documentOf(set);
    if (document === undefined) return false;
    if (!sameEntityMenu(document, from, entityId)) this.put(set, entityId, document, withEntityMenuOf(document, from, entityId));
    return true;
  }

  private put(set: TileQuickMenuSet, entityId: string, document: MenusDocument, next: MenusDocument): boolean {
    if (next === document) return false;
    const key = QuickMenuEdits.keyOf(set);
    if (set.menuId === undefined) this.made.delete(key);
    const was = this.pending.get(key);
    const base = was?.base ?? (set.menuId === undefined ? undefined : this.held.get(key)?.revision);
    if (set.menuId !== undefined && base === undefined) return false;
    const entities = new Set(was?.entities ?? []);
    entities.add(entityId);
    // Back to what Home Assistant holds: nothing is left to save.
    const stored = set.menuId === undefined ? watchMenusDefaults() : this.held.get(key)!.document;
    if (!this.saving && [...entities].every((id) => sameEntityMenu(next, stored, id))) {
      this.pending.delete(key);
      return true;
    }
    this.pending.set(key, { menuId: set.menuId, owners: [...set.owners], document: next, base, entities });
    return true;
  }

  discard(): boolean {
    if (this.saving || this.pending.size === 0) return false;
    this.pending.clear();
    this.run = undefined;
    this.waiting = [];
    this.changed();
    return true;
  }

  /** Save every menu with edits. Undefined when all went, else what went
   * wrong, in plain words; what failed keeps its edits. */
  async save(hass: HassLike, store: LibraryStore): Promise<string | undefined> {
    if (this.saving || this.pending.size === 0) return undefined;
    this.saving = true;
    this.changed();
    const words: string[] = [];
    try {
      for (const [key, out] of [...this.pending]) {
        this.making = out.menuId === undefined;
        const text = out.menuId === undefined ? await this.makeMenu(hass, store, key, out) : await this.saveMenu(hass, store, key, out);
        this.making = false;
        const now = this.pending.get(key);
        if (text !== undefined) words.push(text);
        else if (now === out) this.pending.delete(key);
        // Edited while it was on its way: the rest goes over what was saved.
        else if (now !== undefined) {
          const held = this.held.get(key);
          if (held !== undefined) this.pending.set(key, { ...now, base: held.revision, document: withMenusOf(held.document, now.document, now.entities) });
        }
      }
    } finally {
      this.making = false;
      this.saving = false;
      this.changed();
    }
    return words.length === 0 ? undefined : `The quick menu was not saved. ${words.join(" ")}`;
  }

  private async saveMenu(hass: HassLike, store: LibraryStore, key: string, out: Pending): Promise<string | undefined> {
    const menuId = out.menuId!;
    let document = out.document;
    let base = out.base!;
    for (let tries = 0; tries < 2; tries++) {
      try {
        const reply = await store.saveItem("menus", menuId, base, scrubWatchMenuOrphanTriggers(document));
        this.held.set(key, { revision: reply.revision, document });
        return undefined;
      } catch (err) {
        if (tries > 0 || libraryErrorCode(err) !== "conflict") return libraryErrorText(err);
        // Someone saved this menu since it was read: take theirs, with the
        // own menus edited here put back in.
        try {
          const fresh = await fetchLibraryItem(hass, "menus", menuId);
          document = withMenusOf(fresh.document as MenusDocument, out.document, out.entities);
          base = fresh.revision;
          this.held.set(key, { revision: fresh.revision, document: fresh.document });
        } catch (readErr) {
          return libraryErrorText(readErr);
        }
      }
    }
    return undefined;
  }

  /** The devices that use no library menu get one, made of the app's own
   * menu with the edits in it. */
  private async makeMenu(hass: HassLike, store: LibraryStore, key: string, out: Pending): Promise<string | undefined> {
    const [first, ...rest] = out.owners;
    if (first === undefined) return undefined;
    const made = await store.createMenu("entity", "Entity quick menu", newMenuSections("entity", out.document), first);
    if (!made.ok) return made.text;
    this.made.set(key, made.reply.id);
    // Read, so an undo of what was just saved has it. The tile card reads it
    // too, should this one fail.
    await fetchLibraryItem(hass, "menus", made.reply.id).then(
      (reply) => { this.held.set(made.reply.id.toUpperCase(), { revision: reply.revision, document: reply.document as MenusDocument }); },
      () => undefined,
    );
    for (const owner of rest) {
      const picked = await store.pickMenu(owner, "entity", made.reply.id);
      if (!picked.ok) return picked.text;
    }
    return undefined;
  }
}

/** `into` with the own menus of `entities` as `from` has them. */
function withMenusOf(into: MenusDocument, from: MenusDocument, entities: ReadonlySet<string>): MenusDocument {
  return [...entities].reduce((d, entityId) => withEntityMenuOf(d, from, entityId), into);
}

/** The panel's one set of Quick menu edits. */
export const quickMenuEdits = new QuickMenuEdits();

export class WaTileQuickMenu extends LitElement {
  @property({ attribute: false }) hass?: HassLike;
  @property({ attribute: false }) icons?: IconProvider;
  @property({ attribute: false }) entityId = "";
  @property({ attribute: false }) library?: Library;
  @property({ attribute: false }) store?: LibraryStore;
  /** The page's devices, by owner id. */
  @property({ attribute: false }) owners: readonly string[] = [];
  @property({ attribute: false }) devices: readonly LinkDevice[] = [];
  /** The device the editor previews: when no menu gives the entity its own
   * menu, the type menu drawn is this device's. */
  @property({ attribute: false }) device = "";
  @property({ attribute: false }) targets: MenuTargets = NO_MENU_TARGETS;
  @property({ attribute: false }) catalogKnown = false;
  @property({ attribute: false }) statusPagesKnown = false;
  @property({ attribute: false }) httpLibrary: "held" | "empty" | undefined = undefined;

  @state() private note: string | undefined;
  @state() private selected: string | undefined;

  /** The slot whose action list is open, by id. */
  @state() private actionsOpen: string | undefined;
  /** A slot being dragged round the ring: where the pointer is, in the
   * ring's pixels, and the place it would land on. */
  @state() private drag: { id: string; x: number; y: number; to: string | undefined } | undefined;
  private press: { id: string; pointerId: number; x: number; y: number; ring: HTMLElement } | undefined;
  private dragged = false;

  private readonly uiState = new Map<string, unknown>();
  private readonly symbols = new SymbolBrowser(() => this.requestUpdate());
  private unlisten: (() => void) | undefined;

  override connectedCallback(): void {
    super.connectedCallback();
    this.unlisten = quickMenuEdits.listen(() => this.requestUpdate());
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.unlisten?.();
    this.unlisten = undefined;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has("entityId") && changed.get("entityId") !== undefined) {
      this.selected = undefined;
      this.note = undefined;
    }
  }

  protected override updated(): void {
    const hass = this.hass;
    if (hass === undefined) return;
    for (const set of this.sets()) {
      if (set.menuId === undefined) continue;
      const known = this.library === undefined ? undefined : libraryMenu(this.library, set.menuId)?.revision;
      quickMenuEdits.follow(hass, set.menuId, known, (text) => { this.note = text; });
    }
  }

  private sets(): TileQuickMenuSet[] {
    return tileQuickMenuSets(this.library, this.owners);
  }

  /** The menu drawn: the previewed device's when it gives the entity its own
   * menu, else the first of the page's devices' menus that does, else the
   * previewed device's, else the first. An edit goes to every menu that
   * holds the same as this one or the type menu; one with an own menu of
   * its own waits for "Make them the same too". */
  private shownSet(): TileQuickMenuSet | undefined {
    const sets = this.sets();
    const hasOwn = (s: TileQuickMenuSet) => {
      const d = quickMenuEdits.documentOf(s);
      return d !== undefined && watchMenuOverrideIds(d).includes(this.entityId);
    };
    const mine = sets.find((s) => s.owners.some((o) => sameId(o, this.device)));
    if (mine !== undefined && hasOwn(mine)) return mine;
    return sets.find(hasOwn) ?? mine ?? sets[0];
  }

  private documentOf(set: TileQuickMenuSet): MenusDocument | undefined {
    return quickMenuEdits.documentOf(set);
  }

  private edit(set: TileQuickMenuSet, change: (d: MenusDocument) => MenusDocument, alsoOwn = false, coalesce?: string): boolean {
    this.note = undefined;
    return quickMenuEdits.editEvery(this.sets(), set, this.entityId, change, alsoOwn, coalesce);
  }

  // ── drawing ────────────────────────────────────────────────────────────

  private viewHost(set: TileQuickMenuSet, document: MenusDocument): MenusViewHost | undefined {
    const hass = this.hass;
    const icons = this.icons;
    if (hass === undefined || icons === undefined) return undefined;
    return {
      hass,
      icons,
      symbols: this.symbols,
      document,
      targets: this.targets,
      catalogKnown: this.catalogKnown,
      ...(this.httpLibrary === undefined ? {} : { httpLibrary: this.httpLibrary }),
      statusPagesKnown: this.statusPagesKnown,
      get busy() { return quickMenuEdits.waits; },
      uiState: this.uiState,
      screen: { width: 205, height: 251 },
      scale: 1,
      switcherPages: [],
      edit: (change, coalesce) => this.edit(set, change, false, coalesce),
      endCoalesce: () => quickMenuEdits.endRun(),
      requestUpdate: () => this.requestUpdate(),
    };
  }

  protected override render(): TemplateResult | typeof nothing {
    const entityId = this.entityId;
    if (!tileHasQuickMenu(entityId) || this.hass === undefined) return nothing;
    const sets = this.sets();
    if (sets.length === 0) return html`<p class="qm-line">Put this page on a device first. Its quick menu comes from the device's menus.</p>`;
    const set = this.shownSet() ?? sets[0]!;
    const document = this.documentOf(set);
    const typeName = tileQuickMenuTypeName(entityId);
    if (document === undefined || sets.some((s) => quickMenuEdits.documentOf(s) === undefined)) return html`<p class="qm-line">Reading the menu…</p>`;
    const own = watchMenuOverrideIds(document).includes(entityId);
    const ref: MenuListRef = { list: "entity", entityId };
    const slots = own ? watchMenuSlots(document, ref) : watchMenuShownSlots(document, entityDomain(entityId));
    const mode = segField("Which menu", own ? "own" : "type", [["type", typeName], ["own", "Its own menu"]] as ["type" | "own", string][], (v) => {
      if (v === "own") this.edit(set, (d) => withOwnMenu(d, entityId));
      else this.edit(set, (d) => removeWatchMenuOverride(d, entityId));
      this.selected = undefined;
    });
    const host = this.viewHost(set, document);
    const slot = own && this.selected !== undefined ? slots.find((s) => sameId(watchMenuSlotId(s), this.selected)) : undefined;
    // The devices that show what this box shows.
    const alike = sets.filter((s) => sameEntityMenu(quickMenuEdits.documentOf(s)!, document, entityId));
    const names = ownerNames(alike.flatMap((s) => s.owners), this.devices);
    const entityName = this.entityName();
    // Devices with an own menu of their own for it, set in the Menus tab: an
    // edit here leaves them as they are until the person says to.
    const elsewhere = quickMenuEdits.ownElsewhere(sets, set, entityId);
    const elsewhereNames = ownerNames(elsewhere.flatMap((s) => s.owners), this.devices);
    const elsewhereOne = elsewhereNames.length === 1;
    // Devices that still use the type menu for it, from before every edit
    // went to all of them.
    const behind = sets.filter((s) => !alike.includes(s) && !elsewhere.includes(s));
    const behindNames = ownerNames(behind.flatMap((s) => s.owners), this.devices);
    return html`
      <div class="qm-mode">${mode}</div>
      <div class="qm-grid ${own ? "own" : "type"}">
        ${this.renderRing(set, document, slots, own)}
        ${this.renderList(set, document, slots, own)}
      </div>
      ${own ? html`
        <p class="qm-line qm-how">Click a slot to change it. Drag it to another place to move it. Click a + to add one.</p>
        ${slot !== undefined && host !== undefined ? this.renderSlotCard(host, set, ref, slot) : nothing}
        <div class="qm-foot">
          <p class="qm-line">Shows on every tile of ${entityName}${names.length === 0 ? "" : html`, on ${andList(names)}`}.</p>
          <button type="button" class="pe-btn" @click=${() => { this.edit(set, (d) => removeWatchMenuOverride(d, entityId)); this.selected = undefined; }}>
            ${uiIcon("undo")}<span>Back to the ${typeName.toLowerCase()}</span></button>
        </div>
        ${behind.length === 0 ? nothing : html`<div class="qm-foot qm-behind">
          <p class="qm-line warn">${behindNames.length === 0 ? "Some devices" : andList(behindNames)} still ${behindNames.length === 1 ? "uses" : "use"} the ${typeName.toLowerCase()} for it.</p>
          <button type="button" class="pe-btn pe-go" @click=${() => this.edit(set, (d) => d)}>
            ${uiIcon("duplicate")}<span>Use it there too</span></button>
        </div>`}
        ${this.renderElsewhere(set, elsewhere, elsewhereNames, elsewhereOne)}`
      : html`
        <p class="qm-line">${tileQuickMenuDomain(entityId) === "all" ? `This tile uses the All menu` : `Every ${typeName.replace(/ menu$/, "").toLowerCase()} uses the ${typeName.toLowerCase()}`}.${sets.length === 1 ? html` It is part of ${set.name}${names.length === 0 ? "" : html`, on ${andList(names)}`}.` : nothing}</p>
        <div class="qm-acts">
          <button type="button" class="pe-btn pe-go" @click=${() => this.edit(set, (d) => withOwnMenu(d, entityId))}>
            ${uiIcon("plus")}<span>Give it its own menu</span></button>
          ${set.menuId === undefined || sets.length > 1 ? nothing : html`<button type="button" class="pe-btn"
            @click=${() => { navigatePanel(undefined, libraryItemPath("menus", set.menuId!)); }}>
            ${uiIcon("radial")}<span>Edit the ${typeName.toLowerCase()}</span></button>`}
        </div>
        ${this.renderElsewhere(set, elsewhere, elsewhereNames, elsewhereOne)}`}
      ${this.note === undefined ? nothing : html`<p class="qm-line warn" role="alert">${this.note}</p>`}`;
  }

  /** The notice for devices with an own menu of their own for the entity:
   * named, left as they are, and one button that makes them the same. */
  private renderElsewhere(set: TileQuickMenuSet, elsewhere: readonly TileQuickMenuSet[], names: readonly string[], one: boolean): TemplateResult | typeof nothing {
    if (elsewhere.length === 0) return nothing;
    const who = names.length === 0 ? "Some devices have their" : `${andList(names)} ${one ? "has its" : "have their"}`;
    return html`<div class="qm-foot qm-behind qm-elsewhere">
      <p class="qm-line warn">${who} own menu for this. Your edits leave ${one ? "it as it is" : "them as they are"}.</p>
      <button type="button" class="pe-btn" @click=${() => this.edit(set, (d) => d, true)}>
        ${uiIcon("duplicate")}<span>${one ? "Make it the same too" : "Make them the same too"}</span></button>
    </div>`;
  }

  private entityName(): string {
    const name = this.hass?.states[this.entityId]?.attributes?.friendly_name;
    return typeof name === "string" && name.trim() !== "" ? name : this.entityId;
  }

  private slotName(document: MenusDocument, slot: JsonObject): string {
    const host = this.hass === undefined ? undefined : { hass: this.hass, targets: this.targets, document };
    return host === undefined ? "" : menuSlotName(host as unknown as MenusViewHost, slot);
  }

  private pick(set: TileQuickMenuSet, own: boolean, position: string, slot: JsonObject | undefined): void {
    if (!own) return;
    if (slot !== undefined) {
      const id = watchMenuSlotId(slot);
      this.selected = sameId(id, this.selected) ? undefined : id;
      return;
    }
    let added: string | undefined;
    this.edit(set, (d) => {
      const result = addWatchMenuSlot(d, { list: "entity", entityId: this.entityId }, { position, targets: this.targets });
      added = result.id;
      return result.document;
    });
    if (added !== undefined) {
      this.selected = added;
      this.actionsOpen = added;
    }
  }

  /** Move a slot to `position`; a slot already there takes the place it left. */
  private move(set: TileQuickMenuSet, id: string, position: string): void {
    this.edit(set, (d) => moveWatchMenuSlot(d, { list: "entity", entityId: this.entityId }, id, position));
  }

  // ── dragging on the ring ───────────────────────────────────────────────

  private onDotDown(e: PointerEvent, id: string): void {
    if (e.button !== 0) return;
    const ring = (e.currentTarget as HTMLElement).closest(".qm-ring");
    if (ring === null) return;
    this.press = { id, pointerId: e.pointerId, x: e.clientX, y: e.clientY, ring: ring as HTMLElement };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }

  private onDotMove(e: PointerEvent): void {
    const press = this.press;
    if (press === undefined || press.pointerId !== e.pointerId) return;
    if (this.drag === undefined && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 5) return;
    const box = press.ring.getBoundingClientRect();
    const x = e.clientX - box.left;
    const y = e.clientY - box.top;
    this.drag = { id: press.id, x, y, to: ringPlaceAt(x - RING / 2, y - RING / 2) };
  }

  private onDotUp(e: PointerEvent, set: TileQuickMenuSet): void {
    const press = this.press;
    if (press === undefined || press.pointerId !== e.pointerId) return;
    const drag = this.drag;
    this.press = undefined;
    this.drag = undefined;
    if (drag === undefined) return;
    // The click that follows a drag picks nothing.
    this.dragged = true;
    if (drag.to !== undefined) {
      this.move(set, drag.id, drag.to);
      this.selected = drag.id;
    }
  }

  private onDotCancel(): void {
    this.press = undefined;
    this.drag = undefined;
  }

  /** The arrow keys move a focused slot one place round the ring. */
  private onDotKey(e: KeyboardEvent, set: TileQuickMenuSet, slot: JsonObject): void {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (step === 0 || typeof slot.position !== "string") return;
    e.preventDefault();
    const at = RING_ORDER.indexOf(slot.position);
    if (at < 0) return;
    this.move(set, watchMenuSlotId(slot), RING_ORDER[(at + step + RING_ORDER.length) % RING_ORDER.length]!);
  }

  private renderRing(set: TileQuickMenuSet, document: MenusDocument, slots: readonly JsonObject[], own: boolean): TemplateResult {
    const icons = this.icons;
    const mid = RING / 2;
    const drag = own ? this.drag : undefined;
    const spot = (position: string) => {
      const angle = ((ANGLES[position] ?? 0) * Math.PI) / 180;
      return { x: mid + RING_R * Math.cos(angle), y: mid + RING_R * Math.sin(angle) };
    };
    const dots = watchMenuPositions().map((position) => ({ position, slot: slots.find((s) => s.position === position) }));
    return html`<div class="qm-ring ${drag === undefined ? "" : "dragging"}" aria-label="The quick menu around the tile">
      <svg class="qm-track" viewBox=${`0 0 ${RING} ${RING}`} aria-hidden="true"><circle cx=${mid} cy=${mid} r=${RING_R}></circle></svg>
      <div class="qm-tile" title=${this.entityName()}><span>${this.entityName()}</span></div>
      ${drag?.to === undefined ? nothing : html`<span class="qm-drop" style=${`left:${spot(drag.to).x}px;top:${spot(drag.to).y}px`} aria-hidden="true"></span>`}
      ${repeat(dots, (d) => (d.slot === undefined ? `free:${d.position}` : `slot:${watchMenuSlotId(d.slot)}`), ({ position, slot }) => {
        const { x, y } = spot(position);
        const place = watchMenuPositionLabel(position).toLowerCase();
        if (slot === undefined) {
          return own ? html`<button type="button" class="qm-dot free" style=${`left:${x}px;top:${y}px`}
              title=${`Add a slot at ${place}`} aria-label=${`Add a slot at ${place}`}
              @click=${() => this.pick(set, own, position, undefined)}>${uiIcon("plus")}</button>`
            : html`<span class="qm-dot empty" style=${`left:${x}px;top:${y}px`} aria-hidden="true"></span>`;
        }
        const look = menuSlotLook(slot);
        const id = watchMenuSlotId(slot);
        const on = own && sameId(id, this.selected);
        const name = this.slotName(document, slot);
        const glyph = icons === undefined ? nothing : menuGlyph({ icons }, look.icon, 18, look.color);
        if (!own) return html`<span class="qm-dot ro" style=${`left:${x}px;top:${y}px;--c:${look.color}`} title=${`${name}, ${place}`}>${glyph}</span>`;
        const held = drag !== undefined && sameId(drag.id, id);
        const at = held ? { x: drag.x, y: drag.y } : { x, y };
        return html`<button type="button" class="qm-dot ${on ? "on" : ""} ${held ? "held" : ""} ${slot.isVisible === false ? "off" : ""}"
            style=${`left:${at.x}px;top:${at.y}px;--c:${look.color}`}
            title=${`${name}, ${place}. Drag to move it.`} aria-label=${`${name}, ${place}. The arrow keys move it.`} aria-pressed=${on ? "true" : "false"}
            @pointerdown=${(e: PointerEvent) => this.onDotDown(e, id)} @pointermove=${(e: PointerEvent) => this.onDotMove(e)}
            @pointerup=${(e: PointerEvent) => this.onDotUp(e, set)} @pointercancel=${() => this.onDotCancel()}
            @keydown=${(e: KeyboardEvent) => this.onDotKey(e, set, slot)}
            @click=${() => { if (this.dragged) { this.dragged = false; return; } this.pick(set, own, position, slot); }}>${glyph}</button>`;
      })}
    </div>`;
  }

  private renderList(set: TileQuickMenuSet, document: MenusDocument, slots: readonly JsonObject[], own: boolean): TemplateResult {
    const rows = watchMenuPositions().flatMap((position) => {
      const slot = slots.find((s) => s.position === position);
      return slot === undefined ? [] : [{ position, slot }];
    });
    return html`<ul class="qm-list">
      ${rows.map(({ position, slot }) => {
        const place = watchMenuPositionLabel(position);
        const placeWords = place.charAt(0) + place.slice(1).toLowerCase();
        const look = menuSlotLook(slot);
        const on = own && sameId(watchMenuSlotId(slot), this.selected);
        const body = html`<i class="qm-c" style=${`--c:${look.color}`}></i><b>${this.slotName(document, slot)}</b><small>${placeWords}${slot.isVisible === false ? ", hidden" : ""}</small>`;
        return html`<li>${own
          ? html`<button type="button" class="qm-row ${on ? "on" : ""} ${slot.isVisible === false ? "off" : ""}" aria-pressed=${on ? "true" : "false"} @click=${() => this.pick(set, own, position, slot)}>${body}</button>`
          : html`<div class="qm-row ro">${body}</div>`}</li>`;
      })}
      ${rows.length === 0 ? html`<li class="qm-line">${own ? "No slots yet. Click a + on the ring to add one." : "This menu is empty."}</li>` : nothing}
    </ul>`;
  }

  /** The picked slot, in one card: its name and place with Shown and Remove
   * at the top, then what it does (the picked action, the whole list behind
   * Change), its voice, and its icon and color. Where it is goes by dragging
   * on the ring, so there is no place grid. */
  private renderSlotCard(host: MenusViewHost, set: TileQuickMenuSet, ref: MenuListRef, slot: JsonObject): TemplateResult {
    const id = watchMenuSlotId(slot);
    const look = menuSlotLook(slot);
    const def = menuSlotDefaultLook(slot);
    const raw = slotActionType(slot);
    const shown = slot.isVisible !== false;
    const place = typeof slot.position === "string" ? watchMenuPositionLabel(slot.position) : "";
    const details = menuSlotDetails(host, ref, slot);
    const open = sameId(this.actionsOpen, id) || !details.known;
    const glyph = this.icons === undefined ? nothing : menuGlyph({ icons: this.icons }, look.icon, 16, look.color);
    const tiles = menuActionTileGroups(host, ref, slot);
    const label = tiles.flatMap((g) => g.tiles).find((t) => t.raw === raw)?.label ?? watchMenuActionLabel(raw);
    return html`<div class="qs" aria-label=${`Slot: ${menuSlotName(host, slot)}`}>
      <div class="qs-head">
        <span class="qs-glyph" style=${`--c:${look.color}`}>${glyph}</span>
        <span class="qs-title"><b>${menuSlotName(host, slot)}</b><small>${place.charAt(0) + place.slice(1).toLowerCase()}${shown ? "" : ", hidden on the watch"}</small></span>
        <button type="button" class="qs-icon ${shown ? "" : "off"}" aria-pressed=${shown ? "false" : "true"}
          title=${shown ? "Shown on the watch. Click to hide it." : "Hidden on the watch. Click to show it."}
          aria-label=${shown ? "Hide on the watch" : "Show on the watch"}
          @click=${() => this.edit(set, (d) => setWatchMenuSlotVisible(d, ref, id, !shown))}>${uiIcon(shown ? "show" : "hide")}</button>
        <button type="button" class="qs-icon danger" title="Remove this slot" aria-label="Remove this slot"
          @click=${() => { this.edit(set, (d) => removeWatchMenuSlot(d, ref, id)); this.selected = undefined; }}>${uiIcon("delete")}</button>
      </div>
      <div class="qs-sec">
        <h5>What it does</h5>
        ${open ? html`${details.known ? nothing : html`<div class="hint warn">A newer app wrote this action. A watch with an older app cannot run it until the app is updated. Pick another action to replace it.</div>`}
            ${actionTiles(host.icons, raw, tiles, (next) => { this.edit(set, (d) => setWatchMenuSlotAction(d, ref, id, next, host.targets)); this.actionsOpen = undefined; })}
            <button type="button" class="qs-change" @click=${() => { this.actionsOpen = undefined; }}>Done</button>`
          : html`<button type="button" class="qs-action" aria-expanded="false" @click=${() => { this.actionsOpen = id; }}>
              <span class="qs-glyph sm" style=${`--c:${look.color}`}>${glyph}</span><b>${label}</b><span class="qs-change-t">Change</span></button>`}
        <div class="qs-fields">${details.fields}</div>
      </div>
      ${details.voice === undefined ? nothing : html`<div class="qs-sec"><h5>Voice</h5><div class="qs-fields me-voice">${details.voice}</div></div>`}
      <div class="qs-sec">
        <h5>Icon and color</h5>
        <div class="qs-look">
          <div class="ts-stack">${symbolField({ icons: host.icons, symbols: host.symbols }, typeof slot.icon === "string" ? slot.icon : "",
            (v) => this.edit(set, (d) => setWatchMenuSlotIcon(d, ref, id, v)), `qm:icon:${id}`,
            { plainNames: true, tint: typeof slot.color === "string" ? slot.color : def?.color })}</div>
          <div class="ts-no-alpha ts-stack">${colorField("Color", typeof slot.color === "string" ? slot.color : undefined,
            (v) => { if (v !== undefined) this.edit(set, (d) => setWatchMenuSlotColor(d, ref, id, v)); }, false, def?.color)}</div>
        </div>
      </div>
    </div>`;
  }

  static override styles = [formStyles, inspectorStyles, menuViewStyles, menuInspectorLookStyles, css`
    :host { display: block; container-type: inline-size; color: var(--wa-ink); }
    .qm-line { margin: 8px 0 0; font-size: 12.5px; line-height: 1.45; color: var(--wa-muted); }
    .qm-line.warn { color: var(--wa-amber); }
    .qm-mode .field { padding: 0; }

    .qm-grid { display: grid; grid-template-columns: var(--ring, 236px) minmax(0, 1fr); gap: 14px; align-items: center; margin-top: 10px; }
    @container (max-width: 470px) {
      .qm-grid { grid-template-columns: minmax(0, 1fr); justify-items: center; }
      .qm-list { width: 100%; }
    }
    .qm-ring { position: relative; width: 236px; height: 236px; border-radius: 50%; background: #000; flex: none; }
    .qm-track { position: absolute; inset: 0; width: 100%; height: 100%; }
    .qm-track circle { fill: none; stroke: rgba(255, 255, 255, .14); stroke-width: 1; stroke-dasharray: 3 3; }
    .qm-tile {
      position: absolute; left: 50%; top: 50%; width: 72px; height: 52px; transform: translate(-50%, -50%);
      display: grid; place-items: end start; padding: 6px 7px; box-sizing: border-box; border-radius: 12px;
      background: var(--ts-tile, #d6a21e); color: #111; font-size: 10px; font-weight: 650; line-height: 1.15;
    }
    .qm-tile span { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .qm-dot {
      position: absolute; width: 44px; height: 44px; margin: 0; padding: 0; transform: translate(-50%, -50%);
      display: grid; place-items: center; border-radius: 50%; box-sizing: border-box;
      border: 1.5px solid var(--c, rgba(255, 255, 255, .3)); background: color-mix(in srgb, var(--c, #888) 22%, #000);
      color: #fff; font: inherit;
    }
    button.qm-dot { cursor: pointer; }
    .qm-dot svg { display: block; }
    .qm-dot.on { box-shadow: 0 0 0 2px #000, 0 0 0 4px #fff; }
    .qm-dot:focus-visible { outline: none; box-shadow: 0 0 0 2px #000, 0 0 0 4px var(--wa-accent); }
    .qm-dot.off { opacity: .45; }
    .qm-dot.ro { opacity: .8; }
    .qm-dot.empty { width: 30px; height: 30px; border: 1px dashed rgba(255, 255, 255, .18); background: transparent; }
    .qm-dot.free { width: 34px; height: 34px; border: 1.5px dashed rgba(255, 255, 255, .3); background: transparent; color: rgba(255, 255, 255, .6); }
    .qm-dot.free:hover { color: #fff; border-color: rgba(255, 255, 255, .7); }
    .qm-dot.free svg { width: 14px; height: 14px; }

    .qm-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .qm-row {
      width: 100%; display: grid; grid-template-columns: 14px minmax(0, 1fr) auto; align-items: center; gap: 8px;
      min-height: 28px; padding: 3px 8px; box-sizing: border-box; border: 1px solid transparent; border-radius: 8px;
      background: transparent; color: var(--wa-ink); font: inherit; text-align: left;
    }
    button.qm-row { cursor: pointer; }
    button.qm-row:hover { background: rgba(127, 127, 127, .08); }
    .qm-row.on { background: var(--wa-sel-bg); border-color: var(--wa-sel-ring); }
    .qm-row:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .qm-row b { font-size: 12.5px; font-weight: 550; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .qm-row small { font-size: 11.5px; color: var(--wa-muted); white-space: nowrap; }
    .qm-row.add b { font-weight: 500; color: var(--wa-muted); }
    .qm-c { width: 10px; height: 10px; border-radius: 50%; background: var(--c); }
    .qm-plus { display: grid; place-items: center; width: 14px; height: 14px; color: var(--wa-muted); }
    .qm-plus svg { width: 12px; height: 12px; }

    .qm-acts { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
    .qm-how { margin-top: 10px; }
    .qm-row.off b { color: var(--wa-muted); }
    .qm-foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 12px; margin-top: 12px; }
    .qm-foot .qm-line { margin: 0; flex: 1 1 220px; }

    /* Dragging a slot round the ring. A slot glides to its new place; the
       one under the pointer follows it at once. */
    button.qm-dot:not(.free) { touch-action: none; cursor: grab; transition: left .18s ease, top .18s ease; }
    .qm-ring.dragging button.qm-dot { cursor: grabbing; }
    .qm-dot.held { transition: none; z-index: 3; box-shadow: 0 0 0 2px #000, 0 0 0 4px #fff, 0 8px 18px rgba(0, 0, 0, .6); }
    .qm-drop {
      position: absolute; width: 52px; height: 52px; transform: translate(-50%, -50%); border-radius: 50%;
      border: 2px dashed rgba(255, 255, 255, .75); pointer-events: none;
    }
    @media (prefers-reduced-motion: reduce) { button.qm-dot:not(.free) { transition: none; } }

    /* The picked slot's card. */
    .qs {
      margin-top: 12px; padding: 12px 14px 14px; border-radius: 12px;
      background: color-mix(in srgb, var(--wa-ink) 3%, transparent);
      box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--wa-line) 85%, transparent);
    }
    .qs-head { display: flex; align-items: center; gap: 10px; }
    .qs-glyph {
      flex: none; display: grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; box-sizing: border-box;
      border: 1.5px solid var(--c); background: color-mix(in srgb, var(--c) 22%, #000);
    }
    .qs-glyph.sm { width: 24px; height: 24px; border-width: 1px; }
    .qs-glyph.sm svg { width: 13px; height: 13px; }
    .qs-title { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
    .qs-title b { font-size: 14px; font-weight: 650; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .qs-title small { font-size: 12px; color: var(--wa-muted); }
    .qs-icon {
      flex: none; display: grid; place-items: center; width: 32px; height: 32px; padding: 0; border-radius: 50%;
      border: 1px solid var(--wa-line-strong); background: transparent; color: var(--wa-ink); cursor: pointer;
    }
    .qs-icon svg { width: 16px; height: 16px; }
    .qs-icon:hover { background: rgba(127, 127, 127, .1); }
    .qs-icon.off { color: var(--wa-muted); border-style: dashed; }
    .qs-icon.danger { color: var(--wa-need); }
    .qs-icon:focus-visible, .qs-action:focus-visible, .qs-change:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .qs-sec { margin-top: 14px; padding-top: 12px; border-top: 1px solid color-mix(in srgb, var(--wa-line) 70%, transparent); }
    .qs-sec h5 { margin: 0 0 8px; font-size: 12px; font-weight: 650; color: var(--wa-muted); letter-spacing: .01em; }
    .qs-action {
      width: 100%; display: flex; align-items: center; gap: 10px; min-height: 40px; padding: 6px 12px 6px 8px; box-sizing: border-box;
      border: 1px solid var(--wa-line-strong); border-radius: 10px; background: transparent; color: var(--wa-ink); font: inherit; text-align: left; cursor: pointer;
    }
    .qs-action:hover { background: rgba(127, 127, 127, .08); }
    .qs-action b { flex: 1; font-size: 13px; font-weight: 600; }
    .qs-change-t { font-size: 12.5px; color: var(--wa-accent); }
    .qs-change {
      margin-top: 8px; min-height: 28px; padding: 0 12px; border: 1px solid var(--wa-line-strong); border-radius: 999px;
      background: transparent; color: var(--wa-ink); font: inherit; font-size: 12.5px; cursor: pointer;
    }
    .qs-fields { display: flex; flex-direction: column; gap: 4px; --wa-lab: 110px; }
    .qs-fields:empty { display: none; }
    .qs-fields > .mi-desc { margin-top: 8px; }
    .qs-look { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 10px; align-items: start; }
    @container (max-width: 470px) { .qs-look { grid-template-columns: minmax(0, 1fr); } }
    .qs-look .field { padding: 0; }
    .pe-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      flex: none; min-height: 32px; padding: 0 12px; border: 1px solid var(--wa-line-strong); border-radius: 999px;
      background: var(--wa-card); color: var(--wa-ink); font: inherit; font-size: 13px; cursor: pointer;
    }
    .pe-btn:hover:not(:disabled) { background: var(--wa-panel); }
    .pe-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .pe-btn:disabled { opacity: .55; cursor: default; }
    .pe-btn svg { width: 15px; height: 15px; }
    .pe-btn.pe-go { border-color: transparent; background: var(--wa-primary-bg); color: var(--wa-primary-ink); }
    .pe-btn.pe-go:hover:not(:disabled) { background: var(--wa-primary-bg); filter: brightness(1.1); }
    .pe-btn.pe-danger { color: var(--wa-need); align-self: flex-start; }
  `];
}

if (!customElements.get("wa-tile-quick-menu")) customElements.define("wa-tile-quick-menu", WaTileQuickMenu);

declare global {
  interface HTMLElementTagNameMap {
    "wa-tile-quick-menu": WaTileQuickMenu;
  }
}
