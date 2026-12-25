// Pollen as a dandelion, a boat on the tide, the moon of tonight and a tree
// through the year. Boards 17H, 17I, 17J and 17P of the mock.

import { html, nothing } from "lit";
import { type LiveDraw, type LiveStill, artId, clamp, isGone, rail } from "../kit.js";
import { clockWords, digits, textOf } from "../words.js";
import { type Pollen, byAmount, fullWords, monthOf, moonAt, moonName, pollenOf, postOf, seasonOf, seasonWord, tideNow, tideOf } from "./sky-facts.js";
import { N, type Ramp, count, dark, dayTime, dayWords, down, foot, isSouth, lerp, lin, mix, picture, rad, ramp, random, said, slope, starry, tile } from "./sky-kit.js";

// ── pollen ───────────────────────────────────────────────────────────────

/** One seed with its hairs. */
const seed = (long: number, wide: number) => `<path d="M0 0V${N(-long)}" stroke-width=".7" opacity=".75"/><path d="${count(7, (i) => (i - 3) * 0.36).map((a) => `M0 ${N(-long)}L${N(Math.sin(a) * wide)} ${N(-long - Math.cos(a) * wide * 0.8)}`).join("")}" stroke-width=".75"/><circle r="1.1" fill="#7a5a3a" stroke="none"/>`;

export const dandelion: LiveStill = (t) => {
  const { watch: w, w: W, h: H } = t.box;
  const own = t.entity;
  const sensors = own === undefined ? t.role("pollen") : [own, ...t.role("pollen").filter((one) => one.entity_id !== own.entity_id)];
  const all = sensors.map((one) => pollenOf(one, t.nameOf(one))).filter((one): one is Pollen => one !== undefined).sort(byAmount);
  const s = t.sample ? { name: "Grass pollen", short: "Grass", word: "High", share: 0.78 } : all[0];
  const none = !t.sample && sensors.length === 0;
  const share = s?.share ?? 0;
  const u = artId("seed");
  const r = Math.min(W * 0.33, H * 0.24);
  const [cx, cy] = [W * (W > H * 0.9 ? 0.36 : 0.42), H * 0.36];
  const next = random(606);
  const Z = w ? 42 : 74;
  const seeds = count(Z, (i) => {
    const y = 1 - ((i + 0.5) / Z) * 2;
    const turn = i * 2.39996;
    const [px, pz] = [Math.sqrt(1 - y * y) * Math.cos(turn), Math.sqrt(1 - y * y) * Math.sin(turn)];
    const [k, ox, oy] = [next(), next(), next()];
    const [long, wide] = [r * 0.72 * Math.hypot(px, y) + 1.5, r * (0.3 - (pz < 0 ? 0.07 : 0))];
    if (k >= share * 0.8) return `<g transform="rotate(${N((Math.atan2(px, -y) * 180) / Math.PI)})" opacity="${pz < 0 ? 0.5 : 0.95}">${seed(long, wide)}</g>`;
    // It flies: away to the right, and up.
    return ox > 0.93 ? "" : `<g transform="translate(${N(lerp(cx + r * 0.5, W * 1.02, ox) - cx)} ${N(lerp(-H * 0.02, H * 0.62, oy) - cy)}) rotate(${N(20 + ox * 60)}) scale(${w ? 0.8 : 0.95})" opacity="${N(0.55 + oy * 0.45)}">${seed(r * 0.42, wide * 1.05)}</g>`;
  }).join("");
  const grass = ([[0.06, 0.3, 0.62], [0.2, -0.25, 0.72], [0.72, 0.25, 0.7], [0.9, -0.3, 0.6], [0.55, 0.1, 0.8], [0.34, 0.2, 0.82]] as const)
    .map(([x, k, y]) => `<path d="M${N(W * x - 3)} ${H}Q${N(W * x)} ${N(H * (y + 0.12))} ${N(W * (x + k * 0.5))} ${N(H * y)}Q${N(W * x + 6)} ${N(H * (y + 0.14))} ${N(W * x + 5)} ${H}z" fill="#0f2a21" opacity=".75"/>`).join("");
  const drawn = `<defs>${rad(u, [[0, "#fff4c8", 0.5], [1, "#fff4c8", 0]])}</defs><circle cx="${N(W * 0.82)}" cy="${N(H * 0.06)}" r="${N(W * 0.6)}" fill="url(#${u})"/>${grass}<path d="M${N(cx)} ${N(cy)}Q${N(cx - W * 0.02)} ${N(H * 0.72)} ${N(W * (W < 130 ? 1.12 : 0.7))} ${H}" stroke="#a5bf76" stroke-width="${w ? 2 : 3}" fill="none"/><g transform="translate(${N(cx)} ${N(cy)})" stroke="#fff" stroke-linecap="round" fill="none"><g stroke="none"><circle r="${N(r * 0.2)}" fill="#8a6a45"/><circle cx="-1" cy="-1.5" r="${N(r * 0.13)}" fill="#b8966a"/></g>${seeds}</g>`;
  const art = html`${down("#4f8f86", "#2f6356 55%", "#16342b")}${picture(t.box, drawn)}${dark}`;
  if (none) return { body: html`${art}${foot(t.box, "No pollen", "sensors")}` };
  return tile(t, s === undefined, art, foot(t.box, s?.word ?? "", W < 100 ? s?.short : s?.name));
};

