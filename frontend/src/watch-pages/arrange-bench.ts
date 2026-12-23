// The tile the Look card works on (`arrange-card.ts`), as its device draws it:
// which parts it shows and which wait, where each stands, and what it would
// draw with another layout. A drag, an arrow key, the size slider and the rest
// ask here before they write, so nothing is ever put where the tile has no
// room for it. Nothing here draws, and nothing is written.

import type { WatchPageTile } from "./model.js";
import { tileEntityId, tileKind } from "./model.js";
import type { WatchPagePreviewInput } from "./preview.js";
import { type ArrangeStageFlow, type ArrangeStagePart, type ArrangeStageParts, arrangeFlowStage, arrangeFlowStart, arrangeStageParts } from "./arrange-model.js";
import { type ArrangeSnapInput, type FlowChange, type FlowHold, flowFits, flowIsLoose, flowPin, flowShown, flowTidy, flowTurn, withFlowChange } from "./arrange-snap.js";
import {
  ARRANGE_SCALE_RANGE,
  FLOW_PARTS,
  FLOW_SCALE_RANGE,
  type FlowPart,
  type TileArrange,
  arrangeFlowOf,
  encodeTileArrange,
  normalizeTileArrange,
  withArrangePart,
} from "./one-look/arrange.js";
import type { OneLookRect } from "./one-look/layout.js";

/** A tile with its cell on the page and what it is drawn with. */
export interface ArrangeDraw {
  tile: WatchPageTile;
  cell: { width: number; height: number };
  input: WatchPagePreviewInput;
  unit: number;
}

export type FlowStage = ArrangeStageParts & { flow: ArrangeStageFlow };

/** The bar and the round button, which stand beside a flow. */
export type ExtraPart = "bar" | "button";
export const isFlowPart = (part: ArrangeStagePart): part is FlowPart => (FLOW_PARTS as readonly string[]).includes(part);

/** The tile with another layout, or its own. */
export function drawnWith(draw: ArrangeDraw, arrange: TileArrange | undefined): ArrangeDraw {
  const { arrange: _was, ...tile } = draw.tile;
  const key = encodeTileArrange(arrange);
  return { ...draw, tile: (key === undefined ? tile : { ...tile, arrange: key }) as WatchPageTile };
}

/** Whether the Look card stands the big tile over the looks, not beside them. */
export const lookTileIsWide = (cell: { width: number; height: number }): boolean => cell.width >= cell.height * 1.2;

/** What a tile's parts are called, a player's by what they say. */
export function partName(tile: WatchPageTile, part: ArrangeStagePart): string {
  const player = ["media_player", "music_hub"].includes(tileKind(tileEntityId(tile)));
  switch (part) {
    case "icon": return player ? "Cover" : "Icon";
    case "name": return player ? "Title" : "Name";
    case "state": return player ? "Artist" : "Value";
    case "note": return "Detail";
    case "bar": return "Bar";
    case "button": return "Button";
  }
}
/** The same in a sentence. */
export const partWords = (tile: WatchPageTile, part: ArrangeStagePart): string => `the ${partName(tile, part).toLowerCase()}`;

/** One tile on the card. */
export class ArrangeBenchTile {
  /** What it draws now. Undefined for a tile whose picture or chart is all of
   * it. */
  readonly stage: FlowStage | undefined;
  /** The layout as stored. */
  readonly stored: TileArrange | undefined;
  private started?: { arrange: TileArrange | undefined };
  private had?: ArrangeStagePart[];

  constructor(readonly draw: ArrangeDraw) {
    this.stage = stageOf(draw);
    this.stored = normalizeTileArrange(draw.tile.arrange);
  }

  /** What a first change is made on: the layout as stored, one of before read
   * as a flow, or for neither what the tile draws by itself. */
  get start(): TileArrange | undefined {
    const { tile, cell, input, unit } = this.draw;
    this.started ??= { arrange: arrangeFlowStart(tile, cell, input, unit) };
    return this.started.arrange;
  }

  /** What the tile draws with another layout. */
  with(arrange: TileArrange | undefined): FlowStage | undefined {
    return stageOf(drawnWith(this.draw, arrange));
  }

