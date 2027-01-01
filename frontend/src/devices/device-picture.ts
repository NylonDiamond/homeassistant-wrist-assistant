// A device with what it shows, at any size: a page on a watch, a phone or an
// iPad exactly as the page editor draws it, a status page, a menu, and a
// complication on a face or a widget on a Home Screen. The Devices tab draws
// every device on its front page and the big one on a device's page with it.
//
// Nothing here is an image. The frames are `watch-frame.ts` and
// `phone-frame.ts`, the page is `renderWatchPagePreview`, so a picture follows
// the home live. A page longer than the screen scrolls inside the device
// (`.dp.scrolls`), where the editors let the device grow.

import { type TemplateResult, css, html, nothing } from "lit";
import type { HassLike } from "../ha-api.js";
import type { HomeMapDocument } from "../home-map/model.js";
import { type LibraryMenu, menuDocument } from "../library/model.js";
import { renderPageRowPicture, whenMenuPicturesReady } from "../library/row-picture.js";
import { isPadPage } from "../page-kind.js";
import { padModel } from "../pad-frame.js";
import { type PhonePagesLayout, phoneDrawsLight, phoneModelForScreenSize, phonePageLookOf, phonePagesDotsOf, phonePagesLayout, phonePagesScreen, phoneTopRowTakesRoom, renderDeviceFrame } from "../phone-frame.js";
import { type IconProvider, REFERENCE_CASE, caseForScreenSize } from "../renderer.js";
import type { WatchTemplateRender } from "../watch-pages/app-model.js";
import { NO_ICONS } from "../watch-pages/editor-host.js";
import { type WatchPage, watchScreenPage } from "../watch-pages/model.js";
import type { OneLookPhotoLight } from "../watch-pages/one-look/glow.js";
import { resolvePageStyles } from "../watch-pages/page-styles.js";
import { type WatchPagePreviewInput, phonePageShowsTitle, renderPreviewFrame, renderWatchPagePreview } from "../watch-pages/preview.js";
import { renderStatusPagePicture } from "../watch-status-pages/view.js";

/** What a picture reads of its device. */
export interface PictureDevice {
  kind: "watch" | "iphone";
  pad: boolean;
  platform?: string;
  screenSize?: string | null;
  appVersion?: string | null;
  /** The device's own settings, for its page names and dots. */
  behavior?: Readonly<Record<string, unknown>>;
}

/** What every picture on one screen shares. */
export interface PictureSources {
  hass: HassLike | undefined;
  icons: IconProvider | undefined;
  tick: number;
  photo?: (id: string) => string | undefined;
  photoSize?: (id: string) => { width: number; height: number } | undefined;
  photoGlow?: (id: string) => OneLookPhotoLight | undefined;
  photoOn?: (id: string) => string | undefined;
  photoOnMask?: (id: string) => string | undefined;
  photoTick?: number;
  templatesOf?: (page: WatchPage) => ReadonlyMap<string, WatchTemplateRender>;
  homeMap?: HomeMapDocument | null;
}

/** Each page with its styles worked out for a kind, made once per page. */
const drawnPages = new WeakMap<object, Map<string, WatchPage>>();

function drawnPage(page: WatchPage, kind: "watch" | "iphone"): WatchPage {
  let held = drawnPages.get(page);
  if (held === undefined) drawnPages.set(page, held = new Map());
  let drawn = held.get(kind);
  if (drawn === undefined) held.set(kind, drawn = watchScreenPage(resolvePageStyles(page), kind));
  return drawn;
}

const shown = (pages: readonly WatchPage[]): WatchPage[] => pages.filter((p) => p.isHidden !== true && p.isSystemPage !== true);

/** A device's screen in points: the watch's own case, or the phone's model. */
function phoneLayout(device: PictureDevice, hass: HassLike | undefined, page?: WatchPage, count = 0): PhonePagesLayout | undefined {
  if (device.kind !== "iphone") return undefined;
  const look = phonePageLookOf(device.behavior);
  return phonePagesLayout(device.pad ? padModel(device.screenSize) : phoneModelForScreenSize(device.screenSize, device.platform), {
    look, light: phoneDrawsLight(hass),
    dots: phonePagesDotsOf(device.behavior, count, look),
    ...(page === undefined ? {} : { titleRow: phoneTopRowTakesRoom(device.behavior, phonePageShowsTitle(page)) }),
  });
}

