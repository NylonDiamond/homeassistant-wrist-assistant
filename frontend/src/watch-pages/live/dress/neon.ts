// The style "neon" for the stills: glass tubes on a dark brick wall. The mock's
// drawing is in the app repo, docs/more-looks-mocks-2026-12/tiles/stylesb.js.

import { type TemplateResult, html, nothing, svg } from "lit";
import { clamp, rgbCss } from "../kit.js";
import { type Mood, type Rect, type Skin, type Svg, arc, box, compose, cover, curveOf, disc, isBar, isFigures, isLamp, mix, moodOf, pick, placesIn, polar, r1, round, say, shape, shareOf, sheet, shownValue, sign, thin, written, sayKey } from "./draw.js";
import type { LiveDressDraw, LiveDressStill } from "./index.js";
import { groundCss, rimCss, sizeOf, toneColor } from "./parts.js";
import type { LivePlain } from "./plain.js";

/** Each ring of the glow: how wide beside the tube, and how strong. */
const GLOW: readonly (readonly [number, number])[] = [[7, 0.035], [5.6, 0.045], [4.4, 0.06], [3.3, 0.09], [2.4, 0.14], [1.7, 0.24]];
/** The same round letters 30 high. */
const HALO: readonly (readonly [number, number])[] = [[19, 0.035], [15, 0.045], [11, 0.06], [8, 0.09], [5.5, 0.13], [3.5, 0.22]];

/** A glass tube: lit with its light round it, or cold with its shadow. */
function tube(d: string, color: string, isLit = true, width = 3.2, dash = ""): Svg {
  if (d === "") return nothing;
  const one = (c: string, w: number, opacity = 1, move = "") => svg`<path d=${d} stroke=${c} stroke-width=${r1(w)} opacity=${opacity} transform=${move || nothing} />`;
  const body = isLit
    ? svg`${GLOW.map(([k, o]) => one(color, width * k, o))}${one(color, width)}${one(mix(color, "#ffffff", 0.82), width * 0.42)}`
    : svg`${one("#000", width, 0.5, "translate(1.5 2.5)")}${one("#4b4448", width)}${one("#8d868c", width * 0.28, 0.7, "translate(-.5 -.5)")}`;
  return svg`<g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray=${dash || "none"}>${body}</g>`;
}

/** A lamp's own color as a gas would glow. */
const vivid = (rgb: readonly number[]): string => {
  const most = Math.max(...rgb, 1), least = Math.min(...rgb);
  return mix(rgbCss(rgb.map((c) => clamp(((c - least * 0.45) / (most - least * 0.45)) * 255, 0, 255))), "#ffffff", 0);
};

interface Gas { tube: string; words: string }
function gasOf(plain: LivePlain, d: LiveDressDraw, mood: Mood): Gas {
  if (plain.light !== undefined && mood === "on") { const own = vivid(plain.light); return { tube: own, words: mix(own, "#ffffff", 0.18) }; }
  return { tube: d.color("line", mood), words: d.color("ink", mood) };
}

