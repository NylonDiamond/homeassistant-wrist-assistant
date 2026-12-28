// `<wa-template-editor>`: a template tile's editor. The tile on top, one
// picture for both devices (the iPhone draws a template tile as the watch
// does, zoomed: `OneLookZoom`), Line up columns under it, then the code. A press on a part
// of the tile finds that part's code, and the caret in the code lights the part
// on the tile. Item placement and its inspector live in `template-item-editor.ts`.
//
// It draws into its parent's root, not a shadow root of its own, so the tile
// face takes the page editor's preview rules and the code editor its colors.
//
// The code editor (`template-code.ts`, CodeMirror) is its own chunk, loaded when
// a template's task first opens. Until then the text shows in a plain box, so
// the text can be read and changed from the first draw.

import { css, html, LitElement, nothing, type TemplateResult, unsafeCSS } from "lit";
import { live } from "lit/directives/live.js";
import { TILE_FONT_STACK } from "../font.js";
import { WATCH_APP } from "./app-model.js";
import type { RenderResult } from "../ha-api.js";
import type { TemplateCode, TemplateCodeOptions, TemplateCodeView } from "./template-code.js";
import { type TemplateCell, templateRows } from "./template-rows.js";
import { type AlignedRow, type SourceIssue, type SourceScan, alignTemplate, scanTemplateSource, templateNameIssues, templateTokenValues } from "./template-source.js";
import { templateIconColor } from "./rich-text.js";
import type { HassLike } from "../ha-api.js";
import type { IconProvider } from "../renderer.js";
import type { TemplateTileLayout } from "./template-layout.js";
import type { WatchMenu } from "./tile-settings-options.js";
import { TemplateItemEditor } from "./template-item-editor.js";
import { TemplateTapEditor } from "./template-tap-editor.js";
import type { TemplateTapAction, TemplateTapArea } from "./template-taps.js";
import { applyQuickAdd, QUICK_ADD_GROUPS, QUICK_ADDS, quickAddEdit } from "./template-quick-add.js";
import { templateTapDrawnCells, templateTapDrawnRows } from "./template-row-taps.js";

/** The selected tile drawn for a device, from the page editor. */
export interface TemplateTilePicture {
  device: "watch" | "iphone";
  face: TemplateResult;
  /** The text size against the device's full size, 0.4 to 1. */
  textScale: number;
  /** The most rows the tile draws on this device. */
  rowLimit: number;
  /** Home Assistant has no good answer for this text yet, or refused it, so
   * the editor keeps showing the tile's last good look. */
  stale: boolean;
}

export interface TemplateEditorData {
  tileId: string;
  text: string;
  /** Home Assistant's answer for this text, once it has one. */
  render: RenderResult | undefined;
  columns: boolean;
  /** The most rows the tile draws. */
  rowLimit: number;
  /** Lines' words and choices, for the row under Line up columns. */
  lines: { label: string; help: string; menu: WatchMenu };
  /** Refresh every's words and choices, for the row under Lines. */
  refresh: { label: string; help: string; menu: WatchMenu };
  /** Maps zoom's words and choices, under Refresh every. Undefined while
   * the tile has no Maps tap. */
  mapZoom?: { label: string; help: string; menu: WatchMenu };
  /** Title's words and the text as typed, for the row over Line up columns,
   * and its look, for the box under the tile while the title is picked. */
  title: {
    label: string; help: string; placeholder: string; styleHint: string; text: string;
    /** Show title is off: the words and look are kept, and not drawn. */
    hidden: boolean;
    /** 0 (left) to 1 (right), with Left, Center and Right as presets. */
    position: number; positions: { absent: number; min: number; max: number; step: number; presets: readonly (readonly [number, string])[] };
    size: number; sizes: { absent: number; min: number; max: number; step: number };
    /** The title's own color as stored, or undefined for the surface's ink. */
    color: string | undefined;
  };
  layout?: TemplateTileLayout;
  /** Tap areas: the stored areas by the shared rule, the pages a Go to page
   * area can open, the HTTP actions a Run HTTP action area can run (id upper
   * case), Home Assistant's services (`domain.service`, sorted) for Call
   * service, and the section's words. */
  taps: {
    areas: TemplateTapArea[];
    pages: readonly { id: string; name: string }[];
    /** `name` is shown, with its mark; `plain` is the action's own name. */
    httpActions: readonly { id: string; name: string; plain?: string }[];
    services: readonly string[];
    words: {
      label: string; help: string; addLabel: string; placeHint: string; urlHint: string;
      actionLabels: Record<TemplateTapAction, string>;
      actionHints: Partial<Record<TemplateTapAction, string>>;
      serviceHint: string; dataHint: string;
      confirmLabel: string; confirmHint: string; markerHint: string;
    };
  };
  busy: boolean;
  hass: HassLike;
  icons: IconProvider;
  /** Where a recipe or a picked entity left the caret, for the text just set. */
  caret(): number | undefined;
  write(text: string, typing: boolean): void;
  remember(position: number, root: Node): void;
  ended(): void;
  setColumns(on: boolean): void;
  setLines(value: string): void;
  /** "off" removes the key; any other value is whole minutes. */
  setRefresh(value: string): void;
  /** "auto" removes the key; any other value is a whole zoom level. */
  setMapZoom(value: string): void;
  setTitle(text: string): void;
  setTitleHidden(hidden: boolean): void;
  setTitlePosition(position: number, typing: boolean): void;
  setTitleSize(size: number, typing: boolean): void;
  setTitleColor(color: string | undefined, typing: boolean): void;
  setLayout(layout: TemplateTileLayout | undefined, typing?: boolean): void;
  /** Writes the tap areas; `typing` joins a drag or typing into one undo step. */
  setTaps(areas: TemplateTapArea[], typing: boolean): void;
  picture(maxWidth: number, maxHeight: number): TemplateTilePicture | undefined;
  /** The guide and the examples, drawn closed at the foot. */
  examples: TemplateResult;
  /** The recipe buttons, Quick add's Values row. */
  values: TemplateResult;
  /** Insert entity and its hint, drawn under Quick add. */
  helpers: TemplateResult;
}

const PREFS_KEY = "wrist-assistant-panel.template-editor.v1";
const SMALL_TEXT = 0.6;
const TILE_W = 280;
const TILE_H = 230;
type Prefs = TemplateCodeOptions;

function readPrefs(): Prefs {
  const start: Prefs = { view: "full", format: true, wrap: true, rows: true };
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}");
    if (typeof raw !== "object" || raw === null) return start;
    const r = raw as Record<string, unknown>;
    return {
      view: r["view"] === "sections" ? "sections" : "full",
      format: r["format"] !== false,
      wrap: r["wrap"] !== false,
      rows: r["rows"] !== false,
    };
  } catch {
    return start;
  }
}

/** A coloured run's CSS (`[color:SPEC]`), or nothing for the text's own. */
function runStyle(spec: string | undefined): string {
  const c = spec === undefined ? undefined : templateIconColor(spec);
  return c === undefined ? "" : `color:${c.hex}${c.alpha < 1 ? `;opacity:${c.alpha}` : ""}`;
}

export class WaTemplateEditor extends LitElement {
  static override properties = { data: { attribute: false } };

  declare data: TemplateEditorData;
  private prefs = readPrefs();
  private code: TemplateCode | undefined;
  private loading = false;
  private tileId: string | undefined;
  private selection = { from: 0, to: 0, head: 0, focused: false };
  /** The tile whose code has had the caret put in it, so Quick add goes at
   * the caret; before that it goes at the end. */
  private caretTile: string | undefined;
  private cached: { text: string; scan: SourceScan } | undefined;
  private flipFrom: Map<string, DOMRect> | undefined;
  private flipGuides = false;
  /** The title is picked on the tile: its Align, Size and Title color show
   * in the box under the tile, where a picked item's settings show. */
  private titlePickedTile: string | undefined;
  private get titlePicked(): boolean { return this.titlePickedTile !== undefined && this.titlePickedTile === this.data.tileId; }
  /** Show title was turned on for this tile before it had any words, so its
   * box shows while it is empty. */
  private titleOpenTile: string | undefined;
  /** Show title: on while the tile has a title that is not hidden, or was
   * just turned on for a title still to be typed. */
  private get titleOn(): boolean {
    const t = this.data.title;
    return !t.hidden && (t.text.trim() !== "" || this.titleOpenTile === this.data.tileId);
  }

