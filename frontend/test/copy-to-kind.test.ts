// A page, or some of its tiles, copied to the other kind of device: what the
// copy holds and at what size (the same rules as `_page_copy` and `_laid_out`
// in `library.py`, whose tests hold the same cases), what is left out in plain
// words, a tile that keeps its look on another page, the save, and the dialogs.

import { afterEach, describe, expect, it } from "vitest";

import { type Library, type LibraryItem, libraryOf } from "../src/library/model.js";
import { libraryStore } from "../src/library/store.js";
import {
  copiedTileSize, copiedTilesText, copyPageRefusal, copyTilesToKind, copyTilesToPage, copyToKindLabel, kindHasPage, leftOutFrom, leftOutLines,
  newCopyPageForm, pageForOtherKind, runCopyPage, shownOnText, tileTargets,
} from "../src/watch-pages/copy-to-kind.js";
import { CopyToKindDialogs } from "../src/watch-pages/copy-to-kind-dialog.js";
import { hasBothKinds, kindWord, kindWords, type LinkDevice } from "../src/watch-pages/devices.js";
import { type WatchPage, type WatchPageTile, tileEntityId, tileGeometry, watchPageTiles } from "../src/watch-pages/model.js";
import { resolveTileStyles } from "../src/watch-pages/page-styles.js";
import { CHEN, DEVICES, JESSE, LIGHTS, PAGE1, PHONE, SMART } from "./library-fixture.js";
import { type Msg, PAGE1_PHONE, fakeHome, flat, kindSummary, settle } from "./library-tab-fake.js";

const tile = (id: string, entityId: string, col: number, row: number, colSpan = 4, rowSpan = 2, more: Record<string, unknown> = {}): WatchPageTile =>
  ({ id, entityId, gridCol: col, gridRow: row, colSpan, rowSpan, ...more }) as WatchPageTile;
const page = (items: WatchPageTile[], more: Record<string, unknown> = {}): WatchPage => ({ id: "HOME", name: "Home", items, ...more }) as WatchPage;
const places = (p: WatchPage) => Object.fromEntries(watchPageTiles(p).map((t) => {
  const g = tileGeometry(t);
  return [tileEntityId(t), [g.col, g.row, g.colSpan, g.rowSpan]];
}));
const ANDROID: LinkDevice[] = [...DEVICES, { ownerId: "px", name: "Pixel", kind: "iphone", platform: "android" }];

describe("a page for the other kind", () => {
  it("leaves out what the watch cannot draw, and what opens a page it does not have", () => {
    const from = page([
      tile("1", "light.a", 0, 0), tile("2", "map.home", 0, 2, 12, 8), tile("3", "page.OTHER", 0, 10, 4, 2, { customLabel: "Garden" }),
      tile("4", "page.HOME", 4, 10), tile("5", "show_page.THERE", 8, 10),
    ]);
    const made = pageForOtherKind(from, "watch", { hasPage: (id) => id === "THERE" });
    expect(watchPageTiles(made.page).map(tileEntityId)).toEqual(["light.a", "page.HOME", "show_page.THERE"]);
    expect(made.leftOut).toEqual([{ name: "Map", why: "tile" }, { name: "Garden", why: "page" }]);
    expect(from.items).toHaveLength(5);
    // The iPhone draws a map, and without `hasPage` every page tile stays.
    expect(pageForOtherKind(from, "iphone").leftOut).toEqual([]);
  });

  it("gives each tile the size it needs", () => {
    const size = (entityId: string, w: number, h: number, more = {}) => {
      const s = copiedTileSize(tile("1", entityId, 0, 0, w, h, more), w, h, "watch");
      return [s.colSpan, s.rowSpan];
    };
    expect(size("light.tiny", 1, 1)).toEqual([2, 2]);
    expect(size("light.plain", 4, 2)).toEqual([4, 2]);
    expect(size("light.slider", 6, 2, { tileControl: "slider" })).toEqual([6, 3]);
    expect(size("light.low", 2, 6, { tileControl: "slider" })).toEqual([3, 6]);
    expect(size("climate.a", 4, 2, { tileControl: "steps" })).toEqual([5, 2]);
    expect(size("climate.c", 2, 3, { tileControl: "steps" })).toEqual([3, 4]);
    expect(size("media_player.a", 4, 2, { tileControl: "player" })).toEqual([6, 2]);
    expect(size("media_player.b", 6, 3, { tileControl: "player" })).toEqual([6, 4]);
    for (const kind of ["divider", "spacer", "designer"]) expect(size(`${kind}.x`, 1, 1)).toEqual([1, 1]);
  });

  it("moves down what then overlaps and closes the empty rows", () => {
    const made = pageForOtherKind(page([
      tile("1", "climate.a", 0, 2, 4, 2, { tileControl: "steps" }), tile("2", "light.b", 4, 2), tile("3", "light.c", 8, 2),
      tile("4", "map.home", 0, 4, 12, 8), tile("5", "light.d", 0, 12, 12, 2), tile("6", "light.edge", 11, 20, 1, 2),
    ]), "watch");
    expect(places(made.page)).toEqual({
      "climate.a": [0, 0, 5, 2], "light.c": [8, 0, 4, 2], "light.b": [4, 2, 4, 2], "light.d": [0, 4, 12, 2], "light.edge": [10, 6, 2, 2],
    });
  });

  it("reads what a tile is from the page's looks", () => {
    const made = pageForOtherKind(page([tile("1", "light.a", 0, 0)], { styles: { kinds: { light: { tileControl: "slider" } } } }), "watch");
    expect(places(made.page)["light.a"]).toEqual([0, 0, 4, 3]);
    expect(watchPageTiles(made.page)[0]).not.toHaveProperty("tileControl");
  });
});

