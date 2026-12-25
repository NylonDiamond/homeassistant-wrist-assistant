// The iPad drawn around its pages, beside `phone-frame.ts`: the same frame and
// the same page code, on a screen as wide as the iPad has it. An iPad page has
// no name over it (the bar at the bottom names every page), so its tiles start
// under the status bar and end over that bar:
//
//   safe area top, 20 or so, with the time and the date
//   12 clear, then 4 to the first tile's cell
//   the page, its tiles 24 in from each side
//   the bar with the pages' names, 56 with its air
//   safe area bottom
//
// The app says its screen as "1180x820", the long side first (`screen_size`).

import { html, svg, type TemplateResult, nothing } from "lit";

import { PHONE_BEZEL_RATIO, PHONE_RIM_RATIO, PHONE_STAGE_ZOOM, type PhoneModel, type PhonePagesLayout } from "./phone-frame.js";
import type { IconProvider } from "./renderer.js";

/** From the tiles' own edges to the sides of the screen, and what is left of
 * it beside their cells, which stand 4 out. */
const GUTTER = 24, CELL_INSET = 4;
/** The clear strip over the pages, as on the iPhone (`PHONE_PAGES_TOP_BAR`). */
const TOP_STRIP = 12;
/** The bar with the air round it, and the bar alone. */
const BAR_ROOM = 56;
export const PAD_BAR_HEIGHT = 44;

/** The iPad every iPad is drawn as while its size is not known: an 11 inch one. */
export const DEFAULT_PAD_SCREEN = { width: 1180, height: 820 } as const;

/** An iPad's screen on its side by its `screen_size`, else the usual one.
 * Anything that is no iPad's size (a window's, a phone's) counts as not known. */
export function padScreen(screenSize?: string | null): { width: number; height: number } {
  const match = /^(\d+)x(\d+)$/.exec((screenSize ?? "").trim());
  if (!match) return { ...DEFAULT_PAD_SCREEN };
  const [a, b] = [Number(match[1]), Number(match[2])];
  const width = Math.max(a, b), height = Math.min(a, b);
  return width >= 900 && width <= 2000 && height >= 600 ? { width, height } : { ...DEFAULT_PAD_SCREEN };
}

/** The iPad as the frame draws it, on its side or upright. */
export function padModel(screenSize?: string | null, upright = false): PhoneModel {
  const { width, height } = padScreen(screenSize);
  return { label: "iPad", pad: true, screen: upright ? { width: height, height: width } : { width, height }, safeTop: 20, safeBottom: 16, radius: 18 };
}

/** The size of the whole drawing at a stage's zoom 1 (`PHONE_STAGE_ZOOM`), its
 * border as wide on every side. */
export function padDrawnSize(model: PhoneModel): { width: number; height: number } {
  const { width, height } = model.screen;
  const border = 2 * Math.min(width, height) * (PHONE_BEZEL_RATIO + PHONE_RIM_RATIO);
  return { width: (width + border) * PHONE_STAGE_ZOOM, height: (height + border) * PHONE_STAGE_ZOOM };
}

/** Where an iPad puts a page: its whole width, no name, the bar under it. */
export function padPagesLayout(model: PhoneModel, light = false): PhonePagesLayout {
  const { width, height } = model.screen;
  const side = GUTTER - CELL_INSET, top = model.safeTop + TOP_STRIP;
  const bottomBar = { x: 0, y: height - model.safeBottom - BAR_ROOM, width, height: BAR_ROOM };
  return {
    model, look: "iphone", ...(light ? { light: true as const } : {}),
    topRow: { x: GUTTER, y: model.safeTop, width: width - GUTTER * 2, height: 0 },
    area: { x: side, y: top, width: width - side * 2, height: bottomBar.y - top },
    bottomBar,
  };
}

/** A small iPad's shape for a picture of a page alone: what the page's own area
 * is, without the frame. */
export function padPageArea(screenSize?: string | null, upright = false): { width: number; height: number } {
  const { area } = padPagesLayout(padModel(screenSize, upright));
  return { width: area.width, height: area.height };
}

const r2 = (v: number): number => Math.round(v * 100) / 100;

