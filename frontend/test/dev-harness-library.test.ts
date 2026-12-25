// The dev harness's home library (`dev/harness-library.ts`): what it answers
// has to be what Home Assistant answers, or a look at the panel in the
// harness proves nothing. Each rule here is one of the contract's (app repo
// docs/page_editor_plan_2026-12.md, sections 3 and 4).

import { beforeEach, describe, expect, it } from "vitest";

import { HarnessLibrary, type Json } from "../dev/harness-library.js";
import type { LibrarySummary } from "../src/library/client.js";
import { libraryOf, pageForKind } from "../src/library/model.js";

const WATCH = "watch-1";
const WATCH_2 = "watch-2";
const PHONE = "phone-1";

const tile = (id: string, col: number, row: number, extra: Json = {}): Json => ({
  id, entityId: `light.${id.toLowerCase()}`, gridCol: col, gridRow: row, colSpan: 4, rowSpan: 3, ...extra,
});

let made = 0;
let lib: HarnessLibrary;

beforeEach(() => {
  made = 0;
  lib = new HarnessLibrary((id) => (id === PHONE ? { kind: "iphone" } : id === WATCH || id === WATCH_2 ? { kind: "watch" } : undefined), () => `NEW${++made}`);
  lib.absorb(WATCH, { pages: [
    { id: "HOME", name: "Home", isHidden: false, items: [tile("A", 0, 0), tile("B", 4, 0), { ...tile("GO", 8, 0), entityId: "page.TV" }] },
    { id: "TV", name: "TV", isHidden: true, items: [] },
  ] });
  lib.absorb(PHONE, { pages: [
    { id: "HOME", name: "Home", items: [tile("A", 0, 0), { ...tile("M", 0, 3), entityId: "map.home", customLabel: "Where" }, { ...tile("GO", 0, 6), entityId: "page.TV" }, tile("B", 0, 12)] },
  ] });
});

/** The refusal's code. */
function refusal(run: () => unknown): string {
  try {
    run();
  } catch (err) {
    return (err as { code: string }).code;
  }
  return "none";
}

const phoneHome = () => lib.find("iphone", "HOME")!;
const edit = (body: Json) => lib.edit("HOME", { edit_id: `E${++made}`, base_revision: lib.find("watch", "HOME")!.revision, ...body });
const tiles = () => lib.find("watch", "HOME")!.page.items as Json[];

describe("the harness's library", () => {
  it("holds a page per kind of device, which the library model reads", () => {
    const read = libraryOf(lib.summary() as unknown as LibrarySummary);
    expect(read.pages.map((p) => [p.pageId, p.deviceKind, p.owners])).toEqual([
      ["HOME", "watch", [WATCH]], ["TV", "watch", [WATCH]], ["HOME", "iphone", [PHONE]],
    ]);
    expect(pageForKind(read, "iphone", "home")?.id).toBe(phoneHome().itemId);
    expect(phoneHome().itemId).not.toBe("HOME");
    expect(lib.item(phoneHome().itemId)).toMatchObject({ revision: 1, device_kind: "iphone", page_id: "HOME" });
    expect((lib.documentFor(WATCH, undefined).pages as Json[]).map((p) => p.isHidden)).toEqual([false, true]);
  });

  it("saves over the revision read, for a panel that knows kinds, and names the devices to write again", () => {
    lib.pick(WATCH_2, "HOME", true);
    const page = { ...lib.find("watch", "HOME")!.page, name: "Den" };
    const knows = { kinds: true, styles: true };
    expect(refusal(() => lib.save("HOME", 1, { pages: [page] }, { kinds: false, styles: true }))).toBe("invalid");
    expect(refusal(() => lib.save("HOME", 1, { pages: [{ ...page, screens: {} }] }, knows))).toBe("invalid");
    expect(lib.save("HOME", 1, { pages: [page] }, knows)).toEqual({ reply: { revision: 2 }, owners: [WATCH, WATCH_2] });
    expect(refusal(() => lib.save("HOME", 1, { pages: [page] }, knows))).toBe("conflict");
    expect(phoneHome().page.name).toBe("Home");
  });

  it("takes a device's own save, and gives it to the others that have the page", () => {
    lib.pick(WATCH_2, "HOME", true);
    const document = lib.documentFor(WATCH_2, undefined);
    (document.pages as Json[])[0]!.name = "Hall";
    expect(lib.absorb(WATCH_2, document)).toEqual([WATCH]);
    expect((lib.documentFor(WATCH, undefined).pages as Json[])[0]!.name).toBe("Hall");
  });

  it("makes a page of a kind, and keeps a pick inside the kind", () => {
    const document = { pages: [{ id: "NEW", name: "New", items: [] }] };
    expect(refusal(() => lib.create(document, undefined))).toBe("invalid");
    expect(lib.create(document, "iphone")).toEqual({ id: "NEW", revision: 1 });
    expect(refusal(() => lib.pick(WATCH, "NEW", true))).toBe("wrong_kind");
    expect(lib.pick(PHONE, "NEW", true)).toEqual([PHONE]);
  });

  it("copies a page to the other kind without what that kind cannot show", () => {
    const { reply, owners } = lib.copyToKind(phoneHome().itemId, "watch", "Home 2", [WATCH_2]);
    expect(owners).toEqual([WATCH_2]);
    expect(reply.left_out).toEqual([{ name: "Where", reason: "The watch cannot show this tile" }]);
    const copy = lib.find("watch", reply.page_id)!;
    expect(copy.page.name).toBe("Home 2");
    // The places close up over the map; every tile has an id of its own.
    expect((copy.page.items as Json[]).map((t) => [t.entityId, t.gridRow])).toEqual([["light.a", 0], ["page.TV", 3], ["light.b", 6]]);
    expect((copy.page.items as Json[]).some((t) => ["A", "GO", "B"].includes(String(t.id)))).toBe(false);
    expect(refusal(() => lib.copyToKind("HOME", "watch", undefined, []))).toBe("wrong_kind");
    // An iPhone has no TV page for the tile to open.
    expect(lib.copyToKind("HOME", "iphone", undefined, []).reply.left_out[0]!.reason).toBe("The iPhone does not have the page it opens");
  });

  it("deletes a page with the tiles of its kind that opened it", () => {
    expect(lib.delete("TV")).toEqual([WATCH]);
    expect(tiles().map((t) => t.id)).toEqual(["A", "B"]);
    expect((phoneHome().page.items as Json[]).some((t) => t.id === "GO")).toBe(true);
  });
});

