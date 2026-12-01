// One chip that stands for a row of choices: it shows only what is picked
// (a color, a pattern), and the choices open in a pop-out beside it.
//
//   Icon color  [■ Default ⌄]
//
// Pointing at a chip that has a quick view opens it after a moment: only the
// pop-out's quick parts show (a color picker's Default chip and the page's
// own colors) with All colors… after them. A click opens every choice. In
// the pop-out, pointing at a choice tries it on the tile (each caller's own
// trial), a click keeps it and closes the pop-out, and a click outside, Esc
// or leaving a quick view closes it and ends the try (Jesse's compact editor
// mock, docs/tile-editor-compact-mocks-2026-11 in the app repo, 2026-11-30).
//
// The pop-out is a manual popover, so it stands over the inspector's scroll
// box and the columns; it is placed under the chip, or over it where there
// is no room below, and follows it while the inspector scrolls. It is in the
// DOM even while shut, so what it holds is drawn and found as any row is.

import { type TemplateResult, html, nothing } from "lit";

/** The words of the button that opens a quick view's every choice. */
export const POP_MORE_LABEL = "All colors…";

/** How long a pointer rests on a chip before its quick view opens, and how
 * long it may be away from the chip and the pop-out before that closes. */
const QUICK_OPEN_MS = 260;
const QUICK_CLOSE_MS = 240;

export interface PopChipView {
  /** The row's title, in the label column. Absent where a heading over the
   * row names it already. */
  label?: string;
  /** The small picture of what is picked, and its words. */
  face: TemplateResult;
  words: string;
  /** Every choice, as the row drew them before. */
  body: TemplateResult;
  /** Pointing at the chip opens the quick view: only the parts the caller
   * marks `ts-pop-quick` (or that the CSS keeps), and All colors…. */
  quick?: boolean;
  /** What closing does beside closing: ends a try. */
  onClose?: () => void;
  /** More classes on the row. */
  className?: string;
}

interface Open {
  chip: HTMLElement;
  pop: HTMLElement;
  onClose?: () => void;
  stop: () => void;
}

let open: Open | undefined;
let openTimer: ReturnType<typeof setTimeout> | undefined;
let closeTimer: ReturnType<typeof setTimeout> | undefined;

function clearTimers(): void {
  if (openTimer !== undefined) clearTimeout(openTimer);
  if (closeTimer !== undefined) clearTimeout(closeTimer);
  openTimer = undefined;
  closeTimer = undefined;
}

function shown(pop: HTMLElement): boolean {
  return pop.classList.contains("ts-open");
}

/** Places the pop-out under its chip (over it where there is no room),
 * inside the window. */
function place(chip: HTMLElement, pop: HTMLElement): void {
  const r = chip.getBoundingClientRect();
  pop.style.left = "0px";
  pop.style.top = "0px";
  const p = pop.getBoundingClientRect();
  const w = globalThis.innerWidth ?? 1024;
  const h = globalThis.innerHeight ?? 768;
  const x = Math.max(8, Math.min(r.left, w - p.width - 8));
  let y = r.bottom + 6;
  if (y + p.height > h - 8 && r.top - p.height - 6 >= 8) y = r.top - p.height - 6;
  pop.style.left = `${Math.round(x)}px`;
  pop.style.top = `${Math.round(Math.max(8, y))}px`;
}

/** Closes the open pop-out, if any, and ends its try. */
export function closePopChip(): void {
  clearTimers();
  const was = open;
  open = undefined;
  if (was === undefined) return;
  was.stop();
  was.pop.classList.remove("ts-open", "quick");
  was.chip.setAttribute("aria-expanded", "false");
  was.chip.classList.remove("open");
  try {
    if (typeof was.pop.hidePopover === "function" && was.pop.matches(":popover-open")) was.pop.hidePopover();
  } catch {
    // Already shut.
  }
  was.onClose?.();
}

function show(chip: HTMLElement, pop: HTMLElement, quick: boolean, onClose: (() => void) | undefined): void {
  clearTimers();
  if (open !== undefined && open.pop !== pop) closePopChip();
  pop.classList.toggle("quick", quick);
  if (open === undefined) {
    pop.classList.add("ts-open");
    try {
      if (typeof pop.showPopover === "function" && !pop.matches(":popover-open")) pop.showPopover();
    } catch {
      // No popovers here: the pop-out shows in place.
    }
    const root = chip.getRootNode();
    const outside = (e: Event) => {
      if (!pop.isConnected || !chip.isConnected) return closePopChip();
      const path = e.composedPath();
      if (!path.includes(pop) && !path.includes(chip)) closePopChip();
    };
    const key = (e: Event) => {
      if ((e as KeyboardEvent).key !== "Escape") return;
      e.stopPropagation();
      closePopChip();
      chip.focus();
    };
    const scrolled = (e: Event) => {
      if (e.target instanceof Node && pop.contains(e.target)) return;
      if (!pop.isConnected || !chip.isConnected) return closePopChip();
      if (pop.classList.contains("quick")) closePopChip();
      else place(chip, pop);
    };
    globalThis.addEventListener?.("pointerdown", outside, true);
    globalThis.addEventListener?.("keydown", key, true);
    globalThis.addEventListener?.("scroll", scrolled, true);
    globalThis.addEventListener?.("resize", scrolled);
    root.addEventListener("scroll", scrolled, true);
    open = {
      chip,
      pop,
      ...(onClose === undefined ? {} : { onClose }),
      stop: () => {
        globalThis.removeEventListener?.("pointerdown", outside, true);
        globalThis.removeEventListener?.("keydown", key, true);
        globalThis.removeEventListener?.("scroll", scrolled, true);
        globalThis.removeEventListener?.("resize", scrolled);
        root.removeEventListener("scroll", scrolled, true);
      },
    };
  }
  chip.setAttribute("aria-expanded", "true");
  chip.classList.add("open");
  place(chip, pop);
}