describe("the style of a page", () => {
  const dressOf = (source: Record<string, unknown>, target: Record<string, unknown>, more: Record<string, unknown> = {}) =>
    watchPageTiles(copyTilesToPage(page([tile("1", "light.a", 0, 0, 4, 2, more)], source), ["1"], page([], target), "watch").page)[0]!.dress;
  it("goes with a tile to a page of another one", () => {
    expect(dressOf({ dress: "paper" }, {})).toBe("paper");
    expect(dressOf({}, { dress: "paper" })).toBe("none");
    expect(dressOf({ dress: "paper" }, { dress: "ink" }, { dress: "brass" })).toBe("brass");
  });
  it("is not written where both pages have the same", () => {
    expect(dressOf({ dress: "paper" }, { dress: "paper" })).toBeUndefined();
    expect(dressOf({}, { dress: "none" })).toBeUndefined();
  });
});

describe("the words", () => {
  it("names a kind as the home's devices are", () => {
    expect([kindWord("watch", DEVICES), kindWord("iphone", DEVICES), kindWords("iphone", DEVICES), kindWords("watch", DEVICES)]).toEqual(["watch", "iPhone", "iPhones", "watches"]);
    expect([kindWord("iphone", ANDROID), kindWords("iphone", ANDROID)]).toEqual(["phone", "phones"]);
    expect(copyToKindLabel("watch", DEVICES)).toBe("Copy to my watch");
    expect(copyToKindLabel("iphone", DEVICES)).toBe("Copy to my iPhone");
    expect([hasBothKinds(DEVICES), hasBothKinds(DEVICES.slice(0, 2))]).toEqual([true, false]);
  });

  it("says what was left out and why, from Home Assistant's own reasons too", () => {
    const reply = leftOutFrom([
      { name: "Map", reason: "The watch cannot show this tile" }, { name: "Chart", reason: "The watch cannot show this tile" },
      { name: "Garden", reason: "The watch does not have the page it opens" },
    ]);
    expect(leftOutLines(reply, "watch", DEVICES)).toEqual([
      "Left out: Map and Chart. The watch cannot show them.", "Left out: Garden. The watch does not have the page it opens.",
    ]);
    expect(leftOutLines([], "watch", DEVICES)).toEqual([]);
    expect(leftOutLines([{ name: "A", why: "page" }, { name: "B", why: "page" }], "iphone", DEVICES)).toEqual(["Left out: A and B. The iPhone does not have the pages they open."]);
  });

  it("says where a page is", () => {
    expect(shownOnText([], DEVICES)).toBe("Not shown yet");
    expect(shownOnText([CHEN], DEVICES)).toBe("Chen Watch");
    expect(shownOnText([CHEN, JESSE], DEVICES)).toBe("On 2 watches");
    expect(shownOnText([PHONE, "px"], ANDROID)).toBe("On 2 phones");
    expect(shownOnText([CHEN, PHONE], DEVICES)).toBe("On 2 devices");
  });
});

