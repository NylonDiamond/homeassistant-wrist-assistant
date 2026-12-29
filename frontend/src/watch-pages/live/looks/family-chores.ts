// The stills of the children's jobs and of the star chart on the fridge. The
// mock's drawings are "chores" and "starchart" in tiles/family.js of
// docs/new-subjects-mocks-2026-12 in the app repo.

import { type TemplateResult, html, nothing } from "lit";
import type { LivePlain } from "../dress/plain.js";
import { type LiveBox, type LiveDraw, type LiveStill, artId, clamp, grown } from "../kit.js";
import { art } from "../words.js";
import { HAND, HAND_SHARE, type Child, type Chores, type JobRow, type Mark, type Missing, askHand, childLine, choresOf, dayAfter, dayName, esc, f1, f2, handFit, handLine, handWidth, isNarrow, isOn, leftOf, missingWords, noise, onPaper, shownChildren, sortedRows, waitsOf } from "./family-book.js";
import { givenName, nameIn, subIn } from "./time-kit.js";

// ── small drawn things ───────────────────────────────────────────────────

const coin = (side: number): TemplateResult => {
  const id = artId("coin");
  return art(`<svg class="coin" width="${side}" height="${side}" viewBox="0 0 24 24"><defs><linearGradient id="${id}a" x1=".2" x2=".75" y2="1"><stop stop-color="#fff0b0"/><stop offset=".45" stop-color="#f3bd3a"/><stop offset="1" stop-color="#b97a14"/></linearGradient><linearGradient id="${id}b" x1=".2" x2=".75" y2="1"><stop stop-color="#d99a22"/><stop offset="1" stop-color="#f7cf5e"/></linearGradient></defs><circle cx="12" cy="12" r="11.5" fill="url(#${id}a)"/><circle cx="12" cy="12" r="8.6" fill="url(#${id}b)"/><path d="M12 6.3l1.75 3.7 4 .5-2.95 2.78.77 4L12 15.3l-3.57 1.98.77-4-2.95-2.78 4-.5z" fill="#fff4c4"/></svg>`);
};
const flame = (side: number, isLit: boolean): TemplateResult => {
  const id = artId("flame");
  return art(`<svg width="${side}" height="${side}" viewBox="0 0 24 24"><defs><linearGradient id="${id}a" x2="0" y2="1"><stop stop-color="#ff8a2b"/><stop offset="1" stop-color="#f2452a"/></linearGradient><linearGradient id="${id}b" x2="0" y2="1"><stop stop-color="#ffd66b"/><stop offset="1" stop-color="#ff9d2e"/></linearGradient></defs><path d="M12.6.8c.6 3.7 6.9 6.3 6.9 13.2 0 5-3.3 9.2-7.5 9.2S4.5 19.5 4.5 15c0-3 1.5-5.1 3-6.7.4 1.5 1 2.4 1.9 2.9C9.2 7.5 10 3.5 12.6.8z" fill="${isLit ? `url(#${id}a)` : "#ffffff40"}"/><path d="M12.4 11.6c.4 2 3.4 3.3 3.4 6.6 0 2.6-1.7 4.3-3.8 4.3s-3.8-1.7-3.8-4.1c0-1.7.9-2.8 1.8-3.7.3.9.6 1.3 1 1.5 0-1.7.4-3.2 1.4-4.6z" fill="${isLit ? `url(#${id}b)` : "#ffffff30"}"/></svg>`);
};
const tick = (t: LiveDraw, mark: Mark, side: number): TemplateResult => html`<div class=${`tk ${mark}`} style=${`width:${side}px;height:${side}px`}>${
  mark === "waiting" ? t.symbol("eye.fill", Math.round(side * 0.5)) : mark === "done" ? art(`<svg viewBox="0 0 30 30" width="${side}" height="${side}"><path d="M8.8 15.6l4.3 4.4 8.3-9.3"/></svg>`) : nothing}</div>`;

/** The child's letter, and round it how much of the day is done. */
function face(t: LiveDraw, child: Child | undefined, side: number, hasEye = false): TemplateResult {
  const all = child?.rows ?? [], n = all.length, waits = child === undefined ? 0 : waitsOf(child), done = all.filter((row) => row.mark === "done").length, gap = n > 1 ? 0.028 : 0;
  const ring = all.map((_, i) => {
    const from = i / n + gap / 2, color = i < done ? child!.color : i < done + waits ? "#ffbf55" : "#ffffff2e";
    return `<circle cx="20" cy="20" r="18.2" pathLength="1" stroke-dasharray="${f2(Math.max(0.01, 1 / n - gap))} 2" stroke-dashoffset="${(-from).toFixed(3)}" stroke="${color}"/>`;
  }).join("");
  const letter = [...(child?.name ?? "")][0]?.toUpperCase();
  return html`<div class="av" style=${`width:${side}px;height:${side}px;--k:${child?.color ?? "#8fa3c8"}`}>${art(`<svg viewBox="0 0 40 40" width="${side}" height="${side}" fill="none" stroke-width="3" transform="rotate(-90)">${ring === "" ? '<circle cx="20" cy="20" r="18.2" stroke="#ffffff24"/>' : ring}</svg>`)}${
    letter === undefined ? nothing : html`<b style=${`inset:${f1(side * 0.13)}px;font-size:${Math.round(side * 0.4)}px`}>${letter}</b>`}${hasEye && waits > 0 ? html`<i>${t.symbol("eye.fill", Math.round(side * 0.24))}</i>` : nothing}</div>`;
}
const stats = (child: Child, isSmall: boolean): TemplateResult => html`<div class="st">${child.streak > 0 ? html`<span>${flame(isSmall ? 15 : 19, true)}${child.streak}</span>` : nothing}<span>${coin(isSmall ? 14 : 18)}${child.points}</span></div>`;
const statsWide = (child: Child, isSmall: boolean): number => (isSmall ? 26 : 34) * (child.streak > 0 ? 2 : 1) + 8 * (String(child.points).length + (child.streak > 0 ? String(child.streak).length : 0));

/** Why there is no child, and what to do about it. */
const missingOf = (why: Missing): readonly [words: string, more: string] => (why === "gone" ? ["Nobody picked", "Pick a child for this tile"] : missingWords(why));

// ── the jobs ─────────────────────────────────────────────────────────────

const choresIn: LiveStill = (t) => {
  const b = t.box, w = b.watch, now = choresOf(t), child = now.child, narrow = isNarrow(b), name = givenName(t) ?? "Chores";
  const hasPoints = t.option("points") !== false;
  const vars = `--k:${now.isPicked && child !== undefined ? child.color : "#8fa3c8"};--c:var(--k)`;
  // Also where a head and a job have no room under each other.
  const low = b.low || (!w && b.h < 100);
  const px = b.w - (w ? 20 : 28);
  const add = html`<div class="add" style=${`height:${w ? 34 : 42}px;font-size:${w ? 12.5 : 14}px`}>${t.symbol("plus", w ? 12 : 14)}${w && b.w < 150 ? "Add" : "Add the first"}</div>`;
  if (now.missing !== undefined || child === undefined) {
    const why = now.missing ?? "waiting", [words, more] = missingOf(why);
    if (low) return { vars, body: html`<div class="lo">${face(t, undefined, w ? 30 : 36)}<div class="col sp">${nameIn(b, why === "waiting" ? name : words, px - 50)}${more === "" || (w && why === "old") ? nothing : subIn(b, more, px - 50)}</div></div>` };
    return { vars, body: html`<div class="pad"><div class="row">${face(t, undefined, w ? 30 : 40)}${nameIn(b, name, px - 52)}</div><div class="end">${why === "nobody" ? add : why === "waiting" ? nothing : w && b.w < 150 ? html`<div class="nm two" style="font-size:12.5px">${words}</div>` : html`${nameIn(b, words, px)}${more === "" || (w && b.h < 90) ? nothing : html`<div class="sub two">${more}</div>`}`}</div></div>` };
  }
  // Half a watch has no room for columns: the first who has something to do.
  if (now.isAll && !b.low && !(w && b.w < 150)) {
    const shown = shownChildren(now.children, w ? 3 : b.w < 250 ? 2 : b.w < 340 ? 4 : 5), isTall = b.h > 170 && !w && hasPoints, cell = b.w / shown.length - 10, tight = b.h < (w ? 118 : 165);
    // Too low for the big number: it goes into the words.
    const flat = b.h < (w ? 108 : 142), side = flat ? clamp(b.h - (w ? 46 : 54), 26, w ? 36 : 44) : w ? (b.h < 114 ? 32 : tight ? 36 : 40) : tight ? 44 : b.h < 200 ? 46 : clamp(Math.min(cell * 0.82, (b.h - 80) * 0.3, b.round === undefined ? 52 + (b.h - 320) * 0.7 : 104), 52, 104);
    // A high tile: the number, the words and the points grow with the ring.
    const k = side > 52 ? Math.min(1.5, 1 + (side - 52) / 90) : 1, grow = k === 1 ? "" : `zoom:${k.toFixed(3)}`, fits = cell / k;
    return { vars, body: html`<div class=${`co${flat ? " fl" : tight ? " ti" : ""}`}>${shown.map((one) => {
      const left = leftOf(one), waits = waitsOf(one), n = one.rows.length, looks = left === 0 && waits > 0;
      return html`<div style=${`--c:${one.color}`}>${face(t, one, side, true)}<div class="un" style=${grow}>${nameIn(b, one.name, fits)}${
        flat ? nothing : left > 0 ? html`<div class="big">${left}</div>` : html`<div class="dn">${n > 0 ? art(`<svg width="${w ? 28 : 36}" height="${w ? 28 : 36}" viewBox="0 0 30 30"><path d="M6 15.5l6 6.2 12-13.4" fill="none" stroke="${looks ? "#ffbf55" : one.color}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`) : t.symbol("minus", w ? 18 : 24)}</div>`}${
        subIn(b, left > 0 ? (flat ? `${left} left` : "left") : looks ? "To look at" : n > 0 ? "All done" : "No jobs", fits, "", looks ? "sub am" : "sub")}${isTall ? html`<div style="margin-top:11px">${stats(shown.length * (68 + 7 * `${one.streak}${one.points}`.length) * k <= b.w ? one : { ...one, streak: 0 }, true)}</div>` : nothing}</div></div>`;
    })}</div>` };
  }
  const left = leftOf(child), next = child.rows.find((row) => row.mark === "open"), has = hasPoints && child.rows.length > 0;
  if (low) {
    const room = b.w - (w ? 18 : 26) - (w ? 38 : 48) - (next === undefined ? (has ? statsWide(child, w) : 0) : w ? 36 : 44);
    return { vars, body: html`<div class="lo">${face(t, child, w ? 30 : 36)}<div class="col sp">${nameIn(b, next?.name ?? childLine(child), room)}${subIn(b, next === undefined ? child.name : `${child.name}, ${left} left`, room)}</div>${next !== undefined ? tick(t, "open", w ? 28 : 32) : has ? stats(child, w) : nothing}</div>` };
  }
  // On the watch the name goes before the days in a row.
  const told = w && `${child.streak}${child.points}`.length > 4 ? { ...child, streak: 0 } : child;
  const hasStats = has && !narrow, line = childLine(child), room = px - (w ? 37 : 50) - (hasStats ? statsWide(told, w) + 8 : 0);
  // Half a tile says it in fewer words, and half a watch without a job below.
  const short = !narrow || left > 0 ? line : child.rows.length === 0 ? (w ? "" : line) : waitsOf(child) > 0 ? (w ? "Waits" : "To look at") : w ? "Done" : line;
  const head = html`<div class="row">${face(t, child, w ? 30 : 40)}<div class="col sp">${nameIn(b, child.name, room)}${short === "" ? nothing : subIn(b, short, room, "", left === 0 && waitsOf(child) > 0 ? "sub am" : "sub")}</div>${hasStats ? stats(told, w) : nothing}</div>`;
  if (child.rows.length === 0) return { vars, body: html`<div class="pad">${head}<div class="end">${now.isParent ? add : html`<div class="sub two">A parent adds the jobs</div>`}</div></div>` };
  const high = w ? 36 : 42, fits = Math.max(0, Math.floor((b.h - (w ? 51 : 68)) / high));
  if (fits < (narrow ? 3 : 2)) {
    return { vars, body: html`<div class="pad">${head}${next !== undefined ? html`<div class="end row" style=${`gap:${w ? (narrow ? 4 : 5) : 10}px`}><div class="col sp">${w || b.h < 130 ? nothing : html`<div class="sub">Next</div>`}<div class="nm two" style=${`font-size:${w ? (narrow ? 12.5 : 13) : 16}px`}>${next.name}</div></div>${tick(t, "open", w ? (narrow ? 26 : 30) : 44)}</div>`
      : waitsOf(child) > 0 ? html`<div class="end row">${tick(t, "waiting", w ? 26 : 32)}</div>`
      : html`<div class="end row" style=${`gap:${w ? 6 : 9}px`}>${flame(w ? 26 : 32, child.streak > 0)}<div class="val">${child.streak}</div>${w ? nothing : html`<div class="sub" style="align-self:flex-end;padding-bottom:3px">${child.streak === 1 ? "day" : "days"}</div>`}</div>`}</div>` };
  }
  const signs = !w && !narrow, shown = child.rows.length > fits ? sortedRows(child).slice(0, fits) : child.rows;
  const job = (row: JobRow) => html`<div class=${`jb ${row.mark}`} style=${`height:${high}px`}>${signs ? t.symbol(row.icon, 20) : nothing}<div class="col sp">${nameIn(b, row.name, b.w - (w ? 21 : narrow ? 24 : 34) - (w ? 33 : 38) - (signs ? 32 : 0) - (signs && hasPoints ? 46 : 0))}${row.mark === "waiting" ? html`<div class="sub am">Waiting for a look</div>` : nothing}</div>${
    signs && hasPoints && row.mark !== "waiting" && row.points > 0 ? html`<u>${coin(14)}${row.points}</u>` : nothing}${tick(t, row.mark, w ? 26 : 30)}</div>`;
  return { vars, body: html`<div class="pad">${head}</div><div class=${`rs${narrow ? " nr" : ""}`}>${shown.map(job)}</div>` };
};
/** On an iPad it is the tile the mock drew, larger: everybody's, or the list of
 * one child, which is a higher picture. */
const [choresOfAll, choresOfOne] = [grown(361, 185, choresIn), grown(361, 316, choresIn)];
export const chores: LiveStill = (t) => (choresOf(t).isAll ? choresOfAll(t) : choresOfOne(t));

export function choresPlain(t: LiveDraw): LivePlain {
  const now = choresOf(t), name = givenName(t) ?? "Chores", base = { icon: "checklist", unit: "", buttons: [] };
  if (now.missing !== undefined || now.child === undefined) {
    const [words, more] = missingOf(now.missing ?? "waiting");
    return { ...base, kind: { is: "words" }, name, value: words === "" ? "?" : words, line: more, tone: "rest", buttons: now.missing === "nobody" ? [{ id: "add", icon: "plus", word: "Add the first" }] : [], isGone: now.missing !== "nobody" && now.missing !== "nobodyYet" };
  }
  if (now.isAll) {
    const left = now.children.reduce((sum, one) => sum + leftOf(one), 0);
    return { ...base, kind: { is: "list", rows: now.children.map((one) => ({ id: `kid:${one.id}`, icon: leftOf(one) === 0 ? "checkmark.circle.fill" : "person.crop.circle", name: one.name, value: childLine(one), tone: leftOf(one) === 0 && waitsOf(one) === 0 ? "good" : "rest" })) },
      name, value: String(left), line: left === 0 ? "All done" : left === 1 ? "1 job left" : `${left} jobs left`, tone: left === 0 ? "good" : "on", isGone: false };
  }
  const child = now.child, line = childLine(child), none = child.rows.length === 0;
  return { ...base, kind: { is: "list", rows: sortedRows(child).map((row) => ({ id: `job:${row.id}`, icon: row.mark === "done" ? "checkmark.circle.fill" : row.mark === "waiting" ? "eye.circle" : "circle", name: row.name, value: row.mark === "waiting" ? "Waiting for a look" : "", tone: row.mark === "done" ? "good" : row.mark === "waiting" ? "warm" : "rest" })) },
    name: child.name, value: none ? "?" : String(leftOf(child)), line: t.box.low ? child.rows.find((row) => row.mark === "open")?.name ?? line : line, tone: none ? "rest" : leftOf(child) === 0 ? "good" : "on",
    buttons: none && now.isParent ? [{ id: "add", icon: "plus", word: "Add the first" }] : [], isGone: false };
}

// ── the star chart ───────────────────────────────────────────────────────

const PEN = "#5a6c93", INK = "#2d3346", GRAY = "#5d6474";
/** The light at the top left, the enamel down the door, and how much of the
 * window it mirrors. */
const DOORS: Readonly<Record<string, readonly [light: readonly [string, string], door: readonly [string, string, string], mirror: number]>> = {
  green: [["#8fc6c4", "#4d8f91"], ["#3d7c80", "#1f5158", "#143a42"], 0.08], white: [["#ffffff", "#f6f8f7"], ["#eef0ef", "#d8dddc", "#b4bdbc"], 0.42],
  red: [["#ee8e7c", "#c4503f"], ["#a5342c", "#7e211b", "#4e110e"], 0.09], black: [["#8a9098", "#454a50"], ["#33373c", "#26292d", "#121417"], 0.08],
};
const GOLD = [[128, 78, 10], [196, 132, 22], [240, 178, 40], [255, 216, 98], [255, 247, 206]] as const;
/** Pressed foil: each facet as bright as it faces the light. */
const foil = (light: number): string => {
  const v = clamp(light, 0, 0.999) * 4, i = Math.floor(v), q = v - i;
  return `#${[0, 1, 2].map((k) => Math.round(GOLD[i]![k]! + (GOLD[i + 1]![k]! - GOLD[i]![k]!) * q).toString(16).padStart(2, "0")).join("")}`;
};
const corners = (R: number): [number, number][] => Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5, q = i % 2 === 1 ? R * 0.5 : R; return [Math.sin(a) * q, -Math.cos(a) * q]; });
function star(x: number, y: number, R: number, turn: number): string {
  const p = corners(R), t = (turn * Math.PI) / 180;
  const facets = p.map((a, i) => {
    const next = p[(i + 1) % 10]!, out = i % 2 === 1 ? i + 1 : i, side = i % 2 === 1 ? -1 : 1, n = (out * Math.PI) / 5 + (side * Math.PI) / 2 + t - side * 0.35;
    return `<path d="M0 0L${f1(a[0])} ${f1(a[1])}L${f1(next[0])} ${f1(next[1])}z" fill="${foil(0.12 + (0.5 + 0.5 * Math.cos(n + Math.PI / 4)) * 0.88)}"/>`;
  }).join("");
  const edge = `M${p.map((q) => `${f1(q[0])} ${f1(q[1])}`).join("L")}z`;
  return `<g transform="translate(${f1(x)} ${f1(y)})"><path d="${edge}" transform="translate(${f1(R * 0.07)} ${f1(R * 0.15)}) rotate(${f1(turn)})" fill="#3a2a10" stroke="#3a2a10" stroke-width="${f1(R * 0.16)}" stroke-linejoin="round" opacity=".3"/><g transform="rotate(${f1(turn)})"><path d="${edge}" fill="#d99a1f" stroke="#e2a62b" stroke-width="${f1(R * 0.17)}" stroke-linejoin="round"/>${facets}</g><circle cx="${f1(-R * 0.2)}" cy="${f1(-R * 0.24)}" r="${f1(R * 0.09)}" fill="#fffdf0"/></g>`;
}
/** A star in pencil: still to do, or waiting for a look. */
function penStar(x: number, y: number, R: number, seed: number, color: string, more: string): string {
  const p = corners(R).map((q, i) => `${f1(x + q[0] + (noise(seed + i) - 0.5) * R * 0.12)} ${f1(y + q[1] + (noise(seed + i + 40) - 0.5) * R * 0.12)}`);
  return `<path d="M${p.join("L")}z" stroke="${color}" stroke-width="${f1(Math.max(1, R * 0.11))}" stroke-linejoin="round" ${more}/>`;
}
function paper(id: string, x: number, y: number, w: number, h: number, isWatch: boolean, color: string): string {
  const r = 2.5, c = isWatch ? 7 : 13, curl = `M${x + w} ${y + h - c}q-${c * 0.35} ${c * 0.7} -${c} ${c}q${c * 0.1} -${c * 0.75} -${c * 0.12} -${c * 1.05}q${c * 0.5} ${c * 0.24} ${c * 1.12} ${c * 0.05}z`;
  return `<defs><linearGradient id="${id}p" x1="0" y1="0" x2=".9" y2="1"><stop stop-color="#fffdf6"/><stop offset=".6" stop-color="#f8f2e4"/><stop offset="1" stop-color="#e9dfca"/></linearGradient><linearGradient id="${id}s" x2="0" y2="1"><stop stop-color="#04161a" stop-opacity=".25"/><stop offset="1" stop-color="#04161a" stop-opacity=".6"/></linearGradient><linearGradient id="${id}c" x1=".3" y1=".2" x2=".9" y2="1"><stop offset=".3" stop-color="#cbbfa6" stop-opacity="0"/><stop offset=".62" stop-color="#b9ab8c" stop-opacity=".38"/><stop offset="1" stop-color="#fffaf0" stop-opacity=".9"/></linearGradient><radialGradient id="${id}m" cx=".36" cy=".28" r=".85"><stop stop-color="#fff"/><stop offset=".2" stop-color="${color}"/><stop offset=".75" stop-color="${color}"/><stop offset="1" stop-color="#15121f"/></radialGradient></defs>
<path d="M${x + 4} ${y + 6}h${w - 6}l5 ${h - 2}q-${w * 0.3} ${isWatch ? -1 : -3} -${w * 0.5} ${isWatch ? -1 : -3}t-${w * 0.5} ${isWatch ? 3 : 6}z" fill="url(#${id}s)" opacity=".45"/><path d="M${x + 2} ${y + 3}h${w - 3}l1.5 ${h}q-${w * 0.3} -2 -${w * 0.5} -2t-${w * 0.5} 2z" fill="#04161a" opacity=".38"/>
<path d="M${x + r} ${y + 1.6}h${w - 2 * r}v${h}h-${w - 2 * r}z" fill="#c9bda3"/><path d="M${x} ${y + r}q0 -${r} ${r} -${r}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - c - r}q-${c * 0.35} ${c * 0.7} -${c} ${c}h-${w - c - r}q-${r} 0 -${r} -${r}z" fill="url(#${id}p)"/><path d="M${x + 0.6} ${y + h - 3}V${y + 2}q0 -1.4 1.4 -1.4h${w - 4}" fill="none" stroke="#fff" stroke-width="1.2"/><path d="${curl}" fill="#fffaf0"/><path d="${curl}" fill="url(#${id}c)"/>`;
}
const magnet = (id: string, x: number, y: number, r: number): string => `<ellipse cx="${x + r * 0.3}" cy="${y + r * 0.55}" rx="${r * 1.02}" ry="${r * 0.9}" fill="#1c1530" opacity=".34"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id}m)"/><ellipse cx="${x - r * 0.3}" cy="${y - r * 0.42}" rx="${r * 0.34}" ry="${r * 0.2}" fill="#fff" opacity=".85" transform="rotate(-32 ${x - r * 0.3} ${y - r * 0.42})"/><path d="M${x - r * 0.5} ${y + r * 0.66}a${r * 0.84} ${r * 0.84} 0 0 0 ${r * 1.05} -.4" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="${f1(r * 0.12)}" stroke-linecap="round"/>`;

