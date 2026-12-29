// The stills of the litter robot: the drawer cut open, and the robot itself.
// The app draws the same (`LiveLitterBox`, `LiveLitterGlobe`).

import { html, nothing, type TemplateResult } from "lit";
import { line } from "../fit.js";
import { humanize } from "../../model.js";
import { type LiveBox, type LiveDraw, type LivePlain, type LiveStill, artId, called, clamp, dots, f, goneCls, heard, isFlat, isGone, isLow, isTiny, lg, lh, mix, numberOf, rg, scene, growth, grown } from "./gear-kit.js";

// ── what the robot says ──────────────────────────────────────────────────

export interface Litter {
  st: "ready" | "cat" | "wait" | "clean" | "full" | "fault" | "none" | "untold";
  /** How full the drawer is, in percent. */
  v: number | undefined;
  /** The litter in it. */
  lit: number | undefined;
  /** Its own word, where nobody knows it. */
  word?: string;
}

const CODES: Readonly<Record<Exclude<Litter["st"], "untold">, string>> = {
  ready: "rdy ccc df1 df2 ready", cat: "cd csi cat_detected pet_detected cat_inside occupied", wait: "cst", clean: "ccp ec cleaning clean_cycle", full: "dfs sdf drawer_full",
  fault: "br csf scf dhf dpf hpf otf pd spf p off error", none: "none unknown unavailable offline pwrd pwru",
};
const CODE = new Map(Object.entries(CODES).flatMap(([st, words]) => words.split(" ").map((word) => [word, st as Litter["st"]] as const)));

/** The status first. A robot's vacuum says "docked" with a cat inside too, so
 * without a status nobody knows whether it may clean. */
export function litterOf(t: LiveDraw): Litter {
  if (t.sample) return { st: "ready", v: 64, lit: 72 };
  const own = t.entity;
  const kind = own?.entity_id.startsWith("vacuum.") === true ? "robot" : "drawer";
  const role = (name: string) => (kind === name && own !== undefined ? own : t.role(name)[0]);
  const status = t.role("status")[0];
  const percent = (name: string) => { const n = isGone(role(name)) ? undefined : numberOf(role(name)); return n === undefined ? undefined : Math.round(clamp(n, 0, 100)); };
  const s: Litter = { st: "untold", v: percent("drawer"), lit: percent("litter") };
  const vacuum = role("robot")?.state;
  if (status !== undefined) {
    const word = (status.state ?? "unknown").trim().toLowerCase().replace(/ /g, "_");
    s.st = CODE.get(word) ?? "fault";
    if (!CODE.has(word)) s.word = humanize(status.state ?? "");
  } else if (own === undefined || own.state === "unavailable") s.st = "none";
  if (vacuum === "cleaning" && s.st !== "cat" && s.st !== "wait") s.st = "clean";
  if (status === undefined && vacuum === "error") s.st = "fault";
  if (heard(t, "inside")?.state === "on") s.st = "cat";
  if (s.st === "ready" && (s.v ?? 0) >= 95) s.st = "full";
  if (s.st === "none") s.v = undefined;
  return s;
}

/** Whether "I emptied it" is there. A Litter-Robot 4 only has a Reset, which may
 * start a cycle too: that counts only with the codes of a Litter-Robot. */
export function canEmpty(t: LiveDraw): boolean {
  const button = t.role("emptied")[0];
  if (button === undefined) return t.sample;
  return /drawer|waste|empt/i.test(`${button.entity_id} ${String(button.attributes?.friendly_name ?? "")}`) || /^(rdy|df1|df2|dfs|sdf)$/i.test((t.role("status")[0]?.state ?? "").trim());
}

const SAND = "#e2bf8c", WARN = "#ff9f43", RED = "#ff6257";
const sandOf = (s: Litter): string => ((s.v ?? 0) >= 95 ? "#e0966a" : (s.v ?? 0) >= 80 ? "#e8ab66" : SAND);
const colorOf = (s: Litter): string => (s.v === undefined ? "#8b9099" : s.v >= 95 ? RED : s.v >= 80 ? WARN : SAND);
const numberText = (s: Litter): string => (s.v === undefined ? (s.st === "none" ? "?" : BIG[s.st] ?? "?") : `${s.v}%`);
const BIG: Partial<Record<Litter["st"], string>> = { ready: "Ready", cat: "Cat inside", wait: "Waits", clean: "Cleaning", full: "Full", fault: "Stopped" };

