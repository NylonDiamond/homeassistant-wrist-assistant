// A page's tiles on their way to an iPad page and from one: made to fill its
// screen, or put in the 12 columns of a phone. Home Assistant makes the copy
// itself (`library/copy_to_kind`, `_filled` and `_in_phone_columns` in
// `library.py`); this is the same for the picture in the dialog and for a
// pasted page (`pageForOtherKind` in copy-to-kind.ts).

import { PAD_COLUMNS, PHONE_COLUMNS, withKindColumns } from "../page-kind.js";
import { type WatchPage, type WatchPageTile, watchPageTiles } from "./model.js";
import { PAD_ROWS, padTiles } from "./pad-fill.js";
import { padTilesOf } from "./pad-grid.js";
import { padTurn } from "./pad-turn.js";

/** An iPad page with its lanes under each other, in 12 columns. It scrolls:
 * what fits an iPad's screen is two or three screens long now. */
export function pageFromPad(page: WatchPage): WatchPage {
  const tiles = watchPageTiles(page);
  const places = padTurn(padTilesOf(tiles), PHONE_COLUMNS);
  const items = tiles.map((tile, i): WatchPageTile => {
    const { col, row, colSpan, rowSpan } = places[i]!;
    return { ...tile, gridCol: col, gridRow: row, colSpan, rowSpan };
  });
  const { fitToScreen: _fit, ...rest } = withKindColumns(page, "iphone");
  return { ...rest, items };
}

/** A page of 12 columns with its tiles made to fill an iPad's screen, which a
 * new iPad page fits until somebody says otherwise. A map page is its one map
 * over the whole page. */
export function pageFilledForPad(page: WatchPage): WatchPage {
  const tiles = watchPageTiles(page);
  const items = page.mapPage === true
    ? tiles.map((tile, i) => (i === 0 ? { ...tile, gridCol: 0, gridRow: 0, colSpan: PAD_COLUMNS, rowSpan: PAD_ROWS } : tile))
    : padTiles(tiles);
  return withKindColumns({ ...page, fitToScreen: true, items }, "ipad");
}
