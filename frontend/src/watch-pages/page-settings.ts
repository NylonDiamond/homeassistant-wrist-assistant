// The selected page's styling, drawn in the inspector's Look card while no
// tile is selected: the theme pictures with its role colors and the Solid or
// Gradient switch, the background decoration (one at a time, as the phone's
// Page task), the page title, and Reset (part 3d). How the page shows in the
// page switcher is its own card in the page editor (`switcher-settings.ts`),
// since a device's Menus screen, where it used to be, is gone (plan step 4).
//
// `<wa-page-editor>` draws the card through `renderPageLookCard`, which holds
// each section's body (`renderPageSettingBody`) under its heading and ends
// with Reset page (`renderPageReset`). The fields are the tile settings' own
// (`tile-settings.ts`), under a scope of the page so their typed text and
// refusals never mix with a tile's. Every edit goes through the setters of
// `page-settings-model.ts` and reads the document at the moment it commits.
//
// Plan: app repo docs/pages_in_home_assistant_step3.md ("3d build contract").

import { css, html, nothing, type TemplateResult } from "lit";
import { checkField, segField, sliderField, symbolField, symbolNameSet } from "../editors.js";
import { SECTION_COLOR } from "../kinds.js";
import { type TileSettingsHost, type WatchPagesEditorHost, extendHost, hostDevice, hostDeviceNoun } from "./editor-host.js";
import { type FoldId } from "./fold-memory.js";
import { type WatchPage, type WatchPageTile, type WatchPagesDocument, isHiddenWatchPage } from "./model.js";
import { findWatchPage } from "./edit.js";
import {
  type WatchPageDecoration,
  type WatchPageDecorationMemory,
  resetWatchPage,
  selectWatchPageDecoration,
  setWatchPageBackgroundColor,
  watchPageHasPlainBlack,
  setWatchPageColorMode,
  setWatchPageBrightness,
  setWatchPageFullScreen,
  setWatchPageGradientColors,
  setWatchPageImage,
  setWatchPageImageBlur,
  setWatchPageImageFit,
  setWatchPageImageOpacity,
  setWatchPageOverlay,
  setWatchPageOverlayColor,
  setWatchPageOverlayIntensity,
  setWatchPageOverlaySize,
  setWatchPageOverlaySpeed,
  setWatchPagePattern,
  setWatchPagePatternColor,
  setWatchPagePatternOpacity,
  setWatchPagePatternScale,
  setWatchPageTheme,
  setWatchPageTitleColor,
  setWatchPageTitleIcon,
  setWatchPageTitleSize,
  setWatchPageTitleStyle,
  watchPageDecoration,
  watchPageDecorationMemory,
  watchPageModified,
  watchPageReadsOtherThanDefault,
  watchPageSettings,
  watchPageSwatchTheme,
  watchPageThemes,
} from "./page-settings-model.js";
import { pagePhotoIdsInUse, samePagePhotoId } from "./page-photo.js";
import type { PagePhotoStore } from "./page-photo-store.js";
import { commit, dropStaleTyping, linkButton, resetButton, stylingEnumField, typed, typingField } from "./tile-settings.js";
import { colorPickerView } from "./color-picker.js";
import { DRESS_KEY } from "./live/dress/list.js";
import { renderPageStyle, styleName } from "./style-cards.js";
import {
  sameWatchColor,
  watchColorEnds,
  watchColorModeChoice,
  watchColorRefusal,
  watchCustomBoxColor,
} from "./tile-settings-options.js";
import { watchStorageIconName } from "./tile-settings-model.js";
import { watchGradientOf, watchThemeDisplayName } from "./tile-new.js";
import {
  watchPageRoleSwatches,
  watchPatternSwatches,
  watchStylingChoices,
  watchStylingLabel,
  watchStylingReset,
  watchStylingSlider,
  watchStylingTheme,
  watchTitleSwatches,
} from "./tile-styling.js";

const KEY = "page-settings";

/** This module's sections, each a heading of the Look card. */
export type WatchPageSettingSection = "style" | "theme" | "background" | "title";

/** The page's own sections: the inspector's On the watch card (Page), then
 * this module's. */
export type WatchPageSection = "page" | WatchPageSettingSection;

/** Each section's full name: its heading in the Look card. */
export const WATCH_PAGE_SECTION_TITLES: Readonly<Record<WatchPageSection, string>> = {
  page: "Page",
  style: "Style",
  theme: "Theme",
  background: "Background",
  title: "Page title",
};

/** The Look card's sections, in the order drawn. */
const LOOK_SECTIONS: readonly WatchPageSettingSection[] = ["style", "theme", "background", "title"];

/** The breadcrumb chip's color for the page itself, the complication's in
 * the complication editor. */
export const WATCH_PAGE_CHIP_COLOR = SECTION_COLOR.complication;

/**
 * Whether a page section holds a value of the page's own, which its card or
 * heading marks with the changed dot: Page while the page is hidden on the watch;
 * Style while it has one; Theme while one of its keys reads other than its absence would (a theme
 * other than the watch's fallback, gradient colors on); Background and Page
 * title
 * while Reset Page would change one of their keys, as its own Reset is
 * shown for (an absent background brightness reads 0 where the phone's
 * default is 0.6, so absence is no measure there).
 */
export function watchPageSectionChanged(page: WatchPage, section: WatchPageSection): boolean {
  const resetChanges = (prefix: string): boolean =>
    Object.entries(watchStylingReset("page")).some(([key, value]) => {
      if (!key.startsWith(prefix) || !Object.hasOwn(page, key)) return false;
      return value === null || JSON.stringify(page[key]) !== JSON.stringify(value);
    });
  switch (section) {
    case "page":
      return isHiddenWatchPage(page);
    case "style":
      return page[DRESS_KEY] !== undefined;
    case "theme":
      return watchPageReadsOtherThanDefault(page, ["themeOverride", "useGradientColors"], (p) => {
        const s = watchPageSettings(p);
        return [s.theme, s.gradient];
      });
    case "background":
      return resetChanges("background");
    case "title":
      return resetChanges("pageTitle");
  }
}

/** The decorations a person can pick here, in the phone's order. */
const DECORATION_CHOICES: readonly [WatchPageDecoration, string][] = [
  ["none", "None"],
  ["image", "Image"],
  ["color", "Color"],
  ["pattern", "Pattern"],
  ["animation", "Animation"],
];