/** The last visit is only in the history, which a still does not read. */
export function litterWords(t: LiveDraw, s: Litter, short = false): string {
  if (s.word !== undefined && s.st === "fault") return s.word;
  switch (s.st) {
    case "ready": return (s.lit ?? 100) < 25 ? (short ? "Litter low" : "Litter is low") : t.sample || t.card === true ? (short ? "12 min ago" : "Luna, 12 min ago") : "Ready";
    case "cat": return short ? "Cat inside" : "A cat is inside";
    case "wait": return short ? "Cleans soon" : "Cleans by itself soon";
    case "clean": return "Cleaning";
    case "full": return short ? "Empty it" : "Empty the drawer";
    case "fault": return "Needs a look";
    case "none": return short ? "No answer" : "Not answering";
    case "untold": return (s.lit ?? 100) < 25 ? "Litter is low" : "";
  }
}
const TAILS = ["waste drawer level", "waste drawer", "waste level", "litter level", "status code", "status"];
const nameOf = (t: LiveDraw, sample: string): string => called(t, sample, TAILS) || "Litter box";
const two = (b: LiveBox, name: string, sub: string, px: number, ink = false): TemplateResult =>
  html`${name === "" ? nothing : line(ink ? "nm ink" : "nm", name, px, b.watch ? 13 : 14.5)}${sub === "" ? nothing : line(ink ? "sub ink" : "sub", sub, px, b.watch ? 11.5 : 12.5, ink ? "color:#ffffffc4" : "")}`;

export const litterPlain = (t: LiveDraw): LivePlain => {
  const s = litterOf(t);
  return {
    kind: { is: "level", share: s.v === undefined ? undefined : s.v / 100 }, icon: t.icon, name: nameOf(t, "Litter box"), value: s.v === undefined ? numberText(s) : String(s.v), unit: s.v === undefined ? "" : "%", line: litterWords(t, s),
    tone: s.st === "full" || s.st === "fault" ? "bad" : s.st === "none" || s.v === undefined ? "rest" : s.v >= 80 && s.st !== "cat" && s.st !== "clean" ? "warm" : "on",
    buttons: s.st === "ready" ? [{ id: "clean", icon: "sparkles", word: "Clean now", isMain: true }] : [], isGone: s.st === "none",
  };
};

// ── the drawer, cut open ─────────────────────────────────────────────────

const tray = (id: string, x: number, y: number, w: number, h: number, v: number, c: string, dim: boolean): string => {const L=5,top=y+7,ih=h-7-L,sy=top+ih*(1-clamp(v, 0, 100)/100*.9),x1=x+L,x2=x+w-L,iw=w-2*L,m=Math.min(7,(top+ih-sy)*.5);
 const surf=`M${x1} ${f(sy+m*.7)}C${f(x1+iw*.16)} ${f(sy+m*.5)} ${f(x1+iw*.24)} ${f(sy-m*.6)} ${f(x1+iw*.4)} ${f(sy-m*.5)}S${f(x1+iw*.6)} ${f(sy+m*.5)} ${f(x1+iw*.72)} ${f(sy)}S${f(x1+iw*.92)} ${f(sy+m*.3)} ${x2} ${f(sy+m*.8)}`;
 return `<defs>${lg(id+'b',[0,'#08090b'],[1,'#17191d'])}${lg(id+'s',[0,mix(c,'#ffffff',.25)],[.3,c],[1,mix(c,'#1a120a',.55)])}${lg(id+'l',[0,'#8c9098'],[.35,'#5a5e66'],[1,'#33363c'])}${lh(id+'w',[0,'#ffffff',.3],[.07,'#ffffff',.05],[.93,'#ffffff',.03],[1,'#ffffff',.18])}<clipPath id="${id}c"><path d="M${x1} ${top}H${x2}V${y+h-L-5}q0 5 -5 5H${x1+5}q-5 0 -5 -5z"/></clipPath></defs>
<ellipse cx="${x+w/2}" cy="${y+h+1}" rx="${w*.5}" ry="4" fill="#000" opacity=".45"/><path d="M${x} ${y+3}H${x+w}V${y+h-9}q0 9 -9 9H${x+9}q-9 0 -9 -9z" fill="#3d4148"/><path d="M${x1} ${top}H${x2}V${y+h-L-5}q0 5 -5 5H${x1+5}q-5 0 -5 -5z" fill="url(#${id}b)"/>
<g clip-path="url(#${id}c)" opacity="${dim?.35:1}">${v>0?`<path d="${surf}V${y+h}H${x1}z" fill="url(#${id}s)"/><g stroke-linecap="round" fill="none"><path d="${dots(Math.round(iw*.55),x1,sy+m+3,iw,Math.max(1,top+ih-sy-m-4),1)}" stroke="#fff" stroke-opacity=".34" stroke-width="2"/><path d="${dots(Math.round(iw*.55),x1,sy+m+3,iw,Math.max(1,top+ih-sy-m-4),40)}" stroke="#2a1a08" stroke-opacity=".3" stroke-width="2.2"/></g><path d="${surf}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.4"/>`:''}</g>
<path d="M${x} ${y+3}H${x+w}V${y+h-9}q0 9 -9 9H${x+9}q-9 0 -9 -9z" fill="url(#${id}w)"/><path d="M${x+9} ${y+h-.7}H${x+w-9}" stroke="#fff" stroke-opacity=".22" stroke-width="1"/><rect x="${x-4}" y="${y}" width="${w+8}" height="7" rx="3.5" fill="url(#${id}l)"/><path d="M${x} ${y+1.2}H${x+w}" stroke="#fff" stroke-opacity=".5" stroke-width="1" stroke-linecap="round"/>`};
const slot = (v: number | undefined, c: string, h: number): TemplateResult => html`<div class="ge4s" style=${`height:${h}px`}><i style=${`width:${clamp(v ?? 0, 0, 100)}%;background:linear-gradient(${mix(c, "#ffffff", 0.2)},${mix(c, "#1a120a", 0.2)})`}></i></div>`;

