// Other looks of a lock and a garage, and all doors at once: the stills of the faces in the app's family of that name.
// The mock's drawings are in 2-switch-heat-lock.js, part 5.

import { html, nothing } from "lit";
import type { LiveEntity } from "../live-tiles.js";
import { heard, minuteWords } from "./art.js";
import { inKey, line, shorter, wordsWidth } from "./fit.js";
import { type LiveDraw, type LiveFamily, type LiveStill, clamp, isGone, numberOf } from "./kit.js";
import { type Door, doorOf } from "./lock.js";

const GREEN = "#30c55a";
const AMBER = "#ffb340";
const GRAY = "#8e8e93";

const isCover = (entity: LiveEntity | undefined): boolean => entity?.entity_id.startsWith("cover.") === true;
const isGate = (entity: LiveEntity | undefined): boolean => entity?.attributes?.device_class === "gate";

/** The lock as it is; its sensor says when the door itself stands open. */
const boltOf = (t: LiveDraw): Door => (t.sample ? doorOf("locked", "lock", false) : doorOf(t.entity?.state, "lock", heard(t, "door")?.state === "on"));

/** The words of a door's name that every door has. */
const DOOR = /\b(door|lock|smart lock|deadbolt)\b/gi;
/** A door's name where it stands alone: "Basement Door" is "Basement" in a small tile. */
const calledOf = (name: string, px: number, size: number): string => shorter(name, px, size, DOOR);

// ── the garage door: up as far as it is open ─────────────────────────────

/** How far the door is up, 0 to 1: its own number, else all or nothing. */
export function liftOf(entity: LiveEntity | undefined): number {
  const at = isGone(entity) ? undefined : numberOf(entity, "current_position");
  return at === undefined ? (doorOf(entity?.state, "garage", false).open ? 1 : 0) : clamp(at / 100, 0, 1);
}

/** What is behind the door is an empty garage: the tile knows of no car. */
const opening = (up: number) => html`<div class="op"><div class="dr" style=${`transform:translateY(${(-up * 90).toFixed(1)}%)`}><i></i><i></i><i></i><i></i></div></div>`;

const garagedoor: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = doorOf(t.sample ? "closed" : t.entity?.state, "garage", false);
  const up = t.sample ? 0 : liftOf(t.entity);
  const tint = `color:${s.open ? AMBER : "#ffffffa8"}`;
  const picture = { vars: `--c:${AMBER}`, cls: `${s.open ? "on" : ""}${b.low ? " low" : ""}${s.gone ? " gone" : ""}` };
  if (b.low) {
    const room = b.w - (w ? 72 : 96);
    return { ...picture, body: html`${opening(up)}<div class="pad r"><div class="col">${line("nm", calledOf(t.name, room, w ? 13 : 14.5), room, w ? 13 : 14.5)}${line("sub", s.words, room, w ? 11.5 : 12.5, tint)}</div></div>` };
  }
  const room = b.w - (w ? 20 : 28);
  // Side by side where both fit; the watch says the state only when the picture
  // cannot: on the way, or offline.
  const beside = !w && wordsWidth(t.name, 14.5) + wordsWidth(s.words, 14.5) + 8 <= room;
  const two = !beside && (!w || s.busy || s.gone);
  return {
    ...picture,
    cls: `${picture.cls}${two ? " two" : ""}`,
    body: html`${opening(up)}<div class="pad"><div class="end">${beside
      ? html`<div class="row" style="justify-content:space-between;align-items:baseline;gap:6px"><div class="nm ink">${t.name}</div><div class="nm" style=${tint}>${s.words}</div></div>`
      : html`${line("nm ink", calledOf(t.name, room, w ? 13 : 14.5), room, w ? 13 : 14.5)}${two ? line("sub", s.words, room, w ? 11.5 : 12.5, tint) : nothing}`}</div></div>`,
  };
};

// ── the bolt: across is locked, along is open ────────────────────────────

