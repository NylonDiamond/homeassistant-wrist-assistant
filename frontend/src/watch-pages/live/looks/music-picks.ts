// Looks of what a player can start: a radio dial, a jukebox, a set list, a crate
// of records, and a music box.

import { type TemplateResult, html, nothing } from "lit";
import { type LiveStill, artId, clamp, numberOf } from "../kit.js";
import { textOf } from "../words.js";
import { RAD, called, coverOf, drawnCover, f1, fits, ground, isUnknownPick, nameIn, ownColor, partPicture, picksOf, picture, playingPick, roomIn, sampleTrack, sizeFor, trackCls, trackIn, words } from "./music-kit.js";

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

// ── a jukebox ────────────────────────────────────────────────────────────

const FAVORITES = [["Sunday jazz", 5], ["Dinner", 9], ["Party", 7], ["Kids songs", 6]] as const;

export const jukebox: LiveStill = (t) => {
  const s = trackIn(t, sampleTrack(3, 44, 88));
  const { watch: w, w: B, h: H } = t.box;
  const all = t.sample ? FAVORITES.map(([name]) => name as string) : picksOf(t, "picks", 4);
  const now = t.sample ? 0 : playingPick(t.entity, all);
  // Beside the arch where the tile is wide, under it where it is high.
  const beside = B > H * 1.2;
  const cw = beside ? Math.min(B * 0.37, H * 0.86) : B;
  const m = beside ? 6 : 7;
  const R = cw / 2 - m;
  const a = w ? 5 : 7;
  const tube = (o: number, c: string, light: string) => {
    const r = R - o;
    const path = `M${f1(m + o)} ${f1(H + 6)}V${f1(m + R)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(cw - m - o)} ${f1(m + R)}V${f1(H + 6)}`;
    return `<path d="${path}" fill="none" stroke="${c}" stroke-width="${a}"/><path d="${path}" fill="none" stroke="${light}" stroke-width="${a * 0.3}" opacity=".9"/>`;
  };
  const q = a * 2.45;
  const wr = R - q - a * 0.4;
  const wt = m + q + a * 0.4;
  const wx = cw / 2 - wr;
  const wb = beside ? H - m - 2 : m + R + (w ? 0 : 3);
  const top = beside ? (w ? 7 : 12) : wb + (w ? 6 : 9);
  const left = beside ? cw + 4 : wx;
  const right = beside ? (w ? 8 : 12) : wx;
  const from = w ? clamp(now - 1, 0, Math.max(0, all.length - 3)) : 0;
  const most = w ? 3 : 4;
  const px = B - left - right - (w ? 14 : 16);
  const shown = all.slice(from, from + most);
  const strips = Array.from({ length: most }, (_, i) => shown[i]);
  // The picture of a favorite is in Home Assistant's library, which the drawing
  // does not have: the song's cover, else the letter of its name.
  const marked = all[now];
  const face = t.sample ? drawnCover(5) : marked === undefined || (s.playing && s.picture !== undefined) ? coverOf(t, s.picture, wr)
    : html`<div class="lt" style=${`background:${ownColor(marked)};font-size:${f1(Math.min(wr, wb - wt) * 0.95)}px`}>${[...marked][0]!.toUpperCase()}</div>`;
  return {
    cls: trackCls(s),
    body: html`${picture(t.box, `<g class="tb">${tube(a / 2, "#f29a2e", "#ffe7a8")}${tube(a / 2 + a * 1.25, "#d8362f", "#ffb3a0")}</g>`)}
      <div class="wn" style=${`left:${f1(wx)}px;top:${f1(wt)}px;width:${f1(wr * 2)}px;height:${f1(wb - wt)}px;border-radius:${f1(wr)}px ${f1(wr)}px 8px 8px`}>${s.gone ? nothing : html`<div class="cv" style=${`opacity:${s.playing ? 1 : 0.35}`}>${face}</div>`}${s.gone ? html`<div class="aw" style=${`font-size:${sizeFor(s.word, wr * 2 - 8, 12.5)}px`}>${s.word}</div>` : nothing}</div>
      <div class="sps" style=${`left:${f1(left)}px;right:${f1(right)}px;top:${f1(top)}px;bottom:${w ? 7 : 11}px;gap:${w ? 4 : 5}px`}>${strips.map((name, i) => {
        // Fewer favorites are fewer strips, as high as with four.
        if (name === undefined && all.length > 0) return html`<div class="no"></div>`;
        const on = name !== undefined && from + i === now;
        const said = name ?? (i > 0 || s.gone ? "" : "Pick favorites");
        const room = px - (on ? 8 + (w ? 11 : 13) : 0);
        return html`<div class=${on ? "o" : ""}>${words(t, "nm sp", said, room)}${on ? t.symbol(s.playing ? "pause.fill" : "play.fill", w ? 11 : 13) : nothing}</div>`;
      })}</div>`,
  };
};

