// The looks of a whole page, in the page bar: Sliders, Buttons, Cards, Big, Glow
// and Calm, and Color for a page that has it already (`pageLooksOffered`). Each is
// a handful of the tiles' settings kept in the page's layers (`page-styles.ts`),
// one undo step, so a tile added later wears the look too, and every one of them
// can be changed on a tile after.
//
//             lights, fans, shades      layout                          besides
//   Sliders   a slider where one fits   the look's own goes             solid colors
//   Buttons   a button                  the look's own goes             solid colors
//   Cards     as they are               icon on top, words at the foot  solid colors
//   Big       as they are               big icons to press, big         solid colors
//                                       numbers to read
//   Glow      as they are               the look's own goes             a lit edge on what is on
//   Color     as they are               the look's own goes             gradient colors
//   Calm      as they are               text only, no icon              no effects
//
// A layout a person picked on one tile stays (the tile's `own`), and one they gave
// a whole kind too: only what a look here writes is taken back by another look.
// Standard and Text only count as a look's for a kind as well; Left, Big icon, Big
// value and the lit edge only where a tile takes them from the whole page. A slider
// or a button is what Sliders and Buttons are about, so they set it on every tile,
// and Calm takes every effect off.

import type { HassEntityState } from "../ha-api.js";
import { arrangeOffered } from "./arrange-model.js";
import { type ReadyLook, readyLookOf, tileWithReadyLook } from "./arrange-looks.js";
import { findWatchPage } from "./edit.js";
import { type WatchPage, type WatchPageTile, type WatchPagesDocument, isJsonObject, isSmartWatchPage, tileEntityId, tileKind, watchPageTiles } from "./model.js";
import { setWatchPageGradientColors } from "./page-settings-model.js";
import { type LayerValues, PAGE_STYLE_KEYS, PAGE_STYLES_KEY, resolvePageStyles, styleLevelOf, tileOwnKeys, tileStyleGroup, withPageLayers, withStyleBundles } from "./page-styles.js";
import { watchTileControl, watchTileHasControl } from "./tile-control-model.js";

export type PageLook = "sliders" | "buttons" | "cards" | "big" | "glow" | "color" | "calm";

