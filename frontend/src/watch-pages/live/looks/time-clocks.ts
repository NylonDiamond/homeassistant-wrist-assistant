// The stills of four clocks: flap cards, a clock in words, five round faces, and
// the same moment in other places. The mock's drawings are "ti3flip", "ti3word",
// "ti3face" and "ti3world".

import { type TemplateResult, html, nothing } from "lit";
import { type LiveStill, type Rgb, artId, isGone } from "../kit.js";
import { sizeFor, wordsWidth } from "../fit.js";
import { mix } from "./lights-kit.js";
import { F, clockOfDay, dayWords, drawing, minutesIn, momentIn, momentOf, nameIn } from "./time-kit.js";

const { sin, cos, PI } = Math;

// ── flap cards ───────────────────────────────────────────────────────────

/** One card: its upper and lower half, with what stands small on it. */
const flap = (word: string, w: number, h: number, fs: number, more: unknown): TemplateResult => {
  const size = Math.round(word.length > 2 ? fs * 0.53 : fs);
  const half = html`<span style=${`line-height:${F(h)}px;font-size:${size}px`}>${word}</span>`;
  return html`<div class="fc" style=${`width:${F(w)}px;height:${F(h)}px;--h:${F(h)}px`}><div class="t">${half}</div><div class="u">${half}</div><b></b>${more}</div>`;
};

export const flipclock: LiveStill = (t) => {
  const b = t.box;
  const gone = t.entity !== undefined && isGone(t.entity);
  const at = t.entity === undefined ? momentOf(t) : momentIn(t.entity, momentOf(t));
  const clock = at === undefined ? undefined : clockOfDay(at);
  // Too narrow for hinges; and a low tile's PM would touch the digit.
  const small = b.w < 130;
  const bare = small || b.rows < 4;
  const gap = small ? 6 : b.watch ? 7 : 12;
  const w = (b.w - gap * 3) / 2;
  const h = b.h - gap * 2;
  const fs = Math.min(h * 0.98, w * (small ? 0.76 : 0.7));
  // A time of the home has its name on it: nobody takes it for the clock.
  const own = t.entity === undefined ? "" : t.name;
  const side = small ? 4 : b.watch ? 8 : 12;
  const tagSize = b.watch ? 11 : 13;
  const tag = (words: string, cls: string) => {
    const size = sizeFor(words, w - side * 2, small ? 10 : tagSize, 6);
    return words === "" || size < (clock === undefined ? 7 : 8) ? nothing : html`<em class=${cls} style=${`font-size:${size}px;${cls === "n" ? "right" : "left"}:${side}px`}>${words}</em>`;
  };
  const left = clock === undefined ? tag(gone ? "Offline" : "No time set", "") : bare ? nothing : tag(clock.half, "");
  return { cls: gone ? "gone" : "", body: html`<div class=${`fl${small ? " z" : ""}`} style=${`inset:${gap}px;gap:${gap}px`}>${flap(clock?.hour ?? "", w, h, fs, left)}${flap(clock?.minute ?? "", w, h, fs, tag(own, "n"))}</div>` };
};

// ── a clock in words ─────────────────────────────────────────────────────

export const WORD_FIELD = ["ITKISEABOUT", "QUARTERHALF", "TWENTYFIVEX", "TENRTOPASTK", "ONETWOTHREE", "FOURFIVESIX", "SEVENEIGHTS", "ELEVENNINEB", "TWELVETENSA", "TONIGHTODAY"] as const;
/** Row, first letter, how many. */
type Place = readonly [row: number, from: number, letters: number];
const HOURS: readonly Place[] = [[8, 0, 6], [4, 0, 3], [4, 3, 3], [4, 6, 5], [5, 0, 4], [5, 4, 4], [5, 8, 3], [6, 0, 5], [6, 5, 5], [7, 6, 4], [8, 6, 3], [7, 0, 6]];

/** The words that are lit at a minute of the day: to the nearest five minutes,
 * and ABOUT where it is not one of them. */
export function litWords(m: number): Place[] {
  const e = m % 60;
  const r = (Math.round(e / 5) * 5) % 60;
  const lit: Place[] = [[0, 0, 2], [0, 3, 2], HOURS[(Math.floor(m / 60) + (e > 32 ? 1 : 0)) % 12]!, m >= 1080 || m < 300 ? [9, 0, 7] : [9, 6, 5]];
  if (e % 5 !== 0) lit.push([0, 6, 5]);
  const k = r > 30 ? 60 - r : r;
  if (k > 0) lit.push(k === 15 ? [1, 0, 7] : k === 30 ? [1, 7, 4] : k === 10 ? [3, 0, 3] : k === 5 ? [2, 6, 4] : [2, 0, k === 25 ? 10 : 6], r > 30 ? [3, 4, 2] : [3, 6, 4]);
  return lit;
}

