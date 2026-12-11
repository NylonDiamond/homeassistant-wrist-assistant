// The glass look the iPhone and the watch draw (`oneLookGlass`), each case
// the app's own from `OneLookGlassLookTests` in
// `WristAssistantTests/OneLookColourTests.swift`, on a dark page.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  ONE_LOOK_GLASS,
  ONE_LOOK_GLASS_LOOK,
  ONE_LOOK_LIT_BARE_GLYPH,
  oneLookBarColour,
  oneLookChipGlyph,
  oneLookContrast,
  oneLookDrawsTextShadow,
  oneLookGlass,
  oneLookGlassWashCss,
  oneLookGlyphInk,
  oneLookHSL,
  oneLookHSVSaturation,
  oneLookLitForWhite,
  oneLookWhiteContrast,
  oneLookMix,
  oneLookOffGlyphName,
  oneLookPalette,
  type OneLookInk,
  type OneLookRGB,
} from "../src/watch-pages/one-look/colour.js";
import { oneLookMedia, oneLookSensor } from "../src/watch-pages/one-look/state.js";

const lit = oneLookPalette({ role: { kind: "light", on: true, brightness: 1 }, hue: "#3366FF" });
const off = oneLookPalette({ role: { kind: "light", on: false }, hue: "#3366FF" });
const idle = oneLookPalette({ role: { kind: "plain" }, hue: "#3366FF", calm: true, calmWhenIdle: false });
const shown = (ink: OneLookInk, ground: OneLookRGB): OneLookRGB => oneLookMix(ground, ink.rgb, ink.opacity);

