// The page editor's inspector column, the complication editor's: for a tile,
// the top card with the head (Page back to the page, the Name), the main
// settings and a foot with the actions, then the Look card with its two runs
// and Hold and slide, with their changed dots. With no tile selected, the
// page's own view in the same look: the page's card (its Name, On each
// device, a line saying how to reach a tile, and Delete page), On the watch
// and In the page switcher under it, and the Look card beside them. None of
// the page's own cards fold. The editor holds the page in the library, its
// only mode.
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
import { watchTileSectionChanged } from "../src/watch-pages/tile-settings.js";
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

/** One card of the tile inspector (`ts-grp`, to the next card) or one run of
 * the Look card (`ts-run`, to the next run or card). */
function group(text: string, id: string): string {
  const found = new RegExp(`<section class="ts-(grp|run)[^"]*" data-group="?${id}"? `).exec(text);
  if (found === null) throw new Error(`no ${id} group`);
  const stop = found[1] === "grp" ? /<section class="ts-grp[ "]/g : /<section class="ts-(?:grp|run)[ "]/g;
  stop.lastIndex = found.index + 1;
  const next = stop.exec(text);
  return text.slice(found.index, next === null ? undefined : next.index);
}

/** The large rows' titles (`<div class="ts-top-lab">`) of a markup, in order. */
const topLabels = (part: string) => [...part.matchAll(/<div class="ts-top-lab">(?:<[^>]*>)*?<span>([^<]+)<\/span><\/div>/g)].map((m) => m[1]);

