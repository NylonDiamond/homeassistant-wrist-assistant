// The page editor element itself, where it can be read without a page: the
// keys it leaves to a focused field, and the stage's tiles, which stand on
// the page's own background rather than on a patch of its color. Then the
// editor bar with its page picker and devices, the stage that stands in for
// the old Pages and Tiles lists (hidden tiles, spacers, a tile with no id,
// Tab, Add tile, the help, the fades), the ··· menu, the Live strip and the
// zoom. The editor is stood up in library mode, its only mode, on one
// library page.

import { html } from "lit";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { HassLike, OwnerSummary, WatchConfigRecord } from "../src/ha-api.js";
import type { LibrarySummary } from "../src/library/client.js";
import { libraryDraftKey } from "../src/library/item-mode.js";
import { libraryOf } from "../src/library/model.js";
import type { TickChip } from "../src/library/ticks.js";
import { REFERENCE_CASE } from "../src/renderer.js";
import { arrangePickedPart, setArrangePickedPart } from "../src/watch-pages/arrange-model.js";
import { type WatchCatalog, readWatchCatalog } from "../src/watch-pages/catalog.js";
import { firstFreeWatchCell, giveWatchTileId, lastFreeWatchCell } from "../src/watch-pages/edit.js";
import { watchKeysTypeText } from "../src/watch-pages/editor-host.js";
import { forgetWatchPagesDraft, takeWatchPagesRecord } from "../src/watch-pages/kept.js";
import type { WatchPage, WatchPageTile, WatchPagesDocument } from "../src/watch-pages/model.js";
import type { NameFieldInput } from "../src/watch-pages/page-frame.js";
import { pageDevicesText, stageHiddenReason, stageHiddenText, watchPageCopy } from "../src/watch-pages/page-editor.js";
import {
  PAGE_INSPECTOR_MAX,
  PAGE_INSPECTOR_MIN,
  PAGE_INSPECTOR_WIDTH,
  PAGE_STAGE_MIN,
  PAGE_ZOOM_STEPS,
  STAGE_WHOLE_KEY,
  STAGE_ZOOM_KEY,
  cellRectPx,
  stageFitZoom,
  stageGrid,
  stageZoomIn,
  stageZoomLabel,
  stageZoomOut,
} from "../src/watch-pages/stage.js";
import { WATCH_TILE_DEFAULTS } from "../src/watch-pages/tile-new.js";

/** What the edit screen's grid is built from, as the last draw left it. */
/** The watch picture's grid as the stage last drew it. */
function gridArgs(el: Record<string, unknown>): [number, number, number, number] {
  const geom = (el.stageGeom as Record<string, { screen: { width: number }; topInset: number; sideInset: number }>).watch!;
  return [geom.screen.width, geom.topInset, el.stageScale as number, geom.sideInset];
}

function sheet(): string {
  const element = customElements.get("wa-page-editor") as unknown as { styles: unknown };
  const flat = (s: unknown): string => (Array.isArray(s) ? s.map(flat).join("\n") : String((s as { cssText?: string } | undefined)?.cssText ?? ""));
  return flat(element.styles);
}

/** The declarations of the first rule whose selector is exactly `selector`. */
function rule(css: string, selector: string): string {
  const at = css.search(new RegExp(`(^|[}\\s])${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{`));
  if (at < 0) return "";
  const open = css.indexOf("{", at);
  return css.slice(open + 1, css.indexOf("}", open));
}

describe("keys", () => {
  it("leave only text-like fields to themselves; Cmd+Z on a slider or a menu is the editor's", () => {
    for (const type of ["text", "number", "search", ""]) expect(watchKeysTypeText("INPUT", type, false), type).toBe(true);
    expect(watchKeysTypeText("TEXTAREA", undefined, false)).toBe(true);
    expect(watchKeysTypeText("DIV", undefined, true)).toBe(true);
    for (const type of ["range", "color", "checkbox", "radio", "button"]) expect(watchKeysTypeText("INPUT", type, false), type).toBe(false);
    expect(watchKeysTypeText("SELECT", undefined, false)).toBe(false);
    expect(watchKeysTypeText("BUTTON", undefined, false)).toBe(false);
  });
});

describe("the stage", () => {
  it("draws no ground under a tile: the screen's background shows through", () => {
    const tile = rule(sheet(), ".pe-tile");
    expect(tile).toContain("position: absolute");
    expect(tile).toMatch(/background:\s*transparent/);
    expect(sheet()).not.toContain("--pe-base");
  });
});

// ── the chrome ──────────────────────────────────────────────────────────

/** A template flattened to its markup, values in place (a bound attribute
 * comes out unquoted, a boolean as true or false). A `repeat()` is drawn
 * with its own template, so its rows are there too. */
const flat = (v: unknown): string => {
  if (Array.isArray(v)) return v.map(flat).join("");
  if (v !== null && typeof v === "object" && "strings" in v && "values" in v) {
    const r = v as { strings: readonly string[]; values: unknown[] };
    return r.strings.map((s, i) => s + (i < r.values.length ? flat(r.values[i]) : "")).join("");
  }
  if (v !== null && typeof v === "object" && "_$litDirective$" in v && "values" in v) {
    const [items, second, third] = (v as { values: unknown[] }).values;
    const draw = (third ?? second) as unknown;
    if (Array.isArray(items) && typeof draw === "function") return items.map((item, i) => flat((draw as (x: unknown, i: number) => unknown)(item, i))).join("");
    return "";
  }
  return typeof v === "string" || typeof v === "number" || typeof v === "boolean" ? String(v) : "";
};

/** One page whose tiles are stored out of reading order: Gap (row 6),
 * Bottom (row 3), Right (row 0, column 6), Left (row 0, column 0). Left has
 * state icons, Right a tap of its own; Gap is a spacer, which may repeat. */
const HALL: WatchPagesDocument = {
  schemaVersion: 1,
  pages: [
    {
      id: "P-HALL", name: "Hall", items: [
        { id: "T-GAP", entityId: "spacer.5A17E000-0000-4000-8000-0000000000AA", gridRow: 6, gridCol: 0, colSpan: 2, rowSpan: 2, showLabel: false },
        { id: "T-BOTTOM", entityId: "light.bottom", customLabel: "Bottom", gridRow: 3, gridCol: 0, colSpan: 4, rowSpan: 3 },
        { id: "T-RIGHT", entityId: "light.right", customLabel: "Right", gridRow: 0, gridCol: 6, colSpan: 6, rowSpan: 3, singleTapAction: "moreInfo" },
        { id: "T-LEFT", entityId: "switch.left", customLabel: "Left", gridRow: 0, gridCol: 0, colSpan: 6, rowSpan: 3, stateIcons: { on: "bolt.fill" } },
      ],
    },
    { id: "P-YARD", name: "Yard", items: [] },
  ],
} as unknown as WatchPagesDocument;

const WATCHES = [
  { owner_watch_id: "chrome-w1", device_name: "Jesse's Watch", device_kind: "watch", paired_iphone_name: null },
  { owner_watch_id: "chrome-w2", device_name: "Chen's Watch", device_kind: "watch", paired_iphone_name: null },
] as unknown as OwnerSummary[];

let editors = 0;

/** The editor with `document` (HALL unless given) open in the library as
 * its first page, previewed on the first watch, an administrator's hass,
 * and a button for the bar's right end handed in. HALL's draft also holds
 * Yard, an empty page, for the tests that need one. */
function editor(selectedTileId?: string, document: WatchPagesDocument = HALL, states: Record<string, unknown> = {}) {
  const watchId = `${WATCHES[0]!.owner_watch_id}-${++editors}`;
  const owners = [{ ...WATCHES[0]!, owner_watch_id: watchId }, WATCHES[1]!] as OwnerSummary[];
  const Ctor = customElements.get("wa-page-editor") as unknown as new () => Record<string, unknown>;
  const el = new Ctor();
  el.hass = {
    user: { is_admin: true },
    states: { "light.right": { entity_id: "light.right", state: "on", attributes: { friendly_name: "Right lamp" } }, ...states },
  } as unknown as HassLike;
  el.owners = owners;
  const pageId = ((document.pages as { id: string }[])[0]!).id;
  const ref = { kind: "pages", id: pageId };
  el.libraryItem = ref;
  // As `followLibraryItem` leaves it once it opened the item.
  el.openedItem = ref;
  el.watchId = watchId;
  el.record = {
    kind: "pages", revision: 4, hash: null, updated_at: new Date(Date.now() - 2 * 60_000).toISOString(), updated_by: "panel",
    delivered_revision: 4, delivered_at: null, document,
  } as unknown as WatchConfigRecord;
  el.barActions = html`<button class="tb-btn tb-watch">Watch settings</button>`;
  // The inspector's own markup is not what these tests read, and its field
  // rows ask the document what has focus, which Node does not have.
  el.renderInspector = () => html`<div class="insp-stub"></div>`;
  const key = libraryDraftKey(ref as { kind: "pages"; id: string });
  forgetWatchPagesDraft(key);
  takeWatchPagesRecord(key, document, 4);
  el.selectedPageId = pageId;
  el.selectedTileId = selectedTileId;
  return {
    el,
    owners,
    whole: () => flat((el.render as () => unknown).call(el)),
    body: () => flat((el.renderBody as (w: readonly OwnerSummary[]) => unknown).call(el, owners)),
    draft: () => (el as unknown as { draft: { document: WatchPagesDocument; canUndo: boolean; undo(): boolean } }).draft,
    call: (name: string, ...args: unknown[]) => (el[name] as (...a: unknown[]) => unknown).call(el, ...args),
  };
}

/** Stand-ins for what a key, a press and a selection reach for in a
 * browser: the window's listeners, the element classes, the focused element
 * and the render root. Undone after each test that uses them. */
function stubBrowser(el: Record<string, unknown>): { Element: new () => object } {
  vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
  const Element = ((globalThis as { HTMLElement?: unknown }).HTMLElement ?? class {}) as new () => object;
  vi.stubGlobal("HTMLElement", Element);
  vi.stubGlobal("HTMLInputElement", (globalThis as { HTMLInputElement?: unknown }).HTMLInputElement ?? class extends Element {});
  vi.stubGlobal("document", { activeElement: null });
  el.leaveTile = () => undefined;
  el.renderRoot = { activeElement: null, querySelector: () => null, querySelectorAll: () => [] };
  // Node has no CSS.escape to look a tile's button up by.
  el.tileButton = () => null;
  return { Element };
}

/** An element of the stub's class that has `classes`. */
function nodeOf(Element: new () => object, ...classes: string[]): object {
  return Object.assign(new Element(), { tagName: "DIV", classList: { contains: (c: string) => classes.includes(c) } });
}

/** A key as the window's listener hears it, its path from `from` up through
 * the editor. */
function keyEvent(el: object, key: string, from: object, mods: Record<string, boolean> = {}) {
  let prevented = false;
  return {
    event: { key, defaultPrevented: false, altKey: false, shiftKey: false, metaKey: false, ctrlKey: false, ...mods,
      composedPath: () => [from, el], preventDefault: () => { prevented = true; }, stopPropagation: () => undefined },
    prevented: () => prevented,
  };
}

/** The stage's button for one tile, up to its face. */
function stageTile(text: string, id: string): string {
  const at = text.search(new RegExp(`data-tile=${id}\\s`));
  if (at < 0) return "";
  return text.slice(text.lastIndexOf(`<button type="button" class="pe-tile`, at), text.indexOf("</button>", at));
}

/** A library of three pages: Hall on the first watch, Yard on no device,
 * Porch on both watches. */
function library(owners: readonly OwnerSummary[]) {
  const [w1, w2] = owners.map((o) => o.owner_watch_id) as [string, string];
  const summary = {
    pages: {
      "P-HALL": { item: (HALL.pages as WatchPage[])[0], owners: [w1] },
      "P-YARD": { item: (HALL.pages as WatchPage[])[1], owners: [] },
      "P-PORCH": { item: { id: "P-PORCH", name: "Porch", items: [] }, owners: [w1, w2] },
    },
    status_pages: {}, menus: {}, picks: {},
  } as unknown as LibrarySummary;
  return libraryOf(summary);
}

/** The editor with `library` read, and a store that makes every page it is
 * asked to (each create kept in `made`) and opens nothing. */
function withLibrary(made: unknown[] = [], opened: string[] = []) {
  const e = editor();
  const lib = library(e.owners);
  e.el.lib = {
    library: lib,
    store: {
      library: lib, pending: new Map(), noteFor: () => undefined, savedStamp: () => undefined,
      createItem: async (_kind: string, document: unknown) => {
        made.push(document);
        return { ok: true, reply: { id: `MADE-${made.length}`, revision: 1 } };
      },
    },
  };
  e.el.onOpenItem = (id: string) => { opened.push(id); };
  return { ...e, made, opened };
}

