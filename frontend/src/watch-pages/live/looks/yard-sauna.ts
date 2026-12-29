// The stills of the sauna: the room, and the sand glass on its wall. The app's
// are `LiveSauna.swift` and `LiveSaunaGlass.swift`. A still starts nothing: the
// track is only a picture of the slide.

import { liveCountKey } from "../../live-answers.js";
import type { LivePlain } from "../dress/plain.js";
import { firstFit } from "../fit.js";
import {
  type Drawn,
  type LiveBox,
  type LiveDraw,
  type LiveStill,
  NO_READING,
  type TemplateResult,
  arc,
  artId,
  called,
  clamp,
  f,
  fahrenheit,
  html,
  isCelsius,
  isGone,
  isWide,
  lg,
  lh,
  line,
  mix,
  nothing,
  numberOf,
  rg,
  rnd,
  rule,
  scene,
  share,
  times,
  bigger,
  growth,
  asStrip,
} from "./yard-kit.js";

const C = clamp;

// ── the room, as the mock draws it: `l` is its light, 0 blue dusk to 1 warm ─

const wallArt = (W: number, H: number, st0: number, l: number, det: boolean): string => {
  const D = ["#26375a", "#223253", "#2b3e63", "#1f2d4c"],
    M = ["#b67c47", "#a66d3a", "#c08650", "#9b6433"];
  let r = "",
    ln = "",
    hi = "",
    gr = "",
    kn = "";
  for (let i = 0, y = 0; y < H; i++, y += st0) {
    r += `<rect y="${f(y)}" width="${f(W)}" height="${f(st0 + 0.5)}" fill="${mix(D[(i * 3) % 4]!, M[(i * 3) % 4]!, l)}"/>`;
    ln += `M0 ${f(y)}H${f(W)}`;
    hi += `M0 ${f(y + 1.4)}H${f(W)}`;
    if (det)
      for (let j = 0; j < 2; j++) {
        const q = y + st0 * (0.32 + 0.36 * j) + rnd(i * 5 + j) * 2,
          o = rnd(i * 9 + j) * W * 0.3;
        gr += `M${f(o)} ${f(q)}C${f(o + W * 0.2)} ${f(q - 2)} ${f(o + W * 0.34)} ${f(q + 2.5)} ${f(o + W * (0.45 + 0.3 * rnd(i + j * 40)))} ${f(q)}`;
      }
    if (det && rnd(i * 3 + 1) > 0.42) {
      const x = rnd(i * 7) * W,
        q = y + st0 * 0.5;
      kn += `<ellipse cx="${f(x)}" cy="${f(q)}" rx="${f(st0 * 0.2)}" ry="${f(st0 * 0.14)}" fill="${mix("#121c33", "#6b3a18", l)}" opacity=".7"/><ellipse cx="${f(x)}" cy="${f(q)}" rx="${f(st0 * 0.42)}" ry="${f(st0 * 0.26)}" fill="none" stroke="${mix("#121c33", "#6b3a18", l)}" stroke-width=".8" opacity=".5"/>`;
    }
  }
  return `${r}<path d="${gr}" stroke="${mix("#121c33", "#6b3a18", l)}" stroke-width=".8" fill="none" opacity=".45"/>${kn}<path d="${ln}" stroke="${mix("#0a1122", "#3d1f0c", l)}" stroke-width="1.7" opacity=".85"/><path d="${hi}" stroke="${mix("#7f9bd0", "#ffdba8", l)}" stroke-width=".8" opacity=".32"/>`;
};
const STONES: readonly (readonly [number, number, number, number])[] = [
  [-23, 0, 8.5, 6.5],
  [-9, 1, 8.5, 7],
  [6, 0, 8.5, 6.5],
  [21, 1, 9, 7],
  [-16, -8, 8.5, 6.5],
  [-1, -9, 9, 7],
  [14, -8, 8.5, 6.5],
  [-8, -17, 8, 6],
  [7, -17.5, 8.5, 6],
];
const stoveArt = (id: string, l: number, h: number): Drawn => {
  const e = Math.pow(C(h, 0, 1), 0.7) * C(l, 0, 1);
  const blob = ([x, y, a, c]: readonly [number, number, number, number], i: number) => {
    let d = "";
    const n = 7,
      p = times(n, (j) => {
        const q = (j / n) * Math.PI * 2,
          r = 0.86 + rnd(i * 11 + j) * 0.28;
        return [x + a * r * Math.cos(q), y + c * r * Math.sin(q)] as const;
      });
    for (let j = 0; j < n; j++) {
      const A = p[j]!,
        B = p[(j + 1) % n]!,
        m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2] as const;
      d += j ? `Q${f(A[0])} ${f(A[1])} ${f(m[0])} ${f(m[1])}` : `M${f(m[0])} ${f(m[1])}`;
    }
    const A = p[0]!,
      B = p[1]!;
    return d + `Q${f(A[0])} ${f(A[1])} ${f((A[0] + B[0]) / 2)} ${f((A[1] + B[1]) / 2)}z`;
  };
  return {
    d: `${lg(id + "st", [0, mix(mix("#4b5f88", "#9a8f88", l), "#7d4a38", e * 0.8)], [0.5, mix(mix("#2a3854", "#5a514d", l), "#b8431a", e * 0.85)], [1, mix(mix("#141d33", "#25201f", l), "#ffb040", e)])}${lh(id + "sb", [0, mix("#1a2540", "#35302f", l)], [0.25, mix("#324468", "#6a605c", l)], [0.6, mix("#18223b", "#2c2726", l)], [1, mix("#0c1326", "#141110", l)])}${rg(id + "sg", 0, -62, 60, [0, "#ff8a2e", 0.95], [0.35, "#ff6a1a", 0.5], [1, "#ff6a1a", 0])}`,
    s: `<ellipse cx="0" cy="1" rx="42" ry="5" fill="#000" opacity=".5"/><path d="M-30 -48H30L28 -2H-28z" fill="url(#${id}sb)"/><path d="M-20 -40V-8M-12 -40V-8M-4 -40V-8M4 -40V-8M12 -40V-8M20 -40V-8" stroke="#000" stroke-width="3" stroke-linecap="round" opacity=".5"/><path d="M-20 -40V-8M-12 -40V-8M-4 -40V-8M4 -40V-8M12 -40V-8M20 -40V-8" stroke="#ff5a14" stroke-width="2.2" stroke-linecap="round" opacity="${f(e * 0.75)}"/><circle cx="0" cy="-60" r="60" fill="url(#${id}sg)" opacity="${f(e * 0.8)}"/><path d="M-27 -50L-15 -70H13L27 -50z" fill="${mix("#0a0f1d", "#ffa53a", e)}"/>${STONES.map((q, i) => `<path d="${blob([q[0] * 0.98, q[1] - 56, q[2], q[3]], i)}" fill="url(#${id}st)" stroke="${mix("#0b1122", "#ff7a22", e)}" stroke-opacity=".55" stroke-width=".8"/>`).join("")}<path d="${STONES.map((q) => `M${f(q[0] * 0.98 - q[2] * 0.5)} ${f(q[1] - 56 - q[3] * 0.5)}q${f(q[2] * 0.35)} ${f(-q[3] * 0.3)} ${f(q[2] * 0.8)} ${f(-q[3] * 0.05)}`).join("")}" stroke="${mix("#a9c0f0", "#ffe9c8", l)}" stroke-width="1.2" stroke-linecap="round" fill="none" opacity=".55"/><path d="M-33 -50H33l-1 5H-32z" fill="${mix("#3d5078", "#8b807a", l)}"/><path d="M-32 -49.5H32" stroke="#fff" stroke-opacity=".45" stroke-width="1"/><path d="M-24 -2v3M24 -2v3" stroke="#0a0d14" stroke-width="4"/>`,
  };
};
const dialArt = (x: number, y: number, r: number, t: number | undefined, to: number | undefined, l: number): string => {
  const F = (v: number) => 135 + 270 * C((v - 50) / 170, 0, 1);
  let tk = "";
  for (let i = 0; i <= 8; i++) {
    const a = ((135 + i * 33.75) * Math.PI) / 180;
    tk += `M${f(x + r * 0.72 * Math.cos(a))} ${f(y + r * 0.72 * Math.sin(a))}L${f(x + r * 0.6 * Math.cos(a))} ${f(y + r * 0.6 * Math.sin(a))}`;
  }
  const a = t === undefined ? 0 : (F(t) * Math.PI) / 180;
  return `<circle cx="${f(x + 1.5)}" cy="${f(y + 3)}" r="${r + 1}" fill="#000" opacity=".4"/><circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${mix("#4a628f", "#e2b077", l)}"/><path d="${arc(x, y, r - 1, 180, 300)}" stroke="#fff" stroke-opacity=".6" stroke-width="1.2" fill="none"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.82)}" fill="${mix("#8ea3cb", "#fff3dc", l)}"/>${to === undefined ? "" : `<path d="${arc(x, y, r * 0.66, F(to) - 4, 405)}" stroke="#e0481f" stroke-width="${f(r * 0.12)}" fill="none" opacity="${f(0.45 + 0.5 * l)}"/>`}<path d="${tk}" stroke="#2a2320" stroke-width="1.2" stroke-linecap="round"/>${t === undefined ? "" : `<path d="M${f(x - r * 0.16 * Math.cos(a))} ${f(y - r * 0.16 * Math.sin(a))}L${f(x + r * 0.6 * Math.cos(a))} ${f(y + r * 0.6 * Math.sin(a))}" stroke="#1c1512" stroke-width="${f(Math.max(1.6, r * 0.09))}" stroke-linecap="round"/>`}<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.11)}" fill="#1c1512"/>`;
};
const lampArt = (x: number, y: number, k: number, l: number): string => {
  const wd = mix("#33476f", "#8f5525", l);
  let s = "";
  for (let i = 0; i < 5; i++)
    s += `<path d="M${f(x - (13 - i * 0.2) * k)} ${f(y - 16 * k + i * 8 * k)}h${f((26 - i * 0.4) * k)}v${f(4.6 * k)}h${f(-(26 - i * 0.4) * k)}z" fill="${wd}"/><path d="M${f(x - 13 * k)} ${f(y - 15.5 * k + i * 8 * k)}h${f(26 * k)}" stroke="#fff" stroke-opacity="${f(0.2 + 0.35 * l)}" stroke-width=".9"/>`;
  return `<path d="M${f(x - 14.5 * k)} ${f(y - 19 * k)}h${f(29 * k)}v${f(40 * k)}h${f(-29 * k)}z" fill="#000" opacity=".3" transform="translate(2 3)"/><rect x="${f(x - 11.5 * k)}" y="${f(y - 17 * k)}" width="${f(23 * k)}" height="${f(37 * k)}" fill="${mix("#16203a", "#fff0c4", l)}"/>${s}<path d="M${f(x - 14.5 * k)} ${f(y - 20 * k)}h${f(29 * k)}v${f(3.5 * k)}h${f(-29 * k)}zM${f(x - 14.5 * k)} ${f(y + 20 * k)}h${f(29 * k)}v${f(3.5 * k)}h${f(-29 * k)}z" fill="${mix("#2b3d63", "#b67c43", l)}"/>`;
};
const raysArt = (x: number, y: number, R: number): string => {
  let s = "";
  for (const [a, z] of [
    [196, 206],
    [212, 223],
    [317, 328],
    [334, 344],
    [16, 27],
    [33, 46],
    [52, 66],
    [72, 86],
    [94, 108],
    [114, 128],
    [134, 147],
    [153, 164],
  ] as const) {
    const p = (q: number) => `${f(x + R * Math.cos((q * Math.PI) / 180))} ${f(y + R * Math.sin((q * Math.PI) / 180))}`;
    s += `M${x} ${y}L${p(a)}L${p(z)}z`;
  }
  return s;
};
const benchArt = (x0: number, x1: number, fy: number, k: number, l: number): string => {
  const a = mix("#4a628f", "#e9b778", l),
    c = mix("#2b3d63", "#b77b42", l),
    d = mix("#0e1730", "#4c2810", l);
  const top = (x0: number, x1: number, y: number) =>
    `<path d="M${f(x0)} ${f(y)}H${f(x1)}l${f(5 * k)} ${f(7 * k)}H${f(x0)}z" fill="${a}"/><path d="M${f(x0)} ${f(y + 3.4 * k)}H${f(x1 + 2.5 * k)}" stroke="${d}" stroke-width="1" opacity=".55"/><rect x="${f(x0)}" y="${f(y + 7 * k)}" width="${f(x1 - x0 + 5 * k)}" height="${f(5 * k)}" fill="${c}"/><path d="M${f(x0)} ${f(y + 7.5 * k)}H${f(x1 + 5 * k)}" stroke="#fff" stroke-opacity="${f(0.15 + 0.3 * l)}"/>`;
  let sl = "";
  for (let i = 0; i < 3; i++) sl += `<rect x="${f(x0)}" y="${f(fy - 42 * k + i * 7 * k)}" width="${f(x1 - x0 - 3 * k)}" height="${f(4 * k)}" fill="${c}" opacity=".62"/>`;
  return `<path d="M${f(x0)} ${f(fy - 46 * k)}H${f(x1)}V${f(fy)}H${f(x0)}z" fill="${d}"/>${sl}${top(x0, x1, fy - 56 * k)}<path d="M${f(x0)} ${f(fy - 14 * k)}H${f(x1 + 16 * k)}V${f(fy)}H${f(x0)}z" fill="${d}"/><path d="M${f(x1 + 12 * k)} ${f(fy - 14 * k)}v${f(14 * k)}M${f(x1 - 1 * k)} ${f(fy - 46 * k)}v${f(22 * k)}" stroke="${c}" stroke-width="${f(4.5 * k)}"/>${top(x0, x1 + 16 * k, fy - 25 * k)}`;
};
const bucketArt = (x: number, y: number, k: number, l: number): string => {
  const c = ["#3d5480", "#4a628f", "#33476f"] as const,
    m = ["#c98d50", "#e2ab6a", "#a86f38"] as const;
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${k})"><ellipse cx="2" cy="0" rx="15" ry="2.5" fill="#000" opacity=".4"/><path d="M9 -22L22 -42" stroke="${mix("#5b75a8", "#f0c086", l)}" stroke-width="2.6" stroke-linecap="round"/><path d="M-14 -20C-14 -36 14 -36 14 -20" stroke="${mix("#7f95c0", "#f0dcb8", l)}" stroke-width="1.5" fill="none"/><path d="M-14 -20H14L11.5 0H-11.5z" fill="${mix(c[0], m[0], l)}"/><path d="M-14 -20H-6L-5 0H-11.5z" fill="${mix(c[1], m[1], l)}"/><path d="M6 -20H14L11.5 0H5z" fill="${mix(c[2], m[2], l)}"/><path d="M-10 -20l1.2 20M-2 -20v20M2.5 -20l-.2 20M10 -20l-1.5 20" stroke="${mix("#101a33", "#5b3114", l)}" stroke-width=".8" opacity=".7"/><path d="M-13.5 -15.5H13.5M-12.3 -5.5H12.3" stroke="${mix("#8fa3c8", "#d8c9b0", l)}" stroke-width="1.9"/><ellipse cy="-20" rx="14" ry="2.6" fill="${mix("#16213c", "#6a3d1b", l)}"/><ellipse cy="-20" rx="14" ry="2.6" fill="none" stroke="${mix("#6c86b8", "#f3cc97", l)}" stroke-width="1.1"/></g>`;
};
const BULB = "M-22 -47C-25 -30 -17 -13 -2.3 -3.5V3.5C-17 13 -25 30 -22 47H22C25 30 17 13 2.3 3.5V-3.5C17 -13 25 -30 22 -47z";
const sandArt = (id: string, flow: boolean, q: number, l: number): Drawn & { body: string; glass: string } => {
  const L = 41,
    a = 1 - q,
    yt = -3 - L * 0.88 * Math.pow(a, 0.62),
    yb = 46 - L * 0.88 * (1 - Math.pow(1 - q, 0.62)),
    pk = Math.min(6, q * 40),
    c = [mix("#7f93bd", "#ffd48a", l), mix("#56688f", "#e88f3a", l)] as const;
  return {
    d: `<clipPath id="${id}gk"><path d="${BULB}"/></clipPath>${lh(id + "gs", [0, mix(c[1], "#000000", 0.12)], [0.4, c[0]], [1, c[1]])}${lh(id + "gw", [0, mix("#2b3d63", "#9a6230", l)], [0.3, mix("#6c86b8", "#f3cc97", l)], [1, mix("#22314f", "#8a5426", l)])}${lh(id + "gg", [0, "#fff", 0.3], [0.25, "#fff", 0.05], [0.75, "#fff", 0.04], [1, "#fff", 0.22])}`,
    body: `<path d="${BULB}" fill="${mix("#0a1226", "#2a1206", l)}" opacity=".5"/><g clip-path="url(#${id}gk)">${a > 0.004 ? `<path d="M-30 ${f(yt)}Q0 ${f(yt + (flow ? 5 : 1))} 30 ${f(yt)}V0H-30z" fill="url(#${id}gs)"/><path d="M-30 ${f(yt)}Q0 ${f(yt + (flow ? 5 : 1))} 30 ${f(yt)}" stroke="#fff" stroke-opacity=".5" stroke-width="1.2" fill="none"/>` : ""}${q > 0.004 ? `<path d="M-30 ${f(yb + 3)}Q-12 ${f(yb + 1)} 0 ${f(yb - pk)}Q12 ${f(yb + 1)} 30 ${f(yb + 3)}V50H-30z" fill="url(#${id}gs)"/><path d="M-26 ${f(yb + 3)}Q-12 ${f(yb + 1)} 0 ${f(yb - pk)}" stroke="#fff" stroke-opacity=".45" stroke-width="1.2" fill="none"/>` : ""}${flow && a > 0.004 ? `<path class="yd4f" d="M0 -5V${f(yb - pk + 1)}" stroke="${c[0]}" stroke-width="2" stroke-dasharray="3 1.2"/>` : ""}</g>`,
    glass: `<path d="${BULB}" fill="url(#${id}gg)" stroke="#fff" stroke-opacity=".6" stroke-width="1.3"/><path d="M-17.5 -41C-19 -30 -15 -20 -8 -12M-8 13C-15 21 -19 31 -17.5 41" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".62" fill="none"/><path d="M18 -38C18 -30 15 -22 11 -17M11 17C15 22 18 30 18 38" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".45" fill="none"/>`,
    s: `<rect x="-31" y="-49" width="4.5" height="98" rx="2.2" fill="url(#${id}gw)"/><rect x="26.5" y="-49" width="4.5" height="98" rx="2.2" fill="url(#${id}gw)"/><rect x="-36" y="-56" width="72" height="9.5" rx="3.5" fill="url(#${id}gw)"/><rect x="-36" y="46.5" width="72" height="9.5" rx="3.5" fill="url(#${id}gw)"/><path d="M-32 -54.8H32M-32 47.7H32" stroke="#fff" stroke-opacity=".45" stroke-width="1.2" stroke-linecap="round"/><path d="M-33 -47.3H33M-33 55.2H33" stroke="#000" stroke-opacity=".35" stroke-width="1.2"/>`,
  };
};

