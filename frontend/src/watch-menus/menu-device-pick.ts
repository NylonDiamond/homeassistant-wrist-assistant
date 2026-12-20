// Which devices use a menu, drawn the new way on the Menus tab's cards and in
// the menu editor's bar (mocks "Menus tab" and "Menu editor",
// docs/panel-other-pages-mocks-2026-12 in the app repo): the devices as a row
// of small overlapping dots in their colors with a word or two beside them,
// and a press on them opening a small list, "Which devices use this menu?",
// with a box, a color dot and the name of every device.
//
// A device keeps one menu of each kind, so ticking one moves it to this menu,
// and unticking one sends it back to the standard menu of the kind. The list
// only draws: what a tick may do and why it may not comes from the library's
// tick chips (`library/ticks.ts`), and the write is the caller's, the same
// `pickMenu` and `unpickMenu` the old check boxes called.

import { css, html, nothing, type TemplateResult } from "lit";
import { libraryMenu, menuFor, sameId } from "../library/model.js";
import { type TicksInput, tickChips } from "../library/ticks.js";
import type { LinkDevice } from "../watch-pages/devices.js";

/** The question over the list. */
export const MENU_DEVICES_QUESTION = "Which devices use this menu?";

/** What a device on another menu of the same kind says in the list. */
export const USES_ANOTHER_TEXT = "uses another";

/** The line under the list: what a tick does. */
export const MENU_DEVICES_FOOT = "A device keeps one menu of each kind. Ticking one moves it here. Unticking one sends it back to the standard menu.";

/** The words beside the dots: the one device's name, "3 devices", or "Not on
 * a device". */
export function menuDevicesWord(owners: readonly string[], devices: readonly LinkDevice[]): string {
  const users = devices.filter((d) => owners.some((o) => sameId(o, d.ownerId)));
  if (users.length === 0) return owners.length === 0 ? "Not on a device" : `${owners.length} ${owners.length === 1 ? "device" : "devices"}`;
  return users.length === 1 ? users[0]!.name : `${users.length} devices`;
}

/** The bar's words beside its dots: "On 3 devices", "On no device yet". */
export function menuOnDevicesText(count: number): string {
  return count === 0 ? "On no device yet" : `On ${count} ${count === 1 ? "device" : "devices"}`;
}

/** The devices that use a menu as small overlapping dots, five at most. */
export function renderDeviceDots(owners: readonly string[], colorOf: (ownerId: string) => string | undefined, max = 5): TemplateResult {
  return html`<span class="md-dots" aria-hidden="true">${owners.slice(0, max).map((o) => html`<i style=${`background:${colorOf(o) ?? "var(--wa-muted)"}`}></i>`)}</span>`;
}

/** One device's row in the list. */
export interface MenuDeviceRow {
  ownerId: string;
  name: string;
  color: string | undefined;
  /** The device uses this menu (or a write asking for that is out). */
  on: boolean;
  /** Its write is out. */
  busy: boolean;
  /** What a press asks for, or undefined when it does nothing. */
  next: boolean | undefined;
  /** The row's tooltip: what a press does, or why it does nothing. */
  title: string;
  /** "uses another": the device uses another menu of this kind. */
  other: boolean;
}

/** The rows of the list, from the library's tick chips: one per device. */
export function menuDeviceRows(input: TicksInput): MenuDeviceRow[] {
  const menu = libraryMenu(input.library, input.itemId);
  return tickChips(input).map((chip) => {
    const now = menu === undefined || chip.on ? undefined : menuFor(input.library, chip.ownerId, menu.unit);
    return {
      ownerId: chip.ownerId,
      name: chip.name,
      color: chip.color,
      on: chip.on,
      busy: chip.busy,
      next: chip.next,
      title: now === undefined || chip.next === undefined ? chip.title : `${chip.title.replace(/\.$/, "")}. It uses ${now.name} now.`,
      other: now !== undefined && !sameId(now.id, input.itemId),
    };
  });
}

