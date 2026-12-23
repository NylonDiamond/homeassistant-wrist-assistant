// The selected tile drawn large in its settings: the Arrangement section's
// live tile with the parts that are dragged on it, each look's card, the strip
// of states, and the rows under the card's head and at its foot.
//
// Functions of the element (`EditorTilePicturesHost`).

import { html, nothing, type TemplateResult } from "lit";
import { REFERENCE_CASE, caseForScreenSize } from "../renderer.js";
import { testControlFor } from "../test-controls.js";
import { sameWatchId } from "./edit.js";
import { type WatchPage, type WatchPageTile, isVirtualTileKind, type WatchScreen, otherWatchScreen, tileGeometry, tileEntityId, tileKind, tileKindLabel, watchPageId, watchPagesOf } from "./model.js";
import { type WatchPagePreviewInput, renderWatchTileFace, watchTileOneLookModel, watchPreviewTileLabel } from "./preview.js";
import { phonePageShowsTitle, watchPreviewLayout, watchPreviewSideInset } from "./preview.js";
import { phoneModelForScreenSize, phonePageLookOf, phonePagesLayout, phoneTopRowTakesRoom, phonePagesScreen } from "../phone-frame.js";
import { renderTileFoot, renderTileHead } from "./tile-head.js";
import { watchTriedTile } from "./picture-choice.js";
import { renderTileGroupLine } from "./group-settings.js";
import { ARRANGE_GRID } from "./arrange-snap.js";
import type { OneLookPreviewModel } from "./one-look/render.js";
import { watchTileArrange } from "./tile-settings-model.js";
import { type ArrangeStageParts, arrangePickedPart, arrangeStageParts, arrangeStartFor } from "./arrange-model.js";
import { ARRANGE_PARTS, type ArrangePart, type TileArrange } from "./one-look/arrange.js";
import { type SelectedTilePicture, HEAD_TILE_MAX_SCALE, screenDrawnPage, withArrange, tileIdOf } from "./editor-shared.js";
import { type EditorTopHost, tileActs } from "./editor-top.js";
import { type EditorStageHost, renderStateChips } from "./editor-stage.js";
import type { WaPageEditor } from "./page-editor.js";

/** What the tile's pictures read on `<wa-page-editor>`. */
export type EditorTilePicturesHost = Pick<WaPageEditor,
  | "arrangeLookPictures" | "contextPages" | "deleteTile" | "draft" | "duplicateTile" | "editingOff"
  | "gesture" | "gestures" | "groupActions" | "hass" | "layoutArrange" | "multiPicked" | "onPartPointerDown"
  | "oneLookOn" | "phoneLayoutOf" | "pickerCatalog" | "pictureOwnerOf" | "previewInput" | "previewKind"
  | "previewStates" | "renderTileScreens" | "screenLookVersion" | "testStates" | "tileSettingsHost"
  | "uiState"> & EditorTopHost & EditorStageHost;

/** The Arrangement section's live tile, which the parts are dragged on, is
 * larger: as large as fits this box. */
const ARRANGE_TILE_W = 300;
const ARRANGE_TILE_H = 150;
/** A small tile is drawn this large at most there, so its parts can be grabbed. */
const ARRANGE_TILE_MAX_SCALE = 6;

/** The shortest a part's box is drawn on screen, so a thin bar can be pressed. */
const ARRANGE_PART_MIN_PIXELS = 12;
/** A look's card in that section. */
const ARRANGE_LOOK_W = 72;
const ARRANGE_LOOK_H = 44;
/** The box a state's tile is drawn in, in the Look card's strip of states. */
const LOOK_STATE_W = 84;
/** The box the side card's head draws the selected tile in, CSS px. */
const HEAD_TILE_BOX = { width: 112, height: 84 } as const;

const LOOK_STATE_H = 48;

const PART_WORDS: Readonly<Record<ArrangePart, string>> = { icon: "icon", name: "name", state: "state", bar: "bar", button: "button" };

/** The grid a part snaps to over a tile's face, and the lines the part being
 * dragged has landed on. */
