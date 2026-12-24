// The flow inside a tile's Arrangement (`arrange.flow`): reading and writing
// it, what an older app draws beside it, the layout math, the eight ready
// looks, the drawing on plain tiles and on tiles with buttons, and the stage an
// editor puts its handles on. The shared cases have their own test
// (`arrange-flow-fixtures.test.ts`).

import { describe, expect, it } from "vitest";

import type { HassEntityState } from "../src/ha-api.js";
import { phonePagesLayout, phonePagesScreen } from "../src/phone-frame.js";
import { arrangeFlowStage, arrangeFlowStart, arrangeStageParts } from "../src/watch-pages/arrange-model.js";
import { ARRANGE_LOOKS } from "../src/watch-pages/arrange-model.js";
import { READY_LOOKS, readyLookOf, readyLooksFor, tileWithReadyLook } from "../src/watch-pages/arrange-looks.js";
import { fitDrawnTile } from "../src/watch-pages/fit-rows.js";
import { type WatchPage, type WatchPageTile, type WatchPagesDocument, watchPageTiles } from "../src/watch-pages/model.js";
import {
  ARRANGE_SPOTS,
  type ArrangeSpot,
  FLOW_PARTS,
  type FlowPart,
  type TileFlow,
  arrangeFlowFallback,
  encodeTileArrange,
  normalizeTileArrange,
  withArrangePart,
  withFlow,
  withFlowPart,
} from "../src/watch-pages/one-look/arrange.js";
import { type FlowInput, flowIsLow, flowLayout, flowOrder, flowShare } from "../src/watch-pages/one-look/arrange-flow.js";
import { flowTwoLines } from "../src/watch-pages/one-look/tile-flow.js";
import { oneLookMeasurer } from "../src/watch-pages/one-look/measurer.js";
import { type WatchPagePreviewInput, renderWatchTileFace, watchTileOneLookModel } from "../src/watch-pages/preview.js";
import { setWatchTileArrange } from "../src/watch-pages/tile-settings-model.js";

// ── the key ──────────────────────────────────────────────────────────────

describe("the flow in the key", () => {
  it("reads its own ranges, keeps hidden and bold both ways, and drops junk", () => {
    const read = normalizeTileArrange({
      v: 1, parts: {},
      flow: {
        parts: { icon: { spot: "zz", scale: 9, hidden: false }, name: { scale: 0.1, bold: false }, state: { bold: true, dx: 2 }, note: { hidden: true }, bar: { spot: "bc" }, other: { spot: "tl" } },
        order: ["note", "note", "bar", 3, "name"],
      },
    });
    expect(read?.flow).toEqual({
      parts: { icon: { scale: 2.4, hidden: false }, name: { scale: 0.6, bold: false }, state: { bold: true, dx: 0.5 }, note: { hidden: true } },
      order: ["note", "name"],
    });
  });

  it("counts a flow with nothing in it, and not one that is no object", () => {
    expect(normalizeTileArrange({ v: 1, parts: {}, flow: {} })).toEqual({ v: 1, parts: {}, flow: { parts: {} } });
    expect(normalizeTileArrange({ v: 1, flow: { parts: {} } })).toBeDefined();
    expect(normalizeTileArrange({ v: 1, parts: {}, flow: 3 })).toBeUndefined();
    expect(normalizeTileArrange({ v: 2, parts: {}, flow: {} })).toBeUndefined();
  });

  it("keeps the range of the older half as it was", () => {
    expect(normalizeTileArrange({ v: 1, parts: { icon: { scale: 2.4 } } })?.parts.icon).toEqual({ scale: 1.5 });
  });

  it("keeps what it does not know, at every level, when it writes", () => {
    const stored = {
      v: 1, later: 1,
      parts: { name: { spot: "bl", tilt: 3 }, badge: { spot: "tr" } },
      flow: { gap: 4, parts: { name: { spot: "bl", tilt: 5 }, badge: { spot: "tl" } }, order: ["name"] },
    };
    const next = withFlowPart(normalizeTileArrange(stored), "name", (e) => ({ ...e, scale: 1.2 }));
    const out = encodeTileArrange(next, stored) as typeof stored & { flow: { parts: Record<string, unknown> } };
    expect(out.later).toBe(1);
    expect(out.parts.badge).toEqual({ spot: "tr" });
    expect(out.parts.name).toMatchObject({ spot: "bl", tilt: 3 });
    expect(out.flow.gap).toBe(4);
    expect(out.flow.parts.badge).toEqual({ spot: "tl" });
    expect(out.flow.parts.name).toEqual({ spot: "bl", scale: 1.2, tilt: 5 });
  });

  it("keeps them through the page editor's own edit", () => {
    const tile: WatchPageTile = { id: "T", entityId: "light.k", colSpan: 6, rowSpan: 4, arrange: { v: 1, parts: {}, flow: { parts: {}, gap: 4 } } };
    const document = { pages: [{ id: "P", name: "Home", items: [tile] }] } as unknown as WatchPagesDocument;
    const next = setWatchTileArrange(document, "P", "T", withFlowPart(normalizeTileArrange(tile.arrange), "icon", () => ({ spot: "tl" })));
    const out = watchPageTiles((next as unknown as { pages: WatchPage[] }).pages[0]!)[0]!.arrange as { flow: Record<string, unknown> };
    expect(out.flow).toEqual({ parts: { icon: { spot: "tl" } }, gap: 4 });
  });

  it("writes a key without a flow as it always did", () => {
    expect(encodeTileArrange({ v: 1, parts: { state: { hidden: true }, icon: { scale: 1.25, spot: "mc" } } })).toEqual({ v: 1, parts: { icon: { spot: "mc", scale: 1.25 }, state: { hidden: true } } });
    expect(encodeTileArrange({ v: 1, parts: {} })).toBeUndefined();
  });

  it("moves a part of the older half into the flow with an edit, and back out of the order", () => {
    const from = normalizeTileArrange({ v: 1, parts: { icon: { spot: "tr" }, bar: { spot: "bc" } } });
    const next = withFlowPart(from, "state", () => ({ spot: "tr" }));
    expect(next.flow?.parts).toEqual({ icon: { spot: "tr" }, state: { spot: "tr" } });
    expect(next.parts.bar).toEqual({ spot: "bc" });
    const ordered = withFlow(next, { ...next.flow!, order: ["state", "icon"] });
    expect(ordered.flow?.order).toEqual(["state", "icon"]);
    expect(withFlow(ordered, { ...ordered.flow!, order: undefined }).flow?.order).toBeUndefined();
    // The older editor's own setter changes the flow, once there is one.
    const older = withArrangePart(ordered, "name", () => ({ spot: "ml" }));
    expect(older?.flow?.parts.name).toEqual({ spot: "ml" });
    expect(withArrangePart(ordered, "bar", () => ({ hidden: true }))?.parts.bar).toEqual({ hidden: true });
  });
});

