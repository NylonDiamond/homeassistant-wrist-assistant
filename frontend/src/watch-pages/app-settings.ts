// The app kinds' tasks of the Tile card (part 3f batch 2): Template, Music,
// Assist, Speak and Pointer, drawn as the `special` section, before Icon,
// under the task's own title (`special-settings.ts` hands them here), and the
// one line a webhook inbox tile shows where its task would be.
//
// Every edit goes through `commit` with a setter of `app-model.ts`, read
// against the document as it is when it commits; each user action is one
// undo step, and typing in the template editor or a preset's name is one
// step per visit to the field. The words come from `tile-app.json`. What
// the module reads beyond the tile it reads from the host: the voice
// defaults in the catalog, whether Home Assistant Cloud can speak, the
// template renders and the `behavior` document.
//
// Plan: app repo docs/pages_in_home_assistant_step3.md, "3f batch 2 build
// contract".

import { designerSummary, renderDesignerTask } from "./designer-settings.js";
import { css, html, nothing, type TemplateResult } from "lit";
import { checkField, entityField, rememberTemplateCaret, segField, sliderField, templateCaretOf, templateHelpers, textField } from "../editors.js";
import type { EntityRef } from "../model.js";
import { uiIcon } from "../ui-icons.js";
import { type TileSettingsHost, hostDeviceNoun, phoneWordsFor, watchLinkDocument } from "./editor-host.js";
import { tileEntityId, tileKind, watchPageId, watchPageName } from "./model.js";
import { watchLinkTargetPages } from "./tile-new.js";
import {
  WATCH_CHART_MAX_ENTITIES,
  WATCH_CHART_RANGES,
  WATCH_CHART_STYLES,
  WATCH_MAP_ENTITY_DOMAINS,
  WATCH_MAP_STYLES,
  WATCH_MAP_ZOOMS,
  WATCH_TEXT_SUBMITS,
  WATCH_TEXT_TARGET_KINDS,
  WATCH_WEB_CARD_HELP,
  addWatchChartEntity,
  watchWebTemplateKey,
  watchWebURLIsTemplate,
  watchWebURLNow,
  addWatchMapEntity,
  removeWatchChartEntity,
  removeWatchMapEntity,
  setWatchChartRange,
  setWatchChartStyle,
  setWatchMapStyle,
  setWatchMapZoom,
  setWatchTextPlaceholder,
  setWatchTextSubmit,
  setWatchTextTargetField,
  setWatchTextTargetId,
  setWatchTextTargetKind,
  setWatchWebInteractive,
  setWatchWebScroll,
  setWatchWebURL,
  watchChartEntityIds,
  watchChartRange,
  watchChartStyle,
  watchMapEntityIds,
  watchMapMarkers,
  watchMapMarkersKey,
  watchMapMarkersNote,
  setWatchMapMarkers,
  watchMapStyle,
  watchMapZoom,
  watchPhoneTileKindOf,
  watchTextPlaceholder,
  watchTextSubmit,
  watchTextTargetDomain,
  watchTextTargetField,
  watchTextTargetId,
  watchTextTargetKind,
  watchWebInteractive,
  watchWebScroll,
  watchWebURL,
  watchWebURLNote,
} from "./phone-tiles-model.js";
import type { TemplateEditorData } from "./template-editor.js";
import { normalizeTemplateLayout } from "./template-layout.js";
import { watchCatalogMark } from "./catalog.js";
import { isWatchUUID } from "./tile-settings-model.js";
import "./template-editor.js";
import { commit, fieldNote, linkButton, menuField, typed, typingField } from "./tile-settings.js";
import { watchChoiceMenu, watchTemplateLinesMenu, watchTemplateMapZoomMenu, watchTemplateRefreshMenu, watchTileFallbackName } from "./tile-settings-options.js";
import { WATCH_VOICE_DEFAULTS_UNKNOWN_TEXT } from "../watch-voice/defaults.js";
import {
  type WatchAppChoice,
  type WatchSpeakerListKey,
  type WatchVoiceChoice,
  WATCH_APP,
  addWatchMusicHubPreset,
  addWatchMusicHubSpeakers,
  moveWatchMusicHubPreset,
  moveWatchMusicHubSpeaker,
  removeWatchMusicHubPreset,
  removeWatchMusicHubSpeaker,
  renameWatchMusicHubPreset,
  setWatchAssistListen,
  setWatchAssistMode,
  setWatchAssistReplySpeaker,
  setWatchAssistVolumeMode,
  setWatchMusicHubAlbumArt,
  setWatchSpeakListen,
  setWatchSpeakOutput,
  setWatchSpeakVolumeMode,
  setWatchTemplatePreset,
  setWatchTemplateColumns,
  setWatchTemplateTitle,
  setWatchTemplateTitlePosition,
  setWatchTemplateTitleHidden,
  watchTemplateTitleHidden,
  setWatchTemplateTitleColor,
  setWatchTemplateTitleFontSize,
  WATCH_TEMPLATE_TITLE_POSITION,
  WATCH_TEMPLATE_TITLE_FONT_SIZE,
  watchTemplateTitlePosition,
  watchTemplateTitleColor,
  watchTemplateTitleFontSize,
  setWatchTemplateLayout,
  setWatchTemplateLines,
  setWatchTemplateRefreshMinutes,
  setWatchTemplateMapZoom,
  watchTemplateHasMapsTap,
  setWatchTemplateTaps,
  setWatchTemplateText,
  setWatchVoiceId,
  setWatchVoiceSpeakers,
  setWatchVoiceVolume,
  toggleWatchMusicHubPresetSpeaker,
  watchAgentDisplay,
  watchAssistSettings,
  watchConversationAgents,
  watchEngineDisplay,
  watchEngineName,
  watchInboxTopicWords,
  watchMusicHubCanAddPreset,
  watchMusicHubPresets,
  watchMusicHubSpeakerChoices,
  watchMusicHubSpeakerIds,
  watchPointControlAim,
  watchPointControlSwitches,
  watchSpeakSettings,
  watchSpeakerChoices,
  watchSpeakerCountSummary,
  watchSpeakerListSummary,
  watchTTSEngines,
  watchTemplateColumns,
  watchTemplateTitleText,
  watchTemplateTaps,
  watchTemplatePresetSelected,
  watchTemplateRowLimit,
  watchTemplateRender,
  watchTemplateText,
  watchVoiceMenu,
} from "./app-model.js";

const A = WATCH_APP;

/** The kinds this module draws a task for. */
const APP_KINDS: ReadonlySet<string> = new Set(["template", "designer", "music_hub", "assist", "speak_message", "point_control", "webhook_inbox"]);

