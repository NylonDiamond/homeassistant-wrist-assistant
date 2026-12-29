// The stills of a tank: the tile as the tank, and the tank itself. The app's are
// `LiveTank.swift` and `LiveRealTank.swift`. How many days it lasts is in the
// history, which a still does not read: only the sample says it.

import type { LivePlain } from "../dress/plain.js";
import { firstFit } from "../fit.js";
import { type TemplateResult, type Drawn, type LiveBox, type LiveDraw, type LiveStill, NO_READING, artId, asStrip, bigger, called, clamp, f, growth, html, isGone, isWide, lg, lh, line, mix, nothing, numberOf, rg, rnd, scene, times } from "./yard-kit.js";

const C = clamp;

export type TankKind = "water" | "oil" | "gas" | "salt" | "pellets";
/** The top of it, the bottom, and its edge. */
const COLORS: Readonly<Record<TankKind, readonly [string, string, string]>> = {
  water: ["#2e8fe6", "#0f4f9c", "#8fd0ff"],
  oil: ["#e0951f", "#8a4b0b", "#ffd587"],
  gas: ["#27a79a", "#0e5a57", "#93ece0"],
  salt: ["#c6d2e0", "#7f90a8", "#ffffff"],
  pellets: ["#b98046", "#6e4320", "#efc28c"],
};
/** Whatever is in it, once it is low. */
const LOW = ["#ff8a2b", "#a8430c", "#ffd0a0"] as const;
const isKind = (value: unknown): value is TankKind => typeof value === "string" && Object.hasOwn(COLORS, value);

export interface Tank {
  name: string;
  kind: TankKind;
  gone: boolean;
  /** 0 to 1. Undefined: an amount, and nobody said how much is full. */
  share: number | undefined;
  /** "310 gal". */
  amount: string;
  /** The one big number, and its unit. */
  number: string;
  unit: string;
  days: number | undefined;
  low: boolean;
}

const TAILS = ["fill level", "level", "percentage", "percent", "remaining", "volume", "sensor"];
const amountWords = (value: number, unit: string): string => `${value.toLocaleString(undefined, { maximumFractionDigits: value < 10 ? 1 : 0 })}${unit === "" ? "" : ` ${unit}`}`;

export function tankOf(t: LiveDraw): Tank {
  const what = t.option("what"),
    kind = isKind(what) ? what : "water",
    lowAt = (typeof t.option("low") === "number" ? (t.option("low") as number) : 15) / 100;
  if (t.sample) {
    const gas = t.face.id === "realtank";
    return {
      name: called(t, gas ? "Propane" : "Rain water"),
      kind: gas && t.chosen("what") === undefined ? "gas" : kind,
      gone: false,
      share: gas ? 0.46 : 0.62,
      amount: gas ? "9 lb" : "310 gal",
      number: gas ? "46" : "62",
      unit: "%",
      days: gas ? 12 : 23,
      low: false,
    };
  }
  const tank: Tank = { name: called(t, t.name, TAILS), kind, gone: true, share: undefined, amount: "", number: "", unit: "", days: undefined, low: false };
  const value = isGone(t.entity) ? undefined : numberOf(t.entity);
  if (value === undefined) return tank;
  const unit = String(t.entity?.attributes?.unit_of_measurement ?? ""),
    full = t.chosen("full"),
    percent = unit === "%";
  const whole = percent ? 100 : typeof full === "number" && full > 0 ? full : undefined;
  const share = whole === undefined ? undefined : C(value / whole, 0, 1),
    beside = percent ? t.role("amount")[0] : undefined,
    held = isGone(beside) ? undefined : numberOf(beside);
  const amount = percent ? (held === undefined ? "" : amountWords(held, String(beside?.attributes?.unit_of_measurement ?? ""))) : amountWords(value, unit);
  return { ...tank, gone: false, share, amount, number: share === undefined ? amountWords(value, "") : String(Math.round(share * 100)), unit: share === undefined ? unit : "%", low: share !== undefined && share <= lowAt + 0.0001 };
}

const leftWords = (s: Tank, short: boolean): string => (s.days !== undefined ? `About ${s.days} ${s.days === 1 ? "day" : "days"}${short ? "" : " left"}` : s.low ? (s.share === 0 ? "Empty" : "Low") : "");
const numberWords = (s: Tank) => html`${s.number}${s.unit === "" ? nothing : html`<small class=${s.unit === "%" ? "" : "u"}>${s.unit}</small>`}`;

/** Where the words stand, so that the edge of what is in the tank never goes
 * through them: from the top, and the name from the bottom (`LiveTankPlan`). */
