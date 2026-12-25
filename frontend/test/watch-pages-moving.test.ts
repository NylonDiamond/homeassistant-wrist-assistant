// Moving tiles in the page editor, from the press to the edit: a tile dragged
// over the page and dropped, an edge pulled, several tiles together, the arrow
// keys and the size row, Add a tile, Duplicate and Delete, a full screen, the
// page bar's One screen, Tidy up and Look, the keys, and the pick an undo
// brings back. What a move does to the places is the rules' own
// (`page-moves.test.ts`, `watch-pages-page-moving.test.ts`).

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { HassLike, OwnerSummary, WatchConfigRecord } from "../src/ha-api.js";
import { libraryDraftKey } from "../src/library/item-mode.js";
import { DROP_REST_MS } from "../src/watch-pages/editor-gestures.js";
import { type TileSettingsHost, applyMoved } from "../src/watch-pages/editor-host.js";
import type { EditorMoves, StageToast } from "../src/watch-pages/editor-moves.js";
import { OPTION_KEY } from "../src/watch-pages/editor-shared.js";
import { fitsOnScreen } from "../src/watch-pages/fit-rows.js";
import { forgetWatchPagesDraft, takeWatchPagesRecord } from "../src/watch-pages/kept.js";
import { type WatchPage, type WatchPageTile, type WatchPagesDocument, tileGeometry, watchPageTiles } from "../src/watch-pages/model.js";
import { setWatchPageTitleStyle } from "../src/watch-pages/page-settings-model.js";
import "../src/watch-pages/page-editor.js";
import { type StageGrid, cellRectPx, rowTopPx, stageGrid, withFitRows } from "../src/watch-pages/stage.js";
import { editTile } from "../src/watch-pages/tile-settings-model.js";
import { WATCH_TILE_DEFAULTS, addWatchTile } from "../src/watch-pages/tile-new.js";

type Box = [col: number, row: number, colSpan: number, rowSpan: number];
type Mods = { altKey?: boolean; shiftKey?: boolean; metaKey?: boolean; ctrlKey?: boolean; code?: string };

const PAGE = "P-HALL";
const tile = (id: string, entityId: string, [gridCol, gridRow, colSpan, rowSpan]: Box, more: object = {}) => ({ id, entityId, customLabel: id, gridCol, gridRow, colSpan, rowSpan, ...more });
const documentOf = (items: unknown[], more: object = {}): WatchPagesDocument => ({ schemaVersion: 1, pages: [{ id: PAGE, name: "Hall", items, ...more }] }) as unknown as WatchPagesDocument;

/** Lamp and Fan side by side, Heat under them the whole width, Door last. */
const HALL = [
  tile("LAMP", "light.lamp", [0, 0, 6, 4]), tile("FAN", "fan.fan", [6, 0, 6, 4]),
  tile("HEAT", "climate.heat", [0, 4, 12, 4]), tile("DOOR", "lock.door", [0, 8, 6, 4]),
];

/** A new tile as Add a tile makes it, with its kind's plain size. */
const newTile = (id: string, entityId: string) => ({ id, entityId, ...WATCH_TILE_DEFAULTS.tile }) as unknown as WatchPageTile;

/** A template flattened to its markup, values in place. */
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

let editors = 0;

/** The editor on one page of `items`, on an iPhone unless told, with a screen
 * of the size it draws to point at, and a pointer that is never captured. */
