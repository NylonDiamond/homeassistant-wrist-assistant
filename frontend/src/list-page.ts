// The Complications tab's list page: the Browse dialog's surface drawn in the
// page itself, while no design is open. The drawing is `renderPickerSurface`
// in panel.ts, which owns the state it reads; what can be worked out without
// the panel lives here, where a test can reach it.
//
// One surface, two forms. Over an open design it is the modal dialog it always
// was; with nothing open it is the page. The two are never on screen together:
// the dialog belongs to the editor's top bar, which is only drawn while a
// design is open, and the page only while none is.

import { css } from "lit";
import { ALL_DEVICES } from "./pickerRows.js";
import { COMPLICATIONS_PATH, designPath, designRouteOf, tabOfRoute } from "./shell.js";
import type { PanelRoute } from "./watch-pages/hook.js";

/** Where the surface is drawn: the modal dialog over the editor, or the page. */
export type PickerForm = "dialog" | "page";

/**
 * The class list of the surface's root. Both forms carry `pk-surface`, which
 * is what every rule shared by the two is keyed on (the Shape view's tighter
 * grid among them); `pk-dialog` and `pk-page` hold only what differs. The
 * dialog keeps its old class, which `showModal` and `close` find it by.
 */
export function pickerSurfaceClass(form: PickerForm, bare: boolean): string {
  return [form === "dialog" ? "pk-dialog" : "pk-page", "pk-surface", ...(bare ? ["bare"] : [])].join(" ");
}

/** Whether the list page is what the panel shows: the Complications tab, with
 * no design open. A design open on any device, even one that could not be
 * read, is the editor's. */
export function listPageShown(route: PanelRoute | undefined, designOpen: boolean): boolean {
  return !designOpen && tabOfRoute(route) === "complications";
}

/** What the list page draws: the list, the old start page as its empty state,
 * or a loading line while it is not known yet which of the two is true. */
export type ListPageState = "loading" | "empty" | "list";

/**
 * Which of the three the page is. Anything to show is the list, at once, even
 * while other devices are still being read. Nothing to show is only the
 * empty state once every list has answered: a home whose complications are
 * all on the second watch would otherwise be told it has none while that
 * watch's reply was on the way. A design being made and not saved yet is
 * something to show.
 */
export function listPageState(input: { rows: number; unsaved: boolean; ready: boolean }): ListPageState {
  if (input.rows > 0 || input.unsaved) return "list";
  return input.ready ? "empty" : "loading";
}

/**
 * Whether every list the page counts has answered: the device list, the
 * edited device's own list (no switch is underway), and the other devices'
 * lists, read for this same edited device. A home with no device at all has
 * nothing more to wait for once the device list is in.
 */
export function listsReady(input: {
  devicesLoaded: boolean;
  ownerBusy: boolean;
  ownerId: string | undefined;
  otherListsOwner: string | undefined;
  otherListsRead: boolean;
}): boolean {
  if (!input.devicesLoaded || input.ownerBusy) return false;
  if (input.ownerId === undefined) return true;
  return input.otherListsRead && input.otherListsOwner === input.ownerId;
}

/**
 * The device tab the surface is on, and the one the page comes back to.
 *
 * The two are apart for one reason: Browse all, over the editor, opens the
 * dialog on All, as its name promises, and that must not cost the page the
 * tab it was left on. A tab picked by hand, in either form, is remembered.
 */
export interface TabMemory {
  shown: string;
  remembered: string;
}

/** A tab picked by hand: shown, and remembered for the page. */
export function pickTab(_memory: TabMemory, key: string): TabMemory {
  return { shown: key, remembered: key };
}

/** Browse all: the dialog shows All, and the page's tab is left as it was. */
export function browseAllTab(memory: TabMemory): TabMemory {
  return { shown: ALL_DEVICES, remembered: memory.remembered };
}

/** The dialog shut, or the page entered: back to the remembered tab. */
export function restoreTab(memory: TabMemory): TabMemory {
  return { shown: memory.remembered, remembered: memory.remembered };
}

/**
 * What Escape closes on the page, most recent first: the Devices menu on a
 * card, then picking several. The dialog's own order is the same menu first,
 * then the dialog, which ends picking with it; the page has no dialog to
 * close, so picking is the next thing out. Undefined when there is nothing
 * open, and the key is left alone.
 */