const NO_TILE: WatchPageTile = Object.freeze({}) as WatchPageTile;

/** The host the shared fields take: the page stands in for the tile, so
 * every key of a field is the page's own. */
function scoped(host: WatchPagesEditorHost): TileSettingsHost {
  return extendHost(host, { tileId: () => `page-${host.pageId}`, tile: () => NO_TILE });
}

/**
 * One section's body for `host.page`, as the Look card holds it under its
 * heading: a fieldset that switches every control off while a save is out.
 * Typed text left over from a field no longer drawn is dropped first, as
 * every draw of the page's fields does.
 */
export function renderPageSettingBody(host: WatchPagesEditorHost, section: WatchPageSettingSection): TemplateResult {
  const sh = scoped(host);
  dropStaleTyping(sh);
  return html`<fieldset class="ts-body" id=${`ps-body-${section}`} ?disabled=${host.busy} aria-label=${WATCH_PAGE_SECTION_TITLES[section]}>${body(sh, section)}</fieldset>`;
}

/** Reset page while it would change something, else nothing: the
 * background and title back as the phone's reset puts them. */
export function renderPageReset(host: WatchPagesEditorHost): TemplateResult | typeof nothing {
  if (!watchPageModified(host.document, host.pageId)) return nothing;
  const sh = scoped(host);
  return html`<span class="ps-reset">${resetButton("Reset page", "The background and title back to their defaults, the photo removed. The theme stays.", () =>
    commit(sh, "reset", (d) => resetWatchPage(d, host.pageId)))}</span>`;
}

/** What a section is set to now, in a word or two: the folded Look card's
 * summary. */
export function pageSettingSummary(page: WatchPage, section: WatchPageSettingSection): string {
  const s = watchPageSettings(page);
  switch (section) {
    case "style":
      return styleName(page[DRESS_KEY]);
    case "theme":
      return `${watchThemeDisplayName(s.theme)}${s.gradient ? ", gradient" : ""}`;
    case "background":
      return DECORATION_CHOICES.find(([d]) => d === s.decoration)?.[1] ?? "";
    case "title":
      return s.titleStyle === "none" ? "Hidden" : watchStylingLabel("pageTitleDisplayStyle", s.titleStyle);
  }
}

/** A theme's picture (`.ps-theme-pic`): its first three role colors on its
 * page background, as the custom properties the picture reads. */
export function watchPageThemeSwatch(theme: string): string {
  const r = watchStylingTheme(theme)?.roles ?? {};
  const swatches = watchPageRoleSwatches();
  const a = r[swatches[0]?.role ?? ""] ?? "#888888";
  const b = r[swatches[1]?.role ?? ""] ?? a;
  const c = r[swatches[2]?.role ?? ""] ?? a;
  const ground = watchStylingTheme(theme)?.pageDefaultBackground ?? "#000000";
  return `--ps-a:${a};--ps-b:${b};--ps-c:${c};--ps-g:${ground}`;
}

/** The page editor's On the watch card's fold, kept beside the Look card's. */
export const PAGE_WATCH_FOLD: FoldId = Object.freeze({ module: KEY, section: "watch" });
/** The In the page switcher card's fold (`switcher-settings.ts`'s rows). */
export const PAGE_SWITCHER_FOLD: FoldId = Object.freeze({ module: KEY, section: "switcher" });
/** The one editor's On each device card's fold (`library/on-each-device.ts`). */
export const PAGE_DEVICES_FOLD: FoldId = Object.freeze({ module: KEY, section: "devices" });
/** A map page's Map card's fold (`map-page.ts`): its tile's floor, room and
 * look. */
export const PAGE_MAP_FOLD: FoldId = Object.freeze({ module: KEY, section: "map" });

/**
 * The inspector's Look card for `host.page`, in the Look hue: Theme,
 * Background and Page title, each under a heading with the changed dot while
 * it holds a value of the page's own, then Reset page while it would change
 * something. Folded, it says the three in a line.
 */
export function renderPageLookCard(host: WatchPagesEditorHost): TemplateResult {
  const page = host.page;
  const changed = LOOK_SECTIONS.filter((section) => watchPageSectionChanged(page, section));
  return html`<section class="ts-grp ts-look pe-pg-card ps-look" data-group="look" data-sec=${`${KEY}:look`} style=${`--wa-sec:${SECTION_COLOR.look}`}>
    <div class="ts-grp-h"><h4 class="ts-grp-t">Look</h4>${changed.length === 0 ? nothing
      : html`<span class="ts-grp-n"><i aria-hidden="true"></i>${changed.length} changed</span>`}</div>
    <div class="sec-b ps-look-b">
      ${LOOK_SECTIONS.map((section) => html`<div class="ps-part" data-section=${section}>
        <div class="ts-sub-h ps-sub-h" data-section=${section}><span>${WATCH_PAGE_SECTION_TITLES[section]}</span>${changed.includes(section)
          ? html`<span class="ps-sub-dot" aria-label="Changed"></span>` : nothing}</div>
        ${renderPageSettingBody(host, section)}</div>`)}
      ${renderPageReset(host)}
    </div>
  </section>`;
}

/** What a plain card of the page's view is made of. */
export interface PageCardOptions {
  title: string;
  /** Written to `data-group`: the card's hue (`watch`, `switcher`). */
  group: string;
  /** Written to `data-sec`. */
  id?: string;
  /** The changed mark at the right of the heading. */
  dot?: boolean;
}

/**
 * A card of the page's view that never folds, in the tile inspector's look
 * (`.ts-grp`): a heading band with the card's mark, then the body. The page's
 * view shows its settings whole, as a tile's does.
 */
export function pageCard(o: PageCardOptions, body: TemplateResult): TemplateResult {
  return html`<section class="ts-grp pe-pg-card" data-group=${o.group} data-sec=${o.id ?? nothing}>
    <div class="ts-grp-h"><h4 class="ts-grp-t">${o.title}</h4>${o.dot === true ? html`<span class="ts-grp-n"><i aria-hidden="true"></i>changed</span>` : nothing}</div>
    <div class="sec-b pe-pg-b">${body}</div>
  </section>`;
}

/** The color the page's view is lit in: the first color of the page's theme
 * (`--ts-tile`, as a tile's own color lights its inspector). */
export function pageLookTint(page: WatchPage): string | undefined {
  const roles = watchStylingTheme(watchPageSettings(page).theme)?.roles ?? {};
  const first = watchPageRoleSwatches()[0]?.role;
  const color = first === undefined ? undefined : roles[first];
  return typeof color === "string" && color !== "" ? color : undefined;
}

