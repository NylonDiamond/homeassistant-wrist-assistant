// A tile's settings show one tab, and one part of the look, at a time. A test
// that reads a setting wants them all: this draws each part in turn, with every
// fold open, one after the other in one template.
import { html, type TemplateResult } from "lit";

import type { TileSettingsHost } from "../src/watch-pages/editor-host.js";
import { type TileSettingsExtras, renderTileInspector } from "../src/watch-pages/tile-settings.js";

export const PANES = ["what", "design", "options", "color", "icon", "name", "value", "layout", "tap", "shows", "hold", "phone"] as const;
export const PANE_FOLDS = ["back", "icon", "name", "value", "hold"] as const;

/** The tab a tile's settings open on (`tile-panes.ts`). */
export function openPane(uiState: Map<string, unknown>, id: (typeof PANES)[number]): void {
  uiState.set("pane:at", id);
}

export function openFolds(uiState: Map<string, unknown>): void {
  for (const id of PANE_FOLDS) uiState.set(`pane:fold:${id}`, true);
}

/** `draw` once for each part that exists, each drawn once. */
export function everyDrawn(uiState: Map<string, unknown>, draw: () => unknown): TemplateResult {
  const seen = new Set<string>();
  openFolds(uiState);
  return html`${PANES.flatMap((id) => {
    openPane(uiState, id);
    const drawn = draw();
    // A part this tile has not opens the first, or stands in the same tab.
    const at = parts(drawn).filter((p) => !seen.has(p));
    for (const p of at) seen.add(p);
    return at.length === 0 ? [] : [drawn];
  })}`;
}

export const everyPane = (host: TileSettingsHost, extras?: TileSettingsExtras): TemplateResult => everyDrawn(host.uiState, () => renderTileInspector(host, extras));

/** The parts drawn open: each is a `tp-block` section named by `data-p`. */
function parts(node: unknown, out: string[] = []): string[] {
  if (Array.isArray(node)) for (const one of node) parts(one, out);
  else if (typeof node === "object" && node !== null && "strings" in node && "values" in node) {
    const { strings, values } = node as { strings: readonly string[]; values: readonly unknown[] };
    values.forEach((value, i) => {
      if (/class="tp-block[^"]*" data-p=$/.test(strings[i]!)) out.push(String(value));
      parts(value, out);
    });
    if (/class="tp-block[^"]*" data-p="hold"/.test(strings.join(""))) out.push("hold");
  }
  return out;
}
