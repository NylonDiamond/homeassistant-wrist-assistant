// The menu editor in the page editor's frame: the rail of menus that picks
// the one menu the canvas and the inspector show, the labels around the
// watch that stand for the slots, the canvas with its tools, zoom, how the
// menu opens and the hint, and the inspector's crumbs and color sections. Then the watch screen itself: the ring
// placed on a screen of the watch's real proportions with the menu's look,
// and the page switcher drawn from the pages record.

import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { HassLike, OwnerSummary, WatchConfigRecord } from "../src/ha-api.js";
import { libraryDraftKey } from "../src/library/item-mode.js";
import { REFERENCE_CASE } from "../src/renderer.js";
import { SymbolBrowser } from "../src/symbols.js";
import { takeWatchMenusRecord } from "../src/watch-menus/draft.js";
import { WATCH_MENUS_HELP_URL } from "../src/watch-menus/hook.js";
import {
  ME_COLUMNS_KEY,
  WATCH_SWITCHER_COLORS,
  WATCH_SWITCHER_LEFT_OUT_COLOR,
  watchSwitcherPages,
  watchSwitcherRows,
} from "../src/watch-menus/menu-editor.js";
import {
  MENUS_SECTIONS,
  MENUS_ZOOM_KEY,
  MENU_CHIP_COLOR,
  MENU_PAGE_CHIP_COLOR,
  MENU_LINES,
  MENU_ROW_LINES,
  MENU_PICK_NOTE,
  MENU_STAGE_HINT,
  type MenuSwitcherPage,
  type MenusViewHost,
  SWITCHER_LINE,
  SWITCHER_PICK_NOTE,
  deselectMenuSlot,
  loadMenusZoom,
  menuScreenPoint,
  menuSlotChanged,
  menuSlotLookChanged,
  menuStyleChanged,
  renderMenuInspector,
  MENUS_INTRO,
  MENUS_RAIL_NOTE,
  renderMenusCard,
  renderSlotsCard,
  saveMenusZoom,
  selectMenu,
  selectSwitcherPage,
  selectedSwitcherPage,
  shownMenu,
  switcherRingPoint,
} from "../src/watch-menus/menu-view.js";
import {
  beamArt,
  menuLook,
  playMenuOpening,
  renderMenuScreen,
  renderMenuStage,
  renderMenuStageFoot,
  renderMenuStageTools,
  switcherLook,
  switcherBubbleText,
  switcherTrackPoint,
  MENU_HOW_TO,
  renderMenuHowTo,
} from "../src/watch-menus/menu-stage.js";
import {
  ANYWHERE,
  type MenuTargets,
  type MenusDocument,
  NO_MENU_TARGETS,
  phoneNoPhrasesText,
  addWatchMenuSlot,
  removeWatchMenuSlot,
  setWatchMenuActionKey,
  setWatchMenuInherits,
  setWatchMenuSlotColor,
  setWatchMenuSlotVisible,
  setWatchMenuStyle,
  watchMenuRingPoint,
  watchMenuSlots,
} from "../src/watch-menus/model.js";
import { MENU_FOLD_HUE, MENU_KIND_HUE } from "../src/watch-menus/menu-hues.js";
import { readWatchCatalog } from "../src/watch-pages/catalog.js";
import { WatchPagesDraft } from "../src/watch-pages/draft.js";
import { readWatchHttpLibrary, watchCatalogWithHttpLibrary } from "../src/watch-pages/http-library.js";
import { findWatchPage } from "../src/watch-pages/edit.js";
import type { WatchPagesDocument } from "../src/watch-pages/model.js";
import { WATCH_PAGE_CHIP_COLOR } from "../src/watch-pages/page-settings.js";
import { setWatchPageHideFromSwitcher } from "../src/watch-pages/page-settings-model.js";
import type { SwitcherSettingsHost } from "../src/watch-pages/switcher-settings.js";

/** The key old versions of the page editor kept its zoom under. */
const OLD_PAGES_ZOOM_KEY = "wrist-assistant-panel.pages.zoom.v1";

const DEFAULTS = JSON.parse(readFileSync(join(__dirname, "fixtures-menus", "01-defaults.json"), "utf8")) as MenusDocument;
const ANYWHERE_COUNT = watchMenuSlots(DEFAULTS, ANYWHERE).length;

/** The fixture's Refresh slot, top left, and its Info slot, right centre. */
const REFRESH = "3E4D0000-0000-4000-8000-000000000001";
const INFO = "3E4D0000-0000-4000-8000-000000000005";

/** A template flattened to its markup, values in place (a bound attribute
 * comes out unquoted). */
const flat = (v: unknown): string => {
  if (Array.isArray(v)) return v.map(flat).join("");
  if (v !== null && typeof v === "object" && "strings" in v && "values" in v) {
    const r = v as { strings: readonly string[]; values: unknown[] };
    return r.strings.map((s, i) => s + (i < r.values.length ? flat(r.values[i]) : "")).join("");
  }
  return typeof v === "string" || typeof v === "number" || typeof v === "boolean" ? String(v) : "";
};

const NO_ICONS = { render: () => undefined, available: () => false, names: () => [] } as unknown as MenusViewHost["icons"];

function host(document: MenusDocument, switcherPages: readonly MenuSwitcherPage[] = [], scale = 1.5): MenusViewHost {
  return {
    hass: { states: {} } as unknown as HassLike,
    icons: NO_ICONS,
    symbols: new SymbolBrowser(() => undefined),
    document,
    targets: { pages: [], statusPages: [], httpActions: [] },
    catalogKnown: true,
    busy: false,
    uiState: new Map(),
    screen: { width: 208, height: 248 },
    scale,
    switcherPages,
    edit: () => false,
    endCoalesce: () => undefined,
    requestUpdate: () => undefined,
  };
}

const count = (text: string, part: string) => text.split(part).length - 1;

/** The markup of one row of a list, from its opening tag to the next row's. */
function row(text: string, attr: string, value: string, cls: string, lead = "layer "): string {
  const at = text.search(new RegExp(`${attr}=${value}\\s`, "i"));
  if (at < 0) return "";
  const start = text.lastIndexOf(`<div class="${lead}${cls}`, at);
  const next = text.indexOf(`<div class="${lead}${cls}`, at);
  return text.slice(start, next < 0 ? undefined : next);
}

/** The markup of one settings section, from its opening tag to the next. */
function fold(text: string, key: string): string {
  const at = text.indexOf(`data-fit=${key} `);
  if (at < 0) return "";
  const start = text.lastIndexOf("<section", at);
  const next = text.indexOf("<section class=ff", at);
  return text.slice(start, next < 0 ? undefined : next);
}

const KITCHEN: MenuSwitcherPage = { id: "a", name: "Kitchen", text: "Kitchen", icon: "house", color: "#FF0000" };

