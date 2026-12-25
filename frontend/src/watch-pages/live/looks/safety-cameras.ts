// The stills of a camera behind a peephole, of what the cameras saw as prints
// on a pile, and of a wall of screens. The mock's drawings are "sa3peep",
// "sa3print" and "sa3wall" in tiles/safety.js.

import { type TemplateResult, html, nothing } from "lit";
import type { LiveEntity } from "../../live-tiles.js";
import { motionWords, rings, seenBy } from "../camera.js";
import { firstFit, line, sizeFor, wordsWidth } from "../fit.js";
import { type LiveDraw, type LiveStill, isGone } from "../kit.js";
import { CAMERA_PICTURES } from "../pictures.js";
import { art, clockWords, cssUrl, pictureOf, plainName } from "../words.js";
import { NO_ANSWER, called, cls, f1, foot, shade, two } from "./safety-kit.js";
import { VISITOR_PICTURE } from "./safety-pictures.js";

const CAMERA = /\b(camera|cam)\b/gi;
const PERSON = /\b(person|human|people|visitor)\b/;
const shot = (address: string, style: string, cl = ""): TemplateResult => html`<div class=${`sfp ${cl}`} style=${`${style};background-image:${cssUrl(address)}`}></div>`;
const at = (hour: number, minute: number): string => clockWords(new Date(2026, 0, 5, hour, minute));

/** The tile's cameras: its own first. */
const camerasOf = (t: LiveDraw): LiveEntity[] => (t.entity === undefined ? t.role("cameras") : [t.entity, ...t.role("cameras").filter((one) => one.entity_id !== t.entity!.entity_id)]);
const isOff = (camera: LiveEntity | undefined): boolean => isGone(camera) || camera!.state === "off";
/** A sensor says something now: an event's is for a moment only. */
const now = (one: LiveEntity): boolean => motionWords([one]) === "Motion now";

// ── a brass peephole ─────────────────────────────────────────────────────

export const peephole: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const gone = !t.sample && isOff(t.entity);
  const bell = t.sample || t.role("ring").some((one) => rings(one));
  const motion = t.role("motion");
  const person = motion.some((one) => PERSON.test(plainName(one)) && now(one));
  const there = !gone && (bell || person);
  const D = Math.min(b.w - (w ? 20 : 34), b.h - (w ? 50 : 64));
  const y = w ? 6 : 10;
  const ring = (d: number) => `width:${f1(d)}px;height:${f1(d)}px;margin-left:${f1(-d / 2)}px;top:${f1(y + (D - d) / 2)}px`;
  const l = D * 0.76;
  const picture = gone ? undefined : pictureOf(t.entity);
  // The middle of the picture fills the lens, and is closer while somebody is there.
  const lens = t.sample ? shot(VISITOR_PICTURE, `left:${f1(-l * 0.9)}px;top:${f1(-l * 0.24)}px;width:${f1(l * 2.3)}px;height:${f1(l * 1.56)}px`)
    : picture !== undefined ? shot(picture, there ? "inset:-17.5%" : "inset:0") : html`<div class="blank">${t.symbol(gone ? "video.slash.fill" : "video.fill", Math.round(l * 0.32))}</div>`;
  const last = t.sample ? "" : motionWords(motion);
  const say = gone ? ["No picture"] : there ? (w ? ["At the door"] : [!t.sample && bell ? "Someone is at the door" : "Someone is here now", "At the door"])
    : last === "" ? ["Picture shown", "Picture"] : w ? [last, last.replace(/^Quiet since /, "").replace(/^Motion (?=\d)/, "")] : [last, last.replace(/^Quiet since /, "Last at ")];
  return {
    cls: cls(gone, there && "on"),
    body: html`${there ? html`<div class="r rv" style=${ring(D * 1.1)}></div>` : nothing}<div class="r br" style=${ring(D)}></div><div class="r bv" style=${ring(D * 0.83)}></div><div class="r ln" style=${ring(l)}>${lens}<div class="gl"></div></div>${shade}${foot(t, called(t, "Front door", CAMERA), say)}`,
  };
};

// ── prints on a pile ─────────────────────────────────────────────────────

const BOX = '<svg viewBox="0 0 100 100" style="position:absolute;inset:0;width:100%;height:100%"><ellipse cx="53" cy="86" rx="25" ry="4.500" fill="#000" opacity=".5"/><path d="M32 62L68 62L74 67H29Z" fill="#c98d56"/><path d="M29 67H74V85H29Z" fill="#94602f"/><path d="M47 62h7l1.500 5h-9.500z" fill="#e3bb87"/><path d="M46 67h9.500v6h-9.500z" fill="#c79a62"/><path d="M60 74h10v7h-10z" fill="#ded8cb"/><path d="M62 76.500h6M62 78.800h4" stroke="#5a5650" stroke-width=".8"/></svg>';