export function tankPlan(height: number, share: number | undefined, watch: boolean, hasAmount: boolean, lines: number): { amount: number | undefined; beside: boolean; foot: number } {
  const rest = watch ? 9 : 14,
    wave = watch ? 2 : 3,
    big = watch ? 33 : 44,
    small = watch ? 15 : 16,
    block = lines * (watch ? 15.5 : 17);
  if (share === undefined) return { amount: hasAmount ? rest + big + 3 : undefined, beside: false, foot: rest };
  const level = height * share,
    edge = height - level,
    foot = level > 0 && level < rest + block + wave ? Math.max(rest, level + wave + 2) : rest;
  if (!hasAmount) return { amount: undefined, beside: false, foot };
  const own = rest + big + (watch ? 1 : 4),
    place = edge + wave > own && edge - wave < own + small ? edge + wave + 1 : own;
  return place + small > height - foot - block ? { amount: undefined, beside: true, foot } : { amount: place, beside: false, foot };
}

/** The outline of a heap of grains in a tile of this size. */
function heapPath(W: number, H: number, share: number): string {
  const top = H * (1 - share) - 7,
    n = Math.max(3, Math.floor(W / 11)),
    rise = (i: number) => 9 - 3 * Math.sin((i / n) * 4.6 + 1) - 1.4 * Math.sin((i / n) * 11) + (rnd(i + 70) - 0.5) * 2.6;
  const heap = times(n, (j) => {
    const i = j + 1;
    return `Q${f(((i - 0.5 + (rnd(i + 20) - 0.5) * 0.5) * W) / n)} ${f(top + rise(i - 0.5) - 1.6 * rnd(i))} ${f((i * W) / n)} ${f(top + rise(i))}`;
  }).join("");
  return `M0 ${f(top + 10)}${heap}V${f(H)}H0z`;
}

/** White words are lost on salt: over it stand the same words, dark. */
function onSalt(s: Tank, b: LiveBox, words: TemplateResult): TemplateResult {
  if (s.kind !== "salt" || s.low || s.share === undefined) return words;
  const heap = heapPath(b.w, b.h, s.share);
  return html`<div class="over" style=${`clip-path:path(evenodd,"M0 0H${f(b.w)}V${f(b.h)}H0z${heap}")`}>${words}</div>
    <div class="over salt" aria-hidden="true" style=${`clip-path:path("${heap}")`}>${words}</div>`;
}

/** What is in it, from its edge down. A still's waves stand still. */
function filling(id: string, b: LiveBox, s: Tank): string {
  if (s.share === undefined || s.share <= 0) return "";
  const { w: W, h: H, watch: w } = b,
    K = s.low ? LOW : COLORS[s.kind],
    h = H * s.share,
    top = H - h - 7,
    high = w ? 2 : 3,
    dry = s.kind === "salt" || s.kind === "pellets";
  const paint = `<linearGradient id="${id}l" gradientUnits="userSpaceOnUse" x1="0" y1="${f(top + 4)}" x2="0" y2="${f(top + Math.max(40, h + 7))}"><stop offset="0" stop-color="${mix(K[0], K[2], 0.18)}"/><stop offset=".22" stop-color="${K[0]}"/><stop offset="1" stop-color="${K[1]}"/></linearGradient>`;
  if (dry) {
    const grains = times(w ? 34 : 90, (i) => `M${f(rnd(i) * W)} ${f(top + 12 + rnd(i + 200) * H)}l${f(3 + rnd(i + 9) * 3)} ${f(rnd(i + 33) * 4 - 2)}`).join("");
    return `<defs>${paint}</defs><path d="${heapPath(W, H, s.share)}" fill="url(#${id}l)"/><path d="${grains}" stroke="${K[2]}" stroke-opacity=".34" stroke-width="${w ? 2.4 : 3.4}" stroke-linecap="round" fill="none"/>`;
  }
  const wave = (phase: number) => times(17, (i) => `${i === 0 ? "M" : "L"}${f((i * W) / 16)} ${f(top + 7 + high * Math.sin(phase + (i / 16) * Math.PI * 2))}`).join("");
  return `<defs>${paint}</defs><path d="${wave(2.2)}V${f(H)}H0z" fill="${K[2]}" opacity=".38"/><path d="${wave(0)}V${f(H)}H0z" fill="url(#${id}l)"/><path d="${wave(0)}" fill="none" stroke="${K[2]}" stroke-opacity="${b.low ? 0.3 : 0.85}" stroke-width="1.5"/>`;
}

