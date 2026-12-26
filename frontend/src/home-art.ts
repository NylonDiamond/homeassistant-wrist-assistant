// Home's device drawings: a watch or an iPhone as it sits on the table, its
// case in brushed metal, its screen at 10:09 with a slot per thing it holds.
// A held slot is lit in the person's color (`--c`, through the `ha-lit`
// classes in Home's styles); an empty one is a dashed ring. Where the device's
// own complications have card pictures, the slots show those instead
// (`HomeFace`), so the picked device on Home wears its real face. The case and
// the screen are drawn in the device's own colors, which do not change with
// the panel's skin, since the watch on the wrist does not either.

import { html, nothing, svg, type TemplateResult } from "lit";

/** How the drawing reads the device's sync word: a waiting device's case
 * edge is lit amber, one that never synced has a dim clock. */
export type HomeArtState = "synced" | "waiting" | "idle";

/** One complication's card picture, to stand in a slot of the drawing: its
 * address, its size in design points, and for a corner the disc inside it
 * that the face shows. */
export interface HomeFacePicture {
  url: string;
  width: number;
  height: number;
  focus?: { cx: number; cy: number; diameter: number };
}

/** The pictures a device's face is drawn with: up to three round ones for
 * the round slots, one rectangular one, and on an iPhone its Home Screen
 * widgets, by size. A slot with no picture keeps its lit ring or dashed
 * outline. */
export interface HomeFace {
  circles: HomeFacePicture[];
  rect?: HomeFacePicture;
  widgets?: { size: "small" | "medium" | "large"; picture: HomeFacePicture }[];
}

/** Where an iPhone's Home Screen widgets go under its lock screen row: a
 * large one takes the whole block, a medium one a full-width strip, two
 * small ones share a strip. Whatever does not fit is left off. */
export function phoneWidgetPlaces(sizes: readonly ("small" | "medium" | "large")[]): { x: number; y: number; w: number; h: number }[] {
  const left = 10, full = 72, half = 34, gap = 4, top = 98, bottom = 170;
  const out: { x: number; y: number; w: number; h: number }[] = [];
  let y = top;
  let smallWaiting = false;
  for (const size of sizes) {
    if (size === "small") {
      if (smallWaiting) {
        out.push({ x: left + half + gap, y, w: half, h: half });
        y += half + gap;
        smallWaiting = false;
        continue;
      }
      if (y + half > bottom) break;
      out.push({ x: left, y, w: half, h: half });
      smallWaiting = true;
      continue;
    }
    if (smallWaiting) { y += half + gap; smallWaiting = false; }
    const h = size === "large" ? full : half;
    if (y + h > bottom) break;
    out.push({ x: left, y, w: full, h });
    y += h + gap;
  }
  return out;
}

/** The ring lengths of the three lit slots, out of a 69 unit circle, so the
 * three do not read as the same reading three times. */
const RING = [48, 26, 60] as const;

/** A key safe inside an SVG id, so two drawings never share a gradient. */
function idKey(key: string): string {
  return key.replace(/[^A-Za-z0-9_-]/g, "_");
}

/** One round picture clipped to a slot centered on (cx, cy). A corner's
 * picture is its whole quadrant, so it is moved and scaled to put its disc on
 * the slot; any other is scaled to fill it. */