// ── the tide ─────────────────────────────────────────────────────────────

/** Whether the home counts in meters: Home Assistant says it with its degrees. */
const isMetric = (t: LiveDraw): boolean => {
  const weather = t.every("weather").map((one) => textOf(one, "temperature_unit")).find((unit) => unit !== undefined);
  return (weather ?? t.every("sensor").filter((one) => one.attributes?.device_class === "temperature").map((one) => textOf(one, "unit_of_measurement")).find((unit) => unit !== undefined)) === "°C";
};

export const tideboat: LiveStill = (t) => {
  const { watch: w, w: W, h: H } = t.box;
  const now = new Date();
  const sensor = t.entity ?? t.role("tide")[0];
  const gone = !t.sample && sensor !== undefined && isGone(sensor);
  const tide = t.sample ? undefined : tideOf(sensor, now, isMetric(t));
  const at = tide === undefined ? undefined : tideNow(tide, now.getTime());
  const night = t.sample || !dayTime(t, now).up;
  const known = t.sample || at !== undefined;
  const { from, step } = tide === undefined ? { from: 0, step: 1 } : postOf(tide);
  const u = artId("tide");
  const [top, low] = [H * (w ? 0.3 : 0.34), H * (w ? 0.76 : 0.74)];
  /** A height as its place between the lowest mark and the top one. */
  const share = (v: number) => clamp((v - from) / (step * 8), -0.05, 1.05);
  const Y = (part: number) => lerp(low, top, part);
  const y = Y(t.sample ? 3.8 / 8.6 : at === undefined ? 0.5 : share(at.height));
  const px = W * (w ? 0.2 : 0.17);
  const k = Math.min(W * 0.0072, H / 210) * (w ? 1 : 1.05);
  const wave = (high: number, off: number) => `M-10 ${N(y + off)}${count(Math.ceil((W + 70) / 20), () => `q5 ${-high} 10 0t10 0`).join("")}V${H + 10}H-10z`;
  const marks = count(9, (i) => `<path d="M${N(px)} ${N(Y(i / 8))}h${i % 2 !== 0 ? (w ? 4 : 6) : w ? 7 : 10}" stroke="#fff" stroke-width="${i % 2 !== 0 ? 1 : 1.8}" opacity=".85"/>${i % 4 === 0 && !w && known && Y(i / 8) < H - 82 ? `<text x="${N(px + 15)}" y="${N(Y(i / 8) + 4)}">${digits(from + step * i, 2)}</text>` : ""}`).join("");
  const boat = `<g transform="translate(${N(lerp(px, W, 0.56))} ${N(y)}) scale(${N(k)})"><path d="M2-72V-4" stroke="#6d4a2c" stroke-width="2.4"/><path d="M4-70Q26-40 27-14H4z" fill="url(#${u}s)"/><path d="M0-64Q-15-38-19-14H0z" fill="#d9e2ee"/><path d="M2-74l9 3-9 3z" fill="#e8574a"/><path d="M-30-10H34Q28 9 20 10H-17Q-26 8-30-10z" fill="url(#${u}h)"/><path d="M-30-10H34l-1.5 4.5H-28.5z" fill="#fff"/><circle cx="-22" cy="-15" r="8" fill="url(#${u}l)"/><circle cx="-22" cy="-14" r="2" fill="#ffe09a"/></g>`;
  const post = px - (w ? 14 : 24);
  const wide = w ? 14 : 24;
  const drawn = `<defs>${lin(`${u}w`, [[0, "#3a8fae"], [0.4, "#1d5e84"], [1, "#0b2c48"]])}${lin(`${u}v`, [[0, "#6cc0d2", 0.75], [1, "#1d5e84", 0.2]])}${lin(`${u}h`, [[0, "#c8493f"], [1, "#8a2730"]])}${lin(`${u}s`, [[0, "#fff"], [1, "#e3e9f2"]], 1, 0)}${lin(`${u}p`, [[0, "#5f5043"], [0.35, "#a78d73"], [1, "#3f352d"]], 1, 0)}${rad(`${u}l`, [[0, "#ffd98a", 0.9], [1, "#ffd98a", 0]])}</defs>${night ? starry(w ? 14 : 26, W, H * 0.3, 31) : ""}<path d="M0 ${N(H * 0.42)}Q${N(W * 0.3)} ${N(H * 0.36)} ${N(W * 0.55)} ${N(H * 0.41)}T${W} ${N(H * 0.38)}V${H}H0z" fill="#2c456b" opacity=".6"/>
    <path d="${wave(w ? 1.6 : 2.6, -2.5)}" fill="url(#${u}v)"/>${boat}<rect x="${N(post)}" y="${N(top - H * 0.13)}" width="${wide}" height="${H}" fill="url(#${u}p)"/><rect x="${N(px - (w ? 16 : 27))}" y="${N(top - H * 0.13 - 4)}" width="${w ? 18 : 30}" height="${w ? 4 : 7}" rx="2" fill="#c7ad8f"/><path d="M${N(post)} ${N(Y(0.94))}h${wide}V${H}h-${wide}z" fill="#1f3a33" opacity=".5"/>${marks}<path d="${wave(w ? 1.8 : 3, 0)}" fill="url(#${u}w)" opacity=".88"/>`;
  const art = html`${down(...(night ? ["#243a68", "#4d6a99 45%", "#8fa6bd"] : ["#3a78bd", "#7db0dc 45%", "#c3dbe8"]))}${picture(t.box, drawn)}${dark}`;
  if (t.sample) return tile(t, false, art, foot(t.box, W < 100 ? "3.8 ft" : "3.8 ft, rising", W < 100 ? "" : "High 1:12 AM", rail(0)));
  if (at === undefined || tide === undefined) {
    // A sensor of words says them itself: "High tide", "at 1:12 AM".
    const [first, ...rest] = (sensor?.state ?? "").split(/\s+(?=at\s+\d)/);
    return tile(t, gone, art, sensor === undefined ? foot(t.box, "No tide", "sensor") : foot(t.box, first!, w ? rest.join(" ").replace(/^at /, "") : rest.join(" ")));
  }
  const height = `${at.height.toFixed(1).replace(/^-0\.0$/, "0.0")} ${tide.metric ? "m" : "ft"}`;
  return tile(t, false, art, foot(t.box, W < 100 ? height : `${height}, ${at.move}`, W < 100 ? "" : `${at.next.high ? "High" : "Low"} ${clockWords(new Date(at.next.at))}`, rail(0)));
};

