// The watch page editor's edits: pages (new, its name, rename, hide, a copy)
// and tiles (the places the moving rules give, delete, first free place,
// group repair). Every edit keeps unknown keys and key order, replaces only
// the objects on the path to the change, and returns the very document it was
// given when nothing changes.

import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import {
  type WatchRect,
  deleteWatchTile,
  findWatchPage,
  firstFreeWatchCell,
  giveWatchTileId,
  listedWatchPages,
  newWatchPage,
  newWatchPageName,
  randomWatchId,
  sameWatchId,
  setWatchPageHidden,
  setWatchPageName,
  setWatchTilePlaces,
  watchPageCopy,
  watchTileRect,
} from "../src/watch-pages/edit.js";
import {
  type JsonObject,
  type WatchPage,
  type WatchPageTile,
  type WatchPagesDocument,
  isSmartWatchPage,
  isSystemWatchPage,
  watchPageTiles,
  watchPagesOf,
} from "../src/watch-pages/model.js";

// ── helpers ──────────────────────────────────────────────────────────────

const P1 = "AAAAAAAA-0000-4000-8000-000000000001";
const P2 = "AAAAAAAA-0000-4000-8000-000000000002";
const P3 = "AAAAAAAA-0000-4000-8000-000000000003";
const SYS = "AAAAAAAA-0000-4000-8000-0000000000FF";
const SMART = "AAAAAAAA-0000-4000-8000-0000000000EE";
const G = "6666AAAA-0000-4000-8000-000000000001";
const H = "6666AAAA-0000-4000-8000-000000000002";

/** Ids a test can predict: NEW-0001, NEW-0002, ... in lower case, so the
 * upper casing shows. */
function counter(): () => string {
  let n = 0;
  return () => `new-${String(++n).padStart(4, "0")}`;
}

/** A tile with keys no reader knows, before and after the geometry. */
function tile(id: string, col: number, row: number, colSpan: number, rowSpan: number, extra: JsonObject = {}): JsonObject {
  return {
    zFirst: { nested: [1, { deep: true }] },
    id,
    entityId: `light.${id.toLowerCase()}`,
    gridCol: col,
    gridRow: row,
    colSpan,
    rowSpan,
    aLast: "kept",
    ...extra,
  };
}

function header(id: string, row: number): JsonObject {
  return tile(id, 0, row, 12, 1, { entityId: "divider.line.custom" });
}

function group(id: string): JsonObject {
  return {
    backgroundPattern: "hexagons",
    id,
    overlayColor: "#7CC4E8",
    overlayIntensity: 1.5,
    overlaySize: 1.25,
    overlaySpeed: 0.5,
    overlayStyle: "aurora",
    zUnknown: [1, 2],
  };
}

function page(id: string, items: JsonObject[], extra: JsonObject = {}): JsonObject {
  return { id, name: `Page ${id.slice(-1)}`, unknownPageKey: { a: 1 }, items, groups: [], isHidden: false, ...extra };
}

function doc(...pages: unknown[]): WatchPagesDocument {
  return { schemaVersion: 1, futureTopKey: [1, 2], pages };
}

function pageOf(d: WatchPagesDocument, id: string): WatchPage {
  return watchPagesOf(d).find((p) => sameWatchId(p.id, id))!;
}

function tileOf(d: WatchPagesDocument, pageId: string, tileId: string): WatchPageTile {
  return watchPageTiles(pageOf(d, pageId)).find((t) => sameWatchId(t.id, tileId))!;
}

/** Each tile as "ID col,row colSpanxrowSpan", in items order. */
function layout(d: WatchPagesDocument, pageId: string): string[] {
  return watchPageTiles(pageOf(d, pageId)).map((t) => `${String(t.id)} ${t.gridCol},${t.gridRow} ${t.colSpan}x${t.rowSpan}`);
}

/** Every tile not named, and every other page, is the very object it was;
 * a named tile that changed keeps its keys in their order. */
function onlyChanged(before: WatchPagesDocument, after: WatchPagesDocument, pageId: string, changed: string[]): void {
  expect(after).not.toBe(before);
  expect(after.futureTopKey).toBe(before.futureTopKey);
  for (const p of watchPagesOf(before)) {
    if (sameWatchId(p.id, pageId)) continue;
    expect(watchPagesOf(after)).toContain(p);
  }
  const was = watchPageTiles(pageOf(before, pageId));
  const now = watchPageTiles(pageOf(after, pageId));
  expect(pageOf(after, pageId).unknownPageKey).toBe(pageOf(before, pageId).unknownPageKey);
  for (const t of was) {
    const n = now.find((x) => sameWatchId(x.id, t.id));
    if (n === undefined) continue;
    if (changed.includes(String(t.id))) {
      expect(Object.keys(n).filter((k) => k !== "groupId")).toEqual(Object.keys(t).filter((k) => k !== "groupId"));
      expect(n.zFirst).toBe(t.zFirst);
    } else {
      expect(n).toBe(t);
      expect(JSON.stringify(n)).toBe(JSON.stringify(t));
    }
  }
}

