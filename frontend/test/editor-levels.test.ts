// "Apply to" of a tile's settings (`editor-levels.ts`): what a change is for
// (this tile, all tiles of its kind, the whole page), stored in the page's
// layers, with the dots that say what is set there, Keep it, Reset, tries and
// several picked tiles. The rules themselves are `page-styles.test.ts`.
//
// No DOM: the element's templates are read as text and its handlers called.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { OwnerSummary, WatchConfigRecord } from "../src/ha-api.js";
import { libraryDraftKey } from "../src/library/item-mode.js";
import type { EditorLevels } from "../src/watch-pages/editor-levels.js";
import type { TileSettingsHost } from "../src/watch-pages/editor-host.js";
import { forgetWatchPagesDraft, takeWatchPagesRecord } from "../src/watch-pages/kept.js";
import type { WatchPage, WatchPageTile, WatchPagesDocument } from "../src/watch-pages/model.js";
import { PAGE_STYLE_KEYS } from "../src/watch-pages/page-styles.js";
import { endTileTry, tryTileEdit, watchTriedTile } from "../src/watch-pages/picture-choice.js";
import { setWatchTileBorderStyle } from "../src/watch-pages/styling-model.js";
import { setWatchTileControl } from "../src/watch-pages/tile-control-model.js";
import { setWatchTileArrange, setWatchTileColor } from "../src/watch-pages/tile-settings-model.js";
import { addWatchTile } from "../src/watch-pages/tile-new.js";
import { LEVEL_HIDDEN_NOTE, TILE_INSPECTOR_PARTS, partStyleKeys, pickedInspectorParts } from "../src/watch-pages/tile-settings.js";
import "../src/watch-pages/page-editor.js";
import { PANES, openFolds, openPane } from "./every-pane.js";

(globalThis as { document?: unknown }).document ??= { activeElement: null };
(globalThis as { HTMLElement?: unknown }).HTMLElement ??= class {};
(globalThis as { HTMLInputElement?: unknown }).HTMLInputElement ??= class {};

interface Tpl { strings: readonly string[]; values: unknown[] }
const isTpl = (node: unknown): node is Tpl => typeof node === "object" && node !== null && "strings" in node && "values" in node;
function flat(node: unknown): string {
  if (Array.isArray(node)) return node.map(flat).join("");
  if (isTpl(node)) return node.strings.map((s, i) => s + (i < node.values.length ? flat(node.values[i]) : "")).join("");
  return node === undefined || node === null || typeof node === "symbol" || typeof node === "function" || typeof node === "object" ? "" : String(node);
}
/** The words a template shows. */
const words = (node: unknown): string => flat(node).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

const PAGE = "C3A0E000-0000-4000-8000-0000000000B1";
const id = (n: number) => `C3A0E000-0000-4000-8000-0000000000C${n}`;
const [DESK, HALL, KITCHEN, COFFEE] = [id(1), id(2), id(3), id(4)] as [string, string, string, string];
const tile = (n: number, entityId: string, more: object = {}): WatchPageTile => ({
  id: id(n), entityId, gridCol: ((n - 1) % 2) * 6, gridRow: Math.floor((n - 1) / 2) * 4, colSpan: 6, rowSpan: 4, showLabel: true, borderStyle: "none", ...more,
} as WatchPageTile);
const LIGHTS = () => [tile(1, "light.desk"), tile(2, "light.hall"), tile(3, "light.kitchen"), tile(4, "switch.coffee")];
const state = (entity_id: string, friendly_name: string, attributes: object = {}) => ({ entity_id, state: "on", attributes: { friendly_name, ...attributes } });
const STATES = {
  "light.desk": state("light.desk", "Desk", { supported_color_modes: ["brightness"] }),
  "light.hall": state("light.hall", "Hall", { supported_color_modes: ["brightness"] }),
  "light.kitchen": state("light.kitchen", "Kitchen", { supported_color_modes: ["brightness"] }),
  "light.new": state("light.new", "New", { supported_color_modes: ["brightness"] }),
  "switch.coffee": state("switch.coffee", "Coffee"),
};

type Editor = Record<string, unknown> & {
  levels: EditorLevels;
  currentPage(): WatchPage | undefined;
  storedPage(): WatchPage | undefined;
  editorHost(page: WatchPage): TileSettingsHost;
  draft: { document: WatchPagesDocument; canUndo: boolean };
  uiState: Map<string, unknown>;
  selectedTileId?: string;
  setPick(ids: readonly string[], primary?: string): void;
  stageToast?: { text: string; action?: { label: string; run(): void } };
  undo(): void;
};

