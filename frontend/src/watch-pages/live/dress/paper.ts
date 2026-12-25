// The style "paper": cotton paper, one plate of ink and one of red. Red is what
// a finger moves. The mock's drawing is in the app repo,
// docs/more-looks-mocks-2026-12/tiles/stylesa.js.

import { type SVGTemplateResult, type TemplateResult, html, nothing, svg } from "lit";
import { clamp } from "../kit.js";
import type { LiveDressDraw, LiveDressStill } from "./index.js";
import { basicGround, sizeOf, wide, words } from "./parts.js";
import type { LivePlain } from "./plain.js";
import { aims, arc, art, barsOf, type Craft, craftCss, craftTile, curve, type Drawn, F, glyph, heatOf, isFull, isMove, keysFor, lastBar, lastOf, levelOf, lineHigh, marksOf, pick, type Place, put, quietPage, rowOf, rowWide, runsOf, said, spot, stack, tick, turn, under, whole } from "./craft.js";

const RED = "#bd3a22";
const INK = "#222c3f";
const SEAL = "M50 3C61 1 68 6 76 10C86 14 91 22 94 32C99 42 98 52 96 62C95 74 88 81 80 88C70 96 60 98 49 97C38 98 28 95 19 88C10 81 5 73 4 62C1 51 2 41 6 31C10 20 17 13 27 8C34 4 41 3 50 3z";

const dot = (x: number, y: number, r: number): SVGTemplateResult => svg`<circle cx=${F(x)} cy=${F(y)} r=${r} fill=${RED} stroke="#f3ead8" stroke-width=${r > 6 ? 2.5 : 2} />`;

function seal(d: LiveDressDraw, icon: string, side: number): TemplateResult {
  const wax = d.id("wax");
  return html`${art(100, 100, svg`<defs><radialGradient id=${wax} cx=".36" cy=".26" r=".85"><stop stop-color="#e0634a" /><stop offset=".45" stop-color="#b93620" /><stop offset="1" stop-color="#7e1d10" /></radialGradient></defs>
    <path d=${SEAL} fill="#3a140c" opacity=".45" transform="translate(2 5)" /><path d=${SEAL} fill=${`url(#${wax})`} /><circle cx="50" cy="50" r="33" fill="#a92d19" />
    <path d="M17.5 50a32.5 32.5 0 0 1 65 0" fill="none" stroke="#6d170b" stroke-width="3" /><path d="M17.5 50a32.5 32.5 0 0 0 65 0" fill="none" stroke="#e8836c" stroke-width="2" />`, `width:${F(side)}px;height:${F(side)}px`)}
    <span class="ki" style="color:#5c1006;filter:drop-shadow(0 1px 0 #e98a74)">${d.symbol(icon, side * 0.4)}</span>`;
}
/** Where the wax goes, and the sign of what is off. */
const place = (d: LiveDressDraw, side: number, inside: Drawn = nothing): TemplateResult =>
  html`${art(side, side, svg`<circle cx=${F(side / 2)} cy=${F(side / 2)} r=${F(side / 2 - 1)} fill="none" stroke=${INK} stroke-opacity=".5" stroke-width="1.4" stroke-dasharray="4 3" />`)}<span class="ki" style=${`color:${d.color("soft")}`}>${inside}</span>`;

/** The lines of a print: finer from the foot up. */
function hatch(w: number, h: number, step: number, thick: number): SVGTemplateResult[] {
  const n = Math.ceil(h / step);
  return Array.from({ length: n }, (_, i) => svg`<path d=${`M0 ${F(h - 1.5 - i * step)}h${F(w)}`} stroke-width=${F(thick + (0.5 - thick) * (i / n))} />`);
}

