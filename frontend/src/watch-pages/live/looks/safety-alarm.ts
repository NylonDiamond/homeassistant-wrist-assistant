// The stills of the alarm as a safe, a key switch and a dog. The mock's drawings
// are "sa3vault", "sa3key" and "sa3dog" in tiles/safety.js; the beams are in
// safety-beams.ts.

import { html, nothing } from "lit";
import { type LiveStill, clamp } from "../kit.js";
import { art, clockWords } from "../words.js";
import { chevrons, drawing, f1, foot, guardCls, guardColor, guardName, guardOf, guardSays, lg, pen, rg, shade, two } from "./safety-kit.js";

// ── a steel safe ─────────────────────────────────────────────────────────

const ROOM = '<svg viewBox="0 0 100 100" style="position:absolute;inset:0;width:100%;height:100%"><g fill="#2c1808" opacity=".62"><path d="M44 30h60v2.500H44zM44 52h60v2.500H44zM44 74h60v2.500H44z"/><rect x="60" y="20" width="9" height="10" rx="1"/><rect x="71" y="16" width="11" height="14" rx="1"/><rect x="56" y="42" width="15" height="10" rx="1"/><rect x="74" y="39" width="8" height="13" rx="1"/><rect x="62" y="63" width="17" height="11" rx="1"/></g></svg>';

export const steelsafe: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = guardOf(t, { mode: "on", way: "Away" });
  const g = pen();
  // How far it is open: the bolts slide out as the time to leave runs.
  const op = s.gone ? 0 : s.mode === "off" ? 1 : s.mode === "wait" ? (s.left === undefined ? 0.6 : (s.left / s.all) * 0.96) : 0;
  const D = Math.min(b.w - (w ? 20 : 36), b.h - (w ? 52 : 70));
  const F = D + (w ? 7 : 12);
  const y = w ? 5 : 10;
  const turn = clamp(op / 0.62, 0, 1);
  const sw = clamp((op - 0.62) / 0.38, 0, 1);
  const sw2 = sw * sw * (3 - 2 * sw);
  const at = (d: number) => `width:${f1(d)}px;height:${f1(d)}px;margin-left:${f1(-d / 2)}px;top:${f1(y + (F - d) / 2)}px`;
  const bolts = Array.from({ length: 10 }, (_, i) => `<rect x="46.4" y="${f1(1.5 + turn * 11)}" width="7.2" height="13" rx="1.8" fill="url(#${g("vb")})" stroke="#0008" stroke-width=".5" transform="rotate(${i * 36 + 18} 50 50)"/>`).join("");
  const wheel = `<svg viewBox="0 0 100 100" style="position:absolute;inset:23%;width:54%;height:54%;transform:rotate(${f1(turn * 216)}deg);overflow:visible"><defs>${lg(g("vw"), [[0, "#ffffff"], [0.45, "#b9bec8"], [1, "#6b717c"]])}${rg(g("vh"), [[0, "#fff"], [0.5, "#b4b9c3"], [1, "#5d636e"]], 'cx=".38" cy=".32" r=".75"')}</defs><circle cx="50" cy="53" r="37" fill="none" stroke="#0005" stroke-width="9"/>${[0, 1, 2, 3, 4].map((i) => `<g transform="rotate(${i * 72} 50 50)"><path d="M46.500 50V8h7v42z" fill="url(#${g("vw")})"/><circle cx="50" cy="3" r="7.500" fill="url(#${g("vh")})" stroke="#0005" stroke-width=".8"/></g>`).join("")}<circle cx="50" cy="50" r="35" fill="none" stroke="url(#${g("vw")})" stroke-width="8"/><circle cx="50" cy="50" r="13" fill="url(#${g("vh")})" stroke="#0006" stroke-width="1"/></svg>`;
  const swing = `perspective(${w ? 260 : 460}px) rotateY(${f1(-sw2 * 68)}deg)`;
  const leaf = at(D - (w ? 6 : 12));
  const share = s.gone || s.mode === "off" ? 0 : s.mode === "wait" && s.left !== undefined ? (s.left / s.all) * 100 : 100;
  const door = `<div class="a fr" style="${at(F)}"></div><div class="a in" style="${at(D - 2)};filter:brightness(${f1(0.12 + 0.88 * clamp((op - 0.5) / 0.3, 0, 1))})">${ROOM}</div><svg class="a" viewBox="0 0 100 100" style="${at(F)};overflow:visible;opacity:${f1(1 - sw)}"><defs>${lg(g("vb"), [[0, "#6c727d"], [0.4, "#f2f4f7"], [1, "#7a808b"]], 'x2="1" y2="0"')}</defs>${bolts}</svg>${sw > 0 ? [6, 5, 4, 3, 2, 1].map((z) => `<div class="a dr eg" style="${leaf};transform:translateX(${f1(z * sw2 * (w ? 1.1 : 2))}px) ${swing}"></div>`).join("") : ""}<div class="a dr" style="${leaf};transform:${swing}"><div class="fc"><i class="gv"></i><i class="lt" style="--a:${f1(share)}%;--g:${share > 0 ? 85 : 0}%"></i><i class="pl"></i>${wheel}</div></div>`;
  return { cls: guardCls(s), vars: `--l:${guardColor(s)}`, body: html`${art(door)}${shade}${foot(t, guardName(t, "House alarm"), guardSays(s, b, w || s.since === undefined ? "" : clockWords(s.since)), s.slides)}` };
};

