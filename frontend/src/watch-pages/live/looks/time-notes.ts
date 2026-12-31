// The stills of a shopping list on a receipt and a hand counter. The mock's
// drawings are "ti3rec" and "ti3tally".

import { html, nothing } from "lit";
import { liveCountKey } from "../../live-answers.js";
import { type LiveStill, artId, isGone, numberOf } from "../kit.js";
import { rowsOf } from "../timer.js";
import { art } from "../words.js";
import { F, capital, drawing, givenName, nameIn, subIn } from "./time-kit.js";

// ── a list on a receipt ──────────────────────────────────────────────────

interface Line { name: string; count: number; done: boolean }
/** Words after a number that make it a weight, a time or a length and no count,
 * as in the app (LiveReceipt.swift). */
const UNITS: ReadonlySet<string> = new Set(["g", "kg", "mg", "ml", "cl", "dl", "l", "oz", "lb", "lbs", "cup", "cups", "tbsp", "tsp", "gram", "grams", "kilo", "kilos", "liter", "liters", "pound", "pounds", "ounce", "ounces", "percent", "pack", "packs", "%", "am", "pm", "min", "mins", "minute", "minutes", "h", "hr", "hrs", "hour", "hours", "day", "days", "week", "weeks", "month", "months", "year", "years", "mm", "cm", "m", "km", "inch", "inches", "mile", "miles", "people", "person"]);
const howMany = (text: string): number | undefined => (/^\d{1,3}$/.test(text) && Number(text) > 0 ? Number(text) : undefined);
/** "2 milk", "milk x2" and "milk (2)" are Milk and 2. */
export function amountIn(title: string): { name: string; count: number } {
  const words = title.trim().split(/\s+/);
  const found = (rest: readonly string[], count: number) => ({ name: capital(rest.join(" ")), count });
  if (words.length < 2) return { name: title.trim(), count: 1 };
  const first = howMany(words[0]!.replace(/x$/i, ""));
  if (first !== undefined) {
    const rest = words.slice(words[1]!.toLowerCase() === "x" && words.length > 2 ? 2 : 1);
    return UNITS.has(rest[0]!.toLowerCase()) ? { name: title.trim(), count: 1 } : found(rest, first);
  }
  const last = howMany(/^(?:x(\d+)|\((\d+)\))$/i.exec(words.at(-1)!)?.slice(1).find((one) => one !== undefined) ?? "");
  return last === undefined ? { name: title.trim(), count: 1 } : found(words.slice(0, -1), last);
}
const SHOPPING: readonly Line[] = ([["Milk", 2, false], ["Eggs", 12, true], ["Bread", 1, false], ["Coffee", 1, false], ["Lemons", 4, false]] as const).map(([name, count, done]) => ({ name, count, done }));
const BARS = [3, 1.4, 2, 1.2, 1, 2.4, 1, 1.6, 2, 1.2, 3, 1.4, 1, 1.8, 1, 2.4, 2, 1.2, 1, 1.6, 3, 1.4, 2, 1.2, 1, 2, 3, 1.2, 1, 1.6, 2.8];
const BARCODE = (() => {
  let x = 0;
  return BARS.map((v, i) => {
    const bar = i % 2 === 1 ? "" : `<path d="M${F(x)} 0h${v}v24h${-v}z" fill="#23211e"/>`;
    x += v;
    return bar;
  }).join("");
})();

