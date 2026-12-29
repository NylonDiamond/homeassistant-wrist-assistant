// The still of the grill: a ring for each probe, and the end of the ring is its
// target. The app's is `LiveGrill.swift`. What tells how long it still takes is
// only a sensor of the maker: a still reads no history.

import type { LiveEntity } from "../../live-tiles.js";
import { liveMark } from "../../live-tiles.js";
import { minutesOf } from "../art.js";
import { firstFit, sizeFor } from "../fit.js";
import type { LivePlain } from "../dress/plain.js";
import { tallOf } from "../tall-grounds.js";
import { type LiveBox, type LiveDraw, type LiveStill, NO_READING, type TemplateResult, arc, artId, cut, f, given, heatWords, html, isCelsius, isGone, isWide, lg, lh, line, nothing, numberOf, probeHeat, rule, scene, share, timeWords } from "./yard-kit.js";

export interface Probe {
  name: string;
  heat: number | undefined;
  target: number | undefined;
  minutes: number | undefined;
  celsius: boolean;
}
export interface Grill {
  name: string;
  on: boolean;
  pit: number | undefined;
  probes: readonly Probe[];
}

const TAILS = ["temperature", "temp", "target", "setpoint", "set point", "goal", "done at", "time remaining", "remaining", "time left", "internal"];
/** Without the name of its device in front and what every probe is called. */
export function probeName(name: string, device: string | undefined): string {
  const said = cut(name, TAILS),
    front = `${device ?? ""} `.toLowerCase();
  const rest = front.length > 1 && said.length > front.length && said.toLowerCase().startsWith(front) ? said.slice(front.length) : said;
  return rest.charAt(0).toUpperCase() + rest.slice(1);
}

/** The one that belongs to a probe: it has the same name, else the same number,
 * else the same place in a list that is as long. */
export function belongs(base: string, place: number, count: number, list: readonly LiveEntity[], name: (one: LiveEntity) => string): LiveEntity | undefined {
  const digits = (words: string) => words.replace(/\D/g, ""),
    own = digits(base);
  const same = list.find((one) => name(one) === base);
  if (same !== undefined) return same;
  if (own !== "") {
    const numbered = list.filter((one) => digits(name(one)) === own);
    if (numbered.length === 1) return numbered[0];
  }
  return list.length === count && !(own !== "" && list.some((one) => digits(name(one)) !== "")) ? list[place] : undefined;
}

/** A probe as it is now. `typed` is what the person wrote for its target. */
export function probeOf(entity: LiveEntity | undefined, name: string, aim: LiveEntity | undefined, typed: number | undefined, left: LiveEntity | undefined, now = Date.now(), said?: number): Probe {
  const heat = probeHeat(entity, now, said),
    aimed = isGone(aim) ? undefined : numberOf(aim);
  const target = aimed !== undefined && aimed > 0 ? Math.round(aimed) : typed;
  const minutes = heat !== undefined && target !== undefined && heat < target && !isGone(left) ? minutesOf(left, now) : undefined;
  return { name, heat, target, minutes: minutes !== undefined && minutes > 0 ? minutes : undefined, celsius: isCelsius(entity) };
}

export const isDone = (p: Probe): boolean => p.heat !== undefined && p.target !== undefined && p.heat >= p.target;
export const farOf = (p: Probe): number => (p.heat === undefined || p.target === undefined ? 0 : share(p.heat, rule(40, p.celsius), p.target));
export const probeWords = (p: Probe): string => (p.heat === undefined ? NO_READING : isDone(p) ? "Done" : p.minutes !== undefined ? `about ${timeWords(p.minutes)}` : p.target === undefined ? "No target" : `to ${heatWords(p.target)}`);

const PIT = /\b(pit|chamber|ambient|grill temp(erature)?|smoker temp(erature)?)\b/i;
const SAMPLE: Grill = {
  name: "Smoker",
  on: true,
  pit: 250,
  probes: (
    [
      ["Brisket", 188, 203, 40],
      ["Chicken", 165, 165, undefined],
      ["Ribs", 171, 195, 75],
      ["Pork", 118, 195, undefined],
    ] as const
  ).map(([name, heat, target, minutes]) => ({ name, heat, target, minutes, celsius: false })),
};

