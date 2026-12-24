// The stills of a room, a light, a shade and a fan. The mock's drawings are in
// 01-light.js and 10-room-shade-fan.js. The light is the pattern for the rest.

import { html, nothing } from "lit";
import type { LiveEntity } from "../live-tiles.js";
import { type LiveFamily, type LiveStill, type Rgb, WARMTH_TRACK, clamp, fillColor, isGone, kelvinRgb, level, numberOf, rail, rgbCss } from "./kit.js";
import { plainStill } from "./plain.js";

/** What a light's drawing reads of it. */
interface Lamp {
  on: boolean;
  gone: boolean;
  /** Brightness in percent; a light with none is at 100 while on. */
  v: number;
  /** Whether it has brightness to slide, and warmth. */
  slides: boolean;
  warm: boolean;
  kelvin: number;
  color: Rgb;
}

const SAMPLE_LAMP: Lamp = { on: true, gone: false, v: 70, slides: true, warm: true, kelvin: 2800, color: kelvinRgb(2800) };
const COLOR_MODES: ReadonlySet<string> = new Set(["hs", "rgb", "rgbw", "rgbww", "xy"]);

export function lampOf(entity: LiveEntity | undefined): Lamp {
  const modes = Array.isArray(entity?.attributes?.supported_color_modes) ? (entity.attributes.supported_color_modes as unknown[]) : [];
  const slides = modes.length === 0 ? numberOf(entity, "brightness") !== undefined : modes.some((m) => m !== "onoff");
  const brightness = numberOf(entity, "brightness");
  const kelvin = numberOf(entity, "color_temp_kelvin") ?? 2700;
  const rgb = entity?.attributes?.rgb_color;
  const colored = COLOR_MODES.has(String(entity?.attributes?.color_mode ?? "")) && Array.isArray(rgb) && rgb.length === 3 && rgb.every((c) => typeof c === "number");
  return {
    on: entity?.state === "on",
    gone: isGone(entity),
    v: brightness === undefined ? 100 : Math.max(1, Math.round(brightness / 2.55)),
    slides,
    warm: modes.includes("color_temp"),
    kelvin,
    color: colored ? (rgb as unknown as Rgb) : kelvinRgb(kelvin),
  };
}

const light: LiveStill = (t) => {
  const s = t.sample ? SAMPLE_LAMP : lampOf(t.entity);
  const { watch: w, h, w: width, low, tall } = t.box;
  const v = s.on ? s.v : 0;
  const line = s.warm && s.on;
  const icon = html`<span class="ic0 ink">${t.symbol(t.icon, low ? (w ? 18 : 23) : w ? 20 : 27)}</span>`;
  const value = s.gone ? "Offline" : !s.on ? "Off" : s.slides ? html`${s.v}<small>%</small>` : "On";
  const dim = s.on ? "" : " off";
  const track = line ? rail((s.kelvin - 2200) / (6500 - 2200), WARMTH_TRACK) : nothing;
  const x = line ? " x" : "";
  // The grip stands between the symbol and the words, never on them.
  const fill = (from: number, to: number) => {
    const top = h * (1 - v / 100);
    const at = clamp(top + (w ? 5 : 7), from, to);
    return html`<div class="fill" style=${`--v:${v}%`}>${s.on && s.slides && to >= from ? html`<i class="grip" style=${`top:${(at - top).toFixed(1)}px`}></i>` : nothing}</div>`;
  };
  const body = low
    ? html`${s.slides || !s.on ? level(v) : html`<div class="lvt" style="--v:100%"></div>`}<div class=${`pad r${x}${width < (w ? 130 : 210) ? " sm" : ""}`}>${icon}<div class="nm ink sp">${t.name}</div><div class=${`val ink${dim}`} style=${`font-size:${w ? 15 : 19}px`}>${value}</div></div>${track}`
    : width < (w ? 96 : 150) || tall
      ? html`${fill(w ? 37 : 51, h - (line ? (w ? 15 : 25) : w ? 10 : 20) - (w ? 49 : 60))}<div class=${`pad t${x}`}>${icon}<div class=${`end val ink${dim}`}>${value}</div><div class="nm ink" style="max-width:100%;margin-top:3px">${t.name}</div></div>${track}`
      : html`${fill(w ? 6 : 8, h - (line ? (w ? 14 : 22) : w ? 9 : 14) - (w ? 24 : 30))}<div class="pad" style=${line ? `padding-bottom:${w ? 14 : 22}px` : ""}><div class="row" style="justify-content:space-between;align-items:flex-start">${icon}<div class=${`val ink${dim}`}>${value}</div></div><div class="end nm ink">${t.name}</div></div>${track}`;
  const color = rgbCss(s.color);
  return { body, cls: s.on ? "on" : s.gone ? "gone" : "", vars: `--c:${color};--mix:${color};--f1:${fillColor(s.color)};--f2:${fillColor(s.color, 4.8)}` };
};

export const roomFamily: LiveFamily = {
  stills: { light, room: plainStill, shade: plainStill, fan: plainStill },
  styles: `
.k-light .fill{background:linear-gradient(var(--f1),var(--f2));box-shadow:inset 0 1.5px 0 var(--c)}.k-light:not(.on) .fill{height:0;box-shadow:none}
.k-light .ic0{color:#ffffff86;height:27px;display:grid;place-items:center}.wx .k-light .ic0{height:20px}.k-light.on .ic0{color:#fff}.k-light.on .val small{opacity:1}
.k-light .pad.t{align-items:center;padding:16px 6px 20px}.k-light .pad.t.x{padding-bottom:25px}.wx .k-light .pad.t{padding:11px 4px 10px}.wx .k-light .pad.t.x{padding-bottom:15px}
.k-light .pad.r{flex-direction:row;align-items:center;gap:12px;padding:0 15px 0 8px}.wx .k-light .pad.r{padding:0 11px 0 6px;gap:8px}
.k-light .pad.r .ic0{width:40px;flex:none}.wx .k-light .pad.r .ic0{width:28px}
.k-light .pad.r.sm{gap:6px;padding-left:6px}.k-light .pad.r.sm .ic0{width:34px}.wx .k-light .pad.r.sm .ic0{width:22px}
.k-light .pad.r.x{padding-bottom:9px}.wx .k-light .pad.r.x{padding-bottom:6px}
.k-light .off{opacity:.62}
`,
};