function roundPicture(clip: string, cx: number, cy: number, r: number, p: HomeFacePicture) {
  const d = p.focus?.diameter ?? Math.max(p.width, p.height);
  const s = (2 * r) / d;
  const fx = p.focus?.cx ?? p.width / 2;
  const fy = p.focus?.cy ?? p.height / 2;
  return svg`<clipPath id=${clip}><circle cx=${cx} cy=${cy} r=${r}></circle></clipPath>
    <image href=${p.url} x=${cx - fx * s} y=${cy - fy * s} width=${p.width * s} height=${p.height * s}
      preserveAspectRatio="none" clip-path=${`url(#${clip})`}></image>`;
}

/** A rectangular picture fitted inside a box with rounded corners. */
function boxPicture(clip: string, x: number, y: number, w: number, h: number, p: HomeFacePicture) {
  return svg`<clipPath id=${clip}><rect x=${x} y=${y} width=${w} height=${h} rx="5"></rect></clipPath>
    <image href=${p.url} x=${x} y=${y} width=${w} height=${h} preserveAspectRatio="xMidYMid meet" clip-path=${`url(#${clip})`}></image>`;
}

/**
 * A watch, 104 by 134 unless the page sizes it. Its three round slots light
 * one by one as it holds complications, and the line across the top lights
 * from the fourth; a watch with none shows every slot dashed and a dim clock.
 * With a face, the round slots show its round pictures, and a rectangular
 * picture takes the middle of the screen under a smaller clock.
 */
export function homeWatchArt(key: string, held: number, state: HomeArtState, face?: HomeFace): TemplateResult {
  const id = `ha-w-${idKey(key)}`;
  const ring = (cx: number, i: number) => {
    const picture = face?.circles[i];
    if (picture) return roundPicture(`${id}-c${i}`, cx, 124, 12, picture);
    return i < held
      ? svg`<circle cx=${cx} cy="124" r="11" stroke="#242427" stroke-width="3"></circle>
        <circle class="ha-lit" cx=${cx} cy="124" r="11" stroke-width="3" stroke-dasharray="${RING[i] ?? 40} 69"
          transform="rotate(-90 ${cx} 124)" stroke-linecap="round"></circle>`
      : svg`<circle cx=${cx} cy="124" r="11" stroke="#333337" stroke-width="1.2" stroke-dasharray="2 3"></circle>`;
  };
  const clock = held > 0 && state !== "idle" ? "#f2f2f4" : "#5a5a5f";
  const middle = face?.rect
    ? svg`<text x="70" y="51" text-anchor="middle" font-size="19" font-weight="400" letter-spacing="-0.4" fill=${clock}>10:09</text>
      ${boxPicture(`${id}-r`, 27, 59, 86, 42, face.rect)}`
    : svg`${held > 3
        ? svg`<rect class="ha-lit-fill" x="44" y="43" width="52" height="8" rx="4"></rect>`
        : svg`<rect x="40" y="42" width="60" height="11" rx="3" stroke="#333337" stroke-width="1.2" stroke-dasharray="2 3"></rect>`}
      <text x="70" y="93" text-anchor="middle" font-size="33" font-weight="300" letter-spacing="-1" fill=${clock}>10:09</text>`;
  return html`<svg class="ha-art ha-watch" viewBox="0 0 140 180" width="104" height="134" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="${id}-case" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#3a3a3f"></stop><stop offset="0.5" stop-color="#202023"></stop><stop offset="1" stop-color="#141416"></stop>
      </linearGradient>
      <linearGradient id="${id}-band" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#151517"></stop><stop offset="0.5" stop-color="#232326"></stop><stop offset="1" stop-color="#151517"></stop>
      </linearGradient>
    </defs>
    <rect x="38" y="0" width="64" height="28" rx="7" fill="url(#${id}-band)"></rect>
    <rect x="38" y="152" width="64" height="28" rx="7" fill="url(#${id}-band)"></rect>
    <rect x="12" y="18" width="116" height="144" rx="36" fill="url(#${id}-case)"></rect>
    <rect class=${state === "waiting" ? "ha-edge-wait" : ""} x="12.75" y="18.75" width="114.5" height="142.5" rx="35.25" stroke="rgba(255,255,255,0.10)" stroke-width="1.5"></rect>
    <rect x="126" y="55" width="7" height="24" rx="2.5" fill="url(#${id}-case)"></rect>
    <rect x="127" y="88" width="5" height="16" rx="2" fill="#26262a"></rect>
    <rect x="19" y="25" width="102" height="130" rx="29" fill="#000"></rect>
    ${middle}
    ${ring(42, 0)}${ring(70, 1)}${ring(98, 2)}
  </svg>`;
}

/**
 * An iPhone, 68 by 136 unless the page sizes it, at its lock screen. Its
 * three widget slots under the clock light one by one as it holds widgets.
 * With a face, the two round slots show its round pictures, the wide one
 * its rectangular picture, and its Home Screen widgets stand under them
 * (`phoneWidgetPlaces`).
 */
export function homePhoneArt(key: string, held: number, state: HomeArtState, face?: HomeFace): TemplateResult {
  const id = `ha-p-${idKey(key)}`;
  const round = (cx: number, i: number) => {
    const picture = face?.circles[i];
    if (picture) return roundPicture(`${id}-c${i}`, cx, 82, 9, picture);
    return i < held
      ? svg`<circle cx=${cx} cy="82" r="8" stroke="#242427" stroke-width="3"></circle>
        <circle class="ha-lit" cx=${cx} cy="82" r="8" stroke-width="3" stroke-dasharray="${Math.round((RING[i] ?? 40) * 0.73)} 50"
          transform="rotate(-90 ${cx} 82)" stroke-linecap="round"></circle>`
      : svg`<circle cx=${cx} cy="82" r="8" stroke="#333337" stroke-width="1.2" stroke-dasharray="2 3"></circle>`;
  };
  const wide = face?.rect
    ? boxPicture(`${id}-r`, 57, 73, 27, 18, face.rect)
    : held > 2
    ? svg`<rect class="ha-lit" x="58" y="74" width="22" height="16" rx="4" stroke-width="2"></rect>`
    : svg`<rect x="58" y="74" width="22" height="16" rx="4" stroke="#333337" stroke-width="1.2" stroke-dasharray="2 3"></rect>`;
  const widgets = face?.widgets ?? [];
  const places = phoneWidgetPlaces(widgets.map((w) => w.size));
  const home = places.map((p, i) => boxPicture(`${id}-h${i}`, p.x, p.y, p.w, p.h, widgets[i]!.picture));
  return html`<svg class="ha-art ha-phone" viewBox="0 0 92 184" width="68" height="136" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="${id}-case" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#3a3a3f"></stop><stop offset="0.5" stop-color="#1e1e21"></stop><stop offset="1" stop-color="#141416"></stop>
      </linearGradient>
    </defs>
    <rect x="2" y="1" width="88" height="182" rx="18" fill="url(#${id}-case)"></rect>
    <rect class=${state === "waiting" ? "ha-edge-wait" : ""} x="2.75" y="1.75" width="86.5" height="180.5" rx="17.25" stroke="rgba(255,255,255,0.10)" stroke-width="1.5"></rect>
    <rect x="6" y="5" width="80" height="174" rx="14" fill="#000"></rect>
    <rect x="35" y="11" width="22" height="7" rx="3.5" fill="#1a1a1c"></rect>
    <text x="46" y="62" text-anchor="middle" font-size="25" font-weight="300" letter-spacing="-0.6"
      fill=${state === "idle" ? "#5a5a5f" : "#f2f2f4"}>10:09</text>
    ${round(24, 0)}${round(46, 1)}
    ${wide}
    ${home}
    <rect x="31" y="172" width="30" height="3" rx="1.5" fill="#3a3a3f"></rect>
  </svg>`;
}

/** Where an iPad's Home Screen widgets stand in its picture: one row under the
 * clock, as many as fit, each as wide as its kind is beside a small one. */
export function padWidgetPlaces(sizes: readonly ("small" | "medium" | "large")[]): { x: number; y: number; w: number; h: number }[] {
  const wide = sizes.map((size) => (size === "medium" ? 52 : 25));
  let count = wide.length;
  const span = (n: number) => wide.slice(0, n).reduce((sum, w) => sum + w, 0) + 5 * Math.max(0, n - 1);
  while (count > 0 && span(count) > 164) count--;
  let x = 92 - span(count) / 2;
  return wide.slice(0, count).map((w) => {
    const place = { x, y: 98, w, h: 25 };
    x += w + 5;
    return place;
  });
}

/**
 * An iPad on its side, 118 by 88 unless the page sizes it, at its lock screen:
 * the clock over its three widget slots, as `homePhoneArt` draws them, and its
 * Home Screen widgets in a row under them.
 */
export function homePadArt(key: string, held: number, state: HomeArtState, face?: HomeFace): TemplateResult {
  const id = `ha-t-${idKey(key)}`;
  const round = (cx: number, i: number) => {
    const picture = face?.circles[i];
    if (picture) return roundPicture(`${id}-c${i}`, cx, 80, 9, picture);
    return i < held
      ? svg`<circle cx=${cx} cy="80" r="8" stroke="#242427" stroke-width="3"></circle>
        <circle class="ha-lit" cx=${cx} cy="80" r="8" stroke-width="3" stroke-dasharray="${Math.round((RING[i] ?? 40) * 0.73)} 50"
          transform="rotate(-90 ${cx} 80)" stroke-linecap="round"></circle>`
      : svg`<circle cx=${cx} cy="80" r="8" stroke="#333337" stroke-width="1.2" stroke-dasharray="2 3"></circle>`;
  };
  const wide = face?.rect
    ? boxPicture(`${id}-r`, 103, 71, 27, 18, face.rect)
    : held > 2
    ? svg`<rect class="ha-lit" x="104" y="72" width="22" height="16" rx="4" stroke-width="2"></rect>`
    : svg`<rect x="104" y="72" width="22" height="16" rx="4" stroke="#333337" stroke-width="1.2" stroke-dasharray="2 3"></rect>`;
  const widgets = face?.widgets ?? [];
  const home = padWidgetPlaces(widgets.map((w) => w.size)).map((p, i) => boxPicture(`${id}-h${i}`, p.x, p.y, p.w, p.h, widgets[i]!.picture));
  return html`<svg class="ha-art ha-pad" viewBox="0 0 184 138" width="118" height="88" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="${id}-case" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#3a3a3f"></stop><stop offset="0.5" stop-color="#1e1e21"></stop><stop offset="1" stop-color="#141416"></stop>
      </linearGradient>
    </defs>
    <rect x="1" y="1" width="182" height="136" rx="13" fill="url(#${id}-case)"></rect>
    <rect class=${state === "waiting" ? "ha-edge-wait" : ""} x="1.75" y="1.75" width="180.5" height="134.5" rx="12.25" stroke="rgba(255,255,255,0.10)" stroke-width="1.5"></rect>
    <rect x="7" y="7" width="170" height="124" rx="8" fill="#000"></rect>
    <circle cx="92" cy="4.2" r="1.1" fill="#0b0b0c"></circle>
    <text x="92" y="58" text-anchor="middle" font-size="33" font-weight="300" letter-spacing="-0.8"
      fill=${state === "idle" ? "#5a5a5f" : "#f2f2f4"}>10:09</text>
    ${round(66, 0)}${round(88, 1)}
    ${wide}
    ${home}
    <rect x="70" y="126" width="44" height="2.5" rx="1.25" fill="#3a3a3f"></rect>
  </svg>`;
}

/** A device the size of a list row's icon: its case, its black screen, and
 * one mark in the person's color when it holds anything. */
export function homeMiniArt(kind: "watch" | "iphone", lit: boolean): TemplateResult {
  return kind === "watch"
    ? html`<svg class="ha-mini" viewBox="0 0 140 180" width="20" height="26" fill="none" aria-hidden="true">
        <rect x="38" y="0" width="64" height="180" rx="10" fill="#26262a"></rect>
        <rect x="12" y="18" width="116" height="144" rx="36" fill="#3a3a3f"></rect>
        <rect x="22" y="28" width="96" height="124" rx="27" fill="#000"></rect>
        ${lit ? svg`<circle class="ha-lit" cx="70" cy="90" r="26" stroke-width="10"></circle>` : nothing}
      </svg>`
    : html`<svg class="ha-mini" viewBox="0 0 92 184" width="14" height="28" fill="none" aria-hidden="true">
        <rect x="2" y="1" width="88" height="182" rx="18" fill="#3a3a3f"></rect>
        <rect x="9" y="8" width="74" height="168" rx="12" fill="#000"></rect>
        ${lit ? svg`<rect class="ha-lit-fill" x="26" y="70" width="40" height="22" rx="6"></rect>` : nothing}
      </svg>`;
}

/** A device not paired yet, for the welcome's "Pick one": the watch or the
 * iPhone in dashed outline, drawn in the panel's own tokens through the
 * `hw-ghost` classes, since it stands for a device rather than showing one.
 * The one picked (`on`) has its outline lit and its screen says how it
 * pairs: the watch shows a sample code, the iPhone a camera frame. */
export function homeChoiceArt(kind: "watch" | "iphone", on: boolean): TemplateResult {
  if (kind === "watch") {
    return html`<svg class="ha-art hw-ghost-art" viewBox="0 0 140 180" width="130" height="167" fill="none" aria-hidden="true">
      <rect class="hw-ghost-faint" x="38.6" y="0.6" width="62.8" height="27" rx="7" stroke-width="1.2" stroke-dasharray="3 4"></rect>
      <rect class="hw-ghost-faint" x="38.6" y="152.4" width="62.8" height="27" rx="7" stroke-width="1.2" stroke-dasharray="3 4"></rect>
      <rect class="${on ? "hw-ghost-lit" : "hw-ghost"} hw-ghost-fill" x="12.75" y="18.75" width="114.5" height="142.5" rx="35.25" stroke-width="1.5" stroke-dasharray="5 4"></rect>
      <rect class="hw-ghost-faint" x="126.6" y="55.6" width="5.8" height="22.8" rx="2.5" stroke-width="1.2"></rect>
      ${on ? svg`<text class="hw-ghost-ink" x="70" y="70" text-anchor="middle" font-size="7" font-weight="500" letter-spacing="0.8">YOUR CODE</text>
        <text class="hw-ghost-ink hw-ghost-mono" x="70" y="96" text-anchor="middle" font-size="19" font-weight="500" letter-spacing="2">K7Q 4M2</text>
        <rect class="hw-ghost-faint" x="40" y="112" width="60" height="16" rx="8" stroke-width="1"></rect>
        <text class="hw-ghost-ink" x="70" y="123" text-anchor="middle" font-size="6.5">Pair with Home Assistant</text>` : nothing}
    </svg>`;
  }
  return html`<svg class="ha-art hw-ghost-art" viewBox="0 0 92 184" width="80" height="160" fill="none" aria-hidden="true">
    <rect class="${on ? "hw-ghost-lit" : "hw-ghost"} hw-ghost-fill" x="2.75" y="1.75" width="86.5" height="180.5" rx="17.25" stroke-width="1.5" stroke-dasharray="5 4"></rect>
    <rect class="hw-ghost-faint" x="35" y="11" width="22" height="7" rx="3.5" stroke-width="1"></rect>
    ${on ? svg`<path class="hw-ghost-ink-line" d="M26 66v-8h8M58 58h8v8M66 98v8h-8M34 106h-8v-8" stroke-width="1.6" stroke-linecap="round"></path>
      <path class="hw-ghost-lit" d="M30 82h32" stroke-width="1.2" stroke-linecap="round"></path>
      <text class="hw-ghost-ink" x="46" y="126" text-anchor="middle" font-size="6.8" font-weight="500">Scan to pair</text>` : nothing}
    <rect class="hw-ghost-faint-fill" x="31" y="170" width="30" height="3" rx="1.5"></rect>
  </svg>`;
}