const bolt: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = boltOf(t);
  const room = b.w - (w ? 20 : 28);
  // The watch says the state only when the bolt cannot.
  const two = !w || s.busy || s.gone || s.warn;
  const d = Math.min(b.h - (w ? (two ? 62 : 44) : 82), b.w - 60);
  const words = s.short.length > 0 && wordsWidth(s.words, w ? 11.5 : 12.5) > room ? s.short[0]! : s.words;
  return {
    vars: `--c:${s.gone ? GRAY : s.open || s.warn ? "#ff9f0a" : GREEN}`,
    cls: `${s.open ? "on" : ""}${s.gone ? " gone" : ""}`,
    body: html`<div class="pad" style=${`padding-top:${w ? (two ? 11 : 13) : 19}px`}><div class="pt" style=${`width:${d}px;height:${d}px`}><div class="rn"></div><div class=${`tn${d < 50 ? " s" : ""}`} style=${`transform:rotate(${s.open ? 90 : 0}deg)`}></div></div>
      <div class="end" style="text-align:center">${line("nm", calledOf(t.name, room, w ? 13 : 14.5), room, w ? 13 : 14.5)}${two ? line(`sub${s.warn ? " warn" : ""}`, words, room, w ? 11.5 : 12.5) : nothing}</div></div>`,
  };
};

// ── let somebody in, then lock again ─────────────────────────────────────

const letin: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = boltOf(t);
  const minutes = t.option("minutes");
  const time = minuteWords(typeof minutes === "number" ? minutes : 10);
  // Only a sensor knows whether the door is shut, and only the timer when it
  // locks again: neither is said without it.
  const shut = t.sample || heard(t, "door")?.state === "off";
  const words = s.gone || s.busy || s.open ? [s.words] : s.warn ? (s.words === "Jammed" ? ["Jammed"] : ["Door open, locked", "Door open"]) : shut ? ["Closed, locked", "Locked"] : ["Locked"];
  const size = w ? 11.5 : 12.5;
  const full = w ? 13 : 14.5;
  const room = b.w - (w ? 20 + 15 + 14 : 24 + 18 + 20);
  const name = Math.min(wordsWidth(t.name, full), room * 0.62);
  const said = words.find((one) => wordsWidth(one, size) <= room - name) ?? words.at(-1)!;
  const keys = s.open ? ["Lock now"] : [`Open for ${time}`, ...(w ? [] : ["Unlock"])];
  return {
    vars: `--c:${AMBER}`,
    cls: `${s.open ? "on" : ""}${b.h < 70 ? " slim" : ""}${s.gone ? " gone" : ""}`,
    body: html`<div class="pad" style=${w ? (b.h < 70 ? "padding:6px 9px" : "") : "padding:12px"}><div class="row"><div style=${`color:${s.gone ? "#ffffffa8" : s.open || s.warn ? AMBER : "#4ed27a"}`}>${t.symbol(s.open ? "lock.open.fill" : "lock.fill", w ? 15 : 18)}</div>${line("nm sp", calledOf(t.name, room - wordsWidth(said, size), full), room - wordsWidth(said, size), full)}<div class=${`sub${s.warn ? " warn" : ""}`} style="flex:none">${said}</div></div>
      <div class=${`sg end${s.gone ? " dim" : ""}`}>${keys.map((key) => html`<div>${key}</div>`)}</div></div>`,
  };
};

// ── every door, and Lock all ─────────────────────────────────────────────

interface Entry { name: string; door: Door; icon: string; mark: string }
const SAMPLES: readonly (readonly [string, string, boolean])[] = [["Front", "locked", false], ["Back", "locked", false], ["Shed", "unlocked", false], ["Garage", "closed", true]];

function entry(name: string, state: string | undefined, cover: boolean, gate: boolean): Entry {
  const door = doorOf(state, cover ? "garage" : "lock", false);
  const icon = cover ? (gate ? (door.open ? "door.left.hand.open" : "door.french.closed") : door.open ? "door.garage.open" : "door.garage.closed") : door.open ? "lock.open.fill" : "lock.fill";
  return { name, door, icon, mark: door.gone ? "#ffffffa8" : door.open || door.warn ? AMBER : "#4ed27a" };
}

