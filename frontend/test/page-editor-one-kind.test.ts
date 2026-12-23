// The page editor on a page for one kind of device: which page an address
// opens (the apps' by the page id and the device, the panel's own by the
// library's key), what it is drawn as, which pages its picker and its links
// list, and what a save sends. Then a page from an integration not updated
// yet, still for both kinds with `screens`, which opens as the page of the
// device it is opened from. The stand-in Home Assistant is
// `library-editor-home.ts`, with `iphones` for a library of one kind a page.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { OwnerSummary } from "../src/ha-api.js";
import { libraryDraftKey } from "../src/library/item-mode.js";
import { forgetWatchPagesDraft, keptWatchPagesDraft } from "../src/watch-pages/kept.js";
import { type JsonObject, type WatchPage, type WatchPagesDocument, watchPagesOf } from "../src/watch-pages/model.js";
import "../src/watch-pages/page-editor.js";
import { IPHONE_PAGE, connectLibrary, flat, libraryHome, settle } from "./library-editor-home.js";

const U = (n: number) => `22C0E000-0000-4000-8000-${n.toString(16).toUpperCase().padStart(12, "0")}`;
const HALL = U(1), YARD = U(2), DEN = U(3), MINE = U(4);
const tile = (n: number, entityId: string, colSpan = 6) => ({ id: U(100 + n), entityId, gridCol: 0, gridRow: n * 3, colSpan, rowSpan: 3 });

const owner = (o: Partial<OwnerSummary>): OwnerSummary => ({
  owner_watch_id: "x", device_name: "Apple Watch", device_kind: "watch", paired_iphone_name: null, app_version: "3.2.0",
  screen_size: null, complication_count: 0, token: 3, applied_token: 3, is_orphan: false, ...o,
} as OwnerSummary);
const pagesDoc = (...pages: JsonObject[]): WatchPagesDocument => ({ schemaVersion: 1, pages });

let made = 0;

/**
 * An editor at the address `/library/pages/<id>/<from>`, the library not read
 * yet. The watch has Hall, Yard and Mine; the iPhone has a Hall of its own
 * under the same page id, with another name and a map, and Den. `split`
 * false is an integration whose pages are still for both kinds.
 */
function editorAt(id: string, from?: "watch" | "iphone", split = true, hall?: JsonObject) {
  const n = ++made;
  const ids = { watch: `ok-w-${n}`, iphone: `ok-p-${n}` };
  const owners = [
    owner({ owner_watch_id: ids.watch, device_name: "Jesse's Watch", main_house: true }),
    owner({ owner_watch_id: ids.iphone, device_name: "Jesse's iPhone", device_kind: "iphone", phone_pages: true }),
  ];
  const onWatch = hall ?? { id: HALL, name: "Hall", items: [tile(1, "light.hall")] };
  const onPhone = hall ?? { id: HALL, name: "Hall on iPhone", items: [tile(1, "light.hall", 12), tile(2, `map.${U(50)}`)] };
  const ha = libraryHome({
    [`${ids.watch}/pages`]: pagesDoc(onWatch, { id: YARD, name: "Yard", items: [tile(1, "light.yard")] }, { id: MINE, name: "Mine", items: [] }),
    [`${ids.iphone}/pages`]: pagesDoc(onPhone, { id: DEN, name: "Den", items: [tile(1, "light.den")] }),
  }, split ? { iphones: [ids.iphone] } : {});
  const Ctor = customElements.get("wa-page-editor") as unknown as new () => Record<string, unknown>;
  const el = new Ctor();
  el.hass = ha.hass;
  el.owners = owners;
  el.phones = true;
  el.libraryItem = { kind: "pages", id, ...(from === undefined ? {} : { from: ids[from] }) };
  el.renderInspector = () => "";
  el.renderRoot = { activeElement: null, querySelector: () => null, querySelectorAll: () => [] };
  el.leaveTile = () => undefined;
  el.requestUpdate = () => undefined;
  Object.defineProperty(el, "updateComplete", { value: Promise.resolve(true) });
  const call = <T>(name: string, ...args: unknown[]): T => (el[name] as (...a: unknown[]) => T).apply(el, args);
  /** One draw of the element: what Lit runs before it renders. */
  const turn = async () => {
    call("willUpdate", new Map());
    await settle();
    await settle();
  };
  const page = () => (watchPagesOf((el as { draft?: { document: WatchPagesDocument } }).draft?.document ?? { pages: [] }))[0] as WatchPage | undefined;
  return {
    el, ha, ids, owners, call, turn, page,
    open: async () => {
      await connectLibrary(el);
      await turn();
      await turn();
    },
    /** The ids of the pages read with `library/item`. */
    read: () => ha.of("library/item").map((m) => m.item_id),
    body: () => flat(call("renderBody", owners)),
  };
}

