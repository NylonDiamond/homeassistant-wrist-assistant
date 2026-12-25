// The style "linen": indigo cloth. What is on is sewn in white thread, what is
// still to go is a chalk line, and a finger moves a horn button. The mock's
// drawing is in the app repo, docs/more-looks-mocks-2026-12/tiles/stylesa.js;
// where things stand on a tile is in paper.ts.

import { type SVGTemplateResult, type TemplateResult, html, nothing, svg } from "lit";
import { clamp } from "../kit.js";
import type { LiveDressDraw, LiveDressStill } from "./index.js";
import {
  type Craft, F, type Spot, aims, arc, art, craftCss, craftTile, curve, glyph, heatOf, isFull, isMove, keysFor, lastBar, lastOf, levelOf, lineHigh, marksOf, pick, put, quietPage, runsOf, said, spot, stack, turn, whole,
} from "./craft.js";
import { basicGround, plainColor, sizeOf, wide } from "./parts.js";
import type { LivePlain, LiveTone } from "./plain.js";

const THREAD = "#f6f1e4";
const CHALK = "#dfe8fb";
const HORN = "radial-gradient(circle at 34% 26%,#fff8e8 6%,#e2cda4 38%,#a98452 78%,#7d5c33)";
const BONE = "radial-gradient(circle at 36% 26%,#fffaf0,#efe5cf 60%,#cdbf9f)";
const TAPE = "linear-gradient(#0000,#0000001a),repeating-linear-gradient(90deg,#00000009 0 1px,transparent 1px 2px),#f3ecda";

/** The thread of a state; white where it says nothing. */
const threadOf = (d: LiveDressDraw, tone: LiveTone): string => (tone === "warm" || tone === "open" ? "#ff8154" : tone === "cool" ? "#7cc6ff" : tone === "bad" ? "#ff8d80" : tone === "good" ? d.color("good") : THREAD);

/** A running stitch: its shadow on the cloth, the thread, its light. `n` is how
 * many whole stitches, so that both ends are sewn. */
function sew(d: string, o: { c?: string; s?: number; n?: number; a?: string } = {}): SVGTemplateResult {
  const { c = THREAD, s = 2.4, n } = o;
  const [long, dash] = n === undefined ? [nothing, o.a ?? "6.5 4.5"] : [String(n * 10), "6.2 3.8"];
  return svg`<g fill="none" stroke-linecap="round" stroke-width=${F(s)} stroke-dasharray=${dash}><path d=${d} pathLength=${long} stroke="#070d1c" stroke-opacity=".6" transform="translate(.5 1.4)" /><path d=${d} pathLength=${long} stroke=${c} /><path d=${d} pathLength=${long} stroke="#fff" stroke-opacity=".55" stroke-width=${F(s * 0.3)} transform=${`translate(-.2 ${F(-s * 0.22)})`} /></g>`;
}
/** Stitches that are lines of their own already. */
const cut = (d: string, s: number, c: string): SVGTemplateResult =>
  svg`<g fill="none" stroke-linecap="round" stroke-width=${F(s)}><path d=${d} stroke="#070d1c" stroke-opacity=".6" transform="translate(.4 1.3)" /><path d=${d} stroke=${c} /><path d=${d} stroke="#fff" stroke-opacity=".5" stroke-width=${F(s * 0.28)} transform=${`translate(0 ${F(-s * 0.22)})`} /></g>`;

// Hitomezashi: every row and every column is one running stitch, half a step
// apart by this rhythm.
const RHYTHM = [0, 1, 1, 0, 1, 0, 0, 1];
function sampler(w: number, h: number, n: number): string {
  const g = w / n;
  const m = Math.floor(h / g);
  const k = ((((3 - n) / 2) % 8) + 8) % 8;
  const e = g * 0.21;
  let path = "";
  for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) if ((i + RHYTHM[j % 8]!) % 2 === 0) path += `M${F(i * g + e)} ${F(h - 1.5 - j * g)}h${F(g - 2 * e)}`;
  for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) if ((j + RHYTHM[(i + k) % 8]!) % 2 === 0) path += `M${F(i * g)} ${F(h - 1.5 - j * g - e)}v${F(2 * e - g)}`;
  return path;
}

