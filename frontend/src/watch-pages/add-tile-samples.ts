// The Add tile view's pictures, without any drawing: for every kind a card
// offers, a small page that holds the tile the card adds, made by the same
// builder an add uses (`addNewWatchTile`) and coloured for the page it will
// land on. The view draws that page's tiles with the stage's own tile face
// (`renderWatchTileFace`), so a card's picture is the tile a person gets.
//
// A kind that shows something from the home has made up things to show: a
// template tile has three lines of text, a Designer tile a small design, a
// link the name of a page. They are in the picture only; the tile an add
// makes carries none of them. A spacer and a header stand between two
// device tiles, since alone a spacer is nothing to look at. A device has no
// picture here: its row says what it is, and a click adds it.

import type { HassEntityState } from "../ha-api.js";
import type { HomeMapDocument } from "../home-map/model.js";
import {
  type WatchAddCardKey,
  WATCH_PHONE_ADD_BUTTONS,
  watchAppAdd,
  watchLiveCardFace,
  watchPhoneAdd,
} from "./add-tile-list.js";
import type { WatchTemplateRender } from "./app-model.js";
import { DESIGNER_KEY, DESIGNER_SIZE_PRESETS } from "./designer-budget.js";
import { watchHomeMapAddFloors } from "./home-map-tile.js";
import {
  type WatchPage,
  type WatchPageTile,
  type WatchPagesDocument,
  WATCH_SCREENS_KEY,
  isPictureWatchPage,
  isSmartWatchPage,
  isSystemWatchPage,
  watchPageId,
  watchPageTiles,
  WATCH_GRID_COLUMNS,
} from "./model.js";
import { DRESS_KEY } from "./live/dress/list.js";
import type { LiveDevice } from "./live-tiles.js";
import { type WatchTileAdd, addNewWatchTile, watchEntityAddFromHass } from "./tile-new.js";

/** What a tap on a link tile opens, drawn small beside the tile. */
export type WatchAddOpens = "page" | "peek" | "status";

/** One card's picture. */
export interface WatchAddSample {
  /** A page in the look of the page added to, with the picture's tiles
   * alone, placed as an add places them. */
  page: WatchPage;
  /** The tile the card adds, as it is on `page`. */
  tile: WatchPageTile;
  /** The add that made `tile`: its kind and entity id are the real add's. */
  add: WatchTileAdd;
  /** Drawn on the iPhone's screen whatever the editor shows: the kind is
   * one only the iPhone draws. */
  iphone: boolean;
  /** Made up states the picture's tiles read, by entity id. */
  states: Readonly<Record<string, HassEntityState>>;
  /** Made up renders of the picture's template texts, by tile id. */
  templates: ReadonlyMap<string, WatchTemplateRender>;
  /** Made up pages a link in the picture names. */
  pages: readonly WatchPage[];
  opens?: WatchAddOpens;
  /** The tile draws nothing of its own, so the picture outlines it. */
  outline?: boolean;
  /** The picture stands in a phone's frame: the kind fills a whole page. */
  frame?: "phone";
}

// ── made up things ───────────────────────────────────────────────────────

function state(entityId: string, value: string, attributes: Record<string, unknown>): HassEntityState {
  return { entity_id: entityId, state: value, attributes, last_changed: "", last_updated: "" };
}

const LAMP = "light.houselit_sample_lamp";
const PLUG = "switch.houselit_sample_plug";
const DESK = "light.houselit_sample_desk";
const SOLAR = "sensor.houselit_sample_solar";
const SPEAKER = "media_player.houselit_sample_speaker";

/** The made up entities: three device tiles to stand a spacer or a header
 * between, the sensor the Designer picture reads, and a speaker that
 * plays. No home has an entity of these names. */
