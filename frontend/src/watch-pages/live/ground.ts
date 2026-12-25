// `<wa-live-ground>`: the ground of a whole style under a tile that is no live
// tile, or the page behind the tiles. In a shadow root of its own, as a style's
// CSS is only for what it draws. It says all it needs in attributes, so a copy
// of it is drawn too, and it fills the positioned box it is put in.

import { LitElement, type TemplateResult, css, html, nothing } from "lit";
import { liveDressEntry } from "./dress/list.js";
import { liveDressBook, liveDressed, onLiveDress } from "./dress/load.js";
import { liveBox } from "./kit.js";
import { wearSheets } from "./still.js";

export class WaLiveGround extends LitElement {
  static override properties = {
    dress: {}, tone: {}, seed: {}, wide: { type: Number }, high: { type: Number }, radius: { type: Number }, scale: { type: Number }, watch: { type: Boolean }, page: { type: Boolean },
  };
  static override styles = css`
    :host { display: block; position: absolute; inset: 0; overflow: hidden; pointer-events: none; border-radius: inherit; }
    * { box-sizing: border-box; }
    .root { position: absolute; left: 0; top: 0; transform-origin: 0 0; }
    .none { position: absolute; inset: 0; }
  `;

  /** The style's id. */
  declare dress: string;
  /** `LiveTone`. */
  declare tone: string | undefined;
  /** Whose ground it is, so two are not cut from the same place. */
  declare seed: string | undefined;
  /** Its size and its corners in points, and the CSS pixels a point. */
  declare wide: number;
  declare high: number;
  declare radius: number | undefined;
  declare scale: number;
  declare watch: boolean;
  /** The page behind the tiles, not a tile's ground. */
  declare page: boolean;

  #coming: (() => void) | undefined;
  #own: readonly CSSStyleSheet[] | undefined;

  override connectedCallback(): void {
    super.connectedCallback();
    this.requestUpdate();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#coming?.();
    this.#coming = undefined;
  }

  protected override render(): TemplateResult | typeof nothing {
    const entry = liveDressEntry(this.dress);
    if (entry === undefined) return nothing;
    const dressed = liveDressed(entry.id);
    if (dressed === undefined) {
      this.#coming ??= onLiveDress(() => this.requestUpdate());
      return html`<i class="none" style=${`background:${this.page ? entry.colors.page : entry.colors.ground}`}></i>`;
    }
    this.#coming?.();
    this.#coming = undefined;
    const book = liveDressBook()!;
    const draw = book.dressDraw(dressed.look, liveBox(this.watch, this.wide, this.high, 12, 12), (this.tone ?? "rest") as "rest", book.dressSeed(this.seed ?? ""), undefined, this.page ? 0 : this.radius);
    const { cls, vars, body, sheets } = book.dressedGround(dressed, draw, this.page);
    const root = this.renderRoot as ShadowRoot;
    this.#own ??= [...(root.adoptedStyleSheets ?? [])];
    const text = wearSheets(root, this.#own, sheets);
    return html`${text === "" ? nothing : html`<style>${text}</style>`}<div class=${`root ${this.watch ? "wx" : "ph"} ${cls}`} style=${`width:${this.wide}px;height:${this.high}px;transform:scale(${this.scale});${vars}`}>${body}</div>`;
  }
}

if (typeof customElements !== "undefined" && !customElements.get("wa-live-ground")) customElements.define("wa-live-ground", WaLiveGround);

/** The element for a tile of `size` points at `scale` pixels a point. */
export const liveGround = (o: { dress: string; size: { width: number; height: number }; scale: number; watch: boolean; radius?: number; tone?: string; seed?: string; page?: boolean }): TemplateResult =>
  html`<wa-live-ground dress=${o.dress} wide=${o.size.width} high=${o.size.height} scale=${o.scale} radius=${o.radius ?? nothing} tone=${o.tone ?? nothing} seed=${o.seed ?? nothing} ?watch=${o.watch} ?page=${o.page === true}></wa-live-ground>`;