function editor(items: unknown[] = HALL, more: object = {}, kind: "watch" | "iphone" = "iphone") {
  const document = documentOf(items, more);
  const owner = { owner_watch_id: `moving-${++editors}`, device_name: "Device", device_kind: kind, paired_iphone_name: null } as unknown as OwnerSummary;
  vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {}, requestAnimationFrame: () => 1, cancelAnimationFrame() {} });
  const Element = ((globalThis as { HTMLElement?: unknown }).HTMLElement ?? class {}) as new () => object;
  vi.stubGlobal("HTMLElement", Element);
  vi.stubGlobal("HTMLInputElement", (globalThis as { HTMLInputElement?: unknown }).HTMLInputElement ?? class extends Element {});
  vi.stubGlobal("document", { activeElement: null });
  const kept = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) });

  const el = new (customElements.get("wa-page-editor") as unknown as new () => Record<string, unknown>)();
  el.hass = { user: { is_admin: true }, states: {} } as unknown as HassLike;
  el.owners = [owner];
  const ref = { kind: "pages" as const, id: PAGE };
  el.libraryItem = ref;
  el.openedItem = ref;
  el.watchId = owner.owner_watch_id;
  el.record = { kind: "pages", revision: 4, hash: null, updated_at: new Date().toISOString(), updated_by: "panel", delivered_revision: 4, delivered_at: null, document } as unknown as WatchConfigRecord;
  el.leaveTile = () => undefined;
  el.renderRoot = { activeElement: null, querySelector: () => null, querySelectorAll: () => [] };
  el.tileButton = () => null;
  el.capture = () => undefined;
  el.phones = kind === "iphone";
  el.previewKind = kind;
  forgetWatchPagesDraft(libraryDraftKey(ref));
  takeWatchPagesRecord(libraryDraftKey(ref), document, 4);
  el.selectedPageId = PAGE;

  const call = (name: string, ...args: unknown[]) => (el[name] as (...a: unknown[]) => unknown).call(el, ...args);
  const drawBody = el.renderInspector;
  const body = () => {
    // The inspector asks the page for its focus; its size row is read apart.
    el.renderInspector = () => undefined;
    try { return flat(call("renderBody", [owner])); } finally { el.renderInspector = drawBody; }
  };
  body();
  const draft = () => el.draft as { document: WatchPagesDocument; canUndo: boolean; undo(): boolean };
  const page = () => (draft().document.pages as WatchPage[])[0]!;
  const boxes = (): Record<string, Box> => Object.fromEntries(watchPageTiles(page()).map((t) => { const g = tileGeometry(t); return [String(t.id), [g.col, g.row, g.colSpan, g.rowSpan] as Box]; }));

  /** The stage's grid as it was last drawn, its screen at 0, 0. */
  const grid = (): StageGrid => {
    const geom = (el.stageGeom as Record<string, { screen: { width: number }; topInset: number; sideInset: number; fit?: never }>)[kind]!;
    return withFitRows(stageGrid(geom.screen.width, geom.topInset, 1, geom.sideInset), geom.fit);
  };
  el.screenEl = () => ({ getBoundingClientRect: () => ({ left: 0, top: 0, width: (el.stageGeom as Record<string, { screen: { width: number } }>)[kind]!.screen.width, height: 800 }) });
  /** A point of the page, in cells, in the pixels of the screen. */
  const at = ([x, y]: readonly [number, number]) => {
    const g = grid();
    const row = Math.floor(y);
    return { clientX: g.left + x * g.step - g.spacing / 2, clientY: g.top + rowTopPx(g, row) + (y - row) * (rowTopPx(g, row + 1) - rowTopPx(g, row)) - g.spacing / 2 };
  };
  const event = (point: object, mods: Mods = {}) => ({
    button: 0, isPrimary: true, pointerId: 7, pointerType: "mouse", metaKey: false, ctrlKey: false, shiftKey: false, altKey: false,
    preventDefault() {}, stopPropagation() {}, ...point, ...mods,
  });
  const gestures = el.gestures as { onPointerMove(e: unknown): void; onPointerUp(e: unknown): void; onHandlePointerDown(e: unknown, h: string): void; hint(): string | undefined };
  /** Press a tile in its middle, or where told. */
  const press = (id: string, mods: Mods & { pointerType?: string } = {}) => {
    const [col, row, colSpan, rowSpan] = boxes()[id]!;
    const box = cellRectPx(grid(), { col, row, colSpan, rowSpan });
    call("onTilePointerDown", event({ ...at([col + colSpan / 2, row + rowSpan / 2]), currentTarget: { getBoundingClientRect: () => box } }, mods), id);
  };
  const pull = (handle: string, from: readonly [number, number]) => gestures.onHandlePointerDown(event({ ...at(from), currentTarget: null }), handle);
  const move = (to: readonly [number, number], mods: Mods = {}) => gestures.onPointerMove(event(at(to), mods));
  const rest = () => vi.advanceTimersByTime(DROP_REST_MS + 1);
  const up = (to: readonly [number, number], mods: Mods = {}) => gestures.onPointerUp(event(at(to), mods));
  const moves = el.moves as EditorMoves;
  const toast = () => el.stageToast as StageToast | undefined;
  const picked = () => (call("pickedIds") as string[]);
  const node = (...classes: string[]) => Object.assign(new Element(), { tagName: "DIV", dataset: {}, getAttribute: () => null, classList: { contains: (c: string) => classes.includes(c) } });
  /** A key from somewhere in the editor. True when the editor took it. */
  const key = (name: string, mods: Mods = {}, from: readonly object[] = [node("pe-screen")]) => {
    let took = false;
    call("onKeyDown", { key: name, code: "", defaultPrevented: false, altKey: false, shiftKey: false, metaKey: false, ctrlKey: false, ...mods,
      composedPath: () => [...from, el], preventDefault: () => { took = true; }, stopPropagation() {} });
    return took;
  };
  return { el, call, body, draft, page, boxes, press, pull, move, rest, up, gestures, moves, toast, picked, node, key, Element };
}

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("a tile dragged over the page", () => {
  it("shows the page as the drop would leave it once the pointer rests, then trades places in one undo step", () => {
    const e = editor();
    const before = e.draft().document;
    e.press("LAMP");
    expect(e.el.selectedTileId).toBe("LAMP");
    e.move([9, 2]);
    // Not at once: a tile carried across the page shuffles nothing it passes.
    expect(e.body()).not.toContain("Swap with");
    e.rest();
    const text = e.body();
    expect(text).toContain(`class="pe-ghost`);
    expect(flat((e.el.gestures as { renderOver(): unknown }).renderOver())).toMatch(/pe-carry[\s\S]*<div class="pe-tag" role="status">Swap with FAN<\/div>/);
    expect(text).toMatch(/class="pe-tile [^"]*\blifted\b[^"]*"\s+data-tile=LAMP/);
    // The page itself has not changed yet.
    expect(e.draft().document).toBe(before);
    e.up([9, 2]);
    expect(e.boxes()).toEqual({ LAMP: [6, 0, 6, 4], FAN: [0, 0, 6, 4], HEAT: [0, 4, 12, 4], DOOR: [0, 8, 6, 4] });
    expect(e.el.gesture).toBeUndefined();
    expect(e.el.selectedTileId).toBe("LAMP");
    expect(e.el.swallowTileClick).toBe(true);
    e.draft().undo();
    expect(e.draft().document).toBe(before);
    expect(e.draft().canUndo).toBe(false);
  });

  it("keeps a phone's settings down as a bar while a tile is carried and after, and a click brings them up", () => {
    const e = editor();
    e.el.narrow = true;
    e.press("LAMP");
    e.move([9, 2]);
    e.rest();
    expect(e.body()).toContain("pe-sheeted pe-peek");
    e.up([9, 2]);
    const text = e.body();
    expect(text).toContain("pe-peek");
    expect(text).toMatch(/class="pe-sheet-name">LAMP<\/b>[\s\S]*Edit<\/button>/);
    // A click on it opens them, though it is picked already.
    e.press("LAMP");
    e.up([9, 2]);
    expect(e.el.pressedSelected).toBe(false);
    e.call("clickTile", "LAMP", { shiftKey: false, metaKey: false, ctrlKey: false });
    expect(e.body()).not.toContain("pe-peek");
    // With them up, a drag takes them down again.
    e.press("LAMP");
    e.move([3, 2]);
    expect(e.body()).toContain("pe-peek");
  });

  it("draws the settings once as a tile is taken up, not at every step, and again after the drop", () => {
    const e = editor();
    let drawn = 0;
    const draw = () => {
      e.el.renderInspector = () => { drawn++; return undefined; };
      e.call("renderBody", [e.el.owners]);
      return drawn;
    };
    e.press("LAMP");
    expect(draw()).toBe(1);
    e.move([9, 2]);
    expect(draw()).toBe(2);
    e.rest();
    draw();
    e.move([3, 9]);
    e.rest();
    expect(draw()).toBe(2);
    e.up([3, 9]);
    expect(draw()).toBe(3);
  });

  it("lets go where the pointer is, not where it last rested", () => {
    const e = editor();
    e.press("LAMP");
    e.move([9, 2]);
    e.rest();
    e.move([6, 12]);
    e.up([6, 12]);
    expect(e.boxes().FAN![1]).toBe(0);
    expect(e.boxes().LAMP![1]).toBeGreaterThanOrEqual(8);
  });

  /** Door, four wide on a row of its own, held over Lamp, six wide. */
  const uneven = () => {
    const e = editor([HALL[0]!, HALL[1]!, tile("DOOR", "lock.door", [0, 4, 4, 3])]);
    e.press("DOOR");
    e.move([3, 2]);
    e.rest();
    return e;
  };

  it("trades sizes with the places, and offers to keep them after the drop", () => {
    const e = uneven();
    expect(e.gestures.hint()).toBe(`Hold ${OPTION_KEY} to keep both sizes`);
    e.up([3, 2]);
    expect(e.boxes()).toMatchObject({ DOOR: [0, 0, 6, 4], LAMP: [0, 4, 4, 3] });
    expect(e.toast()).toMatchObject({ text: "They took each other's size", action: { label: "Keep sizes" } });
    e.toast()!.action!.run();
    expect(e.boxes().DOOR!.slice(2)).toEqual([4, 3]);
    expect(e.boxes().LAMP!.slice(2)).toEqual([6, 4]);
    // The line goes with the next change.
    expect(e.toast()).toBeUndefined();
  });

  it("keeps both sizes with Option held, from the press of the key, not the next move", () => {
    const e = uneven();
    (e.gestures as unknown as { onOptionKey(e: unknown): void }).onOptionKey({ key: "Alt", type: "keydown", preventDefault() {} });
    expect(e.gestures.hint()).toBeUndefined();
    e.up([3, 2]);
    expect(e.boxes().DOOR!.slice(2)).toEqual([4, 3]);
    expect(e.boxes().LAMP!.slice(2)).toEqual([6, 4]);
    expect(e.toast()).toBeUndefined();
  });

  it("goes between two rows, beside a tile, and into a gap", () => {
    const line = editor();
    line.press("DOOR");
    line.move([6, 4]);
    line.rest();
    expect((line.el.gesture as { shownWords: string }).shownWords).toBe("A row of its own");
    line.up([6, 4]);
    expect(line.boxes().DOOR![1]).toBe(4);
    expect(line.boxes().HEAT![1]).toBeGreaterThan(4);

    const beside = editor();
    beside.press("DOOR");
    beside.move([0.3, 6]);
    beside.rest();
    expect((beside.el.gesture as { shownWords: string }).shownWords).toBe("Sit beside it");
    beside.up([0.3, 6]);
    expect(beside.boxes().DOOR![1]).toBe(beside.boxes().HEAT![1]);

    const gap = editor();
    gap.press("DOOR");
    gap.move([9, 10]);
    gap.rest();
    expect((gap.el.gesture as { shownWords: string }).shownWords).toBe("Put it here");
    gap.up([9, 10]);
    expect(gap.boxes().DOOR).toEqual([6, 8, 6, 4]);
  });

  it("changes nothing dropped back where it was, after a tap, or on Escape", () => {
    const e = editor();
    const before = e.draft().document;
    e.press("LAMP");
    e.move([9, 2]);
    e.move([3.1, 2.1]);
    e.up([3.1, 2.1]);
    expect(e.draft().document).toBe(before);
    e.press("LAMP");
    e.up([3, 2]);
    expect(e.el.swallowTileClick).toBe(false);
    e.press("LAMP");
    e.move([9, 2]);
    e.rest();
    expect(e.key("Escape")).toBe(true);
    expect(e.el.gesture).toBeUndefined();
    expect(e.el.selectedTileId).toBe("LAMP");
    expect(e.draft().document).toBe(before);
    expect(e.draft().canUndo).toBe(false);
  });

  it("starts for a finger on the picked tile alone: elsewhere it scrolls", () => {
    const e = editor();
    e.press("LAMP", { pointerType: "touch" });
    expect(e.el.gesture).toBeUndefined();
    e.call("selectTile", "LAMP");
    e.press("LAMP", { pointerType: "touch" });
    expect(e.el.gesture).toBeDefined();
    // No keyboard, no words about a key.
    e.move([6, 6]);
    e.rest();
    expect(e.gestures.hint()).toBeUndefined();
  });

  it("takes along a change that comes in under it, and stops when its own tile is gone", () => {
    const e = editor();
    e.press("LAMP");
    e.move([9, 2]);
    e.rest();
    // Fan goes, on another device: the same drop is now a free place.
    e.call("edit", documentOf([HALL[0]!, HALL[2]!, HALL[3]!]));
    e.up([9, 2]);
    expect(e.boxes().LAMP).toEqual([6, 0, 6, 4]);
    e.press("LAMP");
    e.move([3, 2]);
    e.call("edit", documentOf([HALL[2]!, HALL[3]!]));
    e.move([3, 3]);
    expect(e.el.gesture).toBeUndefined();
    expect(e.el.note).toMatchObject({ kind: "warn", text: expect.stringContaining("changed while you were dragging") });
  });

  it("moves a group as one block, a header on its own row, and a tile with no id not at all", () => {
    const grouped = editor([tile("A", "light.a", [0, 0, 6, 4], { groupId: "G" }), tile("B", "light.b", [6, 0, 6, 4], { groupId: "G" }), tile("C", "light.c", [0, 4, 12, 4])],
      { groups: [{ id: "G" }] });
    grouped.press("A");
    grouped.move([6, 8]);
    grouped.up([6, 8]);
    const at = grouped.boxes();
    expect(at.C![1]).toBe(0);
    expect(at.A).toEqual([0, 4, 6, 4]);
    expect(at.B).toEqual([6, 4, 6, 4]);
    expect(watchPageTiles(grouped.page()).map((t) => t.groupId)).toEqual(["G", "G", undefined]);

    const headed = editor([tile("H", "divider.1", [0, 0, 12, 2]), tile("A", "light.a", [0, 2, 12, 4])]);
    headed.press("H");
    headed.move([6, 6]);
    headed.up([6, 6]);
    expect(headed.boxes().H).toEqual([0, 4, 12, 2]);
    // It is as wide as the page: no handles.
    expect(headed.body()).not.toContain("pe-handle");
  });
});

