// A look of what a player can start: a radio dial.

import { html, nothing } from "lit";
import { type LiveStill, clamp } from "../kit.js";
import { called, f1, ground, nameIn, partPicture, picksOf, playingPick, sampleTrack, sizeFor, trackIn, words } from "./music-kit.js";

const PLAIN = new Set(["the", "radio"]);
/** The word on the glass for a station: "Harbor" for "Harbor radio", the first
 * of its name that no other station has. */
export function tellingWord(names: readonly string[], i: number): string {
  const parts = names.map((name) => name.trim().split(/\s+/));
  const mine = parts[i]!;
  return mine.find((word) => word.length > 2 && !PLAIN.has(word.toLowerCase()) && parts.filter((words) => words.includes(word)).length === 1) ?? mine[0]!;
}

// ── a radio dial ─────────────────────────────────────────────────────────

const STATIONS = ["News", "Classics", "Jazz", "Harbor", "Talk", "Kids"];

export const tunerdial: LiveStill = (t) => {
  const s = trackIn(t, sampleTrack(3, 34, 88));
  const { watch: w, w: B, h: H, rows } = t.box;
  const list = t.sample ? STATIONS : picksOf(t, "picks", 6);
  const now = t.sample ? 3 : playingPick(t.entity, list);
  const lit = s.playing;
  // Two and three rows have the glass alone.
  const low = !w && rows <= 3;
  const m = w ? 6 : 10;
  const gw = B - 2 * m;
  const gh = low ? H - 2 * m : w ? H - 44 : H - 60;
  const n = list.length;
  const pad = w ? 16 : 32;
  const x = (share: number) => pad + (gw - 2 * pad) * share;
  const at = (i: number) => (n < 2 ? 0.5 : i / (n - 1));
  const count = n < 2 ? 20 : (n - 1) * 5;
  // On two rows the marks are lower, clear of the names.
  const flat = low && gh < 45;
  const foot = gh - (w ? 7 : flat ? 5 : 9);
  const long = (i: number) => (n === 0 ? false : n === 1 ? i === 10 : i % 5 === 0 && i >= 0 && i <= count);
  const marks = Array.from({ length: count + 5 }, (_, k) => k - 2).map((i) => `<path d="M${f1(x(i / count))} ${foot}v${(long(i) ? -11 : -6) * (flat ? 0.6 : 1)}" stroke="${lit ? (long(i) ? "#4b2a0c" : "#6b431bb0") : "#ffffff40"}" stroke-width="${long(i) ? 2 : 1.2}"/>`).join("");
  // A name may be as wide as its place on the glass, and the outer two no wider
  // than to its edge.
  const each = Math.min(62, n < 2 ? 200 : ((gw - 2 * pad) / (n - 1)) - 3, 2 * pad + 6);
  // None of the saved ones plays: the needle rests before the first.
  const share = now >= 0 ? at(now) : -2 / count;
  const room = B - (w ? 18 : 28) - (w ? 28 : 36) - (w ? 7 : 10);
  const name = lit ? called(t, "Kitchen") : nameIn(t, "Kitchen", room);
  const first = !lit ? name : now >= 0 ? (t.sample ? "Harbor radio" : list[now]!) : s.title || name;
  const second = lit ? (first === name ? "Playing" : name) : n === 0 && !s.gone ? "Pick stations" : s.word;
  // The glass alone says in words only what it cannot show.
  const note = low ? (s.gone ? s.word : n === 0 ? "Pick stations" : "") : "";
  return {
    vars: `--c:${t.face.color}`,
    cls: s.gone ? "gone" : lit ? "on" : "",
    body: html`<div class="gs" style=${`left:${m}px;top:${m}px;width:${f1(gw)}px;height:${f1(gh)}px`}><div class="lit"></div>
        ${partPicture(gw, gh, `<path d="M6 ${foot}H${gw - 6}" stroke="${lit ? "#4b2a0c" : "#ffffff40"}" stroke-width="1.200"/>${marks}`)}
        ${w || note !== "" ? nothing : list.map((_, i) => { const said = t.sample ? list[i]! : tellingWord(list, i); return html`<div class=${`st${i === now ? " o" : ""}`} style=${`left:${f1(x(at(i)))}px;top:${flat ? 2 : low ? 4 : 9}px;font-size:${sizeFor(said, each + 5, 12.5, 7.5)}px`}>${said}</div>`; })}
        ${note === "" ? nothing : html`<div class="nt">${note}</div>`}
        ${s.gone && now < 0 ? nothing : html`<div class="nd" style=${`left:${f1(x(share))}px;top:${w ? 5 : flat ? 17 : low ? 21 : 28}px`}></div>`}<div class="gl"></div></div>
      ${low ? nothing : html`<div class="pad" style=${`padding:0 ${w ? 9 : 14}px ${w ? 5 : 9}px`}><div class="end row"><div class="col sp">${words(t, "nm", first, room)}${words(t, "sub", second, room)}</div><div class="kb" style=${`width:${w ? 28 : 36}px;height:${w ? 28 : 36}px;transform:rotate(${f1(-130 + clamp(share, 0, 1) * 260)}deg)`}><i></i></div></div></div>`}`,
  };
};

export const PICKS_STYLES = `
${ground("tunerdial", "linear-gradient(#34302d,#1c1a19)")}
.k-tunerdial .gs{position:absolute;overflow:hidden;border-radius:13px;background:linear-gradient(#4a4238,#38322b);box-shadow:inset 0 2px 5px #000a,0 1px 0 #ffffff26}.wx .k-tunerdial .gs{border-radius:10px}
.k-tunerdial .lit{position:absolute;inset:0;background:radial-gradient(75% 130% at 50% 45%,#ffeec2,#fbc672 55%,#d98a35);opacity:0}.k-tunerdial.on .lit{opacity:1}
.k-tunerdial .st{position:absolute;transform:translateX(-50%);white-space:nowrap;line-height:15px;font-weight:600;color:#ffffff8c}.k-tunerdial.on .st{color:#5b3512c8}.k-tunerdial.on .st.o{color:#2b1605}
.k-tunerdial .nt{position:absolute;left:0;right:0;top:7px;text-align:center;font-size:12.5px;line-height:15px;font-weight:600;color:#ffffffc8}.k-tunerdial.on .nt{color:#2b1605}
.k-tunerdial .nd{position:absolute;bottom:0;border-radius:2px 2px 0 0;width:3px;margin-left:-1.5px;background:linear-gradient(90deg,#ff5a3c,#c51f10);box-shadow:2px 1px 3px #0007}.k-tunerdial:not(.on) .nd{filter:saturate(.5) brightness(.7)}
.k-tunerdial .gl{position:absolute;inset:0;background:linear-gradient(174deg,#ffffff42,#ffffff0a 38%,transparent 39%)}
.k-tunerdial .kb{flex:none;border-radius:50%;background:conic-gradient(#a9a49c,#efeae1,#8d877f,#d9d3c9,#77716a,#efeae1,#a9a49c);box-shadow:0 4px 9px #000a,inset 0 0 0 1px #ffffff66;position:relative}
.k-tunerdial .kb i{position:absolute;left:50%;top:4px;width:3px;height:32%;margin-left:-1.5px;border-radius:2px;background:#4a2d14}`;