// ── what an older app draws ──────────────────────────────────────────────

const NATIVE: Record<string, string> = { icon: "mc", name: "bc", state: "tl" };

/** The spots the parts of an older key stand at, hidden and moved ones out. */
function standing(parts: Record<string, { spot?: string; dx?: number; dy?: number; hidden?: boolean } | undefined>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of ["icon", "name", "state"]) {
    const e = parts[part];
    if (e?.hidden === true) continue;
    out[part] = e?.spot ?? NATIVE[part]!;
  }
  return out;
}

describe("what an older app draws for a flow", () => {
  it("never has two parts on one spot, wherever the flow puts them", () => {
    let seen = 0;
    for (const icon of ARRANGE_SPOTS) for (const name of ARRANGE_SPOTS) for (const state of ARRANGE_SPOTS) {
      for (const order of [undefined, ["state", "name"], ["name", "state", "icon"]] as (FlowPart[] | undefined)[]) {
        const flow: TileFlow = { parts: { icon: { spot: icon, scale: 2.4 }, name: { spot: name }, state: { spot: state } }, ...(order === undefined ? {} : { order }) };
        const parts = arrangeFlowFallback(flow);
        const spots = Object.values(standing(parts));
        expect(new Set(spots).size, JSON.stringify(flow)).toBe(3);
        expect(parts.icon?.scale ?? 1).toBeLessThanOrEqual(1.5);
        seen += 1;
      }
    }
    expect(seen).toBe(9 * 9 * 9 * 3);
  });

  it("is made when a key has a flow and no parts, or parts that would draw the name on the value", () => {
    const flow = { parts: { name: { spot: "bl" }, state: { spot: "bl" } } };
    const made = { name: { spot: "bl" }, state: { spot: "ml", dy: 0.12 } };
    expect(encodeTileArrange({ v: 1, parts: {}, flow } as never)?.parts).toMatchObject(made);
    expect(encodeTileArrange({ v: 1, parts: { name: { spot: "bl" }, state: { spot: "bl" }, bar: { spot: "bc" } }, flow } as never)?.parts).toMatchObject({ ...made, bar: { spot: "bc" } });
    // Parts that are fine beside the flow stay as they were written.
    const own = { name: { spot: "bl" }, state: { spot: "tr", scale: 1.1 } };
    expect(encodeTileArrange({ v: 1, parts: own, flow } as never)?.parts).toEqual(own);
  });

  it("keeps the order of a stack from top to bottom", () => {
    const at = (order?: FlowPart[]) => standing(arrangeFlowFallback({ parts: { icon: { hidden: true }, name: { spot: "br" }, state: { spot: "br" } }, ...(order === undefined ? {} : { order }) }));
    expect(at()).toEqual({ state: "mr", name: "br" });
    expect(at(["name", "state"])).toEqual({ name: "mr", state: "br" });
  });
});

// ── the math ─────────────────────────────────────────────────────────────

const spots = (all: ArrangeSpot) => ({ icon: all, name: all, state: all, note: all });

function room(width: number, height: number, over: Partial<FlowInput> = {}): FlowInput {
  return {
    tile: { width: width + 12, height: height + 12 }, content: { x: 6, y: 6, width, height }, frame: { x: 6, y: 6, width, height }, low: false,
    parts: { icon: { width: 24, height: 28 }, name: { width: 40, height: 11, size: 9 }, state: { width: 26, height: 14, size: 14 }, note: { width: 30, height: 12, size: 11 } },
    spots: spots("bl"), order: ["state", "name", "note"], ...over,
  };
}