export function listPageEscape(state: { dupOpen: boolean; selecting: boolean }): "dup" | "select" | undefined {
  if (state.dupOpen) return "dup";
  if (state.selecting) return "select";
  return undefined;
}

/** A saved design, by the two ids its address names. */
export interface DesignAt {
  owner: string;
  id: string;
}

/** What keeping the address and the open design in step asks for. */
export type DesignAddressStep =
  | { kind: "stay" }
  /** The design changed: the address follows it. */
  | { kind: "write"; path: string; replace: boolean }
  /** The address changed (Back, a link): open the design it names. */
  | { kind: "open"; owner: string; id: string }
  /** Back from a design to its list: close the design. */
  | { kind: "close" };

function sameDesign(a: DesignAt | undefined, b: DesignAt | undefined): boolean {
  return a !== undefined && b !== undefined && a.owner === b.owner && a.id === b.id;
}

/**
 * One open design has one address, `/complications/design/<owner>/<id>`, and
 * either can move first.
 *
 * Opening one writes the address: a new step for Back from the list, or the
 * same step when the editor moved from one design to another copy of it. A
 * design with no record yet has no address, so the list's address stands for
 * it until its first Save. Pressing Back moves the address first: a design's
 * address opens that design, and the list's closes the one Back came from.
 * Arriving at the list's address from another tab with a design still open
 * (it kept unsaved work) is that design's own address written over it.
 *
 * Closing a design is not here: whoever closes it knows whether the address
 * should move (`leaveDesignAddress` in the panel), and a device switch empties
 * the editor for a moment on its way to the next design.
 */
export function designAddressStep(input: {
  route: PanelRoute | undefined;
  /** The address before this draw, only when this draw moved it. */
  previous: PanelRoute | undefined;
  open: DesignAt | undefined;
  /** A design nobody has saved yet is open. */
  unsaved: boolean;
  /** A design opened, or got its first record, since the last draw. */
  opened: boolean;
}): DesignAddressStep {
  if (tabOfRoute(input.route) !== "complications") return { kind: "stay" };
  const named = designRouteOf(input.route);
  if (input.opened) {
    if (input.unsaved) return named === undefined ? { kind: "stay" } : { kind: "write", path: COMPLICATIONS_PATH, replace: false };
    if (input.open === undefined || sameDesign(named, input.open)) return { kind: "stay" };
    return { kind: "write", path: designPath(input.open.owner, input.open.id), replace: named !== undefined };
  }
  if (input.previous === undefined) return { kind: "stay" };
  if (named !== undefined) return sameDesign(named, input.open) ? { kind: "stay" } : { kind: "open", ...named };
  if (input.open === undefined) return { kind: "stay" };
  if (designRouteOf(input.previous) !== undefined) return { kind: "close" };
  return { kind: "write", path: designPath(input.open.owner, input.open.id), replace: true };
}

/** The line under the page's title: how many there are, and the one fact
 * about them a newcomer gets wrong. The title says Complications, as the tab
 * does, so this line is where an iPhone's widgets are counted in. */
export function listPageLead(total: number): string {
  const count = `${total} ${total === 1 ? "complication or widget" : "complications and widgets"}.`;
  return `${count} One design can be on more than one device.`;
}

/**
 * The page's look, added to the panel's sheet (mock "Complications tab",
 * after the Menus tab's): the head with the search, Gallery and import and
 * New complication; one tool row; each shape under a colored head; and
 * small cards with the picture, the name, then the devices as dots. The
 * surface's own rules (cards, Devices menu, foot) are the dialog's and stay
 * in panel.ts, keyed on `pk-surface`; these are only what the page form
 * changes: no box round the list, no fixed height and no scroll of its own,
 * since the page scrolls. Every color is a panel token, so the light skin
 * reads as well as the dark one.
 */
