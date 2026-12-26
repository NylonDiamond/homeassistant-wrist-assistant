// The stills of a TV as a cinema front, a tube TV and a film leader (13A to
// 13C), and of a sleep circle, a full house and a sound bar (13I, 13K, 13M).

import { type SVGTemplateResult, html, nothing, svg } from "lit";
import { firstFit, line, wholeWords } from "../fit.js";
import { type LiveDraw, type LiveStill, artId, clamp, isGone, numberOf } from "../kit.js";
import { marksOf } from "../switch-parts.js";
import { textOf } from "../words.js";
import {
  LIVE_SAMPLE, type Channel, type ChannelNow, type Tv, can, channelNow, channelsIn, drawing, endWords, f1, foot, isSmall, isTv, leftOf, lg, mins, pictureAt, raw, rg, rnd, said, shareOf, sizeIn, tvIn, tvSample,
} from "./screens-kit.js";

const stateCls = (s: Tv): string => (s.gone ? "gone" : "");

// ── a cinema front: the letters spell what plays ─────────────────────────

/** How wide the capitals of a condensed bold face are, by their size. */
const WIDE: Readonly<Record<string, number>> = {
  A: .54, B: .54, C: .51, D: .59, E: .45, F: .43, G: .56, H: .61, I: .29, J: .45, K: .57, L: .42, M: .77, N: .6, O: .61, P: .52, Q: .62, R: .54, S: .46, T: .41, U: .58, V: .55, W: .8, X: .54, Y: .49, Z: .46,
  " ": .26, ":": .3, ".": .27, ",": .27, "'": .24, "\u2019": .24, "&": .61, "!": .33, "?": .43, "-": .25, "(": .3, ")": .3, "/": .35,
};
const wideOf = (c: string): number => WIDE[c] ?? (/\d/.test(c) ? .53 : c.codePointAt(0)! > 0x2e7f ? 1 : .56);
const across = (words: string): number => [...words].reduce((sum, c) => sum + wideOf(c) + .07, -.07);

/** How far the letters are pressed together before the words change. */
const PRESSED = .6;
/** The words that go on the board, and their size: smaller where they must be,
 * down to 55%, then without the last ones, and three dots. */
export function boardWords(words: string, size: number, room: number): { text: string; size: number } {
  const parts = words.toUpperCase().split(/\s+/).filter((one) => one !== "");
  let text = parts.join(" ");
  const fits = () => room / PRESSED / Math.max(.1, across(text));
  while (parts.length > 1 && fits() < size * .55) {
    parts.pop();
    text = `${parts.join(" ").replace(/[\s,.:;(&-]+$/, "")}...`;
  }
  return { text, size: clamp(fits(), size * .55, size) };
}

/** Each letter on a card of its own, a little crooked, always the same way. */
function board(words: string, most: number, x0: number, x1: number, y: number, color: string, weight: number, paper: number): SVGTemplateResult {
  const { text, size } = boardWords(words, most, x1 - x0);
  const k = Math.min(1, (x1 - x0) / Math.max(1, across(text) * size));
  const g = size * .07;
  let x = (x0 + x1 - across(text) * size * k) / 2;
  const cards = [...text].map((c, i) => {
    const w = wideOf(c) * size;
    const at = `translate(${f1(x)} ${f1(y + (rnd(i + text.length) - .5) * size * .05)}) rotate(${f1((rnd(i * 3 + 7) - .5) * 2)}) scale(${k.toFixed(3)} 1)`;
    x += (w + g) * k;
    return { c, w, at };
  }).filter((one) => one.c !== " ");
  // `textLength` holds a letter to its card whatever font the browser has.
  return svg`${raw(cards.map(({ w, at }) => `<path transform="${at}" d="M${f1(-g / 2)} ${f1(-size * .84)}h${f1(w + g)}v${f1(size * .96)}h${f1(-w - g)}z" fill="#fff" fill-opacity="${paper}" stroke="#6b5a3a" stroke-width=".6" stroke-opacity=".28"/>`).join(""))}
    ${cards.map(({ c, w, at }) => svg`<text class="ltr" transform=${at} font-size=${f1(size)} font-weight=${weight} textLength=${f1(w)} lengthAdjust="spacingAndGlyphs" fill=${color}>${c}</text>`)}`;
}

/** The bulbs round the edge, clockwise from the top left. */
function bulbs(W: number, H: number, m: number, gap: number, r: number): (readonly [number, number])[] {
  const [A, B, q] = [W - 2 * m - 2 * r, H - 2 * m - 2 * r, (Math.PI * r) / 2];
  const all = 2 * (A + B) + 4 * q;
  const count = Math.round(all / gap);
  const arc = (cx: number, cy: number, from: number, k: number) => {
    const a = from + (k / q) * (Math.PI / 2);
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const;
  };
  return Array.from({ length: count }, (_, i) => {
    let d = (i * all) / count;
    if (d < A) return [m + r + d, m] as const;
    if ((d -= A) < q) return arc(W - m - r, m + r, -Math.PI / 2, d);
    if ((d -= q) < B) return [W - m, m + r + d] as const;
    if ((d -= B) < q) return arc(W - m - r, H - m - r, 0, d);
    if ((d -= q) < A) return [W - m - r - d, H - m] as const;
    if ((d -= A) < q) return arc(m + r, H - m - r, Math.PI / 2, d);
    if ((d -= q) < B) return [m, H - m - r - d] as const;
    return arc(m + r, m + r, Math.PI, d - B);
  });
}

/** Its three lines: over the title, the title, under it. */
export function filmLines(t: LiveDraw, s: Tv): readonly [string, string, string] {
  if (s.gone) return ["", "Offline", ""];
  if (s.phase === "off") return ["Tonight", "Nothing on", "Tap to start"];
  const left = s.length === undefined || s.at === undefined ? undefined : s.length - s.at;
  const lead = s.phase === "paused" ? "Paused" : s.phase === "idle" ? "On now" : left === undefined ? "Live now" : s.music ? "Now playing" : "Now showing";
  return [lead, s.title || t.name, left !== undefined ? `Ends ${endWords(t, left)}` : t.entity?.state === "idle" ? "Nothing playing" : "No end time"];
}

