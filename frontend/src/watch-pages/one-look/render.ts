// One Look's tile in a panel picture, as the app draws it today
// (`OneLookKindTile`, `OneLookTileView` and `TileStyleModifier.oneLookBody`):
// the 135 deg fill with its corner light, the tile's own pattern and effect,
// a camera's picture or album art under its scrim, the content (the level
// bar, the glyph or a person's photo, the round button top right, the state
// and the name) and the rim over it all, with the user's border when it is
// thick enough to draw. The bridge look is on on both devices, so a tile's
// glyph sits big and bare where the old look drew its icon, the state top
// left and the name centred at the bottom on one line; chart and picture
// tiles keep the disc layouts.
//
// Where everything goes comes only from `layout.ts`, every colour only from
// `colour.ts` and every word only from `state.ts`; this file reads the stored
// tile into their inputs and turns their answers into positioned HTML. The
// tile's own sizes are the old look's (`takeOldSizes`), ported here with the
// iPhone look's text scale, its Home name cap and its icon shares, so a
// tile's name and bulb keep the size the old look gave them, as on the
// devices. Everything is in points times `s`.

import { html, nothing, svg, type TemplateResult } from "lit";
import type { HassEntityState } from "../../ha-api.js";
import type { IconProvider } from "../../renderer.js";
import { type WatchPageTile, tileEntityId, tileGeometry, tileKind, tileShowsLabel, tileTarget } from "../model.js";
import { LIVE_CONTROL } from "../live-tiles.js";
import { watchTileMaxIconSize } from "../tile-settings-model.js";
import { findWatchCatalogEntry, watchLibraryTarget, type WatchCatalog } from "../catalog.js";
import { isWatchTvRemote } from "../special-model.js";
import { watchMediaArtwork, watchSensorChart } from "../phone-keys-model.js";
import { type WatchControlRect, type WatchPlayerTarget, type WatchSliderTarget, type WatchStepTarget, watchControlSymbol, watchPlayerPlaces, watchPlayerTarget, watchStepPlaces, watchStepTarget, watchTileControl, watchTileControlFits, watchTileIsSlider, watchTileSliderTarget } from "../tile-control-model.js";
import {
  type WatchPagePreviewInput,
  type WatchSpecialLook,
  filledSymbol,
  knownSymbol,
  liveOver,
  pictureOf,
  renderTileRim,
  snapshot,
  stateEntry,
  tileUnderlay,
  unfilledSymbol,
  watchAutoLabelFontSize,
  watchIconVerticalOffset,
  watchMultiCamBorder,
  watchMultiCamCells,
  watchPreviewTileLabel,
  watchTileBorder,
  watchTileColorOpacity,
  watchTileFallbackInk,
  watchTileLabelColor,
  previewLightGround,
  watchTileStyleActive,
  watchTileSymbol,
  watchValueLabelStyle,
} from "../preview.js";
import { phoneDrawsIphoneLook } from "../../phone-frame.js";
import {
  type OneLookRole,
  type OneLookInk,
  type OneLookPalette,
  type OneLookRGB,
  ONE_LOOK_GRAPHITE,
  oneLookBarColour,
  oneLookBlendCss,
  oneLookDrawsTextShadow,
  oneLookGlass,
  oneLookOnGlass,
  oneLookGlassWashCss,
  oneLookOffGlyphName,
  oneLookTextShadowCss,
  ONE_LOOK_GLASS,
  ONE_LOOK_GLASS_LOOK,
  ONE_LOOK_LIGHT_GLASS,
  oneLookFill,
  oneLookFillTrackStops,
  oneLookGlyphHalo,
  oneLookGlyphGlowOf,
  oneLookGlyphInk,
  oneLookHex,
  oneLookMix,
  oneLookWhiteContrast,
  oneLookOwnGlyph,
  oneLookInkCss,
  oneLookPalette,
  oneLookRimCss,
  oneLookScrimCss,
  oneLookUnderGlowCss,
  oneLookLiftCss,
  oneLookTopLightCss,
  oneLookTopLightOpacity,
  ONE_LOOK_AMBER,
  ONE_LOOK_AMBER_DOT,
  ONE_LOOK_BAR_BORDER_OPACITY,
  ONE_LOOK_BAR_FILL_OPACITY,
  ONE_LOOK_BAR_TRACK_OPACITY,
  ONE_LOOK_FILL_EDGE_OPACITY,
  ONE_LOOK_FILL_EDGE_WIDTH,
  ONE_LOOK_PILL_OPACITY,
  ONE_LOOK_UNIT_OPACITY,
} from "./colour.js";
import { pageZoomCap } from "../../page-kind.js";
import { type OneLookKindState, oneLookBarValue, oneLookFillLevel, oneLookTileState } from "./state.js";
import { ONE_LOOK_CHOICES, type OneLookDevice, oneLookCentredGlyph, oneLookCellSize, oneLookCornerRadius, oneLookLook, oneLookMetrics, oneLookVirtualUnit, oneLookZoomFactor } from "./metrics.js";
import {
  oneLookTextRect,
  type OneLookLayout,
  type OneLookLayoutInputInit,
  type OneLookRect,
  type OneLookTileStyle,
  ONE_LOOK_ACCESSORY_SCALE_RANGE,
  ONE_LOOK_GLYPH_INK_SHARE,
  ONE_LOOK_STATE_SCALE_RANGE,
  ONE_LOOK_STRIP_ROWS,
  oneLookAccessoryGlyphShare,
  oneLookLayoutMetrics,
  oneLookStyleFactor,
  resolveOneLookLayout,
} from "./layout.js";
import { ONE_LOOK_FONT_FAMILIES, ONE_LOOK_OWN_FAMILY, oneLookCssWeight, oneLookMeasurer, oneLookSymbolImage } from "./measurer.js";
import { oneLookArrangeNative, type ArrangeAlign, FLOW_PARTS, type FlowPart, type OneLookArranged, type TileArrange, arrangeHidesText, normalizeTileArrange, oneLookArrangeLayout } from "./arrange.js";
import type { FlowPlaced } from "./arrange-flow.js";
import {
  type ControlFlowTile, type FlowText, type OneLookTileFlow,
  fittedSize, flowCut, flowIconBox, flowReservedState, plainTileFlow, playerFlow, playerSizes, stepSizes, stepsFlow, stepWords,
} from "./tile-flow.js";
import { type OneLookPhotoLight, oneLookGlowColour, oneLookLightPlacement } from "./glow.js";
import { type OneLookTint, oneLookTintIsWhite, oneLookTintOf, oneLookTintRGB8 } from "./tint.js";
import { type LiveDressEntry, tileDress } from "../live/dress/list.js";
import { oneLookDressed, oneLookGround } from "./dressed.js";
import { sliderEdge, sliderEdgeCss } from "./slider-edge.js";
import { NO_STATE, ONE_LOOK_FRACTION_SCALE, type OneLookTextWeight, OneLookTextFitter, type StateFit, type StateLine, type TextMeasurer, glyphAspectOf, glyphExtentOf, measureDesign, oneLookFigureRuns } from "./text.js";

/** Which of a tile's own parts are left undrawn: the glyph (its icon or a
 * person's photo, and the glow with it), the name, and the state line. */
export interface TileHiddenParts {
  glyph: boolean;
  name: boolean;
  state: boolean;
}

/** What a page picture has for one tile when it hands it to One Look. */
export interface OneLookTileFaceInput {
  /** The tile as the device holds it: a watch's with the colour its pull
   * gives a tile with none, an iPhone's as stored. */
  tile: WatchPageTile;
  /** The picture's input with the tile's state mode and seeded state in. */
  input: WatchPagePreviewInput;
  /** Whether the tile's entity is a seeded stand in, drawn at 0.7. */
  stub: boolean;
  device: OneLookDevice;
  /** The panel's special look for the kind (`watchSpecialTileLook`): its
   * symbol, a person's photo, a music hub's album art. */
  look: WatchSpecialLook | undefined;
  /** The size the tile is drawn at, its cell less the cell inset a side. */
  width: number;
  height: number;
  /** Its grid cell. */
  cell: { width: number; height: number };
  /** The grid's unit in points. */
  unit: number;
  /** Where the drawn tile goes, as CSS. */
  box: string;
  /** Pixels per point. */
  s: number;
  /** The tooltip, when the picture names its tiles. */
  hint?: string;
  /** Measures the text and glyphs; absent, the device's own measurer with
   * the picture's symbols. */
  measurer?: TextMeasurer;
  /** The parts of the tile left undrawn: the layout is the same as with
   * them, so nothing else moves. The glyph takes its disc or halo with it;
   * the state its pill, unit, tail and amber dot, the big value that stands
   * in for it, and the accessory beside it (as the apps hide it, touch area
   * and all). The bar and the chart are never hidden. */
  hidden?: TileHiddenParts;
  /** The device the tile is really on, set once the face is zoomed
   * (`oneLookZoomedFace`): `device` is then the look's. */
  platform?: OneLookDevice;
  /** The tile's spans, kept from the drawn grid when the face is zoomed (the
   * 2 pt pitch does not scale, so the virtual cell would read them wrong). */
  spans?: { colSpan: number; rowSpan: number };
  /** The zoom a zoomed face is drawn at: `s` already holds it. */
  zoom?: number;
}

/**
 * The face as the tile is laid out and drawn (`OneLookZoom`): on the
 * iPhone, the watch's tile at its virtual size (the drawn size, the cell and
 * the unit over the zoom), drawn at the zoom times the pixel scale, so every
 * point of the layout is drawn the zoom bigger. On the watch, and a face
 * already zoomed, the face itself. `box` stays the drawn tile's place.
 */
export function oneLookZoomedFace(f: OneLookTileFaceInput): OneLookTileFaceInput {
  if (f.platform !== undefined) return f;
  const look = oneLookLook(f.device);
  const zoom = oneLookZoomFactor(f.device, f.unit, pageZoomCap(f.input.page));
  if (zoom === 1 && look === f.device) return f;
  const unit = f.unit > 0 ? f.unit : f.cell.width;
  const spans = {
    colSpan: Math.max(1, Math.round((f.cell.width + 2) / (unit + 2))),
    rowSpan: Math.max(1, Math.round((f.cell.height + 2) / (unit + 2))),
  };
  return {
    ...f,
    device: look, platform: f.device, spans, zoom,
    width: f.width / zoom, height: f.height / zoom,
    cell: { width: f.cell.width / zoom, height: f.cell.height / zoom },
    unit: f.unit / zoom, s: f.s * zoom,
  };
}

/** The iPhone's Page look a tile's old sizes are read in; the watch is
 * always the watch's. */
type PageLook = "iphone" | "watch";

/** A tile as One Look draws it, everything resolved: what `renderOneLookTile`
 * draws, and what tests read. */
export interface OneLookPreviewModel {
  /** The look's device: the watch on both devices (`OneLookZoom`). */
  device: OneLookDevice;
  /** The current state's own Icon color (`stateGlyphColors`), which wins
   * over the tile's (`style.glyphColour`). */
  stateGlyphColour?: OneLookRGB;
  /** The device the tile is on. */
  platform: OneLookDevice;
  /** How much bigger the tile is drawn than its layout: the layout's rects
   * are in the virtual watch tile's points (`OneLookZoom.scaled`). */
  zoom: number;
  pageLook: PageLook;
  kind: OneLookKindState;
  /** The symbol as drawn (its fill, outline or slashed form), "" for none,
   * and the bare one the layout measured. */
  icon: string;
  baseIcon: string;
  /** A person's photo in the glyph's place. */
  photo?: string;
  /** The tile's icon photo (`iconPhotoId`) in the glyph's place, once its
   * bytes are in: its URL, and its width over its height when the list
   * has its size. It wins over a person's photo. */
  cutout?: OneLookCutout;
  /** What fills the tile behind its content: its own fill, a camera's
   * picture, or album art. */
  picture: "none" | "camera" | "artwork";
  pictureUrl?: string;
  /** The name laid out ("" draws none). */
  name: string;
  /** A sensor chart's samples, oldest first. */
  chart?: readonly number[];
  style: OneLookTileStyle;
  bar: OneLookBarStyle;
  /** What the top bar fills to; undefined draws no bar. */
  barValue?: number;
  /** False for a placeholder and a camera showing its picture: no pattern,
   * effect or border. */
  decorated: boolean;
  colSpan: number;
  rowSpan: number;
  layout: OneLookLayout;
  palette: OneLookPalette;
  /** The whole style it wears. A picture fills its tile, so that has none. */
  dress?: LiveDressEntry;
  /** The tile's Arrangement (`arrange`) placed over the centred layout:
   * where its listed parts are drawn, at what size, and which are hidden.
   * Undefined for Default, and in every other layout, which ignores it. */
  arrange?: OneLookArranged;
  /** The tile's flow (`arrange.flow`) laid out: where its icon, name, value
   * and note are drawn, on any size and on a tile with buttons of its own.
   * `arrange` then holds only the bar and the button. Undefined without
   * one, and on a tile whose picture or chart fills it. */
  flow?: OneLookTileFlow;
  /** A light's tint from its live state (`tint.ts`): the colour its On
   * photo and its Clear look's glow take, and their level. Only for a
   * tile of the `light` domain. */
  tint?: OneLookTint;
  /** A tile that is its own slider (`TileSliderTile`): its level, and the
   * colors of the part above it, a light's that is off. The model is the
   * button's, so the icon and the words stand and look as they do there. */
  slider?: { target: WatchSliderTarget; rest: OneLookPalette };
}

/** A tile's icon photo as One Look draws it. */
export interface OneLookCutout {
  url: string;
  /** Width over height; undefined until the photo list has its size. */
  aspect?: number;
  /** The look saved in the photo (Light Look) with its masks made, drawn
   * while the tile is lit. */
  light?: OneLookPhotoLight;
  /** The URL of the On photo the photo carries (the same lamp, its light
   * on, at the photo's size), drawn in its place while the tile is lit. */
  on?: string;
  /** The URL of the On photo's tint mask (`tint.ts`, `W` clipped to the On
   * photo's alpha), which a light's On photo is tinted through. */
  onMask?: string;
  /** The tile asks for the photo's Clear look (`iconPhotoLook` "clear"). */
  clear?: true;
}

/** A tile's icon photo once its bytes are in, from the picture's photos,
 * or undefined: no `iconPhotoId`, no photos to read from, or the bytes not
 * in yet (the tile draws its icon meanwhile, as the devices do). Its On
 * photo and its look come with it once they are made; the photo's size
 * then comes from the masks when the list has none. */
export function oneLookCutoutOf(tile: WatchPageTile, input: Pick<WatchPagePreviewInput, "photo" | "photoSize" | "photoGlow" | "photoOn" | "photoOnMask">): OneLookCutout | undefined {
  const id = tile.iconPhotoId;
  if (typeof id !== "string" || id.trim() === "" || input.photo === undefined) return undefined;
  const url = input.photo(id);
  if (url === undefined || url === "") return undefined;
  const light = input.photoGlow?.(id);
  const on = input.photoOn?.(id);
  const onMask = on === undefined || on === "" ? undefined : input.photoOnMask?.(id);
  const size = input.photoSize?.(id) ?? light;
  return {
    url,
    ...(size !== undefined && size.width > 0 && size.height > 0 ? { aspect: size.width / size.height } : {}),
    ...(light === undefined ? {} : { light }),
    ...(on === undefined || on === "" ? {} : { on }),
    ...(onMask === undefined || onMask === "" ? {} : { onMask }),
    ...(tile.iconPhotoLook === "clear" ? { clear: true as const } : {}),
  };
}

