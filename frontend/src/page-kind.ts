// The kinds of page there are, and which device may hold which.
//
// A device is a watch or a phone (`DeviceKind` in version.ts, `LinkDevice.kind`),
// and an iPad is a phone whose row says `form: "ipad"`: it runs the iPhone app,
// pairs, syncs and keeps settings as one. A page has a kind of its own, and there
// are three: an iPad holds iPad pages, one page over its whole screen, and iPhone
// pages, which stand side by side on it. So "what may go on this device" is asked
// here, and never with `device.kind === page.kind`.
//
// The tiles of an iPad page are an iPhone's: their looks, sizes and parts. Only
// the grid is wider (`columnsOf`) and the screen another. So a table of tiles is
// always read with `drawnAs(kind)`, and a grid with `pageColumns(page)`.
//
// Plan: app repo docs/ipad_plan_2026-12.md, sections 2 and 3.

/** The kind of a page, in the server's words. An Android phone holds `iphone`
 * pages, a Wear OS watch `watch` pages. */
export type PageKind = "watch" | "iphone" | "ipad";

/** What a tile is drawn as: tiles know two devices. */
export type DrawnKind = "watch" | "iphone";

/** The kinds as the lists and choices show them. */
export const ALL_PAGE_KINDS: readonly PageKind[] = ["iphone", "ipad", "watch"];

/** The part of a device this file reads: an owner row or a `LinkDevice`. */
export interface PageDeviceLike {
  kind: "watch" | "iphone";
  /** `ipad` on an iPad; anything else reads as a phone. */
  form?: string | null;
}

/** How many columns a watch's and an iPhone's page have, and an iPad's as it
 * lies on its side, the one way its page is stored. */
export const PHONE_COLUMNS = 12;
export const PAD_COLUMNS = 36;
/** How every new page of an iPad is drawn until somebody says otherwise: it
 * fits the screen, and has the large space between its tiles (`PAD_LOOK` in
 * `library.py`). */
export const PAD_LOOK = { fitToScreen: true, tileGap: "large" } as const;
/** An iPad page held upright, for the picture of it (`pad-turn.ts`). */
export const PAD_COLUMNS_UPRIGHT = 24;

/** A stored or sent kind, or undefined for one this panel does not know. */
export function pageKindFrom(value: unknown): PageKind | undefined {
  return value === "watch" || value === "iphone" || value === "ipad" ? value : undefined;
}

/** Whether a device is an iPad. */
export function isPad(device: PageDeviceLike | undefined): boolean {
  return device?.kind === "iphone" && device.form === "ipad";
}

/** The kinds of page a device may hold, the one that fills it first. */
export function pageKindsOf(device: PageDeviceLike): readonly PageKind[] {
  if (device.kind === "watch") return ["watch"];
  return isPad(device) ? ["ipad", "iphone"] : ["iphone"];
}

/** Whether a page of `kind` may be on `device`. */
export function holdsKind(device: PageDeviceLike, kind: PageKind): boolean {
  return pageKindsOf(device).includes(kind);
}

/** The kind of page a device is for: the one that fills its screen. */
export function ownPageKind(device: PageDeviceLike): PageKind {
  return pageKindsOf(device)[0]!;
}

/** The kinds of page a home can use, in the lists' order. */
export function homePageKinds(devices: readonly PageDeviceLike[]): PageKind[] {
  return ALL_PAGE_KINDS.filter((kind) => devices.some((d) => holdsKind(d, kind)));
}

/** Which of `kinds`, pages made together, a device gets: the one that fills it
 * where there is one. */
export function pageKindFor(device: PageDeviceLike, kinds: readonly PageKind[]): PageKind | undefined {
  return pageKindsOf(device).find((kind) => kinds.includes(kind));
}

/** The device whose tiles a page of this kind draws. */
export function drawnAs(kind: PageKind): DrawnKind {
  return kind === "watch" ? "watch" : "iphone";
}

