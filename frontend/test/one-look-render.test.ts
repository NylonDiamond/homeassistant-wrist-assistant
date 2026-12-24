// One Look's tile as the panel's pictures draw it (one-look/render.ts),
// against the app's own layout numbers: the derived cases D15 to D18 of the
// job's layout spec (the app's Swift layout run with the tests' fake
// measurer). The panel's tests run in node, where there is no canvas, so the
// measurer falls back to the app's own estimate of 0.55 em a character,
// which is that fake; the symbol provider here gives each symbol the
// viewBox that makes the image's extent and aspect the cases use.
//
// There is no DOM in node either, so a tile is read as the HTML lit would
// write: each part's place is the inline style its layout gave it.

import { svg } from "lit";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { HassEntityState } from "../src/ha-api.js";
import type { IconProvider } from "../src/renderer.js";
import { phonePagesLayout, phonePagesScreen } from "../src/phone-frame.js";
import type { WatchPage, WatchPageTile } from "../src/watch-pages/model.js";
import {
  type WatchPagePreviewInput,
  previewOneLook,
  previewTileCellInset,
  previewTileCornerRadius,
  renderWatchPagePreview,
  renderWatchTileFace,
  watchPreviewSideInset,
  watchPreviewTopInset,
} from "../src/watch-pages/preview.js";
import { oneLookOldSizes, oneLookTileTextScale } from "../src/watch-pages/one-look/render.js";
import { ONE_LOOK_GLASS_LOOK } from "../src/watch-pages/one-look/colour.js";
import { oneLookZoomFactor } from "../src/watch-pages/one-look/metrics.js";
import { tileWithReadyLook } from "../src/watch-pages/arrange-looks.js";
import { renderPageRowPicture } from "../src/library/row-picture.js";

/** A template's text with its values, as lit would write it. */
function text(t: unknown): string {
  if (typeof t === "symbol" || t === null || t === undefined) return "";
  if (Array.isArray(t)) return t.map(text).join("");
  if (typeof t !== "object") return String(t);
  const r = t as { strings?: readonly string[]; values?: unknown[] };
  if (r.strings === undefined) return "";
  return r.strings.map((s, i) => s + (i < (r.values?.length ?? 0) ? text(r.values![i]) : "")).join("");
}

/** The inline style of the first element with this class (and `extra` in
 * its tag, when given). */
function styleOf(html: string, cls: string, extra = ""): string | undefined {
  const tag = new RegExp(`<[a-z]+ class="${cls}(?: [^"]*)?"[^>]*?${extra}[^>]*?style=([^>]*)>`).exec(html);
  return tag?.[1]?.replace(/\s*\/$/, "");
}

/** A place written as `left:Xpx;top:Ypx;width:Wpx;height:Hpx`. */
function place(style: string | undefined): { x: number; y: number; w: number; h: number } {
  const n = (k: string) => Number(new RegExp(`(?:^|;)${k}:(-?[\\d.]+)px`).exec(style ?? "")?.[1]);
  return { x: n("left"), y: n("top"), w: n("width"), h: n("height") };
}

/**
 * Symbols with the viewBoxes that give their images (ink plus Apple's
 * margin, 0.26 em across and 0.24 em up and down) the cases' sizes: the
 * phone's bulb an extent of 1.25 and an aspect of 0.7, the watch's 1.3 and
 * 0.7, and the round ones 1.25 and 1. Each draws as a rect in the hex it
 * is given, so the glyph's colour can be read.
 */
const BOXES: Record<string, [number, number]> = {
  lightbulb: [13.53, 22.22], "lightbulb.fill": [13.53, 22.22],
  "lightbulb.slash": [13.53, 22.22], "lightbulb.slash.fill": [13.53, 22.22],
  person: [21.78, 22.22], "person.fill": [21.78, 22.22],
  "play.fill": [21.78, 22.22], "pause.fill": [21.78, 22.22], "play.circle": [21.78, 22.22], "play.circle.fill": [21.78, 22.22],
};
function provider(boxes: Record<string, [number, number]> = BOXES): IconProvider {
  return {
    render: (name: string, size: number, colour: string) => {
      const box = boxes[name];
      return box === undefined ? undefined : svg`<svg width=${size} height=${size} viewBox=${`0 0 ${box[0]} ${box[1]}`} data-n=${name} fill=${colour}><rect /></svg>`;
    },
    available: () => true,
    names: () => Object.keys(boxes),
  };
}
/** The watch's bulb: an image of extent 1.3 and aspect 0.7. */
const WATCH_BULB: Record<string, [number, number]> = { ...BOXES, lightbulb: [14.3, 23.32], "lightbulb.fill": [14.3, 23.32] };

const page: WatchPage = { id: "P", name: "P", items: [], tileGap: "large" };
const entity = (entityId: string, state: string, attributes: Record<string, unknown> = {}): Record<string, HassEntityState> => ({
  [entityId]: { entity_id: entityId, state, attributes, last_changed: "", last_updated: "" },
});
const tile = (entityId: string, extra: Partial<WatchPageTile> = {}): WatchPageTile => ({ id: "T", entityId, colSpan: 6, rowSpan: 4, ...extra });