function popOf(chip: HTMLElement): HTMLElement | null {
  const next = chip.nextElementSibling;
  return next instanceof HTMLElement && next.classList.contains("ts-pop") ? next : null;
}

/** The chip, its pop-out, and the row's title where it has one. */
export function popChip(v: PopChipView): TemplateResult {
  const quick = v.quick === true;
  const click = (e: MouseEvent) => {
    const chip = e.currentTarget as HTMLElement;
    const pop = popOf(chip);
    if (pop === null) return;
    if (shown(pop) && !pop.classList.contains("quick")) return closePopChip();
    show(chip, pop, false, v.onClose);
    // From the keyboard, the focus goes to the choice that is on.
    if (e.detail === 0) pop.querySelector<HTMLElement>("button.on, [aria-checked=true], [aria-pressed=true], button")?.focus();
  };
  const enter = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    const chip = e.currentTarget as HTMLElement;
    const pop = popOf(chip);
    if (pop === null) return;
    if (closeTimer !== undefined && open?.pop === pop) {
      clearTimeout(closeTimer);
      closeTimer = undefined;
      return;
    }
    if (!quick || shown(pop)) return;
    clearTimers();
    openTimer = setTimeout(() => show(chip, pop, true, v.onClose), QUICK_OPEN_MS);
  };
  const leave = (e: PointerEvent) => {
    if (openTimer !== undefined) {
      clearTimeout(openTimer);
      openTimer = undefined;
    }
    const pop = popOf(e.currentTarget as HTMLElement);
    if (pop === null || !pop.classList.contains("quick") || open?.pop !== pop) return;
    const to = e.relatedTarget;
    if (to instanceof Node && pop.contains(to)) return;
    closeTimer = setTimeout(closePopChip, QUICK_CLOSE_MS);
  };
  const popEnter = () => {
    if (closeTimer !== undefined) clearTimeout(closeTimer);
    closeTimer = undefined;
  };
  const popLeave = (e: PointerEvent) => {
    const pop = e.currentTarget as HTMLElement;
    if (!pop.classList.contains("quick") || open?.pop !== pop) return;
    const to = e.relatedTarget;
    if (to instanceof Node && open.chip.contains(to)) return;
    closeTimer = setTimeout(closePopChip, QUICK_CLOSE_MS);
  };
  const popClick = (e: MouseEvent) => {
    const pop = e.currentTarget as HTMLElement;
    const t = e.target instanceof Element ? e.target : null;
    if (t === null) return;
    if (t.closest(".ts-pop-more") !== null) {
      if (open?.pop === pop) show(open.chip, pop, false, v.onClose);
      return;
    }
    // A pick closes it; the Custom swatch and the form switch do not.
    if (t.closest(".ts-swatch:not(.ts-swatch-custom), .ts-color-default, .ts-color-tile, .pc-opt") !== null) {
      setTimeout(closePopChip, 0);
    }
  };
  const chip = html`<span class="ts-pchip-w">
    <button type="button" class="ts-pchip" aria-haspopup="dialog" aria-expanded="false"
      aria-label=${v.label === undefined ? v.words : `${v.label}: ${v.words}`} title=${v.label === undefined ? v.words : `${v.label}: ${v.words}`}
      @click=${click} @pointerenter=${enter} @pointerleave=${leave}>${v.face}<span class="ts-pchip-t">${v.words}</span><i class="ts-pchip-cv" aria-hidden="true"></i></button>
    <div class="ts-pop" popover="manual" role="dialog" aria-label=${v.label ?? v.words}
      @pointerenter=${popEnter} @pointerleave=${popLeave} @click=${popClick}>${v.body}${quick
        ? html`<button type="button" class="ghost ts-pop-more">${POP_MORE_LABEL}</button>`
        : nothing}</div>
  </span>`;
  const cls = `ts-pchip-f${v.className === undefined ? "" : ` ${v.className}`}`;
  return v.label === undefined ? html`<div class=${cls}>${chip}</div>` : html`<div class="field ${cls}"><span>${v.label}</span>${chip}</div>`;
}
