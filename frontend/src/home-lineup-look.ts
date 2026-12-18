// Home's lineup for one device (plan: app repo
// docs/panel_one_board_plan_2026-10.md, step 6): what is on it, in its
// order, a group per kind. Each line opens its thing in its tab's one
// editor (Edit); each group has one "Open in Pages" (and the like), which
// opens that tab's board focused on the device, and an empty group one
// button that does the same. Home itself ticks and switches nothing, so each
// change has one place.
//
// The groups are drawn by two hosts: the pages, status pages and menus by
// `wa-home-lineup` (its own chunk, since it reads the library), the
// complications and the device's own screens by the panel. Both draw them
// through `renderLineupGroup` and wear `homeLineupStyles`, so they read as
// one list.

import { css, html, nothing, type TemplateResult } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { type UiIconName, uiIcon } from "./ui-icons.js";

/** One thing on the device. */
export interface LineupLine {
  key: string;
  name: string;
  /** The line under the name ("11 tiles", "Rectangular"). */
  detail?: string;
  picture?: TemplateResult;
  /** The picture is white words or a pale control drawn for a black face
   * (an Inline complication, a control): it stands on a black pill. */
  ink?: true;
  /** Hidden on this device (Hide here): drawn faded, with a tag. */
  hidden?: boolean;
  /** A small tag after the name ("Not shared"). */
  tag?: string;
  /** The line's button: "Edit", or "Open" for a device's own screen. */
  action?: { label: string; title: string; onClick: () => void; href?: string };
  /** Drag to order: a grip that always shows, and the drop's look. */
  drag?: LineupDrag;
  /** Take it off this device: a small button shown on hover or focus. */
  remove?: { title: string; busy?: boolean; onClick: () => void };
}

/** A line's drag. While it is dragged, the lines are drawn in the order it
 * would land in, so the ones it passes move aside; its own slot is drawn
 * empty (`dragging`). */
export interface LineupDrag {
  on: boolean;
  dragging: boolean;
  onStart: (e: DragEvent) => void;
  onOver: (e: DragEvent) => void;
  onDrop: (e: DragEvent) => void;
  onEnd: () => void;
  /** Alt+Left/Up and Alt+Right/Down move it a step. */
  onKey: (e: KeyboardEvent) => void;
}

export interface LineupGroup {
  key: string;
  title: string;
  icon: UiIconName;
  /** The section hue its chip is outlined in. */
  hue: string;
  /** Words after the count ("in swipe order"). */
  sub?: string;
  /** Leave out the count (a device's own screens count nothing). */
  noCount?: boolean;
  lines: readonly LineupLine[];
  /** What it says with no lines. */
  empty: string;
  /** "Open in Pages": that tab's board, focused on the device. */
  change?: { label: string; title: string; onClick: () => void };
  /** The one button in an empty box ("Add pages", "Pick a menu"): the same
   * board. Left out, the box only says why it is empty. */
  add?: { label: string; title: string; onClick: () => void };
  /** Drawn as a strip of small cards rather than a list (pages). */
  strip?: boolean;
  /** A strip's cards wear their place in it; false for one whose order
   * means nothing on the device. */
  numbered?: boolean;
  /** A strip's narrowest card, in px, when its pictures are wider than a
   * page's (complications). */
  cell?: number;
  /** The height of the box each picture in a strip stands in, in px. */
  pictureBox?: number;
  /** Drawn under the head: a question before a remove, or what one did. */
  under?: TemplateResult;
  /** The list's own drop target, so a line let go between two lines lands. */
  zone?: { onOver: (e: DragEvent) => void; onDrop: (e: DragEvent) => void };
}

/** The words of a hidden line's tag. */
export const LINEUP_HIDDEN_TAG = "Hidden here";

/** "Not shared": a device's own screen, kept by that device alone. */
export const LINEUP_OWN_TAG = "Not shared";

/**
 * One group as a shelf (Jesse, 2026-12-18, mock A1): its name large, its
 * count, one small button that adds to it (its board, focused on the
 * device), and a line under the name. A strip shows two rows of cards; See
 * all shows the rest (`clipLineupRows`). A card opens on a click anywhere
 * on it, with a pencil on hover, rather than an Edit button under each.
 */
