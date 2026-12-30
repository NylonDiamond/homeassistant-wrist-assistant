// The card of a live tile in its settings: which of its live tiles it is, the
// devices it is with, and its options, all in the words of `live-tiles.json`.
// What a person did not pick is found by itself and shown as such, with the way
// back beside what they did pick ("Fill in by itself").

import { type TemplateResult, css, html, nothing } from "lit";
import type { EntityRef } from "../model.js";
import { checkField, entityField, numberField, segField, textField } from "../editors.js";
import { uiIcon } from "../ui-icons.js";
import { liveBookPicks, liveFolderPicks, livePicksFor } from "./live-asks.js";
import { liveEnergyPrefs } from "./live-energy.js";
import { FOLLOWS_LIGHT_KEY, becomesFollowing } from "./light-color.js";
import { liveEnergyEntities, liveEntityOf, liveFoundRoles, liveRoleEntities } from "./live-home.js";
import {
  LIVE_CONTROL,
  type LiveBookKey,
  type LiveFace,
  type LiveOption,
  type LiveRole,
  type LiveValue,
  liveFacesFor,
  liveIsLook,
  liveMark,
  liveOptionShows,
  liveOptionValue, liveRole,
  liveRoleOffers,
  liveSizeFits,
  liveTileFace,
  liveWhichRoles,
  readLive,
  setLiveFace,
  setLiveOption,
  setLiveRole,
} from "./live-tiles.js";
import { type WatchPage, type WatchPageTile, type WatchPagesDocument, WATCH_SCREENS_KEY, tileEntityId, tileKind, watchPageId, watchPageName, watchPageTiles, watchPagesOf } from "./model.js";
import { type TileSettingsHost, applyMoved, hostDevice, watchLinkDocument } from "./editor-host.js";
import { sameWatchId } from "./edit.js";
import type { SettingMoves, TileSize } from "./page-moving.js";
import { roomAreas } from "./new-page-sheet.js";
import { commit, fieldNote, linkButton, menuField, typed, typedNumber, typingField } from "./tile-settings.js";
import { OWN_DESIGN, type LookDoes, SLIDE_KEY, type SlideWay, hostFor, lookDoes, onePlain, slideIsStart, slideSetup, slideStart, slideStored } from "./look-does.js";
import { WATCH_TILE_CONTROL_ABSENT, setWatchTileControl, watchTileControl } from "./tile-control-model.js";
import { REMOVE, setKey } from "./tile-settings-model.js";
import { watchLinkTargetPages } from "./tile-new.js";
import { type TileLook, type TileLooks, liveLook, tileInLook, tileLookKey, tileLookSize, tileLookSizesInstead, tileLooksFor, tileLooksNote, withTileLook } from "./tile-looks.js";
import { renderLookCards } from "./tile-look-cards.js";
import { bareKey, lookGroups, recommended, sizeOnPage, wearsLook, withLookDress } from "./look-groups.js";

export const LIVE_WORDS = {
  title: "What it shows",
  itself: "Fill in by itself",
  found: "Found by itself",
  energy: "From Home Assistant's Energy settings, by itself",
  energyNone: "Not in Home Assistant's Energy settings. Pick one, or leave it out.",
  energyOff: "Energy is not set up in Home Assistant. Pick one, or leave it out.",
  instead: "What you add here takes the place of those.",
  none: "Nothing found. Pick one, or leave it out.",
  needed: "It needs one of these to show anything.",
  gone: "Not in Home Assistant",
  add: "Add",
  leaveAll: "Leave out",
  own: "By itself",
  show: "Show",
  hide: "Hide",
  first: "None picked, so it shows the first ones of the TV's list.",
  asking: "Asking Home Assistant…",
  noPicks: "Nothing to pick from here.",
  everybody: "Everybody",
  // A baby's tile has room for one.
  firstBaby: "The first one",
  noBook: "The family book cannot be read just now.",
  noFolder: "No folder",
  noFolders: "The folders cannot be read just now.",
  emptyFolders: "No folder of Home Assistant's media has pictures yet. JPG, PNG, WebP and GIF can be shown.",
} as const;

/** Why there is nothing to tick, by the kind of thing. */
const LIVE_NO_PICKS: Readonly<Record<string, string>> = {
  media_player: "The player says what it has while it is on. Open this again then.",
  script: "This script asks for nothing with a short list to turn through.",
};

/** Each list of the family book, with nobody in it, and with one who left. */
const LIVE_BOOK_WORDS: Readonly<Record<LiveBookKey, { none: string; gone: string }>> = {
  kid: { none: "There are no children in the family book yet.", gone: "A child who is not in the book any more" },
  baby: { none: "There is no baby in the family book yet.", gone: "A baby who is not in the book any more" },
  who: { none: "There is nobody with medicines in the family book yet.", gone: "Somebody who is not in the book any more" },
};

/** What a tile of the family book shows is not set here but in the iPhone app,
 * where the tile itself opens it. */