function body(sh: TileSettingsHost, section: WatchPageSettingSection): TemplateResult {
  switch (section) {
    case "style":
      return renderPageStyle(sh, watchPageDecoration(sh.page) === "none");
    case "theme":
      return renderTheme(sh);
    case "background":
      return renderBackground(sh);
    case "title":
      return renderTitle(sh);
  }
}

// ── a page tried under the pointer ───────────────────────────────────────

/** The page a theme under the pointer would leave, which the stage draws in
 * place of the stored one. Kept in `uiState` only: no undo step, no save. */
const PAGE_TRY_KEY = `${KEY}:try`;

interface TriedPage {
  document: WatchPagesDocument;
  pageId: string;
  page: WatchPage;
  label: string;
}

function triedPageOf(uiState: Map<string, unknown>, document: WatchPagesDocument | undefined, pageId: string | undefined): TriedPage | undefined {
  const t = uiState.get(PAGE_TRY_KEY) as TriedPage | undefined;
  return t !== undefined && t.document === document && pageId !== undefined && t.pageId.toUpperCase() === pageId.toUpperCase() ? t : undefined;
}

/** The page the stage draws while a theme is pointed at, else undefined. */
export function watchTriedPage(uiState: Map<string, unknown>, document: WatchPagesDocument | undefined, pageId: string | undefined): WatchPage | undefined {
  return triedPageOf(uiState, document, pageId)?.page;
}

/** What the stage's pill names while a page try is on ("Theme: Forest"). */
export function watchPageTryLabel(uiState: Map<string, unknown>, document: WatchPagesDocument | undefined, pageId: string | undefined): string | undefined {
  return triedPageOf(uiState, document, pageId)?.label;
}

/** What a try needs of its host. */
type TryHost = Pick<WatchPagesEditorHost, "uiState" | "document" | "pageId" | "requestUpdate">;

/** Draw the page as `edit` would leave it, named `label` on the stage's pill. */
export function tryPageEdit(sh: TryHost, edit: (d: WatchPagesDocument) => WatchPagesDocument, label: string): void {
  const was = triedPageOf(sh.uiState, sh.document, sh.pageId);
  if (was?.label === label) return;
  const page = findWatchPage(edit(sh.document), sh.pageId);
  if (page === undefined) return;
  sh.uiState.set(PAGE_TRY_KEY, { document: sh.document, pageId: sh.pageId, page, label } satisfies TriedPage);
  sh.requestUpdate();
}

export function endPageTry(sh: TryHost): void {
  if (sh.uiState.delete(PAGE_TRY_KEY)) sh.requestUpdate();
}

// ── theme ────────────────────────────────────────────────────────────────

function renderTheme(sh: TileSettingsHost): TemplateResult {
  const s = watchPageSettings(sh.page);
  const roles = watchStylingTheme(s.theme)?.roles ?? {};
  return html`
    <div class="ps-themes" role="radiogroup" aria-label="Page theme"
      @pointerleave=${() => endPageTry(sh)}
      @focusout=${(e: FocusEvent) => { const to = e.relatedTarget; if (!(to instanceof Node && (e.currentTarget as HTMLElement).contains(to))) endPageTry(sh); }}>
      ${watchPageThemes().map((theme) => {
        const on = theme === s.theme;
        const name = watchThemeDisplayName(theme);
        // Pointing at a theme draws the page in it on the stage.
        const tryIt = () => { if (on) endPageTry(sh); else tryPageEdit(sh, (d) => setWatchPageTheme(d, sh.pageId, theme), `Theme: ${name}`); };
        return html`<button type="button" role="radio" class="ps-theme ${on ? "on" : ""}" aria-checked=${on ? "true" : "false"} title=${name}
          style=${watchPageThemeSwatch(theme)} @pointerenter=${tryIt} @focus=${tryIt}
          @click=${() => { endPageTry(sh); commit(sh, "theme", (d) => setWatchPageTheme(d, sh.pageId, theme)); }}>
          <span class="ps-theme-pic" aria-hidden="true"><i></i><i></i><i></i></span><span class="ps-theme-nm">${name}</span></button>`;
      })}
    </div>
    <div class="ps-roles" role="list" aria-label="The theme's colors">
      <span class="ps-cap">This theme colors</span>
      ${watchPageRoleSwatches().map(({ role, label }) => html`<span class="ps-role" role="listitem" title=${`${label}: ${roles[role] ?? ""}`}>
        <i class="ps-role-sw" style=${`background:${roles[role] ?? "transparent"}`}></i><span>${label}</span></span>`)}
    </div>
    ${segField("Colors", s.gradient ? "gradient" : "solid", [["solid", "Solid"], ["gradient", "Gradient"]] as ["solid" | "gradient", string][], (v) =>
      commit(sh, "gradient", (d) => setWatchPageGradientColors(d, sh.pageId, v === "gradient")))}
    <div class="hint ts-under">A theme change recolors the tiles in theme colors. Gradient rewrites every tile's color.</div>`;
}

// ── background ───────────────────────────────────────────────────────────

interface ShownDecoration {
  segment: WatchPageDecoration;
  /** The page's own decoration when the segment was picked: once the page
   * says otherwise (an undo, a merge), the pick no longer holds. */
  derived: WatchPageDecoration;
}

function shownDecoration(sh: TileSettingsHost): WatchPageDecoration {
  const derived = watchPageDecoration(sh.page);
  const stored = sh.uiState.get(`${KEY}:segment:${sh.pageId.toUpperCase()}`) as ShownDecoration | undefined;
  return stored !== undefined && stored.derived === derived ? stored.segment : derived;
}

function pickDecoration(sh: TileSettingsHost, to: WatchPageDecoration): void {
  const memoryKey = `${KEY}:memory:${sh.pageId.toUpperCase()}`;
  const segmentKey = `${KEY}:segment:${sh.pageId.toUpperCase()}`;
  const from = shownDecoration(sh);
  if (from === to) return;
  const kept = sh.uiState.get(memoryKey) as WatchPageDecorationMemory | undefined;
  let memory = kept ?? watchPageDecorationMemory(sh.page);
  commit(sh, "decoration", (d) => {
    const result = selectWatchPageDecoration(d, sh.pageId, to, { from, memory });
    memory = result.memory ?? memory;
    return result.document;
  });
  sh.uiState.set(memoryKey, memory);
  // The page's own decoration after the edit, read live.
  sh.uiState.set(segmentKey, { segment: to, derived: watchPageDecoration(sh.page) } satisfies ShownDecoration);
  sh.requestUpdate();
}

