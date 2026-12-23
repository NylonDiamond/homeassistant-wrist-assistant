// The Look card's ready looks: the eight it offers (`READY_LOOKS`), which of
// them a tile can wear, and which one a stored layout is. The five shapes from
// before (`ARRANGE_LOOKS`) keep their names. Nothing here draws. The card is
// `arrange-card.ts`.

import { arrangeFaceBlock, arrangeFrame, arrangeOffered, ARRANGE_LOOKS, type ArrangeFrameSource } from "./arrange-model.js";
import { type WatchPageTile } from "./model.js";
import { type FlowPart, type TileArrange, FLOW_PARTS, encodeTileArrange, normalizeTileArrange } from "./one-look/arrange.js";
import { type FlowLayout, flowLayout } from "./one-look/arrange-flow.js";
import { withOptional } from "./tile-settings-model.js";

/** A frame on the device showing the page, or on the other one for a tile
 * that is Off on this one. */
function frameOf(source: ArrangeFrameSource, tile: WatchPageTile) {
  return arrangeFrame(source, tile) ?? arrangeFrame({ ...source, device: source.device === "iphone" ? "watch" : "iphone" }, tile);
}

// ── the eight ready looks ────────────────────────────────────────────────
//
// Standard is no key: a tile draws as it always
// did. Every other look is a constant with both halves: `flow`, which an app
// that knows it draws on any tile, and `parts`, which an older app draws, with
// no two texts on one spot and no icon over the words. The five shapes above
// (`ARRANGE_LOOKS`) are what tiles hold from before: they draw as they did, and
// keep their names here.

export type ReadyLook = "standard" | "left" | "big" | "corners" | "top" | "bigicon" | "icon" | "text";

const HIDE = { hidden: true } as const;

/** The looks in the order the card shows them. */
export const READY_LOOKS: readonly { id: ReadyLook; label: string; arrange: TileArrange | undefined }[] = [
  { id: "standard", label: "Standard", arrange: undefined },
  {
    id: "left", label: "Left", arrange: {
      v: 1,
      parts: { icon: { spot: "tl", scale: 0.8 }, name: { spot: "bl" }, state: { spot: "ml", dy: 0.12 } },
      flow: { parts: { icon: { spot: "tl" }, name: { spot: "bl" }, state: { spot: "bl" }, note: { spot: "bl" } } },
    },
  },
  {
    id: "big", label: "Big value", arrange: {
      v: 1,
      parts: { icon: HIDE, state: { spot: "mc", scale: 1.5 } },
      flow: { parts: { icon: HIDE, name: { spot: "bc" }, state: { spot: "mc", scale: 1.9 }, note: { spot: "bc" } } },
    },
  },
  {
    id: "corners", label: "Corners", arrange: {
      v: 1,
      parts: { icon: { spot: "tl" }, name: { spot: "bl" }, state: { spot: "tr" } },
      flow: { parts: { icon: { spot: "tl" }, name: { spot: "bl" }, state: { spot: "tr" }, note: { spot: "bl" } } },
    },
  },
  {
    id: "top", label: "Name top", arrange: {
      v: 1,
      parts: { icon: { spot: "mc", scale: 0.8 }, name: { spot: "tc" }, state: { spot: "bc" } },
      flow: { parts: { icon: { spot: "mc", scale: 1.3 }, name: { spot: "tc" }, state: { spot: "bc" }, note: { spot: "bc" } } },
    },
  },
  {
    id: "bigicon", label: "Big icon", arrange: {
      v: 1,
      parts: { icon: { spot: "tc", scale: 1.2 }, name: { spot: "bc" }, state: HIDE },
      flow: { parts: { icon: { spot: "mc", scale: 1.6 }, name: { spot: "bc" }, state: HIDE, note: HIDE } },
    },
  },
  {
    id: "icon", label: "Icon only", arrange: {
      v: 1,
      parts: { icon: { spot: "mc", scale: 1.25 }, name: HIDE, state: HIDE },
      flow: { parts: { icon: { spot: "mc", scale: 1.7, hidden: false }, name: HIDE, state: HIDE, note: HIDE } },
    },
  },
  {
    id: "text", label: "Text only", arrange: {
      v: 1,
      parts: { icon: HIDE, name: { spot: "bl" }, state: { spot: "ml", dy: 0.12 } },
      flow: { parts: { icon: HIDE, name: { spot: "bl" }, state: { spot: "bl" }, note: { spot: "bl" } } },
    },
  },
];

const written = (arrange: TileArrange | undefined): string | undefined => JSON.stringify(encodeTileArrange(arrange));

