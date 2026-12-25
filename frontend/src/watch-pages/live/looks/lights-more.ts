// One lamp as a number, a wheel of colors, a lighthouse, a sentence, a neon sign
// and the blades of a camera. Boards 9I and 9K to 9O of the mock.

import { html, nothing } from "lit";
import { type LiveDraw, type LiveStill, artId, numberOf } from "../kit.js";
import { nameLine, shortened, wholeName, wordsWidth } from "../shades.js";
import { type Lamp, R, amt, beside, colorOf, colored, foot, hueName, inOneLine, lampCls, lampIn, lampPlain, lum, mix, picture, sample, stars, valueOf } from "./lights-kit.js";
import { hasLetters, signOf } from "./lights-neon.js";

// ── nothing but the number, filled as far as it says ─────────────────────

export const litnumber: LiveStill = (t) => {
  const s = lampIn(t, sample("Reading", 62, 2700));
  const { watch: w, w: W, h: H } = t.box;
  const [id, c] = [artId("num"), colorOf(s)];
  const words = valueOf(s).replace("%", "");
  const high = H - (w ? 26 : 38);
  const wide = words.length > 3 ? 0.25 : words.length > 2 ? 0.5 : words === "On" ? 0.6 : words.length < 2 ? 0.85 : 0.74;
  const size = Math.min(high * (words.length > 2 ? 1.02 : 1.25), W * wide);
  const cap = size * 0.728;
  const base = R((w ? 6 : 10) + (high - (w ? 2 : 4) + cap) / 2);
  const dim = s.on ? mix(c, "#544e48", 0.86) : "#a2a5ad";
  const at = amt(s).toFixed(3);
  const stops = `<stop stop-color="${s.on ? mix(c, "#000000", 0.12) : dim}"/><stop offset="${at}" stop-color="${s.on ? mix(c, "#ffffff", 0.25) : dim}"/><stop offset="${at}" stop-color="${dim}"/>`;
  const drawn = `<defs><linearGradient id="${id}" x1="0" y1="${base}" x2="0" y2="${R(base - cap)}" gradientUnits="userSpaceOnUse">${stops}</linearGradient></defs><text x="${R(W / 2 - size * 0.03)}" y="${base}" text-anchor="middle" font-size="${R(size)}" font-weight="700" letter-spacing="${R(-size * (s.on ? 0.055 : 0.02))}" fill="url(#${id})">${words}</text>`;
  return { cls: lampCls(s), vars: `--c:${c}`, body: html`${picture(t.box, drawn)}<div class="pad"><div class="end">${nameLine(t.name, W - (w ? 20 : 28), w, "text-align:center")}</div></div>` };
};

// ── a wheel of colors under a mark ───────────────────────────────────────

/** 24 colors, each in three rings, the paler ones inside. */
const WEDGES = (() => {
  const at = (r: number, a: number) => `${R(Math.sin(a) * r)} ${R(-Math.cos(a) * r)}`;
  const half = Math.PI / 24;
  let drawn = "";
  for (let i = 0; i < 24; i++) for (const [r1, r0, strong, light] of [[100, 78, 92, 58], [76, 58, 86, 72], [56, 40, 80, 84]] as const) {
    const a = i * 2 * half;
    const [g1, g0] = [0.9 / r1, 0.9 / r0];
    drawn += `<path d="M${at(r1, a - half + g1)}A${r1} ${r1} 0 0 1 ${at(r1, a + half - g1)}L${at(r0, a + half - g0)}A${r0} ${r0} 0 0 0 ${at(r0, a - half + g0)}Z" fill="hsl(${i * 15} ${strong}% ${light}%)"/>`;
  }
  return drawn;
})();

const TV = colored("TV", 80, 270, 92, 58);