export function grillOf(t: LiveDraw, now = Date.now()): Grill {
  if (t.sample) return { ...SAMPLE, name: given(t) || SAMPLE.name };
  const own = t.entity,
    ownIsPit = own !== undefined && PIT.test(String(own.attributes?.friendly_name ?? own.entity_id.replace(/_/g, " "))) && !/probe|meat/i.test(own.entity_id);
  t.answers.ages();
  const pit = t.role("pit")[0] ?? (ownIsPit ? own : undefined);
  const list = [...(own === undefined || ownIsPit ? [] : [own]), ...t.role("probes").filter((one) => one !== own && one !== pit)].slice(0, 4);
  const device = list[0] === undefined ? undefined : t.deviceOf(list[0]);
  const foods = (Array.isArray(t.option("foods")) ? (t.option("foods") as readonly unknown[]) : []).map((one) => (typeof one === "string" ? liveMark(one) : undefined));
  const base = (one: LiveEntity) => probeName(t.nameOf(one), device).toLowerCase();
  const probes = list.map((one, i) => {
    const of = (role: string) => belongs(base(one), i, list.length, t.role(role), base);
    return probeOf(one, foods[i]?.name ?? probeName(t.nameOf(one), device), of("targets"), foods[i]?.value, of("minutes"), now, t.answers.said(one));
  });
  const heat = probeHeat(pit, now, t.answers.said(pit)),
    power = t.role("power")[0];
  const on = power !== undefined && !isGone(power) ? (power.entity_id.startsWith("climate.") ? power.state !== "off" : power.state === "on") : heat === undefined || probes.some((p) => p.heat !== undefined) || heat >= rule(120, isCelsius(pit));
  return { name: given(t) || device || "Grill", on, pit: heat, probes };
}

/** Those that read, the nearest to done first. */
const nearest = (s: Grill): number[] =>
  s.probes
    .map((_, i) => i)
    .filter((i) => s.probes[i]!.heat !== undefined)
    .sort((a, b) => farOf(s.probes[b]!) - farOf(s.probes[a]!) || a - b);
const DONE = "color:#ffb27c";

/** A whole ring, or a full disc once it is there. */
function ring(id: string, cx: number, cy: number, r: number, p: Probe | undefined, sw: number): string {
  if (p !== undefined && isDone(p))
    return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r + sw / 2 + 5)}" fill="#ff7a2f" opacity=".2"/><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r + sw / 2)}" fill="url(#${id}f)"/><path d="${arc(cx, cy, r + sw / 2 - 1.2, 195, 320)}" stroke="#fff" stroke-opacity=".75" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
  const reads = p?.heat !== undefined && p.target !== undefined,
    end = 135 + 270 * (p === undefined ? 0 : farOf(p)),
    a = (end * Math.PI) / 180,
    q = Math.SQRT1_2;
  const head = reads
    ? `<path d="${arc(cx, cy, r, 135, Math.max(135.5, end))}" fill="none" stroke="url(#${id}a)" stroke-width="${sw}" stroke-linecap="round"/><circle cx="${f(cx + r * Math.cos(a))}" cy="${f(cy + r * Math.sin(a))}" r="${f(sw * 0.27)}" fill="#fff"/>`
    : "";
  const mark =
    p !== undefined && p.target === undefined
      ? ""
      : `<path d="M${f(cx + (r - sw * 0.95) * q)} ${f(cy + (r - sw * 0.95) * q)}L${f(cx + (r + sw * 0.95) * q)} ${f(cy + (r + sw * 0.95) * q)}" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity="${p === undefined ? 0.35 : 0.95}"/>`;
  return `<path d="${arc(cx, cy, r, 135, 405)}" fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="${sw}" stroke-linecap="round"/>${head}${mark}`;
}

const heatOf = (p: Probe): string => (p.heat === undefined ? "?" : heatWords(p.heat));

