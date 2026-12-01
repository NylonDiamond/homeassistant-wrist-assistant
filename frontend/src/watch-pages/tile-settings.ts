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

import { css, html, nothing, type TemplateResult } from "lit";
import { live } from "lit/directives/live.js";
import type { EntityRef } from "../model.js";
import { type EntityPickSource, areaLookup, checkField, colorField, entityField, numberField, segField, sliderField, symbolField, symbolNameSet, templateBox, textField } from "../editors.js";
import { WATCH_TILE_ENTITY_DOMAINS, isWatchTileEntityChoice, setWatchTileEntity } from "./tile-entity.js";
import { sectionCard } from "../editor-chrome.js";
import { goToWatchHttpActions } from "../shell.js";
import { uiIcon } from "../ui-icons.js";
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
  type WatchTileStateCard,
  WATCH_STATE_ROW_SETTERS,
  watchTileStateCards,
  watchTileStateIcons,
  watchTileTaskHeld,
  watchTileTaskModified,
} from "./styling-model.js";
import { watchDecimalOptions, watchStateEmptyText, watchStylingChoices, watchStylingLabel, watchStylingReset, watchStylingSlider, watchStylingTheme, watchTitleSwatches } from "./tile-styling.js";
import { watchPageSwatchTheme } from "./page-settings-model.js";
import type { OneLookPreviewModel } from "./one-look/render.js";
import { type ColorPickerView, type ColorTrial, colorPickerView, watchPageColors } from "./color-picker.js";
import { popChip } from "./pop-chip.js";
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
import { findWatchPage } from "./edit.js";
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
  endTileTry,
  lineStyleLine,
  mixedWord,
  patternSwatch,
  pictureChoice,
  pictureChoiceStyles,
  segChoice,
  thicknessLine,
  tilePictures,
  tileTrial,
  tryMenuField,
  tryTileEdit,
  valueSample,
  watchTileIn,
  weightStyle,
} from "./picture-choice.js";
import { arrangeResetEdit, renderArrangeSection } from "./arrange-card.js";
import { iconPhotoShown, renderIconPhoto, renderIconSource } from "./icon-photo-card.js";
import { arrangeOffered } from "./arrange-model.js";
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
  head?: TemplateResult;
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
  return html`<fieldset class="ts-plain ts-off" disabled title=${reason}>${body}</fieldset><div class="hint keep ts-under">${reason}</div>`;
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

/** Where the tile inspector stands its settings: the top card with the
 * tile's name, what it controls and its layout (`top`), then every other
 * setting, open, in a card of its own per subject: its icon, its color and
 * background, its text, a look per state, what it does, its bar, and where
 * it shows (Jesse's order, 2026-11-30; the layout mock is
 * `docs/tile-editor-layout-mock-2026-11` in the app repo). */
export type TileInspectorGroup = "top" | "icon" | "color" | "text" | "states" | "does" | "bar" | "where";

/** The groups in their order. */
export const TILE_INSPECTOR_GROUPS: readonly TileInspectorGroup[] = ["top", "icon", "color", "text", "states", "does", "bar", "where"];

/**
 * One section of the tile inspector. Most are a settings section as it is;
 * the Icon and color section is split into `color` (with its Solid or
 * Gradient switch), `iconColor` (the icon's own color, One Look only), `icon`
 * (Icon or Photo, and the symbol or the photo), `iconLook`
 * (the state icons, the icon's size and shadow), `glow`, `whenOff` (Dim when
 * off, Animate while on) and `tapAnimation`, and the Tap section into `tap`
 * (the single tap) and `action` (the rest). Two are no settings section:
 * `arrange`, the tile's layout (`arrange-card.ts`), and `entity`, what the
 * tile controls.
 */
export type TileInspectorPart = Exclude<WatchTileSettingsSection, "icon"> | "color" | "iconColor" | "icon" | "iconLook" | "glow" | "whenOff" | "tapAnimation" | "tap" | "arrange" | "entity" | "bar" | "stateIcons";

/**
 * Where each part goes, as one table, in reading order. The top card is what
 * the tile controls and its layout, beside the head. Icon is the glyph, its
 * color, size and shadow, and its glow. Color and background is the tile's
 * fill, how it looks off, its pattern, effect and border; a removed kind's
 * one line and a header's look lead it, as the look they are. Text is the
 * name and the state words, States the icon and colors per state. What it
 * does leads with what the tile's own kind holds (`TILE_KIND_PARTS`: an
 * iPhone tile's task, a special task, an iPhone key, a home map's or a
 * library tile's target, a link's page, the reply of a request), then the
 * tap beside the hold and slide pad and the tap animation. Bar is the
 * brightness bar (the State task's bar card), and Where it shows is when the
 * tile shows, a smart rule's size and the iPhone extras of a watch's editor.
 */
export const TILE_INSPECTOR_PARTS: readonly (readonly [TileInspectorPart, TileInspectorGroup])[] = [
  ["entity", "top"],
  ["arrange", "top"],
  ["icon", "icon"],
  ["iconColor", "icon"],
  ["iconLook", "icon"],
  ["glow", "icon"],
  ["removed", "color"],
  ["header", "color"],
  ["color", "color"],
  ["whenOff", "color"],
  ["background", "color"],
  ["border", "color"],
  ["text", "text"],
  ["state", "text"],
  ["stateIcons", "states"],
  ["phoneTile", "does"],
  ["special", "does"],
  ["phone", "does"],
  ["target", "does"],
  ["opens", "does"],
  ["request", "does"],
  ["tap", "does"],
  ["action", "does"],
  ["tapAnimation", "does"],
  ["bar", "bar"],
  ["visibility", "where"],
  ["size", "where"],
  ["phoneExtras", "where"],
];

/** The parts of What it does that are the tile's own kind's, drawn together
 * as one card titled by the kind (`renderKindCard`) at the top of the
 * group. */
export const TILE_KIND_PARTS: ReadonlySet<TileInspectorPart> = new Set<TileInspectorPart>(["phoneTile", "special", "phone", "target", "opens", "request"]);

/** Each group's title. The top card has none. */
export const TILE_INSPECTOR_GROUP_WORDS: Readonly<Record<Exclude<TileInspectorGroup, "top">, { title: string }>> = {
  icon: { title: "Icon" },
  color: { title: "Color and background" },
  text: { title: "Text" },
  states: { title: "States" },
  does: { title: "What it does" },
  bar: { title: "Bar" },
  where: { title: "Where it shows" },
};

/** The heading of each part that is not titled by its kind. */
const PART_TITLES: Readonly<Partial<Record<TileInspectorPart, string>>> = {
  color: "Tile color",
  iconColor: "Icon color",
  icon: "Icon",
  iconLook: "Size and shadow",
  glow: "Glow",
  whenOff: "When it is off",
  tapAnimation: "Tap animation",
  text: "Name",
  visibility: "Visible when",
  arrange: "Inside the tile",
  entity: "Controls",
  tap: "Tap",
  action: "Hold and slide",
  bar: "Bar",
  stateIcons: "State icons and colors",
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
      case "glow":
        return sections.includes("icon") && glowOffered(host);
      case "whenOff":
        return sections.includes("icon") && whenOffShown(host);
      case "arrange":
        return tileArrangeShown(host);
      case "entity":
        return host.domainStyle !== true && tileHeadHasEntity(host.tile);
      case "state":
        return sections.includes("state") && stateCardsOf(host, "rest").length > 0;
      case "bar":
        return sections.includes("state") && stateCardsOf(host, "bar").length > 0;
      case "stateIcons":
        return sections.includes("icon") && host.domainStyle !== true && stateIconsCard(host) !== undefined;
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
  "color", "iconColor", "icon", "iconLook", "glow", "whenOff", "background", "border", "text", "state", "bar", "tapAnimation",
]);

/** The parts the Icon and color section is split into. */
const ICON_PARTS: ReadonlySet<TileInspectorPart> = new Set<TileInspectorPart>(["color", "iconColor", "icon", "iconLook", "glow", "whenOff", "tapAnimation", "stateIcons"]);

/** The grey line a group carries for its parts left out while several tiles
 * are picked. */
export const PICKED_HIDDEN_NOTE = "Shown when one tile is picked";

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
  const shared = (part: TileInspectorPart): boolean =>
    PICKED_PARTS.has(part) && ((part !== "state" && part !== "bar") || kinds.size === 1)
    && each.every((t) => t.parts.includes(part) && !t.off(part));
  const groups: { group: TileInspectorGroup; parts: TileInspectorPart[] }[] = [];
  const hidden = new Map<TileInspectorGroup, TileInspectorPart[]>();
  for (const group of TILE_INSPECTOR_GROUPS) {
    const any = TILE_INSPECTOR_PARTS.filter(([p, g]) => g === group && each.some((t) => t.parts.includes(p))).map(([p]) => p);
    const parts = any.filter(shared);
    if (parts.length > 0) groups.push({ group, parts });
    // The entity belongs to one tile, and is changed with one tile picked:
    // several tiles never share it, so it is nothing to miss.
    const left = any.filter((p) => !parts.includes(p) && p !== "removed" && p !== "entity");
    if (left.length > 0) hidden.set(group, left);
  }
  return { groups, hidden };
}