const litterboxIn: LiveStill = (t) => {
  const b = t.box, w = b.watch, s = litterOf(t), c = colorOf(s), n = numberText(s), name = nameOf(t, "Litter box");
  const flatW = w && b.h < 90, long = w && b.w >= 150, small = b.w < (w ? 150 : 200) || flatW, side = w ? 10 : 14;
  /** What can be done, or what goes on in its place: a cat, a ring that turns. */
  const action = (word: string, round: boolean, says = true): TemplateResult | typeof nothing => {
    if (s.st === "cat") return html`<div class="ge4cat" style=${`--s:${round ? (w ? 34 : 40) : w ? 30 : 34}px`}>${t.symbol("cat.fill", round ? (w ? 18 : 22) : w ? 16 : 18)}</div>`;
    if (s.st === "clean") {
      const z = round || !says ? (w ? 32 : 40) : w ? 22 : 26;
      return html`<div class="ge4go">${html`<div class="ge4rg" style=${`--s:${z}px`}><i></i>${t.symbol("sparkles", Math.round(z * 0.46))}</div>`}${says && !round ? html`<b>Cleaning</b>` : nothing}</div>`;
    }
    if (s.st === "full" && !round && canEmpty(t)) return html`<div class="btn ge4b">${word === "Clean" ? "Emptied" : "I emptied it"}</div>`;
    return s.st !== "ready" ? nothing : round ? html`<div class="btn w ge4b rd">${t.symbol("sparkles", w ? 15 : 18)}</div>` : html`<div class="btn w ge4b">${word}</div>`;
  };
  const cls = goneCls(s.st === "none", (s.v ?? 0) >= 80 ? "warn" : ""), vars = `--c:${c}`;
  if (isTiny(b)) return { cls, vars, body: html`<div class="pad r"><div class="col sp"><div class="nm" style=${`margin-bottom:${w ? 4 : 5}px`}>${s.v === undefined ? n : `${n} full`}</div>${slot(s.v, c, w ? 5 : 6)}</div></div>` };
  if (isLow(b)) {
    const narrow = b.w < (w ? 150 : 240), room = b.w - side * 2 - (narrow ? 50 : w ? 100 : 136);
    const acts = action("Clean", narrow || w, false);
    return { cls, vars, body: html`<div class="pad r" style=${acts === nothing ? `padding-right:${w ? 11 : 15}px` : ""}><div class="col sp">${two(b, narrow && s.v !== undefined ? `${n} full` : name || n, litterWords(t, s, narrow || w), room)}</div>${narrow ? nothing : html`<div class="col" style=${`width:${w ? 44 : 64}px;gap:${w ? 4 : 5}px;align-items:flex-end`}><div class=${w ? "nm" : "val"} style=${w ? "" : "font-size:20px"}>${n}</div><div style="width:100%">${slot(s.v, c, w ? 5 : 6)}</div></div>`}${acts}</div>` };
  }
  const said = s.st === "clean" ? (t.sample || t.card === true ? "Luna, 12 min ago" : "") : litterWords(t, s);
  if (small) {
    const tight = b.w < (w ? 90 : 140), plain = tight || w;
    return { cls, vars, body: html`<div class="pad" style=${w ? b.h < 90 ? "padding:6px 10px 7px" : "padding:8px 10px" : "padding:13px 14px 12px"}><div class="row" style=${`align-items:flex-start${plain ? "" : ";min-height:44px"}`}><div class=${`${plain ? "val" : "big"} sp`}>${n}</div>${plain ? nothing : action("Clean", true)}</div><div style=${`margin:${w ? (b.h < 90 ? 3 : 5) : 4}px 0 0`}>${slot(s.v, c, w ? (b.h < 90 ? 5 : 6) : 8)}</div>${long ? html`<div class="end row"><div class="col sp">${two(b, name, said, b.w - side * 2 - 74)}</div>${action("Clean", false)}</div>` : html`<div class="end">${two(b, name, litterWords(t, s, plain), b.w - side * 2)}</div>`}</div>` };
  }
  const tx = w ? 96 : 150, tw = b.w - tx - (w ? 16 : 22), th = w ? Math.min(b.h - 64, 60) : Math.min(b.h - 86, 96), id = artId("lb");
  // A high tile has the whole drawer under the number.
  const under = !w && b.h > 260, deep = Math.min(b.h - 152, b.w * 0.5);
  const box: readonly [number, number, number, number] = under ? [14, 84 + (b.h - 152 - deep) * 0.4, b.w - 28, deep] : [tx, w ? 12 : 18, tw, th];
  return {
    cls, vars,
    body: html`${scene(b, tray(id, ...box, s.v ?? 0, sandOf(s), s.v === undefined))}<div class="pad"><div class="big">${n}</div>${isFlat(b) ? nothing : html`<div class="sub" style=${`margin-top:${w ? 1 : 3}px`}>${s.v === undefined ? "No reading" : w ? "full" : "of the drawer is full"}</div>`}<div class="end row"><div class="col sp">${two(b, name, said, b.w - side * 2 - (w ? 74 : 122))}</div>${action(w ? "Clean" : "Clean now", false)}</div></div>`,
  };
};