/** One line: small rings with their number and name. */
function low(t: LiveDraw, s: Grill, id: string, defs: string): TemplateResult {
  const b = t.box,
    w = b.watch,
    side = w ? 9 : 12,
    order = s.on ? nearest(s) : [];
  const shown = (s.on ? [...order, ...s.probes.map((_, i) => i).filter((i) => !order.includes(i))] : []).slice(0, b.w > 480 ? 4 : b.w > 300 ? 3 : b.w > 180 ? 2 : 1).map((i) => s.probes[i]!);
  if (shown.length === 0)
    return html`<div class="pad" style=${`flex-direction:row;align-items:center;gap:${w ? 8 : 11}px;padding:0 ${side}px`}>
      <div class="well">${t.symbol("flame.fill", w ? 15 : 19)}</div>
      <div class="col sp">
        ${line("nm", s.name, b.w - side * 2 - 45, w ? 13 : 14.5)}
        <div class="sub">${s.on ? (w ? "No probes" : "No probes in") : "Off"}</div>
      </div>
    </div>`;
  const cw = (b.w - 2 * side) / shown.length,
    r = w ? 13 : 15,
    // Where nothing reads and there is no room, the words are worth more.
    hasRing = (p: Probe) => p.heat !== undefined || cw - 2 * r - (w ? 12 : 18) > 75;
  return html`${scene(b, `<defs>${defs}</defs>${shown.map((p, i) => (hasRing(p) ? ring(id, side + i * cw + r + 3, b.h / 2, r, p, w ? 4 : 5) : "")).join("")}`)}${shown.map((p, i) => {
    const px = hasRing(p) ? cw - 2 * r - (w ? 12 : 18) : cw - 4,
      of = shown.length === 1 && px > 75 && p.heat !== undefined && p.target !== undefined;
    return html`<div class="lb" style=${`left:${f(side + i * cw + (hasRing(p) ? 2 * r + (w ? 11 : 15) : 3))}px;width:${f(px)}px;top:${f(b.h / 2 - (w ? 15 : 17))}px`}>
      ${p.heat === undefined ? line("nm", p.name, px, w ? 13 : 14.5) : html`<div class="nm">${heatOf(p)}${of ? html` <span style="opacity:.62;font-weight:500">of ${heatWords(p.target!)}</span>` : nothing}</div>`}
      ${line("sub", p.heat === undefined ? NO_READING : isDone(p) ? firstFit(px, w ? 11.5 : 12.5, `${p.name} done`, p.name) : p.name, px, w ? 11.5 : 12.5, isDone(p) ? DONE : "")}
    </div>`;
  })}`;
}

/** Half a ring over the whole width. */
function single(b: LiveBox, p: Probe, id: string, defs: string): TemplateResult {
  const w = b.watch,
    foot = w ? 33 : 39,
    sw = w ? 7 : 11,
    dn = isDone(p),
    room = b.h - foot - (w ? 8 : 12);
  const R = Math.max(4, dn ? Math.min((b.w - (w ? 20 : 36)) / 2, (room - (w ? 8 : 14)) / 2) : Math.min((b.w - (w ? 22 : 34)) / 2, room - (w ? 15 : 26)));
  const cy = dn ? (w ? 9 : 14) + R : Math.max((room + R) / 2 + (w ? -1 : -2), R + (w ? 9 : 14)),
    end = 180 + 180 * farOf(p),
    a = (end * Math.PI) / 180,
    x = b.w / 2;
  const half = `<path d="${arc(x, cy, R, 180, 360)}" fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="${sw}" stroke-linecap="round"/>${p.heat === undefined || p.target === undefined ? "" : `<path d="${arc(x, cy, R, 180, Math.max(180.5, end))}" fill="none" stroke="url(#${id}a)" stroke-width="${sw}" stroke-linecap="round"/><circle cx="${f(x + R * Math.cos(a))}" cy="${f(cy + R * Math.sin(a))}" r="${f(sw * 0.27)}" fill="#fff"/>`}${p.target === undefined ? "" : `<path d="M${f(x + R - sw * 0.95)} ${f(cy)}h${f(sw * 1.9)}" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`}`;
  const px = b.w - (w ? 20 : 28);
  return html`${scene(b, `<defs>${defs}</defs>${dn ? ring(id, x, cy, R - (w ? 3 : 5), p, sw) : half}`)}
    <div class=${`n ${w ? "val" : "big"}${dn ? " dn" : ""}`} style=${dn ? `top:${f(cy)}px;transform:translateY(-52%);font-size:${sizeFor(heatOf(p), R * 1.75, w ? 20 : 44)}px` : `top:${f(cy - (w ? 20 : 39))}px`}>${heatOf(p)}</div>
    ${dn || p.target === undefined ? nothing : html`<div class="tg" style=${`left:auto;width:40px;text-align:right;right:${f(Math.max(w ? 7 : 9, x - R - 14))}px;top:${f(cy + (w ? 2 : 4))}px`}>${heatWords(p.target)}</div>`}
    <div class="pad"><div class="end">${line("nm", p.name, px, w ? 13 : 14.5)}${line("sub", probeWords(p), px, w ? 11.5 : 12.5, dn ? DONE : "")}</div></div>`;
}

/** A column for each, and on a high tile a second row where the rings are
 * larger then. */