/** A part's Reset while several tiles are picked: made per tile when it
 * runs, so each goes back to its own defaults (its kind's color and icon),
 * or undefined when no picked tile has one. With one tile, its own. */
function partResetEdit(host: TileSettingsHost, part: TileInspectorPart): ((d: WatchPagesDocument) => WatchPagesDocument) | undefined {
  if (host.picked === undefined) return watchTileInspectorPartReset(host, part);
  if (!somePicked(host, () => watchTileInspectorPartReset(host, part) !== undefined)) return undefined;
  return (d) => watchTileInspectorPartReset(host, part)?.(d) ?? d;
}

/** The tile keys each split part of Icon and color edits, beside the icon
 * and color themselves, and what its rows read of them. */
const PART_KEYS: Readonly<Partial<Record<TileInspectorPart, readonly string[]>>> = {
  icon: ["iconPhotoId", "iconPhotoLook"],
  iconColor: ["glyphColorHex"],
  iconLook: ["iconSizeOverride", "iconShadow"],
  stateIcons: ["stateIcons", "stateColors", "stateGlyphColors"],
  glow: ["iconGlow"],
  whenOff: ["dimWhenOff", "activeIconAnimationEnabled"],
  tapAnimation: ["iconTapAnimation"],
  tap: ["singleTapAction"],
  action: ["holdSlideActions", "holdSlideTriggerTargets", "holdSlideHTTPActionTargets", "holdSlideHTTPActionShowBanner", "holdSlideHTTPActionBannerSeconds", "requiresConfirmation", "automationSkipConditionOverride"],
};

const PART_READS: Readonly<Partial<Record<TileInspectorPart, (tile: WatchPageTile) => unknown>>> = {
  icon: (t) => [watchTileIconPhotoId(t), watchTileIconPhotoLook(t)],
  iconColor: (t) => watchTileIconSettings(t).glyphColor,
  iconLook: (t) => {
    const s = watchTileIconSettings(t);
    return [s.iconSize, s.iconShadow];
  },
  stateIcons: (t) => {
    const map = (v: unknown) => (typeof v === "object" && v !== null && Object.keys(v).length > 0 ? v : undefined);
    return [map(t.stateIcons), map(t.stateColors), map(t.stateGlyphColors)];
  },
  tap: (t) => watchSingleTapSettings(t).resolvedLabel,
  action: (t) => {
    const a = watchTileActionSettings(t);
    const slides = ["holdSlideActions", "holdSlideTriggerTargets", "holdSlideHTTPActionTargets", "holdSlideHTTPActionShowBanner", "holdSlideHTTPActionBannerSeconds"].map((key) => t[key]);
    return [a.askBeforeRunning.value, a.skipConditions.value, slides];
  },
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
    case "stateIcons":
    case "glow":
    case "whenOff":
    case "tapAnimation":
    case "tap":
    case "action":
      return readsOtherThanDefault(tile, PART_KEYS[part]!, PART_READS[part]!);
    case "state":
      return stateKeysChanged(host, stateKeys("rest"));
    case "bar":
      return stateKeysChanged(host, stateKeys("bar"));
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
    case "stateIcons":
    case "glow":
    case "whenOff":
    case "tapAnimation":
    case "tap":
    case "action":
      return keysAtDefault(host, PART_KEYS[part]!);
    case "state":
      return stateKeysReset(host, stateKeys("rest"));
    case "bar":
      return stateKeysReset(host, stateKeys("bar"));
    case "text":
    case "request":
      return keysAtDefault(host, SECTION_KEYS[part]!);
    case "visibility":
      return (d) => setWatchTileShowAlways(d, pageId, tileId);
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
    case "iconLook":
      return renderIconLook(host);
    case "stateIcons":
      // Per state of one entity: one tile's, so never drawn with several
      // picked (the States card's grey line names it then).
      return renderStateIcons(host);
    case "state":
      return renderState(host, "rest");
    case "bar":
      return renderState(host, "bar");
    case "tap":
      return renderSingleTap(host);
    case "action":
      return renderAction(host, false);
    case "glow":
      return renderGlowPart(host);
    case "whenOff":
      return renderWhenOff(host);
    case "tapAnimation":
      return renderTapAnimation(host);
    case "size":
      return extras.size?.body() ?? nothing;
    case "arrange":
      return html`${extras.arrangeNote?.() ?? nothing}${renderArrangeSection(host, extras.arrangePicture, extras.arrangeLookPicture, extras.arrangePhoneModel, extras.arrangeStates)}`;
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
  const reset = changed ? partResetEdit(host, part) : undefined;
  const dot = !changed ? nothing : reset === undefined ? html`<span class="ts-dot" title="Not the default"></span>`
    : html`<button type="button" class="ts-dot ts-dot-btn" title=${`Put ${title.toLowerCase()} back to its default`} aria-label=${`Put ${title.toLowerCase()} back to its default`} ?disabled=${host.busy}
        @click=${() => { host.endCoalesce(); commit(host, `reset:${part}`, reset); }}></button>`;
  return html`<section class="ts-sec ts-top-part" data-part=${part} aria-label=${title}>
    <div class="ts-top-lab">${dot}<span>${title}</span></div>
    <fieldset class="ts-body ts-top-b" id=${`ts-body-${part}`} ?disabled=${host.busy} aria-label=${title}>${partBody(host, part, extras)}</fieldset>
  </section>`;
}

/** The blue dot and Reset a part's heading carries while it holds a value
 * of its own. */
function partMarks(host: TileSettingsHost, part: TileInspectorPart, changed: boolean, title: string): TemplateResult {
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
  // A short part's title stands beside its rows, not over them.
  const side = heading === "main" && SIDE_TITLE_PARTS.has(part);
  return html`<section class="ts-sec" data-part=${part} data-layout=${side ? "side" : "stack"} aria-label=${title}>
    ${head}
    <div class="sec-b ts-sec-b"><fieldset class="ts-body" id=${`ts-body-${part}`} ?disabled=${host.busy} aria-label=${title}>
      ${part === "phoneExtras" ? html`<p class="hint">${WATCH_PHONE_EXTRAS_HINT}</p>` : nothing}
      ${partBody(host, part, extras)}
    </fieldset></div>
  </section>`;
}

/** The parts whose title stands in a column beside their rows, its dot
 * beside it and Reset at the row's end, so a part of one or two rows takes
 * no heading line of its own (Jesse's compact editor, pass 2, 2026-11-30). */
export const SIDE_TITLE_PARTS: ReadonlySet<TileInspectorPart> = new Set<TileInspectorPart>([
  "iconColor", "iconLook", "glow", "color", "whenOff", "background", "border", "text", "state", "tap", "action", "visibility",
]);

/** The parts whose one row names them already, so they need no heading. */
const HEADLESS_PARTS: ReadonlySet<TileInspectorPart> = new Set<TileInspectorPart>(["tapAnimation", "icon", "bar", "stateIcons"]);

/** The kind card's title: the tile's kind by name ("Home map", "Camera",
 * "HTTP action"), or the first part's own title on a tile with no entity. */
function kindCardTitle(host: TileSettingsHost, parts: readonly TileInspectorPart[]): string {
  const kind = tileKind(tileEntityId(host.tile));
  return kind === "" ? partTitle(host, parts[0]!) : tileKindLabel(kind);
}

/** The words of the tag the kind card carries beside its title. */
export const TILE_KIND_TAG = "This tile";

/**
 * What the tile's own kind holds (`TILE_KIND_PARTS`), as one card at the top
 * of What it does: titled by the kind, a small "This tile" tag beside the
 * title, on a faint wash of the group's hue. One part stands under the
 * card's heading alone, its dot, Reset and iPhone tag on the card's heading;
 * with several, the one the kind's name already says (a camera's Camera)
 * does so, and each other keeps a smaller heading of its own. So a home
 * map's Floor, Room, Look, Turn and Devices sit in the Home map card, not
 * under Tap.
 */
