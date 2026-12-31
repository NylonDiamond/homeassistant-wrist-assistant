// The page editor's inspector column. For a tile: the tile itself with what
// each touch does, then its settings in four tabs, and a foot with the actions.
// With no tile selected, the page's own settings in four tabs, after an auto or
// map page's own cards.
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
import { openPaneOf } from "../src/watch-pages/tile-panes.js";
import { watchTileSectionChanged } from "../src/watch-pages/tile-settings.js";
import {
  WATCH_NAME_BADGE,
  WATCH_TILE_SECTION_BADGES,
  WATCH_TILE_SETTINGS_SECTION_TITLES,
  type WatchTileSettingsSection,
  watchTileKindColor,
} from "../src/watch-pages/tile-settings-options.js";
import "../src/watch-pages/page-editor.js";
import { everyDrawn, openFolds, openPane } from "./every-pane.js";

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

/** The cards' titles of the page's view, in order: the folding cards' and
 * the plain cards'. */
const pageTitles = (part: string) => [...part.matchAll(/<h4(?: class="ts-grp-t")?>([^<]+)/g)].map((m) => m[1]);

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
  renderPagePane(page: WatchPage, settings: readonly unknown[]): unknown;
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

/** The tabs of a tile or a page, each with whether it is open. */
const tabs = (text: string) => [...text.matchAll(/role="tab" class=[^>]*?aria-selected=(\w+)[^>]*>([^<]+)/g)].map((m) => [m[2]!, m[1]!] as const);
/** The tabs that wear the changed dot. */
const marked = (text: string) => [...text.matchAll(/role="tab" class=[^>]*>([^<]+)<i class="tp-dot"/g)].map((m) => m[1]);
/** The parts of the page's settings that are drawn. */
const sections = (text: string) => [...text.matchAll(/<div class="ps-part" data-section="?(\w+)"?>/g)].map((m) => m[1]);

/** The page's settings with one of their tabs open. */
function tray(el: Editor, id: "look" | "colors" | "back" | "more"): string {
  el.uiState.set("page:tab", id);
  return flat(el.renderPagePane(el.currentPage()!, []));
}

