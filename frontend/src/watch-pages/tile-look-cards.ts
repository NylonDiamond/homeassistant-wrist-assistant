// The designs of a tile as pictures: a grid of small cards, each the very tile
// in that design, drawn by the stage's own tile face with the person's device,
// with its name and what a finger does on it. The list is `tile-looks.ts`, the
// titles it stands under `look-groups.ts`.

import type { LookGroup } from "./look-groups.js";
import { OWN_DESIGN, type LookDoes, doesLine } from "./look-does.js";
import { type TemplateResult, css, html, nothing } from "lit";
import { uiIcon } from "../ui-icons.js";
import { watchAddStepTo } from "./add-tile-list.js";
import type { WatchAddSample } from "./add-tile-samples.js";
import type { AddTilePictureFrame } from "./add-tile-visit.js";
import type { WatchPage } from "./model.js";
import { type WatchPagePreviewInput, renderWatchTileFace } from "./preview.js";
import { type TileLook, tileLookBig, tileLookWide } from "./tile-looks.js";
import type { LiveDevice } from "./live-tiles.js";
import { whenSeen } from "./when-seen.js";

/** No picture draws a tile larger than this many pixels a point. */
const PICTURE_MAX_SCALE = 2.6;

/** The part of a picture's sample a drawing reads. */
export type DrawnSample = Pick<WatchAddSample, "page" | "tile"> & Partial<Pick<WatchAddSample, "states" | "templates" | "pages" | "outline">>;

export type PictureFrameOf = (page: WatchPage) => AddTilePictureFrame | undefined;

/** The sample's tiles as the stage's tile face draws them, fitted in `room`.
 * Undefined when the editor gives no frame for it. */
export function drawTileSample(frameOf: PictureFrameOf | undefined, sample: DrawnSample, room: { width: number; height: number }): TemplateResult | undefined {
  const frame = frameOf?.(sample.page);
  const tiles = frame?.layout.tiles ?? [];
  if (frame === undefined || tiles.length === 0) return undefined;
  const left = Math.min(...tiles.map((t) => t.x));
  const top = Math.min(...tiles.map((t) => t.y));
  const width = Math.max(...tiles.map((t) => t.x + t.width)) - left;
  const height = Math.max(...tiles.map((t) => t.y + t.height)) - top;
  if (!(width > 0 && height > 0)) return undefined;
  const s = Math.min(room.width / width, room.height / height, PICTURE_MAX_SCALE);
  const base: WatchPagePreviewInput = { ...frame.input(s), kindOnly: true };
  const states = sample.states ?? {}, pages = sample.pages ?? [], templates = sample.templates ?? new Map();
  const made = Object.keys(states);
  // The made up things go over the home's own, and are drawn as given
  // whatever state the previews hold.
  const input: WatchPagePreviewInput = made.length === 0 && templates.size === 0 && pages.length === 0 ? base : {
    ...base,
    pages: [...base.pages, ...pages],
    states: { ...base.states, ...states },
    testedIds: new Set([...(base.testedIds ?? []), ...made]),
    templates: new Map([...(base.templates ?? []), ...templates]),
  };
  const px = (v: number) => Math.round(v * s * 100) / 100;
  return html`<span class="at-pic" style=${`width:${px(width)}px;height:${px(height)}px`}>${tiles.map((t) => html`<span
    class="at-pic-tile ${sample.outline === true && t.tile.id === sample.tile.id ? "outline" : ""}"
    style=${`left:${px(t.x - left)}px;top:${px(t.y - top)}px;width:${px(t.width)}px;height:${px(t.height)}px`}>${
      renderWatchTileFace(t.tile, { width: t.width, height: t.height }, input, frame.layout.unit)}</span>`)}</span>`;
}

/** The room of a card's picture, of one that takes two places, and of one
 * that is high as well. */
const ROOM = { one: { width: 112, height: 92 }, wide: { width: 244, height: 92 }, big: { width: 244, height: 158 } } as const;

export interface LookCardsInput {
  /** All of them under their titles. */
  groups: readonly LookGroup[];
  device: LiveDevice;
  /** The kind of the device, which says how big a plain look is. */
  kind: string;
  frame: PictureFrameOf | undefined;
  /** The tile in a look, for its picture. */
  sample: (look: TileLook) => DrawnSample | undefined;
  /** A picture is drawn again only when one of these changes. */
  deps: readonly unknown[];
  /** The one in use. */
  on: (look: TileLook) => boolean;
  /** Their name to a screen reader. */
  label: string;
  press: (look: TileLook) => void;
  disabled?: boolean;
  /** What a finger does on each. */
  does: (look: TileLook) => LookDoes;
  /** The key of the one to start with. */
  best?: string | undefined;
  /** One line under the grid. */
  note?: string | undefined;
}