/** Every look a page can wear, in the order the bar shows them. */
export const PAGE_LOOKS: readonly { id: PageLook; label: string; title: string }[] = [
  { id: "sliders", label: "Sliders", title: "Lights, fans and shades are sliders where one fits" },
  { id: "buttons", label: "Buttons", title: "Lights, fans and shades are buttons" },
  { id: "cards", label: "Cards", title: "Icon on top, words at the bottom left" },
  { id: "big", label: "Big", title: "Big icons to press, big numbers to read" },
  { id: "glow", label: "Glow", title: "A lit edge on what is on" },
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

/** The kinds there is something to read on: a big value in Big. */
const READ_GROUPS = ["sensor", "binary_sensor", "climate", "weather", "number", "input_number", "counter", "timer"] as const;
/** The kinds whose words say more than their icon: as they are in Big. */
const WORD_GROUPS = [
  "player", "speaker", "person", "device_tracker", "alarm_control_panel", "vacuum", "lawn_mower", "select", "input_select",
  "text", "input_text", "date", "time", "datetime", "input_datetime", "calendar", "todo",
] as const;
/** The kinds the devices never draw as off (a locked door, a closed shade, a
 * scene, a value), so an edge for what is on would never go out: none in Glow. */
const NEVER_OFF_GROUPS = [
  ...READ_GROUPS, "lock", "shade", "button", "input_button", "scene", "script", "select", "input_select", "text", "input_text",
  "date", "time", "datetime", "input_datetime", "calendar", "todo", "device_tracker", "lawn_mower", "update", "event",
  "page", "show_page", "status_page", "http_action", "webhook_inbox", "house", "assist", "speak_message",
] as const;
const isNeverOff = (group: string | undefined): boolean => (NEVER_OFF_GROUPS as readonly string[]).includes(group ?? "");
const isRead = (group: string | undefined): boolean => (READ_GROUPS as readonly string[]).includes(group ?? "");
const isWords = (group: string | undefined): boolean => (WORD_GROUPS as readonly string[]).includes(group ?? "");

/** The edge Glow writes, every key of a border. */
const GLOW: Readonly<Record<string, unknown>> = {
  borderStyle: "line", borderThickness: "thin", borderLineStyle: "solid", borderColor: null, borderGlow: 0.35,
  borderAnimation: "none", borderAnimationSpeed: 1, borderAnimationIntensity: 1, borderAnimationSize: 1, borderActiveOnly: true,
};

/** The keys a look writes. */
const LOOK_KEYS = ["tileControl", "arrange", "borderStyle", ...EFFECTS] as const;

/** What the page's own layers hold, as far as a look wrote it. */
interface Worn {
  /** The layout of the whole page, when it is one of a look's. */
  layout: "text" | "left" | "bigicon" | undefined;
  glow: boolean;
}

function wornBy(page: WatchPage): Worn {
  const styles = page[PAGE_STYLES_KEY];
  const whole = isJsonObject(styles) && isJsonObject(styles.page) ? styles.page : {};
  const layout = readyLookOf(whole.arrange ?? undefined)?.id;
  return {
    layout: layout === "text" || layout === "left" || layout === "bigicon" ? layout : undefined,
    glow: whole.borderStyle === GLOW.borderStyle && whole.borderGlow === GLOW.borderGlow && whole.borderThickness === GLOW.borderThickness,
  };
}

/** The looks that are a layout: they take the place of any the whole page has. */
const LAYS_OUT: ReadonlySet<PageLook> = new Set<PageLook>(["cards", "big", "calm"]);

/** The layout a look gives a tile of this kind. */
function layoutIn(look: PageLook, group: string | undefined): ReadyLook {
  if (look === "calm") return (ICON_GROUPS as readonly string[]).includes(group ?? "") ? "standard" : "text";
  if (look === "cards") return "left";
  if (look === "big") return isRead(group) ? "big" : isWords(group) ? "standard" : "bigicon";
  return "standard";
}

function withControl(tile: WatchPageTile, control: "slider" | "button"): WatchPageTile {
  if (watchTileControl(tile) === control) return tile;
  if (control === "slider") return { ...tile, tileControl: "slider" };
  const { tileControl: _slider, ...rest } = tile;
  return rest as WatchPageTile;
}

/** One tile in a page look, or the very tile when it changes nothing. A light
 * too small for a slider, or one that cannot be dimmed, is asked for a slider
 * too: the devices draw it as a button, and it is one once it has the room. */
function lookedTile(tile: WatchPageTile, look: PageLook, page: WatchPage, states: States, stored: WatchPageTile): WatchPageTile {
  const kind = tileKind(tileEntityId(tile));
  const group = tileStyleGroup(tile);
  // A header, a template or a camera's picture follows no look.
  if (group === undefined) return tile;
  const worn = wornBy(page);
  let out = tile;
  if (LEVEL_KINDS.has(kind) && watchTileHasControl(tile, states)) {
    if (look === "buttons" && watchTileControl(tile) === "slider") out = withControl(out, "button");
    if (look === "sliders" && watchTileControl(tile) === "button") out = withControl(out, "slider");
  }
  if (arrangeOffered(tile)) {
    const now = readyLookOf(tile.arrange)?.id;
    const from = styleLevelOf(stored, page, "arrange");
    const looks = !tileOwnKeys(stored).includes("arrange") && (now === "standard" || now === "text"
      || (from === "page" && ((now !== undefined && now === worn.layout) || LAYS_OUT.has(look)))
      || (now === "big" && worn.layout === "bigicon" && from === "kind" && isRead(group)));
    const wanted = layoutIn(look, group);
    if (looks && now !== wanted) out = tileWithReadyLook(out, wanted);
  }
  const edged = typeof tile.borderStyle === "string" && tile.borderStyle !== "none";
  // An edge of the whole page's is a look's to change, one of a tile or a kind is not.
  const shared = edged && styleLevelOf(stored, page, "borderStyle") === "page";
  const lit = shared && worn.glow;
  const wants = look === "glow" && !isNeverOff(group);
  if (wants ? !lit && (!edged || shared) : lit || (look === "glow" && shared)) out = withGlow(out, wants);
  if (look === "calm") {
    for (const key of EFFECTS) if (typeof out[key] === "string" && out[key] !== "none") out = { ...out, [key]: "none" };
  }
  return out;
}

/** The tile with the lit edge, or with no border at all. */
function withGlow(tile: WatchPageTile, on: boolean): WatchPageTile {
  const out: Record<string, unknown> = { ...tile };
  for (const [key, value] of Object.entries(GLOW)) {
    const set = on ? value : (PAGE_STYLE_KEYS[key]?.default ?? null);
    if (set === null) delete out[key];
    else out[key] = set;
  }
  return out as WatchPageTile;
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
  const worn = wornBy(page);
  const arrangeOf = (layout: ReadyLook): unknown => tileWithReadyLook({} as WatchPageTile, layout).arrange ?? null;
  const layoutOf = (value: unknown) => readyLookOf(value ?? undefined)?.id;
  /** Whether a kind's layout is one a look gave it. */
  const looks = (group: string): boolean => {
    const layout = layoutOf(held(group, "arrange"));
    return layout === "standard" || layout === "text" || (layout === "big" && worn.layout === "bigicon" && isRead(group));
  };
  // The kinds that had a layout of a look's follow the page again.
  for (const group of Object.keys(kinds)) if (held(group, "arrange") !== undefined && looks(group)) set(group, "arrange", undefined);
  const layout = layoutIn(look, undefined);
  const apart = look === "calm" ? ICON_GROUPS : look === "big" ? [...READ_GROUPS, ...WORD_GROUPS] : [];
  for (const group of apart) if (held(group, "arrange") === undefined || looks(group)) set(group, "arrange", arrangeOf(layoutIn(look, group)));
  const whole = isJsonObject(styles.page) ? styles.page : {};
  const effects = look !== "calm" ? {} : Object.fromEntries(withStyleBundles(EFFECTS).map((key) => [key, null]));
  if (look === "calm") for (const group of Object.keys(kinds)) for (const key of withStyleBundles(EFFECTS)) if (held(group, key) !== undefined) set(group, key, undefined);
  const edge: Record<string, unknown> = {};
  if (look === "glow" || worn.glow) {
    for (const key of Object.keys(GLOW)) edge[key] = look === "glow" ? GLOW[key] : undefined;
    // A kind with no border of a person's own: what is never off has none in Glow.
    for (const group of NEVER_OFF_GROUPS) {
      const border = held(group, "borderStyle");
      if (border === undefined || border === null) for (const key of Object.keys(GLOW)) set(group, key, look === "glow" ? null : undefined);
    }
  }
  const ours = layout !== "standard" ? { arrange: arrangeOf(layout) }
    : worn.layout !== undefined || layoutOf(whole.arrange) === "standard" ? { arrange: undefined } : {};
  return { page: { ...effects, ...edge, ...ours }, kinds: next };
}

/** The document in the look: its layers, and every tile of the page. The very
 * document when the page wears it already. `document` is as the library has it. */
export function withPageLook(document: WatchPagesDocument, pageId: string, look: PageLook, states: States): WatchPagesDocument {
  const page = findWatchPage(document, pageId);
  if (page === undefined || !Array.isArray(page.items) || !Array.isArray(document.pages) || isSmartWatchPage(page)) return document;
  const next = withPageLayers(page, lookLayers(page, look), LOOK_KEYS, (tile, stored) => lookedTile(tile, look, page, states, stored));
  // A page that wears it already may still hold a default in fewer words.
  const same = JSON.stringify(next[PAGE_STYLES_KEY]) === JSON.stringify(page[PAGE_STYLES_KEY]) && pageLookChanges(page, look, states).length === 0;
  const made = same || JSON.stringify(next) === JSON.stringify(page) ? document : { ...document, pages: document.pages.map((p: unknown) => (p === page ? next : p)) };
  return (page.useGradientColors === true) === (look === "color") ? made : setWatchPageGradientColors(made, pageId, look === "color");
}

/** Each tile of a page as it is shown, and as the library has it. */
function pairs(page: WatchPage): { shown: WatchPageTile; stored: WatchPageTile }[] {
  const shown = watchPageTiles(resolvePageStyles(page));
  return watchPageTiles(page).map((stored, i) => ({ stored, shown: shown[i]! }));
}

/** The ids of the tiles a look would change. `page` is one as the library has it. */
export function pageLookChanges(page: WatchPage, look: PageLook, states: States): string[] {
  const recolored = (page.useGradientColors === true) !== (look === "color");
  return pairs(page).flatMap(({ shown, stored }) =>
    (typeof shown.id === "string" && (recolored || lookedTile(shown, look, page, states, stored) !== shown) ? [shown.id] : []));
}

/** The look the page wears, or undefined for a mix of its own. Buttons is what
 * a plain page is: every other one needs a tile that shows it. `page` is one as
 * the library has it. */
export function pageLookOf(page: WatchPage, states: States): PageLook | undefined {
  const wears = (look: PageLook) => pageLookChanges(page, look, states).length === 0 && (page.useGradientColors === true) === (look === "color");
  if (wears("color")) return "color";
  const tiles = pairs(page).map(({ shown }) => shown);
  const worn = wornBy(page);
  if (tiles.some((t) => readyLookOf(t.arrange)?.id === "text") && wears("calm")) return "calm";
  if (worn.layout === "bigicon" && wears("big")) return "big";
  if (worn.layout === "left" && wears("cards")) return "cards";
  if (worn.glow && wears("glow")) return "glow";
  if (tiles.some((t) => LEVEL_KINDS.has(tileKind(tileEntityId(t))) && watchTileControl(t) === "slider") && wears("sliders")) return "sliders";
  return wears("buttons") ? "buttons" : undefined;
}
