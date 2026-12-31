// Several lamps in one picture: dots, and a shelf in its real colors. Boards 9G
// and 9P of the mock.

import { html, nothing } from "lit";
import type { LivePlain } from "../dress/plain.js";
import { type LiveDraw, type LiveStill, artId } from "../kit.js";
import { nameLine, roomName } from "../shades.js";
import { type Crowd, type Lamp, R, amt, bulbsOf, colorOf, colored, crowdOf, crowdPlain, eachLamp, foot, friendly, isMain, mix, picture, readLamp, roomIn, sample, warnAt } from "./lights-kit.js";

// ── a dot for each lamp ──────────────────────────────────────────────────

const DOTS: readonly Lamp[] = [sample("Ceiling", 70, 3000), sample("Sofa", 46, 2500), sample("Shelf", 60, 2700, { on: false }), sample("Island", 88, 3500), sample("Bed Lamp", 30, 2300), sample("Desk", 85, 5200)];
const roomLamps = (t: LiveDraw, example: readonly Lamp[]): Crowd => crowdOf(t.sample ? example : eachLamp(t, t.role("lights")).map((one) => readLamp(one, t.nameOf(one))));

export const lampdots: LiveStill = (t) => {
  const { watch: w, w: W } = t.box;
  const s = roomLamps(t, DOTS);
  const dots = s.lamps.slice(0, w ? 4 : 6);
  const cell = w ? 34 : 40;
  const px = W - (w ? 17 : 25) - dots.length * cell;
  const name = roomName(t, "Living Room");
  const dot = (one: Lamp) => {
    const wide = 2 * Math.round((one.on ? (w ? 9 : 11) + (one.v / 100) * (w ? 12 : 17) : one.gone ? (w ? 18 : 22) : w ? 6 : 7) / 2);
    const c = colorOf(one);
    return html`<div style=${`width:${cell}px`}><i class=${one.gone ? "g" : ""} style=${`width:${wide}px;height:${wide}px;${one.on ? `background:${mix(c, "#ffffff", 0.12)};box-shadow:0 0 ${R(4 + one.v / 8)}px ${mix(c, "#000000", 0.1)}` : ""}`}></i>${one.gone ? html`<span>${t.symbol("exclamationmark.triangle.fill", w ? 10 : 12)}</span>` : nothing}</div>`;
  };
  return { cls: s.cls, body: html`<div class="pad r"><div class="col sp">${nameLine(roomIn(name, px, w ? 13 : 14.5), px, w)}${w ? nothing : html`<div class="sub">${s.word}</div>`}</div><div class="ds">${dots.map(dot)}</div></div>` };
};

const dotsPlain = (t: LiveDraw): LivePlain => {
  const s = roomLamps(t, DOTS);
  return crowdPlain(t, s, roomName(t, "Living Room"), { buttons: s.lamps.slice(0, t.box.watch ? 4 : 6).map((one, i) => ({ id: String(i), icon: one.icon, word: one.name, isOn: one.on })) });
};

/** Of a tile with a name of its own, a light, or the kind. */
const lampName = (t: LiveDraw, example: string): string => (t.sample ? t.own ?? example : t.name);

// ── a shelf in its real colors ───────────────────────────────────────────

const STRIP: readonly Lamp[] = [28, 350, 318, 275, 235, 200].map((hue, i) => colored(`Shelf ${i + 1}`, 85, hue, 92, 60));

/** From left to right: as picked, else by name with the numbers in order. */
function stripOf(t: LiveDraw): Crowd {
  if (t.sample) return crowdOf(STRIP);
  const all = bulbsOf(t, true);
  const rest = !t.picked("lights") && all.length > 1 && all[0] === t.entity && isMain(all[0]!) ? all.slice(1) : all;
  return crowdOf(rest.map((one) => readLamp(one, friendly(one))));
}
/** "Shelf 1" is the first part of the shelf. */
const stripName = (t: LiveDraw, s: Crowd): string => (t.own === undefined && !t.sample && t.entity !== undefined ? t.deviceOf(t.entity) : undefined) ?? (t.own === undefined && s.lamps.length > 1 ? lampName(t, "Bookshelf").replace(/\s+\d+$/, "") : lampName(t, "Bookshelf"));
const stripValue = (s: Crowd): string => (s.here === 0 ? s.word : s.on === 0 ? "Off" : `${s.mean}%`);