/** The doors of the tile. One counts by itself only in a room of the home, so a
 * car's lock and one nobody placed stay out; a picked one always counts. */
function entriesOf(t: LiveDraw): Entry[] {
  if (t.sample) return SAMPLES.map(([name, state, cover]) => entry(name, state, cover, false));
  return t.role("locks").filter((one) => t.picked("locks") || t.roomOf(one) !== undefined).map((one) => entry(t.nameOf(one), one.state, isCover(one), isGate(one)));
}

/** What the tile says of them all, long and short. */
export function doorsWords(all: readonly { name: string; door: Door }[]): [string, string] {
  const jammed = all.find((one) => one.door.warn);
  const open = all.filter((one) => one.door.open).length;
  const gone = all.filter((one) => one.door.gone).length;
  if (jammed !== undefined && open === 0) return [`${jammed.name} is jammed`, "Jammed"];
  if (open > 0) return [`${open} still open`, `${open} open`];
  if (gone > 0) return gone === all.length ? ["Offline", "Offline"] : [`${gone} offline, the rest locked`, `${gone} offline`];
  return ["Everything is locked", "All locked"];
}

const alldoors: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const all = entriesOf(t);
  const pad = w ? "padding:8px 9px" : "padding:11px 12px";
  if (all.length === 0) {
    return { vars: `--c:${t.face.color}`, body: html`<div class="pad" style=${`${pad};flex-direction:row;align-items:center;gap:${w ? 8 : 12}px`}><div class="well">${t.symbol("lock.shield.fill", w ? 16 : 21)}</div><div class="col"><div class="nm">No doors yet</div><div class="sub">Pick which doors</div></div></div>` };
  }
  const lit = (one: Entry) => one.door.open || one.door.warn;
  const most = w ? 4 : 5;
  const shown = all.length <= most ? all : [...all.filter(lit), ...all.filter((one) => !lit(one))].slice(0, most - 1);
  const more = all.length - shown.length;
  const count = shown.length + (more > 0 ? 1 : 0);
  const some = all.some(lit);
  const words = doorsWords(all);
  const cell = (b.w - 24 - (count - 1) * 7) / count - 6;
  const room = b.w - (w ? 18 + 72 : 24 + 92);
  return {
    vars: `--c:${t.face.color}`,
    body: html`<div class="pad" style=${pad}><div class="row"><div class="sp">${line("nm", words[w ? 1 : 0], room, w ? 13 : 14.5)}</div><div class=${`btn${some ? " w" : ""}`} style=${`height:${w ? (b.h < 80 ? 26 : 28) : 34}px;min-width:0;padding:0 ${w ? 11 : 15}px;${some ? "" : "opacity:.4"}`}>Lock all</div></div>
      <div class=${`cells end${w && b.h < 80 ? " slim" : ""}`}>${shown.map((one) => {
        const { lines, size } = inKey(shorter(one.name, cell, 12.5, DOOR), cell, 12.5, 10.5, 11);
        return html`<div class=${`${lit(one) ? "op" : ""}${one.door.gone ? " off" : ""}`}><span style=${`color:${one.mark}`}>${t.symbol(one.icon, w ? 15 : 18)}</span>${w ? nothing : html`<div>${lines.map((words) => html`<div class="sub" style=${`color:#fff;text-align:center;font-size:${size}px;line-height:1.12`}>${words}</div>`)}</div>`}</div>`;
      })}${more > 0 ? html`<div><b>+${more}</b>${w ? nothing : html`<div class="sub">more</div>`}</div>` : nothing}</div></div>`,
  };
};

