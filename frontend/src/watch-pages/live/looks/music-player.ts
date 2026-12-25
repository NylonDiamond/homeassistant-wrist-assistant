// Six looks of one player, by its song and its volume: a cassette, birds on the
// wire, a speaker cone, the cover on the wall, the musician's letters, and the
// title alone.

import { html, nothing } from "lit";
import { type LiveDraw, type LiveStill, artId, clamp, rail } from "../kit.js";
import type { LivePlain } from "../dress/plain.js";
import { soundOf } from "../sound.js";
import { RAD, type Track, called, nameIn, coverOf, drawnCover, f1, fits, ground, leftWords, picture, sampleTrack, sizeFor, trackCls, trackIn, words, wordsWidth } from "./music-kit.js";
import { wholeWords } from "../fit.js";
import { wholeName } from "../shades.js";

const percent = (s: Track): string => (s.volume === undefined ? "" : s.volume === 0 ? "Muted" : `${s.volume}%`);

// ── a cassette ───────────────────────────────────────────────────────────

export const cassette: LiveStill = (t) => {
  const s = trackIn(t, sampleTrack(3, 46, 88));
  const { watch: w, w: B, h: H } = t.box;
  const id = artId("tape");
  const m = w ? 7 : 11;
  const lh = H * (w ? 0.7 : 0.74);
  const lw = B - 2 * m;
  const y0 = w ? 7 : 9;
  const wy = y0 + lh * (w ? 0.46 : 0.36);
  const wh = lh * (w ? 0.34 : 0.36);
  const ww = lw * 0.72;
  const wx = (B - ww) / 2;
  const cy = wy + wh / 2;
  const xl = wx + wh * 0.62;
  const xr = wx + ww - wh * 0.62;
  // No length known: both reels stay equal.
  const p = s.at === undefined || s.length === undefined ? 0.5 : s.at / s.length;
  const h = wh * 0.33;
  const K = (ww * 0.5) ** 2 - h * h;
  const rl = Math.sqrt(h * h * 1.7 + (1 - p) * K * 0.62);
  const rr = Math.sqrt(h * h * 1.7 + p * K * 0.62);
  // The cover's two colors, which only the app reads from the picture.
  const [c1, c2] = t.sample ? ["#ffb59c", "#e2557b"] : ["#8fe9dc", "#2aa79c"];
  const hub = (x: number) => `<circle cx="${f1(x)}" cy="${f1(cy)}" r="${f1(h)}" fill="#f7f4ec"/><circle cx="${f1(x)}" cy="${f1(cy)}" r="${f1(h * 0.78)}" fill="#1a1b1f"/>${[0, 60, 120, 180, 240, 300].map((a) => `<path d="M${f1(x)} ${f1(cy - h * 0.8)}v${f1(h * 0.36)}" stroke="#f7f4ec" stroke-width="${f1(h * 0.24)}" transform="rotate(${a} ${f1(x)} ${f1(cy)})"/>`).join("")}`;
  const screw = (x: number, y: number) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${w ? 1.8 : 2.6}" fill="#15161a" stroke="#ffffff38" stroke-width=".7"/>`;
  const reel = (x: number, r: number) => `<circle cx="${f1(x)}" cy="${f1(cy)}" r="${f1(r)}" fill="#6a4632"/><circle cx="${f1(x)}" cy="${f1(cy)}" r="${f1(r * 0.86)}" fill="none" stroke="#7d5640" stroke-width="1"/>`;
  const ty = y0 + lh + 4;
  const name = called(t, "Living Room");
  const title = s.something && s.title !== "" ? s.title : name;
  // The watch's label has one line: why nothing is on stands on the foot.
  const why = w && !s.something ? (s.word === "Nothing playing" ? "Nothing on" : s.word) : "";
  const sign = w ? (s.something && !s.playing ? t.symbol("play.fill", 9) : nothing) : s.something ? t.symbol(s.playing ? "pause.fill" : "play.fill", 14) : nothing;
  const px = lw - (w ? 11 : 19) - (sign === nothing ? 0 : w ? 11 : 20);
  const right = s.something ? (s.playing ? leftWords(s) : leftWords(s) || s.word) : s.word;
  const foot = lw - 20;
  const beside = foot - wordsWidth(right, 12) - 8;
  const both = right === "" || wordsWidth(name, 10.5) <= beside;
  return {
    cls: trackCls(s),
    body: html`${picture(t.box, `<defs><clipPath id="${id}l"><rect x="${m}" y="${y0}" width="${f1(lw)}" height="${f1(lh)}" rx="${w ? 8 : 11}"/></clipPath><clipPath id="${id}w"><rect x="${f1(wx)}" y="${f1(wy)}" width="${f1(ww)}" height="${f1(wh)}" rx="${f1(wh / 2)}"/></clipPath><linearGradient id="${id}p" x2="0" y2="1"><stop stop-color="#fbf6ea"/><stop offset="1" stop-color="#e9dfca"/></linearGradient></defs>
<g clip-path="url(#${id}l)"><rect x="${m}" y="${y0}" width="${f1(lw)}" height="${f1(lh)}" fill="url(#${id}p)"/><rect x="${m}" y="${f1(wy + wh * 0.12)}" width="${f1(lw)}" height="${f1(wh * 0.38)}" fill="${c1}"/><rect x="${m}" y="${f1(wy + wh * 0.5)}" width="${f1(lw)}" height="${f1(wh * 0.38)}" fill="${c2}"/></g>
<rect x="${f1(wx)}" y="${f1(wy)}" width="${f1(ww)}" height="${f1(wh)}" rx="${f1(wh / 2)}" fill="#17181c"/><g clip-path="url(#${id}w)">${reel(xl, rl)}${reel(xr, rr)}<path d="M${f1(wx)} ${f1(wy)}h${f1(ww)}v${f1(wh * 0.3)}h${f1(-ww)}z" fill="#ffffff14"/></g>${hub(xl)}${hub(xr)}
<path d="M${f1(B * 0.2)} ${f1(H)}L${f1(B * 0.235)} ${f1(ty)}H${f1(B * 0.765)}L${f1(B * 0.8)} ${f1(H)}z" fill="#ffffff14" stroke="#ffffff24" stroke-width="1"/>${why !== "" ? "" : [0.31, 0.42, 0.58, 0.69].map((q, j) => `<circle cx="${f1(B * q)}" cy="${f1((ty + H) / 2 + (j % 3 ? 1 : -1))}" r="${w ? 2.4 : j % 3 ? 3.6 : 4.4}" fill="#0d0e11"/>`).join("")}${screw(m + 3, H - m)}${screw(B - m - 3, H - m)}`)}
      <div class="tx" style=${`left:${m + (w ? 6 : 10)}px;right:${m + (w ? 5 : 9)}px;top:${y0 + (w ? 3 : 4)}px;height:${f1(lh * (w ? 0.42 : 0.33))}px`}>${words(t, "nm sp", title, px)}${sign}</div>
      ${w ? nothing : html`<div class="tx" style=${`left:${m + 10}px;right:${m + 10}px;top:${f1(wy + wh * 0.88)}px;height:${f1(y0 + lh - wy - wh * 0.88)}px`}>${both ? words(t, "sub sp", s.something || right === "" ? name : name === title ? "" : name, right === "" ? foot : beside) : html`<div class="sub sp"></div>`}<div class="sub">${right}</div></div>`}
      ${why === "" ? nothing : html`<div class="why" style=${`left:${f1(B * 0.2)}px;right:${f1(B * 0.2)}px;top:${f1(ty)}px;font-size:${sizeFor(why, B * 0.52, 10.5, 7)}px`}>${why}</div>`}`,
  };
};

