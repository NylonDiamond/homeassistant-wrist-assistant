// Several lamps in one picture: a street of rooms, dots, a chandelier, stained
// glass and a shelf in its real colors. Boards 9A, 9G, 9H, 9J and 9P of the mock.

import { type TemplateResult, html, nothing } from "lit";
import type { LivePlain } from "../dress/plain.js";
import { type LiveDraw, type LiveStill, artId } from "../kit.js";
import { nameLine, roomName } from "../shades.js";
import { type Crowd, type Lamp, R, amt, bulbsOf, colorOf, colored, crowdOf, crowdPlain, eachLamp, foot, friendly, inOrder, isMain, mix, picture, readLamp, roomIn, sample, signAt, stars, warnAt } from "./lights-kit.js";

// ── a street: every house a room, every window a lamp ────────────────────

interface House { name: string; lamps: Lamp[]; front: number; other: boolean }

const at = (icon: string) => ({ icon });
const off = (icon: string) => ({ icon, on: false });
const HOME: readonly House[] = ([
  ["Hall", [sample("Hall", 55, 2700, at("light.recessed.fill"))]],
  ["Kitchen", [sample("Island", 88, 3500, at("light.recessed.fill")), sample("Ceiling", 40, 3000, off("lamp.ceiling.fill"))]],
  ["Living", [sample("Sofa", 46, 2500, at("lamp.floor.fill")), sample("Ceiling", 70, 3000, at("lamp.ceiling.fill")), sample("Shelf", 60, 2700, off("light.strip.2"))]],
  ["Bedroom", [sample("Bed Lamp", 30, 2300, at("lamp.table.fill")), sample("Ceiling", 50, 2900, off("lamp.ceiling.fill"))]],
  ["Office", [sample("Desk", 85, 5200, at("lamp.desk.fill")), sample("Ceiling", 60, 4600, off("light.panel.fill"))]],
] as const).map(([name, lamps], front) => ({ name, lamps: [...lamps], front, other: false }));

/** Windows of a house, from the ground up. */
const FLOORS = 3;

/** By the room's name, or as the lights were picked; those of no room last. */
function housesOf(t: LiveDraw): House[] {
  if (t.sample) return HOME.map((one) => ({ ...one }));
  const houses: House[] = [];
  const lost: Lamp[] = [];
  for (const entity of eachLamp(t, t.role("lights"))) {
    const room = t.roomOf(entity);
    const name = friendly(entity);
    if (room === undefined) { lost.push(readLamp(entity, name)); continue; }
    const lamp = readLamp(entity, name.toLowerCase().startsWith(`${room.toLowerCase()} `) ? name.slice(room.length + 1) : name);
    const house = houses.find((one) => one.name === room);
    if (house === undefined) houses.push({ name: room, lamps: [lamp], front: 0, other: false });
    else house.lamps.push(lamp);
  }
  if (!t.picked("lights")) {
    houses.forEach((one) => one.lamps.sort((a, b) => inOrder(a.name, b.name)));
    houses.sort((a, b) => inOrder(a.name, b.name));
  }
  return lost.length === 0 ? houses : [...houses, { name: "Other", lamps: lost, front: 0, other: true }];
}

/** Those with the most lights, in the street's order, so a name keeps its place
 * and its front. The house of no room only where a place is left. */
export function streetOf(houses: readonly House[], watch: boolean): House[] {
  const largest = (all: readonly House[], most: number) => {
    const picks = new Set(all.filter((one) => !one.other).sort((a, b) => b.lamps.length - a.lamps.length).slice(0, most));
    const other = all.find((one) => one.other);
    if (picks.size < most && other !== undefined) picks.add(other);
    return all.filter((one) => picks.has(one));
  };
  const street = largest(houses, 5).map((one, front) => ({ ...one, front }));
  return watch ? largest(street, 3) : street;
}

const litWords = (s: Crowd): string => (s.lamps.length === 0 || s.here === 0 ? s.word : s.on === 0 ? "All dark" : `${s.on} light${s.on > 1 ? "s" : ""} on`);

