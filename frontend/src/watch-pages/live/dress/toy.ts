// The style "toy" for the stills: beech blocks painted in bright colors. The
// mock's drawing is in the app repo,
// docs/more-looks-mocks-2026-12/tiles/stylesb.js.

import { type TemplateResult, html, nothing, svg } from "lit";
import { clamp } from "../kit.js";
import { type Rect, type Skin, type Svg, arc, box, compose, cover, curveOf, disc, down, mix, moodOf, pick, placesIn, polar, r1, round, say, shape, shareOf, sheet, shownValue, sign, stroke, thin, unitOf, wedge, sayKey } from "./draw.js";
import type { LiveDressDraw, LiveDressStill } from "./index.js";
import { groundCss, rimCss, sizeOf, toneColor } from "./parts.js";
import type { LivePlain, LiveTone } from "./plain.js";

const RED = "#e4312b", ORANGE = "#f4701f", YELLOW = "#fdbf22", BLUE = "#1f6fd6", GREEN = "#1c9d5b", WHITE = "#fff8ea", WOOD = "#d9ab6b", OFF = "#dcbd8b";
const RINGS = [RED, "#ef5423", ORANGE, "#f99a1f", YELLOW];
const BARS = [BLUE, "#1f9fc0", GREEN, "#7cb83a", YELLOW, "#f99a1f", ORANGE, RED];
const INK = "#321d0d", SOFT = "#573a1c";

/** What a block of a tone is painted with, and the sign on it. */
const PAINT: Readonly<Record<LiveTone, string>> = { rest: OFF, on: YELLOW, warm: RED, cool: BLUE, good: GREEN, bad: RED, open: ORANGE };
const onPaint = (paint: string): string => (paint === YELLOW || paint === OFF || paint === WHITE ? INK : paint === ORANGE ? "#3a1c00" : WHITE);

