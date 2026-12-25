// The still of the beams that guard the house, one for each door or window. The
// mock's drawing is "sa3beam" in tiles/safety.js.

import { html } from "lit";
import type { LiveEntity } from "../../live-tiles.js";
import { type LiveDraw, type LiveStill, clamp, isGone } from "../kit.js";
import { NO_ANSWER, didWords, drawing, f1, foot, guardCls, guardOf, lg, moves, pen, rg } from "./safety-kit.js";

export interface Beam { open: boolean; gone: boolean }
const MOST = 7;

/** One beam for each door or window; with more than seven one for each room, and
 * the last has the rest. */
export function beamsOf(all: readonly LiveEntity[], roomOf: (one: LiveEntity) => string | undefined): Beam[] {
  const beam = (list: readonly LiveEntity[]): Beam => ({ open: list.some((one) => one.state === "on"), gone: list.every(isGone) });
  if (all.length <= MOST) return all.map((one) => beam([one]));
  const rooms = new Map<string, LiveEntity[]>();
  for (const one of all) {
    const room = roomOf(one) ?? "";
    rooms.set(room, [...(rooms.get(room) ?? []), one]);
  }
  const groups = [...rooms.values()];
  return (groups.length <= MOST ? groups : [...groups.slice(0, MOST - 1), groups.slice(MOST - 1).flat()]).map(beam);
}

const WINDOW: LiveEntity = { entity_id: "binary_sensor.kitchen_window", state: "on", attributes: { device_class: "window" } };
const SHUT: LiveEntity = { entity_id: "binary_sensor.front_door", state: "off", attributes: { device_class: "door" } };
const SAMPLE = [SHUT, SHUT, WINDOW, SHUT, SHUT, SHUT, SHUT];

/** What stands open, in words. */
function openWords(t: LiveDraw, open: readonly LiveEntity[]): string {
  if (open.length === 0) return "All closed";
  if (open.length > 1) return `${open.length} are open`;
  if (t.sample) return "Kitchen window is open";
  const name = t.nameOf(open[0]!);
  return moves(open[0]!) ? didWords(open[0]!, name) : `${name} is open`;
}

const HOUSE = (g: (name: string) => string): string => `<path d="M-20 0h40v-5h-40zM-17 -5h34v-3.500h-34z" fill="url(#${g("p")})"/><path d="M-13.500 -8.500h27v-24h-27z" fill="url(#${g("p")})"/><path d="M-7 -10v-21M0 -10v-21M7 -10v-21" stroke="#4c515d" stroke-opacity=".45" stroke-width="2"/><path d="M-17 -32.500h34v-3.500h-34zM-21 -36h42v-5h-42z" fill="url(#${g("p")})"/><path d="M-21 -41h42" stroke="#fff" stroke-width="1" stroke-opacity=".8"/>
<circle cy="-62" r="42" fill="url(#${g("h")})"/><path d="M9 -78h6v-12h-6z" fill="#c98a2c"/><path d="M8 -91h8v3h-8z" fill="#ffe2a0"/><path d="M-17 -41V-66L0 -82L17 -66V-41z" fill="url(#${g("w")})"/><path d="M0 -89L-25 -65.500L-21.500 -61.500L0 -81.500L21.500 -61.500L25 -65.500z" fill="url(#${g("r")})"/><path d="M0 -89L-25 -65.500" stroke="#fff6da" stroke-width="1.200" stroke-linecap="round"/><path d="M-4 -41v-11a4 4 0 0 1 8 0v11z" fill="#6b430f"/><path d="M-13 -61h6.500v7h-6.500zM6.500 -61h6.500v7h-6.500zM-3 -70a3 3 0 0 1 6 0v3h-6z" fill="#fff8e2"/><path d="M-9.750 -61v7M-13 -57.500h6.500M9.750 -61v7M6.500 -57.500h6.500" stroke="#b97a22" stroke-width=".9"/>`;