function screenOf(device: PictureDevice, phone: PhonePagesLayout | undefined): { width: number; height: number; round?: boolean } {
  return phone === undefined ? (caseForScreenSize(device.screenSize) ?? REFERENCE_CASE).screen : phonePagesScreen(phone);
}

/** How tall a device's screen is for its width. */
export function deviceRatio(device: PictureDevice): number {
  const phone = phoneLayout(device, undefined);
  const screen = phone === undefined ? screenOf(device, undefined) : phone.model.screen;
  return screen.height / screen.width;
}

interface Sized {
  phone: PhonePagesLayout | undefined;
  screen: { width: number; height: number; round?: boolean };
  scale: number;
}

function sized(device: PictureDevice, hass: HassLike | undefined, width: number, page?: WatchPage, count = 0): Sized {
  const phone = phoneLayout(device, hass, page, count);
  const screen = screenOf(device, phone);
  return { phone, screen, scale: width / (phone?.model.screen.width ?? screen.width) };
}

/** The box a device stands in: its band behind a watch, its screen's height
 * for the page that scrolls inside it. */
function box(device: PictureDevice, s: Sized, width: number, scrolls: boolean, body: TemplateResult | typeof nothing): TemplateResult {
  const height = (s.phone?.model.screen.height ?? s.screen.height) * s.scale;
  const foot = s.phone === undefined ? 0 : (s.phone.bottomBar.height + s.phone.model.safeBottom) * s.scale;
  const cls = `dp ${device.kind === "watch" ? "wt" : device.pad ? "pad" : "ph"} ${s.screen.round === true ? "round" : ""} ${scrolls ? "scrolls" : ""}`;
  return html`<div class=${cls} style=${`--dp-w:${width}px;--dp-h:${Math.round(height * 100) / 100}px;--dp-foot:${Math.round(foot * 100) / 100}px`} @scroll=${onScroll}>${body}</div>`;
}

/** What stays put while a watch page scrolls: its clock and its dots, which
 * the picture draws on the page itself. */
function onScroll(e: Event): void {
  const at = e.target as HTMLElement;
  if (at.classList.contains("wp-screen")) at.style.setProperty("--dp-at", `${at.scrollTop}px`);
}

export interface PagePictureInput extends PictureSources {
  device: PictureDevice;
  page: WatchPage | undefined;
  /** The device's pages in order, for its dots and for an iPad's columns. */
  pages: readonly WatchPage[];
  width: number;
  /** A long page scrolls inside the device. */
  scrolls?: boolean;
  /** What an empty device says. */
  empty?: string;
}

/** A page on its device. */
export function renderPageOnDevice(input: PagePictureInput): TemplateResult {
  const { device, width } = input;
  const page = input.page === undefined ? undefined : drawnPage(input.page, device.kind);
  if (page === undefined) return renderEmptyDevice(input);
  if (device.pad && !isPadPage(page)) return renderPadColumns(input, input.page!);
  const pages = shown(input.pages);
  const s = sized(device, input.hass, width, page, pages.length);
  const preview = previewInput(input, page, input.pages, s);
  return box(device, s, width, input.scrolls === true, renderWatchPagePreview(preview));
}