export const marquee: LiveStill = (t) => {
  const b = t.box;
  const { watch: w, w: W, h: H } = b;
  const s = tvIn(t, tvSample());
  const id = artId("mq");
  const [m, p] = w ? [8, 15] : [10, 20];
  const all = bulbs(W, H, m, w ? 12.4 : 14.6, w ? 9 : 13);
  const lit = !s.on || s.phase === "idle" ? 0 : Math.round(all.length * (shareOf(s) ?? 1));
  const ph = H - 2 * p;
  const [lead, title, end] = filmLines(t, s);
  const [a, z] = [p + (w ? 5 : 9), W - p - (w ? 5 : 9)];
  // Two lines where the first would touch the title. The letters are as large
  // as the board lets them be.
  const three = !w && H >= 140 && lead !== "";
  const k = three ? clamp(ph / 113, .8, 1.3) : clamp(ph / (w ? 64 : 78), .6, 1.25);
  const rows: readonly (readonly [string, number, number, boolean])[] = three
    ? [[lead, .24, 20 * k, false], [title, .7, 58 * k, true], [end, .935, 21 * k, false]]
    : end === "" ? [[title, .72, (w ? 41 : 48) * k, true]] : [[title, .62, (w ? 41 : 48) * k, true], [end, .93, (w ? 18 : 20) * k, false]];
  const ink = s.on ? "#1b1613" : "#2a2622";
  const red = s.on ? "#b3261c" : "#4d3a34";
  return {
    cls: stateCls(s), vars: "--c:#c99a4e",
    body: drawing(b, raw(`<defs>${lg(`${id}p`, [0, "#fffdf4"], [.5, "#fdf1d3"], [1, "#f0d9a6"])}${rg(`${id}b`, "", [0, "#fffbe6"], [.45, "#ffe08a"], [1, "#e8992f"])}${rg(`${id}g`, "", [0, "#ffcf66", .75], [1, "#ffb84a", 0])}${rg(`${id}q`, 'cx=".35" cy=".3"', [0, "#a98c7c"], [1, "#4a2620"])}</defs>
${all.slice(0, lit).map(([x, y]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${w ? 6.5 : 8.5}" fill="url(#${id}g)"/>`).join("")}${all.map(([x, y], i) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${w ? 2.7 : 3.6}" fill="url(#${id}${i < lit ? "b" : "q"})"/>`).join("")}
<rect x="${p - 2}" y="${p - 2}" width="${f1(W - 2 * p + 4)}" height="${f1(ph + 4)}" rx="6" fill="#1a0b0a"/><rect x="${p}" y="${p}" width="${f1(W - 2 * p)}" height="${f1(ph)}" rx="4" fill="${s.on ? `url(#${id}p)` : "#8d8474"}"/>
${rows.map(([, y, size]) => `<path d="M${p} ${f1(p + ph * y + size * .13)}h${f1(W - 2 * p)}" stroke="#8a7347" stroke-width="1.4" opacity=".55"/><path d="M${p} ${f1(p + ph * y + size * .13 + 1.4)}h${f1(W - 2 * p)}" stroke="#fff" stroke-width=".8" opacity=".5"/>`).join("")}`),
    ...rows.map(([words, y, size, main], i) => board(words, size, a, z, p + ph * y, three && i === 0 ? red : ink, main ? 700 : 600, s.on ? .3 : .07))),
  };
};

// ── the tube TV ──────────────────────────────────────────────────────────

const CHANNELS: Channel[] = [{ name: "News", number: 2 }, { name: "Space", number: 4 }, { name: "Films", number: 6 }, { name: "Sports", number: 9 }];

/** The channel of the TV by its own word and the person's list. */
export const channelIn = (t: LiveDraw, entity = t.entity): ChannelNow => (t.sample ? channelNow({ entity_id: "media_player.x", state: "playing", attributes: { media_channel: "9" } } as never, CHANNELS) : channelNow(entity, channelsIn(marksOf(t.option("channels"), 12))));

/** The wooden box, its screen and its two knobs. */
function tube(t: LiveDraw, s: Tv, number: number | undefined, turn: number, x: number, y: number, w: number, h: number, sm: boolean) {
  const id = artId("tb");
  const pw = sm ? 0 : w * .27;
  const [sx, sy, sw, sh] = [x + 7, y + 7, w - 14 - pw, h - 14];
  const u = Math.min(4, sw * .035);
  const glass = `M${f1(sx + u + 9)} ${f1(sy + u)}Q${f1(sx + sw / 2)} ${f1(sy - u * .6)} ${f1(sx + sw - u - 9)} ${f1(sy + u)}Q${f1(sx + sw - u)} ${f1(sy + u)} ${f1(sx + sw - u)} ${f1(sy + u + 9)}Q${f1(sx + sw + u * .6)} ${f1(sy + sh / 2)} ${f1(sx + sw - u)} ${f1(sy + sh - u - 9)}Q${f1(sx + sw - u)} ${f1(sy + sh - u)} ${f1(sx + sw - u - 9)} ${f1(sy + sh - u)}Q${f1(sx + sw / 2)} ${f1(sy + sh + u * .6)} ${f1(sx + u + 9)} ${f1(sy + sh - u)}Q${f1(sx + u)} ${f1(sy + sh - u)} ${f1(sx + u)} ${f1(sy + sh - u - 9)}Q${f1(sx - u * .6)} ${f1(sy + sh / 2)} ${f1(sx + u)} ${f1(sy + u + 9)}Q${f1(sx + u)} ${f1(sy + u)} ${f1(sx + u + 9)} ${f1(sy + u)}z`;
  const [kx, ky, kr, k2, r2] = [x + w - pw / 2 - 3, y + h * .27, pw * .35, y + h * .6, pw * .21];
  const [an, ax, ah, leg] = [y - 1, x + w * .44, sm ? 13 : Math.min(25, y - 7), sm ? 6 : 12];
  const knob = (X: number, Y: number, r: number, a: number) => `<circle cx="${f1(X)}" cy="${f1(Y + 1.6)}" r="${f1(r + .6)}" fill="#000" opacity=".5"/><circle cx="${f1(X)}" cy="${f1(Y)}" r="${f1(r)}" fill="url(#${id}k)"/><circle cx="${f1(X)}" cy="${f1(Y)}" r="${f1(r * .7)}" fill="url(#${id}l)"/><g transform="rotate(${f1(a)} ${f1(X)} ${f1(Y)})"><rect x="${f1(X - r * .13)}" y="${f1(Y - r * .96)}" width="${f1(r * .26)}" height="${f1(r * 1.92)}" rx="1.4" fill="#f5efe2"/><rect x="${f1(X - r * .13)}" y="${f1(Y - r * .96)}" width="${f1(r * .26)}" height="${f1(r * .5)}" rx="1" fill="#d8482f"/></g>`;
  const over = `<rect x="${f1(sx)}" y="${f1(sy)}" width="${f1(sw)}" height="${f1(sh)}"`;
  return svg`${raw(`<defs>${lg(`${id}w`, [0, "#b0743f"], [.12, "#93592c"], [.8, "#6b3b1c"], [1, "#482410"])}${lg(`${id}m`, [0, "#d9d2c2"], [1, "#978d79"])}${lg(`${id}k`, [0, "#fffdf6"], [.5, "#a39c8d"], [1, "#5c564a"])}${lg(`${id}l`, [0, "#4b463d"], [1, "#1d1a16"])}${rg(`${id}v`, 'cx=".5" cy=".46" r=".72"', [.55, "#000", 0], [1, "#000", .62])}${rg(`${id}o`, 'cx=".42" cy=".36" r=".8"', [0, "#53605a"], [.6, "#232a28"], [1, "#0c0f0e"])}<clipPath id="${id}c"><path d="${glass}"/></clipPath><pattern id="${id}s" width="4" height="2.6" patternUnits="userSpaceOnUse"><path d="M0 0h4v1.1H0z" fill="#000" opacity=".2"/></pattern></defs>
<g stroke="#c9c4b8" stroke-width="${sm ? 1.4 : 2}" stroke-linecap="round"><path d="M${f1(ax)} ${f1(an)}L${f1(ax - w * .2)} ${f1(an - ah)}M${f1(ax + 3)} ${f1(an)}L${f1(ax + w * .25)} ${f1(an - ah * .86)}"/></g><g fill="#efeadf"><circle cx="${f1(ax - w * .2)}" cy="${f1(an - ah)}" r="${sm ? 1.8 : 2.7}"/><circle cx="${f1(ax + w * .25)}" cy="${f1(an - ah * .86)}" r="${sm ? 1.8 : 2.7}"/></g><path d="M${f1(ax - w * .075)} ${f1(y + 1)}q${f1(w * .085)} ${sm ? -7 : -11} ${f1(w * .17)} 0z" fill="#2b2119"/>
<g fill="#3a2010"><path d="M${f1(x + w * .13)} ${f1(y + h - 1)}h9l-5 ${leg}h-3.4zM${f1(x + w * .87)} ${f1(y + h - 1)}h-9l5 ${leg}h3.4z"/></g>
<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${sm ? 9 : 13}" fill="url(#${id}w)"/><g stroke="#3d1f0d" stroke-width=".7" fill="none" opacity=".35">${[.03, .055, .955, .98].map((q, i) => `<path d="M${f1(x + 9)} ${f1(y + h * q)}q${f1(w * .3)} ${i % 2 ? 1.6 : -1.2} ${f1(w * .5)} 0t${f1(w * .4)} 0"/>`).join("")}</g><rect x="${f1(x + .6)}" y="${f1(y + .6)}" width="${f1(w - 1.2)}" height="${f1(h - 1.2)}" rx="${sm ? 8.5 : 12.5}" fill="none" stroke="#e9b77c" stroke-opacity=".45"/>
<rect x="${f1(sx - 2.5)}" y="${f1(sy - 2.5)}" width="${f1(sw + 5)}" height="${f1(sh + 5)}" rx="${sm ? 8 : 12}" fill="#17110c"/>`)}
<g clip-path=${`url(#${id}c)`}>${s.on
    ? svg`${pictureAt(t, s, sx, sy, sw, sh)}${raw(`${over} fill="url(#${id}s)"/>${over} fill="url(#${id}v)"/>${number === undefined ? "" : `<text x="${f1(sx + sw - (w < 110 ? 7 : 11))}" y="${f1(sy + (w < 110 ? 16 : 25))}" text-anchor="end" font-size="${w < 110 ? 13 : 19}" font-weight="700" fill="#8dff9a" stroke="#04230a" stroke-width="2.4" paint-order="stroke">${number}</text>`}`)}`
    : raw(`${over} fill="url(#${id}o)"/>`)}${raw(`<path d="M${f1(sx + sw * .09)} ${f1(sy + sh * .34)}Q${f1(sx + sw * .12)} ${f1(sy + sh * .1)} ${f1(sx + sw * .46)} ${f1(sy + sh * .085)}Q${f1(sx + sw * .2)} ${f1(sy + sh * .17)} ${f1(sx + sw * .09)} ${f1(sy + sh * .34)}z" fill="#fff" opacity=".38"/>`)}</g>
${sm ? "" : raw(`<rect x="${f1(x + w - pw - 1)}" y="${f1(sy - 1.5)}" width="${f1(pw - 5)}" height="${f1(sh + 3)}" rx="7" fill="url(#${id}m)"/>${Array.from({ length: 12 }, (_, i) => {
      const a = (i * 30 * Math.PI) / 180;
      return `<path d="M${f1(kx + Math.sin(a) * (kr + 2))} ${f1(ky - Math.cos(a) * (kr + 2))}L${f1(kx + Math.sin(a) * (kr + 4))} ${f1(ky - Math.cos(a) * (kr + 4))}" stroke="#4a4234" stroke-width="1"/>`;
    }).join("")}${knob(kx, ky, kr, turn)}${knob(kx, k2, r2, -135 + (s.on && !s.muted ? s.volume ?? 0 : 0) * 2.7)}<g stroke="#3f382c" stroke-width="1.6" stroke-linecap="round" opacity=".8">${[0, 1, 2, 3].map((i) => `<path d="M${f1(kx - pw * .29)} ${f1(y + h * .77 + i * (h * .045))}h${f1(pw * .58)}"/>`).join("")}</g>`)}`;
}

export const tubetv: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = tvIn(t, LIVE_SAMPLE);
  const at = channelIn(t);
  const sm = isSmall(b);
  const wide = b.w > (w ? 150 : 250);
  const m = sm ? 8 : w ? 6 : 12;
  const top = sm ? 19 : w ? 23 : 33;
  const leg = sm ? 6 : w ? 7 : 10;
  const high = (lab: number) => b.h - lab - top - leg - (sm ? 5 : 0);
  // The words go before the TV is squashed.
  const full = sm ? 0 : w ? 25 : 50;
  const lab = !wide && (b.w - 2 * m) / Math.max(1, high(full)) > 1.65 ? 0 : full;
  const h = high(lab);
  const W = Math.min(b.w - 2 * m, h * 1.5);
  const x = (b.w - W) / 2;
  const sources = Array.isArray(t.entity?.attributes?.source_list) ? t.entity.attributes.source_list : [];
  const input = sources.indexOf(textOf(t.entity, "source"));
  const turn = t.sample ? 240 : at.list.length > 0 ? ((at.place ?? 0) / at.list.length) * 360 : input >= 0 ? (input / sources.length) * 360 : 0;
  const word = at.name ?? (at.number === undefined ? s.title : "");
  const state = s.gone ? "Offline" : !s.on ? "Off" : at.number === undefined ? word || "On" : w ? word || `Channel ${at.number}` : `Channel ${at.number}${word === "" ? "" : `, ${word}`}`;
  const px = b.w - (w ? 18 : 28);
  return {
    cls: stateCls(s), vars: "--c:#93592c",
    body: html`${drawing(b, raw(`<ellipse cx="${f1(b.w / 2)}" cy="${f1(top + h + leg + 1)}" rx="${f1(W * .46)}" ry="3.4" fill="#000" opacity=".4"/>`), tube(t, s, at.number, turn, x, top, W, h, sm))}${lab === 0 ? nothing : html`<div class="pad" style=${`padding:${w ? "8px 9px" : "11px 14px"}`}><div class="end">${w ? line("nm ink", state, px, 13, "text-align:center") : html`${line("nm ink", t.name, px, 14.5)}${line("sub ink", state, px, 12.5, "color:#ffffffd0")}`}</div></div>`}`,
  };
};

// ── the film leader ──────────────────────────────────────────────────────

const wedge = (x: number, y: number, r: number, a: number): string => (a >= 359.9
  ? `M${f1(x - r)} ${f1(y)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0z`
  : `M${f1(x)} ${f1(y)}V${f1(y - r)}A${f1(r)} ${f1(r)} 0 ${a > 180 ? 1 : 0} 1 ${f1(x + Math.sin((a * Math.PI) / 180) * r)} ${f1(y - Math.cos((a * Math.PI) / 180) * r)}z`);

export const filmleader: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = tvIn(t, tvSample());
  const sm = isSmall(b);
  const lab = sm ? 0 : w ? 25 : 43;
  const wide = b.w > (w ? 150 : 250);
  const under = wide ? 0 : lab;
  const ax = wide ? b.w * .7 : b.w / 2;
  const ay = (b.h - under) / 2 + (sm || wide ? 0 : 2);
  const r = Math.min(b.w / 2, (b.h - under) / 2) - (sm || w ? 5 : 8);
  const left = leftOf(s);
  const on = s.on;
  const ring = s.gone ? "?" : !on ? "Off" : left !== undefined ? String(left) : s.phase === "idle" ? wholeWords(s.app || "On", r * 1.4, r * .3) : "Live";
  const fs = left === undefined ? sizeIn(ring, r * 1.45, r * (on ? .56 : .48)) : r * (left > 999 ? .62 : left > 99 ? .8 : 1.14);
  const c = on ? "#1d1a15" : "#d8d1c2";
  const paper = on ? "#b9b1a0" : "#33312b";
  const a = (shareOf(s) ?? 0) * 360;
  const has = on && left !== undefined;
  const id = artId("ld");
  const [sin, cos] = [Math.sin((a * Math.PI) / 180), Math.cos((a * Math.PI) / 180)];
  const under1 = left === 1 ? "minute left" : "minutes left";
  const words = s.gone ? "Offline" : !on ? "Tap to start" : left === undefined ? (s.phase === "paused" ? "Paused" : s.phase === "idle" ? (t.entity?.state === "idle" && !w ? "Nothing playing" : "On") : "No end time") : s.phase === "paused" ? (w ? "Paused" : `Paused, ${under1}`) : under1.replace("m", "M");
  // On the wide one the words stop before the ring.
  const px = (wide ? ax - r : b.w) - (w ? 18 : 28) + (wide ? 6 : 0);
  return {
    cls: `${on ? "on" : ""}${s.gone ? " gone" : ""}`, vars: "--c:#c3bbaa",
    body: html`${drawing(b, raw(`<defs>${lg(id, [0, paper, 0], [.22, paper, 1], [1, paper, 1])}</defs>${has ? `<path d="${wedge(ax, ay, Math.max(300, b.w), a)}" fill="#1d1a15" opacity=".2"/>` : ""}<g stroke="${c}" stroke-width="${sm ? 1 : 1.4}" opacity=".7" fill="none"><path d="M0 ${f1(ay)}H${f1(b.w)}M${f1(ax)} 0V${f1(b.h)}"/></g><circle cx="${f1(ax)}" cy="${f1(ay)}" r="${f1(r * .84)}" fill="${on ? "#ded8ca" : "#3f3d37"}"/>${has ? `<path d="${wedge(ax, ay, r * .84, a)}" fill="#1d1a15" opacity=".3"/>` : ""}<g stroke="${c}" fill="none" stroke-width="${sm ? 1.6 : 2.2}"><circle cx="${f1(ax)}" cy="${f1(ay)}" r="${f1(r)}"/><circle cx="${f1(ax)}" cy="${f1(ay)}" r="${f1(r * .84)}"/></g>${has ? `<path d="M${f1(ax + sin * r * .7)} ${f1(ay - cos * r * .7)}L${f1(ax + sin * r)} ${f1(ay - cos * r)}" stroke="${c}" stroke-width="${sm ? 1.6 : 2.4}"/>` : ""}${sm || wide ? "" : `<rect y="${f1(b.h - lab - (w ? 3 : 5))}" width="${f1(b.w)}" height="${lab + 6}" fill="url(#${id})"/>`}`),
      svg`<text x=${f1(ax)} y=${f1(ay + fs * .365)} text-anchor="middle" font-size=${f1(fs)} font-weight=${on ? 700 : 600} letter-spacing=${f1(left === undefined ? 0 : -fs * .045)} fill=${on ? "#171410" : "#efe9dc"} stroke=${on ? "#e0dacc" : "#3f3d37"} stroke-width=${sm ? 2 : 3.4} paint-order="stroke">${ring}</text>`,
      raw(`<g opacity="${s.phase === "playing" ? .5 : .35}"><path d="M${f1(b.w * .23)} 0v${f1(b.h - lab - (lab ? 8 : 0))}M${f1(b.w * .81)} 0v${f1(b.h * .6)}" stroke="#fff" stroke-width=".8" opacity=".7"/><path d="M${f1(b.w * .16)} ${f1(b.h * .2)}q3 2 1 5M${f1(b.w * .88)} ${f1(b.h * .68)}q-4 1-3 4" stroke="#1d1a15" stroke-width=".9" fill="none"/></g>`))}${sm ? nothing : html`<div class="pad" style=${`padding:${w ? "8px 9px" : "11px 14px"}`}><div class="end">${w ? line("nm", words, px, 13, wide ? "" : "text-align:center") : html`${line("nm", on ? s.title || t.name : t.name, px, 14.5)}${line("sub", words, px, 12.5)}`}</div></div>`}`,
  };
};

// ── the sleep circle ─────────────────────────────────────────────────────

/** The spot of each drawn scene the circle closes on. */
const SPOTS = [[205, 96], [231, 84], [181, 120], [190, 78], [158, 92], [194, 84]] as const;

export const sleepcircle: LiveStill = (t) => {
  const b = t.box;
  const { watch: w, w: W, h: H } = b;
  const s = tvIn(t, tvSample({ scene: 1 }));
  const sm = isSmall(b);
  const lab = sm ? 0 : w ? 20 : 30;
  const option = t.option("minutes");
  // The timer itself runs in Home Assistant, and a still does not hear of it:
  // it shows what a tap starts, and says so.
  const m = typeof option === "number" ? option : 45;
  const ax = W / 2;
  const ay = sm ? H / 2 : (H - lab) / 2 + 2;
  const most = Math.min(W / 2, ay) + (sm ? 2 : 6);
  const r = !s.on ? 0 : 7 + (most - 7) * (m / 120) ** .72;
  const id = artId("ir");
  const C = ["#07080f", "#0f1226", "#181d3e", "#242b5c", "#333d80"];
  const fx = SPOTS[s.scene ?? 0]!;
  const k = Math.max((W / 2 + 2) / Math.min(fx[0], 320 - fx[0]), ay / fx[1], (H - ay + 2) / (180 - fx[1]));
  const tall = 2 * Math.max(ay, H - ay);
  // A picture of the home closes on its middle, cropped to what the circle shows.
  const shown = s.scene === undefined ? pictureAt(t, s, ax - Math.max(W, most * 2) / 2, ay - tall / 2, Math.max(W, most * 2), tall, r * 1.05) : pictureAt(t, s, ax - fx[0] * k, ay - fx[1] * k, 320 * k, 180 * k);
  const time = mins(m);
  const name = isTv(t.entity) || t.sample ? "TV" : t.name;
  const state = s.gone ? "Offline" : "Off";
  const px = W - (w ? 18 : 28);
  const words = sm ? html`<div class="nm ink" style="position:absolute;left:4px;right:4px;bottom:8px;text-align:center">${s.on ? time : state}</div>`
    : html`<div class="pad" style=${`padding:${w ? "8px 9px" : "11px 14px"}`}>${w
      ? line("end sub ink", s.on ? firstFit(px + 8, 10.5, t.sample ? `Off in ${time}` : `Tap for ${time}`, time) : state, px + 8, 11.5, "margin-left:-4px;margin-right:-4px;color:#fff;text-align:center")
      : html`<div class="end row" style="justify-content:space-between">${line("nm ink", !s.on ? t.name : t.sample ? `${name} off in` : "A tap starts", px - 62, 14.5)}<div class="nm ink" style="flex:none">${s.on ? time : state}</div></div>`}</div>`;
  return {
    cls: `${s.on ? "on" : ""}${s.gone ? " gone" : ""}`, vars: "--c:#7a8cff",
    body: html`${drawing(b, raw(`<defs><mask id="${id}" maskUnits="userSpaceOnUse" x="-9" y="-9" width="${f1(W + 18)}" height="${f1(H + 18)}"><rect x="-9" y="-9" width="${f1(W + 18)}" height="${f1(H + 18)}" fill="#fff"/><circle cx="${f1(ax)}" cy="${f1(ay)}" r="${f1(r)}" fill="#000"/></mask></defs>`), s.on ? shown : "",
      raw(`<g mask="url(#${id})"><rect x="-9" y="-9" width="${f1(W + 18)}" height="${f1(H + 18)}" fill="${C[0]}"/>${[4, 3, 2, 1].map((i) => `<circle cx="${f1(ax)}" cy="${f1(ay)}" r="${f1(r + i * (sm ? 6 : w ? 7 : 11))}" fill="${C[5 - i]}"/>`).join("")}</g><circle cx="${f1(ax)}" cy="${f1(ay)}" r="${f1(Math.max(2, r))}" fill="${s.on ? "none" : "#05060c"}" stroke="#fff" stroke-opacity=".28" stroke-width="1.2"/>`))}${foot(sm ? 36 : w ? 44 : 66, sm ? "#05060cd0 60%" : "#05060cd8 62%")}${words}`,
  };
};

// ── a full house: the louder, the more seats are taken ───────────────────

export const cinemaseats: LiveStill = (t) => {
  const b = t.box;
  const { watch: w, w: W, h: H } = b;
  const s = tvIn(t, LIVE_SAMPLE);
  const sm = isSmall(b);
  const id = artId("st");
  const lit = s.on && !s.muted;
  const v = lit ? s.volume ?? 0 : 0;
  const R = sm || w ? 4 : 5;
  const N = W > (w ? 150 : 250) ? (w ? 12 : 15) : sm ? 6 : 8;
  const n = v > 0 ? Math.max(1, Math.round((v / 100) * R * N)) : 0;
  const sy = sm || w ? 7 : 11;
  const high = sm ? 23 : w ? 28 : 47;
  const across1 = sm ? W * .68 : Math.min(W * .62, w ? 110 : 150);
  const top = sy + high + (sm || w ? 6 : 9);
  const bot = H + (sm || w ? 3 : 4);
  const mid = W / 2;
  // The rows behind are smaller. On a high tile they stand no further apart
  // than their own height, so no hole is seen between them.
  const size = Array.from({ length: R }, (_, r) => (W * (.99 - (.3 * r) / (R - 1))) / N);
  const gap = Math.min(1.15, (bot - top - size[R - 1]! * .98) / size.slice(1).reduce((sum, one) => sum + one, 0));
  let y = bot;
  let k = 0;
  const rows: string[] = [];
  for (let r = 0; r < R; r++) {
    const sw = size[r]!;
    if (r > 0) y -= gap * sw;
    let row = "";
    for (let i = 0; i < N; i++) {
      const on = k++ < n;
      row += `<g transform="translate(${f1(mid - (sw * N) / 2 + i * sw + sw * .06)} ${f1(y - sw * .98)}) scale(${((sw * .88) / 20).toFixed(3)})"><path d="M3 22V6Q3 0 10 0t7 6v16z" fill="url(#${id}${on ? "a" : "b"})"/><path d="M4.500 6Q5 1.600 10 1.500t5.500 4.500" fill="none" stroke="#fff" stroke-width="1" opacity="${on ? .4 : .12}"/><path d="M0 12.500q0-2.500 2-2.500t2 2.500V22H0zM16 12.500q0-2.500 2-2.500t2 2.500V22h-4z" fill="${on ? "#6d1118" : "#26262c"}"/></g>`;
    }
    rows.unshift(row);
  }
  const ink = lit ? "#1b1613" : "#f3eee4";
  const value = s.gone ? "Offline" : !s.on ? "Off" : s.muted ? "Muted" : s.volume === undefined ? "On" : `${v}%`;
  const room = across1 - (sm ? 10 : 16);
  return {
    cls: stateCls(s), vars: "--c:#bf2a2c",
    body: drawing(b, raw(`<defs>${lg(`${id}a`, [0, "#ee5148"], [.5, "#bf2a2c"], [1, "#74131a"])}${lg(`${id}b`, [0, "#4b4b54"], [1, "#26262c"])}${rg(`${id}g`, 'cx=".5" cy="0" r="1"', [0, "#fff1d0", s.on ? .4 : .1], [1, "#fff1d0", 0])}${lg(`${id}s`, [0, "#fffaf0"], [1, "#e6dcc4"])}</defs><rect width="${f1(W)}" height="${f1(H * .8)}" fill="url(#${id}g)"/><path d="M${f1(mid - across1 / 2)} ${sy}H${f1(mid + across1 / 2)}L${f1(mid + across1 / 2 - 4)} ${sy + high}H${f1(mid - across1 / 2 + 4)}z" fill="${lit ? `url(#${id}s)` : "#5d5a56"}"/>`),
      said(value, mid, sy + high * .5 + (sm ? 6.5 : w ? 7.5 : 3), room, sm ? (lit ? 18 : 14) : w ? 21 : 26, ink),
      sm || w ? "" : said(t.name, mid, sy + high - 6, room, 12, ink, { opacity: .75, least: 9 }), raw(rows.join(""))),
  };
};

// ── the sound bar ────────────────────────────────────────────────────────

/** Letters of 5 by 7 dots, a row each two digits. */
const DOTS: Readonly<Record<string, string>> = {
  0: "0e11131519110e", 1: "040c040404040e", 2: "0e11010204081f", 3: "1f02040201110e", 4: "02060a121f0202", 5: "1f101e0101110e", 6: "0608101e11110e", 7: "1f010204080808", 8: "0e11110e11110e", 9: "0e11110f01020c",
  M: "111b1515111111", U: "1111111111110e", T: "1f040404040404", E: "1f10101e10101f", F: "1f10101e101010", O: "0e11111111110e",
};
const dots = (words: string, x: number, y: number, p: number, color: string): string => [...words].map((c, i) => Array.from({ length: 35 }, (_, j) => {
  const [row, at] = [Math.floor(j / 5), j % 5];
  const on = (parseInt(DOTS[c]!.slice(row * 2, row * 2 + 2), 16) >> (4 - at)) & 1;
  return `<circle cx="${f1(x + (i * 6 + at) * p)}" cy="${f1(y + row * p)}" r="${f1(p * .38)}" fill="${color}" opacity="${on === 1 ? 1 : .1}"/>`;
}).join("")).join("");

/** "Movie sound", from the mode as Home Assistant has it: "MOVIE" and "movie"
 * are words, "DTS" is a name. */
export function soundMode(mode: string | undefined): string | undefined {
  const words = mode?.replace(/_/g, " ").trim() ?? "";
  if (words === "") return undefined;
  const plain = words.length > 4 || words === words.toLowerCase() ? words.toLowerCase() : words;
  const named = plain.charAt(0).toUpperCase() + plain.slice(1);
  return /sound/i.test(named) ? named : `${named} sound`;
}

export const soundbar: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = tvIn(t, tvSample());
  const can1 = (feature: number) => t.sample || can(t.entity, feature);
  const p = w ? 2.5 : 3.1;
  const text = s.gone ? "" : !s.on ? "OFF" : s.muted ? "MUTE" : s.volume === undefined ? "" : String(s.volume);
  const dw = (text.length * 6 - 1) * p + (w ? 13 : 18);
  const v = s.on && !s.muted ? s.volume ?? 0 : 0;
  const words = s.gone ? "Offline" : !s.on ? (can1(128) ? "Tap to turn on" : "Off") : s.muted ? (can1(8) ? "Tap to hear it again" : "Muted")
    : t.sample ? "Movie sound" : soundMode(textOf(t.entity, "sound_mode")) ?? (s.phase === "playing" || s.phase === "paused" ? s.title || "On" : "On");
  const icon = w ? 16 : 21;
  const px = b.w - 2 * (w ? 14 : 18) - icon - (w ? 7 : 10) * 2 - (text === "" ? 0 : dw);
  return {
    cls: `round${s.gone ? " gone" : ""}`, vars: "--c:#4fb7ff",
    body: html`<div class="pad r" style=${`padding:0 ${w ? 14 : 18}px ${w ? 6 : 9}px`}><div style=${`color:#ffffff${s.on ? "d0" : "70"}`}>${t.symbol(s.muted && s.on ? "speaker.slash.fill" : "speaker.wave.2.fill", icon)}</div><div class="col sp">${line("nm ink", t.sample ? "Sound bar" : t.name, px, w ? 13 : 14.5)}${w && !s.gone ? nothing : line("sub", words, px, w ? 11.5 : 12.5)}</div>${text === "" ? nothing : html`<svg class="ds" width=${f1(dw)} height=${f1(7 * p + (w ? 6 : 9))} aria-hidden="true">${raw(dots(text, w ? 7.6 : 10.5, w ? 4.4 : 6.2, p, !s.on ? "#8b949e" : s.muted ? "#ff7a5c" : "#dff2ff"))}</svg>`}</div>${text === "" ? nothing : html`<div class="ln"><i style=${`width:${v}%`}></i>${s.on ? html`<b style=${`left:${v}%`}></b>` : nothing}</div>`}`,
  };
};

// ── the projector and its screen ─────────────────────────────────────────

/** How far down the screen is, 0 to 100. A closed one is all the way down;
 * undefined where nothing says. */
export function screenDown(t: LiveDraw, cover: LiveDraw["entity"]): number | undefined {
  if (cover === undefined || isGone(cover)) return undefined;
  // One on its way that says no place is drawn at the end it goes to.
  const open = numberOf(cover, "current_position") ?? (/^clos/.test(cover.state ?? "") ? 0 : /^open/.test(cover.state ?? "") ? 100 : 50);
  return t.option("reverse") === true ? clamp(open, 0, 100) : 100 - clamp(open, 0, 100);
}

export const projector: LiveStill = (t) => {
  const b = t.box;
  const { watch: w, w: W, h: H } = b;
  const own = t.entity;
  const isScreen = own?.entity_id.startsWith("cover.") === true;
  const lamp = isScreen ? t.role("projector")[0] : own;
  const cover = isScreen ? own : t.role("screen")[0];
  const down = t.sample ? 100 : screenDown(t, cover);
  const player = lamp?.entity_id.startsWith("media_player.") === true ? tvOfLamp(t, lamp) : undefined;
  const from = t.role("player")[0];
  const s = t.sample ? tvSample({ scene: 5 }) : from !== undefined && (player === undefined || player.picture === undefined) ? tvOfLamp(t, from) : player ?? tvSample({ scene: undefined, app: "", title: "" });
  const has = t.sample || lamp !== undefined;
  const gone = !t.sample && (has ? isGone(lamp) : isGone(cover));
  const on = t.sample || (!gone && has && (player !== undefined ? player.on : lamp!.state === "on"));
  const v = down ?? 100;
  const runs = on && v >= 13;
  const id = artId("pj");
  const [sx, sw, sy] = [W * (w ? .12 : .15), W * (w ? .76 : .7), w ? 9 : 13];
  const full = Math.min(sw * .5625, H * .5);
  // Wide ones keep the shape of a screen.
  const wide = Math.min(sw, full / .5625 * 1.12);
  const x = sx + (sw - wide) / 2;
  const sh = Math.max(3, (full * v) / 100);
  const [px, py, pw] = [W * .76, H * (w ? .76 : .775), w ? 28 : 46];
  const share = Math.round(v);
  const moves = !has && !gone && !t.sample && /^(opening|closing)$/.test(cover?.state ?? "") && numberOf(cover, "current_position") === undefined;
  const words = gone ? "Offline" : moves ? (share < 50 ? "Going up" : "Going down") : !has ? (share < 3 ? (w ? "Up" : "Screen is up") : share > 97 ? (w ? "Down" : "All the way down") : `${share}% down`) : !on ? "Off" : v < 13 ? (w ? "Up" : "Screen is up") : "On";
  const room = (has ? px - pw / 2 : W) - (w ? 12 : 20);
  return {
    cls: gone ? "gone" : "", vars: "--c:#9fc6ff",
    body: html`${drawing(b, raw(`<defs><clipPath id="${id}c"><rect x="${f1(x + 3)}" y="${f1(sy + 3)}" width="${f1(wide - 6)}" height="${f1(Math.max(0, sh - 6))}"/></clipPath><linearGradient id="${id}b" x1="0" y1="1" x2="0" y2="0"><stop stop-color="#eaf3ff" stop-opacity=".85"/><stop offset=".35" stop-color="#cfe2ff" stop-opacity=".3"/><stop offset="1" stop-color="#bcd6ff" stop-opacity=".1"/></linearGradient>${lg(`${id}p`, [0, "#f6f6f4"], [.6, "#c9c9c6"], [1, "#8f8f8d"])}${rg(`${id}g`, "", [0, "#dfeaff", .35], [1, "#dfeaff", 0])}</defs>
${runs ? `<ellipse cx="${f1(W / 2)}" cy="${f1(sy + full * .55)}" rx="${f1(W * .62)}" ry="${f1(H * .46)}" fill="url(#${id}g)"/>` : ""}<rect x="${f1(x - 6)}" y="${sy - 5}" width="${f1(wide + 12)}" height="7" rx="3.5" fill="#e6e6e2"/><rect x="${f1(x - 6)}" y="${sy - 1}" width="${f1(wide + 12)}" height="3" rx="1.5" fill="#8b8b87"/><rect x="${f1(x)}" y="${sy + 2}" width="${f1(wide)}" height="${f1(sh)}" fill="${on ? "#0d0e10" : "#d9d8d2"}"/>`),
      // With no picture there is plain light on the screen.
      runs ? svg`<g clip-path=${`url(#${id}c)`}>${s.scene !== undefined ? pictureAt(t, s, x + 3, sy + 3, wide - 6, full - 6) : svg`${raw(`<rect x="${f1(x)}" y="${f1(sy)}" width="${f1(wide)}" height="${f1(full)}" fill="#dce8fb"/><rect x="${f1(x)}" y="${f1(sy)}" width="${f1(wide)}" height="${f1(full)}" fill="url(#${id}g)"/>`)}${s.picture === undefined ? "" : svg`<image x=${f1(x + 3)} y=${f1(sy + 3)} width=${f1(wide - 6)} height=${f1(full - 6)} preserveAspectRatio="xMidYMid slice" href=${s.picture}></image>`}`}</g>` : "",
      raw(`<rect x="${f1(x - 2)}" y="${f1(sy + sh + 1)}" width="${f1(wide + 4)}" height="4" rx="2" fill="#d2d3d6"/><path d="M${f1(W / 2)} ${f1(sy + sh + 5)}v${w ? 5 : 8}" stroke="#d9d8d2" stroke-width="1.2"/><circle cx="${f1(W / 2)}" cy="${f1(sy + sh + (w ? 11 : 15))}" r="${w ? 1.6 : 2.2}" fill="#d9d8d2"/>
${runs ? `<path d="M${f1(px - 3)} ${f1(py)}L${f1(x + 3)} ${f1(sy + sh - 1)}V${f1(sy + 3)}H${f1(x + wide - 3)}V${f1(sy + sh - 1)}L${f1(px + 3)} ${f1(py)}z" fill="url(#${id}b)"/>` : ""}
${has ? `<ellipse cx="${f1(px)}" cy="${f1(py + pw * .45)}" rx="${f1(pw * .62)}" ry="${f1(pw * .1)}" fill="#000" opacity=".5"/><path d="M${f1(px - pw * .4)} ${f1(py)}h${f1(pw * .8)}l${f1(pw * .1)} ${f1(pw * .16)}h${f1(-pw)}z" fill="#fff"/><rect x="${f1(px - pw / 2)}" y="${f1(py + pw * .15)}" width="${pw}" height="${f1(pw * .27)}" rx="${w ? 3 : 5}" fill="url(#${id}p)"/><g stroke="#6f6f6d" stroke-width="1.1">${[0, 1, 2, 3].map((i) => `<path d="M${f1(px - pw * .4 + i * pw * .075)} ${f1(py + pw * .21)}v${f1(pw * .14)}"/>`).join("")}</g><circle cx="${f1(px + pw * .34)}" cy="${f1(py + pw * .28)}" r="${w ? 1.6 : 2.3}" fill="${gone ? "#8b8b87" : on ? "#55e07f" : "#e0493a"}"/><ellipse cx="${f1(px)}" cy="${f1(py + pw * .05)}" rx="${f1(pw * .13)}" ry="${f1(pw * .045)}" fill="${on ? "#fff" : "#4a4d55"}"/>` : ""}`))}<div class="pad" style=${`padding:${w ? "8px" : "11px 14px"}`}><div class="end">${w ? line("nm ink", words, room, 13) : html`${line("nm ink", t.name, room, 14.5)}${line("sub ink", words, room, 12.5, "color:#ffffffd0")}`}</div></div>`,
  };
};
const tvOfLamp = (t: LiveDraw, entity: LiveDraw["entity"]): Tv => tvIn({ ...t, entity, sample: false, role: () => [] }, tvSample());

export const TV_STYLES = `
.k-marquee{background:linear-gradient(#3a2222,#1c0f10 55%,#120a0b)!important;box-shadow:inset 0 0 0 1.5px #c99a4e,inset 0 0 0 3px #2a1614,inset 0 1px 0 #ffe2a8!important}.k-marquee .ltr{font-family:"Avenir Next Condensed","Roboto Condensed","Arial Narrow",sans-serif}
.k-tubetv{background:radial-gradient(90% 70% at 50% 36%,#4a4338,#26231f 75%)!important}
.k-filmleader.on{background:radial-gradient(85% 75% at 50% 44%,#e4dfd2,#c3bbaa 62%,#8f8778)!important}.k-filmleader:not(.on){background:radial-gradient(85% 75% at 50% 44%,#5b5850,#37352f 70%,#24221e)!important}
.k-filmleader .nm,.k-filmleader .sub{color:#e9e3d6}.k-filmleader.on .nm,.k-filmleader.on .sub{color:#1d1a15}
.k-sleepcircle{background:#07080f!important}
.k-cinemaseats{background:linear-gradient(#17131a,#241318)!important}
.k-projector{background:linear-gradient(#1f222b,#13151b 70%,#1b1a1c 70.5%,#111013)!important}
.k-soundbar{background:radial-gradient(circle,#0007 .8px,transparent 1.1px) 0 0/4px 4px,linear-gradient(#4a4c53,#2c2e33 22%,#1c1d21 78%,#101114)!important;box-shadow:0 6px 14px #0008,inset 0 1px 0 #ffffff50,inset 0 0 0 1px #ffffff14!important}
.k-soundbar .pad.r{flex-direction:row;align-items:center;gap:10px}.wx .k-soundbar .pad.r{gap:7px}
.k-soundbar .ln{position:absolute;left:18px;right:18px;bottom:7px;height:3px;border-radius:2px;background:#ffffff20}.wx .k-soundbar .ln{left:14px;right:14px;bottom:5px}.k-soundbar .ln i{position:absolute;left:0;top:0;bottom:0;border-radius:2px;background:linear-gradient(90deg,#4fb7ff,#bfe6ff);box-shadow:0 0 9px #58bcff}.k-soundbar .ln b{position:absolute;top:50%;width:10px;height:10px;margin:-5px;border-radius:50%;background:#fff}
.k-soundbar .ds{display:block;background:#08090b;border-radius:8px;box-shadow:inset 0 1px 4px #000,0 1px 0 #ffffff26;flex:none}`;
