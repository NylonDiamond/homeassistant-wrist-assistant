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

  it("keep the style of the page they come from", () => {
    const dressOf = (from: Record<string, unknown>, to: Record<string, unknown>) =>
      byEntity(tilesToPage(page("HERE", [tile("A", "light.a", 0, 0)], from), ["A"], page("T", [], to), "iphone", "move", options).page, "light.a").dress;
    expect(dressOf({ dress: "paper" }, {})).toBe("paper");
    expect(dressOf({}, { dress: "paper" })).toBe("none");
    expect(dressOf({ dress: "paper" }, { dress: "paper" })).toBeUndefined();
  });

  it("leave out, by name, one the page may hold only once and has", () => {
    const map = (id: string) => tile(id, "home_map.7B1E0C2A", 0, 0, 4, 2);
    const nameOf = () => "Home map";
    const made = tilesToPage(page("H", [map("A"), tile("B", "light.b", 4, 0)]), ["A", "B"], page("T", [map("Z")]), "iphone", "move", { ...options, nameOf });
    expect(made.leftOut).toEqual(["Home map"]);
    expect(made.went).toEqual(["B"]);
    expect(made.page.items).toHaveLength(2);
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
    let drops: ("saved" | "not saved")[] = [];
    let offline = 0;
    const store = {
      readItem: async () => {
        if (offline-- > 0) throw new Error("Connection lost");
        return ({ document: { schemaVersion: 1, pages: [held] }, revision, name: "Kitchen" });
      },
      saveItem: async (_k: string, _id: string, base: number, document: { pages: WatchPage[] }) => {
        if (clash-- > 0) { revision++; throw { code: "conflict", message: "" }; }
        if (base !== revision) throw { code: "conflict", message: "" };
        const drop = drops.shift();
        if (drop === "not saved") throw new Error("Connection lost");
        held = document.pages[0]!;
        revision++;
        if (drop === "saved") throw new Error("Connection lost");
        return { revision };
      },
    } as unknown as LibraryStore;
    return { store, now: () => held, edit: (p: WatchPage) => { held = p; revision++; }, clash: (n: number) => { clash = n; },
      drop: (how: typeof drops, reads = 0) => { drops = how; offline = 0; if (reads > 0) store.saveItem = ((save) => async (...a: Parameters<LibraryStore["saveItem"]>) => { store.saveItem = save; offline = reads; return save(...a); })(store.saveItem.bind(store)); } };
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

  it("puts them there once when the answer to the save is lost", async () => {
    for (const act of ["move", "copy"] as const) {
      const h = home(kitchen);
      h.drop(["saved"]);
      const t = new TilesTrip(h.store, here, ["A"], "k", "iphone", act, options);
      expect(await t.go()).toMatchObject({ went: ["A"] });
      expect(watchPageTiles(h.now())).toHaveLength(2);
      expect(await t.back()).toBeUndefined();
      expect(watchPageTiles(h.now()).map((x) => x.id)).toEqual(["X"]);
    }
  });

  it("puts them there again when the save never got through", async () => {
    const h = home(kitchen);
    h.drop(["not saved"]);
    expect(await trip(h).go()).toMatchObject({ went: ["A"] });
    expect(watchPageTiles(h.now()).map((x) => x.id)).toEqual(["X", "A"]);
  });

  it("does not know while the connection is away, and finds out at the next press", async () => {
    const h = home(kitchen);
    h.drop(["saved"], 1);
    const t = trip(h);
    expect(typeof await t.go()).toBe("string");
    expect(t.unsure).toBe(true);
    expect(await t.go()).toMatchObject({ went: ["A"] });
    expect(t.unsure).toBe(false);
    expect(watchPageTiles(h.now()).map((x) => x.id)).toEqual(["X", "A"]);
  });

  it("leaves a tile somebody changed there, and says so", async () => {
    const h = home(kitchen);
    const t = new TilesTrip(h.store, here, ["A", "B"], "k", "iphone", "move", { ...options, nameOf: (x) => String(x.id) });
    await t.go();
    await new Promise((r) => setTimeout(r, 0));
    h.edit({ ...h.now(), items: watchPageTiles(h.now()).map((x) => (x.id === "A" ? { ...x, customLabel: "Sofa" } : x)) } as WatchPage);
    expect(await t.back()).toEqual({ failed: false, text: "Kitchen keeps A, since somebody changed it there." });
    expect(watchPageTiles(h.now()).map((x) => x.id)).toEqual(["X", "A"]);
  });

  it("puts them there once after a way back that failed", async () => {
    const h = home(kitchen);
    const t = trip(h);
    await t.go();
    h.clash(4);
    expect((await t.back())?.failed).toBe(true);
    h.clash(0);
    expect(await t.go()).toMatchObject({ went: ["A"] });
    expect(watchPageTiles(h.now()).map((x) => x.id)).toEqual(["X", "A"]);
  });

  describe("beside the page's own steps", () => {
    const doc = (p: WatchPage) => ({ schemaVersion: 1, pages: [p] }) as unknown as WatchPagesDocument;
    const empty = doc(page("HERE", []));
    function moved() {
      const draft = new WatchPagesDraft(doc(here), 1);
      const calls: string[] = [];
      let there = true;
      const step = { back: () => { calls.push("back"); }, again: () => {}, beforeAgain: async () => { calls.push("go"); return there; } };
      draft.apply(empty);
      draft.alongside(step);
      return { draft, calls, step, fail: () => { there = false; } };
    }

    it("a redo waits for the other page, an undo does not", async () => {
      const m = moved();
      expect(m.draft.ahead("undo")).toBeUndefined();
      expect(m.draft.ahead("redo")).toBeUndefined();
      m.draft.undo();
      const ahead = m.draft.ahead("redo")!;
      expect(await ahead.run()).toBe(true);
      expect(m.draft.document).toEqual(doc(here));
      m.draft.redo();
      expect([m.draft.document, m.calls]).toEqual([empty, ["back", "go"]]);
      expect(m.draft.ahead("redo")).toBeUndefined();
    });

    it("an edit meanwhile leaves no such redo, and the tiles come back", async () => {
      const m = moved();
      m.draft.undo();
      const ahead = m.draft.ahead("redo")!;
      await ahead.run();
      m.draft.apply(doc(page("HERE", [tile("N", "light.n", 0, 0)])));
      expect(m.draft.ahead("redo")).toBeUndefined();
      ahead.drop();
      expect(m.calls).toEqual(["back", "go", "back"]);
    });

    it("an undo of Put the page back waits too", async () => {
      const m = moved();
      m.draft.putBack();
      expect([m.draft.document, m.calls]).toEqual([doc(here), ["back"]]);
      m.fail();
      expect(await m.draft.ahead("undo")!.run()).toBe(false);
      expect(m.draft.document).toEqual(doc(here));
    });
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