function previewInput(input: PagePictureInput, page: WatchPage, pages: readonly WatchPage[], s: Sized): WatchPagePreviewInput {
  const { device, hass } = input;
  return {
    page, pages, screen: s.screen, scale: s.scale, stateMode: "live",
    ...(hass === undefined ? {} : { states: hass.states, home: hass }),
    ...(input.icons === undefined ? {} : { icons: input.icons }),
    ...(s.phone === undefined ? {} : { phone: s.phone }),
    ...(device.behavior === undefined ? {} : { behavior: device.behavior }),
    ...(device.appVersion === undefined ? {} : { appVersion: device.appVersion }),
    ...(input.templatesOf === undefined ? {} : { templates: input.templatesOf(page) }),
    ...(input.homeMap === undefined ? {} : { homeMap: input.homeMap }),
    ...(input.photo === undefined ? {} : { photo: input.photo }),
    ...(input.photoSize === undefined ? {} : { photoSize: input.photoSize }),
    ...(input.photoGlow === undefined ? {} : { photoGlow: input.photoGlow }),
    ...(input.photoOn === undefined ? {} : { photoOn: input.photoOn }),
    ...(input.photoOnMask === undefined ? {} : { photoOnMask: input.photoOnMask }),
  };
}

/** An iPad with an iPhone page: up to three of them side by side, as the app
 * shows them there, the one asked for among them. */
function renderPadColumns(input: PagePictureInput, page: WatchPage): TemplateResult {
  const { device, width } = input;
  const phones = shown(input.pages).filter((p) => !isPadPage(p));
  const list = phones.includes(page) ? phones : [page];
  const at = list.indexOf(page);
  const from = Math.max(0, Math.min(at, list.length - 3));
  const s = sized(device, input.hass, width, undefined, input.pages.length);
  const gap = 6;
  const area = s.screen.width * s.scale;
  const n = Math.min(3, list.length);
  const column = Math.floor((area - gap * 2) / 3);
  const height = Math.round(s.screen.height * s.scale);
  const body = html`<div class="dp-cols" style=${`height:${height}px;gap:${gap}px`}>${list.slice(from, from + n).map((p) => html`<span class="dp-col">${renderPageRowPicture({
    page: p, width: column, maxHeight: height, iphone: true, light: phoneDrawsLight(input.hass), tick: input.tick,
    ...(input.hass === undefined ? {} : { states: input.hass.states, home: input.hass }),
    ...(input.icons === undefined ? {} : { icons: input.icons }),
    ...(device.appVersion === undefined ? {} : { appVersion: device.appVersion }),
    ...(input.photo === undefined ? {} : { photo: input.photo }),
    ...(input.photoSize === undefined ? {} : { photoSize: input.photoSize }),
    ...(input.photoGlow === undefined ? {} : { photoGlow: input.photoGlow }),
    ...(input.photoOn === undefined ? {} : { photoOn: input.photoOn }),
    ...(input.photoOnMask === undefined ? {} : { photoOnMask: input.photoOnMask }),
    ...(input.photoTick === undefined ? {} : { photoTick: input.photoTick }),
    ...(input.templatesOf === undefined ? {} : { templates: input.templatesOf(p) }),
  })}</span>`)}</div>`;
  return box(device, s, width, false, renderPreviewFrame({ ...previewInput(input, page, input.pages, s), page }, s.scale, body));
}

/** A device with nothing on it, which says so. */
export function renderEmptyDevice(input: Pick<PagePictureInput, "device" | "hass" | "icons" | "width" | "empty">): TemplateResult {
  const s = sized(input.device, input.hass, input.width);
  const body = html`<div class="dp-empty" style=${`width:${s.screen.width * s.scale}px;height:${s.screen.height * s.scale}px`}>
    ${input.empty === undefined ? nothing : html`<span style=${`font-size:${Math.max(11, 15 * s.scale)}px`}>${input.empty}</span>`}
  </div>`;
  return box(input.device, s, input.width, false, renderDeviceFrame(s.phone, s.screen, s.scale, body, "An empty device", input.icons));
}

/** A status page on its device. */
export function renderStatusOnDevice(input: Omit<PagePictureInput, "page" | "pages"> & { page: Record<string, unknown> }): TemplateResult {
  const { device, hass, width } = input;
  const s = sized(device, hass, width);
  const body = hass === undefined ? html`<div></div>`
    : renderStatusPagePicture({ page: input.page, hass, icons: input.icons ?? NO_ICONS, screen: s.screen, scale: s.scale });
  return box(device, s, width, input.scrolls === true, renderDeviceFrame(s.phone, s.screen, s.scale, body, "A status page", input.icons));
}

