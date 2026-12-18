// The tile inspector's rare rows and its Hold and slide pad (tile-settings.ts).
//
// What is on the tile is drawn as rows (`renderOnRows`): the icon, the name and
// each card of the State settings is one row with its Style, Color and Size.
// The rare settings of a row (the icon's glow and When off, the name's design
// and shadow, the state's shadow, the bar's border and shadow) stand under the
// row's own Options, which opens them under it and is kept in the editor's view
// state. The one More line of the old kind left is a Custom layout's Exact
// place in the Look card's lead: which row carries it, when it stands open
// because the part holds a value of its own, what it names, and how its open
// state is kept.
//
// Hold and slide is one arrow pad, in a card that starts folded: four
// direction buttons around a small tile, and the picked direction's rows in
// one box under it.
//
// No DOM: the settings are drawn to their Lit templates and read as text,
// and a button is pressed by calling the handler its template holds.

import { describe, expect, it } from "vitest";

import { SymbolBrowser } from "../src/symbols.js";
import { WatchPagesDraft } from "../src/watch-pages/draft.js";
import { NO_ICONS, type TileSettingsHost } from "../src/watch-pages/editor-host.js";
import { sectionOpen, setSectionOpen } from "../src/watch-pages/fold-memory.js";
import type { WatchPage, WatchPageTile, WatchPagesDocument } from "../src/watch-pages/model.js";
import { watchHoldSlideMenus } from "../src/watch-pages/tile-settings-options.js";
import {
  INSPECTOR_FOLD_MODULE,
  MORE_FOLD_MODULE,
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

/** One row of What is on the tile, with what its Options or its color well
 * opened under it, up to the next row. */
function row(text: string, id: string): string {
  const at = text.indexOf(`data-row=${id} `);
  if (at < 0) throw new Error(`no ${id} row`);
  const start = text.lastIndexOf(`<div class="ts-row`, at);
  const next = text.slice(at).search(/<div class="ts-row [^"]*" data-row=|<\/fieldset>/);
  return text.slice(start, next < 0 ? undefined : at + next);
}

/** What a row's Options opened under it, or undefined while it is shut. */
function rowMore(text: string, id: string): string | undefined {
  const r = row(text, id);
  const at = r.indexOf(`<div class="ts-row-x" data-row-x=${id}>`);
  return at < 0 ? undefined : r.slice(at);
}

/** The words on a row's Options button (Hide while open), or undefined
 * when it has none. */
function rowMoreWords(text: string, id: string): string | undefined {
  return /<button type="button" class="link ts-row-more"[^>]*>(Options|Hide)<\/button>/.exec(row(text, id))?.[1];
}

/** Each word's place in `text`, which must hold them all, in that order. */
function inOrder(text: string, words: readonly string[]): void {
  const order = words.map((w) => text.indexOf(w));
  expect(order.every((at) => at >= 0), words.filter((_, i) => order[i]! < 0).join(", ")).toBe(true);
  expect([...order].sort((a, b) => a - b)).toEqual(order);
}

/** The words of a section's More line, or undefined when it has none. */
function moreWords(text: string): string | undefined {
  const m = /<button type="button" class="ts-more" data-more=[^>]*>\s*<span class="ts-more-w">(More|Fewer)<\/span>(?:<span class="ts-more-v">([^<]*)<\/span>)?/.exec(text);
  return m === null ? undefined : m[2] === undefined ? m[1] : `${m[1]} ${m[2]}`;
}

/** The markup of the rare row wrapper holding `marker`, from its own tag. */
function rareAround(text: string, marker: string): string {
  const at = text.indexOf(marker);
  if (at < 0) throw new Error(`no ${marker}`);
  return text.slice(text.lastIndexOf(`<div class="ts-rare"`, at), at);
}

const drawn = (t: WatchPageTile, uiState?: Map<string, unknown>) => flat(renderTileInspector(tileHost(t, uiState).host));

// ── rare rows ────────────────────────────────────────────────────────────

/** The settings with the rows' Options open for `rows`, as the view state keeps it. */
const withMore = (...rows: string[]) => new Map<string, unknown>(rows.map((id) => [`tile-settings:rowMore:${id}`, true]));

describe("the rare rows under each row's Options", () => {
  it("are folded at first, each row with an Options of its own and no More line in the cards", () => {
    const text = drawn(tile("light.desk", LIGHT_AS_SAVED));
    const cards = text.slice(text.indexOf(`<div class="ts-cards">`));
    expect(cards).not.toContain("ts-rare");
    expect(cards).not.toContain("ts-row-x");
    // A tile with no layout of its own has no Exact place line either.
    expect(moreWords(text)).toBeUndefined();
    for (const id of ["icon", "name", "state:valueLabel", "state:textSize", "state:bar"]) {
      expect(rowMoreWords(text, id), id).toBe("Options");
      expect(row(text, id), id).toContain(`class="link ts-row-more" aria-expanded=false`);
      expect(rowMore(text, id), id).toBeUndefined();
    }
    // The rare settings are drawn nowhere until asked for.
    for (const word of ["Name shadow", "Design", "Text shadow", "Bar border", "Bar shadow", "Animate while on", "Glow color"]) expect(text, word).not.toContain(word);
    // The common ones stand on the rows.
    expect(row(text, "icon")).toContain("Icon size");
    expect(row(text, "icon")).toContain("<span>Glow</span>");
    expect(row(text, "icon")).toContain("<span>Shadow</span>");
    // Tap animation is a row of the top card, under A tap.
    const top = text.slice(0, text.indexOf(`<div class="ts-cards">`));
    expect(part(top, "tapAnimation")).toContain("Tap animation");
  });

  it("put the name's Weight, Color and Size on its row, and Design and Name shadow under its Options", () => {
    const uiState = new Map<string, unknown>();
    const { host, updates } = tileHost(tile("light.desk", LIGHT_AS_SAVED), uiState);
    const before = row(flat(renderTileInspector(host)), "name");
    inOrder(before, ["Weight", "Name color", "Font size"]);
    fire(renderTileInspector(host), `title=More settings of the name `);
    expect(updates()).toBe(1);
    expect(uiState.get("tile-settings:rowMore:name")).toBe(true);
    const text = flat(renderTileInspector(host));
    expect(rowMoreWords(text, "name")).toBe("Hide");
    expect(row(text, "name")).toContain(`class="link ts-row-more" aria-expanded=true`);
    inOrder(rowMore(text, "name")!, ["Design", "Name shadow"]);
    // Only the row asked for opens.
    expect(rowMore(text, "state:bar")).toBeUndefined();
    // The open row follows the person from tile to tile.
    expect(rowMore(drawn(tile("light.desk", LIGHT_AS_SAVED), uiState), "name")).toContain("Name shadow");
    fire(renderTileInspector(host), `title=Fold these settings away `);
    expect(uiState.has("tile-settings:rowMore:name")).toBe(false);
    expect(rowMore(flat(renderTileInspector(host)), "name")).toBeUndefined();
  });

  it("draw each State card as one row under its name, the rest of the card under its Options", () => {
    const text = drawn(tile("light.desk", LIGHT_AS_SAVED), withMore("state:valueLabel", "state:textSize", "state:bar"));
    // The state text is the Status row, its size in the Size cell.
    expect(row(text, "state:textSize")).toContain("<b>Status</b>");
    expect(row(text, "state:textSize")).toContain(`data-ts-field=badgeFontSizeOverride`);
    expect(row(text, "state:textSize")).toContain(">Size</span>");
    // The bar's style and color on its row, its border and shadow under Options.
    const bar = row(text, "state:bar");
    inOrder(bar, ["<b>Bar</b>", "Bar color", `data-row-x=state:bar`, "Bar border", "Bar shadow"]);
    expect(bar.slice(0, bar.indexOf(`data-row-x=`))).not.toContain("Bar border");
    expect(rowMore(text, "state:valueLabel")).toContain("Text shadow");
  });

  it("stand the same way with a value of their own, which the part counts as changed", () => {
    const changed = tile("light.desk", { ...LIGHT_AS_SAVED, labelFontSizeOverride: 14, stateBarBorder: true, badgeFontSizeOverride: 9 });
    const text = drawn(changed);
    expect(row(text, "name")).toContain("Font size");
    expect(row(text, "name")).toContain(`<b>Name</b><span class="ts-dot"`);
    // The State part's dot stands on its first row only.
    expect(row(text, "state:valueLabel")).toContain(`<b>Brightness</b><span class="ts-dot"`);
    expect(row(text, "state:bar")).not.toContain(`ts-dot`);
    // A value of its own does not open the Options it sits under.
    expect(rowMoreWords(text, "state:bar")).toBe("Options");
    expect(text).not.toContain("Bar border");
    expect(text.slice(text.indexOf(`<div class="ts-cards">`))).not.toContain("ts-rare");
    const opened = rowMore(drawn(changed, withMore("state:bar")), "state:bar")!;
    expect(opened).toMatch(/Bar border<\/span>\s*<input type="checkbox" \.checked=true/);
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

describe("the More line of a Custom layout", () => {
  /** A tile in the Custom layout, its icon picked and at a spot of its own. */
  const custom = (entry: Record<string, unknown> = { spot: "tr" }) => tile("light.desk", { ...LIGHT_AS_SAVED, arrange: { v: 1, parts: { icon: entry } } });

  it("is the one fold left: Exact place, in the Look card's lead", () => {
    const text = drawn(custom());
    const arrange = part(text, "arrange");
    expect(moreWords(arrange)).toBe("More Exact place");
    expect(rareAround(arrange, "Across")).toMatch(/^<div class="ts-rare" \?data-shown=false>/);
    // Layout stands in the lead, whose `ts-top` class folds the line by CSS.
    const lead = text.indexOf(`<div class="ts-top ts-look-lead">`);
    expect(lead).toBeGreaterThan(text.indexOf(`<div class="ts-cards">`));
    expect(text.indexOf(`data-part=arrange `)).toBeGreaterThan(lead);
    // No other part has a line of its kind.
    expect(text.replace(arrange, "")).not.toContain("data-more=");
    expect(text.replace(arrange, "")).not.toContain("ts-rare");
  });

  it("stays folded while the part holds a place of its own, so a drag never makes the rows jump", () => {
    const arrange = part(drawn(custom({ spot: "tr", dx: 0.1 })), "arrange");
    expect(moreWords(arrange)).toBe("More Exact place");
    expect(rareAround(arrange, "Across")).toMatch(/^<div class="ts-rare" \?data-shown=false>/);
  });

  it("opens its rows in place, reads Fewer, and is kept in the fold memory", () => {
    const uiState = new Map<string, unknown>();
    const { host, updates } = tileHost(custom(), uiState);
    fire(renderTileInspector(host), `data-more=arrange `);
    expect(updates()).toBe(1);
    expect(sectionOpen(uiState, MORE_FOLD_MODULE, "arrange", true)).toBe(true);
    const arrange = part(flat(renderTileInspector(host)), "arrange");
    expect(moreWords(arrange)).toBe("Fewer");
    expect(arrange).toContain(`aria-expanded=true`);
    expect(rareAround(arrange, "Across")).toMatch(/^<div class="ts-rare" \?data-shown=true>/);
    // The open state follows the person from tile to tile.
    expect(moreWords(part(drawn(custom(), uiState), "arrange"))).toBe("Fewer");
    fire(renderTileInspector(host), `data-more=arrange `);
    expect(sectionOpen(uiState, MORE_FOLD_MODULE, "arrange", true)).toBe(false);
  });

  it("folds only in the top card, by CSS, and shows nowhere else", () => {
    const sheet = tileSettingsStyles.cssText;
    expect(sheet).toContain(".ts-top .ts-rare:not([data-shown]) { display: none; }");
    expect(sheet).toMatch(/\.ts-top button\.ts-more \{/);
    expect(sheet).toContain(".ts-rare { display: contents; }");
    expect(sheet).toContain("button.ts-more { display: none; }");
    expect(sheet).not.toContain("ts-groups .ts-rare");
    expect(sheet).not.toContain("ts-groups button.ts-more");
  });
});

// ── hold and slide ───────────────────────────────────────────────────────

describe("hold and slide as one arrow pad", () => {
  const action = (text: string) => part(text, "action");
  /** The editor's view state with the Hold and slide card open. */
  const slideOpen = () => {
    const uiState = new Map<string, unknown>();
    setSectionOpen(uiState, INSPECTOR_FOLD_MODULE, "slide", true, true);
    return uiState;
  };

  it("starts folded with what it does on its line, and its head opens it", () => {
    const uiState = new Map<string, unknown>();
    const { host, updates } = tileHost(tile("light.desk", LIGHT_AS_SAVED), uiState);
    const folded = flat(renderTileInspector(host));
    expect(folded).toContain(`data-group="slide" aria-label=Hold and slide ?data-open=false>`);
    expect(folded).toContain(`<span class="ts-fold-sum">Down: Open light controls</span>`);
    expect(() => action(folded)).toThrow();
    fire(renderTileInspector(host), `aria-controls="ts-fold-slide"`);
    expect(updates()).toBe(1);
    expect(sectionOpen(uiState, INSPECTOR_FOLD_MODULE, "slide", true)).toBe(true);
    const open = flat(renderTileInspector(host));
    expect(open).toContain(`?data-open=true>`);
    expect(open).not.toContain("ts-fold-sum");
    expect(action(open)).toContain(`<div class="ts-pad" role="group"`);
  });

  it("draws the four directions around the tile, each with what it does, and Nothing quietly", () => {
    const pad = action(drawn(tile("light.desk", { ...LIGHT_AS_SAVED, holdSlideActions: ["up", "toggle"] }), slideOpen()));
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

    const { host: tileHostNow, updates } = tileHost(tile("light.desk", LIGHT_AS_SAVED), slideOpen());
    fire(renderTileInspector(tileHostNow), `data-direction=right\n`);
    expect(updates()).toBe(1);
    const after = action(flat(renderTileInspector(tileHostNow)));
    expect(after).toMatch(/class="ts-slide-arr on" data-direction=right\s+aria-pressed=true/);
    expect(after).toMatch(/data-direction=right\s+role="region" aria-label=Slide right \?hidden=false>/);
    expect(after).toMatch(/data-direction=down\s+role="region" aria-label=Slide down \?hidden=true>/);
  });

  it("keeps each direction's menu working from its own box", () => {
    const { host, draft } = tileHost(tile("light.desk", LIGHT_AS_SAVED), slideOpen());
    const menus = templates(renderTileInspector(host)).filter((t) => t.strings.some((s) => s.includes("<label class=\"field\"><span>")) && flat(t).includes("<span>Slide left</span>"));
    expect(menus.length).toBeGreaterThan(0);
    const change = templates(menus.at(-1))
      .flatMap((t) => t.strings.map((s, i) => (s.trimEnd().endsWith("@change=") ? t.values[i] : undefined)))
      .find((v): v is (e: unknown) => void => typeof v === "function")!;
    change({ target: { value: "toggle" } });
    const stored = ((draft.document.pages as WatchPage[])[0]!.items as WatchPageTile[])[0]!;
    expect(stored.holdSlideActions).toEqual(["left", "toggle"]);
  });

  it("keeps showing the direction it opened on after that direction is set to None", () => {
    const { host, draft } = tileHost(tile("light.desk", LIGHT_AS_SAVED), slideOpen());
    // A light's pad opens on Down, the first direction that does something.
    const before = action(flat(renderTileInspector(host)));
    expect(before).toMatch(/data-direction=down\s+role="region" aria-label=Slide down \?hidden=false>/);
    const menus = templates(renderTileInspector(host)).filter((t) => t.strings.some((s) => s.includes("<label class=\"field\"><span>")) && flat(t).includes("<span>Slide down</span>"));
    const change = templates(menus.at(-1))
      .flatMap((t) => t.strings.map((s, i) => (s.trimEnd().endsWith("@change=") ? t.values[i] : undefined)))
      .find((v): v is (e: unknown) => void => typeof v === "function")!;
    change({ target: { value: "none" } });
    const stored = ((draft.document.pages as WatchPage[])[0]!.items as WatchPageTile[])[0]!;
    expect(stored.holdSlideActions).toEqual(["down", "none"]);
    // Down does nothing now, yet its box stays the one shown.
    const after = action(flat(renderTileInspector(host)));
    expect(after).toMatch(/class="ts-slide-arr on" data-direction=down\s+aria-pressed=true/);
    expect(after).toMatch(/data-direction=down\s+role="region" aria-label=Slide down \?hidden=false>/);
    expect(after).toMatch(/data-direction=up\s+role="region" aria-label=Slide up \?hidden=true>/);
  });
});