describe("tiles on a page of the other kind", () => {
  const from = page([
    tile("1", "light.sofa", 0, 0, 4, 14, { groupId: "G", labelColorHex: "#FFFFFF" }), tile("2", "map.home", 0, 14, 12, 8), tile("3", "light.hall", 4, 0),
  ], { styles: { page: { color: "#112233" }, kinds: { light: { tileControl: "slider" } } } });
  const there = page([tile("9", "light.hall", 0, 0, 6, 3)], { id: "THERE", styles: { page: { color: "#445566", dimWhenOff: false } } });

  it("keep their look, get the size and the ids of a new tile, and go last", () => {
    const made = copyTilesToPage(from, ["1"], there, "watch");
    const [held, copy] = watchPageTiles(made.page);
    expect(held).toBe(watchPageTiles(there)[0]);
    expect(made.added).toEqual([copy!.id]);
    expect(copy).toMatchObject({ entityId: "light.sofa", tileControl: "slider", color: "#112233", colSpan: 4, rowSpan: 5, own: ["color", "dimWhenOff"] });
    expect(copy!.id).not.toBe("1");
    expect(copy).not.toHaveProperty("groupId");
    const drawn = resolveTileStyles(copy!, made.page);
    expect(drawn).toMatchObject({ color: "#112233", tileControl: "slider" });
    expect(drawn).not.toHaveProperty("dimWhenOff");
    expect(tileGeometry(copy!)).toMatchObject({ col: 6, row: 0 });
  });

  it("puts a device there again that is there already, and leaves the tile it has alone", () => {
    const made = copyTilesToPage(from, ["3"], there, "watch");
    const tiles = watchPageTiles(made.page);
    expect(tiles.map(tileEntityId)).toEqual(["light.hall", "light.hall"]);
    expect(tiles[0]).toBe(watchPageTiles(there)[0]);
    expect(made).toMatchObject({ added: [tiles[1]!.id], there: 0 });
    expect(new Set(tiles.map((t) => t.id)).size).toBe(2);
  });

  it("skips one a page holds once that is there, and one the watch cannot show", () => {
    const house = tile("4", "house.hush", 0, 0);
    const made = copyTilesToPage(page([...watchPageTiles(from).slice(0, 2), house]), ["1", "2", "4"], page([tile("9", "house.hush", 0, 0)]), "watch");
    expect(made.added).toHaveLength(1);
    expect(made).toMatchObject({ there: 1, leftOut: [{ name: "Map", why: "tile" }] });
    expect(copiedTilesText({ ok: true, itemId: "x", pageName: "Kitchen", ...made }, "3 tiles")).toBe("1 tile is on Kitchen too.");
    expect(copiedTilesText({ ok: true, itemId: "x", pageName: "Kitchen", added: ["a"], there: 0, leftOut: [] }, "Sofa Lamp")).toBe("Sofa Lamp is on Kitchen too.");
    expect(copiedTilesText({ ok: true, itemId: "x", pageName: "Kitchen", added: [], there: 1, leftOut: [] }, "Sofa Lamp")).toBe("Kitchen has it already.");
  });

  it("can be on a page twice when they are made by hand", () => {
    const hand = page([tile("1", "divider.label.light", 0, 0, 12, 1), tile("2", "template.ABC", 0, 1)]);
    const made = copyTilesToPage(hand, ["1", "2"], hand, "watch");
    expect(made.added).toHaveLength(2);
    expect(new Set(watchPageTiles(made.page).map((t) => t.id)).size).toBe(4);
    expect(tileEntityId(watchPageTiles(made.page)[3]!)).not.toBe("template.ABC");
  });

  it("offers the kind's pages, one that has them off, and none that fills itself", () => {
    const held = kindSummary();
    (held.pages[LIGHTS]!.item as unknown as { items: object[] }).items.push(tile("H", "house.hush", 6, 0));
    const lib = libraryOf(held);
    const targets = tileTargets(lib, "watch", [tile("1", "house.hush", 0, 0)], DEVICES);
    expect(targets.map((t) => t.itemId)).not.toContain(SMART);
    expect(targets.map((t) => t.itemId)).not.toContain(PAGE1_PHONE);
    expect(targets.find((t) => t.itemId === LIGHTS)).toMatchObject({ off: true, where: "Already there" });
    expect(tileTargets(lib, "watch", [tile("1", "light.hall", 0, 0)], DEVICES).find((t) => t.itemId === LIGHTS)).toMatchObject({ off: false, where: "Chen Watch" });
    // One of several can still go.
    expect(tileTargets(lib, "watch", [tile("1", "house.hush", 0, 0), tile("2", "light.hall", 0, 0)], DEVICES).find((t) => t.itemId === LIGHTS)).toMatchObject({ off: false });
  });

  it("are saved on the page as it is now, and again when somebody saved in between", async () => {
    const home = fakeHome(true, kindSummary());
    const store = libraryStore(home.hass);
    const send = home.hass.connection.sendMessagePromise.bind(home.hass.connection);
    let first = true;
    home.hass.connection.sendMessagePromise = (async (msg: Msg) => {
      if (msg.type === "wrist_assistant/library/item/save" && first) {
        first = false;
        const { document, revision } = await send({ type: "wrist_assistant/library/item", kind: "pages", item_id: PAGE1 }) as { document: { pages: Record<string, unknown>[] }; revision: number };
        await send({ type: "wrist_assistant/library/item/save", kind: "pages", item_id: PAGE1, base_revision: revision, document: { ...document, pages: [{ ...document.pages[0], name: "Renamed" }] } });
      }
      return send(msg);
    }) as never;
    const made = await copyTilesToKind(store, from, ["1"], PAGE1, "watch");
    expect(made).toMatchObject({ ok: true, pageName: "Renamed", there: 0 });
    const saved = home.lib.pages[PAGE1]!.item as unknown as WatchPage;
    expect(saved.name).toBe("Renamed");
    expect(watchPageTiles(saved).map(tileEntityId)).toEqual(["light.hall", "light.sofa"]);
  });

  it("say why when Home Assistant refuses", async () => {
    const home = fakeHome(true, kindSummary());
    expect(await copyTilesToKind(libraryStore(home.hass), from, ["1"], "NOPE", "watch")).toEqual({ ok: false, text: "That is not in the library any more." });
    expect(home.sent.some((m) => m.type === "wrist_assistant/library/item/save")).toBe(false);
  });
});