export const listPageStyles = css`
  .cl-page {
    --cl-top: clamp(20px, 4vh, 40px);
    /* The picked chip and segment: the Menus tab's mint, from the panel's
       own primary, so both skins have it. */
    --cl-mint-bg: color-mix(in srgb, var(--wa-primary-bg) 26%, var(--wa-card));
    --cl-mint-ink: color-mix(in srgb, var(--wa-primary-bg) 45%, var(--wa-ink));
    flex: 1 1 auto; min-height: 0; overflow: auto; box-sizing: border-box;
    padding: var(--cl-top) clamp(16px, 4vw, 40px) 48px;
    background: var(--wa-bg); color: var(--wa-ink);
  }
  .cl-wrap { width: min(2200px, 100%); margin: 0 auto; display: flex; flex-direction: column; gap: 18px; }
  .cl-head { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 12px 16px; padding: 0 2px; }
  .cl-head-text { flex: 1 1 320px; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
  .cl-head h1 { margin: 0; font-family: var(--wa-head-font, inherit); font-size: 30px; font-weight: var(--wa-head-weight, 500); letter-spacing: -.012em; }
  .cl-lead { margin: 0; font-size: 14px; color: var(--wa-muted); }
  /* Search, Gallery and import, and New on one row beside the title, as the
     Pages tab has them; they wrap only on a phone. */
  .cl-acts { display: flex; flex-wrap: nowrap; align-items: center; gap: 8px; min-width: 0; flex: 0 1 auto; margin-left: auto; }
  .cl-acts > .cl-btn { flex: none; white-space: nowrap; }
  .cl-acts > .pk-search { flex: 0 1 260px; width: auto; min-width: 150px; max-width: none; height: 30px; }
  a.cl-btn, button.cl-btn {
    display: inline-flex; align-items: center; gap: 6px; box-sizing: border-box; height: 30px; padding: 0 12px;
    border-radius: 999px; font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; white-space: nowrap; text-decoration: none;
    color: var(--wa-ink); background: var(--wa-card); border: 1px solid var(--wa-line-strong);
  }
  a.cl-btn:hover, button.cl-btn:hover:not(:disabled) { background: var(--wa-hover); }
  a.cl-btn:focus-visible, button.cl-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  button.cl-btn:disabled { opacity: .5; cursor: default; }
  .cl-btn svg.ui-icon { width: 14px; height: 14px; }
  button.cl-btn[aria-expanded="true"] { background: var(--wa-hover); }
  /* The main job gets the one filled button on the page. */
  button.cl-btn.cl-new { background: var(--wa-primary-bg); color: var(--wa-primary-ink); border-color: transparent; }
  button.cl-btn.cl-new:hover:not(:disabled) { background: color-mix(in srgb, var(--wa-primary-bg) 85%, var(--wa-muted)); }
  .cl-loading { margin: 0; padding: 24px 2px; font-size: 13px; color: var(--wa-muted); }

  /* The page's small menus: Gallery and import, "+N more" devices, and ···. */
  .cl-pop-w { position: relative; display: inline-flex; flex: none; }
  .cl-pop { min-width: 190px; }
  .cl-tabs .cl-pop { left: 0; right: auto; }
  .cl-pop-row { display: flex; align-items: center; gap: 9px; text-decoration: none; color: inherit; }
  .cl-pop-row svg { width: 14px; height: 14px; flex: none; color: var(--wa-muted); }
  .cl-pop-row > span { flex: 1 1 auto; min-width: 0; }
  .cl-pop-row .cl-chip-n { margin-left: auto; }
  .cl-pop-tick { display: inline-flex; margin-left: 8px; }
  .cl-pop-tick svg { color: var(--wa-ink); }
  .cl-pop-h { padding: 6px 10px 2px; font-size: 11.5px; color: var(--wa-muted); }

  /* No box round the list: the tool row, then the shapes, as on the Menus
     tab. */
  .pk-surface.pk-page { display: flex; flex-direction: column; gap: 18px; min-width: 0; color: var(--wa-ink); }
  .pk-page > .pk-body { flex: none; overflow: visible; min-height: 160px; padding: 0; background: none; }
  .pk-page > .pk-foot { padding: 4px 2px 0; border-top: 0; background: none; }
  /* The tool row and the picking bar, pinned to the top of the page while
     the cards scroll under them. Not on a phone, where the row wraps to
     several lines and would leave too little room for the cards. A sticky
     box stops at the scroller's padding, so it reaches back over the page's
     top padding to sit on the very top edge. */
  .pk-page > .pk-pin {
    position: sticky; top: calc(-1 * var(--cl-top, 0px)); z-index: 3; background: var(--wa-bg);
    display: flex; flex-direction: column; gap: 8px; margin: -6px 0 0; padding: 6px 0 8px;
  }
  .pk-page > .pk-pin .pk-bar { border-radius: 12px; border: 1px solid var(--wa-line); }

  /* One tool row: Cards or Board, the shape, the device chips, then ···. */
  .cl-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; min-width: 0; }
  .cl-tools .bd-view { padding: 3px; border-radius: 11px; background: var(--wa-card); }
  .cl-tools .bd-view-opt { height: 28px; padding: 0 11px; border-radius: 8px; font-size: 12.5px; }
  .cl-tools .bd-view-opt.on { background: var(--cl-mint-bg); color: var(--cl-mint-ink); }
  .cl-seg {
    display: inline-flex; flex: none; max-width: 100%; box-sizing: border-box; gap: 2px; padding: 3px; border-radius: 11px;
    background: var(--wa-card); border: 1px solid var(--wa-line); overflow-x: auto; scrollbar-width: none;
  }
  .cl-seg::-webkit-scrollbar { display: none; }
  .cl-seg-opt {
    flex: none; height: 28px; padding: 0 11px; border: 0; border-radius: 8px; background: none; cursor: pointer;
    font: inherit; font-size: 12.5px; font-weight: 500; color: var(--wa-muted); white-space: nowrap;
  }
  .cl-seg-opt:hover:not(.on) { color: var(--wa-ink); }
  .cl-seg-opt:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .cl-seg-opt.on { background: var(--cl-mint-bg); color: var(--cl-mint-ink); font-weight: 600; }
  .cl-tabs { flex: 1 1 340px; min-width: 0; display: flex; align-items: center; gap: 6px; }
  .cl-chips {
    flex: 1 1 auto; min-width: 0; display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none;
    -webkit-mask: linear-gradient(90deg, black 92%, transparent); mask: linear-gradient(90deg, black 92%, transparent);
  }
  .cl-chips::-webkit-scrollbar { display: none; }
  .cl-chip {
    flex: none; display: inline-flex; align-items: center; gap: 7px; height: 32px; box-sizing: border-box; padding: 0 12px 0 10px; border-radius: 999px;
    border: 1px solid var(--wa-line); background: var(--wa-card); color: var(--wa-muted);
    font: inherit; font-size: 12.5px; white-space: nowrap; cursor: pointer;
  }
  .cl-chip:hover:not(.on) { background: var(--wa-hover); }
  .cl-chip:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .cl-chip svg { width: 12px; height: 12px; }
  .cl-chip-dot { flex: none; width: 9px; height: 9px; border-radius: 50%; background: var(--dc, var(--wa-muted)); }
  .cl-chip-n { font-weight: 500; color: var(--wa-muted); font-variant-numeric: tabular-nums; }
  .cl-chip.on { background: var(--cl-mint-bg); border-color: transparent; color: var(--cl-mint-ink); font-weight: 600; }
  .cl-chip.on .cl-chip-n { color: inherit; opacity: .8; }
  .cl-chip.amber { border-color: var(--wa-amber-line); color: var(--wa-amber); }
  .cl-chip.amber.on { background: var(--wa-amber-bg); border-color: var(--wa-amber-line); }
  .cl-more { margin-left: auto; }
  .cl-icon-btn {
    display: inline-grid; place-items: center; width: 34px; height: 34px; box-sizing: border-box; padding: 0; border-radius: 11px;
    border: 1px solid var(--wa-line); background: var(--wa-card); color: var(--wa-ink); cursor: pointer;
  }
  .cl-icon-btn svg { width: 16px; height: 16px; }
  .cl-icon-btn:hover, .cl-icon-btn[aria-expanded="true"] { background: var(--wa-hover); }
  .cl-icon-btn.on { border-color: var(--wa-line-strong); }
  .cl-icon-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }

  /* Each shape under the Menus tab's head: a square in the shape's color
     with its glyph, the name, how many and where it goes, then a thin line
     in the same color. */
  .pk-page .pk-boxes { gap: 26px; }
  .cl-ghead { display: flex; align-items: center; gap: 11px; min-width: 0; margin: 0 0 12px; padding: 0 2px; }
  .cl-ghead-ic {
    flex: none; display: grid; place-items: center; width: 28px; height: 28px; border-radius: 8px;
    background: var(--h); color: white; box-shadow: inset 0 1px 0 color-mix(in srgb, white 22%, transparent);
  }
  .cl-ghead-ic svg { width: 16px; height: 16px; }
  .cl-ghead-t { margin: 0; font-size: 15px; font-weight: 620; letter-spacing: 0; text-transform: none; color: var(--wa-ink); white-space: nowrap; }
  .cl-ghead-n { min-width: 0; overflow: hidden; text-overflow: ellipsis; font-size: 13px; color: var(--wa-muted); white-space: nowrap; }
  .cl-ghead-line { flex: 1; min-width: 12px; height: 1px; background: linear-gradient(90deg, color-mix(in srgb, var(--h) 45%, transparent), transparent); }

  /* Small cards, about six to a row on a wide screen: the picture on a
     dotted ground, then the name, then the devices and a chevron. The whole
     card opens the design. Close up keeps its own column sizes. */
  .pk-surface.pk-page .pk-grid { grid-template-columns: repeat(auto-fill, minmax(178px, 1fr)); gap: 14px; align-items: start; }
  .pk-surface.pk-page .pk-card { padding: 0; border-radius: 18px; cursor: pointer; }
  .pk-surface.pk-page .pk-card > .pk-card-pic {
    order: -1; display: grid; place-items: center; min-height: 92px; box-sizing: border-box; padding: 12px 14px;
    border-bottom: 1px solid var(--wa-line); border-radius: 17px 17px 0 0;
    background:
      radial-gradient(circle, color-mix(in srgb, var(--wa-ink) 9%, transparent) .8px, transparent 1px) center / 16px 16px,
      color-mix(in srgb, var(--wa-bg) 55%, var(--wa-card));
  }
  .pk-surface.pk-page .pk-card-crop { width: 100%; border-radius: 12px; }
  .pk-surface.pk-page .pk-card > .pk-card-top { margin: 0; padding: 10px 12px 0; min-height: 20px; }
  .pk-surface.pk-page .pk-card-name { font-size: 13.5px; font-weight: 620; letter-spacing: -.01em; }
  .pk-surface.pk-page .pk-card:hover .pk-card-name { text-decoration: underline; text-underline-offset: 2px; }
  .pk-surface.pk-page .pk-card > .pk-note { margin: 6px 12px 0; }
  .pk-surface.pk-page .pk-card.blank > .pk-card-top { margin: 0; }
  .pk-surface.pk-page .pk-card.blank .pk-card-slot { width: 100%; }
  .pk-surface.pk-page .pk-card.shelved > .pk-card-pic { border-bottom-style: dashed; }
  .cl-card-foot { display: flex; align-items: center; gap: 6px; min-width: 0; padding: 5px 10px 9px 12px; }
  .cl-on {
    display: inline-flex; align-items: center; gap: 7px; min-width: 0; height: 26px; margin: 0 0 0 -6px; padding: 0 8px 0 6px;
    border: 0; border-radius: 999px; background: none; color: var(--wa-muted); font: inherit; font-size: 12.5px;
  }
  button.cl-on { cursor: pointer; }
  button.cl-on:hover:not(:disabled), button.cl-on.open { background: var(--wa-hover); }
  button.cl-on:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .cl-on-t { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .cl-on-t.none { color: var(--wa-amber); }
  .cl-dots { display: inline-flex; flex: none; }
  .cl-dots > i { width: 13px; height: 13px; border-radius: 50%; box-shadow: 0 0 0 2px var(--wa-card); }
  .cl-dots > i + i { margin-left: -4px; }
  .cl-dots > i.hid { opacity: .45; }
  .cl-go { margin-left: auto; display: inline-flex; flex: none; color: var(--wa-muted); }
  .cl-go svg { width: 14px; height: 14px; }

  /* The editor's way back to the list leads its bar on one row or two: the
     stacked bar sends every other button to the second row. */
  header.stacked > button.tb-btn.tb-list, .wa-bar.stacked > button.tb-btn.tb-list { order: 0; }
  @media (max-width: 640px) {
    .cl-page { padding: 14px 12px 32px; }
    .cl-head h1 { font-size: 22px; }
    .cl-acts { flex: 1 1 100%; flex-wrap: wrap; }
    .cl-acts > .pk-search { flex: 1 1 100%; }
    .cl-acts > .cl-btn.cl-new { margin-left: auto; }
    .pk-page > .pk-pin { position: static; }
    /* The shape gets a line of its own, then the devices: both scroll
       sideways rather than wrap. */
    .cl-shapes { order: 2; flex: 1 1 100%; }
    .cl-tabs { order: 3; flex: 1 1 100%; }
    .pk-surface.pk-page .pk-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
    .pk-surface.pk-page .pk-card { border-radius: 14px; }
    .pk-surface.pk-page .pk-card > .pk-card-pic { border-radius: 13px 13px 0 0; padding: 10px; min-height: 76px; }
  }
`;