// ── a set list ───────────────────────────────────────────────────────────

const LIST = ["Golden Hour", "Slow Tide", "Late Night Drive", "Morning Coffee", "Green Room"];
/** How long the pen lines of songs with no known name are. */
const BLANKS = [0.62, 0.48, 0.7, 0.55, 0.66];

export const setlist: LiveStill = (t) => {
  const s = trackIn(t, sampleTrack(3, 40, 41));
  const { watch: w, w: B, h: H } = t.box;
  const m = w ? 8 : 11;
  const [pt, ps, pb] = w ? [6, 12, 4] : [20, 14, 11];
  const lean = w ? 7 : 14;
  const head = w ? 0 : 21;
  const high = H - 2 * lean - pt - pb - head;
  const most = w ? 3 : Math.min(5, Math.floor(high / 32));
  const px = B - 2 * m - 2 * ps - (s.something && !s.playing ? (w ? 18 : 20) : 0);
  const name = nameIn(t, "Living Room", B - 2 * m - 2 * ps);
  // The names in the list come from the player when a phone asks. Its states
  // only say where in it the song is, so the others are lines with no name.
  const queue = { at: numberOf(t.entity, "queue_position"), size: numberOf(t.entity, "queue_size") };
  const shared = textOf(t.entity, "active_queue") !== undefined || t.entity?.attributes?.mass_player_type !== undefined;
  type Row = { said: string | undefined; past: boolean; now: boolean };
  let rows: Row[];
  let note = "";
  if (t.sample) {
    const from = w ? 1 : clamp(2 - Math.floor(most / 2), 0, LIST.length - most);
    rows = LIST.slice(from, from + most).map((said, j) => ({ said, past: from + j < 2, now: from + j === 2 }));
  } else if (!s.something) {
    rows = [];
    note = s.word === "Nothing playing" ? "Nothing next" : s.word;
  } else {
    const known = queue.at !== undefined && queue.size !== undefined && queue.size >= queue.at && queue.at >= 1;
    const at = known ? queue.at! - 1 : 0;
    const size = known ? queue.size! : shared ? most : 1;
    const from = clamp(at - Math.floor(most / 2), 0, Math.max(0, size - most));
    rows = Array.from({ length: Math.min(most, size) }, (_, j) => ({ said: from + j === at ? s.title || "Playing" : undefined, past: from + j < at, now: from + j === at }));
    // A station has no list at all: its name says enough.
    if (!known && !shared && s.length !== undefined) note = "This player does not share its list";
  }
  const full = w ? 13 : 14.5;
  const row = (one: Row, j: number): TemplateResult => {
    if (one.said === undefined) return html`<div class=${`rw${one.past ? " p" : ""}`}><i class="bl" style=${`width:${f1(px * BLANKS[j % BLANKS.length]!)}px`}></i></div>`;
    return html`<div class=${`rw${one.past ? " p" : ""}`}><div class="wd">${one.now ? html`<svg class="mk" viewBox="0 0 100 22" preserveAspectRatio="none" aria-hidden="true"><path d="M0 12Q30 9.500 52 11T100 10" stroke=${s.playing ? "#ffd83d" : "#d9d6ca"} stroke-width="19" fill="none"></path></svg>` : nothing}${words(t, "nm", one.said, px)}${one.past ? html`<svg class="pn" viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true"><path d="M0 8Q28 3 50 6T100 4" stroke="#1d1c1a" stroke-width="2" fill="none" vector-effect="non-scaling-stroke"></path></svg>` : nothing}</div>${one.now && !s.playing ? html`<div class="ps">${t.symbol("pause.fill", w ? 12 : 13)}</div>` : nothing}</div>`;
  };
  return {
    cls: trackCls(s),
    body: html`<div class="pp" style=${`left:${m}px;right:${m}px;top:${lean}px;bottom:${lean}px;padding:${pt}px ${ps}px ${pb}px`}>${w && s.something ? nothing : words(t, "sub", name, B - 2 * m - 2 * ps, "color:#1d1c1aa8;flex:none;margin-bottom:5px")}${rows.map(row)}${note === "" ? nothing
        : html`<div class="rw" style=${s.something ? "flex:2" : ""}><div class=${s.something ? "sub" : "nm"} style=${s.something ? `color:#1d1c1aa8;white-space:normal` : `font-size:${sizeFor(note, px, full)}px`}>${w && s.something ? "It does not share its list" : note}</div></div>`}</div>
      ${w ? nothing : html`<div class="tp" style="top:7px;transform:rotate(1.5deg)"></div><div class="tp" style="bottom:7px;transform:rotate(-2deg)"></div>`}`,
  };
};

