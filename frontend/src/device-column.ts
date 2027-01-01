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

/** The device's page (mocks A5 and A6, 2026-12-19), the whole width: Pages
 * first and largest on a lit stage, then Settings as grouped lists, then the
 * complications or widgets, then Status pages and Menus, each a card of
 * pictures. */
export const deviceBoardStyles = css`
  .db { display: flex; flex-direction: column; gap: 18px; min-width: 0; }

  .db-sets { padding: 18px 20px 20px; }
  .db-sets > .ws-note { margin: 8px 0 4px; }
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
  @media (prefers-reduced-motion: reduce) { .db-drw { animation: none; } }

  @container (max-width: 610px) {
    .db-sets { padding: 16px 12px 14px; }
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
