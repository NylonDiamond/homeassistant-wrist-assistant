// The photo frame and the whole picture (53C, 53D): the pictures of a folder of
// Home Assistant's media, or images and cameras. A still shows the first one.

import { html, nothing } from "lit";
import { type LiveDraw, type LiveStill, artId, isGone } from "../kit.js";
import { cssUrl, pictureOf } from "../words.js";
import { drawing, f1, ld, lg, lh, raw, rg, rnd } from "./play-kit.js";
import { LANDS } from "./play-lands.js";

/** One place on the wall. No address: it is on its way, or there is none. */
interface Shot { url?: string; taken?: Date | undefined }
/** The pictures side by side, or what is said in their place. */
interface Shown { shots: readonly Shot[]; missing?: { title: string; line: string; short: string } }

export function shotsOf(t: LiveDraw, count: number): Shown {
  const folder = String(t.option("folder") ?? "");
  const own = t.entity !== undefined && /^(image|camera)\./.test(t.entity.entity_id) ? [t.entity] : [];
  const entities = [...own, ...t.role("pictures").filter((one) => one.entity_id !== own[0]?.entity_id)];
  if (t.sample || t.card === true) return { shots: LANDS.slice(0, count) };
  if (folder !== "") {
    const list = t.answers.frames(folder);
    if (list === undefined) return { shots: Array.from({ length: count }, () => ({})) };
    if (list.length === 0) return { shots: [], missing: { title: "No pictures in here", line: "JPG, PNG and WebP can be shown", short: "No pictures" } };
    return { shots: Array.from({ length: count }, (_, i) => t.answers.framePicture(list[i % list.length]!.id) ?? {}) };
  }
  if (entities.length === 0) return { shots: [], missing: { title: "No pictures yet", line: "Pick a folder", short: "Add pictures" } };
  const good = entities.filter((one) => !isGone(one));
  if (good.length === 0) return { shots: [], missing: { title: "No answer", line: "", short: "No answer" } };
  return { shots: Array.from({ length: count }, (_, i) => { const url = pictureOf(good[i % good.length]!); return url === undefined ? {} : { url }; }) };
}

const LONG = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric" });
const SHORT = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" });

const WALL: Readonly<Record<string, readonly [string, string, string]>> = {
  sage: ["#94a497", "#64736a", "#3d4943"], clay: ["#b98d74", "#8a6351", "#573d32"], blue: ["#788aa6", "#4d5d79", "#2c384c"], stone: ["#bdb4a3", "#8f8777", "#5d574b"],
};
interface Wood { top: readonly [string, string]; left: readonly [string, string]; right: readonly [string, string]; bot: readonly [string, string]; lip: string; hi: string }
const OAK: Wood = { top: ["#e6c798", "#c79a63"], left: ["#d3a870", "#b98a54"], right: ["#a87848", "#8c6138"], bot: ["#b58453", "#83572f"], lip: "#5a3819", hi: "#fff0cf" };
const BLACK: Wood = { top: ["#55565b", "#2b2c30"], left: ["#3c3d42", "#242528"], right: ["#1f2023", "#141517"], bot: ["#26272a", "#0f1011"], lip: "#000", hi: "#d9dde6" };

interface Piece { x: number; y: number; w: number; h: number; t: number; m: number; mb: number; bv: number; dz: number }
/** Where the picture itself is. */
const opening = (p: Piece) => ({ x: p.x + p.t + p.m, y: p.y + p.t + p.m, w: p.w - 2 * (p.t + p.m), h: p.h - 2 * p.t - p.m - p.mb });

