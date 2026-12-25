// The stills of the other looks of shades and lights: what they say of a home
// that misses things, and that they stay inside the table.

import { describe, expect, it } from "vitest";
import { LIVE_HOME, LIVE_STATES } from "../dev/live-home.js";
import { type LiveEntity, liveFace } from "../src/watch-pages/live-tiles.js";
import { colorAt, hueOf, lampIcon, levelsThatFit, lightsFamily } from "../src/watch-pages/live/lights.js";
import { awningOf, coverOf, nameLine, shadesFamily, stopAt, wordsWidth } from "../src/watch-pages/live/shades.js";
import { type LiveStillInput, livePicture } from "../src/watch-pages/live/still.js";
import type { WatchPageTile } from "../src/watch-pages/model.js";

function text(value: unknown): string {
  if (Array.isArray(value)) return value.map(text).join("");
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value !== "object" || value === null) return "";
  const { strings, values } = value as { strings?: readonly string[]; values?: readonly unknown[] };
  return strings === undefined ? "" : strings.map((s, i) => s + (i < (values?.length ?? 0) ? text(values![i]) : "")).join("");
}
const one = (entity_id: string, state: string, attributes: Record<string, unknown> = {}): LiveEntity => ({ entity_id, state, attributes }) as LiveEntity;
/** What a face draws of one entity, asking the symbols by name. */
function drawn(face: string, entity: LiveEntity, size: readonly [number, number, number, number], device: "iphone" | "watch" = "iphone", set: Record<string, unknown> = {}): string {
  const tile = { id: "T", entityId: entity.entity_id, gridCol: 0, gridRow: 0, colSpan: size[0], rowSpan: size[1], tileControl: "live", live: { face, set } } as unknown as WatchPageTile;
  const icons = { render: (name: string) => `[${name}]` } as unknown as NonNullable<LiveStillInput["icons"]>;
  return text(livePicture({ tile, face: liveFace(face)!, device, width: size[2], height: size[3], states: { [entity.entity_id]: entity }, home: {}, icons } as LiveStillInput).body);
}
const words = (markup: string): string => markup.replace(/<[^>]*>/g, "|").replace(/\|[|\s]*/g, "|");
const FULL = { current_position: 60, supported_features: 15 };

