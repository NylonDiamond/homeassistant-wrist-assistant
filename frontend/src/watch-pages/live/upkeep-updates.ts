// The still of the updates. The mock's drawing is in 3-music-time-home.js ("upd")
// of the second round.

import { html, nothing } from "lit";
import type { LiveEntity } from "../live-tiles.js";
import { answering, bareName } from "./around.js";
import { line, wordsWidth } from "./fit.js";
import { type LiveStill, numberOf } from "./kit.js";
import { textOf } from "./words.js";

// ── updates ──────────────────────────────────────────────────────────────

const isInstalling = (one: LiveEntity): boolean => one.attributes?.in_progress === true || numberOf(one, "in_progress") !== undefined;
/** Whether Home Assistant can install it (UpdateEntityFeature.INSTALL). */
const installs = (one: LiveEntity): boolean => ((numberOf(one, "supported_features") ?? 0) & 1) === 1;

/** As many of the names as fit, and how many more. */
export function namesThatFit(names: readonly string[], px: number, size: number): string {
  for (let k = names.length; k > 0; k--) {
    const more = names.length - k;
    const words = `${names.slice(0, k).join(", ")}${more === 0 ? "" : ` and ${more} more`}`;
    if (wordsWidth(words, size) <= px) return words;
  }
  return names[0] ?? "";
}

export const updates: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const list = t.entity !== undefined ? [t.entity] : t.role("updates");
  const there = answering(list);
  const gone = !t.sample && there.length === 0;
  // Home Assistant's own update comes before those of the devices.
  const first = (one: LiveEntity) => (/^home assistant/i.test(textOf(one, "title") ?? "") ? 0 : 1);
  const open = there.filter((one) => one.state === "on").sort((a, z) => first(a) - first(z));
  const busy = there.find(isInstalling);
  const nameOf = (one: LiveEntity) => textOf(one, "title") ?? bareName(t.nameOf(one), /\b(firmware|software)?\s*update$/i);
  const button = !w && (t.sample || (busy === undefined && open.some(installs)));
  const [side, icon, gap] = w ? [9, 20, 8] : [12, 27, 11];
  const px = b.w - side * 2 - icon - gap - (button ? 76 + gap : 0);
  const size = w ? 11.5 : 12.5;
  let title: string;
  let sub = "";
  if (t.sample) [title, sub] = ["2 updates ready", w ? "Home Assistant" : "Home Assistant, Front Door Lock"];
  else if (gone) title = "Offline";
  else if (busy !== undefined) {
    const part = numberOf(busy, "update_percentage") ?? numberOf(busy, "in_progress");
    [title, sub] = [part === undefined ? "Updating" : `Updating, ${Math.round(part)}%`, nameOf(busy)];
  } else if (open.length === 0) title = "All up to date";
  else if (open.length === 1) {
    const version = textOf(open[0], "latest_version");
    const name = nameOf(open[0]!);
    title = "1 update ready";
    sub = version !== undefined && wordsWidth(`${name} ${version}`, size) <= px ? `${name} ${version}` : name;
  } else [title, sub] = [`${open.length} updates ready`, namesThatFit(open.map(nameOf), px * 1.08, size)];
  const done = !t.sample && !gone && busy === undefined && open.length === 0;
  return {
    cls: `ar${gone ? " gone" : ""}`,
    vars: `--c:${t.face.color}`,
    body: html`<div class="pad r"><div style="color:#5aa9ff">${t.symbol(done ? "checkmark.circle.fill" : "arrow.down.circle.fill", icon)}</div><div class="col sp">${line("nm", title, px, w ? 13 : 14.5)}${sub === "" ? nothing : line("sub", sub, px, size)}</div>${button ? html`<div class="btn" style="padding:0 15px">Update</div>` : nothing}</div>`,
  };
};
