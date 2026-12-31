// The stills of things, pets and places: a road sign, postcards, a cat's basket,
// hooks by the door, phones on a shelf, footsteps. The mock's
// drawings are in tiles/people.js (board 14).

import { type TemplateResult, html, nothing } from "lit";
import { type LiveEntity, liveHasWord } from "../../live-tiles.js";
import { type LiveDraw, type LiveStill, artId, clamp, isGone, numberOf } from "../kit.js";
import { wordsWidth } from "../fit.js";
import { art, clockWords, minutesSince, pictureOf, plainName } from "../words.js";
import { HUNG, HUNG_GAP, HUNG_SHAPE, type Hung, R, SCENE_SKY, type Scene, catRoom, footprint, scenery, times } from "./people-art.js";
import { type Member, askFor, byName, clockOf, colorOf, face, friendly, homePeople, minuteWords, nameWords, picture, sampleFace, shortPlace, signAt, tagIcon, whoIsAt, words } from "./people-kit.js";

const changed = (entity: LiveEntity | undefined): Date | undefined => {
  const at = new Date(entity?.last_changed ?? "");
  return Number.isFinite(at.getTime()) ? at : undefined;
};

// ── road sign ────────────────────────────────────────────────────────────

interface Drive { name: string; minutes: number | undefined }
const EMPTY_WORDS = /\b(waze|google|here|maps?|travel|commute|driv(e|ing)|time|duration|minutes|in|traffic|to|from|home|the)\b/gi;

/** A row's name: the sensor's without the words that say what it is, else where it
 * goes. */
export function driveName(sensor: LiveEntity, place?: string): string {
  const bare = friendly(sensor).replace(EMPTY_WORDS, " ").replace(/\s+/g, " ").trim();
  const to = sensor.attributes?.destination;
  return bare !== "" ? bare.charAt(0).toUpperCase() + bare.slice(1) : place ?? (typeof to === "string" && !/^[a-z_]+\.|\d/.test(to) ? to : friendly(sensor));
}

function drivesOf(t: LiveDraw): LiveEntity[] {
  const own = t.entity === undefined ? [] : [t.entity];
  const people = homePeople(t).map((one) => friendly(one).split(" ")[0]!).filter((one) => one !== "");
  // One that is somebody's is a way home, and those are other looks'.
  const found = t.role("drives").filter((one) => t.picked("drives") || !(liveHasWord(plainName(one).replace(/\./g, " "), people) || String(one.attributes?.origin ?? "").startsWith("person.")));
  return [...own, ...(own.length === 0 || t.picked("drives") ? found : []).filter((one) => one.entity_id !== own[0]?.entity_id)].slice(0, 3);
}

const roadsign: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const drives = t.sample ? [] : drivesOf(t);
  const rows: Drive[] = t.sample ? [{ name: "Office", minutes: 24 }, { name: "School", minutes: 17 }, { name: "Grandma", minutes: 16 }] : drives.map((one) => {
    const unit = String(one.attributes?.unit_of_measurement ?? "min").trim();
    const value = isGone(one) ? undefined : numberOf(one);
    const to = String(one.attributes?.destination ?? "");
    return { name: driveName(one, /^zone\./.test(to) && t.state(to) !== undefined ? friendly(t.state(to)!) : undefined), minutes: value === undefined ? undefined : Math.round(value * (unit === "s" ? 1 / 60 : unit === "h" ? 60 : 1)) };
  });
  const modes = drives.map((one) => String(one.attributes?.mode ?? one.attributes?.travel_mode ?? "car").toLowerCase());
  const head = modes.every((mode) => mode === "" || /none|car|driv|truck|taxi/.test(mode)) ? "Minutes by car" : "Minutes";
  const big = rows.length === 1 ? 1.35 : rows.length === 2 ? 1.12 : 1;
  const [name, number] = [(w ? 14 : 18) * big, (w ? 18 : 25) * big];
  const said = (m: number | undefined) => (m === undefined ? "" : m < 60 ? String(m) : `${Math.floor(m / 60)} h${m % 60 === 0 ? "" : ` ${m % 60}`}`);
  return { cls: "pe3", body: html`<div class="in">${w ? nothing : html`<div class="tp">${head}</div>`}${rows.length === 0 ? askFor(t, "Pick a drive") : rows.map((row, i) => {
    // In the example one is slow: only there is it known what is usual.
    const late = t.sample && i === 1 ? 8 : 0;
    const value = said(row.minutes);
    const arrow = (w ? 15 : 20) * big;
    const room = b.w - (w ? 26 : 43) - arrow - (w ? 12 : 16) - wordsWidth(value, number) - (late > 0 ? (w ? 20 : 66) : 0);
    return html`<div class="r0">${t.symbol(i === 0 ? "arrow.up" : "arrow.up.right", arrow)}<div class="d">${nameWords("", row.name, room, name)}</div>${late > 0 ? html`<div class="lt">${w ? `+${late}` : `${late} slower`}</div>` : nothing}<div class=${`m${late > 0 ? " l" : ""}`} style=${`font-size:${R(number)}px${row.minutes === undefined ? ";opacity:.6" : ""}`}>${row.minutes === undefined ? html`<i class="no"></i>` : value}</div></div>`;
  })}</div>` };
};

// ── postcard ─────────────────────────────────────────────────────────────