/** The most the icon photo's box grows past the disc's diameter (for a
 * photo 1.35 or more times as wide as it is tall), and its corner radius
 * against the box's side (photo tiles plan, "Drawing"). */
export const ONE_LOOK_CUTOUT_BOX = 1.35;
export const ONE_LOOK_CUTOUT_CORNER = 0.22;

/** The icon photo's box side for a disc `disc` across and a photo of
 * `aspect` (width over height), the apps' `OneLookCutout.boxSide(disc:aspect:)`:
 * the disc times the aspect held to 1 to 1.35, so the fitted photo is never
 * taller than the disc. A square or tall photo, and an unknown aspect (not
 * loaded, 0 or not a number), get the disc's own side. */
export function oneLookCutoutBoxSide(disc: number, aspect: number | undefined): number {
  return disc * Math.min(ONE_LOOK_CUTOUT_BOX, Math.max(1, oneLookCutoutAspect(aspect)));
}

/** A photo's aspect as the layout and the box read it: 1 while unknown, 0,
 * negative or not a number. */
export function oneLookCutoutAspect(aspect: number | undefined): number {
  return aspect !== undefined && Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
}

/**
 * The icon photo's box side in a layout whose glyph box or disc (`discRect`,
 * or where the tile's Arrangement put it) is `disc` across: the apps'
 * `OneLookCutout.boxSide(disc:aspect:onDisc:)`. Off a disc, the glyph's ink
 * square, `disc` times the glyph ink share (0.86), whatever the photo's
 * shape (the centred layout sized `disc` for that shape); on a disc, `disc`
 * times the aspect held to 1 to 1.35 (`oneLookCutoutBoxSide`). Always the
 * glyph box itself, never the bare glyph's size inside it, which a strip,
 * stacked or compact tile without a disc draws at 85% of the box.
 */
export function oneLookCutoutSide(disc: number, aspect: number | undefined, onDisc: boolean): number {
  return onDisc ? oneLookCutoutBoxSide(disc, aspect) : disc * ONE_LOOK_GLYPH_INK_SHARE;
}

/**
 * Where an icon photo is drawn in a tile's layout (the apps'
 * `OneLookCutout.box(around:aspect:onDisc:)`): a square box of
 * `oneLookCutoutSide` on the centre of the glyph box or disc, the photo
 * fitted in it with its aspect kept, corners 22% of the box. Centred, that
 * is the ink the layout already keeps clear of the state, the bar and the
 * name.
 */
export function oneLookCutoutPlace(layout: Pick<OneLookLayout, "drawsDisc" | "discRect">, aspect: number | undefined): { box: OneLookRect; photo: OneLookRect; radius: number } {
  const rect = layout.discRect;
  const side = oneLookCutoutSide(rect.width, aspect, layout.drawsDisc);
  const cx = rect.x + rect.width / 2;
  const cy = rect.y + rect.height / 2;
  const box = { x: cx - side / 2, y: cy - side / 2, width: side, height: side };
  return { box, photo: fittedPhoto(box, aspect), radius: side * ONE_LOOK_CUTOUT_CORNER };
}

/** The wrist-down filter: grayscale 85%, brightness 62%, as the apps'
 * `.saturation(0.15)` and `.brightness(-0.3)`. Off photos retain their
 * natural colour and detail while the display is awake. */
export const ONE_LOOK_CUTOUT_OFF_FILTER = "grayscale(.85) brightness(.62)";

/**
 * Where an icon photo is drawn for a disc `rect`: a square box on the
 * disc's centre, its side `oneLookCutoutBoxSide` (the disc times the
 * photo's aspect held to 1 to 1.35), the photo fitted inside it with its
 * aspect kept (the whole box while the aspect is unknown), and the corner
 * radius 22% of the box's side. The photo is never taller than the disc, so
 * it keeps clear of the state, the bar and the name.
 */
export function oneLookCutoutRect(rect: OneLookRect, aspect: number | undefined): { box: OneLookRect; photo: OneLookRect; radius: number } {
  const side = oneLookCutoutBoxSide(rect.width, aspect);
  const cx = rect.x + rect.width / 2;
  const cy = rect.y + rect.height / 2;
  const box = { x: cx - side / 2, y: cy - side / 2, width: side, height: side };
  return { box, photo: fittedPhoto(box, aspect), radius: side * ONE_LOOK_CUTOUT_CORNER };
}

/** A photo of `aspect` (width over height) fitted whole in a square `box`
 * on its centre; the whole box while the aspect is unknown. */
function fittedPhoto(box: OneLookRect, aspect: number | undefined): OneLookRect {
  const side = box.width;
  const cx = box.x + side / 2;
  const cy = box.y + box.height / 2;
  const a = aspect !== undefined && Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  const w = a >= 1 ? side : side * a;
  const h = a >= 1 ? side / a : side;
  return { x: cx - w / 2, y: cy - h / 2, width: w, height: h };
}

// ── the Clear look (photo tiles plan, "Clear look") ─────────────────────

// "A photo is an icon" (2026-10-31): a Clear tile is laid out as any tile
// is, the state top left, the photo in the icon's place (the box
// `oneLookCutoutPlace` gives) and the name at the bottom, with the accessory,
// the bar and the big value. Only its surface and its lit glow differ.

/** The Clear look's numbers, the apps' `OneLookPhotoClear`: the white
 * hairline over the graphite fill; the glow behind a lit photo (photo tiles
 * plan, "On photo tint", screen blended), its alpha at the photo box's
 * centre, its alpha at a stop part way out (a share of its radius), and its
 * radius, where it is gone, as a share of the tile's width; the lit rim's
 * alpha (times a light's level) and its width in points. */
export const ONE_LOOK_CLEAR = Object.freeze({
  borderOpacity: 0.06,
  glowCentreOpacity: 0.6,
  glowMidOpacity: 0.26,
  glowMidStop: 0.45,
  glowRadiusShare: 0.9,
  rimOpacity: 0.3,
  rimWidth: 1,
});

/** Only the wrist-down display dims a Clear look photo. */
export function oneLookClearDimmed(aod: boolean): boolean {
  return aod;
}

/** Whether a Clear tile is lit: its thing is on (`oneLookCutoutActive`) and
 * the wrist is not down. Then its glow and its rim draw. */
export function oneLookClearLit(model: Pick<OneLookPreviewModel, "kind" | "palette">): boolean {
  const active = oneLookCutoutActive(model.kind, model.palette);
  return active && !oneLookClearDimmed(model.palette.aod);
}

/** The Clear tile's matte ground, as CSS: the graphite fill an off tile has
 * (135 deg through its base at 55%), whatever the tile's colour or state. */
export function oneLookClearGroundCss(size: { width: number; height: number }): string {
  const fill = oneLookFill(oneLookPalette({ role: { kind: "plain" } }), size, { x: 0, y: 0 });
  return oneLookBlendCss(fill.stops);
}

/** The ground a photo stands on in the Clear look: graphite, or on an
 * iPhone's light page white, and the tile's own colour while it is on
 * (`OneLookSurface.ClearWash`). */
function clearGround(palette: OneLookPalette, size: { width: number; height: number }): string {
  const lit = palette.glyphLift === true && palette.surface === "coloured";
  if (!lit && palette.darkInk !== true) return oneLookClearGroundCss(size);
  const stops = lit ? [palette.light, palette.base, palette.shade] : ONE_LOOK_LIGHT_GLASS.whiteGlass;
  return `linear-gradient(to bottom right, ${stops.map(oneLookHex).join(", ")})`;
}

/** The Clear tile's lit rim, as CSS for a layer over the tile: a line
 * `rimWidth` points wide inside the tile's edge, at its corner radius, in
 * `colour` at 30% times `level` (a light's `k`, else 1). */
export function oneLookClearRimCss(colour: readonly [number, number, number], level: number, s: number): string {
  const k = Math.min(1, Math.max(0, level));
  return `box-shadow:inset 0 0 0 ${r2(ONE_LOOK_CLEAR.rimWidth * s)}px ${rgba(colour, ONE_LOOK_CLEAR.rimOpacity * k)}`;
}

/** The Clear look's lit colour: the tile's (its state's colour first, as
 * the palette resolves it), else One Look's amber. */
export function oneLookClearColour(palette: Pick<OneLookPalette, "hue">): readonly [number, number, number] {
  return palette.hue ?? ONE_LOOK_AMBER;
}

/** The colour of the Clear look's glow: a light's tint colour when the
 * light's colour is known (`tint.ts`), else the Clear look's lit colour. */
export function oneLookClearGlowColour(palette: Pick<OneLookPalette, "hue">, tint: OneLookTint | undefined): readonly [number, number, number] {
  return tint?.known === true ? oneLookTintRGB8(tint.colour) : oneLookClearColour(palette);
}

/** The Clear look's glow behind a lit photo in a tile of `size` around the
 * photo box `box` (in the icon's place), as CSS: a radial of `colour` from
 * 0.60 alpha at the box's centre through 0.26 at 45% of the radius to 0 at
 * the radius, 90% of the tile's width, every alpha scaled by `level` (a
 * light's `k`, else 1), screen blended so it reads as light, not paint. */
export function oneLookClearGlowCss(size: { width: number }, box: OneLookRect, colour: readonly [number, number, number], level: number, s: number): string {
  const c = ONE_LOOK_CLEAR;
  const k = Math.min(1, Math.max(0, level));
  return `background:radial-gradient(circle ${r2(size.width * c.glowRadiusShare * s)}px at ${r2((box.x + box.width / 2) * s)}px ${r2((box.y + box.height / 2) * s)}px, ${rgba(colour, c.glowCentreOpacity * k)} 0%, ${rgba(colour, c.glowMidOpacity * k)} ${c.glowMidStop * 100}%, ${rgba(colour, 0)} 100%);mix-blend-mode:screen`;
}

/** Whether a tile draws its photo in the Clear look: it asks for it
 * (`iconPhotoLook` "clear") and its photo draws (in, and nothing fills the
 * tile). */
export function oneLookDrawsClear(model: Pick<OneLookPreviewModel, "picture" | "cutout">): boolean {
  return model.picture === "none" && model.cutout?.clear === true;
}

/** A tile's Bar settings as One Look reads them (`OneLookBar`). */
export interface OneLookBarStyle {
  fill: boolean;
  white: boolean;
  border: boolean;
  shadow: boolean;
}

// ── the old look's sizes (`takeOldSizes`) ────────────────────────────────

/** `GridItemConfig.tileTextScale`: how much the iPhone grows a tile's text
 * and icon with its grid unit, held to 1.5 in the watch's look (1 on every
 * watch, whose units are under 18). */
export function oneLookTileTextScale(unit: number, look: PageLook): number {
  const scale = Math.max(1, unit / 18);
  return look === "iphone" ? scale : Math.min(1.5, scale);
}

/** `TileHomeLayout.nameSize`: the most the iPhone look draws a Home sized
 * tile's name at, given no size of its own. */
export const ONE_LOOK_HOME_NAME_SIZE = 15;

/** `TileHomeLayout.qualifies`: a tile the iPhone look lays out as a Home
 * app tile, 6 columns or wider and not a header, spacer, camera, camera
 * group, point control or music hub. */
function homeLayoutQualifies(tile: WatchPageTile, colSpan: number, look: PageLook): boolean {
  if (look !== "iphone" || colSpan < 6) return false;
  const id = tileEntityId(tile);
  const kind = tileKind(id);
  if (kind === "divider" || kind === "spacer") return false;
  return !["camera.", "multicam.", "point_control.", "music_hub."].some((p) => id.startsWith(p));
}

function storedNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

/** What `oneLookOldSizes` reads. `stateSize` only when the tile sets one. */
export interface OneLookOldSizes {
  readonly nameSize: number;
  readonly iconSize: number;
  /** How far a set Icon Size goes past the tile's old largest. */
  readonly iconGrow?: number;
  readonly iconOffset: number;
  readonly stateSize?: number;
}

/**
 * The old look's name size, icon size and icon offset for a tile in its
 * cell on a grid of `unit` (`effectiveLabelFontSize`, `baseIconSize` and
 * `dynamicIconVerticalOffset`, each with the page's look): what One Look
 * draws a tile's name at before it shrinks to fit, and where and how big
 * it puts the glyph. A State Size the tile sets is in points too
 * (`effectiveBadgeFontSize`).
 */
export function oneLookOldSizes(
  tile: WatchPageTile,
  cell: { width: number; height: number },
  colSpan: number,
  unit: number,
  look: PageLook,
): OneLookOldSizes {
  const scale = oneLookTileTextScale(unit, look);
  const nameOverride = storedNumber(tile.labelFontSizeOverride);
  let nameSize: number;
  if (nameOverride !== undefined) nameSize = nameOverride * scale;
  else {
    const auto = watchAutoLabelFontSize(cell.width) * scale;
    nameSize = homeLayoutQualifies(tile, colSpan, look) ? Math.min(auto, ONE_LOOK_HOME_NAME_SIZE) : auto;
  }
  const room = cell.height >= 35 && tileShowsLabel(tile);
  const heightShare = look === "iphone" ? (room ? 0.42 : 0.6) : (room ? 0.54 : 0.68);
  const fit = Math.min(room ? cell.width * 0.64 : cell.width * 0.7, cell.height * heightShare);
  const iconOverride = storedNumber(tile.iconSizeOverride);
  const iconSize = iconOverride !== undefined
    ? Math.max(8, Math.min(look === "iphone" ? iconOverride * scale : iconOverride, fit))
    : Math.max(10, Math.min(fit, (room ? 36 : 40) * (look === "iphone" ? scale : 1)));
  // A size up to the old editor's largest for the tile (every size stored
  // before this could grow) gives way to the text as it always did; only what
  // goes past that grows.
  const iconGrow = iconOverride === undefined ? 0 : Math.max(0, iconOverride - watchTileMaxIconSize(tile)) * (look === "iphone" ? scale : 1);
  const stateOverride = storedNumber(tile.badgeFontSizeOverride);
  return {
    nameSize,
    iconSize,
    ...(iconGrow > 0 ? { iconGrow } : {}),
    iconOffset: watchIconVerticalOffset(tile, cell.height),
    ...(stateOverride === undefined ? {} : { stateSize: stateOverride * scale }),
  };
}

/** `GridItemConfig.dynamicBadgeFontSize`, the property: the old look's own
 * state size on its fixed 21 point unit, which State Size is a factor on. */
function staticBadgeSize(colSpan: number, rowSpan: number): number {
  const side = Math.min(colSpan * 21 + (colSpan - 1) * 2, rowSpan * 21 + (rowSpan - 1) * 2);
  return side < 25 ? 4 : side < 35 ? 5 : side < 50 ? 7 : 9;
}

const NAME_WEIGHTS: ReadonlySet<string> = new Set(["regular", "medium", "semibold", "bold"]);

/** The status icon size the old look drew with no size of its own
 * (`defaultStatusIconSize`), which Status Icon Size is a factor on. */
const DEFAULT_STATUS_ICON_SIZE = 15;

/** The largest a squashed tile's state draws, so a big number leaves its name
 * room (`OneLookTileStyle.squashedStateScale`). */
export const ONE_LOOK_SQUASHED_STATE_SCALE = 0.7;

/** A tile's text and icon settings as One Look reads them
 * (`OneLookTileStyle(item)`), with the old look's sizes in. */