describe("an edge pulled", () => {
  it("shows the size at the pointer and makes the neighbor give way, in one undo step", () => {
    const e = editor();
    e.call("selectTile", "LAMP");
    e.pull("right", [6, 2]);
    e.move([8, 2]);
    expect((e.el.gesture as { shownWords: string }).shownWords).toBe("8 of 12");
    expect(e.gestures.hint()).toBe(`Hold ${OPTION_KEY} to change only this tile`);
    expect(e.body()).toMatch(/class="pe-tile [^"]*\bpulled\b[^"]*"\s+data-tile=LAMP/);
    e.up([8, 2]);
    expect(e.boxes()).toMatchObject({ LAMP: [0, 0, 8, 4], FAN: [8, 0, 4, 4], HEAT: [0, 4, 12, 4] });
    e.draft().undo();
    expect(e.boxes()).toMatchObject({ LAMP: [0, 0, 6, 4], FAN: [6, 0, 6, 4] });
    expect(e.draft().canUndo).toBe(false);
  });

  it("pulls every side and the corner", () => {
    const sides: [string, string, [number, number], [number, number], (b: Record<string, Box>) => unknown, unknown][] = [
      ["FAN", "left", [6, 2], [4, 2], (b) => [b.FAN, b.LAMP], [[4, 0, 8, 4], [0, 0, 4, 4]]],
      ["DOOR", "bottom", [3, 12], [3, 14], (b) => b.DOOR, [0, 8, 6, 6]],
      ["DOOR", "bottomRight", [6, 12], [12, 13], (b) => b.DOOR, [0, 8, 12, 5]],
    ];
    for (const [id, handle, from, to, read, want] of sides) {
      const e = editor();
      e.call("selectTile", id);
      e.pull(handle, from);
      e.move(to);
      e.up(to);
      expect(read(e.boxes()), handle).toEqual(want);
    }
    const top = editor();
    top.call("selectTile", "HEAT");
    top.pull("top", [6, 4]);
    top.move([6, 3]);
    top.up([6, 3]);
    expect(top.boxes().HEAT![3]).toBe(5);
  });

  it("changes only its own tile with Option", () => {
    const e = editor();
    e.call("selectTile", "LAMP");
    e.pull("right", [6, 2]);
    e.move([8, 2], { altKey: true });
    expect(e.gestures.hint()).toBeUndefined();
    e.up([8, 2], { altKey: true });
    expect(e.boxes().LAMP!.slice(2)).toEqual([8, 4]);
    expect(e.boxes().FAN!.slice(2)).toEqual([6, 4]);
  });
});

describe("several picked tiles", () => {
  const pair = () => {
    const e = editor();
    e.call("setPick", ["LAMP", "FAN"], "LAMP");
    return e;
  };

  it("are carried by any one of them, a count on the one held, and stay picked", () => {
    const e = pair();
    e.press("FAN");
    expect(e.picked()).toEqual(["LAMP", "FAN"]);
    e.move([9, 7]);
    e.rest();
    const text = e.body();
    expect(flat((e.el.gestures as { renderOver(): unknown }).renderOver())).toMatch(/<b class="pe-carry-n">2<\/b>[\s\S]*Move 2 tiles here/);
    expect(text.match(/class="pe-tile [^"]*\blifted\b/g)).toHaveLength(2);
    e.up([9, 7]);
    const now = e.boxes();
    expect(now.HEAT![1]).toBe(0);
    expect([now.LAMP, now.FAN]).toEqual([[0, 4, 6, 4], [6, 4, 6, 4]]);
    expect(e.picked()).toEqual(["LAMP", "FAN"]);
    expect(e.el.selectedTileId).toBe("FAN");
    e.draft().undo();
    expect(e.boxes()).toMatchObject({ LAMP: [0, 0, 6, 4], HEAT: [0, 4, 12, 4] });
    expect(e.draft().canUndo).toBe(false);
  });

  it("collapse to the tile a plain press outside the pick takes, which is carried alone", () => {
    const e = pair();
    e.press("DOOR");
    expect(e.picked()).toEqual(["DOOR"]);
    expect((e.el.gesture as { ids: string[] }).ids).toEqual(["DOOR"]);
  });

  it("start a drag for a finger on one of them, not on another tile", () => {
    const e = pair();
    e.press("DOOR", { pointerType: "touch" });
    expect(e.el.gesture).toBeUndefined();
    e.press("LAMP", { pointerType: "touch" });
    expect((e.el.gesture as { ids: string[] }).ids).toEqual(["LAMP", "FAN"]);
  });

  it("grow together, or say that the row is full", () => {
    const e = pair();
    e.moves.size({ rows: 1, by: true });
    expect([e.boxes().LAMP![3], e.boxes().FAN![3]]).toEqual([5, 5]);
    const before = e.draft().document;
    e.moves.size({ cols: 1, by: true });
    expect(e.draft().document).toBe(before);
    expect(e.toast()?.text).toBe("This row is full");
  });
});