/** What stands on the card. Hills have no building: nothing is drawn that is not
 * there. */
export function sceneOf(zone: LiveEntity): Scene {
  if (zone.entity_id === "zone.home") return "cottage";
  const said = `${friendly(zone)} ${String(zone.attributes?.icon ?? "").replace(/^mdi:/, "").replace(/-/g, " ")}`;
  return liveHasWord(said, ["school", "university", "college", "kindergarten", "preschool", "campus"]) ? "school"
    : liveHasWord(said, ["work", "office", "city", "town", "downtown", "briefcase", "headquarters"]) ? "town"
      : liveHasWord(said, ["home", "house", "cottage", "cabin", "heart", "grandma", "grandpa", "grandparents", "mom", "dad", "family", "parents", "aunt", "uncle"]) ? "cottage" : "hills";
}

const postcard: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const m = w ? 5 : 8;
  const [iw, ih] = [b.w - 2 * m, b.h - 2 * m];
  const isZone = t.entity !== undefined;
  const picked = t.picked("places");
  const others = t.role("places").filter((one) => one.entity_id !== t.entity?.entity_id && one.entity_id !== "zone.home" && (picked || one.attributes?.passive !== true));
  const cards = t.sample ? [] : [...(isZone ? [t.entity!] : []), ...(picked ? others : others.sort(byName)), ...[t.state("zone.home")].filter((one): one is LiveEntity => one !== undefined && t.entity?.entity_id !== "zone.home" && (!picked || t.role("places").some((zone) => zone.entity_id === one.entity_id)))];
  const card = cards[0];
  const gone = card !== undefined && isGone(card);
  const there: Member[] = t.sample ? [{ id: "person.mia", name: "Mia", color: "#f4c44f", at: "place", place: "Grandma", minutes: undefined, share: 0.6, since: new Date(new Date().setHours(18, 24, 0, 0)), kid: false, face: sampleFace("mia"), icon: undefined }]
    : card === undefined ? [] : whoIsAt(t, card).map((one) => ({ id: one.entity_id, name: friendly(one), color: colorOf(t, one), at: "place" as const, place: "", minutes: undefined, share: 0, since: isGone(one) ? undefined : changed(one), kid: false, face: pictureOf(one), icon: undefined }));
  const name = t.sample ? "Grandma" : card === undefined ? "" : isZone && t.own !== undefined ? t.own : friendly(card);
  const scene = t.sample ? "cottage" : card === undefined ? "hills" : sceneOf(card);
  const id = artId("card");
  const low = b.w < (w ? 130 : 230);
  const [sw, sh] = w ? [28, 34] : [46, 56];
  const stamps = there.slice(0, 2);
  const side = w ? 8 : 13;
  const first = there.map((one) => one.since?.getTime()).filter((one) => one !== undefined).sort((p, q) => p - q)[0];
  const since = first === undefined ? "" : ` since ${clockOf(new Date(first))}`;
  const all = there.map((one) => one.name);
  const names = all.length === 0 ? "Nobody is there" : all.length === 1 ? all[0]! : all.length === 2 ? `${all[0]} and ${all[1]}` : `${all[0]}, ${all[1]} and ${all.length - 2} more`;
  const count = card === undefined && !t.sample ? 0 : t.sample ? 3 : Math.min(7, cards.length);
  const px = iw - (w ? 19 : 30) - (count > 1 ? count * (w ? 9 : 10) + 12 : 0);
  // The name keeps clear of the house at the right.
  const title = nameWords("ttl", name, iw * (scene === "hills" || scene === "town" ? 0.86 : 0.56), low ? (w ? 20 : 26) : w ? 23 : 42, `left:${w ? 9 : 14}px;bottom:${w ? 22 : 32}px`);
  const holes = (r: number) => {
    const [nx, ny] = [Math.round(sw / (r * 3)), Math.round(sh / (r * 3))];
    return times(nx + 1, (i) => [0, sh].map((y) => `<circle cx="${R((i * sw) / nx)}" cy="${y}" r="${r}" fill="#000"/>`).join("")) + times(ny - 1, (i) => [0, sw].map((x) => `<circle cx="${x}" cy="${R(((i + 1) * sh) / ny)}" r="${r}" fill="#000"/>`).join(""));
  };
  const [sky, ground] = SCENE_SKY[scene];
  const paper = `<svg viewBox="0 0 360 180" width="100%" height="100%" preserveAspectRatio="xMidY${iw / ih > 2.05 ? "Min" : "Mid"} slice" style="display:block"><defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset=".7" stop-color="${ground}"/></linearGradient></defs>${scenery(scene, id)}</svg>`;
  return { cls: "pe3", body: html`<div class="rl" style=${`inset:${m}px;border-radius:${w ? 11 : 15}px`}>${markup(paper, gone ? "filter:grayscale(1)" : "")}<div class="abs" style="left:0;right:0;bottom:0;height:62%;background:linear-gradient(transparent,#0009)"></div>${title}${name === "" ? askFor(t, "Pick a place") : words("pcs ink", px, w ? 11.5 : 12.5, `left:${w ? 10 : 16}px;bottom:${w ? 7 : 12}px`, gone ? "Unknown" : `${names}${since}`, names)}${stamps.map((one, j) => html`<div class="stm" style=${`right:${side + j * (sw + 5)}px;top:${side}px;width:${sw}px;height:${sh}px;transform:rotate(${j > 0 ? -3 : 3}deg)`}>${markup(`<svg width="${sw}" height="${sh}" style="display:block;overflow:visible"><mask id="${id}m${j}"><rect width="${sw}" height="${sh}" fill="#fff"/>${holes(w ? 1.7 : 2.6)}</mask><rect width="${sw}" height="${sh}" fill="#fffdf6" mask="url(#${id}m${j})"/></svg>`)}${face(t, one, sw - (w ? 8 : 12), `position:absolute;left:${w ? 4 : 6}px;top:${w ? 4 : 6}px;height:${sh - (w ? 8 : 12)}px;border-radius:2px`)}${j === stamps.length - 1 ? markup(`<svg width="${R(sw * 1.9)}" height="${sh}" viewBox="0 0 88 56" style="position:absolute;left:${R(-sw * 1.05)}px;top:${w ? 2 : 9}px"><g fill="none" stroke="#1c2440" stroke-opacity=".62" stroke-width="1.700"><circle cx="24" cy="28" r="19"/><circle cx="24" cy="28" r="12.500"/>${[14, 21, 28, 35, 42].map((y) => `<path d="M44 ${y}q6-5 12 0t12 0 12 0"/>`).join("")}</g></svg>`) : nothing}</div>`)}</div>${count < 2 ? nothing : html`<div class="abs dts" style=${`right:${m + (w ? 9 : 14)}px;bottom:${m + (w ? 9 : 14)}px`}>${Array.from({ length: count }, (_, i) => html`<i style=${`width:${i === 0 ? (w ? 11 : 15) : w ? 5 : 6}px;height:${w ? 5 : 6}px;background:${i === 0 ? "#fff" : "#ffffff80"}`}></i>`)}</div>`}` };
};
const markup = (drawn: string, style = ""): TemplateResult => html`<div class="mk" style=${style}>${art(drawn)}</div>`;

