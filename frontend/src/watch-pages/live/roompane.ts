// The still of the room pane, a face only an iPad page has (`pad-faces.json`):
// the room picked on the live map with its own tiles. Which room that is, each
// iPad knows for itself, so the picture is of the room the tile starts with,
// with a plate for each tile the app puts there (`PadRoomPane.swift`).

import { html } from "lit";
import type { LiveEntity } from "../live-tiles.js";
import { type LiveFamily, type LiveStill, isGone } from "./kit.js";

interface Plate {
  icon: string;
  name: string;
  on: boolean;
  wide?: boolean;
}

/** What stands in a room, in the app's order, and its symbol. */
const KINDS: readonly { domain: string; icon: string; most: number; on: readonly string[]; wide?: true }[] = [
  { domain: "light", icon: "lightbulb.fill", most: 2, on: ["on"] },
  { domain: "cover", icon: "blinds.vertical.closed", most: 1, on: [] },
  { domain: "climate", icon: "thermometer.medium", most: 1, on: [] },
  { domain: "fan", icon: "fan.fill", most: 1, on: ["on"] },
  { domain: "media_player", icon: "hifispeaker.fill", most: 1, on: ["playing", "on"], wide: true },
  { domain: "lock", icon: "lock.fill", most: 1, on: [] },
  { domain: "switch", icon: "powerplug.fill", most: 2, on: ["on"] },
];

const SAMPLE: readonly Plate[] = [
  { icon: "lightbulb.fill", name: "Lamp", on: true }, { icon: "lightbulb.fill", name: "Ceiling", on: false },
  { icon: "blinds.vertical.closed", name: "Blinds", on: false }, { icon: "fan.fill", name: "Fan", on: false },
];

/** The plates in rows of two, one alone over the whole row. */
export function paneRows(plates: readonly Plate[]): Plate[][] {
  const rows: Plate[][] = [], small = plates.filter((one) => one.wide !== true);
  for (let i = 0; i < small.length; i += 2) rows.push(small.slice(i, i + 2));
  return [...rows, ...plates.filter((one) => one.wide === true).map((one) => [one])];
}

const roompane: LiveStill = (t) => {
  const area = t.option("area"), room = typeof area === "string" && area !== "" ? t.areaName(area) : undefined;
  const plates: Plate[] = t.sample || room === undefined ? (t.sample ? [...SAMPLE] : []) : KINDS.flatMap((kind) => t.every(kind.domain)
    .filter((one: LiveEntity) => !isGone(one) && t.roomOf(one) === room).slice(0, kind.most)
    .map((one) => ({ icon: kind.icon, name: t.nameOf(one), on: kind.on.includes(one.state ?? ""), ...(kind.wide ? { wide: true } : {}) })));
  // Every row at least as high as a symbol over a name.
  const rows = paneRows(plates).slice(0, Math.max(1, Math.floor((t.box.h - 60) / 66)));
  const line = t.sample || plates.length > 0 ? "The room you pick on the map" : room === undefined ? "Pick a room for it to start with" : "Nothing in this room yet";
  return {
    body: html`<div class="pad"><div class="nm ink">${room ?? t.name}</div><div class="sub ink2">${line}</div>
      <div class="rp">${rows.map((row) => html`<div>${row.map((one) => html`<span class=${one.on ? "on" : ""}>${t.symbol(one.icon, 20)}<b class="nm">${one.name}</b></span>`)}</div>`)}</div></div>`,
  };
};

export const roompaneFamily: LiveFamily = {
  stills: { roompane },
  styles: `.k-roompane .rp{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px;margin-top:10px}
.k-roompane .rp>div{flex:1;min-height:0;display:flex;gap:8px}
.k-roompane .rp span{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:space-between;align-items:flex-start;padding:10px;border-radius:14px;background:color-mix(in srgb,currentColor 10%,transparent);overflow:hidden}
.k-roompane .rp span.on{background:#e8963c;color:#fff}
.k-roompane .rp b{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}`,
};
