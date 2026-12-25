// The style "ink": white words and thin lines on black. Every line is a value.
// The mock's drawing is in the app repo,
// docs/more-looks-mocks-2026-12/tiles/stylesa.js; where things stand on a tile
// is in paper.ts.

import { type SVGTemplateResult, type TemplateResult, html, nothing, svg } from "lit";
import { clamp } from "../kit.js";
import type { LiveDressDraw, LiveDressStill } from "./index.js";
import {
  type Craft, F, aims, arc, art, barsOf, craftCss, craftTile, curve, glyph, heatOf, isMove, lastBar, lastOf, levelOf, lineHigh, marksOf, pick, put, runsOf, said, spot, stack, tick, turn, whole,
} from "./craft.js";
import { basicGround, fitWords, sizeOf, wide, words } from "./parts.js";
import type { LivePlain } from "./plain.js";

/** The one color there is: open and danger. */
const lineColor = (d: LiveDressDraw, plain: LivePlain): string => (plain.tone === "open" || plain.tone === "bad" ? d.color(plain.tone) : "#fff");

const ring = (side: number, more: { color?: string; opacity?: number; fill?: string } = {}): SVGTemplateResult =>
  svg`<circle cx=${F(side / 2)} cy=${F(side / 2)} r=${F(side / 2 - 0.7)} fill=${more.fill ?? "none"} stroke=${more.color ?? "#fff"} stroke-opacity=${more.opacity ?? 1} stroke-width="1.1" />`;

/** The signs of a player as thin lines. */
const THIN: Readonly<Record<string, string>> = {
  "pause.fill": "M17 13v18M27 13v18", "play.fill": "M17 12.5L31 22 17 31.5z", "forward.fill": "M15 13.5L27 22 15 30.5zM30.5 13v18", "backward.fill": "M29 13.5L17 22 29 30.5zM13.5 13v18", minus: "M15 22h14", plus: "M15 22h14M22 15v14", xmark: "M16.5 16.5l11 11M27.5 16.5l-11 11",
};

