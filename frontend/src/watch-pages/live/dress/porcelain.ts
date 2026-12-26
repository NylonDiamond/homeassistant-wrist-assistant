// The style "porcelain": white glaze, and one blue painted under it. The mock's
// drawing is in the app repo, docs/more-looks-mocks-2026-12/tiles/stylesa.js;
// where things stand on a tile is in paper.ts.

import { type SVGTemplateResult, type TemplateResult, html, nothing, svg } from "lit";
import { clamp } from "../kit.js";
import type { LiveDressDraw, LiveDressStill } from "./index.js";
import {
  type Craft, F, type Spot, aims, arc, art, barsOf, craftCss, craftTile, curve, glyph, heatOf, isFull, isMove, keysFor, lastBar, lastOf, levelOf, marksOf, pick, put, runsOf, said, spot, stack, turn, whole,
} from "./craft.js";
import { basicGround, sizeOf, wide } from "./parts.js";
import type { LivePlain } from "./plain.js";

const BLUE = "#1b3f9c";
const CLAY = "radial-gradient(circle at 34% 22%,#fff 12%,#f3f6fa 46%,#c9d3e0)";
const DIPPED = "radial-gradient(circle at 34% 22%,#8fabe8 4%,#3b64c2 42%,#173a92)";

/** One dab of a brush: round where it lands, thin where it lifts. */
function dab(r: number, degrees: number, long: number, wide: number): string {
  const [a, c] = spot(0, 0, r + long / 2, degrees);
  const [e, g] = spot(0, 0, r - long / 2, degrees);
  const side = (wide / r) * 57.3;
  const [h, i] = spot(0, 0, r + long * 0.2, degrees - side);
  const [j, k] = spot(0, 0, r + long * 0.2, degrees + side);
  return `M${F(e)} ${F(g)}Q${F(h)} ${F(i)} ${F(a)} ${F(c)}Q${F(j)} ${F(k)} ${F(e)} ${F(g)}z`;
}
/** The painted rim of a tile: a second, broken stroke makes it uneven. */
const rim = (d: LiveDressDraw, m: number, r: number, color = BLUE): SVGTemplateResult => {
  const [w, h] = [d.box.w - 2 * m, d.box.h - 2 * m];
  return svg`<rect x=${F(m)} y=${F(m)} width=${F(w)} height=${F(h)} rx=${F(r)} fill="none" stroke=${color} stroke-width="1.7" stroke-opacity=".88" /><rect x=${F(m + 0.5)} y=${F(m + 0.6)} width=${F(w - 0.6)} height=${F(h - 1)} rx=${F(r)} fill="none" stroke=${color} stroke-width="1.1" stroke-opacity=".5" stroke-dasharray="46 21 70 33" />`;
};
const rimOf = (d: LiveDressDraw): { m: number; r: number } => {
  const m = Math.min(pick(d, 8, 5), d.box.w * 0.07);
  return { m, r: Math.max(4, d.radius - m) };
};
/** The dish: a raised edge, and the flat middle the value stands on. */
const plate = (d: LiveDressDraw, r: number): SVGTemplateResult => {
  const [shade, clay] = [d.id("shade"), d.id("clay")];
  return svg`<defs><radialGradient id=${shade}><stop offset=".8" stop-color="#3a5385" stop-opacity=".42" /><stop offset="1" stop-color="#3a5385" stop-opacity="0" /></radialGradient>
    <radialGradient id=${clay}><stop offset=".60" stop-color="#eef2f6" /><stop offset=".68" stop-color="#fff" /><stop offset=".74" stop-color="#d3dbe6" /><stop offset=".80" stop-color="#f3f6f9" /><stop offset=".95" stop-color="#fff" /><stop offset="1" stop-color="#cdd6e2" /></radialGradient></defs>
    <circle cy=${F(r * 0.05)} r=${F(r * 1.13)} fill=${`url(#${shade})`} /><circle r=${F(r)} fill=${`url(#${clay})`} /><circle r=${F(r - 1.5)} fill="none" stroke=${BLUE} stroke-width="1.1" stroke-opacity=".85" />`;
};
const bead = (at: Spot, r: number, color = BLUE): SVGTemplateResult =>
  svg`<circle cx=${F(at[0])} cy=${F(at[1] + r * 0.17)} r=${F(r)} fill="#24407c" opacity=".35" /><circle cx=${F(at[0])} cy=${F(at[1])} r=${F(r)} fill="#fff" stroke=${color} stroke-width=${F(clamp(r * 0.24, 1.3, 2.4))} />`;

/** Red and orange stay on the white, where they are seen. */
const signColor = (d: LiveDressDraw, plain: LivePlain): string => (plain.tone === "open" || plain.tone === "bad" ? d.color(plain.tone) : BLUE);
const lump = (d: LiveDressDraw, icon: string, side: number, color: string, dipped = false): TemplateResult =>
  html`<i class="g clay" style=${`border-radius:50%${dipped ? `;background:${DIPPED};box-shadow:0 3px 7px #2a3f6a80,0 0 0 .7px #173a92` : ""}`}></i>${art(side, side, svg`<circle cx=${F(side / 2)} cy=${F(side / 2)} r=${F(side / 2 - Math.max(2.5, side * 0.1))} fill="none" stroke=${dipped ? "#fff" : color} stroke-width="1.3" stroke-opacity=${dipped ? 0.55 : 0.8} />`)}<span class="ki" style=${`color:${dipped ? "#fff" : color}`}>${d.symbol(icon, side * 0.4)}</span>`;

const PORCELAIN: Craft = {
  pad: [15, 10],
  knobSide: [43, 34],
  row: "small",
  disc: true,
  mark: (d, plain, side) => lump(d, plain.icon, side, plain.tone === "rest" || plain.isGone ? d.color("soft") : signColor(d, plain), plain.tone !== "rest" && plain.tone !== "open" && plain.tone !== "bad" && !plain.isGone),
  knob: (d, plain, side) => lump(d, plain.icon, side, signColor(d, plain)),
  seat: () => html`<i class="g dent"></i>`,
  key(d, button, side) {
    if (isMove(button) && !isFull(button)) return html`<span class="ki">${glyph(d, button, side, 0.48)}</span>`;
    return html`<i class="g clay" style=${`border-radius:50%${button.isOn === true ? `;background:${DIPPED}` : ""}`}></i><span class="ki" style=${`color:${button.isOn === true ? "#fff" : BLUE}`}>${glyph(d, button, side, 0.4)}</span>`;
  },
  bar: (_, share, room) => html`<i class="d" style=${`left:0;width:${F(room)}px;top:4.3px;height:1.5px;border-radius:1px;background:#1b3f9c4d`}></i><i class="d" style=${`left:0;top:2.5px;height:5px;border-radius:3px;width:${F(clamp(share, 0, 1) * room)}px;background:linear-gradient(90deg,#4d74cc,${BLUE})`}></i>`,
  // A picture as it is painted on a tile: in blue alone, inside two rims.
  cover: (_, inside, side) => {
    const r = Math.min(20, side * 0.23);
    return html`<span class="im" style=${`inset:0;border-radius:${F(r)}px;background:#e6ecf6;color:${BLUE}`}><span class="im blue" style="inset:0">${inside}</span><i class="g" style="background:#1b3f9c;mix-blend-mode:screen"></i><i class="g" style=${`border-radius:inherit;box-shadow:inset 0 0 0 1.5px ${BLUE},inset 0 0 0 ${side > 40 ? 4 : 3}px #f5f8fb,inset 0 0 0 ${side > 40 ? 5 : 3.8}px #1b3f9cb0`}></i></span>`;
  },
  over: { dial: [5, 4], clock: [5, 4] },
  inside: (d, round, r) => (round === "dial" ? { size: Math.min(r * pick(d, 0.73, 0.8), 92), room: r * 1.22 } : { size: Math.min(r * pick(d, 0.5, 0.56), 70), room: r * 1.22 }),
  dial(d, plain, kind, r) {
    const q = r - r * 0.18;
    const steps = r > 24 ? 30 : 12;
    let scale = "";
    for (let i = 0; i <= steps; i++) scale += dab(q, turn(i / steps), i % (steps / 6) === 0 ? r * 0.18 : r * 0.1, Math.max(0.8, r * (i % (steps / 6) === 0 ? 0.05 : 0.03)));
    const heat = heatOf(plain, kind);
    // Where it is while nothing moves it: a thick dab.
    const here = !plain.isGone && kind.now !== undefined && heat === undefined ? dab(q, turn(kind.now), r * 0.3, Math.max(1.4, r * 0.075)) : "";
    return art(1, 1, [svg`${plate(d, r)}<g fill=${BLUE}><path d=${scale} opacity=".8" />${heat === undefined ? nothing : svg`<path d=${arc(0, 0, q, heat[0], heat[1])} fill="none" stroke=${BLUE} stroke-width=${F(r * 0.115)} stroke-linecap="round" />`}<path d=${here} /></g>`, ...aims(plain, kind).map((one) => bead(spot(0, 0, q, turn(one)), clamp(r * 0.155, 3.6, 13)))]);
  },
  clock(d, plain, kind, r) {
    const q = r - r * 0.18;
    const n = r > 48 ? 40 : r > 24 ? 24 : 16;
    const left = plain.isGone ? 0 : Math.ceil(clamp(kind.left ?? 0, 0, 1) * n - 0.01);
    let on = "", off = "";
    for (let i = 0; i < n; i++) {
      const one = dab(q, ((i + 0.5) * 360) / n, r * 0.24, r * (n === 40 ? 0.07 : n === 24 ? 0.095 : 0.13));
      if (i < n - left) off += one; else on += one;
    }
    return art(1, 1, svg`${plate(d, r)}<path d=${off} fill=${BLUE} opacity=".17" /><path d=${on} fill=${kind.isRunning || plain.tone !== "rest" ? "#234ba9" : "#7d96cf"} />`);
  },
  chart(d, plain, kind, { top, small }) {
    const { w, h } = d.box;
    const { m, r } = rimOf(d);
    const [far, near, clip] = [d.id("far"), d.id("near"), d.id("rim")];
    const color = signColor(d, plain);
    if (small) {
      const at = { x: 1, y: top, w: Math.min(pick(d, 92, 52), w * 0.27) - 6, h: h * 0.42 };
      if (kind.isBars === true) return art(w, h, svg`<path d=${barsOf(kind.values, { ...at, h: h - top * 2 })} fill="#3b64c2" />`);
      const runs = runsOf(kind.values, at);
      const end = lastOf(runs);
      return art(w, h, [svg`<defs><linearGradient id=${far} x2="0" y2="1"><stop stop-color="#6d8fdb" /><stop offset="1" stop-color="#c9d7f3" stop-opacity="0" /></linearGradient></defs>${runs.map((run) => svg`<path d=${`${curve(run)}L${F(run.at(-1)![0])} ${F(h * 0.84)}L${F(run[0]![0])} ${F(h * 0.84)}z`} fill=${`url(#${far})`} /><path d=${curve(run)} fill="none" stroke=${BLUE} stroke-width="1.8" stroke-linejoin="round" />`)}`, end === undefined ? nothing : bead(end, 3.4, color)]);
    }
    const defs = svg`<defs><clipPath id=${clip}><rect x=${F(m)} y=${F(m)} width=${F(w - 2 * m)} height=${F(h - 2 * m)} rx=${F(r)} /></clipPath><linearGradient id=${far} x2="0" y2="1"><stop stop-color="#2b55b5" /><stop offset=".3" stop-color="#6d8fdb" /><stop offset="1" stop-color="#c9d7f3" /></linearGradient><linearGradient id=${near} x2="0" y2="1"><stop stop-color=${BLUE} /><stop offset=".55" stop-color="#4c72c9" /><stop offset="1" stop-color="#8aa7e2" /></linearGradient></defs>`;
    if (kind.isBars === true) {
      const marked = kind.marks.length > 0 && h >= pick(d, 150, 110);
      const at = { x: m + pick(d, 9, 5), y: top + 2, w: w - 2 * m - pick(d, 18, 10), h: h - m - top - pick(d, 10, 6) - (marked ? pick(d, 18, 14) : 0) };
      const last = lastBar(kind.values);
      return html`${art(w, h, svg`${defs}<path d=${barsOf(kind.values, at, (i) => i !== last, 3)} fill="#7f9ddf" /><path d=${barsOf(kind.values, at, (i) => i === last, 3)} fill=${color === BLUE ? "#234ba9" : color} />${rim(d, m - 1, r + 1)}`)}${marked ? marksOf(d, kind.marks, { x: at.x, y: at.y + at.h + 1, w: at.w, h: pick(d, 18, 14) }) : nothing}`;
    }
    const at = { x: m, y: top + 7, w: w - 2 * m - pick(d, 9, 6), h: 0 };
    at.h = Math.max(4, h - pick(d, 34, 18) - at.y);
    const runs = runsOf(kind.values, at);
    const end = lastOf(runs);
    // The hills behind go down to the rim, the near ones half as high.
    const hill = (run: readonly Spot[], part: number, sway: number) => {
      const line: Spot[] = run.map(([x, y], i) => [x, h - (h - y) * part + sway * Math.sin(i * 0.5)]);
      const right = Math.abs(run.at(-1)![0] - (at.x + at.w)) < 1 ? w - m : run.at(-1)![0];
      return `${curve(line)}L${F(right)} ${F(line.at(-1)![1])}V${F(h)}H${F(run[0]![0])}z`;
    };
    return art(w, h, [svg`${defs}<g clip-path=${`url(#${clip})`}>${runs.map((run) => svg`<path d=${hill(run, 1, 0)} fill=${`url(#${far})`} /><path d=${hill(run, 0.52, Math.min(pick(d, 4, 2), at.h * 0.09))} fill=${`url(#${near})`} opacity=".75" /><path d=${curve(run)} fill="none" stroke=${BLUE} stroke-width="1.8" stroke-linejoin="round" />`)}</g>${rim(d, m - 1, r + 1)}`, end === undefined ? nothing : bead(end, pick(d, 7, 5), color)]);
  },
};

/** Blue glaze that rises in a painted frame. The words are blue over it and
 * white in it. */
function glazeLevel(plain: LivePlain, d: LiveDressDraw): TemplateResult {
  const { w, h } = d.box;
  const { m, r } = rimOf(d);
  const s = said(plain);
  const [W, H] = [w - m * 2, h - m * 2];
  const pad = Math.min(pick(d, 13, 7), W * 0.1);
  const share = levelOf(plain);
  const keySide = pick(d, 38, 31);
  const keys = h >= pick(d, 145, 96) && W - pad * 2 >= pick(d, 130, 78) ? keysFor(plain, W * 0.5, keySide, 8, 2) : [];
  const room = W - pad * 2 - (keys.length === 0 ? 0 : keys.length * (keySide + 8));
  const high = H * share;
  const foot = pad - 1;
  // On a flat tile the edge of the glaze would run through the words: they
  // stand whole on its larger side, the value beside the name if it is thin.
  const flat = w > h * 1.5 && h < pick(d, 100, 80) && share > 0 && share < 1;
  const under = share >= 0.5;
  const clear = (under ? high : H - high) - pick(d, 9, 6);
  const said2 = (color: string) => {
    const tone = plain.tone === "bad" || plain.tone === "open" ? d.color(plain.tone) : undefined;
    const value = { part: "value" as const, text: s.value, unit: s.unit, size: Math.min(sizeOf(d, "value") * (h > pick(d, 170, 105) && w > pick(d, 140, 90) ? 1.4 : 1), h * 0.3), color: color === "#fff" ? color : tone ?? color, least: 0.45 };
    const name = { part: "name" as const, text: s.name, color, two: h > w * 0.9, rank: 1 };
    const block = stack(PORCELAIN, d, [value, name, { part: "small", text: h > pick(d, 120, 84) ? s.line : "", color, rank: 2 }], room, H * 0.7);
    if (!flat || high <= foot || high >= foot + block.high + 2) return put(pad, H - foot - block.high, room, block.high, block.body);
    const at = (one: number) => (under ? H - high + (high - one) / 2 + 1 : (H - high - one) / 2);
    if (clear >= block.high * 0.85) {
      const both = stack(PORCELAIN, d, [value, name], room, clear);
      return put(pad, at(both.high), room, both.high, both.body);
    }
    const wideValue = Math.min(room * 0.55, wide(d, whole(s), value.size, "value") + 8);
    const [left, right] = [stack(PORCELAIN, d, [name], room - wideValue, clear), stack(PORCELAIN, d, [value], wideValue, clear)];
    return html`${put(pad, at(left.high), room - wideValue, left.high, left.body)}${put(pad + room - wideValue, at(right.high), wideValue, right.high, html`<div class="f" style="justify-content:flex-end">${right.body}</div>`)}`;
  };
  return html`${put(m, m, W, H, html`${said2(BLUE)}<div class="d" style=${`left:0;right:0;bottom:0;height:${F(high)}px;overflow:hidden`}><div class="d" style=${`left:0;right:0;bottom:0;height:${F(H)}px;background:linear-gradient(#5d83d6,#2f58b8 50%,#173a92)`}>${said2("#fff")}</div>
      ${share <= 0 ? nothing : html`<i class="d" style="left:0;right:0;top:0;height:12px;background:linear-gradient(#12307ecc,#12307e55 25%,#12307e00)"></i><svg class="d" style="left:0;top:0" width=${F(W)} height="6" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true"><path d="M0-1V2.5Q12 .6 26 2.2T52 1.5T78 2.9T100 1.2V-1z" fill="#f8fafc" /></svg>`}</div>`, `border-radius:${F(r)}px;overflow:hidden`)}
    ${art(w, h, rim(d, m - 1, r + 1))}${keys.map((one, i) => put(w - m - pad - (keys.length - i) * (keySide + 8) + 8, m + pad, keySide, keySide, PORCELAIN.key(d, one, keySide)))}`;
}

export const porcelainDress: LiveDressStill = {
  id: "porcelain",
  styles: `${craftCss("porcelain")}
  .dx-porcelain .clay { background: ${CLAY}; box-shadow: 0 3px 7px #2a3f6a80, 0 0 0 .7px #b9c4d4, inset 0 -2px 4px #93a5c066; }
  .dx-porcelain .dent { border-radius: 50%; box-shadow: inset 0 2px 4px #7f93b38c, inset 0 -1px 1px #fff; }
  .dx-porcelain .blue { filter: grayscale(1) contrast(1.15) brightness(1.12); }
  .dx-porcelain .rule { box-shadow: inset 0 1px #1b3f9c40; }
`,
  ground: basicGround,
  frame: (d) => {
    const edge = pick(d, 6, 4.5);
    return html`<i class="g" style=${`border:${edge}px solid #f1f4f8;border-radius:${d.radius}px;box-shadow:inset 0 2px 3px #fff,inset 0 -2px 4px #a9b6c999`}></i>${art(d.box.w, d.box.h, rim(d, edge - 0.6, Math.max(2, d.radius - edge)))}`;
  },
  tile: (plain, d) => craftTile(PORCELAIN, glazeLevel, plain, d),
  page: (d) => html`<i class="g" style=${`background:radial-gradient(120% 60% at 20% 0,#dfe5ee,transparent 70%),${d.color("page")}`}></i>`,
};
