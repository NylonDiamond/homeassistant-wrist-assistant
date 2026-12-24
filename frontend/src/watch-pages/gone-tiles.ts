// Tiles whose device is gone: Home Assistant does not have the entity at all,
// deleted or renamed. Such a tile wears a tag on the stage, a line over the
// page counts them and picks them one after the other, and the tile's settings
// start with a card that has the two ways out: another device, or no tile.
//
// One that is there and unavailable is never gone. Nor is any while Home
// Assistant starts, or before its states came: half its devices would be
// missing then. One the registry knows but that has no state is only late.
// Plan: app repo docs/page_editor_plan_2026-12.md, section 10.

import { type TemplateResult, css, html } from "lit";
import type { HassLike } from "../ha-api.js";
import { uiIcon } from "../ui-icons.js";
import { isLiveEntityId, liveTileFace, readLive } from "./live-tiles.js";
import { type WatchPage, type WatchPageTile, tileEntityId, watchPageTiles } from "./model.js";
import { isWatchTileEntityChoice } from "./tile-entity.js";

export const GONE_WORDS = {
  tag: "Not in Home Assistant",
  hint: "The device may have been deleted or renamed there. Pick another one for this tile, or remove the tile.",
  pick: "Pick another",
  remove: "Remove",
} as const;

/** The line over a page with such tiles. */
export function goneLineText(count: number): string {
  return count === 1 ? "1 tile is not in Home Assistant" : `${count} tiles are not in Home Assistant`;
}

/** Whether Home Assistant has said which entities it has: it runs, and its
 * states came. */
function statesKnown(hass: HassLike): boolean {
  const { config, connected } = hass as { config?: { state?: string }; connected?: boolean };
  if (connected === false || (config?.state !== undefined && config.state !== "RUNNING")) return false;
  for (const _ in hass.states ?? {}) return true;
  return false;
}

/** Whether Home Assistant does not have the entity a tile shows. */
export function entityGone(hass: HassLike | undefined, entityId: string): boolean {
  if (hass === undefined || !isWatchTileEntityChoice(entityId) || !statesKnown(hass)) return false;
  const id = entityId.toLowerCase();
  return hass.states[id] === undefined && hass.entities?.[id] === undefined;
}

/** Whether an entity a live tile is with is not there: of any kind, a scene and
 * a person too. */
function withGone(hass: HassLike, entityId: string): boolean {
  const id = entityId.toLowerCase();
  return hass.states[id] === undefined && hass.entities?.[id] === undefined;
}

/** The entity of a tile that Home Assistant does not have, or undefined: the
 * tile's own, and of a live tile with no single entity the first one picked for
 * what it needs, once every one of them is gone. One of several that is gone is
 * said in the tile's settings. */
export function tileGone(hass: HassLike | undefined, tile: WatchPageTile): string | undefined {
  const entityId = tileEntityId(tile);
  if (entityGone(hass, entityId)) return entityId;
  if (hass === undefined || !isLiveEntityId(entityId) || !statesKnown(hass)) return undefined;
  const live = readLive(tile);
  for (const role of liveTileFace(tile)?.with ?? []) {
    const ids = role.needed ? live.with[role.role] ?? [] : [];
    if (ids.length > 0 && ids.every((id) => withGone(hass, id))) return ids[0];
  }
  return undefined;
}

/** The ids of a page's tiles whose device is gone, in the page's order. */
export function goneTileIds(hass: HassLike | undefined, page: WatchPage): string[] {
  return watchPageTiles(page).flatMap((t) => (typeof t.id === "string" && t.id !== "" && tileGone(hass, t) !== undefined ? [t.id] : []));
}

/** The line: a press picks the first, or the one after `at`, the tile picked. */
export function renderGoneLine(ids: readonly string[], at: string | undefined, pick: (id: string) => void): TemplateResult {
  const now = ids.findIndex((id) => id.toUpperCase() === at?.toUpperCase());
  const next = ids[(now + 1) % ids.length]!;
  return html`<button type="button" class="pe-gone-line" title=${ids.length === 1 ? "Go to the tile" : now < 0 ? "Go to the first one" : "Go to the next one"} @click=${() => pick(next)}>
    ${uiIcon("info")}<span>${goneLineText(ids.length)}</span></button>`;
}

