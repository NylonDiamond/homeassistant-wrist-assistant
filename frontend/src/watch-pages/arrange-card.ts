// The Look card of a tile's settings (`renderArrangeSection`): the tile drawn
// large with its live values, whose parts are pressed and dragged right on it,
// beside up to eight ready looks and the home's own, each drawn with this very
// tile. Pointing at a look shows it on the page, a click writes it.
//
// Under the big tile a bar works on the part that is picked: its size, bold,
// its turn in its stack, and hide. The parts
// the tile has and does not show wait beside it, to be dragged or clicked back.
// Then Place freely, the same look for every tile of the kind, and Save this
// look, which keeps the layout for the whole home (`home-looks.ts`).
//
// Every edit is one commit of the tile key `arrange` (`writeArrange`). A layout
// from before the flow draws as it did and is read as a flow on its first
// change. What a tile has room for is `arrange-bench.ts`, a drag and the keys
// `arrange-drag.ts`, where a part may go `arrange-snap.ts`, the big tile and the
// looks' pictures `editor-tile-pictures.ts`, the looks `arrange-looks.ts`.
//
// A tile whose picture fills it and a chart have no parts to move: the reason
// stands here instead. The rules are in `arrange-card-styles.ts`, under `.lk-`.

import { html, nothing, type TemplateResult } from "lit";
import { rangeFill } from "../form-styles.js";
import type { HassEntityState } from "../ha-api.js";
import { arrangementFor, arrangementUpdateNote, tileFlowFor, tileFlowNote } from "../version.js";
import { uiIcon } from "../ui-icons.js";
import { ArrangeBenchTile, type ArrangeDraw, isFlowPart, lookTileIsWide, partName, partWords } from "./arrange-bench.js";
import { arrangeAiming, arrangeSizing, hidePart, partDrag, partKey, pickPart, showPart, writeArrange } from "./arrange-drag.js";
import { READY_LOOKS, readyLookOf, readyLooksFor } from "./arrange-looks.js";
import {
  ARRANGE_UI_KEY,
  type ArrangeFrameSource,
  type ArrangeStagePart,
  arrangeFaceBlock,
  arrangeFrame,
  arrangeFreeBlock,
  arrangePickedPart,
  setArrangePickedPart,
} from "./arrange-model.js";
import { type TileSettingsHost, hostDevice } from "./editor-host.js";
import { lookKey } from "./home-looks.js";
import type { HomeLook } from "../library/client.js";
import { phoneDrawsLight } from "../phone-frame.js";
import { type WatchPagesDocument, type WatchPageTile, tileEntityId } from "./model.js";
import { MIXED_WORD } from "./multi-pick.js";
import { type TileArrange, encodeTileArrange, normalizeTileArrange } from "./one-look/arrange.js";
import { endTileTry, tryTileEdit } from "./picture-choice.js";
import { setWatchTileArrange, watchTileArrange, withOptional } from "./tile-settings-model.js";
import { resetButton } from "./tile-settings.js";

/** The look's Reset: the key goes, as Standard writes it. */
export function arrangeResetEdit(host: TileSettingsHost): (d: WatchPagesDocument) => WatchPagesDocument {
  const { pageId, tileId } = host;
  return (d) => setWatchTileArrange(d, pageId, tileId, undefined);
}

function sourceOf(host: TileSettingsHost): ArrangeFrameSource {
  return {
    page: host.page, pages: [host.page, ...host.otherPages], device: hostDevice(host),
    states: host.hass.states as Record<string, HassEntityState>, icons: host.icons, behavior: host.behavior, light: phoneDrawsLight(host.hass),
    ...(host.catalog === undefined ? {} : { catalog: host.catalog }),
  };
}

const withArrange = (tile: WatchPageTile, arrange: TileArrange | undefined): WatchPageTile => withOptional(tile, "arrange", encodeTileArrange(arrange));

// ── the looks ────────────────────────────────────────────────────────────

/** The looks a tile was offered, kept while nothing they are read from
 * changed: each is the tile laid out once. */
const offered = new WeakMap<WatchPageTile, { on: readonly unknown[]; looks: ReturnType<typeof readyLooksFor> }>();

function looksFor(host: TileSettingsHost, source: ArrangeFrameSource): ReturnType<typeof readyLooksFor> {
  const { tile } = host;
  const on = [host.page, source.device, source.icons, source.states?.[tileEntityId(tile)]];
  const was = offered.get(tile);
  if (was !== undefined && was.on.every((v, i) => v === on[i])) return was.looks;
  const looks = readyLooksFor(source, tile);
  offered.set(tile, { on, looks });
  return looks;
}

