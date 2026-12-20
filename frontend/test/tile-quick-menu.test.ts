// The tile card's Quick menu box (`watch-menus/tile-quick-menu.ts`): which
// menus the page's devices use, which list an entity reads, and how a save
// that met a newer menu keeps only this entity's own menu from the edit.

import { describe, expect, it } from "vitest";
import { libraryOf } from "../src/library/model.js";
import "../src/watch-menus/tile-quick-menu.js";
import {
  QuickMenuEdits,
  type TileQuickMenuSet,
  ringPlaceAt,
  tileHasQuickMenu,
  tileQuickMenuDomain,
  tileQuickMenuSets,
  tileQuickMenuTypeName,
  sameEntityMenu,
  withOwnMenu,
  withEntityMenuOf,
} from "../src/watch-menus/tile-quick-menu.js";
import {
  type MenuListRef,
  type MenusDocument,
  addWatchMenuOverride,
  removeWatchMenuOverride,
  removeWatchMenuSlot,
  slotActionType,
  watchMenuOverrideIds,
  watchMenuShownSlots,
  watchMenuSlotId,
  watchMenuSlots,
  watchMenusDefaults,
} from "../src/watch-menus/model.js";

const library = libraryOf({
  pages: {},
  status_pages: {},
  menus: {
    "M-ONE": { kind: "entity", name: "Chen Watch's menu", sections: {}, owners: ["A", "B"], revision: 3 },
    "M-TWO": { kind: "entity", name: "Standard Entity quick menu", sections: {}, owners: ["C"], revision: 1 },
    "M-ANY": { kind: "anywhere", name: "Home menu", sections: {}, owners: ["A"], revision: 1 },
  },
  picks: {
    A: { menus: { entity: "M-ONE", anywhere: "M-ANY" } },
    B: { menus: { entity: "M-ONE" } },
    C: { menus: { entity: "M-TWO" } },
    D: {},
  },
} as never);

describe("the Quick menu box", () => {
  it("groups the page's devices by the entity quick menu each uses, in their order", () => {
    expect(tileQuickMenuSets(library, ["C", "A", "D", "B"])).toEqual([
      { menuId: "M-TWO", name: "Standard Entity quick menu", owners: ["C"] },
      { menuId: "M-ONE", name: "Chen Watch's menu", owners: ["A", "B"] },
      { menuId: undefined, name: "The app's own menu", owners: ["D"] },
    ]);
    expect(tileQuickMenuSets(library, [])).toEqual([]);
    expect(tileQuickMenuSets(undefined, ["A"])).toEqual([{ menuId: undefined, name: "The app's own menu", owners: ["A"] }]);
  });

  it("reads an entity's type menu, or the All menu for a type with none", () => {
    expect(tileQuickMenuDomain("light.desk")).toBe("light");
    expect(tileQuickMenuTypeName("light.desk")).toBe("Light menu");
    expect(tileQuickMenuDomain("made_up.thing")).toBe("all");
    expect(tileQuickMenuTypeName("made_up.thing")).toBe("All menu");
    expect(tileHasQuickMenu("light.desk")).toBe(true);
    expect(tileHasQuickMenu("")).toBe(false);
  });

  it("puts this entity's own menu into a newer document and leaves the rest as that one has it", () => {
    const base = watchMenusDefaults();
    const mine = addWatchMenuOverride(base, "light.desk");
    const theirs = addWatchMenuOverride(base, "switch.fan");
    const merged = withEntityMenuOf(theirs, mine, "light.desk");
    expect(watchMenuOverrideIds(merged)).toEqual(["light.desk", "switch.fan"]);
    expect(watchMenuSlots(merged, { list: "entity", entityId: "light.desk" })).toEqual(watchMenuSlots(mine, { list: "entity", entityId: "light.desk" }));
    // Gone in the edit: gone in the newer one too.
    const both = addWatchMenuOverride(theirs, "light.desk");
    expect(watchMenuOverrideIds(withEntityMenuOf(both, base, "light.desk"))).toEqual(["switch.fan"]);
  });

  it("drops a dragged slot on the nearest place by angle, and on none over the tile", () => {
    expect(ringPlaceAt(0, -86)).toBe("topCenter");
    expect(ringPlaceAt(80, 10)).toBe("rightCenter");
    expect(ringPlaceAt(-60, 60)).toBe("bottomLeft");
    expect(ringPlaceAt(-70, -50)).toBe("topLeft");
    expect(ringPlaceAt(10, 10)).toBeUndefined();
  });

  it("sameEntityMenu tells whether two menus give the entity the same own menu", () => {
    const base = watchMenusDefaults();
    const own = addWatchMenuOverride(base, "light.desk");
    expect(sameEntityMenu(base, base, "light.desk")).toBe(true);
    expect(sameEntityMenu(base, own, "light.desk")).toBe(false);
    expect(sameEntityMenu(own, withEntityMenuOf(base, own, "light.desk"), "light.desk")).toBe(true);
  });

  it("watchMenuShownSlots adds the Timer and the Tell me bell as the app draws them", () => {
    const base = watchMenusDefaults();
    const light = watchMenuShownSlots(base, "light");
    const bell = light.find((x) => slotActionType(x) === "tellMe");
    expect(bell?.position).toBe("rightCenter");
    expect(light.filter((x) => slotActionType(x) === "onOffTimer")).toHaveLength(1);
    // A list saved before the Timer shows it at the bottom right.
    const old = watchMenuSlots(base, { list: "domain", domain: "light" }).filter((x) => slotActionType(x) !== "onOffTimer");
    const doc = { ...base, entityRadial: { ...(base.entityRadial as object), lightSlots: old } } as typeof base;
    const shown = watchMenuShownSlots(doc, "light");
    expect(shown.find((x) => slotActionType(x) === "onOffTimer")?.position).toBe("bottomRight");
    expect(shown.find((x) => slotActionType(x) === "tellMe")?.position).toBe("rightCenter");
  });

  it("withOwnMenu seeds the entity's menu with what its tile shows", () => {
    const base = watchMenusDefaults();
    const own = withOwnMenu(base, "light.desk");
    const slots = watchMenuSlots(own, { list: "entity", entityId: "light.desk" });
    expect(slots.map((x) => slotActionType(x))).toEqual(watchMenuShownSlots(base, "light").map((x) => slotActionType(x)));
    expect(withOwnMenu(own, "light.desk")).toBe(own);
  });
});