/** What the list is drawn from. */
export interface MenuDevicesListInput {
  rows: readonly MenuDeviceRow[];
  /** The menu's last refusal, under the rows. */
  note?: string;
  /** Under the rows: the way out of a watch's wait, a saved flash. */
  under?: TemplateResult | typeof nothing;
  /** The line at the foot; `MENU_DEVICES_FOOT` when left out, none with
   * false. */
  foot?: string | false;
  onPick(ownerId: string, on: boolean): void;
}

/** The list: the question, a row per device (its box, its color dot, its
 * name, and "uses another" for a device on another menu of the kind), then
 * the refusal and the foot. Clicks stop here, so a card that opens on a
 * click stays put. */
export function renderMenuDevicesList(input: MenuDevicesListInput): TemplateResult {
  return html`<div class="md-list" role="group" aria-label=${MENU_DEVICES_QUESTION} @click=${(e: Event) => e.stopPropagation()}>
    <span class="md-q">${MENU_DEVICES_QUESTION}</span>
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
        ${r.busy ? html`<small class="md-side">Saving…</small>`
          : r.other ? html`<small class="md-side">${USES_ANOTHER_TEXT}</small>` : nothing}
      </button>`;
    })}
    ${input.note === undefined ? nothing : html`<span class="md-note" role="alert">${input.note}</span>`}
    ${input.under ?? nothing}
    ${input.foot === false ? nothing : html`<span class="md-foot">${input.foot ?? MENU_DEVICES_FOOT}</span>`}
  </div>`;
}

export const menuDevicesStyles = css`
  /* The devices as small overlapping dots, each ringed in what is behind it. */
  .md-dots { display: inline-flex; flex: none; }
  .md-dots > i { width: 13px; height: 13px; border-radius: 50%; box-shadow: 0 0 0 2px var(--md-ring, var(--wa-card)); }
  .md-dots > i + i { margin-left: -4px; }
  /* The list: the mock's small popover, its rows one press each. */
  .md-list {
    display: flex; flex-direction: column; gap: 2px; width: 280px; max-width: min(320px, 86vw); padding: 10px;
    border-radius: 14px; background: var(--wa-card); color: var(--wa-ink);
    box-shadow: inset 0 0 0 1px var(--wa-line-strong), var(--wa-shadow-pop); text-align: left; cursor: default;
  }
  .md-q { padding: 2px 4px 6px; font-size: 12.5px; color: var(--wa-muted); }
  .md-none { padding: 4px; font-size: 12.5px; color: var(--wa-muted); }
  .md-row {
    display: flex; align-items: center; gap: 9px; width: 100%; min-height: 32px; margin: 0; padding: 4px 6px;
    border: 0; border-radius: 8px; background: none; color: var(--wa-ink); font: inherit; font-size: 13px; text-align: left; cursor: pointer;
  }
  .md-row:hover:not(.off) { background: var(--wa-hover); }
  .md-row:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .md-row.off { cursor: default; }
  .md-row.off .md-name { opacity: .55; }
  .md-box {
    flex: none; display: grid; place-items: center; width: 16px; height: 16px; border-radius: 5px;
    border: 1.5px solid var(--wa-line-strong); box-sizing: border-box;
  }
  .md-row.on .md-box { border-color: transparent; background: var(--c, var(--wa-accent)); }
  .md-box svg { width: 12px; height: 12px; fill: none; stroke: light-dark(#fff, #0d1014); stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
  .md-dot { flex: none; width: 9px; height: 9px; border-radius: 50%; background: var(--c, var(--wa-muted)); }
  .md-name { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .md-side { flex: none; margin-left: auto; font-size: 11.5px; color: var(--wa-muted); }
  .md-note { padding: 4px; font-size: 12px; line-height: 1.4; color: var(--wa-need); }
  .md-foot { margin-top: 6px; padding: 8px 4px 0; border-top: 1px solid var(--wa-line); font-size: 11.5px; line-height: 1.4; color: var(--wa-muted); }
`;