const LIVE_LISTS: Readonly<Record<string, string>> = {
  chores: "Children, jobs and rewards are set in the iPhone app: hold this tile there.",
  starchart: "Children, jobs and rewards are set in the iPhone app: hold this tile there.",
  mealweek: "Dinners are written in the iPhone app: tap a day on this tile there.",
  chalkmenu: "Dinners are written in the iPhone app: tap a day on this tile there.",
  babylog: "Babies and the log are edited in the iPhone app: hold this tile there.",
  babyday: "Babies and the log are edited in the iPhone app: hold this tile there.",
};

/** How many found devices of a role stand by name; the rest are a number. */
const NAMES = 4;

/** The face the tile is drawn as, its entity as Home Assistant has it. */
export function hostLiveFace(host: Pick<TileSettingsHost, "tile" | "hass">): LiveFace | undefined {
  return liveTileFace(host.tile, liveEntityOf(host.hass, tileEntityId(host.tile)));
}

/** The document with the tile on `host` as its live tile: its first face, and
 * where only a person picks one, the first that fits. */
export function withLiveControl(host: TileSettingsHost, document: WatchPagesDocument): WatchPagesDocument {
  const entity = liveEntityOf(host.hass, tileEntityId(host.tile));
  const found = liveFoundRoles(host.hass, entity.entity_id);
  // One picked before is still in `live`, and is taken again.
  const held = readLive(host.tile).face;
  const face = held !== undefined && liveTileFace({ ...host.tile, tileControl: LIVE_CONTROL } as WatchPageTile, entity) !== undefined ? held : liveFacesFor(entity, found)[0]?.id;
  if (face === undefined) return document;
  const made = setLiveFace(document, host.pageId, host.tileId, face, entity, found);
  return made === document ? setWatchTileControl(document, host.pageId, host.tileId, LIVE_CONTROL) : made;
}

/** Why the tile is drawn as a button all the same. */
export function liveSizeNote(host: Pick<TileSettingsHost, "tile" | "device">, face: LiveFace | undefined): string | undefined {
  if (face === undefined) return "This tile has no live tile for its device, so it is drawn as a button. Pick one above.";
  const device = hostDevice(host);
  const columns = Number(host.tile.colSpan), rows = Number(host.tile.rowSpan);
  if (!Number.isFinite(columns) || !Number.isFinite(rows) || liveSizeFits(face, device, columns, rows)) return undefined;
  const sizes = face.size[device].least.map(([c, r], i) => (i === 0 ? `${c} columns by ${r} rows` : `${c} by ${r}`)).join(", or ");
  return `This tile is too small for it, so it is drawn as a button. Make it ${sizes}, or larger.`;
}

function nameOf(host: TileSettingsHost, entityId: string): string {
  const name = host.hass.states[entityId]?.attributes?.friendly_name;
  return typeof name === "string" && name.trim() !== "" ? name.trim() : entityId;
}

const isGone = (host: TileSettingsHost, entityId: string): boolean => host.hass.states[entityId] === undefined && host.hass.entities?.[entityId] === undefined;

/** "Ceiling, Sofa, Shelf and 3 more". */
export function liveNames(names: readonly string[]): string {
  if (names.length <= NAMES + 1) return names.join(", ");
  return `${names.slice(0, NAMES).join(", ")} and ${names.length - NAMES} more`;
}