let seq = 0;
function editor(items: WatchPageTile[], more: object = {}, picked: string | undefined = DESK): Editor {
  const el = new (customElements.get("wa-page-editor") as unknown as new () => Editor)();
  const watchId = `levels-test-${++seq}`;
  const document = { schemaVersion: 1, pages: [{ id: PAGE, name: "Hall", items, groups: [], ...more }] } as unknown as WatchPagesDocument;
  el.owners = [{ owner_watch_id: watchId, device_name: "Watch", device_kind: "watch", paired_iphone_name: null, app_version: "3.3.0" } as unknown as OwnerSummary];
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
  el.renderRoot = { activeElement: null, querySelector: () => null, querySelectorAll: () => [] };
  el.tileButton = () => null;
  el.selectedTileId = picked;
  el.levels.settle();
  return el;
}

const host = (el: Editor): TileSettingsHost => el.levels.settings(el.currentPage()!)!;
/** An edit as the settings make one, on every tile the level reaches. */
function change(el: Editor, make: (d: WatchPagesDocument, tileId: string) => WatchPagesDocument): void {
  const h = host(el);
  const pick = h.picked;
  h.apply(pick === undefined ? make(h.document, h.tileId) : pick.ids.reduce((d, i) => make(d, i), h.document));
}
const color = (el: Editor, hex: string) => change(el, (d, i) => setWatchTileColor(d, PAGE, i, hex));
const shown = (el: Editor, key: string) => (el.currentPage()!.items as WatchPageTile[]).map((t) => t[key]);
const stored = (el: Editor) => el.storedPage() as WatchPage & { styles?: { page?: Record<string, unknown>; kinds?: Record<string, Record<string, unknown>> } };
const owns = (el: Editor) => (stored(el).items as WatchPageTile[]).map((t) => (t["own"] as string[] | undefined) ?? []);
const inspector = (el: Editor, part: (typeof PANES)[number] = "color") => {
  const page = el.currentPage()!;
  openPane(el.uiState, part);
  openFolds(el.uiState);
  const picked = (page.items as WatchPageTile[]).find((t) => t.id === el.selectedTileId);
  return (el as unknown as { renderInspector(p: WatchPage, t: WatchPageTile | undefined, ps: readonly WatchPage[]): unknown }).renderInspector(page, picked, [page]);
};
/** What "Apply to" over a part offers; nothing where there is no choice. */
const applyTo = (el: Editor, part?: (typeof PANES)[number]): string[] => {
  const text = flat(inspector(el, part)), at = text.indexOf('aria-label="Apply to"');
  return at < 0 ? [] : [...text.slice(at, text.indexOf("</select>", at)).matchAll(/<option[^>]*>([^<]+)/g)].map((m) => m[1]!.trim());
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
  vi.stubGlobal("localStorage", { getItem: () => null, setItem() {}, removeItem() {} });
});
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe("what a change can be for", () => {
  const labels = (el: Editor) => el.levels.now().choices.map((c) => c.label);

  it("is this tile, all of its kind, or the whole page, where a wider one says more", () => {
    expect(labels(editor(LIGHTS()))).toEqual(["This tile", "All 3 lights", "Whole page"]);
    // The only switch: no "All 1 switches".
    expect(labels(editor(LIGHTS(), {}, COFFEE))).toEqual(["This tile", "Whole page"]);
    // The only tile: nothing to choose, so no list.
    const alone = editor([tile(1, "light.desk")]);
    expect(labels(alone)).toEqual(["This tile"]);
    expect(applyTo(alone)).toEqual([]);
    // What a control is goes to its kind at most.
    expect(applyTo(editor(LIGHTS()))).toEqual(["this tile", "all 3 lights", "every tile on the page"]);
    expect(applyTo(editor(LIGHTS()), "design")).toEqual(["this tile", "all 3 lights"]);
  });

  it("is this tile alone for a tile with no look, and on an auto page", () => {
    expect(labels(editor([...LIGHTS(), tile(5, "spacer.x")], {}, id(5)))).toEqual(["This tile"]);
    const smart = editor([], { dynamicConfig: { rules: [] } }, undefined);
    expect(smart.levels.now().choices).toHaveLength(1);
  });

  it("stays while the pick moves to another tile of the kind, and is this tile again on another kind, for several or for none", () => {
    const el = editor(LIGHTS());
    const go = (to: string | undefined) => { el.selectedTileId = to; el.levels.settle(); return el.levels.now().level; };
    el.levels.pick("kind");
    expect(go(HALL)).toBe("kind");
    expect(go(COFFEE)).toBe("tile");
    el.levels.pick("page");
    expect(go(DESK)).toBe("page");
    el.setPick([DESK, HALL], DESK);
    el.levels.settle();
    expect(el.levels.now().level).toBe("tile");
    expect(labels(el)).toEqual(["These 2 tiles", "All 3 lights", "Whole page"]);
  });

  it("outlines the other tiles a change reaches", () => {
    const el = editor(LIGHTS());
    const lit = () => [DESK, HALL, KITCHEN, COFFEE].map((i) => el.levels.reaches(i));
    expect(lit()).toEqual([false, false, false, false]);
    el.levels.pick("kind");
    expect(lit()).toEqual([false, true, true, false]);
    el.levels.pick("page");
    expect(lit()).toEqual([false, true, true, true]);
  });

  it("names the kind in plain words with how many there are", () => {
    const el = editor([tile(1, "binary_sensor.door"), tile(2, "binary_sensor.hall"), tile(3, "binary_sensor.porch"), tile(4, "switch.coffee")]);
    expect(applyTo(el)).toEqual(["this tile", "all 3 on/off sensors", "every tile on the page"]);
  });
});