export function oneLookTileStyle(
  tile: WatchPageTile,
  colSpan: number,
  rowSpan: number,
  old: OneLookOldSizes,
): OneLookTileStyle {
  const weight = typeof tile.labelFontWeight === "string" && NAME_WEIGHTS.has(tile.labelFontWeight)
    ? tile.labelFontWeight as OneLookTextWeight : undefined;
  const design = tile.labelFontDesign === "rounded" || tile.labelFontDesign === "monospaced" || tile.labelFontDesign === "serif"
    ? tile.labelFontDesign : "standard";
  const colour = watchTileLabelColor(tile);
  const glyph = oneLookOwnGlyph(tile.glyphColorHex);
  // Squashed to a strip on a Fit to screen page (`fitDrawnTile`).
  const squashed = storedNumber(tile.fittedCellHeight) !== undefined && rowSpan < ONE_LOOK_STRIP_ROWS;
  return {
    nameSize: old.nameSize,
    iconSize: old.iconSize,
    ...(old.iconGrow === undefined ? {} : { iconGrow: old.iconGrow }),
    iconOffset: old.iconOffset,
    stateScale: squashed ? Math.min(ONE_LOOK_SQUASHED_STATE_SCALE, oneLookStyleFactor(storedNumber(tile.badgeFontSizeOverride), staticBadgeSize(colSpan, rowSpan), ONE_LOOK_STATE_SCALE_RANGE))
      : oneLookStyleFactor(storedNumber(tile.badgeFontSizeOverride), staticBadgeSize(colSpan, rowSpan), ONE_LOOK_STATE_SCALE_RANGE),
    ...(old.stateSize === undefined ? {} : { stateSize: old.stateSize }),
    ownSizes: storedNumber(tile.iconSizeOverride) !== undefined || storedNumber(tile.labelFontSizeOverride) !== undefined,
    ...(squashed ? { keepsStateLine: true } : {}),
    accessoryScale: oneLookStyleFactor(storedNumber(tile.statusIconSizeOverride), DEFAULT_STATUS_ICON_SIZE, ONE_LOOK_ACCESSORY_SCALE_RANGE),
    ...(weight === undefined ? {} : { nameWeight: weight }),
    nameDesign: design,
    ...(colour === undefined ? {} : { nameColour: colour }),
    ...(glyph === undefined ? {} : { glyphColour: glyph }),
    nameShadow: tile.labelShadow !== false,
    stateShadow: tile.statusTextShadow !== false,
    glyphShadow: tile.iconShadow === true,
    statePill: watchValueLabelStyle(tile) === "Pill",
    glow: oneLookGlyphGlowOf(tile.iconGlow),
  };
}

/** The kinds whose Bar colour setting draws (`stateSupportsBars`). */
const BAR_KINDS: ReadonlySet<string> = new Set(["light", "cover", "valve", "fan", "media_player"]);

/** A tile's Bar settings (`OneLookBar(item)`): Fill fills the tile from the
 * left, White draws the bar white (on a kind with a bar), with the outline
 * and the shadow. */
export function oneLookBarStyle(tile: WatchPageTile): OneLookBarStyle {
  return {
    fill: tile.stateBarStyle === "Fill",
    white: BAR_KINDS.has(tileKind(tileEntityId(tile))) && tile.stateBarColorStyle === "White",
    border: tile.stateBarBorder === true,
    shadow: tile.stateBarShadow === true,
  };
}

// ── measuring ────────────────────────────────────────────────────────────

const measurers = new WeakMap<IconProvider, Map<OneLookDevice, TextMeasurer>>();
const bareMeasurers = new Map<OneLookDevice, TextMeasurer>();

/** One measurer per device and symbol provider, so its widths stay cached
 * across every tile and picture. */
/** The measurer the previews lay a tile out with: the device's text, and
 * the picture's symbols with the devices' sizes. */
export function oneLookPreviewMeasurer(device: OneLookDevice, icons: IconProvider | undefined): TextMeasurer {
  return measurerFor(device, icons);
}

function measurerFor(device: OneLookDevice, icons: IconProvider | undefined): TextMeasurer {
  if (icons === undefined) {
    let m = bareMeasurers.get(device);
    if (m === undefined) bareMeasurers.set(device, (m = oneLookMeasurer(device)));
    return m;
  }
  let byDevice = measurers.get(icons);
  if (byDevice === undefined) measurers.set(icons, (byDevice = new Map()));
  let m = byDevice.get(device);
  if (m === undefined) byDevice.set(device, (m = oneLookMeasurer(device, { icons, known: (n) => knownSymbol(icons, n) })));
  return m;
}

// ── the model ────────────────────────────────────────────────────────────

/** An HTTP action that cannot fire: the iPhone's library does not have it,
 * or has it with no URL yet. Unknown (no catalog read) is fine. */
function httpNeedsAttention(tile: WatchPageTile, catalog: WatchCatalog | undefined): boolean {
  const target = watchLibraryTarget(tileEntityId(tile));
  if (target?.kind !== "httpAction" || catalog === undefined) return false;
  if (catalog.noPhone === true && catalog.httpLibrary !== "held") return false;
  const entry = findWatchCatalogEntry(catalog, "httpAction", target.id);
  return entry === undefined || entry.needsSetup;
}

/** A symbol's crossed out form for an unavailable tile, as `.slash` adds
 * it to the variant (`lightbulb.slash`, `lightbulb.slash.fill`), when the
 * provider draws one; else the symbol as it is. */
function slashedSymbol(icons: IconProvider | undefined, name: string): string {
  const filled = name.endsWith(".fill");
  const base = filled ? name.slice(0, -5) : name;
  const tries = filled ? [`${base}.slash.fill`, `${base}.slash`] : [`${base}.slash`];
  return tries.find((t) => icons?.render(t, 1, "#FFFFFF") !== undefined) ?? name;
}

/** The series a sensor chart draws in a picture, which has no history: a
 * gentle made up rise, oldest first. */
const PREVIEW_CHART: readonly number[] = [0.28, 0.42, 0.36, 0.62, 0.54, 0.74, 0.7];

function entityOf(states: Readonly<Record<string, HassEntityState>> | undefined, id: string): HassEntityState | undefined {
  return states !== undefined && Object.hasOwn(states, id) ? states[id] : undefined;
}

function customLabel(tile: WatchPageTile): string | undefined {
  return typeof tile.customLabel === "string" ? tile.customLabel : undefined;
}

/** A label of its own, trimmed, or undefined when it has none. */
function ownLabel(tile: WatchPageTile): string | undefined {
  const own = customLabel(tile)?.trim() ?? "";
  return own === "" ? undefined : own;
}

/** The kind's symbol and whether it takes its fill variant, before the
 * unavailable slash, as each of the app's kinds hands it to One Look. */
function symbolOf(f: OneLookTileFaceInput, kind: string, ks: OneLookKindState, entity: HassEntityState | undefined): { base: string; drawn: string } {
  const { tile, look } = f;
  const icons = f.input.icons;
  const own = typeof tile.icon === "string" ? tile.icon.trim() : undefined;
  const fill = (name: string) => (name === "" ? "" : filledSymbol(icons, name, true));
  if (ks.placeholder) {
    // Before its entity loads: its own icon or a question mark, filled. A
    // picture with no states at all says nothing about any entity, so it
    // keeps the kind's own symbol rather than a question mark on every tile.
    const base = own ?? (f.input.states === undefined ? (watchTileSymbol(tile, undefined) ?? "questionmark.circle") : "questionmark.circle");
    return { base, drawn: fill(base) };
  }
  if (kind === "camera" || kind === "multicam") {
    if (tile.cameraDisplayMode === "preview") return { base: "", drawn: "" };
    const base = kind === "multicam" ? (own ?? "rectangle.split.2x2") : own === "" ? "" : (own ?? "video");
    return { base, drawn: kind === "multicam" ? fill(base) : base };
  }
  if (kind === "music_hub") {
    const base = own === "" ? "" : (own ?? "music.note.house");
    return { base, drawn: fill(base) };
  }
  if (kind === "point_control") {
    const base = own === "" ? "" : (own ?? "hand.point.up.left");
    return { base, drawn: fill(base) };
  }
  if (kind === "macro") {
    const base = own === "" ? "" : (own ?? "link");
    return { base, drawn: fill(base) };
  }
  if (look !== undefined) {
    // The old look's symbol for the kind, filled by One Look's own rule
    // (the kind's variant, none under a state's icon), not the old look's.
    const base = look.symbol ?? "";
    return { base, drawn: base === "" ? "" : filledSymbol(icons, base, ks.filled) };
  }
  const stateIcon = stateEntry(tile.stateIcons, ks.stateKey);
  if (stateIcon !== undefined) return { base: stateIcon, drawn: stateIcon };
  if (own === "") return { base: "", drawn: "" };
  const base = watchTileSymbol(tile, entity) ?? "";
  if (base === "") return { base, drawn: base };
  return { base, drawn: ks.filled ? fill(base) : own !== undefined ? base : unfilledSymbol(icons, base) };
}

/** The name a tile draws, as each of the app's kinds names its model:
 * its own label (an empty one draws none), else the entity's name; a
 * placeholder's object id. A music hub, a point control, a macro and an
 * inbox name themselves when their label is empty too: "Music", "Point
 * Control", "Macro" and "Inbox" (the removed tile's, whatever the topic). */
function nameOf(f: OneLookTileFaceInput, kind: string, ks: OneLookKindState): string {
  const { tile, input } = f;
  const own = ownLabel(tile);
  if (kind === "music_hub") return own ?? "Music";
  if (kind === "point_control") return customLabel(tile) || "Point Control";
  if (kind === "macro") return own ?? "Macro";
  if (kind === "webhook_inbox") return own ?? "Inbox";
  if (customLabel(tile) === "") return "";
  if (ks.placeholder && input.states !== undefined) return own ?? (tileTarget(tileEntityId(tile)) || "Loading");
  return watchPreviewTileLabel(tile, input);
}

/** The state line laid out, compared by what it says. */
function sameLine(a: StateLine, b: StateLine): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * A tile resolved as One Look draws it: its state from `state.ts`, its
 * symbol and name, its picture, its style with the old look's sizes, the
 * layout at its drawn size and the palette. Undefined for a kind that keeps
 * its own face.
 */
