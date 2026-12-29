// The still of a game in the teams' own colors (53A). The app's is
// LiveGameScore.swift.

import { type TemplateResult, html, nothing } from "lit";
import { firstFit, sizeFor } from "../fit.js";
import { type LiveBox, type LiveDraw, type LiveStill, artId, asStrip, clamp, grown } from "../kit.js";
import { isTall, tallGame } from "../tall.js";
import { type Game, type Team, gameIn, mix } from "./play-game.js";
import { type Stop, drawing, f1, lg, lh, raw } from "./play-kit.js";

const PALE = "#ffffff59";
const line = (team: Team | undefined): string => team?.stripe ?? PALE;

const ball = (k: number) => html`<svg class="bm" width=${f1(15 * k)} height=${f1(12 * k)} viewBox="-7.5 -6 15 12"><g transform="rotate(-28)"><path d="M-6.500 0Q-3 -4.300 0 -4.300T6.500 0Q3 4.300 0 4.300T-6.500 0z" fill="#fff"/><path d="M-2.400 0h4.800M-1.200 -1.300v2.600M1.200 -1.300v2.600" stroke="#0009" stroke-width=".9"/></g></svg>`;
const won = (k: number) => html`<svg class="bm" width=${f1(9 * k)} height=${f1(10 * k)} viewBox="-4.5 -5 9 10"><path d="M4 -4.500L-3.500 0L4 4.500z" fill="#fff"/></svg>`;

/** Two halves that lean, and the seam in both second colors. */
function halves(b: LiveBox, g: Game, id: string, gap: number | undefined): string {
  const { w: W, h: H } = b;
  const lean = H * 0.2;
  const [l, r] = [W / 2 + lean / 2, W / 2 - lean / 2];
  const [A, B] = [g.left, g.right!];
  const [L, R] = [`M0 0H${f1(l)}L${f1(r)} ${f1(H)}H0z`, `M${f1(W)} 0H${f1(l)}L${f1(r)} ${f1(H)}H${f1(W)}z`];
  const light: Stop[] = [[0, "#fff", 0.2], [0.34, "#fff", 0], [0.62, "#000", 0], [1, "#000", 0.34]];
  const lost = A.lost ? L : B.lost ? R : "";
  return `<defs>${lh(`${id}a`, [0, mix(A.ground, "#ffffff", 0.1)], [0.5, A.ground], [1, mix(A.ground, "#05070a", 0.5)])}${lh(`${id}b`, [0, mix(B.ground, "#05070a", 0.5)], [0.5, B.ground], [1, mix(B.ground, "#ffffff", 0.1)])}${lg(`${id}t`, ...light)}<clipPath id="${id}m"><rect width="${f1(W)}" height="${f1(gap ?? 0)}"/></clipPath></defs>
<path d="${L}" fill="url(#${id}a)"/><path d="${R}" fill="url(#${id}b)"/>${lost === "" ? "" : `<path d="${lost}" fill="#0c0e13" opacity=".56"/>`}<rect width="${f1(W)}" height="${f1(H)}" fill="url(#${id}t)"/>${gap === undefined ? "" : `<g clip-path="url(#${id}m)" stroke-width="${b.watch ? 2 : 2.6}"><path d="M${f1(l - 3.4)} -2L${f1(r - 3.4)} ${f1(H + 2)}" stroke="${line(A)}" opacity="${A.lost ? 0.35 : 0.95}"/><path d="M${f1(l + 3.4)} -2L${f1(r + 3.4)} ${f1(H + 2)}" stroke="${line(B)}" opacity="${B.lost ? 0.35 : 0.95}"/></g>`}`;
}

