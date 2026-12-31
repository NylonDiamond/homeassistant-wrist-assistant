// The tile inspector's rare rows and its Hold and slide pad (tile-settings.ts).
//
// The icon, the name and each card of the State settings is a list of lines.
// What few change waits under one line of the part (`tile-panes.ts`), which
// opens it and stays as it was left.
//
// The four slides are one arrow pad, under Watch shortcuts: four direction
// buttons around a small tile, and the picked direction's rows in one box
// under it.
//
// No DOM: the settings are drawn to their Lit templates and read as text,
// and a button is pressed by calling the handler its template holds.

import { describe, expect, it } from "vitest";

import { PANES, everyPane, openPane } from "./every-pane.js";
import { SymbolBrowser } from "../src/symbols.js";
import { WatchPagesDraft } from "../src/watch-pages/draft.js";
import { NO_ICONS, type TileSettingsHost } from "../src/watch-pages/editor-host.js";
import type { WatchPage, WatchPageTile, WatchPagesDocument } from "../src/watch-pages/model.js";
import { watchHoldSlideMenus } from "../src/watch-pages/tile-settings-options.js";
import {
  renderTileInspector,
  slideArrowWords,
  slidePadDirection,
  tileSettingsStyles,
} from "../src/watch-pages/tile-settings.js";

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

/** The click handler of the smallest template whose text holds `marker`
 * and binds a click itself. */
function fire(root: unknown, marker: string): void {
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
  if (found.length === 0) throw new Error(`no click handler near ${marker}`);
  (found[0]!.fn as (e: unknown) => void)({ currentTarget: null, stopPropagation() {}, preventDefault() {} });
}

// ── a tile host ──────────────────────────────────────────────────────────

const PAGE_ID = "C3A0E000-0000-4000-8000-0000000000AA";
const TILE_ID = "C3A0E000-0000-4000-8000-000000000001";

const tile = (entityId: string, extra: Record<string, unknown> = {}): WatchPageTile => ({
  id: TILE_ID, entityId, gridCol: 0, gridRow: 0, colSpan: 6, rowSpan: 4, ...extra,
});

/** A light as the iPhone app saves one: every key at its default. */
const LIGHT_AS_SAVED = { showLabel: true, labelShadow: true, labelFontWeight: "light", iconShadow: false, iconTapAnimation: "replace" };

const STATES = {
  "light.desk": { entity_id: "light.desk", state: "on", attributes: { friendly_name: "Desk", brightness: 128 } },
  "lock.door": { entity_id: "lock.door", state: "locked", attributes: { friendly_name: "Door" } },
};

function tileHost(t: WatchPageTile, uiState = new Map<string, unknown>()): { host: TileSettingsHost; draft: WatchPagesDraft; updates: () => number } {
  const draft = new WatchPagesDraft({ schemaVersion: 1, pages: [{ id: PAGE_ID, name: "Living", items: [t] }] }, 1);
  const pageNow = () => (draft.document.pages as WatchPage[])[0]!;
  let updates = 0;
  const host = {
    hass: { states: STATES },
    icons: NO_ICONS,
    symbols: new SymbolBrowser(() => undefined),
    get document() { return draft.document; },
    pageId: PAGE_ID,
    get page() { return pageNow(); },
    otherPages: [],
    catalog: undefined,
    cameraRefreshDefaults: { on: true, debounce: "5" },
    behavior: undefined,
    musicAssistant: undefined,
    cloudTTS: undefined,
    templateRenders: new Map(),
    deviceSiblings: () => ({ selects: [], switches: [], sensors: [], all: [] }),
    smartRuleId: undefined,
    busy: false,
    uiState,
    apply: (next: WatchPagesDocument) => draft.apply(next),
    endCoalesce: () => draft.endCoalesce(),
    selectTile: () => undefined,
    requestUpdate: () => { updates += 1; },
    tileId: TILE_ID,
    get tile() { return ((pageNow().items as WatchPageTile[] | undefined) ?? []).find((x) => x.id === TILE_ID) ?? ({} as WatchPageTile); },
    oneLook: true,
  } as unknown as TileSettingsHost;
  return { host, draft, updates: () => updates };
}

/** One section of the settings, in the top card or a card, from its heading
 * to the next section. */
