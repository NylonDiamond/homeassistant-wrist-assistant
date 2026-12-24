// The stills of a person and of the family's map. The mock's drawings are in
// 30-camera-people-doors.js.

import { type TemplateResult, html, nothing } from "lit";
import type { LiveEntity } from "../live-tiles.js";
import { type LiveDraw, type LiveStill, clamp, isGone, numberOf } from "./kit.js";
import { facePicture, svgAddress } from "./pictures.js";
import { art, cssUrl, digits, minutesOf, pictureOf, plainName, seedOf, sinceWords } from "./words.js";

export interface Somebody {
  name: string;
  /** Not known where. */
  gone: boolean;
  home: boolean;
  at: string;
  since: string | undefined;
  /** Minutes to home, while something says. */
  eta: number;
  /** "8.4 mi" */
  far: string;
  /** How much of the way is done, in percent. */
  way: number;
  battery: number | undefined;
  /** An address, else the first letter on a color. */
  face: string | undefined;
  hue: number;
}

/** Behind a first letter: none is the green of home or the blue of coming. */
const HUES = [268, 322, 14, 38, 186, 240] as const;

export function somebody(entity: LiveEntity | undefined, name: string, more: { eta?: LiveEntity | undefined; distance?: LiveEntity | undefined; battery?: LiveEntity | undefined; heading?: string | undefined; short?: boolean } = {}): Somebody {
  const gone = isGone(entity);
  const state = entity?.state ?? "";
  const home = state === "home";
  const minutes = gone || home || more.heading === "away_from" ? undefined : minutesOf(more.eta);
  const eta = minutes === undefined ? 0 : Math.round(minutes);
  const far = numberOf(more.distance);
  const unit = more.distance?.attributes?.unit_of_measurement;
  return {
    name, gone, home,
    at: gone ? "Unknown" : home ? "Home" : state === "not_home" ? "Away" : state,
    since: gone ? undefined : sinceWords(entity, new Date(), more.short),
    eta: eta > 0 && eta < 1000 ? eta : 0,
    far: far === undefined || home ? "" : `${digits(far, far < 10 ? 1 : 0)} ${typeof unit === "string" ? unit : "mi"}`,
    way: 100 * (1 - Math.min(eta, 45) / 45),
    battery: numberOf(more.battery),
    face: pictureOf(entity), hue: HUES[seedOf(entity?.entity_id ?? name) % HUES.length]!,
  };
}

const sample = (who: "alex" | "sam" | "mia"): Somebody => {
  const one = { gone: false, home: false, eta: 0, far: "", way: 0, face: facePicture(who), hue: 0 };
  return who === "alex" ? { ...one, name: "Alex", home: true, at: "Home", since: "5:48 PM", battery: 82 }
    : who === "sam" ? { ...one, name: "Sam", at: "Work", since: "1:05 PM", eta: 20, far: "8.4 mi", way: 46, battery: 57 }
      : { ...one, name: "Mia", at: "Piano", since: "6:24 PM", battery: 12 };
};

const ringColor = (s: Somebody) => (s.home ? "#30c55a" : s.eta > 0 ? "#4aa3ff" : "#8b929e");
const cell = (v: number) => art(`<svg width="19" height="10" viewBox="0 0 19 10"><rect x=".6" y=".6" width="15.300" height="8.800" rx="2.600" fill="none" stroke="currentColor" stroke-opacity=".55" stroke-width="1.100"/><rect x="2" y="2" width="${((12.5 * Math.max(v, 14)) / 100).toFixed(1)}" height="6" rx="1.500" fill="${v < 20 ? "#ff453a" : "currentColor"}"/><path d="M17.200 3.400v3.200c.8-.2 1.300-.8 1.300-1.600s-.5-1.400-1.300-1.600z" fill="currentColor" opacity=".55"/></svg>`);
const face = (s: Somebody, z: number, more = "", battery = true): TemplateResult => html`<div class="face0" style=${`--z:${z.toFixed(1)}px;--rc:${ringColor(s)};${more}`}><i class="fc" style=${`background:${s.face === undefined ? "" : `${cssUrl(s.face)} center/cover,`}hsl(${s.hue} 32% 46%)`}>${s.face === undefined ? html`<b style=${`font-size:${(z * 0.44).toFixed(1)}px`}>${[...s.name.trim()][0]?.toUpperCase() ?? ""}</b>` : nothing}</i>${battery && s.battery !== undefined && s.battery < 20 && z > 30 ? html`<span class="bt">${cell(s.battery)}</span>` : nothing}</div>`;

