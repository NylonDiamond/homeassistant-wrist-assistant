// Announce and the intercom (53E, 53F): phrases, the microphone and the rooms
// they go to. A still is at rest: the panel says nothing and has no microphone.

import { type TemplateResult, html, nothing } from "lit";
import { type LiveDraw, type LiveStill, artId, clamp, grown, isGone } from "../kit.js";
import { textOf } from "../words.js";
import { drawing, f1, ld, lg, raw, rnd, ro } from "./play-kit.js";

interface Room { name: string; short: string; away: boolean }
const SPEAKER = /^(speakers?|homepod|satellite|assist)$/i;
const shortRoom = (name: string): string => (/. room$/i.test(name) ? name.slice(0, -5) : name);

/** The rooms of a tile, as the app has them: by the name of the area where only
 * one speaker is in it, and no speaker twice. */
export function roomsOf(t: LiveDraw): Room[] {
  if (t.sample || t.card === true) return ["Kitchen", "Living Room", "Bedroom", "Office"].map((name) => ({ name, short: shortRoom(name), away: name === "Office" }));
  const all = t.role("rooms");
  const own = new Set(all.filter((one) => textOf(one, "mass_player_type") === undefined).map((one) => textOf(one, "friendly_name")));
  const devices = new Set<string>();
  const shown = t.picked("rooms") ? all : all.filter((one) => {
    if (textOf(one, "mass_player_type") !== undefined && own.has(textOf(one, "friendly_name"))) return false;
    const device = t.deviceOf(one);
    if (device === undefined) return true;
    // Two rooms may each have a "HomePod".
    const key = `${t.roomOf(one) ?? ""}|${device}`;
    if (devices.has(key)) return false;
    devices.add(key);
    return true;
  });
  const areas = shown.map((one) => t.roomOf(one));
  const names = shown.map((one) => textOf(one, "friendly_name") ?? one.entity_id);
  return shown.map((one, i) => {
    const area = areas[i];
    let name = names[i]!;
    if (area !== undefined && areas.filter((other) => other === area).length === 1) name = area;
    else {
      const words = name.split(" ");
      while (words.length > 1 && SPEAKER.test(words[words.length - 1]!)) words.pop();
      const cut = words.join(" ");
      if (names.filter((other) => other.startsWith(cut)).length === 1) name = cut;
    }
    return { name, short: shortRoom(name), away: isGone(one) };
  });
}

/** The first so many: where not all have room, those that answer first. */
const firstRooms = (rooms: readonly Room[], most: number): readonly Room[] =>
  (rooms.length > most ? [...rooms.filter((room) => !room.away), ...rooms.filter((room) => room.away)] : rooms).slice(0, most);

const count = (n: number): string => (n === 1 ? "1 room" : `${n} rooms`);
/** "To Kitchen, Living, Bedroom", "To 3 rooms", "To every room". */
export function toRooms(rooms: readonly Room[], long: boolean): string {
  const on = rooms.filter((room) => !room.away);
  if (on.length === 0) return "Pick a room";
  if (rooms.length > 1 && on.length === rooms.length) return "To every room";
  if (on.length === 1) return `To ${long ? on[0]!.name : on[0]!.short}`;
  return long && on.length < 4 ? `To ${on.map((room) => room.short).join(", ")}` : `To ${count(on.length)}`;
}

const ABOUT: readonly (readonly [RegExp, string])[] = [
  [/\b(dinner|lunch|breakfast|food|eat|supper|meal|snack)\b/i, "fork.knife"], [/\b(bed|bedtime|sleep|night)\b/i, "moon.fill"], [/\b(go|leave|leaving|school|out)\b/i, "figure.walk"],
  [/\b(down|up|upstairs|downstairs)\b/i, "stairs"], [/\b(teeth|bath|shower|wash|hands)\b/i, "drop.fill"], [/\bhome\b/i, "house.fill"], [/\bdoor\b/i, "door.left.hand.closed"], [/\b(dog|cat)\b/i, "pawprint.fill"],
];
/** What a phrase is about, from its words. */
export const phraseIcon = (text: string): string => ABOUT.find(([words]) => words.test(text))?.[1] ?? "text.bubble.fill";

export function phrasesOf(t: LiveDraw): string[] {
  const said = (key: string): string => String(t.option(key) ?? "").trim();
  return [...["say1", "say2", "say3", "say4"].map(said), ...said("more").split("/").slice(0, 8).map((one) => one.trim())].filter((one) => one !== "");
}

