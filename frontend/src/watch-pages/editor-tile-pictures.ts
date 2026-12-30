// The selected tile drawn in its settings: the Look card's big tile with a
// button over each of its parts, each look's picture, the states at the card's
// head, and the rows under the settings' head and at their foot.
//
// Functions of the element (`EditorTilePicturesHost`).

import { html, nothing, type TemplateResult } from "lit";
import { uiIcon } from "../ui-icons.js";
import { repeat } from "lit/directives/repeat.js";
import { REFERENCE_CASE, caseForScreenSize } from "../renderer.js";
import { testControlFor } from "../test-controls.js";
import { drawnAs } from "../page-kind.js";
import { sameWatchId } from "./edit.js";
import { type WatchPage, type WatchPageTile, isVirtualTileKind, tileEntityId, tileKind, tileGeometry, watchPagesOf } from "./model.js";
import { BINARY_WORDS, type WatchPagePreviewInput, renderWatchTileFace, watchTileStatesAs } from "./preview.js";
import { watchPreviewLayout, watchPreviewSideInset } from "./preview.js";
import { phonePagesScreen } from "../phone-frame.js";
import { renderTileFoot } from "./tile-head.js";
import { watchTriedTile } from "./picture-choice.js";
import { ArrangeBenchTile, type FlowStage, isFlowPart, lookTileIsWide, partName } from "./arrange-bench.js";
import { type PartAiming, arrangeAiming, partDrag, partSizeDrag, pickPart } from "./arrange-drag.js";
import { flowZones } from "./arrange-snap.js";
import { type ArrangeStagePart, arrangePickedPart } from "./arrange-model.js";
import type { TileSettingsHost } from "./editor-host.js";
import { type SelectedTilePicture, HEAD_TILE_MAX_SCALE, tileIdOf } from "./editor-shared.js";
import { type EditorTopHost, tileActs } from "./editor-top.js";
import { gesturePage } from "./editor-gestures.js";
import type { EditorStageHost } from "./editor-stage.js";
import type { WaPageEditor } from "./page-editor.js";

/** What the tile's pictures read on `<wa-page-editor>`. */
export type EditorTilePicturesHost = Pick<WaPageEditor,
  | "arrangeLookPictures" | "contextPages" | "deleteTile" | "draft" | "duplicateTile" | "editingOff"
  | "gesture" | "groupActions" | "hass" | "hoverState" | "levels" | "liveStates" | "multiPicked"
  | "renderGoMenu" | "oneLookOn" | "phoneLayoutOf" | "pickerCatalog" | "pictureOwnerOf" | "previewInput" | "previewKind"
  | "previewStates" | "screenLookVersion" | "setTestValue" | "testStates" | "tileSettingsHost"
  | "stacked" | "uiState"> & Pick<HTMLElement, "clientWidth"> & EditorTopHost & EditorStageHost;

/** The Look card's big tile fits this box: a wide tile over the looks, any
 * other beside them. */
const BIG_WIDE = { width: 320, height: 150 } as const;
const BIG_BESIDE = { width: 150, height: 190 } as const;
/** What stands beside that box in a phone's sheet: the paddings around it. */
const BIG_SHEET_SIDES = 92;
/** A small tile is drawn this large at most there. */
const BIG_MAX_SCALE = 6;

/** The shortest and narrowest a part's box is on screen, so a thin bar can be
 * pressed. */
const PART_MIN_PIXELS = 14;
/** The picture of a look. */
const LOOK_BOX = { width: 66, height: 46 } as const;
/** A tile wider than this many times its height is drawn that wide in a look's
 * picture, or its parts would be too small to tell apart. */
const LOOK_WIDEST = 2.2;
/** The box a state's tile is drawn in, in the Look card's strip of states. */
const LOOK_STATE_W = 84;

const LOOK_STATE_H = 48;

/** The dashed places over the big tile while a part is held, the one it would
 * go to lit. */
