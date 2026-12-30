// How one page shows in the watch's page switcher: hidden or not, as its name
// or as an icon, the name, the icon and the color there. The menu editor
// draws these rows for the page picked in its Pages card, beside the
// switcher's own look, as the iPhone app's Page Switcher editor has them.
//
// The rows are written against a narrow host, not the page editor's
// `WatchPagesEditorHost`: the menu editor holds a pages draft beside its
// menus draft and has none of the page editor's state. Nothing here imports
// the page editor's views (`page-settings.ts`, `tile-settings.ts`), so the
// menu editor's chunk stays small; the typing bookkeeping below is a small
// copy of the tile settings' own (`typingField`).
//
// Every edit goes through the setters of `page-settings-model.ts` and reads
// the document at the moment it commits (`host.edit`).

import type { DevicePlatform } from "../device-platform.js";
import { html, nothing, type TemplateResult } from "lit";
import { checkField, segField, symbolField, textField } from "../editors.js";
import type { IconProvider } from "../renderer.js";
import type { SymbolBrowser } from "../symbols.js";
import type { SettingDevice } from "../watch-settings.js";
import { colorPickerView } from "./color-picker.js";
import { hostDevice, hostDeviceNoun } from "./editor-host.js";
import type { WatchPage, WatchPagesDocument } from "./model.js";
import {
  WATCH_PAGE_SWITCHER_MODES,
  setWatchPageHideFromSwitcher,
  setWatchPageSwitcherColor,
  setWatchPageSwitcherDisplayMode,
  setWatchPageSwitcherIcon,
  setWatchPageSwitcherText,
  watchPageReadsOtherThanDefault,
  watchPageSettings,
  watchPageSwatchTheme,
} from "./page-settings-model.js";
import { watchThemeDisplayName, watchThemeSwatches } from "./tile-new.js";
import { watchCustomBoxColor } from "./tile-settings-options.js";

/** What the rows are handed on every draw. `page` and `busy` are getters
 * that read the pages draft each time, never a copy taken at the draw. */
export interface SwitcherSettingsHost {
  /** The page as the pages draft has it now. */
  readonly page: WatchPage;
  readonly pageId: string;
  readonly icons: IconProvider;
  readonly symbols: SymbolBrowser;
  /** The device whose switcher this is, for the lines that name it. Absent:
   * a watch. */
  readonly device?: SettingDevice;
  /** What that device runs, for its noun. Absent: the kind's Apple one. */
  readonly platform?: DevicePlatform;
  /** An iPad page, for the same noun. */
  readonly form?: "ipad";
  /** A save is out: every row is drawn off and every edit refused. */
  readonly busy: boolean;
  /** View state kept between draws (text typed and not committed yet).
   * Keys here start with `switcher-settings:`. */
  readonly uiState: Map<string, unknown>;
  /** Apply an edit to the pages document; `typing` coalesces a run of
   * keystrokes into one undo step, as tile-settings' commit does. */
  edit(change: (document: WatchPagesDocument) => WatchPagesDocument, opts?: { typing?: boolean }): void;
  /** End the coalesced run, so the next edit is a step of its own. Called
   * when a typed field loses focus. */
  endCoalesce(): void;
  requestUpdate(): void;
}

/** The card's title, in the menu editor's inspector. */
export const SWITCHER_SECTION_TITLE = "In the page switcher";

/** The switcher's own text for a page: it only overrides what the switcher
 * says, so it does not call itself the page's name. */
export const SWITCHER_LABEL_TITLE = "Switcher label (optional)";

/** The line under it. */
export const SWITCHER_LABEL_HINT = "Defaults to the page name";

/** A page's keys for the page switcher. */
export const SWITCHER_KEYS = ["switcherIcon", "switcherColor", "switcherText", "switcherDisplayMode", "hideFromSwitcher"] as const;

/** Every `uiState` key of this module starts with this. */
const KEY = "switcher-settings";
/** Set when a field's reset dot is pressed: the edit it makes next is a
 * step of its own, never part of a run of typing. */