describe("a change at each level", () => {
  it("of this tile stays its own, named in own", () => {
    const el = editor(LIGHTS());
    color(el, "#FF0000");
    expect(shown(el, "color")).toEqual(["#FF0000", undefined, undefined, undefined]);
    expect(owns(el)[0]).toContain("color");
    expect(stored(el).styles).toBeUndefined();
  });

  it("of all lights is stored once for the kind, so one added later has it", () => {
    const el = editor(LIGHTS());
    el.levels.pick("kind");
    color(el, "#00FF00");
    expect(shown(el, "color")).toEqual(["#00FF00", "#00FF00", "#00FF00", undefined]);
    expect(stored(el).styles?.kinds?.["light"]).toMatchObject({ color: "#00FF00" });
    expect(owns(el)).toEqual([[], [], [], []]);
    const h = el.editorHost(el.currentPage()!);
    h.apply(addWatchTile(h.document, PAGE, { ...tile(5, "light.new"), gridRow: 8 }));
    expect(shown(el, "color")[4]).toBe("#00FF00");
    expect(owns(el)[4]).toEqual([]);
  });

  it("of the whole page reaches every kind, and the kind's own layer wins over it", () => {
    const el = editor(LIGHTS());
    el.levels.pick("kind");
    color(el, "#00FF00");
    el.selectedTileId = COFFEE;
    el.levels.settle();
    el.levels.pick("page");
    change(el, (d, i) => setWatchTileBorderStyle(d, PAGE, i, "line"));
    expect(shown(el, "borderStyle")).toEqual(["line", "line", "line", "line"]);
    expect(shown(el, "color")).toEqual(["#00FF00", "#00FF00", "#00FF00", undefined]);
    // The border's other keys go with it: it looks the same on every tile.
    expect(Object.keys(stored(el).styles!.page!).filter((k) => k.startsWith("border")).length).toBeGreaterThan(3);
  });

  it("puts what a control is on the kind and never on the page", () => {
    const el = editor(LIGHTS());
    el.levels.pick("kind");
    change(el, (d, i) => setWatchTileControl(d, PAGE, i, "slider"));
    expect(stored(el).styles?.kinds?.["light"]).toMatchObject({ tileControl: "slider" });
    const parts = (level: "kind" | "page") => { el.levels.pick(level); return pickedInspectorParts(host(el)).groups.flatMap((g) => g.parts); };
    expect(parts("kind")).toEqual(expect.arrayContaining(["control", "color", "border"]));
    expect(parts("page")).not.toContain("control");
    expect(parts("page")).not.toContain("tap");
    expect(parts("page")).toEqual(expect.arrayContaining(["ask", "color", "border"]));
    // A tile's own name, device and when it shows are never the kind's.
    for (const own of ["entity", "visibility"]) expect(parts("kind")).not.toContain(own);
    expect(LEVEL_HIDDEN_NOTE).toBe("Set on one tile at a time");
  });

  it("goes and comes back with undo, the level with it", () => {
    const el = editor(LIGHTS());
    el.levels.pick("kind");
    color(el, "#00FF00");
    el.levels.pick("tile");
    color(el, "#0000FF");
    el.undo();
    expect(shown(el, "color").slice(0, 2)).toEqual(["#00FF00", "#00FF00"]);
    el.undo();
    expect(shown(el, "color")[0]).toBeUndefined();
    expect(el.levels.now().level).toBe("kind");
  });
});