describe("the rail of menus", () => {
  it("has three rows, each in its kind's color, the shown menu lit, and the canvas shows only the selected menu", () => {
    const h = host(DEFAULTS, [KITCHEN]);
    let card = flat(renderMenusCard(h));
    expect(card).toContain(`<nav class="me-rail me-menus-card" aria-label="Menus" title=${MENUS_INTRO}>`);
    expect(count(card, `<div class="me-rail-row me-menu-row`)).toBe(3);
    const at = MENUS_SECTIONS.map(([id, label]) => {
      expect(card).toContain(`<b>${label}</b><small class="me-menu-count">`);
      expect(row(card, "data-menu", id, "me-menu-row", "me-rail-row ")).toContain(`style=--h:${MENU_KIND_HUE[id]}\n`);
      return card.indexOf(`data-menu=${id} `);
    });
    expect(at.every((p) => p > -1)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    // The Anywhere menu is shown first, and only it is lit.
    expect(row(card, "data-menu", "anywhere", "me-menu-row", "me-rail-row ")).toMatch(/^<div class="me-rail-row me-menu-row on"/);
    expect(row(card, "data-menu", "switcher", "me-menu-row", "me-rail-row ")).toMatch(/^<div class="me-rail-row me-menu-row "/);
    // Each row has its icon square, its count under its name, a small ring,
    // and says when it opens in its tooltip.
    expect(count(card, `class="me-rail-ic"`)).toBe(3);
    expect(count(card, `class="thumb me-ring-thumb"`)).toBe(3);
    expect(card).toContain(`<small class="me-menu-count">${ANYWHERE_COUNT} slots</small>`);
    expect(card).toContain(`<small class="me-menu-count">6 slots</small>`);
    expect(card).toContain(`<small class="me-menu-count">1 page</small>`);
    expect(Object.values(MENU_ROW_LINES).every((line) => card.includes(`title=${line} `))).toBe(true);
    expect(card).toContain(`<p class="me-rail-note">${MENUS_RAIL_NOTE}</p>`);
    // One watch on the canvas, the shown menu's.
    let screen = flat(renderMenuScreen(h));
    expect(count(screen, `class="wa-watch"`)).toBe(1);
    expect(screen).toContain("aria-label=Anywhere menu on the watch");
    selectMenu(h, "switcher");
    expect(shownMenu(h)).toBe("switcher");
    card = flat(renderMenusCard(h));
    expect(row(card, "data-menu", "switcher", "me-menu-row", "me-rail-row ")).toMatch(/^<div class="me-rail-row me-menu-row on"/);
    expect(row(card, "data-menu", "anywhere", "me-menu-row", "me-rail-row ")).toMatch(/^<div class="me-rail-row me-menu-row "/);
    screen = flat(renderMenuScreen(h));
    expect(count(screen, `class="wa-watch"`)).toBe(1);
    expect(screen).toContain("aria-label=Page switcher on the watch");
    expect(screen).not.toContain("Anywhere menu on the watch");
  });
});

describe("the labels around the watch", () => {
  /** The markup of one place's label, by its place. */
  const place = (text: string, position: string) => {
    const at = text.search(new RegExp(`data-place=${position}\\s`));
    if (at < 0) return "";
    const start = text.lastIndexOf(`<div class=ms-place`, at);
    const next = text.indexOf(`<div class=ms-place`, at);
    return text.slice(start, next < 0 ? undefined : next);
  };

  it("replace the Slots card: one label per place, each slot a button with its color, name and action", () => {
    const h = host(DEFAULTS);
    expect(flat(renderSlotsCard(h))).toBe("");
    const text = flat(renderMenuStage(h));
    expect(count(text, "<div class=ms-place ")).toBe(8);
    expect(count(text, "<button type=\"button\" class=ms-label")).toBe(ANYWHERE_COUNT);
    const refresh = place(text, "topLeft");
    expect(refresh).toContain("ms-at-topLeft ms-left");
    expect(refresh).toContain(`data-slot=${REFRESH}`);
    expect(refresh).toContain("style=--k:#4DBFE0");
    expect(refresh).toContain("<b>Refresh</b><small>Refresh</small>");
    expect(place(text, "topCenter")).toContain("ms-at-topCenter ms-top");
    expect(place(text, "rightCenter")).toContain("ms-at-rightCenter ms-right");
    expect(place(text, "bottomCenter")).toContain("ms-at-bottomCenter ms-bottom");
    // The watch itself sits in the same grid.
    expect(text).toContain(`<div class="ms-watch">`);
    expect(count(text, `class="wa-watch"`)).toBe(1);
  });

  it("light the selected slot's label and its dot, mark a hidden slot, and pick a slot with a click", () => {
    const h = host(setWatchMenuSlotVisible(DEFAULTS, ANYWHERE, INFO, false));
    h.uiState.set("me:sel:anywhere", REFRESH);
    const text = flat(renderMenuStage(h));
    expect(place(text, "topLeft")).toMatch(/class=ms-label on data-slot=/);
    expect(place(text, "topLeft")).toContain("aria-pressed=true");
    expect(place(text, "rightCenter")).toMatch(/class=ms-label off data-slot=/);
    expect(place(text, "rightCenter")).toContain(", hidden</small>");
    // The ring lights the same slot.
    expect(flat(renderMenuScreen(h))).toMatch(/class=me-dot on ms-active style=/);
    handler(renderMenuStage(h), `data-slot=${INFO}`, "click")(new Event("click"));
    expect(h.uiState.get("me:sel:anywhere")).toBe(INFO);
  });

  it("offer Add a slot at a free place, and say which places come from the All menu", () => {
    const edits: string[] = [];
    const free = removeWatchMenuSlot(DEFAULTS, ANYWHERE, REFRESH);
    const h = { ...host(free), edit: () => { edits.push("add"); return true; } } as MenusViewHost;
    const text = flat(renderMenuStage(h));
    const left = place(text, "topLeft");
    expect(left).toContain("class=\"ms-label ms-add\"");
    expect(left).toContain("aria-label=Add a slot at Top Left");
    expect(left).toContain("<b>Add a slot</b>");
    handler(renderMenuStage(h), "Add a slot at Top Left", "click")(new Event("click"));
    expect(edits).toEqual(["add"]);
    // The Light menu with the All slots: an All slot at a place it leaves
    // free is a dashed label, not a button.
    const all = addWatchMenuSlot(DEFAULTS, { list: "domain", domain: "all" }, { position: "rightCenter" }).document;
    const light = host(setWatchMenuInherits(all, "light", true));
    selectMenu(light, "entity");
    const entity = place(flat(renderMenuStage(light)), "rightCenter");
    expect(entity).toContain(`<span class="ms-label ms-inh"`);
    expect(entity).toContain("<small>From the All menu</small>");
    expect(entity).not.toContain("<button");
  });

  it("keep the Entity quick menu's list in the head facts and its Change under the hint, and the switcher's Pages card on the left", () => {
    const h = host(DEFAULTS, [KITCHEN]);
    selectMenu(h, "entity");
    expect(flat(renderSlotsCard(h))).toBe("");
    expect(flat(renderMenuStageFoot(h))).toBe("");
    const light = watchMenuSlots(DEFAULTS, { list: "domain", domain: "light" })[0]!;
    h.uiState.set("me:sel:domain:light", light.id as string);
    const foot = flat(renderMenuStageFoot(h));
    expect(foot).toContain("Change the type or entity</button>");
    handler(renderMenuStageFoot(h), "Change the type", "click")(new Event("click"));
    expect(h.uiState.get("me:sel:domain:light")).toBeUndefined();
    selectMenu(h, "switcher");
    const switcher = flat(renderSlotsCard(h));
    expect(switcher).toContain(`<span class="lc-title">Pages</span>`);
    expect(switcher).toContain("<small>Shown by name</small>");
    expect(switcher).not.toContain(`class="acts"`);
    // The switcher has no labels round its watch: its pages are picked in
    // the card.
    expect(flat(renderMenuStage(h))).not.toContain("ms-place");
  });

  it("put Add and Play opening in the stage tools, Add off with the same reasons as before", () => {
    const h = host(DEFAULTS);
    let tools = flat(renderMenuStageTools(h));
    expect(tools).toContain(`<button class="tb ms-add-slot" aria-label="Add slot" ?disabled=true`);
    expect(tools).toContain("title=Every place around the ring is taken.");
    // The defaults open with no entrance: nothing to play.
    expect(tools).not.toContain("Play opening");
    const free = host(setWatchMenuStyle(removeWatchMenuSlot(DEFAULTS, ANYWHERE, REFRESH), "quickAction", "entranceStyle", "spring"));
    tools = flat(renderMenuStageTools(free));
    expect(tools).toContain(`aria-label="Add slot" ?disabled=false`);
    expect(tools).toContain("title=Add a slot at the first free place");
    expect(tools).toContain(`<span class="word">Play opening</span>`);
    selectMenu(free, "switcher");
    tools = flat(renderMenuStageTools(free));
    expect(tools).not.toContain("ms-add-slot");
    expect(tools).toContain("Play opening");
  });
});

describe("the menu's look on the watch", () => {
  const styled = (changes: Record<string, unknown>, section: "quickAction" | "pageSwitcher" = "quickAction") =>
    Object.entries(changes).reduce((d, [k, v]) => setWatchMenuStyle(d, section, k, v), DEFAULTS);
  const screenTag = (text: string) => text.slice(text.indexOf("<div class=me-screen"), text.indexOf("<div class=\"ms-backdrop\""));

  it("reads the style keys as the watch does, defaults filled in and numbers held to their range", () => {
    expect(menuLook(DEFAULTS)).toEqual({
      glass: false, neon: false, labels: false, finger: true, entrance: "none", dim: 1,
      beam: "none", beamColor: "#FFFFFF", beamIntensity: 0.5, glow: 0.5,
    });
    const look = menuLook(styled({ showIconBubble: true, showNeonOutline: true, showContextLabel: true, entranceStyle: "popIn", backgroundDim: 0.3, beamStyle: "auroraWash", beamColor: "#E76F51", glowIntensity: 1 }));
    expect(look).toMatchObject({ glass: true, neon: true, labels: true, entrance: "popIn", dim: 0.3, beam: "auroraWash", beamColor: "#E76F51", glow: 1 });
    expect(switcherLook(DEFAULTS)).toEqual({ glow: 0.5, scale: 1.2 });
    expect(switcherLook(styled({ selectedScale: 1.5, glowIntensity: 0 }, "pageSwitcher"))).toEqual({ glow: 0, scale: 1.5 });
  });

  it("draws the stand-in page under a veil as dark as Background Dim, and switches each effect on the screen", () => {
    let tag = screenTag(flat(renderMenuScreen(host(DEFAULTS))));
    expect(tag).toContain("ms-enter-none ms-finger");
    expect(tag).not.toContain("ms-neon");
    expect(tag).toContain("--ms-veil:0.85");
    expect(flat(renderMenuScreen(host(DEFAULTS)))).toContain(`<svg class="ms-page"`);
    tag = screenTag(flat(renderMenuScreen(host(styled({ backgroundDim: 0.4, showIconBubble: true, showNeonOutline: true, showFingerShadow: false, glowIntensity: 1 })))));
    expect(tag).toContain("ms-glass ms-neon");
    expect(tag).not.toContain("ms-finger");
    expect(tag).toContain("--ms-veil:0.34");
    expect(tag).toContain("--ms-g-r:15px;--ms-g-a:60%");
  });

  it("names each slot under its dot with Icon Labels, and casts each dot's shadow away from the finger", () => {
    const plain = flat(renderMenuScreen(host(DEFAULTS)));
    expect(plain).not.toContain(`class="ms-name"`);
    // Finger Shadow is on by default: the top left dot's shadow falls up
    // and to the left.
    expect(plain).toMatch(/--sx:-\d[\d.]*px;--sy:-\d[\d.]*px/);
    const named = flat(renderMenuScreen(host(styled({ showContextLabel: true, showFingerShadow: false }))));
    expect(count(named, `class="ms-name"`)).toBe(ANYWHERE_COUNT);
    expect(named).toContain(">Refresh</span>");
    expect(named).not.toContain("--sx:");
  });

  it("points the beam at the selected slot, else the top one, in its color and intensity", () => {
    expect(flat(renderMenuScreen(host(DEFAULTS)))).not.toContain(`class="ms-beam"`);
    const screen = { width: 200, height: 200 };
    const look = (beam: string) => ({ ...menuLook(DEFAULTS), beam, beamColor: "#E76F51", beamIntensity: 1 }) as ReturnType<typeof menuLook>;
    const wedge = flat(beamArt(look("sectorWedge"), screen, { x: 100, y: 28 }));
    expect(count(wedge, "<polygon")).toBe(2);
    expect(wedge).toContain("fill=#E76F51 fill-opacity=0.5");
    expect(count(flat(beamArt(look("ripplePulse"), screen, { x: 100, y: 28 })), "fill=\"none\" stroke=#E76F51")).toBe(2);
    expect(flat(beamArt(look("radiantBloom"), screen, { x: 100, y: 28 }))).toContain(`fill="url(#ms-bloom)"`);
    expect(flat(beamArt(look("auroraWash"), screen, { x: 100, y: 28 }))).toContain(`fill="url(#ms-wash)"`);
    expect(flat(beamArt(look("wakeWave"), screen, { x: 100, y: 28 }))).toContain("<line x1=100 y1=100 x2=100 y2=28");
    expect(flat(beamArt(look("none"), screen, { x: 100, y: 28 }))).toBe("");
    // On the watch: toward the top slot, then toward the selected one.
    const h = host(styled({ beamStyle: "sectorWedge" }), [], 1);
    const top = watchMenuRingPoint("topCenter")!;
    expect(flat(renderMenuScreen(h))).toMatch(new RegExp(`class=me-dot ms-active style=left:50%;top:${Math.round(menuScreenPoint({ width: 208, height: 248 }, top).y * 10000) / 100}%`));
    h.uiState.set("me:sel:anywhere", REFRESH);
    expect(flat(renderMenuScreen(h))).toMatch(/class=me-dot on ms-active style=left:2/);
  });

  it("replays the opening on every Play, flipping between two equal animations, and only for a while", () => {
    const h = host(styled({ entranceStyle: "spring" }));
    expect(screenTag(flat(renderMenuScreen(h)))).toContain("ms-enter-spring");
    expect(screenTag(flat(renderMenuScreen(h)))).not.toContain("ms-play-");
    playMenuOpening(h);
    expect(screenTag(flat(renderMenuScreen(h)))).toContain("ms-play-a");
    playMenuOpening(h);
    expect(screenTag(flat(renderMenuScreen(h)))).toContain("ms-play-b");
    // Another menu does not play the Anywhere menu's opening.
    selectMenu(h, "switcher");
    expect(screenTag(flat(renderMenuScreen(h)))).not.toContain("ms-play-");
    selectMenu(h, "anywhere");
    vi.useFakeTimers();
    try {
      vi.setSystemTime(Date.now() + 5000);
      expect(screenTag(flat(renderMenuScreen(h)))).not.toContain("ms-play-");
    } finally {
      vi.useRealTimers();
    }
    // With no entrance there is nothing to play.
    const none = host(DEFAULTS);
    playMenuOpening(none);
    expect(screenTag(flat(renderMenuScreen(none)))).not.toContain("ms-play-");
  });

  it("draws the switcher's pages with their Glow, the picked page (else the first) at Selected Scale", () => {
    const pages: MenuSwitcherPage[] = [KITCHEN, { id: "b", name: "Garden", icon: "leaf", color: "#00FF00" }];
    const h = host(styled({ selectedScale: 1.5, glowIntensity: 1 }, "pageSwitcher"), pages);
    selectMenu(h, "switcher");
    let out = flat(renderMenuScreen(h));
    expect(out).toContain("ms-switcher");
    // The page the finger points at: 70% of Glow, the wider glow, Selected
    // Scale. The rest: 15%.
    expect(out).toMatch(/class=ms-sw ms-active style=[^>]*--ms-ga:70%;--ms-gr:45;--ms-k:1.5[^>]*title=Kitchen/);
    expect(out).toMatch(/class=ms-sw style=[^>]*--ms-ga:15%;--ms-gr:30;--ms-k:1[^>]*title=Garden/);
    selectSwitcherPage(h, "b");
    out = flat(renderMenuScreen(h));
    expect(out).toMatch(/class=ms-sw ms-active style=[^>]*title=Garden/);
    // The page you are on (the first) keeps its ring and 40% of Glow.
    expect(out).toMatch(/class=ms-sw ms-current style=[^>]*--ms-ga:40%[^>]*title=Kitchen/);
    // Its name at the top of the screen.
    expect(out).toContain(">Garden</span>");
  });
});

describe("the inspector", () => {
  const headOf = (text: string) => text.slice(text.indexOf(`<div class="insp-head me-insp-head">`), text.indexOf(`<div class="insp-body me-insp">`));

  it("names the menu with no slot selected, and shows its own settings as Look, Motion, Slots and Names", () => {
    const h = host(DEFAULTS);
    const text = flat(renderMenuInspector(h));
    const head = headOf(text);
    expect(head).toContain(`<span class="kchip" style=--k:${MENU_CHIP_COLOR}>Menu</span><span class="nm" title=${MENU_LINES.anywhere}>Anywhere menu</span>`);
    expect(head).toContain("aria-label=Open all");
    const order = ["data-fit=mf:look ", "data-fit=mf:motion ", "data-fit=mf:slots ", "data-fit=mf:names "].map((part) => text.indexOf(part));
    expect(order.every((p) => p > -1)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    // The row of their names on top, and each folded one says its setting.
    expect(text).toContain(`<nav class="ff-jump" aria-label="Go to a section">`);
    expect(count(text, "data-j=")).toBe(4);
    expect(fold(text, "mf:look")).toContain(`style=--h:${MENU_FOLD_HUE.look}>`);
    expect(fold(text, "mf:look")).toContain(`<span class="ff-sum">Solid, Plain buttons</span>`);
    expect(fold(text, "mf:motion")).toContain(`<span class="ff-sum">No opening motion, no beam</span>`);
    expect(fold(text, "mf:slots")).toContain(`<span class="ff-sum">${ANYWHERE_COUNT} of 8 filled</span>`);
    expect(fold(text, "mf:names")).toContain(`<span class="ff-sum">Hidden under buttons</span>`);
    // Every control is in a section: the names under the buttons moved from
    // Look to Names.
    expect(fold(text, "mf:look")).not.toContain(">Names under the buttons<");
    expect(fold(text, "mf:names")).toContain(">Names under the buttons<");
    expect(fold(text, "mf:slots").split(`class="me-slot-row `).length - 1).toBe(ANYWHERE_COUNT);
    expect(fold(text, "mf:slots")).toContain("<span>Add a slot</span>");
    expect(text).not.toContain("name-sec");
    expect(text).toContain(`<p class="me-menu-note me-pick-note">${MENU_PICK_NOTE}</p>`);
    expect(MENU_PICK_NOTE).toBe("Click a slot on the watch, or in Slots, to change what it does.");
    // A row of Slots selects its slot, as a label on the stage does.
    handler(renderMenuInspector(h), `data-slot=${INFO}`, "click")({});
    expect(h.uiState.get("me:sel:anywhere")).toBe(INFO);
  });

  it("opens and folds a section from its head, and all of them from the head's button", () => {
    const h = host(DEFAULTS);
    expect(fold(flat(renderMenuInspector(h)), "mf:motion")).toMatch(/^<section class=ff data-fit/);
    handler(renderMenuInspector(h), "data-fit=mf:motion ", "click")({});
    expect(h.uiState.get("mf:motion")).toBe(true);
    expect(fold(flat(renderMenuInspector(h)), "mf:motion")).toMatch(/^<section class=ff open data-fit/);
    expect(headOf(flat(renderMenuInspector(h)))).toContain("aria-label=Fold all");
    handler(renderMenuInspector(h), "aria-label=Fold all", "click")({});
    for (const key of ["mf:look", "mf:motion", "mf:slots", "mf:names"]) expect(h.uiState.get(key), key).toBe(false);
  });

  it("crumbs a selected slot as Menu › SLOT › name, in the slot's color, over What it does, Where, Icon and color and Shows on", () => {
    const h = host(DEFAULTS);
    h.uiState.set("me:sel:anywhere", REFRESH);
    const text = flat(renderMenuInspector(h));
    const head = headOf(text);
    expect(head).toContain(`<button class="root" title="Edit the menu"`);
    expect(head).toContain(">Anywhere menu</button><span class=\"sep\">›</span><span class=\"kchip\" style=--k:#4DBFE0>Slot</span><span class=\"nm me-name\" title=Refresh. A slot is named by what it runs, else by its action.>Refresh</span>");
    const order = ["data-fit=mf:what ", "data-fit=mf:where ", "data-fit=mf:icon ", "data-fit=mf:shows ", ">Remove</span>"]
      .map((part) => text.indexOf(part));
    expect(order.every((p) => p > -1)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    for (const title of ["What it does", "Where", "Icon and color", "Shows on"]) expect(text, title).toContain(`<span class="ff-t">${title}`);
    // The slot's controls, every one kept: the action tiles, the place grid
    // and Shown, the icon and color, the types it shows over.
    for (const label of [`role="group" aria-label="Place on the ring"`, ">Shown on the watch<", "data-action=refresh", ">Icon<", ">Color<", ">Show on<", ">Remove</span>"]) {
      expect(text, label).toContain(label);
    }
    // Escape, or the crumb, lets go of the slot.
    expect(deselectMenuSlot(h)).toBe(true);
    expect(flat(renderMenuInspector(h))).toContain("data-fit=mf:look ");
    expect(deselectMenuSlot(h)).toBe(false);
  });

  it("gives each section its own color and glyph", () => {
    const h = host(DEFAULTS);
    h.uiState.set("me:sel:anywhere", REFRESH);
    const text = flat(renderMenuInspector(h));
    for (const [key, hue] of [["what", MENU_FOLD_HUE.what], ["where", MENU_FOLD_HUE.where], ["icon", MENU_FOLD_HUE.icon], ["shows", MENU_FOLD_HUE.shows]] as const) {
      expect(text, key).toContain(`data-fit=mf:${key} data-folded= style=--h:${hue}>`);
    }
    expect(fold(text, "mf:where")).toContain(`<span class="ff-sum">Top Left</span>`);
    expect(fold(text, "mf:shows")).toContain(`<span class="ff-sum">Every screen</span>`);
    expect(count(text, `<span class="ff-ic" aria-hidden="true">`)).toBe(4);
  });

  it("holds the Entity quick menu's type and slots and the switcher's look in their own sections", () => {
    const h = host(DEFAULTS);
    selectMenu(h, "entity");
    const entity = flat(renderMenuInspector(h));
    expect(entity).toContain(`data-fit=mf:which data-folded= style=--h:${MENU_FOLD_HUE.which}>`);
    expect(entity).toContain(`<span class="ff-t">Which menu`);
    expect(entity).toContain("By type");
    expect(entity).toContain(">More types<");
    expect(entity).toContain(">Fill gaps with the All menu<");
    expect(fold(entity, "mf:slots")).toContain(`<span class="ff-sum">6 of 8 filled</span>`);
    selectMenu(h, "switcher");
    const switcher = flat(renderMenuInspector(h));
    expect(switcher).toContain("data-fit=mf:sw-look ");
    expect(switcher).toContain(`<span class="ff-t">Look`);
    expect(switcher).toContain(">Glow<");
    expect(switcher).toContain(">Picked page size<");
  });

  it("marks a card changed where a value is away from its default", () => {
    expect(menuStyleChanged(DEFAULTS, "pageSwitcher")).toBe(false);
    expect(menuStyleChanged(setWatchMenuStyle(DEFAULTS, "pageSwitcher", "selectedScale", 1.3), "pageSwitcher")).toBe(true);
    const slot = (d: MenusDocument) => watchMenuSlots(d, ANYWHERE).find((s) => s.id === REFRESH)!;
    expect(menuSlotChanged(slot(DEFAULTS), ANYWHERE)).toBe(false);
    expect(menuSlotChanged(slot(setWatchMenuSlotVisible(DEFAULTS, ANYWHERE, REFRESH, false)), ANYWHERE)).toBe(true);
    expect(menuSlotLookChanged(slot(DEFAULTS))).toBe(false);
    expect(menuSlotLookChanged(slot(setWatchMenuSlotColor(DEFAULTS, ANYWHERE, REFRESH, "#123456")))).toBe(true);
  });
});

// ── the element ─────────────────────────────────────────────────────────

const WATCHES = [
  { owner_watch_id: "menus-w1", device_name: "Jesse's Watch", device_kind: "watch", paired_iphone_name: null },
  { owner_watch_id: "menus-w2", device_name: "Chen's Watch", device_kind: "watch", paired_iphone_name: null },
] as unknown as OwnerSummary[];

let editors = 0;

/** The editor with a library Anywhere menu open on the defaults, drawn on
 * the first watch, and an administrator's hass. The library is a stand-in
 * that names the menu's unit and has no store, so the menu's name and its
 * devices are left off. */
function editor() {
  const n = ++editors;
  const watchId = `${WATCHES[0]!.owner_watch_id}-${n}`;
  const owners = [{ ...WATCHES[0]!, owner_watch_id: watchId }, WATCHES[1]!] as OwnerSummary[];
  const ref = { kind: "menus" as const, id: `3E4D9000-0000-4000-8000-${n.toString(16).toUpperCase().padStart(12, "0")}` };
  const menu = { id: ref.id, name: "Anywhere menu", unit: "anywhere", sections: {}, owners: [] };
  const Ctor = customElements.get("wa-menu-editor") as unknown as new () => Record<string, unknown>;
  const el = new Ctor();
  el.hass = { user: { is_admin: true }, states: {} } as unknown as HassLike;
  el.owners = owners;
  el.libraryItem = ref;
  el.openedItem = ref;
  el.watchId = watchId;
  el.lib = { library: { menus: [menu], index: { menus: new Map([[ref.id, menu]]) } }, store: undefined, readState: "ready" };
  el.record = {
    kind: "menus", revision: 4, hash: null, updated_at: null, updated_by: null,
    delivered_revision: 0, delivered_at: null, document: DEFAULTS,
  } as unknown as WatchConfigRecord;
  takeWatchMenusRecord(libraryDraftKey(ref), DEFAULTS, 4);
  return {
    el,
    owners,
    whole: () => flat((el.render as () => unknown).call(el)),
    body: () => flat((el.renderBody as (w: readonly OwnerSummary[]) => unknown).call(el, owners)),
  };
}

describe("the menus guide", () => {
  it("is linked from the panel's Help sheet", () => {
    expect(WATCH_MENUS_HELP_URL).toBe("https://docs.houselit.app/watch-app/quick-menu/");
  });
});

describe("the canvas", () => {
  it("draws the watch, then how the menu opens under it, with the facts in the bar's ··· menu", () => {
    const { el, body, whole } = editor();
    let text = body();
    expect(text).not.toContain(`<div class="cv-head">`);
    expect(text).not.toContain("doc-chip");
    // How it opens: one quiet line under the watch.
    expect(text).toContain(`<div class="under">`);
    expect(text).toContain(`<p class="ms-how" title=Good for: ${MENU_HOW_TO.anywhere.use}>`);
    // The hint under the watch only with Hints on; no Live strip: menus
    // have no live state.
    el.hints = false;
    expect(body()).not.toContain(`<span class="tail">${MENU_STAGE_HINT}</span>`);
    el.hints = true;
    text = body();
    expect(text).toContain(`<span class="tail">${MENU_STAGE_HINT}</span>`);
    expect(text).toContain(`Good for: ${MENU_HOW_TO.anywhere.use}</span>`);
    el.hints = false;
    expect(text).not.toContain(`class="values-foot"`);
    // The three columns, with the gutters between them.
    expect(text).toContain(`<div class="layout pe-layout cols-3"`);
    expect(count(text, `class="gutter `)).toBe(2);
    expect(text).toContain(`<nav class="me-rail me-menus-card"`);
    // No Slots card: the slots are the labels around the watch.
    expect(text).not.toContain(`class="card lc me-slots-card"`);
    expect(text).toContain("<div class=ms-place ");
    expect(text).toContain(`<button class="tb ms-add-slot"`);
    expect(text).toContain(`<div class="column inspector card">`);
    // The bar: back, the name, the kind, the slots, Undo and Redo, Saved.
    let bar = whole();
    expect(bar).toContain(`<div class="wa-bar pe-bar me-bar "`);
    expect(bar).toContain(`<span class="me-bar-title">Anywhere menu</span>`);
    expect(bar).toMatch(/class="me-kind"[^>]*>Anywhere menu</);
    expect(bar).toContain(`<span class="pe-bar-meta">${ANYWHERE_COUNT} slots</span>`);
    expect(bar).toContain(`aria-label="Undo"`);
    expect(bar).toContain(`aria-label="Redo"`);
    expect(bar).toContain("<span>Saved</span>");
    expect(bar).toContain(">Hints</button>");
    // "Anywhere menu", then "Jesse's Watch · 8 slots · 46 mm", in the ··· menu.
    el.topMenuOpen = true;
    bar = whole();
    expect(bar).toContain(`<b>Anywhere menu</b><span>Jesse's Watch · ${ANYWHERE_COUNT} slots · ${REFERENCE_CASE.label}</span>`);
    expect(bar).not.toContain("Chen's Watch");
    el.topMenuOpen = false;
  });

  it("zooms the watch with the strip's buttons, and Fit goes back", () => {
    const { el, body } = editor();
    const width = (scale: number) => `width:${Math.round(REFERENCE_CASE.screen.width * scale)}px;height:${Math.round(REFERENCE_CASE.screen.height * scale)}px;--me-s:${scale}`;
    const setZoom = el.setZoom as (scale: number | undefined) => void;
    setZoom.call(el, undefined);
    let text = body();
    expect(text).toContain(`aria-label=Zoom 150%. Back to fit`);
    expect(text).toContain(">150%</button>");
    // The size is said in the ··· menu, not in the strip.
    expect(text).not.toContain(`<span class="word keep">${REFERENCE_CASE.label}</span>`);
    expect(text).toContain(width(1.5));
    setZoom.call(el, 2);
    expect(el.zoom).toBe(2);
    text = body();
    expect(text).toContain(">200%</button>");
    expect(text).toContain(width(2));
    expect(text).toContain(`<button class="tb icon me-zoom-in" ?disabled=true`);
    expect(text).toContain(`<button class="tb icon me-zoom-out" ?disabled=false`);
    setZoom.call(el, undefined);
    expect(el.zoom).toBeUndefined();
    expect(body()).toContain(">150%</button>");
  });

  it("remembers the zoom under the menus' own key, and the column widths under theirs", () => {
    expect(MENUS_ZOOM_KEY).toBe("wrist-assistant-panel.menus.zoom.v1");
    expect(MENUS_ZOOM_KEY).not.toBe(OLD_PAGES_ZOOM_KEY);
    expect(ME_COLUMNS_KEY).toBe("wrist-assistant-panel.menus.columns.v1");
    const store = new Map<string, string>();
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); } };
    expect(loadMenusZoom(storage)).toBeUndefined();
    saveMenusZoom(1.25, storage);
    expect(store.get(MENUS_ZOOM_KEY)).toBe("1.25");
    expect(store.has(OLD_PAGES_ZOOM_KEY)).toBe(false);
    expect(loadMenusZoom(storage)).toBe(1.25);
    saveMenusZoom(undefined, storage);
    expect(loadMenusZoom(storage)).toBeUndefined();
    store.set(MENUS_ZOOM_KEY, "3");
    expect(loadMenusZoom(storage)).toBeUndefined();
  });
});

