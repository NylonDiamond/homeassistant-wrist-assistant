// Three looks of one player, by its song and its volume: a cassette, a speaker
// cone, and the title alone.

import { html, nothing } from "lit";
import { type LiveStill, artId, clamp } from "../kit.js";
import { RAD, called, nameIn, f1, fits, ground, leftWords, picture, sampleTrack, sizeFor, trackCls, trackIn, words, wordsWidth } from "./music-kit.js";
import { wholeWords } from "../fit.js";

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

${ground("woofer", "linear-gradient(150deg,#3b3d44,#1d1e22 60%,#151619)")}
.k-woofer .no{position:absolute;left:0;right:0;transform:translateY(-50%);text-align:center;line-height:1;font-weight:600;letter-spacing:-.025em;text-shadow:0 1px 3px #0007}
.k-bigtitle .ti{font-weight:700;letter-spacing:-.045em;line-height:1;white-space:nowrap;color:transparent;-webkit-background-clip:text;background-clip:text;background-image:linear-gradient(90deg,var(--a),var(--b) var(--p),#ffffff57 calc(var(--p) + .5%));padding-bottom:.08em;margin:auto 0 0 -.04em;align-self:flex-start}
.k-bigtitle:not(.on) .ti{filter:grayscale(1) brightness(.85)}.k-bigtitle:not(.on) .eq i{background:#ffffff80;transform:scaleY(.25)}
.k-bigtitle .ln1{position:absolute;inset:0;display:flex;align-items:center;gap:8px;padding:0 6px}.k-bigtitle .eq{display:flex;align-items:flex-end;gap:2px;height:13px;flex:none}
.k-bigtitle .eq i{width:3px;height:100%;border-radius:1.5px;background:var(--b);transform-origin:50% 100%;transform:scaleY(.6)}.k-bigtitle .eq i:nth-child(2){transform:scaleY(.95)}.k-bigtitle .eq i:nth-child(3){transform:scaleY(.42)}`;