describe("the arrow keys and the size row", () => {
  it("move the picked tile with an arrow and size it with Shift, each one undo step", () => {
    const e = editor();
    e.call("selectTile", "LAMP");
    expect(e.key("ArrowRight")).toBe(true);
    expect(e.boxes()).toMatchObject({ LAMP: [6, 0, 6, 4], FAN: [0, 0, 6, 4] });
    e.draft().undo();
    e.key("ArrowDown", { shiftKey: true });
    expect(e.boxes().LAMP![3]).toBe(5);
    e.draft().undo();
    e.key("ArrowLeft", { shiftKey: true });
    expect(e.boxes().LAMP![2]).toBe(5);
    // A step with nowhere to go is still the editor's: the page never scrolls.
    e.draft().undo();
    const before = e.draft().document;
    expect(e.key("ArrowLeft")).toBe(true);
    expect(e.draft().document).toBe(before);
  });

  it("read the width and height of the tile, or of the edge being pulled, and take a typed number", () => {
    const e = editor();
    e.call("selectTile", "LAMP");
    const row = () => flat(e.call("renderSizeRow", e.page(), e.picked()));
    expect(row()).toMatch(/aria-label=Width[\s\S]*aria-label=Height/);
    e.moves.size({ cols: 9 });
    expect(e.boxes()).toMatchObject({ LAMP: [0, 0, 9, 4], FAN: [9, 0, 3, 4] });
    // Two of different sizes: Mixed, each button one step for both.
    e.call("setPick", ["LAMP", "FAN"], "LAMP");
    expect(row()).toContain("placeholder=Mixed");
    // A header is always the page's width.
    const headed = editor([tile("H", "divider.1", [0, 0, 12, 2])]);
    headed.call("selectTile", "H");
    expect(flat(headed.call("renderSizeRow", headed.page(), ["H"])).match(/\?disabled=true/g)).toHaveLength(3);
  });
});

describe("Delete, Duplicate and Add a tile", () => {
  it("closes up behind a deleted tile, picks the nearest, and offers Undo, which brings the pick back", () => {
    const e = editor();
    e.call("selectTile", "FAN");
    expect(e.key("Backspace")).toBe(true);
    // Its row mate takes the width.
    expect(e.boxes()).toEqual({ LAMP: [0, 0, 12, 4], HEAT: [0, 4, 12, 4], DOOR: [0, 8, 6, 4] });
    expect(e.el.selectedTileId).not.toBe("FAN");
    expect(e.picked()).toHaveLength(1);
    expect(e.toast()).toMatchObject({ text: "FAN removed", action: { label: "Undo" } });
    e.toast()!.action!.run();
    expect(e.boxes()).toMatchObject({ LAMP: [0, 0, 6, 4], FAN: [6, 0, 6, 4] });
    expect(e.el.selectedTileId).toBe("FAN");
    // Forward again, and the pick is the one that was left then.
    e.call("redo");
    expect(e.boxes().FAN).toBeUndefined();
    expect(e.el.selectedTileId).not.toBe("FAN");
  });

  it("keeps the line at the foot long enough to press, and shorter with no button", () => {
    const e = editor();
    e.call("selectTile", "FAN");
    e.call("deleteTile");
    vi.advanceTimersByTime(8000);
    expect(e.toast()).toBeDefined();
    vi.advanceTimersByTime(2000);
    expect(e.toast()).toBeUndefined();
    e.moves.toast("Said");
    vi.advanceTimersByTime(3000);
    expect(e.toast()).toBeUndefined();
  });

  it("copies a designer tile and a spacer beside themselves with Cmd+D, the size they are, out of any group", () => {
    const e = editor([tile("GAP", "spacer.5A17E000-0000-4000-8000-0000000000AA", [0, 0, 6, 2]), tile("LAMP", "light.lamp", [0, 2, 12, 4])]);
    e.call("selectTile", "GAP");
    expect(e.key("d", { metaKey: true })).toBe(true);
    const ids = watchPageTiles(e.page()).map((t) => String(t.id));
    expect(ids).toHaveLength(3);
    const copy = ids[2]!;
    expect(e.el.selectedTileId).toBe(copy);
    expect(e.boxes()[copy]!.slice(2)).toEqual([6, 2]);
    expect(e.toast()?.text).toContain("duplicated");
  });

  it("copies a device's tile with its look and settings under an id of its own, and picks, moves and undoes it by that id", () => {
    const look = { color: "#112233", icon: "lamp.desk", dimWhenOff: true, tileControl: "slider", groupId: "G" };
    const e = editor([tile("LAMP", "light.lamp", [0, 0, 6, 4], look), HALL[2]!]);
    e.call("selectTile", "LAMP");
    const page = () => e.call("currentPage") as WatchPage;
    expect(e.call("duplicateRefusal", page(), watchPageTiles(page())[0])).toBeUndefined();
    const before = e.draft().document;
    expect(e.key("d", { metaKey: true })).toBe(true);
    const [lamp, , copy] = watchPageTiles(e.page());
    const { groupId: _group, ...kept } = look;
    expect(copy).toMatchObject({ entityId: "light.lamp", customLabel: "LAMP", ...kept });
    expect(copy).not.toHaveProperty("groupId");
    expect(copy!.id).not.toBe("LAMP");
    const id = String(copy!.id);
    expect(e.picked()).toEqual([id]);
    expect(e.toast()?.text).toBe("LAMP duplicated");
    // The look of one is its own.
    e.call("edit", editTile(e.draft().document, PAGE, id, (t) => ({ ...t, color: "#445566" })));
    expect(watchPageTiles(e.page()).map((t) => t.color)).toEqual(["#112233", undefined, "#445566"]);
    expect(watchPageTiles(e.page())[0]).toBe(lamp);
    // Delete takes the picked one, not the first of its device.
    expect(e.key("Backspace")).toBe(true);
    expect(watchPageTiles(e.page()).map((t) => t.id)).toEqual(["LAMP", "HEAT"]);
    while (e.draft().canUndo) e.call("undo");
    expect(e.draft().document).toBe(before);
  });

  it("copies several devices at once, and leaves one a page holds once", () => {
    const e = editor([...HALL.slice(0, 2), tile("HUSH", "house.hush", [0, 4, 6, 4])]);
    e.call("setPick", ["LAMP", "FAN", "HUSH"], "LAMP");
    e.call("duplicateTile");
    expect(watchPageTiles(e.page()).map((t) => t.entityId)).toEqual(["light.lamp", "fan.fan", "house.hush", "light.lamp", "fan.fan"]);
    expect(e.toast()?.text).toBe("2 tiles duplicated");
    e.call("selectTile", "HUSH");
    const before = e.draft().document;
    e.key("d", { metaKey: true });
    expect(e.draft().document).toBe(before);
    expect(e.toast()?.text).toBe("A page holds this tile once only.");
  });

  it("puts a tile added from a dashed spot in that spot, and the next one where it fits", () => {
    const e = editor([HALL[0]!, HALL[2]!]);
    const add = (id: string, entityId: string) => {
      const before = e.draft().document;
      return e.moves.applyAdd(addWatchTile(before, PAGE, newTile(id, entityId)), (next, options) => e.call("edit", next, options) as boolean);
    };
    e.call("openAddTile", { place: { col: 6, row: 0, colSpan: 6, rowSpan: 4 } });
    expect(add("NEW", "switch.new")).toBe(true);
    expect(e.boxes()).toEqual({ LAMP: [0, 0, 6, 4], HEAT: [0, 4, 12, 4], NEW: [6, 0, 6, 4] });
    add("NEXT", "switch.next");
    expect(e.boxes().NEW![1]).toBe(0);
    expect(Object.keys(e.boxes())).toHaveLength(4);
  });
});