export const shelfstrip: LiveStill = (t) => {
  const { watch: w, w: W, h: H } = t.box;
  const s = stripOf(t);
  const [id, on, v] = [artId("shelf"), s.on > 0, s.mean / 100];
  const n = Math.max(1, s.lamps.length);
  const sh = H - (w ? 28 : 38);
  const z = sh / 82;
  // Only drawing: books, a vase with a branch, a frame, more books.
  const shades = ["#1a1a22", "#22212b", "#16161d", "#1f1e27"];
  const wide = w ? 0.8 : 1.15;
  const books = (from: number, all: readonly (readonly [number, number])[], first: number) => {
    let [x, drawn] = [from, ""];
    all.forEach(([thick, high], i) => {
      const bw = thick * wide * Math.min(1, W / (w ? 190 : 340));
      drawn += `<rect x="${R(x)}" y="${R(sh - high * z)}" width="${R(bw)}" height="${R(high * z)}" rx="1.5" fill="${shades[(i + first) % 4]}"/><path d="M${R(x + bw * 0.2)} ${R(sh - high * z + 6 * z)}h${R(bw * 0.6)}M${R(x + bw * 0.2)} ${R(sh - 8 * z)}h${R(bw * 0.6)}" stroke="#ffffff${i % 2 ? "26" : "14"}" stroke-width="1.2"/>`;
      x += bw + 1;
    });
    return { drawn, x };
  };
  const left = books(W * 0.05, [[9, 52], [7, 46], [12, 58], [8, 50], [10, 42]], 0);
  const px = W * 0.44;
  const branch = ([[-1, -4, -14, -20, -62], [1, 4, 12, 17, -66], [0, 1, -1, 3, -72]] as const).map(([x0, x1, x2, x3, h]) => {
    const curve = (a: number, b: number, c: number, d: number, f: number) => a * (1 - f) ** 3 + 3 * b * f * (1 - f) ** 2 + 3 * c * f * f * (1 - f) + d * f ** 3;
    const on = (f: number) => [px + curve(x0, x1, x2, x3, f) * z, sh + curve(-30, -44, -52, h, f) * z] as const;
    let drawn = `<path d="M${on(0).map(R).join(" ")}C${R(px + x1 * z)} ${R(sh - 44 * z)} ${R(px + x2 * z)} ${R(sh - 52 * z)} ${on(1).map(R).join(" ")}" fill="none" stroke="#17171e" stroke-width="${R(1.5 * z)}"/>`;
    for (const f of [0.3, 0.48, 0.64, 0.8, 0.93]) {
      const [[a, b], [c, d]] = [on(f), on(f + 0.05)];
      for (const e of [-1, 1]) drawn += `<path transform="translate(${R(a)} ${R(b)}) rotate(${R((Math.atan2(d - b, c - a) * 180) / Math.PI + e * 48)})" d="M0 0C${R(2.5 * z)} ${R(-3.2 * z)} ${R(7 * z)} ${R(-2.8 * z)} ${R(9.5 * z)} 0C${R(7 * z)} ${R(2.8 * z)} ${R(2.5 * z)} ${R(3.2 * z)} 0 0Z" fill="#17171e"/>`;
    }
    return drawn;
  }).join("");
  const vase = `<path d="M${R(px - 9 * z)} ${R(sh)}c${R(-7 * z)} ${R(-9 * z)} ${R(-6 * z)} ${R(-20 * z)} ${R(3 * z)} ${R(-25 * z)}v${R(-6 * z)}h${R(12 * z)}v${R(6 * z)}c${R(9 * z)} ${R(5 * z)} ${R(10 * z)} ${R(16 * z)} ${R(3 * z)} ${R(25 * z)}z" fill="#17171e"/>`;
  const fx = W * 0.63;
  // In a narrow tile the frame would stand behind the books.
  const frame = fx + 34 * z > W * 0.79 ? "" : `<rect x="${R(fx)}" y="${R(sh - 44 * z)}" width="${R(34 * z)}" height="${R(44 * z)}" rx="2" fill="#15151b"/><rect x="${R(fx + 4 * z)}" y="${R(sh - 40 * z)}" width="${R(26 * z)}" height="${R(36 * z)}" fill="#24232d"/><path d="M${R(fx + 4 * z)} ${R(sh - 14 * z)}l${R(9 * z)} ${R(-11 * z)} ${R(7 * z)} ${R(7 * z)} ${R(4 * z)} ${R(-4 * z)} ${R(6 * z)} ${R(8 * z)}v${R(10 * z)}h${R(-26 * z)}z" fill="#17171e"/>`;
  const o = `${left.drawn}<g transform="translate(${R(left.x + 3)} ${R(sh)}) rotate(-13)"><rect y="${R(-47 * z)}" width="${w ? 7 : 10}" height="${R(47 * z)}" rx="1.5" fill="#1d1c25"/></g>${vase}${branch}${frame}${books(W * 0.8, [[13, 40], [8, 54], [9, 48], [11, 36]], 1).drawn}`;
  const stops = s.lamps.map((l, i) => `<stop offset="${((i + 0.5) / n).toFixed(3)}" stop-color="${l.on ? colorOf(l) : "#000"}" stop-opacity="${R(l.on ? 0.35 + 0.65 * amt(l) : 0)}"/>`).join("");
  const signs = s.here === 0 ? [] : s.lamps.map((l, i) => (l.gone ? warnAt(t, (W * (i + 0.5)) / n, w ? 10 : 14, w ? 10 : 12) : nothing));
  return { cls: s.cls, body: html`${picture(t.box, `<defs><linearGradient id="${id}c">${stops}</linearGradient><linearGradient id="${id}v" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".12"/><stop offset=".55" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff"/>
</linearGradient><linearGradient id="${id}u" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${R(sh)}" fill="url(#${id}v)"/><rect y="${R(sh)}" width="${W}" height="${R(H-sh)}" fill="url(#${id}u)"/></mask></defs>
<rect width="${W}" height="${R(sh)}" fill="${on?'#1b1b22':'#32333e'}"/><g mask="url(#${id}m)"><rect width="${W}" height="${H}" fill="url(#${id}c)"/></g>${o}<rect y="${R(sh)}" width="${W}" height="${w?4:6}" fill="#0c0c10"/>
<rect y="${R(sh-1.5)}" width="${W}" height="${w?2:3}" fill="#34343c"/><rect y="${R(sh-1.5)}" width="${W}" height="${w?2:3}" fill="url(#${id}c)"/><rect y="${R(sh-.8)}" width="${W}" height="1.2" fill="#fff" opacity="${R(on?.2+.6*v:0)}"/>`)}${signs}${foot(t, stripName(t, s), stripValue(s), w ? "" : "padding-bottom:9px")}` };
};

export const MANY_PLAIN = { lampdots: dotsPlain };

export const MANY_STYLES = `
.k-lampdots .pad.r{padding:0 6px 0 15px;gap:4px}.wx .k-lampdots .pad.r{padding:0 2px 0 11px}.k-lampdots .ds{display:flex;height:100%;flex:none}.k-lampdots .ds div{display:grid;place-items:center;height:100%}.k-lampdots .ds i,.k-lampdots .ds span{grid-area:1/1}.k-lampdots .ds i{display:block;border-radius:50%;background:#ffffff40}.k-lampdots .ds i.g{opacity:.5}.k-lampdots .ds span{color:#ffcf5c}
.root .k-shelfstrip{background:#0e0e12}`;
