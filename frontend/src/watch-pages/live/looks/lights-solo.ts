// One lamp as a thing: a desk lamp with a chain, a fireplace, a candle, the moon
// and an owl. Boards 9B to 9F of the mock.

import { html, nothing } from "lit";
import { type LiveDraw, type LiveStill, artId, clamp, rail } from "../kit.js";
import { HUE_TRACK, R, amt, beside, colorOf, colored, foot, inOneLine, lampCls, lampIn, largeValue, lum, middle, mix, picture, sample, stars, valueOf } from "./lights-kit.js";

// ── a desk lamp with a chain ─────────────────────────────────────────────

export const pullcord: LiveStill = (t) => {
  const s = lampIn(t, sample("Desk", 75, 2700));
  const { watch: w, w: W, h: H } = t.box;
  const [c, o, id] = [colorOf(s), lum(s), artId("cord")];
  const lit = s.on ? 0.6 + 0.4 * amt(s) : 0;
  const z = Math.min(W / 175, (H - (w ? 33 : 44)) / 104);
  const x = (n: number) => R(W * 0.47 + n * z);
  const y = (n: number) => R(H - (w ? 32 : 49) - (96 - n) * z);
  const glass = `M${x(-52)} ${y(38)}C${x(-54)} ${y(16)} ${x(-40)} ${y(6)} ${x(-24)} ${y(6)}H${x(24)}C${x(40)} ${y(6)} ${x(54)} ${y(16)} ${x(52)} ${y(38)}Z`;
  const [bx, by] = [x(37), y(39)];
  // The slide for the brightness is sideways here: up and down is the chain.
  return { cls: lampCls(s), body: html`${picture(t.box, `<defs><radialGradient id="${id}a" cx="${x(0)}" cy="${y(44)}" r="${R(92*z)}" gradientUnits="userSpaceOnUse"><stop stop-color="${c}" stop-opacity=".8"/><stop offset=".4" stop-color="${c}" stop-opacity=".25"/>
<stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><linearGradient id="${id}b" x2="0" y2="1"><stop stop-color="#7fe0ae"/><stop offset=".3" stop-color="#23a06a"/><stop offset="1" stop-color="#0c6b45"/></linearGradient>
<linearGradient id="${id}o" x2="0" y2="1"><stop stop-color="#3d6d59"/><stop offset=".35" stop-color="#17402f"/><stop offset="1" stop-color="#0d2a20"/></linearGradient><linearGradient id="${id}m"><stop stop-color="#6b4a1e"/>
<stop offset=".35" stop-color="#f0cf86"/><stop offset=".6" stop-color="#b98a3f"/><stop offset="1" stop-color="#5a3d18"/></linearGradient><linearGradient id="${id}l" x2="0" y2="1"><stop stop-color="${c}" stop-opacity=".8"/>
<stop offset="1" stop-color="${c}" stop-opacity=".12"/></linearGradient><radialGradient id="${id}p"><stop stop-color="${c}" stop-opacity=".85"/><stop offset=".5" stop-color="${c}" stop-opacity=".45"/>
<stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><linearGradient id="${id}d" x2="0" y2="1"><stop stop-color="#3a2a20"/><stop offset="1" stop-color="#1b1411"/></linearGradient></defs>
<rect y="${y(93)}" width="${W}" height="${H}" fill="url(#${id}d)"/><path d="M0 ${y(93)}H${W}" stroke="#ffffff1c"/>
<rect width="${W}" height="${H}" fill="url(#${id}a)" opacity="${R(o)}"/><ellipse cx="${x(0)}" cy="${y(100)}" rx="${R(86*z)}" ry="${R(15*z)}" fill="url(#${id}p)" opacity="${R(o)}"/>
<g opacity="${R(o)}">${Array.from({ length: 12 }, (_, i) => `<path d="M${x(-48+i*.6)} ${y(41)}H${x(48-i*.6)}L${x(80-i*2.4)} ${y(100)}H${x(-80+i*2.4)}Z" fill="url(#${id}l)" opacity=".062"/>`).join('')}</g>
<ellipse cx="${x(0)}" cy="${y(100)}" rx="${R(25*z)}" ry="${R(5*z)}" fill="#0006"/>
<path d="M${x(-23)} ${y(97)}C${x(-22)} ${y(91)} ${x(-6)} ${y(92)} ${x(-3)} ${y(86)}H${x(3)}C${x(6)} ${y(92)} ${x(22)} ${y(91)} ${x(23)} ${y(97)}A${R(23*z)} ${R(4*z)} 0 0 1 ${x(-23)} ${y(97)}Z" fill="url(#${id}m)"/>
<path d="M${x(-2.4)} ${y(88)}V${y(30)}H${x(2.4)}V${y(88)}Z" fill="url(#${id}m)"/><circle cx="${x(0)}" cy="${y(66)}" r="${R(4*z)}" fill="url(#${id}m)"/>
<path d="M${x(-46)} ${y(38)}H${x(46)}V${y(41)}C${x(28)} ${y(45)} ${x(-28)} ${y(45)} ${x(-46)} ${y(41)}Z" fill="${mix(c,'#ffffff',.72)}" opacity="${R(lit)}"/>
<path d="${glass}" fill="url(#${id}o)"/><path d="${glass}" fill="url(#${id}b)" opacity="${R(lit)}"/>
<path d="M${x(-40)} ${y(18)}C${x(-36)} ${y(11)} ${x(-28)} ${y(10)} ${x(-20)} ${y(10)}H${x(20)}" fill="none" stroke="#fff" stroke-opacity="${s.on?.75:.3}" stroke-width="${R(2.4*z)}" stroke-linecap="round"/>
<path d="M${x(-53)} ${y(38)}H${x(53)}" stroke="url(#${id}m)" stroke-width="${R(3.4*z)}" stroke-linecap="round"/><path d="M${x(-9)} ${y(6)}C${x(-8)} ${y(1)} ${x(8)} ${y(1)} ${x(9)} ${y(6)}Z" fill="#d9b265"/>
<circle cx="${x(0)}" cy="${y(0)}" r="${R(3*z)}" fill="#e6c37c"/>
<path d="M${bx} ${by}V${R(by+32*z)}" stroke="#e8c983" stroke-width="${R(2.8*z)}" stroke-dasharray=".1 ${R(4*z)}" stroke-linecap="round"/>
<path d="M${bx} ${R(by+31*z)}c${R(2*z)} 0 ${R(4.6*z)} ${R(6*z)} ${R(4.6*z)} ${R(9.5*z)}a${R(4.6*z)} ${R(4.6*z)} 0 0 1 ${R(-9.2*z)} 0c0 ${R(-3.5*z)} ${R(2.6*z)} ${R(-9.5*z)} ${R(4.6*z)} ${R(-9.5*z)}z" fill="#f0d596" stroke="#5a3d18" stroke-width=".7"/>`)}${foot(t, t.name, valueOf(s), `padding-bottom:${w ? 14 : 21}px`)}${s.gone || !s.dims ? nothing : rail(amt(s))}` };
};

