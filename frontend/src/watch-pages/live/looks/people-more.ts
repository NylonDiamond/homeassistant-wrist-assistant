// The stills of the family's other looks: a little house, a poster of letters,
// the board from the office wall, a dinner table, everybody's day in ribbons, and
// the road home of one person. The mock's drawings are in tiles/people.js
// (board 14).

import { type TemplateResult, html, nothing } from "lit";
import type { LiveEntity } from "../../live-tiles.js";
import { type LiveStill, artId, clamp, isGone, numberOf } from "../kit.js";
import { wordsWidth } from "../fit.js";
import { digits, hourNow, hourWords, listOf } from "../words.js";
import { R, chance, nightHouse, pine, times } from "./people-art.js";
import { type At, type Member, askFor, clockOf, countOf, face, isHome, minuteWords, nameWords, picture, placeSign, placeWords, readFamily, shortPlace, signAt, tint, wordOf, words } from "./people-kit.js";

const NONE = "Pick who shows";

// ── little house ─────────────────────────────────────────────────────────

const littlehouse: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const { all } = readFamily(t);
  const people = all.slice(0, 4);
  const count = countOf(all);
  const k = Math.min((b.h - (w ? 30 : 61)) / 108, (b.w - (w ? 8 : 12)) / 100);
  const [x0, y0] = [b.w / 2 - 50 * k, (w ? 7 : 12) + (b.h - (w ? 30 : 61) - 108 * k) / 2];
  const id = artId("cot");
  const n = people.filter(isHome).length;
  const glass = n > 0 ? "#ffd27d" : "#27304a";
  const at = [[17, 41], [61, 41], [17, 72], [61, 72]] as const;
  const line = all.length === 0 ? "" : count.everyone || (count.nobody && count.coming === undefined) ? "is home" : count.coming ?? count.others;
  const title = all.length === 0 ? "Nobody picked" : count.everyone ? "Everyone" : count.nobody ? "Nobody" : count.title;
  const px = b.w - (w ? 8 : 14);
  return { cls: "pe3", body: html`${picture(b, `<defs><linearGradient id="${id}w" x2="1" y2="0"><stop stop-color="#f3ebdc"/><stop offset=".72" stop-color="#e8dfce"/><stop offset="1" stop-color="#cfc5b4"/></linearGradient><linearGradient id="${id}r" x2="0" y2="1"><stop stop-color="#d06b4e"/><stop offset="1" stop-color="#a8482f"/></linearGradient><radialGradient id="${id}g"><stop stop-color="#ffc870" stop-opacity=".34"/><stop offset="1" stop-color="#ffc870" stop-opacity="0"/></radialGradient></defs><g transform="translate(${R(x0)} ${R(y0)}) scale(${k.toFixed(3)})">${n > 0 ? `<ellipse cx="50" cy="66" rx="74" ry="62" fill="url(#${id}g)"/><path d="M76 2q-3-2.500 0-5t0-5" fill="none" stroke="#fff" stroke-linecap="round" stroke-width="2.600" opacity=".5"/>` : ""}<path d="M70 7h12v22H70z" fill="#8c5a48"/><path d="M68.500 5h15v4.500h-15z" fill="#a56c56"/><path d="M12 34L50 5L88 34V106H12z" fill="url(#${id}w)"/><path d="M12 48h76M12 55h76M12 62h76M12 69h76M12 76h76M12 83h76M12 90h76M12 97h76M17 41h66" stroke="#b9ad98" stroke-opacity=".35" stroke-width=".9"/><path d="M50 9L88 38V42L50 13L12 42V38z" fill="#000" opacity=".16"/><path d="M50 1L98 37.500Q99 42 94 42L50 9L6 42Q1 42 2 37.500z" fill="url(#${id}r)"/><circle cx="50" cy="25" r="6.500" fill="#fffaf0"/><circle cx="50" cy="25" r="4.700" fill="${glass}"/><path d="M50 20.500v9M45.500 25h9" stroke="#fffaf0" stroke-width="1"/><path d="M42.500 106V83q0-7 7.500-7t7.500 7v23z" fill="#fffaf0"/><path d="M44 106V83.500q0-6 6-6t6 6V106z" fill="#2f5d6e"/><path d="M46.500 86q0-5.500 3.500-5.500t3.500 5.500z" fill="${glass}"/><circle cx="53.500" cy="95" r="1.100" fill="#f1cf82"/><path d="M39 104.500h22v3.500H39z" fill="#b9ad98"/><path d="M8 108q-3-9 5-10 3-6 9-3 6-1 7 5 4 3 2 8zM92 108q3-9-5-10-3-6-9-3-6-1-7 5-4 3-2 8z" fill="#3f7a57"/><path d="M13 100q4-4 8-2M80 98q4-1 7 2" stroke="#7cc295" stroke-opacity=".7" stroke-width="1.300" fill="none" stroke-linecap="round"/><path d="M2 108.500h96" stroke="#000" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/></g>`)}${at.map(([x, y], i) => {
    const one = people[i];
    const z = 22 * k;
    const inside = one !== undefined && isHome(one);
    return html`<div class=${`wi${inside ? " o" : ""}`} style=${`--b:${w ? 1.2 : 1.7}px;left:${R(x0 + x * k)}px;top:${R(y0 + y * k)}px;width:${R(z)}px;height:${R(z)}px;border-radius:${w ? 2 : 3}px`}>${inside ? face(t, one, z, one.face === undefined ? `background:color-mix(in srgb,${one.color} 78%,#ffe9b0)` : "", " sq") : nothing}</div>`;
  })}<div class="abs tx" style=${`bottom:${w ? 6 : 10}px`}>${words("nm", px, w ? 13 : 14.5, "", title, count.home > 0 ? `${count.home} home` : title)}${w || line === "" ? nothing : words("sub", px, 12.5, "", line, line.replace(/^(\S+)[^,]*,/, "$1,"), count.others)}</div>` };
};