/** Words of a place as large as they fit in `room`. */
const placeSize = (words: string, room: number, most: number) => clamp(room / (Math.max(words.length, 1) * 0.58), 13, most).toFixed(1);

const person: LiveStill = (t) => {
  const distance = t.role("distance")[0];
  const heading = distance === undefined ? undefined : t.state(distance.entity_id.replace(/_distance$/, "_direction_of_travel"))?.state;
  const s: Somebody = t.sample ? { ...sample("alex"), ...(t.name === t.face.name ? {} : { name: t.name }) }
    : somebody(t.entity, t.box.w < 150 && t.name.length * 7.3 > t.box.w - 12 ? t.name.split(" ")[0]! : t.name, { eta: t.role("eta")[0], distance, battery: t.role("battery")[0], heading, short: t.box.w < 150 });
  const b = t.box;
  const w = b.watch;
  const mv = s.eta > 0;
  const go = mv ? " go" : "";
  const value = mv ? html`${s.eta}<small> min</small>` : s.at;
  const since = s.since === undefined ? "" : `Since ${s.since}`;
  const sub = mv ? "Coming home" : s.gone ? "No location" : since !== "" ? since : s.far === "" ? "" : `${s.far} away`;
  const phone = !w && b.w > 260 && b.h > 140 && s.battery !== undefined ? `, phone ${Math.round(s.battery)}%` : "";
  const cls = s.gone ? "gone" : "";
  const vars = `--c:${ringColor(s)}`;
  const val = (room: number, most: number) => html`<div class=${`val${go}`} style=${mv && most === (w ? 18 : 23) ? "" : `font-size:${mv ? most : placeSize(s.at, room, most)}px`}>${value}</div>`;
  if (b.low) {
    const small = b.w < (w ? 130 : 230);
    return { cls, vars, body: html`<div class="pad r">${face(s, w ? 31 : 39)}<div class="col sp"><div class="nm">${s.name}</div><div class=${`sub${small ? go : ""}`}>${small ? (mv ? `${s.eta}${w ? " min" : " min away"}` : s.at) : mv && !w ? `Coming home${s.far === "" ? "" : `, ${s.far} away`}` : sub}</div></div>${small ? nothing : val(b.w * 0.36, w ? 15 : 19)}</div>` };
  }
  if (b.w < (w ? 90 : 150) || b.tall) {
    const tiny = w && b.w < 90;
    const z = Math.min(b.w * 0.62, b.h - (w ? (tiny ? 50 : 68) : 92), w ? 52 : 84);
    return { cls, vars, body: html`<div class="pad t"><div style="flex:1;display:grid;place-items:center;margin:-3px 0 3px">${face(s, z)}</div>${tiny ? html`<div class="nm">${s.name}</div><div class=${`sub${go}`}>${mv ? `${s.eta} min` : s.at}</div>` : html`<div class=${w ? "nm" : "sub"} style="color:#fff">${s.name}</div>${val(b.w - 14, w ? 16 : 23)}${w ? nothing : html`<div class="sub">${mv ? "away" : sub}</div>`}`}</div>` };
  }
  if (mv && b.w > (w ? 150 : 260)) {
    const z = w ? 34 : 46;
    return { cls, vars, body: html`<div class="pad"><div class="way"><span class="e">${t.symbol(/work|office/i.test(s.at) ? "briefcase.fill" : "mappin.and.ellipse", w ? 15 : 20)}</span><div class="ln" style=${`--p:${s.way.toFixed(1)}%`}><i></i></div>${face(s, z, `left:calc(27px + (100% - 54px)*${(s.way / 100).toFixed(3)} - ${z / 2}px)`)}<span class="e h">${t.symbol("house.fill", w ? 16 : 21)}</span></div><div class="end row"><div class="col sp"><div class="nm">${s.name}</div><div class="sub">Coming home${s.far === "" ? "" : `, ${s.far}${w ? "" : " away"}`}${phone}</div></div><div class="val go">${value}</div></div></div>` };
  }
  if (w && b.w < 150) return { cls, vars, body: html`<div class="pad">${face(s, 32, "margin:2px 0 0 2px")}<div class="end"><div class="nm">${s.name}</div><div class=${`sub${go}`}>${mv ? `${s.eta} min away` : s.at}</div></div></div>` };
  const z = w ? 31 : 46;
  return { cls, vars, body: html`<div class="pad"><div class="row" style="justify-content:space-between;align-items:flex-start;gap:10px">${face(s, z, "margin:2px 0 0 2px")}${val(b.w - z - (w ? 36 : 46), w ? 18 : 23)}</div><div class="end"><div class="nm">${s.name}</div><div class="sub">${sub}${phone}</div></div></div>` };
};