// ── a fire in its fireplace ──────────────────────────────────────────────

const tongue = (x: number, y: number, w: number, h: number, l: number) => `M${R(x - w / 2)} ${R(y)}C${R(x - w * 0.8)} ${R(y - h * 0.38)} ${R(x - w * 0.02)} ${R(y - h * 0.52)} ${R(x + l)} ${R(y - h)}C${R(x + l + w * 0.12)} ${R(y - h * 0.66)} ${R(x + w * 0.78)} ${R(y - h * 0.4)} ${R(x + w / 2)} ${R(y)}Z`;
/** The seven tongues of a layer: place, width, height, lean. */
const FLAMES: readonly (readonly [number, number, number, number])[] = [[-0.38, 0.22, 0.4, -3], [-0.27, 0.24, 0.62, 3], [-0.13, 0.3, 0.84, 5], [0.06, 0.36, 1, -5], [0.22, 0.28, 0.72, 6], [0.34, 0.22, 0.54, -2], [0.41, 0.17, 0.34, 2]];

export const brickfire: LiveStill = (t) => {
  const s = lampIn(t, sample("Fireplace", 70, 2300));
  const { watch: w, w: W, h: H } = t.box;
  const [o, id, m] = [lum(s), artId("fire"), W / 2];
  const by = H - (w ? 26 : 39);
  const [mt, mh] = w ? [6, 6] : [11, 9];
  const ox = W * (w ? 0.13 : 0.145);
  const oy = mt + mh + (w ? 13 : 20);
  const sp = oy + (w ? 9 : 15);
  const ow = W - 2 * ox;
  const fh = by - oy - (w ? 2 : 4);
  const fw = ow * 0.84;
  const high = s.on ? 0.48 + 0.52 * amt(s) : 0;
  const broad = s.on ? 0.8 + 0.2 * amt(s) : 0.8;
  /** Bricks from `y0` to `y1`. */
  const wall = (rh: number, rw: number, colors: readonly string[], y0: number, y1: number) => {
    let q = "";
    for (let r = 0; y0 + r * rh < y1; r++) for (let k = -1; k * rw < W + rw; k++) q += `<rect x="${R(k * rw + ((r % 2) * rw) / 2 + 0.7)}" y="${R(y0 + r * rh + 0.7)}" width="${R(rw - 1.4)}" height="${R(rh - 1.4)}" rx="1" fill="${colors[(r * 2 + k + 9) % colors.length]}"/>`;
    return q;
  };
  const box = `M${R(ox)} ${R(by)}V${R(sp)}C${R(ox)} ${R(oy)} ${R(m - ow * 0.3)} ${R(oy)} ${R(m)} ${R(oy)}S${R(W - ox)} ${R(oy)} ${R(W - ox)} ${R(sp)}V${R(by)}Z`;
  /** A place on the arch over the fire, `g` points outside of it. */
  const onArch = (f: number, g: number, right: boolean) => {
    const u = 1 - f;
    const [a, b, k, d] = [u ** 3, 3 * u * u * f, 3 * u * f * f, f ** 3];
    const px = (a + b) * (ox - g) + k * (m - ow * 0.3 - g * 0.4) + d * m;
    return `${R(right ? W - px : px)} ${R(a * sp + (b + k + d) * (oy - g))}`;
  };
  const [n, th] = w ? [5, 7] : [7, 11];
  let arch = "";
  for (let i = 0; i < n; i++) for (const side of [0, 1]) {
    const [a, b] = [(i / n) * 0.94, ((i + 1) / n) * 0.94 - 0.014];
    arch += `<path d="M${onArch(a, 1, side === 1)}L${onArch(b, 1, side === 1)}L${onArch(b, th, side === 1)}L${onArch(a, th, side === 1)}Z" fill="${["#8a6250", "#7a5546", "#94705c"][(i + side) % 3]}"/>`;
  }
  arch += `<path d="M${R(m - (w ? 4 : 6))} ${R(oy - 1)}h${w ? 8 : 12}l${w ? 1.5 : 2.5} ${-th - 1.5}h${w ? -11 : -17}z" fill="#a98570"/>`;
  const layer = (fill: string, q: number) => FLAMES.map(([px, fat, tall, lean]) => `<path d="${tongue(m + px * fw * (q > 0.8 ? 1 : 0.86), by - 2, fat * fw * (q > 0.8 ? 1.08 : 0.76), tall * fh * q, (lean * q * W) / 175)}" fill="${fill}" opacity=".95"/>`).join("");
  const log = (x1: number, y1: number, x2: number, y2: number, r: number) => {
    const L = Math.hypot(x2 - x1, y2 - y1);
    return `<g transform="translate(${R(x1)} ${R(y1)}) rotate(${R((Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI)})"><rect y="${R(-r)}" width="${R(L)}" height="${R(2 * r)}" rx="${R(r)}" fill="url(#${id}l)"/><path d="M${R(r * 2)} ${R(-r * 0.3)}H${R(L - r * 2)}M${R(r * 3)} ${R(r * 0.35)}H${R(L - r * 3)}" stroke="#0007"/><path d="M${R(r * 2)} ${R(-r + 0.6)}H${R(L - r * 1.6)}" stroke="#ff9a3c" stroke-width="1.3" stroke-linecap="round" opacity="${R(o * 0.9)}"/><ellipse cx="${R(r * 0.55)}" rx="${R(r * 0.6)}" ry="${R(r * 0.96)}" fill="#a87c52"/><ellipse cx="${R(r * 0.55)}" rx="${R(r * 0.3)}" ry="${R(r * 0.55)}" fill="none" stroke="#6d4a2c" stroke-width=".9"/></g>`;
  };
  const [r, q] = [w ? 4 : 6.2, fw * 0.46];
  const heat = (key: number, tall: number, stops: readonly (readonly [number, string, number])[]) => `<linearGradient id="${id}${key}" x1="0" y1="${R(by)}" x2="0" y2="${R(by - tall)}" gradientUnits="userSpaceOnUse">${stops.map(([at, color, a]) => `<stop offset="${at}" stop-color="${color}" stop-opacity="${a}"/>`).join("")}</linearGradient>`;
  const heats = heat(1, fh, [[0, "#ff7a1c", 1], [0.55, "#f2491a", 0.95], [1, "#d42c14", 0.35]]) + heat(2, fh * 0.72, [[0, "#ffc24a", 1], [0.6, "#ff9426", 1], [1, "#ff6a1c", 0.35]]) + heat(3, fh * 0.42, [[0, "#fffbe2", 1], [0.6, "#ffe27a", 1], [1, "#ffc03e", 0.5]]);
  return { cls: lampCls(s), body: html`${picture(t.box, `<defs><clipPath id="${id}c"><path d="${box}"/></clipPath><radialGradient id="${id}g" cx="${m}" cy="${R(by-8)}" r="${R(ow*.62)}" gradientUnits="userSpaceOnUse"><stop stop-color="#ff9a3a" stop-opacity=".95"/>
<stop offset=".5" stop-color="#e0521a" stop-opacity=".45"/><stop offset="1" stop-color="#e0521a" stop-opacity=".05"/></radialGradient><radialGradient id="${id}h" cx="${m}" cy="${by}" r="${R(W*.62)}" gradientUnits="userSpaceOnUse">
<stop stop-color="#ff8a2c" stop-opacity=".55"/><stop offset="1" stop-color="#ff8a2c" stop-opacity="0"/></radialGradient><radialGradient id="${id}f" cx=".5" cy="0" r=".5" gradientTransform="translate(0 0) scale(1 2)">
<stop stop-color="#ff9a3a" stop-opacity=".75"/><stop offset="1" stop-color="#ff8a2c" stop-opacity="0"/></radialGradient><linearGradient id="${id}l" x2="0" y2="1"><stop stop-color="#7a5640"/><stop offset="1" stop-color="#2a1a14"/>
</linearGradient><linearGradient id="${id}w" x2="0" y2="1"><stop stop-color="#a8774c"/><stop offset=".25" stop-color="#7d5231"/><stop offset="1" stop-color="#4a2e1b"/></linearGradient><linearGradient id="${id}d" x2="0" y2="1">
<stop stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>${heats}</defs>
<g opacity="${s.on?1:.72}"><rect width="${W}" height="${by}" fill="#2b1d18"/>${wall(w?8:11,w?19:27,['#5b3a30','#523329','#654236','#4c2f26'],0,by)}${arch}<rect width="${W}" height="${mt+mh+(w?6:10)}" fill="url(#${id}d)"/></g>
<rect width="${W}" height="${by}" fill="url(#${id}h)" opacity="${R(o*.8)}"/>
<path d="${box}" fill="#0b0707"/><g clip-path="url(#${id}c)"><g opacity=".5">${wall(w?7:9,w?16:22,['#2a1d1a','#231815','#30211c'],oy,by)}</g><rect width="${W}" height="${by}" fill="url(#${id}g)" opacity="${R(o)}"/>
<ellipse cx="${m}" cy="${by}" rx="${R(fw*.5)}" ry="${w?3.5:5.5}" fill="#3a302c"/>
<ellipse cx="${m}" cy="${by}" rx="${R(fw*.5)}" ry="${w?3.5:5.5}" fill="#ffb14a" opacity="${R(o)}"/>${log(m-q*.76,by-r-1,m+q*.7,by-r*1.5,r)}<g transform="translate(${m} ${R(by - 2)}) scale(${R(broad)} ${high.toFixed(3)}) translate(${-m} ${R(2 - by)})">${s.on ? layer(`url(#${id}1)`, 1) + layer(`url(#${id}2)`, 0.7) + layer(`url(#${id}3)`, 0.38) : ""}</g>${log(m-q*.98,by-r*.9,m-q*.02,by-r*1.7,r)}${log(m+q*.98,by-r*.9,m+q*.06,by-r*1.9,r)}${log(m-q*.42,by-r*2.5,m+q*.5,by-r*2.9,r*.92)}</g>
<path d="${box}" fill="none" stroke="#000" stroke-opacity=".6" stroke-width="1.5"/>
<path d="M${w?6:10} ${mt+mh}h${W-(w?12:20)}l${w?-3:-5} ${w?3:5}H${w?9:15}z" fill="#3a2315"/><rect x="${w?5:8}" y="${mt}" width="${W-(w?10:16)}" height="${mh}" rx="1.5" fill="url(#${id}w)"/>
<path d="M${w?6:9} ${mt+.6}H${W-(w?6:9)}" stroke="#d9a878" stroke-opacity=".7"/>
<rect y="${by}" width="${W}" height="${H-by}" fill="#1a1411"/><rect y="${by}" width="${W}" height="${w?3:4}" fill="#4b3a32"/>
<rect x="${R(m-ow*.62)}" y="${by}" width="${R(ow*1.24)}" height="${w?9:14}" fill="url(#${id}f)" opacity="${R(o*.8)}"/>`)}${foot(t, t.name, valueOf(s))}` };
};