describe("a click on the blank stage", () => {
  /** A stand-in element: matches the selector when it names `tag` or `cls`. */
  const node = (tag: string, cls = "") => ({ matches: (sel: string) => sel.split(",").map((x) => x.trim()).some((x) => x === tag || (cls !== "" && x === `.${cls}`)) });
  const click = (path: object[]) => {
    const stage = node("div", "stage-area");
    return { composedPath: () => [...path, stage, node("div", "canvas-card")], currentTarget: stage } as unknown as MouseEvent;
  };

  it("lets go of the slot on the watch's screen or the ground, and keeps it on a dot or a tool", () => {
    const { el } = editor();
    const host = (el.viewHost as () => MenusViewHost).call(el);
    const onStageClick = el.onStageClick as (e: MouseEvent) => void;
    const picked = () => host.uiState.get("me:sel:anywhere");
    host.uiState.set("me:sel:anywhere", REFRESH);
    onStageClick(click([node("button", "me-dot")]));
    expect(picked()).toBe(REFRESH);
    onStageClick(click([node("svg"), node("div", "stage-tools"), node("div", "me-stage-body")].map((n, i) => i === 1 ? { matches: (sel: string) => sel.includes("[role=toolbar]") } : n)));
    expect(picked()).toBe(REFRESH);
    onStageClick(click([node("svg", "me-screen-bg"), node("div", "me-screen"), node("div", "me-stage-body")]));
    expect(picked()).toBeUndefined();
    host.uiState.set("me:sel:anywhere", REFRESH);
    onStageClick(click([]));
    expect(picked()).toBeUndefined();
  });
});

