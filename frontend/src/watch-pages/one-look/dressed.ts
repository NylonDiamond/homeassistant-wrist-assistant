// A plain button tile in a whole style: its own layout, on the style's ground
// and in its inks (`OneLookDressed` and `OneLookPalette.dressed` in the apps).

import type { TemplateResult } from "lit";
import type { LiveDressEntry } from "../live/dress/list.js";
import { liveGround } from "../live/ground.js";
import { type OneLookInk, type OneLookPalette, oneLookParseHex } from "./colour.js";

/** The same tile in a style's inks. */
export function oneLookDressed(p: OneLookPalette, dress: LiveDressEntry): OneLookPalette {
  const ink = (part: keyof LiveDressEntry["colors"]): OneLookInk => ({ rgb: oneLookParseHex(dress.colors[part]) ?? (dress.isLight ? [0, 0, 0] : [255, 255, 255]), opacity: 1 });
  const { wash: _wash, edge: _edge, discRing: _ring, bareGlyph: _bare, ...rest } = p;
  const isOn = p.surface === "coloured" || p.isLit;
  return Object.freeze({
    ...rest,
    ink: ink("ink"), ink2: ink("soft"),
    disc: ink(isOn ? "knob" : "plate"), glyph: ink(isOn ? "onKnob" : "soft"),
    accessoryDisc: ink("plate"), accessoryGlyph: ink("ink"),
    darkInk: dress.isLight, pearlGlow: false, textShadow: false, glow: undefined, glyphLift: false,
    ...(isOn ? { bareGlyph: ink("fill") } : {}),
  });
}

/** The style's ground under a tile's content. `size` and `corner` are the
 * tile's as laid out, `s` the pixels of one of its points and `zoom` how many
 * real points that is. */
export function oneLookGround(dress: LiveDressEntry, o: { size: { width: number; height: number }; corner: number; s: number; zoom: number; onPhone: boolean; active: boolean; seed: string }): TemplateResult {
  const real = (points: number) => Math.round(points * o.zoom * 100) / 100;
  return liveGround({
    dress: dress.id, size: { width: real(o.size.width), height: real(o.size.height) }, scale: o.s / o.zoom, watch: !o.onPhone,
    // Never rounder than the tile, whose own corner would then show.
    radius: Math.min(real(o.corner), dress.radius[o.onPhone ? 0 : 1]), tone: o.active ? "on" : "rest", seed: o.seed,
  });
}