function renderKindCard(host: TileSettingsHost, parts: readonly TileInspectorPart[], changed: readonly boolean[], extras: TileSettingsExtras): TemplateResult {
  const title = kindCardTitle(host, parts);
  const lead = parts.length === 1 ? 0 : parts.findIndex((p) => partTitle(host, p).toLowerCase() === title.toLowerCase());
  const leadPart = lead < 0 ? undefined : parts[lead]!;
  const marks = leadPart === undefined ? nothing
    : html`${phonePart(leadPart) ? phoneTag() : nothing}${partMarks(host, leadPart, changed[lead]!, partTitle(host, leadPart))}`;
  return html`<section class="ts-kind" data-kind=${tileKind(tileEntityId(host.tile))} aria-label=${title}>
    <div class="ts-sec-h ts-kind-h"><h4>${title}</h4><span class="ts-kind-tag">${TILE_KIND_TAG}</span>${marks}</div>
    ${parts.map((p, i) => renderPart(host, p, changed[i]!, extras, i === lead ? "none" : "sub"))}
  </section>`;
}

/**
 * The selected tile's settings as the page editor's inspector stands them
 * (Jesse's "Big and small", 2026-11-02): one top card of the settings most
 * people want, large, on as few rows as fit: the head (`extras.head`, the
 * tile's name and its actions), what it controls beside what a tap does, its
 * icon beside its color, and its layout. Under it every other setting, always
 * open, small, in a card per kind (Look, Background and border, Text, What it
 * does, Where it shows), each part under a quiet heading with the blue dot and
 * Reset while it holds a value of its own. The cards stand in as many columns
 * as the inspector's own width holds, pure CSS (`.ts-groups`), and the
 * inspector scrolls as one.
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
    .filter((g) => g.parts.length > 0 || hidden.has(g.group));
  for (const id of hidden.keys()) if (!groups.some((g) => g.group === id)) groups.push({ group: id, parts: [] });
  if (groups.length === 0) return extras.head ?? nothing;
  dropStaleTyping(host);
  // A part reads as changed while any picked tile holds a value there.
  const changedOf = (p: TileInspectorPart) => somePicked(host, () => watchTileInspectorPartChanged(host, p, p === "size" && extras.size?.changed?.() === true));
  const leftNote = (id: TileInspectorGroup) => {
    const left = hidden.get(id);
    return left === undefined ? nothing : html`<p class="hint keep ts-picked-off">${PICKED_HIDDEN_NOTE}: ${left.map((p) => partTitle(host, p)).join(", ")}.</p>`;
  };
  const card = (id: Exclude<TileInspectorGroup, "top">): TemplateResult | typeof nothing => {
    const g = groups.find((x) => x.group === id);
    if (g === undefined) return nothing;
    const parts = g.parts;
    const changed = parts.map(changedOf);
    const n = changed.filter(Boolean).length;
    const words = TILE_INSPECTOR_GROUP_WORDS[id];
    // What the tile's own kind holds leads What it does, as one card.
    const kind = id === "does" ? parts.flatMap((p, i) => (TILE_KIND_PARTS.has(p) ? [i] : [])) : [];
    const rest = parts.flatMap((_p, i) => (kind.includes(i) ? [] : [i]));
    return html`<section class="ts-grp" data-group=${id} aria-label=${words.title} @pointerover=${showRowHint} @focusin=${showRowHint} @pointerleave=${clearRowHint}>
      <div class="ts-grp-h"><h3 class="ts-grp-t">${words.title}</h3>${n === 0 ? nothing : html`<span class="ts-grp-n"><i aria-hidden="true"></i>${n} changed</span>`}</div>
      ${kind.length === 0 ? nothing : renderKindCard(host, kind.map((i) => parts[i]!), kind.map((i) => changed[i]!), extras)}
      ${rest.map((i) => renderPart(host, parts[i]!, changed[i]!, extras, HEADLESS_PARTS.has(parts[i]!) ? "none" : "main"))}
      ${leftNote(id)}
    </section>`;
  };
  const top = groups.find((g) => g.group === "top")?.parts ?? [];
  const topPart = (p: TileInspectorPart) => (top.includes(p) ? renderTopPart(host, p, changedOf(p), extras) : nothing);
  const anyTop = extras.head !== undefined || top.length > 0 || hidden.has("top");
  const cards = TILE_INSPECTOR_GROUPS.flatMap((id) => (id === "top" || !groups.some((g) => g.group === id) ? [] : [id]));
  return html`<div class="ts-root ts-insp">
    ${!anyTop ? nothing : html`<section class="ts-top" aria-label="Main settings">
      ${extras.head ?? nothing}
      ${top.includes("entity") ? html`<div class="ts-top-row">${topPart("entity")}</div>` : nothing}
      ${topPart("arrange")}
      ${leftNote("top")}
    </section>`}
    ${renderJumpBar(cards.length < 2 ? [] : cards, (id) => (groups.find((g) => g.group === id)?.parts ?? []).some(changedOf))}
    <div class="ts-groups">${cards.map(card)}</div>
  </div>`;
}

/** What a card's hint line says while no row is pointed at. */
export const HINT_LINE_IDLE = "Point at a row to read what it does.";

/** A hint that stays under its row: a warning, an error, a status line, one
 * that is kept on purpose, or one holding a control of its own. A greyed
 * switch's reason goes to the hint line, as its tooltip says it too. */
function keptHint(el: Element): boolean {
  if (el.matches(".ts-off:has(> .field.check) + .hint")) return false;
  return el.matches(".warn, .err, .keep, [role=status]") || el.querySelector("button, a, input, select") !== null;
}

/** The help of the row `target` is in: the hints right after the row (or
 * after the box it sits in), else the one hint of its part. Empty where it
 * has none. The row's title leads it. */
export function rowHintOf(target: Element): { title: string; text: string } {
  const part = target.closest(".ts-sec, .ts-kind");
  if (part === null) return { title: "", text: "" };
  const hintsAfter = (row: Element): string[] => {
    const out: string[] = [];
    for (let n = row.nextElementSibling; n !== null && n.matches(".hint"); n = n.nextElementSibling) {
      if (!keptHint(n)) out.push((n.textContent ?? "").trim());
    }
    return out.filter((t) => t !== "");
  };
  let row: Element | null = target;
  while (row !== null && row !== part) {
    if (!row.matches(".hint")) {
      const text = hintsAfter(row);
      if (text.length > 0) {
        const title = row.querySelector(":scope > span:first-child, .field > span:first-child, .ts-state-label")?.textContent?.trim() ?? "";
        return { title, text: text.join(" ") };
      }
    }
    row = row.parentElement;
  }
  const all = [...part.querySelectorAll(".hint")].filter((h) => !keptHint(h) && (h.textContent ?? "").trim() !== "");
  return all.length === 1 ? { title: "", text: all[0]!.textContent!.trim() } : { title: "", text: "" };
}

/** The one hint line, under the jump bar. */
function hintLineOf(e: Event): HTMLElement | null | undefined {
  return (e.currentTarget as HTMLElement | null)?.closest(".ts-insp")?.querySelector<HTMLElement>(":scope > .ts-jump-w > .ts-hintline");
}

/** Pointing at a row (or moving the focus to it) puts its help in the hint
 * line under the jump bar, which stays in view and shows while Help is on;
 * the hints under the rows stay hidden then, so the cards hold no help line
 * of their own and never move. */
function showRowHint(e: Event): void {
  const line = hintLineOf(e);
  const target = e.target instanceof Element ? e.target : null;
  if (line === null || line === undefined || target === null) return;
  const { title, text } = rowHintOf(target);
  if (text === "") return;
  const b = document.createElement("b");
  b.textContent = title === "" ? "" : `${title.replace(/[.:]$/, "")}. `;
  line.replaceChildren(b, document.createTextNode(text));
  line.title = text;
}

function clearRowHint(e: Event): void {
  const line = hintLineOf(e);
  if (line === null || line === undefined) return;
  line.textContent = HINT_LINE_IDLE;
  line.removeAttribute("title");
}

/**
 * The jump bar over the cards: one link per card, in the cards' order, with
 * its hue and a dot while the card holds a change. A click scrolls its card
 * into view and lights it for a moment. It stays at the top of the inspector
 * as it scrolls, and hides nothing: every card stays open.
 */