// ── the moon ─────────────────────────────────────────────────────────────

/** The disc with its seas and craters at a radius of 100: always the same. */
const disc = (() => {
  let drawn: { seas: string; marks: string } | undefined;
  return () => (drawn ??= (() => {
    const q = random(1234);
    const r = 100;
    const SEAS = [[-0.28, -0.48, 0.3, 0.26, 0.5], [0.27, -0.42, 0.2, 0.17, 0.55], [0.49, -0.12, 0.24, 0.18, 0.55], [0.8, -0.28, 0.08, 0.12, 0.55], [0.76, 0.14, 0.12, 0.2, 0.42], [0.54, 0.28, 0.1, 0.1, 0.42], [-0.68, -0.12, 0.2, 0.42, 0.42], [-0.44, -0.02, 0.24, 0.2, 0.34], [-0.62, 0.42, 0.11, 0.12, 0.5], [-0.25, 0.36, 0.2, 0.15, 0.4], [-0.36, 0.16, 0.17, 0.1, 0.34], [0.02, -0.8, 0.42, 0.045, 0.3], [0.06, -0.2, 0.12, 0.08, 0.34]] as const;
    const craters = count(90, () => {
      const [a, d] = [q() * 2 * Math.PI, Math.sqrt(q()) * 0.94];
      const [x, y] = [d * Math.cos(a), d * Math.sin(a)];
      const z = (0.008 + q() ** 3 * 0.04) * (y > 0.1 ? 1.25 : 0.7);
      const turn = N((a * 180) / Math.PI);
      return `<g transform="translate(${N(x * r)} ${N(y * r)}) rotate(${turn}) scale(${N(Math.sqrt(1 - d * d) * 0.75 + 0.25)} 1) rotate(${-turn})"><circle r="${N(z * r)}" fill="#5d6377" opacity=".42"/><circle cx="${N(z * r * 0.25)}" cy="${N(z * r * 0.25)}" r="${N(z * r * 0.8)}" fill="#fffdf4" opacity=".62"/></g>`;
    }).join("");
    const rays = ([[-0.13, 0.69, 1.15, 0.045, 16], [-0.33, -0.14, 0.3, 0.035, 10], [-0.6, -0.12, 0.2, 0.025, 8], [-0.67, -0.4, 0.14, 0.03, 7]] as const).map(([x, y, long, z, n]) => {
      const spokes = count(n, (i) => { const a = ((i + q() * 0.7) / n) * 360; const m = long * (0.35 + q() * 0.65); return `<path d="M-1.2 0L0 ${N(m * r)} 1.2 0z" transform="rotate(${N(a)})" fill="#fffef6" opacity=".22"/>`; }).join("");
      return `<g transform="translate(${N(x * r)} ${N(y * r)})">${spokes}<circle r="${N(z * 2 * r)}" fill="#fffef6" opacity=".25"/><circle r="${N(z * r)}" fill="#fffef6" opacity=".75"/><circle r="${N(z * r * 0.55)}" fill="#a9abb5"/></g>`;
    }).join("");
    const seas = SEAS.map(([x, y, a, c, o]) => {
      const z = q() * 9;
      const edge = count(22, (i) => {
        const v = (i / 22) * 2 * Math.PI;
        const e = 1.06 * (1 + 0.13 * Math.sin(3 * v + z) + 0.09 * Math.sin(5 * v + z * 2) + 0.07 * Math.sin(9 * v + z * 3));
        return `${N((x + a * e * Math.cos(v)) * r)} ${N((y + c * e * Math.sin(v)) * r)}`;
      });
      return `<path d="M${edge.join("L")}z"${o < 0.4 ? ' opacity=".6"' : ""}/>`;
    }).join("") + count(46, () => {
      const [a, d] = [q() * 2 * Math.PI, Math.sqrt(q()) * 0.95];
      return `<circle cx="${N(d * Math.cos(a) * r)}" cy="${N(d * Math.sin(a) * r)}" r="${N((0.03 + q() * 0.09) * r)}" opacity="${N(0.08 + q() * 0.16)}"${q() < 0.45 ? ' fill="#fff"' : ""}/>`;
    }).join("");
    return { seas, marks: craters + rays };
  })());
})();