/** One look of the card. `arrange` is what a click writes; without it the
 * cell only says what the tile has. */
interface LookCell {
  key: string;
  label: string;
  title?: string;
  on: boolean;
  arrange?: { layout: TileArrange | undefined };
}

/** The looks in their order: a layout of the tile's own first, the ready ones,
 * then the home's. */
export function arrangeLookCells(host: TileSettingsHost, looks: ReturnType<typeof readyLooksFor>): LookCell[] {
  const mixed = lookIsMixed(host);
  const now = mixed ? undefined : readyLookOf(host.tile.arrange);
  const home = host.parts?.looks;
  const own = mixed ? undefined : home?.of(host.tile.arrange);
  const mine: LookCell[] = mixed || own !== undefined || now?.old === false ? []
    : now !== undefined ? [{ key: "now", label: now.label, title: `${now.label}, as it was before. It stays like this until you change it`, on: true }]
    : [{ key: "now", label: "Yours", title: "The layout this tile has now", on: true }];
  return [
    ...mine,
    ...looks.map((l) => ({
      key: l.id, label: l.label, on: now?.old === false && now.id === l.id,
      arrange: { layout: READY_LOOKS.find((r) => r.id === l.id)?.arrange },
    })),
    ...(home?.list ?? []).map((l) => ({
      key: `home:${l.id}`, label: l.name, on: own?.id === l.id, title: `${l.name}, saved in your home`, arrange: { layout: normalizeTileArrange(l.arrange) },
    })),
  ];
}

function renderLooks(host: TileSettingsHost, cells: readonly LookCell[], picture: ArrangeLookPicture | undefined): TemplateResult {
  const { pageId } = host;
  const tryLook = (cell: LookCell) => {
    if (cell.arrange === undefined || cell.on) {
      endTileTry(host);
      return;
    }
    const { layout } = cell.arrange;
    tryTileEdit(host, (d) => setWatchTileArrange(d, pageId, host.tileId, layout), `Look: ${cell.label}`);
  };
  const pick = (cell: LookCell) => {
    endTileTry(host);
    if (cell.arrange === undefined || cell.on) return;
    setArrangePickedPart(host.uiState, host.tileId, undefined);
    const { layout } = cell.arrange;
    if (lookIsMixed(host) && lookKey(host.tile.arrange) === lookKey(encodeTileArrange(layout))) {
      // The look this tile has already, for the others that differ.
      host.endCoalesce();
      host.apply(lookTiles(host).reduce((d, t) => (typeof t.id === "string" ? setWatchTileArrange(d, pageId, t.id, layout) : d), host.document));
    } else writeArrange(host, "look", layout);
    host.requestUpdate();
  };
  const leave = (e: Event) => {
    const to = (e as FocusEvent).relatedTarget;
    if (e.type === "focusout" && typeof Node !== "undefined" && to instanceof Node && (e.currentTarget as HTMLElement | null)?.contains(to)) return;
    endTileTry(host);
  };
  return html`<div class="lk-looks" role="group" aria-label="Looks" @pointerleave=${leave} @focusout=${leave}>${cells.map((cell) => html`<button
      type="button" class="lk-look ${cell.on ? "on" : ""}" data-look=${cell.key} aria-pressed=${cell.on ? "true" : "false"} title=${cell.title ?? nothing} ?disabled=${host.busy}
      @pointerenter=${(e: PointerEvent) => { if (e.pointerType !== "touch") tryLook(cell); }} @focus=${() => tryLook(cell)} @click=${() => pick(cell)}>
      <span class="lk-pic" aria-hidden="true">${picture?.(cell.key, (t) => withArrange(t, cell.arrange === undefined ? watchTileArrange(host.tile) : cell.arrange.layout)) ?? nothing}</span>
      <span class="lk-word">${cell.label}</span></button>`)}</div>`;
}

type ArrangeLookPicture = (key: string, make: (tile: WatchPageTile) => WatchPageTile) => TemplateResult | typeof nothing;

// ── the part's bar ───────────────────────────────────────────────────────

/** Said under the slider while there is no room for the size asked for. */
const ROOM_KEY = `${ARRANGE_UI_KEY}:room`;
interface NoRoom { part: ArrangeStagePart; layout: string | undefined; most: number }