function toySkin(plain: LivePlain, d: LiveDressDraw): Skin {
  const p = (phone: number, watch: number) => pick(d, phone, watch);
  const isOn = moodOf(plain) !== "off";
  const paint = plain.isGone ? OFF : plain.kind.is === "words" && plain.tone === "rest" ? BLUE : PAINT[plain.tone];
  const G = `url(#${d.id("G")})`, V = `url(#${d.id("V")})`;
  /** A lacquered part: its shadow on the board, its paint and its shine. */
  const block = (path: string, color: string, high = 1): Svg => svg`${high > 0 ? svg`<path d=${path} fill="#4a2a0c" opacity=".16" transform=${`translate(0 ${r1(5 * high)})`} /><path d=${path} fill="#4a2a0c" opacity=".3" transform=${`translate(0 ${r1(2.4 * high)})`} />` : nothing}${shape(path, color)}${shape(path, G)}`;
  let balls = 0;
  const ball = (x: number, y: number, r: number, color: string): Svg => {
    const id = d.id(`b${balls++}`);
    return svg`<defs>${round(id, x - r * 0.32, y - r * 0.42, r * 1.55, [0, "#fff", 0.85], [0.16, "#fff", 0.35], [0.42, "#fff", 0.02], [0.7, "#000", 0.05], [1, "#000", 0.42])}</defs><ellipse cx=${r1(x)} cy=${r1(y + r * 0.3)} rx=${r1(r * 1.04)} ry=${r1(r)} fill="#4a2a0c" opacity=".28" /><circle cx=${r1(x)} cy=${r1(y)} r=${r1(r)} fill=${color} /><circle cx=${r1(x)} cy=${r1(y)} r=${r1(r)} fill=${`url(#${id})`} />`;
  };
  const groove = (path: string, color = "#d6a76c"): Svg => svg`<path d=${path} fill="#fff" opacity=".45" transform="translate(0 1.4)" />${shape(path, color)}${shape(path, V)}`;
  /** A round painted button with a sign. */
  const push = (x: number, y: number, r: number, icon: string, color: string, size = 0.92): Svg => svg`${block(disc(x, y, r), color, r > 14 ? 1.1 : 0.7)}<circle cx=${r1(x)} cy=${r1(y)} r=${r1(r * 0.84)} fill="none" stroke="#fff" stroke-opacity=".3" />${sign(d, icon, x, y, r * size, onPaint(color))}`;

  /** Rings on a stick, one more for each fifth. */
  const tower = (r: Rect): Svg => {
    const kind = plain.kind as Extract<LivePlain["kind"], { is: "level" }>;
    const v = isOn ? Math.max(0.35, (kind.share ?? 1) * 5) : 0;
    const k = Math.min(r.h / 104, r.w / 92), x = r.x + r.w / 2, foot = r.y + (r.h + 100 * k) / 2 - 11 * k, top = foot - 79 * k;
    return svg`${block(box(x - 4.5 * k, top, 9 * k, foot - top, 4.5 * k), "#bd8847", 0.6)}${block(box(x - 46 * k, foot, 92 * k, 9 * k, 4.5 * k), BLUE)}${RINGS.map((color, i) => {
      const share = clamp(v - i, 0, 1);
      if (share < 0.06) return nothing;
      const w = Math.max(24, (82 - i * 11.5) * (0.32 + 0.68 * share)) * k, y = foot - (i + 1) * 14 * k;
      return svg`${block(box(x - w / 2, y + 0.5, w, 14 * k - 1, 7 * k), color, 0.5)}${shape(box(x - w / 2 + 5.6 * k, y + 2.8 * k, w - 11.2 * k, 2.2 * k, k), "#fff", 0.5)}`;
    })}${ball(x, top - 2 * k, 9 * k, isOn ? YELLOW : OFF)}`;
  };
  const knob = (r: Rect, held: boolean): Svg => {
    const kind = plain.kind as Extract<LivePlain["kind"], { is: "dial" }>;
    const k = Math.min(r.w / 104, r.h / 92), x = r.x + r.w / 2, y = r.y + r.h / 2 + 5 * k, R = 42.5 * k, R0 = 32 * k, sw = 11 * k;
    const a = (v: number) => -135 + 270 * clamp(v, 0, 1), way = arc(x, y, R, -135, 135);
    const color = isOn ? (plain.tone === "on" ? GREEN : paint) : "#c9a26c";
    // The knob is a bit darker than its paint: the number on it is read there.
    const goal = isOn ? kind.target : undefined, [bx, by] = polar(x, y, R, a(goal ?? 0));
    const size = Math.min(33 * k, sizeOf(d, "big") * 1.7);
    return svg`<g transform="translate(0 1.4)">${stroke(way, "#fff", sw, 0.5)}</g>${stroke(way, "#a8763f", sw)}${stroke(way, "#5a3411", sw, 0.28)}${stroke(arc(x, y + 1.2, R + 0.4, -135, 135), "#c4935a", sw - 2.4 * k)}${isOn && kind.now !== undefined ? stroke(arc(x, y + 1, R, -135, a(kind.now)), color, sw - 3 * k, 0.9) : nothing}${block(disc(x, y, R0), isOn ? mix(color, "#000000", 0.16) : color)}<circle cx=${r1(x)} cy=${r1(y)} r=${r1(R0 - 4 * k)} fill="none" stroke="#fff" stroke-opacity=".28" />${held ? say(d, "big", shownValue(plain), x, y + size * 0.345, R0 * 1.62, { at: "middle", size, unit: unitOf(plain), color: isOn ? WHITE : INK, least: 0.5 }).body : sign(d, plain.icon, x, y, R0 * 0.95, isOn ? WHITE : INK)}${goal === undefined ? nothing : ball(bx, by, 8.5 * k, YELLOW)}`;
  };
  const clock = (r: Rect): Svg => {
    const kind = plain.kind as Extract<LivePlain["kind"], { is: "clock" }>;
    const R = Math.min(r.w, r.h - 4) / 2 - 1, x = r.x + r.w / 2, y = r.y + r.h / 2 - 1, inner = R * 0.77, a = 360 * clamp(kind.left ?? 0, 0, 1);
    return svg`${block(disc(x, y, R), WHITE)}${Array.from({ length: 12 }, (_, i) => { const [cx, cy] = polar(x, y, R * 0.87, i * 30); return svg`<circle cx=${cx} cy=${cy} r=${r1(R * 0.044)} fill=${INK} opacity=".5" />`; })}${a > 1 ? block(wedge(x, y, 0, inner, 0, a), kind.isRunning ? RED : "#cf9a72", 0.35) : nothing}${ball(x, y, R * 0.23, BLUE)}`;
  };
  const bars = (r: Rect, share: number): Svg => {
    const many = clamp(Math.floor(r.w / p(11.7, 8)), 5, 13), step = r.w / many, high = Math.min(r.h, p(54, 30)), mid = r.y + r.h / 2, w = Math.min(step * 0.86, p(14, 10));
    const rail = p(5, 3);
    return svg`${[-0.19, 0.19].map((at) => block(box(r.x - 2, mid + at * high - rail / 2, r.w + 2, rail, rail / 2), WOOD, 0.5))}${Array.from({ length: many }, (_, i) => {
      const h = high * (0.5 + (0.5 * i) / (many - 1)), x = r.x + i * step, isLit = share * many > i + 0.2, dot = p(1.5, 1);
      return svg`${block(box(x, mid - h / 2, w, h, w * 0.4), isLit ? BARS[Math.floor((i / many) * BARS.length)]! : "#e3bf88", 0.6)}<circle cx=${r1(x + w / 2)} cy=${r1(mid - h / 2 + h * 0.13)} r=${dot} fill="#5a3411" opacity=".6" /><circle cx=${r1(x + w / 2)} cy=${r1(mid + h / 2 - h * 0.13)} r=${dot} fill="#5a3411" opacity=".6" />`;
    })}`;
  };
  const other = (r: Rect): Svg => {
    const R = Math.min(r.w, r.h - 4) / 2 - 1, x = r.x + r.w / 2, y = r.y + r.h / 2 - 1;
    if (plain.kind.is === "player") return svg`${block(box(x - R, y - R, R * 2, R * 2, R * 0.26), isOn ? BLUE : OFF, 1)}${sign(d, "music.note", x, y, R * 1.05, isOn ? YELLOW : INK)}${cover(d, plain, { x: x - R * 0.86, y: y - R * 0.86, w: R * 1.72, h: R * 1.72 }, R * 0.18)}`;
    if (plain.kind.is === "button") return svg`${groove(disc(x, y, R), "#b9854a")}${push(x, y - 1, R * 0.86, plain.icon, paint)}`;
    // A block of the box: words have no button.
    return svg`${block(box(x - R, y - R, R * 2, R * 2, R * 0.34), paint, 1)}${shape(box(x - R * 0.82, y - R * 0.88, R * 1.64, R * 0.13, R * 0.06), "#fff", 0.4)}${sign(d, plain.icon, x, y, R * 1.12, onPaint(paint))}`;
  };

  return {
    d, plain, pad: p(14, 9), at: "middle", cap: 0.69, holds: plain.kind.is === "dial", nameFirst: true,
    word: (part, text, x, y, room, o) => say(d, part, text, x, y, room, { ...o, color: o.color ?? (part === "small" ? SOFT : INK) }),
    art: (r, held) => (plain.kind.is === "level" ? tower(r) : plain.kind.is === "dial" ? knob(r, held) : plain.kind.is === "clock" ? clock(r) : other(r)),
    badge: (x, y, r) => {
      const share = isOn ? shareOf(plain) : undefined;
      if (share === undefined) return push(x, y, r - 1, plain.icon, paint, 0.98);
      return svg`${groove(disc(x, y, r), "#b9854a")}${share > 0.01 ? shape(wedge(x, y, 0, r - 0.8, 0, 360 * clamp(share, 0, 1)), paint) : nothing}${block(disc(x, y, r * 0.74), WHITE, 0.4)}${sign(d, plain.icon, x, y, r * 0.86, INK)}`;
    },
    key: (key, x, y, r) => {
      const isMain = key.isMain === true || key.isOn === true, color = isMain ? RED : plain.kind.is === "dial" ? BLUE : WHITE;
      return key.icon !== undefined ? push(x, y - 1, r - 1.5, key.icon, color, 0.84) : svg`${block(disc(x, y - 1, r - 1.5), color)}${sayKey(d, key.word ?? "", x, y - 1, r * 1.6, r * 0.72, onPaint(color))}`;
    },
    chart: (r, all) => {
      const kind = plain.kind as Extract<LivePlain["kind"], { is: "chart" }>;
      const thick = p(7, 4), y = Math.min(r.y + r.h, all.y + all.h - thick - p(6, 4)), body = { ...r, h: y - r.y - 1 };
      const board = block(box(r.x - p(5, 3), y, r.w + p(10, 6), thick, thick / 2), GREEN, 0.7);
      if (kind.isBars === true) {
        const values = thin(kind.values, Math.floor(r.w / p(10, 7))), step = r.w / values.length;
        return svg`${values.map((v, i) => (v === undefined || v < 0.01 ? nothing : block(box(r.x + (i + 0.13) * step, body.y + body.h * (1 - v), step * 0.74, body.h * v + 1, Math.min(3, step * 0.2)), BARS[i % BARS.length]!, 0.35)))}${board}`;
      }
      const w = p(5.5, 3.6), bead = p(10, 6.5), inner = { x: r.x + w, y: body.y + bead * 0.5, w: r.w - w - bead, h: body.h - bead * 1.2 };
      const places = placesIn(thin(kind.values, 22), inner), known = places.filter((one) => one !== undefined);
      const first = known[0], last = known.at(-1);
      if (first === undefined || last === undefined) return board;
      const wire = curveOf(places);
      return svg`${[first, last].map(([x, top]) => block(box(x - w * 0.55, top, w * 1.1, y - top + 2, w / 2), WOOD, 0.4))}${board}<g transform="translate(0 4)">${stroke(wire, "#4a2a0c", w, 0.22)}</g>${stroke(wire, "#1553a8", w)}<g transform="translate(0 -.7)">${stroke(wire, "#4e9bf0", w * 0.5)}</g><g transform="translate(0 -1.3)">${stroke(wire, "#fff", w * 0.18, 0.7)}</g>${ball(last[0], last[1], bead, plain.tone === "good" ? GREEN : plain.tone === "cool" ? YELLOW : RED)}`;
    },
    slide: (r, arrows) => {
      const kind = plain.kind as Extract<LivePlain["kind"], { is: "slide" }>;
      const m = r.w >= d.box.w - 1 ? p(6.5, 5) : 0;
      const way = box(r.x + m, r.y + m, r.w - m * 2, r.h - m * 2, r.h / 2 - m);
      const x = r.x + r.h / 2 + (r.w - r.h) * kind.share, y = r.y + r.h / 2, isOver = kind.share > 0.5;
      const z = Math.min(p(6, 4.5), r.h * 0.15), step = z * 2;
      const many = arrows === undefined ? 0 : Math.min(2, Math.floor(arrows.w / step)), from = arrows === undefined ? 0 : arrows.x + arrows.w - many * step - z * 0.4;
      return svg`${groove(way)}${kind.share > 0.02 ? svg`<clipPath id=${d.id("k")}><rect x=${r1(r.x)} y=${r1(r.y)} width=${r1((kind.share > 0.98 ? r.w : x - r.x))} height=${r1(r.h)} /></clipPath><g clip-path=${`url(#${d.id("k")})`}>${shape(way, isOver && plain.tone === "open" ? ORANGE : paint)}${shape(way, V, 0.8)}</g>` : nothing}${Array.from({ length: many }, (_, i) => stroke(`M${r1(from + i * step)} ${r1(y - z)}l${r1(z)} ${r1(z)}l${r1(-z)} ${r1(z)}`, "#3a1f08", z * 0.6, 0.6))}${ball(x, y, r.h / 2 - m - p(2.5, 2), plain.isGone ? "#cdb083" : plain.tone === "open" ? YELLOW : plain.tone === "rest" ? BLUE : paint)}${sign(d, plain.icon, x, y, (r.h / 2 - m) * 0.86, plain.tone === "open" ? "#5a3000" : plain.isGone || paint === YELLOW ? INK : WHITE)}`;
    },
    loud: (r) => { const kind = plain.kind as Extract<LivePlain["kind"], { is: "player" }>; return bars(r, kind.volume ?? kind.share ?? 0); },
    row: (_, r) => svg`<path d=${`M${r1(r.x)} ${r1(r.y)}h${r1(r.w)}`} stroke="#7a4a1a" stroke-opacity=".4" /><path d=${`M${r1(r.x)} ${r1(r.y + 1)}h${r1(r.w)}`} stroke="#fff" stroke-opacity=".45" />`,
    rowColor: (row) => (row.tone === "on" ? INK : row.tone === "bad" ? "#7d120b" : toneColor(d, row.tone, false)),
  };
}

export const toyDress: LiveDressStill = {
  id: "toy",
  styles: ``,
  ground: (d) => html`<i class="g" style=${`background:${groundCss(d)};box-shadow:${rimCss(d.look.parts.rim)};border-radius:${d.radius}px`}></i>`,
  // A frame of wood with a soft inner edge.
  frame: (d) => {
    const { w, h } = d.box, i = pick(d, 7, 5), r = Math.max(4, d.radius - i);
    return html`<i class="g" style=${`border:${i}px solid transparent;border-radius:${d.radius}px;background:${d.picture("beech")} border-box;-webkit-mask:linear-gradient(#000 0 0) padding-box exclude,linear-gradient(#000 0 0);mask:linear-gradient(#000 0 0) padding-box exclude,linear-gradient(#000 0 0)`}></i>${sheet(d, svg`${stroke(box(i, i, w - i * 2, h - i * 2, r), "#7a4a1a", 1.6, 0.7)}${stroke(box(0.8, 0.8, w - 1.6, h - 1.6, d.radius - 0.8), "#a86f33", 1, 0.7)}`)}`;
  },
  tile: (plain: LivePlain, d: LiveDressDraw): TemplateResult => sheet(d, svg`<defs>${down(d.id("G"), [0, "#fff", 0.34], [0.42, "#fff", 0.05], [0.6, "#000", 0.02], [1, "#000", 0.24])}${down(d.id("V"), [0, "#000", 0.42], [0.3, "#000", 0.12], [1, "#000", 0])}</defs>${compose(toySkin(plain, d))}`),
  page: (d) => html`<i class="g" style=${`background:linear-gradient(#cfa269b8,#cfa269b8),${d.picture("beech")} 0 0/720px 320px ${d.color("page")}`}></i>`,
};