function renderPartZones(stage: FlowStage, s: number, aiming: PartAiming): TemplateResult | typeof nothing {
  if (!aiming.zones) return nothing;
  const px = (v: number) => Math.round(v * s * 100) / 100;
  return html`${flowZones({ content: stage.content, low: stage.flow.low }).map(({ spot, rect }) => {
    const on = aiming.spot !== undefined && (stage.flow.low ? aiming.spot[1] === spot[1] : aiming.spot === spot);
    return html`<i class="lk-zone ${on ? (aiming.bad === true ? "bad" : "on") : ""}" aria-hidden="true"
      style=${`left:${px(stage.inset + rect.x)}px;top:${px(stage.inset + rect.y)}px;width:${px(rect.width)}px;height:${px(rect.height)}px`}></i>`;
  })}`;
}

/** A button over each part of the big tile: a press picks it and drags it, and
 * with the focus on it the arrow keys move it. The picked one has a dot on its
 * corner, which sizes it. */
function renderPartBoxes(settings: TileSettingsHost, tile: WatchPageTile, bench: ArrangeBenchTile, s: number): TemplateResult {
  const { stage } = bench;
  const tools = settings.parts;
  if (stage === undefined || tools === undefined) return html``;
  const picked = arrangePickedPart(settings.uiState, settings.tileId);
  const px = (v: number) => Math.round(v * s * 100) / 100;
  // What the press works on is the tile as stored, read when it comes.
  const press = (e: PointerEvent, make: typeof partDrag, part: ArrangeStagePart) => tools.press(e, (screen) => {
    const draw = tools.draw();
    return draw === undefined ? undefined : make(settings, new ArrangeBenchTile(draw), part, screen, { x: e.clientX, y: e.clientY });
  });
  // The bar and the button under the words, which take a press where they
  // cross.
  const order = [...bench.shown].sort((a, b) => Number(isFlowPart(a)) - Number(isFlowPart(b)));
  return html`${repeat(order, (part) => part, (part) => {
    const r = stage.parts[part]!;
    const width = Math.max(px(r.width), PART_MIN_PIXELS), height = Math.max(px(r.height), PART_MIN_PIXELS);
    const left = px(stage.inset + r.x + r.width / 2) - width / 2, top = px(stage.inset + r.y + r.height / 2) - height / 2;
    const on = part === picked;
    const name = partName(tile, part);
    return html`<button type="button" class="lk-part ${on ? "on" : ""}" data-p=${part} aria-pressed=${on ? "true" : "false"}
        aria-label=${`${name}. Drag to move it, or use the arrow keys`} title=${name} ?disabled=${settings.busy}
        style=${`left:${left}px;top:${top}px;width:${width}px;height:${height}px`}
        @pointerdown=${(e: PointerEvent) => press(e, partDrag, part)}
        @click=${(e: MouseEvent) => { if (e.detail === 0) pickPart(settings, part); }}></button>
      ${on ? html`<span class="lk-size-dot" title="Drag to change its size" aria-hidden="true" style=${`left:${left + width}px;top:${top + height}px`}
        @pointerdown=${(e: PointerEvent) => press(e, partSizeDrag, part)}></span>` : nothing}`;
  })}`;
}

/** The top card's last row:
 * Duplicate, Copy look, Paste look and Remove (`renderTileFoot`). */
export function renderTileFootRow(host: EditorTilePicturesHost, page: WatchPage, tile: WatchPageTile, resetLook?: () => void): TemplateResult | typeof nothing {
  const settings = host.tileSettingsHost(page, tile);
  if (settings === undefined) return nothing;
  const acts = tileActs(host, page, tile);
  const id = typeof tile.id === "string" ? tile.id : "";
  const actions = html`
    <button type="button" class="ghost pe-strip-dup" ?disabled=${acts.dupRefusal !== undefined} title=${acts.dupRefusal ?? "Duplicate the tile"}
      @click=${() => host.duplicateTile()}>Duplicate</button>
    ${id === "" ? nothing : host.renderGoMenu(page, [id], "ghost", acts.delRefusal)}`;
  const remove = id === "" ? nothing : html`<button type="button" class="ghost pe-strip-del pe-del-tile" ?disabled=${acts.delRefusal !== undefined}
      title=${acts.delRefusal ?? "Remove the tile (Delete or Backspace)"} @click=${() => host.deleteTile(id)}>Remove</button>`;
  return renderTileFoot(settings, { actions, resetLook, remove });
}