const tank: LiveStill = (own) => {
  const t = asStrip(own);
  const s = tankOf(t),
    b = t.box,
    w = b.watch,
    { w: W, h: H } = b,
    id = artId("ta"),
    short = W < (w ? 150 : 200),
    vars = `--c:${COLORS[s.kind][0]}`;
  const liquid = filling(id, b, s),
    hasAmount = !s.gone && s.share !== undefined && s.amount !== "" && H >= (w ? 100 : 128);
  if (b.low) {
    const said = s.gone
      ? NO_READING
      : short
        ? leftWords(s, true) || (s.share === undefined ? "" : s.amount)
        : [s.share === undefined ? "" : s.amount, leftWords(s, w)]
            .filter((one) => one !== "")
            .join(", ")
            .replace(", About", ", about");
    const px = W - (w ? 22 : 30) - (s.gone ? 0 : (s.number.length + s.unit.length * 0.7) * (w ? 12 : 15) + 8);
    // A watch tile this narrow has no room beside the number.
    if (w && short && !s.gone)
      return {
        vars,
        body: html`${scene(b, liquid)}${onSalt(
          s,
          b,
          html`<div class="pad" style="justify-content:center;padding:0 11px">
            <div class="nm ink">${numberWords(s)}</div>
            ${line("sub ink", s.name, W - 22, 11.5)}
          </div>`,
        )}`,
      };
    return {
      vars,
      body: html`${scene(b, liquid)}
      ${onSalt(
        s,
        b,
        html`<div class="pad" style=${`flex-direction:row;align-items:center;gap:8px;padding:0 ${w ? 11 : 15}px`}>
          <div class="col sp">${line("nm ink", s.name, px, w ? 13 : 14.5)}${said === "" ? nothing : line("sub ink", said, px, w ? 11.5 : 12.5)}</div>
          ${s.gone ? nothing : html`<div class="val ink">${numberWords(s)}</div>`}
        </div>`,
      )}`,
    };
  }
  const left = firstFit(W - (w ? 14 : 28), w ? 11.5 : 12.5, leftWords(s, false), leftWords(s, true));
  const last = s.gone ? NO_READING : left || (hasAmount || s.share === undefined ? "" : s.amount);
  const plan = tankPlan(H, s.share, w, hasAmount, 1 + (last === "" ? 0 : 1)),
    px = W - (w ? 14 : 28);
  const marks = [0.25, 0.5, 0.75].map((q) => `<path d="M${f(W - (q === 0.5 ? (w ? 7 : 10) : w ? 5 : 7))} ${f(H * q)}H${f(W)}" stroke="#fff" stroke-opacity="${s.share === undefined ? 0.25 : 0.5}" stroke-width="1.5"/>`).join("");
  const side = w ? 10 : 14;
  return {
    vars,
    body: html`${scene(b, liquid + marks)}${onSalt(
      s,
      b,
      html`${
          s.gone
            ? nothing
            : html`<div class="lb row" style=${`left:${side - 1}px;right:6px;top:${w ? 9 : 14}px;gap:7px;align-items:baseline`}>
                <div class=${`${w && (H < 80 || s.share === undefined) ? "val" : "big"} ink`}>${numberWords(s)}</div>
                ${plan.beside ? line("sub ink", s.amount, W - side - (w ? 62 : 90), w ? 11.5 : 12.5) : nothing}
              </div>`
        }${plan.amount === undefined ? nothing : html`<div class="lb" style=${`left:${side}px;top:${f(plan.amount)}px`}>${line("sub ink", s.amount, px, w ? 11.5 : 12.5)}</div>`}
        <div class="lb" style=${`left:${side}px;right:4px;bottom:${f(plan.foot)}px`}>${line("nm ink", s.name, px, w ? 13 : 14.5)}${last === "" ? nothing : line("sub ink", last, px, w ? 11.5 : 12.5)}</div>`,
    )}`,
  };
};

// ── the tank itself. Each is drawn round its foot at 0 0, about 118 high ─

