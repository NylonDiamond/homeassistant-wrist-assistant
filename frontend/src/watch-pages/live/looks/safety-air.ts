// The stills of the smoke detector on the ceiling and a puddle for a leak. The
// mock's drawings are "sa3smoke" and "sa3pud" in tiles/safety.js.

import { html, nothing } from "lit";
import type { LiveEntity } from "../../live-tiles.js";
import { spanWords } from "../around.js";
import { type LiveDraw, type LiveStill, clamp, isGone, numberOf } from "../kit.js";
import { minutesSince } from "../words.js";
import { NO_ANSWER, SILENT, called, chevrons, cls, drawing, f1, foot, isOn, lg, middle, pen, rg, small, two } from "./safety-kit.js";

// ── carbon monoxide ──────────────────────────────────────────────────────

const PPM: Readonly<Record<string, number>> = { ppm: 1, ppb: 1000, "mg/m³": 1.15, "mg/m3": 1.15, "µg/m³": 1150, "μg/m³": 1150, "ug/m3": 1150 };
/** Carbon monoxide in ppm, whatever a sensor counts it in. */
export function ppmOf(entity: LiveEntity | undefined): number | undefined {
  const value = isGone(entity) ? undefined : numberOf(entity);
  return value === undefined ? undefined : value / (PPM[String(entity?.attributes?.unit_of_measurement ?? "ppm").trim()] ?? 1);
}

// ── the detector on the ceiling ──────────────────────────────────────────

const DETECTOR = /\b(smoke|heat|detector|sensor|alarm)\b/gi;
/** The name of the room something is in, for the middle of a sentence. */
const placeOf = (t: LiveDraw, name: string): string => small((t.entity === undefined ? undefined : t.roomOf(t.entity)) ?? name);