function moon(cx: number, cy: number, r: number, angle: number, south: boolean): string {
  const u = artId("moon");
  const { seas, marks } = disc();
  const wax = angle < 180;
  // Many thin layers make the soft edge of the shadow.
  const n = 40;
  const each = 1 - (1 - 0.965) ** (1 / n);
  const e = r + 0.8;
  const side = Math.cos((angle * Math.PI) / 180);
  const shadow = count(n, (i) => {
    const at = clamp(side * r + ((i / (n - 1)) * 0.44 - 0.17) * r * (1 - Math.abs(side)) ** 0.9, -r - 1, r + 1);
    const [first, second] = wax ? [0, at > 0 ? 0 : 1] : [1, at > 0 ? 1 : 0];
    return `<path d="M0 ${N(-e)}A${N(e)} ${N(e)} 0 0 ${first} 0 ${N(e)}A${N(Math.abs(at))} ${N(e)} 0 0 ${second} 0 ${N(-e)}z"/>`;
  }).join("");
  const z = (r / 100).toFixed(3);
  return `<defs>${rad(`${u}m`, [[0, "#fffbee"], [0.62, "#e9e6df"], [0.9, "#c3c4cb"], [1, "#9da1ae"]], 'cx=".5" cy=".5" r=".5"')}${rad(`${u}g`, [[0, "#c9d6ff", 0.34], [0.5, "#c9d6ff", 0.12], [1, "#c9d6ff", 0]])}<clipPath id="${u}c"><circle r="${N(r)}"/></clipPath><filter id="${u}b" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="3"/></filter></defs>
    <g transform="translate(${N(cx)} ${N(cy)})${south ? " rotate(180)" : ""}"><circle r="${N(r * 1.7)}" fill="url(#${u}g)" opacity="${N(0.25 + 0.75 * (1 - Math.abs(angle / 360 - 0.5) * 2))}"/><circle r="${N(r)}" fill="url(#${u}m)"/><g clip-path="url(#${u}c)"><g transform="scale(${z})"><g filter="url(#${u}b)" fill="#646b80" opacity=".62">${seas}</g>${marks}</g></g><g fill="#0a1022" fill-opacity="${each.toFixed(3)}">${shadow}</g></g>`;
}

