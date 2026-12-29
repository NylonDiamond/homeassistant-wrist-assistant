// The still of the cut: every depth of the meat has its own heat, and so its own
// color. The app's is `LiveSteakCut.swift`, with the same tables.

import type { LivePlain } from "../dress/plain.js";
import { probeOf, probeWords, isDone, probeName } from "./yard-grill.js";
import { type Drawn, type LiveDraw, type LiveStill, NO_READING, artId, bigger, clamp, f, fahrenheit, given, growth, heatWords, html, isWide, lg, lh, line, lu, mix, nothing, numberOf, ramp, rg, rnd, rule, scene, times } from "./yard-kit.js";

export type Meat = "beef" | "chicken" | "other";
interface Kind {
  colors: readonly (readonly [number, string])[];
  /** Each word from a heat up. Rare beside chicken would be wrong. */
  words: readonly (readonly [number, string])[];
  marks: readonly (readonly [string, number])[];
  low: number;
  high: number;
  crust: readonly [string, string, string];
}
const DARK = ["#2a130a", "#5d3018", "#8a4f2a"] as const;
/** Every heat is in °F. */
export const MEATS: Readonly<Record<Meat, Kind>> = {
  beef: {
    colors: [
      [45, "#7a1a34"],
      [95, "#8f1830"],
      [118, "#b41f38"],
      [128, "#cf3d49"],
      [136, "#dc6065"],
      [145, "#d98a80"],
      [153, "#c09280"],
      [162, "#9c7763"],
      [185, "#80604c"],
      [212, "#55321f"],
    ],
    words: [
      [0, "Raw inside"],
      [120, "Rare"],
      [130, "Medium rare"],
      [140, "Medium"],
      [150, "Medium well"],
      [160, "Well done"],
    ],
    marks: [
      ["Rare", 121],
      ["Medium", 141],
      ["Well", 162],
    ],
    low: 108,
    high: 172,
    crust: DARK,
  },
  chicken: {
    colors: [
      [45, "#d98d86"],
      [100, "#dc968c"],
      [130, "#e8b5a4"],
      [150, "#f1d2bb"],
      [165, "#f7e8d2"],
      [185, "#efd9b8"],
      [212, "#c98f4e"],
    ],
    words: [
      [0, "Raw inside"],
      [120, "Not yet done"],
      [165, "Done"],
    ],
    marks: [
      ["Raw", 118],
      ["Done", 165],
    ],
    low: 100,
    high: 185,
    crust: ["#6b3410", "#a8611f", "#d99a48"],
  },
  other: {
    colors: [
      [45, "#c97a78"],
      [100, "#d08c84"],
      [125, "#dba697"],
      [145, "#e0bda8"],
      [165, "#d9be9f"],
      [190, "#c09c78"],
      [212, "#8f6240"],
    ],
    words: [],
    marks: [],
    low: 100,
    high: 210,
    crust: DARK,
  },
};
/** "Medium rare". Nothing for meat that has no such words. */
export const meatWord = (meat: Meat, heat: number, celsius: boolean): string => [...MEATS[meat].words].reverse().find(([from]) => heat >= rule(from, celsius))?.[1] ?? "";

