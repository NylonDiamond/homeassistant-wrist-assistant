// The looks of a whole page, in the page bar: Standard, Cards, Big, Glow and
// Calm, and Color for a page that has it already (`pageLooksOffered`). Each is
// a handful of the tiles' settings kept in the page's layers (`page-styles.ts`),
// one undo step, so a tile added later wears the look too, and every one of them
// can be changed on a tile after.
//
//              layout                                       besides
//   Standard   the tiles' own                               solid colors
//   Cards      icon on top, words at the foot               solid colors
//   Big        big icons to press, big numbers to read      solid colors
//   Glow       another look's goes, a person's stays        a lit edge on what is on
//   Color      another look's goes, a person's stays        gradient colors
//   Calm       text only, no icon                           no effects
//
// Standard, Cards, Big and Calm are a layout, so they lay out every tile of the
// page, one a person laid out too: a look that left those alone changed nothing
// to see on a page where all lights had a layout. Undo and the page's earlier
// versions bring a layout back.
//
// What the lights, fans and shades of the page are under the finger, buttons or
// sliders (`withPageControl`), is no look: it stands beside them, and either one
// goes with every look.

import { arrangeOffered } from "./arrange-model.js";
import { type ReadyLook, readyLookOf, tileWithReadyLook } from "./arrange-looks.js";
import { findWatchPage } from "./edit.js";
import { isLiveTile } from "./live-tiles.js";
import { type WatchPage, type WatchPageTile, type WatchPagesDocument, isJsonObject, isSmartWatchPage, tileEntityId, tileKind, watchPageTiles } from "./model.js";
import { setWatchPageGradientColors } from "./page-settings-model.js";
import { type LayerValues, PAGE_STYLE_KEYS, PAGE_STYLES_KEY, resolvePageStyles, styleLevelOf, tileOwnKeys, tileStyleGroup, withPageLayers, withStyleBundles } from "./page-styles.js";
import { watchTileControl } from "./tile-control-model.js";

export type PageLook = "standard" | "cards" | "big" | "glow" | "color" | "calm";
/** What the page's lights, fans and shades are under the finger. */
export type PageControl = "button" | "slider";

/** Every look a page can wear, in the order the bar shows them. */
export const PAGE_LOOKS: readonly { id: PageLook; label: string; title: string }[] = [
  { id: "standard", label: "Standard", title: "Every tile as it comes" },
  { id: "cards", label: "Cards", title: "Icon on top, words at the bottom left" },
  { id: "big", label: "Big", title: "Big icons to press, big numbers to read" },
  { id: "glow", label: "Glow", title: "A lit edge on what is on" },
  { id: "color", label: "Color", title: "Tiles in gradient colors" },
  { id: "calm", label: "Calm", title: "Text only, no icons, no effects" },
];

/** The two controls, in the order the bar shows them. */
export const PAGE_CONTROLS: readonly { id: PageControl; label: string; title: string }[] = [
  { id: "button", label: "Buttons", title: "A tap turns it on or off" },
  { id: "slider", label: "Sliders", title: "Hold a tile and slide up or down for its level, where the tile is big enough" },
];

/** The looks to offer for a page that wears `worn`. The devices draw a tile as
 * glass in one color, a gradient's first, so Color would change nothing to see.
 * A page that has it already says so. The iPhone's editor offers the same. */
export function pageLooksOffered(worn: PageLook | undefined): readonly (typeof PAGE_LOOKS)[number][] {
  return PAGE_LOOKS.filter((look) => look.id !== "color" || worn === "color");
}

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
const LOOK_KEYS = ["arrange", "borderStyle", ...EFFECTS] as const;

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

/** The looks that are a layout: they take the place of any other. */
const LAYS_OUT: ReadonlySet<PageLook> = new Set<PageLook>(["standard", "cards", "big", "calm"]);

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