// ── the key switch of an old alarm panel ─────────────────────────────────

const PLACES = [["Off", "power", -66, 0], ["Home", "house.fill", -23, 1], ["Night", "moon.fill", 23, 4], ["Away", "figure.walk.departure", 66, 2]] as const;

export const keyswitch: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = guardOf(t, { mode: "on", way: "Night" });
  const g = pen();
  // A way the key has no place for points at Away, as the way it turns on to does.
  const place = s.mode === "off" ? 0 : Math.max(1, s.mode === "on" && PLACES.some(([n]) => n === s.way) ? PLACES.findIndex(([n]) => n === s.way) : 3);
  const k = Math.min(1, (b.h - (w ? 0 : 5)) / (w ? 110 : 180));
  const R = (w ? 22.5 : 41) * k;
  const cx = b.w / 2;
  const cy = (w ? 43 : 87) * k;
  const rl = R + (w ? 14 : 18);
  const ang = PLACES[place]![2];
  const lit = place > 0 && !s.gone;
  const color = lit ? guardColor(s) : "#8b909b";
  const L = R * 1.44;
  const bw = R * 0.27;
  const rr = R * 0.37;
  const round = 2 * Math.PI * (R + 2.5);
  const part = (s.mode === "wait" || s.mode === "come") && s.left !== undefined ? s.left / s.all : 1;
  const [x, y] = [f1(cx), f1(cy)];
  const drawn = drawing(b, `<defs>${lg(g("p"), [[0, "#eef0f4"], [0.28, "#a9aeb9"], [0.5, "#d9dce3"], [0.72, "#858b97"], [1, "#c3c8d1"]], 'x2="1" y2="1"')}${rg(g("c"), [[0, "#fbe9b6"], [0.55, "#d6ab55"], [1, "#80591f"]], 'cx=".4" cy=".32" r=".8"')}${lg(g("h"), [[0, "#0d0e11"], [0.16, "#565b67"], [0.36, "#2b2e36"], [0.8, "#1a1c21"], [1, "#000"]], 'x2="1" y2="0"')}${lg(g("s"), [[0, "#fff", 0.55], [1, "#fff", 0.05]])}</defs>
<ellipse cx="${f1(cx + 1)}" cy="${f1(cy + R * 0.14)}" rx="${f1(R * 1.1)}" ry="${f1(R * 1.1)}" fill="#0007"/><circle cx="${x}" cy="${y}" r="${f1(R + 2.5)}" fill="none" stroke="#0a0b0e" stroke-width="${w ? 5 : 7}"/><circle cx="${x}" cy="${y}" r="${f1(R + 2.5)}" fill="none" stroke="${color}" stroke-opacity="${lit ? 1 : 0.35}" stroke-width="${w ? 2.6 : 3.4}" stroke-dasharray="${f1(round * part)} ${f1(round * 1.1)}" transform="rotate(-90 ${x} ${y})"/>
<circle cx="${x}" cy="${y}" r="${f1(R - 1)}" fill="url(#${g("p")})"/>${[0.86, 0.72, 0.58].map((z) => `<circle cx="${x}" cy="${y}" r="${f1(R * z)}" fill="none" stroke="${z === 0.72 ? "#fff" : "#000"}" stroke-opacity="${z === 0.72 ? 0.22 : 0.1}" stroke-width=".8"/>`).join("")}<circle cx="${x}" cy="${f1(cy + R * 0.03)}" r="${f1(R * 0.52)}" fill="#0006"/><circle cx="${x}" cy="${y}" r="${f1(R * 0.49)}" fill="url(#${g("c")})" stroke="#4b3411" stroke-width=".8"/><circle cx="${f1(cx + R * 0.05)}" cy="${f1(cy + rr * 0.95 + R * 0.06)}" r="${f1(rr)}" fill="none" stroke="#0007" stroke-width="${w ? 2 : 3}"/><circle cx="${x}" cy="${f1(cy + rr * 0.95)}" r="${f1(rr)}" fill="none" stroke="#5d626e" stroke-width="${w ? 2 : 3.2}"/><circle cx="${x}" cy="${f1(cy + rr * 0.95)}" r="${f1(rr)}" fill="none" stroke="#f3f5f8" stroke-width="${w ? 0.9 : 1.5}"/>
<g transform="translate(${x} ${y}) rotate(${f1(ang)})"><rect x="${f1(-bw / 2 + R * 0.07)}" y="${f1(-L / 2 + R * 0.12)}" width="${f1(bw)}" height="${f1(L)}" rx="${f1(bw * 0.42)}" fill="#0006"/><rect x="${f1(-bw / 2)}" y="${f1(-L / 2)}" width="${f1(bw)}" height="${f1(L)}" rx="${f1(bw * 0.42)}" fill="url(#${g("h")})" stroke="#000" stroke-opacity=".6" stroke-width=".8"/><rect x="${f1(-bw * 0.3)}" y="${f1(-L * 0.46)}" width="${f1(bw * 0.17)}" height="${f1(L * 0.9)}" rx="${f1(bw * 0.08)}" fill="url(#${g("s")})"/><rect x="${f1(-bw * 0.2)}" y="${f1(-L * 0.44)}" width="${f1(bw * 0.4)}" height="${f1(L * 0.24)}" rx="${f1(bw * 0.2)}" fill="${lit ? color : "#fff"}"/></g>`);
  const places = PLACES.map(([name, icon, a, bit], i) => {
    if (bit > 0 && (s.can & bit) === 0) return nothing;
    const sin = Math.sin(a / 57.3);
    const left = cx + rl * (w ? 1 : 1.02 + 0.15 * Math.abs(sin)) * sin;
    return html`<div class=${`p sub${i === place && !s.gone ? " o" : ""}`} style=${`left:${f1(left)}px;top:${f1(cy - rl * Math.cos(a / 57.3))}px`}>${w ? t.symbol(icon, 12) : name}</div>`;
  });
  return { cls: guardCls(s), vars: `--l:${color}`, body: html`${drawn}${places}${foot(t, guardName(t, "Cabin alarm"), guardSays(s, b), s.slides)}` };
};

