// The stills of a siren under glass and as a beacon, and of the cord that calls
// for help. The mock's drawings are "sa3glass", "sa3beacon" and "sa3cord" in
// tiles/safety.js.

import { html, nothing, svg } from "lit";
import { liveCountKey } from "../../live-answers.js";
import type { LiveEntity } from "../../live-tiles.js";
import { changedAt, clockWords } from "../art.js";
import { type LiveDraw, type LiveStill, numberOf } from "../kit.js";
import { NO_ANSWER, SILENT, called, chevrons, cls, drawing, f1, foot, isOn, lg, middle, pen, rg, secondsWords, shade, two } from "./safety-kit.js";

interface Horn {
  gone: boolean;
  /** It answers, and never says whether it sounds. */
  unknown: boolean;
  on: boolean;
  /** "13 s", from when it began. */
  secs: string | undefined;
  /** It can be stopped. */
  stops: boolean;
  /** What it says when it is off: only a siren is quiet. */
  off: string;
}
function hornOf(t: LiveDraw, sampleOn: boolean): Horn {
  if (t.sample) return { gone: false, unknown: false, on: sampleOn, secs: "13 s", stops: true, off: "Quiet" };
  const e = t.entity;
  const siren = e?.entity_id.startsWith("siren.") === true;
  const features = siren ? numberOf(e, "supported_features") : undefined;
  return {
    gone: e?.state === undefined || e.state === "unavailable", unknown: e?.state === "unknown", on: isOn(e), secs: secondsWords(changedAt(e)),
    stops: features === undefined || (features & 2) !== 0, off: siren || e?.entity_id.startsWith("script.") === true ? "Quiet" : "Off",
  };
}
const onWords = (s: Horn, w: boolean): string[] => {
  const long = s.secs === undefined ? "On" : `On for ${s.secs}`;
  return w ? [s.secs === undefined ? "On" : `On, ${s.secs}`, "On"] : s.stops ? [`${long}, tap to stop`, long] : [long];
};

// ── a red button under glass ─────────────────────────────────────────────