export const receiptlist: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const gone = !t.sample && isGone(t.entity);
  const items = t.sample || gone || t.entity === undefined ? undefined : t.answers.items(t.entity.entity_id);
  // Until the lines are here only their number is known: words of the list's
  // kind stand for them, as on the To-do tile.
  const open = t.sample ? 4 : gone ? 0 : items !== undefined ? items.filter((one) => !one.done).length : Math.max(0, Math.round(numberOf(t.entity) ?? 0));
  const all: readonly Line[] = t.sample ? SHOPPING : items?.map((one) => ({ ...amountIn(one.name), done: one.done })) ?? rowsOf(t.entity, open).map((name) => ({ name, count: 1, done: false }));
  const shop = t.sample || /\b(shop|shopping|grocery|groceries)\b/i.test(t.name);
  const top = w ? 11 : 18;
  const space = b.h - top - (w ? 7 : 12);
  const room = Math.max(1, Math.floor((b.h - (w ? 39 : 78)) / (w ? 34 : 40)));
  const total = Math.max(all.length, open);
  const sorted = all.length > room ? [...all.filter((one) => !one.done), ...all.filter((one) => one.done)] : all;
  const shown = sorted.slice(0, total > room ? Math.max(1, room - 1) : room);
  const more = total > room && room > 1 ? total - shown.length : 0;
  const rows = Math.max(1, shown.length + (more > 0 ? 1 : 0));
  const head = w ? 28 : 40;
  const pad = w ? 8 : 14;
  const high = w ? Math.min(34, (space - pad - head - 2) / room) : 40;
  const used = pad + head + rows * high;
  // A bar code only where it stays off the torn edge.
  const bars = !w && space - used >= 31;
  const H = Math.min(space, used + (bars ? 34 : w ? 6 : 12));
  const m = w ? 9 : 14;
  const W = b.w - m * 2;
  const k = Math.round(W / (w ? 6 : 8));
  const torn = Array.from({ length: k + 1 }, (_, i) => `${F(((k - i) * W) / k)}px ${F(i % 2 ? H - 5 : H)}px`).join(",");
  const size = w ? 12 : 14;
  const px = W - (w ? 16 : 24);
  // Every letter of this type is as wide as the next.
  const line = (words: string, space_: number) => {
    const parts = words.split(/\s+/);
    while (parts.length > 1 && parts.join(" ").length * 0.61 * size * 0.72 > space_) parts.pop();
    const fit = Math.min(size, space_ / (parts.join(" ").length * 0.61));
    return html`<span class="sp" style=${fit < size ? `font-size:${F(fit)}px` : ""}>${parts.join(" ")}</span>`;
  };
  const title = gone || total === 0 ? t.name : open === 0 ? "All done" : shop && !w ? `${open} to buy` : `${open} left`;
  const row = (inside: unknown, cls = "", style = "") => html`<div class=${`rw${cls}`} style=${`height:${F(high)}px;${style}`}>${inside}</div>`;
  return {
    cls: gone ? "gone" : "",
    body: html`<div class="pp" style=${`left:${m}px;width:${F(W)}px;top:${top}px;height:${F(H)}px;padding:${pad}px ${w ? 8 : 12}px 0;clip-path:polygon(0 0,100% 0,${torn})`}><div class="rw" style=${`height:${head}px;border-bottom:2px solid #23211e`}>${line(title, px - (gone ? 0 : w ? 17 : 23))}${gone ? nothing : t.symbol("plus", w ? 13 : 16)}</div>${gone ? row("Offline", "", "color:#23211ea0") : total === 0 ? row(line(shop ? "Nothing to buy" : "Nothing here", px), "", "color:#23211ea0")
      : shown.map((one) => row(html`${line(one.name, px - (one.count > 1 ? 30 : 0))}${one.count > 1 ? html`<span>x${one.count}</span>` : nothing}${one.done ? html`<u></u>` : nothing}`, one.done ? " x" : ""))}${more > 0 ? row(line(`${more} more`, px), "", "color:#23211ea0") : nothing}${bars ? art(`<svg class="bc" width="100%" height="15" viewBox="0 0 54.400 24" preserveAspectRatio="none">${BARCODE}</svg>`) : nothing}</div><div class="slot"></div>`,
  };
};

// ── a hand counter ───────────────────────────────────────────────────────

export const handtally: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const gone = t.entity !== undefined && isGone(t.entity);
  const every = t.option("every");
  // The tile's own count is kept by the integration. Until it says it the wheels
  // are empty, and never show a number of nobody.
  const n = t.sample ? 638 : t.entity !== undefined ? numberOf(t.entity) : t.answers.mark(liveCountKey(givenName(t) ?? t.face.name, every === "week" || every === "never" ? every : "day"))?.n;
  const name = t.entity === undefined ? givenName(t) ?? (t.sample ? (w || b.rows < 6 ? "Coffee" : "Cups of coffee") : t.name) : t.name;
  const low = !w && b.rows < 6;
  const u = w ? 0.62 : 1;
  const cx = b.w / 2;
  const cy = w ? 48 : low ? b.h * 0.365 : 80;
  const R = 54 * u;
  const whole = n === undefined ? undefined : Math.round(n);
  const wheels = whole === undefined ? ["", "", "", ""] : whole < 0 ? ["\u2212", ...String(-whole).padStart(3, "0")] : [...String(whole).padStart(4, "0")];
  const cw = (w ? 48 : low ? 84 : 76) / wheels.length;
  const ch = w ? 22 : 34;
  const wide = cw * wheels.length + 2 * wheels.length + 4;
  const id = artId("tally");
  const steel = low ? nothing : drawing(b, `<defs><linearGradient id="${id}a" x2="1" y2="1"><stop stop-color="#fbfcfd"/><stop offset=".3" stop-color="#b4bac3"/><stop offset=".5" stop-color="#eef1f4"/><stop offset=".75" stop-color="#868d98"/><stop offset="1" stop-color="#c3c8cf"/></linearGradient><linearGradient id="${id}b" x2="0" y2="1"><stop stop-color="#d7dbe0"/><stop offset=".5" stop-color="#a4abb5"/><stop offset="1" stop-color="#777e89"/></linearGradient><linearGradient id="${id}c"><stop stop-color="#70767f"/><stop offset=".4" stop-color="#f4f6f8"/><stop offset="1" stop-color="#6a7079"/></linearGradient></defs>
  <ellipse cx="${F(cx)}" cy="${F(cy + R - u)}" rx="${42 * u}" ry="${6 * u}" fill="#0007"/><rect x="${F(cx - 6 * u)}" y="${F(cy - R - 9 * u)}" width="${12 * u}" height="${16 * u}" fill="url(#${id}c)"/><rect x="${F(cx - 19 * u)}" y="${F(cy - R - 14 * u)}" width="${38 * u}" height="${9 * u}" rx="${4.5 * u}" fill="url(#${id}c)"/>
  <rect x="${F(cx + R - 3 * u)}" y="${F(cy - 9 * u)}" width="${13 * u}" height="${18 * u}" rx="${3 * u}" fill="url(#${id}b)"/>${[0, 1, 2, 3].map((i) => `<path d="M${F(cx + R + u)} ${F(cy + (-6 + i * 4) * u)}h${8 * u}" stroke="#4d535c" stroke-width="${1.2 * u}"/>`).join("")}
  <circle cx="${F(cx)}" cy="${F(cy)}" r="${F(R)}" fill="url(#${id}a)"/><circle cx="${F(cx)}" cy="${F(cy)}" r="${F(R - 5 * u)}" fill="url(#${id}b)" stroke="#ffffffb0" stroke-width=".8"/><path d="M${F(cx - R + 14 * u)} ${F(cy - 19 * u)}A${44 * u} ${44 * u} 0 0 1 ${F(cx + 16 * u)} ${F(cy - 43 * u)}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="${5 * u}" stroke-linecap="round"/>`);
  const px = b.w - (w ? 14 : 18);
  const most = numberOf(t.entity, "maximum");
  const sub = gone ? "Offline" : n !== undefined && most !== undefined && n >= most ? "Full" : "Tap for one more";
  const digit = F(Math.min(w ? 15 : 25, cw * 1.25));
  return {
    cls: gone ? "gone" : "",
    body: html`${steel}<div class="wn" style=${`left:${F(cx - wide / 2)}px;top:${F(cy - ch / 2 - 3)}px`}>${wheels.map((one) => html`<div class="wh" style=${`width:${F(cw)}px;height:${ch}px;line-height:${ch}px;font-size:${digit}px`}>${one}</div>`)}</div><div class="pad" style=${`text-align:center;padding-left:${w ? 7 : 9}px;padding-right:${w ? 7 : 9}px`}><div class="end">${w || low ? nameIn(b, gone ? "Offline" : name, px) : html`${nameIn(b, name, px)}${subIn(b, sub, px)}`}</div></div>`,
  };
};