function renderRole(host: TileSettingsHost, face: LiveFace, role: LiveRole): TemplateResult {
  const { ids, picked } = liveRoleEntities(host.hass, host.tile, face, role);
  const setting = `live:${role.role}`;
  const set = (next: readonly string[] | null) => commit(host, setting, (d) => setLiveRole(d, host.pageId, host.tileId, role, next));
  // The home's own power meters stand in where the settings name none.
  const byEnergy = !picked && role.find[0] === "energy" && (ids.length === 0 || liveEnergyEntities(host.hass, role.role).length > 0);
  // Undefined: the settings are not here yet, so nothing is said of them.
  const prefs = byEnergy ? liveEnergyPrefs(host.hass.connection) : undefined;
  const taken = (entityId: string) => {
    if (!role.domains.includes(tileKind(entityId))) {
      commit(host, setting, (d) => d, { reason: `Pick one that starts with ${role.domains.map((d) => `${d}.`).join(" or ")}` });
      return;
    }
    // One more beside those it found by itself: those are written down with it.
    set(role.many ? [...ids, entityId] : [entityId]);
  };
  const field = (label: string, entityId: string) => entityField({ hass: host.hass }, label, {
    entityId, displayName: entityId === "" ? "" : nameOf(host, entityId), domain: tileKind(entityId),
  } as EntityRef, (next) => { if (next.entityId.trim() !== "" && next.entityId.trim() !== entityId) taken(next.entityId.trim()); }, `pe:ts:live:${host.tileId}:${role.role}`, {
    domain: role.domains, clearable: false, accept: (id: string) => !((picked || role.many) && ids.includes(id)) && liveRoleOffers(role, liveEntityOf(host.hass, id)),
  });
  // Which car it is has nothing to go back to.
  const which = liveWhichRoles(face, host.tile).includes(role);
  const back = picked && !which ? linkButton(LIVE_WORDS.itself, role.find[0] === "ask" ? "Take it off again" : "Let the tile find it again", () => set(null)) : nothing;
  const says = picked ? nothing
    : byEnergy && role.find.length === 1 && prefs !== undefined && ids.length === 0 ? html`<div class="hint keep lv-found">${prefs === null ? LIVE_WORDS.energyOff : LIVE_WORDS.energyNone}</div>`
    : byEnergy ? html`<div class="hint keep lv-found">${ids.length === 0 ? LIVE_WORDS.energy : html`<b>${LIVE_WORDS.energy}</b>: ${liveNames(ids.map((id) => nameOf(host, id)))}`}${role.many ? `. ${LIVE_WORDS.instead}` : ""}</div>`
    : ids.length > 0 ? html`<div class="hint keep lv-found"><b>${LIVE_WORDS.found}</b>${role.many ? html` ${liveNames(ids.map((id) => nameOf(host, id)))}` : nothing}</div>`
    : role.needed ? html`<div class="hint warn keep lv-found" role="status">${LIVE_WORDS.needed}</div>`
    : role.find[0] === "ask" ? nothing
    : html`<div class="hint keep lv-found">${LIVE_WORDS.none}</div>`;
  const head = html`<div class="lv-role-h"><span>${role.label}</span>${role.what === undefined ? nothing : html`<small>${role.what}</small>`}${back}</div>`;
  if (!role.many) {
    const gone = picked && ids[0] !== undefined && isGone(host, ids[0]);
    return html`<div class="lv-role" data-role=${role.role}>${head}${field("", ids[0] ?? "")}
      ${gone ? html`<div class="hint warn keep lv-found" role="status">${LIVE_WORDS.gone}</div>` : says}${fieldNote(host, setting)}</div>`;
  }
  return html`<div class="lv-role" data-role=${role.role}>${head}${says}
    ${picked && ids.length === 0 ? html`<div class="hint keep lv-found">None. The tile leaves this out.</div>` : nothing}
    ${picked ? ids.map((id) => html`<div class="lv-row ${isGone(host, id) ? "gone" : ""}"><span>${nameOf(host, id)}${isGone(host, id) ? html` <em>${LIVE_WORDS.gone}</em>` : nothing}</span>
      <button type="button" class="sp-icon-btn" aria-label="Remove ${nameOf(host, id)}" @click=${() => set(ids.filter((other) => other !== id))}>${uiIcon("delete")}</button></div>`) : nothing}
    <div class="lv-add">${field("", "")}</div>
    ${!picked && (ids.length > 0 || byEnergy) ? html`<div class="lv-acts">
      ${ids.length > 0 ? linkButton("Pick them yourself", "Start from the ones it found", () => set(ids)) : nothing}
      ${role.needed ? nothing : linkButton(LIVE_WORDS.leaveAll, `Show no ${role.label.toLowerCase()}`, () => set([]))}</div>` : nothing}
    ${fieldNote(host, setting)}</div>`;
}

/** What fills a role of the tile, for a choice that goes by it. */
const rolesOf = (host: TileSettingsHost, face: LiveFace) => (name: string) => {
  const role = liveRole(face, name);
  return role === undefined ? [] : liveRoleEntities(host.hass, host.tile, face, role).ids.map((id) => liveEntityOf(host.hass, id));
};

/** The number a tile takes by itself for an option it reads from the device,
 * as far as the panel can say. */
function ownNumber(host: TileSettingsHost, face: LiveFace, option: LiveOption): number | undefined {
  const entity = liveEntityOf(host.hass, tileEntityId(host.tile));
  const type = liveOptionValue(face, host.tile, "type", entity, rolesOf(host, face));
  const pick = face.set.find((one) => one.key === "type")?.choices?.find((choice) => choice.value === type);
  if (option.key === "low" || option.key === "high") {
    // The table's °F are turned for a sensor in °C, as the tile does.
    const own = pick?.good?.[option.key];
    return own !== undefined && pick?.unit === "°F" && entity.attributes?.unit_of_measurement === "°C" ? Math.round(((own - 32) / 1.8) * 2) / 2 : own;
  }
  return option.key === "heat" ? pick?.heat : undefined;
}