export const colorwheel: LiveStill = (t) => {
  const s = lampIn(t, TV);
  const { watch: w, w: W, h: H } = t.box;
  const top = w ? 33 : 60;
  const r = Math.min(H - (w ? -6 : 4) - top, W * 0.58);
  const cy = top + r;
  const hub = r * (w ? 0.4 : 0.33);
  const white = s.on && s.hue === undefined;
  const value = valueOf(s);
  const words = !s.on ? "" : white ? "White" : hueName(s.hue!);
  const wheel = `<g transform="translate(${R(W / 2)} ${R(cy)}) rotate(${R(-(s.hue ?? 0))}) scale(${(r / 100).toFixed(3)})" opacity="${!s.on ? 0.32 : white ? 0.5 : 1}">${WEDGES}</g><path d="M${R(W / 2 - (w ? 5 : 8))} ${R(top - (w ? 3 : 5))}h${w ? 10 : 16}L${R(W / 2)} ${R(top + (w ? 7 : 12))}z" fill="#fff" stroke="#1b1c21" stroke-width="1.5" stroke-linejoin="round"/>`;
  const [room, full] = w ? [W - 20, 13] : [W - 28, 14.5];
  const px = room - 6 - wordsWidth(value, full);
  // A long name has the line for itself, and the percent stands before the color.
  const alone = wordsWidth(shortened(t.name, px, full), full) * 0.7 > px;
  const line = alone ? [value, words].filter((one) => one !== "").join(" ") : words;
  return { cls: lampCls(s), vars: `--c:${colorOf(s)}`, body: html`<div class="tint" style=${`opacity:${s.on ? R(0.14 + amt(s) * 0.4) : 0}`}></div>${picture(t.box, wheel)}<div class=${`hb${white ? " o" : ""}`} style=${`width:${R(hub * 2)}px;height:${R(hub * 2)}px;top:${R(cy - hub)}px;padding-top:${R(Math.min(hub * 0.62, (H - cy + hub) / 2 - (w ? 7 : 8)))}px`}>White</div>
    <div class="pad" style=${w ? "" : "padding-top:12px"}><div class="row ft"><div class="col sp">${nameLine(t.name, alone ? room : px, w)}${w ? nothing : html`<div class="sub ink">${line}</div>`}</div>${alone ? nothing : html`<div class="nm" style="flex:none;align-self:flex-start">${value}</div>`}</div></div>` };
};

// ── a lighthouse at night ────────────────────────────────────────────────