export interface Print { at: number; words: string; icon: string; picture: string | undefined; camera: string }
/** Of these things the longest name an entity's own begins with. */
const ownerOf = (one: LiveEntity, cameras: readonly LiveEntity[]): LiveEntity | undefined =>
  cameras.length < 2 ? cameras[0] : cameras.filter((camera) => one.entity_id.split(".")[1]!.startsWith(camera.entity_id.split(".")[1]!.replace(/_(camera|cam)$/, ""))).sort((a, b) => b.entity_id.length - a.entity_id.length)[0];

/** What the cameras saw since midnight, the newest first, eight at most. The
 * home's states know only the last time of each kind. Two within a minute of
 * one camera are one, told by the kind that knows most. */
export function printsOf(cameras: readonly LiveEntity[], events: readonly LiveEntity[], pictures: readonly LiveEntity[], nameOf: (one: LiveEntity) => string, clock = new Date()): Print[] {
  const midnight = new Date(clock).setHours(0, 0, 0, 0);
  const groups = new Map<LiveEntity | undefined, LiveEntity[]>();
  for (const one of events) {
    const owner = ownerOf(one, cameras) ?? cameras[0];
    groups.set(owner, [...(groups.get(owner) ?? []), one]);
  }
  return [...groups].flatMap(([camera, list]) => {
    const seen = seenBy(list).filter((one) => one.at >= midnight && one.at <= clock.getTime() + 60_000);
    const told = seen.filter((one) => one.words !== "Motion" || !seen.some((other) => other !== one && Math.abs(other.at - one.at) < 60_000));
    return told.map((one): Print => {
      // Only a picture of that very moment, never the one of now.
      const image = pictures.find((p) => ownerOf(p, cameras) === camera && Math.abs(Date.parse(p.state ?? "") - one.at) <= 60_000);
      return { at: one.at, words: one.words === "Visitor" ? "Someone at the door" : one.words, icon: one.icon, picture: pictureOf(image), camera: camera === undefined ? "" : nameOf(camera).replace(CAMERA, "").trim() || nameOf(camera) };
    });
  }).sort((a, b) => b.at - a.at).slice(0, 8);
}

const TURNS = [-3, 5, -7, 3];