export const underglass: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = hornOf(t, false);
  const g = pen();
  const [w0, h0] = [b.w, b.h];
  const cx = w0 / 2;
  const hy = h0 * (w ? 0.17 : 0.215);
  const L = h0 * (w ? 0.425 : 0.44);
  const cy = hy + L * 0.5;
  const R = Math.min(w0 * 0.2, L * 0.34);
  const pw = w0 * 0.345;
  const fw = w ? 5 : 8;
  const on = s.on;
  // The glass is this device's own: here it is always down.
  const ey = hy + L;
  const q = (u: number) => hy + L * u;
  const [bx, by] = [cx - pw - (w ? 2 : 4), hy - (w ? 2 : 4)];
  const [bW, bH] = [pw * 2 + (w ? 4 : 8), L + (w ? 5 : 9)];
  const d = R * 0.2;
  const step = w ? 9 : 14;
  const push = on ? 0.93 : 1;
  const under = `<defs>${rg(g("r"), on ? [[0, "#ffb3a4"], [0.5, "#ff5240"], [1, "#e0202a"]] : [[0, "#ff6d5c"], [0.55, "#e2302c"], [1, "#b81a20"]], 'cx=".42" cy=".3" r=".85"')}${lg(g("b"), [[0, "#8d0f18"], [1, "#560810"]])}${lg(g("g"), [[0, "#ffffff", 0.26], [0.5, "#ffffff", 0.07], [1, "#ffffff", 0.16]])}${rg(g("h"), [[0, "#ff4a3a", 0.8], [1, "#ff4a3a", 0]])}${lg(g("w"), [[0, "#1d1f24"], [1, "#32353d"]])}${lg(g("c"), [[0, "#f2f4f7"], [0.5, "#9a9fa9"], [1, "#5a5f69"]])}<pattern id="${g("z")}" width="${step}" height="${step}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0h${step / 2}v${step}h-${step / 2}z" fill="#f3b72b"/><path d="M${step / 2} 0h${step / 2}v${step}h-${step / 2}z" fill="#1c1a16"/></pattern></defs>
<rect x="${f1(bx)}" y="${f1(by + (w ? 2 : 3))}" width="${f1(bW)}" height="${f1(bH)}" rx="${w ? 7 : 11}" fill="#0006"/><rect x="${f1(bx)}" y="${f1(by)}" width="${f1(bW)}" height="${f1(bH)}" rx="${w ? 7 : 11}" fill="url(#${g("z")})"/><rect x="${f1(bx + 0.5)}" y="${f1(by + 0.5)}" width="${f1(bW - 1)}" height="${f1(bH - 1)}" rx="${w ? 6.5 : 10.5}" fill="none" stroke="#fff" stroke-opacity=".3"/><rect x="${f1(bx + fw)}" y="${f1(by + fw)}" width="${f1(bW - fw * 2)}" height="${f1(bH - fw * 2)}" rx="${w ? 4 : 6}" fill="url(#${g("w")})" stroke="#000" stroke-opacity=".5"/>
${on ? `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R * 2.5)}" fill="url(#${g("h")})"/>${[1.35, 1.7].map((r, i) => `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R * r)}" fill="none" stroke="#ffb0a4" stroke-opacity="${i === 0 ? 0.5 : 0.22}" stroke-width="3"/>`).join("")}` : ""}
<ellipse cx="${f1(cx)}" cy="${f1(cy + d * 1.7)}" rx="${f1(R * 1.1)}" ry="${f1(R * 0.98)}" fill="#0009"/><g transform="translate(${f1(cx)} ${f1(cy)}) scale(${push}) translate(${f1(-cx)} ${f1(-cy)})"><path d="M${f1(cx - R)} ${f1(cy - d * 0.3)}v${f1(d * 1.5)}a${f1(R)} ${f1(R * 0.93)} 0 0 0 ${f1(R * 2)} 0v${f1(-d * 1.5)}z" fill="url(#${g("b")})"/><ellipse cx="${f1(cx)}" cy="${f1(cy - d * 0.3)}" rx="${f1(R)}" ry="${f1(R * 0.93)}" fill="url(#${g("r")})"/><ellipse cx="${f1(cx)}" cy="${f1(cy - d * 0.3)}" rx="${f1(R - 1)}" ry="${f1(R * 0.93 - 1)}" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1"/></g>`;
  const size = Math.round(R);
  const sign = svg`<g transform=${`translate(${f1(cx - size / 2)} ${f1(cy - d * 0.3 - size / 2)})`} style="color:#fff" opacity=".95">${t.symbol("light.beacon.max.fill", size)}</g>`;
  const glass = `<path d="M${f1(cx - pw)} ${f1(hy)}H${f1(cx + pw)}V${f1(ey)}H${f1(cx - pw)}z" fill="url(#${g("g")})" stroke="#ffffffb0" stroke-width="${w ? 1 : 1.3}" stroke-linejoin="round"/><path d="M${f1(cx - pw * 0.62)} ${f1(q(0.1))}H${f1(cx - pw * 0.2)}L${f1(cx - pw * 0.72)} ${f1(q(0.72))}H${f1(cx - pw * 0.94)}zM${f1(cx - pw * 0.1)} ${f1(q(0.1))}H${f1(cx + pw * 0.02)}L${f1(cx - pw * 0.42)} ${f1(q(0.5))}H${f1(cx - pw * 0.5)}z" fill="#fff" opacity=".2"/>
<rect x="${f1(cx - pw)}" y="${f1(ey - (w ? 2 : 3))}" width="${f1(pw * 2)}" height="${w ? 5 : 7}" rx="${w ? 2 : 3}" fill="#f4f6f9" opacity=".95"/><rect x="${f1(cx - pw * 0.24)}" y="${f1(ey - (w ? 0.5 : 0.6))}" width="${f1(pw * 0.48)}" height="${w ? 1.6 : 2.2}" rx="1.1" fill="#6a6f7a"/>
${[-1, 1].map((k) => `<rect x="${f1(cx + k * pw * 0.62 - (w ? 6 : 9))}" y="${f1(hy - (w ? 4 : 6))}" width="${w ? 12 : 18}" height="${w ? 7 : 10}" rx="${w ? 2 : 3}" fill="url(#${g("c")})" stroke="#0005" stroke-width=".7"/>`).join("")}`;
  const say = s.gone ? [NO_ANSWER] : s.unknown ? ["Not known"] : on ? onWords(s, w) : ["Slide up to lift the glass", "Lift the glass"];
  return { cls: cls(s.gone, on && "on"), body: html`${drawing(b, under, sign, glass)}${foot(t, called(t, "House siren"), w && !s.gone && !s.unknown && !on ? "Lift the glass" : say)}` };
};

