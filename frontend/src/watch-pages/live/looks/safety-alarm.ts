// The still of the alarm as a key switch. The mock's drawing is "sa3key" in
// tiles/safety.js.

import { html, nothing } from "lit";
import { type LiveStill } from "../kit.js";
import { drawing, f1, foot, guardCls, guardColor, guardName, guardOf, guardSays, lg, pen, rg } from "./safety-kit.js";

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
  const part = s.share ?? 1;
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

export const SAFETY_ALARM_STYLES = `
.k-keyswitch{background:linear-gradient(155deg,#474c57,#262930 55%,#1b1d22)!important}.k-keyswitch.ring{background:linear-gradient(155deg,#e8463a,#7c1120)!important}.k-keyswitch .p{position:absolute;transform:translate(-50%,-50%);white-space:nowrap;color:#ffffffb0;display:grid;place-items:center;overflow:visible;text-shadow:none}.k-keyswitch .p.o{color:#fff;font-weight:700}`;