function columns(b: LiveBox, s: Grill, id: string, defs: string): TemplateResult {
  const w = b.watch,
    N = s.probes.length,
    side = w ? 6 : 10,
    tight = w && N > 3,
    head = w ? 24 : 36,
    words = tight ? 15 : w ? 29 : 35,
    under = w ? 8 : 13;
  const tall = !w && (b.h > 255 || b.w > 370);
  const radius = (rows: number) => {
    const wide = (b.w - 2 * side) / Math.ceil(N / rows),
      high = (b.h - head - under + (w ? 0 : 6)) / rows - (w ? 0 : 6) - words - (w ? (tight ? 6 : 8) : 10);
    // A full disc is whole, a ring is open at its foot.
    return Math.max(6, Math.min(wide / 2 - (tight ? 2 : w ? 3 : 2) - (tall && wide > 180 ? 12 : !w && b.w > 370 ? 5 : 0), high / 1.86, !tall ? Infinity : (high + 8 - Math.max(0, Math.min(14, (high - 92) * 0.4) + Math.max(0, high - 300) * 0.05)) / 2));
  };
  let rows = 1;
  for (let more = 2; tall && more <= N; more++) if (radius(more) > radius(rows) * 1.2) rows = more;
  const per = Math.ceil(N / rows),
    cw = (b.w - 2 * side) / per,
    R = radius(rows),
    far = !tall ? 1 : Math.max(1, R / 52),
    sw = tight ? 4.5 : w ? 5 : 6.5 * Math.min(2.2, far),
    small = w || R < 37;
  // The names stand under their rings, and what is left is round them all.
  const cell = (b.h - head - under) / rows,
    block = Math.min(cell, 1.93 * R + words + (w ? 0 : 18 + sw * 0.4)),
    slack = !tall || cell - block < 24 ? 0 : cell - block;
  const place = (i: number) => {
    const line = Math.floor(i / per),
      last = line === rows - 1 ? N - per * (rows - 1) : per,
      top = head + cell * line + slack * 0.4;
    return { x: side + (b.w - 2 * side - cw * last) / 2 + cw * ((i % per) + 0.5), cy: top + R + sw / 2 + (w ? 2 : 1), foot: slack === 0 ? b.h - under - cell * (rows - 1 - line) : top + block };
  };
  const done = s.probes.find(isDone),
    next = nearest(s)
      .map((i) => s.probes[i]!)
      .find((p) => !isDone(p));
  const right = tight && done !== undefined ? `${done.name} is done` : tight && next?.minutes !== undefined ? `${next.name} ${probeWords(next)}` : s.pit === undefined ? "" : `${w ? "" : "Grill at "}${heatWords(s.pit)}`;
  const rightPx = Math.min(b.w * 0.62, right.length * (w ? 6.4 : 7));
  return html`${scene(b, `<defs>${defs}</defs>${s.probes.map((p, i) => ring(id, place(i).x, place(i).cy, R - sw / 2, p, sw)).join("")}`)}
    <div class="pad">
      <div class="row">
        <div class="sp">${line("nm", s.name, b.w - (w ? 27 : 38) - rightPx, w ? 13 : 14.5)}</div>
        ${right === "" ? nothing : line("sub", right, rightPx + 8, w ? 11.5 : 12.5, tight && done !== undefined ? DONE : "")}
      </div>
    </div>
    ${s.probes.map((p, i) => {
      const dn = isDone(p),
        { x, cy, foot } = place(i),
        size = 25 * Math.min(2.6, far);
      return html`<div class="c" style=${`left:${f(x - cw / 2)}px;width:${f(cw)}px`}>
        <div class=${`n ${small ? "nm" : "val"}${dn ? " dn" : ""}`} style=${`top:${f(cy - (w ? 8 : small ? 9 : far > 1 ? size * 0.6 : 13))}px${far > 1 ? `;font-size:${f(size)}px;line-height:1.2` : ""}`}>${heatOf(p)}</div>
        ${dn || small || p.target === undefined ? nothing : html`<div class="tg" style=${`top:${f(cy + (R - sw / 2) * 0.71 - (w ? 5 : 4))}px${far > 1 ? `;font-size:${f(12 * Math.min(1.5, far))}px` : ""}`}>${heatWords(p.target)}</div>`}
        <div class="lb" style=${`left:0;right:0;bottom:${f(b.h - foot)}px`}>
          ${tight ? line("sub", p.name, cw - 2, 11.5, "color:#fff") : html`${line("nm", p.name, cw - 4, w ? 13 : 14.5)}${line("sub", w && p.minutes !== undefined && !dn ? timeWords(p.minutes) : probeWords(p), cw - 4, w ? 11.5 : 12.5, dn ? DONE : "")}`}
        </div>
      </div>`;
    })}`;
}