export const moonphase: LiveStill = (t) => {
  const { watch: w, w: W, h: H } = t.box;
  const now = new Date();
  const { angle, lit } = t.sample ? { angle: 88.8, lit: 0.49 } : moonAt(now.getTime());
  const name = t.sample ? "Half moon" : moonName(now.getTime());
  const next = t.sample ? "Full in 7 days" : fullWords(now);
  const wide = W > H * 1.4;
  // In a narrow tile the whole disc stands above its words.
  const r = wide ? H * 0.44 : Math.min(W * 0.42, (H - (w ? 46 : 84)) * 0.5);
  const [cx, cy] = wide ? [W - r - (w ? 8 : 18), H / 2] : [W / 2, r + (w ? 6 : 12)];
  // No star stands behind the words.
  const sky = starry(wide ? 60 : 44, W, H, wide ? 5 : 19, wide ? (x, y) => (x < W * 0.45 && y > H * 0.3) || (x < W * 0.4 && y < H * 0.24) : undefined);
  const art = html`${down("#0c1226", "#05070f")}${picture(t.box, sky + moon(cx, cy, r, angle, !t.sample && isSouth(t)))}`;
  if (!wide) return { body: html`${art}${foot(t.box, name, w ? "" : next, rail(0))}` };
  const px = cx - r - (w ? 14 : 24);
  return { body: html`${art}<div class="pad" style=${w ? "" : "padding:16px 18px"}>${said("nm ink", "Moon tonight", px, w ? 13 : 14.5)}<div class="end" style=${`padding-bottom:${w ? 6 : 12}px`}><div class="big">${Math.round(lit * 100)}<small>%</small></div>${said("nm", name, px, w ? 13 : 14.5, `margin-top:${w ? 2 : 5}px`)}${w ? nothing : said("sub", next, px, 12.5)}</div></div><div class="rail" style=${`--x:0%;right:${N(2 * r + (w ? 22 : 46))}px${w ? "" : ";left:18px;bottom:14px"}`}><i></i></div>` };
};

