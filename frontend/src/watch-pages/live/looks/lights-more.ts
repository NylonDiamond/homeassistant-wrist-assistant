// One lamp as a number and as a neon sign. Boards 9I and 9N of the mock.

import { html, nothing } from "lit";
import { type LiveStill, artId } from "../kit.js";
import { nameLine, wholeName, wordsWidth } from "../shades.js";
import { R, amt, colorOf, colored, lampCls, lampIn, lum, mix, picture, sample, valueOf } from "./lights-kit.js";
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

export const MORE_STYLES = `
.root .k-litnumber.gone .art{opacity:1}.root .k-litnumber.on{background:linear-gradient(160deg,color-mix(in srgb,var(--c) 26%,#1d1d21),color-mix(in srgb,var(--c) 9%,#17171a))}
.root .k-neonname{background:#131217}.k-neonname .nn{position:absolute;left:12px;right:12px;display:grid;place-items:center;font-family:ui-rounded,"SF Pro Rounded",system-ui,sans-serif;font-weight:300;line-height:1.1;text-align:center}.k-neonname .nn span{max-width:100%;overflow-wrap:break-word}`;