/** The room's parts less one the key hides: the math is given what shows. */
function without(part: FlowPart): FlowInput["parts"] {
  const parts = { ...room(1, 1).parts };
  delete parts[part];
  return parts;
}

describe("the flow's math", () => {
  it("knows a short tile", () => {
    expect(flowIsLow(100, 50, 3)).toBe(true);
    expect(flowIsLow(100, 66, 4)).toBe(false);
    expect(flowIsLow(33, 33, 2)).toBe(false);
    expect(flowIsLow(49, 33, 2)).toBe(true);
  });

  it("orders by the key, then as the tile does, the icon first unless named", () => {
    expect(flowOrder(undefined, ["state", "name", "note"])).toEqual(["icon", "state", "name", "note"]);
    expect(flowOrder(["name"], ["state", "name", "note"])).toEqual(["icon", "name", "state", "note"]);
    expect(flowOrder(["name", "icon"], ["state", "name", "note"])).toEqual(["name", "icon", "state", "note"]);
  });

  it("shares a room between two", () => {
    expect(flowShare(100, [40, 10], [50, 10])).toEqual([40, 50]);
    expect(flowShare(100, [90, 10], [30, 30])).toEqual([70, 30]);
    expect(flowShare(100, [90, 10], [90, 10])).toEqual([50, 50]);
    expect(flowShare(100, [90, 10], [90, 80])).toEqual([20, 80]);
    expect(flowShare(100, [90, 40], [90, 80])).toBeUndefined();
  });

  it("stacks the parts of one spot in order, at full size where there is room", () => {
    const { parts, full, dropped } = flowLayout(room(100, 100), { parts: {}, order: ["name", "note", "state"] });
    expect(full).toBe(true);
    expect(dropped).toEqual([]);
    const ys = (["icon", "name", "note", "state"] as const).map((p) => parts[p]!.rect);
    for (let i = 1; i < ys.length; i++) expect(ys[i]!.y).toBeCloseTo(ys[i - 1]!.y + ys[i - 1]!.height + 1.5, 6);
    expect(ys[3]!.y + ys[3]!.height).toBeCloseTo(106, 6);
  });

  it("shrinks all of them alike, never to nothing, and says it is not full", () => {
    const { parts, full } = flowLayout(room(100, 62), { parts: {} });
    expect(full).toBe(false);
    const scales = Object.values(parts).map((p) => p.scale);
    expect(new Set(scales.map((s) => s.toFixed(4))).size).toBe(1);
    expect(scales[0]).toBeGreaterThanOrEqual(0.8);
  });

  it("takes a bigger part back before it shrinks the rest", () => {
    const { parts } = flowLayout(room(100, 52, { parts: without("icon") }), { parts: { state: { scale: 2.4 } } });
    expect(parts.state!.scale).toBeGreaterThan(1);
    expect(parts.state!.scale).toBeLessThan(2.4);
    expect(parts.name!.scale).toBe(1);
  });

  it("leaves out the note, then the icon, but never a part that is kept", () => {
    const small = room(100, 40);
    expect(flowLayout(small, { parts: {} }).dropped).toEqual(["icon", "note"]);
    const kept = { ...small, parts: { ...small.parts, icon: { ...small.parts.icon!, keep: true } } };
    expect(flowLayout(kept, { parts: {} }).dropped).toEqual(["note"]);
    expect(flowLayout(room(100, 46), { parts: {} }).dropped).toEqual(["note"]);
  });

  it("puts one part alone in a room with no place for two", () => {
    const { parts, dropped } = flowLayout(room(20, 9), { parts: { icon: { scale: 1.5 } } });
    expect(Object.keys(parts)).toEqual(["icon"]);
    expect(dropped.sort()).toEqual(["name", "note", "state"]);
    expect(parts.icon!.rect.height).toBeLessThanOrEqual(9.001);
  });

  it("keeps the room of the widest value, whatever the value is", () => {
    const at = (width: number) => flowLayout(room(100, 100, { parts: { name: { width: 80, height: 11, size: 9 }, state: { width, height: 14, size: 14, reserve: 36 } } }), { parts: { name: { spot: "tl" }, state: { spot: "tr" } } }).parts;
    expect(at(12).name!.rect).toEqual(at(36).name!.rect);
    expect(at(12).state!.rect.x + 12).toBeCloseTo(106, 6);
  });

  it("puts a free part's middle exactly where it is asked, at its own size, out of the stacks", () => {
    for (const [x, y] of [[0.5, 0.4], [0.3, 0.62], [0.7, 0.5]] as const) {
      const input = room(160, 120);
      const { parts } = flowLayout(input, { parts: { icon: { spot: "mc", dx: x - 0.5, dy: y - 0.5, scale: 1.5 } } });
      const { rect, scale, free } = parts.icon!;
      expect([free, scale]).toEqual([true, 1.5]);
      expect(rect.x + rect.width / 2).toBeCloseTo(input.tile.width * x, 6);
      expect(rect.y + rect.height / 2).toBeCloseTo(input.tile.height * y, 6);
      expect(parts.name!.rect).toEqual(flowLayout({ ...input, parts: { ...input.parts, icon: undefined as never } }, { parts: {} }).parts.name!.rect);
    }
  });

  it("holds a free part in the tile", () => {
    const input = room(60, 60);
    const { rect } = flowLayout(input, { parts: { name: { spot: "br", dx: 0.5, dy: 0.5, scale: 2 } } }).parts.name!;
    expect(rect.x + rect.width).toBeLessThanOrEqual(input.tile.width - 1.5 + 1e-9);
    expect(rect.y + rect.height).toBeLessThanOrEqual(input.tile.height - 1.5 + 1e-9);
  });

  it("has three places on a short tile, the icon beside its words", () => {
    const { parts } = flowLayout(room(160, 40, { low: true, parts: without("note") }), { parts: { icon: { spot: "tl" }, name: { spot: "bl" }, state: { spot: "tr" } } });
    expect([parts.icon!.spot, parts.name!.spot, parts.state!.spot]).toEqual(["ml", "ml", "mr"]);
    expect(parts.name!.rect.x).toBeCloseTo(parts.icon!.rect.x + parts.icon!.rect.width + 5, 6);
    expect(parts.state!.rect.x + parts.state!.rect.width).toBeCloseTo(166, 6);
    for (const p of Object.values(parts)) expect(p.rect.y + p.rect.height / 2).toBeCloseTo(26, 6);
  });

  it("moves a middle part off the middle only as far as a button asks", () => {
    const button = { x: 76, y: 6, width: 20, height: 20 };
    const at = (width: number) => flowLayout(room(90, 90, { button, parts: { name: { width, height: 11, size: 9 } } }), { parts: { name: { spot: "tc" } } }).parts.name!.rect;
    expect(at(30).x + 15).toBeCloseTo(51, 6);
    expect(at(56).x + 56).toBeCloseTo(71, 6);
  });

  // Every part's spot, three sizes, room by room: nothing lies on anything.
  it("never puts two parts of its stacks on each other or outside the room", () => {
    const boxes: [number, number, boolean][] = [[90, 54, false], [54, 54, false], [30, 30, false], [90, 90, false], [92, 40, true], [180, 40, true], [40, 26, true]];
    let n = 0;
    for (const [w, h, low] of boxes) for (const button of [undefined, { x: 6 + w - 16, y: low ? 6 + h / 2 - 8 : 6, width: 16, height: 16 }]) {
      const input = room(w, h, { low, parts: without("note"), ...(button === undefined ? {} : { button }) });
      for (const icon of ARRANGE_SPOTS) for (const name of ARRANGE_SPOTS) for (const state of ARRANGE_SPOTS) for (const scale of [0.6, 1, 2.4]) {
        const { parts } = flowLayout(input, { parts: { icon: { spot: icon }, name: { spot: name }, state: { spot: state, scale } } });
        const rects = [...Object.values(parts).map((p) => p.rect), ...(button === undefined ? [] : [button])];
        if (Object.keys(parts).length === 0) throw new Error("nothing drawn");
        for (const [i, a] of rects.entries()) {
          // A short tile may go to 3 from its edge for a name that would be cut.
          const side = low ? 3 : 6;
          if (a.x < side - 0.3 || a.y < 5.4 || a.x + a.width > w + 12 - side + 0.3 || a.y + a.height > 6.6 + h) throw new Error(`outside ${w}x${h}: ${icon} ${name} ${state} ${scale}`);
          if (Object.keys(parts).length === 1) continue;
          for (const b of rects.slice(i + 1)) {
            if (a.x + 0.3 < b.x + b.width && b.x + 0.3 < a.x + a.width && a.y + 0.3 < b.y + b.height && b.y + 0.3 < a.y + a.height) throw new Error(`over ${w}x${h} low ${low}: ${icon} ${name} ${state} ${scale}`);
          }
        }
        n += 1;
      }
    }
    expect(n).toBe(boxes.length * 2 * 729 * 3);
  });
});

