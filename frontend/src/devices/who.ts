// `wa-who`: "Who Uses This Watch" on a device's page, over its settings. Each
// press is sent at once. What can be worked out without it is in `who-model.ts`.

import { LitElement, type PropertyValues, css, html, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import { live } from "lit/directives/live.js";
import type { HassLike } from "../ha-api.js";
import { uiIcon } from "../ui-icons.js";
import { watchCommandError } from "../watch-pages/save-note.js";
import { WAYS, type WhoChange, type WhoDevice, type WhoReply, fetchWho, pagesAfter, pinProblem, setWho, setWhoPin, withChange } from "./who-model.js";

export class WaWho extends LitElement {
  @property({ attribute: false }) hass?: HassLike;
  @property({ attribute: false }) ownerId = "";

  @state() private reply?: WhoReply;
  @state() private problem?: string;
  @state() private pinOpen = false;
  @state() private pinNote?: string;
  /** The calls one after the other; the last one's answer is what shows. */
  private sends: Promise<unknown> = Promise.resolve();
  private waiting = 0;
  private readonly refresh = (): void => { void this.send((hass) => fetchWho(hass)); };

  override connectedCallback(): void {
    super.connectedCallback();
    // Somebody may have set it on an iPhone meanwhile.
    window.addEventListener("focus", this.refresh);
    if (this.reply !== undefined) this.refresh();
  }

  override disconnectedCallback(): void {
    window.removeEventListener("focus", this.refresh);
    super.disconnectedCallback();
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (!changed.has("ownerId")) return;
    this.pinOpen = false;
    this.problem = undefined;
    this.pinNote = undefined;
    this.refresh();
  }

  private send(call: (hass: HassLike) => Promise<WhoReply>): Promise<boolean> {
    this.waiting += 1;
    const done = this.sends.then(async () => {
      const hass = this.hass;
      if (hass === undefined) return false;
      try {
        const reply = await call(hass);
        if (this.waiting === 1) this.reply = reply;
        return true;
      } catch (err) {
        this.problem = watchCommandError(err).message;
        // What is true, when that can still be asked.
        if (this.waiting === 1) this.reply = await fetchWho(hass).catch(() => this.reply);
        return false;
      } finally {
        this.waiting -= 1;
      }
    });
    this.sends = done;
    return done;
  }

  private change(device: WhoDevice, change: WhoChange): void {
    this.problem = undefined;
    const reply = this.reply;
    if (reply !== undefined) this.reply = { ...reply, devices: reply.devices.map((d) => d.id === device.id ? withChange(d, change) : d) };
    void this.send((hass) => setWho(hass, device.id, change));
  }

  private async savePin(e: Event): Promise<void> {
    e.preventDefault();
    const [pin, again] = [...this.renderRoot.querySelectorAll<HTMLInputElement>("form input")].map((input) => input.value);
    this.pinNote = pinProblem(pin ?? "", again ?? "");
    if (this.pinNote !== undefined) return;
    this.problem = undefined;
    if (await this.send((hass) => setWhoPin(hass, pin!))) this.pinOpen = false;
  }

  protected override render() {
    const device = this.reply?.devices.find((d) => d.id === this.ownerId);
    if (device === undefined) return this.problem === undefined || this.reply !== undefined ? nothing : html`<p class="bad" role="alert">${this.problem}</p>`;
    const noun = device.kind === "watch" ? "watch" : "iPhone";
    const limited = device.way !== "everyone";
    return html`<section aria-labelledby="t"><h3 id="t">Who Uses This ${device.kind === "watch" ? "Watch" : "iPhone"}</h3>
      <div class="seg" role="radiogroup" aria-labelledby="t">${WAYS.map(({ way, name }) => html`<button type="button" role="radio" data-way=${way} aria-checked=${device.way === way ? "true" : "false"}
        @click=${() => { if (device.way !== way) this.change(device, { way }); }}>${name}</button>`)}</div>
      ${!limited ? nothing : html`<p>It shows only these pages. Settings and changes ask for the PIN.</p>
        ${device.knows ? nothing : html`<p class="warn">Update HouseLit on it. Until then it still shows every page.</p>`}
        <div class="list" role="group" aria-label="Pages">${device.choices.map((page) => {
          const on = device.open.includes(page.id), after = pagesAfter(device, page.id);
          return html`<button type="button" role="checkbox" class="tick" aria-checked=${on ? "true" : "false"} aria-disabled=${after === undefined ? "true" : "false"} title=${after === undefined ? "One page always stays" : ""}
            @click=${() => { if (after !== undefined) this.change(device, { pages: after, for_way: device.way }); }}><i class="ck">${uiIcon("check")}</i><span>${page.name}</span>${page.hidden ? html`<small>hidden</small>` : nothing}</button>`;
        })}${device.choices.length === 0 ? html`<p>This ${noun} has no pages yet.</p>` : nothing}</div>
        <label class="doors"><span>Opens Doors<small>Locks, garage doors, gates and the alarm. Closing and locking always work.</small></span>
          <input type="checkbox" role="switch" .checked=${live(device.opens_doors)} @change=${(e: Event) => this.change(device, { opens_doors: (e.target as HTMLInputElement).checked, for_way: device.way })} /></label>
        ${this.renderPin()}`}
      ${this.problem === undefined ? nothing : html`<p class="bad" role="alert">${this.problem}</p>`}</section>`;
  }

  private renderPin() {
    if (this.pinOpen) {
      const field = (label: string) => html`<label><span>${label}</span><input type="password" inputmode="numeric" autocomplete="new-password" maxlength="6" @input=${() => { this.pinNote = undefined; }} /></label>`;
      return html`<form @submit=${this.savePin}>${field("New PIN")}${field("Once more")}
        <p class=${this.pinNote === undefined ? "" : "bad"} aria-live="polite">${this.pinNote ?? "4 to 6 digits, the same for every device."}</p>
        <div class="acts"><button type="button" class="btn" @click=${() => { this.pinOpen = false; }}>Cancel</button><button type="submit" class="btn main">Save PIN</button></div></form>`;
    }
    const open = (): void => {
      this.pinOpen = true;
      this.pinNote = undefined;
      void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLInputElement>("form input")?.focus());
    };
    return this.reply?.pin !== true
      ? html`<div class="pin"><span>No PIN is set<small>The device says "Ask a parent".</small></span><button type="button" class="btn" @click=${open}>Set a PIN</button></div>`
      : html`<div class="pin"><span>The PIN is set<small>It opens the device until nobody touched it for 2 minutes.</small></span>
        <button type="button" class="btn" @click=${open}>Change</button><button type="button" class="btn" @click=${() => { this.problem = undefined; void this.send((hass) => setWhoPin(hass, null)); }}>Remove</button></div>`;
  }

  static override styles = css`
    :host { display: block; font: 400 13.5px/1.4 var(--wa-font); color: var(--wa-ink); }
    section { padding-bottom: 12px; border-bottom: 1px solid var(--wa-line); }
    h3 { margin: 0; padding: 2px 0 8px; font: 400 13px/1.4 var(--wa-font); color: var(--wa-faint); }
    p { margin: 10px 0 6px; color: var(--wa-muted); } .warn { color: var(--wa-amber); } .bad { color: var(--error-color, #e5484d); }
    button { font: inherit; color: inherit; border: 0; background: none; cursor: pointer; }
    button:focus-visible, input:focus-visible { outline: 2px solid var(--stack-mint, var(--wa-green)); outline-offset: 1px; }
    .seg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2px; padding: 3px; border-radius: 11px; background: color-mix(in srgb, var(--wa-ink) 7%, transparent); }
    .seg button { min-height: 32px; border-radius: 8px; color: var(--wa-muted); }
    .seg button:hover { color: var(--wa-ink); }
    .seg button[aria-checked=true] { background: var(--wa-primary-bg); color: var(--wa-primary-ink); font-weight: 560; }
    .tick { display: flex; align-items: center; gap: 10px; width: calc(100% + 20px); min-height: 38px; margin: 0 -10px; padding: 6px 10px; border-radius: 10px; text-align: left; }
    .tick:hover { background: var(--wa-hover); } .tick[aria-disabled=true] { cursor: default; }
    .tick span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } small { color: var(--wa-faint); font-size: 12.5px; }
    .ck { display: grid; place-items: center; flex: none; width: 20px; height: 20px; border-radius: 50%; color: transparent; box-shadow: inset 0 0 0 1.5px var(--wa-line-strong); } .ck svg { width: 12px; height: 12px; }
    [aria-checked=true] > .ck { background: var(--wa-primary-bg); color: var(--wa-primary-ink); box-shadow: none; }
    .doors, .pin { display: flex; align-items: center; gap: 12px; margin-top: 8px; padding-top: 10px; border-top: 1px solid var(--wa-line); }
    .doors > span, .pin > span { flex: 1; min-width: 0; } .doors small, .pin small { display: block; margin-top: 2px; }
    .doors input { appearance: none; position: relative; flex: none; width: 38px; height: 22px; margin: 0; border-radius: 11px; background: var(--wa-line-strong); cursor: pointer; transition: background .15s; }
    .doors input::after { content: ""; position: absolute; top: 2px; left: 2px; width: 18px; height: 18px; border-radius: 50%; background: #fff; transition: transform .15s; }
    .doors input:checked { background: var(--wa-switch-on, var(--wa-primary-bg)); } .doors input:checked::after { transform: translateX(16px); }
    .btn { min-height: 32px; padding: 0 13px; border-radius: 16px; box-shadow: inset 0 0 0 1px var(--wa-line-strong); white-space: nowrap; } .btn:hover { background: var(--wa-hover); }
    .btn.main { background: var(--wa-primary-bg); color: var(--wa-primary-ink); box-shadow: none; }
    form { margin-top: 8px; padding-top: 10px; border-top: 1px solid var(--wa-line); } form label { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; } form label span { flex: 1; }
    form input { width: 130px; height: 34px; box-sizing: border-box; padding: 0 11px; border: 0; border-radius: 9px; font: inherit; letter-spacing: .2em; color: inherit; background: var(--wa-field); box-shadow: inset 0 0 0 1px var(--wa-line-strong); }
    .acts { display: flex; justify-content: flex-end; gap: 8px; }
    @media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
  `;
}

if (!customElements.get("wa-who")) customElements.define("wa-who", WaWho);
