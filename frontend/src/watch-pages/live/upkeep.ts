// The stills of the Wi-Fi for guests, the internet and the batteries; updates
// and the nursery are in `upkeep-nursery.ts`. The mocks' drawings are in
// 3-music-time-home.js of the second round ("wifiqr", "net", "batt").

import { html, nothing } from "lit";
import type { LiveEntity } from "../live-tiles.js";
import { answering, bareName } from "./around.js";
import { firstFit, line, sizeFor, wordsWidth } from "./fit.js";
import { type LiveDraw, type LiveFamily, type LiveStill, clamp, isGone, numberOf } from "./kit.js";
import { NURSERY_STYLES, nursery, updates } from "./upkeep-nursery.js";
import { art, digits, plainName, sinceWords } from "./words.js";

// ── Wi-Fi for guests ─────────────────────────────────────────────────────

/** A picture of a code, always the same: it holds no network and no password,
 * and no camera reads it. The real one is made on the phone and the watch. */
const CODE = ((): string => {
  const size = 21;
  const corners = [[0, 0], [14, 0], [0, 14]] as const;
  const on = (x: number, y: number): boolean => {
    for (const [a, c] of corners) {
      if (x >= a && x < a + 7 && y >= c && y < c + 7) return x === a || x === a + 6 || y === c || y === c + 6 || (x > a + 1 && x < a + 5 && y > c + 1 && y < c + 5);
      if (x >= a - 1 && x <= a + 7 && y >= c - 1 && y <= c + 7) return false;
    }
    return (x * 7 + y * 13 + x * y * 3 + (x ^ y) * 5) % 11 < 5;
  };
  let path = "";
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (on(x, y)) path += `M${x} ${y}h1.03v1.03h-1.03z`;
  return `<svg viewBox="0 0 ${size} ${size}" width="100%" height="100%" style="display:block" aria-hidden="true"><path d="${path}" fill="#15171b"/></svg>`;
})();

const guestwifi: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const code = t.entity?.entity_id.startsWith("image.") === true ? t.entity : t.role("code")[0];
  const network = t.option("network");
  const set = t.sample || code !== undefined || (typeof network === "string" && network.trim() !== "");
  // A picture of the code that is gone leaves nothing to show, unless the
  // network stands on the tile too.
  const gone = !t.sample && isGone(code) && code !== undefined && !(typeof network === "string" && network.trim() !== "");
  const name = t.own ?? "Guest Wi-Fi";
  const px = b.w - (w ? 16 : 28);
  const small = w && b.w < 130;
  const ask = small && !set;
  const d = Math.max(20, Math.floor(Math.min(px, b.h - (w ? (ask ? 48 : 32) : 68))));
  return {
    cls: `ar${gone ? " gone" : ""}`,
    vars: `--c:${t.face.color}`,
    body: html`<div class="pad" style=${`padding:${w ? 8 : 14}px`}><div class=${`qr${set ? "" : " no"}`} style=${`width:${d}px;height:${d}px`}>${set ? art(CODE) : t.symbol("wifi", d * 0.42)}</div>
      <div class="end" style="text-align:center">${ask ? html`<div class="nm wrap" style="font-size:12px">Add your guest Wi-Fi</div>` : w ? line("nm", gone ? "Offline" : !set ? "Add your guest Wi-Fi" : small ? "Wi-Fi" : name, px, 13) : html`${line("nm", name, px, 14.5)}${line("sub", gone ? "Offline" : set ? "Point a camera at it" : "Add your guest Wi-Fi", px, 12.5)}`}</div></div>`,
  };
};

// ── internet ─────────────────────────────────────────────────────────────

/** Bits a second in one of a sensor's unit; upper case B is bytes. */
const PREFIX: Readonly<Record<string, number>> = { "": 1, k: 1e3, K: 1e3, M: 1e6, G: 1e9, T: 1e12, Ki: 1024, Mi: 1024 ** 2, Gi: 1024 ** 3 };
export function megabits(entity: LiveEntity | undefined): number | undefined {
  const value = isGone(entity) ? undefined : numberOf(entity);
  const unit = /^(|k|K|M|G|T|Ki|Mi|Gi)(bits?|b|B|bytes?)(\/s|ps)$/.exec(String(entity?.attributes?.unit_of_measurement ?? "").replace(/\s/g, ""));
  if (value === undefined || unit === null) return undefined;
  return (value * PREFIX[unit[1]!]! * (/^B/.test(unit[2]!) || /^byte/.test(unit[2]!) ? 8 : 1)) / 1e6;
}
export const speedWords = (mbit: number): string => (mbit >= 9.95 ? String(Math.round(mbit)) : digits(mbit));

const SAMPLE_BARS = Array.from({ length: 24 }, (_, i) => 0.28 + 0.5 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.43)));

