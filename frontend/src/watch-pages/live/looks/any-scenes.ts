// The stills of what starts one of several scenes: a hand of cards and a die
// (20E, N).

import { html, nothing } from "lit";
import type { LiveEntity } from "../../live-tiles.js";
import { tileKind } from "../../model.js";
import { choiceWords } from "../climate.js";
import { type LiveDraw, type LiveStill, artId } from "../kit.js";
import { isOffline, line, partName, widthOf } from "../switch-parts.js";
import { art, listOf } from "../words.js";
import { CARD_ART, cardArtOf, cardColors } from "./any-cards.js";
import { NO_ANSWER, R, changedAt, colorOf, drawing, iconOf, moment, name, nameSize, opensHouse, placeName, ranAt, sampleName, signAt, sub } from "./any-kit.js";

interface Card { name: string; icon: string; gone: boolean }
interface Hand { title: string; cards: Card[]; front: number; run: number; line: string }

/** The scenes of the tile in their order, each once. One that opens the house
 * is there only where a person picked it. */
function scenesOf(t: LiveDraw): LiveEntity[] {
  const own = t.entity;
  const found = t.role("scenes").filter((one) => one.entity_id !== own?.entity_id && (t.picked("scenes") || !opensHouse(t, one)));
  return [...(own === undefined ? [] : [own]), ...found];
}

/** The one that ran last; -1 when none ever did. */
export function lastOf(scenes: readonly LiveEntity[]): number {
  let last = -1;
  scenes.forEach((one, i) => { if ((ranAt(one)?.getTime() ?? 0) > (last < 0 ? 0 : ranAt(scenes[last])!.getTime())) last = i; });
  return last;
}

const MOST = 7;

export function handOf(t: LiveDraw, now = new Date()): Hand {
  if (t.sample) return { title: sampleName(t, "Living Room"), cards: ["Movie", "Dinner", "Reading", "Party", "Night"].map((one) => ({ name: one, icon: "", gone: false })), front: 2, run: 1, line: "Dinner, 7:30 PM" };
  const own = t.entity;
  const title = own === undefined ? placeName(t, "Scenes") : t.name;
  const choice = /^(select|input_select)$/.test(tileKind(own?.entity_id ?? ""));
  if (choice) {
    const all = listOf(own, "options");
    const at = isOffline(own) ? -1 : all.indexOf(own!.state ?? "");
    // The one in use is always among them.
    const places = all.map((_, i) => i).slice(0, MOST);
    if (at >= MOST) places[MOST - 1] = at;
    const run = places.indexOf(at);
    const since = changedAt(own);
    return {
      title, run, front: Math.max(0, run), cards: places.map((i) => ({ name: choiceWords(all[i]!), icon: t.icon === t.face.icon ? "list.bullet" : t.icon, gone: isOffline(own) })),
      line: isOffline(own) ? NO_ANSWER : run < 0 ? "Not chosen" : `${choiceWords(all[at]!)}${since === undefined ? "" : `, ${moment(since, now)}`}`,
    };
  }
  const scenes = scenesOf(t).slice(0, MOST);
  const run = lastOf(scenes);
  const cards = scenes.map((one) => ({ name: one === own ? t.name : partName(t, one), icon: iconOf(one), gone: isOffline(one) }));
  const line = cards.length === 0 ? "" : cards.every((one) => one.gone) ? NO_ANSWER : run < 0 ? "Tap to start" : `${cards[run]!.name}, ${moment(ranAt(scenes[run])!, now)}`;
  return { title, cards, run, front: Math.max(0, run), line };
}