describe("the copy of a page", () => {
  const entry = { id: PAGE1_PHONE, name: "Living Room" };

  it("starts on the first device, and needs one from anybody but an administrator", () => {
    const watches = DEVICES.filter((d) => d.kind === "watch");
    const form = newCopyPageForm(entry, "watch", watches);
    expect(form.owners).toEqual([CHEN]);
    expect(copyPageRefusal(form, watches, false)).toBeUndefined();
    expect(copyPageRefusal({ ...form, owners: [] }, watches, false)).toBe("Tick a device for the copy.");
    expect(copyPageRefusal({ ...form, owners: [] }, [], false)).toBe("Only a Home Assistant administrator can make a page no device has.");
    expect(copyPageRefusal({ ...form, owners: [] }, watches, true)).toBeUndefined();
  });

  it("is made by Home Assistant, and says what it left out", async () => {
    const lib = kindSummary();
    (lib.pages[PAGE1_PHONE]!.item as unknown as WatchPage).items = [tile("1", "light.a", 0, 0), tile("2", "map.home", 0, 2)];
    const home = fakeHome(true, lib);
    const after = await runCopyPage(libraryStore(home.hass), { ...newCopyPageForm(entry, "watch", []), owners: [CHEN, JESSE] }, DEVICES, true);
    expect(home.sent.find((m) => m.type === "wrist_assistant/library/copy_to_kind")).toEqual({
      type: "wrist_assistant/library/copy_to_kind", item_id: PAGE1_PHONE, device_kind: "watch", owner_ids: [CHEN, JESSE],
    });
    expect(after.done).toMatchObject({
      said: "Living Room is now a watch page too, on Chen Watch and Jesse Apple Watch.", leftOut: ["Left out: Map. The watch cannot show it."],
    });
    expect(home.lib.pages[after.done!.itemId]).toMatchObject({ device_kind: "watch", owners: [CHEN, JESSE] });
  });

  it("says so on an integration that has no such copy", async () => {
    const home = fakeHome(true, kindSummary());
    home.refuse.set("wrist_assistant/library/copy_to_kind", { code: "unknown_command", message: "" });
    const after = await runCopyPage(libraryStore(home.hass), newCopyPageForm(entry, "watch", DEVICES), DEVICES, true);
    expect(after.note?.text).toBe("Not copied. This version of the integration cannot copy a page to the other kind of device yet. Update it first.");
    expect(after.busy).toBe(false);
  });
});

