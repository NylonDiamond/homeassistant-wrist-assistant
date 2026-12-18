// A device's parts on the Devices tab (Jesse, 2026-12-18, mock A2): three
// tabs under its name (What's on it, Settings, Setup), and in Settings and
// Setup one row per group down the left, the picked group's page beside it.
// Before it the parts were a column of their own between the devices and
// the page, each row with a grey line under it, which read as one more
// list to learn.
//
// The rows are worked out here without a DOM, so the tests can read which
// device gets which part; the panel draws them with `renderDevicePageTabs`
// and `renderDeviceSetNav`.

import { css, html, nothing, type TemplateResult } from "lit";
import { BEHAVES_GROUPS, SETTINGS_GROUPS } from "./watch-settings-nav.js";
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
  rooms: { icon: "home", hue: "var(--wa-hue-pink)", sub: () => "A page for each room you are in" },
  point: { icon: "tap", hue: "var(--wa-hue-pink)", sub: () => "Point at a lamp to control it" },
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
    ? (id: string) => !iphone || SETTINGS_GROUPS.find((g) => g.id === id)?.phone === true
    : (id: string) => input.settingsGroups!.includes(id);
  const group = (id: string): DeviceColumnRow | undefined => {
    const g = SETTINGS_GROUPS.find((x) => x.id === id);
    if (g === undefined || !has(id)) return undefined;
    const n = input.settingsUnsaved?.get(id) ?? 0;
    return {
      key: `settings-${id}`, label: g.title, sub: iphone ? g.phoneSub ?? g.sub : g.sub, icon: g.icon, hue: g.color,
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
  /** Its rows, for the list at the left of Settings and Setup. */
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

/** Settings and Setup: one row per group down the left, the picked group's
 * settings beside it. Each row is its icon and its name, no line under it:
 * the group's page says what it holds (Jesse, 2026-12-18, mock A2). */
export function renderDeviceSetNav(tab: DeviceTab, href: (path: string) => string, onGo: (path: string) => void): TemplateResult {
  return html`<nav class="dt-nav" aria-label=${tab.label}>
    ${tab.rows.map((r) => html`<a class="dt-row ${r.on ? "on" : ""}" data-key=${r.key} href=${href(r.path)} aria-current=${r.on ? "page" : "false"}
        style=${`--h:${r.hue}`} @click=${goLink(r.path, onGo)}>
      <span class="dt-ic" aria-hidden="true">${uiIcon(r.icon)}</span>
      <span class="dt-name">${r.label}</span>
      ${unsavedBadge(r.unsaved ?? 0)}
    </a>`)}
  </nav>`;
}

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
  /* The groups of Settings or Setup, down the left. */
  nav.dt-nav { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  a.dt-row {
    display: flex; align-items: center; gap: 10px; min-height: 40px; padding: 6px 10px; box-sizing: border-box;
    border-radius: 11px; border: 1px solid transparent; text-decoration: none; color: var(--wa-soft, var(--wa-ink));
    font-size: 14.5px; font-weight: 500; transition: background-color .15s ease;
  }
  a.dt-row:hover { background: var(--wa-hover); color: var(--wa-ink); }
  a.dt-row.on {
    color: var(--wa-ink); font-weight: 600;
    background: color-mix(in srgb, var(--wa-primary-bg) 14%, transparent);
    border-color: color-mix(in srgb, var(--wa-primary-bg) 40%, transparent);
  }
  a.dt-row:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .dt-ic {
    width: 26px; height: 26px; flex: none; border-radius: 8px; display: grid; place-items: center;
    color: var(--h); background: color-mix(in srgb, var(--h) 14%, transparent);
  }
  .dt-ic svg.ui-icon { width: 15px; height: 15px; }
  .dt-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  @media (prefers-reduced-motion: reduce) { a.dt-row { transition: none; } }
`;