describe("how each menu opens", () => {
  it("says under the watch how the shown menu opens, what it is for in its tooltip or with Hints, and the rail says what the page is for", () => {
    const h = host(DEFAULTS);
    let out = flat(renderMenuHowTo(h));
    expect(out).toContain(`class="ms-how"`);
    expect(out).toContain(MENU_HOW_TO.anywhere.open);
    expect(out).toContain(`title=Good for: ${MENU_HOW_TO.anywhere.use}`);
    expect(out).not.toContain(`class="ms-how-use"`);
    expect(flat(renderMenuHowTo(h, { use: true }))).toContain(`<span class="ms-how-use">Good for: ${MENU_HOW_TO.anywhere.use}</span>`);
    selectMenu(h, "entity");
    expect(flat(renderMenuHowTo(h))).toContain("Touch and hold a tile");
    selectMenu(h, "switcher");
    out = flat(renderMenuHowTo(h));
    expect(out).toContain("slide to its Pages slot");
    expect(out).not.toMatch(/pull down/i);
    expect(flat(renderMenusCard(host(DEFAULTS)))).toContain(`title=${MENUS_INTRO}`);
  });
});

describe("the watch screen", () => {
  it("draws at the watch's proportions, at the stage's scale", () => {
    const out = flat(renderMenuScreen(host(DEFAULTS)));
    expect(out).toContain("width:312px;height:372px;--me-s:1.5");
    expect(out).toContain("viewBox=0 0 208 248");
    expect(flat(renderMenuScreen(host(DEFAULTS, [], 1.25)))).toContain("width:260px;height:310px;--me-s:1.25");
  });

  it("lists the page switcher's pages on its screen, or says there are none", () => {
    const pages: MenuSwitcherPage[] = [KITCHEN, { id: "b", name: "Garden", icon: "leaf", color: "#00FF00" }];
    const h = host(DEFAULTS, pages);
    selectMenu(h, "switcher");
    const out = flat(renderMenuScreen(h));
    // A page by text shows its first four letters; a page by icon, its icon.
    expect(out).toMatch(/title=Kitchen[^>]*>[\s\S]*?<span class="ms-sw-text">Kitc<\/span>/);
    expect(out).toMatch(/title=Garden[^>]*>\s*<i class="ms-sw-glow"><\/i><i class="ms-sw-disc"><\/i>(?!<span class="ms-sw-text">)/);
    const none = host(DEFAULTS);
    selectMenu(none, "switcher");
    expect(flat(renderMenuScreen(none))).toContain("No pages in the switcher yet.");
  });

  it("keeps the ring round on a screen taller than wide", () => {
    const screen = { width: 208, height: 248 };
    const top = menuScreenPoint(screen, watchMenuRingPoint("topCenter")!);
    expect(top.x).toBe(0.5);
    expect(top.y).toBeCloseTo(0.5 - (0.36 * 208) / 248, 4);
    expect(menuScreenPoint(screen, watchMenuRingPoint("rightCenter")!)).toEqual({ x: 0.86, y: 0.5 });
    // On a square screen the unit square is the screen.
    expect(menuScreenPoint({ width: 100, height: 100 }, { x: 0.2, y: 0.7 })).toEqual({ x: 0.2, y: 0.7 });
  });

  it("places the switcher's pages on the watch's track near the screen's edge", () => {
    // The 45 mm screen the watch measures from: scales of 1.
    const screen = { width: 198, height: 242 };
    expect(switcherTrackPoint(screen, 0, 1)).toEqual({ x: 99, y: 38 });
    expect(switcherTrackPoint(screen, 0, 8)).toEqual({ x: 99, y: 38 });
    // Counterclockwise: the second of four is on the left, the fourth on the right.
    const left = switcherTrackPoint(screen, 1, 4);
    const right = switcherTrackPoint(screen, 3, 4);
    expect(left.x).toBeLessThan(99);
    expect(right.x).toBeGreaterThan(99);
    expect(left.y).toBeCloseTo(right.y, 5);
    // The bottom of four sits under the centre, near the bottom edge.
    const bottom = switcherTrackPoint(screen, 2, 4);
    expect(bottom.x).toBeCloseTo(99, 5);
    expect(bottom.y).toBeCloseTo(242 - 30 + 8, 5);
    expect(switcherBubbleText("New Page 1")).toBe("New");
    expect(switcherBubbleText("Lights")).toBe("Ligh");
  });

  it("places switcher pages from top centre, counterclockwise and evenly", () => {
    expect(switcherRingPoint(0, 4)).toEqual(watchMenuRingPoint("topCenter"));
    expect(switcherRingPoint(1, 4)).toEqual(watchMenuRingPoint("leftCenter"));
    expect(switcherRingPoint(2, 4)).toEqual(watchMenuRingPoint("bottomCenter"));
    expect(switcherRingPoint(1, 8)).toEqual(watchMenuRingPoint("topLeft"));
    expect(switcherRingPoint(0, 1)).toEqual(watchMenuRingPoint("topCenter"));
  });
});

