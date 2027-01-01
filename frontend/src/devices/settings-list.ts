// A device's settings at the right of its page: every group with what it is
// set to now, and a group pressed opens in its place with a way back. The
// panel draws it, into the `settings` slot of `wa-devices`, since the settings
// and their drafts are its own (`watch-settings-view.ts`).

import { css, html, nothing, type TemplateResult } from "lit";
import type { DeviceColumnRow, DeviceSettingsGroup } from "../device-column.js";
import { isPlainClick } from "../shell.js";
import { uiIcon } from "../ui-icons.js";

export interface SettingsListInput {
  groups: readonly DeviceSettingsGroup[];
  /** What each row is set to, by its key. */
  values: ReadonlyMap<string, string>;
  href: (path: string) => string;
  onGo: (path: string) => void;
  /** The row that is open, and what it holds. */
  openKey?: string;
  body?: TemplateResult | typeof nothing;
  /** Save, undo and what was saved, of the group on show. */
  end?: TemplateResult | typeof nothing;
  notice?: TemplateResult | typeof nothing;
  /** Where the way back goes: the device's page. */
  closePath: string;
  /** Over the list: a phone's addresses, where no group holds them. */
  over?: TemplateResult | typeof nothing;
  finding: boolean;
  onFind: (on: boolean) => void;
  box: TemplateResult;
  /** A search's results, in place of the list. */
  results?: TemplateResult | typeof nothing;
}

export function renderSettingsList(input: SettingsListInput): TemplateResult {
  const rows = input.groups.flatMap((g) => g.rows);
  const go = (path: string) => (e: MouseEvent) => {
    if (!isPlainClick(e)) return;
    e.preventDefault();
    input.onGo(path);
  };
  const open = rows.find((r) => r.key === input.openKey);
  if (open !== undefined) {
    return html`<div class="dvs-h"><a class="dvs-back" href=${input.href(input.closePath)} @click=${go(input.closePath)}>${uiIcon("left")}Settings</a>
        <div class="dvs-end">${input.end ?? nothing}</div></div>
      <h2 class="dvs-t">${open.label}</h2>
      ${input.notice ?? nothing}
      <div class="db-sets dvs-open"><div class="db-drw hb-own pref-body" data-drw=${open.key}>${input.body ?? nothing}</div></div>`;
  }
  const results = input.results !== undefined && input.results !== nothing;
  const row = (r: DeviceColumnRow) => html`<a class="dvs-row" data-set=${r.key} href=${input.href(r.path)} title=${r.sub} @click=${go(r.path)}>
    ${uiIcon(r.icon)}<b>${r.label}</b><span>${input.values.get(r.key) ?? ""}</span>${(r.unsaved ?? 0) > 0 ? html`<i role="img" aria-label="Unsaved changes" title="Unsaved changes"></i>` : nothing}${uiIcon("right")}</a>`;
  return html`<div class="dvs-list"><div class="dvs-h"><h2>Settings</h2>
      <button type="button" class="dvs-find ${input.finding ? "on" : ""}" aria-label="Find a setting" title="Find a setting" aria-expanded=${input.finding ? "true" : "false"} @click=${() => input.onFind(!input.finding)}>${uiIcon(input.finding ? "close" : "search")}</button></div>
    ${input.finding ? input.box : nothing}
    ${results ? html`<div class="dvs-end">${input.end ?? nothing}</div>` : nothing}
    ${input.notice ?? nothing}
    ${input.over ?? nothing}
    ${results ? html`<div class="db-sets dvs-open"><div class="db-drw hb-own pref-body">${input.results}</div></div>`
      : input.groups.map((g) => html`<h3>${g.title}</h3>${g.rows.map(row)}`)}</div>`;
}

