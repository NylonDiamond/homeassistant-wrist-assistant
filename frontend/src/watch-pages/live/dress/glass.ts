// The style "glass" for the stills: colored glass in lead, lit from behind. The
// mock's drawing is in the app repo,
// docs/more-looks-mocks-2026-12/tiles/stylesb.js.

import { type TemplateResult, html, nothing, svg } from "lit";
import { clamp, rgbCss } from "../kit.js";
import { type Line, type Rect, type Skin, type Svg, box, compose, cover, curveOf, disc, growth, isBar, mix, moodOf, pick, placesIn, polar, r1, round, say, shape, shareOf, sheet, shownValue, sign, stack, thin, unitOf, wedge, writeAll, sayKey } from "./draw.js";
import type { LiveDressDraw, LiveDressStill } from "./index.js";
import { groundCss, sizeOf, toneColor } from "./parts.js";
import { wholeKeys, type LivePlain, type LivePlainRow } from "./plain.js";

const LEAD = "#15120f", SHINE = "#8d8577", INK = "#2b1d12", CREAM = "#f1e3bf", LAMPLIT = "#fbeed0";

/** One pane: lit glass, or the same glass with no light behind it. Every third
 * is a little lighter or darker, as cut from other sheets. */
const paneColor = (color: string, lit: number, i: number): string =>
  mix(mix(color, "#141019", 0.74), i % 3 === 1 ? mix(color, "#fff2cf", 0.13) : i % 3 === 2 ? mix(color, "#3a1a10", 0.13) : color, clamp(lit, 0, 1));
const pane = (d: string, color: string, lit = 1, i = 0): Svg => shape(d, paneColor(color, lit, i));
const poly = (...places: (readonly [number, number])[]): string => `M${places.map((one) => one.map(r1).join(" ")).join("L")}z`;
const lead = (d: string, w: number): Svg => (d === "" ? nothing : svg`<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d=${d} stroke=${LEAD} stroke-width=${r1(w)} /><path d=${d} stroke=${SHINE} stroke-width=${r1(w * 0.24)} opacity=".6" transform="translate(-.4 -.5)" /></g>`);

/** The glass of a tone: its jewel, and the panes round it. */
const JEWEL: Readonly<Record<string, string>> = { rest: "#8b8478", off: "#8b8478", on: "#f7a51f", warm: "#d3261b", cool: "#2f6fd0", good: "#1f9d55", bad: "#c3202b", open: "#f08a1c", time: "#b4286f", music: "#1f6fa8", number: "#2f6fd0" };