describe("the editor bar", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /** The bar, from its start to the end of the sticky top block. */
  const barOf = (text: string): string => text.slice(text.indexOf(`<div class="wa-bar pe-bar"`), text.indexOf(`<div class="layout pe-layout`));

  it("is one row over both columns: All pages, the picker, the devices pill, then Undo, Redo, the save status, ··· and Help", () => {
    const { whole } = withLibrary();
    const text = whole();
    const bar = barOf(text);
    expect(bar).toContain(`class="tb-btn tb-back pe-bar-back" title=Back to the Pages board`);
    expect(bar).toContain("<span>All pages</span>");
    const order = [`pe-bar-back"`, `class="pe-pp"`, `class="pe-name"`, `class="pe-bar-meta"`, `class="pe-bar-on pe-bar-inline `, `class="spacer"`, `class="pe-bar-right"`, `aria-label="Undo"`, `aria-label="Redo"`, `class="pe-saved"`, `class="tb-btn tb-more"`, `pe-bar-help`]
      .map((p) => bar.indexOf(p));
    expect(order.every((i) => i > -1), String(order)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    // No second or third row: no page head, no canvas head, no Shared tag.
    for (const gone of [`class="pe-head"`, `class="cv-head"`, "lib-mode-tag", "Editing page", "Switch page</span>", "lib-on over-stage"]) {
      expect(text, gone).not.toContain(gone);
    }
    expect(text).toContain(`<div class="layout pe-layout pe-wide"`);
    // One gutter, between the stage and the settings; no side lists.
    expect(text.split(`class="gutter`).length - 1).toBe(1);
    for (const gone of ["pe-pages-card", "pe-tiles-card", "pe-list-split", "pe-tile-row", "pe-page-row", "column left", "--wa-left"]) {
      expect(text, gone).not.toContain(gone);
    }
  });

  it("draws a grid button for the switcher, then the name as a field in place, then the tile count, with no Shared", () => {
    const { whole } = editor();
    const text = whole();
    const button = text.slice(text.indexOf(`<button type="button" class="pe-pp"`), text.indexOf("</button>", text.indexOf(`class="pe-pp"`)));
    expect(button).toContain(`aria-haspopup="dialog" aria-expanded=false`);
    expect(button).toContain("aria-label=Switch page. Editing Hall");
    expect(button).toContain("title=Pick a page to edit, or make one");
    expect(text).toMatch(/<span class="pe-name" data-size=Hall>\s*<input type="text" class="pe-name-in" size="1" aria-label=Page name/);
    expect(text).toContain(`<span class="pe-bar-meta">4 tiles</span>`);
    expect(text).not.toContain(">Shared<");
    expect(text).not.toContain("pe-pp-pop");
  });

  it("stands the ticked devices after the name while they fit, else folds them into one pill which opens Shown on with ticked devices as checkboxes, the rest folded, with no saves at once", () => {
    const { el, whole, owners } = withLibrary();
    // While they fit: the ticks themselves, in the bar, and no pill.
    const wide = barOf(whole());
    expect(wide).toMatch(/<div class="pe-bar-on pe-bar-inline "[^>]*aria-label=Which devices do you want this on\?>/);
    expect(wide).toContain(`role="checkbox"`);
    expect(wide).not.toContain("pe-bar-devs");
    el.barFold = true;
    const shut = barOf(whole());
    // Shut: one pill saying how many devices, and no ticks.
    expect(shut).toMatch(/<button type="button" class="pe-bar-devs " aria-expanded=false aria-haspopup="true"/);
    expect(shut).toMatch(/<span>On \d+ devices?<\/span>/);
    expect(shut).not.toContain(`role="checkbox"`);
    expect(shut).not.toContain("pe-bar-devs-pop");
    // Open: the old ticks, under the pill.
    el.barDevicesOpen = true;
    const bar = barOf(whole());
    expect(bar).toMatch(/class="pe-bar-devs " aria-expanded=true/);
    expect(bar).toMatch(/<div class="pe-bar-on pe-bar-devs-pop "[^>]*aria-label=Which devices do you want this on\?>/);
    expect(bar).toContain(`<span class="lt-lead">Shown on</span>`);
    expect(bar).toContain(`role="checkbox"`);
    expect(bar).toContain(owners[0]!.device_name);
    expect(bar).toContain("+ Add to a device");
    expect(bar).not.toContain("saves at once");
    const css = sheet();
    expect(rule(css, ".pe-bar-on wa-chip-row > .lt-chip.off:not(.add)")).toContain("display: none");
    expect(rule(css, ".pe-bar-on wa-chip-row > .lt-fold")).toContain("display: inline-flex");
  });

  it("keeps the manual save: Saved with nothing to save, Unsaved changes and Save with edits", () => {
    const { el, whole, draft } = editor();
    // Not in a document: there is no focused field to let go of.
    el.leaveTile = () => undefined;
    const bar = () => barOf(whole());
    expect(bar()).toMatch(/<span class="pe-saved" role="status"[^>]*><svg[\s\S]*<span>Saved<\/span>/);
    expect(bar()).not.toContain(`class="primary save`);
    (el.duplicateTile as (id?: string) => void).call(el, "T-GAP");
    expect(draft().canUndo).toBe(true);
    const dirty = bar();
    expect(dirty).not.toContain(`class="pe-saved"`);
    expect(dirty).toContain("<span>Unsaved changes</span>");
    expect(dirty).toMatch(/class="primary save dirty pe-save" \?disabled=false[^>]*>Save<\/button>/);
    expect(rule(sheet(), ".wa-bar.pe-bar button.primary.save.pe-save")).toContain("var(--wa-hue-blue)");
  });

  it("toggles Help, the same switch as the inspector's, kept in this browser", () => {
    const { el, whole } = editor();
    el.helpOn = false;
    expect(barOf(whole())).toMatch(/class="tb-btn pe-bar-help " aria-pressed=false/);
    el.helpOn = true;
    expect(barOf(whole())).toMatch(/class="tb-btn pe-bar-help on" aria-pressed=true/);
  });

  it("keeps a way back while the page is still loading", () => {
    const { el } = editor();
    el.loading = true;
    const bar = flat((el.renderTopBar as (d: unknown) => unknown).call(el, (el as unknown as { draft: unknown }).draft));
    expect(bar).toContain(`class="tb-btn tb-back pe-bar-back"`);
    expect(bar).not.toContain("pe-pp");
  });

  it("says where a page is in a few words", () => {
    expect(pageDevicesText([])).toBe("On no device yet");
    expect(pageDevicesText(["Jesse's Watch"])).toBe("On Jesse's Watch");
    expect(pageDevicesText(["Jesse's Watch", "Kitchen"])).toBe("On Jesse's Watch and Kitchen");
    expect(pageDevicesText(["a", "b", "c"])).toBe("On 3 devices");
  });
});

describe("the page picker", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const cards = (text: string) => [...text.matchAll(/class="pe-pp-card[^"]*" data-pick-page=([^\s]+)/g)].map((m) => m[1]);

  it("opens a popover of every page in the library as a card with its picture, the open one tagged Editing, then New page", () => {
    const { el, whole: body, call } = withLibrary();
    call("togglePicker");
    expect(el.pickerOpen).toBe(true);
    // The find field takes focus once drawn.
    expect(el.focusAfter).toBe(".pe-pp-find");
    const text = body();
    const pop = text.slice(text.indexOf(`<div class="pe-pp-pop"`));
    expect(pop).toContain(`role="dialog" aria-label="Switch page"`);
    expect(pop).toContain("<strong>Pick a page to edit</strong>");
    expect(pop).toContain(`<span class="pe-pp-count">3 pages</span>`);
    expect(pop).toContain(`placeholder="Find a page"`);
    expect(cards(pop)).toEqual(["P-HALL", "P-YARD", "P-PORCH"]);
    expect(pop.match(/<span class="pe-pic"/g)).toHaveLength(3);
    expect(pop).toMatch(/class="pe-pp-card on" data-pick-page=P-HALL[\s\S]*?<span class="pe-pp-tag">Editing<\/span>/);
    expect(pop.match(/pe-pp-tag/g)).toHaveLength(1);
    // Porch is on both watches.
    expect(pop).toContain(`<span class="pe-pp-card-sub">On Jesse's Watch and Chen's Watch</span>`);
    expect(pop).toMatch(/class="pe-pp-card pe-pp-new" \?disabled=false[\s\S]*New page/);
    // Renaming is the bar's own field now, not the popover's foot.
    expect(pop).not.toContain("Rename");
    expect(pop).toContain(`class="pe-btn pe-pp-dup"`);
    expect(pop).toContain(">Open the Pages board</button>");
    // A second press of the button shuts it, focus back on the button.
    call("togglePicker");
    expect(el.pickerOpen).toBe(false);
    expect(el.focusAfter).toBe(".pe-pp");
    expect(body()).not.toContain("pe-pp-pop");
  });

  it("filters the cards by name as the find field is typed in", () => {
    const { el, whole: body, call } = withLibrary();
    call("togglePicker");
    el.pickerFind = "YA";
    expect(cards(body())).toEqual(["P-YARD"]);
    // New page stays, whatever is typed.
    expect(body()).toContain("pe-pp-new");
    el.pickerFind = "o";
    expect(cards(body())).toEqual(["P-PORCH"]);
    el.pickerFind = "zzz";
    expect(cards(body())).toEqual([]);
    expect(body()).toContain(`No page's name has "zzz" in it.`);
    // Opening it again starts with every page.
    call("togglePicker");
    call("togglePicker");
    expect(el.pickerFind).toBe("");
  });

  it("switches page: a card opens that page in this editor and shuts the popover, the open page's card only shuts it", () => {
    const { el, call, opened, whole } = withLibrary();
    stubBrowser(el);
    call("togglePicker");
    const drawn = (el.render as () => unknown).call(el);
    const card = findTemplate(drawn, (t) => t.strings[0]!.includes(`class="pe-pp-card`) && t.values.includes("P-YARD"));
    expect(card).toBeDefined();
    listener(card!, "click")({} as Event);
    expect(opened).toEqual(["P-YARD"]);
    expect(el.pickerOpen).toBe(false);
    call("togglePicker");
    call("openPickedPage", "p-hall");
    expect(opened).toEqual(["P-YARD"]);
    expect(el.pickerOpen).toBe(false);
    expect(whole()).not.toContain("pe-pp-pop");
  });

  it("shuts on Escape, from its find field too, and on a press outside it, not inside", () => {
    const { el, call } = withLibrary();
    const { Element } = stubBrowser(el);
    call("togglePicker");
    const find = Object.assign(new Element(), { tagName: "INPUT", type: "search", classList: { contains: () => false } });
    const esc = keyEvent(el, "Escape", find);
    call("onKeyDown", esc.event);
    expect(esc.prevented()).toBe(true);
    expect(el.pickerOpen).toBe(false);
    expect(el.focusAfter).toBe(".pe-pp");
    call("togglePicker");
    call("onWindowPointerDown", { composedPath: () => [nodeOf(Element, "pe-pp-card"), nodeOf(Element, "pe-pp-wrap")] });
    expect(el.pickerOpen).toBe(true);
    call("onWindowPointerDown", { composedPath: () => [nodeOf(Element, "pe-screen")] });
    expect(el.pickerOpen).toBe(false);
  });

  it("renames the page in place: Enter or a click away keeps it in one undo step, Escape drops it, empty goes back", () => {
    const { el, whole: body, call, draft } = withLibrary();
    stubBrowser(el);
    const name = () => ((draft().document.pages as WatchPage[])[0]!).name;
    const field = () => call("nameField", (el.currentPage as () => unknown).call(el)) as NameFieldInput;
    // Both fields draw what is typed, in the bar and in the inspector.
    field().onInput("Hallway");
    expect(body()).toMatch(/<span class="pe-name" data-size=Hallway>/);
    expect(name()).toBe("Hall");
    // No save runs in this test: a save is the next one's.
    el.save = () => Promise.resolve(undefined);
    field().onCommit();
    expect(name()).toBe("Hallway");
    expect(el.renaming).toBeUndefined();
    expect((draft() as unknown as { undoDepth: number }).undoDepth).toBe(1);
    field().onInput("Nope");
    field().onCancel();
    expect(name()).toBe("Hallway");
    field().onInput("   ");
    field().onCommit();
    expect(name()).toBe("Hallway");
    expect(field().typed).toBeUndefined();
    expect((draft() as unknown as { undoDepth: number }).undoDepth).toBe(1);
  });

  it("saves a new name at once with nothing else waiting, and leaves it with the other edits when there are some", () => {
    const { el, call, draft } = withLibrary();
    stubBrowser(el);
    const saves: unknown[] = [];
    el.save = (anyway?: unknown) => { saves.push(anyway); return Promise.resolve(undefined); };
    const field = () => call("nameField", (el.currentPage as () => unknown).call(el)) as NameFieldInput;
    field().onInput("Hallway");
    field().onCommit();
    expect(saves).toEqual([true]);
    // The same name again writes nothing, so nothing goes out.
    field().onInput("Hallway");
    field().onCommit();
    expect(saves).toEqual([true]);
    // Now edits wait (the name above, in this stand-in, never left): a rename joins them.
    expect((draft() as unknown as { dirty: boolean }).dirty).toBe(true);
    field().onInput("Hall two");
    field().onCommit();
    expect(saves).toEqual([true]);
  });

  it("makes a New page and a Duplicate in the library and opens them; only for an administrator", async () => {
    const { el, call, made, opened } = withLibrary();
    stubBrowser(el);
    call("togglePicker");
    await call("newPickedPage");
    const fresh = ((made[0] as WatchPagesDocument).pages as WatchPage[])[0]!;
    expect(fresh.name).toBe("New Page 1");
    expect(fresh.items).toEqual([]);
    expect(opened).toEqual(["MADE-1"]);
    expect(el.pickerOpen).toBe(false);
    await call("duplicatePage");
    const copy = ((made[1] as WatchPagesDocument).pages as WatchPage[])[0]!;
    expect(copy.name).toBe("Hall copy");
    expect(copy.id).not.toBe("P-HALL");
    expect(opened).toEqual(["MADE-1", "MADE-2"]);
    // Not an administrator: neither makes a page, and both say why.
    el.hass = { ...(el.hass as object), user: { is_admin: false } };
    expect(call("pickerMakeRefusal")).toBe("Only an administrator can make a page.");
    call("togglePicker");
    expect(flat((el.render as () => unknown).call(el))).toMatch(/class="pe-pp-card pe-pp-new" \?disabled=true\s+title=Only an administrator can make a page\./);
    await call("duplicatePage");
    expect(made).toHaveLength(2);
  });

  it("copies a page with new ids for every tile and a spacer's own id, keeping its groups", () => {
    const hall = { ...(HALL.pages as WatchPage[])[0]!, groups: [{ id: "G1" }] } as WatchPage;
    (hall.items as WatchPageTile[])[1] = { ...(hall.items as WatchPageTile[])[1]!, groupId: "G1" };
    const copy = watchPageCopy(hall, "p-new", "Hall copy");
    expect(copy.id).toBe("P-NEW");
    expect(copy.name).toBe("Hall copy");
    const before = hall.items as WatchPageTile[];
    const after = copy.items as WatchPageTile[];
    expect(after).toHaveLength(before.length);
    for (let i = 0; i < after.length; i++) expect(after[i]!.id).not.toBe(before[i]!.id);
    expect(after[0]!.entityId).toMatch(/^spacer\./);
    expect(after[0]!.entityId).not.toBe(before[0]!.entityId);
    expect(after[1]!.entityId).toBe("light.bottom");
    expect(after[1]!.groupId).toBe("G1");
    expect(copy.groups).toEqual([{ id: "G1" }]);
    // The page it was made from is untouched.
    expect(before[0]!.id).toBe("T-GAP");
  });

  it("reads clearly at 4K and 100%: a name a size up from the bar's words, the popover on the editor's tokens", () => {
    const css = sheet();
    expect(rule(css, ".pe-name")).toContain("font-size: 18px");
    expect(rule(css, ".pe-pp-pop")).toContain("var(--wa-shadow-pop)");
    expect(rule(css, ".pe-pp-card.on")).toContain("var(--wa-sel-ring)");
  });
});

// ── the stage, where the lists were ─────────────────────────────────────