/** The iPhone look on the default iPhone: a 6 x 4 cell is 189 by 125.33 on
 * One Look's 29.83 point unit, drawn 5 in a side at 179 by 115.33. */
// The numbers in this file are the mock's, whose iPhone gap is 12: the Large Tile gap.
const LARGE_GAP = { tileGap: "large" };
const phone = phonePagesLayout(undefined, { look: "iphone" });
const PHONE_UNIT = (380 - 22) / 12;
const PHONE_CELL = { width: 6 * PHONE_UNIT + 10, height: 4 * PHONE_UNIT + 6 };
/** The Ultra: a 15.5 point unit, a 6 x 4 cell 103 by 68, drawn at 102 by
 * 67. */
const WATCH_UNIT = 15.5;
const WATCH_CELL = { width: 6 * WATCH_UNIT + 10, height: 4 * WATCH_UNIT + 6 };

function onPhone(t: WatchPageTile, states: Record<string, HassEntityState>, icons = provider()): string {
  const input: WatchPagePreviewInput = { page, pages: [page], screen: phonePagesScreen(phone), phone, states, icons, scale: 1 };
  return text(renderWatchTileFace(t, PHONE_CELL, input, PHONE_UNIT));
}
function onWatch(t: WatchPageTile, states: Record<string, HassEntityState>, icons = provider(WATCH_BULB)): string {
  const input: WatchPagePreviewInput = { page, pages: [page], screen: { width: 211, height: 251 }, states, icons, scale: 1 };
  return text(renderWatchTileFace(t, WATCH_CELL, input, WATCH_UNIT));
}

describe("which look a picture draws", () => {
  it("is One Look unless the picture says otherwise or the app is older than 3.2.0", () => {
    expect(previewOneLook({})).toBe("watch");
    expect(previewOneLook({ phone })).toBe("phone");
    expect(previewOneLook({ appVersion: "3.2.0" })).toBe("watch");
    expect(previewOneLook({ appVersion: "1.0.0" })).toBeUndefined();
    expect(previewOneLook({ oneLook: false })).toBeUndefined();
  });

  it("keeps the old tile look when One Look is off", () => {
    const t = tile("light.kitchen", { customLabel: "Kitchen" });
    const states = entity("light.kitchen", "on", { brightness: 189 });
    const old = text(renderWatchTileFace(t, WATCH_CELL, { page, pages: [page], screen: { width: 211, height: 251 }, states, scale: 1, oneLook: false }, WATCH_UNIT));
    expect(old).toContain("wp-glass");
    expect(old).not.toContain("ol-tile");
    expect(onWatch(t, states)).toContain("ol-tile");
  });
});