const INK: Craft = {
  pad: [15, 9],
  knobSide: [38, 31],
  spare: 0.9,
  mark: (d, plain, side) => {
    const on = plain.tone !== "rest" && !plain.isGone;
    return html`${art(side, side, ring(side, { color: lineColor(d, plain), opacity: on ? 1 : 0.32 }))}<span class="ki" style=${`color:${on ? lineColor(d, plain) : "#fff"}`}>${d.symbol(plain.icon, side * 0.42)}</span>`;
  },
  // A key's slot in a round lock: upright is shut, across is open.
  knob: (d, plain, side) => {
    const share = plain.kind.is === "slide" ? clamp(plain.kind.share, 0, 1) : 0;
    const color = lineColor(d, plain);
    return art(side, side, [ring(side, { color, fill: "#000" }), svg`<path d=${`M${F(side / 2)} ${F(side * 0.28)}V${F(side * 0.72)}`} stroke=${color} stroke-width="1.2" transform=${`rotate(${F(share * 90)} ${F(side / 2)} ${F(side / 2)})`} />`]);
  },
  seat: (_, side) => art(side, side, ring(side, { opacity: 0.28 })),
  key(d, button, side) {
    const thin = THIN[button.icon ?? ""];
    const bare = isMove(button) || button.icon === "pause.fill" || button.icon === "play.fill";
    const mark = thin === undefined ? html`<span class="ki">${glyph(d, button, side, 0.4)}</span>` : html`<svg class="g" width=${F(side)} height=${F(side)} viewBox="0 0 44 44" fill="none" stroke="#fff" stroke-width=${F((1.25 * 44) / side)} stroke-linejoin="round" aria-hidden="true"><path d=${thin} /></svg>`;
    return html`${bare ? nothing : art(side, side, ring(side, { opacity: button.isOn === true ? 1 : 0.36 }))}${mark}`;
  },
  bar: (_, share, room) => art(room, 10, svg`<path d=${`M0 5H${F(room)}`} stroke="#fff" stroke-opacity=".3" /><path d=${`M0 5H${F(share * room)}`} stroke="#fff" stroke-width="1.4" />`),
  cover: (_, inside, side) => html`<span class="im" style=${`inset:0;border-radius:${F(Math.min(12, side * 0.16))}px;color:#fff`}>${inside}<i class="g" style="border:1px solid #ffffff38;border-radius:inherit"></i></span>`,
  over: { dial: [7, 5], clock: [8, 5] },
  inside: (d, round, r) => (round === "dial" ? { size: Math.min(r * pick(d, 0.83, 0.88), 110), room: r * 1.5 } : { size: Math.min(r * pick(d, 0.68, 0.74), 96), room: r * 1.6 }),
  dial(_, plain, kind, r) {
    const heat = heatOf(plain, kind);
    return art(1, 1, svg`<g fill="none" stroke="#fff"><path d=${arc(0, 0, r, -135, 135)} stroke-opacity=".32" /><path d=${heat === undefined ? "" : arc(0, 0, r, heat[0], heat[1])} stroke-width=${r > 44 ? 2 : 1.6} />
      <path d=${plain.isGone || kind.now === undefined ? "" : tick(0, 0, r - r * 0.13, r + r * 0.06, turn(kind.now))} stroke-width="1.2" />
      ${aims(plain, kind).map((one) => { const [x, y] = spot(0, 0, r, turn(one)); return svg`<circle cx=${F(x)} cy=${F(y)} r=${F(clamp(r * 0.086, 3, 7))} fill="#000" stroke-width="1.3" />`; })}</g>`);
  },
  clock(_, plain, kind, r) {
    const left = plain.isGone ? 0 : clamp(kind.left ?? 0, 0, 1) * 360;
    const on = kind.isRunning || plain.tone !== "rest" ? 1 : 0.55;
    return art(1, 1, svg`<g fill="none" stroke="#fff"><circle r=${F(r)} stroke-opacity=".22" /><path d=${arc(0, 0, r, 360 - left, 360)} stroke-width="1.2" stroke-opacity=${on} />${left > 0 && left < 360 ? svg`<path d=${tick(0, 0, r * 0.88, r * 1.12, 360 - left)} stroke-width="1.2" />` : nothing}</g>`);
  },
  chart(d, plain, kind, { top, small }) {
    const { w, h } = d.box;
    const room = small ? Math.min(pick(d, 92, 52), w * 0.27) : w - pick(d, 18, 11);
    const at = { x: 0, y: top + 6, w: small ? room - 4 : room, h: h - top - (small ? h * 0.2 + 6 : pick(d, 22, 15)) };
    const color = lineColor(d, plain);
    if (kind.isBars === true) {
      const pad = small ? 0 : pick(d, 15, 9);
      const marked = !small && kind.marks.length > 0 && h >= pick(d, 170, 125);
      const bars = { x: pad, y: at.y, w: w - pad * 2, h: h - top - pick(d, 14, 9) - (marked ? pick(d, 18, 14) : 0) };
      const last = lastBar(kind.values);
      const part = small ? { ...at, x: 0 } : bars;
      return html`${art(w, h, svg`<path d=${barsOf(kind.values, part, (i) => i !== last, 0)} fill="#fff" fill-opacity=".34" /><path d=${barsOf(kind.values, part, (i) => i === last, 0)} fill=${color} />`)}${marked ? marksOf(d, kind.marks, { x: pad, y: bars.y + bars.h + 2, w: bars.w, h: pick(d, 18, 14) }) : nothing}`;
    }
    const runs = runsOf(kind.values, at);
    const end = lastOf(runs);
    return art(w, h, [svg`${runs.map((run) => svg`<path d=${curve(run)} fill="none" stroke="#fff" stroke-width="1.2" stroke-linejoin="round" />`)}`, end === undefined ? nothing : svg`<circle cx=${F(end[0])} cy=${F(end[1])} r=${small ? 3 : pick(d, 4.5, 3.5)} fill="#000" stroke=${color} stroke-width="1.3" />`]);
  },
};