/** The line shown while neither the watch's voice settings nor the iPhone's
 * catalog says what the voice defaults are (`watch-voice/defaults.ts`). */
export { WATCH_VOICE_DEFAULTS_UNKNOWN_TEXT };

/** Whether a tile's task is one of the app kinds' (a template, music hub,
 * assist, speak message, point control or webhook inbox tile). */
export function isWatchAppTaskKind(kind: string | undefined): boolean {
  return kind !== undefined && APP_KINDS.has(kind);
}

/** The page and tile ids the setters take. */
function at(host: TileSettingsHost): [string, string] {
  return [host.pageId, host.tileId];
}

/** An entity's friendly name, else its object id made readable. */
function nameOf(host: TileSettingsHost, entityId: string): string {
  const friendly = host.hass.states[entityId]?.attributes?.friendly_name;
  if (typeof friendly === "string" && friendly.trim() !== "") return friendly;
  const object = entityId.slice(entityId.indexOf(".") + 1).replaceAll("_", " ");
  return object.charAt(0).toUpperCase() + object.slice(1);
}

function unavailable(host: TileSettingsHost, entityId: string): boolean {
  const state = host.hass.states[entityId]?.state;
  return state === undefined || state === "unavailable";
}

function seg(choices: readonly WatchAppChoice[], short = false, host?: TileSettingsHost): [string, string][] {
  return choices.map((c) => [c.value, onDevice(host, short ? (c.shortLabel ?? c.label) : c.label)]);
}

function detailOf(choices: readonly WatchAppChoice[], value: string, host?: TileSettingsHost): string | undefined {
  const c = choices.find((x) => x.value === value);
  const detail = c?.detail ?? c?.help;
  return detail === undefined ? undefined : onDevice(host, detail);
}

/** The table's words with `{device}` as the device the editor is for
 * ("watch" or "iPhone"). */
function onDevice(host: TileSettingsHost | undefined, words: string): string {
  if (host === undefined) return words;
  const said = words.replaceAll("{device}", hostDeviceNoun(host));
  return host.platform === "wearos" ? wearWords(said) : said;
}

/** The table's Apple Watch words as a Wear OS watch's editor says them:
 * the watch's own speaker is the watch's, not an Apple Watch's. The table
 * keeps its words, which the Apple app reads. */
export function wearWords(words: string): string {
  if (words === "Apple Watch") return "Watch";
  return words
    .replaceAll("the Apple Watch speaker", "the watch speaker")
    .replaceAll("from Apple Watch", "from the watch")
    .replaceAll("Apple Watch", "the watch");
}

// ── the section ──────────────────────────────────────────────────────────

/** What the folded section says it holds. */
export function appSummary(host: TileSettingsHost, kind: string): string {
  const tile = host.tile;
  switch (kind) {
    case "template": {
      const preset = A.template.presets.find((p) => watchTemplatePresetSelected(tile, p));
      return preset !== undefined ? preset.label : watchTemplateText(tile).trim() === "" ? "Empty" : "Custom";
    }
    case "music_hub": {
      const n = watchMusicHubSpeakerIds(tile).length;
      return `${n} speaker${n === 1 ? "" : "s"}`;
    }
    case "designer":
      return designerSummary(host);
    case "assist":
      return onDevice(host, A.assist.modes.find((m) => m.value === watchAssistSettings(tile).mode)?.label ?? "");
    case "speak_message":
      return onDevice(host, A.speak.outputs.find((o) => o.value === watchSpeakSettings(tile).output)?.label ?? "");
    case "webhook_inbox":
      return watchInboxTopicWords(tileEntityId(tile));
    default:
      return "";
  }
}

/** The task's rows for an app kind's tile. */
export function renderAppTask(host: TileSettingsHost, kind: string): TemplateResult {
  switch (kind) {
    case "template":
      return renderTemplate(host);
    case "designer":
      return renderDesignerTask(host);
    case "music_hub":
      return renderMusicHub(host);
    case "assist":
      return renderAssist(host);
    case "speak_message":
      return renderSpeak(host);
    case "point_control":
      return renderPointer(host);
    case "webhook_inbox":
      return renderInboxLine(host);
    default:
      return html``;
  }
}

/** A webhook inbox tile's line, where its kind's task would be: it has none
 * here, its topics live on the iPhone. */
export function renderInboxLine(host: TileSettingsHost): TemplateResult {
  return html`<p class="hint ap-inbox">${A.webhookInbox.setUpLine}
    <span class="ap-faint">${watchInboxTopicWords(tileEntityId(host.tile))}</span></p>`;
}

// ── Template ─────────────────────────────────────────────────────────────