export function oneLookPreviewModel(given: OneLookTileFaceInput): OneLookPreviewModel | undefined {
  const f = oneLookZoomedFace(given);
  const zoom = f.zoom ?? 1;
  const { tile, input, device } = f;
  // The device the tile is on: its features (charts, artwork, its own
  // Arrangement) are the iPhone's; its look is `device`'s.
  const platform = f.platform ?? device;
  const states = input.states;
  const entityId = tileEntityId(tile);
  const kind = tileKind(entityId);
  const own = oneLookTileState(tile, states, Date.now(), { httpNeedsAttention: httpNeedsAttention(tile, input.catalog) });
  if (own === undefined) return undefined;
  const slides = own.placeholder ? undefined : sliderTargetOf(f, own.isUnavailable);
  const ks = slides === undefined ? own : sliderState(own, slides);
  const entity = entityOf(states, entityId);
  // A zoomed tile takes the old sizes the watch would: at its virtual unit,
  // in the watch's look (`takeOldSizes`).
  const pageLook: PageLook = device === "phone" && phoneDrawsIphoneLook(input.phone) ? "iphone" : "watch";
  // The spans from the cell, so a tile drawn at a size of its own (a resize
  // being dragged) is read at that size.
  const unit = f.unit > 0 ? f.unit : f.cell.width;
  const colSpan = f.spans?.colSpan ?? Math.max(1, Math.round((f.cell.width + 2) / (unit + 2)));
  const rowSpan = f.spans?.rowSpan ?? Math.max(1, Math.round((f.cell.height + 2) / (unit + 2)));

  const symbol = symbolOf(f, kind, own, entity);
  const { base, drawn } = slides === undefined ? symbol : { base: watchControlSymbol(tile, symbol.base), drawn: watchControlSymbol(tile, symbol.drawn) };
  const icon = drawn === "" ? "" : ks.isUnavailable ? slashedSymbol(input.icons, drawn) : drawn;
  // The tile's icon photo wins over a person's photo; neither on a
  // placeholder.
  const cutout = ks.placeholder ? undefined : oneLookCutoutOf(tile, input);
  const photo = ks.placeholder || cutout !== undefined ? undefined : f.look?.photo;

  let picture: OneLookPreviewModel["picture"] = "none";
  let pictureUrl: string | undefined;
  if ((kind === "camera" || kind === "multicam") && tile.cameraDisplayMode === "preview") picture = "camera";
  // A cover behind it would hide a slider's level.
  else if (slides !== undefined) picture = "none";
  else if (!ks.placeholder && f.look?.art !== undefined) {
    picture = "artwork";
    pictureUrl = f.look.art;
  } else if (platform === "phone" && kind === "media_player" && !isWatchTvRemote(entityId, states) && watchMediaArtwork(tile)) {
    const art = pictureOf(states, entityId);
    if (art !== undefined) {
      picture = "artwork";
      pictureUrl = art;
    }
  }

  // An HTTP action showing its reply names itself by Show Name in place of
  // the tile's showLabel, as its model does.
  const httpValue = kind === "http_action" && tile.httpResponseDisplay === "tileValue";
  const showsName = (httpValue ? tile.httpTileValueShowName !== false : tileShowsLabel(tile)) && picture !== "camera";
  const name = showsName ? nameOf(f, kind, ks) : "";
  const chart = platform === "phone" && !ks.placeholder && (kind === "sensor" || kind === "binary_sensor")
    && watchSensorChart(tile) !== undefined && rowSpan >= 4 ? PREVIEW_CHART : undefined;
  const isChart = chart !== undefined;

  // A zoomed tile's old sizes are the watch's at its virtual unit
  // (`OneLookZoom.virtualUnit`), from its spans' cell there, as the app's
  // `kindLayout` takes them.
  const oldUnit = f.platform === undefined ? unit : oneLookVirtualUnit(unit * zoom, colSpan, zoom);
  const oldCell = f.platform === undefined ? f.cell : oneLookCellSize(colSpan, rowSpan, oldUnit);
  const style = oneLookTileStyle(tile, colSpan, rowSpan, oneLookOldSizes(tile, oldCell, colSpan, oldUnit, pageLook));
  // A slider's level is its fill, so it has no bar.
  const bar = slides === undefined ? oneLookBarStyle(tile) : { ...oneLookBarStyle(tile), fill: false };
  const measurer = f.measurer ?? measurerFor(device, input.icons);
  const centred = oneLookCentredGlyph(device) && picture === "none" && !isChart;
  const reservesBar = ONE_LOOK_CHOICES.brightnessBar && !bar.fill && slides === undefined
    && (ks.role.kind === "light" || ks.keepsBarRoom || ks.barLevel !== undefined);
  // A short tile whose layout hides its text is only an icon: the layout gets
  // no text, and draws it centred.
  const key = normalizeTileArrange(tile.arrange);
  const onlyIcon = rowSpan < ONE_LOOK_STRIP_ROWS && arrangeHidesText(key);
  // A flow draws on its own, over the sizes of the tile's own layout, made
  // with the widest its level gets so an icon keeps its size with it.
  const flows = centred && key?.flow !== undefined;
  const flowState = ks.bigValue !== undefined && ks.stateWithoutBig !== undefined ? ks.stateWithoutBig : ks.state;
  const lightPhoto = cutout !== undefined && ks.role.kind === "light";
  const init: OneLookLayoutInputInit = {
    device,
    size: { width: f.width, height: f.height },
    colSpan,
    rowSpan,
    name: onlyIcon ? "" : name,
    state: onlyIcon ? NO_STATE : flows ? flowReservedState(flowState, ks.role.kind === "light") : ks.state,
    hasIcon: base !== "" || photo !== undefined || cutout !== undefined,
    accessory: ks.accessory,
    isChart,
    ...(ks.bigValue === undefined || onlyIcon || flows ? {} : { bigValue: ks.bigValue }),
    centred,
    topBar: centred && reservesBar,
    ownLayout: platform === "phone" && centred && key !== undefined && !flows,
    // A cut-out photo is laid out by its own aspect, not the icon's (a wide
    // photo must not rise beside the state as a narrow bulb may).
    glyphAspect: !centred ? 1 : cutout !== undefined ? oneLookCutoutAspect(cutout.aspect) : glyphAspectOf(measurer, base),
    glyphExtent: centred ? glyphExtentOf(measurer, lightPhoto ? "lightbulb" : base) : 1.25,
    glyphIsPhoto: centred && photo !== undefined,
    glyphIsCutout: centred && cutout !== undefined,
    keepsGlyph: photo !== undefined || cutout !== undefined,
    givesWay: !flows,
    // A slider's icon keeps its place while a finger moves the level.
    ...(lightPhoto || slides !== undefined ? { stablePhotoState: { kind: "number", figure: "100", unit: "%" } as StateLine } : {}),
    ...(slides === undefined ? {} : { keepsValue: true }),
    style,
  };
  let layout = resolveOneLookLayout(init, measurer);
  // A wide weather tile's big value that found no room: laid out again with
  // the state that stands in for it.
  if (!onlyIcon && !flows && ks.bigValue !== undefined && layout.bigValue === undefined && ks.stateWithoutBig !== undefined && !sameLine(ks.stateWithoutBig, ks.state)) {
    const again: OneLookLayoutInputInit = { ...init, state: ks.stateWithoutBig };
    delete (again as { bigValue?: unknown }).bigValue;
    layout = resolveOneLookLayout(again, measurer);
  }

  const stateHue = ks.placeholder ? undefined : stateEntry(tile.stateColors, ks.stateKey);
  const stateGlyphColour = ks.placeholder ? undefined : oneLookOwnGlyph(stateEntry(tile.stateGlyphColors, ks.stateKey));
  const fillLevel = oneLookFillLevel(ks, bar.fill);
  // The placeholder is not styled by the tile (`OneLookTileModel.placeholder`):
  // no colour, and the palette's own dim when off and colour opacity.
  // Glass, as the devices draw it: on is a light on, media playing, or
  // another kind that is not calm (`OneLookTileModel.palette`).
  const isLight = ks.role.kind === "light";
  const isLitRole = (ks.role.kind === "light" && ks.role.on) || (ks.role.kind === "media" && ks.role.playing);
  // Glass: a low battery is calm glass with a red icon.
  const lowBattery = ks.isLowBattery === true && ONE_LOOK_GLASS_LOOK.on;
  const shownStateHue = lowBattery ? ONE_LOOK_LOW_BATTERY_HEX : stateHue;
  const lightGround = previewLightGround(input);
  const dress = picture === "none" ? tileDress(tile, input.page) : undefined;
  const wear = (own: OneLookPalette) => (dress === undefined ? own : oneLookDressed(own, dress));
  const paletteOf = (role: OneLookRole) => wear(oneLookGlass(oneLookPalette({
    role,
    ...(ks.placeholder ? {} : { hue: tile.color }),
    ...(shownStateHue === undefined ? {} : { stateHue: shownStateHue }),
    unavailable: ks.isUnavailable,
    calm: ks.isCalm,
    dimWhenOff: ks.placeholder || slides !== undefined || tile.dimWhenOff !== false,
    colorOpacity: ks.placeholder ? 1 : watchTileColorOpacity(tile),
    brightnessFill: bar.fill,
    ...(fillLevel === undefined ? {} : { fillLevel }),
  }), { isLight, active: (role.kind === "light" ? role.on : isLitRole) || ks.isOn === true || (!isLight && !ks.isCalm && !lowBattery), off: ks.isOff === true && !isLight, lightGround }));
  const palette = paletteOf(picture === "none" ? ks.role : { kind: "camera" });
  const barValue = slides === undefined ? oneLookBarValue(ks) : undefined;
  const flow = key?.flow === undefined ? undefined : controlFlowOf(f, { kind: ks, name, icon, style }, key, measurer)
    ?? (!centred ? undefined : plainTileFlow({
      device, zoomed: platform !== device, size: layout.size, rowSpan, native: layout, style, name, state: ks.stateHidden ? NO_STATE : flowState,
      isLight, topBar: reservesBar,
      ...(!init.hasIcon ? {} : { icon: { aspect: init.glyphAspect ?? 1, ...(cutout !== undefined ? { photo: "cutout" as const } : photo !== undefined ? { photo: "person" as const } : {}) } }),
    }, key, measurer));
  const arrange = flow === undefined ? oneLookArrangeLayout(layout, key)
    : flow.bar === undefined && flow.button === undefined ? undefined
    : { ...(flow.bar === undefined ? {} : { bar: flow.bar }), ...(flow.button === undefined ? {} : { button: flow.button }) };
  // Only a light is tinted, from its live colour and brightness.
  const tint = kind === "light" && !ks.placeholder ? oneLookTintOf(entity?.attributes) : undefined;
  return {
    device, platform, zoom, pageLook, kind: ks, icon, baseIcon: base,
    ...(stateGlyphColour === undefined ? {} : { stateGlyphColour }),
    ...(photo === undefined ? {} : { photo }),
    ...(cutout === undefined ? {} : { cutout }),
    picture, ...(pictureUrl === undefined ? {} : { pictureUrl }),
    name, ...(chart === undefined ? {} : { chart }),
    style, bar, ...(barValue === undefined ? {} : { barValue }),
    decorated: !ks.placeholder && picture !== "camera",
    colSpan, rowSpan, layout, palette,
    ...(dress === undefined ? {} : { dress }),
    ...(arrange === undefined ? {} : { arrange }),
    ...(flow === undefined ? {} : { flow }),
    ...(tint === undefined ? {} : { tint }),
    ...(slides === undefined ? {} : { slider: { target: slides, rest: paletteOf({ kind: "light", on: false }) } }),
  };
}

/** A slider tile's state: a light's at its level, whatever the tile sets, so
 * it is drawn as the button of a light is and sliders side by side match. */
function sliderState(own: OneLookKindState, target: WatchSliderTarget): OneLookKindState {
  const percent = /^(\d+)%$/.exec(target.words);
  const { bigValue: _big, stateWithoutBig: _short, barLevel: _bar, isOn: _on, isOff: _off, ...rest } = own;
  return {
    ...rest,
    role: target.level > 0 ? { kind: "light", on: true, brightness: target.level / 100 } : { kind: "light", on: false },
    state: percent === null ? { kind: "word", word: target.words } : { kind: "number", figure: percent[1]!, unit: "%" },
    accessory: target.playing === undefined ? "none" : "playPause",
    isCalm: target.level <= 0, stateHidden: false, keepsBarRoom: false,
  };
}

/** What a slider tile's level is now, or undefined for a tile that draws as a
 * button: another control, too small, a TV, or an entity with no level. */
function sliderTargetOf(f: OneLookTileFaceInput, isUnavailable: boolean): WatchSliderTarget | undefined {
  const { tile, input } = f;
  if (isUnavailable) return undefined;
  // The tile's own size, as the app reads it, not the drawn cell's.
  const spans = tileGeometry(tile);
  if (!watchTileIsSlider(tile, spans.colSpan, spans.rowSpan)) return undefined;
  const entityId = tileEntityId(tile);
  if (tileKind(entityId) === "media_player" && isWatchTvRemote(entityId, input.states)) return undefined;
  return watchTileSliderTarget(tile, input.states);
}

/** What a tile's two buttons do now, or undefined for a tile without them. */
function stepTargetOf(f: OneLookTileFaceInput, isUnavailable: boolean): WatchStepTarget | undefined {
  const { tile, input } = f;
  const spans = tileGeometry(tile);
  if (watchTileControl(tile) !== "steps" || !watchTileControlFits("steps", spans.colSpan, spans.rowSpan)) return undefined;
  const entityId = tileEntityId(tile);
  const entity = entityOf(input.states, entityId);
  return entity === undefined || isUnavailable ? undefined : watchStepTarget(tileKind(entityId), entity);
}

/** What a player tile plays, or undefined for a tile that is not one. */
function playerTargetOf(f: OneLookTileFaceInput): WatchPlayerTarget | undefined {
  const { tile, input } = f;
  const spans = tileGeometry(tile);
  if (watchTileControl(tile) !== "player" || !watchTileControlFits("player", spans.colSpan, spans.rowSpan)) return undefined;
  return isWatchTvRemote(tileEntityId(tile), input.states) ? undefined : watchPlayerTarget(tile, input.states, watchPreviewTileLabel(tile, input));
}

/** The flow of a tile with two buttons or a player on it, or undefined for a
 * tile that draws as a button, a slider too. */
function controlFlowOf(f: OneLookTileFaceInput, tile: { kind: OneLookKindState; name: string; icon: string; style: OneLookTileStyle }, key: TileArrange, measurer: TextMeasurer): OneLookTileFlow | undefined {
  const control = watchTileControl(f.tile);
  const face = (symbol: string): ControlFlowTile => ({
    size: { width: f.width, height: f.height }, rowSpan: tileGeometry(f.tile).rowSpan, style: tile.style, device: f.device,
    name: tile.name, symbol, aspect: glyphAspectOf(measurer, symbol),
  });
  if (control === "steps") {
    const target = stepTargetOf(f, tile.kind.isUnavailable);
    return target === undefined ? undefined : stepsFlow(face(tile.icon), target, key, measurer);
  }
  if (control === "player") {
    const target = playerTargetOf(f);
    return target === undefined ? undefined : playerFlow(face(tile.icon === "" ? "music.note" : watchControlSymbol(f.tile, tile.icon)), target, key, measurer);
  }
  return undefined;
}

// ── drawing ──────────────────────────────────────────────────────────────

const r2 = (v: number) => Math.round(v * 100) / 100;

function rectCss(r: OneLookRect, s: number): string {
  return `left:${r2(r.x * s)}px;top:${r2(r.y * s)}px;width:${r2(r.width * s)}px;height:${r2(r.height * s)}px`;
}

/** An ink as a hex and an opacity, for the symbol provider, which paints
 * in a hex only. */
function inkParts(ink: OneLookInk): { hex: string; opacity: number } {
  return { hex: oneLookHex(ink.rgb), opacity: ink.opacity };
}

/**
 * An SF Symbol as One Look's `Glyph` draws it: the symbol's image (its ink
 * and Apple's margin round it, `oneLookSymbolImage`) fitted into the middle
 * 86% of a `box` point square at `at`, the ink centred. A symbol the
 * provider does not know draws nothing; with no provider at all a faint dot
 * shows where it goes.
 */
/** Where a glyph's ink is drawn in its box, from the box's top left, in
 * points, and the outline's square around it with the scale that stretches
 * its ink onto that box. With the devices' ink box for the symbol
 * (`IconProvider.imageSize`, `SymbolInk`) it is where the device draws it
 * (`OneLookViews.Glyph`, medium weight): at the old place at the font size
 * `box x 0.86 / extent`, else the image fitted into the 86% square, centred
 * in the box. Without, the outline's ink fitted as before. */
export function oneLookGlyphInkRect(
  icons: IconProvider | undefined,
  symbol: string,
  box: number,
  draw?: { oldPlace: boolean; extent: number },
): { ink: OneLookRect; square: OneLookRect; sx: number; sy: number } | undefined {
  if (symbol === "" || !(box > 0)) return undefined;
  const name = knownSymbol(icons, symbol);
  const image = oneLookSymbolImage(icons, name);
  if (image === undefined) return undefined;
  const real = icons?.imageSize?.(symbol)?.ink ?? icons?.imageSize?.(name)?.ink;
  const outlineAspect = image.inkWidth / image.inkHeight;
  if (real === undefined) {
    const k = (box * ONE_LOOK_GLYPH_INK_SHARE) / Math.max(image.width, image.height);
    const side = Math.max(image.inkWidth, image.inkHeight) * k;
    const w = outlineAspect < 1 ? side * outlineAspect : side;
    const h = outlineAspect < 1 ? side : side / outlineAspect;
    return { ink: { x: (box - w) / 2, y: (box - h) / 2, width: w, height: h }, square: { x: (box - side) / 2, y: (box - side) / 2, width: side, height: side }, sx: 1, sy: 1 };
  }
  const em = draw?.oldPlace === true
    ? (box * ONE_LOOK_GLYPH_INK_SHARE) / Math.max(0.5, draw.extent)
    : (box * ONE_LOOK_GLYPH_INK_SHARE) / Math.max(real.imageWidth, real.imageHeight);
  const ox = (box - real.imageWidth * em) / 2;
  const oy = (box - real.imageHeight * em) / 2;
  const ink = { x: ox + real.x * em, y: oy + real.y * em, width: real.width * em, height: real.height * em };
  // The outline drawn in a square, fitted to its longer side, then stretched
  // so its ink lands on the device's.
  const side = Math.max(ink.width, ink.height);
  const fittedW = outlineAspect < 1 ? side * outlineAspect : side;
  const fittedH = outlineAspect < 1 ? side : side / outlineAspect;
  return {
    ink,
    square: { x: ink.x + ink.width / 2 - side / 2, y: ink.y + ink.height / 2 - side / 2, width: side, height: side },
    sx: ink.width / fittedW,
    sy: ink.height / fittedH,
  };
}

function glyphMark(
  icons: IconProvider | undefined,
  symbol: string,
  box: number,
  at: { x: number; y: number },
  ink: OneLookInk,
  s: number,
  shadow: boolean | "lift",
  draw?: { oldPlace: boolean; extent: number },
  /** The tile's own icon, which the Look card moves. */
  isIcon = false,
): TemplateResult | typeof nothing {
  if (symbol === "" || !(box > 0)) return nothing;
  const part = isIcon ? "icon" : nothing;
  const place = rectCss({ x: at.x, y: at.y, width: box, height: box }, s);
  const { hex, opacity } = inkParts(ink);
  const fade = opacity >= 1 ? "" : `;opacity:${Math.round(opacity * 1000) / 1000}`;
  const L = ONE_LOOK_GLASS.litGlyphShadow;
  const lift = shadow === true ? `;filter:drop-shadow(0 ${r2(s)}px ${r2(4 * s)}px rgba(0, 0, 0, 0.5))`
    : shadow === "lift" ? `;filter:drop-shadow(0 ${r2(L.y * s)}px ${r2(2 * L.radius * s)}px rgba(0, 0, 0, ${L.opacity}))` : "";
  const name = knownSymbol(icons, symbol);
  const fit = oneLookGlyphInkRect(icons, symbol, box, draw);
  if (fit === undefined) {
    if (icons !== undefined) return nothing;
    const d = r2(box * ONE_LOOK_GLYPH_INK_SHARE * 0.4 * s);
    return html`<span class="ol-glyph" data-symbol=${symbol} style=${`${place}${fade}`} data-part=${part}><span class="ol-dot-glyph" style=${`width:${d}px;height:${d}px;background:${hex}`}></span></span>`;
  }
  const side = r2(fit.square.width * s);
  if (fit.sx === 1 && fit.sy === 1 && Math.abs(fit.square.x - (box - fit.square.width) / 2) < 0.001 && Math.abs(fit.square.y - (box - fit.square.height) / 2) < 0.001) {
    return html`<span class="ol-glyph" data-symbol=${symbol} style=${`${place}${fade}${lift}`} data-part=${part}>${icons?.render(name, side, hex) ?? nothing}</span>`;
  }
  const stretch = Math.abs(fit.sx - 1) < 0.0005 && Math.abs(fit.sy - 1) < 0.0005 ? "" : `;transform:scale(${Math.round(fit.sx * 10000) / 10000}, ${Math.round(fit.sy * 10000) / 10000})`;
  return html`<span class="ol-glyph" data-symbol=${symbol} style=${`${place}${fade}${lift}`} data-part=${part}><span class="ol-glyph-ink" style=${`position:absolute;display:flex;left:${r2(fit.square.x * s)}px;top:${r2(fit.square.y * s)}px;width:${side}px;height:${side}px${stretch}`}>${icons?.render(name, side, hex) ?? nothing}</span></span>`;
}

