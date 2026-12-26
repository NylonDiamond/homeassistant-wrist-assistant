// The device tabs and their expandable groups. Each open group keeps its
// own route so links, browser history and unsaved edits use the same editor.

import { css, html, nothing, type TemplateResult } from "lit";
import { BEHAVES_GROUPS, SETTINGS_GROUPS, groupsOfKind } from "./watch-settings-nav.js";
import { type DevicePart, type WatchScreen, devicePartPath, iphoneScreenPath, settingsGroupPath, watchScreenPath, WATCH_SCREENS } from "./shell.js";
import { uiIcon, type UiIconName } from "./ui-icons.js";

/** What the column has lit: a part of the device's page, one Settings
 * group, or one of the device's own screens. */
export type DeviceColumnPick =
  | { part: DevicePart }
  | { settings: string }
  | { screen: "rooms" | "point" | "voice" };

export interface DeviceColumnRow {
  key: string;
  label: string;
  sub: string;
  icon: UiIconName;
  hue: string;
  /** Its address inside the panel. */
  path: string;
  on: boolean;
  /** How many it holds, at the row's right end. */
  count?: number;
  /** Unsaved changes in it: a small count in the main colour. */
  unsaved?: number;
}

export interface DeviceColumnSection {
  /** No title: the Overview row, above the groups. */
  title?: string;
  rows: DeviceColumnRow[];
}

export interface DeviceColumnInput {
  ownerId: string;
  kind: "watch" | "iphone";
  /** The home keeps phone pages. Without them an iPhone has its widgets
   * and nothing else here. */
  phones: boolean;
  /** "watch", "iPhone" or "phone", for the lines that name it. */
  word: string;
  pick: DeviceColumnPick;
  /** The Settings groups the device's page has, once read; undefined until
   * then, when a watch lists all of them and an iPhone those it may have. */
  settingsGroups?: readonly string[];
  /** Unsaved changes per Settings group. */
  settingsUnsaved?: ReadonlyMap<string, number>;
  /** Own screens (Rooms, Point control, Voice) with unsaved work. */
  screensUnsaved?: ReadonlySet<string>;
}

const PART_LOOK = { overview: { icon: "grid" as UiIconName, hue: "var(--wa-hue-grey)" } };

const OWN_LOOK: Record<"rooms" | "point" | "voice", { icon: UiIconName; hue: string; sub: (word: string) => string }> = {
  rooms: { icon: "home", hue: "var(--wa-hue-purple)", sub: () => "A page for each room you are in" },
  point: { icon: "guides", hue: "var(--wa-hue-pink)", sub: () => "Point at a lamp to control it" },
  voice: { icon: "mic", hue: "var(--wa-hue-red)", sub: (word) => `How the ${word} listens and speaks` },
};

/** The column's sections for one device, in their order. */
export function deviceColumnSections(input: DeviceColumnInput): DeviceColumnSection[] {
  const { ownerId, kind, word, pick } = input;
  const iphone = kind === "iphone";
  const full = !iphone || input.phones;
  // Any part of the device's page lights its Overview: an old address of a
  // single part still lands there.
  const overview: DeviceColumnRow = {
    key: "overview", label: "Overview", sub: overviewSub(iphone, full), ...PART_LOOK.overview,
    path: devicePartPath(ownerId, "overview"), on: "part" in pick,
  };
  const sections: DeviceColumnSection[] = [{ rows: [overview] }];
  if (!full) return sections;
  const has = input.settingsGroups === undefined
    ? (id: string) => groupsOfKind(iphone).some((g) => g.id === id)
    : (id: string) => input.settingsGroups!.includes(id);
  const group = (id: string): DeviceColumnRow | undefined => {
    const g = SETTINGS_GROUPS.find((x) => x.id === id);
    if (g === undefined || !has(id)) return undefined;
    const n = input.settingsUnsaved?.get(id) ?? 0;
    return {
      key: `settings-${id}`, label: g.title, sub: iphone ? g.phoneSub ?? g.sub : g.sub, icon: id === "controls" ? "sliders" : g.icon, hue: g.color,
      path: settingsGroupPath(ownerId, id, iphone), on: "settings" in pick && pick.settings === id,
      ...(n > 0 ? { unsaved: n } : {}),
    };
  };
  const own = (id: "rooms" | "point" | "voice"): DeviceColumnRow | undefined => {
    if (id === "voice" && iphone) return undefined;
    const screen = WATCH_SCREENS.find((s) => s.id === id) as WatchScreen;
    const look = OWN_LOOK[id];
    return {
      key: id, label: screen.label, sub: look.sub(word), icon: look.icon, hue: look.hue,
      path: iphone ? iphoneScreenPath(screen, ownerId) : watchScreenPath(screen, ownerId),
      on: "screen" in pick && pick.screen === id,
      ...(input.screensUnsaved?.has(id) === true ? { unsaved: 1 } : {}),
    };
  };
  const behaves = [
    ...SETTINGS_GROUPS.filter((g) => BEHAVES_GROUPS.has(g.id)).slice(0, 3).map((g) => group(g.id)),
    own("rooms"), own("point"), own("voice"),
    ...SETTINGS_GROUPS.filter((g) => BEHAVES_GROUPS.has(g.id)).slice(3).map((g) => group(g.id)),
  ].filter((r): r is DeviceColumnRow => r !== undefined);
  const setup = SETTINGS_GROUPS.filter((g) => !BEHAVES_GROUPS.has(g.id)).map((g) => group(g.id)).filter((r): r is DeviceColumnRow => r !== undefined);
  sections.push({ title: "Device settings", rows: behaves });
  if (setup.length > 0) sections.push({ title: "Setup", rows: setup });
  return sections;
}

