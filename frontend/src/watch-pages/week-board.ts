// What only the week board's settings have: a color for each calendar. The face
// is one only an iPad page has (`pad-faces.json`).

import { type TemplateResult, html } from "lit";
import type { TileSettingsHost } from "./editor-host.js";
import { liveEntityOf, liveRoleEntities } from "./live-home.js";
import { type LiveFace, liveRole } from "./live-tiles.js";
import { WEEK_CALENDARS, weekColors } from "./live/week-days.js";
import { type WatchPageTile, type WatchPagesDocument, isJsonObject, tileEntityId } from "./model.js";
import { colorAccepted, watchEditablePalette } from "./special-model.js";
import { colorPicker } from "./tile-settings.js";
import { REMOVE, setKey } from "./tile-settings-model.js";

const weekColorsGiven = (tile: WatchPageTile): Record<string, unknown> => (isJsonObject(tile.calendarSourceColors) ? tile.calendarSourceColors : {});

/** The calendars on the board, its own first. */
export function weekCalendars(host: TileSettingsHost, face: LiveFace): string[] {
  const role = liveRole(face, "calendars");
  return [...new Set([tileEntityId(host.tile), ...(role === undefined ? [] : liveRoleEntities(host.hass, host.tile, face, role).ids)])].slice(0, WEEK_CALENDARS);
}

export function setWeekColor(document: WatchPagesDocument, pageId: string, tileId: string, id: string, hex: string | null): WatchPagesDocument {
  if (hex !== null && !colorAccepted(hex, false)) return document;
  return setKey(document, pageId, tileId, "calendarSourceColors", (tile) => {
    const { [id]: _was, ...rest } = weekColorsGiven(tile);
    const next = hex === null ? rest : { ...rest, [id]: hex };
    return Object.keys(next).length === 0 ? REMOVE : next;
  });
}

/** A color for each calendar; until one is picked it has one by itself. */
export function renderWeekColors(host: TileSettingsHost, face: LiveFace): TemplateResult {
  const ids = weekCalendars(host, face), colors = weekColors(ids, weekColorsGiven(host.tile));
  return html`<div class="lv-role" data-role="colors"><div class="lv-role-h"><span>Colors</span><small>On the calendar tile of an iPhone too</small></div>
    ${ids.map((id) => {
      const name = String(liveEntityOf(host.hass, id).attributes?.friendly_name ?? id);
      const given = weekColorsGiven(host.tile)[id];
      return colorPicker(host, `weekColor:${id}`, {
        label: name, color: () => { const now = weekColorsGiven(host.tile)[id]; return typeof now === "string" ? now : undefined; },
        swatches: watchEditablePalette(), swatchesLabel: `${name} colors`,
        defaultTitle: given === undefined ? `Its own color now, ${colors.get(id)}` : "The color it has by itself",
        write: (d, v) => setWeekColor(d, host.pageId, host.tileId, id, v),
      });
    })}</div>`;
}
