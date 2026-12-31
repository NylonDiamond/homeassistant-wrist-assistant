// The still of a wall of screens. The mock's drawing is "sa3wall" in
// tiles/safety.js.

import { type TemplateResult, html, nothing } from "lit";
import type { LiveEntity } from "../../live-tiles.js";
import { motionWords } from "../camera.js";
import { firstFit, line, wordsWidth } from "../fit.js";
import { type LiveDraw, type LiveStill, isGone } from "../kit.js";
import { CAMERA_PICTURES } from "../pictures.js";
import { art, cssUrl, pictureOf, plainName } from "../words.js";
import { cls, f1, two } from "./safety-kit.js";
import { VISITOR_PICTURE } from "./safety-pictures.js";

const CAMERA = /\b(camera|cam)\b/gi;
const PERSON = /\b(person|human|people|visitor)\b/;
const shot = (address: string, style: string, cl = ""): TemplateResult => html`<div class=${`sfp ${cl}`} style=${`${style};background-image:${cssUrl(address)}`}></div>`;

/** The tile's cameras: its own first. */
const camerasOf = (t: LiveDraw): LiveEntity[] => (t.entity === undefined ? t.role("cameras") : [t.entity, ...t.role("cameras").filter((one) => one.entity_id !== t.entity!.entity_id)]);
const isOff = (camera: LiveEntity | undefined): boolean => isGone(camera) || camera!.state === "off";
/** A sensor says something now: an event's is for a moment only. */
const now = (one: LiveEntity): boolean => motionWords([one]) === "Motion now";

/** Of these things the longest name an entity's own begins with. */
const ownerOf = (one: LiveEntity, cameras: readonly LiveEntity[]): LiveEntity | undefined =>
  cameras.length < 2 ? cameras[0] : cameras.filter((camera) => one.entity_id.split(".")[1]!.startsWith(camera.entity_id.split(".")[1]!.replace(/_(camera|cam)$/, ""))).sort((a, b) => b.entity_id.length - a.entity_id.length)[0];

// ── a wall of screens ────────────────────────────────────────────────────

/** A camera crossed out. */
const crossed = (z: number): TemplateResult => art(`<svg width="${z}" height="${z}" viewBox="0 0 20 20" style="flex:none;display:block" aria-hidden="true"><path d="M3.500 5.500h7.500a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H3.500a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2zM14.500 9l4-2.500v7l-4-2.500z" fill="currentColor"/><path d="M3 2.500L17 17.500" stroke="#0b0c0f" stroke-width="4"/><path d="M3 2.500L17 17.500" stroke="currentColor" stroke-width="1.800" stroke-linecap="round"/></svg>`);

interface Screen { name: string; say: string; moves: boolean; off: boolean; picture: string | undefined; style: string }
const WALL: readonly Screen[] = [
  { name: "Front door", say: "Someone is here now", moves: true, off: false, picture: VISITOR_PICTURE, style: "inset:0 -6%;background-position:50% 55%" },
  { name: "Driveway", say: "", moves: false, off: false, picture: CAMERA_PICTURES.drive, style: "inset:0 -50% 0 -5%" },
  { name: "Backyard", say: "", moves: false, off: false, picture: CAMERA_PICTURES.yard, style: "inset:0" },
  { name: "Living", say: "", moves: false, off: true, picture: CAMERA_PICTURES.living, style: "inset:0" },
];

