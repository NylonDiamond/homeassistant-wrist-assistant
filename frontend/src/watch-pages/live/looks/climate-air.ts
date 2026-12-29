// The stills of the looks of an air conditioner, a fan, a water heater, a
// humidifier and a purifier: the ribbons, the folding fan, the kettle, the
// fogged window and the far view. The mock's drawings are in tiles/climate.js.

import { html, nothing } from "lit";
import { type LiveEntity, liveHasWord } from "../../live-tiles.js";
import { tileKind } from "../../model.js";
import { choiceWords } from "../climate.js";
import { type LiveDraw, type LiveStill, artId, clamp, isGone, numberOf, valueWords } from "../kit.js";
import { widthOf } from "../switch-parts.js";
import { digits, listOf, plainName, textOf } from "../words.js";
import { F, INK, NA, lin, mix, nm, nowOf, picture, rad, rect, roomName, row, sub, targetWords, val, valSize, valueWidth, warmOf } from "./climate-parts.js";

const heard = (list: readonly LiveEntity[]): LiveEntity | undefined => list.find((one) => !isGone(one) && numberOf(one) !== undefined);

// ── ribbons on the air conditioner ───────────────────────────────────────

/** How hard it blows, 0 to 1, and what the unit says of its fan. */
export function blowOf(entity: LiveEntity | undefined): { hard: number; words: string } {
  const mode = textOf(entity, "fan_mode");
  const isAuto = (one: string) => /^auto/i.test(one);
  const speeds = listOf(entity, "fan_modes").filter((one) => !isAuto(one));
  if (mode === undefined) return { hard: 0.62, words: "" };
  const words = `Fan ${choiceWords(mode).toLowerCase()}`;
  const at = speeds.indexOf(mode);
  if (isAuto(mode) || at < 0) return { hard: 0.62, words };
  return { hard: speeds.length < 2 ? 1 : 0.34 + (0.66 * at) / (speeds.length - 1), words };
}

const acribbons: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = warmOf(t, { now: 76, target: 72, act: -1, mode: "Cool" });
  const on = !s.gone && !s.off;
  const blow = t.sample ? { hard: 0.62, words: "Fan low" } : blowOf(t.entity);
  // One that rests on Auto, or tells no speed, may not blow at all.
  const rests = on && textOf(t.entity, "hvac_action") === "idle" && (blow.words === "" || /auto/.test(blow.words));
  const q = !on ? 0 : rests ? 0.03 : blow.hard;
  const u = artId("clac");
  const m = w ? 10 : 16;
  const H = w ? 25 : 41;
  const n = b.w < (w ? 110 : 190) ? 7 : w ? 10 : 14;
  const x0 = w ? 24 : 42;
  const y0 = w ? 22 : 36;
  const Z = b.h - y0 - (w ? 45 : 55);
  const wide = w ? 2.6 : 4.2;
  const c = !on ? ["#8b8f98", "#50535b"] : s.act > 0 ? ["#ffb479", "#b9471c"] : s.act < 0 ? ["#9bd8ff", "#2a74bb"] : ["#c3ccd6", "#66717e"];
  const shades = Array.from({ length: 18 }, (_, i) => mix(c[1]!, c[0]!, i / 17));
  const M = 30;
  const T = 1;
  let ribbons = "";
  for (let i = 0; i < n; i++) {
    const phase = i * 1.1 + Math.sin(i * 4.7) * 0.5;
    const long = Z * (1 + q * 0.2) * (0.88 + 0.12 * Math.sin(i * 2.7));
    const points: [number, number, number][] = [];
    let x = x0 + ((b.w - 2 * x0 - q * (w ? 12 : 26)) * i) / (n - 1) - q * (w ? 4 : 8);
    let y = y0;
    for (let j = 0; j <= M; j++) {
      const f = j / M;
      const wave = Math.sin(T * (1.2 + q * 4.2) - f * (2.2 + q * 4) + phase);
      const an = q * (0.3 + 0.75 * f) * 0.95 + wave * (0.03 + q * 0.36) * (0.2 + f);
      points.push([x, y, an]);
      x += (Math.sin(an) * long) / M;
      y += (Math.cos(an) * long) / M;
    }
    const twist = (f: number) => Math.cos(f * (1 + q * 2.2) - T * (0.5 + q * 1.8) * (q > 0.02 ? 1 : 0) + phase * 1.3);
    const half = (f: number, a: number) => wide * (0.5 + 0.5 * Math.abs(a)) * (f > 0.93 ? 1 - (f - 0.93) * 3 : 1);
    const at = ([px, py, p]: [number, number, number], d: number) => `${F(px + Math.cos(p) * d)} ${F(py - Math.sin(p) * d)}`;
    const under: string[] = [];
    const turns = shades.map(() => "");
    for (let j = 0; j < M; j++) {
      const [a, z] = [twist(j / M), twist((j + 1) / M)];
      const [wa, wz] = [half(j / M, a), half((j + 1) / M, z)];
      const [one, two] = [points[j]!, points[j + 1]!];
      under.push(at(one, -wa * 0.9));
      under.unshift(at(one, wa * 0.9));
      turns[clamp(Math.floor(((a + z + 2) / 4) * 18), 0, 17)] += `M${at(one, -wa)}L${at(one, wa)}L${at(two, wz)}L${at(two, -wz)}z`;
    }
    ribbons += `<path d="M${under.join("L")}z" fill="${shades[9]}"/>${turns.map((d, j) => (d === "" ? "" : `<path d="${d}" fill="${shades[j]}" stroke="${shades[j]}" stroke-width=".35"/>`)).join("")}`;
  }
  const inset = m + (w ? 12 : 20);
  const set = on && s.target !== undefined ? targetWords(s, s.target) : "";
  const setSize = w ? 11 : 14;
  const px = b.w - 2 * inset - valueWidth(set, setSize) - 8;
  const fanSize = w ? 11 : 13;
  const fan = !on ? "" : [blow.words, choiceWords(blow.words.replace(/^Fan /, ""))].find((one) => widthOf(one, fanSize) <= px) ?? "";
  const now = nowOf(s);
  const small = b.w < (w ? 110 : 190);
  return {
    cls: s.gone ? NA : "",
    body: html`${picture(b, `<defs>${lin(`${u}b`, [[0, "#fdfdfc"], [0.55, "#e4e5e6"], [1, "#b9bcc1"]])}${lin(`${u}v`, [[0, "#0c0d10"], [1, "#3b3e45"]])}${lin(`${u}s`, [[0, "#000", 0.4], [1, "#000", 0]])}</defs>${rect(m + 4, H, b.w - 2 * m - 8, w ? 9 : 16, 0, `url(#${u}s)`)}${ribbons}<path d="M${m} 0H${F(b.w - m)}V${H - (w ? 9 : 14)}Q${F(b.w - m)} ${H} ${F(b.w - m - (w ? 9 : 14))} ${H}H${m + (w ? 9 : 14)}Q${m} ${H} ${m} ${H - (w ? 9 : 14)}z" fill="url(#${u}b)"/><path d="M${m} ${F(H * 0.62)}H${F(b.w - m)}" stroke="#0002"/>${rect(inset, H - (w ? 6.5 : 10), b.w - 2 * inset, w ? 4 : 6, 2, `url(#${u}v)`)}`)}<div class="un" style=${`left:${inset}px;right:${inset}px`}><span style="color:#5b626c">${fan}</span><b style=${`color:${s.act > 0 ? "#bf4414" : s.act < 0 ? "#1c6cb8" : "#4a5059"}`}>${set}</b></div><div class="ft"></div><div class="pad">${row(t, roomName(t), small ? [s.short, s.line] : [s.line, s.short], now === "" ? nothing : html`<div class="val ink">${now}</div>`, valueWidth(now, valSize(b)), { end: true, slides: s.slides })}</div>`,
  };
};