describe("a full screen", () => {
  /** One screen, filled to its foot. */
  const full = () => {
    const e = editor(HALL, { fitToScreen: true });
    e.moves.fill();
    return e;
  };

  it("says so for a tile that wants more room, and Make it scroll makes it, in one step", () => {
    const e = full();
    const before = e.draft().document;
    e.call("selectTile", "HEAT");
    const was = e.boxes().HEAT!;
    e.pull("bottom", [6, was[1] + was[3]]);
    const to = [6, was[1] + was[3] + 40] as const;
    e.move(to);
    expect((e.el.gesture as { shownWords: string }).shownWords).toBe("This screen is full");
    e.up(to);
    expect(e.toast()).toMatchObject({ text: "This screen is full", action: { label: "Make it scroll" } });
    expect(fitsOnScreen(e.page(), "iphone")).toBe(true);
    // It grew as far as the others could give way.
    const part = e.draft().document;
    const run = e.toast()!.action!.run;
    run();
    expect(fitsOnScreen(e.page(), "iphone")).toBe(false);
    expect(e.boxes().HEAT![3]).toBeGreaterThan(was[3] + 30);
    // The page is another than the one it spoke of: the button does nothing.
    const scrolled = e.draft().document;
    run();
    expect(e.draft().document).toBe(scrolled);
    e.draft().undo();
    expect(e.draft().document).toBe(part);
    e.draft().undo();
    expect(e.draft().document).toBe(before);
  });

  it("holds a size asked for in the settings too: the tile grows as far as there is room, and may scroll", () => {
    const e = full();
    const foot = () => Math.max(...Object.values(e.boxes()).map((b) => b[1] + b[3]));
    const rows = e.moves.movePage(e.page()).rows;
    const before = e.draft().document;
    const host = e.call("tileSettingsHost", e.page(), watchPageTiles(e.page())[0]) as TileSettingsHost;
    const keyed = editTile(host.document, PAGE, "LAMP", (t) => ({ ...t, cameraAspectRatio: 1.5 }));
    expect(applyMoved(host, keyed, { sizes: [{ id: "LAMP", cols: 12, rows: 30 }] })).toBe(true);
    expect(foot()).toBe(rows);
    expect(watchPageTiles(e.page())[0]!.cameraAspectRatio).toBe(1.5);
    expect(e.toast()).toMatchObject({ text: "This screen is full", action: { label: "Make it scroll" } });
    e.toast()!.action!.run();
    expect(e.boxes().LAMP!.slice(2)).toEqual([12, 30]);
    expect(watchPageTiles(e.page())[0]!.cameraAspectRatio).toBe(1.5);
    // The setting and its size are one step, the page that scrolls another.
    e.draft().undo();
    e.draft().undo();
    expect(e.draft().document).toBe(before);
  });

  it("adds nothing until it may scroll, then adds and picks the tile", () => {
    const e = editor([tile("A", "light.a", [0, 0, 12, 2])], { watchFitToScreen: true }, "watch");
    for (let i = 0; i < 40 && e.toast()?.text !== "This screen is full"; i++) {
      const d = e.draft().document;
      e.moves.applyAdd(addWatchTile(d, PAGE, newTile(`N${i}`, `climate.n${i}`)), (next) => e.call("edit", next) as boolean);
    }
    const count = watchPageTiles(e.page()).length;
    expect(e.toast()).toMatchObject({ text: "This screen is full", action: { label: "Make it scroll" } });
    e.toast()!.action!.run();
    expect(watchPageTiles(e.page())).toHaveLength(count + 1);
    expect(fitsOnScreen(e.page(), "watch")).toBe(false);
    expect(e.el.selectedTileId).toBe(`N${count - 1}`);
  });
});

describe("the page bar", () => {
  it("turns One screen on with the tiles giving rows until they fit, in one step, and Scrolls off again", () => {
    const e = editor([...HALL, ...Array.from({ length: 6 }, (_, i) => tile(`T${i}`, `switch.t${i}`, [0, 12 + i * 4, 12, 4]))]);
    const before = e.draft().document;
    const end = () => Math.max(...Object.values(e.boxes()).map((b) => b[1] + b[3]));
    const was = end();
    e.moves.oneScreen(true);
    expect(fitsOnScreen(e.page(), "iphone")).toBe(true);
    expect(end()).toBeLessThan(was);
    e.draft().undo();
    expect(e.draft().document).toBe(before);
    e.moves.oneScreen(true);
    e.moves.oneScreen(false);
    expect(fitsOnScreen(e.page(), "iphone")).toBe(false);
    // Pressing the one it is already makes no step.
    const now = e.draft().document;
    e.moves.oneScreen(false);
    expect(e.draft().document).toBe(now);
  });

  it("fits a full screen again when a title takes a row from it, in the same step, and fills it when the title goes", () => {
    const e = editor([...HALL.slice(0, 3), tile("DOOR", "lock.door", [0, 8, 12, 4]), tile("A", "light.a", [0, 12, 12, 5]), tile("B", "light.b", [0, 17, 12, 5])], { fitToScreen: true });
    const before = e.draft().document;
    const end = () => Math.max(...Object.values(e.boxes()).map((b) => b[1] + b[3]));
    const rows = () => e.moves.movePage(e.page()).rows;
    const full = rows();
    expect(end()).toBe(full);
    const title = (style: string) => {
      const was = e.draft().document;
      e.call("edit", e.moves.keepScreen(was, setWatchPageTitleStyle(was, PAGE, style)));
    };
    title("pill");
    expect(rows()).toBeLessThan(full);
    expect(end()).toBe(rows());
    title("none");
    expect(end()).toBe(full);
    e.draft().undo();
    e.draft().undo();
    expect(e.draft().document).toBe(before);
  });

  it("leaves a page with too much on it as it is, and offers to shrink it", () => {
    const e = editor(Array.from({ length: 60 }, (_, i) => tile(`T${i}`, `switch.t${i}`, [0, i * 4, 12, 4])));
    const was = e.boxes();
    e.moves.oneScreen(true);
    expect(fitsOnScreen(e.page(), "iphone")).toBe(false);
    expect(e.toast()).toMatchObject({ text: "This is too much for one screen", action: { label: "Shrink it" } });
    e.toast()!.action!.run();
    expect(fitsOnScreen(e.page(), "iphone")).toBe(true);
    expect(e.boxes()).toEqual(was);
  });

  it("tidies only when asked, in one step, and says when there is nothing to tidy", () => {
    const messy = editor([tile("A", "light.a", [0, 0, 5, 4]), tile("B", "light.b", [0, 7, 12, 4])]);
    messy.moves.tidy();
    const now = messy.boxes();
    expect(now.B![1]).toBe(now.A![1] + now.A![3]);
    expect(now.A![2]).toBe(12);
    expect(messy.toast()).toBeUndefined();
    messy.moves.tidy();
    expect(messy.toast()?.text).toBe("Already tidy");
  });

  it("shows its looks as this page would be in each, keeps one with a press, and offers Color only where the page has it", () => {
    const e = editor();
    e.el.pageTray = "look";
    const text = flat(e.call("renderPageBar", e.page(), []));
    expect([...text.matchAll(/data-look=(\w+) aria-checked=(\w+)/g)].map((m) => [m[1], m[2]])).toEqual([["standard", "true"], ["cards", "false"], ["big", "false"], ["glow", "false"], ["calm", "false"]]);
    e.moves.look("color");
    expect(e.page().useGradientColors).toBe(true);
    expect(flat(e.call("renderPageBar", e.page(), []))).toContain(`<span class="pb-l">Look</span><span class="pb-v">Color</span>`);
    expect([...flat(e.call("renderPageBar", e.page(), [])).matchAll(/data-look=(\w+) aria-checked=(\w+)/g)].map((m) => [m[1], m[2]])).toEqual([["standard", "false"], ["cards", "false"], ["big", "false"], ["glow", "false"], ["color", "true"], ["calm", "false"]]);
    e.draft().undo();
    expect(e.draft().canUndo).toBe(false);
  });

  it("has no Look, One screen or Tidy up on a page that fills itself", () => {
    const e = editor([], { dynamicConfig: { rules: [] } });
    const text = flat(e.call("renderPageBar", e.page(), []));
    expect(text).not.toContain("data-tray=look");
    expect(text).not.toContain("Tidy up");
    expect(text).toContain("data-tray=more");
  });
});