/** What a Page task palette needs: its color, read when an edit is made
 * (two edits in one task must not start from the color drawn), its swatches
 * and its setter. */
export interface PagePaletteSource {
  color: () => string | undefined;
  swatches: readonly string[];
  write: (document: WatchPagesDocument, value: string) => WatchPagesDocument;
  /** The palette's key, whose stored color the Solid or Gradient circle
   * rewrites; without one the circle writes the color in the other form
   * itself. */
  modeKey?: "backgroundColor" | "pageTitleTextColor";
}

/**
 * The edits of a Page task palette, each reading the color when it is made.
 * `gradient()` is whether the swatches show their gradient form, as they do
 * on a rainbow (the last of them). Solid or Gradient rewrites a stored color
 * in that form; with none stored it only turns the swatches, and so it does
 * on the background's OLED black, which the phone leaves black while the
 * swatches turn. On a rainbow Solid writes the first swatch and Gradient
 * leaves it.
 */
export function pagePaletteActions(sh: TileSettingsHost, setting: string, source: PagePaletteSource) {
  const formKey = `${KEY}:form:${sh.pageId.toUpperCase()}:${setting}`;
  /** The stored color's form, or none when it has no form of its own. */
  const storedForm = (color: string | undefined): "solid" | "gradient" | "rainbow" | "none" => {
    if (source.modeKey === "backgroundColor" && sameWatchColor(color, "#000000")) return "none";
    return watchColorModeChoice(color);
  };
  const gradient = (): boolean => {
    const stored = storedForm(source.color());
    if (stored === "gradient" || stored === "rainbow") return true;
    if (stored === "solid") return false;
    const chosen = sh.uiState.get(formKey);
    return chosen === "gradient" || (chosen === undefined && watchPageSettings(sh.page).gradient);
  };
  const write = (value: string, typing = false) => commit(sh, setting, (d) => source.write(d, value), { typing });
  const pickMode = (next: "solid" | "gradient"): void => {
    sh.uiState.set(formKey, next);
    const now = source.color();
    const stored = storedForm(now);
    if (stored === "rainbow") {
      const first = source.swatches[0];
      if (next === "solid" && first !== undefined) write(first);
    } else if ((stored === "solid" || stored === "gradient") && stored !== next && now !== undefined) {
      commit(sh, setting, (d) => (source.modeKey !== undefined
        ? setWatchPageColorMode(d, sh.pageId, source.modeKey, next)
        : source.write(d, next === "gradient" ? watchGradientOf(now) : (watchColorEnds(now)?.from ?? now))));
    }
    sh.requestUpdate();
  };
  const custom = (value: string | undefined): void => {
    const reason = watchColorRefusal(value, hostDevice(sh));
    if (reason !== undefined || value === undefined) return commit(sh, setting, (d) => d, { reason: reason ?? "Pick a color." });
    write(gradient() ? watchGradientOf(value) : value, true);
  };
  const shown = (): "solid" | "gradient" => (gradient() ? "gradient" : "solid");
  return { gradient, shown, pickMode, custom, swatch: (value: string) => write(value) };
}

/**
 * A color of the Page task: Solid or Gradient, the given swatches in that
 * form with Rainbow last of the gradients where the phone offers it, and a
 * custom color.
 */
function pagePalette(sh: TileSettingsHost, setting: string, opts: PagePaletteSource & { label: string; rainbow?: boolean }): TemplateResult {
  const act = pagePaletteActions(sh, setting, opts);
  const color = opts.color();
  const swatches = act.gradient() ? opts.swatches.map((h) => watchGradientOf(h)) : [...opts.swatches];
  // The cards' one picker (`colorPickerView`), with no Default: each key
  // here always draws a color of the theme's when it holds none.
  return colorPickerView({
    label: opts.label,
    color,
    swatches,
    swatchesLabel: opts.label,
    pickSwatch: act.swatch,
    form: { shown: act.shown(), forms: ["solid", "gradient"], pick: act.pickMode },
    ...(opts.rainbow === true ? { rainbow: {} } : {}),
    custom: { shown: typed(sh, setting) ?? watchCustomBoxColor(color), pick: act.custom },
    wrap: (body) => typingField(sh, setting, body),
  });
}

/** A Page task slider; a drag or a run of typing is one undo step. */
function pageSlider(
  sh: TileSettingsHost,
  setting: string,
  label: string,
  sliderName: string,
  value: number,
  set: (document: WatchPagesDocument, pageId: string, value: number) => WatchPagesDocument,
  def: number,
  percent: boolean | ((v: number) => string) = false,
): TemplateResult {
  const spec = watchStylingSlider(sliderName);
  const format = percent === true ? (v: number) => `${Math.round(v * 100)}%` : percent === false ? undefined : percent;
  return typingField(sh, setting, sliderField(label, value, (v) => commit(sh, setting, (d) => set(d, sh.pageId, v), { typing: true }), {
    min: spec.min,
    max: spec.max,
    step: spec.step,
    def,
    ...(format === undefined ? {} : { format }),
  }), value);
}