/** One row of What is on the tile, to the next row. */
function onRow(text: string, id: string): string {
  const at = text.indexOf(`data-row=${id} `);
  if (at < 0) throw new Error(`no ${id} row`);
  const next = text.indexOf(`<div class="ts-row `, at);
  return text.slice(at, next < 0 ? undefined : next);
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

type Editor = Record<string, unknown> & {
  renderInspector(page: WatchPage, tile: WatchPageTile | undefined, pages: readonly WatchPage[]): unknown;
  onKeyDown(e: unknown): void;
  tileSettingsHost(page: WatchPage, tile: WatchPageTile): TileSettingsHost | undefined;
  currentPage(): WatchPage | undefined;
  refuseGesture(reason: string): void;
  selectedTileId?: string;
  inspectorCols: number;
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

/** One part of the Look card (`.ps-part`): from its heading to the next part. */
function lookPart(text: string, section: "theme" | "background" | "title"): string {
  const look = card(text, "Look");
  const start = look.indexOf(`<div class="ps-part" data-section=${section}>`);
  if (start < 0) throw new Error(`no ${section} in Look`);
  const next = look.indexOf(`<div class="ps-part"`, start + 1);
  return look.slice(start, next < 0 ? undefined : next);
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
  it("reads Page to go back, at the start of the tile's head strip, the tile's name in the box after it", () => {
    const text = flat(inspector(editor(hallPage(), DIMMER)));
    // No breadcrumb head over a tile: the strip holds the path.
    expect(text).not.toContain(`<div class="insp-head">`);
    const strip = text.slice(text.indexOf(`<div class="pe-strip">`), text.indexOf(`<section class="ts-sec ts-top-part"`));
    expect(strip).toMatch(/<div class="ts-head-path"><button type="button" class="pe-path-back" title="Back to the page's settings"[^>]*>.*?Page<\/button><\/div>/s);
    expect(strip.indexOf(`class="ts-head-path"`)).toBeLessThan(strip.indexOf(`aria-label="Name"`));
    expect(strip).not.toContain("Show the page");
  });

  it("hides plain help until the bar's Help is on, with no Help of the inspector's own", () => {
    const el = editor(hallPage(), DIMMER);
    expect(flat(inspector(el))).toContain(`<div class="insp-body pe-tile-body" data-help=off>`);
    for (const tile of [DIMMER, undefined]) expect(flat(inspector(editor(hallPage(), tile)))).not.toContain(">Help<");
    el.helpOn = true;
    expect(flat(inspector(el))).toContain(`<div class="insp-body pe-tile-body" data-help=on>`);
  });

  it("goes back to the page's own cards from Page", () => {
    // Leaving a tile ends a drag on one of its numbers, at the window.
    vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
    const el = editor(hallPage(), DIMMER);
    click(inspector(el), `class="pe-path-back"`);
    expect(el.selectedTileId).toBeUndefined();
    const text = flat(inspector(el));
    // The page's view has no head of its own: its first card is the page's.
    expect(text).not.toContain(`<div class="insp-head">`);
    expect(text).toContain(`<section class="ts-top pe-pg-top" aria-label="Page">`);
    expect(text).toMatch(/<label class="field pe-page-name"><span>Name<\/span>\s*<input type="text" aria-label=Page name/);
    expect(text).not.toContain("pe-back");
    expect(text).not.toContain("pe-path-back");
    expect(text).toContain(`<h4 class="ts-grp-t">Look</h4>`);
  });

  it("has no Page | Tile switch: the page's settings show while no tile is selected", () => {
    for (const tile of [DIMMER, undefined]) {
      const text = flat(inspector(editor(hallPage(), tile)));
      expect(text).not.toContain("insp-tabs");
      expect(text).not.toContain(`role="tab"`);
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
  it("is not offered for a tile: no card folds but Hold and slide, and a fold kept from before is ignored", () => {
    storage.data[FOLD_STORE_KEY] = JSON.stringify({ "tile-settings:text": false, "tile-settings:icon": false, "tile-settings:border": false });
    const text = flat(inspector(editor(hallPage(), DIMMER)));
    expect(text).not.toContain("Collapse all");
    expect(text).not.toContain("Expand all");
    expect(text).not.toContain(`class="chev"`);
    // The one card that folds is Hold and slide, folded at first.
    expect(text.match(/data-open=/g)?.length).toBe(1);
    expect(group(text, "slide")).toContain("?data-open=false");
    // Every row and part draws its controls.
    const name = onRow(text, "name");
    expect(name).toContain("Show the name on the tile");
    expect(name).toContain("aria-label=Weight");
    expect(name).toContain("Font size");
    expect(onRow(text, "icon")).toContain("Icon size");
    expect(group(text, "back")).toContain("id=ts-body-border");
  });

  it("is gone from the page's view: its cards never fold, whatever the fold memory holds", () => {
    storage.data[FOLD_STORE_KEY] = JSON.stringify({ "page-settings:devices": false, "page-settings:look": false, "page-settings:switcher": false, "page-settings:watch": false });
    const text = flat(inspector(editor(hallPage())));
    for (const gone of ["Collapse all", "Expand all", `<div class="insp-head">`, "data-open=", `class="chev"`, `class="sum"`]) expect(text, gone).not.toContain(gone);
    // Each card draws its body.
    expect(text).toMatch(/<div class="pe-pg-devs" data-sec=page-settings:devices>\s*<div class="ts-top-lab">On each device<\/div>\s*<div class="oed">/);
    const look = card(text, "Look");
    for (const section of ["theme", "background", "title"]) expect(look, section).toContain(`id=ps-body-${section}`);
    expect(card(text, "On the watch")).toContain(`<span class="pe-ow-l">Smart page</span>`);
    expect(card(text, "In the page switcher")).toContain(`<fieldset class="ts-body pe-switcher"`);
  });

  it("is gone from a smart page too, whose Rules cards keep their own fold and the page's own cards none", () => {
    const el = editor(smartHall());
    click(inspector(el), "<h4>Rules<");
    const folded = Object.keys(JSON.parse(storage.data[FOLD_STORE_KEY]!));
    expect(folded).toEqual(["smart:rules"]);
    const text = flat(inspector(el));
    expect(text).not.toContain("Collapse all");
    expect(card(text, "Rules")).toContain("data-open=false");
    expect(card(text, "Header")).toContain("data-open=true");
    expect(card(text, "Look")).toContain("id=ps-body-theme");
    expect(card(text, "On the watch")).toContain("Live Updates");
  });
});

// ── the cards ────────────────────────────────────────────────────────────

describe("the tile's cards", () => {
  it("start with the top card, its head first and its foot last, then the Look card with its lead and two runs, then Hold and slide", () => {
    const el = editor(hallPage(), DIMMER);
    const text = flat(inspector(el));
    // The top card first, lit in the tile's own color: the head, then the
    // main settings, then the foot.
    expect(text).toMatch(/<div class="ts-root ts-insp" style=--ts-tile:#[0-9A-F]{6}>\s*<section class="ts-top" aria-label="Main settings">\s*<div class="pe-strip">/);
    expect(text.indexOf(`<div class="pe-strip">`)).toBeLessThan(text.indexOf(`<div class="ts-cards"`));
    expect(text.indexOf(`<div class="ts-cards"`)).toBeLessThan(text.indexOf(`data-group="look"`));
    const head = text.slice(text.indexOf(`<div class="ts-head ts-root"`), text.indexOf(`<section class="ts-sec ts-top-part"`));
    expect(head).not.toContain("<h4>");
    // The path, then the Name, then the Show on chips.
    expect(head.indexOf(`<div class="ts-head-path">`)).toBeLessThan(head.indexOf(`<span class="ts-top-lab">Name</span>`));
    expect(head).toContain(`aria-label="Name"`);
    expect(head.indexOf(`aria-label="Name"`)).toBeLessThan(head.indexOf(`<div class="pe-tile-screens"`));
    // No picture of the tile, no facts: the selected tile on the stage is the preview.
    for (const gone of ["pe-head-pic", "pe-head-tile", "ts-head-lead", "ts-head-mid", "ts-head-pills", "ts-pill"]) expect(head, gone).not.toContain(gone);
    // No actions in the head: they are the foot's.
    expect(head).not.toContain("ts-head-side");
    expect(head).not.toContain("Same on every device");
    expect(head).not.toContain("pe-screen-sw");
    const tileOn = head.slice(head.indexOf(`<div class="pe-tile-screens"`));
    expect(tileOn).toContain(`<span class="lt-lead">Show on</span>`);
    expect([...tileOn.matchAll(/<span class="lt-name">([^<]+)<\/span>/g)].map((m) => m[1])).toEqual(["Watch", "iPhone"]);
    // Both ticked: a light shows on the watch and on the iPhone.
    expect(tileOn.match(/aria-checked=true/g)?.length).toBe(2);
    // What the tile controls is the top card's first row, then what a tap
    // does, its animation, Ask first and Show it.
    const top = text.slice(text.indexOf(`<section class="ts-top" `), text.indexOf(`<div class="ts-cards"`));
    expect([...top.matchAll(/<section class="ts-sec ts-top-(?:part|rows)" data-part=(\w+)/g)].map((m) => m[1])).toEqual(["entity", "tap", "tapAnimation", "ask", "visibility"]);
    expect(top.slice(top.indexOf(`data-part=entity`))).toMatch(/<div class="ts-entity-pick">.*<span class="ent-name">Smart Plug Dimmer<\/span>/s);
    // The foot last: how many parts hold a value of their own with Reset
    // all, then the actions.
    const foot = top.slice(top.indexOf(`<div class="ts-head-side ts-head-foot"`));
    expect(top.indexOf(`data-part=visibility`)).toBeLessThan(top.indexOf(`<div class="ts-head-side ts-head-foot"`));
    expect(foot).toMatch(/<div class="ts-head-changed">.*<button type="button" class="link ts-reset-btn"[^>]*>Reset all<\/button>/s);
    const acts = [...foot.matchAll(/<button type="button" class="ghost[^>]*>\s*([A-Z][a-z]+(?: look)?)<\/button>/gs)].map((m) => m[1]);
    // No Hide: the chips in the head and under each picture say where it shows.
    expect(acts).toEqual(["Duplicate", "Copy look", "Paste look", "Delete"]);
    // No Find a setting: Jesse took it out on 2026-10-26.
    expect(text).not.toContain("Find a setting");
    expect(text).not.toContain("Preview as");
    expect(text).not.toContain("pe-tile-foot");
    expect(text).not.toContain("Take off");
    expect(text).not.toContain("pe-take-off");
    const body = text.slice(text.indexOf(`<div class="ts-cards"`));
    // No Name card any more, and the name's box is the head's alone.
    expect(body).not.toContain("name-sec");
    expect(body).not.toContain(`aria-label="Name"`);
    expect(text.match(/aria-label="Name"/g)?.length).toBe(1);
    // The cards, in their order. A light has nothing of its own kind.
    expect(groupTitles(body)).toEqual(["Look", "Hold and slide"]);
    expect(body).not.toContain("ts-grp-d");
    expect(body).not.toContain(`data-group="kind"`);
    expect(body).not.toContain(`class="ts-kind"`);
    // The Look card: its lead (the states, the colors, the icon and the
    // layout), then What is on the tile, then Background and effects.
    const look = group(body, "look");
    const lead = look.slice(look.indexOf(`<div class="ts-top ts-look-lead">`), look.indexOf(`data-group=on `));
    expect(topLabels(lead)).toEqual(["Each state", "Tile color", "Icon", "Icon color", "Layout"]);
    expect([...look.matchAll(/<h4 class="ts-run-t">([^<]+)/g)].map((m) => m[1])).toEqual(["What is on the tile", "Background and effects"]);
    expect([...group(body, "on").matchAll(/data-row=([\w:]+) data-part=/g)].map((m) => m[1])).toEqual(["icon", "name", "state:valueLabel", "state:textSize", "state:bar"]);
    const back = group(body, "back");
    expect([...back.matchAll(/<section class="ts-sec" data-part=(\w+)/g)].map((m) => m[1])).toEqual(["background", "border"]);
    // The background's one row names it, so it has no heading.
    expect(titles(back)).toEqual(["Border"]);
    expect(back).not.toContain("data-part=fill ");
    // No Size: dragging the tile or its corner on the stage moves and sizes it.
    expect(text).not.toContain("data-part=size");
    // Layout, in the Look card's lead: the ready made looks, and the live
    // tile and its tools behind Move the parts.
    const layout = lead.slice(lead.indexOf("data-part=arrange"));
    expect(layout).toContain("aria-label=Look");
    expect(layout).toMatch(/class="ghost ts-reset-btn ts-arr-open" aria-expanded=false[^>]*>Move the parts<\/button>/);
    expect(text).not.toContain("pe-presets");
    expect(text).not.toContain("pe-size-more");
  });

  it("stand the top card and the other cards at the left and the Look card at the right, in CSS alone, and the inspector keeps one width with or without a tile", () => {
    const css = editorCss();
    // The cards in their reading order, each kept whole.
    const text = flat(inspector(editor(hallPage(), DIMMER)));
    const at = [`<section class="ts-top" `, `<div class="ts-cards">`, `<section class="ts-grp ts-look" data-group="look"`, `<section class="ts-grp ts-fold ts-groups" data-group="slide"`].map((p) => text.indexOf(p));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(text).not.toContain("ts-g1");
    expect(text).not.toContain("pe-insp-col");
    expect(text).not.toContain("data-col=");
    // One grid: the cards are its own items, one column, then two with the
    // Look card at the right down the whole height.
    expect(css).toContain(".ts-cards { display: contents; }");
    expect(css).toContain(".ts-insp { display: grid; grid-template-columns: minmax(0, 1fr);");
    expect(css).toMatch(/@container insp \(min-width: 860px\) \{ \.ts-insp \{ grid-template-columns: minmax\(0, 1fr\) minmax\(0, 1fr\);/);
    expect(css).toContain(".ts-insp .ts-grp[data-group=\"look\"] { grid-column: 2; grid-row: 1 / -1; }");
    expect(css).not.toMatch(/\.ts-groups \{ columns:/);
    expect(css).not.toContain(".ts-g3");
    expect(css).not.toContain("ts-grp-rest");
    expect(css).not.toContain("ts-grp-row");
    expect(css).not.toContain("pe-tile-on");
    // Until the gutter is dragged (--pe-insp-col), one width with or without a tile.
    expect(css).toMatch(/\.layout\.pe-layout\.pe-wide \{\s*grid-template-columns: minmax\(0, 1fr\) 8px var\(--pe-insp-col, clamp\(340px, max\(38%, min\(62%, 100% - 640px\)\), 2200px\)\);/);
    // The head is the top card's and never sticks.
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

  it("put the tile's look back in one step with Reset tile, keeping its name and size", () => {
    const page = hallPage({ items: [{
      ...DIMMER_TILE, borderStyle: "line", backgroundPattern: "dots", iconSizeOverride: 30, labelFontWeight: "bold",
      iconShadow: true, labelShadow: false, iconTapAnimation: "slide",
    }, SPACER_TILE] });
    const el = editor(page, DIMMER);
    expect(flat(inspector(el))).toMatch(/<button type="button" class="link ts-reset-btn" \?disabled=false[^>]*>Reset all<\/button>/s);
    // Five parts hold a value of their own, the count the groups add up to:
    // Icon, Name, Background, Border and Tap animation.
    expect(flat(inspector(el))).toContain(`<i aria-hidden="true"></i><span>5 changed</span>`);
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
    expect(flat(inspector(el))).toMatch(/<button type="button" class="link ts-reset-btn" \?disabled=true/);
  });

  it("says why a drag on the stage was refused in the line under the bar", () => {
    const el = editor(hallPage(), DIMMER);
    el.refuseGesture("That size would cover a tile above or beside it, so the tile kept its size.");
    expect(el.note).toEqual({ kind: "warn", text: "That size would cover a tile above or beside it, so the tile kept its size." });
  });

  it("head the runs and their parts the same calm way: the title in sentence case, no badge, no fold", () => {
    const text = flat(inspector(editor(hallPage(), DIMMER)));
    const look = group(text, "look");
    for (const title of ["What is on the tile", "Background and effects"]) {
      expect(look, title).toContain(`<div class="ts-run-h"><h4 class="ts-run-t">${title}</h4></div>`);
    }
    // A part under a run keeps a quiet heading of its own.
    expect(group(text, "back")).toMatch(/<section class="ts-sec" data-part=border aria-label=Border>\s*<div class="ts-sec-h"><h4>Border<\/h4><\/div>/);
    // Each row of What is on the tile is headed by its name alone.
    expect([...group(text, "on").matchAll(/<div class="ts-row-n"[^>]*><b>([^<]+)<\/b>/g)].map((m) => m[1])).toEqual(["Icon", "Name", "Brightness", "Status", "Bar"]);
    for (const part of [look, group(text, "slide")]) {
      expect(part).not.toContain(`class="swatch"`);
      expect(part).not.toContain(`class="chev"`);
      expect(part).not.toContain("--c:");
    }
    const css = editorCss();
    expect(css).toContain(".ts-sec-h h4 { margin: 0; font-size: 12px; font-weight: 600; letter-spacing: 0; text-transform: none;");
    expect(css).toContain(".ts-run-t { margin: 0; font-size: 13px; font-weight: 600; letter-spacing: 0; text-transform: none;");
  });

  it("head the top card's large parts and the Look card's lead by a title on the left, and the rows under them by their own, with no heading", () => {
    const text = flat(inspector(editor(hallPage(), DIMMER)));
    const top = text.slice(text.indexOf(`<section class="ts-top" `), text.indexOf(`<div class="ts-cards"`));
    expect(top).not.toContain("<h4>");
    expect(topLabels(top)).toEqual(["Device", "When tapped"]);
    // Tap animation, Ask first and Show it: their rows name them.
    for (const [part, title] of [["tapAnimation", "Tap animation"], ["ask", "Ask first"], ["visibility", "Show it"]]) {
      expect(top, part).toMatch(new RegExp(`<section class="ts-sec ts-top-rows" data-part=${part} aria-label=${title}>\\s*<fieldset class="ts-body"`));
    }
    const lead = group(text, "look").slice(0, group(text, "look").indexOf(`data-group=on `));
    expect(lead).not.toContain("<h4>");
    expect(topLabels(lead)).toEqual(["Each state", "Tile color", "Icon", "Icon color", "Layout"]);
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
    const text = flat(inspector(editor(hallPage(), SPACER)));
    expect(text).not.toContain("name-sec");
    expect(text).not.toContain(`aria-label="Name"`);
    expect(text).not.toContain(`class="pe-st `);
    expect(text).toContain(`<span class="ts-head-none">No entity</span>`);
    // The Look card with Background and effects alone, with the chips in the
    // head: a run or a card with nothing in it is not drawn, and a spacer has
    // no Layout (it has no parts) and no Size (the stage sizes it).
    expect(groupTitles(text)).toEqual(["Look"]);
    expect([...text.matchAll(/<h4 class="ts-run-t">([^<]+)/g)].map((m) => m[1])).toEqual(["Background and effects"]);
    expect([...group(text, "back").matchAll(/<section class="ts-sec" data-part=(\w+)/g)].map((m) => m[1])).toEqual(["background", "border"]);
    expect(titles(group(text, "back"))).toEqual(["Border"]);
    expect(text).not.toContain("data-part=arrange");
    expect(text).toContain(`class="pe-tile-screens"`);
    expect(text).toContain(`<div class="ts-cards">`);
  });
});

describe("the inspector with no tile", () => {
  it("holds the page's settings: its card (the Name, On each device, the line and Delete page), then On the watch, In the page switcher and the Look card", () => {
    const text = flat(inspector(editor(hallPage())));
    // No head over the page's view, as a tile's has none: the page's card
    // comes first, lit in the first color of the page's theme.
    expect(text).not.toContain(`<div class="insp-head">`);
    expect(text).toMatch(/<div class="pe-page-insp">\s*<div class="ts-root ts-insp pe-pg" style=--ts-tile:#[0-9A-F]{6}>\s*<section class="ts-top pe-pg-top" aria-label="Page">/);
    const top = text.slice(text.indexOf(`<section class="ts-top pe-pg-top"`), text.indexOf(`<div class="pe-pg-side">`));
    const order = ["aria-label=Page name", `<div class="ts-top-lab">On each device</div>`, `<div class="ts-head-side ts-head-foot pe-pg-foot"`, "Click a tile to edit it.", ">Delete page</button>"].map((p) => top.indexOf(p));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    // The other cards, each in the tile inspector's look: no badge, no fold.
    expect(pageTitles(text)).toEqual(["On the watch", "In the page switcher", "Look"]);
    expect(card(text, "On the watch")).toMatch(/^<section class="ts-grp pe-pg-card" data-group=watch data-sec=page-settings:watch>/);
    expect(card(text, "In the page switcher")).toMatch(/^<section class="ts-grp pe-pg-card" data-group=switcher data-sec=page-settings:switcher>/);
    expect(card(text, "Look")).toMatch(/^<section class="ts-grp ts-look pe-pg-card ps-look" data-group="look" data-sec=page-settings:look /);
    expect(card(text, "Look")).toContain(`style=--wa-sec:${SECTION_COLOR.look}>`);
    for (const title of ["On the watch", "In the page switcher", "Look"]) {
      expect(card(text, title), title).not.toContain(`class="swatch"`);
      expect(card(text, title), title).not.toContain(`class="chev"`);
      expect(card(text, title), title).not.toContain(`class="sum"`);
    }
    expect(text).not.toContain("above the watch");
    // No duplicate page action exists, so none is offered.
    expect(text).not.toContain("Duplicate page");
  });

  it("stands the page's card and the cards under it at the left and the Look card at the right, by CSS alone", () => {
    const text = flat(inspector(editor(hallPage())));
    expect(text).not.toContain("pe-insp-cols");
    expect(text).not.toContain("--pe-cols");
    const at = [`<section class="ts-top pe-pg-top"`, `<div class="pe-pg-side">`, `<section class="ts-grp ts-look pe-pg-card`].map((p) => text.indexOf(p));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(pageTitles(text.slice(at[1], at[2]))).toEqual(["On the watch", "In the page switcher"]);
    const css = editorCss();
    // Narrow, one column: the page's card, the Look card, then the rest.
    expect(css).toContain(".pe-pg > .pe-pg-top { order: 1; }");
    expect(css).toContain(".pe-pg > .ts-grp.ts-look { order: 2; }");
    expect(css).toMatch(/\.pe-pg > \.pe-pg-side \{ order: 3; display: flex; flex-direction: column;/);
    // Wide, the tile inspector's two columns, the Look card at the right down the whole height.
    expect(css).toContain("@container insp (min-width: 860px) { .pe-pg.ts-insp { grid-template-rows: auto 1fr; }");
    expect(css).toContain(".pe-pg > .pe-pg-top { grid-column: 1; grid-row: 1; }");
    expect(css).toContain(".pe-pg > .pe-pg-side { grid-column: 1; grid-row: 2; }");
    expect(css).toContain(".pe-pg > .ts-grp.ts-look { grid-column: 2; grid-row: 1 / -1; }");
  });

  it("says to add a tile on a page with none", () => {
    const text = flat(inspector(editor(hallPage({ items: [] }))));
    expect(text).toContain("No tiles yet.");
    expect(text).toContain("Add a tile</span></button>");
    expect(text).not.toContain("Click a tile to edit it.");
  });

  it("holds the Smart Page switch in On the watch with its line, and no Hidden: Hide here is each device's own", () => {
    const el = editor(hallPage());
    const watch = card(flat(inspector(el)), "On the watch");
    expect(watch).not.toContain(`<span class="pe-ow-l">Hidden</span>`);
    expect(watch).toContain(`<span class="pe-ow-l">Smart page</span><span class="pe-ow-d">Fills itself from its rules with what is on right now.</span>`);
    expect(watch).not.toContain("sec-dot");
    // The page's own rows of a smart page are not on a plain page.
    expect(watch).not.toContain("Live Updates");
    expect(watch).not.toContain("ts-grp-n");
    // A page stored hidden wears the card's changed mark.
    expect(card(flat(inspector(editor(hallPage({ isHidden: true })))), "On the watch")).toContain(`<h4 class="ts-grp-t">On the watch</h4><span class="ts-grp-n"><i aria-hidden="true"></i>changed</span>`);
  });

  it("on a smart page holds the Rules cards in the Rules color, and the rule's own, then the page's own with the smart rows", () => {
    const text = flat(inspector(editor(smartHall())));
    expect(text).not.toContain(`<div class="insp-head">`);
    // The page's card first, then the Rules cards under it, then the page's own.
    expect(text.indexOf(`<section class="ts-top pe-pg-top"`)).toBeLessThan(text.indexOf("<h4>Rules"));
    expect(pageTitles(text)).toEqual(["Rules", "Header", "Icon and color", "State", "Text", "Border", "Action", "Size", "Background", "On the watch", "In the page switcher", "Look"]);
    for (const title of ["Rules", "Header"]) {
      expect(card(text, title), title).toContain(`--c:${SMART_SECTION_BADGE.color}`);
      expect(card(text, title), title).toContain(swatch("states"));
    }
    // The smart page's own rows sit under its switch.
    const watch = card(text, "On the watch");
    expect(watch).toContain(`id="sm-body-page"`);
    expect(watch).toContain("Live Updates");
    expect(watch.indexOf(">Smart page<")).toBeLessThan(watch.indexOf("Live Updates"));
    expect(text).toContain("Click a tile to pick its rule.");
    expect(text).not.toContain("above the watch");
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
    expect(top).toMatch(/<p class="hint keep ts-picked-off">Shown when one tile is picked: When tapped, [^<]*Show it, Hold and slide\.<\/p>/);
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

describe("the Look card", () => {
  it("reads Theme, Background and Page title, each a part under its heading with its own rows", () => {
    const look = card(flat(inspector(editor(hallPage()))), "Look");
    expect([...look.matchAll(/<div class="ps-part" data-section=(\w+)>\s*<div class="ts-sub-h ps-sub-h" data-section=(\w+)>/g)].map((m) => [m[1], m[2]])).toEqual([["theme", "theme"], ["background", "background"], ["title", "title"]]);
    const headings = [...look.matchAll(/<div class="ts-sub-h ps-sub-h" data-section=(\w+)><span>([^<]+)<\/span>/g)].map((m) => [m[1], m[2]]);
    expect(headings).toEqual([["theme", "Theme"], ["background", "Background"], ["title", "Page title"]]);
    for (const section of ["theme", "background", "title"]) {
      expect(look).toContain(`<fieldset class="ts-body" id=ps-body-${section}`);
    }
    expect(look).toContain("Decoration");
    // How the page shows in the page switcher is set in the menu editor.
    expect(look).not.toContain("Switcher");
  });

  it("draws each theme as a picture of three of its colors on its background, its name under it, the page's one picked", () => {
    const theme = lookPart(flat(inspector(editor(hallPage()))), "theme");
    expect(theme).toContain(`aria-label="Page theme"`);
    const buttons = [...theme.matchAll(/<button type="button" role="radio" class="ps-theme ([^"]*)" aria-checked=(\w+) title=([^\n]+)\n\s+style=([^\s>]+)/g)];
    expect(buttons.length).toBe(10);
    for (const [, , , , style] of buttons) expect(style).toMatch(/^--ps-a:[^;]+;--ps-b:[^;]+;--ps-c:[^;]+;--ps-g:/);
    const on = buttons.filter((m) => m[2] === "true");
    expect(on.map((m) => m[1])).toEqual(["on"]);
    expect(on[0]![3]).toBe(watchThemeDisplayName("neonLagoon"));
    expect(theme).toContain(`<span class="ps-theme-nm">${watchThemeDisplayName("neonLagoon")}</span>`);
  });

  it("never folds and says no summary: a title style and a gradient theme show as its rows", () => {
    storage.data[FOLD_STORE_KEY] = JSON.stringify({ "page-settings:look": false });
    const look = card(flat(inspector(editor(hallPage({ pageTitleDisplayStyle: "glass", useGradientColors: true })))), "Look");
    expect(look).toMatch(/^<section class="ts-grp ts-look pe-pg-card ps-look" data-group="look" [^>]*>\s*<div class="ts-grp-h"><h4 class="ts-grp-t">Look<\/h4>/);
    for (const gone of ["data-open=", `class="sum"`, `class="chev"`, "ts-fold"]) expect(look, gone).not.toContain(gone);
    // Its heading is a title, never a button.
    const head = look.slice(0, look.indexOf(`<div class="sec-b ps-look-b">`));
    expect(head).not.toContain("<button");
    expect(head).not.toContain("@click=");
    expect([...look.matchAll(/<div class="ps-part" data-section=(\w+)>/g)].map((m) => m[1])).toEqual(["theme", "background", "title"]);
    expect(look).toContain(`<fieldset class="ts-body" id=ps-body-title`);
  });

  it("ends with Reset page only while the page holds something a reset would change", () => {
    // The page as the phone's reset leaves it: nothing to reset.
    const reset = resetWatchPage({ schemaVersion: 1, pages: [hallPage()] } as unknown as WatchPagesDocument, PAGE);
    const untouched = (reset as unknown as { pages: WatchPage[] }).pages[0]!;
    expect(card(flat(inspector(editor(untouched))), "Look")).not.toContain("Reset page");
    const look = card(flat(inspector(editor(hallPage({ pageTitleDisplayStyle: "glass" })))), "Look");
    expect(look).toContain(`<span class="ps-reset">`);
    expect(look).toContain(">Reset page</button>");
    expect(look.indexOf("Reset page")).toBeGreaterThan(look.indexOf(`id=ps-body-title`));
    // A photo is something a reset changes.
    expect(card(flat(inspector(editor({ ...untouched, backgroundImageId: "preset_waves" } as WatchPage))), "Look")).toContain(">Reset page</button>");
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
    let text = lookPart(flat(inspector(el)), "background");
    expect(text).not.toContain("set on the phone");
    expect(text).toMatch(/aria-checked=true\s+class=on[^>]*>Image</);
    expect(text).toContain("Opacity");
    expect(text).toContain("Blur");
    expect(text).toContain(">Remove</button>");
    await new Promise((resolve) => setTimeout(resolve, 0));
    text = lookPart(flat(inspector(el)), "background");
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

  it("is drawn after a row's name and a part's title, the part's with its Reset, and counted on its card's head", () => {
    const bold = { ...DIMMER_TILE, labelFontWeight: "bold" };
    let text = flat(inspector(editor(hallPage({ items: [bold] }), DIMMER)));
    expect(onRow(text, "name")).toMatch(/<div class="ts-row-n" title=Name><b>Name<\/b><span class="ts-dot" title="Not the default"><\/span><\/div>/);
    expect(onRow(text, "icon")).not.toContain("ts-dot");
    expect(group(text, "back")).not.toContain("ts-dot");
    expect(group(text, "back")).not.toContain("ts-sec-reset");
    expect(group(text, "look")).toContain(`<h3 class="ts-grp-t">Look</h3><span class="ts-grp-n"><i aria-hidden="true"></i>1 changed</span>`);
    expect(group(text, "slide")).not.toContain("ts-grp-n");
    // A part under a run carries its Reset beside the dot.
    text = flat(inspector(editor(hallPage({ items: [{ ...bold, borderStyle: "line" }] }), DIMMER)));
    expect(group(text, "back")).toMatch(/<h4>Border<\/h4><span class="ts-dot" title="Not the default"><\/span><button type="button" class="ts-sec-reset"[^>]*>Reset<\/button>/);
    expect(group(text, "look")).toContain(`<span class="ts-grp-n"><i aria-hidden="true"></i>2 changed</span>`);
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

  it("is counted on the Look card's head and drawn beside the heading of each part the page holds its own value in", () => {
    const dotted = (text: string) => [...card(text, "Look").matchAll(/data-section=(\w+)><span>[^<]+<\/span><span class="ps-sub-dot"/g)].map((m) => m[1]);
    const titled = flat(inspector(editor(hallPage({ pageTitleDisplayStyle: "glass" }))));
    expect(dotted(titled)).toEqual(["title"]);
    expect(card(titled, "Look")).toContain(`<h4 class="ts-grp-t">Look</h4><span class="ts-grp-n"><i aria-hidden="true"></i>1 changed</span>`);
    // A switcher value of the page's own marks nothing: it is the menu
    // editor's now (`watchPageSwitcherChanged`).
    const switcher = flat(inspector(editor(hallPage({ switcherText: "Hall" }))));
    expect(dotted(switcher)).toEqual([]);
    expect(card(switcher, "Look")).not.toContain("ts-grp-n");
    // Theme: not for the watch's fallback theme, yes for another.
    expect(dotted(flat(inspector(editor(hallPage()))))).toEqual([]);
    expect(dotted(flat(inspector(editor(hallPage({ themeOverride: "ember" })))))).toEqual(["theme"]);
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
