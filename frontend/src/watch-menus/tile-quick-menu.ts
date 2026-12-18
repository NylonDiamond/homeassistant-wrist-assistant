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
// may use different menus: then a chip picks the one to edit. Edits save on
// their own after a short pause, as the library's own saves do; a save that
// meets a newer menu reads it again and puts this entity's menu back in.
//
// Nothing here draws on the watch or iPhone previews (Jesse, 2026-12-17).

import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { inspectorStyles } from "../editor-chrome.js";
import { formStyles } from "../form-styles.js";
import type { HassLike } from "../ha-api.js";
import type { IconProvider } from "../renderer.js";
import { SymbolBrowser } from "../symbols.js";
import { uiIcon } from "../ui-icons.js";
import { navigatePanel, libraryItemPath } from "../shell.js";
import { segField } from "../editors.js";
import type { LinkDevice } from "../watch-pages/devices.js";
import type { JsonObject } from "../watch-pages/model.js";
import { fetchLibraryItem, libraryErrorCode, libraryErrorText } from "../library/client.js";
import { type Library, libraryMenu, ownerNames, picksOf, sameId } from "../library/model.js";
import type { LibraryStore } from "../library/store.js";
import { newMenuSections } from "./all-menus-model.js";
import { menuInspectorLookStyles } from "./menu-inspector-look.js";
import {
  type MenusViewHost,
  menuGlyph,
  menuSlotLook,
  menuSlotName,
  menuViewStyles,
  renderMenuSlotInspector,
} from "./menu-view.js";
import {
  type MenuListRef,
  type MenuTargets,
  type MenusDocument,
  NO_MENU_TARGETS,
  addWatchMenuOverride,
  addWatchMenuSlot,
  entityDomain,
  removeWatchMenuOverride,
  scrubWatchMenuOrphanTriggers,
  watchMenuDomain,
  watchMenuEffectiveSlots,
  watchMenuOverrideIds,
  watchMenuPositionLabel,
  watchMenuPositions,
  watchMenuSlotId,
  watchMenuSlots,
  watchMenusDefaults,
  withWatchMenuSlots,
} from "./model.js";

/** How long after the last edit the menu is saved. */
const SAVE_AFTER_MS = 600;

/** The ring's size and where its slots sit, in pixels. */
const RING = 236;
const RING_R = 86;

/** Each place's angle on the ring, in degrees from the right, clockwise. */
const ANGLES: Readonly<Record<string, number>> = {
  topCenter: -90, topRight: -45, rightCenter: 0, bottomRight: 45,
  bottomCenter: 90, bottomLeft: 135, leftCenter: 180, topLeft: -135,
};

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

