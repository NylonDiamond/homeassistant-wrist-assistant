// The looks of a whole page, in the page bar: Sliders, Buttons and Calm, and
// Color for a page that has it already (`pageLooksOffered`). Each is a handful
// of the tiles' settings kept in the page's layers (`page-styles.ts`), one undo
// step, so a tile added later wears the look too, and every one of them can be
// changed on a tile after.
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
import { type WatchPage, type WatchPageTile, type WatchPagesDocument, isJsonObject, isSmartWatchPage, tileEntityId, tileKind, watchPageTiles } from "./model.js";
import { setWatchPageGradientColors } from "./page-settings-model.js";
import { type LayerValues, PAGE_STYLES_KEY, withPageLayers, withStyleBundles } from "./page-styles.js";
import { watchTileControl, watchTileHasControl } from "./tile-control-model.js";

export type PageLook = "sliders" | "buttons" | "color" | "calm";

/** Every look a page can wear, in the order the bar shows them. */
export const PAGE_LOOKS: readonly { id: PageLook; label: string; title: string }[] = [
  { id: "sliders", label: "Sliders", title: "Lights, fans and shades are sliders where one fits" },
  { id: "buttons", label: "Buttons", title: "Lights, fans and shades are buttons" },
  { id: "color", label: "Color", title: "Tiles in gradient colors" },
  { id: "calm", label: "Calm", title: "Text only, no icons, no effects" },
];

/** The looks to offer for a page that wears `worn`. The devices draw a tile as
 * glass in one color, a gradient's first, so Color would change nothing to see.
 * A page that has it already says so. The iPhone's editor offers the same. */
export function pageLooksOffered(worn: PageLook | undefined): readonly (typeof PAGE_LOOKS)[number][] {
  return PAGE_LOOKS.filter((look) => look.id !== "color" || worn === "color");
}

type States = Readonly<Record<string, HassEntityState>> | undefined;

/** The kinds whose level is the thing itself. A player's volume is not. */
const LEVEL_KINDS: ReadonlySet<string> = new Set(["light", "fan", "cover", "valve"]);
const LEVEL_GROUPS = ["light", "fan", "shade"] as const;
/** The kinds that keep their icon or cover in Calm: there it says what plays. */
const KEEPS_ICON: ReadonlySet<string> = new Set(["media_player", "music_hub"]);
const ICON_GROUPS = ["player", "speaker"] as const;
/** What Calm takes off a tile. */
const EFFECTS = ["tileAnimation", "overlayStyle", "backgroundPattern"] as const;

/** The keys a look writes. */
const LOOK_KEYS = ["tileControl", "arrange", ...EFFECTS] as const;

function withControl(tile: WatchPageTile, control: "slider" | "button"): WatchPageTile {
  if (watchTileControl(tile) === control) return tile;
  if (control === "slider") return { ...tile, tileControl: "slider" };
  const { tileControl: _slider, ...rest } = tile;
  return rest as WatchPageTile;
}

/** One tile in a page look, or the very tile when it changes nothing. A light
 * too small for a slider, or one that cannot be dimmed, is asked for a slider
 * too: the devices draw it as a button, and it is one once it has the room. */
function lookedTile(tile: WatchPageTile, look: PageLook, states: States): WatchPageTile {
  const kind = tileKind(tileEntityId(tile));
  let out = tile;
  if (LEVEL_KINDS.has(kind) && watchTileHasControl(tile, states)) {
    if (look === "buttons" && watchTileControl(tile) === "slider") out = withControl(out, "button");
    if (look === "sliders" && watchTileControl(tile) === "button") out = withControl(out, "slider");
  }
  if (arrangeOffered(tile)) {
    const layout = readyLookOf(tile.arrange)?.id;
    if (look === "calm") {
      if (layout === "standard" && !KEEPS_ICON.has(kind)) out = tileWithReadyLook(out, "text");
      if (layout === "text" && KEEPS_ICON.has(kind)) out = tileWithReadyLook(out, "standard");
    } else if (layout === "text") out = tileWithReadyLook(out, "standard");
  }
  if (look === "calm") {
    for (const key of EFFECTS) if (typeof out[key] === "string" && out[key] !== "none") out = { ...out, [key]: "none" };
  }
  return out;
}