// ── cat in, cat out ──────────────────────────────────────────────────────

const COATS: Readonly<Record<string, readonly [string, string, string]>> = { ginger: ["#e6a35c", "#b9692c", "#fff3e0"], gray: ["#6d7280", "#454957", "#eceff4"], black: ["#2b2d36", "#14151b", "#8d93a3"], white: ["#eee9e0", "#b9b1a4", "#ffffff"] };

/** Whether the flap keeps the cat in. A switch named for a lock is shut when it is
 * on, any other is open. */
export function flapIsShut(flap: LiveEntity): boolean {
  if (flap.entity_id.startsWith("lock.")) return flap.state === "locked";
  const locks = liveHasWord(plainName(flap).replace(/\./g, " "), ["lock", "locked", "shut", "curfew"]);
  return (flap.state === "on") === locks;
}

const catbasket: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const gone = !t.sample && isGone(t.entity);
  const inside = t.sample || (!gone && (t.entity!.state === "home" || t.entity!.state === "on"));
  const flap = t.role("flap")[0];
  const [has, shut] = t.sample ? [true, true] : [flap !== undefined, flap !== undefined && flapIsShut(flap)];
  const quiet = flap !== undefined && isGone(flap);
  const when = changed(t.entity);
  const out = minutesSince(t.entity) ?? 0;
  const line = t.sample ? "In since 8:50 PM" : gone ? "Unknown" : when === undefined ? (inside ? "In" : "Out") : inside ? `In since ${clockOf(when)}` : out < 1440 ? `Out ${minuteWords(out)}` : `Out since ${clockOf(when)}`;
  const k = b.w / 175;
  const H = b.h / k;
  const id = artId("cat");
  const coat = COATS[String(t.option("coat"))] ?? COATS["ginger"]!;
  const px = b.w - (w ? 20 : 28) - (has ? (w ? 32 : 40) : 0);
  const name = t.sample && t.name === t.face.name ? "Miso" : t.name;
  return { cls: "pe3", body: html`${art(`<svg class="art" viewBox="0 0 175 ${R(H)}">${catRoom(id, H, H - (w ? 70 : 71), inside, !gone && !inside, coat)}</svg>`)}<div class="foot" style=${`height:${w ? 30 : 52}px`}></div><div class="pad"><div class="end">${nameWords("nm ink", name, px, w ? 13 : 14.5)}${w && !gone ? nothing : words("sub ink", px, w ? 11.5 : 12.5, "color:#ffffffd4", line, line.replace(/^(In|Out) .*$/, "$1"))}</div></div>${has ? html`<div class=${`btn${shut && !quiet ? " w" : ""}`} style=${quiet ? "opacity:.5" : ""}>${t.symbol(quiet || shut ? "lock.fill" : "lock.open.fill", w ? 14 : 17)}</div>` : nothing}` };
};

// ── hooks by the door ────────────────────────────────────────────────────