/** The wood, the mat and its cut edge, all under the picture. */
function under(p: Piece, oak: boolean, id: string, seed: number, paper: boolean): string {
  const F = oak ? OAK : BLACK;
  const { x, y, w, h, t, m, bv } = p;
  const [ix, iy, iw, ih] = [x + t, y + t, w - 2 * t, h - 2 * t];
  const o = opening(p);
  let shadow = "";
  for (let j = 9; j >= 0; j--) {
    const e = j * t * 0.17;
    shadow += `<rect x="${f1(x + t * 0.22 - e + 1)}" y="${f1(y + t * 0.75 - e + 2)}" width="${f1(w + 2 * e)}" height="${f1(h + 2 * e)}" rx="${f1(e + 1)}" fill="#000" opacity=".05"/>`;
  }
  const sides: readonly (readonly [string, readonly [string, string], boolean, string])[] = [
    ["t", F.top, true, `M${f1(x)} ${f1(y)}h${f1(w)}l${-t} ${t}h${f1(-iw)}z`], ["l", F.left, false, `M${f1(x)} ${f1(y)}v${f1(h)}l${t} ${-t}v${f1(-ih)}z`],
    ["r", F.right, false, `M${f1(x + w)} ${f1(y)}v${f1(h)}l${-t} ${-t}v${f1(-ih)}z`], ["b", F.bot, true, `M${f1(x)} ${f1(y + h)}h${f1(w)}l${-t} ${-t}h${f1(-iw)}z`],
  ];
  const lines = (length: number, level: boolean, x0: number, y0: number, from: number): string => {
    let d = "";
    const n = Math.max(3, Math.round(t / 1.9));
    for (let i = 0; i < n; i++) {
      const [q, a] = [((i + 0.6) / n) * t, rnd(i + from) * length * 0.3];
      const e = Math.min(length, a + length * (0.45 + rnd(i + from + 7) * 0.5));
      const z = (rnd(i + from + 3) - 0.5) * t * 0.2;
      d += level ? `M${f1(x0 + a)} ${f1(y0 + q)}Q${f1(x0 + (a + e) / 2)} ${f1(y0 + q + z)} ${f1(x0 + e)} ${f1(y0 + q)}` : `M${f1(x0 + q)} ${f1(y0 + a)}Q${f1(x0 + q + z)} ${f1(y0 + (a + e) / 2)} ${f1(x0 + q)} ${f1(y0 + e)}`;
    }
    return d;
  };
  const grain = !oak ? "" : ([["t", lines(w, true, x, y, seed + 1)], ["b", lines(w, true, x, y + h - t, seed + 30)], ["l", lines(h, false, x, y, seed + 60)], ["r", lines(h, false, x + w - t, y, seed + 90)]] as const)
    .map(([k, d]) => `<g clip-path="url(#${id}c${k})"><path d="${d}" stroke="#6d431d" stroke-width=".7" fill="none" opacity=".42"/></g>`).join("");
  const mat = m === 0 ? "" : `<rect x="${f1(ix)}" y="${f1(iy)}" width="${f1(iw)}" height="${f1(ih)}" fill="url(#${id}m)"/><path d="M${f1(o.x - bv)} ${f1(o.y - bv)}h${f1(o.w + 2 * bv)}l${-bv} ${bv}h${f1(-o.w)}z" fill="#bcb5a3"/><path d="M${f1(o.x - bv)} ${f1(o.y - bv)}v${f1(o.h + 2 * bv)}l${bv} ${-bv}v${f1(-o.h)}z" fill="#cfc8b7"/><path d="M${f1(o.x + o.w + bv)} ${f1(o.y - bv)}v${f1(o.h + 2 * bv)}l${-bv} ${-bv}v${f1(-o.h)}z" fill="#fff"/><path d="M${f1(o.x - bv)} ${f1(o.y + o.h + bv)}h${f1(o.w + 2 * bv)}l${-bv} ${-bv}h${f1(-o.w)}z" fill="#fffef9"/>`;
  return `<defs>${sides.map(([k, c, level, d]) => `${(level ? lg : lh)(`${id}g${k}`, [0, c[0]], [1, c[1]])}<clipPath id="${id}c${k}"><path d="${d}"/></clipPath>`).join("")}${ld(`${id}m`, [0, "#fbf8f0"], [1, "#e9e4d6"])}</defs>${shadow}${sides.map(([k, , , d]) => `<path d="${d}" fill="url(#${id}g${k})"/>`).join("")}${grain}<path d="M${f1(x)} ${f1(y)}l${t} ${t}M${f1(x + w)} ${f1(y)}l${-t} ${t}M${f1(x)} ${f1(y + h)}l${t} ${-t}M${f1(x + w)} ${f1(y + h)}l${-t} ${-t}" stroke="#000" stroke-width=".8" opacity=".4"/><path d="M${f1(x + 0.6)} ${f1(y + h - 0.6)}V${f1(y + 0.6)}H${f1(x + w - 0.6)}" stroke="${F.hi}" stroke-width="1.1" fill="none" opacity="${oak ? 0.75 : 0.5}"/><rect x="${f1(ix - 1)}" y="${f1(iy - 1)}" width="${f1(iw + 2)}" height="${f1(ih + 2)}" fill="none" stroke="${F.lip}" stroke-width="2" opacity=".85"/><path d="M${f1(ix - 1.6)} ${f1(iy + ih + 1.8)}H${f1(ix + iw + 1.8)}V${f1(iy - 1.6)}" stroke="${F.hi}" stroke-width=".8" fill="none" opacity=".45"/>${mat}${paper || m === 0 ? `<rect x="${f1(o.x)}" y="${f1(o.y)}" width="${f1(o.w)}" height="${f1(o.h)}" fill="#cdc7b8"/>` : ""}`;
}