export const NOTE_STYLES = `
.root .k-receiptlist{background:linear-gradient(#3a3c43,#232428)}.k-receiptlist .slot{position:absolute;left:0;right:0;top:0;height:24px;background:linear-gradient(#4a4d55,#2b2d32);z-index:2;box-shadow:0 3px 5px #0009}.k-receiptlist .slot:after{content:"";position:absolute;left:9px;right:9px;bottom:5px;height:5px;border-radius:3px;background:#08090a}
.wx .k-receiptlist .slot{height:15px}.wx .k-receiptlist .slot:after{bottom:3px;height:4px;left:5px;right:5px}.k-receiptlist .pp{position:absolute;background:linear-gradient(#b9b4a8,#f7f4ec 14px,#f7f4ec 80%,#eae5d8);color:#23211e;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;display:flex;flex-direction:column;overflow:hidden}
.k-receiptlist .rw{display:flex;align-items:center;gap:7px;font-size:14px;font-weight:600;border-bottom:1px dashed #23211e30;flex:none;overflow:hidden;position:relative;white-space:nowrap}.wx .k-receiptlist .rw{font-size:12px;gap:4px}.k-receiptlist .rw u{position:absolute;left:0;right:0;top:50%;height:2px;background:#d1432c;border-radius:1px;transform:rotate(-1.2deg)}.k-receiptlist .rw.x{color:#23211e70}.k-receiptlist .bc{margin-top:9px;flex:none}
.k-handtally .wn{position:absolute;display:flex;gap:2px;border-radius:8px;padding:3px;background:#0a0b0c;box-shadow:0 0 0 2px #5a5e66,0 1px 0 3px #ffffff80,inset 0 0 6px #000}.k-handtally .wh{overflow:hidden;position:relative;border-radius:4px;background:#f3efe4;text-align:center;color:#17181a;font-weight:700}.k-handtally .wh:after{content:"";position:absolute;inset:0;background:linear-gradient(#000000b0,transparent 30%,transparent 68%,#000000a0)}`;