// ── a candle as high as the time that is left ────────────────────────────

/** A full candle, in minutes. */
const FULL = 90;
const DINNER = sample("Dinner", 60, 2300);

/** What is left of it. The home has no word of the tile's own timer, so a candle
 * that is on burns at its full height and says On. */
const burnOf = (t: LiveDraw, on: boolean): number => {
  const first = t.option("minutes");
  return t.sample ? 53 : on ? FULL : clamp(typeof first === "number" ? first : 60, 0, FULL);
};

export const waxcandle: LiveStill = (t) => {
  const s = lampIn(t, DINNER);
  const { watch: w, w: W, h: H } = t.box;
  const c = s.on ? mix(colorOf(s), "#ff9a3a", 0.3) : "#ffffff";
  const [id, m, mins] = [artId("wax"), R(W / 2), burnOf(t, s.on)];
  const by = H - (w ? 57 : 82);
  const top = w ? 23 : 36;
  const z = w ? 0.72 : 1;
  const cw = (w ? 40 : 46) * z;
  const ch = Math.max(8, ((by - top) * mins) / FULL);
  const ty = by - ch;
  const [x1, x2] = [m - cw / 2, m + cw / 2];
  let marks = "";
  for (let q = 15; q < mins - 4; q += 15) marks += `<path d="M${R(x2 - (q % 30 ? 6 : 11) * z - 3)} ${R(by - ((by - top) * q) / FULL)}H${R(x2 - 3)}" stroke="#7a5a35" stroke-opacity=".6" stroke-width="1.3" stroke-linecap="round"/>`;
  return { cls: lampCls(s), body: html`${picture(t.box, `<defs><radialGradient id="${id}g" cx="${m}" cy="${R(ty-14*z)}" r="${R(W*.8)}" gradientUnits="userSpaceOnUse"><stop stop-color="${c}" stop-opacity=".62"/><stop offset=".45" stop-color="${c}" stop-opacity=".16"/>
<stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><linearGradient id="${id}w" x1="0" y1="${R(ty)}" x2="0" y2="${R(by)}" gradientUnits="userSpaceOnUse"><stop stop-color="${s.on?'#ffdca0':'#b9b1a4'}"/>
<stop offset="${R(Math.min(.8,26/ch))}" stop-color="${s.on?'#f2c48c':'#a59d91'}"/><stop offset="1" stop-color="${s.on?'#b98f68':'#8b847a'}"/></linearGradient><linearGradient id="${id}e"><stop stop-color="#000" stop-opacity=".32"/>
<stop offset=".3" stop-color="#fff" stop-opacity=".16"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".36"/></linearGradient><linearGradient id="${id}f" x2="0" y2="1">
<stop stop-color="#ffb347"/><stop offset=".45" stop-color="#ffd884"/><stop offset=".8" stop-color="#fff6d8"/><stop offset="1" stop-color="#8fb4ff" stop-opacity=".8"/></linearGradient><linearGradient id="${id}m"><stop stop-color="#5a3f1c"/>
<stop offset=".4" stop-color="#e2be78"/><stop offset="1" stop-color="#5a3f1c"/></linearGradient></defs>
<rect width="${W}" height="${H}" fill="url(#${id}g)" opacity="${s.on ? 1 : 0}"/><ellipse cx="${m}" cy="${R(by+3*z)}" rx="${R(39*z)}" ry="${R(7*z)}" fill="#0007"/>
<path d="M${R(m-37*z)} ${R(by-1*z)}C${R(m-34*z)} ${R(by+8*z)} ${R(m+34*z)} ${R(by+8*z)} ${R(m+37*z)} ${R(by-1*z)}Z" fill="url(#${id}m)"/><ellipse cx="${m}" cy="${R(by-1*z)}" rx="${R(37*z)}" ry="${R(4.5*z)}" fill="#c49a54"/>
<path d="M${R(x1)} ${R(ty)}V${R(by-1)}A${R(cw/2)} ${R(4*z)} 0 0 0 ${R(x2)} ${R(by-1)}V${R(ty)}Z" fill="url(#${id}w)"/>
<path d="M${R(x1)} ${R(ty)}V${R(by-1)}A${R(cw/2)} ${R(4*z)} 0 0 0 ${R(x2)} ${R(by-1)}V${R(ty)}Z" fill="url(#${id}e)"/>${marks}<path d="M${R(x1+4*z)} ${R(ty)}c0 ${R(Math.min(ch*.6,15*z))} ${R(6*z)} ${R(Math.min(ch*.6,15*z))} ${R(6*z)} 0z" fill="${s.on?'#ffe0ac':'#bdb5a8'}"/>
<ellipse cx="${m}" cy="${R(ty)}" rx="${R(cw/2)}" ry="${R(4.5*z)}" fill="${s.on?'#ffe9c0':'#c6beb1'}"/><ellipse cx="${m}" cy="${R(ty+.6)}" rx="${R(cw/2-5*z)}" ry="${R(2.6*z)}" fill="${s.on?'#ffcf80':'#aaa296'}"/>
<path d="M${m} ${R(ty)}q${R(-1*z)} ${R(-4*z)} ${R(.6*z)} ${R(-8*z)}" stroke="#2a1d14" stroke-width="${R(2*z)}" stroke-linecap="round" fill="none"/>${s.on?`<path d="M${m} ${R(ty-3*z)}C${R(m-9*z)} ${R(ty-4*z)} ${R(m-8.5*z)} ${R(ty-16*z)} ${m} ${R(ty-32*z)}C${R(m+8.5*z)} ${R(ty-16*z)} ${R(m+9*z)} ${R(ty-4*z)} ${m} ${R(ty-3*z)}Z" fill="url(#${id}f)"/>`:''}`)}${middle(t, s.gone ? largeValue(s) : !s.on ? "Off" : t.sample ? html`${mins}<small> min</small>` : "On")}` };
};