const titleOf = (t: LiveDraw, plain: string): string => {
  const own = t.option("name");
  return t.own ?? (typeof own === "string" && own.trim() !== "" ? own.trim() : plain);
};

// ── announce ─────────────────────────────────────────────────────────────

/** The same for a small tile of the watch: "3 rooms". */
const fewWords = (rooms: readonly Room[], tight: boolean): string => {
  const words = toRooms(rooms, false);
  return tight ? words.replace(/^To (\d)/, "$1").replace("To every", "Every") : words;
};

const announceIn: LiveStill = (t) => {
  const { watch: w, w: W, h: H } = t.box;
  const id = artId("say");
  const [rooms, phrases] = [roomsOf(t), phrasesOf(t)];
  const look = { cls: "lk", vars: "--c:#f2674c" };
  const first = phrases[0] ?? "Add a phrase";
  if (H < (w ? 52 : 80)) {
    return { ...look, body: html`<div class="pad r"><div class="well on">${t.symbol(phrases.length === 0 ? t.icon : phraseIcon(first), w ? 15 : 19)}</div><div class="col sp"><div class="nm">${first}</div><div class="sub">${toRooms(rooms, false)}</div></div>${W > (w ? 150 : 220) ? html`<div class="mic" style=${w ? "width:34px;height:34px" : "width:42px;height:42px"}>${t.symbol("microphone.fill", w ? 16 : 20)}</div>` : nothing}</div>` };
  }
  if (W < (w ? 150 : 260) || H < (w ? 140 : 180)) {
    // One phrase, in a bubble.
    const [x, bw, bh, narrow] = [w ? 8 : 12, W - 2 * (w ? 8 : 12), H - (w ? 41 : 55), w || W < 130];
    const [y, tail] = [x, x + (w ? 18 : 26)];
    const shape = (dy: number, drop: number): string => `M${x + 16} ${y + dy}H${f1(x + bw - 16)}q16 0 16 16V${f1(y + dy + bh - 16)}q0 16 -16 16H${f1(tail + 12)}L${f1(tail - 3)} ${f1(y + dy + bh + drop)}L${f1(tail - 1)} ${f1(y + dy + bh)}H${x + 16}q-16 0 -16 -16V${y + dy + 16}q0 -16 16 -16z`;
    return {
      ...look, body: html`${drawing(t.box, raw(`<defs>${lg(`${id}b`, [0, "#fffaf4"], [1, "#f3d9cc"])}</defs><path d="${shape(3, w ? 9 : 12)}" fill="#000" opacity=".28"/><path d="${shape(0, w ? 7 : 10)}" fill="url(#${id}b)"/>`))}
        <div class="bub" style=${`left:${x + (w ? 9 : 14)}px;right:${x + (w ? 6 : 10)}px;top:${y}px;height:${f1(bh)}px;font-size:${w ? 13 : W < 130 ? 16 : 19}px`}><span>${first}</span></div>
        <div class="sub to" style=${`left:${narrow ? x : tail + 14}px;right:${x + 2}px;bottom:${w ? 7 : 13}px`}>${fewWords(rooms, w)}</div>`,
    };
  }
  const chip = (i: number): TemplateResult | typeof nothing => (phrases[i] === undefined ? nothing : html`<div class="ph4" style=${press}>${w || narrow ? nothing : t.symbol(phraseIcon(phrases[i]!), 18)}<span>${phrases[i]}</span></div>`);
  const gap = w ? 5 : 8;
  // What a high tile has left goes to the buttons, and to more rooms.
  const slack = w ? 0 : H < 240 ? (W > 370 ? Math.max(0, H - 182) : 0) : Math.max(0, H - 252), lines = w || H < 240 || rooms.length <= 4 ? 1 : 1 + Math.min(Math.ceil(rooms.length / 4) - 1, Math.floor(slack / 90), 2);
  const more = Math.max(0, slack - (lines - 1) * 62), narrow = !w && W < 300, press = `${more > 12 ? `height:${f1(42 + Math.min(34, more / (2 + lines)))}px;` : ""}${narrow ? "padding:0 8px" : ""}`, stand = more > 12 ? `height:${f1(54 + Math.min(34, more / (2 + lines)))}px` : "";
  const heard = firstRooms(rooms, w ? 3 : 4 * lines), each = Math.ceil(heard.length / lines);
  return {
    ...look, body: html`<div class="pad" style=${`padding:${w ? 9 : 14}px ${w ? 10 : 14}px ${w ? 8 : 14}px;gap:${gap}px`}>
      <div class="row" style=${`height:${w ? 42 : 54}px`}><div class="col sp"><div class="nm tt">${titleOf(t, "Announce")}</div><div class="sub">${toRooms(rooms, !w)}</div></div><div class="mic">${t.symbol("microphone.fill", w ? 19 : 26)}</div></div>
      <div class="two" style=${`gap:${gap}px`}>${chip(0)}${chip(1)}</div>
      <div class="two" style=${`gap:${gap}px`}>${chip(2)}${chip(3)}${w ? nothing : html`<div class="ph4 key" style=${press}>${t.symbol("keyboard.fill", 21)}</div>`}</div>
      <div class="sp"></div>${H < (w ? 185 : 240) ? nothing : Array.from({ length: lines }, (_, line) => html`<div class="two" style=${`gap:${gap}px`}>${rooms.length === 0 ? html`<div class="sub">Pick speakers in the settings</div>` : heard.slice(line * each, (line + 1) * each).map((room) => html`<div class=${room.away ? "rm x" : "rm o"} style=${stand}>${t.symbol(room.away ? "speaker.slash.fill" : "speaker.wave.2.fill", w ? 15 : 18)}<span>${room.away ? `${room.short} off` : room.short}</span></div>`)}</div>`)}</div>`,
  };
};
/** On an iPad it is the tile the mock drew, larger. */
export const announce: LiveStill = grown(361, 252, announceIn);