describe("the page switcher's pages", () => {
  it("are the pages the watch's switcher shows, as it draws them", () => {
    const doc = {
      pages: [
        { id: "1", name: "Settings", isSystemPage: true },
        { id: "2", name: "Secret", isHidden: true },
        { id: "3", name: "Skipped", hideFromSwitcher: true },
        { id: "4", name: "Kitchen", switcherText: "Kit", switcherColor: "#123456" },
        { id: "5", name: "Lights", switcherDisplayMode: "icon", items: [{ icon: "lightbulb" }] },
        { id: "6", name: "Smart", switcherDisplayMode: "icon", dynamicConfig: {} },
        { id: "7", name: "", switcherText: "" },
        "not a page",
      ],
    };
    expect(watchSwitcherPages(doc)).toEqual([
      { id: "4", name: "Kitchen", text: "Kit", icon: "square.grid.2x2.fill", color: "#123456" },
      { id: "5", name: "Lights", icon: "lightbulb", color: WATCH_SWITCHER_COLORS[1] },
      { id: "6", name: "Smart", icon: "bolt.fill", color: WATCH_SWITCHER_COLORS[2] },
      { id: "7", name: "Untitled page", text: "Untitled page", icon: "square.grid.2x2.fill", color: WATCH_SWITCHER_COLORS[3] },
    ]);
    expect(watchSwitcherPages(undefined)).toEqual([]);
  });
});