function renderTemplate(host: TileSettingsHost): TemplateResult {
  const tile = host.tile;
  const text = watchTemplateText(tile);
  const key = `tile-${host.tileId}-tpl`;
  // Each keystroke writes at once, as typed; one visit to the field is one
  // undo step, as one opening of the phone's editor sheet is. A recipe or an
  // entity put in is a step of its own.
  const write = (value: string, typing: boolean) =>
    commit(host, "template", (d) => setWatchTemplateText(d, ...at(host), value), typing ? { typing: true } : {});
  const help = templateHelpers(host, text, { key, use: "text", bare: false, write });
  // The guide and the examples sit closed at the foot of the editor.
  const examples = html`<details class="ap-template-guide">
      <summary>${uiIcon("info")}<span>How to: icons, colors and taps</span></summary>
      <div class="ap-template-guide-body">
        <table>
        <thead><tr><th scope="col">Example syntax</th><th scope="col">Result</th></tr></thead>
        <tbody>
          <tr>
            <td><code>[icon:lock.fill color:green]</code></td>
            <td><span class="ap-template-result" aria-label="A green lock">${host.icons.render("lock.fill", 15, "#34C759") ?? nothing}</span></td>
          </tr>
          <tr>
            <td><code>[color:red]Unlocked[/color]</code></td>
            <td><span class="ap-template-result" style="color:#FF3B30">Unlocked</span></td>
          </tr>
          <tr>
            <td><code>[tap:toggle light.desk]</code></td>
            <td><span class="ap-template-result ap-template-words">Tap the row to toggle it</span></td>
          </tr>
        </tbody>
        </table>
        <p>Use a color name or hex code. Icons follow the text color unless set separately. A new line resets text color.</p>
        <p>A line with one tap runs it from the whole row. With several, each belongs to the cell it is in: an icon or <code>[col]</code> starts a cell.</p>
      </div>
    </details>
    <details class="ap-template-guide ap-template-examples">
      <summary>${uiIcon("list")}<span>Examples</span></summary>
      <div class="ts-chips">${A.template.presets.map((p) => {
        const on = watchTemplatePresetSelected(tile, p);
        return html`<button type="button" class="pe-chip ${on ? "on" : ""}" aria-pressed=${on ? "true" : "false"}
          @click=${() => commit(host, "templatePreset", (d) => setWatchTemplatePreset(d, ...at(host), p.id))}>${p.label}</button>`;
      })}</div>
    </details>`;
  const data: TemplateEditorData = {
    tileId: host.tileId,
    text,
    render: watchTemplateRender(host.templateRenders, tile),
    columns: watchTemplateColumns(tile),
    rowLimit: watchTemplateRowLimit(tile),
    lines: { label: A.template.lines.label, help: A.template.lines.help, menu: watchTemplateLinesMenu(tile) },
    refresh: { label: A.template.refresh.label, help: A.template.refresh.help, menu: watchTemplateRefreshMenu(tile) },
    mapZoom: watchTemplateHasMapsTap(tile) ? { label: A.template.mapZoom.label, help: A.template.mapZoom.help, menu: watchTemplateMapZoomMenu(tile) } : undefined,
    title: {
      label: A.template.title.label, help: A.template.title.help, placeholder: A.template.title.placeholder, styleHint: A.template.title.styleHint,
      text: watchTemplateTitleText(tile), hidden: watchTemplateTitleHidden(tile),
      position: watchTemplateTitlePosition(tile), positions: WATCH_TEMPLATE_TITLE_POSITION,
      size: watchTemplateTitleFontSize(tile), sizes: WATCH_TEMPLATE_TITLE_FONT_SIZE,
      color: watchTemplateTitleColor(tile),
    },
    layout: normalizeTemplateLayout(tile.templateLayout),
    taps: {
      areas: watchTemplateTaps(tile),
      pages: watchLinkTargetPages(watchLinkDocument(host), host.pageId, "pageLink").map((p) => ({ id: watchPageId(p), name: watchPageName(p) })),
      httpActions: templateTapHTTPActions(host),
      services: templateTapServices(host),
      words: {
        label: A.template.taps.label, help: A.template.taps.help, addLabel: A.template.taps.addLabel,
        placeHint: A.template.taps.placeHint, urlHint: A.template.taps.urlHint, actionLabels: A.template.taps.actionLabels,
        actionHints: A.template.taps.actionHints, serviceHint: A.template.taps.serviceHint, dataHint: A.template.taps.dataHint,
        confirmLabel: A.template.taps.confirmLabel, confirmHint: A.template.taps.confirmHint, markerHint: A.template.taps.markerHint,
      },
    },
    busy: host.busy,
    hass: host.hass,
    icons: host.icons,
    caret: () => templateCaretOf(key),
    write,
    remember: (position, root) => rememberTemplateCaret(key, position, root),
    ended: () => host.endCoalesce(),
    setColumns: (on) => commit(host, "templateColumns", (d) => setWatchTemplateColumns(d, ...at(host), on)),
    setLines: (value) => commit(host, "templateLines", (d) => setWatchTemplateLines(d, ...at(host), Number(value))),
    setRefresh: (value) => commit(host, "templateRefreshMinutes", (d) => setWatchTemplateRefreshMinutes(d, ...at(host), value === "off" ? undefined : Number(value))),
    setMapZoom: (value) => commit(host, "templateMapZoom", (d) => setWatchTemplateMapZoom(d, ...at(host), value === "auto" ? undefined : Number(value))),
    setTitle: (text) => commit(host, "templateTitle", (d) => setWatchTemplateTitle(d, ...at(host), text), { typing: true }),
    setTitleHidden: (hidden) => commit(host, "templateTitleHidden", (d) => setWatchTemplateTitleHidden(d, ...at(host), hidden)),
    setTitlePosition: (position, typing) => commit(host, "templateTitlePosition", (d) => setWatchTemplateTitlePosition(d, ...at(host), position), typing ? { typing: true } : {}),
    setTitleSize: (size, typing) => commit(host, "templateTitleFontSize", (d) => setWatchTemplateTitleFontSize(d, ...at(host), size), typing ? { typing: true } : {}),
    setTitleColor: (color, typing) => commit(host, "templateTitleColor", (d) => setWatchTemplateTitleColor(d, ...at(host), color), typing ? { typing: true } : {}),
    setLayout: (layout, typing = false) => commit(host, "templateLayout", d => setWatchTemplateLayout(d, ...at(host), layout), typing ? { typing: true } : {}),
    setTaps: (areas, typing) => commit(host, "templateTaps", (d) => setWatchTemplateTaps(d, ...at(host), areas), typing ? { typing: true } : {}),
    picture: (maxWidth, maxHeight) => host.templatePicture?.(maxWidth, maxHeight),
    examples,
    values: help.recipeButtons,
    helpers: html`<div class="tpl-box">${help.entitySearch}${help.asks}
      <div class="hint">Home Assistant renders this. Write {{ … }} around each part that reads something, like {{ states('sensor.power') }}.</div>
      </div>`,
  };
  return html`<div class="tpl-box" data-tpl=${key}><wa-template-editor .data=${data}></wa-template-editor></div>`;
}

/** The HTTP actions a tap area can run: the catalog's, as Hold slide offers
 * them (an id that is a UUID, upper case, named with its mark). */
function templateTapHTTPActions(host: TileSettingsHost): { id: string; name: string; plain: string }[] {
  return (host.catalog?.httpActions ?? []).filter((a) => isWatchUUID(a.id)).map((a) => {
    const mark = watchCatalogMark("httpAction", a);
    return { id: a.id.toUpperCase(), name: mark === undefined ? a.name : `${a.name} (${mark.charAt(0).toLowerCase()}${mark.slice(1)})`, plain: a.name };
  });
}

/** Home Assistant's services as `domain.service`, sorted, for Call service. */
function templateTapServices(host: TileSettingsHost): string[] {
  const services = host.hass.services ?? {};
  return Object.entries(services).flatMap(([domain, byName]) => Object.keys(byName ?? {}).map((name) => `${domain}.${name}`)).sort();
}

// ── Music ────────────────────────────────────────────────────────────────

