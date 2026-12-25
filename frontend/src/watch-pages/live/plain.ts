// A face without a drawing of its own yet: its symbol in a round well, its
// name, and what it says now, in the kit's look. Every tile stands on it until
// its family draws it.

import { html, nothing } from "lit";
import { humanize } from "../model.js";
import { type LiveDraw, type LiveStill, isGone, numberOf, valueWords } from "./kit.js";
import type { LiveEntity } from "../live-tiles.js";

/** An entity's state in a few words: "21.4 °C", "Open". */
export function stateWords(entity: LiveEntity | undefined): { value: string; unit: string; number: boolean } | undefined {
  if (entity?.state === undefined) return undefined;
  if (entity.state === "unavailable") return { value: "Unavailable", unit: "", number: false };
  if (entity.state === "unknown" || entity.state === "") return { value: "Unknown", unit: "", number: false };
  const n = numberOf(entity);
  const unit = entity.attributes?.unit_of_measurement;
  if (n !== undefined) return { value: String(Math.round(n * 10) / 10), unit: typeof unit === "string" ? unit.trim() : "", number: true };
  return { value: humanize(entity.state), unit: "", number: false };
}

/** The line under the name: the state, or for a tile with no entity how many
 * things it is with. */
function lineOf(t: LiveDraw): string {
  const words = stateWords(t.entity);
  if (words !== undefined) return words.number ? "" : words.value;
  const count = new Set(t.face.with.flatMap((role) => t.role(role.role)).map((entity) => entity.entity_id)).size;
  return count === 0 ? "" : count === 1 ? "1 device" : `${count} devices`;
}

export const plainStill: LiveStill = (t) => {
  const { box } = t;
  const words = stateWords(t.entity);
  const value = words?.number === true ? html`<div class="val">${valueWords(words.value, words.unit)}</div>` : nothing;
  const line = lineOf(t);
  const on = t.entity === undefined || !(["off", "closed", "locked", "idle", "not_home", "standby", "docked"].includes(t.entity.state ?? "") || isGone(t.entity));
  // Two lines and a symbol need 80 points on a watch: under it the symbol is
  // smaller.
  const tight = box.watch && !box.low && box.h < 80;
  const well = html`<div class=${`well${on ? " on" : ""}`} style=${tight ? "width:24px;height:24px" : ""}>${t.symbol(t.icon, tight ? 13 : box.watch ? 16 : 20)}</div>`;
  const text = html`<div class="col sp"><div class="nm">${t.name}</div>${line === "" ? nothing : html`<div class="sub">${line}</div>`}</div>`;
  const body = box.low
    ? html`<div class="pad r">${box.w < (box.watch ? 60 : 98) ? nothing : well}${text}${value}</div>`
    : box.w < (box.watch ? 130 : 170)
      ? html`<div class="pad">${box.watch && box.h < 80 && words?.number === true ? nothing : well}<div class="end">${value}${text}</div></div>`
      : html`<div class="pad"><div class="row" style="justify-content:space-between;align-items:flex-start">${well}${value}</div><div class="end">${text}</div></div>`;
  return { body, cls: `k-plain${isGone(t.entity) && t.entity !== undefined ? " gone" : ""}`, vars: `--c:${t.face.color}` };
};

/** A tile whose drawing, or whose style, is still on its way: only its symbol
 * and its name. */
export const quietStill: LiveStill = (t) => {
  const { box } = t;
  const tight = box.watch && !box.low && box.h < 80;
  const well = html`<div class="well" style=${tight ? "width:24px;height:24px" : ""}>${t.symbol(t.icon, tight ? 13 : box.watch ? 16 : 20)}</div>`;
  const body = box.low
    ? html`<div class="pad r">${box.w < (box.watch ? 60 : 98) ? nothing : well}<div class="nm sp">${t.name}</div></div>`
    : html`<div class="pad">${well}<div class="nm end">${t.name}</div></div>`;
  return { body, cls: "k-plain k-quiet", vars: `--c:${t.face.color}` };
};