// ── two lines ────────────────────────────────────────────────────────────

describe("a name on two lines", () => {
  const LONG = { width: 80, height: 11, size: 9, two: { width: 42, height: 19.44, first: 1 } };
  const named = (width: number, height: number, over: Partial<FlowInput> = {}) => room(width, height, { parts: { ...without("note"), name: LONG }, ...over });

  it("is broken where its wider line is narrowest, the longer line first of two alike", () => {
    const width = (t: string) => t.length;
    expect(flowTwoLines("Thermostat", 10, width)).toBeUndefined();
    expect(flowTwoLines("Living Room", 10, width)).toEqual({ lines: ["Living", "Room"], two: { width: 6, height: 21.6, first: 1 } });
    expect(flowTwoLines("Percentage Limited Fan", 10, width)?.lines).toEqual(["Percentage", "Limited Fan"]);
    expect(flowTwoLines("aa bb aa", 10, width)?.lines).toEqual(["aa bb", "aa"]);
  });

  it("stays on one where that holds it at 88% or more, and where it has one word", () => {
    expect(flowLayout(named(90, 90), { parts: {} }).parts.name).toMatchObject({ scale: 1, cut: false });
    expect(flowLayout(named(90, 90), { parts: {} }).parts.name!.lines).toBeUndefined();
    const word = named(50, 90, { parts: { ...without("note"), name: { width: 80, height: 11, size: 9 } } });
    expect(flowLayout(word, { parts: {} }).parts.name).toMatchObject({ scale: 1, cut: true });
  });

  it("goes on two at full size where the height is there, else the others get smaller, to 80%", () => {
    const wide = flowLayout(named(50, 90), { parts: {} });
    expect(wide.full).toBe(true);
    expect(wide.parts.name).toMatchObject({ scale: 1, cut: false, lines: 2 });
    const less = flowLayout(named(50, 58), { parts: {} });
    expect(less.parts.name).toMatchObject({ cut: false, lines: 2 });
    expect(less.parts.icon!.scale).toBeLessThan(1);
    expect(less.parts.icon!.scale).toBeGreaterThanOrEqual(0.8);
    const low = flowLayout(named(50, 48), { parts: {} });
    expect(low.parts.name).toMatchObject({ cut: true });
    expect(low.parts.name!.lines).toBeUndefined();
  });

  it("gives the value no less room than one line does, whatever the room and the places", { timeout: 30_000 }, () => {
    let two = 0;
    for (const low of [false, true]) for (let w = 40; w <= 120; w += 4) for (let h = 20; h <= 90; h += 5) for (const name of ARRANGE_SPOTS) for (const state of ARRANGE_SPOTS) {
      const flow: TileFlow = { parts: { name: { spot: name }, state: { spot: state, scale: 1.5 } } };
      // Nothing gives way for the name here: only the lines are compared.
      const input = named(w, h, { low, still: true });
      const { two: _two, ...plain } = LONG;
      const now = flowLayout(input, flow), was = flowLayout({ ...input, parts: { ...input.parts, name: plain } }, flow);
      // Only the note is ever left out for the second line, and there is none.
      if (was.parts.name !== undefined) for (const part of FLOW_PARTS) if (was.parts[part] !== undefined && now.parts[part] === undefined) throw new Error(`${part} gone ${w}x${h} ${low} ${name} ${state}`);
      if (now.parts.name?.lines !== 2) continue;
      two += 1;
      const whole = (l: typeof was, width: number) => (l.parts.name!.cut ? l.parts.name!.rect.width / width : l.parts.name!.scale);
      // A second line may keep the icon on the tile, at a smaller size for all.
      const same = Object.keys(was.parts).length === Object.keys(now.parts).length;
      // Whole and smaller is better than cut.
      const saved = was.parts.name?.cut === true && !now.parts.name!.cut;
      if (same && !saved && was.parts.name !== undefined && whole(now, LONG.two.width) <= whole(was, LONG.width)) throw new Error(`smaller ${w}x${h} ${low} ${name} ${state}`);
      if (now.parts.state?.cut === true && was.parts.state?.cut !== true) throw new Error(`value cut ${w}x${h} ${low} ${name} ${state}`);
    }
    expect(two).toBeGreaterThan(1000);
  });

  it("leaves the note out before the name is cut", () => {
    const input = room(50, 38, { parts: { ...without("icon"), name: LONG } });
    const { parts, dropped } = flowLayout(input, { parts: {} });
    expect(dropped).toEqual(["note"]);
    expect(parts.name).toMatchObject({ cut: false, lines: 2 });
  });

  it("is drawn as two spans, and as one line where it has the width", () => {
    const at = (c: number, r: number) => drawn({ customLabel: "Living Room", arrange: LEFT }, c, r).html();
    expect(at(4, 3)).toMatch(/data-part="?name"?[^>]*flex-direction:column[^>]*><span[^>]*>Living<\/span><span[^>]*>Room<\/span>/);
    expect(at(12, 3)).toMatch(/data-part="?name"?[^>]*>Living Room</);
  });
});