/** The tile's own sensor counts for the role its name and class say. */
function netOf(t: LiveDraw) {
  const own = t.entity;
  const rate = own?.entity_id.startsWith("sensor.") === true;
  const up = rate && /\b(up|upload|tx|sent|upstream)\b/.test(plainName(own));
  return {
    down: t.role("down")[0] ?? (rate && !up ? own : undefined),
    up: t.role("up")[0] ?? (up ? own : undefined),
    online: own !== undefined && !rate ? own : t.role("online")[0],
    devices: t.role("devices")[0],
  };
}

const internet: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const net = netOf(t);
  const [down, up] = t.sample ? [412, 38] : [megabits(net.down), megabits(net.up)];
  const said = t.sample ? "on" : isGone(net.online) ? undefined : net.online!.state;
  const off = said === "off";
  const count = t.sample || isGone(net.devices) ? undefined : numberOf(net.devices);
  const silent = !t.sample && said === undefined && down === undefined && up === undefined;
  const name = t.own ?? (t.entity === undefined || silent ? "Internet" : bareName(t.name, /\b(wan )?(status|download|upload)?( speed)?$/i));
  const px = b.w - (w ? 20 : 28);
  // Without what says it works, the tile only tells the speed.
  const title = w && !silent && said !== undefined ? (off ? "Offline" : "Online") : name;
  const size = w ? 13 : 14.5;
  const speed = (icon: string, value: number, font: number) => html`<div class="nm sp1" style=${font === size ? "" : `font-size:${font}px`}>${t.symbol(icon, Math.round(font * 0.76))}${speedWords(value)}</div>`;
  const both = [...(down === undefined ? [] : [["arrow.down", down] as const]), ...(up === undefined ? [] : [["arrow.up", up] as const])];
  const devices = count === undefined ? "" : `${Math.round(count)} device${Math.round(count) === 1 ? "" : "s"}`;
  // The past is not in the states of the home: without its bars the speed is
  // what the tile is about, and larger.
  const large = both.length === 0 ? 0 : Math.min(w ? 17 : 24, sizeFor(both.map(([, value]) => speedWords(value)).join(""), px - both.length * (w ? 17 : 25) - 6, w ? 17 : 24));
  const since = off ? sinceWords(net.online, new Date(), w) : undefined;
  const foot = off ? html`<div class="end">${w ? nothing : html`<div class="nm">No internet</div>`}${since === undefined ? nothing : w && b.w < 130 ? html`<div class="sub">Since</div>${line("sub", since, px, 11.5)}` : line("sub", `Since ${since}`, px, w ? 11.5 : 12.5)}</div>`
    : silent ? html`<div class="end"><div class="sub">No answer</div></div>`
    : t.sample ? html`<div class="end row" style=${`gap:${w ? 6 : 12}px`}>${speed("arrow.down", down!, size)}${w ? nothing : html`${speed("arrow.up", up!, size)}<div class="sub">Mbit</div>`}</div>`
      : w ? html`<div class="end">${both.length === 0 ? line("sub", devices, px, 11.5) : html`<div class="row" style="gap:12px">${both.slice(0, b.w < 130 ? 1 : 2).map(([icon, value]) => speed(icon, value, size))}</div>`}</div>`
        : html`<div class="end"><div class="row" style="gap:12px">${both.map(([icon, value]) => speed(icon, value, large))}</div>${line("sub", [both.length > 0 ? "Mbit" : said === "on" ? "Online" : "", devices].filter((one) => one !== "").join(", "), px, 12.5, "margin-top:3px")}</div>`;
  return {
    cls: `ar${silent ? " gone" : ""}`,
    vars: `--c:${t.face.color}`,
    body: html`<div class="pad"><div class="row"><div style=${`color:${off ? "#ff7466" : "#5aa9ff"}`}>${t.symbol(off ? "wifi.slash" : "wifi", w ? 18 : 24)}</div>${line("nm sp", title, px - (w ? 25 : 34), size)}</div>
      ${!t.sample || w ? nothing : html`<div class="bars">${SAMPLE_BARS.map((part, i) => html`<i class=${i === SAMPLE_BARS.length - 1 ? "o" : ""} style=${`height:${Math.round(part * 100)}%`}></i>`)}</div>`}${foot}</div>`,
  };
};

// ── low batteries ────────────────────────────────────────────────────────

export interface Battery { name: string; percent: number | undefined; low: boolean }
const BATTERY_WORDS = /\b(low battery|battery( level| low| state| percentage)?)\b/gi;

/** The batteries that answer, the lowest first. One that only says it is low
 * has no percent and comes before the others; a device with both counts once. */
export function batteriesOf(list: readonly LiveEntity[], under: number, nameOf: (one: LiveEntity) => string): Battery[] {
  const by = new Map<string, Battery>();
  for (const one of answering(list)) {
    const name = bareName(nameOf(one), BATTERY_WORDS);
    const percent = one.entity_id.startsWith("binary_sensor.") ? undefined : numberOf(one);
    if (percent === undefined && !one.entity_id.startsWith("binary_sensor.")) continue;
    const held = by.get(name);
    const low = percent === undefined ? one.state === "on" : percent < under;
    if (held === undefined) by.set(name, { name, percent, low });
    else if (held.percent === undefined || percent === undefined) by.set(name, { name, percent: held.percent ?? percent, low: held.low || low });
    else by.set(one.entity_id, { name, percent, low });
  }
  const rank = (one: Battery) => (one.low ? 0 : 1000) + (one.percent ?? -1);
  return [...by.values()].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
}