/** The shade of the frame, and the light on the glass, over the picture. */
function over(p: Piece, id: string): string {
  const [ix, iy, iw, ih] = [p.x + p.t, p.y + p.t, p.w - 2 * p.t, p.h - 2 * p.t];
  const o = opening(p);
  return `<defs>${lg(`${id}a`, [0, "#1a130a", 0.42], [1, "#1a130a", 0])}${lh(`${id}b`, [0, "#1a130a", 0.3], [1, "#1a130a", 0])}${ld(`${id}z`, [0, "#fff", 0.34], [0.3, "#fff", 0.1], [0.301, "#fff", 0.02], [0.42, "#fff", 0.02], [0.421, "#fff", 0.12], [0.5, "#fff", 0.05], [0.501, "#fff", 0], [1, "#fff", 0])}</defs>${p.m > 0 ? `<rect x="${f1(o.x)}" y="${f1(o.y)}" width="${f1(o.w)}" height="3" fill="url(#${id}a)" opacity=".7"/>` : ""}<rect x="${f1(ix)}" y="${f1(iy)}" width="${f1(iw)}" height="${f1(p.t * 0.7)}" fill="url(#${id}a)"/><rect x="${f1(ix)}" y="${f1(iy)}" width="${f1(p.t * 0.55)}" height="${f1(ih)}" fill="url(#${id}b)"/><rect x="${f1(ix)}" y="${f1(iy)}" width="${f1(iw)}" height="${f1(ih)}" fill="url(#${id}z)"/>`;
}

const at = (o: { x: number; y: number; w: number; h: number }): string => `left:${f1(o.x)}px;top:${f1(o.y)}px;width:${f1(o.w)}px;height:${f1(o.h)}px`;

