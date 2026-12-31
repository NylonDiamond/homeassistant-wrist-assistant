// What each touch on a tile does, a row for each with a menu: a tap, a slide up,
// a slide across and a hold. The same rows for one tile, for several and for all
// of a kind (`tile-touch.ts` has the rules).

import { html, nothing, type TemplateResult } from "lit";
import { entityField } from "../editors.js";
import type { EntityRef } from "../model.js";
import type { TileSettingsHost } from "./editor-host.js";
import { sameWatchId } from "./edit.js";
import { SLIDE_KEY, SLIDE_NONE, type SlideDevice, type SlideSetup, hostFor, slideKept, slideOnKey, slideSetsAfar, wayIcon, withSlideWay } from "./look-does.js";
import { type WatchPagesDocument, tileEntityId, watchPageTiles } from "./model.js";
import { WATCH_TRIGGER_TARGET_DOMAINS, setKey } from "./tile-settings-model.js";
import { watchTriggerEntityName } from "./tile-settings-options.js";
import { commit, fieldNote } from "./tile-settings.js";
import {
  DEVICE, type Press, type SharedRow, type SlideSide, TOUCH_WORDS, type TouchChoice, type TouchDoes, type TouchRows, USUAL,
  clearTouches, deviceDoes, deviceModes, pressTakes, setPress, sharedRow, slideRow, slideTakes, touchNeeds, touchOldNote, touchRows,
} from "./tile-touch.js";

type Draw = TemplateResult | typeof nothing;
type One = { host: TileSettingsHost; rows: TouchRows };
type Row = Press | SlideSide;

/** Each tile has got its own value: a light that is a slider is no reason for
 * the switch beside it to become one. */
export const applyEach = (host: TileSettingsHost, next: WatchPagesDocument): boolean => (host.applyEach ?? host.apply)(next);

/** The tiles of the page a change is for, each with a host of its own. */
export function hostsOf(alone: TileSettingsHost, ids: readonly string[]): TileSettingsHost[] {
  return watchPageTiles(alone.page).filter((t) => ids.some((id) => sameWatchId(t.id, id))).map((tile) => hostFor(alone, tile));
}

export const writeSlide = (document: WatchPagesDocument, host: TileSettingsHost, value: object): WatchPagesDocument =>
  setKey(document, host.pageId, host.tileId, SLIDE_KEY, () => ({ ...value }));

/** The menu's way to pick a device, also where one is picked already. */
const PICK = "device:new";

/** The rows. `host` is at the level the settings are on, `alone` the tile in
 * hand, `ids` the tiles a change reaches. Nothing where none of them is a
 * device. */