/** The status bar of an iPad: the time and the date at the left, the Wi-Fi and
 * the battery at the right. */
export function renderPadStatus(model: PhoneModel, s: number): TemplateResult {
  const px = (pt: number) => `${r2(pt * s)}px`;
  const top = px(model.safeTop / 2 + 3);
  return html`<div class="wa-phone-status" style=${`height:${px(model.safeTop)}`}>
    <span class="wa-phone-time" style=${`left:${px(GUTTER)};top:${top};font-size:${px(12)};transform:translate(0,-50%)`}>9:41</span>
    <span class="wa-phone-icons" style=${`right:${px(GUTTER)};top:${top};gap:${px(5)}`}>
      <svg width=${r2(13 * s)} height=${r2(9.5 * s)} viewBox="0 0 15 11" aria-hidden="true">${svg`<path d="M7.5 11 5.3 8.6a3.2 3.2 0 0 1 4.4 0zM2.9 6.3a6.6 6.6 0 0 1 9.2 0l1.5-1.6a8.8 8.8 0 0 0-12.2 0zM.4 3.6a10.3 10.3 0 0 1 14.2 0L15 3.2V3a12.4 12.4 0 0 0-15 0z" fill="currentColor" />`}</svg>
      <span class="wa-phone-battery" style=${`width:${px(21)};height:${px(10)};border-radius:${px(3.2)};padding:${px(1.2)}`}><i style=${`border-radius:${px(2)}`}></i></span>
    </span>
  </div>`;
}

/** One name of the bar. */
export interface PadBarPage {
  name: string;
  /** Its icon, a symbol's name. */
  symbol?: string;
}

/** What one name takes of the bar in points: its icon, its letters, its air. */
const nameWidth = (page: PadBarPage): number => 18 + 6 + Math.min(150, [...page.name].length * 7.6) + 28;

/** The names the bar shows: all of them, or as many round `current` as fit in
 * `room`, since the bar scrolls to the page that is on the screen. */
export function padBarWindow(pages: readonly PadBarPage[], current: number, room: number): { from: number; to: number } {
  if (pages.length === 0) return { from: 0, to: 0 };
  let from = Math.min(Math.max(current, 0), pages.length - 1), to = from + 1, left = room - nameWidth(pages[from]!);
  for (;;) {
    const next = to < pages.length ? nameWidth(pages[to]!) : Infinity, before = from > 0 ? nameWidth(pages[from - 1]!) : Infinity;
    if (next <= left && (next !== Infinity)) { left -= next; to += 1; } else if (before <= left && before !== Infinity) { left -= before; from -= 1; } else return { from, to };
  }
}

/** The bar at the bottom of an iPad: every page's icon and name, the one on the
 * screen lit, in the middle. `current` -1 lights none. */
export function renderPadBar(pages: readonly PadBarPage[], current: number, s: number, width: number, icons?: IconProvider, ink = "#F2F4F7"): TemplateResult {
  const px = (pt: number) => `${r2(pt * s)}px`;
  const { from, to } = padBarWindow(pages, current, width - 200);
  return html`<span class="wa-pad-bar${from > 0 ? " cut-start" : ""}${to < pages.length ? " cut-end" : ""}" style=${`height:${px(PAD_BAR_HEIGHT)};padding:0 ${px(5)};gap:${px(2)};font-size:${px(14)}`}>
    ${pages.slice(from, to).map((page, i) => {
      const mark = page.symbol === undefined ? undefined : icons?.render(page.symbol, 16 * s, ink);
      return html`<span class="wa-pad-name${from + i === current ? " on" : ""}" style=${`height:${px(PAD_BAR_HEIGHT - 10)};padding:0 ${px(14)};gap:${px(6)}`}>
        ${mark === undefined ? nothing : html`<svg width=${r2(16 * s)} height=${r2(16 * s)} viewBox=${`0 0 ${r2(16 * s)} ${r2(16 * s)}`} aria-hidden="true">${mark}</svg>`}
        <span style=${`max-width:${px(150)}`}>${page.name}</span>
      </span>`;
    })}
  </span>`;
}