/** The five fronts: gable, flat roof, steps, bell, cut gable. */
const FRONTS = [["#4a3a3c", "#2f262b"], ["#3d4757", "#272e3b"], ["#5a4034", "#38292a"], ["#3c4d49", "#263331"], ["#4d4459", "#2f2a3a"]] as const;
function roofOf(front: number, x: number, x2: number, top: number, ty: number, gh: number): string {
  const [wide, m] = [x2 - x, (x + x2) / 2];
  const by = (n: number) => R(wide * n);
  const [a, b, c, d] = [R(x), R(x2), R(top), R(ty)];
  if (front === 0) return `L${a} ${c}L${R(m)} ${d}L${b} ${c}`;
  if (front === 1) return `L${a} ${R(top - gh * 0.35)}H${b}`;
  if (front === 2) return `L${a} ${c}h${by(0.14)}v${R(-gh * 0.36)}h${by(0.14)}v${R(-gh * 0.36)}h${by(0.13)}v${R(-gh * 0.28)}H${R(x2 - wide * 0.41)}v${R(gh * 0.28)}h${by(0.13)}v${R(gh * 0.36)}h${by(0.14)}v${R(gh * 0.36)}H${b}`;
  if (front === 3) return `L${a} ${c}C${R(x + wide * 0.24)} ${c} ${R(x + wide * 0.18)} ${d} ${R(m)} ${d}C${R(x2 - wide * 0.18)} ${d} ${R(x2 - wide * 0.24)} ${c} ${b} ${c}`;
  return `L${a} ${c}L${R(x + wide * 0.2)} ${R(ty + 2)}H${R(x2 - wide * 0.2)}L${b} ${c}`;
}