/** One piece for each part of the game. */
function pieces(g: Game, x: number, y: number, w: number, h: number): string {
  const n = g.pieces.length;
  if (n === 0) return "";
  const gap = n > 5 ? 2 : 4;
  const u = (w - gap * (n - 1)) / n;
  return g.pieces.map((k, i) => `<rect x="${f1(x + i * (u + gap))}" y="${f1(y)}" width="${f1(u)}" height="${h}" rx="${h / 2}" fill="#fff" opacity=".3"/>${k > 0 ? `<rect x="${f1(x + i * (u + gap))}" y="${f1(y)}" width="${f1(Math.max(h, u * k))}" height="${h}" rx="${h / 2}" fill="#fff"/>` : ""}`).join("");
}

const edges = (b: LiveBox, g: Game): string => {
  const e = b.watch ? 6 : 8;
  return `<path d="M0 0V${f1(b.h)}" stroke="${line(g.left)}" stroke-width="${e}"/>${g.match ? `<path d="M${f1(b.w)} 0V${f1(b.h)}" stroke="${line(g.right)}" stroke-width="${e}"/>` : ""}`;
};

/** "21 h 49 min" with small units. */
const untilWords = (words: string) => (/^\d/.test(words) ? words.split(" ").map((one, i) => (/^\d/.test(one) ? html`${i > 0 ? " " : ""}${one}` : html` <small>${one}</small>`)) : words);