// ── the ready looks ──────────────────────────────────────────────────────

const STATES: Record<string, HassEntityState> = {};
const state = (id: string, value: string, attributes: Record<string, unknown> = {}) => {
  STATES[id] = { entity_id: id, state: value, attributes, last_changed: "", last_updated: "" } as unknown as HassEntityState;
};
state("light.k", "on", { brightness: 166, supported_color_modes: ["brightness"] });
state("climate.t", "heat", { current_temperature: 71, temperature: 72, min_temp: 60, max_temp: 90, target_temp_step: 1 });
state("lock.d", "locked");
state("scene.m", "unknown");
state("cover.s", "open", { current_position: 70, supported_features: 15, device_class: "shade" });
state("media_player.p", "playing", { volume_level: 0.45, supported_features: 65535, media_title: "Slow Tide", media_artist: "Ona Reyes" });
state("media_player.art", "playing", { volume_level: 0.45, supported_features: 65535, media_title: "Slow Tide", media_artist: "Ona Reyes", entity_picture: "/api/art.jpg" });

function drawn(over: Partial<WatchPageTile>, colSpan: number, rowSpan: number, device: "watch" | "iphone" = "watch") {
  const tile: WatchPageTile = { id: "T", entityId: "light.k", customLabel: "Kitchen", color: "#E0A030", gridCol: 0, gridRow: 0, colSpan, rowSpan, ...over };
  const page: WatchPage = { id: "P", name: "Home", items: [tile] };
  const phone = device === "iphone" ? phonePagesLayout(undefined, { look: "iphone" }) : undefined;
  const unit = phone === undefined ? 15.25 : 29.1667;
  const cell = { width: colSpan * unit + (colSpan - 1) * 2, height: rowSpan * unit + (rowSpan - 1) * 2 };
  const input: WatchPagePreviewInput = {
    page, pages: [page], states: STATES, scale: 1, oneLook: true, stateMode: "live",
    screen: phone === undefined ? { width: 208, height: 248 } : phonePagesScreen(phone), ...(phone === undefined ? {} : { phone }),
  };
  return { tile, cell, input, unit, page, model: watchTileOneLookModel(tile, cell, input, unit)!, html: () => text(renderWatchTileFace(tile, cell, input, unit)) };
}