// ── the dog of the house ─────────────────────────────────────────────────

const SITS = "M71 7C74 4 78 6 79 10L83 24C88 26 92 29 95 33L109 38C113 39.500 114 43 112 46L109 50C107 53 103 54 98 54L91 55C88 58 87 62 87.500 66C90 74 90.500 82 90 90L91 109C95 110 98 112 98 116C98 118 97 119 95 119H81C79 119 78 118 78 116L76 98C74 102 72 106 72 109C77 109 81 112 81 116C81 118 80 119 78 119H37C27 119 20 111 20 100C20 84 28 74 38 64C47 55 54 47 57 37C58 30 60 25 63 22L62 11C62 7 67 4 71 7Z";

export const guarddog: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = guardOf(t, { mode: "on", way: "Night" });
  const g = pen();
  const up = s.gone || s.mode !== "off";
  const ring = s.mode === "ring";
  const [w0, h0, low] = [b.w, b.h, b.low];
  const fl = h0 - (w ? 39 : 53);
  const k = low ? h0 / 118 : up ? Math.min((fl - (w ? 3 : 5)) / 115, w0 / (ring ? 152 : 122)) : Math.min(w0 / 140, fl / 84);
  const dx = low ? 6 : (w0 - (up ? (ring ? 142 : 112) : 128) * k) / 2 + (up ? 2 * k : 0);
  const dy = low ? h0 - 119 * k : up ? fl - 117 * k : fl - 115 * k;
  const moon = `<circle cx="${f1(dx + 58 * k)}" cy="${f1(dy + 42 * k)}" r="${f1(46 * k)}" fill="url(#${g("m")})"/><circle cx="${f1(dx + 58 * k)}" cy="${f1(dy + 42 * k)}" r="${f1(35 * k)}" fill="#f6ead0"/><g fill="#d9c8a4" opacity=".55"><circle cx="${f1(dx + 40 * k)}" cy="${f1(dy + 26 * k)}" r="${f1(6 * k)}"/><circle cx="${f1(dx + 34 * k)}" cy="${f1(dy + 48 * k)}" r="${f1(4 * k)}"/><circle cx="${f1(dx + 56 * k)}" cy="${f1(dy + 15 * k)}" r="${f1(3 * k)}"/></g>`;
  const fire = `<ellipse cx="${f1(dx + 66 * k)}" cy="${f1(dy + 88 * k)}" rx="${f1(105 * k)}" ry="${f1(80 * k)}" fill="url(#${g("f")})"/>`;
  const sit = `<path d="M24 100C10 100 2 108 -3 116C-5 120 1 121 6 118C14 113 22 114 30 116Z" fill="url(#${g("c")})"/><path d="${SITS}" fill="url(#${g("c")})"/><path d="M40 118C34 104 40 86 56 82C68 80 76 88 74 100C73 106 68 110 60 110" fill="#000" opacity=".16"/><path d="M56 82C68 80 76 88 74 100" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="1.600"/><path d="M80 116L78 92" stroke="#000" stroke-opacity=".3" stroke-width="1.500" fill="none"/>
<path d="M67 26C64 20 64 13 67 10C71 12 73 18 74 24Z" fill="#2a1710" opacity=".75"/><path d="M95 33L109 38C113 39.500 114 43 112 46L109 50C107 53 103 54 98 54L90 55C86 48 87 38 95 33Z" fill="#2a1710" opacity=".5"/><path d="M106 37.500C110 37.500 114 40 113 43.500C112 46 107 46 105.500 42.500C104.500 40 104.500 37.500 106 37.500Z" fill="#120b08"/><ellipse cx="88.500" cy="35.500" rx="2.900" ry="2.700" fill="#130b07"/><circle cx="89.500" cy="34.600" r=".95" fill="#fff"/>
${ring ? '<path d="M96 48L112 46L105 57C101 60 96 58 95 54Z" fill="#5a0d14"/><path d="M99 53C102 52 105 53 106 55C103 58 99 57 98 55Z" fill="#ff8f86"/>' : '<path d="M108 48C103 50.500 99 50 95 47.500" fill="none" stroke="#120b08" stroke-width="1.500" stroke-linecap="round"/>'}<path d="M57 45C63 55 74 60 87 59L87.500 66C73 67 60 61 53 52Z" fill="${guardColor(s)}"/><circle cx="79" cy="68" r="4.300" fill="#ffd98a" stroke="#8a5a1d" stroke-width=".8"/>`;
  const lie = `<ellipse cx="66" cy="111" rx="66" ry="11" fill="#0000004d"/><path d="M4 104C4 97 28 93 66 93S128 97 128 104S104 117 66 117S4 111 4 104Z" fill="#7b2f2c"/><path d="M4 104C4 97 28 93 66 93S128 97 128 104C120 110 100 112 66 112S12 110 4 104Z" fill="#a8473f"/>
<path d="M16 100C10 84 22 64 44 58C66 52 88 60 97 76C102 86 100 98 92 104C70 109 34 109 16 100Z" fill="url(#${g("c")})"/><path d="M20 100C24 82 38 74 52 78C64 82 66 96 58 105C44 107 28 105 20 100Z" fill="#000" opacity=".13"/><path d="M52 78C64 82 66 96 58 105" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="1.600"/>
<path d="M14 98C12 107 34 111 60 109C68 108 70 103 64 101C48 103 30 102 22 94Z" fill="#8a5230"/><path d="M92 70C90 62 92 55 97 51C103 58 105 66 104 74Z" fill="#6d3f24"/><path d="M74 78C78 68 92 66 101 72C106 76 112 84 121 88C126 90 128 95 125 99C122 103 112 104 102 104C86 106 72 102 71 92C71 86 72 82 74 78Z" fill="url(#${g("h")})"/><path d="M76 84C69 74 66 62 70 53C79 57 89 65 93 74C90 82 83 87 76 84Z" fill="#8a5230"/><path d="M78 80C73 72 71 64 72 59C79 63 85 69 88 75C86 80 82 82 78 80Z" fill="#4a2817"/><path d="M119 87C124 87 128 91 127 94.500C125 97 120 96 118.500 92.500C117.500 90 117.500 87.500 119 87Z" fill="#160d09"/><path d="M99 84.500C101.500 87 105 87.500 108 86" fill="none" stroke="#1d110b" stroke-width="1.900" stroke-linecap="round"/><path d="M122 99C116 101 110 101 106 99" fill="none" stroke="#1d110b" stroke-opacity=".7" stroke-width="1.300" stroke-linecap="round"/>`;
  const sleep = low ? "" : [[100, 56, 11, 0.75], [112, 42, 15, 0.45]].map(([x, y, q, o]) => `<path d="M${x} ${y}h${f1(q! * 0.6)}l${f1(-q! * 0.6)} ${f1(q! * 0.72)}h${f1(q! * 0.6)}" fill="none" stroke="#fff" stroke-opacity="${o}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`).join("");
  const barks = ring && !low ? [0, 1, 2].map((i) => `<path d="M${118 + i * 7} ${38 - i * 4}Q${125 + i * 8} 48 ${118 + i * 7} ${58 + i * 4}" fill="none" stroke="#fff" stroke-opacity="${f1(0.9 - i * 0.2)}" stroke-width="3" stroke-linecap="round"/>`).join("") : "";
  const floor = low || !up ? "" : `<path d="M0 ${f1(fl - (w ? 2 : 3))}H${f1(w0)}V${f1(h0)}H0z" fill="${ring ? "#5c0c18" : "#0a0f22"}"/><path d="M0 ${f1(fl - (w ? 2 : 3))}H${f1(w0)}" stroke="#fff" stroke-opacity=".12"/>`;
  const picture = drawing(b, `<defs>${lg(g("b"), ring ? [[0, "#e8463a"], [1, "#7c1120"]] : up ? [[0, "#1b2a58"], [1, "#0f1630"]] : [[0, "#4a2c1a"], [1, "#1c130e"]])}${rg(g("m"), [[0.5, "#ffe9bd", 0.55], [1, "#ffe9bd", 0]])}${rg(g("f"), [[0, "#ffae5c", 0.55], [1, "#ff9a45", 0]])}${lg(g("c"), up ? [[0, "#c98a52"], [0.45, "#8a5330"], [1, "#4d2b1a"]] : [[0, "#c78550"], [1, "#7b4527"]], 'x1=".9" y1="0" x2=".1" y2="1"')}${lg(g("h"), [[0, "#d8975c"], [1, "#9a5e37"]])}</defs><rect width="${f1(w0)}" height="${f1(h0)}" fill="url(#${g("b")})"/>${ring ? "" : up ? moon : fire}${floor}<g transform="translate(${f1(dx)} ${f1(dy)}) scale(${k.toFixed(3)})">${up ? `${sit}${barks}` : lie + sleep}</g>`);
  const watching = ["On watch", ...(s.way === "On" ? [] : [`On watch, ${s.way.toLowerCase()}`])];
  const words = s.gone || s.mode === "ring" || s.mode === "wait" || s.mode === "come" ? guardSays(s, b) : up ? (w || (low && w0 < 240) ? ["On watch"] : watching.reverse()) : w || (low && w0 < 240) ? ["Asleep"] : ["Off, the dog sleeps", "Asleep"];
  if (low) {
    const left = 136 * k + 12;
    const slides = s.slides && w0 > 240;
    return { cls: guardCls(s), body: html`${picture}<div class="pad r" style=${`padding-left:${f1(left)}px`}><div class="col sp">${two(w, guardName(t, "Studio"), words, w0 - left - (w ? 10 : 14) - (slides ? 41 : 0))}</div>${slides ? chevrons(t) : nothing}</div>` };
  }
  return { cls: guardCls(s), body: html`${picture}${shade}${foot(t, guardName(t, "Studio"), words, s.slides)}` };
};