export function renderLineupGroup(g: LineupGroup): TemplateResult {
  // The head's one button: Add pages and the like, or Open in when the
  // group has nothing to add now (an iPhone's move still to come). With no
  // lines the empty box carries it instead.
  const head = g.lines.length === 0 ? undefined : g.add ?? g.change;
  return html`<section class="hl-group" data-group=${g.key} aria-label=${g.title} style=${`--h:${g.hue}`}>
    <div class="hl-head">
      <h3 class="hl-title">${g.title}</h3>
      ${g.noCount === true ? nothing : html`<span class="hl-n">${g.lines.length}</span>`}
      ${head === undefined ? nothing : html`<button type="button" class="hl-change" title=${head.title} @click=${head.onClick}>${head === g.add ? uiIcon("plus") : nothing}${head.label}${head === g.add ? nothing : uiIcon("right")}</button>`}
      ${g.strip === true && g.lines.length > 0 ? html`<button type="button" class="hl-all" hidden @click=${seeAll}>
          <span class="more">See all ${g.lines.length}</span><span class="less">Show less</span>${uiIcon("right")}</button>` : nothing}
    </div>
    ${g.sub === undefined ? nothing : html`<p class="hl-sub">${g.sub}</p>`}
    ${g.under ?? nothing}
    ${g.lines.length === 0
      ? html`<div class="hl-empty hl-box"><p>${g.empty}</p>${g.add === undefined ? nothing
          : html`<button type="button" class="hl-add" title=${g.add.title} @click=${g.add.onClick}>${uiIcon("plus")}${g.add.label}</button>`}</div>`
      : html`<ol class="hl-lines ${g.strip === true ? "strip" : ""}" style=${`${g.cell === undefined ? "" : `--hl-cell:${g.cell}px;`}${g.pictureBox === undefined ? "" : `--hl-pic-h:${g.pictureBox}px;`}`}
          @dragover=${(e: DragEvent) => g.zone?.onOver(e)} @drop=${(e: DragEvent) => g.zone?.onDrop(e)}
          >${repeat(g.lines, (line) => line.key, (line, i) => renderLine(line, i, g.strip === true && g.numbered !== false))}</ol>`}
  </section>`;
}

/** See all on a shelf: the whole strip, or its two rows again. The shelf
 * keeps it on itself (`data-all`), so a draw of its host leaves it. */
function seeAll(e: Event): void {
  const group = (e.currentTarget as HTMLElement).closest<HTMLElement>(".hl-group");
  if (group === null) return;
  group.toggleAttribute("data-all");
  clipGroup(group);
}

/** The rows a shelf shows before See all. */
export const LINEUP_SHELF_ROWS = 2;

/** How many cards a strip of `columns` shows folded, and whether See all
 * has more to show. */
export function shelfCap(columns: number, lines: number, all: boolean): { shown: number; more: boolean } {
  const cap = Math.max(1, columns) * LINEUP_SHELF_ROWS;
  return { shown: all ? lines : Math.min(lines, cap), more: lines > cap };
}

const watched = new WeakSet<Element>();
const resize = typeof ResizeObserver === "function"
  ? new ResizeObserver((entries) => {
    for (const entry of entries) {
      const group = entry.target.closest<HTMLElement>(".hl-group");
      if (group !== null) clipGroup(group);
    }
  })
  : undefined;

function clipGroup(group: HTMLElement): void {
  const list = group.querySelector<HTMLElement>(":scope > .hl-lines.strip");
  const button = group.querySelector<HTMLElement>(":scope > .hl-head > .hl-all");
  if (list === null) return;
  const tracks = getComputedStyle(list).gridTemplateColumns.split(" ").filter((t) => t !== "" && t !== "none").length;
  const lines = [...list.children].filter((c) => c.classList.contains("hl-line"));
  const { shown, more } = shelfCap(tracks, lines.length, group.hasAttribute("data-all"));
  lines.forEach((line, i) => line.toggleAttribute("data-over", i >= shown));
  if (button !== null) button.hidden = !more;
}

/** Fold every strip under `root` to two rows, and keep it so as its width
 * changes. Hosts call it after each draw, since a draw resets nothing the
 * fold sets but may add cards. */
export function clipLineupRows(root: ParentNode): void {
  for (const group of root.querySelectorAll<HTMLElement>(".hl-group")) {
    clipGroup(group);
    const list = group.querySelector(":scope > .hl-lines.strip");
    if (list !== null && resize !== undefined && !watched.has(list)) {
      watched.add(list);
      resize.observe(list);
    }
  }
}