function renderBackground(sh: TileSettingsHost): TemplateResult {
  const s = watchPageSettings(sh.page);
  const segment = shownDecoration(sh);
  const theme = watchStylingTheme(watchPageSwatchTheme(sh.page));
  return html`
    ${segField("Decoration", segment, DECORATION_CHOICES as [WatchPageDecoration, string][], (v) => pickDecoration(sh, v))}
    <div class="hint ts-under">One at a time. Each one keeps its settings while this page is open.</div>
    ${segment === "image" ? renderImage(sh) : nothing}
    ${segment === "color" ? html`
      <div class="ts-after">
        <button type="button" class="pe-chip ${watchPageHasPlainBlack(sh.page) ? "on" : ""}"
          title=${`Pure black, best for the ${hostDeviceNoun(sh)}'s battery`} @click=${() => commit(sh, "bgColor", (d) => setWatchPageBackgroundColor(d, sh.pageId, "#000000"))}>OLED black</button>
      </div>
      ${pagePalette(sh, "bgColor", {
        label: "Background color",
        color: () => watchPageSettings(sh.page).backgroundColor,
        swatches: theme?.backgroundSwatchHexes ?? [],
        write: (d, v) => setWatchPageBackgroundColor(d, sh.pageId, v),
        modeKey: "backgroundColor",
      })}
      ${s.backgroundColor === undefined ? html`<div class="hint ts-under">None set: the theme's own background.</div>` : nothing}
      ${pageSlider(sh, "brightness", "Brightness", "backgroundBrightness", s.brightness, setWatchPageBrightness, 0.6, true)}` : nothing}
    ${segment === "pattern" ? html`
      ${stylingEnumField("Pattern", "backgroundPattern", s.pattern, (v) => commit(sh, "pattern", (d) => setWatchPagePattern(d, sh.pageId, v)))}
      ${s.pattern === "none" ? nothing : html`
        ${pageSlider(sh, "patternOpacity", "Opacity", "backgroundPatternOpacity", s.patternOpacity, setWatchPagePatternOpacity, 0.5, true)}
        ${pageSlider(sh, "patternScale", "Size", "backgroundPatternScale", s.patternScale, setWatchPagePatternScale, 1)}
        ${pagePalette(sh, "patternColor", {
          label: "Pattern color",
          color: () => watchPageSettings(sh.page).patternColor,
          swatches: watchPatternSwatches(),
          write: (d, v) => setWatchPagePatternColor(d, sh.pageId, v),
        })}`}` : nothing}
    ${segment === "animation" ? html`
      ${stylingEnumField("Animation", "backgroundOverlay", s.overlay, (v) => commit(sh, "overlay", (d) => setWatchPageOverlay(d, sh.pageId, v)))}
      ${s.overlay === "none" ? nothing : html`
        ${pageSlider(sh, "overlaySpeed", "Speed", "backgroundOverlaySpeed", s.overlaySpeed, setWatchPageOverlaySpeed, 1)}
        ${pageSlider(sh, "overlayIntensity", "Intensity", "backgroundOverlayIntensity", s.overlayIntensity, setWatchPageOverlayIntensity, 0.5)}
        ${pageSlider(sh, "overlaySize", "Size", "backgroundOverlaySize", s.overlaySize, setWatchPageOverlaySize, 1)}
        ${pagePalette(sh, "overlayColor", {
          label: "Animation color",
          color: () => watchPageSettings(sh.page).overlayColor,
          swatches: watchPatternSwatches(),
          rainbow: true,
          write: (d, v) => setWatchPageOverlayColor(d, sh.pageId, v),
        })}`}` : nothing}`;
}

// ── image ────────────────────────────────────────────────────────────────

/** Keep the Image segment shown after an edit that changes what the page's
 * own decoration reads (a photo picked or removed), as the phone's segment
 * stays where it was. */
function holdImageSegment(sh: TileSettingsHost): void {
  sh.uiState.set(`${KEY}:segment:${sh.pageId.toUpperCase()}`, { segment: "image", derived: watchPageDecoration(sh.page) } satisfies ShownDecoration);
  sh.requestUpdate();
}

function pickPhoto(sh: TileSettingsHost, id: string | undefined): void {
  commit(sh, "image", (d) => setWatchPageImage(d, sh.pageId, id));
  holdImageSegment(sh);
}

/** The id of the library photo whose delete is being asked about. */
const deleteAskKey = (sh: TileSettingsHost) => `${KEY}:photo-delete:${sh.pageId.toUpperCase()}`;

/** One photo to pick: its picture once the bytes are in, its name under
 * it, and for a library photo no page uses, a delete button. */
function photoButton(
  sh: TileSettingsHost,
  photos: PagePhotoStore,
  id: string,
  name: string,
  title: string,
  canDelete: boolean,
): TemplateResult {
  const on = samePagePhotoId(watchPageSettings(sh.page).imageId, id);
  const url = photos.url(id);
  const missing = photos.status(id) === "missing";
  return html`<span class="ps-photo-cell">
    <button type="button" role="radio" class="ps-photo ${on ? "on" : ""} ${url === undefined ? "empty" : ""}" aria-checked=${on ? "true" : "false"}
      aria-label=${name} title=${title} style=${url === undefined ? "" : `background-image:url(${JSON.stringify(url)})`}
      @click=${() => pickPhoto(sh, id)}>${missing ? html`<span class="ps-photo-gone">Missing</span>` : nothing}</button>
    <span class="ps-photo-name">${name}</span>
    ${canDelete ? html`<button type="button" class="ps-photo-del" title="Delete this photo from Home Assistant" aria-label=${`Delete ${name}`}
      ?disabled=${photos.deleting} @click=${() => { sh.uiState.set(deleteAskKey(sh), id); sh.requestUpdate(); }}>×</button>` : nothing}
  </span>`;
}

function addedWords(at: string): string {
  const date = new Date(at);
  return Number.isNaN(date.getTime()) ? "Your photo" : `Added ${date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}`;
}

async function uploadPhoto(sh: TileSettingsHost, photos: PagePhotoStore, input: HTMLInputElement): Promise<void> {
  const file = input.files?.[0];
  input.value = "";
  if (file === undefined) return;
  const id = await photos.upload(file);
  if (id !== undefined) pickPhoto(sh, id);
}

/**
 * The Image decoration: the built-in photos in the phone's order, then
 * "Your photos" (the library's backgrounds, newest first, a delete button
 * on each photo no page uses), then "Upload a photo". With a photo set: Opacity, Blur, Fit
 * and Remove, with the phone's ranges and defaults; a photo the store does
 * not have says so and can still be removed.
 */