// ── a page's switcher settings ───────────────────────────────────────────

const PAGES = JSON.parse(readFileSync(join(__dirname, "fixtures-pages", "05-pages.json"), "utf8")) as WatchPagesDocument;
/** The fixture's first page, its Living room, and its Guest page, which is
 * hidden on the watch and so never in the switcher. */
const HOME = "5A17E000-0000-4000-8000-00000000000A";
const LIVING = "5A17E000-0000-4000-8000-00000000000C";
const GUEST = "5A17E000-0000-4000-8000-00000000000D";

interface Tpl {
  strings: readonly string[];
  values: unknown[];
}

function templates(node: unknown, out: Tpl[] = []): Tpl[] {
  if (Array.isArray(node)) for (const n of node) templates(n, out);
  else if (node !== null && typeof node === "object" && "strings" in node && "values" in node) {
    const t = node as Tpl;
    out.push(t);
    for (const v of t.values) templates(v, out);
  }
  return out;
}

/** The `event` handler of the smallest template whose text holds `marker`
 * and binds that event to a function itself. */
function handler(root: unknown, marker: string, event: "click" | "change" | "keydown"): (e: unknown) => void {
  const found = templates(root)
    .map((t) => {
      let text = "";
      let fn: unknown;
      t.strings.forEach((part, i) => {
        text += part;
        if (i >= t.values.length) return;
        const v = t.values[i];
        if (typeof v === "function" && part.trimEnd().endsWith(`@${event}=`)) fn ??= v;
        text += flat(v);
      });
      return { text, fn };
    })
    .filter((c) => c.text.includes(marker) && c.fn !== undefined)
    .sort((a, b) => a.text.length - b.text.length);
  if (found.length === 0) throw new Error(`no @${event} handler near ${marker}`);
  return found[0]!.fn as (e: unknown) => void;
}

/** A view host as the element builds one, over a page draft: the switcher's
 * pages and rows read from the draft on every read, and a page's switcher
 * settings editing it. */
function switcherView(pages: WatchPagesDocument) {
  const draft = new WatchPagesDraft(pages, 3);
  const h = host(DEFAULTS) as MenusViewHost & Record<string, unknown>;
  Object.defineProperties(h, {
    switcherPages: { get: () => watchSwitcherPages(draft.document) },
    switcherRows: { get: () => watchSwitcherRows(draft.document) },
  });
  h.switcherSettings = (pageId: string): SwitcherSettingsHost | undefined => findWatchPage(draft.document, pageId) === undefined ? undefined : {
    pageId,
    icons: NO_ICONS,
    symbols: h.symbols,
    uiState: h.uiState,
    get page() { return findWatchPage(draft.document, pageId)!; },
    busy: false,
    edit: (change, opts) => { draft.apply(change(draft.document), opts?.typing === true ? { coalesce: "t" } : undefined); },
    endCoalesce: () => draft.endCoalesce(),
    requestUpdate: () => undefined,
  };
  selectMenu(h, "switcher");
  return { h: h as MenusViewHost, draft };
}