  private toggleTitle(): void {
    const d = this.data;
    if (this.titleOn) {
      if (d.title.text.trim() !== "") d.setTitleHidden(true);
      this.titleOpenTile = undefined;
      this.titlePickedTile = undefined;
      this.requestUpdate();
      return;
    }
    if (d.title.hidden) d.setTitleHidden(false);
    this.titleOpenTile = d.tileId;
    this.titlePickedTile = d.tileId;
    this.items.clearSelection();
    this.requestUpdate();
    void this.updateComplete.then(() => { if (d.title.text.trim() === "") this.querySelector<HTMLInputElement>(".te-title")?.focus(); });
  }
  private lastFace: { tileId: string; device: string; face: TemplateResult } | undefined;
  private readonly items = new TemplateItemEditor({
    data: () => this.data,
    text: () => this.code?.text() ?? this.data.text,
    element: this,
    update: () => this.requestUpdate(),
    write: text => {
      if (this.code !== undefined) this.code.change(0, this.code.text().length, text);
      else this.data.write(text, false);
      this.requestUpdate();
    },
    showCode: (from, to) => this.code?.highlight(from, to),
    tap: (row, cell) => this.taps.itemTap(row, cell),
  });
  private readonly taps = new TemplateTapEditor({
    data: () => this.data,
    element: this,
    update: () => this.requestUpdate(),
    drawn: () => this.updateComplete,
  });

  /** Draws into the parent's root: see the top of this file. */
  protected override createRenderRoot(): HTMLElement {
    return this;
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.items.dispose();
    this.taps.dispose();
    this.code?.destroy();
    this.code = undefined;
    this.tileId = undefined;
    this.querySelector(".te-cm")?.replaceChildren();
  }

  private scan(): SourceScan {
    const text = this.code?.text() ?? this.data.text;
    if (this.cached?.text !== text) this.cached = { text, scan: scanTemplateSource(text) };
    return this.cached.scan;
  }

  private renderedRows(): TemplateCell[][] | undefined {
    const render = this.data.render;
    return render?.ok === true ? templateRows(render.value) : undefined;
  }

  private aligned(scan: SourceScan): AlignedRow[] | undefined {
    const rows = this.renderedRows();
    return rows === undefined ? undefined : alignTemplate(scan, rows);
  }

