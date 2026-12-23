// A Designer tile's card in the tile settings (its kind's task, drawn by
// `app-settings.ts`): the design drawn live, Edit design, the tile's size,
// its budget, and the app it needs.
//
// The design itself is edited in the complication editor (`panel.ts`, on
// `designerPath`), which the host's `openDesigner` opens. Nothing here edits
// the design; the size is the tile's own spans.
//
// App repo docs/designer_tile_plan_2026-12.md, "Panel".

import { css, html, nothing, svg, type TemplateResult } from "lit";
import { type IconProvider, renderLayout } from "../renderer.js";
import type { ResolvedLayout } from "../resolver.js";
import {
  DESIGNER_KEY,
  DESIGNER_MAX_BYTES,
  DESIGNER_MAX_LAYERS,
  DESIGNER_MAX_TEMPLATE_CHARS,
  DESIGNER_NEEDS_TEXT,
  DESIGNER_SIZE_PRESETS,
  type DesignerSize,
  designerBoxOf,
  designerBudgetOf,
  designerBudgetProblems,
  designerConfigOf,
  designerKb,
  designerLayout,
  designerSizeOf,
  designerStoredTemplate,
  designerTemplateKey,
} from "./designer-tile.js";
import { resizeWatchTile, watchTileRect } from "./edit.js";
import type { TileSettingsHost } from "./editor-host.js";
import { commit, fieldNote } from "./tile-settings.js";

/** The words of the card. */
export const WATCH_DESIGNER_WORDS = {
  edit: "Edit design",
  editTitle: "Open the design in the complication editor",
  noEditor: "Open this page from the Pages tab to edit its design.",
  size: "Size",
  sizeHint: "Layers stretch with the tile; text and icons keep their point sizes.",
  noRoom: "There is no room for that size here. Move the tiles below it, then try again.",
  budget: "Budget",
  /** An empty tile's two ways to start (`DesignerStartWith`). */
  startQuestion: "How do you want to start?",
  starts: {
    blank: { label: "Draw it", hint: "An empty design" },
    copy: { label: "From a complication", hint: "One of your saved complications" },
  },
  unreadable: "The design saved on this tile cannot be read. Edit design starts a new one.",
} as const;

/** What the folded card says: the size and how many layers. */
export function designerSummary(host: TileSettingsHost): string {
  const size = designerSizeOf(host.tile);
  const layers = designerBudgetOf(host.tile[DESIGNER_KEY]).layers;
  return `${size.colSpan} × ${size.rowSpan}, ${layers} layer${layers === 1 ? "" : "s"}`;
}

/** A provider that draws nothing, for a host handed none. */
const NO_ICONS: IconProvider = { render: () => undefined, available: () => false, names: () => [] };

const layouts = new WeakMap<object, { states: unknown; answer: string | undefined; box: string; layout: ResolvedLayout }>();

/** The design drawn at most `maxWidth` by `maxHeight` pixels, the box's own
 * proportions, with the page's render of its template. */
function designerPicture(host: TileSettingsHost, maxWidth: number, maxHeight: number): TemplateResult {
  const tile = host.tile;
  const cfg = designerConfigOf(tile);
  const box = designerBoxOf(tile);
  const scale = Math.min(maxWidth / box.width, maxHeight / box.height, 2);
  const width = box.width * scale;
  const height = box.height * scale;
  if (cfg === undefined) {
    return html`<div class="dz-prev dz-empty" style=${`width:${width}px;height:${height}px`}>${WATCH_DESIGNER_WORDS.unreadable}</div>`;
  }
  const template = designerStoredTemplate(tile);
  const render = typeof tile.id === "string" ? host.templateRenders.get(designerTemplateKey(tile.id)) : undefined;
  const answer = template !== undefined && render !== undefined && render.text === template && render.result.ok ? render.result.value : undefined;
  const key = `${box.width}x${box.height}`;
  let held = layouts.get(cfg);
  if (held === undefined || held.states !== host.hass.states || held.answer !== answer || held.box !== key) {
    held = { states: host.hass.states, answer, box: key, layout: designerLayout(cfg, box, { states: host.hass.states, ...(answer === undefined ? {} : { templateAnswer: answer }) }) };
    layouts.set(cfg, held);
  }
  return html`<div class="dz-prev" style=${`width:${width}px;height:${height}px`}>
    ${renderLayout(held.layout, { icons: host.icons ?? NO_ICONS, slot: { width, height }, designBox: box })}
  </div>`;
}

