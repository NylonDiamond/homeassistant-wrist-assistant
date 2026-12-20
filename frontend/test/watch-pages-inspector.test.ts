// The page editor's inspector column, the side card of Jesse's pick A
// (2026-12-17): for a tile, the head (Back to page with the changed count and
// Reset all, the tile drawn small, its Name and Show on, then what it
// controls), then every setting at once in one list (2026-12-19): the kind's
// own section for a kind with settings, Tap, the Look cards by the part of the
// tile, Quick menu and Hold and slide, and a foot with the actions.
// With no tile selected, the page's own view in one column: a start card with
// Add a tile, the switcher's one line, then the sections that each open their
// card in place (Devices, Colors and background, and an auto or map page's
// own) and Delete page.
// The editor holds the page in the library, its only mode.
//
// No DOM: the element's `renderInspector` is drawn to its Lit template and
// read as text, and its buttons are pressed by calling the handler the
// template holds for them.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { OwnerSummary, WatchConfigRecord } from "../src/ha-api.js";
import { SECTION_COLOR } from "../src/kinds.js";
import { uiIcon } from "../src/ui-icons.js";
import type { TileSettingsHost } from "../src/watch-pages/editor-host.js";
import { FOLD_STORE_KEY } from "../src/watch-pages/fold-memory.js";
import { libraryDraftKey } from "../src/library/item-mode.js";
import { forgetWatchPagesDraft, takeWatchPagesRecord } from "../src/watch-pages/kept.js";
import type { WatchPage, WatchPageTile, WatchPagesDocument } from "../src/watch-pages/model.js";
import { WATCH_PAGE_CHIP_COLOR, watchPageSectionChanged } from "../src/watch-pages/page-settings.js";
import { resetWatchPage } from "../src/watch-pages/page-settings-model.js";
import { SMART_SECTION_BADGE } from "../src/watch-pages/smart-settings.js";
import { watchPageSwitcherChanged } from "../src/watch-pages/switcher-settings.js";
import { watchThemeDisplayName } from "../src/watch-pages/tile-new.js";
import { openTileFoldOf, watchTileSectionChanged } from "../src/watch-pages/tile-settings.js";
import {
  WATCH_NAME_BADGE,
  WATCH_TILE_SECTION_BADGES,
  WATCH_TILE_SETTINGS_SECTION_TITLES,
  type WatchTileSettingsSection,
  watchTileKindColor,
} from "../src/watch-pages/tile-settings-options.js";
import "../src/watch-pages/page-editor.js";

// The views ask for the focused field (`document.activeElement`); Node has
// no document.
(globalThis as { document?: unknown }).document ??= { activeElement: null };
(globalThis as { HTMLElement?: unknown }).HTMLElement ??= class {};
(globalThis as { HTMLInputElement?: unknown }).HTMLInputElement ??= class {};

// ── reading templates ────────────────────────────────────────────────────

interface Tpl {
  strings: readonly string[];
  values: unknown[];
}

function isTpl(node: unknown): node is Tpl {
  return typeof node === "object" && node !== null && "strings" in node && "values" in node;
}

/** A template flattened to its markup, values in place (a bound attribute
 * comes out unquoted). */
function flat(node: unknown): string {
  if (node === undefined || node === null || typeof node === "symbol") return "";
  if (Array.isArray(node)) return node.map(flat).join("");
  if (isTpl(node)) return node.strings.map((s, i) => s + (i < node.values.length ? flat(node.values[i]) : "")).join("");
  if (typeof node === "function" || typeof node === "object") return "";
  return String(node);
}

function templates(node: unknown, out: Tpl[] = []): Tpl[] {
  if (Array.isArray(node)) for (const n of node) templates(n, out);
  else if (isTpl(node)) {
    out.push(node);
    for (const v of node.values) templates(v, out);
  }
  return out;
}

/** The `@click` handler of the smallest template whose text holds `marker`
 * and binds a click itself. */
function click(root: unknown, marker: string): void {
  const found = templates(root)
    .map((t) => {
      let text = "";
      let fn: unknown;
      t.strings.forEach((s, i) => {
        text += s;
        if (i >= t.values.length) return;
        const v = t.values[i];
        if (typeof v === "function" && s.trimEnd().endsWith("@click=")) fn ??= v;
        text += flat(v);
      });
      return { text, fn };
    })
    .filter((c) => c.text.includes(marker) && c.fn !== undefined)
    .sort((a, b) => a.text.length - b.text.length);
  if (found.length === 0) throw new Error(`no @click handler near ${marker}`);
  (found[0]!.fn as (e: unknown) => void)({ currentTarget: null, stopPropagation() {} });
}

/** The section cards of a markup, each from its opening tag on. */
function cards(text: string): string[] {
  return text.split(/(?=<section class=")/).filter((c) => c.startsWith(`<section class="`));
}

/** The one card whose title is `title`: a folding card's (`<h4>`) or a card
 * of the page's view (`<h4 class="ts-grp-t">`). */
function card(text: string, title: string): string {
  const found = cards(text).filter((c) => c.includes(`<h4>${title}<`) || c.includes(`<h4 class="ts-grp-t">${title}<`));
  if (found.length !== 1) throw new Error(`${found.length} cards titled ${title}`);
  return found[0]!;
}

/** The section titles of a markup, in order. */
const titles = (part: string) => [...part.matchAll(/<h4>([^<]+)/g)].map((m) => m[1]);

/** The cards' titles of the page's view, in order: the folding cards' and
 * the plain cards'. */
const pageTitles = (part: string) => [...part.matchAll(/<h4(?: class="ts-grp-t")?>([^<]+)/g)].map((m) => m[1]);

/** The tile inspector's cards' titles, in order. */
const groupTitles = (text: string) => [...text.matchAll(/class="ts-grp-t">([^<]+)/g)].map((m) => m[1]);

/** One card of the tile inspector (`ts-grp`, to the next card) or one run
 * (`ts-run`, to the next run, card or Look card). */
function group(text: string, id: string): string {
  const found = new RegExp(`<section class="ts-(grp|run)[^"]*" data-group="?${id}"? `).exec(text);
  if (found === null) throw new Error(`no ${id} group`);
  const stop = found[1] === "grp" ? /<section class="ts-grp[ "]/g : /<section class="ts-(?:grp|run)[ "]|<section class=ts-part /g;
  stop.lastIndex = found.index + 1;
  const next = stop.exec(text);
  return text.slice(found.index, next === null ? undefined : next.index);
}

/** The large rows' titles (`<div class="ts-top-lab">`) of a markup, in order. */
const topLabels = (part: string) => [...part.matchAll(/<div class="ts-top-lab">(?:<[^>]*>)*?<span>([^<]+)<\/span><\/div>/g)].map((m) => m[1]);

/** One row of the Look's cards, to the next row or card. */
function onRow(text: string, id: string): string {
  const at = text.indexOf(`data-row=${id} `);
  if (at < 0) throw new Error(`no ${id} row`);
  const ends = [text.indexOf(`<div class="ts-row `, at), text.indexOf(`<section class=ts-part `, at)].filter((i) => i >= 0);
  return text.slice(at, ends.length === 0 ? undefined : Math.min(...ends));
}

/** The editor's style sheet as one line. */
function editorCss(): string {
  const sheet = (s: unknown): string => (Array.isArray(s) ? s.map(sheet).join("\n") : String((s as { cssText?: string } | undefined)?.cssText ?? ""));
  return sheet((customElements.get("wa-page-editor") as unknown as { styles: unknown }).styles).replace(/\s+/g, " ");
}

const swatch = (icon: Parameters<typeof uiIcon>[0]) => `<span class="swatch">${flat(uiIcon(icon))}</span>`;

// ── the editor ───────────────────────────────────────────────────────────

const PAGE = "C3A0E000-0000-4000-8000-0000000000B1";
const DIMMER = "C3A0E000-0000-4000-8000-0000000000C1";
const SPACER = "C3A0E000-0000-4000-8000-0000000000C2";

/** A light tile as the iPhone app saves one: most keys at their defaults. */
const DIMMER_TILE: WatchPageTile = {
  id: DIMMER, entityId: "light.smart_plug_dimmer", gridCol: 0, gridRow: 0, colSpan: 6, rowSpan: 4,
  customLabel: "Smart Plug Dimmer", showLabel: true, labelShadow: true, labelFontWeight: "light",
  iconShadow: false, iconTapAnimation: "replace",
};

const SPACER_TILE: WatchPageTile = { id: SPACER, entityId: `spacer.${SPACER}`, gridCol: 6, gridRow: 0, colSpan: 6, rowSpan: 2, showLabel: false };

function hallPage(extra: Record<string, unknown> = {}): WatchPage {
  return {
    id: PAGE, name: "Hall", items: [DIMMER_TILE, SPACER_TILE], groups: [],
    themeOverride: "neonLagoon", useGradientColors: false, hideFromSwitcher: false, ...extra,
  } as WatchPage;
}

function smartHall(): WatchPage {
  return {
    id: PAGE, name: "Hall", items: [], groups: [],
    dynamicConfig: {
      liveUpdates: false, pullToRefresh: true, refreshOnAppear: false, sortOrder: "domain",
      tileColSpan: 4, tileRowSpan: 3, tileShowLabel: true,
      rules: [{ id: "11111111-0000-4000-8000-000000000001", domain: "light", mode: "all", entityIds: [], header: "label", headerLabel: "Lights" }],
    },
  } as WatchPage;
}

const STATES = {
  "light.smart_plug_dimmer": { entity_id: "light.smart_plug_dimmer", state: "on", attributes: { friendly_name: "Smart Plug Dimmer" } },
};

/** The buttons of the page bar over the stage. */
type PageTrayId = "theme" | "background" | "title" | "more";

type Editor = Record<string, unknown> & {
  renderInspector(page: WatchPage, tile: WatchPageTile | undefined, pages: readonly WatchPage[]): unknown;
  onKeyDown(e: unknown): void;
  tileSettingsHost(page: WatchPage, tile: WatchPageTile): TileSettingsHost | undefined;
  currentPage(): WatchPage | undefined;
  renderPageBar(page: WatchPage, settings: readonly unknown[]): unknown;
  renderPageTray(page: WatchPage, host: unknown, tray: PageTrayId, settings: readonly unknown[]): unknown;
  editorHost(page: WatchPage): unknown;
  pageTray?: PageTrayId;
  refuseGesture(reason: string): void;
  selectedTileId?: string;
  inspectorCols: number;
  uiState: Map<string, unknown>;
};

let watchSeq = 0;

/** A page editor holding `page` in the library, previewed on a watch, with
 * a host to edit through: Home Assistant's states, and a record and draft
 * of its own. */