const HOOKS: readonly (readonly [Hung, readonly string[]])[] = [["keys", ["key", "keys", "keychain", "keyring"]], ["umb", ["umbrella", "parasol"]], ["pack", ["backpack", "rucksack", "bag", "handbag", "purse", "tote"]], ["helm", ["helmet"]]];
export const hungAs = (name: string): Hung | "tag" => HOOKS.find(([, list]) => liveHasWord(name, list))?.[0] ?? "tag";
/** Anything else is a leather tag, with the thing's own sign on it. */
const TAG_SHAPE = "M22 18h16l12 12v34q0 7-7 7H17q-7 0-7-7V30z";
const TAG = `<path d="M30 6v18" stroke="#7a4826" stroke-width="3"/><path d="${TAG_SHAPE}" fill="#b3764a"/><path d="M23.500 21.500h13L46.500 31.500V63q0 4.500-4.500 4.500H18q-4.500 0-4.500-4.500V31.500z" fill="none" stroke="#f3d3ab" stroke-opacity=".75" stroke-width="1.200" stroke-dasharray="3.500 3"/><circle cx="30" cy="25" r="3" fill="#20343a" stroke="#e9c477" stroke-width="1.600"/>`;

interface Hanging { shape: Hung | "tag"; name: string; here: boolean; gone: boolean; at: string; icon: string }

/** Which room a tag is in: the sensor in the same place of the list or with its
 * name, else one of the home that is named for its room. */
export function tagRoom(t: LiveDraw, thing: LiveEntity, i: number): string | undefined {
  const slug = thing.entity_id.split(".")[1]!;
  const picked = t.picked("rooms") ? t.role("rooms") : [];
  const own = picked.find((one) => one.entity_id.split(".")[1]!.startsWith(slug)) ?? picked[i] ?? ["room", "area"].map((word) => t.state(`sensor.${slug}_${word}`)).find((one) => one !== undefined);
  return isGone(own) || own!.state === "" || own!.state === "not_home" ? undefined : own!.state!.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
}

const doorhooks: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const most = w ? 3 : 4;
  const sampled: Hanging[] = ([["keys", "Keys", "Hall"], ["umb", "Umbrella", "Hall"], ["pack", "Backpack", ""], ["helm", "Helmet", "Hall"]] as const).map(([shape, name, room]) => ({ shape, name, here: room !== "", gone: false, at: room === "" ? "At Grandma" : room, icon: "" }));
  const listed: Hanging[] = t.sample ? sampled.filter((one) => !w || one.shape !== "umb") : t.role("things").map((one, i) => {
    const [gone, here, name] = [isGone(one), one.state === "home", friendly(one)];
    return { shape: hungAs(name), name, here, gone, at: gone ? "Unknown" : here ? tagRoom(t, one, i) ?? "Home" : one.state === "not_home" ? "Out" : `At ${one.state}`, icon: tagIcon(name) };
  });
  // Too many: those that are gone stay, then the first ones of the list.
  const keep = new Set([...listed.filter((one) => !one.here), ...listed.filter((one) => one.here)].slice(0, most));
  const things = listed.filter((one) => keep.has(one));
  const none = things.length === 0;
  const n = none ? most : things.length;
  const [mg, ry, rh] = w ? [4, 7, 11] : [9, 9, 16];
  const cw = (b.w - 2 * mg) / n;
  const k = Math.min(w ? 0.72 : 0.99, (b.h - (w ? 42 : 70)) / 78, (cw - 4) / 62);
  const boards = w ? 6 : 9;
  const id = artId("rail");
  const X = (i: number) => mg + cw * (i + 0.5);
  const top = ry + rh * 0.5 + (w ? 5 : 7);
  const hook = (i: number) => `<g transform="translate(${R(X(i) - (w ? 5.8 : 8))} ${R(ry + rh * 0.5 - (w ? 4.4 : 7))}) scale(${w ? 0.72 : 1})"><circle cx="8" cy="6" r="5.500" fill="#e9c477"/><circle cx="6.500" cy="4.500" r="2" fill="#fff3cf"/><path d="M8 9v6q0 5 5 4.500" fill="none" stroke="#e9c477" stroke-width="3.200" stroke-linecap="round"/></g>`;
  const hung = things.map((one, i) => `<g transform="translate(${R(X(i) - 30 * k)} ${R(top)}) scale(${k.toFixed(3)})">${one.here ? `<path transform="translate(3 3)" opacity=".28" d="${one.shape === "tag" ? TAG_SHAPE : HUNG_SHAPE[one.shape]}" fill="#000"/>${one.shape === "tag" ? TAG : HUNG[one.shape]}` : `<path d="${one.shape === "tag" ? TAG_SHAPE : HUNG_GAP[one.shape]}" fill="#000" fill-opacity=".16" stroke="${one.gone ? "#a9b0b8" : "#fff"}" stroke-opacity=".6" stroke-width="1.700" stroke-dasharray="4 4"/>`}</g>`).join("");
  const wall = `<defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="#c78f5a"/><stop offset="1" stop-color="#8f5c33"/></linearGradient></defs>${times(boards, (i) => `<path d="M${R(((i + 0.5) * b.w) / boards)} 0V${R(b.h)}" stroke="#000" stroke-opacity=".22" stroke-width="1.500"/><path d="M${R(((i + 0.5) * b.w) / boards + 1.5)} 0V${R(b.h)}" stroke="#fff" stroke-opacity=".06"/>`)}<rect x="${mg}" y="${ry + 3}" width="${R(b.w - 2 * mg)}" height="${rh}" rx="${w ? 4 : 6}" fill="#000" opacity=".35"/><rect x="${mg}" y="${ry}" width="${R(b.w - 2 * mg)}" height="${rh}" rx="${w ? 4 : 6}" fill="url(#${id})"/><path d="M${mg + 6} ${R(ry + rh * 0.35)}h${R(b.w * 0.4)}M${R(b.w * 0.5)} ${R(ry + rh * 0.65)}h${R(b.w * 0.4)}" stroke="#5e3a1d" stroke-opacity=".5"/>${hung}${times(n, hook)}`;
  const px = cw - 4;
  return { cls: "pe3", body: html`${picture(b, wall)}${things.map((one, i) => html`${one.shape === "tag" && one.here ? signAt(t, one.icon, X(i), top + 49 * k, 24 * k, "#fbeeda") : nothing}<div class="abs tx2" style=${`left:${R(X(i) - cw / 2)}px;width:${R(cw)}px;bottom:${w ? 6 : 10}px`}>${nameWords("nm ink", one.name, px, w ? 13 : 13.5)}${w ? nothing : words("sub ink", px, 12.5, one.here || one.gone ? "" : "color:#ffd08a", one.at, one.at.startsWith("At ") ? `At ${shortPlace(one.at.slice(3))}` : shortPlace(one.at))}</div>`)}${none ? askFor(t, "Pick your things") : nothing}` };
};