function renderLine(line: LineupLine, index: number, numbered: boolean): TemplateResult {
  const a = line.action;
  const d = line.drag;
  const r = line.remove;
  const cls = [
    "hl-line", line.hidden === true ? "hid" : "", d?.on === true ? "drags" : "", d?.dragging === true ? "dragging" : "",
  ].filter((c) => c !== "").join(" ");
  return html`<li class=${cls} data-line=${line.key} draggable=${d?.on === true ? "true" : "false"}
    @dragstart=${(e: DragEvent) => d?.onStart(e)} @dragover=${(e: DragEvent) => d?.onOver(e)}
    @drop=${(e: DragEvent) => d?.onDrop(e)} @dragend=${() => d?.onEnd()}>
    ${numbered ? html`<span class="hl-i" aria-hidden="true">${index + 1}</span>` : nothing}
    ${d === undefined ? nothing : html`<span class="hl-grip" tabindex=${d.on ? "0" : "-1"} role="button"
      aria-label=${`Move ${line.name}. Alt and the arrow keys move it.`} title=${d.on ? "Drag to change the order" : ""}
      @keydown=${(e: KeyboardEvent) => d.onKey(e)}>${uiIcon("grip")}</span>`}
    ${r === undefined ? nothing : html`<button type="button" class="hl-rm" title=${r.title} aria-label=${r.title} ?disabled=${r.busy === true}
      @click=${(e: Event) => { e.stopPropagation(); r.onClick(); }}>${uiIcon("close")}</button>`}
    ${line.picture === undefined ? nothing : html`<span class="hl-pic">${line.ink === true ? html`<span class="hl-ink">${line.picture}</span>` : line.picture}</span>`}
    <span class="hl-t">
      <b class="hl-name">${line.name}</b>
      ${line.detail === undefined && line.hidden !== true && line.tag === undefined ? nothing : html`<small class="hl-detail">
        ${line.hidden === true ? html`<em class="hl-tag">${LINEUP_HIDDEN_TAG}</em>` : nothing}
        ${line.tag === undefined ? nothing : html`<em class="hl-tag own">${line.tag}</em>`}
        ${line.detail ?? nothing}</small>`}
    </span>
    ${a === undefined ? nothing : a.href !== undefined
      ? html`<a class="hl-edit" href=${a.href} title=${a.title} aria-label=${a.title} draggable="false"
          @click=${(e: MouseEvent) => {
            if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            a.onClick();
          }}><span class="hl-pen" aria-hidden="true">${uiIcon(a.label === "Edit" ? "pencil" : "right")}</span></a>`
      : html`<button type="button" class="hl-edit" title=${a.title} aria-label=${a.title} draggable="false" @click=${a.onClick}><span class="hl-pen" aria-hidden="true">${uiIcon(a.label === "Edit" ? "pencil" : "right")}</span></button>`}
  </li>`;
}

/** The lineup's look, in the panel's tokens: shelves with a large name and
 * no hue, so the pictures carry the colour. */