export const settingsListStyles = css`
  .dvs { min-height: 100%; font-size: 14px; }
  .dvs-h { position: sticky; top: 0; z-index: 7; display: flex; align-items: center; gap: 8px; min-height: 60px; padding: 0 20px; background: var(--wa-bg); }
  .dvs-h h2 { flex: 1; margin: 0; font: 620 18px/1.2 var(--wa-font); letter-spacing: -.012em; color: var(--wa-ink); }
  .dvs-list > .dvs-h { padding: 0; }
  .dvs-list { padding: 0 20px 24px; }
  .dvs-list h3 { margin: 0; padding: 16px 0 4px; font: 400 13px/1.4 var(--wa-font); color: var(--wa-faint); }
  .dvs-list > .dvs-h + h3 { padding-top: 2px; }
  a.dvs-row { display: flex; align-items: center; gap: 12px; min-height: 42px; padding: 7px 10px; margin: 0 -10px; box-sizing: border-box; border-radius: 10px; font-size: 13.5px; color: var(--wa-ink); text-decoration: none; }
  a.dvs-row:hover { background: var(--wa-hover); }
  a.dvs-row:focus-visible, .dvs-back:focus-visible, button.dvs-find:focus-visible { outline: 2px solid var(--stack-mint, var(--wa-green)); outline-offset: 1px; }
  a.dvs-row svg.ui-icon { flex: none; width: 18px; height: 18px; color: var(--wa-faint); }
  a.dvs-row svg.ui-icon:last-child { width: 12px; height: 12px; }
  a.dvs-row b { font-weight: 480; color: var(--wa-soft); white-space: nowrap; }
  a.dvs-row:hover b { color: var(--wa-ink); }
  a.dvs-row span { flex: 1; min-width: 0; text-align: right; color: var(--wa-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  a.dvs-row i { flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--wa-amber); }
  button.dvs-find { flex: none; display: grid; place-items: center; width: 34px; height: 34px; margin-right: -6px; padding: 0; border: 0; border-radius: 50%; background: none; color: var(--wa-muted); cursor: pointer; }
  button.dvs-find:hover { background: var(--wa-hover); color: var(--wa-ink); }
  button.dvs-find svg { width: 18px; height: 18px; }
  .dvs .ws-search { max-width: none; height: 38px; margin-bottom: 6px; }
  .dvs .ws-search input:focus-visible { box-shadow: none; }
  .dvs button.ws-found { font: 400 13px/1.4 var(--wa-font); letter-spacing: 0; text-transform: none; color: var(--wa-faint); }
  .dvs-back { display: inline-flex; align-items: center; gap: 5px; height: 32px; margin-left: -4px; border-radius: 8px; color: var(--wa-muted); text-decoration: none; }
  .dvs-back:hover { color: var(--wa-ink); }
  .dvs-back svg { width: 15px; height: 15px; }
  .dvs-end { flex: 1 1 auto; min-width: 0; display: flex; align-items: center; justify-content: flex-end; gap: 6px;
    --wa-bar-words-push: auto; --wa-bar-saved-tick: inline-block; --wa-bar-saved-ink: var(--stack-mint, var(--wa-green)); --wa-bar-idle-save: none; --wa-bar-icon-line: transparent; --wa-bar-icon-ground: transparent; }
  .dvs-end .wa-head-bar { display: block; min-width: 0; }
  h2.dvs-t { margin: 0; padding: 0 20px 6px; font: 620 18px/1.3 var(--wa-font); letter-spacing: -.012em; color: var(--wa-ink); }
  .dvs > .ws-note { margin: 4px 20px 8px; }
  /* The group's own settings, on the page itself. */
  .db-sets.dvs-open { padding: 0; }
  .dvs-open > .db-drw.pref-body { --db-drw-bg: var(--wa-bg); --tint: var(--wa-hue-grey); padding: 4px 8px 40px; background: none; box-shadow: none; animation: none; }
  .dvs-list > .dvs-open > .db-drw.pref-body { padding: 4px 0 0; margin: 0 -12px; }
  .dvn:empty { display: none; }
  .dvn > * { margin: 0 0 12px; }
`;