export const lighthouse: LiveStill = (t) => {
  const s = lampIn(t, sample("Porch", 80, 2700));
  const { watch: w, w: W, h: H } = t.box;
  const [id, a, c] = [artId("sea"), amt(s), mix(colorOf(s), "#ffffff", 0.45)];
  const z = Math.min(H / 186, W / 150);
  const sea = H - (w ? 25 : 46);
  const tx = W * 0.6;
  const ly = H * 0.17 + (w ? 2 : 4);
  const by = sea - 9 * z;
  const ty = ly + 10 * z;
  const X1 = (n: number) => R(tx + n * z);
  const Y = (n: number) => R(ly + n * z);
  const S = (n: number) => R(sea + n * z);
  /** The tower's edge at a height, -1 its left one. */
  const side = (y: number, q: number) => {
    const f = (y - ty) / (by - ty);
    return R(tx + q * z * (8 + 5.5 * (f * 0.6 + f * f * 0.4)));
  };
  let bands = "";
  for (let i = 0; i < 5; i++) {
    const [y0, y1] = [ty + ((by - ty) * i) / 5, ty + ((by - ty) * (i + 1)) / 5];
    bands += `<path d="M${side(y0, -1)} ${R(y0)}Q${R(tx)} ${R(y0 + 3.6 * z)} ${side(y0, 1)} ${R(y0)}L${side(y1, 1)} ${R(y1)}Q${R(tx)} ${R(y1 + 3.6 * z)} ${side(y1, -1)} ${R(y1)}Z" fill="${i % 2 ? "#ece7de" : "#c2453a"}"/>`;
  }
  const body = `M${side(ty, -1)} ${R(ty)}L${side(by, -1)} ${R(by)}Q${R(tx)} ${R(by + 3.6 * z)} ${side(by, 1)} ${R(by)}L${side(ty, 1)} ${R(ty)}Z`;
  const ripples = ([[0.07, 0.2, 0.2], [0.3, 0.34, 0.13], [0.8, 0.18, 0.16], [0.9, 0.5, 0.1], [0.05, 0.62, 0.12], [0.36, 0.8, 0.2], [0.74, 0.86, 0.18]] as const).map(([x, y, l]) => `<path d="M${R(x * W)} ${R(sea + y * (H - sea))}h${R(l * W)}" stroke="#a9c2ea" stroke-opacity=".15" stroke-width="1.2" stroke-linecap="round"/>`).join("");
  /** The light on the water. */
  const glints = (w ? [[9, 20], [14, 13]] as const : [[10, 34], [15, 22], [20.5, 15], [26, 20], [32, 11], [38, 15]] as const).map(([y, l], i) => `<path d="M${R(tx - (l * z) / 2 + (i % 2 ? 3 : -3) * z)} ${S(y)}h${R(l * z)}" stroke="${c}" stroke-opacity="${R(0.75 - i * 0.1)}" stroke-width="${R(2 * z)}" stroke-linecap="round"/>`).join("");
  /** To one side, in eight layers, so its edges are soft. */
  const beam = (q: number, long: number, up: number, down: number) => ([[1, 0.13], [0.9, 0.13], [0.8, 0.15], [0.7, 0.16], [0.6, 0.18], [0.5, 0.2], [0.4, 0.22], [0.3, 0.24]] as const).map(([f, strong]) => `<path d="M${R(q * 4 * z)} ${R(-3 * z * f)}L${R(q * long)} ${R(-up * z * f)}V${R(down * z * f)}L${R(q * 4 * z)} ${R(3 * z * f)}Z" fill="url(#${id}${q < 0 ? "l" : "r"})" opacity="${strong}"/>`).join("");
  return { cls: lampCls(s), body: html`${picture(t.box, `<defs><linearGradient id="${id}s" x2="0" y2="1"><stop stop-color="#0c1230"/><stop offset="1" stop-color="#46528a"/></linearGradient><linearGradient id="${id}w" x2="0" y2="1"><stop stop-color="#26396c"/>
<stop offset="1" stop-color="#0b1329"/></linearGradient><linearGradient id="${id}l" x1="0" x2="${R(-W*.68)}" y1="0" y2="0" gradientUnits="userSpaceOnUse"><stop stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity=".04"/>
</linearGradient><linearGradient id="${id}r" x1="0" x2="${R(W*.5)}" y1="0" y2="0" gradientUnits="userSpaceOnUse"><stop stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity=".1"/></linearGradient><radialGradient id="${id}g">
<stop stop-color="${mix(c,'#ffffff',.6)}"/><stop offset=".25" stop-color="${c}" stop-opacity=".65"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><linearGradient id="${id}e">
<stop stop-color="#000" stop-opacity=".12"/><stop offset=".3" stop-color="#fff" stop-opacity=".14"/><stop offset=".55" stop-color="#000" stop-opacity=".1"/><stop offset="1" stop-color="#05081a" stop-opacity=".6"/></linearGradient>
<linearGradient id="${id}k" x2="0" y2="1"><stop stop-color="#4c5679"/><stop offset=".35" stop-color="#262d48"/><stop offset="1" stop-color="#121729"/></linearGradient></defs>
<rect width="${W}" height="${H}" fill="url(#${id}s)"/>${stars(W, H * 0.6, 0.6)}
<g transform="translate(${R(tx)} ${R(ly)})" opacity="${R(s.on?.32+.68*a:0)}"><g>${beam(-1, W * 0.75, 24, 20)}</g><g>${beam(1, W * 0.55, 18, 16)}</g></g>
<rect y="${R(sea)}" width="${W}" height="${R(H-sea)}" fill="url(#${id}w)"/><path d="M0 ${R(sea)}H${W}" stroke="#9db2e6" stroke-opacity=".4"/>${ripples}<g opacity="${R(s.on?.2+a*.6:0)}">${glints}</g>
<path d="M${X1(-52)} ${S(6)}C${X1(-46)} ${S(-1)} ${X1(-38)} ${S(0)} ${X1(-33)} ${S(-6)}C${X1(-27)} ${S(-11)} ${X1(-16)} ${S(-10)} ${X1(-10)} ${S(-12)}H${X1(17)}C${X1(26)} ${S(-11)} ${X1(27)} ${S(-5)} ${X1(35)} ${S(-4)}C${X1(42)} ${S(-3)} ${X1(44)} ${S(2)} ${X1(51)} ${S(6)}Z" fill="url(#${id}k)"/>
<path d="M${X1(-57)} ${S(6.5)}q${R(6*z)} ${R(-3*z)} ${R(13*z)} 0t${R(14*z)} 0t${R(14*z)} 0t${R(14*z)} 0t${R(14*z)} 0t${R(14*z)} 0t${R(14*z)} 0t${R(13*z)} 0" fill="none" stroke="#cfdcff" stroke-opacity=".45" stroke-width="${R(1.3*z)}" stroke-linecap="round"/>
<path d="M${X1(-31)} ${S(-7)}v${R(-9*z)}h${R(17*z)}v${R(9*z)}z" fill="#c9c6c4"/><path d="M${X1(-33.5)} ${S(-15.5)}l${R(4*z)} ${R(-7*z)}h${R(15*z)}l${R(3*z)} ${R(7*z)}z" fill="#7d3a36"/>
<path d="M${X1(-27.5)} ${S(-9.5)}v${R(-4*z)}h${R(3.5*z)}v${R(4*z)}zM${X1(-21)} ${S(-9.5)}v${R(-4*z)}h${R(3.5*z)}v${R(4*z)}z" fill="#232842"/>
${bands}<path d="${body}" fill="url(#${id}e)"/><path d="M${X1(-3)} ${R(by+1.5*z)}v${R(-7*z)}a${R(3*z)} ${R(3*z)} 0 0 1 ${R(6*z)} 0v${R(7*z)}z" fill="#1b1d2a"/>
<path d="M${X1(-1.5)} ${R(ty+(by-ty)*.5)}v${R(-4*z)}a${R(1.5*z)} ${R(1.5*z)} 0 0 1 ${R(3*z)} 0v${R(4*z)}zM${X1(-1.3)} ${R(ty+(by-ty)*.24)}v${R(-3*z)}a${R(1.3*z)} ${R(1.3*z)} 0 0 1 ${R(2.6*z)} 0v${R(3*z)}z" fill="#1b1d2a"/>
<path d="M${X1(-9)} ${Y(12)}L${X1(-12.5)} ${Y(8)}H${X1(12.5)}L${X1(9)} ${Y(12)}Z" fill="#2b2f40"/><rect x="${X1(-6.5)}" y="${Y(-7)}" width="${R(13*z)}" height="${R(15*z)}" fill="${s.on?mix(c,'#ffffff',.2+.4*a):'#4a5270'}"/>
<path d="M${X1(-2.2)} ${Y(-7)}V${Y(8)}M${X1(2.2)} ${Y(-7)}V${Y(8)}M${X1(-6.5)} ${Y(-7)}V${Y(8)}M${X1(6.5)} ${Y(-7)}V${Y(8)}" stroke="#2b2f40" stroke-width="${R(z)}"/>
<path d="M${X1(-12)} ${Y(3.5)}H${X1(12)}M${X1(-12)} ${Y(3.5)}V${Y(8)}M${X1(-9)} ${Y(3.5)}V${Y(8)}M${X1(9)} ${Y(3.5)}V${Y(8)}M${X1(12)} ${Y(3.5)}V${Y(8)}" stroke="#aab2cc" stroke-width="${R(.9*z)}"/>
<path d="M${X1(-9)} ${Y(-6.5)}C${X1(-7.5)} ${Y(-13)} ${X1(-3)} ${Y(-15)} ${X1(0)} ${Y(-17)}C${X1(3)} ${Y(-15)} ${X1(7.5)} ${Y(-13)} ${X1(9)} ${Y(-6.5)}Z" fill="#b13f34"/>
<path d="M${X1(0)} ${Y(-16)}v${R(-5*z)}" stroke="#c8cde0" stroke-width="${R(1.2*z)}" stroke-linecap="round"/><circle cx="${R(tx)}" cy="${R(ly)}" r="${R(27*z)}" fill="url(#${id}g)" opacity="${R(s.on?.35+.5*a:0)}"/>`)}${foot(t, t.name, valueOf(s))}` };
};