describe("Keep it", () => {
  function kept(): Editor {
    const el = editor(LIGHTS());
    color(el, "#FF0000");
    el.selectedTileId = HALL;
    el.levels.settle();
    el.levels.pick("kind");
    color(el, "#00FF00");
    return el;
  }

  it("is offered when a wider change took what a tile had of its own, and gives it back", () => {
    const el = kept();
    expect(shown(el, "color").slice(0, 3)).toEqual(["#00FF00", "#00FF00", "#00FF00"]);
    expect(el.stageToast).toMatchObject({ text: "Color changed on 3 tiles. Desk had its own", action: { label: "Keep it" } });
    el.stageToast!.action!.run();
    expect(shown(el, "color").slice(0, 3)).toEqual(["#FF0000", "#00FF00", "#00FF00"]);
    expect(owns(el)[0]).toContain("color");
    // Undo takes back the keeping, then the change.
    el.undo();
    expect(shown(el, "color")[0]).toBe("#00FF00");
    el.undo();
    expect(shown(el, "color").slice(0, 2)).toEqual(["#FF0000", undefined]);
  });

  it("is not offered when nothing was lost, nor after another edit", () => {
    const el = editor(LIGHTS());
    el.levels.pick("kind");
    color(el, "#00FF00");
    expect(el.stageToast).toBeUndefined();
    const other = kept();
    const run = other.stageToast!.action!.run;
    color(other, "#123456");
    run();
    expect(shown(other, "color")[0]).toBe("#123456");
  });
});

describe("the dots and Reset", () => {
  it("say what is set at the level, and one press follows the wider one again", () => {
    const el = editor(LIGHTS());
    el.levels.pick("kind");
    color(el, "#00FF00");
    expect(host(el).styles!.here(["color"])).toBe(true);
    el.levels.pick("tile");
    expect(host(el).styles!.here(["color"])).toBe(false);
    expect(host(el).styles!.follows(["color"])).toBe(true);
    color(el, "#FF0000");
    const styles = host(el).styles!;
    expect([styles.here(["color"]), styles.over(["color"])]).toEqual([true, "all lights"]);
    styles.back(["color"], (d) => d);
    expect(shown(el, "color")[0]).toBe("#00FF00");
    expect(owns(el)[0]).toEqual([]);
    expect(el.stageToast?.text).toBe("Follows all lights again");
  });

  it("Reset at a level clears that level alone, and leaves what a tap does", () => {
    const el = editor(LIGHTS());
    el.levels.pick("page");
    change(el, (d, i) => setWatchTileBorderStyle(d, PAGE, i, "line"));
    el.levels.pick("kind");
    color(el, "#00FF00");
    change(el, (d, i) => setWatchTileControl(d, PAGE, i, "slider"));
    expect(words(inspector(el))).toContain("Reset look");
    host(el).styles!.reset();
    // The color as Default writes it, on each of them, and no layer over it.
    expect(shown(el, "color")).not.toContain("#00FF00");
    expect(stored(el).styles?.kinds?.["light"]).toEqual({ tileControl: "slider" });
    expect(shown(el, "tileControl").slice(0, 3)).toEqual(["slider", "slider", "slider"]);
    expect(shown(el, "borderStyle")).toEqual(["line", "line", "line", "line"]);
  });
});

describe("a try", () => {
  it("draws every tile the level reaches, and is never in the draft or the undo", () => {
    const el = editor(LIGHTS());
    el.levels.pick("kind");
    const before = el.draft.document;
    const h = host(el);
    tryTileEdit(h, (d) => setWatchTileColor(d, PAGE, h.tileId, "#ABCDEF"));
    const tried = () => [DESK, HALL, KITCHEN, COFFEE].map((i) => watchTriedTile(el.uiState, i, h.document)?.color);
    expect(tried()).toEqual(["#ABCDEF", "#ABCDEF", "#ABCDEF", undefined]);
    expect(el.draft.document).toBe(before);
    expect(el.draft.canUndo).toBe(false);
    endTileTry(h);
    expect(tried()).toEqual([undefined, undefined, undefined, undefined]);
  });
});