// ── the street map: a grid of streets bent a little, a river, a park, two
// main roads. No real place: the panel has no map, the phone draws its own ──

type Spot = readonly [number, number];
const street = (u: number, v: number): Spot => [u * 62 + 22 * Math.sin(v * 0.42 + 0.5) + v * 9 - 30, v * 50 + 20 * Math.sin(u * 0.38) - u * 5 + 24];
const PLACES = { home: street(4, 9), school: street(11, 11) } as const;
const ROUTE: readonly Spot[] = [[13, 3], [13, 6], [8, 6], [8, 9], [4, 9]];
const along = (a: Spot, b: Spot, n: number): Spot[] => Array.from({ length: n + 1 }, (_, i) => street(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n));
const line = (points: readonly Spot[]) => `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`;
const WAY = ROUTE.slice(1).flatMap((q, i) => along(ROUTE[i]!, q, 24));
const chance = (a: number, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
let ground: string | undefined;
function streets(): string {
  if (ground !== undefined) return ground;
  const river = (i: number): Spot => [i * 52 - 60, 150 + i * 9 + 60 * Math.sin(i * 0.42 + 2.2) + i * i * 0.55];
  const water = line(Array.from({ length: 48 }, (_, i) => river(i / 2)));
  const wet = (p: Spot) => Math.min(...Array.from({ length: 48 }, (_, i) => Math.hypot(river(i / 2)[0] - p[0], river(i / 2)[1] - p[1])));
  let blocks = "";
  let small = "";
  let main = "";
  for (let u = -1; u < 17; u++) {
    for (let v = -1; v < 16; v++) {
      if (wet(street(u + 0.5, v + 0.5)) < 44) continue;
      const park = (u >= 5 && u <= 6 && v >= 11 && v <= 12) || (u === 1 && v >= 5 && v <= 6) || (u >= 11 && u <= 12 && v === 7);
      const k = chance(u + 9, v + 5);
      if (park) {
        blocks += `<path d='${line([street(u, v), street(u + 1, v), street(u + 1, v + 1), street(u, v + 1)])}z' fill='#1a2f26'/>`;
        for (let i = 0; i < 9; i++) {
          const q = street(u + 0.12 + 0.76 * chance(i, u + v * 3), v + 0.12 + 0.76 * chance(i + 9, u * 5 + v));
          blocks += `<circle cx='${q[0].toFixed(1)}' cy='${q[1].toFixed(1)}' r='${(2.5 + 3 * chance(i, 3)).toFixed(1)}' fill='#24433a'/>`;
        }
        continue;
      }
      const n = k > 0.75 ? 1 : k > 0.35 ? 3 : 4;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < 2; j++) {
          if (chance(u * 7 + i, v * 11 + j) < 0.16) continue;
          const g = 0.8 / n;
          const a = 0.1 + i * g + 0.02;
          const A = a + g - 0.045;
          const c = 0.14 + j * 0.37;
          const C = c + 0.27 + 0.07 * chance(i + u, j + v);
          blocks += `<path d='${line([street(u + a, v + c), street(u + A, v + c), street(u + A, v + C), street(u + a, v + C)])}z' fill='${chance(i + u, v + j * 4) > 0.5 ? "#1d222a" : "#20252e"}'/>`;
        }
      }
    }
  }
  for (let u = -1; u < 18; u++) {
    const p = line(along([u, -1], [u, 16], 26));
    if (u === 4 || u === 8 || u === 13) main += p;
    else small += p;
  }
  for (let v = -1; v < 16; v++) {
    const p = line(along([-1, v], [18, v], 26));
    if (v === 6 || v === 9) main += p;
    else small += p;
  }
  ground = svgAddress(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1000 760' width='1000' height='760'><rect width='1000' height='760' fill='#15181e'/>${blocks}<path d='${small}' fill='none' stroke='#2b313b' stroke-width='5'/><path d='${water}' fill='none' stroke='#1d3a52' stroke-width='52' stroke-linejoin='round'/><path d='${water}' fill='none' stroke='#19324a' stroke-width='46' stroke-linejoin='round'/><path d='${main}' fill='none' stroke='#101318' stroke-width='13'/><path d='${main}' fill='none' stroke='#3c4451' stroke-width='9.500'/></svg>`);
  return ground;
}

