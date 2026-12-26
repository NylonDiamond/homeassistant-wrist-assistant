// An iPad page as the iPad turns it when it is held upright: 24 columns, its
// lanes moved together or under each other (`padTurn`, the app's `PadTurn`). It
// is only a picture. The page is made on its side, the one way it is stored, so
// what is wrong upright is put right there.

import { PAD_COLUMNS_UPRIGHT } from "../page-kind.js";
import { type WatchPage, type WatchPageTile, isJsonObject, watchPageTiles } from "./model.js";
import { padTilesOf } from "./pad-grid.js";
import { padTurn } from "./pad-turn.js";

/** The stage's two ways to hold the iPad. */
export const PAD_WAYS = [
  { upright: false, label: "On its side", title: "The page as you make it" },
  { upright: true, label: "Upright", title: "How the iPad turns the page by itself when it is held upright. To look at, not to change." },
] as const;

export const UPRIGHT_TEXT = "Held upright, the iPad arranges the page by itself. Go back to On its side to change it.";

const isHeading = (tile: WatchPageTile): boolean => isJsonObject(tile.live) && tile.live.face === "head";

const turned = new WeakMap<WatchPage, WatchPage>();

/** The page with its tiles where the iPad puts them upright. A page that makes
 * its own tiles lays them out in the fewer columns itself. */
export function uprightPage(page: WatchPage): WatchPage {
  const held = turned.get(page);
  if (held !== undefined) return held;
  const made: WatchPage = { ...page, columns: PAD_COLUMNS_UPRIGHT };
  if (Array.isArray(page.items)) {
    const tiles = watchPageTiles(page);
    // A live heading stays over what is under it, as a header does (`PageConfig.turned`).
    const places = padTurn(padTilesOf(tiles).map((at, i) => (isHeading(tiles[i]!) ? { ...at, isHeader: true } : at)), PAD_COLUMNS_UPRIGHT);
    made.items = tiles.map((tile, i): WatchPageTile => {
      const { col, row, colSpan, rowSpan } = places[i]!;
      return { ...tile, gridCol: col, gridRow: row, colSpan, rowSpan };
    });
  }
  turned.set(page, made);
  return made;
}