describe("the families", () => {
  it("draw their twelve faces, a different picture each", () => {
    expect(Object.keys(shadesFamily.stills)).toEqual(["shadebuttons", "shadeslider", "shadestops", "curtain", "awning", "shaderow"]);
    expect(Object.keys(lightsFamily.stills)).toEqual(["lamp", "dimmer", "roundlight", "lightlevels", "lightcolors", "roomlights"]);
    for (const id of [...Object.keys(shadesFamily.stills), ...Object.keys(lightsFamily.stills)]) {
      const face = liveFace(id)!;
      for (const device of ["iphone", "watch"] as const) for (const [cols, rows] of face.size[device].drawn) {
        const tile = { ...face.example, id: "T", colSpan: cols, rowSpan: rows } as unknown as WatchPageTile;
        const live = text(livePicture({ tile, face, device, width: cols * 28, height: rows * 28, states: LIVE_STATES, home: LIVE_HOME }).body);
        expect(live, id).not.toMatch(/undefined|NaN|\[object|[–—]/);
        expect(live, `${id} is not drawn from the demo home`).not.toContain("Offline");
      }
    }
  });
});

describe("the buttons of a shade", () => {
  const wide = [12, 2, 361, 55] as const;
  it("have a stop only where the shade can stop", () => {
    expect(drawn("shadebuttons", one("cover.a", "open", FULL), wide)).toContain("[stop.fill]");
    expect(drawn("shadebuttons", one("cover.a", "open", { ...FULL, supported_features: 7 }), wide)).not.toContain("[stop.fill]");
  });

  it("are two on a low tile of the watch, and the one it runs to is the stop", () => {
    const low = [12, 3, 198, 45] as const;
    expect(drawn("shadebuttons", one("cover.a", "open", FULL), low, "watch")).not.toContain("[stop.fill]");
    const runs = drawn("shadebuttons", one("cover.a", "opening", FULL), low, "watch");
    expect(runs).toContain("[stop.fill]");
    expect(runs).not.toContain("[chevron.up]");
    expect(runs).toContain("[chevron.down]");
  });

  it("dim the way that is done, and all of them when it is offline", () => {
    const dims = (entity: LiveEntity) => drawn("shadebuttons", entity, wide).split("class=dim").length - 1;
    expect(dims(one("cover.a", "open", { ...FULL, current_position: 100 }))).toBe(2);
    expect(dims(one("cover.a", "opening", FULL))).toBe(0);
    expect(dims(one("cover.a", "unavailable"))).toBe(3);
  });
});

describe("a shade's stops", () => {
  it("light the one it rests at, within 3 percent", () => {
    const stops = [100, 50, 22, 0].map((value) => ({ value }));
    expect([100, 53, 54, 20, 0].map((v) => stopAt(stops, v))).toEqual([0, 1, -1, 2, 3]);
    expect(stopAt([], 50)).toBe(-1);
  });

  it("are the person's own", () => {
    expect(words(drawn("shadestops", one("cover.a", "open", FULL), [12, 3, 361, 88], "iphone", { stops: ["Cat=10", "Sun=60"] }))).toMatch(/\|Cat\|Sun\|/);
  });
});

describe("curtains and an awning", () => {
  it("have buttons and no knobs where they go to no place of their own", () => {
    const plain = one("cover.a", "open", { supported_features: 11 });
    const box = [6, 5, 175, 153] as const;
    expect(drawn("curtain", one("cover.a", "open", FULL), box)).toContain('class="kn"');
    expect(drawn("curtain", one("cover.a", "open", FULL), box)).not.toContain("[chevron.up]");
    expect(drawn("curtain", plain, box)).not.toContain('class="kn"');
    // Out, stop and in: down is out.
    expect(drawn("awning", plain, box)).toMatch(/\[chevron\.down\].*\[stop\.fill\].*\[chevron\.up\]/s);
  });

  it("read out and in the way the person says", () => {
    const entity = one("cover.a", "opening", { current_position: 30, supported_features: 15 });
    expect(awningOf(entity, "out")).toMatchObject({ v: 30, going: 1, words: "Rolling out" });
    expect(awningOf(entity, "in")).toMatchObject({ v: 70, going: -1, words: "Rolling in" });
    expect(awningOf(one("cover.a", "closed", { current_position: 0 }), "in").words).toBe("All the way out");
    expect(awningOf(one("cover.a", "unavailable"), "out")).toMatchObject({ gone: true, words: "Offline" });
    expect(coverOf(one("cover.a", "open", { supported_features: 3 }))).toMatchObject({ stops: false, slides: false, v: 100 });
  });
});

describe("lights", () => {
  it("know a color from white", () => {
    expect(hueOf(one("light.a", "on", { color_mode: "color_temp", rgb_color: [255, 160, 60], hs_color: [30, 70] }))).toBeUndefined();
    expect(hueOf(one("light.a", "on", { color_mode: "hs", hs_color: [267, 64] }))).toBe(267);
    expect(hueOf(one("light.a", "on", { color_mode: "hs", hs_color: [267, 8] }))).toBeUndefined();
    expect(hueOf(one("light.a", "on", { color_mode: "rgb", rgb_color: [0, 0, 255] }))).toBe(240);
    expect(hueOf(one("light.a", "on", { color_mode: "rgb", rgb_color: [255, 0, 255] }))).toBe(300);
  });

  it("mark the nearest color, round the end of the line too, and none that is far off", () => {
    const list = [["White", ""], ["Red", "", 0], ["Blue", "", 226]] as const;
    expect([undefined, 5, 352, 230, 120].map((hue) => colorAt(list, hue))).toEqual([0, 1, 1, 2, -1]);
  });

  it("have four levels on the watch, without the middle one of five", () => {
    expect(levelsThatFit(["Off", "Low", "Half", "Bright", "Full"], true)).toEqual(["Off", "Low", "Bright", "Full"]);
    expect(levelsThatFit(["Off", "Low", "Half", "Bright", "Full"], false)).toHaveLength(5);
    expect(levelsThatFit(["Off", "Full"], true)).toHaveLength(2);
  });

  it("wear the symbol of what they are, as the app's do", () => {
    expect(lampIcon(one("light.x", "on", { friendly_name: "Kitchen", icon: "mdi:ceiling-light-multiple" }))).toBe("lamp.ceiling.fill");
    expect(lampIcon(one("light.x", "on", { friendly_name: "Porch Ceiling", icon: "mdi:outdoor-lamp" }))).toBeUndefined();
    expect(lampIcon(one("light.x", "on", { friendly_name: "Bed Lamp" }))).toBe("lamp.table.fill");
    expect(lampIcon(one("light.x", "on", { friendly_name: "Hall" }))).toBeUndefined();
  });

  it("have a whole ring while on where they do not dim", () => {
    expect(drawn("roundlight", one("light.a", "on", { friendly_name: "Pantry", supported_color_modes: ["onoff"], color_mode: "onoff" }), [3, 4, 83, 120])).toContain("--a:100%");
    expect(drawn("roundlight", one("light.a", "off", { friendly_name: "Pantry", supported_color_modes: ["onoff"] }), [3, 4, 83, 120])).toContain("--a:0%");
  });
});

describe("words", () => {
  it("lose what stands in front before they are cut", () => {
    const name = (width: number) => words(drawn("roundlight", one("light.a", "on", { friendly_name: "Garden Party Lights" }), [3, 4, width, 120]));
    expect(name(200)).toContain("Garden Party Lights");
    expect(name(60)).toMatch(/\|Lights\|/);
    expect(words(text(nameLine("Guest Room Curtains", 100, false)))).toContain("|Curtains|");
    expect(wordsWidth("Will", 10)).toBeLessThan(wordsWidth("Moon", 10));
  });
});