const C = clamp;
const meatArt = (id: string, W: number, H: number, meat: Meat, T: number, det: boolean): Drawn => {
  const M = MEATS[meat],
    u = (x: number, y: number) => `${f(x * W)} ${f(y * H)}`,
    dx = W * 0.055,
    dy = -H * 0.36;
  const P = `M${u(0.02, 0.56)}C${u(-0.01, 0.26)} ${u(0.05, 0.07)} ${u(0.2, 0.07)}C${u(0.4, 0.07)} ${u(0.55, 0.14)} ${u(0.74, 0.06)}C${u(0.93, 0)} ${u(1.01, 0.22)} ${u(0.985, 0.52)}C${u(0.985, 0.82)} ${u(0.93, 0.97)} ${u(0.78, 0.96)}C${u(0.55, 0.94)} ${u(0.4, 1.01)} ${u(0.2, 0.97)}C${u(0.06, 0.95)} ${u(0.03, 0.82)} ${u(0.02, 0.56)}z`;
  const N = det ? 22 : 14,
    R = H * 0.5;
  let face = "";
  for (let i = N; i >= 0; i--) {
    const x = i / N,
      t = T + (214 - T) * Math.pow(1 - x, 3.3),
      c = x < 0.05 ? M.crust[0] : x < 0.1 ? mix(M.crust[1], ramp(M.colors, t), 0.35) : ramp(M.colors, t);
    face += i === N ? `<path d="${P}" fill="${c}"/>` : `<path d="${P}" fill="none" stroke="${c}" stroke-width="${f(2 * R * x + 2)}" stroke-linejoin="round"/>`;
  }
  let fib = "",
    fat = "",
    marks = "",
    salt = "";
  for (let i = 0; i < (det ? 70 : 26); i++) {
    const x = rnd(i) * W,
      y = rnd(i + 90) * H,
      l = 5 + rnd(i + 40) * 9;
    fib += `M${f(x)} ${f(y)}q${f(l * 0.5)} ${f(-1.6)} ${f(l)} ${f(rnd(i + 7) * 2 - 1)}`;
  }
  for (let i = 0, n = det ? 18 : 8, c = det ? 6 : 4; i < n; i++) {
    const x = 0.13 + (((i % c) + rnd(i + 500) * 0.75) * 0.75) / c,
      y = 0.26 + (Math.floor(i / c) + 0.15 + rnd(i + 520) * 0.6) * (det ? 0.17 : 0.25),
      l = 0.035 + rnd(i + 560) * 0.05,
      s1 = (rnd(i + 540) - 0.5) * 0.16,
      s2 = (rnd(i + 580) - 0.5) * 0.14;
    fat += `M${u(x, y)}q${u(l * 0.5, s1)} ${u(l, s1 * 0.4)}t${u(l * 0.8, s2)}`;
    if (i % 3 === 1) fat += `M${u(x + l, y + s1 * 0.4)}q${u(0.004, 0.05)} ${u(l * 0.5, 0.09)}`;
  }
  for (let i = 0; i < (det ? 7 : 5); i++) {
    const x = 0.1 + i * (det ? 0.128 : 0.19);
    marks += `M${u(x, 0.13)}l${f(dx * 1.02)} ${f(dy * 0.94)}`;
  }
  for (let i = 0; i < (det ? 26 : 0); i++) {
    const x = 0.08 + rnd(i + 300) * 0.84,
      z = rnd(i + 400);
    salt += `M${f(x * W + dx * z)} ${f(H * 0.06 + dy * z * 0.9)}h.01`;
  }
  return {
    d: `<clipPath id="${id}k"><path d="${P}"/></clipPath>${lu(id + "c", 0, dy, W * 0.2, H * 0.5, [0, M.crust[2]], [0.55, M.crust[1]], [1, M.crust[0]])}${lu(id + "g", 0, 0, 0, H, [0, "#fff", 0.3], [0.3, "#fff", 0], [0.75, "#000", 0], [1, "#000", 0.34])}${lh(id + "h", [0, "#ffd9a8", 0.55], [0.6, "#ffd9a8", 0.12], [1, "#ffd9a8", 0])}`,
    s: `<path d="M${u(0.03, 1)}C${u(0.2, 1.12)} ${u(0.8, 1.12)} ${u(1.05, 0.9)}C${u(1.1, 0.98)} ${u(1, 1.14)} ${u(0.6, 1.15)}C${u(0.2, 1.17)} ${u(-0.04, 1.1)} ${u(0.03, 1)}z" fill="#000" opacity=".5"/>${T > 112 && meat === "beef" ? `<path d="M${u(0.1, 0.98)}C${u(0.02, 1.1)} ${u(0.2, 1.18)} ${u(0.42, 1.13)}C${u(0.6, 1.2)} ${u(0.74, 1.13)} ${u(0.72, 1)}z" fill="${mix("#7d1420", "#6b3520", (T - 125) / 35)}" opacity=".8"/><path d="M${u(0.16, 1.09)}Q${u(0.3, 1.13)} ${u(0.42, 1.09)}" stroke="#fff" stroke-opacity=".45" stroke-width="1.2" fill="none" stroke-linecap="round"/>` : ""}
 ${[1, 0.82, 0.64, 0.46, 0.28, 0.12].map((k) => `<path d="${P}" transform="translate(${f(dx * k)} ${f(dy * k)})" fill="url(#${id}c)"/>`).join("")}<path d="${marks}" stroke="#160804" stroke-width="${f(H * 0.075)}" stroke-linecap="round" opacity=".72" fill="none"/><path d="M${u(0.12, 0.05)}l${f(dx * 0.9)} ${f(dy * 0.86)}" stroke="none"/><path d="M${f(W * 0.09 + dx)} ${f(H * 0.2 + dy)}C${f(W * 0.14 + dx)} ${f(H * 0.075 + dy)} ${f(W * 0.3 + dx)} ${f(H * 0.09 + dy)} ${f(W * 0.5 + dx)} ${f(H * 0.12 + dy)}" stroke="url(#${id}h)" stroke-width="2" fill="none" stroke-linecap="round"/><path d="${salt}" stroke="#fff" stroke-width="1.7" stroke-linecap="round" opacity=".85"/>
 <g clip-path="url(#${id}k)">${face}<path d="${fib}" stroke="${meat === "beef" ? "#4a0f16" : "#b98d74"}" stroke-width=".9" fill="none" opacity=".26"/><path d="${fat}" stroke="${mix("#f7dcd2", "#ecd0a4", (T - 90) / 80)}" stroke-width="${f(H * 0.05)}" fill="none" stroke-linecap="round" opacity="${meat === "beef" ? 0.16 : 0.1}"/><path d="${fat}" stroke="${mix("#fbe6dc", "#f0d8ae", (T - 90) / 80)}" stroke-width="${f(Math.max(0.7, H * 0.015))}" fill="none" stroke-linecap="round" opacity="${meat === "beef" ? 0.55 : 0.22}"/><path d="${P}" fill="url(#${id}g)"/><path d="M${u(0.12, 0.2)}Q${u(0.2, 0.14)} ${u(0.36, 0.17)}M${u(0.62, 0.2)}Q${u(0.74, 0.14)} ${u(0.84, 0.17)}" stroke="#fff" stroke-width="${f(H * 0.035)}" opacity=".3" fill="none" stroke-linecap="round"/></g><path d="${P}" fill="none" stroke="${M.crust[0]}" stroke-width="1.6"/><path d="M${u(0.05, 0.24)}C${u(0.09, 0.1)} ${u(0.18, 0.07)} ${u(0.3, 0.08)}" stroke="#ffcf9c" stroke-opacity=".5" stroke-width="1.2" fill="none" stroke-linecap="round"/>`,
  };
};
const probeArt = (id: string, x: number, y: number, x2: number, y2: number, k: number): string => {
  const L = Math.hypot(x2 - x, y2 - y),
    a = (Math.atan2(y2 - y, x2 - x) * 180) / Math.PI;
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})"><path d="M2 ${2.6 * k}H${f(L)}" stroke="#000" stroke-width="${3 * k}" opacity=".32" stroke-linecap="round"/><path d="M0 0L${7 * k} ${-2 * k}H${f(L)}V${2 * k}H${7 * k}z" fill="url(#${id}p)"/><path d="M${7 * k} ${-1 * k}H${f(L)}" stroke="#fff" stroke-width="${0.8 * k}" opacity=".9"/><circle r="${1.6 * k}" cx="${2 * k}" fill="#fff"/></g>`;
};