// ── what the sauna is ────────────────────────────────────────────────────

export type SaunaMode = "off" | "heats" | "ready" | "round" | "over";
export interface Sauna {
  name: string;
  known: boolean;
  on: boolean;
  heat: number | undefined;
  target: number | undefined;
  celsius: boolean;
  mode: SaunaMode;
  /** Seconds left of the round, and how long one is. */
  left: number;
  round: number;
}

const AFTER = 30 * 60_000;
const deg = (value: number): string => `${Math.round(value)}°`;

export function saunaOf(t: LiveDraw, now = Date.now()): Sauna {
  const round = Number(t.option("round") ?? 15) || 15;
  if (t.sample) return { name: called(t, "Sauna"), known: true, on: true, heat: 142, target: 176, celsius: false, mode: "heats", left: 0, round };
  const own = t.entity,
    beside = t.role("temperature")[0],
    climate = own?.entity_id.startsWith("climate.") === true,
    known = !isGone(own),
    on = known && own!.state !== "off";
  const top = numberOf(own, "max_temp"),
    inside = numberOf(own, "current_temperature"),
    hot = t.chosen("hot");
  const celsius = top !== undefined ? top <= 130 : beside !== undefined ? isCelsius(beside) : inside !== undefined ? inside <= 45 : typeof hot === "number" && hot <= 130;
  const heat = known ? (inside ?? (isGone(beside) ? undefined : numberOf(beside))) : undefined;
  const target = !known ? undefined : climate ? numberOf(own, "temperature") : typeof hot === "number" ? hot : rule(176, celsius);
  const ready = on && heat !== undefined && target !== undefined && heat >= target - (celsius ? 3 / 1.8 : 3);
  const sauna: Sauna = { name: called(t, "Sauna", ["climate", "thermostat", "switch", "heater", "power"]), known, on, heat, target, celsius, mode: !on ? "off" : ready ? "ready" : "heats", left: 0, round };
  if (t.face.id !== "saunaglass" || !on || own === undefined) return sauna;
  const mark = t.answers.mark(liveCountKey(`sauna-round ${own.entity_id}`, "never"));
  if (mark === undefined || mark.n <= 0 || mark.at === undefined) return sauna;
  const past = now - mark.at,
    left = mark.n * 60_000 - past;
  if (left > 0) return { ...sauna, mode: "round", left: Math.min(mark.n * 60, Math.ceil(left / 1000)), round: mark.n };
  return ready && -left < AFTER ? { ...sauna, mode: "over" } : sauna;
}