// Node has none of what the element lets go of when another page opens.
beforeEach(() => {
  vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
  vi.stubGlobal("document", { activeElement: null });
  vi.stubGlobal("HTMLElement", class {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  for (const id of [HALL, IPHONE_PAGE(HALL), YARD, DEN]) forgetWatchPagesDraft(libraryDraftKey({ kind: "pages", id }));
});

describe("the page an address opens", () => {
  it("is the iPhone's from an iPhone's address, and the watch's from a watch's, for one page id", async () => {
    const phone = editorAt(HALL, "iphone");
    await phone.open();
    expect(phone.read()).toEqual([IPHONE_PAGE(HALL)]);
    expect(phone.el.previewKind).toBe("iphone");
    expect(phone.el.watchId).toBe(phone.ids.iphone);
    expect(phone.page()?.name).toBe("Hall on iPhone");
    // The document holds it under the id devices know it by.
    expect(phone.page()?.id).toBe(HALL);

    const watch = editorAt(HALL, "watch");
    await watch.open();
    expect(watch.read()).toEqual([HALL]);
    expect(watch.el.previewKind).toBe("watch");
    expect(watch.page()?.name).toBe("Hall");
  });

  it("waits for the library when the address names a device, so the other kind's page is never read", async () => {
    const e = editorAt(HALL, "iphone");
    await e.turn();
    expect(e.el.item).toBeUndefined();
    expect(e.ha.of("library/item")).toEqual([]);
    await e.open();
    expect(e.read()).toEqual([IPHONE_PAGE(HALL)]);
  });

  it("is the library's own key in the panel's addresses, with or without a device", async () => {
    for (const from of [undefined, "iphone"] as const) {
      const e = editorAt(IPHONE_PAGE(HALL), from);
      await e.open();
      expect(e.read()).toEqual([IPHONE_PAGE(HALL)]);
      expect(e.el.previewKind).toBe("iphone");
      forgetWatchPagesDraft(libraryDraftKey({ kind: "pages", id: IPHONE_PAGE(HALL) }));
    }
  });

  it("stays that page once it is deleted, and never turns into the other kind's", async () => {
    const e = editorAt(HALL, "iphone");
    await e.open();
    const store = (e.el.lib as { store: { deleteItem(kind: string, id: string): Promise<unknown>; refresh(): Promise<void> } }).store;
    await store.deleteItem("pages", IPHONE_PAGE(HALL));
    await store.refresh();
    await e.turn();
    expect((e.el.item as { id: string }).id).toBe(IPHONE_PAGE(HALL));
    expect(e.el.entry).toBeUndefined();
    expect(e.read().every((id) => id === IPHONE_PAGE(HALL))).toBe(true);
  });
});

describe("the editor on an iPhone's page", () => {
  it("draws the iPhone alone, and lists only an iPhone's pages in its picker and its links", async () => {
    const e = editorAt(HALL, "iphone");
    await e.open();
    const body = e.body();
    expect(body).toContain("data-screen=iphone");
    expect(body).not.toContain("data-screen=watch");
    const names = (e.call<{ pages: { id: string; name: string }[] }>("quickMenuTargets")).pages.map((p) => p.name);
    expect(names).toEqual(["Hall on iPhone", "Den"]);
    expect(watchPagesOf(e.call<WatchPagesDocument>("contextPages", (e.el.draft as { document: WatchPagesDocument }).document)).map((p) => p.name)).toEqual(["Hall on iPhone", "Den"]);
  });

  it("saves under the page's own library key, saying it knows kinds and styles, and the watch's page stays as it was", async () => {
    const e = editorAt(HALL, "iphone");
    await e.open();
    const before = structuredClone(e.ha.held.get(`${e.ids.watch}/pages`));
    const draft = e.el.draft as { document: WatchPagesDocument; apply(d: WatchPagesDocument): boolean };
    draft.apply({ ...draft.document, pages: [{ ...e.page()!, name: "Hall, new" }] });
    await e.call<Promise<unknown>>("save");
    const [sent] = e.ha.of("library/item/save");
    expect(sent).toMatchObject({ kind: "pages", item_id: IPHONE_PAGE(HALL), knows_kinds: true, knows_styles: true });
    expect((sent!.document as { pages: JsonObject[] }).pages.map((p) => [p.id, p.name])).toEqual([[HALL, "Hall, new"]]);
    const phone = e.ha.held.get(`${e.ids.iphone}/pages`)!.document as { pages: JsonObject[] };
    expect(phone.pages.map((p) => p.name)).toEqual(["Hall, new", "Den"]);
    expect(e.ha.held.get(`${e.ids.watch}/pages`)).toEqual(before);
  });

  it("offers only the iPhones to show it on", async () => {
    const e = editorAt(HALL, "iphone");
    await e.open();
    e.el.barFold = true;
    e.el.barDevicesOpen = true;
    const ticks = flat(e.call("renderBarTicks", e.page()));
    expect(ticks).toContain("Jesse's iPhone");
    expect(ticks).not.toContain("Jesse's Watch");
  });
});

describe("a page still for both kinds, with screens", () => {
  const both: JsonObject = {
    id: HALL, name: "Hall", items: [tile(1, "light.hall"), tile(2, "light.yard")],
    screens: {
      watch: { [U(101)]: { col: 0, row: 0, colSpan: 6, rowSpan: 3 } },
      iphone: { [U(102)]: { col: 0, row: 0, colSpan: 12, rowSpan: 4 }, [U(101)]: { col: 0, row: 4, colSpan: 12, rowSpan: 4 } },
    },
  };

  it("opens as the page of the device it is opened from, with that kind's tiles and places and no screens", async () => {
    const phone = editorAt(HALL, "iphone", false, both);
    await phone.open();
    expect(phone.el.previewKind).toBe("iphone");
    expect(phone.page()).not.toHaveProperty("screens");
    expect((phone.page()!.items as JsonObject[]).map((t) => [t.entityId, t.gridRow, t.colSpan])).toEqual([["light.yard", 0, 12], ["light.hall", 4, 12]]);

    // The same page from the watch, whose clean draft is read again for it.
    const watch = editorAt(HALL, "watch", false, both);
    await watch.open();
    expect(watch.el.previewKind).toBe("watch");
    expect((watch.page()!.items as JsonObject[]).map((t) => [t.entityId, t.gridRow, t.colSpan])).toEqual([["light.hall", 0, 6]]);
    expect(keptWatchPagesDraft(libraryDraftKey({ kind: "pages", id: HALL }))?.dirty).toBe(false);
  });

  it("is a watch's page with no device in the address, when a watch has it", async () => {
    const e = editorAt(HALL, undefined, false, both);
    await e.open();
    expect(e.el.previewKind).toBe("watch");
    const store = (e.el.lib as { store: { pick(o: string, k: string, i: string, on: boolean): Promise<unknown> } }).store;
    // Taking it off the watch does not turn the open page over.
    await store.pick(e.ids.watch, "pages", HALL, false);
    await e.turn();
    expect(e.el.previewKind).toBe("watch");
  });
});