export function cutOf(t: LiveDraw, now = Date.now()) {
  const own = given(t),
    option = t.option("meat"),
    meat: Meat = option === "chicken" || option === "other" ? option : "beef";
  if (t.sample) return { name: own || "Ribeye", meat, probe: { name: "Ribeye", heat: 131, target: 135, minutes: 6, celsius: false } };
  const goal = t.chosen("goal"),
    celsius = t.entity?.attributes?.unit_of_measurement === "°C";
  const typed = typeof goal === "number" ? goal : meat === "chicken" ? rule(165, celsius) : undefined;
  const name = own || (t.entity === undefined ? t.name : probeName(t.nameOf(t.entity), t.deviceOf(t.entity)));
  t.answers.ages();
  return { name, meat, probe: probeOf(t.entity, name, t.role("target")[0], typed, t.role("minutes")[0], now, t.answers.said(t.entity)) };
}

const steakcut: LiveStill = (t) => {
  const { name, meat, probe } = cutOf(t),
    b = t.box,
    w = b.watch,
    W = b.w,
    H = b.h,
    id = artId("st"),
    M = MEATS[meat],
    wide = isWide(b) && (w || W > H * 1.3),
    g = growth(b, 361, 186),
    heat = probe.heat;
  const F = (value: number) => fahrenheit(value, probe.celsius),
    yb = H * (wide || W > 240 ? 0.3 : 0.34),
    mini = H < (w ? 100 : 140) || W < (w ? 90 : 150),
    rows = w ? 9 : 20;
  const grain = times(rows, (i) => {
    const y = yb + 4 + (H - yb) * Math.pow((i + 0.5) / rows, 1.25);
    return `M-5 ${f(y)}C${f(W * 0.3)} ${f(y + rnd(i) * 7 - 3.5)} ${f(W * 0.62)} ${f(y + rnd(i + 20) * 8 - 4)} ${f(W + 5)} ${f(y + rnd(i + 50) * 4 - 2)}`;
  }).join("");
  const board = `<rect width="${f(W)}" height="${f(yb)}" fill="url(#${id}w)"/><rect y="${f(yb)}" width="${f(W)}" height="${f(H - yb)}" fill="url(#${id}b)"/><path d="${grain}" stroke="#120906" stroke-width="1.3" fill="none" opacity=".42"/><path d="${grain}" transform="translate(0 1.4)" stroke="#e0a878" stroke-width=".7" fill="none" opacity=".13"/><path d="M0 ${f(yb + 0.7)}H${f(W)}" stroke="#e8b88c" stroke-opacity=".34" stroke-width="1.4"/><rect width="${f(W)}" height="${f(H)}" fill="url(#${id}l)"/>`;
  const defs = `${lg(`${id}w`, [0, "#1d1a1b"], [1, "#0f0c0c"])}${lg(`${id}b`, [0, "#4d3022"], [0.5, "#3a2318"], [1, "#1c100b"])}${rg(`${id}l`, W * 0.62, yb, W * 0.62, [0, "#ffd7a4", 0.2], [0.6, "#ffd7a4", 0], [1, "#000", 0.25])}${lg(`${id}p`, [0, "#f4f7fa"], [0.45, "#aab2bb"], [1, "#5b636d"])}`;
  const broad = wide ? W * (w ? 0.5 : 0.545) : W * (w ? 0.84 : 0.82),
    sh = wide ? Math.min(broad * (!w && H > 260 ? 0.48 : 0.4), H * (w ? 0.36 : 0.42)) : mini ? Math.min(broad * 0.36, H * 0.35) : broad * (w ? 0.36 : W > 240 ? 0.46 : 0.385),
    // A steak is no strip: on a long tile it keeps its shape.
    sw = wide && !w ? Math.min(broad, sh / 0.32) : broad;
  const sx = wide ? Math.min(W - sw - (w ? 2 : 26), w ? Infinity : W * 0.68 - sw / 2) : W * 0.07,
    low = H - (mini ? (w ? 12 : 16) : w ? 32 : 61) - sh - (mini ? 0 : 2),
    sy = wide ? H * (w ? 0.28 : 0.31) : w || mini ? low : Math.min(low, (H + 3 - sh) / 2 + 10);
  const drawn = heat === undefined ? undefined : meatArt(id, sw, sh, meat, F(heat), !w && wide);
  const cable = `<path d="M${f(W * 0.8)} ${f(H * 0.55)}l${w ? 12 : 20} ${w ? -1.4 : -2.4}" stroke="#15171a" stroke-width="${w ? 6 : 9}" stroke-linecap="round"/><path d="M${f(W * 0.8 + (w ? 12 : 20))} ${f(H * 0.548)}q18 -4 40 -22" stroke="#3a3f46" stroke-width="${w ? 2 : 3}" fill="none"/>`;
  const stick =
    drawn === undefined
      ? `<path d="M${f(W * 0.24)} ${f(H * 0.62)}L${f(W * 0.8)} ${f(H * 0.55)}" stroke="#000" stroke-width="5" opacity=".4" stroke-linecap="round" transform="translate(2 4)"/>${probeArt(id, W * 0.22, H * 0.62, W * 0.8, H * 0.55, w ? 1 : 1.4)}${cable}`
      : probeArt(id, sx + sw * 0.52, sy + sh * 0.5, W + 8, sy - sh * (wide ? 0.18 : 0.3), w ? 0.95 : 1.35);
  const at = (value: number) => f(clamp((value - M.low) / (M.high - M.low), 0, 1) * 100),
    tiny = w && !wide;
  const track = times(9, (i) => ramp(M.colors, M.low + ((M.high - M.low) * i) / 8)).join(",");
  const scale = mini
    ? nothing
    : html`<div class="sc" style=${tiny ? "height:19px" : M.marks.length === 0 ? "bottom:2px" : ""}>
        <div class="trk" style=${`background:linear-gradient(90deg,${track})`}></div>
        ${probe.target === undefined ? nothing : html`<i class="tm" style=${`left:${at(F(probe.target))}%`}></i>`}${heat === undefined ? nothing : html`<i class="now" style=${`left:${at(F(heat))}%`}></i>`}${tiny ? nothing : M.marks.map(([said, value]) => html`<b style=${`left:${at(value)}%`}>${said}</b>`)}
      </div>`;
  const word = heat === undefined ? "" : meatWord(meat, heat, probe.celsius),
    left = isDone(probe) ? "At its target" : probe.target === undefined ? "" : probeWords(probe);
  const px = (wide ? W * (w ? 0.55 : 0.42) : W) - (w ? 20 : 28),
    number = heat === undefined ? "" : heatWords(heat),
    said = (words: string, room: number) => (words === "" ? nothing : line("sub ink", words, room, w ? 11.5 : 12.5));
  const words =
    heat === undefined
      ? html`${line("nm ink", name, px, w ? 13 : 14.5)}
          <div class="sub ink">${NO_READING}</div>`
      : wide
        ? html`${line("nm ink", name, px, w ? 13 : 14.5)}
            <div class="big ink" style=${`margin:${w ? 1 : 3}px 0 ${w ? 1 : 4}px -1px;${bigger(g)}`}>${number}</div>
            ${word === "" ? nothing : line("nm ink", word, px, w ? 13 : 14.5, "color:#ffd9c9")}${w && word !== "" ? nothing : html`<div style="margin-top:2px">${said(left, px)}</div>`}`
        : w
          ? html`<div class="val ink">${number}</div>
              ${said(name, px)}`
          : html`<div class="row" style="align-items:flex-start;gap:6px">
              <div class="col sp">${line("nm ink", name, px - 56, 14.5)}${said(probe.minutes === undefined && word !== "" ? word : left, px - 56)}</div>
              <div class=${`${W > 240 ? "big" : "val"} ink`} style=${bigger(W > 240 ? g : 1)}>${number}</div>
            </div>`;
  return {
    vars: "--c:#e0525a",
    body: html`${scene(b, `<defs>${defs}${drawn?.d ?? ""}</defs>${board}${drawn === undefined ? "" : `<g transform="translate(${f(sx)} ${f(sy)})">${drawn.s}</g>`}${stick}`)}
      <div class="pad">${words}</div>
      ${scale}`,
  };
};

