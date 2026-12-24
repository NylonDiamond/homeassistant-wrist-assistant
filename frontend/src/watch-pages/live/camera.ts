// The stills of cameras (the strip, its buttons, earlier today), and with them
// people (`people.ts`) and doors (`doors.ts`). The mock's drawings are in
// 30-camera-people-doors.js.

import { type TemplateResult, html, nothing } from "lit";
import type { LiveEntity } from "../live-tiles.js";
import { DOOR_STYLES, opening, still } from "./doors.js";
import { type LiveFamily, type LiveStill, isGone } from "./kit.js";
import { PEOPLE_STYLES, map, person } from "./people.js";
import { CAMERA_PICTURES } from "./pictures.js";
import { ageWords, clockWords, cssUrl, minutesSince, pictureOf, plainName, sinceWords } from "./words.js";

type Shot = keyof typeof CAMERA_PICTURES;

/** When a sensor last had something to say: an event's own time, else when it
 * changed. */
const heardAt = (entity: LiveEntity): number => Date.parse(entity.entity_id.startsWith("event.") ? entity.state ?? "" : entity.last_changed ?? "");
const minutesFrom = (at: number, now: number) => Math.max(0, (now - at) / 60_000);

/** What a camera's sensors saw last: "Motion now", "Motion 4 min ago", "Quiet
 * since 6:12 PM"; nothing where none says. */
export function motionWords(sensors: readonly LiveEntity[], now = Date.now()): string {
  const there = sensors.filter((one) => !isGone(one));
  if (there.some((one) => !one.entity_id.startsWith("event.") && one.state === "on")) return "Motion now";
  const last = Math.max(...there.map(heardAt).filter(Number.isFinite));
  if (!Number.isFinite(last)) return "";
  const minutes = minutesFrom(last, now);
  if (minutes < 1) return "Motion now";
  return minutes < 180 ? `Motion ${ageWords(minutes)} ago` : `Quiet since ${sinceWords({ entity_id: "", last_changed: new Date(last).toISOString() }, new Date(now)) ?? ""}`;
}

/** Whether the doorbell rings: its sensor is on, or its event is of the last
 * minute. */
export function rings(bell: LiveEntity | undefined, now = Date.now()): boolean {
  if (bell === undefined || isGone(bell)) return false;
  return bell.entity_id.startsWith("event.") ? minutesFrom(heardAt(bell), now) < 1 : bell.state === "on";
}