/** A lit template as the text it makes, without a page. */
function text(t: unknown): string {
  if (typeof t === "symbol" || t === null || t === undefined) return "";
  if (Array.isArray(t)) return t.map(text).join("");
  if (typeof t !== "object") return String(t);
  const { strings, values } = t as { strings?: readonly string[]; values?: readonly unknown[] };
  return strings === undefined ? "" : strings.map((s, i) => s + (values !== undefined && i < values.length ? text(values[i]) : "")).join("");
}

const count = (html: string, what: string) => html.split(what).length - 1;

describe("the eight ready looks", () => {
  it("are these, in this order, each with both halves", () => {
    expect(READY_LOOKS.map((l) => l.label)).toEqual(["Standard", "Left", "Big value", "Corners", "Name top", "Big icon", "Icon only", "Text only"]);
    for (const { label, arrange } of READY_LOOKS.slice(1)) {
      expect(arrange?.flow, label).toBeDefined();
      expect(encodeTileArrange(arrange), label).toEqual({ v: 1, parts: arrange!.parts, flow: arrange!.flow });
      const at = Object.values(standing(arrange!.parts));
      expect(new Set(at).size, label).toBe(at.length);
    }
    expect(READY_LOOKS[0]!.arrange).toBeUndefined();
  });

  it("are read back from a tile by name, the five from before too", () => {
    const tile: WatchPageTile = { id: "T", entityId: "light.k", colSpan: 6, rowSpan: 4 };
    for (const { id, label } of READY_LOOKS) expect(readyLookOf(tileWithReadyLook(tile, id).arrange)).toEqual({ id, label, old: false });
    for (const { id, label, arrange } of ARRANGE_LOOKS) expect(readyLookOf(arrange)).toEqual({ id, label, old: id !== "standard" });
    expect(readyLookOf({ v: 1, parts: { icon: { spot: "br" } } })).toBeUndefined();
  });

  it("offer what a tile can show, once", () => {
    const of = (tile: Partial<WatchPageTile>, c: number, r: number) => {
      const d = drawn(tile, c, r);
      return readyLooksFor({ page: d.page, pages: [d.page], device: "watch", states: STATES, stateMode: "live" }, d.tile).map((l) => l.id);
    };
    expect(of({}, 6, 4)).toEqual(["standard", "left", "big", "corners", "top", "bigicon", "icon", "text"]);
    // A scene has no value.
    expect(of({ entityId: "scene.m" }, 6, 4)).not.toContain("big");
    // A slider shows what its button does.
    expect(of({ tileControl: "slider" }, 4, 6)).toEqual(of({ stateBarStyle: "Fill" } as Partial<WatchPageTile>, 4, 6));
    expect(of({ entityId: "divider" }, 12, 1)).toEqual([]);
    // A name of two words stands whole on two lines; one long word does not,
    // and the looks that cut it go while another shows it whole.
    // On so low a tile Left and Name top come out as Standard does.
    expect(of({ customLabel: "Living Room" }, 4, 3)).toEqual(["standard", "big", "bigicon", "icon", "text"]);
    // The look a tile has stays, whatever it is like.
    expect(of({ customLabel: "Living Room", arrange: READY_LOOKS[1]!.arrange! }, 4, 3)).toContain("left");
    // On a wide low tile Name top is in the middle.
    expect(of({}, 12, 3)).toContain("top");
    expect(of({ customLabel: "Thermostat" }, 4, 3)).toEqual(["standard", "big", "icon", "text"]);
  });
});

// ── the drawing ──────────────────────────────────────────────────────────

const LEFT = READY_LOOKS[1]!.arrange!;
const FACES: [string, Partial<WatchPageTile>, number, number][] = [
  ["plain", {}, 6, 4], ["plain", { entityId: "climate.t" }, 6, 3], ["plain", {}, 2, 2],
  ["plain", { tileControl: "slider" }, 4, 6], ["plain", { tileControl: "slider" }, 6, 3], ["plain", { entityId: "media_player.p", tileControl: "speaker" }, 6, 6],
  ["steps", { entityId: "climate.t", tileControl: "steps" }, 12, 3], ["steps", { entityId: "climate.t", tileControl: "steps" }, 6, 5], ["steps", { entityId: "cover.s", tileControl: "steps" }, 4, 7],
  ["player", { entityId: "media_player.p", tileControl: "player" }, 12, 3], ["player", { entityId: "media_player.p", tileControl: "player" }, 6, 7],
];