function renderArrangeGrid(host: EditorTilePicturesHost, stage: ArrangeStageParts, s: number): TemplateResult {
  const g = host.gesture;
  const guides = g?.kind === "part" && g.started ? g.guides : {};
  const px = (v: number) => Math.round(v * s * 100) / 100;
  return html`<span class="pe-arr-grid" aria-hidden="true"
    style=${`left:${px(stage.inset)}px;top:${px(stage.inset)}px;width:${px(stage.size.width)}px;height:${px(stage.size.height)}px;border-radius:${px(stage.radius)}px;background-size:calc(100% / ${ARRANGE_GRID.across}) calc(100% / ${ARRANGE_GRID.down})`}>
    ${guides.x === undefined ? nothing : html`<i class="pe-arr-guide x" style=${`left:${px(guides.x)}px`}></i>`}
    ${guides.y === undefined ? nothing : html`<i class="pe-arr-guide y" style=${`top:${px(guides.y)}px`}></i>`}
  </span>`;
}

/** A box over each part `stage` holds, drawn at scale `s`, on the Inside the
 * tile section's live tile: a press picks the part and drags it. */
function renderPartBoxes(host: EditorTilePicturesHost, id: string, stage: ArrangeStageParts, s: number, base?: TileArrange): TemplateResult {
  const g = host.gesture;
  const picked = arrangePickedPart(host.uiState, id);
  const px = (v: number) => Math.round(v * s * 100) / 100;
  return html`${ARRANGE_PARTS.map((part) => {
    const r = stage.parts[part];
    if (r === undefined) return nothing;
    const on = part === picked;
    const word = PART_WORDS[part];
    // A thin part, the bar above all, still gets a box a pointer can press.
    const height = Math.max(px(r.height), ARRANGE_PART_MIN_PIXELS);
    const top = px(stage.inset + r.y + r.height / 2) - height / 2;
    return html`<span class="pe-part ${on ? "on" : ""} ${on && g?.kind === "part" && g.started ? "dragging" : ""}" data-part=${part} aria-hidden="true"
      title=${`Drag to move the ${word}.`}
      style=${`left:${px(stage.inset + r.x)}px;top:${top}px;width:${px(r.width)}px;height:${height}px`}
      @pointerdown=${(e: PointerEvent) => host.onPartPointerDown(e, id, part, { stage, scale: s, ...(base === undefined ? {} : { base }) })}></span>`;
  })}`;
}

/**
 * The first row of the top card (`tile-head.ts`): the way back to the page's
 * settings, the tile's Name, its Tile on chips, how many parts are changed and Reset all,
 * Duplicate, Copy look, Paste look and Delete, and the group line while the
 * tile is in a group. With no host (no draft yet), the way back alone.
 */
export function renderTileStrip(host: EditorTilePicturesHost, page: WatchPage, tile: WatchPageTile, _pages: readonly WatchPage[], bench = false): TemplateResult {
  // The line the head keeps what is changed and Reset all on.
  const path = html``;
  const settings = host.tileSettingsHost(page, tile);
  if (settings === undefined) return html`<div class="pe-strip"><div class="ts-head ts-root" role="group" aria-label="Tile"></div></div>`;
  return html`<div class="pe-strip">${renderTileHead(settings, {
    path,
    // The live tile is the picture where the Layout section leads.
    ...(bench ? {} : { picture: renderLookStateFace(host, page, tile, undefined, HEAD_TILE_BOX) }),
    below: host.editingOff(page) ? nothing : renderTileGroupLine(settings, host.groupActions),
    screens: host.editingOff(page) ? nothing : host.renderTileScreens(page, tile),
  })}</div>`;
}

/** The top card's last row: what is changed with Reset all, then
 * Duplicate, Copy look, Paste look and Delete (`renderTileFoot`). */
export function renderTileFootRow(host: EditorTilePicturesHost, page: WatchPage, tile: WatchPageTile): TemplateResult | typeof nothing {
  const settings = host.tileSettingsHost(page, tile);
  if (settings === undefined) return nothing;
  const acts = tileActs(host, page, tile);
  const id = typeof tile.id === "string" ? tile.id : "";
  const actions = html`
    <button type="button" class="ghost pe-strip-dup" ?disabled=${acts.dupRefusal !== undefined} title=${acts.dupRefusal ?? "Duplicate the tile"}
      @click=${() => host.duplicateTile()}>Duplicate</button>`;
  const remove = id === "" ? nothing : html`<button type="button" class="ghost pe-strip-del pe-del-tile" ?disabled=${acts.delRefusal !== undefined}
      title=${acts.delRefusal ?? "Delete the tile from every device (Delete or Backspace)"} @click=${() => host.deleteTile(id)}>Delete tile</button>`;
  return renderTileFoot(settings, { actions, remove });
}