const camera: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const nar = b.w < (w ? 130 : 230);
  const cameras = t.entity === undefined ? t.role("cameras") : [t.entity, ...t.role("cameras").filter((one) => one.entity_id !== t.entity!.entity_id)];
  const first = cameras[0];
  const many = t.sample ? (nar ? 1 : 4) : cameras.length;
  const gone = !t.sample && isGone(first);
  const called = t.sample ? (t.name === t.face.name ? "Front Door" : t.name) : t.entity !== undefined || first === undefined ? t.name : t.nameOf(first);
  // "Garage Camera" is "Garage" where only that fits.
  const name = called.length * (w ? 7 : 8) > b.w - (w ? 34 : 44) - (b.low ? b.w * 0.3 : 0) ? called.replace(/\s+cam(era)?$/i, "") : called;
  const ring = !t.sample && !gone && rings(t.role("ring")[0]);
  const low = b.low;
  const big = b.h >= (w ? 90 : 110);
  const at = t.sample ? CAMERA_PICTURES.door : gone ? undefined : pictureOf(first);
  // The picture lies over its symbol: one that does not come leaves the symbol.
  const strip = html`<div class="stp" style="--i:0"><div class="fr" style="--k:0"><div class="im no">${low ? nothing : t.symbol(gone ? "video.slash.fill" : "video.fill", w ? 24 : 34)}</div>${at === undefined ? nothing : html`<div class=${`im${t.sample ? " pc-door" : ""}`} style=${`background-image:${cssUrl(at)}`}></div>`}</div></div><div class="shd2"></div>`;
  const dots = (up = "") => (many < 2 ? nothing : html`<div class=${`dts ${up}`}>${Array.from({ length: Math.min(many, 8) }, (_, k) => html`<i class=${k === 0 ? "o" : ""}></i>`)}</div>`);
  const edge = html`<div class="edge"></div>`;
  const cls = `${ring ? "ring" : ""}${low ? (b.w < (w ? 120 : 200) ? " low nar" : " low") : ""}${gone ? " gone" : ""}`;
  const symbol = (icon: string) => t.symbol(icon, w ? 15 : 18);
  if (ring) {
    const said = w || b.w < 230 ? "At the door" : "Someone is at the door";
    const buzz = html`${edge}<div class="bz"></div>`;
    if (low) return { cls, body: html`${strip}<div class="ts" style=${`right:${w ? 44 : nar ? 52 : 104}px`}><div class="nm" style=${w ? "" : "margin-top:1px"}>${w && nar ? "Door" : said}</div><div class="sub">${w && nar ? "Rings" : many > 1 ? name : "Ringing now"}</div></div><div class="btn wh one" style=${w || nar ? "" : "padding:0 15px;display:flex;gap:7px;align-items:center"}>${symbol("microphone.fill")}${w || nar ? nothing : "Talk"}</div>${buzz}` };
    if (b.w < (w ? 140 : 150) || !big) return { cls, body: html`${strip}<div class="ts"><div class="nm ink">${said}</div><div class="sub" style="color:#ffffffd0">Ringing now</div></div>${buzz}` };
    const label = (word: string) => (b.w >= 300 ? html`<span>${word}</span>` : nothing);
    const lock = t.role("lock")[0];
    const light = t.role("light")[0];
    const open = lock !== undefined && /^(unlocked|unlocking|open|opening)$/.test(lock.state ?? "");
    const lit = light?.state === "on";
    return { cls, body: html`${strip}<div class="tag"><span class="bell">${t.symbol("bell.fill", w ? 12 : 15)}</span>${said}</div>${dots("up")}<div class="bts"><div class="btn wh">${symbol("microphone.fill")}${label("Talk")}</div>${lock === undefined ? nothing : html`<div class=${`btn${open ? " open" : ""}`}>${symbol(open ? "lock.open.fill" : "lock.fill")}${label(open ? "Lock" : "Unlock")}</div>`}${light === undefined ? nothing : html`<div class=${`btn${lit ? " lamp" : ""}`}>${symbol(lit ? "lightbulb.fill" : "lightbulb")}${label("Light")}</div>`}</div>${buzz}` };
  }
  const mot = t.sample ? "Motion 4 min ago" : gone ? "Offline" : motionWords(t.role("motion"));
  const sub = b.w < (w ? 140 : 130) ? mot.replace(/^Motion (?=\d)/, "").replace(/^Quiet since /, "") : mot;
  const right = many < 2 ? "right:0" : low ? (w ? "right:62px" : nar ? "right:46px" : "right:80px") : nar ? "right:0" : "";
  return { cls, body: html`${strip}<div class="ts" style=${low ? "bottom:auto" : ""}><div class="t1" style=${`--k:0;--i:0;${right}`}><div class="nm ink" style=${w && nar && name.length * 7.2 + 14 > b.w - 20 ? "font-size:12px;letter-spacing:-.02em" : ""}><i class=${`lv${gone ? " off" : ""}`}></i>${name}</div>${b.w < (w ? 80 : 104) || (many > 1 && low && nar) || sub === "" ? nothing : html`<div class="sub ink">${sub}</div>`}</div></div>${dots(nar ? "up" : "")}${edge}` };
};

/** Words of a camera at a door, which people talk through. */
const AT_A_DOOR = /door|bell|porch|entr|gate|intercom/;

const camact: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const gone = !t.sample && isGone(t.entity);
  const button = (icon: string, words: string, cls = "") => html`<div class=${cls}><b>${t.symbol(icon, w ? 17 : 22)}</b><span class="sub">${words}</span></div>`;
  const lock = t.role("lock")[0];
  const light = t.role("light")[0];
  const open = lock !== undefined && /^(unlocked|unlocking|open|opening)$/.test(lock.state ?? "");
  const lit = t.sample || light?.state === "on";
  const buttons: TemplateResult[] = [];
  // Which cameras take sound the panel cannot see: those at a door are drawn
  // with Talk.
  if (t.sample || (t.entity !== undefined && AT_A_DOOR.test(plainName(t.entity)))) buttons.push(button("microphone.fill", "Talk"));
  if (t.sample || lock !== undefined) buttons.push(button(open ? "lock.open.fill" : "lock.fill", open ? "Lock" : "Unlock", open ? "open" : ""));
  if (t.sample || light !== undefined) buttons.push(button(lit ? "lightbulb.fill" : "lightbulb", "Light", lit ? "lamp" : ""));
  else buttons.push(button("speaker.slash.fill", "Sound"));
  if (!w || buttons.length < 3) buttons.push(button("camera.fill", "Save"));
  return { cls: `clear${gone ? " gone" : ""}`, body: html`<div class="r">${buttons}</div>` };
};