const DOT_KEY = `${KEY}:resetDot`;

/** Whether the page's switcher keys hold a value of the page's own (a name,
 * icon, color or mode, or hiding): the card's changed dot. Stored defaults
 * (`hideFromSwitcher: false`) are no change. */
export function watchPageSwitcherChanged(page: WatchPage): boolean {
  return watchPageReadsOtherThanDefault(page, SWITCHER_KEYS, (p) => {
    const s = watchPageSettings(p);
    return [s.switcherIcon, s.switcherColor, s.switcherText, s.switcherDisplayMode ?? "text", s.hideFromSwitcher];
  });
}

/** How the page shows in the switcher, in a word or two: the card's
 * summary. */
export function switcherSettingsSummary(page: WatchPage): string {
  const s = watchPageSettings(page);
  return s.hideFromSwitcher ? "Hidden" : s.switcherText ?? (s.switcherDisplayMode === "icon" ? "Icon" : "Shown");
}

// ── typing ───────────────────────────────────────────────────────────────

function typedKey(host: SwitcherSettingsHost, setting: string): string {
  return `${KEY}:typed:${host.pageId.toUpperCase()}:${setting}`;
}

/** What a field shows while it is typed in, else undefined. */
function typed(host: SwitcherSettingsHost, setting: string): string | undefined {
  const value = host.uiState.get(typedKey(host, setting));
  return typeof value === "string" ? value : undefined;
}

/** The field a person is in now, through every shadow root. */
function focusedField(): Element | null {
  if (typeof document === "undefined") return null;
  let at: Element | null = document.activeElement;
  while (at?.shadowRoot?.activeElement) at = at.shadowRoot.activeElement;
  return at;
}

/** Drop typed text of fields that are not focused any more: a field removed
 * while focused (an undo that took the page away) sends no focusout. */
function dropStaleTyping(host: SwitcherSettingsHost): void {
  const focused = focusedField();
  const inField = typeof HTMLElement !== "undefined" && focused instanceof HTMLElement
    ? focused.closest<HTMLElement>("[data-sw-field]")?.dataset.swField
    : undefined;
  for (const key of [...host.uiState.keys()]) {
    if (!key.startsWith(`${KEY}:typed:`)) continue;
    if (inField === undefined || key !== typedKey(host, inField)) host.uiState.delete(key);
  }
}

/** One edit. `typing` makes a run of edits from one field one undo step;
 * an edit a reset dot makes is always a step of its own. */
function write(host: SwitcherSettingsHost, change: (document: WatchPagesDocument) => WatchPagesDocument, typing = false): void {
  const fromDot = host.uiState.delete(DOT_KEY);
  if (host.busy) return;
  host.edit(change, typing && !fromDot ? { typing: true } : undefined);
}

/**
 * A field that is typed in: what is typed is kept while it has focus, so a
 * value the setter refuses (half a color) stays as typed, and its run of
 * edits ends when it loses focus. Only the text box counts; the opacity box
 * of a color does not.
 */
function typingRow(host: SwitcherSettingsHost, setting: string, body: TemplateResult): TemplateResult {
  const key = typedKey(host, setting);
  const keeps = (target: EventTarget | null): target is HTMLInputElement =>
    typeof HTMLInputElement !== "undefined" && target instanceof HTMLInputElement && target.type === "text" && !target.closest(".alpha");
  // Recorded on the way down, before the field's own handler edits, so the
  // redraw that edit asks for draws this keystroke's text.
  const record = {
    capture: true,
    handleEvent: (e: Event) => {
      if (keeps(e.target)) host.uiState.set(key, e.target.value);
    },
  };
  // On the way down too: the dot stops its click where it is.
  const dot = {
    capture: true,
    handleEvent: (e: Event) => {
      if (!(e.target instanceof Element) || e.target.closest(".reset-dot") === null) return;
      host.endCoalesce();
      host.uiState.set(DOT_KEY, true);
    },
  };
  return html`<div class="ts-typing" data-sw-field=${setting}
    @input=${record}
    @click=${dot}
    @change=${(e: Event) => {
      const t = e.target;
      if (typeof HTMLInputElement === "undefined" || !(t instanceof HTMLInputElement)) return;
      // The system color picker sends input all through a drag and change
      // when it is let go: the end of that run.
      if (t.type === "color") host.endCoalesce();
      // The color's switch decides what is stored, so text typed in the box
      // beside it is no longer what the row shows.
      if (t.type === "checkbox") {
        host.uiState.delete(key);
        host.endCoalesce();
        host.requestUpdate();
      }
    }}
    @focusout=${(e: FocusEvent) => {
      if (!keeps(e.target)) return;
      const stayed = e.relatedTarget instanceof Node && (e.currentTarget as HTMLElement).contains(e.relatedTarget);
      if (stayed) return;
      host.uiState.delete(key);
      host.endCoalesce();
      host.requestUpdate();
    }}>${body}</div>`;
}