// ── pages ────────────────────────────────────────────────────────────────

describe("new page", () => {
  const expected = {
    backgroundBrightness: 0.6,
    backgroundColor: "#000000",
    complicationDisplayMode: "text",
    fullScreen: false,
    gridDensity: "standard",
    groups: [],
    hideFromSwitcher: false,
    id: "5A17E000-0000-4000-8000-00000000000F",
    isDeletable: true,
    isHidden: false,
    isSystemPage: false,
    items: [],
    name: "New Page 1",
    pageTitleDisplayStyle: "none",
    pageTitleIcon: "house",
    pageTitleTextSize: "size10",
    themeOverride: "neonLagoon",
    useGradientColors: false,
  };

  it("carries the 18 keys the phone writes, in sorted order", () => {
    const made = newWatchPage("5a17e000-0000-4000-8000-00000000000f", "New Page 1");
    expect(made).toEqual(expected);
    expect(Object.keys(made)).toEqual(Object.keys(expected));
    expect(Object.keys(made)).toHaveLength(18);
  });

  it("does not share its arrays between pages", () => {
    const a = newWatchPage(P1, "a");
    const b = newWatchPage(P2, "b");
    expect(a.items).not.toBe(b.items);
    expect(a.groups).not.toBe(b.groups);
  });

  const fixture = join(__dirname, "fixtures-pages", "06-new-page.json");
  it.runIf(existsSync(fixture))("is the phone's own encoding of a new page, to the byte", () => {
    const phone = (JSON.parse(readFileSync(fixture, "utf8")) as { pages: JsonObject[] }).pages[0]!;
    const made = newWatchPage(String(phone.id), String(phone.name));
    expect(made).toEqual(phone);
    expect(JSON.stringify(made)).toBe(JSON.stringify(phone));
  });
});

describe("a new page's name and id", () => {
  it("numbers the name after the highest New Page among listed pages", () => {
    expect(newWatchPageName(doc())).toBe("New Page 1");
    expect(newWatchPageName(doc(page(P1, [], { name: "New Page" })))).toBe("New Page 2");
    expect(
      newWatchPageName(
        doc(
          page(P1, [], { name: "New Page 4" }),
          page(P2, [], { name: "New Page x" }),
          page(P3, [], { name: "New Page" }),
          page(SYS, [], { name: "New Page 9", isSystemPage: true }),
          page(SMART, [], { name: "new page 7" }),
        ),
      ),
    ).toBe("New Page 5");
    expect(newWatchPageName(doc(page(P1, [], { name: "New Page 3 " }), page(P2, [], { name: "Kitchen" })))).toBe(
      "New Page 1",
    );
  });

  it("makes ids without crypto.randomUUID, which plain http does not have", () => {
    const real = Object.getOwnPropertyDescriptor(globalThis, "crypto")!;
    const secure = globalThis.crypto;
    const plain = { getRandomValues: (a: Uint8Array<ArrayBuffer>) => secure.getRandomValues(a) };
    Object.defineProperty(globalThis, "crypto", { value: plain, configurable: true });
    try {
      const v4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
      const a = randomWatchId();
      const b = randomWatchId();
      expect(a).toMatch(v4);
      expect(b).toMatch(v4);
      expect(a).not.toBe(b);
    } finally {
      Object.defineProperty(globalThis, "crypto", real);
    }
  });
});

describe("new page names, as Swift's Int reads them", () => {
  const named = (...names: string[]) => doc(...names.map((name, i) => ({ id: `N${i}`, name })));

  it("reads a sign, leading zeros and numbers past 2^53 in full", () => {
    expect(newWatchPageName(named("New Page +7"))).toBe("New Page 8");
    expect(newWatchPageName(named("New Page 007"))).toBe("New Page 8");
    expect(newWatchPageName(named("New Page -3"))).toBe("New Page -2");
    expect(newWatchPageName(named("New Page 9007199254740993"))).toBe("New Page 9007199254740994");
    expect(newWatchPageName(named("New Page 9223372036854775806", "New Page 3"))).toBe("New Page 9223372036854775807");
  });

  it("skips exactly what Swift refuses", () => {
    expect(newWatchPageName(named("New Page 9223372036854775808", "New Page 2"))).toBe("New Page 3");
    expect(newWatchPageName(named("New Page -9223372036854775808"))).toBe("New Page -9223372036854775807");
    expect(newWatchPageName(named("New Page -9223372036854775809"))).toBe("New Page 1");
    expect(newWatchPageName(named("New Page 1e3", "New Page 0x10", "New Page 4 ", "New Page  4", "New Page ", "New Page ٣"))).toBe("New Page 1");
    expect(newWatchPageName(named("New Page +", "New Page -", "New Page 1.5"))).toBe("New Page 1");
  });

  it("writes the number after the largest 64 bit one in full", () => {
    expect(newWatchPageName(named("New Page 9223372036854775807"))).toBe("New Page 9223372036854775808");
  });
});