/**
 * The selected tile as the stage draws it: on the device the page is drawn
 * on, and while a resize runs in the shape the handle asks for. The tile
 * comes back with any choice being tried, a held part where it would land
 * among them. Undefined for a tile with no place on the page.
 */
export function selectedTilePicture(host: EditorTilePicturesHost, page: WatchPage, tile: WatchPageTile): SelectedTilePicture | undefined {
  const g = host.gesture;
  const shown = gesturePage(g) ?? page;
  const id = tileIdOf(tile);
  const kind = drawnAs(host.previewKind);
  const phone = host.phoneLayoutOf(undefined, shown);
  const screen = phone !== undefined ? phonePagesScreen(phone) : (caseForScreenSize(host.pictureOwnerOf(host.previewKind)?.screen_size) ?? REFERENCE_CASE).screen;
  const appVersion = host.screenLookVersion(host.previewKind);
  const sideInset = watchPreviewSideInset({ ...(phone === undefined ? {} : { phone }), page: shown, appVersion });
  const layout = watchPreviewLayout(shown, screen, { flat: true, sideInset });
  const placed = layout.tiles.find((t) => t.tile === tile) ?? layout.tiles.find((t) => sameWatchId(tileIdOf(t.tile), id));
  if (placed === undefined || !(placed.width > 0 && placed.height > 0)) return undefined;
  const tried = watchTriedTile(host.uiState, id);
  const here = tileGeometry(placed.tile);
  const drawn = tried !== undefined
    ? { ...tried, gridCol: here.col, gridRow: here.row, colSpan: here.colSpan, rowSpan: here.rowSpan }
    : placed.tile;
  return { kind, shown, screen, phone, appVersion, layout, placed, drawn };
}

/** What `selectedTilePicture`'s tile is drawn with at `scale`: the stage's
 * states, symbols and renders, with that picture's page, device and look. */
export function selectedTileInput(host: EditorTilePicturesHost, page: WatchPage, picture: SelectedTilePicture, scale: number): WatchPagePreviewInput {
  const pages = host.draft === undefined ? [page] : watchPagesOf(host.contextPages(host.draft.document));
  const { phone: _phone, ...rest } = host.previewInput(picture.shown, pages, picture.screen, scale);
  return {
    ...rest,
    appVersion: picture.appVersion,
    ...(picture.phone === undefined ? {} : { phone: picture.phone }),
  };
}

/**
 * The Look card's big tile: the selected tile as the stage draws it (its live
 * values, a state tried, a choice pointed at), larger, with a button over each
 * of its parts. Nothing while a tile is carried or pulled on the stage, with
 * several picked, or for a tile with no place.
 */
export function renderArrangePicture(host: EditorTilePicturesHost, page: WatchPage, tile: WatchPageTile, as?: { box: { width: number; height: number }; on: boolean }): TemplateResult | typeof nothing {
  const g = host.gesture;
  const free = host.oneLookOn() && !host.multiPicked && !host.editingOff(page)
    && !(g?.started === true && g.kind !== "part");
  const settings = free ? host.levels.hands(page) : undefined;
  const picture = settings === undefined ? undefined : selectedTilePicture(host, page, tile);
  if (settings === undefined || picture === undefined) return nothing;
  const { layout, placed, drawn } = picture;
  const cell = { width: placed.width, height: placed.height };
  const box = as?.box ?? (lookTileIsWide(cell) ? BIG_WIDE : BIG_BESIDE);
  const inputAt = (scale: number): WatchPagePreviewInput => {
    const input = selectedTileInput(host, page, picture, scale);
    return as?.on === true ? pairInput(input, drawn, "on") : input;
  };
  const room = host.stacked && host.clientWidth > 0 ? host.clientWidth - BIG_SHEET_SIDES : box.width;
  const s = Math.min(Math.min(box.width, room) / cell.width, box.height / cell.height, BIG_MAX_SCALE);
  const bench = new ArrangeBenchTile({ tile: drawn, cell, input: inputAt(1), unit: layout.unit });
  const aiming = g?.kind === "part" && g.started ? arrangeAiming(host.uiState) : undefined;
  return html`<span class="pe-head-tile lk-face ${aiming === undefined ? "" : "held"}" data-ghost=${aiming !== undefined && isFlowPart(aiming.part) ? aiming.part : nothing} data-w=${cell.width} data-scale=${s}
    style=${`width:${Math.round(cell.width * s)}px;height:${Math.round(cell.height * s)}px`}>${
    renderWatchTileFace(drawn, cell, inputAt(s), layout.unit)}${
    aiming !== undefined && bench.stage !== undefined ? renderPartZones(bench.stage, s, aiming) : nothing}${
    aiming === undefined ? renderPartBoxes(settings, tile, bench, s) : nothing}</span>`;
}