/** How far it is from a cold room to its target. */
const warmth = (s: Sauna): number => (s.heat === undefined || s.target === undefined ? 0 : share(fahrenheit(s.heat, s.celsius), 68, fahrenheit(s.target, s.celsius)));
const mayStart = (s: Sauna): boolean => s.known && !s.on && s.heat !== undefined;
const saunaWords = (s: Sauna): string => (s.heat === undefined ? NO_READING : !s.on ? "Off" : s.mode === "ready" || s.mode === "over" ? "Ready" : s.target === undefined ? "On" : `Heating to ${deg(s.target)}`);
const shortWords = (s: Sauna): string => (s.mode === "heats" && s.heat !== undefined && s.target !== undefined ? `To ${deg(s.target)}` : saunaWords(s));
const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
const numberOfRoom = (s: Sauna): string => (s.heat === undefined ? "" : deg(s.heat));

// ── parts ────────────────────────────────────────────────────────────────

interface Room {
  fy: number;
  k: number;
  lx: number;
  ly: number;
  px: number;
  lamp: boolean;
  /** The words lie where the bucket stands. */
  noBucket?: boolean;
  bare: boolean;
  dial?: string;
}
/** The whole room, or for the glass only its wall and its light. */
function room(b: LiveBox, s: Sauna, id: string, o: Room): Drawn {
  const { w: W, h: H, watch: w } = b,
    l = s.on ? 1 : 0,
    h = s.on ? 0.1 + 0.9 * warmth(s) : 0,
    wide = isWide(b),
    { fy, k, lx, ly, px: x } = o;
  const pane = (dx: number, y: number, high: number) => `M${f(x + W * dx)} ${f(H * y)}l${f(W * 0.09)} ${f(-H * 0.035)}v${f(H * high)}l${f(-W * 0.09)} ${f(H * 0.035)}z`;
  const window = l === 1 ? "" : `<path d="${pane(0, 0.2, 0.2)}${pane(0.105, 0.16, 0.2)}${pane(0, 0.42, 0.14)}${pane(0.105, 0.38, 0.14)}" fill="#9fc3ff" opacity=".25"/>`;
  const S = o.bare ? undefined : stoveArt(id, l, h),
    sx = wide ? W - 58 * k * (w ? 0.9 : 1) : W - 40 * k;
  const floor = times(Math.ceil(W / 16) + 1, (i) => `M${i * 16} ${f(fy)}L${f(W / 2 + (i * 16 - W / 2) * 1.7)} ${f(H)}`).join("");
  const haze =
    s.mode !== "ready"
      ? ""
      : `<g fill="none" stroke="#fff" stroke-width="${f(5 * k)}" stroke-linecap="round" opacity=".1">${[-14, 2, 16].map((q, i) => `<path d="M${f(sx + q * k)} ${f(fy - (78 + i * 4) * k)}q${f(9 * k)} ${f(-13 * k)} 0 ${f(-26 * k)}t0 ${f(-26 * k)}"/>`).join("")}</g>`;
  const inside =
    S === undefined
      ? ""
      : `${o.lamp ? lampArt(lx, ly, w ? 0.62 : growth(b, 361, 218), l) : ""}${o.dial ?? ""}${benchArt(-6, W * (wide ? 0.4 : 0.41), fy + 2, k, l)}${!o.noBucket && (wide || !w) ? bucketArt(W * (wide ? (w ? 0.37 : 0.31) : 0.35), fy + 2 - 54 * k, +(k * 0.95).toFixed(2), l) : ""}<g transform="translate(${f(sx)} ${f(fy + 5 * k)}) scale(${k.toFixed(2)})">${S.s}</g>${haze}`;
  return {
    d: `${rg(`${id}L`, lx, ly, Math.max(W * 0.62, H * 0.8), [0, "#ffe2a6", 0.85], [0.28, "#ffc06a", 0.34], [1, "#ffb050", 0])}${rg(`${id}V`, W * 0.5, H * 0.36, Math.max(W, H) * 0.72, [0, "#000", 0], [0.55, mix("#040817", "#1a0a02", l), 0.18], [1, mix("#040817", "#1a0a02", l), 0.78])}${lg(`${id}F`, [0, mix("#1a2745", "#7d4f28", l)], [1, mix("#0a1022", "#2a160a", l)])}${S?.d ?? ""}${rg(`${id}G`, o.bare ? W : sx, o.bare ? H : fy - 58 * k, Math.max(W * 0.55, 90), [0, "#ff7a26", 0.75], [0.4, "#ff6a1a", 0.28], [1, "#ff6a1a", 0])}`,
    s: `${wallArt(W, Math.min(H, fy), w ? 13 : 20 * growth(b, 361, 218), l, !w || wide)}${window}<path d="${raysArt(lx, ly, Math.max(W, H) * 0.75)}" fill="#ffe7b0" opacity="${f(l * 0.1)}"/><rect width="${f(W)}" height="${f(Math.min(H, fy))}" fill="url(#${id}L)" opacity="${l}"/>${fy < H ? `<rect y="${f(fy)}" width="${f(W)}" height="${f(H - fy)}" fill="url(#${id}F)"/><path d="${floor}" stroke="#000" stroke-width="2" opacity=".35"/><path d="M0 ${f(fy)}H${f(W)}" stroke="#000" stroke-width="2" opacity=".5"/>` : ""}<rect width="${f(W)}" height="${f(H)}" fill="url(#${id}V)"/><rect width="${f(W)}" height="${f(H)}" fill="url(#${id}G)" opacity="${f(h * l * 0.9)}"/>${inside}`,
  };
}