describe("the keys", () => {
  it("copy a look with Option+Cmd+C and paste it on the picked tiles with Option+Cmd+V, by the key's place on the keyboard", () => {
    const e = editor([tile("LAMP", "light.lamp", [0, 0, 6, 4], { backgroundPattern: "dots" }), HALL[1]!, HALL[2]!]);
    e.call("selectTile", "FAN");
    e.key("√", { altKey: true, metaKey: true, code: "KeyV" });
    expect(e.toast()?.text).toBe("Copy a tile's look first");
    e.call("selectTile", "LAMP");
    expect(e.key("ç", { altKey: true, metaKey: true, code: "KeyC" })).toBe(true);
    e.call("setPick", ["FAN", "HEAT"], "FAN");
    expect(e.key("√", { altKey: true, metaKey: true, code: "KeyV" })).toBe(true);
    const [lamp, fan, heat] = watchPageTiles(e.page());
    expect([lamp, fan, heat].map((t) => t!.backgroundPattern)).toEqual(["dots", "dots", "dots"]);
    expect([fan!.entityId, fan!.customLabel, fan!.gridCol]).toEqual(["fan.fan", "FAN", 6]);
    e.draft().undo();
    expect(watchPageTiles(e.page())[1]!.backgroundPattern).toBeUndefined();
    expect(e.draft().canUndo).toBe(false);
  });

  it("go to the picked tile after a press in its settings, but not from a slider, a menu or a list there", () => {
    const e = editor();
    e.call("selectTile", "LAMP");
    const inspector = e.node("inspector");
    vi.stubGlobal("document", { activeElement: inspector });
    const before = e.draft().document;
    for (const own of [
      Object.assign(e.node(), { tagName: "SELECT" }),
      Object.assign(e.node(), { tagName: "INPUT", type: "range" }),
      Object.assign(e.node(), { getAttribute: (a: string) => (a === "role" ? "listbox" : null) }),
      Object.assign(e.node(), { dataset: { ownKeys: "" } }),
    ]) {
      expect(e.key("ArrowRight", {}, [own, inspector])).toBe(false);
      expect(e.key("Delete", {}, [own, inspector])).toBe(false);
    }
    expect(e.draft().document).toBe(before);
    expect(e.key("ArrowRight", {}, [Object.assign(e.node(), { tagName: "BUTTON" }), inspector])).toBe(true);
    expect(e.boxes().LAMP).toEqual([6, 0, 6, 4]);
  });

  it("step out one thing at a time with Escape: the tray, Add a tile, the pick of several, the settings, the tile", () => {
    const e = editor();
    e.call("setPick", ["LAMP", "FAN"], "LAMP");
    e.el.addTileOpen = true;
    e.el.pageTray = "look";
    expect(e.key("Escape")).toBe(true);
    expect(e.el.pageTray).toBeUndefined();
    expect(e.key("Escape")).toBe(true);
    expect(e.el.addTileOpen).toBe(false);
    expect(e.key("Escape")).toBe(true);
    expect(e.picked()).toEqual(["LAMP"]);
    // From the settings, first back to the tile.
    expect(e.key("Escape", {}, [e.node("inspector")])).toBe(true);
    expect(e.picked()).toEqual(["LAMP"]);
    expect(e.key("Escape")).toBe(true);
    expect(e.picked()).toEqual([]);
    expect(e.key("Escape")).toBe(false);
  });

  it("undo with Cmd+Z from Add a tile's search while it is empty, and leave a typed search its own", () => {
    const e = editor();
    e.call("selectTile", "DOOR");
    e.call("deleteTile");
    const Input = (globalThis as unknown as { HTMLInputElement: new () => object }).HTMLInputElement;
    const search = Object.assign(new Input(), { tagName: "INPUT", type: "text", id: "at-search", value: "lam", isContentEditable: false, dataset: {}, getAttribute: () => null, classList: { contains: () => false } });
    expect(e.key("z", { metaKey: true }, [search])).toBe(false);
    expect(e.boxes().DOOR).toBeUndefined();
    search.value = "";
    expect(e.key("z", { metaKey: true }, [search])).toBe(true);
    expect(e.boxes().DOOR).toEqual([0, 8, 6, 4]);
    expect(e.el.selectedTileId).toBe("DOOR");
  });
});

// ── the list of Add a tile ───────────────────────────────────────────────

/** A template and what its guards hold, flattened, with the handlers in it. */
interface Drawn { text: string; on: { event: string; at: number; run: (e?: unknown) => void }[] }
function drawn(v: unknown, out: Drawn = { text: "", on: [] }): Drawn {
  if (Array.isArray(v)) for (const x of v) drawn(x, out);
  else if (v !== null && typeof v === "object" && "strings" in v && "values" in v) {
    const r = v as { strings: readonly string[]; values: unknown[] };
    r.strings.forEach((s, i) => {
      out.text += s;
      const value = r.values[i];
      const event = /@([a-z]+)=$/.exec(s)?.[1];
      if (event !== undefined && typeof value === "function") out.on.push({ event, at: out.text.length, run: value as () => void });
      else if (i < r.values.length) drawn(value, out);
    });
  } else if (v !== null && typeof v === "object" && "_$litDirective$" in v) {
    const draw = (v as unknown as { values: unknown[] }).values[1];
    if (typeof draw === "function") drawn((draw as () => unknown)(), out);
  } else if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") out.text += String(v);
  return out;
}

const state = (entity_id: string, friendly_name: string, value = "on") => ({ entity_id, state: value, attributes: { friendly_name }, last_changed: "", last_updated: "" });
const HOUSE = {
  user: { is_admin: true },
  floors: { down: { floor_id: "down", name: "Downstairs" } },
  areas: { hall: { area_id: "hall", name: "Hall", floor_id: "down" }, kitchen: { area_id: "kitchen", name: "Kitchen", floor_id: "down" } },
  devices: {},
  entities: Object.fromEntries([["light.new", "hall"], ["cover.shade", "hall"], ["light.spot", "kitchen"], ["light.fan_light", "kitchen"], ["sensor.far", "kitchen"]]
    .map(([entity_id, area_id]) => [entity_id, { entity_id, area_id }])),
  states: Object.fromEntries([
    state("light.lamp", "Lamp"), state("light.new", "New Light"), state("cover.shade", "Shade", "open"), state("light.spot", "Spot"),
    state("light.fan_light", "FAN"), state("sensor.far", "Far", "unavailable"),
  ].map((s) => [s.entity_id, s])),
};