export const townhouses: LiveStill = (t) => {
  const { watch: w, w: W, h: H } = t.box;
  const every = housesOf(t);
  const shown = streetOf(every, w);
  // The watch shows three rooms of the example, and counts nothing.
  const houses = t.sample && w ? shown.length === 3 ? [HOME[1]!, HOME[2]!, HOME[3]!] : shown : shown;
  const s = crowdOf(every.flatMap((one) => one.lamps));
  const id = artId("street");
  const hw = Math.min(W / Math.max(1, houses.length), W / 3);
  const from = (W - hw * houses.length) / 2;
  const gy = R(H - (w ? 20 : 31));
  const fl = w ? 34 : 40;
  const base = w ? 3 : 19;
  let [defs, front, water] = ["", "", ""];
  const signs: TemplateResult[] = [];
  houses.forEach(({ lamps, front: kind }, k) => {
    const [c1, c2] = FRONTS[kind % 5]!;
    const windows = lamps.slice(0, FLOORS);
    const [x, x2] = [from + k * hw, from + (k + 1) * hw];
    const m = (x + x2) / 2;
    const top = gy - base - windows.length * fl - 3;
    const gh = w ? 8 : 17;
    const ty = top - gh;
    const roof = roofOf(kind % 5, x, x2, top, ty, gh);
    defs += `<linearGradient id="${id}f${k}" x2="0" y2="1"><stop stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`;
    if (!w) front += `<path d="M${R(m + hw * (kind % 5 === 3 ? 0.17 : 0.2))} ${R(ty + 3)}h8v${gh}h-8z" fill="${c2}"/>`;
    front += `<path d="M${R(x)} ${gy}${roof}V${gy}z" fill="url(#${id}f${k})"/><path d="M${R(x)} ${gy}${roof}" fill="none" stroke="#ffffff30"/>`;
    if (kind % 5 === 1) front += `<path d="M${R(x - 1)} ${R(top - gh * 0.35)}H${R(x2 + 1)}v4H${R(x - 1)}z" fill="#59667a"/>`;
    if (!w) front += `<path d="M${R(m - 7)} ${gy}v-13a7 4 0 0 1 14 0v13z" fill="#0f1016"/><path d="M${R(m - 10)} ${gy}h20v-1.5h-20z" fill="#0008"/><path d="M${R(x)} ${R(gy - base)}H${R(x2)}" stroke="#ffffff1c"/>`;
    windows.forEach((lamp, j) => {
      const c = colorOf(lamp);
      const wh = fl - (w ? 8 : 11);
      const wy = R(top + 6 + (windows.length - 1 - j) * fl);
      const a = amt(lamp);
      // One that does not answer is half there, with a sign in its window.
      const frame = lamp.gone ? 0.2 : lamp.on ? 0.95 : 0.34;
      defs += `<linearGradient id="${id}w${k}${j}" x2="0" y2="1"><stop stop-color="${mix(c, "#ffffff", 0.62)}"/><stop offset="1" stop-color="${mix(c, "#ffffff", 0.2)}"/></linearGradient><radialGradient id="${id}g${k}${j}"><stop stop-color="${c}" stop-opacity=".8"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
      if (lamp.on) front += `<ellipse cx="${R(m)}" cy="${R(wy + wh / 2)}" rx="${R(hw * 0.6)}" ry="${R(fl * 0.95)}" fill="url(#${id}g${k}${j})" opacity="${R(a * 0.6)}"/>`;
      for (const [q, ww] of [[-1, 14], [0, 19], [1, 14]] as const) {
        const wx = m + q * 22 - ww / 2;
        front += `<rect x="${R(wx - 1.5)}" y="${R(wy - 1.5)}" width="${ww + 3}" height="${wh + 3}" rx="1.5" fill="#ddd7cb" opacity="${frame}"/><rect x="${R(wx)}" y="${wy}" width="${ww}" height="${wh}" fill="#121624"/>`;
        if (lamp.on) front += `<rect x="${R(wx)}" y="${wy}" width="${ww}" height="${wh}" fill="url(#${id}w${k}${j})" opacity="${R(0.7 + a * 0.3)}"/>`;
        if (q !== 0) front += `<path d="M${R(wx)} ${R(wy + wh * 0.36)}h${ww}M${R(wx + ww / 2)} ${wy}v${wh}" stroke="#ddd7cb" stroke-opacity="${frame}" stroke-width="1.2"/>`;
        front += `<path d="M${R(wx - 2.5)} ${R(wy + wh + 1.5)}h${ww + 5}v2h${-ww - 5}z" fill="#ddd7cb" opacity="${frame}"/>`;
      }
      signs.push(lamp.gone ? warnAt(t, m, wy + wh / 2, 12) : signAt(t, lamp.icon, m, wy + wh / 2 + 1, 17, lamp.on ? "#2a1606" : "#ffffff70"));
      // On the water, stronger for the lowest floor.
      if (lamp.on) for (const q of [-1, 0, 1]) for (const [e, dy, f] of w ? [[0, 2.5, 1]] as const : [[0, 3.5, 1], [1, 7.5, 0.6]] as const) {
        const ww = (q === 0 ? 16 : 11) * f;
        water += `<path d="M${R(m + q * 22 + (e === 0 ? 0 : 1.5) - ww / 2)} ${R(gy + dy)}h${R(ww)}" stroke="${c}" stroke-width="${w ? 1.6 : 2}" stroke-linecap="round" opacity="${R(a * (j === 0 ? 0.62 : 0.3) * (1 - e * 0.2))}"/>`;
      }
    });
  });
  const drawn = `<defs><linearGradient id="${id}s" x2="0" y2="1"><stop stop-color="#101736"/><stop offset="1" stop-color="#45497a"/></linearGradient><linearGradient id="${id}q" x2="0" y2="1"><stop stop-color="#1a2140"/><stop offset="1" stop-color="#0c1022"/></linearGradient>${defs}</defs>
<rect width="${W}" height="${H}" fill="url(#${id}s)"/>${stars(W * 0.76, H * 0.6, 0.65, 15, !w)}${front}<rect y="${gy}" width="${W}" height="${R(H - gy)}" fill="url(#${id}q)"/>${water}<path d="M0 ${gy}H${W}" stroke="#000" stroke-opacity=".5" stroke-width="2"/>`;
  const small = w ? 11.5 : 12.5;
  return { cls: s.cls, body: html`${picture(t.box, drawn)}${signs}${w ? nothing : html`<div class="hd">${nameLine(litWords(s), W - 24 - 80, w)}<div class="btn" style=${s.on > 0 ? "" : "opacity:.45"}>All off</div></div>`}
    <div class="rm" style=${`left:${R(from)}px`}>${houses.map((one) => html`<div style=${`width:${R(hw)}px`}>${nameLine(roomIn(one.name, hw - 4, small), hw - 4, w, "", "sub")}</div>`)}</div>` };
};

// ── a dot for each lamp ──────────────────────────────────────────────────

const DOTS: readonly Lamp[] = [sample("Ceiling", 70, 3000), sample("Sofa", 46, 2500), sample("Shelf", 60, 2700, { on: false }), sample("Island", 88, 3500), sample("Bed Lamp", 30, 2300), sample("Desk", 85, 5200)];
const roomLamps = (t: LiveDraw, example: readonly Lamp[]): Crowd => crowdOf(t.sample ? example : eachLamp(t, t.role("lights")).map((one) => readLamp(one, t.nameOf(one))));

export const lampdots: LiveStill = (t) => {
  const { watch: w, w: W } = t.box;
  const s = roomLamps(t, DOTS);
  const dots = s.lamps.slice(0, w ? 4 : 6);
  const cell = w ? 34 : 40;
  const px = W - (w ? 17 : 25) - dots.length * cell;
  const name = roomName(t, "Living Room");
  const dot = (one: Lamp) => {
    const wide = 2 * Math.round((one.on ? (w ? 9 : 11) + (one.v / 100) * (w ? 12 : 17) : one.gone ? (w ? 18 : 22) : w ? 6 : 7) / 2);
    const c = colorOf(one);
    return html`<div style=${`width:${cell}px`}><i class=${one.gone ? "g" : ""} style=${`width:${wide}px;height:${wide}px;${one.on ? `background:${mix(c, "#ffffff", 0.12)};box-shadow:0 0 ${R(4 + one.v / 8)}px ${mix(c, "#000000", 0.1)}` : ""}`}></i>${one.gone ? html`<span>${t.symbol("exclamationmark.triangle.fill", w ? 10 : 12)}</span>` : nothing}</div>`;
  };
  return { cls: s.cls, body: html`<div class="pad r"><div class="col sp">${nameLine(roomIn(name, px, w ? 13 : 14.5), px, w)}${w ? nothing : html`<div class="sub">${s.word}</div>`}</div><div class="ds">${dots.map(dot)}</div></div>` };
};

const dotsPlain = (t: LiveDraw): LivePlain => {
  const s = roomLamps(t, DOTS);
  return crowdPlain(t, s, roomName(t, "Living Room"), { buttons: s.lamps.slice(0, t.box.watch ? 4 : 6).map((one, i) => ({ id: String(i), icon: one.icon, word: one.name, isOn: one.on })) });
};

// ── the bulbs of one lamp ────────────────────────────────────────────────

const BULBS: readonly Lamp[] = [1, 2, 3, 4, 5].map((n) => sample(`Bulb ${n}`, 80, 2500, { on: n !== 4 }));
const candles = (t: LiveDraw): Crowd => crowdOf(t.sample ? BULBS : bulbsOf(t).map((one) => readLamp(one, friendly(one))));
const share = (s: Crowd): string => (s.here === 0 ? s.word : s.on === 0 ? "Off" : `${s.on} of ${s.here}`);
/** Of a tile with a name of its own, a light, or the kind. */
const lampName = (t: LiveDraw, example: string): string => (t.sample ? t.own ?? example : t.name);

export const chandelier: LiveStill = (t) => {
  const { watch: w, w: W, h: H } = t.box;
  const s = candles(t);
  const bulbs = s.lamps.slice(0, 6);
  const n = Math.max(1, bulbs.length);
  const [id, m, on] = [artId("arms"), R(W / 2), s.on > 0];
  const sp = (W - (w ? 8 : 10)) / n;
  const bh = H - (w ? 22 : 36);
  const z = Math.min(W / 206, bh / 117) * (w ? 1.08 : 1);
  const hub = bh * 0.87;
  const top = w ? 5 : 9;
  // The middle ones hang lower.
  const places = bulbs.map((_, i) => {
    const d = Math.abs(i - (n - 1) / 2);
    return [m + (i - (n - 1) / 2) * sp * 0.95, bh * (d < 0.5 ? 0.62 : d < 1.5 ? 0.53 : 0.44)] as const;
  });
  let [defs, gl, bead, arm, bulb] = ["", "", "", "", ""];
  const signs: TemplateResult[] = [];
  places.forEach(([x, y], i) => {
    const l = bulbs[i]!;
    const [c, a, d, drop] = [colorOf(l), amt(l), x - m, y + 22 * z];
    if (Math.abs(d) > 4) arm += `<path d="M${m} ${R(hub)}C${R(m + d * 0.4)} ${R(hub + 13 * z)} ${R(x)} ${R(hub + 7 * z)} ${R(x)} ${R(y + 17 * z)}" fill="none" stroke="url(#${id}n)" stroke-width="${R(3 * z)}" stroke-linecap="round"/><path d="M${R(x)} ${R(drop - 2 * z)}v${R(4 * z)}" stroke="#ffffff50" stroke-width=".8"/><path d="M${R(x)} ${R(drop + 2 * z)}l${R(2.8 * z)} ${R(5 * z)}l${R(-2.8 * z)} ${R(6 * z)}l${R(-2.8 * z)} ${R(-6 * z)}z" fill="${on ? "#ffe6bd" : "#9aa3b5"}" opacity="${on ? 0.9 : 0.45}"/>`;
    const next = places[i + 1];
    if (next !== undefined) {
      const [u, v] = [x + 9 * z, next[0] - 9 * z];
      bead += `<path d="M${R(u)} ${R(y + 17 * z)}Q${R((u + v) / 2)} ${R((y + next[1]) / 2 + 33 * z)} ${R(v)} ${R(next[1] + 17 * z)}" fill="none" stroke="${on ? "#ffe6bd" : "#aab2c2"}" stroke-opacity="${on ? 0.75 : 0.4}" stroke-width="${R(1.9 * z)}" stroke-linecap="round" stroke-dasharray=".1 ${R(3.3 * z)}"/>`;
    }
    if (l.on) {
      defs += `<radialGradient id="${id}g${i}"><stop stop-color="${c}" stop-opacity=".95"/><stop offset=".3" stop-color="${c}" stop-opacity=".4"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
      gl += `<circle cx="${R(x)}" cy="${R(y - 8 * z)}" r="${R(44 * z)}" fill="url(#${id}g${i})" opacity="${R(0.25 + a * 0.6)}"/>`;
    }
    const flame = `M${R(x)} ${R(y)}C${R(x - 9 * z)} ${R(y)} ${R(x - 7.5 * z)} ${R(y - 12 * z)} ${R(x)} ${R(y - 23 * z)}C${R(x + 7.5 * z)} ${R(y - 12 * z)} ${R(x + 9 * z)} ${R(y)} ${R(x)} ${R(y)}Z`;
    bulb += `<g${l.gone ? ` opacity=".5"` : ""}><rect x="${R(x - 4.5 * z)}" y="${R(y)}" width="${R(9 * z)}" height="${R(15 * z)}" rx="1" fill="${l.on ? "#f7e6c8" : "#8f887d"}"/><path d="M${R(x - 4.5 * z)} ${R(y + 1)}v${R(13 * z)}h${R(3 * z)}v${R(-13 * z)}z" fill="#000" opacity=".1"/><path d="M${R(x - 10 * z)} ${R(y + 14 * z)}h${R(20 * z)}c0 ${R(4 * z)} ${R(-5 * z)} ${R(6.5 * z)} ${R(-10 * z)} ${R(6.5 * z)}s${R(-10 * z)} ${R(-2.5 * z)} ${R(-10 * z)} ${R(-6.5 * z)}z" fill="url(#${id}m)"/><path d="${flame}" fill="#ffffff26" stroke="#ffffff50" stroke-width=".8"/>${l.on ? `<path d="${flame}" fill="${mix(c, "#fff8e0", 0.72 + 0.2 * a)}" opacity="${R(0.8 + a * 0.2)}"/>` : ""}</g>`;
    if (l.gone) signs.push(warnAt(t, x, y - 12 * z, w ? 10 : 12));
  });
  // The frame bows out round the middle candle, so its flame stands free.
  const bow = (q: number) => `M${m} ${R(top + 3 * z)}C${R(m + q * 21 * z)} ${R(top + 9 * z)} ${R(m + q * 24 * z)} ${R(hub - 24 * z)} ${m} ${R(hub - 1 * z)}`;
  const name = lampName(t, "Dining Table");
  return { cls: s.cls, body: html`${picture(t.box, `<defs><linearGradient id="${id}m" x2="0" y2="1"><stop stop-color="#f3d597"/><stop offset=".5" stop-color="#b98a42"/><stop offset="1" stop-color="#6b4a1e"/></linearGradient>
<linearGradient id="${id}n" x1="0" y1="${R(bh*.5)}" x2="0" y2="${R(hub+10*z)}" gradientUnits="userSpaceOnUse"><stop stop-color="#e9c680"/><stop offset="1" stop-color="#94692c"/></linearGradient>
<linearGradient id="${id}o" x1="0" y1="0" x2="0" y2="${R(hub)}" gradientUnits="userSpaceOnUse"><stop stop-color="#e9c680"/><stop offset="1" stop-color="#a87a38"/>
</linearGradient>${defs}</defs>${gl}<path d="M${m} 0V${R(top)}" stroke="#c99a4e" stroke-width="${R(2.6*z)}"/>${bead}<path d="${bow(1)}${bow(-1)}" fill="none" stroke="url(#${id}o)" stroke-width="${R(2.2*z)}"/>
<circle cx="${m}" cy="${R(top+2*z)}" r="${R(3.6*z)}" fill="url(#${id}m)"/>${arm}<path d="M${R(m-6*z)} ${R(hub-6*z)}h${R(12*z)}c${R(3*z)} ${R(6*z)} ${R(1*z)} ${R(12*z)} ${R(-6*z)} ${R(12*z)}s${R(-9*z)} ${R(-6*z)} ${R(-6*z)} ${R(-12*z)}z" fill="url(#${id}m)"/>
<circle cx="${m}" cy="${R(hub+9*z)}" r="${R(3.2*z)}" fill="#e0b767"/>${bulb}`)}${signs}${foot(t, name, share(s))}` };
};

// ── stained glass: a ray for each lamp, the sun for all ──────────────────

const RAYS: readonly Lamp[] = [
  sample("Ceiling", 70, 2600, at("lamp.ceiling.fill")), colored("Floor lamp", 85, 12, 88, 58, at("lamp.floor.fill")), colored("Shelf", 80, 268, 88, 58, at("light.strip.2")), colored("TV", 75, 205, 88, 58, at("tv.fill")),
  sample("Lamp", 60, 2700, off("lamp.table.fill")), colored("Spots", 70, 150, 88, 58, at("light.recessed.fill")), colored("Desk", 90, 45, 88, 58, at("lamp.desk.fill")),
];

export const stainedglass: LiveStill = (t) => {
  const { watch: w, w: W, h: H } = t.box;
  const s = roomLamps(t, RAYS);
  const rays = s.lamps.slice(0, w ? 5 : 7);
  const [id, n] = [artId("glass"), Math.max(1, rays.length)];
  const [cx, cy, r0, r1, lead] = w ? [W / 2, H + 2, 43, 74, 2.6] : [W / 2, H + 4, 66, 122, 4];
  const far = Math.hypot(W, H);
  const pt = (r: number, a: number) => `${R(cx - Math.cos(a) * r)} ${R(cy - Math.sin(a) * r)}`;
  const cut = Array.from({ length: n + 1 }, (_, i) => 0.02 + ((Math.PI - 0.04) * i) / n);
  let [defs, g, came] = ["", "", ""];
  const signs: TemplateResult[] = [];
  rays.forEach((l, i) => {
    const [a, z] = [cut[i]!, cut[i + 1]!];
    const mid = (a + z) / 2;
    const c = colorOf(l);
    const [px, py] = [cx - Math.cos(mid) * ((r0 + r1) / 2), cy - Math.sin(mid) * ((r0 + r1) / 2)];
    const near = `M${pt(r0, a)}L${pt(r1, a)}A${r1} ${r1} 0 0 1 ${pt(r1, z)}L${pt(r0, z)}A${r0} ${r0} 0 0 0 ${pt(r0, a)}Z`;
    // The outer glass goes on past the tile, in as many steps as a wide ray needs.
    const out = (from: number, to: number) => {
      const steps = Math.max(1, Math.ceil((to - from) / 0.4));
      return `M${pt(r1, from)}${Array.from({ length: steps + 1 }, (_, k) => `L${pt(far * 1.2, from + ((to - from) * k) / steps)}`).join("")}L${pt(r1, to)}A${r1} ${r1} 0 0 0 ${pt(r1, from)}Z`;
    };
    const [left, right] = [out(a, mid), out(mid, z)];
    const dark = mix(c, "#13141a", 0.9);
    g += `<g${l.gone ? ` opacity=".5"` : ""}><path d="${near}" fill="${mix(c, "#1a1c24", 0.86)}"/><path d="${left}" fill="${dark}"/><path d="${right}" fill="${mix(dark, "#ffffff", 0.03)}"/></g>`;
    if (l.on) {
      const strong = 0.5 + 0.5 * amt(l);
      defs += `<radialGradient id="${id}a${i}" cx="${R(px)}" cy="${R(py)}" r="${R(r1 * 0.62)}" gradientUnits="userSpaceOnUse"><stop stop-color="${mix(c, "#ffffff", 0.62)}"/><stop offset=".55" stop-color="${mix(c, "#ffffff", 0.12)}"/><stop offset="1" stop-color="${mix(c, "#000000", 0.12)}"/></radialGradient><radialGradient id="${id}b${i}" cx="${R(cx)}" cy="${R(cy)}" r="${R(r1 * 1.9)}" gradientUnits="userSpaceOnUse"><stop offset=".5" stop-color="${mix(c, "#000000", 0.1)}"/><stop offset="1" stop-color="${mix(c, "#000000", 0.55)}"/></radialGradient>`;
      g += `<path d="${near}" fill="url(#${id}a${i})" opacity="${R(strong)}"/><path d="${left}" fill="url(#${id}b${i})" opacity="${R(strong)}"/><path d="${right}" fill="url(#${id}b${i})" opacity="${R(strong * 0.8)}"/>`;
    }
    if (i > 0) came += `M${pt(r0, a)}L${pt(far * 1.1, a)}`;
    came += `M${pt(r1, mid)}L${pt(far * 1.2, mid)}`;
    const [sx, sy] = [cx - Math.cos(mid) * ((r0 + r1) / 2 + (w ? 1 : 2)), cy - Math.sin(mid) * ((r0 + r1) / 2 + (w ? 1 : 2))];
    signs.push(l.gone ? warnAt(t, sx, sy, w ? 13 : 18) : signAt(t, l.icon, sx, sy, w ? 16 : 25, l.on ? "#2b1505" : "#ffffff80"));
  });
  came += `M${pt(r1, 0)}A${r1} ${r1} 0 0 1 ${pt(r1, Math.PI)}M${pt(r0, 0)}A${r0} ${r0} 0 0 1 ${pt(r0, Math.PI)}`;
  const full = w ? 13 : 14.5;
  const name = roomName(t, "Den");
  const px = (w ? 36 : 56) * 2;
  return { cls: s.cls, body: html`${picture(t.box, `<defs>${defs}<radialGradient id="${id}s" cx=".5" cy="1" r="1"><stop stop-color="#fff3cf"/><stop offset=".7" stop-color="#ffcb62"/><stop offset="1" stop-color="#f0982c"/></radialGradient>
</defs>${g}<path d="M${pt(r0,0)}A${r0} ${r0} 0 0 1 ${pt(r0,Math.PI)}Z" fill="#2a2620"/><path d="M${pt(r0,0)}A${r0} ${r0} 0 0 1 ${pt(r0,Math.PI)}Z" fill="url(#${id}s)" opacity="${s.on > 0 ? 1 : 0}"/>
<path d="${came}" fill="none" stroke="#0a0a0c" stroke-width="${lead + 1.5}"/><path d="${came}" fill="none" stroke="#3b3d44" stroke-width="${lead - 1.5}"/><path d="${came}" fill="none" stroke="#6f727c" stroke-width=".8" stroke-opacity=".8"/>`)}${signs}<div class=${`sn${s.on > 0 ? " lt" : ""}`}>${nameLine(roomIn(name, px, full), px, w)}<div class="sub">${s.word}</div></div>` };
};

// ── a shelf in its real colors ───────────────────────────────────────────

const STRIP: readonly Lamp[] = [28, 350, 318, 275, 235, 200].map((hue, i) => colored(`Shelf ${i + 1}`, 85, hue, 92, 60));

/** From left to right: as picked, else by name with the numbers in order. */
function stripOf(t: LiveDraw): Crowd {
  if (t.sample) return crowdOf(STRIP);
  const all = bulbsOf(t, true);
  const rest = !t.picked("lights") && all.length > 1 && all[0] === t.entity && isMain(all[0]!) ? all.slice(1) : all;
  return crowdOf(rest.map((one) => readLamp(one, friendly(one))));
}
/** "Shelf 1" is the first part of the shelf. */
const stripName = (t: LiveDraw, s: Crowd): string => (t.own === undefined && !t.sample && t.entity !== undefined ? t.deviceOf(t.entity) : undefined) ?? (t.own === undefined && s.lamps.length > 1 ? lampName(t, "Bookshelf").replace(/\s+\d+$/, "") : lampName(t, "Bookshelf"));
const stripValue = (s: Crowd): string => (s.here === 0 ? s.word : s.on === 0 ? "Off" : `${s.mean}%`);

export const shelfstrip: LiveStill = (t) => {
  const { watch: w, w: W, h: H } = t.box;
  const s = stripOf(t);
  const [id, on, v] = [artId("shelf"), s.on > 0, s.mean / 100];
  const n = Math.max(1, s.lamps.length);
  const sh = H - (w ? 28 : 38);
  const z = sh / 82;
  // Only drawing: books, a vase with a branch, a frame, more books.
  const shades = ["#1a1a22", "#22212b", "#16161d", "#1f1e27"];
  const wide = w ? 0.8 : 1.15;
  const books = (from: number, all: readonly (readonly [number, number])[], first: number) => {
    let [x, drawn] = [from, ""];
    all.forEach(([thick, high], i) => {
      const bw = thick * wide * Math.min(1, W / (w ? 190 : 340));
      drawn += `<rect x="${R(x)}" y="${R(sh - high * z)}" width="${R(bw)}" height="${R(high * z)}" rx="1.5" fill="${shades[(i + first) % 4]}"/><path d="M${R(x + bw * 0.2)} ${R(sh - high * z + 6 * z)}h${R(bw * 0.6)}M${R(x + bw * 0.2)} ${R(sh - 8 * z)}h${R(bw * 0.6)}" stroke="#ffffff${i % 2 ? "26" : "14"}" stroke-width="1.2"/>`;
      x += bw + 1;
    });
    return { drawn, x };
  };
  const left = books(W * 0.05, [[9, 52], [7, 46], [12, 58], [8, 50], [10, 42]], 0);
  const px = W * 0.44;
  const branch = ([[-1, -4, -14, -20, -62], [1, 4, 12, 17, -66], [0, 1, -1, 3, -72]] as const).map(([x0, x1, x2, x3, h]) => {
    const curve = (a: number, b: number, c: number, d: number, f: number) => a * (1 - f) ** 3 + 3 * b * f * (1 - f) ** 2 + 3 * c * f * f * (1 - f) + d * f ** 3;
    const on = (f: number) => [px + curve(x0, x1, x2, x3, f) * z, sh + curve(-30, -44, -52, h, f) * z] as const;
    let drawn = `<path d="M${on(0).map(R).join(" ")}C${R(px + x1 * z)} ${R(sh - 44 * z)} ${R(px + x2 * z)} ${R(sh - 52 * z)} ${on(1).map(R).join(" ")}" fill="none" stroke="#17171e" stroke-width="${R(1.5 * z)}"/>`;
    for (const f of [0.3, 0.48, 0.64, 0.8, 0.93]) {
      const [[a, b], [c, d]] = [on(f), on(f + 0.05)];
      for (const e of [-1, 1]) drawn += `<path transform="translate(${R(a)} ${R(b)}) rotate(${R((Math.atan2(d - b, c - a) * 180) / Math.PI + e * 48)})" d="M0 0C${R(2.5 * z)} ${R(-3.2 * z)} ${R(7 * z)} ${R(-2.8 * z)} ${R(9.5 * z)} 0C${R(7 * z)} ${R(2.8 * z)} ${R(2.5 * z)} ${R(3.2 * z)} 0 0Z" fill="#17171e"/>`;
    }
    return drawn;
  }).join("");
  const vase = `<path d="M${R(px - 9 * z)} ${R(sh)}c${R(-7 * z)} ${R(-9 * z)} ${R(-6 * z)} ${R(-20 * z)} ${R(3 * z)} ${R(-25 * z)}v${R(-6 * z)}h${R(12 * z)}v${R(6 * z)}c${R(9 * z)} ${R(5 * z)} ${R(10 * z)} ${R(16 * z)} ${R(3 * z)} ${R(25 * z)}z" fill="#17171e"/>`;
  const fx = W * 0.63;
  // In a narrow tile the frame would stand behind the books.
  const frame = fx + 34 * z > W * 0.79 ? "" : `<rect x="${R(fx)}" y="${R(sh - 44 * z)}" width="${R(34 * z)}" height="${R(44 * z)}" rx="2" fill="#15151b"/><rect x="${R(fx + 4 * z)}" y="${R(sh - 40 * z)}" width="${R(26 * z)}" height="${R(36 * z)}" fill="#24232d"/><path d="M${R(fx + 4 * z)} ${R(sh - 14 * z)}l${R(9 * z)} ${R(-11 * z)} ${R(7 * z)} ${R(7 * z)} ${R(4 * z)} ${R(-4 * z)} ${R(6 * z)} ${R(8 * z)}v${R(10 * z)}h${R(-26 * z)}z" fill="#17171e"/>`;
  const o = `${left.drawn}<g transform="translate(${R(left.x + 3)} ${R(sh)}) rotate(-13)"><rect y="${R(-47 * z)}" width="${w ? 7 : 10}" height="${R(47 * z)}" rx="1.5" fill="#1d1c25"/></g>${vase}${branch}${frame}${books(W * 0.8, [[13, 40], [8, 54], [9, 48], [11, 36]], 1).drawn}`;
  const stops = s.lamps.map((l, i) => `<stop offset="${((i + 0.5) / n).toFixed(3)}" stop-color="${l.on ? colorOf(l) : "#000"}" stop-opacity="${R(l.on ? 0.35 + 0.65 * amt(l) : 0)}"/>`).join("");
  const signs = s.here === 0 ? [] : s.lamps.map((l, i) => (l.gone ? warnAt(t, (W * (i + 0.5)) / n, w ? 10 : 14, w ? 10 : 12) : nothing));
  return { cls: s.cls, body: html`${picture(t.box, `<defs><linearGradient id="${id}c">${stops}</linearGradient><linearGradient id="${id}v" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".12"/><stop offset=".55" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff"/>
</linearGradient><linearGradient id="${id}u" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${R(sh)}" fill="url(#${id}v)"/><rect y="${R(sh)}" width="${W}" height="${R(H-sh)}" fill="url(#${id}u)"/></mask></defs>
<rect width="${W}" height="${R(sh)}" fill="${on?'#1b1b22':'#32333e'}"/><g mask="url(#${id}m)"><rect width="${W}" height="${H}" fill="url(#${id}c)"/></g>${o}<rect y="${R(sh)}" width="${W}" height="${w?4:6}" fill="#0c0c10"/>
<rect y="${R(sh-1.5)}" width="${W}" height="${w?2:3}" fill="#34343c"/><rect y="${R(sh-1.5)}" width="${W}" height="${w?2:3}" fill="url(#${id}c)"/><rect y="${R(sh-.8)}" width="${W}" height="1.2" fill="#fff" opacity="${R(on?.2+.6*v:0)}"/>`)}${signs}${foot(t, stripName(t, s), stripValue(s), w ? "" : "padding-bottom:9px")}` };
};

export const MANY_PLAIN = { lampdots: dotsPlain };

export const MANY_STYLES = `
.k-townhouses .hd{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;justify-content:space-between;padding:10px 10px 0 14px}.k-townhouses .hd .nm{text-shadow:0 1px 3px #0007}.k-townhouses .hd .btn{height:32px;padding:0 13px;background:#363c5e;color:#fff}
.k-townhouses .rm{position:absolute;bottom:7px;display:flex;text-align:center}.wx .k-townhouses .rm{bottom:3px}.k-townhouses .rm .sub{color:#ffffffe8;font-weight:600;text-shadow:0 0 5px #0c1022,0 1px 3px #0c1022}
.k-lampdots .pad.r{padding:0 6px 0 15px;gap:4px}.wx .k-lampdots .pad.r{padding:0 2px 0 11px}.k-lampdots .ds{display:flex;height:100%;flex:none}.k-lampdots .ds div{display:grid;place-items:center;height:100%}.k-lampdots .ds i,.k-lampdots .ds span{grid-area:1/1}.k-lampdots .ds i{display:block;border-radius:50%;background:#ffffff40}.k-lampdots .ds i.g{opacity:.5}.k-lampdots .ds span{color:#ffcf5c}
.root .k-chandelier{background:linear-gradient(#241f22,#121114)}
.root .k-stainedglass{background:#0a0a0c}.k-stainedglass .sn{position:absolute;left:0;right:0;bottom:9px;text-align:center}.wx .k-stainedglass .sn{bottom:4px}.k-stainedglass .sn.lt{color:#3a1c06}.k-stainedglass .sn.lt .sub{color:#3a1c06d0}
.root .k-shelfstrip{background:#0e0e12}`;