/** A horn button with four holes, sewn on. */
function button(side: number, thread = "#33528f"): TemplateResult {
  const o = side * 0.115;
  const h = side / 2;
  const seam = `M${F(h - o)} ${F(h - o)}L${F(h + o)} ${F(h - o)}M${F(h - o)} ${F(h + o)}L${F(h + o)} ${F(h + o)}`;
  const lean = `rotate(-24 ${F(h)} ${F(h)})`;
  return html`<i class="g horn" style="border-radius:50%"></i>${art(side, side, svg`<circle cx=${F(h)} cy=${F(h)} r=${F(side * 0.33)} fill="none" stroke="#6c4d28" stroke-opacity=".5" /><circle cx=${F(h)} cy=${F(h + 0.8)} r=${F(side * 0.33)} fill="none" stroke="#fff6e0" stroke-opacity=".6" stroke-width=".8" />
    ${[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => svg`<circle cx=${F(h + a! * o)} cy=${F(h + b! * o)} r=${F(side * 0.062)} fill="#3a2711" transform=${lean} />`)}
    <path d=${seam} stroke="#3a2711" stroke-opacity=".55" stroke-width=${F(side * 0.085)} stroke-linecap="round" transform=${`${lean} translate(0 1)`} /><path d=${seam} stroke=${thread} stroke-width=${F(side * 0.07)} stroke-linecap="round" transform=${lean} />`)}`;
}
/** The needle with its eye at the end of the thread. */
const needle = ([x, y]: Spot, degrees: number, long: number): SVGTemplateResult => {
  const path = `M0 0L-1.3 ${F(-long * 0.2)}V${F(-long)}q1.3 -2.5 2.6 0V${F(-long * 0.2)}z`;
  return svg`<g transform=${`translate(${F(x)} ${F(y)}) rotate(${F(degrees)})`}><path d=${path} fill="#000" opacity=".4" transform="translate(1.2 2)" /><path d=${path} fill="#e8edf4" stroke="#7e8898" stroke-width=".4" /><path d=${`M0 ${F(-long + 1)}v3.5`} stroke="#26334d" stroke-width=".8" /></g>`;
};
/** How many stitches an arc takes. */
const stitches = (r: number, degrees: number, each: number): number => Math.max(1, Math.round((r * degrees * Math.PI) / 180 / each));