describe("the switcher's Pages card", () => {
  it("lists every page the switcher could show, those left out dimmed with a badge, and the ring leaves them out", () => {
    const { h } = switcherView(setWatchPageHideFromSwitcher(PAGES, LIVING, true));
    const text = flat(renderSlotsCard(h));
    expect(text).toContain(`<span class="lc-title">Pages</span>`);
    expect(text).not.toContain("read only");
    expect(text).toContain(`<span class="lc-sub">4 pages, 1 hidden</span>`);
    expect(count(text, `<div class="layer me-page-row`)).toBe(4);
    const living = row(text, "data-page", LIVING, "me-page-row");
    expect(living).toMatch(/^<div class="layer me-page-row  dim"/);
    expect(living).toContain(`<span class="badge">hidden</span>`);
    expect(living).toContain("<small>Not in the switcher</small>");
    expect(living).toContain(`--k:${WATCH_SWITCHER_LEFT_OUT_COLOR}`);
    const home = row(text, "data-page", HOME, "me-page-row");
    expect(home).toMatch(/^<div class="layer me-page-row  "/);
    expect(home).not.toContain(">hidden</span>");
    expect(home).toContain(`role="listitem" tabindex="0" aria-current=false`);
    // A page hidden on the watch is not the switcher's at all.
    expect(text).not.toContain(GUEST);
    // In watch order: Home before Living room.
    expect(text.indexOf(HOME)).toBeLessThan(text.indexOf(LIVING));
    // The watch draws only the pages it shows.
    expect(h.switcherPages.map((p) => p.id)).not.toContain(LIVING);
    expect(flat(renderMenuScreen(h))).not.toContain("title=Living room");
  });

  it("picks a row with a click or Enter, lights it here and on the watch, and lets go when another menu is shown", () => {
    const { h } = switcherView(PAGES);
    expect(selectedSwitcherPage(h)).toBeUndefined();
    const key = { key: "Enter", target: "row", currentTarget: "row", preventDefault() {} };
    handler(renderSlotsCard(h), `data-page=${LIVING}`, "keydown")(key);
    expect(selectedSwitcherPage(h)?.id).toBe(LIVING);
    const text = flat(renderSlotsCard(h));
    expect(row(text, "data-page", LIVING, "me-page-row")).toMatch(/^<div class="layer me-page-row hl /);
    expect(row(text, "data-page", LIVING, "me-page-row")).toContain("aria-current=true");
    expect(row(text, "data-page", HOME, "me-page-row")).toMatch(/^<div class="layer me-page-row  /);
    expect(flat(renderMenuScreen(h))).toMatch(/class=ms-sw ms-active style=[^>]*title=Living room /);
    selectMenu(h, "anywhere");
    selectMenu(h, "switcher");
    expect(selectedSwitcherPage(h)).toBeUndefined();
  });
});

describe("the inspector for a picked page", () => {
  it("shows the switcher's Look with a note while no page is picked", () => {
    const { h } = switcherView(PAGES);
    const text = flat(renderMenuInspector(h));
    expect(text).toContain("data-fit=mf:sw-look ");
    expect(text).toContain(`<p class="me-menu-note me-pick-note">${SWITCHER_PICK_NOTE}</p>`);
    expect(text.indexOf(SWITCHER_PICK_NOTE)).toBeGreaterThan(text.indexOf("data-fit=mf:sw-look "));
    expect(text).not.toContain("mf:page");
    expect(SWITCHER_LINE).toBe("Each page's icon, color and name are set here: pick a page in the Pages card.");
    expect(SWITCHER_PICK_NOTE).not.toMatch(/ - |\u2013|\u2014/);
  });

  it("crumbs Page switcher › PAGE › name over the page's one section, which edits the page draft", () => {
    const { h, draft } = switcherView(PAGES);
    selectSwitcherPage(h, HOME);
    let text = flat(renderMenuInspector(h));
    const head = text.slice(text.indexOf(`<div class="insp-head me-insp-head">`), text.indexOf(`<div class="insp-body me-insp">`));
    expect(head).toContain(`<button class="root" title="The switcher's own style"`);
    expect(head).toContain(`>Page switcher</button><span class="sep">›</span><span class="kchip" style=--k:${MENU_PAGE_CHIP_COLOR}>Page</span><span class="nm" title=Home>Home</span>`);
    // One section: no button for all of them, and no row of names.
    expect(head).not.toContain("Open all");
    expect(text).not.toContain("ff-jump");
    expect(MENU_PAGE_CHIP_COLOR).toBe(WATCH_PAGE_CHIP_COLOR);
    expect(text).toContain(`<section class=ff data-fit=mf:page data-folded= style=--h:${MENU_FOLD_HUE.page}>`);
    expect(text).toContain(`<span class="ff-t">In the page switcher</span>`);
    expect(text).toContain(`<span class="ff-sum">Shown</span>`);
    expect(text).toContain(`<fieldset class="ts-body me-body" ?disabled=false`);
    // Shown by name, so the icon's rows wait for Icon.
    for (const label of [">Hidden<", ">Show as<", ">Name<", ">Color<"]) expect(text, label).toContain(label);
    expect(text).not.toContain("Automatic icon");
    expect(text).not.toContain("mf:sw-look");
    // Its rows edit the page draft, and the section and the list follow.
    handler(renderMenuInspector(h), ">Hidden<", "change")({ target: { checked: true } });
    expect(findWatchPage(draft.document, HOME)?.hideFromSwitcher).toBe(true);
    text = flat(renderMenuInspector(h));
    expect(text).toContain(`<span class="ff-t">In the page switcher<i class="ff-dot" title="Not the default" aria-label="changed"></i></span>`);
    expect(text).toContain(`<span class="ff-sum">Hidden</span>`);
    expect(row(flat(renderSlotsCard(h)), "data-page", HOME, "me-page-row")).toContain(`<span class="badge">hidden</span>`);
    // Its head opens it.
    handler(renderMenuInspector(h), "data-fit=mf:page ", "click")({});
    expect(flat(renderMenuInspector(h))).toContain("<section class=ff open data-fit=mf:page ");
    // The crumb's root, or Escape, goes back to the switcher's Look.
    expect(deselectMenuSlot(h)).toBe(true);
    expect(flat(renderMenuInspector(h))).toContain("data-fit=mf:sw-look ");
    expect(deselectMenuSlot(h)).toBe(false);
  });

  it("shows the Look while there is no page draft to edit in", () => {
    const h = host(DEFAULTS, [KITCHEN]);
    selectMenu(h, "switcher");
    selectSwitcherPage(h, "a");
    expect(selectedSwitcherPage(h)?.id).toBe("a");
    expect(flat(renderMenuInspector(h))).toContain("data-fit=mf:sw-look ");
  });
});

describe("the switcher's rows", () => {
  it("are every page the switcher could show, those left out marked, colored by place among the shown", () => {
    const doc = setWatchPageHideFromSwitcher(PAGES, HOME, true);
    const rows = watchSwitcherRows(doc);
    expect(rows.map((r) => [r.id, r.hidden])).toEqual([
      [HOME, true],
      ["5A17E000-0000-4000-8000-00000000000B", false],
      [LIVING, false],
      ["5A17E000-0000-4000-8000-00000000000E", false],
    ]);
    expect(rows[0]!.color).toBe(WATCH_SWITCHER_LEFT_OUT_COLOR);
    // The first shown page takes the first color, as on the watch, and the
    // pages the watch draws are the rows not left out.
    const { hidden: _, ...first } = rows[1]!;
    expect(first.color).toBe(WATCH_SWITCHER_COLORS[0]);
    expect(watchSwitcherPages(doc)[0]).toEqual(first);
    expect(watchSwitcherPages(doc)).toHaveLength(3);
  });
});

// ── the hints on an iPhone ───────────────────────────────────────────────

describe("the Speak Phrase and Show Status Page hints on an iPhone", () => {
  const CONFIGURED = JSON.parse(readFileSync(join(__dirname, "fixtures-menus", "02-configured.json"), "utf8")) as MenusDocument;
  /** The fixture's Anywhere slots that speak a phrase and show a status page. */
  const SPEAK_SLOT = "3E4D1000-0000-4000-8000-000000000005";
  const STATUS_SLOT = "3E4D1000-0000-4000-8000-000000000004";

  function inspector(slot: string, patch: Partial<MenusViewHost> = {}): string {
    const h = { ...host(CONFIGURED), catalogKnown: false, ...patch } as MenusViewHost;
    h.uiState.set("me:sel:anywhere", slot);
    return flat(renderMenuInspector(h));
  }

  it("says a phone has no voice phrases under Speak Phrase", () => {
    const phone = inspector(SPEAK_SLOT, { device: "iphone" });
    expect(phone).toContain(phoneNoPhrasesText());
    expect(phone).not.toContain("No voice settings from this watch yet.");
    const watch = inspector(SPEAK_SLOT);
    expect(watch).toContain("No voice settings from this watch yet. Add phrases in Voice.");
    expect(watch).not.toContain(phoneNoPhrasesText());
    expect(phoneNoPhrasesText()).not.toMatch(new RegExp(" - |\\u2013|\\u2014"));
  });

  it("names the iPhone when it has no status pages", () => {
    expect(inspector(STATUS_SLOT, { device: "iphone" })).toContain("No status pages on this iPhone yet. Add them in Status pages.");
    expect(inspector(STATUS_SLOT)).toContain("No status pages from this watch yet. Add them in Status pages.");
  });
});

// ── Run HTTP Action over the home's library ──────────────────────────────

describe("the Run HTTP Action target", () => {
  const CONFIGURED = JSON.parse(readFileSync(join(__dirname, "fixtures-menus", "02-configured.json"), "utf8")) as MenusDocument;
  const CATALOG = readWatchCatalog(JSON.parse(readFileSync(join(__dirname, "fixtures-catalog", "catalog.json"), "utf8")), { revision: 3 });
  /** The fixture's Anywhere slot that runs an HTTP action, and its target. */
  const HTTP_SLOT = "3E4D1000-0000-4000-8000-000000000002";
  const STORED = "3E4D1000-0000-4000-8000-000000000384";
  const PORCH = "A1B2C3D4-0000-4000-8000-0000000000A1";
  const BLANK = "A1B2C3D4-0000-4000-8000-0000000000A2";
  const LIBRARY = readWatchHttpLibrary({
    revision: 5,
    document: { actions: [
      { id: STORED.toLowerCase(), name: "Gate", url: "https://gate.local" },
      { id: PORCH, name: "Porch Temp", url: "http://porch.local", responseConfig: { source: "bodyText" } },
      { id: BLANK, name: "Unfinished", url: "" },
    ] },
  })!;

  function inspector(targets: MenusViewHost["targets"], patch: Partial<MenusViewHost> = {}): string {
    const h = { ...host(CONFIGURED), targets, ...patch } as MenusViewHost;
    h.uiState.set("me:sel:anywhere", HTTP_SLOT);
    return flat(renderMenuInspector(h));
  }

  /** The text of the HTTP action field: its select and the lines under it. */
  function field(text: string): string {
    const at = text.indexOf("<span>HTTP action</span>");
    return at < 0 ? "" : text.slice(at, text.indexOf("</label>", text.indexOf("</select>", at)) + 300);
  }

  it("lists the library first, then the iPhone's own, each marked", () => {
    const joined = watchCatalogWithHttpLibrary(CATALOG, LIBRARY)!;
    const text = field(inspector({ ...NO_MENU_TARGETS, httpActions: joined.httpActions }, { catalogKnown: true, httpLibrary: "held" }));
    const options = [...text.matchAll(/<option value=[^ ]+ \?selected=(?:true|false)>([^<]*)<\/option>/g)].map((m) => m[1]);
    expect(options).toEqual([
      "Gate",
      "Porch Temp",
      "Unfinished (needs setup)",
      "Open Gate (on the iPhone)",
      "Outdoor Temp (on the iPhone)",
      "HTTP Action (on the iPhone)",
      "Garage Door (needs setup)",
    ]);
    // The stored id is the library's Gate, in another case: picked, not missing.
    expect(text).toMatch(/<option value=3e4d1000-0000-4000-8000-000000000384 \?selected=true>Gate<\/option>/);
    expect(text).not.toContain("Not on the iPhone");
  });

  it("a library action that needs setup says so, with the way to the HTTP actions screen", () => {
    const h = { ...host(CONFIGURED), targets: { ...NO_MENU_TARGETS, httpActions: LIBRARY.actions }, httpLibrary: "held" as const };
    h.uiState.set("me:sel:anywhere", HTTP_SLOT);
    const blank = setWatchMenuActionKey(CONFIGURED, ANYWHERE, HTTP_SLOT, "entityId", BLANK);
    const view = renderMenuInspector({ ...h, document: blank });
    expect(flat(view)).toContain(`<div class="hint warn ts-under">Needs setup. <button type="button" class="link"`);
    const pushed: string[] = [];
    vi.stubGlobal("window", { location: { pathname: "/wrist-assistant/menus/w1" }, dispatchEvent: () => true });
    vi.stubGlobal("history", { state: null, pushState: (_s: unknown, _t: string, url: string) => { pushed.push(url); } });
    try {
      handler(view, "Open HTTP actions", "click")({});
    } finally {
      vi.unstubAllGlobals();
    }
    expect(pushed).toEqual(["/wrist-assistant/http-actions"]);
  });

  it("a stored action the library alone does not hold is not in the list; beside a catalog, not on the iPhone", () => {
    const gone = setWatchMenuActionKey(CONFIGURED, ANYWHERE, HTTP_SLOT, "entityId", "C3A0E000-0000-4000-8000-0000000000FF");
    const alone = watchCatalogWithHttpLibrary(undefined, LIBRARY)!;
    const only = { ...host(gone), targets: { ...NO_MENU_TARGETS, httpActions: alone.httpActions }, catalogKnown: false, httpLibrary: "held" as const };
    only.uiState.set("me:sel:anywhere", HTTP_SLOT);
    const text = flat(renderMenuInspector(only));
    expect(text).toContain(">Not in the list</option>");
    // With the library held, the empty line is not shown.
    expect(text).not.toContain("No HTTP actions to list yet.");
    const both = { ...only, catalogKnown: true };
    expect(flat(renderMenuInspector(both))).toContain(">Not on the iPhone</option>");
  });

  it("an empty list points at the HTTP actions screen; an older integration says there is nothing to list", () => {
    const empty = field(inspector(NO_MENU_TARGETS, { catalogKnown: true, httpLibrary: "empty" }));
    expect(empty).toContain("No HTTP actions yet. Add one on the HTTP actions screen.");
    expect(empty).toContain("Open HTTP actions");
    const old = field(inspector(NO_MENU_TARGETS, { catalogKnown: false }));
    expect(old).toContain("No HTTP actions to list yet.");
    expect(old).not.toContain("Open HTTP actions");
    // The catalog alone: the same list, no iPhone marks, only the phone's
    // own warning as the page editor shows it.
    const before = field(inspector({ ...NO_MENU_TARGETS, httpActions: CATALOG.httpActions }, { catalogKnown: true }));
    expect(before).toContain(">Outdoor Temp</option>");
    expect(before).toContain(">Garage Door (needs setup)</option>");
    expect(before).not.toContain("(on the iPhone)");
  });

  it("is read when the preview device opens, which a return to the editor does too, and on a reconnect", () => {
    const source = readFileSync(join(__dirname, "..", "src", "watch-menus", "menu-editor.ts"), "utf8");
    expect(source.match(/void this\.loadHttpLibrary\(\);/g)).toHaveLength(2);
    expect(source).toMatch(/connectedCallback\(\): void \{[\s\S]*?this\.openPreview\(this\.watchId\)/);
    expect(source).toMatch(/private openPreview\([\s\S]*?this\.loadContext\(watchId\)/);
  });

  it("the element lists the joined list, and reads the library with the integration's answer", async () => {
    const { el } = editor();
    el.catalog = CATALOG;
    const targets = () => (el.targets as () => MenuTargets).call(el);
    expect(targets().httpActions).toBe(CATALOG.httpActions);
    expect((el.viewHost as () => MenusViewHost).call(el)!.httpLibrary).toBeUndefined();
    let answer: () => Promise<unknown> = async () => ({ revision: 5, document: { actions: [{ id: PORCH, name: "Porch Temp", url: "x" }] } });
    el.hass = { user: { is_admin: true }, states: {}, connection: { sendMessagePromise: (m: { type: string }) => (m.type === "wrist_assistant/http_actions/get" ? answer() : Promise.reject(new Error("no"))) } } as unknown as HassLike;
    await (el.loadHttpLibrary as () => Promise<void>).call(el);
    expect(targets().httpActions.map((a) => a.name)).toEqual(["Porch Temp", "Open Gate", "Outdoor Temp", "HTTP Action", "Garage Door"]);
    expect((el.viewHost as () => MenusViewHost).call(el)!.httpLibrary).toBe("held");
    // A dropped socket keeps what is shown; an integration older than the
    // library has none.
    answer = () => Promise.reject(new Error("socket closed"));
    await (el.loadHttpLibrary as () => Promise<void>).call(el);
    expect(targets().httpActions[0]!.name).toBe("Porch Temp");
    answer = () => Promise.reject(Object.assign(new Error("Unknown command."), { code: "unknown_command" }));
    await (el.loadHttpLibrary as () => Promise<void>).call(el);
    expect(targets().httpActions).toBe(CATALOG.httpActions);
    answer = async () => ({ revision: 0 });
    await (el.loadHttpLibrary as () => Promise<void>).call(el);
    expect(targets().httpActions).toBe(CATALOG.httpActions);
    expect((el.viewHost as () => MenusViewHost).call(el)!.httpLibrary).toBe("empty");
  });
});
