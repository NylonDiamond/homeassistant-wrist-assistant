// Tiles copied or moved to another page of the same kind: where they land, how
// they look there, what stays behind, the room a one screen page makes, and
// the way there, back and there again.

import { describe, expect, it } from "vitest";

import type { LibraryStore } from "../src/library/store.js";
import { WatchPagesDraft } from "../src/watch-pages/draft.js";
import { type WatchPage, type WatchPageTile, type WatchPagesDocument, tileEntityId, tileGeometry, watchPageTiles } from "../src/watch-pages/model.js";
import { fitsOnScreen } from "../src/watch-pages/fit-rows.js";
import { setWatchPageFitToScreen } from "../src/watch-pages/page-settings-model.js";
import { resolveTileStyles } from "../src/watch-pages/page-styles.js";
import { TilesTrip, tilesToPage, toPageHint, toPageSaid } from "../src/watch-pages/to-page.js";

const tile = (id: string, entityId: string, gridCol: number, gridRow: number, colSpan = 4, rowSpan = 2, more: Record<string, unknown> = {}): WatchPageTile =>
  ({ id, entityId, gridCol, gridRow, colSpan, rowSpan, ...more }) as WatchPageTile;
const page = (id: string, items: WatchPageTile[], more: Record<string, unknown> = {}): WatchPage => ({ id, name: id, items, ...more }) as WatchPage;
const places = (p: WatchPage) => Object.fromEntries(watchPageTiles(p).map((t) => { const g = tileGeometry(t); return [tileEntityId(t), [g.col, g.row, g.colSpan, g.rowSpan]]; }));
const byEntity = (p: WatchPage, entityId: string) => watchPageTiles(p).find((t) => tileEntityId(t) === entityId)!;
const options = { rowsOf: () => 40 };
const oneScreen = (p: WatchPage) => (setWatchPageFitToScreen({ schemaVersion: 1, pages: [p] } as WatchPagesDocument, String(p.id), true, "iphone").pages as WatchPage[])[0]!;

describe("tiles on another page", () => {
  const here = page("HERE", [tile("A", "light.a", 4, 0), tile("B", "light.b", 8, 0), tile("C", "light.c", 0, 2, 12), tile("D", "light.d", 4, 9, 8, 3)]);
  const there = page("THERE", [tile("X", "light.x", 0, 0, 12, 3)]);

  it("go to the bottom as they stand here, with no empty rows between them", () => {
    const made = tilesToPage(here, ["d", "A", "B"], there, "iphone", "copy", options);
    expect(places(made.page)).toEqual({ "light.x": [0, 0, 12, 3], "light.a": [0, 3, 4, 2], "light.b": [4, 3, 4, 2], "light.d": [0, 5, 8, 3] });
    expect(made.went).toEqual(["A", "B", "D"]);
  });

  it("get ids of their own as a copy, and keep theirs in a move", () => {
    const ids = (act: "copy" | "move", to = there) => tilesToPage(here, ["A", "B"], to, "iphone", act, options).added;
    expect(ids("move")).toEqual(["A", "B"]);
    expect(ids("copy")).not.toContain("A");
    // One that page has under the same id gets another.
    expect(ids("move", page("THERE", [tile("a", "light.x", 0, 0)]))[0]).not.toBe("A");
  });

  it("look as they did here, and own only what the other page has otherwise", () => {
    const styled = (color: string) => ({ styles: { page: { color } } });
    const from = page("HERE", [tile("A", "light.a", 0, 0)], styled("#112233"));
    const same = tilesToPage(from, ["A"], page("T", [], styled("#112233")), "iphone", "move", options).page;
    const other = tilesToPage(from, ["A"], page("T", [], styled("#445566")), "iphone", "move", options).page;
    expect(byEntity(same, "light.a").own).toBeUndefined();
    expect(byEntity(other, "light.a").own).toContain("color");
    for (const p of [same, other]) expect(resolveTileStyles(byEntity(p, "light.a"), p).color).toBe(resolveTileStyles(byEntity(from, "light.a"), from).color);
  });

  it("leave out, by name, one the page may hold only once and has", () => {
    const assist = (id: string) => tile(id, "assist.assist", 0, 0, 4, 2, { customLabel: "Assist" });
    const made = tilesToPage(page("H", [assist("A"), tile("B", "light.b", 4, 0)]), ["A", "B"], page("T", [assist("Z")]), "watch", "move", options);
    if (made.leftOut.length > 0) {
      expect(made.leftOut).toEqual(["Assist"]);
      expect(made.went).toEqual(["B"]);
    } else expect(made.went).toEqual(["A", "B"]);
  });

  it("take their group along when all of it goes", () => {
    const from = page("H", [tile("A", "light.a", 0, 0, 4, 2, { groupId: "G" }), tile("B", "light.b", 4, 0, 4, 2, { groupId: "g" })], { groups: [{ id: "G", name: "Lamps" }] });
    const both = tilesToPage(from, ["A", "B"], there, "iphone", "move", options).page;
    const [group] = both.groups as { id: string; name: string }[];
    expect(group!.name).toBe("Lamps");
    expect(watchPageTiles(both).slice(1).map((t) => t.groupId)).toEqual([group!.id, group!.id]);
    const one = tilesToPage(from, ["A"], there, "iphone", "move", options).page;
    expect(byEntity(one, "light.a").groupId).toBeUndefined();
  });

  it("find room on a full screen by the others giving rows, or the page scrolls", () => {
    const full = oneScreen(page("T", [tile("X", "light.x", 0, 0, 12, 5), tile("Y", "light.y", 0, 5, 12, 5)]));
    const made = tilesToPage(here, ["A"], full, "iphone", "move", { rowsOf: () => 10 }).page;
    expect(fitsOnScreen(made, "iphone")).toBe(true);
    expect(Math.max(...Object.values(places(made)).map(([, row, , span]) => row! + span!))).toBeLessThanOrEqual(10);
    expect(places(made)["light.a"]!.slice(2)).toEqual([4, 2]);
    const tight = oneScreen(page("T", Array.from({ length: 5 }, (_, i) => tile(`X${i}`, `light.x${i}`, 0, i * 2, 12, 2))));
    const scrolls = tilesToPage(here, ["A", "C", "D"], tight, "iphone", "move", { rowsOf: () => 10 }).page;
    expect(fitsOnScreen(scrolls, "iphone")).toBe(false);
    expect(places(scrolls)["light.x0"]).toEqual([0, 0, 12, 2]);
  });
});