function renderOption(host: TileSettingsHost, face: LiveFace, option: LiveOption): TemplateResult | typeof nothing {
  const tile = host.tile;
  const entity = liveEntityOf(host.hass, tileEntityId(tile));
  if (!liveOptionShows(face, tile, option, entity)) return nothing;
  const setting = `liveSet:${option.key}`;
  const stored = readLive(tile).set[option.key];
  const value = liveOptionValue(face, tile, option.key, entity, rolesOf(host, face));
  const set = (next: LiveValue | null, typing = false) => commit(host, setting, (d) => setLiveOption(d, host.pageId, host.tileId, option, next), typing ? { typing: true } : {});
  const why = option.why === undefined ? nothing : html`<div class="hint ts-under">${option.why}</div>`;
  switch (option.kind) {
    case "choice": {
      const choices = option.choices ?? [];
      const auto = option.auto === true;
      const own = auto ? liveOptionValue(face, { ...tile, live: { ...(tile.live as object), set: {} } } as WatchPageTile, option.key, entity, rolesOf(host, face)) : undefined;
      if (choices.length <= 3 && !auto) return html`${segField(option.label, String(value ?? ""), choices.map((c) => [c.value, c.label] as [string, string]), (v) => set(v), typeof option.default === "string" ? { def: option.default } : {})}${why}`;
      const ownLabel = choices.find((c) => c.value === own)?.label;
      return html`${menuField(option.label, {
        options: [...(auto ? [{ value: "", label: ownLabel === undefined ? LIVE_WORDS.own : `${LIVE_WORDS.own} (${ownLabel})` }] : []), ...choices.map((c) => ({ value: c.value, label: c.label }))],
        selected: auto && stored === undefined ? "" : String(value ?? ""),
      }, (v) => set(v === "" ? null : v))}${why}`;
    }
    case "switch":
      return html`${checkField(option.label, value === true, (on) => set(on))}${why}`;
    case "number": {
      const own = option.auto === true ? ownNumber(host, face, option) : typeof option.default === "number" ? option.default : undefined;
      const held = typeof stored === "number" ? stored : undefined;
      return html`${typingField(host, setting, numberField(option.label, typedNumber(typed(host, setting), held), (v) => set(v ?? null, true), {
        optional: true, def: null,
        placeholder: own === undefined ? LIVE_WORDS.own : String(own),
        ...(option.min === undefined ? {} : { min: option.min }), ...(option.max === undefined ? {} : { max: option.max }),
        ...(option.step === undefined ? {} : { step: option.step }), ...(option.unit === undefined ? {} : { unit: option.unit }),
      }), held)}${why}`;
    }
    case "area": {
      const areas = roomAreas(host.hass);
      const none = option.needed === true ? "Pick a room" : "The whole home";
      const known = typeof value === "string" ? areas.some((a) => a.id === value) : true;
      return html`${menuField(option.label, {
        options: [{ value: "", label: none, ...(option.needed === true ? { disabled: true } : {}) },
          ...(known ? [] : [{ value: String(value), label: "A room that is gone", disabled: true }]), ...areas.map((a) => ({ value: a.id, label: a.name }))],
        selected: typeof value === "string" ? value : "",
      }, (v) => set(v === "" ? null : v))}${option.needed === true && value === undefined ? html`<div class="hint warn ts-under" role="status">Pick the room this tile is for.</div>` : why}`;
    }
    case "book": {
      const key = option.key as LiveBookKey;
      const { picks, asking } = liveBookPicks(host, key);
      const held = typeof value === "string" ? value : "";
      const known = held === "" || picks?.some((one) => one.value === held) === true;
      // While nobody can say who it is, it is not said to be gone.
      const now = picks === undefined ? (asking ? LIVE_WORDS.asking : "The one picked before") : LIVE_BOOK_WORDS[key].gone;
      const says = asking ? undefined : picks === undefined ? LIVE_WORDS.noBook : picks.length === 0 ? LIVE_BOOK_WORDS[key].none : undefined;
      return html`${menuField(option.label, {
        options: [{ value: "", label: key === "baby" ? LIVE_WORDS.firstBaby : LIVE_WORDS.everybody }, ...(known ? [] : [{ value: held, label: now, disabled: true }]), ...(picks ?? []).map((one) => ({ value: one.value, label: one.name }))],
        selected: held,
      }, (v) => set(v === "" ? null : v))}${says === undefined ? nothing : html`<div class="hint ts-under" role="status">${says}</div>`}`;
    }
    case "folder": {
      const { picks, asking } = liveFolderPicks(host);
      const held = typeof value === "string" ? value : "";
      const known = held === "" || picks?.some((one) => one.value === held) === true;
      const says = asking ? undefined : picks === undefined ? LIVE_WORDS.noFolders : picks.length === 0 ? LIVE_WORDS.emptyFolders : undefined;
      return html`${menuField(option.label, {
        options: [{ value: "", label: LIVE_WORDS.noFolder }, ...(known ? [] : [{ value: held, label: picks === undefined ? (asking ? LIVE_WORDS.asking : "The one picked before") : "A folder that is gone", disabled: true }]),
          ...(picks ?? []).map((one) => ({ value: one.value, label: one.count === undefined ? one.name : `${one.name} (${one.count})` }))],
        selected: held,
      }, (v) => set(v === "" ? null : v))}${says === undefined ? why : html`<div class="hint ts-under" role="status">${says}</div>`}`;
    }
    case "page": {
      const pages = watchLinkTargetPages(watchLinkDocument(host), host.pageId, "pageLink");
      const known = typeof value !== "string" || pages.some((p) => watchPageId(p)?.toUpperCase() === value.toUpperCase());
      return html`${menuField(option.label, {
        options: [{ value: "", label: pages.length === 0 ? "There is no other page" : "Pick a page", disabled: true },
          ...(known ? [] : [{ value: String(value), label: host.pageInHome?.(String(value)) === undefined ? "A page that is gone" : watchPageName(host.pageInHome(String(value))!) }]),
          ...pages.map((p) => ({ value: watchPageId(p) ?? "", label: watchPageName(p) }))],
        selected: known ? pages.map((p) => watchPageId(p) ?? "").find((id) => typeof value === "string" && id.toUpperCase() === value.toUpperCase()) ?? "" : String(value),
      }, (v) => { if (v !== "") set(v.toUpperCase()); })}${why}`;
    }
    case "text":
      return html`${renderText(host, setting, option, typeof value === "string" ? value : "", (v) => set(v, true))}${why}`;
    case "date":
      return html`<label class="field"><span>${option.label}</span>
        <input type="date" .value=${typeof value === "string" ? value : ""} @change=${(e: Event) => {
          const day = (e.target as HTMLInputElement).value;
          // A year is typed one number at a time: "0002" is not done yet.
          if (day === "" || day >= "1000") set(day === "" ? null : day, true);
        }} @blur=${() => host.endCoalesce()} /></label>${why}`;
    case "several":
    case "steps": {
      // Steps are the ones to leave out, so a tick is a step that is done.
      const steps = option.kind === "steps";
      const type = steps ? face.set.find((one) => one.key === "type")?.choices?.find((c) => c.value === liveOptionValue(face, tile, "type", entity, rolesOf(host, face)))?.steps ?? [] : [];
      const rows = steps ? type.map((s) => ({ value: s.key, label: s.label })) : (option.choices ?? []).map((c) => ({ value: c.value, label: c.label }));
      const now = Array.isArray(value) ? value : [];
      const order = (list: readonly string[]) => [...rows.map((r) => r.value).filter((v) => list.includes(v)), ...list.filter((v) => !rows.some((r) => r.value === v))];
      return html`<div class="ts-sub-h"><span>${steps ? "What it does" : option.label}</span></div>
        ${rows.map((row) => checkField(row.label, now.includes(row.value) !== steps, () => set(order(now.includes(row.value) ? now.filter((v) => v !== row.value) : [...now, row.value]))))}${why}`;
    }
    case "marks": {
      const text = Array.isArray(value) ? value.map(markText).join(", ") : "";
      return html`${typingField(host, setting, textField(option.label, typed(host, setting) ?? text, (v) => {
        const marks = marksFrom(v);
        if (marks !== undefined) set(marks, true);
      }, { placeholder: "Sit 29, Stand 42" }))}${why}`;
    }
    case "sources": {
      const { picks, asking } = livePicksFor(host, face, option, entity);
      const now = Array.isArray(value) ? value : [];
      // The ticked ones first, in their order, though the list has them no more.
      const all = [...now.map((held) => picks.find((pick) => pick.value === held) ?? { value: held, name: held }), ...picks.filter((pick) => !now.includes(pick.value))];
      const max = option.max ?? Infinity;
      const none = asking ? LIVE_WORDS.asking : LIVE_NO_PICKS[tileKind(entity.entity_id)] ?? LIVE_WORDS.noPicks;
      return html`<div class="ts-sub-h"><span>${option.label}</span></div>
        ${all.length === 0 ? html`<div class="hint" role=${asking ? "status" : nothing}>${none}</div>` : nothing}
        <div class=${all.length > 12 ? "lv-picks" : nothing}>${all.map((pick) => checkField(pick.name, now.includes(pick.value), (on) => {
          if (max === 1) set(on ? [pick.value] : []);
          else if (!on || now.length < max) set(on ? [...now, pick.value] : now.filter((held) => held !== pick.value));
        }))}</div>
        ${now.length === 0 && all.length > 0 && !liveIsLook(face) ? html`<div class="hint keep">${LIVE_WORDS.first}</div>` : nothing}${why}`;
    }
    case "entities": {
      const now = Array.isArray(value) ? value : [];
      const offers = new Set(face.with.flatMap((role) => liveRoleEntities(host.hass, tile, face, role).ids));
      return html`<div class="ts-sub-h"><span>${option.label}</span></div>
        ${now.map((id) => html`<div class="lv-row ${isGone(host, id) ? "gone" : ""}"><span>${nameOf(host, id)}</span>
          <button type="button" class="sp-icon-btn" aria-label="Remove ${nameOf(host, id)}" @click=${() => set(now.filter((other) => other !== id))}>${uiIcon("delete")}</button></div>`)}
        <div class="lv-add">${entityField({ hass: host.hass }, "", { entityId: "", displayName: "", domain: "" } as EntityRef, (next) => { if (next.entityId.trim() !== "") set([...now, next.entityId.trim()]); }, `pe:ts:live:${host.tileId}:${option.key}`, {
          domain: [...new Set(face.with.flatMap((role) => role.domains))], clearable: false, accept: (id: string) => !now.includes(id) && offers.has(id),
        })}</div>${why}`;
    }
  }
}