/** The Overview row's line: what it holds. */
function overviewSub(iphone: boolean, full: boolean): string {
  if (!full) return "Its widgets";
  return iphone ? "Everything on this iPhone" : "Everything on this watch";
}

/** The row lit in the column, for the page's head. */
export function deviceColumnPicked(sections: readonly DeviceColumnSection[]): DeviceColumnRow | undefined {
  return sections.flatMap((s) => s.rows).find((r) => r.on);
}

/** The device page's three tabs: what is on it, its Settings, its Setup. */
export type DeviceTabKey = "on" | "settings" | "setup";

export interface DeviceTab {
  key: DeviceTabKey;
  label: string;
  /** Where it goes: the lit row of its part, else its first row. */
  path: string;
  on: boolean;
  /** Unsaved changes in its rows. */
  unsaved: number;
  /** Groups inside this tab. */
  rows: readonly DeviceColumnRow[];
}

/** The tabs over a device's page, from its sections (`deviceColumnSections`).
 * A device with its Overview alone (an iPhone on a home without phone pages)
 * has one tab, which the page does not draw. */
export function deviceTabs(sections: readonly DeviceColumnSection[]): DeviceTab[] {
  const tab = (key: DeviceTabKey, label: string, rows: readonly DeviceColumnRow[]): DeviceTab | undefined => {
    const first = rows.find((r) => r.on) ?? rows[0];
    if (first === undefined) return undefined;
    return { key, label, path: first.path, on: rows.some((r) => r.on), unsaved: rows.reduce((n, r) => n + (r.unsaved ?? 0), 0), rows };
  };
  const on = sections.find((s) => s.title === undefined)?.rows ?? [];
  const settings = sections.find((s) => s.title === "Device settings")?.rows ?? [];
  const setup = sections.find((s) => s.title === "Setup")?.rows ?? [];
  return [tab("on", "What's on it", on), tab("settings", "Settings", settings), tab("setup", "Setup", setup)]
    .filter((t): t is DeviceTab => t !== undefined);
}

