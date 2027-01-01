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
    --cl-top: 26px;
    flex: 1 1 auto; min-height: 0; overflow: auto; box-sizing: border-box;
    padding: var(--cl-top) 36px 80px; scrollbar-width: thin; scrollbar-color: var(--wa-line-strong) transparent;
    background: var(--wa-bg); color: var(--wa-ink);
    --bd-pin-top: calc(-1 * var(--cl-top));
  }
  .cl-wrap { min-width: 0; display: flex; flex-direction: column; gap: 20px; }
  .cl-head { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
  .cl-head h1 { flex: 1; min-width: 0; margin: 0; font-size: 30px; line-height: 1.2; font-weight: 640; letter-spacing: -.03em; }
  .cl-acts { display: flex; align-items: center; gap: 12px; flex: none; }
  button.cl-btn {
    display: inline-flex; align-items: center; gap: 7px; height: 38px; padding: 0 16px; box-sizing: border-box; border: 0; border-radius: 19px;
    background: none; box-shadow: inset 0 0 0 1px var(--wa-line-strong); color: var(--wa-ink); font: inherit; font-size: 14px; font-weight: 520; white-space: nowrap; cursor: pointer;
  }
  button.cl-btn:hover:not(:disabled), button.cl-btn[aria-expanded="true"] { background: var(--wa-hover); }
  button.cl-btn:focus-visible { outline: 2px solid var(--stack-mint); outline-offset: 2px; }
  button.cl-btn:disabled { opacity: .5; cursor: default; }
  .cl-btn svg.ui-icon { width: 13px; height: 13px; }
  .cl-loading { margin: 0; padding: 24px 2px; font-size: 13px; color: var(--wa-muted); }

  /* The page's small menus: Gallery and import, One device, and ···. */
  .cl-pop-w { position: relative; display: inline-flex; flex: none; }
  .cl-pop { min-width: 190px; }
  .lt-pills .cl-pop { left: 0; right: auto; max-height: min(420px, 60vh); overflow: auto; }
  .cl-pop-row { display: flex; align-items: center; gap: 9px; text-decoration: none; color: inherit; }
  .cl-pop-row svg { width: 14px; height: 14px; flex: none; color: var(--wa-muted); }
  .cl-pop-row > span { flex: 1 1 auto; min-width: 0; }
  .cl-pop-row small { color: var(--wa-muted); font-variant-numeric: tabular-nums; }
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

  .lt-tools .pk-shape { gap: 0; }
  .lt-tools .pk-shape-lead { display: none; }
  .lt-tools .pk-shape select { height: 36px; border: 0; border-radius: 10px; background-color: var(--wa-seg, var(--wa-field)); font-size: 13.5px; font-weight: 400; }
  .cl-icon-btn { display: grid; place-items: center; width: 36px; height: 36px; padding: 0; border: 0; border-radius: 10px; background: none; color: var(--wa-muted); cursor: pointer; }
  .cl-icon-btn svg { width: 17px; height: 17px; }
  .cl-icon-btn:hover, .cl-icon-btn[aria-expanded="true"], .cl-icon-btn.on { background: var(--wa-hover); color: var(--wa-ink); }
  .cl-icon-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }

  /* Each shape under its name, then its complications: the picture on its own
     rounded ground, the name, and the devices it is on. The whole card opens
     it. Close up keeps its own column sizes. */
  .pk-page .pk-boxes { gap: 34px; }
  .pk-page .pk-box { display: flex; flex-direction: column; gap: 14px; }
  .pk-surface.pk-page:not(.bare) .pk-grid { grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 24px 22px; align-items: start; }
  .pk-surface.pk-page .pk-card { padding: 0; border: 0; border-radius: 0; background: none; box-shadow: none; cursor: pointer; }
  .pk-surface.pk-page .pk-card > .pk-card-pic {
    order: -1; display: grid; place-items: center; min-height: 104px; box-sizing: border-box; padding: 12px 14px; border: 0; border-radius: 14px;
    background: color-mix(in srgb, var(--wa-ink) 4%, var(--wa-card)); box-shadow: 0 0 0 1px var(--wa-line); transition: transform .18s cubic-bezier(.2, .8, .3, 1), box-shadow .18s;
  }
  @media (hover: hover) { .pk-surface.pk-page .pk-card:not(.dup-on):hover > .pk-card-pic { box-shadow: 0 0 0 2px var(--wa-line-strong), var(--wa-shadow-lift); } }
  .pk-surface.pk-page .pk-card.picked > .pk-card-pic { box-shadow: 0 0 0 3px var(--wa-ink); }
  .pk-surface.pk-page .pk-card-crop { width: 100%; border-radius: 10px; }
  .pk-surface.pk-page .pk-card > .pk-card-top { margin: 0; padding: 10px 2px 0; min-height: 20px; }
  .pk-surface.pk-page .pk-card-name { font-size: 14px; font-weight: 540; letter-spacing: 0; }
  .pk-surface.pk-page .pk-card > .pk-note { margin: 6px 2px 0; }
  .pk-surface.pk-page .pk-card.blank .pk-card-slot { width: 100%; }
  .cl-card-foot { display: flex; align-items: center; min-width: 0; min-height: 28px; }
  .cl-on {
    display: inline-flex; align-items: center; gap: 6px; min-width: 0; height: 26px; margin-left: -5px; padding: 0 7px;
    border: 0; border-radius: 7px; background: none; color: var(--wa-muted); font: inherit; font-size: 13px;
  }
  button.cl-on { cursor: pointer; }
  button.cl-on:hover:not(:disabled), button.cl-on.open { background: var(--wa-hover); color: var(--wa-ink); }
  button.cl-on:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .cl-on .hb-shape { display: block; flex: none; width: auto; height: 14px; }
  .cl-on-t { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .cl-on-t.none { color: var(--wa-amber); }

  /* The editor's way back to the list leads its bar on one row or two: the
     stacked bar sends every other button to the second row. */
  header.stacked > button.tb-btn.tb-list, .wa-bar.stacked > button.tb-btn.tb-list { order: 0; }
  @media (max-width: 640px) {
    .cl-page { --cl-top: 18px; padding: var(--cl-top) 16px 48px; }
    .cl-head h1 { flex-basis: 100%; font-size: 24px; }
    .pk-page > .pk-pin { position: static; }
    .pk-surface.pk-page:not(.bare) .pk-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px 14px; }
  }
`;