describe("the dialogs", () => {
  function stand(devices: readonly LinkDevice[] = DEVICES) {
    const home = fakeHome(true, kindSummary());
    const store = libraryStore(home.hass);
    const opened: string[] = [];
    let library: Library = libraryOf(home.lib);
    const host = { addController: () => {}, removeController: () => {}, requestUpdate: () => {}, updateComplete: Promise.resolve(true) };
    const dialogs = new CopyToKindDialogs(host, () => ({ store, library, devices, admin: true, onOpen: (id) => opened.push(id) }));
    const entry = (id: string): LibraryItem => library.pages.find((p) => p.id === id)!;
    return { home, dialogs, opened, entry, read: () => { library = libraryOf(home.lib); } };
  }
  /** Run the handlers of the first `selector` in a template. */
  const click = (v: unknown, cls: string): void => {
    const find = (x: unknown): (() => void) | undefined => {
      if (Array.isArray(x)) return x.map(find).find((f) => f !== undefined);
      if (x === null || typeof x !== "object" || !("strings" in x)) return undefined;
      const r = x as { strings: readonly string[]; values: unknown[] };
      for (let i = 0; i < r.values.length; i++) {
        const before = r.strings.slice(0, i + 1).join("");
        const tag = before.slice(before.lastIndexOf("<"));
        if (tag.includes(cls) && tag.endsWith("@click=")) return r.values[i] as () => void;
        const inner = find(r.values[i]);
        if (inner !== undefined) return inner;
      }
      return undefined;
    };
    find(v)!();
  };
  afterEach(() => settle());

  it("copy a page, then open it", async () => {
    const s = stand();
    s.dialogs.openPage(s.entry(PAGE1_PHONE));
    const text = flat(s.dialogs.render());
    expect(text).toContain("Copy New Page 1 to a watch");
    expect(text).toContain("You get a new watch page with the same tiles, arranged for the small screen.");
    expect(text).toContain("After that they are two pages. A change to one never touches the other.");
    expect(text).toContain("Chen Watch");
    expect(text).not.toContain("iPhone 15 Pro");
    click(s.dialogs.render(), "ck-make");
    await settle();
    expect(flat(s.dialogs.render())).toContain("New Page 1 is now a watch page too, on Chen Watch.");
    click(s.dialogs.render(), "ck-open");
    expect(s.opened).toHaveLength(1);
    expect(s.home.lib.pages[s.opened[0]!]).toMatchObject({ device_kind: "watch" });
    expect(s.dialogs.open).toBe(false);
  });

  it("ask which page a tile goes to", async () => {
    const s = stand();
    s.dialogs.openTiles(page([tile("1", "light.sofa", 0, 0, 4, 2, { customLabel: "Sofa Lamp" })]), "iphone", ["1"]);
    expect(flat(s.dialogs.render())).toContain("Copy Sofa Lamp to which watch page?");
    click(s.dialogs.render(), "ck-to");
    await settle();
    expect(flat(s.dialogs.render())).toContain("Sofa Lamp is on Lights too.");
    click(s.dialogs.render(), "ck-open");
    expect(s.opened).toEqual([LIGHTS]);
  });

  it("say what a watch with an older app does not draw of a copy", async () => {
    const s = stand(DEVICES.map((d) => (d.kind === "watch" ? { ...d, name: "Old Watch", appVersion: "3.3.0", appBuild: "6" } : d)));
    const live = (face: string) => page([tile("1", "light.sofa", 0, 0, 6, 6, { tileControl: "live", live: { face } })], { dress: "paper" });
    s.dialogs.openTiles(live("waxcandle"), "iphone", ["1"]);
    const text = flat(s.dialogs.render());
    expect(text).toMatch(/Old Watch needs? a newer HouseLit for the newer looks\. Those tiles are buttons there\./);
    s.dialogs.openTiles(page([tile("1", "light.sofa", 0, 0)]), "iphone", ["1"]);
    expect(flat(s.dialogs.render())).not.toContain("newer HouseLit");
  });

  it("say it when the watch can show none of the tiles", () => {
    const s = stand();
    s.dialogs.openTiles(page([tile("1", "map.home", 0, 0)]), "iphone", ["1"]);
    const text = flat(s.dialogs.render());
    expect(text).toContain("Left out: Map. The watch cannot show it.");
    expect(text).not.toContain("ck-to");
  });

  it("know which pages the kind has", () => {
    const lib = libraryOf(kindSummary());
    expect([kindHasPage(lib, "iphone")(PAGE1), kindHasPage(lib, "iphone")(LIGHTS)]).toEqual([true, false]);
  });
});