// ── a warning light ──────────────────────────────────────────────────────

export const beacon: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = hornOf(t, true);
  const g = pen();
  const [w0, h0, low, on] = [b.w, b.h, b.low, s.on];
  const cx = low ? (w ? 26 : 34) : w0 / 2;
  const z = low ? (h0 / (w ? 46 : 62)) * 0.62 : Math.min((h0 / 186) * (w ? 1.05 : 1), 1.3);
  const by = low ? h0 * (w ? 0.82 : 0.84) : h0 * (w ? 0.555 : 0.6);
  const cy = by - 38 * z;
  const far = w0 * 1.15;
  const sp = low ? h0 * 0.55 : h0 * 0.42;
  const end = w0 * (low ? 0.95 : 0.56);
  // The beam stands still here: out to both sides.
  const cone = (d: number) => `<path d="M${f1(cx)} ${f1(cy - 6 * z)}L${f1(cx + d * far)} ${f1(cy - sp)}V${f1(cy + sp)}L${f1(cx)} ${f1(cy + 6 * z)}z" fill="url(#${g(d > 0 ? "x" : "y")})"/>`;
  const ray = (id: string, to: number) => lg(id, [[0, "#ff5a45", 0.95], [0.45, "#ff4a3a", 0.42], [1, "#ff3a30", 0.04]], `gradientUnits="userSpaceOnUse" x1="${f1(cx)}" y1="0" x2="${f1(to)}" y2="0"`);
  const picture = drawing(b, `<defs>${ray(g("x"), cx + end)}${ray(g("y"), cx - end)}${rg(g("f"), [[0, "#ffd9cc", 0.95], [0.18, "#ff6a55", 0.75], [1, "#ff3a30", 0]])}${rg(g("w"), [[0, "#c8202a", 0.75], [1, "#5a0c16", 0.25]], `gradientUnits="userSpaceOnUse" cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(Math.max(w0, h0) * 0.8)}"`)}${lg(g("d"), on ? [[0, "#ff8d78"], [0.3, "#ff3f33"], [0.7, "#e0202a"], [1, "#ff6a58"]] : [[0, "#a8464a"], [0.3, "#6d1a22"], [0.7, "#541119"], [1, "#8c343a"]], 'x2="1" y2="0"')}${lg(g("m"), [[0, "#3a3d46"], [0.25, "#8d929d"], [0.5, "#3f434c"], [1, "#17181c"]], 'x2="1" y2="0"')}${rg(g("i"), [[0, "#fff6ec"], [0.4, "#ffb49e", 0.9], [1, "#ff5a45", 0]])}</defs>