export const SAFETY_ALARM_STYLES = `
.k-steelsafe{background:linear-gradient(160deg,#3d424c,#1d2025 75%)!important}.k-steelsafe.ring{background:linear-gradient(160deg,#e8463a,#7c1120)!important}.k-steelsafe .a{position:absolute;left:50%;border-radius:50%}
.k-steelsafe .fr{background:conic-gradient(from 20deg,#5a606b,#23262c,#767d89,#2a2d34,#565c67,#1f2227,#6a717d,#2c3037,#5a606b);box-shadow:0 5px 16px #000a,inset 0 0 0 1px #ffffff40}
.k-steelsafe .in{background:radial-gradient(circle at 60% 45%,#ffe2a6,#d58f35 38%,#4d2c12 78%);box-shadow:inset 0 0 16px #000c;overflow:hidden}
.k-steelsafe .dr{transform-origin:2% 50%}.k-steelsafe .eg{border-radius:50%;background:linear-gradient(#8b919d,#3a3e47 60%,#24272d);box-shadow:inset 0 0 0 1px #0006}
.k-steelsafe .fc{position:absolute;inset:0;border-radius:50%;background:conic-gradient(from 40deg,#aeb4be,#6d737e 9%,#d7dbe2 18%,#7b818c 30%,#a7adb8 42%,#626873 52%,#ced2da 64%,#777d88 78%,#b8bdc7 90%,#aeb4be);box-shadow:inset 0 0 0 1px #ffffff70,inset 0 -6px 14px #0006}
.k-steelsafe .fc i{position:absolute;border-radius:50%}.k-steelsafe .gv{inset:13%;background:#22252b;box-shadow:0 1px 0 #ffffff90}.k-steelsafe .lt{inset:14.5%;background:conic-gradient(var(--l) var(--a),#ffffff1c 0);box-shadow:0 0 10px color-mix(in srgb,var(--l) var(--g),transparent)}
.k-steelsafe .pl{inset:19%;background:conic-gradient(from -30deg,#3c414b,#5a606c 12%,#2e323a 26%,#474d58 40%,#656b77 52%,#31353e 66%,#4d535f 82%,#3c414b);box-shadow:inset 0 2px 7px #000a}
.k-keyswitch{background:linear-gradient(155deg,#474c57,#262930 55%,#1b1d22)!important}.k-keyswitch.ring{background:linear-gradient(155deg,#e8463a,#7c1120)!important}.k-keyswitch .p{position:absolute;transform:translate(-50%,-50%);white-space:nowrap;color:#ffffffb0;display:grid;place-items:center;overflow:visible;text-shadow:none}.k-keyswitch .p.o{color:#fff;font-weight:700}
.k-guarddog{background:#1a1613!important}`;