describe("one edit of a page", () => {
  it("sets what changed and names what it replaced", () => {
    edit({ page: { set: { name: "Den" }, was: { name: "Home" } }, tiles: [{ id: "A", set: { color: "#111111" }, was: { color: null } }] });
    const { reply, owners } = edit({
      page: { set: { name: "Study" }, was: { name: "Home" } },
      tiles: [{ id: "A", set: { color: "#222222", icon: "star" }, was: { color: null, icon: null }, own: ["color"] }, { id: "ZZ", set: { color: "#1" }, was: {} }],
    });
    expect(owners).toEqual([WATCH]);
    expect(reply.clashes).toEqual([
      { tile: null, keys: ["name"], theirs: { name: "Den" } }, { tile: "A", keys: ["color"], theirs: { color: "#111111" } },
    ]);
    expect(reply.gone).toEqual(["ZZ"]);
    expect(reply.page.name).toBe("Study");
    expect(tiles()[0]).toMatchObject({ color: "#222222", icon: "star", own: ["color"] });
    // A device's record never holds the library's own keys.
    expect(((lib.documentFor(WATCH, undefined).pages as Json[])[0]!.items as Json[])[0]).not.toHaveProperty("own");
    edit({ tiles: [{ id: "A", set: {}, was: {}, follow: ["color"] }] });
    expect(tiles()[0]).not.toHaveProperty("own");
  });

  it("changes nothing when the same edit comes twice", () => {
    const body = { edit_id: "ONE", base_revision: 1, page: { set: { name: "Den" }, was: { name: "Home" } } };
    expect(lib.edit("HOME", body).reply.revision).toBe(2);
    expect(lib.edit("HOME", body)).toMatchObject({ reply: { revision: 2, clashes: [] }, owners: [] });
  });

  it("keeps the edited tile's place and moves the one under it down", () => {
    const { reply } = edit({ tiles: [{ id: "A", set: { gridCol: 4 }, was: { gridCol: 0, gridRow: 0, colSpan: 4, rowSpan: 3 } }] });
    expect(reply.clashes).toEqual([]);
    expect(tiles().map((t) => [t.id, t.gridCol, t.gridRow])).toEqual([["A", 4, 0], ["B", 4, 3], ["GO", 8, 0]]);
  });

  it("adds a tile, removes one, and keeps one somebody changed since", () => {
    edit({ tiles: [{ id: "B", set: { color: "#111111" }, was: { color: null } }] });
    const { reply } = lib.edit("HOME", { edit_id: "X", base_revision: 1, add: [tile("C", 0, 3)], remove: [{ id: "A" }, { id: "B" }] });
    expect(reply.kept).toEqual(["B"]);
    expect(tiles().map((t) => t.id)).toEqual(["B", "GO", "C"]);
  });

  it("writes and clears the page's styles, null being a value there", () => {
    edit({ styles: { set: { page: { color: "#111111" }, kinds: { light: { arrange: null } } }, was: {} } });
    expect(lib.find("watch", "HOME")!.page.styles).toEqual({ page: { color: "#111111" }, kinds: { light: { arrange: null } } });
    const { reply } = edit({ styles: { set: { page: { color: "#222222" } }, was: {}, clear: { kinds: { light: ["arrange"] } } } });
    expect(reply.page.styles).toEqual({ page: { color: "#222222" } });
    expect(reply.clashes).toEqual([
      { tile: null, keys: ["styles.page.color", "styles.kinds.light.arrange"], theirs: { "styles.page.color": "#111111", "styles.kinds.light.arrange": null } },
    ]);
  });

  it("refuses what an edit may not set", () => {
    expect(refusal(() => edit({ page: { set: { styles: {} }, was: {} } }))).toBe("invalid");
    expect(refusal(() => lib.edit("NONE", { edit_id: "Y", base_revision: 1 }))).toBe("not_found");
  });
});

describe("the home's own looks", () => {
  it("saves, lists and deletes", () => {
    const [look] = lib.saveLook("My look 1", { v: 1 }).looks;
    expect(look).toMatchObject({ name: "My look 1", arrange: { v: 1 } });
    expect(lib.deleteLook(look!.id)).toEqual({ looks: [] });
    expect(refusal(() => lib.deleteLook("gone"))).toBe("not_found");
  });
});
