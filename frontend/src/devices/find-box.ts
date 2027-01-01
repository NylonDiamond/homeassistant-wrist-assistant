// The one search of the top bar. On every screen it finds a page, a device, a
// setting or a complication and goes there; on a list of the Library it finds
// in the list on show instead, which it only tells its host (`filter`). The
// panel answers what a word finds (`FindHit`); this file draws the box and the
// list under it, and has its keys: / from anywhere, arrows, Enter, Escape.

import { LitElement, type PropertyValues, type TemplateResult, css, html, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import { type UiIconName, uiIcon } from "../ui-icons.js";

/** One thing a word found. */
export interface FindHit {
  /** The heading it stands under. */
  group: string;
  icon: UiIconName | TemplateResult;
  name: string;
  detail: string;
  go: () => void;
}

export const FIND_ANYTHING = "Find a page, device or setting";
export const FIND_IN_LIBRARY = "Find in your library";

/** Whether text is being typed there, where a slash is a slash. */
function typesIn(e: KeyboardEvent): boolean {
  const el = e.composedPath()[0] as HTMLElement | undefined;
  return el?.isContentEditable === true || /^(INPUT|TEXTAREA|SELECT)$/.test(el?.tagName ?? "");
}

export class WaFind extends LitElement {
  /** What a word finds, best first and in groups. */
  @property({ attribute: false }) find: (text: string) => FindHit[] = () => [];
  /** Given on a list of the Library: the words go to it, and nothing drops
   * down. */
  @property({ attribute: false }) filter?: { text: string; onText: (text: string) => void };

  @state() private text = "";
  @state() private open = false;
  @state() private at = 0;
  private hits: FindHit[] = [];

  override connectedCallback(): void {
    super.connectedCallback();
    window.addEventListener("keydown", this.onSlash);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    window.removeEventListener("keydown", this.onSlash);
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (changed.has("filter") && (changed.get("filter") === undefined) !== (this.filter === undefined)) {
      this.text = "";
      this.open = false;
    }
    this.hits = this.open && this.filter === undefined && this.text.trim() !== "" ? this.find(this.text.trim()) : [];
    this.at = Math.max(0, Math.min(this.at, this.hits.length - 1));
  }

  private onSlash = (e: KeyboardEvent) => {
    if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented || typesIn(e)) return;
    const root = this.getRootNode();
    if (root instanceof ShadowRoot && root.querySelector("dialog[open]") !== null) return;
    e.preventDefault();
    this.input?.focus();
    this.input?.select();
  };

  private get input(): HTMLInputElement | null {
    return this.renderRoot.querySelector("input");
  }

  private onText(text: string): void {
    this.at = 0;
    if (this.filter !== undefined) return this.filter.onText(text);
    this.text = text;
    this.open = true;
  }

  private done(): void {
    this.text = "";
    this.open = false;
    this.filter?.onText("");
    this.input?.blur();
  }

  private take(hit: FindHit | undefined): void {
    if (hit === undefined) return;
    this.done();
    hit.go();
  }

  private onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      this.done();
      return;
    }
    if (this.filter !== undefined || this.hits.length === 0) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      this.at = (this.at + (e.key === "ArrowDown" ? 1 : this.hits.length - 1)) % this.hits.length;
      void this.updateComplete.then(() => this.renderRoot.querySelector(".on")?.scrollIntoView({ block: "nearest" }));
    } else if (e.key === "Enter") {
      e.preventDefault();
      this.take(this.hits[this.at]);
    }
  };

  protected override render(): TemplateResult {
    const words = this.filter === undefined ? FIND_ANYTHING : FIND_IN_LIBRARY;
    const shows = this.open && this.filter === undefined && this.text.trim() !== "";
    return html`<label class="find" title=${words}>${uiIcon("search")}<input type="text" role="combobox" autocomplete="off" spellcheck="false" placeholder=${words} aria-label=${words}
      aria-expanded=${shows ? "true" : "false"} aria-controls="res" aria-activedescendant=${shows && this.hits.length > 0 ? `r${this.at}` : nothing} .value=${this.filter?.text ?? this.text}
      @input=${(e: Event) => this.onText((e.target as HTMLInputElement).value)} @keydown=${this.onKey}
      @focus=${() => { this.open = true; }} @blur=${() => { this.open = false; }}><kbd aria-hidden="true">/</kbd></label>
      ${shows ? html`<div class="res" id="res" role="listbox" aria-label="Found">${this.hits.length === 0
        ? html`<p class="none">Nothing has that word. Try “dots”, “lights” or a device's name.</p>`
        : this.hits.map((h, i) => html`${h.group === this.hits[i - 1]?.group ? nothing : html`<p>${h.group}</p>`}<button type="button" id=${`r${i}`} role="option" tabindex="-1" aria-selected=${i === this.at ? "true" : "false"} class=${i === this.at ? "on" : ""}
            @pointerdown=${(e: Event) => e.preventDefault()} @click=${() => this.take(h)}><span class="ri">${typeof h.icon === "string" ? uiIcon(h.icon) : h.icon}</span><b>${h.name}</b><small>${h.detail}</small></button>`)}</div>` : nothing}`;
  }

  static override styles = css`
    :host { position: relative; display: block; flex: 0 1 300px; min-width: 0; font: 400 14px/1.4 var(--wa-font, system-ui, sans-serif); --mint: var(--stack-mint, var(--wa-green)); }
    * { box-sizing: border-box; }
    .find { display: flex; align-items: center; gap: 9px; height: 36px; padding: 0 12px; border-radius: 10px; background: var(--wa-field); color: var(--wa-muted); cursor: text; }
    .find:focus-within { box-shadow: 0 0 0 2px var(--mint); }
    svg.ui-icon { width: 17px; height: 17px; flex: none; }
    input { flex: 1; min-width: 0; width: 100%; border: 0; outline: 0; padding: 0; background: none; color: var(--wa-ink); font: inherit; text-overflow: ellipsis; }
    input::placeholder { color: var(--wa-muted); }
    kbd { flex: none; display: grid; place-items: center; width: 20px; height: 20px; border-radius: 6px; font: 500 12px/1 var(--wa-font, system-ui, sans-serif); color: var(--wa-faint); box-shadow: inset 0 0 0 1px var(--wa-line-strong); }
    .find:focus-within kbd { visibility: hidden; }
    .res { position: absolute; z-index: 40; right: 0; top: calc(100% + 8px); width: max(100%, 380px); max-width: calc(100vw - 24px); max-height: min(560px, calc(100vh - 90px)); overflow: auto; padding: 6px; border-radius: 14px; background: var(--wa-card); box-shadow: 0 0 0 1px var(--wa-line-strong), 0 24px 50px -14px rgb(0 0 0 / .6); scrollbar-width: thin; }
    .res p { margin: 0; padding: 10px 12px 4px; font-size: 12.5px; color: var(--wa-faint); } .res .none { padding: 14px 12px; font-size: 14px; color: var(--wa-muted); }
    .res button { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 42px; padding: 5px 12px; border: 0; border-radius: 9px; background: none; color: var(--wa-ink); font: inherit; text-align: left; cursor: pointer; }
    .res button.on, .res button:hover { background: color-mix(in srgb, var(--wa-ink) 8%, transparent); }
    .ri { display: grid; place-items: center; width: 22px; flex: none; color: var(--wa-muted); } .ri svg { width: 18px; height: 20px; }
    .res b { flex: 0 1 auto; min-width: 0; font-weight: 530; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .res small { flex: 1 1 0; min-width: 40px; text-align: right; font-size: 12.5px; color: var(--wa-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    /* A phone: a button that opens over the whole bar. */
    @media (max-width: 760px) {
      :host { flex: none; }
      .find { width: 36px; padding: 0; justify-content: center; cursor: pointer; border-radius: 50%; background: none; } .find input { position: absolute; width: 1px; opacity: 0; } .find kbd { display: none; }
      :host(:focus-within) { position: absolute; inset: 0 10px; z-index: 5; display: flex; align-items: center; background: var(--wa-top); }
      :host(:focus-within) .find { flex: 1; padding: 0 12px; cursor: text; border-radius: 10px; background: var(--wa-field); } :host(:focus-within) .find input { position: static; width: 100%; opacity: 1; font-size: 16px; }
      .res { left: 0; right: 0; width: auto; }
    }
  `;
}

if (customElements.get("wa-find") === undefined) customElements.define("wa-find", WaFind);