describe("rename and hide", () => {
  const before = doc(
    page(P1, []),
    page(SYS, [], { isSystemPage: true }),
    page(P2, [], { isHidden: undefined }),
    page(P3, []),
  );

  it("renames to the trimmed name and refuses a blank one", () => {
    const after = setWatchPageName(before, P1.toLowerCase(), "  Kitchen ");
    expect(pageOf(after, P1).name).toBe("Kitchen");
    expect(Object.keys(pageOf(after, P1))).toEqual(Object.keys(pageOf(before, P1)));
    expect(pageOf(after, P1).items).toBe(pageOf(before, P1).items);
    expect(setWatchPageName(before, P1, "   ")).toBe(before);
    expect(setWatchPageName(before, P1, "Page 1")).toBe(before);
    expect(setWatchPageName(before, SYS, "Nope")).toBe(before);
  });

  it("hides and shows; the same state changes nothing", () => {
    const hidden = setWatchPageHidden(before, P1, true);
    expect(pageOf(hidden, P1).isHidden).toBe(true);
    expect(setWatchPageHidden(hidden, P1, true)).toBe(hidden);
    expect(setWatchPageHidden(before, P1, false)).toBe(before);
    const noKey = doc({ id: P1, name: "x" });
    expect(setWatchPageHidden(noKey, P1, false)).toBe(noKey);
    expect(Object.keys(pageOf(setWatchPageHidden(noKey, P1, true), P1))).toEqual(["id", "name", "isHidden"]);
    expect(setWatchPageHidden(before, SYS, true)).toBe(before);
  });

  it("lists and finds every page but the system ones", () => {
    expect(listedWatchPages(before).map((p) => p.id)).toEqual([P1, P2, P3]);
    expect(findWatchPage(before, P2.toLowerCase())).toBe(pageOf(before, P2));
    expect(findWatchPage(before, SYS)).toBeUndefined();
  });
});

describe("system pages", () => {
  it("never renames or hides a system page", () => {
    const d = doc(page(SYS, [], { isSystemPage: true }));
    expect(setWatchPageName(d, SYS, "Mine")).toBe(d);
    expect(setWatchPageHidden(d, SYS, true)).toBe(d);
  });
});

// ── tiles ──────────────────────────────────────────────────────────────────

describe("first free place", () => {
  it("is the first one down the page the size fits", () => {
    const q = page(P1, [tile("A", 0, 0, 6, 2), tile("B", 6, 0, 6, 1)]);
    expect(firstFreeWatchCell(q, 4, 1)).toEqual({ row: 1, col: 6 });
    expect(firstFreeWatchCell(q, 12, 1)).toEqual({ row: 2, col: 0 });
    expect(firstFreeWatchCell(q, 99, 0)).toEqual({ row: 2, col: 0 });
    expect(firstFreeWatchCell(page(P1, []), 6, 4)).toEqual({ row: 0, col: 0 });
  });

  it("reads stored geometry the way the phone loads it", () => {
    expect(watchTileRect({ gridCol: 11, gridRow: -2, colSpan: 14, rowSpan: 0 })).toEqual({
      col: 0,
      row: 0,
      colSpan: 12,
      rowSpan: 1,
    });
    expect(watchTileRect({ gridCol: 2.7, colSpan: 3 })).toEqual({ col: 2, row: 0, colSpan: 3, rowSpan: 1 });
  });
});

/** One tile moved, in the shape `setWatchTilePlaces` takes. */
const at = (col: number, row: number, colSpan: number, rowSpan: number): WatchRect => ({ col, row, colSpan, rowSpan });

describe("write the places of a move", () => {
  const d = doc(page(P1, [tile("A", 0, 0, 4, 2), tile("B", 4, 0, 4, 2), tile("C", 0, 2, 4, 2)]), page(P2, []));

  it("writes the tiles that moved and leaves every other object as it was", () => {
    const after = setWatchTilePlaces(d, P1, { A: at(4, 0, 4, 2), B: at(0, 0, 4, 2), C: at(0, 2, 4, 2) });
    expect(layout(after, P1)).toEqual(["A 4,0 4x2", "B 0,0 4x2", "C 0,2 4x2"]);
    onlyChanged(d, after, P1, ["A", "B"]);
  });

  it("changes nothing for the places it has, names it does not know and pages it does not", () => {
    expect(setWatchTilePlaces(d, P1, { A: at(0, 0, 4, 2) })).toBe(d);
    expect(setWatchTilePlaces(d, P1, { NOPE: at(0, 9, 4, 2) })).toBe(d);
    expect(setWatchTilePlaces(d, "nope", { A: at(0, 9, 4, 2) })).toBe(d);
  });

  it("tells two tiles with one id apart", () => {
    const twins = doc(page(P1, [tile("D", 0, 0, 6, 2), tile("d", 0, 2, 6, 2)]));
    expect(layout(setWatchTilePlaces(twins, P1, { D: at(6, 0, 6, 2) }), P1)).toEqual(["D 6,0 6x2", "d 0,2 6x2"]);
    expect(layout(setWatchTilePlaces(twins, P1, { "#1": at(6, 0, 6, 2) }), P1)).toEqual(["D 0,0 6x2", "d 6,0 6x2"]);
  });
});