// ── a sentence ───────────────────────────────────────────────────────────

type Word = readonly [word: string, value: number];
const HOW: readonly Word[] = [["dim", 15], ["half bright", 50], ["bright", 80], ["fully on", 100]];
const WARM: readonly Word[] = [["like a candle", 2200], ["warm", 2700], ["soft", 3400], ["like daylight", 5600]];
const near = (words: readonly Word[], value: number): string => words.reduce((a, b) => (Math.abs(b[1] - value) < Math.abs(a[1] - value) ? b : a))[0];

/** What comes after the name: words, and those a tap changes. */
export function sentenceOf(s: Lamp, low = 2000, high = 6500): { text: string; dots: boolean; end?: string }[] {
  const is = { text: "is", dots: false };
  if (s.gone || !s.on || !s.dims) return [is, { text: s.gone ? "offline" : s.on ? "on" : "off", dots: true, end: "." }];
  const how = { text: near(HOW, s.v), dots: true };
  // Those the lamp can do; its ends come rounded.
  const can = WARM.filter(([, kelvin]) => kelvin >= low - 60 && kelvin <= high + 60);
  const last = s.hue !== undefined ? { text: hueName(s.hue).toLowerCase(), dots: s.warm, end: "." } : s.warm ? { text: near(can.length > 0 ? can : WARM, s.kelvin), dots: can.length > 1, end: "." } : undefined;
  return last === undefined ? [is, { ...how, end: "." }] : [is, how, { text: "and", dots: false }, last];
}

