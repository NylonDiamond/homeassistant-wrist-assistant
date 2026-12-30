// The voice editor's views, drawn from a host, as the Voice settings group
// on a watch's device page shows them: small sections over rounded lists of
// rows, as the other settings groups have. Defaults (the conversation agent,
// the engine and the default speakers), Phrases (the phrase library, each
// phrase a row that opens its own settings in place, with Pick from List on
// the watch over them), and Watch voice (the watch's own speech).
// `<wa-voice-editor>` owns the draft and hands a host in on every draw;
// nothing here keeps state of its own beyond `uiState`.
//
// Every edit is a setter of `model.ts` applied to the document as it is at
// the moment the edit commits (`host.edit`), never to the one drawn.
//
// Plan: app repo docs/pages_in_home_assistant_step4.md ("4d batch 2 build
// contract", item 3).

import { css, html, nothing, type TemplateResult } from "lit";
import { live } from "lit/directives/live.js";
import { checkField, colorField, entityField, segField, selectField, sliderField, symbolField, textField } from "../editors.js";
import type { HassLike } from "../ha-api.js";
import type { EntityRef } from "../model.js";
import type { IconProvider } from "../renderer.js";
import type { SymbolBrowser } from "../symbols.js";
import { uiIcon } from "../ui-icons.js";
import { renderWatchFrame } from "../watch-frame.js";
import { watchSpeakerChoices, watchTTSEngines, watchVoiceMenu, type WatchVoiceChoice } from "../watch-pages/app-model.js";
import type { JsonObject } from "../watch-pages/model.js";
import {
  VOICE_KEYS,
  type VoiceDocument,
  WATCH_VOICES_EMPTY_TEXT,
  WATCH_VOICE_MAX_PHRASES,
  type WatchVoiceInfo,
  addWatchVoicePhrase,
  findWatchVoicePhrase,
  groupWatchVoices,
  isPlainVoiceColor,
  moveWatchVoicePhrase,
  removeWatchVoicePhrase,
  setWatchVoiceAgent,
  setWatchVoiceEngine,
  setWatchVoiceIdentifier,
  setWatchVoicePhraseKey,
  setWatchVoiceSilentMode,
  toggleWatchVoicePhraseSpeaker,
  toggleWatchVoiceSpeaker,
  voiceColorWords,
  watchVoiceDefaultsOf,
  watchVoiceEnumChoices,
  watchVoiceIdentifier,
  watchVoiceLabel,
  watchVoicePhraseId,
  watchVoicePhraseMissing,
  watchVoicePhraseName,
  watchVoicePhraseVolumeMode,
  watchVoicePhraseVolumePercent,
  watchVoicePhrases,
  watchVoicePhrasesFull,
  watchVoiceSilentMode,
} from "./model.js";

/** How the watch's voice list stands: not asked yet, in, failed, or an
 * integration that keeps none. */
export type WatchVoicesState = "loading" | "ready" | "error" | "unsupported";

/** What the views are handed on every draw. `document` and `busy` are read
 * live. */
export interface VoiceViewHost {
  readonly hass: HassLike;
  readonly icons: IconProvider;
  readonly symbols: SymbolBrowser;
  readonly document: VoiceDocument;
  /** A save is out: every field is drawn off and every edit refused. */
  readonly busy: boolean;
  readonly uiState: Map<string, unknown>;
  /** The watch's screen in points. */
  readonly screen: { readonly width: number; readonly height: number };
  /** Points to pixels for the preview's watch. */
  readonly scale: number;
  /** The voices the watch reported, as last read. */
  readonly voices: readonly WatchVoiceInfo[];
  readonly voicesState: WatchVoicesState;
  /** Whether Home Assistant Cloud is connected, so `tts.cloud` is an engine;
   * undefined until known. */
  readonly cloudTTS?: boolean | undefined;
  /** Apply `change` to the document as it is now: one undo step, or with
   * `coalesce` a step the next edits with the same key replace. */
  edit(change: (document: VoiceDocument) => VoiceDocument, coalesce?: string): boolean;
  endCoalesce(): void;
  requestUpdate(): void;
}

/** The two groups of settings besides the phrases. */
export type VoiceSection = "defaults" | "watch";

/** What each group is, one line, under its list. */
export const VOICE_SECTION_LINES: Readonly<Record<VoiceSection, string>> = {
  defaults: "What Assist and Speak use when a tile, a slot or a phrase picks nothing of its own.",
  watch: "How the watch itself speaks a reply.",
};

/** A closed phrase row's second line. */
export const VOICE_PHRASE_ROW_LINE = "Speak from List · tap to edit";

export const VOICE_NO_PHRASES_TEXT = "No phrases yet. A phrase is a message Speak from List and Speak Phrase can say on your speakers.";

// ── shared bits ──────────────────────────────────────────────────────────

function nameOf(hass: HassLike, entityId: string): string {
  const name = hass.states[entityId]?.attributes?.friendly_name;
  return typeof name === "string" && name.trim() !== "" ? name : entityId;
}

function refOf(hass: HassLike, entityId: string): EntityRef {
  const dot = entityId.indexOf(".");
  return { entityId, displayName: entityId === "" ? "" : nameOf(hass, entityId), domain: dot > 0 ? entityId.slice(0, dot) : "" };
}

function glyph(host: Pick<VoiceViewHost, "icons">, icon: string, size: number, color: string): TemplateResult {
  return host.icons.render(icon, size, color) ?? html`<span class="vo-glyph-dot" style=${`background:${color}`}></span>`;
}