// ── folding fan: opens as far as it blows ────────────────────────────────

/** A fan's speed in percent; none while it runs as in a preset. */
export function fanOf(entity: LiveEntity | undefined): { gone: boolean; on: boolean; v: number | undefined; steps: boolean; words: string } {
  const on = entity?.state === "on";
  const steps = ((numberOf(entity, "supported_features") ?? 1) & 1) !== 0;
  const v = numberOf(entity, "percentage");
  const preset = textOf(entity, "preset_mode");
  return { gone: isGone(entity), on, steps, v: on && steps && v !== undefined && v > 0 ? Math.round(v) : undefined, words: !on ? "Off" : preset === undefined ? "On" : choiceWords(preset) };
}

const paperfan: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = t.sample ? { gone: false, on: true, steps: true, v: 70, words: "" } : fanOf(t.entity);
  const q = s.gone || !s.on ? 0 : s.v !== undefined ? s.v / 100 : s.steps ? 0.45 : 1;
  const u = artId("clfan");
  const px = b.w / 2;
  const py = b.h - (w ? 26 : 41);
  const R1 = Math.min(b.w / 2 - (w ? 6 : 9), py - (w ? 7 : 12));
  const r0 = R1 * 0.4;
  const n = w ? 13 : 17;
  const tot = ((9 + q * 153) * Math.PI) / 180;
  // Folded, it leans a little to the side.
  const lean = (1 - Math.min(1, q * 6)) * 0.5;
  const P = (r: number, a: number) => `${F(px + Math.sin(a) * r)} ${F(py - Math.cos(a) * r)}`;
  const A = (i: number) => -tot / 2 + (tot * i) / n + lean;
  let [ribs, bright, dark, edge, waves] = ["", "", "", "", ""];
  for (let i = 0; i < n; i++) {
    const [a, m, z] = [A(i), A(i + 0.5), A(i + 1)];
    bright += `M${P(r0, a)}L${P(R1, a)}L${P(R1 * 0.975, m)}L${P(r0 * 0.98, m)}z`;
    dark += `M${P(r0 * 0.98, m)}L${P(R1 * 0.975, m)}L${P(R1, z)}L${P(r0, z)}z`;
    edge += `${i === 0 ? "M" : "L"}${P(R1, a)}L${P(R1 * 0.975, m)}`;
    waves += `M${P(R1 * 0.83, a)}Q${P(R1 * 0.93, m)} ${P(R1 * 0.83, z)}M${P(R1 * 0.74, a)}Q${P(R1 * 0.84, m)} ${P(R1 * 0.74, z)}`;
    ribs += `M${P(R1 * 0.05, a)}L${P(r0 + 3, a)}`;
  }
  ribs += `M${P(R1 * 0.05, A(n))}L${P(r0 + 3, A(n))}`;
  edge += `L${P(R1, A(n))}`;
  const room = b.w - (w ? 20 : 28);
  const tall = b.h > b.w * 0.9;
  const words = s.gone ? "No answer" : s.v === undefined ? s.words : "";
  const wide = tall ? room : room * 0.5;
  const value = s.v !== undefined ? html`<div class="val ink">${valueWords(String(s.v), "%")}</div>` : s.gone ? sub(b, wide, ["No answer", "Offline"], { cls: "sub ink", style: INK }) : val(words, wide, valSize(b), "", "val ink");
  const taken = s.v !== undefined ? valueWidth(`${s.v}%`, valSize(b)) : Math.min(wide, valueWidth(words, s.gone ? (w ? 11.5 : 12.5) : valSize(b)));
  return {
    cls: s.gone ? NA : "",
    body: html`${picture(b, `<defs><radialGradient id="${u}l" gradientUnits="userSpaceOnUse" cx="${F(px)}" cy="${F(py)}" r="${F(R1)}"><stop offset=".4" stop-color="#0e3b4c"/><stop offset=".66" stop-color="#1d7f9c"/><stop offset=".9" stop-color="#58c3d8"/><stop offset="1" stop-color="#8fe0e6"/></radialGradient></defs><path d="${ribs}" stroke="#d8b777" stroke-width="${w ? 1.7 : 2.6}" stroke-linecap="round" fill="none"/><path d="${bright}${dark}" fill="url(#${u}l)"/><path d="${waves}" fill="none" stroke="#f1d79a" stroke-opacity="${F(Math.min(0.8, q * 3))}" stroke-width="${w ? 0.8 : 1.1}"/><path d="${dark}" fill="#021018" fill-opacity=".3"/><path d="${edge}" fill="none" stroke="#f1d79a" stroke-width="${w ? 1.2 : 1.8}" stroke-linejoin="round"/><path d="M${P(R1 * 0.02, A(0))}L${P(R1, A(0))}M${P(R1 * 0.02, A(n))}L${P(R1, A(n))}" stroke="#e9cc8d" stroke-width="${w ? 2.2 : 3.4}" stroke-linecap="round"/><circle cx="${F(px)}" cy="${F(py)}" r="${w ? 2.8 : 4.2}" fill="#fff3d2" stroke="#8d6a30"/>`)}${tall
      ? html`<div class="pad"><div style="display:flex;justify-content:flex-end">${value}</div><div class="end">${nm(b, t.name, room, "text-align:center", "nm ink")}</div></div>`
      : html`<div class="pad"><div class="end row" style="align-items:flex-end;justify-content:space-between">${nm(b, t.name, room - taken - 8, "", "nm ink")}${value}</div></div>`}`,
  };
};