/** Which of the words fit this light. */
const piecesOf = (t: LiveDraw, s: Lamp) => sentenceOf(s, numberOf(t.entity, "min_color_temp_kelvin"), numberOf(t.entity, "max_color_temp_kelvin"));
const SOFA = sample("Sofa lamp", 50, 2700);

export const lampsentence: LiveStill = (t) => {
  const s = lampIn(t, SOFA);
  const { watch: w, w: W, h: H } = t.box;
  const px = W - (w ? 20 : 28);
  const pieces = piecesOf(t, s);
  const [full, step, least] = w ? [18, 31, 25] : [25, 40, 32];
  const most = Math.max(1, Math.floor((H - 4) / least));
  // A piece stays on one line where a line is that long, "and" with what follows.
  const chunks: { text: string; dots: boolean }[][] = [];
  let and: { text: string; dots: boolean } | undefined;
  for (const piece of pieces) {
    if (piece.text === "and") { and = piece; continue; }
    const text = `${piece.text}${piece.end ?? ""}`;
    const whole = [...(and === undefined ? [] : [and]), { text, dots: piece.dots }];
    if (wordsWidth(whole.map((one) => one.text).join(" "), full * 0.96) <= px) chunks.push(whole);
    else chunks.push(...(and === undefined ? [] : [[and]]), ...text.split(" ").map((one) => [{ text: one, dots: piece.dots }]));
    and = undefined;
  }
  const lines = (names: readonly string[], size: number) => {
    let [count, at] = [1, 0];
    for (const text of [...names, ...chunks.map((one) => one.map((part) => part.text).join(" "))]) {
      const wide = wordsWidth(text, size * 0.98);
      if (at > 0 && at + (w ? 5 : 7) + wide > px) { count++; at = 0; }
      at += (at > 0 ? (w ? 5 : 7) : 0) + wide;
    }
    return count;
  };
  // Smaller letters first, then the name without its first words, never fewer
  // of the words that say how it is.
  const names = (t.sample ? s.name : wholeName(t)).split(/\s+/).filter((one) => one !== "");
  let size = full;
  while (lines(names, size) > most && (size > full * 0.8 || names.length > 1)) if (size > full * 0.8) size -= full * 0.05; else names.shift();
  const high = Math.min(step, (H - 4) / lines(names, size));
  const word = ({ text, dots }: { text: string; dots: boolean }) => {
    const end = dots && text.endsWith(".");
    return dots ? html`<b>${end ? text.slice(0, -1) : text}</b>${end ? "." : ""}` : html`${text}`;
  };
  return { cls: lampCls(s), vars: `--c:${colorOf(s)}`, body: html`<div class="pad"><div class="ln" style=${`font-size:${R(size)}px;line-height:${R(high)}px`}>${names.map((one) => html`<span class="n">${one}</span>`)}${chunks.map((one) => html`<span>${one.map((part, i) => html`${i > 0 ? " " : ""}${word(part)}`)}</span>`)}</div></div>` };
};