/** A list of names in words: "A", "A and B", "A, B and C". */
function andList(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

interface Held {
  revision: number;
  document: MenusDocument;
}

export class WaTileQuickMenu extends LitElement {
  @property({ attribute: false }) hass?: HassLike;
  @property({ attribute: false }) icons?: IconProvider;
  @property({ attribute: false }) entityId = "";
  @property({ attribute: false }) library?: Library;
  @property({ attribute: false }) store?: LibraryStore;
  /** The page's devices, by owner id. */
  @property({ attribute: false }) owners: readonly string[] = [];
  @property({ attribute: false }) devices: readonly LinkDevice[] = [];
  @property({ attribute: false }) targets: MenuTargets = NO_MENU_TARGETS;
  @property({ attribute: false }) catalogKnown = false;
  @property({ attribute: false }) statusPagesKnown = false;
  @property({ attribute: false }) httpLibrary: "held" | "empty" | undefined = undefined;

  /** The menu set picked by its menu id ("" for the app's own menu). */
  @state() private picked: string | undefined;
  /** Each library menu as last read or saved. */
  @state() private held = new Map<string, Held>();
  /** Edits not saved yet, on one menu. */
  @state() private local: { menuId: string; document: MenusDocument; base: number } | undefined;
  @state() private saving = false;
  @state() private note: string | undefined;
  @state() private selected: string | undefined;

  private readonly uiState = new Map<string, unknown>();
  private readonly symbols = new SymbolBrowser(() => this.requestUpdate());
  private saveTimer: ReturnType<typeof setTimeout> | undefined;
  private reading = new Set<string>();

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.flush();
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has("entityId") && changed.get("entityId") !== undefined) {
      this.flush();
      this.selected = undefined;
      this.note = undefined;
    }
  }

  protected override updated(): void {
    const set = this.shownSet();
    const menuId = set?.menuId;
    if (menuId === undefined) return;
    const known = this.library === undefined ? undefined : libraryMenu(this.library, menuId)?.revision;
    const have = this.held.get(menuId);
    if (have !== undefined && (known === undefined || have.revision >= known)) return;
    if (this.local?.menuId === menuId || this.saving) return;
    void this.read(menuId);
  }

  private async read(menuId: string): Promise<void> {
    const hass = this.hass;
    if (hass === undefined || this.reading.has(menuId)) return;
    this.reading.add(menuId);
    try {
      const reply = await fetchLibraryItem(hass, "menus", menuId);
      const next = new Map(this.held);
      next.set(menuId, { revision: reply.revision, document: reply.document });
      this.held = next;
    } catch (err) {
      this.note = libraryErrorText(err);
    } finally {
      this.reading.delete(menuId);
    }
  }

  private sets(): TileQuickMenuSet[] {
    return tileQuickMenuSets(this.library, this.owners);
  }

  private shownSet(): TileQuickMenuSet | undefined {
    const sets = this.sets();
    return sets.find((s) => (s.menuId ?? "") === this.picked) ?? sets[0];
  }

  /** The menu as it is shown now: the unsaved edits, else as read, else the
   * app's own menu for a set with no library menu. Undefined while it is
   * read. */
  private documentOf(set: TileQuickMenuSet): MenusDocument | undefined {
    if (set.menuId === undefined) return watchMenusDefaults();
    if (this.local !== undefined && sameId(this.local.menuId, set.menuId)) return this.local.document;
    return this.held.get(set.menuId)?.document;
  }

  // ── edits and saves ────────────────────────────────────────────────────

  private edit(set: TileQuickMenuSet, change: (d: MenusDocument) => MenusDocument): boolean {
    const document = this.documentOf(set);
    if (document === undefined) return false;
    const next = change(document);
    if (next === document) return false;
    if (set.menuId === undefined) {
      void this.makeMenu(set, next);
      return true;
    }
    const base = this.local !== undefined && sameId(this.local.menuId, set.menuId) ? this.local.base : this.held.get(set.menuId)?.revision;
    if (base === undefined) return false;
    this.local = { menuId: set.menuId, document: next, base };
    this.note = undefined;
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => void this.save(), SAVE_AFTER_MS);
    return true;
  }

  /** Save now what waits for its pause. */
  private flush(): void {
    if (this.saveTimer === undefined) return;
    clearTimeout(this.saveTimer);
    this.saveTimer = undefined;
    void this.save();
  }

  private async save(again = true): Promise<void> {
    this.saveTimer = undefined;
    const store = this.store;
    const out = this.local;
    if (store === undefined || out === undefined || this.saving) return;
    this.saving = true;
    try {
      const reply = await store.saveItem("menus", out.menuId, out.base, scrubWatchMenuOrphanTriggers(out.document));
      const next = new Map(this.held);
      next.set(out.menuId, { revision: reply.revision, document: out.document });
      this.held = next;
      if (this.local === out) this.local = undefined;
      else if (this.local !== undefined && sameId(this.local.menuId, out.menuId)) this.local = { ...this.local, base: reply.revision };
    } catch (err) {
      if (again && libraryErrorCode(err) === "conflict" && this.hass !== undefined) {
        try {
          const fresh = await fetchLibraryItem(this.hass, "menus", out.menuId);
          const mine = this.local ?? out;
          this.local = { menuId: out.menuId, document: withEntityMenuOf(fresh.document, mine.document, this.entityId), base: fresh.revision };
          const next = new Map(this.held);
          next.set(out.menuId, { revision: fresh.revision, document: fresh.document });
          this.held = next;
          this.saving = false;
          await this.save(false);
          return;
        } catch (readErr) {
          this.note = libraryErrorText(readErr);
        }
      } else {
        this.note = libraryErrorText(err);
      }
      if (this.local === out) this.local = undefined;
    } finally {
      this.saving = false;
    }
    if (this.local !== undefined && this.saveTimer === undefined) this.saveTimer = setTimeout(() => void this.save(), SAVE_AFTER_MS);
  }

  /** The devices of a set that use no library menu get one, made of the
   * app's own menu with this change in it, the first time something changes
   * there. */
  private async makeMenu(set: TileQuickMenuSet, document: MenusDocument): Promise<void> {
    const store = this.store;
    const [first, ...rest] = set.owners;
    if (store === undefined || first === undefined || this.saving) return;
    this.saving = true;
    try {
      const made = await store.createMenu("entity", "Entity quick menu", newMenuSections("entity", document), first);
      if (!made.ok) {
        this.note = made.text;
        return;
      }
      for (const owner of rest) {
        const picked = await store.pickMenu(owner, "entity", made.reply.id);
        if (!picked.ok) this.note = picked.text;
      }
      this.picked = made.reply.id;
    } finally {
      this.saving = false;
    }
  }

  // ── drawing ────────────────────────────────────────────────────────────

  private viewHost(set: TileQuickMenuSet, document: MenusDocument): MenusViewHost | undefined {
    const hass = this.hass;
    const icons = this.icons;
    if (hass === undefined || icons === undefined) return undefined;
    const self = this;
    return {
      hass,
      icons,
      symbols: this.symbols,
      document,
      targets: this.targets,
      catalogKnown: this.catalogKnown,
      ...(this.httpLibrary === undefined ? {} : { httpLibrary: this.httpLibrary }),
      statusPagesKnown: this.statusPagesKnown,
      get busy() { return set.menuId === undefined && self.saving; },
      uiState: this.uiState,
      screen: { width: 205, height: 251 },
      scale: 1,
      switcherPages: [],
      edit: (change) => this.edit(set, change),
      endCoalesce: () => undefined,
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
    const chips = sets.length < 2 ? nothing : html`<div class="qm-sets" role="radiogroup" aria-label="Menu to edit">
        ${sets.map((s) => {
          const on = s === set;
          const who = s.owners.length === 1 ? ownerNames(s.owners, this.devices)[0] ?? "1 device" : `${s.owners.length} devices`;
          return html`<button type="button" class="qm-set ${on ? "on" : ""}" role="radio" aria-checked=${on ? "true" : "false"}
            @click=${() => { this.flush(); this.picked = s.menuId ?? ""; this.selected = undefined; }}>
            <b>${s.name}</b><small>${who}</small></button>`;
        })}
      </div>
      <p class="qm-line">Your devices use ${sets.length} menus. Pick one to edit.</p>`;
    if (document === undefined) return html`${chips}<p class="qm-line">Reading the menu…</p>`;
    const own = watchMenuOverrideIds(document).includes(entityId);
    const ref: MenuListRef = { list: "entity", entityId };
    const slots = own ? watchMenuSlots(document, ref) : watchMenuEffectiveSlots(document, tileQuickMenuDomain(entityId));
    const mode = segField("Which menu", own ? "own" : "type", [["type", typeName], ["own", "Its own menu"]] as ["type" | "own", string][], (v) => {
      if (v === "own") this.edit(set, (d) => addWatchMenuOverride(d, entityId));
      else this.edit(set, (d) => removeWatchMenuOverride(d, entityId));
      this.selected = undefined;
    });
    const host = this.viewHost(set, document);
    const slot = own && this.selected !== undefined ? slots.find((s) => sameId(watchMenuSlotId(s), this.selected)) : undefined;
    const names = ownerNames(set.owners, this.devices);
    const entityName = this.entityName();
    const other = own ? undefined : sets.find((s) => s !== set && s.menuId !== undefined && this.held.get(s.menuId) !== undefined
      && watchMenuOverrideIds(this.held.get(s.menuId)!.document).includes(entityId));
    return html`${chips}
      <div class="qm-mode">${mode}</div>
      <div class="qm-grid ${own ? "own" : "type"}">
        ${this.renderRing(set, document, slots, own)}
        ${this.renderList(set, document, slots, own)}
      </div>
      ${own ? html`
        ${slot !== undefined && host !== undefined
          ? html`<div class="qm-slot">${renderMenuSlotInspector(host, ref, slot)}</div>`
          : html`<p class="qm-line">Click a slot to change what it does. Click a + to add one.</p>`}
        <p class="qm-line">Shows on every tile of ${entityName}${names.length === 0 ? "" : html`, on ${andList(names)}`}.</p>
        <div class="qm-acts">
          <button type="button" class="pe-btn" @click=${() => { this.edit(set, (d) => removeWatchMenuOverride(d, entityId)); this.selected = undefined; }}>
            ${uiIcon("undo")}<span>Back to the ${typeName.toLowerCase()}</span></button>
        </div>`
      : html`
        <p class="qm-line">${tileQuickMenuDomain(entityId) === "all" ? `This tile uses the All menu` : `Every ${typeName.replace(/ menu$/, "").toLowerCase()} uses the ${typeName.toLowerCase()}`}. It is part of ${set.name}${names.length === 0 ? "" : html`, on ${andList(names)}`}.</p>
        <div class="qm-acts">
          <button type="button" class="pe-btn pe-go" @click=${() => this.edit(set, (d) => addWatchMenuOverride(d, entityId))}>
            ${uiIcon("plus")}<span>Give it its own menu</span></button>
          ${other?.menuId === undefined ? nothing : html`<button type="button" class="pe-btn"
            @click=${() => this.edit(set, (d) => withEntityMenuOf(d, this.held.get(other.menuId!)!.document, entityId))}>
            ${uiIcon("duplicate")}<span>Copy from ${other.name}</span></button>`}
          ${set.menuId === undefined ? nothing : html`<button type="button" class="pe-btn"
            @click=${() => { this.flush(); navigatePanel(undefined, libraryItemPath("menus", set.menuId!)); }}>
            ${uiIcon("radial")}<span>Edit the ${typeName.toLowerCase()}</span></button>`}
        </div>`}
      ${this.note === undefined ? nothing : html`<p class="qm-line warn" role="alert">${this.note}</p>`}`;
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
    if (added !== undefined) this.selected = added;
  }

  private renderRing(set: TileQuickMenuSet, document: MenusDocument, slots: readonly JsonObject[], own: boolean): TemplateResult {
    const icons = this.icons;
    const mid = RING / 2;
    return html`<div class="qm-ring" style=${`--ring:${RING}px`} aria-label="The quick menu around the tile">
      <svg class="qm-track" viewBox=${`0 0 ${RING} ${RING}`} aria-hidden="true"><circle cx=${mid} cy=${mid} r=${RING_R}></circle></svg>
      <div class="qm-tile" title=${this.entityName()}><span>${this.entityName()}</span></div>
      ${watchMenuPositions().map((position) => {
        const angle = ((ANGLES[position] ?? 0) * Math.PI) / 180;
        const x = mid + RING_R * Math.cos(angle);
        const y = mid + RING_R * Math.sin(angle);
        const slot = slots.find((s) => s.position === position);
        const place = watchMenuPositionLabel(position);
        if (slot === undefined) {
          return own ? html`<button type="button" class="qm-dot free" style=${`left:${x}px;top:${y}px`}
              title=${`Add a slot at ${place.toLowerCase()}`} aria-label=${`Add a slot at ${place.toLowerCase()}`}
              @click=${() => this.pick(set, own, position, undefined)}>${uiIcon("plus")}</button>`
            : html`<span class="qm-dot empty" style=${`left:${x}px;top:${y}px`} aria-hidden="true"></span>`;
        }
        const look = menuSlotLook(slot);
        const on = own && sameId(watchMenuSlotId(slot), this.selected);
        const name = this.slotName(document, slot);
        const glyph = icons === undefined ? nothing : menuGlyph({ icons }, look.icon, 18, look.color);
        return own ? html`<button type="button" class="qm-dot ${on ? "on" : ""} ${slot.isVisible === false ? "off" : ""}" style=${`left:${x}px;top:${y}px;--c:${look.color}`}
            title=${`${name}, ${place.toLowerCase()}`} aria-label=${`${name}, ${place.toLowerCase()}`} aria-pressed=${on ? "true" : "false"}
            @click=${() => this.pick(set, own, position, slot)}>${glyph}</button>`
          : html`<span class="qm-dot ro" style=${`left:${x}px;top:${y}px;--c:${look.color}`} title=${`${name}, ${place.toLowerCase()}`}>${glyph}</span>`;
      })}
    </div>`;
  }

  private renderList(set: TileQuickMenuSet, document: MenusDocument, slots: readonly JsonObject[], own: boolean): TemplateResult {
    const rows = watchMenuPositions().flatMap((position) => {
      const slot = slots.find((s) => s.position === position);
      if (slot === undefined && !own) return [];
      return [{ position, slot }];
    });
    return html`<ul class="qm-list">
      ${rows.map(({ position, slot }) => {
        const place = watchMenuPositionLabel(position);
        const placeWords = place.charAt(0) + place.slice(1).toLowerCase();
        if (slot === undefined) {
          return html`<li><button type="button" class="qm-row add" @click=${() => this.pick(set, own, position, undefined)}>
            <i class="qm-plus">${uiIcon("plus")}</i><b>Add a slot</b><small>${placeWords}</small></button></li>`;
        }
        const look = menuSlotLook(slot);
        const on = own && sameId(watchMenuSlotId(slot), this.selected);
        const body = html`<i class="qm-c" style=${`--c:${look.color}`}></i><b>${this.slotName(document, slot)}</b><small>${placeWords}${slot.isVisible === false ? ", hidden" : ""}</small>`;
        return html`<li>${own
          ? html`<button type="button" class="qm-row ${on ? "on" : ""}" aria-pressed=${on ? "true" : "false"} @click=${() => this.pick(set, own, position, slot)}>${body}</button>`
          : html`<div class="qm-row ro">${body}</div>`}</li>`;
      })}
      ${!own && rows.length === 0 ? html`<li class="qm-line">This menu is empty.</li>` : nothing}
    </ul>`;
  }

  static override styles = [formStyles, inspectorStyles, menuViewStyles, menuInspectorLookStyles, css`
    :host { display: block; container-type: inline-size; color: var(--wa-ink); }
    .qm-line { margin: 8px 0 0; font-size: 12.5px; line-height: 1.45; color: var(--wa-muted); }
    .qm-line.warn { color: var(--wa-amber); }
    .qm-mode .field { padding: 0; }
    .qm-sets { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 2px; }
    .qm-set {
      display: flex; flex-direction: column; align-items: flex-start; gap: 1px; padding: 6px 10px;
      border: 1px solid var(--wa-line); border-radius: 10px; background: transparent; color: var(--wa-ink);
      font: inherit; text-align: left; cursor: pointer;
    }
    .qm-set b { font-size: 12.5px; font-weight: 600; }
    .qm-set small { font-size: 11.5px; color: var(--wa-muted); }
    .qm-set.on { background: var(--wa-sel-bg); border-color: var(--wa-sel-ring); }
    .qm-set:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .qm-sets + .qm-line { margin: 2px 0 10px; }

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

    .qm-slot { margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--wa-line); }
    .qm-acts { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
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