/** A horizon that rises with the level, and the value stands on it. */
function inkLevel(plain: LivePlain, d: LiveDressDraw): TemplateResult {
  const { w, h } = d.box;
  const s = said(plain);
  const pad = Math.min(w * 0.1, pick(d, ...INK.pad));
  const room = w - pad * 2;
  const color = plain.tone === "bad" || plain.tone === "open" ? d.color(plain.tone) : undefined;
  const foot = stack(INK, d, [{ part: "name", text: s.name, two: h > w * 1.2 }, { part: "small", text: h >= pick(d, 120, 84) ? s.line : "", rank: 1 }], room, h * 0.36);
  const base = h - foot.high - pick(d, 17, 9);
  const percent = s.value.endsWith("%");
  const number = percent ? s.value.slice(0, -1) : s.value;
  // As wide as it ever gets, so the words do not jump while it slides.
  const widest = percent ? "100" : number;
  const least = base * 0.84;
  const fit = fitWords(d, widest, room * (percent ? 0.76 : s.unit === "" ? 1 : 0.7), Math.min(sizeOf(d, "big") * (h > pick(d, 170, 105) ? 1.25 : 1), least), "big", 0.3);
  const high = lineHigh(d, "big", fit.size);
  const y0 = high + pick(d, 5, 2);
  const y = base - Math.max(0, base - y0) * levelOf(plain);
  const unit = percent ? "%" : s.unit;
  const isWords = /[^\d.,:?-]/.test(number);
  return html`${put(0, y, w, 1, "", `background:${plain.isGone ? "#ffffff80" : "#fff"}`)}
    <div class="d f" style=${`left:${F(pad - 1)}px;top:${F(y - high - 1)}px;height:${F(high)}px;align-items:baseline;gap:${F(fit.size * 0.1)}px`}>${words(d, "big", isWords ? s.value : number, room, { size: isWords ? Math.min(fit.size, least * 0.7) : fit.size, least: 0.3, style: `line-height:${F(high)}px`, ...(color === undefined ? {} : { color }) })}
      ${unit === "" || isWords ? nothing : words(d, "name", unit, room * 0.3, { size: Math.max(fit.size * 0.38, pick(d, 13, 11)), color: "var(--soft)" })}</div>
    ${put(pad, base + pick(d, 9, 4), room, foot.high, foot.body)}`;
}

/** Only words and a hairline at the foot: the cover would be the one picture. */
function inkPlayer(plain: LivePlain, d: LiveDressDraw): TemplateResult | undefined {
  const { kind } = plain;
  const { w, h, low } = d.box;
  if (kind.is !== "player" || low || h >= pick(d, 130, 84) || w < pick(d, 230, 150)) return undefined;
  const s = said(plain);
  const isSong = !plain.isGone && (kind.isPlaying || s.line !== "" || kind.share !== undefined);
  const pad = pick(d, 18, 12);
  const side = pick(d, 44, 34);
  const n = Math.min(2, plain.buttons.length);
  const room = w - pad - 12 - n * side - 8;
  const sub = isSong ? [s.line, s.name].filter((one) => one !== "").join(", ") : whole(s);
  const block = stack(INK, d, [{ part: "value", text: isSong ? s.value : s.name }, { part: "small", text: wide(d, sub, sizeOf(d, "small")) * 0.8 <= room ? sub : s.line, rank: 1 }], room, h - 26);
  return html`${put(pad, (h - block.high) / 2 - pick(d, 5, 2), room, block.high, block.body)}
    ${plain.buttons.slice(0, n).map((one, i) => put(w - 10 - (n - i) * side, (h - side) / 2, side, side, INK.key(d, one, side)))}
    ${kind.share === undefined || plain.isGone ? nothing : put(pad, h - pick(d, 17, 10), w - pad * 2, 10, INK.bar(d, kind.share, w - pad * 2))}`;
}

export const inkDress: LiveDressStill = {
  id: "ink",
  styles: `${craftCss("ink")}
  .dx-ink .rule { box-shadow: inset 0 1px #ffffff2e; }
  .dx-ink .w-unit { color: var(--soft); }
`,
  ground: basicGround,
  frame: (d) => html`<i class="g" style=${`box-shadow:inset 0 0 0 2px #000,inset 0 0 0 3px #ffffffb0;border-radius:${d.radius}px`}></i>`,
  tile: (plain, d) => inkPlayer(plain, d) ?? craftTile(INK, inkLevel, plain, d),
  page: (d) => html`<i class="g" style=${`background:${d.color("page")}`}></i>`,
};