export const smokelamp: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const g = pen();
  const gone = !t.sample && isGone(t.entity);
  const on = !gone && isOn(t.entity);
  const heat = t.entity?.attributes?.device_class === "heat";
  const cell = t.role("battery")[0];
  const charge = isGone(cell) ? undefined : numberOf(cell);
  const weak = !gone && !on && (charge === undefined ? isOn(cell) : charge < 15);
  const [w0, h0, low] = [b.w, b.h, b.low];
  const R = low ? h0 * 0.36 : Math.min(w0 * 0.385, h0 * (w ? 0.27 : 0.26));
  const cx = low ? h0 * 0.55 : w0 / 2;
  const cy = low ? h0 / 2 : (h0 - (w ? 38 : 50)) / 2 + (w ? 2 : 3);
  const c = on ? "#ff3b30" : gone ? "#5c616b" : weak ? "#ffb340" : "#4be07d";
  const [lx, ly] = [cx + R * 0.3, cy + R * 0.3];
  const [x, y] = [f1(cx), f1(cy)];
  const smoke = on && !heat ? [[0.2, 1.12, 0.36], [0.8, 1.16, 0.38], [0.5, 1.2, 0.34], [-0.08, 0.86, 0.3], [1.08, 0.8, 0.32], [-0.1, 0.52, 0.24], [1.1, 0.44, 0.24]].map(([sx, sy, r]) => `<circle cx="${f1(w0 * sx!)}" cy="${f1(h0 * sy! * (low ? 1 : 0.82))}" r="${f1(Math.min(w0, h0 * 1.4) * r! * (low ? 0.9 : 1.5))}" fill="url(#${g("w")})"/>`).join("") : "";
  const picture = drawing(b, `<defs>${rg(g("a"), [[0, "#ffffff"], [0.6, "#e4e6ea"], [0.9, "#b3b7bf"], [1, "#8c919b"]], 'cx=".4" cy=".34" r=".78"')}${rg(g("b"), [[0, "#fbfbfc"], [1, "#c4c8cf"]], 'cx=".4" cy=".34" r=".8"')}${rg(g("l"), [[0, c, 0.95], [0.3, c, 0.5], [1, c, 0]])}${rg(g("w"), [[0, "#1d0508", 0.62], [0.35, "#1d0508", 0.42], [0.7, "#1d0508", 0.14], [1, "#1d0508", 0]])}</defs>
${smoke}${on ? [1.2, 1.45].map((r, i) => `<circle cx="${x}" cy="${y}" r="${f1(R * r)}" fill="none" stroke="#ffd0c8" stroke-opacity="${i === 0 ? 0.55 : 0.22}" stroke-width="${low || w ? 2 : 3}"/>`).join("") : ""}
<ellipse cx="${f1(cx + R * 0.08)}" cy="${f1(cy + R * 0.16)}" rx="${f1(R * 1.07)}" ry="${f1(R * 1.05)}" fill="#0005"/><circle cx="${x}" cy="${y}" r="${f1(R)}" fill="url(#${g("a")})"/><circle cx="${x}" cy="${y}" r="${f1(R * 0.93)}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width=".8"/>
<circle cx="${x}" cy="${y}" r="${f1(R * 0.76)}" fill="none" stroke="#3a3d45" stroke-width="${f1(R * 0.13)}" stroke-dasharray="${(R * 0.76 * 0.2244 * 0.62).toFixed(2)} ${(R * 0.76 * 0.2244 * 0.38).toFixed(2)}" opacity=".78"/><circle cx="${x}" cy="${y}" r="${f1(R * 0.6)}" fill="url(#${g("b")})" stroke="#0002"/><circle cx="${f1(cx - R * 0.08)}" cy="${f1(cy - R * 0.06)}" r="${f1(R * 0.2)}" fill="#e9ebee" stroke="#9ca1ab" stroke-width=".8"/>
${gone ? "" : `<circle cx="${f1(lx)}" cy="${f1(ly)}" r="${f1(R * 0.44)}" fill="url(#${g("l")})" opacity="${on ? 1 : 0.45}"/>`}<circle cx="${f1(lx)}" cy="${f1(ly)}" r="${low ? 2 : w ? 2.4 : 3.4}" fill="${c}"/>`);
  // "Smoke" alone, in the kitchen, is "Kitchen".
  const bare = called(t, "Kitchen", DETECTOR);
  const name = bare.replace(DETECTOR, "").trim() === "" ? (t.entity === undefined ? undefined : t.roomOf(t.entity)) ?? bare : bare;
  const danger = heat ? "Too hot!" : "Smoke!";
  const title = on ? (w0 > 240 && !heat ? [`Smoke in the ${placeOf(t, name)}`, danger] : danger) : name;
  const say = gone ? SILENT : on ? (w0 > 240 ? "Get out, then call" : name) : weak ? ["Battery low", "Battery"] : heat ? "No heat" : w && !low && w0 < 80 ? "Clear" : "No smoke";
  if (low) return { cls: cls(gone, on && "on"), body: html`${picture}<div class="pad r" style=${`padding-left:${f1(h0 * 1.1 + 4)}px`}><div class="col sp">${two(w, title, say, w0 - h0 * 1.1 - 4 - (w ? 10 : 14))}</div></div>` };
  return { cls: cls(gone, on && "on"), body: html`${picture}${on ? html`<div class="foot" style="opacity:.6"></div>` : nothing}${middle(t, title, say)}` };
};

// ── a puddle on the floor ────────────────────────────────────────────────

const LEAK = /\b(water leak|leak|leakage|moisture|sensor|detector)\b/gi;