const KINDS: readonly (readonly [RegExp, string, string])[] = [
  [/visitor|doorbell|ring|bell|button/, "Visitor", "bell.fill"], [/person|human|people/, "Person", "person.fill"], [/vehicle|\bcar\b/, "Vehicle", "car.fill"],
  [/package|parcel/, "Package", "shippingbox.fill"], [/animal|\bpet\b|\bdog\b|\bcat\b/, "Animal", "pawprint.fill"],
];
export interface Seen { at: number; words: string; icon: string }
/** What a camera's sensors saw, the newest first, each kind once: only the last
 * time of each is in the home's states. */
export function seenBy(sensors: readonly LiveEntity[]): Seen[] {
  const by = new Map<string, Seen>();
  for (const one of sensors) {
    const at = heardAt(one);
    if (isGone(one) || !Number.isFinite(at)) continue;
    const words = plainName(one);
    const kind = KINDS.find(([about]) => about.test(words)) ?? (one.attributes?.device_class === "doorbell" ? KINDS[0]! : [/./, "Motion", "figure.walk"] as const);
    if (at > (by.get(kind[1])?.at ?? 0)) by.set(kind[1], { at, words: kind[1], icon: kind[2] });
  }
  return [...by.values()].sort((a, b) => b.at - a.at);
}

const SAMPLE_LOG: readonly (readonly [number, number, string, Shot])[] = [[21, 37, "Someone at the door", "door"], [17, 48, "Alex came home", "door"], [16, 18, "Package left", "door"]];

const camlog: LiveStill = (t) => {
  const w = t.box.watch;
  const row = (lead: TemplateResult, words: string, time: string) => html`<div class="ln">${lead}${w ? html`<div class="col"><div class="nm">${words}</div><div class="sub">${time}</div></div>` : html`<div class="nm">${words}</div><div class="sub">${time}</div>`}</div>`;
  if (t.sample) return { body: html`<div class="pad">${SAMPLE_LOG.map(([h, m, words, shot]) => row(html`<div class="pc" style=${`background-image:${cssUrl(CAMERA_PICTURES[shot])}`}></div>`, words, clockWords(new Date(2026, 0, 5, h, m))))}</div>` };
  const seen = seenBy(t.role("events")).slice(0, 3);
  if (seen.length === 0) return { cls: isGone(t.entity) ? "gone" : "", body: html`<div class="pad"><div class="ln"><div class="pc sy">${t.symbol(t.icon, w ? 16 : 19)}</div><div class="col"><div class="nm">Nobody yet</div><div class="sub">${isGone(t.entity) ? "Offline" : "Who comes by shows here"}</div></div></div></div>` };
  return { body: html`<div class="pad">${seen.map((one) => row(html`<div class="pc sy">${t.symbol(one.icon, w ? 16 : 19)}</div>`, one.words, minutesSince({ entity_id: "", last_changed: new Date(one.at).toISOString() })! < 1 ? "Now" : sinceWords({ entity_id: "", last_changed: new Date(one.at).toISOString() })!))}</div>` };
};