const STYLES = `
.k-garagedoor,.wx .k-garagedoor,.solid .k-garagedoor{background:linear-gradient(#3c4048,#2a2d33)}
.k-garagedoor .op{position:absolute;left:9%;right:9%;top:13%;bottom:27%;border-radius:5px 5px 0 0;overflow:hidden;background:linear-gradient(#5e4a2c,#c99648 80%,#6d6250 81%);box-shadow:0 0 0 4px #1d1f24}
.wx .k-garagedoor .op{bottom:30px;box-shadow:0 0 0 3px #15161a}.k-garagedoor.two .op{bottom:54px}.wx .k-garagedoor.two .op{top:9px;bottom:44px}
.k-garagedoor.low .op{left:13px;right:auto;width:58px;top:11px;bottom:8px;border-radius:4px 4px 0 0;box-shadow:0 0 0 3px #1d1f24}.wx .k-garagedoor.low .op{left:10px;width:44px;top:9px;bottom:7px}
.k-garagedoor .pad.r{flex-direction:row;align-items:center;padding:0 12px 0 84px}.wx .k-garagedoor .pad.r{padding:0 9px 0 63px}
.k-garagedoor .dr{position:absolute;inset:0;display:grid;grid-template-rows:repeat(4,1fr)}
.k-garagedoor .dr i{background:linear-gradient(#eceae4,#c9c6bd);border-bottom:2px solid #8e8b83;position:relative}.k-garagedoor.low .dr i{border-bottom-width:1px}
.k-garagedoor .dr i:after{content:"";position:absolute;inset:22% 5%;border-radius:2px;background:repeating-linear-gradient(90deg,#00000014 0 21%,transparent 21% 26.3%)}
.k-garagedoor .dr i:last-child:before{content:"";position:absolute;left:50%;bottom:5px;width:26px;height:4px;margin-left:-13px;border-radius:2px;background:#33363d;z-index:1}
.k-garagedoor.low .dr i:last-child:before{bottom:2px;width:12px;height:2px;margin-left:-6px;border-radius:1px}
.k-bolt .pt{position:relative;margin:0 auto;border-radius:50%;background:linear-gradient(145deg,#d9dbe0,#7d818b);box-shadow:0 6px 16px #0008,inset 0 1px 0 #fff;display:grid;place-items:center;flex:none}
.k-bolt .pt:before{content:"";position:absolute;inset:7%;border-radius:50%;background:linear-gradient(145deg,#8b8f99,#c9ccd3)}
.k-bolt .tn{position:relative;width:26%;height:74%;border-radius:99px;background:linear-gradient(90deg,#f7f8fa,#a5a9b3);box-shadow:0 4px 10px #0007,inset 0 1px 0 #fff}
.k-bolt .tn:after{content:"";position:absolute;left:50%;top:9px;width:4px;height:15px;margin-left:-2px;border-radius:2px;background:var(--c)}.k-bolt .tn.s:after{top:5px;width:3px;height:10px;margin-left:-1.5px}
.k-bolt .rn{position:absolute;inset:-7px;border-radius:50%;box-shadow:inset 0 0 0 3px var(--c);opacity:.85}.k-bolt .warn,.k-letin .warn{color:#ffb340}
.k-letin .sg{display:flex;gap:7px}.wx .k-letin .sg{gap:5px}.k-letin .sg.dim{opacity:.4}
.k-letin .sg>div{flex:1 1 0;min-width:0;min-height:40px;border-radius:14px;background:#ffffff1f;display:grid;place-items:center;font-size:13px;font-weight:600;color:#ffffffd8;white-space:nowrap}.wx .k-letin .sg>div{min-height:34px;border-radius:11px;font-size:12px}.wx .k-letin.slim .sg>div{min-height:30px}
.k-alldoors .cells{display:flex;gap:7px}.k-alldoors .cells>div{flex:1 1 0;min-width:0;height:52px;border-radius:14px;background:#ffffff14;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}
.k-alldoors .cells>.op{background:#ff9f0a40}.k-alldoors .cells>.off{opacity:.55}.k-alldoors .cells b{font-size:16px;line-height:18px;font-weight:600}.wx .k-alldoors .cells b{font-size:14px}
.wx .k-alldoors .cells{gap:5px}.wx .k-alldoors .cells>div{height:36px;border-radius:11px}.wx .k-alldoors .cells.slim>div{height:32px}`;

export const entriesFamily: LiveFamily = { stills: { garagedoor, bolt, letin, alldoors }, styles: STYLES };