export const WATCH_ADD_SAMPLE_STATES: Readonly<Record<string, HassEntityState>> = {
  [LAMP]: state(LAMP, "on", { friendly_name: "Lamp", brightness: 204, supported_color_modes: ["brightness"], color_mode: "brightness" }),
  [PLUG]: state(PLUG, "on", { friendly_name: "Fan" }),
  [DESK]: state(DESK, "off", { friendly_name: "Desk", supported_color_modes: ["brightness"], color_mode: "brightness" }),
  [SOLAR]: state(SOLAR, "72", { friendly_name: "Solar", unit_of_measurement: "%" }),
  [SPEAKER]: state(SPEAKER, "playing", {
    friendly_name: "Kitchen", media_title: "Blue in Green", media_artist: "Miles Davis", volume_level: 0.4, supported_features: 0,
  }),
};

/** A page id no document holds, for the pages a link's picture names. */
const TARGET = "5A3D1E00-0000-4000-8000-00000000A001";

/** The text a template tile's picture shows, and the Jinja it stands for. */
const TEMPLATE_SOURCE = "{{ 'houselit sample' }}";
const TEMPLATE_TEXT = [
  "[color:#FFE0A8][icon:lightbulb.fill] 3 on[/color]",
  "[color:#B5EAD7][icon:lock.fill] Locked[/color]",
  "[color:#BFD9FF][icon:person.fill] 2 home[/color]",
].join("\n");

/** The Designer picture's design: a gauge and its number from the made up
 * sensor, under a small title. Fractions of the tile's box, as the
 * complication editor saves them. */
function designerDesign(): Record<string, unknown> {
  const value = { kind: { kind: "entityState", entityId: SOLAR, displayName: "Solar", domain: "sensor" } };
  const frame = (x: number, y: number, width: number, height: number) => ({ x, y, width, height, rotationDegrees: 0 });
  const part = (n: number, hex: string, at: Record<string, unknown>) => ({
    id: `5A3D1E00-0000-4000-8000-00000000D00${n}`, colorSlot: { baseColorHex: hex }, rules: [], frame: at, isHidden: false,
  });
  return {
    id: "5A3D1E00-0000-4000-8000-00000000D000",
    name: "Solar",
    schemaVersion: 6,
    version: 1,
    slotIndex: 0,
    refreshMinutes: 0,
    supportedFamilies: ["rectangular"],
    perFamily: ["rectangular", { cornerBodyShape: "wedge", borderWidth: 0 }],
    tapAction: { type: "none" },
    values: [],
    template: "",
    entities: [SOLAR],
    dataSources: [{ kind: "entity", entityId: SOLAR, displayName: "Solar", domain: "sensor" }],
    elements: [
      {
        kind: "gauge",
        payload: {
          ...part(1, "#5FD0B0", frame(0.06, 0.1, 0.46, 0.8)), value, minValue: 0, maxValue: 100, style: "arc", lineWidth: 5,
          trackColorHex: "#FFFFFF33", bandAboveColorHex: "#FF3B30", thresholdColorHex: "#FFD60A",
        },
      },
      { kind: "icon", payload: { ...part(2, "#FFD60A", frame(0.2, 0.34, 0.18, 0.32)), symbol: "sun.max.fill", size: 16 } },
      {
        kind: "text",
        payload: { ...part(3, "#FFFFFFB3", frame(0.56, 0.16, 0.4, 0.24)), value: { kind: { kind: "literal", value: "Solar" } }, fontSize: 11, fontWeight: "regular" },
      },
      { kind: "text", payload: { ...part(4, "#FFFFFF", frame(0.56, 0.42, 0.4, 0.4)), value, fontSize: 20, fontWeight: "semibold" } },
    ],
  };
}

// ── building ─────────────────────────────────────────────────────────────

/** The page added to, with no tiles: its look, theme and id. Undefined for
 * a page that takes no tiles. */
function emptied(page: WatchPage): { document: WatchPagesDocument; pageId: string } | undefined {
  if (isSystemWatchPage(page) || isSmartWatchPage(page) || isPictureWatchPage(page)) return undefined;
  const look: Record<string, unknown> = { ...page };
  delete look.items;
  delete look[WATCH_SCREENS_KEY];
  const blank = { ...look, items: [] } as unknown as WatchPage;
  return { document: { schemaVersion: 1, pages: [blank] } as unknown as WatchPagesDocument, pageId: watchPageId(page) };
}