const isPlain = (e: MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/** A link that moves inside the panel on a plain click and opens a new tab
 * on a middle or modified one. */
const goLink = (path: string, onGo: (path: string) => void) => (e: MouseEvent) => {
  if (!isPlain(e)) return;
  e.preventDefault();
  onGo(path);
};

const unsavedBadge = (n: number) => n === 0 ? nothing
  : html`<span class="dt-unsaved" title=${`${n} unsaved ${n === 1 ? "change" : "changes"}`}>${n}</span>`;

/** The tabs under the device's name (Jesse, 2026-12-18: the middle column
 * of parts became these three, so a newcomer sees one page at a time). */
export function renderDevicePageTabs(tabs: readonly DeviceTab[], name: string, href: (path: string) => string, onGo: (path: string) => void): TemplateResult | typeof nothing {
  if (tabs.length < 2) return nothing;
  return html`<nav class="dt-tabs" aria-label=${`${name}: its parts`}>
    ${tabs.map((t) => html`<a class="dt-tab ${t.on ? "on" : ""}" data-tab=${t.key} href=${href(t.path)} aria-current=${t.on ? "page" : "false"}
      @click=${goLink(t.path, onGo)}>${t.label}${unsavedBadge(t.unsaved)}</a>`)}
  </nav>`;
}

/** The overview route closes a group without losing the current tab. */
export function renderDeviceStack(tab: DeviceTab, expanded: boolean, body: TemplateResult | typeof nothing, onGo: (path: string) => void): TemplateResult {
  return html`<div class="stack-set">
    ${tab.rows.map((r) => {
      const open = expanded && r.on;
      return html`<div class="pref" data-pref=${r.key}>
        <button class="pref-toggle" type="button" aria-expanded=${String(open)}
          @click=${(e: MouseEvent) => {
            const button = e.currentTarget as HTMLButtonElement;
            onGo(open ? tab.path : r.path);
            if (!open) requestAnimationFrame(() => {
              if (!button.isConnected || button.getAttribute("aria-expanded") !== "true") return;
              const top = button.getBoundingClientRect().top;
              if (top < 64 || top > innerHeight * .55) button.scrollIntoView({ block: "start" });
            });
          }}>
          <span class="pref-art" aria-hidden="true" style=${`--tint:${r.hue}`}><span>${uiIcon(r.icon)}</span></span>
          <span class="pref-label"><strong>${r.label}</strong><small>${r.sub}</small></span>
          ${unsavedBadge(r.unsaved ?? 0)}${uiIcon("right")}
        </button>
        ${open ? html`<div class="hb-own pref-body">${body}</div>` : nothing}
      </div>`;
    })}
  </div>`;
}

/** A device's outline for the list of devices (mock D1, Jesse, 2026-12-19):
 * a watch with its band and crown, a phone tall with its island, an iPad on
 * its side, so which
 * is which shows without reading the name, the folded list too. Drawn in
 * the current color. */
export function deviceShape(kind: "watch" | "iphone", pad = false): TemplateResult {
  if (pad) {
    return html`<svg class="hb-shape hb-shape-pad" viewBox="0 0 30 23" width="30" height="23" aria-hidden="true">
        <rect x="1" y="1" width="28" height="21" rx="4" fill="var(--hb-shape-fill, transparent)" stroke="currentColor" stroke-width="2"/>
        <circle cx="25.6" cy="11.5" r="1" fill="currentColor"/></svg>`;
  }
  return kind === "watch"
    ? html`<svg class="hb-shape" viewBox="0 0 22 30" width="22" height="30" aria-hidden="true">
        <rect x="5" y="0" width="12" height="6" rx="2" fill="currentColor" opacity=".45"/>
        <rect x="5" y="24" width="12" height="6" rx="2" fill="currentColor" opacity=".45"/>
        <rect x="1.5" y="4.5" width="19" height="21" rx="6" fill="var(--hb-shape-fill, transparent)" stroke="currentColor" stroke-width="2"/>
        <rect x="20.6" y="11" width="1.6" height="5" rx=".8" fill="currentColor"/></svg>`
    : html`<svg class="hb-shape" viewBox="0 0 18 30" width="18" height="30" aria-hidden="true">
        <rect x="1.5" y="1" width="15" height="28" rx="4" fill="var(--hb-shape-fill, transparent)" stroke="currentColor" stroke-width="2"/>
        <rect x="6.5" y="3.6" width="5" height="1.8" rx=".9" fill="currentColor"/></svg>`;
}

/** Every Settings row of a device, its Setup rows (Connection, Pairing and
 * security) last: the device's page lists them as one (Jesse, 2026-12-19,
 * mock A5, which left the Setup tab out). */
export function deviceSettingsRows(sections: readonly DeviceColumnSection[]): DeviceColumnRow[] {
  return sections.filter((s) => s.title !== undefined).flatMap((s) => s.rows);
}

/** One titled group of the Settings card. */
export interface DeviceSettingsGroup {
  title: string;
  rows: DeviceColumnRow[];
}

/** Which group each row goes in, by its key. */
const GROUP_OF: Record<string, "controls" | "alerts" | "home"> = {
  "settings-gestures": "controls", "settings-pages": "controls", "settings-controls": "controls", point: "controls",
  "settings-notifications": "alerts", "settings-sounds": "alerts", voice: "alerts", "settings-cameras": "alerts",
  rooms: "home", "settings-connection": "home", "settings-pairing": "home",
};

/** The Settings card's rows in three groups, as a settings app lists them
 * (Jesse, 2026-12-19, mock A6): Controls; Alerts and sound (an iPhone, which
 * has only Cameras there, calls it Video); Home and connection. A row of no
 * known group joins Controls; an empty group is left out. */
export function deviceSettingsGroups(rows: readonly DeviceColumnRow[]): DeviceSettingsGroup[] {
  const by = { controls: [] as DeviceColumnRow[], alerts: [] as DeviceColumnRow[], home: [] as DeviceColumnRow[] };
  for (const r of rows) by[GROUP_OF[r.key] ?? "controls"].push(r);
  const sound = by.alerts.some((r) => r.key !== "settings-cameras");
  return [
    { title: "Controls", rows: by.controls },
    { title: sound ? "Alerts and sound" : "Video", rows: by.alerts },
    { title: "Home and connection", rows: by.home },
  ].filter((g) => g.rows.length > 0);
}

/** What the Settings card holds besides its rows: the open group, if one
 * is, and the Settings page's own parts (save controls, notice, a search's
 * results). */
export interface SettingsCardOpen {
  /** The row open under itself, or undefined when none is. */
  openKey?: string;
  /** The open group's settings. */
  body?: TemplateResult | typeof nothing;
  /** A search's results, drawn under the groups in place of an open group. */
  results?: TemplateResult | typeof nothing;
  /** The save controls of the group on show: at the top of its drawer, or
   * in the card's head while a search shows. */
  end?: TemplateResult | typeof nothing;
  notice?: TemplateResult | typeof nothing;
  /** Where a click on the open row goes, which shuts it: the device's page. */
  closePath: string;
  /** The search field gets the focus: the Settings page is opened under it. */
  onFindFocus: () => void;
}

/** The Settings card on a device's page (mock A6): its name and the search,
 * then its groups as grouped lists, side by side as far as the width allows
 * (three on a wide screen, then two, then one). A row opens its settings
 * under itself, inside its group, tinted in the row's own colour (Jesse,
 * 2026-12-19: going to another page for a setting was a bother); the open
 * row again shuts it. */
export function renderDeviceSettingsCard(groups: readonly DeviceSettingsGroup[], href: (path: string) => string, onGo: (path: string) => void, search: TemplateResult, open: SettingsCardOpen): TemplateResult {
  const go = (r: DeviceColumnRow) => (e: MouseEvent) => {
    if (!isPlain(e)) return;
    e.preventDefault();
    const shut = r.key === open.openKey;
    onGo(shut ? open.closePath : r.path);
    if (shut) return;
    // Bring the opened settings into view when they open far down the screen.
    const card = (e.currentTarget as HTMLElement).closest(".db-sets");
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const box = card?.querySelector<HTMLElement>(".db-drw");
      if (box !== null && box !== undefined && box.getBoundingClientRect().top > innerHeight * 0.6) box.scrollIntoView({ block: "start", behavior: "smooth" });
    }));
  };
  const searching = open.results !== undefined && open.results !== nothing;
  // The save controls of an open row are in its drawer, at the top, so
  // opening it does not push the card's head down (Jesse, 2026-12-19).
  const drawerOpen = open.openKey !== undefined && !searching;
  const row = (r: DeviceColumnRow) => {
    const on = r.key === open.openKey;
    return html`<a class="db-set ${on ? "on" : ""}" data-set=${r.key} style=${`--tint:${r.hue}`} href=${href(on ? open.closePath : r.path)}
        aria-expanded=${on ? "true" : "false"} @click=${go(r)}>
        <span class="db-ic" aria-hidden="true">${uiIcon(r.icon)}</span>
        <span class="db-t"><b>${r.label}</b><small>${r.sub}</small></span>
        ${unsavedBadge(r.unsaved ?? 0)}<span class="db-go" aria-hidden="true">${uiIcon("right")}</span>
      </a>${on && !searching ? html`<div class="db-drw hb-own pref-body" style=${`--tint:${r.hue}`} data-drw=${r.key}>
        <div class="wa-wr-end hb-cend stack-save db-save db-drw-bar">${open.end ?? nothing}</div>${open.body ?? nothing}</div>` : nothing}`;
  };
  return html`<section class="db-card db-sets ${open.openKey === undefined ? "" : "opened"}" aria-label="Settings">
    <div class="db-h">
      <h3>Settings</h3>
      <div class="db-search stack-find" @focusin=${open.onFindFocus}>${search}</div>
      ${drawerOpen ? nothing : html`<div class="wa-wr-end hb-cend stack-save db-save">${open.end ?? nothing}</div>`}
    </div>
    ${open.notice ?? nothing}
    <div class="db-groups">
      ${groups.map((g) => html`<div class="db-group"><h4 class="db-glab">${g.title}</h4><div class="db-grp">${g.rows.map(row)}</div></div>`)}
    </div>
    ${searching ? html`<div class="db-open hb-own pref-body results">${open.results}</div>` : nothing}
  </section>`;
}