function renderSize(host: TileSettingsHost, bench: ArrangeBenchTile, part: ArrangeStagePart): TemplateResult {
  const { asked, drawn, range } = bench.size(part);
  const percent = Math.round((arrangeSizing(host.uiState) ?? asked) * 100);
  const [least, most] = range.map((v) => Math.round(v * 100)) as [number, number];
  const set = (field: HTMLInputElement, typing: boolean) => {
    const want = Number(field.value);
    if (field.value.trim() === "" || !Number.isFinite(want)) {
      field.value = String(percent);
      return;
    }
    const { scale, arrange: next } = bench.sized(part, want / 100);
    const got = Math.round(scale * 100);
    if (want > got + 2) host.uiState.set(ROOM_KEY, { part, layout: lookKey(encodeTileArrange(next)), most: got } satisfies NoRoom);
    else host.uiState.delete(ROOM_KEY);
    // The handle stays where the tile has room, not where the pointer went.
    if (got !== want) field.value = String(got);
    writeArrange(host, `scale:${part}`, next, typing);
    host.requestUpdate();
  };
  const room = host.uiState.get(ROOM_KEY) as NoRoom | undefined;
  const full = room?.part === part && room.layout === lookKey(host.tile.arrange) ? room.most : drawn < asked - 0.02 ? Math.round(drawn * 100) : undefined;
  const name = partWords(bench.draw.tile, part);
  return html`<label class="lk-size"><span>Size</span>
      <input type="range" min=${least} max=${most} step="5" .value=${String(percent)} aria-label=${`Size of ${name}`} style=${rangeFill(percent, least, most)} ?disabled=${host.busy}
        @input=${(e: Event) => set(e.target as HTMLInputElement, true)} @change=${() => host.endCoalesce()} @dblclick=${() => writeArrange(host, "scale", bench.sized(part, 1).arrange)} />
      <span class="lk-num"><input type="number" min=${least} max=${most} step="5" .value=${String(percent)} aria-label=${`Size of ${name} in percent`} ?disabled=${host.busy}
        @change=${(e: Event) => set(e.target as HTMLInputElement, false)} />%</span></label>
    ${full === undefined ? nothing : html`<p class="lk-room" role="status">There is only room for ${full}% here.</p>`}`;
}

function renderBar(host: TileSettingsHost, bench: ArrangeBenchTile): TemplateResult {
  const { tile } = bench.draw;
  const picked = arrangePickedPart(host.uiState, host.tileId);
  const part = picked !== undefined && bench.shown.includes(picked) ? picked : undefined;
  if (part === undefined) {
    return html`<div class="lk-bar none"><span>${host.parts === undefined ? "Pick a look." : "Drag a part to move it. Click one to change it."}</span></div>`;
  }
  const name = partName(tile, part), words = partWords(tile, part);
  const bold = bench.bold(part);
  const up = bench.turned(part, -1), down = bench.turned(part, 1);
  const button = (label: string, title: string, act: () => void, body: unknown, extra: { on?: boolean; off?: boolean } = {}) => html`<button type="button"
    class="lk-btn ${extra.on === true ? "on" : ""}" aria-label=${label} title=${title} aria-pressed=${extra.on === undefined ? nothing : extra.on ? "true" : "false"}
    ?disabled=${host.busy || extra.off === true} @click=${act}>${body}</button>`;
  const last = isFlowPart(part) && bench.without(part) === undefined;
  return html`<div class="lk-bar" role="group" aria-label=${name}>
    <div class="lk-bar-row"><b>The ${name.toLowerCase()} on the tile</b>
      ${bold === undefined ? nothing : button("Bold", bold.on ? `Draw ${words} in a normal weight` : `Draw ${words} bold`, () => writeArrange(host, "bold", bold.other), html`<span class="lk-b">B</span>`, { on: bold.on })}
      ${up === undefined && down === undefined ? nothing : html`${button("Move up", `Put ${words} one up`, () => up !== undefined && writeArrange(host, "order", up), uiIcon("up"), { off: up === undefined })}
        ${button("Move down", `Put ${words} one down`, () => down !== undefined && writeArrange(host, "order", down), uiIcon("down"), { off: down === undefined })}`}
      ${button(`Hide ${words}`, last ? "The last part stays" : `Hide ${words}`, () => hidePart(host, bench, part), "Hide", { off: last })}
    </div>
    ${renderSize(host, bench, part)}
  </div>`;
}

/** The parts the tile has and does not show. A press puts one back where it
 * stood, a drag wherever it is let go. */