/** The card a tile's settings start with. */
export function renderGoneCard(input: { entityId: string; off: boolean; pick: () => void; remove: () => void }): TemplateResult {
  return html`<section class="pe-gone-card" aria-label=${GONE_WORDS.tag}>
    <span class="pe-gone-ic" aria-hidden="true">${uiIcon("info")}</span>
    <div class="pe-gone-t"><b>${GONE_WORDS.tag}</b><code>${input.entityId}</code><p>${GONE_WORDS.hint}</p></div>
    <div class="pe-gone-acts">
      <button type="button" class="pe-gone-pick" ?disabled=${input.off} @click=${input.pick}>${GONE_WORDS.pick}</button>
      <button type="button" class="pe-gone-del" ?disabled=${input.off} @click=${input.remove}>${GONE_WORDS.remove}</button>
    </div>
  </section>`;
}

export const goneTilesStyles = css`
  .pe-gone-line {
    display: inline-flex; align-items: center; gap: 7px; min-height: 28px; max-width: 100%; padding: 0 12px; border: 1px solid var(--wa-amber-line); border-radius: 999px;
    background: var(--wa-amber-bg); color: var(--wa-ink); font: inherit; font-size: 12px; font-weight: 600; cursor: pointer;
  }
  .pe-gone-line:hover { border-color: var(--wa-amber); }
  .pe-gone-line:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .pe-gone-line svg { flex: none; width: 13px; height: 13px; color: var(--wa-amber); }
  /* The tag says it whole: a small tile breaks it over two or three lines. */
  .pe-hid-tag.pe-gone-tag { width: max-content; bottom: auto; top: 50%; transform: translate(-50%, -50%); white-space: normal; text-align: center; border-radius: 9px; padding: 2px 6px; line-height: 12px; }
  .pe-gone-card {
    display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 6px 12px; margin: 0 0 12px; padding: 12px 14px;
    border: 1px solid var(--wa-amber-line); border-radius: var(--wa-r-md, 12px); background: var(--wa-amber-bg); color: var(--wa-ink);
  }
  .pe-gone-ic { align-self: start; margin-top: 1px; color: var(--wa-amber); }
  .pe-gone-ic svg { display: block; width: 17px; height: 17px; }
  .pe-gone-t { min-width: 0; font-size: 13px; line-height: 1.4; }
  .pe-gone-t b { font-weight: 600; }
  .pe-gone-t code { margin-left: 8px; font-size: 11.5px; color: var(--wa-muted); overflow-wrap: anywhere; }
  .pe-gone-t p { margin: 2px 0 0; font-size: 12.5px; color: var(--wa-muted); }
  .pe-gone-acts { display: flex; gap: 8px; }
  .pe-gone-acts button { min-height: 34px; padding: 0 14px; border: 1px solid var(--wa-line-strong); border-radius: 999px; background: var(--wa-card); color: var(--wa-ink); font: inherit; font-size: 13px; font-weight: 600; white-space: nowrap; cursor: pointer; }
  .pe-gone-acts button:hover:not(:disabled) { background: var(--wa-hover); }
  .pe-gone-acts button:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .pe-gone-acts button.pe-gone-pick { border-color: transparent; background: var(--wa-primary-bg); color: var(--wa-primary-ink); }
  .pe-gone-acts button.pe-gone-pick:hover:not(:disabled) { background: var(--wa-primary-bg); filter: brightness(1.08); }
  .pe-gone-acts button.pe-gone-del { color: var(--wa-need); }
  /* The card says it: not once more under the Device row. */
  .pe-gone-card ~ * .ts-entity-pick .hint.warn { display: none; }
  @container insp (max-width: 620px) {
    .pe-gone-card { grid-template-columns: auto minmax(0, 1fr); }
    .pe-gone-acts { grid-column: 2; margin-top: 4px; }
  }
`;