function lookCard(input: LookCardsInput, look: TileLook, first: boolean): TemplateResult {
  const on = input.on(look);
  const big = tileLookBig(look, input.device, input.kind);
  const wide = big || tileLookWide(look, input.device, input.kind);
  return html`<button type="button" role="radio" data-look=${look.key} class="tl-card ${on ? "on" : ""} ${wide ? "wide" : ""} ${big ? "big" : ""}" ?disabled=${input.disabled === true}
    tabindex=${first ? "0" : "-1"} aria-checked=${on ? "true" : "false"} aria-label=${`${look.name}. ${look.hint}`} title=${look.hint} @click=${() => input.press(look)}>
    <span class="tl-well" style=${`--k:${look.face?.color ?? "#8E8E93"}`}>${whenSeen([look.key, ...input.deps], () => {
      const sample = input.sample(look);
      return (sample === undefined ? undefined : drawTileSample(input.frame, sample, big ? ROOM.big : wide ? ROOM.wide : ROOM.one)) ?? html`<span class="tl-none">${uiIcon("shape")}</span>`;
    })}</span>
    <span class="tl-name"><span>${look.name}</span>${on ? html`<i class="tl-tick" aria-hidden="true">${uiIcon("check")}</i>` : nothing}</span>
    ${look.key === input.best ? html`<span class="tl-own">Recommended</span>` : nothing}${look.name === OWN_DESIGN ? html`<span class="tl-own">Customizable</span>` : nothing}${doesLine(input.does(look))}
  </button>`;
}

/** Which picture an arrow key goes to from the one at `at`, by where they stand:
 * a wide one can leave a place that a later small one fills. -1 past the first
 * and `boxes.length` past the last, where there is nothing that way. */
export function lookStepTo(key: string, at: number, boxes: readonly { left: number; top: number; width: number }[]): number {
  const back = key === "ArrowLeft" || key === "ArrowUp";
  if (key === "ArrowLeft" || key === "ArrowRight") {
    const order = boxes.map((_, i) => i).sort((a, b) => (Math.abs(boxes[a]!.top - boxes[b]!.top) > 1 ? boxes[a]!.top - boxes[b]!.top : boxes[a]!.left - boxes[b]!.left));
    return order[order.indexOf(at) + (back ? -1 : 1)] ?? (back ? -1 : boxes.length);
  }
  const next = watchAddStepTo(key, at, boxes);
  return next !== at ? next : back ? -1 : boxes.length;
}

/** Left, right, up and down through a group of picture cards, Home and End.
 * They move the focus: Enter or Space picks. */
export function stepThroughCards(e: KeyboardEvent, selector: string): void {
  if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) return;
  const cards = [...(e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>(selector)];
  const at = cards.indexOf(e.target as HTMLElement);
  if (at < 0) return;
  e.preventDefault();
  const boxes = cards.map((card) => card.getBoundingClientRect());
  const next = e.key === "Home" ? 0 : e.key === "End" ? cards.length - 1 : lookStepTo(e.key, at, boxes);
  cards[next]?.focus();
}

/** Every design there is, in one list to scroll, under a few titles. The chips
 * over a long one go to a title. */
export function renderLookCards(input: LookCardsInput): TemplateResult {
  const { groups } = input;
  const all = groups.flatMap((g) => g.looks);
  // The keys come to the one in use, or the first.
  const entry = all.find(input.on) ?? all[0];
  const go = (e: Event, id: string) => (e.currentTarget as HTMLElement).closest(".tl-all")?.querySelector(`[data-g="${id}"]`)?.scrollIntoView({ block: "start", behavior: "smooth" });
  return html`<div class="tl-all">
    ${groups.length < 2 || all.length < 9 ? nothing : html`<div class="tl-chips" role="group" aria-label="Go to">${groups.map((g) => html`<button type="button" class="tl-chip" @click=${(e: Event) => go(e, g.id)}>${g.title}<i>${g.looks.length}</i></button>`)}</div>`}
    <div class="tl" role="radiogroup" aria-label=${input.label} @keydown=${(e: KeyboardEvent) => stepThroughCards(e, ".tl-card:not(:disabled)")}>
      ${groups.map((g) => html`<section class="tl-g" data-g=${g.id}>${groups.length < 2 ? nothing : html`<h4 class="tl-gt">${g.title}</h4>`}
        <div class="tl-grid">${g.looks.map((look) => lookCard(input, look, look === entry))}</div></section>`)}
    </div>
    ${input.note === undefined ? nothing : html`<div class="tl-note">${input.note}</div>`}
  </div>`;
}