/** The same in plain facts, for a whole style. */
export function cutPlain(t: LiveDraw): LivePlain {
  const { name, meat, probe } = cutOf(t),
    M = MEATS[meat],
    base = { icon: t.icon, name, buttons: [] } as const;
  if (probe.heat === undefined) return { ...base, kind: { is: "level", share: undefined }, value: "?", unit: "", line: NO_READING, tone: "rest", isGone: true };
  const at = (value: number) => clamp((fahrenheit(value, probe.celsius) - M.low) / (M.high - M.low), 0, 1);
  return {
    ...base,
    kind: { is: "dial", now: at(probe.heat), target: probe.target === undefined ? undefined : at(probe.target) },
    value: heatWords(probe.heat).slice(0, -1),
    unit: "°",
    line: meatWord(meat, probe.heat, probe.celsius) || probeWords(probe),
    tone: isDone(probe) ? "good" : "warm",
    isGone: false,
  };
}

export const cutStills = { steakcut };
export const CUT_STYLES = `
.k-steakcut{background:#17100d}
.k-steakcut .sc{position:absolute;left:14px;right:14px;bottom:13px;height:40px}.wx .k-steakcut .sc{left:10px;right:10px;bottom:7px;height:32px}
.k-steakcut .sc b{position:absolute;bottom:0;font-size:12px;font-weight:600;transform:translateX(-50%);color:#ffffffc4;white-space:nowrap}.wx .k-steakcut .sc b{font-size:11px}
.k-steakcut .trk{position:absolute;left:0;right:0;top:13px;height:6px;border-radius:3px;box-shadow:0 0 0 1px #0006,inset 0 1px 1px #0005}.wx .k-steakcut .trk{top:10px;height:5px}
.k-steakcut .now{position:absolute;top:10px;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:#fff;box-shadow:0 1px 4px #000a}.wx .k-steakcut .now{top:7.5px;width:10px;height:10px;margin-left:-5px}
.k-steakcut .tm{position:absolute;top:1px;margin-left:-6px;width:12px;height:9px;background:#fff;clip-path:polygon(8% 6%,92% 6%,55% 96%,45% 96%)}.wx .k-steakcut .tm{top:-1px}`;