describe("several picked tiles", () => {
  it("get a look made on the tile in hand, each as its own", () => {
    const el = editor(LIGHTS());
    el.setPick([DESK, HALL], DESK);
    el.levels.settle();
    const alone = host(el).alone!;
    expect(alone.picked).toBeUndefined();
    expect(alone.peers).toHaveLength(2);
    alone.apply(setWatchTileArrange(alone.document, PAGE, DESK, { v: 1, parts: { name: { spot: "tl" } } }));
    expect(shown(el, "arrange").map((a) => a !== undefined)).toEqual([true, true, false, false]);
    expect(owns(el).map((o) => o.includes("arrange"))).toEqual([true, true, false, false]);
    expect(words(inspector(el))).toContain("2 tiles");
  });

  it("on a wider level store it once, over what they had", () => {
    const el = editor(LIGHTS());
    el.setPick([DESK, HALL], DESK);
    el.levels.settle();
    color(el, "#FF0000");
    el.levels.pick("kind");
    color(el, "#00FF00");
    expect(shown(el, "color").slice(0, 3)).toEqual(["#00FF00", "#00FF00", "#00FF00"]);
    expect(owns(el).flat()).toEqual([]);
  });
});

describe("the settings on a wider level", () => {
  it("say which tiles they change, and hold nothing that is one tile's", () => {
    const el = editor(LIGHTS());
    el.levels.pick("kind");
    const text = flat(inspector(el));
    expect(words(inspector(el))).toContain("Changes all 3 lights: Desk, Hall, Kitchen");
    expect(words(inspector(el, "design"))).toContain("Solid");
    for (const gone of [`aria-label="Name"`, "pe-strip-dup", "pe-del-tile", `aria-label="Width"`, ">This tile</span>"]) expect(text, gone).not.toContain(gone);
    // A part that is one tile's own goes back to This tile when it is opened.
    expect(words(inspector(el, "shows"))).not.toContain("When it shows Always");
  });

  it("wear a green dot where the level is set and none for a tile's own look", () => {
    const el = editor([tile(1, "light.desk", { borderStyle: "line" }), tile(2, "light.hall"), tile(4, "switch.coffee")]);
    const dots = () => [...flat(inspector(el)).matchAll(/class="ts-dot ts-dot-btn( own)?" title=([^\n]*?) aria-label/g)].map((m) => `${m[1] === undefined ? "" : "own: "}${m[2]}`);
    // A look the tile came with is not the default, and nothing says it is only here.
    expect(dots()).toEqual(["Put border back to its default"]);
    el.levels.pick("kind");
    expect(dots()).toEqual([]);
    color(el, "#00FF00");
    expect(dots()).toEqual(["own: Set here. Click to put tile color back to its default"]);
    el.levels.pick("tile");
    expect(dots()).toEqual(["Put border back to its default"]);
    color(el, "#FF0000");
    expect(dots()).toEqual(["own: Set here. Click to follow all lights again", "Put border back to its default"]);
  });
});

describe("the parts of the settings", () => {
  it("cover every look a level can hold, so each has its dot", () => {
    // The rows of the tap and the hold have a button of their own for it.
    const covered = new Set(["tapDoes", "holdDoes", ...TILE_INSPECTOR_PARTS.flatMap(([part]) => [...partStyleKeys(part)])]);
    expect(Object.keys(PAGE_STYLE_KEYS).filter((key) => !covered.has(key))).toEqual([]);
  });
});

// ── what each tile gets by itself ───────────────────────────────────────

