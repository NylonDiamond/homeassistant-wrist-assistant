// A tile's name to type in, the row of its actions (Duplicate, Copy look, Paste
// look, Remove), and which part of the tile each setting stands for.
//
// The stage and the settings talk to each other. Each settings section stands
// for a part of the tile (`TILE_HEAD_PART_OF`): hovering it lights that part of
// the selected tile on the stage, and a press on a part of the selected tile
// goes to its section. The page editor draws the part boxes and wires the
// pointer; this module holds the words and the table.
//
// `<wa-page-editor>` puts `tileHeadStyles` in its sheet after
// `tileSettingsStyles`.

import { css, html, nothing, type TemplateResult } from "lit";
import { type TileSettingsHost, hostDevice, watchLinkDocument } from "./editor-host.js";
import { requiredTileKeyDefault } from "./merge.js";
import { tileEntityId, tileKind, tileKindLabel, watchPagesOf } from "./model.js";
import { watchStylingReset } from "./tile-styling.js";
import { editTile, setWatchTileLabel, watchTileTextSettings } from "./tile-settings-model.js";
import { watchLabelNote, watchTileFallbackName, watchTileSettingsSections } from "./tile-settings-options.js";
import {
  type TileInspectorPart,
  commit,
  tileHeadHasEntity,
  tileWordsHost,
  typed,
  typingField,
} from "./tile-settings.js";
import { arrangeStageParts } from "./arrange-model.js";
import { type WatchPagePreviewInput, watchTileOneLookModel } from "./preview.js";
import type { WatchPageTile } from "./model.js";
import { isLiveEntityId, isLiveTile, liveFace, readLive } from "./live-tiles.js";
import type { OneLookRect } from "./one-look/layout.js";
import { oneLookZoomedRect } from "./one-look/metrics.js";

// ── the parts of the large tile ──────────────────────────────────────────

/** A part of the head's large tile a settings section stands for: its
 * icon, its name, its state, its state bar, or the whole tile (its fill,
 * background, border, what a tap does, when it shows). */
export type TileHeadPart = "icon" | "name" | "state" | "bar" | "tile";

/** The parts drawn as boxes over the large tile, in drawing order: the bar
 * first, so the state over it takes a press where they overlap. */
export const TILE_HEAD_BOX_PARTS: readonly Exclude<TileHeadPart, "tile">[] = ["bar", "icon", "name", "state"];

/**
 * The part of the large tile each section of the inspector stands for.
 * The icon, its glow and its tap animation light the icon; Name the name;
 * State the state (its State bar card lights the bar, `tileHeadPartAt`);
 * the rest the whole tile.
 */
export const TILE_HEAD_PART_OF: Readonly<Record<TileInspectorPart, TileHeadPart>> = {
  ask: "tile",
  removed: "tile",
  dress: "tile",
  header: "tile",
  color: "tile",
  iconColor: "icon",
  icon: "icon",
  iconLook: "icon",
  glow: "icon",
  whenOff: "tile",
  tapAnimation: "icon",
  text: "name",
  state: "state",
  visibility: "tile",
  arrange: "tile",
  size: "tile",
  background: "tile",
  border: "tile",
  control: "tile",
  phoneExtras: "tile",
  phoneTile: "tile",
  special: "tile",
  phone: "tile",
  entity: "tile",
  target: "tile",
  opens: "tile",
  request: "tile",
  live: "tile",
  action: "tile",
  tap: "tile",
};

/** The title of the State section's card that holds the state bar's rows,
 * as the styling table names its `bar` card (`tile-styling.json`). */
export const STATE_BAR_CARD_TITLE = "State bar";

/** A State card's title: its first sub heading's words. */
function cardTitle(card: Element): string | undefined {
  return card.querySelector(".ts-sub-h")?.textContent?.trim();
}

/** The State section's card of the bar's rows, inside `section`, or null. */
export function tileHeadBarCard(section: Element): HTMLElement | null {
  return [...section.querySelectorAll<HTMLElement>(".ts-group")].find((g) => cardTitle(g) === STATE_BAR_CARD_TITLE) ?? null;
}

/** Where a press on a part of the large tile goes: the first of these
 * sections the tile has, and inside it the element `within` picks, if any
 * (the State section's bar card). */
export const TILE_HEAD_GOES_TO: Readonly<Record<TileHeadPart, { sections: readonly TileInspectorPart[]; within?: (section: HTMLElement) => HTMLElement | null }>> = {
  icon: { sections: ["icon", "header"] },
  name: { sections: ["text", "header"] },
  state: { sections: ["state"] },
  bar: { sections: ["state"], within: tileHeadBarCard },
  tile: { sections: ["color", "header", "visibility"] },
};