const power = (t: LiveDraw): TemplateResult => html`<div class="btn pw">${t.symbol("power", t.box.watch ? 14 : 17)}</div>`;

/** The track of the slide. It always says what the slide does. */
function track(t: LiveDraw, s: Sauna, width = t.box.w, place = ""): TemplateResult {
  const b = t.box,
    w = b.watch,
    L = b.low,
    h = L ? b.h - (w ? 8 : 10) : w ? 36 : 46,
    m = L ? (w ? 4 : 5) : w ? 5 : 8,
    n = width > (w ? 150 : 180),
    size = n && !L ? (w ? 13 : 14.5) : w ? 11.5 : 12.5;
  const arrows = html`<div class="cv">${times(n ? 2 : 1, () => t.symbol("chevron.compact.right", w ? 12 : 15))}</div>`,
    px = width - 2 * m - h - (n ? 17 : w ? 5 : 8) - (n ? 26 : 13);
  const words =
    L && n
      ? html`<div class="col sp">
            ${line("nm", s.name, px - 44, w ? 13 : 14.5)}
            <div class="sub">Slide to heat</div>
          </div>
          <div class="nm">${numberOfRoom(s)}</div>
          ${arrows}`
      : html`<div class=${n ? "nm" : "sub"}>${firstFit(px, size, "Slide to heat", "Heat")}</div>
          ${arrows}`;
  return html`<div class=${`trk${n ? "" : " s"}`} style=${`--th:${f(h)}px;${place === "" ? `left:${m}px;right:${m}px;bottom:${m}px` : place}`}>
    <div class="tx">${words}</div>
    <div class="kn">${t.symbol("flame.fill", w ? 16 : 21)}</div>
  </div>`;
}