describe("delete tile and groups", () => {
  /** Tiles of 2 by 2 in one row, each in group G. */
  function row(count: number, groups: JsonObject[] = [group(G)]): WatchPagesDocument {
    const items = Array.from({ length: count }, (_, i) => tile(`T${i + 1}`, i * 2, 0, 2, 2, { groupId: i === 0 ? G.toLowerCase() : G }));
    return doc(page(P1, items, { groups }), page(P2, []));
  }
  const groupIds = (d: WatchPagesDocument) => watchPageTiles(pageOf(d, P1)).map((t) => (t.groupId as string | undefined) ?? "-");

  it("removes the tile and closes no gap", () => {
    const d = doc(page(P1, [tile("A", 0, 0, 4, 2), tile("B", 0, 2, 4, 2), tile("C", 0, 4, 4, 2)]));
    const after = deleteWatchTile(d, P1, "b");
    expect(layout(after, P1)).toEqual(["A 0,0 4x2", "C 0,4 4x2"]);
    onlyChanged(d, after, P1, []);
    expect(pageOf(after, P1).groups).toBe(pageOf(d, P1).groups);
    expect(deleteWatchTile(d, P1, "nope")).toBe(d);
  });

  it("keeps a group that is still one region", () => {
    const d = row(3);
    const after = setWatchTilePlaces(d, P1, { T3: at(4, 1, 2, 2) });
    expect(layout(after, P1)[2]).toBe("T3 4,1 2x2");
    expect(groupIds(after)).toEqual([G.toLowerCase(), G, G]);
    expect(pageOf(after, P1).groups).toBe(pageOf(d, P1).groups);
  });

  it("dissolves a group left with one tile", () => {
    const after = deleteWatchTile(row(2), P1, "T2");
    expect("groupId" in tileOf(after, P1, "T1")).toBe(false);
    expect(Object.keys(tileOf(after, P1, "T1"))).toEqual(Object.keys(tile("x", 0, 0, 1, 1)));
    expect(pageOf(after, P1).groups).toEqual([]);
  });

  it("dissolves a group whose tiles no longer touch", () => {
    const after = deleteWatchTile(row(3), P1, "T2");
    expect(groupIds(after)).toEqual(["-", "-"]);
    expect(pageOf(after, P1).groups).toEqual([]);
  });

  it("drops a lone tile from a group that keeps one region", () => {
    const d = row(4);
    const after = deleteWatchTile(d, P1, "T2");
    expect(groupIds(after)).toEqual(["-", G, G]);
    expect(pageOf(after, P1).groups).toBe(pageOf(d, P1).groups);
    expect(tileOf(after, P1, "T3")).toBe(tileOf(d, P1, "T3"));
  });

  it("splits a group into two, the second a copy with a new id", () => {
    const d = row(5);
    const after = deleteWatchTile(d, P1, "T3", { newId: counter() });
    expect(groupIds(after)).toEqual([G.toLowerCase(), G, "NEW-0001", "NEW-0001"]);
    const groups = pageOf(after, P1).groups as JsonObject[];
    expect(groups).toHaveLength(2);
    expect(groups[0]).toBe((pageOf(d, P1).groups as JsonObject[])[0]);
    expect(groups[1]).toEqual({ ...group(G), id: "NEW-0001" });
    expect(Object.keys(groups[1]!)).toEqual(Object.keys(group(G)));
    expect(Object.keys(tileOf(after, P1, "T4"))).toEqual(Object.keys(tileOf(d, P1, "T4")));
  });

  it("removes a group no tile is in any more", () => {
    const d = doc(page(P1, [tile("X", 0, 0, 2, 2, { groupId: H }), tile("Y", 4, 0, 2, 2)], { groups: [group(G), group(H)] }));
    const after = deleteWatchTile(d, P1, "X");
    expect((pageOf(after, P1).groups as JsonObject[]).map((g) => g.id)).toEqual([G]);
  });

  it("repairs groups after a tile moved off and after two traded places", () => {
    const d = row(3);
    const moved = setWatchTilePlaces(d, P1, { T3: at(0, 5, 2, 2) });
    expect(groupIds(moved)).toEqual([G.toLowerCase(), G, "-"]);
    const swapped = setWatchTilePlaces(d, P1, { T1: at(4, 0, 2, 2), T3: at(0, 0, 2, 2) });
    expect(layout(swapped, P1)).toEqual(["T1 4,0 2x2", "T2 2,0 2x2", "T3 0,0 2x2"]);
    expect(pageOf(swapped, P1).groups).toBe(pageOf(d, P1).groups);
  });
});

