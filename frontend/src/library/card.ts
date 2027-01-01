// A thing of the Library as a picture: the picture on its own rounded ground,
// its name with what it is under it, then the devices it is on, which open a
// list of ticks. The Pages, Status pages and Menus lists draw it, and the
// Complications list wears the same look (`libraryLookStyles`), with the row
// of pills, switches and the green New button over them all.

import { css, html, nothing, type TemplateResult } from "lit";
import { deviceShape } from "../device-column.js";
import { isPad } from "../page-kind.js";
import { uiIcon } from "../ui-icons.js";
import type { LinkDevice } from "../watch-pages/devices.js";
import type { BoardMenuItem } from "./board.js";
import { sameId } from "./model.js";

/** What a card's picture is cut to: a phone's page, an iPad's, or a watch's
 * screen, which a list of several kinds uses for all. */
export type CardWell = "phone" | "pad" | "watch";

const WELL_RATIO: Readonly<Record<CardWell, number>> = { phone: 1.6, pad: 540 / 858, watch: 334 / 280 };
/** The narrowest card, and the room between two. */
const CARD_MIN: Readonly<Record<CardWell, number>> = { phone: 170, pad: 340, watch: 170 };
export const CARD_GAP = 24;
/** The room a watch's page keeps from its case's edge. */
export const WATCH_WELL_SIDE = 9;
export const WATCH_WELL_TOP = 14;

export interface CardGrid {
  well: CardWell;
  cols: number;
  /** One card, and the picture on it, in CSS pixels. */
  width: number;
  height: number;
}

/** How a list of pictures fits in `room`. Two to a row on a phone. */
export function cardGrid(well: CardWell, room: number, count: number): CardGrid {
  const gap = room < 480 ? 14 : CARD_GAP;
  const min = room < 480 && well !== "pad" ? 140 : CARD_MIN[well];
  const cols = Math.max(1, Math.floor((Math.max(room, min) + gap) / (min + gap)));
  // A few cards keep a card's size: they do not grow to fill the row.
  const width = Math.floor((Math.max(room, min) - (cols - 1) * gap) / cols);
  return { well, cols: Math.min(cols, Math.max(count, 1)), width, height: Math.round(width * WELL_RATIO[well]) };
}

export function cardGridStyle(grid: CardGrid): string {
  return `grid-template-columns:repeat(${grid.cols},${grid.width}px)`;
}

export interface LibraryCardInput {
  key: string;
  name: string;
  detail: string;
  title: string;
  grid: CardGrid;
  /** Where it stands in the grid: what it opens stays on the page. */
  index: number;
  picture: unknown;
  owners: readonly string[];
  devices: readonly LinkDevice[];
  /** Said after the devices: why the last tick did not land. */
  note?: { text: string; ok: boolean };
  onOpen: (e: MouseEvent) => void;
  /** The list of devices is open. */
  devicesOpen: boolean;
  onDevices: () => void;
  devicesList: () => TemplateResult;
  devicesTitle: string;
  /** The ··· menu, by what it holds; none while picking. */
  more?: readonly BoardMenuItem[];
  moreOpen: boolean;
  onMore: (open: boolean) => void;
  /** Several are being picked: the box before the name. */
  pick?: { on: boolean; box: TemplateResult | typeof nothing };
  /** A question across the card's foot. */
  ask?: TemplateResult;
  /** A kind of device, in a list of more than one. */
  kind?: TemplateResult | typeof nothing;
}

/** "iPhone 15", "3 devices" or "Not on a device". */
export function onDevicesWord(owners: readonly string[], devices: readonly LinkDevice[]): string {
  const on = devices.filter((d) => owners.some((o) => sameId(o, d.ownerId)));
  const n = on.length === 0 ? owners.length : on.length;
  return n === 0 ? "Not on a device" : on.length === 1 ? on[0]!.name : `${n} ${n === 1 ? "device" : "devices"}`;
}

