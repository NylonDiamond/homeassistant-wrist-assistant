// The stills of a canary for the air, the smoke detector on the ceiling, and a
// puddle for a leak. The mock's drawings are "sa3bird", "sa3smoke" and "sa3pud"
// in tiles/safety.js.

import { html, nothing } from "lit";
import type { LiveEntity } from "../../live-tiles.js";
import { bareName, spanWords } from "../around.js";
import { type LiveDraw, type LiveStill, clamp, isGone, numberOf } from "../kit.js";
import { digits, minutesSince } from "../words.js";
import { NO_ANSWER, SILENT, called, chevrons, cls, drawing, f1, foot, isOn, lg, middle, pen, rg, small, two } from "./safety-kit.js";

// ── a canary for the air ─────────────────────────────────────────────────

const PPM: Readonly<Record<string, number>> = { ppm: 1, ppb: 1000, "mg/m³": 1.15, "mg/m3": 1.15, "µg/m³": 1150, "μg/m³": 1150, "ug/m3": 1150 };
/** Carbon monoxide in ppm, whatever a sensor counts it in. */
export function ppmOf(entity: LiveEntity | undefined): number | undefined {
  const value = isGone(entity) ? undefined : numberOf(entity);
  return value === undefined ? undefined : value / (PPM[String(entity?.attributes?.unit_of_measurement ?? "ppm").trim()] ?? 1);
}