// ── birds on the wire ────────────────────────────────────────────────────

const MELODY = [3, 2, 1, 2, 0, 1, 3, 2, 1, 0];
const BIRD = "M0 12.500L6.500 8.200C7.300 3.300 11 .2 15 .7C17.300 1 18.600 2.400 18.800 4.100L22 5.300L18.700 6.400C18.400 11 14.600 14 9.800 13.900L6.800 13.200L.8 14.500Z";
const NAP = "M0 13L6 8.500C7 4.200 10 2.200 13.500 2.600C17.500 3 19.400 6 18.800 9C18.200 12.400 14.600 14.200 9.800 13.900L6.800 13.300L.8 15Z";
/** One bird for every ten percent. */
export const birdsAt = (volume: number | undefined): number => (volume === undefined || volume <= 0 ? 0 : clamp(Math.round(volume / 10), 1, 10));

export const wirebirds: LiveStill = (t) => {
  const s = trackIn(t, sampleTrack(1, 70, 60));
  const { watch: w, w: B, h: H } = t.box;
  const n = birdsAt(s.volume);
  // The lines under it need their room on a low tile.
  const y0 = H * (H < 100 && !w ? 0.14 : 0.17);
  const gap = H * (H < (w ? 80 : 130) ? 0.07 : 0.082);
  const sag = H * (H < 130 && !w ? 0.05 : 0.075);
  const ink = s.playing ? "#1c1830" : "#0c0f22";
  const sc = (w ? 0.78 : 1.12) * (B < (w ? 120 : 200) ? 0.8 : 1);
  const wires = [0, 1, 2, 3, 4].map((i) => `<path d="M0 ${f1(y0 + i * gap)}Q${f1(B / 2)} ${f1(y0 + i * gap + 2 * sag)} ${f1(B)} ${f1(y0 + i * gap)}" fill="none" stroke="${ink}" stroke-width="${w ? 1 : 1.3}" opacity=".85"/>`).join("");
  const birds = MELODY.slice(0, n).map((m, i) => {
    const x = 0.1 + 0.088 * i;
    const y = y0 + m * gap + 4 * sag * x * (1 - x) - 14.2 * sc;
    const turned = i % 3 === 1;
    return `<g transform="translate(${f1(x * B - 11 * sc)} ${f1(y)})"><path d="${s.playing ? BIRD : NAP}" fill="${ink}" transform="scale(${turned ? -sc : sc},${sc})${turned ? " translate(-22,0)" : ""}"/><path d="M${10.5 * sc} ${13 * sc}v${2.5 * sc}M${12.8 * sc} ${13 * sc}v${2.5 * sc}" stroke="${ink}" stroke-width="1"/></g>`;
  }).join("");
  const name = called(t, "Patio");
  const side = w ? 10 : 14;
  const right = s.something ? s.word || percent(s) : "";
  const full = w ? 13 : 14.5;
  const beside = B - 2 * side - (right === "" ? 0 : wordsWidth(right, full) + 8);
  const title = s.title !== "" ? s.title : name;
  // Who sings has the room only on a wide iPhone tile.
  const under = !s.something ? s.word : w || t.box.cols < 9 ? "" : s.title === "" ? "" : s.artist === "" ? name : fits(beside, 12.5, `${s.artist}, ${name}`, s.artist);
  const line = s.volume === undefined ? nothing : rail(s.volume / 100);
  return {
    cls: trackCls(s),
    body: html`<div class="dm"></div>${picture(t.box, `<path d="M0 ${f1(H * 0.64)}Q${f1(B * 0.2)} ${f1(H * 0.56)} ${f1(B * 0.45)} ${f1(H * 0.66)}T${f1(B)} ${f1(H * 0.6)}V${f1(H)}H0z" fill="${s.playing ? "#8c5470" : "#2b2f58"}"/><path d="M0 ${f1(H * 0.69)}Q${f1(B * 0.3)} ${f1(H * 0.62)} ${f1(B * 0.6)} ${f1(H * 0.7)}T${f1(B)} ${f1(H * 0.74)}V${f1(H)}H0z" fill="${ink}"/>${wires}${birds}`)}
      <div class="pad" style=${`padding-bottom:${line === nothing ? (w ? 8 : 12) : w ? 14 : 20}px`}><div class="end row" style="align-items:flex-end"><div class="col sp">${words(t, "nm ink", title, beside)}${under === "" ? nothing : words(t, "sub ink wt", under, beside)}</div>${right === "" ? nothing : html`<div class="nm ink" style="flex:none">${right}</div>`}</div></div>${line}`,
  };
};

// ── a speaker cone ───────────────────────────────────────────────────────

export const woofer: LiveStill = (t) => {
  const s = trackIn(t, sampleTrack(2, 58, 30));
  const { watch: w, w: B, h: H } = t.box;
  const id = artId("cone");
  const foot = w ? 18 : 44;
  const R = Math.min(B / 2 - (w ? 6 : 9), (H - foot) / 2 - (w ? 3 : 6));
  const cx = B / 2;
  const cy = (w ? 5 : 8) + R;
  const n = w ? 6 : 8;
  const volume = s.volume ?? 0;
  const lit = s.playing ? (volume / 100) * n : 0;
  const C = (r: number, fill: string, more = "") => `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R * r)}" fill="${fill}" ${more}/>`;
  const rings = Array.from({ length: n }, (_, k) => {
    const r = (w ? 0.445 : 0.335) + k * 0.052;
    return `${C(r, "none", `stroke="#000" stroke-opacity=".45" stroke-width="${f1(R * 0.012)}"`)}${C(r + 0.012, "none", 'stroke="#fff" stroke-opacity=".07" stroke-width="1"')}${C(r + 0.026, "none", `stroke="#46e0cb" stroke-width="${(R * 0.026).toFixed(2)}" opacity="${f1(clamp(lit - k, 0, 1))}"`)}`;
  }).join("");
  const screws = Array.from({ length: 8 }, (_, k) => {
    const a = (k * 45 + 22.5) * RAD;
    return `<circle cx="${f1(cx + Math.sin(a) * R * 0.945)}" cy="${f1(cy - Math.cos(a) * R * 0.945)}" r="${f1(R * 0.024)}" fill="#121316" stroke="#ffffff40" stroke-width=".6"/>`;
  }).join("");
  const px = B - (w ? 12 : 24);
  const name = nameIn(t, "Kitchen", px);
  const under = s.word !== "" ? s.word : s.volume === 0 ? "Muted" : s.title || "Playing";
  // The watch has one line, for the name: why it is quiet goes in the dome.
  const dome = s.gone && w ? s.word : s.volume !== undefined ? String(s.volume) : w && s.word === "Off" ? "Off" : "";
  const size = dome === "100" ? (w ? 14 : R < 50 ? 16 : 20) : /^\D/.test(dome) ? sizeFor(dome, R * 0.8, 13, 7) : w ? 20 : R < 50 ? 20 : 25;
  return {
    cls: trackCls(s),
    body: html`${picture(t.box, `<defs><linearGradient id="${id}f" x1=".2" x2=".8" y2="1"><stop stop-color="#8b8f99"/><stop offset=".5" stop-color="#4a4d55"/><stop offset="1" stop-color="#2a2c31"/></linearGradient><radialGradient id="${id}s"><stop offset=".84" stop-color="#0c0d0f"/><stop offset=".91" stop-color="#3c3e45"/><stop offset="1" stop-color="#0c0d0f"/></radialGradient><radialGradient id="${id}c"><stop offset=".3" stop-color="#0f1012"/><stop offset=".7" stop-color="#25272c"/><stop offset="1" stop-color="#3b3e45"/></radialGradient><radialGradient id="${id}d" cx=".38" cy=".3" r=".8"><stop stop-color="#7b7f8a"/><stop offset=".45" stop-color="#3b3e46"/><stop offset="1" stop-color="#16171a"/></radialGradient></defs>${C(1, `url(#${id}f)`)}${screws}${C(0.885, `url(#${id}s)`)}${C(0.755, `url(#${id}c)`)}${rings}${C(w ? 0.42 : 0.305, `url(#${id}d)`, 'stroke="#000" stroke-opacity=".5"')}`)}
      <div class="no" style=${`top:${f1(cy)}px;font-size:${size}px${s.playing ? "" : ";opacity:.5"}`}>${dome}</div>
      <div class="pad" style=${`padding:0 ${w ? 6 : 12}px ${w ? 5 : 10}px;text-align:center`}><div class="end">${words(t, "nm", name, px)}${w ? nothing : words(t, "sub", under, px)}</div></div>`,
  };
};

