// The tile card's Quick menu box (`watch-menus/tile-quick-menu.ts`): which
// menus the page's devices use, which list an entity reads, and how a save
// that met a newer menu keeps only this entity's own menu from the edit.

import { describe, expect, it } from "vitest";
import { libraryOf } from "../src/library/model.js";
import "../src/watch-menus/tile-quick-menu.js";
import {
  ringPlaceAt,
  tileHasQuickMenu,
  tileQuickMenuDomain,
  tileQuickMenuSets,
  tileQuickMenuTypeName,
  sameEntityMenu,
  withEntityMenuOf,
} from "../src/watch-menus/tile-quick-menu.js";
import { addWatchMenuOverride, watchMenuOverrideIds, watchMenuSlots, watchMenusDefaults } from "../src/watch-menus/model.js";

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
});