describe("group repair after every kind of move", () => {
  const groupIds = (d: WatchPagesDocument) => watchPageTiles(pageOf(d, P1)).map((t) => (t.groupId as string | undefined) ?? "-");

  it("after a trade of places with a tile outside it", () => {
    const d = doc(page(P1, [tile("A", 2, 0, 2, 2, { groupId: G }), tile("B", 0, 0, 2, 2, { groupId: G }), tile("C", 4, 0, 2, 2)], { groups: [group(G)] }));
    const after = setWatchTilePlaces(d, P1, { A: at(4, 0, 2, 2), C: at(2, 0, 2, 2) });
    expect(groupIds(after)).toEqual(["-", "-", "-"]);
    expect(pageOf(after, P1).groups).toEqual([]);
  });

  it("while a tile is pushed along the other's side, then past it", () => {
    const d = doc(
      page(P1, [tile("A", 0, 0, 6, 2), tile("B", 0, 2, 6, 2, { groupId: G }), tile("C", 6, 2, 6, 2, { groupId: G })], { groups: [group(G)] }),
    );
    // B at rows 3 to 4 still touches C at rows 2 to 3 along row 3.
    expect(groupIds(setWatchTilePlaces(d, P1, { A: at(0, 0, 6, 3), B: at(0, 3, 6, 2) }))).toEqual(["-", G, G]);
    expect(groupIds(setWatchTilePlaces(d, P1, { A: at(0, 0, 6, 4), B: at(0, 4, 6, 2) }))).toEqual(["-", "-", "-"]);
  });

  it("corners that only touch are not one region", () => {
    const d = doc(page(P1, [tile("A", 0, 0, 2, 2, { groupId: G }), tile("B", 2, 1, 2, 2, { groupId: G })], { groups: [group(G)] }));
    expect(groupIds(setWatchTilePlaces(d, P1, { B: at(2, 2, 2, 2) }))).toEqual(["-", "-"]);
  });

  it("splits into three", () => {
    // Three pairs, a row apart: the first keeps the group, each other pair
    // gets a copy with a new id.
    const spaced = [tile("A", 0, 0, 2, 2), tile("B", 2, 0, 2, 2), tile("C", 0, 3, 2, 2), tile("D", 2, 3, 2, 2), tile("E", 0, 6, 2, 2), tile("F", 2, 6, 2, 2)].map(
      (t) => ({ ...t, groupId: G }),
    );
    const d = doc(page(P1, spaced, { groups: [group(G)] }));
    const after = setWatchTilePlaces(d, P1, { F: at(2, 6, 2, 3) }, { newId: counter() });
    expect(groupIds(after)).toEqual([G, G, "NEW-0001", "NEW-0001", "NEW-0002", "NEW-0002"]);
    expect((pageOf(after, P1).groups as JsonObject[]).map((g) => g.id)).toEqual([G, "NEW-0001", "NEW-0002"]);
  });

  it("does not split a group missing from groups, or a page with no groups key", () => {
    const spaced = [tile("A", 0, 0, 2, 2), tile("B", 2, 0, 2, 2), tile("C", 0, 3, 2, 2), tile("D", 2, 3, 2, 2), tile("E", 6, 6, 2, 2)].map(
      (t) => ({ ...t, groupId: G }),
    );
    for (const extra of [{ groups: [group(H)] }, { groups: undefined }]) {
      const p = page(P1, spaced, extra);
      if (extra.groups === undefined) delete p.groups;
      const d = doc(p);
      const after = setWatchTilePlaces(d, P1, { E: at(6, 6, 2, 3) }, { newId: counter() });
      // Nothing is split and the lone tile keeps its group too, as on the
      // phone, whose split stops before anything when the group is missing.
      expect(groupIds(after)).toEqual([G, G, G, G, G]);
      expect("groups" in pageOf(after, P1)).toBe(extra.groups !== undefined);
    }
  });
});

describe("tiles that already overlap", () => {
  it("a group region follows the last tile on each cell", () => {
    // C lies wholly under D, which comes later: C owns no cell, so the flood
    // from C's corner finds D and E, and C is in no region at all. A repair
    // leaves it in the group, as on the phone.
    const d = doc(
      page(
        P1,
        [tile("C", 0, 0, 2, 2, { groupId: G }), tile("D", 0, 0, 4, 2, { groupId: G }), tile("E", 4, 0, 2, 2, { groupId: G })],
        { groups: [group(G)] },
      ),
    );
    const after = setWatchTilePlaces(d, P1, { E: at(4, 0, 2, 3) });
    expect(watchPageTiles(pageOf(after, P1)).map((t) => t.groupId)).toEqual([G, G, G]);
    expect(pageOf(after, P1).groups).toBe(pageOf(d, P1).groups);
  });
});