/** Words a person types. What is typed stays as it is until the box is left, so
 * a space at its end is not taken off under the finger. A password hides, with a
 * button that shows it. */
function renderText(host: TileSettingsHost, setting: string, option: LiveOption, stored: string, set: (value: string) => void): TemplateResult {
  const shown = `lv:shown:${host.tileId}:${option.key}`;
  const open = option.secret !== true || host.uiState.get(shown) === true;
  const id = `lv-${option.key}`;
  const toggle = () => {
    if (open) host.uiState.delete(shown);
    else host.uiState.set(shown, true);
    host.requestUpdate();
  };
  return typingField(host, setting, html`<div class="field"><label for=${id}>${option.label}</label>
    <span class="lv-text"><input id=${id} type=${open ? "text" : "password"} .value=${typed(host, setting) ?? stored} maxlength=${option.max ?? nothing}
      autocomplete=${option.secret === true ? "new-password" : "off"} autocapitalize=${option.secret === true ? "none" : nothing} spellcheck="false"
      @input=${(e: Event) => set((e.target as HTMLInputElement).value)} />
    ${option.secret !== true ? nothing : html`<button type="button" class="lv-show" aria-pressed=${open ? "true" : "false"} aria-label=${`${open ? LIVE_WORDS.hide : LIVE_WORDS.show} the ${option.label.toLowerCase()}`} @click=${toggle}>${open ? LIVE_WORDS.hide : LIVE_WORDS.show}</button>`}</span></div>`);
}