function renderWaiting(host: TileSettingsHost, bench: ArrangeBenchTile): TemplateResult | typeof nothing {
  const { waiting } = bench;
  if (waiting.length === 0) return nothing;
  const { tile } = bench.draw;
  // A key meant for the part that was just hidden must not reach the tile.
  const keep = (e: KeyboardEvent) => {
    if (["Delete", "Backspace", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
      e.preventDefault();
      e.stopPropagation();
    }
  };
  return html`<div class="lk-waiting" role="group" aria-label="Not shown" @keydown=${keep}><span>Not shown</span>${waiting.map((part) => html`<button
    type="button" class="lk-gone" data-p=${part} title=${`Click to put ${partWords(tile, part)} back, or drag it onto the tile`} ?disabled=${host.busy}
    @pointerdown=${(e: PointerEvent) => host.parts?.press(e, (screen) => {
      const draw = host.parts?.draw();
      return draw === undefined ? undefined : partDrag(host, new ArrangeBenchTile(draw), part, screen, { x: e.clientX, y: e.clientY });
    })}
    @click=${(e: MouseEvent) => { if (e.detail === 0 || host.parts === undefined) showPart(host, bench, part); }}>${uiIcon("plus")}${partName(tile, part)}</button>`)}</div>`;
}

// ── the tools ────────────────────────────────────────────────────────────

async function saveLook(host: TileSettingsHost, arrange: Record<string, unknown>, name?: string): Promise<void> {
  const parts = host.parts;
  const made = await parts?.looks.save(arrange, name);
  if (made === undefined) return;
  parts?.toast(typeof made === "string" ? made : name === undefined ? `Saved. ${made.name} is there for every tile.` : `${made.name} is back.`);
}

async function removeLook(host: TileSettingsHost, look: HomeLook): Promise<void> {
  const parts = host.parts;
  const failed = await parts?.looks.remove(look);
  if (failed !== undefined) parts?.toast(failed);
  else parts?.toast(`${look.name} is removed. Tiles that have it stay as they are.`, { label: "Undo", run: () => void saveLook(host, look.arrange, look.name) });
}

/** `bench` while the big tile is there to place its parts on. */
function renderTools(host: TileSettingsHost, bench: ArrangeBenchTile | undefined): TemplateResult | typeof nothing {
  const { parts } = host;
  if (parts === undefined) return nothing;
  const several = host.picked !== undefined;
  const kind = several ? undefined : parts.kind();
  const stored = encodeTileArrange(watchTileArrange(host.tile)) as Record<string, unknown> | undefined;
  const home = parts.looks.of(host.tile.arrange);
  const ready = readyLookOf(host.tile.arrange);
  const mine = !several && parts.looks.supported && stored !== undefined;
  const free = bench !== undefined && !several && bench.hold !== undefined;
  const save = mine && home === undefined && (ready === undefined || ready.old);
  if (!free && kind === undefined && !save && !(mine && home !== undefined)) return nothing;
  return html`<div class="lk-tools">
    ${!free ? nothing : html`<button type="button" class="lk-free" role="switch" aria-checked=${bench.loose ? "true" : "false"} ?disabled=${host.busy}
      title=${bench.loose ? "Put every part back at one of the places of the tile" : "Every part stays exactly where you let it go"}
      @click=${() => writeArrange(host, "free", bench.looseTurned)}><i aria-hidden="true"></i>Place freely</button>`}
    ${kind === undefined ? nothing : html`<button type="button" class="lk-btn wide" ?disabled=${host.busy} title="They all get the look of this tile, and so does one you add later" @click=${() => parts.useOnKind()}>Use on all ${kind.count} ${kind.word}</button>`}
    ${!save ? nothing : html`<button type="button" class="lk-btn wide" ?disabled=${host.busy} title="Keep this layout for every tile in your home" @click=${() => void saveLook(host, stored!)}>Save this look</button>`}
    ${!mine || home === undefined ? nothing : html`<button type="button" class="lk-btn wide" ?disabled=${host.busy} title=${`Take ${home.name} off this list`} @click=${() => void removeLook(host, home)}>Remove ${home.name}</button>`}
  </div>`;
}

// ── the notes ────────────────────────────────────────────────────────────

function renderNotes(host: TileSettingsHost, source: ArrangeFrameSource): TemplateResult | typeof nothing {
  const stored = watchTileArrange(host.tile);
  if (stored === undefined) return nothing;
  const old = (fits: (version: string | null | undefined) => boolean) => (host.pickers ?? []).filter((p) => !fits(p.version ?? null)).map((p) => p.name);
  const line = stored.flow !== undefined ? tileFlowNote(old(tileFlowFor)) : arrangementUpdateNote(old(arrangementFor));
  const onWatch = stored.flow === undefined && source.device === "iphone" ? arrangeFrame({ ...source, device: "watch" }, host.tile)?.model : undefined;
  return html`${line === undefined ? nothing : html`<p class="lk-note" role="status">${line}</p>`}
    ${onWatch === undefined || arrangeFreeBlock(onWatch) === undefined ? nothing : html`<p class="lk-note">On the watch, this tile uses Standard, because it is too small there for this layout.</p>`}`;
}

// ── the card ─────────────────────────────────────────────────────────────

/** The tile to work on: as the stage draws it, or without a stage as it is laid
 * out on its page. */
function drawOf(host: TileSettingsHost, source: ArrangeFrameSource): ArrangeDraw | undefined {
  if (host.parts !== undefined) return host.parts.draw();
  const frame = arrangeFrame(source, host.tile);
  return frame === undefined ? undefined : { tile: host.tile, cell: frame.cell, input: frame.input, unit: frame.unit };
}

/**
 * The Look card. `picture` is the big tile, `lookPicture` one look's, `states`
 * the words to see it with; without them (a rule's style) the looks stand alone
 * in words.
 */
export function renderArrangeSection(
  host: TileSettingsHost,
  picture?: () => TemplateResult | typeof nothing,
  lookPicture?: ArrangeLookPicture,
  states?: () => TemplateResult | typeof nothing,
): TemplateResult {
  const source = sourceOf(host);
  const looks = looksFor(host, source);
  const stored = watchTileArrange(host.tile);
  const several = host.picked !== undefined;
  const head = html`<div class="lk-head"><b>Look${lookIsMixed(host) ? html` <em class="pc-mixed">${MIXED_WORD}</em>` : nothing}</b>${several || looks.length === 0 ? nothing : states?.() ?? nothing}</div>`;
  if (looks.length === 0) {
    const model = arrangeFrame(source, host.tile)?.model;
    const reason = arrangeFaceBlock(model) ?? arrangeFreeBlock(model);
    return html`<div class="lk-card"><div class="lk-grid flat">
      ${reason === undefined ? nothing : html`<p class="lk-note">${reason}${stored === undefined ? "" : " The layout stored on it is kept but not drawn."}</p>`}
      ${reason === undefined || stored === undefined ? nothing : html`<div class="lk-tools">${resetButton("Clear the stored layout", "Clear the stored layout", () => writeArrange(host, "reset", undefined))}</div>`}
    </div></div>`;
  }
  host.parts?.looks.want();
  const draw = several ? undefined : drawOf(host, source);
  const work = draw === undefined ? undefined : new ArrangeBenchTile(draw);
  const live = several ? nothing : picture?.() ?? nothing;
  const keys = (e: KeyboardEvent) => {
    if (work === undefined || e.metaKey || e.ctrlKey || e.altKey || !partKey(host, work, e.key, e.shiftKey)) return;
    e.preventDefault();
    e.stopPropagation();
  };
  const covers = live === nothing ? undefined : work?.covers;
  const well = live === nothing ? nothing : html`<div class="lk-well" tabindex="-1" role="group" aria-label="This tile" @keydown=${keys}
      @pointerdown=${(e: PointerEvent) => { if (e.target === e.currentTarget) pickPart(host, undefined); }}>${live}
      ${covers === undefined ? nothing : html`<p class="lk-covers" role="status">${covers.say} <button type="button" ?disabled=${host.busy} @click=${() => writeArrange(host, "fix", covers.fixed)}>Fix it</button></p>`}
    </div>`;
  const shape = live === nothing ? "none" : draw !== undefined && lookTileIsWide(draw.cell) ? "one" : "two";
  return html`<div class="lk-card"><div class="lk-grid ${shape} ${arrangeAiming(host.uiState) === undefined && arrangeSizing(host.uiState) === undefined ? "" : "held"}">${head}
    ${well}
    ${work === undefined || live === nothing || work.hold === undefined ? nothing : html`<div class="lk-part-tools" data-own-keys @keydown=${keys}>${renderBar(host, work)}${renderWaiting(host, work)}</div>`}
    ${renderLooks(host, arrangeLookCells(host, looks), lookPicture)}
    ${renderTools(host, live === nothing ? undefined : work)}
    ${renderNotes(host, source)}
  </div></div>`;
}

/** The big tile alone, with its states over it: the top of a tile's settings. */
export function renderArrangeWell(host: TileSettingsHost, picture: (() => TemplateResult | typeof nothing) | undefined, states: (() => TemplateResult | typeof nothing) | undefined, thumb: TemplateResult | typeof nothing, pair?: ArrangePair): TemplateResult {
  const source = sourceOf(host);
  const movable = looksFor(host, source).length > 0 && host.picked === undefined;
  const live = movable ? picture?.() ?? nothing : nothing;
  const draw = live === nothing ? undefined : drawOf(host, source);
  const work = draw === undefined ? undefined : new ArrangeBenchTile(draw);
  const keys = (e: KeyboardEvent) => {
    if (work === undefined || e.metaKey || e.ctrlKey || e.altKey || !partKey(host, work, e.key, e.shiftKey)) return;
    e.preventDefault();
    e.stopPropagation();
  };
  const covers = work?.covers;
  const both = pair === undefined ? undefined : html`<div class="tp-pair ${pair.wide ? "wide" : ""} ${pair.faces.length === 1 ? "one" : ""}">${pair.faces.map((f) => html`<figure><figcaption>${f.word}</figcaption>${f.face}</figure>`)}</div>`;
  return html`<div class="lk-card tp-well"><div class="lk-grid flat ${arrangeAiming(host.uiState) === undefined && arrangeSizing(host.uiState) === undefined ? "" : "held"}">
    <div class="tp-well-h">${pair === undefined ? states?.() ?? nothing : nothing}</div>
    <div class="lk-well ${live === nothing ? "still" : ""}" tabindex="-1" role="group" aria-label="This tile" @keydown=${keys}
      @pointerdown=${(e: PointerEvent) => { if (e.target === e.currentTarget) pickPart(host, undefined); }}>${both ?? (live === nothing ? thumb : live)}${pair?.menu ?? nothing}
      ${covers === undefined ? nothing : html`<p class="lk-covers" role="status">${covers.say} <button type="button" ?disabled=${host.busy} @click=${() => writeArrange(host, "fix", covers.fixed)}>Fix it</button></p>`}
    </div>
    ${work === undefined || work.hold === undefined ? nothing : html`<div data-own-keys>${renderWaiting(host, work)}</div>
      <p class="tp-tip">Drag a part to move it. Click one to change it.</p>`}
  </div></div>`;
}

/** The tile in each of its two states, or in the one picked. */
export interface ArrangePair { wide: boolean; faces: readonly { word: string; face: TemplateResult | typeof nothing }[]; menu: TemplateResult | typeof nothing }

/** The looks, Place freely and the notes, for the Layout part. */
export function renderArrangeChoices(host: TileSettingsHost, live: boolean, lookPicture?: ArrangeLookPicture): TemplateResult {
  const source = sourceOf(host);
  const looks = looksFor(host, source);
  if (looks.length === 0) return renderArrangeSection(host, undefined, lookPicture);
  host.parts?.looks.want();
  const draw = host.picked !== undefined ? undefined : drawOf(host, source);
  return html`<div class="lk-card tp-looks"><div class="lk-grid flat">
    ${renderLooks(host, arrangeLookCells(host, looks), lookPicture)}
    ${renderTools(host, draw === undefined || !live ? undefined : new ArrangeBenchTile(draw))}
    ${renderNotes(host, source)}
  </div></div>`;
}

/** Size, order, bold and Hide of one part, first in that part's settings. */
export function renderArrangePart(host: TileSettingsHost, part: ArrangeStagePart): TemplateResult | typeof nothing {
  const source = sourceOf(host);
  if (host.picked !== undefined || looksFor(host, source).length === 0 || arrangePickedPart(host.uiState, host.tileId) !== part) return nothing;
  const draw = drawOf(host, source);
  const work = draw === undefined ? undefined : new ArrangeBenchTile(draw);
  if (work === undefined || work.hold === undefined || !work.shown.includes(part)) return nothing;
  return html`<div class="lk-card tp-bar"><div class="lk-part-tools" data-own-keys>${renderBar(host, work)}</div></div>`;
}

/** The tiles a look goes to: the picked ones, or those of the kind or the page
 * a change is for. */
const lookTiles = (host: TileSettingsHost): readonly WatchPageTile[] => host.picked?.tiles ?? host.peers ?? [];
const lookIsMixed = (host: TileSettingsHost): boolean => lookTiles(host).some((t) => lookKey(t.arrange) !== lookKey(host.tile.arrange));