// ── the moon, as full as the lamp is bright ──────────────────────────────

const SEAS: readonly (readonly [number, number, number, number, number])[] = [[-0.3, -0.36, 0.3, 0.22, -20], [0.12, -0.4, 0.2, 0.17, 10], [0.36, -0.12, 0.2, 0.24, 0], [-0.42, 0.06, 0.26, 0.32, 12], [-0.1, 0.14, 0.16, 0.12, 0], [0.28, 0.3, 0.13, 0.1, 20], [-0.2, 0.5, 0.12, 0.08, 0]];
const PITS: readonly (readonly [number, number, number])[] = [[0.08, 0.62, 0.09], [0.5, 0.44, 0.06], [-0.52, 0.44, 0.05], [0.02, -0.08, 0.04], [0.58, -0.44, 0.05], [-0.12, -0.7, 0.05], [0.3, 0.62, 0.04]];

export const moonlamp: LiveStill = (t) => {
  const s = lampIn(t, sample("Bedside", 34, 2800));
  const { watch: w, w: W, h: H } = t.box;
  // Over its words the moon of a low tile would be a dot.
  const low = t.box.low || (!w && W > H * 2 && H < 130);
  const id = artId("moon");
  const f = amt(s);
  const r = low ? H * 0.34 : Math.min(W * 0.39, (H - (w ? 58 : W > 370 ? 92 + clamp((H - 220) * 0.2, 0, 14) : 82 + clamp((H - 250) * 0.2, 0, 14))) / 2);
  const cx = R(low ? r + (w ? 12 : 16) : W / 2);
  const cy = R(low ? H / 2 : w ? 7 + r : Math.max(16 + r, W < 220 ? 0 : (H - 66) / 2));
  const c = mix(colorOf(s), "#ffffff", 0.5);
  const seas = (opacity: number) => `<g opacity="${opacity}" fill="#0a0820">${SEAS.map(([x, y, a, e, turn]) => `<ellipse cx="${R(cx + x * r)}" cy="${R(cy + y * r)}" rx="${R(a * r)}" ry="${R(e * r)}" transform="rotate(${turn} ${R(cx + x * r)} ${R(cy + y * r)})"/>`).join("")}${PITS.map(([x, y, a]) => `<circle cx="${R(cx + x * r)}" cy="${R(cy + y * r)}" r="${R(a * r)}" opacity=".7"/>`).join("")}</g>`;
  /** The lit part, from the right, `g` of the whole. */
  const phase = (g: number) => `M${cx} ${R(cy - r)}A${R(r)} ${R(r)} 0 0 1 ${cx} ${R(cy + r)}A${R(r * Math.abs(1 - 2 * g))} ${R(r)} 0 0 ${g < 0.5 ? 0 : 1} ${cx} ${R(cy - r)}Z`;
  return { cls: lampCls(s), body: html`${picture(t.box, `<defs><radialGradient id="${id}h" cx="${cx}" cy="${cy}" r="${R(r*2.3)}" gradientUnits="userSpaceOnUse"><stop offset=".4" stop-color="${c}" stop-opacity=".5"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>
<radialGradient id="${id}m" cx=".62" cy=".4" r=".75"><stop stop-color="${mix(c,'#ffffff',.6)}"/><stop offset=".7" stop-color="${c}"/><stop offset="1" stop-color="${mix(c,'#000000',.25)}"/></radialGradient><clipPath id="${id}c">
<path d="${phase(f)}"/></clipPath><clipPath id="${id}d"><circle cx="${cx}" cy="${cy}" r="${R(r)}"/></clipPath></defs>${low?'':stars(W,H*.7,.55,10)}<circle cx="${cx}" cy="${cy}" r="${R(r*2.3)}" fill="url(#${id}h)" opacity="${R(f*.75)}"/>
<circle cx="${cx}" cy="${cy}" r="${R(r)}" fill="#272c44"/><g clip-path="url(#${id}d)">${seas(0.16)}</g>
<circle cx="${cx}" cy="${cy}" r="${R(r-.5)}" fill="none" stroke="#fff" stroke-opacity=".12"/>${f>.004?`${[6,5,4,3,2,1].map(i=>`<path d="${phase(Math.min(1,f+i*.011))}" fill="${c}" opacity=".11"/>`).join('')}<g clip-path="url(#${id}c)">
<circle cx="${cx}" cy="${cy}" r="${R(r)}" fill="url(#${id}m)"/>${seas(0.13)}</g>`:''}`)}${low ? beside(t, s, cx + r + 12) : middle(t, largeValue(s))}` };
};