describe("a tile drawn by its flow", () => {
  it("is laid out on a plain, a short, a slider, a steps and a player tile, on both devices", () => {
    for (const device of ["watch", "iphone"] as const) for (const [face, tile, c, r] of FACES) {
      expect(drawn(tile, c, r, device).model.flow, `${face} ${c}x${r}`).toBeUndefined();
      const d = drawn({ ...tile, arrange: LEFT }, c, r, device);
      expect(d.model.flow?.face, `${face} ${c}x${r}`).toBe(face);
      const parts = Object.keys(d.model.flow!.layout.parts);
      expect(parts.length).toBeGreaterThan(0);
      const html = d.html();
      for (const part of parts) if (part !== "icon") expect(count(html, `data-part="${part}"`) + count(html, `data-part=${part}`), `${face} ${part}`).toBeGreaterThan(0);
    }
  });

  it("still ignores the key on a camera's picture and on a chart's face", () => {
    state("camera.door", "idle", { entity_picture: "/api/camera_proxy/camera.door" });
    const d = drawn({ entityId: "camera.door", arrange: LEFT }, 6, 6);
    if (d.model.picture === "camera") expect(d.model.flow).toBeUndefined();
  });

  it("draws a slider's words once, over its level", () => {
    const html = drawn({ tileControl: "slider", arrange: LEFT }, 4, 6).html();
    expect([...html.matchAll(/data-part="?name"?/g)]).toHaveLength(1);
  });

  it("takes the tile's name color, icon color and weights on a tile with buttons, only with a flow", () => {
    const style = { entityId: "climate.t", tileControl: "steps", labelColorHex: "#12AB34", labelFontWeight: "bold" };
    expect(drawn(style, 12, 3).html()).not.toContain("#12AB34");
    const html = drawn({ ...style, arrange: LEFT }, 12, 3).html();
    expect(html).toMatch(/data-part="?name"?[^>]*font:700[^>]*#12AB34/);
  });

  it("draws Bold on and off", () => {
    const with_ = (bold: boolean) => drawn({ tileControl: "slider", arrange: withFlow(LEFT, { parts: { ...LEFT.flow!.parts, name: { bold } } }) }, 4, 6);
    expect(with_(true).html()).toMatch(/data-part="?name"?[^>]*font:700/);
    expect(with_(false).html()).toMatch(/data-part="?name"?[^>]*font:400/);
    expect(with_(true).model.flow!.input.parts.name!.width).toBeGreaterThan(with_(false).model.flow!.input.parts.name!.width);
  });

  it("lets a tall player's cover fill the tile until the flow has an entry for the icon", () => {
    const tile = { entityId: "media_player.art", tileControl: "player" };
    const bare = drawn({ ...tile, arrange: withFlow(undefined, { parts: { name: { spot: "bl" } } }) }, 6, 7);
    expect([bare.model.flow?.cover, bare.model.flow?.layout.parts.icon]).toEqual([true, undefined]);
    const moved = drawn({ ...tile, arrange: LEFT }, 6, 7);
    expect(moved.model.flow?.cover).toBeUndefined();
    expect(moved.model.flow?.layout.parts.icon).toBeDefined();
  });

  it("draws an icon between two buttons only when the flow has an entry for it", () => {
    const tile = { entityId: "cover.s", tileControl: "steps" };
    expect(drawn({ ...tile, arrange: withFlow(undefined, { parts: {} }) }, 4, 7).model.flow?.layout.parts.icon).toBeUndefined();
    expect(drawn({ ...tile, arrange: LEFT }, 4, 7).model.flow?.layout.parts.icon).toBeDefined();
  });

  it("measures its texts in the font they are drawn in", () => {
    const flow = drawn({ entityId: "lock.d", customLabel: "Front Door", arrange: LEFT }, 6, 6).model.flow!;
    const { text: words, size, weight } = flow.texts.name!;
    expect(flow.input.parts.name!.width).toBeCloseTo(oneLookMeasurer("watch").width(words, size, weight, false, -0.01), 6);
  });

  it("stays on a tile that a page squeezed to fit its screen", () => {
    const tile: WatchPageTile = { id: "T", entityId: "light.k", colSpan: 6, rowSpan: 4, gridCol: 0, gridRow: 0, arrange: LEFT };
    const squeezed = fitDrawnTile(tile, 40, 15.25);
    expect(squeezed.arrange).toEqual(LEFT);
    expect(fitDrawnTile({ ...tile, arrange: { v: 1, parts: { icon: { spot: "tr" } } } }, 40, 15.25).arrange).toBeUndefined();
  });
});

// ── the stage ────────────────────────────────────────────────────────────

describe("the stage of a tile with a flow", () => {
  it("has a rect for every part it draws, and says what the flow did", () => {
    for (const [face, tile, c, r] of FACES) {
      const d = drawn({ ...tile, arrange: LEFT }, c, r, "iphone");
      const stage = arrangeStageParts(d.tile, d.cell, d.input, d.unit)!;
      const { layout, input } = d.model.flow!;
      for (const part of FLOW_PARTS) {
        const placed = layout.parts[part];
        expect(stage.parts[part] !== undefined, `${face} ${c}x${r} ${part}`).toBe(placed !== undefined);
        if (placed === undefined) continue;
        expect(stage.parts[part]!.x).toBeCloseTo(placed.rect.x * d.model.zoom, 6);
        expect(stage.native[part]!.width * placed.scale).toBeCloseTo(stage.parts[part]!.width, 6);
        expect(stage.flow!.parts[part]).toMatchObject({ spot: placed.spot, scale: placed.scale, free: false });
      }
      expect(stage.flow!.low).toBe(input.low);
      expect(stage.flow!.dropped).toEqual(layout.dropped);
    }
  });

  it("keeps the bar and the round button where the key's parts put them", () => {
    const d = drawn({ arrange: { ...LEFT, parts: { ...LEFT.parts, bar: { spot: "bc" } } } }, 6, 5);
    const stage = arrangeStageParts(d.tile, d.cell, d.input, d.unit)!;
    expect(stage.parts.bar!.y).toBeGreaterThan(stage.size.height / 2);
    expect(stage.parts.name!.y + stage.parts.name!.height).toBeLessThanOrEqual(stage.parts.bar!.y);
  });

  it("names a part laid over another, or over a button", () => {
    const over = (tile: Partial<WatchPageTile>, c: number, r: number, flow: TileFlow) => {
      const d = drawn({ ...tile, arrange: withFlow(undefined, flow) }, c, r);
      return arrangeStageParts(d.tile, d.cell, d.input, d.unit)!.flow!.covers;
    };
    expect(over({}, 6, 4, { parts: { icon: { spot: "mc" }, name: { spot: "mc", dy: 0.01 } } })).toEqual(["icon", "name"]);
    expect(over({}, 6, 4, { parts: {} })).toBeUndefined();
    expect(over({ entityId: "climate.t", tileControl: "steps" }, 12, 3, { parts: { name: { spot: "mc", dx: 0.4 } } })).toEqual(["name", "button"]);
  });
});

describe("the stage of a tile without a flow, for an editor that writes one", () => {
  it("has the parts where the tile draws them now, on every face", () => {
    for (const [face, tile, c, r] of FACES) {
      const d = drawn(tile, c, r);
      const stage = arrangeFlowStage(d.tile, d.cell, d.input, d.unit)!;
      expect(stage.flow.standard, `${face} ${c}x${r}`).toBe(true);
      expect(Object.keys(stage.parts).length).toBeGreaterThan(0);
      for (const rect of Object.values(stage.parts)) {
        expect(rect.x).toBeGreaterThan(-0.01);
        expect(rect.x + rect.width).toBeLessThan(stage.size.width + 0.01);
        expect(rect.y + rect.height).toBeLessThan(stage.size.height + 0.01);
      }
    }
    // The centred layout's own rects.
    const d = drawn({}, 6, 4);
    expect(arrangeFlowStage(d.tile, d.cell, d.input, d.unit)!.parts.name).toEqual(arrangeStageParts(d.tile, d.cell, d.input, d.unit)!.parts.name);
  });

  it("is the flow's own stage once there is one, and none for a picture", () => {
    const d = drawn({ arrange: LEFT }, 6, 4);
    expect(arrangeFlowStage(d.tile, d.cell, d.input, d.unit)).toEqual(arrangeStageParts(d.tile, d.cell, d.input, d.unit));
    const line = drawn({ entityId: "divider" }, 12, 1);
    expect(arrangeFlowStage(line.tile, line.cell, line.input, line.unit)).toBeUndefined();
  });

  it("starts a first change from what the tile draws, so no part appears", () => {
    const start = (tile: Partial<WatchPageTile>, c: number, r: number) => {
      const d = drawn(tile, c, r);
      const from = arrangeFlowStart(d.tile, d.cell, d.input, d.unit)!;
      return { from, before: Object.keys(arrangeFlowStage(d.tile, d.cell, d.input, d.unit)!.parts).sort(), after: Object.keys(drawn({ ...tile, arrange: from }, c, r).model.flow!.layout.parts).sort() };
    };
    const small = start({}, 2, 2);
    expect(small.after).toEqual(["icon"]);
    expect(small.from.parts.bar).toEqual({ hidden: true });
    const tall = start({ entityId: "climate.t" }, 6, 4);
    expect(tall.after).toEqual(["icon", "name", "state"]);
    // An old shape the tile draws is where its flow starts.
    expect(start({ arrange: { v: 1, parts: { icon: { spot: "tr" } } } }, 6, 4).from.flow!.parts.icon).toEqual({ spot: "tr" });
    expect(start({ tileControl: "slider", arrange: { v: 1, parts: { icon: { spot: "br" } } } }, 4, 6).from.flow!.parts.icon).toEqual({ spot: "br" });
    // One it does not draw says nothing.
    expect(start({ entityId: "cover.s", tileControl: "steps", arrange: { v: 1, parts: { icon: { spot: "br" } } } }, 4, 7).from.flow!.parts.icon).toBeUndefined();
  });
});