/**
 * The selected tile as the picture being edited draws it: the picture the
 * handles are on (`clickedScreen`), or the other when the tile is not on
 * that one, on the device that picture's title names, with that screen's
 * own places (`screenDrawnPage`). While a resize runs, the shape the handle
 * asks for. The tile comes back with those places in its fields, the
 * arrangement a part drag asks for and any choice being tried. Undefined
 * for a tile with no place on either. With `only`, that picture alone.
 */
export function selectedTilePicture(host: EditorTilePicturesHost, page: WatchPage, tile: WatchPageTile, only?: WatchScreen): SelectedTilePicture | undefined {
  const g = host.gesture;
  const raw = g?.kind === "resize" && g.started && g.preview !== undefined ? g.preview.page : page;
  const id = tileIdOf(tile);
  const clicked = host.gestures.clickedScreen;
  for (const kind of only === undefined ? [clicked, otherWatchScreen(clicked)] : [only]) {
    const owner = host.pictureOwnerOf(kind);
    const phone = kind === host.previewKind ? host.phoneLayoutOf(undefined, raw)
      : kind === "iphone" ? phonePagesLayout(phoneModelForScreenSize(owner?.screen_size, owner?.platform), { look: phonePageLookOf(undefined), titleRow: phoneTopRowTakesRoom(undefined, phonePageShowsTitle(raw)) })
      : undefined;
    const screen = phone !== undefined ? phonePagesScreen(phone) : (caseForScreenSize(owner?.screen_size) ?? REFERENCE_CASE).screen;
    const appVersion = host.screenLookVersion(kind);
    const sideInset = watchPreviewSideInset({ ...(phone === undefined ? {} : { phone }), page: raw, appVersion });
    const shown = screenDrawnPage(raw, kind);
    const layout = watchPreviewLayout(shown, screen, { flat: true, sideInset });
    const placed = layout.tiles.find((t) => t.tile === tile) ?? layout.tiles.find((t) => sameWatchId(tileIdOf(t.tile), id));
    if (placed === undefined || !(placed.width > 0 && placed.height > 0)) continue;
    const tried = watchTriedTile(host.uiState, id);
    const here = tileGeometry(placed.tile);
    const drawn = tried !== undefined
      ? { ...tried, gridCol: here.col, gridRow: here.row, colSpan: here.colSpan, rowSpan: here.rowSpan }
      : g?.kind === "part" && sameWatchId(g.tileId, id) ? withArrange(placed.tile, g.arrange) : placed.tile;
    return { kind, shown, screen, phone, appVersion, layout, placed, drawn };
  }
  return undefined;
}

/** What `selectedTilePicture`'s tile is drawn with at `scale`: the stage's
 * states, symbols and renders, with that picture's page, device and look.
 * The other kind's picture reads no device settings (`companionInput`). */
export function selectedTileInput(host: EditorTilePicturesHost, page: WatchPage, picture: SelectedTilePicture, scale: number): WatchPagePreviewInput {
  const pages = host.draft === undefined ? [page] : watchPagesOf(host.contextPages(host.draft.document));
  const { phone: _phone, ...rest } = host.previewInput(picture.shown, pages, picture.screen, scale);
  return {
    ...rest,
    appVersion: picture.appVersion,
    ...(picture.phone === undefined ? {} : { phone: picture.phone }),
    ...(picture.kind === host.previewKind ? {} : { behavior: undefined }),
  };
}

/**
 * The Arrangement section's live tile: the selected tile as large as fits
 * `ARRANGE_TILE_W` by `ARRANGE_TILE_H`, drawn as the stage draws it (Live
 * preview, a state tried), with its parts as boxes to pick and drag, as on
 * the stage, only larger. An iPhone tile whose size gives it a layout of few
 * parts is drawn from what it draws now (`arrangeStartFor`), so it has parts
 * to grab; nothing is written until one moves. Nothing while another drag
 * runs, or for a tile with no place.
 */