// ── an owl that is awake while the light is on ───────────────────────────

const OWL = "M17 10C25 19 37 21 50 21C63 21 75 19 83 10C86 22 91 38 91 62C91 94 76 113 50 113C24 113 9 94 9 62C9 38 14 22 17 10Z";

export const nightowl: LiveStill = (t) => {
  const s = lampIn(t, colored("Nursery", 62, 35, 90, 68));
  const { watch: w, w: W, h: H } = t.box;
  const [id, c, o] = [artId("owl"), colorOf(s), lum(s)];
  const high = H - (w ? 51 : 78);
  const z = Math.min((W * 0.8) / 92, high / 116);
  const ox = W / 2 - 50 * z;
  const oy = (w ? 3 : 8) - 8 * z + Math.max(0, (high - 116 * z) / 2);
  // Half shut below 45 percent, shut when it is off.
  const lid = s.on ? clamp((45 - s.v) / 45, 0, 0.62) : 1;
  let feathers = "";
  for (const [y, n] of [[74, 3], [84, 4], [94, 3]] as const) for (let i = 0; i < n; i++) feathers += `<path d="M${50 + (i - (n - 1) / 2) * 13 - 5.5} ${y}q5.5 9 11 0"/>`;
  const eye = (x: number) => `<circle cx="${x}" cy="48" r="17" fill="${s.on ? mix(c, "#ffffff", 0.72) : "#6d6f7d"}"/><circle cx="${x}" cy="48" r="12.5" fill="#fffaf0" opacity="${s.on ? 1 : 0.25}"/>${s.on ? `<circle cx="${x + (x < 50 ? 1.5 : -1.5)}" cy="48.5" r="7.5" fill="#1a1620"/><circle cx="${x + (x < 50 ? 4 : 1)}" cy="45.5" r="2.5" fill="#fff"/>` : ""}${lid > 0.02 ? `<clipPath id="${id}${x}"><circle cx="${x}" cy="48" r="13"/></clipPath><g clip-path="url(#${id}${x})"><rect x="${x - 14}" y="${R(8 + (s.on ? lid * 19 : 27))}" width="28" height="27" fill="${s.on ? mix(c, "#5a3a20", 0.35) : "#575967"}"/></g>${s.on ? "" : `<path d="M${x - 10} 49q10 9 20 0" fill="none" stroke="#23242e" stroke-width="2.6" stroke-linecap="round"/>`}` : ""}`;
  // The line of colors is only there for a light that has some, and its dot
  // only while it shows one.
  const line = !s.on || !s.colors ? nothing : s.hue === undefined ? html`<div class="rail" style=${`--rail:${HUE_TRACK}`}></div>` : rail(clamp(s.hue, 0, 340) / 340, HUE_TRACK);
  return { cls: lampCls(s), body: html`${picture(t.box, `<defs><radialGradient id="${id}g" cx="${W/2}" cy="${R(oy+70*z)}" r="${R(W*.85)}" gradientUnits="userSpaceOnUse"><stop stop-color="${c}" stop-opacity=".85"/><stop offset=".5" stop-color="${c}" stop-opacity=".3"/>
<stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><radialGradient id="${id}b" cx=".5" cy=".7" r=".72"><stop stop-color="${mix(c,'#ffffff',.6)}"/><stop offset=".45" stop-color="${mix(c,'#ffffff',.18)}"/>
<stop offset="1" stop-color="${mix(c,'#a8452f',.38)}"/></radialGradient><linearGradient id="${id}o" x2="0" y2="1"><stop stop-color="#7d7f8d"/><stop offset="1" stop-color="#4a4c58"/></linearGradient><linearGradient id="${id}w" x2="0" y2="1">
<stop stop-color="#a77b50"/><stop offset="1" stop-color="#5e4028"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${id}g)" opacity="${R(o)}"/><g transform="translate(${R(ox)} ${R(oy)}) scale(${z.toFixed(3)})">
<ellipse cx="50" cy="118" rx="38" ry="5" fill="#0006"/><path d="M18 112h64v3a5 5 0 0 1-5 5H23a5 5 0 0 1-5-5z" fill="url(#${id}w)"/>
<path d="${OWL}" fill="url(#${id}o)"/><path d="${OWL}" fill="url(#${id}b)" opacity="${R(s.on?.82+.18*amt(s):0)}"/>
<path d="M9.500 58C3 76 9 98 24 105C19 92 17 76 20 62ZM90.500 58C97 76 91 98 76 105C81 92 83 76 80 62Z" fill="${s.on?mix(c,'#7a2f22',.4):'#444653'}" opacity=".85"/>
<g fill="none" stroke="${s.on?mix(c,'#5a2f18',.3):'#363844'}" stroke-opacity=".7" stroke-width="1.9" stroke-linecap="round">${feathers}</g>${eye(32)}${eye(68)}<path d="M50 53l5 6-5 8-5-8z" fill="${s.on?'#ff9a2e':'#8a6a48'}" stroke-linejoin="round"/>
<path d="M36 112q3-5 6 0M58 112q3-5 6 0" stroke="${s.on?'#ff9a2e':'#8a6a48'}" stroke-width="4" stroke-linecap="round" fill="none"/></g>`)}${middle(t, largeValue(s))}${line}` };
};

export const SOLO_STYLES = `
.root .k-pullcord{background:linear-gradient(#22242a,#131418)}
.root .k-brickfire{background:#15100e}
.root .k-waxcandle{background:linear-gradient(#211d20,#121114)}
.root .k-moonlamp{background:linear-gradient(#141a35,#0b0d18)}
.root .k-nightowl{background:linear-gradient(#1f2030,#111119)}`;
