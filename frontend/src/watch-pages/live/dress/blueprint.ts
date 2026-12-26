// The style "blueprint" for the stills: white lines of a drawing office on blue
// paper. The mock's drawing is in the app repo,
// docs/more-looks-mocks-2026-12/tiles/stylesb.js.

import { type TemplateResult, html, nothing, svg } from "lit";
import { clamp } from "../kit.js";
import type { LiveDressDraw, LiveDressStill } from "./index.js";
import { groundCss, sizeOf, toneColor, wide } from "./parts.js";
import { isHalfWay, type LivePlain } from "./plain.js";
import { arc, box, compose, cover, curveOf, disc, isBar, isLamp, mix, moodOf, pick, placesIn, polar, r1, type Rect, say, sayKey, shape, shareOf, sheet, sign, type Skin, stroke, type Svg, thin, wedge } from "./draw.js";

const AXIS = "9 2.5 2 2.5", DASH = "4 3";
/** The hatching of what is on. */
const hatch = (d: LiveDressDraw, step: number, strong = 0.8): Svg => svg`<pattern id=${d.id("h")} width=${step} height=${step} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d=${`M0 0V${step}`} stroke="var(--ink)" stroke-width="1" opacity=${strong} /></pattern>`;
const W = "var(--ink)";
const head = (x: number, y: number, turn: number, z: number): Svg => svg`<path d=${`M0 0L${-z} ${z * 0.28}V${-z * 0.28}z`} fill=${W} transform=${`translate(${r1(x)} ${r1(y)}) rotate(${turn})`} />`;
/** A dimension: a thin line with an arrow at both ends. */
const dimension = (x0: number, y0: number, x1: number, y1: number, z: number): Svg => {
  const isUp = x0 === x1;
  const line = stroke(`M${r1(x0)} ${r1(y0)}L${r1(x1)} ${r1(y1)}`, W, 0.8);
  if (Math.abs(x1 - x0) + Math.abs(y1 - y0) < z * 2) return line;
  return svg`${line}${head(x0, y0, isUp ? -90 : 180, z)}${head(x1, y1, isUp ? 90 : 0, z)}`;
};