// ── the cover on the wall ────────────────────────────────────────────────

export const coverframe: LiveStill = (t) => {
  const s = trackIn(t, sampleTrack(1, 55, 120));
  const { watch: w, w: B, h: H } = t.box;
  const id = artId("wall");
  const top = w ? 14 : 22;
  const z = Math.min(Math.round((H - top - (w ? 23 : 51)) / 2) * 2, B - (w ? 16 : 24));
  const q = w ? 4 : 6;
  const m = w ? 6 : 10;
  const light = s.playing ? 0.45 + ((s.volume ?? 55) / 100) * 0.55 : 0;
  const lw = B * (w ? 0.3 : 0.26);
  const inside = z - 2 * (q + m);
  const name = called(t, "Bedroom");
  const px = B - (w ? 12 : 24);
  const first = s.title !== "" ? s.title : w && s.word !== "" ? (s.word === "Nothing playing" ? "Nothing on" : s.word) : name;
  const under = s.word !== "" ? s.word : s.volume === 0 ? "Muted" : s.title === "" ? "Playing" : s.artist || name;
  return {
    cls: trackCls(s),
    body: html`<div class="lt" style=${`opacity:${light.toFixed(2)}`}></div>
      <div class="fr" style=${`top:${top}px;width:${z}px;height:${z}px`}><div class="mt" style=${`inset:${q}px`}></div><div class="pc" style=${`inset:${q + m}px`}>${s.cover !== undefined ? drawnCover(s.cover) : s.something ? coverOf(t, s.picture, inside) : nothing}</div><div class="nt" style=${`opacity:${s.playing || !s.something ? 0 : 0.5}`}></div>${s.playing ? html`<div class="gw"></div>` : nothing}</div>
      ${picture(t.box, `<defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="#f4dca0"/><stop offset="1" stop-color="#8a6428"/></linearGradient></defs><path d="M${f1(B / 2)} 0v${w ? 4 : 7}" stroke="#a77b3c" stroke-width="3"/><rect x="${f1(B / 2 - lw / 2)}" y="${w ? 3 : 6}" width="${f1(lw)}" height="${w ? 5 : 8}" rx="${w ? 2.5 : 4}" fill="url(#${id})"/><rect x="${f1(B / 2 - lw / 2 + 3)}" y="${w ? 7 : 12.5}" width="${f1(lw - 6)}" height="2" rx="1" fill="${s.playing ? "#fff8e0" : "#4a3a1c"}"/>`)}
      <div class="pad" style=${`padding:0 ${w ? 6 : 12}px ${w ? 5 : 10}px;text-align:center`}><div class="end">${words(t, "nm ink", first, px)}${w ? nothing : words(t, "sub ink wt", under, px)}</div></div>`,
  };
};

// ── soft to loud ─────────────────────────────────────────────────────────

const MARKS = [[1, "pp", "Very soft", 0], [17, "p", "Soft", 0.02], [34, "mp", "Quite soft", -0.03], [50, "mf", "Medium", -0.13], [67, "f", "Loud", -0.03], [84, "ff", "Very loud", -0.05]] as const;
export const markAt = (volume: number): (typeof MARKS)[number] => MARKS.reduce<(typeof MARKS)[number]>((held, one) => (volume >= one[0] ? one : held), MARKS[0]);

export const fortissimo: LiveStill = (t) => {
  const s = trackIn(t, sampleTrack(0, 62, 40));
  const { watch: w, w: B, h: H } = t.box;
  const m = w ? 10 : 13;
  const hw = B - 2 * m;
  const hh = w ? 6 : 8;
  const volume = s.volume ?? 0;
  const [, letters, meant, shift] = markAt(volume);
  // Larger only where the tile is large.
  const size = w ? (H > 85 ? 40 : 33) : H > 170 ? 72 : 58;
  const name = nameIn(t, "Office", hw);
  const under = s.word !== "" ? s.word : s.volume === undefined ? "Playing" : volume === 0 ? "Muted" : meant;
  return {
    cls: s.gone ? "gone" : s.playing ? "on" : "",
    body: html`<div class="pad" style=${`padding:${w ? 1 : 3}px ${m}px ${w ? 6 : 11}px`}><div class="gy" style=${`font-size:${size}px;padding-bottom:${w ? 6 : 9}px;transform:translateX(${volume > 0 ? shift : -0.04}em)`}>${s.playing && s.volume === undefined ? "" : volume > 0 ? letters : "0"}</div>
      <svg class="wg" width=${f1(hw)} height=${hh * 2 + 3} style=${`margin:0 0 ${w ? 3 : 8}px`} aria-hidden="true"><path d=${`M0 ${hh + 1}L${f1((hw * volume) / 100)} ${f1(hh + 1 - (hh * volume) / 100)}V${f1(hh + 1 + (hh * volume) / 100)}z`} fill=${s.playing ? "#c8402c" : "#1b181550"}></path><path d=${`M${f1(hw)} 1L0 ${hh + 1}L${f1(hw)} ${hh * 2 + 1}`} fill="none" stroke="#1b1815" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"></path></svg>
      ${words(t, "nm", w && s.gone ? s.word : name, hw)}${w ? nothing : words(t, "sub", under, hw)}</div>`,
  };
};

/** Of this one a style shows only how loud it is. */
export function loudnessPlain(t: LiveDraw): LivePlain {
  const s = trackIn(t, sampleTrack(0, 62, 40));
  const muted = !t.sample && soundOf(t.entity).muted;
  return {
    kind: { is: "level", share: s.volume === undefined ? undefined : s.volume / 100 }, icon: t.icon, name: t.sample ? "Office" : wholeName(t),
    value: s.gone ? "?" : s.volume === undefined ? s.word || "Playing" : muted || s.volume === 0 ? "Muted" : String(s.volume), unit: s.volume !== undefined && s.volume > 0 ? "%" : "",
    line: s.word !== "" ? (s.volume === undefined && !s.gone ? "" : s.word) : s.volume !== undefined && s.volume > 0 ? markAt(s.volume)[2] : "", tone: s.playing && s.volume !== 0 ? "on" : "rest", buttons: [], isGone: s.gone,
  };
}

// ── only the title ───────────────────────────────────────────────────────

/** How wide the bold letters of the title are for their size. */
const wide = (said: string): number => [...said].reduce((sum, c) => sum + (/[MWmw]/.test(c) ? 0.86 : /[ilIjtfr .',]/.test(c) ? 0.35 : /[A-Z0-9]/.test(c) ? 0.68 : 0.575), 0);

export const bigtitle: LiveStill = (t) => {
  const s = trackIn(t, sampleTrack(3, 46, 88));
  const { watch: w, w: B, h: H, rows } = t.box;
  const name = called(t, "Living Room");
  const title = s.title !== "" ? s.title : name;
  const p = !s.something ? 0 : s.at === undefined || s.length === undefined ? 100 : (s.at / s.length) * 100;
  const right = s.word !== "" ? s.word : leftWords(s);
  const picture = { cls: trackCls(s), vars: `--a:#ffb59c;--b:#e2557b;--p:${p.toFixed(1)}%` };
  if (rows <= (w ? 2 : 1)) {
    const end = right === "" ? 0 : wordsWidth(right, w ? 11.5 : 12.5) + 8;
    const px = B - 12 - 21 - end;
    const said = wholeWords(title, px, w ? 11 : 12.5);
    const left = px - wordsWidth(said, w ? 13 : 14.5) - 8;
    const singer = w || s.artist === "" ? "" : wordsWidth(s.artist, 12.5) <= left ? s.artist : "";
    return {
      ...picture,
      cls: `${picture.cls} clear`,
      body: html`<div class="ln1"><div class="eq"><i></i><i></i><i></i></div>${words(t, "nm", title, px, "flex:none")}${singer === "" ? nothing : html`<div class="sub">${singer}</div>`}<div class="sub" style="margin-left:auto;flex:none">${right}</div></div>`,
    };
  }
  const m = w ? 10 : 16;
  const room = B - 2 * m;
  const high = (H - (w ? 30 : 41)) / 1.08;
  const least = Math.min(high, w ? 18 : 22);
  // Fewer words only where the whole would be too small to be a big title.
  const parts = title.split(/\s+/);
  let said = title;
  while (parts.length > 1 && (room / wide(said)) < least) {
    parts.pop();
    said = `${parts.join(" ").replace(/[\s,.:;(&-]+$/, "")}\u2026`;
  }
  const size = Math.min(room / wide(said), high);
  const end = right === "" ? 0 : wordsWidth(right, w ? 11.5 : 12.5) + 8;
  const under = s.title === "" ? "" : w ? s.artist || name : s.artist === "" ? name : fits(room - end, 12.5, `${s.artist}, ${name}`, s.artist);
  return {
    ...picture,
    body: html`<div class="pad" style=${`padding:${w ? 5 : 9}px ${m}px ${w ? 8 : 13}px`}><div class="ti" style=${`font-size:${f1(size)}px`}>${said}</div><div class="row" style=${`margin-top:${w ? 1 : 3}px`}>${words(t, "sub sp", under, room - end)}<div class="sub" style="flex:none;color:#fff">${right}</div></div></div>`,
  };
};

export const PLAYER_STYLES = `
${ground("cassette", "linear-gradient(160deg,#565b66,#2b2e36 55%,#1f2127)")}
.k-cassette .tx{position:absolute;color:#23201c;display:flex;align-items:center;gap:6px}.wx .k-cassette .tx{gap:2px}.wx .k-cassette .tx .nm{letter-spacing:-.035em}
.k-cassette .tx .sub{color:#23201cc4}.k-cassette .why{position:absolute;text-align:center;font-weight:600;line-height:12px;color:#ffffffd0;white-space:nowrap}
${ground("wirebirds", "linear-gradient(#27345f,#6d5f8f 34%,#d98a83 62%,#ffc98a 82%)")}
.k-wirebirds .dm{position:absolute;inset:0;background:linear-gradient(#1b2650,#3f4377 55%,#6a5f8c);opacity:.94}.k-wirebirds.on .dm{opacity:0}
${ground("woofer", "linear-gradient(150deg,#3b3d44,#1d1e22 60%,#151619)")}
.k-woofer .no{position:absolute;left:0;right:0;transform:translateY(-50%);text-align:center;line-height:1;font-weight:600;letter-spacing:-.025em;text-shadow:0 1px 3px #0007}
${ground("coverframe", "linear-gradient(#39483f,#24302a)")}
.k-coverframe .lt{position:absolute;inset:0;background:radial-gradient(62% 78% at 50% 6%,#ffe9b9,#ffcf7e90 38%,transparent 78%)}
.k-coverframe .fr{position:absolute;left:50%;transform:translateX(-50%);background:linear-gradient(135deg,#e9c987,#a77b3c 40%,#d8b26b 60%,#7d5826);box-shadow:0 10px 18px #0009,0 2px 3px #0008}
.k-coverframe .mt{position:absolute;background:#f3ecdf;box-shadow:inset 0 2px 5px #0007}.k-coverframe .pc{position:absolute;overflow:hidden;background:#d9d0bf;box-shadow:0 0 0 1px #00000030}.k-coverframe .cvr{transform:scale(1.03)}
.k-coverframe .nt{position:absolute;inset:0;background:#0c1210}.k-coverframe .gw{position:absolute;inset:0;background:linear-gradient(#fff3cf55,transparent 45%)}
${ground("fortissimo", "linear-gradient(#f8f2e4,#e8deca)")}
.k-fortissimo .nm{color:#221e19}.k-fortissimo .sub{color:#221e19b0}.k-fortissimo .wg{display:block;overflow:visible;flex:none}
.k-fortissimo .gy{font-family:"New York","Bodoni 72",Didot,Georgia,"Noto Serif",serif;font-style:italic;font-weight:700;color:#1b1815;line-height:1;text-align:center;letter-spacing:-.05em;flex:1;display:grid;place-items:center;min-height:0}.k-fortissimo:not(.on) .gy{opacity:.3}
.k-bigtitle .ti{font-weight:700;letter-spacing:-.045em;line-height:1;white-space:nowrap;color:transparent;-webkit-background-clip:text;background-clip:text;background-image:linear-gradient(90deg,var(--a),var(--b) var(--p),#ffffff57 calc(var(--p) + .5%));padding-bottom:.08em;margin:auto 0 0 -.04em;align-self:flex-start}
.k-bigtitle:not(.on) .ti{filter:grayscale(1) brightness(.85)}.k-bigtitle:not(.on) .eq i{background:#ffffff80;transform:scaleY(.25)}
.k-bigtitle .ln1{position:absolute;inset:0;display:flex;align-items:center;gap:8px;padding:0 6px}.k-bigtitle .eq{display:flex;align-items:flex-end;gap:2px;height:13px;flex:none}
.k-bigtitle .eq i{width:3px;height:100%;border-radius:1.5px;background:var(--b);transform-origin:50% 100%;transform:scaleY(.6)}.k-bigtitle .eq i:nth-child(2){transform:scaleY(.95)}.k-bigtitle .eq i:nth-child(3){transform:scaleY(.42)}`;