interface OnMap { s: Somebody; at: Spot | undefined }

/** Where each is on the drawn map: as far apart as they are, with home where
 * the home's own zone is. Without a place only somebody at home can be drawn. */
export function placeAll(people: readonly { entity: LiveEntity; s: Somebody }[], zone: LiveEntity | undefined): { home: Spot; people: OnMap[] } {
  const where = (entity: LiveEntity | undefined) => {
    const lat = numberOf(entity, "latitude");
    const long = numberOf(entity, "longitude");
    return lat === undefined || long === undefined ? undefined : ([lat, long] as const);
  };
  const center = where(zone) ?? people.map((one) => (one.s.home ? where(one.entity) : undefined)).find((one) => one !== undefined);
  const known = people.map(({ entity, s }) => {
    const at = where(entity);
    if (s.gone) return undefined;
    if (s.home) return [0, 0] as const;
    if (at === undefined || center === undefined) return undefined;
    return [(at[1] - center[1]) * 111.32 * Math.cos((center[0] * Math.PI) / 180), (center[0] - at[0]) * 110.57] as const;
  });
  const all = [[0, 0] as const, ...known.filter((one) => one !== undefined)];
  const xs = all.map((one) => one[0]);
  const ys = all.map((one) => one[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min(520 / Math.max(x1 - x0, 0.001), 340 / Math.max(y1 - y0, 0.001), 220);
  const spot = (one: readonly [number, number]): Spot => (known.every((p) => p === undefined || (p[0] === 0 && p[1] === 0)) ? PLACES.home : [500 + (one[0] - (x0 + x1) / 2) * k, 400 + (one[1] - (y0 + y1) / 2) * k]);
  return { home: spot([0, 0]), people: people.map((one, i) => ({ s: one.s, at: known[i] === undefined ? undefined : spot(known[i]) })) };
}

/** Who is on the map, with the minutes of the sensor named for each. */
function onMap(t: LiveDraw): { home: Spot; people: OnMap[] } {
  if (t.sample) {
    return { home: PLACES.home, people: [{ s: sample("alex"), at: PLACES.home }, { s: sample("sam"), at: WAY[Math.round((WAY.length - 1) * 0.46)] }, { s: sample("mia"), at: PLACES.school }] };
  }
  const own = t.entity !== undefined && /^(person|device_tracker)\./.test(t.entity.entity_id) ? [t.entity] : [];
  const who = [...own, ...t.role("who").filter((one) => one.entity_id !== own[0]?.entity_id)].slice(0, 8);
  const etas = t.role("etas");
  return placeAll(who.map((entity) => {
    const name = t.nameOf(entity);
    const first = name.toLowerCase().split(" ")[0]!;
    return { entity, s: somebody(entity, name, { eta: etas.find((one) => plainName(one).split(/[ .]/).includes(first)) }) };
  }), t.state("zone.home"));
}

const map: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const { home, people } = onMap(t);
  const min = b.w < (w ? 130 : 230);
  const one = people.length === 1;
  const inside = people.filter((p) => p.s.home).length;
  const out = people.filter((p) => !p.s.home && !p.s.gone).length;
  const words = people.length === 0 ? "Nobody picked yet" : inside === people.length ? (one ? "At home" : "Everyone is home") : out === 0 ? (inside === 0 ? "No location" : `${inside} home`) : inside === 0 ? (one ? "Away" : `${out} out`) : `${inside} home, ${out} out`;
  const pins = people.filter((p): p is { s: Somebody; at: Spot } => p.at !== undefined);
  const spots = pins.length === 0 ? [home] : pins.map((p) => p.at);
  const bg = `background-image:${cssUrl(streets())}`;
  if (b.low) {
    const k = Math.max(b.w / 1000, b.h / 760, 0.4);
    return { body: html`<div class="mp" style=${`${bg};opacity:.45;transform:translate(${(b.w * 0.7 - home[0] * k).toFixed(1)}px,${(b.h / 2 - home[1] * k).toFixed(1)}px) scale(${k.toFixed(4)})`}></div><div class="sh" style="background:linear-gradient(90deg,#15181e 30%,#15181e00)"></div><div class="pad r3">${people.slice(0, 4).map((p) => face(p.s, w ? 26 : 34, "", false))}<div class="col sp">${min ? nothing : html`<div class="nm">${t.name}</div><div class="sub">${words}</div>`}</div></div>` };
  }
  const z = min ? (w ? 21 : 28) : w ? 27 : b.h < 165 ? 30 : 38;
  const H = b.h - (min ? 20 : w ? 18 : 40);
  const top = z + 12;
  const X = spots.map((p) => p[0]);
  const Y = spots.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)];
  const k = Math.max(clamp(Math.min((b.w - z - (min ? 14 : w ? 24 : 44)) / (x1 - x0 || 1), (H - top - (w ? 4 : 12)) / (y1 - y0 || 1)), 0.1, 1.3), b.w / 1000, b.h / 760);
  const tx = clamp(b.w / 2 - ((x0 + x1) / 2) * k, b.w - 1000 * k, 0);
  // In the middle, but never with the topmost face out of the tile.
  const ty = clamp(Math.max(top + (H - top) / 2 - ((y0 + y1) / 2) * k, z + 9 - y0 * k), b.h - 760 * k, 0);
  // Who is at one place stands side by side.
  const beside = pins.map((p, i) => {
    const same = pins.map((q, j) => j).filter((j) => Math.hypot(pins[j]!.at[0] - p.at[0], pins[j]!.at[1] - p.at[1]) * k < z * 0.7);
    return (same.indexOf(i) - (same.length - 1) / 2) * z * 0.72;
  });
  const at = (p: Spot, dx = 0) => `left:${clamp(p[0] * k + tx + dx, z / 2, b.w - z / 2).toFixed(1)}px;top:${(p[1] * k + ty).toFixed(1)}px`;
  const only = one ? people[0]!.s : undefined;
  const title = only === undefined ? t.name : only.gone || !(w || min) ? only.name : `${only.name} ${only.home ? "at home" : only.at === "Away" ? "is away" : `at ${only.at}`}`;
  const sub = only === undefined ? words : only.eta > 0 ? `${only.eta} min away` : only.gone ? "No location" : w || min ? (only.since === undefined ? words : `Since ${only.since}`) : `${only.home ? "At home" : only.at === "Away" ? "Away" : `At ${only.at}`}${only.since === undefined ? "" : ` since ${only.since}`}`;
  const route = t.sample ? art(`<svg viewBox="0 0 1000 760" width="1000" height="760"><path d="${line(WAY.slice(Math.round((WAY.length - 1) * 0.46)))}" fill="none" stroke="#4aa3ff" stroke-width="${((w ? 3.4 : 4.5) / k).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/></svg>`) : nothing;
  return { body: html`<div class="mp" style=${`${bg};transform:translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${k.toFixed(4)})`}>${route}</div><div class="hm" style=${at(home)}></div>${pins.map((p, i) => html`<div class="pin" style=${`${at(p.at, beside[i])};--rc:${ringColor(p.s)};z-index:1`}>${face(p.s, z, "", false)}</div>`)}<div class="sh"></div><div class="ts" style=${min || one ? "right:8px" : ""}>${(w || min) && only === undefined ? nothing : html`<div class="nm ink">${title}</div>`}<div class="sub ink">${sub}</div></div>${min || people.length < 2 ? nothing : html`<div class="dts">${[0, ...people].map((_, i) => html`<i class=${i === 0 ? "o" : ""}></i>`)}</div>`}` };
};