// ── phones ───────────────────────────────────────────────────────────────

interface Device { name: string; kind: "phone" | "watch" | "tab"; v: number | undefined; charges: boolean }

/** The shape of a device, by its name. */
export const deviceKind = (name: string): Device["kind"] => (liveHasWord(name, ["watch"]) ? "watch" : liveHasWord(name, ["ipad", "tablet", "tab", "wall panel", "panel"]) ? "tab" : "phone");

function devicesOf(t: LiveDraw): Device[] {
  const slugOf = (id: string) => id.split(".")[1]!;
  const people = homePeople(t).map((one) => ({ one, phones: [...((one.attributes?.device_trackers as string[] | undefined) ?? []), String(one.attributes?.source ?? "")].filter((id) => typeof id === "string" && id.includes(".")).map(slugOf) }));
  const ownerOf = (id: string) => people.find(({ phones }) => phones.some((phone) => phone !== "" && slugOf(id).startsWith(phone)))?.one;
  const found = t.role("batteries");
  // By itself the phones of the people come first.
  const list = t.picked("batteries") ? found : [...found].sort((a, b) => Number(ownerOf(b.entity_id) !== undefined) - Number(ownerOf(a.entity_id) !== undefined));
  return list.map((entity) => {
    const slug = slugOf(entity.entity_id).replace(/_battery(_level|_percentage)?$/, "");
    const said = friendly(entity);
    const owner = ownerOf(entity.entity_id);
    const bare = said.replace(/\b(battery|level|percentage)\b/gi, " ").replace(/\s+/g, " ").trim() || said;
    const v = isGone(entity) ? undefined : numberOf(entity);
    const charge = [`binary_sensor.${slug}_charging`, `binary_sensor.${slug}_battery_charging`, `binary_sensor.${slug}_is_charging`, `sensor.${slug}_battery_state`, `sensor.${slug}_charger_type`].map((id) => t.state(id)).find((one) => one !== undefined);
    return { name: owner === undefined ? bare.replace(/ (ipad|tablet|phone|iphone|watch)$/i, "") || bare : friendly(owner), kind: deviceKind(said), v: v === undefined ? undefined : clamp(Math.round(v), 0, 100), charges: v !== undefined && charge !== undefined && /^(on|charging|full)$/i.test(charge.state ?? "") };
  });
}

