// The tile a device will make, small: its symbol on its color. Add a tile's
// rows, New page's rooms and speakers, and a tile whose device is gone all
// show a device this way, so it looks the same wherever it is picked.

import { type TemplateResult, css, html, svg } from "lit";
import type { HassLike } from "../ha-api.js";
import type { IconProvider } from "../renderer.js";
import { type WatchPage, parseTileColor, tileInkColor } from "./model.js";
import { watchEntityAddFromHass, watchEntityDefaults } from "./tile-new.js";

/** The chip's symbol, in px. */
const GLYPH = 17;

/** A symbol on a color, or a dot when there is no symbol to draw. */
export function symbolChip(icons: IconProvider | undefined, icon: string | undefined, color: string | undefined): TemplateResult {
  const glyph = icon === undefined ? undefined : icons?.render(icon, GLYPH, "#ffffff");
  return html`<span class="at-chip" style=${`--k:${tileInkColor(parseTileColor(color), "#8E8E93")}`}>
    <svg width=${GLYPH} height=${GLYPH} viewBox=${`0 0 ${GLYPH} ${GLYPH}`} aria-hidden="true">${glyph
      ?? svg`<circle cx=${GLYPH / 2} cy=${GLYPH / 2} r=${GLYPH / 5} fill="#ffffff" />`}</svg>
  </span>`;
}

/** The chip of the tile an entity makes on `page`, or on a page of its own. */
export function entityChip(icons: IconProvider | undefined, states: HassLike["states"], entityId: string, page?: WatchPage): TemplateResult {
  const look = watchEntityDefaults(watchEntityAddFromHass({ states }, entityId), page);
  return symbolChip(icons, look.icon, look.color);
}

export const tileChipStyles = css`
  .at-chip {
    flex: none; width: 30px; height: 30px; border-radius: 8px; display: grid; place-items: center;
    background: color-mix(in srgb, var(--k, #8E8E93) 62%, #17191d);
  }
  .at-chip > svg { width: 17px; height: 17px; display: block; }
`;