/** "Sit 29" from the stored "Sit=29". */
export function markText(mark: string): string {
  const read = liveMark(mark);
  return read === undefined ? mark : `${read.name} ${read.value}`;
}

/** The stored marks of what is typed: "Sit 29, Stand 42". Undefined while a
 * part has no number yet. */
export function marksFrom(text: string): string[] | undefined {
  const parts = text.split(/[,\n]/).map((part) => part.trim()).filter((part) => part !== "");
  const marks = parts.map((part) => /^(.*?)[\s=:]+(-?[0-9]+(?:\.[0-9]+)?)$/.exec(part));
  return marks.every((m) => m !== null && m[1]!.trim() !== "") ? marks.map((m) => `${m![1]!.trim()}=${m![2]!}`) : undefined;
}

/** A plain tile that is a button is the same design as its slider. */
function lookNow(host: TileSettingsHost, looks: TileLooks): string | undefined {
  const now = tileLookKey(host.tile, liveEntityOf(host.hass, tileEntityId(host.tile)));
  if ([...looks.live, ...looks.plain].some((l) => l.key === now)) return now;
  return now === "plain:slider" || now === `plain:${WATCH_TILE_CONTROL_ABSENT}` ? looks.plain.find((l) => l.name === OWN_DESIGN)?.key : now;
}

const plainWas = (tileId: string): string => `lv:plain:${tileId}`;

/** What a tile's slide becomes in another design. One a person picked goes
 * along; the one a new slider starts with does not, so the design brings its
 * own. A button that was in another design for a while comes back as one. */
function keepSlide(host: TileSettingsHost, document: WatchPagesDocument, tileId: string, was: WatchPageTile, look: TileLook): WatchPagesDocument {
  const control = watchTileControl(was);
  const plain = control === "slider" || control === WATCH_TILE_CONTROL_ABSENT;
  if (plain) host.uiState.set(plainWas(tileId), control);
  // A light's tile that becomes a simple one follows its light, unless a person
  // picked a color for it. The color a new tile comes with is no pick.
  const picked = host.styles !== undefined && (host.styles.here(["color"]) || host.styles.follows(["color"]));
  if (look.name === OWN_DESIGN && !picked && becomesFollowing(was)) document = setKey(document, host.pageId, tileId, FOLLOWS_LIGHT_KEY, () => true);
  if (look.name !== OWN_DESIGN) return slideIsStart(host.hass, was) ? setKey(document, host.pageId, tileId, SLIDE_KEY, () => REMOVE) : document;
  if (!plain && host.uiState.get(plainWas(tileId)) === WATCH_TILE_CONTROL_ABSENT) return setWatchTileControl(document, host.pageId, tileId, WATCH_TILE_CONTROL_ABSENT);
  const start = plain || host.slidesOff !== undefined || slideStored(was) !== undefined || look.control !== "slider" ? undefined : slideStart(host.hass, tileEntityId(was));
  return start === undefined ? document : setKey(document, host.pageId, tileId, SLIDE_KEY, () => start);
}

const RECT = ["gridCol", "gridRow", "colSpan", "rowSpan"] as const;
type Rects = Map<string, (number | undefined)[]>;
const rectsOf = (page: WatchPage): Rects => new Map(((page as unknown as { items?: readonly WatchPageTile[] }).items ?? []).map((t) => [String(t.id), RECT.map((k) => t[k] as number | undefined)]));
const sameRects = (a: Rects, b: Rects) => a.size === b.size && [...a].every(([id, r]) => b.get(id)?.every((v, i) => v === r[i]) === true);

interface Tried { ids: string; before: Rects; after: Rects }

/** Trying designs starts each time from the page as it stood before the first
 * one, so a tile and its neighbors get their size and place back. Anything the
 * person moves in between is the new start. Each try is kept, so the start is
 * still known after Undo. */
function fromBefore(host: TileSettingsHost, ids: string, make: (document: WatchPagesDocument) => { next: WatchPagesDocument } & Pick<SettingMoves, "sizes" | "instead">): void {
  const key = `pane:before:${host.pageId}`;
  const tried = (host.uiState.get(key) as readonly Tried[] | undefined) ?? [];
  const now = rectsOf(host.page);
  const before = [...tried].reverse().find((one) => one.ids === ids && sameRects(one.after, now))?.before ?? now;
  let start = host.document;
  if (before !== now) for (const [id, rect] of before) RECT.forEach((k, i) => { if (now.get(id)?.[i] !== rect[i]) start = setKey(start, host.pageId, id, k, () => rect[i]); });
  const { next, ...moves } = make(start);
  applyMoved(host, next, moves);
  host.uiState.set(key, [...tried.filter((one) => one.ids === ids && one.before === before).slice(-30), { ids, before, after: rectsOf(host.page) }]);
}