/** The editor with Add a tile open in a home of five devices. */
function adding(items: unknown[] = HALL, more: object = {}, kind: "watch" | "iphone" = "iphone", spot?: unknown) {
  const e = editor(items, more, kind);
  e.el.hass = HOUSE as unknown as HassLike;
  e.call("openAddTile", spot);
  const view = () => drawn(e.call("renderAddTileView"));
  /** The handler of `event` on the row, the look or the card named. */
  const on = (name: string, event: string) => {
    const { text, on: all } = view();
    const label = text.search(new RegExp(`class="(at-row|at-kind|tl)-name">(<span>)?${name}<`));
    expect(label, name).toBeGreaterThan(0);
    // A row's handlers stand before its name.
    return all.filter((h) => h.event === event && h.at < label).pop()!.run;
  };
  const mouse = { pointerType: "mouse", buttons: 0 };
  // On the plus of a row, which adds at once. The rest of it opens its looks.
  const click = (name: string) => on(name, "click")({ ...mouse, target: { closest: () => ({}) } });
  const open = (name: string) => on(name, "click")(mouse);
  const point = (name: string) => on(name, "pointermove")(mouse);
  const find = (query: string) => {
    const box = view().on.find((h) => h.event === "input")!;
    box.run({ target: { value: query } });
  };
  const keyIn = (key: string) => {
    const { text, on: all } = view();
    const at = text.indexOf('id="at-search"');
    all.find((h) => h.event === "keydown" && h.at > at)!.run({ key, target: null, preventDefault() {} });
  };
  const names = () => [...view().text.matchAll(/class="at-row-name">([^<]*)</g)].map((m) => m[1]!);
  const checked = () => [...view().text.matchAll(/class="?at-row [^>]*aria-selected=true aria-label=([^,]*)/g)].map((m) => m[1]!.replace(/"/g, ""));
  const has = (id: string) => watchPageTiles(e.page()).some((t) => t.entityId === id);
  const carry = (name: string, to: readonly [number, number]) => {
    on(name, "pointerdown")({ button: 0, isPrimary: true, pointerId: 7, pointerType: "mouse", clientX: 900, clientY: 40, currentTarget: null });
    e.move(to);
  };
  /** The view leaves the page, as when it closes. */
  const uiEnd = () => (e.el.uiState as Map<string, unknown>).set("addTile:ended", true);
  return { ...e, uiEnd, view, on, click, open, point, find, keyIn, names, checked, has, carry };
}