export const laserbeams: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = guardOf(t, { mode: "on", way: "Night" });
  const g = pen();
  const all = t.sample ? SAMPLE : t.role("sensors");
  const beams = t.sample ? all.map((one): Beam => ({ open: one.state === "on", gone: false })) : beamsOf(all, t.roomOf);
  const n = beams.length;
  const open = all.filter((one) => one.state === "on");
  const lost = all.filter(isGone).length;
  const [w0, h0] = [b.w, b.h];
  const fl = h0 - (w ? 42 : 58);
  const top = w ? 11 : 17;
  const bot = fl - (w ? 8 : 14);
  const across = [2, 0, 4, 1, 6, 3, 5].filter((x) => x < n);
  const at = (k: number) => (n === 1 ? (top + bot) / 2 : top + ((bot - top) * k) / (n - 1));
  // With the alarm off all beams are out; while leaving they come on one by one.
  const op = s.gone || s.mode === "off" ? 1 : s.mode === "wait" ? (s.left === undefined ? 0.6 : (s.left / s.all) * 0.96) : 0;
  const beam = (d: Beam, i: number): string => {
    const y1 = at(i);
    const y2 = at(across[i]!);
    const x1 = w ? 9 : 14;
    const x2 = w0 - x1;
    const cut = d.open ? 0.72 : 1;
    const ex = x1 + (x2 - x1) * cut;
    const ey = y1 + (y2 - y1) * cut;
    const o = d.gone ? 0 : clamp((1 - op) * (n + 1.5) - i, 0, 1);
    const ray = (color: string, opacity: number, wide: number) => `<path d="M${f1(x1)} ${f1(y1)}L${f1(ex)} ${f1(ey)}" stroke="${color}" stroke-opacity="${opacity}" stroke-width="${wide}" stroke-linecap="round"/>`;
    const c = o < 0.1 ? "#5c5f69" : d.open ? "#ffb340" : "#ff4a50";
    const end = (x: number, y: number, k: number) => `<rect x="${f1(x - (w ? 3.5 : 5))}" y="${f1(y - (w ? 2.5 : 3.5))}" width="${w ? 7 : 10}" height="${w ? 5 : 7}" rx="${w ? 1.6 : 2.2}" fill="#3b3e48" stroke="#ffffff38" stroke-width=".7"/><circle cx="${f1(x + k * (w ? 1.5 : 2.4))}" cy="${f1(y)}" r="${w ? 1.3 : 1.8}" fill="${c}"/>`;
    const gray = d.gone ? `<path d="M${f1(x1)} ${f1(y1)}L${f1(x2)} ${f1(y2)}" stroke="#8b909b" stroke-opacity=".5" stroke-width="${w ? 1 : 1.4}" stroke-dasharray="3 5"/>` : "";
    return `${gray}<g opacity="${f1(o)}">${ray("#ff2d3a", 0.14, w ? 5 : 7)}${ray("#ff3b46", 0.6, w ? 2 : 2.6)}${ray("#ffd9d6", 1, w ? 0.7 : 0.9)}${d.open ? `<path d="M${f1(ex)} ${f1(ey)}L${f1(x2)} ${f1(y2)}" stroke="#ffb340" stroke-opacity=".75" stroke-width="1.2" stroke-dasharray=".5 5" stroke-linecap="round"/><circle cx="${f1(ex)}" cy="${f1(ey)}" r="${w ? 8 : 12}" fill="url(#${g("a")})"/>` : ""}</g>${end(x1, y1, 1)}${end(x2, y2, -1)}`;
  };
  const cx = w0 / 2;
  const z = (fl - (w ? 5 : 12)) / 93;
  const back = `<defs>${rg(g("a"), [[0, "#fff1d0"], [0.25, "#ffb340", 0.8], [1, "#ffb340", 0]])}${lg(g("s"), [[0, "#fff3d6", 0.3], [1, "#fff3d6", 0.04]])}${lg(g("p"), [[0, "#8d929f"], [0.3, "#eceef2"], [0.62, "#b4b9c4"], [1, "#696e7b"]], 'x2="1" y2="0"')}${rg(g("f"), [[0, "#fff3d6", 0.34], [1, "#fff3d6", 0]])}${lg(g("w"), [[0, "#ffe9ae"], [0.5, "#efb950"], [1, "#b97a22"]], 'x2="1" y2="1"')}${lg(g("r"), [[0, "#fff1c9"], [0.5, "#d99a35"], [1, "#8f5a17"]], 'x2="1" y2="1"')}${rg(g("h"), [[0, "#ffd27a", 0.5], [1, "#ffd27a", 0]])}</defs><path d="M${f1(cx - 9)} 0h18l${w ? 24 : 40} ${f1(fl)}h-${w ? 66 : 98}z" fill="url(#${g("s")})"/><path d="M0 ${f1(fl)}H${f1(w0)}V${f1(h0)}H0z" fill="#000" opacity=".34"/><ellipse cx="${f1(cx)}" cy="${f1(fl + 1)}" rx="${w ? 44 : 74}" ry="${w ? 5 : 8}" fill="url(#${g("f")})"/>`;
  const layer = (odd: number) => beams.map((d, i) => (i % 2 === odd ? beam(d, i) : "")).join("");
  const count = `${all.length - open.length - lost} of ${all.length} closed`;
  const said = s.gone ? [NO_ANSWER] : s.mode === "ring" ? ["The alarm is ringing", "The alarm rings"]
    : s.mode === "wait" ? [s.left === undefined ? "Leaving" : `${s.left} s to leave`]
      : s.mode === "come" ? [s.left === undefined ? "Turn it off" : `Turn it off, ${s.left} s`]
        : s.mode === "off" ? w ? ["The beams are off"] : ["The beams are off, tap to turn on", "The beams are off"]
          : n === 0 ? [s.way] : lost > 0 ? [`${s.way}, ${count}, ${lost} ${lost === 1 ? "does" : "do"} not answer`, `${lost} ${lost === 1 ? "does" : "do"} not answer`]
            : w ? [count] : [`${s.way}, ${count}`, count];
  const title = s.mode === "ring" && !s.gone ? s.cause ?? "Alarm!" : n === 0 ? ["Add your doors and windows", "Add your doors"] : lost === all.length ? "Not known" : openWords(t, open);
  return { cls: guardCls(s), body: html`${drawing(b, `${back}${layer(1)}<g transform="translate(${f1(cx)} ${f1(fl)}) scale(${z.toFixed(3)})">${HOUSE(g)}</g>${layer(0)}`)}${foot(t, title, said, s.slides)}` };
};

export const SAFETY_BEAMS_STYLES = `
.k-laserbeams{background:linear-gradient(#17181f,#0f1015)!important}.k-laserbeams.ring{background:linear-gradient(#7d1420,#2a0a10)!important}`;