/** What is in a square: a star, a star to come, a dash for a day the job is not
 * of, how many of them are done, or nothing. */
export type Cell = "star" | "open" | "waits" | "none" | "empty" | readonly [done: number, all: number];
export interface StarRow { name: string; icon: string; color?: string | undefined; waits: boolean; cells: readonly Cell[] }

/** The rows of a chart, its days with today last. */
export function starRows(now: Chores, columns: number, most: number): StarRow[] {
  const days = Array.from({ length: columns }, (_, i) => dayAfter(now.today, i - columns + 1)), child = now.child;
  if (now.isAll) return shownChildren(now.children, most).map((one) => ({ name: one.name, icon: "", color: one.color, waits: false, cells: days.map((day): Cell => {
    const own = now.jobs.filter((job) => job.kid === one.id && isOn(job, day)), done = own.filter((job) => now.mark(job.id, day) === "done").length;
    return own.length === 0 ? "none" : done === own.length ? "star" : day === now.today ? [done, own.length] : "empty";
  }) }));
  if (child === undefined) return [];
  // Today's first, then those of another day that shows.
  const others = now.jobs.filter((job) => job.kid === child.id && !child.rows.some((row) => row.id === job.id) && days.some((day) => isOn(job, day)));
  return [...child.rows, ...others].slice(0, most).map((job) => ({ name: job.name, icon: job.icon, waits: now.mark(job.id, now.today) === "waiting" && isOn(job, now.today), cells: days.map((day): Cell => {
    if (job.since !== undefined && day < job.since) return "empty";
    if (!isOn(job, day)) return "none";
    const mark = now.mark(job.id, day);
    return mark === "done" ? "star" : mark === "waiting" ? "waits" : day === now.today ? "open" : "empty";
  }) }));
}