function renderMusicHub(host: TileSettingsHost): TemplateResult {
  const tile = host.tile;
  const w = A.musicHub.words;
  const speakers = watchMusicHubSpeakerIds(tile);
  const presets = watchMusicHubPresets(tile);
  const choices = watchMusicHubSpeakerChoices(host.hass.states).filter((c) => !speakers.includes(c.entityId));
  const addSpeaker = (id: string) => {
    if (id !== "") commit(host, "musicSpeakers", (d) => addWatchMusicHubSpeakers(d, ...at(host), [id]));
  };
  const options = [
    { value: "", label: choices.length === 0 ? "No more grouping speakers" : "Pick a speaker" },
    ...choices.map((c) => ({ value: c.entityId, label: unavailable(host, c.entityId) ? `${c.name} (unavailable)` : c.name })),
  ];
  return html`
    ${checkField(w.albumArt, tile.showAlbumArt !== false, (on) => commit(host, "albumArt", (d) => setWatchMusicHubAlbumArt(d, ...at(host), on)))}
    <div class="hint ts-under">${w.albumArtDetail}</div>
    <div class="ts-sub-h"><span>${w.speakerList}</span><span class="ap-faint">${speakers.length}</span></div>
    <div class="hint">${onDevice(host, speakers.length === 0 ? w.noSpeakers : w.speakersHeader)}</div>
    ${speakers.map((id, i) => html`<div class="sp-list-row ap-row"><span>${nameOf(host, id)}${unavailable(host, id) ? html` <span class="ap-faint">unavailable</span>` : nothing}</span>
      <button type="button" class="sp-icon-btn" ?disabled=${i === 0} aria-label="Move ${nameOf(host, id)} up"
        @click=${() => commit(host, "musicOrder", (d) => moveWatchMusicHubSpeaker(d, ...at(host), i, i - 1))}>${uiIcon("up")}</button>
      <button type="button" class="sp-icon-btn" ?disabled=${i === speakers.length - 1} aria-label="Move ${nameOf(host, id)} down"
        @click=${() => commit(host, "musicOrder", (d) => moveWatchMusicHubSpeaker(d, ...at(host), i, i + 1))}>${uiIcon("down")}</button>
      <button type="button" class="sp-icon-btn" aria-label="Remove ${nameOf(host, id)}" title="Also leaves every preset"
        @click=${() => commit(host, "musicSpeakers", (d) => removeWatchMusicHubSpeaker(d, ...at(host), i))}>${uiIcon("delete")}</button></div>`)}
    ${menuField(w.addSpeaker, { options, selected: "" }, addSpeaker)}
    <div class="ts-sub-h"><span>${w.presets}</span><span class="ap-faint">${w.presetCount.replace("{count}", String(presets.length)).replace("{max}", String(A.musicHub.maxPresets))}</span></div>
    <div class="hint">${onDevice(host, w.presetsHeader)}</div>
    ${presets.map((p, i) => {
      const setting = `presetName:${i}`;
      return html`<div class="sp-card">
        <div class="sp-card-h"><span class="sp-name">${p.name === "" ? "Untitled" : p.name}</span>
          <span class="sp-faint">${p.speakerIds.length} speaker${p.speakerIds.length === 1 ? "" : "s"}</span>
          <button type="button" class="sp-icon-btn" ?disabled=${i === 0} aria-label="Move ${p.name} up"
            @click=${() => commit(host, "presetOrder", (d) => moveWatchMusicHubPreset(d, ...at(host), i, i - 1))}>${uiIcon("up")}</button>
          <button type="button" class="sp-icon-btn" ?disabled=${i === presets.length - 1} aria-label="Move ${p.name} down"
            @click=${() => commit(host, "presetOrder", (d) => moveWatchMusicHubPreset(d, ...at(host), i, i + 1))}>${uiIcon("down")}</button>
          <button type="button" class="sp-icon-btn" aria-label="Remove ${p.name}"
            @click=${() => commit(host, "presets", (d) => removeWatchMusicHubPreset(d, ...at(host), i))}>${uiIcon("delete")}</button></div>
        ${typingField(host, setting, textField("Name", typed(host, setting) ?? p.name, (v) =>
          commit(host, setting, (d) => renameWatchMusicHubPreset(d, ...at(host), i, v), { typing: true })))}
        ${speakers.map((id) => checkField(nameOf(host, id), p.speakerIds.includes(id), () =>
          commit(host, `presetSpeakers:${i}`, (d) => toggleWatchMusicHubPresetSpeaker(d, ...at(host), i, id))))}
      </div>`;
    })}
    ${watchMusicHubCanAddPreset(tile)
      ? html`<div class="ts-chips"><button type="button" class="pe-chip" @click=${() => commit(host, "presets", (d) => addWatchMusicHubPreset(d, ...at(host)))}>${w.addPreset}</button></div>`
      : nothing}`;
}

// ── Assist and Speak ─────────────────────────────────────────────────────

/** The voice defaults: the watch's voice settings when Home Assistant holds
 * them, else the catalog's, or undefined when neither says (a phone older
 * than the key, or no catalog, and no voice record). */
function voiceOf(host: TileSettingsHost) {
  return host.voice ?? host.catalog?.voice;
}

/** A checklist over the speakers (announce bit first), the stored ids the
 * list does not have kept at the end; a tick writes the whole list. */
function speakerChecklist(host: TileSettingsHost, label: string, key: WatchSpeakerListKey, stored: readonly string[]): TemplateResult {
  const list = watchSpeakerChoices(host.hass.states);
  const all = watchVoiceMenu(list, stored);
  const toggle = (id: string, on: boolean) => {
    const next = on ? [...stored, id] : stored.filter((s) => s !== id);
    commit(host, key, (d) => setWatchVoiceSpeakers(d, ...at(host), key, next));
  };
  // An unavailable speaker is marked as the Music task marks it.
  const name = (c: WatchVoiceChoice) =>
    c.missing ? `${c.entityId} (not found)` : unavailable(host, c.entityId) ? `${c.name} (unavailable)` : c.name;
  const row = (c: WatchVoiceChoice) => checkField(name(c), stored.includes(c.entityId), (on) => toggle(c.entityId, on));
  const announcing = list.filter((c) => c.announces);
  const others = all.filter((c) => !announcing.some((a) => a.entityId === c.entityId));
  return html`<div class="ts-sub-h"><span>${label}</span></div>
    <div class="ap-list" role="group" aria-label=${label}>
      ${all.length === 0 ? html`<div class="hint keep">No media players in Home Assistant.</div>` : nothing}
      ${announcing.length > 0 ? html`<div class="ap-group">Speakers</div>${announcing.map(row)}` : nothing}
      ${others.length > 0 ? html`${announcing.length > 0 ? html`<div class="ap-group">Other media players</div>` : nothing}${others.map(row)}` : nothing}
    </div>`;
}

