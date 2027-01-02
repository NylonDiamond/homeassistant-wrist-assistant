// An iPad on the wall, in its Settings (app repo
// docs/ipad_hub_plan_2027-01.md, sections 3 and 5): which of its rows this Home
// Assistant knows, and the row that picks a folder of pictures from Home
// Assistant's own media.

import { css, html, nothing, type TemplateResult } from "lit";
import type { HassLike } from "./ha-api.js";
import type { DevicePlatform } from "./device-platform.js";
import { settingTitle } from "./editors.js";
import { uiIcon } from "./ui-icons.js";
import { catalogFor, type CatalogSection, type CatalogSetting, type DeviceForm, type SettingDevice } from "./watch-settings.js";

// ── what this Home Assistant knows ───────────────────────────────────────────

const NEEDS = "wall_needs", PICTURES = "frame_pictures", SHOW = "pad_show";
let known: ReadonlySet<string> = new Set();

/** Note what an owners reply says. Called with each of them. */
export function noteWall(capabilities: readonly string[] | undefined): void {
  known = new Set((capabilities ?? []).filter((one) => one === NEEDS || one === PICTURES || one === SHOW));
}

/** The setting as this Home Assistant knows it, undefined for one it would
 * drop or that would do nothing. */
function heldHere(setting: CatalogSetting): CatalogSetting | undefined {
  switch (setting.key) {
    case "wallShowNeeds": return known.has(NEEDS) ? setting : undefined;
    case "wallFromHome": return known.has(SHOW) ? setting : undefined;
    case "wallPhotoFolder": return known.has(PICTURES) ? setting : undefined;
    case "wallPhotoEvery": return known.size > 0 ? setting : undefined;
    case "wallPhotos":
      if (known.size === 0) return undefined;
      return { ...setting, options: (setting.options ?? []).filter((o) => o.value !== "Home" || known.has(PICTURES)).map((o) => (o.value === "iPad" ? { ...o, label: "Photos picked on the iPad" } : o)) };
    default: return setting;
  }
}

/** `catalogFor`, with the iPad's rows this Home Assistant knows. */
export function settingsOf(device: SettingDevice, platform?: DevicePlatform | null, form?: DeviceForm | null): CatalogSection[] {
  const sections = catalogFor(device, undefined, platform, form);
  if (form !== "ipad") return sections;
  return sections.map((s) => (s.id === "wall" ? { ...s, settings: s.settings.map(heldHere).filter((x) => x !== undefined) } : s));
}

/** The help under "Photos behind the clock" while the iPad has its own. */
export const PICKED_ON_IPAD = "Pick them on the iPad itself: Settings, On the wall, Your photos. They stay on that iPad.";

// ── the folder ───────────────────────────────────────────────────────────────

export interface PictureFolder {
  id: string;
  name: string;
  count: number;
}

/** Home Assistant names no more than these (`MAX_FOLDERS` in frame_pictures.py). */
const MOST_FOLDERS = 200;
const PREFIX = "media-source://media_source/";

/** "Photos / 2024" of a folder that is not in the list. */
export function folderWords(id: string): string {
  const parts = id.replace(PREFIX, "").split("/").filter((part) => part !== "");
  return (parts.length > 1 ? parts.slice(1) : parts).join(" / ");
}

const pictures = (count: number) => `${count.toLocaleString("en-US")} ${count === 1 ? "photo" : "photos"}`;

/** The folders as last asked. One for the page: every iPad picks from the same. */
export class WallFolders {
  folders: PictureFolder[] | undefined;
  failed = false;
  private asking = false;

  constructor(private readonly changed: () => void) {}

  /** Asks the first time the row is drawn, and again with `anew`. */
  async ask(hass: HassLike, anew = false): Promise<void> {
    if (this.asking || (!anew && (this.folders !== undefined || this.failed))) return;
    this.asking = true;
    if (anew) this.changed();
    try {
      const reply = await hass.connection.sendMessagePromise<{ folders: PictureFolder[] }>({ type: "wrist_assistant/frame_folders", ...(anew ? { anew } : {}) });
      this.folders = reply.folders;
      this.failed = false;
    } catch {
      this.failed = true;
    }
    this.asking = false;
    this.changed();
  }

  get isAsking(): boolean {
    return this.asking;
  }