${on ? `<rect width="${f1(w0)}" height="${f1(h0)}" fill="url(#${g("w")})"/><g opacity=".55">${cone(1)}${cone(-1)}</g>` : ""}
<g transform="translate(${f1(cx)} ${f1(by)}) scale(${z.toFixed(3)})"><ellipse cx="0" cy="19" rx="56" ry="7" fill="#0006"/><path d="M-30 -4V-38C-30 -62 -17 -74 0 -74S30 -62 30 -38V-4z" fill="url(#${g("d")})"/><g stroke="#fff" stroke-opacity="${on ? 0.28 : 0.13}" stroke-width="1.400"><path d="M-20 -6V-60M-10 -6V-68M0 -6V-70M10 -6V-68M20 -6V-60"/></g>${on ? `<ellipse cx="0" cy="-38" rx="26" ry="28" fill="url(#${g("i")})"/>` : '<path d="M-3 -6h6v-14h-6z" fill="#1d070b" opacity=".7"/><path d="M-13 -20H13C13 -34 9 -46 0 -50C-9 -46 -13 -34 -13 -20Z" fill="#e8c2c4" opacity=".2"/><path d="M-13 -20C-13 -34 -9 -46 0 -50" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.400" stroke-linecap="round"/><circle cy="-28" r="6" fill="#ffd9d0" opacity=".28"/>'}<path d="M-23 -40C-23 -56 -16 -66 -7 -69C-14 -60 -16 -50 -16 -30L-23 -24z" fill="#fff" opacity=".34"/><path d="M-38 -5H38L42 6H-42z" fill="url(#${g("m")})"/><path d="M-47 6H47Q50 6 50 9V16Q50 19 47 19H-47Q-50 19 -50 16V9Q-50 6 -47 6z" fill="url(#${g("m")})"/><path d="M-47 7H47" stroke="#fff" stroke-opacity=".35"/>${[-34, 34].map((x) => `<circle cx="${x}" cy="13" r="2.600" fill="#0f1013"/>`).join("")}</g>
${on ? `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1((low ? 50 : 86) * z)}" fill="url(#${g("f")})" opacity=".3"/>` : ""}`);
  const name = called(t, "Yard siren");
  const rest = !s.gone && !s.unknown && !on;
  if (low) {
    const left = w ? 56 : 78;
    const stop = on && s.stops;
    const say = s.gone ? NO_ANSWER : s.unknown ? "Not known" : on ? (s.secs === undefined ? "On" : [`On for ${s.secs}`, `On, ${s.secs}`, "On"]) : s.off;
    const px = w0 - left - (w ? 17 : 24) - (stop ? (w ? 53 : 66) : rest ? (w ? 19 : 27) : 0);
    return { cls: cls(s.gone, on && "on"), body: html`${picture}<div class="pad r" style=${`padding-left:${left}px`}><div class="col sp">${two(w, name, say, px)}</div>${stop ? html`<div class="btn w" style=${`padding:0 ${w ? 12 : 18}px`}>Stop</div>` : rest ? chevrons(t) : nothing}</div>` };
  }
  const say = s.gone ? [NO_ANSWER] : s.unknown ? ["Not known"] : on ? onWords(s, w) : w ? [s.off] : w0 > 240 ? [`${s.off}, slide to turn on`] : ["Slide to turn on"];
  return { cls: cls(s.gone, on && "on"), body: html`${picture}${shade}${foot(t, name, say, rest)}` };
};

// ── the cord that calls for help ─────────────────────────────────────────

/** The words a person wrote, or nothing. */
const written = (t: LiveDraw, key: string): string => (typeof t.option(key) === "string" ? String(t.option(key)).trim() : "");
const STARTS = /^(script|scene|input_button|button)\./;

export const helpcord: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const g = pen();
  const run: LiveEntity | undefined = t.entity !== undefined && STARTS.test(t.entity.entity_id) ? t.entity : t.role("run")[0];
  const none = !t.sample && run === undefined;
  const gone = !none && !t.sample && (run!.state === undefined || run!.state === "unavailable");
  const name = written(t, "name") || t.own || "Help";
  // Pulled it stays down until somebody takes the call back.
  const pulled = t.sample || none ? undefined : t.answers.mark(liveCountKey(`cord ${t.own ?? (written(t, "name") || "Help")}`, "never"));
  const runs = !t.sample && run?.entity_id.startsWith("script.") === true && run.state === "on";
  const on = runs || (pulled !== undefined && pulled.n > 0);
  const [w0, h0] = [b.w, b.h];
  const p = on ? 0.65 : 0;
  const cx = w0 / 2;
  const y = h0 * (w ? 0.19 : 0.22) + p * h0 * (w ? 0.15 : 0.17);
  const q = w ? 19 : 30;
  const T = w ? 13 : Math.min(w0 / 6, 22);
  let tiles = "";
  for (let i = 0; i * T < w0 + T; i++) for (let j = 0; j * T < h0; j++) tiles += `<rect x="${f1(i * T + 0.75)}" y="${f1(j * T + 0.75)}" width="${f1(T - 1.5)}" height="${f1(T - 1.5)}" rx="1.5" fill="#fff" opacity="${(i * 7 + j * 5) % 4 ? ".055" : ".08"}"/>`;
  const shape = `M0 ${f1(-q * 0.18)}Q${f1(q * 0.14)} ${f1(-q * 0.18)} ${f1(q * 0.26)} ${f1(q * 0.04)}L${f1(q * 0.98)} ${f1(q * 1.36)}Q${f1(q * 1.12)} ${f1(q * 1.72)} ${f1(q * 0.74)} ${f1(q * 1.72)}H${f1(-q * 0.74)}Q${f1(-q * 1.12)} ${f1(q * 1.72)} ${f1(-q * 0.98)} ${f1(q * 1.36)}L${f1(-q * 0.26)} ${f1(q * 0.04)}Q${f1(-q * 0.14)} ${f1(-q * 0.18)} 0 ${f1(-q * 0.18)}zM0 ${f1(q * 0.66)}L${f1(q * 0.5)} ${f1(q * 1.36)}H${f1(-q * 0.5)}z`;
  const picture = drawing(b, `<defs>${lg(g("t"), on ? [[0, "#ffffff"], [1, "#ffd6cf"]] : none ? [[0, "#a5abb6"], [0.5, "#7b818d"], [1, "#565c67"]] : [[0, "#ff6a5a"], [0.5, "#e2262c"], [1, "#a50f1c"]])}${lg(g("r"), [[0, "#ffffff"], [1, "#b8bdc6"]])}</defs>${tiles}