describe("the stage's quiet tiles", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /** HALL with Left hidden while its switch is off, and Right shown only
   * while the sun is up. */
  const RULED = {
    ...HALL,
    pages: [{
      ...(HALL.pages as WatchPage[])[0]!,
      items: (HALL.pages as { items: WatchPageTile[] }[])[0]!.items.map((t) =>
        t.id === "T-LEFT" ? { ...t, hideWhenInactive: true }
        : t.id === "T-RIGHT" ? { ...t, showWhen: { entityId: "sun.sun", comparisonOperator: "eq", state: "above_horizon" } }
        : t),
    }],
  } as unknown as WatchPagesDocument;
  const STATES = {
    "switch.left": { entity_id: "switch.left", state: "off", attributes: {} },
    "sun.sun": { entity_id: "sun.sun", state: "below_horizon", attributes: {} },
  };

  it("fades a tile its Show tile rule hides, with a dashed edge and a tag saying why, and keeps it a button to pick", () => {
    const { el, body } = editor(undefined, RULED, STATES);
    el.liveStates = true;
    const text = body();
    const left = stageTile(text, "T-LEFT");
    expect(left).toMatch(/^<button type="button" class="pe-tile  faded /);
    expect(left).toContain(`<span class="pe-hid-tag">Hidden while off</span>`);
    expect(left).toContain("@click=");
    const right = stageTile(text, "T-RIGHT");
    expect(right).toMatch(/class="pe-tile  faded /);
    expect(right).toContain(`<span class="pe-hid-tag">Hidden by a rule</span>`);
    expect(right).toContain("Hidden by a rule");
    expect(stageTile(text, "T-BOTTOM")).not.toContain("faded");
    // Off Live preview every tile is drawn on: none is hidden.
    el.liveStates = false;
    expect(body()).not.toContain("pe-hid-tag");
    // Faded with a dashed edge, the tag at full strength.
    const css = sheet();
    expect(rule(css, ".pe-tile.spacer::before, .pe-tile.faded::before")).toContain("dashed");
    expect(rule(css, ".pe-tile.faded > :not(.pe-hid-tag):not(.pe-spacer-word)")).toContain("opacity: .38");
  });

  it("says why a tile is hidden: its own state off, or a rule", () => {
    const tile = (t: Record<string, unknown>) => ({ id: "T", entityId: "light.a", ...t }) as WatchPageTile;
    const states = { "light.a": { state: "off" }, "sun.sun": { state: "below_horizon" } } as never;
    expect(stageHiddenReason(tile({}), states)).toBeUndefined();
    expect(stageHiddenReason(tile({ hideWhenInactive: true }), states)).toBe("off");
    expect(stageHiddenReason(tile({ hideWhenInactive: true }), { "light.a": { state: "on" } } as never)).toBeUndefined();
    expect(stageHiddenReason(tile({ showWhen: { entityId: "sun.sun", comparisonOperator: "eq", state: "above_horizon" } }), states)).toBe("rule");
    // On again, but its condition still hides it.
    expect(stageHiddenReason(tile({ hideWhenInactive: true, showWhen: { entityId: "sun.sun", comparisonOperator: "eq", state: "above_horizon" } }),
      { "light.a": { state: "on" }, "sun.sun": { state: "below_horizon" } } as never)).toBe("rule");
    expect(stageHiddenText("off")).toBe("Hidden while off");
    expect(stageHiddenText("rule")).toBe("Hidden by a rule");
  });

  it("outlines a spacer with a dashed edge and its word, so it can be picked", () => {
    const text = editor().body();
    const gap = stageTile(text, "T-GAP");
    expect(gap).toMatch(/^<button type="button" class="pe-tile spacer /);
    expect(gap).toContain(`<span class="pe-spacer-word" aria-hidden="true">Spacer</span>`);
    expect(stageTile(text, "T-LEFT")).not.toContain("pe-spacer-word");
  });

  it("picks a tile stored with no id with a click, which gives it an id in one undo step", () => {
    const NOID = {
      schemaVersion: 1,
      pages: [{ id: "P-OLD", name: "Old", items: [
        { id: "T-ONE", entityId: "light.right", gridRow: 0, gridCol: 0, colSpan: 6, rowSpan: 3 },
        { entityId: "switch.lost", customLabel: "Lost", gridRow: 0, gridCol: 6, colSpan: 6, rowSpan: 3 },
      ] }],
    } as unknown as WatchPagesDocument;
    const { el, body, draft } = editor(undefined, NOID);
    stubBrowser(el);
    const text = body();
    expect(text).toMatch(/<button type="button" class="pe-tile noid [^"]*"[^>]*aria-label=Lost, Switch, with no id/);
    const drawn = (el.renderBody as (w: unknown) => unknown).call(el, el.owners);
    const lost = findTemplate(drawn, (t) => t.strings[0]!.includes(`class="pe-tile noid`));
    expect(lost).toBeDefined();
    listener(lost!, "click")({ stopPropagation: () => undefined } as unknown as Event);
    const items = (draft().document.pages as { items: WatchPageTile[] }[])[0]!.items;
    const id = items[1]!.id as string;
    expect(id).toMatch(/^[0-9A-F-]{36}$/);
    expect(el.selectedTileId).toBe(id);
    expect(draft().canUndo).toBe(true);
    expect(body()).toMatch(new RegExp(`class="pe-tile [^"]*\\bsel\\b[^"]*"\\s+data-tile=${id}`));
    draft().undo();
    expect((draft().document.pages as { items: WatchPageTile[] }[])[0]!.items[1]!.id).toBeUndefined();
    // A tile with an id, or one not on the page, is left as it is.
    const doc = draft().document;
    expect(giveWatchTileId(doc, "P-OLD", items[0]!).document).toBe(doc);
    expect(giveWatchTileId(doc, "P-OLD", { entityId: "x.y" } as WatchPageTile).id).toBeUndefined();
  });

  it("has no blue + Add tile on the stage: the dashed spot on each picture opens the dialog", () => {
    const { el, body } = editor();
    stubBrowser(el);
    const text = body();
    expect(text).not.toContain("pe-stage-add");
    expect(text).toContain(`class="pe-add-slot"`);
    el.phones = true;
    el.sideBySide = true;
    const both = body();
    expect(both).not.toContain("pe-stage-add");
    expect(both.match(/class="pe-add-slot"/g)).toHaveLength(2);
  });

  it("draws a dashed + Add tile spot where a new tile lands, which opens the dialog and is no tile", () => {
    const { el, body, owners, draft } = editor();
    stubBrowser(el);
    const before = draft().document;
    const text = body();
    const slot = text.match(/<button type="button" class="pe-add-slot"[^>]*>/)?.[0];
    expect(slot).toBeDefined();
    expect(text.match(/class="pe-add-slot"/g)).toHaveLength(1);
    // A new 6 by 4 tile lands last, at row 6, column 2 of Hall (after Gap,
    // the last tile), never in the gap beside Bottom: the spot sits on that
    // cell, after the tiles in the screen's markup.
    const { colSpan, rowSpan } = WATCH_TILE_DEFAULTS.tile;
    expect(firstFreeWatchCell((HALL.pages as WatchPage[])[0]!, colSpan, rowSpan)).toEqual({ row: 3, col: 4 });
    expect(lastFreeWatchCell((HALL.pages as WatchPage[])[0]!, colSpan, rowSpan)).toEqual({ row: 6, col: 2 });
    const grid = stageGrid(...gridArgs(el));
    const box = cellRectPx(grid, { row: 6, col: 2, colSpan, rowSpan });
    expect(slot).toContain(`left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px`);
    expect(text.indexOf(`class="pe-add-slot"`)).toBeGreaterThan(text.indexOf(`data-tile=T-LEFT`));
    // No tile: no data-tile, no pressed state, nothing a drag or a pick reads.
    expect(slot).not.toContain("data-tile");
    expect(slot).not.toContain("aria-pressed");
    expect(slot).not.toContain("pe-tile");
    // A click opens the dialog and leaves the pick and the page alone; a
    // press never reaches the screen.
    el.selectedTileId = "T-RIGHT";
    const drawn = (el.renderBody as (w: unknown) => unknown).call(el, owners);
    const spot = findTemplate(drawn, (t) => t.strings[0]!.includes(`class="pe-add-slot"`))!;
    let stopped = 0;
    listener(spot, "pointerdown")({ stopPropagation: () => { stopped += 1; } } as unknown as Event);
    listener(spot, "click")({ stopPropagation: () => { stopped += 1; } } as unknown as Event);
    expect(stopped).toBe(2);
    expect(el.addTileOpen).toBe(true);
    expect(el.selectedTileId).toBe("T-RIGHT");
    expect(draft().document).toBe(before);
    el.addTileOpen = false;
    // An empty page draws it in the first cell.
    const empty = editor(undefined, { schemaVersion: 1, pages: [{ id: "P-NONE", name: "None", items: [] }] } as unknown as WatchPagesDocument);
    const emptyText = empty.body();
    const first = cellRectPx(stageGrid(...gridArgs(empty.el)), { row: 0, col: 0, colSpan, rowSpan });
    expect(emptyText.match(/<button type="button" class="pe-add-slot"[^>]*>/)?.[0]).toContain(`left:${first.left}px;top:${first.top}px;`);
    // None while a save runs, or on a smart page, which fills itself.
    const saving = editor();
    Object.defineProperty(saving.el, "saving", { get: () => true, configurable: true });
    expect(saving.body()).not.toContain("pe-add-slot");
    const smart = editor(undefined, { schemaVersion: 1, pages: [{ id: "P-SMART", name: "Lights on", dynamicConfig: { rules: [] } }] } as unknown as WatchPagesDocument);
    expect(smart.body()).not.toContain("pe-add-slot");
    // Side by side, both pictures are edited, and each has its own.
    el.phones = true;
    el.sideBySide = true;
    expect(body().match(/class="pe-add-slot"/g)).toHaveLength(2);
    // Hidden while a tile moves.
    expect(sheet()).toMatch(/\.pe-screen\.moving \.pe-add-slot\s*\{\s*visibility: hidden/);
    expect(rule(sheet(), ".pe-add-slot")).toMatch(/border: 2px dashed/);
  });

  it("keeps the spot's rows on the stage, so the device grows to hold a spot below the last row", () => {
    // One full-width tile three rows tall leaves the spot on row 3.
    const doc = { schemaVersion: 1, pages: [{ id: "P-ONE", name: "One", items: [
      { id: "T-ONE", entityId: "light.one", gridRow: 0, gridCol: 0, colSpan: 12, rowSpan: 30 },
    ] }] } as unknown as WatchPagesDocument;
    const { el } = editor(undefined, doc);
    const page = (doc.pages as WatchPage[])[0]!;
    const stage = (el.editStage as (p: WatchPage, i: unknown) => { rows: number; slot?: { row: number; rowSpan: number } }).call(el, page, {
      page, pages: [page], screen: { width: 205, height: 251 }, scale: 1, states: {},
    });
    expect(stage.slot).toEqual({ col: 0, row: 30, colSpan: WATCH_TILE_DEFAULTS.tile.colSpan, rowSpan: WATCH_TILE_DEFAULTS.tile.rowSpan });
    expect(stage.rows).toBeGreaterThanOrEqual(30 + WATCH_TILE_DEFAULTS.tile.rowSpan);
  });

  it("puts the states to try, the zoom, Live preview and Preview on in one bar at the stage's foot", () => {
    const { body } = editor("T-RIGHT");
    const text = body();
    const dock = text.indexOf(`<div class="stage-tools pe-dock pe-fbar"`);
    const at = text.indexOf(`aria-label="Preview on"`);
    expect(dock).toBeGreaterThan(text.indexOf(`<div class="pe-stage-body">`));
    // The picked tile's states first, then the zoom, Live preview, Preview on.
    const states = text.indexOf(`<div class="pe-try"`);
    expect(states).toBeGreaterThan(dock);
    expect(text.indexOf(`aria-label="Zoom"`)).toBeGreaterThan(states);
    expect(text.indexOf("Live preview")).toBeGreaterThan(text.indexOf(`aria-label="Zoom"`));
    expect(at).toBeGreaterThan(text.indexOf("Live preview"));
    expect(text).not.toContain(`<div class="pe-try-slot">`);
    expect(text.slice(text.indexOf(`<div class="pe-stage-top">`), text.indexOf(`<div class="pe-stage-body">`))).not.toContain("Preview on");
    // With no tile picked the states are simply absent: the zoom leads.
    const bare = editor().body();
    expect(bare).not.toContain(`class="pe-try"`);
    expect(bare.slice(bare.indexOf(`<div class="stage-tools pe-dock pe-fbar"`))).toMatch(/^<div class="stage-tools pe-dock pe-fbar"[^>]*>\s*<span class="tb-zoom"/);
    // One floating bar, sticky at the stage's foot, whose words never wrap.
    const css = sheet();
    expect(rule(css, ".pe-stage-area > .pe-dock-area")).toContain("position: sticky");
    const bar = rule(css, ".pe-dock-area > .stage-tools.pe-dock.pe-fbar");
    expect(bar).toContain("flex-wrap: nowrap");
    expect(bar).toContain("border-radius: 18px");
    expect(bar).toContain("padding: 7px 8px 7px 12px");
    expect(bar).toContain("gap: 10px");
    expect(css).toMatch(/\.pe-fbar, \.pe-fbar \* \{ white-space: nowrap; \}/);
    expect(rule(css, ".pe-fbar .vchip.vpill b")).toContain("max-width: 180px");
  });

  it("gives the settings one side card's width and the stage the rest, until the gutter is dragged", () => {
    const { el, body, call } = editor();
    body();
    const most = `calc(100% - ${PAGE_STAGE_MIN + 8}px)`;
    // One width before and after the stage is measured, whatever its zoom.
    const style = `--pe-insp-col:clamp(${PAGE_INSPECTOR_MIN}px, ${PAGE_INSPECTOR_WIDTH}px, ${most})`;
    expect(call("inspectorColumnStyle")).toBe(style);
    (el.stageFit as { heightZoom: () => number | undefined }).heightZoom = () => 2;
    expect(call("inspectorColumnStyle")).toBe(style);
    expect(body()).toContain(style);
    // A dragged width wins, as it always has.
    el.inspectorWidth = 400;
    expect(call("inspectorColumnStyle")).toBe(`--pe-insp-col:clamp(${PAGE_INSPECTOR_MIN}px, 400px, ${most})`);
    // Never past the widest a card goes, dragged or not.
    el.inspectorWidth = 900;
    expect(call("inspectorColumnStyle")).toBe(`--pe-insp-col:clamp(${PAGE_INSPECTOR_MIN}px, ${PAGE_INSPECTOR_MAX}px, ${most})`);
    // A stacked editor has one column and no width at all.
    el.inspectorWidth = undefined;
    el.hostWidth = 760;
    expect(el.stacked).toBe(true);
    expect(call("inspectorColumnStyle")).toBe("");
    el.hostWidth = 1000;
    expect(el.stacked).toBe(false);
  });

  it("stacks the stage over the settings under 800px, by the editor's own width", () => {
    const css = sheet();
    expect(css).toMatch(/@container \(max-width: 800px\)\s*\{\s*\.layout\.pe-layout \{ grid-template-columns: minmax\(0, 1fr\); \}/);
    expect(css).not.toMatch(/@container \(max-width: 1100px\)\s*\{\s*\.layout\.pe-layout/);
  });

  it("shows how to use the stage only while Help is on; an empty page and Watch view say so whatever Help says", () => {
    const { el, body } = editor();
    const how = "Click a tile to change it, Shift or Cmd-click to pick several.";
    el.helpOn = false;
    expect(body()).not.toContain(how);
    el.helpOn = true;
    const text = body();
    expect(text).toContain(how);
    // At the top, under Preview on, so it never pushes the dock.
    expect(text.indexOf(how)).toBeGreaterThan(text.indexOf(`<div class="pe-stage-top">`));
    expect(text.indexOf(how)).toBeLessThan(text.indexOf(`<div class="pe-stage-body">`));
    el.helpOn = false;
    const empty = editor(undefined, { schemaVersion: 1, pages: [{ id: "P-NONE", name: "None", items: [] }] } as unknown as WatchPagesDocument);
    empty.el.helpOn = false;
    expect(empty.body()).toContain("No tiles yet.");
  });

  it("fades a tile's look from one to the next, but not while dragging, on a new scale, or for less motion", () => {
    const { el, body } = editor();
    const screen = (text: string) => text.slice(text.indexOf(`<div class="wp-screen pe-screen`), text.indexOf(`tabindex="-1"`, text.indexOf(`<div class="wp-screen pe-screen`)));
    // The first draw at a scale sets it; the next one, at the same scale, fades.
    body();
    expect(screen(body())).toContain("pe-fades");
    // A step to another scale draws once without.
    (el.setZoom as (scale: number) => void).call(el, 2);
    expect(screen(body())).not.toContain("pe-fades");
    expect(screen(body())).toContain("pe-fades");
    // A drag under way: none.
    el.gesture = { kind: "move", started: true, tileId: "T-LEFT", rect: { col: 0, row: 0, colSpan: 6, rowSpan: 3 }, left: 0, top: 0 };
    expect(screen(body())).not.toContain("pe-fades");
    el.gesture = undefined;
    const css = sheet();
    const fades = css.slice(css.indexOf("@media (prefers-reduced-motion: no-preference)"));
    expect(fades).toMatch(/^@media \(prefers-reduced-motion: no-preference\)\s*\{\s*\.pe-screen\.pe-fades \.pe-tile > :not\(\.pe-part\)/);
    const rules = fades.slice(0, fades.indexOf("}"));
    for (const prop of ["background-color .25s", "filter .25s", "opacity .25s", "box-shadow .25s", "transform .25s"]) expect(rules, prop).toContain(prop);
  });

  it("picks the next tile in reading order with Tab and the one before with Shift-Tab, letting go past either end", () => {
    const { el, call, draft } = editor("T-LEFT");
    const { Element } = stubBrowser(el);
    const screen = nodeOf(Element, "pe-screen");
    const tab = (shiftKey = false) => {
      const k = keyEvent(el, "Tab", screen, { shiftKey });
      call("onKeyDown", k.event);
      return k.prevented();
    };
    expect(tab()).toBe(true);
    expect(el.selectedTileId).toBe("T-RIGHT");
    expect(tab()).toBe(true);
    expect(el.selectedTileId).toBe("T-BOTTOM");
    expect(tab(true)).toBe(true);
    expect(el.selectedTileId).toBe("T-RIGHT");
    el.selectedTileId = "T-GAP";
    expect(tab()).toBe(false);
    expect(el.selectedTileId).toBe("T-GAP");
    el.selectedTileId = "T-LEFT";
    expect(tab(true)).toBe(false);
    // From nothing picked on the stage, the first tile; with nothing picked
    // and nothing focused, Tab stays the browser's.
    el.selectedTileId = undefined;
    expect(tab()).toBe(true);
    expect(el.selectedTileId).toBe("T-LEFT");
    el.selectedTileId = undefined;
    const loose = keyEvent(el, "Tab", el);
    call("onKeyDown", loose.event);
    expect(loose.prevented()).toBe(false);
    expect(el.selectedTileId).toBeUndefined();
    // The arrow keys still move the picked tile (down past the spacer under
    // it, which swaps up), not the pick.
    el.selectedTileId = "T-BOTTOM";
    const arrow = keyEvent(el, "ArrowDown", screen);
    call("onKeyDown", arrow.event);
    expect(arrow.prevented()).toBe(true);
    expect(el.selectedTileId).toBe("T-BOTTOM");
    const rows = (draft().document.pages as { items: { id: string; gridRow: number }[] }[])[0]!.items;
    expect(rows.find((t) => t.id === "T-BOTTOM")!.gridRow).toBeGreaterThan(3);
  });

  it("tints the tile under the pointer, and lets the tint go with its own leave", () => {
    const { el, body } = editor();
    expect(stageTile(body(), "T-RIGHT")).toContain("@pointerenter=");
    expect(stageTile(body(), "T-RIGHT")).toContain("@pointerleave=");
    const peek = el.peekStageTile as (id: string, on: boolean) => void;
    peek.call(el, "T-RIGHT", true);
    const text = body();
    expect(text).toMatch(/class="pe-tile [^"]*\bhov\b[^"]*"\s+data-tile=T-RIGHT/);
    expect(text).not.toMatch(/class="pe-tile [^"]*\bhov\b[^"]*"\s+data-tile=T-LEFT/);
    peek.call(el, "T-LEFT", false);
    expect(el.stageHoverTileId).toBe("T-RIGHT");
    peek.call(el, "T-RIGHT", false);
    expect(el.stageHoverTileId).toBeUndefined();
    expect(body()).not.toMatch(/\bhov\b/);
    const css = rule(sheet(), ".pe-tile.hov::after");
    expect(css).toContain("inset: 0");
    expect(css).toContain("22%");
  });
});

// ── templates and their listeners ───────────────────────────────────────

interface Tpl { strings: readonly string[]; values: unknown[] }

/** The first template in a drawn tree that `match` picks, `repeat()` rows
 * included. */
function findTemplate(v: unknown, match: (t: Tpl) => boolean): Tpl | undefined {
  if (Array.isArray(v)) {
    for (const item of v) {
      const found = findTemplate(item, match);
      if (found) return found;
    }
    return undefined;
  }
  if (v === null || typeof v !== "object") return undefined;
  if ("strings" in v && "values" in v) {
    const t = v as Tpl;
    if (match(t)) return t;
    return findTemplate(t.values, match);
  }
  if ("_$litDirective$" in v && "values" in v) {
    const [items, second, third] = (v as { values: unknown[] }).values;
    const draw = (third ?? second) as unknown;
    if (Array.isArray(items) && typeof draw === "function") return findTemplate(items.map((item, i) => (draw as (x: unknown, i: number) => unknown)(item, i)), match);
  }
  return undefined;
}

/** The listener a template binds to `event` on its outer element. */
function listener(t: Tpl, event: string): (e: Event) => void {
  const at = t.strings.findIndex((s) => s.trimEnd().endsWith(`@${event}=`));
  expect(at, `@${event} bound`).toBeGreaterThan(-1);
  return t.values[at] as (e: Event) => void;
}

// ── picking several tiles ───────────────────────────────────────────────

describe("picking several tiles", () => {
  type Mods = { shiftKey?: boolean; metaKey?: boolean; ctrlKey?: boolean };
  type Draft = { document: WatchPagesDocument; canUndo: boolean; undo(): boolean };

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /** The editor, with no focused field to let go of and a stand-in render
   * root, and its clicks and keys. A selection that goes ends a drag on a
   * number at the window, and a key asks whether it was typed in a field. */
  function picker(selectedTileId?: string) {
    const made = editor(selectedTileId);
    const { el } = made;
    stubBrowser(el);
    return {
      ...made,
      click: (id: string, mods: Mods = {}) =>
        (el.clickTile as (i: string, e: Required<Mods>) => void).call(el, id, { shiftKey: false, metaKey: false, ctrlKey: false, ...mods }),
      picked: () => [...(el.multi as ReadonlySet<string>)],
      draft: () => (el as unknown as { draft: Draft }).draft,
      ids: () => ((el as unknown as { draft: Draft }).draft.document.pages as { items: { id: string }[] }[])[0]!.items.map((t) => t.id),
      call: (name: string, ...args: unknown[]) => (el[name] as (...a: unknown[]) => unknown).call(el, ...args),
    };
  }

  it("adds a tile with Cmd or Ctrl-click, takes it out again, and collapses to one", () => {
    const { el, click, picked } = picker("T-LEFT");
    click("T-BOTTOM", { metaKey: true });
    expect(picked()).toEqual(["T-LEFT", "T-BOTTOM"]);
    expect(el.selectedTileId).toBe("T-BOTTOM");
    click("T-RIGHT", { ctrlKey: true });
    expect(picked()).toEqual(["T-LEFT", "T-BOTTOM", "T-RIGHT"]);
    expect(el.selectedTileId).toBe("T-RIGHT");
    // The primary taken out: the last picked in reading order takes over.
    click("T-RIGHT", { metaKey: true });
    expect(picked()).toEqual(["T-LEFT", "T-BOTTOM"]);
    expect(el.selectedTileId).toBe("T-BOTTOM");
    // Down to one: a plain selection of it.
    click("T-LEFT", { metaKey: true });
    expect(picked()).toEqual([]);
    expect(el.selectedTileId).toBe("T-BOTTOM");
    // Down to none.
    click("T-BOTTOM", { metaKey: true });
    expect(el.selectedTileId).toBeUndefined();
    // From nothing, Cmd-click selects the one.
    click("T-GAP", { metaKey: true });
    expect(picked()).toEqual([]);
    expect(el.selectedTileId).toBe("T-GAP");
  });

  it("picks a run in reading order with Shift-click, from the anchor, and a plain click collapses it", () => {
    const { el, click, picked } = picker("T-RIGHT");
    click("T-GAP", { shiftKey: true });
    expect(picked()).toEqual(["T-RIGHT", "T-BOTTOM", "T-GAP"]);
    expect(el.selectedTileId).toBe("T-RIGHT");
    // The anchor stays: a Shift-click the other way runs from it again.
    click("T-LEFT", { shiftKey: true });
    expect(picked()).toEqual(["T-LEFT", "T-RIGHT"]);
    expect(el.selectedTileId).toBe("T-RIGHT");
    click("T-BOTTOM");
    expect(picked()).toEqual([]);
    expect(el.selectedTileId).toBe("T-BOTTOM");
    // With nothing selected, Shift-click selects the one clicked.
    const other = picker();
    other.click("T-BOTTOM", { shiftKey: true });
    expect(other.el.selectedTileId).toBe("T-BOTTOM");
    expect(other.picked()).toEqual([]);
  });

  it("picks every tile with Select all and with Cmd or Ctrl+A, not from a text field", () => {
    const { el, picked, call } = picker();
    call("selectAll");
    expect(picked()).toEqual(["T-LEFT", "T-RIGHT", "T-BOTTOM", "T-GAP"]);
    call("selectTile", undefined);
    expect(picked()).toEqual([]);
    let prevented = 0;
    const key = (mods: Mods, from: unknown = el) => ({ key: "a", defaultPrevented: false, altKey: false, shiftKey: false, metaKey: false, ctrlKey: false, ...mods,
      composedPath: () => [from, el], preventDefault: () => { prevented++; } });
    // In a text field Cmd+A is the field's own.
    const Input = (globalThis as unknown as { HTMLInputElement: new () => object }).HTMLInputElement;
    call("onKeyDown", key({ metaKey: true }, Object.assign(new Input(), { tagName: "INPUT", type: "text", isContentEditable: false })));
    expect(picked()).toEqual([]);
    expect(prevented).toBe(0);
    call("onKeyDown", key({ metaKey: true }));
    expect(picked()).toHaveLength(4);
    expect(prevented).toBe(1);
    call("selectTile", undefined);
    call("onKeyDown", key({ ctrlKey: true }));
    expect(picked()).toHaveLength(4);
    // A plain "a" picks nothing.
    call("selectTile", undefined);
    call("onKeyDown", key({}));
    expect(picked()).toEqual([]);
    expect(prevented).toBe(2);
    // An empty page has nothing to pick.
    el.selectedPageId = "P-YARD";
    call("selectAll");
    expect(picked()).toEqual([]);
    expect(el.selectedTileId).toBeUndefined();
  });

  it("rings every picked tile on the stage, with no resize handles", () => {
    const { el, body, whole, click } = picker("T-RIGHT");
    expect(body()).toContain(`<div class="pe-sel `);
    click("T-BOTTOM", { metaKey: true });
    const text = body();
    for (const id of ["T-RIGHT", "T-BOTTOM"]) {
      expect(stageTile(text, id), id).toMatch(/class="pe-tile [^"]*\bsel\b[^"]*\bmulti"/);
      expect(stageTile(text, id), id).toContain("aria-pressed=true");
    }
    for (const id of ["T-LEFT", "T-GAP"]) {
      expect(stageTile(text, id), id).not.toMatch(/\bsel\b/);
      expect(stageTile(text, id), id).toContain("aria-pressed=false");
    }
    expect(text).not.toContain(`<div class="pe-sel `);
    // The ··· menu's Duplicate and Delete speak of both; the states to try
    // are one tile's, so none stand over the dock.
    el.topMenuOpen = true;
    const all = whole();
    el.topMenuOpen = false;
    expect(all).toMatch(/class="row pe-menu-dup"[^>]*>Duplicate 2 tiles</);
    expect(all).toContain("title=Delete 2 tiles (Delete or Backspace)");
    expect(text).not.toContain(`class="pe-try"`);
    // A press on the screen lets them all go.
    el.selectedTileId = "T-BOTTOM";
    (el.selectTile as (id: string | undefined) => void).call(el, undefined);
    expect((el.multi as ReadonlySet<string>).size).toBe(0);
  });

  it("deletes every picked tile in one undo step", () => {
    const { el, click, draft, ids, call } = picker("T-LEFT");
    click("T-BOTTOM", { metaKey: true });
    expect(draft().canUndo).toBe(false);
    call("deleteTile");
    expect(ids()).toEqual(["T-GAP", "T-RIGHT"]);
    call("reconcileSelection");
    expect((el.multi as ReadonlySet<string>).size).toBe(0);
    expect(el.selectedTileId).toBeUndefined();
    expect(draft().canUndo).toBe(true);
    draft().undo();
    expect(ids()).toEqual(["T-GAP", "T-BOTTOM", "T-RIGHT", "T-LEFT"]);
    expect(draft().canUndo).toBe(false);
  });

  it("copies the picked tiles that may be copied, in one step, and picks the copies", () => {
    const { el, click, draft, ids, call } = picker("T-GAP");
    // A second light has nowhere to go; the spacer copies.
    click("T-BOTTOM", { metaKey: true });
    call("duplicateTile");
    expect(ids()).toHaveLength(5);
    const copy = ids()[4]!;
    expect(copy).not.toBe("T-GAP");
    expect(el.selectedTileId).toBe(copy);
    expect((el.multi as ReadonlySet<string>).size).toBe(0);
    draft().undo();
    expect(ids()).toHaveLength(4);
    expect(draft().canUndo).toBe(false);
  });

  it("moves every picked tile one step, all or nothing", () => {
    const { click, draft, call } = picker("T-BOTTOM");
    const rows = () => Object.fromEntries((draft().document.pages as { items: { id: string; gridRow: number }[] }[])[0]!.items.map((t) => [t.id, t.gridRow]));
    // The Gap sits right under Bottom: it goes first, so the two do not swap.
    click("T-GAP", { metaKey: true });
    call("nudge", "down");
    expect(rows()).toEqual({ "T-GAP": 7, "T-BOTTOM": 4, "T-RIGHT": 0, "T-LEFT": 0 });
    draft().undo();
    expect(draft().canUndo).toBe(false);
    // Left is at the top already, so Bottom does not move up either.
    click("T-LEFT");
    click("T-BOTTOM", { metaKey: true });
    const before = draft().document;
    call("nudge", "up");
    expect(draft().document).toBe(before);
    expect(draft().canUndo).toBe(false);
  });

  describe("dragged by one of them", () => {
    type Rect = { col: number; row: number; colSpan: number; rowSpan: number };
    type Move = {
      tileId: string; started: boolean; left: number; top: number; rect: Rect;
      cell?: { col: number; row: number }; outcome?: { kind: string };
      group?: { id: string; rect: Rect }[];
    };

    /** The picker, with no screen to measure and no pointer to capture, and a
     * plain press on a tile. */
    function dragger(selectedTileId?: string) {
      const made = picker(selectedTileId);
      const { el } = made;
      el.screenEl = () => null;
      el.capture = () => undefined;
      const press = (id: string, pointerType = "mouse") =>
        made.call("onTilePointerDown", {
          button: 0, isPrimary: true, metaKey: false, ctrlKey: false, shiftKey: false, pointerType, pointerId: 7, clientX: 5, clientY: 5,
          currentTarget: { getBoundingClientRect: () => ({ left: 0, top: 0 }) },
        }, id, "watch");
      const gesture = () => el.gesture as Move | undefined;
      /** The pointer has travelled: the grabbed tile is aimed at `cell`. */
      const aim = (cell: { col: number; row: number }) => {
        const g = gesture()!;
        g.started = true;
        g.cell = cell;
        g.outcome = made.call("groupDropOutcome", g, cell) as Move["outcome"];
        return g;
      };
      const rows = () => Object.fromEntries((made.draft().document.pages as { items: { id: string; gridRow: number; gridCol: number }[] }[])[0]!.items.map((t) => [t.id, `${t.gridCol},${t.gridRow}`]));
      return { ...made, press, gesture, aim, rows };
    }

    it("keeps the pick on a plain press of a picked tile and takes every picked tile along", () => {
      const { el, call, press, gesture, picked } = dragger();
      call("selectAll");
      press("T-BOTTOM");
      expect(picked()).toEqual(["T-LEFT", "T-RIGHT", "T-BOTTOM", "T-GAP"]);
      const g = gesture()!;
      expect(g.tileId).toBe("T-BOTTOM");
      expect(g.group).toEqual([
        { id: "T-LEFT", rect: { col: 0, row: 0, colSpan: 6, rowSpan: 3 } },
        { id: "T-RIGHT", rect: { col: 6, row: 0, colSpan: 6, rowSpan: 3 } },
        { id: "T-BOTTOM", rect: { col: 0, row: 3, colSpan: 4, rowSpan: 3 } },
        { id: "T-GAP", rect: { col: 0, row: 6, colSpan: 2, rowSpan: 2 } },
      ]);
      call("endGesture");
      // A press on a tile outside the pick lets the pick go and drags it alone.
      call("selectTile", undefined);
      call("selectTile", "T-LEFT");
      (el.clickTile as (i: string, e: object) => void).call(el, "T-RIGHT", { shiftKey: false, metaKey: true, ctrlKey: false });
      press("T-GAP");
      expect(picked()).toEqual([]);
      expect(el.selectedTileId).toBe("T-GAP");
      expect(gesture()!.group).toBeUndefined();
      call("endGesture");
    });

    it("lets a finger drag a picked tile, and not one outside the pick", () => {
      const { el, call, press, gesture } = dragger("T-LEFT");
      (el.clickTile as (i: string, e: object) => void).call(el, "T-RIGHT", { shiftKey: false, metaKey: true, ctrlKey: false });
      press("T-BOTTOM", "touch");
      expect(gesture()).toBeUndefined();
      press("T-LEFT", "touch");
      expect(gesture()!.group?.map((m) => m.id)).toEqual(["T-LEFT", "T-RIGHT"]);
      call("endGesture");
      // A picked tile no longer leaves a finger to scroll.
      expect(sheet()).not.toMatch(/\.pe-tile\.sel\.multi\s*\{[^}]*touch-action/);
    });

    it("moves every picked tile by the grabbed tile's delta, with a ghost for each, in one undo step", () => {
      const { el, body, call, press, aim, rows, picked, draft } = dragger();
      call("selectAll");
      press("T-LEFT");
      // No delta yet: the same place, no ghosts.
      expect(aim({ col: 0, row: 0 }).outcome!.kind).toBe("same");
      const g = aim({ col: 0, row: 2 });
      expect(g.outcome!.kind).toBe("move");
      g.left = 0;
      g.top = 40;
      const text = body();
      expect(text.match(/class="pe-ghost ok"/g)).toHaveLength(4);
      for (const id of ["T-LEFT", "T-RIGHT", "T-BOTTOM", "T-GAP"]) expect(text, id).toMatch(new RegExp(`class="pe-ghost ok" data-ghost-tile=${id} `));
      // Every picked tile follows the pointer by the same shift.
      const shifts = ["T-LEFT", "T-RIGHT", "T-BOTTOM", "T-GAP"].map((id) => {
        const button = stageTile(text, id);
        expect(button, id).toMatch(/class="pe-tile [^"]*\bmoving\b/);
        return /transform:translate\(([^)]*)\)/.exec(button)?.[1];
      });
      expect(shifts[0]).toBeDefined();
      expect(new Set(shifts).size).toBe(1);
      expect(draft().canUndo).toBe(false);
      call("onPointerUp", { pointerId: 7 });
      expect(rows()).toEqual({ "T-GAP": "0,8", "T-BOTTOM": "0,5", "T-RIGHT": "6,2", "T-LEFT": "0,2" });
      // The pick stays, the grabbed tile its primary; the click the drag ends
      // with is swallowed, so it does not collapse the pick.
      call("reconcileSelection");
      expect(picked()).toEqual(["T-LEFT", "T-RIGHT", "T-BOTTOM", "T-GAP"]);
      expect(el.selectedTileId).toBe("T-LEFT");
      expect(el.swallowTileClick).toBe(true);
      draft().undo();
      expect(rows()).toEqual({ "T-GAP": "0,6", "T-BOTTOM": "0,3", "T-RIGHT": "6,0", "T-LEFT": "0,0" });
      expect(draft().canUndo).toBe(false);
    });

    it("refuses a drop where a picked tile would land on one outside the pick, keeping the pick", () => {
      const { el, body, call, press, aim, picked, draft } = dragger("T-LEFT");
      (el.clickTile as (i: string, e: object) => void).call(el, "T-RIGHT", { shiftKey: false, metaKey: true, ctrlKey: false });
      press("T-RIGHT");
      // One row down puts Left on Bottom: nothing goes, and nothing swaps.
      const g = aim({ col: 6, row: 1 });
      expect(g.outcome!.kind).toBe("none");
      const text = body();
      expect(text.match(/class="pe-ghost no"/g)).toHaveLength(2);
      expect(text).not.toContain("pe-ghost swap");
      const before = draft().document;
      call("onPointerUp", { pointerId: 7 });
      expect(draft().document).toBe(before);
      expect(picked()).toEqual(["T-LEFT", "T-RIGHT"]);
      expect(el.selectedTileId).toBe("T-RIGHT");
    });
  });

  it("offers Select all tiles in the ··· menu while the page has two tiles or more", () => {
    const { el, whole } = picker();
    el.topMenuOpen = true;
    expect(whole()).toMatch(/<button class="row pe-select-all" role="menuitem" \?disabled=false[^>]*>Select all tiles<\/button>/);
    el.selectedPageId = "P-YARD";
    expect(whole()).toMatch(/<button class="row pe-select-all" role="menuitem" \?disabled=true/);
  });

  it("drops a picked tile that went away", () => {
    const { el, click, call, picked } = picker("T-LEFT");
    click("T-BOTTOM", { metaKey: true });
    click("T-GAP", { metaKey: true });
    call("deleteTile", "T-GAP");
    call("reconcileSelection");
    expect(picked()).toEqual(["T-LEFT", "T-BOTTOM"]);
    expect(el.selectedTileId).toBe("T-BOTTOM");
  });
});

describe("the stacked layout", () => {
  it("sticks no column, so the inspector never slides over the stage", () => {
    const css = sheet();
    const stacked = rule(css, ".layout.pe-layout.cols-1 > .column.canvas, .layout.pe-layout.cols-1 > .column.inspector");
    expect(stacked).toMatch(/position:\s*static/);
    expect(stacked).toMatch(/max-height:\s*none/);
    // Beside the watch nothing sticks either: each part scrolls in its own box.
    // (Its edge fades, ::before and ::after, still stick inside its box.) The
    // one sticky inspector is a phone's settings sheet, a tile picked, which
    // sits under the stage and leaves it room above (the next test).
    const sheetRule = /\.layout\.pe-layout\.cols-1\.pe-sheeted > \.column\.inspector\s*\{[^}]*\}/g;
    expect(css).toMatch(sheetRule);
    expect(css.replace(sheetRule, "")).not.toMatch(/\.column\.inspector\s*\{[^}]*position:\s*sticky/);
    expect(editor().body()).toContain(`<div class="layout pe-layout pe-wide"`);
    // Wide, the stage and the settings with a gutter to drag between them;
    // the settings at their default width until it is dragged.
    expect(rule(css, ".layout.pe-layout.pe-wide")).toMatch(/grid-template-columns:\s*minmax\(0, 1fr\) 8px var\(--pe-insp-col, clamp\(/);
  });
});

describe("the editor on a phone", () => {
  /** A one column editor, as Home Assistant's narrow flag makes it. */
  const phone = (tileId?: string) => {
    const e = editor(tileId);
    e.el.narrow = true;
    return e;
  };

  it("puts a picked tile's settings in a sheet over the stage, with the tile, the tiles either side and Close in its bar", () => {
    const tileId = "T-LEFT";
    const { body, el } = phone(tileId);
    const text = body();
    expect(text).toContain(`<div class="layout pe-layout cols-1 pe-sheeted"`);
    const bar = text.slice(text.indexOf(`<div class="pe-sheet-bar"`));
    expect(bar).toMatch(/class="pe-sheet-grab" aria-label="?Make the settings taller/);
    expect(bar).toContain(`aria-label="The tile before"`);
    expect(bar).toContain(`aria-label="The tile after"`);
    expect(bar).toContain(`aria-label="Close"`);
    // Taller once pulled up; no tile, no sheet: the page's settings stay
    // under the stage.
    el.sheetFull = true;
    expect(body()).toMatch(/aria-label="?Make the settings shorter/);
    el.selectedTileId = undefined;
    expect(body()).toContain(`<div class="layout pe-layout cols-1"`);
    expect(body()).not.toContain("pe-sheet-bar");
  });

  it("keeps the wide editor's settings beside the stage, with no sheet", () => {
    const tileId = "T-LEFT";
    const text = editor(tileId).body();
    expect(text).not.toContain("pe-sheeted");
    expect(text).not.toContain("pe-sheet-bar");
  });

  it("draws the editor bar as one row: no words on the way back, the devices as a count, Hints in the ··· menu", () => {
    const e = phone();
    const text = flat((e.el.renderTopBar as (d: unknown) => unknown).call(e.el, (e.el as { draft: unknown }).draft));
    expect(text).toContain(`<div class="wa-bar pe-bar pe-compact"`);
    expect(text).not.toContain("pe-bar-help");
    expect(text).not.toContain("pe-bar-add");
    e.el.topMenuOpen = true;
    expect(flat((e.el.renderTopBar as (d: unknown) => unknown).call(e.el, (e.el as { draft: unknown }).draft))).toContain("pe-menu-hints");
  });
});

describe("the ··· menu", () => {
  /** The open menu, as the bar draws it. */
  const menuOf = (text: string): string => text.slice(text.indexOf(`<div class="pop-menu side-pop pe-menu"`), text.indexOf("pe-bar-help"));

  it("starts with the preview device and the page's facts, as the canvas head read them", () => {
    const { el, whole } = editor();
    el.topMenuOpen = true;
    const text = whole();
    // No canvas head over the stage any more.
    expect(text).not.toContain(`<div class="cv-head">`);
    const menu = menuOf(text);
    expect(menu).toMatch(/<div class="pe-menu-facts"[^>]*>\s*<b class="pe-watch-crumb">Jesse's Watch<\/b>/);
    expect(menu).not.toContain("Chen's Watch");
    expect(menu).toContain(`4 tiles · 8 rows · ${REFERENCE_CASE.label}`);
    // Undo and Redo are the bar's own.
    const bar = text.slice(0, text.indexOf(`<div class="layout pe-layout`));
    expect(bar).toContain(`aria-label="Undo"`);
    expect(bar).toContain(`aria-label="Redo"`);
  });

  it("offers Duplicate and Delete for the selected tile only, and Duplicate only where the copy may go", () => {
    const menu = (id?: string) => {
      const { el, whole } = editor(id);
      el.topMenuOpen = true;
      return menuOf(whole());
    };
    const none = menu();
    expect(none).toContain(`?disabled=true title=Select a tile to duplicate it.`);
    expect(none).toMatch(/<button class="row pe-menu-del" role="menuitem" \?disabled=true/);
    // A spacer may repeat on a page: it copies.
    const gap = menu("T-GAP");
    expect(gap).toContain(`?disabled=false title=Duplicate tile`);
    expect(gap).toMatch(/<button class="row pe-menu-del" role="menuitem" \?disabled=false/);
    // A page holds one tile per light: a second one has nowhere to go.
    const light = menu("T-BOTTOM");
    expect(light).toContain(`?disabled=true title=This page already has a tile for that entity.`);
    expect(light).toContain(`title=Delete tile (Delete or Backspace)`);
  });

  it("copies a spacer onto the page and selects the copy", () => {
    const { el } = editor("T-GAP");
    // Not in a document: there is no focused field to let go of.
    el.leaveTile = () => undefined;
    (el.duplicateTile as () => void).call(el);
    const draft = (el as unknown as { draft: { document: WatchPagesDocument } }).draft;
    const items = (draft.document.pages as { id: string; items: { id: string; entityId: string; gridRow: number }[] }[])[0]!.items;
    expect(items).toHaveLength(5);
    const copy = items[4]!;
    expect(copy.id).not.toBe("T-GAP");
    expect(copy.entityId).toMatch(/^spacer\./);
    expect(copy.entityId).not.toBe(items[0]!.entityId);
    expect(el.selectedTileId).toBe(copy.id);
  });
});

/** The state chips in a strip's markup, in order: each one's word and
 * whether it is the kept one. */
function stateChips(strip: string): { word: string; on: boolean }[] {
  return [...strip.matchAll(/<button type="button" class="pe-state-chip (on)?"[^>]*>([^<]*)/g)].map((m) => ({ word: m[2]!, on: m[1] !== undefined }));
}

describe("the Live strip", () => {
  const stripOf = (text: string): string => {
    const at = text.indexOf(`<div class="pe-try"`);
    return at < 0 ? "" : text.slice(at, text.indexOf(`<span class="tb-zoom"`, at));
  };

  it("names the selected tile and lays out its entity's states first in the dock, and stands there only with one tile to try", () => {
    expect(editor().body()).not.toContain(`class="pe-try"`);
    const text = editor("T-RIGHT").body();
    // First in the dock's bar.
    expect(text.indexOf(`<div class="pe-try"`)).toBeGreaterThan(text.indexOf(`<div class="stage-tools pe-dock pe-fbar"`));
    const strip = stripOf(text);
    expect(strip).toContain(`<div class="vchip vpill`);
    expect(strip).toContain(`<b>Right</b>`);
    // A light's states, every one a chip in a row, none kept.
    expect(stateChips(strip)).toEqual(["on", "off", "unavailable", "unknown"].map((word) => ({ word, on: false })));
    expect(strip).not.toContain("<select");
    // Home Assistant's state now is marked.
    expect(strip).toMatch(/title=Home Assistant's state now[^>]*>on<i class="pe-state-live"/);
    expect(strip).toContain(`<span class="live-reset-slot"`);
    // No Live, All on or Testing word, and no button to switch them.
    for (const gone of ["vb-live", "vb-head", "All on", "Show live", "Show all on", "Back to live", "Testing"]) expect(strip, gone).not.toContain(gone);
    // A spacer has no entity to try a state on.
    expect(editor("T-GAP").body()).not.toContain(`class="pe-try"`);
    // On a stage too narrow for the whole bar it floats just over it, in
    // room the bar keeps with no tile picked too, so picking one never
    // moves or refits the device.
    const css = sheet();
    const narrow = css.slice(css.indexOf("@container pe-dock (max-width: 960px)"));
    expect(narrow).toMatch(/\.pe-dock-area > \.stage-tools\.pe-dock\.pe-fbar \{[^}]*margin-top: 46px/);
    expect(narrow).toMatch(/\.pe-fbar > \.pe-try \{[^}]*position: absolute;/);
  });

  it("previews a hovered state, keeps a clicked one, never in Home Assistant's states, and leaves Live preview alone", () => {
    const { el, body } = editor("T-RIGHT");
    el.liveStates = false;
    const setTestValue = (id: string, value: string | undefined) => (el.setTestValue as (i: string, v: string | undefined) => void).call(el, id, value);
    const previewStates = () => (el.previewStates as () => Record<string, { state: string }>).call(el);
    const testedIds = () => (el.testedIds as () => ReadonlySet<string> | undefined).call(el);
    const strip = (): string => stripOf(body());
    expect(strip()).toContain(`class="vchip vpill ctl pe-states "`);
    expect(testedIds()).toBeUndefined();

    setTestValue("light.right", "off");
    const after = strip();
    expect(stateChips(after).filter((c) => c.on).map((c) => c.word)).toEqual(["off"]);
    expect(after).toContain(`class="vchip vpill ctl pe-states testing"`);
    expect(after).toContain(`<button type="button" class="live-reset" title="Back to Home Assistant's state"`);
    expect(el.liveStates).toBe(false);
    expect(previewStates()["light.right"]!.state).toBe("off");
    expect([...testedIds()!]).toEqual(["light.right"]);
    expect((el.hass as HassLike).states["light.right"]!.state).toBe("on");

    // The chip under the pointer draws over the kept one, and goes with it.
    el.hoverState = { entityId: "light.right", state: "unavailable" };
    expect(previewStates()["light.right"]!.state).toBe("unavailable");
    expect((el.testStates as Map<string, string>).get("light.right")).toBe("off");
    el.hoverState = undefined;
    expect(previewStates()["light.right"]!.state).toBe("off");

    setTestValue("light.right", undefined);
    expect((el.testStates as Map<string, string>).size).toBe(0);
    expect(previewStates()).toBe((el.hass as HassLike).states);
    expect(strip()).not.toContain(`class="live-reset"`);
    expect(el.liveStates).toBe(false);
  });

  it("keeps Home Assistant's own state as a test only while Live preview is off, where it would draw lit", () => {
    const { el } = editor("T-RIGHT");
    const setTestValue = (id: string, value: string | undefined) => (el.setTestValue as (i: string, v: string | undefined) => void).call(el, id, value);
    el.liveStates = true;
    setTestValue("light.right", "on");
    expect((el.testStates as Map<string, string>).size).toBe(0);
    el.liveStates = false;
    setTestValue("light.right", "on");
    expect((el.testStates as Map<string, string>).get("light.right")).toBe("on");
  });
});

describe("the Live preview switch", () => {
  // The dock is one floating bar now (pe-fbar): its states, zoom and switches.
  const tools = (text: string): string => text.slice(text.indexOf(`<div class="stage-tools pe-dock pe-fbar"`));

  it("is a switch in the stage's dock with an instant hint, off by default, saying what off draws", () => {
    const { el, body } = editor();
    el.liveStates = false;
    const off = tools(body());
    expect(off).toContain(`<label class="pe-switch pe-live pe-tip"`);
    expect(off).toMatch(/data-tip=Live preview: off\.[^>]*everything active/);
    expect(off).toContain(`<input type="checkbox" role="switch"`);
    expect(off).toContain("Live preview</span>");
    expect(off).not.toContain("pe-live-dot");
    expect(off).not.toContain(`class="tb pe-live`);
    el.liveStates = true;
    expect(tools(body())).toMatch(/data-tip=Live preview: on\. The tiles are drawn with Home Assistant's real states/);
  });

  it("lets its hint hang out of the dock", () => {
    const css = sheet();
    expect(rule(css, ".pe-dock-area > .stage-tools.pe-dock")).toContain("overflow: visible");
    expect(css).toMatch(/button\.pe-state-chip\.on\s*\{[^}]*var\(--wa-testing\) 18%/);
  });

  it("keeps the states strip to one line, so a tile of many states never covers Preview on above it", () => {
    const css = sheet();
    // The chips scroll sideways in a pill as tall as its row, rather than
    // wrap to a second line that rises out of the row.
    expect(css).toMatch(/\.pe-state-chips\s*\{[^}]*flex-wrap: nowrap;[^}]*overflow-x: auto/);
    expect(css).not.toMatch(/(?<!\.ts-bench-ed )\.pe-state-chips\s*\{[^}]*flex-wrap: wrap/);
    // Under the tile at the top of its settings there is no row to rise
    // out of, so there the chips wrap.
    expect(css).toMatch(/\.ts-bench > \.ts-bench-ed \.pe-state-chips\s*\{[^}]*flex-wrap: wrap/);
    expect(rule(css, ".vchip.vpill.pe-states")).toContain("height: 32px");
    expect(css).toMatch(/\n\s*button\.pe-state-chip\s*\{[^}]*flex: none/);
    // A mouse wheel scrolls the chips across while they overflow.
    const text = editor("T-RIGHT").body();
    expect(text).toMatch(/<div class="pe-state-chips" role="group" aria-label=[^>]*@wheel=/);
  });
});

describe("the zoom", () => {
  it("steps through 75% to 300% on the page editor, 100% to 200% elsewhere, and fits at 150% or 125% narrow before the stage is measured", () => {
    expect(stageFitZoom(false)).toBe(1.5);
    expect(stageFitZoom(true)).toBe(1.25);
    // The status page and menu editors' steps are as they were.
    expect(stageZoomIn(1.5)).toBe(2);
    expect(stageZoomIn(2)).toBe(2);
    expect(stageZoomOut(1.5)).toBe(1.25);
    expect(stageZoomOut(1)).toBe(1);
    expect(stageZoomIn(1.3)).toBe(1.5);
    // The page editor's go further both ways, and a fitted scale between
    // two steps goes to the next one.
    expect(PAGE_ZOOM_STEPS).toEqual([0.75, 1, 1.25, 1.5, 2, 2.5, 3]);
    expect(stageZoomIn(2, PAGE_ZOOM_STEPS)).toBe(2.5);
    expect(stageZoomIn(3, PAGE_ZOOM_STEPS)).toBe(3);
    expect(stageZoomIn(2.37, PAGE_ZOOM_STEPS)).toBe(2.5);
    expect(stageZoomOut(2.37, PAGE_ZOOM_STEPS)).toBe(2);
    expect(stageZoomOut(0.75, PAGE_ZOOM_STEPS)).toBe(0.75);
    expect([1, 1.25, 1.5, 2, 3].map(stageZoomLabel)).toEqual(["100%", "125%", "150%", "200%", "300%"]);
  });

  it("opens on Fit, whatever an old visit kept, and keeps a step only while it is open", () => {
    // The old key is never read: a fresh editor fits.
    expect(STAGE_ZOOM_KEY).toBe("wrist-assistant-panel.pages.zoom.v1");
    const { el } = editor();
    expect(el.zoom).toBeUndefined();
    (el.setZoom as (scale: number | undefined) => void).call(el, 2);
    expect(el.zoom).toBe(2);
    expect(editor().el.zoom).toBeUndefined();
  });

  it("changes the stage's scale from the dock's buttons, and Fit goes back", () => {
    const { el, body } = editor();
    const width = (scale: number) => `width:${REFERENCE_CASE.screen.width * scale}px;`;
    let text = body();
    expect(text).toContain(">150%</span>");
    expect(text).toMatch(/<button class="tb pe-fit lit" aria-pressed=true/);
    expect(text).toContain(width(1.5));
    const setZoom = el.setZoom as (scale: number | undefined) => void;
    setZoom.call(el, stageZoomIn(1.5, PAGE_ZOOM_STEPS));
    expect(el.zoom).toBe(2);
    text = body();
    expect(text).toContain(">200%</span>");
    expect(text).toContain(width(2));
    expect(text).toMatch(/<button class="tb pe-fit " aria-pressed=false/);
    expect(text).toContain(`<button class="tb icon pe-zoom-in" ?disabled=false`);
    setZoom.call(el, 3);
    expect(body()).toContain(`<button class="tb icon pe-zoom-in" ?disabled=true`);
    setZoom.call(el, undefined);
    expect(el.zoom).toBeUndefined();
    expect(body()).toContain(">150%</span>");
  });
});

describe("the pickers' HTTP actions", () => {
  const CATALOG = readWatchCatalog({ httpActions: [
    { id: "4F7A2C1E-9B3D-4E5F-8A6B-1C2D3E4F5A6B", name: "Open Gate" },
    { id: "6A0B3C2D-1E4F-4A5B-9C8D-7E6F5A4B3C2D", name: "Outdoor Temp", hasReply: true },
  ] }, { revision: 2 });
  const PORCH = "A1B2C3D4-0000-4000-8000-0000000000A1";

  it("lead with the home's library once it is read, and fall back to the catalog alone", async () => {
    const { el } = editor();
    el.catalog = CATALOG;
    const picker = () => el.pickerCatalog as WatchCatalog | undefined;
    expect(picker()).toBe(CATALOG);
    let answer: () => Promise<unknown> = async () => ({
      revision: 3,
      document: { actions: [{ id: PORCH, name: "Porch Temp", url: "x" }, { id: "4f7a2c1e-9b3d-4e5f-8a6b-1c2d3e4f5a6b", name: "Gate", url: "" }] },
    });
    el.hass = { user: { is_admin: true }, states: {}, connection: { sendMessagePromise: (m: { type: string }) => (m.type === "wrist_assistant/http_actions/get" ? answer() : Promise.reject(new Error("no"))) } } as unknown as HassLike;
    await (el.loadHttpLibrary as () => Promise<void>).call(el);
    expect(picker()!.httpActions.map((a) => [a.name, a.source, a.needsSetup])).toEqual([
      ["Porch Temp", "home", false], ["Gate", "home", true], ["Outdoor Temp", "iphone", false],
    ]);
    // The same object while nothing changed.
    expect(picker()).toBe(picker());
    // An integration older than the library: the catalog alone again.
    answer = () => Promise.reject(Object.assign(new Error("Unknown command."), { code: "unknown_command" }));
    await (el.loadHttpLibrary as () => Promise<void>).call(el);
    expect(picker()).toBe(CATALOG);
  });
});


describe("dragging a tile's own parts (Arrangement, Free)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /** Big, a lamp laid out centred (6 by 4), so Free can place its parts;
   * Strip, a lamp 3 rows high, laid out in a row, so it cannot. */
  const ROOM = {
    schemaVersion: 1,
    pages: [{
      id: "P-ROOM", name: "Room", items: [
        { id: "T-BIG", entityId: "light.big", customLabel: "Big", gridRow: 0, gridCol: 0, colSpan: 6, rowSpan: 4 },
        { id: "T-STRIP", entityId: "light.strip", customLabel: "Strip", gridRow: 4, gridCol: 0, colSpan: 6, rowSpan: 3 },
      ],
    }],
  } as unknown as WatchPagesDocument;
  const STATES = {
    "light.big": { entity_id: "light.big", state: "on", attributes: { brightness: 200 } },
    "light.strip": { entity_id: "light.strip", state: "on", attributes: { brightness: 200 } },
  };
  type Arr = { v: 1; parts: Record<string, Record<string, unknown>> } | undefined;
  type PartMove = { kind: string; part?: string; started: boolean; width?: number; height?: number; arrange?: Arr };

  /** A layout of its own, which none of the looks is. */
  const OWN = { name: { spot: "bl" } };
  const room = (selected: string) => ({
    ...ROOM,
    pages: [{ ...(ROOM.pages as WatchPage[])[0]!, items: (ROOM.pages as { items: WatchPageTile[] }[])[0]!.items.map((t) => t.id === selected ? { ...t, arrange: { v: 1, parts: OWN } } : t) }],
  } as unknown as WatchPagesDocument);

  /** The editor on Room with `selected` picked, with a layout of its own when
   * `own`, drawn once, with no pointer to capture. */
  function stage(selected: string, own = false) {
    const made = editor(selected, own ? room(selected) : ROOM, STATES);
    const { el } = made;
    const { Element } = stubBrowser(el);
    el.capture = () => undefined;
    const ui = el.uiState as Map<string, unknown>;
    made.body();
    const screen = nodeOf(Element, "pe-screen");
    const tileOf = (id: string) => ((made.draft().document.pages as { items: (WatchPageTile & { id: string })[] }[])[0]!.items.find((t) => t.id === id))!;
    /** The Inside the tile section's live tile: the inspector is stubbed here,
     * so it is drawn on its own. */
    const well = (id = selected) => flat((el.renderArrangePicture as (p: WatchPage, t: WatchPageTile) => unknown).call(el, (el.currentPage as () => WatchPage).call(el), tileOf(id)));
    const press = (part: string, tileId = selected) => {
      well(tileId);
      let stopped = false;
      made.call("onPartPointerDown", {
        button: 0, isPrimary: true, metaKey: false, ctrlKey: false, shiftKey: false, pointerType: "mouse", pointerId: 7, clientX: 100, clientY: 100,
        currentTarget: null, stopPropagation: () => { stopped = true; },
      }, tileId, part, el.layoutArrange);
      return stopped;
    };
    const pressTile = (tileId = selected) => made.call("onTilePointerDown", {
      button: 0, isPrimary: true, metaKey: false, ctrlKey: false, shiftKey: false, pointerType: "mouse", pointerId: 7, clientX: 100, clientY: 100,
      currentTarget: { getBoundingClientRect: () => ({ left: 0, top: 0 }) },
    }, tileId, "watch");
    const move = (dx: number, dy: number) => made.call("onPointerMove", { pointerId: 7, clientX: 100 + dx, clientY: 100 + dy, preventDefault: () => undefined });
    const up = () => made.call("onPointerUp", { pointerId: 7 });
    const key = (name: string, mods: Record<string, boolean> = {}) => {
      const k = keyEvent(el, name, screen, mods);
      made.call("onKeyDown", k.event);
      return k.prevented();
    };
    return { ...made, ui, tileOf, well, press, pressTile, move, up, key, gesture: () => el.gesture as PartMove | undefined };
  }

  it("draws the parts and their grid on the section's live tile, the picked one outlined, whatever the tile's layout", () => {
    for (const own of [false, true]) {
      const { well } = stage("T-BIG", own);
      const big = well();
      expect(big).toContain(`class="pe-head-tile arr"`);
      expect(big).toContain(`class="pe-arr-grid"`);
      expect(big).toMatch(/<span class="pe-part on [^"]*" data-part=icon /);
      expect(big).toMatch(/<span class="pe-part  [^"]*" data-part=name /);
      expect(big).toMatch(/<span class="pe-part  [^"]*" data-part=state /);
      expect(big).toContain("Drag to move the icon.");
    }
    expect(sheet()).toMatch(/\.pe-part\.on\s*\{[^}]*outline: 1px solid var\(--pe-mark\)/);
  });

  it("never draws parts on the stage's tile, with a layout of its own or not", () => {
    expect(stageTile(stage("T-BIG").body(), "T-BIG")).not.toContain("pe-part");
    expect(stageTile(stage("T-BIG", true).body(), "T-BIG")).not.toContain("pe-part");
  });

  it("draws no parts on the live tile with several tiles picked", () => {
    const several = stage("T-BIG", true);
    (several.el.clickTile as (i: string, e: object) => void).call(several.el, "T-STRIP", { shiftKey: false, metaKey: true, ctrlKey: false });
    several.body();
    expect(several.well()).not.toContain("pe-part");
  });

  it("drags the picked part, snapped, live on both tiles, and writes it once, as one undo step", () => {
    const { el, body, well, press, move, up, gesture, tileOf, draft } = stage("T-BIG");
    expect(press("icon")).toBe(true);
    const g = gesture()!;
    expect(g.kind).toBe("part");
    expect(g.part).toBe("icon");
    const before = draft().document;
    move(13, -7);
    const first = gesture()!.arrange as Arr;
    expect(first!.parts.icon!.spot).toMatch(/^[tmb][lcr]$/);
    // Drawn where the pointer puts it, nothing written yet.
    expect(draft().document).toBe(before);
    expect(well()).toMatch(/class="pe-part on dragging" data-part=icon /);
    expect(stageTile(body(), "T-BIG")).not.toContain("pe-part");
    // Far past the tile: held inside the content box, on that side.
    move(5000, -5000);
    expect((gesture()!.arrange as Arr)!.parts.icon!.spot).toMatch(/r$/);
    move(13, -7);
    up();
    expect(el.gesture).toBeUndefined();
    expect(tileOf("T-BIG").arrange).toEqual(first);
    // The tile did not move.
    expect(tileOf("T-BIG")).toMatchObject({ gridRow: 0, gridCol: 0 });
    draft().undo();
    expect(Object.hasOwn(tileOf("T-BIG"), "arrange")).toBe(false);
    expect(draft().canUndo).toBe(false);
  });

  it("draws a look's card as the tile the look makes, small, with no parts to drag", () => {
    const { el, body, tileOf } = stage("T-BIG");
    body();
    const page = (el.currentPage as () => WatchPage).call(el);
    const draw = el.renderArrangeLookPicture as (p: WatchPage, t: WatchPageTile, key: string, make: (t: WatchPageTile) => WatchPageTile) => unknown;
    const seen: unknown[] = [];
    const card = flat(draw.call(el, page, tileOf("T-BIG"), "icon", (t) => {
      seen.push(t.id);
      return { ...t, arrange: { v: 1, parts: { name: { hidden: true } } } };
    }));
    expect(seen).toEqual(["T-BIG"]);
    expect(card).toContain(`class="pe-head-tile"`);
    expect(card).not.toContain("pe-part");
    // While a drag runs the card it drew stands.
    el.gesture = { started: true, kind: "part" };
    const again = draw.call(el, page, tileOf("T-BIG"), "icon", () => { throw new Error("drawn again"); });
    expect(flat(again)).toBe(card);
    el.gesture = undefined;
  });

  it("drags at the live tile's scale", () => {
    const { el, press, move, up, tileOf } = stage("T-BIG");
    press("icon");
    const head = el.layoutArrange as { scale: number };
    expect(head.scale).toBeGreaterThan(1);
    expect((el.gesture as { scale: number }).scale).toBeCloseTo(head.scale, 5);
    move(20, 0);
    up();
    expect((tileOf("T-BIG").arrange as Arr)!.parts.icon!.spot).toMatch(/^[tmb][lcr]$/);
  });

  it("keeps a part's spot when it is dragged on its own side, and a press with no travel writes nothing", () => {
    const { ui, press, move, up, tileOf, draft } = stage("T-BIG", true);
    setArrangePickedPart(ui, "T-BIG", "name");
    press("name");
    const before = draft().document;
    up();
    expect(draft().document).toBe(before);
    press("name");
    move(0, -12);
    up();
    const arrange = tileOf("T-BIG").arrange as Arr;
    expect(arrange!.parts.name!.spot).toBe("bl");
    expect(arrange!.parts.name!.dy).toBeLessThan(0);
  });

  it("picks a part with one press, which drags it too, in the card's view state as well", () => {
    const { ui, press, up, gesture, well } = stage("T-BIG");
    expect(press("state")).toBe(true);
    expect((gesture() as { part?: string }).part).toBe("state");
    expect(arrangePickedPart(ui, "T-BIG")).toBe("state");
    up();
    expect(arrangePickedPart(ui, "T-BIG")).toBe("state");
    expect(well()).toMatch(/<span class="pe-part on [^"]*" data-part=state /);
  });

  it("leaves the stage's tile to the tile: a drag and the arrows move it, and Escape lets it go", () => {
    const { el, ui, key, tileOf, pressTile, gesture, call } = stage("T-BIG", true);
    expect(arrangePickedPart(ui, "T-BIG")).toBe("icon");
    pressTile();
    expect(gesture()!.kind).toBe("move");
    call("endGesture");
    expect(key("ArrowRight")).toBe(true);
    expect(tileOf("T-BIG").gridCol).toBe(1);
    expect(tileOf("T-BIG").arrange).toEqual({ v: 1, parts: OWN });
    key("Escape");
    expect(el.selectedTileId).toBeUndefined();
  });

  it("offers the words a light can say under the live tile, a click keeping one on every picture", () => {
    const { el, well, tileOf } = stage("T-BIG");
    const row = () => flat((el.renderArrangeStates as (t: WatchPageTile) => unknown).call(el, tileOf("T-BIG")));
    expect(row()).toContain(`class="pe-state-chips"`);
    for (const word of ["on", "off", "unavailable", "unknown"]) expect(row()).toContain(`>${word}`);
    expect(el.testStates).toEqual(new Map());
    (el.setTestValue as (id: string, v: string) => void).call(el, "light.big", "unavailable");
    expect(row()).toMatch(/class="pe-state-chip on"[^>]*>unavailable/);
    const before = well();
    (el.setTestValue as (id: string, v: string | undefined) => void).call(el, "light.big", undefined);
    expect(well()).not.toBe(before);
  });

  it("offers no words for a tile with no entity or for several tiles picked", () => {
    const { el, tileOf } = stage("T-BIG");
    const row = (t: WatchPageTile) => (el.renderArrangeStates as (t: WatchPageTile) => unknown).call(el, t);
    expect(flat(row({ id: "S", entityId: "spacer.x", colSpan: 2, rowSpan: 2 } as WatchPageTile))).not.toContain("pe-state-chips");
    (el.clickTile as (i: string, e: object) => void).call(el, "T-STRIP", { shiftKey: false, metaKey: true, ctrlKey: false });
    expect(flat(row(tileOf("T-BIG")))).not.toContain("pe-state-chips");
  });

  it("presses on a part of another tile than the selected one do nothing", () => {
    const { press, gesture } = stage("T-BIG");
    expect(press("icon", "T-STRIP")).toBe(false);
    expect(gesture()).toBeUndefined();
  });
});

describe("the two pictures", () => {
  type Draft = { document: WatchPagesDocument; canUndo: boolean; undo(): boolean };
  type Rect = { col: number; row: number; colSpan: number; rowSpan: number };
  type Screens = Record<"watch" | "iphone", Record<string, Rect>>;

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /** The editor with both pictures drawn, a fresh browser storage for the
   * toast, and no screen to measure or pointer to capture. */
  function both(selectedTileId?: string) {
    const made = editor(selectedTileId);
    const { el } = made;
    stubBrowser(el);
    // Layout now lives in the inspector. Restore the real renderer after stubbing browser focus.
    delete el.renderInspector;
    const kept = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
    el.phones = true;
    el.sideBySide = true;
    el.screenEl = () => null;
    el.capture = () => undefined;
    const draft = () => (el as unknown as { draft: Draft }).draft;
    const page = () => (draft().document.pages as WatchPage[])[0]!;
    const screens = () => page().screens as unknown as Screens | undefined;
    const press = (id: string, on: "watch" | "iphone") => made.call("onTilePointerDown", {
      button: 0, isPrimary: true, metaKey: false, ctrlKey: false, shiftKey: false, pointerType: "mouse", pointerId: 9, clientX: 5, clientY: 5,
      currentTarget: { getBoundingClientRect: () => ({ left: 0, top: 0 }) },
    }, id, on);
    /** Drop the pressed tile at `cell`, as a drag that travelled there. */
    const drop = (cell: { col: number; row: number }) => {
      const g = el.gesture as { started: boolean; cell?: object; outcome?: object };
      g.started = true;
      g.cell = cell;
      g.outcome = { kind: "move", cell };
      made.call("onPointerUp", { pointerId: 9 });
    };
    const clickOn = (cls: string) => {
      const drawn = (el.renderBody as (w: unknown) => unknown).call(el, made.owners);
      listener(findTemplate(drawn, (t) => t.strings.some((s) => s.includes(cls)))!, "click")({} as Event);
    };
    return { ...made, kept, draft, page, screens, press, drop, clickOn };
  }

  it("draws an edit screen for each kind, the watch first, with a title, and no status line while they match, and no editing or preview labels", () => {
    const { body } = both();
    const text = body();
    expect(text.indexOf(`data-screen=watch`)).toBeGreaterThan(-1);
    expect(text.indexOf(`data-screen=watch`)).toBeLessThan(text.indexOf(`data-screen=iphone`));
    expect(text).not.toContain("lib-duo-other");
    expect(text).not.toContain("lib-duo-tag");
    expect(text.match(/class="device-caption"/g)).toHaveLength(2);
    // Two pictures in the same order show that themselves.
    expect(text).not.toContain("pe-screen-status");
    // Each device stands in its own box, with one Screen 1 mark.
    expect(text).toContain(`class="pe-device watch"`);
    expect(text).toContain(`class="pe-device iphone"`);
    expect(text.match(/<b>Screen 1<\/b>/g)?.length).toBe(2);
    expect(text).not.toContain("Screen 2");
  });

  it("shares the Full page toggle and opens the device settings from a caption", () => {
    const { el, body, call, kept } = both();
    el.wholePage = false;
    const text = body();
    expect(text).toContain(`<div class="lib-duo pe-framed">`);
    // The device is inside its frame, which the drag's scroll and the fade read.
    expect(text).toMatch(/<div class="pe-frame" data-frame=watch[^>]*>\s*<div class="pe-device watch"/);
    expect(text).toMatch(/<div class="pe-frame" data-frame=iphone[^>]*>\s*<div class="pe-device iphone"/);
    expect(text).toContain(`class="pe-whole-btn" aria-pressed=false`);
    expect(text).toContain(">Full page<");
    // Each device's options are under More in the page bar, shut until a
    // caption opens it.
    expect(text).not.toContain(`id="pb-tray"`);
    expect(text).not.toContain("data-layout-screen");
    call("openLayout", "iphone");
    expect(el.pageTray).toBe("more");
    expect(body()).toMatch(/id="pb-tray" data-tray=more[\s\S]*?pb-lay[\s\S]*?data-layout-screen=watch/);
    const layout = body();
    const watch = layout.slice(layout.indexOf("data-layout-screen=watch"), layout.indexOf("data-layout-screen=iphone"));
    const iphone = layout.slice(layout.indexOf("data-layout-screen=iphone"));
    expect(watch).toContain("Fit to screen");
    expect(watch).not.toContain("Tile gap");
    expect(iphone.indexOf("Fit to screen")).toBeGreaterThan(-1);
    expect(iphone.indexOf("Tile gap")).toBeGreaterThan(iphone.indexOf("Fit to screen"));
    call("setWholePage", true);
    const whole = body();
    expect(whole).toContain(`<div class="lib-duo pe-whole">`);
    expect(whole.match(/class="pe-whole-btn" aria-pressed=true/g)).toHaveLength(1);
    expect(kept.get(STAGE_WHOLE_KEY)).toBe("1");
    call("setWholePage", false);
    expect(kept.get(STAGE_WHOLE_KEY)).toBe("0");
    // A stacked editor scrolls as one page: its pictures are whole, with no button.
    el.hostWidth = 760;
    const stacked = body();
    expect(stacked).toContain(`<div class="lib-duo ">`);
    expect(stacked).not.toContain("pe-whole-btn");
    el.hostWidth = 0;
  });

  it("lets a frame scroll its page, fades its foot while more is below and keeps the toolbar keyboard accessible", () => {
    const css = sheet();
    const frame = rule(css, ".pe-layout.pe-wide .lib-duo.pe-framed .pe-frame");
    expect(frame).toContain("overflow: hidden auto");
    expect(frame).toContain("flex: 0 1 auto");
    expect(rule(css, ".pe-layout.pe-wide .lib-duo.pe-framed > .lib-duo-side")).toContain("max-height: 100%");
    expect(rule(css, ".pe-frame[data-more]")).toContain("mask-image: linear-gradient(to bottom");
    expect(rule(css, ".pe-whole-btn:focus-visible")).toContain("var(--wa-ring)");
    // The options' line: one centred line that wraps where it must.
    const options = rule(css, ".pe-dopts");
    expect(options).toContain("flex-wrap: wrap");
    expect(options).toContain("gap: 8px 16px");
    expect(options).toContain("font-size: 13.5px");
  });

  it("moves a tile on the iPhone picture only, with the toast the first time ever, and takes the watch's order back in one undo step", () => {
    const { el, body, draft, page, screens, press, drop, kept, clickOn } = both();
    press("T-BOTTOM", "iphone");
    expect((el.gesture as { screen: string }).screen).toBe("iphone");
    // Past Gap, so the iPhone reads Bottom last.
    drop({ col: 2, row: 6 });
    expect(screens()!.iphone["T-BOTTOM"]).toEqual({ col: 2, row: 6, colSpan: 4, rowSpan: 3 });
    expect(screens()!.watch["T-BOTTOM"]).toEqual({ col: 0, row: 3, colSpan: 4, rowSpan: 3 });
    const bottom = (page().items as WatchPageTile[]).find((t) => t.id === "T-BOTTOM")!;
    expect([bottom.gridCol, bottom.gridRow]).toEqual([0, 3]);
    expect(el.screenToast).toBe("Moved on the iPhone only. The watch stays as it is.");
    // That the toast was shown, and that the stage's note on how to pick a
    // tile is done with (the press picked one).
    expect(kept.size).toBe(2);
    (el.openLayout as (screen: string) => void).call(el, "iphone");
    const text = body();
    expect(text).toContain("pe-screen-toast");
    expect(text).toMatch(/Arranged differently · <button type="button" class="link pe-screen-use"[^>]*>Use the watch's order<\/button>/);
    // One button: under the picture dragged on last, the iPhone's; the
    // watch's line says Arranged differently alone.
    expect(text).toContain(`<span class="pe-screen-status">Arranged differently</span>`);
    expect(text.match(/class="link pe-screen-use"/g)?.length).toBe(1);
    expect(text).not.toContain("Use the iPhone's order");
    // Use the watch's order: the iPhone reads as the watch does again.
    const moved = draft().document;
    clickOn("pe-screen-use");
    expect(draft().document).not.toBe(moved);
    expect(body()).not.toContain("pe-screen-status");
    draft().undo();
    expect(draft().document).toBe(moved);
    // Before any picture is pressed the button sits under the watch's.
    el.editScreen = undefined;
    const fresh = body();
    expect(fresh.match(/class="link pe-screen-use"/g)?.length).toBe(1);
    expect(fresh).toMatch(/Arranged differently · <button type="button" class="link pe-screen-use"[^>]*>Use the iPhone's order<\/button>/);
    expect(fresh).not.toContain("Use the watch's order");
    // Once per user: the next move says nothing.
    el.screenToast = undefined;
    press("T-BOTTOM", "watch");
    drop({ col: 2, row: 6 });
    expect(el.screenToast).toBeUndefined();
    // Both screens read alike again, so the page keeps no screens.
    expect(screens()).toBeUndefined();
    const moved2 = (page().items as WatchPageTile[]).find((t) => t.id === "T-BOTTOM")!;
    expect([moved2.gridCol, moved2.gridRow]).toEqual([2, 6]);
  });

  it("takes the selected tile's picture from the picture being edited, with the shape a resize asks for", () => {
    const { el, page } = both("T-BOTTOM");
    const tile = (page().items as WatchPageTile[]).find((t) => t.id === "T-BOTTOM")!;
    const withScreens = (iphone: Record<string, Rect>) => ({
      ...page(),
      screens: { watch: { "T-BOTTOM": { col: 0, row: 0, colSpan: 6, rowSpan: 4 } }, iphone },
    }) as unknown as WatchPage;
    const wide = withScreens({ "T-BOTTOM": { col: 0, row: 0, colSpan: 12, rowSpan: 2 } });
    /** The drawn tile's width over its height. */
    const shape = (on: WatchPage): number => {
      const { placed } = (el.selectedTilePicture as (p: WatchPage, t: WatchPageTile) => { placed: { width: number; height: number } }).call(el, on, tile);
      return placed.width / placed.height;
    };
    el.editScreen = "watch";
    const onWatch = shape(wide);
    el.editScreen = "iphone";
    expect(shape(wide)).toBeGreaterThan(onWatch * 2);
    // A resize on the iPhone's picture shows while the handle moves.
    const tall = withScreens({ "T-BOTTOM": { col: 0, row: 0, colSpan: 6, rowSpan: 6 } });
    el.gesture = { kind: "resize", started: true, screen: "iphone", tileId: "T-BOTTOM", preview: { page: wide } };
    expect(shape(tall)).toBeCloseTo(shape(wide));
    el.gesture = undefined;
    expect(shape(tall)).toBeLessThan(shape(wide));
    // A tile off on the edited picture still draws, from the other one.
    el.editScreen = "iphone";
    expect(shape(withScreens({}))).toBeCloseTo(onWatch, 0);
  });

  it("lists a tile switched off on the watch as a chip there, which puts it back on", () => {
    const { body, screens, call, clickOn } = both("T-RIGHT");
    call("setTileScreen", "T-RIGHT", "watch", false);
    expect(Object.keys(screens()!.watch)).not.toContain("T-RIGHT");
    expect(Object.keys(screens()!.iphone)).toContain("T-RIGHT");
    call("openLayout", "watch");
    const text = body();
    expect(text).toContain(`<span class="pe-screen-off-l">Not on the watch:</span>`);
    expect(text).toMatch(/<button type="button" class="pe-off-chip"[^>]*data-off-tile=T-RIGHT/);
    clickOn(`class="pe-off-chip"`);
    expect(screens()?.watch["T-RIGHT"] ?? "no screens left").toBeDefined();
    expect(body()).not.toContain("pe-off-chip");
  });

  it("asks before switching a tile off its last screen, and deletes it from every device on yes", () => {
    const { el, page, call } = both("T-RIGHT");
    call("setTileScreen", "T-RIGHT", "watch", false);
    expect(el.screenOffAsk).toBeUndefined();
    call("setTileScreen", "T-RIGHT", "iphone", false);
    expect(el.screenOffAsk).toEqual({ tileId: "T-RIGHT", screen: "iphone" });
    expect((page().items as WatchPageTile[]).some((t) => t.id === "T-RIGHT")).toBe(true);
    call("deleteTile", "T-RIGHT");
    expect((page().items as WatchPageTile[]).some((t) => t.id === "T-RIGHT")).toBe(false);
  });

  /** The tile `id` as the page holds it now. */
  const tileIn = (page: WatchPage, id: string) => (page.items as WatchPageTile[]).find((t) => t.id === id);
  /** The chip named `name` in a drawn Tile on line. */
  const chipIn = (line: unknown, name: string) =>
    findTemplate(line, (t) => t.strings.some((s) => s.includes(`class="lt-chip`)) && flat(t).includes(`<span class="lt-name">${name}</span>`))!;
  /** Every `@click` a template binds, in order. */
  const clicksOf = (t: Tpl) => t.strings.flatMap((s, i) => (s.trimEnd().endsWith("@click=") ? [t.values[i] as (e?: unknown) => void] : []));
  const pressChip = (line: unknown, name: string) => listener(chipIn(line, name), "click")({ stopPropagation() {} } as unknown as Event);

  it("puts a tile on or off one screen from the Tile on chips under its Name, and asks Delete or Keep before taking it off the last", () => {
    const { el, page, screens, call } = both("T-RIGHT");
    const line = () => call("renderTileScreens", page(), tileIn(page(), "T-RIGHT"));
    const first = flat(line());
    expect(first).toContain(`<span class="lt-lead">Show on</span>`);
    expect([...first.matchAll(/<span class="lt-name">([^<]+)<\/span>/g)].map((m) => m[1])).toEqual(["Watch", "iPhone"]);
    // Both ticked, the watch's in its device's color, as the device strip draws it.
    expect(first.match(/aria-checked=true/g)?.length).toBe(2);
    expect(flat(chipIn(line(), "Watch"))).toContain("--dc:var(--wa-person-");
    pressChip(line(), "Watch");
    expect(Object.keys(screens()!.watch)).not.toContain("T-RIGHT");
    expect(Object.keys(screens()!.iphone)).toContain("T-RIGHT");
    // Off: hollow and grey, with no device color, and a click puts it back.
    const off = flat(chipIn(line(), "Watch"));
    expect(off).toContain(`class="lt-chip off`);
    expect(off).toContain("aria-checked=false");
    expect(off).not.toContain("--dc:");
    expect(off).toContain("title=Not on the watch. Click to put it there.");
    // The iPhone is its last screen: a click asks first, in the chips' place.
    pressChip(line(), "iPhone");
    expect(el.screenOffAsk).toEqual({ tileId: "T-RIGHT", screen: "iphone" });
    const ask = () => findTemplate(line(), (t) => t.strings.some((s) => s.includes("pe-screen-ask")))!;
    expect(flat(line())).not.toContain("lt-chip");
    expect(flat(ask())).toContain("Delete this tile? It is on no other screen.");
    expect([...flat(ask()).matchAll(/>(Delete|Keep)<\/button>/g)].map((m) => m[1])).toEqual(["Delete", "Keep"]);
    // Keep: nothing changes and the chips come back.
    clicksOf(ask())[1]!();
    expect(el.screenOffAsk).toBeUndefined();
    expect(tileIn(page(), "T-RIGHT")).toBeDefined();
    expect(Object.keys(screens()!.iphone)).toContain("T-RIGHT");
    // Delete: gone from every device.
    pressChip(line(), "iPhone");
    clicksOf(ask())[0]!();
    expect(el.screenOffAsk).toBeUndefined();
    expect(tileIn(page(), "T-RIGHT")).toBeUndefined();
  });

  it("locks the Watch chip of a kind the watch cannot draw, its tooltip saying iPhone only", () => {
    const { page, call } = both();
    const map = { id: "T-MAP", entityId: "map.5A17E000-0000-4000-8000-0000000000BB", gridRow: 9, gridCol: 0, colSpan: 6, rowSpan: 3 } as WatchPageTile;
    const withMap = { ...page(), items: [...(page().items as WatchPageTile[]), map] } as WatchPage;
    const chips = call("tileScreenChips", withMap, map) as TickChip[];
    expect(chips.map((c) => [c.label, c.on, c.next, c.stuck])).toEqual([
      ["Watch", false, undefined, "iPhone only. The watch cannot draw this kind of tile."],
      ["iPhone", true, false, undefined],
    ]);
    const watch = flat(chipIn(call("renderTileScreens", withMap, map), "Watch"));
    expect(watch).toContain("stuck");
    expect(watch).toContain("aria-disabled=true");
    expect(watch).toContain("title=iPhone only. The watch cannot draw this kind of tile.");
  });

  it("badges a tile the other screen does not show in its top-right corner, on the picture that shows it, with that screen's glyph", () => {
    const { body, call } = both("T-RIGHT");
    expect(body()).not.toContain("pe-only");
    call("setTileScreen", "T-RIGHT", "watch", false);
    call("setTileScreen", "T-LEFT", "iphone", false);
    const text = body();
    const watchPic = text.slice(text.indexOf("data-screen=watch"), text.indexOf("data-screen=iphone"));
    const phonePic = text.slice(text.indexOf("data-screen=iphone"));
    /** One tile's button in a picture, up to the next tile's. */
    const button = (pic: string, id: string) => {
      const at = pic.indexOf(`data-tile=${id}`);
      const next = pic.indexOf("data-tile=", at + 1);
      return pic.slice(at, next < 0 ? undefined : next);
    };
    expect(watchPic.match(/class="pe-only"/g)?.length).toBe(1);
    expect(phonePic.match(/class="pe-only"/g)?.length).toBe(1);
    // Inside the tile's own button, so a press on it still drags the tile.
    const left = button(watchPic, "T-LEFT");
    expect(left).toMatch(/<span class="pe-only" data-only=watch title=Watch only aria-hidden="true"><svg class="ui-icon"[^]*?<\/svg><\/span><\/button>/);
    expect(left).toContain("M9 6.5L9.6 3H14.4L15 6.5");
    expect(left).toMatch(/title=[^@]*Watch only/);
    const right = button(phonePic, "T-RIGHT");
    expect(right).toContain(`<span class="pe-only" data-only=iphone title=iPhone only aria-hidden="true">`);
    expect(right).toContain("M10.5 5.5H13.5");
    // Small and half clear.
    const css = rule(sheet(), ".pe-only");
    expect(css).toContain("width: 14px");
    expect(css).toContain("height: 14px");
    expect(css).toMatch(/opacity: \.8/);
  });
});