// ── big letters ──────────────────────────────────────────────────────────

/** The first letter of each, and two where two people have the same one. */
export function lettersOf(names: readonly string[]): string[] {
  const first = names.map((name) => [...name.trim()][0]?.toUpperCase() ?? "?");
  return names.map((name, i) => (first.filter((one) => one === first[i]).length > 1 ? `${first[i]}${[...name.trim()][1]?.toLowerCase() ?? ""}` : first[i]!));
}

const initials: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const people = readFamily(t).all.slice(0, 4);
  const n = people.length;
  const g = w ? 2 : 3;
  const rows = n > 2 ? 2 : 1;
  const ch = (b.h - g * (rows - 1)) / rows;
  const letters = lettersOf(people.map((one) => one.name));
  return { cls: "pe3", body: n === 0 ? askFor(t, NONE) : html`${people.map((one, i) => {
    const cw = n === 1 || (n === 3 && i === 2) ? b.w : (b.w - g) / 2;
    const said = letters[i]!;
    const px = cw - (w ? 14 : 22);
    const size = Math.min(ch * (w ? 0.62 : 0.695), cw * 0.73, (ch - (w ? 28 : 42)) / 0.74, px / (wordsWidth(said, 1) * 1.06));
    const [o, c] = [isHome(one), tint(one)];
    return html`<div class="q" style=${`left:${n === 1 ? 0 : R((i % 2) * (cw + g))}px;top:${R(Math.floor(i / 2) * (ch + g))}px;width:${R(cw)}px;height:${R(ch)}px;background:${o ? c : "#1d2026"}`}><b style=${`left:${w ? 8 : 12}px;top:${w ? 10 : 14}px;font-size:${R(size)}px;${o ? "color:#101217" : `color:#1d2026;paint-order:stroke fill;-webkit-text-stroke:${w ? 2.6 : 3.6}px ${c}`}`}>${said}</b>${placeWords("u", wordOf(one, w, false), px, w ? 11 : 12.5, `left:${w ? 8 : 13}px;bottom:${w ? 5 : 9}px;color:${o ? "#101217" : "#ffffffd8"}`)}</div>`;
  })}` };
};

// ── in or out ────────────────────────────────────────────────────────────

const inorout: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const people = readFamily(t).all.slice(0, 4);
  const [m, hd, z] = [w ? 10 : 13, w ? 20 : 27, w ? 19 : 24];
  const rh = (b.h - hd - (w ? 6 : 7)) / Math.max(1, people.length);
  const wide = b.w > (w ? 120 : 230);
  const x2 = b.w - m - (w ? 14 : 16);
  const x1 = x2 - (w ? 34 : 39);
  const px = x1 - z / 2 - m - 5;
  const [big, small] = [w ? 13 : 15, w ? 11.5 : 12];
  const head = (x: number, word: string) => html`<div class="hd" style=${`left:${x - 24}px;top:${w ? 5 : 9}px;font-size:${w ? 12 : 13}px`}>${word}</div>`;
  return { cls: "pe3", body: html`${head(x1, "In")}${head(x2, "Out")}${people.map((one, i) => {
    const said = wordOf(one, true, false);
    // Beside each other: the name first, and the place in what it leaves.
    const name = wide ? Math.min(wordsWidth(one.name, big), px * 0.56) : px;
    const x = isHome(one) ? x1 : one.at === "unknown" ? (x1 + x2) / 2 : x2;
    return html`<div class="rw" style=${`--m:${m}px;--p:${one.at === "unknown" ? "#a29c8e" : one.color};top:${R(hd + rh * i)}px;height:${R(rh)}px`}><div class="nn" style=${`left:${m}px;${wide ? "display:flex;gap:8px;align-items:baseline" : ""}`}>${nameWords("", one.name, wide ? name + 2 : px, big)}${placeWords("u", said, wide ? px - name - 8 : px, small)}</div>${[x1, x2].map((spot) => html`<div class="hl" style=${`left:${R(spot - z * 0.36)}px;top:${R(rh / 2 - z * 0.36)}px;width:${R(z * 0.72)}px;height:${R(z * 0.72)}px`}></div>`)}<div class="mg" style=${`left:${R(x - z / 2)}px;top:${R(rh / 2 - z / 2)}px;width:${z}px;height:${z}px`}></div></div>`;
  })}${people.length === 0 ? askFor(t, NONE) : nothing}` };
};

// ── dinner table ─────────────────────────────────────────────────────────

const dinnertable: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const { all } = readFamily(t);
  const people = all.slice(0, 6);
  const ft = w ? (b.h > 130 ? 27 : 20) : 32;
  const Q = (Math.min(b.w, b.h - ft) - (w ? 14 : 26)) / 2;
  const [cx, cy] = [b.w / 2, (b.h - ft) / 2 + (w ? 2 : 4)];
  const many = people.length > 4;
  const [pr, r] = [Q * (many ? 0.29 : 0.36), Q * (many ? 0.67 : 0.62)];
  const seat = (i: number) => (many ? (360 / people.length) * i : i * 90);
  const spot = (i: number): readonly [number, number] => [cx + r * Math.sin((seat(i) * Math.PI) / 180), cy - r * Math.cos((seat(i) * Math.PI) / 180)];
  const eats = (one: Member) => isHome(one) || one.at === "way";
  const eat = all.filter(eats).length;
  const id = artId("tab");
  const chairs = people.map((one, i) => `<g transform="translate(${R(cx)} ${R(cy)}) rotate(${R(seat(i))}) translate(0 ${R(-Q - (isHome(one) ? (w ? 1.5 : 4) : w ? -3 : -5))})"><rect x="${R(-Q * 0.3)}" y="${R(-Q * 0.11)}" width="${R(Q * 0.6)}" height="${R(Q * 0.3)}" rx="${R(Q * 0.1)}" fill="#6d4a30"/><rect x="${R(-Q * 0.3)}" y="${R(-Q * 0.11)}" width="${R(Q * 0.6)}" height="${R(Q * 0.09)}" rx="${R(Q * 0.045)}" fill="#a37450"/></g>`).join("");
  const grain = [-0.8, -0.5, -0.2, 0.12, 0.42, 0.74].map((k, i) => `<path d="M${R(cx - Q)} ${R(cy + k * Q)}q${R(Q * 0.6)} ${i % 2 ? 5 : -5} ${R(Q)} 0t${R(Q)} 0" stroke="#5c3418" stroke-opacity=".3" fill="none" stroke-width="1.200"/>`).join("");
  const plates = people.map((one, i) => {
    const [x, y] = spot(i).map(R);
    return eats(one) ? `<circle cx="${R(spot(i)[0] + 1)}" cy="${R(spot(i)[1] + 2)}" r="${R(pr)}" fill="#000" opacity=".3"/><circle cx="${x}" cy="${y}" r="${R(pr)}" fill="#f5f2ec"/><circle cx="${x}" cy="${y}" r="${R(pr * 0.8)}" fill="#fff" stroke="#d8d2c6" stroke-width=".8"/>` : `<circle cx="${x}" cy="${y}" r="${R(pr * 0.86)}" fill="#5c3418" fill-opacity=".28" stroke="#ffe2bd" stroke-opacity=".5" stroke-width="1.300" stroke-dasharray="3 3.500"/>`;
  }).join("");
  const z = pr * 1.5;
  const bell = Q * 0.44;
  return { cls: "pe3", body: html`${picture(b, `<defs><radialGradient id="${id}w" cx=".4" cy=".32" r=".85"><stop stop-color="#d79c62"/><stop offset=".6" stop-color="#b0713d"/><stop offset="1" stop-color="#7d4b26"/></radialGradient><clipPath id="${id}k"><circle cx="${R(cx)}" cy="${R(cy)}" r="${R(Q)}"/></clipPath></defs>${chairs}<circle cx="${R(cx)}" cy="${R(cy + 4)}" r="${R(Q)}" fill="#000" opacity=".38"/><circle cx="${R(cx)}" cy="${R(cy)}" r="${R(Q)}" fill="url(#${id}w)"/><g clip-path="url(#${id}k)">${grain}</g><circle cx="${R(cx)}" cy="${R(cy)}" r="${R(Q - 1)}" fill="none" stroke="#ffd9a8" stroke-opacity=".35" stroke-width="1.500"/>${plates}`)}${people.map((one, i) => {
    const [x, y] = spot(i);
    const box = `left:${R(x - z / 2)}px;top:${R(y - z / 2)}px;`;
    if (one.at !== "way") return face(t, one, z, `position:absolute;${box}opacity:${isHome(one) ? 1 : 0.5}`);
    if (one.minutes === undefined) return signAt(t, "car.fill", x, y, z * 0.55, "#1e2a3c");
    const long = one.minutes >= 60;
    const size = Math.min(w ? 12 : 16, z * (long ? 0.36 : 0.5));
    return html`<div class="abs mi" style=${`${box}width:${R(z)}px;height:${R(z)}px;font-size:${R(size)}px`}><div>${long ? html`${Math.floor(one.minutes / 60)} h${one.minutes % 60 === 0 ? "" : html`<br>${one.minutes % 60}`}` : one.minutes}${w || long || z < 30 ? nothing : html`<small>min</small>`}</div></div>`;
  })}<div class="bl" style=${`width:${R(bell)}px;height:${R(bell)}px;left:${R(cx - bell / 2)}px;top:${R(cy - bell / 2)}px;${people.length > 0 && !people.some(isHome) ? "opacity:.5" : ""}`}>${t.symbol("bell.fill", Q * 0.23)}</div><div class="abs tx" style=${`bottom:${w ? 6 : 11}px`}>${words("nm", b.w - 10, w ? 13 : 14.5, "", ...(people.length === 0 ? [NONE] : eat === 0 ? ["Nobody for dinner", "Nobody"] : [`${eat} for dinner`]))}</div>` };
};

// ── where the day went ───────────────────────────────────────────────────

const RIBBONS: Readonly<Record<"home" | "work" | "school" | "out", string>> = { home: "#4fc38b", work: "#5b9cf5", school: "#eeb14c", out: "#8d95a5" };
const OTHERS = ["#8f86ea", "#ea8a72", "#d57fc0", "#4fc9c4"] as const;
/** The same place has the same color in every row. */
export function placeColors(names: readonly string[]): (at: At, name: string) => string {
  const kind = (name: string) => ({ "briefcase.fill": RIBBONS.work, "graduationcap.fill": RIBBONS.school } as Record<string, string>)[placeSign("place", name)];
  const rest = [...new Set(names)].filter((name) => kind(name) === undefined).sort((a, b) => a.localeCompare(b));
  return (at, name) => (at === "home" ? RIBBONS.home : at !== "place" ? RIBBONS.out : kind(name) ?? OTHERS[Math.max(0, rest.indexOf(name)) % OTHERS.length]!);
}

interface Ribbon { from: number; to: number; at: At; name: string }
interface Row { who: Member; ribbons: Ribbon[]; color?: string | undefined; known: boolean }

/** The mock's four days, in hours. */
const DAYS: readonly (readonly (readonly [number, At, string])[])[] = [
  [[0, "home", ""], [8.2, "way", ""], [8.6, "place", "Office"], [17.35, "way", ""], [17.8, "home", ""]],
  [[0, "home", ""], [8.9, "way", ""], [9.5, "place", "Studio"], [12.3, "out", ""], [13.08, "place", "Studio"], [21.35, "way", ""]],
  [[0, "home", ""], [7.8, "way", ""], [8.1, "place", "School"], [15.5, "way", ""], [15.85, "home", ""], [18.05, "way", ""], [18.4, "place", "Grandma"]],
  [[0, "home", ""], [7.8, "way", ""], [8.1, "place", "School"], [15, "way", ""], [15.2, "place", "Piano"], [16.3, "way", ""], [16.6, "home", ""]],
];
const DAY_COLORS: Readonly<Record<string, string>> = { Grandma: "#ea8a72", Piano: "#d57fc0", Studio: "#8f86ea" };

const dayribbons: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const { all, sample } = readFamily(t);
  const people = all.slice(0, b.h > (w ? 104 : 180) ? 5 : 4);
  const now = sample ? 21.68 : hourNow();
  const t0 = now < 7 ? 0 : 6;
  const t1 = Math.max(22.5, now);
  const midnight = new Date(new Date().setHours(0, 0, 0, 0)).getTime();
  // Only what is surely so is drawn: since when they are where they are now.
  const rows = people.map((who, i): Row => {
    if (sample) return { who, known: true, ribbons: DAYS[i]!.map(([from, at, name], j) => ({ from, to: Math.min(now, DAYS[i]![j + 1]?.[0] ?? now), at, name })) };
    const from = who.since === undefined ? undefined : (who.since.getTime() - midnight) / 3_600_000;
    const own = t.role("who").find((one) => one.entity_id === who.id) ?? t.entity;
    const place = who.place === "" ? "" : who.place.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
    const options = listOf(own, "options");
    const color = options.length === 0 ? undefined : [RIBBONS.work, RIBBONS.school, ...OTHERS, RIBBONS.home, RIBBONS.out][Math.max(0, options.indexOf(own?.state ?? "")) % 8];
    return { who, known: from !== undefined, color, ribbons: who.at === "unknown" ? [] : [{ from: Math.min(from ?? now - 0.5, now - 0.5), to: now, at: who.at, name: place }] };
  });
  const own = placeColors(rows.flatMap((row) => row.ribbons.flatMap((one) => (one.at === "place" ? [one.name] : []))));
  const colorOf = (at: At, name: string) => (sample ? DAY_COLORS[name] : undefined) ?? own(at, name);
  const [x0, x1] = [w ? 36 : 52, b.w - (w ? 12 : 20)];
  const X = (hour: number) => x0 + ((x1 - x0) * (clamp(hour, t0, t1) - t0)) / (t1 - t0);
  const [top, bottom] = [w ? 10 : 16, w ? 21 : 29];
  const rh = (b.h - top - bottom) / Math.max(1, rows.length);
  const bh = Math.min(rh - (w ? 4 : 6), 22);
  const z = Math.min(w ? 17 : 26, rh - 1);
  const size = w ? 11 : 12;
  const ribbon = (one: Ribbon, y: number, color: string | undefined): TemplateResult | typeof nothing => {
    const [l, wd] = [X(one.from), X(one.to) - X(one.from)];
    if (wd <= 0) return nothing;
    if (one.at === "way") return html`<div class="abs" style=${`left:${R(l)}px;width:${R(wd)}px;top:${R(y - 1.5)}px;height:3px;background:repeating-linear-gradient(90deg,#fff 0 3px,transparent 3px 6px);opacity:.7`}></div>`;
    const name = one.at === "home" ? "Home" : one.at === "out" ? "Out" : one.name;
    const said = [name, shortPlace(name)].find((word) => wordsWidth(word, size) + 12 <= wd);
    return html`<div class="rb" style=${`left:${R(l + 1)}px;width:${R(Math.max(2, wd - 2))}px;top:${R(y - bh / 2)}px;height:${R(bh)}px;background:${color ?? colorOf(one.at, one.name)}`}>${said ?? (wd > (w ? 15 : 18) && color === undefined && one.at !== "out" ? t.symbol(placeSign(one.at, one.name), w ? 9 : 12) : nothing)}</div>`;
  };
  const hours = [8, 12, 16, 20].filter((hour) => hour >= t0 && hour <= t1);
  return { cls: "pe3", body: html`${rows.map((row, i) => {
    const y = top + rh * i + rh / 2;
    const says = row.who.at === "unknown" ? "Unknown" : row.known ? "" : "No history";
    return html`${face(t, row.who, z, `position:absolute;left:${w ? 8 : 14}px;top:${R(y - z / 2)}px`)}${row.ribbons.map((one) => ribbon(one, y, row.color))}${says === "" ? nothing : html`<div class="abs sub" style=${`left:${x0 + 2}px;top:${R(y - size * 0.64)}px;font-size:${size}px`}>${says}</div>`}`;
  })}${hours.map((hour) => html`<div class="hr0" style=${`left:${R(X(hour))}px;bottom:${w ? 5 : 9}px`}>${hour === 12 ? "Noon" : w && hour !== 8 ? hourWords(hour).replace(/\s*[AP]M$/i, "") : hourWords(hour)}</div>`)}${rows.length === 0 ? askFor(t, NONE) : html`<div class="cur" style=${`left:${R(X(now))}px;top:${w ? 7 : 11}px;bottom:${w ? 20 : 29}px`}></div>`}` };
};

// ── almost home ──────────────────────────────────────────────────────────

/** Whether this browser's own place measures roads in miles. */
const inMiles = (): boolean => /-(US|GB|LR|MM)\b/i.test(typeof navigator === "undefined" ? "en-US" : navigator.language || "en-US");
const farOf = (metres: number, sensor: LiveEntity | undefined): { value: string; unit: string } => {
  const unit = String(sensor?.attributes?.unit_of_measurement ?? "");
  const miles = unit === "mi" || (unit !== "km" && unit !== "m" && inMiles());
  const far = metres / (miles ? 1609.344 : 1000);
  return { value: digits(far, far < 100 ? 1 : 0), unit: miles ? "mi" : "km" };
};

const almosthome: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const found = readFamily(t).all;
  const who = t.sample ? { ...found[1]!, name: t.name === t.face.name ? "Sam" : t.name } : found[0];
  const sensor = t.role("distance")[0];
  const own = isGone(t.role("eta")[0]) ? undefined : numberOf(t.role("eta")[0]);
  const lamp = t.role("porch")[0];
  const [hasLamp, lit] = t.sample ? [true, false] : [lamp !== undefined && !isGone(lamp), lamp?.state === "on"];
  const at = who?.at ?? "unknown";
  const inside = at === "home";
  const drive = at === "unknown" || inside ? undefined : who!.drive ?? (own === undefined ? undefined : Math.max(1, Math.round(own)));
  const metres = at === "unknown" || inside ? undefined : who!.metres;
  const far = metres === undefined ? undefined : farOf(metres, sensor);
  // The road is as long as the minutes; with miles only, two for each mile.
  const eta = inside ? 0 : drive ?? (metres === undefined ? 45 : (metres / 1609.344) * 2);
  const near = eta < 8;
  const [W, H] = [b.w, b.h];
  const hz = H * 0.5;
  const wide = b.wide;
  const cx = W * (wide ? 0.68 : near ? 0.56 : 0.6);
  const k = Math.min(1.7, 7.4 / (eta + 3.2) + 0.13) * (w ? 0.56 : 1) * Math.min(1, H / 150);
  const base = hz + k * (near ? 15 : 7);
  const top = base + 1;
  const id = artId("road");
  const mid = (f: number) => cx + 10.5 * k + (W * 0.5 - cx - 10.5 * k) * f + Math.sin(f * 3.1) * W * 0.16 * (1 - f * 0.35);
  const span = (f: number) => 12 * k + (Math.min(W * 0.82, H * 1.1) - 12 * k) * f ** 1.5;
  const Y = (f: number) => top + (H - top) * f;
  const side = (g: number) => Array.from({ length: 15 }, (_, i) => `${R(mid(i / 14) + (g * span(i / 14)) / 2)} ${R(Y(i / 14))}`);
  const dashes = [0.09, 0.17, 0.28, 0.43, 0.63, 0.88].map((f) => {
    const f2 = f + 0.03 + f * 0.1;
    const h = 0.5 + f * 3.4;
    return `<path d="M${R(mid(f) - h * 0.7)} ${R(Y(f))}L${R(mid(f) + h * 0.7)} ${R(Y(f))}L${R(mid(f2) + h)} ${R(Y(f2))}L${R(mid(f2) - h)} ${R(Y(f2))}z" fill="#f2e2b0" opacity=".8"/>`;
  }).join("");
  const trees = ([[-0.02, 0.02, 0.9], [0.1, 0, 0.62], [0.2, -0.01, 0.45], [0.3, 0, 0.38], [0.93, 0.01, 0.6], [1.02, 0.03, 1]] as const).map(([x, y, z]) => pine(W * x, hz + H * y + 8 * z, z * (w ? 0.75 : 1.25))).join("");
  const rim = (g: number) => `<path d="M${side(g).join("L")}" fill="none" stroke="#e8ecf4" stroke-opacity=".28" stroke-width="1.200"/>`;
  const art = `<defs><linearGradient id="${id}s" x2="0" y2="1"><stop stop-color="#0c1233"/><stop offset=".55" stop-color="#2a3166"/><stop offset="1" stop-color="#735073"/></linearGradient><radialGradient id="${id}g"><stop stop-color="#ffc870" stop-opacity="${lit ? 0.85 : 0.42}"/><stop offset="1" stop-color="#ffb04a" stop-opacity="0"/></radialGradient><radialGradient id="${id}p"><stop stop-color="#ffe3a0" stop-opacity=".95"/><stop offset=".35" stop-color="#ffc865" stop-opacity=".5"/><stop offset="1" stop-color="#ffb04a" stop-opacity="0"/></radialGradient><linearGradient id="${id}r" x2="0" y2="1"><stop stop-color="#2b2f40"/><stop offset="1" stop-color="#4c5164"/></linearGradient></defs><rect width="${R(W)}" height="${R(hz + 6)}" fill="url(#${id}s)"/>${times(18, (i) => `<circle cx="${R(chance(i, 5) * W)}" cy="${R(chance(i, 6) * hz * 0.75)}" r="${R(0.5 + chance(i, 7) * 0.6)}" fill="#fff" opacity="${R(0.3 + 0.5 * chance(i, 8))}"/>`)}<path d="M0 ${R(hz + 4)}V${R(hz - 10)}Q${R(W * 0.18)} ${R(hz - 26)} ${R(W * 0.4)} ${R(hz - 9)}T${R(W * 0.78)} ${R(hz - 15)}T${R(W)} ${R(hz - 10)}V${R(hz + 4)}z" fill="#1d2145"/><rect y="${R(hz)}" width="${R(W)}" height="${R(H - hz)}" fill="#101a1c"/><path d="M0 ${R(hz)}Q${R(W * 0.5)} ${R(hz - 5)} ${R(W)} ${R(hz)}V${R(H)}H0z" fill="#142223"/><circle cx="${R(cx + 8 * k)}" cy="${R(base - 14 * k)}" r="${R(52 * k + 10)}" fill="url(#${id}g)"/>${trees}<path d="M${side(-1).join("L")}L${side(1).reverse().join("L")}z" fill="url(#${id}r)"/>${rim(-1)}${rim(1)}${dashes}<g transform="translate(${R(cx)} ${R(base)}) scale(${k.toFixed(3)})">${nightHouse(lit, hasLamp ? `${id}p` : undefined)}</g>`;
  const number = (value: string | number, unit: string) => html`${value}<small> ${unit}</small>`;
  const px = W - (w ? 20 : 28);
  const word = who === undefined ? NONE : wordOf(who, false, false);
  const cls = w ? "val" : "big";
  // The big one: the minutes, else the miles, else only the word.
  const big = drive !== undefined ? html`<div class=${`${cls} ink`} style=${drive >= 60 ? `font-size:${w ? 17 : 28}px` : ""}>${drive < 60 ? number(drive, "min") : minuteWords(drive)}</div>`
    : far !== undefined ? html`<div class=${`${cls} ink`}>${number(far.value, far.unit)}</div>` : words(`${cls} ink o`, px, w ? 20 : 34, "", word, shortPlace(word));
  const where = at === "way" ? "On the way" : word;
  const sub = who === undefined || at === "unknown" ? "" : inside ? (who.since === undefined ? "" : `Since ${clockOf(who.since)}`)
    : drive !== undefined && far !== undefined ? `${far.value} ${far.unit}${w ? "" : " away"}` : drive !== undefined || far !== undefined ? where : "";
  const left = px - (hasLamp ? (w ? 36 : 44) : 0);
  return { cls: "pe3", body: html`${picture(b, art)}<div class="foot"></div><div class="pad">${big}<div class="end">${who === undefined ? nothing : nameWords("nm ink", who.name, left, w ? 13 : 14.5)}${sub === "" ? nothing : placeWords("sub ink", sub, left, w ? 11.5 : 12.5, "color:#ffffffd0")}</div></div>${hasLamp ? html`<div class=${`btn${lit ? " o" : ""}`}>${t.symbol("lightbulb.fill", w ? 15 : 18)}</div>` : nothing}` };
};

export const MORE_STILLS = { littlehouse, initials, inorout, dinnertable, dayribbons, almosthome };
export const MORE_STYLES = `
.pe3 .tx{left:0;right:0;text-align:center}.pe3 .tx>*{overflow:visible}
.k-littlehouse .wi{position:absolute;overflow:hidden;background:linear-gradient(135deg,#1c2544,#2c3a66 48%,#1c2544 52%);box-shadow:0 0 0 var(--b) #fffaf0,0 calc(var(--b)*2) 0 0 #d9cfbc}.k-littlehouse .wi.o{background:radial-gradient(circle at 50% 20%,#ffe9b0,#ffc45c)}.k-littlehouse .pf.sq{border-radius:0}
.k-initials{background:#0f1115!important}.k-initials .q{position:absolute;overflow:hidden}.k-initials .q b{position:absolute;font-weight:700;line-height:.74;letter-spacing:-.05em;padding-right:.1em}.k-initials .u{position:absolute;font-weight:600;white-space:nowrap}
.k-inorout{background:linear-gradient(160deg,#f6f1e4,#e2dac7)!important}.k-inorout .hd{position:absolute;width:48px;text-align:center;font-weight:700;color:#4b4538}.k-inorout .rw{position:absolute;left:0;right:0}.k-inorout .rw+.rw:before{content:"";position:absolute;top:0;height:1px;background:#4b453826;left:var(--m);right:var(--m)}.k-inorout .nn{position:absolute;top:50%;transform:translateY(-50%);color:#1c1a16;font-weight:700;letter-spacing:-.01em;white-space:nowrap;line-height:1.15}.k-inorout .nn .u{font-weight:600;color:#5f584a;letter-spacing:0}.k-inorout .hl{position:absolute;border-radius:50%;background:#cfc6b1;box-shadow:inset 0 1.5px 2.5px #0006,0 1px 0 #fff}.k-inorout .mg{position:absolute;border-radius:50%;background:radial-gradient(circle at 34% 26%,color-mix(in srgb,var(--p) 45%,#fff),var(--p) 42%,color-mix(in srgb,var(--p) 66%,#000));box-shadow:0 2.5px 4px #0007,inset 0 -1px 1px #0003}
.k-dinnertable{background:linear-gradient(150deg,#3a2f2a,#1f1a19)!important}.k-dinnertable .bl{position:absolute;z-index:3;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 36% 30%,#fff2c6,#e5b553 45%,#94671f);color:#3f2a08;box-shadow:0 3px 9px #0009,inset 0 1px 0 #fff9}.k-dinnertable .mi{display:grid;place-items:center;text-align:center;color:#1e2a3c;font-weight:700;line-height:1}.k-dinnertable .mi small{display:block;font-size:.75em;font-weight:600;margin-top:1px}
.k-dayribbons .rb{position:absolute;border-radius:7px;overflow:hidden;font-size:12px;font-weight:600;color:#101318;display:flex;align-items:center;justify-content:center;white-space:nowrap}.wx .k-dayribbons .rb{border-radius:5px;font-size:11px}.k-dayribbons .hr0{position:absolute;font-size:12px;font-weight:500;color:#ffffff9c;transform:translateX(-50%);white-space:nowrap}.wx .k-dayribbons .hr0{font-size:11px}.k-dayribbons .cur{position:absolute;width:2px;margin-left:-1px;border-radius:1px;background:#fff}.k-dayribbons .cur:before{content:"";position:absolute;left:-4px;top:-5px;width:10px;height:10px;border-radius:50%;background:#fff;box-shadow:0 1px 4px #000a}
.k-almosthome .btn{position:absolute;right:11px;bottom:11px}.wx .k-almosthome .btn{right:7px;bottom:7px}.k-almosthome .btn.o{background:#ffc55c;color:#3a2405}.k-almosthome .o{overflow:visible}
`;