describe("a tile that is its own slider (TileSliderFace)", () => {
  // As the devices draw it, in glass.
  beforeAll(() => { ONE_LOOK_GLASS_LOOK.on = true; });
  afterAll(() => { ONE_LOOK_GLASS_LOOK.on = false; });
  const slider = tile("light.a", { customLabel: "Kitchen", tileControl: "slider" });
  const dims = (percent: number) => entity("light.a", "on", { brightness: Math.round(percent * 2.55), supported_color_modes: ["brightness"] });
  const off = entity("light.a", "off", { supported_color_modes: ["brightness"] });
  /** What stands on the tile: its icon, its words and its button. */
  const content = (out: string) => out.slice(out.indexOf('<span class="ol-content"'), out.indexOf('<span class="ol-rim"'));
  const button = (t: WatchPageTile): WatchPageTile => { const { tileControl: _, ...rest } = t; return { ...rest, stateBarStyle: "Fill" } as WatchPageTile; };

  it("fills from the bottom to its level, and says it once", () => {
    const out = onPhone(slider, dims(50));
    expect(out).toContain('data-ol-level=50');
    expect(out).toMatch(/class="ol-slider-fill" style=height:50%/);
    expect(out.match(/Kitchen/g)).toHaveLength(1);
    expect(out).not.toContain("ol-bar");
  });

  it("has the icon and the words of the button, on and off, in every layout", () => {
    for (const draw of [onPhone, onWatch]) {
      for (const look of ["standard", "left", "big", "corners", "top", "bigicon", "icon", "text"] as const) {
        for (const color of ["#F5E050", "#3D8BFD", undefined]) {
          const t = tileWithReadyLook({ ...slider, ...(color === undefined ? {} : { color }) }, look);
          // Its "Off" stands in the room of "100%", so a slide moves nothing.
          const same = (out: string) => content(out).replace(/(class="ol-state[^>]*height:)[\d.]+px/, "$1");
          for (const states of [dims(100), off]) expect(same(draw(t, states)), `${look} ${color}`).toBe(same(draw(button(t), states)));
        }
      }
    }
  });

  it("says its level at every size, on a narrow tile too", () => {
    for (const draw of [onPhone, onWatch]) for (const [colSpan, rowSpan] of [[4, 3], [4, 4], [6, 3], [6, 4]] as const) {
      for (const name of ["Kitchen", "Living Room", "Ceiling"]) for (const percent of [8, 50, 100]) {
        const out = draw({ ...slider, colSpan, rowSpan, customLabel: name } as WatchPageTile, dims(percent));
        expect(out, `${name} ${colSpan}x${rowSpan} ${percent}`).toMatch(new RegExp(`>${percent}<`));
        expect(out).toContain('data-part=icon');
      }
    }
  });

  it("is the button's own color at full, and its glass when off", () => {
    const t = { ...slider, color: "#F5E050" };
    const ground = (out: string) => /background:([^;]*)/.exec(out)![1];
    expect(ground(onPhone(t, off))).toBe(ground(onPhone(button(t), off)));
    const wash = /class="ol-layer ol-glass" style=background:([^>]*)>/.exec(onPhone(button(t), dims(100)))![1]!;
    expect(onPhone(t, dims(100))).toContain(`height:100%;background:${wash}`);
  });

  it("leaves the words and the icon out of the line at its edge", () => {
    const at = (percent: number) => onPhone({ ...slider, color: "#3D8BFD" }, dims(percent));
    const lines = (out: string) => out.match(/class="ol-slider-edge"/g)?.length ?? 0;
    const all = [...Array(96).keys()].map((n) => at(2 + n));
    // Clear of them it is one line from side to side, else a piece on each side, soft at the words.
    const clear = all.filter((out) => lines(out) === 1 && !out.includes("linear-gradient(90deg"));
    const met = all.filter((out) => lines(out) === 2);
    expect(clear.length).toBeGreaterThan(5);
    expect(met.length).toBeGreaterThan(5);
    expect(met[0]).toContain("linear-gradient(90deg");
    expect(lines(at(100))).toBe(0);
  });

  it("moves nothing but the light and the figure at any level", () => {
    // Where each thing stands and the size of every text.
    const still = (out: string) => (out.match(/(?:left|top):-?[\d.]+px;top:[^;>]*|font:[^;>]*/g) ?? []).join("\n");
    const at = [3, 8, 40, 100].map((level) => still(onPhone(slider, dims(level))));
    expect(at[0]).toContain("font:");
    for (const one of at) expect(one).toEqual(at[0]);
  });

  it("has no light while off, and says Off", () => {
    const out = onPhone(slider, off);
    expect(out).toContain('data-ol-level=0');
    expect(out).toContain("Off");
    expect(out).not.toContain("ol-slider-fill");
  });

  it("is a slider on the watch too, and stays a button when too small and for a light with no brightness", () => {
    expect(onWatch(slider, dims(50))).toMatch(/data-ol-level=\d/);
    expect(onPhone({ ...slider, rowSpan: 2 }, dims(50))).not.toMatch(/data-ol-level=\d/);
    expect(onPhone(slider, entity("light.a", "on", { supported_color_modes: ["onoff"] }))).not.toMatch(/data-ol-level=\d/);
    expect(onPhone(tile("light.a"), dims(50))).not.toMatch(/data-ol-level=\d/);
  });

  it("draws a fan, a shade, a valve and a player the same way, with their own words", () => {
    const draws = (id: string, state: string, attributes: Record<string, unknown>) =>
      onPhone(tile(id, { customLabel: "Mine", tileControl: "slider" }), entity(id, state, attributes));
    const fan = draws("fan.a", "on", { percentage: 66, supported_features: 1 });
    expect(fan).toContain('data-ol-level=66');
    expect(fan).toMatch(/class="ol-slider-fill" style=height:66%/);
    expect(draws("cover.a", "closed", { current_position: 0, supported_features: 15 })).toContain("Closed");
    expect(draws("valve.a", "open", { current_position: 100, supported_features: 15 })).toContain("Open");
    const player = draws("media_player.a", "playing", { volume_level: 0.35, supported_features: 4, friendly_name: "Kitchen", entity_picture: "/a.jpg" });
    expect(player).toContain('data-ol-level=35');
    expect(player).toContain("Mine");
    expect(player).toContain("data-accessory=playPause");
    expect(player).not.toContain("ol-art");
    expect(fan).not.toContain("ol-acc");
    // One that does not play is quiet.
    const paused = draws("media_player.a", "paused", { volume_level: 0.35, supported_features: 4 });
    const fill = (out: string) => /class="ol-slider-fill" style=([^>]*)>/.exec(out)![1];
    expect(fill(paused)).toBe(`${fill(player)};opacity:0.5`);
    expect(draws("cover.a", "open", { supported_features: 3 })).not.toMatch(/data-ol-level=\d/);
  });
});

describe("a tile with two buttons, a player and the hub's tiles (controlLayer)", () => {
  const both = [onPhone, onWatch];
  const at = (id: string, tileControl: string, colSpan: number, rowSpan: number, extra: Record<string, unknown> = {}) =>
    tile(id, { customLabel: "Mine", tileControl, colSpan, rowSpan, ...extra });

  it("draws a shade's up and down, and a thermostat's − and + with its set value", () => {
    for (const draw of both) {
      const shade = draw(at("cover.a", "steps", 6, 4), entity("cover.a", "open", { current_position: 40, supported_features: 15 }));
      expect(shade).toContain("40%");
      expect(shade.match(/ol-ctl-button/g)).toHaveLength(2);
      const heat = draw(at("climate.a", "steps", 12, 3), entity("climate.a", "heat", { temperature: 70, current_temperature: 68, min_temp: 45, max_temp: 90 }));
      expect(heat).toContain("70°");
      expect(heat).toContain("Now 68°");
      // Too small, it stays the tile it was.
      expect(draw(at("cover.a", "steps", 3, 3), entity("cover.a", "open", { current_position: 40 }))).not.toContain("ol-ctl-button");
    }
  });

  it("draws what a player plays, with its buttons by its shape", () => {
    const playing = entity("media_player.a", "playing", { media_title: "Harvest Moon", media_artist: "Neil Young", entity_picture: "/api/a.jpg" });
    for (const draw of both) {
      const bar = draw(at("media_player.a", "player", 12, 3), playing);
      expect(bar).toContain("Harvest Moon");
      expect(bar).toContain("Neil Young");
      expect(bar).toContain("ol-ctl-art");
      expect(draw(at("media_player.a", "player", 12, 3), entity("media_player.a", "idle", {}))).toContain("Nothing playing");
    }
  });

  it("draws the hub's search bar and its favorites by their names", () => {
    const states = entity("media_player.a", "idle", {});
    for (const draw of both) {
      expect(draw(tile("music_hub.x", { tileControl: "search", colSpan: 12, rowSpan: 2 }), states)).toContain("Search music");
      expect(draw(tile("music_hub.x", { tileControl: "favorites", colSpan: 12, rowSpan: 3 }), states)).toContain("Favorites");
    }
  });

  it("draws a speaker out of the music as off, and one in it at its volume", () => {
    const speaker = at("media_player.a", "speaker", 4, 5);
    expect(onPhone(speaker, entity("media_player.a", "idle", { volume_level: 0.4 }))).toContain("data-ol-level=0");
    expect(onPhone(speaker, entity("media_player.a", "playing", { volume_level: 0.4 }))).toContain("data-ol-level=40");
  });
});

describe("One Look's grid in a picture (OneLookGrid)", () => {
  it("draws a tile in from its cell on both devices, a header and a spacer keeping the whole cell", () => {
    const light = tile("light.a");
    expect(previewTileCellInset({}, light, 103, 68)).toBe(0.5);
    expect(previewTileCellInset({ phone, page: LARGE_GAP }, light, 189, 125)).toBe(5);
    expect(previewTileCellInset({ phone: phonePagesLayout(undefined, { look: "watch" }), page: LARGE_GAP }, light, 189, 125)).toBe(5);
    expect(previewTileCellInset({ phone }, tile("divider.line.light"), 189, 125)).toBe(0);
    expect(previewTileCellInset({ phone }, tile("spacer.1"), 189, 125)).toBe(0);
  });

  it("rounds a tile by its drawn size: up to 22 at a third on the iPhone, up to 12 at 0.17 on the watch", () => {
    expect(previewTileCornerRadius({ phone }, PHONE_CELL.width, PHONE_CELL.height)).toBe(22);
    expect(previewTileCornerRadius({ phone, page: LARGE_GAP }, 60, 60)).toBeCloseTo(50 / 3, 5);
    expect(previewTileCornerRadius({ phone }, 60, 60)).toBeCloseTo(59 / 3, 5);
    expect(previewTileCornerRadius({}, WATCH_CELL.width, WATCH_CELL.height)).toBeCloseTo(11.39, 2);
    expect(previewTileCornerRadius({}, 30, 30, 0)).toBeCloseTo(5.1, 5);
  });

  it("moves the grid out by the cell inset so the drawn edges stay where the look puts them", () => {
    expect(watchPreviewSideInset({})).toBe(1.5);
    // The iPhone look's pages area is 12 in; One Look pads the grid 11.
    expect(watchPreviewSideInset({ phone, page: LARGE_GAP })).toBe(-1);
    expect(watchPreviewTopInset({ phone, page: LARGE_GAP })).toBe(3);
    // The Watch look's is 6 in; One Look pads it 1.
    const watchLook = phonePagesLayout(undefined, { look: "watch" });
    expect(watchPreviewSideInset({ phone: watchLook, page: LARGE_GAP })).toBe(-5);
    expect(watchPreviewTopInset({ phone: watchLook, page: LARGE_GAP })).toBe(0);
    expect(watchPreviewTopInset({})).toBe(34);
    // One Look's unit on the iPhone look: (402 - 22 - 22) / 12.
    expect((phonePagesScreen(phone).width - 2 * watchPreviewSideInset({ phone, page: LARGE_GAP }) - 22) / 12).toBeCloseTo(29.833, 3);
    // The standard gap draws each tile in less, so the grid pads itself more,
    // and the tiles' outer edges stay on the same 16.
    const standard = phonePagesLayout(undefined, { look: "iphone" });
    expect(watchPreviewSideInset({ phone: standard })).toBe(3.5);
    expect(watchPreviewTopInset({ phone: standard })).toBe(7.5);
  });
});

describe("the old look's sizes (takeOldSizes)", () => {
  it("grows the iPhone look's text with its unit and caps a Home sized name at 15", () => {
    expect(oneLookTileTextScale(PHONE_UNIT, "iphone")).toBeCloseTo(1.6574, 4);
    expect(oneLookTileTextScale(30.5, "watch")).toBe(1.5);
    expect(oneLookTileTextScale(15.5, "watch")).toBe(1);
    const sizes = oneLookOldSizes(tile("light.a"), PHONE_CELL, 6, PHONE_UNIT, "iphone");
    expect(sizes.nameSize).toBe(15);
    expect(sizes.iconSize).toBeCloseTo(52.64, 2);
    expect(sizes.iconOffset).toBe(-4);
  });

  it("gives the Ultra's 6 x 4 bulb 36 points, its name 10, lifted 3", () => {
    expect(oneLookOldSizes(tile("light.a"), WATCH_CELL, 6, WATCH_UNIT, "watch")).toEqual({ nameSize: 10, iconSize: 36, iconOffset: -3 });
  });

  it("reads a set State Size in points, scaled like the name", () => {
    expect(oneLookOldSizes(tile("light.a", { badgeFontSizeOverride: 13 }), WATCH_CELL, 6, WATCH_UNIT, "watch").stateSize).toBe(13);
    const phone = oneLookOldSizes(tile("light.a", { badgeFontSizeOverride: 13, labelFontSizeOverride: 13 }), PHONE_CELL, 6, PHONE_UNIT, "iphone");
    expect(phone.stateSize).toBe(phone.nameSize);
  });
});

describe("a light in One Look", () => {
  const states = entity("light.kitchen", "on", { brightness: 189 });
  const t = tile("light.kitchen", { customLabel: "Kitchen", color: "#8F7BEA" });

  // The iPhone draws the watch's tile at its virtual size, the zoom bigger
  // (`OneLookZoom`): 1.854 on this grid, its row of 380 over the 46 mm
  // watch's 205. Every number below is the watch's times that.
  it("puts the glyph where the old look drew its bulb, as big (D17)", () => {
    const html = onPhone(t, states);
    expect(html).toContain('data-ol-mode=centred');
    expect(place(styleOf(html, "ol-glyph"))).toEqual({ x: 49.19, y: 11.79, w: 80.62, h: 80.62 });
    // The image fitted in the middle 86%: its ink 1.01 em of an image 1.25
    // em tall.
    expect(html).toMatch(/<svg width=56\.02 height=56\.02 viewBox=0 0 13\.53 22\.22 data-n=lightbulb\.fill fill=#FFF8EA>/);
    // The halo behind the bare glyph: 1.5 times it, brighter while lit.
    expect(place(styleOf(html, "ol-halo"))).toEqual({ x: 29.03, y: -8.36, w: 120.93, h: 120.93 });
    expect(styleOf(html, "ol-halo")).toContain("rgba(255, 255, 255, 0.32)");
  });

  it("draws the glyph in its own Icon color, on and off, and the tile keeps its color", () => {
    const red = tile("light.kitchen", { customLabel: "Kitchen", color: "#8F7BEA", glyphColorHex: "#FF1800" });
    const on = onPhone(red, states);
    expect(on).toMatch(/data-n=lightbulb\.fill fill=#FF1800>/);
    expect(on).not.toContain("fill=#FFF8EA");
    expect(onPhone(red, entity("light.kitchen", "off"))).toMatch(/data-n=lightbulb fill=#FF1800>/);
    // A gradient draws its first color; anything that does not parse is Auto.
    expect(onPhone(tile("light.kitchen", { glyphColorHex: "GRADIENT|#00FF00|#000000" }), states)).toMatch(/fill=#00FF00>/);
    expect(onPhone(tile("light.kitchen", { color: "#8F7BEA", glyphColorHex: "#RAINBOW" }), states)).toMatch(/data-n=lightbulb\.fill fill=#FFF8EA>/);
  });

  it("draws a state's own Icon color over the tile's, in that state only", () => {
    const own = tile("light.kitchen", { color: "#8F7BEA", glyphColorHex: "#FF1800", stateGlyphColors: { off: "#0A84FF" }, usesStateIcons: true });
    expect(onPhone(own, entity("light.kitchen", "off"))).toMatch(/data-n=lightbulb fill=#0A84FF>/);
    expect(onPhone(own, states)).toMatch(/data-n=lightbulb\.fill fill=#FF1800>/);
    // With no tile Icon color, a state without its own keeps the look's ink.
    const only = tile("light.kitchen", { color: "#8F7BEA", stateGlyphColors: { off: "#0A84FF" }, usesStateIcons: true });
    expect(onPhone(only, states)).toMatch(/data-n=lightbulb\.fill fill=#FFF8EA>/);
  });

  it("writes its state top left and its name centred at the bottom on one line", () => {
    const html = onPhone(t, states);
    expect(place(styleOf(html, "ol-state"))).toEqual({ x: 10.38, y: 17.61, w: 49.05, h: 25.95 });
    expect(html).toContain('class="ol-figure"');
    // The watch's 14 pt figure and 10 pt name, zoomed.
    expect(html).toMatch(/font:700 25\.95px\/1 "WA Inter"[^>]*>74<\/span><span class="ol-unit"[^>]*>%<\/span>/);
    expect(place(styleOf(html, "ol-text centred"))).toEqual({ x: 5.56, y: 83.08, w: 167.88, h: 21.87 });
    expect(html).toMatch(/class="ol-name" style=height:21\.87px;font:500 18\.54px\/21\.87px "WA Inter"[^>]*>Kitchen<\/span>/);
  });

  it("fills the bar across the top to its brightness, a pale tint of its colour", () => {
    const html = onPhone(t, states);
    expect(place(styleOf(html, "ol-bar"))).toEqual({ x: 11.12, y: 7.41, w: 156.76, h: 5.56 });
    // 74% of 156.76.
    expect(styleOf(html, "ol-bar-fill")).toContain("width:116px");
    expect(styleOf(html, "ol-bar-fill")).toMatch(/background:rgba\(\d+, \d+, \d+, 0\.7\)/);
  });

  it("is drawn on the watch at the watch's sizes, its bar 3 high (D16)", () => {
    const desk = tile("light.desk", { customLabel: "Desk Lamp" });
    const html = onWatch(desk, entity("light.desk", "on", { brightness: 204 }));
    expect(place(styleOf(html, "ol-bar"))).toEqual({ x: 6, y: 4, w: 90, h: 3 });
    expect(place(styleOf(html, "ol-glyph"))).toEqual({ x: 26.54, y: 6.04, w: 48.92, h: 48.92 });
    expect(place(styleOf(html, "ol-state"))).toEqual({ x: 6.03, y: 9.5, w: 28.22, h: 14 });
    expect(place(styleOf(html, "ol-text centred"))).toEqual({ x: 3, y: 49.17, w: 96, h: 11.8 });
    // No soft shadow under text on the watch.
    expect(html).not.toContain("text-shadow");
    // The watch's own corners, and no under-glow.
    expect(html).toContain("border-radius:11.39px");
    expect(html).not.toContain("box-shadow:0 12px");
  });

  it("is graphite with its bulb in amber while off, with no bar", () => {
    const html = onPhone(tile("light.kitchen", { customLabel: "Kitchen" }), entity("light.kitchen", "off"));
    expect(html).toContain("linear-gradient(135deg, #25262A 0%, #202125 55%, #1D1E21 100%)");
    expect(html).toMatch(/data-n=lightbulb fill=#F5C27A/);
    expect(html).not.toContain("ol-bar-fill");
    expect(html).toMatch(/class="ol-line ol-word"[^>]*>Off<\/span>/);
  });

  it("says Offline over a quiet ground, its content at half and its bulb crossed out", () => {
    const html = onPhone(t, entity("light.kitchen", "unavailable"));
    expect(html).toContain("linear-gradient(135deg, #18191C 0%, #18191C 55%, #18191C 100%)");
    expect(html).toContain('class="ol-content" style=opacity:0.5');
    // Drawn off, so the outline bulb, crossed out.
    expect(html).toContain("data-n=lightbulb.slash ");
    expect(html).toMatch(/>Offline<\/span>/);
  });

  it("puts its state in a capsule with the Pill style", () => {
    const html = onPhone({ ...t, stateValueLabelStyle: "Pill" }, states);
    expect(html).toContain('class="ol-state pill"');
    expect(styleOf(html, "ol-state pill")).toContain("background:rgba(0, 0, 0, 0.22)");
  });

  it("fills from the left to its brightness with the Fill style, and keeps no bar", () => {
    const html = onPhone({ ...t, stateBarStyle: "Fill" }, states);
    expect(html).not.toContain('class="ol-bar"');
    expect(styleOf(html, "ol-fill")).toContain(`width:${Math.round(179 * 0.74 * 100) / 100}px`);
    expect(html).toContain('class="ol-edge"');
  });
});

describe("the other parts", () => {
  it("draws a moved button where its layout puts it, and none while it is hidden", () => {
    const moved = tile("media_player.music", { customLabel: "Music", arrange: { v: 1, parts: { button: { spot: "bl", scale: 1.2 } } } });
    const at = place(styleOf(onPhone(moved, entity("media_player.music", "playing")), "ol-acc"));
    // The watch's 20 pt disc at 1.2, zoomed 1.854 (`OneLookZoom`).
    expect(at.w).toBeCloseTo(44.49, 1);
    expect(at.x).toBeLessThan(40);
    expect(at.y).toBeGreaterThan(40);
    const gone = tile("media_player.music", { customLabel: "Music", arrange: { v: 1, parts: { button: { hidden: true } } } });
    expect(onPhone(gone, entity("media_player.music", "playing"))).not.toContain("data-accessory=playPause");
  });

  it("draws a moved bar where its layout puts it, and none while it is hidden", () => {
    const lit = entity("light.a", "on", { brightness: 128 });
    const plain = place(styleOf(onPhone(tile("light.a", { customLabel: "A" }), lit), "ol-bar"));
    const moved = place(styleOf(onPhone(tile("light.a", { customLabel: "A", arrange: { v: 1, parts: { bar: { spot: "bc" } } } }), lit), "ol-bar"));
    expect(moved.y).toBeGreaterThan(plain.y + 20);
    expect(onPhone(tile("light.a", { customLabel: "A", arrange: { v: 1, parts: { bar: { hidden: true } } } }), lit)).not.toContain("ol-bar");
  });

  it("draws a player's play or pause top right, its glyph half the disc (D18)", () => {
    const music = tile("media_player.music", { customLabel: "Music" });
    const html = onPhone(music, entity("media_player.music", "playing"));
    expect(html).toContain("data-accessory=playPause");
    // The watch's 20 pt disc, zoomed.
    expect(place(styleOf(html, "ol-acc"))).toEqual({ x: 131.55, y: 10.38, w: 37.07, h: 37.07 });
    expect(html).toContain("data-symbol=pause.fill");
    expect(html).toMatch(/>Playing<\/span>/);
  });

  it("scales the round button by Status Icon Size", () => {
    const music = tile("media_player.music", { customLabel: "Music", statusIconSizeOverride: 21 });
    const html = onPhone(music, entity("media_player.music", "paused"));
    // 21 over the old 15 is 1.4, the most it grows: the watch's 28, zoomed.
    expect(place(styleOf(html, "ol-acc")).w).toBeCloseTo(51.9, 1);
    expect(html).toContain("data-symbol=play.fill");
  });

  it("draws a person's photo round at 1.35 times the bulb, shrunk to clear the name", () => {
    const chen = tile("person.chen", { customLabel: "Chen" });
    const html = onWatch(chen, entity("person.chen", "not_home", { entity_picture: "/api/chen.jpg" }));
    expect(html).toContain('class="ol-photo"');
    // D15's 48.6 point photo, centred 3 above the middle, shrunk until it
    // clears the name. D15 has the name at One Look's 11.5; a drawn tile's
    // is the old look's 10 (11.8 high, its top at 49.17). With "Away" in
    // Inter, measured from the font's own widths, that leaves the photo
    // 27.18 across.
    expect(place(styleOf(html, "ol-photo"))).toEqual({ x: 37.41, y: 16.91, w: 27.18, h: 27.18 });
    expect(html).toMatch(/>Away<\/span>/);
  });

  it("draws a camera showing its picture as the picture alone, on the camera's ground", () => {
    const cam = tile("camera.porch", { customLabel: "Porch", cameraDisplayMode: "preview", cameraFillMode: "fill" });
    const html = onPhone(cam, entity("camera.porch", "idle", { entity_picture: "/api/porch.jpg" }));
    expect(html).toContain("#222222");
    expect(html).toContain('class="wp-snap"');
    expect(html).not.toContain("ol-glyph");
    expect(html).not.toContain("Porch");
  });

  it("draws the user's border only when it is thick enough to show", () => {
    const thin = onPhone(tile("light.a", { color: "#FF3B30", borderStyle: "line", borderThickness: "medium" }), entity("light.a", "on"));
    expect(thin).toContain('class="wp-rim"');
    const hairline = onPhone(tile("light.a", { color: "#FF3B30", borderStyle: "line", borderThickness: "extraThin" }), entity("light.a", "on"));
    expect(hairline).not.toContain('class="wp-rim"');
    // The rim is always there.
    expect(hairline).toContain('class="ol-rim"');
  });
});

describe("every picture of a page", () => {
  const items: WatchPageTile[] = [
    { id: "A", entityId: "light.a", gridRow: 0, gridCol: 0, colSpan: 6, rowSpan: 4, customLabel: "Lamp" },
    { id: "H", entityId: "divider.line.light", gridRow: 4, gridCol: 0, colSpan: 12, rowSpan: 1 },
  ];
  const shown: WatchPage = { ...page, items };
  const states = entity("light.a", "on", { brightness: 128 });

  it("draws One Look's tiles in a page preview, a header keeping its own face", () => {
    const html = text(renderWatchPagePreview({ page: shown, pages: [shown], screen: { width: 208, height: 248 }, states, scale: 1 }));
    expect(html).toContain("ol-tile");
    expect(html).toContain("wp-divider");
    const old = text(renderWatchPagePreview({ page: shown, pages: [shown], screen: { width: 208, height: 248 }, states, scale: 1, oneLook: false }));
    expect(old).not.toContain("ol-tile");
  });

  it("draws them in a library row's picture, kept apart from the old look's", () => {
    const html = text(renderPageRowPicture({ page: shown, pages: [shown], states }));
    expect(html).toContain("ol-tile");
  });
});

describe("every kind at every size", () => {
  const kinds: [string, string, Record<string, unknown>][] = [
    ["light.a", "on", { brightness: 128 }], ["switch.a", "off", {}], ["fan.a", "on", { percentage: 40 }],
    ["cover.a", "open", { current_position: 35 }], ["lock.a", "locked", {}],
    ["climate.a", "heat", { current_temperature: 21.5, temperature: 22, supported_features: 9 }],
    ["sensor.a", "735", { unit_of_measurement: "ppm" }], ["binary_sensor.a", "off", { device_class: "motion" }],
    ["weather.a", "sunny", { temperature: 62 }], ["media_player.a", "paused", { volume_level: 0.4, media_title: "Song" }],
    ["person.a", "home", {}], ["vacuum.a", "docked", { battery_level: 82 }], ["timer.a", "idle", {}],
    ["scene.a", "2026-10-24T10:00:00+00:00", {}], ["script.a", "off", {}], ["automation.a", "on", {}],
    ["input_number.a", "2.5", { step: 0.5, unit_of_measurement: "min" }], ["input_select.a", "Movie", {}],
    ["alarm_control_panel.a", "armed_home", {}], ["remote.a", "on", {}], ["lawn_mower.a", "mowing", {}],
    ["update.a", "on", {}], ["button.a", "unknown", {}], ["light.gone", "unavailable", {}],
  ];
  const virtual = ["camera.a", "multicam.a", "music_hub.a", "point_control.a", "assist.a", "http_action.a", "page.a", "status_page.a", "macro.a", "light.missing"];
  const sizes: [number, number][] = [[1, 1], [2, 2], [3, 3], [4, 2], [6, 2], [6, 4], [12, 1], [12, 8]];
  const states = Object.assign({}, ...kinds.map(([id, s, a]) => entity(id, s, a)), entity("camera.a", "idle", { entity_picture: "/c.jpg" })) as Record<string, HassEntityState>;

  it("draws each One Look tile without throwing, its glyph and text inside the tile", () => {
    for (const [device, unit] of [["phone", PHONE_UNIT], ["watch", WATCH_UNIT]] as const) {
      for (const [c, r] of sizes) {
        const cell = { width: c * unit + 2 * (c - 1), height: r * unit + 2 * (r - 1) };
        const inset = device === "phone" ? 5 : 0.5;
        for (const id of [...kinds.map((k) => k[0]), ...virtual]) {
          const t = tile(id, { colSpan: c, rowSpan: r, ...(id === "camera.a" ? { cameraDisplayMode: "preview" } : {}) });
          const input: WatchPagePreviewInput = { page, pages: [page], screen: device === "phone" ? phonePagesScreen(phone) : { width: 211, height: 251 }, states, icons: provider(), scale: 1, ...(device === "phone" ? { phone } : {}) };
          const html = text(renderWatchTileFace(t, cell, input, unit));
          expect(html, `${device} ${id} ${c}x${r}`).toContain("ol-tile");
          const name = place(styleOf(html, "ol-text(?: centred)?"));
          // The layout's half point of slack is in its own points, which the
          // iPhone draws the zoom bigger (`OneLookZoom`).
          const slack = 0.51 * oneLookZoomFactor(device, unit);
          if (Number.isFinite(name.x)) {
            expect(name.y + name.h, `${device} ${id} ${c}x${r} text`).toBeLessThanOrEqual(cell.height - 2 * inset + slack);
            expect(name.y, `${device} ${id} ${c}x${r} text`).toBeGreaterThanOrEqual(-slack);
          }
        }
      }
    }
  });
});

describe("the app's own names and symbols", () => {
  const SYMBOLS: Record<string, [number, number]> = {
    ...BOXES,
    "hand.point.up.left": [21.78, 22.22], "hand.point.up.left.fill": [21.78, 22.22],
    link: [21.78, 22.22], "link.fill": [21.78, 22.22],
    leaf: [21.78, 22.22], "leaf.fill": [21.78, 22.22],
    "music.note.house": [21.78, 22.22], "music.note.house.fill": [21.78, 22.22],
  };
  const symbolOf = (html: string) => /class="ol-glyph" data-symbol=([^ >]+)/.exec(html)?.[1];
  const namesOf = (html: string) => [...html.matchAll(/class="ol-name"[^>]*>([^<]*)</g)].map((m) => m[1]);

  it("names a point control, a music hub, a macro and an inbox when the label is empty", () => {
    const icons = provider(SYMBOLS);
    expect(namesOf(onPhone(tile("point_control.a", { customLabel: "" }), {}, icons))).toEqual(["Point Control"]);
    expect(namesOf(onPhone(tile("music_hub.a", { customLabel: "" }), {}, icons))).toEqual(["Music"]);
    expect(namesOf(onPhone(tile("macro.a"), {}, icons))).toEqual(["Macro"]);
    expect(namesOf(onPhone(tile("webhook_inbox.garage"), {}, icons))).toEqual(["Inbox"]);
    expect(namesOf(onPhone(tile("macro.a", { customLabel: "Morning" }), {}, icons))).toEqual(["Morning"]);
  });

  it("fills a point control's hand and a macro's link, as their models ask", () => {
    const icons = provider(SYMBOLS);
    expect(symbolOf(onPhone(tile("point_control.a"), {}, icons))).toBe("hand.point.up.left.fill");
    expect(symbolOf(onPhone(tile("macro.a"), {}, icons))).toBe("link.fill");
  });

  it("fills a special kind's own icon by One Look's rule, not the old look's", () => {
    // A mower's sensor tile fills its icon unless a state's icon stands in.
    const states = entity("lawn_mower.a", "mowing");
    expect(symbolOf(onPhone(tile("lawn_mower.a", { icon: "leaf" }), states, provider(SYMBOLS)))).toBe("leaf.fill");
    expect(symbolOf(onPhone(tile("lawn_mower.a", { usesStateIcons: true, stateIcons: { mowing: "leaf" } }), states, provider(SYMBOLS)))).toBe("leaf");
  });

  it("keeps a spacer's own corners, the watch's on its whole cell", () => {
    const html = onPhone(tile("spacer.a", { colSpan: 6, rowSpan: 4 }), {});
    expect(html).toContain("border-radius:8px");
  });
});
