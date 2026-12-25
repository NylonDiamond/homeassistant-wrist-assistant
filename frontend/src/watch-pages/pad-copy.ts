// A page's tiles on their way to an iPad page and from one: made to fill its
// screen, or put in the 12 columns of a phone. Home Assistant makes the copy
// itself (`library/copy_to_kind`, `_filled` and `_in_phone_columns` in
// `library.py`); this is the same for the picture in the dialog and for a
// pasted page (`pageForOtherKind` in copy-to-kind.ts).

import { PAD_COLUMNS, PAD_LOOK, withKindColumns } from "../page-kind.js";
import { type WatchPage, type WatchPageTile, tileGeometry, watchPageTiles } from "./model.js";
import { PAD_ROWS, padTiles } from "./pad-fill.js";
import { narrow } from "./pad-narrow.js";

/** An iPad page with its columns under each other, in the 12 of an iPhone's
 * (`_in_phone_columns`). It scrolls: what fits an iPad's screen is two or three
 * screens long now. The space an iPad's page has by itself is not what an
 * iPhone's has; another one was picked, and stays. */
export function pageFromPad(page: WatchPage): WatchPage {
  const tiles = watchPageTiles(page);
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
 * over the whole page. */
export function pageFilledForPad(page: WatchPage): WatchPage {
  const tiles = watchPageTiles(page);
  const items = page.mapPage === true
    ? tiles.map((tile, i) => (i === 0 ? { ...tile, gridCol: 0, gridRow: 0, colSpan: PAD_COLUMNS, rowSpan: PAD_ROWS } : tile))
    : padTiles(tiles);
  return withKindColumns({ ...page, ...PAD_LOOK, items }, "ipad");
}