/**
 * The part of the large tile a pointer over `target` in the inspector's
 * groups stands for: an element's own `data-tile-part`, else its section's
 * (`TILE_HEAD_PART_OF`), the bar inside the State section's bar card, else
 * the whole tile inside the kind's card. Undefined outside the groups, and
 * over a group's own title.
 */
export function tileHeadPartAt(target: Element | null): TileHeadPart | undefined {
  if (target === null || target.closest(".ts-insp") === null) return undefined;
  const own = target.closest<HTMLElement>("[data-tile-part]");
  if (own !== null) return own.dataset["tilePart"] as TileHeadPart;
  const section = target.closest<HTMLElement>(".ts-sec[data-part]");
  if (section !== null) {
    const part = TILE_HEAD_PART_OF[section.dataset["part"] as TileInspectorPart] ?? "tile";
    if (part !== "state") return part;
    const card = target.closest(".ts-group");
    return card !== null && cardTitle(card) === STATE_BAR_CARD_TITLE ? "bar" : "state";
  }
  return target.closest(".ts-kind") === null ? undefined : "tile";
}

/** The boxes of the large tile's parts, in the face's points, and how far
 * the face sits in from the cell's edge. */
export interface TileHeadPartRects {
  inset: number;
  parts: Partial<Record<Exclude<TileHeadPart, "tile">, OneLookRect>>;
}

/**
 * Where the large tile draws its icon, name, state and state bar, as One
 * Look lays it out (`arrangeStageParts` for the first three, as arranged,
 * and the layout's bar). Undefined for a tile One Look does not lay out
 * that way (a picture filling the tile, a chart, an older look): the whole
 * tile then lights for every section.
 */
export function tileHeadPartRects(tile: WatchPageTile, cell: { width: number; height: number }, input: WatchPagePreviewInput, unit: number): TileHeadPartRects | undefined {
  const stage = arrangeStageParts(tile, cell, input, unit);
  if (stage === undefined) return undefined;
  const parts: TileHeadPartRects["parts"] = { ...stage.parts };
  const model = watchTileOneLookModel(tile, cell, input, unit);
  const bar = model?.layout.barRect;
  if (model !== undefined && bar !== undefined && bar.width > 0 && bar.height > 0) parts.bar = oneLookZoomedRect(bar, model.zoom);
  return { inset: stage.inset, parts };
}

// ── Copy look and Paste look ─────────────────────────────────────────────

/** Where the copied look is kept: across tiles and pages, until the editor
 * closes. */
export const LOOK_COPY_KEY = "tile-settings:look-copy";

/** The look keys besides the styling tasks' own: the color, the glow and the
 * dimming, the text's look, and the layout. Never the tile's icon or photo,
 * its name, its state icons or what it does: those belong to the tile itself. */
const LOOK_KEYS: readonly string[] = [
  "color", "followsLight", "glyphColorHex", "iconSizeOverride", "iconShadow", "iconGlow", "dimWhenOff", "activeIconAnimationEnabled", "iconTapAnimation",
  "labelFontSizeOverride", "labelFontWeight", "labelFontDesign", "labelShadow", "labelColorHex", "arrange",
];

/** Every key a look holds. */
export function watchTileLookKeys(): string[] {
  const tasks = (["state", "border", "background"] as const).flatMap((task) => Object.keys(watchStylingReset(task)));
  return [...new Set([...LOOK_KEYS, ...tasks])];
}

/** The look of a tile: each of its look keys it holds. */
export function watchTileLookOf(tile: WatchPageTile): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of watchTileLookKeys()) if (Object.hasOwn(tile, key)) out[key] = structuredClone(tile[key]);
  return out;
}

/** A tile wearing `look`: each look key set as the look has it, and one the
 * look does not hold put back. A key the phone and the watch require keeps its
 * default, since a tile without it makes both refuse the whole page. */
export function watchTileWithLook(tile: WatchPageTile, look: Readonly<Record<string, unknown>>): WatchPageTile {
  const next: WatchPageTile = { ...tile };
  for (const key of watchTileLookKeys()) {
    const required = requiredTileKeyDefault(key);
    if (Object.hasOwn(look, key)) next[key] = structuredClone(look[key]);
    else if (required !== undefined) next[key] = structuredClone(required);
    else delete next[key];
  }
  return next;
}