export const videowall: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const most = w ? 4 : 5;
  const motion = t.role("motion");
  const cameras = camerasOf(t);
  let all: Screen[] = t.sample ? [...WALL] : cameras.map((one) => {
    const own = motion.filter((sensor) => (cameras.length < 2 ? sensor : ownerOf(sensor, cameras) === one));
    const off = isOff(one);
    const moving = !off && own.some(now);
    const name = t.nameOf(one).replace(CAMERA, "").replace(/\s+/g, " ").trim() || t.nameOf(one);
    return { name, say: off ? "" : moving && own.some((sensor) => PERSON.test(plainName(sensor)) && now(sensor)) ? "Someone is here now" : motionWords(own), moves: moving, off, picture: pictureOf(one), style: "inset:0" };
  });
  // One that moves takes the last small place.
  if (all.length > most) {
    const kept = all.slice(0, most);
    const late = kept.some((one) => one.moves) ? undefined : all.slice(most).find((one) => one.moves);
    all = late === undefined ? kept : [...kept.slice(0, -1), late];
  }
  if (all.length === 0) return { cls: cls(false), body: html`<div class="pad" style="align-items:center;justify-content:center;gap:6px">${t.symbol("video.fill", w ? 24 : 34)}${two(w, "Add your cameras", "", b.w - 28)}</div>` };
  const p = w ? 6 : 9;
  const gp = w ? 5 : 7;
  const n = all.length;
  const [W1, H1] = [b.w - 2 * p, b.h - 2 * p];
  const alone = n === 1;
  const side = !alone && (!w || b.h < 100);
  const sw = side ? (w ? 58 : Math.round(W1 * 0.29)) : 0;
  const sh = alone ? 0 : side ? (H1 - gp * (n - 2)) / (n - 1) : 40;
  const bw = side ? W1 - sw - gp : W1;
  const bh = side || alone ? H1 : H1 - sh - gp;
  const tw = alone ? 0 : (W1 - gp * (n - 2)) / (n - 1);
  // Beside two or more it is as high as they are; one small screen keeps its shape.
  const shh = side && n === 2 ? Math.min(sh, sw * 0.8) : sh;
  const screens = all.map((c, i) => {
    const big = i === 0;
    const j = i - 1;
    const r = big ? [p, p, bw, bh] : side ? [p + bw + gp, p + j * (sh + gp), sw, shh] : [p + j * (tw + gp), p + bh + gp, tw, sh];
    const px = r[2]! - (w ? 12 : 16);
    const off = c.off ? "Off" : "";
    // The clock and its red dot stand only on a live picture.
    const live = t.sample ? html`<div class="tm nm ink"><i></i>9:41</div>` : nothing;
    return html`<div class=${`mo${c.moves ? " sfa" : ""}${c.off ? " old" : ""}`} style=${`left:${f1(r[0]!)}px;top:${f1(r[1]!)}px;width:${f1(r[2]!)}px;height:${f1(r[3]!)}px`}>
      ${c.picture === undefined ? html`<div class="blank" style=${big || w ? "" : "padding-bottom:16px"}>${c.off || (!big && !w && r[3]! < 46) ? nothing : t.symbol("video.fill", Math.round(Math.min(r[2]!, r[3]!) * 0.28))}</div>` : shot(c.picture, c.style, "pc")}<div class="sc"></div>
      ${big ? html`<div class="lb">${two(w, c.name, c.say, px)}</div>${c.off ? html`<div class="tm nm ink">${crossed(16)}Off</div>` : live}`
        : html`${w ? nothing : html`<div class="lb">${smallName(c.name, px - (c.off && r[3]! < 44 ? 20 : 0))}</div>`}${off === "" ? nothing : html`<div class="of" style=${`right:${w ? 5 : 7}px;top:${w ? 5 : 6}px`}>${crossed(w ? 13 : 16)}</div>`}`}</div>`;
  });
  return { cls: cls(false), body: html`${screens}` };
};
/** The name on a small screen: whole, else its first word where that is most of it. */
function smallName(name: string, px: number): TemplateResult {
  const first = name.split(/\s+/)[0]!;
  const said = wordsWidth(name, 10.5) <= px ? name : firstFit(px, 10.5, name, first);
  return line("sub ink", said, px, 12.5, "color:#fff;font-weight:600");
}

export const SAFETY_CAMERA_STYLES = `
.sf .sfp{position:absolute;background-repeat:no-repeat;background-size:cover;background-position:center}.sf .blank{position:absolute;inset:0;display:grid;place-items:center;background:radial-gradient(90% 120% at 50% 20%,#2a3140,#12151b);color:#ffffff70}
.k-videowall{background:linear-gradient(#2a2d33,#121317)!important}.k-videowall .mo{position:absolute;overflow:hidden;background:#05070a;border-radius:9px;box-shadow:0 0 0 1.5px #000,0 0 0 2.5px #ffffff1c,0 3px 8px #0008}.wx .k-videowall .mo{border-radius:7px}.k-videowall .mo .sc{position:absolute;inset:0;background:repeating-linear-gradient(#0000 0 2px,#00000014 2px 3px),radial-gradient(130% 120% at 50% 45%,transparent 58%,#000a),linear-gradient(160deg,#ffffff24,transparent 26%)}.k-videowall .mo.sfa:after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 2px #ffb340}.k-videowall .mo.old .pc{filter:grayscale(1) brightness(.6)}.k-videowall .old .blank{background:#0a0c10}
.k-videowall .lb{position:absolute;left:8px;bottom:6px;right:6px;white-space:nowrap}.wx .k-videowall .lb{left:6px;bottom:4px}.k-videowall .tm{position:absolute;right:9px;top:8px;display:flex;align-items:center;gap:6px}.k-videowall .tm i{width:7px;height:7px;border-radius:50%;background:#ff453a}.k-videowall .of{position:absolute;color:#fff;line-height:0}`;