// ── the name in neon ─────────────────────────────────────────────────────

/** The glow round the tube: how wide, how strong. */
const HALO = [[11, 0.04], [9.5, 0.05], [8.2, 0.06], [7, 0.08], [6, 0.1], [5.1, 0.13], [4.3, 0.18], [3.5, 0.3]] as const;

export const neonname: LiveStill = (t) => {
  const s = lampIn(t, colored("Cinema", 90, 338, 100, 62));
  const { watch: w, w: W, h: H } = t.box;
  const [id, c, o] = [artId("neon"), colorOf(s), lum(s)];
  const name = t.sample ? s.name : wholeName(t);
  const [rh, rw] = w ? [10, 26] : [14, 37];
  let bricks = "";
  for (let r = 0; r * rh < H; r++) for (let q = -1; q * rw < W; q++) bricks += `M${R(q * rw + ((r % 2) * rw) / 2)} ${r * rh}h${rw}v${rh}`;
  const high = H - (w ? 20 : 22);
  const room = [W - (w ? 30 : 46), high - (w ? 14 : 30)] as const;
  let sign = "";
  if (hasLetters(name)) {
    const { drawn, wide, top, tall } = signOf(name);
    const z = Math.min(room[0] / Math.max(1, wide), room[1] / tall, w ? 2.7 : 3.6);
    const tube = (width: number, color: string, opacity: number) => `<g stroke="${color}" stroke-width="${width}" opacity="${opacity}">${drawn}</g>`;
    const dark = `${tube(2.3, "#6d6a75", 0.75)}${tube(0.7, "#b9b6c2", 0.6)}`;
    const light = `<g opacity="${R(0.5 + 0.5 * amt(s))}">${HALO.map(([width, strong]) => tube(width, c, strong)).join("")}${tube(2.5, c, 1)}${tube(1.1, mix(c, "#ffffff", 0.82), 1)}</g>`;
    sign = `<g transform="translate(${R((W - wide * z) / 2)} ${R((w ? 1 : 6) + high / 2 - (top + tall / 2) * z)}) scale(${z.toFixed(3)})" fill="none" stroke-linecap="round" stroke-linejoin="round"><g transform="translate(.8 1.3)">${tube(2.6, "#000", 0.45)}</g>${s.on ? light : dark}</g>`;
  }
  // Letters the sign has not: the whole name in the round letters of the system.
  const size = Math.min(room[1] * 0.8, w ? 38 : 50, room[0] / Math.max(1, wordsWidth(name, 1.05)));
  const own = sign !== "" ? nothing : html`<div class="nn" style=${`top:${w ? 1 : 6}px;height:${high}px;font-size:${R(Math.max(size, w ? 11 : 13))}px;${s.on ? `color:${mix(c, "#ffffff", 0.7)};text-shadow:0 0 2px ${c},0 0 7px ${c},0 0 16px ${c};opacity:${R(0.5 + 0.5 * amt(s))}` : "color:#8b8893;text-shadow:1px 1px 1px #000"}`}><span>${name}</span></div>`;
  return { cls: lampCls(s), body: html`${picture(t.box, `<defs><radialGradient id="${id}" cx=".5" cy=".42" r=".62"><stop stop-color="${c}" stop-opacity=".5"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><linearGradient id="${id}k" x2="0" y2="1">
<stop stop-color="#29252b"/><stop offset="1" stop-color="#17151b"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${id}k)"/><path d="${bricks}" fill="none" stroke="#0d0c10" stroke-width="1.6"/>
<rect width="${W}" height="${H}" fill="url(#${id})" opacity="${R(o)}"/>${sign}`)}${own}<div class="pad"><div class="end nm ink" style=${s.on ? "" : "opacity:.8"}>${valueOf(s)}</div></div>` };
};