const bottle = (id: string, v: number, no: boolean): Drawn => {
  const y0 = -9,
    y1 = -88,
    y = y0 + ((y1 - y0) * v) / 100;
  let e = "",
    cr = "",
    fe = "";
  for (let i = 0; i <= 16; i++) e += i ? `Q${f(-40 + (i - 0.5) * 5)} ${f(y + (rnd(i + 3) - 0.7) * 3)} ${f(-40 + i * 5)} ${f(y + (rnd(i + 60) - 0.5) * 1.6)}` : `M-40 ${f(y)}`;
  for (let i = 0; i < 20; i++) {
    const x = -37 + i * 3.9,
      l = 2 + rnd(i + 21) * 4.5;
    fe += `M${f(x)} ${f(y + 1)}l${f((rnd(i + 31) - 0.5) * 3)} ${f(-l)}M${f(x)} ${f(y - l * 0.4)}l${f(-l * 0.3)} ${f(-l * 0.3)}M${f(x)} ${f(y - l * 0.4)}l${f(l * 0.3)} ${f(-l * 0.3)}`;
  }
  for (let i = 0; i < 70; i++) {
    const q = y + 2 + rnd(i + 77) * Math.max(0, y0 - y);
    cr += `M${f(-36 + rnd(i + 5) * 72)} ${f(q)}h.01`;
  }
  const B = "M-38 -22C-38 -10 -33 -6 -22 -6H22C33 -6 38 -10 38 -22V-70C38 -86 24 -93 0 -93S-38 -86 -38 -70z";
  return {
    d: `${lh(id + "b", [0, "#4b5661"], [0.2, "#a9b6c1"], [0.38, "#dfe7ed"], [0.62, "#8794a1"], [1, "#343d47"])}${lh(id + "f", [0, "#b9d3e6"], [0.22, "#f1f9ff"], [0.6, "#dcecf7"], [1, "#7fa0b8"])}${lh(id + "c", [0, "#3a434c"], [0.3, "#b7c2cb"], [0.7, "#6d7984"], [1, "#2b323a"])}${lh(id + "y", [0, "#7d5a1c"], [0.35, "#ffe2a0"], [1, "#7a5312"])}<clipPath id="${id}k"><path d="${B}"/></clipPath>`,
    s: `<ellipse cy="0" cx="4" rx="42" ry="5" fill="#000" opacity=".5"/><path d="M-27 -8V-1q0 2.5 27 2.5T27 -1V-8z" fill="url(#${id}c)"/><path d="M-20 -88V-112q0 -4 5 -4H15q5 0 5 4V-88z" fill="url(#${id}c)"/><path d="M-13 -92V-107q0 -3 3 -3H10q3 0 3 3V-92z" fill="#12161a"/><path d="M-4.5 -90h9v-9h-9z" fill="url(#${id}y)"/><path d="M-3 -99h6v-4h-6z" fill="#8a6420"/><rect x="-9" y="-108" width="18" height="6" rx="3" fill="#c8372d"/><rect x="-8" y="-107.5" width="16" height="1.6" rx=".8" fill="#ff9a8c"/><path d="${B}" fill="url(#${id}b)"/><path d="M-38 -70q38 9 76 0" stroke="#fff" stroke-opacity=".28" fill="none"/><path d="M-38 -68.5q38 9 76 0" stroke="#000" stroke-opacity=".3" fill="none"/>
  ${no ? "" : `<g clip-path="url(#${id}k)"><path d="${e}V0H-40z" transform="translate(0 -5)" fill="#eaf6ff" opacity=".22"/><path d="${e}V0H-40z" transform="translate(1 -2.2)" fill="#eaf6ff" opacity=".4"/><path d="${e}V0H-40z" fill="url(#${id}f)"/><path d="${fe}" stroke="#fff" stroke-width=".6" stroke-linecap="round" fill="none" opacity=".75"/><path d="${cr}" stroke="#86aecb" stroke-width="1.5" stroke-linecap="round" opacity=".55" fill="none"/><path d="${cr}" transform="translate(-.8 -.9)" stroke="#fff" stroke-width="1.5" stroke-linecap="round" fill="none"/></g>`}<path d="M-27 -76C-31 -72 -31 -64 -31 -56" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7" fill="none"/>`,
  };
};
const drum = (id: string, v: number, no: boolean): Drawn => {
  const y0 = -27,
    y1 = -86,
    y = y0 + ((y1 - y0) * v) / 100;
  return {
    d: `${lg(id + "b", [0, "#7fa388"], [0.16, "#a9c7ae"], [0.42, "#4f7a5c"], [1, "#1e3a2a"])}${lh(id + "e", [0, "#000", 0.42], [0.16, "#000", 0], [0.84, "#000", 0], [1, "#000", 0.45])}${lh(id + "g", [0, "#c9750f"], [0.35, "#ffc14a"], [1, "#a65606"])}${lh(id + "s", [0, "#565d64"], [0.4, "#b3bbc2"], [1, "#3b4147"])}`,
    s: `<ellipse cx="4" cy="0" rx="66" ry="5" fill="#000" opacity=".45"/><path d="M-47 -28L-52 0h7L-39 -28zM47 -28L52 0h-7L39 -28z" fill="url(#${id}s)"/><path d="M-46 -12H46" stroke="#4a5157" stroke-width="3"/><path d="M-30 -94v-14q0 -4 4 -4h6" stroke="url(#${id}s)" stroke-width="5" fill="none"/><path d="M26 -94v-9h10v9z" fill="#5b636a"/><rect x="23.5" y="-107" width="15" height="5" rx="2" fill="#a4acb3"/><rect x="-66" y="-95" width="132" height="76" rx="32" fill="url(#${id}b)"/><rect x="-66" y="-95" width="132" height="76" rx="32" fill="url(#${id}e)"/><path d="M-40 -94.5Q-46 -57 -40 -19.5M40 -94.5Q46 -57 40 -19.5" stroke="#0d2418" stroke-opacity=".55" stroke-width="1.5" fill="none"/><path d="M-38.5 -94.5Q-44.5 -57 -38.5 -19.5M41.5 -94.5Q47.5 -57 41.5 -19.5" stroke="#fff" stroke-opacity=".25" fill="none"/><path d="M-44 -86Q0 -91 44 -86" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".4" fill="none"/>
  <rect x="-15" y="-92" width="34" height="70" rx="4" fill="#0003" transform="translate(1.5 2.5)"/><rect x="-15" y="-92" width="34" height="70" rx="4" fill="#f3efe2"/><path d="M8 ${y0}h7M8 ${f((y0 * 3 + y1) / 4)}h4.5M8 ${(y0 + y1) / 2}h7M8 ${f((y0 + y1 * 3) / 4)}h4.5M8 ${y1}h7" stroke="#3b3a34" stroke-width="1.5"/><rect x="-9" y="-90" width="13" height="66" rx="5" fill="#cfe0e2"/><rect x="-9" y="-90" width="13" height="66" rx="5" fill="#33484d" opacity=".55"/>${no ? "" : `<path d="M-7.5 ${f(y)}h10V-29q0 3-3 3h-4q-3 0-3-3z" fill="url(#${id}g)"/><ellipse cx="-2.5" cy="${f(y)}" rx="5" ry="1.5" fill="#ffe3a3"/>`}<path d="M-6 -86V-30" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".75"/><rect x="-11" y="-93" width="17" height="6" rx="2" fill="#c79a3e"/><rect x="-11" y="-27" width="17" height="6" rx="2" fill="#c79a3e"/><path d="M-10 -92h15M-10 -26h15" stroke="#ffeab8" stroke-width="1.2"/>`,
  };
};
const barrel = (id: string, v: number, no: boolean): Drawn => {
  const hw = (y: number) => {
      const t = -y / 104;
      return 34 + 13 * Math.sin(Math.PI * C(t, 0, 1));
    },
    y0 = -10,
    y1 = -92,
    y = y0 + ((y1 - y0) * v) / 100,
    side = (q: number, n: number) => {
      let d = "";
      for (let i = 0; i <= n; i++) {
        const Y = (-104 * i) / n;
        d += `${i ? "L" : "M"}${f(hw(Y) * q)} ${f(Y)}`;
      }
      return d;
    };
  const poly = (a: number, c: number, Y0: number, Y1: number) => {
    let l = "",
      r = "";
    for (let i = 0; i <= 8; i++) {
      const Y = Y0 + ((Y1 - Y0) * i) / 8;
      l += `${i ? "L" : "M"}${f(hw(Y) * a)} ${f(Y)}`;
      const Z = Y1 + ((Y0 - Y1) * i) / 8;
      r += `L${f(hw(Z) * c)} ${f(Z)}`;
    }
    return l + r + "z";
  };
  const Q = [-1, -0.86, -0.64, -0.4, -0.14, 0.14, 0.4, 0.64, 0.86, 1],
    col = ["#6f4424", "#8a5a30", "#a87340", "#b98349", "#ad7841", "#9a6735", "#84542a", "#68401f", "#4d2e16"];
  const hoop = (Y: number, h: number) =>
    `<path d="M${f(-hw(Y) - 1)} ${Y}q${f(hw(Y) + 1)} 7 ${f(2 * hw(Y) + 2)} 0v${h}q${f(-hw(Y) - 1)} 7 ${f(-2 * hw(Y) - 2)} 0z" fill="url(#${id}h)"/><path d="M${f(-hw(Y) - 1)} ${Y + 0.6}q${f(hw(Y) + 1)} 7 ${f(2 * hw(Y) + 2)} 0" stroke="#fff" stroke-opacity=".35" fill="none"/>`;
  return {
    d: `${lh(id + "h", [0, "#1f2327"], [0.3, "#878f97"], [0.6, "#4a5158"], [1, "#15181b"])}${lg(id + "w", [0, "#57b6f5"], [0.3, "#2a86d4"], [1, "#0f4684"])}${lh(id + "y", [0, "#7d5a1c"], [0.35, "#ffe2a0"], [1, "#7a5312"])}${lh(id + "v", [0, "#000", 0.4], [0.25, "#000", 0], [0.7, "#000", 0], [1, "#000", 0.5])}<clipPath id="${id}k"><path d="${poly(-0.29, 0.29, -8, -95)}"/></clipPath>`,
    s: `<ellipse cx="5" cy="1" rx="46" ry="5.5" fill="#000" opacity=".5"/>${Q.slice(0, 9)
      .map((q, i) => `<path d="${poly(q, Q[i + 1]!, 0, -104)}" fill="${col[i]}"/>`)
      .join("")}<path d="${Q.slice(1, 9)
      .map((q) => side(q, 8))
      .join(
        "",
      )}" stroke="#241307" stroke-width="1.2" fill="none" opacity=".65"/><path d="${[-0.76, -0.55, -0.5, -0.27, 0.27, 0.5, 0.55, 0.76].map((q) => side(q, 6)).join("")}" stroke="#2f1a0b" stroke-width=".6" fill="none" opacity=".35"/><path d="${side(-0.62, 8)}" stroke="#ffdcae" stroke-width="1.2" fill="none" opacity=".45"/>
  <path d="${poly(-0.29, 0.29, -8, -95)}" fill="#0f1a20"/>${no ? "" : `<g clip-path="url(#${id}k)"><rect x="-20" y="${f(y)}" width="40" height="${f(-y)}" fill="url(#${id}w)"/><ellipse cy="${f(y)}" rx="16" ry="2.6" fill="#a9dcff"/></g>`}<path d="${poly(-0.29, 0.29, -8, -95)}" fill="none" stroke="#2a1608" stroke-width="2.4"/><path d="${side(-0.2, 8)}" stroke="#fff" stroke-width="2" opacity=".5" fill="none" stroke-dasharray="60 12 10 100" stroke-dashoffset="-14" stroke-linecap="round"/><path d="${poly(-1, 1, 0, -104)}" fill="url(#${id}v)"/>${hoop(-20, 6)}${hoop(-88, 6)}
  <ellipse cy="-104" rx="34" ry="6" fill="#5b371c"/><ellipse cy="-104" rx="34" ry="6" fill="none" stroke="#c08a52" stroke-width="1.8"/><ellipse cy="-103.3" rx="29" ry="4.2" fill="#160d07"/>
  <g transform="translate(29 -15)"><path d="M-6 0h13v7" stroke="url(#${id}y)" stroke-width="5.5" fill="none" stroke-linejoin="round"/><path d="M1 -2v-6M-4 -9h10" stroke="#ffe2a0" stroke-width="2.6" stroke-linecap="round"/></g>`,
  };
};
const bin = (id: string, v: number, no: boolean, pel: boolean): Drawn => {
  const y0 = -7,
    y1 = -88,
    y = y0 + ((y1 - y0) * v) / 100,
    c = pel ? ["#d9a366", "#b57b40", "#8a5628", "#6b421e"] : ["#ffffff", "#e3ebf3", "#bccada", "#8fa2b8"];
  const g = ["", "", "", ""];
  let n = 0;
  for (let r = 0; r < 13; r++)
    for (let i = 0; i < 9; i++) {
      const x = -41 + i * 10.2 + (r % 2 ? 5 : 0) + rnd(n) * 3,
        Y = y0 - 4 - r * 7 + rnd(n + 50) * 2.5,
        top = y + 5 * Math.pow(Math.abs(x) / 40, 2) * 1.6 - 2.5;
      if (Y > top) {
        const a = (rnd(n + 9) - 0.5) * 2.2;
        g[(n * 7) % 3] += `M${f(x - 3.2 * Math.cos(a))} ${f(Y - 3.2 * Math.sin(a))}L${f(x + 3.2 * Math.cos(a))} ${f(Y + 3.2 * Math.sin(a))}`;
      }
      n++;
    }
  const B = "M-46 -96L-41 -6Q-40 -1 -35 -1H35Q40 -1 41 -6L46 -96z";
  return {
    d: `${lh(id + "b", [0, "#6f8396", 0.75], [0.14, "#c4d6e6", 0.34], [0.5, "#a9bdd0", 0.2], [0.86, "#8398ac", 0.4], [1, "#4d6073", 0.8])}${lg(id + "l", [0, "#6fa3d8"], [1, "#2c5f98"])}${lh(id + "s", [0, "#000", 0.3], [0.3, "#000", 0], [0.7, "#000", 0], [1, "#000", 0.35])}<clipPath id="${id}k"><path d="${B}"/></clipPath>`,
    s: `<ellipse cx="4" cy="1" rx="48" ry="5" fill="#000" opacity=".45"/><path d="${B}" fill="#1b2733" opacity=".72"/>${no ? "" : `<g clip-path="url(#${id}k)"><path d="M-46 ${f(y + 7)}Q0 ${f(y - 5)} 46 ${f(y + 7)}V0H-46z" fill="${c[3]}"/><path d="${g[0]}" stroke="${c[2]}" stroke-width="7" stroke-linecap="round"/><path d="${g[1]}" stroke="${c[1]}" stroke-width="7" stroke-linecap="round"/><path d="${g[2]}" stroke="${c[0]}" stroke-width="6.5" stroke-linecap="round"/><path d="${g.slice(0, 3).join("")}" transform="translate(-.6 -1.6)" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".7"/><rect x="-46" y="-96" width="92" height="96" fill="url(#${id}s)"/></g>`}<path d="${B}" fill="url(#${id}b)" stroke="#dcebf7" stroke-opacity=".55" stroke-width="1.2"/><path d="M-37 -84L-33.5 -14" stroke="#fff" stroke-width="3.2" stroke-linecap="round" opacity=".5"/><path d="M33 ${-7 - 20.2}h6M32 ${-7 - 40.5}h8M34 ${-7 - 60.8}h7" stroke="#fff" stroke-width="1.5" opacity=".75"/><path d="M-50 -96q0 -9 8 -9H42q8 0 8 9v2q0 2 -2 2H-48q-2 0 -2 -2z" fill="url(#${id}l)"/><path d="M-42 -103.5H42" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".55"/><rect x="-13" y="-109" width="26" height="5" rx="2.5" fill="#2c5f98"/>`,
  };
};