const LINEN: Craft = {
  pad: [15, 9],
  knobSide: [42, 33],
  shine: "satin",
  // A round patch with the tile's sign, sewn on in the color of its state.
  mark: (d, plain, side) => {
    const on = plain.tone !== "rest" && !plain.isGone;
    const r = side / 2 - Math.max(2, side * 0.07);
    const mid = `M${F(side / 2)} ${F(side / 2 - r)}A${F(r)} ${F(r)} 0 1 1 ${F(side / 2)} ${F(side / 2 + r)}A${F(r)} ${F(r)} 0 1 1 ${F(side / 2)} ${F(side / 2 - r)}`;
    const color = plain.light !== undefined && on ? `color-mix(in srgb,${plainColor(plain, d)} 62%,#fff3d8)` : threadOf(d, plain.tone);
    return html`<i class="g" style="border-radius:50%;background:#101b36;box-shadow:0 1px 0 #ffffff1f,inset 0 1px 3px #0009"></i>${art(side, side, on ? sew(mid, { c: color, s: clamp(side * 0.055, 1.6, 3.2), n: stitches(r, 360, clamp(side * 0.17, 5.5, 10)) }) : svg`<path d=${mid} fill="none" stroke=${CHALK} stroke-opacity=".5" stroke-dasharray="2 3" />`)}<span class="ki" style=${`color:${on ? color : d.color("soft")}`}>${d.symbol(plain.icon, side * 0.42)}</span>`;
  },
  knob: (d, plain, side) => button(side, plain.tone === "bad" || plain.tone === "open" ? "#b23a1c" : "#33528f"),
  // The buttonhole.
  seat: (_, side) => art(side, side, [svg`<rect x=${F(side * 0.04)} y=${F(side * 0.34)} width=${F(side * 0.92)} height=${F(side * 0.32)} rx=${F(side * 0.16)} fill="#0a1226" />`,
    sew(`M${F(side * 0.16)} ${F(side * 0.34)}H${F(side * 0.84)}a${F(side * 0.16)} ${F(side * 0.16)} 0 0 1 0 ${F(side * 0.32)}H${F(side * 0.16)}a${F(side * 0.16)} ${F(side * 0.16)} 0 0 1 0 ${F(-side * 0.32)}z`, { s: clamp(side * 0.095, 2, 5), a: "1 1.5" })]),
  key(d, key, side) {
    if (isMove(key) && !isFull(key)) return html`<span class="ki">${glyph(d, key, side, 0.48)}</span>`;
    return html`<i class="g horn" style=${`border-radius:50%;background:${isFull(key) ? BONE : "#101b36;box-shadow:inset 0 0 0 1.4px #cbd5ea99,0 1px 2px #0007"}`}></i><span class="ki" style=${`color:${isFull(key) ? "#1f3058" : THREAD};text-shadow:none`}>${glyph(d, key, side, 0.4)}</span>`;
  },
  bar: (_, share, room) => art(room, 10, [svg`<path d=${`M0 5H${F(room)}`} stroke=${CHALK} stroke-opacity=".5" stroke-dasharray="2 3" />`, share * room < 4 ? nothing : sew(`M2 5H${F(Math.max(4, share * room))}`, { s: 2.6, n: Math.max(1, Math.round((share * room) / 11)) })]),
  cover: (_, inside, side) => {
    const large = side > 40;
    const edge = large ? Math.max(7, side * 0.08) : 4.5;
    const e = edge / 2;
    const g = (side - 2 * e) / Math.round(side / (large ? 7 : 6));
    return html`<i class="g" style=${`border-radius:2px;background:${TAPE};box-shadow:0 2px 4px #0009`}></i><span class="im" style=${`inset:${F(edge)}px;background:#e2dac4;color:#1a2948`}>${inside}</span>
      ${art(side, side, svg`<path d=${`M${F(e + g * 0.2)} ${F(e)}H${F(side - e)}M${F(e + g * 0.2)} ${F(side - e)}H${F(side - e)}M${F(e)} ${F(e + g * 0.2)}V${F(side - e)}M${F(side - e)} ${F(e + g * 0.2)}V${F(side - e)}`} fill="none" stroke="#c2452d" stroke-width=${large ? 1.5 : 1.1} stroke-linecap="round" stroke-dasharray=${`${F(g * 0.6)} ${F(g * 0.4)}`} />`)}`;
  },
  over: { dial: [10, 7], clock: [6, 5] },
  inside: (d, round, r) => (round === "dial" ? { size: Math.min(r * pick(d, 0.65, 0.76), 84), room: r * 1.4 } : { size: Math.min(r * pick(d, 0.56, 0.62), 66), room: r * 1.5 }),
  dial(d, plain, kind, r) {
    const steps = r > 24 ? 12 : 6;
    const big = r > 24;
    const heat = heatOf(plain, kind);
    const now = plain.isGone ? undefined : kind.now;
    const [thick, each] = big ? [clamp(r * 0.042, 2.2, 4), clamp(r * 0.165, 8, 14)] : [2, 6];
    const side = clamp(r * 0.34, 8, 28);
    return html`${art(1, 1, [svg`<g fill=${CHALK} opacity=".6">${Array.from({ length: steps + 1 }, (_, i) => { const [x, y] = spot(0, 0, r, turn(i / steps)); return svg`<circle cx=${F(x)} cy=${F(y)} r=${i % 2 === 0 ? 1.7 : 1} />`; })}</g><path d=${arc(0, 0, r, -135, 135)} fill="none" stroke=${CHALK} stroke-opacity=".34" stroke-dasharray="2 3" />`,
      now === undefined ? nothing : sew(arc(0, 0, r, -135, Math.max(-134, turn(now))), { n: stitches(r, turn(now) + 135, each), s: thick }),
      heat === undefined ? nothing : sew(arc(0, 0, r, heat[0] + 1, heat[1]), { n: stitches(r, heat[1] - heat[0], each), s: thick * 1.2, c: threadOf(d, plain.tone) })])}
      ${aims(plain, kind).map((one) => { const [x, y] = spot(0, 0, r, turn(one)); return put(x - side / 2, y - side / 2, side, side, button(side)); })}`;
  },
  clock(_, plain, kind, r) {
    const n = Math.max(10, stitches(r, 360, r > 24 ? clamp(r * 0.165, 8, 14) : 6));
    const left = plain.isGone ? 0 : Math.ceil(clamp(kind.left ?? 0, 0, 1) * n);
    const from = 360 - (left * 360) / n;
    const holes: Spot[] = [];
    for (let i = 0; i < n - left; i++) for (const e of [0.06, 0.68]) holes.push(spot(0, 0, r, ((i + e) * 360) / n));
    // Without an end it is a chalk ring.
    const chalk = plain.isGone || kind.left === undefined;
    return art(1, 1, [chalk ? svg`<circle r=${F(r)} fill="none" stroke=${CHALK} stroke-opacity=".5" stroke-dasharray="2 3" />` : svg`<g fill="#0a1226">${holes.map(([x, y]) => svg`<circle cx=${F(x)} cy=${F(y)} r=${r > 40 ? 1.1 : 0.8} />`)}</g>`,
      left > 0 ? sew(arc(0, 0, r, from, 359.9), { n: left, s: clamp(r * 0.06, 2, 4), c: kind.isRunning || plain.tone !== "rest" ? THREAD : "#b3c0dc" }) : nothing,
      left > 0 && left < n && r > 16 ? needle(spot(0, 0, r, from), from - 105, clamp(r * 0.5, 9, 34)) : nothing]);
  },
  tag: { wide: [22, 16], high: [10, 6] },
  chart(d, plain, kind, { top, small }) {
    const { w, h } = d.box;
    const edge = small ? 1 : Math.min(pick(d, 15, 9), w * 0.1);
    const color = plain.tone === "bad" || plain.tone === "open" ? threadOf(d, plain.tone) : THREAD;
    const wideHere = small ? Math.min(pick(d, 92, 52), w * 0.27) : w - edge * 2;
    const marked = !small && kind.marks.length > 0 && h >= pick(d, 178, 125);
    const foot = small ? h * 0.24 : marked ? pick(d, 32, 23) : pick(d, 18, 12);
    if (kind.isBars === true) {
      // Satin stitch: thread laid side by side.
      const each = wideHere / Math.max(1, kind.values.length);
      const last = lastBar(kind.values);
      const base = h - foot + 3;
      const tall = base - top - 6;
      const thread = (i: number, value: number) => {
        const [x, high] = [edge + each * (i + 0.16), Math.max(3, tall * clamp(value, 0, 1))];
        let path = "";
        for (let y = 0; y < high; y += 2.2) path += `M${F(x)} ${F(base - y)}l${F(each * 0.68)} -1.4`;
        return path;
      };
      const lines = (of: (i: number) => boolean) => kind.values.map((value, i) => (value === undefined || !of(i) ? "" : thread(i, value))).join("");
      return html`${art(w, h, [cut(lines((i) => i !== last), 1.7, "#c9d0de"), cut(lines((i) => i === last), 1.7, color === THREAD ? "#ff8154" : color)])}${marked ? marksOf(d, kind.marks, { x: edge, y: base + 2, w: wideHere, h: foot - 6 }) : nothing}`;
    }
    const tail = small ? pick(d, 14, 9) : pick(d, 27, 15);
    const at = { x: edge, y: top + 6, w: wideHere - tail, h: Math.max(4, h - foot - 4 - top - 6) };
    const runs = runsOf(kind.values, at);
    const end = lastOf(runs);
    let scale = "";
    if (!small) for (let i = 0; i <= 8; i++) scale += `M${F(at.x + (at.w * i) / 8)} ${F(h - (marked ? pick(d, 23, 17) : pick(d, 10, 6)))}v${i % 4 === 0 ? -6 : -3}`;
    return html`${art(w, h, [svg`<path d=${scale} stroke=${CHALK} stroke-opacity=".5" />`, ...runs.map((run) => sew(curve(run), { s: small ? 2 : pick(d, 2.8, 2.2), a: d.box.watch || small ? "5 3.5" : "6.5 4.3", c: color })), end === undefined ? nothing : needle(end, 108, small ? pick(d, 15, 9) : pick(d, 30, 17))])}
      ${marked ? marksOf(d, kind.marks, { x: at.x, y: h - pick(d, 22, 16), w: at.w + 8, h: pick(d, 17, 13) }) : nothing}`;
  },
};

/** Sewn up to the level, chalk above it, and the words on a tape. */
function linenLevel(plain: LivePlain, d: LiveDressDraw): TemplateResult {
  const { w, h } = d.box;
  const s = said(plain);
  const pad = Math.min(pick(d, 11, 7), w * 0.09);
  const room = w - pad * 2;
  const inks = "--ink:#1a2948;--soft:#44506e;--dx-shadow:none";
  const value = whole(s);
  const tight = w < pick(d, 100, 60);
  const side = tight ? pick(d, 8, 5.5) : pick(d, 11, 7.5);
  const inner = room - side * 2;
  const size = sizeOf(d, "name");
  const valued = wide(d, value, size) + 3;
  const keySide = pick(d, 38, 31);
  const keys = h >= pick(d, 145, 96) && w >= pick(d, 165, 94) ? keysFor(plain, room * 0.5, keySide, 7) : [];
  const keysWide = keys.length === 0 ? 0 : keys.length * (keySide + 7);
  const isRow = wide(d, s.name, size) * 0.82 + valued + 8 <= inner - keysWide;
  const under = h >= pick(d, 150, 110) && !s.line.includes(s.value) ? s.line : "";
  const block = stack(LINEN, d, [{ part: "name", text: s.name, color: "#1a2948", two: h > w * 1.2 }, { part: "name", text: isRow ? "" : value, color: plain.tone === "bad" ? "#a02d18" : "#1a2948" }, { part: "small", text: under, color: "#44506e", rank: 2 }], (isRow ? inner - valued - 6 : inner) - keysWide, h * 0.4);
  const tapeHigh = Math.max(block.high + pick(d, 9, 5), 0);
  const base = h - pad + (keys.length === 0 ? 1 : 0) - Math.max(tapeHigh, keys.length === 0 ? 0 : keySide);
  const y = pick(d, 11, 7);
  const high = base - y - pick(d, 9, 6);
  const v = levelOf(plain);
  // An odd number of steps keeps the figure the same on both sides.
  const n = clamp(Math.round(room / pick(d, 7.8, 6.2) / 2) * 2 - 1, 7, 35);
  const path = sampler(room, high, n);
  const on = plain.light !== undefined && plain.tone !== "rest" ? `color-mix(in srgb,${plainColor(plain, d)} 42%,#fff3d8)` : threadOf(d, plain.tone === "good" ? "on" : plain.tone);
  return html`${put(pad, y, room, high, art(room, high, svg`<path d=${path} fill="none" stroke=${CHALK} stroke-opacity=".34" stroke-width=".9" stroke-dasharray="1.2 1.6" />`))}
    ${v <= 0 ? nothing : put(pad - 4, y + high * (1 - v), room + 8, high * v + 2, html`<div class="d" style=${`left:4px;bottom:2px;width:${F(room)}px;height:${F(high)}px`}>${art(room, high, cut(path, clamp((room / n) * 0.27, pick(d, 2, 1.5), 3), on))}</div>`, "overflow:hidden")}
    ${put(pad, base + (keys.length === 0 ? 0 : (keySide - tapeHigh) / 2), room - keysWide, tapeHigh, html`<div class="f g" style=${`${inks};padding:0 ${side}px;gap:6px;justify-content:space-between`}>${block.body}${isRow ? stack(LINEN, d, [{ part: "name", text: value, color: plain.tone === "bad" ? "#a02d18" : "#1a2948" }], valued, lineHigh(d, "name", size) + 1).body : nothing}</div>`, "", "tape end")}
    ${keys.map((one, i) => put(w - pad - keysWide + 7 + i * (keySide + 7), base, keySide, keySide, LINEN.key(d, one, keySide)))}`;
}

export const linenDress: LiveDressStill = {
  id: "linen",
  styles: `${craftCss("linen")}
  .dx-linen .tag, .dx-linen .tape { background: ${TAPE}; border-radius: 1.5px; box-shadow: 0 1.5px 2px #0008; text-shadow: none; }
  .dx-linen .tag { position: relative; padding: 3px 11px 4px; margin-bottom: 3px; --ink: #1a2948; color: #1a2948; }
  .dx-linen.wx .tag, .wx .dx-linen .tag { padding: 1px 8px 2px; }
  .dx-linen .mid .tag { margin-left: auto; margin-right: auto; }
  .dx-linen .tag::before, .dx-linen .tag::after, .dx-linen .tape::before, .dx-linen .tape::after { content: ""; position: absolute; top: 3px; bottom: 3px; width: 2px; border-radius: 1px; background: repeating-linear-gradient(#c2452d 0 3.5px, transparent 3.5px 5.5px); }
  .dx-linen :is(.tag, .tape)::before { left: 3px; }
  .dx-linen :is(.tag, .tape)::after { right: 3px; }
  .dx-linen .satin { color: transparent; background: repeating-linear-gradient(101deg, #fffdf4 0 1.1px, #c9d0de 1.1px 1.9px); -webkit-background-clip: text; background-clip: text; filter: drop-shadow(0 1.5px .6px #060c1acc); text-shadow: none; }
  .dx-linen .horn { background: ${HORN}; box-shadow: 0 3px 5px #000a, inset 0 0 0 1px #fff6df88, inset 0 -2px 4px #5a3f1f99; }
  .dx-linen .rule { background: repeating-linear-gradient(90deg, #dfe8fb80 0 4px, transparent 4px 7px) 0 0 / 100% 1px no-repeat; }
`,
  ground: basicGround,
  frame: (d) => {
    const edge = pick(d, 7, 5);
    const { w, h } = d.box;
    return html`<i class="g" style=${`border:${edge}px solid #f3ecda;border-radius:${d.radius}px;box-shadow:inset 0 1px 2px #0007`}></i>${art(w, h, svg`<rect x=${edge / 2} y=${edge / 2} width=${F(w - edge)} height=${F(h - edge)} rx=${F(Math.max(1, d.radius - edge / 2))} fill="none" stroke="#c2452d" stroke-width=${pick(d, 1.5, 1.1)} stroke-linecap="round" stroke-dasharray=${pick(d, 1, 0) === 1 ? "3.5 3" : "2.6 2.4"} />`)}`;
  },
  tile: (plain, d) => craftTile(LINEN, linenLevel, plain, d),
  page: (d) => quietPage(d, "weave", 0.34),
};