describe("ids that differ only in case", () => {
  it("are one id", () => {
    const d = doc(page(P1, [tile("abc", 0, 0, 2, 2), tile("ABC", 4, 0, 2, 2), tile("Z", 8, 0, 2, 2)]));
    expect(layout(deleteWatchTile(d, P1, "aBC"), P1)).toEqual(["Z 8,0 2x2"]);
  });
});

describe("a tile with no id", () => {
  const lost = (): JsonObject => ({ entityId: "light.lost", gridCol: 4, gridRow: 0, colSpan: 4, rowSpan: 2, aLast: "kept" });

  it("gets an id of its own, upper case, and nothing else changes", () => {
    const d = doc(page(P1, [tile("A", 0, 0, 4, 2), lost()]), page(P2, []));
    const target = watchPageTiles(pageOf(d, P1))[1]!;
    const given = giveWatchTileId(d, P1, target, { newId: counter() });
    expect(given.id).toBe("NEW-0001");
    const after = given.document;
    expect(layout(after, P1)).toEqual(["A 0,0 4x2", "NEW-0001 4,0 4x2"]);
    expect(Object.keys(watchPageTiles(pageOf(after, P1))[1]!)).toEqual([...Object.keys(target), "id"]);
    // The other tile and the other page are the very objects they were.
    expect(watchPageTiles(pageOf(after, P1))[0]).toBe(watchPageTiles(pageOf(d, P1))[0]);
    expect(pageOf(after, P2)).toBe(pageOf(d, P2));
    expect(target.id).toBeUndefined();
  });

  it("leaves a tile with an id, a tile not on the page, and a smart page's tile alone", () => {
    const d = doc(page(P1, [tile("A", 0, 0, 4, 2), lost()]), page(SMART, [lost()], { dynamicConfig: { rules: [] } }));
    const withId = watchPageTiles(pageOf(d, P1))[0]!;
    expect(giveWatchTileId(d, P1, withId)).toEqual({ document: d });
    expect(giveWatchTileId(d, P1, lost() as WatchPageTile)).toEqual({ document: d });
    expect(giveWatchTileId(d, SMART, watchPageTiles(pageOf(d, SMART))[0]!)).toEqual({ document: d });
  });
});

describe("pages without tile edits", () => {
  const d = doc(
    page(SMART, [tile("A", 0, 0, 4, 2), tile("B", 4, 0, 4, 2)], { dynamicConfig: { rules: [] } }),
    page(SYS, [tile("C", 0, 0, 4, 2)], { isSystemPage: true }),
  );

  it("return the document unchanged", () => {
    for (const [pageId, tileId] of [
      [SMART, "A"],
      [SYS, "C"],
    ] as const) {
      expect(setWatchTilePlaces(d, pageId, { [tileId]: at(0, 5, 4, 2) })).toBe(d);
      expect(deleteWatchTile(d, pageId, tileId)).toBe(d);
    }
    expect(listedWatchPages(d).map((p) => p.id)).toEqual([SMART]);
  });
});

describe("every edit on the shared fixtures", () => {
  const dir = join(__dirname, "fixtures-pages");
  const files = existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile() && e.name.endsWith(".json")).map((e) => e.name).sort()
    : [];

  /** Every tile still has every key it had (a cleared `groupId` aside), its
   * geometry is whole and inside the grid when it changed, and the document
   * is plain JSON. */
  function decodable(before: WatchPagesDocument, after: WatchPagesDocument, pageId: string): void {
    expect(JSON.parse(JSON.stringify(after))).toEqual(after);
    const was = watchPageTiles(pageOf(before, pageId));
    for (const t of watchPageTiles(pageOf(after, pageId))) {
      const old = was.find((x) => x.id === t.id)!;
      expect(old).toBeDefined();
      for (const key of Object.keys(old)) if (key !== "groupId") expect(key in t).toBe(true);
      if (t === old) continue;
      const g = [t.gridCol, t.gridRow, t.colSpan, t.rowSpan] as number[];
      expect(g.every(Number.isInteger)).toBe(true);
      expect(g[2]! >= 1 && g[2]! <= 12 && g[0]! >= 0 && g[0]! <= 12 - g[2]! && g[3]! >= 1 && g[1]! >= 0).toBe(true);
    }
    for (const p of watchPagesOf(before)) if (!sameWatchId(p.id, pageId)) expect(watchPagesOf(after)).toContain(p);
  }

  for (const file of files) {
    it(file, () => {
      const d = JSON.parse(readFileSync(join(dir, file), "utf8")) as WatchPagesDocument;
      let edits = 0;
      for (const p of watchPagesOf(d)) {
        const pageId = String(p.id);
        if (isSystemWatchPage(p) || isSmartWatchPage(p)) {
          const first = watchPageTiles(p)[0];
          if (first !== undefined) expect(deleteWatchTile(d, pageId, String(first.id))).toBe(d);
          continue;
        }
        // The places here are those of 12 columns. An iPad page's edits have
        // tests of their own.
        if (p["columns"] !== undefined) continue;
        for (const t of watchPageTiles(p)) {
          const tileId = String(t.id);
          const r = watchTileRect(t);
          const free = firstFreeWatchCell(p, r.colSpan, r.rowSpan);
          // By the tile's name in the moving rules; the fixtures' ids are upper case.
          const results = [
            setWatchTilePlaces(d, pageId, { [tileId.toUpperCase()]: { ...r, ...free } }),
            setWatchTilePlaces(d, pageId, { [tileId.toUpperCase()]: { ...r, ...free, rowSpan: r.rowSpan + 1 } }),
            deleteWatchTile(d, pageId, tileId),
          ];
          for (const after of results) {
            if (after === d) continue;
            edits += 1;
            decodable(d, after, pageId);
          }
          expect(setWatchTilePlaces(d, pageId, { [tileId.toUpperCase()]: r })).toBe(d);
        }
        for (const after of [setWatchPageName(d, pageId, "Renamed"), setWatchPageHidden(d, pageId, true)]) {
          expect(JSON.parse(JSON.stringify(after))).toEqual(after);
        }
      }
      const hasTiles = watchPagesOf(d).some((p) => !isSmartWatchPage(p) && p["columns"] === undefined && watchPageTiles(p).length > 0);
      expect(edits > 0).toBe(hasTiles);
    });
  }
});

