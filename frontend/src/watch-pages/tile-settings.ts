// The selected tile's settings. The page editor's inspector stands them in
// four group panels under its head strip (`tile-head.ts`), Color and icon,
// Text, Surface and rules and What it does, each
// section under a calm heading (`renderTileInspector`); a smart page rule's
// style draws them as folding section cards (`renderTileSettings`,
// `sectionCard`, editor-chrome.ts). Place and size (rows the page editor
// hands in), icon and color, text, action, a header's look and a
// page link's target (part 3c); styling (3d); and for an HTTP action or
// status page tile its target and the Request task, with Run HTTP Action in
// hold and slide, from the iPhone's catalog on the host (3e,
// `library-model.ts`). A macro tile, a kind that was removed, gets one line
// that says so and nothing to edit.
//
// `<wa-page-editor>` calls `renderTileSettings` on every draw with the
// selected tile, and puts `tileSettingsStyles` in its sheet after the shared
// form rules and its own. Everything this module needs comes through its host
// (`editor-host.ts`); it edits only through `host.apply`, and only with the
// setters of `tile-settings-model.ts`, which hold the phone's rules for what
// each setting writes. The lists, defaults and sentences come from
// `tile-settings-options.ts`.
//
// The rows are the panel's own (`editors.ts`), inside a card's `.sec-b` so
// they take the inspector's compact look. They send an edit on every keystroke,
// so the picture follows the typing; each field's edits share one coalesce
// key, so a run of typing is one undo step. What is typed is also kept in
// `uiState` while the field has focus: Home Assistant hands the element a new
// `hass` several times a second, and a merge from another save can change the
// stored value under a field, and neither may take away what is being typed.
//
// Every edit reads the document, the page and the tile from the host at the
// moment it commits (they are getters, `editor-host.ts`), never from the
// draw: two edits in one task each build on the one before.
//
// Plan: app repo docs/pages_in_home_assistant_step3.md ("3c build contract").

import { WATCH_TILE_CONTROL_ABSENT, setWatchTileControl, watchTileControl, watchTileControlChoices } from "./tile-control-model.js";
import { css, html, nothing, type TemplateResult } from "lit";
import { live } from "lit/directives/live.js";
import type { EntityRef } from "../model.js";
import { type EntityPickSource, areaLookup, checkField, colorField, colorWords, entityField, numberField, segField, sliderField, symbolField, symbolNameSet, templateBox, textField } from "../editors.js";
import { WATCH_TILE_ENTITY_DOMAINS, isWatchTileEntityChoice, setWatchTileEntity } from "./tile-entity.js";
import { sectionCard } from "../editor-chrome.js";
import { goToWatchHttpActions } from "../shell.js";
import { type UiIconName, uiIcon } from "../ui-icons.js";
import {
  type WatchTileStylingTask,
  clearWatchTileStateOverrides,
  clearWatchTileTask,
  resetWatchTileState,
  resetWatchTileTask,
  setWatchTileBorderActiveOnly,
  setWatchTileBorderAnimation,
  setWatchTileBorderColor,
  setWatchTileBorderGlow,
  setWatchTileBorderIntensity,
  setWatchTileBorderLineStyle,
  setWatchTileBorderSize,
  setWatchTileBorderSpeed,
  setWatchTileBorderStyle,
  setWatchTileBorderThickness,
  setWatchTileEffect,
  setWatchTileEffectActiveOnly,
  setWatchTileEffectColor,
  setWatchTileEffectIntensity,
  setWatchTileEffectSize,
  setWatchTileEffectSpeed,
  setWatchTilePattern,
  setWatchTilePatternColor,
  setWatchTilePatternOpacity,
  setWatchTilePatternScale,
  setWatchTileStateColor,
  setWatchTileStateGlyphColor,
  setWatchTileStateIcon,
  watchTileBackgroundSettings,
  watchTileBorderSettings,
  type WatchStateRow,
  WATCH_STATE_ROW_SETTERS,
  watchTileStateCards,
  watchTileStateIcons,
  watchTileTaskHeld,
  watchTileTaskModified,
} from "./styling-model.js";
import { watchDecimalOptions, watchStateEmptyText, watchStylingChoices, watchStylingLabel, watchStylingReset, watchStylingSlider, watchStylingTheme, watchTitleSwatches } from "./tile-styling.js";
import { watchPageSwatchTheme } from "./page-settings-model.js";
import type { OneLookPreviewModel } from "./one-look/render.js";
import { type ColorPickerView, type ColorTrial, colorPickerView } from "./color-picker.js";
import { MIXED_WORD, acrossPicked, everyPicked, firstPicked, pickedMixed, somePicked } from "./multi-pick.js";
import { type SettingDevice, settingPointer } from "../watch-settings.js";
import { type TileSettingsHost, extendHost, hostDevice, hostDeviceNoun, phoneWordsFor, watchLinkDocument } from "./editor-host.js";
import { isAndroidPlatform, generalCopy } from "../device-platform.js";
import { type FoldId, sectionOpen, setSectionOpen } from "./fold-memory.js";
import {
  type OneLookGlowMode,
  type OneLookGlyphGlow,
  ONE_LOOK_GLOW_BRIGHTNESS_RANGE,
  ONE_LOOK_GLOW_SIZE_RANGE,
  ONE_LOOK_NATIVE_GLOW,
  encodeOneLookGlyphGlow,
  oneLookHex,
  oneLookParseHex,
  oneLookContrast,
  oneLookDeepenForWhite,
  oneLookOwnGlyph,
} from "./one-look/colour.js";
import { forgetSpecialStatus, renderSpecial, specialSummary, watchSpecialSectionTitle } from "./special-settings.js";
import { renderInboxLine, renderPhoneTileTask } from "./app-settings.js";
import { watchPhoneTileChanged, watchPhoneTileKindOf, watchPhoneTileSummary, watchPhoneTileTitle } from "./phone-tiles-model.js";
import { watchSpecialTask } from "./special-model.js";
import {
  type WatchHomeMapLook,
  WATCH_HOME_MAP_DEVICES,
  WATCH_HOME_MAP_DEVICES_HINTS,
  WATCH_HOME_MAP_FLOOR_HINT,
  WATCH_HOME_MAP_NO_MAP_TEXT,
  WATCH_HOME_MAP_OPTION_HINTS,
  isWatchHomeMapModelLook,
  isWatchHomeMapTile,
  setWatchHomeMapDevices,
  setWatchHomeMapFloor,
  setWatchHomeMapFurniture,
  setWatchHomeMapGlow,
  setWatchHomeMapNames,
  setWatchHomeMapTapLights,
  setWatchHomeMapTurn,
  WATCH_HOME_MAP_TAP_LIGHTS_HINT,
  WATCH_HOME_MAP_LOOKS,
  WATCH_HOME_MAP_LOOK_HINTS,
  WATCH_HOME_MAP_ROOM_HINT,
  setWatchHomeMapLook,
  setWatchHomeMapRoom,
  useWatchHomeMapHomeStyle,
  watchHomeMapArtOptions,
  watchHomeMapFollowsHomeStyle,
  WATCH_HOME_MAP_FOLLOWS_TEXT,
  WATCH_HOME_MAP_HOME_STYLE_HINT,
  WATCH_HOME_MAP_USE_HOME_STYLE_TEXT,
  watchHomeMapDrawnFloor,
  watchHomeMapRoomMenu,
  watchHomeMapTapsLights,
  watchHomeMapFloorMenu,
  watchHomeMapFloorSummary,
} from "./home-map-tile.js";
import type { HomeMapStates } from "../home-map/model.js";
import { homeTileArt, homeTileGround } from "../home-map/tile-art.js";
import { homeStyleOf } from "../home-map/edit-ops.js";
import { findWatchPage, sameWatchId } from "./edit.js";
import {
  type WatchShowWhenOperator,
  WATCH_SHOW_WHEN_OPERATORS,
  WATCH_SHOW_WHEN_TEMPLATE_MAX_CHARS,
  watchShowWhenPasses,
  watchShowWhenStateChoices,
  watchShowWhenTemplateShows,
  watchTileShowWhen,
  watchTileShowWhenTemplate,
} from "./show-when.js";
import { watchShowWhenTemplateRender } from "./app-model.js";
import { setWatchEditorLiveCameras, watchCameraRows, watchCameraStreamsFrom, watchEditorLiveCameras } from "./camera-live.js";
import { type WatchPageTile, type WatchPagesDocument, WATCH_REMOVED_TILE_TEXT, isVirtualTileKind, tileEntityId, tileKind, tileKindLabel, watchPageId, watchPageName, watchPagesOf } from "./model.js";
import { watchValueLabelStyle } from "./preview.js";
import {
  type WatchLibraryKind,
  WATCH_LIBRARY_WORDS,
  WATCH_NO_CATALOG_TEXT,
  WATCH_NO_HTTP_ACTIONS_TEXT,
  type WatchCatalogHTTPAction,
  findWatchCatalogEntry,
  watchCatalogKnows,
  watchCatalogListedFor,
  watchCatalogWarning,
  watchHttpScreenOffered,
  watchLibraryLister,
  watchLibraryMissingText,
  watchLibraryTarget,
  watchLibraryTileFallbackName,
} from "./catalog.js";
import {
  type WatchHTTPReply,
  WATCH_HTTP_VALUE_RANGES,
  setWatchLibraryTileTarget,
  setWatchTileHTTPRefresh,
  setWatchTileHTTPRefreshOnPull,
  setWatchTileHTTPReply,
  setWatchTileHTTPShowName,
  setWatchTileHTTPToastSeconds,
  setWatchTileHTTPValueColor,
  setWatchTileHTTPValueFontSize,
  setWatchTileHTTPValueLineLimit,
  setWatchTileHTTPValueLineSpacing,
  setWatchTileHTTPValueOffsetY,
  watchHTTPRequestSettings,
} from "./library-model.js";
import {
  type WatchChoice,
  type WatchSlideDirection,
  WATCH_FONT_SIZE_RANGE,
  WATCH_HEADER_TEXT_SIZE_RANGE,
  ONE_LOOK_ICON_SIZE_MAX,
  WATCH_ICON_SIZE_RANGE,
  WATCH_ICON_TAP_ANIMATIONS,
  WATCH_TRIGGER_TARGET_DOMAINS,
  watchStoredPageName,
  watchTileIconSizeTop,
  clearWatchTileHoldSlide,
  editTile,
  withoutKey,
  isWatchTriggerTarget,
  setWatchHeaderColor,
  setWatchHeaderGlow,
  setWatchHeaderLabel,
  setWatchHeaderStyle,
  setWatchHeaderTextSize,
  setWatchPageLinkTarget,
  setWatchTileActiveIconAnimation,
  setWatchTileAskBeforeRunning,
  setWatchTileColor,
  setWatchTileDimWhenOff,
  setWatchTileFontDesign,
  setWatchTileFontSize,
  setWatchTileFontWeight,
  setWatchTileHideWhenOff,
  type WatchShowTileMode,
  setWatchTileShowAlways,
  setWatchTileShowWhenEntity,
  setWatchTileShowWhenOperator,
  setWatchTileShowWhenState,
  setWatchTileShowWhileOn,
  watchShowTileMode,
  setWatchTileHoldSlide,
  setWatchTileHoldSlideHTTP,
  setWatchTileHoldSlideHTTPBanner,
  setWatchTileHoldSlideHTTPBannerSeconds,
  setWatchTileHoldSlideTarget,
  setWatchTileHoldSlideTargetMode,
  setWatchTileIcon,
  setWatchTileIconDefault,
  setWatchTileIconGlow,
  setWatchTileIconShadow,
  setWatchTileIconSize,
  setWatchTileLabelColor,
  setWatchTileGlyphColor,
  setWatchTilePeekSkipAnimation,
  setWatchTileShowLabel,
  setWatchTileShowWhenTemplate,
  setWatchTileSingleTap,
  setWatchTileSkipConditions,
  setWatchTileTapAnimation,
  setWatchTileTextShadow,
  watchHeaderSettings,
  watchPageLinkTarget,
  watchPeekSkipAnimation,
  watchSingleTapSettings,
  watchStorageIconName,
  watchTileActionSettings,
  watchTileArrange,
  watchTileIconGlow,
  watchTileIconPhotoId,
  watchTileIconPhotoLook,
  watchTileIconSettings,
  watchTileTextSettings,
} from "./tile-settings-model.js";
import {
  type ChoiceTrial,
  type PictureChoiceSize,
  PATTERN_GROUND,
  barSample,
  borderSample,
  designStyle,
  effectSwatch,
  endTileTry,
  lineStyleLine,
  mixedWord,
  patternSwatch,
  pictureChoice,
  pictureChoiceStyles,
  segChoice,
  showAllCell,
  thicknessLine,
  tilePictures,
  tileTrial,
  tryMenuField,
  tryTileEdit,
  valueSample,
  watchTileIn,
  weightStyle,
} from "./picture-choice.js";
import { type ArrangeBench, arrangeResetEdit, renderArrangeSection } from "./arrange-card.js";
import { iconPhotoShown, renderIconPhoto, renderIconSource } from "./icon-photo-card.js";
import { ARRANGE_LOOKS, arrangeLookOfKey, arrangeOffered } from "./arrange-model.js";
import { normalizeTileArrange } from "./one-look/arrange.js";
import { type FoldSpec, foldOpen, foldSwatch, openFold, renderFoldList } from "./fit-folds.js";
import {
  type WatchHTTPSlideRow,
  type WatchHoldSlideRow,
  type WatchMenu,
  type WatchMenuOption,
  type WatchSkipChoice,
  type WatchTileSettingsSection,
  WATCH_COLOR_MODES,
  WATCH_DEFAULT_CHOICE,
  WATCH_HTTP_REPLY_OFF,
  WATCH_SKIP_CHOICES,
  WATCH_TILE_SECTION_BADGES,
  WATCH_TILE_SETTINGS_SECTION_TITLES,
  isWatchStoredChoice,
  sameWatchColor,
  watchActiveAnimationNote,
  watchAskBeforeRunningNote,
  watchChoiceMenu,
  watchColorEnds,
  watchColorForMode,
  watchColorModeChoice,
  watchColorRefusal,
  watchCustomBoxColor,
  watchFontDesignMenu,
  watchFontSizeRefusal,
  watchFontWeightMenu,
  watchGlowPercent,
  watchHeaderTextSizeRefusal,
  watchHTTPBannerSecondsMenu,
  watchHTTPRefreshMenu,
  watchHTTPReplyMenu,
  watchHTTPSlideChoice,
  watchHoldSlideMenus,
  watchLibraryTargetMenu,
  watchIconSizeHint,
  watchIconSizeRefusal,
  watchLinkTargetMenu,
  watchSingleTapMenu,
  watchSkipChoice,
  watchSkipValue,
  watchSwatchesInGradient,
  watchTileFallbackName,
  watchTileSettingsSections,
  watchTileSectionsFor,
  watchTriggerEntityName,
  watchWholeRefusal,
  WATCH_PHONE_EXTRAS_HINT,
  WATCH_PHONE_KEY_WORDS,
  watchPhoneKeySummary,
  watchSensorChartMenu,
  watchSensorChartShortNote,
  watchTileControlHelp,
  watchTileControlNote,
} from "./tile-settings-options.js";
import {
  type WatchPhoneKey,
  WATCH_CAMERA_FULL_SCREEN_ABSENT,
  WATCH_CAMERA_FULL_SCREEN_CHOICES,
  WATCH_CAMERA_TILE_STREAM_ABSENT,
  WATCH_CAMERA_TILE_STREAM_CHOICES,
  setWatchCameraFullScreenStream,
  setWatchCameraTileLive,
  setWatchCameraTileStream,
  setWatchMediaArtwork,
  setWatchSensorChart,
  watchCameraFullScreenStream,
  watchCameraTileLive,
  watchCameraTileStream,
  watchMediaArtwork,
  watchPhoneKeyChanged,
  watchPhoneKeysOf,
  watchSensorChart,
} from "./phone-keys-model.js";
import {
  watchAddThemeOf,
  watchAddUsesGradient,
  watchEntityAddFromHass,
  watchEntityDefaults,
  watchGradientOf,
  watchLinkTargetPages,
  watchThemeDisplayName,
  watchThemeSwatches,
  type WatchHassView,
} from "./tile-new.js";
import {
  ONE_LOOK_ANIMATE_REASON,
  oneLookArtworkNote,
  oneLookChartNote,
  ONE_LOOK_DIM_LIGHT_NOTE,
  ONE_LOOK_DIM_OFF_REASON,
  ONE_LOOK_EXTRA_THIN_REASON,
  ONE_LOOK_RAINBOW_NOTE,
  ONE_LOOK_STATE_ICONS_NOTE,
  oneLookTextShadowNote,
  ONE_LOOK_WEIGHT_NOTE,
  oneLookCardSubtitle,
  oneLookColorNote,
  oneLookDims,
  oneLookDrawsThickness,
  oneLookFontSizeHint,
  oneLookIconSizeHint,
  oneLookSectionOff,
  oneLookStateRowNote,
  oneLookStateRowOff,
  oneLookValueStylesOff,
} from "./one-look-settings.js";
import { requiredTileKeyDefault } from "./merge.js";
import { PAGE_STYLE_KEYS, withStyleBundles } from "./page-styles.js";

/** Every `uiState` key of this module starts with this. */
const KEY = "tile-settings";

// ── state kept between draws ─────────────────────────────────────────────

/** Every section starts open, so the controls are in view without a click.
 * A fold is kept by section, not by tile (a person who folds Action keeps it
 * folded from tile to tile), and across reloads (`fold-memory.ts`). */
function isOpen(host: TileSettingsHost, section: WatchTileSettingsSection): boolean {
  return sectionOpen(host.uiState, KEY, section);
}

function toggle(host: TileSettingsHost, section: WatchTileSettingsSection): void {
  setSectionOpen(host.uiState, KEY, section, !isOpen(host, section));
  host.requestUpdate();
}

/** Keys of one field of the selected tile: the text typed in it, and the
 * reason its last value was refused. */
function typedKey(host: TileSettingsHost, setting: string): string {
  return `${KEY}:typed:${host.tileId.toUpperCase()}:${setting}`;
}

function noteKey(host: TileSettingsHost, setting: string): string {
  return `${KEY}:note:${host.tileId.toUpperCase()}:${setting}`;
}

/** Drop every field's refusal and the special rows' status lines: the
 * selection is changing, and a refusal belongs to the field it was shown
 * by. `<wa-page-editor>` calls this. */
export function forgetTileSettingsNotes(uiState: Map<string, unknown>): void {
  for (const key of [...uiState.keys()]) if (key.startsWith(`${KEY}:note:`)) uiState.delete(key);
  forgetSpecialStatus(uiState);
}

/** What a field shows while it is typed in, else undefined. */
export function typed(host: TileSettingsHost, setting: string): string | undefined {
  const value = host.uiState.get(typedKey(host, setting));
  return typeof value === "string" ? value : undefined;
}

/** The field a person is in now, through every shadow root, for dropping
 * typed text a field kept when it went away without a blur (an undo that
 * took its tile away). */
function focusedField(): Element | null {
  let at: Element | null = document.activeElement;
  while (at?.shadowRoot?.activeElement) at = at.shadowRoot.activeElement;
  return at;
}

/** Typed text of fields that are not focused any more: a field removed while
 * focused sends no focusout. */
export function dropStaleTyping(host: TileSettingsHost): void {
  const focused = focusedField();
  const inField = focused instanceof HTMLElement ? focused.closest<HTMLElement>("[data-ts-field]")?.dataset.tsField : undefined;
  for (const key of [...host.uiState.keys()]) {
    if (!key.startsWith(`${KEY}:typed:`)) continue;
    if (inField === undefined || key !== `${KEY}:typed:${host.tileId.toUpperCase()}:${inField}`) host.uiState.delete(key);
  }
}

/**
 * One edit. `reason` refuses it before it is tried, with the reason shown
 * by the field; a setter that returns the document it was given changes
 * nothing. `typing` makes a run of edits from one field one undo step. With
 * several tiles picked, `make` runs once per picked tile with the host
 * pointed at it, so it must read the tile, its id and its values from the
 * host when it runs, never from the draw.
 */
export function commit(
  host: TileSettingsHost,
  setting: string,
  make: (document: WatchPagesDocument) => WatchPagesDocument,
  options: { typing?: boolean; reason?: string } = {},
): void {
  // A reset dot's edit is a step of its own, never part of a run of typing
  // or a drag (`resetDotPressed`).
  const fromDot = host.uiState.delete(RESET_DOT_KEY);
  if (host.busy) return;
  const note = noteKey(host, setting);
  if (options.reason !== undefined) {
    host.uiState.set(note, options.reason);
    host.requestUpdate();
    return;
  }
  const had = host.uiState.delete(note);
  const typing = options.typing === true && !fromDot;
  // With several tiles picked, the edit is made on each of them, as one
  // step (`acrossPicked`).
  const next = acrossPicked(host, make)(host.document);
  if (next === host.document) {
    if (had) host.requestUpdate();
    return;
  }
  host.apply(next, typing ? { coalesce: `tile:${host.tileId}:${setting}` } : undefined);
}

const RESET_DOT_KEY = `${KEY}:resetDot`;

/**
 * A field's reset dot was pressed: the run of edits going on (a drag of the
 * slider, typing) ends, and the edit the dot makes next is a step of its
 * own, so an undo after another drag comes back to the reset value. The
 * dot calls the same setter as the slider, so the field tells it apart here,
 * before the dot's own click handler runs.
 */
export function resetDotPressed(host: TileSettingsHost): void {
  host.endCoalesce();
  host.uiState.set(RESET_DOT_KEY, true);
}

/** The refusal shown by a field, if any. */
export function fieldNote(host: TileSettingsHost, setting: string): TemplateResult | typeof nothing {
  const note = host.uiState.get(noteKey(host, setting));
  return typeof note === "string" ? html`<div class="hint warn ts-note" role="status">${note}</div>` : nothing;
}

/**
 * A field that is typed in: what is typed is kept while it has focus, and
 * its run of edits ends when it loses focus. Only the text and number boxes
 * count; a search box or a swatch inside the same row does not.
 */
export function typingField(host: TileSettingsHost, setting: string, body: TemplateResult, stored?: number): TemplateResult {
  const key = typedKey(host, setting);
  const keeps = (target: EventTarget | null): target is HTMLInputElement =>
    target instanceof HTMLInputElement && (target.type === "text" || target.type === "number") && !target.closest(".alpha");
  // A number box holding what is no number yet ("-", "e", "1e") reads as
  // empty, and an empty optional box clears the setting. Such a keystroke
  // changes nothing: the stored value stays, and the text stays as typed.
  const unfinished = (target: HTMLInputElement) => target.type === "number" && target.validity.badInput;
  // Recorded on the way down, before the field's own handler edits: a
  // trusted input event runs queued microtasks between its listeners, so
  // the redraw that edit asks for comes before any listener on the way up,
  // and would draw the text from one keystroke before.
  const record = {
    capture: true,
    handleEvent: (e: Event) => {
      if (!keeps(e.target)) return;
      if (unfinished(e.target)) {
        e.stopPropagation();
        return;
      }
      host.uiState.set(key, e.target.value);
    },
  };
  // On the way down too: the dot stops its click where it is.
  const dot = {
    capture: true,
    handleEvent: (e: Event) => {
      if (e.target instanceof Element && e.target.closest(".reset-dot") !== null) resetDotPressed(host);
    },
  };
  return html`<div class="ts-typing" data-ts-field=${setting}
    @input=${record}
    @click=${dot}
    @change=${(e: Event) => {
      const t = e.target;
      if (!(t instanceof HTMLInputElement)) return;
      // A slider or the system color picker sends input all the way through
      // a drag and change when it is let go: the end of that run.
      if (t.type === "range" || t.type === "color") host.endCoalesce();
      // A switch in the row (Label color's) decides what is stored, so text
      // typed in the box beside it is no longer what the row shows.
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
      // Unfinished text never reached the store: the box goes back to the
      // stored number.
      if (unfinished(e.target)) e.target.value = stored === undefined ? "" : String(stored);
      host.uiState.delete(key);
      // A refusal is about what was typed, which is gone now.
      host.uiState.delete(noteKey(host, setting));
      host.endCoalesce();
      host.requestUpdate();
    }}>${body}${fieldNote(host, setting)}</div>`;
}

/** The number a typed text stands for: undefined for an empty box. */
export function typedNumber(text: string | undefined, stored: number | undefined): number | undefined {
  if (text === undefined) return stored;
  if (text.trim() === "") return undefined;
  const n = Number(text);
  return Number.isFinite(n) ? n : stored;
}

// ── shared pieces ────────────────────────────────────────────────────────

/**
 * A select row in the panel's field look, for menus `selectField` cannot
 * draw: a stored value shown and not offered is a disabled entry. Each
 * option's `selected` is set as a property, so an undo or a merge moves the
 * select even after a person has picked from it.
 */
export function menuField(label: string, menu: WatchMenu, pick: (value: string) => void): TemplateResult {
  const option = (o: WatchMenuOption) => html`<option value=${o.value} ?disabled=${o.disabled === true}
    .selected=${live(o.value === menu.selected)}>${o.label}</option>`;
  // Options next to each other with one group go under one heading.
  const runs: { group: string | undefined; options: WatchMenuOption[] }[] = [];
  for (const o of menu.options) {
    const last = runs[runs.length - 1];
    if (last !== undefined && last.group !== undefined && last.group === o.group) last.options.push(o);
    else runs.push({ group: o.group, options: [o] });
  }
  return html`<label class="field"><span>${label}</span>
      <select @change=${(e: Event) => {
        const value = (e.target as HTMLSelectElement).value;
        if (!isWatchStoredChoice(value)) pick(value);
      }}>
        ${runs.map((run) => run.group === undefined
          ? run.options.map(option)
          : html`<optgroup label=${run.group}>${run.options.map(option)}</optgroup>`)}
      </select></label>
    ${menu.note === undefined ? nothing : html`<div class="hint ts-under">${menu.note}</div>`}`;
}

/** A small text button beside a row, for a way back to a default. */
export function linkButton(text: string, title: string, action: () => void): TemplateResult {
  return html`<button type="button" class="link ts-link" title=${title} @click=${action}>${text}</button>`;
}

// ── rare rows behind More ────────────────────────────────────────────────

/** The fold memory's module for the More lines (`fold-memory.ts`). Every
 * More starts closed, so only an opened one is stored, per section. */
export const MORE_FOLD_MODULE = "tile-settings-more";

/** One rare row as its section's More line names it: its words and what it
 * holds now ("Font size", "Auto"); no value where the name says enough. */
export interface RareRowWords {
  name: string;
  value?: string;
}

/** Whether a section's More is open, this visit or an earlier one. */
function moreOpen(host: TileSettingsHost, section: string): boolean {
  return sectionOpen(host.uiState, MORE_FOLD_MODULE, section, true);
}

/**
 * A rare row of a section, folded behind the section's More line while the
 * inspector stands fewer than four columns (pure CSS, `.ts-rare`). It is
 * shown while the More is open, and always while it holds a value of its
 * own (`changed`): a changed row never folds. The wrapper is drawn either
 * way, so a row that turns changed while it is typed in keeps its field,
 * and a row whose box is typed in counts as changed until the box is left
 * (`rareTyped`), so one cleared back to its default keeps its field too.
 */
export function rareRow(host: TileSettingsHost, section: string, changed: boolean, body: TemplateResult | typeof nothing): TemplateResult {
  return html`<div class="ts-rare" ?data-shown=${changed || moreOpen(host, section)}>${body}</div>`;
}

/**
 * The More line at the foot of a section: "More" and the folded rows' names
 * with their values, "Fewer" while it is open. Nothing when no row of the
 * section folds (every rare row changed, or none drawn). Shown only while
 * the inspector stands fewer than four columns (CSS); its open state is kept
 * per section across tiles and reloads (`fold-memory.ts`).
 */
export function moreLine(host: TileSettingsHost, section: string, folded: readonly RareRowWords[]): TemplateResult | typeof nothing {
  if (folded.length === 0) return nothing;
  const open = moreOpen(host, section);
  const words = folded.map((r) => (r.value === undefined ? r.name : `${r.name}: ${r.value}`)).join(", ");
  return html`<button type="button" class="ts-more" data-more=${section} aria-expanded=${open ? "true" : "false"}
    title=${open ? "Fold these rows away again" : `Show ${words}`}
    @click=${() => { setSectionOpen(host.uiState, MORE_FOLD_MODULE, section, !open, true); host.requestUpdate(); }}>
    <span class="ts-more-w">${open ? "Fewer" : "More"}</span>${open ? nothing : html`<span class="ts-more-v">${words}</span>`}</button>`;
}

// ── several tiles picked ─────────────────────────────────────────────────

/** A menu's value while the picked tiles differ: a stored choice, so a pick
 * of it is never written (`isWatchStoredChoice`). */
const MIXED_CHOICE = "stored:mixed";

/** The menu with Mixed first and on, while the picked tiles differ. */
function mixedMenu(menu: WatchMenu, mixed: boolean): WatchMenu {
  return mixed ? { ...menu, selected: MIXED_CHOICE, options: [{ value: MIXED_CHOICE, label: MIXED_WORD, disabled: true }, ...menu.options] } : menu;
}

/** A row whose picked tiles differ: its title says Mixed in grey, and the
 * number it shows is the primary tile's, so it is drawn faint (CSS,
 * `.ts-mixed-f`). */
function mixedRow(mixed: boolean, body: TemplateResult): TemplateResult {
  return mixed ? html`<div class="ts-mixed-f">${body}</div>` : body;
}

/** A switch, or while the picked tiles differ an indeterminate one with
 * Mixed in its title; a press sets every tile on. */
function checkRow(label: string, value: boolean, mixed: boolean, set: (on: boolean) => void): TemplateResult {
  if (!mixed) return checkField(label, value, set);
  return html`<label class="field check"><span>${label} ${mixedWord()}</span><input type="checkbox" .checked=${false} .indeterminate=${true}
    @change=${(e: Event) => set((e.target as HTMLInputElement).checked)} /></label>`;
}

/** The trial of a color picker: each swatch and chip tried through the edit
 * its press makes (`tryTileEdit`), the pill reading "`name`: color". */
function colorTrial(
  host: TileSettingsHost,
  name: string,
  edits: {
    swatch: (value: string) => (d: WatchPagesDocument) => WatchPagesDocument;
    default?: (d: WatchPagesDocument) => WatchPagesDocument;
    tile?: (d: WatchPagesDocument) => WatchPagesDocument;
  },
): ColorTrial {
  const { default: def, tile } = edits;
  return {
    swatch: (value, label) => tryTileEdit(host, edits.swatch(value), `${name}: ${label}`),
    ...(def === undefined ? {} : { default: () => tryTileEdit(host, def, `${name}: Default`) }),
    ...(tile === undefined ? {} : { tile: () => tryTileEdit(host, tile, `${name}: Tile color`) }),
    end: () => endTileTry(host),
  };
}

/** A section's Reset: a quiet button with the undo glyph, not a link, so it
 * reads as something to press rather than a line of text. */
export function resetButton(text: string, title: string, action: () => void): TemplateResult {
  return html`<button type="button" class="ghost ts-reset-btn" title=${title} @click=${action}>${uiIcon("undo")}${text}</button>`;
}

/** The defaults of the tile's kind for this page: icon and color. */
function kindDefaults(host: TileSettingsHost): { icon: string | undefined; color: string | undefined } {
  const entityId = tileEntityId(host.tile);
  const add = watchEntityAddFromHass(host.hass as unknown as WatchHassView, entityId);
  return watchEntityDefaults(add, host.page);
}

/** What a tile's color and icon go back to where no level sets them: what Home
 * Assistant and the page's theme give its entity. */
export function kindStyleFallback(host: TileSettingsHost, tile: WatchPageTile): Readonly<Record<string, unknown>> {
  const { icon, color } = kindDefaults(extendHost(host, { tile: () => tile }));
  return { ...(icon === undefined ? {} : { icon }), ...(color === undefined ? {} : { color }) };
}

/**
 * The Icon task's Default: writes the kind's default icon and nothing else.
 * Each Default writes only its own key, as on the phone. On a smart page rule's
 * style (`host.domainStyle`) it removes the key instead.
 */
export function watchTileDefaultIconEdit(host: TileSettingsHost): (d: WatchPagesDocument) => WatchPagesDocument {
  // A rule's style: Default removes the key, and the watch draws its own
  // (part 3f batch 3, decision 7).
  const icon = host.domainStyle === true ? undefined : kindDefaults(host).icon;
  return (d) =>
    icon !== undefined
      ? setWatchTileIcon(d, host.pageId, host.tileId, icon)
      : setWatchTileIconDefault(d, host.pageId, host.tileId, { icon: null, color: watchTileIconSettings(host.tile).color ?? null });
}

/**
 * The color's Default: writes the kind's default color and nothing else. On
 * a rule's style it removes the key instead.
 */
export function watchTileDefaultColorEdit(host: TileSettingsHost): (d: WatchPagesDocument) => WatchPagesDocument {
  const color = host.domainStyle === true ? undefined : kindDefaults(host).color;
  return (d) =>
    color !== undefined
      ? setWatchTileColor(d, host.pageId, host.tileId, color)
      : setWatchTileIconDefault(d, host.pageId, host.tileId, { icon: watchTileIconSettings(host.tile).icon ?? null, color: null });
}

/** Whether the tile's color is its kind's default, what Default writes. A
 * rule's style only with no color of its own. */
function colorAtDefault(host: TileSettingsHost, color: string | undefined, defaultColor: string | undefined): boolean {
  return color === undefined || (host.domainStyle !== true && defaultColor !== undefined && sameWatchColor(color, defaultColor));
}

// ── sections ─────────────────────────────────────────────────────────────

/** What a caller hands `renderTileSettings` beyond its host: the sections to
 * draw instead of the tile's own (a smart page rule's style, or a page's tile
 * with its Size first), and the Size section's rows, which only such a caller
 * has, with whether they hold a value of their own (its changed dot), and
 * the large live tile the Arrangement section's parts are dragged on in
 * Free, which only the page editor draws. */
export interface TileSettingsExtras {
  sections?: readonly WatchTileSettingsSection[];
  size?: { summary: () => string; body: () => TemplateResult; changed?: () => boolean };
  arrangePicture?: () => TemplateResult | typeof nothing;
  /** The line above Inside the tile when Fit to screen squashes this tile. */
  arrangeNote?: () => TemplateResult | typeof nothing;
  /** The tile drawn small as `make` changes it, for a look's card in the
   * Layout section; `key` names the look. Only the page editor draws it. */
  arrangeLookPicture?: (key: string, make: (tile: WatchPageTile) => WatchPageTile) => TemplateResult | typeof nothing;
  /** The tile as the page editor draws it on the iPhone, which Custom starts
   * from. */
  arrangePhoneModel?: () => OneLookPreviewModel | undefined;
  /** The words the tile's entity can say, to try under the section's live tile. */
  arrangeStates?: () => TemplateResult | typeof nothing;
  /** The tile's head (`renderTileHead`): the first row of the top card. */
  head?: TemplateResult | typeof nothing;
  /** The head with no picture, for a tile whose Layout leads its settings
   * (the live tile to drag on is the picture). With it the side card puts
   * the tile at the top (Jesse's pick B, 2026-12-20). */
  benchHead?: TemplateResult | typeof nothing;
  /** The tile drawn small, for that top while it has no live tile. */
  benchThumb?: TemplateResult | typeof nothing;
  /** Set by the side card: the Layout section as the tile's top. */
  arrangeBench?: ArrangeBench;
  /** The tile's foot (`renderTileFoot`): the top card's last row, how many
   * parts are changed with Reset all, then the tile's actions. */
  foot?: TemplateResult | typeof nothing;
  /** The page editor's pictures for "A different look for each state": the
   * tile drawn small in one state (in the state the previews show for
   * undefined), and the previews held in a state while it is edited. Without
   * it the states keep their rows under What is on the tile. */
  lookStates?: {
    face: (state: string | undefined) => TemplateResult | typeof nothing;
    show: (state: string | undefined) => void;
  };
  /** Set by the inspector while the Look card holds the states, so the icon's
   * look draws no rows for them. */
  statesInLook?: true;
  /** The page editor's side card (Jesse's pick A, 2026-12-17): the settings
   * under tabs (`TILE_TABS`), one tab at a time, rather than as cards. */
  tabs?: true;
  /** Two columns above a full-width effects section on large displays. */
  splitLook?: boolean;
  /** The tile's Quick menu (`wa-tile-quick-menu`), the round menu its
   * entity opens on the watch: under Interaction, above Hold and slide
   * (Jesse, 2026-12-17). Nothing for a tile with no entity. */
  quickMenu?: () => TemplateResult | typeof nothing;
}

// ── the inspector's tabs ─────────────────────────────────────────────────

/** The Quick menu box's title and line, under Interaction. */
export const TILE_QUICK_MENU_TITLE = "Quick menu";
/** The Quick menu's line beside Tap, while its editor is folded. */
export const TILE_QUICK_MENU_NOW = "The round menu a hold opens";
/** The two sections of a tile's settings. */
export const TILE_DOES_TITLE = "What it does";
export const TILE_LOOKS_TITLE = "How it looks";
export const TILE_QUICK_MENU_HINT = "Hold the tile on the watch and slide to the middle. A round menu opens around it.";

/** The line under Hold and slide, under Interaction. */
export const TILE_SLIDE_HINT = "Hold the tile on the watch, then slide up, down, left or right. Click a way to pick what it does.";

/** The kind's own section (a template, a camera): its color and icon. */
const KIND_HUE = "var(--wa-hue-green, #4cc38a)";

/** The look's cards, by the part of the tile each one changes (Jesse's pick
 * B, 2026-12-19, `docs/panel-tile-settings-mocks-2026-12` in the app repo). */
export const TILE_PART_CARD_WORDS = {
  tile: "Tile",
  icon: "Icon",
  name: "Name",
  value: "Value",
  valueBar: "Value and bar",
  layout: "Layout",
} as const;

/** When the tile shows and its size: top parts, but drawn last in Look,
 * not under the tap (the judges of 2026-12-17 never looked for them there). */
const SHOWS_PARTS: ReadonlySet<TileInspectorPart> = new Set<TileInspectorPart>(["visibility", "size"]);

/** The tile's sections (`fit-folds.ts`), by the `uiState` key each keeps. */
type TileFold = "kind" | "tap" | "look" | "quick" | "slide";

function tileFoldKey(fold: TileFold): string {
  return `tile-fold:${fold}`;
}

/** The section a part stands in. */
function tileFoldOfPart(part: TileInspectorPart): TileFold | undefined {
  if (SHOWS_PARTS.has(part)) return "tap";
  if (part === "action") return "slide";
  const group = TILE_INSPECTOR_PARTS.find(([p]) => p === part)?.[1];
  if (group === "kind") return "kind";
  if (group === "look" || group === "on" || group === "back") return "look";
  return group === "top" && part !== "entity" ? "tap" : undefined;
}

/** A direct jump must reveal its setting even after a manual collapse. */
export function openTileFoldOf(uiState: Map<string, unknown>, part: TileInspectorPart): void {
  const fold = tileFoldOfPart(part);
  if (fold !== undefined) openFold(uiState, tileFoldKey(fold));
  // Hold and slide and the Quick menu open inside What it does.
  if (fold === "slide" || fold === "quick") openFold(uiState, tileFoldKey("tap"));
}

/** The sections a page's selected tile gets in the inspector: its place and
 * size first, as the page editor hands those rows in, then the tile's own on
 * the device showing the page (`watchTileSectionsFor`). */
export function tileInspectorSections(host: TileSettingsHost): WatchTileSettingsSection[] {
  return ["size", ...tileSections(host)];
}

/** Whether Layout offers the Arrangement section: a tile One Look draws
 * with its own icon, name and state. */
export function tileArrangeShown(host: TileSettingsHost): boolean {
  return oneLook(host) && host.domainStyle !== true && arrangeOffered(host.tile);
}

/** The tile's own sections on the device showing the page
 * (`watchTileSectionsFor`). */
function tileSections(host: TileSettingsHost): WatchTileSettingsSection[] {
  return watchTileSectionsFor(host.tile, host.hass.states, hostDevice(host));
}

/** Whether the settings speak for One Look (`one-look-settings.ts`): only
 * when the host says every device showing the page draws it. */
function oneLook(host: TileSettingsHost): boolean {
  return host.oneLook === true;
}

/** A control One Look does not draw: greyed, its stored value kept as it
 * is, with the reason under it. The disabled fieldset of hold and slide,
 * laid out as if it were not there. */
function greyed(reason: string, body: TemplateResult | typeof nothing): TemplateResult {
  return html`<fieldset class="ts-plain ts-off" disabled>${body}</fieldset><div class="hint keep ts-under">${reason}</div>`;
}

/** Whether the section is one line rather than a card: the webhook inbox's,
 * or a removed kind's. */
function inboxLine(host: TileSettingsHost, section: WatchTileSettingsSection): boolean {
  return section === "removed" || (section === "special" && watchSpecialTask(host.tile, host.hass.states)?.task === "inbox");
}

/** The one line a tile of a removed kind (a macro) gets in place of its
 * tasks. The tile stays as stored; it can still be moved or deleted. */
function renderRemovedLine(): TemplateResult {
  return html`<p class="hint keep ts-removed">${WATCH_REMOVED_TILE_TEXT}</p>`;
}

/** The folds the inspector's Collapse all turns: each of the sections that is
 * drawn as a card. */
export function tileSettingsFoldIds(host: TileSettingsHost, sections: readonly WatchTileSettingsSection[]): FoldId[] {
  return sections.filter((s) => !inboxLine(host, s)).map((section) => ({ module: KEY, section }));
}

/**
 * The host the tile's lines are written for. A tile only the iPhone draws
 * (a map, a web card) is never shown by a watch, so on a watch's editor its
 * lines name the iPhone too ("The iPhone picks the icon"), not a watch that
 * skips it. Any other tile keeps the host's device.
 */
export function tileWordsHost(host: TileSettingsHost): TileSettingsHost {
  if (hostDevice(host) === "iphone" || watchPhoneTileKindOf(host.tile) === undefined) return host;
  return extendHost(host, { device: (): SettingDevice => "iphone" });
}

/** The settings cards for `host.tile`, or nothing. */
export function renderTileSettings(watchHost: TileSettingsHost, extras: TileSettingsExtras = {}): TemplateResult | typeof nothing {
  const host = tileWordsHost(watchHost);
  const sections = (extras.sections ?? tileSections(host)).filter((s) => s !== "size" || extras.size !== undefined);
  if (sections.length === 0) return nothing;
  dropStaleTyping(host);
  return html`<div class="ts-root">
    ${sections.map((section) => renderSection(host, section, extras))}
  </div>`;
}

function renderSection(host: TileSettingsHost, section: WatchTileSettingsSection, extras: TileSettingsExtras): TemplateResult {
  // A webhook inbox has no task here (its topics live on the iPhone): one
  // line stands where the task would be (part 3f batch 2). So does a removed
  // kind's line.
  if (section === "removed") return renderRemovedLine();
  if (inboxLine(host, section)) return renderInboxLine(host);
  const open = isOpen(host, section);
  const phoneKey = section === "phone" ? watchPhoneKeysOf(host.tile, host.hass.states)[0] : undefined;
  const phoneKind = section === "phoneTile" ? watchPhoneTileKindOf(host.tile) : undefined;
  const title = section === "special"
    ? watchSpecialSectionTitle(host)
    : phoneKey !== undefined ? WATCH_PHONE_KEY_WORDS[phoneKey].title
    : phoneKind !== undefined ? watchPhoneTileTitle(phoneKind)
    : section === "target" && isWatchHomeMapTile(host.tile) ? HOME_MAP_TARGET_TITLE : WATCH_TILE_SETTINGS_SECTION_TITLES[section];
  const summary = open ? "" : section === "size" ? (extras.size?.summary() ?? "") : sectionSummary(host, section);
  const phone = section === "phone" || section === "phoneExtras" || section === "phoneTile";
  const badge = WATCH_TILE_SECTION_BADGES[section];
  const changed = section === "size" ? extras.size?.changed?.() === true : watchTileSectionChanged(host, section);
  // A fieldset only to switch every control off at once while a save is out.
  // Drawn only while open: a body is work, and the Icon one can edit.
  const body = open
    ? html`<fieldset class="ts-body" id=${`ts-body-${section}`} ?disabled=${host.busy} aria-label=${title}>${section === "size" ? (extras.size?.body() ?? nothing) : sectionBodyFor(host, section)}</fieldset>`
    : html``;
  return sectionCard({
    color: badge.color,
    icon: uiIcon(badge.icon),
    title,
    open,
    onToggle: () => toggle(host, section),
    ...(summary === "" ? {} : { summary }),
    ...(section === "phoneExtras" ? { help: WATCH_PHONE_EXTRAS_HINT } : {}),
    ...(phone ? { tag: phoneTag() } : {}),
    dot: changed,
    id: `${KEY}:${section}`,
  }, body);
}

/** The small iPhone tag on a card or group only the iPhone reads. */
function phoneTag(): TemplateResult {
  return generalCopy(
    html`<span class="ts-dev-tag" title="Only the iPhone reads this">${uiIcon("phone")}iPhone</span>`,
    html`<span class="ts-dev-tag" title="Only a phone reads this">${uiIcon("phone")}Phone</span>`,
  );
}

// ── the changed dot ──────────────────────────────────────────────────────

/** The tile keys each section edits, for the changed dot: the section reads
 * as changed when what its rows read differs from what they would read with
 * these keys gone. */
const SECTION_KEYS: Readonly<Partial<Record<WatchTileSettingsSection, readonly string[]>>> = {
  request: [
    "httpResponseDisplay", "httpToastSeconds", "httpAutoRefreshInterval", "httpAutoRefreshOnOpen", "httpAutoRefreshOnPull",
    "httpTileValueShowName", "httpTileValueFontSize", "httpTileValueLineLimit", "httpTileValueLineSpacing", "httpTileValueOffsetY",
    "httpTileValueColorHex",
  ],
  // The icon and the color are compared to the kind's defaults instead.
  icon: ["glyphColorHex", "iconSizeOverride", "iconShadow", "iconGlow", "dimWhenOff", "activeIconAnimationEnabled", "iconTapAnimation", "stateIcons", "stateColors", "stateGlyphColors"],
  // The label is the Name card's, not this one's.
  text: ["showLabel", "labelFontSizeOverride", "labelFontWeight", "labelFontDesign", "labelShadow", "labelColorHex"],
  action: [
    "singleTapAction", "holdSlideActions", "holdSlideTriggerTargets", "holdSlideHTTPActionTargets", "holdSlideHTTPActionShowBanner",
    "holdSlideHTTPActionBannerSeconds", "requiresConfirmation", "automationSkipConditionOverride",
  ],
  // Show tile, every choice of it.
  visibility: ["hideWhenInactive", "showWhen", "showWhenTemplate"],
};

/** Whether `read` gives the tile something other than it gives the same
 * tile with `keys` removed: a stored value that is not the one the watch
 * would use anyway. The iPhone app stores most keys at their defaults, so a
 * key merely being there says nothing. */
function readsOtherThanDefault(tile: WatchPageTile, keys: readonly string[], read: (tile: WatchPageTile) => unknown): boolean {
  if (!keys.some((key) => Object.hasOwn(tile, key))) return false;
  const bare: Record<string, unknown> = { ...tile };
  for (const key of keys) delete bare[key];
  return JSON.stringify(read(tile)) !== JSON.stringify(read(bare as WatchPageTile));
}

/** The label weight the iPhone app stores on every tile it saves. */
const PHONE_DEFAULT_FONT_WEIGHT = "light";

/** The label weight the watch reads with no key. */
const ABSENT_FONT_WEIGHT = watchTileTextSettings({} as WatchPageTile).fontWeight;

/** What each section's rows read, for `readsOtherThanDefault`. */
const SECTION_READS: Readonly<Partial<Record<WatchTileSettingsSection, (tile: WatchPageTile) => unknown>>> = {
  request: (t) => watchHTTPRequestSettings(t),
  icon: (t) => {
    const s = watchTileIconSettings(t);
    const map = (v: unknown) => (typeof v === "object" && v !== null && Object.keys(v).length > 0 ? v : undefined);
    return [s.iconSize, s.iconShadow, encodeOneLookGlyphGlow(watchTileIconGlow(t)), s.dimWhenOff.value, s.activeAnimation.value, s.tapAnimation, map(t.stateIcons), map(t.stateColors), map(t.stateGlyphColors)];
  },
  text: (t) => {
    const { label: _label, ...rest } = watchTileTextSettings(t);
    // Every tile the iPhone app saves carries its own default weight, Light
    // (all 94 tiles of the test fixtures), where an absent key reads Regular:
    // both are a default, neither is a change.
    return rest.fontWeight === PHONE_DEFAULT_FONT_WEIGHT ? { ...rest, fontWeight: ABSENT_FONT_WEIGHT } : rest;
  },
  action: (t) => {
    const a = watchTileActionSettings(t);
    const slides = ["holdSlideActions", "holdSlideTriggerTargets", "holdSlideHTTPActionTargets", "holdSlideHTTPActionShowBanner", "holdSlideHTTPActionBannerSeconds"]
      .map((key) => t[key]);
    return [watchSingleTapSettings(t).resolvedLabel, a.askBeforeRunning.value, a.skipConditions.value, slides];
  },
  // A blank template is none, as on the watch.
  visibility: (t) => [t.hideWhenInactive === true, t.showWhen, watchTileShowWhenTemplate(t)],
};

/**
 * Whether a section holds a value of the tile's own, which its card marks
 * with the changed dot: one of its keys stored with a value that reads other
 * than the key's absence would (`readsOtherThanDefault`). The icon and the
 * color count only away from the kind's defaults (what Default writes, and
 * what its chip shows as on); a header only away from a plain line with no
 * glow in its default color; the styling tasks (State, Border, Background)
 * while their Reset would change something (`taskModified`, what Reset is
 * shown for). Opens, Target and a special task always hold a choice, and
 * Size a place, and never show it.
 */
export function watchTileSectionChanged(host: TileSettingsHost, section: WatchTileSettingsSection): boolean {
  const tile = host.tile;
  const keys = SECTION_KEYS[section] ?? [];
  const read = SECTION_READS[section];
  const stored = read !== undefined && readsOtherThanDefault(tile, keys, read);
  switch (section) {
    case "request":
    case "text":
    case "action":
    case "visibility":
      return stored;
    case "icon": {
      if (stored) return true;
      const s = watchTileIconSettings(tile);
      if (s.icon === undefined && s.color === undefined) return false;
      const defaults = host.domainStyle === true ? { icon: undefined, color: undefined } : kindDefaults(host);
      const ownIcon = s.icon !== undefined && (defaults.icon === undefined || s.icon !== defaults.icon);
      const ownColor = s.color !== undefined && (defaults.color === undefined || !sameWatchColor(s.color, defaults.color));
      return ownIcon || ownColor;
    }
    case "header": {
      const h = watchHeaderSettings(tile);
      if (h === undefined) return false;
      const defaultColor = kindDefaults(host).color;
      return h.style === "label" || h.label !== undefined || h.textSize !== undefined || watchGlowPercent(h.glow) > 0
        || (h.color !== undefined && (defaultColor === undefined || !sameWatchColor(h.color, defaultColor)));
    }
    case "state":
    case "border":
    case "background":
      return taskModified(host, section);
    case "control":
      return watchTileControl(tile) !== WATCH_TILE_CONTROL_ABSENT;
    case "phone":
    case "phoneExtras":
      return watchPhoneKeysOf(tile, host.hass.states).some((key) => watchPhoneKeyChanged(tile, key));
    case "phoneTile":
      return watchPhoneTileChanged(tile);
    case "opens":
    case "target":
    case "special":
    case "size":
    case "removed":
      return false;
  }
}

// ── the tile inspector's groups ──────────────────────────────────────────

/** Where the tile inspector stands its settings, as four cards (Jesse's
 * simple editor, 2026-12-15, `docs/panel_simple_editor_plan_2026-12.md` in
 * the app repo): the top card is the data (`top`: the name, what the tile
 * controls, what a tap does, when it shows); the Look card is every setting
 * of how the tile is drawn, in three runs (`look`: the color, the icon and
 * the layout, large; `on`: what is on the tile; `back`: the background and
 * the effects); `kind` is what the tile's own kind holds, in full; and
 * `slide` is Hold and slide, folded, last. */
export type TileInspectorGroup = "top" | "look" | "on" | "back" | "kind" | "slide";

/** The groups in their order. */
export const TILE_INSPECTOR_GROUPS: readonly TileInspectorGroup[] = ["top", "look", "on", "back", "kind", "slide"];

/** The groups the Look card holds, in their order. */
export const TILE_LOOK_GROUPS: readonly TileInspectorGroup[] = ["look", "on", "back"];

/**
 * One section of the tile inspector. Most are a settings section as it is;
 * the Icon and color section is split into `color` (with its Solid or
 * Gradient switch), `iconColor` (the icon's own color, One Look only), `icon`
 * (Icon or Photo, and the symbol or the photo), `iconLook`
 * (the state icons, the icon's size and shadow), `glow`, `whenOff` (Dim when
 * off, Animate while on) and `tapAnimation`, and the Tap section into `tap`
 * (the single tap), `ask` (Ask before running and Skip conditions, which
 * belong to the tap) and `action` (Hold and slide). Two are no settings
 * section: `arrange`, the tile's layout (`arrange-card.ts`), and `entity`,
 * what the tile controls.
 */
export type TileInspectorPart = Exclude<WatchTileSettingsSection, "icon"> | "color" | "iconColor" | "icon" | "iconLook" | "glow" | "whenOff" | "tapAnimation" | "tap" | "ask" | "arrange" | "entity";

/**
 * Where each part goes, as one table, in reading order. The top card is the
 * data: what the tile controls, what a tap does and whether it asks first,
 * when the tile shows, and a smart rule's size. Look leads with the color,
 * the icon and the layout; a removed kind's one line comes first, standing
 * for everything else, and a header's look too, as the look it is. What is
 * on the tile is the name, the state and the icon's own look. Background and
 * effects is the ground and the border; the tap's animation stands in the top
 * card under Interaction, the tap it belongs to. The kind's card
 * holds what the tile's own kind holds (`TILE_KIND_PARTS`: an iPhone tile's
 * task, a special task, an iPhone key, a home map's or a library tile's
 * target, a link's page, the reply of a request, and the iPhone extras of a
 * watch's editor last, as the aside they are). Hold and slide is last.
 */
export const TILE_INSPECTOR_PARTS: readonly (readonly [TileInspectorPart, TileInspectorGroup])[] = [
  ["entity", "top"],
  ["tap", "top"],
  ["tapAnimation", "top"],
  ["ask", "top"],
  ["visibility", "top"],
  ["size", "top"],
  ["removed", "look"],
  ["header", "look"],
  ["color", "look"],
  ["icon", "look"],
  ["iconColor", "look"],
  ["arrange", "look"],
  ["text", "on"],
  ["state", "on"],
  ["iconLook", "on"],
  ["glow", "on"],
  ["whenOff", "on"],
  ["background", "back"],
  ["border", "back"],
  ["phoneTile", "kind"],
  ["special", "kind"],
  ["control", "kind"],
  ["phone", "kind"],
  ["target", "kind"],
  ["opens", "kind"],
  ["request", "kind"],
  ["phoneExtras", "kind"],
  ["action", "slide"],
];

/** The parts that are the tile's own kind's, drawn together as one card
 * titled by the kind (`renderKindCard`). */
export const TILE_KIND_PARTS: ReadonlySet<TileInspectorPart> = new Set<TileInspectorPart>(["phoneTile", "special", "control", "phone", "target", "opens", "request", "phoneExtras"]);

/** Each group's title. The top card has none, and the kind's card is titled
 * by the kind (`kindCardTitle`). */
export const TILE_INSPECTOR_GROUP_WORDS: Readonly<Record<Exclude<TileInspectorGroup, "top" | "kind">, { title: string }>> = {
  look: { title: "Look" },
  on: { title: "What is on the tile" },
  back: { title: "Background and effects" },
  slide: { title: "Hold and slide" },
};

/** The heading of each part that is not titled by its kind. */
const PART_TITLES: Readonly<Partial<Record<TileInspectorPart, string>>> = {
  color: "Tile color",
  iconColor: "Icon color",
  icon: "Icon",
  iconLook: "Icon",
  glow: "Glow",
  whenOff: "When it is off",
  tapAnimation: "Tap animation",
  text: "Name",
  visibility: "When it shows",
  arrange: "Layout",
  entity: "Device",
  tap: "A tap",
  ask: "Ask first",
  action: "Hold and slide",
};

/** The groups of the tile on `host`, each with its parts in reading order;
 * a group with no part is left out. Size is the page editor's, so it is in
 * only where the caller hands its rows in (`renderTileInspector`). */
export function tileInspectorParts(host: TileSettingsHost): { group: TileInspectorGroup; parts: TileInspectorPart[] }[] {
  const sections = tileInspectorSections(host);
  const has = (part: TileInspectorPart): boolean => {
    switch (part) {
      case "color":
      case "icon":
      case "iconLook":
        return sections.includes("icon");
      case "iconColor":
        return sections.includes("icon") && iconColorOffered(host);
      case "tapAnimation":
        // The app moves only the icon on a tap: a tile that draws none has
        // nothing to animate (the Icon look line says so).
        return sections.includes("icon") && !watchTileDrawsNoIcon(host.tile);
      case "tap":
        return sections.includes("action") && host.domainStyle !== true && watchSingleTapMenu(host.tile) !== undefined;
      case "ask":
        return sections.includes("action");
      case "action":
        // Hold and slide only: a kind with none has no such card.
        return sections.includes("action") && host.domainStyle !== true && watchHoldSlideMenus(host.tile, host.catalog, hostDevice(host)) !== undefined;
      case "glow":
        return sections.includes("icon") && glowOffered(host);
      case "whenOff":
        return sections.includes("icon") && whenOffShown(host);
      case "arrange":
        return tileArrangeShown(host);
      case "entity":
        return host.domainStyle !== true && tileHeadHasEntity(host.tile);
      default:
        return sections.includes(part);
    }
  };
  return TILE_INSPECTOR_GROUPS
    .map((group) => ({ group, parts: TILE_INSPECTOR_PARTS.filter(([p, g]) => g === group && has(p)).map(([p]) => p) }))
    .filter((g) => g.parts.length > 0);
}

/** The parts several picked tiles are edited in together: those whose rows
 * each write one value of the tile's own look, the same on any kind. The
 * rest (what a kind's own task shows, the entity, the tap's action, Show
 * tile, the size and the arrangement) are one tile's. */
const PICKED_PARTS: ReadonlySet<TileInspectorPart> = new Set<TileInspectorPart>([
  "color", "iconColor", "icon", "iconLook", "glow", "whenOff", "background", "border", "text", "state", "tapAnimation",
]);

/** What a wider level sets beside those (`editor-levels.ts`), and several picked
 * tiles of one kind share: the layout, what a tile is under the finger, what a
 * tap does and whether it asks first. */
const LEVEL_PARTS: ReadonlySet<TileInspectorPart> = new Set<TileInspectorPart>(["arrange", "control", "tap", "ask"]);

/** The grey line's words on a wider level. */
export const LEVEL_HIDDEN_NOTE = "Set on one tile at a time";

/** The parts the Icon and color section is split into. */
const ICON_PARTS: ReadonlySet<TileInspectorPart> = new Set<TileInspectorPart>(["color", "iconColor", "icon", "iconLook", "glow", "whenOff", "tapAnimation"]);

/** The grey line a group carries for its parts left out while several tiles
 * are picked. */
export const PICKED_HIDDEN_NOTE = "Shown when one tile is picked";

/** Whether the settings are those of a kind's tiles or of the whole page. */
function wideLevel(host: TileSettingsHost): boolean {
  return host.styles?.level === "kind" || host.styles?.level === "page";
}

/**
 * The groups and parts of the inspector while several tiles are picked: a
 * part only when every picked tile has it (`tileInspectorParts` of each) and
 * it is one several tiles share (`PICKED_PARTS`); State only for tiles of
 * one kind, whose rows are the same. `hidden` names, per group, the parts
 * some picked tile has that are left out, for the group's grey line. With one
 * tile, its own groups and nothing hidden.
 */
export function pickedInspectorParts(host: TileSettingsHost): {
  groups: { group: TileInspectorGroup; parts: TileInspectorPart[] }[];
  hidden: Map<TileInspectorGroup, TileInspectorPart[]>;
} {
  const pick = host.picked;
  if (pick === undefined) return { groups: tileInspectorParts(host), hidden: new Map() };
  const each = pick.ids.map((id) => pick.as(id, () => ({
    parts: tileInspectorParts(host).flatMap((g) => g.parts),
    // A part One Look does not draw on this tile (a camera showing its
    // picture): left out, rather than greyed for some tiles only.
    off: (part: TileInspectorPart) => oneLook(host) && oneLookSectionOff(host.tile, ICON_PARTS.has(part) ? "icon" : part) !== undefined,
  })));
  const kinds = new Set(pick.tiles.map((t) => tileKind(tileEntityId(t))));
  const level = host.styles?.level;
  const wide = wideLevel(host);
  // A wider level is the kind's or the page's, tiles added later with it: what
  // the tile in hand has is offered, whether or not every tile draws it now.
  const lead = tileInspectorParts(host).flatMap((g) => g.parts);
  const first = each[Math.max(0, pick.ids.findIndex((id) => sameWatchId(id, host.tileId)))];
  const shared = (part: TileInspectorPart): boolean => {
    if (wide) return (PICKED_PARTS.has(part) || LEVEL_PARTS.has(part)) && lead.includes(part) && first?.off(part) !== true && (level === "kind" || !KIND_ONLY_PARTS.has(part));
    const one = PICKED_PARTS.has(part) ? part !== "state" || kinds.size === 1 : host.styles !== undefined && LEVEL_PARTS.has(part) && kinds.size === 1;
    return one && each.every((t) => t.parts.includes(part) && !t.off(part));
  };
  const groups: { group: TileInspectorGroup; parts: TileInspectorPart[] }[] = [];
  const hidden = new Map<TileInspectorGroup, TileInspectorPart[]>();
  for (const group of TILE_INSPECTOR_GROUPS) {
    const any = TILE_INSPECTOR_PARTS.filter(([p, g]) => g === group && (wide ? lead.includes(p) : each.some((t) => t.parts.includes(p)))).map(([p]) => p);
    const parts = any.filter(shared);
    if (parts.length > 0) groups.push({ group, parts });
    // The entity belongs to one tile, and is changed with one tile picked:
    // several tiles never share it, so it is nothing to miss.
    const left = any.filter((p) => !parts.includes(p) && p !== "removed" && p !== "entity");
    if (left.length > 0) hidden.set(group, left);
  }
  return { groups, hidden };
}

/** The looks of a part that a level can hold (`page-styles.json`). A part with
 * none is always one tile's. */
export function partStyleKeys(part: TileInspectorPart): readonly string[] {
  const all = part === "color" ? ["color", "colorOpacity"] : part === "icon" ? ["icon"] : part === "arrange" ? ["arrange"] : part === "control" ? ["tileControl"] : part === "phone" ? ["usePersonPhoto"]
    : part === "state" ? [...Object.keys(watchStylingReset(part)), "decimalPlaces"]
    : part === "border" || part === "background" ? Object.keys(watchStylingReset(part)) : PART_KEYS[part] ?? SECTION_KEYS[part as WatchTileSettingsSection] ?? [];
  // With the ones that move together with them (a pattern and its color).
  return withStyleBundles(all.filter((key) => Object.hasOwn(PAGE_STYLE_KEYS, key)));
}

/** The parts only a kind can hold, never the whole page. */
const KIND_ONLY_PARTS: ReadonlySet<TileInspectorPart> = new Set<TileInspectorPart>(["control", "tap"]);

/** What a part's dot says and does. `own`: it is set at the level the settings
 * are on, and a press takes it off again; else it only is not the default. */
interface PartMark { own: boolean; title: string; back?: () => void }

/** The mark of a part, or undefined for one with nothing to say: at its
 * default, or following a wider level. */
function partMark(host: TileSettingsHost, part: TileInspectorPart, changed: () => boolean): PartMark | undefined {
  // In a sentence what is under the finger is a button or a slider, and the
  // Layout part is the Look card.
  const title = part === "control" ? "button or slider" : part === "arrange" ? "look" : partTitle(host, part).toLowerCase();
  const reset = partResetEdit(host, part);
  const styles = host.styles;
  const keys = styles === undefined ? [] : partStyleKeys(part);
  if (styles === undefined || keys.length === 0) {
    if (!changed()) return undefined;
    return { own: false, title: reset === undefined ? "Not the default" : `Put ${title} back to its default`,
      ...(reset === undefined ? {} : { back: () => { host.endCoalesce(); commit(host, `reset:${part}`, reset); } }) };
  }
  const back = () => { host.endCoalesce(); styles.back(keys, reset ?? ((d) => d)); };
  if (styles.here(keys)) {
    const over = styles.over(keys);
    return { own: true, title: over === undefined ? `Set here. Click to put ${title} back to its default` : `Set here. Click to follow ${over} again`, back };
  }
  // On a wider level each tile's own looks are not the level's.
  if (styles.level !== "tile") return undefined;
  // What comes from a wider level is not this one's to mark, unless the part
  // holds more that is the tile's alone (a photo, a state's icon).
  if (styles.follows(keys) && !(PART_KEYS[part] ?? []).some((key) => !keys.includes(key) && host.tile[key] !== undefined)) return undefined;
  return changed() ? { own: false, title: `Put ${title} back to its default`, back } : undefined;
}

/** The parts Reset tile puts back. */
const RESET_PARTS: ReadonlySet<TileInspectorPart> = new Set<TileInspectorPart>([...PICKED_PARTS, "arrange"]);

/** Whether Reset tile, or Reset all on several tiles, has something to put
 * back: a look set at the level, or one that is not the default. */
export function tileLooksChanged(watchHost: TileSettingsHost): boolean {
  const host = tileWordsHost(watchHost);
  return pickedInspectorParts(host).groups.flatMap((g) => g.parts)
    .some((p) => RESET_PARTS.has(p) && partMark(host, p, () => somePicked(host, () => watchTileInspectorPartChanged(host, p))) !== undefined);
}

/** A part's dot: green where it is set at this level, blue where it only is not
 * the default. A press puts it back. */
function markDot(host: TileSettingsHost, mark: PartMark | undefined): TemplateResult | typeof nothing {
  if (mark === undefined) return nothing;
  return mark.back === undefined ? html`<span class="ts-dot" title=${mark.title}></span>`
    : html`<button type="button" class="ts-dot ts-dot-btn${mark.own ? " own" : ""}" title=${mark.title} aria-label=${mark.title} ?disabled=${host.busy} @click=${mark.back}></button>`;
}

/** A part's Reset while several tiles are picked: made per tile when it
 * runs, so each goes back to its own defaults (its kind's color and icon),
 * or undefined when no picked tile has one. With one tile, its own. */
function partResetEdit(host: TileSettingsHost, part: TileInspectorPart): ((d: WatchPagesDocument) => WatchPagesDocument) | undefined {
  // Built when it runs on a level, where it is made for every tile it reaches.
  if (host.picked === undefined && host.styles === undefined) return watchTileInspectorPartReset(host, part);
  if (!somePicked(host, () => watchTileInspectorPartReset(host, part) !== undefined)) return undefined;
  return (d) => watchTileInspectorPartReset(host, part)?.(d) ?? d;
}

/** The tile keys each split part of Icon and color edits, beside the icon
 * and color themselves, and what its rows read of them. */
const PART_KEYS: Readonly<Partial<Record<TileInspectorPart, readonly string[]>>> = {
  icon: ["iconPhotoId", "iconPhotoLook"],
  iconColor: ["glyphColorHex"],
  iconLook: ["iconSizeOverride", "iconShadow", "stateIcons", "stateColors", "stateGlyphColors"],
  glow: ["iconGlow"],
  whenOff: ["dimWhenOff", "activeIconAnimationEnabled"],
  tapAnimation: ["iconTapAnimation"],
  tap: ["singleTapAction"],
  ask: ["requiresConfirmation", "automationSkipConditionOverride"],
  action: ["holdSlideActions", "holdSlideTriggerTargets", "holdSlideHTTPActionTargets", "holdSlideHTTPActionShowBanner", "holdSlideHTTPActionBannerSeconds"],
};

const PART_READS: Readonly<Partial<Record<TileInspectorPart, (tile: WatchPageTile) => unknown>>> = {
  icon: (t) => [watchTileIconPhotoId(t), watchTileIconPhotoLook(t)],
  iconColor: (t) => watchTileIconSettings(t).glyphColor,
  iconLook: (t) => {
    const s = watchTileIconSettings(t);
    const map = (v: unknown) => (typeof v === "object" && v !== null && Object.keys(v).length > 0 ? v : undefined);
    return [s.iconSize, s.iconShadow, map(t.stateIcons), map(t.stateColors), map(t.stateGlyphColors)];
  },
  tap: (t) => watchSingleTapSettings(t).resolvedLabel,
  ask: (t) => {
    const a = watchTileActionSettings(t);
    return [a.askBeforeRunning.value, a.skipConditions.value];
  },
  action: (t) => ["holdSlideActions", "holdSlideTriggerTargets", "holdSlideHTTPActionTargets", "holdSlideHTTPActionShowBanner", "holdSlideHTTPActionBannerSeconds"].map((key) => t[key]),
  glow: (t) => encodeOneLookGlyphGlow(watchTileIconGlow(t)),
  whenOff: (t) => {
    const s = watchTileIconSettings(t);
    return [s.dimWhenOff.value, s.activeAnimation.value];
  },
  tapAnimation: (t) => watchTileIconSettings(t).tapAnimation,
};

/**
 * Whether a part of the tile inspector holds a value other than its
 * default, which its heading marks with the blue dot and its group counts.
 * A whole section reads as its card's changed dot does
 * (`watchTileSectionChanged`); Size as the page editor says (`sizeChanged`).
 * Of Icon and color's parts, Color counts only away from the kind's color
 * (what Default writes), Icon for an icon away from the kind's or a photo,
 * size, shadow, state icon or state color of its own, and Glow, When it is off and
 * Tap animation for a stored key that reads other than its absence. The
 * Arrangement counts while one is stored.
 */
export function watchTileInspectorPartChanged(host: TileSettingsHost, part: TileInspectorPart, sizeChanged = false): boolean {
  const tile = host.tile;
  switch (part) {
    case "size":
      return sizeChanged;
    case "entity":
      return false;
    case "arrange":
      return watchTileArrange(tile) !== undefined;
    case "color": {
      const color = watchTileIconSettings(tile).color;
      return !colorAtDefault(host, color, host.domainStyle === true ? undefined : kindDefaults(host).color);
    }
    case "icon": {
      const icon = watchTileIconSettings(tile).icon;
      const defaultIcon = host.domainStyle === true ? undefined : kindDefaults(host).icon;
      const ownIcon = icon !== undefined && (defaultIcon === undefined || icon !== defaultIcon);
      return ownIcon || readsOtherThanDefault(tile, PART_KEYS.icon!, PART_READS.icon!);
    }
    case "iconColor":
    case "iconLook":
    case "glow":
    case "whenOff":
    case "tapAnimation":
    case "tap":
    case "ask":
    case "action":
      return readsOtherThanDefault(tile, PART_KEYS[part]!, PART_READS[part]!);
    default:
      return watchTileSectionChanged(host, part);
  }
}

/** An edit that puts `keys` of the tile back: removed, or for a key the phone
 * and the watch require (`iconShadow`, `labelShadow`, `iconTapAnimation`)
 * set to its default, never removed, since a tile without it makes both
 * refuse the whole page. */
function keysAtDefault(host: TileSettingsHost, keys: readonly string[]): (d: WatchPagesDocument) => WatchPagesDocument {
  const { pageId, tileId } = host;
  return (d) => editTile(d, pageId, tileId, (tile) => keys.reduce((t, key) => {
    const start = requiredTileKeyDefault(key);
    return start === undefined ? withoutKey(t, key) : { ...t, [key]: structuredClone(start) };
  }, tile));
}

/**
 * The Reset beside a changed part's heading: an edit that puts that part,
 * and only it, back to its defaults, or undefined where a part has no way
 * back (a header's look, an iPhone key, Size, which is a place). State,
 * Border and Background reset as their own Reset does (a rule's style
 * drops their keys instead); Color and Icon write the kind's defaults as
 * their Default chips do; Show tile goes back to Always; the Arrangement to
 * Default; the rest remove their keys.
 */
export function watchTileInspectorPartReset(host: TileSettingsHost, part: TileInspectorPart): ((d: WatchPagesDocument) => WatchPagesDocument) | undefined {
  const { pageId, tileId } = host;
  switch (part) {
    case "color":
      return watchTileDefaultColorEdit(host);
    case "arrange":
      return arrangeResetEdit(host);
    case "icon": {
      const icon = watchTileDefaultIconEdit(host);
      const rest = keysAtDefault(host, PART_KEYS.icon!);
      return (d) => rest(icon(d));
    }
    case "iconColor":
    case "iconLook":
    case "glow":
    case "whenOff":
    case "tapAnimation":
    case "tap":
    case "ask":
    case "action":
      return keysAtDefault(host, PART_KEYS[part]!);
    case "text":
    case "request":
      return keysAtDefault(host, SECTION_KEYS[part]!);
    case "visibility":
      return (d) => setWatchTileShowAlways(d, pageId, tileId);
    case "control":
      return (d) => setWatchTileControl(d, pageId, tileId, WATCH_TILE_CONTROL_ABSENT);
    case "state":
    case "border":
    case "background":
      return (d) => (host.domainStyle === true ? clearWatchTileTask : resetWatchTileTask)(d, pageId, tileId, part);
    default:
      return undefined;
  }
}

/** A part's heading words. */
export function partTitle(host: TileSettingsHost, part: TileInspectorPart): string {
  if (part === "special") return watchSpecialSectionTitle(host);
  if (part === "phone") {
    const key = watchPhoneKeysOf(host.tile, host.hass.states)[0];
    if (key !== undefined) return WATCH_PHONE_KEY_WORDS[key].title;
  }
  if (part === "phoneTile") {
    const kind = watchPhoneTileKindOf(host.tile);
    if (kind !== undefined) return watchPhoneTileTitle(kind);
  }
  if (part === "target" && isWatchHomeMapTile(host.tile)) return HOME_MAP_TARGET_TITLE;
  if (part === "color" && clearPhotoTile(host)) return CLEAR_GLOW_COLOR_TITLE;
  if (part === "action" && (host.domainStyle === true || watchHoldSlideMenus(host.tile, host.catalog, hostDevice(host)) === undefined)) return "Tap";
  return PART_TITLES[part] ?? WATCH_TILE_SETTINGS_SECTION_TITLES[part as WatchTileSettingsSection];
}

/** A part's rows. */
function partBody(host: TileSettingsHost, part: TileInspectorPart, extras: TileSettingsExtras): TemplateResult | typeof nothing {
  switch (part) {
    case "color":
      return renderTileColor(host, kindDefaults(host).color, true);
    case "iconColor":
      return renderGlyphColor(host);
    case "icon":
      // The icon or the photo, never both, and the switch between them right
      // beside it (a rule's style holds no photo).
      if (host.domainStyle === true) return renderIconGlyph(host, true);
      return html`<div class="ts-top-src">${renderIconSource(host)}</div>${iconPhotoShown(host) ? html`<div class="ts-top-photo">${renderIconPhoto(host)}</div>` : renderIconGlyph(host, true)}`;
    case "iconLook": {
      // State icons and colors are per state of one entity: one tile's.
      const look = renderIconLook(host);
      if (host.domainStyle === true) return look;
      if (extras.statesInLook === true) return html`<div class="ts-group">${look}</div>`;
      const states = host.picked === undefined ? stateIconsCard(host) : undefined;
      return html`${host.picked !== undefined ? renderStateIconsOff(host) : states === undefined ? nothing : renderStateIcons(host)}<div class="ts-group">${look}</div>`;
    }
    case "tap":
      return renderSingleTap(host);
    case "ask":
      return renderAskRows(host, PART_TITLES.ask);
    case "action":
      return renderSlideRows(host);
    case "glow":
      return renderGlowPart(host);
    case "whenOff":
      return renderWhenOff(host);
    case "tapAnimation":
      return renderTapAnimation(host);
    case "size":
      return extras.size?.body() ?? nothing;
    case "arrange":
      // Its parts move on one tile, whose layout the others then get.
      return html`${extras.arrangeNote?.() ?? nothing}${renderArrangeSection(host.alone ?? host, extras.arrangePicture, extras.arrangeLookPicture, extras.arrangePhoneModel, extras.arrangeStates, extras.arrangeBench)}`;
    case "entity":
      return renderEntityShown(host, tileEntityId(host.tile));
    default:
      return sectionBodyFor(host, part);
  }
}

/** What the tile shows: the entity's name, area and id on one row, which a
 * click turns into a search for another entity. The row has no label and no
 * x: the part's heading names it, and a tile always shows an entity. */
function renderEntityShown(host: TileSettingsHost, entityId: string): TemplateResult {
  const friendly = host.hass.states[entityId]?.attributes?.["friendly_name"];
  const ref: EntityRef = {
    entityId,
    displayName: typeof friendly === "string" && friendly.trim() !== "" ? friendly.trim() : entityId,
    domain: tileKind(entityId),
  };
  const view = host.hass as unknown as WatchHassView;
  const pick = (next: EntityRef) => {
    const nextId = next.entityId.trim();
    if (nextId === "" || nextId === entityId) return;
    // The Name box shows the label again, which may have moved with the entity.
    host.uiState.delete(typedKey(host, "label"));
    commit(host, "entity", (d) => setWatchTileEntity(d, host.pageId, host.tileId, watchEntityAddFromHass(view, nextId), watchEntityAddFromHass(view, entityId)), {
      reason: isWatchTileEntityChoice(nextId) ? undefined : "Pick an entity from the list, or type a full entity id such as light.kitchen.",
    });
  };
  const area = areaLookup(host.hass)?.(entityId);
  return html`<div class="ts-entity-pick">${entityField({ hass: host.hass }, "", ref, pick, `pe:ts:entity:${host.tileId}`, {
    domain: WATCH_TILE_ENTITY_DOMAINS,
    clearable: false,
    ...(area === undefined ? {} : { area }),
  })}</div>${fieldNote(host, "entity")}`;
}

/** Whether a part is one only the iPhone reads, for the small iPhone tag. */
function phonePart(part: TileInspectorPart): boolean {
  return part === "phone" || part === "phoneExtras" || part === "phoneTile";
}

/** A part in the top card: its title on the left, the blue dot beside it
 * while it holds a value of its own (a press on the dot puts the part back),
 * its control after. */
function renderTopPart(host: TileSettingsHost, part: TileInspectorPart, changed: boolean, extras: TileSettingsExtras): TemplateResult {
  const title = partTitle(host, part);
  const dot = markDot(host, partMark(host, part, () => changed));
  return html`<section class="ts-sec ts-top-part" data-part=${part} aria-label=${title}>
    <div class="ts-top-lab">${dot}<span>${title}</span></div>
    <fieldset class="ts-body ts-top-b" id=${`ts-body-${part}`} ?disabled=${host.busy} aria-label=${title}>${partBody(host, part, extras)}</fieldset>
  </section>`;
}

/** The blue dot and Reset a part's heading carries while it holds a value
 * of its own. */
function partMarks(host: TileSettingsHost, part: TileInspectorPart, changed: boolean, title: string): TemplateResult {
  if (host.styles !== undefined) return html`${markDot(host, partMark(host, part, () => changed))}`;
  const reset = changed ? partResetEdit(host, part) : undefined;
  return html`${changed ? html`<span class="ts-dot" title="Not the default"></span>` : nothing}${reset === undefined
    ? nothing
    : html`<button type="button" class="ts-sec-reset" title=${`Put ${title.toLowerCase()} back to its defaults`} ?disabled=${host.busy}
        @click=${() => { host.endCoalesce(); commit(host, `reset:${part}`, reset); }}>Reset</button>`}`;
}

/**
 * One part: its heading in sentence case, the blue dot and Reset while it
 * holds a value of its own, then its rows, always open. Inside the kind's
 * card (`renderKindCard`) a part's heading is a smaller one under the
 * card's (`sub`), or none where the card's own heading names it (`none`).
 */
function renderPart(host: TileSettingsHost, part: TileInspectorPart, changed: boolean, extras: TileSettingsExtras, heading: "main" | "sub" | "none" = "main"): TemplateResult {
  // A webhook inbox and a removed kind are one line, with no heading.
  if (part === "removed") return renderRemovedLine();
  if (part === "special" && inboxLine(host, part)) return renderInboxLine(host);
  const title = partTitle(host, part);
  const tag = phonePart(part) ? phoneTag() : nothing;
  const head = heading === "none" ? nothing
    : heading === "sub" ? html`<div class="ts-sec-h ts-sec-sub"><h5>${title}</h5>${tag}${partMarks(host, part, changed, title)}</div>`
    : html`<div class="ts-sec-h"><h4>${title}</h4>${tag}${partMarks(host, part, changed, title)}</div>`;
  return html`<section class="ts-sec" data-part=${part} aria-label=${title}>
    ${head}
    <div class="sec-b ts-sec-b"><fieldset class="ts-body" id=${`ts-body-${part}`} ?disabled=${host.busy} aria-label=${title}>
      ${part === "phoneExtras" ? html`<p class="hint">${WATCH_PHONE_EXTRAS_HINT}</p>` : nothing}
      ${partBody(host, part, extras)}
    </fieldset></div>
  </section>`;
}

/** The parts whose one row names them already, so they need no heading. */
const HEADLESS_PARTS: ReadonlySet<TileInspectorPart> = new Set<TileInspectorPart>(["tapAnimation", "background"]);

/** The parts of the top card and of the Look card's lead that are one large
 * row: the title on the left, the control after (`renderTopPart`). */
const LARGE_PARTS: ReadonlySet<TileInspectorPart> = new Set<TileInspectorPart>(["entity", "tap", "color", "icon", "iconColor", "arrange"]);

/** The fold memory's module for the inspector's folding cards
 * (`fold-memory.ts`). Hold and slide starts folded: it is a niche setting. */
export const INSPECTOR_FOLD_MODULE = "tile-inspector";

/**
 * A part of the top card that keeps its rows' own titles (Ask before
 * running, Show tile): the rows stand in the card's title column, so they
 * line up with the large parts above them.
 */
function renderTopRows(host: TileSettingsHost, part: TileInspectorPart, changed: boolean, extras: TileSettingsExtras): TemplateResult {
  const title = partTitle(host, part);
  const mark = host.styles === undefined ? undefined : partMark(host, part, () => changed);
  const reset = changed && host.styles === undefined ? partResetEdit(host, part) : undefined;
  return html`<section class="ts-sec ts-top-rows" data-part=${part} aria-label=${title}>
    <fieldset class="ts-body" id=${`ts-body-${part}`} ?disabled=${host.busy} aria-label=${title}>${partBody(host, part, extras)}</fieldset>
    ${mark === undefined ? nothing : html`<span class="ts-top-mark">${markDot(host, mark)}</span>`}
    ${reset === undefined ? nothing : html`<button type="button" class="ts-sec-reset ts-top-reset" title=${`Put ${title.toLowerCase()} back to its defaults`} ?disabled=${host.busy}
      @click=${() => { host.endCoalesce(); commit(host, `reset:${part}`, reset); }}>Reset</button>`}
  </section>`;
}

/** The kind card's title: the tile's kind by name ("Home map", "Camera",
 * "HTTP action"), or the first part's own title on a tile with no entity. */
function kindCardTitle(host: TileSettingsHost, parts: readonly TileInspectorPart[]): string {
  const kind = tileKind(tileEntityId(host.tile));
  return kind === "" ? partTitle(host, parts[0]!) : tileKindLabel(kind);
}

/** The words of the tag the kind card carries beside its title. */
export const TILE_KIND_TAG = "This tile";

/** A docs page for a tile kind, linked as "Need help?" beside the kind
 * card's title. Only kinds with a page of their own are listed. */
export const TILE_KIND_HELP: Readonly<Record<string, string>> = {
  template: "https://docs.houselit.app/features/templates/",
};

/**
 * What the tile's own kind holds (`TILE_KIND_PARTS`), as one card: titled by
 * the kind, a small "This tile" tag beside the title. One part stands under
 * the card's heading alone, its dot, Reset and iPhone tag on the card's
 * heading; with several, the one the kind's name already says (a camera's
 * Camera) does so, and each other keeps a smaller heading of its own. So a
 * home map's Floor, Room, Look, Turn and Devices sit in the Home map card.
 * The iPhone extras of a watch's editor always keep their own heading: they
 * are an aside, never the kind's lead.
 */
function renderKindCard(host: TileSettingsHost, parts: readonly TileInspectorPart[], changed: readonly boolean[], extras: TileSettingsExtras): TemplateResult {
  const title = kindCardTitle(host, parts);
  const lead = parts.length === 1 && parts[0] !== "phoneExtras" ? 0 : parts.findIndex((p) => p !== "phoneExtras" && partTitle(host, p).toLowerCase() === title.toLowerCase());
  const leadPart = lead < 0 ? undefined : parts[lead]!;
  const marks = leadPart === undefined ? nothing
    : html`${phonePart(leadPart) ? phoneTag() : nothing}${partMarks(host, leadPart, changed[lead]!, partTitle(host, leadPart))}`;
  const kind = tileKind(tileEntityId(host.tile));
  const help = TILE_KIND_HELP[kind];
  return html`<section class="ts-kind" data-kind=${kind} aria-label=${title}>
    <div class="ts-sec-h ts-kind-h"><h4>${title}</h4>${wideLevel(host) ? nothing : html`<span class="ts-kind-tag">${host.picked === undefined ? TILE_KIND_TAG : "Every picked tile"}</span>`}${help === undefined ? nothing
      : html`<a class="ts-kind-help" href=${help} target="_blank" rel="noopener noreferrer" title=${`How to use ${title.toLowerCase()} tiles, with examples`}>Need help?</a>`}${marks}</div>
    ${parts.map((p, i) => renderPart(host, p, changed[i]!, extras, i === lead ? "none" : "sub"))}
  </section>`;
}

/**
 * The selected tile's settings as the page editor's inspector stands them
 * (Jesse's simple editor, 2026-12-15): four cards, the data apart from the
 * look. The top card holds the head (`extras.head`, the tile's name and its
 * actions), what it controls beside what a tap does, whether the tap asks
 * first, and when the tile shows. The Look card holds every setting of how
 * the tile is drawn: the color, the icon and the layout large, then What is
 * on the tile and Background and effects, each part under a quiet heading
 * with the blue dot and Reset while it holds a value of its own. The kind's
 * card holds what the tile's own kind holds, in full. Hold and slide is the
 * last card and starts folded, with what it does now on its line. Wide, the
 * Look card stands beside the others; narrow, the cards are one column in
 * that order (pure CSS, `.ts-insp`).
 */
export function renderTileInspector(watchHost: TileSettingsHost, extras: TileSettingsExtras = {}): TemplateResult | typeof nothing {
  const host = tileWordsHost(watchHost);
  // With several tiles picked, only the parts they share (`pickedInspectorParts`).
  const { groups: all, hidden: found } = pickedInspectorParts(host);
  // Size is drawn only where the caller hands its rows in, so a grey line
  // never names it where one tile alone would not show it either.
  const hidden = new Map([...found]
    .map(([id, parts]) => [id, parts.filter((p) => p !== "size" || extras.size !== undefined)] as const)
    .filter(([, parts]) => parts.length > 0));
  const groups = all
    .map((g) => ({ ...g, parts: g.parts.filter((p) => p !== "size" || extras.size !== undefined) }))
    .filter((g) => g.parts.length > 0);
  if (groups.length === 0 && hidden.size === 0) return extras.head ?? nothing;
  dropStaleTyping(host);
  // A part reads as changed while any picked tile holds a value there.
  const other = (p: TileInspectorPart) => somePicked(host, () => watchTileInspectorPartChanged(host, p, p === "size" && extras.size?.changed?.() === true));
  const changedOf = (p: TileInspectorPart) => (host.styles === undefined ? other(p) : partMark(host, p, () => other(p)) !== undefined);
  const partsOf = (id: TileInspectorGroup): TileInspectorPart[] => groups.find((g) => g.group === id)?.parts ?? [];
  // The grey line for the parts left out while several tiles are picked.
  const leftNote = (ids: readonly TileInspectorGroup[]) => {
    const left = ids.flatMap((id) => hidden.get(id) ?? []);
    // Two parts may share a title (the icon and the icon's look): once.
    const titles = [...new Set(left.map((p) => partTitle(host, p)))];
    return left.length === 0 ? nothing : html`<p class="hint keep ts-picked-off">${wideLevel(host) ? LEVEL_HIDDEN_NOTE : PICKED_HIDDEN_NOTE}: ${titles.join(", ")}.</p>`;
  };
  const count = (parts: readonly TileInspectorPart[]) => {
    const n = parts.filter(changedOf).length;
    return n === 0 ? nothing : html`<span class="ts-grp-n"><i aria-hidden="true"></i>${n} changed</span>`;
  };
  // A different look for each state: the switch and its strip lead the Look
  // card, and with a state picked the color and the icon are that state's.
  const states = partsOf("look").some((p) => p === "color" || p === "icon") ? lookStatesOf(host, extras) : undefined;
  const ex: TileSettingsExtras = states === undefined ? extras : { ...extras, statesInLook: true };
  const large = (parts: readonly TileInspectorPart[], p: TileInspectorPart) => (!parts.includes(p) ? nothing
    : states?.picked !== undefined && (p === "color" || p === "icon" || p === "iconColor") ? renderStatePart(host, p, states.picked)
    : renderTopPart(host, p, changedOf(p), ex));
  const small = (p: TileInspectorPart) => renderPart(host, p, changedOf(p), ex, HEADLESS_PARTS.has(p) ? "none" : "main");
  // The parts of Look that are no large row (a removed kind's line, a
  // header's look), small, before the lead.
  const lookRest = (parts: readonly TileInspectorPart[]) => (parts.length === 0 ? nothing : html`<div class="ts-run ts-groups ts-look-rest">${parts.map(small)}</div>`);

  // The top card: the data.
  const top = partsOf("top");
  // The kind's card and Hold and slide belong to one tile, so their grey
  // line stands here, where the other one-tile parts are named.
  const topHidden: readonly TileInspectorGroup[] = ["top", "kind", "slide"];
  const anyTop = extras.head !== undefined || top.length > 0 || topHidden.some((id) => hidden.has(id));
  const topCard = !anyTop ? nothing : html`<section class="ts-top" aria-label="Main settings">
      ${extras.head ?? nothing}
      ${top.includes("entity") || top.includes("tap") ? html`<div class="ts-top-row ts-top-two">${large(top, "entity")}${large(top, "tap")}</div>` : nothing}
      ${top.filter((p) => !LARGE_PARTS.has(p)).map((p) => renderTopRows(host, p, changedOf(p), ex))}
      ${leftNote(topHidden)}
      ${extras.foot ?? nothing}
    </section>`;

  // The Look card: the color, the icon and the layout, then the two runs.
  const look = partsOf("look");
  const lead = look.filter((p) => LARGE_PARTS.has(p));
  const photo = lead.includes("icon") && host.domainStyle !== true && states?.picked === undefined && iconPhotoShown(host);
  const run = (id: "on" | "back") => {
    const parts = partsOf(id);
    const title = TILE_INSPECTOR_GROUP_WORDS[id].title;
    return parts.length === 0 ? nothing : html`<section class="ts-run ts-groups" data-group=${id} aria-label=${title}>
        <div class="ts-run-h"><h4 class="ts-run-t">${title}</h4></div>
        ${id === "on" ? renderOnRows(host, parts, changedOf) : parts.map(small)}
      </section>`;
  };
  const lookLead = html`${lookRest(look.filter((p) => !LARGE_PARTS.has(p)))}
      ${lead.length === 0 ? nothing : html`<div class="ts-top ts-look-lead">
        ${states === undefined ? nothing : html`<div class="ts-top-row ts-top-alone">${renderLookStates(host, ex, states)}</div>`}
        ${lead.includes("iconColor")
          // Tile color, then Icon, then Icon color under the icon it colors,
          // each on a row of its own so their controls line up.
          ? html`<div class="ts-top-row ts-top-alone">${large(lead, "color")}</div><div class="ts-top-row ts-top-look">${large(lead, "icon")}</div><div class="ts-top-row ts-top-alone">${large(lead, "iconColor")}</div>`
          : lead.includes("icon") || lead.includes("color") ? html`<div class="ts-top-row ts-top-look ${photo ? "has-photo" : ""}">${large(lead, "icon")}${large(lead, "color")}</div>` : nothing}
        ${large(lead, "arrange")}
      </div>`}`;
  // The same, as the side card's three sections: Color (with Each state
  // and the parts that are no large row), Icon, Layout.
  const statesRow = states === undefined ? nothing : html`<div class="ts-top-row ts-top-alone">${renderLookStates(host, ex, states)}</div>`;
  const rest = lookRest(look.filter((p) => !LARGE_PARTS.has(p)));
  const lookColor = rest === nothing && statesRow === nothing && !lead.includes("color") ? nothing : html`${rest}
      <div class="ts-top ts-look-lead">${statesRow}${lead.includes("color") ? html`<div class="ts-top-row ts-top-alone">${large(lead, "color")}</div>` : nothing}</div>`;
  const lookIcon = !lead.includes("icon") && !lead.includes("iconColor") ? nothing : html`<div class="ts-top ts-look-lead">
      ${lead.includes("icon") ? html`<div class="ts-top-row ts-top-look ${photo ? "has-photo" : ""}">${large(lead, "icon")}</div>` : nothing}
      ${lead.includes("iconColor") ? html`<div class="ts-top-row ts-top-alone">${large(lead, "iconColor")}</div>` : nothing}
    </div>`;
  // The side card's top: the Layout section leads, the tile's head and what
  // it controls under its live tile.
  const bench = extras.tabs === true && extras.benchHead !== undefined && lead.includes("arrange");
  const benchEx: TileSettingsExtras = !bench ? ex : { ...ex, arrangeBench: {
    fields: html`${extras.benchHead ?? nothing}${top.includes("entity") ? html`<div class="ts-top-row ts-top-alone ts-tab-entity">${large(top, "entity")}</div>` : nothing}`,
    thumb: extras.benchThumb ?? nothing,
    mark: markDot(host, partMark(host, "arrange", () => changedOf("arrange"))),
  } };
  const lookLayout = !lead.includes("arrange") ? nothing
    : html`<div class="ts-top ts-look-lead">${bench ? renderTopPart(host, "arrange", changedOf("arrange"), benchEx) : large(lead, "arrange")}</div>`;
  const lookParts = TILE_LOOK_GROUPS.flatMap(partsOf);
  const lookCard = lookParts.length === 0 && !TILE_LOOK_GROUPS.some((id) => hidden.has(id)) ? nothing
    : html`<section class="ts-grp ts-look" data-group="look" aria-label=${TILE_INSPECTOR_GROUP_WORDS.look.title}>
      <div class="ts-grp-h"><h3 class="ts-grp-t">${TILE_INSPECTOR_GROUP_WORDS.look.title}</h3>${count(lookParts)}</div>
      <div class="ts-look-b">
      ${lookLead}
      ${run("on")}
      ${run("back")}
      </div>
      ${leftNote(TILE_LOOK_GROUPS)}
      ${/* Each state is one tile's: with several picked the row is gone, and this line says why. */ host.picked === undefined ? nothing : renderStateIconsOff(host)}
    </section>`;

  // The kind's card, in full.
  const kind = partsOf("kind");
  const kindCard = kind.length === 0 ? nothing
    : html`<section class="ts-grp ts-groups" data-group="kind" aria-label=${kindCardTitle(host, kind)}>${renderKindCard(host, kind, kind.map(changedOf), ex)}</section>`;

  // Hold and slide: folded until asked for, what it does now on its line.
  const slide = partsOf("slide");
  const slideTitle = TILE_INSPECTOR_GROUP_WORDS.slide.title;
  const slideOpen = sectionOpen(host.uiState, INSPECTOR_FOLD_MODULE, "slide", true);
  const toggleSlide = () => { setSectionOpen(host.uiState, INSPECTOR_FOLD_MODULE, "slide", !slideOpen, true); host.requestUpdate(); };
  const slideCard = slide.length === 0 ? nothing
    : html`<section class="ts-grp ts-fold ts-groups" data-group="slide" aria-label=${slideTitle} ?data-open=${slideOpen}>
      <div class="ts-grp-h ts-fold-h" @click=${toggleSlide}>
        <h3 class="ts-grp-t">${slideTitle}</h3>
        ${slideOpen ? nothing : html`<span class="ts-fold-sum">${holdSlideSummary(host)}</span>`}
        ${count(slide)}
        <button type="button" class="ts-fold-btn" aria-expanded=${slideOpen ? "true" : "false"} aria-controls="ts-fold-slide"
          aria-label=${slideOpen ? `Fold ${slideTitle.toLowerCase()}` : `Show ${slideTitle.toLowerCase()}`} title=${slideOpen ? "Fold" : "Show"}
          @click=${(e: Event) => { e.stopPropagation(); toggleSlide(); }}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      </div>
      ${slideOpen ? html`<div id="ts-fold-slide">${slide.map((p) => renderPart(host, p, changedOf(p), ex, "none"))}</div>` : nothing}
    </section>`;

  const own = tileOwnColor(host);
  if (extras.tabs === true) {
    return renderTabbedInspector(host, {
      own, top, kind, slide, look, on: partsOf("on"), back: partsOf("back"), lookLead, lookColor, lookIcon, lookLayout, run, large, changedOf, leftNote, hidden, ex, bench,
      statesOff: host.picked === undefined ? nothing : renderStateIconsOff(host),
    });
  }
  return html`<div class="ts-root ts-insp" style=${own === undefined ? "" : `--ts-tile:${own}`}>
    ${topCard}
    <div class="ts-cards">
      ${lookCard}
      ${kindCard}
      ${slideCard}
    </div>
  </div>`;
}


/** What `renderTileInspector` hands its tabbed form: the parts of each group
 * and the ways it draws them. */
interface TabbedParts {
  own: string | undefined;
  top: readonly TileInspectorPart[];
  kind: readonly TileInspectorPart[];
  slide: readonly TileInspectorPart[];
  look: readonly TileInspectorPart[];
  on: readonly TileInspectorPart[];
  back: readonly TileInspectorPart[];
  lookLead: TemplateResult;
  lookColor: TemplateResult | typeof nothing;
  lookIcon: TemplateResult | typeof nothing;
  lookLayout: TemplateResult | typeof nothing;
  run: (id: "on" | "back") => TemplateResult | typeof nothing;
  large: (parts: readonly TileInspectorPart[], p: TileInspectorPart) => TemplateResult | typeof nothing;
  changedOf: (p: TileInspectorPart) => boolean;
  leftNote: (ids: readonly TileInspectorGroup[]) => TemplateResult | typeof nothing;
  hidden: ReadonlyMap<TileInspectorGroup, readonly TileInspectorPart[]>;
  ex: TileSettingsExtras;
  /** The Layout section leads the card, the head inside it. */
  bench: boolean;
  statesOff: TemplateResult | typeof nothing;
}

/**
 * The side card (Jesse, 2026-12-19: every setting on screen, no tabs): the
 * head (the tile, its name, where it shows, what it controls), then one list
 * of sections. A kind with settings of its own (a template, a camera) comes
 * first, then Tap with when the tile shows under it, then the look as cards
 * by the part of the tile (`renderPartCards`), then Quick menu and Hold and
 * slide, folded until opened. The foot (what is changed, Reset all and the
 * tile's actions) stays under them.
 */
function renderTabbedInspector(host: TileSettingsHost, t: TabbedParts): TemplateResult {
  const ex = t.ex;
  const tap = t.top.filter((p) => p !== "entity" && !SHOWS_PARTS.has(p));
  const quick = ex.quickMenu?.() ?? nothing;
  const tapBody = tap.length === 0 ? nothing : html`<div class="ts-top ts-tab-top">
      ${tap.includes("tap") ? html`<div class="ts-top-row ts-top-alone">${t.large(tap, "tap")}</div>` : nothing}
      ${tap.filter((p) => !LARGE_PARTS.has(p)).map((p) => renderTopRows(host, p, t.changedOf(p), ex))}
    </div>`;
  const shows = t.top.filter((p) => SHOWS_PARTS.has(p));
  const showsBody = shows.length === 0 ? nothing : html`<section class="ts-run ts-groups ts-tab-shows" aria-label="When it shows">
      <div class="ts-run-h"><h4 class="ts-run-t">When it shows</h4></div>
      <div class="ts-top ts-tab-top">${shows.map((p) => renderTopRows(host, p, t.changedOf(p), ex))}</div>
    </section>`;
  // The Quick menu and Hold and slide: one line each beside Tap, saying what
  // each does now. Edit opens the whole of it under the two cards.
  const quickOpen = quick !== nothing && foldOpen(host.uiState, tileFoldKey("quick"));
  const slideOpen = t.slide.length > 0 && foldOpen(host.uiState, tileFoldKey("slide"));
  const flip = (fold: TileFold, open: boolean) => () => { host.uiState.set(tileFoldKey(fold), !open); host.requestUpdate(); };
  const moreRow = (fold: TileFold, title: string, now: string, open: boolean) => html`<div class="ts-does-row" data-does=${fold}>
      <span class="ts-does-n">${title}${fold === "slide" && t.slide.some(t.changedOf) ? html`<i class="ts-dot" title="Not the default"></i>` : nothing}</span>
      <span class="ts-does-s">${now}</span>
      <button type="button" class="ghost ts-does-edit" aria-expanded=${open ? "true" : "false"} title=${open ? `Fold ${title.toLowerCase()} away` : `Change ${title.toLowerCase()}`}
        @click=${flip(fold, open)}>${open ? "Done" : "Edit"}</button>
    </div>`;
  const slideTitle = TILE_INSPECTOR_GROUP_WORDS.slide.title;
  const does = tapBody === nothing && showsBody === nothing && quick === nothing && t.slide.length === 0 ? nothing : html`<div class="ts-does">
      ${tapBody === nothing && showsBody === nothing ? nothing : html`<div class="ts-does-card ts-does-tap">${tapBody}${showsBody}</div>`}
      ${quick === nothing && t.slide.length === 0 ? nothing : html`<div class="ts-does-card ts-does-more">
        ${quick === nothing ? nothing : moreRow("quick", TILE_QUICK_MENU_TITLE, TILE_QUICK_MENU_NOW, quickOpen)}
        ${t.slide.length === 0 ? nothing : moreRow("slide", slideTitle, holdSlideSummary(host), slideOpen)}
      </div>`}
      ${!quickOpen ? nothing : html`<section class="ts-run ts-groups ts-tab-qm ts-does-x" data-group="quick" aria-label=${TILE_QUICK_MENU_TITLE}>
        <div class="ts-run-h"><h4 class="ts-run-t">${TILE_QUICK_MENU_TITLE}</h4></div>
        <p class="ts-tab-hint">${TILE_QUICK_MENU_HINT}</p>
        ${quick}
      </section>`}
      ${!slideOpen ? nothing : html`<section class="ts-run ts-groups ts-tab-slide ts-does-x" data-group="slide" aria-label=${slideTitle}>
        <div class="ts-run-h"><h4 class="ts-run-t">${slideTitle}</h4></div>
        <p class="ts-tab-hint">${TILE_SLIDE_HINT}</p>
        ${t.slide.map((p) => renderPart(host, p, t.changedOf(p), ex, "none"))}
      </section>`}
    </div>`;
  const list = renderFoldList(host.uiState, [
    { key: tileFoldKey("kind"), title: kindCardTitle(host, t.kind), icon: "content", hue: KIND_HUE, wide: true, changed: t.kind.some(t.changedOf),
      body: t.kind.length === 0 ? nothing : html`<section class="ts-grp ts-groups ts-tab-kind" data-group="kind">${renderKindCard(host, t.kind, t.kind.map(t.changedOf), ex)}</section>` },
    { key: tileFoldKey("tap"), title: TILE_DOES_TITLE, short: "Does", icon: "tap", hue: "#2fa56f", wide: true, summary: tapSummary(host), changed: tap.concat(shows, t.slide).some(t.changedOf),
      body: does },
    { key: tileFoldKey("look"), title: TILE_LOOKS_TITLE, short: "Looks", icon: "look", hue: "#e07a35", wide: true, changed: t.look.concat(t.on, t.back).some((p) => !(t.bench && p === "arrange") && t.changedOf(p)),
      body: renderPartCards(host, t) },
  ], `tile:${host.tileId}`, () => host.requestUpdate(), "ts-folds", true);
  return html`<div class=${`ts-root ts-insp ts-tabbed${t.bench ? " ts-benched" : ""}`} style=${t.own === undefined ? "" : `--ts-tile:${t.own}`}>
    ${!t.bench && ex.head === undefined && !t.top.includes("entity") ? nothing : html`<section class="ts-top ts-tab-head" aria-label="Tile">
      ${t.bench ? html`<section class="ts-part ts-bench-card" data-p="bench" aria-label=${TILE_PART_CARD_WORDS.layout}>${t.lookLayout}</section>`
        : html`${ex.head ?? nothing}
      ${t.top.includes("entity") ? html`<div class="ts-top-row ts-top-alone ts-tab-entity">${t.large(t.top, "entity")}</div>` : nothing}`}
    </section>`}
    <div class="ts-tab-panel" data-tab="all">
      ${list}
      ${t.leftNote(["kind", "top", "look", "on", "back", "slide"])}
    </div>
    ${ex.foot ?? nothing}
  </div>`;
}

/**
 * The look as cards, one per part of the tile you see: Tile (its color, its
 * background and its border), Icon, Name, Value and bar, and Layout across
 * the whole width. Each card has a small tile drawing that marks its part.
 * Two cards share a row where the column has room.
 */
function renderPartCards(host: TileSettingsHost, t: TabbedParts): TemplateResult | typeof nothing {
  const inLook = (ps: readonly TileInspectorPart[]) => ps.some((p) => t.look.includes(p) && t.changedOf(p));
  const onOf = (ps: readonly TileInspectorPart[]) => t.on.filter((p) => ps.includes(p));
  const rows = (ps: readonly TileInspectorPart[]) => (ps.length === 0 ? nothing : renderOnRows(host, ps, t.changedOf));
  const card = (id: string, title: string, changed: boolean, body: readonly (TemplateResult | typeof nothing)[], full = false) => {
    const shown = body.filter((b) => b !== nothing);
    return shown.length === 0 ? nothing : html`<section class=${`ts-part${full ? " full" : ""}`} data-p=${id} aria-label=${title}>
      <h4 class="ts-part-h"><span class="ts-dia" data-p=${id} aria-hidden="true"></span><span>${title}</span>${changed ? html`<i class="ts-dot" title="Not the default"></i>` : nothing}</h4>
      ${shown}
    </section>`;
  };
  const iconRows = onOf(["iconLook", "glow", "whenOff"]);
  const state = onOf(["state"]);
  const hasBar = state.length > 0 && watchTileStateCards(host.tile, { oneLook: oneLook(host) }).some((c) => c.id === "bar");
  const cards = [
    card("tile", TILE_PART_CARD_WORDS.tile, inLook(["color", "removed", "header"]) || t.back.some(t.changedOf),
      [t.lookColor, t.statesOff, t.back.length === 0 ? nothing : t.run("back")]),
    card("icon", TILE_PART_CARD_WORDS.icon, inLook(["icon", "iconColor"]) || iconRows.some(t.changedOf), [t.lookIcon, rows(iconRows)]),
    card("name", TILE_PART_CARD_WORDS.name, onOf(["text"]).some(t.changedOf), [rows(onOf(["text"]))]),
    card("value", hasBar ? TILE_PART_CARD_WORDS.valueBar : TILE_PART_CARD_WORDS.value, state.some(t.changedOf), [rows(state)]),
    // At the top of the card when it leads (`bench`).
    t.bench ? nothing : card("layout", TILE_PART_CARD_WORDS.layout, inLook(["arrange"]), [t.lookLayout], true),
  ].filter((c) => c !== nothing);
  return cards.length === 0 ? nothing : html`<div class="ts-parts">${cards}</div>`;
}

// ── the inspector's head ─────────────────────────────────────────────────

/** The look keys Reset tile removes beside the styling tasks' own resets:
 * the icon's photo, size, shadow, glow, dimming, animations and per state
 * icons and colors, the label's size, weight, design, shadow and color, and the
 * arrangement. The name, whether it shows, the size, the tap and Show tile
 * stay. */
const RESET_LOOK_KEYS: readonly string[] = [
  "iconPhotoId", "iconPhotoLook", "glyphColorHex", "iconSizeOverride", "iconShadow", "iconGlow", "dimWhenOff", "activeIconAnimationEnabled", "iconTapAnimation", "stateIcons", "stateColors", "stateGlyphColors",
  "labelFontSizeOverride", "labelFontWeight", "labelFontDesign", "labelShadow", "labelColorHex", "arrange",
];

/**
 * Reset tile's edit: the tile's look back to its kind's defaults in one
 * step. The icon and color as Default writes them, State, Border and
 * Background as their own Resets do, and `RESET_LOOK_KEYS` removed.
 */
export function watchTileResetEdit(host: TileSettingsHost): (d: WatchPagesDocument) => WatchPagesDocument {
  const defaults = host.domainStyle === true ? { icon: undefined, color: undefined } : kindDefaults(host);
  const { pageId, tileId } = host;
  const look = keysAtDefault(host, RESET_LOOK_KEYS);
  return (d) => {
    let next = setWatchTileIconDefault(d, pageId, tileId, { icon: defaults.icon ?? null, color: defaults.color ?? null });
    for (const task of ["state", "border", "background"] as const) next = resetWatchTileTask(next, pageId, tileId, task);
    return look(next);
  };
}

/** Whether the tile shows an entity of Home Assistant's: not a spacer, a
 * divider or one of the app's own kinds, and not empty. */
export function tileHeadHasEntity(tile: WatchPageTile): boolean {
  const entityId = tileEntityId(tile);
  const kind = tileKind(entityId);
  return entityId.includes(".") && kind !== "spacer" && kind !== "divider" && !isVirtualTileKind(kind);
}

// The head itself, its facts and the parts of its large tile are in
// `tile-head.ts`.

/** What a folded section's heading says it holds, and the head's facts
 * (`tile-head.ts`). */
export function sectionSummary(host: TileSettingsHost, section: WatchTileSettingsSection): string {
  const tile = host.tile;
  switch (section) {
    case "opens": {
      const link = watchPageLinkTarget(tile);
      const page = link === undefined ? undefined : findWatchPage(watchLinkDocument(host), link.targetId) ?? host.pageInHome?.(link.targetId);
      return page === undefined ? "" : watchPageName(page);
    }
    case "target": {
      if (isWatchHomeMapTile(tile)) return watchHomeMapFloorSummary(tile, host.homeMap);
      const target = watchLibraryTarget(tileEntityId(tile));
      if (target === undefined || !watchCatalogKnows(host.catalog, target.kind)) return "";
      return findWatchCatalogEntry(host.catalog, target.kind, target.id)?.name ?? watchLibraryMissingText(host.catalog, target.kind, hostDevice(host));
    }
    case "request": {
      const reply = watchHTTPRequestSettings(tile).reply;
      return reply === "toast" ? "Reply as a banner" : reply === "tileValue" ? "Reply on the tile" : "";
    }
    case "special":
      return specialSummary(host);
    case "header": {
      const h = watchHeaderSettings(tile);
      return h === undefined ? "" : h.style === "label" ? `Label${h.label ? `: ${h.label}` : ""}` : "Line";
    }
    case "icon": {
      const icon = watchTileIconSettings(tile).icon;
      return icon === undefined ? "Default icon" : icon === "" ? "No icon" : icon;
    }
    case "text": {
      const text = watchTileTextSettings(tile);
      // A rule's tiles carry each entity's own name.
      if (host.domainStyle === true) return text.showLabel ? "Label shown" : "Label hidden";
      const name = text.label !== undefined && text.label !== "" ? text.label : watchTileFallbackName(tile, host.hass.states, watchPagesOf(watchLinkDocument(host)), host.catalog);
      return text.showLabel ? name : `${name} (hidden)`;
    }
    case "action": {
      if (host.domainStyle === true) return watchTileActionSettings(tile).askBeforeRunning.value ? "Ask before running" : "";
      const tap = watchSingleTapSettings(tile);
      return tap.picker ? `Tap: ${tap.resolvedLabel}` : "";
    }
    case "visibility":
      return showTileSummary(host);
    case "control": {
      const control = watchTileControl(tile);
      return control === WATCH_TILE_CONTROL_ABSENT ? "" : watchTileControlChoices(tileKind(tileEntityId(tile))).find((c) => c.value === control)?.label ?? "";
    }
    case "phone":
      return watchPhoneKeysOf(tile, host.hass.states).map((key) => watchPhoneKeySummary(tile, key)).filter((s) => s !== "").join(", ");
    case "phoneExtras":
      return WATCH_PHONE_EXTRAS_HINT;
    case "phoneTile":
      return watchPhoneTileSummary(tile);
    case "size":
    case "removed":
      return "";
    case "state":
      return watchTileSectionChanged(host, "state") ? "Changed" : "";
    case "border": {
      const b = watchTileBorderSettings(tile);
      if (tileKind(tileEntityId(tile)) === "spacer") return watchStylingLabel("borderThickness", b.thickness);
      return b.style === "none" ? "" : b.style === "animate" ? `Animate: ${watchStylingLabel("borderAnimation", b.animation)}` : watchStylingLabel("borderThickness", b.thickness);
    }
    case "background": {
      const g = watchTileBackgroundSettings(tile);
      if (tileKind(tileEntityId(tile)) === "spacer") return g.pattern === "none" ? "" : watchStylingLabel("backgroundPattern", g.pattern);
      return [g.pattern, g.effect].filter((v) => v !== "none").map((v, i) => watchStylingLabel(i === 0 && g.pattern !== "none" ? "backgroundPattern" : "tileAnimation", v)).join(", ");
    }
  }
}

/** A section's rows, greyed as a whole with the reason first when One Look
 * draws none of them on this tile (a camera showing its picture). */
function sectionBodyFor(host: TileSettingsHost, section: WatchTileSettingsSection): TemplateResult {
  const off = oneLook(host) ? oneLookSectionOff(host.tile, section) : undefined;
  if (off === undefined) return sectionBody(host, section);
  return html`<div class="hint keep">${off}</div><fieldset class="ts-plain ts-off" disabled>${sectionBody(host, section)}</fieldset>`;
}

function sectionBody(host: TileSettingsHost, section: WatchTileSettingsSection): TemplateResult {
  switch (section) {
    case "opens":
      return renderOpens(host);
    case "target":
      return renderTarget(host);
    case "request":
      return renderRequest(host);
    case "header":
      return renderHeader(host);
    case "special":
      return renderSpecial(host);
    case "icon":
      return renderIcon(host);
    case "text":
      return renderText(host);
    case "action":
      return renderAction(host);
    case "visibility":
      return renderShowTile(host);
    case "state":
      return renderState(host);
    case "border":
      return renderBorder(host);
    case "background":
      return renderBackground(host);
    case "control":
      return renderControl(host);
    case "phone":
      return renderPhoneKeys(host, false);
    case "phoneExtras":
      return renderPhoneKeys(host, true);
    case "phoneTile":
      return renderPhoneTileTask(host);
    case "size":
    case "removed":
      return html``;
  }
}

// ── what the tile is under the finger ───────────────────────────────────

/** Button, slider, two buttons or a music tile: buttons for two or three
 * choices, a menu for more, and why a tile stays a button. */
function renderControl(host: TileSettingsHost): TemplateResult {
  const tile = host.tile;
  const kind = tileKind(tileEntityId(tile));
  const control = watchTileControl(tile);
  const choices = watchTileControlChoices(kind);
  const mixed = pickedMixed(host, watchTileControl);
  const pick = (value: string) => commit(host, "tileControl", (d) => setWatchTileControl(d, host.pageId, host.tileId, value));
  const note = isAndroidPlatform(host.platform)
    ? "The Android app draws this tile as a button for now."
    : watchTileControlNote(tile, host.hass.states[tileEntityId(tile)]);
  const title = wideLevel(host) || host.picked !== undefined ? "Each tile is" : "This tile is";
  return html`${choices.length <= 3
    ? mixedRow(mixed, segField(title, mixed ? "" : control, choices.map((c) => [c.value, c.label] as [string, string]), pick, mixed || host.styles !== undefined ? {} : { def: WATCH_TILE_CONTROL_ABSENT }))
    : menuField(title, mixedMenu(watchChoiceMenu(choices, control), mixed), pick)}
    ${mixed ? nothing : html`<div class="hint ts-under">${watchTileControlHelp(kind, control)}</div>`}
    ${note === undefined || mixed ? nothing : html`<div class="hint warn ts-under" role="status">${note}</div>`}`;
}

// ── the keys only the iPhone reads ──────────────────────────────────────

/**
 * The tile's phone keys (`watchPhoneKeysOf`): on an iPhone's editor one card
 * titled by its key; in a watch's "iPhone extras" each key under its own
 * heading with the iPhone tag.
 */
function renderPhoneKeys(host: TileSettingsHost, grouped: boolean): TemplateResult {
  // The stream and the full screen stream sit under Live video, without a
  // heading of their own; the stream only while the live video is on.
  const keys = watchPhoneKeysOf(host.tile, host.hass.states)
    .filter((key) => key !== "cameraTileStream" || watchCameraTileLive(host.tile));
  const unheaded = (key: WatchPhoneKey) => key === "cameraTileStream" || key === "cameraFullScreenStream";
  const headed = keys.filter((key) => !unheaded(key));
  const camera = keys.includes("cameraTileLive");
  return html`${camera ? renderCameraStreams(host) : nothing}${keys.map((key) => html`
    ${!unheaded(key) && (grouped || headed.length > 1)
      ? html`<div class="ts-sub-h"><span>${WATCH_PHONE_KEY_WORDS[key].title}</span>${phoneTag()}</div>`
      : nothing}
    ${renderPhoneKey(host, key)}`)}${camera ? renderCameraPlay(host) : nothing}`;
}

/** The line naming the camera's two streams, the ones a live tile plays:
 * a person picks one camera and both come with it. Nothing until the
 * integration has listed the cameras, or for a camera group. */
function renderCameraStreams(host: TileSettingsHost): TemplateResult | typeof nothing {
  const entityId = tileEntityId(host.tile);
  if (tileKind(entityId) !== "camera") return nothing;
  const rows = watchCameraRows(host.hass, () => host.requestUpdate());
  const streams = rows === undefined ? undefined : watchCameraStreamsFrom(rows, entityId);
  if (streams === undefined) return nothing;
  const name = (id: string) => {
    const friendly = host.hass.states[id]?.attributes?.friendly_name;
    return typeof friendly === "string" && friendly !== "" ? friendly : id;
  };
  const both = streams.sd !== undefined && streams.hd !== undefined && streams.sd !== streams.hd;
  const text = both
    ? html`<b>SD</b> ${name(streams.sd!)} · <b>HD</b> ${name(streams.hd!)}`
    : html`One stream: ${name(streams.sd ?? streams.hd ?? entityId)}. SD and HD play the same.`;
  return html`<div class="hint ts-streams" title=${both ? `${streams.sd} and ${streams.hd}` : entityId}>${text}</div>`;
}

/** The uiState key of the tile's Play box: the stream it plays, if any. */
const playKey = (host: TileSettingsHost) => `camera-play:${host.tileId}`;

/** Play buttons for the camera's SD and HD streams, and the box that plays
 * the one picked, with its size, codec and frame rate; then the stage's
 * live tiles switch. */
function renderCameraPlay(host: TileSettingsHost): TemplateResult {
  const entityId = tileEntityId(host.tile);
  const single = tileKind(entityId) === "camera";
  const rows = single ? watchCameraRows(host.hass, () => host.requestUpdate()) : undefined;
  const streams = rows === undefined ? undefined : watchCameraStreamsFrom(rows, entityId);
  const sd = streams?.sd ?? entityId;
  const hd = streams?.hd ?? entityId;
  const playing = host.uiState.get(playKey(host)) as "sd" | "hd" | undefined;
  const play = (which: "sd" | "hd" | undefined) => {
    if (which === undefined) host.uiState.delete(playKey(host));
    else host.uiState.set(playKey(host), which);
    host.requestUpdate();
  };
  const ratio = Number(host.tile.cameraAspectRatio);
  const wide = Number.isFinite(ratio) && ratio > 0 ? ratio > 1 : undefined;
  const box = Number.isFinite(ratio) && ratio > 0 ? Math.min(Math.max(ratio, 0.5), 4) : 16 / 9;
  const liveTiles = watchEditorLiveCameras();
  return html`
    ${single ? html`<div class="field ts-play"><span>Preview</span><div class="ts-play-btns">
      <button type="button" class="pe-chip ${playing === "sd" ? "on" : ""}" aria-pressed=${playing === "sd" ? "true" : "false"}
        @click=${() => play(playing === "sd" ? undefined : "sd")}>${playing === "sd" ? "Stop" : "Play SD"}</button>
      ${hd !== sd ? html`<button type="button" class="pe-chip ${playing === "hd" ? "on" : ""}" aria-pressed=${playing === "hd" ? "true" : "false"}
        @click=${() => play(playing === "hd" ? undefined : "hd")}>${playing === "hd" ? "Stop" : "Play HD"}</button>` : nothing}
    </div></div>
    ${playing === undefined ? nothing : html`<wa-camera-live class="ts-play-box" style=${`aspect-ratio:${box}`}
      .hass=${host.hass} .entity=${playing === "hd" ? hd : sd} .fit=${true} .info=${true} .wide=${wide}></wa-camera-live>`}
    <div class="hint ts-under">${isAndroidPlatform(host.platform)
      ? "Plays the stream here, in this browser, with its size, codec and frame rate."
      : "Plays the stream here, in this browser, with its size, codec and frame rate. The iPhone turns a sideways HD stream the same way."}</div>` : nothing}
    ${checkField("Live tiles in the editor", liveTiles, (on) => {
      setWatchEditorLiveCameras(on);
      host.requestUpdate();
    })}
    <div class="hint ts-under">Off by default. Plays every camera tile of ${isAndroidPlatform(host.platform) ? "a phone page" : "an iPhone page"} on its SD stream in the preview. Each one keeps a stream open while the editor shows the page. This browser keeps the switch.</div>`;
}

function renderPhoneKey(host: TileSettingsHost, key: WatchPhoneKey): TemplateResult {
  const tile = host.tile;
  const words = WATCH_PHONE_KEY_WORDS[key];
  const help = html`<div class="hint ts-under">${phoneWordsFor(host, words.help)}</div>`;
  switch (key) {
    case "cameraTileLive":
      return html`${checkField(words.label, watchCameraTileLive(tile), (on) =>
        commit(host, key, (d) => setWatchCameraTileLive(d, host.pageId, host.tileId, on)))}${help}`;
    case "cameraTileStream":
      return html`${segField(words.label, watchCameraTileStream(tile), WATCH_CAMERA_TILE_STREAM_CHOICES.map((c) => [c.value, c.label] as [string, string]), (v) =>
        commit(host, key, (d) => setWatchCameraTileStream(d, host.pageId, host.tileId, v)), { def: WATCH_CAMERA_TILE_STREAM_ABSENT })}${help}`;
    case "cameraFullScreenStream":
      return html`${segField(words.label, watchCameraFullScreenStream(tile), WATCH_CAMERA_FULL_SCREEN_CHOICES.map((c) => [c.value, c.label] as [string, string]), (v) =>
        commit(host, key, (d) => setWatchCameraFullScreenStream(d, host.pageId, host.tileId, v)), { def: WATCH_CAMERA_FULL_SCREEN_ABSENT })}${help}`;
    case "mediaArtwork":
      return html`${checkField(words.label, watchMediaArtwork(tile), (on) =>
        commit(host, key, (d) => setWatchMediaArtwork(d, host.pageId, host.tileId, on)))}${help}`;
    case "sensorChart": {
      const short = watchSensorChartShortNote(tile);
      return html`${menuField(words.label, watchSensorChartMenu(tile), (v) =>
        commit(host, key, (d) => setWatchSensorChart(d, host.pageId, host.tileId, v === WATCH_DEFAULT_CHOICE ? null : v)))}${help}
        ${short === undefined ? nothing : html`<div class="hint warn ts-under" role="status">${short}</div>`}`;
    }
  }
}

// ── opens ────────────────────────────────────────────────────────────────

function renderOpens(host: TileSettingsHost): TemplateResult {
  const link = watchPageLinkTarget(host.tile);
  if (link === undefined) return html``;
  const pool = watchLinkDocument(host);
  const targets = watchLinkTargetPages(pool, host.pageId, link.kind === "page" ? "pageLink" : "peekLink");
  const menu = watchLinkTargetMenu(pool, host.tile, targets, host.pageInHome);
  if (menu === undefined) return html``;
  const pick = (id: string) => {
    commit(host, "target", (d) => {
      // The pages and the old target's name as they are now: an edit just
      // before this one may have renamed either.
      const poolNow = watchLinkDocument(host, d);
      const now = watchLinkTargetPages(poolNow, host.pageId, link.kind === "page" ? "pageLink" : "peekLink");
      const page = now.find((p) => watchPageId(p) === id);
      if (page === undefined) return d;
      const old = watchLinkTargetMenu(poolNow, host.tile, now, host.pageInHome)?.oldTargetName;
      return setWatchPageLinkTarget(d, host.pageId, host.tileId, { id: watchPageId(page), name: watchStoredPageName(page) }, old);
    });
  };
  return html`
    ${targets.length === 0 && menu.options.length === 0
      ? html`<p class="hint keep">There is no other page this tile can open. Add a page first.</p>`
      : menuField(link.kind === "page" ? "Goes to" : "Peeks at", menu, pick)}
    <div class="hint ts-under">${link.kind === "page"
      ? "A tap goes to that page. A label that is the page's name follows it."
      : "A tap shows that page over this one, hidden pages included. A label that is the page's name follows it."}</div>
    ${renderPeekAnimation(host)}`;
}

/** Skip open and close animation, on a Peek page tile only. */
function renderPeekAnimation(host: TileSettingsHost): TemplateResult | typeof nothing {
  const skip = watchPeekSkipAnimation(host.tile);
  if (skip === undefined) return nothing;
  return html`
    ${checkField("Skip open and close animation", skip, (on) =>
      commit(host, "peekDisableAnimation", (d) => setWatchTilePeekSkipAnimation(d, host.pageId, host.tileId, on)))}
    <div class="hint ts-under">The page snaps in and out with no slide.</div>`;
}

// ── library tiles: target, request ───────────────────────────────────────

/** A Home map tile's Target card is its Map card: the floor and room it
 * draws, and how it draws them. */
const HOME_MAP_TARGET_TITLE = "Map";

const TARGET_HINTS: Readonly<Record<WatchLibraryKind, string>> = {
  httpAction: "A tap runs this action. A label that is the action's name follows it.",
  statusPage: "A tap opens this status page. A label that is the page's name follows it.",
};

/** The way from an HTTP action tile to the HTTP actions screen. */
function httpActionsLink(): TemplateResult {
  return linkButton("Open HTTP actions", "Go to the HTTP actions screen", goToWatchHttpActions);
}

/**
 * The Target of an HTTP action or status page tile: the catalog's
 * entries of its kind, the home's HTTP actions first (`http-library.ts`). A
 * target the list does not hold shows the tile's label and "Not on the
 * iPhone" ("Not in this watch's status pages" for a status page from the
 * watch's own record, "Not in the list" when the home's library is the only
 * list), and stays until another is picked. With no list of its kind the
 * tile shows its label and the line that says where the list comes from;
 * nothing can be picked. Where the HTTP actions screen could help (an empty
 * list, an action it should set up or one it no longer holds) it is a click
 * away.
 */
function renderTarget(host: TileSettingsHost): TemplateResult {
  if (isWatchHomeMapTile(host.tile)) return renderHomeMapFloor(host);
  const target = watchLibraryTarget(tileEntityId(host.tile));
  if (target === undefined) return html``;
  const words = WATCH_LIBRARY_WORDS[target.kind];
  const catalog = host.catalog;
  if (catalog === undefined || !watchCatalogKnows(catalog, target.kind)) {
    // With no label of its own, the name the watch shows ("Action",
    // "Status Page").
    const label = watchTileTextSettings(host.tile).label;
    const shown = label !== undefined && label.trim() !== "" ? label : (watchLibraryTileFallbackName(tileEntityId(host.tile), undefined) ?? words.one);
    return html`<div class="ts-target-now">${shown}</div>
      <div class="hint keep ts-under">${WATCH_NO_CATALOG_TEXT}</div>`;
  }
  const menu = watchLibraryTargetMenu(host.tile, catalog, hostDevice(host));
  if (menu === undefined) return html``;
  const pick = (id: string) =>
    commit(host, "target", (d) => {
      // The catalog, the tile and the old target's name as they are when the
      // pick lands: the catalog may have moved while the menu was open.
      const now = host.catalog;
      const entry = findWatchCatalogEntry(now, target.kind, id);
      const current = watchLibraryTarget(tileEntityId(host.tile));
      if (entry === undefined || current === undefined) return d;
      const old = findWatchCatalogEntry(now, current.kind, current.id)?.name;
      return setWatchLibraryTileTarget(d, host.pageId, host.tileId, target.kind, entry, old === undefined ? [] : [old]);
    });
  const warning = menu.current === undefined ? undefined : watchCatalogWarning(target.kind, menu.current);
  // The watch's own status pages are not listed by the iPhone, nor is the
  // home's HTTP action library.
  const listed = watchCatalogListedFor(catalog, target.kind);
  const onlyMissing = menu.options.every((o) => o.disabled === true);
  const http = target.kind === "httpAction" && watchHttpScreenOffered(catalog);
  const current = menu.current as WatchCatalogHTTPAction | undefined;
  const screenHelps = http && (current === undefined ? catalog.httpLibrary === "held" || onlyMissing : current.source === "home" && current.needsSetup);
  return html`
    ${menu.options.length === 0
      ? html`<p class="hint keep">${http ? WATCH_NO_HTTP_ACTIONS_TEXT
        : watchLibraryLister(catalog, target.kind) === "The iPhone" ? `The iPhone's list has no ${words.many}.` : `This ${hostDeviceNoun(host)} has no ${words.many} yet.`}</p>`
      : menuField(words.one, menu, pick)}
    ${warning === undefined ? nothing : html`<div class="hint warn ts-under">${warning}.</div>`}
    <div class="hint ts-under">${onlyMissing ? nothing : TARGET_HINTS[target.kind]}${listed === undefined ? nothing : html` ${listed}`}</div>
    ${screenHelps ? html`<div class="ts-under">${httpActionsLink()}</div>` : nothing}`;
}

/** The size of each Look picture in the Map card, in CSS pixels. */
const HOME_MAP_PICTURE = { width: 96, height: 64 } as const;

/**
 * The Map card of a Home map tile. The Floor: the home map's floors with a
 * room. A floor the map no longer has shows as "Not on the map" and stays
 * until another is picked. With no map (none yet, or not read) the line
 * says where one comes from; nothing can be picked.
 *
 * Then the Room; whether the tile follows the home style (the map's own,
 * set in the Home map's Style), with Use the home style once it has a look
 * of its own; the Look as small pictures, each the tile's own floor (cut
 * to its room) in that look with the lights as they are now, the tile's
 * other options applied, and pointing at one tries it on the tile; the Turn
 * of the model looks; Room names; Devices; Furniture; Light glow; and on
 * the iPhone, Tap lights. Each shows the tile's value by the tile rule (its
 * own key, else the home style, else the default), and every edit goes
 * through its pure setter in `home-map-tile.ts`, which stores a key only
 * where the choice differs from the home style.
 */
function renderHomeMapFloor(host: TileSettingsHost): TemplateResult {
  if (watchHomeMapFloorMenu(host.tile, host.homeMap) === undefined) return renderHomeMapPlace(host);
  return html`${renderHomeMapPlace(host)}${renderHomeMapLooks(host)}`;
}

/**
 * The Floor and Room of a Home map tile's Map card, or with no map the
 * floor's name and the line that says where a map comes from. A map page's
 * Map card (`page-editor.ts`) draws these alone at its top.
 */
export function renderHomeMapPlace(host: TileSettingsHost): TemplateResult {
  const menu = watchHomeMapFloorMenu(host.tile, host.homeMap);
  if (menu === undefined) {
    return html`<div class="ts-target-now">${watchHomeMapFloorSummary(host.tile, host.homeMap) || "Home map"}</div>
      <div class="hint keep ts-under">${WATCH_HOME_MAP_NO_MAP_TEXT}</div>`;
  }
  const at = () => [host.pageId, host.tileId] as const;
  const pick = (floorId: string) => commit(host, "target", (d) => setWatchHomeMapFloor(d, ...at(), floorId));
  // One room of the floor, or the whole floor (the key removed).
  const rooms = watchHomeMapRoomMenu(host.tile, host.homeMap);
  const room = rooms === undefined
    ? nothing
    : html`${menuField("Room", rooms, (roomId) =>
        commit(host, "homeMapRoomId", (d) => setWatchHomeMapRoom(d, ...at(), roomId)))}
      <div class="hint ts-under">${WATCH_HOME_MAP_ROOM_HINT}</div>`;
  return html`${menuField("Floor", menu, pick)}
    <div class="hint ts-under">${WATCH_HOME_MAP_FLOOR_HINT}</div>
    ${room}`;
}

/**
 * The rest of a Home map tile's Map card: whether it follows the home
 * style, the Look, the Turn, Room names, Devices, Furniture, Light glow and,
 * on the iPhone, Tap lights. A map page's Map card draws these under its
 * "On the watch" label with `tapLights` false, since the iPhone draws that
 * page as the live map and never the tile. Nothing while there is no map.
 */
export function renderHomeMapLooks(host: TileSettingsHost, opts: { tapLights?: boolean } = {}): TemplateResult | typeof nothing {
  if (watchHomeMapFloorMenu(host.tile, host.homeMap) === undefined) return nothing;
  const keyed = host.tile as WatchPageTile & Record<string, unknown>;
  const at = () => [host.pageId, host.tileId] as const;
  const iphone = hostDevice(host) === "iphone";
  // Only the iPhone's tile takes a tap on a light; the watch's is too small.
  const tapLights = iphone && opts.tapLights !== false
    ? html`${checkField("Tap lights", watchHomeMapTapsLights(keyed), (on) =>
        commit(host, "homeMapTapLights", (d) => setWatchHomeMapTapLights(d, ...at(), on)))}
      <div class="hint ts-under">${WATCH_HOME_MAP_TAP_LIGHTS_HINT}</div>`
    : nothing;
  // Every look key resolved by the tile rule, and written only where the
  // choice differs from the home style (`home-map-tile.ts`).
  const home = host.homeMap;
  const style = homeStyleOf(home);
  const options = watchHomeMapArtOptions(keyed, home);
  const look = options.look;
  const follows = watchHomeMapFollowsHomeStyle(keyed);
  const homeStyle = html`<div class="ts-with-link"><span class="hint keep">${follows ? WATCH_HOME_MAP_FOLLOWS_TEXT : "Has its own look"}</span>
      ${follows ? nothing : linkButton(WATCH_HOME_MAP_USE_HOME_STYLE_TEXT, "Take this tile's own choices away, so it draws the home style",
        () => commit(host, "homeMapStyle", (d) => useWatchHomeMapHomeStyle(d, ...at())))}</div>
    <div class="hint ts-under">${WATCH_HOME_MAP_HOME_STYLE_HINT}</div>`;
  // Each look drawn as the tile would draw it, on its own ground.
  const floor = watchHomeMapDrawnFloor(keyed, host.homeMap);
  const states = host.hass?.states as HomeMapStates | undefined;
  const picture = (value: WatchHomeMapLook) => () => {
    if (floor === undefined || floor.rooms.length === 0) return nothing;
    const { width, height } = HOME_MAP_PICTURE;
    const art = homeTileArt({
      floor, states, ...options, look: value, tapLights: options.tapLights && iphone,
      width: width - 8, height: height - 8, tileHeight: height, icons: host.icons,
    });
    return html`<svg class="ts-hm-look" viewBox=${`0 0 ${width} ${height}`} width=${width} height=${height}
      style=${`background:${homeTileGround(value, 0.5)}`}><g transform="translate(4 4)">${art}</g></svg>`;
  };
  const looks = WATCH_HOME_MAP_LOOKS.map(([value, label]) => ({ value, label, picture: picture(value) }));
  const lookEdit = (v: WatchHomeMapLook) => (d: WatchPagesDocument) => setWatchHomeMapLook(d, ...at(), v, home);
  const turn = isWatchHomeMapModelLook(look)
    ? html`${typingField(host, "homeMapTurn", sliderField("Turn", options.turn, (v) =>
        commit(host, "homeMapTurn", (d) => setWatchHomeMapTurn(d, ...at(), v, home), { typing: true }), {
        min: -180, max: 180, step: 1, def: style.turn, unit: "°",
      }), options.turn)}
      <div class="hint ts-under">${WATCH_HOME_MAP_OPTION_HINTS.turn}</div>`
    : nothing;
  return html`${homeStyle}
    ${pictureChoice("Look", look, looks, (v) => commit(host, "homeMapLook", lookEdit(v)), {
      def: style.look, size: "map", trial: tileTrial(host, "Look", lookEdit),
    })}
    <div class="hint ts-under">${WATCH_HOME_MAP_LOOK_HINTS[look]}</div>
    ${turn}
    ${checkField("Room names", options.names, (on) =>
      commit(host, "homeMapNames", (d) => setWatchHomeMapNames(d, ...at(), on, home)), style.names)}
    <div class="hint ts-under">${WATCH_HOME_MAP_OPTION_HINTS.names}</div>
    ${segField("Devices", options.devices, WATCH_HOME_MAP_DEVICES, (v) =>
      commit(host, "homeMapDevices", (d) => setWatchHomeMapDevices(d, ...at(), v, home)), { def: style.devices })}
    <div class="hint ts-under">${WATCH_HOME_MAP_DEVICES_HINTS[options.devices]}</div>
    ${checkField("Furniture", options.furniture, (on) =>
      commit(host, "homeMapFurniture", (d) => setWatchHomeMapFurniture(d, ...at(), on, home)), style.furniture)}
    <div class="hint ts-under">${WATCH_HOME_MAP_OPTION_HINTS.furniture}</div>
    ${checkField("Light glow", options.glow, (on) =>
      commit(host, "homeMapGlow", (d) => setWatchHomeMapGlow(d, ...at(), on, home)), style.glow)}
    <div class="hint ts-under">${WATCH_HOME_MAP_OPTION_HINTS.glow}</div>
    ${tapLights}`;
}

/** The line under Show reply, naming the device showing the page. */
function replyHint(reply: WatchHTTPReply | "off", device: string): string {
  switch (reply) {
    case "off": return `The ${device} stays quiet after a successful run. Failures always show their error.`;
    case "toast": return "After each successful run, a banner shows the reply. Failures always show their error.";
    case "tileValue": return "The tile shows the value from its last run in place of its icon. Successful runs show no banner.";
  }
}

/** The Request task of an HTTP action tile: how the reply shows, the
 * banner's seconds, and the Tile Value rows. */
function renderRequest(host: TileSettingsHost): TemplateResult {
  const tile = host.tile;
  const target = watchLibraryTarget(tileEntityId(tile));
  const action = target === undefined ? undefined : findWatchCatalogEntry(host.catalog, "httpAction", target.id);
  const r = watchHTTPRequestSettings(tile);
  const pickReply = (v: string) =>
    commit(host, "httpReply", (d) => setWatchTileHTTPReply(d, host.pageId, host.tileId, v === WATCH_HTTP_REPLY_OFF ? null : (v as WatchHTTPReply)));
  return html`
    ${menuField("Show reply", watchHTTPReplyMenu(tile, action, host.catalog, hostDevice(host)), pickReply)}
    <div class="hint ts-under">${replyHint(r.reply ?? "off", hostDeviceNoun(host))}</div>
    ${r.reply === "toast"
      ? menuField("Banner for", watchHTTPBannerSecondsMenu(r.toastSeconds), (v) =>
          commit(host, "httpToastSeconds", (d) => setWatchTileHTTPToastSeconds(d, host.pageId, host.tileId, Number(v))))
      : nothing}
    ${r.reply === "tileValue" ? renderTileValue(host, r) : nothing}`;
}

/** The Tile Value rows, as the phone has them. */
function renderTileValue(host: TileSettingsHost, r: ReturnType<typeof watchHTTPRequestSettings>): TemplateResult {
  const P = () => [host.pageId, host.tileId] as const;
  const R = WATCH_HTTP_VALUE_RANGES;
  const fontSize = typedNumber(typed(host, "httpFontSize"), r.fontSize);
  const lines = typedNumber(typed(host, "httpLines"), r.lineLimit);
  const setFontSize = (v: number | undefined) =>
    commit(host, "httpFontSize", (d) => setWatchTileHTTPValueFontSize(d, ...P(), v ?? null), {
      typing: true,
      ...(v === undefined ? {} : reasonOf(watchWholeRefusal(v, R.fontSize.min, R.fontSize.max))),
    });
  const setLines = (v: number | undefined) =>
    commit(host, "httpLines", (d) => setWatchTileHTTPValueLineLimit(d, ...P(), v ?? null), {
      typing: true,
      ...(v === undefined ? {} : reasonOf(watchWholeRefusal(v, R.lineLimit.min, R.lineLimit.max))),
    });
  const color = typed(host, "httpColor") ?? r.color;
  const setColor = (v: string | undefined) => {
    if (v === undefined) commit(host, "httpColor", (d) => setWatchTileHTTPValueColor(d, ...P(), null));
    else commit(host, "httpColor", (d) => setWatchTileHTTPValueColor(d, ...P(), v), { typing: true, ...reasonOf(watchColorRefusal(v, hostDevice(host))) });
    host.requestUpdate();
  };
  const refresh = watchHTTPRefreshMenu(r.refresh);
  return html`<div class="ts-sub">
    <div class="ts-sub-h"><span>Tile value</span></div>
    ${menuField("Auto-refresh", refresh, (v) =>
      commit(host, "httpRefresh", (d) => setWatchTileHTTPRefresh(d, ...P(), v === "off" || v === "onOpen" ? v : Number(v))))}
    <div class="hint ts-under">Once each time the page opens, or on a timer while it is open. Short intervals use more battery.</div>
    ${checkField("Refresh on pull", r.refreshOnPull, (on) => commit(host, "httpRefreshOnPull", (d) => setWatchTileHTTPRefreshOnPull(d, ...P(), on)))}
    ${checkField("Show name", r.showName, (on) => commit(host, "httpShowName", (d) => setWatchTileHTTPShowName(d, ...P(), on)))}
    <div class="hint ts-under">Captions the value with the tile's name.</div>
    ${typingField(host, "httpFontSize", html`<div class="ts-with-link">
      ${numberField("Text size", fontSize, setFontSize, { step: 1, min: R.fontSize.min, max: R.fontSize.max, optional: true, placeholder: "Auto", unit: "pt", rawTyping: true })}
      ${r.fontSize === undefined ? nothing : linkButton("Auto", `Let the ${hostDeviceNoun(host)} size the value`, () => commit(host, "httpFontSize", (d) => setWatchTileHTTPValueFontSize(d, ...P(), null)))}
    </div>`, r.fontSize)}
    ${typingField(host, "httpLines", html`<div class="ts-with-link">
      ${numberField("Lines", lines, setLines, { step: 1, min: R.lineLimit.min, max: R.lineLimit.max, optional: true, placeholder: "Auto", rawTyping: true })}
      ${r.lineLimit === undefined ? nothing : linkButton("Auto", "More lines on taller tiles", () => commit(host, "httpLines", (d) => setWatchTileHTTPValueLineLimit(d, ...P(), null)))}
    </div>`, r.lineLimit)}
    ${typingField(host, "httpLineSpacing", sliderField("Line spacing", r.lineSpacing, (v) =>
      commit(host, "httpLineSpacing", (d) => setWatchTileHTTPValueLineSpacing(d, ...P(), v), { typing: true }), {
      min: R.lineSpacing.min, max: R.lineSpacing.max, step: 1, def: 0, unit: "pt",
    }), r.lineSpacing)}
    ${typingField(host, "httpOffsetY", sliderField("Vertical position", r.offsetY, (v) =>
      commit(host, "httpOffsetY", (d) => setWatchTileHTTPValueOffsetY(d, ...P(), v), { typing: true }), {
      min: R.offsetY.min, max: R.offsetY.max, step: 1, def: 0, unit: "pt",
    }), r.offsetY)}
    <div class="hint ts-under">Below 0 moves the value up, above 0 down.</div>
    ${typingField(host, "httpColor", html`<div class="ts-no-alpha">${colorField("Text color", color, setColor, true, undefined, { switchOn: r.color !== undefined })}</div>`)}
    <div class="hint ts-under">${r.color === undefined ? `Off: the ${hostDeviceNoun(host)}'s own text color.` : `On: this color. Switch it off for the ${hostDeviceNoun(host)}'s own.`}</div>
  </div>`;
}

// ── icon and color ───────────────────────────────────────────────────────

/** The names the symbol provider lists, as a set; undefined while they
 * load. */
function knownSymbols(host: TileSettingsHost): Set<string> | undefined {
  const names = host.icons.names();
  return names === undefined ? undefined : symbolNameSet(names);
}

/** The name stored for a picked or typed symbol (`watchStorageIconName`),
 * against the names as they are when it is stored. */
function storedSymbol(host: TileSettingsHost, name: string): string {
  const trimmed = name.trim();
  if (trimmed === "") return "";
  const known = knownSymbols(host);
  return watchStorageIconName(trimmed, (symbol) => known?.has(symbol) === true);
}

/**
 * A `.fill` name stored before the symbol list was in could not be checked
 * against it, so it was stored as given. Once the list is in, it becomes what
 * the phone stores, if the tile still has it; in the same run of edits when
 * that run is still going.
 */
function stripFillWhenListed(host: TileSettingsHost): void {
  const key = `${KEY}:fill:${host.tileId.toUpperCase()}`;
  const pending = host.uiState.get(key);
  if (typeof pending !== "string" || knownSymbols(host) === undefined || host.busy) return;
  host.uiState.delete(key);
  const stripped = storedSymbol(host, pending);
  if (stripped === pending || watchTileIconSettings(host.tile).icon !== pending) return;
  // After the draw: an edit asks for another one.
  queueMicrotask(() =>
    commit(host, "icon", (d) => (watchTileIconSettings(host.tile).icon === pending ? setWatchTileIcon(d, host.pageId, host.tileId, stripped) : d), { typing: true }));
}

/** The icon itself: the symbol box, with No icon and Default under it. */
function renderIconGlyph(host: TileSettingsHost, compact = false): TemplateResult {
  const s = watchTileIconSettings(host.tile);
  const defaults = kindDefaults(host);
  const many = host.picked !== undefined;
  // The typed-fill bookkeeping is one tile's.
  if (!many) stripFillWhenListed(host);
  // A rule's style is at its default only with no icon of its own. With
  // several tiles picked, a chip is on when it is on for every one of them.
  const atDefault = (): boolean => {
    const icon = watchTileIconSettings(host.tile).icon;
    const def = kindDefaults(host).icon;
    return icon === undefined || (host.domainStyle !== true && def !== undefined && icon === def);
  };
  const noIconOn = everyPicked(host, () => watchTileIconSettings(host.tile).icon === "");
  const defaultOn = !noIconOn && everyPicked(host, () => atDefault() && watchTileIconSettings(host.tile).icon !== "");
  const mixed = pickedMixed(host, (t) => watchTileIconSettings(t).icon);

  // Every icon comes from the list now, picked or typed into its search, so
  // each one is a step of its own.
  const setIcon = (name: string) => {
    const value = storedSymbol(host, name);
    if (!many && knownSymbols(host) === undefined && value.includes(".fill")) host.uiState.set(`${KEY}:fill:${host.tileId.toUpperCase()}`, value);
    host.endCoalesce();
    commit(host, "icon", (d) => setWatchTileIcon(d, host.pageId, host.tileId, value));
  };
  const noIcon = () => commit(host, "icon", (d) => setWatchTileIcon(d, host.pageId, host.tileId, ""));
  // Made when it runs, so each picked tile gets its own kind's icon.
  const defaultIcon = () => commit(host, "icon", (d) => watchTileDefaultIconEdit(host)(d));
  const chips = html`<div class="ts-after" role="group" aria-label="Icon">
      <button type="button" class="pe-chip ${noIconOn ? "on" : ""}" aria-pressed=${noIconOn ? "true" : "false"} @click=${noIcon}>No icon</button>
      <button type="button" class="pe-chip ${defaultOn ? "on" : ""}" aria-pressed=${defaultOn ? "true" : "false"}
        title=${host.domainStyle === true ? `No icon of its own: the ${hostDeviceNoun(host)} draws its default` : defaults.icon === undefined ? `The ${hostDeviceNoun(host)} picks the icon` : `The default for this kind of tile: ${defaults.icon}`}
        @click=${defaultIcon}>Default</button>
    </div>`;
  return html`
    ${symbolField(
      { icons: host.icons, symbols: host.symbols, device: hostDevice(host), platform: host.platform },
      mixed ? "" : (s.icon ?? ""),
      setIcon,
      `pe:ts:symbol`,
      // The chips under the box are the way back to none and to the default,
      // so the box carries no x of its own.
      {
        clearable: false,
        // The icon as it draws: in its own color, else the tile's.
        tint: oneLook(host) && s.glyphColor !== undefined ? watchColorEnds(s.glyphColor)?.from : watchColorEnds(s.color ?? defaults.color)?.from,
        // In the top card the field is one small box, its list a dropdown, and
        // the chips the list's first row.
        ...(compact ? { label: "", menuLead: chips } : {}),
        emptyText: mixed ? MIXED_WORD : s.icon === "" ? "No icon" : defaults.icon === undefined ? "Default" : `Default (${defaults.icon})`,
        ...(!mixed && s.icon === undefined && defaults.icon !== undefined ? { emptyGlyph: defaults.icon } : {}),
      },
    )}
    ${compact ? nothing : chips}`;
}

/**
 * Whether the tile draws no icon in any state: No icon picked and no state
 * with an icon of its own. The renderer draws a state's own icon before it
 * looks at the tile's (`one-look/render.ts`), so a state icon still gives a
 * No icon tile a glyph to size, shadow and glow; only with neither do those
 * rows do nothing.
 */
export function watchTileDrawsNoIcon(tile: WatchPageTile): boolean {
  if (watchTileIconSettings(tile).icon !== "") return false;
  const own = tile.stateIcons;
  return !(typeof own === "object" && own !== null && Object.values(own).some((v) => typeof v === "string" && v !== ""));
}

/** The one line that stands where the icon's own rows were. */
export const NO_ICON_NOTE = "No icon, so its size, shadow and animation do nothing.";

/** The one line that stands where the Glow rows were. */
export const NO_ICON_GLOW_NOTE = "No icon, so there is nothing to glow.";

/** What the icon's shadow reads, for Mixed. */
const ICON_SHADOW_READ = (t: WatchPageTile) => watchTileIconSettings(t).iconShadow;

/** The icon's size and shadow, or the line that says why they are gone. */
function renderIconLook(host: TileSettingsHost): TemplateResult {
  if (everyPicked(host, () => watchTileDrawsNoIcon(host.tile))) return html`<div class="hint keep ts-gone">${NO_ICON_NOTE}</div>`;
  const s = watchTileIconSettings(host.tile);
  return html`
    ${renderIconSize(host)}
    ${checkRow("Icon shadow", s.iconShadow, pickedMixed(host, ICON_SHADOW_READ),
      (on) => commit(host, "iconShadow", (d) => setWatchTileIconShadow(d, host.pageId, host.tileId, on)))}`;
}

/** Whether the Glow rows are offered: One Look draws the glow, and a rule's
 * style holds none. */
function glowOffered(host: TileSettingsHost): boolean {
  return oneLook(host) && host.domainStyle !== true;
}

/** The glow, or the line that says why it is gone. */
function renderGlowPart(host: TileSettingsHost): TemplateResult | typeof nothing {
  return everyPicked(host, () => watchTileDrawsNoIcon(host.tile)) ? html`<div class="hint keep ts-gone">${NO_ICON_GLOW_NOTE}</div>` : renderIconGlow(host);
}

/** Whether When it is off has a row: Dim when off for a kind that dims, or
 * Animate while on for a kind that animates and an icon to move. */
function whenOffShown(host: TileSettingsHost): boolean {
  const s = watchTileIconSettings(host.tile);
  return (s.dimWhenOff.applies && host.domainStyle !== true) || (s.activeAnimation.shown && !watchTileDrawsNoIcon(host.tile));
}

/** When it is off: Dim or Keep color, then Animate while on. */
function renderWhenOff(host: TileSettingsHost): TemplateResult {
  const s = watchTileIconSettings(host.tile);
  // With several tiles picked, a row only where every one of them has it.
  const dims = everyPicked(host, () => watchTileIconSettings(host.tile).dimWhenOff.applies);
  const animates = everyPicked(host, () => watchTileIconSettings(host.tile).activeAnimation.shown && !watchTileDrawsNoIcon(host.tile));
  return html`
    ${dims && host.domainStyle !== true ? renderDimWhenOff(host, s.dimWhenOff.value) : nothing}
    ${!animates ? nothing
      // One Look never moves the icon for being on: the switch is greyed.
      : oneLook(host) ? greyed(ONE_LOOK_ANIMATE_REASON, checkField("Animate while on", s.activeAnimation.value, () => {}))
      : renderActiveAnimation(host, s.activeAnimation.stored)}`;
}

/** Tap animation: how the icon moves when the tile is tapped. */
function renderTapAnimation(host: TileSettingsHost): TemplateResult {
  const s = watchTileIconSettings(host.tile);
  const animation = watchChoiceMenu(WATCH_ICON_TAP_ANIMATIONS, s.tapAnimation);
  const unknownAnimation = s.tapAnimationStored !== undefined && s.tapAnimationStored !== s.tapAnimation ? s.tapAnimationStored : undefined;
  return html`
    ${menuField("Tap animation", mixedMenu(animation, pickedMixed(host, (t) => watchTileIconSettings(t).tapAnimation)), (v) =>
      commit(host, "tapAnimation", (d) => setWatchTileTapAnimation(d, host.pageId, host.tileId, v)))}
    <div class="hint ts-under">How the icon moves when the tile is tapped.${unknownAnimation === undefined
      ? nothing
      : html` Stored as "${unknownAnimation}", which the ${hostDeviceNoun(host)} plays as Bounce; it stays until another is picked.`}</div>`;
}

/** The Icon and color card of a smart rule's style: its parts in groups, a
 * hairline between each (the tile inspector stands each part under its own
 * heading instead, `renderTileInspector`). */
function renderIcon(host: TileSettingsHost): TemplateResult {
  const domain = host.domainStyle === true;
  return html`
    <div class="ts-group">${renderIconGlyph(host)}</div>
    <div class="ts-group">${renderTileColor(host, kindDefaults(host).color)}</div>
    ${domain ? nothing : html`<div class="ts-group">${renderStateIcons(host)}</div>`}
    <div class="ts-group">${renderIconLook(host)}</div>
    ${glowOffered(host) ? html`<div class="ts-group">${renderGlowPart(host)}</div>` : nothing}
    <div class="ts-group">${whenOffShown(host) ? renderWhenOff(host) : nothing}${everyPicked(host, () => watchTileDrawsNoIcon(host.tile)) ? nothing : renderTapAnimation(host)}</div>`;
}

/** The Glow switch's words. */
export const GLOW_SWITCH_LABEL = "Glow icon when on";

/**
 * The icon's glow under One Look: one large picture of the tile on, its
 * glow as stored, then one switch, Glow icon when on (stored as `auto`, off
 * as `off`), and while it glows its size, its brightness and its color
 * (white, the tile's color, the theme's swatches or a custom one). Jesse
 * swapped the three small When on / Always / Off pictures for the switch on
 * 2026-10-26; a tile stored as Always (`on`) reads as on and keeps it until
 * the switch is pressed.
 */
function renderIconGlow(host: TileSettingsHost, only?: "switch" | "rest"): TemplateResult | typeof nothing {
  const glow = watchTileIconGlow(host.tile);
  const now = () => watchTileIconGlow(host.tile);
  // Each edit reads the glow when it runs, so with several tiles picked each
  // keeps its own glow but for what is changed.
  const glowEdit = (next: (g: OneLookGlyphGlow) => OneLookGlyphGlow) => (d: WatchPagesDocument) =>
    setWatchTileIconGlow(d, host.pageId, host.tileId, next(now()));
  const write = (setting: string, next: (g: OneLookGlyphGlow) => OneLookGlyphGlow, typing = false) =>
    commit(host, setting, glowEdit(next), { typing });
  const mixed = (read: (g: OneLookGlyphGlow) => unknown) => pickedMixed(host, (t) => read(watchTileIconGlow(t)));
  const colourMixed = mixed((g) => g.colour);
  // A color edit that leaves a tile already in that color as it is.
  const colourEdit = (kind: "white" | "tile") => (d: WatchPagesDocument) =>
    (now().colour.kind === kind ? d : glowEdit((g) => ({ ...g, colour: { kind } }))(d));
  const customEdit = (value: string) => {
    const rgb = oneLookParseHex(value);
    return rgb === undefined ? (d: WatchPagesDocument) => d : glowEdit((g) => ({ ...g, colour: { kind: "custom", rgb } }));
  };
  const theme = watchAddThemeOf(host.page);
  const colourValue = glow.colour.kind === "custom" ? oneLookHex(glow.colour.rgb) : undefined;
  const tileOn = glow.colour.kind === "tile";
  const custom = (value: string | undefined) => {
    const reason = watchColorRefusal(value, hostDevice(host));
    const rgb = value === undefined ? undefined : oneLookParseHex(value);
    if (reason !== undefined || rgb === undefined) return commit(host, "glowColor", (d) => d, { reason: reason ?? "Pick a color." });
    write("glowColor", (g) => ({ ...g, colour: { kind: "custom", rgb } }), true);
  };
  const pickHex = (value: string) => {
    if (oneLookParseHex(value) !== undefined) commit(host, "glowColor", customEdit(value));
  };
  const modeEdit = (mode: OneLookGlowMode) => glowEdit((g) => ({ ...g, mode }));
  const glows = (g: OneLookGlyphGlow) => g.mode !== "off";
  const turn = (on: boolean) => commit(host, "glowMode", modeEdit(on ? "auto" : "off"));
  // What is on the tile has the switch in the icon's row, the rest under More.
  if (only === "switch") return rowChip("Glow", GLOW_SWITCH_LABEL, glows(glow), mixed(glows), turn);
  const lead = only === "rest" ? nothing : checkRow(GLOW_SWITCH_LABEL, glows(glow), mixed(glows), turn);
  if (only === "rest" && everyPicked(host, () => now().mode === "off")) return nothing;
  return html`${lead}
    <div class="hint ts-under">${glow.mode === "on"
      ? "This tile glows while it is off too. Switch off and on again to glow only while on."
      : "The icon glows while the tile is on. Never over a picture."}</div>
    ${everyPicked(host, () => now().mode === "off") ? nothing : html`
      ${mixedRow(mixed((g) => g.size), typingField(host, "glowSize", sliderField("Size", glow.size, (v) => write("glowSize", (g) => ({ ...g, size: v }), true), {
        min: ONE_LOOK_GLOW_SIZE_RANGE[0], max: ONE_LOOK_GLOW_SIZE_RANGE[1], step: 5, def: ONE_LOOK_NATIVE_GLOW.size, unit: "%",
      }), glow.size))}
      ${mixedRow(mixed((g) => g.brightness), typingField(host, "glowBrightness", sliderField("Brightness", glow.brightness, (v) => write("glowBrightness", (g) => ({ ...g, brightness: v }), true), {
        min: ONE_LOOK_GLOW_BRIGHTNESS_RANGE[0], max: ONE_LOOK_GLOW_BRIGHTNESS_RANGE[1], step: 5, def: ONE_LOOK_NATIVE_GLOW.brightness, unit: "%",
      }), glow.brightness))}
      <div class="hint ts-under">100% is the tile's own glow. Off and on keep their difference.</div>
      ${colorPickerView({
        label: "Glow color",
        color: colourValue,
        swatches: watchThemeSwatches(theme, false),
        swatchesLabel: `Glow color: ${watchThemeDisplayName(theme)} colors`,
        pickSwatch: pickHex,
        default: {
          title: "White, the tile's own glow",
          on: glow.colour.kind === "white",
          pick: () => commit(host, "glowColor", colourEdit("white")),
        },
        tile: {
          title: "The tile's own color",
          on: tileOn,
          pick: () => commit(host, "glowColor", colourEdit("tile")),
        },
        custom: { shown: typed(host, "glowColor") ?? (colourMixed ? undefined : colourValue), pick: custom },
        mixed: colourMixed,
        trial: colorTrial(host, "Glow color", { swatch: customEdit, default: colourEdit("white"), tile: colourEdit("tile") }),
        wrap: (body) => typingField(host, "glowColor", body),
      })}`}`;
}

/** Dim when off, for a kind whose table entry has it. One Look dims only a
 * light (a dark gray tile, its bulb in its color); on any other kind the
 * tile keeps its color, so the switch is greyed there. */
function renderDimWhenOff(host: TileSettingsHost, value: boolean): TemplateResult {
  // Dim or Keep color: the Dim when off switch's key and values, `dimWhenOff`
  // removed for Dim and false for Keep color. Pointing at one tries it, and
  // pointing at this row shows the tile off on the stage (`onInspectorHover`).
  const edit = (dim: boolean) => (d: WatchPagesDocument) => setWatchTileDimWhenOff(d, host.pageId, host.tileId, dim);
  const row = segChoice<"dim" | "keep">("When off", value ? "dim" : "keep", [
    { value: "dim", label: "Dim" },
    { value: "keep", label: "Keep color" },
  ], (v) => commit(host, "dimWhenOff", edit(v === "dim")), {
    def: "dim",
    mixed: pickedMixed(host, (t) => watchTileIconSettings(t).dimWhenOff.value),
    trial: tileTrial<"dim" | "keep">(host, "When off", (v) => edit(v === "dim")),
  });
  if (!oneLook(host)) return html`${row}<div class="hint">The tile dims while it is off, or keeps its color.</div>`;
  return oneLookDims(host.tile) ? html`${row}<div class="hint">${ONE_LOOK_DIM_LIGHT_NOTE}</div>` : greyed(ONE_LOOK_DIM_OFF_REASON, row);
}

/** Animate while on, for a kind the watch animates: the switch writes
 * `true` or `false`, Use the default removes the key. */
function renderActiveAnimation(host: TileSettingsHost, stored: boolean | undefined): TemplateResult {
  const set = (value: boolean | null) =>
    commit(host, "activeAnimation", (d) => setWatchTileActiveIconAnimation(d, host.pageId, host.tileId, value));
  const own = stored !== undefined || somePicked(host, () => watchTileIconSettings(host.tile).activeAnimation.stored !== undefined);
  return html`${checkRow("Animate while on", watchTileIconSettings(host.tile).activeAnimation.value, pickedMixed(host, (t) => watchTileIconSettings(t).activeAnimation.value), (on) => set(on))}
    <div class="hint ts-under">${watchActiveAnimationNote(host.tile)}
      ${!own ? nothing : linkButton("Reset", "Remove this tile's own setting", () => set(null))}</div>`;
}

/** The tile's color. */
/** The Color part's heading on a Clear photo tile: the tile is graphite
 * there, and its color only lights the glow and the rim while it is on. */
export const CLEAR_GLOW_COLOR_TITLE = "Glow color";

/** Under the Glow color of a Clear photo light: a light that says its color
 * glows in it (the apps' `PhotoTint.knowsColour`), so this color counts only
 * while it is white or says none. */
export const CLEAR_GLOW_LIGHT_NOTE = "A color light glows in its own color. This color is used when it is white or not a light.";

/** Under the Glow color of a Clear photo tile that is not a light. */
export const CLEAR_GLOW_NOTE = "The tile glows in this color while it is on.";

/** Under the Glow color while it holds a gradient: one glow color, the first. */
export const CLEAR_GLOW_GRADIENT_NOTE = "A gradient glows in its first color.";

/**
 * Whether every picked tile draws its photo in the Clear look: One Look, a
 * photo, and the Clear look. There the tile's fill is graphite, and its
 * color is only the glow and the rim (`OneLookPhotoClear.colour` in the
 * apps), so the Color part reads as Glow color.
 */
export function clearPhotoTile(host: TileSettingsHost): boolean {
  return oneLook(host)
    && everyPicked(host, () => watchTileIconPhotoId(host.tile) !== undefined && watchTileIconPhotoLook(host.tile) === "clear");
}

/** The tile's Solid or Gradient switch, or undefined on a Clear photo tile,
 * whose color is one glow color, unless it holds a gradient now so it can be
 * put back. Each tile's own color in the form picked: with several tiles
 * picked, each keeps its color. The rainbow is one of the gradients already. */
function tileColorForm(host: TileSettingsHost, defaultColor: string | undefined): NonNullable<ColorPickerView["form"]> | undefined {
  const color = watchTileIconSettings(host.tile).color;
  const mode = watchColorModeChoice(color);
  if (clearPhotoTile(host) && mode !== "gradient" && mode !== "rainbow") return undefined;
  const fallback = defaultColor ?? watchThemeSwatches(watchAddThemeOf(host.page), false)[0];
  const pick = (next: "solid" | "gradient") => commit(host, "color", (d) => {
    const now = watchTileIconSettings(host.tile).color;
    if (next === "gradient" && watchColorModeChoice(now) === "rainbow") return d;
    const value = watchColorForMode(now, next, fallback, watchGradientOf);
    return value === undefined ? d : setWatchTileColor(d, host.pageId, host.tileId, value);
  });
  return { title: "Fill", shown: mode, forms: WATCH_COLOR_MODES.map(([m]) => m), pick };
}

/** The tile's color. In the top card (`top`) the Solid or Gradient switch leads
 * the swatch row, and the Rainbow swatch shows with the gradients only. */
function renderTileColor(host: TileSettingsHost, defaultColor: string | undefined, top = false): TemplateResult {
  const color = watchTileIconSettings(host.tile).color;
  const mode = watchColorModeChoice(color);
  const clear = clearPhotoTile(host);
  const theme = watchAddThemeOf(host.page);
  // A Clear photo tile glows in one color: solid swatches even where the
  // page adds tiles in gradients, unless the tile holds a gradient now.
  const gradient = clear
    ? mode === "gradient" || mode === "rainbow"
    : watchSwatchesInGradient(color, watchAddUsesGradient(host.page));
  const swatches = watchThemeSwatches(theme, gradient);
  /** The tile's color when the edit is made, not when it was drawn. */
  const colorNow = () => watchTileIconSettings(host.tile).color;
  const colorEdit = (value: string) => (d: WatchPagesDocument) => setWatchTileColor(d, host.pageId, host.tileId, value);
  const write = (value: string, typing = false) => commit(host, "color", colorEdit(value), { typing });
  const custom = (value: string | undefined) => {
    const reason = watchColorRefusal(value, hostDevice(host));
    if (reason !== undefined || value === undefined) return commit(host, "color", (d) => d, { reason: reason ?? "Pick a color." });
    // A custom color keeps the form the tile is in: a gradient or rainbow
    // tile gets the gradient of the picked color, as a swatch would give it.
    const now = watchColorModeChoice(colorNow());
    write(now === "gradient" || now === "rainbow" ? watchGradientOf(value) : value, true);
  };
  // No color stored draws the theme's color for the kind, which is what
  // Default writes out. With several tiles picked Default is on when every
  // one has its kind's color, and the picker is Mixed when they differ
  // otherwise.
  const atDefault = everyPicked(host, () => colorAtDefault(host, colorNow(), host.domainStyle === true ? undefined : kindDefaults(host).color));
  const differ = pickedMixed(host, (t) => watchTileIconSettings(t).color);
  // Made when it runs, so each picked tile gets its own kind's color.
  const defaultEdit = (d: WatchPagesDocument) => watchTileDefaultColorEdit(host)(d);
  const resetColor = () => commit(host, "color", defaultEdit);
  // The Form switch is this picker's heading: the Icon card has no Color
  // heading of its own.
  // One Look fills the tile with its color, and a still rainbow; a tile
  // with none draws its kind's color on the watch, graphite on the iPhone.
  // On a Clear photo tile the color is one glow color: the Solid and
  // Gradient switch and the rainbow show only while the tile holds one of
  // those already, so it can be put back.
  const held = mode === "gradient" || mode === "rainbow";
  const lights = everyPicked(host, () => tileKind(tileEntityId(host.tile)) === "light");
  const clearNote = [lights ? CLEAR_GLOW_LIGHT_NOTE : CLEAR_GLOW_NOTE, held ? CLEAR_GLOW_GRADIENT_NOTE : ""].filter((s) => s !== "").join(" ");
  const lookNote = clear ? clearNote : oneLook(host) ? oneLookColorNote(mode, hostDevice(host)) : undefined;
  const rainbowNote = oneLook(host) ? ONE_LOOK_RAINBOW_NOTE : `The ${hostDeviceNoun(host)} cycles the tile through every color.`;
  return html`${colorPickerView({
    color: differ ? undefined : color,
    swatches,
    swatchesLabel: `${watchThemeDisplayName(theme)} colors`,
    pickSwatch: (v) => write(v),
    // Eight first, the rest behind More colors: a newcomer sees a short
    // row, not the theme's thirty (Jesse, 2026-12-18, mock C).
    fold: 8,
    mixed: differ && !atDefault,
    trial: colorTrial(host, "Color", { swatch: colorEdit, default: defaultEdit }),
    default: {
      // A template has no colour by default: graphite, as an Off tile.
      title: tileKind(tileEntityId(host.tile)) === "template" && host.domainStyle !== true ? TEMPLATE_DEFAULT_COLOR_TITLE
        : defaultColor === undefined || host.domainStyle === true ? `The ${hostDeviceNoun(host)} picks one` : `The theme's color for this kind of tile, ${defaultColor}`,
      on: atDefault,
      pick: resetColor,
    },
    form: clear && !held ? undefined : { ...tileColorForm(host, defaultColor)!, title: top ? "Fill" : "Color", inRow: top },
    rainbow: (clear && !held) || (top && !held) ? undefined : { note: rainbowNote },
    custom: { shown: typed(host, "color") ?? (differ ? undefined : watchCustomBoxColor(color)), pick: custom },
    wrap: (body) => typingField(host, "color", body),
  })}${lookNote === undefined ? nothing : html`<div class="hint ts-under">${lookNote}</div>`}`;
}

/** What Default means on a template tile's colour. */
export const TEMPLATE_DEFAULT_COLOR_TITLE = "No color: the graphite of an Off tile";

/** What Default means on Icon color. */
export const ICON_COLOR_DEFAULT_TITLE = "Automatic: white, or a soft tint of the tile color";

/** Under Icon color: what it does, and what an app before it draws. */
export const ICON_COLOR_NOTE = "Colors the icon only. Older app versions show Default.";

/** Under Icon color when the picked color sits too close to the tile's. */
export const ICON_COLOR_HARD_TO_SEE_NOTE = "Hard to see on this tile color. Try a lighter or darker one.";

/** The same, while Icon shadow is off: the switch beside it helps too. */
export const ICON_COLOR_HARD_TO_SEE_SHADOW_NOTE = "Hard to see on this tile color. Try a lighter or darker one, or turn on Icon shadow.";

/** Icon color's swatches: strong colors that read on a filled tile, white
 * and near black first. The theme's swatches are made to fill a tile, and
 * most of them wash out as an icon on one. */
export const ICON_COLOR_SWATCHES: readonly string[] = [
  "#FFFFFF", "#1C1C1E", "#FF3B30", "#FF9500", "#FFD60A", "#34C759", "#00C7BE", "#0A84FF", "#5E5CE6", "#BF5AF2", "#FF2D55",
];

/** Below this contrast with the tile's drawn fill, Icon color says it is
 * hard to see. */
export const ICON_COLOR_MIN_CONTRAST = 1.8;

/**
 * Whether an Icon color is hard to see on the tile: its contrast with the
 * tile's fill as One Look draws it (the color deepened so white text reads,
 * `oneLookDeepenForWhite`; a gradient by its first color) is under
 * `ICON_COLOR_MIN_CONTRAST`. False with no Icon color, or a tile color that
 * is no plain color (none, the rainbow): a light that is on fills with its
 * own color, which the panel cannot know, so this is a hint only.
 */
export function iconColorHardToSee(glyph: unknown, tileColor: unknown): boolean {
  const icon = oneLookOwnGlyph(glyph);
  const fill = oneLookOwnGlyph(tileColor);
  if (icon === undefined || fill === undefined) return false;
  return oneLookContrast(icon, oneLookDeepenForWhite(fill)) < ICON_COLOR_MIN_CONTRAST;
}

/**
 * Whether Icon color is offered: One Look draws the glyph in it, a tile of
 * its own (a rule's style has no such key), with an icon to color (not No
 * icon, and not a photo in the icon's place).
 */
export function iconColorOffered(host: TileSettingsHost): boolean {
  return oneLook(host) && host.domainStyle !== true
    && !watchTileDrawsNoIcon(host.tile)
    && watchTileIconPhotoId(host.tile) === undefined && !iconPhotoShown(host);
}

/** Icon color: the icon's own color, apart from the tile's. Default (no key)
 * keeps the look's own ink. Solid colors only, from strong icon swatches or
 * typed. The first color a tile gets turns Icon shadow on with it, so the
 * icon stands off any fill; the Icon shadow switch here turns it off again.
 * A color too close to the tile's says so under the picker. */
function renderGlyphColor(host: TileSettingsHost): TemplateResult {
  const s = watchTileIconSettings(host.tile);
  const differ = pickedMixed(host, (t) => watchTileIconSettings(t).glyphColor);
  // Made when it runs, so each picked tile turns its own shadow on.
  const edit = (v: string | null) => (d: WatchPagesDocument) => {
    const first = v !== null && watchTileIconSettings(host.tile).glyphColor === undefined && !watchTileIconSettings(host.tile).iconShadow;
    const next = setWatchTileGlyphColor(d, host.pageId, host.tileId, v);
    return first && next !== d ? setWatchTileIconShadow(next, host.pageId, host.tileId, true) : next;
  };
  const set = (v: string | undefined, typing = false) => {
    if (v === undefined) return commit(host, "glyphColor", edit(null));
    commit(host, "glyphColor", edit(v), { typing, ...reasonOf(watchColorRefusal(v, hostDevice(host))) });
  };
  const shadowMixed = pickedMixed(host, ICON_SHADOW_READ);
  const hard = somePicked(host, () => iconColorHardToSee(watchTileIconSettings(host.tile).glyphColor, watchTileIconSettings(host.tile).color ?? kindDefaults(host).color));
  return html`${colorPickerView({
    color: differ ? undefined : s.glyphColor,
    swatches: ICON_COLOR_SWATCHES,
    swatchesLabel: "Icon colors",
    pickSwatch: (v) => set(v),
    mixed: differ,
    trial: colorTrial(host, "Icon color", { swatch: (v) => edit(v), default: edit(null) }),
    default: { title: ICON_COLOR_DEFAULT_TITLE, on: everyPicked(host, () => watchTileIconSettings(host.tile).glyphColor === undefined), pick: () => set(undefined) },
    custom: { shown: typed(host, "glyphColor") ?? (differ ? undefined : watchCustomBoxColor(s.glyphColor)), pick: (v) => set(v, true) },
    wrap: (body) => typingField(host, "glyphColor", body),
  })}
    <div class="ts-ic-foot">
      <label class="ts-ic-shadow" title="A soft dark shadow under the icon, so it stands off the tile">
        <input type="checkbox" .checked=${s.iconShadow} .indeterminate=${shadowMixed}
          @change=${(e: Event) => commit(host, "iconShadow", (d) => setWatchTileIconShadow(d, host.pageId, host.tileId, (e.target as HTMLInputElement).checked))} />
        <span>Icon shadow</span>
      </label>
      ${hard ? html`<span class="ts-ic-warn" role="status">${s.iconShadow ? ICON_COLOR_HARD_TO_SEE_NOTE : ICON_COLOR_HARD_TO_SEE_SHADOW_NOTE}</span>` : nothing}
    </div>
    <div class="hint ts-under">${ICON_COLOR_NOTE}</div>`;
}

function renderIconSize(host: TileSettingsHost): TemplateResult {
  const p = iconSizePieces(host);
  return html`${p.field}${p.note}`;
}

/** The icon's size: its box, and the line under it. */
function iconSizePieces(host: TileSettingsHost): { field: TemplateResult; note: TemplateResult } {
  const s = watchTileIconSettings(host.tile);
  // The next whole number above a largest size with a fraction stands for
  // that size (`watchTileIconSizeValue`), so the box and a drag reach it.
  const looksOne = oneLook(host);
  const top = looksOne ? ONE_LOOK_ICON_SIZE_MAX : watchTileIconSizeTop(s.iconSizeMax);
  const mixed = pickedMixed(host, (t) => watchTileIconSettings(t).iconSize);
  const shown = typedNumber(typed(host, "iconSize"), mixed ? undefined : s.iconSize);
  const set = (v: number | undefined) => {
    if (v === undefined) return commit(host, "iconSize", (d) => setWatchTileIconSize(d, host.pageId, host.tileId, null), { typing: true });
    // Each picked tile has its own largest size: the first that refuses says why.
    const reason = looksOne ? watchWholeRefusal(v, WATCH_ICON_SIZE_RANGE.min, ONE_LOOK_ICON_SIZE_MAX)
      : firstPicked(host, () => watchIconSizeRefusal(v, watchTileIconSettings(host.tile).iconSizeMax));
    commit(host, "iconSize", (d) => setWatchTileIconSize(d, host.pageId, host.tileId, v, { oneLook: looksOne }), { typing: true, ...reasonOf(reason) });
  };
  return { field: typingField(host, "iconSize", html`<div class="ts-with-link">
      ${numberField("Icon size", shown, set, { step: 1, min: WATCH_ICON_SIZE_RANGE.min, max: top, optional: true, placeholder: mixed ? MIXED_WORD : "Auto size", unit: "pt", rawTyping: true })}
      ${!somePicked(host, () => watchTileIconSettings(host.tile).iconSize !== undefined) ? nothing : linkButton("Auto", `Let the ${hostDeviceNoun(host)} size the icon to the tile`, () => commit(host, "iconSize", (d) => setWatchTileIconSize(d, host.pageId, host.tileId, null)))}
    </div>`, s.iconSize),
    note: html`<div class="hint ts-under">${oneLook(host) ? oneLookIconSizeHint(top) : watchIconSizeHint(s.iconSizeMax)}</div>` };
}

export function reasonOf(reason: string | undefined): { reason?: string } {
  return reason === undefined ? {} : { reason };
}

// ── text ─────────────────────────────────────────────────────────────────

/** The Name part's controls, one by one: the Name part draws them as a
 * list (`renderText`), What is on the tile as one row (`nameOnRow`). */
function namePieces(host: TileSettingsHost) {
  const tile = host.tile;
  const t = watchTileTextSettings(tile);
  const mixed = (read: (s: ReturnType<typeof watchTileTextSettings>) => unknown) => pickedMixed(host, (x) => read(watchTileTextSettings(x)));
  const sizeMixed = mixed((s) => s.fontSize);
  const colorMixed = mixed((s) => s.labelColor);
  const fontSize = typedNumber(typed(host, "fontSize"), sizeMixed ? undefined : t.fontSize);
  const setFontSize = (v: number | undefined) =>
    commit(host, "fontSize", (d) => setWatchTileFontSize(d, host.pageId, host.tileId, v ?? null), { typing: true, ...(v === undefined ? {} : reasonOf(watchFontSizeRefusal(v))) });
  const labelColor = typed(host, "labelColor") ?? (colorMixed ? undefined : watchCustomBoxColor(t.labelColor));
  const labelColorEdit = (v: string | null) => (d: WatchPagesDocument) => setWatchTileLabelColor(d, host.pageId, host.tileId, v);
  const setLabelColor = (v: string | undefined) => {
    if (v === undefined) commit(host, "labelColor", (d) => setWatchTileLabelColor(d, host.pageId, host.tileId, null));
    else commit(host, "labelColor", (d) => setWatchTileLabelColor(d, host.pageId, host.tileId, v), { typing: true, ...reasonOf(watchColorRefusal(v, hostDevice(host))) });
    // Drawn again even when nothing changed (a refused press), so the
    // switch goes back to what is stored.
    host.requestUpdate();
  };
  // The label itself is the head's Name; a rule's tiles each carry their
  // entity's own name and have none.
  // An HTTP action showing its reply on the tile names itself by its own
  // Show name (`httpTileValueShowName`) and the renderer ignores this one.
  const ownShowName = everyPicked(host, () => watchTileNamesItself(host.tile));
  const setShow = (on: boolean) => commit(host, "showLabel", (d) => setWatchTileShowLabel(d, host.pageId, host.tileId, on));
  return {
    t, ownShowName, setShow,
    showMixed: mixed((s) => s.showLabel),
    drawn: !everyPicked(host, () => !watchTileLabelDrawn(host.tile)),
    colorMixed,
    weightMixed: mixed((s) => s.fontWeight),
    weight: aaField(host, "Weight", watchFontWeightMenu(t.fontWeight), weightStyle, mixed((s) => s.fontWeight),
      (v) => (d) => setWatchTileFontWeight(d, host.pageId, host.tileId, v), "fontWeight"),
    weightNote: (oneLook(host) ? html`<div class="hint ts-under">${ONE_LOOK_WEIGHT_NOTE}</div>` : nothing) as TemplateResult | typeof nothing,
    design: aaField(host, "Design", watchFontDesignMenu(t.fontDesign), designStyle, mixed((s) => s.fontDesign),
      (v) => (d) => setWatchTileFontDesign(d, host.pageId, host.tileId, v), "fontDesign"),
    color: colorPickerView({
      label: "Name color",
      color: t.labelColor,
      swatches: watchStylingTheme(watchPageSwatchTheme(host.page))?.pageTitleSwatches ?? watchTitleSwatches(),
      swatchesLabel: "Name color",
      pickSwatch: (c) => setLabelColor(c),
      default: { title: "The theme's label color", on: everyPicked(host, () => watchTileTextSettings(host.tile).labelColor === undefined), pick: () => setLabelColor(undefined) },
      custom: { shown: labelColor, pick: setLabelColor },
      mixed: colorMixed,
      trial: colorTrial(host, "Name color", { swatch: labelColorEdit, default: labelColorEdit(null) }),
      wrap: (body) => typingField(host, "labelColor", body),
    }),
    size: typingField(host, "fontSize", html`<div class="ts-with-link">
      ${numberField("Font size", fontSize, setFontSize, { step: 1, min: WATCH_FONT_SIZE_RANGE.min, max: WATCH_FONT_SIZE_RANGE.max, optional: true, placeholder: sizeMixed ? MIXED_WORD : "Auto size", unit: "pt", rawTyping: true })}
      ${!somePicked(host, () => watchTileTextSettings(host.tile).fontSize !== undefined) ? nothing : linkButton("Auto", `Let the ${hostDeviceNoun(host)} size the label to the tile`, () => commit(host, "fontSize", (d) => setWatchTileFontSize(d, host.pageId, host.tileId, null)))}
    </div>`, t.fontSize),
    sizeNote: html`<div class="hint ts-under">${oneLook(host)
      ? oneLookFontSizeHint(WATCH_FONT_SIZE_RANGE.min, WATCH_FONT_SIZE_RANGE.max)
      : `Leave empty for Auto, sized to the tile's width, or pick ${WATCH_FONT_SIZE_RANGE.min} to ${WATCH_FONT_SIZE_RANGE.max} pt.`}</div>`,
    shadow: checkRow("Name shadow", t.textShadow, mixed((s) => s.textShadow), (on) => commit(host, "textShadow", (d) => setWatchTileTextShadow(d, host.pageId, host.tileId, on))),
    shadowNote: (oneLook(host) ? html`<div class="hint ts-under">${oneLookTextShadowNote()}</div>` : nothing) as TemplateResult | typeof nothing,
  };
}

function renderText(host: TileSettingsHost): TemplateResult {
  const p = namePieces(host);
  const show = p.ownShowName ? nothing : checkRow("Show name", p.t.showLabel, p.showMixed, p.setShow);
  if (!p.drawn) return html`${show}<div class="hint keep ts-gone">${LABEL_HIDDEN_NOTE}</div>`;
  return html`
    ${show}
    ${p.weight}
    ${p.weightNote}
    ${p.design}
    ${p.color}
    ${p.size}
    ${p.sizeNote}
    ${p.shadow}
    ${p.shadowNote}`;
}


/** The one line that stands where the label's own rows were. */
export const LABEL_HIDDEN_NOTE = "The label is hidden, so its size, weight, design, shadow and color do nothing.";

/**
 * Whether the tile draws its label, so the label's size, weight, design,
 * shadow and color do something: Show label on, or an HTTP action showing
 * its reply on the tile, which names itself by its own Show Name instead
 * (`one-look/render.ts`).
 */
export function watchTileLabelDrawn(tile: WatchPageTile): boolean {
  if (watchTileNamesItself(tile)) return true;
  return watchTileTextSettings(tile).showLabel;
}

/** Whether the tile is an HTTP action showing its reply on the tile, which
 * has a Show name of its own and draws no label from Show name. */
export function watchTileNamesItself(tile: WatchPageTile): boolean {
  return tileKind(tileEntityId(tile)) === "http_action" && tile.httpResponseDisplay === "tileValue";
}

/** The short words a Weight or Design button carries where the full name
 * would not fit five to a row; the full name is its tooltip. Only
 * Semibold is cut now: the side card is wide enough for "Regular" and
 * "Medium", and "Reg" and "Med" read as nothing to a newcomer (the judges
 * of 2026-12-17). */
const AA_SHORT: Readonly<Record<string, string>> = { semibold: "Semi" };

/** A label's Weight or Design as one segmented row that never wraps, each
 * button's words drawn in its own weight or design (`style`); a stored
 * value the panel does not offer keeps the menu, which shows it. */
function aaField(
  host: TileSettingsHost,
  label: string,
  menu: WatchMenu,
  style: (value: string) => string,
  mixed: boolean,
  edit: (value: string) => (d: WatchPagesDocument) => WatchPagesDocument,
  setting: string,
): TemplateResult {
  const pick = (v: string) => commit(host, setting, edit(v));
  if (menu.note !== undefined) return menuField(label, mixedMenu(menu, mixed), pick);
  return segChoice(label, menu.selected, menu.options.map((o) => ({
    value: o.value, label: o.label, style: style(o.value), ...(AA_SHORT[o.value] === undefined ? {} : { short: AA_SHORT[o.value]! }),
  })), pick, { mixed, trial: tileTrial(host, `Label ${label.toLowerCase()}`, edit) });
}

// ── action ───────────────────────────────────────────────────────────────

function renderSingleTap(host: TileSettingsHost): TemplateResult | typeof nothing {
  const tap = watchSingleTapMenu(host.tile);
  return tap === undefined ? nothing
    : menuField("Single tap", mixedMenu(tap, pickedMixed(host, (t) => t["singleTapAction"] ?? null)), (v) =>
        commit(host, "singleTap", (d) => setWatchTileSingleTap(d, host.pageId, host.tileId, v === WATCH_DEFAULT_CHOICE ? null : v)));
}

/** Ask before running, and an automation's Skip conditions: what belongs to
 * the tap beside its action. A rule's style holds the confirmation and no
 * other action key. The tile inspector stands these in its top card, under
 * the tap (`ask`). */
function renderAskRows(host: TileSettingsHost, label = "Ask before running"): TemplateResult {
  const tile = host.tile;
  const a = watchTileActionSettings(tile);
  const ask = html`
    ${checkRow(label, a.askBeforeRunning.value, pickedMixed(host, (t) => watchTileActionSettings(t).askBeforeRunning.value), (on) =>
      commit(host, "askBeforeRunning", (d) => setWatchTileAskBeforeRunning(d, host.pageId, host.tileId, on)))}
    <div class="hint ts-under">${watchAskBeforeRunningNote(tile)}
      ${a.askBeforeRunning.stored === undefined || host.styles !== undefined
        ? nothing
        : linkButton("Reset", "Remove this tile's own setting", () =>
            commit(host, "askBeforeRunning", (d) => setWatchTileAskBeforeRunning(d, host.pageId, host.tileId, null)))}</div>`;
  if (host.domainStyle === true) return ask;
  return html`${ask}
    ${a.skipConditions.shown && host.picked === undefined
      ? html`<div class="ts-stack">${segField<WatchSkipChoice>("Skip conditions", watchSkipChoice(a.skipConditions.value), WATCH_SKIP_CHOICES as [WatchSkipChoice, string][], (v) =>
          commit(host, "skipConditions", (d) => setWatchTileSkipConditions(d, host.pageId, host.tileId, watchSkipValue(v))))}</div>
          <div class="hint">Skip runs the automation's actions without checking its conditions first. Default follows ${settingPointer("automationTriggerSkipConditions", hostDeviceNoun(host))}, which skips them unless it is turned off.</div>`
      : nothing}`;
}

/** Hold and slide's pad, or nothing for a kind that has none. */
function renderSlideRows(host: TileSettingsHost): TemplateResult | typeof nothing {
  if (host.domainStyle === true) return nothing;
  const slides = watchHoldSlideMenus(host.tile, host.catalog, hostDevice(host));
  return slides === undefined ? nothing : renderHoldSlide(host, slides);
}

/** What Hold and slide does now, for its folded card's line: each direction
 * that does something with what it does ("Up: Toggle playback"), or "Not
 * set" when none does. */
export function holdSlideSummary(host: TileSettingsHost): string {
  const slides = host.domainStyle === true ? undefined : watchHoldSlideMenus(host.tile, host.catalog, hostDevice(host));
  const set = (slides?.rows ?? []).filter((r) => r.resolved !== "none");
  return set.length === 0 ? "Not set" : set.map((r) => `${r.title}: ${slideArrowWords(r)}`).join(", ");
}

/** The Tap section's rows; the tile inspector has the single tap in its top
 * card (`withTap` false). */
function renderAction(host: TileSettingsHost, withTap = true): TemplateResult {
  // A rule's style holds the confirmation and no other action key.
  if (host.domainStyle === true) return renderAskRows(host);
  return html`
    ${withTap ? renderSingleTap(host) : nothing}
    ${renderSlideRows(host)}
    ${renderAskRows(host)}`;
}

const SHOW_TILE_CHOICES: [WatchShowTileMode, string][] = [
  ["always", "Always"],
  ["on", "While on"],
  ["when", "When…"],
  ["template", "Template"],
];

/** The words of each choice in full, as the buttons' tooltips. */
const SHOW_TILE_TITLES: Partial<Record<WatchShowTileMode, string>> = {
  on: "Only while on",
  when: "Only when another entity is in a state",
  template: "Only while a Home Assistant template renders true",
};

/** The choice Show Tile draws: what is stored, or the choice picked that
 * stores nothing yet (Only When before an entity, Template before a text). */
function shownShowTileMode(host: TileSettingsHost): { mode: WatchShowTileMode; pendingKey: string } {
  const stored = watchShowTileMode(host.tile);
  const pendingKey = `${KEY}:showTile:${host.tileId.toUpperCase()}`;
  const pending = host.uiState.get(pendingKey);
  const mode: WatchShowTileMode = (pending === "when" || pending === "template") && pending !== stored ? pending : stored;
  return { mode, pendingKey };
}

/** The Tap section's line while folded: what a tap does. */
function tapSummary(host: TileSettingsHost): string {
  if (host.domainStyle === true) return "";
  return watchSingleTapSettings(host.tile).resolvedLabel;
}

/** The Visibility card's line while folded: the choice, with the entity of
 * Only When. Nothing for Always. The head's Shows fact too. */
export function showTileSummary(host: TileSettingsHost): string {
  switch (watchShowTileMode(host.tile)) {
    case "always":
      return "";
    case "on":
      return "Only while on";
    case "when": {
      const c = watchTileShowWhen(host.tile);
      if (c === undefined || c.entityId === "") return "Only when…";
      const friendly = host.hass.states[c.entityId]?.attributes?.friendly_name;
      return `Only when ${typeof friendly === "string" && friendly.trim() !== "" ? friendly : c.entityId}`;
    }
    case "template":
      return watchTileShowWhenTemplate(host.tile) === undefined ? "Template (empty)" : "Template";
  }
}

/**
 * Show Tile, the Visibility card: Always, Only While On
 * (`hideWhenInactive`), Only When (`showWhen`) or Template
 * (`showWhenTemplate`). Only When stores nothing until an entity is picked,
 * and Template nothing until a text is typed, so the choice is held in
 * `uiState` until then and the tile keeps what it had.
 */
function renderShowTile(host: TileSettingsHost): TemplateResult {
  const { mode, pendingKey } = shownShowTileMode(host);
  const pick = (v: WatchShowTileMode) => {
    if (v === "when" || v === "template") {
      host.uiState.set(pendingKey, v);
      host.requestUpdate();
      return;
    }
    host.uiState.delete(pendingKey);
    if (v === "always") commit(host, "showTile", (d) => setWatchTileShowAlways(d, host.pageId, host.tileId));
    else commit(host, "showTile", (d) => setWatchTileShowWhileOn(d, host.pageId, host.tileId));
    host.requestUpdate();
  };
  return html`<div class="ts-sub">
    <div class="ts-stack">${segField<WatchShowTileMode>("Show it", mode, SHOW_TILE_CHOICES, (v) => pick(v), { titles: SHOW_TILE_TITLES })}</div>
    ${mode === "always"
      ? html`<div class="hint ts-under">The ${hostDeviceNoun(host)} always shows this tile.</div>`
      : mode === "on"
        ? html`<div class="hint ts-under">The ${hostDeviceNoun(host)} leaves the tile out while it is off.</div>`
        : mode === "when"
          ? renderShowWhen(host, pendingKey)
          : renderShowWhenTemplate(host, pendingKey)}
  </div>`;
}

/**
 * Template: Home Assistant renders the text and the device shows the tile
 * only while the result reads as true (`watchTemplateTruthy`). Under the box
 * the result now, from the same renders the stage draws with, or Home
 * Assistant's error, which shows the tile.
 */
function renderShowWhenTemplate(host: TileSettingsHost, pendingKey: string): TemplateResult {
  const tile = host.tile;
  const stored = typeof tile.showWhenTemplate === "string" ? tile.showWhenTemplate : "";
  const text = watchTileShowWhenTemplate(tile);
  const render = watchShowWhenTemplateRender(host.templateRenders, tile);
  const noun = hostDeviceNoun(host);
  const write = (value: string, typing: boolean) => {
    // Emptied, the box stays: the key goes, the choice does not.
    if (value === "") host.uiState.set(pendingKey, "template");
    commit(host, "showWhenTemplate", (d) => setWatchTileShowWhenTemplate(d, host.pageId, host.tileId, value), typing ? { typing: true } : {});
  };
  let now: TemplateResult;
  if (text === undefined) {
    now = html`<div class="hint keep ts-under">Type a template, for example <code>{{ is_state('person.alex', 'home') }}</code>. Until then the ${noun} always shows the tile.</div>`;
  } else if (text.length > WATCH_SHOW_WHEN_TEMPLATE_MAX_CHARS) {
    now = html`<div class="hint warn ts-under">Longer than ${WATCH_SHOW_WHEN_TEMPLATE_MAX_CHARS} characters, so the ${noun} never asks Home Assistant about it and always shows the tile.</div>`;
  } else if (render === undefined) {
    now = html`<div class="hint ts-under" role="status">Rendering in Home Assistant…</div>`;
  } else if (!render.ok) {
    now = html`<div class="hint warn ts-under" role="status">${render.error} While it fails, the ${noun} shows the tile.</div>`;
  } else {
    const shown = watchShowWhenTemplateShows(render);
    const value = render.value.trim();
    now = html`<div class="hint ts-under" role="status">Now it renders <code>${value === "" ? "(empty)" : value}</code>, so the tile is ${shown ? "shown" : "hidden"}.</div>`;
  }
  return html`
    <div class="ts-show-tpl">${templateBox(host, stored, {
      label: "Template", rows: 3, key: `tile-${host.tileId}-show-tpl`, use: "condition", bare: false,
      placeholder: "{{ is_state('person.alex', 'home') }}",
      ...(render !== undefined && !render.ok ? { error: render.error } : {}),
      write,
      onBlur: () => host.endCoalesce(),
    })}</div>
    ${now}`;
}

/** Only When: an entity, a comparison and a state. Picking an entity makes
 * the condition, starting at that entity's state now; the x removes it. */
function renderShowWhen(host: TileSettingsHost, pendingKey: string): TemplateResult {
  const stored = host.tile.showWhen;
  const c = watchTileShowWhen(host.tile);
  const states = host.hass.states;
  const id = c?.entityId ?? "";
  const friendly = states[id]?.attributes?.friendly_name;
  const ref: EntityRef = {
    entityId: id,
    displayName: typeof friendly === "string" && friendly.trim() !== "" ? friendly : id,
    domain: tileKind(id),
  };
  const pick = (next: EntityRef, source?: EntityPickSource) => {
    const nextId = next.entityId.trim();
    if (source === "clear" || nextId === "") {
      // The rows stay open for another entity.
      host.uiState.set(pendingKey, "when");
      return commit(host, "showWhen", (d) => setWatchTileShowWhenEntity(d, host.pageId, host.tileId, null));
    }
    if (nextId === id) return;
    // Starts on the first value offered (Home, Plugged in, On), else its state now.
    const first = watchShowWhenStateChoices(nextId, states)[0]?.value ?? states[nextId]?.state ?? "";
    commit(host, "showWhen", (d) => setWatchTileShowWhenEntity(d, host.pageId, host.tileId, nextId, first), {
      reason: /^[a-z0-9_]+\.[a-z0-9_]+$/i.test(nextId) ? undefined : "Pick an entity, or type a full entity id such as person.alex.",
    });
  };
  const unreadable = stored !== undefined && c === undefined;
  const state = typed(host, "showWhenState") ?? c?.state ?? "";
  // Above and below compare numbers, so only a number is offered there.
  const numeric = c?.comparisonOperator === "gt" || c?.comparisonOperator === "lt";
  const choices = watchShowWhenStateChoices(id, states).filter((ch) => !numeric || /^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(ch.value));
  const chosen = choices.find((ch) => c !== undefined && ch.value.toLowerCase() === c.state.toLowerCase());
  const setValue = (value: string) => {
    host.uiState.delete(typedKey(host, "showWhenState"));
    commit(host, "showWhenState", (d) => setWatchTileShowWhenState(d, host.pageId, host.tileId, value));
    host.requestUpdate();
  };
  const passes = c === undefined || watchShowWhenPasses(c, states);
  // Older documents can hold both keys; the watch then needs both to pass.
  const alsoWhileOn = host.tile.hideWhenInactive === true;
  return html`
    ${unreadable
      ? html`<div class="hint warn">This tile's condition could not be read here. Pick an entity to replace it, or remove it.</div>
          ${linkButton("Remove", "Remove the condition", () => commit(host, "showWhen", (d) => setWatchTileShowWhenEntity(d, host.pageId, host.tileId, null)))}`
      : nothing}
    <div class="ts-stack">${entityField({ hass: host.hass }, "Entity", ref, pick, `pe:ts:showWhen:${host.tileId}`, { needed: true })}</div>
    ${fieldNote(host, "showWhen")}
    ${alsoWhileOn && stored !== undefined
      ? html`<div class="hint warn ts-under">This tile also hides while it is off.
          ${linkButton("Show it while off too", "Show it while off too, when the condition holds", () =>
            commit(host, "hideWhenOff", (d) => setWatchTileHideWhenOff(d, host.pageId, host.tileId, false)))}</div>`
      : nothing}
    ${c === undefined
      ? html`<div class="hint keep ts-under">Pick an entity, for example yourself to show a door lock only while you are home.${alsoWhileOn ? " Until then the tile still hides while it is off." : ""}</div>`
      : html`
        <div class="ts-stack">${segField<WatchShowWhenOperator>("State", c.comparisonOperator, WATCH_SHOW_WHEN_OPERATORS as [WatchShowWhenOperator, string][], (v) =>
          commit(host, "showWhenOperator", (d) => setWatchTileShowWhenOperator(d, host.pageId, host.tileId, v)))}</div>
        ${typingField(host, "showWhenState", textField("Value", state, (v) =>
          commit(host, "showWhenState", (d) => setWatchTileShowWhenState(d, host.pageId, host.tileId, v), { typing: true }), { mono: true, placeholder: numeric ? "A number" : "Pick below or type a state" }))}
        ${choices.length === 0
          ? nothing
          : html`<div class="ts-after">${choices.map((ch) => {
              const on = ch === chosen;
              return html`<button type="button" class="pe-chip ${on ? "on" : ""}" aria-pressed=${on ? "true" : "false"}
                title=${ch.label === ch.value ? ch.value : `${ch.label}, stored as ${ch.value}`} @click=${() => setValue(ch.value)}>${ch.label}</button>`;
            })}</div>`}
        <div class="hint ts-under ${c.state === "" ? "warn" : ""}">${c.state === ""
          ? "Pick a value above or type one. Empty matches nothing."
          : `The ${hostDeviceNoun(host)} shows this tile only while ${ref.displayName || id} ${WATCH_SHOW_WHEN_OPERATORS.find(([o]) => o === c.comparisonOperator)?.[1] ?? c.comparisonOperator} ${chosen?.label ?? c.state}. Now it is ${passes ? "shown" : "hidden"}.`}</div>`}`;
}

function renderHoldSlide(host: TileSettingsHost, slides: NonNullable<ReturnType<typeof watchHoldSlideMenus>>): TemplateResult {
  const setDirection = (direction: WatchSlideDirection, value: string) => {
    // The direction edited stays the one shown: the pad opened on the first
    // that does something, and setting it to None must not swap the detail
    // box under the pointer for another direction's.
    host.uiState.set(slidePadKey(host), direction);
    // An HTTP action's entry sets the action and its target in one edit,
    // so no direction is ever saved as Run HTTP Action with nothing to run.
    const http = watchHTTPSlideChoice(value);
    if (http !== undefined) {
      return commit(host, `slide:${direction}`, (d) =>
        findWatchCatalogEntry(host.catalog, "httpAction", http) === undefined ? d : setWatchTileHoldSlideHTTP(d, host.pageId, host.tileId, direction, http));
    }
    commit(host, `slide:${direction}`, (d) => setWatchTileHoldSlide(d, host.pageId, host.tileId, direction, value === WATCH_DEFAULT_CHOICE ? null : value));
  };
  const selected = slidePadDirection(host, slides.rows);
  const at = (direction: WatchSlideDirection) => {
    const row = slides.rows.find((r) => r.direction === direction);
    return row === undefined ? html`<span></span>` : slideArrow(host, row, row.direction === selected);
  };
  return html`<div class="ts-sub ts-slide">
    <div class="ts-sub-h">
      <span></span>
      ${slides.anyStored && slides.readable
        ? linkButton("Reset all directions", "Every direction back to its default", () => commit(host, "slide", (d) => clearWatchTileHoldSlide(d, host.pageId, host.tileId)))
        : nothing}
    </div>
    ${slides.readable
      ? nothing
      : html`<div class="hint warn">This tile's hold and slide settings could not be read here. They are kept as they are.</div>`}
    <div class="ts-pad" role="group" aria-label="Hold and slide directions">
      <span></span>${at("up")}<span></span>
      ${at("left")}${slidePadTile(host)}${at("right")}
      <span></span>${at("down")}<span></span>
    </div>
    <fieldset class="ts-plain" ?disabled=${!slides.readable}>
      ${slides.rows.map((row) => html`<div class="ts-slide-detail" id=${slideDetailId(host, row.direction)} data-direction=${row.direction}
          role="region" aria-label=${`Slide ${row.title.toLowerCase()}`} ?hidden=${row.direction !== selected}>
        ${menuField(`Slide ${row.title.toLowerCase()}`, row, (v) => setDirection(row.direction, v))}
        ${row.trigger === undefined ? nothing : renderTrigger(host, row.direction, row.trigger)}
        ${row.http === undefined ? nothing : renderSlideBanner(host, row.direction, row.http)}
        ${fieldNote(host, `slide:${row.direction}`)}</div>`)}
    </fieldset>
    <div class="hint ts-under">Hold the tile, then slide. Pick a direction to set what it does. None turns a default off.</div>
  </div>`;
}

/** Where the arrow pad's picked direction is kept, per tile. */
function slidePadKey(host: Pick<TileSettingsHost, "tileId">): string {
  return `${KEY}:slidePad:${host.tileId.toUpperCase()}`;
}

/** The id of a direction's detail box, which its arrow controls. */
function slideDetailId(host: TileSettingsHost, direction: WatchSlideDirection): string {
  return `ts-slide-${host.tileId.toUpperCase()}-${direction}`;
}

/** The direction the arrow pad shows the rows of: the one picked on this
 * tile, else the first that does something, else Up. */
export function slidePadDirection(host: Pick<TileSettingsHost, "uiState" | "tileId">, rows: readonly WatchHoldSlideRow[]): WatchSlideDirection {
  const held = host.uiState.get(slidePadKey(host));
  if (typeof held === "string" && rows.some((r) => r.direction === held)) return held as WatchSlideDirection;
  return rows.find((r) => r.resolved !== "none")?.direction ?? rows.find((r) => r.direction === "up")?.direction ?? rows[0]?.direction ?? "up";
}

/** A direction's short words on its arrow: its HTTP action's name, the
 * action it runs, or Nothing. */
export function slideArrowWords(row: WatchHoldSlideRow): string {
  if (row.resolved === "none") return "Nothing";
  return row.http?.entry?.name ?? row.resolvedLabel;
}

/** The arrows' glyphs, before or after the direction's word. */
const SLIDE_ARROWS: Readonly<Record<WatchSlideDirection, string>> = { up: "↑", down: "↓", left: "←", right: "→" };

/** One arrow of the pad: the direction and what it does, quiet while it
 * does nothing; a press shows its rows under the pad. */
function slideArrow(host: TileSettingsHost, row: WatchHoldSlideRow, on: boolean): TemplateResult {
  const words = slideArrowWords(row);
  const set = row.resolved !== "none";
  const glyph = SLIDE_ARROWS[row.direction];
  const classes = ["ts-slide-arr", ...(set ? ["set"] : []), ...(on ? ["on"] : [])].join(" ");
  return html`<button type="button" class="${classes}" data-direction=${row.direction}
    aria-pressed=${on ? "true" : "false"} aria-controls=${slideDetailId(host, row.direction)} aria-label=${`Slide ${row.title.toLowerCase()}: ${words}`}
    title=${`Slide ${row.title.toLowerCase()}: ${words}`}
    @click=${() => { host.uiState.set(slidePadKey(host), row.direction); host.requestUpdate(); }}>
    <b>${row.direction === "right" ? `${row.title} ${glyph}` : `${glyph} ${row.title}`}</b><span>${words}</span></button>`;
}

/** The small tile in the middle of the pad: its name on its color. */
function slidePadTile(host: TileSettingsHost): TemplateResult {
  const tile = host.tile;
  const n = host.picked?.ids.length ?? 1;
  const text = watchTileTextSettings(tile);
  const name = n > 1 ? `${n} tiles` : text.label !== undefined && text.label !== "" ? text.label : watchTileFallbackName(tile, host.hass.states, watchPagesOf(watchLinkDocument(host)), host.catalog);
  const ends = watchColorEnds(watchTileIconSettings(tile).color ?? kindDefaults(host).color);
  const ground = ends === undefined ? "var(--wa-card-2, #2a2c31)" : `linear-gradient(160deg, ${ends.from}, ${ends.to})`;
  return html`<div class="ts-pad-tile" aria-hidden="true" style=${`--pad-ground:${ground}`}><span>${name}</span></div>`;
}

/** A Run HTTP Action direction's banner: on or off, and for how long. */
function renderSlideBanner(host: TileSettingsHost, direction: WatchSlideDirection, http: WatchHTTPSlideRow): TemplateResult {
  const setting = `slideBanner:${direction}`;
  return html`<div class="ts-nested">
    ${checkField("Show the reply", http.banner, (on) =>
      commit(host, setting, (d) => setWatchTileHoldSlideHTTPBanner(d, host.pageId, host.tileId, direction, on)))}
    ${http.banner
      ? menuField("Banner for", http.seconds, (v) =>
          commit(host, `${setting}:seconds`, (d) => setWatchTileHoldSlideHTTPBannerSeconds(d, host.pageId, host.tileId, direction, Number(v))))
      : html`<div class="hint ts-under">Off: the slide runs the action with no banner. Failures still show.</div>`}
    ${fieldNote(host, setting)}
  </div>`;
}

function renderTrigger(
  host: TileSettingsHost,
  direction: WatchSlideDirection,
  trigger: NonNullable<NonNullable<ReturnType<typeof watchHoldSlideMenus>>["rows"][number]["trigger"]>,
): TemplateResult {
  const setting = `trigger:${direction}`;
  const ref: EntityRef = {
    entityId: trigger.entityId,
    displayName: trigger.entityId === "" ? "" : watchTriggerEntityName(trigger.entityId, trigger.friendlyName, host.hass.states),
    domain: tileKind(trigger.entityId),
  };
  const pick = (next: EntityRef) => {
    const id = next.entityId.trim();
    if (id === "" || id === trigger.entityId) return;
    if (!isWatchTriggerTarget(id)) {
      return commit(host, setting, (d) => d, { reason: `A trigger cannot run ${tileKind(id) === "" ? "that" : `a ${tileKind(id)} entity`}. Pick a light, switch, scene, script or another entity it can act on.` });
    }
    const friendly = host.hass.states[id]?.attributes?.friendly_name;
    const name = typeof friendly === "string" && friendly.trim() !== "" ? friendly : undefined;
    commit(host, setting, (d) => setWatchTileHoldSlideTarget(d, host.pageId, host.tileId, direction, id, name));
  };
  return html`<div class="ts-nested">
    <div class="ts-stack">${entityField({ hass: host.hass }, "Runs", ref, pick, `pe:ts:trigger:${direction}`, { domain: WATCH_TRIGGER_TARGET_DOMAINS, clearable: false })}</div>
    ${trigger.modes === undefined
      ? html`<div class="hint warn ts-under">This does nothing until an entity is picked. Saved without one, it is saved as None.</div>`
      : menuField("Mode", trigger.modes, (v) =>
          commit(host, `${setting}:mode`, (d) => setWatchTileHoldSlideTargetMode(d, host.pageId, host.tileId, direction, v)))}
    ${fieldNote(host, setting)}
  </div>`;
}

// ── header ───────────────────────────────────────────────────────────────

const HEADER_STYLES: [string, string][] = [
  ["line", "Line"],
  ["label", "Label"],
];

function renderHeader(host: TileSettingsHost): TemplateResult {
  const h = watchHeaderSettings(host.tile);
  if (h === undefined) return html``;
  const theme = watchAddThemeOf(host.page);
  const defaultColor = kindDefaults(host).color;
  const label = typed(host, "headerLabel") ?? h.label ?? "";
  const textSize = typedNumber(typed(host, "headerTextSize"), h.textSize);
  const setTextSize = (v: number | undefined) =>
    commit(host, "headerTextSize", (d) => setWatchHeaderTextSize(d, host.pageId, host.tileId, v ?? null), { typing: true, ...(v === undefined ? {} : reasonOf(watchHeaderTextSizeRefusal(v))) });
  const glow = typedNumber(typed(host, "headerGlow"), watchGlowPercent(h.glow)) ?? 0;
  const setGlow = (v: number) => {
    const percent = Math.max(0, Math.min(100, Math.round(v / 5) * 5));
    commit(host, "headerGlow", (d) => setWatchHeaderGlow(d, host.pageId, host.tileId, percent / 100), { typing: true });
  };
  const writeColor = (v: string, typing = false) =>
    commit(host, "headerColor", (d) => setWatchHeaderColor(d, host.pageId, host.tileId, v), { typing });
  const custom = (v: string | undefined) => {
    const reason = watchColorRefusal(v, hostDevice(host));
    if (reason !== undefined || v === undefined) return commit(host, "headerColor", (d) => d, { reason: reason ?? "Pick a color." });
    writeColor(v, true);
  };
  const atDefault = defaultColor !== undefined && sameWatchColor(h.color, defaultColor);
  return html`
    ${segField("Style", h.style, HEADER_STYLES as ["line" | "label", string][], (v) =>
      commit(host, "headerStyle", (d) => setWatchHeaderStyle(d, host.pageId, host.tileId, v)))}
    ${h.style === "label"
      ? html`
        ${typingField(host, "headerLabel", textField("Label", label, (v) =>
          commit(host, "headerLabel", (d) => setWatchHeaderLabel(d, host.pageId, host.tileId, v), { typing: true }), { placeholder: h.domain === "custom" || h.domain === "" ? "Header" : h.domain }))}
        ${typingField(host, "headerTextSize", html`<div class="ts-with-link">
          ${numberField("Text size", textSize, setTextSize, { step: 1, min: WATCH_HEADER_TEXT_SIZE_RANGE.min, max: WATCH_HEADER_TEXT_SIZE_RANGE.max, optional: true, placeholder: `Auto`, unit: "pt", rawTyping: true })}
          ${h.textSize === undefined ? nothing : linkButton("Auto", `Back to ${WATCH_HEADER_TEXT_SIZE_RANGE.auto} pt`, () => commit(host, "headerTextSize", (d) => setWatchHeaderTextSize(d, host.pageId, host.tileId, null)))}
        </div>`, h.textSize)}
        <div class="hint ts-under">Empty is Auto (${WATCH_HEADER_TEXT_SIZE_RANGE.auto} pt). Or ${WATCH_HEADER_TEXT_SIZE_RANGE.min} to ${WATCH_HEADER_TEXT_SIZE_RANGE.max}.</div>`
      : html`<div class="hint ts-under">A line across the page. Pick Label for words between two lines.</div>`}
    ${typingField(host, "headerGlow", sliderField("Line glow", glow, setGlow, { min: 0, max: 100, step: 5, def: 0, unit: "%" }), watchGlowPercent(h.glow))}
    ${colorPickerView({
      label: "Color",
      color: h.color,
      swatches: watchThemeSwatches(theme, false),
      swatchesLabel: `${watchThemeDisplayName(theme)} colors`,
      pickSwatch: (v) => writeColor(v),
      ...(defaultColor === undefined
        ? {}
        : { default: { title: `The header's own color, ${defaultColor}`, on: atDefault, pick: () => writeColor(defaultColor) } }),
      custom: { shown: typed(host, "headerColor") ?? watchCustomBoxColor(h.color), pick: custom },
      wrap: (body) => typingField(host, "headerColor", body),
    })}`;
}

// ── styling: shared rows ─────────────────────────────────────────────────

type Edit<V> = (document: WatchPagesDocument, pageId: string, tileId: string, value: V) => WatchPagesDocument;

/** A styling enum: buttons for up to four values, a menu for more; with a
 * `picture`, a picture per value (`pictureChoice`) however many there are.
 * A stored value the table does not offer is shown in the menu, not
 * offered. */
export function stylingEnumField(label: string, enumName: string, value: string, pick: (v: string) => void, opts: StylingEnumOptions = {}): TemplateResult {
  const choices = watchStylingChoices(enumName);
  const offered = choices.some((c) => c.value === value);
  const mixed = opts.mixed === true;
  if (opts.picture !== undefined && offered) {
    const picture = opts.picture;
    return pictureChoice(label, value, choices.map((c) => ({
      value: c.value,
      label: c.label,
      picture: () => picture(c.value),
      ...(opts.disabled?.[c.value] === true ? { disabled: true } : {}),
      ...(opts.titles?.[c.value] === undefined ? {} : { title: opts.titles[c.value]! }),
    })), pick, { size: opts.size ?? "tile", mixed, ...(opts.trial === undefined ? {} : { trial: opts.trial }) });
  }
  if (choices.length <= 4 && offered) {
    // Mixed lights no button.
    return mixedRow(mixed, segField(label, mixed ? "" : value, choices.map((c) => [c.value, c.label] as [string, string]), (v) => pick(v), opts));
  }
  const menu = watchChoiceMenu(choices, value);
  return menuField(label, mixedMenu({ ...menu, options: menu.options.map((o) => (opts.disabled?.[o.value] === true ? { ...o, disabled: true } : o)) }, mixed), pick);
}

/** Choices of a styling enum that are drawn but cannot be picked, with the
 * reason as each one's tooltip; and the picture of each value, which draws
 * the enum as pictures. */
export interface StylingEnumOptions {
  disabled?: Readonly<Record<string, boolean>>;
  titles?: Readonly<Record<string, string>>;
  picture?: (value: string) => TemplateResult | typeof nothing;
  size?: PictureChoiceSize;
  /** The picked tiles differ: no choice is on, and the title says Mixed. */
  mixed?: boolean;
  /** Pointing at a picture tries it on the tile (`pictureChoice`). */
  trial?: ChoiceTrial<string>;
}

/** What an enum row of the tile settings adds: what the row reads of a tile,
 * to show Mixed when the picked tiles differ, and what the stage's pill
 * calls it while a picture is tried, where the row's label says too little
 * ("Style" is "Border style"). */
interface EnumRowOptions extends StylingEnumOptions {
  read?: (tile: WatchPageTile) => unknown;
  tryName?: string;
}

function enumRow(host: TileSettingsHost, setting: string, label: string, enumName: string, value: string, set: Edit<string>, opts: EnumRowOptions = {}): TemplateResult {
  const { read, tryName, ...rest } = opts;
  const edit = (v: string) => (d: WatchPagesDocument) => set(d, host.pageId, host.tileId, v);
  return stylingEnumField(label, enumName, value, (v) => commit(host, setting, edit(v)), {
    ...rest,
    mixed: read !== undefined && pickedMixed(host, read),
    // A picture of each choice: pointing at one tries it on the tile.
    ...(rest.picture === undefined ? {} : { trial: tileTrial(host, tryName ?? label, edit) }),
  });
}

/** How many choices a short row of pictures shows before Show all. */
export const SHORT_ROW = 5;

/** The choices a short row shows: the first ones, and the picked choice in
 * the last place that every width shows when it is not among them. */
export function shortRowChoices<T extends { value: string }>(choices: readonly T[], value: string | undefined, n = SHORT_ROW): T[] {
  const shown = choices.slice(0, n);
  const picked = choices.find((c) => c.value === value);
  if (picked === undefined || shown.slice(0, n - 1).includes(picked)) return shown;
  // The picked one was the last shown: it changes places with the one before.
  if (shown[n - 1] === picked) shown[n - 1] = shown[n - 2]!;
  shown[n - 2] = picked;
  return shown;
}

/**
 * A long enum as one short row of pictures: the first choices, then Show all
 * as the last cell, which opens the rest in place (and stays open while the
 * editor is). The last choice of the short row goes where the row is narrow.
 * An enum of few choices, and a stored value the table does not offer, keep
 * the plain row.
 */
function shortPictureRow(host: TileSettingsHost, setting: string, label: string, enumName: string, value: string, set: Edit<string>,
  opts: { picture: (value: string) => TemplateResult | typeof nothing; size: PictureChoiceSize; read: (tile: WatchPageTile) => unknown; tryName: string }): TemplateResult {
  const choices = watchStylingChoices(enumName);
  if (choices.length <= SHORT_ROW + 1 || !choices.some((c) => c.value === value)) return enumRow(host, setting, label, enumName, value, set, opts);
  const key = `${KEY}:showAll:${setting}`;
  const all = host.uiState.get(key) === true;
  const mixed = pickedMixed(host, opts.read);
  const shown = all ? choices : shortRowChoices(choices, mixed ? undefined : value);
  const edit = (v: string) => (d: WatchPagesDocument) => set(d, host.pageId, host.tileId, v);
  const toggle = () => {
    if (all) host.uiState.delete(key);
    else host.uiState.set(key, true);
    endTileTry(host);
    host.requestUpdate();
  };
  return pictureChoice(label, value, shown.map((c, i) => ({
    value: c.value,
    label: c.label,
    picture: () => opts.picture(c.value),
    ...(!all && i === SHORT_ROW - 1 ? { cls: "pc-late" } : {}),
  })), (v) => commit(host, setting, edit(v)), {
    size: opts.size,
    mixed,
    trial: tileTrial(host, opts.tryName, edit),
    tail: showAllCell(all, choices.length, toggle),
  });
}

/** A border's Thickness as sample lines. */
const SMALL_THICKNESS: StylingEnumOptions = { picture: thicknessLine, size: "small" };

/**
 * A styling enum whose choices move (a tile's Effect, a border's Animation):
 * a menu where pointing at a choice plays it on the inspector head's
 * preview tile and nothing is saved until one is clicked (`tryMenuField`).
 * A stored value the table does not offer keeps the plain menu, which
 * shows it.
 */
function tryEnumRow(host: TileSettingsHost, setting: string, label: string, enumName: string, value: string, set: Edit<string>, read: (tile: WatchPageTile) => unknown, name: string): TemplateResult {
  const choices = watchStylingChoices(enumName);
  if (!choices.some((c) => c.value === value)) return enumRow(host, setting, label, enumName, value, set, { read });
  return tryMenuField(host, setting, label, choices, value,
    (v) => commit(host, setting, (d) => set(d, host.pageId, host.tileId, v)),
    (v) => (d) => set(d, host.pageId, host.tileId, v),
    { name, mixed: pickedMixed(host, read) });
}

/**
 * The picture of each value of a styling enum that is not about the tile's
 * color (a state value, a state bar, a border's style): the value as `set`
 * stores it, read back from the tile it leaves, so a picture never shows
 * what a pick would not store, drawn by `draw` as a small sample on a
 * neutral ground that shows only what the choice changes.
 */
function neutralPicture(host: TileSettingsHost, set: Edit<string>, draw: (tile: WatchPageTile) => TemplateResult): (value: string) => TemplateResult | typeof nothing {
  return (value) => {
    const tile = watchTileIn(set(host.document, host.pageId, host.tileId, value), host.pageId, host.tileId);
    return tile === undefined ? nothing : draw(tile);
  };
}

/** A State row's value as the State task reads it, on a tile. */
function stateRowOf(tile: WatchPageTile, key: string): WatchStateRow["value"] {
  return watchTileStateCards(tile).flatMap((c) => c.rows).find((r) => r.key === key)?.value;
}

/** The neutral pictures of a state value, a state bar and a border style. */
const VALUE_PICTURE = (t: WatchPageTile) => valueSample(watchValueLabelStyle(t));
const BAR_PICTURE = (t: WatchPageTile) => barSample(String(stateRowOf(t, "stateBarStyle") ?? ""));
const BORDER_PICTURE = (t: WatchPageTile) => borderSample(watchTileBorderSettings(t));

function boolRow(host: TileSettingsHost, setting: string, label: string, value: boolean, set: Edit<boolean>, read?: (tile: WatchPageTile) => unknown): TemplateResult {
  return checkRow(label, value, read !== undefined && pickedMixed(host, read), (on) => commit(host, setting, (d) => set(d, host.pageId, host.tileId, on)));
}

/** A slider from the table, its edits one undo step per drag or run of
 * typing; the dot goes back to the task's reset value when it has one. */
function sliderRow(
  host: TileSettingsHost,
  setting: string,
  label: string,
  sliderName: string,
  value: number,
  set: Edit<number>,
  options: { reset?: unknown; percent?: boolean; read?: (tile: WatchPageTile) => unknown } = {},
): TemplateResult {
  const spec = watchStylingSlider(sliderName);
  const def = typeof options.reset === "number" ? options.reset : (spec.auto ?? spec.min);
  const format = options.percent ? (v: number) => `${Math.round(v * 100)}%` : undefined;
  return mixedRow(options.read !== undefined && pickedMixed(host, options.read), typingField(host, setting, sliderField(label, value, (v) => commit(host, setting, (d) => set(d, host.pageId, host.tileId, v), { typing: true }), {
    min: spec.min,
    max: spec.max,
    step: spec.step,
    def,
    ...(format === undefined ? {} : { format }),
  }), value));
}

/** A whole number slider with an Auto button (`null` removes the key). */
function autoSizeRow(host: TileSettingsHost, setting: string, label: string, sliderName: string, value: number | undefined, set: Edit<number | null>, placeholder?: string, read?: (tile: WatchPageTile) => unknown): TemplateResult {
  const spec = watchStylingSlider(sliderName);
  const mixed = read !== undefined && pickedMixed(host, read);
  if (mixed) placeholder = MIXED_WORD;
  const shown = typedNumber(typed(host, setting), mixed ? undefined : value);
  const write = (v: number | undefined) =>
    commit(host, setting, (d) => set(d, host.pageId, host.tileId, v ?? null), {
      typing: true,
      ...(v === undefined ? {} : reasonOf(watchWholeRefusal(v, spec.min, spec.max))),
    });
  return html`${typingField(host, setting, html`<div class="ts-with-link">
      ${numberField(label, shown, write, { step: 1, min: spec.min, max: spec.max, optional: true, placeholder: placeholder ?? `Auto (${spec.auto ?? ""})`, unit: "pt", rawTyping: true })}
      ${value === undefined && !mixed ? nothing : linkButton("Auto", `Let the ${hostDeviceNoun(host)} size it`, () => commit(host, setting, (d) => set(d, host.pageId, host.tileId, null)))}
    </div>`, value)}`;
}

/** The value a task's reset writes for a key. */
function resetValue(task: WatchTileStylingTask, key: string): unknown {
  return watchStylingReset(task)[key];
}

/** What a styling task's rows read of a tile. */
const TASK_READS: Readonly<Record<WatchTileStylingTask, (tile: WatchPageTile) => unknown>> = {
  state: (t) => watchTileStateCards(t).map((c) => c.rows),
  border: (t) => watchTileBorderSettings(t),
  background: (t) => watchTileBackgroundSettings(t),
};

/**
 * Whether a task's Reset is offered and its section reads "Changed": on a
 * tile while the reset would change what its rows read, on a rule's style
 * while the style holds one of the task's keys. A key the reset would only
 * write out at the value its absence reads already (a State value of Plain
 * on a tile that stores none) is no change: the rows show the same either
 * way.
 */
function taskModified(host: TileSettingsHost, task: WatchTileStylingTask): boolean {
  if (host.domainStyle === true) return watchTileTaskHeld(host.tile, task);
  if (!watchTileTaskModified(host.tile, task)) return false;
  const reset = watchTileIn(resetWatchTileTask(host.document, host.pageId, host.tileId, task), host.pageId, host.tileId);
  const read = TASK_READS[task];
  return reset === undefined || JSON.stringify(read(host.tile)) !== JSON.stringify(read(reset));
}

/** A task's Reset, shown while `taskModified`. On a tile it writes the
 * phone's reset values; on a rule's style it removes the task's keys, so
 * each reads as the watch's own default. */
function resetRow(host: TileSettingsHost, task: WatchTileStylingTask, words: string): TemplateResult | typeof nothing {
  if (!somePicked(host, () => taskModified(host, task))) return nothing;
  const domain = host.domainStyle === true;
  return html`<div class="ts-after ts-reset">${resetButton(`Reset ${words.toLowerCase()}`,
    domain ? `Remove every ${words.toLowerCase()} setting from the rule, so the ${hostDeviceNoun(host)} draws its own` : `Put every ${words.toLowerCase()} setting back to its default`, () =>
    commit(host, `reset:${task}`, (d) => (domain ? clearWatchTileTask : resetWatchTileTask)(d, host.pageId, host.tileId, task)))}</div>`;
}

/** What a color picker needs: its color, read when an edit is made (two
 * edits in one task must not start from the color drawn), and its setter,
 * which takes null for Default where Default removes the key. */
export interface StylingPaletteSource {
  color: () => string | undefined;
  write: (document: WatchPagesDocument, value: string | null) => WatchPagesDocument;
}

/**
 * The edits of a styling palette, each reading the color when it is made.
 * `gradient()` is whether the swatches show their gradient form, as they do
 * on a rainbow (the last of them). Solid on a rainbow writes the kind's
 * color, as the tile color does; Gradient leaves it. With no color stored
 * either only turns the swatches.
 */
export function stylingPaletteActions(host: TileSettingsHost, setting: string, source: StylingPaletteSource) {
  const formKey = `${KEY}:form:${host.tileId.toUpperCase()}:${setting}`;
  const gradient = (): boolean => {
    const mode = watchColorModeChoice(source.color());
    const chosen = host.uiState.get(formKey);
    return mode === "gradient" || mode === "rainbow" || (mode === "none" && (chosen === "gradient" || (chosen === undefined && watchAddUsesGradient(host.page))));
  };
  const write = (value: string | null, typing = false) => commit(host, setting, (d) => source.write(d, value), { typing });
  const pickMode = (next: "solid" | "gradient"): void => {
    const mode = watchColorModeChoice(source.color());
    if (mode === "rainbow" && next === "gradient" && host.picked === undefined) return;
    if (mode === "none") {
      host.uiState.set(formKey, next);
      host.requestUpdate();
      if (host.picked === undefined) return;
    }
    // Each tile's own color in the form picked, read when the edit runs: with
    // several tiles picked, each keeps its color, and one with none is left.
    commit(host, setting, (d) => {
      const now = source.color();
      const own = watchColorModeChoice(now);
      if (own === "none" || (own === "rainbow" && next === "gradient")) return d;
      const fallback = own === "rainbow" ? (kindDefaults(host).color ?? watchThemeSwatches(watchPageSwatchTheme(host.page), false)[0]) : undefined;
      const value = watchColorForMode(now, next, fallback, watchGradientOf);
      return value === undefined ? d : source.write(d, value);
    });
  };
  const custom = (value: string | undefined): void => {
    const reason = watchColorRefusal(value, hostDevice(host));
    if (reason !== undefined || value === undefined) return commit(host, setting, (d) => d, { reason: reason ?? "Pick a color." });
    write(gradient() ? watchGradientOf(value) : value, true);
  };
  return { gradient, pickMode, custom, swatch: (value: string) => write(value), clear: () => write(null) };
}

/** A card's color picker (`colorPicker`): what it shows beyond its color
 * and setter. */
export interface ColorPickerSource extends StylingPaletteSource {
  /** The heading over the picker. */
  label: string;
  /** What Default draws, as the chip's tooltip ("Gray, the watch's own
   * pattern color"). Absent: no Default chip. */
  defaultTitle?: string;
  /** What Default writes: null (the default) removes the key; a color is
   * the one the device draws when the key holds none, for a key that must
   * hold a color. */
  defaultValue?: string | null;
  /** Offer Gradient, where the key takes `GRADIENT|…`. */
  gradient?: boolean;
  /** Offer the Rainbow swatch, only where the device draws `#RAINBOW` for
   * the key: the last of the gradients, or after the solid colors where
   * there is no Gradient. */
  rainbow?: boolean;
  /** Solid swatches other than the page theme's, and what a screen reader
   * calls them. */
  swatches?: readonly string[];
  swatchesLabel?: string;
}

/**
 * One color of a card, as every card draws it (`colorPickerView`): Form
 * where the key takes Gradient, then Default, the swatches and Rainbow,
 * then Custom. With Gradient offered the swatches follow the page's Solid
 * or Gradient switch until a form is picked (`stylingPaletteActions`).
 * Without it there is no Form, and a custom color is written as `#RRGGBB`.
 */
export function colorPicker(host: TileSettingsHost, setting: string, o: ColorPickerSource): TemplateResult {
  const color = o.color();
  const mode = watchColorModeChoice(color);
  const theme = watchPageSwatchTheme(host.page);
  const defaultValue = o.defaultValue ?? null;
  const write = (value: string | null, typing = false) => commit(host, setting, (d) => o.write(d, value), { typing });
  const act = o.gradient === true ? stylingPaletteActions(host, setting, o) : undefined;
  const gradient = act?.gradient() ?? false;
  const swatches = o.swatches ?? watchThemeSwatches(theme, gradient);
  const custom = act?.custom ?? ((value: string | undefined): void => {
    const reason = watchColorRefusal(value, hostDevice(host));
    if (reason !== undefined || value === undefined) return commit(host, setting, (d) => d, { reason: reason ?? "Pick a color." });
    write(value.toUpperCase(), true);
  });
  // With several tiles picked, at the default only when every one is.
  const atDefault = everyPicked(host, () => {
    const c = o.color();
    return c === undefined || (defaultValue !== null && sameWatchColor(c, defaultValue));
  });
  const differ = host.picked !== undefined && pickedValueDiffers(host, o.color);
  const edit = (value: string | null) => (d: WatchPagesDocument) => o.write(d, value);
  return colorPickerView({
    label: o.label,
    color: differ ? undefined : color,
    swatches,
    swatchesLabel: o.swatchesLabel ?? `${o.label}: ${watchThemeDisplayName(theme)} colors`,
    pickSwatch: (v) => write(v),
    mixed: differ && !atDefault,
    trial: colorTrial(host, o.label, { swatch: edit, ...(o.defaultTitle === undefined ? {} : { default: edit(defaultValue) }) }),
    ...(o.defaultTitle === undefined
      ? {}
      : { default: { title: o.defaultTitle, on: atDefault, pick: () => { if (!atDefault) write(defaultValue); } } }),
    ...(act === undefined
      ? {}
      : { form: { shown: mode === "none" || mode === "rainbow" ? (gradient ? "gradient" : "solid") : mode, forms: ["solid", "gradient"], pick: act.pickMode } }),
    ...(o.rainbow === true ? { rainbow: {} } : {}),
    custom: { shown: typed(host, setting) ?? (differ ? undefined : watchCustomBoxColor(color)), pick: custom },
    wrap: (body) => typingField(host, setting, body),
  });
}

/** Whether a color read through the host (`ColorPickerSource.color`) differs
 * between the picked tiles. */
function pickedValueDiffers(host: TileSettingsHost, color: () => string | undefined): boolean {
  const pick = host.picked;
  if (pick === undefined || pick.ids.length < 2) return false;
  const first = pick.as(pick.ids[0]!, color);
  return pick.ids.slice(1).some((id) => {
    const c = pick.as(id, color);
    return !(c === first || (c !== undefined && first !== undefined && sameWatchColor(c, first)));
  });
}

// ── styling: State ───────────────────────────────────────────────────────

/** The words of each State row; the rows and their order are the table's. */
const STATE_ROW_LABELS: Readonly<Record<string, string>> = {
  showTargetTempOnTile: "Target temperature",
  showCurrentTempOnTile: "Current temperature",
  statusTextShadow: "Text shadow",
  stateValueLabelStyle: "Value",
  decimalPlaces: "Decimals",
  badgeFontSizeOverride: "Size",
  stateBarStyle: "Bar",
  stateBarColorStyle: "Bar color",
  stateBarBorder: "Bar border",
  stateBarShadow: "Bar shadow",
  showActivityStatus: "Show status badge",
  statusIconSizeOverride: "Icon size",
};

/** A State row as One Look draws it: greyed with its reason where it does
 * nothing on the kind, else with its line under it where One Look has one. */
function renderStateRow(host: TileSettingsHost, row: WatchStateRow): TemplateResult | typeof nothing {
  if (!oneLook(host)) return stateRow(host, row);
  const kind = tileKind(tileEntityId(host.tile));
  const off = oneLookStateRowOff(kind, row.key);
  if (off !== undefined) return greyed(off, stateRow(host, row));
  const note = oneLookStateRowNote(kind, row.key, row.value);
  const body = stateRow(host, row, true);
  return note === undefined ? body : html`${body}<div class="hint ts-under">${note}</div>`;
}

function stateRow(host: TileSettingsHost, row: WatchStateRow, oneLookOn = false): TemplateResult | typeof nothing {
  const label = STATE_ROW_LABELS[row.key] ?? row.key;
  const setters = WATCH_STATE_ROW_SETTERS as Record<string, Edit<never>>;
  const set = setters[row.key];
  if (set === undefined) return nothing;
  // What the row reads of each picked tile, for Mixed.
  const read = (t: WatchPageTile) => stateRowOf(t, row.key);
  switch (row.key) {
    case "stateValueLabelStyle": {
      // One Look draws no number for some kinds' values (a media player's
      // volume is the bar): those choices are greyed, their reason the
      // button's tooltip.
      const off = oneLookOn ? oneLookValueStylesOff(tileKind(tileEntityId(host.tile))) : {};
      const disabled = Object.fromEntries(Object.keys(off).map((v) => [v, true]));
      return enumRow(host, row.key, label, row.key, String(row.value), set as Edit<string>, {
        disabled, titles: off, picture: neutralPicture(host, set as Edit<string>, VALUE_PICTURE), size: "mini", read, tryName: "State value",
      });
    }
    case "stateBarStyle":
      return enumRow(host, row.key, label, row.key, String(row.value), set as Edit<string>, { picture: neutralPicture(host, set as Edit<string>, BAR_PICTURE), size: "mini", read, tryName: "State bar" });
    case "stateBarColorStyle":
      return enumRow(host, row.key, label, row.key, String(row.value), set as Edit<string>, { read });
    case "decimalPlaces": {
      const { options } = watchDecimalOptions();
      const mixed = pickedMixed(host, read);
      return mixedRow(mixed, segField(label, mixed ? "" : String(row.value), options.map((n) => [String(n), String(n)] as [string, string]), (v) =>
        commit(host, row.key, (d) => (set as Edit<number>)(d, host.pageId, host.tileId, Number(v)))));
    }
    case "badgeFontSizeOverride":
    case "statusIconSizeOverride":
      // One Look's state size is a share of the tile's own, not a fixed
      // point size, so its Auto names no number.
      return autoSizeRow(host, row.key, label, row.key, typeof row.value === "number" ? row.value : undefined, set as Edit<number | null>,
        oneLookOn && row.key === "badgeFontSizeOverride" ? "Auto" : undefined, read);
    default:
      return boolRow(host, row.key, label, row.value === true, set as Edit<boolean>, read);
  }
}

/** A State card's rows. */
function stateRows(host: TileSettingsHost, rows: readonly WatchStateRow[]): (TemplateResult | typeof nothing)[] {
  return rows.map((row) => renderStateRow(host, row));
}

/** The State rows a rule's style cannot hold: the phone fixes both on for
 * a domain. */
const NO_DOMAIN_STATE_ROWS: ReadonlySet<string> = new Set(["showTargetTempOnTile", "showCurrentTempOnTile"]);

function renderState(host: TileSettingsHost): TemplateResult {
  const domain = host.domainStyle === true;
  const look = oneLook(host);
  const kind = tileKind(tileEntityId(host.tile));
  const cards = watchTileStateCards(host.tile, { oneLook: look })
    .map((card) => (domain ? { ...card, rows: card.rows.filter((row) => !NO_DOMAIN_STATE_ROWS.has(row.key)) } : card))
    .filter((card) => !domain || card.rows.length > 0);
  if (cards.length === 0) return html`<p class="hint keep">${watchStateEmptyText()}</p>`;
  return html`
    ${cards.map((card) => {
      const subtitle = (look ? oneLookCardSubtitle(card.id, kind) : undefined) ?? card.subtitle;
      return html`<div class="ts-group">
      <div class="ts-sub-h"><span>${card.title}</span></div>
      ${subtitle === "" ? nothing : html`<div class="hint ts-sub-note">${subtitle}.</div>`}
      ${stateRows(host, card.rows)}
      ${look ? stateCardNote(host, card.id) : nothing}</div>`;
    })}
    ${resetRow(host, "state", "State")}`;
}

/** One Look's line under a card for a tile the iPhone draws as a picture or
 * a chart, in the disc layout, where neither the bar nor the pill shows. */
function stateCardNote(host: TileSettingsHost, cardId: string): TemplateResult | typeof nothing {
  const kind = tileKind(tileEntityId(host.tile));
  const note = kind === "media_player" && watchMediaArtwork(host.tile) && cardId === "bar" ? oneLookArtworkNote()
    : kind === "sensor" && watchSensorChart(host.tile) !== undefined && cardId === "valueLabel" ? oneLookChartNote()
    : undefined;
  return note === undefined ? nothing : html`<div class="hint ts-under">${note}</div>`;
}

// ── What is on the tile, as rows ─────────────────────────────────────────
//
// One row for each part the tile draws (the icon, the name, each card of the
// State task): a switch where the part can be left off, its name, then its
// Style, its Color and its Size, and More for the rest. A part that is off
// is one grey row. The controls are the parts' own (`namePieces`,
// `iconSizePieces`, `renderIconGlow`, `stateRow`), so every setter, Mixed
// and each refusal work as they do in a list. A cell hides its control's
// title, which the column's heading and the row's name say (CSS,
// `.ts-row-c`). Plan: app repo docs/panel_simple_editor_plan_2026-12.md,
// step 3.

/** The words of a part that is switched off. */
export const ROW_OFF_WORDS = "Not on the tile";

/** One part on the tile, as its row is drawn. */
interface OnRow {
  id: string;
  /** The inspector part the row belongs to, for its Changed mark. */
  part: TileInspectorPart;
  name: string;
  /** The row's tooltip: what the part is. */
  title?: string;
  /** The leading switch, where the part can be left off the tile. */
  sw?: TemplateResult | typeof nothing;
  /** Off: the row is grey and says `ROW_OFF_WORDS` unless a cell is left. */
  off?: boolean;
  /** A line in place of the cells: why the part has no settings now. */
  note?: string;
  style?: TemplateResult | typeof nothing;
  /** The Style cell runs over the Color cell too. */
  wide?: boolean;
  color?: TemplateResult | typeof nothing;
  /** The whole color picker, opened under the row by the Color cell's well. */
  colorPanel?: TemplateResult | typeof nothing;
  size?: TemplateResult | typeof nothing;
  /** The rest of the part's settings, under More. */
  more?: readonly (TemplateResult | typeof nothing)[];
}

const rowMoreKey = (id: string) => `${KEY}:rowMore:${id}`;
const rowColorKey = (id: string) => `${KEY}:rowColor:${id}`;

/** A row's switch: whether the part is on the tile. Indeterminate while the
 * picked tiles differ; a press then sets every one. */
function rowSwitch(title: string, value: boolean, mixed: boolean, set: (on: boolean) => void): TemplateResult {
  return html`<label class="ts-row-switch" title=${mixed ? `${title} (${MIXED_WORD.toLowerCase()})` : title}><input type="checkbox" role="switch" aria-label=${title}
    .checked=${!mixed && value} .indeterminate=${mixed} @change=${(e: Event) => set((e.target as HTMLInputElement).checked)} /></label>`;
}

/** A small switch with its word after it, for a cell that holds two. */
function rowChip(word: string, title: string, value: boolean, mixed: boolean, set: (on: boolean) => void): TemplateResult {
  return html`<label class="ts-row-chip" title=${mixed ? `${title} (${MIXED_WORD.toLowerCase()})` : title}><input type="checkbox" role="switch" aria-label=${title}
    .checked=${!mixed && value} .indeterminate=${mixed} @change=${(e: Event) => set((e.target as HTMLInputElement).checked)} /><span>${word}</span></label>`;
}

/** The Color cell of a row whose color is a whole picker: a well that shows
 * the color now and opens the picker under the row. */
function rowColorWell(host: TileSettingsHost, id: string, name: string, color: string | undefined, mixed: boolean): TemplateResult {
  const open = host.uiState.get(rowColorKey(id)) === true;
  const hex = mixed ? undefined : watchCustomBoxColor(color);
  const words = mixed ? MIXED_WORD : color === undefined ? "Auto" : hex ?? "Custom";
  return html`<button type="button" class="ts-well ${open ? "on" : ""}" aria-expanded=${open ? "true" : "false"} title=${`${name}: ${words}. ${open ? "Close the colors" : "Pick a color"}`}
    @click=${() => { if (open) host.uiState.delete(rowColorKey(id)); else host.uiState.set(rowColorKey(id), true); host.requestUpdate(); }}>
    <i class=${hex === undefined ? "auto" : ""} style=${hex === undefined ? "" : `background:${hex}`} aria-hidden="true"></i><span>${words}</span>
    <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
  </button>`;
}

/** The icon's row: Glow and Shadow, its size, and under More the glow's own
 * settings and what the tile does while it is off. */
function iconOnRow(host: TileSettingsHost, parts: readonly TileInspectorPart[]): OnRow | undefined {
  if (!parts.includes("iconLook") && !parts.includes("glow") && !parts.includes("whenOff")) return undefined;
  const part: TileInspectorPart = parts.includes("iconLook") ? "iconLook" : parts.includes("glow") ? "glow" : "whenOff";
  const none = everyPicked(host, () => watchTileDrawsNoIcon(host.tile));
  const whenOff = parts.includes("whenOff") ? renderWhenOff(host) : nothing;
  if (none) return { id: "icon", part, name: "Icon", note: NO_ICON_NOTE, more: [whenOff] };
  const s = watchTileIconSettings(host.tile);
  const size = parts.includes("iconLook") ? iconSizePieces(host) : undefined;
  const glow = parts.includes("glow");
  return {
    id: "icon", part, name: "Icon", wide: true,
    style: html`${glow ? renderIconGlow(host, "switch") : nothing}${!parts.includes("iconLook") ? nothing
      : rowChip("Shadow", "Icon shadow", s.iconShadow, pickedMixed(host, ICON_SHADOW_READ), (on) => commit(host, "iconShadow", (d) => setWatchTileIconShadow(d, host.pageId, host.tileId, on)))}`,
    size: size?.field ?? nothing,
    more: [size?.note ?? nothing, glow ? renderIconGlow(host, "rest") : nothing, whenOff],
  };
}

/** The name's row: its switch, its weight, its color and its size, and under
 * More its design and its shadow. */
function nameOnRow(host: TileSettingsHost): OnRow {
  const p = namePieces(host);
  const sw = p.ownShowName ? nothing : rowSwitch("Show the name on the tile", p.t.showLabel, p.showMixed, p.setShow);
  if (!p.drawn) return { id: "name", part: "text", name: "Name", sw, off: true };
  return {
    id: "name", part: "text", name: "Name", sw,
    style: html`${p.weight}${p.weightMixed ? mixedWord() : nothing}`,
    color: rowColorWell(host, "name", "Name color", p.t.labelColor, p.colorMixed),
    colorPanel: p.color,
    size: p.size,
    more: [p.design, p.weightNote, p.shadow, p.shadowNote, p.sizeNote],
  };
}

/** Where each State row stands in its card's row; the rest go under More. */
const STATE_ROW_CELL: Readonly<Record<string, "sw" | "style" | "color" | "size">> = {
  showActivityStatus: "sw",
  stateValueLabelStyle: "style",
  stateBarStyle: "style",
  showTargetTempOnTile: "style",
  showCurrentTempOnTile: "style",
  stateBarColorStyle: "color",
  badgeFontSizeOverride: "size",
  statusIconSizeOverride: "size",
};

/** The short word of a State switch that shares its cell with another. */
const STATE_CHIP_WORDS: Readonly<Record<string, string>> = { showTargetTempOnTile: "Target", showCurrentTempOnTile: "Current" };

/** The names of the State cards as rows, where the table's title is long. */
const STATE_ROW_NAMES: Readonly<Record<string, string>> = { textSize: "Status", bar: "Bar" };

/** A State row in a cell: greyed with its reason where One Look does not
 * draw it, else the control alone (its line goes under More). */
function stateCell(host: TileSettingsHost, row: WatchStateRow): TemplateResult | typeof nothing {
  const set = (WATCH_STATE_ROW_SETTERS as Record<string, Edit<never>>)[row.key] as Edit<boolean> | undefined;
  const read = (t: WatchPageTile) => stateRowOf(t, row.key);
  const word = STATE_CHIP_WORDS[row.key];
  const body = word !== undefined && set !== undefined
    ? rowChip(word, STATE_ROW_LABELS[row.key] ?? word, row.value === true, pickedMixed(host, read), (on) => commit(host, row.key, (d) => set(d, host.pageId, host.tileId, on)))
    : stateRow(host, row, oneLook(host));
  if (!oneLook(host)) return body;
  const off = oneLookStateRowOff(tileKind(tileEntityId(host.tile)), row.key);
  return off === undefined ? body : greyed(off, body);
}

/** The State task's cards, a row each. */
function stateOnRows(host: TileSettingsHost): { rows: OnRow[]; empty: boolean } {
  const look = oneLook(host);
  const kind = tileKind(tileEntityId(host.tile));
  const domain = host.domainStyle === true;
  const cards = watchTileStateCards(host.tile, { oneLook: look })
    .map((card) => (domain ? { ...card, rows: card.rows.filter((row) => !NO_DOMAIN_STATE_ROWS.has(row.key)) } : card))
    .filter((card) => !domain || card.rows.length > 0);
  const rows = cards.map((card): OnRow => {
    const at = (cell: "sw" | "style" | "color" | "size") => card.rows.filter((r) => STATE_ROW_CELL[r.key] === cell);
    const cells = (cell: "style" | "color" | "size"): TemplateResult | typeof nothing => {
      const found = at(cell);
      return found.length === 0 ? nothing : html`${found.map((r) => stateCell(host, r))}`;
    };
    const shown = at("sw")[0];
    const set = shown === undefined ? undefined : (WATCH_STATE_ROW_SETTERS as Record<string, Edit<never>>)[shown.key] as Edit<boolean> | undefined;
    const subtitle = (look ? oneLookCardSubtitle(card.id, kind) : undefined) ?? card.subtitle;
    const rest = card.rows.filter((r) => STATE_ROW_CELL[r.key] === undefined);
    // The lines of the rows that stand in cells, which have no room there.
    const notes = !look ? [] : card.rows.filter((r) => STATE_ROW_CELL[r.key] !== undefined)
      .map((r) => oneLookStateRowNote(kind, r.key, r.value)).filter((n): n is string => n !== undefined);
    const off = shown !== undefined && shown.value !== true && !pickedMixed(host, (t) => stateRowOf(t, shown.key));
    return {
      id: `state:${card.id}`, part: "state", name: STATE_ROW_NAMES[card.id] ?? card.title,
      ...(subtitle === "" ? {} : { title: `${subtitle}.` }),
      ...(shown === undefined || set === undefined ? {} : {
        sw: rowSwitch(STATE_ROW_LABELS[shown.key] ?? card.title, shown.value === true, pickedMixed(host, (t) => stateRowOf(t, shown.key)),
          (on) => commit(host, shown.key, (d) => set(d, host.pageId, host.tileId, on))),
      }),
      off,
      style: cells("style"), color: cells("color"), size: cells("size"),
      more: [...rest.map((r) => renderStateRow(host, r)), ...notes.map((n) => html`<div class="hint ts-under">${n}</div>`), look ? stateCardNote(host, card.id) : nothing],
    };
  });
  return { rows, empty: cards.length === 0 };
}

/** The rows of What is on the tile, for the parts of its run that show. */
function renderOnRows(host: TileSettingsHost, parts: readonly TileInspectorPart[], changedOf: (part: TileInspectorPart) => boolean): TemplateResult {
  const state = parts.includes("state") ? stateOnRows(host) : undefined;
  const rows: OnRow[] = [
    ...[iconOnRow(host, parts)].filter((r): r is OnRow => r !== undefined),
    ...(parts.includes("text") ? [nameOnRow(host)] : []),
    ...(state?.rows ?? []),
  ];
  const has = (v: TemplateResult | typeof nothing | undefined) => v !== undefined && v !== nothing;
  // The Changed dot of a part stands on its first row.
  const marked = new Set<TileInspectorPart>();
  const draw = (row: OnRow) => {
    const more = (row.more ?? []).filter(has);
    const moreOpen = more.length > 0 && host.uiState.get(rowMoreKey(row.id)) === true;
    const colorOpen = has(row.colorPanel) && host.uiState.get(rowColorKey(row.id)) === true;
    const cellsLeft = has(row.style) || has(row.color) || has(row.size);
    const grey = row.off === true && !cellsLeft;
    const first = !marked.has(row.part);
    marked.add(row.part);
    const mark = !first || !changedOf(row.part) ? nothing
      : host.styles === undefined ? html`<span class="ts-dot" title="Not the default"></span>` : markDot(host, partMark(host, row.part, () => true));
    const toggle = () => { if (moreOpen) host.uiState.delete(rowMoreKey(row.id)); else host.uiState.set(rowMoreKey(row.id), true); host.requestUpdate(); };
    return html`<div class="ts-row ${row.off === true ? "off" : ""}" data-row=${row.id} data-part=${row.part} role="group" aria-label=${row.name}>
        <div class="ts-row-sw">${row.sw ?? nothing}</div>
        <div class="ts-row-n" title=${row.title ?? row.name}><b>${row.name}</b>${mark}</div>
        ${row.note !== undefined ? html`<div class="ts-row-off keep">${row.note}</div>`
          : grey ? html`<div class="ts-row-off">${ROW_OFF_WORDS}</div>`
          : html`<div class="ts-row-c ${row.wide === true ? "wide" : ""}" data-cell="style">${row.style ?? nothing}</div>
            ${row.wide === true ? nothing : html`<div class="ts-row-c" data-cell="color">${row.color ?? nothing}</div>`}
            <div class="ts-row-c" data-cell="size">${row.size ?? nothing}</div>`}
        ${more.length === 0 || grey ? html`<span></span>` : html`<button type="button" class="link ts-row-more" aria-expanded=${moreOpen ? "true" : "false"}
          title=${moreOpen ? "Fold these settings away" : `More settings of the ${row.name.toLowerCase()}`} @click=${toggle}>${moreOpen ? "Hide" : "Options"}</button>`}
      </div>
      ${colorOpen && !grey ? html`<div class="ts-row-x" data-row-x=${row.id}>${row.colorPanel}</div>` : nothing}
      ${moreOpen && !grey ? html`<div class="ts-row-x" data-row-x=${row.id}>${more}</div>` : nothing}`;
  };
  return html`<fieldset class="ts-body ts-rows" ?disabled=${host.busy} aria-label=${TILE_INSPECTOR_GROUP_WORDS.on.title}>
    <div class="ts-row ts-row-h" aria-hidden="true"><span></span><span></span><span>Style</span><span>Color</span><span>Size</span><span></span></div>
    ${rows.map(draw)}
    ${state?.empty === true ? html`<p class="hint keep ts-rows-none">${watchStateEmptyText()}</p>` : nothing}
    ${state === undefined ? nothing : resetRow(host, "state", "Status")}
  </fieldset>`;
}

// ── styling: State Icons and Colors ──────────────────────────────────────

interface StateEditing {
  state: string;
  /** The state's icon, tile color or icon color picker. */
  what: "icon" | "color" | "glyph";
}

function stateEditKey(host: TileSettingsHost): string {
  return `${KEY}:stateEdit:${host.tileId.toUpperCase()}`;
}

// ── a different look for each state ──────────────────────────────────────

/** The Look card's row for the states, its switch and the first tile of its
 * strip, which stands for the tile's own look. */
export const LOOK_STATES_TITLE = "Each state";
export const LOOK_STATES_SWITCH = "A different look for each state";
export const LOOK_STATES_EVERY = "Every state";

type LookStateRow = NonNullable<ReturnType<typeof watchTileStateIcons>>["rows"][number];

/** What the Look card knows of the tile's states. */
export interface LookStates {
  rows: readonly LookStateRow[];
  /** The switch: on while a state holds a look of its own, and once it is
   * turned on. */
  on: boolean;
  /** How many states hold a look of their own. */
  own: number;
  /** The state the color and the icon rows edit; undefined is the tile's own
   * look, which every state without one draws. */
  picked: LookStateRow | undefined;
  /** The switch was turned off over states with a look: it asks first. */
  asking: boolean;
}

function lookStatesKey(host: TileSettingsHost, what: "on" | "state" | "ask"): string {
  return `${KEY}:lookStates:${what}:${host.tileId.toUpperCase()}`;
}

/** Pick the state the Look card's color and icon rows edit; undefined is the
 * tile's own look. */
export function setLookState(host: TileSettingsHost, state: string | undefined): void {
  if (state === undefined) host.uiState.delete(lookStatesKey(host, "state"));
  else host.uiState.set(lookStatesKey(host, "state"), state);
}

/** The states of one tile for the Look card; undefined where the page editor
 * draws no pictures for them, with several tiles picked, for a rule's style
 * and for a kind with no states. */
export function lookStatesOf(host: TileSettingsHost, extras: TileSettingsExtras): LookStates | undefined {
  if (extras.lookStates === undefined || host.picked !== undefined || host.domainStyle === true) return undefined;
  const card = stateIconsCard(host);
  if (card === undefined) return undefined;
  const on = card.any || host.uiState.get(lookStatesKey(host, "on")) === true;
  const key = on ? host.uiState.get(lookStatesKey(host, "state")) : undefined;
  return {
    rows: card.rows,
    on,
    own: card.rows.filter((r) => r.overridden).length,
    picked: card.rows.find((r) => r.key === key),
    asking: card.any && host.uiState.get(lookStatesKey(host, "ask")) === true,
  };
}

/** The switch, and while it is on one small tile per state. A press on a
 * state's tile picks it: the color and the icon rows under the strip are
 * then that state's, and the previews hold it. The first tile is the tile's
 * own look. Turning the switch off over states with a look asks first. */
function renderLookStates(host: TileSettingsHost, extras: TileSettingsExtras, m: LookStates): TemplateResult {
  const pictures = extras.lookStates;
  const pick = (key: string | undefined) => {
    setLookState(host, key);
    pictures?.show(key);
    host.endCoalesce();
    host.requestUpdate();
  };
  const turn = (e: Event) => {
    const box = e.target as HTMLInputElement;
    if (box.checked) host.uiState.set(lookStatesKey(host, "on"), true);
    else if (m.own > 0) {
      // Stays on until the answer.
      box.checked = true;
      host.uiState.set(lookStatesKey(host, "ask"), true);
    } else {
      host.uiState.delete(lookStatesKey(host, "on"));
      if (m.picked !== undefined) return pick(undefined);
    }
    host.requestUpdate();
  };
  const forget = () => { for (const what of ["on", "state", "ask"] as const) host.uiState.delete(lookStatesKey(host, what)); };
  const remove = () => {
    forget();
    pictures?.show(undefined);
    host.endCoalesce();
    commit(host, "stateClear", (d) => clearWatchTileStateOverrides(d, host.pageId, host.tileId));
  };
  const keep = () => { host.uiState.delete(lookStatesKey(host, "ask")); host.requestUpdate(); };
  const tile = (row: LookStateRow | undefined) => {
    const on = m.picked?.key === row?.key;
    const label = row?.label ?? LOOK_STATES_EVERY;
    const title = row === undefined ? "The tile's own look, in every state with none of its own"
      : row.overridden ? `${row.label} has a look of its own` : `${row.label}: the tile's own look`;
    return html`<button type="button" class="ts-st ${on ? "on" : ""}" aria-pressed=${on ? "true" : "false"} title=${title} data-state=${row?.key ?? ""}
      @click=${() => pick(row?.key)}><span class="ts-st-face" aria-hidden="true">${pictures?.face(row?.key) ?? nothing}</span><span class="ts-st-n">${label}${
        row?.overridden === true ? html`<i class="ts-st-own" aria-hidden="true"></i>` : nothing}</span></button>`;
  };
  const picked = m.picked;
  return html`<div class="ts-top-part ts-states-part" aria-label=${LOOK_STATES_TITLE}>
    <div class="ts-top-lab"><span>${LOOK_STATES_TITLE}</span></div>
    <div class="ts-states-top">
        <label class="ts-ic-shadow ts-states-sw"><input type="checkbox" role="switch" .checked=${m.on} ?disabled=${host.busy} @change=${turn} /><span>${LOOK_STATES_SWITCH}</span></label>
        ${m.asking
          ? html`<span class="ts-states-ask" role="alert">Remove the ${m.own === 1 ? "look of 1 state" : `looks of ${m.own} states`}?
              <button type="button" class="pe-chip danger" ?disabled=${host.busy} @click=${remove}>Remove</button>
              <button type="button" class="pe-chip" @click=${keep}>Keep</button></span>`
          : m.on ? nothing : html`<span class="hint ts-states-eg">For example, another color while it is off.</span>`}
    </div>
    ${m.on ? html`<div class="ts-states-strip" role="group" aria-label="The state to change">${tile(undefined)}${m.rows.map(tile)}</div>` : nothing}
    ${picked?.overridden === true
      ? html`<div class="ts-states-after"><span>${picked.label} has a look of its own.</span>${linkButton(`Same as every state`, `${picked.label}: back to the tile's own icon and color`, () => {
          host.endCoalesce();
          commit(host, `state:${picked.key}`, (d) => resetWatchTileState(d, host.pageId, host.tileId, picked.key));
        })}</div>`
      : nothing}
  </div>`;
}

/** The Tile color, Icon or Icon color row while a state is picked: that
 * state's own, under a tag that names it. Default in a color's row, and the
 * x in the icon's box, give the state the tile's own again. */
function renderStatePart(host: TileSettingsHost, part: "color" | "icon" | "iconColor", row: LookStateRow): TemplateResult {
  const title = partTitle(host, part);
  const tileColor = watchTileIconSettings(host.tile).color ?? kindDefaults(host).color;
  const own = part === "color" ? row.color : part === "icon" ? row.icon : row.glyphColor;
  const body = part === "color" ? renderStateColorPicker(host, row.key, row.color, true)
    : part === "iconColor" ? renderStateGlyphColorPicker(host, row.key, row.glyphColor, row.color ?? tileColor, true)
    : renderStateIconBox(host, row, row.color ?? tileColor);
  const name = `${title} while ${row.label}`;
  return html`<section class="ts-sec ts-top-part ts-state-part" data-part=${part} data-state=${row.key} aria-label=${name}>
    <div class="ts-top-lab ts-state-lab">${own === undefined ? nothing : html`<span class="ts-dot" title=${`${row.label} has its own`}></span>`}<span>${title}</span><span class="ts-state-tag">While ${row.label}</span></div>
    <fieldset class="ts-body ts-top-b" id=${`ts-body-${part}`} ?disabled=${host.busy} aria-label=${name}>${body}</fieldset>
  </section>`;
}

/** One state's icon as the Icon row's small box: empty is the tile's own. */
function renderStateIconBox(host: TileSettingsHost, row: LookStateRow, tint: string | undefined): TemplateResult {
  const tileIcon = watchTileIconSettings(host.tile).icon;
  const drawn = tileIcon !== undefined && tileIcon !== "" ? tileIcon : row.defaultIcon;
  return symbolField(
    { icons: host.icons, symbols: host.symbols, device: hostDevice(host), platform: host.platform },
    row.icon ?? "",
    (name) => {
      const value = name.trim();
      host.endCoalesce();
      commit(host, `stateIcon:${row.key}`, (d) => setWatchTileStateIcon(d, host.pageId, host.tileId, row.key, value === "" ? null : value));
    },
    `pe:ts:lookState:${row.key}`,
    {
      label: "",
      tint: watchColorEnds(tint)?.from,
      emptyText: "Same as the tile",
      ...(drawn === undefined ? {} : { emptyGlyph: drawn }),
    },
  );
}

/** The State icons and colors card's rows for the tile, narrowed by the
 * entity's live attributes; undefined for a domain with no states. */
function stateIconsCard(host: TileSettingsHost): ReturnType<typeof watchTileStateIcons> {
  const card = watchTileStateIcons(host.tile, host.hass.states[tileEntityId(host.tile)]?.attributes);
  return card === undefined || card.rows.length === 0 ? undefined : card;
}

/** The card under Icon and color: one row per state of the domain, narrowed
 * by the entity's live attributes. Nothing for a domain with no states. */
function renderStateIcons(host: TileSettingsHost): TemplateResult | typeof nothing {
  const card = stateIconsCard(host);
  if (card === undefined) return nothing;
  const raw = host.uiState.get(stateEditKey(host));
  const editing = typeof raw === "object" && raw !== null ? (raw as StateEditing) : undefined;
  // A tile with no color of its own draws its kind's.
  const tileColor = watchTileIconSettings(host.tile).color ?? kindDefaults(host).color;
  const tileIcon = watchTileIconSettings(host.tile).icon;
  const tileGlyph = watchTileIconSettings(host.tile).glyphColor;
  const look = oneLook(host);
  const toggleEdit = (state: string, what: StateEditing["what"]) => {
    const same = editing?.state === state && editing.what === what;
    if (same) host.uiState.delete(stateEditKey(host));
    else host.uiState.set(stateEditKey(host), { state, what });
    host.endCoalesce();
    host.requestUpdate();
  };
  return html`<div class="ts-sub">
    <div class="ts-sub-h"><span>State icons and colors</span><span class="ts-faint">Optional</span></div>
    <div class="hint ts-sub-note">${oneLook(host) ? ONE_LOOK_STATE_ICONS_NOTE : "An icon or color per state. A state with none uses the tile's."}</div>
    ${card.rows.map((row) => {
      const fill = watchColorEnds(row.color ?? tileColor)?.from;
      // As One Look fills it: deepened so white text reads on it.
      const drawn = (() => { const c = oneLookOwnGlyph(fill); return c === undefined ? undefined : oneLookHex(oneLookDeepenForWhite(c)); })();
      // One Look draws the state as a small tile: its fill, and the icon in
      // its own color (the state's, else the tile's, else white). The old
      // look draws the icon in the color on a dark tile.
      const iconInk = row.glyphColor ?? tileGlyph;
      const ink = look ? (watchColorEnds(iconInk)?.from ?? "#FFFFFF") : (fill ?? "#FFFFFF");
      const symbol = row.icon ?? (tileIcon !== undefined && tileIcon !== "" ? tileIcon : row.defaultIcon);
      const glyph = symbol === undefined ? undefined : host.icons.render(symbol, look ? 16 : 18, ink);
      const open = editing?.state === row.key ? editing.what : undefined;
      const swatch = (value: string | undefined, fallback: string) => {
        const ends = watchColorEnds(value);
        return ends === undefined ? fallback : `linear-gradient(135deg, ${ends.from}, ${ends.to})`;
      };
      return html`<div class="ts-state-row ${row.overridden ? "own" : ""} ${look ? "ol" : ""}">
          <span class="ts-state-glyph ${look ? "tile" : ""}" aria-hidden="true" style=${look ? `--tile:${drawn ?? "#3a3a3c"}` : ""}>${glyph ?? html`<span class="ts-glyph-dot"></span>`}</span>
          <span class="ts-state-label">${row.label}</span>
          <button type="button" class="pe-chip ts-state-color ${open === "color" ? "on" : ""}" aria-expanded=${open === "color" ? "true" : "false"}
            title=${row.color === undefined ? `${row.label}: the tile's color` : `${row.label}: ${row.color}`} aria-label=${`${row.label} ${look ? "tile color" : "color"}`}
            @click=${() => toggleEdit(row.key, "color")}><i class="ts-state-sw ${row.color === undefined ? "inherit" : ""}"
              style=${`--sw:${swatch(row.color ?? tileColor, fill ?? "#FFFFFF")}`}></i>${look ? "Tile color" : "Color"}</button>
          ${look ? html`<button type="button" class="pe-chip ts-state-color ts-state-glyph-color ${open === "glyph" ? "on" : ""}" aria-expanded=${open === "glyph" ? "true" : "false"}
            title=${row.glyphColor === undefined ? `${row.label}: the tile's icon color` : `${row.label}: icon ${row.glyphColor}`} aria-label=${`${row.label} icon color`}
            @click=${() => toggleEdit(row.key, "glyph")}><i class="ts-state-sw ${row.glyphColor === undefined ? "inherit" : ""}"
              style=${`--sw:${swatch(iconInk, "#FFFFFF")}`}></i>Icon color</button>` : nothing}
          <button type="button" class="pe-chip ts-state-icon ${open === "icon" ? "on" : ""}" aria-expanded=${open === "icon" ? "true" : "false"}
            title=${row.icon === undefined ? `${row.label}: no icon of its own` : `${row.label}: ${row.icon}`}
            @click=${() => toggleEdit(row.key, "icon")}>Icon</button>
          ${row.overridden
            ? html`<button type="button" class="pe-icon-btn ts-state-reset" title=${`${row.label}: back to the tile's icon and color`} aria-label=${`Reset ${row.label}`}
                @click=${() => commit(host, `state:${row.key}`, (d) => resetWatchTileState(d, host.pageId, host.tileId, row.key))}>${uiIcon("undo")}</button>`
            : html`<span class="ts-state-reset"></span>`}
        </div>
        ${open === "icon" ? renderStateIconPicker(host, row.key, row.icon, watchColorEnds(row.color ?? tileColor)?.from) : nothing}
        ${open === "color" ? renderStateColorPicker(host, row.key, row.color) : nothing}
        ${open === "glyph" ? renderStateGlyphColorPicker(host, row.key, row.glyphColor, row.color ?? tileColor ?? kindDefaults(host).color) : nothing}`;
    })}
    ${card.any
      ? html`<div class="ts-after">${linkButton("Reset every state", "Every state back to the tile's icon and color", () => {
          host.uiState.delete(stateEditKey(host));
          commit(host, "stateClear", (d) => clearWatchTileStateOverrides(d, host.pageId, host.tileId));
        })}</div>`
      : nothing}
  </div>`;
}

/** Where State icons and colors would be with several tiles picked: one
 * grey line, when a picked tile has the card. */
function renderStateIconsOff(host: TileSettingsHost): TemplateResult | typeof nothing {
  const has = somePicked(host, () => (watchTileStateIcons(host.tile, host.hass.states[tileEntityId(host.tile)]?.attributes)?.rows.length ?? 0) > 0);
  return has ? html`<p class="hint keep ts-picked-off">State icons and colors: ${(wideLevel(host) ? LEVEL_HIDDEN_NOTE : PICKED_HIDDEN_NOTE).toLowerCase()}.</p>` : nothing;
}

function renderStateIconPicker(host: TileSettingsHost, state: string, icon: string | undefined, tint: string | undefined): TemplateResult {
  const setting = `stateIcon:${state}`;
  // Starts open: a click on the state's Icon button is what asked for it.
  return html`<div class="ts-nested">${symbolField(
    { icons: host.icons, symbols: host.symbols, device: hostDevice(host), platform: host.platform },
    icon ?? "",
    (name) => {
      const value = name.trim();
      if (value === "") return;
      commit(host, setting, (d) => setWatchTileStateIcon(d, host.pageId, host.tileId, state, value));
    },
    `pe:ts:state:${state}`,
    { defaultOpen: true, clearable: false, tint },
  )}</div>`;
}

function renderStateColorPicker(host: TileSettingsHost, state: string, color: string | undefined, bare = false): TemplateResult {
  const setting = `stateColor:${state}`;
  const theme = watchPageSwatchTheme(host.page);
  const write = (value: string | null, typing = false) =>
    commit(host, setting, (d) => setWatchTileStateColor(d, host.pageId, host.tileId, state, value), { typing });
  const custom = (value: string | undefined) => {
    const reason = watchColorRefusal(value, hostDevice(host));
    if (reason !== undefined || value === undefined) return commit(host, setting, (d) => d, { reason: reason ?? "Pick a color." });
    write(value, true);
  };
  return html`<div class=${bare ? "ts-state-bare" : "ts-nested"}>
    ${colorPickerView({
      color,
      swatches: watchThemeSwatches(theme, false),
      swatchesLabel: `${watchThemeDisplayName(theme)} colors`,
      pickSwatch: (v) => write(v),
      default: { title: "The tile's color", on: color === undefined, pick: () => write(null) },
      custom: { shown: typed(host, setting) ?? watchCustomBoxColor(color), pick: custom },
      trial: colorTrial(host, "State color", { swatch: (v) => (d) => setWatchTileStateColor(d, host.pageId, host.tileId, state, v), default: (d) => setWatchTileStateColor(d, host.pageId, host.tileId, state, null) }),
      wrap: (body) => typingField(host, setting, body),
    })}
  </div>`;
}

/** One state's Icon color: strong icon swatches, Default (the tile's Icon
 * color), a custom box, and the hard to see warning against the state's
 * tile color. The first icon color a tile gets turns Icon shadow on, as
 * the tile's own Icon color does. */
function renderStateGlyphColorPicker(host: TileSettingsHost, state: string, color: string | undefined, fill: string | undefined, bare = false): TemplateResult {
  const setting = `stateGlyph:${state}`;
  const edit = (value: string | null) => (d: WatchPagesDocument) => {
    const t = watchTileIconSettings(host.tile);
    const first = value !== null && t.glyphColor === undefined && !t.iconShadow
      && !(typeof host.tile.stateGlyphColors === "object" && host.tile.stateGlyphColors !== null && Object.keys(host.tile.stateGlyphColors).length > 0);
    const next = setWatchTileStateGlyphColor(d, host.pageId, host.tileId, state, value);
    return first && next !== d ? setWatchTileIconShadow(next, host.pageId, host.tileId, true) : next;
  };
  const write = (value: string | null, typing = false) => commit(host, setting, edit(value), { typing });
  const custom = (value: string | undefined) => {
    const reason = watchColorRefusal(value, hostDevice(host));
    if (reason !== undefined || value === undefined) return commit(host, setting, (d) => d, { reason: reason ?? "Pick a color." });
    write(value, true);
  };
  const hard = iconColorHardToSee(color ?? watchTileIconSettings(host.tile).glyphColor, fill);
  return html`<div class=${bare ? "ts-state-bare" : "ts-nested"}>
    ${colorPickerView({
      color,
      swatches: ICON_COLOR_SWATCHES,
      swatchesLabel: "Icon colors",
      pickSwatch: (v) => write(v),
      default: { title: "The tile's icon color", on: color === undefined, pick: () => write(null) },
      custom: { shown: typed(host, setting) ?? watchCustomBoxColor(color), pick: custom },
      trial: colorTrial(host, "State icon color", { swatch: (v) => edit(v), default: edit(null) }),
      wrap: (body) => typingField(host, setting, body),
    })}
    ${hard ? html`<div class="ts-ic-warn ts-under" role="status">${watchTileIconSettings(host.tile).iconShadow ? ICON_COLOR_HARD_TO_SEE_NOTE : ICON_COLOR_HARD_TO_SEE_SHADOW_NOTE}</div>` : nothing}
  </div>`;
}

// ── styling: Border ──────────────────────────────────────────────────────

// A spacer and a header show only what the watch draws of them, which is a
// departure from the phone: it shows every Border and Background row on
// them, and most do nothing there. The watch's `SpacerTile` reads the color,
// the pattern and `borderThickness` (a solid border at any thickness but
// none, whatever the style says); its `DividerTile` reads no Border or
// Background key at all, so a header has neither section
// (`watchTileSettingsSections`).

/** What each Border row reads of a tile, for Mixed. */
const BORDER_READ = {
  style: (t: WatchPageTile) => watchTileBorderSettings(t).style,
  thickness: (t: WatchPageTile) => watchTileBorderSettings(t).thickness,
  lineStyle: (t: WatchPageTile) => watchTileBorderSettings(t).lineStyle,
  glow: (t: WatchPageTile) => watchTileBorderSettings(t).glow,
  animation: (t: WatchPageTile) => watchTileBorderSettings(t).animation,
  speed: (t: WatchPageTile) => watchTileBorderSettings(t).speed,
  intensity: (t: WatchPageTile) => watchTileBorderSettings(t).intensity,
  size: (t: WatchPageTile) => watchTileBorderSettings(t).size,
  activeOnly: (t: WatchPageTile) => watchTileBorderSettings(t).activeOnly,
};

function renderBorder(host: TileSettingsHost): TemplateResult {
  const b = watchTileBorderSettings(host.tile);
  const reset = (key: string) => resetValue("border", key);
  if (tileKind(tileEntityId(host.tile)) === "spacer") {
    return html`
      ${enumRow(host, "borderThickness", "Thickness", "borderThickness", b.thickness, setWatchTileBorderThickness, { ...SMALL_THICKNESS, read: BORDER_READ.thickness, tryName: "Border thickness" })}
      <div class="hint ts-under">A spacer draws a plain line in its own color at this thickness. The other border settings do nothing on it.</div>
      ${resetRow(host, "border", "Border")}`;
  }
  // The app draws an Animate border at this thickness and glows it while
  // the tile is on, as it does a Line, and with no animation it draws a
  // still line the same way. In One Look Extra Thin still draws on it
  // (`TileStyleModifier.borderWidth`).
  const animatedLine = html`
      ${enumRow(host, "borderThickness", "Thickness", "borderThickness", b.thickness, setWatchTileBorderThickness, { ...SMALL_THICKNESS, read: BORDER_READ.thickness, tryName: "Border thickness" })}
      ${sliderRow(host, "borderGlow", "Glow", "borderGlow", b.glow, setWatchTileBorderGlow, { reset: reset("borderGlow"), percent: true, read: BORDER_READ.glow })}`;
  return html`
    ${enumRow(host, "borderStyle", "Style", "borderStyle", b.style, setWatchTileBorderStyle, {
      picture: neutralPicture(host, setWatchTileBorderStyle, BORDER_PICTURE), size: "thumb", read: BORDER_READ.style, tryName: "Border style",
    })}
    ${b.style === "line" ? html`
      ${oneLook(host) ? oneLookThickness(host, b.thickness) : enumRow(host, "borderThickness", "Thickness", "borderThickness", b.thickness, setWatchTileBorderThickness, { ...SMALL_THICKNESS, read: BORDER_READ.thickness, tryName: "Border thickness" })}
      ${enumRow(host, "borderLineStyle", "Line style", "borderLineStyle", b.lineStyle, setWatchTileBorderLineStyle, { picture: lineStyleLine, size: "small", read: BORDER_READ.lineStyle, tryName: "Border line style" })}
      ${sliderRow(host, "borderGlow", "Glow", "borderGlow", b.glow, setWatchTileBorderGlow, { reset: reset("borderGlow"), percent: true, read: BORDER_READ.glow })}` : nothing}
    ${b.style === "animate" ? html`
      ${tryEnumRow(host, "borderAnimation", "Animation", "borderAnimation", b.animation, setWatchTileBorderAnimation, BORDER_READ.animation, "Border animation")}
      ${b.animation === "none" ? nothing : html`
        ${sliderRow(host, "borderSpeed", "Speed", "borderAnimationSpeed", b.speed, setWatchTileBorderSpeed, { reset: reset("borderAnimationSpeed"), read: BORDER_READ.speed })}
        ${sliderRow(host, "borderIntensity", "Intensity", "borderAnimationIntensity", b.intensity, setWatchTileBorderIntensity, { reset: reset("borderAnimationIntensity"), read: BORDER_READ.intensity })}
        ${sliderRow(host, "borderSize", "Size", "borderAnimationSize", b.size, setWatchTileBorderSize, { reset: reset("borderAnimationSize"), read: BORDER_READ.size })}`}
      ${animatedLine}` : nothing}
    ${b.style === "none" ? nothing : html`
      ${boolRow(host, "borderActiveOnly", "Only when on", b.activeOnly, setWatchTileBorderActiveOnly, BORDER_READ.activeOnly)}
      ${colorPicker(host, "borderColor", {
        label: "Border color",
        color: () => watchTileBorderSettings(host.tile).color,
        gradient: true,
        rainbow: true,
        defaultTitle: "The tile's color",
        write: (d, v) => setWatchTileBorderColor(d, host.pageId, host.tileId, v),
      })}`}
    ${resetRow(host, "border", "Border")}`;
}

/** A Line border's Thickness in One Look: the hairlines are dropped for the
 * look's own rim, so Extra Thin is greyed, and a tile that holds one is told
 * why it draws no border. */
function oneLookThickness(host: TileSettingsHost, thickness: string): TemplateResult {
  const row = enumRow(host, "borderThickness", "Thickness", "borderThickness", thickness, setWatchTileBorderThickness, {
    ...SMALL_THICKNESS,
    read: BORDER_READ.thickness,
    tryName: "Border thickness",
    disabled: { extraThin: true },
    titles: { extraThin: ONE_LOOK_EXTRA_THIN_REASON },
  });
  return oneLookDrawsThickness(thickness) ? row : html`${row}<div class="hint keep ts-under">${ONE_LOOK_EXTRA_THIN_REASON}</div>`;
}

// ── styling: Background ──────────────────────────────────────────────────

/** What each Background row reads of a tile, for Mixed. */
const BACKGROUND_READ = {
  pattern: (t: WatchPageTile) => watchTileBackgroundSettings(t).pattern,
  patternOpacity: (t: WatchPageTile) => watchTileBackgroundSettings(t).patternOpacity,
  patternScale: (t: WatchPageTile) => watchTileBackgroundSettings(t).patternScale,
  effect: (t: WatchPageTile) => watchTileBackgroundSettings(t).effect,
  effectActiveOnly: (t: WatchPageTile) => watchTileBackgroundSettings(t).effectActiveOnly,
  speed: (t: WatchPageTile) => watchTileBackgroundSettings(t).speed,
  intensity: (t: WatchPageTile) => watchTileBackgroundSettings(t).intensity,
  size: (t: WatchPageTile) => watchTileBackgroundSettings(t).size,
};

/** The picked tile's own color as One Look fills a tile with it, for what
 * the inspector draws in it (the pattern thumbs, the Look card's light).
 * Undefined while the picked tiles differ in color, and for a tile with no
 * color to read. */
function tileOwnColor(host: TileSettingsHost): string | undefined {
  if (host.domainStyle === true || pickedMixed(host, (t) => watchTileIconSettings(t).color)) return undefined;
  const own = oneLookOwnGlyph(watchColorEnds(watchTileIconSettings(host.tile).color ?? kindDefaults(host).color)?.from);
  return own === undefined ? undefined : oneLookHex(oneLookDeepenForWhite(own));
}

function renderBackground(host: TileSettingsHost): TemplateResult {
  const g = watchTileBackgroundSettings(host.tile);
  const reset = (key: string) => resetValue("background", key);
  // The pattern's thumbs stand on the tile's own color, as One Look fills it,
  // so a thumb shows the pattern as the tile will. Picked tiles that differ
  // in color, and a tile with none, get the neutral ground.
  const ground = tileOwnColor(host) ?? PATTERN_GROUND;
  return html`
    <div class="ts-short">${shortPictureRow(host, "pattern", "Pattern", "backgroundPattern", g.pattern, setWatchTilePattern, {
      picture: (v) => patternSwatch(v, ground), size: "thumb", read: BACKGROUND_READ.pattern, tryName: "Pattern",
    })}</div>
    ${g.pattern === "none" ? nothing : html`
      ${sliderRow(host, "patternOpacity", "Opacity", "patternOpacity", g.patternOpacity, setWatchTilePatternOpacity, { reset: reset("patternOpacity"), percent: true, read: BACKGROUND_READ.patternOpacity })}
      ${sliderRow(host, "patternScale", "Size", "patternScale", g.patternScale, setWatchTilePatternScale, { read: BACKGROUND_READ.patternScale })}
      ${colorPicker(host, "patternColor", {
        label: "Pattern color",
        color: () => watchTileBackgroundSettings(host.tile).patternColor,
        gradient: true,
        defaultTitle: `Gray, the ${hostDeviceNoun(host)}'s own pattern color`,
        write: (d, v) => setWatchTilePatternColor(d, host.pageId, host.tileId, v),
      })}`}
    ${tileKind(tileEntityId(host.tile)) === "spacer" ? resetRow(host, "background", "Background") : renderEffect(host, g, reset, ground)}`;
}

function renderEffect(host: TileSettingsHost, g: ReturnType<typeof watchTileBackgroundSettings>, reset: (key: string) => unknown, ground: string): TemplateResult {
  return html`
    <div class="ts-short ts-short-fx">${shortPictureRow(host, "effect", "Motion", "tileAnimation", g.effect, setWatchTileEffect, {
      // The previews draw an effect as a still glow, so each choice has a
      // small moving sketch of its own, on the tile's color.
      picture: (v) => effectSwatch(v, ground),
      size: "thumb", read: BACKGROUND_READ.effect, tryName: "Motion",
    })}</div>
    ${g.effect === "none" ? nothing : html`
      ${boolRow(host, "effectActiveOnly", "Only when on", g.effectActiveOnly, setWatchTileEffectActiveOnly, BACKGROUND_READ.effectActiveOnly)}
      ${colorPicker(host, "effectColor", {
        label: "Effect color",
        color: () => watchTileBackgroundSettings(host.tile).effectColor,
        gradient: true,
        rainbow: true,
        defaultTitle: "The tile's color",
        write: (d, v) => setWatchTileEffectColor(d, host.pageId, host.tileId, v),
      })}
      ${sliderRow(host, "effectSpeed", "Speed", "animationSpeed", g.speed, setWatchTileEffectSpeed, { reset: reset("animationSpeed"), read: BACKGROUND_READ.speed })}
      ${sliderRow(host, "effectIntensity", "Intensity", "animationIntensity", g.intensity, setWatchTileEffectIntensity, { reset: reset("animationIntensity"), read: BACKGROUND_READ.intensity })}
      ${sliderRow(host, "effectSize", "Size", "animationSize", g.size, setWatchTileEffectSize, { reset: reset("animationSize"), read: BACKGROUND_READ.size })}`}
    ${resetRow(host, "background", "Background")}`;
}

/** This module's rules, in the page editor's sheet after the shared form
 * rules and the editor's own. Prefix classes with `ts-`. */
export const tileSettingsStyles = css`
  /* The section cards are the shared inspector's (\`.sec\`, editor-chrome.ts);
     this only stacks them. */
  .ts-root { display: flex; flex-direction: column; }
  /* A removed kind's one line, where its tasks would be. */
  .ts-removed { margin: 6px 0 2px; }
  /* The row under the last card: Delete tile. */
  .ts-acts { display: flex; flex-wrap: wrap; gap: 6px; padding: 12px 0 0; }
  /* A fieldset only to switch every control off at once while a save is
     out; it draws nothing of its own. */
  fieldset.ts-body, fieldset.ts-plain { margin: 0; padding: 0; border: 0; min-width: 0; }
  /* A control One Look does not draw, greyed in place: its rows keep the
     card's layout as if the fieldset were not there. */
  fieldset.ts-plain.ts-off { display: contents; }
  fieldset.ts-body { display: flex; flex-direction: column; gap: 2px; padding: 2px 0 0; --wa-lab: 112px; }
  .ts-body .hint { margin: 0 0 4px; }
  /* Where a row's control starts: the title column and the gap after it
     (\`--ts-gap\`, 8px in a card, 12px in the tile inspector's groups). */
  .ts-body .hint.ts-under { padding-left: calc(var(--wa-lab) + var(--ts-gap, 8px)); margin-top: -2px; }
  .ts-nested .hint.ts-under { padding-left: calc(var(--wa-lab) + var(--ts-gap, 8px)); }
  .ts-note { padding-left: calc(var(--wa-lab) + var(--ts-gap, 8px)); }
  .ts-faint { color: var(--wa-muted); font-weight: 400; }
  /* The iPhone tag on a card or group only the iPhone reads. */
  .ts-dev-tag {
    display: inline-flex; align-items: center; gap: 3px; flex: none; margin-left: 6px; padding: 0 6px; height: 16px;
    border: 1px solid var(--wa-line-strong); border-radius: 10px; vertical-align: 1px;
    font-size: 10.5px; font-weight: 600; letter-spacing: 0; color: var(--wa-muted);
  }
  .ts-dev-tag svg { width: 10px; height: 10px; flex: none; }
  .ts-sub-h > .ts-dev-tag { margin-left: 0; }

  .ts-glyph-dot { width: 10px; height: 10px; border-radius: 50%; background: rgba(255, 255, 255, .55); }
  .ts-target-now { padding: 4px 0 2px; font-size: 13px; font-weight: 600; overflow-wrap: anywhere; }
  .ts-chips, .ts-after { display: flex; flex-wrap: wrap; gap: 6px; padding: 2px 0 6px; }
  .ts-after { padding-left: calc(var(--wa-lab) + var(--ts-gap, 8px)); }

  .ts-swatch-row { padding: 2px 0 4px calc(var(--wa-lab) + var(--ts-gap, 8px)); }
  .ts-swatches { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
  /* A color picker's Default chip leads its swatches (\`color-picker.ts\`),
     a little shorter than a chip alone so the row keeps the swatches' height. */
  .ts-swatches > .ts-color-default { min-height: 24px; margin-right: 2px; }
  .ts-swatch {
    width: 20px; height: 20px; padding: 0; border: 0; border-radius: 50%; cursor: pointer;
    background: var(--sw); box-shadow: inset 0 0 0 1px rgba(128, 128, 128, .45);
  }
  .ts-swatch:hover:not(:disabled) { transform: scale(1.12); }
  .ts-swatch.on { box-shadow: 0 0 0 2px var(--wa-card), 0 0 0 4px var(--wa-accent); }
  .ts-swatch:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--wa-card), 0 0 0 4px var(--wa-accent), var(--wa-ring); }
  /* The Custom swatch, last in the row (\`color-picker.ts\`): a color wheel,
     with the custom color in its middle while one is picked. The Custom row
     under the swatches shows only then, or once the swatch is pressed. */
  .ts-swatch.ts-swatch-custom { background: var(--sw-in, none), conic-gradient(#ff453a, #ffd60a, #30d158, #64d2ff, #0a84ff, #bf5af2, #ff453a); }
  .ts-custom[hidden] { display: none; }
  /* One large picture of the tile, over a row that changes it (Glow). */
  .ts-big-pic {
    display: flex; align-items: center; justify-content: center; width: 168px; height: 108px; margin: 2px 0 8px calc(var(--wa-lab) + var(--ts-gap, 8px));
    border-radius: 12px; background: #000;
  }
  /* The watch has no opacity, so the panel's color box shows none. */
  .ts-no-alpha .color-box .alpha { display: none; }
  .ts-no-alpha .color-box { padding-right: 6px; }

  /* A row whose control needs the card's whole width: title above. */
  .ts-entity-pick .field.entity-field { display: block; padding: 0; }
  .ts-entity-pick .field.entity-field > span:first-child { display: none; }
  .ts-stack .field { grid-template-columns: minmax(0, 1fr); gap: 4px; padding: 2px 0; }
  .ts-stack .field.entity-field > :not(:first-child) { grid-column: 1; }
  .ts-with-link { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .ts-with-link > .field { flex: 1; min-width: 0; }
  /* A link drawn as one: the theme's accent is a grey close to the text, so
     without the underline a link read as plain words. */
  .ts-link {
    flex: none; font-size: 12px; color: var(--wa-ink); text-decoration: underline;
    text-decoration-color: color-mix(in srgb, currentColor 40%, transparent); text-underline-offset: 3px;
  }
  .ts-link:hover { text-decoration-color: currentColor; }
  .hint .ts-link { margin-left: 4px; }
  button.ghost.ts-reset-btn { border-color: var(--wa-line-strong); color: var(--wa-label, var(--wa-muted)); font-size: 12px; }
  button.ghost.ts-reset-btn svg { width: 13px; height: 13px; flex: none; }
  button.ghost.ts-reset-btn:hover:not(:disabled) { color: var(--wa-ink); }

  .ts-sub { display: flex; flex-direction: column; gap: 2px; margin: 6px 0 4px; }
  /* A card's groups (the Icon card's icon, color, glow; the State card's
     parts), a hairline between each. An empty group draws no line. */
  .ts-group { display: flex; flex-direction: column; gap: 2px; }
  .ts-group:empty { display: none; }
  .ts-group + .ts-group:not(:empty) { margin-top: 8px; padding-top: 10px; border-top: 1px solid var(--wa-line); }
  .ts-group > .ts-sub:first-child, .ts-group > .ts-sub-h:first-child { margin-top: 0; }
  .ts-streams { margin: 0 0 6px; }
  .ts-streams b { font-weight: 600; }
  .ts-play { align-items: center; }
  .ts-play-btns { display: flex; gap: 6px; flex-wrap: wrap; }
  .ts-play-box { width: 100%; max-height: 360px; border-radius: 8px; margin: 4px 0 2px; }
  .ts-sub-h { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-top: 6px;
    font-size: 11.5px; font-weight: 650; color: var(--wa-muted); letter-spacing: .02em; }
  /* A group's one line of description, under its heading and over its rows,
     so it never reads as the help of whichever row came last. */
  .ts-body .hint.ts-sub-note { margin: -1px 0 4px; }

  /* One state per row: its glyph and name, then its Color and Icon chips and
     the Reset that shows once the state has its own. */
  .ts-state-row {
    display: grid; grid-template-columns: 22px minmax(0, 1fr) auto auto 26px; align-items: center; gap: 6px;
    min-height: 34px; padding: 2px 4px; border-radius: 8px;
  }
  .ts-state-row:hover { background: color-mix(in srgb, var(--wa-hover) 60%, transparent); }
  .ts-state-glyph { display: grid; place-items: center; width: 22px; height: 22px; }
  .ts-state-glyph svg { display: block; }
  /* One Look: the state as a small tile, its fill behind the icon in its own color. */
  .ts-state-row.ol { grid-template-columns: 26px minmax(0, 1fr) auto auto auto 26px; }
  .ts-state-glyph.tile { width: 26px; height: 26px; border-radius: 7px; background: var(--tile); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--wa-ink) 14%, transparent); }
  .ts-state-glyph.tile svg { filter: drop-shadow(0 0.5px 1px rgba(0, 0, 0, 0.35)); }
  .ts-state-label { min-width: 0; font-size: 12.5px; overflow-wrap: anywhere; }
  .ts-state-row.own .ts-state-label { font-weight: 600; }
  .pe-chip.ts-state-color, .pe-chip.ts-state-icon { min-height: 26px; padding: 0 9px; display: inline-flex; align-items: center; gap: 6px; }
  .ts-state-sw { width: 12px; height: 12px; border-radius: 50%; flex: none; background: var(--sw);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--wa-ink) 25%, transparent); }
  /* No color of its own: the tile's, faded and ringed in dashes. */
  .ts-state-sw.inherit { opacity: .45; outline: 1px dashed color-mix(in srgb, var(--wa-ink) 55%, transparent); outline-offset: 1px; }
  .ts-state-reset { width: 26px; height: 26px; }
  .ts-nested { display: flex; flex-direction: column; gap: 2px; margin: 0 0 6px 12px; padding-left: 10px;
    border-left: 2px solid var(--wa-line); --wa-lab: 62px; }

  /* The Icon part's Photo row (\`icon-photo-card.ts\`): the title in the
     row's column, then light choices as the picture choices draw them, each
     photo fitted whole on a faint ground so a cut-out's clear edge reads. */
  .ts-ph { display: flex; flex-direction: column; gap: 2px; margin-bottom: 6px; }
  .field.ts-ph-field { align-items: start; }
  .field.ts-ph-field > span:first-child { padding-top: 8px; }
  .ts-ph-group { display: flex; flex-wrap: wrap; gap: 6px; min-width: 0; padding: 2px 0; }
  .ts-ph-cell { position: relative; display: flex; min-width: 0; }
  .ts-ph-opt { width: 64px; }
  .ts-ph-opt .pc-label { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ts-ph-pic {
    display: grid; place-items: center; width: 40px; height: 40px; border-radius: 8px; overflow: hidden;
    background: color-mix(in srgb, var(--wa-ink) 7%, transparent);
  }
  .ts-ph-pic > img { display: block; max-width: 34px; max-height: 34px; object-fit: contain; }
  /* None: the ground crossed by one faint line. */
  .ts-ph-gone { font-size: 9px; color: var(--wa-muted); }
  .ts-ph-del {
    position: absolute; top: -6px; right: -6px; width: 18px; height: 18px; padding: 0; border: 0; border-radius: 50%;
    background: var(--wa-card); color: var(--wa-ink); font-size: 13px; line-height: 18px; cursor: pointer;
    box-shadow: 0 0 0 1px var(--wa-line-strong); opacity: 0;
  }
  .ts-ph-cell:hover .ts-ph-del, .ts-ph-del:focus-visible { opacity: 1; }
  .ts-ph-del:hover:not(:disabled) { color: var(--error-color, #e5484d); }
  @media (hover: none) { .ts-ph-del { opacity: 1; } }
  .ts-ph-ask { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 4px 0 6px; font-size: 12px; }
  .ts-ph-ask > span { flex: 1 1 100%; }
  .ts-ph-add { position: relative; display: inline-flex; align-items: center; cursor: pointer; }
  .ts-ph-add.off { opacity: .55; cursor: default; }
  /* The file input is the label's own: hidden, the label opens it. */
  .ts-ph-add > input { position: absolute; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
  .ts-ph-add:focus-within { box-shadow: var(--wa-ring); }

  /* The Layout section (\`arrange-card.ts\`): the looks and, in Custom, the
     large live tile on a black well as wide as the section, then the rows. */
  .ts-arr { display: flex; flex-direction: column; gap: 6px; }
  /* The looks: as wide as the section, each card a real tile, three in a row
     where they fit. The section's heading names them, so no title of their own. */
  .ts-arr-looks .field.pc-field > span:first-child { display: none; }
  .ts-arr-looks .pc-group { display: grid; grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: 5px; }
  .ts-arr-looks .pc-opt { min-width: 0; padding: 4px 4px 5px; }
  .ts-arr-looks .pc-size-large .pc-pic { width: 100%; height: 52px; overflow: hidden; }
  .ts-arr-looks .pc-label { font-size: 11.5px; }
  .ts-arr-ask { display: flex; flex-direction: column; gap: 4px; padding: 10px 11px; border: 1px solid var(--wa-pick-line, var(--wa-line-strong)); border-radius: 12px; background: var(--wa-sel-bg); color: var(--wa-ink); font-size: 12.5px; line-height: 1.4; }
  .ts-arr-ask > p { margin: 0; }
  .ts-arr-ask > p.sub { font-size: 12px; color: var(--wa-pick-ink, var(--wa-label)); }
  .ts-arr-ask-row { display: flex; gap: 8px; margin-top: 6px; }
  .ts-arr-done { display: flex; align-items: center; gap: 10px; padding: 6px 7px 6px 11px; border: 1px solid var(--wa-line-strong); border-radius: 12px; background: var(--wa-panel); font-size: 12.5px; }
  .ts-arr-done > span { flex: 1 1 auto; min-width: 0; }
  .ts-arr-pic {
    display: grid; place-items: center; width: 100%; min-height: 190px; margin: 0; padding: 20px;
    border-radius: 10px; background: #000; overflow: hidden;
  }
  .ts-arr-free { display: flex; flex-direction: column; gap: 2px; }
  .ts-arr-now { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12.5px; color: var(--wa-label); }
  .ts-arr-how { margin: 2px 0 0; text-align: center; }
  .ts-arr-work { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px 14px; align-items: start; }
  /* The layout's tools stand in columns by the room the Look card's lead
     has (\`lead\`), not the whole inspector's. */
  @container lead (min-width: 620px) {
    .ts-arr-work { grid-template-columns: minmax(0, 1.25fr) minmax(250px, 1fr); }
    .ts-arr-side { grid-column: 1 / -1; }
  }
  @container lead (min-width: 980px) {
    .ts-arr-work { grid-template-columns: minmax(270px, 300px) minmax(0, 520px) minmax(270px, 340px); justify-content: start; }
    .ts-arr-side { grid-column: auto; }
  }
  .ts-arr-side, .ts-arr-stage, .ts-arr-tools { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
  .ts-arr-parts { display: grid; grid-template-columns: repeat(auto-fit, minmax(84px, 1fr)); gap: 5px; }
  .ts-arr-part { display: flex; align-items: stretch; min-width: 0; border: 1px solid var(--wa-line-strong); border-radius: 10px; background: var(--wa-panel); overflow: hidden; }
  .ts-arr-part.on { border-color: var(--wa-accent); background: var(--wa-sel-bg); }
  .ts-arr-part.off .ts-arr-part-name { color: var(--wa-muted); }
  .ts-arr-part button { border: 0; background: transparent; color: var(--wa-ink); cursor: pointer; font: inherit; }
  .ts-arr-part-name { flex: 1 1 auto; display: flex; align-items: center; justify-content: center; gap: 5px; min-width: 0; height: 28px; padding: 0 2px 0 8px; font-size: 12.5px !important; }
  .ts-arr-eye { display: grid; place-items: center; flex: 0 0 28px; color: var(--wa-muted) !important; }
  .ts-arr-eye:hover { color: var(--wa-ink) !important; }
  .ts-arr-part.off .ts-arr-eye { color: var(--wa-label) !important; }
  .ts-arr-part button:focus-visible { outline: none; box-shadow: inset var(--wa-ring); }
  .ts-arr-moved { width: 5px; height: 5px; border-radius: 50%; background: var(--wa-accent); }
  .ts-arr-place { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 14px; padding-top: 8px; }
  .ts-arr-place .field { display: flex; flex-direction: column; align-items: stretch; gap: 6px; padding: 0; min-width: 0; }
  .ts-top .ts-arr-place .seg.wide button { flex: 1 1 auto; padding: 0 8px; white-space: nowrap; }
  .ts-arr-spots {
    display: grid; grid-template-columns: repeat(3, 26px); gap: 3px; padding: 3px;
    border: 1px solid var(--wa-line-strong); border-radius: 12px;
  }
  .ts-arr-spot { display: grid; place-items: center; width: 26px; height: 22px; padding: 0; border: 0; border-radius: 6px; background: transparent; cursor: pointer; }
  .ts-arr-spot > span { width: 8px; height: 8px; border-radius: 2px; background: color-mix(in srgb, var(--wa-ink) 30%, transparent); }
  .ts-arr-spot:hover > span { background: color-mix(in srgb, var(--wa-ink) 60%, transparent); }
  .ts-arr-spot.on { background: var(--wa-sel-bg); }
  .ts-arr-spot.on > span { background: var(--wa-accent); }
  .ts-arr-spot:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .ts-arr-foot { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 8px; padding-top: 4px; }
  .ts-arr-foot.start { justify-content: flex-start; }
  .ts-arr-foot.between { justify-content: space-between; }

  /* The inspector's head has its own rules, \`tileHeadStyles\` in
     tile-head.ts. */

  ${pictureChoiceStyles}

  /* Several tiles picked: a row whose tiles differ says Mixed in grey after
     its title, and the primary tile's number it still holds is drawn faint
     (\`mixedRow\`); a group's parts that are one tile's are named on one
     grey line. */
  .ts-mixed-f .field > span:first-child::after {
    content: "Mixed"; margin-left: 4px; font-style: italic; font-weight: 400; color: var(--wa-hint, var(--wa-muted));
  }
  .ts-mixed-f input[type=number]:not(:focus) { color: transparent; }
  .ts-mixed-f input[type=range] { opacity: .45; }
  .ts-picked-off { margin: 6px 0 2px; font-size: 12px; color: var(--wa-hint, var(--wa-muted)); }

  /* The tile inspector (\`renderTileInspector\`): the top card of the large
     settings, then every other setting, small, in a card per kind. */
  .ts-insp { display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; gap: 12px; min-width: 0; }
  /* Wide: the Look card beside the others, down the whole height. */
  @container insp (min-width: 860px) {
    .ts-insp { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); grid-template-rows: auto auto auto 1fr; }
    .ts-insp > .ts-top { grid-column: 1; grid-row: 1; }
    .ts-insp .ts-grp { grid-column: 1; }
    .ts-insp .ts-grp[data-group="look"] { grid-column: 2; grid-row: 1 / -1; }
  }
  /* Wider: the data's column stops growing and the Look card takes the
     rest, which it stands in columns of its own (\`.ts-look-b\`). */
  @container insp (min-width: 1300px) { .ts-insp { grid-template-columns: minmax(0, 460px) minmax(0, 1fr); } }
  @container insp (min-width: 1900px) { .ts-insp { grid-template-columns: minmax(0, 560px) minmax(0, 1fr); } }
  .ts-top {
    display: flex; flex-direction: column; gap: 12px; min-width: 0; padding: 14px 16px;
    border: 1px solid var(--wa-line-strong); box-shadow: var(--wa-shadow-card, none); border-radius: 16px; background: var(--wa-card);
    --ts-top-lab: 104px; --ts-blue: var(--wa-hue-blue, #4c8dff); --wa-lab: 0px;
  }
  .ts-top-row { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px 20px; min-width: 0; }
  /* What it controls beside what a tap does, while the top card runs across
     the inspector and that is wide: just under the two column inspector. */
  @container insp (min-width: 760px) and (max-width: 859.98px) { .ts-top-two { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  .ts-top-look { display: flex; flex-wrap: wrap; align-items: flex-start; }
  .ts-top-look > .ts-top-part[data-part="icon"] { flex: none; max-width: 100%; }
  .ts-top-look.has-photo > .ts-top-part[data-part="icon"] { flex: 1 1 100%; }
  .ts-top-look > .ts-top-part[data-part="color"], .ts-top-look > .ts-top-part[data-part="iconColor"] { flex: 1 1 360px; }
  .ts-top .ts-top-part {
    display: grid; grid-template-columns: var(--ts-top-lab) minmax(0, 1fr); align-items: start; gap: 10px;
    min-width: 0; padding: 0; border: 0; scroll-margin-top: 12px;
  }
  .ts-top .ts-top-part[data-part="color"], .ts-top .ts-top-part[data-part="iconColor"] { grid-template-columns: auto minmax(0, 1fr); }
  /* Icon color and Tile color on rows of their own line up with the rows above them. */
  .ts-top .ts-top-alone > .ts-top-part { grid-template-columns: var(--ts-top-lab) minmax(0, 1fr); }
  /* A part's notes start under its control, not a card's title column. */
  .ts-top .ts-top-b .hint.ts-under { padding-left: 0; margin-top: 0; }
  /* Icon color's foot: the Icon shadow switch, the hard to see warning beside it. */
  .ts-ic-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; padding: 2px 0 4px; }
  .ts-ic-shadow { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; color: var(--wa-ink); cursor: pointer; white-space: nowrap; }
  .ts-ic-warn { flex: 1 1 220px; font-size: 12px; line-height: 1.35; color: var(--wa-amber, #e0a33a); }
  .ts-top .ts-top-part[data-part="icon"] { grid-template-columns: var(--ts-top-lab) auto; }
  .ts-top-look.has-photo .ts-top-part[data-part="icon"] { grid-template-columns: var(--ts-top-lab) minmax(0, 1fr); }
  @container insp (min-width: 760px) and (max-width: 859.98px) { .ts-top .ts-top-part[data-part="tap"] { grid-template-columns: auto minmax(0, 1fr); } }
  .ts-top-lab { display: flex; align-items: center; gap: 6px; min-height: 36px; font-size: 14px; font-weight: 500; color: var(--wa-ink); white-space: nowrap; }
  button.ts-dot-btn { position: relative; min-width: 0; min-height: 0; padding: 0; border: 0; cursor: pointer; }
  /* A dot is small to see and easy to press. */
  button.ts-dot-btn::after { content: ""; position: absolute; inset: -11px; }
  button.ts-dot-btn:hover:not(:disabled) { box-shadow: 0 0 0 3px color-mix(in srgb, var(--ts-blue) 30%, transparent); }
  button.ts-dot-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .ts-top fieldset.ts-top-b { min-width: 0; margin: 0; padding: 0; border: 0; gap: 4px; }
  /* The part's own title stands beside it, so the field's goes. */
  .ts-top .ts-top-b > .field:not(.pc-field) { display: block; min-height: 0; padding: 0; }
  .ts-top .ts-top-b > .field > span:first-child, .ts-top .ts-top-src .field > span:first-child { display: none; }
  .ts-top .ts-top-b > .field > select { width: 100%; height: 36px; min-height: 36px; font-size: 14px; }
  .ts-top .ts-entity-pick .entity-box, .ts-top .ts-entity-pick input { min-height: 36px; }
  /* Color: the swatches in one line when there is room. */
  .ts-top .ts-swatch-row { padding: 6px 0; }
  .ts-top .ts-swatches { gap: 7px; }
  .ts-top .ts-swatch { width: 24px; height: 24px; }
  /* The fold: the swatches after the first ones wait behind More colors. */
  .ts-swatches:not([data-more]) > .ts-swatch[data-fold] { display: none; }
  button.ts-more-btn {
    align-self: center; height: 26px; padding: 0 8px; border: 0; border-radius: 999px; background: none; cursor: pointer;
    font: inherit; font-size: 13px; font-weight: 600; color: var(--wa-primary-text, var(--wa-green)); white-space: nowrap;
  }
  button.ts-more-btn:hover { background: var(--wa-hover); }
  button.ts-more-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .ts-swatches:not([data-more]) > button.ts-more-btn .less, .ts-swatches[data-more] > button.ts-more-btn .more { display: none; }
  /* The Solid or Gradient switch leads the swatch row, a hairline after it. */
  .ts-color-form { flex: none; }
  .ts-color-form .field { display: block; min-height: 0; padding: 0; }
  .ts-color-form .field > span:first-child { display: none; }
  .ts-color-form .seg.wide { width: auto; flex-wrap: nowrap; }
  .ts-color-form .seg.wide button { flex: none; padding: 0 10px; }
  .ts-color-rule { flex: none; width: 1px; height: 20px; margin: 0 3px; background: var(--wa-line-strong); }
  .ts-top .ts-custom { max-width: 260px; }
  .ts-top .ts-custom .field { --wa-lab: 64px; }
  /* Icon: the Icon or Photo switch, then one small box whose list drops open
     over the cards; the photos on a row of their own. */
  .ts-top .ts-top-part[data-part="icon"] fieldset.ts-top-b { display: flex; flex-direction: row; flex-wrap: wrap; align-items: center; gap: 8px; }
  .ts-top-src .field { display: block; min-height: 0; padding: 0; }
  .ts-top-src .seg.wide { width: auto; height: 36px; flex-wrap: nowrap; }
  .ts-top-src .seg.wide button { flex: none; padding: 0 11px; }
  .ts-top-photo { flex: 1 1 100%; min-width: 0; }
  .ts-top .ts-top-b .sym-field { position: relative; display: block; flex: none; padding: 0; }
  .ts-top .sym-field .sym-box { min-height: 36px; }
  .ts-top .sym-field button.sym-pick { min-height: 36px; padding: 0 9px; }
  .ts-top .sym-field .sym-now svg { width: 20px; height: 20px; }
  .ts-top .sym-field .sym-now-name { display: none; }
  .ts-top .sym-field > .sym-menu { position: absolute; top: calc(100% + 4px); left: 0; z-index: 30; width: min(400px, 80vw); margin: 0; }
  .ts-top .sym-field > .sym-menu .ts-after { padding: 0 0 8px; }
  /* Inside the tile: a short tile's looks on one row, Use on whole page after
     them; on a wide inspector the looks of the others in two rows, beside the
     tile and its tools. */
  .ts-top .ts-arr { flex-direction: row; flex-wrap: wrap; align-items: center; gap: 6px 10px; }
  .ts-top .ts-arr > * { flex: 1 1 100%; min-width: 0; }
  .ts-top .ts-arr > .ts-arr-looks { flex: 0 1 auto; }
  .ts-top .ts-arr > .ts-arr-foot.start { flex: none; }
  .ts-top .ts-arr-looks .field.pc-field { display: block; padding: 0; }
  .ts-top .ts-arr-looks .field.pc-field > span:first-child { display: none; }
  .ts-top .ts-arr-looks .pc-group { display: flex; flex-wrap: wrap; gap: 6px; }
  .ts-top .ts-arr-looks .pc-opt { padding: 4px; }
  .ts-top .ts-arr-looks .pc-size-large .pc-pic { width: 76px; height: 50px; }
  @container lead (min-width: 980px) {
    .ts-top .ts-arr-side .ts-arr-looks .pc-group { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .ts-top .ts-arr-side .ts-arr-looks .pc-size-large .pc-pic { width: 100%; }
  }
  .ts-top .ts-rare:not([data-shown]) { display: none; }
  .ts-top button.ts-more {
    display: flex; align-items: baseline; gap: 8px; min-width: 0; margin: 4px 0 0; padding: 4px 2px;
    border: 0; background: none; cursor: pointer; font: inherit; font-size: 12px; text-align: left; color: var(--wa-muted);
  }
  .ts-top button.ts-more:hover { color: var(--wa-ink); }
  .ts-top button.ts-more:focus-visible { outline: none; box-shadow: var(--wa-ring); border-radius: 6px; }

  /* The cards under it: as many columns as the inspector's width holds, each
     card whole, in reading order, and the inspector scrolls as one. */
  /* The cards are the inspector's own grid items. */
  .ts-cards { display: contents; }
  .ts-insp { --ts-blue: var(--wa-hue-blue, #4c8dff); }
  /* A run of small rows (a run of the Look card, the kind's card, Hold and
     slide): one title column, small grey titles and small controls. */
  .ts-groups { --ts-gap: 10px; --ts-lab: 104px; }
  /* A template tile: the code needs the room. The other cards stand in one
     column and the kind's card takes the rest, down the whole height. */
  @container insp (min-width: 900px) {
    .ts-insp:has(wa-template-editor) { grid-template-columns: minmax(300px, 420px) minmax(0, 1fr); grid-template-rows: auto auto auto 1fr; }
    .ts-insp:has(wa-template-editor) .ts-grp[data-group="look"] { grid-column: 1; grid-row: auto; }
    .ts-insp:has(wa-template-editor) .ts-grp[data-group="kind"] { grid-column: 2; grid-row: 1 / -1; }
  }
  /* Each group has a mark of its own hue, kept clear of the blue that marks
     what changed: amber, green, violet, coral and teal. */
  .ts-grp { --ts-hue: 150, 150, 160; display: block; min-width: 0; margin: 0; border: 1px solid var(--wa-line); box-shadow: var(--wa-shadow-card, none); border-radius: 16px; background: var(--wa-card); }
  .ts-grp[data-group="look"] { --ts-hue: 236, 186, 82; }
  .ts-grp[data-group="kind"] { --ts-hue: 255, 138, 118; }
  .ts-grp[data-group="slide"] { --ts-hue: 72, 206, 190; }
  /* The Look card's lead: the color, the icon and the layout, large, as the
     top card's rows are, on the card's own ground. */
  .ts-look-b > .ts-top.ts-look-lead { container: lead / inline-size; padding: 14px 14px 12px; border: 0; border-bottom: 1px solid var(--wa-line); border-radius: 0; box-shadow: none; background: none; }
  .ts-look-b > .ts-top.ts-look-lead:last-child { border-bottom: 0; }
  /* The Look card's body: one column, and with room the runs stand beside
     the lead, so more of the look is in view at once. */
  .ts-grp.ts-look { container: look / inline-size; }
  .ts-look-b { display: grid; grid-template-columns: minmax(0, 1fr); min-width: 0; }
  .ts-look-b > * { min-width: 0; }
  /* Two columns: the lead is the long one (the colors, the icon, the
     layout), so both runs stand beside it, one under the other, and the
     card's two sides come out near one height. */
  @container look (min-width: 960px) {
    .ts-look-b { grid-template-columns: repeat(2, minmax(0, 1fr)); grid-template-rows: auto auto 1fr; }
    .ts-look-b > .ts-look-rest { grid-column: 1 / -1; grid-row: 1; }
    .ts-look-b > .ts-top.ts-look-lead { grid-column: 1; grid-row: 1 / -1; border-bottom: 0; border-right: 1px solid var(--wa-line); }
    .ts-look-b > .ts-look-rest ~ .ts-top.ts-look-lead { grid-row: 2 / -1; }
    .ts-look-b > .ts-run[data-group="on"] { grid-column: 2; grid-row: 1; }
    .ts-look-b > .ts-look-rest ~ .ts-run[data-group="on"] { grid-row: 2; }
    .ts-look-b > .ts-run[data-group="back"] { grid-column: 2; grid-row: 2; border-bottom: 0; }
    .ts-look-b > .ts-look-rest ~ .ts-run[data-group="back"] { grid-row: 3; }
  }
  @container look (min-width: 1440px) {
    .ts-look-b { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .ts-look-b > .ts-run[data-group="on"] { grid-row: 1 / -1; border-bottom: 0; border-right: 1px solid var(--wa-line); }
    .ts-look-b > .ts-look-rest ~ .ts-run[data-group="on"] { grid-row: 2 / -1; }
    .ts-look-b > .ts-run[data-group="back"] { grid-column: 3; grid-row: 1 / -1; }
    .ts-look-b > .ts-look-rest ~ .ts-run[data-group="back"] { grid-row: 2 / -1; }
  }
  /* A run of the Look card: its title, then its parts. */
  .ts-run { min-width: 0; border-bottom: 1px solid var(--wa-line); }
  .ts-run:last-child { border-bottom: 0; }
  .ts-run-h { display: flex; align-items: center; gap: 8px; padding: 12px 14px 2px; }
  .ts-run-t { margin: 0; font-size: 13px; font-weight: 600; letter-spacing: 0; text-transform: none; color: var(--wa-ink); }
  .ts-run > .ts-sec:last-child { border-bottom: 0; }
  /* The kind's card: its own heading is the card's title bar. */
  .ts-grp[data-group="kind"] > .ts-kind { border-bottom: 0; padding: 0; }
  .ts-grp[data-group="kind"] > .ts-kind > .ts-kind-h {
    min-height: 0; margin: 0; padding: 9px 12px; border-radius: 15px 15px 0 0; border-bottom: 1px solid var(--wa-line);
    background: color-mix(in srgb, var(--wa-ink) 4%, transparent);
  }
  .ts-grp[data-group="kind"] > .ts-kind > .ts-kind-h::before { content: ""; display: block; flex: none; width: 3px; height: 13px; border-radius: 2px; background: rgb(var(--ts-hue)); }
  .ts-grp[data-group="kind"] > .ts-kind > .ts-kind-h h4 { font-size: 12.5px; color: var(--wa-ink); }
  .ts-grp[data-group="kind"] > .ts-kind > .ts-sec { padding: 9px 12px 10px; }
  /* A folding card: the whole title bar folds and unfolds it. */
  .ts-fold-h { cursor: pointer; user-select: none; }
  .ts-fold:not([data-open]) > .ts-fold-h { border-bottom: 0; border-radius: 15px; }
  .ts-fold-sum { flex: 1 1 0; min-width: 0; font-size: 12px; color: var(--wa-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ts-fold-h > .ts-grp-n { margin-left: 0; }
  .ts-fold[data-open] > .ts-fold-h > .ts-grp-n { margin-left: auto; }
  button.ts-fold-btn {
    flex: none; display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px; margin: -4px -4px -4px 0; padding: 0;
    border: 0; border-radius: 7px; background: none; color: var(--wa-muted); cursor: pointer;
  }
  .ts-fold[data-open] > .ts-fold-h > button.ts-fold-btn:only-of-type { margin-left: auto; }
  .ts-fold[data-open] > .ts-fold-h > .ts-grp-n + button.ts-fold-btn { margin-left: 0; }
  button.ts-fold-btn svg { width: 16px; height: 16px; transition: transform 0.18s ease; }
  .ts-fold[data-open] button.ts-fold-btn svg { transform: rotate(180deg); }
  .ts-fold-h:hover button.ts-fold-btn { color: var(--wa-ink); }
  button.ts-fold-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  @media (prefers-reduced-motion: reduce) { button.ts-fold-btn svg { transition: none; } }
  /* The top card's rows that keep their own titles: in the card's title
     column, so they line up with the large parts above them. */
  .ts-top > .ts-sec.ts-top-rows { display: flex; align-items: flex-start; gap: 8px; padding: 0; border: 0; }
  .ts-top > .ts-top-rows > fieldset.ts-body { flex: 1 1 0; min-width: 0; margin: 0; padding: 0; border: 0; gap: 4px; --wa-lab: var(--ts-top-lab); }
  .ts-top-mark { flex: none; display: grid; place-items: center; height: 32px; }
  .ts-top > .ts-top-rows .field { column-gap: 10px; }
  .ts-top > .ts-top-rows .ts-stack .field { display: grid; grid-template-columns: var(--wa-lab) minmax(0, 1fr); align-items: center; }
  .ts-top > .ts-top-rows .ts-stack .field.entity-field > :not(:first-child) { grid-column: 2; }
  .ts-top > .ts-top-rows > fieldset.ts-body > .field > span:first-child,
  .ts-top > .ts-top-rows > fieldset.ts-body > .ts-sub > .ts-stack > .field > span:first-child,
  .ts-top > .ts-top-rows > fieldset.ts-body > .ts-stack > .field > span:first-child { font-size: 14px; font-weight: 500; color: var(--wa-ink); }
  .ts-top > .ts-top-rows .hint.ts-under { padding-left: calc(var(--ts-top-lab) + 10px); }
  .ts-top > .ts-top-rows > button.ts-top-reset { flex: none; margin-top: 6px; }
  /* The group's title bar. */
  .ts-grp-h {
    display: flex; align-items: center; gap: 8px; padding: 9px 12px; border-radius: 10px 10px 0 0; border-bottom: 1px solid var(--wa-line);
    background: color-mix(in srgb, var(--wa-ink) 4%, transparent);
  }
  .ts-grp-h::before { content: ""; display: block; flex: none; width: 3px; height: 13px; border-radius: 2px; background: rgb(var(--ts-hue)); }
  /* Sentence case said outright: the panel's heading rules set uppercase. */
  .ts-grp-t { margin: 0; flex: none; font-size: 12.5px; font-weight: 600; color: var(--wa-ink); white-space: nowrap; text-transform: none; letter-spacing: normal; }
  .ts-grp-n { flex: none; display: inline-flex; align-items: center; gap: 5px; margin-left: auto; font-size: 11.5px; color: var(--ts-blue); white-space: nowrap; }
  .ts-grp-n > i { display: block; width: 6px; height: 6px; border-radius: 50%; background: var(--ts-blue); }
  /* A removed kind's or an inbox's one line, where a group's sections would be. */
  .ts-grp > :not(.ts-grp-h):not(.ts-sec):not(.ts-kind) { margin: 10px 12px; }

  /* One quiet heading for every section: the blue dot and Reset while it
     holds a value of its own. */
  .ts-sec { min-width: 0; padding: 8px 12px 10px; border-bottom: 1px solid var(--wa-line); }
  .ts-sec:last-child { border-bottom: 0; }
  .ts-sec-h { display: flex; align-items: center; gap: 8px; min-height: 20px; margin: 0 0 3px; padding: 0; }
  .ts-sec-h h4 { margin: 0; font-size: 12px; font-weight: 600; letter-spacing: 0; text-transform: none; color: var(--wa-label, var(--wa-muted)); }
  .ts-sec-h > .ts-dev-tag { margin-left: 0; }
  /* A part's own heading inside the kind's card: smaller, under the card's. */
  .ts-sec-h.ts-sec-sub { min-height: 18px; margin: 0 0 4px; }
  .ts-sec-sub h5 { margin: 0; font-size: 12px; font-weight: 600; letter-spacing: 0; text-transform: none; color: var(--wa-muted); }
  /* The tile's own kind's card at the top of What it does: titled by the
     kind, a small tag saying it is this tile's. */
  .ts-kind { min-width: 0; padding: 8px 12px 0; border-bottom: 1px solid var(--wa-line); }
  .ts-kind:last-child { border-bottom: 0; }
  .ts-kind-tag {
    flex: none; padding: 1px 5px; border: 1px solid var(--wa-line-strong); border-radius: 7px;
    font-size: 10px; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; color: var(--wa-muted);
  }
  a.ts-kind-help { flex: none; font-size: 12px; font-weight: 500; color: var(--ts-blue); text-decoration: none; }
  a.ts-kind-help:hover { text-decoration: underline; text-underline-offset: 3px; }
  .ts-kind > .ts-sec { padding: 2px 0 10px; border-bottom: 0; }
  .ts-kind > .ts-sec + .ts-sec { padding-top: 10px; border-top: 1px solid var(--wa-line); }
  .ts-kind > :not(.ts-sec-h):not(.ts-sec) { margin: 2px 0 10px; }
  .ts-dot { display: block; flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--ts-blue); }
  /* The inspector's finish. The Look card carries the picked tile's color
     (\`--ts-tile\`, \`tileOwnColor\`) as a soft light from its top left corner,
     and the mark of its heading is that color. Boxes and segments are wells
     pressed into the card, and what is picked stands raised on them. Things
     move only as an answer to a touch: a press goes in, a switch lands with
     a small spring, what More opens slides in. None of it moves under
     reduced motion. Plan: app repo docs/panel_simple_editor_plan_2026-12.md,
     step 7. */
  .ts-insp { --ts-tile: var(--wa-accent); --ts-spring: cubic-bezier(.3, 1.45, .5, 1); --ts-well: inset 0 1px 2px rgba(0, 0, 0, .16); }
  .ts-insp .ts-grp, .ts-insp > .ts-top { box-shadow: var(--wa-shadow-card, 0 1px 2px rgba(0, 0, 0, .12)), inset 0 1px 0 color-mix(in srgb, #fff 6%, transparent); }
  .ts-insp .ts-grp.ts-look {
    background: radial-gradient(120% 340px at 0% 0%, color-mix(in srgb, var(--ts-tile) 16%, transparent), transparent 72%), var(--wa-card);
    border-color: color-mix(in srgb, var(--ts-tile) 22%, var(--wa-line));
  }
  .ts-insp .ts-grp.ts-look > .ts-grp-h::before { width: 4px; height: 14px; background: var(--ts-tile); box-shadow: 0 0 12px color-mix(in srgb, var(--ts-tile) 75%, transparent); }
  .ts-insp .ts-grp.ts-look > .ts-grp-h .ts-grp-t { font-size: 13.5px; }
  .ts-insp :is(input[type=text], input[type=number], select, textarea):not(:focus-visible) { box-shadow: var(--ts-well); }
  .ts-insp :is(input[type=text], input[type=number], select, textarea) { transition: border-color .15s ease-out, box-shadow .15s ease-out; }
  .ts-insp :is(input[type=text], input[type=number], select, textarea):hover:not(:disabled):not(:focus-visible) { border-color: color-mix(in srgb, var(--wa-ink) 30%, var(--wa-line-strong)); }
  .ts-insp :is(.seg.wide, .pc-seg) { background: var(--wa-field); box-shadow: inset 0 0 0 1px var(--wa-line-strong), var(--ts-well); }
  .ts-insp .seg.wide button.on, .ts-insp .pc-opt.pc-seg-opt.on, .ts-insp .ts-groups .pc-opt.pc-seg-opt.on {
    box-shadow: 0 1px 3px rgba(0, 0, 0, .32), inset 0 1px 0 color-mix(in srgb, #fff 12%, transparent); outline: 0;
  }
  .ts-insp :is(.seg.wide button, .pc-opt.pc-seg-opt) { transition: background-color .15s ease-out, color .15s ease-out; }
  .ts-insp .ts-groups .pc-field:not(.pc-size-swatch):not(.pc-size-map):not(.pc-size-thumb) .pc-group {
    border-color: transparent; background: var(--wa-field); box-shadow: inset 0 0 0 1px var(--wa-line-strong), var(--ts-well);
  }
  .ts-insp .ts-groups .pc-field:not(.pc-size-swatch):not(.pc-size-map):not(.pc-size-thumb) .pc-opt.on {
    box-shadow: 0 1px 3px rgba(0, 0, 0, .32), inset 0 1px 0 color-mix(in srgb, #fff 12%, transparent);
  }
  /* What is picked among pictures stands in the tile's own light. */
  .ts-insp .pc-size-thumb .pc-opt.on { border-color: color-mix(in srgb, var(--ts-tile) 70%, var(--wa-ink)); background: color-mix(in srgb, var(--ts-tile) 12%, transparent); }
  .ts-insp .pc-size-thumb .pc-opt.on .pc-pic { box-shadow: inset 0 0 0 1px color-mix(in srgb, #fff 22%, transparent), 0 8px 18px -8px var(--ts-tile); }
  .ts-insp .ts-st.on .ts-st-face { box-shadow: 0 8px 18px -8px var(--ts-tile); }
  /* A press goes in, and comes back with a small spring. */
  .ts-insp :is(.pc-opt, .ts-st, .ts-well, .ts-row-more, .ts-fold-btn) { transition: transform .2s var(--ts-spring), background-color .15s ease-out, border-color .15s ease-out; }
  .ts-insp :is(.pc-opt, .ts-st, .ts-well):active:not(:disabled) { transform: scale(.96); transition-duration: .06s; }
  .ts-insp .ts-swatch { transition: transform .2s var(--ts-spring), box-shadow .15s ease-out; }
  .ts-insp .ts-swatch:active:not(:disabled) { transform: scale(.9); transition-duration: .06s; }
  .ts-insp input[type=checkbox]::after { transition: transform .26s var(--ts-spring); }
  .ts-insp input[type=checkbox]:active:not(:disabled)::after { transform: scaleX(1.18); }
  .ts-insp input[type=checkbox]:checked:active:not(:disabled)::after { transform: translateX(12px) scaleX(1.18); }
  /* What a press opens slides in under it. */
  .ts-insp :is(.ts-row-x, .ts-states-strip, .ts-state-part) { animation: ts-reveal .22s ease-out; }
  @keyframes ts-reveal { from { opacity: 0; transform: translateY(-5px); } }
  @media (prefers-reduced-motion: reduce) {
    .ts-insp :is(.pc-opt, .ts-st, .ts-well, .ts-swatch, .ts-row-more, .ts-fold-btn), .ts-insp input[type=checkbox]::after { transition: none; }
    .ts-insp :is(.pc-opt, .ts-st, .ts-well, .ts-swatch):active:not(:disabled) { transform: none; }
    .ts-insp input[type=checkbox]:active:not(:disabled)::after { transform: none; }
    .ts-insp input[type=checkbox]:checked:active:not(:disabled)::after { transform: translateX(14px); }
    .ts-insp :is(.ts-row-x, .ts-states-strip, .ts-state-part) { animation: none; }
  }
  /* What is on the tile: a row for each part. Wide, one line under the
     headings Style, Color and Size; narrow, the name and the size on one
     line and the style and the color under them. */
  fieldset.ts-body.ts-rows { container: rows / inline-size; display: flex; flex-direction: column; gap: 0; margin: 0; padding: 0 14px 8px; border: 0; --wa-lab: 104px; }
  .ts-row { display: grid; grid-template-columns: 38px 112px minmax(0, 1.3fr) minmax(0, .8fr) 124px 40px; grid-template-areas: "sw n style color size more";
    align-items: center; column-gap: 8px; min-height: 46px; border-top: 1px solid color-mix(in srgb, var(--wa-line) 70%, transparent); }
  .ts-row-h { min-height: 24px; border-top: 0; font-size: 11.5px; color: var(--wa-label, var(--wa-muted)); }
  .ts-row-sw { grid-area: sw; display: flex; align-items: center; }
  .ts-row-switch { display: inline-flex; align-items: center; cursor: pointer; }
  .ts-row-n { grid-area: n; display: flex; align-items: center; gap: 6px; min-width: 0; font-size: 13px; color: var(--wa-ink); }
  .ts-row-n > b { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ts-row.off .ts-row-n > b { font-weight: 500; color: var(--wa-muted); }
  .ts-row-off { grid-column: 3 / 6; font-size: 12.5px; color: var(--wa-hint, var(--wa-muted)); }
  .ts-row-c { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .ts-row-c[data-cell="style"] { grid-area: style; }
  .ts-row-c[data-cell="style"].wide { grid-column: 3 / 5; }
  .ts-row-c[data-cell="color"] { grid-area: color; }
  .ts-row-c[data-cell="size"] { grid-area: size; }
  .ts-row-more { grid-area: more; justify-self: end; font-size: 12.5px; }
  /* A control in a cell: its title is read and not shown, since the column
     and the row say it; its line of help is under More. */
  .ts-row-c .field, .ts-groups .ts-row-c .field.pc-field { display: block; flex: 1 1 auto; min-width: 0; padding: 0; }
  .ts-row-c .field > span:first-child { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .ts-row-c .ts-with-link { flex: 1 1 auto; min-width: 0; gap: 6px; }
  .ts-row-c .ts-typing, .ts-row-c .num-box { flex: 1 1 auto; min-width: 0; width: 100%; }
  .ts-row-c > .hint, .ts-row-c .ts-typing > .hint.ts-under { display: none; }
  .ts-row-c .pc-mixed { flex: none; font-size: 11.5px; }
  .ts-row-chip { display: inline-flex; align-items: center; gap: 7px; font-size: 12.5px; color: var(--wa-ink); white-space: nowrap; cursor: pointer; }
  /* The color now, and the way to the picker. */
  .ts-well { display: inline-flex; align-items: center; gap: 7px; min-width: 0; max-width: 100%; height: 30px; padding: 0 8px 0 6px; border: 1px solid var(--wa-line-strong, var(--wa-line));
    border-radius: 9px; background: var(--wa-field, transparent); color: var(--wa-ink); font: inherit; font-size: 12.5px; cursor: pointer; }
  .ts-well:hover { background: var(--wa-hover, var(--wa-panel)); }
  .ts-well:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .ts-well.on { border-color: var(--wa-sel-ring, var(--wa-accent)); }
  .ts-well > i { flex: none; width: 16px; height: 16px; border-radius: 50%; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--wa-ink) 25%, transparent); }
  .ts-well > i.auto { background: conic-gradient(from 210deg, #fff, #9aa3b2, #fff); }
  .ts-well > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ts-well > svg { flex: none; color: var(--wa-muted); transition: transform .15s; }
  .ts-well.on > svg { transform: rotate(180deg); }
  /* Under a row: its color picker, or the rest of its settings. */
  .ts-row-x { display: flex; flex-direction: column; gap: 2px; margin: 0 0 10px 46px; padding: 8px 10px; border-radius: 10px; background: color-mix(in srgb, var(--wa-ink) 4%, transparent); }
  .ts-rows-none { margin: 8px 0 0; }
  .ts-rows > .ts-after { padding-left: 0; }
  @container rows (max-width: 799.98px) {
    .ts-row { grid-template-columns: 38px minmax(0, 1fr) auto 112px 40px; grid-template-areas: "sw n color size more" ". style style style style"; row-gap: 6px; padding: 8px 0; }
    .ts-row-h { display: none; }
    .ts-row-off { grid-column: 3 / 5; grid-row: 1; justify-self: end; }
    .ts-row-off.keep { grid-column: 2 / 6; grid-row: 2; justify-self: start; }
    .ts-row-c[data-cell="style"].wide { grid-column: 2 / 6; }
    .ts-row-c:empty { display: none; }
  }
  @media (prefers-reduced-motion: reduce) { .ts-well > svg { transition: none; } }
  /* A short row of pictures stays on one line: its last choice goes first
     where the row has no room for it. Opened by Show all, it wraps. */
  .ts-short { container: short / inline-size; }
  .ts-short .pc-group:has(.pc-more[aria-expanded="false"]) { flex-wrap: nowrap; }
  @container short (max-width: 451.98px) { .ts-short .pc-opt.pc-late { display: none; } }
  /* A different look for each state: the switch, then one small tile per
     state. The picked one is ringed, and a dot marks a state with a look. */
  .ts-states-top { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 14px; min-height: 36px; }
  .ts-states-sw { font-size: 14px; white-space: normal; }
  .ts-states-eg { margin: 0; }
  .ts-states-ask { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 13px; color: var(--wa-ink); }
  .ts-states-strip { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 2px; margin: 2px 0 2px -6px; }
  .ts-st { display: grid; justify-items: center; gap: 5px; min-width: 58px; padding: 7px 5px 5px; border: 1.5px solid transparent; border-radius: 13px;
    background: none; color: var(--wa-muted); font: inherit; font-size: 11.5px; line-height: 1.2; cursor: pointer;
    transition: transform .18s cubic-bezier(.3, 1.4, .5, 1), background-color .15s, border-color .15s, color .15s; }
  .ts-st:hover:not(.on) { background: var(--wa-hover); transform: translateY(-2px); }
  .ts-st:focus-visible { outline: 2px solid var(--wa-accent); outline-offset: 1px; }
  .ts-st.on { border-color: var(--wa-accent); color: var(--wa-ink); background: color-mix(in srgb, var(--wa-accent) 12%, transparent); }
  .ts-st-face { display: grid; place-items: center; min-height: 48px; pointer-events: none; }
  .ts-st-n { display: inline-flex; align-items: center; gap: 5px; max-width: 92px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ts-st-own { flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--ts-blue); }
  .ts-states-after { grid-column: 1 / -1; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; font-size: 12.5px; color: var(--wa-muted); }
  @media (prefers-reduced-motion: reduce) { .ts-st { transition: none; } .ts-st:hover:not(.on) { transform: none; } }
  /* A row that is one state's: the tag under its name says which. */
  .ts-top-lab.ts-state-lab { flex-wrap: wrap; align-content: center; gap: 3px 6px; }
  .ts-state-tag { flex: 0 0 auto; order: 3; max-width: 100%; padding: 1px 7px; border-radius: 999px; font-size: 11px; font-weight: 600; line-height: 1.5;
    overflow: hidden; text-overflow: ellipsis; color: var(--wa-accent); background: color-mix(in srgb, var(--wa-accent) 16%, transparent); }
  .ts-state-lab::after { content: ""; flex-basis: 100%; order: 2; }
  .ts-state-bare { display: contents; }
  button.ts-sec-reset {
    margin-left: auto; padding: 2px 4px; border: 0; border-radius: 6px; background: none; cursor: pointer;
    font: inherit; font-size: 12px; font-weight: 500; color: var(--ts-blue);
  }
  button.ts-sec-reset:hover:not(:disabled) { text-decoration: underline; text-underline-offset: 3px; }
  button.ts-sec-reset:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  button.ts-sec-reset:disabled { opacity: .45; cursor: default; }
  .ts-sec-b { padding: 0; }
  /* One title column for every row of the cards (\`--ts-lab\`), small grey
     titles and small controls, so the top card leads. A row whose control
     needs the width keeps its title in that column too, and a nested run of
     rows, set in by its line, keeps its controls on the same edge. */
  .ts-groups fieldset.ts-body { --wa-lab: var(--ts-lab); gap: 2px; padding: 0; }
  .ts-groups .ts-nested { --wa-lab: calc(var(--ts-lab) - 24px); }
  .ts-groups .field { column-gap: var(--ts-gap); min-height: 27px; font-size: 12px; }
  .ts-groups .field > span:first-child { font-size: 12px; color: var(--wa-muted); }
  .ts-groups .field select, .ts-groups .field input[type=text], .ts-groups .field input[type=number] { height: 25px; min-height: 25px; font-size: 12px; }
  .ts-groups .field.pc-field { display: grid; grid-template-columns: var(--wa-lab) minmax(0, 1fr); align-items: start; column-gap: var(--ts-gap); padding: 2px 0; }
  .ts-groups .field.pc-field > span:first-child { padding-top: 4px; }
  /* A short row of thumbs has its name over it and the run's whole width. */
  .ts-groups .field.pc-field.pc-size-thumb { display: flex; flex-direction: column; align-items: stretch; gap: 6px; padding: 4px 0 6px; }
  .ts-groups .field.pc-field.pc-size-thumb > span:first-child { padding-top: 0; font-size: 12.5px; font-weight: 600; color: var(--wa-ink); }
  .ts-groups .ts-stack .field { grid-template-columns: var(--wa-lab) minmax(0, 1fr); column-gap: var(--ts-gap); }
  .ts-groups .ts-stack .field.entity-field > :not(:first-child) { grid-column: 2; }
  /* Every small choice in the cards is one kind of segmented row, in grey. */
  .ts-groups .seg.wide { height: auto; min-height: 25px; flex-wrap: wrap; }
  .ts-groups .seg.wide > button { height: 21px; min-height: 21px; padding: 0 6px; font-size: 12px; font-weight: 400; }
  .ts-groups .seg.wide > button.on { font-weight: 500; }
  .ts-groups .pc-seg { min-height: 25px; }
  .ts-groups .pc-opt.pc-seg-opt { min-height: 21px; padding: 0 6px; font-size: 12px; }
  .ts-groups .pc-opt.pc-seg-opt.on { background: var(--wa-seg-on); box-shadow: var(--wa-seg-shadow); }
  .ts-groups .ts-swatch { width: 15px; height: 15px; }
  .ts-groups .ts-swatches { gap: 5px; }
  /* A choice of pictures reads as a segmented row of its words in the cards:
     the tile on the stage shows what is pointed at. A pattern stays a small
     square, its name its tooltip, and a home map's look stays a picture. */
  .ts-groups .pc-field:not(.pc-size-swatch):not(.pc-size-map):not(.pc-size-thumb) .pc-pic { display: none; }
  .ts-groups .pc-field:not(.pc-size-swatch):not(.pc-size-map):not(.pc-size-thumb) .pc-group {
    flex-wrap: nowrap; gap: 1px; padding: 1px; border: 1px solid var(--wa-line); border-radius: 7px;
  }
  .ts-groups .pc-field:not(.pc-size-swatch):not(.pc-size-map):not(.pc-size-thumb) .pc-opt {
    flex: 1 1 auto; justify-content: center; min-width: 0; min-height: 21px; padding: 0 6px; border: 0; border-radius: 5px; background: none;
  }
  .ts-groups .pc-field:not(.pc-size-swatch):not(.pc-size-map):not(.pc-size-thumb) .pc-opt.on { background: var(--wa-seg-on); box-shadow: var(--wa-seg-shadow); }
  .ts-groups .pc-field:not(.pc-size-swatch):not(.pc-size-map):not(.pc-size-thumb) .pc-label { font-size: 12px; font-weight: 400; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ts-groups .pc-size-swatch .pc-group { gap: 3px; }
  .ts-groups .pc-size-swatch .pc-opt { padding: 1px; }
  .ts-groups .pc-size-swatch .pc-pic { width: 22px; height: 22px; border-radius: 4px; overflow: hidden; }
  .ts-groups .pc-size-swatch .pc-label { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  /* A styling section's own Reset at the foot of its rows is the heading's
     Reset in the groups, so it is not drawn twice. */
  .ts-groups .ts-reset { display: none; }

  /* Rare rows (\`rareRow\`) and a More line (\`moreLine\`) fold only in the top
     card's Custom layout. */
  .ts-rare { display: contents; }
  button.ts-more { display: none; }
  .ts-group + .ts-rare > .ts-group, .ts-rare + .ts-group { margin-top: 8px; padding-top: 10px; border-top: 1px solid var(--wa-line); }
  /* Hold and slide as one arrow pad (\`renderHoldSlide\`): the four
     directions around a small tile on its color, each with what it does,
     quiet while it does nothing and blue while it does something; the
     picked one ringed, and its rows in one box under the pad. */
  .ts-pad {
    display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr) minmax(0, 1fr); gap: 6px;
    align-items: center; justify-items: center; padding: 6px 0 4px;
  }
  .ts-pad-tile {
    display: flex; align-items: center; justify-content: center; width: 84px; max-width: 100%; height: 56px; padding: 4px; box-sizing: border-box;
    border-radius: 12px; background: var(--pad-ground); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .08);
    font-size: 10.5px; font-weight: 600; line-height: 1.2; color: #fff; text-align: center; text-shadow: 0 1px 2px rgba(0, 0, 0, .45);
  }
  .ts-pad-tile > span { overflow: hidden; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow-wrap: anywhere; }
  /* Its own class names, not .ts-arr: that one is the Arrangement card's,
     whose column rule would reach the arrows. */
  button.ts-slide-arr {
    width: 100%; max-width: 150px; min-width: 0; padding: 6px 8px; border: 1px solid var(--wa-line); border-radius: 10px;
    background: var(--wa-bg, rgba(0, 0, 0, .25)); cursor: pointer; font: inherit; font-size: 11.5px; line-height: 1.25;
    color: var(--wa-muted); text-align: center; overflow-wrap: anywhere;
  }
  button.ts-slide-arr > b { display: block; margin-bottom: 1px; font-size: 10.5px; font-weight: 500; color: var(--wa-muted); white-space: nowrap; }
  button.ts-slide-arr.set { color: var(--wa-ink); border-color: rgba(120, 160, 255, .38); }
  button.ts-slide-arr.set > b { color: #9fbcff; }
  button.ts-slide-arr.on { border-color: var(--ts-blue, #4c8dff); box-shadow: 0 0 0 1px var(--ts-blue, #4c8dff); }
  button.ts-slide-arr:hover:not(:disabled) { border-color: var(--ts-blue, #4c8dff); }
  button.ts-slide-arr:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .ts-slide-detail { display: flex; flex-direction: column; gap: 2px; margin-top: 6px; padding: 6px 10px; border: 1px solid var(--wa-line); border-radius: 12px; background: rgba(0, 0, 0, .18); }
  .ts-slide-detail[hidden] { display: none; }
  .ts-groups .ts-slide-detail { --wa-lab: calc(var(--ts-lab) - 22px); }
  @container insp (width < 420px) {
    .ts-pad-tile { width: 64px; height: 44px; }
    button.ts-slide-arr { padding: 5px 4px; }
  }
  .ts-more-w { flex: none; font-weight: 500; color: var(--ts-blue); }
  .ts-more-v { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  /* The line that stands where rows that do nothing were. */
  .ts-body .hint.ts-gone { margin: 2px 0 0; color: var(--wa-muted); font-style: normal; }

  /* The side card's tabs (Jesse's pick A, 2026-12-17): one flat column, the
     head, the tab row held at the top while the panel scrolls, the panel,
     and the foot held at the bottom. No card inside a card. */
  .ts-insp.ts-tabbed { display: flex; flex-direction: column; align-items: stretch; gap: 0; min-height: 100%; }
  .ts-insp.ts-tabbed > .ts-top.ts-tab-head { box-shadow: none; background: none; border: 0; padding: 0 0 12px; gap: 12px; }
  .ts-tab-entity { margin: 0; }
  /* The tabs as one segmented control: a track, the tabs at equal widths,
     and one pill in the shown tab's color that slides under it. */
  .ts-tabs {
    position: sticky; top: 0; z-index: 4; display: flex; margin: 0 -16px; padding: 8px 16px 10px;
    background: var(--wa-bg); box-shadow: inset 0 -1px 0 var(--wa-line);
  }
  .ts-tabs::before {
    content: ""; position: absolute; z-index: 0; top: 8px; bottom: 10px; left: 16px; right: 16px; border-radius: 12px;
    background: color-mix(in srgb, var(--wa-ink) 6%, transparent); box-shadow: inset 0 0 0 1px var(--wa-line);
  }
  .ts-tabs::after {
    content: ""; position: absolute; z-index: 0; top: 11px; bottom: 13px; left: 19px; width: calc((100% - 38px) / var(--n, 3)); border-radius: 9px;
    transform: translateX(calc(var(--i, 0) * 100%)); transition: transform .32s cubic-bezier(.3, 1.3, .5, 1), background-color .2s ease-out;
    background: color-mix(in srgb, var(--tab-h) 24%, var(--wa-card, #1c1c1e));
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tab-h) 55%, transparent), 0 2px 10px color-mix(in srgb, var(--tab-h) 22%, transparent);
  }
  button.ts-tab {
    position: relative; z-index: 1; flex: 1 1 0; min-width: 0; display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    min-height: 36px; padding: 0 6px; margin: 3px; border: 0; border-radius: 9px; background: none;
    color: var(--wa-muted); font: inherit; font-size: 13.5px; font-weight: 550; cursor: pointer; white-space: nowrap; transition: color .15s ease-out;
  }
  button.ts-tab:hover { color: var(--wa-ink); }
  button.ts-tab.on { color: var(--wa-ink); font-weight: 650; }
  .ts-tab-ic { display: inline-flex; color: color-mix(in srgb, var(--h) 70%, var(--wa-muted)); }
  .ts-tab-ic svg { width: 15px; height: 15px; }
  button.ts-tab.on .ts-tab-ic { color: var(--h); }
  button.ts-tab:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  @media (prefers-reduced-motion: reduce) { .ts-tabs::after { transition: none; } }
  .ts-tab-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--ts-blue, #4c8dff); flex: none; }
  .ts-tab-panel { display: flex; flex-direction: column; gap: 14px; padding: 14px 0 18px; flex: 1; animation: ts-reveal .18s ease-out; }
  .ts-tab-panel > .ts-top, .ts-tab-panel .ts-top.ts-look-lead, .ts-tab-panel > .ts-grp, .ts-tab-panel > .ts-run, .ts-tab-panel .ts-tab-look > .ts-run {
    box-shadow: none; background: none; border: 0; padding: 0; margin: 0;
  }
  .ts-tab-panel .ts-run-h { margin: 6px 0 2px; }
  .ts-tab-panel .ts-run-t { font-size: 12px; font-weight: 650; color: var(--wa-muted); letter-spacing: .01em; }
  .ts-tab-panel > .ts-run + .ts-run { padding-top: 14px; box-shadow: inset 0 1px 0 var(--wa-line); }
  .ts-tab-slide, .ts-tab-qm { padding-top: 14px !important; box-shadow: inset 0 1px 0 var(--wa-line) !important; }
  .ts-tab-look { display: flex; flex-direction: column; gap: 14px; }
  .ts-tab-qm > wa-tile-quick-menu { margin-top: -2px; }
  .ts-tab-hint { margin: 0 0 6px; font-size: 12.5px; line-height: 1.35; color: var(--wa-muted); }
  .ts-tab-shows .ts-tab-top { padding: 0; }
  /* Room under the last part, so the pinned foot never covers it. */
  .ts-tab-panel { padding-bottom: 24px; }
  .ts-tabbed .ts-arr-looks { padding-top: 4px; }
  /* The layout's five looks on one row, small, each named under it. */
  .ts-tabbed .ts-arr-looks .pc-group { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; }
  .ts-tabbed .ts-arr-looks .pc-opt { min-width: 0; width: auto; padding: 4px 3px 5px; }
  .ts-tabbed .ts-arr-looks .pc-pic { width: 100%; height: 44px; }
  .ts-tabbed .ts-arr-looks .pc-label { font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  /* Hold and slide, smaller: the tile and its four ways fit in a short block. */
  .ts-tabbed .ts-pad-tile { width: 64px; height: 44px; font-size: 9.5px; }
  .ts-tabbed button.ts-slide-arr { max-width: 120px; padding: 4px 6px; font-size: 11px; }
  .ts-insp.ts-tabbed > .ts-head-foot .ts-head-acts { width: 100%; }
  .ts-head-acts > button[hidden] { display: none; }
  .ts-insp.ts-tabbed button.ts-row-more { margin-left: 12px; white-space: nowrap; }
  .ts-tab-panel .ts-run-h { padding-left: 0; padding-right: 0; }
  .ts-tab-panel > .ts-run { gap: 8px; }
  .ts-insp.ts-tabbed > .ts-head-foot .pe-del-tile { margin-left: auto; }
  .ts-insp.ts-tabbed > .ts-head-foot {
    position: sticky; bottom: 0; z-index: 4; margin: auto -16px 0; padding: 10px 16px;
    background: var(--wa-bg); box-shadow: inset 0 1px 0 var(--wa-line);
  }

  /* Each setting in a box of its own (Jesse, 2026-12-17: the settings ran
     together). The Look tab's rows, the tap's rows, Hold and slide, each
     part on the tile with its options under it, and the background's. */
  .ts-tab-panel { gap: 10px; }
  .ts-tab-panel .ts-top.ts-look-lead, .ts-tab-panel > .ts-top.ts-tab-top, .ts-tab-panel .ts-tab-shows > .ts-tab-top {
    display: flex; flex-direction: column; gap: 8px;
  }
  .ts-tab-panel .ts-look-lead > *, .ts-tab-panel .ts-tab-top > *, .ts-insp.ts-tabbed .ts-tab-panel > .ts-tab-slide, .ts-insp.ts-tabbed .ts-tab-panel > .ts-tab-qm,
  .ts-tab-panel .ts-run[data-group="back"] .ts-sec, .ts-tab-panel .ts-run[data-group=back] .ts-sec, .ts-tab-panel > .ts-grp .ts-sec {
    margin: 0; padding: 12px 14px; border-radius: 14px; background: color-mix(in srgb, var(--wa-ink) 3.5%, transparent);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--wa-line) 85%, transparent);
  }
  .ts-insp.ts-tabbed .ts-tab-panel .ts-tab-top > * { padding: 12px 14px !important; margin: 0 !important; }
  .ts-insp.ts-tabbed .ts-tab-panel .ts-tab-top > section.ts-top-rows { padding: 6px 14px !important; }
  .ts-insp.ts-tabbed .ts-tab-panel > .ts-tab-slide, .ts-insp.ts-tabbed .ts-tab-panel > .ts-tab-qm { padding: 12px 14px !important; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--wa-line) 85%, transparent) !important; }
  .ts-tab-panel .ts-run-h { margin: 6px 2px 0; }
  .ts-tab-panel > .ts-run + .ts-run { padding-top: 0; box-shadow: none; }
  .ts-tab-panel .ts-run { display: flex; flex-direction: column; gap: 8px; }
  /* What is on the tile: each part a box. The name and its switch at the
     left, then the color, the size and Options; its style under them. */
  .ts-insp.ts-tabbed fieldset.ts-body.ts-rows { padding: 0; gap: 8px; }
  .ts-insp.ts-tabbed .ts-row-h { display: none; }
  .ts-insp.ts-tabbed .ts-row {
    grid-template-columns: auto auto minmax(0, 1fr) auto minmax(0, 112px) auto;
    grid-template-areas: "n sw . color size more" "style style style style style style";
    column-gap: 10px; row-gap: 10px; min-height: 0; padding: 10px 12px 10px 14px; border: 0; border-radius: 14px;
    background: color-mix(in srgb, var(--wa-ink) 3.5%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--wa-line) 85%, transparent);
  }
  .ts-insp.ts-tabbed .ts-row:has(+ .ts-row-x) { border-radius: 14px 14px 0 0; }
  .ts-insp.ts-tabbed .ts-row-x {
    margin: -8px 0 0; padding: 4px 14px 12px; border-radius: 0 0 14px 14px;
    background: color-mix(in srgb, var(--wa-ink) 3.5%, transparent); box-shadow: inset 1px 0 0 color-mix(in srgb, var(--wa-line) 85%, transparent), inset -1px 0 0 color-mix(in srgb, var(--wa-line) 85%, transparent), inset 0 -1px 0 color-mix(in srgb, var(--wa-line) 85%, transparent);
  }
  .ts-insp.ts-tabbed .ts-row-n { font-size: 14px; }
  .ts-insp.ts-tabbed .ts-row-sw:empty { display: none; }
  .ts-insp.ts-tabbed .ts-row-c[data-cell="style"], .ts-insp.ts-tabbed .ts-row-c[data-cell="style"].wide { grid-column: 1 / -1; grid-row: 2; }
  .ts-insp.ts-tabbed .ts-row-c:empty { display: none; }
  .ts-insp.ts-tabbed .ts-row-off { grid-column: 3 / 6; grid-row: 1; justify-self: end; }
  .ts-insp.ts-tabbed .ts-row-off.keep { grid-column: 1 / -1; grid-row: 2; justify-self: start; }
  .ts-insp.ts-tabbed button.ts-row-more {
    margin: 0; height: 30px; padding: 0 10px; border-radius: 9px; border: 1px solid var(--wa-line-strong, var(--wa-line));
    background: none; color: var(--wa-ink); font-size: 12.5px; font-weight: 550; text-decoration: none;
  }
  .ts-insp.ts-tabbed button.ts-row-more:hover { background: color-mix(in srgb, var(--wa-ink) 6%, transparent); }
  .ts-insp.ts-tabbed button.ts-row-more[aria-expanded="true"] { border-color: color-mix(in srgb, var(--wa-hue-purple, #a78bfa) 60%, transparent); }
  /* The look's cards, by the part of the tile (Jesse's pick B, 2026-12-19):
     two to a row where there is room, Layout across the whole width. */
  .ts-parts { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr)); gap: 10px; align-items: start; }
  .ts-part {
    container: part / inline-size; display: flex; flex-direction: column; gap: 6px; min-width: 0; padding: 10px 12px 12px; border-radius: 14px;
    background: color-mix(in srgb, var(--wa-ink) 3.5%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--wa-line) 85%, transparent);
  }
  .ts-part.full { grid-column: 1 / -1; }
  .ts-part-h { display: flex; align-items: center; gap: 9px; margin: 0 0 2px; font: 620 13.5px/1.2 var(--wa-font); color: var(--wa-ink); }
  .ts-part-h > .ts-dot { margin-left: -2px; }
  /* The small tile, its part lit. */
  .ts-dia { position: relative; flex: none; width: 34px; height: 24px; border-radius: 6px; background: color-mix(in srgb, var(--wa-ink) 16%, var(--wa-card, #1c1c1e)); }
  .ts-dia::before, .ts-dia::after { content: ""; position: absolute; border-radius: 2px; background: #ffd36a; }
  .ts-dia::after { display: none; }
  .ts-dia[data-p=tile] { background: var(--ts-tile, #e08a2e); box-shadow: 0 0 0 2px #ffd36a; }
  .ts-dia[data-p=tile]::before { display: none; }
  .ts-dia[data-p=icon]::before { left: 13px; top: 4px; width: 8px; height: 11px; border-radius: 4px 4px 2px 2px; }
  .ts-dia[data-p=name]::before { left: 5px; right: 5px; bottom: 4px; height: 4px; }
  .ts-dia[data-p=value]::before { left: 4px; top: 3px; width: 11px; height: 4px; }
  .ts-dia[data-p=value]::after { display: block; left: 4px; right: 4px; bottom: 4px; height: 2px; }
  .ts-dia[data-p=layout]::before { inset: 4px; background: none; border: 1.5px dashed #ffd36a; border-radius: 3px; }
  /* Inside a card nothing gets a box of its own. */
  .ts-part :is(.ts-top.ts-look-lead, .ts-run, fieldset.ts-body.ts-rows) { gap: 6px; padding: 0; margin: 0; background: none; box-shadow: none; border: 0; }
  .ts-insp.ts-tabbed .ts-part :is(.ts-look-lead > *, .ts-run[data-group="back"] .ts-sec, .ts-row, .ts-row-x) {
    padding: 6px 0 !important; margin: 0; border-radius: 0; background: none !important; box-shadow: none !important;
  }
  .ts-insp.ts-tabbed .ts-part :is(.ts-look-lead > *, .ts-run .ts-sec, .ts-row) + :is(*) { border-top: 1px solid color-mix(in srgb, var(--wa-line) 70%, transparent) !important; }
  .ts-insp.ts-tabbed .ts-part .ts-row-x { border-top: 0 !important; padding-top: 0 !important; }
  .ts-part .ts-run-h { display: none; }
  .ts-insp.ts-tabbed .ts-part :is(.ts-top-row, .ts-sec, .ts-top-part) { background: none !important; box-shadow: none !important; border-radius: 0; }
  /* Pictures smaller in a card: the pattern, the motion, the border. */
  .ts-part .ts-run :is(.pc-size-tile, .pc-size-thumb) .pc-pic { width: 46px; height: 30px; border-radius: 7px; }
  .ts-part .ts-run .pc-opt { padding: 3px 3px 4px; }
  .ts-part .ts-run .pc-label { font-size: 11px; }
  .ts-part .ts-run .ts-sub, .ts-part .ts-run .ts-sub-h { margin-top: 4px; }
  /* The card names the icon and the name: their rows need not. */
  .ts-insp.ts-tabbed .ts-part:is([data-p=icon], [data-p=name]) .ts-row-n { display: none; }
  .ts-insp.ts-tabbed .ts-part[data-p=name] .ts-row-sw { grid-area: auto; grid-row: 1; grid-column: 1; }
  /* The card names the layout: its looks take the whole width. */
  .ts-part[data-p=layout] .ts-top .ts-top-part { grid-template-columns: minmax(0, 1fr); }
  .ts-part[data-p=layout] .ts-top-lab { display: none; }
  .ts-insp.ts-tabbed .ts-part[data-p=layout] .ts-arr-looks .pc-group { grid-template-columns: repeat(auto-fill, minmax(76px, 1fr)); }
  .ts-part[data-p=layout] .ts-arr-looks .pc-pic { overflow: hidden; }
  /* A short picture row stays one line and shares the card's width. */
  .ts-part .ts-short .pc-group:has(.pc-more[aria-expanded="false"]) > .pc-opt { flex: 1 1 0; min-width: 0; }
  .ts-part .ts-short .pc-group:has(.pc-more[aria-expanded="false"]) .pc-pic { width: 100%; max-width: 46px; }
  .ts-part .ts-look-lead > .ts-top-row { grid-template-columns: minmax(0, 1fr); }
  @container part (width < 440px) {
    .ts-insp.ts-tabbed .ts-row { grid-template-columns: auto auto minmax(0, 1fr) auto; grid-template-areas: "n sw . more" "color size size size" "style style style style"; }
    .ts-insp.ts-tabbed .ts-row-c[data-cell="style"], .ts-insp.ts-tabbed .ts-row-c[data-cell="style"].wide { grid-row: 3; }
  }

  /* The tile at the top of its settings (Jesse's pick B, 2026-12-20): the
     live tile to drag on, then its name, where it shows and what it
     controls, its looks and the picked part's rows. Beside the settings
     where the card is wide, over them where it is not. */
  .ts-insp.ts-tabbed.ts-benched { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; column-gap: 16px; }
  /* The section names the kind already. */
  .ts-insp.ts-tabbed .ts-tab-kind .ts-kind-h > :not(.ts-kind-help), .ts-insp.ts-tabbed .ts-tab-kind .ts-kind-h:not(:has(.ts-kind-help)) { display: none; }
  /* One frame around the Look card, not two. */
  .pe-layout .ts-insp.ts-tabbed.ts-benched > .ts-top.ts-tab-head { padding: 0; border: 0; background: none; box-shadow: none; }
  .ts-insp.ts-tabbed.ts-benched > .ts-tab-head > .ts-part.ts-bench-card { background: var(--sheet, var(--wa-card)); box-shadow: none; border: 1px solid var(--edge, var(--wa-line)); border-radius: 18px; padding: 14px; }
  .ts-part.ts-bench-card { gap: 0; padding: 12px; }
  .ts-part[data-p=bench] .ts-top .ts-top-part[data-part=arrange] { display: block; }
  .ts-part[data-p=bench] .ts-top-part[data-part=arrange] > .ts-top-lab { display: none; }
  .ts-part[data-p=bench] .ts-top-part[data-part=arrange] > fieldset { margin: 0; padding: 0; border: 0; min-width: 0; }
  .ts-top .ts-arr.ts-bench { display: flex; flex-direction: column; flex-wrap: nowrap; align-items: stretch; gap: 12px; }
  .ts-bench > .ts-bench-ed .ts-arr-pic { min-height: 208px; border-radius: 12px; background-color: #000;
    background-image: linear-gradient(rgb(255 255 255 / .04) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / .04) 1px, transparent 1px); background-size: 16px 16px; }
  .ts-bench-fields { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
  .ts-bench-fields .ts-head { padding: 0; }
  .ts-bench-fields .ts-head-row { display: flex; flex-direction: column; align-items: stretch; gap: 10px; }
  .ts-bench-fields .ts-head-row > *, .ts-bench-fields .ts-head .ts-head-f { flex: none; }
  .ts-bench-lab { margin: 0; min-height: 0; }
  .ts-part[data-p=bench] { --ts-top-lab: 60px; }
  .ts-insp.ts-tabbed .ts-part[data-p=bench] .ts-top-lab { min-height: 0; font-size: 12.5px; font-weight: 500; color: var(--wa-muted); }
  .ts-bench > .ts-arr-side { container: benchside / inline-size; }
  .ts-insp.ts-tabbed .ts-part[data-p=bench] .ts-bench-fields .ts-top-part { align-items: center; }
  .ts-bench .ts-arr-how { text-align: center; }
  .ts-bench > .ts-bench-ed .pe-state-chips { flex-wrap: wrap; overflow: visible; }
  .ts-insp.ts-tabbed .ts-part[data-p=bench] .ts-arr-looks .pc-group { grid-template-columns: repeat(5, minmax(0, 1fr)); }
  .ts-insp.ts-tabbed .ts-part[data-p=bench] .ts-arr-looks .pc-size-large .pc-pic { display: grid; place-items: center; width: 100%; height: auto; min-height: 28px; overflow: hidden; }
  .ts-insp.ts-tabbed .ts-part[data-p=bench] .ts-arr-looks { padding-top: 0; }
  /* The looks are drawn 76px wide: five of them in one row draw smaller
     where the card is narrow. */
  @container benchside (width < 470px) { .ts-arr-looks .pe-head-tile { zoom: .86; } }
  @container benchside (width < 400px) { .ts-arr-looks .pe-head-tile { zoom: .72; } }
  @container benchside (width < 340px) { .ts-arr-looks .pe-head-tile { zoom: .58; } }
  .ts-insp.ts-tabbed .ts-part[data-p=bench] .ts-arr-looks .pc-opt { min-width: 0; width: auto; }
  @container tsb (min-width: 560px) and (max-width: 779.9px) {
    .ts-top .ts-arr.ts-bench { display: grid; grid-template-columns: minmax(260px, 2fr) minmax(0, 3fr); gap: 12px 16px; align-items: start; }
    .ts-bench > .ts-bench-ed { grid-column: 1; grid-row: 1 / span 4; }
    .ts-bench > :not(.ts-bench-ed) { grid-column: 2; }
  }
  /* Two columns: the Look card stays in view while what the tile does and how
     it looks go past it. All of it is on screen, so nothing jumps to it. */
  @container tsb (min-width: 780px) {
    .ts-benched .ts-folds > .ff-jump { display: none; }
    .ts-insp.ts-tabbed.ts-benched { grid-template-columns: clamp(340px, 45%, 470px) minmax(0, 1fr); }
    .ts-insp.ts-tabbed.ts-benched > .ts-top.ts-tab-head { grid-column: 1; grid-row: 1; position: sticky; top: 0; align-self: start; }
    .ts-insp.ts-tabbed.ts-benched > .ts-tab-panel { grid-column: 2; grid-row: 1; padding-top: 0; }
    .ts-insp.ts-tabbed.ts-benched > .ts-head-foot { grid-column: 1 / -1; }
  }
  /* A photo icon in a narrow card: its label goes over its rows. */
  @container part (width < 400px) {
    .ts-insp.ts-tabbed .ts-part .ts-top-look.has-photo .ts-top-part[data-part=icon] { grid-template-columns: minmax(0, 1fr); gap: 4px; }
    .ts-insp.ts-tabbed .ts-part .ts-top-look.has-photo .ts-top-part[data-part=icon] > .ts-top-lab { min-height: 0; }
    .ts-insp.ts-tabbed .ts-part .ts-ph > .field { grid-template-columns: 52px minmax(0, 1fr); }
  }
  /* What it does: Tap with when the tile shows, and beside it one line each
     for the Quick menu and Hold and slide. Their editors open under both. */
  .ts-does { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 10px; align-items: start; }
  .ts-does-card { min-width: 0; padding: 4px 12px; border-radius: 14px; background: color-mix(in srgb, var(--wa-ink) 3.5%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--wa-line) 85%, transparent); }
  .ts-insp.ts-tabbed .ts-does-card :is(.ts-top, .ts-run, .ts-tab-top) { gap: 0; padding: 0; margin: 0; background: none; box-shadow: none; border: 0; }
  .ts-insp.ts-tabbed .ts-tab-panel .ts-does-card .ts-tab-top > * { padding: 8px 0 !important; margin: 0 !important; background: none !important; box-shadow: none !important; border-radius: 0; }
  .ts-insp.ts-tabbed .ts-does-card .ts-tab-top > * + *, .ts-insp.ts-tabbed .ts-does-card .ts-tab-shows { border-top: 1px solid color-mix(in srgb, var(--wa-line) 70%, transparent) !important; }
  .ts-does-card .ts-run-h { display: none; }
  .ts-does-row { display: grid; grid-template-columns: minmax(0, auto) minmax(0, 1fr) auto; align-items: center; gap: 4px 12px; min-height: 44px; padding: 6px 0; }
  .ts-does-row + .ts-does-row { border-top: 1px solid color-mix(in srgb, var(--wa-line) 70%, transparent); }
  .ts-does-n { display: flex; align-items: center; gap: 6px; font: 600 13.5px/1.2 var(--wa-font); color: var(--wa-ink); white-space: nowrap; }
  .ts-does-s { min-width: 0; font-size: 12.5px; line-height: 1.35; color: var(--wa-muted); overflow-wrap: anywhere; }
  button.ts-does-edit { flex: none; height: 30px; padding: 0 12px; border-radius: 9px; font: 560 12.5px var(--wa-font); }
  .ts-does-x { grid-column: 1 / -1; min-width: 0; padding: 12px 14px; border-radius: 14px; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--wa-line) 85%, transparent); }
  /* How it looks: the cards pack by height, no gaps under a short one. */
  .ts-benched .ts-parts { display: block; columns: 310px auto; column-gap: 10px; }
  .ts-benched .ts-parts > .ts-part { break-inside: avoid; margin: 0 0 10px; }
  /* A narrow card: the name row wraps its controls under it. */
  @container insp (width < 440px) {
    .ts-insp.ts-tabbed .ts-row { grid-template-columns: auto auto minmax(0, 1fr) auto; grid-template-areas: "n sw . more" "color size size size" "style style style style"; }
    .ts-insp.ts-tabbed .ts-row-c[data-cell="style"], .ts-insp.ts-tabbed .ts-row-c[data-cell="style"].wide { grid-row: 3; }
    button.ts-tab { font-size: 12.5px; gap: 4px; }
    .ts-tab-ic { display: none; }
  }

`;