/** "unavailable" as the card says it. */
const stateWords = (state: string): string => {
  const words = state.replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
};

// ── the tile on and off, both at once ─────────────────────────────

/** What on and off are called, for the kinds that have both. */
const PAIR_WORDS: Readonly<Record<string, readonly [string, string]>> = {
  light: ["On", "Off"], switch: ["On", "Off"], input_boolean: ["On", "Off"], fan: ["On", "Off"], automation: ["On", "Off"], siren: ["On", "Off"], remote: ["On", "Off"], humidifier: ["On", "Off"],
  cover: ["Open", "Closed"], valve: ["Open", "Closed"], lock: ["Locked", "Unlocked"], media_player: ["Playing", "Off"], vacuum: ["Cleaning", "Docked"], lawn_mower: ["Mowing", "Docked"],
  person: ["Home", "Away"], device_tracker: ["Home", "Away"], timer: ["Running", "Idle"], climate: ["On", "Off"], alarm_control_panel: ["Armed", "Disarmed"],
};
/** The states those two stand for, so the menu lists only the others. */
const PAIR_STATES: ReadonlySet<string> = new Set(["on", "off", "open", "closed", "locked", "unlocked", "playing", "cleaning", "docked", "mowing", "home", "not_home", "active", "idle", "armed_home", "disarmed", "unknown"]);

function pairWords(host: EditorTilePicturesHost, tile: WatchPageTile): readonly [string, string] | undefined {
  const entityId = tileEntityId(tile);
  const kind = tileKind(entityId);
  if (kind === "binary_sensor") return BINARY_WORDS[String(host.hass?.states?.[entityId]?.attributes?.device_class ?? "")] ?? ["On", "Off"];
  return PAIR_WORDS[kind];
}

/** `input` with the tile's device on, or off, whatever it is now. */
function pairInput(input: WatchPagePreviewInput, tile: WatchPageTile, as: "on" | "off"): WatchPagePreviewInput {
  const id = tileEntityId(tile);
  const states = watchTileStatesAs(tile, input.states, as);
  const now = states?.[id];
  // Kinds the all-on picture leaves as they are.
  const word = as === "on" ? ({ binary_sensor: "on", humidifier: "on", device_tracker: "home" } as Readonly<Record<string, string>>)[tileKind(id)] : undefined;
  return { ...input, stateMode: "live", states: word === undefined || now === undefined ? states : { ...states, [id]: { ...now, state: word } } };
}

/** The tile's preview over its settings: on and off side by side, or one over
 * the other for a wide tile. Another state picked from the menu stands there
 * alone, and on the page. One picture for a tile with no on and off. */