/** A size as a small picture: 12 columns, the tile filled from the left. */
function sizePicture(size: DesignerSize): TemplateResult {
  const rows = Math.max(4, size.rowSpan);
  const unit = 3;
  return html`<svg width=${12 * unit} height=${rows * unit} viewBox=${`0 0 ${12 * unit} ${rows * unit}`} aria-hidden="true">${svg`
    <rect x="0.5" y="0.5" width=${12 * unit - 1} height=${rows * unit - 1} rx="1.5" fill="none" stroke="currentColor" stroke-opacity="0.25" />
    <rect x="1" y="1" width=${size.colSpan * unit - 2} height=${size.rowSpan * unit - 2} rx="1.5" fill="var(--wa-accent)" />`}</svg>`;
}

/** Give the tile another size, keeping its place: refused with the reason when
 * the page has no room for it. */
function resize(host: TileSettingsHost, size: DesignerSize): void {
  const next = resizeWatchTile(host.document, host.pageId, host.tileId, { ...watchTileRect(host.tile), colSpan: size.colSpan, rowSpan: size.rowSpan });
  if (next === host.document) {
    commit(host, "designerSize", (d) => d, { reason: WATCH_DESIGNER_WORDS.noRoom });
    return;
  }
  commit(host, "designerSize", () => next);
}

/** The card's rows. */
export function renderDesignerTask(host: TileSettingsHost): TemplateResult {
  const tile = host.tile;
  const size = designerSizeOf(tile);
  const box = designerBoxOf(tile);
  const budget = designerBudgetOf(tile[DESIGNER_KEY]);
  const over = designerBudgetProblems(budget);
  const canEdit = host.openDesigner !== undefined;
  // A design that does not read opens empty in the editor, but is not
  // offered the ways to start: Edit design says it starts a new one.
  const stored = tile[DESIGNER_KEY];
  const unreadable = stored !== undefined && stored !== null && designerConfigOf(tile) === undefined;
  const row = (label: string, value: string, bad: boolean) => html`<div class="dz-row ${bad ? "bad" : ""}"><span>${label}</span><b>${value}</b></div>`;
  return html`<div class="dz-card">
    ${designerPicture(host, 260, 180)}
    ${canEdit && budget.layers === 0 && !unreadable
      ? html`<div class="ts-sub">${WATCH_DESIGNER_WORDS.startQuestion}</div>
        <div class="dz-starts">
          ${(["blank", "copy"] as const).map((how) => {
            const words = WATCH_DESIGNER_WORDS.starts[how];
            return html`<button type="button" class="dz-start ${how === "blank" ? "first" : ""}" ?disabled=${host.busy}
              @click=${() => host.openDesigner?.(host.tileId, how)}><b>${words.label}</b><span>${words.hint}</span></button>`;
          })}
        </div>`
      : html`<div class="dz-acts">
        <button type="button" class="pe-btn pe-primary" ?disabled=${!canEdit || host.busy}
          title=${canEdit ? WATCH_DESIGNER_WORDS.editTitle : WATCH_DESIGNER_WORDS.noEditor}
          @click=${() => host.openDesigner?.(host.tileId)}>${WATCH_DESIGNER_WORDS.edit}</button>
      </div>`}
    <div class="ts-sub">${WATCH_DESIGNER_WORDS.size}</div>
    <div class="dz-sizes" role="radiogroup" aria-label="Tile size">
      ${DESIGNER_SIZE_PRESETS.map((p) => {
        const on = p.colSpan === size.colSpan && p.rowSpan === size.rowSpan;
        return html`<button type="button" class="dz-size ${on ? "on" : ""}" role="radio" aria-checked=${on ? "true" : "false"}
          ?disabled=${host.busy} title=${`${p.colSpan} columns by ${p.rowSpan} rows`} @click=${() => { if (!on) resize(host, p); }}>
          ${sizePicture(p)}<span>${p.colSpan} × ${p.rowSpan}</span></button>`;
      })}
    </div>
    ${fieldNote(host, "designerSize")}
    <div class="dz-line">${size.colSpan} × ${size.rowSpan}, ${box.width} × ${box.height} pt on a 46 mm watch. ${WATCH_DESIGNER_WORDS.sizeHint} Drag the tile's corner on the page for any other size.</div>
    <div class="ts-sub">${WATCH_DESIGNER_WORDS.budget}</div>
    <div class="dz-facts">
      ${row("Layers", `${budget.layers} of ${DESIGNER_MAX_LAYERS}`, budget.layers > DESIGNER_MAX_LAYERS)}
      ${row("Design", `${designerKb(budget.bytes)} of ${designerKb(DESIGNER_MAX_BYTES)}`, budget.bytes > DESIGNER_MAX_BYTES)}
      ${row("Template", `${budget.templateChars} of ${DESIGNER_MAX_TEMPLATE_CHARS} characters`, budget.templateChars > DESIGNER_MAX_TEMPLATE_CHARS)}
    </div>
    ${over.length === 0 ? nothing : html`<div class="dz-line dz-over">${over.join(" ")}</div>`}
    <div class="dz-line">${DESIGNER_NEEDS_TEXT}. An older app draws a grey tile.</div>
  </div>`;
}