const foot = (s: Sauna, height: number, end: string): TemplateResult => html`<div class="foot" style=${`height:${height}px;background:linear-gradient(transparent,${mix("#070b18", "#140803", s.on ? 1 : 0)}${end})`}></div>`;

/** The low tile of both looks. */
function low(t: LiveDraw, s: Sauna, said: string): TemplateResult {
  const b = t.box,
    w = b.watch,
    id = artId("sl"),
    button = s.on && b.w > (w ? 150 : 200),
    number = numberOfRoom(s);
  const drawn = `<defs>${rg(`${id}g`, b.w, b.h, b.w * 0.6, [0, "#ff7a26", 0.8], [1, "#ff6a1a", 0])}${lh(`${id}v`, [0, "#000", 0.45], [1, "#000", 0.1])}</defs>${wallArt(b.w, b.h, w ? 13 : 19, s.on ? 1 : 0, true)}<rect width="${f(b.w)}" height="${f(b.h)}" fill="url(#${id}v)"/><rect width="${f(b.w)}" height="${f(b.h)}" fill="url(#${id}g)" opacity="${s.on ? f(warmth(s)) : 0}"/>`;
  if (mayStart(s)) return html`${scene(b, drawn)}${track(t, s)}`;
  // A watch tile this narrow has no room beside the number.
  if (w && b.w <= 150 && number !== "")
    return html`${scene(b, drawn)}
      <div class="pad" style="justify-content:center;padding:0 11px">
        <div class="nm ink">${number}</div>
        ${line("sub ink", said, b.w - 22, 11.5)}
      </div>`;
  const px = b.w - (w ? 17 : 24) - 9 - (number === "" ? 0 : w ? 42 : 54) - (button ? (w ? 43 : 49) : 0);
  return html`${scene(b, drawn)}
    <div class="pad" style=${`flex-direction:row;align-items:center;gap:9px;padding:0 ${w ? 6 : 9}px 0 ${w ? 11 : 15}px`}>
      <div class="col sp">${line("nm ink", s.name, px, w ? 13 : 14.5)}${line("sub ink", said, px, w ? 11.5 : 12.5)}</div>
      <div class="val ink">${number}</div>
      ${button ? power(t) : nothing}
    </div>`;
}