// Four library menus the page's devices use, read through a stand-in socket:
// M-MINE gives the desk lamp an own menu, M-SAME the same one, M-CHEN an own
// menu of its own (one slot fewer, set in the Menus tab), M-TYPE none.
describe("an edit in the Quick menu box", () => {
  const entityId = "light.desk";
  const ref: MenuListRef = { list: "entity", entityId };
  const mine = withOwnMenu(watchMenusDefaults(), entityId);
  const mineSlots = watchMenuSlots(mine, ref);
  const chen = removeWatchMenuSlot(mine, ref, watchMenuSlotId(mineSlots[mineSlots.length - 1]!));
  const documents: Record<string, MenusDocument> = { "M-MINE": mine, "M-SAME": structuredClone(mine), "M-CHEN": chen, "M-TYPE": watchMenusDefaults() };
  const hass = {
    connection: { sendMessagePromise: async (m: { item_id: string }) => ({ revision: 1, document: structuredClone(documents[m.item_id]) }) },
  } as never;
  const sets: TileQuickMenuSet[] = [
    { menuId: "M-MINE", name: "Jesse's menu", owners: ["A"] },
    { menuId: "M-SAME", name: "Kitchen menu", owners: ["B"] },
    { menuId: "M-CHEN", name: "Chen's menu", owners: ["C"] },
    { menuId: "M-TYPE", name: "Standard Entity quick menu", owners: ["D"] },
  ];
  const shown = sets[0]!;

  async function read(): Promise<QuickMenuEdits> {
    const edits = new QuickMenuEdits();
    for (const set of sets) edits.follow(hass, set.menuId!, undefined, (text) => { throw new Error(text); });
    await new Promise((resolve) => setTimeout(resolve, 0));
    for (const set of sets) expect(edits.documentOf(set)).toBeDefined();
    return edits;
  }

  const dropFirst = (d: MenusDocument) => removeWatchMenuSlot(d, ref, watchMenuSlotId(watchMenuSlots(d, ref)[0]!));

  it("leaves a device's different own menu as it is, and names it", async () => {
    const edits = await read();
    expect(edits.ownElsewhere(sets, shown, entityId).map((s) => s.menuId)).toEqual(["M-CHEN"]);
    expect(edits.editEvery(sets, shown, entityId, dropFirst)).toBe(true);
    const after = edits.documentOf(shown)!;
    expect(watchMenuSlots(after, ref)).toHaveLength(mineSlots.length - 1);
    // The same own menu and the type menu follow the edit: one menu for the page.
    expect(sameEntityMenu(edits.documentOf(sets[1]!)!, after, entityId)).toBe(true);
    expect(sameEntityMenu(edits.documentOf(sets[3]!)!, after, entityId)).toBe(true);
    // Chen's own menu is not touched.
    expect(sameEntityMenu(edits.documentOf(sets[2]!)!, chen, entityId)).toBe(true);
    expect(edits.ownElsewhere(sets, shown, entityId).map((s) => s.menuId)).toEqual(["M-CHEN"]);
    // A second edit still leaves it alone.
    edits.editEvery(sets, shown, entityId, dropFirst);
    expect(sameEntityMenu(edits.documentOf(sets[2]!)!, chen, entityId)).toBe(true);
  });

  it("makes a different own menu the same once the person says so", async () => {
    const edits = await read();
    edits.editEvery(sets, shown, entityId, dropFirst);
    expect(edits.editEvery(sets, shown, entityId, (d) => d, true)).toBe(true);
    const after = edits.documentOf(shown)!;
    for (const set of sets) expect(sameEntityMenu(edits.documentOf(set)!, after, entityId)).toBe(true);
    expect(edits.ownElsewhere(sets, shown, entityId)).toEqual([]);
    // From then on it follows every edit.
    edits.editEvery(sets, shown, entityId, dropFirst);
    expect(sameEntityMenu(edits.documentOf(sets[2]!)!, edits.documentOf(shown)!, entityId)).toBe(true);
  });

  it("going back to the type menu leaves a different own menu too", async () => {
    const edits = await read();
    edits.editEvery(sets, shown, entityId, (d) => removeWatchMenuOverride(d, entityId));
    expect(watchMenuOverrideIds(edits.documentOf(shown)!)).not.toContain(entityId);
    expect(watchMenuOverrideIds(edits.documentOf(sets[1]!)!)).not.toContain(entityId);
    expect(sameEntityMenu(edits.documentOf(sets[2]!)!, chen, entityId)).toBe(true);
  });
});