export const cameraFamily: LiveFamily = {
  stills: { camera, camact, camlog, person, map, opening, still },
  styles: `
.pc,.k-camera .im{background:#12151b center/cover no-repeat}.k-camera{background:#0c0e12!important}.k-camera .stp,.k-camera .fr{position:absolute;inset:0}.k-camera .stp{transform:translateX(calc(var(--i)*-1*(100% + 6px)))}
.k-camera .fr{overflow:hidden;left:calc(var(--k)*(100% + 6px));right:auto;width:100%}.k-camera .im{position:absolute;inset:0 -7%;width:auto;height:auto;transform:translateX(calc((var(--i) - var(--k))*6%));background-position:50% 58%}
.k-camera .im.pc-door{background-position:54% 48%}.k-camera .im.no{display:grid;place-items:center;padding-bottom:26px;background:radial-gradient(90% 120% at 50% 20%,#2a3140,#12151b);color:#ffffff4d}
.k-camera.low .im{inset:0 -5% 0 30%}.k-camera.nar .im{inset:0 -45% 0 30%}
.k-camera .shd2{position:absolute;inset:0;background:linear-gradient(transparent 44%,#000000b8);pointer-events:none}.k-camera.low .shd2{background:linear-gradient(90deg,#0b0d11 30%,#0b0d11c0 46%,#0b0d1100 78%)}
.k-camera .edge{position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px #ffffff24,inset 0 1px 0 #ffffff1c;pointer-events:none}
.k-camera .ts{position:absolute;left:14px;right:14px;bottom:12px;height:36px}.wx .k-camera .ts{left:10px;right:10px;bottom:8px;height:31px}.k-camera.low .ts{bottom:auto;top:50%;margin-top:-18px}.wx .k-camera.low .ts{margin-top:-16px}
.k-camera .t1{position:absolute;left:0;right:44px;bottom:0}.k-camera .t1 .sub{color:#ffffffd0}
.k-camera .lv{display:inline-block;width:7px;height:7px;border-radius:50%;background:#ff453a;margin:0 7px 1.5px 1px;animation:cmlv 2.4s ease-in-out infinite}.k-camera .lv.off{background:none;box-shadow:inset 0 0 0 1.5px #ffffffa0;animation:none}.wx .k-camera .lv{width:6px;height:6px;margin-right:5px}@keyframes cmlv{50%{opacity:.35}}
.k-camera .dts{position:absolute;right:15px;bottom:17px;display:flex;gap:5px}.k-camera .dts i{width:6px;height:6px;border-radius:3px;background:#ffffff70}.k-camera .dts i.o{width:15px;background:#fff}.wx .k-camera .dts{right:11px;bottom:12px;gap:4px}.wx .k-camera .dts i{width:5px;height:5px}.wx .k-camera .dts i.o{width:11px}.k-camera .dts.up{bottom:auto;top:15px}.wx .k-camera .dts.up{top:11px}
.k-camera .bz{position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 2.5px #fff;animation:cmbz 1.5s ease-in-out infinite;pointer-events:none}@keyframes cmbz{0%,100%{opacity:.95}50%{opacity:.2}}
.k-camera .tag{position:absolute;left:12px;top:12px;height:28px;padding:0 11px 0 9px;border-radius:14px;background:#fff;color:#111;font-size:13px;font-weight:600;display:flex;align-items:center;gap:6px}.wx .k-camera .tag{left:8px;top:8px;height:23px;font-size:11.5px;padding:0 9px 0 7px;gap:4px}.k-camera .tag .bell{animation:cmbell 1.5s infinite;transform-origin:50% 0}@keyframes cmbell{0%,50%,100%{transform:none}8%,24%{transform:rotate(15deg)}16%,32%{transform:rotate(-15deg)}40%{transform:rotate(7deg)}}
.k-camera .bts{position:absolute;left:12px;right:12px;bottom:12px;display:flex;gap:8px}.wx .k-camera .bts{left:8px;right:8px;bottom:8px;gap:6px}.k-camera .bts .btn{flex:1;display:flex;align-items:center;justify-content:center;gap:7px;background:#2a2d35d9;font-size:14px}.k-camera .btn.wh{background:#fff!important;color:#111}.k-camera .bts .btn.lamp{color:#ffd08a}.k-camera .bts .btn.open{background:#ff9f0a;color:#fff}.k-camera.ring:not(.low) .shd2{background:linear-gradient(transparent 30%,#000000d0)}
.k-camera .one{position:absolute;right:8px;top:50%;margin-top:-20px}.wx .k-camera .one{margin-top:-17px;right:6px}
.k-camact .r{position:absolute;inset:0;display:flex;justify-content:space-around}.k-camact .r>div{width:72px;display:flex;flex-direction:column;align-items:center;gap:6px;padding-top:4px}.wx .k-camact .r>div{width:48px;gap:3px;padding-top:2px}.k-camact b{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;background:#ffffff24}.wx .k-camact b{width:38px;height:38px;background:#33333a}.solid .k-camact b{background-color:#3a3a40}.k-camact .lamp b{background:#ffb35c!important;color:#fff}.k-camact .open b{background:#ff9f0a!important}.k-camact .sub{color:#ffffffd0;overflow:visible}
.k-camlog .ln{display:flex;align-items:center;gap:12px;flex:1;min-height:0}.wx .k-camlog .ln{gap:8px}.k-camlog .pc{width:60px;height:38px;border-radius:8px;flex:none}.wx .k-camlog .pc{width:44px;height:32px;border-radius:7px}.k-camlog .pc.sy{display:grid;place-items:center;background:#ffffff1c;color:#c3d2f5;width:38px;border-radius:19px}.wx .k-camlog .pc.sy{width:32px;border-radius:16px}.k-camlog .pad{padding:9px 14px 9px 10px}.wx .k-camlog .pad{padding:7px 9px 7px 8px}.k-camlog .sub{margin-left:auto}.wx .k-camlog .sub,.k-camlog .col .sub{margin:0}
${PEOPLE_STYLES}
${DOOR_STYLES}`,
};