// ── the intercom ─────────────────────────────────────────────────────────

interface Metal { bg: readonly [string, string, string, string, string]; ink: string; cut: string; hole: string; rim: string; ring: readonly [string, string, string]; cap: readonly [string, string, string]; sign: string }
const BRASS: Metal = { bg: ["#f0d79c", "#d2a95c", "#b98a3f", "#c99c4e", "#8f6526"], ink: "#2e1c06", cut: "#ffecb8", hole: "#2a1b07", rim: "#ffe9b0", ring: ["#fff0c4", "#b78a42", "#6d4a17"], cap: ["#72655f", "#4a3a32", "#1f1713"], sign: "#f3dfb2" };
const ENAMEL: Metal = { bg: ["#ffffff", "#f7f4ec", "#ece7db", "#e6e0d2", "#cfc8b8"], ink: "#3a3833", cut: "#fff", hole: "#2b2a27", rim: "#fff", ring: ["#fdfdfd", "#a9adb3", "#5f646c"], cap: ["#c8655c", "#b9392e", "#7d1c15"], sign: "#ffe9e2" };

/** Finer than `f1`: a hole of the watch is 1.86 wide, and round. */
const two = (n: number): string => n.toFixed(2);

/** Round holes in rows, each row half a hole on, in a shape with round ends. */
function grille(x: number, y: number, w: number, h: number, pitch: number, M: Metal): string {
  const [r, half, step] = [pitch * 0.29, h / 2, pitch * 0.866];
  const rows = Math.floor((h - 2 * r) / step) + 1;
  const [top, most] = [(h - (rows - 1) * step) / 2, Math.floor(w / pitch) + 1];
  let [holes, rims] = ["", ""];
  for (let j = 0; j < rows; j++) {
    const cy = top + j * step;
    for (let i = -1; i <= most; i++) {
      const cx = w / 2 + (i - Math.floor(most / 2) + (j % 2 === 1 ? 0.5 : 0)) * pitch;
      const out = cx < half ? half - cx : cx > w - half ? cx - w + half : 0;
      if (cx - r < 0 || cx + r > w || Math.hypot(out, cy - half) > half - r * 0.9) continue;
      const one = (down: number): string => `M${two(x + cx - r)} ${two(y + cy + down)}a${two(r)} ${two(r)} 0 1 0 ${two(2 * r)} 0a${two(r)} ${two(r)} 0 1 0 ${two(-2 * r)} 0z`;
      holes += one(0);
      rims += one(0.9);
    }
  }
  return `<path d="${rims}" fill="${M.rim}" opacity=".85"/><path d="${holes}" fill="${M.hole}"/>`;
}
const screw = (x: number, y: number, r: number, turn: number, M: Metal): string =>
  `<circle cx="${f1(x)}" cy="${f1(y + 1)}" r="${r}" fill="#000" opacity=".35"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${M.ring[1]}"/><circle cx="${f1(x)}" cy="${f1(y - 0.3)}" r="${f1(r * 0.86)}" fill="${M.ring[0]}" opacity=".6"/><path transform="translate(${f1(x)} ${f1(y)}) rotate(${turn})" d="M${f1(-r * 0.8)} 0H${f1(r * 0.8)}" stroke="#2a1c08" stroke-width="${f1(r * 0.34)}" opacity=".75"/>`;
