// The iPhone's light page in the panel's pictures: white glass on a bright
// page in light mode (`OneLookPalette.trial` with `lightGround`), and which
// page counts as bright (`PhonePagesRules.hasBrightBackground`). The cases
// are the app's own, from `OneLookColourTests` and `PhonePagesRulesTests`.
import { nothing, type TemplateResult } from "lit";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { phoneDrawsLight, phonePagesLayout, phonePagesScreen } from "../src/phone-frame.js";
import type { WatchPage } from "../src/watch-pages/model.js";
import {
  ONE_LOOK_GLASS_LOOK,
  ONE_LOOK_LIGHT_GLASS,
  oneLookBarColour,
  oneLookChipGlyph,
  oneLookContrast,
  oneLookGlass,
  oneLookLiftCss,
  oneLookMix,
  oneLookPalette,
  oneLookParseHex,
  oneLookWhiteContrast,
} from "../src/watch-pages/one-look/colour.js";
import { previewBrightPage, previewLightGround, renderWatchPagePreview, watchPageHasBrightBackground } from "../src/watch-pages/preview.js";

function text(value: unknown): string {
  if (value === nothing || value === undefined || value === null) return "";
  if (Array.isArray(value)) return value.map(text).join("");
  if (typeof value === "object" && "strings" in value) {
    const t = value as TemplateResult;
    return t.strings.reduce((out, part, i) => out + part + (i < t.values.length ? text(t.values[i]) : ""), "");
  }
  return typeof value === "function" ? "" : String(value);
}

const page = (backgroundColor: string | undefined, backgroundBrightness = 1, more: Record<string, unknown> = {}): WatchPage => ({
  id: "p1", name: "Home", backgroundBrightness, ...(backgroundColor === undefined ? {} : { backgroundColor }), ...more,
}) as unknown as WatchPage;

beforeAll(() => { ONE_LOOK_GLASS_LOOK.on = true; });
afterAll(() => { ONE_LOOK_GLASS_LOOK.on = false; });

describe("a bright page", () => {
  it("is one whose own color, as drawn, has room for dark words", () => {
    for (const bright of ["#FFFFFF", "#FFCC00", "#FF9500", "#34C759", "#64D2FF", "#E6FFE6", "GRADIENT|#FFCC00|#64D2FF"]) {
      expect(watchPageHasBrightBackground(page(bright)), bright).toBe(true);
    }
    for (const dark of ["#000000", "#1E2A44", "#007AFF", "#AF52DE", "#3A3A3C", "GRADIENT|#FFCC00|#101238", undefined]) {
      expect(watchPageHasBrightBackground(page(dark)), dark).toBe(false);
    }
    expect(watchPageHasBrightBackground(page("#FFCC00", 0.4))).toBe(false);
    expect(watchPageHasBrightBackground(page("#FFFFFF", 0.7))).toBe(true);
    expect(watchPageHasBrightBackground(page("#FFFFFF", 1, { backgroundImageId: "A1B2" }))).toBe(false);
  });

  it("has light tiles only in the iPhone look in light mode", () => {
    const light = phonePagesLayout(undefined, { look: "iphone", light: true });
    const dark = phonePagesLayout(undefined, { look: "iphone" });
    const watch = phonePagesLayout(undefined, { look: "watch", light: true });
    expect(previewLightGround({ page: page("#E6FFE6"), phone: light })).toBe(true);
    expect(previewLightGround({ page: page("#000000"), phone: light })).toBe(false);
    expect(previewLightGround({ page: page("#E6FFE6"), phone: dark })).toBe(false);
    expect(previewBrightPage({ page: page("#E6FFE6"), phone: dark })).toBe(true);
    expect(previewBrightPage({ page: page("#E6FFE6"), phone: watch })).toBe(false);
    expect(previewBrightPage({ page: page("#E6FFE6") })).toBe(false);
  });

  it("follows Home Assistant's dark mode", () => {
    expect(phoneDrawsLight({ themes: { darkMode: true } })).toBe(false);
    expect(phoneDrawsLight({ themes: { darkMode: false } })).toBe(true);
  });
});

