// Each server as a column that is as high as it is busy, its percent large over
// it. The app's is LiveServerLoad.swift.

import { html, nothing } from "lit";
import { type LiveStill, asStrip } from "../kit.js";
import { called, f } from "./machines-kit.js";
import { type Server, serversOf } from "./power-water.js";
import { CALM, digitsHigh, ground, number, run, words } from "../deep.js";

const GOOD = ["#5b95ff", "#2b4fb8"] as const,
  WARM = ["#ffa14a", "#c24a17"] as const;
const colors = (one: Server) => (one.hot ? WARM : GOOD);

/** "All running", "1 off", "Nova is warm". */
export function rackLine(all: readonly Server[]): { words: string; fine: boolean } {
  const off = all.filter((one) => !one.on),
    hot = all.filter((one) => one.on && one.hot);
  if (all.length > 0 && off.length === all.length) return { words: "No answer", fine: false };
  if (hot.length > 0) return { words: hot.length === 1 ? `${hot[0]!.brief} is warm` : `${hot.length} warm`, fine: false };
  return off.length > 0 ? { words: `${off.length} off`, fine: false } : { words: "All running", fine: true };
}

/** How many it has room for, and whether as rows. */
export function rackRoom(b: { w: number; h: number; watch: boolean; low: boolean }): { rows: boolean; head: boolean; most: number } {
  const rows = b.low || b.w < (b.watch ? 150 : 250);
  return { rows, head: !rows && b.h >= (b.watch ? 100 : 200), most: Math.max(1, Math.floor(rows ? b.h / (b.watch ? 24 : 38) : b.w / (b.watch ? 48 : 82))) };
}

export const serverload: LiveStill = (own) => {
  const t = asStrip(own),
    b = t.box,
    { w: W, h: H, watch: w } = b,
    plan = rackRoom(b),
    list = serversOf(t, plan.most).slice(0, plan.most),
    all = serversOf(t, 99),
    title = called(t, "Servers"),
    pad = w ? 10 : 16;
  if (list.length === 0) return { body: html`${ground(CALM)}${words(title, w ? 13 : 14.5, pad, pad, W - pad * 2)}${words("No servers", w ? 11.5 : 12.5, pad, pad + (w ? 17 : 20), W - pad * 2, "opacity:.7")}` };
  const base = ground(["#1d2554", "#10142f"]),
    load = (one: Server) => (one.on ? String(Math.round(one.load)) : "Off");
  if (plan.rows) {
    const gap = w ? 2 : 3,
      high = (H - gap * (list.length - 1)) / list.length;
    return {
      body: html`${base}${list.map(
        (one, i) => html`<div class="wkc" style=${`left:0;top:${f(i * (high + gap))}px;width:${f(W)}px;height:${f(high)}px`}>
          <div class="wkg" style="background:#ffffff0f"></div>
          ${one.on ? run({ w: W, h: high }, one.load / 100, [colors(one)[1], colors(one)[0]]) : nothing}
          <div class="wkr" style=${`padding:0 ${w ? 9 : 14}px;gap:6px`}><div class="nm sp" style=${one.on ? "" : "opacity:.66"}>${one.brief}</div><div class="wkv" style=${`font-size:${w ? 15 : 22}px`}>${load(one)}${one.on ? html`<small>%</small>` : nothing}</div></div>
        </div>`,
      )}`,
    };
  }
  const gap = w ? 2 : 4,
    wide = (W - gap * (list.length - 1)) / list.length,
    head = plan.head ? (w ? 27 : 44) : 0,
    // Beside a warm one the others say nothing more, but on a large tile.
    full = plan.head && !w,
    heat = list.some((one) => one.heat !== undefined && (full || one.hot)),
    line = rackLine(all),
    name = w ? 12 : 15,
    leftOf = (i: number) => (i === 0 ? pad : w ? 5 : 10),
    // One size for all, so they are compared at a glance.
    big = Math.min(w ? (head > 0 ? 32 : 28) : head > 0 ? 54 : 44, ...list.map((one, i) => (wide - leftOf(i) - 3) / (load(one).length * 0.6 + (one.on ? 0.44 : 0))));
  return {
    body: html`${base}${list.map((one, i) => {
      const said = load(one),
        left = leftOf(i),
        top = head > 0 ? head : pad * 0.8,
        at = top + name * 1.2 + (w ? 5 : 8),
        warm = at + digitsHigh(big) + (w ? 4 : 8),
        room = Math.max(0, H - warm - (heat ? name * 1.2 + (w ? 3 : 8) : 0)),
        c = colors(one);
      return html`<div class="wkc" style=${`left:${f(i * (wide + gap))}px;top:0;width:${f(wide)}px;height:${f(H)}px`}>
        <div class="wkg" style=${`top:auto;height:${f(room)}px;background:#ffffff0f`}></div>
        ${one.on ? html`<div class="wkg" style=${`top:auto;height:${f(Math.max(3, (room * one.load) / 100))}px;background:linear-gradient(${c[0]},${c[1]})`}></div>` : nothing}
        ${words(one.brief, name, left, top, wide - left - 2, one.on ? "" : "opacity:.66")}${number(said, one.on ? "%" : "", big, at, left)}
        ${one.heat === undefined || !(full || one.hot) ? nothing : words(`${Math.round(one.heat)}°`, name, left, warm, wide - left, one.hot ? "color:#ffc07a" : "opacity:.86")}
      </div>`;
    })}
    ${plan.head ? html`${words(title, w ? 13 : 17, pad, pad - 1, W * 0.5)}${words(line.words, w ? 12 : 15, pad, pad - (w ? 0.5 : 0), W * 0.45, `color:${line.fine ? "#7df0c4" : "#ffc07a"}`, true)}` : nothing}`,
  };
};