export const homeLineupStyles = css`
  .hl-groups { display: flex; flex-direction: column; gap: 34px; }
  .hl-group { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
  .hl-head { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .hl-title { margin: 0; font-size: 19px; font-weight: 600; letter-spacing: -.01em; color: var(--wa-ink); }
  .hl-n { font-size: 14px; font-weight: 500; color: var(--wa-muted); font-variant-numeric: tabular-nums; }
  .hl-sub { margin: -6px 0 2px; font-size: 13.5px; line-height: 1.4; color: var(--wa-muted); }
  .hl-change {
    display: inline-flex; align-items: center; gap: 5px; margin-left: 4px; flex: none; height: 30px; padding: 0 12px 0 10px;
    border-radius: 999px; border: 1px solid var(--wa-line-strong); background: none; color: var(--wa-ink); font: inherit; font-size: 13px; font-weight: 500; cursor: pointer;
  }
  /* See all: at the head's far end, in the main colour's ink. */
  .hl-all {
    display: inline-flex; align-items: center; gap: 3px; margin-left: auto; flex: none; height: 30px; padding: 0 6px 0 10px;
    border: 0; border-radius: 999px; background: none; font: inherit; font-size: 13.5px; font-weight: 600; cursor: pointer;
    color: var(--wa-primary-text, var(--wa-green));
  }
  .hl-all[hidden] { display: none; }
  .hl-all svg { width: 14px; height: 14px; transition: transform .15s ease; }
  .hl-all:hover { background: var(--wa-hover); }
  .hl-all:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .hl-group:not([data-all]) .hl-all .less, .hl-group[data-all] .hl-all .more { display: none; }
  .hl-group[data-all] .hl-all svg { transform: rotate(-90deg); }
  .hl-line[data-over] { display: none; }
  .hl-change svg { width: 13px; height: 13px; }
  .hl-change:hover { background: var(--wa-hover); }
  .hl-change:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .hl-empty { margin: 0; padding: 10px 12px; border-radius: 14px; border: 1px dashed var(--wa-line-strong); font-size: 12.5px; color: var(--wa-muted); }
  /* The line over the groups, as far from them as they are from each other. */
  .hl-seed-wait { margin-bottom: 18px; }
  /* An empty box: what is missing and, centered under it, the one button that
     goes to set it up. */
  .hl-box { display: flex; flex-direction: column; align-items: center; gap: 9px; padding: 14px; text-align: center; }
  .hl-box p { margin: 0; }
  .hl-add {
    display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 28px; padding: 0 13px; border-radius: 999px;
    border: 1px solid var(--wa-line-strong); background: var(--wa-card); color: var(--wa-ink); font: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer;
  }
  .hl-add svg { width: 13px; height: 13px; }
  .hl-add:hover { background: var(--wa-hover); }
  .hl-add:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .hl-lines { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 6px; }
  .hl-lines.strip { grid-template-columns: repeat(auto-fill, minmax(var(--hl-cell, 150px), 1fr)); gap: 14px; }
  .hl-line {
    display: flex; align-items: center; gap: 10px; min-width: 0; padding: 7px 8px 7px 10px; border-radius: 16px;
    border: 1px solid var(--wa-line); background: var(--wa-card); box-shadow: var(--wa-shadow-card, none);
  }
  .hl-lines.strip .hl-line { flex-direction: column; align-items: stretch; gap: 8px; padding: 10px; position: relative; }
  /* --hl-pic-h: every picture in the strip stands in a box this tall, so the
     names under them line up whatever each shape's proportions. */
  .hl-lines.strip .hl-pic { align-self: center; min-height: var(--hl-pic-h, 0); }
  /* A complication's picture stands in a paper well the card's width, so
     the cards line up whatever each shape's size, and a shape with a small
     or empty picture still has a place. */
  .hl-group[data-group="complications"] .hl-lines.strip .hl-pic {
    align-self: stretch; box-sizing: content-box; padding: 8px 6px; border-radius: 10px; background: var(--wa-well);
  }
  .hl-ink { display: inline-flex; align-items: center; justify-content: center; max-width: 100%; box-sizing: border-box; padding: 7px 14px; border-radius: 999px; background: #0c0d0f; overflow: hidden; }
  .hl-line.hid .hl-pic, .hl-line.hid .hl-name { opacity: 0.5; }
  .hl-i { position: absolute; top: 6px; left: 8px; font-size: 11px; font-weight: 600; color: var(--wa-muted); }
  .hl-pic { display: inline-flex; flex: none; align-items: center; justify-content: center; }
  .hl-t { display: flex; flex-direction: column; gap: 1px; flex: 1 1 auto; min-width: 0; }
  .hl-name { font-size: 14px; font-weight: 600; color: var(--wa-ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .hl-detail { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; font-size: 13px; color: var(--wa-muted); }
  .hl-tag { font-style: normal; font-size: 10.5px; font-weight: 600; padding: 0 5px; border-radius: 7px; border: 1px solid var(--wa-line); color: var(--wa-muted); }
  /* The whole card opens it: the button lies over the card, under the grip
     and the remove button, and shows a pencil while the pointer is on it. */
  .hl-edit {
    position: absolute; inset: 0; z-index: 0; display: block; padding: 0; margin: 0; border: 0; border-radius: inherit;
    background: none; font: inherit; cursor: pointer; text-decoration: none; color: var(--wa-ink);
  }
  .hl-pen {
    position: absolute; right: 8px; bottom: 8px; width: 26px; height: 26px; border-radius: 8px; display: grid; place-items: center;
    background: var(--wa-card); border: 1px solid var(--wa-line-strong); opacity: 0; transition: opacity .12s ease;
  }
  .hl-pen svg { width: 14px; height: 14px; }
  .hl-lines:not(.strip) .hl-pen { top: 50%; bottom: auto; transform: translateY(-50%); }
  .hl-line:hover .hl-pen, .hl-edit:focus-visible .hl-pen { opacity: 1; }
  .hl-line:has(.hl-edit):hover { border-color: var(--wa-line-strong); background: var(--wa-hover); }
  .hl-edit:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .hl-grip, .hl-rm { z-index: 1; }
  .hl-lines:not(.strip) .hl-grip { position: relative; }
  /* Order and take off. The grip always shows; the remove button shows
     while the pointer or the focus is on the line, and always on a screen
     with no hover. The drop lands on the side the line is drawn on. */
  .hl-line { position: relative; }
  .hl-line.drags { cursor: grab; }
  /* The dragged line's slot, where it would land: an empty dashed place in
     the accent, the card itself faint inside it. */
  .hl-line.dragging {
    border-style: dashed; border-color: var(--wa-accent);
    background: color-mix(in srgb, var(--wa-accent) 7%, var(--wa-card));
  }
  .hl-line.dragging > * { opacity: .25; }
  .hl-lines:has(.hl-line.dragging) .hl-rm { opacity: 0; }
  .hl-grip {
    display: inline-flex; align-items: center; justify-content: center; flex: none; width: 18px; height: 22px; border-radius: 5px;
    color: var(--wa-muted); cursor: grab;
  }
  .hl-grip svg { width: 14px; height: 14px; }
  .hl-grip:hover { color: var(--wa-ink); background: var(--wa-hover); }
  .hl-grip:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  /* Under the number, in the card's left margin, clear of the picture. */
  .hl-lines.strip .hl-grip { position: absolute; top: 24px; left: 3px; z-index: 1; }
  .hl-rm {
    display: inline-flex; align-items: center; justify-content: center; flex: none; width: 24px; height: 24px; padding: 0;
    border-radius: 8px; border: 1px solid var(--wa-line); background: var(--wa-card); color: var(--wa-muted); cursor: pointer;
    opacity: 0; transition: opacity .12s ease;
  }
  .hl-rm svg { width: 13px; height: 13px; }
  .hl-line:hover .hl-rm, .hl-line:focus-within .hl-rm { opacity: 1; }
  .hl-rm:hover:not(:disabled) { color: var(--wa-need); border-color: color-mix(in srgb, var(--wa-need) 50%, var(--wa-line)); }
  .hl-rm:focus-visible { outline: none; box-shadow: var(--wa-ring); opacity: 1; }
  .hl-rm:disabled { cursor: progress; opacity: .5; }
  @media (hover: none) { .hl-rm { opacity: 1; } }
  .hl-lines.strip .hl-rm { position: absolute; top: 4px; right: 4px; z-index: 1; }
  .hl-lines:not(.strip) .hl-rm { order: 9; }
  .hl-note { margin: 0; padding: 6px 10px; border-radius: 10px; border: 1px solid var(--wa-line); font-size: 12.5px; color: var(--wa-muted);
    display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; }
  .hl-note.warn { color: var(--wa-amber); border-color: var(--wa-amber-line, var(--wa-line)); }
  .hl-note.err { color: var(--wa-need); border-color: color-mix(in srgb, var(--wa-need) 40%, var(--wa-line)); }
  .hl-note button { padding: 0; border: 0; background: none; font: inherit; font-weight: 600; color: var(--wa-ink); cursor: pointer;
    text-decoration: underline; text-underline-offset: 2px; }
  @media (prefers-reduced-motion: reduce) { .hl-rm { transition: none; } }
  @media (hover: none) { .hl-pen { opacity: 1; } }
  @media (prefers-reduced-motion: reduce) { .hl-pen, .hl-all svg { transition: none; } }
`;

