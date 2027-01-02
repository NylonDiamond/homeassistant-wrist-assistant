// A page's tiles on their way to an iPad page and from one: made to fill its
// screen, or put in the 12 columns of a phone. Home Assistant makes the copy
// itself (`library/copy_to_kind`, `_filled` and `_in_phone_columns` in
// `library.py`); this is the same for the picture in the dialog and for a
// pasted page (`pageForOtherKind` in copy-to-kind.ts).

import { PAD_COLUMNS, PAD_LOOK, withKindColumns } from "../page-kind.js";
import { type WatchPage, type WatchPageTile, isJsonObject, tileGeometry, watchPageTiles } from "./model.js";
import { PAD_ROWS, padTiles } from "./pad-fill.js";
import { narrow } from "./pad-narrow.js";

/** The rows of a room's tile on a phone (`_ROOM_ROWS`). */
const ROOM_ROWS = 5;
/** And of the calendar there (`_CALENDAR_ROWS`). */
const CALENDAR_ROWS = 8;

/** A tile of an iPad's page as another device can draw it (`without_pad_parts`
 * in `pad_pages.py`): the live home map is the still one, and the pane of the
 * room picked on it is the tile of the room it starts with, which is lower. The
 * week board is the calendar tile, with the same calendars in their colors. */
function withoutPadParts(tile: WatchPageTile): WatchPageTile {
  const { homeMapLive: _live, ...rest } = tile;
  if (isJsonObject(rest.live) && rest.live.face === "weekboard") {
    const { set, ...live } = rest.live;
    const { weekView: _view, weekFrom: _from, ...options } = isJsonObject(set) ? set : {};
    return {
      ...rest,
      live: { ...live, face: "calendar", ...(Object.keys(options).length === 0 ? {} : { set: options }) },
      rowSpan: Math.min(typeof rest.rowSpan === "number" ? rest.rowSpan : CALENDAR_ROWS, CALENDAR_ROWS),
    } as WatchPageTile;
  }
  if (!isJsonObject(rest.live) || rest.live.face !== "roompane") return rest as WatchPageTile;
  const area = isJsonObject(rest.live.set) ? rest.live.set.area : undefined;
  return {
    ...rest,
    live: { face: "room", ...(area ? { set: { area } } : {}) },
    rowSpan: Math.min(typeof rest.rowSpan === "number" ? rest.rowSpan : ROOM_ROWS, ROOM_ROWS),
  } as WatchPageTile;
}

/** An iPad page with its columns under each other, in the 12 of an iPhone's
 * (`_in_phone_columns`). It scrolls: what fits an iPad's screen is two or three
 * screens long now. The space an iPad's page has by itself is not what an
 * iPhone's has; another one was picked, and stays. */
export function pageFromPad(page: WatchPage): WatchPage {
  const tiles = watchPageTiles(page).map(withoutPadParts);
  const places = narrow(tiles.map(tileGeometry));
  const items = tiles.map((tile, i): WatchPageTile => {
    const { col, row, colSpan, rowSpan } = places[i]!;
    return { ...tile, gridCol: col, gridRow: row, colSpan, rowSpan };
  });
  const { fitToScreen: _fit, tileGap, ...rest } = withKindColumns(page, "iphone");
  const gap = tileGap === undefined || tileGap === PAD_LOOK.tileGap ? {} : { tileGap };
  return { ...rest, ...gap, items } as WatchPage;
}

/** A page of 12 columns with its tiles made to fill an iPad's screen, which a
 * new iPad page fits until somebody says otherwise. A map page is its one map
 * over the whole page, a photo page its one photo. */
export function pageFilledForPad(page: WatchPage): WatchPage {
  const tiles = watchPageTiles(page);
  const items = page.mapPage === true || page.photoPage === true
    ? tiles.map((tile, i) => (i === 0 ? { ...tile, gridCol: 0, gridRow: 0, colSpan: PAD_COLUMNS, rowSpan: PAD_ROWS } : tile))
    : padTiles(tiles);
  return withKindColumns({ ...page, ...PAD_LOOK, items }, "ipad");
}