/** What a design does, with the ways picked for this tile. */
function doesAsSet(host: TileSettingsHost, entityId: string, look: TileLook, isNow: boolean): LookDoes {
  const does = lookDoes(host.hass, entityId, look);
  if (look.face === undefined && look.name !== OWN_DESIGN) return does;
  // The others show the ways picked here too: a slide goes with the tile.
  if (!isNow && (slideStored(host.tile) === undefined || slideIsStart(host.hass, host.tile))) return does;
  const set = slideSetup(host.hass, isNow || look.face !== undefined ? host.tile : { ...host.tile, tileControl: look.control } as WatchPageTile, look);
  if (set === undefined || (set.fixed && set.on)) return does;
  const way = (id: string): SlideWay | undefined => (set.on ? set.options.find((one) => one.id === id) : undefined);
  const { up: _up, side: _side, ...rest } = does;
  const up = way(set.up), side = way(set.side);
  return { ...rest, ...(up === undefined ? {} : { up }), ...(side === undefined ? {} : { side }) };
}

/** The design a tile is in, and what a finger does on it. */
export function lookDoesNow(host: TileSettingsHost): { look: TileLook; does: LookDoes } | undefined {
  const looks = looksOf(host);
  const now = lookNow(host, looks);
  const look = [...looks.live, ...looks.plain].find((l) => l.key === now);
  return look === undefined ? undefined : { look, does: lookDoes(host.hass, tileEntityId(host.tile), look) };
}

/** The looks the tile's device has, with the one the tile has when it fits no
 * more: offline, say. */
function looksOf(host: TileSettingsHost): TileLooks {
  const every = tileLooksFor(host.hass, tileEntityId(host.tile), host.looksOff === undefined, host.subjectsOff === undefined);
  const looks = onePlain(host.hass, tileEntityId(host.tile), every);
  const now = hostLiveFace(host);
  return now === undefined || looks.live.some((look) => look.face === now) ? looks : { ...looks, live: [liveLook(now), ...looks.live] };
}

/** The name of the design the tile is in. */
export function lookNameNow(host: TileSettingsHost): string | undefined {
  const looks = looksOf(host);
  const all = [...looks.live, ...looks.plain];
  const now = lookNow(host, looks);
  return all.find((look) => look.key === now)?.name;
}

const tileIn = (document: WatchPagesDocument, pageId: string, tileId: string): WatchPageTile | undefined => {
  const page = watchPagesOf(document).find((p) => sameWatchId(p.id, pageId));
  return page === undefined ? undefined : watchPageTiles(page).find((t) => sameWatchId(t.id, tileId));
};

/** Puts the tile in the design whose parts are all a person's own. */
export function buildYourOwn(host: TileSettingsHost): (() => void) | undefined {
  const look = looksOf(host).plain.find((l) => l.name === OWN_DESIGN);
  if (look === undefined || host.busy) return undefined;
  return () => {
    host.endCoalesce();
    fromBefore(host, host.tileId, (document) => {
      const size = tileLookSize(look, hostDevice(host), tileIn(document, host.pageId, host.tileId) ?? host.tile);
      return { next: keepSlide(host, withTileLook(host.hass, document, host.pageId, host.tileId, look), host.tileId, host.tile, look), sizes: size === undefined ? [] : [size] };
    });
  };
}

/** The designs as pictures: every look of the tile's device, drawn with it, the
 * one in use marked. Undefined where there is nothing to choose. */