export const tileLookStyles = css`
  .tl { min-width: 0; }
  .tl-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(126px, 100%), 1fr)); grid-auto-flow: row dense; gap: 8px; min-width: 0; }
  /* The titles, over all of them. */
  .tl-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
  button.tl-chip {
    position: relative; min-height: 30px; padding: 0 11px; border: 1px solid var(--wa-line); border-radius: 15px; background: var(--wa-raised, var(--wa-card));
    font: inherit; font-size: 12.5px; font-weight: 500; color: var(--wa-ink); white-space: nowrap; cursor: pointer; scroll-margin: 130px 0 12px;
  }
  /* A finger's worth of room, with the line as low as it is. */
  button.tl-chip::after { content: ""; position: absolute; inset: -7px -3px; }
  button.tl-chip > i { margin-left: 6px; font-style: normal; font-weight: 500; color: var(--wa-muted); font-variant-numeric: tabular-nums; }
  button.tl-chip:hover { border-color: var(--wa-line-strong); background: var(--wa-hover, var(--wa-panel)); }
  button.tl-chip:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .tl-g + .tl-g { margin-top: 24px; }
  .tl-g { scroll-margin-top: 120px; }
  .tl-gt { margin: 0 2px 9px; font: 620 15px/1.3 var(--wa-font); letter-spacing: -.01em; color: var(--wa-ink); }
  .tl-note { margin: 10px 2px 0; font-size: 12px; line-height: 1.4; color: var(--wa-muted); }
  button.tl-card {
    display: flex; flex-direction: column; gap: 5px; min-width: 0; padding: 5px 5px 7px; border: 1px solid var(--wa-line); border-radius: 13px;
    background: var(--wa-raised, var(--wa-card)); color: var(--wa-ink); font: inherit; text-align: left; cursor: pointer; scroll-margin: 130px 0 12px;
    transition: border-color .12s ease-out, background-color .12s ease-out;
  }
  button.tl-card.wide { grid-column: span 2; }
  .tl-own { padding: 0 5px; font-size: 12px; line-height: 1.3; color: var(--wa-hue-green, #1d8455); }
  button.tl-card:hover:not(:disabled) { border-color: var(--wa-line-strong); background: var(--wa-hover, var(--wa-panel)); }
  button.tl-card:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  button.tl-card.on { border-color: var(--wa-hue-green, #1d8455); box-shadow: inset 0 0 0 1px var(--wa-hue-green, #1d8455); }
  button.tl-card.on:focus-visible { box-shadow: var(--wa-ring); }
  button.tl-card:disabled { cursor: default; opacity: .55; }
  /* The device's own black in both skins, lit in the look's color. */
  .tl-well {
    flex: 1 0 104px; border-radius: 9px; display: grid; place-items: center; overflow: hidden;
    background: radial-gradient(85% 100% at 50% -12%, color-mix(in srgb, var(--k) 26%, transparent), transparent 72%), #08090a;
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .06);
  }
  button.tl-card.big .tl-well { flex-basis: 170px; }
  .tl-well .at-pic { transition: none; }
  .tl-none { color: rgba(255, 255, 255, .5); }
  .tl-name { display: flex; align-items: center; gap: 6px; min-height: 18px; padding: 0 4px; font-size: 12.5px; font-weight: 500; line-height: 1.25; }
  .tl-name > span { min-width: 0; overflow-wrap: anywhere; }
  .tl-does { display: flex; flex-wrap: wrap; gap: 2px 10px; padding: 0 4px; font-size: 11.5px; font-weight: 500; line-height: 1.3; color: var(--wa-muted); }
  .tl-does > span { display: inline-flex; align-items: center; gap: 4px; }
  svg.way { flex: none; color: var(--mint, #1f9d63); }
  .tl-does svg.way { width: 12px; height: 12px; }
  .tl-tick { flex: none; margin-left: auto; display: grid; place-items: center; width: 17px; height: 17px; border-radius: 50%; background: var(--mint, #1f9d63); color: light-dark(#fff, #123129); }
  .tl-tick > svg.ui-icon { width: 10px; height: 10px; }
  /* One card to a row: nothing is wide there. */
  @container insp (max-width: 300px) {
    button.tl-card.wide { grid-column: auto; }
    button.tl-card.wide .at-pic { zoom: .5; }
    button.tl-card.big .tl-well { flex-basis: 104px; }
  }
  @media (prefers-reduced-motion: reduce) { button.tl-card { transition: none; } }
`;