/** A lamp or a plug of the made up home, as an add of its tile. */
function madeUpDevice(entityId: string): WatchTileAdd {
  return { kind: "entity", ...watchEntityAddFromHass({ states: WATCH_ADD_SAMPLE_STATES }, entityId) };
}

/** How many rows the Map page's picture gives the plan: a page's shape. */
const MAP_PAGE_PICTURE_ROWS = 20;

interface Scene {
  adds: readonly WatchTileAdd[];
  /** Which of `adds` is the card's own tile. */
  subject: number;
  iphone?: boolean;
  opens?: WatchAddOpens;
  outline?: boolean;
  frame?: "phone";
  pages?: readonly WatchPage[];
  /** Keys laid over the card's tile for the picture alone. */
  dress?: (tile: WatchPageTile) => Record<string, unknown>;
  /** The render of the tile's template text, for a template tile. */
  render?: string;
}

function build(page: WatchPage, scene: Scene): WatchAddSample | undefined {
  const start = emptied(page);
  if (start === undefined) return undefined;
  let document = start.document;
  let subjectId: string | undefined;
  for (const [i, add] of scene.adds.entries()) {
    const result = addNewWatchTile(document, start.pageId, add, { last: true });
    if (result.tile === undefined) return undefined;
    document = result.document;
    if (i === scene.subject) subjectId = typeof result.tile.id === "string" ? result.tile.id : undefined;
  }
  if (subjectId === undefined) return undefined;
  const made = (document.pages as unknown[])[0] as WatchPage;
  const tiles = watchPageTiles(made).map((t) => (t.id === subjectId && scene.dress !== undefined ? ({ ...t, ...scene.dress(t) } as WatchPageTile) : t));
  const tile = tiles.find((t) => t.id === subjectId);
  if (tile === undefined) return undefined;
  const templates = new Map<string, WatchTemplateRender>();
  if (scene.render !== undefined) templates.set(subjectId, { text: TEMPLATE_SOURCE, result: { ok: true, value: scene.render } });
  return {
    page: { ...made, items: tiles } as WatchPage,
    tile,
    add: scene.adds[scene.subject]!,
    iphone: scene.iphone === true,
    states: WATCH_ADD_SAMPLE_STATES,
    templates,
    pages: scene.pages ?? [],
    ...(scene.opens === undefined ? {} : { opens: scene.opens }),
    ...(scene.outline === true ? { outline: true } : {}),
    ...(scene.frame === undefined ? {} : { frame: scene.frame }),
  };
}

/** A header's entity id with a title: its second part says which
 * (`dividerParts`). */
function labelled(entityId: unknown): string {
  const parts = String(entityId ?? "").split(".");
  if (parts.length < 2) return String(entityId ?? "");
  parts[1] = "label";
  return parts.join(".");
}