/**
 * A phrase color as CSS: a plain color as it is, the phone's gradient
 * (`GRADIENT|#a|#b`) as a linear gradient, its rainbow as a conic one; the
 * first color of either for a glyph, which takes one color.
 */
export function voicePhraseColorCss(value: unknown): { fill: string; ink: string } {
  if (typeof value !== "string" || value === "") return { fill: "#D88CC4", ink: "#D88CC4" };
  if (value.toUpperCase() === "#RAINBOW") {
    return { fill: "conic-gradient(#FF3B30, #FF9500, #FFCC00, #34C759, #007AFF, #AF52DE, #FF3B30)", ink: "#FF9500" };
  }
  if (value.toUpperCase().startsWith("GRADIENT|")) {
    const stops = value.split("|").slice(1).filter((s) => /^#[0-9a-fA-F]{6}$/.test(s));
    if (stops.length >= 2) return { fill: `linear-gradient(135deg, ${stops.join(", ")})`, ink: stops[0]! };
    if (stops.length === 1) return { fill: stops[0]!, ink: stops[0]! };
  }
  return { fill: value, ink: value };
}

/** A small section: its sentence-case title (and what sits beside it), the
 * rounded list, and a muted line under it. */
function section(id: string, title: string, body: TemplateResult, opts: { aside?: TemplateResult; foot?: TemplateResult | string | typeof nothing } = {}): TemplateResult {
  const foot = opts.foot ?? nothing;
  return html`<section class="vo-sec vo-sec-${id}" aria-label=${title}>
    <div class="vo-sec-h"><h4>${title}</h4>${opts.aside ?? nothing}</div>
    ${body}
    ${foot === nothing || foot === "" ? nothing : html`<p class="vo-foot">${foot}</p>`}
  </section>`;
}

/** One row of a list: a field (title at the left, control at the right),
 * and its note under it when there is one. */
function row(control: TemplateResult | typeof nothing, note?: string | TemplateResult, opts: { warn?: boolean; cls?: string } = {}): TemplateResult {
  return html`<div class="vo-row ${opts.cls ?? ""}">${control}${note === undefined || note === "" ? nothing
    : html`<div class="vo-note ${opts.warn === true ? "warn" : ""}">${note}</div>`}</div>`;
}

// ── what is picked ───────────────────────────────────────────────────────

const PICK_KEY = "vo:pick";

/** The phrase open in the Phrases list (by id, while it is still there), or
 * none: the settings alone. */
export function voicePick(host: Pick<VoiceViewHost, "uiState" | "document">): { phrase: JsonObject } | { section: VoiceSection } {
  const stored = host.uiState.get(PICK_KEY);
  if (typeof stored === "string" && stored.startsWith("phrase:")) {
    const phrase = findWatchVoicePhrase(host.document, stored.slice("phrase:".length));
    if (phrase !== undefined) return { phrase };
  }
  return { section: stored === "watch" ? "watch" : "defaults" };
}

export function pickVoiceSection(host: Pick<VoiceViewHost, "uiState" | "requestUpdate">, section: VoiceSection): void {
  host.uiState.set(PICK_KEY, section);
  host.requestUpdate();
}

export function pickVoicePhrase(host: Pick<VoiceViewHost, "uiState" | "requestUpdate">, id: string): void {
  host.uiState.set(PICK_KEY, `phrase:${id}`);
  host.requestUpdate();
}

/** Close an open phrase. Whether there was one. */
export function deselectVoicePhrase(host: Pick<VoiceViewHost, "uiState" | "document" | "requestUpdate">): boolean {
  if (!("phrase" in voicePick(host))) return false;
  pickVoiceSection(host, "defaults");
  return true;
}

function addPhrase(host: VoiceViewHost): void {
  let added: string | undefined;
  host.edit((d) => {
    const result = addWatchVoicePhrase(d);
    added = result.id;
    return result.document;
  });
  if (added !== undefined) pickVoicePhrase(host, added);
}

// ── speakers ─────────────────────────────────────────────────────────────

/** A row that names the picked speakers and opens, in place, a switch for
 * every media player (those that announce first), the stored ids the list
 * does not have kept at the end, as the page editor draws its own
 * (`app-settings.ts`). */
function speakersRow(host: VoiceViewHost, key: string, stored: readonly string[], toggleOne: (id: string, on: boolean) => void, note: string, warn = false): TemplateResult {
  const openKey = `vo:speakers:${key}`;
  const open = host.uiState.get(openKey) === true;
  const names = stored.length === 0 ? "None" : stored.map((id) => nameOf(host.hass, id)).join(", ");
  const list = watchSpeakerChoices(host.hass.states);
  const all = watchVoiceMenu(list, stored);
  const name = (c: WatchVoiceChoice) => (c.missing ? `${c.entityId} (not found)` : c.name);
  const one = (c: WatchVoiceChoice) => html`<div class="vo-check">${checkField(name(c), stored.includes(c.entityId), (on) => toggleOne(c.entityId, on))}</div>`;
  const announcing = list.filter((c) => c.announces);
  const others = all.filter((c) => !announcing.some((a) => a.entityId === c.entityId));
  return html`<div class="vo-row vo-speakers ${open ? "open" : ""}">
    <button type="button" class="vo-open-row" aria-expanded=${open ? "true" : "false"} title=${open ? "Close the speaker list" : "Pick the speakers"}
      @click=${() => { host.uiState.set(openKey, !open); host.requestUpdate(); }}>
      <span class="vo-k">Speakers</span><span class="vo-v" title=${names}>${names}</span><span class="vo-chev" aria-hidden="true">${uiIcon("right")}</span>
    </button>
    ${open ? html`<div class="vo-checks" role="group" aria-label="Speakers">
      ${all.length === 0 ? html`<div class="vo-note">No media players in Home Assistant.</div>` : nothing}
      ${announcing.length > 0 ? html`<div class="vo-checks-h">Speakers</div>${announcing.map(one)}` : nothing}
      ${others.length > 0 ? html`${announcing.length > 0 ? html`<div class="vo-checks-h">Other media players</div>` : nothing}${others.map(one)}` : nothing}
    </div>` : nothing}
    <div class="vo-note ${warn ? "warn" : ""}">${note}</div>
  </div>`;
}

// ── the group ────────────────────────────────────────────────────────────

/** What the Phrases section shows of the phrases' other watches
 * (`links.ts`), handed in by the editor while the integration links voice
 * and there is another watch. */
export interface PhrasesCardLinks {
  /** "Also on Jesse's Watch", or undefined for phrases on this watch
   * alone. */
  badge?: string;
  badgeTitle?: string;
  /** The Devices menu is open, under the section's title. */
  open: boolean;
  onDevices(): void;
  /** The Devices menu itself, drawn while `open`. */
  menu: TemplateResult | typeof nothing;
}

/** What the editor hands the group beside the host. */
export interface VoiceGroupExtras {
  links?: PhrasesCardLinks | undefined;
  /** The zoom and the watch's facts, under the open phrase's preview. */
  previewTools?: TemplateResult | typeof nothing;
}

/** The whole group: Defaults, Phrases and Watch voice. */
export function renderVoiceGroup(host: VoiceViewHost, extras: VoiceGroupExtras = {}): TemplateResult {
  return html`<div class="vo-group">
    ${renderDefaultsSection(host)}
    ${renderPhrasesSection(host, extras)}
    ${renderWatchVoiceSection(host)}
  </div>`;
}

/** Defaults: the conversation agent, the engine and the speakers. */
export function renderDefaultsSection(host: VoiceViewHost): TemplateResult {
  const d = watchVoiceDefaultsOf(host.document);
  const engines = defaultEngineChoices(host, d.engine);
  const body = html`<fieldset class="vo-list" ?disabled=${host.busy} aria-label="Defaults">
    ${row(entityField({ hass: host.hass }, "Conversation agent", refOf(host.hass, d.agent ?? ""),
      (ref) => host.edit((doc) => setWatchVoiceAgent(doc, ref.entityId)), "vo:agent", { domain: "conversation", clearable: true }),
      d.agent === undefined ? "None picked: Home Assistant's own default agent answers." : "Assist uses this agent unless a tile or a slot picks its own.")}
    ${row(selectField("Text to speech engine", d.engine ?? "", engines,
      (value) => host.edit((doc) => setWatchVoiceEngine(doc, value)), { snapBack: true }),
      d.engine === undefined ? "Not set. Speaking on speakers needs an engine." : "Speakers say messages and replies with this engine unless a tile, a slot or a phrase picks its own.",
      { warn: d.engine === undefined })}
    ${speakersRow(host, "defaults", d.speakers, (id, on) => host.edit((doc) => toggleWatchVoiceSpeaker(doc, id, on)),
      d.speakers.length === 0 ? "None picked. A slot or a phrase set to speakers with none of its own then plays nowhere." : "Assist, Speak and phrases play here unless they pick their own.")}
  </fieldset>`;
  return section("defaults", "Defaults", body, { foot: VOICE_SECTION_LINES.defaults });
}

/** A phrase's row line: what it still needs, or the row's usual line. */
export function voicePhraseDetail(phrase: JsonObject): string {
  const missing = watchVoicePhraseMissing(phrase);
  if (missing.length > 0) return `Needs a ${missing.join(" and a ")}`;
  return VOICE_PHRASE_ROW_LINE;
}

function phraseItem(host: VoiceViewHost, phrase: JsonObject, picked: JsonObject | undefined, extras: VoiceGroupExtras): TemplateResult {
  const id = watchVoicePhraseId(phrase);
  const on = picked !== undefined && watchVoicePhraseId(picked).toUpperCase() === id.toUpperCase();
  const name = watchVoicePhraseName(phrase);
  const needs = watchVoicePhraseMissing(phrase).length > 0;
  const message = typeof phrase.message === "string" ? phrase.message : "";
  const color = voicePhraseColorCss(phrase.color);
  const icon = typeof phrase.icon === "string" && phrase.icon !== "" ? phrase.icon : "speaker.wave.2";
  return html`<div class="vo-phrase ${on ? "open" : ""}" role="listitem" data-phrase=${id}>
    <button type="button" class="vo-phrase-row" aria-expanded=${on ? "true" : "false"} aria-label=${name}
      title=${message === "" ? name : `${name} · ${message}`}
      @click=${() => (on ? pickVoiceSection(host, "defaults") : pickVoicePhrase(host, id))}>
      <span class="vo-ic" style=${`--fill:${color.fill}`} aria-hidden="true">${glyph(host, icon, 15, "#fff")}</span>
      <span class="vo-phrase-t"><b>${name}</b><small class=${needs ? "vo-needs" : ""}>${voicePhraseDetail(phrase)}</small></span>
      <span class="vo-chev" aria-hidden="true">${uiIcon("right")}</span>
    </button>
    ${on ? renderPhraseEditor(host, phrase, extras.previewTools ?? nothing) : nothing}
  </div>`;
}

/** Phrases: the library in its order, each phrase a row with its icon in
 * its color, that opens the phrase's settings under it; Add a phrase puts a
 * new one at the end, up to eight. With `links`, a badge naming the other
 * watches the phrases are on, and Devices, which opens the menu that picks
 * them. */
export function renderPhrasesSection(host: VoiceViewHost, extras: VoiceGroupExtras = {}): TemplateResult {
  const phrases = watchVoicePhrases(host.document);
  const pick = voicePick(host);
  const picked = "phrase" in pick ? pick.phrase : undefined;
  const full = watchVoicePhrasesFull(host.document);
  const links = extras.links;
  const aside = html`<span class="vo-count">${phrases.length} of ${WATCH_VOICE_MAX_PHRASES}</span>
    ${links?.badge === undefined ? nothing : html`<span class="vo-linked" title=${links.badgeTitle ?? links.badge}>${links.badge}</span>`}
    ${links === undefined ? nothing : html`<button type="button" class="vo-mini vo-dev-open ${links.open ? "on" : ""}" aria-expanded=${links.open ? "true" : "false"}
      title="Pick the watches these phrases and defaults are on" @click=${() => links.onDevices()}>${uiIcon("watch")}<span>Devices</span></button>`}`;
  const body = html`${links?.open === true ? links.menu : nothing}
    <div class="vo-list vo-phrases">
      ${phrases.length === 0 ? nothing : html`<div class="vo-phrase-list" role="list" aria-label="Phrases">${phrases.map((p) => phraseItem(host, p, picked, extras))}</div>`}
      <button type="button" class="vo-add vo-add-phrase" aria-label="Add phrase" ?disabled=${host.busy || full}
        title=${full ? `The watch takes ${WATCH_VOICE_MAX_PHRASES} phrases at most.` : "Add a phrase at the end"}
        @click=${() => addPhrase(host)}>${uiIcon("plus")}<span>Add a phrase</span></button>
    </div>`;
  return section("phrases", "Phrases", body, { aside, foot: phrases.length === 0 ? VOICE_NO_PHRASES_TEXT : nothing });
}

/** The Watch voice picker's options: System voice, then one group per
 * language, best quality first. A stored id the watch did not list is kept
 * at the top, marked. */
export function watchVoiceOptions(voices: readonly WatchVoiceInfo[], stored: string | undefined): { value: string; label: string; group?: string }[] {
  const out: { value: string; label: string; group?: string }[] = [{ value: "", label: "System voice" }];
  if (stored !== undefined && !voices.some((v) => v.id === stored)) out.push({ value: stored, label: `${stored} (not on this watch)` });
  for (const group of groupWatchVoices(voices)) {
    for (const v of group.voices) out.push({ value: v.id, label: watchVoiceLabel(v), group: group.language });
  }
  return out;
}

/** Watch voice: the voice the watch speaks in, and Speak even in Silent
 * Mode. */
export function renderWatchVoiceSection(host: VoiceViewHost): TemplateResult {
  const silent = watchVoiceSilentMode(host.document);
  const stored = watchVoiceIdentifier(host.document);
  const options = watchVoiceOptions(host.voices, stored);
  const runs: { group: string | undefined; options: typeof options }[] = [];
  for (const o of options) {
    const last = runs[runs.length - 1];
    if (last !== undefined && last.group !== undefined && last.group === o.group) last.options.push(o);
    else runs.push({ group: o.group, options: [o] });
  }
  const option = (o: (typeof options)[number]) => html`<option value=${o.value} .selected=${live(o.value === (stored ?? ""))}>${o.label}</option>`;
  const voiceLine = host.voicesState === "unsupported" ? "Update the integration to list this watch's voices."
    : host.voicesState === "error" ? "Could not read this watch's voices."
    : host.voicesState === "ready" && host.voices.length === 0 ? WATCH_VOICES_EMPTY_TEXT
    : undefined;
  const body = html`<fieldset class="vo-list" ?disabled=${host.busy} aria-label="Watch voice">
    ${row(html`<label class="field"><span>Voice</span>
      <select .value=${live(stored ?? "")} @change=${(e: Event) => {
        const v = (e.target as HTMLSelectElement).value;
        if (!host.edit((d) => setWatchVoiceIdentifier(d, v === "" ? undefined : v))) host.requestUpdate();
      }}>
        ${runs.map((r) => (r.group === undefined ? r.options.map(option) : html`<optgroup label=${r.group}>${r.options.map(option)}</optgroup>`))}
      </select></label>`,
      voiceLine ?? "The voice the watch speaks a reply in. System voice follows the watch's language.",
      { warn: voiceLine !== undefined && host.voicesState !== "ready" })}
    ${row(checkField("Speak even in Silent Mode", silent, (v) => host.edit((d) => setWatchVoiceSilentMode(d, v)), true),
      "The watch speaks a reply on its own speaker even while it is in Silent Mode.")}
  </fieldset>`;
  return section("watch", "Watch voice", body, { foot: VOICE_SECTION_LINES.watch });
}

// ── the watch preview ────────────────────────────────────────────────────

/** Pick from List on the watch: each phrase as the watch lists it, its icon
 * in a well of its color, or its label in a pill of its color, the open
 * one lit. A phrase is a button that opens it. */
export function renderVoiceScreen(host: VoiceViewHost): TemplateResult {
  const { width, height } = host.screen;
  const scale = host.scale;
  const phrases = watchVoicePhrases(host.document);
  const pick = voicePick(host);
  const pickedId = "phrase" in pick ? watchVoicePhraseId(pick.phrase).toUpperCase() : undefined;
  const rows = phrases.map((p) => {
    const id = watchVoicePhraseId(p);
    const color = voicePhraseColorCss(p.color);
    const on = pickedId !== undefined && id.toUpperCase() === pickedId;
    const name = watchVoicePhraseName(p);
    const icon = typeof p.icon === "string" && p.icon !== "" ? p.icon : "speaker.wave.2";
    const text = p.displayMode === "text";
    return html`<button type="button" class="vo-say ${text ? "vo-words" : "vo-glyph"} ${on ? "on" : ""}" style=${`--fill:${color.fill};--ink:${color.ink}`}
      title=${name} aria-label=${name} aria-pressed=${on ? "true" : "false"} @click=${() => pickVoicePhrase(host, id)}>
      ${text ? html`<span class="vo-say-text">${name}</span>` : html`<span class="vo-say-well">${glyph(host, icon, Math.round(16 * scale), "#fff")}</span>
        <span class="vo-say-label">${name}</span>`}
    </button>`;
  });
  const box = html`<div class="vo-screen" role="group" aria-label="Speak from List on the watch"
    style=${`width:${Math.round(width * scale)}px;height:${Math.round(height * scale)}px;--vo-s:${scale}`}>
    <div class="vo-screen-title">Phrases</div>
    ${phrases.length === 0 ? html`<p class="vo-screen-note">No phrases yet.</p>` : html`<div class="vo-say-list">${rows}</div>`}
  </div>`;
  return renderWatchFrame({ width, height }, scale, box, "Speak from List on the watch");
}

/** What the preview's line says: "3 phrases". */
export function voiceStageFacts(host: Pick<VoiceViewHost, "document">): string[] {
  const n = watchVoicePhrases(host.document).length;
  return [`${n} ${n === 1 ? "phrase" : "phrases"}`];
}

// ── a phrase ─────────────────────────────────────────────────────────────

/** The Defaults engine menu: "Not set", then the same engines a
 * phrase's menu offers (`watchTTSEngines`: every `tts.` state and a
 * `tts.<platform>` for every `<platform>_say` service), so an engine such as
 * `tts.demo`, which has a service but no state, is not called missing. A
 * stored engine Home Assistant has neither of is kept, marked not found. */
export function defaultEngineChoices(host: Pick<VoiceViewHost, "hass" | "cloudTTS">, stored: string | undefined): [string, string][] {
  const services = Object.keys(host.hass.services?.tts ?? {});
  const engines = watchVoiceMenu(watchTTSEngines(host.hass.states, services, host.cloudTTS), stored === undefined ? [] : [stored]);
  return [["", "Not set"], ...engines.map((c): [string, string] => [c.entityId, c.missing ? `${c.entityId} (not found)` : c.name])];
}

/** The engine menu's entries: the default, named by the voice defaults, then
 * the engines Home Assistant has, a stored one it does not have kept. */
function engineChoices(host: VoiceViewHost, stored: string | undefined): [string, string][] {
  const d = watchVoiceDefaultsOf(host.document);
  const services = Object.keys(host.hass.services?.tts ?? {});
  const engines = watchVoiceMenu(watchTTSEngines(host.hass.states, services, host.cloudTTS), stored === undefined ? [] : [stored]);
  const fallback = d.engine === undefined ? "Default (Not set)" : `Default (${engines.find((c) => c.entityId === d.engine && !c.missing)?.name ?? nameOf(host.hass, d.engine)})`;
  return [["", fallback], ...engines.map((c): [string, string] => [c.entityId, c.missing ? `${c.entityId} (not found)` : c.name])];
}

/** An open phrase, under its row: Pick from List on the watch, then its
 * Phrase, Look and Speech settings as rows, then Move up, Move down and
 * Remove. */
function renderPhraseEditor(host: VoiceViewHost, phrase: JsonObject, previewTools: TemplateResult | typeof nothing): TemplateResult {
  const id = watchVoicePhraseId(phrase);
  const set = (key: string, value: unknown, typing = false) => host.edit((d) => setWatchVoicePhraseKey(d, id, key, value), typing ? `phrase:${id}:${key}` : undefined);
  const missing = watchVoicePhraseMissing(phrase);
  const text = (key: string) => (typeof phrase[key] === "string" ? (phrase[key] as string) : "");
  const phraseBody = html`<fieldset class="vo-rows" ?disabled=${host.busy} aria-label="Phrase">
    ${row(textField("Message", text("message"), (v) => set("message", v, true), { placeholder: "What the speakers say" }))}
    ${row(textField("Label", text("label"), (v) => set("label", v, true), { placeholder: "Its name on the watch" }),
      missing.length > 0 ? `The phrase needs a ${missing.join(" and a ")} before it can be saved.` : undefined, { warn: true })}
    ${row(segField("Display mode", String(phrase.displayMode ?? "icon"), watchVoiceEnumChoices("TTSPhraseDisplayMode"), (v) => set("displayMode", v),
      { def: VOICE_KEYS.newPhrase.displayMode }), "How Speak from List shows it: its icon, or its label.")}
  </fieldset>`;
  const color = phrase.color;
  const special = voiceColorWords(color);
  // A phrase shown by its label draws no icon: the icon field waits, its
  // value kept, until Display mode is Icon again.
  const lookBody = html`<fieldset class="vo-rows" ?disabled=${host.busy} aria-label="Look">
    ${String(phrase.displayMode ?? "icon") !== "icon" ? nothing : row(symbolField({ icons: host.icons, symbols: host.symbols }, typeof phrase.icon === "string" ? phrase.icon : "",
      (v) => set("icon", v, true), `vo:icon:${id}`,
      { plainNames: true, tint: color }), undefined, { cls: "vo-stack" })}
    ${row(colorField("Color", isPlainVoiceColor(color) ? color : undefined,
      (v) => { if (v !== undefined) set("color", v, true); }, false, VOICE_KEYS.newPhrase.color),
      special === undefined ? undefined : `${special}, which the panel does not offer. Picking a color here replaces it.`, { cls: "vo-no-alpha" })}
  </fieldset>`;
  const speakers = Array.isArray(phrase.targetSpeakers) ? phrase.targetSpeakers.filter((s): s is string => typeof s === "string") : [];
  const defaults = watchVoiceDefaultsOf(host.document);
  const engine = typeof phrase.ttsEngine === "string" && phrase.ttsEngine.trim() !== "" ? phrase.ttsEngine.trim() : undefined;
  const mode = watchVoicePhraseVolumeMode(phrase);
  const percent = watchVoicePhraseVolumePercent(phrase);
  const v = VOICE_KEYS.volume;
  const speechBody = html`<fieldset class="vo-rows" ?disabled=${host.busy} aria-label="Speech">
    ${speakersRow(host, `phrase:${id}`, speakers, (sid, on) => host.edit((d) => toggleWatchVoicePhraseSpeaker(d, id, sid, on)),
      speakers.length > 0 ? "This phrase plays only on these."
        : defaults.speakers.length > 0 ? `None picked: the default speakers play (${defaults.speakers.map((s) => nameOf(host.hass, s)).join(", ")}).`
        : "None picked, and no default speakers: set some in Defaults.")}
    ${row(selectField("Voice engine", engine ?? "", engineChoices(host, engine), (value) => set("ttsEngine", value === "" ? undefined : value), { snapBack: true }))}
    ${row(textField("Language", typeof phrase.language === "string" ? phrase.language : "", (value) => set("language", value, true), { placeholder: "The engine's own" }),
      "A language code such as en or de, for an engine that speaks more than one.")}
    ${row(selectField("Speech volume", mode, watchVoiceEnumChoices("TTSPhraseSpeechVolumeMode"), (value) => set("speechVolumeMode", value), { snapBack: true, def: "keepCurrent" }))}
    ${mode === "keepCurrent" ? nothing : row(html`${sliderField("Target volume", percent, (n) => set("speechVolumePercent", n, true), {
        min: v.min, max: v.max, step: v.step, def: v.default, format: (n) => `${Math.round(n)}${v.unit}`,
      })}
      <div class="vo-chips">${v.presets.map((p) => html`<button type="button" class="pe-chip ${percent === p.value ? "on" : ""}"
        aria-pressed=${percent === p.value ? "true" : "false"} @click=${() => set("speechVolumePercent", p.value)}>${p.label} ${p.value}%</button>`)}</div>`)}
  </fieldset>`;
  const index = watchVoicePhrases(host.document).findIndex((p) => watchVoicePhraseId(p).toUpperCase() === id.toUpperCase());
  const count = watchVoicePhrases(host.document).length;
  return html`<div class="vo-edit">
    <div class="vo-pv">${renderVoiceScreen(host)}${previewTools}</div>
    <h5 class="vo-sub">Phrase</h5>${phraseBody}
    <h5 class="vo-sub">Look</h5>${lookBody}
    <h5 class="vo-sub">Speech</h5>${speechBody}
    <div class="vo-acts">
      <button type="button" class="pe-btn" ?disabled=${host.busy || index <= 0} @click=${() => host.edit((d) => moveWatchVoicePhrase(d, id, index - 1))}>${uiIcon("up")}<span>Move up</span></button>
      <button type="button" class="pe-btn" ?disabled=${host.busy || index >= count - 1} @click=${() => host.edit((d) => moveWatchVoicePhrase(d, id, index + 1))}>${uiIcon("down")}<span>Move down</span></button>
      <button type="button" class="pe-btn pe-danger" ?disabled=${host.busy} title="Remove this phrase from the library"
        @click=${() => host.edit((d) => removeWatchVoicePhrase(d, id))}>${uiIcon("delete")}<span>Remove</span></button>
    </div>
    <p class="vo-foot">A menu slot that speaks this phrase keeps pointing at it after an edit. Removing it leaves such a slot with nothing to say.</p>
  </div>`;
}

/** The views' rules, after the shared chrome and the editor's own. */
export const voiceViewStyles = css`
  /* The group: small sections, each a title over a rounded list of rows,
     as the other settings groups have. */
  .vo-group { display: flex; flex-direction: column; gap: 16px; min-width: 0; --wa-lab: 150px; container: vogroup / inline-size; }
  .vo-sec { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
  .vo-sec-h { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 10px; min-height: 22px; padding: 0 2px; }
  .vo-sec-h h4 { margin: 0; font-size: 13px; font-weight: 600; letter-spacing: 0; text-transform: none; color: var(--wa-label, var(--wa-muted)); }
  .vo-count { font-size: 12px; color: var(--wa-faint, var(--wa-muted)); font-variant-numeric: tabular-nums; }
  .vo-linked {
    min-width: 0; max-width: 180px; padding: 1px 8px; border-radius: 999px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    font-size: 11.5px; line-height: 18px; color: var(--wa-accent); background: color-mix(in srgb, var(--wa-accent) 12%, transparent);
  }
  button.vo-mini {
    margin-left: auto; display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 10px; border-radius: 999px;
    border: 1px solid var(--wa-line-strong); background: transparent; color: var(--wa-ink); font: inherit; font-size: 12px; cursor: pointer;
  }
  button.vo-mini svg.ui-icon { width: 13px; height: 13px; }
  button.vo-mini:hover:not(:disabled) { background: var(--wa-hover); }
  button.vo-mini:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  button.vo-mini.on { border-color: var(--wa-accent); background: var(--wa-sel-bg); color: var(--wa-accent); }
  .vo-sec > .pe-dev-menu { margin: 0; box-shadow: none; }
  .vo-foot { margin: -2px 4px 0; font-size: 12px; line-height: 1.45; color: var(--wa-faint, var(--wa-muted)); }

  /* The rounded list and its rows: a hairline between rows, none over the
     first. */
  fieldset.vo-list, fieldset.vo-rows { margin: 0; padding: 0; border: 0; min-width: 0; }
  .vo-list {
    display: flex; flex-direction: column; min-width: 0; border-radius: 14px; overflow: clip;
    background: color-mix(in srgb, var(--wa-ink) 3%, var(--wa-card));
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--wa-ink) 8%, transparent);
  }
  .vo-row { display: flex; flex-direction: column; gap: 3px; min-width: 0; padding: 9px 14px; }
  .vo-list > .vo-row + .vo-row, .vo-rows > .vo-row + .vo-row { border-top: 1px solid color-mix(in srgb, var(--wa-ink) 8%, transparent); }
  .vo-row > .field { min-height: 30px; }
  .vo-row > .field > span:first-child { font-size: 13.5px; color: var(--wa-ink); }
  .vo-row > .field:not(.check, .seg-field, .color, .slider) > :not(:first-child) { max-width: 360px; }
  /* A switch sits at the row's right edge. */
  .vo-row > .field.check, .vo-check > .field.check { grid-template-columns: minmax(0, 1fr) auto; }
  .vo-row > .field.check > input[type=checkbox], .vo-check > .field.check > input[type=checkbox] { justify-self: end; }
  .vo-note { font-size: 12px; line-height: 1.4; color: var(--wa-faint, var(--wa-muted)); }
  .vo-note.warn { color: var(--wa-amber); }
  .vo-stack > .field { grid-template-columns: minmax(0, 1fr); gap: 4px; }
  .vo-stack > .field > * { grid-column: 1; }
  .vo-no-alpha .color-box .alpha { display: none; }
  .vo-no-alpha .color-box { padding-right: 6px; }

  /* A row that opens in place: the speakers. */
  button.vo-open-row {
    display: grid; grid-template-columns: var(--wa-lab) minmax(0, 1fr) auto; align-items: center; gap: 8px; min-height: 30px;
    margin: 0; padding: 0; border: 0; background: none; color: var(--wa-ink); font: inherit; text-align: left; cursor: pointer;
  }
  button.vo-open-row:focus-visible { outline: none; box-shadow: var(--wa-ring); border-radius: 6px; }
  .vo-k { font-size: 13.5px; }
  .vo-v { min-width: 0; font-size: 13px; color: var(--wa-label, var(--wa-muted)); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .vo-chev { display: grid; color: var(--wa-faint, var(--wa-muted)); }
  .vo-chev svg.ui-icon { width: 14px; height: 14px; transition: transform .18s ease; }
  :is(.vo-speakers.open > button.vo-open-row, .vo-phrase.open > button.vo-phrase-row) .vo-chev svg.ui-icon { transform: rotate(90deg); }
  .vo-checks { display: flex; flex-direction: column; margin: 2px 0 4px; padding: 2px 10px; border-radius: 10px; background: color-mix(in srgb, var(--wa-ink) 3%, transparent); }
  .vo-check + .vo-check { border-top: 1px solid color-mix(in srgb, var(--wa-ink) 6%, transparent); }
  .vo-check > .field { padding: 3px 0; }
  .vo-check > .field > span:first-child { font-size: 13px; color: var(--wa-ink); }
  .vo-checks > .vo-checks-h { margin: 8px 0 2px; font-size: 12px; font-weight: 600; color: var(--wa-label, var(--wa-muted)); }
  .vo-checks > .vo-checks-h:first-child { margin-top: 4px; }

  /* A phrase: its icon in a square of its color, its name over its line, a
     chevron; open, its settings under it on a faint well. */
  .vo-phrase + .vo-phrase, .vo-phrase-list + .vo-add { border-top: 1px solid color-mix(in srgb, var(--wa-ink) 8%, transparent); }
  button.vo-phrase-row {
    display: flex; align-items: center; gap: 12px; width: 100%; min-height: 52px; margin: 0; padding: 8px 14px;
    border: 0; background: none; color: var(--wa-ink); font: inherit; text-align: left; cursor: pointer;
  }
  button.vo-phrase-row:hover { background: var(--wa-hover); }
  button.vo-phrase-row:focus-visible { outline: none; box-shadow: inset var(--wa-ring); }
  .vo-phrase.open > button.vo-phrase-row { background: color-mix(in srgb, var(--wa-hue-red) 10%, transparent); }
  .vo-ic {
    flex: none; width: 28px; height: 28px; border-radius: 8px; display: grid; place-items: center; color: #fff;
    background: var(--fill, var(--wa-hue-pink));
    box-shadow: inset 0 0 0 .5px rgb(255 255 255 / .18), 0 1px 2px rgb(0 0 0 / .3);
  }
  .vo-ic svg { width: 15px; height: 15px; display: block; }
  .vo-phrase-t { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
  .vo-phrase-t b { font-size: 14px; font-weight: 540; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .vo-phrase-t small { font-size: 12px; color: var(--wa-faint, var(--wa-muted)); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .vo-phrase-t small.vo-needs { color: var(--wa-amber); }
  button.vo-add {
    display: flex; align-items: center; gap: 10px; width: 100%; min-height: 44px; margin: 0; padding: 0 14px;
    border: 0; background: none; color: var(--wa-accent); font: inherit; font-size: 13.5px; font-weight: 500; text-align: left; cursor: pointer;
  }
  button.vo-add svg.ui-icon { width: 15px; height: 15px; }
  button.vo-add:hover:not(:disabled) { background: var(--wa-hover); }
  button.vo-add:focus-visible { outline: none; box-shadow: inset var(--wa-ring); }
  button.vo-add:disabled { opacity: .45; cursor: default; }
  .vo-glyph-dot { width: 10px; height: 10px; border-radius: 50%; }
  .vo-edit {
    display: flex; flex-direction: column; gap: 6px; padding: 10px 14px 14px; --wa-lab: 120px;
    background: color-mix(in srgb, var(--wa-hue-red) 5%, transparent);
    border-top: 1px solid color-mix(in srgb, var(--wa-hue-red) 20%, transparent);
  }
  .vo-edit > .vo-sub { margin: 8px 2px 0; font-size: 12.5px; font-weight: 600; color: var(--wa-label, var(--wa-muted)); }
  .vo-edit > fieldset.vo-rows {
    display: flex; flex-direction: column; border-radius: 12px; overflow: clip;
    background: var(--wa-card); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--wa-ink) 8%, transparent);
  }
  .vo-edit > fieldset.vo-rows > .vo-row { padding: 8px 12px; }
  .vo-edit > .vo-foot { margin-top: 4px; }
  /* The preview: Pick from List on the watch, then its zoom and facts. */
  .vo-pv { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 6px 0 4px; overflow-x: auto; }
  .vo-chips { display: flex; flex-wrap: wrap; gap: 6px; padding: 2px 0 2px calc(var(--wa-lab) + 8px); }
  .vo-acts { display: flex; flex-wrap: wrap; gap: 6px; padding: 10px 0 0; }
  .vo-acts .pe-btn svg.ui-icon { width: 14px; height: 14px; }
  .pe-chip {
    padding: 3px 10px; border: 1px solid var(--wa-line); border-radius: 999px; background: var(--wa-card); color: var(--wa-ink);
    font: inherit; font-size: 12px; cursor: pointer;
  }
  .pe-chip.on { background: var(--wa-sel-bg); border-color: var(--wa-sel-ring); font-weight: 600; }
  .pe-chip:focus-visible { outline: none; box-shadow: var(--wa-ring); }

  /* Narrow: each row's title over its control; a switch keeps its title
     beside it. */
  @container vogroup (max-width: 440px) {
    .vo-group .vo-row > .field:not(.check) { grid-template-columns: minmax(0, 1fr); gap: 4px; }
    .vo-group .vo-row > .field:not(.check) > * { grid-column: 1 / -1; max-width: none; }
    .vo-group button.vo-open-row { grid-template-columns: auto minmax(0, 1fr) auto; }
    .vo-group .vo-v { text-align: right; }
    .vo-chips { padding-left: 0; }
    .vo-row, button.vo-phrase-row, button.vo-add { padding-left: 12px; padding-right: 12px; }
    .vo-edit { padding: 10px 10px 12px; }
  }
  @media (prefers-reduced-motion: reduce) { .vo-chev svg.ui-icon { transition: none; } }

  /* The watch screen in the preview: Pick from List's phrases. */
  .vo-screen {
    position: relative; flex: none; background: #000; overflow: hidden;
    display: flex; flex-direction: column; gap: calc(6px * var(--vo-s, 1));
    padding: calc(28px * var(--vo-s, 1)) calc(8px * var(--vo-s, 1)) calc(8px * var(--vo-s, 1));
  }
  .vo-screen-title { color: #fff; font-size: calc(13px * var(--vo-s, 1)); font-weight: 700; padding: 0 calc(4px * var(--vo-s, 1)); }
  .vo-screen-note { margin: auto 0; color: rgba(255, 255, 255, .6); font-size: 12px; text-align: center; }
  .vo-say-list { display: grid; grid-template-columns: 1fr 1fr; gap: calc(6px * var(--vo-s, 1)); overflow: hidden; }
  .vo-say {
    margin: 0; padding: calc(6px * var(--vo-s, 1)); border: 0; border-radius: calc(12px * var(--vo-s, 1));
    background: color-mix(in srgb, var(--ink, #888) 20%, #111); color: #fff; cursor: pointer;
    display: flex; flex-direction: column; align-items: center; gap: calc(4px * var(--vo-s, 1)); min-width: 0;
  }
  .vo-say.vo-words { grid-column: span 2; justify-content: center; background: var(--fill, #444); min-height: calc(30px * var(--vo-s, 1)); }
  .vo-say-well { display: grid; place-items: center; width: calc(30px * var(--vo-s, 1)); height: calc(30px * var(--vo-s, 1)); border-radius: 50%; background: var(--fill, #444); }
  .vo-say-well svg { display: block; }
  .vo-say-label, .vo-say-text {
    max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    font-size: calc(10.5px * var(--vo-s, 1)); font-weight: 600; line-height: 1.3;
  }
  .vo-say-text { text-shadow: 0 1px 2px rgba(0, 0, 0, .45); }
  .vo-screen { --vo-mark: color-mix(in srgb, var(--wa-accent) 55%, #fff); }
  .vo-say.on { box-shadow: 0 0 0 2px #000, 0 0 0 4px var(--vo-mark); }
  .vo-say:focus-visible { outline: none; box-shadow: 0 0 0 2px #000, 0 0 0 4px var(--vo-mark), var(--wa-ring); }
`;