export function renderTouchRows(host: TileSettingsHost, alone: TileSettingsHost, ids: readonly string[]): Draw {
  const each: One[] = hostsOf(alone, ids).flatMap((h) => {
    const rows = touchRows(h.hass, h.tile);
    return rows === undefined ? [] : [{ host: h, rows }];
  });
  if (each.length === 0) return nothing;
  const hass = alone.hass;
  const own = new Set(each.map((e) => tileEntityId(e.host.tile)));
  const nameOf = (on: { entityId: string; name?: string }) => watchTriggerEntityName(on.entityId, on.name, hass.states);
  const every = (test: (rows: TouchRows) => boolean) => each.every((e) => test(e.rows));
  const same = <T>(values: readonly T[]): T | undefined => (values.every((v) => v === values[0]) ? values[0] : undefined);

  const row = (at: Row, shared: SharedRow, hint: string, set: (value: string) => void, setDevice: (ref: EntityRef) => void, under: Draw): TemplateResult => {
    const key = `touch:${at}:${ids.join()}`;
    const picking = alone.uiState.get(key) === true;
    const title = TOUCH_WORDS[at], { value, device } = shared;
    const now = picking ? PICK : value;
    const option = (id: string, label: string) => html`<option value=${id} ?selected=${id === now} .selected=${id === now}>${label}</option>`;
    const takes = at === "tap" || at === "hold" ? pressTakes : (id: string) => slideTakes(hass, id);
    const accept = (id: string) => !own.has(id) && takes(id);
    const pick = (e: Event) => {
      const menu = e.target as HTMLSelectElement, to = menu.value;
      if (to !== PICK) {
        alone.uiState.delete(key);
        set(to);
        return;
      }
      alone.uiState.set(key, true);
      alone.requestUpdate();
      requestAnimationFrame(() => menu.closest(".tp-touch")?.querySelector<HTMLInputElement>(`.tp-pick[data-row=${at}] input`)?.focus());
    };
    const setting = `touch:${at}`;
    return html`<label class="tp-do tp-row4" data-row=${at}>${wayIcon(at)}<span class="tp-w">${title}${hint === "" ? nothing : html`<small>${hint}</small>`}</span>
      <select aria-label=${title} ?disabled=${host.busy} @change=${pick}>${now === undefined ? html`<option value="mixed" disabled selected>Mixed</option>` : nothing}${shared.options.map((o) => (o.value !== DEVICE ? option(o.value, optionWords(o))
        : html`${device === undefined ? nothing : option(DEVICE, nameOf(device))}${option(PICK, o.label)}`))}</select></label>
      ${!picking ? nothing : html`<div class="tp-under tp-pick" data-row=${at}>${entityField({ hass }, "", { entityId: "", displayName: "", domain: "" }, (ref) => {
        if (ref.entityId === "") return;
        if (!accept(ref.entityId)) {
          commit(alone, setting, (d) => d, { reason: own.has(ref.entityId) ? "That is this tile's own device." : at === "tap" || at === "hold" ? "A tap can do nothing with that device." : "A slide can set nothing on that device." });
          return;
        }
        alone.uiState.delete(key);
        commit(alone, setting, (d) => d);
        setDevice(ref);
      }, key, { accept, clearable: false, ...(at === "tap" || at === "hold" ? { domain: WATCH_TRIGGER_TARGET_DOMAINS } : {}) })}${fieldNote(alone, setting)}</div>`}
      ${picking ? nothing : under}`;
  };
  const under = (title: string, choices: readonly TouchChoice[], now: string | undefined, set: (id: string) => void): TemplateResult => html`<label class="tp-do tp-under"><span class="tp-w">${title}</span>
    <select aria-label=${title} ?disabled=${host.busy} @change=${(e: Event) => set((e.target as HTMLSelectElement).value)}>${choices.map((o) => html`<option value=${o.value} ?selected=${o.value === now} .selected=${o.value === now}>${o.label}</option>`)}</select></label>`;

  const press = (at: Press): TemplateResult => {
    const rows = each.map((e) => e.rows[at]), shared = sharedRow(rows);
    const write = (does: TouchDoes | undefined) => {
      host.endCoalesce();
      host.apply(each.reduce((d, e) => setPress(d, host.pageId, e.host.tileId, at, does), host.document));
    };
    const device = shared.device;
    return row(at, shared, "", (value) => {
      if (value === DEVICE) return host.requestUpdate();
      write(value === USUAL || rows.every((r) => r.usual === value) ? undefined : { do: value });
    }, (ref) => write(deviceDoes(ref.entityId, ref.displayName || undefined)),
    device === undefined ? nothing : under(TOUCH_WORDS.does, deviceModes(device.entityId), device.mode, (mode) => write({ do: DEVICE, entityId: device.entityId, mode, ...(device.name === undefined ? {} : { name: device.name }) })));
  };

  const slides = each.flatMap((e) => (e.rows.slide === undefined ? [] : [{ host: e.host, setup: e.rows.slide }]));
  const free = slides.filter((e) => !e.setup.fixed);
  const slide = (at: SlideSide): Draw => {
    if (free.length === 0) return slides.length === each.length ? fixedSlide(at, slides.map((e) => e.setup)) : nothing;
    const rows = free.map((e) => slideRow(e.setup, at)), shared = sharedRow(rows);
    const write = (id: string, device?: SlideDevice) => {
      alone.endCoalesce();
      applyEach(alone, free.reduce((d, e, i) => writeSlide(d, e.host, withSlideWay(slideKept(e.setup), at, id === USUAL ? rows[i]!.usual : id, device)), alone.document));
    };
    const device = shared.device, sets = device === undefined ? [] : slideSetsAfar(hass, device.entityId);
    return row(at, shared, `${TOUCH_WORDS.slideHint}${free.length < ids.length ? `, for the ${free.length} that can` : ""}`, (id) => {
      if (id === DEVICE) return host.requestUpdate();
      write(id);
    }, (ref) => write(DEVICE, { entityId: ref.entityId, sets: slideSetsAfar(hass, ref.entityId)[0]!.id, ...(ref.displayName === "" ? {} : { name: ref.displayName }) }),
    device === undefined || sets.length < 2 ? nothing : under(TOUCH_WORDS.sets, sets.map(({ id, label }) => ({ value: id, label })), device.sets, (id) => write(DEVICE, { entityId: device.entityId, sets: id, ...(device.name === undefined ? {} : { name: device.name }) })));
  };
  const guarded = every((rows) => rows.guarded);
  /** A slide that is the design's alone: no menu. */
  function fixedSlide(at: SlideSide, setups: readonly SlideSetup[]): Draw {
    const says = same(setups.map((s) => (!s.on || s[at] === SLIDE_NONE.id ? "" : s[at] === DEVICE ? nameOf(s[slideOnKey(at)]!) : s.options.find((o) => o.id === s[at])?.label ?? "")));
    return says === undefined || says === "" ? nothing : html`<div class="tp-do tp-row4" data-row=${at}>${wayIcon(at)}<span class="tp-w">${TOUCH_WORDS[at]}<small>${TOUCH_WORDS.slideHint}</small></span><span class="tp-fixed">${says}${guarded ? nothing : html`<small>Set by the design</small>`}</span></div>`;
  }

  const up = slide("up"), side = slide("side");
  const says = same(each.map((e) => e.rows.tap.says));
  const old = touchOldNote(each.flatMap((e) => {
    const needs = touchNeeds(e.host.tile, e.rows);
    return [...(needs.slides ? alone.touchOff?.slides ?? [] : []), ...(needs.touch ? alone.touchOff?.touch ?? [] : [])];
  }));
  const lines = [
    ...(says === undefined ? [] : [`${TOUCH_WORDS.usual}: ${says}`]),
    ...(every((rows) => rows.buttons) ? [TOUCH_WORDS.buttons] : []),
    ...(guarded && free.length === 0 ? [up !== nothing || side !== nothing ? TOUCH_WORDS.guarded : TOUCH_WORDS.unslid] : []),
    // Once the tile lifts the page never turns, so one thing to set is set either way.
    ...(each.some(({ rows: { slide: s, guarded: door } }) => s !== undefined && !s.fixed && !door && s.on && s.up !== SLIDE_NONE.id && s.side === SLIDE_NONE.id) ? [TOUCH_WORDS.either] : []),
    ...(each.some((e) => e.rows.small) ? [TOUCH_WORDS.small] : []),
    ...(old === undefined ? [] : [old]),
  ];
  return html`<div class="tp-touch">
    ${each.length === ids.length ? nothing : html`<p class="tp-line4">For the ${each.length} that can.</p>`}
    ${press("tap")}${up}${side}${press("hold")}
    ${lines.map((line) => html`<p class="tp-line4 ${line === old ? "old" : ""}">${line}</p>`)}
    ${!each.some((e) => e.rows.changed) ? nothing : html`<button type="button" class="tp-reset" ?disabled=${host.busy} @click=${() => {
      host.endCoalesce();
      host.apply(each.reduce((d, e) => clearTouches(d, host.pageId, e.host.tileId), host.document));
    }}>${TOUCH_WORDS.back}</button>`}
  </div>`;
}

const optionWords = (o: TouchChoice): string => (o.usual === true && o.value !== USUAL ? `${o.label} · ${TOUCH_WORDS.usual}` : o.label);