export const designerSettingsStyles = css`
  .dz-card { display: flex; flex-direction: column; gap: 8px; }
  .dz-prev { align-self: center; border-radius: 12px; overflow: hidden; background: #000; }
  .dz-prev > svg { display: block; }
  .dz-prev.dz-empty { display: flex; align-items: center; justify-content: center; padding: 8px; box-sizing: border-box; color: #8e8e93; font-size: 12px; text-align: center; }
  .dz-acts { display: flex; justify-content: center; }
  .dz-starts { display: flex; flex-direction: column; gap: 6px; }
  button.dz-start {
    display: flex; flex-direction: column; align-items: flex-start; gap: 1px; text-align: left; padding: 8px 10px;
    border: 1px solid var(--wa-line); border-radius: 10px; background: none; color: var(--wa-ink); font: inherit; font-size: 13px; cursor: pointer;
  }
  button.dz-start span { font-size: 12px; color: var(--wa-muted); }
  button.dz-start:hover:not(:disabled) { border-color: var(--wa-accent); }
  button.dz-start.first { border-color: var(--wa-accent); box-shadow: inset 0 0 0 1px var(--wa-accent); }
  button.dz-start:disabled { opacity: .5; cursor: default; }
  button.dz-start:focus-visible { outline: none; box-shadow: inset 0 0 0 2px var(--wa-accent); }
  .dz-sizes { display: grid; grid-template-columns: repeat(auto-fill, minmax(60px, 1fr)); gap: 6px; }
  button.dz-size {
    display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 3px; padding: 6px 4px 4px;
    border: 1px solid var(--wa-line); border-radius: 10px; background: none; color: var(--wa-ink); font: inherit; font-size: 11.5px; cursor: pointer;
  }
  button.dz-size.on { border-color: var(--wa-accent); box-shadow: inset 0 0 0 1px var(--wa-accent); }
  button.dz-size:disabled { opacity: .5; cursor: default; }
  .dz-facts { display: flex; flex-direction: column; gap: 3px; }
  .dz-row { display: flex; justify-content: space-between; gap: 12px; font-size: 12.5px; color: var(--wa-muted); }
  .dz-row b { color: var(--wa-ink); font-weight: 600; font-variant-numeric: tabular-nums; }
  .dz-row.bad b { color: var(--error-color, #db4437); }
  .dz-line { font-size: 12px; line-height: 1.4; color: var(--wa-muted); }
  .dz-line.dz-over { color: var(--error-color, #db4437); }
`;