/** Each menu's document, made once per menu. */
const menuDocs = new WeakMap<object, Record<string, unknown>>();

/** A menu on its device, over a dark screen. */
export function renderMenuOnDevice(input: Omit<PagePictureInput, "page" | "pages"> & { menu: LibraryMenu; pagesDocument?: unknown; onReady: () => void }): TemplateResult {
  const { device, hass, icons, width, menu } = input;
  const s = sized(device, hass, width);
  let doc = menuDocs.get(menu);
  if (doc === undefined) menuDocs.set(menu, doc = menuDocument(menu));
  const height = Math.round(s.screen.height * s.scale);
  const body = !whenMenuPicturesReady(input.onReady) || hass === undefined || icons === undefined
    ? html`<div class="dp-empty" style=${`width:${s.screen.width * s.scale}px;height:${height}px`}></div>`
    : html`<wa-menu-thumbs class="dp-menu" style=${`height:${height}px`} .hass=${hass} .icons=${icons} .tick=${input.tick} .menus=${doc}
        .pages=${input.pagesDocument} .screen=${s.screen} .height=${height} menu=${menu.unit}></wa-menu-thumbs>`;
  return box(device, s, width, false, renderDeviceFrame(s.phone, s.screen, s.scale, body, menu.name, icons));
}

/** Where a complication or widget sits. */
export type CompSpot = "corner" | "circular" | "rectangular" | "inline" | "widget" | "lock" | "control";

/** A complication on a watch face, or a widget on a phone. `picture` draws it
 * that wide. */
export function renderCompOnDevice(input: Pick<PagePictureInput, "device" | "hass" | "icons" | "width"> & { spot: CompSpot; picture: (width: number) => unknown }): TemplateResult {
  const { device, width, spot } = input;
  const s = sized(device, input.hass, width);
  const w = s.screen.width * s.scale;
  const h = s.screen.height * s.scale;
  const pic = (share: number) => html`<span class="dp-comp">${input.picture(Math.round(w * share))}</span>`;
  const px = (n: number) => `font-size:${Math.round(w * n)}px`;
  const time = html`<b style=${px(0.3)}>10:09</b>`;
  const day = html`<small style=${px(0.065)}>THU 31</small>`;
  const body = device.kind === "watch"
    ? html`<div class="dp-face ${spot}" style=${`width:${w}px;height:${h}px`}>${spot === "inline" ? html`${pic(0.7)}${time}${day}`
        : spot === "corner" ? html`${pic(0.34)}${day}${time}`
        : html`${day}${time}${pic(spot === "circular" ? 0.32 : 0.9)}`}</div>`
    : spot === "lock"
      ? html`<div class="dp-lock" style=${`width:${w}px;height:${h}px`}>${day}${html`<b style=${px(0.24)}>9:41</b>`}${pic(0.42)}</div>`
      : html`<div class="dp-homescreen ${spot}" style=${`width:${w}px;height:${h}px;padding:${w * 0.03}px ${w * 0.05}px;gap:${w * 0.055}px`}>
          <span class="dp-widget">${input.picture(Math.round(w * (spot === "control" ? 0.4 : 0.88)))}</span>
          ${Array.from({ length: device.pad ? 8 : 16 }, () => html`<i></i>`)}</div>`;
  return box(device, s, width, false, renderDeviceFrame(s.phone, s.screen, s.scale, body, "On the device", input.icons));
}