const gamescoreIn: LiveStill = (t: LiveDraw) => {
  const b = t.box;
  const { watch: w, w: W, h: H } = b;
  const g = gameIn(t);
  const id = artId("gs");
  const P = w ? 10 : W < 125 && H > 84 ? 13 : 16;
  const pre = g.phase === "before";
  const live = g.phase === "live";
  const [A, B] = [g.left, g.right];
  const nm = w ? 13 : 14.5;
  const sub = w ? 11.5 : 12.5;
  const count = t.sample ? 1 : Math.min(4, 1 + t.role("teams").length);
  const vars = `--c:${A.colors[0] ?? "#5b6478"}`;
  const cls = g.phase === "silent" ? "gone" : "lk";
  const one = A.colors.length > 0 || g.hasGame;
  const ground = `<defs><linearGradient id="${id}a" x2="1" y2="1"><stop offset="0" stop-color="${mix(A.ground, "#ffffff", 0.1)}"/><stop offset="1" stop-color="${mix(A.ground, "#05070a", 0.55)}"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#${id}a)"/>`;
  const dots = (bottom: number) => (count > 1 ? html`<div class="dots" style=${`right:${P}px;bottom:${bottom}px`}>${Array.from({ length: count }, (_, i) => html`<i class=${i === 0 ? "o" : ""}></i>`)}</div>` : nothing);

  if (!g.hasGame || B === undefined) {
    return {
      cls, vars, body: html`${one ? drawing(b, raw(ground + edges(b, { ...g, match: false }))) : nothing}<div class="pad" style=${b.low ? "justify-content:center" : ""}><div class="end" style=${b.low ? "margin:0" : ""}>
        <div class="${H > 260 && !w ? "val" : "nm"} ink">${firstFit(W - 2 * P, H > 260 && !w ? 26 : nm, A.name, A.short)}</div><div class="sub ink">${firstFit(W - 2 * P, sub, g.big, g.whole)}</div></div></div>${b.low ? nothing : dots(w ? 9 : 15)}`,
    };
  }

  if (g.match && isTall(b)) {
    const of = (one: Team) => ({ name: one.name, short: one.short, score: one.score, note: [one.home === undefined ? "" : one.home ? "Home" : "Away", one.record ?? ""].filter((said) => said !== "").join(", "), ground: one.ground, lost: one.lost, ball: one.ball });
    return { cls, vars, body: tallGame(t, { before: pre, long: g.long, big: g.big, line: g.line, teams: [of(A), of(B)] }, ball(w ? 0.95 : 1.25), count) };
  }

  const strip = b.low && W >= (w ? 120 : 200);
  if (g.people) {
    const names = [A, B];
    const when = live ? g.big : [g.whole, pre ? g.line : ""].filter((s) => s !== "").join(", ");
    const large = !strip && W >= (w ? 150 : 280) && H >= (w ? 88 : 146);
    // A high tile has room for larger names.
    const high = large && !w && H > 260;
    const art = drawing(b, raw(ground + edges(b, { ...g, match: false })));
    if (strip) return { cls, vars, body: html`${art}<div class="pad r"><div class="nm ink sp">${firstFit(W * 0.6, nm, names.map((n) => n.name).join(", "), names.map((n) => n.short).join(", "))}</div><div class="sub ink">${when}</div></div>` };
    return {
      cls, vars, body: html`${art}<div class="pad">${large && g.event !== undefined ? html`<div class="sub ink" style="margin-bottom:6px">${g.event}</div>` : nothing}
        ${names.map((n) => html`<div class="row" style=${`height:${large ? (w ? 24 : clamp((H - 90) / names.length, 32, 64)) : w ? 20 : 25}px`}><div class="${high ? "val" : "nm"} ink sp">${firstFit(W * 0.62, high ? 26 : nm, n.name, n.short)}</div>${pre || n.score === undefined ? nothing : html`<div class="${large ? "val" : "nm"} ink">${n.score}</div>`}</div>`)}
        <div class="row end"><div class="sub ink sp" style="color:#fff">${when}</div>${large && !pre && g.venue !== undefined ? html`<div class="sub ink">${g.venue}</div>` : nothing}</div></div>`,
    };
  }

  /** A mark after the name: who has the ball, who won. */
  const mark = (team: Team, z: number) => (team.ball ? ball(z) : g.phase === "over" && team.won === true && !strip ? won(z) : nothing);
  const score = (team: Team, right: boolean, css: string, z: number, k = 0.76) =>
    (pre ? nothing : html`<div class="sc ${right ? "r" : ""} ${team.lost ? "no" : ""}" style=${`font-size:${f1(g.long ? Math.min(z * k, sizeFor(team.score ?? "", W * 0.3, z)) : z)}px;${css}`}>${team.score ?? ""}</div>`);
  const label = (team: Team, right: boolean, words: string, z: number) => html`${right ? mark(team, z) : nothing}${words}${right ? nothing : mark(team, z)}`;
  const lost = (team: Team): string => (team.lost ? "no2" : "");

  if (strip) {
    const z = w ? 25 : 34;
    const up = live ? 3 : 0;
    const beside = (team: Team) => (pre ? P : P + (g.long ? 0.76 : 1) * Math.max(1, team.score?.length ?? 0) * z * 0.62 + 9);
    const side = (team: Team, right: boolean) => html`<div class="ab nm ink ${right ? "rt" : ""} ${lost(team)}" style=${`${right ? "right" : "left"}:${f1(beside(team))}px;top:${f1(H / 2 - (w ? 8 : 9) - up)}px`}>${label(team, right, pre && !w ? firstFit(W * 0.26, nm, team.name, team.short) : team.short, w ? 0.85 : 1)}</div>`;
    const top = `top:${f1((H - z) / 2 - up)}px`;
    return {
      cls, vars, body: html`${drawing(b, raw(halves(b, g, id, undefined) + edges(b, g) + (live ? pieces(g, P, H - (w ? 6 : 7), W - 2 * P, w ? 2 : 2.5) : "")))}
        ${score(A, false, `left:${P}px;${top}`, z)}${score(B, true, `right:${P}px;${top}`, z)}${side(A, false)}${side(B, true)}
        <div class="mid" style=${`left:0;right:0;top:${f1(H / 2 - ((w ? g.lineShort : g.line) === "" ? 9 : w ? 15 : 17) - up)}px`}><div class="nm ink">${g.big}</div><div class="sub ink">${w ? g.lineShort : g.line}</div></div>`,
    };
  }

  if (W < (w ? 120 : 150)) {
    const ft = H < (w ? 70 : 84) ? 0 : w ? 21 : 27;
    const h = (H - ft) / 2;
    const z = Math.min(h * 0.82, w ? 27 : W < 125 ? 30 : 38);
    const row = (team: Team, right: boolean, y: number) => html`<div class="ab nm ink ${lost(team)}" style=${`left:${P}px;top:${f1(y + h / 2 - (w ? 8 : 9))}px`}>${label(team, false, pre ? firstFit(W - 2 * P, nm, team.name, team.short) : team.short, 0.8)}</div>${score(team, right, `right:${P}px;top:${f1(y + (h - (g.long ? z * 0.62 : z)) / 2)}px`, z, 0.62)}`;
    const back = (team: Team, y: number, k: string) => `<rect y="${f1(y)}" width="${f1(W)}" height="${f1(h + 0.5)}" fill="url(#${id}${k})"/>${team.lost ? `<rect y="${f1(y)}" width="${f1(W)}" height="${f1(h + 0.5)}" fill="#0c0e13" opacity=".56"/>` : ""}`;
    const paint = (team: Team, k: string) => lh(`${id}${k}`, [0, mix(team.ground, "#ffffff", 0.08)], [1, mix(team.ground, "#05070a", 0.4)]);
    return {
      cls, vars, body: html`${drawing(b, raw(`<defs>${paint(A, "a")}${paint(B, "b")}${lg(`${id}t`, [0, "#fff", 0.18], [0.3, "#fff", 0])}</defs>${back(A, 0, "a")}${back(B, h, "b")}<rect width="${f1(W)}" height="${f1(H)}" fill="url(#${id}t)"/><path d="M0 0V${f1(h)}" stroke="${line(A)}" stroke-width="6"/><path d="M0 ${f1(h)}V${f1(2 * h)}" stroke="${line(B)}" stroke-width="6"/>${ft > 0 ? `<rect y="${f1(2 * h)}" width="${f1(W)}" height="${ft + 1}" fill="#0d1015"/>` : ""}${live ? pieces(g, 0, 2 * h - 1, W, 2) : ""}`))}
        ${row(A, false, 0)}${row(B, true, h)}${ft > 0 ? html`<div class="mid sub" style=${`left:0;right:0;bottom:${w ? 4 : 6}px`}>${firstFit(W - 2 * P, sub, g.whole, g.big)}</div>` : nothing}`,
    };
  }

  const sm = H < (w ? 88 : 146) || W < (w ? 150 : 280);
  // On a high tile the score is larger, and stands in the middle of it.
  const z = w ? (sm ? 38 : 50) : sm ? 54 : clamp(72 + (H - 250) * 0.3, 72, 112);
  const top = w ? 8 : sm ? 11 : 13;
  const foot = w ? (H > 100 ? 30 : 12) : sm ? 0 : 36;
  const note = (team: Team): string => [team.home === undefined ? "" : team.home ? "Home" : "Away", team.record ?? ""].filter((one) => one !== "").join(", ");
  const name = (team: Team, right: boolean): TemplateResult => html`<div class="ab nm ink ${right ? "rt" : ""} ${lost(team)}" style=${`${right ? "right" : "left"}:${P}px;top:${top}px;${right ? "text-align:right" : ""}`}>${label(team, right, firstFit(W * 0.44 - P - 18, nm, team.name, team.short), w ? 0.85 : 1)}${sm || w || note(team) === "" ? nothing : html`<div class="sub ink rc">${note(team)}</div>`}</div>`;
  if (pre) {
    return {
      cls, vars, body: html`${drawing(b, raw(halves(b, g, id, sm ? H * 0.36 : H * 0.34)))}${name(A, false)}${name(B, true)}
        <div class="mid" style=${`left:0;right:0;${sm ? `bottom:${w ? 9 : 14}px` : `top:${f1(H * (w ? 0.31 : 0.42))}px`}`}><div class="${sm || !/^\d/.test(g.big) ? "val" : "big"} ink">${untilWords(g.big)}</div><div class="sub ink" style=${`margin-top:${w ? 2 : 4}px`}>${firstFit(W - 2 * P, sub, g.line, g.lineShort)}</div></div>${sm ? nothing : dots(w ? 9 : 15)}`,
    };
  }
  const sy = sm ? top + (w ? 17 : 24) : top + (w ? 18 : 33) + (w ? 0 : Math.max(0, Math.min((H - 250) * 0.7, (H - 33 - top - foot - z) / 2 - 16)));
  const mt = sy + z * 0.5;
  const ly = H - (sm ? (w ? 8 : 10) : foot);
  const under = w ? g.lineShort : g.line;
  const middle = sizeFor(g.big, W * 0.4, w ? 13 : 25, 9);
  return {
    cls, vars, body: html`${drawing(b, raw(`${halves(b, g, id, sm ? H - (w ? 34 : 38) : mt - (w ? 21 : 25))}${!sm && foot > 20 && g.foot !== "" ? `<rect y="${f1(ly)}" width="${f1(W)}" height="${f1(H - ly)}" fill="#0b0e13" opacity=".52"/>` : ""}${live ? pieces(g, sm ? P : 0, sm ? ly : ly - 1.5, sm ? W - 2 * P : W, sm ? (w ? 2 : 2.5) : 3) : ""}`))}
      ${name(A, false)}${name(B, true)}${score(A, false, `left:${P - (sm ? 1 : 3)}px;top:${f1(sy + (g.long ? z * 0.12 : 0))}px`, z, sm ? 0.62 : 0.76)}${score(B, true, `right:${P}px;top:${f1(sy + (g.long ? z * 0.12 : 0))}px`, z, sm ? 0.62 : 0.76)}
      ${sm ? html`<div class="mid sub ink" style=${`left:0;right:0;bottom:${live ? (w ? 12 : 17) : w ? 8 : 13}px;font-weight:600;color:#fff`}>${g.whole}</div>`
        : html`<div class="mid" style=${`left:${f1(W * 0.3)}px;right:${f1(W * 0.3)}px;top:${f1(mt - (under === "" ? 11 : w ? 17 : 20))}px`}><div class="${w ? "nm" : "val"} ink" style=${`font-size:${middle}px`}>${g.big}</div><div class="sub ink">${under}</div></div>`}
      ${foot > 20 && g.foot !== "" ? html`<div class="sub" style=${`position:absolute;left:${P}px;right:${count > 1 ? P + 54 : P}px;bottom:${w ? 8 : 10}px`}>${g.foot}</div>` : nothing}${foot > 20 ? dots(w ? 12 : 15) : nothing}`,
  };
};

/** On an iPad it is the tile the mock drew, larger. */
export const gamescore: LiveStill = grown(361, 185, (t) => gamescoreIn(asStrip(t)));

export const SCORE_STYLES = `
.k-gamescore .sc{position:absolute;font-weight:700;letter-spacing:-.045em;line-height:1;white-space:nowrap;text-shadow:0 2px 10px #0005}
.k-gamescore .sc.r{text-align:right}.k-gamescore .sc.no,.k-gamescore .no2{opacity:.62}
.k-gamescore .ab{position:absolute}.k-gamescore .bm{display:inline-block;vertical-align:-1px;margin:0 0 0 6px}.k-gamescore .ab.rt .bm{margin:0 6px 0 0}
.k-gamescore .rc{font-feature-settings:"tnum" 0}.k-gamescore .mid{position:absolute;text-align:center}.k-gamescore.lk .sub{color:#ffffffd6}
.k-gamescore .dots{position:absolute;display:flex;gap:5px}.k-gamescore .dots i{width:6px;height:6px;border-radius:3px;background:#ffffff66}.k-gamescore .dots i.o{width:14px;background:#fff}
.k-gamescore .pad.r{flex-direction:row;align-items:center;gap:10px}`;