export const cardhand: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = handOf(t);
  const empty = s.cards.length === 0;
  const cards: readonly (Card | undefined)[] = empty ? [undefined] : s.cards;
  const top = w ? 8 : 42;
  const high = Math.min(b.h - top - (w ? 15 : 20), b.w * 0.62);
  const wide = high * 0.714;
  const n = cards.length;
  const step = (b.w / 2 - wide * 0.46 - high * 0.16 - (w ? 5 : 9)) / 1.72;
  const u = artId("card");
  const px = b.w - 28;
  // The time goes first, then the words of the scene, before the name is small.
  const need = widthOf(s.title, nameSize(b)) * 0.85;
  const said = [s.line, s.line.split(", ").slice(0, -1).join(", ")].find((one) => widthOf(one, 12.5) + 10 + need <= px) ?? "";
  return {
    cls: !empty && s.cards.every((one) => one.gone) ? "na" : "",
    body: html`${art(`<svg width="0" height="0" style="position:absolute">${cardColors(u)}</svg>`)}${w ? nothing : html`<div class="pad"><div class="row">${name(t, s.title, px - (said === "" ? 0 : widthOf(said, 12.5) + 10), "flex:1")}${said === "" ? nothing : html`<div class="sub" style="flex:none">${said}</div>`}</div></div>`}
      ${cards.map((one, i) => {
        const d = ((i - s.front + (n >> 1)) % n + n) % n - (n >> 1);
        const a = Math.abs(d);
        if (a > 2) return nothing;
        const picture = one === undefined ? undefined : cardArtOf(one.name);
        const color = colorOf(one?.icon ?? "");
        const back = picture === undefined
          ? html`<div class="bk" style=${one === undefined ? "background:linear-gradient(#34373f,#1c1e23)" : `background:linear-gradient(160deg,color-mix(in srgb,${color} 82%,#fff),color-mix(in srgb,${color} 46%,#000))`}></div>${one === undefined ? nothing : signAt(t, one.icon, wide / 2, high * 0.42, wide * 0.44, "opacity:.94")}`
          : art(`<svg class="pic" viewBox="0 0 100 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${CARD_ART[picture](u)}</svg>`);
        const ran = s.run === i && !empty;
        return html`<div class="cd" style=${`top:${top}px;width:${R(wide)}px;height:${R(high)}px;margin-left:${R(-wide / 2)}px;z-index:${9 - a};transform:translate(${R(d * step * (a > 1 ? 0.86 : 1))}px,${R(-a * (w ? 5 : 8.5))}px) rotate(${d * 5}deg) scale(${(1 - a * 0.09).toFixed(2)})`}>${back}
          ${a === 0 ? html`<div class="cn">${line(one?.name ?? "No scenes yet", wide - 10, { size: w ? 12 : 14.5 })}</div>` : nothing}${ran || (a === 0 && !empty && !one!.gone) ? html`<div class=${`ok${d < 0 ? " l" : ""}`}>${t.symbol(ran ? "checkmark" : "play.fill", ran ? (w ? 9 : 12) : w ? 8 : 10)}</div>` : nothing}${a === 0 && !(one?.gone ?? false) ? nothing : html`<div class="dk" style=${`opacity:${Math.min(0.62, a * 0.26 + (one?.gone ? 0.3 : 0))}`}></div>`}</div>`;
      })}`,
  };
};

// ── a die ────────────────────────────────────────────────────────────────

export const scenedice: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  // A random pick never asks, so what opens the house is never on it.
  const scenes = t.role("scenes").filter((one) => !opensHouse(t, one)).slice(0, 6);
  const few = !t.sample && scenes.length < 2;
  const run = lastOf(scenes);
  const shown = scenes[run] ?? scenes.find((one) => !isOffline(one)) ?? scenes[0];
  const gone = !t.sample && !few && scenes.every(isOffline);
  const icon = t.sample ? "music.note" : few ? "" : iconOf(shown);
  const foot = w ? 24 : 48;
  const q = Math.min(b.w - (w ? 44 : 46), b.h - foot - (w ? 20 : 28)) * 0.86;
  const d = q * 0.2;
  const cx = b.w / 2 - d / 2;
  const cy = (b.h - foot) / 2 + (w ? 5 : 8) + d / 3;
  const x = cx - q / 2;
  const y = cy - q / 2;
  const r = q * 0.2;
  const u = artId("die");
  const markup = `<defs><linearGradient id="${u}F" x2="1" y2="1"><stop stop-color="#ff6f61"/><stop offset=".5" stop-color="#e0342d"/><stop offset="1" stop-color="#b3191b"/></linearGradient><linearGradient id="${u}S" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ff978a"/><stop offset=".5" stop-color="#b41e1f"/><stop offset="1" stop-color="#6d0b10"/></linearGradient></defs><ellipse cx="${R(cx + d / 2)}" cy="${R(cy + q / 2 + 4)}" rx="${R(q * 0.6)}" ry="${w ? 4 : 6}" fill="#000" opacity=".45"/><path d="M${R(x + r)} ${R(y + r)}l${R(d)} ${R(-d)}h${R(q - 2 * r)}v${R(q - 2 * r)}l${R(-d)} ${R(d)}h${R(-(q - 2 * r))}z" fill="url(#${u}S)" stroke="url(#${u}S)" stroke-width="${R(r * 2)}" stroke-linejoin="round"/><rect x="${R(x)}" y="${R(y)}" width="${R(q)}" height="${R(q)}" rx="${R(r)}" fill="url(#${u}F)"/><path d="M${R(x + q - r * 0.3)} ${R(y + r * 0.3)}l${R(d)} ${R(-d)}" stroke="#ffb3aa" stroke-opacity=".75" stroke-width="1.5" stroke-linecap="round"/><rect x="${R(x + 0.8)}" y="${R(y + 0.8)}" width="${R(q - 1.6)}" height="${R(q - 1.6)}" rx="${R(r)}" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.2"/>`;
  const px = b.w - (w ? 12 : 18);
  const words = few ? (w ? html`${sub(t, "Pick scenes", px)}` : html`${line("Pick two to", px, { size: 12.5, cls: "sub" })}${line("six scenes", px, { size: 12.5, cls: "sub" })}`)
    : html`${name(t, t.sample ? "Party" : partName(t, shown!), px)}${w ? nothing : sub(t, gone ? NO_ANSWER : t.sample || run >= 0 ? "Roll again" : "Roll", px)}`;
  return { cls: gone ? "na" : "", body: html`${drawing(b, markup)}${icon === "" ? nothing : signAt(t, icon, cx, cy, q * 0.56)}<div class="pad" style=${`padding-left:${w ? 6 : 9}px;padding-right:${w ? 6 : 9}px`}><div class="end cen">${words}</div></div>` };
};

export const SCENES_STYLES = `
.k-cardhand .cd{position:absolute;left:50%;transform-origin:50% 140%;border-radius:12px;overflow:hidden;box-shadow:0 8px 18px #000a,0 0 0 2.5px #f3efe6}.k-cardhand .cd .pic,.k-cardhand .bk,.k-cardhand .dk{position:absolute;inset:0;width:100%;height:100%;display:block}.k-cardhand .dk{background:#0c0d12}.k-cardhand.na .pic,.k-cardhand.na .bk{filter:saturate(.12) brightness(.72)}
.k-cardhand .cn{position:absolute;left:0;right:0;bottom:0;padding:16px 5px 8px;text-align:center;background:linear-gradient(transparent,#000000b8)}.wx .k-cardhand .cn{padding:12px 5px 5px}
.k-cardhand .ok{position:absolute;right:7px;top:7px;width:24px;height:24px;border-radius:50%;background:#fff;color:#111;display:grid;place-items:center}.k-cardhand .ok.l{left:7px;right:auto}.wx .k-cardhand .ok{width:18px;height:18px;right:4px;top:4px}.wx .k-cardhand .ok.l{left:4px;right:auto}`;