const THINGS: Readonly<Record<TankKind, (id: string, v: number, no: boolean) => Drawn>> = { gas: bottle, oil: drum, water: barrel, salt: (id, v, no) => bin(id, v, no, false), pellets: (id, v, no) => bin(id, v, no, true) };
/** The wall from top to bottom, the floor, and the light. */
const ROOMS: Readonly<Record<TankKind, readonly [string, string, string, string, string]>> = {
  gas: ["#38434e", "#1d242b", "#2f373f", "#14181c", "#bfe0ff"],
  oil: ["#4a4238", "#241f1a", "#3d362e", "#171411", "#ffd9a0"],
  water: ["#2c4a44", "#142824", "#33402c", "#141b11", "#cfeec0"],
  salt: ["#33455a", "#1a2634", "#2b3745", "#111820", "#d5e8ff"],
  pellets: ["#4a3a2c", "#241b14", "#3a2d22", "#17110c", "#ffd9a8"],
};

const realtank: LiveStill = (t) => {
  const s = tankOf(t),
    b = t.box,
    w = b.watch,
    { w: W, h: H } = b,
    id = artId("rt"),
    q = ROOMS[s.kind],
    // On a tile that is no wider than high the tank stands in the middle.
    wide = isWide(b) && (w || W > H * 1.3),
    g = growth(b, 361, 186),
    small = !wide && W < (w ? 90 : 130);
  const broad = s.kind === "oil" ? 142 : s.kind === "salt" || s.kind === "pellets" ? 102 : 98,
    foot = wide ? (w ? 12 : 16) : w ? 33 : small ? 38 : W > 240 ? 52 : 46;
  const k = Math.max(0.1, Math.min((H - foot - (w ? 7 : 11)) / 118, (wide ? W * 0.5 : W - (small ? 16 : w ? 12 : 30)) / broad)),
    cx = wide ? W * 0.27 : W / 2,
    fy = H - foot - (wide ? 0 : 3);
  const T = THINGS[s.kind](id, (s.share ?? 0) * 100, !s.share);
  const boards = w ? 5 : 9,
    brick = w ? 15 : 22;
  const wall =
    s.kind === "water"
      ? times(boards, (i) => `<path d="M${f((i * W) / boards + 1)} 0v${f(fy - 6)}" stroke="#0a1a16" stroke-width="1.5" opacity=".5"/><path d="M${f((i * W) / boards + 2.5)} 0v${f(fy - 6)}" stroke="#c9f0df" stroke-width="1" opacity=".09"/>`).join("")
      : s.kind === "oil"
        ? times(Math.ceil((fy - 6) / brick), (r) => `<path d="M0 ${r * brick}H${f(W)}${times(Math.ceil(W / brick / 2), (i) => `M${f(((r % 2) + i * 2) * brick)} ${r * brick}v${brick}`).join("")}" stroke="#000" stroke-width="1.3" opacity=".2"/>`).join("")
        : "";
  const drawn = `<defs>${T.d}${lg(`${id}1`, [0, q[0]], [1, q[1]])}${lg(`${id}2`, [0, q[2]], [1, q[3]])}${rg(`${id}3`, W * 0.2, 0, Math.max(W, H) * 0.75, [0, q[4], 0.3], [1, q[4], 0])}</defs><rect width="${f(W)}" height="${f(H)}" fill="url(#${id}1)"/>${wall}<rect y="${f(fy - 7 * k)}" width="${f(W)}" height="${f(H)}" fill="url(#${id}2)"/><path d="M0 ${f(fy - 7 * k)}H${f(W)}" stroke="#fff" stroke-opacity=".1"/><rect width="${f(W)}" height="${f(H)}" fill="url(#${id}3)"/><g transform="translate(${f(cx)} ${f(fy)}) scale(${k.toFixed(2)})"${s.gone ? ' opacity=".75"' : ""}>${T.s}</g>`;
  const warm = s.low ? "color:#ffb066" : "",
    number = s.gone ? "" : `${s.number}${s.unit === "%" ? "%" : ` ${s.unit}`}`;
  const words = wide
    ? html`<div class="pad" style=${`left:${f(W * 0.53)}px;padding-left:0`}>
        ${s.gone ? nothing : html`<div class="big ink" style=${bigger(g)}>${numberWords(s)}</div>`}${s.share === undefined || s.amount === "" ? nothing : html`<div style=${`margin-top:${w ? 1 : 4}px`}>${line("sub ink", s.amount, W * 0.43, w ? 11.5 : 12.5)}</div>`}
        <div class="end">${line("nm ink", s.name, W * 0.47 - 14, w ? 13 : 14.5)}${line("sub ink", s.gone ? NO_READING : leftWords(s, false), W * 0.47 - 14, w ? 11.5 : 12.5, warm)}</div>
      </div>`
    : w || small
      ? html`<div class="pad" style=${`padding:${w ? "6px 9px" : "10px 11px"}`}><div class="end">${line("nm ink", s.gone ? s.name : number, W - 18, w ? 13 : 14.5, warm)}${line("sub ink", s.gone ? NO_READING : s.name, W - 18, w ? 11.5 : 12.5)}</div></div>`
      : html`<div class="pad">
          <div class="end row" style="align-items:flex-end;gap:4px">
            <div class="col sp">${line("nm ink", s.name, W - 88, 14.5)}${line("sub ink", s.gone ? NO_READING : leftWords(s, true) || (s.share === undefined ? "" : s.amount), W - 88, 12.5, warm)}</div>
            ${s.gone ? nothing : html`<div class=${`${W > 240 ? "big" : "val"} ink`} style=${bigger(W > 240 ? Math.min(g, 1.7) : 1)}>${numberWords(s)}</div>`}
          </div>
        </div>`;
  return {
    vars: `--c:${s.low ? "#ff9a3d" : COLORS[s.kind][0]}`,
    body: html`${scene(b, drawn)}
      <div class="foot" style=${`height:${foot + 20}px;opacity:${wide ? 0 : 1}`}></div>
      ${words}`,
  };
};

/** The same in plain facts, for a whole style. */
export function tankPlain(t: LiveDraw): LivePlain {
  const s = tankOf(t),
    base = { icon: t.icon, name: s.name, buttons: [] } as const;
  if (s.gone) return { ...base, kind: { is: "level", share: undefined }, value: "?", unit: "", line: NO_READING, tone: "rest", isGone: true };
  return {
    ...base,
    kind: s.share === undefined ? { is: "words" } : { is: "level", share: s.share },
    value: s.number,
    unit: s.unit === "%" ? "%" : ` ${s.unit}`,
    line: leftWords(s, t.box.w < (t.box.watch ? 150 : 200)) || (s.share === undefined ? "" : s.amount),
    tone: s.low ? "warm" : "cool",
    isGone: false,
  };
}

export const tankStills = { tank, realtank };
export const TANK_STYLES = `
.k-realtank{background:#1b1f24}
.k-realtank .foot{background:linear-gradient(transparent,#00000059)}
.k-tank .over{position:absolute;inset:0}
.k-tank .salt .ink{color:#172234;text-shadow:none}.k-tank .salt .sub.ink{color:#172234c4}`;