describe("a tile stored past the last row", () => {
  const HUGE = 1_500_000;
  const d = doc(
    page(P1, [tile("A", 0, 0, 6, 2, { groupId: G }), tile("H", 0, 2, 12, HUGE, { groupId: G }), tile("B", 6, 0, 6, 2)], { groups: [group(G)] }),
  );

  it("is read as stored, sized back and deleted, without walking its rows", () => {
    const t0 = performance.now();
    expect(watchTileRect(tileOf(d, P1, "H"))).toEqual({ col: 0, row: 2, colSpan: 12, rowSpan: HUGE });
    expect(firstFreeWatchCell(pageOf(d, P1), 12, 1)).toEqual({ row: HUGE + 2, col: 0 });

    const deleted = deleteWatchTile(d, P1, "H");
    expect(layout(deleted, P1)).toEqual(["A 0,0 6x2", "B 6,0 6x2"]);
    expect("groupId" in tileOf(deleted, P1, "A")).toBe(false);
    expect(pageOf(deleted, P1).groups).toEqual([]);

    const back = setWatchTilePlaces(d, P1, { H: at(0, 2, 12, 3) });
    expect(layout(back, P1)).toEqual(["A 0,0 6x2", "H 0,2 12x3", "B 6,0 6x2"]);
    expect(tileOf(back, P1, "H").groupId).toBe(G);
    expect(tileOf(back, P1, "A")).toBe(tileOf(d, P1, "A"));
    expect(performance.now() - t0).toBeLessThan(150);
  });
});

function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const v of Object.values(value)) deepFreeze(v);
  }
  return value;
}

describe("purity", () => {
  it("never writes into the document it was given", () => {
    const d = deepFreeze(
      doc(
        page(P1, [tile("A", 0, 0, 4, 2, { groupId: G }), tile("B", 4, 0, 4, 2, { groupId: G }), header("H", 2), tile("C", 0, 3, 4, 2)], { groups: [group(G)] }),
        page(SYS, [], { isSystemPage: true }),
        page(P2, [tile("L", 0, 0, 4, 2, { entityId: `page.${P1}` })]),
      ),
    );
    const json = JSON.stringify(d);
    const ids = counter();
    const results = [
      setWatchPageName(d, P1, "X"),
      setWatchPageHidden(d, P1, true),
      setWatchTilePlaces(d, P1, { A: at(0, 6, 4, 2) }, { newId: ids }),
      setWatchTilePlaces(d, P1, { A: at(4, 0, 4, 2), B: at(0, 0, 4, 2) }),
      deleteWatchTile(d, P1, "B", { newId: ids }),
    ];
    firstFreeWatchCell(pageOf(d, P1), 4, 2);
    watchPageCopy(pageOf(d, P1), P3, "Copy");
    expect(JSON.stringify(d)).toBe(json);
    for (const r of results) expect(r).not.toBe(d);
  });
});

describe("a page of 200 tiles", () => {
  // Ten rows of twenty: 200 tiles of 1 by 1 in a 12 column grid is too wide,
  // so 200 tiles of 3 by 1, four to a row, fifty rows.
  const items = Array.from({ length: 200 }, (_, i) => tile(`T${i}`, (i % 4) * 3, Math.floor(i / 4), 3, 1, i < 8 ? { groupId: G } : {}));
  const d = doc(page(P1, items, { groups: [group(G)] }));

  it("edits fast and right", () => {
    const t0 = performance.now();
    expect(firstFreeWatchCell(pageOf(d, P1), 3, 1)).toEqual({ row: 50, col: 0 });
    expect(layout(setWatchTilePlaces(d, P1, { T0: at(3, 0, 3, 1), T1: at(0, 0, 3, 1) }), P1).slice(0, 2)).toEqual(["T0 3,0 3x1", "T1 0,0 3x1"]);
    expect(deleteWatchTile(d, P1, "T5")).not.toBe(d);
    expect(performance.now() - t0).toBeLessThan(2000);
  });
});

