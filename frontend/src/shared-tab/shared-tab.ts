// The Shared tab's landing page: what the whole home keeps once, every watch
// and iPhone using the same (HTTP actions, Camera framing), as one grouped
// list like the Settings list on a device's page (Jesse, 2026-12-19, mock
// "Shared tab"). The Home map, kept once too, has a tab of its own. It
// replaces the "On every device" block that sat under the device list on
// Home and scrolled out of sight.
//
// HTTP actions opens in place, on its own tint: its actions as rows and a
// New action button, each a link to its screen. Camera framing is a link
// row with the framed cameras' pictures at its end. Every screen's address
// stays what it was.
//
// Only reads: this page saves nothing, so it has no draft and no leave
// question. A row whose read fails says so and still opens its screen, which
// has its own words for the failure.

import { LitElement, css, html, nothing, type TemplateResult } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { type CameraFraming, type HassLike, type HttpActionsRecord, type OwnerSummary, fetchCameras, fetchHttpActions } from "../ha-api.js";
import { homeLibraryLead, HOME_LIBRARY_TITLE, homeLibraryScreens } from "../home.js";
import { isPlainClick, type WatchScreen } from "../shell.js";
import { type UiIconName, uiIcon } from "../ui-icons.js";
import { fitFoldStyles, foldIcon } from "../watch-pages/fit-folds.js";
import { cameraCardFacts, httpCardFacts } from "./model.js";

/** A read that has not come back yet, or that failed. */
type Read<T> = { state: "loading" } | { state: "failed" } | { state: "ready"; value: T };

/** What a row whose read failed says in place of its facts. */
const NOT_READ_TEXT = "Could not read this just now. Open it to try again.";

/** Each row's sign and color, as a settings app draws them. */
const ROW_LOOK: Record<string, { icon: UiIconName; hue: string }> = {
  "http-actions": { icon: "sliders", hue: "var(--wa-hue-green)" },
  cameras: { icon: "image", hue: "var(--wa-hue-pink)" },
};
const OTHER_LOOK = { icon: "layers" as UiIconName, hue: "var(--wa-hue-blue)" };

/** Whether the HTTP actions row is open, kept while the panel is open so a
 * visit to another tab and back finds it as it was left. Open at first. */
let httpOpen = true;

@customElement("wa-shared-tab")
export class WaSharedTab extends LitElement {
  @property({ attribute: false }) hass: HassLike | undefined;
  @property({ attribute: false }) owners: readonly OwnerSummary[] = [];
  /** A screen's full address, so each link is a real one. */
  @property({ attribute: false }) hrefOf: ((path: string) => string) | undefined;
  /** A plain click on a link: go there in place. */
  @property({ attribute: false }) onOpen: ((path: string) => void) | undefined;

  @state() private http: Read<HttpActionsRecord> = { state: "loading" };
  @state() private cameras: Read<CameraFraming[]> = { state: "loading" };
  @state() private httpOpen = httpOpen;
  /** The connection the reads were made on: a new one reads again. */
  private readFor: unknown;

  protected override willUpdate(): void {
    const connection = this.hass?.connection;
    if (connection === undefined || connection === this.readFor) return;
    this.readFor = connection;
    this.readAll(this.hass!);
  }

  private readAll(hass: HassLike): void {
    this.http = { state: "loading" };
    this.cameras = { state: "loading" };
    fetchHttpActions(hass).then(
      (value) => { this.http = { state: "ready", value }; },
      () => { this.http = { state: "failed" }; },
    );
    fetchCameras(hass).then(
      (reply) => { this.cameras = { state: "ready", value: reply.cameras }; },
      () => { this.cameras = { state: "failed" }; },
    );
  }

  /** A link to a screen: a real address, gone to in place on a plain click. */
  private link(screen: WatchScreen, cls: string, body: TemplateResult, title?: string): TemplateResult {
    return html`<a class=${cls} href=${this.hrefOf?.(screen.path) ?? screen.path} title=${title ?? nothing}
      @click=${(e: MouseEvent) => {
        if (this.onOpen === undefined || !isPlainClick(e)) return;
        e.preventDefault();
        this.onOpen(screen.path);
      }}>${body}</a>`;
  }

  /** A row's name and its line, with the screen's pre-release pill. */
  private titles(screen: WatchScreen, line: string): TemplateResult {
    return html`<span class="sh-t">
      <b>${screen.label}${screen.beta === undefined ? nothing : html`<span class="sh-beta">${screen.beta === "alpha" ? "ALPHA" : "BETA"}</span>`}</b>
      <small>${line}</small>
    </span>`;
  }