/** One small drawing per kind of device among `devices`. */
export function deviceShapes(devices: readonly Pick<LinkDevice, "kind" | "form">[]): TemplateResult[] {
  const kinds = new Map(devices.map((d) => [isPad(d) ? "pad" : d.kind, deviceShape(d.kind, isPad(d))]));
  return [...kinds.values()];
}

export function renderLibraryCard(c: LibraryCardInput): TemplateResult {
  const picking = c.pick !== undefined;
  const on = c.devices.filter((d) => c.owners.some((o) => sameId(o, d.ownerId)));
  const last = c.grid.cols > 1 && c.index % c.grid.cols >= c.grid.cols - (c.grid.width < 200 ? 2 : 1) && c.index % c.grid.cols > 0;
  return html`<div class="ap-card ${c.owners.length === 0 ? "none" : ""} ${picking ? "picking" : ""} ${c.pick?.on === true ? "picked" : ""} ${c.ask === undefined ? "" : "asking"} ${c.devicesOpen || c.moreOpen ? "over" : ""} ${last ? "last" : ""} ${c.index % c.grid.cols === 0 && c.grid.width < 230 ? "first" : ""}"
    role="listitem" data-card=${c.key} title=${c.title} @click=${c.onOpen}>
    <div class="ap-well ${c.grid.well}" style=${`height:${c.grid.height}px`} aria-hidden="true">${c.picture}${c.kind ?? nothing}</div>
    <div class="ap-name-row">${c.pick?.box ?? nothing}
      <button type="button" class="ap-open" title=${c.title} tabindex=${picking ? "-1" : "0"}><b class="ap-name">${c.name}</b><small class="ap-detail">${c.detail}</small></button>
    </div>
    <div class="ap-on-w">
      <button type="button" class="ap-on ${c.devicesOpen ? "open" : ""} ${c.owners.length === 0 ? "none" : ""}" aria-expanded=${c.devicesOpen ? "true" : "false"}
        title=${c.devicesTitle} tabindex=${picking ? "-1" : "0"}
        @click=${(e: Event) => {
          // While picking, the click goes on to the card, which picks it.
          if (picking) return;
          e.stopPropagation();
          c.onDevices();
        }}>${deviceShapes(on)}<span class="ap-on-t">${onDevicesWord(c.owners, c.devices)}</span>${c.note === undefined ? nothing : html`<span class="ap-on-note ${c.note.ok ? "ok" : ""}" title=${c.note.text}>${uiIcon("info")}</span>`}</button>
      ${picking || c.more === undefined ? nothing : html`<span class="ap-menu-w" @click=${(e: Event) => e.stopPropagation()}>
        <button type="button" class="ap-menu ${c.moreOpen ? "on" : ""}" aria-haspopup="menu" aria-expanded=${c.moreOpen ? "true" : "false"} title="More" aria-label=${`More for ${c.name}`}
          @click=${() => c.onMore(!c.moreOpen)}>${uiIcon("more")}</button>
        ${c.moreOpen ? html`<div class="ap-more-pop" role="menu" aria-label=${`More for ${c.name}`}>${c.more.map((item) => html`<button type="button" class="ap-more-row ${item.danger ? "danger" : ""}"
          role="menuitem" title=${item.title ?? nothing} ?disabled=${item.disabled === true}
          @click=${() => { c.onMore(false); item.onPick(); }}>${item.label}</button>`)}</div>` : nothing}
      </span>`}
      ${c.devicesOpen ? html`<div class="ap-pop" @click=${(e: Event) => e.stopPropagation()}>${c.devicesList()}</div>` : nothing}
    </div>
    ${c.ask === undefined ? nothing : html`<div class="ap-ask-w" @click=${(e: Event) => e.stopPropagation()}>${c.ask}</div>`}
  </div>`;
}