/** The `@change` of the smallest template with this text in it. */
function flip(root: unknown, text: string): (value?: string) => void {
  const all = (node: unknown): Tpl[] => (Array.isArray(node) ? node.flatMap(all) : isTpl(node) ? [node, ...node.values.flatMap(all)] : []);
  const found = all(root).flatMap((t) => {
    const at = t.strings.findIndex((s) => s.trimEnd().endsWith("@change="));
    return at >= 0 && flat(t).includes(text) ? [{ size: flat(t).length, run: t.values[at] as (e: unknown) => void }] : [];
  }).sort((a, b) => a.size - b.size)[0];
  if (found === undefined) throw new Error(`no switch ${text}`);
  return (value) => found.run({ target: { checked: true, value } });
}
const drawn = (el: Editor, build: string) => Object.defineProperty(el, "drawnOn", { value: () => [{ name: "Phone", kind: "iphone", ownerId: "a", appVersion: "3.3.0", appBuild: build, platform: "ios" }] });
const MIXED = () => [
  tile(1, "light.desk"), tile(2, "light.hall", { tileControl: "live", live: { face: "light" }, rowSpan: 6, gridRow: 0 }),
  tile(3, "climate.den", { tileControl: "steps", gridRow: 6 }), tile(4, "switch.coffee", { gridRow: 6 }),
];
const FILL = "Fill up to its level";
const reach: [string, (el: Editor) => void][] = [
  ["several picked", (el) => el.setPick([DESK, HALL, KITCHEN, COFFEE], DESK)],
  ["all lights", (el) => el.levels.pick("kind")],
  ["the whole page", (el) => el.levels.pick("page")],
];

describe("a switch for tiles of more than one design", () => {
  for (const [name, pick] of reach) {
    it(`fills only the plain ones: ${name}`, () => {
      const el = editor(MIXED());
      drawn(el, "11");
      pick(el);
      flip(inspector(el), FILL)();
      expect(shown(el, "tileControl")).toEqual(["slider", "live", "steps", undefined]);
      // Nothing is kept for the lights to come.
      expect(JSON.stringify(stored(el).styles ?? {})).not.toContain("slider");
      el.undo();
      expect(shown(el, "tileControl")).toEqual([undefined, "live", "steps", undefined]);
    });

    it(`gives each tile the slide that was picked: ${name}`, () => {
      const el = editor(MIXED());
      drawn(el, "11");
      pick(el);
      flip(inspector(el, "design"), ">Slide left or right<")("none");
      const slides = shown(el, "slide") as ({ side: string } | undefined)[];
      // The steps have no slide, and the switch is no light.
      expect(slides.map((s) => s?.side)).toEqual(["none", "none", undefined, name === "all lights" ? undefined : "none"]);
      expect(shown(el, "tileControl")).toEqual([undefined, "live", "steps", undefined]);
      expect(JSON.stringify(stored(el).styles ?? {})).not.toContain("slide");
      el.undo();
      expect(shown(el, "slide")).toEqual([undefined, undefined, undefined, undefined]);
    });
  }

  it("keeps a tap and a hold on the level, and puts them back in one step", () => {
    const el = editor(LIGHTS());
    drawn(el, "12");
    el.levels.pick("kind");
    flip(inspector(el), ">Tap<")("openControl");
    flip(inspector(el), ">Keep holding<")("none");
    expect(stored(el).styles?.kinds?.["light"]).toMatchObject({ tapDoes: { do: "openControl" }, singleTapAction: "openControl", holdDoes: { do: "none" } });
    expect(owns(el).flat()).toEqual([]);
    el.levels.pick("tile");
    flip(inspector(el), ">Tap<")("toggle");
    expect(shown(el, "tapDoes")).toEqual([undefined, { do: "openControl" }, { do: "openControl" }, undefined]);
    el.levels.pick("kind");
    expect(words(inspector(el))).toContain("Mixed");
  });
});

describe("the page's Look tab", () => {
  it("offers a tile with a look of its own to keep it, and takes the style off", () => {
    const el = editor([tile(1, "light.desk"), tile(2, "light.hall")], { dress: "neon" });
    change(el, (d, i) => setWatchTileArrange(d, PAGE, i, { v: 1, parts: { name: { spot: "tl" } } }));
    const before = JSON.stringify(shown(el, "arrange")[0]);
    (el as unknown as { moves: { look(look: string, also?: (d: WatchPagesDocument) => WatchPagesDocument): void } }).moves
      .look("big", (d) => ({ ...d, pages: (d.pages as WatchPage[]).map(({ dress: _dress, ...page }) => page) }) as unknown as WatchPagesDocument);
    expect(el.currentPage()!["dress"]).toBeUndefined();
    expect(JSON.stringify(shown(el, "arrange")[0])).not.toBe(before);
    expect(el.stageToast?.action?.label).toBe("Keep it");
    el.stageToast!.action!.run();
    expect(JSON.stringify(shown(el, "arrange")[0])).toBe(before);
  });
});