// ── the rows ─────────────────────────────────────────────────────────────

/**
 * The page's rows for the page switcher: Hidden, Show as Name or Icon, the
 * switcher label, Automatic icon, the icon, the color (the cards' one picker,
 * `colorPickerView`, Default leaving it to the watch), and the hint.
 * Each left empty is chosen by the watch, as on the iPhone. Typed text left
 * over from a field no longer focused is dropped first.
 */
export function renderSwitcherSettings(host: SwitcherSettingsHost): TemplateResult {
  dropStaleTyping(host);
  const s = watchPageSettings(host.page);
  const mode = s.switcherDisplayMode ?? "text";
  const modes = WATCH_PAGE_SWITCHER_MODES.map((m) => [m, m === "icon" ? "Icon" : "Name"] as [string, string]);
  const device = hostDeviceNoun(host);
  const hidden = s.hideFromSwitcher;
  return html`
    ${checkField("Hidden", s.hideFromSwitcher, (v) => write(host, (d) => setWatchPageHideFromSwitcher(d, host.pageId, v)), false)}
    ${s.hideFromSwitcher ? html`<div class="hint ts-under">The page stays on the ${device}. Only the switcher leaves it out.</div>` : nothing}
    ${hidden ? nothing : segField("Show as", modes.some(([m]) => m === mode) ? mode : "text", modes, (v) =>
      write(host, (d) => setWatchPageSwitcherDisplayMode(d, host.pageId, v)))}
    ${switcherDetailRows(host)}`;
}

/** The switcher label with its hint, then (unless the page is hidden there)
 * the icon rows when it shows as an icon, and the color. */
