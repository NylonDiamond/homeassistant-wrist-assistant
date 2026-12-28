// What a home is made of in the 3D view: the colours and materials of the
// app's realistic look (`HomeLookStyle.swift`) and the rules by which the
// home's style (`decor`) and each room's own floor and walls pick them
// (`HomeLookReader.swift`). A material is a grey picture of a real cloth, wood
// or stone (Poly Haven, CC0), tinted to any colour, so one small set of
// pictures serves every home.

import { homeFloorKind } from "../geometry.js";
import type { HomeMapDecor, HomeMapDecorFloor, HomeMapDecorStyle, HomeMapRoom } from "../model.js";
import type { V3 } from "./mesh.js";

/** The materials, in the order of their pictures (`materials.ts`); `plain` has
 * none. */
export const LOOK_TEXTURES = ["plain", "carpet", "oak", "walnut", "planks", "herringbone", "tiles", "linen", "leather", "jersey", "knit", "teddy", "wool", "marble"] as const;
export type LookTexture = (typeof LOOK_TEXTURES)[number];

/** How one part of a shape is painted. */
export interface LookPaint {
  /** sRGB, 0 to 1. */
  tint: V3;
  texture: LookTexture;
  rough: number;
  metal: number;
  bump: number;
  /** How often the picture repeats in a meter. */
  repeats: number;
  /** Shines itself while the thing's device is on: a lamp's shade. */
  glow: number;
}

export function lookColour(hex: string): V3 {
  const value = Number.parseInt(hex.slice(1), 16);
  const v = Number.isFinite(value) ? value : 0x808080;
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
}

export const lookPlain = (hex: string, rough = 0.8, metal = 0): LookPaint => ({ tint: lookColour(hex), texture: "plain", rough, metal, bump: 0, repeats: 1, glow: 0 });

/** `paint` in a colour of the thing's own; as it is for no colour. */
export function lookTinted(paint: LookPaint, hex: string | undefined): LookPaint {
  return hex === undefined || !/^#[0-9a-fA-F]{6}$/.test(hex) ? paint : { ...paint, tint: lookColour(hex) };
}

/** One home's colours. */
export interface LookColours {
  /** Carpet, boards and tiles: a room has one of them. */
  floor: string;
  boards: string;
  tile: string;
  boardGrain: LookTexture;
  wall: string;
  accent: string;
  wood: string;
  grain: LookTexture;
  chair: string;
  chairCloth: LookTexture;
  bedding: string;
  bedFrame: string;
  throwColour: string;
  metalColour: string;
  rug: string;
  curtain: string;
  trim: string;
  counter: string;
}

const COZY: LookColours = {
  floor: "#b9ab98", boards: "#b98a5a", tile: "#e2ddd2", boardGrain: "planks", wall: "#ece5d9", accent: "#d8cbb6", wood: "#a9794c", grain: "oak",
  chair: "#8b9678", chairCloth: "linen", bedding: "#efe8dc", bedFrame: "#8d8272", throwColour: "#8a9476", metalColour: "#33302d",
  rug: "#e9e0cf", curtain: "#f3e7d2", trim: "#f7f3ea", counter: "#efece6",
};

export const LOOK_STYLES: Readonly<Record<HomeMapDecorStyle, LookColours>> = {
  cozy: COZY,
  oak: { ...COZY, floor: "#cbb898", boards: "#c08a55", tile: "#e4d3bd", wall: "#efe4d2", accent: "#c98f6b", wood: "#b57f49", chair: "#bd7450", bedding: "#f1e7d6", bedFrame: "#b57f49", throwColour: "#b9694a", metalColour: "#3a332c", rug: "#eadcc4", curtain: "#f6e6cc", trim: "#faf3e6", counter: "#f3ece1" },
  light: { ...COZY, floor: "#dbd6cb", boards: "#dcc5a2", tile: "#eef0ef", wall: "#f5f3ee", accent: "#ccd3d3", wood: "#d9bd93", chair: "#93a1a8", bedding: "#fbfaf6", bedFrame: "#d3cfc7", throwColour: "#8c9ea7", metalColour: "#d9d6d0", rug: "#f1eee7", curtain: "#f7f5f0", trim: "#ffffff", counter: "#fbfaf8" },
  dark: { ...COZY, floor: "#6e665b", boards: "#7a4f33", tile: "#5d6a68", boardGrain: "herringbone", wall: "#6d7b70", accent: "#33473f", wood: "#6b4229", grain: "walnut", chair: "#a9612f", chairCloth: "leather", bedding: "#cfc4b0", bedFrame: "#4a5a4d", throwColour: "#b98533", metalColour: "#b18c4c", rug: "#a8977c", curtain: "#4b5c51", trim: "#7d8b80", counter: "#2f3532" },
};

/** What a home picked, with nothing this panel does not know: a newer app's
 * style is cozy here, as the app reads one it does not know. */
export function lookDecorKnown(decor: HomeMapDecor | undefined): { style: HomeMapDecorStyle; walls?: string; floor?: HomeMapDecorFloor; floorColor?: string; fabric?: string } {
  const hex = (v: unknown) => (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v : undefined);
  const style = decor?.style !== undefined && Object.hasOwn(LOOK_STYLES, decor.style) ? decor.style as HomeMapDecorStyle : "cozy";
  const floor = decor?.floor === "carpet" || decor?.floor === "boards" || decor?.floor === "herringbone" ? decor.floor : undefined;
  return { style, walls: hex(decor?.walls), floor, floorColor: hex(decor?.floorColor), fabric: hex(decor?.fabric) } as ReturnType<typeof lookDecorKnown>;
}