function renderImage(sh: TileSettingsHost): TemplateResult {
  const s = watchPageSettings(sh.page);
  const photos = sh.photos;
  photos?.ensureList();
  const list = photos?.list;
  // A tile's icon photos are the Icon setting's, not a page's.
  const backgrounds = photos?.photosOf("background") ?? [];
  const inUse = pagePhotoIdsInUse(sh.document.pages);
  const asked = sh.uiState.get(deleteAskKey(sh)) as string | undefined;
  const askedImage = asked === undefined ? undefined : list?.images.find((image) => samePagePhotoId(image.id, asked));
  const missing = s.imageId !== undefined && photos?.status(s.imageId) === "missing";
  const fits = watchStylingChoices("backgroundImageFit").map((c) => [c.value, c.label] as [string, string]);
  const blurText = (v: number) => (Math.round(v * 10) / 10).toFixed(1);
  return html`
    ${photos === undefined || photos.listState === "none" ? html`<p class="hint warn">Photos need a newer version of the integration. A photo set before still shows here.</p>` : nothing}
    ${photos?.listState === "failed" ? html`<p class="hint warn">Home Assistant did not list its photos. ${linkButton("Try again", "Read the photo list again", () => void photos.refreshList())}</p>` : nothing}
    ${photos?.listState === "loading" ? html`<p class="hint keep">Loading photos…</p>` : nothing}
    ${photos !== undefined && list !== undefined ? html`
      <div class="ts-sub-h"><span>Built-in</span></div>
      <div class="ps-photos" role="radiogroup" aria-label="Built-in photos">
        ${list.presets.map((p) => photoButton(sh, photos, p.id, p.name, p.name, false))}
      </div>
      <div class="ts-sub-h"><span>Your photos</span></div>
      ${backgrounds.length === 0 ? html`<div class="hint keep ts-under">None yet.</div>` : html`
        <div class="ps-photos" role="radiogroup" aria-label="Your photos">
          ${backgrounds.map((image) => photoButton(sh, photos, image.id, "Photo", addedWords(image.added_at),
            image.used_by.length === 0 && !inUse.has(image.id.toUpperCase())))}
        </div>`}
      ${askedImage !== undefined ? html`<div class="ps-ask" role="alert">
        <span>Delete this photo from Home Assistant? This cannot be undone.</span>
        <button type="button" class="small danger" ?disabled=${photos.deleting} @click=${async () => {
          if (await photos.remove(askedImage.id)) sh.uiState.delete(deleteAskKey(sh));
          sh.requestUpdate();
        }}>Delete</button>
        <button type="button" class="small" @click=${() => { sh.uiState.delete(deleteAskKey(sh)); sh.requestUpdate(); }}>Keep</button>
      </div>` : nothing}
      <div class="ts-after">
        <label class="pe-chip ps-upload ${photos.uploading || sh.busy ? "off" : ""}" title="A JPEG, PNG or other picture this browser can open. It is made watch size first.">
          <input type="file" accept="image/*" ?disabled=${photos.uploading || sh.busy}
            @change=${(e: Event) => void uploadPhoto(sh, photos, e.target as HTMLInputElement)} />${photos.uploading ? "Uploading..." : "Upload a photo"}
        </label>
      </div>` : nothing}
    ${photos?.error !== undefined ? html`<p class="hint warn">${photos.error}</p>` : nothing}
    ${s.imageId === undefined ? (list !== undefined ? html`<div class="hint keep ts-under">No photo yet: pick one.</div>` : nothing) : html`
      ${missing ? html`<p class="hint warn">Photo missing. Home Assistant does not have it, so the ${hostDeviceNoun(sh)} shows none. Pick another or remove it.</p>` : nothing}
      ${pageSlider(sh, "imageOpacity", "Opacity", "backgroundImageOpacity", s.imageOpacity, setWatchPageImageOpacity, 1, true)}
      ${pageSlider(sh, "imageBlur", "Blur", "backgroundImageBlur", s.imageBlur, setWatchPageImageBlur, 0, blurText)}
      ${segField("Fit", s.imageFit, fits, (v) => commit(sh, "imageFit", (d) => setWatchPageImageFit(d, sh.pageId, v)))}
      <div class="ts-after">
        <button type="button" class="pe-chip" title="Take the photo off this page" @click=${() => pickPhoto(sh, undefined)}>Remove</button>
      </div>`}`;
}

// ── page title ───────────────────────────────────────────────────────────

/** The title color swatches: the fixed ones, then the first of the theme's
 * background swatches, each once (the table's `pageTitleSwatches`). */
export function watchPageTitleSwatches(theme: string): string[] {
  return watchStylingTheme(theme)?.pageTitleSwatches ?? watchTitleSwatches();
}

function renderTitle(sh: TileSettingsHost): TemplateResult {
  const s = watchPageSettings(sh.page);
  const setIcon = (name: string) => {
    const trimmed = name.trim();
    const names = sh.icons.names();
    const known = names === undefined ? undefined : symbolNameSet(names);
    const value = trimmed === "" ? "" : watchStorageIconName(trimmed, (symbol) => known?.has(symbol) === true);
    // A pick from the list is a step of its own.
    commit(sh, "titleIcon", (d) => setWatchPageTitleIcon(d, sh.pageId, value));
  };
  // Full screen draws no title, so its rows wait until it is off; what they
  // hold stays stored.
  if (s.fullScreen) {
    return html`
    <div class="hint warn">Full screen is on: the ${hostDeviceNoun(sh)} hides the title.</div>
    ${checkField("Full screen", s.fullScreen, (on) => commit(sh, "fullScreen", (d) => setWatchPageFullScreen(d, sh.pageId, on)), false)}
    <div class="hint ts-under">The tiles run up behind the clock, with no title.</div>`;
  }
  return html`
    ${stylingEnumField("Display", "pageTitleDisplayStyle", s.titleStyle, (v) => commit(sh, "titleStyle", (d) => setWatchPageTitleStyle(d, sh.pageId, v)))}
    ${s.titleStyle === "none" ? html`<div class="hint ts-under">The page's name above its tiles, hidden while this is None.</div>` : html`
      ${stylingEnumField("Size", "pageTitleTextSize", s.titleSize, (v) => commit(sh, "titleSize", (d) => setWatchPageTitleSize(d, sh.pageId, v)))}
      <div class="ts-chips" role="group" aria-label="Title icon">
        <button type="button" class="pe-chip ${s.titleIcon === "" ? "on" : ""}" aria-pressed=${s.titleIcon === "" ? "true" : "false"}
          @click=${() => commit(sh, "titleIcon", (d) => setWatchPageTitleIcon(d, sh.pageId, ""))}>No icon</button>
      </div>
      ${typingField(sh, "titleIcon", symbolField({ icons: sh.icons, symbols: sh.symbols, device: hostDevice(sh), platform: sh.platform }, typed(sh, "titleIcon") ?? s.titleIcon, setIcon, "pe:ps:title-icon",
        { clearable: false, emptyText: "No icon", tint: s.titleColor }))}
      ${pagePalette(sh, "titleColor", {
        label: "Text color",
        color: () => watchPageSettings(sh.page).titleColor,
        swatches: watchPageTitleSwatches(watchPageSwatchTheme(sh.page)),
        write: (d, v) => setWatchPageTitleColor(d, sh.pageId, v),
        modeKey: "pageTitleTextColor",
      })}
      ${s.titleColor === undefined ? html`<div class="hint ts-under">None set: the theme's title color.</div>` : nothing}`}
    ${checkField("Full screen", s.fullScreen, (on) => commit(sh, "fullScreen", (d) => setWatchPageFullScreen(d, sh.pageId, on)), false)}
    <div class="hint ts-under">The tiles run up behind the clock, with no title.</div>`;
}