export function renderTilePair(host: EditorTilePicturesHost, page: WatchPage, tile: WatchPageTile): { wide: boolean; faces: readonly { word: string; face: TemplateResult | typeof nothing }[]; menu: TemplateResult | typeof nothing } | undefined {
  const words = pairWords(host, tile);
  const picture = words === undefined ? undefined : selectedTilePicture(host, page, tile);
  if (words === undefined || picture === undefined) return undefined;
  const entityId = tileEntityId(tile);
  const real = host.hass?.states?.[entityId];
  const tried = host.testStates.get(entityId);
  const { layout, placed, drawn } = picture;
  const wide = placed.width > placed.height * 1.9;
  const box = wide ? { width: 330, height: 86 } : { width: 168, height: 150 };
  const still = (as: "on" | "off", key: string) => {
    const kept = host.gesture?.started === true ? host.arrangeLookPictures.get(key) : undefined;
    if (kept !== undefined) return kept;
    const s = Math.min(box.width / placed.width, box.height / placed.height, BIG_MAX_SCALE);
    const out = html`<span class="pe-head-tile" style=${`width:${Math.round(placed.width * s)}px;height:${Math.round(placed.height * s)}px`}>${
      renderWatchTileFace(drawn, { width: placed.width, height: placed.height }, pairInput(selectedTileInput(host, page, picture, s), drawn, as), layout.unit)}</span>`;
    host.arrangeLookPictures.set(key, out);
    return out;
  };
  const id = tileIdOf(tile);
  const control = testControlFor(entityId, real, tried);
  const others = control.kind !== "choice" ? [] : control.options.filter((o) => !PAIR_STATES.has(o));
  const both = `${words[0]} and ${words[1].toLowerCase()}`;
  const menu = others.length === 0 || host.multiPicked ? nothing : html`<label class="tp-other ${tried === undefined ? "" : "on"}" title="See the tile in another state">${uiIcon("more")}<select aria-label="See the tile in another state"
      @change=${(e: Event) => { host.hoverState = undefined; host.setTestValue(entityId, (e.target as HTMLSelectElement).value || undefined); }}>
      <option value="" ?selected=${tried === undefined}>${both}</option>
      ${others.map((o) => html`<option value=${o} ?selected=${o === tried}>${stateWords(o)}</option>`)}
    </select></label>`;
  if (tried !== undefined && others.includes(tried)) {
    const big = wide ? box : { width: 230, height: 150 };
    const face = renderArrangePicture(host, page, tile, { box: big, on: false });
    return { wide, menu, faces: [{ word: stateWords(tried), face: face === nothing ? renderLookStateFace(host, page, tile, tried, big) : face }] };
  }
  const on = renderArrangePicture(host, page, tile, { box, on: true });
  return { wide, menu, faces: [{ word: words[0], face: on === nothing ? still("on", `${id}:pair:on`) : on }, { word: words[1], face: still("off", `${id}:pair:off`) }] };
}

/** At the Look card's head: the words the tile's entity can say, to see how the
 * tile looks with each, shared with the states under the stage. Two or three
 * stand side by side, more in a menu. Nothing for an entity with no known set of
 * words, whose value is slid or typed under the stage. */
export function renderArrangeStates(host: EditorTilePicturesHost, tile: WatchPageTile): TemplateResult | typeof nothing {
  const entityId = tileEntityId(tile);
  if (entityId === "" || host.multiPicked || isVirtualTileKind(tileKind(entityId))) return nothing;
  const real = host.hass?.states?.[entityId]?.state;
  const pinned = host.testStates.get(entityId);
  const control = testControlFor(entityId, host.hass?.states?.[entityId], pinned);
  if (control.kind !== "choice") return nothing;
  // Unknown looks as unavailable does.
  const options = control.options.filter((o) => o !== "unknown" || o === real || o === pinned);
  // With nothing kept, the previews draw a tile lit unless they follow the home.
  const shown = pinned ?? (host.liveStates || !options.includes("on") ? real : "on");
  const pick = (state: string) => {
    host.hoverState = undefined;
    host.setTestValue(entityId, state === pinned || state === "" ? undefined : state);
  };
  if (options.length > 3) {
    return html`<select class="lk-state-menu" aria-label="Look at it when it is" title="Look at it when it is"
      @change=${(e: Event) => pick((e.target as HTMLSelectElement).value)}>
      <option value="" ?selected=${pinned === undefined}>${real === undefined ? "Now" : `Now: ${stateWords(real)}`}</option>
      ${options.map((o) => html`<option value=${o} ?selected=${o === pinned}>${stateWords(o)}</option>`)}
    </select>`;
  }
  return html`<div class="lk-states" role="group" aria-label="Look at it when it is">${options.map((o) => html`<button type="button" class=${o === shown ? "on" : ""}
    aria-pressed=${o === shown ? "true" : "false"} title=${o === pinned ? "Kept in the previews. Click to go back to what they show" : `See the tile when it is ${stateWords(o).toLowerCase()}`}
    @click=${() => pick(o)}>${stateWords(o)}</button>`)}</div>`;
}