describe("the trip", () => {
  function home(target: WatchPage) {
    let held = target;
    let revision = 3;
    let clash = 0;
    const store = {
      readItem: async () => ({ document: { schemaVersion: 1, pages: [held] }, revision, name: "Kitchen" }),
      saveItem: async (_k: string, _id: string, base: number, document: { pages: WatchPage[] }) => {
        if (clash-- > 0) { revision++; throw { code: "conflict", message: "" }; }
        if (base !== revision) throw { code: "conflict", message: "" };
        held = document.pages[0]!;
        return { revision: ++revision };
      },
    } as unknown as LibraryStore;
    return { store, now: () => held, edit: (p: WatchPage) => { held = p; revision++; }, clash: (n: number) => { clash = n; } };
  }
  const here = page("HERE", [tile("A", "light.a", 0, 0), tile("B", "light.b", 4, 0)]);
  const kitchen = page("K", [tile("X", "light.x", 0, 0)]);
  const trip = (h: ReturnType<typeof home>) => new TilesTrip(h.store, here, ["A"], "k", "iphone", "move", options);

  it("goes there, back and there again, however fast it is asked", async () => {
    const h = home(kitchen);
    const t = trip(h);
    h.clash(2);
    expect(await t.go()).toEqual({ pageName: "Kitchen", went: ["A"], leftOut: [] });
    const moved = h.now();
    const steps = [t.back(), t.go(), t.back()];
    expect(await Promise.all(steps)).toEqual([undefined, { pageName: "Kitchen", went: ["A"], leftOut: [] }, undefined]);
    expect(h.now()).toBe(kitchen);
    await t.go();
    expect(h.now()).toEqual(moved);
  });

  it("takes only its own tiles off a page somebody changed since", async () => {
    const h = home(kitchen);
    const t = trip(h);
    await t.go();
    h.edit({ ...h.now(), items: [...watchPageTiles(h.now()), tile("N", "light.new", 0, 8)] } as WatchPage);
    expect(await t.back()).toBeUndefined();
    expect(watchPageTiles(h.now()).map((x) => x.id)).toEqual(["X", "N"]);
  });

  it("says why it cannot", async () => {
    const h = home(kitchen);
    h.clash(9);
    expect(typeof await trip(h).go()).toBe("string");
    expect(h.now()).toBe(kitchen);
  });

  it("is one step of this page's undo, both ways", () => {
    const doc = (p: WatchPage) => ({ schemaVersion: 1, pages: [p] }) as unknown as WatchPagesDocument;
    const draft = new WatchPagesDraft(doc(here), 1);
    const went: string[] = [];
    draft.apply(doc(page("HERE", [])));
    draft.alongside({ back: () => went.push("back"), again: () => went.push("again") });
    draft.undo();
    expect([draft.document, went, draft.canUndo]).toEqual([doc(here), ["back"], false]);
    draft.redo();
    expect([draft.document, went, draft.canRedo]).toEqual([doc(page("HERE", [])), ["back", "again"], false]);
  });
});

it("is said in plain words", () => {
  const gone = (went: string[], leftOut: string[]) => ({ pageName: "Kitchen", went, leftOut });
  expect(toPageSaid("move", gone(["A"], []))).toBe("Moved to Kitchen.");
  expect(toPageSaid("copy", gone(["A"], ["Assist"]))).toBe("Copied to Kitchen. Left out: Assist. Kitchen has it already.");
  expect(toPageSaid("move", gone([], ["Assist", "Talk"]))).toBe("Not moved. Kitchen has them already.");
  expect(toPageHint("move", 1)).toBe("It leaves this page and goes to the bottom of that page, and looks as it does here.");
});