const cls = (s: Sauna): string => (s.known ? "" : "off");

/** One line: over the slide there is no room for a word of its own. */
const asLine = (own: LiveDraw): LiveDraw => (own.box.low || own.box.watch || own.box.h >= 100 ? asStrip(own) : { ...own, box: { ...own.box, low: true } });

const sauna: LiveStill = (own) => {
  const t = asLine(own);
  const s = saunaOf(t),
    b = t.box,
    w = b.watch,
    { w: W, h: H } = b,
    vars = `--c:${s.on ? "#ff7a2f" : "#7fa4e8"}`,
    narrow = b.w < 200;
  if (b.low) return { vars, cls: cls(s), body: low(t, s, narrow ? shortWords(s) : saunaWords(s)) };
  const wide = isWide(b),
    // What hangs in the room is as large as the room.
    g = growth(b, 361, 218),
    start = mayStart(s),
    // Over the slide there is one line: the number and the name beside each other.
    tight = !w && start && H < 144,
    ft = start ? (w ? 46 : 62) : w ? 35 : 50,
    k = wide ? (w ? 0.66 : C((H - ft) / 160, 0.7, 1.1 * Math.max(1, W / 361) + C((H - 260) / 300, 0, 0.3))) : w ? 0.52 : C((H - ft) / 190, 0.62, 0.86),
    id = artId("sa");
  const tx = wide ? W * (w ? 0.67 : 0.625) : W * (w ? 0.24 : 0.18),
    ty = wide ? (w ? 30 : tight ? 34 : 52 * g) : H * 0.44,
    F = (value: number | undefined) => (value === undefined ? undefined : fahrenheit(value, s.celsius)),
    small = w && !wide;
  const R = room(b, s, id, {
    fy: H - ft + (w ? 6 : 8),
    k,
    lx: wide ? W * (w ? 0.51 : 0.44) : W * 0.64,
    ly: wide ? (w ? 27 : tight ? 32 : 48 * g) : w ? 20 : 30,
    px: W * (wide ? 0.4 : 0.22),
    // Beside the number there is no room for it on a narrow one.
    lamp: wide && (w || W >= 300),
    noBucket: tight,
    bare: false,
    dial: wide || (H > (w ? 95 : 170) && !(w && mayStart(s))) ? dialArt(tx, ty, wide ? (w ? 13 : 23 * g) : w ? 10 : 16, F(s.heat), F(s.target), s.on ? 1 : 0) : "",
  });
  const px = W - (w ? 20 : 28),
    top = px - (s.on && !small ? 50 : 0);
  return {
    vars,
    cls: cls(s),
    body: html`${scene(b, `<defs>${R.d}</defs>${R.s}`)}${foot(s, ft + (w ? 14 : 26), "e8 70%")}
      <div class="pad">
        ${tight ? html`<div class="row" style="align-items:baseline;gap:8px">
          <div class="val ink">${numberOfRoom(s)}</div>
          <div class="sub ink">${firstFit((wide ? W * 0.5 : W) - 82, 12.5, `${s.name}, off`, "Off")}</div>
        </div>` : html`<div class="row" style="align-items:flex-start">
          <div class="sp">
            <div class=${`${small ? "val" : "big"} ink`} style=${bigger(g)}>${numberOfRoom(s)}</div>
            ${start ? html`<div style="margin-top:2px">${line("sub ink", small ? "Off" : `${s.name}, off`, wide ? W * 0.42 : top, w ? 11.5 : 12.5)}</div>` : nothing}
          </div>
          ${s.on && !small ? power(t) : nothing}
        </div>`}
        ${start ? nothing : html`<div class="end">${line("nm ink", s.name, px, w ? 13 : 14.5)}${line("sub ink", wide ? saunaWords(s) : shortWords(s), px, w ? 11.5 : 12.5)}</div>`}
      </div>
      ${start ? track(t, s) : nothing}`,
  };
};