function renderJumpBar(ids: readonly Exclude<TileInspectorGroup, "top">[], changed: (id: Exclude<TileInspectorGroup, "top">) => boolean): TemplateResult {
  const go = (e: Event, id: string) => {
    const root = (e.currentTarget as HTMLElement).closest(".ts-insp");
    const card = root?.querySelector<HTMLElement>(`.ts-grp[data-group="${id}"]`);
    if (card === null || card === undefined) return;
    card.scrollIntoView({ block: "start", behavior: "smooth" });
    card.classList.remove("ts-lit");
    void card.offsetWidth;
    card.classList.add("ts-lit");
  };
  return html`<div class="ts-jump-w">${ids.length === 0 ? nothing : html`<nav class="ts-jump" aria-label="Jump to a card">${ids.map((id) => html`<button type="button" class="ts-jump-b" data-group=${id}
      @click=${(e: Event) => go(e, id)}><i aria-hidden="true"></i>${TILE_INSPECTOR_GROUP_WORDS[id].title}${changed(id) ? html`<b class="ts-jump-dot" title="Changed"></b>` : nothing}</button>`)}</nav>`}
    <p class="ts-hintline" aria-hidden="true">${HINT_LINE_IDLE}</p></div>`;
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

/** The sections whose values Reset tile puts back. */
const RESET_SECTIONS: readonly WatchTileSettingsSection[] = ["icon", "text", "state", "border", "background"];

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

/** Whether Reset tile would change how the tile looks: one of its sections
 * reads as changed, or the Arrangement holds an arrangement. */
export function watchTileResettable(host: TileSettingsHost): boolean {
  const sections = tileInspectorSections(host);
  if (tileArrangeShown(host) && watchTileArrange(host.tile) !== undefined) return true;
  return RESET_SECTIONS.some((s) => sections.includes(s) && watchTileSectionChanged(host, s));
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
function renderGlowPart(host: TileSettingsHost): TemplateResult {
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
function renderIconGlow(host: TileSettingsHost): TemplateResult {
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
  return html`${checkRow(GLOW_SWITCH_LABEL, glows(glow), mixed(glows), (on) => commit(host, "glowMode", modeEdit(on ? "auto" : "off")))}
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
    page: pageColors(host),
    chip: true,
    chipDefault: "#FFFFFF",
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
    page: pageColors(host),
    chip: true,
    ...(defaultColor === undefined ? {} : { chipDefault: defaultColor }),
    color: differ ? undefined : color,
    swatches,
    swatchesLabel: `${watchThemeDisplayName(theme)} colors`,
    pickSwatch: (v) => write(v),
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
  const hard = somePicked(host, () => iconColorHardToSee(watchTileIconSettings(host.tile).glyphColor, watchTileIconSettings(host.tile).color ?? kindDefaults(host).color));
  return html`${colorPickerView({
    page: pageColors(host),
    chip: true,
    chipDefault: "#FFFFFF",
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
    ${hard
      // Icon shadow is its own row under Size and shadow, in the same card.
      ? html`<div class="ts-ic-foot"><span class="ts-ic-warn" role="status">${s.iconShadow ? ICON_COLOR_HARD_TO_SEE_NOTE : ICON_COLOR_HARD_TO_SEE_SHADOW_NOTE}</span></div>`
      : nothing}
    <div class="hint ts-under">${ICON_COLOR_NOTE}</div>`;
}

function renderIconSize(host: TileSettingsHost): TemplateResult {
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
  return html`${typingField(host, "iconSize", html`<div class="ts-with-link">
      ${numberField("Icon size", shown, set, { step: 1, min: WATCH_ICON_SIZE_RANGE.min, max: top, optional: true, placeholder: mixed ? MIXED_WORD : "Auto", unit: "pt", rawTyping: true })}
      ${!somePicked(host, () => watchTileIconSettings(host.tile).iconSize !== undefined) ? nothing : linkButton("Auto", `Let the ${hostDeviceNoun(host)} size the icon to the tile`, () => commit(host, "iconSize", (d) => setWatchTileIconSize(d, host.pageId, host.tileId, null)))}
    </div>`, s.iconSize)}
    <div class="hint ts-under">${oneLook(host) ? oneLookIconSizeHint(top) : watchIconSizeHint(s.iconSizeMax)}</div>`;
}

export function reasonOf(reason: string | undefined): { reason?: string } {
  return reason === undefined ? {} : { reason };
}

// ── text ─────────────────────────────────────────────────────────────────

function renderText(host: TileSettingsHost): TemplateResult {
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
  const show = ownShowName ? nothing : checkRow("Show name", t.showLabel, mixed((s) => s.showLabel), (on) => commit(host, "showLabel", (d) => setWatchTileShowLabel(d, host.pageId, host.tileId, on)));
  if (everyPicked(host, () => !watchTileLabelDrawn(host.tile))) return html`${show}<div class="hint keep ts-gone">${LABEL_HIDDEN_NOTE}</div>`;
  return html`
    ${show}
    ${aaField(host, "Weight", watchFontWeightMenu(t.fontWeight), weightStyle, mixed((s) => s.fontWeight),
      (v) => (d) => setWatchTileFontWeight(d, host.pageId, host.tileId, v), "fontWeight")}
    ${oneLook(host) ? html`<div class="hint ts-under">${ONE_LOOK_WEIGHT_NOTE}</div>` : nothing}
    ${aaField(host, "Design", watchFontDesignMenu(t.fontDesign), designStyle, mixed((s) => s.fontDesign),
      (v) => (d) => setWatchTileFontDesign(d, host.pageId, host.tileId, v), "fontDesign")}
    ${colorPickerView({
    page: pageColors(host),
    chip: true,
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
    })}
    ${typingField(host, "fontSize", html`<div class="ts-with-link">
      ${numberField("Font size", fontSize, setFontSize, { step: 1, min: WATCH_FONT_SIZE_RANGE.min, max: WATCH_FONT_SIZE_RANGE.max, optional: true, placeholder: sizeMixed ? MIXED_WORD : "Auto", unit: "pt", rawTyping: true })}
      ${!somePicked(host, () => watchTileTextSettings(host.tile).fontSize !== undefined) ? nothing : linkButton("Auto", `Let the ${hostDeviceNoun(host)} size the label to the tile`, () => commit(host, "fontSize", (d) => setWatchTileFontSize(d, host.pageId, host.tileId, null)))}
    </div>`, t.fontSize)}
    <div class="hint ts-under">${oneLook(host)
      ? oneLookFontSizeHint(WATCH_FONT_SIZE_RANGE.min, WATCH_FONT_SIZE_RANGE.max)
      : `Leave empty for Auto, sized to the tile's width, or pick ${WATCH_FONT_SIZE_RANGE.min} to ${WATCH_FONT_SIZE_RANGE.max} pt.`}</div>
    ${checkRow("Name shadow", t.textShadow, mixed((s) => s.textShadow), (on) => commit(host, "textShadow", (d) => setWatchTileTextShadow(d, host.pageId, host.tileId, on)))}
    ${oneLook(host) ? html`<div class="hint ts-under">${oneLookTextShadowNote()}</div>` : nothing}`;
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

/** What a Weight or Design button says: "Aa", drawn in its own weight or
 * design, so the row shows each choice rather than naming it and Weight and
 * Design fit on one line. The full name is its tooltip and what a screen
 * reader says (Jesse's compact editor, 2026-11-30). */
export const AA_SAMPLE = "Aa";

/** A label's Weight or Design as one segmented row that never wraps, each
 * button an "Aa" in its own weight or design (`style`); a stored value the
 * panel does not offer keeps the menu, which shows it. */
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
    value: o.value, label: o.label, style: style(o.value), short: AA_SAMPLE,
  })), pick, { mixed, trial: tileTrial(host, `Label ${label.toLowerCase()}`, edit) });
}

// ── action ───────────────────────────────────────────────────────────────

function renderSingleTap(host: TileSettingsHost): TemplateResult | typeof nothing {
  const tap = watchSingleTapMenu(host.tile);
  return tap === undefined ? nothing
    : menuField("Single tap", tap, (v) =>
        commit(host, "singleTap", (d) => setWatchTileSingleTap(d, host.pageId, host.tileId, v === WATCH_DEFAULT_CHOICE ? null : v)));
}

/** The Tap section's rows; the tile inspector has the single tap in its top
 * card (`withTap` false). */
function renderAction(host: TileSettingsHost, withTap = true): TemplateResult {
  const tile = host.tile;
  const a = watchTileActionSettings(tile);
  const ask = html`
    ${checkField("Ask before running", a.askBeforeRunning.value, (on) =>
      commit(host, "askBeforeRunning", (d) => setWatchTileAskBeforeRunning(d, host.pageId, host.tileId, on)))}
    <div class="hint ts-under">${watchAskBeforeRunningNote(tile)}
      ${a.askBeforeRunning.stored === undefined
        ? nothing
        : linkButton("Reset", "Remove this tile's own setting", () =>
            commit(host, "askBeforeRunning", (d) => setWatchTileAskBeforeRunning(d, host.pageId, host.tileId, null)))}</div>`;
  // A rule's style holds the confirmation and no other action key.
  if (host.domainStyle === true) return ask;
  const slides = watchHoldSlideMenus(tile, host.catalog, hostDevice(host));
  return html`
    ${withTap ? renderSingleTap(host) : nothing}
    ${slides === undefined ? nothing : renderHoldSlide(host, slides)}
    ${ask}
    ${a.skipConditions.shown
      ? html`<div class="ts-stack">${segField<WatchSkipChoice>("Skip conditions", watchSkipChoice(a.skipConditions.value), WATCH_SKIP_CHOICES as [WatchSkipChoice, string][], (v) =>
          commit(host, "skipConditions", (d) => setWatchTileSkipConditions(d, host.pageId, host.tileId, watchSkipValue(v))))}</div>
          <div class="hint">Skip runs the automation's actions without checking its conditions first. Default follows ${settingPointer("automationTriggerSkipConditions", hostDeviceNoun(host))}, which skips them unless it is turned off.</div>`
      : nothing}`;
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
    <div class="ts-stack">${segField<WatchShowTileMode>("Show tile", mode, SHOW_TILE_CHOICES, (v) => pick(v), { titles: SHOW_TILE_TITLES })}</div>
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
  // The tile in the middle is the tap: it says what a tap does, and a press
  // on it goes to the Tap row above the pad, where it is set.
  const tap = host.domainStyle === true || watchSingleTapMenu(tile) === undefined ? undefined : watchSingleTapSettings(tile).resolvedLabel;
  if (tap === undefined) return html`<div class="ts-pad-tile" aria-hidden="true" style=${`--pad-ground:${ground}`}><span>${name}</span></div>`;
  const go = (e: Event) => {
    const row = (e.currentTarget as HTMLElement).closest(".ts-grp")?.querySelector<HTMLElement>(`.ts-sec[data-part="tap"]`);
    if (row === null || row === undefined) return;
    row.scrollIntoView({ block: "nearest", behavior: "smooth" });
    row.querySelector<HTMLElement>("select, button")?.focus({ preventScroll: true });
  };
  return html`<button type="button" class="ts-pad-tile ts-pad-tap" style=${`--pad-ground:${ground}`} title="Set what a tap does"
    aria-label=${`Tap: ${tap}. Set what a tap does`} @click=${go}><span>${name}</span><small>Tap: ${tap}</small></button>`;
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
    page: pageColors(host),
    chip: true,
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

/** The solid colors the tiles of the page use (`watchPageColors`), which
 * every color picker of the tile settings offers first. */
function pageColors(host: TileSettingsHost): string[] {
  const items = host.page?.items;
  return watchPageColors(Array.isArray(items) ? items : undefined);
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
    page: pageColors(host),
    chip: true,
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

/** The State task's cards a part draws: the bar card for Bar, every other
 * card for State (the state words and numbers), each with the rows a rule's
 * style keeps. */
function stateCardsOf(host: TileSettingsHost, which: "bar" | "rest" | "all"): WatchTileStateCard[] {
  const domain = host.domainStyle === true;
  return watchTileStateCards(host.tile, { oneLook: oneLook(host) })
    .filter((card) => which === "all" || (card.id === "bar") === (which === "bar"))
    .map((card) => (domain ? { ...card, rows: card.rows.filter((row) => !NO_DOMAIN_STATE_ROWS.has(row.key)) } : card))
    .filter((card) => !domain || card.rows.length > 0);
}

/** The State task's keys Bar owns (the brightness bar's), or every other. */
function stateKeys(which: "bar" | "rest"): string[] {
  return Object.keys(watchStylingReset("state")).filter((key) => key.startsWith("stateBar") === (which === "bar"));
}

/** Whether the tile holds a value of its own among `keys` of the State task:
 * a rule's style when it holds any, a tile when its rows read other than
 * after their reset. */
function stateKeysChanged(host: TileSettingsHost, keys: readonly string[]): boolean {
  const tile = host.tile;
  if (!keys.some((key) => Object.hasOwn(tile, key))) return false;
  if (host.domainStyle === true) return true;
  const read = (t: WatchPageTile) => watchTileStateCards(t).flatMap((c) => c.rows).filter((r) => keys.includes(r.key)).map((r) => [r.key, r.value]);
  const reset = watchTileIn(stateKeysReset(host, keys)(host.document), host.pageId, host.tileId);
  return reset === undefined || JSON.stringify(read(tile)) !== JSON.stringify(read(reset));
}

/** Puts `keys` of the State task back as the task's own Reset does (a rule's
 * style removes them). */
function stateKeysReset(host: TileSettingsHost, keys: readonly string[]): (d: WatchPagesDocument) => WatchPagesDocument {
  const { pageId, tileId } = host;
  const resets = watchStylingReset("state");
  const clear = host.domainStyle === true;
  return (d) => editTile(d, pageId, tileId, (tile) => keys.reduce((t, key) => {
    const value = resets[key];
    return clear || value === null || value === undefined ? withoutKey(t, key) : { ...t, [key]: structuredClone(value) };
  }, tile));
}

function renderState(host: TileSettingsHost, which: "bar" | "rest" | "all" = "all"): TemplateResult {
  const look = oneLook(host);
  const kind = tileKind(tileEntityId(host.tile));
  const cards = stateCardsOf(host, which);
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

// ── styling: State Icons and Colors ──────────────────────────────────────

interface StateEditing {
  state: string;
  /** The state's icon, tile color or icon color picker. */
  what: "icon" | "color" | "glyph";
}

function stateEditKey(host: TileSettingsHost): string {
  return `${KEY}:stateEdit:${host.tileId.toUpperCase()}`;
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
      return html`<div class="ts-state-row ${row.overridden ? "own" : ""} ${look ? "ol" : ""}" data-state=${row.key}>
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

function renderStateColorPicker(host: TileSettingsHost, state: string, color: string | undefined): TemplateResult {
  const setting = `stateColor:${state}`;
  const theme = watchPageSwatchTheme(host.page);
  const write = (value: string | null, typing = false) =>
    commit(host, setting, (d) => setWatchTileStateColor(d, host.pageId, host.tileId, state, value), { typing });
  const custom = (value: string | undefined) => {
    const reason = watchColorRefusal(value, hostDevice(host));
    if (reason !== undefined || value === undefined) return commit(host, setting, (d) => d, { reason: reason ?? "Pick a color." });
    write(value, true);
  };
  return html`<div class="ts-nested">
    ${colorPickerView({
    page: pageColors(host),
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
function renderStateGlyphColorPicker(host: TileSettingsHost, state: string, color: string | undefined, fill: string | undefined): TemplateResult {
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
  return html`<div class="ts-nested">
    ${colorPickerView({
    page: pageColors(host),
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
      picture: neutralPicture(host, setWatchTileBorderStyle, BORDER_PICTURE), size: "mini", read: BORDER_READ.style, tryName: "Border style",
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

function renderBackground(host: TileSettingsHost): TemplateResult {
  const g = watchTileBackgroundSettings(host.tile);
  const reset = (key: string) => resetValue("background", key);
  // One chip that shows the pattern in use; the patterns open beside it.
  const patternMixed = pickedMixed(host, BACKGROUND_READ.pattern);
  const patternWords = patternMixed ? MIXED_WORD : (watchStylingChoices("backgroundPattern").find((c) => c.value === g.pattern)?.label ?? g.pattern);
  return html`
    ${popChip({
      label: "Pattern",
      face: html`<i class="ts-pchip-sw ts-pchip-pic" aria-hidden="true">${patternMixed ? nothing : patternSwatch(g.pattern, PATTERN_GROUND)}</i>`,
      words: patternWords,
      body: enumRow(host, "pattern", "Pattern", "backgroundPattern", g.pattern, setWatchTilePattern, {
        picture: (v) => patternSwatch(v, PATTERN_GROUND), size: "swatch", read: BACKGROUND_READ.pattern, tryName: "Pattern",
      }),
      onClose: () => endTileTry(host),
      className: "ts-pattern-chip",
    })}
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
    ${tileKind(tileEntityId(host.tile)) === "spacer" ? resetRow(host, "background", "Background") : renderEffect(host, g, reset)}`;
}

function renderEffect(host: TileSettingsHost, g: ReturnType<typeof watchTileBackgroundSettings>, reset: (key: string) => unknown): TemplateResult {
  return html`
    ${tryEnumRow(host, "effect", "Effect", "tileAnimation", g.effect, setWatchTileEffect, BACKGROUND_READ.effect, "Effect")}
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
  @container insp (min-width: 620px) {
    .ts-arr-work { grid-template-columns: minmax(0, 1.25fr) minmax(250px, 1fr); }
    .ts-arr-side { grid-column: 1 / -1; }
  }
  @container insp (min-width: 980px) {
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
  .ts-insp { gap: 12px; min-width: 0; }
  .ts-top {
    display: flex; flex-direction: column; gap: 12px; min-width: 0; padding: 14px 16px;
    border: 1px solid var(--wa-line-strong); box-shadow: var(--wa-shadow-card, none); border-radius: 16px; background: var(--wa-card);
    --ts-top-lab: 104px; --ts-blue: var(--wa-hue-blue, #4c8dff); --wa-lab: 0px;
  }
  .ts-top-row { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px 20px; min-width: 0; }
  @container insp (min-width: 760px) { .ts-top-two { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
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
  /* Icon color's foot: the hard to see warning. */
  .ts-ic-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; padding: 2px 0 4px; }
  .ts-ic-shadow { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; color: var(--wa-ink); cursor: pointer; white-space: nowrap; }
  .ts-ic-warn { flex: 1 1 220px; font-size: 12px; line-height: 1.35; color: var(--wa-amber, #e0a33a); }
  .ts-top .ts-top-part[data-part="icon"] { grid-template-columns: var(--ts-top-lab) auto; }
  .ts-top-look.has-photo .ts-top-part[data-part="icon"] { grid-template-columns: var(--ts-top-lab) minmax(0, 1fr); }
  @container insp (min-width: 760px) { .ts-top .ts-top-part[data-part="tap"] { grid-template-columns: auto minmax(0, 1fr); } }
  .ts-top-lab { display: flex; align-items: center; gap: 6px; min-height: 36px; font-size: 14px; font-weight: 500; color: var(--wa-ink); white-space: nowrap; }
  button.ts-dot-btn { padding: 0; border: 0; cursor: pointer; }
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
  /* The Solid or Gradient switch leads the swatch row, a hairline after it. */
  .ts-color-form { flex: none; }
  .ts-color-form .field { display: block; min-height: 0; padding: 0; }
  .ts-color-form .field > span:first-child { display: none; }
  .ts-color-form .seg.wide { width: auto; flex-wrap: nowrap; }
  .ts-color-form .seg.wide button { flex: none; padding: 0 10px; }
  .ts-color-rule { flex: none; width: 1px; height: 20px; margin: 0 3px; background: var(--wa-line-strong); }
  /* The page's own colors sit in the swatch row as its first swatches; the
     group is only for a screen reader. */
  .ts-page-sw { display: contents; }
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
  @container insp (min-width: 980px) {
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

  /* The cards under it: as many columns of at least 540px as the
     inspector's width holds, each card whole, in reading order (down the
     first column, then the next), and the inspector scrolls as one. 540px
     keeps every row's title and its segmented choices whole. */
  .ts-groups {
    columns: 540px; column-gap: 12px; min-width: 0;
    --ts-gap: 10px; --ts-lab: 104px; --ts-blue: var(--wa-hue-blue, #4c8dff);
  }
  /* A template tile: the code needs the room. The other cards stand in one
     column and What it does takes the rest, down the whole height. */
  @container insp (min-width: 900px) {
    .ts-groups:has(wa-template-editor) {
      columns: auto; display: grid; grid-template-columns: minmax(300px, 360px) minmax(0, 1fr); column-gap: 12px;
      grid-template-rows: repeat(7, auto) 1fr; align-items: start;
    }
    .ts-groups:has(wa-template-editor) > .ts-grp { grid-column: 1; }
    .ts-groups:has(wa-template-editor) > .ts-grp[data-group="does"] { grid-column: 2; grid-row: 1 / -1; }
  }
  /* Each group has a mark of its own hue, kept clear of the blue that marks
     what changed: amber, pink, green, violet, orange, red and teal. */
  .ts-grp { --ts-hue: 150, 150, 160; display: block; min-width: 0; margin: 0 0 12px; break-inside: avoid; border: 1px solid var(--wa-line); box-shadow: var(--wa-shadow-card, none); border-radius: 16px; background: var(--wa-card); }
  :is(.ts-grp, .ts-jump-b)[data-group="does"] { --ts-hue: 240, 162, 59; }
  :is(.ts-grp, .ts-jump-b)[data-group="icon"] { --ts-hue: 232, 197, 71; }
  :is(.ts-grp, .ts-jump-b)[data-group="color"] { --ts-hue: 236, 122, 147; }
  :is(.ts-grp, .ts-jump-b)[data-group="text"] { --ts-hue: 76, 195, 138; }
  :is(.ts-grp, .ts-jump-b)[data-group="bar"] { --ts-hue: 240, 118, 106; }
  :is(.ts-grp, .ts-jump-b)[data-group="states"] { --ts-hue: 167, 139, 250; }
  :is(.ts-grp, .ts-jump-b)[data-group="where"] { --ts-hue: 72, 206, 190; }
  /* A card the jump bar just sent the eye to lights for a moment. */
  .ts-grp { scroll-margin-top: 52px; }
  .ts-grp.ts-lit { animation: ts-lit 1.4s ease-out 1; }
  @keyframes ts-lit { 30% { box-shadow: 0 0 0 3px rgba(var(--ts-hue), .45); } }
  @media (prefers-reduced-motion: reduce) { .ts-grp.ts-lit { animation: none; } }
  /* The jump bar: one link per card, held at the top of the inspector while
     it scrolls, on the inspector's own ground so the cards pass under it. */
  .ts-jump-w { position: sticky; top: 0; z-index: 6; min-width: 0; margin: 0 0 -2px; background: var(--wa-bg); border-bottom: 1px solid var(--wa-line); }
  .ts-jump-w:not(:has(> .ts-jump)) { border-bottom: 0; }
  .ts-jump {
    display: flex; gap: 2px; min-width: 0; padding: 4px 0;
    overflow-x: auto; scrollbar-width: none;
  }
  .ts-jump::-webkit-scrollbar { display: none; }
  button.ts-jump-b {
    --ts-hue: 150, 150, 160;
    flex: none; display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 10px; border: 0; border-radius: 8px;
    background: none; cursor: pointer; font: inherit; font-size: 12.5px; color: var(--wa-muted); white-space: nowrap;
  }
  button.ts-jump-b > i { display: block; width: 3px; height: 12px; border-radius: 2px; background: rgb(var(--ts-hue)); }
  button.ts-jump-b:hover { color: var(--wa-ink); background: color-mix(in srgb, var(--wa-ink) 5%, transparent); }
  button.ts-jump-b:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .ts-jump-dot { display: block; width: 6px; height: 6px; border-radius: 50%; background: var(--ts-blue, #4c8dff); }
  /* Icon in its card: the Icon or Photo switch, then one small box whose
     list drops open over the cards; the photos on a row of their own. */
  .ts-groups .ts-sec[data-part="icon"] fieldset.ts-body { display: flex; flex-direction: row; flex-wrap: wrap; align-items: center; gap: 8px; }
  .ts-groups .ts-sec[data-part="icon"] fieldset.ts-body > .field:not(.pc-field) { display: block; min-height: 0; padding: 0; }
  .ts-groups .ts-sec[data-part="icon"] fieldset.ts-body > .field > span:first-child, .ts-groups .ts-top-src .field > span:first-child { display: none; }
  .ts-groups .ts-top-src .seg.wide { width: auto; flex-wrap: nowrap; }
  .ts-groups .ts-top-src .seg.wide button { flex: none; padding: 0 10px; }
  .ts-groups .ts-sec[data-part="icon"] .sym-field { position: relative; display: block; flex: none; padding: 0; }
  .ts-groups .ts-sec[data-part="icon"] .sym-field .sym-now-name { display: none; }
  .ts-groups .ts-sec[data-part="icon"] .sym-field > .sym-menu { position: absolute; top: calc(100% + 4px); left: 0; z-index: 30; width: min(400px, 80vw); margin: 0; }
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
  .ts-kind > .ts-sec { padding: 2px 0 10px; border-bottom: 0; }
  .ts-kind > .ts-sec + .ts-sec { padding-top: 10px; border-top: 1px solid var(--wa-line); }
  .ts-kind > :not(.ts-sec-h):not(.ts-sec) { margin: 2px 0 10px; }
  .ts-dot { display: block; flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--ts-blue); }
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
  .ts-groups .pc-field:not(.pc-size-swatch):not(.pc-size-map) .pc-pic { display: none; }
  .ts-groups .pc-field:not(.pc-size-swatch):not(.pc-size-map) .pc-group {
    flex-wrap: nowrap; gap: 1px; padding: 1px; border: 1px solid var(--wa-line); border-radius: 7px;
  }
  .ts-groups .pc-field:not(.pc-size-swatch):not(.pc-size-map) .pc-opt {
    flex: 1 1 auto; justify-content: center; min-width: 0; min-height: 21px; padding: 0 6px; border: 0; border-radius: 5px; background: none;
  }
  .ts-groups .pc-field:not(.pc-size-swatch):not(.pc-size-map) .pc-opt.on { background: var(--wa-seg-on); box-shadow: var(--wa-seg-shadow); }
  .ts-groups .pc-field:not(.pc-size-swatch):not(.pc-size-map) .pc-label { font-size: 12px; font-weight: 400; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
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
  button.ts-pad-tap { flex-direction: column; gap: 2px; border: 0; cursor: pointer; font: inherit; font-size: 10.5px; font-weight: 600; width: 120px; height: 62px; }
  button.ts-pad-tap > small { display: block; max-width: 100%; font-size: 10px; font-weight: 500; opacity: .9; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  button.ts-pad-tap:hover { box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .08), 0 0 0 2px var(--ts-blue, #4c8dff); }
  button.ts-pad-tap:focus-visible { outline: none; box-shadow: var(--wa-ring); }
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

  /* ── Compact cards (Jesse's compact editor, 2026-11-30; the mock is
     docs/tile-editor-compact-mocks-2026-11 in the app repo). Every option
     still shows; short ones share a line. ── */

  /* A part's rows flow as a wrapping line: a plain row takes the whole
     width as before, a short one only its own, so a switch, a size box, a
     slider, a color or pattern chip and Weight and Design sit two or three
     to a line. The Icon part keeps its own row. */
  .ts-groups .ts-sec:not([data-part="icon"]) :is(fieldset.ts-body, fieldset.ts-body > .ts-group) {
    display: flex; flex-direction: row; flex-wrap: wrap; align-items: center; column-gap: 16px; row-gap: 3px;
  }
  .ts-groups .ts-sec:not([data-part="icon"]) :is(fieldset.ts-body, fieldset.ts-body > .ts-group) > * { flex: 1 1 100%; min-width: 0; }
  .ts-groups .ts-sec:not([data-part="icon"]) :is(fieldset.ts-body, fieldset.ts-body > .ts-group) > :is(
    .field.check, .ts-pchip-f, .ts-typing:has(> .ts-with-link), .ts-typing:has(> .field.slider),
    .ts-mixed-f:has(.field.slider), .pc-seg-field, .field.seg-field, .pc-field:not(.pc-size-swatch):not(.pc-size-map),
    .field.pc-menu-field, .ts-off:has(> .field.check)
  ) { flex: 0 1 auto; max-width: 100%; }
  /* A short choice keeps its title in front and its buttons only as wide
     as their words. */
  .ts-groups :is(fieldset.ts-body, .ts-group) > :is(.field.seg-field, .pc-seg-field, .pc-field:not(.pc-size-swatch):not(.pc-size-map)) {
    display: inline-flex; flex-direction: row; align-items: center; gap: 8px; min-height: 27px; padding: 0;
  }
  .ts-groups :is(fieldset.ts-body, .ts-group) > :is(.field.seg-field, .pc-seg-field, .pc-field:not(.pc-size-swatch):not(.pc-size-map)) > span:first-child { white-space: nowrap; padding-top: 0; }
  .ts-groups :is(fieldset.ts-body, .ts-group) > .field.seg-field > .seg.wide { width: auto; flex-wrap: nowrap; }
  .ts-groups :is(fieldset.ts-body, .ts-group) > .field.seg-field > .seg.wide > button { flex: none; padding: 0 10px; }
  .ts-groups :is(fieldset.ts-body, .ts-group) > .pc-field:not(.pc-size-swatch):not(.pc-size-map) .pc-opt { flex: none; padding: 0 9px; }

  /* A switch is a pill that says its own name, lit while on. */
  .ts-groups :is(fieldset.ts-body, .ts-group, .ts-off) > .field.check {
    display: inline-flex; flex-direction: row-reverse; justify-content: flex-end; align-items: center; gap: 6px;
    height: 24px; min-height: 24px; padding: 0 10px 0 8px; border: 1px solid var(--wa-line-strong); border-radius: 999px;
    background: var(--wa-field); cursor: pointer; user-select: none;
  }
  .ts-groups :is(fieldset.ts-body, .ts-group, .ts-off) > .field.check > span { font-size: 12px; color: var(--wa-muted); white-space: nowrap; }
  .ts-groups :is(fieldset.ts-body, .ts-group, .ts-off) > .field.check > input[type=checkbox] {
    width: 8px; height: 8px; border-radius: 50%; background: transparent; box-shadow: inset 0 0 0 1.5px var(--wa-muted);
  }
  .ts-groups :is(fieldset.ts-body, .ts-group, .ts-off) > .field.check > input[type=checkbox]::after { display: none; }
  .ts-groups :is(fieldset.ts-body, .ts-group, .ts-off) > .field.check > input[type=checkbox]:checked { background: var(--wa-ink); box-shadow: none; }
  .ts-groups :is(fieldset.ts-body, .ts-group, .ts-off) > .field.check > input[type=checkbox]:indeterminate { background: linear-gradient(90deg, var(--wa-ink) 50%, transparent 50%); }
  .ts-groups :is(fieldset.ts-body, .ts-group, .ts-off) > .field.check:has(> input:checked) { background: var(--wa-seg-on); border-color: color-mix(in srgb, var(--wa-ink) 30%, var(--wa-line-strong)); box-shadow: var(--wa-seg-shadow, none); }
  .ts-groups :is(fieldset.ts-body, .ts-group, .ts-off) > .field.check:has(> input:checked) > span { color: var(--wa-ink); }
  .ts-groups :is(fieldset.ts-body, .ts-group, .ts-off) > .field.check:hover { border-color: color-mix(in srgb, var(--wa-ink) 40%, var(--wa-line-strong)); }
  .ts-groups :is(fieldset.ts-body, .ts-group, .ts-off) > .field.check:has(> input:focus-visible) { box-shadow: var(--wa-ring); }
  .ts-groups :is(fieldset.ts-body, .ts-group, .ts-off) > .field.check > input[type=checkbox]:focus-visible { box-shadow: inset 0 0 0 1.5px var(--wa-muted); }
  .ts-groups :is(fieldset.ts-body, .ts-group, .ts-off) > .field.check:has(> input:disabled) { opacity: .55; cursor: default; }

  /* A size box: its title, a small box with Auto, and Auto's link. */
  .ts-groups :is(fieldset.ts-body, .ts-group) > .ts-typing > .ts-with-link { gap: 6px; }
  .ts-groups :is(fieldset.ts-body, .ts-group) > .ts-typing > .ts-with-link > .field.num { display: inline-flex; align-items: center; gap: 8px; flex: none; min-height: 25px; }
  .ts-groups :is(fieldset.ts-body, .ts-group) > .ts-typing > .ts-with-link > .field.num > span { white-space: nowrap; }
  .ts-groups :is(fieldset.ts-body, .ts-group) > .ts-typing > .ts-with-link > .field.num > .num-box { width: 92px; flex: none; }

  /* A slider: its title, a short track and the number, on one line. */
  .ts-groups :is(fieldset.ts-body, .ts-group) > :is(.ts-typing, .ts-mixed-f) .field.slider { display: inline-flex; align-items: center; gap: 8px; min-height: 25px; }
  .ts-groups :is(fieldset.ts-body, .ts-group) > :is(.ts-typing, .ts-mixed-f) .field.slider > span { white-space: nowrap; }
  .ts-groups :is(fieldset.ts-body, .ts-group) > :is(.ts-typing, .ts-mixed-f) .field.slider input[type=range] { flex: none; width: 76px; min-width: 0; }
  .ts-groups :is(fieldset.ts-body, .ts-group) > :is(.ts-typing, .ts-mixed-f) .field.slider .slider-row > :is(.num-box, input[type=number]) { width: 62px; }

  /* Weight and Design: each an "Aa" row with its title in front. */
  .ts-groups :is(fieldset.ts-body, .ts-group) > .pc-seg-field:has(.pc-seg-w) { display: inline-flex; align-items: center; gap: 8px; }
  .ts-groups :is(fieldset.ts-body, .ts-group) > .pc-seg-field:has(.pc-seg-w) > span:first-child { white-space: nowrap; }
  .ts-groups :is(fieldset.ts-body, .ts-group) > .pc-seg-field:has(.pc-seg-w) .pc-opt.pc-seg-opt { flex: none; padding: 0 7px; font-size: 13px; }

  /* A chip that stands for a row of choices (\`popChip\`): its title, the
     color or pattern in use and its name; the choices open beside it. */
  .ts-pchip-f { min-width: 0; }
  .ts-pchip-f.field { display: inline-flex; align-items: center; gap: 8px; min-height: 27px; }
  .ts-pchip-f.field > span:first-child { white-space: nowrap; }
  .ts-pchip-w { display: inline-flex; min-width: 0; max-width: 100%; }
  button.ts-pchip {
    display: inline-flex; align-items: center; gap: 6px; min-width: 0; max-width: 100%; height: 26px; padding: 0 8px 0 3px;
    border: 1px solid var(--wa-line-strong); border-radius: 8px; background: var(--wa-field); color: var(--wa-ink);
    cursor: pointer; font: inherit; font-size: 12px;
  }
  button.ts-pchip:hover, button.ts-pchip.open { border-color: color-mix(in srgb, var(--wa-ink) 45%, var(--wa-line-strong)); background: var(--wa-hover, var(--wa-field)); }
  button.ts-pchip:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  fieldset:disabled button.ts-pchip { opacity: .55; cursor: default; }
  .ts-pchip-sw {
    display: block; flex: none; width: 19px; height: 19px; border-radius: 5px; overflow: hidden;
    background: var(--sw, transparent); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .16), 0 0 0 1px rgba(0, 0, 0, .12);
  }
  .ts-pchip-sw.none { background: repeating-linear-gradient(135deg, transparent 0 3px, var(--wa-line-strong) 3px 4px); }
  .ts-pchip-pic > .pc-swatch { display: block; width: 100%; height: 100%; border-radius: 0; }
  .ts-pchip-t { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-variant-numeric: tabular-nums; color: var(--wa-soft, var(--wa-ink)); }
  .ts-pchip-cv { display: block; flex: none; width: 6px; height: 6px; margin: 0 2px 3px 1px; border-right: 1.5px solid var(--wa-muted); border-bottom: 1.5px solid var(--wa-muted); transform: rotate(45deg); }

  /* The pop-out: over everything, under its chip. */
  .ts-pop {
    position: fixed; inset: auto; margin: 0; z-index: 60; box-sizing: border-box; width: max-content;
    max-width: min(440px, calc(100vw - 16px)); max-height: min(72vh, 600px); overflow: auto; padding: 10px 12px;
    border: 1px solid var(--wa-frame, var(--wa-line-strong)); border-radius: 13px; background: var(--wa-panel, var(--wa-card));
    color: var(--wa-ink); box-shadow: 0 18px 50px rgba(0, 0, 0, .45);
  }
  .ts-pop:not(.ts-open) { display: none; }
  .ts-pop .ts-swatch-row { margin: 0; padding: 0; }
  .ts-pop .ts-swatches { gap: 6px; max-width: 400px; }
  .ts-groups .ts-pop .ts-swatch, .ts-pop .ts-swatch { width: 20px; height: 20px; }
  .ts-pop > .field.seg-field { margin-bottom: 8px; }
  /* The quick view: Default, Tile color and the page's own colors. */
  .ts-pop.quick :is(.ts-swatches > .ts-swatch, .ts-color-form, .ts-color-rule, .ts-custom, .field.seg-field) { display: none; }
  .ts-pop.quick .ts-swatches { flex-wrap: nowrap; }
  button.ts-pop-more { display: none; }
  .ts-pop.quick button.ts-pop-more {
    display: block; margin: 8px 0 0 auto; padding: 3px 8px; border: 0; border-radius: 7px; background: none;
    cursor: pointer; font: inherit; font-size: 12px; color: var(--wa-muted);
  }
  .ts-pop.quick button.ts-pop-more:hover { color: var(--wa-ink); background: color-mix(in srgb, var(--wa-ink) 6%, transparent); }
  /* A pattern pop-out: big squares, the row's title left out. */
  .ts-pop .pc-field { display: block; }
  .ts-pop .pc-field > span:first-child { display: none; }
  .ts-groups .ts-pop .pc-size-swatch .pc-group { display: grid; grid-template-columns: repeat(6, 44px); gap: 6px; }
  .ts-groups .ts-pop .pc-size-swatch .pc-pic { width: 44px; height: 32px; border-radius: 7px; }

  /* Help in one line for every card, under the jump bar, which stays in
     view: while Help is on, the row under the pointer says its help there.
     The hints under the rows stay hidden but for warnings and those with a
     control of their own; a greyed switch's reason is its tooltip. */
  .ts-hintline { display: none; }
  .insp-body[data-help="on"] .ts-jump-w > .ts-hintline {
    display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden;
    box-sizing: border-box; height: calc(2 * 1.4em + 10px); margin: 2px 0 6px; padding: 5px 10px; border-radius: 8px;
    background: color-mix(in srgb, var(--wa-ink) 4%, transparent);
    font-size: 11.5px; line-height: 1.4; color: var(--wa-muted); font-style: normal;
  }
  .ts-hintline > b { font-weight: 600; color: var(--wa-ink); }
  .insp-body[data-help="on"] .ts-grp { scroll-margin-top: 96px; }
  .insp-body[data-help="on"] .ts-groups .hint:not(.warn):not(.err):not(.keep):not([role="status"]):not(:has(button, a, input, select)) { display: none; }
  .ts-groups .ts-off:has(> .field.check) + .hint { display: none; }
  .ts-groups :is(fieldset.ts-body, .ts-group) > .ts-off:has(> .field.check) { flex: 0 1 auto; display: inline-flex; padding: 0; border: 0; margin: 0; min-width: 0; }

  /* A short part's title in a column beside its rows (\`SIDE_TITLE_PARTS\`),
     its dot beside it and Reset at the end of its first line. */
  .ts-groups .ts-sec[data-layout="side"] {
    position: relative; display: grid; grid-template-columns: var(--ts-side, 104px) minmax(0, 1fr); column-gap: 10px; align-items: start; padding: 4px 12px 5px;
  }
  .ts-groups .ts-sec[data-layout="side"] > .ts-sec-h { grid-column: 1; min-height: 27px; margin: 0; gap: 6px; }
  .ts-groups .ts-sec[data-layout="side"] > .ts-sec-h h4 { white-space: normal; line-height: 1.2; }
  .ts-groups .ts-sec[data-layout="side"] > .sec-b { grid-column: 2; min-width: 0; }
  .ts-groups .ts-sec[data-layout="side"] > .ts-sec-h button.ts-sec-reset { position: absolute; top: 6px; right: 8px; }
  .ts-groups .ts-sec[data-layout="side"]:has(> .ts-sec-h button.ts-sec-reset) > .sec-b { padding-right: 44px; }
  .ts-groups .ts-sec[data-layout="side"] > .ts-sec-h .ts-dev-tag { margin: 0; }
  .ts-groups .ts-sec[data-layout="side"]:hover { background: color-mix(in srgb, var(--wa-ink) 2%, transparent); }

  /* A menu that picks one short name (Effect) is only as wide as its names. */
  .ts-groups :is(fieldset.ts-body, .ts-group) > .field.pc-menu-field { flex: 0 1 auto; display: inline-flex; align-items: center; gap: 8px; }
  .ts-groups :is(fieldset.ts-body, .ts-group) > .field.pc-menu-field > span:first-child { white-space: nowrap; }
  .ts-groups :is(fieldset.ts-body, .ts-group) > .field.pc-menu-field > .pc-menu { min-width: 150px; }
  /* Show tile: its choices as wide as their words. */
  .ts-groups .ts-stack > .field.seg-field { display: inline-flex; align-items: center; gap: 8px; }
  .ts-groups .ts-stack > .field.seg-field > .seg.wide { width: auto; flex-wrap: nowrap; }
  .ts-groups .ts-stack > .field.seg-field > .seg.wide > button { flex: none; padding: 0 10px; }
  .ts-groups .ts-sec[data-layout="side"] .ts-stack > .field.seg-field > span:first-child { display: none; }
  /* State and Bar: each card's title leads its own row (Brightness, State
     text, State bar), not a heading over it. */
  .ts-groups .ts-sec:is([data-part="state"], [data-part="bar"]) :is(fieldset.ts-body > .ts-group) > .ts-sub-h {
    flex: 0 0 auto; margin: 0; min-height: 27px; display: inline-flex; align-items: center;
  }
  .ts-groups .ts-sec:is([data-part="state"], [data-part="bar"]) fieldset.ts-body > .ts-group + .ts-group { margin-top: 0; padding-top: 3px; border-top: 0; }

  /* States: the card names them, so no second heading. */
  .ts-groups .ts-sec[data-part="stateIcons"] .ts-sub > .ts-sub-h { display: none; }
  /* Each state's chips right after its name. */
  .ts-groups .ts-state-row { display: flex; align-items: center; gap: 8px; }
  .ts-groups .ts-state-row > .ts-state-label { flex: none; min-width: 48px; }
  .ts-groups .ts-state-row > .ts-state-reset { margin-left: auto; }

  /* Hold and slide: the four ways in two rows, each one line, Up and Right
     first; the card's Tap row says what a tap does. */
  .ts-groups .ts-pad { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); justify-items: stretch; gap: 5px; padding: 2px 0 0; }
  .ts-groups .ts-pad > :is(span, .ts-pad-tile) { display: none; }
  .ts-groups .ts-pad > [data-direction="up"] { order: 1; }
  .ts-groups .ts-pad > [data-direction="right"] { order: 2; }
  .ts-groups .ts-pad > [data-direction="left"] { order: 3; }
  .ts-groups .ts-pad > [data-direction="down"] { order: 4; }
  .ts-groups button.ts-slide-arr { display: flex; align-items: center; gap: 8px; max-width: none; padding: 4px 9px; text-align: left; }
  .ts-groups button.ts-slide-arr > b { flex: none; margin: 0; }
  .ts-groups button.ts-slide-arr > span { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ts-groups .ts-slide > .ts-sub-h:not(:has(button)) { display: none; }
`;