/** The soft shadow under text on a coloured fill, the iPhone's only, and
 * glass's stronger one under the words of a lit tile, on the watch too. */
function textShadow(on: boolean, s: number, palette: OneLookPalette): string {
  return on ? `;text-shadow:${oneLookTextShadowCss(palette, s)}` : "";
}

/** The palette a glyph's halo reads: glass that is on is lit with its
 * colour, so its icon keeps the light a coloured tile's has. */
function haloPalette(palette: OneLookPalette): OneLookPalette {
  return palette.washStrong === true ? { ...palette, surface: "coloured", hue: palette.wash?.rgb ?? palette.hue } : palette;
}

/** A number's runs inside its bold span, the decimals at their smaller
 * size (`oneLookFigureRuns`), each tracked by its own size as the fitter
 * measured it. Letter spacing is set again on a small run, since an em
 * spacing is inherited as the parent's length. */
function figureRuns(figure: string, size: number, s: number, trackingEm: number): TemplateResult {
  return html`${oneLookFigureRuns(figure).map((run) => run.small
    ? html`<span class="ol-fraction" style=${`font-size:${r2(size * ONE_LOOK_FRACTION_SCALE * s)}px;letter-spacing:${trackingEm}em`}>${run.text}</span>`
    : run.text)}`;
}

/** A state line: the number in bold with its unit at 84% and the tail
 * after it, or a word (the amber dot before it when it asks), all in the
 * tile font (`ONE_LOOK_OWN_FAMILY`). The
 * figure is tracked as the apps track it (`nameTracking`, round four section
 * 15.2), as the fitter measured it. */
function stateLine(state: StateFit, palette: OneLookPalette, device: OneLookDevice, s: number, bold?: boolean): TemplateResult {
  const family = ONE_LOOK_OWN_FAMILY;
  const ink = oneLookInkCss(palette.ink);
  const ink2 = oneLookInkCss(palette.ink2);
  const p = state.parts;
  if (p.kind === "number") {
    return html`<span class="ol-line"><span class="ol-figure" style=${`font:${bold === false ? 400 : 700} ${r2(state.size * s)}px/1 ${family};letter-spacing:${oneLookMetrics(device).nameTracking}em;color:${ink}`}>${figureRuns(p.figure, state.size, s, oneLookMetrics(device).nameTracking)}</span>${p.unit === undefined ? nothing
      : html`<span class="ol-unit" style=${`font:${bold === false ? 400 : 600} ${r2(state.unitSize * s)}px/1 ${family};color:${ink};opacity:${ONE_LOOK_UNIT_OPACITY}`}>${p.unit}</span>`}${p.tail === undefined ? nothing
      : html`<span class="ol-tail" style=${`font:400 ${r2(state.tailSize * s)}px/1 ${family};color:${ink2}`}>${` ${p.tail}`}</span>`}</span>`;
  }
  const dot = p.amber === true ? ONE_LOOK_AMBER_DOT : palette.offlineMark === true ? (palette.darkInk === true ? ONE_LOOK_LIGHT_GLASS : ONE_LOOK_GLASS).offlineDotColour : undefined;
  return html`<span class="ol-line ol-word" style=${`font:${bold === true ? 700 : 400} ${r2(state.size * s)}px/1 ${family};color:${ink2}`}>${dot !== undefined
    ? html`<span class="ol-amber" style=${`background:${oneLookHex(dot)}`}></span>` : nothing}${p.word}</span>`;
}

function nameFont(model: OneLookPreviewModel, centred: boolean, s: number, scale = 1): string {
  const layout = model.layout;
  const weight = model.style.nameWeight ?? (centred ? "medium" : "semibold");
  const family = ONE_LOOK_FONT_FAMILIES[model.device][model.style.nameDesign];
  const colour = model.picture === "none" && model.style.nameColour !== undefined ? model.style.nameColour : oneLookInkCss(model.palette.ink);
  return `font:${oneLookCssWeight(weight)} ${r2(layout.name.size * scale * s)}px/${r2(layout.nameLineHeight * scale * s)}px ${family};color:${colour}`;
}

/** How the centred name's lines sit across its box for an arranged
 * alignment (the box's own rule centres them). */
const NAME_ALIGN_CSS = { leading: ";align-items:flex-start;text-align:left", center: "", trailing: ";align-items:flex-end;text-align:right" } as const;

/** The name and the state: in the centred layout the state alone in its
 * box top left and the name lines centred at the bottom, each where the
 * tile's Arrangement puts it (`model.arrange`); in every other layout the
 * name lines then the state, top left at the text's origin. A hidden part
 * keeps its room, so the other stays where it was. */
function textLayer(model: OneLookPreviewModel, s: number, hidden?: TileHiddenParts): TemplateResult | typeof nothing {
  const { layout, palette, device, kind } = model;
  if (model.flow !== undefined) return flowTextLayer(model, model.flow, s, hidden);
  const shadows = oneLookDrawsTextShadow(palette, device);
  const nameShadow = textShadow(shadows && model.style.nameShadow, s, palette);
  const stateShadow = textShadow(shadows && model.style.stateShadow, s, palette);
  const lines = layout.name.lines;
  if (layout.mode === "centred") {
    const arranged = model.arrange;
    const placedState = arranged?.state;
    const rect = placedState?.rect ?? layout.stateRect;
    const stateScale = placedState?.scale ?? 1;
    const state = layout.state !== undefined && rect !== undefined && !kind.stateHidden && hidden?.state !== true && placedState?.hidden !== true
      ? html`<span class="ol-state ${model.style.statePill ? "pill" : ""}" style=${`${rectCss(rect, s)}${model.style.statePill ? `;background:rgba(0, 0, 0, ${ONE_LOOK_PILL_OPACITY})` : ""}${stateShadow}`}>${stateLine(layout.state, palette, device, s * stateScale)}</span>`
      : nothing;
    const placedName = arranged?.name;
    const nameRect = placedName?.rect ?? { x: layout.textOrigin.x, y: layout.textOrigin.y, width: layout.textWidth, height: layout.textHeight };
    const nameScale = placedName?.scale ?? 1;
    const align = placedName === undefined ? "" : NAME_ALIGN_CSS[placedName.align];
    const name = lines.length === 0 || hidden?.name === true || placedName?.hidden === true ? nothing : html`<span class="ol-text centred" style=${`${rectCss(nameRect, s)}${align}`}>
      ${lines.map((line) => html`<span class="ol-name" style=${`height:${r2(layout.nameLineHeight * nameScale * s)}px;${nameFont(model, true, s, nameScale)}${nameShadow}`}>${line}</span>`)}
    </span>`;
    return html`${state}${name}`;
  }
  if (lines.length === 0 && layout.state === undefined) return nothing;
  const nameGone = hidden?.name === true ? ";visibility:hidden" : "";
  return html`<span class="ol-text" style=${rectCss({ x: layout.textOrigin.x, y: layout.textOrigin.y, width: layout.textWidth, height: layout.textHeight }, s)}>
    ${lines.map((line) => html`<span class="ol-name" style=${`height:${r2(layout.nameLineHeight * s)}px;${nameFont(model, false, s)}${nameShadow}${nameGone}`}>${line}</span>`)}
    ${layout.state === undefined ? nothing : html`<span class="ol-state-row" style=${`height:${r2(layout.stateLineHeight * s)}px${stateShadow}`}>${kind.stateHidden || hidden?.state === true ? nothing : stateLine(layout.state, palette, device, s)}</span>`}
  </span>`;
}

const FLOW_ALIGN: Readonly<Record<ArrangeAlign, string>> = { leading: "flex-start", center: "center", trailing: "flex-end" };

/** One text of a flow at its place, on the lines its layout gives it, each cut
 * to the place when it is too wide. The name is cut in its middle, as
 * everywhere, the rest at the end. */
function flowLine(part: "name" | "state" | "note", placed: FlowPlaced, line: FlowText, device: OneLookDevice, s: number, colour: string, shadow: string): TemplateResult {
  const family = part === "name" ? ONE_LOOK_FONT_FAMILIES[device][line.design] : ONE_LOOK_OWN_FAMILY;
  const size = line.size * placed.scale;
  const tracking = oneLookMetrics(device).nameTracking;
  const fitted = (words: string): string => {
    if (!placed.cut) return words;
    const measurer = measurerFor(device, undefined);
    return part === "name"
      ? new OneLookTextFitter(device, measurer, undefined, { weight: line.weight, design: line.design }).midTrunc(words, size, placed.rect.width)
      : flowCut(words, placed.rect.width, (t) => measureDesign(measurer, t, size, line.weight, line.design, tracking));
  };
  const font = `font:${oneLookCssWeight(line.weight)} ${r2(size * s)}px/1 ${family};letter-spacing:${tracking}em;white-space:pre;color:${colour}${shadow}`;
  if (placed.lines === 2 && line.two !== undefined) {
    const high = r2((placed.rect.height / 2) * s);
    return html`<span class="ol-state ol-flow" data-part=${part} style=${`${rectCss(placed.rect, s)};flex-direction:column;align-items:${FLOW_ALIGN[placed.align]};${font}`}>${line.two.map((words) =>
      html`<span style=${`flex:none;height:${high}px;line-height:${high}px`}>${fitted(words)}</span>`)}</span>`;
  }
  return html`<span class="ol-state ol-flow" data-part=${part} style=${`${rectCss(placed.rect, s)};justify-content:${FLOW_ALIGN[placed.align]};${font}`}>${fitted(line.text)}</span>`;
}

/** A plain tile's name, value and note where its flow puts them. */
function flowTextLayer(model: OneLookPreviewModel, flow: OneLookTileFlow, s: number, hidden?: TileHiddenParts): TemplateResult {
  const { palette, device, style } = model;
  const shadows = oneLookDrawsTextShadow(palette, device);
  const nameShadow = textShadow(shadows && style.nameShadow, s, palette);
  const stateShadow = textShadow(shadows && style.stateShadow, s, palette);
  const { name, state, note } = flow.layout.parts;
  const { name: nameLine, state: value, note: noteLine } = flow.texts;
  const bold = flow.valueBold;
  let valueLayer: TemplateResult | typeof nothing = nothing;
  if (state !== undefined && value?.value !== undefined && hidden?.state !== true) {
    const at = `${rectCss(state.rect, s)};justify-content:${FLOW_ALIGN[state.align]}`;
    const fit = value.value;
    // A word that is cut anyway loses its end; a number never is.
    const shown = !state.cut || fit.parts.kind !== "word" ? fit : {
      ...fit, parts: {
        ...fit.parts,
        word: flowCut(fit.parts.word, state.rect.width, (t) => measurerFor(device, undefined).width(t, fit.size * state.scale, bold === true ? "bold" : "regular", false, oneLookMetrics(device).nameTracking)),
      },
    };
    valueLayer = html`<span class="ol-state ol-flow ${style.statePill ? "pill" : ""}" data-part="state" style=${`${at}${style.statePill ? `;background:rgba(0, 0, 0, ${ONE_LOOK_PILL_OPACITY})` : ""}${stateShadow}`}>${stateLine(shown, palette, device, s * state.scale, bold)}</span>`;
  }
  return html`${valueLayer}${note === undefined || noteLine === undefined || hidden?.state === true ? nothing
    : flowLine("note", note, noteLine, device, s, oneLookInkCss(palette.ink2), stateShadow)}${name === undefined || nameLine === undefined || hidden?.name === true ? nothing
    : flowLine("name", name, nameLine, device, s, model.picture === "none" && style.nameColour !== undefined ? style.nameColour : oneLookInkCss(palette.ink), nameShadow)}`;
}

/** The colours a control face draws its flow in. */
interface FlowInks { name: string; state: string; note: string; icon: OneLookInk; shadow?: string }

/** A control face's name, value and note, and its symbol, where its flow puts
 * them. The tile's own name and icon colours win over the face's. */
function flowControlParts(model: OneLookPreviewModel, flow: OneLookTileFlow, icons: IconProvider | undefined, symbol: string, s: number, inks: FlowInks, picture?: (rect: OneLookRect) => TemplateResult): TemplateResult {
  const { name, state, note, icon } = flow.layout.parts;
  const { device, style } = model;
  const box = flowIconBox(flow);
  const glyph = model.stateGlyphColour ?? style.glyphColour;
  const line = (part: "name" | "state" | "note", placed: FlowPlaced | undefined, colour: string) => {
    const words = flow.texts[part];
    return placed === undefined || words === undefined ? nothing : flowLine(part, placed, words, device, s, colour, inks.shadow ?? "");
  };
  return html`${icon === undefined || box === undefined ? nothing : picture !== undefined ? picture(icon.rect)
    : glyphMark(icons, symbol, box.width, box, glyph === undefined ? inks.icon : { rgb: glyph, opacity: inks.icon.opacity }, s, false, undefined, true)}
    ${line("state", state, inks.state)}${line("note", note, inks.note)}${line("name", name, style.nameColour ?? inks.name)}`;
}

/** A weather tile's big value, right aligned in its box (disc layouts
 * only). */
function bigValueLayer(model: OneLookPreviewModel, s: number): TemplateResult | typeof nothing {
  const { layout, palette, device } = model;
  const big = layout.bigValue;
  const rect = layout.bigRect;
  if (big === undefined || rect === undefined || model.flow !== undefined) return nothing;
  const m = oneLookLayoutMetrics(layout, device);
  const family = ONE_LOOK_OWN_FAMILY;
  const shadow = textShadow(oneLookDrawsTextShadow(palette, device) && model.style.stateShadow, s, palette);
  return html`<span class="ol-big" style=${`${rectCss(rect, s)}${shadow}`}>
    <span style=${`height:${r2(m.bigSize * 1.02 * s)}px;font:700 ${r2(m.bigSize * s)}px/${r2(m.bigSize * 1.02 * s)}px ${family};letter-spacing:-0.02em;color:${oneLookInkCss(palette.ink)}`}>${figureRuns(big.figure, m.bigSize, s, -0.02)}</span>
    ${big.sub === undefined ? nothing : html`<span style=${`margin-top:${r2(m.bigSubGap * s)}px;font:600 ${r2(m.bigSubSize * s)}px/${r2(m.bigSubSize * 1.2 * s)}px ${family};color:${oneLookInkCss(palette.ink2)}`}>${big.sub}</span>`}
  </span>`;
}

/** The thin bar across the top, filled to a lit light's brightness or
 * another kind's level, over a faint track. */
function barLayer(model: OneLookPreviewModel, s: number): TemplateResult | typeof nothing {
  const placed = model.arrange?.bar;
  const rect = placed?.rect ?? model.layout.barRect;
  const level = model.barValue;
  if (rect === undefined || level === undefined || placed?.hidden === true) return nothing;
  const fill = Math.max(rect.height, rect.width * Math.min(1, Math.max(0, level)));
  const colour = oneLookInkCss(oneLookBarColour(model.palette, model.bar.white), ONE_LOOK_BAR_FILL_OPACITY);
  const border = model.bar.border ? `;box-shadow:inset 0 0 0 ${r2(s)}px rgba(255, 255, 255, ${ONE_LOOK_BAR_BORDER_OPACITY})` : "";
  const shadow = model.bar.shadow ? `;filter:drop-shadow(0 ${r2(0.5 * s)}px ${r2(3 * s)}px rgba(0, 0, 0, 0.6))` : "";
  return html`<span class="ol-bar" style=${`${rectCss(rect, s)};background:rgba(${model.palette.darkInk === true ? "0, 0, 0" : "255, 255, 255"}, ${ONE_LOOK_BAR_TRACK_OPACITY})${shadow}`}>
    <span class="ol-bar-fill" style=${`width:${r2(fill * s)}px;background:${colour}${border}`}></span>
  </span>`;
}