describe("glass", () => {
  beforeAll(() => { ONE_LOOK_GLASS_LOOK.on = true; });
  afterAll(() => { ONE_LOOK_GLASS_LOOK.on = false; });

  it("changes nothing with the look off, on a camera or wrist down", () => {
    ONE_LOOK_GLASS_LOOK.on = false;
    expect(oneLookGlass(lit, { isLight: true, active: true })).toBe(lit);
    ONE_LOOK_GLASS_LOOK.on = true;
    const camera = oneLookPalette({ role: { kind: "camera" } });
    expect(oneLookGlass(camera, { isLight: false, active: true })).toBe(camera);
    const aod = oneLookPalette({ role: { kind: "light", on: true, brightness: 1 }, hue: "#3366FF", aod: true });
    expect(oneLookGlass(aod, { isLight: true, active: true })).toBe(aod);
  });

  it("keeps a light that is off in its colour only in its icon, an empty ring and a faint light", () => {
    const glass = oneLookGlass(off, { isLight: true, active: false });
    expect(glass.surface).toBe("graphite");
    expect(glass.wash?.opacity).toBe(ONE_LOOK_GLASS.offWash);
    expect(glass.washStrong).toBeUndefined();
    expect(glass.rimOpacity).toBe(ONE_LOOK_GLASS.offRim);
    expect(glass.edge).toBeUndefined();
    expect(glass.glow).toBeUndefined();
    expect(glass.plainGlyph).toBe(true);
    expect(glass.disc.opacity).toBe(0);
    expect(glass.discRing?.opacity).toBe(ONE_LOOK_GLASS.offRing);
    expect(glass.base).toEqual(ONE_LOOK_GLASS.offDarkGlass[1]);
    expect(glass.ink.opacity).toBe(ONE_LOOK_GLASS.offInk);
    expect(oneLookGlyphInk(glass, false, true)).toEqual(glass.glyph);
    expect(oneLookOffGlyphName("lightbulb.fill", () => true)).toBe("lightbulb");
    expect(oneLookOffGlyphName("lightbulb", () => true)).toBe("lightbulb");
    expect(oneLookOffGlyphName("no.such.symbol.fill", () => false)).toBe("no.such.symbol.fill");
  });

  it("reads Off at 4.5 or more, its name too", () => {
    const glass = oneLookGlass(off, { isLight: true, active: false });
    expect(oneLookContrast(shown(glass.ink2, glass.base), glass.base)).toBeGreaterThanOrEqual(4.5);
    expect(oneLookContrast(shown(glass.ink, glass.base), glass.base)).toBeGreaterThanOrEqual(4.5);
  });

  it("draws a switch that is off as a light that is off, and an idle tile as plain glass", () => {
    const offSwitch = oneLookGlass(idle, { isLight: false, active: false, off: true });
    expect(offSwitch.wash?.opacity).toBe(ONE_LOOK_GLASS.offWash);
    expect(offSwitch.discRing).toBeDefined();
    const locked = oneLookGlass(idle, { isLight: false, active: false });
    // Calm has no light of its colour (2026-12-11).
    expect(locked.wash).toBeUndefined();
    expect(locked.washStrong).toBeUndefined();
    expect(locked.rimOpacity).toBe(ONE_LOOK_GLASS.calmRim);
    expect(locked.base).toEqual(ONE_LOOK_GLASS.darkGlass[1]);
    expect(ONE_LOOK_GLASS.calmRim).toBeGreaterThan(ONE_LOOK_GLASS.offRim);
    expect(locked.edge).toBeUndefined();
    expect(locked.discRing).toBeUndefined();
    expect(locked.disc.opacity).toBeGreaterThan(0);
  });

  it("fills a tile that is on with its light, a white icon, an edge and a shadow under its words", () => {
    const on = oneLookGlass(idle, { isLight: false, active: true });
    expect(on.washStrong).toBe(true);
    expect(on.edge).toBeDefined();
    expect(on.discRing).toBeUndefined();
    expect(on.bareGlyph).toEqual({ rgb: [255, 255, 255], opacity: 1 });
    expect(ONE_LOOK_GLASS.strongWashStops.every((s) => s.opacity >= 0.5)).toBe(true);
    expect(on.textShadow).toBe(true);
    expect(oneLookDrawsTextShadow(on, "watch")).toBe(true);
    expect(oneLookDrawsTextShadow(on, "phone")).toBe(true);
    expect(oneLookDrawsTextShadow(oneLookGlass(off, { isLight: true, active: false }), "phone")).toBe(false);
    expect(oneLookGlassWashCss(on)).toContain("radial-gradient(150% 150% at 0 0");
    // A lit lamp keeps its pearl disc and a warm white bare icon.
    const lamp = oneLookGlass(lit, { isLight: true, active: true });
    expect(lamp.disc).toEqual(lit.disc);
    expect(lamp.bareGlyph?.rgb).toEqual(ONE_LOOK_LIT_BARE_GLYPH);
    // The bar is tinted from the tile's light, not the glass.
    expect(oneLookBarColour(lamp, false)).toEqual(oneLookBarColour(lit, false));
  });

  it("lightens a dark tile colour in its chip on dark glass", () => {
    const navy: OneLookRGB = [0x10, 0x18, 0x50];
    const lifted = oneLookChipGlyph(navy);
    expect(lifted[0]).toBeGreaterThan(navy[0]);
    expect(lifted[1]).toBeGreaterThan(navy[1]);
    expect(lifted[2]).toBeGreaterThan(navy[2]);
  });

  it("never draws a lit tile grey, and deepens it for white words (PhoneTileLook.litForWhite)", () => {
    for (const pale of [[0xd6, 0xe4, 0xf5], [0xff, 0xff, 0xff], [0xff, 0xe9, 0xc8]] as OneLookRGB[]) {
      const out = oneLookLitForWhite(pale);
      expect(oneLookHSVSaturation(out)).toBeGreaterThan(0.3);
      expect(oneLookWhiteContrast(out)).toBeGreaterThanOrEqual(2.95);
    }
    expect(oneLookHSL(oneLookLitForWhite([0xd6, 0xe4, 0xf5]))[0]).toBeGreaterThan(180);
    for (const strong of [[0xe5, 0xb5, 0x2e], [0xf0, 0x8a, 0x24]] as OneLookRGB[]) {
      expect(oneLookWhiteContrast(oneLookLitForWhite(strong))).toBeGreaterThanOrEqual(2.95);
    }
    const on = oneLookGlass(idle, { isLight: false, active: true });
    expect(oneLookWhiteContrast(on.wash!.rgb)).toBeGreaterThanOrEqual(2.95);
  });

  it("fills a player that is on as any tile that says On", () => {
    expect(oneLookMedia("on").isOn).toBe(true);
    expect(oneLookMedia("playing").isOn).toBeUndefined();
    expect(oneLookMedia("off").isOn).toBeUndefined();
  });

  it("draws a calm tile with no light of its colour, as the devices do (2026-12-11)", () => {
    const calm = oneLookGlass(idle, { isLight: false, active: false });
    expect(calm.wash).toBeUndefined();
    expect(calm.glyphLift).toBeUndefined();
    expect(calm.ink2.opacity).toBe(ONE_LOOK_GLASS.calmInk2);
    const on = oneLookGlass(idle, { isLight: false, active: true });
    expect(on.wash).toBeDefined();
    expect(on.glyphLift).toBe(true);
  });

  it("marks an offline tile and steps its name back", () => {
    const offline = oneLookPalette({ role: { kind: "plain" }, hue: "#3366FF", unavailable: true, quietOffline: false });
    expect(offline.contentOpacity).toBeLessThan(1);
    const glass = oneLookGlass(offline, { isLight: false, active: false });
    expect(glass.offlineMark).toBe(true);
    expect(glass.ink.opacity).toBe(ONE_LOOK_GLASS.offlineName);
  });

  it("says a low battery, which glass never fills", () => {
    const low = oneLookSensor({ entityId: "sensor.aranet_battery", state: "16", unit: "%", deviceClass: "battery" });
    expect(low.isLowBattery).toBe(true);
    expect(low.isCalm).toBe(false);
    const fine = oneLookSensor({ entityId: "sensor.aranet_battery", state: "60", unit: "%", deviceClass: "battery" });
    expect(fine.isLowBattery).toBeUndefined();
  });
});