export const puddle: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const g = pen();
  const gone = !t.sample && isGone(t.entity);
  const wet = t.sample || (!gone && isOn(t.entity));
  const minutes = t.sample ? 12 : minutesSince(t.entity);
  // The main water: off only when Home Assistant says so.
  const main = t.role("water")[0];
  const flow = t.sample ? "open" : isGone(main) ? undefined : main!.state;
  const shut = flow === "closed" || (flow === "off" && main?.entity_id.startsWith("switch.") === true);
  const closing = flow === "closing";
  const [w0, h0, low] = [b.w, b.h, b.low];
  const q = wet ? clamp(0.55 + ((minutes ?? 6) / 12) * 0.45, 0.55, 1.08) : 0;
  const hz = low ? -6 : h0 * 0.2;
  const cx = low ? h0 * 0.68 : w0 * (w && w0 > 150 ? 0.56 : 0.5);
  const cy = low ? h0 * 0.55 : h0 * (w ? 0.49 : 0.515);
  const rx = low ? h0 * 0.56 : w0 * (w0 > 300 ? 0.36 : 0.41);
  const ry = low ? h0 * 0.28 : h0 * (w ? 0.17 : 0.165);
  let tiles = "";
  const vx = w0 / 2;
  for (let i = -9; i <= 9; i++) tiles += `M${f1(vx + i * w0 * 0.075)} ${f1(hz)}L${f1(vx + i * w0 * 0.28)} ${f1(h0 + 4)}`;
  for (let j = 1; j < 6; j++) tiles += `M0 ${f1(hz + (h0 - hz) * (j / 6) ** 1.55)}H${f1(w0)}`;
  let blob = "";
  for (let i = 0; i < 90; i++) {
    const a = (i * Math.PI) / 45;
    const r = 0.96 + 0.045 * Math.sin(2 * a + 2.9) + 0.035 * Math.sin(3 * a + 3.3) + 0.045 * Math.sin(5 * a + 0.6) + 0.018 * Math.sin(8 * a + 2);
    blob += `${i ? "L" : "M"}${f1(cx + rx * r * Math.cos(a))} ${f1(cy + ry * r * Math.sin(a))}`;
  }
  blob += "z";
  // On a short watch tile the button is over that side.
  const [px, py, pr] = [cx + rx * (w && !low && h0 < 84 ? 0.02 : 0.42), cy + ry * 0.12, low ? 6 : w ? 8 : 12];
  const [dx, dy] = [cx - rx * 0.36, cy + ry * 0.02];
  const drops = wet && !shut && !low ? `<ellipse cx="${f1(dx)}" cy="${f1(dy)}" rx="${f1(rx * 0.3)}" ry="${f1(ry * 0.3)}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.600"/><ellipse cx="${f1(dx)}" cy="${f1(dy)}" rx="${f1(rx * 0.14)}" ry="${f1(ry * 0.14)}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.300"/>` : "";
  const picture = drawing(b, `<defs>${lg(g("w"), [[0, "#3a404b"], [1, "#2a2e37"]])}${lg(g("f"), [[0, "#4a515d"], [1, "#79818f"]])}${lg(g("p"), [[0, "#bfe2f5", 0.62], [0.32, "#4f9cc9", 0.55], [0.7, "#1c5f8e", 0.6], [1, "#2b7fb3", 0.7]])}${lg(g("e"), [[0, "#ffffff", 0.25], [0.5, "#ffffff", 0.12], [0.8, "#ffffff", 0.6], [1, "#ffffff", 0.95]])}${rg(g("h"), [[0, "#e6f6ff", 0.6], [1, "#e6f6ff", 0]])}${rg(g("d"), [[0, "#ffffff"], [0.7, "#dfe3e8"], [1, "#a3a9b4"]], 'cx=".4" cy=".3" r=".8"')}<clipPath id="${g("c")}"><path d="${blob}"/></clipPath></defs><rect width="${f1(w0)}" height="${f1(h0)}" fill="url(#${g("f")})"/><path d="${tiles}" stroke="#3b424e" stroke-width="${w ? 1 : 1.5}" fill="none"/><rect width="${f1(w0)}" height="${f1(Math.max(0, hz))}" fill="url(#${g("w")})"/>${low ? "" : `<rect y="${f1(hz - (w ? 5 : 8))}" width="${f1(w0)}" height="${w ? 5 : 8}" fill="#a9afba"/><rect y="${f1(hz)}" width="${f1(w0)}" height="${w ? 4 : 7}" fill="#0004"/>`}
${wet ? `<g transform="translate(${f1(cx)} ${f1(cy)}) scale(${q.toFixed(3)}) translate(${f1(-cx)} ${f1(-cy)})"><path d="${blob}" fill="#0005" transform="translate(0 2.500)"/><path d="${blob}" fill="url(#${g("p")})"/><g clip-path="url(#${g("c")})"><ellipse cx="${f1(cx - rx * 0.2)}" cy="${f1(cy - ry * 0.62)}" rx="${f1(rx * 0.55)}" ry="${f1(ry * 0.2)}" fill="url(#${g("h")})"/><ellipse cx="${f1(cx + rx * 0.42)}" cy="${f1(cy - ry * 0.34)}" rx="${f1(rx * 0.3)}" ry="${f1(ry * 0.1)}" fill="url(#${g("h")})"/><ellipse cx="${f1(cx - rx * 0.05)}" cy="${f1(cy + ry * 0.72)}" rx="${f1(rx * 0.5)}" ry="${f1(ry * 0.14)}" fill="url(#${g("h")})"/></g><path d="${blob}" fill="none" stroke="url(#${g("e")})" stroke-width="${w ? 1.2 : 1.7}"/>${[[-1.08, -0.75, 0.06], [1.08, 1, 0.045], [-0.98, 1.18, 0.05]].map(([x, y, z]) => `<ellipse cx="${f1(cx + rx * x!)}" cy="${f1(cy + ry * y!)}" rx="${f1(rx * z!)}" ry="${f1(rx * z! * 0.5)}" fill="#8fcdf0" fill-opacity=".75"/>`).join("")}</g>` : ""}${drops}
<ellipse cx="${f1(px + 1)}" cy="${f1(py + pr * 0.38)}" rx="${f1(pr * 1.08)}" ry="${f1(pr * 0.62)}" fill="#0005"/><path d="M${f1(px - pr)} ${f1(py - pr * 0.12)}v${f1(pr * 0.3)}a${f1(pr)} ${f1(pr * 0.56)} 0 0 0 ${f1(pr * 2)} 0v${f1(-pr * 0.3)}z" fill="#aab0bb"/><ellipse cx="${f1(px)}" cy="${f1(py - pr * 0.12)}" rx="${f1(pr)}" ry="${f1(pr * 0.56)}" fill="url(#${g("d")})"/><ellipse cx="${f1(px)}" cy="${f1(py - pr * 0.12)}" rx="${f1(pr * 0.2)}" ry="${f1(pr * 0.12)}" fill="${gone ? "#8b909b" : wet ? "#ff453a" : "#4be07d"}"/>`);
  const name = called(t, "Kitchen sink", LEAK);
  const ago = minutes === undefined ? undefined : spanWords(minutes);
  const say = gone ? [NO_ANSWER] : closing ? ["Shutting off"] : shut ? (wet ? ["The water is off", "Water is off"] : ["Dry, the water is off", "Dry, water off", "Dry"])
    : !wet ? ["Dry"] : ago === undefined ? ["Wet"] : w || low ? [`Wet ${ago}`] : [`Wet for ${ago}`, `Wet ${ago}`];
  if (low) {
    const left = h0 * 1.35;
    return { cls: cls(gone), body: html`${picture}<div class="sfg"></div><div class="pad r" style=${`padding-left:${f1(left)}px`}><div class="col sp">${two(w, name, say, w0 - left - (w ? 10 : 14) - (shut && !gone ? 31 : 0))}</div>${shut && !gone ? chevrons(t) : nothing}</div>` };
  }
  const button = wet && !shut && flow !== undefined ? html`<div class="sfb" style=${`right:${w ? 7 : 11}px;top:${w ? 7 : 11}px`}><div class="btn" style=${`padding:0 ${w ? 11 : 14}px`}>Shut off</div></div>` : nothing;
  return { cls: cls(gone), body: html`${picture}<div class="foot" style=${`height:${w ? 46 : 70}px`}></div>${button}${foot(t, name, say, shut && !gone)}` };
};

export const SAFETY_AIR_STYLES = `
.k-smokelamp{background:linear-gradient(170deg,#565b66,#30343c 70%,#25282f)!important}.k-smokelamp.on{background:linear-gradient(170deg,#f0523f,#a5121f)!important}
.k-puddle{background:#23262d!important}.k-puddle .btn{background:#10151ce0;box-shadow:inset 0 0 0 1px #ffffff40;color:#fff}.k-puddle .sfb{position:absolute;z-index:3}.k-puddle .sfg{position:absolute;inset:0;background:linear-gradient(90deg,transparent 28%,#2b303a 48%)}`;
