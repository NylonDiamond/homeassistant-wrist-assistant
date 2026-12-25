// The looks of a tile as pictures: a grid of small cards, each the very tile
// in that look, drawn by the stage's own tile face with the person's device,
// its name under it. Add a tile opens one under a device, and "Works as" in a
// tile's settings is one; both show the same pictures in the same order. The
// list is `tile-looks.ts`.

import { type TemplateResult, css, html, nothing } from "lit";
import { uiIcon } from "../ui-icons.js";
import { watchAddStepTo } from "./add-tile-list.js";
import type { WatchAddSample } from "./add-tile-samples.js";
import type { AddTilePictureFrame } from "./add-tile-visit.js";
import type { WatchPage } from "./model.js";
import { type WatchPagePreviewInput, renderWatchTileFace } from "./preview.js";
import { type LooksOpen, TILE_LOOKS_CLOSED, TILE_LOOKS_FEW, TILE_LOOKS_PLAIN, type TileLook, type TileLooks, tileLookBig, tileLookFeels, tileLookWide, tileLooksMany, tileLooksShown } from "./tile-looks.js";
import type { LiveDevice, LiveFeel } from "./live-tiles.js";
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
  looks: TileLooks;
  device: LiveDevice;
  /** The kind of the device, which says how big a plain look is. */
  kind: string;
  frame: PictureFrameOf | undefined;
  /** The tile in a look, for its picture. */
  sample: (look: TileLook) => DrawnSample | undefined;
  /** A picture is drawn again only when one of these changes. */
  deps: readonly unknown[];
  /** The one in use, or added. */
  on: (look: TileLook) => boolean;
  /** `radio`: one of them is the tile's; `option`: of the devices' list. */
  role: "radio" | "option";
  /** The words over the grid, and its name to a screen reader. */
  label: string;
  /** Each card's own id, for the arrow keys of a list. */
  id?: (look: TileLook) => string;
  /** The card the keys are on. */
  lit?: (look: TileLook) => boolean;
  events: (look: TileLook) => LookCardEvents;
  disabled?: boolean;
  /** Whether all of them are open, and how that changes. Absent: they all are,
   * with nothing over them. */
  open?: { now: LooksOpen; to: (next: LooksOpen) => void };
  /** The button or the chip the keys are on, by its own id. */
  litId?: string | undefined;
  /** The start of those ids. */
  idStart?: string;
  /** One line under the grid. */
  note?: string | undefined;
}

/** What opens, narrows and shuts all the looks, in the order it is drawn, so
 * that the keys of a list go the same way. */
export interface LooksButton {
  id: string;
  label: string;
  count?: number;
  on: boolean;
  to: LooksOpen;
  /** To a screen reader. */
  says: string;
}

export const ALL_LOOKS_WORDS = { all: "All looks", fewer: "Fewer looks", kinds: "Kinds of look" } as const;

/** The chips over the grid, while all are open, and the button under it. Both
 * empty where there are no more looks than show at first. */
export function looksButtons(looks: TileLooks, open: LooksOpen, idStart: string): { chips: LooksButton[]; foot: LooksButton | undefined } {
  if (!tileLooksMany(looks)) return { chips: [], foot: undefined };
  const n = looks.live.length;
  if (!open.all) return { chips: [], foot: { id: `${idStart}all`, label: ALL_LOOKS_WORDS.all, count: n, on: false, to: { all: true }, says: `All ${n} looks` } };
  const feels = tileLookFeels(looks.live);
  const picked = feels.find((one) => one.feel === open.feel)?.feel;
  const chip = (feel: LiveFeel | undefined, label: string, count: number): LooksButton =>
    ({ id: `${idStart}feel-${feel ?? "all"}`, label, count, on: picked === feel, to: { all: true, ...(feel === undefined ? {} : { feel }) }, says: `${label}, ${count} ${count === 1 ? "look" : "looks"}` });
  return {
    chips: feels.length < 2 ? [] : [chip(undefined, "All", n), ...feels.map((one) => chip(one.feel, one.label, one.count))],
    foot: { id: `${idStart}fewer`, label: ALL_LOOKS_WORDS.fewer, on: false, to: TILE_LOOKS_CLOSED, says: `Show only the first ${TILE_LOOKS_FEW}` },
  };
}

export interface LookCardEvents {
  click: (e: Event) => void;
  down?: (e: PointerEvent) => void;
  move?: (e: PointerEvent) => void;
  leave?: () => void;
}

/** What a card says to a screen reader: its name, what it does, and in a list
 * whether it was added. */
