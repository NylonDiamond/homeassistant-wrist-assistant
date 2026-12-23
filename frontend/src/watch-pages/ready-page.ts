// A Room or Music page with every tile already in its place. Home Assistant
// lays it out (`custom_components/wrist_assistant/ready_page.py`,
// `ready_page/build`), so the panel's New page and the iPhone's make the same
// one. Each tile then takes what this panel's own Add tile writes for its
// entity (`dressReadyPage`), so a kind with keys of its own has them.
// Contract: app repo docs/ready_made_pages_2026-12.md.

import type { HassLike } from "../ha-api.js";
import type { DeviceKind } from "../library/client.js";
import { type WatchPage, type WatchPageTile, tileEntityId } from "./model.js";
import { type WatchHassView, newWatchEntityTile, watchAddableDomain, watchEntityAddFromHass } from "./tile-new.js";

const WS = "wrist_assistant/ready_page";

/** A speaker a Music page can hold; `on` for one that plays or is paused. */
export interface ReadySpeaker {
  entity_id: string;
  name: string;
  on: boolean;
}

/** What `ready_page/choices` answers. */
export interface ReadyChoices {
  rooms: { id: string; name: string; count: number }[];
  speakers: ReadySpeaker[];
}

/** What `ready_page/build` is asked. */
export interface ReadyPageAsk {
  kind: "room" | "music";
  page_id: string;
  name: string;
  area_id?: string;
  entity_ids: string[];
  /** The kind of device it is laid out for: a watch's screen has fewer rows. */
  device_kind: DeviceKind;
}

export async function fetchReadyChoices(hass: Pick<HassLike, "connection">): Promise<ReadyChoices> {
  return hass.connection.sendMessagePromise<ReadyChoices>({ type: `${WS}/choices` });
}

export async function fetchReadyPage(hass: Pick<HassLike, "connection">, ask: ReadyPageAsk): Promise<WatchPage> {
  return (await hass.connection.sendMessagePromise<{ page: WatchPage }>({ type: `${WS}/build`, ...ask })).page;
}

/** The keys that are the layout's: the tile's place, its short name and what
 * it is under the finger. */
const LAYOUT_KEYS = ["id", "gridCol", "gridRow", "colSpan", "rowSpan", "customLabel", "tileControl"] as const;

/** The page with each entity's tile as Add tile makes it, at the place, with
 * the name and the control the layout gave it. The Music and template tiles
 * stay as they came. */
export function dressReadyPage(page: WatchPage, view: WatchHassView): WatchPage {
  const items = (Array.isArray(page.items) ? page.items as WatchPageTile[] : []).map((tile) => {
    const entityId = tileEntityId(tile);
    if (!Object.hasOwn(view.states, entityId) || watchAddableDomain(entityId) === undefined) return tile;
    const made = { ...newWatchEntityTile(watchEntityAddFromHass(view, entityId), page) } as Record<string, unknown>;
    for (const key of LAYOUT_KEYS) {
      if (Object.hasOwn(tile, key)) made[key] = (tile as Record<string, unknown>)[key];
    }
    return Object.fromEntries(Object.entries(made).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) as WatchPageTile;
  });
  return { ...page, items };
}
