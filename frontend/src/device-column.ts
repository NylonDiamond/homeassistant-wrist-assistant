// The column a device opens on the Devices tab: the device large at its top,
// then its Overview (everything it shows: pages, status pages, menus and
// complications, in one place), then its Device settings and its Setup, each
// row with a short line under it. A pick shows that part at the right, and
// the picked row runs into it (Jesse, 2026-12-17: rows for Pages, Status
// pages, Menus and Complications only split the Overview up). Before it the device's own screens sat behind a row of small
// tabs under its name, and Settings was one word there with its eight groups
// one more step away (panel review, 2026-12-17).
//
// The rows are worked out here without a DOM, so the tests can read which
// device gets which part; the panel draws them with `renderDeviceColumn`.

import { css, html, nothing, unsafeCSS, type TemplateResult } from "lit";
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

export interface DeviceColumnView {
  sections: readonly DeviceColumnSection[];
  /** The device at the column's top: its picture, its name and how it stands. */
  hero: unknown;
  /** A row's address as a link, for a middle click or a new tab. */
  href: (path: string) => string;
  /** A plain click on a row. */
  onGo: (path: string) => void;
  /** The device's name, for the list's label. */
  name: string;
  /** Back to the list of devices: drawn always, shown only on a narrow page,
   * where the list and the column take turns. */
  onBack: () => void;
}

const isPlain = (e: MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

export function renderDeviceColumn(view: DeviceColumnView): TemplateResult {
  const go = (r: DeviceColumnRow) => (e: MouseEvent) => {
    if (!isPlain(e)) return;
    e.preventDefault();
    // A lit row still moves: Overview is lit on the device's bare address,
    // which on a narrow page shows the column alone, not the Overview.
    view.onGo(r.path);
  };
  return html`<nav class="dc" aria-label=${`${view.name}: its parts`}>
    <button type="button" class="ghost dc-back" @click=${() => view.onBack()}>${uiIcon("left")}<span>Devices</span></button>
    <div class="dc-hero">${view.hero}</div>
    <div class="dc-list">
      ${view.sections.map((s) => html`<section class="dc-sec" aria-label=${s.title ?? "Overview"}>
        ${s.title === undefined ? nothing : html`<h3 class="dc-h">${s.title}</h3>`}
        ${s.rows.map((r) => html`<a class="dc-row ${r.on ? "on" : ""}" data-key=${r.key} href=${view.href(r.path)} aria-current=${r.on ? "page" : "false"}
            style=${`--h:${r.hue}`} @click=${go(r)}>
          <span class="dc-ic" aria-hidden="true">${uiIcon(r.icon)}</span>
          <span class="dc-t"><b>${r.label}</b><small>${r.sub}</small></span>
          ${r.unsaved === undefined ? nothing : html`<span class="dc-unsaved" title=${`${r.unsaved} unsaved ${r.unsaved === 1 ? "change" : "changes"}`}>${r.unsaved}</span>`}
          ${r.count === undefined || r.unsaved !== undefined ? nothing : html`<span class="dc-n">${r.count}</span>`}
        </a>`)}
      </section>`)}
    </div>
  </nav>`;
}

/** The radius of a picked row's corners where it meets the next pane. */
const JOIN = 12;

/**
 * A picked row runs into the pane at its right, in that pane's colour
 * (`--join`), so the eye follows it over: square at its right end, flush
 * with its pane's edge, with two inside corners curving into the edge above
 * and below it. Each corner is a circle whose ring of shadow fills the
 * square round it, clipped to the quarter at the edge. Shared by the
 * device list's rows (home.ts) and the column's.
 */
export const joinedRowCss = (row: string) => css`
  ${unsafeCSS(row)}.on { position: relative; z-index: 1; border-radius: ${JOIN}px 0 0 ${JOIN}px; background: var(--join); border-color: transparent; box-shadow: none; }
  ${unsafeCSS(row)}.on::before, ${unsafeCSS(row)}.on::after {
    content: ""; position: absolute; right: 0; width: ${JOIN * 2}px; height: ${JOIN * 2}px; border-radius: 50%;
    box-shadow: 0 0 0 ${JOIN}px var(--join); pointer-events: none;
  }
  ${unsafeCSS(row)}.on::before { bottom: 100%; clip-path: inset(${JOIN}px 0 0 ${JOIN}px); }
  ${unsafeCSS(row)}.on::after { top: 100%; clip-path: inset(0 0 ${JOIN}px ${JOIN}px); }
`;

export const deviceColumnStyles = [joinedRowCss("a.dc-row"), joinedRowCss(".hb.has-col button.hb-row"), css`
  .dc { display: flex; flex-direction: column; min-height: 0; height: 100%; }
  button.dc-back { display: none; align-self: flex-start; margin: 12px 0 0 10px; gap: 4px; align-items: center; }
  .dc-hero { flex: none; padding: 22px 16px 14px 20px; }
  .dc-list {
    flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin;
    padding: 2px 0 28px 10px; display: flex; flex-direction: column; gap: 6px;
  }
  .dc-sec { display: flex; flex-direction: column; gap: 1px; }
  .dc-h { margin: 12px 10px 4px; font-size: 12.5px; font-weight: 600; color: var(--wa-muted); letter-spacing: 0; text-transform: none; }
  a.dc-row {
    --join: var(--wa-bg);
    display: flex; align-items: center; gap: 11px; min-height: 46px; padding: 5px 10px; margin-right: 10px; box-sizing: border-box;
    border-radius: 12px; text-decoration: none; color: var(--wa-ink); border: 1px solid transparent;
    transition: background-color .15s ease;
  }
  a.dc-row:hover { background: var(--wa-hover); }
  a.dc-row:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  /* Picked, it reaches the column's edge and runs into the page beside it. */
  a.dc-row.on { margin-right: 0; padding-right: 20px; }
  .dc-ic {
    width: 28px; height: 28px; flex: none; border-radius: 8px; display: grid; place-items: center;
    color: var(--h); background: color-mix(in srgb, var(--h) 14%, transparent);
  }
  .dc-ic svg.ui-icon { width: 15px; height: 15px; }
  .dc-t { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
  .dc-t b { font-size: 14px; font-weight: 500; line-height: 1.25; }
  a.dc-row.on .dc-t b { font-weight: 600; }
  .dc-t small { font-size: 12px; line-height: 1.3; color: var(--wa-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .dc-n { flex: none; font-size: 12px; color: var(--wa-faint); font-variant-numeric: tabular-nums; }
  .dc-unsaved {
    flex: none; min-width: 18px; height: 18px; padding: 0 6px; box-sizing: border-box; border-radius: 9px;
    display: grid; place-items: center; font-size: 11px; font-weight: 600;
    color: var(--wa-primary-ink); background: var(--wa-primary-bg);
  }
`];