export const wordclock: LiveStill = (t) => {
  const b = t.box;
  const side = b.watch ? 10 : 13;
  const top = b.watch ? 8 : 12;
  const lit = litWords(minutesIn(momentOf(t)));
  const size = Math.min(((b.w - side * 2) / 11) * 0.995, ((b.h - top * 2) / 10) * 0.88);
  return { body: html`<div class="g" style=${`inset:${top}px ${side}px;font-size:${F(size)}px`}>${WORD_FIELD.map((row, y) => [...row].map((letter, x) => html`<b class=${lit.some(([at, from, n]) => y === at && x >= from && x < from + n) ? "o" : ""}>${letter}</b>`))}</div>` };
};

// ── round faces ──────────────────────────────────────────────────────────

const hand = (a: number, long: number, wide: number, color: string, back = 0): string => `<path d="M0 ${back}V${-long}" stroke="${color}" stroke-width="${wide}" stroke-linecap="round" transform="rotate(${F(a)})"/>`;
const twelve = (draw: (k: number) => string): string => Array.from({ length: 12 }, (_, k) => draw(k)).join("");
/** Where the mock's second hand stands. */
const SECOND = 108;

type Face = (id: string, m: number, day: number, small: boolean) => string;
const FACES: Readonly<Record<string, Face>> = {
  paper: (i, m, day, z) => `<radialGradient id="${i}" cy=".3"><stop stop-color="#fffdf7"/><stop offset="1" stop-color="#e7e1d4"/></radialGradient><circle r="50" fill="url(#${i})"/><circle r="49.300" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1"/>${twelve((k) => {
    const a = ((k + 1) * PI) / 6;
    // The day stands at 3; a small one has only 12, 3, 6 and 9.
    return (!z && k === 2) || (z && k % 3 !== 2) ? "" : `<text x="${F(sin(a) * (z ? 35 : 38.5))}" y="${F(-cos(a) * (z ? 35 : 38.5) + (z ? 6.5 : 3.9))}" text-anchor="middle" font-size="${z ? 18 : 11}" font-weight="500" fill="#3a352e">${k + 1}</text>`;
  })}${z ? "" : `<rect x="29" y="-6.500" width="15.500" height="13" rx="2.500" fill="#1f3a5c"/><text x="36.700" y="3.600" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">${day}</text>`}${([[(m % 720) / 2, 25, 3.6], [(m % 60) * 6, 37, 2.6]] as const).map(([q, l, w]) => `<path d="M0 6L${-w} ${-l * 0.35}L0 ${-l}L${w} ${-l * 0.35}z" fill="#1f3a5c" transform="rotate(${F(q)})"/>`).join("")}${hand(SECOND, 40, 0.9, "#c98a2c", 11)}<circle r="2.600" fill="#c98a2c"/>`,
  night: (i, m) => `<radialGradient id="${i}" cy=".25"><stop stop-color="#26303a"/><stop offset="1" stop-color="#0b0f13"/></radialGradient><circle r="50" fill="url(#${i})"/><circle r="49" fill="none" stroke="#ffffff26" stroke-width="1.200"/>${twelve((k) => (k % 3 === 0 ? "" : `<circle cy="-41" r="1.900" fill="#a8f0d2" transform="rotate(${k * 30})"/>`))}${([[12, 0, -30.5], [3, 36, 5.6], [6, 0, 42.5], [9, -36, 5.6]] as const).map(([n, x, y]) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="16" font-weight="600" fill="#a8f0d2">${n}</text>`).join("")}${hand((m % 720) / 2, 22, 5.6, "#dfe6e4")}${hand((m % 720) / 2, 20, 2.6, "#8ff0c8", -8)}${hand((m % 60) * 6, 34, 4.6, "#dfe6e4")}${hand((m % 60) * 6, 32, 2, "#8ff0c8", -8)}${hand(SECOND, 38, 1, "#fff", 9)}<circle r="3" fill="#dfe6e4"/>`,
  color: (i, m) => `<radialGradient id="${i}" cy=".2" r=".9"><stop stop-color="#ef7a4e"/><stop offset="1" stop-color="#b93f26"/></radialGradient><circle r="50" fill="url(#${i})"/><path d="M0 0L-15 -33A36 36 0 0 1 15 -33z" fill="#ffd9a0" transform="rotate(${F((m % 720) / 2)})"/><circle cy="-39" r="6" fill="#2b1512" transform="rotate(${(m % 60) * 6})"/><path d="M0 0V-34" stroke="#2b1512" stroke-width="2.600" transform="rotate(${(m % 60) * 6})"/><circle r="6.500" fill="#2b1512"/>`,
  numbers: (_, m) => `<circle r="50" fill="#17181c"/>${twelve((k) => {
    const a = ((k + 1) * PI) / 6;
    return `<text x="${F(sin(a) * 39)}" y="${F(-cos(a) * 39 + 5)}" text-anchor="middle" font-size="14" font-weight="600" fill="${(k + 1) % 12 === Math.floor(m / 60) % 12 ? "#fff" : "#ffffff70"}">${k + 1}</text>`;
  })}${hand((m % 720) / 2, 19, 6, "#fff")}${hand((m % 60) * 6, 28, 4, "#fff")}<circle r="5.500" fill="#fff"/><circle r="2" fill="#17181c"/>`,
  arc: (_, m) => `<circle r="50" fill="#101a2e"/>${([[42, 60, m % 60, "#7fb2ff"], [29, 720, m % 720, "#fff"]] as const).map(([r, of, at, color]) => `<circle r="${r}" fill="none" stroke="#ffffff1c" stroke-width="8"/>${at === 0 ? "" : `<circle r="${r}" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round" pathLength="${of}" stroke-dasharray="${at} ${of}" transform="rotate(-90)"/>`}`).join("")}`,
};

export const roundclock: LiveStill = (t) => {
  const b = t.box;
  const at = momentOf(t);
  const d = F(Math.min(b.w, b.h));
  const face = FACES[String(t.option("look"))] ?? FACES["paper"]!;
  // The face is drawn round its middle, 100 across.
  return { cls: "clear", body: drawing(b, `<g transform="translate(${F(b.w / 2)} ${F(b.h / 2)}) scale(${(d / 100).toFixed(3)})">${face(artId("face"), minutesIn(at), at.getDate(), b.watch && b.w < 80)}</g>`) };
};

// ── the same moment in other places ──────────────────────────────────────

/** The sky by the hour of the place, from above and from below. */
const SKIES: readonly (readonly [hour: number, top: Rgb, low: Rgb])[] = [
  [0, [8, 12, 38], [24, 34, 82]], [5, [22, 28, 74], [84, 68, 126]], [6.7, [78, 92, 160], [244, 162, 112]], [8.5, [74, 140, 212], [222, 206, 186]], [12, [42, 126, 214], [142, 200, 240]],
  [16, [66, 122, 196], [226, 196, 164]], [17.5, [70, 66, 136], [242, 142, 92]], [19, [22, 26, 70], [78, 62, 122]], [21, [10, 14, 44], [30, 40, 92]], [24, [8, 12, 38], [24, 34, 82]],
];
function skyOf(hour: number): readonly [string, string] {
  let i = 0;
  while (i < SKIES.length - 2 && hour > SKIES[i + 1]![0]) i++;
  const [a, b] = [SKIES[i]!, SKIES[i + 1]!];
  const f = (hour - a[0]) / (b[0] - a[0]);
  return [mix(a[1], b[1], f), mix(a[2], b[2], f)];
}

/** A town's roofs and its lit windows, 90 wide and 46 high. Only the mock's four
 * have their own: another place never gets their landmarks. */
const TOWNS: Readonly<Record<string, readonly [roofs: string, lamps: readonly (readonly [number, number])[]]>> = {
  home: ["M0 46V34l11-10 11 10v-5l9-8 9 8v17zM46 46V30h13v16zM62 46V36l10-9 10 9v10zM84 46V33h6v13z", [[9, 37], [28, 32], [50, 34], [50, 40], [70, 38]]],
  "Europe/London": ["M0 46V34h9v-4h8v16zM20 46V20l1-2v-3l4-9 4 9v3l1 2v26zM34 46V33h7v13zM43 46V32q0-11 11-13v-4h1.500v4q11 2 11 13v14zM69 46V29h9v17zM80 46v-9h10v9z", [[23.5, 30], [23.5, 37], [72, 33], [72, 39], [36, 38]]],
  "Asia/Kolkata": ["M0 46v-8h11v8zM13 46V22l1-5 1 5v24zM21 46V34h6v-3q-5-9 3-13 7 4 3 11v2h6v-3q-4-13 7.500-19V4h1V9q12 6 7.500 19v3h6v-2q-4-7 3-11 8 4 3 13v3h6v12zM74 46V22l1-5 1 5v24zM79 46v-8h11v8z", [[46, 38], [5, 41]]],
  "Asia/Tokyo": ["M0 46V33h8v-5h8v18zM18 46V37h8v9zM29 46q9-14 10.500-31h-2v-2h2.500L41 1l1 12h2.500v2h-2Q44 32 53 46h-5q-2-7-7-7t-7 7zM56 46V26h9v20zM67 46V32h7v14zM76 46V22h8v24zM86 46V34h4v12z", [[59, 30], [59, 37], [79, 27], [79, 34], [11, 33], [70, 38]]],
};

/** The clock on the wall of a zone, as a time of this browser. */
export function wallClock(at: Date, zone: string): Date | undefined {
  try {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(at);
    const of = (type: string) => Number(parts.find((one) => one.type === type)?.value);
    return new Date(of("year"), of("month") - 1, of("day"), of("hour"), of("minute"));
  } catch {
    return undefined;
  }
}

/** The mock's own offsets, in minutes: its evening must look as it is drawn in
 * every browser. */
const AHEAD: Readonly<Record<string, number>> = { "Europe/London": 300, "Asia/Kolkata": 630, "Asia/Tokyo": 840 };

export const worldclock: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const now = momentOf(t);
  const zones = t.option("places");
  const choices = t.face.set.find((one) => one.key === "places")?.choices ?? [];
  const picked = choices.filter((one) => Array.isArray(zones) && (zones as readonly unknown[]).includes(one.value));
  const all = [{ name: "Home", town: "home", at: now }, ...picked.flatMap((one) => {
    const zone = String(one.value);
    const ahead = t.sample ? AHEAD[zone] : undefined;
    const at = ahead === undefined ? wallClock(now, zone) : new Date(now.getTime() + ahead * 60_000);
    return at === undefined ? [] : [{ name: one.label, town: zone, at }];
  })];
  // The mock's watch leaves out Delhi, to show a night and a day.
  const shown = (t.sample && w ? all.filter((one) => one.town !== "Asia/Kolkata") : all).slice(0, b.cols < 9 ? 2 : w ? 3 : 4);
  const W = b.w / shown.length;
  // A column wider than a town has it more than once.
  const times = Math.max(1, Math.round(W / 100));
  const k = W / times / 90;
  const ground = b.h - 46 * k;
  const id = artId("world");
  const columns = shown.map(({ town, at }, i) => {
    const h = minutesIn(at) / 60;
    const [top, low] = skyOf(h);
    const x = i * W;
    const day = h > 6.3 && h < 17.8;
    const dark = h < 7 || h > 17.3;
    const q = day ? (h - 6.3) / 11.5 : ((h < 12 ? h + 24 : h) - 17.8) / 12.5;
    const sx = x + W * (0.1 + 0.8 * q);
    // Never so high that it stands in the words.
    const sy = Math.max(w ? 60 : 92, ground + (w ? 7 : 11) - sin(q * PI) * (w ? 9 : 21));
    const [roofs, lamps] = TOWNS[town] ?? TOWNS["home"]!;
    const stars = [[0.72, 0.06], [0.9, 0.16], [0.92, 0.42], [0.08, 0.55], [0.6, 0.5]].map(([u, v], j) => `<circle cx="${F(x + W * u!)}" cy="${F(b.h * v!)}" r="${j % 2 ? 0.8 : 1.2}" fill="#fff" opacity="${j % 3 ? 0.55 : 0.85}"/>`).join("");
    const light = day ? `<circle cx="${F(sx)}" cy="${F(sy)}" r="${w ? 10 : 15}" fill="#ffe9a8" opacity=".3"/><circle cx="${F(sx)}" cy="${F(sy)}" r="${w ? 7 : 10}" fill="#fff0b8"/>`
      : `<path transform="translate(${F(sx)} ${F(sy)}) scale(${w ? 0.7 : 1}) rotate(-28)" d="M2.500 -8.200A8.500 8.500 0 1 0 2.500 8.200A7 7 0 1 1 2.500 -8.200z" fill="#e9edfb"/>`;
    const street = Array.from({ length: times }, (_, n) => `<g transform="translate(${F(x + (n * W) / times)} ${F(ground)}) scale(${k.toFixed(3)})"><path d="${roofs}" fill="${dark ? "#060913" : "#22324c"}"/>${dark ? lamps.map(([u, v]) => `<path d="M${u} ${v}h2.600v3.400h-2.600z" fill="#ffc766"/>`).join("") : ""}</g>`).join("");
    return `<linearGradient id="${id}${i}" x2="0" y2="1"><stop stop-color="${top}"/><stop offset=".9" stop-color="${low}"/></linearGradient><rect x="${F(x)}" width="${F(W + 1)}" height="${F(b.h)}" fill="url(#${id}${i})"/>${dark ? stars : ""}${light}${street}`;
  }).join("");
  const side = w ? 8 : 12;
  const px = W - side - (w ? 3 : 5);
  const words = shown.map(({ name, at }, i) => {
    const { time, half } = clockOfDay(at);
    const day = dayWords(at, { weekday: "short" });
    const sub = half === "" ? day : w ? half : `${half}, ${day}`;
    const size = Math.min(w ? 18.5 : 25, sizeFor(time, px / 0.96, 25));
    return html`<div class="cc" style=${`left:${F(i * W)}px;width:${F(W)}px`}>${nameIn(b, name, px, "", "nm ink")}<div class="val ink" style=${`font-size:${size}px`}>${time}</div><div class="sub ink" style=${wordsWidth(sub, w ? 11.5 : 12.5) > px ? `font-size:${sizeFor(sub, px, 12.5)}px` : ""}>${sub}</div></div>`;
  });
  return { body: html`${drawing(b, `${columns}<linearGradient id="${id}t" x2="0" y2="1"><stop stop-color="#0a1230" stop-opacity=".34"/><stop offset="1" stop-color="#0a1230" stop-opacity="0"/></linearGradient><rect width="${F(b.w)}" height="${w ? 70 : 92}" fill="url(#${id}t)"/>`)}${words}` };
};