function blueprintSkin(plain: LivePlain, d: LiveDressDraw): Skin {
  const p = (phone: number, watch: number) => pick(d, phone, watch);
  const heavy = p(1.9, 1.4), mid = p(1.2, 1), thinLine = p(0.8, 0.7);
  const paper = "var(--face)";
  // A bit lighter than the style's own, for words that lie on the lines of the sheet.
  const soft = mix(d.color("soft"), "#ffffff", 0.22);
  const { w, h } = d.box;
  const edge = p(6, 4);
  const lit = moodOf(plain) !== "off";
  const accent = plain.tone === "bad" || plain.tone === "open" ? d.color(plain.tone) : "var(--ink)";
  const hatched = (path: string, strong = 1) => shape(path, `url(#${d.id("h")})`, strong);
  const word: Skin["word"] = (part, text, x, y, room, o) => say(d, part, text, x, y, room, { ...o, color: o.color ?? (o.lit === true ? accent : part === "small" ? soft : part === "name" && !isBar(d) && plain.kind.is !== "list" ? soft : W) });
  /** A circle with its middle lines. */
  const cross = (x: number, y: number, r: number) => stroke(`M${r1(x - r)} ${r1(y)}H${r1(x + r)}M${r1(x)} ${r1(y - r)}V${r1(y + r)}`, W, thinLine, 0.7, AXIS);
  const cone = (r: Rect): Svg => {
    const kind = plain.kind as Extract<LivePlain["kind"], { is: "level" }>;
    const share = lit ? (kind.share ?? 1) : 0;
    const k = Math.min(r.h / 82, (r.w * 0.86) / 92, 2.1);
    const dim = lit && kind.share !== undefined && kind.share < 0.985;
    const x = r.x + r.w / 2 - (dim ? 11 * k : 0), top = r.y + (r.h - 82 * k) / 2 + 24 * k, foot = top + 53 * k;
    const y = foot - (foot - top) * share, half = 32 * k, X = x + half + 14 * k;
    if (isLamp(plain)) return svg`<clipPath id=${d.id("c")}><rect y=${r1(y)} width=${r1(w)} height=${r1(h)} /></clipPath>${stroke(`M${r1(x)} ${edge}V${r1(top - 16 * k)}`, W, mid)}<g clip-path=${`url(#${d.id("c")})`}>${hatched(`M${r1(x - 15 * k)} ${r1(top)}L${r1(x - half)} ${r1(foot)}H${r1(x + half)}L${r1(x + 15 * k)} ${r1(top)}z`)}</g>${stroke(`M${r1(x - 15 * k)} ${r1(top)}L${r1(x - half)} ${r1(foot)}M${r1(x + 15 * k)} ${r1(top)}L${r1(x + half)} ${r1(foot)}`, W, mid * 0.8, lit ? 1 : 0.5, DASH)}${shape(`M${r1(x - 18 * k)} ${r1(top)}A${r1(18 * k)} ${r1(17 * k)} 0 0 1 ${r1(x + 18 * k)} ${r1(top)}z`, paper)}${stroke(`M${r1(x - 18 * k)} ${r1(top)}A${r1(18 * k)} ${r1(17 * k)} 0 0 1 ${r1(x + 18 * k)} ${r1(top)}zM${r1(x - 4 * k)} ${r1(top)}a${r1(4 * k)} ${r1(4 * k)} 0 0 0 ${r1(8 * k)} 0M${r1(x - half - 6 * k)} ${r1(foot)}H${r1(X + 5 * k)}`, W, heavy)}${dim && share > 0.02 ? svg`${stroke(`M${r1(x + half * 0.7)} ${r1(y)}H${r1(X + 5 * k)}`, W, thinLine)}${dimension(X, y, X, foot, p(6, 4))}` : nothing}${stroke(`M${r1(x)} ${r1(top + 4)}V${r1(foot + 5)}`, W, thinLine, 0.7, AXIS)}`;
    // Anything else is a tank in section.
    const [tw, th] = [Math.min(r.w * 0.5, r.h * 0.8), r.h * 0.9];
    const left = r.x + r.w / 2 - tw / 2 - (dim ? tw * 0.14 : 0), up = r.y + (r.h - th) / 2, level = up + th * (1 - share);
    const side = Math.min(tw * 0.42, th * 0.36);
    return svg`${hatched(box(left, level, tw, up + th - level, share > 0.95 ? 5 : 2))}${stroke(box(left, up, tw, th, 5), W, heavy)}${share > 0.02 && share < 0.98 ? stroke(`M${r1(left)} ${r1(level)}h${r1(tw)}`, W, mid) : nothing}${dim && share > 0.02 ? svg`${stroke(`M${r1(left + tw + 3)} ${r1(level)}h${p(13, 8)}M${r1(left + tw + 3)} ${r1(up + th)}h${p(13, 8)}`, W, thinLine)}${dimension(left + tw + p(11, 7), level, left + tw + p(11, 7), up + th, p(6, 4))}` : nothing}<circle cx=${r1(left + tw / 2)} cy=${r1(up + th / 2)} r=${r1(side * 0.86)} fill=${paper} stroke=${W} stroke-width=${thinLine} />${sign(d, plain.icon, left + tw / 2, up + th / 2, side, W)}`;
  };
  const gauge = (r: Rect): Svg => {
    const kind = plain.kind as Extract<LivePlain["kind"], { is: "dial" }>;
    const ends = kind.ends !== undefined && r.h > p(60, 40) && r.w > p(96, 60);
    const labels = ends ? sizeOf(d, "small") * 0.95 : 0;
    const R = Math.min(r.w / 2 - 2, r.h - labels - p(10, 6), p(110, 60));
    const x = r.x + r.w / 2, y = r.y + (r.h + R - labels) / 2 + 1;
    const a = (v: number) => -90 + 180 * clamp(v, 0, 1);
    const ray = (v: number, from: number, to: number) => `M${polar(x, y, from, a(v))}L${polar(x, y, to, a(v))}`;
    const ticks = Array.from({ length: 31 }, (_, i) => i);
    const now = kind.now, goal = kind.target;
    const [lo, hi] = now === undefined || goal === undefined ? [0, 0] : [Math.min(now, goal), Math.max(now, goal)];
    const inner = R * 0.65;
    return svg`${stroke(`${arc(x, y, R, -90, 90)}M${r1(x - R)} ${r1(y)}H${r1(x + R)}`, W, heavy)}${stroke(ticks.filter((i) => i % 5 > 0 && (!d.box.watch || i % 5 === 2)).map((i) => ray(i / 30, R * 0.87, R)).join(""), W, thinLine, 0.75)}${stroke(ticks.filter((i) => i % 5 === 0).map((i) => ray(i / 30, R * 0.76, R)).join(""), W, mid)}${hi > lo ? svg`${hatched(wedge(x, y, 0, inner, a(lo), a(hi)))}${stroke(arc(x, y, inner, a(lo), a(hi)), W, 1)}` : nothing}${goal === undefined ? nothing : stroke(ray(goal, 0, R + p(5, 3)), W, 1, 1, DASH)}${now === undefined ? nothing : stroke(ray(now, 0, R - 2), W, heavy * 1.25)}<circle cx=${r1(x)} cy=${r1(y)} r=${p(3, 2)} fill=${paper} stroke=${W} stroke-width="1.2" />${ends ? svg`${say(d, "small", kind.ends![0], x - R, y + labels + 2, R, { color: soft, size: labels }).body}${say(d, "small", kind.ends![1], x + R, y + labels + 2, R, { color: soft, at: "end", size: labels }).body}` : nothing}`;
  };
  const watchFace = (r: Rect): Svg => {
    const kind = plain.kind as Extract<LivePlain["kind"], { is: "clock" }>;
    const R = Math.min(r.w, r.h) / 2 - p(6, 3), x = r.x + r.w / 2, y = r.y + r.h / 2, inner = R * 0.78;
    const a = 360 * clamp(kind.left ?? 0, 0, 1);
    const ticks = Array.from({ length: 60 }, (_, i) => i).filter((i) => !d.box.watch || i % 5 === 0);
    return svg`${a > 1 ? hatched(wedge(x, y, 0, inner, 0, a), kind.isRunning ? 1 : 0.5) : nothing}${stroke(disc(x, y, R), W, heavy)}${stroke(ticks.map((i) => `M${polar(x, y, R - (i % 5 === 0 ? R * 0.17 : R * 0.09), i * 6)}L${polar(x, y, R, i * 6)}`).join(""), W, 0.9, 0.85)}${cross(x, y, R + p(6, 3))}${a > 1 && a < 359 ? stroke(`M${polar(x, y, inner, 0)}L${r1(x)} ${r1(y)}L${polar(x, y, inner, a)}`, W, heavy) : nothing}`;
  };
  /** A sign in two rings with its middle lines; the hatched ring is how far. */
  const badge: Skin["badge"] = (x, y, r) => {
    const share = lit ? shareOf(plain) : undefined, inner = r * 0.74;
    return svg`<circle cx=${r1(x)} cy=${r1(y)} r=${r1(r)} fill=${paper} />${share === undefined ? nothing : hatched(wedge(x, y, inner, r, 0, Math.max(1, 360 * clamp(share, 0, 1))))}${stroke(disc(x, y, r), W, heavy * 0.9)}${stroke(disc(x, y, inner), W, thinLine, 0.8)}${sign(d, plain.icon, x, y, r * 0.84, accent)}`;
  };
  const record = (r: Rect): Svg => {
    const R = Math.min(r.w, r.h) / 2 - p(4, 2), x = r.x + r.w / 2, y = r.y + r.h / 2;
    return svg`<path d=${`${disc(x, y, R * 0.88)}${disc(x, y, R * 0.73)}`} fill-rule="evenodd" fill=${`url(#${d.id("h")})`} />${stroke(disc(x, y, R), W, heavy)}${stroke(`${disc(x, y, R * 0.88)}${disc(x, y, R * 0.73)}${disc(x, y, R * 0.32)}`, W, mid)}${cover(d, plain, { x: x - R * 0.72, y: y - R * 0.72, w: R * 1.44, h: R * 1.44 }, R)}${cross(x, y, R + p(4, 2))}`;
  };
  const plate = (r: Rect): Svg => {
    const R = Math.min(r.w, r.h) / 2 - p(8, 4), x = r.x + r.w / 2, y = r.y + r.h / 2;
    if (plain.kind.is === "button") return svg`${lit ? svg`<path d=${`${disc(x, y, R)}${disc(x, y, R * 0.8)}`} fill-rule="evenodd" fill=${`url(#${d.id("h")})`} />` : nothing}${stroke(disc(x, y, R), W, heavy)}${stroke(disc(x, y, R * 0.8), W, mid)}${stroke(`M${r1(x - R - p(8, 4))} ${r1(y)}h${r1(R * 0.36 + p(8, 4))}M${r1(x + R + p(8, 4))} ${r1(y)}h${r1(-R * 0.36 - p(8, 4))}M${r1(x)} ${r1(y - R - p(7, 3))}v${r1(R * 0.36 + p(7, 3))}M${r1(x)} ${r1(y + R + p(7, 3))}v${r1(-R * 0.36 - p(7, 3))}`, W, thinLine, 0.7)}${sign(d, plain.icon, x, y, R * 0.92, W)}`;
    // A sign between its corners, as a part on a sheet.
    const c = R * 0.36;
    return svg`${stroke([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => `M${r1(x + a! * R)} ${r1(y + b! * (R - c))}V${r1(y + b! * R)}H${r1(x + a! * (R - c))}`).join(""), W, heavy)}${sign(d, plain.icon, x, y, R * 1.2, accent)}`;
  };
  return {
    d, plain, pad: p(15, 10), at: "start", cap: 0.719, holds: false, nameFirst: true, word, badge,
    art: (r) => (plain.kind.is === "level" ? cone(r) : plain.kind.is === "dial" ? gauge(r) : plain.kind.is === "clock" ? watchFace(r) : plain.kind.is === "player" ? record(r) : plate(r)),
    key: (key, x, y, r) => svg`<circle cx=${r1(x)} cy=${r1(y)} r=${r1(r - 1)} fill=${paper} />${stroke(disc(x, y, r - 1), W, key.isMain === true || key.isOn === true ? heavy : mid)}${key.icon !== undefined ? sign(d, key.icon, x, y, r * 0.86, W) : sayKey(d, key.word ?? "", x, y, r * 1.6, r * 0.74, W)}`,
    chart: (r, all) => {
      const kind = plain.kind as Extract<LivePlain["kind"], { is: "chart" }>;
      const foot = all.y + all.h >= h - 1 ? h - edge : all.y + all.h, right = Math.min(w - edge, all.x + all.w);
      if (kind.isBars === true) {
        const values = thin(kind.values, Math.floor(r.w / p(9, 6))), step = r.w / values.length;
        const bars = values.map((v, i) => (v === undefined || v <= 0.01 ? "" : box(r.x + i * step + step * 0.14, r.y + r.h * (1 - v), step * 0.72, r.h * v, 0))).join("");
        return svg`${hatched(bars)}${stroke(bars, W, mid)}${stroke(`M${r1(r.x - 3)} ${r1(r.y + r.h)}h${r1(r.w + 6)}`, W, heavy)}`;
      }
      const places = placesIn(thin(kind.values, 26), r);
      const known = places.filter((one) => one !== undefined);
      const first = known[0], last = known.at(-1);
      if (first === undefined || last === undefined) return nothing;
      const line = curveOf(places);
      const whole = known.length === places.length;
      const from = all.x < 1 ? edge : all.x;
      return svg`<clipPath id=${d.id("e")}><path d=${box(edge, edge, w - edge * 2, h - edge * 2, d.radius - edge)} /></clipPath>${whole ? svg`<g clip-path=${`url(#${d.id("e")})`}>${hatched(`M${r1(from)} ${r1(foot)}V${r1(first[1])}L${line.slice(1)}H${r1(right)}V${r1(foot)}z`, 0.8)}${stroke(`M${r1(from)} ${r1(first[1])}H${r1(first[0])}M${r1(last[0])} ${r1(last[1])}H${r1(right)}`, W, heavy)}</g>` : nothing}${stroke(line, W, heavy * 1.15)}${stroke(Array.from({ length: 9 }, (_, i) => `M${r1(r.x + (r.w * i) / 8)} ${r1(foot - (i % 2 === 0 ? 6 : 3))}V${r1(foot)}`).join(""), W, thinLine)}${stroke(`M${r1(last[0])} ${r1(last[1])}V${r1(foot)}`, W, 1, 1, DASH)}<circle cx=${r1(last[0])} cy=${r1(last[1])} r=${p(6, 4)} fill=${paper} stroke=${accent} stroke-width=${heavy} /><circle cx=${r1(last[0])} cy=${r1(last[1])} r=${p(2, 1.3)} fill=${accent} />`;
    },
    slide: (r, arrows) => {
      const kind = plain.kind as Extract<LivePlain["kind"], { is: "slide" }>;
      const m = r.w >= w - 1 ? edge : 0;
      const [x0, y0, W0, H0] = [r.x + m, r.y + m, r.w - m * 2, r.h - m * 2];
      const R = H0 / 2 - p(4, 3), at = r.x + r.h / 2 + (r.w - r.h) * kind.share, y = r.y + r.h / 2, isOver = kind.share > 0.5;
      const z = p(6, 4.5);
      const end = arrows === undefined ? 0 : Math.min(arrows.x + arrows.w, x0 + W0 - H0 * 0.32), from = arrows === undefined ? 0 : Math.max(arrows.x, end - r.w * 0.36);
      return svg`${stroke(box(x0, y0, W0, H0, H0 / 2), accent, heavy)}${isOver && r.w < w - 1 ? hatched(box(x0 + 2.5, y0 + 2.5, W0 - 5, H0 - 5, H0 / 2), 0.55) : nothing}<circle cx=${r1(at)} cy=${r1(y)} r=${r1(R)} fill=${isOver ? accent : paper} />${stroke(disc(at, y, R), accent, heavy)}${isOver ? nothing : stroke(disc(at, y, R - 3), W, thinLine, 0.8)}${sign(d, plain.icon, at, y, R * 1.02, isOver ? paper : W)}${arrows === undefined ? nothing : svg`${dimension(from, y, end, y, z)}${stroke(`M${r1(from)} ${r1(y - z * 1.2)}v${r1(z * 2.4)}M${r1(end)} ${r1(y - z * 1.2)}v${r1(z * 2.4)}`, W, thinLine)}`}`;
    },
    loud: (r) => {
      const kind = plain.kind as Extract<LivePlain["kind"], { is: "player" }>;
      const share = clamp(kind.share ?? kind.volume ?? 0, 0, 1);
      const timed = kind.past !== undefined && kind.length !== undefined && kind.share !== undefined && r.h > sizeOf(d, "small") * 1.9;
      const ss = sizeOf(d, "small") * 0.94, y = timed ? r.y + (r.h - ss * 1.1) / 2 : r.y + r.h / 2, at = r.x + r.w * share, t = p(7, 4.5);
      return svg`${stroke(`M${r1(r.x)} ${r1(y - t)}v${r1(t * 2)}M${r1(r.x + r.w)} ${r1(y - t)}v${r1(t * 2)}`, W, thinLine)}${dimension(r.x, y, at, y, p(6, 4))}${stroke(`M${r1(at)} ${r1(y)}H${r1(r.x + r.w)}`, W, thinLine, 0.6, DASH)}${stroke(`M${r1(at)} ${r1(y - t)}v${r1(t * 2)}`, W, heavy)}${timed ? svg`${say(d, "small", kind.past!, r.x, r.y + r.h, r.w, { color: soft, size: ss }).body}${wide(d, `${kind.past}${kind.length}`, ss, "small") + 8 > r.w ? nothing : say(d, "small", kind.length!, r.x + r.w, r.y + r.h, r.w, { color: soft, at: "end", size: ss }).body}` : nothing}`;
    },
    row: (_, r) => stroke(`M${r1(r.x)} ${r1(r.y)}h${r1(r.w)}`, W, thinLine, 0.5),
    rowColor: (row) => toneColor(d, row.tone, false),
  };
}

/** The line round the sheet, and the title block where words stand under a
 * drawing. */
function blueprintTile(plain: LivePlain, d: LiveDressDraw): TemplateResult {
  const { w, h } = d.box;
  const edge = pick(d, 6, 4), isGroove = plain.kind.is === "slide" && !isHalfWay(plain.kind) && isBar(d) && w - h >= pick(d, 50, 34);
  const skin = blueprintSkin(plain, d);
  const isPlan = !isBar(d) && ["level", "dial", "clock", "button", "words"].includes(plain.kind.is);
  skin.under = (r) => (!isPlan || r.h >= h - 1 && r.x < 1 ? nothing : r.x > 1 ? stroke(`M${r1(r.x + 2)} ${edge}V${r1(h - edge)}`, W, pick(d, 1.1, 0.9), 0.75) : stroke(`M${edge} ${r1(r.y)}H${r1(w - edge)}`, W, pick(d, 1.1, 0.9), 0.75));
  return sheet(d, svg`<defs>${hatch(d, pick(d, 5, 3.6), plain.kind.is === "chart" ? 0.75 : 0.8)}</defs>${isGroove ? nothing : stroke(box(edge, edge, w - edge * 2, h - edge * 2, Math.max(4, d.radius - edge)), W, pick(d, 1.1, 0.9), 0.75)}${compose(skin)}`);
}

export const blueprintDress: LiveDressStill = {
  id: "blueprint",
  styles: ``,
  ground: (d) => html`<i class="g" style=${`background:${groundCss(d)}`}></i>`,
  frame: (d) => {
    const { w, h } = d.box, edge = pick(d, 6, 4);
    return sheet(d, svg`<path d=${`M0 0H${r1(w)}V${r1(h)}H0z${box(edge, edge, w - edge * 2, h - edge * 2, Math.max(4, d.radius - edge))}`} fill-rule="evenodd" fill="#124289" />${stroke(box(edge, edge, w - edge * 2, h - edge * 2, Math.max(4, d.radius - edge)), W, pick(d, 1.9, 1.4))}`);
  },
  tile: blueprintTile,
  page: (d) => html`<i class="g" style=${`background:repeating-linear-gradient(#ffffff09 0 .7px,transparent .7px 16px),repeating-linear-gradient(90deg,#ffffff09 0 .7px,transparent .7px 16px),${d.color("page")}`}></i>`,
};