  private setPrefs(change: Partial<Prefs>): void {
    this.prefs = { ...this.prefs, ...change };
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(this.prefs));
    } catch {
      // Private browsing: the choice lasts this page.
    }
    this.code?.setOptions(this.prefs);
    this.requestUpdate();
  }

  private glyph(symbol: string, px: number, color: string): TemplateResult | typeof nothing {
    const drawn = this.data.icons.render(symbol, px, color);
    return drawn === undefined ? nothing : html`<svg width=${px} height=${px} viewBox=${`0 0 ${px} ${px}`} aria-hidden="true">${drawn}</svg>`;
  }

  /** An icon's colour as drawn (its own, else its run's), else the text's. */
  private cellColor(cell: TemplateCell | undefined): string {
    const spec = cell?.icon?.color;
    return (spec === undefined ? undefined : templateIconColor(spec)?.hex) ?? "currentColor";
  }

  private async mount(): Promise<void> {
    if (this.loading || this.code !== undefined) return;
    this.loading = true;
    const { createTemplateCode } = await import("./template-code.js");
    this.loading = false;
    const parent = this.querySelector<HTMLElement>(".te-cm");
    if (parent === null || !this.isConnected) return;
    this.querySelector(".te-plain")?.remove();
    this.code = createTemplateCode(parent, this.data.text, this.prefs, {
      head: (row, scan) => this.rowHead(row, scan),
      pill: (from, scan) => this.pill(from, scan),
      issues: (scan, caret) => this.nameIssues(scan, caret),
      rowLimit: () => this.currentPicture()?.rowLimit ?? 10,
      entities: () => this.entityOptions(),
      symbols: () => (this.data.icons.names() ?? []).map((label) => ({ label, type: "icon" })),
      colors: () => WATCH_APP.template.richText.colorNames.filter((c: string) => c !== "grey").map((label: string) => ({ label, type: "color" })),
      rowActions: () => {
        const labels = this.data.taps.words.actionLabels;
        return (Object.keys(labels) as TemplateTapAction[]).map((label) => ({ label, detail: labels[label], type: "action" }));
      },
      pages: () => this.namedOptions(this.data.taps.pages, "page"),
      httpActions: () => this.namedOptions(this.data.taps.httpActions, "http"),
      tapNames: () => ({ pages: this.data.taps.pages, httpActions: this.data.taps.httpActions }),
      services: () => this.data.taps.services.map((label) => ({ label, type: "service" })),
      attributes: (entityId) => {
        const attributes = this.data.hass.states[entityId]?.attributes ?? {};
        return Object.keys(attributes).sort().map((label) => {
          const value = attributes[label];
          const shown = typeof value === "string" || typeof value === "number" || typeof value === "boolean" ? String(value) : "";
          return { label, detail: shown.length > 24 ? `${shown.slice(0, 23)}…` : shown, type: "attribute" };
        });
      },
      drawOption: (completion) => {
        if (completion.type === "icon") return html`${this.glyph(completion.label, 14, "currentColor")}`;
        if (completion.type === "color") return html`<i style=${`background:${templateIconColor(completion.label)?.hex ?? "transparent"}`}></i>`;
        return undefined;
      },
    }, {
      changed: (text) => this.data.write(text, true),
      selected: (from, to, head, focused) => {
        this.selection = { from, to, head, focused };
        if (focused) this.caretTile = this.data.tileId;
        this.data.remember(head, this.getRootNode());
        this.lightTile();
      },
      blurred: () => this.data.ended(),
      tapRow: (row) => {
        this.tapRow = row;
        this.lightTapRow();
      },
    });
    this.tileId = this.data.tileId;
    this.requestUpdate();
  }

  /** Pages or HTTP actions for `[tap:page` and `[tap:http`: each by its
   * name, or by its id when another has the same name. */
  private namedOptions(items: readonly { id: string; name: string; plain?: string }[], type: string): { label: string; apply: string; detail?: string; type: string }[] {
    const count = new Map<string, number>();
    for (const item of items) {
      const key = (item.plain ?? item.name).toLowerCase();
      count.set(key, (count.get(key) ?? 0) + 1);
    }
    return items.map((item) => {
      const name = item.plain ?? item.name;
      const unique = count.get(name.toLowerCase()) === 1 && name.trim() !== "";
      return { label: item.name, apply: unique ? name : item.id, ...(unique ? {} : { detail: item.id }), type };
    });
  }

  private entityOptions(): { label: string; detail: string; type: string; boost: number }[] {
    const states = this.data.hass.states;
    return Object.keys(states).sort().map((id) => {
      const entity = states[id]!;
      const unit = entity.attributes?.["unit_of_measurement"];
      const name = entity.attributes?.["friendly_name"];
      return {
        label: id,
        detail: `${typeof name === "string" ? `${name}  ` : ""}${entity.state}${typeof unit === "string" ? ` ${unit}` : ""}`,
        type: "entity",
        boost: id.startsWith("sensor.") ? 1 : 0,
      };
    });
  }

  private nameIssues(scan: SourceScan, caret: number): SourceIssue[] {
    const names = this.data.icons.names();
    return templateNameIssues(scan, { entities: Object.keys(this.data.hass.states), symbols: names }, caret);
  }

  private rowHead(row: number, scan: SourceScan): { key: string; draw: TemplateResult } {
    const aligned = this.aligned(scan)?.find((r) => r.row === row);
    const number = html`<span class="te-chv" aria-hidden="true">▸</span><span class="te-rn">${row + 1}</span>`;
    if (aligned !== undefined) {
      const key = `${row}:${JSON.stringify(aligned.cells.map((c) => c.cell))}`;
      return { key, draw: html`${number}<span class="te-rr">${aligned.cells.map((c) => html`${c.cell.icon === undefined ? nothing : html`<span class="te-g" style=${`color:${this.cellColor(c.cell)}`}>${this.glyph(c.cell.icon.symbol, 14, this.cellColor(c.cell))}</span>`}<span>${c.cell.runs.length === 0 ? c.cell.text : c.cell.runs.map((run) => html`<span style=${runStyle(run.color)}>${run.text}</span>`)}</span>`)}</span>` };
    }
    const tokens = scan.rows[row]?.tokens ?? [];
    const words = tokens.filter((t) => t.silent !== true).map((t) => (t.kind === "text" ? t.src : t.kind === "icon" ? t.symbol ?? "" : "{ }")).join(" ");
    return { key: `${row}:${words}`, draw: html`${number}<span class="te-rr plain">${words === "" ? "Empty row" : words}</span>` };
  }

  private pill(from: number, scan: SourceScan): { key: string; draw: TemplateResult } | undefined {
    const token = scan.rows.flatMap((r) => r.tokens).find((t) => t.from === from);
    if (token === undefined) return undefined;
    const aligned = this.aligned(scan);
    if (token.kind === "icon") {
      const cell = aligned?.flatMap((r) => r.cells).find((c) => c.icon?.from === from)?.cell;
      const symbol = cell?.icon?.symbol ?? token.symbol ?? "";
      const color = this.cellColor(cell);
      return { key: `i:${from}:${symbol}:${color}`, draw: html`<span class="te-pill i"><span class="te-g" style=${`color:${color}`}>${this.glyph(symbol, 13, color)}</span>${symbol}</span>` };
    }
    if (token.kind !== "expr") return undefined;
    const value = templateTokenValues(aligned).get(from);
    const named = token.src.match(/['"]([a-z_]+\.[a-z0-9_]+)['"]/)?.[1];
    const entity = named === undefined ? undefined : this.data.hass.states[named];
    if (entity !== undefined) {
      const name = entity.attributes?.["friendly_name"];
      const label = typeof name === "string" ? name : named!;
      const shown = value ?? entity.state;
      return { key: `e:${from}:${label}:${shown}`, draw: html`<span class="te-pill e">${label} <b>${shown}</b></span>` };
    }
    return { key: `j:${from}:${value ?? ""}`, draw: html`<span class="te-pill j">{ }${value === undefined || value === "" ? nothing : html` <b>${value}</b>`}</span>` };
  }

  /** The one picture: the iPhone and the watch fit a template the same way
   * now, so the device the page editor shows draws it. */
  private currentPicture(): TemplateTilePicture | undefined {
    return this.data.picture(TILE_W, TILE_H);
  }

  /** Lights the tile's parts the caret is in, and marks parts that can be found. */
  private lightTile(): void {
    const tile = this.querySelector<HTMLElement>(".te-tile");
    if (tile === null) return;
    const { from, to, focused } = this.selection;
    const aligned = this.aligned(this.scan());
    tile.classList.toggle("found", this.renderedRows() !== undefined);
    const at = (range: { from: number; to: number } | undefined): boolean => {
      if (range === undefined || !focused) return false;
      return from === to ? from >= range.from && from <= range.to : from < range.to && to > range.from;
    };
    for (const part of tile.querySelectorAll<HTMLElement>("[data-tp]")) {
      const cell = aligned?.[Number(part.dataset["tr"])]?.cells[Number(part.dataset["tc"])];
      part.classList.toggle("on", at(part.dataset["tp"] === "icon" ? cell?.icon : cell?.text));
    }
  }

  /** The scan row whose `[tap:` marker the pointer or caret is on, or -1. */
  private tapRow = -1;

  /** A soft band over the rows the pointed `[tap:` marker makes on the
   * tile, as a tap area is drawn, or one over each cell with an action when
   * a row has several. Nothing when it cannot be told which rows those are,
   * or the tile shows an old answer. */
  private lightTapRow(): void {
    const tile = this.querySelector<HTMLElement>(".te-tile");
    if (tile === null) return;
    tile.querySelectorAll(".te-taprow").forEach((el) => el.remove());
    const render = this.data.render;
    if (this.tapRow < 0 || this.taps.editing || render?.ok !== true || this.currentPicture()?.stale !== false) return;
    const scan = this.scan();
    const rows = templateTapDrawnRows(scan, this.tapRow, render.value, this.aligned(scan));
    if (rows.length === 0) return;
    const box = tile.getBoundingClientRect();
    const free = tile.querySelector(".wp-tpl-free") !== null;
    const face = tile.querySelector<HTMLElement>(".wp-tpl-grid, .wp-tpl-text, .wp-tpl-free")?.getBoundingClientRect();
    const band = (r: { left: number; right: number; top: number; bottom: number }): void => {
      const el = document.createElement("i");
      el.className = "te-taprow";
      el.style.left = `${r.left - box.left - 3}px`;
      el.style.top = `${r.top - box.top - 1.5}px`;
      el.style.width = `${r.right - r.left + 6}px`;
      el.style.height = `${r.bottom - r.top + 3}px`;
      tile.appendChild(el);
    };
    for (const row of rows) {
      const cells = free ? undefined : templateTapDrawnCells(render.value, row);
      if (cells !== undefined) {
        cells.forEach((cell) => this.cellBoxes(tile, row, cell).forEach(band));
        continue;
      }
      const parts = [...tile.querySelectorAll<HTMLElement>(`[data-tr="${row}"], [data-trow="${row}"]`)].map((el) => el.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0);
      if (parts.length === 0) continue;
      // An item layout puts a row's parts anywhere: each gets its own box.
      if (free) { parts.forEach(band); continue; }
      const top = Math.min(...parts.map((r) => r.top)), bottom = Math.max(...parts.map((r) => r.bottom));
      const left = face === undefined ? Math.min(...parts.map((r) => r.left)) : Math.min(face.left, ...parts.map((r) => r.left));
      const right = face === undefined ? Math.max(...parts.map((r) => r.right)) : Math.max(face.right, ...parts.map((r) => r.right));
      band({ left, right, top, bottom });
    }
  }

  /** Where a cell is drawn: one box, or one for each line its words wrap to. */
  private cellBoxes(tile: HTMLElement, row: number, cell: number): { left: number; right: number; top: number; bottom: number }[] {
    const lines: { left: number; right: number; top: number; bottom: number }[] = [];
    const rects = [...tile.querySelectorAll<HTMLElement>(`[data-tr="${row}"][data-tc="${cell}"]`)].flatMap((el) => [...el.getClientRects()]).filter((r) => r.width > 0 && r.height > 0);
    for (const r of rects) {
      const line = lines.find((l) => Math.min(l.bottom, r.bottom) - Math.max(l.top, r.top) > Math.min(l.bottom - l.top, r.height) / 2);
      if (line === undefined) lines.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
      else {
        line.left = Math.min(line.left, r.left); line.right = Math.max(line.right, r.right);
        line.top = Math.min(line.top, r.top); line.bottom = Math.max(line.bottom, r.bottom);
      }
    }
    return lines;
  }

  /** Whether a pointer or click event landed on the title's words. */
  private onTitle(event: Event): boolean {
    return (event.target as Element | null)?.closest?.(".wp-tpl-title-text") != null;
  }

  /** A press on the title picks it and no item; any other press leaves the
   * title and goes to the items. */
  private tilePointerDown(event: PointerEvent): void {
    if (this.taps.editing) return;
    if (event.button === 0 && this.onTitle(event)) {
      event.preventDefault();
      this.pickTitle();
      return;
    }
    if (this.titlePickedTile !== undefined) { this.titlePickedTile = undefined; this.requestUpdate(); }
    this.items.start(event);
  }

  /** Picks the title, and no item. */
  private pickTitle(): void {
    if (this.titlePicked) return;
    this.titlePickedTile = this.data.tileId;
    this.items.clearSelection();
    this.requestUpdate();
  }

  /** The picked title's box, as a picked item's: Position in percent with
   * its slider and Left, Center and Right, a color button, and Size in
   * points with its slider. A blue dot puts each back. */
  private titleInspector(): TemplateResult {
    const d = this.data, t = d.title, busy = d.busy;
    const dot = (changed: boolean, name: string, reset: () => void) => changed
      ? html`<button type="button" class="te-reset-dot" aria-label=${`Reset ${name}`} title=${`Reset ${name}`} @click=${() => { d.ended(); reset(); }}></button>`
      : nothing;
    const own = t.color === undefined ? undefined : templateIconColor(t.color);
    const size = (e: Event) => d.setTitleSize(Number((e.target as HTMLInputElement).value), true);
    const p = t.positions, percent = Math.round(t.position * 100);
    const position = (e: Event) => d.setTitlePosition(Number((e.target as HTMLInputElement).value) / 100, true);
    return html`<section class="te-item-inspector" aria-label="Title">
      <div class="te-item-head"><b>${t.text.trim()}</b></div>
      <div class="te-item-field"><span>Position${dot(t.position !== p.absent, "position", () => d.setTitlePosition(p.absent, false))}</span>
        <div class="te-seg te-title-align" role="group" aria-label="Title position">${p.presets.map(([value, words]) => html`<button type="button" class=${t.position === value ? "on" : ""} aria-pressed=${t.position === value ? "true" : "false"} ?disabled=${busy} @click=${() => d.setTitlePosition(value, false)}>${words}</button>`)}</div>
        <div class="te-item-size"><input type="number" aria-label="Title position" min=${p.min * 100} max=${p.max * 100} step=${p.step * 100} .value=${String(percent)} ?disabled=${busy} @input=${position} @blur=${() => d.ended()}><span>%</span></div>
        <input type="range" aria-label="Title position slider" min=${p.min * 100} max=${p.max * 100} step=${p.step * 100} .value=${String(percent)} ?disabled=${busy} @input=${position} @change=${() => d.ended()}></div>
      <label class="te-item-color"><input type="color" aria-label="Title color" .value=${own?.hex ?? "#FFFFFF"} ?disabled=${busy}
        @input=${(e: Event) => d.setTitleColor((e.target as HTMLInputElement).value.toUpperCase(), true)} @blur=${() => d.ended()}><span>Color<small>${t.color ?? "Inherited"}</small></span>${dot(t.color !== undefined, "color", () => d.setTitleColor(undefined, false))}</label>
      <div class="te-item-field"><span>Size${dot(t.size !== t.sizes.absent, "size", () => d.setTitleSize(t.sizes.absent, false))}</span>
        <div class="te-item-size"><input type="number" aria-label="Title size" min=${t.sizes.min} max=${t.sizes.max} step=${t.sizes.step} .value=${String(t.size)} ?disabled=${busy} @input=${size} @blur=${() => d.ended()}><span>pt</span></div>
        <input type="range" aria-label="Title size slider" min=${t.sizes.min} max=${t.sizes.max} step=${t.sizes.step} .value=${String(t.size)} ?disabled=${busy} @input=${size} @change=${() => d.ended()}></div>
    </section>`;
  }

  /** Remembers where the cells are, so they can glide to their new places. */
  private toggleColumns(): void {
    const on = !this.data.columns;
    const rects = new Map<string, DOMRect>();
    this.querySelectorAll<HTMLElement>(".te-tile [data-tp]").forEach((part) => rects.set(`${part.dataset["tr"]}-${part.dataset["tc"]}-${part.dataset["tp"]}`, part.getBoundingClientRect()));
    this.flipFrom = rects;
    this.flipGuides = on;
    this.data.setColumns(on);
  }

  private runFlip(): void {
    const from = this.flipFrom;
    if (from === undefined || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      this.flipFrom = undefined;
      return;
    }
    this.flipFrom = undefined;
    const tile = this.querySelector<HTMLElement>(".te-tile");
    if (tile === null) return;
    tile.querySelectorAll<HTMLElement>("[data-tp]").forEach((part) => {
      const before = from.get(`${part.dataset["tr"]}-${part.dataset["tc"]}-${part.dataset["tp"]}`);
      if (before === undefined) return;
      const after = part.getBoundingClientRect();
      const dx = before.left - after.left;
      const dy = before.top - after.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
      part.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: "none" }], { duration: 480, easing: "cubic-bezier(.2,.85,.2,1)" });
    });
    if (!this.flipGuides) return;
    const box = tile.getBoundingClientRect();
    const seen = new Set<number>();
    tile.querySelectorAll<HTMLElement>(".wp-tpl-cell").forEach((cell) => {
      const x = Math.round(cell.getBoundingClientRect().left - box.left);
      if (seen.has(x)) return;
      seen.add(x);
      const guide = document.createElement("i");
      guide.className = "te-guide";
      guide.style.left = `${x}px`;
      tile.appendChild(guide);
      guide.addEventListener("animationend", () => guide.remove());
    });
  }

  /** Large is a popover of the same element, so the code editor and its undo
   * stay as they are. Not a `<dialog>`: the page editor takes an open dialog
   * to mean its keyboard shortcuts are off. */
  private openLarge(): void {
    this.querySelector<HTMLElement>(".te-d")?.showPopover();
    this.requestUpdate();
    // Its button is gone now, and Escape has to land here, not on the page.
    void this.updateComplete.then(() => this.querySelector<HTMLElement>(".te-large-h button")?.focus());
  }

  private closeLarge(): void {
    this.querySelector<HTMLElement>(".te-d")?.hidePopover();
    this.requestUpdate();
  }

  /** Puts quick add `id` in at the caret, as one undo step, and opens the
   * code box's suggestions where it asks for them. */
  private quickAdd(id: string): void {
    const d = this.data;
    if (d.busy) return;
    const text = this.code?.text() ?? d.text;
    const caret = this.code !== undefined && this.caretTile === d.tileId ? this.code.caret() : undefined;
    const edit = quickAddEdit(id, text, caret);
    if (edit === undefined) return;
    d.ended();
    if (this.code !== undefined) {
      this.code.put(edit);
      d.write(this.code.text(), false);
    } else {
      d.write(applyQuickAdd(text, edit), false);
    }
    d.ended();
  }

  /** Quick add under the code: the recipes as Values, then Style, Taps and
   * Logic. A press keeps the caret in the code. */
  private quickAddRows(): TemplateResult {
    const d = this.data;
    const row = (label: string, buttons: unknown) => html`<div class="te-quick-row"><span class="te-quick-lab">${label}</span><div class="tpl-recipes" role="group" aria-label=${label}>${buttons}</div></div>`;
    return html`<div class="te-quick" role="group" aria-label="Quick add">
      <div class="te-quick-h">Quick add</div>
      ${row("Values", d.values)}
      ${QUICK_ADD_GROUPS.map((g) => row(g.label, QUICK_ADDS.filter((q) => q.group === g.group).map((q) => html`<button type="button" class="small tpl-recipe" data-quick=${q.id} title=${q.title} ?disabled=${d.busy}
        @mousedown=${(e: MouseEvent) => e.preventDefault()} @click=${() => this.quickAdd(q.id)}>${q.label}</button>`)))}
    </div>`;
  }

  /** A card's title bar, with anything else at its end. */
  private cardHead(title: string, end: unknown = nothing): TemplateResult {
    return html`<div class="te-card-h"><h4 class="te-card-t">${title}</h4>${end}</div>`;
  }

  protected override render(): TemplateResult {
    const d = this.data;
    const picture = this.currentPicture();
    const scan = this.scan();
    const issues = [...(scan.open === undefined ? [] : [scan.open]), ...this.nameIssues(scan, this.selection.focused && this.selection.from === this.selection.to ? this.selection.head : -1)];
    const refused = d.render?.ok === false && scan.open === undefined ? d.render.error : undefined;
    const small = picture !== undefined && !picture.stale && picture.textScale < SMALL_TEXT;
    let face = picture?.face;
    if (picture !== undefined) {
      const last = this.lastFace;
      if (picture.stale && last?.tileId === d.tileId && last.device === picture.device) face = last.face;
      else if (!picture.stale) this.lastFace = { tileId: d.tileId, device: picture.device, face: picture.face };
    }
    const large = this.querySelector<HTMLElement>(".te-d")?.matches(":popover-open") === true;
    const p = this.prefs;
    const viewButton = (view: TemplateCodeView, words: string) => html`<button type="button" class=${p.view === view ? "on" : ""} aria-pressed=${p.view === view ? "true" : "false"} @click=${() => this.setPrefs({ view })}>${words}</button>`;
    const chip = (key: "rows" | "format" | "wrap", words: string, title: string) => html`<button type="button" class="te-chip ${p[key] ? "on" : ""}" title=${title} aria-pressed=${p[key] ? "true" : "false"} @click=${() => this.setPrefs({ [key]: !p[key] })}>${words}</button>`;
    // The keys here are for what is picked in the template, never for the tile.
    return html`<div class="te-d" popover="manual" data-own-keys @keydown=${(e: KeyboardEvent) => { if (e.key !== "Escape" || e.defaultPrevented || !large) return; e.preventDefault(); this.closeLarge(); }}>
      <div class="te-root">
        ${large ? html`<div class="te-large-h"><b>Template</b><button type="button" class="small" @click=${() => this.closeLarge()}>Done</button></div>` : nothing}
        <div class="te-grid">
          <div class="te-col">
            <section class="te-card te-tile-card" data-card="tile" aria-label="Tile">
              ${this.cardHead("Tile")}
              <div class="te-card-b">
                ${picture === undefined ? nothing : html`<div class="te-well">
                  <div class="te-tile" tabindex="0" role="group" aria-label="Template preview" @pointerdown=${(e: PointerEvent) => this.tilePointerDown(e)} @click=${(e: MouseEvent) => { if (!this.taps.editing && !this.onTitle(e)) this.items.press(e); }} @keydown=${(e: KeyboardEvent) => { if (!this.taps.key(e)) this.items.key(e); }} @contextmenu=${(e: MouseEvent) => { if (e.ctrlKey) e.preventDefault(); }}>${face}${this.taps.overlay()}</div>
                  ${small ? html`<div class="te-small" role="status">Text is small.</div>` : nothing}
                </div>`}
                ${this.taps.editing ? nothing : this.items.toolbar()}
                ${this.taps.editing
                  ? nothing
                  : this.titlePicked && this.titleOn && d.title.text.trim() !== "" && !this.items.layoutDraws()
                    ? this.titleInspector()
                    : this.items.inspector()}
              </div>
            </section>
            ${!this.items.layoutDraws() ? html`<section class="te-card te-opts" data-card="display" aria-label="Display">
              ${this.cardHead("Display")}
              <div class="te-card-b">
                <label class="te-sw"><span><b>${d.title.label}</b><small>${d.title.help}</small></span>
                <button type="button" class="te-switch ${this.titleOn ? "on" : ""}" role="switch" aria-checked=${this.titleOn ? "true" : "false"} aria-label=${d.title.label} ?disabled=${d.busy} @click=${() => this.toggleTitle()}></button></label>
                ${this.titleOn ? html`<div class="te-title-row"><input class="te-title" type="text" aria-label="Title" placeholder=${d.title.placeholder} ?disabled=${d.busy} .value=${d.title.text}
                  @focus=${() => { this.titleOpenTile = d.tileId; this.pickTitle(); }}
                  @input=${(e: Event) => d.setTitle((e.target as HTMLInputElement).value)} @blur=${() => d.ended()}><small>${d.title.styleHint}</small></div>` : nothing}
                <label class="te-sw"><span><b>Line up columns</b><small>Each icon starts a column.</small></span>
                <button type="button" class="te-switch ${d.columns ? "on" : ""}" role="switch" aria-checked=${d.columns ? "true" : "false"} aria-label="Line up columns" ?disabled=${d.busy} @click=${() => this.toggleColumns()}></button></label>
                <label class="te-sw"><span><b>${d.lines.label}</b><small>${d.lines.help}</small></span>
                <select class="te-lines" aria-label=${d.lines.label} ?disabled=${d.busy} @change=${(e: Event) => d.setLines((e.target as HTMLSelectElement).value)}>${d.lines.menu.options.map((o) => html`<option value=${o.value} ?disabled=${o.disabled === true} .selected=${live(o.value === d.lines.menu.selected)}>${o.label}</option>`)}</select></label>
                <label class="te-sw"><span><b>${d.refresh.label}</b><small>${d.refresh.help}</small></span>
                <select class="te-lines" aria-label=${d.refresh.label} ?disabled=${d.busy} @change=${(e: Event) => d.setRefresh((e.target as HTMLSelectElement).value)}>${d.refresh.menu.options.map((o) => html`<option value=${o.value} ?disabled=${o.disabled === true} .selected=${live(o.value === d.refresh.menu.selected)}>${o.label}</option>`)}</select></label>
                ${d.mapZoom === undefined ? nothing : html`<label class="te-sw"><span><b>${d.mapZoom.label}</b><small>${d.mapZoom.help}</small></span>
                <select class="te-lines" aria-label=${d.mapZoom.label} ?disabled=${d.busy} @change=${(e: Event) => d.setMapZoom((e.target as HTMLSelectElement).value)}>${d.mapZoom.menu.options.map((o) => html`<option value=${o.value} ?disabled=${o.disabled === true} .selected=${live(o.value === d.mapZoom!.menu.selected)}>${o.label}</option>`)}</select></label>`}
              </div>
            </section>` : nothing}
          </div>
          <div class="te-col">
            <section class="te-card te-right" data-card="code" aria-label="Template code">
              ${this.cardHead("Template code", large ? nothing : html`<button type="button" class="te-chip te-card-end" title="Open a larger editor" @click=${() => this.openLarge()}>Open large</button>`)}
              <div class="te-card-b">
                <div class="te-bar">
                  ${p.view === "full" ? html`${chip("rows", "Rows", "Show row numbers and the lines between rows")}${chip("format", "Format", "Show each column on its own line")}${chip("wrap", "Wrap", "Wrap long lines")}` : nothing}
                  <div class="te-seg" role="group" aria-label="View">${viewButton("sections", "Sections")}${viewButton("full", "Full code")}</div>
                </div>
                <div class="te-cm">
                  ${this.code === undefined ? html`<textarea class="te-plain" rows="6" spellcheck="false" aria-label="Template" .value=${d.text}
                    @input=${(e: Event) => d.write((e.target as HTMLTextAreaElement).value, true)} @blur=${() => d.ended()}></textarea>` : nothing}
                </div>
                ${issues.length === 0 ? nothing : html`<div class="te-issues">${issues.map((issue) => html`<div class="te-issue" role="status"><button type="button" class="te-issue-go" title="Show it in the code" @click=${() => this.code?.select(issue.from, issue.to)}>${issue.text}</button>${issue.fix === undefined ? nothing
                  : html`<button type="button" class="te-chip" @click=${() => this.code?.change(issue.fix!.from, issue.fix!.to, issue.fix!.insert)}>${issue.fix.words}</button>`}</div>`)}</div>`}
                ${refused === undefined ? nothing : html`<div class="te-issue" role="status"><span>${refused}</span></div>`}
                <div class="te-hint">${d.text.trim() === "" ? "Empty: the tile shows its symbol." : p.view === "sections" ? "Click a row to open it. Click a part to see its code." : p.format ? "Format changes the view only. The saved template stays the same." : "Type [icon:, [color:, [tap: or {{ for suggestions."}</div>
                ${this.quickAddRows()}
                ${d.helpers}
              </div>
            </section>
            ${this.taps.section()}
          </div>
        </div>
        <div class="te-foot">${d.examples}</div>
      </div>
    </div>`;
  }

  protected override firstUpdated(): void {
    void this.mount();
  }

  protected override updated(): void {
    const d = this.data;
    if (this.code !== undefined) {
      if (this.tileId !== d.tileId) {
        this.tileId = d.tileId;
        this.code.reset(d.text);
      } else if (this.code.text() !== d.text) {
        this.code.setText(d.text, d.caret());
      } else {
        this.code.refresh();
      }
    }
    this.querySelector(".te-tile .wp-tpl-title-text")?.classList.toggle("te-picked", this.titlePicked);
    this.lightTile();
    this.lightTapRow();
    this.runFlip();
    this.items.refresh();
    this.taps.refresh();
  }
}