export { map, person };

export const PEOPLE_STYLES = `
.face0{width:var(--z);height:var(--z);border-radius:50%;flex:none;position:relative;box-shadow:0 0 0 2.5px var(--rc);padding:2px}.face0 .fc{display:grid;place-items:center;width:100%;height:100%;border-radius:50%}.face0 .fc b{font-weight:600;font-style:normal;line-height:1;color:#fff;letter-spacing:-.02em}.face0 .bt{position:absolute;left:62%;bottom:-3px;background:#1d1e23;border-radius:8px;padding:3px 5px;box-shadow:0 0 0 1px #ffffff26;color:#fff;display:flex}.face0 .bt svg{display:block}.wx .face0 .bt{padding:2px 4px;left:60%;bottom:-3px}
.k-person .pad.r{flex-direction:row;align-items:center;gap:12px;padding:0 15px 0 10px}.wx .k-person .pad.r{gap:9px;padding:0 10px 0 7px}.k-person .pad.t{align-items:center;padding:16px 6px 14px;text-align:center}.wx .k-person .pad.t{padding:9px 5px 8px}.k-person .val{font-size:23px;min-width:0;max-width:100%;overflow:hidden;text-overflow:ellipsis;line-height:1.2;margin:-.06em 0}.wx .k-person .val{font-size:18px}.k-person .go{color:color-mix(in srgb,var(--c) 72%,#fff)}.k-person .pad.t>div{max-width:100%}
.k-person .way{position:relative;height:50px;margin:2px 2px 0}.wx .k-person .way{height:36px}.k-person .way .ln{position:absolute;left:27px;right:27px;top:50%;height:4px;margin-top:-2px;border-radius:2px;background:#ffffff2e}.k-person .way .ln i{position:absolute;left:0;top:0;bottom:0;border-radius:2px;width:var(--p);background:linear-gradient(90deg,#4aa3ff40,#4aa3ff)}.k-person .way .e{position:absolute;top:50%;margin-top:-10px;color:#ffffff8c}.k-person .way .e.h{right:0;color:#30c55a}.k-person .way .face0{position:absolute;top:50%;margin-top:calc(var(--z)/-2)}
.k-map{background:#15181e!important}.k-map .mp{position:absolute;left:0;top:0;width:1000px;height:760px;transform-origin:0 0;background:0 0/1000px 760px no-repeat}.k-map .mp svg{position:absolute;inset:0}
.k-map .pin{position:absolute;transform:translate(-50%,-100%);padding-bottom:7px;filter:drop-shadow(0 3px 6px #000a)}.k-map .pin:after{content:"";position:absolute;left:50%;bottom:0;width:11px;height:9px;margin-left:-5.5px;background:var(--rc);clip-path:polygon(0 0,100% 0,50% 100%)}.k-map .pin .face0{padding:0;background:var(--rc)}.k-map .hm{position:absolute;width:12px;height:12px;margin:-6px;border-radius:50%;background:#30c55a;box-shadow:0 0 0 3px #30c55a45,0 0 0 1.5px #fff inset}
.k-person .pad.r .face0 .bt{left:30%;bottom:-6px}.k-map .pad.r3{flex-direction:row;align-items:center;padding:0 12px;gap:0}.k-map .r3 .face0{margin-right:-5px;background:#15181e}.k-map .r3 .col{margin-left:18px}.wx .k-map .pad.r3{padding:0 9px}.wx .k-map .r3 .col{margin-left:13px}
.k-map .sh{position:absolute;inset:0;background:linear-gradient(transparent 52%,#0c0e12e8);pointer-events:none;box-shadow:inset 0 0 0 1px #ffffff20;border-radius:inherit}.k-map .ts{position:absolute;left:14px;right:80px;bottom:12px}.wx .k-map .ts{left:10px;right:60px;bottom:8px}.k-map .ts .sub{color:#ffffffc4}.k-map .dts{position:absolute;right:15px;bottom:17px;display:flex;gap:5px}.k-map .dts i{width:6px;height:6px;border-radius:3px;background:#ffffff70}.k-map .dts i.o{width:15px;background:#fff}.wx .k-map .dts{right:11px;bottom:12px;gap:4px}.wx .k-map .dts i{width:5px;height:5px}.wx .k-map .dts i.o{width:11px}
`;