export const photoframe: LiveStill = (t) => {
  const { watch: w, w: W, h: H } = t.box;
  const wide = W > H * 1.8;
  const { shots, missing } = shotsOf(t, wide ? 3 : 1);
  const [id, oak, hasMat] = [artId("pf"), t.option("frame") !== "black", t.option("mat") !== false];
  const small = Math.min(W, H) < (w ? 90 : 130);
  const wall = WALL[String(t.option("wall"))] ?? WALL.sage!;
  const pieces: Piece[] = [];
  if (wide && missing === undefined) {
    const [x1, w1, w2, w3] = [W * 0.052, W * 0.315, W * 0.225, W * 0.3];
    const g = (W - 2 * x1 - w1 - w2 - w3) / 2;
    const m = hasMat ? (w ? 6 : 10) : 0;
    const piece = (x: number, y: number, pw: number, ph: number): Piece => ({ x, y: H * y, w: pw, h: H * ph, t: w ? 5 : 7, m, mb: m, bv: w || small ? 1.6 : 2.4, dz: 0 });
    pieces.push(piece(x1, 0.2, w1, 0.6), piece(x1 + w1 + g, 0.09, w2, 0.8), piece(x1 + w1 + w2 + 2 * g, 0.26, w3, 0.6));
  } else {
    const mg = w ? 9 : small ? 10 : 14;
    const pw = W - 2 * mg;
    const dated = hasMat && t.option("date") !== false && pw > (w ? 84 : 120);
    const m = !hasMat ? 0 : w ? (small ? 7 : 9) : small ? 9 : 14;
    pieces.push({ x: mg, y: mg - (w ? 1 : 2), w: pw, h: H - 2 * mg - (w ? 1 : 3), t: w ? 6 : small ? 7 : 10, m, mb: !hasMat ? 0 : dated ? (w ? 19 : 26) : m, bv: w || small ? 1.6 : 2.4, dz: dated ? (w ? 11 : 12.5) : 0 });
  }
  const first = opening(pieces[0]!);
  const [tight, taken] = [small || w, shots[0]?.taken];
  return {
    cls: "lk", vars: "--c:#c79a63", body: html`${drawing(t.box, raw(`<defs>${rg(`${id}w`, W * 0.42, -H * 0.1, Math.max(W, H) * 1.05, [0, wall[0]], [0.55, wall[1]], [1, wall[2]])}</defs><rect width="${f1(W)}" height="${f1(H)}" fill="url(#${id}w)"/>${pieces.map((p, i) => under(p, oak, `${id}${i}`, i * 17, shots[i]?.url === undefined)).join("")}`))}
      ${pieces.map((p, i) => (shots[i]?.url === undefined ? nothing : html`<div class="ph" style=${`${at(opening(p))};background-image:${cssUrl(shots[i]!.url!)}`}></div>`))}
      ${pieces[0]!.dz > 0 && missing === undefined && taken !== undefined ? html`<div class="on" style=${`${at({ x: first.x, y: first.y + first.h + pieces[0]!.bv, w: first.w, h: pieces[0]!.mb - pieces[0]!.bv })};font-size:${pieces[0]!.dz}px;line-height:${f1(pieces[0]!.mb - pieces[0]!.bv)}px`}>${SHORT.format(taken)}</div>` : nothing}
      ${missing === undefined ? nothing : html`<div class="ask" style=${at(first)}><div class="nm" style="white-space:normal">${tight ? missing.short : missing.title}</div>${tight || missing.line === "" ? nothing : html`<div class="sub" style="white-space:normal">${missing.line}</div>`}</div>`}
      ${drawing(t.box, raw(pieces.map((p, i) => over(p, `${id}o${i}`)).join("")))}`,
  };
};

export const photofull: LiveStill = (t) => {
  const { watch: w, w: W } = t.box;
  const { shots, missing } = shotsOf(t, 1);
  const look = { cls: "lk", vars: "--c:#fff" };
  if (missing !== undefined) {
    const wide = W > 130;
    return { ...look, body: html`<div class="pad"><div class="well">${t.symbol(t.icon, w ? 16 : 19)}</div><div class="end"><div class="nm">${wide ? missing.title : missing.short}</div>${wide && missing.line !== "" ? html`<div class="sub">${missing.line}</div>` : nothing}</div></div>` };
  }
  const { url, taken } = shots[0]!;
  return {
    ...look, body: html`${url === undefined ? html`<div class="none">${t.symbol(t.icon, w ? 22 : 30)}</div>` : html`<div class="ph" style=${`inset:0;background-image:${cssUrl(url)}`}></div>`}${t.option("date") === false || taken === undefined ? nothing
      : html`<div class="ft"></div><div class="sub dt">${(W > (w ? 120 : 150) ? LONG : SHORT).format(taken)}</div>`}<div class="edge"></div>`,
  };
};

export const PHOTO_STYLES = `
.k-photoframe .ph,.k-photofull .ph{position:absolute;background-size:cover;background-position:center}
.k-photoframe .on{position:absolute;text-align:right;color:#6a6252;font-family:"New York",Georgia,serif;font-style:italic;white-space:nowrap}
.k-photoframe .ask{position:absolute;display:flex;flex-direction:column;justify-content:center;text-align:center;color:#3d382d}.k-photoframe .ask .nm,.k-photoframe .ask .sub{color:inherit;text-shadow:none}.k-photoframe .ask .sub{color:#5e5747}
.k-photofull{background:#14161a!important}.k-photofull .none{position:absolute;inset:0;display:grid;place-items:center;color:#ffffff66}
.k-photofull .ft{position:absolute;left:0;right:0;bottom:0;height:46px;background:linear-gradient(#0000,#00000080)}
.k-photofull .dt{position:absolute;left:14px;bottom:11px;color:#fff;text-shadow:0 1px 4px #000a,0 0 1px #0008}.wx .k-photofull .dt,.wx.k-photofull .dt{left:10px;bottom:8px}
.k-photofull .edge{position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px #ffffff24;pointer-events:none}`;