/** On an iPad it is the tile the mock drew, larger. */
const litterbox: LiveStill = grown(361, 153, litterboxIn);

// ── the cat robot ────────────────────────────────────────────────────────

const COAT: Readonly<Record<string, readonly [string, string, string, string]>> = {gray:['#b9bcc4','#7f838e','#4a4d57','#e9eaee'],orange:['#f0b06a','#c87a35','#84481b','#fdeedb'],black:['#5a5a66','#2f2f38','#15151a','#6d6d79'],white:['#fffdf8','#ddd5c8','#a89f90','#ffffff']};
const catHead = (id: string, q: readonly string[]): string => `<path d="M-13.500 -21.500Q-9 -18.500 -5.500 -13.200Q0 -14.800 5.500 -13.200Q9 -18.500 13.500 -21.500Q17 -12 16.300 -3Q17.500 8 8.500 12.500Q0 16 -8.500 12.500Q-17.500 8 -16.300 -3Q-17 -12 -13.500 -21.500z" fill="url(#${id}f)"/><path d="M-12.600 -17.600Q-10 -15.500 -8.300 -12.200Q-12 -10.500 -13.600 -7.500Q-14.200 -13 -12.600 -17.600zM12.600 -17.600Q10 -15.500 8.300 -12.200Q12 -10.500 13.600 -7.500Q14.200 -13 12.600 -17.600z" fill="#e8a79a" opacity=".75"/><path d="M0 -12.500v5M-3.600 -12.200l.7 4M3.600 -12.200l-.7 4M-15.800 1.500l4 .4M15.800 1.500l-4 .4M-15 5.500l3.600 -.6M15 5.500l-3.600 -.6" stroke="${q[2]}" stroke-width="1.500" stroke-linecap="round" opacity=".55"/><ellipse cx="-3" cy="7.600" rx="4.300" ry="3.700" fill="${q[3]}"/><ellipse cx="3" cy="7.600" rx="4.300" ry="3.700" fill="${q[3]}"/><path d="M-1.900 4.400h3.800q.5 0 0 .7l-1.500 1.500q-.4 .3 -.8 0l-1.500 -1.500q-.5 -.7 0 -.7z" fill="#d9857d"/><path d="M0 6.700v1.500M0 8.200q-1.600 1.900 -3.300 .7M0 8.200q1.600 1.900 3.300 .7" fill="none" stroke="#4b3a38" stroke-width=".8" stroke-linecap="round"/><g class="ey"><ellipse cx="-6.700" cy="-1" rx="3.700" ry="3.800" fill="#20170f"/><ellipse cx="6.700" cy="-1" rx="3.700" ry="3.800" fill="#20170f"/><ellipse cx="-6.700" cy="-1" rx="3.100" ry="3.300" fill="url(#${id}e)"/><ellipse cx="6.700" cy="-1" rx="3.100" ry="3.300" fill="url(#${id}e)"/><ellipse cx="-6.700" cy="-1" rx="1.500" ry="2.900" fill="#15100a"/><ellipse cx="6.700" cy="-1" rx="1.500" ry="2.900" fill="#15100a"/><circle cx="-7.700" cy="-2.300" r=".95" fill="#fff"/><circle cx="5.700" cy="-2.300" r=".95" fill="#fff"/></g><path d="M-8 7.500l-10 -1.600M-8 9l-9.500 1.600M8 7.500l10 -1.600M8 9l9.500 1.600" stroke="#fff" stroke-width=".55" stroke-linecap="round" opacity=".7"/>`;
/** The middle of the ball is 0,0 and its radius 50; it stands on y 92. */
const robot = (id: string, s: Litter, coat: string, cx: number, by: number, k: number): string => {const off=s.st=="none",a=(s.st=="clean"?78:0)*Math.PI/180,ox=f(7*Math.sin(-a)),oy=f(7*Math.cos(a)),q=COAT[coat]??COAT.gray!,c=sandOf(s),v=off?0:clamp(s.v ?? 0, 0, 100),cat=s.st=='cat',tilt=s.st=='clean'?f(9*Math.sin(a*2)):0,lv=80-26*v/100,lamp=off?'#4a4d55':s.st=='clean'?'#7fd0ff':s.st=='full'||s.st=='fault'?RED:'#eafff2';
 let ribs='';for(let i=0;i<9;i++){const g=i*40*Math.PI/180+a;ribs+=`M${f(ox+15*Math.sin(g))} ${f(oy-15*Math.cos(g))}L${f(ox+31*Math.sin(g))} ${f(oy-31*Math.cos(g))}`}
 let seam='';for(let i=0;i<3;i++){const g=(i*120+60)*Math.PI/180+a;seam+=`M${f(39.500*Math.sin(g))} ${f(-39.500*Math.cos(g))}L${f(49*Math.sin(g))} ${f(-49*Math.cos(g))}`}
 return `<defs>${rg(id+'g',-17,-22,78,[0,'#fbf8f2'],[.35,'#e6e1d7'],[.68,'#b3ada1'],[.9,'#7d776d'],[1,'#8f897e'])}${rg(id+'i',ox-2,oy-17,50,[0,off?'#3d3a38':'#ffe9bd'],[.3,off?'#2c2a29':'#eab873'],[.66,off?'#1d1c1c':'#96592c'],[1,off?'#121212':'#3b1f0f'])}${lg(id+'p',[0,'#d8d2c7'],[.12,'#c9c3b7'],[.7,'#9b958a'],[1,'#6d685f'])}${lh(id+'q',[0,'#ffffff',.28],[.12,'#ffffff',0],[.8,'#000000',0],[1,'#000000',.3])}${lg(id+'d',[0,'#efeae0'],[1,'#b9b3a7'])}${lg(id+'n',[0,'#0b0c0e'],[1,'#25272c'])}${lg(id+'m',[0,mix(c,'#ffffff',.3)],[1,mix(c,'#1a120a',.35)])}${lg(id+'l',[0,'#efe5d3'],[1,'#a89a83'])}<linearGradient id="${id}r" gradientUnits="userSpaceOnUse" x1="${f(ox-16)}" y1="${f(oy-32)}" x2="${f(ox+16)}" y2="${f(oy+32)}"><stop offset="0" stop-color="#3b362f" stop-opacity=".75"/><stop offset=".5" stop-color="#8f887c" stop-opacity=".2"/><stop offset="1" stop-color="#fffaf0" stop-opacity=".95"/></linearGradient>${rg(id+'k',-3,20,30,[0,q[0]],[.7,q[1]],[1,q[2]])}${rg(id+'f',-4,-12,30,[0,q[0]],[.55,q[1]],[1,q[2]])}${rg(id+'e',0,-2,9,[0,'#e6f08a'],[1,'#8fae3a'])}<clipPath id="${id}o"><circle cx="${ox}" cy="${oy}" r="30.500"/></clipPath><clipPath id="${id}w"><rect x="-33" y="54" width="66" height="26" rx="5"/></clipPath></defs>
<g transform="translate(${f(cx)} ${f(by-92*k)}) scale(${f(k*100)/100})"><ellipse cx="0" cy="93" rx="62" ry="6.500" fill="#000" opacity=".28"/><ellipse cx="0" cy="92" rx="52" ry="3.600" fill="#000" opacity=".5"/>
<path d="M-45 24C-47 44 -52 60 -52 80Q-52 92 -41 92H41Q52 92 52 80C52 60 47 44 45 24z" fill="url(#${id}p)"/><path d="M-45 24C-47 44 -52 60 -52 80Q-52 92 -41 92H41Q52 92 52 80C52 60 47 44 45 24z" fill="url(#${id}q)"/><path d="M-46.500 35C-34 53 -18 59.500 0 59.500S34 53 46.500 35L45 24H-45z" fill="#2e2a25" opacity=".4"/>
<circle r="50" fill="url(#${id}g)"/><path d="${seam}" stroke="#4d483f" stroke-opacity=".5" stroke-width="1.100"/><path d="M-33 -31A45.500 45.500 0 0 1 12 -44" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/><path d="M22 43.500A49 49 0 0 0 47 14" fill="none" stroke="#ffe8c4" stroke-opacity=".28" stroke-width="1.600" stroke-linecap="round"/>
<circle cx="${ox}" cy="${oy}" r="34.500" fill="#8f887c"/><circle cx="${ox}" cy="${oy}" r="34.200" fill="none" stroke="url(#${id}r)" stroke-width="1.800"/><circle cx="${ox}" cy="${oy}" r="30.500" fill="url(#${id}i)"/>
<g clip-path="url(#${id}o)"><circle cx="${ox}" cy="${f(oy-1)}" r="15" fill="#000" opacity="${off?.3:.12}"/><path d="${ribs}" stroke="${off?'#000':'#5b3115'}" stroke-opacity=".32" stroke-width="1.500"/><g transform="rotate(${tilt} ${ox} ${oy})"><path d="M${f(ox-36)} ${f(oy+17)}Q${f(ox-12)} ${f(oy+13)} ${ox} ${f(oy+15)}T${f(ox+36)} ${f(oy+16)}V${f(oy+40)}H${f(ox-36)}z" fill="url(#${id}l)" opacity="${off?.3:1}"/><path d="${dots(46,ox-30,oy+17,60,14,7)}" stroke="#6f614b" stroke-opacity=".5" stroke-width="1.500" stroke-linecap="round"/><path d="${dots(36,ox-30,oy+17,60,14,90)}" stroke="#fff" stroke-opacity=".6" stroke-width="1.300" stroke-linecap="round"/></g>
${cat?`<ellipse cx="3" cy="31" rx="22" ry="21" fill="url(#${id}k)"/><path d="M-6 24q6 5 12 0v16h-12z" fill="${q[3]}" opacity=".6"/>`:''}<circle cx="${ox}" cy="${oy}" r="31" fill="none" stroke="#000" stroke-opacity=".34" stroke-width="5"/></g>
${cat?`<g class="tl"><path d="M21 27C34 33 42 26 41.500 14S46 -3 51 3" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="7.500" stroke-linecap="round" transform="translate(1.500 2.500)"/><path d="M21 27C34 33 42 26 41.500 14S46 -3 51 3" fill="none" stroke="${q[1]}" stroke-width="7" stroke-linecap="round"/><path d="M21 25.500C33 31 40.500 25 40.200 14S45 -4 50 1.500" fill="none" stroke="${q[0]}" stroke-width="2.400" stroke-linecap="round" opacity=".75"/><path d="M33 26.700l1.800 4.500M38.800 20l5 1.500M38.500 11.500l6 .5" stroke="${q[2]}" stroke-width="1.700" stroke-linecap="round" opacity=".5"/></g><g class="hd" ><g transform="translate(0 7) scale(1.100)">${catHead(id,q)}</g></g><g><path d="M-13.500 33.500q0 -5.500 5 -5.500t5 5.500v4q0 3.500 -5 3.500t-5 -3.500zM3.500 33.500q0 -5.500 5 -5.500t5 5.500v4q0 3.500 -5 3.500t-5 -3.500z" fill="${q[0]}"/><path d="M-10.200 40.500v-2.600M-6.800 40.500v-2.600M6.800 40.500v-2.600M10.200 40.500v-2.600" stroke="${q[2]}" stroke-width=".9" stroke-linecap="round" opacity=".7"/></g>`:''}
<rect x="-39" y="48" width="78" height="38" rx="9" fill="#5e594f" opacity=".6"/><rect x="-39" y="49" width="78" height="37" rx="9" fill="url(#${id}d)"/><path d="M-32 49.700H32" stroke="#fff" stroke-opacity=".8" stroke-width="1"/><rect x="-33" y="54" width="66" height="26" rx="5" fill="url(#${id}n)"/><g clip-path="url(#${id}w)"><path d="M-34 ${f(lv+1)}Q-20 ${f(lv-2)} -4 ${f(lv+.6)}T34 ${f(lv)}V84H-34z" fill="${v>0?`url(#${id}m)`:'none'}"/>${v>8?`<path d="${dots(Math.round(v*.45),-32,lv+3,64,78-lv,3)}" stroke="#fff" stroke-opacity=".35" stroke-width="1.700" stroke-linecap="round"/><path d="${dots(Math.round(v*.45),-32,lv+3,64,78-lv,60)}" stroke="#2a1a08" stroke-opacity=".32" stroke-width="1.800" stroke-linecap="round"/>`:''}<path d="M-33 54H-14L-30 80H-33z" fill="#fff" opacity=".1"/></g><rect x="-32.500" y="54.500" width="65" height="25" rx="4.600" fill="none" stroke="#fff" stroke-opacity=".16"/><circle cx="44.500" cy="67" r="2" fill="${lamp}"/>${off?'':`<circle cx="44.500" cy="67" r="4.500" fill="${lamp}" opacity=".22"/>`}</g>`};
const paw = (x: number, y: number, k: number, r: number, o: number): string => `<g transform="translate(${f(x)} ${f(y)}) rotate(${r}) scale(${k} ${k*.62})" fill="#1a1009" opacity="${f(o)}"><path d="M0 -1q4 0 4.500 4t-4.500 3.500 -4.500 -3.500 4.500 -4z"/><circle cx="-5" cy="-2" r="1.900"/><circle cx="-1.900" cy="-5" r="2"/><circle cx="1.900" cy="-5" r="2"/><circle cx="5" cy="-2" r="1.900"/></g>`;

const litterglobe: LiveStill = (t) => {
  const b = t.box, w = b.watch, s: Litter = t.sample ? { st: "cat", v: 38, lit: 72 } : litterOf(t), id = artId("gl"), name = nameOf(t, "Cat robot");
  const low = isLow(b), /* As high as it is wide it has no room beside the robot: the words are under it. */
    wide = b.w > (w ? 150 : 240) && (w || b.h < b.w * 0.75), tight = b.w < (w ? 90 : 150), g = wide ? growth(b, 361, 185) : b.w > 240 ? Math.min(1.6, growth(b, 177, 185)) : 1, side = !low && !wide && !w && b.h < 130 && !tight;
  const under = low ? 0 : side ? 5 : wide ? (w ? 5 : 12) : w ? 37 : 59;
  const k = low ? (b.h - 8) / 150 : Math.min((b.h - under - (w ? 7 : 12)) / 145, (b.w - (w ? 10 : 20)) / 118);
  const cx = low ? (w ? 26 : 34) : side ? b.w - 66 * k : wide ? b.w - (w ? 48 : 66) * Math.max(1, k * (w ? 1.55 : 1.02)) : b.w / 2;
  const by = low ? b.h - 3 : b.h - under, fl = low ? b.h * 0.7 : by - 9 * k, on = s.st !== "none";
  let prints = "";
  if ((t.sample || t.card === true) && wide && !low && s.st !== "cat") for (let i = 0; i < 6; i++) prints += paw(cx - (64 + i * 15) * k, by + (2 - (i % 2) * 7) * k - 1, w ? 0.5 : 0.95, -80, 0.6 * (1 - i * 0.1));
  const floor = low ? "" : `<path d="M${f(b.w * 0.18)} ${f(fl)}L${f(b.w * 0.02)} ${f(b.h)}M${f(b.w * 0.4)} ${f(fl)}L${f(b.w * 0.34)} ${f(b.h)}M${f(b.w * 0.62)} ${f(fl)}L${f(b.w * 0.68)} ${f(b.h)}M${f(b.w * 0.84)} ${f(fl)}L${f(b.w)} ${f(b.h)}" stroke="#1d110a" stroke-opacity=".4"/>`;
  const back = scene(b, `<defs>${rg(`${id}z`, f(cx), f(by - 90 * k), f(Math.max(b.w, b.h) * 0.8), [0, on ? "#6b655f" : "#44474e"], [0.5, on ? "#403f42" : "#303238"], [1, "#212329"])}${lg(`${id}y`, [0, on ? "#7a5a40" : "#3f3d3c"], [1, on ? "#3b281b" : "#232323"])}${rg(`${id}x`, 0, 0, f(86 * k), [0, "#ffcf8a", 0.5], [1, "#ffcf8a", 0])}</defs><rect width="${f(b.w)}" height="${f(b.h)}" fill="url(#${id}z)"/><rect y="${f(fl - 9 * k)}" width="${f(b.w)}" height="${f(9 * k)}" fill="#fff" opacity=".07"/><rect y="${f(fl)}" width="${f(b.w)}" height="${f(b.h - fl)}" fill="url(#${id}y)"/><path d="M0 ${f(fl)}H${f(b.w)}" stroke="#000" stroke-opacity=".4"/>${floor}${on ? `<g transform="translate(${f(cx)} ${f(by + 2)}) scale(1 .13)"><circle r="${f(84 * k)}" fill="url(#${id}x)"/></g>` : ""}${prints}${robot(id, s, String(t.option("coat") ?? "gray"), cx, by, k)}`);
  const n = numberText(s), warm = (s.v ?? 0) >= 80 ? `color:${mix(colorOf(s), "#ffffff", 0.2)}` : "", vars = `--c:${colorOf(s)}`, cls = goneCls(!on);
  if (low) {
    const room = b.w - (w ? 54 : 70) - (b.w > (w ? 150 : 200) ? 64 : 12);
    return { cls, vars, body: html`${back}<div class="pad r" style=${`padding-left:${w ? 54 : 70}px${isTiny(b) ? ";padding-right:4px" : ""}`}><div class="col sp">${isTiny(b) ? html`<div class="nm ink">${n}</div>` : two(b, name, litterWords(t, s, b.w < (w ? 150 : 240)), room, true)}</div>${b.w > (w ? 150 : 200) && s.v !== undefined ? html`<div class=${`${w ? "nm" : "val"} ink`} style=${warm}>${n}</div>` : nothing}</div>` };
  }
  if (side) return { cls, vars, body: html`${back}<div class="pad" style="padding:13px 14px 12px"><div class="val ink" style=${warm}>${n}</div><div class="end">${two(b, name, litterWords(t, s, true), cx - 50 * k - 14, true)}</div></div>` };
  if (wide) return { cls, vars, body: html`${back}<div class="pad"><div class="big ink" style=${`${warm};${g > 1 ? `font-size:${f(44 * g)}px;line-height:1` : ""}`}>${n}</div>${isFlat(b) ? nothing : html`<div class="sub ink" style="color:#ffffffd0;margin-top:2px">${s.v === undefined ? "No reading" : w ? "full" : "of the drawer is full"}</div>`}<div class="end">${two(b, name, litterWords(t, s), cx - 50 * k - (w ? 10 : 14), true)}</div></div>` };
  const plain = tight || w || name === "", px = b.w - (w ? 20 : 28);
  return { cls, vars, body: html`${back}<div class="foot"></div><div class="pad"><div class="end"><div class="row" style="align-items:baseline;gap:6px"><div class="nm ink sp" style=${plain ? warm : ""}>${plain ? n : name}</div>${plain ? nothing : html`<div class="val ink" style=${`${warm};${g > 1 ? `font-size:${f(25 * g)}px` : ""}`}>${n}</div>`}</div>${line("sub ink", litterWords(t, s, plain), px, w ? 11.5 : 12.5, "color:#ffffffc4")}</div></div>` };
};

export const litterStills = { litterbox, litterglobe };
export const LITTER_STYLES = `
.k-litterbox .ge4s{border-radius:5px;background:#00000059;box-shadow:inset 0 1px 2px #0008,0 .5px 0 #ffffff26;overflow:hidden}.k-litterbox .ge4s i{display:block;height:100%;border-radius:5px}
.k-litterbox.warn .big,.k-litterbox.warn .val{color:color-mix(in srgb,var(--c) 85%,#fff)}.k-litterbox.gone .big,.k-litterbox.gone .val{color:#ffffff70}
.k-litterbox .ge4b{padding:0 17px;white-space:nowrap}.wx .k-litterbox .ge4b{padding:0 12px}.k-litterbox .ge4b.rd{padding:0;width:40px}.wx .k-litterbox .ge4b.rd{width:34px}
.k-litterbox .ge4cat{width:var(--s);height:var(--s);flex:none;border-radius:50%;display:grid;place-items:center;background:linear-gradient(#ebcda2,#d6ae76);color:#2b1d0a}
.k-litterbox .ge4go{display:flex;align-items:center;gap:9px;height:40px;flex:none;font-size:13.5px}.wx .k-litterbox .ge4go{height:34px;gap:6px;font-size:12px}.k-litterbox .ge4go b{font-weight:600}
.k-litterbox .ge4rg{width:var(--s);height:var(--s);position:relative;display:grid;place-items:center}.k-litterbox .ge4rg i{position:absolute;inset:0;border-radius:50%;background:conic-gradient(#e2bf8c 30%,#ffffff29 0);-webkit-mask:radial-gradient(closest-side,transparent calc(100% - 3px),#000 calc(100% - 2.4px));mask:radial-gradient(closest-side,transparent calc(100% - 3px),#000 calc(100% - 2.4px));animation:ge4turn 1.5s linear infinite}@keyframes ge4turn{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){.k-litterbox .ge4rg i{animation:none}}
.root .k-litterglobe{background:#2b2d33}.k-litterglobe .foot{height:76px;background:linear-gradient(transparent,#0b0705c9 72%)}.wx .k-litterglobe .foot{height:50px}`;