/** One tile as the page's control has it, or the very tile when it changes
 * nothing. A light too small for a slider, or one that cannot be dimmed, is
 * asked for a slider too: the devices draw it as a button, and it is one once it
 * has the room. A tile with up and down buttons keeps them. */
function controlledTile(tile: WatchPageTile, control: PageControl): WatchPageTile {
  if (!LEVEL_KINDS.has(tileKind(tileEntityId(tile))) || tileStyleGroup(tile) === undefined) return tile;
  const now = watchTileControl(tile);
  return now === "button" || now === "slider" ? withControl(tile, control) : tile;
}

/** One tile in a page look, or the very tile when it changes nothing. */
function lookedTile(tile: WatchPageTile, look: PageLook, page: WatchPage, stored: WatchPageTile): WatchPageTile {
  const group = tileStyleGroup(tile);
  // A header, a template, a camera's picture and a live tile follow no look.
  if (group === undefined || isLiveTile(tile)) return tile;
  const worn = wornBy(page);
  let out = tile;
  if (arrangeOffered(tile)) {
    const now = readyLookOf(tile.arrange)?.id;
    const from = styleLevelOf(stored, page, "arrange");
    const looks = LAYS_OUT.has(look) || (!tileOwnKeys(stored).includes("arrange") && (now === "standard" || now === "text"
      || (from === "page" && now !== undefined && now === worn.layout)
      || (now === "big" && worn.layout === "bigicon" && from === "kind" && isRead(group))));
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
 * In a look that is no layout, one a person gave a whole kind stays. */
function lookLayers(page: WatchPage, look: PageLook): LayerValues {
  const styles = isJsonObject(page[PAGE_STYLES_KEY]) ? page[PAGE_STYLES_KEY] : {};
  const kinds = isJsonObject(styles.kinds) ? styles.kinds : {};
  const next: Record<string, Record<string, unknown>> = {};
  const set = (group: string, key: string, value: unknown) => { next[group] = { ...next[group], [key]: value }; };
  const held = (group: string, key: string): unknown => (isJsonObject(kinds[group]) ? kinds[group][key] : undefined);
  const worn = wornBy(page);
  const arrangeOf = (layout: ReadyLook): unknown => tileWithReadyLook({} as WatchPageTile, layout).arrange ?? null;
  const layoutOf = (value: unknown) => readyLookOf(value ?? undefined)?.id;
  /** Whether a kind's layout goes: any in a look that is one, else one a look
   * gave it. */
  const looks = (group: string): boolean => {
    if (LAYS_OUT.has(look)) return true;
    const layout = layoutOf(held(group, "arrange"));
    return layout === "standard" || layout === "text" || (layout === "big" && worn.layout === "bigicon" && isRead(group));
  };
  // Those kinds follow the page again.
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
    : LAYS_OUT.has(look) || worn.layout !== undefined || layoutOf(whole.arrange) === "standard" ? { arrange: undefined } : {};
  return { page: { ...effects, ...edge, ...ours }, kinds: next };
}

/** The document in the look: its layers, and every tile of the page. The very
 * document when the page wears it already. `document` is as the library has it. */
export function withPageLook(document: WatchPagesDocument, pageId: string, look: PageLook): WatchPagesDocument {
  const page = findWatchPage(document, pageId);
  if (page === undefined || !Array.isArray(page.items) || !Array.isArray(document.pages) || isSmartWatchPage(page)) return document;
  const next = withPageLayers(page, lookLayers(page, look), LOOK_KEYS, (tile, stored) => lookedTile(tile, look, page, stored));
  // A page that wears it already may still hold a default in fewer words.
  const same = JSON.stringify(next[PAGE_STYLES_KEY]) === JSON.stringify(page[PAGE_STYLES_KEY]) && pageLookChanges(page, look).length === 0;
  const made = same || JSON.stringify(next) === JSON.stringify(page) ? document : { ...document, pages: document.pages.map((p: unknown) => (p === page ? next : p)) };
  return (page.useGradientColors === true) === (look === "color") ? made : setWatchPageGradientColors(made, pageId, look === "color");
}

/** Each tile of a page as it is shown, and as the library has it. */
function pairs(page: WatchPage): { shown: WatchPageTile; stored: WatchPageTile }[] {
  const shown = watchPageTiles(resolvePageStyles(page));
  return watchPageTiles(page).map((stored, i) => ({ stored, shown: shown[i]! }));
}

/** The ids of the tiles a look would change. `page` is one as the library has it. */
export function pageLookChanges(page: WatchPage, look: PageLook): string[] {
  const recolored = (page.useGradientColors === true) !== (look === "color");
  return pairs(page).flatMap(({ shown, stored }) =>
    (typeof shown.id === "string" && (recolored || lookedTile(shown, look, page, stored) !== shown) ? [shown.id] : []));
}

/** The look the page wears, or undefined for a mix of its own. Standard is what
 * a plain page is: every other one needs a tile that shows it. `page` is one as
 * the library has it. */
export function pageLookOf(page: WatchPage): PageLook | undefined {
  const wears = (look: PageLook) => pageLookChanges(page, look).length === 0 && (page.useGradientColors === true) === (look === "color");
  if (wears("color")) return "color";
  const tiles = pairs(page).map(({ shown }) => shown);
  const worn = wornBy(page);
  if (tiles.some((t) => readyLookOf(t.arrange)?.id === "text") && wears("calm")) return "calm";
  if (worn.layout === "bigicon" && wears("big")) return "big";
  if (worn.layout === "left" && wears("cards")) return "cards";
  if (worn.glow && wears("glow")) return "glow";
  return wears("standard") ? "standard" : undefined;
}

// ── buttons or sliders ───────────────────────────────────────────────────

/** The tiles that can be either, as they are shown. */
const leveled = (page: WatchPage): WatchPageTile[] => pairs(page).map(({ shown }) => shown)
  .filter((tile) => controlledTile(tile, "button") !== tile || controlledTile(tile, "slider") !== tile);

/** Whether a page has a light, a fan or a shade that can be either. */
export const pageHasControls = (page: WatchPage): boolean => leveled(page).length > 0;

/** What the page's lights, fans and shades are, or undefined for some of each. */
export function pageControlOf(page: WatchPage): PageControl | undefined {
  const all = new Set(leveled(page).map((tile) => (watchTileControl(tile) === "slider" ? "slider" : "button") as PageControl));
  return all.size === 1 ? [...all][0] : undefined;
}

/** The ids of the tiles a control would change. */
export const pageControlChanges = (page: WatchPage, control: PageControl): string[] => pairs(page)
  .flatMap(({ shown }) => (typeof shown.id === "string" && controlledTile(shown, control) !== shown ? [shown.id] : []));

/** The document with the page's lights, fans and shades as buttons or sliders,
 * and those added later too. The very document when they are. */
export function withPageControl(document: WatchPagesDocument, pageId: string, control: PageControl): WatchPagesDocument {
  const page = findWatchPage(document, pageId);
  if (page === undefined || !Array.isArray(page.items) || !Array.isArray(document.pages) || isSmartWatchPage(page)) return document;
  const styles = isJsonObject(page[PAGE_STYLES_KEY]) ? page[PAGE_STYLES_KEY] : {};
  const kinds = isJsonObject(styles.kinds) ? styles.kinds : {};
  const layers: Record<string, Record<string, unknown>> = {};
  for (const group of LEVEL_GROUPS) {
    const now = (isJsonObject(kinds[group]) ? kinds[group].tileControl : undefined) ?? "button";
    if (now === "button" || now === "slider") layers[group] = { tileControl: control === "slider" ? "slider" : undefined };
  }
  const next = withPageLayers(page, { page: {}, kinds: layers }, ["tileControl"], (tile) => controlledTile(tile, control));
  return JSON.stringify(next) === JSON.stringify(page) ? document : { ...document, pages: document.pages.map((p: unknown) => (p === page ? next : p)) };
}