export const CLOCK_STYLES = `
.root .k-flipclock{background:linear-gradient(#2a2623,#141210)}.k-flipclock .fl{position:absolute;display:flex}
.k-flipclock .fc{position:relative;border-radius:16px;box-shadow:0 7px 14px #000a,0 1px 0 #ffffff2e;color:#f5f0e6;font-weight:700;letter-spacing:-.045em;text-align:center;flex:none}.k-flipclock .fc>div{position:absolute;left:0;right:0;height:50%;overflow:hidden}
.k-flipclock .t{top:0;border-radius:16px 16px 0 0;background:linear-gradient(#45413d,#312e2b)}.k-flipclock .u{bottom:0;border-radius:0 0 16px 16px;background:linear-gradient(#24211f,#35312e)}
.k-flipclock .fc span{display:block;height:var(--h)}.k-flipclock .u span{margin-top:calc(var(--h)*-.5)}.k-flipclock .fc>b{position:absolute;left:0;right:0;top:50%;height:3px;margin-top:-1.5px;background:#0b0a09}
.k-flipclock .fc>b:before,.k-flipclock .fc>b:after{content:"";position:absolute;top:-6px;width:5px;height:15px;border-radius:2px;background:linear-gradient(90deg,#8d867c,#e6dfd2,#7d766c)}.k-flipclock .fc>b:before{left:-2px}.k-flipclock .fc>b:after{right:-2px}
.k-flipclock em{position:absolute;bottom:6px;font-style:normal;letter-spacing:0;font-weight:600;color:#ffb35c;white-space:nowrap}.k-flipclock em.n{color:#f5f0e6b8}
.k-flipclock .z .fc>b:before,.k-flipclock .z .fc>b:after{display:none}.k-flipclock .z .fc,.wx .k-flipclock .fc{border-radius:11px}.k-flipclock .z .t,.wx .k-flipclock .t{border-radius:11px 11px 0 0}.k-flipclock .z .u,.wx .k-flipclock .u{border-radius:0 0 11px 11px}.k-flipclock .z .fc>b{height:2px;margin-top:-1px}.wx .k-flipclock em,.k-flipclock .z em{bottom:4px}
.root .k-wordclock{background:linear-gradient(150deg,#1d2723,#0d1311)}.k-wordclock .g{position:absolute;display:grid;grid-template-columns:repeat(11,1fr);grid-template-rows:repeat(10,minmax(0,1fr));font-weight:600;line-height:1}
.k-wordclock .g b{display:grid;place-items:center;font-weight:600;color:#ffffff24;margin:.8px}.k-wordclock .g .o{color:#fff3d6;text-shadow:0 0 9px #ffcf7a90}
.k-roundclock .art{overflow:visible;filter:drop-shadow(0 5px 9px #0008)}
.k-worldclock .cc{position:absolute;top:0;bottom:0;padding:12px 0 0 12px}.wx .k-worldclock .cc{padding:8px 0 0 8px}.k-worldclock .cc+.cc{border-left:1px solid #ffffff2b}.k-worldclock .val{margin:3px 0 2px}.k-worldclock .sub{color:#ffffffdd}`;