// ── the sand glass ───────────────────────────────────────────────────────

const saunaglass: LiveStill = (own) => {
  const t = asLine(own);
  const s = saunaOf(t),
    b = t.box,
    w = b.watch,
    { w: W, h: H } = b,
    m = s.mode,
    vars = `--c:${s.on ? "#ff9d45" : "#7fa4e8"}`,
    id = artId("sg"),
    l = s.on ? 1 : 0,
    start = mayStart(s),
    // On a tile that is no wider than high the glass stands in the middle.
    wide = isWide(b) && (w || W > H * 1.2),
    g = growth(b, 361, 186),
    time = clock(s.left);
  if (b.low) return { vars, cls: cls(s), body: low(t, s, m === "round" ? `${time} left` : m === "over" ? "Round over" : w ? shortWords(s) : saunaWords(s)) };
  const sand = m === "heats" ? warmth(s) : m === "round" ? 1 - s.left / (s.round * 60) : 1,
    flows = m === "round" || (m === "heats" && s.heat !== undefined),
    big = m === "round" ? time : numberOfRoom(s);
  const hint = m === "ready" ? `Tap for ${s.round} min` : m === "over" ? "Tap for one more" : "",
    under = w && start ? 36 : 0;
  const ft = wide ? 0 : start ? (w ? 42 : 58) : w ? 33 : hint === "" ? 48 : 50,
    k = Math.max(0.1, wide ? Math.min((H - (w ? 12 : 16) - under) / 128, w ? Infinity : (W * 0.41 - 4) / (W > 370 ? 88 : 78)) : Math.min((H - ft - (w ? 10 : 14)) / 128, (W - 16) / 84));
  const cx = wide ? W * (w ? 0.24 : 0.21) : start ? W / 2 : W * (w ? 0.35 : 0.42),
    cy = wide ? (H - under) / 2 : (H - ft) / 2 + (w ? 2 : 3),
    G = sandArt(id, flows, sand, l);
  const R = room(b, s, id, { fy: H + 2, k: 1, lx: wide ? W * 0.42 : W * 0.2, ly: -10, px: wide ? W * 0.74 : W * 0.6, lamp: false, bare: true });
  const glass = `<g transform="translate(${f(cx)} ${f(cy)}) scale(${k.toFixed(2)})"><rect x="-17" y="-63" width="38" height="130" rx="10" fill="#000" opacity=".36"/><rect x="-19" y="-65" width="38" height="130" rx="10" fill="${mix("#33476f", "#c78a4e", l)}"/><rect x="-18" y="-64" width="36" height="128" rx="9" fill="none" stroke="#fff" stroke-opacity=".28"/><path d="M-9 -62C-6 -20 -12 20 -8 62M4 -62C8 -26 1 24 6 62" stroke="${mix("#1b2745", "#7d481d", l)}" stroke-width="1" fill="none" opacity=".5"/><g opacity=".34" transform="translate(4 6)"><path d="M-36 -56H36V-46H25C26 -28 17 -13 4 0 17 13 26 28 25 46H36V56H-36V46H-25C-26 28 -17 13 -4 0-17 -13-26 -28-25 -46H-36z" fill="#000"/></g>${G.s}${G.body}${G.glass}<circle r="6.5" fill="${mix("#8fa3c8", "#c89338", l)}"/><circle r="6.5" fill="none" stroke="#000" stroke-opacity=".35"/><circle cx="-1.5" cy="-1.8" r="2.4" fill="#fff" opacity=".6"/></g>`;
  const drawn = scene(b, `<defs>${R.d}${G.d}${lh(`${id}sh`, [0, "#000", 0], [1, mix("#050917", "#140702", l), 0.62])}</defs>${R.s}${wide ? `<rect width="${f(W)}" height="${f(H)}" fill="url(#${id}sh)"/>` : ""}${glass}`);
  const name = m === "round" ? (wide ? "Your round" : "Round") : s.name,
    nm = w ? 13 : 14.5,
    sub = w ? 11.5 : 12.5;
  if (wide) {
    const left = W * (w ? 0.44 : 0.41),
      px = W - left - (w ? 9 : 14);
    const second = m === "round" ? `of ${s.round} min, ${numberOfRoom(s)}` : m === "over" ? (w ? hint : "Round over") : m === "ready" && w ? hint : m === "heats" && w ? shortWords(s) : saunaWords(s);
    // On a lower tile the words stand closer, and the number beside the name
    // where the slide is under them.
    const close = !w && H < 170, lower = close && H < 140;
    const third = w || start || lower ? "" : hint !== "" ? hint : m === "heats" && s.heat !== undefined && s.target !== undefined ? "Then your round" : "";
    return {
      vars,
      cls: cls(s),
      body: html`${drawn}
        ${close ? html`<div class="pad" style=${`left:${f(left)}px;padding-left:0`}>
          <div class="row" style="align-items:flex-start;gap:6px">
            <div class="col sp">${line("nm ink", name, px - (s.on ? 46 : start ? (lower ? 52 : 80) : 0), nm)}
              ${start || big === "" ? nothing : html`<div class="big ink" style="margin-left:-1px">${big}</div>`}
              ${line(lower || start ? "sub ink" : "nm ink", second, px, lower || start ? sub : nm)}${third === "" ? nothing : html`<div style="margin-top:2px">${line("sub ink", third, px, sub)}</div>`}
            </div>
            ${start ? html`<div class=${lower ? "val ink" : "big ink"}>${big}</div>` : s.on ? power(t) : nothing}
          </div>
        </div>` : html`<div class="pad" style=${`left:${f(left)}px;padding-left:0`}>
          <div class="row" style=${`min-height:${start ? 0 : w ? 34 : 40}px`}>
            <div class="sp">${line("nm ink", name, px - (s.on ? 50 : 0), nm)}</div>
            ${s.on ? power(t) : nothing}
          </div>
          <div class="big ink" style=${`margin:${w ? 0 : 6}px 0 ${w ? 2 : 6}px -1px;${bigger(g)}`}>${big}</div>
          ${line(w ? "sub ink" : "nm ink", second, px, w ? sub : nm)}${third === "" ? nothing : html`<div style="margin-top:2px">${line("sub ink", third, px, sub)}</div>`}
        </div>`}
        ${start ? (w ? track(t, s) : track(t, s, W * 0.59 + 4, `left:${f(W * 0.41 - 1)}px;right:13px;bottom:13px`)) : nothing}`,
    };
  }
  const px = W - (w ? 20 : 28),
    first = m === "round" && w ? time : hint === "" ? name : m === "ready" ? "Ready" : "Round over",
    then = m === "round" ? `of ${s.round} min` : hint === "" ? shortWords(s) : "Tap to turn",
    room2 = px - (w ? 0 : 62);
  return {
    vars,
    cls: cls(s),
    body: html`${drawn}${foot(s, ft + (w ? 16 : 30), "f0 62%")}${
      start
        ? html`<div class="pad">
              ${w || W <= 240 ? nothing : line("nm ink", s.name, px * 0.4, nm)}
              <div class=${w || W <= 240 ? "nm ink" : "big ink"} style=${w || W <= 240 ? "" : `margin:5px 0 4px -1px;${bigger(Math.min(g, 1.7))}`}>${big}</div>
              <div class="sub ink">Off</div>
            </div>
            ${track(t, s)}`
        : html`${s.on ? html`<div class="lb" style=${`right:${w ? 5 : 8}px;top:${w ? 5 : 8}px`}>${power(t)}</div>` : nothing}
            <div class="pad">
              <div class="end row" style="align-items:flex-end;gap:4px">
                <div class="col sp">${line("nm ink", first, room2, nm)}${line("sub ink", then, room2, sub)}</div>
                ${w ? nothing : html`<div class=${`${W > 240 ? "big" : "val"} ink`} style=${bigger(W > 240 ? Math.min(g, 1.7) : 1)}>${big}</div>`}
              </div>
            </div>`
    }`,
  };
};

