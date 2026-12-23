// The four looks of a whole page, in the page bar: Sliders, Buttons, Color and
// Calm. Each is a handful of the tiles' own settings written to all of them at
// once, one undo step, and every one of them can be changed on a tile after.
//
//             lights, fans, shades      layout                     colors
//   Sliders   a slider where one fits   the text only one goes     solid
//   Buttons   a button                  the text only one goes     solid
//   Color     as they are               the text only one goes     gradient
//   Calm      as they are               text only, no icon         solid, no effects
//
// A layout, a control or a color a person picked on one tile is left alone:
// only what a look here writes is taken back by another look.

import type { HassEntityState } from "../ha-api.js";
import { arrangeOffered } from "./arrange-model.js";
import { readyLookOf, tileWithReadyLook } from "./arrange-looks.js";
import { findWatchPage } from "./edit.js";
import { type WatchPage, type WatchPageTile, type WatchPagesDocument, isJsonObject, tileEntityId, tileGeometry, tileKind, watchPageTiles } from "./model.js";
import { setWatchPageGradientColors } from "./page-settings-model.js";
import { watchTileControl, watchTileControlFits, watchTileHasControl, watchTileSliderTarget } from "./tile-control-model.js";

export type PageLook = "sliders" | "buttons" | "color" | "calm";

/** The looks in the order the bar shows them. */
export const PAGE_LOOKS: readonly { id: PageLook; label: string; title: string }[] = [
  { id: "sliders", label: "Sliders", title: "Lights, fans and shades are sliders where one fits" },
  { id: "buttons", label: "Buttons", title: "Lights, fans and shades are buttons" },
  { id: "color", label: "Color", title: "Tiles in gradient colors" },
  { id: "calm", label: "Calm", title: "Text only, no icons, no effects" },
];

type States = Readonly<Record<string, HassEntityState>> | undefined;

/** The kinds whose level is the thing itself. A player's volume is not. */
const LEVEL_KINDS: ReadonlySet<string> = new Set(["light", "fan", "cover", "valve"]);
/** The kinds that keep their icon or cover in Calm: there it says what plays. */
const KEEPS_ICON: ReadonlySet<string> = new Set(["media_player", "music_hub"]);
/** What Calm takes off a tile. */
const EFFECTS = ["tileAnimation", "overlayStyle", "backgroundPattern"] as const;

function withControl(tile: WatchPageTile, control: "slider" | "button"): WatchPageTile {
  if (watchTileControl(tile) === control) return tile;
  if (control === "slider") return { ...tile, tileControl: "slider" };
  const { tileControl: _slider, ...rest } = tile;
  return rest as WatchPageTile;
}

/** One tile in a page look, or the very tile when it changes nothing. */
function lookedTile(tile: WatchPageTile, look: PageLook, states: States): WatchPageTile {
  const kind = tileKind(tileEntityId(tile));
  let out = tile;
  if (LEVEL_KINDS.has(kind) && watchTileHasControl(tile, states)) {
    const at = tileGeometry(tile);
    if (look === "buttons" && watchTileControl(tile) === "slider") out = withControl(out, "button");
    if (look === "sliders" && watchTileControl(tile) === "button" && watchTileControlFits("slider", at.colSpan, at.rowSpan) && watchTileSliderTarget(tile, states) !== undefined) {
      out = withControl(out, "slider");
    }
  }
  if (arrangeOffered(tile)) {
    const layout = readyLookOf(tile.arrange)?.id;
    if (look === "calm") {
      if (layout === "standard" && !KEEPS_ICON.has(kind)) out = tileWithReadyLook(out, "text");
    } else if (layout === "text") out = tileWithReadyLook(out, "standard");
  }
  if (look === "calm") {
    for (const key of EFFECTS) if (typeof out[key] === "string" && out[key] !== "none") out = { ...out, [key]: "none" };
  }
  return out;
}

/** The document with the look on every tile of the page: the very document
 * when the page wears it already. */
export function withPageLook(document: WatchPagesDocument, pageId: string, look: PageLook, states: States): WatchPagesDocument {
  const page = findWatchPage(document, pageId);
  if (page === undefined || !Array.isArray(page.items) || !Array.isArray(document.pages)) return document;
  let changed = false;
  const items = page.items.map((raw: unknown) => {
    if (!isJsonObject(raw)) return raw;
    const next = lookedTile(raw as WatchPageTile, look, states);
    if (next !== raw) changed = true;
    return next;
  });
  const next = changed ? { ...document, pages: document.pages.map((p: unknown) => (p === page ? { ...page, items } : p)) } : document;
  return (page.useGradientColors === true) === (look === "color") ? next : setWatchPageGradientColors(next, pageId, look === "color");
}

/** The ids of the tiles a look would change. */
export function pageLookChanges(page: WatchPage, look: PageLook, states: States): string[] {
  const recolored = (page.useGradientColors === true) !== (look === "color");
  return watchPageTiles(page).flatMap((tile) => (typeof tile.id === "string" && (recolored || lookedTile(tile, look, states) !== tile) ? [tile.id] : []));
}

/** The look the page wears, or undefined for a mix of its own. Buttons is what
 * a plain page is: Sliders and Calm need a tile that shows them. */
export function pageLookOf(page: WatchPage, states: States): PageLook | undefined {
  const wears = (look: PageLook) => pageLookChanges(page, look, states).length === 0 && (page.useGradientColors === true) === (look === "color");
  if (wears("color")) return "color";
  const tiles = watchPageTiles(page);
  if (tiles.some((t) => readyLookOf(t.arrange)?.id === "text") && wears("calm")) return "calm";
  if (tiles.some((t) => LEVEL_KINDS.has(tileKind(tileEntityId(t))) && watchTileControl(t) === "slider") && wears("sliders")) return "sliders";
  return wears("buttons") ? "buttons" : undefined;
}