function neonSkin(plain: LivePlain, d: LiveDressDraw): Skin {
  const p = (phone: number, watch: number) => pick(d, phone, watch);
  const mood = moodOf(plain), isLit = mood !== "off";
  const gas = gasOf(plain, d, mood);
  const thick = p(3.2, 2.3);
  /** The light on the wall. */
  const wall = (name: string, x: number, y: number, r: number, color: string, strong: number): Svg =>
    svg`<defs>${round(d.id(name), x, y, r, [0, color, strong], [0.45, color, strong * 0.42], [1, color, 0])}</defs><rect width=${r1(d.box.w)} height=${r1(d.box.h)} fill=${`url(#${d.id(name)})`} />`;
  const word: Skin["word"] = (part, text, x, y, room, o) => {
    const color = o.color ?? (part === "small" ? d.color("soft") : d.color("ink"));
    if (o.lit !== true) return say(d, part, text, x, y, room, { ...o, color });
    if (!isLit) return say(d, part, text, x, y, room, { ...o, color: "#a89fa4", least: o.least ?? 0.7 });
    const said = say(d, part, text, x, y, room, { ...o, color: mix(gas.words, "#ffffff", 0.8), least: o.least ?? 0.7 });
    const k = said.size / 30;
    return { ...said, body: svg`${HALO.map(([w, a]) => written(part, said.words, x, y, said.size, gas.words, { ...o, ghost: `stroke:${gas.words};stroke-width:${r1(w * k)}px;stroke-linejoin:round;opacity:${a}` }))}${written(part, said.words, x, y, said.size, gas.words, { ...o, ghost: `stroke:${gas.words};stroke-width:${r1(1.7 * k)}px` })}${said.body}` };
  };
  /** A sign bent of glass, or its cold shape. */
  const glyph = (name: string, x: number, y: number, size: number, color: string, on = isLit): Svg =>
    (on ? sign(d, name, x, y, size, mix(color, "#ffffff", 0.72), `filter:drop-shadow(0 0 1.5px ${color}) drop-shadow(0 0 ${r1(size * 0.2)}px ${color})`) : sign(d, name, x, y, size, "#8f868b"));

  const lamp = (r: Rect): Svg => {
    const kind = plain.kind as Extract<LivePlain["kind"], { is: "level" }>;
    const share = isLit ? (kind.share ?? 1) : 0, R = Math.min(r.w, r.h * 1.06) / 2;
    const k = R / 36, x = r.x + r.w / 2, y = r.y + r.h / 2 + 2 * k;
    const spokes = (isLamp(plain) ? 9 : 12), from = isLamp(plain) ? -120 : -180, step = isLamp(plain) ? 30 : 30;
    const ray = (i: number) => `M${polar(x, y - 3 * k, 25 * k, from + i * step)}L${polar(x, y - 3 * k, 34 * k, from + i * step)}`;
    const rays = Array.from({ length: spokes }, (_, i) => i);
    const isOn = (i: number) => isLit && share > i / spokes + 0.03;
    const b = 1.12;
    const bulb = `M${r1(x - 7 * k)} ${r1(y + 17 * k)}C${r1(x - 7 * k)} ${r1(y + 10 * k)} ${r1(x - 14 * k * b)} ${r1(y + 8 * k)} ${r1(x - 14 * k * b)} ${r1(y - 3 * k)}A${r1(14 * k * b)} ${r1(14 * k * b)} 0 0 1 ${r1(x + 14 * k * b)} ${r1(y - 3 * k)}C${r1(x + 14 * k * b)} ${r1(y + 8 * k)} ${r1(x + 7 * k)} ${r1(y + 10 * k)} ${r1(x + 7 * k)} ${r1(y + 17 * k)}`;
    const w = clamp(thick * k * 1.05, 1.6, 5);
    return svg`${isLit ? wall("w", x, y, R * 2.6, gas.tube, 0.14 + share * 0.38) : nothing}${isLamp(plain) ? svg`${tube(bulb, gas.tube, isLit, w)}${tube(`M${r1(x - 6 * k)} ${r1(y + 23.5 * k)}h${r1(12 * k)}`, "#ff6a4d", isLit, w * 0.92)}` : glyph(plain.icon, x, y - 3 * k, 27 * k, gas.tube)}${tube(rays.filter((i) => !isOn(i)).map(ray).join(""), "", false, w * 0.9)}${tube(rays.filter(isOn).map(ray).join(""), mix(gas.tube, "#ffffff", 0.4), true, w * 0.9)}`;
  };
  const dial = (r: Rect, held: boolean): Svg => {
    const kind = plain.kind as Extract<LivePlain["kind"], { is: "dial" }>;
    const R = Math.min(r.w / 2 - 4, r.h / 1.74 - 2), x = r.x + r.w / 2, y = r.y + (r.h + R * 0.26) / 2;
    const a = (v: number) => -135 + 270 * clamp(v, 0, 1);
    const now = isLit ? kind.now : undefined, goal = isLit ? kind.target : undefined;
    const lo = Math.min(now ?? goal ?? 0, goal ?? now ?? 0), hi = Math.max(now ?? goal ?? 0, goal ?? now ?? 0);
    const w = clamp((thick * R) / p(41, 25), 2, 5);
    const moves = hi - lo > 0.012;
    const size = Math.min(R * 0.84, sizeOf(d, "big") * 1.7);
    return svg`${isLit ? wall("w", x, y, R * 1.9, gas.tube, moves ? 0.36 : 0.2) : nothing}${tube(arc(x, y, R, a(isLit ? hi : 0) + (hi > 0 ? 9 : 0), 135), "", false, w)}${isLit ? svg`${tube(arc(x, y, R, -135, a(lo) - (moves ? 5 : 0)), gas.words, true, w)}${moves ? tube(arc(x, y, R, a(lo) + 3, a(hi) + 1), gas.tube, true, w * 1.35) : nothing}` : nothing}${held ? word("big", shownValue(plain), x, y + size * 0.35, R * 1.55, { at: "middle", size, unit: plain.unit.startsWith("°") ? "°" : plain.unit, lit: true }).body : glyph(plain.icon, x, y, R * 0.8, gas.tube)}`;
  };
  /** A sign in a ring on the dark wall; the ring is lit as far as the thing is. */
  const badge: Skin["badge"] = (x, y, r) => {
    const share = shareOf(plain), w = p(2.8, 2);
    const at = 360 * clamp(share ?? 1, 0, 1);
    return svg`${isLit ? wall("b", x, y, r * 3, gas.tube, 0.34) : nothing}<circle cx=${r1(x)} cy=${r1(y)} r=${r1(r - w / 2)} fill="#120c0d" />${isLit && at < 359 ? tube(disc(x, y, r - w), "", false, w) : nothing}${tube(isLit ? arc(x, y, r - w, 0, Math.max(at, 1)) : disc(x, y, r - w), gas.tube, isLit, w)}${glyph(plain.icon, x, y, r * 0.9, gas.tube)}`;
  };
  /** Everything else is its sign, in a ring where it can be pressed. */
  const badgeLarge = (r: Rect): Svg => {
    const R = Math.min(r.w, r.h) / 2 - p(4, 2), x = r.x + r.w / 2, y = r.y + r.h / 2;
    if (plain.kind.is === "button" || plain.kind.is === "clock") return badge(x, y, R);
    if (plain.kind.is === "player") {
      const w = clamp(R * 0.05, 1.8, 3.6);
      return svg`${isLit ? wall("w", x, y, R * 2.4, gas.tube, 0.3) : nothing}${tube(disc(x, y, R), gas.tube, isLit, w)}${tube(`${arc(x, y, R * 0.72, 20, 120)}${arc(x, y, R * 0.72, 200, 300)}${arc(x, y, R * 0.5, 40, 150)}${arc(x, y, R * 0.5, 220, 330)}`, "#45e0d0", isLit, w * 0.8)}${tube(disc(x, y, R * 0.22), "#ffe9f5", isLit, w)}${cover(d, plain, { x: x - R * 0.86, y: y - R * 0.86, w: R * 1.72, h: R * 1.72 }, R)}`;
    }
    return svg`${isLit ? wall("w", x, y, R * 2.4, gas.tube, 0.34) : nothing}${glyph(plain.icon, x, y, R * 1.5, gas.tube)}`;
  };

  return {
    d, plain, pad: p(13, 9), at: "middle", cap: 0.69, holds: plain.kind.is === "dial", word, badge,
    art: (r, held) => (plain.kind.is === "level" ? lamp(r) : plain.kind.is === "dial" ? dial(r, held) : badgeLarge(r)),
    key: (key, x, y, r) => {
      const isMain = key.isMain === true || key.isOn === true, w = p(2.8, 2);
      const share = plain.kind.is === "player" && key.isMain === true ? plain.kind.share : undefined;
      const color = plain.kind.is === "player" ? gas.tube : isLit ? gas.tube : "#ffcf9a";
      const sign2 = isMain ? "#ffe9f5" : d.color("ink");
      return svg`<circle cx=${r1(x)} cy=${r1(y)} r=${r1(r - w / 2)} fill="#120c0dcc" />${isMain ? (share === undefined ? tube(disc(x, y, r - w), color, true, w) : svg`${tube(disc(x, y, r - w), "", false, w)}${tube(arc(x, y, r - w, 0, Math.max(1, 360 * clamp(share, 0, 1))), color, true, w)}`) : svg`<circle cx=${r1(x)} cy=${r1(y)} r=${r1(r - w)} fill="none" stroke="#8d868c" stroke-width=${p(1.4, 1.1)} />`}${key.icon !== undefined ? (isMain ? sign(d, key.icon, x, y, r * 0.8, sign2, `filter:drop-shadow(0 0 2px ${color})`) : sign(d, key.icon, x, y, r * 0.76, sign2)) : sayKey(d, key.word ?? "", x, y, r * 1.5, r * 0.72, d.color("ink"))}`;
    },
    chart: (r) => {
      const kind = plain.kind as Extract<LivePlain["kind"], { is: "chart" }>;
      if (kind.isBars === true) {
        const values = thin(kind.values, Math.floor(r.w / p(10, 7))), step = r.w / values.length, w = Math.min(step * 0.34, p(3.2, 2.3));
        const bar = (v: number | undefined, i: number) => (v === undefined ? "" : `M${r1(r.x + (i + 0.5) * step)} ${r1(r.y + r.h - w)}V${r1(r.y + (r.h - w * 1.5) * (1 - v))}`);
        const last = values.reduce<number>((most, v, i) => (v !== undefined && v > 0 ? i : most), -1);
        return svg`${wall("w", r.x + r.w / 2, r.y + r.h, r.w * 0.6, gas.tube, 0.24)}${tube(values.map((v, i) => ((v ?? 0) > 0.01 ? "" : bar(0.02, i))).join(""), "", false, w)}${tube(values.map((v, i) => ((v ?? 0) > 0.01 && i !== last ? bar(v, i) : "")).join(""), gas.tube, true, w)}${last < 0 ? nothing : tube(bar(values[last], last), "#ffe9f5", true, w)}`;
      }
      const places = placesIn(thin(kind.values, 24), { ...r, w: r.w - p(3, 2) });
      const last = places.filter((one) => one !== undefined).at(-1);
      if (last === undefined) return nothing;
      const [x, y] = last;
      return svg`${wall("w", x, y, Math.max(r.h * 1.5, p(80, 46)), gas.tube, 0.36)}${tube(curveOf(places), gas.tube, true, p(3, 2.2))}<circle cx=${r1(x)} cy=${r1(y)} r=${p(10, 7)} fill=${gas.tube} opacity=".35" /><circle cx=${r1(x)} cy=${r1(y)} r=${p(5, 3.6)} fill="#fff" />`;
    },
    slide: (r, arrows) => {
      const kind = plain.kind as Extract<LivePlain["kind"], { is: "slide" }>;
      const isWhole = r.w >= d.box.w - 1, m = isWhole ? p(8, 6) : p(4, 3);
      const x = r.x + r.h / 2 + (r.w - r.h) * kind.share, y = r.y + r.h / 2, R = r.h / 2 - m;
      const z = Math.min(p(7, 5), r.h * 0.16), step = z * 1.85;
      const many = arrows === undefined ? 0 : Math.min(3, Math.floor(arrows.w / step));
      const from = arrows === undefined ? 0 : arrows.x + arrows.w - many * step - (isWhole ? p(4, 2) : 0);
      const between = kind.share > 0.02 && kind.share < 0.98;
      return svg`${wall("w", x, y, Math.max(r.w * 0.42, r.h * 1.6), gas.tube, isLit ? 0.4 : 0)}${isWhole ? nothing : shape(box(r.x, r.y, r.w, r.h, r.h / 2), "#0d0a0bb0")}${isWhole ? nothing : svg`<path d=${box(r.x, r.y, r.w, r.h, r.h / 2)} fill="none" stroke="#4b4448" stroke-width="1.2" />`}${between ? tube(`M${r1(r.x + r.h / 2)} ${r1(y + R)}H${r1(x)}`, gas.tube, true, 2.4) : nothing}${Array.from({ length: many }, (_, i) => { const X = from + i * step; return svg`<g class="ch" style=${`animation-delay:${i * 0.2}s`}>${tube(`M${r1(X)} ${r1(y - z)}l${r1(z)} ${r1(z)}l${r1(-z)} ${r1(z)}`, gas.tube, isLit, p(2.6, 2))}</g>`; })}<circle cx=${r1(x)} cy=${r1(y)} r=${r1(R)} fill="#120c0d" />${tube(disc(x, y, R), gas.tube, isLit, p(3, 2.3))}${glyph(plain.icon, x, y, R * 0.96, gas.tube)}`;
    },
    loud: (r) => {
      const kind = plain.kind as Extract<LivePlain["kind"], { is: "player" }>;
      const share = clamp(kind.volume ?? kind.share ?? 0, 0, 1), step = p(11.5, 7.5), many = clamp(Math.floor(r.w / step), 4, 14);
      const bar = (i: number) => `M${r1(r.x + p(3, 2) + i * step)} ${r1(r.y + r.h - 2)}v${r1(-(0.22 + (0.72 * i) / (many - 1)) * Math.min(r.h - 4, p(40, 24)))}`;
      const all = Array.from({ length: many }, (_, i) => i), on = (i: number) => share * many > i + 0.2;
      return svg`${tube(all.filter((i) => !on(i)).map(bar).join(""), "", false, p(2.8, 2))}${tube(all.filter(on).map(bar).join(""), "#45e0d0", true, p(2.8, 2))}`;
    },
    row: (row, r) => (row.tone === "rest" ? nothing : svg`<path d=${`M${r1(r.x)} ${r1(r.y)}h${r1(r.w)}`} stroke="#ffffff1c" />`),
    rowColor: (row) => toneColor(d, row.tone, false),
  };
}

/** A clock is a tube all round the tile, that goes out as the time goes. */
function clockTile(plain: LivePlain, d: LiveDressDraw, skin: Skin): Svg {
  const kind = plain.kind as Extract<LivePlain["kind"], { is: "clock" }>;
  const { w, h } = d.box, bar = isBar(d);
  const i = pick(d, 9, 5), r = Math.max(5, d.radius - i + 1);
  const mood = moodOf(plain), color = d.color("line", mood === "off" ? "time" : mood);
  const left = plain.isGone ? 0 : (kind.left ?? (kind.isRunning ? 1 : 0)), isOn = mood !== "off";
  // From the top's middle, the way a clock goes.
  const x = w / 2, all = `M${r1(x)} ${i}H${r1(w - i - r)}a${r} ${r} 0 0 1 ${r} ${r}V${r1(h - i - r)}a${r} ${r} 0 0 1 ${-r} ${r}H${r1(i + r)}a${r} ${r} 0 0 1 ${-r} ${-r}V${r1(i + r)}a${r} ${r} 0 0 1 ${r} ${-r}H${r1(x)}`;
  const long = 2 * (w + h - 4 * i) - 8 * r + 2 * Math.PI * r, gone = (1 - left) * long;
  const thick = pick(d, 3, 2.2);
  const ring = svg`<defs>${round(d.id("w"), x, h * 0.45, Math.max(h * 0.75, w * 0.4), [0, color, isOn ? 0.26 : 0], [0.45, color, isOn ? 0.11 : 0], [1, color, 0])}</defs><rect width=${r1(w)} height=${r1(h)} fill=${`url(#${d.id("w")})`} />${tube(all, "", false, thick)}${left > 0.004 && (isOn || kind.isRunning) ? tube(all, color, true, thick, left > 0.996 ? "" : `0 ${r1(gone)} ${r1(long)}`) : nothing}`;
  const value = shownValue(plain);
  if (bar) {
    // Inside the tube.
    const inner = { ...d, box: { ...d.box, w: w - i * 2, h: h - i * 2 } };
    return svg`${ring}<g transform=${`translate(${i} ${i})`}>${compose({ ...neonSkin(plain, inner), pad: pick(d, 11, 7), badge: (bx, by, br) => sign(d, plain.icon, bx, by, br * 1.4, isOn ? d.color("ink", mood) : "#8f868b") })}</g>`;
  }
  const pad = i + pick(d, 11, 6), room = w - pad * 2;
  const keyR = pick(d, 20, 13.5), hasKeys = plain.buttons.length > 0 && h >= pick(d, 150, 92) && w >= pick(d, 105, 60);
  const keyRoom = hasKeys ? keyR * 2 + pick(d, 12, 6) : 0, free = h - pad * 1.6 - keyRoom;
  const ns = sizeOf(d, "name"), ss = sizeOf(d, "small");
  const names = free >= pick(d, 50, 34) ? 1 : 0, lines = plain.line !== "" && free >= pick(d, 78, 54) ? 1 : 0;
  const under = names * ns * 1.35 + lines * ss * 1.3;
  const size = Math.min(isFigures(value) ? room / 2.1 : room / 2.6, (free - under) * 1.05, pick(d, 74, 44));
  const said = skin.word("big", value, 0, 0, room, { at: "middle", size, lit: true });
  const high = said.size * 0.69 + under, top = (h - keyRoom - high) / 2, base = top + said.size * 0.69;
  const count = Math.min(plain.buttons.length, Math.floor((room + keyR * 0.6) / (keyR * 2.6)));
  return svg`${ring}${skin.word("big", value, x, base, room, { at: "middle", size, lit: true }).body}${names === 0 ? nothing : skin.word("name", plain.name, x, base + ns * 1.3, room, { at: "middle" }).body}${lines === 0 ? nothing : skin.word("small", plain.line, x, base + ns * 1.3 + ss * 1.3, room, { at: "middle" }).body}${hasKeys ? plain.buttons.slice(0, count).map((key, n) => skin.key(key, x + (n - (count - 1) / 2) * keyR * 2.6, h - i - pick(d, 11, 6) - keyR, keyR)) : nothing}`;
}

export const neonDress: LiveDressStill = {
  id: "neon",
  styles: `
    .dx-neon .ch { animation: dx-neon-ch 1.5s infinite; }
    @keyframes dx-neon-ch { 0%, 70%, 100% { opacity: .4; } 25% { opacity: 1; } }
  `,
  ground: (d) => html`<i class="g" style=${`background:${groundCss(d)};box-shadow:${rimCss(d.look.parts.rim)};border-radius:${d.radius}px`}></i>`,
  frame: (d) => {
    const { w, h } = d.box, i = pick(d, 7, 5), r = Math.max(4, d.radius - i);
    return sheet(d, svg`<path d=${`M0 0H${r1(w)}V${r1(h)}H0z${box(i, i, w - i * 2, h - i * 2, r)}`} fill-rule="evenodd" fill="#120c0d" />${tube(box(i, i, w - i * 2, h - i * 2, r), d.color("line", d.tone === "rest" ? "number" : d.tone), true, pick(d, 2.8, 2))}`);
  },
  tile: (plain: LivePlain, d: LiveDressDraw): TemplateResult => {
    const skin = neonSkin(plain, d);
    return sheet(d, plain.kind.is === "clock" ? clockTile(plain, d, skin) : compose(skin));
  },
  page: (d) => html`<i class="g" style=${`background:radial-gradient(120% 70% at 50% 0, #2a1d1c80, transparent), ${d.color("page")}`}></i>`,
};