// ── a tree through the year ──────────────────────────────────────────────

const LEAF = [[0, 0], [2.9, 0], [3.6, 0.55], [4.6, 1], [9.3, 1], [10.2, 0.62], [10.9, 0.12], [11.4, 0], [12, 0]] as const;
const LEAF_COLOR: Ramp = [[3, "#f4b8cc"], [3.9, "#f7c6d6"], [4.4, "#a9cf62"], [5.5, "#5faa48"], [8, "#3f8d42"], [8.9, "#8fa53a"], [9.6, "#e8a62e"], [10.2, "#dd6a2a"], [10.9, "#a8442a"]];
const SKY: Ramp = [[0, "#6f86ad"], [2, "#8aa7c9"], [4, "#7fb9e2"], [7, "#4f9fe0"], [9.5, "#8f9fc0"], [11, "#6a7fa8"], [12, "#6f86ad"]];
const GROUND: Ramp = [[0, "#eef4fc"], [2, "#e6eef8"], [2.8, "#a9b77f"], [4, "#7fae54"], [7, "#5f9a45"], [9, "#a0934a"], [10.6, "#8f6d3c"], [11.3, "#a08f74"], [11.6, "#9c8f7c"], [11.75, "#eef4fc"], [12, "#eef4fc"]];

type Branch = readonly [x: number, y: number, mx: number, my: number, x2: number, y2: number, thick: number];
/** The branches of the one tree, and where its leaves hang. */
const tree = (() => {
  let grown: { branches: Branch[]; leaves: number[][] } | undefined;
  return () => (grown ??= (() => {
    const q = random(2024);
    const branches: Branch[] = [];
    const leaves: number[][] = [];
    const grow = (x: number, y: number, a: number, long: number, thick: number, deep: number) => {
      const [x2, y2] = [x + Math.sin(a) * long, y - Math.cos(a) * long];
      const k = (q() - 0.5) * long * 0.25;
      branches.push([x, y, (x + x2) / 2 + k, (y + y2) / 2, x2, y2, thick]);
      if (deep > 3) for (let i = 0; i < (deep > 5 ? 3 : 2); i++) leaves.push([x2 + (q() - 0.5) * 13, y2 + (q() - 0.5) * 12, q(), q(), q()]);
      if (deep > 5) return;
      const n = deep < 1 ? 3 : q() < 0.3 ? 3 : 2;
      for (let i = 0; i < n; i++) grow(x2, y2, a * 0.92 + (i - (n - 1) / 2) * (deep < 1 ? 0.82 : 0.62) + (q() - 0.5) * 0.36, long * (0.7 + q() * 0.16), thick * 0.64, deep + 1);
    };
    grow(0, 0, 0.03, 31, 9, 0);
    return { branches, leaves };
  })());
})();