function switcherDetailRows(host: SwitcherSettingsHost): TemplateResult {
  const page = host.page;
  const s = watchPageSettings(page);
  const mode = s.switcherDisplayMode ?? "text";
  const name = typeof page.name === "string" ? page.name : "";
  const setIcon = (value: string) => write(host, (d) => setWatchPageSwitcherIcon(d, host.pageId, value));
  const setColor = (value: string | undefined, typing = false) => write(host, (d) => setWatchPageSwitcherColor(d, host.pageId, value), typing);
  const device = hostDeviceNoun(host);
  const theme = watchPageSwatchTheme(page);
  // A page the switcher leaves out shows nothing there, so only its label
  // stays (it is the page's header title too); Name draws no icon. What the
  // hidden rows hold stays stored.
  const hidden = s.hideFromSwitcher;
  const drawsIcon = mode === "icon";
  return html`
    ${typingRow(host, "switcherText", textField(SWITCHER_LABEL_TITLE, typed(host, "switcherText") ?? s.switcherText ?? "", (v) =>
      write(host, (d) => setWatchPageSwitcherText(d, host.pageId, v), true), { placeholder: name }))}
    <div class="hint keep ts-under">${SWITCHER_LABEL_HINT}</div>
    ${hidden ? nothing : html`${!drawsIcon ? nothing : html`<div class="ts-chips" role="group" aria-label="Switcher icon">
      <button type="button" class="pe-chip ${s.switcherIcon === undefined ? "on" : ""}" aria-pressed=${s.switcherIcon === undefined ? "true" : "false"}
        title=${`The ${device} picks one from the page's first tile`} @click=${() => write(host, (d) => setWatchPageSwitcherIcon(d, host.pageId, ""))}>Automatic icon</button>
    </div>
    ${typingRow(host, "switcherIcon", symbolField({ icons: host.icons, symbols: host.symbols, device: hostDevice(host), platform: host.platform }, typed(host, "switcherIcon") ?? s.switcherIcon ?? "", setIcon, "sw:switcher-icon",
      { plainNames: true, emptyText: `Picked by the ${device}`, tint: s.switcherColor }))}`}
    ${colorPickerView({
      label: "Color",
      color: s.switcherColor,
      swatches: watchThemeSwatches(theme, false),
      swatchesLabel: `Color: ${watchThemeDisplayName(theme)} colors`,
      pickSwatch: (v) => setColor(v),
      default: { title: `The ${device} picks a color for each page`, on: s.switcherColor === undefined, pick: () => setColor(undefined) },
      custom: { shown: typed(host, "switcherColor") ?? watchCustomBoxColor(s.switcherColor), pick: (v) => { if (v !== undefined) setColor(v, true); } },
      wrap: (body) => typingRow(host, "switcherColor", body),
    })}
    <div class="hint ts-under">Left empty, the ${device} picks the ${drawsIcon ? "icon and color" : "color"} itself.</div>`}`;
}

/**
 * How the page shows in the page switcher as one line under the page's
 * title (Jesse, 2026-12-19: the section was out of place): Name or Icon, a
 * button with the page's switcher color and label that opens the label, the
 * icon and the color under the line, and Hidden.
 */
export function renderSwitcherLine(host: SwitcherSettingsHost, open: boolean, toggle: () => void): TemplateResult {
  dropStaleTyping(host);
  const page = host.page;
  const s = watchPageSettings(page);
  const mode = s.switcherDisplayMode ?? "text";
  const hidden = s.hideFromSwitcher;
  const name = typeof page.name === "string" ? page.name : "";
  const hex = watchCustomBoxColor(s.switcherColor);
  const device = hostDeviceNoun(host);
  return html`<div class="sw-line" role="group" aria-label=${SWITCHER_SECTION_TITLE}>
    <span class="sw-line-l">In the switcher</span>
    ${hidden ? html`<span class="sw-line-off">Left out. The page stays on the ${device}.</span>` : html`
      <div class="seg sw-line-seg" role="radiogroup" aria-label="Show as">
        ${WATCH_PAGE_SWITCHER_MODES.map((m) => html`<button type="button" role="radio" class=${m === mode ? "on" : ""} aria-checked=${m === mode ? "true" : "false"}
          ?disabled=${host.busy} @click=${() => { if (m !== mode) write(host, (d) => setWatchPageSwitcherDisplayMode(d, host.pageId, m)); }}>${m === "icon" ? "Icon" : "Name"}</button>`)}
      </div>
      <button type="button" class="sw-line-more ${open ? "on" : ""}" aria-expanded=${open ? "true" : "false"} title="Its label, icon and color" @click=${toggle}>
        <i class=${hex === undefined ? "auto" : ""} style=${hex === undefined ? "" : `background:${hex}`} aria-hidden="true"></i>
        <span>${s.switcherText ?? name}</span>
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>`}
    <label class="pe-switch sw-line-hide" title="Leave the page out of the page switcher"><span>Hidden</span>
      <input type="checkbox" role="switch" .checked=${hidden} ?disabled=${host.busy}
        @change=${(e: Event) => write(host, (d) => setWatchPageHideFromSwitcher(d, host.pageId, (e.target as HTMLInputElement).checked))} /></label>
  </div>
  ${open && !hidden ? html`<fieldset class="ts-body pe-switcher sw-line-x" ?disabled=${host.busy} aria-label=${SWITCHER_SECTION_TITLE}>${switcherDetailRows(host)}</fieldset>` : nothing}`;
}