// ── kettle: the heat climbs through the water ────────────────────────────

interface Kettle { gone: boolean; off: boolean; now: number | undefined; number: string; share: number; color: string; heats: boolean; steams: boolean; words: string[]; slides: boolean }

function kettleOf(t: LiveDraw): Kettle {
  const w = t.box.watch;
  const color = (v: number | undefined, celsius: boolean) => mix("#f59a3c", "#e2452c", v === undefined ? 0.5 : (v - (celsius ? 40.5 : 105)) / (celsius ? 19.5 : 35));
  const shareOf = (v: number, from: number, to: number) => (to > from ? clamp((v - from) / (to - from), 0, 1) : 1);
  const e = t.entity;
  const gone: Kettle = { gone: true, off: false, now: undefined, number: "", share: 0, color: "#3a3b41", heats: false, steams: false, words: ["No answer", "Offline"], slides: false };
  if (!t.sample && isGone(e)) return gone;
  if (!t.sample && tileKind(e!.entity_id) === "sensor") {
    const now = numberOf(e);
    if (now === undefined) return gone;
    const celsius = e!.attributes?.unit_of_measurement === "°C";
    const kettle = liveHasWord(plainName(e), ["kettle"]);
    const share = shareOf(now, celsius ? 15 : 60, kettle ? (celsius ? 100 : 212) : celsius ? 60 : 140);
    return { gone: false, off: false, now, number: `${digits(now, 0)}°`, share, color: color(now, celsius), heats: false, steams: share >= 0.86, words: [], slides: false };
  }
  const target = t.sample ? 125 : numberOf(e, "temperature");
  const now = t.sample ? 112 : numberOf(e, "current_temperature");
  const off = !t.sample && e!.state === "off";
  const celsius = (numberOf(e, "max_temp") ?? (t.sample ? 140 : target ?? now ?? 140)) <= 85;
  const power = t.sample ? undefined : numberOf(heard(t.role("power")));
  // A tank rests a few degrees low.
  const slack = celsius ? 3 : 6;
  const heats = !off && (power !== undefined ? power > 20 : now !== undefined && target !== undefined && target - now > slack);
  const share = now === undefined ? 1 : target === undefined ? 0.5 : shareOf(now, celsius ? 15.5 : 60, target);
  const to = target === undefined ? undefined : `${digits(target, celsius ? 1 : 0)}°`;
  const ready = now !== undefined && target !== undefined && target - now <= slack;
  const words = off ? ["Off"] : heats && to !== undefined ? (w ? [`To ${to}`] : [`Heating to ${to}`, `To ${to}`]) : ready ? (w ? ["Ready"] : ["Hot and ready", "Ready"]) : to === undefined ? ["On"] : w ? [`At ${to}`] : [`Set to ${to}`, `At ${to}`];
  return { gone: false, off, now, number: now === undefined ? "" : `${digits(now, 0)}°`, share, color: color(target, celsius), heats, steams: now !== undefined && !off && share >= 0.86, words, slides: target !== undefined };
}