/**
 * Whether the thing in a tile's photo is on (photo tiles plan, "On for every
 * kind"; the apps' `OneLookCutout.isActive`): a light on or media playing
 * (the palette's `isLit`), and any other kind in an active state, that is
 * not calm and not unavailable (a cover open, opening or closing, a switch,
 * fan or input boolean on, a lock unlocked). A camera never is.
 */
export function oneLookCutoutActive(kind: Pick<OneLookKindState, "role" | "isCalm" | "isUnavailable">, palette: Pick<OneLookPalette, "isLit">): boolean {
  switch (kind.role.kind) {
    case "light":
    case "media":
      return palette.isLit;
    case "plain":
      return !kind.isCalm && !kind.isUnavailable;
    default:
      return false;
  }
}

/**
 * Only the wrist-down display dims the photo. While awake, off photos keep
 * their natural colour and detail; the surface and state communicate Off.
 * The apps' `OneLookCutout.isDimmed` reads the same.
 */
export function oneLookCutoutDimmed(palette: OneLookPalette): boolean {
  return palette.aod;
}

/** Whether an icon photo is drawn bright and lit, which is when its On
 * photo takes its place, or else its light (Light Look) is drawn: its thing
 * is on (`active`, the palette's `isLit` when left out) and the photo is not
 * dimmed. */
export function oneLookCutoutGlows(palette: OneLookPalette, active: boolean = palette.isLit): boolean {
  return active && !oneLookCutoutDimmed(palette);
}

/** An alpha as CSS writes it, to four places. */
const a4 = (v: number) => Math.round(v * 10000) / 10000;

/** A colour at an alpha, as CSS. */
function rgba(c: readonly [number, number, number], alpha: number): string {
  return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a4(alpha)})`;
}

/** One layer of the light: a span of the light's colour at `opacity`,
 * masked by its mask image (stretched over the span by the class), screen
 * blended. */
function lightSpan(kind: "aura" | "beam" | "emit", rect: OneLookRect, url: string, colour: readonly [number, number, number], opacity: number, s: number): TemplateResult {
  const mask = `url("${url.replace(/["\\]/g, (ch) => `\\${ch}`)}")`;
  return html`<span class="ol-light ol-light-${kind}" style=${`${rectCss(rect, s)};background:${rgba(colour, 1)};opacity:${a4(opacity)};-webkit-mask-image:${mask};mask-image:${mask}`}></span>`;
}

/**
 * A light's On photo, tinted (photo tiles plan, "On photo tint"), in the
 * photo rect whose CSS is `place` (position, size, corners): the Off photo
 * with no filter, the On photo over it at opacity `k`, then the tint colour
 * `C` multiply blended through the tint mask at opacity `k`. `shadow` (a
 * CSS filter) goes on the lowest photo drawn only, so it is cast once.
 *
 * Two layers that would change nothing are left out: at full brightness
 * (`k` 1) the On photo covers the Off one (and, drawn over it, would
 * thicken its soft edges), and a white `C` multiplies by 1. So a white
 * light at full brightness draws exactly as its On photo did before the
 * tint. With no mask yet, the tint layer waits for it.
 */
export function oneLookTintedOn(cutout: Pick<OneLookCutout, "url" | "on" | "onMask">, tint: OneLookTint, place: string, clear: boolean, shadow: string): TemplateResult {
  const k = Math.min(1, Math.max(0, tint.level));
  const full = k >= 1;
  const shadowCss = shadow === "" ? "" : `;filter:${shadow}`;
  const img = (src: string, style: string) => clear
    ? html`<img class="ol-cutout clear" data-part="icon" alt="" src=${src} style=${style} />`
    : html`<img class="ol-cutout" data-part="icon" alt="" src=${src} style=${style} />`;
  const off = full ? nothing : img(cutout.url, `${place}${shadowCss}`);
  const on = img(cutout.on ?? cutout.url, `${place}${full ? shadowCss : `;opacity:${a4(k)}`}`);
  if (cutout.onMask === undefined || oneLookTintIsWhite(tint.colour)) return html`${off}${on}`;
  const mask = `url("${cutout.onMask.replace(/["\\]/g, (ch) => `\\${ch}`)}")`;
  const tinted = html`<span class="ol-tint" style=${`${place};background:${rgba(oneLookTintRGB8(tint.colour), 1)};opacity:${a4(k)};-webkit-mask-image:${mask};mask-image:${mask}`}></span>`;
  return html`${off}${on}${tinted}`;
}

/**
 * A tile's icon photo in the glyph's place (photo tiles plan, "Drawing"):
 * no disc fill, the photo fitted in a square box on the glyph's centre
 * (`oneLookCutoutPlace`: the glyph box's ink square where no disc is drawn,
 * the disc times the aspect held to 1 to 1.35 where one is), its
 * corners rounded by 22% of the box. Lit (and not wrist down): the pearl
 * halo behind it as a glyph has it, the pearl disc's white glow in the disc
 * layouts. Not lit, and wrist down: no halo. Grayscale 85% and brightness
 * 62% when `oneLookCutoutDimmed` says so. Lit and bright
 * (`oneLookCutoutGlows`), a photo that carries an On photo has it drawn in
 * its place, the halo as for any photo (a light's tinted to its colour and
 * brightness, `oneLookTintedOn`); else a photo with a look (Light
 * Look) has the aura and the beam behind it in the pearl halo's place and
 * the emission over it, in the light's colour (`glow.ts`). The real photo
 * wins over the recipe. The tile keeps its lit fill either way.
 *
 * In the Clear look the photo takes the same place, but its back is the
 * Clear glow (`oneLookClearGlowCss`, on the photo box's centre) while lit,
 * never the halo or the pearl glow. It keeps its natural appearance while
 * off, and dims only with the wrist down (`oneLookClearDimmed`).
 */
function cutoutLayer(model: OneLookPreviewModel, layout: OneLookLayout, cutout: OneLookCutout, s: number): TemplateResult {
  const { palette, device } = model;
  const rect = layout.discRect;
  const lit = palette.isLit && !palette.aod;
  const { box, photo, radius } = oneLookCutoutPlace(layout, cutout.aspect);
  const active = oneLookCutoutActive(model.kind, palette);
  const clear = oneLookDrawsClear(model);
  const dimmed = clear ? oneLookClearDimmed(palette.aod) : oneLookCutoutDimmed(palette);
  const filter = dimmed ? `;filter:${ONE_LOOK_CUTOUT_OFF_FILTER}` : "";
  const glows = oneLookCutoutGlows(palette, active);
  const src = glows && cutout.on !== undefined ? cutout.on : cutout.url;
  const look = cutout.light;
  const cls = clear ? " clear" : "";
  // The Clear look's glow, lit only, in the halo's place.
  const clearGlow = clear && glows
    ? html`<span class="ol-layer ol-clear-glow" style=${oneLookClearGlowCss(layout.size, box, oneLookClearGlowColour(palette, model.tint), model.tint?.level ?? 1, s)}></span>`
    : nothing;
  if (look !== undefined && glows && cutout.on === undefined) {
    const at = oneLookLightPlacement(photo, look, palette.brightness, oneLookGlowColour(palette.hue));
    const c = at.colour;
    return html`${clearGlow}${lightSpan("aura", at.aura.rect, look.aura, c, at.aura.opacity, s)}${at.beam === undefined || look.beam === undefined ? nothing : lightSpan("beam", at.beam.rect, look.beam, c, at.beam.opacity, s)}<img class="ol-cutout${cls}" data-part="icon" alt="" src=${cutout.url} style=${`${rectCss(photo, s)};border-radius:${r2(radius * s)}px`} />${lightSpan("emit", at.emit.rect, look.emit, c, at.emit.opacity, s)}`;
  }
  let back: TemplateResult | typeof nothing = nothing;
  if (clear) back = clearGlow;
  else if (lit && layout.drawsDisc) {
    if (palette.pearlGlow) back = html`<span class="ol-disc ol-cutout-glow" style=${`${rectCss(rect, s)};box-shadow:0 0 ${r2(oneLookMetrics(device).pearlGlow * s)}px rgba(255, 255, 255, 0.5)`}></span>`;
  } else if (lit) {
    const halo = oneLookGlyphHalo(haloPalette(palette), { centred: oneLookCentredGlyph(device), picture: false, hasIcon: true }, model.style.glow);
    if (halo !== undefined) {
      const d = layout.glyphSize * halo.share;
      const [r, g, b] = halo.rgb;
      const cx = rect.x + rect.width / 2;
      const cy = rect.y + rect.height / 2;
      back = html`<span class="ol-halo" style=${`${rectCss({ x: cx - d / 2, y: cy - d / 2, width: d, height: d }, s)};background:radial-gradient(circle closest-side, rgba(${r}, ${g}, ${b}, ${Math.round(halo.opacity * 10000) / 10000}) 0%, rgba(${r}, ${g}, ${b}, 0) 100%)`}></span>`;
    }
  }
  const place = `${rectCss(photo, s)};border-radius:${r2(radius * s)}px`;
  // A light's On photo follows the light's colour and brightness.
  if (glows && cutout.on !== undefined && model.tint !== undefined) return html`${back}${oneLookTintedOn(cutout, model.tint, place, clear, "")}`;
  return html`${back}<img class="ol-cutout${cls}" data-part="icon" alt="" src=${src} style=${`${place}${filter}`} />`;
}

/** The ring on a person's round photo (the apps' `personRingOpacity` and
 * `personRingWidth`): white at 28%, 1.5 points wide on the iPhone and 1 on
 * the watch, inside the photo's edge. */
export const ONE_LOOK_PERSON_RING_OPACITY = 0.28;
export function oneLookPersonRingWidth(device: OneLookDevice): number {
  return device === "watch" ? 1 : 1.5;
}

/** The glyph's place: a disc behind it in the disc layouts, the soft halo
 * behind a bare glyph on a coloured tile, then the glyph or a person's
 * photo; or the tile's icon photo by its own rules (`cutoutLayer`). Where
 * the tile's Arrangement puts the icon, all of them go together, at its
 * size. */
function discLayer(model: OneLookPreviewModel, input: WatchPagePreviewInput, s: number): TemplateResult | typeof nothing {
  const { palette, device } = model;
  const placed = model.arrange?.icon;
  if (placed?.hidden === true) return nothing;
  const flowBox = model.flow === undefined ? undefined : flowIconBox(model.flow);
  if (model.flow !== undefined && flowBox === undefined) return nothing;
  const layout = flowBox !== undefined ? { ...model.layout, drawsDisc: false, discRect: flowBox, glyphSize: flowBox.width } : placed === undefined ? model.layout : { ...model.layout, discRect: placed.rect, glyphSize: model.layout.glyphSize * placed.scale };
  const rect = layout.discRect;
  if (!(rect.width > 0)) return nothing;
  if (model.picture === "none" && model.cutout !== undefined) return cutoutLayer(model, layout, model.cutout, s);
  const cx = rect.x + rect.width / 2;
  const cy = rect.y + rect.height / 2;
  let back: TemplateResult | typeof nothing = nothing;
  if (layout.drawsDisc) {
    const glow = palette.pearlGlow ? `;box-shadow:0 0 ${r2(oneLookMetrics(device).pearlGlow * s)}px rgba(255, 255, 255, 0.5)` : "";
    back = html`<span class="ol-disc" style=${`${rectCss(rect, s)};background:${oneLookInkCss(palette.disc)}${glow}`}></span>`;
  } else {
    const halo = oneLookGlyphHalo(haloPalette(palette), {
      centred: oneLookCentredGlyph(device),
      picture: model.picture !== "none",
      hasIcon: model.baseIcon !== "",
      photo: model.picture === "none" && model.photo !== undefined,
    }, model.style.glow);
    if (halo !== undefined) {
      const d = layout.glyphSize * halo.share;
      const [r, g, b] = halo.rgb;
      back = html`<span class="ol-halo" style=${`${rectCss({ x: cx - d / 2, y: cy - d / 2, width: d, height: d }, s)};background:radial-gradient(circle closest-side, rgba(${r}, ${g}, ${b}, ${Math.round(halo.opacity * 10000) / 10000}) 0%, rgba(${r}, ${g}, ${b}, 0) 100%)`}></span>`;
    }
  }
  if (model.picture === "none" && model.photo !== undefined) {
    // A faint white ring inside the round photo's edge sets it off the tile.
    const ring = `${rectCss(rect, s)};box-shadow:inset 0 0 0 ${r2(oneLookPersonRingWidth(device) * s)}px rgba(255, 255, 255, ${ONE_LOOK_PERSON_RING_OPACITY})`;
    return html`${back}<img class="ol-photo" data-part="icon" alt="" src=${model.photo} style=${rectCss(rect, s)} /><span class="ol-photo-ring" data-part="icon" style=${ring}></span>`;
  }
  // Icon color wins, as Name color does, except over a picture; the
  // state's own (`stateGlyphColour`) over the tile's.
  const own = model.stateGlyphColour ?? model.style.glyphColour;
  const ink = oneLookGlyphInk(palette, layout.drawsDisc, oneLookCentredGlyph(device), model.picture === "none" && palette.plainGlyph !== true ? own : undefined);
  const g = layout.glyphSize;
  // Glass, off or offline: the icon is an outline where it has no disc, a
  // little faint on dark glass.
  const outline = (palette.discRing !== undefined || palette.offlineMark === true) && !layout.drawsDisc;
  const icons = input.icons;
  const symbol = outline ? oneLookOffGlyphName(model.icon, (plain) => icons === undefined || icons.render(knownSymbol(icons, plain), 1, "#FFFFFF") !== undefined) : model.icon;
  const drawn = outline && palette.darkInk !== true ? { rgb: ink.rgb, opacity: ink.opacity * ONE_LOOK_GLASS.offGlyphOpacity } : ink;
  return html`${back}${glyphMark(icons, symbol, g, { x: cx - g / 2, y: cy - g / 2 }, drawn, s, model.style.glyphShadow ? true : palette.glyphLift === true && !layout.drawsDisc ? "lift" : false, { oldPlace: layout.glyphAtOldPlace, extent: layout.glyphExtent }, true)}`;
}

/** A low battery's icon on calm glass (`PhoneTileLook.lowBatteryColour`). */
const ONE_LOOK_LOW_BATTERY_HEX = "#FF453A";

const ACCESSORY_SYMBOLS: Readonly<Record<string, string>> = { fan: "fan.fill" };

/** The round button top right: play or pause, or the fan. A camera's live chip needs a stream, which a picture never
 * has, so it draws nothing. */
function accessoryLayer(model: OneLookPreviewModel, input: WatchPagePreviewInput, s: number): TemplateResult | typeof nothing {
  const { layout, palette } = model;
  const placed = model.arrange?.button;
  const rect = placed?.rect ?? layout.accessoryRect;
  if (rect === undefined || layout.accessory === "none" || layout.accessory === "live" || placed?.hidden === true) return nothing;
  const playing = model.slider?.target.playing ?? (model.kind.role.kind === "media" && model.kind.role.playing);
  const symbol = layout.accessory === "playPause" ? (playing ? "pause.fill" : "play.fill") : ACCESSORY_SYMBOLS[layout.accessory] ?? "";
  const box = rect.width * oneLookAccessoryGlyphShare(layout.accessory);
  const at = { x: rect.x + (rect.width - box) / 2, y: rect.y + (rect.height - box) / 2 };
  return html`<span class="ol-acc" data-accessory=${layout.accessory} style=${`${rectCss(rect, s)};background:${oneLookInkCss(palette.accessoryDisc)}`}></span>
    ${glyphMark(input.icons, symbol, box, at, palette.accessoryGlyph, s, false)}`;
}