  private renderHttp(screen: WatchScreen): TemplateResult {
    const read = this.http;
    const look = ROW_LOOK[screen.id] ?? OTHER_LOOK;
    const facts = read.state === "ready" ? httpCardFacts(read.value, this.owners) : undefined;
    const open = this.httpOpen;
    const toggle = () => {
      httpOpen = !open;
      this.httpOpen = httpOpen;
    };
    const sync = facts?.sync;
    const actionRow = (r: NonNullable<typeof facts>["rows"][number]) => this.link(screen, "sh-act", html`
      <code>${r.method ?? nothing}</code>
      <b>${r.name}</b>
      <span class="sh-url">${r.url === undefined ? nothing : r.url === "" ? "No URL yet" : r.url}</span>
      <span class="sh-go" aria-hidden="true">${uiIcon("right")}</span>`);
    const canEdit = facts?.canEdit ?? true;
    return html`<section class=${open ? "ff open" : "ff"} data-row=${screen.id} style=${`--h:${look.hue}`} aria-label=${screen.label}>
      <button type="button" class="ff-h" aria-expanded=${open ? "true" : "false"} @click=${toggle}>
        ${foldIcon(look.icon)}
        ${this.titles(screen, facts?.words ?? (read.state === "failed" ? NOT_READ_TEXT : "Reading…"))}
        <span class="sh-r">${sync === undefined ? nothing : html`<span class=${sync.synced ? "sh-sync ok" : "sh-sync wait"}>${sync.synced ? uiIcon("check") : html`<i aria-hidden="true"></i>`}${sync.text}</span>`}</span>
        <span class="ff-ch" aria-hidden="true">${uiIcon("right")}</span>
      </button>
      <div class="ff-b sh-b" ?hidden=${!open}>
        ${facts === undefined || facts.rows.length === 0
          ? html`<p class="sh-quiet">${facts !== undefined ? "No actions yet." : read.state === "failed" ? NOT_READ_TEXT : "Reading…"}</p>`
          : html`<div class="sh-acts" role="list">${facts.rows.map((r) => html`<div role="listitem">${actionRow(r)}</div>`)}</div>`}
        ${facts === undefined || facts.more <= 0 ? nothing : this.link(screen, "sh-more", html`${facts.more} more${uiIcon("right")}`, `All ${facts.rows.length + facts.more} actions, in ${screen.label}`)}
        <div class="sh-foot">
          ${canEdit
            ? this.link(screen, "sh-btn", html`${uiIcon("plus")}<span>New action</span>`, `Opens ${screen.label}, where Add makes one`)
            : this.link(screen, "sh-btn", html`<span>Open ${screen.label}</span>${uiIcon("right")}`)}
        </div>
      </div>
    </section>`;
  }

  private renderCameras(screen: WatchScreen): TemplateResult {
    const read = this.cameras;
    const look = ROW_LOOK[screen.id] ?? OTHER_LOOK;
    const facts = read.state === "ready" ? cameraCardFacts(read.value) : undefined;
    const picture = (entityId: string) => {
      const url = this.hass?.states?.[entityId]?.attributes?.entity_picture;
      return typeof url === "string" ? url : undefined;
    };
    const thumbs = (facts?.thumbs ?? []).map((t) => ({ ...t, url: picture(t.entityId) })).filter((t) => t.url !== undefined);
    return html`<section class="ff" data-row=${screen.id} style=${`--h:${look.hue}`} aria-label=${screen.label}>
      ${this.link(screen, "ff-h sh-link", html`
        ${foldIcon(look.icon)}
        ${this.titles(screen, facts?.words ?? (read.state === "failed" ? NOT_READ_TEXT : "Reading…"))}
        <span class="sh-r">${thumbs.length === 0 ? nothing : html`<span class="sh-thumbs">${thumbs.map((t) => html`<img src=${t.url!} alt="" title=${t.name} loading="lazy" />`)}</span>`}</span>
        <span class="ff-ch" aria-hidden="true">${uiIcon("right")}</span>`, `Open ${screen.label}`)}
    </section>`;
  }

  protected override render(): TemplateResult {
    const screens = homeLibraryScreens();
    const row = (screen: WatchScreen) => {
      if (screen.id === "http-actions") return this.renderHttp(screen);
      return this.renderCameras(screen);
    };
    return html`<div class="sh-page">
      <h1>${HOME_LIBRARY_TITLE}</h1>
      <p class="sh-lead">${homeLibraryLead()}</p>
      <div class="ff-wrap sh-list"><div class="ff-list">${screens.map(row)}</div></div>
    </div>`;
  }