function sceneOf(key: WatchAddCardKey, homeMap: HomeMapDocument | null | undefined, device: LiveDevice): Scene | undefined {
  const hass = { states: WATCH_ADD_SAMPLE_STATES };
  const live = watchLiveCardFace(key);
  // Live tiles draw themselves with good samples where they have nothing yet.
  if (live !== undefined) return { adds: [{ kind: "live", face: live.id, device }], subject: 0 };
  switch (key) {
    case "spacer":
      // Two rows of two, as an add places them: the spacer holds a place open.
      return { adds: [madeUpDevice(LAMP), { kind: "spacer" }, madeUpDevice(PLUG), madeUpDevice(DESK)], subject: 1, outline: true };
    case "header":
      return {
        adds: [{ kind: "header" }, madeUpDevice(LAMP), madeUpDevice(PLUG)],
        subject: 0,
        dress: (t) => ({ entityId: labelled(t.entityId), customLabel: "Upstairs" }),
      };
    case "pageLink":
      return { adds: [{ kind: "pageLink", page: { id: TARGET, name: "Kitchen" } }], subject: 0, opens: "page", pages: [{ id: TARGET, name: "Kitchen" } as WatchPage] };
    case "peekLink":
      return { adds: [{ kind: "peekLink", page: { id: TARGET, name: "Cameras" } }], subject: 0, opens: "peek", pages: [{ id: TARGET, name: "Cameras" } as WatchPage] };
    case "statusPage":
      return { adds: [{ kind: "statusPage", statusPage: { id: "houselit-sample", name: "Doors" } }], subject: 0, opens: "status" };
    case "httpAction":
      return { adds: [{ kind: "httpAction", action: { id: "houselit-sample", name: "Open gate" } }], subject: 0 };
    case "template":
      return { adds: [{ kind: "template" }], subject: 0, dress: () => ({ templateString: TEMPLATE_SOURCE }), render: TEMPLATE_TEXT };
    case "musicHub":
    case "assist":
    case "speak":
    case "pointControl":
    case "leaving":
    case "hush":
    case "lockup":
    case "check":
    case "find":
      return { adds: [watchAppAdd(key, hass)], subject: 0 };
    case "designer":
      return { adds: [{ kind: "designer", size: { ...DESIGNER_SIZE_PRESETS[0]! } }], subject: 0, dress: () => ({ [DESIGNER_KEY]: designerDesign() }) };
    case "homeMap":
    case "mapPage": {
      // The home's own first floor: the picture is its real plan.
      const floor = watchHomeMapAddFloors(homeMap)[0];
      if (floor === undefined) return undefined;
      const scene: Scene = { adds: [{ kind: "homeMap", floor: { id: floor.id } }], subject: 0 };
      // A map page is the map alone, as tall as the screen: the plan in a
      // tile of a page's shape, in a phone's frame, so it is told from the
      // Home map tile beside it.
      return key === "homeMap" ? scene : { ...scene, frame: "phone", dress: () => ({ colSpan: WATCH_GRID_COLUMNS, rowSpan: MAP_PAGE_PICTURE_ROWS }) };
    }
    case "map":
    case "chart":
    case "textField":
    case "web":
      return { adds: [watchPhoneAdd(key)], subject: 0, iphone: true };
    default:
      return undefined;
  }
}

/** The picture of a device's tile as `add` makes it, at `size`. It reads the
 * home's own states, so nothing in it is made up. */
export function watchAddDeviceSample(page: WatchPage, add: WatchTileAdd, size: { colSpan: number; rowSpan: number }): WatchAddSample | undefined {
  const sample = build(page, { adds: [add], subject: 0, dress: () => size });
  return sample === undefined ? undefined : { ...sample, states: {} };
}

/** The made up lamp as a live tile on `page` in a whole style, for the style's
 * sample; without one, in the app's own look. */
export function watchAddStyleSample(page: WatchPage, dress: string | undefined, device: LiveDevice): WatchAddSample | undefined {
  const { [DRESS_KEY]: _dress, ...rest } = page as WatchPage & Record<string, unknown>;
  const worn = { ...rest, ...(dress === undefined ? {} : { [DRESS_KEY]: dress }) } as unknown as WatchPage;
  return build(worn, { adds: [{ ...madeUpDevice(LAMP), live: { device } } as WatchTileAdd], subject: 0 });
}

/** The kinds only the iPhone draws, whose pictures are an iPhone's. */
export function watchAddSampleIsPhone(key: WatchAddCardKey): boolean {
  return WATCH_PHONE_ADD_BUTTONS.some((b) => b.key === key);
}

/**
 * The picture of a kind's card on `page`. Undefined for a page that takes
 * no tiles, and for the Home map kinds until the home's map has a floor
 * with a room (their cards are not offered then).
 */
export function watchAddSample(key: WatchAddCardKey, page: WatchPage, homeMap?: HomeMapDocument | null, device: LiveDevice = "iphone"): WatchAddSample | undefined {
  const scene = sceneOf(key, homeMap, device);
  return scene === undefined ? undefined : build(page, scene);
}