// ── the blades of a camera ───────────────────────────────────────────────

export const irisblades: LiveStill = (t) => {
  const s = lampIn(t, sample("Sink", 45, 3000));
  const { watch: w, w: W, h: H } = t.box;
  const low = inOneLine(t.box);
  const [id, c, v] = [artId("iris"), colorOf(s), amt(s)];
  const r = low ? H / 2 - (w ? 5 : 7) : Math.min(W / 2 - (w ? 7 : 9), (H - (w ? 25 : 34)) / 2 - (w ? 1 : 2));
  const cx = R(low ? r + (w ? 7 : 10) : W / 2);
  const cy = R(low ? H / 2 : r + (w ? 6 : 9));
  const ri = r - (w ? 3.5 : 5);
  // How far it is open, and how far the blades have turned for it.
  const a = ri * (v <= 0 ? 0.02 : 0.13 + 0.8 * v);
  const turn = (i: number) => 0.35 + v * 0.7 + (i * Math.PI) / 4;
  const corner = (i: number): readonly [number, number] => [cx + Math.cos(turn(i)) * a, cy + Math.sin(turn(i)) * a];
  /** Where the edge of a blade meets the ring. */
  const rim = (i: number): readonly [number, number] => {
    const [[x1, y1], [x2, y2]] = [corner(i), corner(i + 1)];
    const long = Math.hypot(x2 - x1, y2 - y1) || 1;
    const [ux, uy, px, py] = [(x2 - x1) / long, (y2 - y1) / long, x2 - cx, y2 - cy];
    const b = px * ux + py * uy;
    const on = -b + Math.sqrt(Math.max(0, b * b - (px * px + py * py - ri * ri)));
    return [x2 + ux * on, y2 + uy * on];
  };
  const P = (p: readonly number[]) => p.map(R).join(" ");
  let bl = "";
  for (let i = 0; i < 8; i++) bl += `<path d="M${P(corner(i + 1))}L${P(rim(i))}A${R(ri)} ${R(ri)} 0 0 1 ${P(rim(i + 1))}Z" fill="${mix("#26282e", "#62656f", 0.5 + 0.5 * Math.cos(turn(i) + 0.9 + 2.2))}" stroke="#0c0d10"/>`;
  if (v > 0) bl += `<path d="M${Array.from({ length: 8 }, (_, i) => P(corner(i + 1))).join("L")}Z" fill="none" stroke="${mix(c, "#ffffff", 0.55)}" stroke-opacity=".8" stroke-width="1.4" stroke-linejoin="round"/>`;
  return { cls: lampCls(s), body: html`${picture(t.box, `<defs><radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${R(Math.max(a,1))}" gradientUnits="userSpaceOnUse"><stop stop-color="#fffdf5"/><stop offset=".55" stop-color="${mix(c,'#ffffff',.45)}"/><stop offset="1" stop-color="${c}"/>
</radialGradient><radialGradient id="${id}h" cx="${cx}" cy="${cy}" r="${R(r*1.5)}" gradientUnits="userSpaceOnUse"><stop offset=".5" stop-color="${c}" stop-opacity=".55"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>
<linearGradient id="${id}r" x2=".6" y2="1"><stop stop-color="#7d818c"/><stop offset=".5" stop-color="#2b2d34"/><stop offset="1" stop-color="#565a64"/></linearGradient></defs>
<circle cx="${cx}" cy="${cy}" r="${R(r*1.5)}" fill="url(#${id}h)" opacity="${R(v)}"/><circle cx="${cx}" cy="${cy}" r="${R(r)}" fill="url(#${id}r)"/><circle cx="${cx}" cy="${cy}" r="${R(ri+.5)}" fill="#0c0d10"/>
<circle cx="${cx}" cy="${cy}" r="${R(ri)}" fill="url(#${id})" opacity="${v>0?1:0}"/>${bl}`)}${low ? beside(t, s, cx + r + (w ? 8 : 12)) : foot(t, t.name, valueOf(s), w ? "padding-top:7px;padding-bottom:7px" : "padding:10px 12px")}` };
};