const phoneshelf: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const most = w ? 4 : 5;
  const under = Number(t.option("under") ?? 20) || 20;
  const all: Device[] = t.sample ? [{ name: "Alex", kind: "phone", v: 82, charges: false }, { name: "Sam", kind: "phone", v: 57, charges: false }, { name: "Mia", kind: "phone", v: 12, charges: false }, { name: "Leo", kind: "watch", v: 64, charges: false }, { name: "Kitchen", kind: "tab", v: 91, charges: true }].slice(0, most) as Device[] : devicesOf(t);
  const keep = new Set([...all].sort((p, q) => (p.v ?? 101) - (q.v ?? 101)).slice(0, most));
  const shown = all.filter((one) => keep.has(one));
  const mg = w ? 6 : 8;
  const cw = (b.w - 2 * mg) / Math.max(1, shown.length);
  const sy = b.h - (w ? 30 : 48);
  const k = Math.min(w ? 0.7 : 1.04, (sy - (w ? 6 : 14)) / 88);
  const body = shown.map((one, i) => {
    const [dw, dh, dr] = one.kind === "tab" ? [60, 82, 8] : one.kind === "watch" ? [37, 44, 12] : [42, 84, 10];
    const [W0, H0] = [dw * k, dh * k];
    const x = cw / 2 - W0 / 2;
    const y = sy - H0 - (one.kind === "watch" ? 16 * k : 0);
    const p = one.kind === "tab" ? 3.5 : 2.5;
    const low = one.v !== undefined && one.v < under;
    const fill = ((one.v ?? 0) * H0) / 100;
    const watch = one.kind === "watch";
    const full = one.v === 100;
    const inside = fill > (watch ? (w ? 17 : 20) : w ? 22 : 30);
    const size = (watch ? (w ? 14 : 17) : w ? 15 : 19) - (full ? (w ? 2.5 : 3) : 0);
    const box = (more: string) => `left:${R(x)}px;top:${R(y)}px;width:${R(W0)}px;height:${R(H0)}px;${more}`;
    return html`<div class="d0" style=${`left:${R(mg + cw * i)}px;width:${R(cw)}px;--p:${low ? "#ff453a" : "#43c07f"}`}>${watch ? html`<div class="abs" style=${`left:${R(cw / 2 - 12 * k)}px;width:${R(24 * k)}px;top:${R(y - 13 * k)}px;height:${R(H0 + 29 * k)}px;border-radius:${R(6 * k)}px;background:linear-gradient(90deg,#3c4250,#666d7e 45%,#363c49)`}></div>` : nothing}${one.charges ? html`<div class="abs" style=${`left:${R(cw / 2 - 2)}px;top:${R(sy - 3)}px;width:4px;height:9px;background:#e8eaee`}></div>` : nothing}<div class="bx" style=${box(`border-radius:${R(dr * k)}px`)}></div><div class="sc" style=${`left:${R(x + p)}px;top:${R(y + p)}px;width:${R(W0 - 2 * p)}px;height:${R(H0 - 2 * p)}px;border-radius:${R(dr * k - p)}px`}><i style=${`height:${one.v ?? 0}%`}></i>${one.kind === "phone" ? html`<u class="abs" style=${`left:50%;top:${w ? 3 : 4}px;width:${w ? 9 : 13}px;height:${w ? 3 : 4}px;margin-left:-${w ? 4.5 : 6.5}px;border-radius:3px;background:#000;box-shadow:0 0 0 .5px #ffffff30`}></u>` : nothing}${one.charges && !watch ? html`<div class="abs" style=${`left:0;right:0;top:${w ? 7 : 12}px;display:grid;place-items:center`}>${t.symbol("bolt.fill", w ? 12 : 17)}</div>` : nothing}${one.v === undefined ? html`<b class="un" style="top:50%"><i class="no"></i></b>` : html`<b style=${`bottom:${R(inside ? (watch ? 2 : w ? 5 : 8) : fill + (w ? 3 : 4))}px;font-size:${size}px;line-height:${w ? 16 : 22}px`}>${one.v}</b>`}</div><div class="abs nn" style=${`bottom:${w ? 5 : 11}px;color:${low ? "#ff8f86" : one.v === undefined ? "#ffffff80" : "#fff"}`}>${nameWords("nm", one.name, cw - 3, w ? 12 : 13.5)}</div></div>`;
  });
  return { cls: "pe3", body: html`<div class="shf" style=${`top:${R(sy)}px${w ? ";height:5px" : ""}`}></div>${body}${shown.length === 0 ? askFor(t, "Pick your phones") : nothing}` };
};

// ── footsteps ────────────────────────────────────────────────────────────

type Floor = "carpet" | "wood" | "rug" | "tiles";
export const floorOf = (name: string): Floor =>
  liveHasWord(name, ["bedroom", "nursery", "kids room", "guest room"]) ? "carpet" : liveHasWord(name, ["living", "living room", "lounge", "family room"]) ? "rug" : liveHasWord(name, ["kitchen", "bath", "bathroom", "toilet", "laundry", "shower"]) ? "tiles" : "wood";

interface Stepped { name: string; on: boolean; at: number | undefined; lit: boolean | undefined; gone: boolean }

/** The rooms by when somebody was last in them, the latest at the right. */
function steppedIn(t: LiveDraw): Stepped[] {
  const rooms = new Map<string, LiveEntity[]>();
  for (const one of t.role("motion")) {
    const name = t.roomOf(one) ?? (friendly(one).replace(/\b(motion|occupancy|presence|sensor)\b/gi, " ").replace(/\s+/g, " ").trim() || friendly(one));
    rooms.set(name, [...(rooms.get(name) ?? []), one]);
  }
  const lights = t.role("lights");
  const all = [...rooms].map(([name, sensors]): Stepped => {
    const own = lights.filter((one) => t.roomOf(one) === name && !isGone(one));
    const known = sensors.filter((one) => !isGone(one));
    const times0 = known.map((one) => changed(one)?.getTime()).filter((one) => one !== undefined);
    return { name, on: known.some((one) => one.state === "on"), at: times0.length === 0 ? undefined : Math.max(...times0), lit: own.length === 0 ? undefined : own.some((one) => one.state === "on"), gone: known.length === 0 };
  });
  const order = (a: Stepped, b: Stepped) => Number(a.on) - Number(b.on) || (a.at ?? 0) - (b.at ?? 0);
  const known = all.filter((one) => !one.gone).sort(order);
  return (known.length === 0 ? all : known).slice(-4);
}