/** How many columns a page of this kind is stored in. */
export function columnsOf(kind: PageKind): number {
  return kind === "ipad" ? PAD_COLUMNS : PHONE_COLUMNS;
}

/** The page key that says how many columns it has, on an iPad page alone. Home
 * Assistant writes it from the page's kind and no edit changes it. */
export const COLUMNS_KEY = "columns";

/** How many columns a page has: what it says itself. Only an iPad page says
 * any, and only the picture of one held upright (`pad-turn.ts`) says 24. */
export function pageColumns(page: Readonly<Record<string, unknown>> | undefined): number {
  const own = page?.[COLUMNS_KEY];
  return own === PAD_COLUMNS || own === PAD_COLUMNS_UPRIGHT ? own : PHONE_COLUMNS;
}

/** Whether the page says it is an iPad's (`columns`). */
export function isPadPage(page: Readonly<Record<string, unknown>> | undefined): boolean {
  return pageColumns(page) !== PHONE_COLUMNS;
}

/** The most a tile of an iPad page is scaled, about what the widest iPhone page
 * has: a larger cell gives a tile more room, not bigger letters. */
export const PAD_MOST_ZOOM = 1.95;

/** The most the tiles of a page are scaled (`oneLookZoomFactor`). */
export function pageZoomCap(page: Readonly<Record<string, unknown>> | undefined): number {
  return isPadPage(page) ? PAD_MOST_ZOOM : Number.POSITIVE_INFINITY;
}

/** `page` with the columns of `kind`: itself when it has them. */
export function withKindColumns<P extends Readonly<Record<string, unknown>>>(page: P, kind: PageKind): P {
  if (kind === "ipad") return page[COLUMNS_KEY] === PAD_COLUMNS ? page : { ...page, [COLUMNS_KEY]: PAD_COLUMNS };
  if (!Object.hasOwn(page, COLUMNS_KEY)) return page;
  const { [COLUMNS_KEY]: _columns, ...rest } = page;
  return rest as unknown as P;
}

/** `an iPhone`, `an iPad`, `a watch`, `a phone`. */
export function withArticle(word: string): string {
  return `${/^i[A-Z]/.test(word) || /^[aeiou]/i.test(word) ? "an" : "a"} ${word}`;
}

/** The mark of a kind of page, or of a device (`ownPageKind`). */
export function kindIcon(kind: PageKind): "watch" | "phone" | "ipad" {
  return kind === "watch" ? "watch" : kind === "ipad" ? "ipad" : "phone";
}

/** The mark of a device: an iPad's own, a watch or a phone. */
export function deviceIcon(device: PageDeviceLike): "watch" | "phone" | "ipad" {
  return kindIcon(ownPageKind(device));
}

/** A word at the start of a line: "Watch", and "iPad" as it is written. */
export function atStart(word: string): string {
  return /^i[A-Z]/.test(word) ? word : word.charAt(0).toUpperCase() + word.slice(1);
}

// ── whether this Home Assistant keeps iPad pages ─────────────────────────────

/** What the owners reply lists when it does. Without it the panel shows nothing
 * of the iPad: `linkDevicesOf` then names no device one. */
const IPAD_PAGES_CAPABILITY = "ipad_pages";
let ipadPages = false;

/** Note what an owners reply says. Called with each of them. */
export function noteIpadPages(capabilities: readonly string[] | undefined): void {
  ipadPages = capabilities?.includes(IPAD_PAGES_CAPABILITY) ?? false;
}

/** Whether this Home Assistant keeps iPad pages. */
export function ipadPagesHere(): boolean {
  return ipadPages;
}

/** What every write of a page says to a Home Assistant that keeps iPad pages:
 * this panel knows them. The write of an iPad page without it, from a tab open
 * since before, is refused there. An older Home Assistant takes no such key. */
export function knowsIpad(): { knows_ipad?: true } {
  return ipadPages ? { knows_ipad: true } : {};
}