/** A camera's snapshot or group of snapshots, or album art, filling the
 * tile, under the scrim while text sits over it. */
function pictureLayer(model: OneLookPreviewModel, f: OneLookTileFaceInput): TemplateResult | typeof nothing {
  if (model.picture === "none") return nothing;
  const { tile, input, width, height, s } = f;
  const entityId = tileEntityId(tile);
  const scrim = model.picture !== "camera" || model.name !== "" || model.kind.state.kind !== "none" || model.kind.bigValue !== undefined;
  const over = scrim ? html`<span class="ol-layer" style=${`background:${oneLookScrimCss()}`}></span>` : nothing;
  if (model.picture === "artwork") {
    const url = (model.pictureUrl ?? "").replace(/["\\]/g, (c) => `\\${c}`);
    return html`<span class="ol-layer ol-art" role="img" aria-label="Album art" style=${`background-image:url("${url}")`}></span>${over}`;
  }
  if (tileKind(entityId) === "multicam") {
    const ids = Array.isArray(tile.cameraGroupIds) ? tile.cameraGroupIds.filter((id): id is string => typeof id === "string") : [];
    if (ids.length === 0) return over;
    return html`<span class="ol-layer" style=${`background:${watchMultiCamBorder(tile).background}`}>${watchMultiCamCells(tile, ids, width, height, input, s, true)}</span>${over}`;
  }
  const url = pictureOf(input.states, entityId);
  const fill = tile.cameraFillMode === "fill";
  return html`${url === undefined ? nothing : snapshot(url, fill, width, height, storedNumber(tile.cameraFillOffsetX) ?? 0, storedNumber(tile.cameraFillOffsetY) ?? 0, s)}
    ${liveOver(input, entityId, fill)}${over}`;
}

/** An iPhone sensor chart in the tile's right half: the line, its area
 * fading to clear, a dot on the latest value. */
function chartLayer(model: OneLookPreviewModel, s: number): TemplateResult | typeof nothing {
  const samples = model.chart;
  const { layout, device } = model;
  if (samples === undefined || samples.length < 2 || layout.chartTextWidth === undefined) return nothing;
  const w = layout.size.width;
  const h = layout.size.height;
  const inset = layout.insetH;
  const left = 0.5 * w;
  const right = w - inset;
  const top = inset + layout.discRect.width * 0.55;
  const bottom = h - inset * 1.1;
  const lo = Math.min(...samples);
  const hi = Math.max(...samples);
  const range = hi - lo || 1;
  const mn = lo - (range * 30) / 278;
  const mx = hi + (range * 20) / 278;
  const pts = samples.map((v, i) => [left + ((right - left) * i) / (samples.length - 1), bottom - ((bottom - top) * (v - mn)) / (mx - mn)] as const);
  const p = (x: number, y: number) => `${r2(x * s)} ${r2(y * s)}`;
  let line = `M ${p(pts[0]![0], pts[0]![1])}`;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    const mid = (a[0] + b[0]) / 2;
    line += ` C ${p(mid, a[1])} ${p(mid, b[1])} ${p(b[0], b[1])}`;
  }
  const area = `${line} L ${p(right, bottom)} L ${p(left, bottom)} Z`;
  const lw = oneLookMetrics(device).chartLineWidth;
  const last = pts[pts.length - 1]!;
  const ink = oneLookHex(model.palette.ink.rgb);
  const id = `ol-chart-${++chartSeq}`;
  return html`<svg class="ol-chart" width=${r2(w * s)} height=${r2(h * s)} viewBox=${`0 0 ${r2(w * s)} ${r2(h * s)}`} aria-hidden="true">${svg`
    <defs>
      <linearGradient id=${`${id}-a`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color=${ink} stop-opacity="0.24" /><stop offset="1" stop-color=${ink} stop-opacity="0" /></linearGradient>
      <linearGradient id=${`${id}-l`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color=${ink} stop-opacity="0.25" /><stop offset="0.25" stop-color=${ink} stop-opacity="0.9" /><stop offset="1" stop-color=${ink} stop-opacity="0.95" /></linearGradient>
    </defs>
    <path d=${area} fill=${`url(#${id}-a)`} />
    <path d=${line} fill="none" stroke=${`url(#${id}-l)`} stroke-width=${r2(lw * s)} stroke-linecap="round" />
    <circle cx=${r2(last[0] * s)} cy=${r2(last[1] * s)} r=${r2(lw * 1.9 * s)} fill=${ink} />
    <circle cx=${r2(last[0] * s)} cy=${r2(last[1] * s)} r=${r2(lw * 3.6 * s)} fill=${ink} fill-opacity="0.18" />`}</svg>`;
}

let chartSeq = 0;

/** The tile's fill: the matte blend, or with the Fill bar style the track,
 * the colour to the level and the white edge where it ends. */
function fillLayers(model: OneLookPreviewModel, s: number): { ground: string; layers: TemplateResult | typeof nothing } {
  const { layout, palette } = model;
  const fill = oneLookFill(palette, layout.size, layout.textOrigin);
  const blend = oneLookBlendCss(fill.stops);
  if (palette.fillShare === undefined) return { ground: blend, layers: nothing };
  const w = layout.size.width;
  const share = Math.min(1, Math.max(0, palette.fillShare));
  const edge = Math.max(0, w * share - ONE_LOOK_FILL_EDGE_WIDTH);
  return {
    ground: oneLookBlendCss(oneLookFillTrackStops(fill)),
    layers: html`<span class="ol-fill" style=${`width:${r2(w * share * s)}px`}><span class="ol-layer" style=${`width:${r2(w * s)}px;background:${blend}`}></span></span>
      <span class="ol-edge" style=${`left:${r2(edge * s)}px;width:${r2(ONE_LOOK_FILL_EDGE_WIDTH * s)}px;background:rgba(255, 255, 255, ${ONE_LOOK_FILL_EDGE_OPACITY})`}></span>`,
  };
}

/** The user's border, drawn only when it is thick enough to (Thin, Medium,
 * Thick) or animated: One Look's rim takes the hairlines' place. */
function borderLayer(model: OneLookPreviewModel, f: OneLookTileFaceInput, active: boolean, radius: number): TemplateResult | typeof nothing {
  const { tile, input } = f;
  if (!model.decorated) return nothing;
  const thick = tile.borderThickness === "thin" || tile.borderThickness === "medium" || tile.borderThickness === "thick";
  if (!thick && tile.borderStyle !== "animate") return nothing;
  const border = watchTileBorder(tile, active, watchTileFallbackInk(tile, input.page, input.states));
  return renderTileRim(border, f.width, f.height, f.s, radius);
}

/**
 * A tile drawn in One Look at its place, or undefined for a kind that keeps
 * its own face. Under the clip: the fill, the pattern and effect, the
 * picture, the chart, then the content at the palette's content opacity
 * (the bar, the glyph, the button and the text, less the parts `hidden`
 * names), the rim, the iPhone's top light and the
 * user's border. Outside it, on the iPhone, a coloured tile's lift and a
 * lit tile's under-glow.
 */
export function renderOneLookTile(given: OneLookTileFaceInput): TemplateResult {
  // On the iPhone the watch's tile at its virtual size, drawn the zoom
  // bigger (`OneLookZoom`): every point below is a virtual one.
  const zoomed = oneLookZoomedFace(given);
  // The hub's search bar and its favorites never light with the music.
  const part = watchTileControl(zoomed.tile);
  const f = part === "search" || part === "favorites" ? { ...zoomed, input: { ...zoomed.input, states: {} } } : zoomed;
  const model = oneLookPreviewModel(f);
  if (model === undefined) return html`<div class="wp-tile ol-tile" style=${f.box}></div>`;
  const { layout, palette, device } = model;
  const { input, s } = f;
  const radius = oneLookCornerRadius(oneLookMetrics(device), layout.size);
  // A slider's fill stands on the glass of a tile that is off.
  const { slider } = model;
  const under = slider?.rest ?? palette;
  const own = fillLayers(slider === undefined ? model : { ...model, palette: under }, s);
  // The depth is the platform's: an iPhone tile drawn as the zoomed watch
  // still casts it, in the virtual tile's points.
  const onPhone = (f.platform ?? device) === "phone";
  const glow = onPhone ? depthCss(palette, s, previewLightGround(input)) : undefined;
  // What the tile hands its border and effects: a lock or a cover is always
  // active there, locked or closed as well.
  const active = slider === undefined ? watchTileStyleActive(f.tile, input.states) : slider.target.level > 0 && !slider.target.quiet;
  const fade = f.stub ? 0.7 : 1;
  // A style's ground covers the tile's own: its fill, pattern and effect.
  const { dress } = model;
  const { ground, layers } = dress === undefined ? own : {
    ground: dress.colors.ground,
    layers: oneLookGround(dress, { size: layout.size, corner: radius, s, zoom: f.zoom ?? 1, onPhone, active, seed: String(f.tile.id ?? "") }),
  };
  // Two buttons, a player, a search bar or favorites take the place of the
  // icon and the words, on the tile's own surface.
  const control = controlLayer(f, model);
  const parts = (m: OneLookPreviewModel, clip?: string) => html`<span class="ol-content" style=${m.palette.contentOpacity < 1 || clip !== undefined ? `${m.palette.contentOpacity < 1 ? `opacity:${m.palette.contentOpacity};` : ""}${clip === undefined ? "" : `clip-path:inset(${clip})`}` : nothing}>
      ${barLayer(m, s)}
      ${f.hidden?.glyph === true ? nothing : discLayer(m, input, s)}${f.hidden?.state === true ? nothing : accessoryLayer(m, input, s)}${textLayer(m, s, f.hidden)}${f.hidden?.state === true ? nothing : bigValueLayer(m, s)}
    </span>`;
  // A slider on white glass: dark words over the glass, white ones over the
  // level, each cut where it ends (`TileSliderFace.isSplit`).
  const split = slider !== undefined && slider.rest.darkInk === true && palette.darkInk !== true && slider.target.level > 0;
  const content = control !== undefined ? html`<span class="ol-content">${control}</span>`
    : split ? html`${parts({ ...model, palette: oneLookOnGlass(slider.rest) }, `0 0 ${r2(slider.target.level)}% 0`)}${parts(model, `${r2(100 - slider.target.level)}% 0 0 0`)}`
      : parts(model);
  if (control === undefined && oneLookDrawsClear(model)) {
    // The Clear look: every part where an icon tile has it, on the graphite
    // fill an off tile has with a white hairline, in place of the tile's
    // own fill, the rim light and the under-glow. No pattern or animation
    // behind the photo either; the user's border stays. Lit, a thin rim in
    // the glow's colour inside the edge.
    const rimLine = dress === undefined && oneLookClearLit(model)
      ? html`<span class="ol-layer ol-clear-rim" style=${oneLookClearRimCss(oneLookClearGlowColour(palette, model.tint), model.tint?.level ?? 1, s)}></span>`
      : nothing;
    return html`<div class="wp-tile ol-tile clear" data-ol-mode=${model.flow === undefined ? layout.mode : "flow"} data-ol-look="clear"
      style=${`${f.box}border-radius:${r2(radius * s)}px;background:${dress === undefined ? clearGround(under, layout.size) : ground};box-shadow:inset 0 0 0 1px rgba(255, 255, 255, ${ONE_LOOK_CLEAR.borderOpacity})${fade < 1 ? `;opacity:${fade}` : ""}`}
      title=${f.hint ?? nothing}>
      ${dress === undefined ? nothing : layers}
      ${glassLayers(under, radius, s)}
      ${slider === undefined ? nothing : sliderFill(model, slider.target, s, measurerFor(device, input.icons))}
      ${chartLayer(model, s)}
      ${content}
      ${rimLine}
      ${borderLayer(model, f, active, radius)}
    </div>`;
  }
  const rim = oneLookMetrics(device).rim;
  return html`<div class="wp-tile ol-tile" data-ol-mode=${model.flow === undefined ? layout.mode : "flow"} data-ol-level=${slider?.target.level ?? nothing}
    style=${`${f.box}border-radius:${r2(radius * s)}px;background:${ground}${glow === undefined ? "" : `;box-shadow:${glow}`}${fade < 1 ? `;opacity:${fade}` : ""}`}
    title=${f.hint ?? nothing}>
    ${layers}
    ${glassLayers(slider === undefined ? palette : { ...under, edge: palette.edge ?? (under.darkInk === true ? under.edge : undefined) }, radius, s)}
    ${model.decorated && dress === undefined ? tileUnderlay(f.tile, input, active, { width: f.width, height: f.height }, s) : nothing}
    ${slider === undefined ? nothing : sliderFill(model, slider.target, s, measurerFor(device, input.icons))}
    ${control !== undefined ? nothing : html`${pictureLayer(model, f)}${chartLayer(model, s)}`}
    ${content}
    <span class="ol-rim" style=${`padding:${r2(rim * s)}px;background:${oneLookRimCss(palette.rimOpacity)}`}></span>
    ${onPhone ? topLightLayer(palette, s) : nothing}
    ${borderLayer(model, f, active, radius)}
  </div>`;
}

/** The words of a control tile, in a box of its own. */
function controlWords(rect: WatchControlRect, s: number, centred: boolean, foot: boolean, body: TemplateResult): TemplateResult {
  return html`<span class="ol-ctl-words" style=${`${rectCss(rect, s)};align-items:${centred ? "center" : "flex-start"};justify-content:${foot ? "flex-end" : "center"};text-align:${centred ? "center" : "left"}`}>${body}</span>`;
}

const wordsFont = (weight: number, size: number, s: number) => `font:${weight} ${r2(size * s)}px/1.2 ${ONE_LOOK_OWN_FAMILY}`;

/** What a tile with two buttons, a player, a search bar or favorites draws
 * in place of its icon and words (`TileStepsTile`, `TilePlayerTile`,
 * `TileHubPartTile`). Undefined for a tile that draws as it always did, too
 * small for its choice or with nothing to show among them. */
function controlLayer(f: OneLookTileFaceInput, model: OneLookPreviewModel): TemplateResult | undefined {
  const { tile, input, s } = f;
  const control = watchTileControl(tile);
  // A slider is drawn as the button is, over its level. So is a live tile whose
  // face is not known here, or that is too small for it.
  if (control === "button" || control === "slider" || control === "speaker" || control === LIVE_CONTROL) return undefined;
  const spans = tileGeometry(tile);
  if (!watchTileControlFits(control, spans.colSpan, spans.rowSpan)) return undefined;
  const entityId = tileEntityId(tile);
  const { palette } = model;
  const { width: w, height: h } = model.layout.size;
  const ink = palette.ink;
  const faint = (opacity: number): OneLookInk => ({ rgb: ink.rgb, opacity });
  const glyphInk = palette.surface === "coloured" || palette.glyphLift === true ? ink : palette.glyph;
  const mark = (symbol: string, rect: WatchControlRect, size: number, color: OneLookInk) =>
    glyphMark(input.icons, symbol, size, { x: rect.x + (rect.width - size) / 2, y: rect.y + (rect.height - size) / 2 }, color, s, false);
  if (control === "steps") {
    const target = stepTargetOf(f, model.kind.isUnavailable);
    if (target === undefined) return undefined;
    const places = watchStepPlaces(w, h, target.isNumber);
    const box = places.words;
    const centred = places.arrange === "stack";
    const sizes = stepSizes(box, centred);
    const { value, name } = sizes;
    const { icon, shift, room, shows, fit, under } = stepWords(target, box, h, sizes, model.name, model.icon !== "");
    const button = (side: { symbol: string; on: boolean }, rect: WatchControlRect) => {
      const short = Math.min(rect.width, rect.height);
      return html`<span class="ol-ctl-button" style=${`${rectCss(rect, s)};border-radius:${r2((places.arrange === "side" ? rect.height / 2 : short * 0.42) * s)}px;background:${oneLookInkCss(faint(side.on ? 0.17 : 0.07))}`}></span>${mark(side.symbol, rect, short * 0.52, faint(side.on ? 1 : 0.35))}`;
    };
    if (model.flow !== undefined) {
      return html`${flowControlParts(model, model.flow, input.icons, model.icon, s, { name: oneLookInkCss(palette.ink2), state: oneLookInkCss(ink), note: oneLookInkCss(palette.ink2), icon: glyphInk })}
        ${button(target.up, places.up)}${button(target.down, places.down)}`;
    }
    return html`${icon === 0 ? nothing : mark(model.icon, { x: box.x, y: box.y, width: icon, height: box.height }, icon, glyphInk)}
      ${controlWords({ ...box, x: box.x + shift, width: room }, s, centred, false, html`
        <span style=${`${wordsFont(600, value * fit, s)};color:${oneLookInkCss(ink)}`}>${target.value}${shows === undefined ? nothing : html`<span style=${`${wordsFont(500, name * fit, s)};color:${oneLookInkCss(palette.ink2)};margin-left:${r2(4 * s)}px`}>${shows}</span>`}</span>
        ${under !== undefined ? html`<span style=${`${wordsFont(500, under.size, s)};color:${oneLookInkCss(palette.ink2)}`}>${under.text}</span>` : nothing}`)}
      ${button(target.up, places.up)}${button(target.down, places.down)}`;
  }
  if (control === "player") {
    const target = playerTargetOf(f);
    if (target === undefined) return undefined;
    const places = watchPlayerPlaces(w, h);
    const big = places.arrange === "big";
    const art = target.art?.replace(/["\\]/g, (c) => `\\${c}`);
    const flow = model.flow;
    const over = big && art !== undefined && (flow === undefined || flow.cover === true);
    const front: OneLookInk = over ? { rgb: [255, 255, 255], opacity: 1 } : ink;
    const sizes = playerSizes(w, h, big, places.words);
    const symbol = model.icon === "" ? "music.note" : watchControlSymbol(tile, model.icon);
    const own = flow === undefined ? undefined : model.stateGlyphColour ?? model.style.glyphColour;
    const cover = (rect: WatchControlRect) => html`<span class="ol-ctl-art" data-part="icon" role="img" aria-label="Album art" style=${`${rectCss(rect, s)};border-radius:${r2(rect.width * 0.22 * s)}px;background-image:url("${art}")`}></span>`;
    const blank = (rect: WatchControlRect) => html`<span class="ol-ctl-button" data-part="icon" style=${`${rectCss(rect, s)};border-radius:${r2(rect.width * 0.22 * s)}px;background:${oneLookInkCss(faint(0.14))}`}></span>${mark(symbol, rect, rect.width * 0.55, own === undefined ? ink : { rgb: own, opacity: 1 })}`;
    const picture = flow !== undefined && !over ? nothing : art !== undefined
      ? html`<span class="ol-ctl-art" role="img" aria-label="Album art" style=${`${rectCss(places.art, s)};border-radius:${big ? 0 : r2(places.art.width * 0.22 * s)}px;background-image:${big ? "linear-gradient(rgba(0, 0, 0, 0.05) 25%, rgba(0, 0, 0, 0.5) 60%, rgba(0, 0, 0, 0.78)), " : ""}url("${art}")`}></span>`
      : big
        ? (places.words.y > 12 ? mark(symbol, { x: 0, y: 0, width: w, height: places.words.y }, sizes.symbol, glyphInk) : nothing)
        : html`<span class="ol-ctl-button" style=${`${rectCss(places.art, s)};border-radius:${r2(places.art.width * 0.22 * s)}px;background:${oneLookInkCss(faint(0.14))}`}></span>${mark(symbol, places.art, places.art.width * 0.55, ink)}`;
    const words = flow !== undefined
      ? flowControlParts(model, flow, input.icons, symbol, s, {
        name: oneLookInkCss(front), state: over ? "rgba(255, 255, 255, 0.82)" : oneLookInkCss(palette.ink2), note: oneLookInkCss(palette.ink2), icon: glyphInk,
      }, art !== undefined ? cover : big ? undefined : blank)
      : controlWords(places.words, s, big, big, html`
        <span style=${`${wordsFont(600, fittedSize(target.title, sizes.title, places.words.width, 0.85), s)};color:${oneLookInkCss(front)}`}>${target.title}</span>
        <span style=${`${wordsFont(500, fittedSize(target.line, sizes.line, places.words.width, 0.85), s)};color:${over ? "rgba(255, 255, 255, 0.82)" : oneLookInkCss(palette.ink2)}`}>${target.line}</span>`);
    return html`${picture}
      ${words}
      ${places.slots.map(({ button, rect }) => {
        const play = button === "playPause", lit = play && big;
        const name = button === "previous" ? "backward.fill" : button === "next" ? "forward.fill" : target.playing ? "pause.fill" : "play.fill";
        const ground = lit ? "#FFFFFF" : big ? undefined : oneLookInkCss({ rgb: front.rgb, opacity: play ? 0.2 : 0.1 });
        return html`${ground === undefined ? nothing : html`<span class="ol-acc" style=${`${rectCss(rect, s)};background:${ground}`}></span>`}
          ${mark(name, rect, rect.width * (play ? 0.52 : big ? 0.7 : 0.5), lit ? { rgb: [0, 0, 0], opacity: 1 } : { rgb: front.rgb, opacity: play || target.hasMusic ? 1 : 0.35 })}`;
      })}`;
  }
  const label = typeof tile.customLabel === "string" && tile.customLabel !== "" ? tile.customLabel : control === "search" ? "Search music" : "Favorites";
  const text = Math.min(13, Math.max(9.5, h * 0.3));
  const pad = Math.min(14, h * 0.34), icon = text * 1.35;
  return html`${mark(control === "search" ? "magnifyingglass" : "star.fill", { x: pad, y: 0, width: icon, height: h }, icon, palette.ink2)}
    ${controlWords({ x: pad + icon + h * 0.12, y: 0, width: Math.max(0, w - pad * 2 - icon - h * 0.12), height: h }, s, false, false, html`<span style=${`${wordsFont(500, text, s)};color:${oneLookInkCss(palette.ink2)}`}>${label}</span>`)}`;
}

/** Where a tile's icon and words are drawn, for the edge of a slider's fill. */
function drawnParts(model: OneLookPreviewModel, measurer: TextMeasurer): { part: FlowPart; rect: OneLookRect }[] {
  const { flow, layout, arrange } = model;
  if (flow !== undefined) return FLOW_PARTS.flatMap((part) => { const rect = flow.layout.parts[part]?.rect; return rect === undefined ? [] : [{ part, rect }]; });
  const native = oneLookArrangeNative(layout);
  // Beside the icon the state is under the name, in one block.
  if (native.name === undefined && layout.state !== undefined && layout.stateRect === undefined) native.name = oneLookTextRect(layout);
  const wide = Math.max(0, ...layout.name.lines.map((line) => measurer.width(line, layout.name.size, "semibold", false, 0)));
  return (["icon", "name", "state"] as const).flatMap((part) => {
    const placed = arrange?.[part];
    const rect = placed === undefined ? native[part] : placed.hidden === true ? undefined : placed.rect;
    if (rect === undefined) return [];
    // The name's room is the tile's width: the line goes on beside its words.
    if (part !== "name" || wide === 0 || wide >= rect.width || (layout.mode !== "centred" && layout.state !== undefined)) return [{ part, rect }];
    const align = arrange?.name?.align ?? (layout.mode === "centred" ? "center" : "leading");
    const spare = rect.width - wide;
    return [{ part, rect: { ...rect, x: rect.x + (align === "center" ? spare / 2 : align === "trailing" ? spare : 0), width: wide } }];
  });
}

/** The level of a slider tile (`TileSliderFace`): the fill of the button that
 * is on, as high as the level, on the glass of one that is off, and a fine
 * bright line at its edge that leaves out the words and the icon it meets. */
function sliderFill(model: OneLookPreviewModel, target: WatchSliderTarget, s: number, measurer: TextMeasurer): TemplateResult | typeof nothing {
  const { level } = target;
  if (level <= 0) return nothing;
  const size = model.layout.size;
  const { edge } = sliderEdge(size, level, drawnParts(model, measurer));
  const wash = oneLookGlassWashCss(model.palette);
  const top = r2(100 - level);
  // A style's own color, thin: its ink stands on the ground and on the level.
  const ground = model.dress === undefined ? `${wash === undefined ? "" : `${wash}, `}${fillLayers(model, s).ground}` : `color-mix(in srgb, ${model.dress.colors.fill} 26%, transparent)`;
  return html`<span class="ol-slider-fill" style=${`height:${r2(level)}%;background:${ground}${target.quiet ? ";opacity:0.5" : ""}`}></span>
    ${edge.map((piece) => html`<span class="ol-slider-edge" style=${`top:${top}%;height:${r2(0.8 * s)}px;left:${r2(piece.from * s)}px;width:${r2((piece.to - piece.from) * s)}px;background:${sliderEdgeCss(piece, size.width, s, "rgba(255, 255, 255, 0.55)")}`}></span>`)}`;
}

/** Glass over the fill (`OneLookSurface.GlassWash` and the edge): the
 * tile's colour as a light from its top left corner, and a hairline inside
 * the edge, in the tile's colour while on. Nothing without glass. */
function glassLayers(palette: OneLookPalette, radius: number, s: number): TemplateResult | typeof nothing {
  const wash = oneLookGlassWashCss(palette);
  const edge = palette.edge;
  if (wash === undefined && edge === undefined) return nothing;
  return html`${wash === undefined ? nothing : html`<span class="ol-layer ol-glass" style=${`background:${wash}`}></span>`}${edge === undefined ? nothing
    : html`<span class="ol-layer ol-glass-edge" style=${`border-radius:${r2(radius * s)}px;box-shadow:inset 0 0 0 ${r2(ONE_LOOK_GLASS.edgeWidth * s)}px ${oneLookInkCss(edge)}`}></span>`}`;
}

/** The iPhone's shadows under a tile, as one CSS box shadow: the lift and,
 * while lit, the under-glow. Undefined when neither draws. */
function depthCss(palette: OneLookPalette, s: number, lightGround: boolean): string | undefined {
  const parts = [oneLookLiftCss(palette, s, lightGround), oneLookUnderGlowCss(palette, s)].filter((p): p is string => p !== undefined);
  return parts.length === 0 ? undefined : parts.join(", ");
}

/** The iPhone's top light (`OneLookSurface.TopLight`): a 0.6 point inside
 * stroke, white along the top edge, gone 6 points down. */
function topLightLayer(palette: OneLookPalette, s: number): TemplateResult | typeof nothing {
  const opacity = oneLookTopLightOpacity(palette);
  if (opacity === undefined) return nothing;
  return html`<span class="ol-rim" style=${`padding:${r2(0.6 * s)}px;background:${oneLookTopLightCss(opacity, s)}`}></span>`;
}

// ── a template tile on One Look ──────────────────────────────────────────

/** A template tile's surface on a One Look page (`SimpleTemplateTile`'s One
 * Look body, the app's `docs/one_size_table_2026-11.md`, "Template tiles on
 * One Look"): the One Look surface every tile draws for the tile's colour
 * (the default template blue with none), laid out as a tile with no name,
 * state or icon; its ink for the text and the placeholder's mark; and One
 * Look's text shadow, which the watch's look does not draw. On the iPhone the
 * watch's tile, zoomed: the face it returns is in virtual points at the zoom
 * times the pixel scale. */
export interface OneLookTemplateSurface {
  face: OneLookTileFaceInput;
  palette: OneLookPalette;
  /** The CSS background, and the layers and the rim drawn over it. */
  ground: string;
  layers: TemplateResult | typeof nothing;
  rim: TemplateResult;
  /** The tile's corner radius, in virtual points. */
  radius: number;
  /** The iPhone's lift and under-glow, a CSS box shadow, or undefined. */
  glow: string | undefined;
  /** The surface draws coloured (`palette.surface`), which the tile's
   * active-only border and effects read. */
  active: boolean;
  ink: string;
  ink2: string;
  textShadow: boolean;
}

export function oneLookTemplateSurface(given: OneLookTileFaceInput): OneLookTemplateSurface {
  const f = oneLookZoomedFace(given);
  const { tile, device } = f;
  const unit = f.unit > 0 ? f.unit : f.cell.width;
  const colSpan = f.spans?.colSpan ?? Math.max(1, Math.round((f.cell.width + 2) / (unit + 2)));
  const rowSpan = f.spans?.rowSpan ?? Math.max(1, Math.round((f.cell.height + 2) / (unit + 2)));
  const hue = typeof tile.color === "string" && tile.color !== "" ? tile.color : "#3B5F77";
  // `surfaceModel`: the tile's colour, colour opacity and dim when off, role
  // plain, with the default template blue when no colour is stored.
  // A template is not a thing that is on: glass keeps its light soft.
  const lightGround = previewLightGround(f.input);
  const palette = oneLookGlass(oneLookPalette({
    role: { kind: "plain" },
    hue,
    calm: false,
    dimWhenOff: tile.dimWhenOff !== false,
    colorOpacity: watchTileColorOpacity(tile),
  }), { isLight: false, active: false, lightGround });
  const zoom = f.zoom ?? 1;
  const oldUnit = f.platform === undefined ? unit : oneLookVirtualUnit(unit * zoom, colSpan, zoom);
  const style = oneLookTileStyle(tile, colSpan, rowSpan, oneLookOldSizes(tile, oneLookCellSize(colSpan, rowSpan, oldUnit), colSpan, oldUnit, "watch"));
  const layout = resolveOneLookLayout({
    device, size: { width: f.width, height: f.height }, colSpan, rowSpan,
    name: "", state: NO_STATE, hasIcon: false, accessory: "none",
    centred: oneLookCentredGlyph(device), style,
  }, measurerFor(device, f.input.icons));
  const fill = fillLayers({ layout, palette } as OneLookPreviewModel, f.s);
  const radius = oneLookCornerRadius(oneLookMetrics(device), layout.size);
  const { ground } = fill;
  const layers = html`${fill.layers}${glassLayers(palette, radius, f.s)}`;
  const onPhone = (f.platform ?? device) === "phone";
  const rim = html`<span class="ol-rim" style=${`padding:${r2(oneLookMetrics(device).rim * f.s)}px;background:${oneLookRimCss(palette.rimOpacity)}`}></span>${onPhone ? topLightLayer(palette, f.s) : nothing}`;
  const glow = onPhone ? depthCss(palette, f.s, lightGround) : undefined;
  return {
    face: f, palette, ground, layers, rim, glow,
    radius,
    active: palette.surface === "coloured",
    ink: oneLookInkCss(palette.ink),
    ink2: oneLookInkCss(palette.ink2),
    textShadow: oneLookDrawsTextShadow(palette, device),
  };
}
