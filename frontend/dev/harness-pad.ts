// The iPad of the harness's home (`?ipad`, or `?kind=ipad`): Alex's, on its
// side, with "Home", a page over its whole screen in three columns of 12, the
// first page of the iPad mocks. Its other pages are iPhone pages.
//
// The tiles are the ready-made pages' own (`tests/fixtures/live_pages`), so
// they are what Home Assistant would lay out; only their places are written
// here.

import type { Json } from "./harness-library.js";

export const ALEX_PAD = "harness-ipad-alex";
/** Long side first, as the app says it: an iPad Air 11. */
export const PAD_SCREEN = "1180x820";

/** `?ipad`, or an iPad's page asked for: without it the harness's home has no
 * iPad and its Home Assistant keeps no iPad pages. */
export function wantsPad(params: URLSearchParams): boolean {
  return params.has("ipad") || params.get("kind") === "ipad";
}

/** `which` is a tile by its name, on a ready-made page. */
type Placed = [page: string, which: string, col: number, row: number, cols: number, rows: number];

const HOME: readonly Placed[] = [
  ["car", "weather.home", 0, 0, 12, 7],
  ["family", "calendar.family", 0, 7, 12, 5],
  ["family", "map", 0, 12, 12, 7],
  ["family", "house.leaving", 0, 19, 6, 2],
  ["family", "house.lockup", 6, 19, 6, 2],

  ["home", "living_room", 12, 0, 12, 6],
  ["home", "kitchen", 12, 6, 6, 5],
  ["home", "bedroom", 18, 6, 6, 5],
  ["home", "office", 12, 11, 4, 4],
  ["home", "hall", 16, 11, 4, 4],
  ["home", "outside", 20, 11, 4, 4],
  ["climate", "climate.home", 12, 15, 12, 6],

  ["security", "camera", 24, 0, 12, 7],
  ["now", "lock.front_door", 24, 7, 4, 5],
  ["now", "lock.back_door", 28, 7, 4, 5],
  ["car", "cover.garage", 32, 7, 4, 5],
  ["party", "media_player.living_room", 24, 12, 12, 5],
  ["family", "todo.shopping", 24, 17, 12, 4],
];

/** A page with a header over each of its columns, a wide tile and one that
 * reaches over two columns: what the lanes of the grid are tried on. */
const LANES: readonly Placed[] = [
  ["lights", "head", 0, 0, 12, 1],
  ["lights", "light.living_room_ceiling", 0, 1, 4, 5],
  ["lights", "light.living_room_shelf", 4, 1, 4, 5],
  ["lights", "light.living_room_sofa", 8, 1, 4, 5],
  ["climate", "cover.left", 0, 6, 6, 5],
  ["climate", "cover.right", 6, 6, 6, 5],
  ["energy", "energy", 12, 0, 24, 9],
  ["energy", "daychart", 12, 9, 12, 6],
  ["energy", "usebar", 24, 9, 12, 6],
  ["cleaning", "vacuum.downstairs", 0, 11, 12, 8],
];

interface ReadyPages { pages: Record<string, { iphone: Json }> }

/** The iPad's own pages, from the ready-made ones. */
export function padPages(ready: ReadyPages): Json[] {
  const page = (n: number, from: string, name: string, icon: string, placed: readonly Placed[]): Json => {
    const id = (i: number) => `5C0F${String(n).padStart(4, "0")}-0000-4000-8000-${String(i).padStart(12, "0")}`;
    const items = placed.flatMap(([source, which, gridCol, gridRow, colSpan, rowSpan], i) => {
      const tile = tilesOf(ready.pages[source]?.iphone).find((t) => named(t) === which);
      if (tile === undefined) console.warn(`[harness] no tile ${which} on the ready-made page ${source}`);
      return tile === undefined ? [] : [{ ...tile, id: id(i + 1), gridCol, gridRow, colSpan, rowSpan }];
    });
    return { ...ready.pages[from]!.iphone, id: id(0), name, icon, columns: 36, fitToScreen: true, items };
  };
  return [page(1, "home", "Home", "house.fill", HOME), page(2, "energy", "Power and light", "bolt.fill", LANES)];
}

function tilesOf(page: Json | undefined): Json[] {
  return Array.isArray(page?.items) ? page.items as Json[] : [];
}

/** A tile by what it is: its entity, the area of a room, else its live face. */
function named(tile: Json): string {
  const live = tile.live as { face?: string; set?: { area?: string } } | undefined;
  const id = String(tile.entityId);
  return !id.startsWith("live.") ? id : live?.face === "room" ? String(live.set?.area) : String(live?.face);
}