describe("white glass", () => {
  const L = ONE_LOOK_LIGHT_GLASS;
  const off = oneLookPalette({ role: { kind: "light", on: false }, hue: "#3366FF" });
  const idle = oneLookPalette({ role: { kind: "plain" }, hue: "#3366FF", calm: true, calmWhenIdle: false });

  it("draws dark words on a tile that is off, idle, offline or has no colour", () => {
    const cases = [
      { glass: oneLookGlass(off, { isLight: true, active: false, lightGround: true }), ground: L.offWhiteGlass },
      { glass: oneLookGlass(idle, { isLight: false, active: false, lightGround: true }), ground: L.whiteGlass },
      { glass: oneLookGlass(oneLookPalette({ role: { kind: "plain" } }), { isLight: false, active: true, lightGround: true }), ground: L.whiteGlass },
      { glass: oneLookGlass(oneLookPalette({ role: { kind: "plain" }, hue: "#3366FF", unavailable: true }), { isLight: false, active: false, lightGround: true }), ground: L.offWhiteGlass },
    ];
    for (const { glass, ground } of cases) {
      expect(glass.darkInk).toBe(true);
      expect(glass.wash).toBeUndefined();
      expect(glass.rimOpacity).toBe(0);
      expect([glass.light, glass.base, glass.shade]).toEqual(ground);
      for (const ink of [glass.ink, glass.ink2]) {
        expect(oneLookContrast(oneLookMix(glass.base, ink.rgb, ink.opacity), glass.base)).toBeGreaterThanOrEqual(4.3);
      }
      expect(oneLookBarColour(glass, true)).toEqual(L.paleInk);
    }
    expect(cases[3]!.glass.offlineMark).toBe(true);
  });

  it("keeps a tile that is on in its colour with white words", () => {
    for (const hue of ["#3366FF", "#FFCC00", "#FFFFFF", "#F0C0E0"]) {
      const on = oneLookPalette({ role: { kind: "light", on: true, brightness: 1 }, hue });
      const glass = oneLookGlass(on, { isLight: true, active: true, lightGround: true });
      expect(glass.surface).toBe("coloured");
      expect(glass.darkInk).toBeUndefined();
      expect(glass.textShadow && glass.glyphLift).toBe(true);
      expect(oneLookWhiteContrast(glass.light)).toBeGreaterThanOrEqual(2.95);
      expect(oneLookWhiteContrast(glass.base)).toBeGreaterThanOrEqual(4.45);
      expect(oneLookWhiteContrast(glass.shade)).toBeGreaterThanOrEqual(4.45);
    }
  });

  it("darkens an icon until it reads", () => {
    for (const hex of ["#FFCC00", "#FF9500", "#34C759", "#64D2FF", "#FFFFFF"]) {
      const glyph = oneLookChipGlyph(oneLookParseHex(hex)!, true);
      expect(oneLookContrast(glyph, L.offWhiteGlass[1]!), hex).toBeGreaterThanOrEqual(3);
    }
  });

  it("lifts every tile off the page but a camera", () => {
    const graphite = oneLookPalette({ role: { kind: "plain" } });
    expect(oneLookLiftCss(graphite, 1)).toBeUndefined();
    expect(oneLookLiftCss(graphite, 1, true)).toBe("0 3px 8px rgba(0, 0, 0, 0.2), 0 0.6px 1.2px rgba(0, 0, 0, 0.12)");
    expect(oneLookLiftCss(oneLookPalette({ role: { kind: "camera" } }), 1, true)).toBeUndefined();
  });
});

describe("the picture", () => {
  const states = {
    "light.desk": { entity_id: "light.desk", state: "off", attributes: { friendly_name: "Desk" } },
    "light.lamp": { entity_id: "light.lamp", state: "on", attributes: { friendly_name: "Lamp", brightness: 77, supported_color_modes: ["brightness"] } },
  };
  const tile = (id: string, entityId: string, col: number, more: Record<string, unknown> = {}) => ({
    id, entityId, gridCol: col, gridRow: 1, colSpan: 4, rowSpan: 4, color: "#FF9500", ...more,
  });
  const header = { id: "h", entityId: "divider.label.light", gridCol: 0, gridRow: 0, colSpan: 12, rowSpan: 1, color: "#CCD8E6", customLabel: "Lamps" };
  const draw = (color: string, light: boolean, more: Record<string, unknown> = {}) => {
    const phone = phonePagesLayout(undefined, { look: "iphone", light });
    const shown = page(color, 1, { items: [header, tile("a", "light.desk", 0), tile("b", "light.lamp", 4, more)] });
    return text(renderWatchPagePreview({ page: shown, pages: [shown], screen: phonePagesScreen(phone), states: states as never, stateMode: "live", scale: 1, phone }));
  };

  it("is dark on the page itself in either mode, with light tiles in light mode only", () => {
    const light = draw("#E6FFE6", true), dark = draw("#E6FFE6", false), night = draw("#1E2A44", true);
    expect(light).toMatch(/class="?wa-phone ios bright/);
    expect(dark).toMatch(/class="?wa-phone ios bright/);
    expect(night).toMatch(/class="?wa-phone ios dark-page/);
    expect(light).toContain("rgba(28, 28, 30");
    expect(dark).not.toContain("rgba(28, 28, 30");
    expect(night).not.toContain("rgba(28, 28, 30");
    for (const bright of [light, dark]) expect(bright).toContain("--ink:#000000");
    expect(night).toContain("--ink:#CCD8E6");
  });

  it("cuts a slider's words where its level ends, dark over the glass", () => {
    const light = draw("#E6FFE6", true, { tileControl: "slider" });
    expect(light).toContain("clip-path:inset(0 0 30% 0)");
    expect(light).toContain("clip-path:inset(70% 0 0 0)");
    expect(draw("#E6FFE6", false, { tileControl: "slider" })).not.toContain("clip-path:inset(");
  });
});