function part(text: string, id: string): string {
  const at = text.search(new RegExp(`<section class="ts-sec( ts-top-part| ts-top-rows)?" data-part=${id} `));
  if (at < 0) throw new Error(`no ${id} section`);
  const next = text.slice(at + 1).search(/<section class="ts-(sec|grp|run)/);
  return text.slice(at, next < 0 ? undefined : at + 1 + next);
}

/** The lines of one part, up to the next part's. */
function row(text: string, id: string): string {
  const at = text.indexOf(`data-row=${id} `);
  if (at < 0) throw new Error(`no ${id} row`);
  const next = text.slice(at + 1).search(/<section class="ts-sec tp-lines|<\/fieldset>/);
  return text.slice(at, next < 0 ? undefined : at + 1 + next);
}

/** Each word's place in `text`, which must hold them all, in that order. */
function inOrder(text: string, words: readonly string[]): void {
  const order = words.map((w) => text.indexOf(w));
  expect(order.every((at) => at >= 0), words.filter((_, i) => order[i]! < 0).join(", ")).toBe(true);
  expect([...order].sort((a, b) => a - b)).toEqual(order);
}

const drawn = (t: WatchPageTile, uiState?: Map<string, unknown>) => flat(everyPane(tileHost(t, uiState).host));

// ── rare rows ────────────────────────────────────────────────────────────

describe("the rare settings of a part", () => {
  const RARE = ["Name shadow", "Text shadow", "Bar border", "Bar shadow", "Animate while on", "Glow color"];

  it("are drawn nowhere until their line is opened", () => {
    const { host } = tileHost(tile("light.desk", LIGHT_AS_SAVED));
    for (const id of PANES) {
      openPane(host.uiState, id);
      const text = flat(renderTileInspector(host));
      for (const word of RARE) expect(text, `${id} ${word}`).not.toContain(word);
    }
    const all = drawn(tile("light.desk", LIGHT_AS_SAVED));
    for (const word of RARE) expect(all, word).toContain(word);
  });

  it("stand after the common ones, each a line with its name", () => {
    const text = drawn(tile("light.desk", LIGHT_AS_SAVED));
    inOrder(row(text, "name"), ["Weight", "Color", "Font size", "Name shadow"]);
    expect(row(text, "state:textSize")).toContain(">Status</h5>");
    expect(row(text, "state:textSize")).toContain(`data-ts-field=badgeFontSizeOverride`);
    inOrder(row(text, "state:bar"), [">Bar</h5>", "Bar color", "Bar border", "Bar shadow"]);
    expect(row(text, "state:valueLabel")).toContain("Text shadow");
  });

  it("stay open from tile to tile, and closed again where they were closed", () => {
    const uiState = new Map<string, unknown>();
    const { host, updates } = tileHost(tile("light.desk", LIGHT_AS_SAVED), uiState);
    openPane(uiState, "name");
    fire(renderTileInspector(host), "<span>Font, color and shadow</span>");
    expect(updates()).toBe(1);
    expect(flat(renderTileInspector(tileHost(tile("light.desk"), uiState).host))).toContain("Name shadow");
    fire(renderTileInspector(host), "<span>Font, color and shadow</span>");
    expect(flat(renderTileInspector(host))).not.toContain("Name shadow");
  });

  it("say on their line that one of them is changed, without opening", () => {
    const { host } = tileHost(tile("light.desk", { ...LIGHT_AS_SAVED, stateBarBorder: true }));
    openPane(host.uiState, "value");
    const text = flat(renderTileInspector(host));
    expect(text).toMatch(/<span>Style, bar and shadow<\/span><i class="tp-dot" title="Changed"><\/i>/);
    expect(text).not.toContain("Bar border");
    // The part's dot stands on its first list only.
    const open = drawn(tile("light.desk", { ...LIGHT_AS_SAVED, stateBarBorder: true }));
    expect(row(open, "state:valueLabel")).toContain(`<span class="ts-dot"`);
    expect(row(open, "state:bar")).not.toContain("ts-dot");
    expect(row(open, "state:bar")).toMatch(/Bar border<\/span>\s*<input type="checkbox" \.checked=true/);
  });
});

describe("a row being typed in", () => {
  /** The settings drawn while the box of `setting` has focus and holds
   * `text` (`typingField` keeps it; a draw drops typing of a box that has
   * no focus, `dropStaleTyping`). */
  const typedDraw = (setting: string, text: string): string => {
    const doc = globalThis.document as unknown as { activeElement: unknown };
    const was = doc.activeElement;
    const box = Object.assign(new (globalThis.HTMLElement as unknown as new () => object)(), {
      closest: () => ({ dataset: { tsField: setting } }),
    });
    doc.activeElement = box;
    try {
      return drawn(tile("light.desk", LIGHT_AS_SAVED), new Map<string, unknown>([[`tile-settings:typed:${TILE_ID.toUpperCase()}:${setting}`, text]]));
    } finally {
      doc.activeElement = was;
    }
  };

  it("keeps its box while it is cleared back to the default, so the caret stays", () => {
    // Font size backspaced empty: the override is gone, the box still has focus.
    expect(row(typedDraw("fontSize", ""), "name")).toMatch(/data-ts-field=fontSize[^]*Font size/);
    expect(row(typedDraw("iconSize", ""), "icon")).toMatch(/data-ts-field=iconSize[^]*Icon size/);
    // State's Text size, the one control on its row.
    expect(row(typedDraw("badgeFontSizeOverride", ""), "state:textSize")).toMatch(/data-ts-field=badgeFontSizeOverride[^]*>Size<\/span>/);
  });
});

describe("the More line of the old kind", () => {
  it("is gone: a line of its own holds the rare settings", () => {
    expect(drawn(tile("light.desk", LIGHT_AS_SAVED))).not.toMatch(/class="ts-(rare|more)"/);
    expect(tileSettingsStyles.cssText).not.toMatch(/\.ts-rare\b|button\.ts-more\b(?!-)/);
  });
});

// ── hold and slide ───────────────────────────────────────────────────────

describe("hold and slide as one arrow pad", () => {
  const action = (text: string) => part(text, "action");
  it("waits under Watch shortcuts, whose line opens it", () => {
    const { host, updates } = tileHost(tile("light.desk", LIGHT_AS_SAVED));
    openPane(host.uiState, "shows");
    expect(() => action(flat(renderTileInspector(host)))).toThrow();
    fire(renderTileInspector(host), "<span>Watch shortcuts</span>");
    expect(updates()).toBe(1);
    expect(action(flat(renderTileInspector(host)))).toContain(`<div class="ts-pad" role="group"`);
  });

  it("waits, and says so, while a slide of the tile sets something", () => {
    const text = drawn(tile("light.desk", { ...LIGHT_AS_SAVED, slide: { on: true, up: "brightness", side: "warmth" } }));
    expect(text).toContain("Slide shortcuts wait while a slide sets something. Pick Nothing for both slides at the top to use them.");
    expect(() => action(text)).toThrow();
  });

  it("draws the four directions around the tile, each with what it does, and Nothing quietly", () => {
    const pad = action(drawn(tile("light.desk", { ...LIGHT_AS_SAVED, holdSlideActions: ["up", "toggle"] })));
    expect(pad).toContain(`<div class="ts-pad" role="group" aria-label="Hold and slide directions">`);
    for (const d of ["up", "down", "left", "right"]) expect(pad).toContain(`data-direction=${d}`);
    expect(pad).toMatch(/<button type="button" class="ts-slide-arr set on" data-direction=up\s+aria-pressed=true/);
    expect(pad).toMatch(/<button type="button" class="ts-slide-arr" data-direction=left\s+aria-pressed=false[^]*?<span>Nothing<\/span>/);
    // The arrows never wear the Arrangement card's class, whose column rule
    // would reach them.
    expect(pad).not.toMatch(/class="ts-arr[ "]/);
    // A light's Down opens its controls by default: it reads as set.
    expect(pad).toMatch(/class="ts-slide-arr set" data-direction=down[^]*?<span>Open light controls<\/span>/);
    expect(pad).toContain(`<div class="ts-pad-tile" aria-hidden="true"`);
    expect(pad).toContain("<span>Desk</span>");
    // Up is picked: its rows show, the others' are kept, hidden.
    expect(pad).toMatch(/data-direction=up\s+role="region" aria-label=Slide up \?hidden=false>/);
    expect(pad).toMatch(/data-direction=down\s+role="region" aria-label=Slide down \?hidden=true>/);
    expect(pad).toContain("<span>Slide up</span>");
    // Reset all stays, while a direction is stored.
    expect(pad).toContain("Reset all");
  });

  it("picks the first direction that does something, else Up, and a press picks another", () => {
    const light = watchHoldSlideMenus(tile("light.desk", LIGHT_AS_SAVED))!;
    const none = watchHoldSlideMenus(tile("light.desk", { holdSlideActions: ["down", "none"] }))!;
    const host = { uiState: new Map<string, unknown>(), tileId: TILE_ID };
    // A light's Down opens its controls by default.
    expect(slidePadDirection(host, light.rows)).toBe(light.rows.find((r) => r.resolved !== "none")!.direction);
    // Down set to None leaves a light no slide at all: Up.
    expect(none.rows.every((r) => r.resolved === "none")).toBe(true);
    expect(slidePadDirection(host, none.rows)).toBe("up");
    expect(slidePadDirection(host, light.rows)).toBe("down");
    expect(slideArrowWords(none.rows.find((r) => r.direction === "down")!)).toBe("Nothing");

    const { host: tileHostNow, updates } = tileHost(tile("light.desk", LIGHT_AS_SAVED));
    fire(everyPane(tileHostNow), `data-direction=right\n`);
    expect(updates()).toBe(1);
    const after = action(flat(everyPane(tileHostNow)));
    expect(after).toMatch(/class="ts-slide-arr on" data-direction=right\s+aria-pressed=true/);
    expect(after).toMatch(/data-direction=right\s+role="region" aria-label=Slide right \?hidden=false>/);
    expect(after).toMatch(/data-direction=down\s+role="region" aria-label=Slide down \?hidden=true>/);
  });

  it("keeps each direction's menu working from its own box", () => {
    const { host, draft } = tileHost(tile("light.desk", LIGHT_AS_SAVED));
    const menus = templates(everyPane(host)).filter((t) => t.strings.some((s) => s.includes("<label class=\"field\"><span>")) && flat(t).includes("<span>Slide left</span>"));
    expect(menus.length).toBeGreaterThan(0);
    const change = templates(menus.at(-1))
      .flatMap((t) => t.strings.map((s, i) => (s.trimEnd().endsWith("@change=") ? t.values[i] : undefined)))
      .find((v): v is (e: unknown) => void => typeof v === "function")!;
    change({ target: { value: "toggle" } });
    const stored = ((draft.document.pages as WatchPage[])[0]!.items as WatchPageTile[])[0]!;
    expect(stored.holdSlideActions).toEqual(["left", "toggle"]);
  });

  it("keeps showing the direction it opened on after that direction is set to None", () => {
    const { host, draft } = tileHost(tile("light.desk", LIGHT_AS_SAVED));
    // A light's pad opens on Down, the first direction that does something.
    const before = action(flat(everyPane(host)));
    expect(before).toMatch(/data-direction=down\s+role="region" aria-label=Slide down \?hidden=false>/);
    const menus = templates(everyPane(host)).filter((t) => t.strings.some((s) => s.includes("<label class=\"field\"><span>")) && flat(t).includes("<span>Slide down</span>"));
    const change = templates(menus.at(-1))
      .flatMap((t) => t.strings.map((s, i) => (s.trimEnd().endsWith("@change=") ? t.values[i] : undefined)))
      .find((v): v is (e: unknown) => void => typeof v === "function")!;
    change({ target: { value: "none" } });
    const stored = ((draft.document.pages as WatchPage[])[0]!.items as WatchPageTile[])[0]!;
    expect(stored.holdSlideActions).toEqual(["down", "none"]);
    // Down does nothing now, yet its box stays the one shown.
    const after = action(flat(everyPane(host)));
    expect(after).toMatch(/class="ts-slide-arr on" data-direction=down\s+aria-pressed=true/);
    expect(after).toMatch(/data-direction=down\s+role="region" aria-label=Slide down \?hidden=false>/);
    expect(after).toMatch(/data-direction=up\s+role="region" aria-label=Slide up \?hidden=true>/);
  });
});