/** Copy look and Paste look, as two of the head's actions. */
function renderLookActions(host: TileSettingsHost): TemplateResult {
  const copied = host.uiState.get(LOOK_COPY_KEY) as Record<string, unknown> | undefined;
  const { pageId, tileId } = host;
  return html`<button type="button" class="ghost pe-strip-copy" title="Copy this tile's color, glow, text, state, border, background and layout"
      @click=${() => { host.uiState.set(LOOK_COPY_KEY, watchTileLookOf(host.tile)); host.requestUpdate(); }}>Copy look</button>
    <button type="button" class="ghost pe-strip-paste" ?hidden=${copied === undefined} ?disabled=${copied === undefined || host.busy} title=${copied === undefined ? "Copy a tile's look first" : "Give this tile the copied look. Its icon, name and what it does stay."}
      @click=${() => { if (copied !== undefined) { host.endCoalesce(); commit(host, "pasteLook", (d) => editTile(d, pageId, tileId, (tile) => watchTileWithLook(tile, copied))); } }}>Paste look</button>`;
}

/** Puts a tile's whole look back, or that of every tile the level names. */
export function resetLookButton(busy: boolean, reset: () => void, cls: string): TemplateResult {
  return html`<button type="button" class=${cls} ?disabled=${busy} @click=${reset}
    title="Put the icon, color, text, state, border, background and layout back. The name, size, tap and when it shows stay. Undo brings them back.">Reset look</button>`;
}

// ── the head ─────────────────────────────────────────────────────────────

/** What the page editor hands the foot: the actions only it does. */
export interface TileFootParts {
  /** The actions before Copy look (Duplicate). */
  actions: TemplateResult | typeof nothing;
  /** Puts the whole look back; undefined when nothing of it is set. */
  resetLook?: (() => void) | undefined;
  /** The last action (Remove). */
  remove: TemplateResult | typeof nothing;
}

/** Whether a tile has a name of its own to type. */
function tileNamed(host: TileSettingsHost): boolean {
  return host.domainStyle !== true && (watchTileSettingsSections(host.tile, host.hass.states).includes("text")
    || (isLiveTile(host.tile) && tileHeadHasEntity(host.tile)));
}

/** The tile's name to type in; empty, it shows the name the device falls back
 * to and stores no label. */
function nameField(host: TileSettingsHost): TemplateResult {
  const tile = host.tile;
  const fallback = watchTileFallbackName(tile, host.hass.states, watchPagesOf(watchLinkDocument(host)), host.catalog);
  const label = typed(host, "label") ?? watchTileTextSettings(tile).label ?? "";
  const set = (v: string) =>
    commit(host, "label", (d) => setWatchTileLabel(d, host.pageId, host.tileId, v, { emptyRemoves: true }), { typing: true });
  return typingField(host, "label", html`<input type="text" aria-label="Name" .value=${label}
      placeholder=${fallback} title=${watchLabelNote(tile, hostDevice(host))} ?disabled=${host.busy} @input=${(e: Event) => set((e.target as HTMLInputElement).value)} />`);
}

/** The tile's name to type in, over its settings; undefined for a tile with
 * none. */
export function renderTileName(watchHost: TileSettingsHost): TemplateResult | undefined {
  const host = tileWordsHost(watchHost);
  return tileNamed(host) ? html`<div class="ts-root pe-tile-namef">${nameField(host)}</div>` : undefined;
}

/**
 * The last row of the top card, under its settings: the tile's actions
 * (Duplicate, Copy look, Paste look, Reset look, Remove). They act on the whole tile, so
 * they stand apart from the rows that set one thing.
 */
export function renderTileFoot(watchHost: TileSettingsHost, parts: TileFootParts): TemplateResult {
  const host = tileWordsHost(watchHost);
  return html`<div class="ts-head-side ts-head-foot" role="group" aria-label="The whole tile">
    <div class="ts-head-acts" role="group" aria-label="Tile actions">
      ${parts.actions}
      ${renderLookActions(host)}
      ${parts.resetLook === undefined ? nothing : resetLookButton(host.busy, parts.resetLook, "ghost")}
      ${parts.remove}
    </div>
  </div>`;
}

/* The head's rules: one row in the top card. */
export const tileHeadStyles = css`
  /* With the tile drawn at the left: the tile, then its name over where it
     shows, the name's label left out since the field says it. */
  .ts-head-side { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 6px 12px; margin-left: auto; }
  /* The foot: the card's last row, over a hair line. */
  .ts-head-side.ts-head-foot {
    justify-content: space-between; margin: 2px 0 0; padding-top: 12px; border-top: 1px solid var(--wa-line); min-width: 0;
  }
  .ts-head-foot > .ts-head-acts { margin-left: auto; }
  .ts-head-acts { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
  .ts-head-acts > button, .ts-head-acts > .pe-go-menu > button { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; min-height: 28px; padding: 0 10px; font-size: 12.5px; border: 1px solid var(--wa-line-strong); border-radius: 999px; }
  .ts-head-acts > button svg.ui-icon { width: 15px; height: 15px; }
  .ts-head-acts > button:disabled { opacity: .45; }
`;