/** The Conversation agent picker: the default first, named by the voice
 * defaults, then the agents. */
function agentMenu(host: TileSettingsHost, agent: string | undefined): TemplateResult {
  const voice = voiceOf(host);
  const agents = watchVoiceMenu(watchConversationAgents(host.hass.states), agent === undefined ? [] : [agent]);
  const name = (id: string) => agents.find((c) => c.entityId === id && !c.missing)?.name ?? watchAgentDisplay(id, undefined);
  const fallback = voice === undefined ? "Default" : watchAgentDisplay(undefined, voice.defaultAssistAgentId, name);
  const options = [{ value: "", label: fallback }, ...agents.map((c) => ({ value: c.entityId, label: c.missing ? `${c.entityId} (not found)` : c.name }))];
  return html`
    <div class="ts-sub-h"><span>Assistant</span></div>
    ${menuField("Conversation agent", { options, selected: agent ?? "" }, (v) =>
      commit(host, "agent", (d) => setWatchVoiceId(d, ...at(host), "assistAgentId", v === "" ? null : v)))}
    ${agent !== undefined
      ? html`<div class="ts-after">${linkButton(A.assist.agent.useDefault, "Remove this tile's agent", () =>
          commit(host, "agent", (d) => setWatchVoiceId(d, ...at(host), "assistAgentId", null)))}</div>`
      : nothing}
    <div class="hint ts-under">${A.assist.agent.help}</div>`;
}

/** The Voice engine picker: the default first, named by the voice defaults
 * ("Not set" when there is none), then the engines. */
function engineMenu(host: TileSettingsHost, key: "assistTTSEngine" | "speakMessageTTSEngine", engine: string | undefined): TemplateResult {
  const voice = voiceOf(host);
  const services = Object.keys(host.hass.services?.tts ?? {});
  const engines = watchVoiceMenu(watchTTSEngines(host.hass.states, services, host.cloudTTS), engine === undefined ? [] : [engine]);
  const name = (id: string) => engines.find((c) => c.entityId === id && !c.missing)?.name ?? watchEngineName(id);
  // The phone's row: the tile's engine, else the default's name, else "Not
  // set" in the warning color.
  const fallback = voice === undefined ? undefined : watchEngineDisplay(undefined, voice.defaultTTSEngine, name);
  const options = [
    { value: "", label: fallback === undefined ? "Default" : fallback.configured ? `Default: ${fallback.text}` : fallback.text },
    ...engines.map((c) => ({ value: c.entityId, label: c.missing ? `${c.entityId} (not found)` : c.name })),
  ];
  return html`
    <div class="sp-contents ${engine === undefined && fallback?.configured === false ? "ap-unset" : ""}">
      ${menuField("Voice engine", { options, selected: engine ?? "" }, (v) => commit(host, key, (d) => setWatchVoiceId(d, ...at(host), key, v === "" ? null : v)))}</div>
    ${engine !== undefined
      ? html`<div class="ts-after">${linkButton(A.voice.engine.useDefault, "Remove this tile's engine", () => commit(host, key, (d) => setWatchVoiceId(d, ...at(host), key, null)))}</div>`
      : nothing}
    <div class="hint ts-under">${A.voice.engine.help}</div>`;
}

/** Speech volume and, unless it keeps the speakers' volume, Target volume
 * with the three presets. */
function volumeRows(
  host: TileSettingsHost,
  mode: string,
  percent: number,
  setMode: (v: string) => void,
  key: "assistSpeechVolumePercent" | "speakMessageSpeechVolumePercent",
  short: boolean,
): TemplateResult {
  const v = A.voice.volume;
  const write = (value: number, typing: boolean) => commit(host, key, (d) => setWatchVoiceVolume(d, ...at(host), key, value), { typing });
  return html`
    ${short
      ? segField("Speech volume", mode, seg(A.voice.volumeModes, true), (value) => setMode(value))
      : // Assist's long words, the phone's radio rows, as a menu.
        menuField("Speech volume", { options: A.voice.volumeModes.map((c) => ({ value: c.value, label: c.label })), selected: mode }, setMode)}
    <div class="hint ts-under">${detailOf(A.voice.volumeModes, mode) ?? ""}</div>
    ${mode === "keepCurrent"
      ? nothing
      : html`${typingField(host, key, sliderField("Target volume", percent, (value) => write(value, true), {
          min: v.min, max: v.max, step: v.step, def: v.absent, format: (n) => `${Math.round(n)}%`,
        }), percent)}
        <div class="ts-chips sp-indent">${v.presets.map((p) => html`<button type="button" class="pe-chip ${percent === p.value ? "on" : ""}"
          aria-pressed=${percent === p.value ? "true" : "false"} @click=${() => write(p.value, false)}>${p.label} ${p.value}%</button>`)}</div>`}`;
}

function listenRow(host: TileSettingsHost, on: boolean, set: (on: boolean) => void): TemplateResult {
  return html`<div class="ts-sub-h"><span>Voice input</span></div>
    ${checkField("Start listening right away", on, set)}`;
}

function voiceDefaultsLine(host: TileSettingsHost): TemplateResult | typeof nothing {
  return voiceOf(host) === undefined ? html`<div class="hint keep">${WATCH_VOICE_DEFAULTS_UNKNOWN_TEXT}.</div>` : nothing;
}