function editor(page: WatchPage, selectedTile?: string): Editor {
  const Ctor = customElements.get("wa-page-editor") as unknown as new () => Editor;
  const el = new Ctor();
  const watchId = `inspector-test-${++watchSeq}`;
  const document = { schemaVersion: 1, pages: [page] } as unknown as WatchPagesDocument;
  el.owners = [{ owner_watch_id: watchId, device_name: "Apple Watch", device_kind: "watch", paired_iphone_name: null } as unknown as OwnerSummary];
  const ref = { kind: "pages" as const, id: PAGE };
  el.libraryItem = ref;
  el.openedItem = ref;
  el.watchId = watchId;
  el.record = {
    kind: "pages", revision: 7, hash: null, updated_at: "2026-10-03T11:55:00Z", updated_by: "panel",
    delivered_revision: 7, delivered_at: null, document: document as unknown as Record<string, unknown>,
  } as WatchConfigRecord;
  forgetWatchPagesDraft(libraryDraftKey(ref));
  takeWatchPagesRecord(libraryDraftKey(ref), document, 7);
  el.hass = { states: STATES, entities: {} };
  el.selectedPageId = PAGE;
  el.selectedTileId = selectedTile;
  // Not connected: the selection's blur reads the render root.
  el.renderRoot = { activeElement: null, querySelector: () => null };
  return el;
}

/** The inspector as drawn now, for the selected tile or the page. */
function inspector(el: Editor): unknown {
  const page = el.currentPage()!;
  const tile = el.selectedTileId === undefined ? undefined : (page.items as WatchPageTile[]).find((t) => t.id === el.selectedTileId);
  return el.renderInspector(page, tile, [page]);
}

/** The inspector's markup as drawn now. */
const drawn = (el: Editor) => flat(inspector(el));

/** One section of the tile's list (`fit-folds.ts`), from its own tag to the
 * next section's. */
function tileFold(text: string, key: string): string {
  const at = text.indexOf(`data-fit=tile-fold:${key} `);
  if (at < 0) throw new Error(`no ${key} section`);
  const from = text.lastIndexOf("<section class=ff", at);
  const next = text.indexOf("<section class=ff ", at);
  return text.slice(from, next < 0 ? undefined : next);
}

/** The tile's sections, in order. */
const tileFolds = (text: string) => [...text.matchAll(/data-fit=tile-fold:(\w+) /g)].map((m) => m[1]);

/** A section's head (`fit-folds.ts`): its opening tag to the end of its button. */
function foldHead(text: string, key: string): string {
  const at = text.indexOf(`data-fit=${key} `);
  if (at < 0) throw new Error(`no ${key} section`);
  return text.slice(at, text.indexOf("</button>", at));
}

/** The Look's cards (`ts-part`), as [card, whether it wears the dot]. */
const partCards = (text: string) => [...text.matchAll(/<section class=ts-part(?: full)? data-p=(\w+) [^>]*>\s*<h4 class="ts-part-h"><span class="ts-dia"[^>]*><\/span><span>[^<]+<\/span>(<i class="ts-dot")?/g)].map((m) => [m[1], m[2] !== undefined] as const);

/** One Look card, to the next card or the end of the Look. */
function partCard(text: string, id: string): string {
  const at = text.indexOf(`data-p=${id} aria-label=`);
  if (at < 0) throw new Error(`no ${id} card`);
  const from = text.lastIndexOf("<section class=ts-part", at);
  const next = text.indexOf("<section class=ts-part", at);
  return text.slice(from, next < 0 ? text.indexOf("</div></section>", at) : next);
}

/** One row of What it does (Quick menu, Hold and slide): from its tag to
 * the end of its Edit button. */
function doesRow(text: string, id: "quick" | "slide"): string {
  const at = text.indexOf(`data-does=${id}>`);
  if (at < 0) throw new Error(`no ${id} row`);
  return text.slice(at, text.indexOf("</button>", at));
}

/** The page bar over the stage as drawn now, its open tray under it. */
const pageBar = (el: Editor) => el.renderPageBar(el.currentPage()!, []);

/** What one button of the page bar opens. */
function tray(el: Editor, id: PageTrayId): string {
  const page = el.currentPage()!;
  return flat(el.renderPageTray(page, el.editorHost(page), id, []));
}

/** The page bar's buttons that wear the changed dot. */
const barDots = (el: Editor) => [...flat(pageBar(el)).matchAll(/data-tray=(\w+)[^>]*>\s*(?:<span class="pb-l">[^<]+<\/span>)?<span class="pb-v">(?:<i class="ff-sw"[^>]*><\/i>)?[^<]*<\/span><i class="ff-dot" title="Not the default" aria-label="changed"><\/i>/g)].map((m) => m[1]);

/** Open the switcher's own rows, as a click on its line would. */
function openSwitcher(el: Editor): Editor {
  el.uiState.set(`pe-switcher-open:${PAGE.toUpperCase()}`, true);
  return el;
}

function memoryStorage() {
  const data: Record<string, string> = {};
  return {
    data,
    getItem: (key: string) => (Object.hasOwn(data, key) ? data[key]! : null),
    setItem: (key: string, value: string) => { data[key] = String(value); },
    removeItem: (key: string) => { delete data[key]; },
  };
}