const footsteps: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const H = b.h;
  const now = Date.now();
  const at = (hours: number, minutes: number) => new Date(new Date().setHours(hours, minutes, 0, 0)).getTime();
  const rooms: Stepped[] = t.sample ? [{ name: "Bedroom", on: false, at: at(21, 12), lit: undefined, gone: false }, { name: "Hall", on: false, at: at(21, 36), lit: true, gone: false }, { name: "Living", on: false, at: at(21, 38), lit: true, gone: false }, { name: "Kitchen", on: true, at: at(21, 41), lit: true, gone: false }] : steppedIn(t);
  const n = Math.max(1, rooms.length);
  const cw = b.w / n;
  const cy = H * (w ? 0.32 : 0.31);
  const k = w ? 0.66 : 1.02;
  const id = artId("floor");
  const floors = rooms.map((one, i) => {
    const x = cw * i;
    const kind = floorOf(one.name);
    const rug = kind === "rug" ? `<rect x="${R(x + (w ? 5 : 10))}" y="${w ? 7 : 12}" width="${R(cw - (w ? 10 : 20))}" height="${R(H * 0.62)}" rx="${w ? 4 : 7}" fill="#a84f45"/><rect x="${R(x + (w ? 8 : 15))}" y="${w ? 10 : 17}" width="${R(cw - (w ? 16 : 30))}" height="${R(H * 0.62 - (w ? 6 : 10))}" rx="${w ? 3 : 4}" fill="none" stroke="#f0cfa0" stroke-width="1.500" stroke-opacity=".8"/>` : "";
    return `<rect x="${R(x)}" width="${R(cw + 0.5)}" height="${R(H)}" fill="url(#${id}${kind === "carpet" ? 0 : kind === "tiles" ? 3 : 1})"/>${rug}`;
  }).join("");
  const [pw, ph, tile] = w ? [30, 16, 16] : [44, 24, 24];
  const defs = `<defs><pattern id="${id}0" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#7e6f90"/><path d="M1 2l2 1M4 4l1.500-1.500M2 5l1 .8" stroke="#a394b5" stroke-width=".9"/></pattern><pattern id="${id}1" width="${pw}" height="${ph}" patternUnits="userSpaceOnUse"><rect width="50" height="30" fill="#a06a40"/><path d="M0 0h50M0 ${w ? 8 : 12}h50M${w ? 10 : 14} 0v${w ? 8 : 12}M${w ? 24 : 34} ${w ? 8 : 12}v14" stroke="#6b4224" stroke-width="1.300"/><path d="M4 ${w ? 4 : 6}h${w ? 12 : 20}M${w ? 14 : 20} ${w ? 12 : 18}h12" stroke="#b98154" stroke-width="1"/></pattern><pattern id="${id}3" width="${tile}" height="${tile}" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#8fa0ab"/><rect width="${tile / 2}" height="${tile / 2}" fill="#61747f"/><rect x="${tile / 2}" y="${tile / 2}" width="${tile / 2}" height="${tile / 2}" fill="#61747f"/></pattern></defs>`;
  const last = rooms.at(-1);
  const age = last === undefined || last.gone ? Infinity : last.on || t.sample ? 0 : (now - (last.at ?? 0)) / 60_000;
  const faint = age > 60 ? 0.45 : 1;
  const [N, wave] = [Math.max(4, Math.round(((w ? 12 : 16) * b.w) / (w ? 198 : 361))), w ? 5 : 9];
  const start = cw * (n === 1 ? 0.06 : 0.12);
  const long = b.w - start - cw * 0.43;
  let steps = "";
  for (let i = 0; i < N && age < 720; i++) {
    const f = (i + 0.5) / N;
    const x = start + f * long;
    const room = Math.min(n - 1, Math.floor(x / cw));
    const [one, next] = [rooms[room]!, rooms[room + 1]];
    // Only rooms that follow each other within half an hour are joined: the prints
    // stop at the door of one that does not.
    const joins = (p: Stepped | undefined, q: Stepped | undefined) => p !== undefined && q !== undefined && !q.gone && !p.gone && (t.sample || ((q.on ? now : q.at ?? 0) - (p.on ? now : p.at ?? 0)) / 60_000 <= 30);
    if (room < n - 1 && !joins(one, next) && x > cw * (room + 0.62)) continue;
    if (room > 0 && !joins(rooms[room - 1], one) && x < cw * (room + 0.2)) continue;
    const y = cy + Math.sin(f * 8.5) * wave;
    const r = (Math.atan((Math.cos(f * 8.5) * 8.5 * wave) / long) * 180) / Math.PI + 90;
    const g = i % 2 === 1 ? 1 : -1;
    const gold = i >= N - 2 && last!.on;
    steps += `<g${gold ? ' fill="#ffd27d"' : ""}>${footprint(x, y + g * (w ? 4.5 : 7), r, gold ? 1 : (0.5 + 0.45 * f) * faint, g, k)}</g>`;
  }
  const walls = times(n - 1, (i) => `<path d="M${R(cw * (i + 1))} 0V${R(H * 0.18)}M${R(cw * (i + 1))} ${R(H * 0.62)}V${R(H)}" stroke="#14161c" stroke-width="${w ? 3 : 5}"/>`);
  return { cls: "pe3", body: html`${picture(b, `${defs}${floors}`)}${rooms.map((one, i) => html`<div class="rm" style=${`left:${R(cw * i)}px;width:${R(cw + 0.5)}px`}><div class="dk0" style=${`opacity:${one.lit === true ? 0.08 : one.lit === false ? 0.74 : t.sample ? 0.12 : 0.5}`}></div>${one.lit === true ? html`<div class="lm"></div>` : nothing}</div>`)}${picture(b, `<g fill="#fffaf0" stroke="#000" stroke-opacity=".22" stroke-width="1.200" paint-order="stroke">${steps}</g>${walls}`)}<div class="foot" style=${`height:${Math.min(w ? 40 : 58, H * 0.62)}px`}></div>${rooms.map((one, i) => html`<div class="abs tx2" style=${`left:${R(cw * i)}px;width:${R(cw)}px;bottom:${w ? 6 : 10}px`}>${words("nm ink", cw - (w ? 6 : 8), w ? 11.5 : 13.5, "", ...(w ? [one.name.replace(/bedroom$/i, "Bed").replace(/ room$/i, "")] : [one.name, one.name.replace(/ room$/i, "")]), shortPlace(one.name))}${w ? nothing : words("sub ink", cw - 8, 12.5, `color:${one.on ? "#ffd27d" : "#ffffffc8"}`, one.gone ? "Unknown" : one.on ? "Now" : one.at === undefined ? "" : when(one.at, now), one.gone ? "?" : "")}</div>`)}${rooms.length === 0 ? askFor(t, "Pick your rooms") : nothing}` };
};
const when = (at: number, now: number): string => (now - at < 64_800_000 ? clockWords(new Date(at)) : clockOf(new Date(at)));