// ── the same answers as the phone's cell by cell loops ─────────────────────

describe("rectangles give the phone's cell by cell answers", () => {
  /** A tiny seeded random source, so a failure can be replayed. */
  function random(seed: number): () => number {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 2 ** 32;
    };
  }
  const int = (r: () => number, n: number) => Math.floor(r() * n);

  function itemAtRef(rects: { key: string; r: WatchRect }[], row: number, col: number): number {
    return rects.findIndex(({ r }) => row >= r.row && row < r.row + r.rowSpan && col >= r.col && col < r.col + r.colSpan);
  }
  function firstFreeRef(rects: { key: string; r: WatchRect }[], cs: number, rs: number): { row: number; col: number } {
    for (let row = 0; ; row++) {
      for (let col = 0; col + cs <= 12; col++) {
        let free = true;
        for (let dr = 0; dr < rs && free; dr++) for (let dc = 0; dc < cs && free; dc++) if (itemAtRef(rects, row + dr, col + dc) >= 0) free = false;
        if (free) return { row, col };
      }
    }
  }
  function regionsRef(rects: { key: string; r: WatchRect; group: boolean }[]): string[][] {
    const groupTiles = rects.filter((t) => t.group);
    const owner = new Map<string, string>();
    for (const { key, r } of groupTiles) for (let y = r.row; y < r.row + r.rowSpan; y++) for (let x = r.col; x < r.col + r.colSpan; x++) owner.set(`${y}-${x}`, key);
    const out: string[][] = [];
    const seen = new Set<string>();
    for (const { key, r } of groupTiles) {
      if (seen.has(key)) continue;
      const component = new Set<string>();
      const visited = new Set<string>();
      const queue: [number, number][] = [[r.row, r.col]];
      while (queue.length > 0) {
        const [y, x] = queue.shift()!;
        const k = `${y}-${x}`;
        if (visited.has(k)) continue;
        const o = owner.get(k);
        if (o === undefined) continue;
        visited.add(k);
        component.add(o);
        for (const [ny, nx] of [[y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]] as const) if (owner.has(`${ny}-${nx}`) && !visited.has(`${ny}-${nx}`)) queue.push([ny, nx]);
      }
      for (const k of component) seen.add(k);
      out.push([...component].sort());
    }
    return out;
  }

  it("on 400 random pages, overlaps and shared ids included", () => {
    const r = random(20261002);
    for (let n = 0; n < 400; n++) {
      const count = 1 + int(r, 9);
      const rects = Array.from({ length: count }, () => {
        const colSpan = 1 + int(r, 6);
        return {
          key: `K${int(r, count + 2)}`,
          r: { col: int(r, 13 - colSpan), row: int(r, 10), colSpan, rowSpan: 1 + int(r, 4) },
        };
      });
      const p = page(P1, rects.map(({ key, r: g }) => tile(key, g.col, g.row, g.colSpan, g.rowSpan)));
      const cs = 1 + int(r, 12);
      const rs = 1 + int(r, 4);
      expect(firstFreeWatchCell(p, cs, rs)).toEqual(firstFreeRef(rects, cs, rs));
    }
  });

  it("leaves a group's regions of two tiles or more, on 400 random pages", () => {
    const r = random(20261003);
    for (let n = 0; n < 400; n++) {
      // The last tile is out of the way; deleting it repairs the group.
      const rects = Array.from({ length: 2 + int(r, 8) }, (_, i) => {
        const colSpan = 1 + int(r, 4);
        return { key: `K${i}`, r: { col: int(r, 13 - colSpan), row: int(r, 8), colSpan, rowSpan: 1 + int(r, 3) }, group: r() < 0.8 };
      }).filter(({ r: g }, i, all) => !all.slice(0, i).some(({ r: o }) => g.col < o.col + o.colSpan && o.col < g.col + g.colSpan && g.row < o.row + o.rowSpan && o.row < g.row + g.rowSpan));
      const items = [...rects.map(({ key, r: g, group: inGroup }) => tile(key, g.col, g.row, g.colSpan, g.rowSpan, inGroup ? { groupId: G } : {})), tile("GONE", 0, 50, 1, 1, { groupId: G })];
      const after = deleteWatchTile(doc(page(P1, items, { groups: [group(G)] })), P1, "GONE", { newId: counter() });
      const now = new Map<string, string[]>();
      for (const t of watchPageTiles(pageOf(after, P1))) if (t.groupId !== undefined) now.set(String(t.groupId), [...(now.get(String(t.groupId)) ?? []), String(t.id)]);
      expect([...now.values()].map((ids) => ids.sort()).sort()).toEqual(regionsRef(rects).filter((x) => x.length >= 2).sort());
    }
  });
});