/** The pills, switches and New button every list of the Library has. */
export const libraryToolsStyles = css`
  .lt-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-width: 0; }
  /* The switches stay together, and go under the pills together. */
  .lt-right { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px; margin-left: auto; min-width: 0; }
  @media (max-width: 640px) { .lt-right { justify-content: flex-start; margin-left: 0; } }
  .lt-pills { display: flex; flex-wrap: wrap; gap: 4px; min-width: 0; margin-left: -4px; }
  .lt-pill {
    display: inline-flex; align-items: center; gap: 8px; height: 34px; padding: 0 13px; box-sizing: border-box; border: 0; border-radius: 17px;
    background: none; color: var(--wa-muted); font: inherit; font-size: 14px; white-space: nowrap; cursor: pointer;
  }
  .lt-pill:hover { background: var(--wa-hover); color: var(--wa-ink); }
  .lt-pill.on { background: var(--wa-ink); color: var(--wa-bg); font-weight: 560; }
  .lt-pill:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .lt-pill small { font-size: 12.5px; font-weight: 400; opacity: .75; font-variant-numeric: tabular-nums; }
  .lt-pill svg { display: block; flex: none; width: auto; height: 17px; }
  .lt-pill svg.ui-icon { width: 13px; height: 13px; opacity: .8; }
  .lt-new {
    display: inline-flex; align-items: center; gap: 7px; flex: none; height: 38px; padding: 0 18px 0 14px; box-sizing: border-box; border: 0; border-radius: 19px;
    background: var(--wa-primary-bg); color: var(--wa-primary-ink); font: inherit; font-size: 14px; font-weight: 600; white-space: nowrap; cursor: pointer;
  }
  .lt-new:hover:not(:disabled), .lt-new.on { background: color-mix(in srgb, var(--wa-primary-bg) 88%, var(--wa-ink)); }
  .lt-new:focus-visible { outline: 2px solid var(--stack-mint, var(--wa-accent)); outline-offset: 2px; }
  .lt-new:disabled { opacity: .45; cursor: default; }
  .lt-new svg { display: block; width: 16px; height: 16px; }
  /* A run of cards of one kind under its name. */
  .lt-group { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
  .lt-group-h { display: flex; align-items: baseline; gap: 8px; margin: 0; font-size: 16px; font-weight: 600; color: var(--wa-ink); }
  .lt-group-h small { font-size: 13px; font-weight: 400; color: var(--wa-muted); font-variant-numeric: tabular-nums; }
  .lt-group-h em { margin-left: 6px; font-size: 13px; font-weight: 400; font-style: normal; color: var(--wa-faint); }
`;