/** A jewel in its ring: green and lit for a room that is on, dark red for one that is off. */
const lamp = (x: number, y: number, r: number, on: boolean, id: string): string =>
  `${on ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 3.1)}" fill="url(#${id}h)"/>` : ""}<circle cx="${f1(x)}" cy="${f1(y + 1.2)}" r="${f1(r * 1.45)}" fill="#000" opacity=".35"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 1.42)}" fill="url(#${id}r)"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 1.08)}" fill="#1a1208"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="url(#${id}${on ? "g" : "d"})"/><path d="M${f1(x - r * 0.55)} ${f1(y - r * 0.2)}a${f1(r * 0.62)} ${f1(r * 0.62)} 0 0 1 ${f1(r * 0.6)} ${f1(-r * 0.45)}" stroke="#fff" stroke-opacity="${on ? 0.95 : 0.55}" stroke-width="${f1(r * 0.22)}" fill="none" stroke-linecap="round"/>`;

export const intercom: LiveStill = grown(361, 218, (t) => {
  const { watch: w, w: W, h: H } = t.box;
  const id = artId("com");
  const brass = t.option("made") !== "enamel";
  const M = brass ? BRASS : ENAMEL;
  const rooms = roomsOf(t);
  const full = W > (w ? 150 : 280) && H > (w ? 125 : 160);
  const m = w ? 11 : 18;
  let g: { x: number; y: number; w: number; h: number };
  let l: { x: number; y: number; w: number; h: number };
  let [bx, by, R, lines] = [0, 0, 0, 1];
  let row = (_: number): number => 0;
  if (full) {
    // Higher than the mock's: a higher grille, a larger button and more rooms.
    const more = w ? 0 : Math.max(0, H - 250);
    const block = (w ? 62 : 94) + Math.min(more * 0.4, 90);
    R = w ? 31 : 47 + Math.min(more * 0.12, 20);
    [bx, by] = [W - m - R - (w ? 2 : 6), m + block / 2 - (w ? 1 : 0)];
    const high = w ? 23 : 29;
    g = { x: m, y: m, w: bx - R - (w ? 12 : 24) - m, h: block - high - (w ? 8 : 11) };
    l = { x: m, y: g.y + g.h + (w ? 7 : 11), w: g.w, h: high };
    const from = m + block - (w ? 1 : 0);
    lines = w ? 1 : clamp(Math.floor((H - from) / 80), 1, 3);
    row = (line) => from + ((H - from) * (line + 0.36)) / lines - 1;
  } else {
    g = { x: m, y: w ? 10 : 17, w: W - 2 * m, h: H * (w ? 0.2 : 0.21) };
    l = { x: m, y: g.y + g.h + (w ? 6 : 10), w: g.w, h: w ? 22 : 27 };
    const rest = H - l.y - l.h;
    R = Math.min((rest - (w ? 12 : 24)) / 2, W * 0.27);
    [bx, by] = [W / 2, l.y + l.h + rest / 2 - (w ? 0 : 1)];
  }
  const shown = full ? firstRooms(rooms, w ? 3 : 4 * lines) : [];
  lines = clamp(Math.ceil(shown.length / 4), 1, lines);
  const each = Math.ceil(shown.length / lines);
  const size = lines > 1 ? 8 : w ? 5 : 6.4;
  const edge = w ? 7 : 12;
  const wide = (W - 2 * edge) / Math.max(1, each);
  const at = (i: number): number => edge + wide * ((i % each) + 0.5);
  const down = (i: number): number => row(Math.floor(i / each));
  let hairs = "";
  for (let i = 0; brass && i < (w ? 34 : 90); i++) hairs += `<path d="M${f1(rnd(i + 930) * W * 0.5)} ${f1(rnd(i + 900) * H)}h${f1(W * (0.3 + rnd(i + 960) * 0.5))}" stroke="${i % 2 === 1 ? "#fff3cf" : "#5e3f10"}" stroke-width=".6" opacity="${(0.05 + rnd(i + 990) * 0.13).toFixed(2)}"/>`;
  const s = (w ? 7 : 9.5) + 2;
  const screws = w && !full ? "" : ([[s, s, 24], [W - s, s, -38], [s, H - s, 70], [W - s, H - s, 8]] as const).map(([x, y, turn]) => screw(x, y, w ? 2.6 : 3.6, turn, M)).join("");
  const round = t.box.round ?? 1;
  const [i1, i2] = [w ? 4 : 5.5, w ? 12 : Math.max(4, 22 * round - 5)];
  const art = `<defs>${ld(`${id}b`, [0, M.bg[0]], [brass ? 0.28 : 0.3, M.bg[1]], [brass ? 0.5 : 0.6, M.bg[2]], [brass ? 0.68 : 0.8, M.bg[3]], [1, M.bg[4]])}${lg(`${id}e`, [0, "#fff", brass ? 0.7 : 1], [0.5, "#fff", 0.1], [1, "#000", 0.5])}${lg(`${id}r`, [0, M.ring[0]], [0.5, M.ring[1]], [1, M.ring[2]])}${lg(`${id}R`, [0, M.ring[2]], [0.5, M.ring[1]], [1, M.ring[0]])}${ro(`${id}c`, 0.42, 0.26, 0.85, [0, M.cap[0]], [0.45, M.cap[1]], [1, M.cap[2]])}${ro(`${id}g`, 0.45, 0.42, 0.7, [0, "#ffffff"], [0.3, "#b9ffd2"], [0.75, "#3fce72"], [1, "#0e6b34"])}${ro(`${id}d`, 0.4, 0.34, 0.8, [0, "#87332c"], [1, "#3c0e0b"])}${ro(`${id}h`, 0.5, 0.5, 0.5, [0, "#3fce72", 0.7], [0.4, "#3fce72", 0.25], [1, "#3fce72", 0])}${lg(`${id}k`, [0, "#2b2622"], [1, "#120f0d"])}</defs><rect width="${f1(W)}" height="${f1(H)}" fill="url(#${id}b)"/>${hairs}${brass ? "" : `<path d="M0 0H${f1(W * 0.62)}Q${f1(W * 0.3)} ${f1(H * 0.4)} 0 ${f1(H * 0.62)}z" fill="#fff" opacity=".5"/>`}<rect x="1.2" y="1.2" width="${f1(W - 2.4)}" height="${f1(H - 2.4)}" rx="${w ? 15 : f1(21 * round)}" fill="none" stroke="url(#${id}e)" stroke-width="2.4"/><rect x="${i1}" y="${i1}" width="${f1(W - 2 * i1)}" height="${f1(H - 2 * i1)}" rx="${i2}" fill="none" stroke="${M.ink}" stroke-opacity=".28"/><rect x="${i1}" y="${i1 + 1}" width="${f1(W - 2 * i1)}" height="${f1(H - 2 * i1)}" rx="${i2}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width=".8"/>${screws}${grille(g.x, g.y, g.w, g.h, w ? 6.4 : 8.6, M)}<rect x="${f1(l.x)}" y="${f1(l.y + 1.2)}" width="${f1(l.w)}" height="${l.h}" rx="4" fill="#fff" opacity=".5"/><rect x="${f1(l.x)}" y="${f1(l.y)}" width="${f1(l.w)}" height="${l.h}" rx="4" fill="url(#${id}k)"/><rect x="${f1(l.x + 2)}" y="${f1(l.y + 2)}" width="${f1(l.w - 4)}" height="${l.h - 4}" rx="2.5" fill="none" stroke="#f3dfb2" stroke-opacity=".3" stroke-width=".8"/>${shown.map((room, i) => lamp(at(i), down(i), size, !room.away, id)).join("")}<circle cx="${f1(bx)}" cy="${f1(by + (w ? 2.2 : 3))}" r="${f1(R)}" fill="#000" opacity=".3"/><circle cx="${f1(bx)}" cy="${f1(by)}" r="${f1(R)}" fill="url(#${id}r)"/><circle cx="${f1(bx)}" cy="${f1(by)}" r="${f1(R * 0.9)}" fill="url(#${id}R)"/><circle cx="${f1(bx)}" cy="${f1(by)}" r="${f1(R * 0.83)}" fill="#120c06"/><circle cx="${f1(bx)}" cy="${f1(by)}" r="${f1(R * 0.73)}" fill="url(#${id}c)"/><circle cx="${f1(bx)}" cy="${f1(by)}" r="${f1(R * 0.71)}" fill="none" stroke="#fff" stroke-opacity=".22"/><path d="M${f1(bx - R * 0.52)} ${f1(by - R * 0.24)}Q${f1(bx - R * 0.3)} ${f1(by - R * 0.6)} ${f1(bx + R * 0.12)} ${f1(by - R * 0.62)}" stroke="#fff" stroke-opacity=".42" stroke-width="${f1(R * 0.07)}" fill="none" stroke-linecap="round"/>`;
  const label = rooms.every((room) => room.away) ? "Pick a room" : full ? "Hold to talk" : fewWords(rooms, w);
  return {
    cls: brass ? "lk" : "lk en1", vars: `--c:${brass ? "#c79b4b" : "#c23a2e"}`,
    body: html`${drawing(t.box, raw(art))}<div class="lb" style=${`left:${f1(l.x + 4)}px;width:${f1(l.w - 8)}px;top:${f1(l.y)}px;height:${l.h}px`}><div class="nm">${label}</div></div>
      <div class="sg" style=${`left:${f1(bx - R * 0.5)}px;top:${f1(by - R * 0.5)}px;width:${f1(R)}px;height:${f1(R)}px;color:${M.sign}`}>${t.symbol("microphone.fill", R * 0.58)}</div>
      ${shown.map((room, i) => html`<div class="en" style=${`left:${f1(at(i) - wide / 2 + 2)}px;width:${f1(wide - 4)}px;top:${f1(down(i) + (w ? 9 : size + 4.6))}px;color:${M.ink};text-shadow:0 .9px 0 ${M.cut}`}>${room.away ? `${room.short} off` : room.short}</div>`)}`,
  };
});

export const TALK_STYLES = `
.k-announce{background:linear-gradient(160deg,#5a2f2b,#2c1c20 58%,#1f171b)!important}
.k-announce .tt{font-size:19px;letter-spacing:-.02em}.wx .k-announce .tt,.wx.k-announce .tt{font-size:14px}
.k-announce .sub{color:#ffffffd1}
.k-announce .pad.r{flex-direction:row;align-items:center;gap:10px;padding:0 10px}.wx .k-announce .pad.r,.wx.k-announce .pad.r{gap:8px;padding:0 7px}
.k-announce .two{display:flex}
.k-announce .ph4{height:42px;border-radius:21px;padding:0 15px 0 12px;display:flex;align-items:center;justify-content:center;gap:8px;background:#ffffff1c;box-shadow:inset 0 1px 0 #ffffff1f;font-size:14.5px;font-weight:600;white-space:nowrap;flex:1 1 auto;min-width:0;overflow:hidden}.k-announce .ph4 span{overflow:hidden;text-overflow:ellipsis}
.wx .k-announce .ph4,.wx.k-announce .ph4{height:36px;border-radius:18px;font-size:12px;padding:0 5px;letter-spacing:-.01em}
.k-announce .key{flex:0 0 46px;padding:0}
.k-announce .mic{width:56px;height:56px;border-radius:50%;flex:none;display:grid;place-items:center;color:#fff;background:radial-gradient(circle at 50% 22%,#ff9d80,#f2674c 48%,#d0442c);box-shadow:0 4px 12px #0006,inset 0 1px 1px #ffffff80}.wx .k-announce .mic,.wx.k-announce .mic{width:42px;height:42px}
.k-announce .rm{flex:1 1 0;min-width:0;height:54px;border-radius:15px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:12.5px;font-weight:600;padding:0 3px}.wx .k-announce .rm,.wx.k-announce .rm{height:40px;font-size:11px}
.k-announce .rm span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.k-announce .rm.o{color:#fff;background:#f2674c4d;box-shadow:inset 0 0 0 1.5px #ff9d80}.k-announce .rm.x{color:#ffffffb8;box-shadow:inset 0 0 0 1px #ffffff1f}
.k-announce .bub{position:absolute;color:#4d2018;font-weight:600;line-height:1.15;display:flex;align-items:center;letter-spacing:-.02em}
.k-announce .to{position:absolute;text-align:right;color:#fff}
.k-intercom{background:#a87c36!important}.k-intercom.en1{background:#dcd6c8!important}
.k-intercom .lb{position:absolute;display:flex;align-items:center;justify-content:center;color:#f7f3e6}.k-intercom .lb .nm{letter-spacing:.005em;text-shadow:none;color:inherit}.wx .k-intercom .lb .nm,.wx.k-intercom .lb .nm{font-size:12px}
.k-intercom .sg{position:absolute;display:grid;place-items:center}
.k-intercom .en{position:absolute;text-align:center;font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wx .k-intercom .en,.wx.k-intercom .en{font-size:11px}`;