export const THING_STILLS = { roadsign, postcard, catbasket, doorhooks, phoneshelf, footsteps };
export const THING_STYLES = `
.pe3 .tx2{text-align:center}.pe3 .tx2>*{overflow:visible}.pe3 .no{display:inline-block;width:.6em;height:.12em;border-radius:1em;background:currentColor;vertical-align:middle}
.k-roadsign{background:linear-gradient(160deg,#0f7d54,#0a5f40)!important}.k-roadsign .in{position:absolute;inset:6px;border:2.5px solid #fff;border-radius:16px;display:flex;flex-direction:column;padding:4px 0}.wx .k-roadsign .in{inset:4px;border-width:2px;border-radius:12px;padding:2px 0}.k-roadsign .r0{flex:1;display:flex;align-items:center;gap:8px;padding:0 14px 0 12px}.wx .k-roadsign .r0{padding:0 9px 0 7px;gap:6px}.k-roadsign .tp{font-size:12.5px;font-weight:600;color:#ffffffe0;padding:2px 13px 0;height:18px;flex:none}.k-roadsign .d{font-weight:600;letter-spacing:-.01em;flex:1;white-space:nowrap}.k-roadsign .m{font-weight:700;letter-spacing:-.03em;white-space:nowrap}.k-roadsign .m.l{background:#14181c;color:#ffb52e;border-radius:7px;padding:2px 7px;margin-right:-7px;box-shadow:inset 0 0 0 1px #0006}.wx .k-roadsign .m.l{padding:1px 5px;margin-right:-5px;border-radius:5px}.k-roadsign .lt{color:#ffd98a;font-size:13px;font-weight:600;white-space:nowrap}
.k-postcard{background:linear-gradient(140deg,#fbf6ea,#e9e0cd)!important}.k-postcard .rl{position:absolute;overflow:hidden}.k-postcard .rl>.mk{position:absolute;inset:0}.k-postcard .stm{position:absolute;filter:drop-shadow(0 2px 4px #0006)}.k-postcard .ttl{position:absolute;color:#fff;font-weight:700;letter-spacing:-.035em;line-height:1;text-shadow:0 2px 10px #0009,0 1px 2px #0008;white-space:nowrap}.k-postcard .pcs{position:absolute;white-space:nowrap;line-height:1.28;color:#fff;font-weight:600}.k-postcard .dts{display:flex;gap:4px}.k-postcard .dts i{border-radius:3px}
.k-catbasket{background:#2c2a35!important}.k-catbasket .btn{position:absolute;right:11px;bottom:11px}.wx .k-catbasket .btn{right:7px;bottom:7px}
.k-doorhooks{background:linear-gradient(#33524c,#223a36)!important}
.k-phoneshelf .d0{position:absolute;top:0;bottom:0;text-align:center}.k-phoneshelf .bx{position:absolute;background:linear-gradient(140deg,#6b6f79,#2d2f36 40%,#565a64);box-shadow:0 6px 12px #0007}.k-phoneshelf .sc{position:absolute;background:#0b0d12;overflow:hidden}.k-phoneshelf .sc>i{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(color-mix(in srgb,var(--p) 96%,#fff),color-mix(in srgb,var(--p) 60%,#000))}.k-phoneshelf .sc>i:before{content:"";position:absolute;left:0;right:0;top:0;height:2px;background:#ffffffa0}.k-phoneshelf .sc b{position:absolute;left:0;right:0;font-weight:700;letter-spacing:-.03em;text-shadow:0 1px 3px #0009}.k-phoneshelf .sc b.un{color:#ffffff80;transform:translateY(-50%);font-size:16px;line-height:1}.k-phoneshelf .shf{position:absolute;left:0;right:0;height:7px;background:linear-gradient(#d2a06c,#8a5a34);box-shadow:0 5px 10px #0008}.k-phoneshelf .nn{left:0;right:0}.k-phoneshelf .nm{overflow:visible}
.k-footsteps .rm{position:absolute;top:0;bottom:0}.k-footsteps .dk0{position:absolute;inset:0;background:#070910}.k-footsteps .lm{position:absolute;inset:0;background:radial-gradient(circle at 50% 34%,#ffe0a688,#ffb75a2a 60%,transparent 82%)}
`;