/** This module's rules, after the tile settings' in the page editor's
 * sheet. */
export const pageSettingsStyles = css`
  /* A heading of the Look card (Theme, Background, Page title), with the
     changed dot in the card's hue while the section holds a value of its own. */
  .ps-sub-h { justify-content: flex-start; align-items: center; margin-top: 10px; }
  .ps-sub-h:first-child { margin-top: 2px; }
  /* The Look card's parts: one under the other, a hair line between them.
     With room, the theme stands at the left and the background and the
     title at the right, so the card comes out near square. */
  .ps-look-b { display: grid; grid-template-columns: minmax(0, 1fr); min-width: 0; padding: 0; }
  .ps-part { min-width: 0; padding: 2px 4px 12px; }
  .ps-part + .ps-part { border-top: 1px solid var(--wa-line); padding-top: 4px; }
  .ps-part > .ps-sub-h { font-size: 12.5px; font-weight: 600; color: var(--wa-ink); }
  .ps-look-b > .ps-reset { padding: 2px 4px 6px; }
  @container look (min-width: 860px) {
    .ps-look-b { grid-template-columns: repeat(2, minmax(0, 1fr)); grid-template-rows: auto 1fr; }
    .ps-part[data-section="theme"] { grid-column: 1; grid-row: 1 / -1; padding-right: 18px; border-right: 1px solid var(--wa-line); }
    .ps-part[data-section="background"] { grid-column: 2; grid-row: 1; padding-left: 18px; border-top: 0; padding-top: 2px; }
    .ps-part[data-section="title"] { grid-column: 2; grid-row: 2; padding-left: 18px; }
    .ps-look-b > .ps-reset { grid-column: 1 / -1; }
  }
  /* In the card the themes are larger pictures, and the picked one stands
     in its own light. */
  .ps-look .ps-themes { grid-template-columns: repeat(auto-fill, minmax(86px, 1fr)); gap: 8px; padding: 8px 0 6px; }
  .ps-look .ps-theme { gap: 7px; padding: 6px 6px 7px; font-size: 11.5px; border-radius: 12px; background: var(--wa-field, var(--wa-card)); transition: transform .2s var(--ts-spring, ease-out), border-color .15s ease-out; }
  .ps-look .ps-theme:active:not(:disabled) { transform: scale(.96); }
  .ps-look .ps-theme-pic { height: 36px; padding: 5px; gap: 3px; border-radius: 7px; }
  .ps-look .ps-theme-pic > i { border-radius: 3px; }
  .ps-look .ps-theme.on { background: color-mix(in srgb, var(--ts-tile, var(--wa-accent)) 12%, transparent); border-color: color-mix(in srgb, var(--ts-tile, var(--wa-accent)) 70%, var(--wa-ink)); }
  .ps-look .ps-theme.on .ps-theme-pic { box-shadow: inset 0 0 0 1px color-mix(in srgb, #fff 22%, transparent), 0 8px 18px -8px var(--ts-tile, var(--wa-accent)); }
  @media (prefers-reduced-motion: reduce) { .ps-look .ps-theme { transition: none; } .ps-look .ps-theme:active:not(:disabled) { transform: none; } }
  .ps-sub-dot { display: block; flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--wa-sec); }
  /* The themes as small pictures: three of each theme's role colors on its
     page background, its name under it. Neutral buttons, the picked one in
     the selection's colors. */
  .ps-themes { display: grid; grid-template-columns: repeat(auto-fill, minmax(64px, 1fr)); gap: 6px; padding: 6px 0 4px; }
  .ps-theme {
    display: flex; flex-direction: column; align-items: stretch; gap: 5px; min-width: 0; padding: 5px; cursor: pointer;
    font: inherit; font-size: 10.5px; line-height: 1.25; color: var(--wa-muted); text-align: center;
    background: var(--wa-card); border: 1px solid var(--wa-line-strong); border-radius: 10px;
  }
  .ps-theme:hover:not(:disabled) { background: var(--wa-panel); color: var(--wa-ink); }
  .ps-theme.on { background: var(--wa-sel-bg); border-color: var(--wa-sel-ring); color: var(--wa-ink); font-weight: 600; }
  .ps-theme:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .ps-theme-pic {
    display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 2px; height: 24px; padding: 3px; box-sizing: border-box;
    border-radius: 5px; background: var(--ps-g); box-shadow: inset 0 0 0 1px var(--wa-line);
  }
  .ps-theme-pic > i { border-radius: 2px; }
  .ps-theme-pic > i:nth-child(1) { background: var(--ps-a); }
  .ps-theme-pic > i:nth-child(2) { background: var(--ps-b); }
  .ps-theme-pic > i:nth-child(3) { background: var(--ps-c); }
  .ps-theme-nm { overflow-wrap: anywhere; }
  /* The theme's roles: a key to the theme above, small dots with their
     words, so they never read as choices to click. */
  .ps-cap { margin: 10px 0 7px; font-size: 12px; font-weight: 600; color: var(--wa-muted); }
  .ps-roles { display: grid; grid-template-columns: repeat(auto-fill, minmax(64px, 1fr)); gap: 6px 6px; padding: 0 0 8px; }
  .ps-role { display: flex; align-items: center; gap: 5px; min-width: 0; font-size: 11.5px; color: var(--wa-label, var(--wa-muted)); }
  .ps-role > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ps-role-sw { display: block; flex: none; width: 9px; height: 9px; border-radius: 50%; box-shadow: inset 0 0 0 1px rgba(128, 128, 128, .25); }
  /* The Image decoration's photos: a grid of small squares, each a radio. */
  .ps-photos { display: grid; grid-template-columns: repeat(auto-fill, minmax(48px, 1fr)); gap: 8px 6px; padding: 4px 0 6px; }
  .ps-photo-cell { position: relative; display: flex; flex-direction: column; align-items: center; gap: 3px; min-width: 0; }
  .ps-photo {
    width: 48px; height: 48px; padding: 0; border: 0; border-radius: 8px; cursor: pointer;
    background: #000 center / cover no-repeat; box-shadow: inset 0 0 0 1px rgba(128, 128, 128, .45);
    display: grid; place-items: center;
  }
  .ps-photo.empty { background-color: color-mix(in srgb, var(--wa-ink) 8%, transparent); }
  .ps-photo:hover:not(:disabled) { transform: scale(1.05); }
  .ps-photo.on { box-shadow: 0 0 0 2px var(--wa-card), 0 0 0 4px var(--wa-accent); }
  .ps-photo:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--wa-card), 0 0 0 4px var(--wa-accent), var(--wa-ring); }
  .ps-photo-gone { font-size: 9px; color: var(--wa-muted); }
  .ps-photo-name { max-width: 100%; font-size: 10px; color: var(--wa-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ps-photo-del {
    position: absolute; top: -5px; right: calc(50% - 30px); width: 18px; height: 18px; padding: 0; border: 0; border-radius: 50%;
    background: var(--wa-card); color: var(--wa-ink); font-size: 13px; line-height: 18px; cursor: pointer;
    box-shadow: 0 0 0 1px var(--wa-line-strong); opacity: 0;
  }
  .ps-photo-cell:hover .ps-photo-del, .ps-photo-del:focus-visible { opacity: 1; }
  .ps-photo-del:hover:not(:disabled) { color: var(--error-color, #e5484d); }
  @media (hover: none) { .ps-photo-del { opacity: 1; } }
  .ps-ask { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 4px 0 8px; font-size: 12px; }
  .ps-ask > span { flex: 1 1 100%; }
  .ps-upload { position: relative; display: inline-flex; align-items: center; cursor: pointer; }
  .ps-upload.off { opacity: .55; cursor: default; }
  /* The file input is the label's own: hidden, the label opens it. */
  .ps-upload > input { position: absolute; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
  .ps-upload:focus-within { box-shadow: var(--wa-ring); }
  /* Reset page, at the foot of the Look card. */
  .ps-reset { display: flex; align-items: center; min-height: 28px; padding: 8px 0 0; }

  /* The page's settings, compact (Jesse, 2026-12-19: the list was too
     tall): shorter heads, the devices' screens side by side, small theme
     cards, segmented rows as wide as their words, and labels beside what
     they name. */
  .pe-pg-list button.ff-h { min-height: 46px; padding: 6px 14px 6px 12px; gap: 11px; }
  .pe-pg-list .ff-ic { width: 28px; height: 28px; border-radius: 8px; }
  .pe-pg-list .ff-ic svg { width: 15px; height: 15px; }
  .pe-pg-list .ff-b { padding: 8px 14px 12px; }
  .pe-pg-list .settings-devices { grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); gap: 8px; }
  .pe-pg-list .settings-devices .pe-screen-lines { padding: 10px 12px; gap: 8px; }
  .pe-pg-list .pe-pg-devs { padding-top: 0; }
  .pe-pg-list .oed-row { padding-top: 4px; padding-bottom: 4px; }
  .pe-pg-list .ps-part { padding-bottom: 6px; }
  .pe-pg-list .ps-part + .ps-part { padding-top: 8px; }
  .pe-pg-list .ps-themes { grid-template-columns: repeat(auto-fill, minmax(64px, 1fr)); gap: 6px; padding: 6px 0 4px; }
  .pe-pg-list .ps-theme { gap: 4px; padding: 4px 4px 5px; font-size: 10.5px; border-radius: 10px; }
  .pe-pg-list .ps-theme-pic { height: 24px; padding: 3px; gap: 2px; border-radius: 6px; }
  .pe-pg-list .ps-theme-nm { width: 100%; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; overflow-wrap: normal; }
  .pe-pg-list .ps-roles { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; padding: 4px 0 8px; }
  .pe-pg-list .ps-cap { margin: 0; font-size: 11.5px; }
  .pe-pg-list .seg-field > .seg.wide { justify-self: start; width: max-content; max-width: 100%; }
  .pe-pg-list .seg-field > .seg.wide > button { padding: 0 12px; }
  .pe-pg-list .pe-ow { gap: 6px; }
  /* The page switcher as one line under the page's title. */
  .pe-sw-row { margin: 0 0 10px; }
  .sw-line { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; min-height: 36px; padding: 4px 2px; }
  .sw-line-l { font-size: 12.5px; font-weight: 600; color: var(--wa-muted); }
  .sw-line-off { flex: 1 1 auto; font-size: 12.5px; color: var(--wa-muted); }
  .sw-line .seg.sw-line-seg { display: inline-flex; width: auto; }
  .sw-line .seg.sw-line-seg > button { padding: 0 12px; }
  button.sw-line-more {
    display: inline-flex; align-items: center; gap: 7px; min-width: 0; max-width: 260px; height: 28px; padding: 0 10px 0 8px;
    border: 1px solid var(--wa-line); border-radius: 999px; background: none; color: var(--wa-ink); font: inherit; font-size: 12.5px; cursor: pointer;
  }
  button.sw-line-more > span { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  button.sw-line-more > i { flex: none; width: 12px; height: 12px; border-radius: 50%; box-shadow: inset 0 0 0 1px rgb(255 255 255 / .2); }
  button.sw-line-more > i.auto { background: conic-gradient(#ff5f57, #febc2e, #28c840, #4c8dff, #a78bfa, #ff5f57); }
  button.sw-line-more > svg { flex: none; color: var(--wa-muted); transition: transform .2s ease-out; }
  button.sw-line-more.on > svg { transform: rotate(180deg); }
  button.sw-line-more:hover { background: color-mix(in srgb, var(--wa-ink) 6%, transparent); }
  .sw-line-hide { margin-left: auto; display: inline-flex; align-items: center; gap: 8px; font-size: 12.5px; color: var(--wa-muted); }
  fieldset.sw-line-x { margin: 2px 0 6px; padding: 10px 12px 6px; border: 1px solid var(--wa-line); border-radius: 14px; }
  .pe-ow-back { display: flex; padding-top: 4px; }
  /* The switcher's Color label on its swatches' line. */
  .pe-switcher.sw-line-x > .ts-sub-h { height: 0; position: relative; top: 7px; margin: 0; }
  .pe-switcher.sw-line-x .ts-swatch { width: 18px; height: 18px; }
  .pe-switcher.sw-line-x .ts-swatches { gap: 5px; }
`;