/** The hall as the phone's reset leaves it. */
const resetPage = () => (resetWatchPage({ schemaVersion: 1, pages: [hallPage()] } as unknown as WatchPagesDocument, PAGE) as unknown as { pages: WatchPage[] }).pages[0]!;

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
  it("shows the tile first with what each touch does, then the tabs, then the foot, with no way back to a page", () => {
    const text = drawn(editor(hallPage(), DIMMER));
    expect(text).not.toContain(`<div class="insp-head">`);
    const at = [`<section class="tp-top"`, "data-part=entity", ">Tap<", ">Slide up or down<", ">Slide left or right<", ">Keep holding<", `<div class="tp-tabs" role="tablist"`, `<div class="ts-head-side ts-head-foot"`].map((p) => text.indexOf(p));
    expect(at.every((i) => i >= 0), String(at)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(tabs(text)).toEqual([["Design", "true"], ["Customize", "false"], ["Interactions", "false"], ["More", "false"]]);
    // The right side is always the tile's, and its size is set on the stage.
    for (const gone of ["pe-path-back", "Back to page", "Show the page", "pe-back", `aria-label="Width"`]) expect(text, gone).not.toContain(gone);
    const acts = [...text.slice(at[7]).matchAll(/<button type="button" class="ghost[^>]*>\s*([A-Z][a-z]+(?: look| tile)?)<\/button>/gs)].map((m) => m[1]);
    expect(acts).toEqual(["Duplicate", "Copy look", "Paste look", "Remove"]);
    // Paste look stays hidden until a look is copied.
    expect(text).toMatch(/class="ghost pe-strip-paste" \?hidden=true \?disabled=true/);
  });

  it("hides plain help until Hints is on, with no Help of the inspector's own", () => {
    const el = editor(hallPage(), DIMMER);
    expect(drawn(el)).toMatch(/<div class="insp-body pe-tile-body[^"]*" data-help=off>/);
    for (const tile of [DIMMER, undefined]) expect(drawn(editor(hallPage(), tile))).not.toContain(">Help<");
    el.helpOn = true;
    expect(drawn(el)).toMatch(/<div class="insp-body pe-tile-body[^"]*" data-help=on>/);
  });

  it("shows one tab at a time, and one part of Customize", () => {
    const el = editor(hallPage(), DIMMER);
    click(inspector(el), `>Customize<`);
    expect(tabs(drawn(el))[1]).toEqual(["Customize", "true"]);
    const part = () => [...drawn(el).matchAll(/<section class="tp-block" data-p=(\w+)/g)].map((m) => m[1]);
    const subs = () => [...drawn(el).slice(drawn(el).indexOf(`<div class="tp-subs"`), drawn(el).indexOf(`<section class="tp-block"`)).matchAll(/aria-pressed=(\w+)[^>]*>([^<]+)</g)].map((m) => [m[2], m[1]]);
    expect(subs()).toEqual([["Color", "true"], ["Icon", "false"], ["Name", "false"], ["Value", "false"], ["Layout", "false"]]);
    expect(part()).toEqual(["color"]);
    click(inspector(el), ">Name<");
    expect(part()).toEqual(["name"]);
    click(inspector(el), ">Interactions<");
    expect(part()).toEqual(["tap"]);
    click(inspector(el), ">More<");
    expect(part()).toEqual(["shows"]);
    expect(drawn(el)).toContain("Watch shortcuts");
  });

  it("gives each family of tile its own chip color, grey for the rest", () => {
    expect(watchTileKindColor("light")).not.toBe(watchTileKindColor("switch"));
    expect(watchTileKindColor("script")).toBe(watchTileKindColor("automation"));
    expect(watchTileKindColor("page")).toBe(watchTileKindColor("cover"));
    expect(watchTileKindColor("vacuum")).toBe(watchTileKindColor("webhook_inbox"));
  });
});

describe("the lines that open", () => {
  it("keep the column's width at any width of the editor, and one dragged on a wide screen there alone", () => {
    const el = editor(hallPage(), DIMMER) as Editor & { inspectorColumnStyle(): string };
    el.inspectorWidth = 395;
    el.hostWidth = 1100;
    const standard = el.inspectorColumnStyle();
    expect(standard).toContain("395px");
    // From 1200 the stage takes a third of the editor, as much as one upright
    // device needs, and from 2000 half.
    for (const [width, column] of [[1920, 1240], [2000, 1000], [3750, 1875]]) {
      el.hostWidth = width;
      expect(el.inspectorColumnStyle()).toContain(`--pe-insp-col:${column}px`);
    }
    el.wideInspectorWidth = 1350;
    el.hostWidth = 1100;
    expect(el.inspectorColumnStyle()).toBe(standard);
    el.hostWidth = 3750;
    expect(el.inspectorColumnStyle()).toContain("--pe-insp-col:1350px");
  });

  it("are shut at first, stay as they were left on the next tile, and open for a jump to what is under them", () => {
    const desk = { ...DIMMER_TILE, id: "C3A0E000-0000-4000-8000-0000000000C4", entityId: "light.desk", gridRow: 4 };
    const el = editor(hallPage({ items: [DIMMER_TILE, desk] }), DIMMER);
    const line = (title: string) => new RegExp(`aria-expanded=(\\w+)[^>]*>\\s*<span>${title}</span>`).exec(drawn(el))?.[1];
    openPane(el.uiState, "color");
    expect(line("Pattern, motion and border")).toBe("false");
    expect(drawn(el)).not.toContain("data-part=border");
    click(inspector(el), "Pattern, motion and border");
    expect(line("Pattern, motion and border")).toBe("true");
    expect(drawn(el)).toContain("data-part=border");
    el.selectedTileId = desk.id;
    expect(line("Pattern, motion and border")).toBe("true");
    openPaneOf(el.uiState, "action");
    expect(tabs(drawn(el))[3]).toEqual(["More", "true"]);
    expect(line("Watch shortcuts")).toBe("true");
    openPaneOf(el.uiState, "text");
    expect(line("Font, color and shadow")).toBe("true");
  });
});

// ── the cards ────────────────────────────────────────────────────────────

describe("the tile's cards", () => {
  it("hold every part of a light, each in one place", () => {
    const el = editor(hallPage(), DIMMER);
    const text = flat(everyDrawn(el.uiState, () => inspector(el)));
    for (const part of ["arrange", "color", "icon", "iconColor", "text", "state", "background", "border", "tapAnimation", "ask", "visibility", "action"]) expect(text, part).toMatch(new RegExp(`data-part=(")?${part}\\b`));
    expect(text).toContain(`<div class="ts-pad" role="group" aria-label="Hold and slide directions">`);
    expect(text).toMatch(/<input type="text" aria-label="Name"[^>]*placeholder=Smart Plug Dimmer/);
    // No Size: dragging the tile or its corner on the stage moves and sizes it.
    for (const gone of ["data-part=size", "pe-presets", "pe-size-more", "Find a setting", "Preview as", "Works as", "pe-tile-screens", "Collapse all"]) expect(text, gone).not.toContain(gone);
  });

  it("are of the tile's own kind: a person has its own part first, a spacer its color alone", () => {
    const person = { ...DIMMER_TILE, id: "C3A0E000-0000-4000-8000-0000000000C3", entityId: "person.anna", gridRow: 8 };
    const three = editor(hallPage({ items: [DIMMER_TILE, SPACER_TILE, person] }), person.id);
    expect(tabs(flat(inspector(three))).map(([name]) => name)).toEqual(expect.arrayContaining(["Customize", "Interactions", "More"]));
    three.selectedTileId = SPACER;
    const text = flat(everyDrawn(three.uiState, () => inspector(three)));
    expect(tabs(drawn(three)).map(([name]) => name)).toEqual(["Customize"]);
    for (const part of ["background", "border"]) expect(text, part).toContain(`data-part=${part}`);
    // It has no name, no device, no parts to lay out and nothing a tap does.
    for (const gone of [`aria-label="Name"`, "data-part=entity", "data-part=arrange", "data-part=tap", ">Hold and slide<"]) expect(text, gone).not.toContain(gone);
  });

  it("are as wide with a tile as without one", () => {
    for (const tile of [DIMMER, undefined]) {
      const el = editor(hallPage(), tile) as Editor & { inspectorColumnStyle(): string };
      expect(el.inspectorColumnStyle(), String(tile)).toBe("--pe-insp-col:clamp(340px, 446px, calc(100% - 428px))");
    }
    expect(editorCss()).toMatch(/\.layout\.pe-layout\.pe-wide \{\s*grid-template-columns: minmax\(0, 1fr\) 8px var\(--pe-insp-col, /);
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

  it("put the tile's look back in one step with Reset look in the foot, keeping its name and size", () => {
    const page = hallPage({ items: [{
      ...DIMMER_TILE, borderStyle: "line", backgroundPattern: "dots", iconSizeOverride: 30, labelFontWeight: "bold",
      iconShadow: true, labelShadow: false, iconTapAnimation: "slide",
    }, SPACER_TILE] });
    const el = editor(page, DIMMER);
    expect(drawn(el)).toMatch(/<button type="button" class=ghost[^ ]* \?disabled=false[^>]*>Reset look<\/button>/);
    click(inspector(el), ">Reset look</button>");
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
    // Nothing left to reset.
    expect(drawn(el)).not.toContain("Reset look");
    // One undo step brings the look back.
    (el.draft as { undo(): boolean }).undo();
    expect((el.currentPage()!.items as WatchPageTile[])[0]).toMatchObject({ borderStyle: "line", backgroundPattern: "dots", iconSizeOverride: 30, labelFontWeight: "bold" });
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

});

describe("the inspector with no tile", () => {
  it("holds the page's own settings in four tabs, with a line on how to change one tile", () => {
    const el = editor(hallPage());
    const side = drawn(el);
    expect(side).toContain("<h3>Hall page</h3>");
    expect(side).toContain("To change one tile, click it.");
    expect(tabs(side)).toEqual([["Look", "true"], ["Colors", "false"], ["Background", "false"], ["More", "false"]]);
    for (const gone of [`<div class="insp-head">`, "<h2>Page settings</h2>", `class="tile-list"`, "pe-start", "pe-page-row:", "Delete page", "Duplicate page"]) expect(side, gone).not.toContain(gone);
    click(inspector(el), ">Colors<");
    expect(tabs(drawn(el))[1]).toEqual(["Colors", "true"]);
    expect(sections(drawn(el))).toEqual(["theme"]);
    // More: how long the page is, its title, each device, the page switcher,
    // then the whole page's actions.
    const more = tray(el, "more");
    const order = [">One screen</button>", ">Scrolls</button>", ">Tidy up</button>", "<h3>Page title</h3>", "<h3>On each device</h3>", "<h3>Page switcher</h3>", `<div class="pb-end"`, ">Delete page</button>"].map((p) => more.indexOf(p));
    expect(order.every((i) => i >= 0), String(order)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    // An auto page has its own part there too.
    expect(tray(editor(smartHall()), "more")).toContain("<h3>Auto page options</h3>");
  });

  it("says how to start on a page with no tile", () => {
    const text = drawn(editor(hallPage({ items: [] })));
    expect(text).toContain("Add a tile to start.");
    expect(text).not.toContain("click it");
  });

  it("holds the switcher in one line with its Hidden switch under More, and no part for a page of tiles' kind", () => {
    const el = openSwitcher(editor(hallPage()));
    const more = tray(el, "more");
    const line = more.slice(more.indexOf(`<div class="sw-line"`), more.indexOf(`<div class="pb-end"`));
    expect(line).toContain(`<span class="sw-line-l">In the switcher</span>`);
    expect([...line.matchAll(/role="radio" class=(on)? aria-checked=(\w+)[^>]*>(Name|Icon)</g)].map((m) => [m[3], m[2]])).toEqual([["Name", "true"], ["Icon", "false"]]);
    expect(line).toMatch(/<label class="pe-switch sw-line-hide"[^>]*><span>Hidden<\/span>\s*<input type="checkbox" role="switch" \.checked=false/);
    // Its label, icon and color open under it.
    expect(line).toContain(`class="sw-line-more on" aria-expanded=true`);
    expect(line).toContain(`<fieldset class="ts-body pe-switcher sw-line-x"`);
    // No On the watch, no Smart or Auto page switch, no Map page switch.
    for (const gone of ["pe-page-row:", "On the watch", "Smart page", "Auto page", "pe-map-switch", "Make it a normal page"]) expect(more, gone).not.toContain(gone);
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
    // No start card and nothing to pick: the rules cards, then the page's own
    // settings.
    for (const gone of ["pe-start", "pe-pick", "pe-rows-h", "pe-page-row:", "above the watch", "Live Updates"]) expect(text, gone).not.toContain(gone);
    expect(pageTitles(text.slice(0, text.indexOf(`<div class="pgp-head">`)))).toEqual(["What it shows", "Header", "Icon and color", "State", "Text", "Border", "Action", "Size", "Background"]);
    for (const title of ["What it shows", "Header"]) {
      expect(card(text, title), title).toContain(`--c:${SMART_SECTION_BADGE.color}`);
      expect(card(text, title), title).toContain(swatch("states"));
    }
    expect(text.indexOf("<h4>Background<")).toBeLessThan(text.indexOf(`<div class="pgp-head">`));
    // The auto page's own rows sit in its options under More, with the way
    // back to a page of tiles under them.
    const more = tray(el, "more");
    expect(more).toContain("<h3>Auto page options</h3>");
    const own = card(more, "Auto page");
    expect(own).toContain(`id="sm-body-page"`);
    expect(own).toContain("Live Updates");
    expect(own.indexOf("Live Updates")).toBeLessThan(own.indexOf(">Make it a normal page</button>"));
    expect(own).not.toContain("ts-grp-n");
    // A page stored hidden wears the card's changed mark, and More the dot.
    expect(marked(text)).not.toContain("More");
    const hidden = editor({ ...smartHall(), isHidden: true } as WatchPage);
    expect(card(tray(hidden, "more"), "Auto page")).toContain(`<h4 class="ts-grp-t">Auto page</h4><span class="ts-grp-n"><i aria-hidden="true"></i>changed</span>`);
    expect(marked(drawn(hidden))).toContain("More");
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

  it("shows what they share under the same tabs, then the picked tiles with Duplicate and Remove for all of them", () => {
    const el = pickedHall();
    expect([...(el.multi as ReadonlySet<string>)]).toEqual([DIMMER, SPACER]);
    const text = flat(inspector(el));
    const head = text.slice(text.indexOf(`<div class="insp-head">`), text.indexOf(`<div class="insp-body"`));
    expect(head).toContain(`class="pe-back"`);
    expect(head).toMatch(/<span class="kchip"[^>]*>2 tiles<\/span><span class="nm">Hall<\/span>/);
    const secs = cards(text).filter((c) => c.startsWith(`<section class="sec `));
    expect(secs).toHaveLength(2);
    expect(secs[1]).toContain("<h4>Group<");
    // What is one tile's own waits for one tile.
    expect(tabs(text).length).toBeGreaterThan(1);
    expect(text).toContain("Pick one tile to change this");
    expect(text.indexOf(`<div class="tp-tabs" role="tablist"`)).toBeLessThan(text.indexOf("2 tiles picked"));
    const picked = card(text, "2 tiles picked");
    // Each picked tile, in reading order, with its face, name and kind.
    const rows = [...picked.matchAll(/data-picked-tile=([^\s>]+)/g)].map((m) => m[1]);
    expect(rows).toEqual([DIMMER, SPACER]);
    expect(picked).toContain(`<span class="thumb pe-thumb pe-tile-thumb"`);
    expect(picked).toContain(`<span class="nm-t">Smart Plug Dimmer</span></b><small><span class="kind">Light</span>`);
    expect(picked).toContain(`<span class="kind">Space</span>`);
    // A light copies as the spacer does.
    expect(picked).toMatch(/class="pe-btn pe-picked-dup" \?disabled=false title=Duplicate 2 tiles/);
    expect(picked).toContain("<span>Duplicate 2 tiles</span>");
    expect(picked).toMatch(/class="pe-btn pe-danger pe-picked-del" \?disabled=false/);
    expect(picked).toContain("<span>Remove 2 tiles</span>");
    expect(text).not.toContain("<h4>Size");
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

describe("the page's look", () => {
  it("has its theme under Colors, its picture under Background and its title under More, each with its own rows", () => {
    const el = editor(hallPage());
    expect(sections(tray(el, "colors"))).toEqual(["theme"]);
    expect(sections(tray(el, "back"))).toEqual(["background"]);
    expect(tray(el, "back")).toContain("Decoration");
    const more = tray(el, "more");
    expect(sections(more)).toEqual(["title"]);
    for (const [tab, section] of [["colors", "theme"], ["back", "background"], ["more", "title"]] as const) expect(tray(el, tab), section).toContain(`<fieldset class="ts-body" id=ps-body-${section}`);
    expect(tray(el, "look")).not.toContain("ps-body-");
  });

  it("draws each theme as a picture of three of its colors on its background, its name under it, the page's one picked", () => {
    const theme = tray(editor(hallPage()), "colors");
    expect(theme).toContain(`aria-label="Page theme"`);
    const buttons = [...theme.matchAll(/<button type="button" role="radio" class="ps-theme ([^"]*)" aria-checked=(\w+) title=([^\n]+)\n\s+style=([^\s>]+)/g)];
    expect(buttons.length).toBe(10);
    for (const [, , , , style] of buttons) expect(style).toMatch(/^--ps-a:[^;]+;--ps-b:[^;]+;--ps-c:[^;]+;--ps-g:/);
    const on = buttons.filter((m) => m[2] === "true");
    expect(on.map((m) => m[1])).toEqual(["on"]);
    expect(on[0]![3]).toBe(watchThemeDisplayName("neonLagoon"));
    expect(theme).toContain(`<span class="ps-theme-nm">${watchThemeDisplayName("neonLagoon")}</span>`);
  });

  it("marks a tab that holds something of the page's own", () => {
    storage.data[FOLD_STORE_KEY] = JSON.stringify({ "page-settings:look": false });
    expect(marked(drawn(editor(resetPage())))).toEqual([]);
    const el = editor(hallPage({ pageTitleDisplayStyle: "glass", useGradientColors: true }));
    expect(marked(drawn(el))).toEqual(expect.arrayContaining(["Colors", "More"]));
    expect(marked(drawn(el))).not.toContain("Background");
    for (const id of ["colors", "back", "more"] as const) for (const gone of ["data-open=", `class="sum"`, `class="chev"`, "ts-fold"]) expect(tray(el, id), `${id} ${gone}`).not.toContain(gone);
  });

  it("offers Reset page once, last under More before Delete page, only while the page holds something a reset would change", () => {
    // The page as the phone's reset leaves it: nothing to reset.
    const untouched = resetPage();
    for (const id of ["colors", "more"] as const) expect(tray(editor(untouched), id), id).not.toContain("Reset page");
    const el = editor(hallPage({ pageTitleDisplayStyle: "glass" }));
    // A reset keeps the theme, so its tray offers none.
    expect(tray(el, "colors")).not.toContain("Reset page");
    const more = tray(el, "more");
    expect(more).toContain(`<span class="ps-reset">`);
    expect(more.match(/>Reset page<\/button>/g)).toHaveLength(1);
    expect(more.indexOf(">Reset page</button>")).toBeGreaterThan(more.indexOf(`<div class="pb-end"`));
    expect(more.indexOf(">Reset page</button>")).toBeLessThan(more.indexOf(">Delete page</button>"));
    // A photo is something a reset changes.
    expect(tray(editor({ ...untouched, backgroundImageId: "preset_waves" } as WatchPage), "more")).toContain(">Reset page</button>");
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
    let text = tray(el, "back");
    expect(text).not.toContain("set on the phone");
    expect(text).toMatch(/aria-checked=true\s+class=on[^>]*>Image</);
    expect(text).toContain("Opacity");
    expect(text).toContain("Blur");
    expect(text).toContain(">Remove</button>");
    await new Promise((resolve) => setTimeout(resolve, 0));
    text = tray(el, "back");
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

  it("stands on the tab, the part and the line that hold something of the tile's own", () => {
    const at = (text: string, from: string, to: string) => { const i = text.indexOf(from); return text.slice(i, text.indexOf(to, i)); };
    const dots = (tile: Record<string, unknown>, part: "name" | "color") => {
      const el = editor(hallPage({ items: [{ ...DIMMER_TILE, ...tile }] }), DIMMER);
      openPane(el.uiState, part);
      const text = drawn(el);
      const names = (html: string) => [...html.matchAll(/>([^<>]+)(?:<\/span>)?<i class="tp-dot"/g)].map((m) => m[1]!.trim());
      return { tabs: marked(text), parts: names(at(text, `<div class="tp-subs"`, "</div>")), lines: names(at(text, `<div class="tp-fold`, "</button>")) };
    };
    expect(dots({}, "name")).toEqual({ tabs: [], parts: [], lines: [] });
    expect(dots({ labelFontWeight: "bold" }, "name")).toEqual({ tabs: ["Customize"], parts: ["Name"], lines: ["Font, color and shadow"] });
    expect(dots({ borderStyle: "line" }, "color")).toEqual({ tabs: ["Customize"], parts: ["Color"], lines: ["Pattern, motion and border"] });
    expect(dots({ iconTapAnimation: "slide" }, "color")).toEqual({ tabs: ["Interactions"], parts: [], lines: [] });
  });

  it("puts only that part back from its dot, in one undo step", () => {
    const tile = { ...DIMMER_TILE, labelFontWeight: "bold", labelShadow: false, borderStyle: "line", iconSizeOverride: 30 };
    const el = editor(hallPage({ items: [tile] }), DIMMER);
    openPane(el.uiState, "color");
    openFolds(el.uiState);
    click(inspector(el), "title=Put border back to its default ");
    const now = (el.currentPage()!.items as WatchPageTile[])[0]!;
    expect(now.borderStyle ?? "none").not.toBe("line");
    // The other parts keep theirs, a key both devices require too.
    expect(now.labelFontWeight).toBe("bold");
    expect(now.labelShadow).toBe(false);
    expect(now.iconSizeOverride).toBe(30);
    expect(drawn(el)).not.toContain("title=Put border back");
    // One undo step brings the border back.
    (el.draft as { undo(): boolean }).undo();
    expect((el.currentPage()!.items as WatchPageTile[])[0]!.borderStyle).toBe("line");
  });

  it("stands on the tab of the page's settings that holds something of its own", () => {
    const dotted = (page: WatchPage) => marked(drawn(editor(page)));
    // The title is More's.
    expect(dotted(hallPage({ pageTitleDisplayStyle: "glass" }))).toEqual(["More"]);
    // A switcher value of the page's own marks nothing: it is the switcher
    // line's own (`watchPageSwitcherChanged`).
    expect(dotted(hallPage({ switcherText: "Hall" }))).toEqual([]);
    // Colors: not for the watch's fallback theme, yes for another.
    expect(dotted(hallPage())).toEqual([]);
    expect(dotted(hallPage({ themeOverride: "ember" }))).toEqual(["Colors"]);
    // More: for a page stored hidden too.
    expect(dotted(hallPage({ isHidden: true }))).toEqual(["More"]);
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