export const canary: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const g = pen();
  const own = t.entity;
  const says = own?.entity_id.startsWith("sensor.") === true ? undefined : own;
  const ppm = t.sample ? 0 : ppmOf(says === undefined ? own : t.role("level")[0]);
  const gone = !t.sample && isGone(own);
  const limit = Number(t.option("high")) || 30;
  const bad = !gone && (isOn(says) || (ppm !== undefined && ppm > limit));
  // Under the limit and over 9 ppm it is neither: the bird sits still.
  const some = !gone && !bad && ppm !== undefined && ppm > 9;
  const gas = own?.attributes?.device_class === "gas";
  const [w0, h0] = [b.w, b.h];
  const k = (h0 - (w ? 36 : 52)) / 132;
  const cx = w0 / 2;
  const wires = [-0.92, -0.62, -0.31, 0, 0.31, 0.62, 0.92].map((u) => `<path d="M${f1(u * 44)} 116V52C${f1(u * 44)} 30 ${f1(u * 26)} 14 0 10" fill="none"/>`).join("");
  const bird = bad
    ? `<path d="M-4 74C-12 60 -14 42 -8 26C-3 30 0 35 2 40C5 38 8 39 9 42C12 52 10 64 6 72Z" fill="#e0a51c" stroke="#b97c10" stroke-width=".8"/><path d="M-20 82C-29 84 -37 90 -41 97C-31 99 -19 95 -11 89Z" fill="#d99a18"/><path d="M-24 80C-22 68 -8 62 4 62C6 52 14 46 23 48C32 50 35 58 32 66C28 76 24 84 14 89C2 95 -14 94 -21 88C-24 86 -25 83 -24 80Z" fill="url(#${g("b")})"/><path d="M6 78C-6 74 -20 62 -27 44C-22 44 -17 46 -13 49C-13 45 -10 42 -6 43C2 50 12 62 15 72C14 77 10 79 6 78Z" fill="#ffe27a" stroke="#c98a10" stroke-width="1"/><path d="M-13 49C-8 56 -2 62 4 66M-20 52C-14 60 -6 67 2 71" fill="none" stroke="#c98a10" stroke-width="1" stroke-linecap="round"/><path d="M31 55L42 52L33 60ZM33 60L41 65L31 63Z" fill="#ff9b3c"/><circle cx="25" cy="56" r="2.700" fill="#20150a"/><circle cx="26" cy="55" r=".9" fill="#fff"/>`
    : `<path d="M-14 84C-22 92 -28 103 -30 112C-23 109 -13 101 -6 93Z" fill="#d99a18"/><path d="M-20 78C-20 62 -8 54 3 53C3 42 11 35 20 36C29 37 33 45 31 53C30 60 30 68 26 76C20 89 4 96 -8 92C-16 90 -20 85 -20 78Z" fill="url(#${g("b")})"/><path d="M-19 80C-16 66 -4 62 6 66C10 78 2 88 -12 91C-17 89 -19 85 -19 80Z" fill="#e6ad22"/><path d="M-15 84C-8 84 0 80 5 73M-12 88C-6 88 -1 85 3 80" fill="none" stroke="#a87410" stroke-width="1.200" stroke-linecap="round"/><path d="M29 44L39 47L30 51Z" fill="#ff9b3c"/><circle cx="23.500" cy="44" r="2.300" fill="#20150a"/><circle cx="24.300" cy="43.200" r=".8" fill="#fff"/><path d="M4 92V99M11 89V99" stroke="#e08a3a" stroke-width="2" stroke-linecap="round"/>`;
  const picture = drawing(b, `<defs>${rg(g("b"), [[0, "#fff0a0"], [0.5, "#ffd23f"], [1, "#eea91b"]], 'cx=".6" cy=".25" r=".9"')}${lg(g("w"), [[0, "#fff0c4"], [0.5, "#d7a956"], [1, "#a87a34"]])}${rg(g("s"), [[0, "#fff", bad ? 0.3 : 0.26], [1, "#fff", 0]])}</defs><circle cx="${f1(cx)}" cy="${f1((w ? 4 : 8) + 62 * k)}" r="${f1(86 * k)}" fill="url(#${g("s")})"/><g transform="translate(${f1(cx)} ${w ? 3 : 7}) scale(${k.toFixed(3)})">
<path d="M0 -2V10" stroke="#e8c47c" stroke-width="2.400"/><circle cx="0" cy="5" r="4.500" fill="none" stroke="#e8c47c" stroke-width="2.200"/><g stroke="#8a6a35" stroke-opacity=".75" stroke-width="1.200"><path d="M-30 116V54C-30 34 -18 18 0 10M30 116V54C30 34 18 18 0 10M12 116V52C12 34 8 18 0 10M-12 116V52C-12 34 -8 18 0 10" fill="none"/></g>
<path d="M-38 100H38" stroke="#9b6a3c" stroke-width="4.500" stroke-linecap="round"/>${bird}<g stroke="url(#${g("w")})" stroke-width="${w ? 1.9 : 1.7}">${wires}</g><path d="M-41 70H41" stroke="#e8c47c" stroke-width="1.500"/><path d="M-46 116H46Q50 116 50 120V126Q50 130 46 130H-46Q-50 130 -50 126V120Q-50 116 -46 116z" fill="url(#${g("w")})"/></g>`);
  // It sings only while the air is safe.
  const notes = bad || some || gone ? nothing : [[29, 6, 13, 0.9], [40, -2, 10, 0.5]].map(([x, y, z, o]) => html`<div class="nt" style=${`left:${f1(cx + x! * k)}px;top:${f1((w ? 3 : 7) + y! * k)}px;opacity:${o}`}>${t.symbol("music.note", Math.max(6, Math.round(z! * k)))}</div>`);
  const wide = w0 > 130;
  const shown = ppm === undefined ? undefined : digits(ppm, ppm < 10 && ppm % 1 !== 0 ? 1 : 0);
  // What a gas sensor found is no number of carbon monoxide.
  const byGas = gas && isOn(says);
  const [name, sub]: [string | string[], string[]] = gone ? ["Not sure", [...SILENT]]
    : bad ? [w ? "Go out" : "Go outside", shown === undefined || byGas ? [gas ? "Gas" : "Carbon monoxide", gas ? "Gas" : "CO"] : [`Carbon monoxide ${shown}`, `CO ${shown} ppm`, `${shown} ppm`]]
      : some ? [[`CO ${shown} ppm`, `${shown} ppm`], ["Not dangerous yet, air the room", "Air the room", "Open up"]]
        : [w ? "Good air" : wide ? "The air is safe" : "Air is safe", shown === undefined ? [gas ? "No gas found" : "No CO found", gas ? "No gas" : "No CO"] : [...(wide ? [`Carbon monoxide ${shown}`] : []), `CO ${shown} ppm`, `${shown} ppm`]];
  return { cls: cls(gone, bad && "bad"), body: html`${picture}${notes}<div class="foot" style="opacity:.8"></div>${middle(t, name, sub)}` };
};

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

/** Another sensor's name in a sentence: "Kitchen Smoke Alarm" is "kitchen". */
export const detectorName = (t: LiveDraw, one: LiveEntity): string => small(bareName(t.nameOf(one), /\b(smoke|heat|gas|carbon monoxide|co|water|leak|moisture|detector|sensor|alarm)\b/gi));

export const SAFETY_AIR_STYLES = `
.k-canary{background:linear-gradient(#2c5a55,#173330)!important}.k-canary.bad{background:linear-gradient(#e8503f,#8e1220)!important}.k-canary .nt{position:absolute}
.k-smokelamp{background:linear-gradient(170deg,#565b66,#30343c 70%,#25282f)!important}.k-smokelamp.on{background:linear-gradient(170deg,#f0523f,#a5121f)!important}
.k-puddle{background:#23262d!important}.k-puddle .btn{background:#10151ce0;box-shadow:inset 0 0 0 1px #ffffff40;color:#fff}.k-puddle .sfb{position:absolute;z-index:3}.k-puddle .sfg{position:absolute;inset:0;background:linear-gradient(90deg,transparent 28%,#2b303a 48%)}`;