/** Which look a stored `arrange` is: one of the eight, one of the shapes from
 * before under its name (`old`), or undefined for a layout of its own. */
export function readyLookOf(arrange: unknown): { id: ReadyLook; label: string; old: boolean } | undefined {
  const key = written(normalizeTileArrange(arrange));
  const ready = READY_LOOKS.find((l) => written(l.arrange) === key);
  if (ready !== undefined) return { id: ready.id, label: ready.label, old: false };
  const old = ARRANGE_LOOKS.find((l) => written(l.arrange) === key);
  return old === undefined ? undefined : { id: old.id, label: old.label, old: true };
}

/** The tile with one of the eight looks on it. */
export function tileWithReadyLook(tile: WatchPageTile, look: ReadyLook): WatchPageTile {
  return withOptional(tile, "arrange", encodeTileArrange(READY_LOOKS.find((l) => l.id === look)?.arrange));
}

/** How far a part may stand from where another look has it, and still look the
 * same: across and in width a share of the tile, in points no less and no more
 * than these, and down in points. Two lines the other way round are further
 * apart than this. */
const LIKE = { share: 0.18, least: 8, most: 20, down: 5 } as const;

/** Whether two layouts come out alike: the same parts at about the same places. */
function isLike(a: FlowLayout, b: FlowLayout, width: number): boolean {
  const across = Math.min(LIKE.most, Math.max(LIKE.least, LIKE.share * width));
  return FLOW_PARTS.every((part) => {
    const one = a.parts[part]?.rect, two = b.parts[part]?.rect;
    if (one === undefined || two === undefined) return one === two;
    return Math.abs(one.x - two.x) <= across && Math.abs(one.width - two.width) <= across && Math.abs(one.y - two.y) <= LIKE.down;
  });
}

/** The looks worth showing for a tile, in their order: without one that needs
 * a part the tile does not have or has no room for, without one that cuts the
 * name where another look shows it whole, on one line or two, and without one
 * that comes out like Standard or like one before it. A player's title changes with
 * what plays, so its looks do not go by it. Standard always shows, and so does the
 * look on the tile now. Empty for a tile whose parts cannot move. */
export function readyLooksFor(source: ArrangeFrameSource, tile: WatchPageTile): readonly { id: ReadyLook; label: string }[] {
  if (!arrangeOffered(tile)) return [];
  const now = readyLookOf(tile.arrange);
  const out: { id: ReadyLook; label: string }[] = [];
  const seen: FlowLayout[] = [];
  const models = READY_LOOKS.map((look) => frameOf(source, tileWithReadyLook(tile, look.id))?.model);
  const cutsName = models.map((model) => (model?.flow?.face === "player" ? undefined : model?.flow?.layout.parts.name?.cut));
  const whole = cutsName.includes(false);
  // Every part at its own place is what Standard draws.
  const own = models.find((model) => model?.flow !== undefined)?.flow;
  if (own !== undefined) seen.push(flowLayout(own.input, { parts: {} }));
  for (const [i, look] of READY_LOOKS.entries()) {
    const model = models[i];
    if (look.id === "standard") {
      if (arrangeFaceBlock(model) !== undefined && model?.flow === undefined) {
        // A cover or a picture can still give way to a player's own parts.
        if (frameOf(source, tileWithReadyLook(tile, "left"))?.model?.flow === undefined) return [];
      }
      out.push({ id: look.id, label: look.label });
      continue;
    }
    const drawn = model?.flow?.layout;
    const asks = look.arrange!.flow!.parts;
    const wants = (part: FlowPart) => asks[part]?.hidden !== true && asks[part]?.spot !== undefined && part !== "note";
    const missing = drawn === undefined || FLOW_PARTS.some((part) => wants(part) && (drawn.parts[part] === undefined || drawn.parts[part]!.cut) && needs(look.id, part));
    const alike = drawn !== undefined && seen.some((other) => isLike(drawn, other, model!.flow!.input.tile.width));
    if ((missing || (whole && cutsName[i] === true) || alike) && now?.id !== look.id) continue;
    if (drawn !== undefined) seen.push(drawn);
    out.push({ id: look.id, label: look.label });
  }
  return out;
}

/** The parts a look is nothing without. Left, Corners and Name top still say
 * something new on a tile with no value (a scene) or no name shown. */
function needs(look: ReadyLook, part: FlowPart): boolean {
  if (part === "icon") return true;
  return look === "big" ? part === "state" : look === "text" ? part === "name" : false;
}