/** The device's page (mocks A5 and A6, 2026-12-19), the whole width: Pages
 * first and largest on a lit stage, then Settings as grouped lists, then the
 * complications or widgets, then Status pages and Menus, each a card of
 * pictures. */
export const deviceBoardStyles = css`
  .db { display: flex; flex-direction: column; gap: 18px; min-width: 0; }
  .db-stage {
    position: relative; min-width: 0; padding: 22px 24px 24px; border-radius: 22px;
    background:
      radial-gradient(120% 70% at 50% -10%, color-mix(in srgb, var(--wa-ink) 5%, transparent), transparent 62%),
      linear-gradient(180deg, color-mix(in srgb, var(--wa-ink) 4%, var(--wa-card)), var(--wa-card));
    box-shadow: inset 0 1px 0 color-mix(in srgb, var(--wa-ink) 5%, transparent), inset 0 0 0 1px color-mix(in srgb, var(--wa-ink) 8%, transparent), 0 24px 48px -34px rgb(0 0 0 / .7);
  }
  /* The pages' shelf is drawn inside the lineup's own root: its sizes
     come in as properties, which cross into it. */
  .db-stage { --hl-cell: 136px; --hl-shelf-title: 22px; }
  .db-card {
    min-width: 0; border-radius: 18px; background: var(--wa-card);
    box-shadow: inset 0 1px 0 color-mix(in srgb, var(--wa-ink) 4%, transparent), inset 0 0 0 1px color-mix(in srgb, var(--wa-ink) 7%, transparent);
  }
  /* Under Settings: the complications or widgets, then status pages and
     menus, each a card of pictures. A watch's complications take a whole
     row; an iPhone's few widgets share one with the other two. */
  .db-lower { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, max(460px, calc(50% - 9px))), 1fr)); gap: 18px; align-items: stretch; }
  .db-lower.three { grid-template-columns: repeat(auto-fit, minmax(min(100%, max(400px, calc(33.34% - 12px))), 1fr)); }
  .db-lower > .full { grid-column: 1 / -1; }
  .db-pv { padding: 18px 20px 20px; }
  .db-pv { --hl-shelf-title: 18px; --hl-cell: 150px; }
  .db-comps .hl-shelf-h .hl-title { font-size: 18px; }
  /* Complications in one row that scrolls sideways, smaller than pages. */
  .db-comps .hl-shelf .hl-lines.strip {
    display: flex; gap: 10px; overflow-x: auto; overscroll-behavior-x: contain; scrollbar-width: thin;
    margin: 0 -6px; padding: 0 6px 6px;
  }
  .db-comps .hl-shelf .hl-lines.strip > .hl-line { flex: none; width: max-content; min-width: 96px; max-width: 210px; }
  .db-comps .hl-shelf .hl-lines.strip > .hl-line.hl-new { width: 84px; min-width: 84px; }
  .db-comps .hl-shelf .hl-line.hl-new button.hl-new-btn { padding: 10px 6px; font-size: 13px; min-height: 100%; }
  .db-comps .hl-shelf .hl-lines.strip .hl-pic { zoom: .62; }

  .db-sets { padding: 18px 20px 20px; }
  .db-h { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 0 2px 4px; }
  .db-h h3 { margin: 0; font: 620 18px/1.2 var(--wa-font); letter-spacing: -.015em; color: var(--wa-ink); }
  .db-search { margin-left: auto; width: min(280px, 50%); min-width: 0; }
  .db-search .ws-search { max-width: none; height: 36px; }
  .db-save { flex: 1 1 100%; justify-content: flex-end; }
  .db-sets > .ws-note { margin: 8px 0 4px; }
  /* The groups: lists side by side, as many as fit at 460 px or more. */
  .db-groups { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 460px), 1fr)); gap: 0 22px; align-items: start; }
  .db-group { min-width: 0; }
  .db-glab { margin: 0; padding: 16px 4px 8px; font: 560 13px/1.3 var(--wa-font); color: var(--wa-muted); }
  .db-grp {
    border-radius: 14px; overflow: clip;
    background: color-mix(in srgb, var(--wa-ink) 3%, var(--wa-card));
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--wa-ink) 7%, transparent), inset 0 1px 0 color-mix(in srgb, var(--wa-ink) 4%, transparent);
  }
  a.db-set {
    position: relative; display: flex; align-items: center; gap: 14px; min-width: 0; min-height: 58px; padding: 9px 14px;
    color: var(--wa-ink); text-decoration: none;
  }
  .db-grp > * + a.db-set::before { content: ""; position: absolute; top: 0; left: 56px; right: 0; height: 1px; background: color-mix(in srgb, var(--wa-ink) 7%, transparent); }
  a.db-set:hover { background: var(--wa-hover); }
  a.db-set:focus-visible { outline: none; box-shadow: inset var(--wa-ring); }
  a.db-set.on { background: color-mix(in srgb, var(--tint) 14%, transparent); }
  a.db-set.on .db-go { color: var(--wa-ink); }
  a.db-set .db-go svg { transition: transform .18s ease; }
  a.db-set.on .db-go svg { transform: rotate(90deg); }
  /* A settings app's icon: a filled square of the row's colour. */
  .db-ic {
    flex: none; width: 28px; height: 28px; border-radius: 8px; display: grid; place-items: center;
    color: #fff; background: var(--tint);
    box-shadow: inset 0 0 0 .5px rgb(255 255 255 / .18), 0 1px 2px rgb(0 0 0 / .35);
  }
  .db-ic svg { width: 16px; height: 16px; }
  .db-t { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
  .db-t b { font-size: 14px; font-weight: 540; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .db-t small { font-size: 12px; color: var(--wa-faint); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .db-go { flex: none; display: grid; color: var(--wa-faint); }
  .db-go svg { width: 14px; height: 14px; }
  /* The open row's settings, under it in its group, tinted its colour. A
     light hue (the gold of Pairing and security) washes the ground far more
     at the same share, so it takes less. */
  .db-drw {
    padding: 12px 14px 14px; scroll-margin-top: 72px;
    --db-drw-mix: 11%;
    --db-drw-bg: color-mix(in srgb, var(--tint) var(--db-drw-mix), var(--wa-card));
    background: var(--db-drw-bg);
    box-shadow: inset 0 1px 0 color-mix(in srgb, var(--tint) 30%, transparent), inset 0 8px 14px -12px rgb(0 0 0 / .5);
    animation: db-drop .2s ease;
  }
  .db-drw[data-drw="settings-pairing"] { --db-drw-mix: 5%; }
  /* The save line (mock 4, 2026-12-19): one slim line at the top of the open
     group that stays in sight while its settings scroll, on the group's own
     ground. "Saved 28 days ago" with a green tick at the left (an amber dot
     and the count while something changed), undo, redo and ··· at the
     right, and Save only while there is something to save. The screens hand
     in the same pieces as anywhere; the line sets the bar's hooks
     (\`headBarStyles\`), which reach into an editor's own box. */
  .db-drw > .db-drw-bar {
    position: sticky; top: 0; z-index: 6; flex: none; display: flex; align-items: center; justify-content: flex-end; gap: 6px;
    min-width: 0; max-width: none; min-height: 40px; box-sizing: border-box; margin: -12px -14px 6px; padding: 4px 12px 4px 14px;
    border-radius: 0; background: var(--db-drw-bg);
    /* The drawer is a grid (pref-body), where .stack-save sits at the right
       end; the line takes the whole width instead. */
    justify-self: stretch; align-self: start; grid-column: 1 / -1; grid-row: auto;
    box-shadow: 0 1px 0 color-mix(in srgb, var(--tint) 14%, transparent);
    --wa-bar-words-push: auto;
    --wa-bar-saved-tick: inline-block;
    --wa-bar-saved-ink: var(--stack-mint, var(--wa-green));
    --wa-bar-idle-save: none;
    --wa-bar-icon-line: transparent;
    --wa-bar-icon-ground: transparent;
  }
  .db-drw > .db-drw-bar > .wa-bar.in-head { flex: 1 1 auto; min-width: 0; }
  .db-drw > .db-drw-bar .wa-head-bar { display: block; flex: 1 1 auto; min-width: 0; }
  /* The settings inside draw on the drawer's tint, not on boxes of their
     own; the room, point and voice editors have a page colour of their own. */
  .db-drw > :is(wa-rooms-editor, wa-voice-editor) { background: transparent; }
  /* Rooms and Point control start right under the save line. */
  .db-drw > wa-rooms-editor { padding-top: 6px; padding-bottom: 0; }
  /* Their own page colour, which their sticky top and foot draw with, is
     the drawer's. */
  .db-drw { --wa-bg: var(--db-drw-bg); }
  .db-drw .ws-top { background: transparent; }
  .db-drw .ws-body > section.sec { background: none; border: 0; border-radius: 0; box-shadow: none; padding: 0 2px; }
  .db-drw .ws-body > section.sec + section.sec { border-top: 1px solid color-mix(in srgb, var(--tint) 22%, transparent); margin-top: 8px; padding-top: 6px; }
  /* The save line takes no room while it has nothing to show: the settings'
     bar with only its idle Save (which the line hides), and no editor's bar
     in the box beside it. Lit's markers keep \`:empty\` from matching. */
  .db-drw > .db-drw-bar:not(:has(.wa-wr-host > *)):not(:has(.ws-bar > :not(.save:disabled:not(.dirty)))) { display: none; }
  /* The heads inside a group read like Voice's "Defaults": small, in
     sentence case, with no mark of their own. */
  .db-drw .ws-main > section.sec { position: relative; }
  .db-drw .ws-main > section.sec > .sec-h {
    height: auto; min-height: 24px; margin: 0 0 4px; padding: 0 14px; border: 0; gap: 10px;
  }
  .db-drw .ws-main > section.sec > .sec-h .swatch { display: none; }
  .db-drw .ws-main > section.sec > .sec-h .tt h4 {
    font: 600 13px/1.3 var(--wa-font); letter-spacing: 0; text-transform: none; color: var(--wa-label, var(--wa-muted));
  }
  .db-drw .ws-body .sec-b > .ws-group {
    margin: 14px 0 4px; font-size: 13px; font-weight: 600; letter-spacing: 0; text-transform: none; color: var(--wa-label, var(--wa-muted));
  }
  .db-drw .ws-body .sec-b > .ws-group:first-child, .db-drw .ws-body .sec-b > .ns-pv + .ws-group { margin-top: 2px; }
  /* Tips: a quiet word, not a pill. */
  .db-sets .db-drw.pref-body .ws-main > section.sec > .sec-h button.sec-help {
    flex: none; width: auto; height: 26px; min-height: 0; margin: 0 0 0 auto; padding: 0 2px; border: 0; border-radius: 6px;
    display: inline-flex; align-items: center; background: none; box-shadow: none; opacity: 1;
    font-size: 0; color: var(--wa-muted); cursor: pointer;
  }
  .db-sets .db-drw.pref-body .ws-main > section.sec > .sec-h button.sec-help::before { content: "Show tips"; font: 500 12px/1 var(--wa-font); }
  .db-sets .db-drw.pref-body .ws-main > section.sec > .sec-h button.sec-help.on::before { content: "Hide tips"; }
  .db-sets .db-drw.pref-body .ws-main > section.sec > .sec-h button.sec-help:hover { color: var(--wa-ink); background: none; }
  .db-sets .db-drw.pref-body .ws-main > section.sec > .sec-h button.sec-help:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  /* A head that would only say the group's name again (the only one in its
     group, or Gestures in Gestures) shows nothing but its tips, at the right
     of the first row, so it takes no line of its own. */
  .db-drw .ws-main > section.sec:is(:only-of-type, :has(> .sec-h.same)) > .sec-h :is(.swatch, .tt) { display: none; }
  .db-drw .ws-main > section.sec:is(:only-of-type, :has(> .sec-h.same)) > .sec-h {
    position: absolute; z-index: 1; top: 3px; right: 0; height: 0; min-height: 0; margin: 0; padding: 0 14px;
    align-items: flex-start; justify-content: flex-end; overflow: visible; pointer-events: none;
  }
  .db-drw .ws-main > section.sec:is(:only-of-type, :has(> .sec-h.same)) > .sec-h button.sec-help { pointer-events: auto; }
  /* The first row's help keeps clear of it. */
  .db-drw .ws-main > section.sec:is(:only-of-type, :has(> .sec-h.same)) > .sec-b > .ws-tile-row:first-child > .ws-head { padding-right: 72px; }
  /* A first row with its control at the right would sit under it: there the
     tips keep a short line of their own over the rows. */
  .db-drw .ws-main > section.sec:is(:only-of-type, :has(> .sec-h.same)):has(> .sec-b > .ws-row:not(.ws-addr-row):first-child) > .sec-h {
    position: static; height: auto; min-height: 24px; margin: -4px 0 2px; pointer-events: auto;
  }
  /* Nothing to show (no tips in the group, and no title): no room at all. */
  .db-drw .ws-main > section.sec:is(:only-of-type, :has(> .sec-h.same))[data-help="off"]:not(:has(> .sec-b .hint:not(.warn):not(.err):not(.keep):not(.value-pop .hint))) > .sec-h { display: none; }
  /* Settings that belong together sit on a soft fill, not in a box with a
     line of its own. */
  .db-drw .ws-body .fgroup:has(> * + *) { background: color-mix(in srgb, var(--wa-ink) 3.5%, transparent); box-shadow: none; border-radius: 10px; }
  @keyframes db-drop { from { opacity: 0; transform: translateY(-4px); } }
  /* A search's results, under the groups. */
  .db-open {
    margin-top: 14px; padding: 16px; border-radius: 14px; scroll-margin-top: 72px;
    background: color-mix(in srgb, var(--wa-ink) 2.5%, transparent);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--wa-ink) 7%, transparent);
  }
  @media (prefers-reduced-motion: reduce) { a.db-set .db-go svg { transition: none; } .db-drw { animation: none; } }

  /* The device's head: its name large, how it stands with a check when up
     to date, then its facts parted by thin rules. */
  .hb-detail .hb-dname h2 { font: 640 30px/1.15 var(--wa-font); letter-spacing: -.02em; }
  .hb-detail .hb-dname { gap: 6px; }
  .hb-detail .hb-dstate { gap: 8px; font-size: 13.5px; }
  .hb-detail .hb-dstate > span { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; }
  .hb-detail .hb-dstate > span b { font-weight: 560; color: var(--wa-ink); }
  .hb-dseen { color: var(--wa-muted); }
  .hb-dok {
    flex: none; width: 17px; height: 17px; border-radius: 50%; display: grid; place-items: center; align-self: center;
    color: var(--stack-mint, var(--wa-green)); background: color-mix(in srgb, var(--stack-mint, var(--wa-green)) 18%, transparent);
  }
  .hb-dok svg { width: 11px; height: 11px; }
  .hb-detail .hb-dfacts { display: flex; flex-wrap: wrap; row-gap: 2px; font-size: 12.5px; color: var(--wa-faint); }
  .hb-dfacts > span + span::before {
    content: ""; display: inline-block; width: 1px; height: 11px; margin: 0 10px; vertical-align: -1px;
    background: color-mix(in srgb, var(--wa-ink) 16%, transparent);
  }

  /* The list of devices (mock D1): each device's outline in its own color,
     its kind under its name; the picked one lit grey, not green. */
  .hb-side button.hb-row .hb-icon.hb-icon-shape {
    background: none; color: var(--c, var(--wa-muted));
    --hb-shape-fill: color-mix(in srgb, var(--c, var(--wa-muted)) 14%, transparent);
  }
  .hb-icon-shape svg.hb-shape { width: auto; height: 26px; display: block; }
  .hb-icon-shape svg.hb-shape-pad { height: 20px; }
  .hb-row-kind { font-size: 11.5px; line-height: 1.25; color: var(--wa-faint); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .hb-side button.hb-row.on:not(.hb-all) {
    background: color-mix(in srgb, var(--wa-ink) 7%, transparent);
    border-color: color-mix(in srgb, var(--wa-ink) 11%, transparent);
  }
  .hb-side button.hb-row.on:not(.hb-all) .hb-row-name { color: var(--wa-ink); }

  @container (max-width: 610px) {
    .db-stage { padding: 16px 14px 18px; border-radius: 18px; }
    .db-sets { padding: 16px 12px 14px; }
    .db-search { width: auto; flex: 1 1 100%; }
  }
`;

export const deviceColumnStyles = css`
  /* The three tabs: words on one line over a hairline, the picked one
     underlined in the main colour. */
  nav.dt-tabs { display: flex; gap: 26px; border-bottom: 1px solid var(--wa-line); overflow-x: auto; scrollbar-width: none; }
  a.dt-tab {
    position: relative; display: inline-flex; align-items: center; gap: 7px; padding: 4px 0 12px; flex: none;
    font-size: 15px; font-weight: 500; color: var(--wa-muted); text-decoration: none; white-space: nowrap;
  }
  a.dt-tab:hover { color: var(--wa-ink); }
  a.dt-tab.on { color: var(--wa-ink); font-weight: 600; }
  a.dt-tab.on::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 2px; border-radius: 2px; background: var(--wa-primary-bg); }
  a.dt-tab:focus-visible { outline: none; box-shadow: var(--wa-ring); border-radius: 6px; }
  .dt-unsaved {
    flex: none; min-width: 18px; height: 18px; padding: 0 6px; box-sizing: border-box; border-radius: 9px;
    display: grid; place-items: center; font-size: 11px; font-weight: 600;
    color: var(--wa-primary-ink); background: var(--wa-primary-bg);
  }
`;