export const devicePictureStyles = css`
  .dp { position: relative; flex: none; isolation: isolate; line-height: 0; text-align: left; }
  .dp > .wa-watch, .dp > .wa-phone { display: block; box-sizing: content-box; }
  .dp .wa-phone-screen { height: var(--dp-h); }
  .dp .wa-watch > .wp-screen, .dp .wa-watch > .sp-screen { height: var(--dp-h) !important; min-height: 0 !important; overflow: hidden; }
  /* A phone's page runs on under its dots to the foot of the screen. */
  .dp .wa-phone-area { flex: 1 1 0; min-height: 0 !important; overflow: hidden; margin-bottom: calc(var(--dp-foot) * -1) !important; }
  .dp .wa-phone-area > .wp-screen, .dp .wa-phone-area > .sp-screen { overflow: visible; margin-bottom: var(--dp-foot); }
  .dp .wa-phone-dots-bar, .dp .wa-phone-foot { position: relative; z-index: 3; pointer-events: none; }
  .dp .wp-fold { display: none; }
  .dp.scrolls .wa-watch > :is(.wp-screen, .sp-screen), .dp.scrolls .wa-phone-area { overflow: hidden auto; overscroll-behavior: contain; scrollbar-width: none; }
  .dp.scrolls ::-webkit-scrollbar { display: none; }
  .dp.scrolls .wa-watch .wp-screen > :is(.wp-clock, .wp-pages) { transform: translateY(var(--dp-at, 0)); }
  /* The band, behind the case. */
  .dp.wt { margin: calc(var(--dp-w) * .22) 0; }
  .dp.wt::before, .dp.wt::after {
    content: ""; position: absolute; z-index: -1; left: 17%; right: 19%; height: calc(var(--dp-w) * .22);
    background: linear-gradient(90deg, light-dark(#55595f, #1b1d21), light-dark(#777c84, #2b2e34) 50%, light-dark(#55595f, #1b1d21));
  }
  .dp.wt::before { bottom: calc(100% - 2px); border-radius: 28% 28% 0 0; }
  .dp.wt::after { top: calc(100% - 2px); border-radius: 0 0 28% 28%; }
  .dp-cols { display: flex; justify-content: center; overflow: hidden; }
  .dp-col .lr-pic { box-shadow: none; border-radius: 10px 10px 0 0; }
  .dp-empty { display: grid; place-content: center; padding: 0 12%; box-sizing: border-box; text-align: center; color: #9096a1; line-height: 1.4; background: #0e0f11; }
  .dp :is(.dp-empty, .dp-lock, .dp-homescreen) { box-sizing: border-box; }
  .wa-watch .dp-empty { background: #000; } .wa-phone .dp-empty { background: none; }
  .dp-menu { display: block; flex: none; }
  .dp-face { position: relative; background: #000; color: #fff; text-align: center; font-family: "SF Compact", "SF Pro", system-ui, sans-serif; }
  .dp-face b { position: absolute; left: 0; right: 0; top: 23%; font-weight: 500; letter-spacing: -.03em; line-height: 1; }
  .dp-face small { position: absolute; left: 0; right: 0; top: 14%; font-weight: 600; color: #ff6a5e; line-height: 1; }
  .dp-face .dp-comp { position: absolute; left: 50%; bottom: 9%; transform: translateX(-50%); }
  .dp-face.circular .dp-comp { bottom: 12%; }
  .dp-face.corner .dp-comp { left: 3%; top: 3%; bottom: auto; transform: none; }
  .dp-face.corner b { top: 46%; } .dp-face.corner small { top: 38%; }
  .dp-face.inline .dp-comp { bottom: auto; top: 13%; } .dp-face.inline b { top: 34%; } .dp-face.inline small { top: 68%; }
  .dp-lock { display: flex; flex-direction: column; align-items: center; gap: 4%; padding-top: 6%; box-sizing: border-box; color: #fff; font-family: "SF Pro", system-ui, sans-serif; line-height: 1; }
  .dp-lock b { font-weight: 600; } .dp-lock small { font-weight: 550; opacity: .85; }
  .dp-homescreen { display: grid; grid-template-columns: repeat(4, 1fr); align-content: start; box-sizing: border-box; }
  .dp.pad .dp-homescreen { grid-template-columns: repeat(8, 1fr); }
  .dp-homescreen i { aspect-ratio: 1; border-radius: 24%; background: rgb(255 255 255 / .1); }
  .dp-widget { grid-column: 1 / -1; display: grid; place-items: center; }
  .dp-homescreen.control .dp-widget { grid-column: span 2; }
  .dp-homescreen.control i { border-radius: 50%; }
`;