/** What the page's layers hold in a look, so a tile added later wears it too.
 * A layout or a control a person gave a whole kind stays. */
function lookLayers(page: WatchPage, look: PageLook): LayerValues {
  const styles = isJsonObject(page[PAGE_STYLES_KEY]) ? page[PAGE_STYLES_KEY] : {};
  const kinds = isJsonObject(styles.kinds) ? styles.kinds : {};
  const next: Record<string, Record<string, unknown>> = {};
  const set = (group: string, key: string, value: unknown) => { next[group] = { ...next[group], [key]: value }; };
  const held = (group: string, key: string): unknown => (isJsonObject(kinds[group]) ? kinds[group][key] : undefined);
  if (look === "sliders" || look === "buttons") {
    for (const group of LEVEL_GROUPS) {
      const now = held(group, "tileControl") ?? "button";
      if (now === "button" || now === "slider") set(group, "tileControl", look === "sliders" ? "slider" : undefined);
    }
  }
  const text = tileWithReadyLook({} as WatchPageTile, "text").arrange;
  const plain = (value: unknown) => ["standard", "text"].includes(readyLookOf(value ?? undefined)?.id ?? "");
  // The kinds that had a layout of one of these two follow the page again.
  for (const group of Object.keys(kinds)) if (held(group, "arrange") !== undefined && plain(held(group, "arrange"))) set(group, "arrange", undefined);
  if (look === "calm") for (const group of ICON_GROUPS) if (held(group, "arrange") === undefined || plain(held(group, "arrange"))) set(group, "arrange", null);
  const whole = isJsonObject(styles.page) ? styles.page : {};
  const effects = look !== "calm" ? {} : Object.fromEntries(withStyleBundles(EFFECTS).map((key) => [key, null]));
  if (look === "calm") for (const group of Object.keys(kinds)) for (const key of withStyleBundles(EFFECTS)) if (held(group, key) !== undefined) set(group, key, undefined);
  return {
    page: { ...effects, ...(look === "calm" ? { arrange: text } : plain(whole.arrange) ? { arrange: undefined } : {}) },
    kinds: next,
  };
}

/** The document in the look: its layers, and every tile of the page. The very
 * document when the page wears it already. `document` is as the library has it. */
export function withPageLook(document: WatchPagesDocument, pageId: string, look: PageLook, states: States): WatchPagesDocument {
  const page = findWatchPage(document, pageId);
  if (page === undefined || !Array.isArray(page.items) || !Array.isArray(document.pages) || isSmartWatchPage(page)) return document;
  const next = withPageLayers(page, lookLayers(page, look), LOOK_KEYS, (tile) => lookedTile(tile, look, states));
  const made = JSON.stringify(next) === JSON.stringify(page) ? document : { ...document, pages: document.pages.map((p: unknown) => (p === page ? next : p)) };
  return (page.useGradientColors === true) === (look === "color") ? made : setWatchPageGradientColors(made, pageId, look === "color");
}

/** The ids of the tiles a look would change. `page` is one as it is shown. */
export function pageLookChanges(page: WatchPage, look: PageLook, states: States): string[] {
  const recolored = (page.useGradientColors === true) !== (look === "color");
  return watchPageTiles(page).flatMap((tile) => (typeof tile.id === "string" && (recolored || lookedTile(tile, look, states) !== tile) ? [tile.id] : []));
}

/** The look the page wears, or undefined for a mix of its own. Buttons is what
 * a plain page is: Sliders and Calm need a tile that shows them. `page` is one
 * as it is shown. */
export function pageLookOf(page: WatchPage, states: States): PageLook | undefined {
  const wears = (look: PageLook) => pageLookChanges(page, look, states).length === 0 && (page.useGradientColors === true) === (look === "color");
  if (wears("color")) return "color";
  const tiles = watchPageTiles(page);
  if (tiles.some((t) => readyLookOf(t.arrange)?.id === "text") && wears("calm")) return "calm";
  if (tiles.some((t) => LEVEL_KINDS.has(tileKind(tileEntityId(t))) && watchTileControl(t) === "slider") && wears("sliders")) return "sliders";
  return wears("buttons") ? "buttons" : undefined;
}
