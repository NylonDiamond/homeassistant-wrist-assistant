// The border a One Look tile shows only while active: the watch and the iPhone
// hand a lock and a cover as active whatever their state, so the panel's
// picture shows their edge too; a light that is off has none.
import { describe, expect, it } from "vitest";
import { watchTileBorder, watchTileStyleActive } from "../src/watch-pages/preview.js";

describe("an edge for what is active", () => {
  const edge = (entityId: string, state: string) => {
    const tile = { id: "T", entityId, borderStyle: "line", borderThickness: "thin", borderActiveOnly: true } as never;
    return watchTileBorder(tile, watchTileStyleActive(tile, { [entityId]: { entity_id: entityId, state, attributes: {} } } as never)) !== undefined;
  };
  it("stays on a locked door and a closed shade, and goes with a light", () => {
    expect([edge("lock.a", "locked"), edge("cover.a", "closed"), edge("light.a", "on"), edge("light.a", "off")]).toEqual([true, true, true, false]);
  });
});