/**
 * One look in the Look card: the selected tile drawn small with `make` over
 * it. While a drag runs the one it drew before stands, so a drag does not draw
 * eight more tiles on every move.
 */
export function renderArrangeLookPicture(host: EditorTilePicturesHost, page: WatchPage, tile: WatchPageTile, key: string, make: (tile: WatchPageTile) => WatchPageTile): TemplateResult | typeof nothing {
  const cacheKey = `${tileIdOf(tile)}:${key}`;
  if (host.gesture?.started === true) {
    const kept = host.arrangeLookPictures.get(cacheKey);
    if (kept !== undefined) return kept;
  }
  const picture = selectedTilePicture(host, page, tile);
  if (picture === undefined) return nothing;
  const { layout, placed, drawn } = picture;
  const cell = { width: Math.min(placed.width, placed.height * LOOK_WIDEST), height: placed.height };
  const s = Math.min(LOOK_BOX.width / cell.width, LOOK_BOX.height / cell.height, HEAD_TILE_MAX_SCALE);
  const input = selectedTileInput(host, page, picture, s);
  const out = html`<span class="pe-head-tile" style=${`width:${Math.round(cell.width * s)}px;height:${Math.round(cell.height * s)}px`}>${
    renderWatchTileFace(make(drawn), cell, input, layout.unit)}</span>`;
  host.arrangeLookPictures.set(cacheKey, out);
  return out;
}

/** The state the page shows a tile in now, for a small picture of it: the one
 * Home Assistant or a try gives it, or, with Live off, none, which draws it on. */
export function tileStateNow(host: EditorTilePicturesHost, tile: WatchPageTile): string | undefined {
  const id = tileEntityId(tile);
  return id === "" || !host.liveStates ? undefined : host.previewStates()?.[id]?.state;
}

/**
 * The selected tile drawn small in `state`, for the Look card's strip of
 * states; in the state the previews show when `state` is undefined. As a
 * look's card, the one drawn before stands while a drag runs.
 */
export function renderLookStateFace(host: EditorTilePicturesHost, page: WatchPage, tile: WatchPageTile, state: string | undefined, box: { width: number; height: number } = { width: LOOK_STATE_W, height: LOOK_STATE_H }): TemplateResult | typeof nothing {
  const cacheKey = `${tileIdOf(tile)}:state:${state ?? ""}:${box.width}x${box.height}`;
  if (host.gesture?.started === true) {
    const kept = host.arrangeLookPictures.get(cacheKey);
    if (kept !== undefined) return kept;
  }
  const picture = selectedTilePicture(host, page, tile);
  if (picture === undefined) return nothing;
  const { layout, placed, drawn } = picture;
  const s = Math.min(box.width / placed.width, box.height / placed.height, HEAD_TILE_MAX_SCALE);
  const base = selectedTileInput(host, page, picture, s);
  const id = tileEntityId(tile);
  const entity = base.states?.[id];
  // The tile's own look is the one it has lit, whatever state the previews
  // hold: Home Assistant's own state for it, drawn as on.
  const live = host.hass?.states?.[id];
  const rest = new Set(base.testedIds ?? []);
  rest.delete(id);
  const own: WatchPagePreviewInput = { ...base, stateMode: "all-on", testedIds: rest, states: live === undefined ? base.states : { ...base.states, [id]: live } };
  const input: WatchPagePreviewInput = id === "" ? base : state === undefined ? own : {
    ...base,
    states: { ...base.states, [id]: entity !== undefined ? { ...entity, state } : { entity_id: id, state, attributes: {}, last_changed: "", last_updated: "" } },
    testedIds: new Set([...(base.testedIds ?? []), id]),
  };
  const out = html`<span class="pe-head-tile" style=${`width:${Math.round(placed.width * s)}px;height:${Math.round(placed.height * s)}px`}>${
    renderWatchTileFace(drawn, { width: placed.width, height: placed.height }, input, layout.unit)}</span>`;
  host.arrangeLookPictures.set(cacheKey, out);
  return out;
}