<path d="M${f1(cx + 3)} 8L${f1(cx + 4)} ${f1(y)}" stroke="#0004" stroke-width="3"/><path d="M${f1(cx)} 6V${f1(y)}" stroke="${on ? "#fff" : none ? "#7b818d" : "#d4252c"}" stroke-width="${w ? 2.2 : 3}"/><path d="M${f1(cx)} 6V${f1(y)}" stroke="${on ? "#ffb3a8" : none ? "#c3c8d1" : "#ff9084"}" stroke-width="${w ? 1 : 1.3}" stroke-dasharray="2.500 3"/><g transform="translate(${f1(cx)} ${f1(y)})"><path d="${shape}" transform="translate(3 5)" fill="#0004" fill-rule="evenodd"/><path d="${shape}" fill="url(#${g("t")})" fill-rule="evenodd"/><path d="M${f1(-q * 0.2)} ${f1(q * 0.14)}L${f1(-q * 0.86)} ${f1(q * 1.36)}" stroke="#fff" stroke-opacity=".55" stroke-width="1.600" stroke-linecap="round" fill="none"/></g>
<rect x="${f1(cx - (w ? 10 : 15))}" y="-4" width="${w ? 20 : 30}" height="${w ? 11 : 16}" rx="${w ? 4 : 6}" fill="url(#${g("r")})"/>${on ? `<circle cx="${f1(cx)}" cy="${w ? 2.5 : 5}" r="${w ? 2 : 3}" fill="#ff2a2a"/>` : ""}`);
  const who = written(t, "who");
  const since = runs ? changedAt(run) : pulled?.at === undefined ? undefined : new Date(pulled.at);
  // Never whether somebody heard it: only who it calls, or since when.
  const say = none ? ["Choose what it starts", "Not set up"] : gone ? [...SILENT] : on ? [who, who.replace(/\s+and\s+/g, ", "), since === undefined ? "" : clockWords(since), since === undefined ? "" : clockWords(since).replace(/\s?[AP]M$/i, "")].filter((one) => one !== "") : ["Pull down"];
  const arrow = w || none || gone ? nothing : html`<div class="sfu" style=${`top:${f1(y + q * 1.72 + 7)}px`}>${t.symbol(on ? "chevron.compact.up" : "chevron.compact.down", 18)}</div>`;
  return { cls: cls(gone, on && "on"), body: html`${picture}${arrow}${shade}${middle(t, runs ? "Calling" : on ? "Called" : name, say.length === 0 ? "" : say)}` };
};

export const SAFETY_SIREN_STYLES = `
.k-underglass{background:linear-gradient(165deg,#42454d,#24262b 60%,#1a1b1f)!important}.k-beacon{background:linear-gradient(#262a33,#15171c)!important}
.k-helpcord{background:linear-gradient(#59616b,#31363d)!important}.k-helpcord.on{background:linear-gradient(#ff5a48,#b3121f)!important}.k-helpcord .sfu{position:absolute;left:0;right:0;display:grid;place-items:center;color:#ffffffb0}`;