  render(hass: HassLike, setting: CatalogSetting, value: string, icon: unknown, set: (v: string) => void): TemplateResult {
    void this.ask(hass);
    const folders = this.folders ?? [];
    const isGone = value !== "" && this.folders !== undefined && !folders.some((f) => f.id === value);
    const note = this.failed ? "The folders could not be read."
      : this.folders === undefined ? "Looking for folders with photos"
      : folders.length === 0 ? "No folder in Home Assistant's media has photos yet. Put some there with Media in Home Assistant's sidebar, in a folder of their own."
      : isGone && folders.length >= MOST_FOLDERS ? "There are more folders than this list shows. The one you picked is not in it."
      : isGone ? "The folder you picked has no photos now, or is gone. The clock shows its evening sky." : undefined;
    const row = (f: PictureFolder) => {
      const depth = f.name.split(" / ").length - 1, on = f.id === value;
      return html`<button type="button" role="radio" class="wf-row ${on ? "on" : ""}" aria-checked=${on ? "true" : "false"} title=${f.name}
        aria-label=${`${f.name}, ${pictures(f.count)}`} style=${`--depth:${Math.min(depth, 4)}`} @click=${() => set(f.id)}>
        <span class="wf-ic">${uiIcon("folder")}</span><span class="wf-name">${f.name.split(" / ").at(-1)}</span>
        <span class="wf-count">${pictures(f.count)}</span><span class="wf-on">${on ? uiIcon("check") : nothing}</span></button>`;
    };
    return html`<div class="ws-row wf" data-key=${setting.key}>${icon}
      <div class="field"><div>${settingTitle(setting.label, value, String(setting.default), set, (v) => (v === "" ? "None" : folderWords(v)))}</div>
        <button type="button" class="wf-again" ?disabled=${this.asking} @click=${() => void this.ask(hass, true)}>Look again</button></div>
      <div class="hint">${setting.help ?? nothing}</div>
      <div class="wf-body">
        ${note === undefined ? nothing : html`<div class="wf-note ${this.failed || isGone ? "warn" : ""}" role="status">${note}</div>`}
        ${folders.length === 0 && !isGone ? nothing : html`<div class="wf-list" role="radiogroup" aria-label=${setting.label}>
          ${isGone ? html`<div class="wf-row gone on"><span class="wf-ic">${uiIcon("folder")}</span><span class="wf-name">${folderWords(value)}</span></div>` : nothing}
          ${folders.map(row)}</div>`}
      </div></div>`;
  }
}

export const wallSettingsStyles = css`
  .ws-row.wf > .wf-body { grid-column: 2 / -1; grid-row: 3; margin-top: 8px; min-width: 0; }
  .ws-row.wf > .field > .wf-again {
    width: auto; max-width: none; padding: 4px 10px; border: 1px solid var(--wa-line); border-radius: 999px;
    background: transparent; color: var(--wa-muted); font: inherit; font-size: 12px; cursor: pointer;
  }
  .wf-again:hover:not(:disabled) { color: var(--wa-ink); }
  .wf-again:disabled { opacity: 0.5; cursor: default; }
  .wf-note { font-size: 12.5px; line-height: 1.45; color: var(--wa-muted); padding: 2px 0 8px; }
  .wf-note.warn { color: var(--wa-ink); }
  .wf-list { max-height: 286px; overflow-y: auto; border: 1px solid var(--wa-line); border-radius: 12px; background: var(--wa-field); padding: 4px; }
  .wf-row {
    display: grid; grid-template-columns: 20px minmax(0, 1fr) auto 18px; gap: 9px; align-items: center; width: 100%; box-sizing: border-box;
    min-height: 36px; padding: 5px 8px 5px calc(8px + var(--depth, 0) * 18px); border: 0; border-radius: 9px; background: transparent;
    color: var(--wa-ink); font: inherit; font-size: 13px; text-align: left; cursor: pointer;
  }
  .wf-row:hover { background: color-mix(in srgb, var(--wa-ink) 6%, transparent); }
  .wf-row:focus-visible { outline: 2px solid var(--ws-hue, currentColor); outline-offset: -2px; }
  .wf-row.on { background: color-mix(in srgb, var(--ws-hue, #0a84ff) 16%, transparent); font-weight: 600; }
  .wf-row.gone { cursor: default; opacity: 0.6; }
  .wf-row .wf-ic, .wf-row .wf-on { display: grid; place-items: center; }
  .wf-row :is(.wf-ic, .wf-on) svg { width: 16px; height: 16px; }
  .wf-row .wf-ic { color: var(--ws-hue, currentColor); }
  .wf-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .wf-count { color: var(--wa-muted); font-size: 12px; font-weight: 400; font-variant-numeric: tabular-nums; }
`;