const SAMPLE_LOW: Battery[] = [{ name: "Front door lock", percent: 8, low: true }, { name: "Hall motion", percent: 14, low: true }, { name: "Bath leak", percent: 21, low: true }];

const batteries: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const from = [...(t.entity === undefined ? [] : [t.entity]), ...t.role("batteries").filter((one) => one.entity_id !== t.entity?.entity_id)];
  const all = t.sample ? SAMPLE_LOW : batteriesOf(from, Number(t.option("under")) || 25, t.nameOf);
  const low = all.filter((one) => one.low);
  const fine = t.sample ? 26 : all.length - low.length;
  const picture = (percent: number, color: string) => html`<div class="bb">${percent < 0 ? nothing : html`<i style=${`width:${(clamp(percent, 0, 100) * 0.28).toFixed(1)}px;background:${color}`}></i>`}</div>`;
  const px = b.w - (w ? 20 : 28);
  const size = w ? 13 : 14.5;
  if (low.length === 0) {
    const gone = all.length === 0;
    const count = `${all.length} batter${all.length === 1 ? "y" : "ies"}`;
    const least = all.map((one) => one.percent).filter((one) => one !== undefined)[0];
    return { cls: `ar${gone ? " gone" : ""}`, body: html`<div class="pad r" style=${`gap:${w ? 10 : 14}px;padding:0 ${w ? 12 : 18}px`}>${picture(gone ? -1 : 100, "#34c465")}<div class="col sp"><div class="nm">${gone ? "No battery answers" : "All good"}</div>${gone ? nothing : line("sub", least === undefined || w ? count : `${count}, the lowest at ${Math.round(least)}%`, px - 50, w ? 11.5 : 12.5)}</div></div>` };
  }
  const lines = Math.max(1, Math.floor((b.h - (w ? 12 : 16)) / (w ? 20 : 23)));
  // A low tile shows one more battery in place of its heading.
  const head = !w && !(b.h < 100 && low.length === lines);
  const rows = Math.max(1, lines - (head ? 1 : 0));
  const shown = low.length > rows ? low.slice(0, Math.max(1, rows - 1)) : low;
  const more = low.length - shown.length;
  const right = (one: Battery) => (one.percent === undefined ? "Low" : `${Math.round(one.percent)}%`);
  return {
    cls: "ar",
    body: html`<div class="pad" style=${`padding:${w ? "6px 10px" : "8px 14px"}`}>${head ? html`<div class="rw"><div class="nm sp">Change soon</div>${fine === 0 ? nothing : html`<div class="sub">${fine} other${fine === 1 ? " is" : "s are"} fine</div>`}</div>` : nothing}
      ${shown.map((one) => html`<div class="rw">${picture(one.percent ?? 5, (one.percent ?? 0) < 10 ? "#ff5b4d" : "#ffb340")}${line("nm sp", one.name, px - 54 - wordsWidth(right(one), size), size, "font-weight:500")}<div class="nm">${right(one)}</div></div>`)}
      ${more > 0 ? html`<div class="rw"><div class="sub">${more === 1 ? "1 more is low" : `${more} more are low`}</div></div>` : nothing}</div>`,
  };
};

export const upkeepFamily: LiveFamily = {
  stills: { guestwifi, internet, batteries, updates, nursery },
  styles: `
.k-guestwifi .qr{background:#fff;border-radius:16px;margin:0 auto;padding:9px;flex:none}.wx .k-guestwifi .qr{border-radius:11px;padding:6px}.k-guestwifi .qr.no{display:grid;place-items:center;background:#ffffff14;color:#ffffffb0}
.k-internet .sp1{display:flex;gap:4px;align-items:center}.k-internet .bars{display:flex;align-items:flex-end;gap:2.5px;flex:1;margin:9px 0;min-height:0}.k-internet .bars i{flex:1;border-radius:2px;background:#4b9bff;opacity:.75}.k-internet .bars .o{background:#fff;opacity:1}
.k-batteries .rw{display:flex;align-items:center;gap:10px;flex:1;min-height:0}.k-batteries .bb{width:34px;height:15px;border-radius:5px;box-shadow:inset 0 0 0 1.5px #ffffff70;position:relative;flex:none}.k-batteries .bb:after{content:"";position:absolute;right:-3.5px;top:5px;width:2px;height:5px;border-radius:1px;background:#ffffff70}.k-batteries .bb i{position:absolute;left:3px;top:3px;bottom:3px;border-radius:2px;min-width:3px}
${NURSERY_STYLES}`,
};