const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

export const MORE_PLAIN = {
  lampsentence: (t: LiveDraw) => {
    const s = lampIn(t, SOFA);
    if (!s.on || !s.dims) return lampPlain(t, s, {});
    const pieces = piecesOf(t, s).slice(1);
    return lampPlain(t, s, { line: capital(pieces.map((one) => one.text).join(" ")), buttons: pieces.flatMap((one, i) => (one.dots ? [{ id: String(i), word: capital(one.text) }] : [])) });
  },
};

export const MORE_STYLES = `
.root .k-litnumber.gone .art{opacity:1}.root .k-litnumber.on{background:linear-gradient(160deg,color-mix(in srgb,var(--c) 26%,#1d1d21),color-mix(in srgb,var(--c) 9%,#17171a))}
.k-colorwheel .tint{position:absolute;inset:0;background:radial-gradient(110% 90% at 50% 0,var(--c),transparent 78%)}.k-colorwheel .sub{color:#ffffffd0}.k-colorwheel .ft{align-items:flex-start}
.k-colorwheel .hb{position:absolute;left:50%;transform:translateX(-50%);border-radius:50%;background:#1b1c21;box-shadow:0 0 0 3px #1b1c21,inset 0 0 0 1px #ffffff30;display:grid;place-items:start center;font-size:13px;font-weight:600;color:#fff}.wx .k-colorwheel .hb{font-size:12px}.k-colorwheel .hb.o{background:#ffe9c8;color:#2a1c0c}
.k-lampsentence .pad{justify-content:center;padding-top:0;padding-bottom:0}.k-lampsentence .ln{display:flex;flex-wrap:wrap;column-gap:7px;font-weight:600;letter-spacing:-.025em;color:#ffffffb0}.wx .k-lampsentence .ln{column-gap:5px}.k-lampsentence .ln span{white-space:nowrap}.k-lampsentence .ln .n{max-width:100%;overflow:hidden;text-overflow:ellipsis}
.k-lampsentence .ln b{font-weight:600;color:#fff;border-bottom:2px dotted #ffffff70}.k-lampsentence.on .ln b{color:color-mix(in srgb,var(--c) 72%,#fff);border-color:color-mix(in srgb,var(--c) 60%,transparent)}
.root .k-neonname{background:#131217}.k-neonname .nn{position:absolute;left:12px;right:12px;display:grid;place-items:center;font-family:ui-rounded,"SF Pro Rounded",system-ui,sans-serif;font-weight:300;line-height:1.1;text-align:center}.k-neonname .nn span{max-width:100%;overflow-wrap:break-word}
.root .k-irisblades{background:linear-gradient(#24252a,#121316)}`;