let storage: ReturnType<typeof memoryStorage>;
beforeEach(() => {
  storage = memoryStorage();
  vi.stubGlobal("localStorage", storage);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

// ── the head ─────────────────────────────────────────────────────────────

describe("the breadcrumb", () => {
  it("has no way back in the tile's head: a line says which tile it is, and the changed count leads the strip, the tile's name in the box after it", () => {
    const text = flat(inspector(editor(hallPage(), DIMMER)));
    // No breadcrumb head over a tile: the first line says which tile it is.
    expect(text).not.toContain(`<div class="insp-head">`);
    expect(text).toMatch(/<div class="pe-tile-top">\s*<span class="pe-tile-kick">Tile<\/span>\s*<b class="pe-tile-name">Smart Plug Dimmer<\/b>\s*<span class="pe-tile-of">1 of 2<\/span>/);
    const strip = text.slice(text.indexOf(`<div class="pe-strip">`), text.indexOf(`<section class="ts-sec ts-top-part" data-part=entity`));
    expect(strip).toMatch(/<div class="ts-head-path">\s*<div class="ts-head-changed">/);
    expect(strip.indexOf(`class="ts-head-path"`)).toBeLessThan(strip.indexOf(`aria-label="Name"`));
    // The right side is always the tile's: nothing leads back to a page view.
    for (const gone of ["pe-path-back", "Back to page", "Show the page", "pe-back"]) expect(text, gone).not.toContain(gone);
  });

  it("hides plain help until the bar's Help is on, with no Help of the inspector's own", () => {
    const el = editor(hallPage(), DIMMER);
    expect(flat(inspector(el))).toContain(`<div class="insp-body pe-tile-body" data-help=off>`);
    for (const tile of [DIMMER, undefined]) expect(flat(inspector(editor(hallPage(), tile)))).not.toContain(">Help<");
    el.helpOn = true;
    expect(flat(inspector(el))).toContain(`<div class="insp-body pe-tile-body" data-help=on>`);
  });

  it("says to click a tile while none is picked, with none of the page's settings on the right", () => {
    const el = editor(hallPage(), DIMMER);
    el.selectedTileId = undefined;
    const text = flat(inspector(el));
    expect(text).not.toContain(`<div class="insp-head">`);
    expect(text).toContain(`<h3 class="pe-pick-h">Click a tile to edit it</h3>`);
    for (const gone of ["<h2>Page settings</h2>", `class="tile-list"`, `class="field pe-page-name"`, "pe-back", "pe-path-back", "Colors and background"]) expect(text, gone).not.toContain(gone);
  });

  it("has no Page | Tile switch and no tabs: the page's settings show while no tile is selected, and a tile's settings are one list", () => {
    for (const tile of [DIMMER, undefined]) {
      const text = flat(inspector(editor(hallPage(), tile)));
      expect(text).not.toContain("insp-tabs");
      expect(text).not.toContain(`role="tab"`);
      expect(text).not.toContain(`role="tablist"`);
      expect(text).not.toContain(`class="ts-tabs"`);
      if (tile === undefined) continue;
      expect(text).toContain(`<div class="ts-tab-panel" data-tab="all">`);
      expect(text).toContain(`<div class="ff-wrap ts-folds" data-fit-ctx=tile:${DIMMER} data-fit-all=1>`);
      expect(tileFolds(text)).toEqual(["tap", "look"]);
    }
  });

  it("gives each family of tile its own chip color, grey for the rest", () => {
    expect(watchTileKindColor("light")).not.toBe(watchTileKindColor("switch"));
    expect(watchTileKindColor("script")).toBe(watchTileKindColor("automation"));
    expect(watchTileKindColor("page")).toBe(watchTileKindColor("cover"));
    expect(watchTileKindColor("vacuum")).toBe(watchTileKindColor("webhook_inbox"));
  });
});

describe("Collapse all", () => {
  it("keeps the column's width apart from the sections, which stay as the person left them at any width", () => {
    const el = editor(hallPage(), DIMMER) as Editor & { inspectorColumnStyle(): string };
    el.inspectorWidth = 395;
    el.hostWidth = 1100;
    const standard = el.inspectorColumnStyle();
    expect(standard).toContain("395px");
    click(inspector(el), "data-fit=tile-fold:tap ");
    expect(el.uiState.get("tile-fold:tap")).toBe(true);
    // From 1200 a tile's settings take about half of the editor, a little
    // more as it grows, and from 2000 half.
    el.hostWidth = 1920;
    expect(el.inspectorColumnStyle()).toContain("--pe-insp-col:1075px");
    el.hostWidth = 2000;
    expect(el.inspectorColumnStyle()).toContain("--pe-insp-col:1000px");
    el.hostWidth = 3750;
    expect(el.inspectorColumnStyle()).toContain("--pe-insp-col:1875px");
    expect(foldHead(drawn(el), "tile-fold:tap")).toContain("aria-expanded=true");
    expect(doesRow(drawn(el), "slide")).toContain("aria-expanded=false");
    // A width dragged on a wide screen is the wide screen's alone.
    el.wideInspectorWidth = 1350;
    el.hostWidth = 1100;
    expect(el.inspectorColumnStyle()).toBe(standard);
    el.hostWidth = 3750;
    expect(el.inspectorColumnStyle()).toContain("--pe-insp-col:1350px");
    openTileFoldOf(el.uiState, "action");
    expect(doesRow(drawn(el), "slide")).toContain("aria-expanded=true");
  });

  it("opens the sections the column's fit opened, keeps a click, and reveals direct jumps", () => {
    const el = editor(hallPage(), DIMMER);
    const expanded = (key: string) => foldHead(drawn(el), `tile-fold:${key}`);
    // Nothing measured yet (no column here): both sections shut, each under
    // a head of its own.
    for (const key of ["tap", "look"]) expect(expanded(key), key).toContain("aria-expanded=false");
    expect(tileFold(drawn(el), "look")).toMatch(/^<section class=ff wide data-fit=tile-fold:look /);
    el.uiState.set("fit-folds:auto", new Set(["tile-fold:tap"]));
    expect(expanded("tap")).toContain("aria-expanded=true");
    expect(expanded("look")).toContain("aria-expanded=false");
    click(inspector(el), "data-fit=tile-fold:tap ");
    expect(el.uiState.get("tile-fold:tap")).toBe(false);
    expect(expanded("tap")).toContain("aria-expanded=false");
    // A jump to a part opens its section, even one the person shut, and Hold
    // and slide's own editor under its row.
    for (const part of ["visibility", "action"] as const) openTileFoldOf(el.uiState, part);
    expect(expanded("tap")).toContain("aria-expanded=true");
    expect(doesRow(drawn(el), "slide")).toContain("aria-expanded=true");
    expect(doesRow(drawn(el), "quick")).toContain("aria-expanded=false");
    expect(expanded("look")).toContain("aria-expanded=false");
  });

  it("draws every part's controls whatever the fold memory holds, Hold and slide's under its own row", () => {
    storage.data[FOLD_STORE_KEY] = JSON.stringify({ "tile-settings:text": false, "tile-settings:icon": false, "tile-settings:border": false, "tile-settings:action": false });
    const el = editor(hallPage(), DIMMER);
    let text = drawn(el);
    expect(text).not.toContain("Collapse all");
    expect(text).not.toContain("Expand all");
    expect(text).not.toContain(`class="chev"`);
    expect(text).not.toContain("data-open=");
    // Hold and slide waits as a row of What it does, its pad not drawn, and
    // opens under the row on a click.
    expect(doesRow(text, "slide")).toContain("aria-expanded=false");
    expect(text).not.toContain(`data-group="slide"`);
    expect(el.uiState.get("tile-fold:slide")).toBeUndefined();
    click(inspector(el), "data-does=slide>");
    expect(el.uiState.get("tile-fold:slide")).toBe(true);
    expect(doesRow(drawn(el), "slide")).toContain(`aria-expanded=true`);
    expect(group(drawn(el), "slide")).toContain(`<div class="ts-pad" role="group" aria-label="Hold and slide directions">`);
    click(inspector(el), "data-does=slide>");
    expect(el.uiState.get("tile-fold:slide")).toBe(false);
    expect(drawn(el)).not.toContain(`data-group="slide"`);
    // Every row and part of the Look draws its controls, the background's
    // and the border's in the Tile card.
    text = drawn(el);
    const name = onRow(text, "name");
    expect(name).toContain("Show the name on the tile");
    expect(name).toContain("aria-label=Weight");
    expect(name).toContain("Font size");
    expect(onRow(text, "icon")).toContain("Icon size");
    expect(partCard(text, "tile")).toContain("id=ts-body-border");
  });

  it("is gone from the page's view: the right side holds no page settings, and the page bar's buttons open them, whatever the fold memory holds", () => {
    storage.data[FOLD_STORE_KEY] = JSON.stringify({ "page-settings:devices": false, "page-settings:look": false, "page-settings:switcher": false, "page-settings:watch": false });
    const el = editor(hallPage());
    const side = flat(inspector(el));
    for (const gone of [`class="tile-list"`, "pe-page-row:", "Collapse all", "Expand all", `<div class="insp-head">`, "ps-body-", "pe-pg-devs", "sw-line"]) expect(side, gone).not.toContain(gone);
    // The bar: one button for each, all shut until one is pressed.
    const buttons = () => [...flat(pageBar(el)).matchAll(/<button type="button" class=(pb-btn(?: on)?) data-tray=(\w+)\s+aria-expanded=(\w+)/g)].map((m) => [m[2], m[1], m[3]]);
    expect(buttons()).toEqual([["theme", "pb-btn", "false"], ["background", "pb-btn", "false"], ["title", "pb-btn", "false"], ["more", "pb-btn", "false"]]);
    expect(flat(pageBar(el))).not.toContain(`class="pb-tray"`);
    // A press opens its tray under the bar, and a second closes it.
    click(pageBar(el), "data-tray=theme");
    expect(el.pageTray).toBe("theme");
    expect(buttons()[0]).toEqual(["theme", "pb-btn on", "true"]);
    expect(flat(pageBar(el))).toMatch(/<div class="pb-tray" id="pb-tray" data-tray=theme role="group" aria-label=The page's theme>\s*<div class="ts-root ts-insp pe-pg pe-pg-list pb-set"[^>]*>\s*<div class="ps-part" data-section=theme><fieldset class="ts-body" id=ps-body-theme /);
    // One tray at a time.
    click(pageBar(el), "data-tray=more");
    expect(el.pageTray).toBe("more");
    expect(flat(pageBar(el)).match(/class="pb-tray"/g)?.length).toBe(1);
    click(pageBar(el), "data-tray=more");
    expect(el.pageTray).toBeUndefined();
    // Open, each tray draws its body: the fold memory folds none of them.
    for (const section of ["theme", "background", "title"] as const) {
      const text = tray(el, section);
      expect(text, section).toContain(`id=ps-body-${section}`);
      for (const gone of ["Collapse all", "Expand all", "data-open=", `class="chev"`, `class="sum"`]) expect(text, gone).not.toContain(gone);
    }
    const more = tray(openSwitcher(el), "more");
    for (const gone of ["Collapse all", "Expand all", "data-open=", `class="chev"`, `class="sum"`]) expect(more, gone).not.toContain(gone);
    expect(more).toMatch(/<div class="pe-pg-devs" data-sec=page-settings:devices>\s*<div class="ts-top-lab">On each device<\/div>\s*<div class="oed">/);
    // The switcher's line opens its own rows; a page of tiles has no card
    // for its kind.
    expect(more).toContain(`<fieldset class="ts-body pe-switcher sw-line-x"`);
    expect(more).not.toContain("pb-kind");
  });

  it("is gone from an auto page too, whose rules cards keep their own fold and the page's own trays none", () => {
    const el = editor(smartHall());
    click(inspector(el), "<h4>What it shows<");
    const folded = Object.keys(JSON.parse(storage.data[FOLD_STORE_KEY]!));
    expect(folded).toEqual(["smart:rules"]);
    const text = flat(inspector(el));
    expect(text).not.toContain("Collapse all");
    expect(card(text, "What it shows")).toContain("data-open=false");
    expect(card(text, "Header")).toContain("data-open=true");
    // The page's own settings are the bar's, an auto page's options under More.
    expect(text).not.toContain("ps-body-");
    expect(tray(el, "theme")).toContain("id=ps-body-theme");
    expect(tray(el, "theme")).not.toContain("data-open=");
    expect(card(tray(el, "more"), "Auto page")).toContain("Live Updates");
    expect(tray(el, "more")).not.toContain("data-open=");
  });
});

// ── the cards ────────────────────────────────────────────────────────────

describe("the tile's cards", () => {
  it("start with the head (the layout to drag, the tile's Name and Show on, what it controls, then the ready made looks), then the two sections, then the foot", () => {
    const el = editor(hallPage(), DIMMER);
    const text = flat(inspector(el));
    // The head first, lit in the tile's own color, then the list and the foot.
    expect(text).toMatch(/<div class=ts-root ts-insp ts-tabbed ts-benched style=--ts-tile:#[0-9A-F]{6}>\s*<section class="ts-top ts-tab-head" aria-label="Tile">\s*<section class="ts-part ts-bench-card" data-p="bench" aria-label=Layout>/);
    const at = [`<section class="ts-top ts-tab-head"`, `<div class="ts-tab-panel" data-tab="all">`, `<div class="ff-wrap ts-folds"`, `<div class="ts-head-side ts-head-foot"`].map((p) => text.indexOf(p));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(text).not.toContain(`<div class="ts-cards"`);
    const head = text.slice(text.indexOf(`<div class="ts-head ts-root`), text.indexOf(`<section class="ts-sec ts-top-part" data-part=entity`));
    expect(head).not.toContain("<h4>");
    // The changed count, then the Name, then the Show on chips. No picture
    // of the tile: the layout beside the strip is the tile, live.
    expect(head).toContain(`<div class="ts-head ts-root" role="group" aria-label="Tile">`);
    expect(text).not.toContain("ts-head-pic");
    expect(head.indexOf(`<div class="ts-head-path">`)).toBeLessThan(head.indexOf(`<span class="ts-top-lab">Name</span>`));
    expect(head).toContain(`aria-label="Name"`);
    expect(head.indexOf(`aria-label="Name"`)).toBeLessThan(head.indexOf(`<div class="pe-tile-screens"`));
    // No facts beside the picture.
    for (const gone of ["pe-head-pic", "ts-head-lead", "ts-head-mid", "ts-head-pills", "ts-pill"]) expect(head, gone).not.toContain(gone);
    // No actions in the head: they are the foot's.
    expect(head).not.toContain("ts-head-side");
    expect(head).not.toContain("Same on every device");
    expect(head).not.toContain("pe-screen-sw");
    const tileOn = head.slice(head.indexOf(`<div class="pe-tile-screens"`));
    expect(tileOn).toContain(`<span class="lt-lead">Show on</span>`);
    expect([...tileOn.matchAll(/<span class="lt-name">([^<]+)<\/span>/g)].map((m) => m[1])).toEqual(["Watch", "iPhone"]);
    // Both ticked: a light shows on the watch and on the iPhone.
    expect(tileOn.match(/aria-checked=true/g)?.length).toBe(2);
    // The layout leads the head: the tile to drag with its states to try,
    // then the strip and what the tile controls, then the ready made looks.
    // Its tools are always open.
    const top = text.slice(text.indexOf(`<section class="ts-top ts-tab-head"`), text.indexOf(`<div class="ts-tab-panel"`));
    expect([...top.matchAll(/<section class="ts-sec ts-top-(?:part|rows)" data-part=(\w+)/g)].map((m) => m[1])).toEqual(["arrange", "entity"]);
    const bench = [`<div class="ts-arr-stage ts-bench-ed">`, `<div class="pe-state-chips"`, `<div class="ts-bench-fields">`, `<div class="pe-strip">`, `data-part=entity `, `<div class="ts-arr-side">`, "aria-label=Look"].map((p) => top.indexOf(p));
    expect(bench.every((i) => i >= 0), String(bench)).toBe(true);
    expect([...bench].sort((a, b) => a - b)).toEqual(bench);
    expect(top).toMatch(/<div class="ts-arr-side">\s*<div class="ts-top-lab ts-bench-lab"><span>Layout<\/span><\/div>\s*<div class="ts-arr-looks">/);
    for (const gone of ["Move the parts", "ts-arr-open"]) expect(text, gone).not.toContain(gone);
    expect(top).toMatch(/<div class="ts-top-row ts-top-alone ts-tab-entity"><section class="ts-sec ts-top-part" data-part=entity .*<div class="ts-entity-pick">.*<span class="ent-name">Smart Plug Dimmer<\/span>/s);
    // The list: a light has nothing of its own kind, so What it does leads,
    // then How it looks.
    expect(tileFolds(text)).toEqual(["tap", "look"]);
    expect([...text.matchAll(/<span class="ff-t">([^<]+)</g)].map((m) => m[1])).toEqual(["What it does", "How it looks"]);
    // The foot last: the actions, no count (it is the head's now).
    const foot = text.slice(text.indexOf(`<div class="ts-head-side ts-head-foot"`));
    expect(foot).not.toContain("ts-head-changed");
    expect(foot).not.toContain(">Reset all<");
    const acts = [...foot.matchAll(/<button type="button" class="ghost[^>]*>\s*([A-Z][a-z]+(?: look| tile)?)<\/button>/gs)].map((m) => m[1]);
    // No Hide: the chips in the head and under each picture say where it shows.
    expect(acts).toEqual(["Duplicate", "Copy look", "Paste look", "Delete tile"]);
    // Paste look stays hidden until a look is copied.
    expect(foot).toMatch(/class="ghost pe-strip-paste" \?hidden=true \?disabled=true/);
    // No Find a setting: Jesse took it out on 2026-10-26.
    expect(text).not.toContain("Find a setting");
    expect(text).not.toContain("Preview as");
    expect(text).not.toContain("pe-tile-foot");
    expect(text).not.toContain("Take off");
    expect(text).not.toContain("pe-take-off");
    const panel = text.slice(text.indexOf(`<div class="ts-tab-panel"`), text.indexOf(`<div class="ts-head-side ts-head-foot"`));
    // No Name card any more, and the name's box is the head's alone.
    expect(panel).not.toContain("name-sec");
    expect(panel).not.toContain(`aria-label="Name"`);
    expect(text.match(/aria-label="Name"/g)?.length).toBe(1);
    expect(text).not.toContain("ts-grp-d");
    expect(text).not.toContain(`data-group="kind"`);
    expect(text).not.toContain(`class="ts-kind"`);
    expect(text).not.toContain("data-fit=tile-fold:kind ");
    // No Size: dragging the tile or its corner on the stage moves and sizes it.
    expect(text).not.toContain("data-part=size");
    expect(text).not.toContain("pe-presets");
    expect(text).not.toContain("pe-size-more");
    // What it does: what a tap does, its animation and Ask first, then When
    // it shows, then a row each for the Quick menu and Hold and slide.
    const tap = tileFold(panel, "tap");
    expect([...tap.matchAll(/<section class="ts-sec ts-top-(?:part|rows)" data-part=(\w+)/g)].map((m) => m[1])).toEqual(["tap", "tapAnimation", "ask", "visibility"]);
    expect(tap.indexOf("data-part=ask")).toBeLessThan(tap.indexOf(`aria-label="When it shows"`));
    expect([...tap.matchAll(/<div class="ts-does-row" data-does=(\w+)>\s*<span class="ts-does-n">([^<]+)</g)].map((m) => [m[1], m[2]])).toEqual([["quick", "Quick menu"], ["slide", "Hold and slide"]]);
    expect(tap.indexOf(`aria-label="When it shows"`)).toBeLessThan(tap.indexOf("data-does=quick>"));
    // How it looks: a card for each part of the tile, Tile (its colors, then
    // Background and effects), Icon, Name, then Value and bar. The Layout is
    // the head's.
    const look = tileFold(panel, "look");
    expect(look).toContain(`<div class="ts-parts">`);
    expect(partCards(look).map(([id]) => id)).toEqual(["tile", "icon", "name", "value"]);
    expect(topLabels(partCard(look, "tile"))).toEqual(["Each state", "Tile color"]);
    expect(topLabels(partCard(look, "icon"))).toEqual(["Icon", "Icon color"]);
    expect(look).not.toContain("data-part=arrange");
    expect([...look.matchAll(/data-row=([\w:]+) data-part=/g)].map((m) => m[1])).toEqual(["icon", "name", "state:valueLabel", "state:textSize", "state:bar"]);
    expect(partCard(look, "icon")).toContain("data-row=icon ");
    expect(partCard(look, "name")).toContain("data-row=name ");
    expect(partCard(look, "value")).toContain("data-row=state:bar ");
    const back = group(partCard(look, "tile"), "back");
    expect([...back.matchAll(/<section class="ts-sec" data-part=(\w+)/g)].map((m) => m[1])).toEqual(["background", "border"]);
    // The background's one row names it, so it has no heading.
    expect(titles(back)).toEqual(["Border"]);
    expect(back).not.toContain("data-part=fill ");
    // Hold and slide, with its one line of help, opens under its row.
    expect(text).not.toContain(`data-group="slide"`);
    el.uiState.set("tile-fold:slide", true);
    expect(group(drawn(el), "slide")).toContain(`<p class="ts-tab-hint">Hold the tile on the watch, then slide up, down, left or right.`);
  });

  it("draw the same list on every tile, the kind's own section first on a tile that has one, a section shut on one tile shut on the next", () => {
    const desk = { ...DIMMER_TILE, id: "C3A0E000-0000-4000-8000-0000000000C4", entityId: "light.desk", gridRow: 4 };
    const person = { ...DIMMER_TILE, id: "C3A0E000-0000-4000-8000-0000000000C3", entityId: "person.anna", gridRow: 8 };
    const three = editor(hallPage({ items: [DIMMER_TILE, desk, person] }), DIMMER);
    click(inspector(three), "data-fit=tile-fold:tap ");
    expect(three.uiState.get("tile-fold:tap")).toBe(true);
    three.selectedTileId = desk.id;
    let text = drawn(three);
    expect(tileFolds(text)).toEqual(["tap", "look"]);
    expect(foldHead(text, "tile-fold:tap")).toContain("aria-expanded=true");
    // Each tile's list is fitted on its own.
    expect(text).toContain(`data-fit-ctx=tile:${desk.id} `);
    three.selectedTileId = person.id;
    text = drawn(three);
    expect(tileFolds(text)[0]).toBe("kind");
    expect(tileFold(text, "kind")).toContain(`data-group="kind"`);
    // A spacer has the Look alone: no Tap, no jump row.
    text = drawn(editor(hallPage(), SPACER));
    expect(tileFolds(text)).toEqual(["look"]);
    expect(text).not.toContain(`<nav class="ff-jump"`);
  });

  it("stand the head, the tabs, the shown tab and the foot in one column, in CSS alone, and the inspector keeps one width with or without a tile", () => {
    const css = editorCss();
    // The parts in their reading order, each kept whole.
    for (const tile of [DIMMER, SPACER]) {
      const text = flat(inspector(editor(hallPage(), tile)));
      const at = [`<section class="ts-top ts-tab-head"`, `<div class="ts-tab-panel"`, `<div class="ts-head-side ts-head-foot"`].map((p) => text.indexOf(p));
      expect(at.every((i) => i >= 0), tile).toBe(true);
      expect([...at].sort((a, b) => a - b), tile).toEqual(at);
      expect(text).not.toContain("ts-g1");
      expect(text).not.toContain("pe-insp-col");
      expect(text).not.toContain("data-col=");
      expect(text).not.toContain(`<div class="ts-cards"`);
    }
    // One flat column: the tab row held at the top, the foot at the bottom.
    expect(css).toContain(".ts-insp.ts-tabbed { display: flex; flex-direction: column; align-items: stretch; gap: 0; min-height: 100%; }");
    expect(css).toMatch(/\.ts-tabs \{ position: sticky; top: 0;/);
    expect(css).toMatch(/\.ts-insp\.ts-tabbed > \.ts-head-foot \{ position: sticky; bottom: 0;/);
    expect(css).not.toMatch(/\.ts-groups \{ columns:/);
    expect(css).not.toContain(".ts-g3");
    expect(css).not.toContain("ts-grp-rest");
    expect(css).not.toContain("ts-grp-row");
    expect(css).not.toContain("pe-tile-on");
    // Until the gutter is dragged (--pe-insp-col), one side card's width
    // with or without a tile.
    expect(css).toMatch(/\.layout\.pe-layout\.pe-wide \{\s*grid-template-columns: minmax\(0, 1fr\) 8px var\(--pe-insp-col, /);
    for (const tile of [DIMMER, undefined]) {
      const el = editor(hallPage(), tile) as Editor & { inspectorColumnStyle(): string };
      expect(el.inspectorColumnStyle(), String(tile)).toBe("--pe-insp-col:clamp(340px, 446px, calc(100% - 428px))");
    }
    // The head never sticks.
    expect(css).not.toMatch(/\.pe-strip \{[^}]*sticky/);
  });

  it("give each card a mark of its own hue, clear of the blue that marks a change, beside its title, the Look card's in the tile's own color", () => {
    const css = editorCss();
    expect(css).toContain(`.ts-grp[data-group="look"] { --ts-hue: 236, 186, 82; }`);
    expect(css).toContain(`.ts-grp[data-group="kind"] { --ts-hue: 255, 138, 118; }`);
    expect(css).toContain(`.ts-grp[data-group="slide"] { --ts-hue: 72, 206, 190; }`);
    expect(css).toMatch(/\.ts-grp-h::before \{[^}]*width: 3px; height: 13px;[^}]*background: rgb\(var\(--ts-hue\)\);/);
    expect(css).toMatch(/\.ts-insp \.ts-grp\.ts-look > \.ts-grp-h::before \{[^}]*background: var\(--ts-tile\);/);
    expect(css).toMatch(/\.ts-grp-t \{[^}]*font-size: 12\.5px;[^}]*color: var\(--wa-ink\);/);
    // Blue stays for what changed alone.
    expect(css).toMatch(/\.ts-grp-n \{[^}]*color: var\(--ts-blue\);/);
    expect(css).toMatch(/\.ts-dot \{[^}]*background: var\(--ts-blue\);/);
    // One title column for every row.
    expect(css).toContain(".ts-groups fieldset.ts-body { --wa-lab: var(--ts-lab);");
    expect(css).toContain(".ts-groups .ts-nested { --wa-lab: calc(var(--ts-lab) - 24px); }");
  });

  it("draw no picture of the tile for a light, a person, a sensor or a spacer, and pin no state", () => {
    const person = { ...DIMMER_TILE, id: "C3A0E000-0000-4000-8000-0000000000C3", entityId: "person.anna" };
    const sensor = { ...DIMMER_TILE, id: "C3A0E000-0000-4000-8000-0000000000C4", entityId: "sensor.hall_temp", gridRow: 4 };
    const el = editor(hallPage({ items: [DIMMER_TILE, person, sensor, SPACER_TILE] }), DIMMER);
    for (const id of [DIMMER, person.id, sensor.id, SPACER]) {
      el.selectedTileId = id;
      const text = flat(inspector(el));
      expect(text, id).not.toContain("pe-head-pic");
      expect(text, id).not.toContain("ts-big-pic");
      expect((el.testStates as Map<string, string>).size, id).toBe(0);
    }
  });

  it("put the tile's look back in one step with Reset all in the head's path row, keeping its name and size", () => {
    const page = hallPage({ items: [{
      ...DIMMER_TILE, borderStyle: "line", backgroundPattern: "dots", iconSizeOverride: 30, labelFontWeight: "bold",
      iconShadow: true, labelShadow: false, iconTapAnimation: "slide",
    }, SPACER_TILE] });
    const el = editor(page, DIMMER);
    // The count and Reset all stand in the path row, at the right of the way back.
    const path = (text: string) => text.slice(text.indexOf(`<div class="ts-head-path">`), text.indexOf(`<div class="ts-head-f ts-head-name">`));
    expect(path(flat(inspector(el)))).toMatch(/<div class="ts-head-changed">.*<button type="button" class="link ts-reset-btn" \?disabled=false[^>]*>Reset all<\/button>/s);
    // Five parts hold a value of their own, the count the groups add up to:
    // Icon, Name, Background, Border and Tap animation.
    expect(path(flat(inspector(el)))).toContain(`<i aria-hidden="true"></i><span>5 changed</span>`);
    click(inspector(el), ">Reset all</button>");
    const tile = (el.currentPage()!.items as WatchPageTile[]).find((t) => t.id === DIMMER)!;
    // The keys the phone and the watch require go back to their defaults,
    // never away: without one, both refuse the whole page (2026-10-26).
    expect(tile.iconShadow).toBe(false);
    expect(tile.labelShadow).toBe(true);
    expect(tile.iconTapAnimation).toBe("replace");
    expect(tile.borderStyle).not.toBe("line");
    expect(tile.backgroundPattern ?? "none").toBe("none");
    expect(tile.iconSizeOverride).toBeUndefined();
    expect(tile.labelFontWeight).toBeUndefined();
    expect(tile.customLabel).toBe("Smart Plug Dimmer");
    expect([tile.colSpan, tile.rowSpan]).toEqual([6, 4]);
    // Nothing left to count or reset: the row keeps its place, empty.
    const after = path(flat(inspector(el)));
    expect(after).toContain(`<div class="ts-head-changed"></div>`);
    expect(after).not.toContain("Reset all");
  });

  it("says why a drag on the stage was refused in the line under the bar", () => {
    const el = editor(hallPage(), DIMMER);
    el.refuseGesture("That size would cover a tile above or beside it, so the tile kept its size.");
    expect(el.note).toEqual({ kind: "warn", text: "That size would cover a tile above or beside it, so the tile kept its size." });
  });

  it("head the runs and their parts the same calm way: the title in sentence case, no badge, no fold inside the Look", () => {
    const el = editor(hallPage(), DIMMER);
    // Hold and slide's editor, open under its row.
    el.uiState.set("tile-fold:slide", true);
    const text = drawn(el);
    const look = tileFold(text, "look");
    expect(look).toContain(`<div class="ts-run-h"><h4 class="ts-run-t">Background and effects</h4></div>`);
    expect(group(text, "slide")).toContain(`<div class="ts-run-h"><h4 class="ts-run-t">Hold and slide</h4></div>`);
    // A part under a run keeps a quiet heading of its own.
    expect(group(text, "back")).toMatch(/<section class="ts-sec" data-part=border aria-label=Border>\s*<div class="ts-sec-h"><h4>Border<\/h4><\/div>/);
    // Each row of the Icon, Name and Value cards is headed by its name alone,
    // its further settings behind Options.
    expect([...look.matchAll(/<div class="ts-row-n"[^>]*><b>([^<]+)<\/b>/g)].map((m) => m[1])).toEqual(["Icon", "Name", "Brightness", "Status", "Bar"]);
    expect([...look.matchAll(/class="link ts-row-more" aria-expanded=false[^>]*>([^<]+)</g)].map((m) => m[1])).toEqual(["Options", "Options", "Options", "Options", "Options"]);
    click(inspector(el), "title=More settings of the name");
    expect(onRow(drawn(el), "name")).toMatch(/class="link ts-row-more" aria-expanded=true[^>]*>Hide</);
    // Under its head, the Look holds no section that folds.
    expect(look.slice(look.indexOf(`<div class="ts-parts">`))).not.toContain(`class="ff-h"`);
    for (const part of [look, group(text, "slide")]) {
      expect(part).not.toContain(`class="swatch"`);
      expect(part).not.toContain(`class="chev"`);
      expect(part).not.toContain("--c:");
    }
    const css = editorCss();
    expect(css).toContain(".ts-sec-h h4 { margin: 0; font-size: 12px; font-weight: 600; letter-spacing: 0; text-transform: none;");
    expect(css).toContain(".ts-run-t { margin: 0; font-size: 13px; font-weight: 600; letter-spacing: 0; text-transform: none;");
  });

  it("head the Layout, what the tile controls, A tap and the Look cards' large parts by a title on the left, and the rows under them by their own, with no heading", () => {
    const el = editor(hallPage(), DIMMER);
    const text = drawn(el);
    const head = text.slice(text.indexOf(`<section class="ts-top ts-tab-head"`), text.indexOf(`<div class="ts-tab-panel"`));
    expect(head).not.toContain("<h4>");
    expect(topLabels(head)).toEqual(["Layout", "Device"]);
    const tap = tileFold(text, "tap");
    const taps = tap.slice(0, tap.indexOf(`aria-label="When it shows"`));
    expect(taps).not.toContain("<h4>");
    expect(topLabels(tap)).toEqual(["A tap"]);
    // Tap animation, Ask first and When it shows: their rows name them.
    for (const [part, title] of [["tapAnimation", "Tap animation"], ["ask", "Ask first"], ["visibility", "When it shows"]]) {
      expect(tap, part).toMatch(new RegExp(`<section class="ts-sec ts-top-rows" data-part=${part} aria-label=${title}>\\s*<fieldset class="ts-body"`));
    }
    // In the Look, each card's large parts by their titles, under the card's
    // own small heading.
    const look = tileFold(text, "look");
    expect(topLabels(look)).toEqual(["Each state", "Tile color", "Icon", "Icon color"]);
    expect([...look.matchAll(/<h4 class="ts-part-h">[\s\S]*?<span>([^<]+)<\/span>/g)].map((m) => m[1])).toEqual(["Tile", "Icon", "Name", "Value and bar"]);
  });

  it("keep one badge table: Content for what the tile is about, Look, Extras, States, Tap and Position", () => {
    const content: WatchTileSettingsSection[] = ["opens", "target", "request", "removed", "header", "special"];
    for (const s of content) expect(WATCH_TILE_SECTION_BADGES[s], s).toEqual({ color: SECTION_COLOR.content, icon: "content" });
    expect(WATCH_TILE_SECTION_BADGES.size).toEqual({ color: SECTION_COLOR.position, icon: "place" });
    expect(WATCH_TILE_SECTION_BADGES.icon).toEqual({ color: SECTION_COLOR.look, icon: "look" });
    expect(WATCH_TILE_SECTION_BADGES.background).toEqual({ color: SECTION_COLOR.look, icon: "shape" });
    expect(WATCH_TILE_SECTION_BADGES.border).toEqual({ color: SECTION_COLOR.look, icon: "shape" });
    expect(WATCH_TILE_SECTION_BADGES.text).toEqual({ color: SECTION_COLOR.numbers, icon: "text" });
    expect(WATCH_TILE_SECTION_BADGES.state).toEqual({ color: SECTION_COLOR.states, icon: "states" });
    expect(WATCH_TILE_SECTION_BADGES.action).toEqual({ color: SECTION_COLOR.tap, icon: "tap" });
    expect(WATCH_NAME_BADGE).toEqual({ color: SECTION_COLOR.place, icon: "text" });
    expect(Object.keys(WATCH_TILE_SECTION_BADGES).sort()).toEqual(Object.keys(WATCH_TILE_SETTINGS_SECTION_TITLES).sort());
  });

  it("give a spacer no Name in its head: it has no label and no entity", () => {
    const el = editor(hallPage(), SPACER);
    const text = drawn(el);
    expect(text).not.toContain("name-sec");
    expect(text).not.toContain(`aria-label="Name"`);
    expect(text).not.toContain(`class="pe-st `);
    expect(text).toContain(`<span class="ts-head-none">No entity</span>`);
    // The Look alone, its Tile card holding Background and effects, with the
    // chips in the head: a section, a run or a card with nothing in it is not
    // drawn, and a spacer has no Layout (it has no parts) and no Size (the
    // stage sizes it).
    expect(groupTitles(text)).toEqual([]);
    expect(text).not.toContain(`role="tablist"`);
    expect(text).toContain(`<div class="ts-tab-panel" data-tab="all">`);
    expect(tileFolds(text)).toEqual(["look"]);
    expect(partCards(text).map(([id]) => id)).toEqual(["tile"]);
    expect([...text.matchAll(/<h4 class="ts-run-t">([^<]+)/g)].map((m) => m[1])).toEqual(["Background and effects"]);
    expect([...group(text, "back").matchAll(/<section class="ts-sec" data-part=(\w+)/g)].map((m) => m[1])).toEqual(["background", "border"]);
    expect(titles(group(text, "back"))).toEqual(["Border"]);
    expect(text).not.toContain("data-part=arrange");
    expect(text).toContain(`class="pe-tile-screens"`);
    // No layout to lead its head, so no bench.
    expect(text).toContain(`<div class=ts-root ts-insp ts-tabbed style=`);
    expect(text).not.toContain("ts-bench");
  });
});

describe("the inspector with no tile", () => {
  it("says to click a tile, with no page settings, no list of tiles and no Delete page: those are the page bar's, Delete page last under More", () => {
    const el = editor(hallPage());
    const side = flat(inspector(el));
    expect(side).toMatch(/<div class="pe-pick ">\s*<span class="pe-pick-pic" aria-hidden="true">.*?<\/span>\s*<h3 class="pe-pick-h">Click a tile to edit it<\/h3>/s);
    expect(side).toContain("The page's own settings are in the bar over the preview.");
    expect(side).toContain(`class="pe-pick-add" ?disabled=false`);
    for (const gone of [`<div class="insp-head">`, "<h2>Page settings</h2>", `class="tile-list"`, "pe-start", "pe-page-row:", "sw-line", "Delete page", "pe-pg-top", "pe-pg-end", "Duplicate page", "above the watch", `<nav class="ff-jump"`]) expect(side, gone).not.toContain(gone);
    // The bar: This page, then Theme, Background and Title, each saying what
    // it is now, then More.
    const bar = flat(pageBar(el));
    expect(bar).toMatch(/^<div class="pe-pbar-w">\s*<div class="pe-pbar" role="group" aria-label="This page">\s*<span class="pb-me">.*?<span>This page<\/span><\/span>\s*<div class="pb-btns">/s);
    expect([...bar.matchAll(/data-tray=(\w+)[^>]*>\s*(?:<span class="pb-l">([^<]+)<\/span>)?<span class="pb-v">/g)].map((m) => [m[1], m[2] ?? ""])).toEqual([["theme", "Theme"], ["background", "Background"], ["title", "Title"], ["more", ""]]);
    expect(bar).toMatch(new RegExp(`<span class="pb-l">Theme</span><span class="pb-v"><i class="ff-sw" style=background:#[0-9A-F]{6}></i>${watchThemeDisplayName("neonLagoon")}</span>`));
    expect(bar).toContain(`<span class="pb-l">Background</span><span class="pb-v">None</span>`);
    expect(bar).toContain(`<span class="pb-v">More</span>`);
    // More: each device, the page switcher, then the whole page's actions.
    const more = tray(el, "more");
    const order = [`<section class=pb-card pb-devs `, `<section class=pb-card pb-sw `, `<div class="pb-end"`, ">Delete page</button>"].map((p) => more.indexOf(p));
    expect(order.every((i) => i >= 0), String(order)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(more).not.toContain(`class="swatch"`);
    expect(more).not.toContain(`class="chev"`);
    // No duplicate page action exists, so none is offered.
    expect(more).not.toContain("Duplicate page");
  });

  it("stands each tray in the page inspector's look: Theme, Background and Title one part each, More a grid of cards, by CSS alone", () => {
    const el = editor(hallPage());
    for (const id of ["theme", "background", "title"] as const) {
      const text = tray(el, id);
      expect(text, id).toMatch(new RegExp(`^<div class="ts-root ts-insp pe-pg pe-pg-list pb-set" style=--ts-tile:#[0-9A-F]{6}>\\s*<div class="ps-part" data-section=${id}><fieldset class="ts-body" id=ps-body-${id} `));
      for (const gone of ["pe-insp-cols", "--pe-cols", "pe-pg-side", "ts-grp-h", "pb-card"]) expect(text, gone).not.toContain(gone);
    }
    const kinds = (text: string) => [...text.matchAll(/<section class=pb-card (pb-\w+) aria-label=[^>]+><h4 class="pb-card-h">([^<]+)<\/h4>/g)].map((m) => [m[1], m[2]]);
    const more = tray(el, "more");
    expect(more).toMatch(/^<div class="ts-root ts-insp pe-pg pe-pg-list pb-more" style=--ts-tile:#[0-9A-F]{6}>/);
    expect(kinds(more)).toEqual([["pb-devs", "On each device"], ["pb-sw", "Page switcher"]]);
    // An auto page's own card stands in More the same way, after its name.
    const smart = tray(editor(smartHall()), "more");
    expect(kinds(smart)).toEqual([["pb-name", "Name"], ["pb-devs", "On each device"], ["pb-sw", "Page switcher"], ["pb-kind", "Auto page options"]]);
    expect(smart).toMatch(/<h4 class="pb-card-h">Auto page options<\/h4><section class="ts-grp [^"]*" data-group="?watch"?[^>]*>\s*<div class="ts-grp-h"><h4 class="ts-grp-t">Auto page<\/h4>/);
    const css = editorCss();
    expect(css).toContain(".pe-pg.pe-pg-list { display: flex; flex-direction: column; align-items: stretch; gap: 8px; }");
    expect(css).toContain(".pb-tray .pb-more.pe-pg-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); gap: 10px; align-items: start; }");
    expect(css).toMatch(/\.pb-tray \{ max-height: min\(46vh, 440px\); overflow-y: auto;/);
  });

  it("says what a tile is on a page with none, with Add a tile", () => {
    const text = flat(inspector(editor(hallPage({ items: [] }))));
    expect(text).toContain(`<div class="pe-pick empty">`);
    expect(text).toContain(`<h3 class="pe-pick-h">This page has no tiles yet</h3>`);
    expect(text).toContain("A tile is one button for one thing in your home: a light, a lock, a camera.");
    expect(text.match(/<span>Add a tile<\/span>/g)?.length).toBe(1);
    expect(text).toContain(`class="pe-pick-add" ?disabled=false`);
    for (const gone of ["Click a tile to change it", "Click a tile to edit it", "Select a tile in the preview", "pe-no-tile", "No tiles yet.", "<span>Add tile</span>"]) expect(text, gone).not.toContain(gone);
  });

  it("holds the switcher in one line with its Hidden switch under More, and no card for a page of tiles' kind", () => {
    const el = openSwitcher(editor(hallPage()));
    const more = tray(el, "more");
    expect(more).toMatch(/<section class=pb-card pb-sw aria-label=Page switcher><h4 class="pb-card-h">Page switcher<\/h4><div class="pe-sw-row" data-sec=page-settings:switcher><div class="sw-line"/);
    const line = more.slice(more.indexOf(`<div class="sw-line"`), more.indexOf(`<div class="pb-end"`));
    expect(line).toContain(`<span class="sw-line-l">In the switcher</span>`);
    expect([...line.matchAll(/role="radio" class=(on)? aria-checked=(\w+)[^>]*>(Name|Icon)</g)].map((m) => [m[3], m[2]])).toEqual([["Name", "true"], ["Icon", "false"]]);
    expect(line).toMatch(/<label class="pe-switch sw-line-hide"[^>]*><span>Hidden<\/span>\s*<input type="checkbox" role="switch" \.checked=false/);
    // Its label, icon and color open under it.
    expect(line).toContain(`class="sw-line-more on" aria-expanded=true`);
    expect(line).toContain(`<fieldset class="ts-body pe-switcher sw-line-x"`);
    // No On the watch, no Smart or Auto page switch, no Map page switch.
    for (const gone of ["pe-page-row:", "On the watch", "Smart page", "Auto page", "pe-map-switch", "Make it a normal page", "pb-kind"]) expect(more, gone).not.toContain(gone);
    // Nothing of the page's own: no button of the bar wears the dot.
    expect(barDots(el)).toEqual([]);
    // Left out of the switcher, the line says so and the switch is on.
    const left = tray(openSwitcher(editor(hallPage({ hideFromSwitcher: true }))), "more");
    expect(left).toContain(`<span class="sw-line-off">Left out. The page stays on the watch.</span>`);
    expect(left).toMatch(/<span>Hidden<\/span>\s*<input type="checkbox" role="switch" \.checked=true/);
    expect(left).not.toContain("sw-line-seg");
  });

  it("on an auto page holds the rules cards in the Rules color, and the rule's own, with the auto page's rows under More", () => {
    const el = editor(smartHall());
    const text = flat(inspector(el));
    expect(text).not.toContain(`<div class="insp-head">`);
    // No start card and nothing to pick: the rules cards alone, then the
    // line on how to reach a rule.
    for (const gone of ["pe-start", "pe-pick", "pe-rows-h", "pe-page-row:", "above the watch", "Live Updates"]) expect(text, gone).not.toContain(gone);
    expect(pageTitles(text)).toEqual(["What it shows", "Header", "Icon and color", "State", "Text", "Border", "Action", "Size", "Background"]);
    for (const title of ["What it shows", "Header"]) {
      expect(card(text, title), title).toContain(`--c:${SMART_SECTION_BADGE.color}`);
      expect(card(text, title), title).toContain(swatch("states"));
    }
    expect(text).toMatch(/<div class="pe-no-tile">.*<p>Click a tile to pick its rule\.<\/p>/s);
    expect(text.indexOf("<h4>Background<")).toBeLessThan(text.indexOf(`<div class="pe-no-tile">`));
    // The auto page's own rows sit in its options under More, with the way
    // back to a page of tiles under them.
    const more = tray(el, "more");
    expect(more).toContain(`<h4 class="pb-card-h">Auto page options</h4>`);
    const own = card(more, "Auto page");
    expect(own).toContain(`id="sm-body-page"`);
    expect(own).toContain("Live Updates");
    expect(own.indexOf("Live Updates")).toBeLessThan(own.indexOf(">Make it a normal page</button>"));
    expect(own).not.toContain("ts-grp-n");
    // A page stored hidden wears the card's changed mark, and More the dot.
    expect(barDots(el)).not.toContain("more");
    const hidden = editor({ ...smartHall(), isHidden: true } as WatchPage);
    expect(card(tray(hidden, "more"), "Auto page")).toContain(`<h4 class="ts-grp-t">Auto page</h4><span class="ts-grp-n"><i aria-hidden="true"></i>changed</span>`);
    expect(barDots(hidden)).toContain("more");
  });
});

describe("the inspector with several tiles picked", () => {
  /** The hall with both tiles picked by Cmd+A. */
  function pickedHall(): Editor {
    // Picking lets the single tile go, which ends a drag on its numbers at
    // the window.
    vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
    const el = editor(hallPage(), DIMMER);
    el.onKeyDown({ key: "a", defaultPrevented: false, metaKey: true, ctrlKey: false, altKey: false, shiftKey: false,
      composedPath: () => [el], preventDefault() {} });
    return el;
  }

  it("is one card naming the picked tiles, with Duplicate and Delete for all of them", () => {
    const el = pickedHall();
    expect([...(el.multi as ReadonlySet<string>)]).toEqual([DIMMER, SPACER]);
    const text = flat(inspector(el));
    const head = text.slice(text.indexOf(`<div class="insp-head">`), text.indexOf(`<div class="insp-body"`));
    expect(head).toContain(`class="pe-back"`);
    expect(head).toMatch(/<span class="kchip"[^>]*>2 tiles<\/span><span class="nm">Hall<\/span>/);
    expect(head).not.toContain("Collapse all");
    // The groups the picked tiles share, then the picked tiles' card and the
    // Group card (group-settings.ts).
    const secs = cards(text).filter((c) => c.startsWith(`<section class="sec `));
    expect(secs).toHaveLength(2);
    expect(secs[1]).toContain("<h4>Group<");
    expect(text.indexOf(`<section class="ts-grp `)).toBeGreaterThan(-1);
    expect(text.indexOf(`<section class="ts-grp `)).toBeLessThan(text.indexOf("2 tiles picked"));
    const picked = card(text, "2 tiles picked");
    // Each picked tile, in reading order, with its face, name and kind.
    const rows = [...picked.matchAll(/data-picked-tile=([^\s>]+)/g)].map((m) => m[1]);
    expect(rows).toEqual([DIMMER, SPACER]);
    expect(picked).toContain(`<span class="thumb pe-thumb pe-tile-thumb"`);
    expect(picked).toContain(`<span class="nm-t">Smart Plug Dimmer</span></b><small><span class="kind">Light</span>`);
    expect(picked).toContain(`<span class="kind">Spacer</span>`);
    // A second light has nowhere to go; the spacer copies.
    expect(picked).toMatch(/class="pe-btn pe-picked-dup" \?disabled=false title=1 tile of 2 can be copied here; the rest cannot\./);
    expect(picked).toContain("<span>Duplicate 2 tiles</span>");
    expect(picked).toMatch(/class="pe-btn pe-danger pe-picked-del" \?disabled=false/);
    expect(picked).toContain("<span>Delete 2 tiles</span>");
    // Not the size, which the stage sets, and not what is one tile's, which
    // the top card's grey line names; the line never names Size, which one
    // tile alone does not show either.
    expect(text).not.toContain("<h4>Size");
    const top = text.slice(text.indexOf(`<section class="ts-top" `), text.indexOf(`<div class="ts-cards"`));
    expect(top).toMatch(/<p class="hint keep ts-picked-off">Shown when one tile is picked: A tap, [^<]*When it shows, Hold and slide\.<\/p>/);
    expect(text).not.toMatch(/ts-picked-off">[^<]*Size/);
  });

  it("deletes both from its Delete, and goes back to the page from Page", () => {
    const el = pickedHall();
    click(inspector(el), `class="pe-back"`);
    expect(el.selectedTileId).toBeUndefined();
    expect((el.multi as ReadonlySet<string>).size).toBe(0);
    // Both buttons are in the card's own template: the click after the
    // Delete button's class is its own.
    const again = pickedHall();
    // Node has no CSS.escape to look a tile's button up by.
    again.tileButton = () => null;
    const t =templates(inspector(again)).find((c) => c.strings.some((s) => s.includes("pe-picked-del")))!;
    const at = t.strings.findIndex((s, i) => s.trimEnd().endsWith("@click=") && t.strings.slice(0, i + 1).join("").includes("pe-picked-del"));
    (t.values[at] as () => void)();
    expect(again.currentPage()!.items).toEqual([]);
  });

  it("makes a group of touching tiles, shows its look, and ungroups it", () => {
    const el = pickedHall();
    let text = flat(inspector(el));
    let group = card(text, "Group");
    expect(group).toContain("A group draws one background pattern and one effect across its tiles.");
    expect(group).toMatch(/class="pe-btn pe-group-make" \?disabled=false/);
    click(inspector(el), "pe-group-make");
    const page = el.currentPage()!;
    const groups = page.groups as Record<string, unknown>[];
    expect(groups).toHaveLength(1);
    const id = groups[0]!.id as string;
    expect(id).toBe(id.toUpperCase());
    expect((page.items as WatchPageTile[]).map((t) => t.groupId)).toEqual([id, id]);
    // The pick stays, and the card now edits the group.
    text = flat(inspector(el));
    group = card(text, "Group");
    expect(group).toContain("2 tiles");
    // Named as the tile card names a tile's own: Pattern and Effect, each
    // with its Type.
    expect(group).toContain("<span>Pattern</span>");
    expect(group).toContain("<span>Effect</span>");
    expect(group).not.toContain("Animated overlay");
    expect(group).not.toContain("pe-group-make");
    click(inspector(el), "pe-group-ungroup");
    expect(el.currentPage()!.groups).toEqual([]);
    expect((el.currentPage()!.items as WatchPageTile[]).some((t) => "groupId" in t)).toBe(false);
  });

  it("refuses Make group while the picked tiles do not touch", () => {
    vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
    const el = editor(hallPage({ items: [DIMMER_TILE, { ...SPACER_TILE, gridRow: 6 }] }), DIMMER);
    el.onKeyDown({ key: "a", defaultPrevented: false, metaKey: true, ctrlKey: false, altKey: false, shiftKey: false,
      composedPath: () => [el], preventDefault() {} });
    const group = card(flat(inspector(el)), "Group");
    expect(group).toMatch(/class="pe-btn pe-group-make" \?disabled=true title=Tiles must touch to make a group\./);
    expect(group).toContain(`<p class="hint keep">Tiles must touch to make a group.</p>`);
  });

  it("says under a grouped tile's name that it is in a group, with Edit group and Leave group", () => {
    const G = "C3A0E000-0000-4000-8000-0000000000D1";
    const look = { backgroundPattern: "dots", backgroundPatternColor: "#FF0000", id: G, overlayColor: "#00FF00", overlayIntensity: 1.5, overlaySize: 1, overlaySpeed: 2, overlayStyle: "snow" };
    const grouped = () => hallPage({ items: [{ ...DIMMER_TILE, groupId: G }, { ...SPACER_TILE, groupId: G }], groups: [look] });
    const el = editor(grouped(), DIMMER);
    const text = flat(inspector(el));
    expect(text).toContain("In a group of 2 tiles");
    vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
    click(inspector(el), "pe-group-edit");
    expect([...(el.multi as ReadonlySet<string>)]).toEqual([DIMMER, SPACER]);
    expect(el.selectedTileId).toBe(DIMMER);
    // Leave group with two in it: the other tile takes the group's look and
    // the group goes, as the phone's Remove did.
    const other = editor(grouped(), DIMMER);
    click(inspector(other), "pe-group-leave");
    const page = other.currentPage()!;
    expect(page.groups).toEqual([]);
    const [dimmer, spacer] = page.items as WatchPageTile[];
    expect("groupId" in dimmer!).toBe(false);
    expect("groupId" in spacer!).toBe(false);
    expect(dimmer!.backgroundPattern).toBeUndefined();
    expect(spacer).toMatchObject({ backgroundPattern: "dots", patternOpacity: 0.5, patternColor: "#FF0000", overlayStyle: "snow", overlayColor: "#00FF00", overlaySpeed: 2, overlayIntensity: 1.5, overlaySize: 1 });
    expect("patternScale" in spacer!).toBe(false);
  });
});

describe("the page's look in the page bar", () => {
  it("reads Theme, Background and Title, each one button of the bar with its own rows in its tray", () => {
    const el = editor(hallPage());
    for (const section of ["theme", "background", "title"] as const) {
      const text = tray(el, section);
      expect([...text.matchAll(/<div class="ps-part" data-section=(\w+)>/g)].map((m) => m[1]), section).toEqual([section]);
      expect(text, section).toContain(`<fieldset class="ts-body" id=ps-body-${section}`);
      // The button names it, so the tray has no heading of its own.
      expect(text, section).not.toContain("ps-sub-h");
      // How the page shows in the page switcher is More's.
      expect(text, section).not.toContain("Switcher");
    }
    expect(tray(el, "background")).toContain("Decoration");
  });

  it("draws each theme as a picture of three of its colors on its background, its name under it, the page's one picked", () => {
    const theme = tray(editor(hallPage()), "theme");
    expect(theme).toContain(`aria-label="Page theme"`);
    const buttons = [...theme.matchAll(/<button type="button" role="radio" class="ps-theme ([^"]*)" aria-checked=(\w+) title=([^\n]+)\n\s+style=([^\s>]+)/g)];
    expect(buttons.length).toBe(10);
    for (const [, , , , style] of buttons) expect(style).toMatch(/^--ps-a:[^;]+;--ps-b:[^;]+;--ps-c:[^;]+;--ps-g:/);
    const on = buttons.filter((m) => m[2] === "true");
    expect(on.map((m) => m[1])).toEqual(["on"]);
    expect(on[0]![3]).toBe(watchThemeDisplayName("neonLagoon"));
    expect(theme).toContain(`<span class="ps-theme-nm">${watchThemeDisplayName("neonLagoon")}</span>`);
  });

  it("never folds inside its tray: a title style and a gradient theme show as its rows, and on the bar's buttons", () => {
    storage.data[FOLD_STORE_KEY] = JSON.stringify({ "page-settings:look": false });
    const el = editor(hallPage({ pageTitleDisplayStyle: "glass", useGradientColors: true }));
    for (const section of ["theme", "background", "title"] as const) {
      const text = tray(el, section);
      for (const gone of ["data-open=", `class="sum"`, `class="chev"`, "ts-fold", "ts-grp-h"]) expect(text, gone).not.toContain(gone);
      expect(text, section).toContain(`<fieldset class="ts-body" id=ps-body-${section}`);
    }
    // Each button says what its part is now, and wears the dot for a value
    // of the page's own.
    expect(flat(pageBar(el))).toContain(`<span class="pb-l">Title</span><span class="pb-v">Glass</span><i class="ff-dot" title="Not the default" aria-label="changed"></i>`);
    expect(barDots(el)).toEqual(["theme", "title"]);
  });

  it("ends Background, Title and More with Reset page only while the page holds something a reset would change, and never Theme", () => {
    // The page as the phone's reset leaves it: nothing to reset.
    const reset = resetWatchPage({ schemaVersion: 1, pages: [hallPage()] } as unknown as WatchPagesDocument, PAGE);
    const untouched = (reset as unknown as { pages: WatchPage[] }).pages[0]!;
    for (const id of ["theme", "background", "title", "more"] as const) expect(tray(editor(untouched), id), id).not.toContain("Reset page");
    const el = editor(hallPage({ pageTitleDisplayStyle: "glass" }));
    const title = tray(el, "title");
    expect(title).toContain(`<span class="ps-reset">`);
    expect(title).toContain(">Reset page</button>");
    expect(title.indexOf("Reset page")).toBeGreaterThan(title.indexOf(`id=ps-body-title`));
    expect(tray(el, "background")).toContain(">Reset page</button>");
    // A reset keeps the theme, so its tray offers none.
    expect(tray(el, "theme")).not.toContain("Reset page");
    // Under More it stands before Delete page.
    const more = tray(el, "more");
    expect(more.indexOf(">Reset page</button>")).toBeGreaterThan(more.indexOf(`<div class="pb-end"`));
    expect(more.indexOf(">Reset page</button>")).toBeLessThan(more.indexOf(">Delete page</button>"));
    // A photo is something a reset changes.
    expect(tray(editor({ ...untouched, backgroundImageId: "preset_waves" } as WatchPage), "background")).toContain(">Reset page</button>");
  });

  it("offers Image: the built-in photos and the library from Home Assistant, and a photo's own rows", async () => {
    const sent: string[] = [];
    const connection = {
      sendMessagePromise: async (message: Record<string, unknown>) => {
        sent.push(String(message.type));
        if (message.type === "wrist_assistant/page_images/list") {
          return {
            presets: [{ id: "preset_waves", name: "Waves", width: 208, height: 248 }],
            images: [{ id: "6F1C2D3E-4A5B-4C6D-8E7F-0123456789AB", width: 400, height: 480, bytes: 9000, added_at: "2026-10-04T10:00:00Z", used_by: [] }],
          };
        }
        throw { code: "not_found", message: "No such photo." };
      },
      subscribeMessage: async () => async () => {},
    };
    const el = editor(hallPage({ backgroundImageId: "preset_waves", backgroundImageOpacity: 0.5, backgroundImageBlur: 0, backgroundImageFit: "fit" }));
    el.hass = { states: STATES, entities: {}, connection };
    let text = tray(el, "background");
    expect(text).not.toContain("set on the phone");
    expect(text).toMatch(/aria-checked=true\s+class=on[^>]*>Image</);
    expect(text).toContain("Opacity");
    expect(text).toContain("Blur");
    expect(text).toContain(">Remove</button>");
    await new Promise((resolve) => setTimeout(resolve, 0));
    text = tray(el, "background");
    expect(sent).toContain("wrist_assistant/page_images/list");
    expect(text).toContain(`aria-label="Built-in photos"`);
    expect(text).toContain("aria-label=Waves");
    expect(text).toContain("Your photos");
    // A library photo no page names can be deleted; a built-in one cannot.
    expect(text.match(/class="ps-photo-del"/g)?.length).toBe(1);
    expect(text).toContain("Upload a photo");
  });
});

// ── the changed dot ──────────────────────────────────────────────────────

describe("the changed dot", () => {
  function tileHost(tile: WatchPageTile): TileSettingsHost {
    const page = hallPage({ items: [tile] });
    const el = editor(page, tile.id as string);
    return el.tileSettingsHost(el.currentPage()!, tile)!;
  }

  it("Text: not for the iPhone app's stored defaults, yes for a weight, a size or a hidden label of the tile's own", () => {
    expect(watchTileSectionChanged(tileHost(DIMMER_TILE), "text")).toBe(false);
    expect(watchTileSectionChanged(tileHost({ ...DIMMER_TILE, labelFontWeight: "regular" }), "text")).toBe(false);
    expect(watchTileSectionChanged(tileHost({ ...DIMMER_TILE, labelFontWeight: "bold" }), "text")).toBe(true);
    expect(watchTileSectionChanged(tileHost({ ...DIMMER_TILE, labelFontSizeOverride: 12 }), "text")).toBe(true);
    expect(watchTileSectionChanged(tileHost({ ...DIMMER_TILE, showLabel: false }), "text")).toBe(true);
    // The label is the Name card's.
    expect(watchTileSectionChanged(tileHost({ ...DIMMER_TILE, customLabel: "Desk" }), "text")).toBe(false);
  });

  it("Action: only for a stored action that differs from what the watch does without it", () => {
    expect(watchTileSectionChanged(tileHost(DIMMER_TILE), "action")).toBe(false);
    expect(watchTileSectionChanged(tileHost({ ...DIMMER_TILE, singleTapAction: "openControl" }), "action")).toBe(true);
    // Show tile is the Visibility card's now.
    expect(watchTileSectionChanged(tileHost({ ...DIMMER_TILE, hideWhenInactive: true }), "action")).toBe(false);
    expect(watchTileSectionChanged(tileHost({ ...DIMMER_TILE, showWhenTemplate: "{{ true }}" }), "action")).toBe(false);
  });

  it("Visibility: for any Show tile choice but Always, and not for a blank template", () => {
    expect(watchTileSectionChanged(tileHost(DIMMER_TILE), "visibility")).toBe(false);
    expect(watchTileSectionChanged(tileHost({ ...DIMMER_TILE, hideWhenInactive: true }), "visibility")).toBe(true);
    expect(watchTileSectionChanged(tileHost({ ...DIMMER_TILE, hideWhenInactive: false }), "visibility")).toBe(false);
    const showWhen = { comparisonOperator: "eq", entityId: "person.alex", state: "home" };
    expect(watchTileSectionChanged(tileHost({ ...DIMMER_TILE, showWhen }), "visibility")).toBe(true);
    expect(watchTileSectionChanged(tileHost({ ...DIMMER_TILE, showWhenTemplate: "{{ is_state('sun.sun', 'below_horizon') }}" }), "visibility")).toBe(true);
    expect(watchTileSectionChanged(tileHost({ ...DIMMER_TILE, showWhenTemplate: "   " }), "visibility")).toBe(false);
  });

  it("Icon: for a size or shadow of the tile's own, or an icon away from the kind's", () => {
    expect(watchTileSectionChanged(tileHost(DIMMER_TILE), "icon")).toBe(false);
    expect(watchTileSectionChanged(tileHost({ ...DIMMER_TILE, iconSizeOverride: 24 }), "icon")).toBe(true);
    expect(watchTileSectionChanged(tileHost({ ...DIMMER_TILE, iconShadow: true }), "icon")).toBe(true);
    expect(watchTileSectionChanged(tileHost({ ...DIMMER_TILE, icon: "star.circle" }), "icon")).toBe(true);
  });

  it("is drawn after a row's name and a part's title, the part's with its Reset, marked on its card or its section's head and counted in the head", () => {
    const bold = { ...DIMMER_TILE, labelFontWeight: "bold" };
    const dotted = (text: string) => partCards(text).filter(([, dot]) => dot).map(([id]) => id);
    const headDots = (text: string) => [...text.matchAll(/<span class="ff-t">([^<]+)<i class="ff-dot"/g)].map((m) => m[1]);
    const path = (text: string) => text.slice(text.indexOf(`<div class="ts-head-path">`), text.indexOf(`<div class="ts-head-f ts-head-name">`));
    let text = drawn(editor(hallPage({ items: [bold] }), DIMMER));
    expect(onRow(text, "name")).toMatch(/<div class="ts-row-n" title=Name><b>Name<\/b><span class="ts-dot" title="Not the default"><\/span><\/div>/);
    expect(onRow(text, "icon")).not.toContain("ts-dot");
    // Background and effects wears no dot while its parts are the defaults.
    expect(group(text, "back")).not.toContain("ts-dot");
    expect(group(text, "back")).not.toContain("ts-sec-reset");
    // The Name's row is in the Name card: that card alone wears the dot, and
    // so does the head of How it looks, which holds it.
    expect(dotted(text)).toEqual(["name"]);
    expect(partCard(text, "name")).toContain(`<span>Name</span><i class="ts-dot" title="Not the default"></i></h4>`);
    expect(headDots(text)).toEqual(["How it looks"]);
    expect(path(text)).toContain(`<i aria-hidden="true"></i><span>1 changed</span>`);
    // A border of the tile's own marks the Tile card, and the part carries
    // its Reset beside the dot.
    text = drawn(editor(hallPage({ items: [{ ...bold, borderStyle: "line" }] }), DIMMER));
    expect(group(text, "back")).toMatch(/<h4>Border<\/h4><span class="ts-dot" title="Not the default"><\/span><button type="button" class="ts-sec-reset"[^>]*>Reset<\/button>/);
    expect(dotted(text)).toEqual(["tile", "name"]);
    expect(headDots(text)).toEqual(["How it looks"]);
    expect(path(text)).toContain(`<i aria-hidden="true"></i><span>2 changed</span>`);
    // A tap animation of the tile's own marks What it does, on its head.
    text = drawn(editor(hallPage({ items: [{ ...DIMMER_TILE, iconTapAnimation: "slide" }] }), DIMMER));
    expect(headDots(text)).toEqual(["What it does"]);
    expect(dotted(text)).toEqual([]);
  });

  it("puts only that part back from its Reset, in one undo step", () => {
    const tile = { ...DIMMER_TILE, labelFontWeight: "bold", labelShadow: false, borderStyle: "line", iconSizeOverride: 30 };
    const el = editor(hallPage({ items: [tile] }), DIMMER);
    click(inspector(el), "title=Put border back to its defaults");
    const now = (el.currentPage()!.items as WatchPageTile[])[0]!;
    expect(now.borderStyle ?? "none").not.toBe("line");
    // The other parts keep theirs, a key both devices require too.
    expect(now.labelFontWeight).toBe("bold");
    expect(now.labelShadow).toBe(false);
    expect(now.iconSizeOverride).toBe(30);
    expect(group(flat(inspector(el)), "back")).not.toContain("ts-dot");
    // One undo step brings the border back.
    (el.draft as { undo(): boolean }).undo();
    expect((el.currentPage()!.items as WatchPageTile[])[0]!.borderStyle).toBe("line");
  });

  it("is drawn on the page bar's button of each part the page holds its own value in", () => {
    const dotted = (page: WatchPage) => barDots(editor(page));
    expect(dotted(hallPage({ pageTitleDisplayStyle: "glass" }))).toEqual(["title"]);
    // A switcher value of the page's own marks nothing: it is the switcher
    // line's own (`watchPageSwitcherChanged`).
    expect(dotted(hallPage({ switcherText: "Hall" }))).toEqual([]);
    // Theme: not for the watch's fallback theme, yes for another.
    expect(dotted(hallPage())).toEqual([]);
    expect(dotted(hallPage({ themeOverride: "ember" }))).toEqual(["theme"]);
    // More: for a page stored hidden.
    expect(dotted(hallPage({ isHidden: true }))).toEqual(["more"]);
  });

  it("the page's switcher and theme: not for stored defaults, yes for a value of the page's own", () => {
    expect(watchPageSwitcherChanged(hallPage())).toBe(false);
    expect(watchPageSwitcherChanged(hallPage({ switcherText: "Hall" }))).toBe(true);
    expect(watchPageSwitcherChanged(hallPage({ hideFromSwitcher: true }))).toBe(true);
    expect(watchPageSectionChanged(hallPage(), "theme")).toBe(false);
    expect(watchPageSectionChanged(hallPage({ useGradientColors: true }), "theme")).toBe(true);
    expect(watchPageSectionChanged(hallPage(), "page")).toBe(false);
    expect(watchPageSectionChanged(hallPage({ isHidden: true }), "page")).toBe(true);
  });
});