const isRow = (b: LiveBox, probes: number): boolean => b.low || (!b.watch && ((b.w > 370 && b.h < 112) || (probes > 1 && b.w >= 300 && b.h < 135)));

const grill: LiveStill = (t) => {
  const tall = tallOf("grill", t);
  if (tall !== undefined) return tall;
  const b = t.box,
    w = b.watch,
    s = grillOf(t),
    id = artId("gr");
  const defs = `${lh(`${id}a`, [0, "#ffb35a"], [1, "#ff5a1a"])}${lg(`${id}f`, [0, "#ffc36a"], [1, "#ff6f22"])}`;
  const look = (body: TemplateResult) => ({ cls: s.on ? "on" : "", vars: "--c:#ff7a2f", body });
  // One line. Four rows have no room for two rings over their names.
  if (isRow(b, s.probes.length)) return look(low(t, s, id, defs));
  if (!s.on || s.probes.length === 0) {
    const middle = s.on && s.pit !== undefined ? html`<div class=${w ? "nm" : "val"} style="color:#fff">${heatWords(s.pit)}</div>` : t.symbol("flame.fill", w ? 20 : 26);
    return look(
      html`${scene(b, ring(id, b.w / 2, b.h * 0.45, Math.min(b.w * 0.3, b.h * 0.27), undefined, w ? 6 : 9))}
        <div class="mid" style=${`top:${f(b.h * 0.45 - (w ? 11 : 14))}px`}>${middle}</div>
        <div class="pad">
          <div class="end">
            ${line("nm", s.name, b.w - (w ? 20 : 28), w ? 13 : 14.5)}
            <div class="sub">${s.on ? "No probes in" : "Off"}</div>
          </div>
        </div>`,
    );
  }
  const one = s.probes.length === 1 || b.w < (w ? 120 : 150) || (!isWide(b) && b.w < (w ? 150 : 200) && s.probes.length > 2);
  return look(one ? single(b, s.probes[nearest(s)[0] ?? 0]!, id, defs) : columns(b, s, id, defs));
};

/** The same in plain facts, for a whole style. */
export function grillPlain(t: LiveDraw): LivePlain {
  const s = grillOf(t),
    base = { icon: t.icon, name: s.name, unit: "", buttons: [] } as const,
    reads = nearest(s);
  if (!s.on || reads.length === 0) {
    const gone = s.on && s.probes.length > 0;
    return { ...base, kind: { is: "words" }, value: gone ? "?" : s.on ? (s.pit === undefined ? "On" : heatWords(s.pit)) : "Off", line: gone ? NO_READING : s.on ? "No probes in" : "Off", tone: s.on && !gone ? "warm" : "rest", isGone: gone };
  }
  const first = s.probes[reads[0]!]!;
  if (s.probes.length > 1 && !isRow(t.box, s.probes.length)) {
    return {
      ...base,
      kind: { is: "list", rows: s.probes.map((p, i) => ({ id: `p${i}`, name: p.name, value: isDone(p) ? "Done" : heatOf(p), tone: isDone(p) ? "good" : p.heat === undefined ? "rest" : "warm" })) },
      // Beside the grill's name stands its own heat, never a probe's.
      value: s.pit === undefined ? "On" : heatWords(s.pit),
      line: s.pit === undefined ? "" : `Grill at ${heatWords(s.pit)}`,
      tone: "warm",
      isGone: false,
    };
  }
  return { ...base, kind: { is: "dial", now: farOf(first), target: 1 }, name: first.name, value: heatOf(first).slice(0, -1), unit: "°", line: probeWords(first), tone: isDone(first) ? "good" : "warm", isGone: false };
}

export const grillStills = { grill };
export const GRILL_STYLES = `
.k-grill.on{background:radial-gradient(120% 70% at 50% 118%,#ff6a1f70,#ff6a1f00 72%),linear-gradient(#2c2928,#1b1817)}
.k-grill .c{position:absolute;top:0;bottom:0;text-align:center}.k-grill .c .lb{text-align:center}
.k-grill .n{position:absolute;left:0;right:0;text-align:center}.k-grill .n.dn{color:#2b1002}
.k-grill .tg{position:absolute;left:0;right:0;font-size:12px;font-weight:600;color:#ffffffa8;text-align:center}.wx .k-grill .tg{font-size:11px}
.k-grill .mid{position:absolute;left:0;right:0;display:grid;place-items:center;color:#ffffff70}`;