export const starchart: LiveStill = grown(361, 316, (t) => {
  askHand();
  const b: LiveBox = t.box, w = b.watch, small = isNarrow(b), now = choresOf(t), all = now.isAll, id = artId("stars");
  const q = w ? { x: small ? 7 : 9, y: small ? 9 : 10, w: b.w - (small ? 14 : 18), h: b.h - (small ? 17 : 19) } : { x: small ? 12 : 17, y: small ? 13 : 17, w: b.w - (small ? 24 : 34), h: b.h - (small ? 25 : 33) };
  const head = w ? (small ? 22 : 29) : small ? 37 : 49, dayHigh = w ? (small ? 0 : 16) : small ? 20 : 24, edge = w ? (small ? 6 : 9) : small ? 9 : 14;
  const names = small ? (all ? (w ? 34 : 56) : w ? 19 : 30) : w ? (all ? 56 : 86) : all ? 84 : 128, columns = small ? (w || all ? 3 : 4) : (w && !all) || (!w && b.w < 300) ? 5 : 7;
  const most = Math.max(1, Math.floor((q.h - head - dayHigh - (w ? 4 : 8)) / (small ? (w ? 15 : 24) : w ? 26 : 31)));
  const rows = now.missing === undefined ? starRows(now, columns, most) : [], n = rows.length > 0 ? rows.length : small ? (w ? 3 : 4) : 5;
  // On a high tile the paper ends where its rows do, in the middle of the door.
  if (!w && b.h > 350) {
    const own = head + dayHigh + 10 + n * Math.max(34, ((q.w - edge - names - 10) / columns) * 2.5);
    if (own < q.h) { q.y += (q.h - own) / 2; q.h = own; }
  }
  const right = q.x + q.w, low = q.y + q.h;
  const left = q.x + edge + names, wide = q.w - edge - names - (w ? 6 : 10), col = wide / columns, top = q.y + head + dayHigh, high = (low - (w ? 6 : 10) - top) / n, R = Math.min(col * 0.4, high * 0.36, w ? 11 : 18);
  const color = all || now.child === undefined ? "#e5493a" : now.child.color, dark = onPaper(color), magnetAt = { x: q.x + q.w * (small ? 0.8 : 0.5), y: q.y + (w ? 4 : 7), r: w ? (small ? 6 : 7.5) : small ? 10 : 12 };
  const put = (words: string, x: number, y: number, size: number, fill = INK, anchor = "start", opacity = 1) => `<text x="${f1(x)}" y="${f1(y)}" font-size="${f1(size * HAND_SHARE)}" fill="${fill}" text-anchor="${anchor}" opacity="${opacity}">${esc(words)}</text>`;
  /** Words in the hand, smaller where they are longer than `room`, and cut before they are too small to read. */
  const write = (words: string, x: number, y: number, size: number, room: number, fill = INK, anchor = "start", opacity = 1, least = 0.74) => {
    const own = handFit(words, size, room, 1, least);
    return put(own.lines[0]!, x, y, own.size, fill, anchor, opacity);
  };
  const line = (d: string, more: string) => `<path d="${d}" fill="none" stroke-linecap="round" ${more}/>`;
  let g = "";
  // Today in crayon.
  const today = left + col * (columns - 1);
  if (rows.length > 0) for (let i = 0; i < Math.ceil((low - top) / (w ? 4 : 6)); i++) {
    const y = top - dayHigh + 3 + i * (w ? 4.6 : 6.6);
    if (y > low - (w ? 7 : 13)) break;
    g += line(handLine(today + 2, y + 3, today + col - 1, y - 2, i * 7 + 3, 1), `stroke="${color}" stroke-width="${w ? 2.6 : 4}" opacity=".15"`);
  }
  const pen = `stroke="${PEN}" stroke-width="${w ? 0.9 : 1.3}" opacity="${rows.length > 0 ? 0.62 : 0.2}"`;
  for (let i = 0; i <= n; i++) g += line(handLine(q.x + edge - 3, top + high * i, left + wide + 2, top + high * i + (noise(i) - 0.5) * 1.5, i * 11, 0.9), pen);
  for (let i = 0; i <= columns; i++) g += line(handLine(left + col * i, top - (dayHigh > 0 ? dayHigh - 4 : 0), left + col * i + (noise(i + 9) - 0.5) * 1.5, top + high * n + 1.5, i * 13 + 50, 0.9), pen);
  if (dayHigh > 0 && now.missing === undefined) for (let i = 0; i < columns; i++) g += write([...dayName(dayAfter(now.today, i - columns + 1), false)][0]!.toUpperCase(), left + col * (i + 0.5), top - (w ? 4 : 6), w ? 12 : 15, col, i === columns - 1 ? dark : GRAY, "middle");
  // The name on top, and how long it goes well.
  const child = now.child, title = now.missing !== undefined || child === undefined ? "" : all ? "Our stars" : small || (!w && q.w < 280) ? child.name : `${child.name}'s stars`, size = w ? (small ? 15 : 18) : small ? 23 : 29;
  if (title !== "") {
    const room = magnetAt.x - magnetAt.r - (w ? 2 : 4) - q.x - edge;
    g += write(title, q.x + edge, q.y + head - (w ? (small ? 6 : 9) : small ? 10 : 14), size, room, dark, "start", 1, 0.66) + line(handLine(q.x + edge, q.y + head - (w ? 4 : small ? 4 : 7), q.x + edge + Math.min(room, handWidth(title, size)), q.y + head - (w ? 5 : small ? 6 : 9), 77, 1), `stroke="${dark}" stroke-width="${w ? 1.5 : 2.2}" opacity=".7"`);
    if (!all && !small && child!.streak > 0) g += write(`${child!.streak} ${child!.streak === 1 ? "day" : "days"}${w ? "" : " in a row"}`, right - edge, q.y + head - (w ? 9 : 15), w ? 12 : 15, right - edge - magnetAt.x - magnetAt.r - 4, INK, "end", 0.8);
  }
  const seed = [...(child?.name ?? "")].length * 3, signs: TemplateResult[] = [];
  rows.forEach((row, i) => {
    const y = top + high * (i + 0.5), x = q.x + edge;
    if (all) g += write(row.name, x, y + (w ? 4 : 6), small ? (w ? 11 : 15) : w ? 14 : 19, names - 5, onPaper(row.color ?? INK), "start", 1, small ? 0.85 : 0.72);
    else if (small) { const z = w ? 12 : 17; signs.push(html`<div class="sg" style=${`left:${f1(x + (names - z) / 2 - 2)}px;top:${f1(y - z / 2)}px`}>${t.symbol(row.icon, z)}</div>`); }
    else {
      const own = handFit(row.name, w ? 12.5 : 16, names - 5, row.waits ? 1 : 2, w ? 0.86 : 0.8);
      g += own.lines.map((words, at) => put(words, x, y + (own.lines.length > 1 ? own.size * (at * 1.02 - 0.2) : (w ? 4 : 5) - (row.waits ? (w ? 6 : 8) : 0)), own.size)).join("") + (row.waits ? write(w ? "A parent looks" : "Waiting for a look", x, y + (w ? 9 : 12), w ? 11 : 13, names - 5, "#96690f") : "");
    }
    row.cells.forEach((cell, d) => {
      const own = i * 17 + d * 5 + (all ? [...row.name].length * 3 : seed), c = left + col * (d + 0.5), turn = (noise(own) - 0.5) * 46, isToday = d === columns - 1;
      if (cell === "star") g += star(c + (noise(own + 2) - 0.5) * col * 0.1, y + (noise(own + 3) - 0.5) * high * 0.1, isToday ? R * 1.06 : R, isToday ? turn * 0.5 : turn);
      else if (cell === "open") g += penStar(c, y, R * 0.92, own, PEN, 'fill="none" opacity=".42"');
      else if (cell === "waits") g += penStar(c, y, R * 0.98, own, "#c98a14", 'fill="#ffd97a" fill-opacity=".45" stroke-dasharray="3.2 2.6"');
      else if (cell === "none") g += line(handLine(c - col * 0.13, y, c + col * 0.13, y - 1, own, 0.6), `stroke="${PEN}" stroke-width="${w ? 1 : 1.5}" opacity=".45"`);
      else if (cell !== "empty") g += write(`${cell[0]}/${cell[1]}`, c, y + (w ? 4 : 5), w ? 11.5 : 14, col - 3, INK, "middle", 0.75, 0.5);
    });
  });
  // What stands on a paper with no rows.
  if (rows.length === 0 && now.missing !== "waiting") {
    const [first, more] = now.missing === undefined ? ["No jobs yet", now.isParent ? "Add the first" : "A parent adds them"] : missingOf(now.missing), second = now.missing === "nobody" ? "Add the first" : more, y = top + (high * n) / 2, isAdd = second === "Add the first", room = q.w - edge * 2 - (w ? 4 : 12);
    // How to mend it only where it can be read.
    const tail = handFit(second, w ? 13 : 20, room, 2, w ? 0.85 : 0.75);
    g += write(first, q.x + q.w / 2, y - (w ? 4 : 8), w ? 12 : 15, room, GRAY, "middle") + (second === "" || tail.lines.at(-1)!.endsWith("…") ? "" : tail.lines.map((words, at) => put(words, q.x + q.w / 2, y + (w ? 11 : 15) + at * tail.size * 1.15, tail.size, isAdd ? dark : GRAY, "middle")).join(""));
  }
  const [light, door, mirror] = DOORS[String(t.option("fridge") ?? "green")] ?? DOORS.green!;
  const white = (share: number) => `rgba(255,255,255,${f2(mirror * share)})`;
  const fridge = `background:linear-gradient(112deg,transparent 54%,${white(1)} 54.5% 63%,transparent 63.5% 66%,${white(0.6)} 66.5% 69%,transparent 69.5%),radial-gradient(90% 70% at 18% -6%,${light[0]} 0,${light[1]} 34%,transparent 72%),linear-gradient(150deg,${door[0]},${door[1]} 60%,${door[2]})`;
  return { vars: `--k:${color};--c:var(--k)`, body: html`<div class="fr" style=${fridge}></div>${art(`<svg class="art" viewBox="0 0 ${f1(b.w)} ${f1(b.h)}">${paper(id, q.x, q.y, q.w, q.h, w, color)}${g}${magnet(id, magnetAt.x, magnetAt.y, magnetAt.r)}</svg>`)}${signs}` };
});