export const yeartree: LiveStill = (t) => {
  const { watch: w, w: W, h: H } = t.box;
  const now = t.sample ? new Date(2026, 11, 16) : new Date();
  const south = !t.sample && isSouth(t);
  // 11.5 is the mock's own Dec 16, before the snow.
  const m = t.sample ? 11.5 : monthOf(now, south);
  const word = seasonWord(t.entity?.state) ?? seasonOf(now, south);
  const u = artId("tree");
  const gy = H - (w ? 48 : 66);
  const k = Math.min((gy - (w ? 5 : 12)) / 113, W / (w ? 158 : 162));
  const cx = W * (W > H * 1.5 ? 0.7 : 0.5) - 2 * k;
  const [leafy, color, sky, ground] = [slope(LEAF, m), ramp(LEAF_COLOR, clamp(m, 3, 10.9)), ramp(SKY, m), ramp(GROUND, m)];
  const snow = m < 2.4 || m > 11.68;
  const blossom = m > 3 && m < 4.4;
  const { branches, leaves } = tree();
  // The fallen leaves reach both sides of the tile.
  const spread = Math.max(1.35, W / k / 140);
  let [hang, lie] = ["", ""];
  leaves.forEach(([x, y, a, z, e], i) => {
    const r = (blossom ? 3 : 3.7) * (0.75 + z! * 0.6) * (m > 3.3 ? 1 : 0.8);
    if (a! < leafy) hang += `<ellipse cx="${N(x!)}" cy="${N(y!)}" rx="${N(r)}" ry="${N(r * 0.72)}" transform="rotate(${N(e! * 180)} ${N(x!)} ${N(y!)})" fill="${mix(mix(color, "#ffffff", e! * 0.24), "#10240c", clamp((y! + 75) / 90, 0, 0.32))}"/>`;
    else if (m > 9.3 && m < 11.6 && i % (m > 11 ? 5 : 2) === 0) lie += `<ellipse cx="${N(x! * spread)}" cy="${N(1 + z! * 7)}" rx="${N(r)}" ry="${N(r * 0.45)}" fill="${ramp(LEAF_COLOR, 9.4 + e! * 1.4)}"/>`;
  });
  const wood = branches.map(([x, y, a, c, x2, y2, thick]) => `<path d="M${N(x)} ${N(y)}Q${N(a)} ${N(c)} ${N(x2)} ${N(y2)}" stroke-width="${N(Math.max(thick, 0.7))}"/>`).join("");
  const white = !snow ? "" : branches.filter(([x, y, , , x2, y2, thick]) => thick > 1.1 && Math.abs(x2 - x) > Math.abs(y2 - y) * 0.35).map(([x, y, a, c, x2, y2, thick]) => `<path d="M${N(x)} ${N(y - thick * 0.45)}Q${N(a)} ${N(c - thick * 0.45)} ${N(x2)} ${N(y2 - thick * 0.45)}" stroke-width="${N(Math.max(thick * 0.5, 0.9))}"/>`).join("");
  const sun = N(H * lerp(0.3, 0.13, Math.sin(clamp((m - 0.5) / 12, 0, 1) * Math.PI)));
  const drawn = `<defs>${rad(`${u}s`, [[0, "#fff6d6", 0.75], [1, "#fff6d6", 0]])}${lin(`${u}g`, snow ? [[0, ground], [0.2, mix(ground, "#41597a", 0.6)], [1, "#26344a"]] : [[0, ground], [1, mix(ground, "#14202a", 0.62)]])}</defs><circle cx="${N(W * 0.16)}" cy="${sun}" r="${N(W * 0.28)}" fill="url(#${u}s)"/><circle cx="${N(W * 0.16)}" cy="${sun}" r="${w ? 5 : 8}" fill="#fff8e2" opacity=".9"/><path d="M0 ${N(gy - 10 * k)}Q${N(W * 0.3)} ${N(gy - 24 * k)} ${N(W * 0.62)} ${N(gy - 10 * k)}T${W} ${N(gy - 14 * k)}V${H}H0z" fill="${mix(ground, sky, 0.55)}"/><path d="M0 ${N(gy)}Q${N(W * 0.45)} ${N(gy - 9 * k)} ${W} ${N(gy + 2)}V${H}H0z" fill="url(#${u}g)"/>
    <g transform="translate(${N(cx)} ${N(gy + 1)}) scale(${N(k)})"><ellipse cx="6" cy="1" rx="34" ry="4" fill="#0a1420" opacity=".22"/>${lie}<g fill="none" stroke="#4a372b" stroke-linecap="round">${wood}</g><path d="M-11 2.5Q-4-1-3.2-17h6.2Q4-1 12 2.5Q0 5-11 2.5z" fill="#4a372b"/><g fill="none" stroke="#fff" stroke-linecap="round">${white}</g>${hang}</g>`;
  return { body: html`${down(mix(sky, "#101a3a", 0.35), mix(sky, "#ffffff", 0.25))}${picture(t.box, drawn)}${dark}${foot(t.box, t.sample ? "Late fall" : word, dayWords(now), rail(0))}` };
};

export const NATURE_STYLES = `
.k-tideboat text{font-size:12px;font-weight:600;fill:#ffffffd0}`;
