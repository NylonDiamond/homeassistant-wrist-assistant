// A Room or Music page with every tile already in its place. Home Assistant
// lays it out (`custom_components/wrist_assistant/ready_page.py`,
// `ready_page/build`), so the panel's New page and the iPhone's make the same
// one. Each tile then takes what this panel's own Add tile writes for its
// entity (`dressReadyPage`), so a kind with keys of its own has them.
// Contract: app repo docs/ready_made_pages_2026-12.md. The forty-two pages of
// live tiles come the same way (`live_pages.py`, capability `live_pages`).

import type { HassLike } from "../ha-api.js";
import type { DeviceKind } from "../library/client.js";
import { isLiveTile } from "./live-tiles.js";
import { type WatchPage, type WatchPageTile, tileEntityId } from "./model.js";
import { type WatchHassView, newWatchEntityTile, watchAddableDomain, watchEntityAddFromHass } from "./tile-new.js";

const WS = "wrist_assistant/ready_page";

/** A speaker a Music page can hold; `on` for one that plays or is paused. */
export interface ReadySpeaker {
  entity_id: string;
  name: string;
  on: boolean;
}

/** One of the pages of live tiles, and whether this home can fill it. */
export interface ReadyLivePage {
  kind: string;
  name: string;
  /** The page's SF Symbol. */
  icon: string;
  line: string;
  ready: boolean;
  /** Why the home cannot fill it, in a few words. */
  why?: string;
  /** What to ask first when the home has more than one, the best guess
   * first; the answer goes in `send` (for `entity_ids` a list of one). */
  ask?: {
    what: "room" | "tv" | "car" | "style" | (string & {});
    words: string;
    send: "area_id" | "entity_ids";
    options: { id: string; name: string }[];
  };
}

/** What `ready_page/choices` answers. */
export interface ReadyChoices {
  rooms: { id: string; name: string; count: number }[];
  speakers: ReadySpeaker[];
  /** From an integration with the capability `live_pages`. */
  pages?: ReadyLivePage[];
}

/** What `ready_page/build` is asked. */
export interface ReadyPageAsk {
  /** Or the `kind` of one of `ReadyChoices.pages`. */
  kind: "room" | "music" | (string & {});
  page_id: string;
  name: string;
  area_id?: string;
  /** Left out for a page of live tiles that asked nothing, or a room. For the
   * page in one style the list is that style. */
  entity_ids?: string[];
  /** The kind of device it is laid out for: a watch's screen has fewer rows. */
  device_kind: DeviceKind;
  /** Every device the page is for draws live tiles (`live-tiles.ts`): a room
   * is made of them, and the pages of live tiles can be asked for. */
  live?: boolean;
}

/** `pad` asks for a page only an iPad gets, which has a few pages no other
 * device has. Nothing is said otherwise: an older Home Assistant knows no
 * `device_kind` here. */
export async function fetchReadyChoices(hass: Pick<HassLike, "connection">, pad = false): Promise<ReadyChoices> {
  return hass.connection.sendMessagePromise<ReadyChoices>({ type: `${WS}/choices`, ...(pad ? { device_kind: "ipad" satisfies DeviceKind } : {}) });
}

export async function fetchReadyPage(hass: Pick<HassLike, "connection">, ask: ReadyPageAsk): Promise<WatchPage> {
  return (await hass.connection.sendMessagePromise<{ page: WatchPage }>({ type: `${WS}/build`, ...ask })).page;
}

/** The keys that are the layout's: the tile's place, its short name and icon, what it
/** The keys that are the layout's: the tile's place, its short name and icon, what it
 * is under the finger, a live tile's face, things and options, its style, how a
 * camera plays, when it shows, and that it asks before it runs. */
const LAYOUT_KEYS = ["id", "gridCol", "gridRow", "colSpan", "rowSpan", "customLabel", "icon", "tileControl", "live", "dress", "cameraTileLive", "cameraTileStream", "showWhen", "showWhenTemplate", "requiresConfirmation"] as const;

/** The page with each entity's tile as Add tile makes it, at the place, with
 * the name and the control the layout gave it. The Music and template tiles
 * stay as they came. */
export function dressReadyPage(page: WatchPage, view: WatchHassView): WatchPage {
  const items = (Array.isArray(page.items) ? page.items as WatchPageTile[] : []).map((tile) => {
    const entityId = tileEntityId(tile);
    if (!Object.hasOwn(view.states, entityId) || watchAddableDomain(entityId) === undefined) return tile;
    const made = { ...newWatchEntityTile(watchEntityAddFromHass(view, entityId), page) } as Record<string, unknown>;
    // A plain tile the layout gave another icon keeps the color that came with it.
    if (!isLiveTile(tile) && tile.icon !== undefined && tile.icon !== made.icon && tile.color !== undefined) made.color = tile.color;
    for (const key of LAYOUT_KEYS) {
      if (Object.hasOwn(tile, key)) made[key] = (tile as Record<string, unknown>)[key];
    }
    // A live tile left without a name says what it shows: "Clear".
    if (isLiveTile(tile) && !Object.hasOwn(tile, "customLabel")) delete made.customLabel;
    return Object.fromEntries(Object.entries(made).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) as WatchPageTile;
  });
  return { ...page, items };
}