// ── a crate of records ───────────────────────────────────────────────────

const RECORDS = [["Slow morning", 2], ["Beach day", 6], ["Night drive", 3], ["Focus", 4], ["Party", 7], ["Dinner", 9], ["Rainy day", 8]] as const;

export const recordcrate: LiveStill = (t) => {
  const s = trackIn(t, sampleTrack(0, 36, 40));
  const { watch: w, w: B, h: H } = t.box;
  const list = t.sample ? RECORDS.map(([name]) => name as string) : picksOf(t, "picks", 12);
  const now = t.sample ? 1 : playingPick(t.entity, list);
  const front = Math.max(0, now);
  const wh = w ? 34 : 50;
  const z = Math.min(H - wh - (w ? 4 : 0) + (w ? 6 : 4), B - 28);
  const fan = B > H * 1.6;
  const dx = z * 0.52;
  const top = (w ? 16 : 26) + (fan ? (w ? 2 : 4) : 0);
  const out = now >= 0 && s.playing;
  const sleeve = (name: string, k: number): TemplateResult | typeof nothing => {
    const d = k - front;
    const q = Math.abs(d);
    if (fan ? q > 4 : d < 0 || d > 3) return nothing;
    const move = fan ? `translate(${f1(d === 0 ? 0 : Math.sign(d) * (dx + (q - 1) * dx * 0.62))}px,${q > 0 ? (w ? 5 : 8) : 0}px) scale(${(1 - Math.min(q, 3) * 0.08).toFixed(3)})` : `translateY(${f1(d * (w ? -4.5 : -8))}px) scale(${(1 - d * 0.07).toFixed(3)})`;
    // Only the front one shows its name: of the others there is just an edge.
    const px = z - (w ? 10 : 18);
    const lines = name.split(/\s+/);
    const size = Math.min(z * 0.2, ...lines.map((line) => sizeFor(line, px, z * 0.2, 7)));
    return html`<div class="sl" style=${`left:${f1((B - z) / 2)}px;top:${top}px;width:${f1(z)}px;height:${f1(z)}px;z-index:${20 - (fan ? q : k - front)};transform-origin:50% ${fan ? 100 : 0}%;transform:${move}`}>${d === 0 && out ? html`<div class="dc" style=${`transform:translate${fan ? "Y(-19%)" : "X(34%)"}`}></div>` : nothing}<div class="cv">${t.sample ? drawnCover(RECORDS[k]![1]) : html`<div class="cvr own" style=${`background:${ownColor(name)}`}><u></u>${d === 0 ? html`<b style=${`font-size:${f1(size)}px;left:${w ? 5 : 9}px;top:${w ? 4 : 8}px`}>${lines.slice(0, 2).map((line) => html`<span>${line}</span>`)}</b>` : nothing}</div>`}<i style=${`opacity:${q > 0 ? Math.min(0.68, 0.3 + q * 0.13) : 0}`}></i></div></div>`;
  };
  const room = t.sample ? "Office" : roomIn(t);
  const px = B - (w ? 18 : 28);
  const under = s.gone ? s.word : list.length === 0 ? "Pick records" : now < 0 || !s.something ? "Tap to play" : !s.playing ? "Paused" : w || room === undefined || /['\u2019]/.test(room) ? "Playing" : fits(px, 12.5, `Playing in the ${room.toLowerCase()}`, "Playing");
  return {
    cls: `${trackCls(s)}${out ? " on" : ""}`,
    body: html`${list.map(sleeve)}<div class="wd" style=${`height:${wh}px`}><div class="pad" style=${`padding:0 ${w ? 9 : 14}px;justify-content:center`}>${words(t, "nm", list[front] ?? nameIn(t, "Records", px), px)}${words(t, "sub", under, px)}</div></div>`,
  };
};

// ── a music box ──────────────────────────────────────────────────────────

const PINS = [2, 7, 0, 10, 4, 8, 1, 5, 11, 3, 6, 9, 12, 2, 8, 5, 0, 10, 3, 7, 12, 1, 6, 9, 4, 11];

export const musicbox: LiveStill = (t) => {
  const s = trackIn(t, sampleTrack(0, 18, 40));
  const { watch: w, w: B, h: H } = t.box;
  const id = artId("box");
  // The end of the music is kept by the integration and in no state: only the
  // sample has minutes.
  const minutes = t.sample ? 25 : 0;
  const x0 = w ? 8 : 12;
  const cw = B * (w ? 0.62 : 0.64);
  const ch = H * (w ? 0.32 : 0.34);
  const kx = B - (w ? 17 : 27);
  const ky = x0 + ch / 2 + (w ? 0 : 3);
  const kr = w ? 11.5 : 19;
  const nT = w ? 9 : 13;
  const tw = cw / nT;
  const ph = ch * 1.5;
  const ty = x0 + ch - 1;
  const tl = H * (w ? 0.12 : 0.13);
  const pins = (off: number) => PINS.map((c, j) => {
    if (c >= nT) return "";
    const [x, y] = [x0 + (c + 0.5) * tw, x0 + off + ((j + 0.5) * ph) / PINS.length];
    return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${w ? 1.2 : 1.7}" fill="#5a3a10"/><circle cx="${f1(x - 0.6)}" cy="${f1(y - 0.8)}" r="${w ? 0.8 : 1.1}" fill="#fff0bd"/>`;
  }).join("");
  const teeth = Array.from({ length: nT }, (_, j) => `<path d="M${f1(x0 + j * tw + 0.8)} ${f1(ty + tl)}L${f1(x0 + j * tw + tw * 0.25)} ${f1(ty)}h${f1(tw * 0.5)}L${f1(x0 + (j + 1) * tw - 0.8)} ${f1(ty + tl)}z" fill="url(#${id}t)"/>`).join("");
  const wing = (k: number) => {
    const y = (n: number) => f1(ky + k * n);
    const root = y(w ? 1 : 4);
    return `<path fill-rule="evenodd" d="M${f1(kx)} ${root}C${f1(kx - kr * 0.7)} ${y(kr * 0.5)} ${f1(kx - kr * 0.95)} ${y(kr * 1.5)} ${f1(kx)} ${y(kr * 1.55)}S${f1(kx + kr * 0.7)} ${y(kr * 0.5)} ${f1(kx)} ${root}zM${f1(kx)} ${y(kr * 0.62)}C${f1(kx + kr * 0.3)} ${y(kr * 0.8)} ${f1(kx + kr * 0.4)} ${y(kr * 1.2)} ${f1(kx)} ${y(kr * 1.22)}S${f1(kx - kr * 0.3)} ${y(kr * 0.8)} ${f1(kx)} ${y(kr * 0.62)}z" fill="url(#${id}k)"/>`;
  };
  const turn = Math.cos(minutes * 14.4 * RAD);
  const picks = t.option("picks");
  const wanted = Array.isArray(picks) && picks.length > 0 ? String(picks[0]) : undefined;
  // A tune that the player no longer has starts nothing, so it is not promised.
  const isMissing = wanted !== undefined && !t.sample && !s.gone && isUnknownPick(t, wanted);
  const picked = isMissing ? undefined : wanted;
  const what = picked ?? (s.title !== "" ? s.title : undefined);
  const px = B - (w ? 18 : 28);
  const name = nameIn(t, "Lullaby", px);
  const room = called(t, "Nursery");
  // One word reads on after the room: "Nursery lullabies".
  const joined = what === undefined ? "" : /^\p{L}+$/u.test(what) ? `${room} ${what.toLowerCase()}` : `${what}, ${room}`;
  const first = t.sample ? (w ? "Lullaby" : fits(px, 14.5, "Nursery lullaby", "Lullaby")) : what === undefined ? name : w ? what : fits(px, 14.5, joined, what);
  const second = s.gone ? s.word : minutes > 0 ? `${w ? "" : "Stops in "}${minutes} min` : s.playing ? "Playing" : isMissing ? "Pick what it plays" : "Wind it up";
  return {
    vars: `--c:${t.face.color}`,
    cls: trackCls(s),
    body: html`${picture(t.box, `<defs><clipPath id="${id}c"><rect x="${x0}" y="${x0}" width="${f1(cw)}" height="${f1(ch)}" rx="4"/></clipPath><linearGradient id="${id}g" x2="0" y2="1"><stop stop-color="#7b5216"/><stop offset=".3" stop-color="#ffe6a3"/><stop offset=".48" stop-color="#dba544"/><stop offset="1" stop-color="#4f3109"/></linearGradient><linearGradient id="${id}d" x2="0" y2="1"><stop stop-color="#2a1703" stop-opacity=".75"/><stop offset=".3" stop-color="#2a1703" stop-opacity="0"/><stop offset=".65" stop-color="#2a1703" stop-opacity="0"/><stop offset="1" stop-color="#2a1703" stop-opacity=".8"/></linearGradient><linearGradient id="${id}t" x2="0" y2="1"><stop stop-color="#f3f5f8"/><stop offset="1" stop-color="#8e939d"/></linearGradient><linearGradient id="${id}k" x2="1" y2="1"><stop stop-color="#ffe9b0"/><stop offset=".5" stop-color="#cf9a3c"/><stop offset="1" stop-color="#7a5015"/></linearGradient></defs>
<rect x="${x0 - 4}" y="${x0 - 4}" width="${f1(cw + 8)}" height="${f1(ch + tl + (w ? 12 : 17))}" rx="${w ? 8 : 11}" fill="#1a0e08" opacity=".72"/><path d="M${f1(x0 + cw)} ${f1(ky)}H${f1(kx)}" stroke="#a87729" stroke-width="${w ? 4 : 6}"/><rect x="${x0}" y="${x0}" width="${f1(cw)}" height="${f1(ch)}" rx="4" fill="url(#${id}g)"/><g clip-path="url(#${id}c)">${pins(0)}<rect x="${x0}" y="${x0}" width="${f1(cw)}" height="${f1(ch)}" fill="url(#${id}d)"/></g>${teeth}<rect x="${x0}" y="${f1(ty + tl - 1)}" width="${f1(cw)}" height="${w ? 6 : 9}" rx="2" fill="#a9aeb8"/>${[0.2, 0.8].map((q) => `<circle cx="${f1(x0 + cw * q)}" cy="${f1(ty + tl + (w ? 2 : 3.5))}" r="${w ? 1.6 : 2.6}" fill="#5e626b"/>`).join("")}
<g transform="translate(0 ${f1(ky)}) scale(1 ${turn.toFixed(3)}) translate(0 ${f1(-ky)})">${wing(-1)}${wing(1)}</g><rect x="${f1(kx - (w ? 6 : 9))}" y="${f1(ky - (w ? 3.5 : 5.5))}" width="${w ? 12 : 18}" height="${w ? 7 : 11}" rx="${w ? 3.5 : 5.5}" fill="url(#${id}g)"/>`)}
      <div class="pad" style=${`padding:0 ${w ? 9 : 14}px ${w ? 6 : 11}px`}><div class="end">${words(t, "nm ink", first, px)}${words(t, "sub ink wt", second, px)}</div></div>`,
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
.k-tunerdial .kb i{position:absolute;left:50%;top:4px;width:3px;height:32%;margin-left:-1.5px;border-radius:2px;background:#4a2d14}
${ground("jukebox", "linear-gradient(90deg,#3a1412,#6d2620 22%,#7c2e25 50%,#6d2620 78%,#3a1412)")}
.k-jukebox .tb{opacity:.22}.k-jukebox.on .tb{opacity:1}.k-jukebox .sps{position:absolute;display:flex;flex-direction:column}
.k-jukebox .sps>div{flex:1;min-height:0;display:flex;align-items:center;gap:8px;padding:0 8px;border-radius:7px;background:linear-gradient(#d5c9b0,#c2b498);color:#2b1d14;box-shadow:0 2px 4px #0007;border:solid #a8382b;border-width:3px 0}.wx .k-jukebox .sps>div{border-width:2px 0;padding:0 7px}
.k-jukebox .sps>.no{visibility:hidden}.k-jukebox.on .sps>.o{background:linear-gradient(#fffaf0,#ffe9ba);box-shadow:0 0 12px #ffc76a90,0 2px 4px #0007}.k-jukebox .sps .nm{line-height:1.25}
.k-jukebox .wn{position:absolute;overflow:hidden;background:#160b09}.k-jukebox .wn .cv{position:absolute;inset:0}.k-jukebox .aw{position:absolute;inset:0;display:grid;place-items:center;font-weight:600}.k-jukebox .lt{width:100%;height:100%;display:grid;place-items:center;font-weight:700;line-height:1;color:#ffffffe0}
${ground("setlist", "repeating-linear-gradient(90deg,#0003 0 1px,transparent 1px 44px),linear-gradient(#4b3527,#2b1d15)")}
.k-setlist .pp{position:absolute;background:linear-gradient(#fbfaf5,#eceae1);box-shadow:0 6px 16px #000a,0 1px 2px #0006;transform:rotate(-1.1deg);display:flex;flex-direction:column;color:#1d1c1a}
.k-setlist .tp{position:absolute;left:50%;margin-left:-22px;width:44px;height:15px;background:linear-gradient(90deg,#17181b,#33353b 50%,#17181b);box-shadow:0 2px 3px #0006}
.k-setlist .rw{flex:1;position:relative;display:flex;align-items:center;min-height:0}.k-setlist .rw .nm{position:relative;letter-spacing:-.02em}.k-setlist .rw.p .nm{color:#1d1c1a80}
.k-setlist .wd{position:relative;min-width:0}.k-setlist .wd svg{position:absolute;overflow:visible}.k-setlist .mk{left:-7px;top:-3px;width:calc(100% + 14px);height:calc(100% + 6px)}.k-setlist .pn{left:-4px;top:3px;width:calc(100% + 8px);height:calc(100% - 6px)}
.k-setlist .ps{margin-left:auto;display:flex}.k-setlist .bl{height:6px;border-radius:3px;background:#1d1c1a26;position:relative}.k-setlist .p .bl:after{content:"";position:absolute;left:-4px;right:-4px;top:2px;height:2px;border-radius:1px;background:#1d1c1ab0;transform:rotate(-1.5deg)}
${ground("recordcrate", "linear-gradient(#2c2623,#161210)")}
.k-recordcrate .sl{position:absolute}.k-recordcrate .cv{position:absolute;inset:0;border-radius:3px;overflow:hidden;box-shadow:0 -1px 5px #000a,inset 0 0 0 1px #ffffff30}.k-recordcrate .cv>i{position:absolute;inset:0;background:#0b0806}
.k-recordcrate .own{position:relative}.k-recordcrate .own u{position:absolute;right:-18%;bottom:-6%;width:78%;aspect-ratio:1;border-radius:50%;background:#ffffff26;box-shadow:0 0 0 9px #ffffff14}
.k-recordcrate .own b{position:absolute;line-height:1.06;font-weight:700;letter-spacing:-.02em;color:#fff;text-shadow:0 1px 3px #0005}.k-recordcrate .own span{display:block;white-space:nowrap}
.k-recordcrate .dc{position:absolute;inset:4%;border-radius:50%;background:radial-gradient(circle,#17171a 0 3%,#e6a24a 4% 17%,transparent 18%),repeating-radial-gradient(circle,#0f0f11 0 1.5px,#2a2a2e 1.5px 3px)}
.k-recordcrate .wd{position:absolute;left:0;right:0;bottom:0;z-index:30;background:repeating-linear-gradient(1deg,#0000 0 6px,#5a37180e 6px 7px),linear-gradient(#d2a470,#a97745);box-shadow:0 -4px 10px #0009,inset 0 1px 0 #ffe2b5}
.k-recordcrate .wd .nm{color:#2e1a0a}.k-recordcrate .wd .sub{color:#2e1a0ae0}
${ground("musicbox", "linear-gradient(#6b412b,#3c2217)")}
.k-musicbox:not(.on) .art{filter:brightness(.62) saturate(.8)}`;