/** The Devices tab's Overview (plan step 6): its head and search, then a part per
 * kind, each a board; the parts' tables share one device column width, so
 * their device columns line up (`boardStackStyles`). */
export const homeAllStyles = css`
  .ha { display: flex; flex-direction: column; gap: 22px; min-width: 0; }
  .ha-head { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 12px; }
  .ha-head-t { flex: 1 1 320px; min-width: 0; }
  .ha-head-t h2 { margin: 0; font-family: var(--wa-head-font, inherit); font-size: 24px; font-weight: var(--wa-head-weight, 500); letter-spacing: -.012em; color: var(--wa-ink); }
  .ha-head-t p { margin: 4px 0 0; font-size: 13px; color: var(--wa-muted); }
  .ha-search { flex: 0 1 320px; }
  .ha-part { display: flex; flex-direction: column; gap: 8px; min-width: 0; position: relative; }
  .ha-part-head { display: flex; align-items: center; gap: 8px; }
  .ha-part-head h3 { margin: 0; font-size: 14px; font-weight: 600; color: var(--wa-ink); }
  .ha-ic {
    display: inline-flex; align-items: center; justify-content: center; flex: none; width: 28px; height: 28px; border-radius: 10px;
    border: 1px solid var(--h, var(--wa-line)); color: var(--wa-ink);
  }
  .ha-ic svg { width: 15px; height: 15px; }
  .ha-still { cursor: default; }
  .ha-lock { display: inline-flex; color: var(--wa-muted); }
  .ha-lock svg { width: 14px; height: 14px; }
  .hb-lineup { margin-top: 4px; }
`;