describe("Add a tile", () => {
  it("lists the page's room first, then the others on their floors, and says which the page has", () => {
    const e = adding();
    expect(e.names()).toEqual(["New Light", "Shade", "FAN", "Spot", "Far", "Lamp"]);
    const { text } = e.view();
    expect(text).toMatch(/Hall<\/b><span>Suggested for this page<\/span>[\s\S]*Downstairs[\s\S]*Kitchen<\/b>/);
    expect(text).toContain('<span class="at-row-sub">Unavailable</span>');
    e.find("lamp");
    // What the page has from before says so, and is not checked: its plus adds another.
    expect(e.names()).toEqual(["Lamp"]);
    expect(e.checked()).toEqual([]);
    expect(e.view().text).toContain('<span class="at-row-sub">On this page · light.lamp</span>');
  });

  it("adds another of a device the page has, and a second click takes out only that one", () => {
    const e = adding();
    const before = e.boxes();
    const lamps = () => watchPageTiles(e.page()).filter((t) => t.entityId === "light.lamp").map((t) => String(t.id));
    const old = watchPageTiles(e.page())[0];
    e.point("Lamp");
    vi.advanceTimersByTime(100);
    expect(e.body()).toContain("Previewing Lamp");
    e.click("Lamp");
    expect(lamps()).toHaveLength(2);
    expect(e.checked()).toEqual(["Lamp"]);
    expect(e.view().text).not.toContain("On this page");
    expect(e.view().text).toContain("1 tile added.");
    const added = lamps()[1]!;
    expect(e.picked()).toEqual([added]);
    // Its name needs no room: it is the same device.
    expect(watchPageTiles(e.page()).at(-1)!.customLabel).toBe("Lamp");
    e.click("Lamp");
    expect(lamps()).toEqual(["LAMP"]);
    expect(watchPageTiles(e.page())[0]).toBe(old);
    expect(e.boxes()).toEqual(before);
    expect(e.view().text).toContain("On this page");
    // The next visit knows both from before, and adds a third.
    e.click("Lamp");
    e.el.addTileOpen = false;
    e.uiEnd();
    e.call("openAddTile");
    expect(e.checked()).toEqual([]);
    e.click("Lamp");
    expect(lamps()).toHaveLength(3);
    e.click("Lamp");
    expect(lamps()).toHaveLength(2);
  });

  it("drags a second tile of a device onto the page", () => {
    const e = adding();
    e.carry("Lamp", [9, 10]);
    e.up([9, 10]);
    const lamps = watchPageTiles(e.page()).filter((t) => t.entityId === "light.lamp");
    expect(lamps.map((t) => e.boxes()[String(t.id)])).toEqual([[0, 0, 6, 4], [6, 8, 6, 4]]);
  });

  it("checks a row that was added, keeps it, and takes the tile out by a second click, the page as it was", () => {
    const e = adding();
    const before = e.boxes();
    e.click("Shade");
    expect(e.has("cover.shade")).toBe(true);
    expect(e.checked()).toEqual(["Shade"]);
    expect(e.view().text).toContain("1 tile added.");
    e.click("Shade");
    expect(e.boxes()).toEqual(before);
    expect(e.checked()).toEqual([]);
    expect(e.toast()).toMatchObject({ text: "Shade taken out again", action: { label: "Undo" } });
    e.toast()!.action!.run();
    expect(e.has("cover.shade")).toBe(true);
  });

  it("takes a tile out as Delete does once the page changed since", () => {
    const e = adding();
    e.click("Shade");
    e.click("Spot");
    e.click("Shade");
    expect(e.has("cover.shade")).toBe(false);
    expect(e.has("light.spot")).toBe(true);
    expect(e.checked()).toEqual(["Spot"]);
    // What was added before it is picked.
    expect(e.picked()).toEqual([String(watchPageTiles(e.page()).find((t) => t.entityId === "light.spot")!.id)]);
  });

  it("adds the first match by Enter and clears the search, and never takes one out by it", () => {
    const e = adding();
    e.find("sh");
    e.keyIn("Enter");
    expect(e.has("cover.shade")).toBe(true);
    expect(e.view().text).toMatch(/id="at-search"[\s\S]*\.value=(?!s)/);
    // One on the page from before is added again, and only once a visit.
    e.find("lamp");
    e.keyIn("Enter");
    expect(watchPageTiles(e.page()).filter((t) => t.entityId === "light.lamp")).toHaveLength(2);
    const document = e.draft().document;
    e.find("lamp");
    e.keyIn("Enter");
    expect(e.draft().document).toBe(document);
    // A kind whose name starts with it comes before a device that only holds it.
    e.find("spac");
    e.keyIn("Enter");
    expect(watchPageTiles(e.page()).some((t) => String(t.entityId).startsWith("spacer."))).toBe(true);
  });

  it("adds and takes out the row the arrow keys are on, which the page shows first", () => {
    const e = adding();
    e.keyIn("ArrowDown");
    expect(e.view().text).toContain("aria-activedescendant=at-o-light.new");
    vi.advanceTimersByTime(100);
    expect(e.body()).toMatch(/class="pe-tile [^"]*\bmaybe\b/);
    // Enter opens its looks, and goes to the first of them.
    e.keyIn("Enter");
    expect(e.checked()).toEqual([]);
    expect(e.view().text).toContain("aria-activedescendant=at-l-light.new-light");
    e.keyIn("Enter");
    expect(e.checked()).toEqual(["New Light"]);
    e.keyIn("Enter");
    expect(e.checked()).toEqual([]);
  });

  it("adds the very look pressed, on a page of sliders too, and opens and shuts them by the row", () => {
    const e = adding([tile("LAMP", "light.lamp", [0, 0, 6, 6], { tileControl: "slider" })]);
    e.open("Spot");
    expect(e.view().text).toContain('id="at-looks"');
    expect(watchPageTiles(e.page())).toHaveLength(1);
    e.click("Button");
    const spot = watchPageTiles(e.page()).find((t) => t.entityId === "light.spot")!;
    expect(Object.hasOwn(spot, "tileControl")).toBe(false);
    expect((e.call("currentPage") as WatchPage).items).toHaveLength(2);
    expect((e.call("currentPage") as unknown as { items: WatchPageTile[] }).items.find((t) => t.entityId === "light.spot")!.tileControl).toBeUndefined();
    // A mouse's click names the row alone, as the row holds the pointer.
    const far = { button: 0, isPrimary: true, pointerId: 7, pointerType: "mouse", clientX: 900, clientY: 40, currentTarget: null };
    e.on("Far", "pointerdown")({ ...far, target: { closest: () => ({}) } });
    e.gestures.onPointerUp(far);
    e.open("Far");
    expect(watchPageTiles(e.page())).toHaveLength(3);
    e.click("Far");
    expect(watchPageTiles(e.page())).toHaveLength(2);
    // Pressed again it goes, and the row shuts them.
    e.click("Button");
    expect(watchPageTiles(e.page())).toHaveLength(1);
    e.open("Spot");
    expect(e.view().text).not.toContain('id="at-looks"');
    // On a page whose kind is a slider for all of them the look is the tile's own.
    const layered = adding(HALL, { styles: { kinds: { light: { tileControl: "slider" } } } });
    layered.open("Spot");
    layered.click("Button");
    expect(watchPageTiles(layered.page()).find((t) => t.entityId === "light.spot")!.own).toEqual(["tileControl"]);
  });

  it("shows where a row would land while the pointer rests on it, with no step made, and that very tile is added", () => {
    const e = adding();
    const before = e.draft().document;
    e.point("Shade");
    expect(e.body()).not.toContain("maybe");
    vi.advanceTimersByTime(100);
    const shown = /class="pe-tile [^"]*\bmaybe\b[^"]*"\s+data-tile=(\S+)/.exec(e.body())?.[1];
    expect(shown).toBeDefined();
    expect(e.body()).toContain("Previewing Shade");
    expect(e.draft().document).toBe(before);
    e.click("Shade");
    expect(e.boxes()[shown!]).toBeDefined();
    expect(e.body()).not.toContain("maybe");
    // Off a row, the page is as it is.
    e.on("Shade", "pointerleave")();
    e.point("Spot");
    vi.advanceTimersByTime(100);
    expect(e.body()).toContain("maybe");
    e.on("Spot", "pointerleave")();
    vi.advanceTimersByTime(100);
    expect(e.body()).not.toContain("maybe");
  });

  it("carries a device onto the page with the move's own preview, and drops it between the rows", () => {
    const e = adding();
    const before = e.draft().document;
    e.carry("Shade", [6, 4]);
    e.rest();
    expect(e.body()).toContain('class="pe-ghost');
    expect(flat((e.el.gestures as { renderOver(): unknown }).renderOver())).toMatch(/pe-carry[\s\S]*A row of its own/);
    expect(e.draft().document).toBe(before);
    e.up([6, 4]);
    const shade = String(watchPageTiles(e.page()).find((t) => t.entityId === "cover.shade")!.id);
    expect(e.boxes()[shade]![1]).toBe(4);
    expect(e.boxes().HEAT![1]).toBeGreaterThan(4);
    // The click that ends the drag adds nothing and takes nothing out.
    e.click("Shade");
    expect(e.has("cover.shade")).toBe(true);
    e.draft().undo();
    expect(e.draft().document).toBe(before);
  });

  it("drops a device into a dashed spot, the spot's own size, and none off the page or on Escape", () => {
    const e = adding();
    const before = e.draft().document;
    // Beside Door, which is alone in its row.
    e.carry("Spot", [9, 10]);
    e.up([9, 10]);
    const spot = String(watchPageTiles(e.page()).find((t) => t.entityId === "light.spot")!.id);
    expect(e.boxes()[spot]).toEqual([6, 8, 6, 4]);
    e.draft().undo();
    e.carry("Spot", [30, 2]);
    e.rest();
    expect(flat((e.el.gestures as { renderOver(): unknown }).renderOver())).toContain("Drop it on the page");
    e.up([30, 2]);
    expect(e.draft().document).toBe(before);
    e.el.swallowTileClick = false;
    e.carry("Spot", [6, 4]);
    e.key("Escape");
    e.up([6, 4]);
    expect(e.draft().document).toBe(before);
  });

  it("lets a finger scroll the list: no drag from it", () => {
    const e = adding();
    e.on("Spot", "pointerdown")({ button: 0, isPrimary: true, pointerId: 7, pointerType: "touch", clientX: 0, clientY: 0, currentTarget: null });
    expect(e.el.gesture).toBeUndefined();
  });

  it("says a full screen is full, and Make it scroll adds the tile and counts it", () => {
    const e = adding(Array.from({ length: 40 }, (_, i) => tile(`T${i}`, `light.t${i}`, [0, i * 2, 12, 2])), { fitToScreen: true });
    e.click("Shade");
    expect(e.has("cover.shade")).toBe(false);
    expect(e.view().text).toContain("This screen is full, so it was not added.");
    expect(e.toast()).toMatchObject({ text: "This screen is full", action: { label: "Make it scroll" } });
    e.toast()!.action!.run();
    expect(e.has("cover.shade")).toBe(true);
    expect(e.checked()).toEqual(["Shade"]);
    expect(e.view().text).toContain("1 tile added.");
    expect(e.view().text).not.toContain("was not added");
  });

  it("gives a new tile the looks of the page and of its kind, and the size they ask for", () => {
    // Every light a slider, set for the kind: nothing is written on the tile.
    const layered = adding(HALL, { styles: { kinds: { light: { tileControl: "slider" } } } });
    layered.click("Spot");
    const spot = watchPageTiles(layered.page()).find((t) => t.entityId === "light.spot")!;
    expect(spot.own).toBeUndefined();
    expect((layered.call("currentPage") as WatchPage).items).toContainEqual(expect.objectContaining({ entityId: "light.spot", tileControl: "slider" }));
    // A page that wears the sliders by its tiles alone: a new light is its live
    // tile, as on any other page (docs/live_tiles_plan_2026-12.md, "The table").
    const worn = adding([tile("LAMP", "light.lamp", [0, 0, 6, 6], { tileControl: "slider" })]);
    worn.click("Spot");
    expect(watchPageTiles(worn.page()).find((t) => t.entityId === "light.spot")!.tileControl).toBe("live");
    const plain = adding([tile("LAMP", "light.lamp", [0, 0, 6, 4])]);
    plain.click("Spot");
    expect(watchPageTiles(plain.page()).find((t) => t.entityId === "light.spot")!.tileControl).toBe("live");
  });

  it("says the room in the name of a second tile of one name", () => {
    const e = adding([tile("A", "light.a", [0, 0, 6, 4], { customLabel: "Spot" })]);
    e.click("Spot");
    expect(watchPageTiles(e.page()).find((t) => t.entityId === "light.spot")!.customLabel).toBe("Kitchen Spot");
  });

  it("offers the kinds the page's device draws, and a kind held once is taken out by its card", () => {
    const watch = adding([], {}, "watch").view().text;
    const phone = adding([], {}, "iphone").view().text;
    for (const name of ["Go to page", "Space", "Header", "Hush", "Assist", "Template", "Point control", "Designer"]) {
      expect(watch).toContain(`class="at-kind-name">${name}`);
      expect(phone).toContain(`class="at-kind-name">${name}`);
    }
    for (const name of ["Map", "Chart", "Text field", "Web card"]) {
      expect(watch).not.toContain(`class="at-kind-name">${name}<`);
      expect(phone).toContain(`class="at-kind-name">${name}<`);
    }
    const e = adding();
    e.click("Hush");
    expect(e.has("house.hush")).toBe(true);
    e.click("Hush");
    expect(e.has("house.hush")).toBe(false);
  });
});