const PAPER: Craft = {
  pad: [13, 8],
  knobSide: [46, 36],
  hint: (d) => d.color("warm"),
  mark: (d, plain, side) => (plain.tone === "rest" || plain.isGone ? place(d, side, d.symbol(plain.icon, side * 0.44)) : seal(d, plain.icon, side)),
  knob: (d, plain, side) => seal(d, plain.icon, side),
  seat: (d, side) => place(d, side),
  key(d, button, side) {
    if (isMove(button) && !isFull(button)) return html`<span class="ki">${glyph(d, button, side, 0.48)}</span>`;
    return html`<span class="ki" style=${`border-radius:50%;${isFull(button) ? `background:${INK};color:#f6eedd;box-shadow:0 1px 0 #fff;text-shadow:none` : `box-shadow:inset 0 0 0 1.2px ${INK}`}`}>${glyph(d, button, side)}</span>`;
  },
  bar: (_, share, room) => art(room, 10, svg`<path d=${`M0 5H${F(room)}`} stroke=${INK} stroke-width="1" /><circle cx=${F(clamp(share * room, 5, room - 5))} cy="5" r="5" fill=${RED} />`),
  cover(d, inside, side) {
    const cut = d.id("stamp");
    const n = side > 90 ? 13 : 9;
    const step = side / n;
    const holes = Array.from({ length: n }, (_, i) => (i + 0.5) * step);
    return html`${art(side, side, svg`<defs><mask id=${cut}><rect width=${F(side)} height=${F(side)} fill="#fff" />${holes.map((at) => svg`<circle cx=${F(at)} cy="0" r=${F(step * 0.3)} /><circle cx=${F(at)} cy=${F(side)} r=${F(step * 0.3)} /><circle cy=${F(at)} cx="0" r=${F(step * 0.3)} /><circle cy=${F(at)} cx=${F(side)} r=${F(step * 0.3)} />`)}</mask></defs>
      <rect width=${F(side)} height=${F(side)} fill="#fffdf6" mask=${`url(#${cut})`} />`, "filter:drop-shadow(0 1px 1.5px #0005)")}<span class="im" style=${`inset:${F(step * 0.72)}px;background:#e9dcc2`}>${inside}</span>`;
  },
  over: { dial: [10, 7], clock: [8, 6] },
  inside: (d, round, r) => ({ size: round === "dial" ? Math.min(r * pick(d, 0.76, 0.85), 96) : r * pick(d, 0.56, 0.6), room: r * (round === "dial" ? 1.3 : 1.36), y: 1 }),
  dial(d, plain, kind, r) {
    const long = clamp(r * 0.174, 4, 14);
    const steps = r > 44 ? 60 : 30;
    let scale = "";
    for (let i = 0; i <= steps; i++) scale += tick(0, 0, r, r - (i % (steps / 6) === 0 ? long : i % 2 === 1 && steps === 60 ? long * 0.42 : long * 0.62), turn(i / steps));
    const heat = heatOf(plain, kind);
    let lines = "";
    if (heat !== undefined) for (let at = heat[0] + 2.2; at < heat[1]; at += r > 44 ? 2.25 : 4.5) lines += tick(0, 0, r - long * 1.25, r + 1, at);
    const knob = clamp(r * 0.1, 3.5, 7);
    return art(1, 1, [svg`<g fill="none" stroke=${INK}><path d=${arc(0, 0, r + 3, -135, 135)} stroke-width="1.5" /><path d=${scale} stroke-width=".9" /><path d=${lines} stroke=${plain.tone === "cool" || plain.tone === "on" ? INK : RED} stroke-width="1.3" />
      <path d=${plain.isGone || kind.now === undefined ? "" : tick(0, 0, r - long * 1.8, r + 1, turn(kind.now))} stroke-width=${r > 44 ? 2.6 : 2} /></g>`, ...aims(plain, kind).map((one) => dot(...spot(0, 0, r + 1, turn(one)), knob))]);
  },
  clock(d, plain, kind, r) {
    const left = plain.isGone ? 0 : clamp(kind.left ?? 0, 0, 1) * 360;
    const steps = r > 40 ? 120 : r > 22 ? 90 : 40;
    let on = "", off = "";
    for (let i = 0; i < steps; i++) {
      const at = (i * 360) / steps;
      if (at <= 360 - left - 0.01) off += i % 2 === 1 ? "" : tick(0, 0, r - r * 0.09, r, at);
      else on += tick(0, 0, r - r * 0.25, r, at);
    }
    const color = kind.isRunning || plain.tone !== "rest" ? INK : d.color("faint");
    return art(1, 1, [svg`<g fill="none" stroke=${color}><circle r=${F(r + 3)} stroke-width="1.5" /><path d=${on} stroke-width=${r > 40 ? 1.35 : 1} /><path d=${off} stroke-width=".7" opacity=".7" /></g>`, left > 0 && left < 360 ? dot(...spot(0, 0, r + 1, 360 - left), clamp(r * 0.1, 3.5, 5.5)) : nothing]);
  },
  chart(d, plain, kind, { top, small }) {
    const { w, h } = d.box;
    const edge = small ? 1 : Math.min(w * 0.1, pick(d, 15, 9));
    const hasMarks = !small && kind.marks.length > 0 && h >= pick(d, 130, 125) && w >= pick(d, 150, 96);
    const wideHere = small ? Math.min(pick(d, 92, 52), w * 0.27) : w - edge * 2 - 2;
    const ground = h - (small ? h * 0.2 : hasMarks ? pick(d, 31, 21) : pick(d, 13, 8));
    const at: Place = { x: edge, y: top + 5, w: wideHere - (small ? 5 : 0), h: ground - top - pick(d, 13, 9) };
    const lines = d.id("lines");
    const mark = plain.tone === "bad" ? d.color("bad") : RED;
    if (kind.isBars === true) {
      const last = lastBar(kind.values);
      return html`${art(w, h, svg`<path d=${barsOf(kind.values, { ...at, h: ground - at.y }, (i) => i !== last, 0)} fill=${INK} fill-opacity=".72" /><path d=${barsOf(kind.values, { ...at, h: ground - at.y }, (i) => i === last, 0)} fill=${mark} /><path d=${`M${edge} ${F(ground)}h${F(at.w)}`} stroke=${INK} stroke-width="1.5" />`)}${hasMarks ? marksOf(d, kind.marks, { x: edge, y: ground + 3, w: at.w, h: pick(d, 20, 15) }) : nothing}`;
    }
    const runs = runsOf(kind.values, at);
    const end = lastOf(runs);
    return html`${art(w, h, [svg`<defs><pattern id=${lines} width=${d.box.watch ? 2.4 : 2.9} height="8" patternUnits="userSpaceOnUse"><path d="M1 0v8" stroke=${INK} stroke-width=".75" /></pattern></defs>
      ${runs.map((run) => svg`<path d=${under(run, ground)} fill=${`url(#${lines})`} /><path d=${curve(run)} fill="none" stroke=${INK} stroke-width=${pick(d, 2.1, 1.7)} stroke-linejoin="round" />`)}<path d=${`M${edge} ${F(ground)}h${F(at.w)}`} stroke=${INK} stroke-width="1.5" />`, end === undefined ? nothing : dot(end[0], end[1], small ? 3.5 : pick(d, 6, 4.5))])}
      ${hasMarks ? marksOf(d, kind.marks, { x: edge, y: ground + 3, w: at.w, h: pick(d, 20, 15) }) : nothing}`;
  },
};

/** A print in a double line: the ink stands as high as the level. */
function paperLevel(plain: LivePlain, d: LiveDressDraw): TemplateResult {
  const { w, h } = d.box;
  const s = said(plain);
  const edge = Math.min(w * 0.12, pick(d, 13, 8));
  const room = w - edge * 2;
  const size = pick(d, 22, 15.5);
  const lead = lineHigh(d, "name", sizeOf(d, "name"));
  const value = whole(s);
  const valued = wide(d, value, size, "small") + 2;
  const keySide = pick(d, 36, 30);
  const keys = h >= pick(d, 140, 94) ? keysFor(plain, room - Math.max(pick(d, 56, 36), wide(d, s.name, sizeOf(d, "name")) * 0.8) - 8, keySide, pick(d, 7, 4)) : [];
  const isRow = keys.length === 0 && wide(d, s.name, sizeOf(d, "name")) * 0.9 + valued + 6 <= room;
  const under = isRow && h >= pick(d, 150, 105) ? s.line : "";
  const foot = stack(PAPER, d, [{ part: "name", text: s.name, rank: 1 }, ...(isRow ? [] : [{ part: "small" as const, text: value, size, color: "var(--ink)", least: 0.6 }]), { part: "small", text: under, rank: 2 }], isRow ? room - valued - 6 : room - (keys.length === 0 ? 0 : rowWide(keys.length, keySide, 7) + 8), h * 0.42);
  const footHigh = Math.max(foot.high, isRow ? lead * 1.15 : 0, keys.length === 0 ? 0 : keySide);
  const high = h - edge - footHigh - pick(d, 17, 9);
  const v = levelOf(plain);
  const top = edge + high * (1 - v);
  const base = h - pick(d, 7, 4) - footHigh;
  return html`${put(edge, edge, room, high, html`${art(room, high, svg`<g stroke=${INK}>${hatch(room, high, d.box.watch ? 3 : clamp(high / 32, 3.6, 5.5), pick(d, 2.3, 2.1))}</g>`, `clip-path:inset(${F(high * (1 - v))}px 0 0 0);overflow:hidden`)}`, `box-shadow:0 0 0 .8px ${INK},0 0 0 3px #f3ead8,0 0 0 4.4px ${INK}`)}
    ${v > 0 ? art(w, h, svg`<path d=${`M${F(edge)} ${F(top)}h${F(room)}`} stroke=${RED} stroke-width="1.6" /><circle cx=${F(w / 2)} cy=${F(top)} r=${pick(d, 5.5, 4.5)} fill=${RED} stroke="#f3ead8" stroke-width="2.5" />`) : nothing}
    ${put(edge, base + (footHigh - foot.high) / 2, room, foot.high, foot.body)}
    ${isRow ? put(w - edge - valued, base + (footHigh - lineHigh(d, "small", size)) / 2 - (under === "" ? 1 : 0), valued, lineHigh(d, "small", size), words(d, "small", value, valued, { size, color: "var(--ink)" })) : nothing}
    ${keys.length === 0 ? nothing : put(w - edge - rowWide(keys.length, keySide, 7), base, rowWide(keys.length, keySide, 7), keySide, rowOf(PAPER, d, keys, keySide, 7))}`;
}

export const paperDress: LiveDressStill = {
  id: "paper",
  styles: `${craftCss("paper")}
  .dx-paper .rule { border-top: 1px dotted #222c3f8c; }
`,
  ground: basicGround,
  frame: (d) => {
    const edge = pick(d, 5.6, 4.4);
    return html`<i class="g" style=${`border:${edge}px solid ${d.color("ground")};border-radius:${d.radius}px`}></i>
      <i class="d" style=${`inset:1.4px;border:1.3px solid ${INK};border-radius:${Math.max(1, d.radius - 1.4)}px`}></i><i class="d" style=${`inset:${edge - 0.8}px;border:.8px solid ${INK};border-radius:${Math.max(1, d.radius - edge)}px`}></i>`;
  },
  tile: (plain, d) => craftTile(PAPER, paperLevel, plain, d),
  page: (d) => quietPage(d, "grain", 0.3, "multiply"),
};