/** The same in plain facts, for a whole style. */
export function saunaPlain(t: LiveDraw): LivePlain {
  const s = saunaOf(t),
    base = { icon: t.icon, name: s.name } as const,
    value = s.heat === undefined ? "?" : String(Math.round(s.heat));
  if (!s.on) {
    if (!mayStart(s)) return { ...base, kind: { is: "level", share: undefined }, value: "?", unit: "", line: NO_READING, tone: "rest", buttons: [], isGone: true };
    return { ...base, kind: { is: "slide", share: 0, isOpen: false, hint: "Slide to heat" }, value, unit: "°", line: "Off", tone: "rest", buttons: [], isGone: false };
  }
  const at = (one: number | undefined) => (one === undefined ? undefined : share(fahrenheit(one, s.celsius), 50, 220)),
    round = s.mode === "round";
  return {
    ...base,
    kind: round ? { is: "clock", left: s.left / (s.round * 60), isRunning: true } : { is: "dial", now: at(s.heat), target: at(s.target) },
    value: round ? clock(s.left) : value,
    unit: round || s.heat === undefined ? "" : "°",
    line: round ? "Your round" : s.mode === "over" ? "Round over" : saunaWords(s),
    tone: s.mode === "ready" || s.mode === "over" ? "good" : "warm",
    buttons: [{ id: "off", icon: "power" }],
    isGone: false,
  };
}

export const saunaStills = { sauna, saunaglass };
export const SAUNA_STYLES = `
:is(.k-sauna,.k-saunaglass){background:#141a2b}
:is(.k-sauna,.k-saunaglass) .big{text-shadow:0 2px 8px #0009}
:is(.k-sauna,.k-saunaglass) .foot{position:absolute;left:0;right:0;bottom:0}
:is(.k-sauna,.k-saunaglass) .pw{background:#0000005c;box-shadow:inset 0 0 0 1px #ffffff2e;color:#fff}
:is(.k-sauna,.k-saunaglass) .trk{position:absolute;height:var(--th);border-radius:99px;background:#060b18a8;box-shadow:inset 0 0 0 1px #ffffff2a;overflow:hidden}
:is(.k-sauna,.k-saunaglass) .kn{position:absolute;top:4px;bottom:4px;left:4px;aspect-ratio:1;border-radius:50%;background:linear-gradient(#fff,#e2e6ee);color:#e0551a;display:grid;place-items:center;box-shadow:0 2px 7px #0007}
:is(.k-sauna,.k-saunaglass) .tx{position:absolute;left:calc(var(--th) + 5px);right:12px;top:0;bottom:0;display:flex;align-items:center;justify-content:space-between;gap:4px}
:is(.k-sauna,.k-saunaglass) .trk.s .tx{left:calc(var(--th) + 1px);right:7px;gap:0}.wx :is(.k-sauna,.k-saunaglass) .trk.s .tx{right:4px}
:is(.k-sauna,.k-saunaglass) .trk .sub{color:#fff;font-weight:600}
:is(.k-sauna,.k-saunaglass) .cv{display:flex;color:#ffffffb0;flex:none}:is(.k-sauna,.k-saunaglass) .cv svg+svg{margin-left:-5px}`;