function renderAssist(host: TileSettingsHost): TemplateResult {
  const s = watchAssistSettings(host.tile);
  const speakReply = s.mode === A.assist.replySpeakerShownWith;
  const choose = speakReply && s.replySpeaker === "configuredSpeakers";
  return html`
    ${voiceDefaultsLine(host)}
    ${agentMenu(host, s.agent)}
    ${segField("Assist mode", s.mode, seg(A.assist.modes, false, host), (v) => commit(host, "assistMode", (d) => setWatchAssistMode(d, ...at(host), v)))}
    <div class="hint ts-under">${detailOf(A.assist.modes, s.mode, host) ?? ""}</div>
    ${s.replyOutputMode !== undefined
      ? html`<div class="hint warn">An older reply setting decides this tile's reply on the ${hostDeviceNoun(host)}. Changing Assist mode or Reply speaker removes it.</div>`
      : nothing}
    ${speakReply
      ? html`${segField("Reply speaker", s.replySpeaker, seg(A.assist.replySpeakers, false, host), (v) => commit(host, "replySpeaker", (d) => setWatchAssistReplySpeaker(d, ...at(host), v)))}
        <div class="hint ts-under">${choose ? detailOf(A.assist.replySpeakers, s.replySpeaker, host) : onDevice(host, A.assist.watchSpeakerNote)}</div>`
      : nothing}
    ${choose
      ? html`${speakerChecklist(host, "Choose speakers", "assistTargetSpeakerIds", s.speakers)}
        <div class="hint ${s.speakers.length === 0 ? "warn" : ""}">${watchSpeakerCountSummary(s.speakers)}</div>
        ${engineMenu(host, "assistTTSEngine", s.engine)}
        ${volumeRows(host, s.volumeMode, s.volumePercent, (v) => commit(host, "assistVolumeMode", (d) => setWatchAssistVolumeMode(d, ...at(host), v)), "assistSpeechVolumePercent", false)}`
      : nothing}
    ${listenRow(host, s.listen, (on) => commit(host, "assistListen", (d) => setWatchAssistListen(d, ...at(host), on)))}`;
}

function renderSpeak(host: TileSettingsHost): TemplateResult {
  const s = watchSpeakSettings(host.tile);
  const voice = voiceOf(host);
  const named = (ids: readonly string[]) => watchSpeakerListSummary(ids, (id) => nameOf(host, id));
  const hasEngine = s.engine !== undefined || (voice?.defaultTTSEngine ?? "").trim() !== "";
  return html`
    ${voiceDefaultsLine(host)}
    ${segField("Speaker", s.output, seg(A.speak.outputs, false, host), (v) => commit(host, "speakOutput", (d) => setWatchSpeakOutput(d, ...at(host), v)))}
    <div class="hint ts-under">${detailOf(A.speak.outputs, s.output, host) ?? ""}</div>
    ${s.output === "watchSpeaker" ? html`<div class="hint">${onDevice(host, A.speak.watchSpeakerNote)}</div>` : nothing}
    ${s.output === "configuredSpeakers"
      ? html`${speakerChecklist(host, "Choose speakers", "speakMessageTargetSpeakerIds", s.speakers)}
        <div class="hint ${s.speakers.length === 0 ? "warn" : ""}">${named(s.speakers)}</div>`
      : nothing}
    ${s.output === "chooseEachTime"
      ? html`${speakerChecklist(host, `Speakers shown on the ${hostDeviceNoun(host)}`, "speakMessageChooseListSpeakerIds", s.watchList)}
        <div class="hint">${named(s.watchList)}</div>
        ${s.watchList.length === 0 ? html`<div class="hint warn">${onDevice(host, A.speak.warnings.chooseEachTimeEmptyList)}</div>` : nothing}
        ${voice !== undefined && !hasEngine ? html`<div class="hint warn">${onDevice(host, A.speak.warnings.chooseEachTimeNoEngine)}</div>` : nothing}`
      : nothing}
    ${s.output === "watchSpeaker"
      ? nothing
      : html`${engineMenu(host, "speakMessageTTSEngine", s.engine)}
        ${volumeRows(host, s.volumeMode, s.volumePercent, (v) => commit(host, "speakVolumeMode", (d) => setWatchSpeakVolumeMode(d, ...at(host), v)), "speakMessageSpeechVolumePercent", true)}`}
    ${listenRow(host, s.listen, (on) => commit(host, "speakListen", (d) => setWatchSpeakListen(d, ...at(host), on)))}`;
}

// ── Pointer ──────────────────────────────────────────────────────────────

function renderPointer(host: TileSettingsHost): TemplateResult {
  const aim = watchPointControlAim(host.behavior);
  return html`
    <div class="field ap-read"><span>${aim.label}</span><b>${aim.value}</b></div>
    <div class="hint ts-under">${aim.detail}</div>
    ${watchPointControlSwitches(host.behavior).map((s) => html`<div class="field ap-read"><span>${s.label}</span><b>${s.on ? "On" : "Off"}</b></div>
      <div class="hint ts-under">${s.detail}</div>`)}
    <div class="hint">${A.pointControl.readOnlyLine}</div>`;
}

// ── the kinds only the iPhone draws ──────────────────────────────────────
//
// A map, a chart, a text field and a web card (phone native pages, phase 3):
// the `phoneTile` section, before Icon, under the kind's title with the
// iPhone tag (`tile-settings.ts`). Their rules are `tile-app.json`
// `phoneTiles`, the setters `phone-tiles-model.ts`. No reset.

/** The task's rows for a tile only the iPhone draws; nothing for any other
 * tile. */
export function renderPhoneTileTask(host: TileSettingsHost): TemplateResult {
  switch (watchPhoneTileKindOf(host.tile)) {
    case "map":
      return renderMap(host);
    case "chart":
      return renderChart(host);
    case "text_field":
      return renderTextField(host);
    case "web":
      return renderWebCard(host);
    default:
      return html``;
  }
}

/** An entity as an entity field holds it. */
function entityRef(host: TileSettingsHost, entityId: string): EntityRef {
  return { entityId, displayName: entityId === "" ? "" : nameOf(host, entityId), domain: tileKind(entityId) };
}

/** A list of entities, each with its remove button, then the field that
 * adds one (left out once the list is full, with `full` in its place). */
function entityList(
  host: TileSettingsHost,
  setting: string,
  ids: readonly string[],
  remove: (id: string) => void,
  add: TemplateResult | undefined,
  full: string,
): TemplateResult {
  return html`
    ${ids.map((id) => html`<div class="sp-card"><div class="sp-card-h">
      <span class="sp-name" title=${id}>${nameOf(host, id)}</span>
      ${unavailable(host, id) ? html`<span class="sp-faint">Not in Home Assistant</span>` : nothing}
      <button type="button" class="sp-icon-btn" aria-label="Remove ${nameOf(host, id)}" title="Remove"
        @click=${() => remove(id)}>${uiIcon("delete")}</button></div></div>`)}
    ${add === undefined ? html`<div class="hint keep">${full}</div>` : html`<div class="ts-stack">${add}</div>`}
    ${fieldNote(host, setting)}`;
}

function choiceMenu(rule: { choices: readonly { value: string; label: string }[] }, value: string) {
  return watchChoiceMenu(rule.choices.map((c) => ({ value: c.value, label: c.label })), value);
}

function renderMap(host: TileSettingsHost): TemplateResult {
  const tile = host.tile;
  const ids = watchMapEntityIds(tile);
  const add = (next: EntityRef) => {
    const id = next.entityId.trim();
    if (id === "") return;
    if (!WATCH_MAP_ENTITY_DOMAINS.includes(tileKind(id))) return commit(host, "mapAdd", (d) => d, { reason: "Pick a person, a device tracker or a zone." });
    if (ids.includes(id)) return commit(host, "mapAdd", (d) => d, { reason: "That one is on the map already." });
    commit(host, "mapAdd", (d) => addWatchMapEntity(d, ...at(host), id));
  };
  return html`
    <div class="hint">A marker for each person or tracker, a circle for each zone.</div>
    ${entityList(host, "mapAdd", ids, (id) => commit(host, "mapAdd", (d) => removeWatchMapEntity(d, ...at(host), id)),
      entityField({ hass: host.hass }, "Add to map", entityRef(host, ""), add, `pe:ph:mapAdd:${host.tileId}`, { domain: WATCH_MAP_ENTITY_DOMAINS, clearable: false }), "")}
    ${menuField("Zoom", choiceMenu(WATCH_MAP_ZOOMS, watchMapZoom(tile)), (v) => commit(host, "mapZoom", (d) => setWatchMapZoom(d, ...at(host), v)))}
    <div class="hint ts-under">Fit shows every marker. City and Street center on the first one.</div>
    ${menuField("Style", choiceMenu(WATCH_MAP_STYLES, watchMapStyle(tile)), (v) => commit(host, "mapStyle", (d) => setWatchMapStyle(d, ...at(host), v)))}
    ${mapMarkersField(host)}`;
}

/** The map's own markers: one a line, typed or from a template. Saved as
 * it is typed, one undo step per visit to the box. */
function mapMarkersField(host: TileSettingsHost): TemplateResult {
  const tile = host.tile;
  const text = watchMapMarkers(tile);
  // A template's render, from the page editor's own ask (`map:` keys).
  const render = typeof tile.id === "string" ? host.templateRenders.get(watchMapMarkersKey(tile.id)) : undefined;
  const note = watchMapMarkersNote(text, render);
  return html`
    <div class="ap-text ap-markers" @focusout=${() => host.endCoalesce()}>
      <label class="field"><span>Markers</span>
        <textarea rows="4" spellcheck="false" autocomplete="off" class="mono" aria-label="Markers"
          placeholder="Albert Heijn | 52.3702 | 4.8952 | cart | green | 350 m"
          .value=${text}
          @input=${(e: Event) => commit(host, "mapMarkers", (d) => setWatchMapMarkers(d, ...at(host), (e.target as HTMLTextAreaElement).value), { typing: true })}></textarea></label>
    </div>
    ${note === undefined ? nothing : html`<div class="hint ${note.warn ? "warn " : ""}ts-under" role="status">${note.text}</div>`}
    <div class="hint ts-under">${phoneWordsFor(host, "One marker a line: Name | latitude | longitude, then an optional SF Symbol, colour and subtitle. A template works too, such as a for loop over a sensor's list of places; the iPhone moves the markers when it changes. On the iPhone, tap a marker full screen to open it in Maps.")}</div>`;
}

function renderChart(host: TileSettingsHost): TemplateResult {
  const tile = host.tile;
  const ids = watchChartEntityIds(tile);
  const max = WATCH_CHART_MAX_ENTITIES;
  const add = (next: EntityRef) => {
    const id = next.entityId.trim();
    if (id === "") return;
    if (ids.includes(id)) return commit(host, "chartAdd", (d) => d, { reason: "That entity is on the chart already." });
    commit(host, "chartAdd", (d) => addWatchChartEntity(d, ...at(host), id));
  };
  const field = ids.length >= max
    ? undefined
    : entityField({ hass: host.hass }, "Add entity", entityRef(host, ""), add, `pe:ph:chartAdd:${host.tileId}`, { preferNumeric: true, clearable: false });
  return html`
    <div class="hint">Up to ${max} entities over one time range, named in the legend.</div>
    ${entityList(host, "chartAdd", ids, (id) => commit(host, "chartAdd", (d) => removeWatchChartEntity(d, ...at(host), id)),
      field, `The chart holds ${max}. Remove one to add another.`)}
    ${menuField("Range", choiceMenu(WATCH_CHART_RANGES, watchChartRange(tile)), (v) => commit(host, "chartRange", (d) => setWatchChartRange(d, ...at(host), v)))}
    ${menuField("Style", choiceMenu(WATCH_CHART_STYLES, watchChartStyle(tile)), (v) => commit(host, "chartStyle", (d) => setWatchChartStyle(d, ...at(host), v)))}`;
}

function renderTextField(host: TileSettingsHost): TemplateResult {
  const tile = host.tile;
  const kind = watchTextTargetKind(tile);
  const domain = watchTextTargetDomain(kind);
  const target = watchTextTargetId(tile);
  const pickTarget = (next: EntityRef, source?: string) => {
    const id = next.entityId.trim();
    if (id === "" || source === "clear") return commit(host, "textTarget", (d) => setWatchTextTargetId(d, ...at(host), ""));
    if (domain === undefined || tileKind(id) !== domain) {
      return commit(host, "textTarget", (d) => d, { reason: domain === "script" ? "Pick a script." : "Pick an input text." });
    }
    commit(host, "textTarget", (d) => setWatchTextTargetId(d, ...at(host), id));
  };
  const placeholderKey = "textPlaceholder";
  const fieldKey = "textField";
  return html`
    ${menuField("Sends to", choiceMenu(WATCH_TEXT_TARGET_KINDS, kind), (v) => commit(host, "textKind", (d) => setWatchTextTargetKind(d, ...at(host), v)))}
    <div class="hint ts-under">${kind === "script"
      ? "Runs the script with the text in the field named below."
      : kind === "assist" ? "Asks Assist, and shows the reply under the field." : "Sets the input text to what was typed."}</div>
    ${domain === undefined
      ? nothing
      : html`<div class="ts-stack">${entityField({ hass: host.hass }, domain === "script" ? "Script" : "Input text", entityRef(host, target), pickTarget,
          `pe:ph:textTarget:${host.tileId}`, { domain, needed: target === "" })}</div>${fieldNote(host, "textTarget")}`}
    ${kind === "script"
      ? typingField(host, fieldKey, textField("Field name", typed(host, fieldKey) ?? watchTextTargetField(tile), (v) =>
          commit(host, fieldKey, (d) => setWatchTextTargetField(d, ...at(host), v), { typing: true }), { placeholder: "text", mono: true }))
      : nothing}
    ${typingField(host, placeholderKey, textField("Placeholder", typed(host, placeholderKey) ?? watchTextPlaceholder(tile), (v) =>
      commit(host, placeholderKey, (d) => setWatchTextPlaceholder(d, ...at(host), v), { typing: true }), { placeholder: tileName(host) }))}
    <div class="hint ts-under">Grey text in the empty field. Empty shows the tile's name.</div>
    ${menuField("Submit with", choiceMenu(WATCH_TEXT_SUBMITS, watchTextSubmit(tile)), (v) => commit(host, "textSubmit", (d) => setWatchTextSubmit(d, ...at(host), v)))}`;
}

/** The tile's name as the iPhone draws it: its label, else its kind's. */
function tileName(host: TileSettingsHost): string {
  const label = host.tile.customLabel;
  return typeof label === "string" && label.trim() !== "" ? label : watchTileFallbackName(host.tile, host.hass.states, [], host.catalog);
}

function renderWebCard(host: TileSettingsHost): TemplateResult {
  const tile = host.tile;
  const key = "webURL";
  const url = typed(host, key) ?? watchWebURL(tile);
  // A template's render, from the page editor's own ask (`web:` keys).
  const render = typeof tile.id === "string" ? host.templateRenders.get(watchWebTemplateKey(tile.id)) : undefined;
  const note = watchWebURLNote(url, render);
  const now = watchWebURLNow(url, render);
  const isTemplate = watchWebURLIsTemplate(url);
  return html`
    ${typingField(host, key, textField("Address", url, (v) => commit(host, key, (d) => setWatchWebURL(d, ...at(host), v), { typing: true }),
      { placeholder: "https://", mono: true }))}
    ${note === undefined ? nothing : html`<div class="hint warn ts-under" role="status">${note}</div>`}
    ${now === undefined ? nothing : html`<div class="hint ts-under ap-web-now" role="status">Loads <code>${now}</code></div>`}
    <div class="hint ts-under">${isTemplate
      ? phoneWordsFor(host, "Home Assistant fills in the template, and the iPhone loads the new address when it changes, once nobody has touched the card for 30 seconds.")
      : phoneWordsFor(host, `${WATCH_WEB_CARD_HELP} Templates work too, such as {{ states('sensor.city') }}.`)}</div>
    ${checkField("Interactive", watchWebInteractive(tile), (on) => commit(host, "webInteractive", (d) => setWatchWebInteractive(d, ...at(host), on)))}
    <div class="hint ts-under">The page takes taps inside the tile. Off: a tap opens it full screen.</div>
    ${!watchWebInteractive(tile) ? nothing : html`
    ${checkField("Scroll", watchWebScroll(tile), (on) => commit(host, "webScroll", (d) => setWatchWebScroll(d, ...at(host), on)))}
    <div class="hint ts-under">The page scrolls inside the tile.</div>`}`;
}

/** The kinds whose task has no reset in this module's tasks: template,
 * music hub, point control and the inbox line. */
export function watchAppTaskHasReset(kind: string): boolean {
  return kind === "assist" || kind === "speak_message";
}

export const appSettingsStyles = css`
  .ap-faint { color: var(--wa-muted); font-size: 11.5px; font-weight: 400; }
  .ap-web-now code { color: var(--wa-ink); font: 11px/1.45 ui-monospace, SFMono-Regular, Menlo, monospace; overflow-wrap: anywhere; user-select: text; }
  .ap-inbox { margin: 6px 0 2px; }
  .ap-template-guide { width: 100%; max-width: 820px; margin: 0; }
  .ap-template-guide > summary { width: fit-content; color: var(--wa-muted); cursor: pointer; font-size: 11.5px; line-height: 24px; list-style-position: inside; }
  .ap-template-guide > summary:hover, .ap-template-guide[open] > summary { color: var(--wa-ink); }
  .ap-template-guide > summary::marker { color: var(--wa-accent); }
  .ap-template-guide > summary > svg { display: inline-block; width: 13px; height: 13px; margin: 0 5px 0 2px; vertical-align: -2px; color: var(--wa-accent); }
  .ap-template-guide-body { display: grid; gap: 6px; padding: 8px 10px; margin-top: 4px; border: 1px solid var(--wa-line); border-radius: 10px; background: color-mix(in srgb, var(--wa-accent) 4%, var(--wa-card)); }
  .ap-template-guide table { width: 100%; border-collapse: collapse; table-layout: fixed; text-align: left; }
  .ap-template-guide th { padding: 0 0 5px; color: var(--wa-muted); font-size: 11px; font-weight: 500; }
  .ap-template-guide td { padding: 6px 0; border-top: 1px solid var(--wa-line); }
  /* The result column has room for a few words on one line, so Tap the row
     to open Maps reads as a sentence; on a phone it may take two. */
  .ap-template-guide th:last-child, .ap-template-guide td:last-child { width: 40%; padding-left: 12px; }
  .ap-template-guide td { vertical-align: middle; }
  /* A narrow editor gives the code the room, so a marker breaks less. */
  @container (max-width: 420px) { .ap-template-guide th:last-child, .ap-template-guide td:last-child { width: 32%; } }
  .ap-template-guide code { color: var(--wa-ink); font: 11px/1.45 ui-monospace, SFMono-Regular, Menlo, monospace; overflow-wrap: anywhere; user-select: text; }
  .ap-template-result { display: inline-flex; align-items: center; min-width: 18px; font-size: 11.5px; font-weight: 600; }
  .ap-template-guide p { margin: 0; color: var(--wa-muted); font-size: 11.5px; line-height: 1.45; }
  .ap-template-words { font-weight: 500; color: var(--wa-ink); }
  .ap-template-examples > .ts-chips { margin-top: 6px; }
  .ap-text { align-items: flex-start; }
  .ap-text textarea { width: 100%; min-height: 96px; resize: vertical; font: 12px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace;
    color: var(--wa-ink); background: var(--wa-field); border: 1px solid var(--wa-line); border-radius: 8px; padding: 6px 8px; box-sizing: border-box; }
  .ap-row > span { min-width: 0; }
  .ap-list { display: flex; flex-direction: column; max-height: 220px; overflow: auto; padding: 2px 0; }
  /* A row keeps its own height in the scrolling list, and a speaker's name
     runs the row's width with its switch at the end: in the label column the
     long names wrapped over each other. */
  .ap-list > * { flex: none; }
  .ap-list .field.check { grid-template-columns: minmax(0, 1fr) auto; min-height: 28px; }
  .ap-list .field.check > span { color: var(--wa-ink); }
  .ap-group { font-size: 11px; font-weight: 600; color: var(--wa-muted); text-transform: uppercase; letter-spacing: .04em; padding: 6px 0 2px; }
  .ap-read b { font-weight: 600; }
  .ap-unset select { color: var(--wa-warn, #c47f00); }
`;