  static override styles = [fitFoldStyles, css`
    :host { display: block; flex: 1 1 auto; min-height: 0; overflow: auto; background: var(--wa-bg); color: var(--wa-ink); }
    /* One centered column, 790 px of it at most. */
    .sh-page { box-sizing: border-box; max-width: 870px; margin: 0 auto; padding: clamp(20px, 4vh, 40px) clamp(16px, 4vw, 40px) 40px; }
    h1 { margin: 0; font-family: var(--wa-head-font, inherit); font-size: 30px; font-weight: var(--wa-head-weight, 500); letter-spacing: -.012em; }
    .sh-lead { margin: 6px 0 0; font-size: 13.5px; color: var(--wa-label, var(--wa-muted)); }
    .sh-list { margin-top: 22px; }

    /* A row: the kit's head, with a name and a line under it. */
    .ff-list .ff-h { min-height: 62px; }
    a.ff-h {
      display: flex; align-items: center; gap: 13px; width: 100%; box-sizing: border-box; padding: 10px 16px 10px 14px;
      color: var(--wa-ink); text-decoration: none; font: inherit;
    }
    a.ff-h:hover { background: color-mix(in srgb, var(--h) 7%, transparent); }
    a.ff-h:focus-visible { outline: none; box-shadow: inset var(--wa-ring); }
    .sh-t { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
    .sh-t b { display: flex; align-items: center; gap: 8px; font: 580 14.5px/1.2 var(--wa-font); letter-spacing: -.012em; }
    .sh-t small { font-size: 12.5px; color: var(--sub, var(--wa-muted)); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .sh-beta { flex: none; padding: 1px 6px; border: 1px solid var(--wa-line-strong); border-radius: 999px; font-size: 9.5px; font-weight: 600; letter-spacing: .1em; color: var(--wa-muted); }
    .sh-r { flex: none; display: flex; align-items: center; gap: 8px; color: var(--sub, var(--wa-muted)); font-size: 12.5px; white-space: nowrap; }
    .sh-sync { display: inline-flex; align-items: center; gap: 6px; }
    .sh-sync svg { width: 14px; height: 14px; }
    .sh-sync.ok svg { color: var(--wa-green); }
    .sh-sync.wait > i { width: 7px; height: 7px; border-radius: 50%; background: var(--wa-amber); }
    .sh-thumbs { display: flex; gap: 4px; }
    .sh-thumbs img { display: block; width: 46px; height: 34px; object-fit: cover; border-radius: 6px; background: var(--wa-panel); box-shadow: inset 0 0 0 1px var(--edge, var(--wa-line)); }

    /* HTTP actions, open: its actions as rows on the section's tint. */
    .sh-b { padding: 4px 16px 16px 59px; }
    .sh-acts { display: flex; flex-direction: column; }
    .sh-acts > div + div { border-top: 1px solid color-mix(in srgb, var(--h) 12%, var(--edge, var(--wa-line))); }
    a.sh-act {
      display: grid; grid-template-columns: 54px minmax(0, 150px) minmax(0, 1fr) auto; align-items: center; gap: 12px;
      min-height: 40px; padding: 0 6px; border-radius: 8px; color: var(--wa-ink); text-decoration: none;
    }
    a.sh-act:hover { background: color-mix(in srgb, var(--h) 8%, transparent); }
    a.sh-act:focus-visible, a.sh-more:focus-visible, a.sh-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    a.sh-act code { font: 650 10.5px ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: .04em; color: var(--sub, var(--wa-muted)); }
    a.sh-act b { font-size: 13.5px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .sh-url { min-width: 0; font-size: 12.5px; color: var(--sub, var(--wa-muted)); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .sh-go { display: inline-flex; color: var(--wa-faint, var(--wa-muted)); }
    .sh-go svg { width: 14px; height: 14px; }
    a.sh-more {
      display: inline-flex; align-items: center; gap: 4px; margin: 4px 0 0 6px; border-radius: 6px;
      font-size: 12.5px; color: var(--sub, var(--wa-muted)); text-decoration: none;
    }
    a.sh-more:hover { color: var(--wa-ink); }
    a.sh-more svg { width: 13px; height: 13px; }
    .sh-quiet { margin: 4px 6px 0; font-size: 12.5px; color: var(--sub, var(--wa-muted)); }
    .sh-foot { margin-top: 12px; }
    a.sh-btn {
      display: inline-flex; align-items: center; gap: 7px; height: 34px; box-sizing: border-box; padding: 0 14px 0 12px;
      border-radius: 10px; border: 1px solid var(--wa-line-strong); background: var(--sheet, var(--wa-card));
      color: var(--wa-ink); font-size: 13px; font-weight: 600; text-decoration: none; white-space: nowrap;
    }
    a.sh-btn:hover { background: var(--wa-hover); }
    a.sh-btn svg { width: 14px; height: 14px; }
    @keyframes ts-reveal { from { opacity: 0; transform: translateY(-5px); } }

    @media (max-width: 560px) {
      .sh-b { padding-left: 14px; }
      a.sh-act { grid-template-columns: 44px minmax(0, 1fr) auto; }
      .sh-url { display: none; }
      .sh-thumbs img:nth-child(n + 2) { display: none; }
    }
  `];
}

declare global {
  interface HTMLElementTagNameMap {
    "wa-shared-tab": WaSharedTab;
  }
}
