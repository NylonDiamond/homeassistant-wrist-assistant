// Which devices show a page (or have a status page), drawn on a Pages tab
// card the way the Menus tab draws a menu's (mock "Pages tab",
// docs/panel-other-pages-mocks-2026-12 in the app repo): the devices as small
// overlapping dots in their colors with a word beside them, and a press on
// them opening a small list with a box, a color dot and the name of every
// device. The dots, the words and the list's look are the Menus tab's
// (`watch-menus/menu-device-pick.ts`); what a tick may do and why it may not
// comes from the library's tick chips (`library/ticks.ts`), and the write is
// the caller's, the same `tick` the old row of chips called.

import { css, html, nothing, type TemplateResult } from "lit";
import { type TickAsk, type TickChip, type TickNoteKind, renderTickAsk } from "../library/ticks.js";
import type { CardKind } from "./all-pages-model.js";

/** The question over the list. */
export function pageDevicesQuestion(kind: CardKind): string {
  return kind === "status_pages" ? "Which devices have this status page?" : "Which devices show this page?";
}

/** The line under the list: what a tick does. */
export const PAGE_DEVICES_FOOT = "Ticks save at once, with Undo.";

/** What the list is drawn from. */
export interface PageDevicesListInput {
  kind: CardKind;
  /** One chip per device (`tickChips`). */
  rows: readonly TickChip[];
  /** An untick asking first, under the rows. */
  ask?: TickAsk;
  /** The item's last refusal, or what its last tick did. */
  note?: string;
  noteKind?: TickNoteKind;
  onPick(ownerId: string, on: boolean): void;
}

/** The list: the question, a row per device (its box, its color dot, its
 * name, and a word for a device where the page is hidden, a watch that skips
 * some of its tiles, or a write still out), then the untick's question, the
 * note and the foot. Clicks stop here, so the card under it stays put. */
export function renderPageDevicesList(input: PageDevicesListInput): TemplateResult {
  const question = pageDevicesQuestion(input.kind);
  return html`<div class="md-list ap-dev-list" role="group" aria-label=${question} @click=${(e: Event) => e.stopPropagation()}>
    <span class="md-q">${question}</span>
    ${input.rows.length === 0 ? html`<span class="md-none">No watch or phone has connected yet.</span>` : nothing}
    ${input.rows.map((r) => {
      const off = r.next === undefined;
      return html`<button type="button" class="md-row ${r.on ? "on" : ""} ${off ? "off" : ""}" role="checkbox"
        aria-checked=${r.on ? "true" : "false"} aria-disabled=${off ? "true" : "false"} data-owner=${r.ownerId}
        title=${r.title} style=${r.color === undefined ? nothing : `--c:${r.color}`}
        @click=${() => { if (r.next !== undefined) input.onPick(r.ownerId, r.next); }}>
        <span class="md-box" aria-hidden="true">${r.on ? html`<svg viewBox="0 0 16 16"><path d="M3.6 8.4l2.9 2.9 5.9-6.5"/></svg>` : nothing}</span>
        <i class="md-dot" aria-hidden="true"></i>
        <span class="md-name">${r.name}</span>
        ${r.busy ? html`<small class="md-side">Saving…</small>` : html`${r.hidden ? html`<small class="md-side">hidden</small>` : nothing}${r.skips === undefined
          ? nothing : html`<small class="md-side warn" title=${r.skips.title}>${r.skips.text}</small>`}`}
      </button>`;
    })}
    ${input.ask === undefined ? nothing : renderTickAsk(input.ask)}
    ${input.note === undefined ? nothing : input.noteKind === "ok"
      ? html`<span class="md-note ok" role="status">${input.note}</span>`
      : html`<span class="md-note" role="alert">${input.note}</span>`}
    <span class="md-foot">${PAGE_DEVICES_FOOT}</span>
  </div>`;
}

/** What the list adds to the Menus tab's look (`menuDevicesStyles`). */
export const pageDevicesStyles = css`
  .ap-dev-list .md-side + .md-side { margin-left: 6px; }
  .ap-dev-list .md-side.warn { color: var(--wa-need); }
  .ap-dev-list .md-note.ok { color: var(--wa-muted); }
  .ap-dev-list .lt-ask { margin: 6px 4px 0; }
`;