  /** The parts for the rules of a drag (`arrange-snap.ts`). */
  get hold(): FlowHold | undefined {
    const { stage } = this;
    if (stage === undefined) return undefined;
    const flow = arrangeFlowOf(this.start);
    const parts: FlowHold["parts"] = {};
    for (const part of FLOW_PARTS) {
      const rect = stage.parts[part];
      const said = stage.flow.parts[part];
      if (rect === undefined || said === undefined) continue;
      const own = flow.parts[part];
      parts[part] = {
        rect, spot: own?.spot ?? said.spot,
        ...(own?.dx === undefined ? {} : { dx: own.dx }), ...(own?.dy === undefined ? {} : { dy: own.dy }),
      };
    }
    return {
      size: stage.size, content: stage.content, low: stage.flow.low, parts,
      ...(flow.order === undefined ? {} : { order: flow.order }), name: (part) => partWords(this.draw.tile, part),
    };
  }

  /** The parts drawn now, the bar and the round button last. */
  get shown(): ArrangeStagePart[] {
    const { stage } = this;
    if (stage === undefined) return [];
    return ([...FLOW_PARTS, "bar", "button"] as const).filter((part) => stage.parts[part] !== undefined && (!isFlowPart(part) || stage.flow.parts[part] !== undefined));
  }

  /** The parts the tile has and does not draw: hidden, or without room. */
  get waiting(): ArrangeStagePart[] {
    const { shown } = this;
    return this.parts.filter((part) => !shown.includes(part));
  }

  /** Every part the tile has. */
  get parts(): ArrangeStagePart[] {
    if (this.had !== undefined) return this.had;
    // A narrow tile with two buttons has an icon only once it is asked for.
    const all = this.with({ v: 1, parts: {}, flow: { parts: { icon: { hidden: false } } } });
    const has = (part: ArrangeStagePart) => all !== undefined && (all.parts[part] !== undefined || (isFlowPart(part) && all.flow.dropped.includes(part)));
    return this.had = ([...FLOW_PARTS, "bar", "button"] as const).filter((part) => has(part) || this.stage?.parts[part] !== undefined);
  }

  /** The layout after a change to its flow, or undefined when the tile has no
   * room for it. */
  after(part: FlowPart, change: FlowChange): TileArrange | undefined {
    const { hold } = this;
    if (hold === undefined) return undefined;
    const next = withFlowChange(this.start, change);
    const stage = this.with(next);
    if (stage === undefined) return undefined;
    return flowFits(hold, part, change, stage.flow) ? next : undefined;
  }

  /** The layout with a waiting part back on the tile: where it stood, else at
   * the first place with room for it. */
  back(part: ArrangeStagePart): TileArrange | undefined {
    if (!isFlowPart(part)) return withArrangePart(this.extraBase, part, ({ hidden: _hidden, ...rest }) => rest);
    const own = this.after(part, { parts: { [part]: { hidden: false } } });
    if (own !== undefined) return own;
    for (const spot of ["tl", "tr", "bl", "br", "tc", "bc", "mc", "ml", "mr"] as const) {
      const next = this.after(part, { parts: { [part]: { hidden: false, spot, dx: undefined, dy: undefined } } });
      if (next !== undefined) return next;
    }
    // Smaller, before it is refused: a short tile holds a small icon.
    return this.after(part, { parts: { [part]: { hidden: false, scale: FLOW_SCALE_RANGE[0], dx: undefined, dy: undefined } } });
  }

  /** The layout with a part off the tile, undefined for the last one. */
  without(part: ArrangeStagePart): TileArrange | undefined {
    if (!isFlowPart(part)) return withArrangePart(this.extraBase, part, (e) => ({ ...e, hidden: true }));
    const { hold } = this;
    if (hold === undefined || flowShown(hold).length < 2) return undefined;
    return withFlowChange(this.start, { parts: { [part]: { hidden: true } } });
  }

  /** The size a part is asked for, and the one there is room for. */
  size(part: ArrangeStagePart): { asked: number; drawn: number; range: readonly [number, number] } {
    if (!isFlowPart(part)) {
      const asked = this.stored?.parts[part]?.scale ?? 1;
      return { asked, drawn: asked, range: ARRANGE_SCALE_RANGE };
    }
    const asked = arrangeFlowOf(this.start).parts[part]?.scale ?? 1;
    return { asked, drawn: this.stage?.flow.parts[part]?.scale ?? asked, range: FLOW_SCALE_RANGE };
  }