export const libraryCardStyles = css`
  .ap-grid { display: grid; gap: 30px 24px; align-items: start; justify-content: start; }
  .ap-card { position: relative; z-index: 1; min-width: 0; cursor: pointer; }
  .ap-card.over { z-index: 6; }
  .ap-well {
    position: relative; display: grid; place-items: start center; overflow: hidden; border-radius: 16px; background: #0e0f11;
    box-shadow: 0 0 0 1px var(--wa-line); transition: transform .18s cubic-bezier(.2, .8, .3, 1), box-shadow .18s;
  }
  .ap-well > * { pointer-events: none; }
  .ap-well.watch { padding-top: 14px; box-sizing: border-box; border-radius: 28px; background: #000; }
  .ap-well.watch.mid { place-items: center; padding: 0; }
  @media (hover: hover) { .ap-card:hover .ap-well { transform: translateY(-4px); box-shadow: 0 0 0 2px var(--wa-line-strong), var(--wa-shadow-lift); } }
  .ap-card:has(.ap-open:focus-visible) .ap-well { box-shadow: 0 0 0 3px var(--stack-mint, var(--wa-accent)); }
  @media (prefers-reduced-motion: reduce) { .ap-well { transition: none; } .ap-card:hover .ap-well { transform: none; } }
  .ap-card.picked .ap-well { box-shadow: 0 0 0 3px var(--wa-ink); }
  .ap-card.picking { user-select: none; }
  .ap-name-row { display: flex; align-items: center; gap: 8px; min-width: 0; padding: 10px 2px 0; }
  .ap-open { display: flex; align-items: baseline; gap: 8px; flex: 1; min-width: 0; padding: 0; border: 0; outline: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }
  .ap-name { flex: 1; min-width: 0; font-size: 14px; font-weight: 540; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ap-detail { flex: none; font-size: 12.5px; color: var(--wa-muted); white-space: nowrap; }
  .ap-on-w { position: relative; display: flex; align-items: center; gap: 4px; min-width: 0; min-height: 28px; }
  .ap-on {
    display: inline-flex; align-items: center; gap: 6px; flex: 0 1 auto; min-width: 0; height: 26px; margin-left: -5px; padding: 0 7px; border: 0; border-radius: 7px;
    background: none; color: var(--wa-muted); font: inherit; font-size: 13px; cursor: pointer;
  }
  .ap-on:hover, .ap-on.open { background: var(--wa-hover); color: var(--wa-ink); }
  .ap-on.none { color: var(--wa-amber); }
  .ap-on:focus-visible, .ap-menu:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .ap-on .hb-shape { display: block; flex: none; width: auto; height: 14px; }
  .ap-on-t { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ap-on-note { display: inline-flex; color: var(--wa-need); } .ap-on-note.ok { color: var(--wa-muted); } .ap-on-note svg { width: 13px; height: 13px; }
  .ap-menu-w { position: relative; flex: none; margin-left: auto; }
  .ap-menu { display: grid; place-items: center; width: 28px; height: 26px; padding: 0; border: 0; border-radius: 7px; background: none; color: var(--wa-muted); cursor: pointer; }
  .ap-menu:hover, .ap-menu.on { background: var(--wa-hover); color: var(--wa-ink); }
  .ap-menu svg { width: 16px; height: 16px; }
  @media (hover: hover) { .ap-card:not(:hover, :focus-within, .over) .ap-menu { opacity: 0; } }
  .ap-pop { position: absolute; z-index: 8; left: -8px; top: calc(100% + 4px); width: max-content; max-width: min(320px, calc(100vw - 32px)); cursor: default; }
  .ap-card.last .ap-pop { left: auto; right: -8px; }
  .ap-ask-w { padding: 6px 2px 0; cursor: default; }
  .ap-more-w { position: relative; flex: none; }
  .ap-more-btn { display: grid; place-items: center; width: 36px; height: 36px; padding: 0; border: 0; border-radius: 10px; background: none; color: var(--wa-muted); cursor: pointer; }
  .ap-more-btn:hover, .ap-more-btn.on { background: var(--wa-hover); color: var(--wa-ink); }
  .ap-more-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .ap-more-btn svg { width: 17px; height: 17px; }
  .ap-more-pop {
    position: absolute; z-index: 20; right: 0; top: calc(100% + 6px); box-sizing: border-box; min-width: 224px; padding: 6px; border-radius: 12px;
    background: var(--wa-card); color: var(--wa-ink); box-shadow: 0 0 0 1px var(--wa-line-strong), var(--wa-shadow-pop); cursor: default;
  }
  .ap-card.first .ap-more-pop { right: auto; left: 0; }
  .ap-more-row {
    display: flex; align-items: center; gap: 10px; width: 100%; min-height: 38px; padding: 6px 12px; box-sizing: border-box; border: 0; border-radius: 8px;
    background: none; color: inherit; font: inherit; font-size: 14px; text-align: left; white-space: nowrap; cursor: pointer;
  }
  .ap-more-row:hover:not(:disabled), .ap-more-row:focus-visible { outline: none; background: color-mix(in srgb, var(--wa-ink) 8%, transparent); }
  .ap-more-row:disabled { opacity: .45; cursor: default; }
  .ap-more-row.danger { color: light-dark(#c4392c, #f0766a); }
  .ap-more-mark { display: inline-grid; place-items: center; flex: none; width: 18px; color: var(--wa-muted); }
  .ap-more-mark svg { display: block; width: auto; height: 18px; } .ap-more-mark svg.ui-icon { width: 15px; height: 15px; }
  .ap-more-row[aria-checked="true"] .ap-more-mark { color: var(--stack-mint, var(--wa-accent)); }
  @media (max-width: 640px) { .ap-grid { gap: 20px 14px; } }
`;