function cardLabel(input: LookCardsInput, look: TileLook): string {
  return `${look.name}. ${look.hint}${input.role === "option" && input.on(look) ? " Added." : ""}`;
}

function lookCard(input: LookCardsInput, look: TileLook, first: boolean): TemplateResult {
  const on = input.on(look);
  const big = tileLookBig(look, input.device, input.kind);
  const wide = big || tileLookWide(look, input.device, input.kind);
  const e = input.events(look);
  const radio = input.role === "radio";
  return html`<button type="button" role=${input.role} id=${input.id?.(look) ?? nothing} data-look=${look.key}
    class="tl-card ${on ? "on" : ""} ${wide ? "wide" : ""} ${big ? "big" : ""} ${input.lit?.(look) === true ? "hl" : ""}" ?disabled=${input.disabled === true}
    tabindex=${radio && first ? "0" : "-1"} aria-checked=${radio ? (on ? "true" : "false") : nothing} aria-selected=${radio ? nothing : on ? "true" : "false"}
    aria-label=${cardLabel(input, look)} title=${look.hint}
    @mousedown=${radio ? undefined : (ev: MouseEvent) => ev.preventDefault()}
    @pointerdown=${e.down} @pointermove=${e.move} @pointerleave=${e.leave} @click=${e.click}>
    <span class="tl-well" style=${`--k:${look.face?.color ?? "#8E8E93"}`}>${whenSeen([look.key, ...input.deps], () => {
      const sample = input.sample(look);
      return (sample === undefined ? undefined : drawTileSample(input.frame, sample, big ? ROOM.big : wide ? ROOM.wide : ROOM.one)) ?? html`<span class="tl-none">${uiIcon("shape")}</span>`;
    })}</span>
    <span class="tl-name"><span>${look.name}</span>${on ? html`<i class="tl-tick" aria-hidden="true">${uiIcon("check")}</i>` : nothing}</span>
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

/** The pictures: the live tiles, then the plain ones under their quiet title.
 * Of many live tiles the first few, with a button that opens them all. */
export function renderLookCards(input: LookCardsInput): TemplateResult {
  const open = input.open?.now ?? { all: true };
  const { live, plain } = input.open === undefined ? input.looks : tileLooksShown(input.looks, open, [...input.looks.live, ...input.looks.plain].find(input.on)?.key);
  const { chips, foot } = input.open === undefined ? { chips: [], foot: undefined } : looksButtons(input.looks, open, input.idStart ?? "tl-");
  const all = [...live, ...plain];
  // The keys come to the one in use, or the first.
  const entry = all.find(input.on) ?? all[0];
  const grid = (looks: readonly TileLook[]) => looks.map((look) => lookCard(input, look, look === entry));
  const list = input.role === "option";
  const titled = live.length > 0 && plain.length > 0;
  const part = (label: string, looks: readonly TileLook[]) => (looks.length === 0 ? nothing : html`<div class="tl-grid" role=${list ? "group" : nothing} aria-label=${list ? label : nothing}>${grid(looks)}</div>`);
  // In a list each is one of its options; elsewhere a button of its own.
  const button = (one: LooksButton, cls: string) => html`<button type="button" class="${cls} ${one.on ? "on" : ""} ${input.litId === one.id ? "hl" : ""}" id=${one.id} role=${list ? "option" : nothing}
    tabindex=${list ? "-1" : nothing} aria-selected=${list ? (one.on ? "true" : "false") : nothing} aria-pressed=${!list && cls === "tl-chip" ? (one.on ? "true" : "false") : nothing}
    aria-label=${one.says} @mousedown=${list ? (ev: MouseEvent) => ev.preventDefault() : undefined}
    @click=${(ev: Event) => pressLooksButton(ev, one, () => input.open?.to(one.to))}>${one.label}${one.count === undefined ? nothing : html`<i>${one.count}</i>`}</button>`;
  return html`<div class="tl-all">
    ${chips.length === 0 ? nothing : html`<div class="tl-chips" role="group" aria-label=${ALL_LOOKS_WORDS.kinds}>${chips.map((one) => button(one, "tl-chip"))}</div>`}
    <div class="tl" role=${list ? "presentation" : "radiogroup"} aria-label=${list ? nothing : input.label} @keydown=${list ? undefined : (e: KeyboardEvent) => stepThroughCards(e, ".tl-card:not(:disabled)")}>
      ${part(input.label, live)}
      ${foot === undefined ? nothing : button(foot, "tl-more")}
      ${titled ? html`<div class="tl-plain" aria-hidden="true">${TILE_LOOKS_PLAIN}</div>` : nothing}
      ${part(titled ? `${input.label}, ${TILE_LOOKS_PLAIN.toLowerCase()}` : input.label, plain)}
    </div>
    ${input.note === undefined ? nothing : html`<div class="tl-note">${input.note}</div>`}
  </div>`;
}

/** The button that was pressed is another one, or none, once it is drawn: the
 * focus stays where the looks are. */
function pressLooksButton(e: Event, one: LooksButton, press: () => void): void {
  const from = e.currentTarget as HTMLElement | null;
  const all = from?.closest?.<HTMLElement>(".tl-all") ?? undefined;
  const focused = from !== null && typeof from.matches === "function" && from.matches(":focus-visible");
  press();
  if (all === undefined || one.to.feel !== undefined) return;
  // The kinds stand over the looks, out of sight on a phone's sheet.
  requestAnimationFrame(() => (one.to.all ? all.querySelector(".tl-chip.on") ?? all : all).scrollIntoView({ block: "nearest" }));
  if (focused) requestAnimationFrame(() => (all.querySelector<HTMLElement>(".tl-chip.on") ?? all.querySelector<HTMLElement>(".tl-more"))?.focus());
}

export const tileLookStyles = css`
  .tl { min-width: 0; }
  .tl-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(126px, 100%), 1fr)); grid-auto-flow: row dense; gap: 8px; min-width: 0; }
  /* The kinds of look over all of them. */
  .tl-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
  button:is(.tl-chip, .tl-more) {
    position: relative; min-height: 30px; padding: 0 11px; border: 1px solid var(--wa-line); border-radius: 15px; background: var(--wa-raised, var(--wa-card));
    font: inherit; font-size: 12.5px; font-weight: 500; color: var(--wa-ink); white-space: nowrap; cursor: pointer; scroll-margin: 130px 0 12px;
  }
  /* A finger's worth of room, with the line as low as it is. */
  button:is(.tl-chip, .tl-more)::after { content: ""; position: absolute; inset: -7px -3px; }
  button:is(.tl-chip, .tl-more) > i { margin-left: 6px; font-style: normal; font-weight: 500; color: var(--wa-muted); font-variant-numeric: tabular-nums; }
  button:is(.tl-chip, .tl-more):hover { border-color: var(--wa-line-strong); background: var(--wa-hover, var(--wa-panel)); }
  button:is(.tl-chip, .tl-more):focus-visible { outline: none; box-shadow: var(--wa-ring); }
  button.tl-chip.on { border-color: var(--wa-ink); background: var(--wa-ink); color: var(--wa-card); }
  button.tl-chip.on > i { color: inherit; opacity: .72; }
  button.tl-more { margin-top: 10px; font-weight: 600; color: var(--wa-hue-green, #1d8455); }
  button:is(.tl-chip, .tl-more).hl { border-color: var(--wa-sel-ring, var(--wa-hue-green, #1d8455)); box-shadow: inset 0 0 0 1.5px var(--wa-sel-ring, var(--wa-hue-green, #1d8455)); }
  .tl-note { margin: 10px 2px 0; font-size: 12px; line-height: 1.4; color: var(--wa-muted); }
  .tl-plain { margin: 12px 2px 6px; font-size: 12px; font-weight: 500; color: var(--wa-muted); }
  button.tl-card {
    display: flex; flex-direction: column; gap: 5px; min-width: 0; padding: 5px 5px 7px; border: 1px solid var(--wa-line); border-radius: 13px;
    background: var(--wa-raised, var(--wa-card)); color: var(--wa-ink); font: inherit; text-align: left; cursor: pointer; scroll-margin: 130px 0 12px;
    transition: border-color .12s ease-out, background-color .12s ease-out;
  }
  button.tl-card.wide { grid-column: span 2; }
  button.tl-card:hover:not(:disabled) { border-color: var(--wa-line-strong); background: var(--wa-hover, var(--wa-panel)); }
  button.tl-card:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  button.tl-card.on { border-color: var(--wa-hue-green, #1d8455); box-shadow: inset 0 0 0 1px var(--wa-hue-green, #1d8455); }
  button.tl-card:is(.hl, .hl:hover) { border-color: var(--wa-sel-ring, var(--wa-hue-green, #1d8455)); box-shadow: inset 0 0 0 1.5px var(--wa-sel-ring, var(--wa-hue-green, #1d8455)); }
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