function glassSkin(plain: LivePlain, d: LiveDressDraw): Skin {
  const p = (phone: number, watch: number) => pick(d, phone, watch);
  const { w, h } = d.box;
  const mood = moodOf(plain), isLit = mood !== "off";
  const LW = p(3.2, 2.2);
  const jewel = JEWEL[plain.kind.is === "slide" && mood === "off" ? "cool" : mood]!;
  const strings = `url(#${d.id("s")})`;
  let lights = 0;
  /** Light through the glass, and the strings in it. */
  const light = (r: Rect, x: number, y: number, strong: number): Svg => {
    const id = d.id(`g${lights++}`), of = { x: r1(r.x), y: r1(r.y), w: r1(r.w), h: r1(r.h) };
    return svg`<defs>${round(id, x, y, Math.max(r.h, r.w * 0.6), [0, "#fff", 0.5 * strong], [0.4, "#fff", 0.14 * strong], [1, "#000", 0.12])}</defs><rect x=${of.x} y=${of.y} width=${of.w} height=${of.h} fill=${strings} /><rect x=${of.x} y=${of.y} width=${of.w} height=${of.h} fill=${`url(#${id})`} />`;
  };
  const cream = (r: Rect): Svg => svg`<rect x=${r1(r.x)} y=${r1(r.y)} width=${r1(r.w)} height=${r1(r.h)} fill=${CREAM} /><rect x=${r1(r.x)} y=${r1(r.y)} width=${r1(r.w)} height=${r1(r.h)} fill=${strings} opacity=".5" />`;
  let shines = 0;
  /** A round piece that stands out of the window. */
  const boss = (x: number, y: number, r: number, color: string, w2 = LW + 0.4): Svg => {
    const id = d.id(`b${shines++}`);
    return svg`<defs>${round(id, x - r * 0.3, y - r * 0.4, r * 1.4, [0, "#fff", 0.6], [0.33, "#fff", 0.12], [1, "#000", 0.35])}</defs>${shape(disc(x, y, r), color)}${shape(disc(x, y, r), `url(#${id})`)}${lead(disc(x, y, r), w2)}`;
  };
  const inRect = (name: string, r: Rect, body: Svg): Svg => svg`<clipPath id=${d.id(name)}><rect x=${r1(r.x)} y=${r1(r.y)} width=${r1(r.w)} height=${r1(r.h)} /></clipPath><g clip-path=${`url(#${d.id(name)})`}>${body}</g>`;
  const middle = (x: number, y: number, r: number, held: boolean): Svg => (held
    ? say(d, "big", shownValue(plain), x, y + Math.min(r * 0.9, sizeOf(d, "big") * 1.4) * 0.36, r * 1.72, { at: "middle", size: Math.min(r * 0.96, sizeOf(d, "big") * 1.4), unit: unitOf(plain), color: INK, least: 0.4 }).body
    : sign(d, plain.icon, x, y, r * 1.05, INK));
  const far = Math.hypot(w, h);

  /** A sun that is lit from below, as far as the level goes. */
  const sun = (r: Rect, held: boolean): Svg => {
    const share = isLit ? shareOf(plain) ?? 1 : 0, x = r.x + r.w / 2, y = r.y + r.h / 2 + p(2, 1);
    const R = Math.min(r.w, r.h) * 0.27, tip = R * 1.95, own = plain.light;
    // Warm white is the glass of the mock; any other light has its own.
    const isWarm = own === undefined || (own[0] >= own[1] && own[1] >= own[2] && own[0] - own[2] > 40);
    const c = isWarm ? "" : rgbCss(own);
    const [gold, fire, bright] = isWarm ? (plain.tone === "cool" ? ["#5fb0c9", "#2a6fb0", "#bfe6ee"] : plain.tone === "bad" ? ["#d8453c", "#8f1a20", "#ff9d7a"] : plain.tone === "good" ? ["#4fb06a", "#1f7d55", "#c4e58a"] : ["#f7a51f", "#d9571c", "#ffd75e"]) : [mix(c, "#000000", 0.06), mix(c, "#24102a", 0.4), mix(c, "#ffffff", 0.45)];
    const at = (deg: number) => {
      if (!isLit) return 0;
      const y1 = (polar(x, y, tip, deg)[1] - r.y) / r.h;
      return clamp((share - (1 - y1)) * 5 + 0.55, 0, 1);
    };
    let lines = "";
    const panes = Array.from({ length: 12 }, (_, i) => {
      const a = i * 30 - 15;
      const outer = poly(polar(x, y, far, a), polar(x, y, far, a + 30), polar(x, y, R, a + 30), polar(x, y, R, a)), ray = poly(polar(x, y, R, a + 1), polar(x, y, tip, a + 15), polar(x, y, R, a + 29));
      lines += `M${polar(x, y, R, a + 1)}L${polar(x, y, tip, a + 15)}L${polar(x, y, R, a + 29)}M${polar(x, y, tip, a + 15)}L${polar(x, y, far, a + 15)}`;
      return svg`${pane(outer, i % 2 === 0 ? fire! : gold!, at(a + 15), i)}${pane(ray, bright!, at(a + 15), i + 1)}`;
    });
    return svg`${panes}${shape(disc(x, y, R), held ? "#fff0c4" : paneColor("#fff0b5", isLit ? 0.72 + share * 0.28 : 0.5, 0))}${light(r, x, y, isLit ? 0.35 + share * 0.65 : 0.1)}${lead(lines, LW)}${lead(disc(x, y, R), LW + 0.4)}${middle(x, y, R, held)}`;
  };
  const scale = (v: number): string => (v < 0.3 ? mix("#2f6fd0", "#38a7a0", v / 0.3) : v < 0.5 ? mix("#38a7a0", "#f0b62c", (v - 0.3) / 0.2) : mix("#f0b62c", "#d3261b", clamp((v - 0.5) / 0.35, 0, 1)));
  const spokes = (x: number, y: number, from: number, off: number) => Array.from({ length: 8 }, (_, i) => `M${polar(x, y, from, i * 45 + off)}L${polar(x, y, far, i * 45 + off)}`).join("");
  const whole = (r: Rect) => `M${r1(r.x)} ${r1(r.y)}h${r1(r.w)}v${r1(r.h)}h${r1(-r.w)}z`;
  const dial = (r: Rect, held: boolean): Svg => {
    const kind = plain.kind as Extract<LivePlain["kind"], { is: "dial" }>;
    const x = r.x + r.w / 2, y = r.y + r.h / 2 + p(3, 1.5), outer = Math.min(r.w, r.h) * 0.42, inner = outer * 0.62, now = kind.now ?? kind.target ?? 0, goal = Math.max(kind.target ?? now, now);
    let lines = spokes(x, y, outer, 22);
    const ring = Array.from({ length: 15 }, (_, i) => {
      const a = -135 + i * 18, m = (i + 0.5) / 15, lit = !isLit ? 0 : m <= now ? 0.82 : m <= goal + 0.01 ? 1 : 0.08;
      lines += `M${polar(x, y, inner, a)}L${polar(x, y, outer, a)}`;
      return pane(wedge(x, y, inner, outer, a, a + 18), scale(m), lit, m > now && m < goal ? 1 : 0);
    });
    lines += `M${polar(x, y, inner, 135)}L${polar(x, y, outer, 135)}`;
    return svg`${pane(whole(r), "#3d5f86", isLit ? 0.55 : 0.15)}${ring}${pane(wedge(x, y, inner, outer, 135, 225), "#7a5b86", isLit ? 0.7 : 0.1)}${shape(disc(x, y, inner), LAMPLIT)}${light(r, x, y, isLit ? 0.8 : 0.12)}${lead(lines, LW - 0.4)}${lead(disc(x, y, inner), LW + 0.2)}${lead(disc(x, y, outer), LW + 0.4)}${middle(x, y, inner, held)}`;
  };
  /** Twelve petals round a middle: a clock whose petals go dark, a button. */
  const flower = (r: Rect, held: boolean): Svg => {
    const { kind } = plain;
    const isClock = kind.is === "clock", runs = !isClock || kind.isRunning, share = isClock ? (kind.left ?? (kind.isRunning ? 1 : 0)) : isLit ? 1 : 0;
    const x = r.x + r.w / 2, y = r.y + r.h / 2 + p(1, 0.5), outer = Math.min(r.w, r.h) * 0.44, inner = outer * 0.58;
    const [one, two, back] = isClock ? ["#7a3bb0", "#b4286f", "#1f6d63"] : ["#f7a51f", "#d9571c", "#3d5f86"];
    let lines = spokes(x, y, outer - 3, 22.5);
    const petals = Array.from({ length: 12 }, (_, i) => {
      const a = i * 30, lit = clamp(share * 12 - (11 - i), 0, 1) * (runs ? 1 : 0.6), at = outer * 0.87, bend = r1(outer * 0.24);
      const path = `M${polar(x, y, inner, a)}L${polar(x, y, at, a)}A${bend} ${bend} 0 0 1 ${polar(x, y, at, a + 30)}L${polar(x, y, inner, a + 30)}`;
      lines += path;
      return pane(`${path}z`, i % 2 === 1 ? two! : one!, lit, i % 2);
    });
    return svg`${pane(whole(r), back!, isLit ? 0.6 : 0.3)}${petals}${shape(disc(x, y, inner), LAMPLIT)}${light(r, x, y, isLit ? 0.7 : 0.3)}${lead(lines, LW - 0.4)}${lead(disc(x, y, inner), LW + 0.3)}${middle(x, y, inner, held)}`;
  };
  /** Diamonds over a stretch of glass; the lit ones say how far a knob is. */
  const diamonds = (r: Rect, lit: (x: number) => boolean, color = jewel, size = p(26, 16)): Svg => {
    const many = Math.max(1, Math.round(r.w / size)), step = r.w / many, rows = Math.max(1, Math.round(r.h / (size * 1.9))), high = r.h / rows;
    let lines = "";
    const panes: Svg[] = [pane(whole(r), "#24406f", 0.55, 0)];
    for (let j = 0; j < rows; j++) for (let i = 0; i < many; i++) {
      const x = r.x + (i + 0.5) * step, y = r.y + (j + 0.5) * high, isOn = lit(x), n = i + j;
      const path = poly([x - step / 2, y], [x, y - high / 2 + 2], [x + step / 2, y], [x, y + high / 2 - 2]);
      panes.push(pane(path, isOn ? color : n % 2 === 1 ? "#3a7fb5" : "#6a4aa0", isOn ? 1 : 0.62, n));
      lines += `${path}M${r1(x)} ${r1(y - high / 2)}v2M${r1(x)} ${r1(y + high / 2)}v-2`;
    }
    return svg`${panes}${light(r, r.x + r.w / 2, r.y + r.h / 2, 0.6)}${lead(lines, p(2.2, 1.6))}`;
  };
  const emblem = (r: Rect): Svg => {
    const x = r.x + r.w / 2, y = r.y + r.h / 2 + 1, R = Math.min(r.w, r.h) * 0.33;
    return svg`${diamonds(r, () => false)}${boss(x, y, R, isLit ? jewel : "#8b8478")}${sign(d, plain.icon, x, y, R * 1.1, "#fff8e6")}`;
  };
  /** Rows of panes like hills and water; the light goes over them as the song
   * goes on. */
  const waves = (r: Rect): Svg => {
    const kind = plain.kind as Extract<LivePlain["kind"], { is: "player" }>;
    const share = kind.share ?? 1, on = isLit && kind.isPlaying, many = Math.max(5, Math.round(r.w / p(18, 13)));
    const line = (n: number, x: number) => r.y + ([-0.2, 0.22, 0.42, 0.64, 0.84, 1.3][n]! + Math.sin((x / r.w) * 6.6 + n * 0.8) * 0.1) * r.h;
    const colors = isLit ? ["#f4b44a", "#e8743a", "#2f9aa0", "#1f6fa8", "#1c3f86"] : ["#8b8478", "#7a7468", "#6d7a80", "#566370", "#434c5c"];
    let lines = "";
    const panes = colors.flatMap((color, j) => Array.from({ length: many + 1 }, (_, i) => {
      const x0 = r.x + (r.w * (i - (j % 2 === 1 ? 0.5 : 0))) / many, x1 = x0 + r.w / many;
      const edge = (n: number) => Array.from({ length: 5 }, (_, m) => { const x = x0 + ((x1 - x0) * m) / 4; return [x, line(n, x - r.x)] as const; });
      const top = edge(j), foot = edge(j + 1).reverse();
      lines += `M${top.map((one) => one.map(r1).join(" ")).join("L")}M${top[0]!.map(r1).join(" ")}L${foot[4]!.map(r1).join(" ")}`;
      return pane(poly(...top, ...foot), color, (on ? 1 : 0.55) * (((x0 + x1) / 2 - r.x) / r.w < share ? 1 : 0.32), i + j);
    }));
    return inRect("w", r, svg`${panes}${light(r, r.x + r.w * share, r.y + r.h * 0.4, on ? 0.9 : 0.4)}${lead(lines, p(2.4, 1.8))}`);
  };
  const frameOf = (r: Rect): Svg => lead(r.x > 1 ? `M${r1(r.x)} ${r1(r.y)}V${r1(r.y + r.h)}` : `M0 ${r1(r.y)}H${r1(w)}`, LW + 0.2);

  return {
    d, plain, pad: p(15, 10), at: "middle", cap: 0.726, bleeds: true, nameFirst: true,
    holds: ["level", "dial", "clock"].includes(plain.kind.is),
    word: (part, text, x, y, room, o) => say(d, part, text, x, y, room, { ...o, color: o.color ?? (o.lit === true && plain.kind.is === "slide" && !plain.isGone && plain.tone !== "rest" ? toneColor(d, plain.tone, false) : INK) }),
    art: (r, held) => inRect("a", r, plain.kind.is === "level" ? sun(r, held) : plain.kind.is === "dial" ? dial(r, held) : plain.kind.is === "clock" || plain.kind.is === "button" ? flower(r, held) : plain.kind.is === "player" ? waves(r) : emblem(r)),
    badge: (x, y, r) => {
      const share = isLit ? shareOf(plain) : undefined;
      if (share === undefined) return svg`${boss(x, y, r - 1, jewel, LW)}${sign(d, plain.icon, x, y, r * 1.02, "#fff8e6")}`;
      const inner = r * 0.68;
      const wheel = Array.from({ length: 8 }, (_, i) => i);
      return svg`${wheel.map((i) => pane(wedge(x, y, inner, r - 1, i * 45, i * 45 + 45), plain.kind.is === "dial" ? scale(i / 8) : jewel, share * 8 > i + 0.4 ? 1 : 0.05, i % 2))}${shape(disc(x, y, inner), LAMPLIT)}${lead(`${wheel.map((i) => `M${polar(x, y, inner, i * 45)}L${polar(x, y, r - 1, i * 45)}`).join("")}${disc(x, y, inner)}${disc(x, y, r - 1)}`, p(2.2, 1.5))}${sign(d, plain.icon, x, y, inner * 1.12, INK)}`;
    },
    key: (key, x, y, r) => {
      const color = key.isMain === true || key.isOn === true ? "#c3202b" : "#24508f";
      return svg`${boss(x, y, r - 1.5, color)}${key.icon !== undefined ? sign(d, key.icon, x, y, r * 0.8, "#fff6e0") : sayKey(d, key.word ?? "", x, y, r * 1.5, r * 0.72, "#fff6e0")}`;
    },
    chart: (r, all, parted) => {
      const kind = plain.kind as Extract<LivePlain["kind"], { is: "chart" }>;
      const foot = all.y + all.h, left = all.x < 1 ? 0 : all.x, right = all.x + all.w, top = all.x < 1 ? 0 : all.y;
      const sky: Rect = { x: left, y: top, w: right - left, h: foot - top };
      // Leads run beside the words, not through them.
      const cuts = left > 1 ? [0, 0.36, 0.7, 1] : parted ? [0, 0.44, 0.52, 1] : [0, 0.4, 0.62, 1];
      const cutTop = left > 1 || parted ? top : r.y - p(5, 3);
      const above = cuts.slice(1).map((to, i) => pane(`M${r1(left + sky.w * cuts[i]!)} ${r1(cutTop)}H${r1(left + sky.w * to)}V${r1(foot)}H${r1(left + sky.w * cuts[i]!)}z`, ["#c9dfe6", "#8fc0de", "#d5e4dc"][i]!, 1, 0));
      const sides = cuts.slice(1, -1).map((at) => `M${r1(left + sky.w * at)} ${r1(cutTop)}V${r1(foot)}`).join("") + (cutTop > top ? `M${r1(left)} ${r1(cutTop)}H${r1(right)}` : "");
      const deep = plain.tone === "bad" ? [["#8f1a20", "#c3453c"], ["#a8323a", "#d8705a"], ["#7a1a2a", "#b43a45"]] : plain.tone === "good" ? [["#1f7d55", "#4fa86f"], ["#2a8f6a", "#6fbf8f"], ["#1f6d4a", "#4a9a6a"]] : [["#1f5f9e", "#3f8fc4"], ["#2a7fa8", "#5fb0c9"], ["#24508f", "#4a86c9"]];
      const values = kind.isBars === true ? thin(kind.values, Math.floor(r.w / p(13, 9))) : thin(kind.values, 24);
      let hill: string, line: string, end: readonly [number, number] | undefined;
      if (kind.isBars === true) {
        const step = r.w / values.length;
        hill = values.map((v, i) => (v === undefined || v < 0.01 ? "" : `M${r1(r.x + i * step)} ${r1(foot)}V${r1(r.y + r.h * (1 - v))}h${r1(step)}V${r1(foot)}z`)).join("");
        line = hill;
      } else {
        const places = placesIn(values, { ...r, w: r.w - p(8, 5) }), known = places.filter((one) => one !== undefined);
        const first = known[0];
        end = known.at(-1);
        if (first === undefined || end === undefined) return nothing;
        const way = curveOf(places);
        const isWhole = known.length === places.length;
        line = isWhole ? `M${r1(left - 2)} ${r1(first[1])}L${way.slice(1)}H${r1(right + 4)}` : way;
        hill = isWhole ? `${line}V${r1(foot)}H${r1(left - 2)}z` : "";
      }
      const many = Math.max(4, Math.round(sky.w / p(17.5, 16)));
      const low = Array.from({ length: many }, (_, i) => {
        const x = left + (sky.w * i) / many, y = foot - (foot - r.y) * 0.3 + (i % 2 === 1 ? -7 : 6), [dark, pale] = deep[i % 3]!, wide = r1(sky.w / many);
        return svg`${pane(`M${r1(x)} ${r1(top)}h${wide}V${r1(y)}h${-wide}z`, pale!, 1, i)}${pane(`M${r1(x)} ${r1(y)}h${wide}V${r1(foot)}h${-wide}z`, dark!, 1, i + 1)}${lead(`M${r1(x)} ${r1(top)}V${r1(foot)}M${r1(x)} ${r1(y)}h${wide}`, LW - 0.8)}`;
      });
      const bead = p(9, 6);
      return svg`${inRect("a", sky, svg`${pane(`M${r1(left)} ${r1(top)}H${r1(right)}V${r1(cutTop)}H${r1(left)}z`, "#d3e6ea")}${above}<clipPath id=${d.id("c")}><path d=${hill || "M0 0"} /></clipPath><g clip-path=${`url(#${d.id("c")})`}>${low}</g>${light(sky, end?.[0] ?? right, end?.[1] ?? foot, 0.8)}${lead(sides, LW - 1)}${lead(line, LW + 0.4)}`)}${end === undefined ? nothing : svg`${shape(disc(end[0], end[1], bead), "#ffcf4a")}<circle cx=${r1(end[0] - bead * 0.25)} cy=${r1(end[1] - bead * 0.3)} r=${r1(bead * 0.45)} fill="#fff" opacity=".7" />${lead(disc(end[0], end[1], bead), LW)}`}${foot < h - 2 ? frameOf({ x: 0, y: foot, w, h: h - foot }) : nothing}${left > 1 ? frameOf({ x: left, y: 0, w: 0, h }) : nothing}`;
    },
    slide: (r) => {
      const kind = plain.kind as Extract<LivePlain["kind"], { is: "slide" }>;
      const isWhole = r.w >= w - 1, x = r.x + r.h / 2 + (r.w - r.h) * kind.share, y = r.y + r.h / 2;
      const R = r.h / 2 - (isWhole ? p(9, 7) : p(3, 2));
      const way = box(r.x, r.y, r.w, r.h, isWhole ? 0 : r.h / 2);
      const isOver = kind.share > 0.97;
      return svg`<clipPath id=${d.id("r")}><path d=${way} /></clipPath><g clip-path=${`url(#${d.id("r")})`}>${diamonds(r, (at) => isOver || (kind.share > 0.03 && at < x), jewel, Math.min(p(26, 17), r.h * 0.6))}</g>${isWhole ? nothing : lead(way, LW)}${boss(x, y, R, plain.isGone ? "#8b8478" : jewel, LW + 0.6)}${sign(d, plain.icon, x, y, R * 1.02, "#fff8e6")}`;
    },
    tag: (r) => {
      const y = p(11, 6.5), path = box(r.x, y, r.w, h - y * 2, p(7, 5));
      return svg`${shape(path, CREAM)}${shape(path, strings)}${lead(path, LW)}`;
    },
    loud: () => nothing,
    row: (row: LivePlainRow, r, _, side) => {
      const x = side === 0 ? 0 : r.x + side + p(3, 2);
      return svg`${side === 0 ? nothing : pane(`M0 ${r1(r.y)}H${r1(x)}V${r1(r.y + r.h * 2 > h ? h : r.y + r.h + 1)}H0z`, JEWEL[row.tone === "rest" ? "number" : row.tone]!, row.tone === "rest" ? 0.25 : 0.75, 0)}${lead(`M${side === 0 ? r1(r.x) : 0} ${r1(r.y)}H${r1(w)}${side === 0 ? "" : `M${r1(x)} ${r1(r.y)}V${r1(r.y + r.h + (r.y + r.h * 2 > h ? h : 0))}`}`, p(1.8, 1.3))}`;
    },
    rowColor: (row) => (row.tone === "on" ? INK : toneColor(d, row.tone, false)),
    rowSign: () => "#fff8e6",
    under: (r) => (r.w >= w - 1 && r.h >= h - 1 ? nothing : svg`${isBar(d) && r.x > 1 ? diamonds({ x: 0, y: 0, w: r.x, h }, () => false, jewel, p(26, 17)) : nothing}${cream(r)}${frameOf(r)}`),
  };
}

/** A window with the song's words in the band under it. */
function playerCard(s: Skin): Svg {
  const { d, plain } = s;
  const { w, h } = d.box;
  const grow = growth(d), room = w - s.pad * 2;
  const keyR = Math.min(pick(d, 23, 14.5) * grow, w * 0.24);
  const lines: (Line & { rank: number })[] = [
    { part: "value", text: shownValue(plain), size: sizeOf(d, "name") * 1.14 * grow, rank: 0 },
    { part: "small", text: plain.line, size: sizeOf(d, "small") * grow, rank: 1 },
    { part: "small", text: plain.name, size: sizeOf(d, "small") * grow, rank: plain.line === "" ? 1 : 3 },
  ];
  const least = Math.max(keyR * 2 + pick(d, 18, 8), h * 0.42);
  const words = stack(s, lines, room, h - least - pick(d, 11, 8));
  const top = h - words.h - pick(d, 13, 9), y = (top + pick(d, 5, 3)) / 2;
  const keys = wholeKeys(plain.buttons, plain.buttons.slice(0, Math.max(1, Math.floor((w * 0.62) / (keyR * 2.4))))), count = keys.length, hasCover = plain.kind.is === "player" && plain.kind.picture !== undefined && w > h * 0.9 && top > pick(d, 70, 44);
  const side = top - pick(d, 26, 17);
  const art: Rect = { x: pick(d, 15, 10), y: y - side / 2, w: side, h: side };
  return svg`${s.art({ x: 0, y: 0, w, h: top }, false)}${hasCover ? svg`${cover(d, plain, art, 3)}${lead(box(art.x, art.y, side, side, 3), pick(d, 3, 2))}` : nothing}${s.under!({ x: 0, y: top, w, h: h - top })}${writeAll(s, words.lines, s.pad, top + pick(d, 3, 2), room, "start")}${keys.map((key, i) => s.key(key, count === 1 && w < pick(d, 130, 74) ? w / 2 : w - pick(d, 15, 9) - keyR - (count - 1 - i) * keyR * 2.4, y, keyR))}`;
}

/** The lead round the whole window. */
const rim = (d: LiveDressDraw): Svg => {
  const { w, h } = d.box, i = pick(d, 4.4, 3.5);
  return svg`<path d=${box(1.5, 1.5, w - 3, h - 3, d.radius - 1.5)} fill="none" stroke=${LEAD} stroke-width=${pick(d, 7, 5)} /><path d=${box(i, i, w - i * 2, h - i * 2, d.radius - 4)} fill="none" stroke=${SHINE} stroke-width=".8" opacity=".55" />`;
};

export const glassDress: LiveDressStill = {
  id: "glass",
  styles: ``,
  ground: (d) => html`<i class="g" style=${`background:${groundCss(d)};border-radius:${d.radius}px`}></i>${sheet(d, rim(d))}`,
  frame: (d) => sheet(d, rim(d)),
  tile: (plain: LivePlain, d: LiveDressDraw): TemplateResult => {
    const skin = glassSkin(plain, d);
    return sheet(d, svg`<defs><pattern id=${d.id("s")} width="46" height="31" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)"><path d="M0 4q12-4 24 0t22 0M-6 15q14 5 26 0t30 1M0 25q9-3 20 0t26 0" stroke="#fff" stroke-width="2.2" opacity=".085" fill="none" /><path d="M0 9q12 4 24 0t22 0M0 20q12-4 24 0t22 0" stroke="#000" stroke-width="1.8" opacity=".06" fill="none" /></pattern></defs>${plain.kind.is === "player" && !isBar(d) ? playerCard(skin) : compose(skin)}${rim(d)}`);
  },
  page: (d) => html`<i class="g" style=${`background:radial-gradient(90% 60% at 50% 0, #3a2d1f66, transparent),${d.color("page")}`}></i>`,
};
