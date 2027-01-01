// The Library's left side: what there is on the devices (pages, status pages,
// menus, complications) and what the whole home keeps once (HTTP actions,
// Camera framing), each with how many. Each is a real link to the address it
// always had. While the search holds words, the numbers are what they find,
// so it shows where else something is.

import { LitElement, type PropertyValues, type TemplateResult, css, html, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import { type HassLike, type HttpActionsRecord, fetchCameras, fetchHttpActions } from "../ha-api.js";
import { menuMatches } from "../watch-menus/all-menus-model.js";
import { BAR_TABS, type BarTab, WATCH_SCREENS, isPlainClick } from "../shell.js";
import { type UiIconName, uiIcon } from "../ui-icons.js";
import { libraryItems, libraryMenus } from "./model.js";
import { LibraryController } from "./store.js";

/** What the Library lists: a tab's list, or a screen of the whole home. */
export type LibrarySection = Extract<BarTab, "pages" | "status-pages" | "menus" | "complications"> | "http-actions" | "cameras";

interface NavRow {
  id: LibrarySection;
  label: string;
  path: string;
  icon: UiIconName;
}

const LISTS: readonly NavRow[] = BAR_TABS.flatMap((t) => t.id === "pages" || t.id === "status-pages" || t.id === "menus" || t.id === "complications" ? [{ id: t.id, label: t.label, path: t.path, icon: t.icon }] : []);
const HOMES: readonly NavRow[] = WATCH_SCREENS.flatMap((s) => s.id === "http-actions" || s.id === "cameras" ? [{ id: s.id, label: s.label, path: s.path, icon: s.id === "cameras" ? "image" as const : "link" as const }] : []);

export class WaLibraryNav extends LitElement {
  @property({ attribute: false }) hass?: HassLike;
  @property({ attribute: false }) current?: LibrarySection;
  /** How many complications the search leaves, and how many there are. */
  @property({ attribute: false }) complications = 0;
  /** The search over the list. */
  @property({ attribute: false }) text = "";
  /** What a device is called: the search finds a menu by its devices too. */
  @property({ attribute: false }) nameOf: (ownerId: string) => string | undefined = () => undefined;
  /** The sections with unsaved work. */
  @property({ attribute: false }) unsaved: ReadonlySet<string> = new Set();
  @property({ attribute: false }) hrefOf: (path: string) => string = (path) => path;
  @property({ attribute: false }) onGo?: (section: LibrarySection, path: string) => void;

  @state() private http?: number;
  @state() private cameras?: number;
  private readonly lib = new LibraryController(this, () => this.hass);

  protected override shouldUpdate(changed: PropertyValues): boolean {
    return changed.size !== 1 || !changed.has("hass");
  }

  protected override willUpdate(changed: PropertyValues): void {
    // Read on the way in, and again on leaving the screen that changes them.
    if (!changed.has("current") || this.hass === undefined) return;
    const was = changed.get("current") as LibrarySection | undefined;
    if (was === undefined || was === "http-actions") void fetchHttpActions(this.hass).then((r) => { this.http = countOf(r); }, () => undefined);
    if (was === undefined || was === "cameras") void fetchCameras(this.hass).then((r) => { this.cameras = r.cameras.length; }, () => undefined);
  }

  private count(id: LibrarySection): number | undefined {
    const library = this.lib.library;
    const text = this.text.trim().toLocaleLowerCase();
    const named = (list: readonly { name: string }[]) => text === "" ? list.length : list.filter((x) => x.name.toLocaleLowerCase().includes(text)).length;
    switch (id) {
      case "pages": return library && named(libraryItems(library, "pages"));
      case "status-pages": return library && named(libraryItems(library, "status_pages"));
      case "menus": return library && libraryMenus(library).filter((m) => menuMatches(m, text, m.owners.map((ownerId) => ({ ownerId, name: this.nameOf(ownerId) ?? "" })))).length;
      case "complications": return this.complications;
      case "http-actions": return this.http;
      case "cameras": return this.cameras;
    }
  }

  protected override render(): TemplateResult {
    const row = (r: NavRow) => {
      const on = r.id === this.current;
      const count = this.count(r.id);
      return html`<a href=${this.hrefOf(r.path)} class=${on ? "on" : ""} aria-current=${on ? "page" : "false"}
        @click=${(e: MouseEvent) => { if (isPlainClick(e)) { e.preventDefault(); this.onGo?.(r.id, r.path); } }}>${uiIcon(r.icon)}<span>${r.label}</span>${this.unsaved.has(r.id) ? html`<i role="img" aria-label="unsaved changes"></i>` : nothing}<small>${count ?? ""}</small></a>`;
    };
    return html`<nav aria-label="Library"><p>On your devices</p>${LISTS.map(row)}<p>For the whole home</p>${HOMES.map(row)}</nav>`;
  }

  static override styles = css`
    :host { display: block; min-width: 0; min-height: 0; overflow: auto; border-right: 1px solid var(--wa-line); font: 400 14px/1.4 var(--wa-font, system-ui, sans-serif); scrollbar-width: thin; }
    * { box-sizing: border-box; }
    nav { padding: 24px 12px; }
    p { margin: 0; padding: 20px 12px 6px; font-size: 13px; color: var(--wa-faint); } p:first-child { padding-top: 0; }
    a { display: flex; align-items: center; gap: 12px; height: 42px; padding: 0 12px; border-radius: 10px; color: var(--wa-soft); text-decoration: none; white-space: nowrap; }
    a:hover { background: var(--wa-hover); } a.on { background: var(--wa-dv-sel, var(--wa-hover)); box-shadow: var(--wa-dv-sel-shadow, none); color: var(--wa-ink); font-weight: 560; }
    a:focus-visible { outline: 2px solid var(--stack-mint, var(--wa-green)); outline-offset: -2px; }
    svg.ui-icon { width: 18px; height: 18px; flex: none; color: var(--wa-muted); } a.on svg { color: var(--stack-mint, var(--wa-green)); }
    span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; } small { font-size: 13px; font-weight: 400; color: var(--wa-muted); font-variant-numeric: tabular-nums; }
    i { width: 6px; height: 6px; border-radius: 50%; background: var(--wa-hue-orange); }
    /* No room beside the list: one line over it. */
    @media (max-width: 1000px) {
      :host { border-right: 0; border-bottom: 1px solid var(--wa-line); overflow: auto hidden; scrollbar-width: none; } :host::-webkit-scrollbar { display: none; }
      nav { display: flex; align-items: center; gap: 2px; width: max-content; padding: 8px 12px; } p { display: none; } a { height: 38px; gap: 8px; padding: 0 12px; } svg.ui-icon { display: none; }
    }
  `;
}

/** How many HTTP actions the home has. */
function countOf(record: HttpActionsRecord | undefined): number {
  const actions = ((record?.document ?? record?.public) as { actions?: unknown } | undefined)?.actions;
  return Array.isArray(actions) ? actions.length : 0;
}

if (customElements.get("wa-library-nav") === undefined) customElements.define("wa-library-nav", WaLibraryNav);