export function renderArrangePicture(host: EditorTilePicturesHost, page: WatchPage, tile: WatchPageTile): TemplateResult | typeof nothing {
  host.layoutArrange = undefined;
  const g = host.gesture;
  const free = host.oneLookOn(watchPageId(page)) && !host.multiPicked && !host.editingOff(page)
    && !(g?.started === true && g.kind !== "part");
  if (!free) return nothing;
  // The picture being edited, or the other where only that one can place
  // the parts: a short watch tile keeps its row, and its iPhone tile moves.
  const id = tileIdOf(tile);
  let shown: { picture: SelectedTilePicture; input: WatchPagePreviewInput; s: number; stage: ArrangeStageParts | undefined; start: TileArrange | undefined } | undefined;
  for (const kind of [host.gestures.clickedScreen, otherWatchScreen(host.gestures.clickedScreen)]) {
    const picture = selectedTilePicture(host, page, tile, kind);
    if (picture === undefined) continue;
    const { placed, layout, drawn } = picture;
    const s = Math.min(ARRANGE_TILE_W / placed.width, ARRANGE_TILE_H / placed.height, ARRANGE_TILE_MAX_SCALE);
    const input = selectedTileInput(host, page, picture, s);
    const cell = { width: placed.width, height: placed.height };
    const start = kind === "iphone" && watchTileArrange(drawn) === undefined ? arrangeStartFor(watchTileOneLookModel(drawn, cell, input, layout.unit)) : undefined;
    const stage = arrangeStageParts(start === undefined ? drawn : withArrange(drawn, start), cell, input, layout.unit);
    if (shown === undefined || (shown.stage === undefined && stage !== undefined)) shown = { picture, input, s, stage, start };
    if (stage !== undefined) break;
  }
  if (shown === undefined) return nothing;
  const { picture, input, s, stage, start } = shown;
  const { layout, placed, drawn } = picture;
  host.layoutArrange = stage === undefined ? undefined : { tileId: id, stage, scale: s, ...(start === undefined ? {} : { base: start }) };
  return html`<span class="pe-head-tile ${stage === undefined ? "" : "arr"}" style=${`width:${Math.round(placed.width * s)}px;height:${Math.round(placed.height * s)}px`}>${
    renderWatchTileFace(start === undefined ? drawn : withArrange(drawn, start), { width: placed.width, height: placed.height }, input, layout.unit)}${stage === undefined ? nothing : html`${renderArrangeGrid(host, stage, s)}${renderPartBoxes(host, id, stage, s, start)}`}</span>`;
}

/** Under the section's live tile: the words its entity can say, to see how
 * each fits, as the states to try under the stage do and shared with them.
 * Nothing for an entity with no known set of words. */
export function renderArrangeStates(host: EditorTilePicturesHost, tile: WatchPageTile): TemplateResult | typeof nothing {
  const entityId = tileEntityId(tile);
  if (entityId === "" || host.multiPicked || isVirtualTileKind(tileKind(entityId))) return nothing;
  const real = host.hass?.states?.[entityId];
  const override = host.testStates.get(entityId);
  const control = testControlFor(entityId, real, override);
  if (control.kind !== "choice") return nothing;
  const name = watchPreviewTileLabel(tile, { states: host.previewStates(), pages: host.draft === undefined ? [] : watchPagesOf(host.draft.document), catalog: host.pickerCatalog })
    || tileKindLabel(tileKind(entityId));
  return renderStateChips(host, entityId, name, control.options, real?.state, override);
}

/** The tile as the iPhone's picture draws it, with no layout of its own, for
 * Custom to start from (`arrangeStartFor`). */
export function arrangePhoneModel(host: EditorTilePicturesHost, page: WatchPage, tile: WatchPageTile): OneLookPreviewModel | undefined {
  const picture = selectedTilePicture(host, page, tile, "iphone");
  if (picture === undefined) return undefined;
  const { layout, placed, drawn } = picture;
  return watchTileOneLookModel(drawn, { width: placed.width, height: placed.height }, selectedTileInput(host, page, picture, 1), layout.unit);
}

/**
 * A look's card in the Layout section: the selected tile drawn small with
 * `make` over it. While a drag runs the card it drew before stands, so a
 * drag does not draw five more tiles on every move.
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
  const s = Math.min(ARRANGE_LOOK_W / placed.width, ARRANGE_LOOK_H / placed.height, HEAD_TILE_MAX_SCALE);
  const input = selectedTileInput(host, page, picture, s);
  const cell = { width: placed.width, height: placed.height };
  const out = html`<span class="pe-head-tile" style=${`width:${Math.round(placed.width * s)}px;height:${Math.round(placed.height * s)}px`}>${
    renderWatchTileFace(make(drawn), cell, input, layout.unit)}</span>`;
  host.arrangeLookPictures.set(cacheKey, out);
  return out;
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