export const snapprints: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const cameras = t.sample ? [] : camerasOf(t);
  const events = t.role("events");
  const prints = t.sample ? [] : printsOf(cameras, events, t.role("pictures"), t.nameOf);
  const gone = !t.sample && cameras.length > 0 && cameras.every(isOff);
  const Pw = Math.min(b.w - (w ? 20 : 46), b.h - (w ? 53 : 75));
  const Ph = Pw * 1.06 + (w ? 0 : 2);
  const m = Pw * 0.06;
  const ih = Pw * 0.78;
  const print = (k: number, words: string, inside: TemplateResult) => {
    const most = w ? 11.5 : 13;
    return html`<div class="pr" style=${`z-index:${10 - k};width:${f1(Pw)}px;height:${f1(Ph)}px;margin-left:${f1(-Pw / 2)}px;top:${w ? 7 : 13}px;transform:translate(${f1((k % 2 ? 3 : -3) * Math.min(k, 1) * (w ? 1 : 1.6))}px,${f1(Math.min(k, 2) * (w ? 1 : 2))}px) rotate(${TURNS[k % 4]}deg)`}><div class="ph0" style=${`left:${f1(m)}px;right:${f1(m)}px;top:${f1(m)}px;height:${f1(ih)}px`}>${inside}<i></i></div><div class="cp" style=${`font-size:${sizeFor(words, Pw - 8, most)}px;top:${f1(m + ih)}px;line-height:${f1(Ph - ih - m)}px`}>${words}</div></div>`;
  };
  const sign = (icon: string) => html`<div class="blank">${t.symbol(icon, Math.round(ih * 0.4))}</div>`;
  let pile: TemplateResult[];
  let title: string | string[];
  let say: string | string[];
  if (t.sample) {
    pile = [print(0, at(17, 48), shot(CAMERA_PICTURES.drive, "inset:-4% -62% -4% -4%")), print(1, at(16, 18), html`${shot(CAMERA_PICTURES.door, "inset:-4% -28%")}${art(BOX)}`), print(2, at(11, 20), shot(VISITOR_PICTURE, "inset:-4% -28%"))];
    [title, say] = w ? ["Vehicle", "1 of 3"] : ["Vehicle", ["Driveway, 1 of 3 today", "1 of 3 today"]];
  } else if (prints.length === 0) {
    // One empty print: nothing seen, or nothing that could tell.
    pile = [print(0, "", html`<div class="blank"></div>`)];
    const name = called(t, "Front door", CAMERA);
    [title, say] = gone ? [name, NO_ANSWER] : cameras.length === 0 ? ["No cameras yet", ""] : events.length === 0 ? [name, ["This camera tells nothing about visitors", "Tells of no visitors", "Tells nothing"]] : ["Nothing today", name];
  } else {
    pile = prints.slice(0, 4).map((one, k) => print(k, clockWords(new Date(one.at)), one.picture === undefined ? sign(one.icon) : shot(one.picture, "inset:0")));
    const first = prints[0]!;
    const count = `1 of ${prints.length}`;
    title = [first.words, first.words === "Someone at the door" ? "Visitor" : first.words];
    say = gone ? NO_ANSWER : w ? count : [`${first.camera}, ${count} today`, `${count} today`];
  }
  return { cls: cls(gone), body: html`${pile}<div class="foot" style=${`z-index:21;height:${w ? 34 : 52}px`}></div><div class="sfw">${foot(t, title, say)}</div>` };
};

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
.k-peephole{background:linear-gradient(90deg,#0004,transparent 12%,transparent 88%,#0004),repeating-linear-gradient(90deg,#0000 0 9px,#00000016 10px 11px,#ffffff08 12px 15px),linear-gradient(100deg,#6b3f26,#824d2f 30%,#673a22 62%,#7a472a)!important}.k-peephole .r{position:absolute;left:50%;border-radius:50%}.k-peephole .br{background:conic-gradient(from 210deg,#7a5a20,#f8e2a4 14%,#a67c30 27%,#ffefc0 42%,#8d6726 55%,#e2be70 70%,#6e4f1a 84%,#7a5a20);box-shadow:0 7px 18px #0009,inset 0 0 0 1px #fff6}.k-peephole .bv{background:linear-gradient(160deg,#241808,#4b3716);box-shadow:inset 0 3px 8px #000}.k-peephole .ln{overflow:hidden;background:#05070b}.k-peephole .gl{position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 50% 52%,transparent 40%,#0009 68%,#000e 78%),radial-gradient(ellipse 34% 20% at 33% 17%,#ffffff80,transparent)}.k-peephole .rv{box-shadow:0 0 0 2px #fff;opacity:.4}
.k-snapprints{background:radial-gradient(120% 90% at 50% 20%,#5a4a3c,#2a221d)!important}.k-snapprints .pr{position:absolute;left:50%;background:linear-gradient(#fdfcf8,#ece9e1);border-radius:4px;box-shadow:0 6px 16px #0008,0 1px 2px #0006;color:#2a2c33}.k-snapprints .ph0{position:absolute;overflow:hidden;border-radius:2px;box-shadow:inset 0 0 0 1px #0002}.k-snapprints .ph0 i{position:absolute;inset:0;background:linear-gradient(150deg,#ffffff30,transparent 40%)}.k-snapprints .cp{position:absolute;left:0;right:0;text-align:center;font-weight:600;letter-spacing:-.01em;white-space:nowrap}.k-snapprints .sfw{position:absolute;inset:0;z-index:22}
.k-videowall{background:linear-gradient(#2a2d33,#121317)!important}.k-videowall .mo{position:absolute;overflow:hidden;background:#05070a;border-radius:9px;box-shadow:0 0 0 1.5px #000,0 0 0 2.5px #ffffff1c,0 3px 8px #0008}.wx .k-videowall .mo{border-radius:7px}.k-videowall .mo .sc{position:absolute;inset:0;background:repeating-linear-gradient(#0000 0 2px,#00000014 2px 3px),radial-gradient(130% 120% at 50% 45%,transparent 58%,#000a),linear-gradient(160deg,#ffffff24,transparent 26%)}.k-videowall .mo.sfa:after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 2px #ffb340}.k-videowall .mo.old .pc{filter:grayscale(1) brightness(.6)}.k-videowall .old .blank{background:#0a0c10}
.k-videowall .lb{position:absolute;left:8px;bottom:6px;right:6px;white-space:nowrap}.wx .k-videowall .lb{left:6px;bottom:4px}.k-videowall .tm{position:absolute;right:9px;top:8px;display:flex;align-items:center;gap:6px}.k-videowall .tm i{width:7px;height:7px;border-radius:50%;background:#ff453a}.k-videowall .of{position:absolute;color:#fff;line-height:0}`;