if (!customElements.get("wa-template-editor")) customElements.define("wa-template-editor", WaTemplateEditor);

export const templateEditorStyles = css`
  wa-template-editor { display: block; min-width: 0; container-type: inline-size; }
  .te-d { position: static; display: block; width: auto; height: auto; margin: 0; padding: 0; border: 0; background: none; color: inherit; overflow: visible; }
  .te-d:popover-open { position: fixed; inset: 24px; width: auto; height: auto; padding: 16px; border: 1px solid var(--wa-line-strong); border-radius: 14px; background: var(--wa-card); overflow: auto; }
  .te-d::backdrop { background: rgba(0, 0, 0, 0.6); }
  .te-root { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
  .te-large-h { display: flex; align-items: center; justify-content: space-between; font-size: 14px; }
  /* Four cards: Tile, Template code, Display and Tap areas, each with the
     inspector's card look (a border and a thin bar of its own hue in its
     title bar). Narrow: one column in that order. Wide: Tile over Display
     on the left, Template code over Tap areas on the right, each column
     its own stack so neither side waits for the other's height. */
  .te-grid { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
  .te-col { display: contents; }
  .te-card[data-card="tile"] { order: 1; } .te-card[data-card="code"] { order: 2; } .te-card[data-card="display"] { order: 3; } .te-card[data-card="taps"] { order: 4; }
  @container (min-width: 620px) {
    .te-grid { display: grid; grid-template-columns: 340px minmax(0, 1fr); gap: 12px; align-items: start; }
    .te-col { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
  }
  .te-d:popover-open .te-grid { display: grid; grid-template-columns: 340px minmax(0, 1fr); gap: 12px; align-items: start; }
  .te-d:popover-open .te-col { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
  .te-card { --te-hue: 150, 150, 160; display: flex; flex-direction: column; min-width: 0; border: 1px solid var(--wa-line); border-radius: 14px; background: color-mix(in srgb, var(--wa-ink) 1.5%, var(--wa-card)); }
  .te-card[data-card="tile"] { --te-hue: 236, 186, 82; }
  .te-card[data-card="code"] { --te-hue: 176, 150, 255; }
  .te-card[data-card="display"] { --te-hue: 72, 206, 190; }
  .te-card[data-card="taps"] { --te-hue: 120, 190, 120; }
  .te-card-h { display: flex; align-items: center; gap: 8px; min-height: 22px; padding: 8px 12px; border-radius: 10px 10px 0 0; border-bottom: 1px solid var(--wa-line); background: color-mix(in srgb, var(--wa-ink) 4%, transparent); }
  .te-card-h::before { content: ""; display: block; flex: none; width: 3px; height: 13px; border-radius: 2px; background: rgb(var(--te-hue)); }
  .te-card-t { margin: 0; flex: 1; min-width: 0; font-size: 12.5px; font-weight: 600; color: var(--wa-ink); white-space: nowrap; text-transform: none; letter-spacing: normal; }
  .te-card-h .te-chip { flex: none; }
  .te-card-b { display: flex; flex-direction: column; gap: 8px; min-width: 0; padding: 10px 12px 12px; }
  .te-opts .te-card-b { gap: 10px; }
  .te-foot { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  /* Quick add: a quiet title, then each group's name beside its buttons. */
  .te-quick { display: flex; flex-direction: column; gap: 6px; margin-top: 2px; padding-top: 10px; border-top: 1px solid var(--wa-line); }
  .te-quick-h { font-size: 12px; font-weight: 600; color: var(--wa-label, var(--wa-muted)); }
  .te-quick-row { display: grid; grid-template-columns: 52px minmax(0, 1fr); gap: 8px; align-items: start; }
  .te-quick-lab { padding-top: 4px; font-size: 11.5px; color: var(--wa-muted); }
  .te-quick + .tpl-box { padding-top: 4px; }
  .te-well { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 8px 10px 10px; border: 1px solid var(--wa-line); border-radius: 14px; background: var(--wa-well, #000); }
  .te-seg { display: inline-flex; padding: 2px; border-radius: 999px; background: var(--wa-panel); }
  .te-well .te-seg { align-self: flex-end; }
  .te-seg button { font: inherit; font-size: 11.5px; font-weight: 600; min-height: 22px; padding: 2px 9px; border: 0; border-radius: 999px; background: none; color: var(--wa-muted); cursor: pointer; }
  .te-seg button.on { background: var(--wa-seg-on, var(--wa-hover)); color: var(--wa-ink); }
  .te-tile { cursor: crosshair; touch-action: none; user-select: none; -webkit-user-select: none; position: relative; display: flex; justify-content: center; max-width: 100%; }
  .te-tile [data-tp] { pointer-events: auto; }
  /* The rows a [tap:] marker in the code makes, while it is pointed at. */
  .te-taprow { position: absolute; z-index: 6; box-sizing: border-box; border: 1.5px solid color-mix(in srgb, var(--wa-hue-blue) 70%, transparent); border-radius: 4px; background: color-mix(in srgb, var(--wa-hue-blue) 18%, transparent); pointer-events: none; }
  .te-tile [data-tk] { cursor: grab; touch-action: none; user-select: none; -webkit-user-select: none; }
  .te-free-grid .wp-tpl::after { content: ""; position: absolute; inset: 0; background-image: linear-gradient(to right, rgba(210, 231, 255, .13) 1px, transparent 1px), linear-gradient(to bottom, rgba(210, 231, 255, .13) 1px, transparent 1px); background-size: 5% 5%; pointer-events: none; z-index: 3; }
  .te-item-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 11.5px; }
  .te-item-tools label { display: flex; align-items: center; gap: 4px; }
  .te-item-tools input { margin: 0; accent-color: var(--wa-hue-blue); }
  .te-item-link { border: 0; padding: 3px 0; font: inherit; color: var(--wa-hue-blue); background: transparent; cursor: pointer; }
  .te-item-link:disabled { opacity: .45; cursor: default; }
  .te-item-inspector { display: flex; flex-direction: column; gap: 10px; padding: 11px; border: 1px solid var(--wa-line-strong); border-radius: 12px; background: color-mix(in srgb, var(--wa-ink) 3%, transparent); }
  .te-item-head, .te-item-field > span { display: flex; align-items: center; gap: 5px; min-height: 20px; font-size: 12px; }
  .te-item-head { justify-content: space-between; }
  .te-item-head b { overflow-wrap: anywhere; }
  .te-item-field { display: flex; flex-direction: column; gap: 5px; font-size: 11.5px; color: var(--wa-muted); }
  .te-item-field input:not([type=range]), .te-symbol-picker input { box-sizing: border-box; width: 100%; min-width: 0; background: var(--wa-field, var(--wa-input)); color: var(--wa-ink); border: 1px solid var(--wa-line-strong); border-radius: 6px; padding: 5px 7px; font: inherit; }
  .te-reset-dot { width: 20px; height: 20px; padding: 0; display: inline-flex; align-items: center; justify-content: center; border: 0; background: none; cursor: pointer; flex: none; }
  .te-reset-dot::before { content: ""; width: 5px; height: 5px; border-radius: 50%; background: var(--wa-hue-blue); }
  .te-item-align { display: flex; gap: 6px; }
  .te-item-align button { flex: 1; display: flex; align-items: center; justify-content: center; gap: 3px; min-width: 0; padding: 6px 4px; border: 1px solid var(--wa-line-strong); border-radius: 8px; background: var(--wa-panel); color: var(--wa-ink); font: inherit; font-size: 11px; cursor: pointer; }
  .te-item-align button:hover { border-color: var(--wa-hue-blue); }
  .te-item-align button:disabled { opacity: .45; cursor: default; }
  .te-item-size { display: flex; align-items: center; gap: 6px; }
  .te-item-field input[type=range] { width: 100%; accent-color: var(--wa-hue-blue); }
  .te-item-color { display: flex; align-items: center; gap: 8px; font-size: 11.5px; }
  .te-item-color > span { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  .te-item-color small { display: block; color: var(--wa-muted); }
  .te-item-color input { width: 28px; height: 28px; padding: 2px; border: 1px solid var(--wa-line-strong); border-radius: 7px; background: var(--wa-field, var(--wa-input)); cursor: pointer; }
  .te-symbol-picker summary { display: flex; align-items: center; width: fit-content; cursor: pointer; padding: 6px 10px; border: 1px solid var(--wa-line-strong); border-radius: 8px; }
  .te-symbol-picker[open] input { margin-top: 8px; }
  .te-symbol-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(30px, 1fr)); gap: 4px; margin-top: 6px; }
  .te-symbol-grid button { border: 1px solid var(--wa-line); border-radius: 7px; padding: 5px; background: var(--wa-panel); color: var(--wa-ink); cursor: pointer; }
  .te-tile.found [data-tp] { cursor: pointer; border-radius: 5px; outline: 1.5px solid transparent; outline-offset: 1px; transition: outline-color .12s; }
  .te-tile.found [data-tp]:hover { outline-color: color-mix(in srgb, currentColor 50%, transparent); }
  .te-tile.found [data-tp].on { outline-color: var(--wa-hue-orange); }
  .te-tile.found [data-tk].te-picked { outline: 1.5px solid var(--wa-hue-blue); outline-offset: 2px; border-radius: 2px; }
  .te-tile.found [data-tk][data-tp="text"].te-picked { outline: none; }
  .te-selection-box { position: absolute; box-sizing: border-box; border: 1px solid var(--wa-hue-blue); background: color-mix(in srgb, var(--wa-hue-blue) 14%, transparent); pointer-events: none; z-index: 6; }
  .te-pick-outlines { position: absolute; inset: 0; pointer-events: none; z-index: 4; }
  .te-pick-outlines > span { position: absolute; outline: 1px solid var(--wa-hue-blue); outline-offset: 1px; border-radius: 2px; pointer-events: none; }
  .te-snap-guides { position: absolute; pointer-events: none; z-index: 5; }
  .te-snap-guides > span { position: absolute; background: #FF375F; pointer-events: none; }
  .te-snap-x { width: 1px; }
  .te-snap-y { height: 1px; }
  .te-tile.can-move { user-select: none; -webkit-user-select: none; }
  .te-tile.can-move [data-tp] { cursor: grab; touch-action: none; }
  .te-tile.moving, .te-tile.moving [data-tp] { cursor: grabbing; }
  .te-tile.moving .wp-tpl-cell, .te-tile.moving .wp-tpl-line { position: relative; transition: transform .16s cubic-bezier(.2,.8,.2,1); }
  .te-tile.moving .te-lift { z-index: 1; transition: none; filter: drop-shadow(0 2px 5px rgba(0, 0, 0, .4)); }
  @media (prefers-reduced-motion: reduce) { .te-tile.moving .wp-tpl-cell, .te-tile.moving .wp-tpl-line { transition: none; } }
  .te-move { font-size: 11.5px; color: var(--wa-muted); }
  .te-guide { position: absolute; top: 6px; bottom: 6px; width: 1px; background: var(--wa-hue-orange); opacity: 0; animation: te-guide 1.1s ease-out; pointer-events: none; }
  @keyframes te-guide { 20% { opacity: .8; } 70% { opacity: .5; } 100% { opacity: 0; } }
  .te-small { font-size: 12px; color: var(--wa-hue-orange); }
  /* Tap areas: a card with Edit areas at the end of its title bar, then
     the list and the picked area's card, side by side once there is room. */
  .te-taps { container: te-taps / inline-size; }
  .te-taps .te-card-b { gap: 10px; }
  /* Past this the heading's button and the card would drift apart. */
  .te-taps .te-card-b > * { max-width: 852px; }
  .te-taps-body { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
  @container te-taps (min-width: 640px) {
    .te-taps-body:not(.empty) { display: grid; grid-template-columns: minmax(200px, 240px) minmax(0, 1fr); gap: 12px; align-items: start; }
    .te-taps-body .te-tap-form, .te-taps-body .te-tap-none { max-width: 600px; }
  }
  .te-tap-list { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .te-tap-row { display: flex; align-items: center; gap: 9px; min-width: 0; min-height: 36px; padding: 4px 10px 4px 6px; border: 1px solid var(--wa-line); border-radius: 10px; background: none; color: var(--wa-ink); font: inherit; text-align: left; cursor: pointer; }
  .te-tap-row:hover { background: var(--wa-panel); }
  .te-tap-row:focus-visible, .te-tap-add:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .te-tap-row.on { background: var(--wa-pick-bg); border-color: var(--wa-pick-line); }
  .te-tap-badge { flex: none; min-width: 20px; height: 20px; padding: 0 4px; box-sizing: border-box; border-radius: 5px; background: var(--wa-hue-blue); color: var(--wa-chip-ink); font: 700 11px/20px system-ui, sans-serif; text-align: center; }
  .te-tap-row.on .te-tap-badge { background: var(--wa-hue-orange); }
  .te-tap-words { display: flex; flex-direction: column; min-width: 0; }
  .te-tap-words b { font-size: 12.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .te-tap-words small { font-size: 11px; color: var(--wa-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .te-tap-add { display: flex; align-items: center; justify-content: center; gap: 6px; min-height: 32px; padding: 0 10px; border: 1px dashed var(--wa-line-strong); border-radius: 10px; background: none; color: var(--wa-hue-blue); font: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer; }
  .te-tap-add > span { font-size: 15px; font-weight: 500; line-height: 1; }
  .te-tap-add:hover:not(:disabled) { border-color: var(--wa-hue-blue); background: color-mix(in srgb, var(--wa-hue-blue) 8%, transparent); }
  .te-tap-add:disabled { opacity: .45; cursor: default; }
  .te-taps-body.empty .te-tap-add { align-self: flex-start; }
  .te-tap-marker { font-size: 11.5px; line-height: 1.4; color: var(--wa-muted); }
  .te-tap-marker code { font-size: 11px; padding: 0 3px; border-radius: 4px; background: var(--wa-field, var(--wa-input)); }
  .te-tap-confirm { padding-top: 8px; border-top: 1px solid var(--wa-line); }
  .te-tap-follows-line { color: var(--wa-hue-blue) !important; }
  .te-tap-follows { display: flex; align-items: center; gap: 10px; padding: 7px 9px; border-radius: 8px; background: color-mix(in srgb, var(--wa-hue-blue) 8%, transparent); }
  .te-tap-follows > span { flex: 1; min-width: 0; }
  .te-tap-follows b { display: block; font-size: 12px; font-weight: 600; overflow-wrap: anywhere; }
  .te-tap-follows small { display: block; font-size: 11px; color: var(--wa-muted); }
  .te-tap-follows .te-chip { flex: none; }
  .te-tap-as-row { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; font-size: 11.5px; color: var(--wa-muted); }
  .te-tap-as-row code { min-width: 0; overflow-wrap: anywhere; font-size: 11px; padding: 1px 4px; border-radius: 4px; background: var(--wa-field, var(--wa-input)); color: var(--wa-ink); }
  .te-tap-as-row .te-chip { min-height: 21px; padding: 0 7px; font-size: 11px; }
  .te-tap-form .te-tap-as-row + .te-hint { margin-top: -8px; }
  /* The picked item's Tap setting: the same fields as an area's card. */
  .te-item-tap { display: flex; flex-direction: column; gap: 10px; padding-top: 10px; border-top: 1px solid var(--wa-line); }
  .te-item-tap > .te-hint { margin-top: -6px; }
  .te-item-tap .te-item-field { gap: 6px; }
  .te-item-tap .field.entity-field { display: flex; flex-direction: column; align-items: stretch; gap: 6px; min-height: 0; }
  .te-item-tap .field.entity-field > span:first-child { font-size: 12px; color: var(--wa-muted); }
  .te-item-tap .field.entity-field > :not(:first-child) { grid-column: auto; }
  .te-item-tap .ent-chosen, .te-item-tap .ent-box input { height: 30px; min-height: 30px; }
  .te-item-tap .te-tap-confirm { padding-top: 0; border-top: 0; }
  .te-tap-none { display: flex; align-items: center; justify-content: center; min-height: 72px; padding: 12px; border: 1px dashed var(--wa-line); border-radius: 12px; font-size: 12px; color: var(--wa-muted); text-align: center; }
  /* The picked area's card: each title over its control, at the card's width. */
  .te-tap-form { gap: 12px; padding: 12px; background: color-mix(in srgb, var(--wa-ink) 2%, transparent); }
  .te-tap-form .te-item-head { font-size: 13px; }
  .te-tap-form .te-item-field { gap: 6px; }
  .te-tap-form .te-item-field > span { min-height: 0; font-size: 12px; color: var(--wa-muted); }
  .te-tap-form .te-hint { margin-top: -6px; }
  .te-tap-form .field.entity-field { display: flex; flex-direction: column; align-items: stretch; gap: 6px; min-height: 0; }
  .te-tap-form .field.entity-field > span:first-child { font-size: 12px; color: var(--wa-muted); }
  .te-tap-form .field.entity-field > :not(:first-child) { grid-column: auto; }
  .te-tap-form .ent-chosen, .te-tap-form .ent-box input { height: 30px; min-height: 30px; }
  .te-select { box-sizing: border-box; width: 100%; min-width: 0; height: 30px; font-size: 13px; background-color: var(--wa-field, var(--wa-input)); }
  .te-taps-layer { position: absolute; z-index: 7; cursor: crosshair; touch-action: none; user-select: none; -webkit-user-select: none; }
  .te-tap { position: absolute; box-sizing: border-box; border: 1.5px solid var(--wa-hue-blue); border-radius: 3px; background: color-mix(in srgb, var(--wa-hue-blue) 16%, transparent); cursor: grab; }
  .te-tap.on { border-color: var(--wa-hue-orange); background: color-mix(in srgb, var(--wa-hue-orange) 18%, transparent); }
  .te-tap-n { position: absolute; left: 2px; top: 2px; min-width: 9px; padding: 0 3px; border-radius: 3px; background: var(--wa-hue-blue); color: var(--wa-chip-ink); font: 700 10px/14px system-ui, sans-serif; text-align: center; pointer-events: none; }
  .te-tap.on .te-tap-n { background: var(--wa-hue-orange); }
  .te-tap-size { position: absolute; right: -5px; bottom: -5px; width: 10px; height: 10px; box-sizing: border-box; border: 1.5px solid var(--wa-hue-blue); border-radius: 2px; background: #fff; cursor: nwse-resize; }
  .te-tap.on .te-tap-size { border-color: var(--wa-hue-orange); }
  .te-taps-layer:active .te-tap.on { cursor: grabbing; }
  .te-tap.follow { border-style: dashed; cursor: pointer; }
  .te-taps-layer:active .te-tap.follow.on { cursor: pointer; }
  .te-sw { display: flex; align-items: center; gap: 10px; }
  .te-sw > span { flex: 1; min-width: 0; }
  .te-sw b { display: block; font-size: 13px; font-weight: 600; }
  .te-sw small { font-size: 11.5px; color: var(--wa-muted); }
  .te-title-align { align-self: flex-start; }
  .te-title-row { display: flex; flex-direction: column; gap: 4px; margin-top: -4px; }
  .te-title-row small { font-size: 11.5px; color: var(--wa-muted); }
  .te-tile .wp-tpl-title-text { pointer-events: auto; cursor: pointer; }
  .te-tile .wp-tpl-title-text.te-picked { outline: 1.5px solid var(--wa-hue-blue); outline-offset: 2px; border-radius: 2px; }
  .te-title { box-sizing: border-box; width: 100%; min-width: 0; font: inherit; font-size: 13px; color: inherit; background: transparent; border: 1px solid var(--divider-color, rgba(127, 127, 127, .35)); border-radius: 6px; padding: 3px 6px; }
  .te-lines { flex: none; height: 28px; font-size: 13px; background-color: var(--wa-field, var(--wa-input)); }
  .te-switch { flex: none; position: relative; width: 36px; height: 21px; padding: 0; border: 0; border-radius: 11px; background: var(--wa-switch-off); cursor: pointer; transition: background .18s; }
  .te-switch::after { content: ""; position: absolute; left: 2px; top: 2px; width: 17px; height: 17px; border-radius: 50%; background: #fff; transition: transform .22s cubic-bezier(.2,.8,.2,1); }
  .te-switch.on { background: var(--wa-switch-on); }
  .te-switch.on::after { transform: translateX(15px); }
  .te-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
  .te-chip { font: inherit; font-size: 12px; font-weight: 600; min-height: 23px; padding: 0 9px; border: 1px solid var(--wa-line-strong); border-radius: 9px; background: none; color: var(--wa-ink); cursor: pointer; }
  .te-chip:hover { background: var(--wa-panel); }
  .te-chip.on { background: var(--wa-pick-bg); border-color: var(--wa-pick-line); }
  .te-cm { min-width: 0; }
  .te-plain { width: 100%; box-sizing: border-box; font: 12.5px/1.65 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--wa-ink); background: var(--wa-field, var(--wa-input)); border: 1px solid var(--wa-line-strong); border-radius: 12px; padding: 6px 10px; }
  .te-issues { display: flex; flex-direction: column; gap: 5px; }
  .te-issue { display: flex; align-items: center; gap: 9px; padding: 6px 9px; border: 1px solid color-mix(in srgb, var(--wa-need) 45%, transparent); border-radius: 8px; font-size: 12px; color: var(--wa-need); }
  .te-issue > span { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  .te-issue-go { flex: 1; min-width: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; text-align: left; overflow-wrap: anywhere; cursor: pointer; }
  .te-issue-go:hover { text-decoration: underline; }
  .te-issue .te-chip { flex: none; color: var(--wa-ink); }
  .te-hint { font-size: 11.5px; color: var(--wa-muted); }
  .te-hint.warn { color: var(--wa-hue-red); }
  .te-tap-data { box-sizing: border-box; width: 100%; min-width: 0; resize: vertical; background: var(--wa-field, var(--wa-input)); color: var(--wa-ink); border: 1px solid var(--wa-line-strong); border-radius: 8px; padding: 5px 7px; font: 11.5px ui-monospace, SFMono-Regular, Menlo, monospace; }
  .te-tap-data[aria-invalid="true"] { border-color: var(--wa-hue-red); }
  /* Inside the code. */
  .te-i { color: var(--wa-hue-purple); }
  .te-e { color: var(--wa-ent); }
  .te-j { color: var(--wa-val); }
  .te-on { background: color-mix(in srgb, var(--wa-hue-orange) 14%, transparent); box-shadow: 0 0 0 1.5px var(--wa-hue-orange); border-radius: 4px; animation: te-flash .7s ease-out; }
  @keyframes te-flash { 0% { background: color-mix(in srgb, var(--wa-hue-orange) 55%, transparent); } }
  .te-bad { text-decoration: underline wavy var(--wa-need); text-underline-offset: 3px; }
  .te-in { display: inline-block; width: 2ch; }
  .cm-line.te-cutline { opacity: .42; }
  .cm-line.te-rowline { padding: 5px 0 6px; border-bottom: 1px solid var(--wa-line); }
  .cm-line.te-rowline:last-child { border-bottom: 0; }
  /* Wrap on: a long line's wrapped part starts indented, so it reads as one
     line, and a faint dash parts each line from the next. */
  .cm-lineWrapping > .cm-line { padding-left: 1.6em; text-indent: -1.6em; }
  .cm-lineWrapping > .cm-line.te-rowline { padding-left: 1.6em; }
  .cm-lineWrapping > .cm-line:not(.te-rowline):not(.te-openrow) + .cm-line:not(.te-rowline):not(.te-openrow) { border-top: 1px dashed color-mix(in srgb, var(--wa-line) 80%, transparent); }
  .cm-line.te-openrow { padding: 0 0 0 27px; }
  .cm-line.te-openrow:has(+ .te-rh), .cm-line.te-openrow:last-child { padding-bottom: 9px; border-bottom: 1px solid var(--wa-line); }
  .te-rh { display: flex; align-items: center; gap: 8px; margin: 0 -10px; padding: 8px 12px; border-bottom: 1px solid var(--wa-line); font: 600 13.5px ${unsafeCSS(TILE_FONT_STACK)}; color: var(--wa-ink); white-space: nowrap; overflow: hidden; cursor: pointer; user-select: none; }
  .te-rh:hover { background: var(--wa-hover); }
  .te-rh.open { padding-bottom: 3px; border-bottom: 0; }
  .te-rh.cut { opacity: .5; }
  .te-rh.cut::after { content: "The tile draws fewer rows"; margin-left: auto; font-size: 11.5px; color: var(--wa-hue-orange); }
  .te-rh.bad::after { content: ""; width: 7px; height: 7px; margin-left: 2px; border-radius: 50%; background: var(--wa-need); }
  .te-chv { width: 11px; font-size: 14px; line-height: 1; text-align: center; color: var(--wa-soft); transition: transform .14s; }
  .te-rh.open .te-chv { transform: rotate(90deg); }
  .te-rn { min-width: .9em; font-size: 11.5px; font-weight: 700; color: var(--wa-muted); }
  .te-rr { display: inline-flex; align-items: center; gap: 5px; min-width: 0; }
  .te-rr.plain { color: var(--wa-soft); font-weight: 500; }
  .te-g { display: inline-flex; align-items: center; }
  .te-pill { display: inline-flex; align-items: center; gap: 5px; height: 21px; margin: 1px 0; padding: 0 7px; border-radius: 6px; font: 600 11.5px system-ui, sans-serif; white-space: nowrap; vertical-align: 1px; cursor: pointer; }
  .te-pill b { font-weight: 700; color: var(--wa-ink); }
  .te-pill.e { background: var(--wa-ent-bg); color: var(--wa-ent); }
  .te-pill.i { background: color-mix(in srgb, var(--wa-hue-purple) 14%, transparent); color: var(--wa-hue-purple); }
  .te-pill.j { background: var(--wa-val-bg); color: var(--wa-val); }
  .te-opt { display: inline-flex; flex: none; width: 18px; justify-content: center; }
  .te-opt i { display: block; width: 12px; height: 12px; border-radius: 50%; }
`;