export function renderLooks(host: TileSettingsHost, title: string, all?: readonly WatchPageTile[]): TemplateResult | undefined {
  const looks = looksOf(host);
  if (looks.live.length + looks.plain.length < 2) return undefined;
  const entityId = tileEntityId(host.tile);
  const entity = liveEntityOf(host.hass, entityId);
  const one = lookNow(host, looks);
  // Several tiles: the one they all have, if they do.
  const now = all !== undefined && all.some((t) => { const h = hostFor(host, t); return lookNow(h, looksOf(h)) !== one; }) ? undefined : one;
  const device = hostDevice(host);
  const { items: _items, [WATCH_SCREENS_KEY]: _screens, ...page } = host.page as WatchPage & Record<string, unknown>;
  const tiles = all ?? [host.tile];
  const isOn = (look: TileLook): boolean => bareKey(look) === now && tiles.every((t) => wearsLook(look, t, host.page));
  const pick = (look: TileLook) => {
    if (host.busy || isOn(look)) return;
    host.endCoalesce();
    fromBefore(host, tiles.map((t) => String(t.id)).join(), (document) => {
      let next = document;
      const sizes: TileSize[] = [], now = tiles.map((tile) => tileIn(document, host.pageId, String(tile.id)) ?? tile);
      for (const tile of tiles) {
        const id = String(tile.id);
        const size = tileLookSize(look, device, tileIn(document, host.pageId, id) ?? tile);
        if (size !== undefined) sizes.push(size);
        next = keepSlide(host, withLookDress(withTileLook(host.hass, next, host.pageId, id, look), host.pageId, id, look, host.page), id, tile, look);
      }
      return { next, sizes, instead: tileLookSizesInstead(look, device, now) };
    });
  };
  return html`<div class="lv-looks"><div class="ts-sub-h"><span>${title}</span><small>${[...looks.live, ...looks.plain].find((look) => look.key === now)?.name}</small></div>${renderLookCards({
    device, kind: tileKind(entityId), frame: host.pictureFrame, does: (look: TileLook) => doesAsSet(host, entityId, look, bareKey(look) === now), best: recommended(host.hass, entityId, looks)?.key,
    groups: lookGroups(host.hass, entityId, looks, host.page, device, host.tile, now), label: title, disabled: host.busy, note: host.liveOff === undefined ? tileLooksNote(host, entityId) : undefined,
    deps: [entity, host.tile, host.icons, host.pictureKey],
    sample: (look) => {
      // A button that is in another design for a while comes back as one.
      const back = look.name === OWN_DESIGN && host.tile.tileControl === LIVE_CONTROL && host.uiState.get(plainWas(String(host.tile.id ?? ""))) === WATCH_TILE_CONTROL_ABSENT;
      const made = tileInLook(host.hass, host.tile, back ? { ...look, control: WATCH_TILE_CONTROL_ABSENT } : look, device);
      const { dress: _dress, ...bare } = made as WatchPageTile & Record<string, unknown>;
      const tile = { ...bare, ...(look.dress === undefined ? {} : { dress: look.dress }), ...sizeOnPage(host.page, look, device, tileKind(entityId)) } as WatchPageTile;
      return { page: { ...page, items: [tile] } as unknown as WatchPage, tile };
    },
    on: isOn,
    press: pick,
  })}</div>`;
}

/** What a tile is about goes before how it looks. */
const WHOSE: readonly string[] = ["area", "book"];

export function renderLive(host: TileSettingsHost): TemplateResult {
  const face = hostLiveFace(host);
  const note = liveSizeNote(host, face);
  return html`<div class="lv-card">
    ${face === undefined ? nothing : html`<div class="hint keep">${face.for}</div>`}
    ${note === undefined ? nothing : html`<div class="hint warn keep" role="status">${note}</div>`}
    ${face === undefined || !Object.hasOwn(LIVE_LISTS, face.id) ? nothing : html`<div class="hint keep">${LIVE_LISTS[face.id]}</div>`}
    ${face === undefined ? nothing : html`
      ${face.set.filter((option) => WHOSE.includes(option.kind)).map((option) => renderOption(host, face, option))}
      ${face.set.filter((option) => !WHOSE.includes(option.kind)).map((option) => renderOption(host, face, option))}
      ${face.with.map((role) => renderRole(host, face, role))}`}
  </div>`;
}

export const liveSettingsStyles = css`
  .lv-card { display: flex; flex-direction: column; gap: 4px; }
  .lv-role { display: flex; flex-direction: column; gap: 2px; padding: 8px 0 4px; border-top: 1px solid var(--wa-line); }
  .lv-role-h { display: flex; align-items: baseline; gap: 8px; min-height: 24px; font-size: 12.5px; color: var(--wa-ink); }
  .lv-role-h > small { flex: 1; min-width: 0; color: var(--wa-muted); font-size: 11.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .lv-role-h > .ts-link { margin-left: auto; flex: none; }
  .lv-role .field.entity-field { display: block; padding: 0; }
  .lv-role .field.entity-field > span:first-child, .lv-add .field.entity-field > span:first-child { display: none; }
  .lv-add .field.entity-field { display: block; padding: 0; }
  .lv-found { padding: 0; }
  .lv-found b { font-weight: 600; color: var(--wa-ink); }
  .lv-row { display: flex; align-items: center; gap: 6px; min-height: 28px; font-size: 12.5px; }
  .lv-row > span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .lv-row em { font-style: normal; font-size: 11.5px; color: var(--wa-amber); }
  .lv-acts { display: flex; gap: 14px; }
  .lv-picks { max-height: 300px; overflow: auto; overscroll-behavior: contain; padding-right: 4px; }
  .lv-looks { min-width: 0; padding-bottom: 6px; }
  .lv-looks > .ts-sub-h { margin-bottom: 6px; }
  .lv-looks > .ts-sub-h > small { margin-left: auto; font-size: 12px; font-weight: 500; color: var(--wa-muted); }
  .lv-text { display: flex; align-items: center; gap: 6px; min-width: 0; }
  .lv-text > input { flex: 1; min-width: 0; }
  button.lv-show {
    flex: none; min-height: 26px; padding: 0 9px; border: 1px solid var(--wa-line); border-radius: 8px; background: none;
    font: inherit; font-size: 12px; font-weight: 600; color: var(--wa-ink); cursor: pointer;
  }
  button.lv-show:hover { border-color: var(--wa-line-strong); }
  button.lv-show:focus-visible { outline: none; box-shadow: var(--wa-ring); }
`;