const GLASS = "M-27 -40C-31 -14 -44 6 -43 32Q-42 43 -32 43H32Q42 43 43 32C44 6 31 -14 27 -40z";
const BUBBLES = [[-26, 2.2, 22], [-9, 3, 4], [6, 1.8, -8], [19, 2.6, 28], [30, 2, 12]] as const;

const glasskettle: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = kettleOf(t);
  const u = artId("clket");
  const k = Math.min((b.w - (w ? 10 : 26)) / 118, (b.h - (w ? 52 : 66)) / (w ? 112 : 118));
  const [cx, cy] = [b.w / 2 - 3 * k, (w ? 5 : 14) + 63 * k];
  const f = s.share;
  const HC = s.color;
  const top = -20;
  const size = s.number === "" ? 0 : Math.min((w ? 18 : 30) / k, 76 / widthOf(s.number, 1));
  const px = b.w - (w ? 20 : 28);
  // A calm color for the target alone, where nobody says how warm it is.
  const water = s.now === undefined && !s.gone
    ? `<stop offset="0" stop-color="${mix(HC, "#ffffff", 0.12)}"/><stop offset="1" stop-color="${mix(HC, "#7a1c12", 0.35)}"/>`
    : `<stop offset="0" stop-color="${mix("#5fa8d8", HC, (f - 0.75) * 4)}"/><stop offset="${F(Math.max(0, 1 - f - 0.22) * 100)}%" stop-color="${mix("#4b95cc", HC, (f - 0.8) * 5)}"/><stop offset="${F(Math.min(1, 1 - f + 0.2) * 100)}%" stop-color="${HC}"/><stop offset="1" stop-color="${f < 0.02 ? "#3f7fb4" : mix(HC, "#7a1c12", 0.35)}"/>`;
  return {
    cls: s.gone ? NA : "",
    body: html`${picture(b, `<defs><clipPath id="${u}c"><path d="${GLASS}"/></clipPath><linearGradient id="${u}w" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${top}" y2="43">${water}</linearGradient>${lin(`${u}g`, [[0, "#fff", 0.45], [0.13, "#fff", 0.1], [0.5, "#fff", 0.02], [0.86, "#fff", 0.05], [1, "#fff", 0.3]], false)}${lin(`${u}k`, [[0, "#565a63"], [0.45, "#2b2d33"], [1, "#17181c"]])}${rad(`${u}o`, [[0, HC, 0.75], [1, HC, 0]])}</defs>
<g transform="translate(${F(cx)} ${F(cy)}) scale(${k.toFixed(3)})">${s.heats ? `<ellipse cx="0" cy="52" rx="66" ry="15" fill="url(#${u}o)"/>` : ""}
${s.steams ? [-2, 8, 17].map((x) => `<path d="M${x - 50} -46q-5 -6 0 -11t0 -11" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.4" stroke-linecap="round"/>`).join("") : ""}
<path d="M27 -33C40 -40 57 -36 58 -18C59 0 57 16 53 25Q50 30 42 27" fill="none" stroke="url(#${u}k)" stroke-width="9.5" stroke-linecap="round"/><path d="M30 -35C41 -40 54 -36 56 -22" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.5" stroke-linecap="round"/>
<path d="M-28 -34L-49 -39Q-46 -22 -34 -12z" fill="#ffffff2e" stroke="#ffffff70" stroke-width="1.2" stroke-linejoin="round"/>
<path d="${GLASS}" fill="#ffffff14"/><g clip-path="url(#${u}c)"><rect x="-50" y="${top}" width="100" height="70" fill="url(#${u}w)"/>${s.heats ? BUBBLES.map(([x, r, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" fill-opacity=".28" stroke="#fff" stroke-opacity=".7" stroke-width=".8"/>`).join("") : ""}<ellipse cx="0" cy="${top}" rx="36" ry="3.2" fill="#fff" fill-opacity=".34"/></g><path d="${GLASS}" fill="url(#${u}g)" stroke="#fff" stroke-opacity=".42" stroke-width="1.3"/>
<path d="M-30 -40Q-29 -49 -16 -51H16Q29 -49 30 -40z" fill="url(#${u}k)"/><path d="M-26 -43Q-24 -48 -15 -49H10" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.2" stroke-linecap="round"/><rect x="-8" y="-59" width="16" height="9" rx="3.5" fill="url(#${u}k)"/>
<path d="M-44 42H44L50 53Q50 56 46 56H-46Q-50 56 -50 53z" fill="url(#${u}k)"/><path d="M-38 48.5H38" stroke="${s.heats ? HC : "#ffffff30"}" stroke-width="2.2" stroke-linecap="round"/>
${s.number === "" ? "" : ([["#5a1608", 0.45, 1.6], ["#fff", 1, 0]] as const).map(([c, o, d]) => `<text x="1" y="${22 + d}" text-anchor="middle" font-size="${F(size)}" font-weight="600" letter-spacing="-1" fill="${c}" fill-opacity="${o}">${s.number}</text>`).join("")}</g>`)}<div class="pad" style="text-align:center"><div class="end">${nm(b, tileKind(t.entity?.entity_id ?? "") === "sensor" ? roomName(t) : t.name, px)}${s.words.length === 0 ? nothing : sub(b, px, s.words, { slides: s.slides })}</div></div>`,
  };
};

// ── fogged window: a finger wrote how humid it is ────────────────────────

/** The digits as a finger writes them, 20 by 30. */
const FINGER: Readonly<Record<string, string>> = {
  0: "M10 2C4 2 2 9 2 15S4 28 10 28 18 21 18 15 16 2 10 2z", 1: "M4 9L12 2V28", 2: "M3 9C3 4 6 2 10 2 15 2 17 5 17 9 17 15 9 20 3 28H18", 3: "M3 5C7 1 16 1 16 8 16 13 11 14 8 14 13 14 17 16 17 21 17 29 6 30 2 25",
  4: "M14 28V2L2 20H18", 5: "M16 2H5L4 13C9 10 17 11 17 19 17 28 7 30 2 25", 6: "M14 2C7 6 2 12 2 19 2 25 5 28 10 28S18 25 18 20 14 12 10 12 3 15 2.5 20", 7: "M3 2H17C12 10 9 18 8 28",
  8: "M10 14C5 13 3 11 3 8S6 2 10 2 17 5 17 8 15 13 10 14 2 17 2 21 5 28 10 28 18 25 18 21 15 15 10 14z", 9: "M17.5 10C17 15 14 18 10 18S2 15 2 10 6 2 10 2 18 5 18 10C18 19 14 25 8 28",
};

interface Damp { gone: boolean; on: boolean; now: number | undefined; target: number | undefined; dries: boolean; sensor: boolean; words: string[]; slides: boolean }

function dampOf(t: LiveDraw): Damp {
  const e = t.entity;
  const sensor = !t.sample && tileKind(e?.entity_id ?? "") === "sensor";
  const gone = !t.sample && (isGone(e) || (sensor && numberOf(e) === undefined));
  const on = !sensor && !t.sample && !gone && e?.state === "on";
  const role = numberOf(heard(t.role("humidity")));
  const own = numberOf(e, "current_humidity");
  const now = t.sample ? 64 : gone ? undefined : sensor ? numberOf(e) : t.picked("humidity") ? role ?? own : own ?? role;
  const target = t.sample ? 48 : sensor || gone ? undefined : numberOf(e, "humidity");
  const dries = t.sample || textOf(e, "device_class") === "dehumidifier" || (textOf(e, "device_class") === undefined && liveHasWord(plainName(e), ["dehumidifier", "dryer"]));
  const feels = now === undefined ? (sensor ? "" : "Off") : now > 60 ? "Humid" : now < 35 ? "Dry" : "Fine";
  const to = target === undefined ? "" : `${Math.round(target)}%`;
  const action = textOf(e, "action");
  const works = action !== undefined ? action === "drying" || action === "humidifying" : now !== undefined && target !== undefined && (dries ? Math.round(now) > target : Math.round(now) < target);
  const words = gone ? ["No answer", "Offline"] : !on ? [feels]
    : to === "" ? [works ? (dries ? "Drying" : "Adding water") : "On"]
    : t.box.watch || now === undefined ? [`To ${to}`]
    : works ? [`${dries ? "Drying" : "Adding water,"} to ${to}`, `To ${to}`] : [`Holds ${to}`];
  return { gone, on, now, target, dries, sensor, words, slides: on && target !== undefined };
}

const LAMPS = [[0.1, 0.8, 14], [0.27, 0.88, 9], [0.52, 0.86, 16], [0.9, 0.7, 12], [0.78, 0.88, 9], [0.42, 0.9, 7]] as const;

const fogwindow: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = dampOf(t);
  const u = artId("clfog");
  const sill = w ? 41 : 54;
  const H = b.h - sill;
  // Without a word on the air a running one writes what it is set to.
  const shown = s.gone ? undefined : s.now ?? (s.on ? s.target : undefined);
  const n = shown === undefined ? "" : String(clamp(Math.round(shown), 0, 100));
  const d = shown === undefined ? 0 : clamp((shown - 45) / 20, 0, 1);
  const N = n.length;
  const TW = N * 23 + 16;
  const z = Math.min((H - (w ? 20 : 46)) / 30, (b.w - (w ? 22 : 42)) / Math.max(TW, 62));
  const x0 = b.w / 2 - (TW / 2) * z;
  const y0 = (H - 30 * z) / 2 + (w ? 1 : -2);
  const wrote = N === 0 ? "" : `${[...n].map((c, i) => `<path d="${FINGER[c]}" transform="translate(${F(x0 + i * 23 * z)} ${F(y0 + (i ? 1.5 : 0) * z)}) scale(${z.toFixed(3)})"/>`).join("")}<g transform="translate(${F(x0 + (N * 23 + 1) * z)} ${F(y0 + 15 * z)}) scale(${(z * 0.52).toFixed(3)})"><path d="M22 1L4 29" stroke-width="5.5"/><circle cx="4" cy="5" r="5" stroke-width="4.5"/><circle cx="23" cy="25" r="5" stroke-width="4.5"/></g>`;
  const runs = N === 0 ? "" : [[0.16, 30, 26], [0.5, 29, 14], [0.95, 30, 34], [1.38, 29, 20]].filter(([p]) => p! < N).map(([p, y, l], i) => `<path d="M${F(x0 + p! * 23 * z)} ${F(y0 + y! * z)}v${F(l! * z * 0.5 * (0.3 + d * 0.9))}" stroke-width="${F((i % 2 ? 1.3 : 2) * z * 0.62)}"/>`).join("");
  let beads = "";
  for (let i = 0; i < (w ? 16 : 44); i++) beads += `<circle cx="${F(8 + ((i * 0.6180339) % 1) * (b.w - 16))}" cy="${F(6 + ((i * 0.7548776 + 0.13) % 1) * (H - 12))}" r="${F((w ? 0.7 : 1) * (0.6 + ((i * 7) % 5) * 0.28))}"/>`;
  const lamps = LAMPS.map(([x, y, r], i) => `<circle cx="${F(x * b.w)}" cy="${F(y * H)}" r="${F(r * (w ? 1.5 : 2.5))}" fill="url(#${u}${i === 4 ? "q" : "l"})"/><circle cx="${F(x * b.w)}" cy="${F(y * H)}" r="${F(r * (w ? 0.12 : 0.2))}" fill="#fff3d8"/>`).join("");
  const line = 'stroke-linecap="round" stroke-linejoin="round"';
  const fr = w ? 4 : 7;
  const icon = !w && !s.sensor;
  const px = b.w - (w ? 20 : 28) - (icon ? 30 : 0);
  return {
    cls: s.gone ? NA : "",
    body: html`${picture(b, `<defs>${lin(`${u}s`, [[0, "#0f1a36"], [0.6, "#27406b"], [1, "#3a4f63"]])}${lin(`${u}f`, [[0, "#b9c8d6"], [1, "#8fa4b8"]])}${rad(`${u}l`, [[0, "#ffc06a", 0.95], [0.3, "#ff9f45", 0.42], [1, "#ff9f45", 0]])}${rad(`${u}q`, [[0, "#9cc8ff", 0.9], [0.3, "#6aa6ff", 0.35], [1, "#6aa6ff", 0]])}${rad(`${u}mo`, [[0, "#fff6dc", 1], [0.28, "#fff6dc", 0.9], [0.36, "#dfe6f2", 0.3], [1, "#dfe6f2", 0]])}${rad(`${u}b`, [[0, "#fff", 1], [0.5, "#fff", 0.8], [1, "#fff", 0]])}${lin(`${u}w`, [[0, "#fbfaf7"], [0.12, "#dcd9d2"], [1, "#a29e96"]])}
<mask id="${u}m" maskUnits="userSpaceOnUse" x="0" y="0" width="${F(b.w)}" height="${F(H)}"><rect width="${F(b.w)}" height="${F(H)}" fill="#fff" fill-opacity="${F(0.12 + d * 0.88)}"/><ellipse cx="${F(b.w / 2)}" cy="${F(H / 2)}" rx="${F(b.w * (0.48 + d * 0.1))}" ry="${F(H * (0.46 + d * 0.2))}" fill="url(#${u}b)" fill-opacity="${F(N === 0 ? 0 : 0.72 + d * 0.2)}"/><g fill="none" stroke="#000" stroke-width="5.4" ${line}>${wrote}<g stroke-opacity=".9">${runs}</g></g><g fill="#000" fill-opacity="${F(0.2 + d * 0.5)}">${beads}</g></mask></defs>
<rect width="${F(b.w)}" height="${F(H)}" fill="url(#${u}s)"/><circle cx="${F(b.w * 0.84)}" cy="${F(H * 0.2)}" r="${w ? 18 : 30}" fill="url(#${u}mo)"/><path d="M0 ${F(H * 0.72)}Q${F(b.w * 0.1)} ${F(H * 0.6)} ${F(b.w * 0.22)} ${F(H * 0.7)}T${F(b.w * 0.45)} ${F(H * 0.68)}T${F(b.w * 0.7)} ${F(H * 0.62)}T${F(b.w)} ${F(H * 0.58)}V${F(H)}H0z" fill="#101c26"/>${lamps}
<g mask="url(#${u}m)"><rect width="${F(b.w)}" height="${F(H)}" fill="url(#${u}f)" opacity=".9"/></g><g fill="none" stroke="#fff" stroke-opacity=".42" stroke-width="6.2" ${line} mask="url(#${u}m)">${wrote}</g>
${rect(0, 0, b.w, fr, 0, "#d8d5ce")}${rect(0, 0, fr, H, 0, "#c9c6bf")}${rect(b.w - fr, 0, fr, H, 0, "#b9b6af")}<path d="M${fr} ${F(H)}V${fr}H${F(b.w - fr)}" fill="none" stroke="#0005" stroke-width="1.5"/>
${rect(0, H, b.w, sill, 0, "#24262b")}${rect(0, H - (w ? 3 : 4), b.w, w ? 6 : 9, 1, `url(#${u}w)`)}`)}<div class="pad" style=${`padding-bottom:${w ? 5 : 9}px`}><div class="end row"><div class="col sp">${nm(b, s.sensor ? roomName(t) : t.name, px)}${sub(b, px, s.words, { slides: s.slides })}</div>${icon ? html`<div style=${`color:${s.on ? "#6fbdf5" : "#ffffff50"}`}>${t.symbol(s.dries ? "dehumidifier.fill" : "humidifier.fill", 23)}</div>` : nothing}</div></div>`,
  };
};

// ── far view: the cleaner the air, the farther you see ───────────────────

const STEPS = { "PM2.5": [0, 12, 35, 55], PM10: [0, 54, 154, 254], AQI: [0, 50, 100, 150] } as const;
export interface Air { kind: keyof typeof STEPS; value: number; dust: number }
/** What an air sensor says, on the scale of fine dust: straight between the
 * steps of its own, and on past the last. */
export function airOf(entity: LiveEntity | undefined): Air | undefined {
  const value = isGone(entity) ? undefined : numberOf(entity);
  if (value === undefined) return undefined;
  const cls = textOf(entity, "device_class");
  const kind = cls === "pm10" ? "PM10" : cls === "aqi" || textOf(entity, "unit_of_measurement")?.toUpperCase() === "AQI" ? "AQI" : "PM2.5";
  const [own, fine] = [STEPS[kind], STEPS["PM2.5"]];
  const at = Math.max(1, value <= own[1] ? 1 : value <= own[2] ? 2 : 3);
  return { kind, value, dust: Math.max(0, fine[at - 1]! + ((value - own[at - 1]!) / (own[at]! - own[at - 1]!)) * (fine[at]! - fine[at - 1]!)) };
}
const airWord = (dust: number, short: boolean): string => (short ? ["Clean", "Fair", "Hazy", "Bad"] : ["Clean air", "A little hazy", "Hazy", "Bad air"])[dust < 12 ? 0 : dust < 35 ? 1 : dust < 55 ? 2 : 3]!;

/** One of six ridges, the farthest first. */
function ridge(i: number, w: number, h: number): string {
  const y0 = h * [0.4, 0.47, 0.56, 0.66, 0.76, 0.88][i]!;
  const a = h * [0.27, 0.2, 0.17, 0.14, 0.12, 0.08][i]!;
  const s = [1.3, 3.1, 0.4, 5.2, 2.2, 4.1][i]!;
  const f = [3.1, 3.7, 3, 3.6, 2.5, 2.1][i]! * clamp(w / 235, 0.5, 1.15);
  let d = "";
  for (let x = 0; x <= w + 4; x += 4) {
    const p = (x / w) * f * 2 + s;
    const v = (1 - Math.abs(Math.sin(p))) ** 1.3 * 0.75 + (1 - Math.abs(Math.sin(p * 2.3 + s))) * 0.3 + (1 - Math.abs(Math.sin(p * 5.3 + s * 2))) * 0.12 + Math.sin(p * 17) * 0.018;
    d += `${x === 0 ? "M" : "L"}${x} ${F(y0 + a * 0.35 - v * a)}`;
  }
  return `${d}V${F(h)}H0z`;
}

const hazeview: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const isFan = t.sample || tileKind(t.entity?.entity_id ?? "") === "fan";
  const air = t.sample ? { kind: "PM2.5" as const, value: 7, dust: 7 } : airOf(isFan ? t.role("air")[0] : t.entity);
  const fan = t.sample ? { gone: false, on: true, v: 40, steps: true, words: "On" } : fanOf(t.entity);
  const gone = !t.sample && isGone(t.entity);
  const u = artId("clfar");
  // Half hazy and gray blue: nobody measures the air.
  const z = gone || air === undefined ? 0.5 : clamp((air.dust - 4) / 62, 0, 1);
  const HZ = gone || air === undefined ? "#7f909f" : "#9a8a76";
  const see = (i: number) => 1 - (1 - z * 0.93) ** [5, 3.6, 2.5, 1.6, 0.85, 0.3][i]!;
  const near = ["#7f9fbb", "#5d83a1", "#426781", "#2d4e65", "#1c384a", "#0f1e28"];
  const color = (i: number) => mix(near[i]!, HZ, see(i) * [1, 0.98, 0.95, 0.9, 0.8, 0.6][i]!);
  const sky = (c: string) => mix(c, HZ, 1 - (1 - z) ** 3.5);
  const ridges = near.map((_, i) => {
    const d = ridge(i, b.w, b.h);
    return `<path d="${d}" fill="${color(i)}"/>${i < 5 ? `<path d="${d}" fill="url(#${u}m)" opacity="${F(0.3 + z * 0.3)}"/>` : ""}${i === 0 ? `<path d="${d}" fill="url(#${u}n)" opacity="${F(Math.max(0, 1 - z * 1.3))}"/>` : ""}`;
  }).join("");
  const narrow = b.w < (w ? 110 : 170);
  const number = gone || air === undefined ? "" : digits(air.value, air.value < 10 ? 1 : 0);
  const word = gone ? "No answer" : air === undefined ? "" : airWord(air.dust, narrow);
  const runs = (percent: boolean) => (!isFan ? "" : fan.on ? (fan.v !== undefined ? (percent ? `on at ${fan.v}%` : "on") : fan.words.toLowerCase()) : "off");
  const px = b.w - (w ? 20 : 28);
  const first = narrow ? t.name.split(" ")[0]! : t.name;
  const side = number === "" ? 0 : Math.max(valueWidth(number, valSize(b)), widthOf(air!.kind, w ? 11.5 : 12.5));
  const left = px - (side > 0 ? side + 8 : 0);
  const lines = gone || runs(true) === "" ? [t.name] : [...(w || b.cols <= 6 ? [] : [`${t.name}, ${runs(true)}`]), `${t.name}, ${runs(false)}`, choiceWords(runs(true))];
  const small = (words: readonly string[], room: number) => sub(b, room, words, { cls: "sub ink", style: INK });
  const alone = (words: string) => `${words[0]!.toUpperCase()}${words.slice(1)}`;
  return {
    cls: gone ? NA : "",
    body: html`${picture(b, `<defs>${lin(`${u}s`, [[0, sky("#21466b")], [0.32, sky("#5f8fae")], [0.5, sky("#f0c9a0")], [0.62, sky("#f3b98a")]])}${lin(`${u}m`, [[0, "#fff", 0], [1, sky("#f3d3b4"), 0.5]])}${lin(`${u}n`, [[0, "#fff", 0.95], [0.2, "#fff", 0.7], [0.34, "#fff", 0]])}${lin(`${u}d`, [[0, "#0a141b", 0], [0.45, "#0a141b", 0.5 + z * 0.18], [1, "#0a141b", 0.9]])}</defs><rect width="${F(b.w)}" height="${F(b.h)}" fill="url(#${u}s)"/><circle cx="${F(b.w * 0.36)}" cy="${F(b.h * 0.33)}" r="${w ? 10 : 17}" fill="#fff1d2" opacity="${F(1 - z * 0.75)}"/>${ridges}<rect y="${F(b.h * 0.44)}" width="${F(b.w)}" height="${F(b.h * 0.56)}" fill="url(#${u}d)"/>`)}<div class="pad">${narrow
      ? html`<div class="end">${number === "" ? nothing : val(number, px, valSize(b), "margin-bottom:3px", "val ink")}${word === "" ? nothing : gone ? small([word, "Offline"], px) : nm(b, word, px, "", "nm ink")}${word === "" ? html`${nm(b, first, px, "", "nm ink")}${small([alone(runs(true))], px)}` : small([first], px)}</div>`
      : html`<div class="end row" style="align-items:flex-end;gap:4px"><div class="col sp">${word === "" ? html`${nm(b, t.name, left, "", "nm ink")}${small([alone(runs(!w))], left)}` : html`${nm(b, word, left, "", "nm ink")}${small(lines, left)}`}</div>${number === "" ? nothing : html`<div style="text-align:right;flex:none"><div class="val ink">${number}</div><div class="sub ink" style=${INK}>${air!.kind}</div></div>`}</div>`}</div>`,
  };
};

export const airStills = { acribbons, paperfan, glasskettle, fogwindow, hazeview };

export const airStyles = `
.root .k-acribbons{background:linear-gradient(#41444c,#2a2c32)}.k-acribbons .un{position:absolute;top:2px;display:flex;justify-content:space-between;align-items:center;height:26px;font-size:13px;font-weight:600;white-space:nowrap}.k-acribbons .un b{font-size:14px;font-weight:700}.wx .k-acribbons .un{top:0;height:17px;font-size:11px}.wx .k-acribbons .un b{font-size:11px}
.k-acribbons .ft{position:absolute;left:0;right:0;bottom:0;height:64px;background:linear-gradient(transparent,#1b1c2199)}.wx .k-acribbons .ft{height:44px}
.root .k-paperfan{background:radial-gradient(90% 90% at 50% 90%,#2c4651,#1f262c 75%)}
.root .k-fogwindow{background:#0f1626}
.root .k-hazeview{background:#14222c}
`;