/** The style picked for the home with the home's own colours on it. */
export function lookColoursOf(decor: HomeMapDecor | undefined): LookColours {
  const { style, walls, floor, floorColor, fabric } = lookDecorKnown(decor);
  const out = { ...LOOK_STYLES[style] };
  // Walls in a colour of the home's own have no wall in the style's.
  if (walls !== undefined) out.wall = out.accent = walls;
  if (floorColor !== undefined) out.floor = out.boards = floorColor;
  if (floor === "boards") out.boardGrain = "planks";
  if (floor === "herringbone") out.boardGrain = "herringbone";
  // The style's leather is brown; any other colour is cloth.
  if (fabric !== undefined) {
    out.chair = fabric;
    out.chairCloth = "linen";
  }
  return out;
}

export function lookCloth(hex: string, texture: LookTexture, repeats: number, rough = 0.95, bump = 0.8): LookPaint {
  return { tint: lookColour(hex), texture, rough, metal: 0, bump, repeats, glow: 0 };
}

export const LOOK_CAP = lookPlain("#fbf7ef", 0.9);
export const LOOK_WHITE = lookPlain("#f4f1ea", 0.22);
export const LOOK_BLACK = lookPlain("#17181b", 0.45);
export const LOOK_CHROME = lookPlain("#dfe3e6", 0.2, 0.9);

/** A home's paints, each made of its colours. */
export class LookStyle {
  readonly woodPaint: LookPaint;
  readonly framePaint: LookPaint;
  readonly beddingPaint: LookPaint;
  readonly pillowPaint: LookPaint;
  readonly throwPaint: LookPaint;
  /** Sofas, armchairs and cushioned chairs. */
  readonly seatPaint: LookPaint;
  readonly towelPaint: LookPaint;
  /** The fronts of a kitchen. */
  readonly unitPaint: LookPaint;
  readonly rugPaint: LookPaint;
  readonly rugInnerPaint: LookPaint;
  readonly curtainPaint: LookPaint;
  readonly counterPaint: LookPaint;
  readonly potteryPaint: LookPaint;
  readonly metalPaint: LookPaint;
  readonly trimPaint: LookPaint;
  readonly wallPaint: LookPaint;
  readonly accentPaint: LookPaint;
  readonly softBlack = lookCloth("#2c2e33", "wool", 3.5);

  constructor(readonly colours: LookColours = COZY) {
    const c = colours;
    this.woodPaint = lookCloth(c.wood, c.grain, 1.3, 0.55, 0.35);
    this.framePaint = lookCloth(c.bedFrame, "linen", 3);
    this.beddingPaint = lookCloth(c.bedding, "jersey", 2.4, 0.95, 0.5);
    this.pillowPaint = lookCloth(c.trim, "jersey", 3, 0.95, 0.4);
    this.throwPaint = lookCloth(c.throwColour, "knit", 3.4, 1, 1.4);
    this.seatPaint = c.chairCloth === "leather" ? lookCloth(c.chair, "leather", 1.6, 0.5, 0.7) : lookCloth(c.chair, c.chairCloth, 2.8, 0.95, 0.9);
    this.towelPaint = lookCloth(c.throwColour, "teddy", 3, 1, 0.8);
    this.unitPaint = lookPlain(c.trim, 0.45);
    this.rugPaint = lookCloth(c.rug, "teddy", 1.7, 1, 1.6);
    this.rugInnerPaint = lookCloth(c.rug, "wool", 1.2, 1);
    this.curtainPaint = lookCloth(c.curtain, "linen", 2.6, 1);
    this.counterPaint = lookCloth(c.counter, "marble", 0.9, 0.2, 0.1);
    this.potteryPaint = lookPlain(c.counter, 0.3);
    this.metalPaint = lookPlain(c.metalColour, 0.38, 0.6);
    this.trimPaint = lookPlain(c.trim, 0.5);
    this.wallPaint = lookPlain(c.wall, 0.93);
    this.accentPaint = lookPlain(c.accent, 0.93);
  }
}

// ── a room's floor ───────────────────────────────────────────────────────

export type LookFinish = "carpet" | "wood" | "tile";

/** What a room's floor is laid with: what the map says of it, else tiles
 * where the map guesses them, else what the home has. */
export function lookFinishOf(room: Pick<HomeMapRoom, "name" | "objects" | "finish">, decor: HomeMapDecor | undefined): LookFinish {
  const kind = homeFloorKind(room);
  const own: LookFinish = kind === "wood" ? "wood" : kind === "tile" || kind === "stone" ? "tile" : "carpet";
  if (room.finish !== undefined || own === "tile") return own;
  const { style, floor } = lookDecorKnown(decor);
  if (floor === "carpet") return "carpet";
  if (floor !== undefined) return "wood";
  // The first style leaves each room as it was guessed.
  return style === "cozy" ? own : "wood";
}

/** A floor's material, in the room's own colour when it has one. */
export function lookFloorPaint(finish: LookFinish, color: string | undefined, { colours }: LookStyle): LookPaint {
  switch (finish) {
    case "carpet": return lookTinted(lookCloth(colours.floor, "carpet", 0.9, 1, 1.1), color);
    case "wood": return lookTinted(lookCloth(colours.boards, colours.boardGrain, colours.boardGrain === "herringbone" ? 0.5 : 0.42, 0.5, 0.7), color);
    case "tile": return lookTinted(lookCloth(colours.tile, "tiles", 1.1, 0.38, 0.5), color);
  }
}