export const CHORE_STYLES = `
.av{position:relative;flex:none}.av>svg{position:absolute;inset:0}.av i{position:absolute;right:-7%;bottom:-7%;width:40%;height:40%;border-radius:50%;background:#ffbf55;color:#3a2503;display:grid;place-items:center;box-shadow:0 0 0 2.5px #2a2a33}.av b{position:absolute;border-radius:50%;display:grid;place-items:center;font-weight:600;background:linear-gradient(160deg,color-mix(in srgb,var(--k) 82%,#fff),color-mix(in srgb,var(--k) 78%,#000));color:#fff;box-shadow:inset 0 1px 0 #ffffff60;text-shadow:0 1px 2px #0004}
.tk{border-radius:50%;flex:none;display:grid;place-items:center;box-shadow:inset 0 0 0 2px #ffffff5c}.tk path{fill:none;stroke:#fff;stroke-width:3.2;stroke-linecap:round;stroke-linejoin:round}.tk.done{background:var(--k);box-shadow:inset 0 1px 0 #ffffff50,0 2px 6px #0005}.tk.waiting{color:#ffc86a;background:#ffbf5520;box-shadow:inset 0 0 0 2px #ffbf55c0}.tk.waiting path{fill:currentColor;stroke:none}
.st{display:flex;gap:12px;flex:none}.st span{display:flex;align-items:center;gap:4px;font-size:14.5px;font-weight:600}.wx .st{gap:7px}.wx .st span{font-size:13px;gap:2px}
.k-chores{background:radial-gradient(130% 100% at 0 0,color-mix(in srgb,var(--k) 24%,transparent),transparent 62%),linear-gradient(155deg,#ffffff24,#ffffff11)}.wx .k-chores{background:radial-gradient(130% 100% at 0 0,color-mix(in srgb,var(--k) 28%,transparent),transparent 62%),linear-gradient(155deg,#33343a,#202125)}
.k-chores .am{color:#ffc86a}.k-chores .two{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.15}.k-chores .lo{position:absolute;inset:0;display:flex;align-items:center;gap:12px;padding:0 13px}.wx .k-chores .lo{gap:8px;padding:0 9px}
.k-chores .add{display:flex;align-items:center;justify-content:center;gap:6px;border-radius:99px;background:#ffffff20;font-weight:600}
.k-chores .rs{position:absolute;left:0;right:0;bottom:6px}.wx .k-chores .rs{bottom:4px}.k-chores .jb{display:flex;align-items:center;gap:12px;padding:0 14px 0 20px;position:relative}.k-chores .jb+.jb:before{content:"";position:absolute;left:54px;right:14px;top:0;height:1px;background:#ffffff14}.k-chores .jb>.ic{color:color-mix(in srgb,var(--k) 55%,#fff)}.k-chores .jb u{text-decoration:none;display:flex;gap:4px;align-items:center;font-size:12.5px;font-weight:600;color:#ffffffb8}.k-chores .jb.done .nm,.k-chores .jb.done>.ic,.k-chores .jb.done u{opacity:.46}.k-chores .jb .am{line-height:1.1}
.k-chores .nr .jb{padding:0 10px 0 14px;gap:7px}.k-chores .nr .jb+.jb:before{left:14px}.wx .k-chores .jb{padding:0 9px 0 12px;gap:7px}.wx .k-chores .jb+.jb:before{left:12px;right:9px}
.k-chores .co{position:absolute;inset:0;display:flex}.k-chores .co>div{flex:1;min-width:0;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 4px}.k-chores .co>div+div:before{content:"";position:absolute;left:0;top:16px;bottom:16px;width:1px;background:#ffffff1a}.k-chores .co .un{display:flex;flex-direction:column;align-items:center;max-width:100%}.k-chores .co .big{margin-top:9px;height:44px;line-height:44px}.k-chores .co .dn{height:44px;margin-top:9px;display:grid;place-items:center}.k-chores .co .dn>.ic{opacity:.4}.k-chores .co .nm{margin-top:6px}.wx .k-chores .co .big{font-size:30px;margin-top:4px;height:33px;line-height:33px}.wx .k-chores .co .dn{height:33px;margin-top:4px}.wx .k-chores .co .nm{margin-top:3px}.k-chores .co.ti .big,.k-chores .co.ti .dn{margin-top:4px}.k-chores .co.fl .nm{margin-top:4px}
.k-starchart .fr{position:absolute;inset:0}.k-starchart text{font-family:${HAND};font-weight:400}.k-starchart .sg{position:absolute;color:${INK};opacity:.78}
`;