  /** A part at a size, no bigger than there is room for: the size it gets,
   * which is one that is drawn, and the layout with it. That is the tile's own
   * while the size stays what it was, so asking for more than fits changes
   * nothing. */
  sized(part: ArrangeStagePart, scale: number): { scale: number; arrange: TileArrange | undefined } {
    const { asked, range: [least, most] } = this.size(part);
    const want = Math.round(Math.min(most, Math.max(least, scale)) * 100) / 100;
    if (!isFlowPart(part)) return { scale: want, arrange: want === asked ? this.stored : withArrangePart(this.extraBase, part, (e) => ({ ...e, scale: want })) };
    const asking = (to: number) => withFlowChange(this.start, { parts: { [part]: { scale: to } } });
    const room = want <= 1 ? want : this.with(asking(want))?.flow.parts[part]?.scale ?? want;
    const got = want <= 1 ? want : Math.max(1, Math.min(want, Math.ceil(room * 100 - 0.001) / 100));
    return { scale: got, arrange: got === asked ? this.stored : asking(got) };
  }

  /** Whether a text is drawn bold, and the layout with it the other way. The
   * icon, the bar and the button have no weight. */
  bold(part: ArrangeStagePart): { on: boolean; other: TileArrange } | undefined {
    if (!isFlowPart(part) || part === "icon") return undefined;
    const on = this.stage?.flow.parts[part]?.bold === true;
    return { on, other: withFlowChange(this.start, { parts: { [part]: { bold: !on } } }) };
  }

  /** The layout with a part one turn up or down in its stack. */
  turned(part: ArrangeStagePart, by: -1 | 1): TileArrange | undefined {
    const { hold } = this;
    const change = hold === undefined || !isFlowPart(part) ? undefined : flowTurn(hold, part, by);
    return change === undefined ? undefined : this.after(part as FlowPart, change);
  }

  /** Whether every part stands by its own numbers (Place freely). */
  get loose(): boolean {
    return this.hold !== undefined && flowIsLoose(this.hold);
  }

  /** The layout with Place freely the other way: every part stays where it is,
   * or goes to the place it is nearest to. */
  get looseTurned(): TileArrange | undefined {
    const { hold } = this;
    if (hold === undefined) return undefined;
    return withFlowChange(this.start, flowIsLoose(hold) ? flowTidy(hold) : flowPin(hold));
  }

  /** The two things that lie on each other, which only parts placed freely do,
   * and the layout that puts them back at places of the tile. */
  get covers(): { say: string; fixed: TileArrange } | undefined {
    const { hold } = this;
    const pair = this.stage?.flow.covers;
    if (hold === undefined || pair === undefined) return undefined;
    const [a, b] = pair;
    const { tile } = this.draw;
    const second = b === "button" ? "a button" : partWords(tile, b);
    const first = partWords(tile, a);
    return {
      say: `${first.charAt(0).toUpperCase()}${first.slice(1)} covers ${second}`,
      fixed: withFlowChange(this.start, flowTidy(hold, b === "button" ? [a] : [a, b])),
    };
  }

  /** What an edit of the bar or the round button is made on: they move in a
   * layout of before too, where the tile draws one. */
  get extraBase(): TileArrange | undefined {
    const { tile, cell, input, unit } = this.draw;
    return this.stored?.flow === undefined && arrangeStageParts(tile, cell, input, unit) === undefined ? this.start : this.stored;
  }

  /** What a drag of the bar or the round button knows (`snappedArrangePart`):
   * the box its spots stand in, read from where the first of them puts it. */
  extraSnap(part: ExtraPart): Pick<ArrangeSnapInput, "tile" | "content" | "native" | "part" | "entry" | "drawn" | "others"> | undefined {
    const { stage } = this;
    const drawn = stage?.parts[part];
    if (stage === undefined || drawn === undefined) return undefined;
    const base = this.extraBase;
    const entry = base?.parts[part];
    const corner = this.with(withArrangePart(base, part, (e) => ({ ...(e.scale === undefined ? {} : { scale: e.scale }), spot: "tl" })))?.parts[part];
    const x = corner?.x ?? stage.content.x, y = corner?.y ?? stage.content.y;
    const scale = entry?.scale ?? 1;
    const width = drawn.width / scale, height = drawn.height / scale;
    const middle = (from: number, length: number, move: number) => from + length / 2 - move;
    const native: OneLookRect = {
      x: middle(drawn.x, drawn.width, (entry?.dx ?? 0) * stage.size.width) - width / 2,
      y: middle(drawn.y, drawn.height, (entry?.dy ?? 0) * stage.size.height) - height / 2, width, height,
    };
    return {
      tile: stage.size, content: { x, y, width: stage.size.width - 2 * x, height: stage.size.height - 2 * y }, native, part, entry, drawn,
      others: this.shown.flatMap((p) => (p === part ? [] : [stage.parts[p]!])),
    };
  }
}

function stageOf({ tile, cell, input, unit }: ArrangeDraw): FlowStage | undefined {
  return arrangeFlowStage(tile, cell, input, unit);
}
