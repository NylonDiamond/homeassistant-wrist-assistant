// The drawings of the TV, the vacuum and mower, and the car, as the mocks have
// them (50-tv-vacuum-car.js): numbers and paths only.

import { lg } from "./art.js";

const pine = (x: number, y: number, h: number, c: string): string => `<path d="M${x} ${y - h}l${h * 0.17} ${h * 0.34}h${-h * 0.07}l${h * 0.13} ${h * 0.28}h${-h * 0.08}l${h * 0.15} ${h * 0.38}h${-h * 0.6}l${h * 0.15} ${-h * 0.38}h${-h * 0.08}l${h * 0.13} ${-h * 0.28}h${-h * 0.07}z" fill="${c}"/>`;
const stars = (list: readonly (readonly [number, number, number?])[]): string => list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r ?? 0.7}" fill="#fff" opacity=".8"/>`).join("");

/** Six drawn scenes, 320 x 180. */
const SCENES: readonly string[] = [
  `<defs>${lg('tva0',[0,'#1c2848'],[.42,'#6b4a72'],[.66,'#e58a6c'],[.8,'#ffd29a'])}${lg('tva1',[0,'#8a86b4'],[1,'#c89aa6'])}${lg('tva2',[0,'#dfe6f5'],[.55,'#8b97c0'],[1,'#5b6796'])}${lg('tva3',[0,'#c9d3ec'],[1,'#5a6795'])}</defs><rect width="320" height="180" fill="url(#tva0)"/><circle cx="196" cy="98" r="60" fill="#ffd9a6" opacity=".2"/><circle cx="196" cy="98" r="34" fill="#ffe3b8" opacity=".3"/><circle cx="196" cy="98" r="13" fill="#fff3dc"/><path d="M0 104l34-22 22 12 40-36 30 28 26-14 38 32 40-26 34 22 28-12 28 14v60H0z" fill="url(#tva1)" opacity=".75"/><path d="M56 132 128 38l18 22 10-8 74 80z" fill="#3b4572"/><path d="M128 38l18 22 10-8 74 80h-52l-20-30-10 8-14-22-8 6z" fill="#2c355e"/><path d="M128 38 95 81l10-4 6 9 13-13 4 9 8-9-2 14 9 14 6-8 12 12-1-20 11 6-15-29-10 8z" fill="#eef2fb" opacity=".94"/><path d="M196 134 262 62l12 14 8-5 38 38v40H196z" fill="#343d69"/><path d="M262 62l-26 28 9-2 6 8 10-10 4 8 9-6 8 9 4-12-4-14-8 5z" fill="#e4eaf7" opacity=".85"/><path d="M0 130q60-18 128-6t112 0 80-4v60H0z" fill="url(#tva3)"/><path d="M0 146q90-20 180 0t140-4v38H0z" fill="#a9b6da" opacity=".5"/>${pine(34,146,40,'#1d2747')}${pine(52,150,30,'#253054')}${pine(18,152,32,'#17203c')}${pine(286,146,44,'#1d2747')}${pine(304,152,34,'#17203c')}${pine(268,148,26,'#29345a')}<path d="M206 130l17-13 17 13v15h-34z" fill="#1c2340"/><path d="M203 131l20-15.500 20 15.500-3 1.500-17-13-17 13z" fill="#eef2fb"/><path d="M212 134h7v7h-7zM226 134h7v7h-7z" fill="#ffcf73"/><path d="M200 146q24 14 46 0l12 16h-74z" fill="#ffcf73" opacity=".16"/>`,
  `<defs>${lg('tvb0',[0,'#07132b'],[.6,'#17406a'],[1,'#3f7f97'])}${lg('tvb1',[0,'#1a4a68'],[1,'#061426'])}<linearGradient id="tvb2" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#ffe9b0" stop-opacity=".85"/><stop offset="1" stop-color="#ffe9b0" stop-opacity="0"/></linearGradient></defs><rect width="320" height="112" fill="url(#tvb0)"/>${stars([[24,18],[60,40],[92,14,1],[128,30],[160,12],[44,64],[286,20,1],[300,54],[262,38],[196,44]])}<rect y="110" width="320" height="70" fill="url(#tvb1)"/><path d="M226 52 0 20v66z" fill="url(#tvb2)"/><path d="M234 52 320 40v30z" fill="#ffe9b0" opacity=".28"/><path d="M186 122q14-18 34-18h26q30 2 44 20l30 6v14H176z" fill="#0a1424"/><path d="M221 112 225 60h12l4 52z" fill="#eef1f4"/><path d="M223.500 80h15l.8 11h-16.600zM222 100h18.200l.8 11h-19.800z" fill="#c9463d"/><path d="M231 60h6l4 52h-10z" fill="#0b1a30" opacity=".25"/><path d="M222 57h18v4h-18z" fill="#1b2740"/><rect x="225" y="46" width="12" height="11" rx="1" fill="#fff1c4"/><path d="M223 46q8-10 16 0z" fill="#c9463d"/><path d="M246 112v-12l9-7 9 7v12z" fill="#22304d"/><path d="M252 103h5v5h-5z" fill="#ffd27a"/><path d="M60 126h44l-7 11H68z" fill="#0a1626"/><path d="M76 126v-9h14v9z" fill="#d7dfe8"/><path d="M83 117V98" stroke="#d7dfe8" stroke-width="1.300"/><circle cx="83" cy="98" r="1.800" fill="#ff8a65"/><g stroke="#bfe0ea" stroke-linecap="round" opacity=".45"><path d="M20 134h22M118 128h30M44 150h34M140 146h22M96 162h40M210 158h30M264 152h24M10 166h26"/></g><g stroke="#ffe3a0" stroke-linecap="round" opacity=".6"><path d="M222 148h18M225 154h13M220 161h20M228 168h9"/></g>`,
  `<defs>${lg('tvc0',[0,'#0a1220'],[1,'#22374f'])}${lg('tvc1',[0,'#2c8a4c'],[1,'#4fb365'])}<radialGradient id="tvc2"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".25" stop-color="#dff0ff" stop-opacity=".35"/><stop offset="1" stop-color="#dff0ff" stop-opacity="0"/></radialGradient></defs><rect width="320" height="180" fill="url(#tvc0)"/><path d="M0 40q160-26 320 0v50H0z" fill="#16263a"/><path d="M0 52q160-24 320 0v8q-160-24-320 0zM0 68q160-22 320 0v7q-160-20-320 0z" fill="#2a4360"/><g fill="#7f9bb8" opacity=".5">${Array.from({ length: 40 }, (_, i) => `<circle cx="${i*8.100+2}" cy="${58-Math.sin(i/39*3.140)*11+(i%3)}" r="1.200"/><circle cx="${i*8.100+5}" cy="${73-Math.sin(i/39*3.140)*10+(i%2)*2}" r="1.300"/>`).join('')}</g><path d="M0 84h320v96H0z" fill="url(#tvc1)"/><g fill="#fff" opacity=".09"><path d="M30 84h36L22 180h-62zM102 84h36l-20 96H54zM174 84h38l36 96h-66zM246 84h36l74 96h-64z"/></g><g fill="none" stroke="#fff" stroke-width="1.600" opacity=".8"><path d="M160 84v96M0 92h320"/><ellipse cx="160" cy="128" rx="44" ry="17"/><path d="M320 104h-46l18 48h28M0 104h46l-18 48H0"/></g><circle cx="26" cy="16" r="42" fill="url(#tvc2)"/><circle cx="294" cy="16" r="42" fill="url(#tvc2)"/><g fill="#e6503f"><path d="M116 108q4-3 8 0l1 11h-2l-1 10h-2l-1-7-1 7h-2l-1-10h-1z"/><circle cx="120" cy="104" r="3"/><path d="M236 128q4-3 8 0l1 12h-2l-1 11h-2l-1-8-1 8h-2l-1-11h-1z"/><circle cx="240" cy="124" r="3.200"/></g><g fill="#f4f6f8"><path d="M196 112q4-3 8 0l1 11h-2l-1 10h-2l-1-7-1 7h-2l-1-10h-1z"/><circle cx="200" cy="108" r="3"/></g><circle cx="181" cy="131" r="2.400" fill="#fff"/>`,
  `<defs>${lg('tvd0',[0,'#f3b46b'],[.55,'#f8dcae'],[1,'#e9c9a0'])}${lg('tvd1',[0,'#7f9a74'],[1,'#2e4a3e'])}</defs><rect width="320" height="180" fill="url(#tvd0)"/><circle cx="92" cy="48" r="18" fill="#fff6df"/><path d="M0 92q50-34 104-18t96-14 120 16v60H0z" fill="#c79a78"/><path d="M0 112q70-30 150-10t170-14v60H0z" fill="#9b8468"/><path d="M0 180v-44q60-14 120 2t200-10v52z" fill="url(#tvd1)"/><g fill="#6d4b3c"><path d="M0 86h320v9H0z"/>${[0,1,2,3,4,5,6].map(i=>`<path d="M${i*48-6} 95h13l-2 72h-9z"/>`).join('')}</g><g fill="none" stroke="#6d4b3c" stroke-width="7">${[0,1,2,3,4,5,6].map(i=>`<path d="M${i*48+4} 122q0-26 20-26t20 26"/>`).join('')}</g><path d="M0 86h320v2.500H0z" fill="#94684f"/><g><path d="M96 66h64v18H96zM163 66h64v18h-64z" fill="#a8322d"/><path d="M230 66h42q14 2 17 18h-59z" fill="#8b2624"/><path d="M96 66h64v4H96zM163 66h64v4h-64zM230 66h42l4 4h-46z" fill="#f4e6cf"/><g fill="#ffe9b4">${[101,113,125,137,149].map(x=>`<rect x="${x}" y="72.500" width="8" height="5.500" rx="1"/><rect x="${x+67}" y="72.500" width="8" height="5.500" rx="1"/>`).join('')}<path d="M262 72.500h12l5 5.500h-17zM236 72.500h9v5.500h-9zM249 72.500h9v5.500h-9z"/></g><path d="M96 84h193v2H96z" fill="#3c2620"/></g><path d="M0 156q90-20 170 0t150-6v30H0z" fill="#1d332c"/>${pine(40,170,30,'#17291f')}${pine(60,172,22,'#1d332c')}${pine(280,168,34,'#17291f')}`,
  `<defs>${lg('tve0',[0,'#cfe8a8'],[.5,'#6fa866'],[1,'#1f4a34'])}${lg('tve1',[0,'#3c5a3c'],[1,'#15301f'])}</defs><rect width="320" height="180" fill="url(#tve0)"/><g fill="#8dbd7c" opacity=".7"><path d="M70 0h9l3 150H66zM140 0h8l2 150h-13zM206 0h9l3 150h-15zM268 0h8l3 150h-14z"/></g><g fill="#fdffe0"><path d="M150 0h26L90 180H40z" opacity=".2"/><path d="M196 0h18l-60 180h-40z" opacity=".26"/><path d="M240 0h14l-30 180h-34z" opacity=".16"/></g><g fill="#4b7d50"><path d="M104 0h15l5 160H98zM236 0h14l5 160h-25z"/></g><path d="M0 136q80-18 160 0t160-6v50H0z" fill="#2f6340"/><g fill="url(#tve1)"><path d="M22 0h26l6 140q4 16 16 24H4q12-8 14-24zM176 0h24l5 146q4 12 14 20h-60q10-8 12-20zM296 0h24v170h-40q10-10 12-26z"/></g><path d="M28 10l3 126M36 0l4 140M184 6l-2 136M192 0l3 142M306 0l-3 150" stroke="#7da36c" stroke-width="1" opacity=".5"/><path d="M0 160q60-16 130-2t190-6v28H0z" fill="#17381f"/><g stroke="#6fae5c" stroke-width="1.700" fill="none" stroke-linecap="round"><path d="M78 164q4-18 18-22M78 164q-4-16-16-18M78 164q0-18 2-26M246 162q5-18 20-20M246 162q-4-18-17-19M246 162q0-16 3-25"/></g><path d="M118 152l5-7 3 5 9 1 3-4 2 6-3 6v8h-2v-6l-8-1-3 7h-2l1-9z" fill="#e8b27a"/><path d="M123 145l-3-7M126 144l1-7" stroke="#e8b27a" stroke-width="1.200" stroke-linecap="round"/>`,
  `<defs>${lg('tvf0',[0,'#090a1c'],[1,'#2b1b46'])}<linearGradient id="tvf1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd3a1"/><stop offset=".45" stop-color="#e0735d"/><stop offset="1" stop-color="#3b1c4c"/></linearGradient></defs><rect width="320" height="180" fill="url(#tvf0)"/>${stars([[20,24],[52,60,1],[84,22],[116,48],[38,98],[300,30,1],[282,96],[250,14],[148,18,1.100],[14,140],[306,150],[70,130]])}<path d="M112 116a86 21-16 0 1 80-60" fill="none"/><g transform="rotate(-16 194 82)"><ellipse cx="194" cy="82" rx="96" ry="20" fill="none" stroke="#e9b78f" stroke-width="7" opacity=".35"/><ellipse cx="194" cy="82" rx="84" ry="16" fill="none" stroke="#ffd9b0" stroke-width="2" opacity=".6"/></g><circle cx="194" cy="82" r="48" fill="url(#tvf1)"/><path d="M150 64q40 14 90-2M147 80q46 18 95 0M152 100q42 14 84 0" stroke="#ffe0bd" stroke-width="3" opacity=".2" fill="none"/><g transform="rotate(-16 194 82)"><path d="M98 82a96 20 0 0 0 192 0" fill="none" stroke="#e9b78f" stroke-width="7" opacity=".85"/><path d="M110 82a84 16 0 0 0 168 0" fill="none" stroke="#ffe6c8" stroke-width="2" opacity=".9"/></g><path d="M0 164q70-24 150-12t170-8v36H0z" fill="#120d24"/><path d="M60 150l10-14 10 14z" fill="#2b2148"/><path d="M96 128l16-5-6 5 6 5z" fill="#f2f5fa"/><path d="M94 128H72" stroke="#7fd4ff" stroke-width="1.600" stroke-linecap="round" opacity=".8"/>`,
];

/** A scene that fills its box. */
export const scene = (i: number): string => `<svg class="scene" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${SCENES[i % SCENES.length]}</svg>`;

/** Six invented apps: name, top color, bottom color, and a mark on 60 x 40. */
export const APPS: readonly (readonly [name: string, top: string, bottom: string, mark: string])[] = [
  ["Glow", "#f4a531", "#c4560f", '<path d="M24 14.500h12l2 4v10l-2 3H24l-2-3v-10z" fill="#fff"/><path d="M26.500 14a3.500 4.500 0 0 1 7 0" fill="none" stroke="#fff" stroke-width="1.800"/><path d="M30 18.500q4 4 0 8.500-4-4.500 0-8.500z" fill="#e07a16"/>'],
  ["Kite", "#49b6f2", "#1a62c8", '<path d="M33 8l9 9-15 11z" fill="#fff"/><path d="M33 8l-9 7 3 13z" fill="#ffffffb8"/><path d="M27 28q-6 .5-5 4t-6 1.500" fill="none" stroke="#fff" stroke-width="1.700" stroke-linecap="round"/>'],
  ["Arena", "#ef4b4f", "#a3172f", '<g fill="none" stroke="#fff"><ellipse cx="30" cy="20" rx="16" ry="10.500" stroke-width="3"/><ellipse cx="30" cy="20.500" rx="8.500" ry="4.700" stroke-width="2"/></g>'],
  ["Loop", "#8f6bf5", "#4a2bb8", '<path d="M30 20c-3-4.500-5.500-6.500-9-6.500a6.500 6.500 0 0 0 0 13c3.500 0 6-2 9-6.500s5.500-6.500 9-6.500a6.500 6.500 0 0 1 0 13c-3.500 0-6-2-9-6.500z" fill="none" stroke="#fff" stroke-width="3.200" stroke-linejoin="round"/>'],
  ["Fern", "#57b56a", "#1d6b45", '<path d="M22 32Q28 18 41 8" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M26 25q-6 0-8-5 6-1 8 5zM30.500 18.500q-6-1-7-6 6 0 7 6zM36 12.500q-4-1-4-5 4 0 4 5zM27.500 23.500q6 2 10-2-5-3.500-10 2zM32.500 16.500q6 2 9.500-2-5-3-9.500 2z" fill="#fff"/>'],
  ["Dusk", "#3a4a86", "#141a3c", '<path d="M18.500 23a11.500 11.500 0 0 1 23 0z" fill="#ffb869"/><path d="M16 26.500h28M20.500 30.500h19" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/>'],
];

// ── the robots ───────────────────────────────────────────────────────────

/** A robot seen from above, its front to the right. */
export const robot = (mower: boolean, n: number, run: boolean): string => (mower
  ? `<svg class="bot${run ? " run" : ""}" viewBox="0 0 120 100" width="${n*1.2}" height="${n}" aria-hidden="true"><defs><linearGradient id="vm0" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b626c"/><stop offset=".5" stop-color="#343941"/><stop offset="1" stop-color="#1f2329"/></linearGradient><linearGradient id="vm1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a616c"/><stop offset="1" stop-color="#30353d"/></linearGradient></defs><ellipse cx="60" cy="56" rx="54" ry="42" fill="#000" opacity=".28"/><g fill="#14171b"><rect x="12" y="4" width="40" height="17" rx="6"/><rect x="12" y="79" width="40" height="17" rx="6"/></g><g stroke="#3c424b" stroke-width="2.500">${[18, 25, 32, 39, 46].map((x) => `<path d="M${x} 5v15M${x} 80v15"/>`).join("")}</g><path d="M22 14h48c26 0 42 14 42 36S96 86 70 86H22C12 86 7 76 7 50s5-36 15-36z" fill="url(#vm0)"/><path d="M26 22h42c22 0 35 11 35 28S90 78 68 78H26c-7 0-10-9-10-28s3-28 10-28z" fill="#434a54"/><path d="M34 28h30c16 0 25 8 25 22S80 72 64 72H34c-5 0-7-7-7-22s2-22 7-22z" fill="url(#vm1)" stroke="#ff9a3c" stroke-width="2.600"/><path d="M36 31h28c13 0 20 6 21 14-9-7-22-9-54-7 1-5 2-7 5-7z" fill="#fff" opacity=".13"/><circle cx="50" cy="50" r="8.500" fill="#1d2126"/><circle cx="50" cy="49" r="6.500" fill="#7b838f"/><path d="M103 38q4 12 0 24" stroke="#fff3d0" stroke-width="3.200" fill="none" stroke-linecap="round"/></svg>`
  : `<svg class="bot${run ? " run" : ""}" viewBox="0 0 108 108" width="${n*1.08}" height="${n*1.08}" aria-hidden="true"><defs><linearGradient id="vv0" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#b9c0cb"/></linearGradient><linearGradient id="vv1" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#e9ecf1"/><stop offset="1" stop-color="#fbfcfe"/></linearGradient><radialGradient id="vv2" cx=".4" cy=".3"><stop offset="0" stop-color="#6b737f"/><stop offset="1" stop-color="#23272e"/></radialGradient></defs><ellipse cx="53" cy="59" rx="49" ry="47" fill="#000" opacity=".3"/><g class="br"><path d="M86 88l16 5M86 88l-3 17M86 88l4-16M86 88l-14 10M86 88l12-9" stroke="#d6dbe3" stroke-width="2.200" stroke-linecap="round"/></g><circle cx="54" cy="54" r="46" fill="url(#vv0)"/><path d="M69.700 10.700A46 46 0 0 1 69.700 97.300L66 87.200A35.300 35.300 0 0 0 66 20.800z" fill="#3a404a"/><path d="M73.500 15.500A43 43 0 0 1 96.500 47" stroke="#8b94a2" stroke-width="1.600" fill="none" stroke-linecap="round" opacity=".8"/><circle cx="54" cy="54" r="36.500" fill="url(#vv1)"/><circle cx="54" cy="54" r="36.500" fill="none" stroke="#9aa3b0" stroke-width=".9" opacity=".7"/><circle cx="46" cy="54" r="14.500" fill="#c4cad3"/><circle cx="46" cy="53" r="13" fill="url(#vv2)"/><circle class="ld" cx="46" cy="53" r="8.500" fill="none" stroke="var(--c)" stroke-width="2.200" stroke-dasharray="${run ? "14 40" : "0 60"}" stroke-linecap="round"/><rect x="72" y="45" width="7" height="18" rx="3.500" fill="#d3d8e0"/><circle cx="75.500" cy="50" r="1.700" fill="${run ? "var(--c)" : "#8b94a2"}"/><circle cx="75.500" cy="58" r="1.700" fill="#8b94a2"/></svg>`);

export type Point = readonly [number, number];
/** Back and forth lines that fill a rectangle; the first side to start from. */
const serp = (x0: number, y0: number, x1: number, y1: number, step: number, tall = false, flip = false): Point[] => {
  const line: Point[] = [];
  const n = Math.max(2, Math.round((tall ? x1 - x0 : y1 - y0) / step) + 1);
  for (let i = 0; i < n; i++) {
    const q = (tall ? x0 : y0) + i * ((tall ? x1 - x0 : y1 - y0) / (n - 1));
    const [a, z] = tall ? [y0, y1] : [x0, x1];
    for (const k of (i % 2 === 1) !== flip ? [z, a] : [a, z]) line.push(tall ? [q, k] : [k, q]);
  }
  return line;
};

/** A room of a plan: where it is, the lines the robot drives, and how far from
 * the middle its name stands. */
export interface PlanRoom {
  id: string;
  name: string;
  icon: string;
  x: number;
  y: number;
  w: number;
  h: number;
  path: Point[];
  at: Point;
}
const room = (id: string, name: string, icon: string, x: number, y: number, w: number, h: number, path: Point[], at: Point = [0, 0]): PlanRoom => ({ id, name, icon, x, y, w, h, path, at });
export interface Plan {
  rooms: PlanRoom[];
  dock: Point;
  furniture: string;
  walls: string;
  windows: string;
  door: string;
}

/** Plans on 330 x 166: a floor, and a garden seen from above. */
export const FLOOR: Plan = {
  rooms: [
    room("kitchen", "Kitchen", "fork.knife", 152, 2, 176, 88, serp(162, 33, 302, 81, 12)),
    room("living", "Living Room", "sofa.fill", 2, 2, 148, 162, serp(46, 13, 140, 153, 12), [13, 50]),
    room("hall", "Hall", "stairs", 152, 92, 76, 72, serp(162, 102, 196, 154, 12), [-13, 0]),
    room("office", "Office", "desktopcomputer", 230, 92, 98, 72, serp(240, 102, 318, 132, 12), [0, -15]),
  ],
  dock: [155, 100],
  furniture: '<rect x="7" y="38" width="26" height="78" rx="7"/><path d="M14 42v70M14 77h19"/><rect x="140" y="58" width="5" height="40" rx="2"/><path d="M156 6h168v80h-15V22H156z"/><rect x="180" y="9" width="24" height="10" rx="3"/><path d="M192 9v10"/><rect x="232" y="8" width="22" height="12" rx="2"/><circle cx="238" cy="14" r="2.500"/><circle cx="248" cy="14" r="2.500"/><path d="M206 98v62M206 106h18M206 114h18M206 122h18M206 130h18M206 138h18M206 146h18M206 154h18"/><rect x="246" y="142" width="66" height="19" rx="3"/><circle cx="279" cy="136" r="5"/>',
  walls: "M2 2H328V164H198M174 164H2V2M151 2V30M151 62V106M151 134V164M151 91H176M202 91H228M229 91H248M274 91H328M229 91V104M229 128V164",
  windows: "M30 2H92M2 128V152M236 2H292M328 108V146",
  door: "M174 164a24 24 0 0 1 24-24v24",
};
export const LAWN: Plan = {
  rooms: [
    room("back", "Back Lawn", "tree.fill", 2, 2, 206, 104, serp(14, 15, 196, 93, 13)),
    room("side", "Side Strip", "leaf.fill", 210, 110, 118, 54, serp(222, 122, 316, 152, 13)),
    room("front", "Front Lawn", "house.fill", 2, 110, 190, 54, serp(14, 122, 180, 152, 13)),
  ],
  dock: [198, 84],
  furniture: "",
  walls: "",
  windows: "",
  door: "",
};

const tree = (x: number, y: number, r: number): string => `<circle cx="${x + 1.5}" cy="${y + 2.5}" r="${r}" fill="#0006"/><circle cx="${x}" cy="${y}" r="${r}" fill="#173a24"/><circle cx="${x - r * 0.18}" cy="${y - r * 0.2}" r="${r * 0.7}" fill="#215033"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.32}" r="${r * 0.36}" fill="#2f6844"/>`;
/** The house, the path and the trees of the garden. */
export const GARDEN = `<path class="st" d="M201 112v50"/><rect x="216" y="8" width="112" height="98" rx="4" fill="#0005"/><path d="M212 4h112l-32 48h-48z" fill="#6a6f7a"/><path d="M324 4v96l-32-48z" fill="#4c515b"/><path d="M212 100h112l-32-48h-48z" fill="#3a3e47"/><path d="M212 4v96l32-48z" fill="#575c67"/><path d="M212 4h112v96H212zM212 4l32 48-32 48M324 4l-32 48 32 48M244 52h48" fill="none" stroke="#ffffff2b" stroke-width="1"/><rect x="284" y="16" width="11" height="10" fill="#8d6a58" stroke="#0004"/><g fill="#22303f" stroke="#ffffff30" stroke-width=".8"><path d="M236 74h16v14h-20zM258 74h18v14h-18zM282 74h15l4 14h-19z"/></g>${tree(20,94,11)}${tree(38,99,8)}${tree(318,154,9)}`;

// ── the car ──────────────────────────────────────────────────────────────

const wheel = (x: number, y: number, r: number): string => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#0c0d10"/><circle r="${r-.8}" fill="none" stroke="#33363d" stroke-width="1.200"/><circle r="${r*.76}" fill="url(#crw)"/><circle r="${r*.7}" fill="#1b1d22"/>${[0, 72, 144, 216, 288].map((a) => `<path transform="rotate(${a})" d="M${-r*.11} ${-r*.1}L${-r*.2} ${-r*.71}L${-r*.05} ${-r*.735}L0 ${-r*.3}L${r*.05} ${-r*.735}L${r*.2} ${-r*.71}L${r*.11} ${-r*.1}z" fill="url(#crs)"/>`).join("")}<circle r="${r*.17}" fill="#cfd4dc"/><circle r="${r*.09}" fill="#6d737e"/></g>`;
const PAINTS: Readonly<Record<string, readonly [string, string, string, string, string]>> = {
  pearl: ["#ffffff", "#dfe5ee", "#a9b3c2", "#707a8a", "#c8d0dc"],
  pine: ["#7fa595", "#47705f", "#27483c", "#16302a", "#3d6656"],
};
/** How high each body is for its width. */
export const CAR_SHAPE = { sedan: 134 / 400, suv: 146 / 400 } as const;

/** Two bodies from the side, their front to the right, 400 wide; the windows
 * glow while the cabin warms up. `port` is where the cable goes in. */
export function carArt(suv: boolean, paint: string, warm: boolean, port: boolean): string {
  const q = PAINTS[paint] ?? PAINTS.pearl!;
  const defs = `<defs><linearGradient id="crb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${q[0]}"/><stop offset=".36" stop-color="${q[1]}"/><stop offset=".56" stop-color="${q[2]}"/><stop offset=".6" stop-color="${q[4]}"/><stop offset=".82" stop-color="${q[2]}"/><stop offset="1" stop-color="${q[3]}"/></linearGradient><linearGradient id="crg" x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="#4a5564"/><stop offset=".5" stop-color="#1b2028"/><stop offset="1" stop-color="#0e1116"/></linearGradient><linearGradient id="crh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5a34"/><stop offset="1" stop-color="#ffab5c"/></linearGradient><linearGradient id="crw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2f4f8"/><stop offset="1" stop-color="#838a96"/></linearGradient><linearGradient id="crs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6e9ef"/><stop offset="1" stop-color="#9aa1ad"/></linearGradient><radialGradient id="crd"><stop offset="0" stop-color="#000" stop-opacity=".75"/><stop offset=".7" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>`;
  const glass = warm ? "crh" : "crg";
  const body = suv
    ? `<ellipse cx="200" cy="138" rx="194" ry="7.500" fill="url(#crd)"/><path d="M60 100h290v22H60z" fill="#07080a"/>
  <path d="M17 108C14 98 14 84 17 72C19 62 24 50 31 36C37 24 43 18 54 15.500C72 11 104 9.500 150 9.500C198 9.500 220 12 236 22C252 32 268 43 280 53C314 53 346 56 366 64C381 70 387 81 387 95C387 104 386 111 384 114.500C382 118 379 118 375 118L355 118A36 36 0 0 0 284 116L126 116A36 36 0 0 0 55 118L28 118C21 118 18 114 17 108z" fill="url(#crb)"/>
  <path d="M42 51C46 37 51 26 60 21.500C78 17 112 16 150 16C194 16 212 18 228 28C240 35.500 252 44 262 53.500C196 56 108 56 42 51z" fill="url(#${glass})"/>
  <path d="M170 16.500l-3 39h8l3-39zM98 17.500l-8 37h8l7-37.300z" fill="#0b0d11"/><path d="M190 17C212 18 226 24 242 37L230 54 186 55z" fill="#fff" opacity=".07"/>
  <path d="M66 7.500H196" stroke="#c9cfd8" stroke-width="2.200" stroke-linecap="round"/><path d="M54 15.500C72 11 104 9.500 150 9.500C198 9.500 220 12 236 22C252 32 268 43 280 53C314 53 346 56 366 64" fill="none" stroke="#fff" stroke-width="1.200" opacity=".55"/>
  <path d="M44 72C120 66 250 66 344 75" fill="none" stroke="#fff" stroke-width="1.100" opacity=".4"/><path d="M55 118A36 36 0 0 1 126 116H284A36 36 0 0 1 355 118" fill="none" stroke="#0e1512" stroke-width="7"/>
  <g fill="none" stroke="#00000066" stroke-width="1.100"><path d="M171 56C169 74 169 94 173 112M266 54C273 72 271 92 264 108M96 55C94 66 104 76 118 92"/></g>
  <g fill="none" stroke="#0007" stroke-width="2.800" stroke-linecap="round"><path d="M180 70h16M104 69h16"/></g><g fill="none" stroke="#fff7" stroke-width=".9" stroke-linecap="round"><path d="M180 68.600h16M104 67.600h16"/></g>
  <path d="M246 54c0-7 4-10.500 12-10.500 4.500 0 5.500 4.500 4 9.800z" fill="${q[2]}"/><path d="M344 62C360 63 374 68 382 77C368 77.500 352 72 344 62z" fill="#f3faff"/><path d="M19 66C24 58 28 52 34 50C36 60 32 72 17 80z" fill="#ff4438"/><path d="M360 106h24M20 107h30" stroke="#0006" stroke-width="2.500"/>${wheel(90,108,30)}${wheel(320,108,30)}`
    : `<ellipse cx="200" cy="126.500" rx="196" ry="7" fill="url(#crd)"/><path d="M56 92h294v20H56z" fill="#07080a"/>
  <path d="M14 97C12.500 90 12.500 82 13.500 74C14.500 64 15.500 57 18 52.500C19.500 50 24 48.500 32 46.500C50 42 66 35 86 27C114 15.500 144 10 178 10C222 10 254 23 292 49C322 51.500 352 58 370 67.500C382 74 387 83 387 94C387 103 385 109 378 109L350 109A32.500 32.500 0 1 0 290 109L118 109A32.500 32.500 0 1 0 58 109L24 109C18 109 15 104 14 97z" fill="url(#crb)"/>
  <path d="M22 100C60 103 330 104 386 98C386 105 384 109 378 109L350 109 290 109 118 109 58 109 24 109C20.500 109 18 106.500 16.500 103z" fill="#14171c" opacity=".55"/>
  <path d="M78 44.500C108 27 140 17 178 17C216 17 246 30 276 50.500C212 53 140 52 78 44.500z" fill="url(#${glass})"/>
  <path d="M178 17l-3.500 34.500h6l3-34.400zM120 26.500l-13 21.500 4.500.5 13-23.500z" fill="#0b0d11"/><path d="M200 18.500C222 21 240 31 258 43L240 51.500 192 52z" fill="#fff" opacity=".08"/><path d="M96 40.500C122 27 148 20.500 174 20L172 25C146 26.500 124 32 106 42z" fill="#fff" opacity=".12"/><path d="M78 44.500C140 52 212 53 276 50.500" fill="none" stroke="#fff" stroke-width="1" opacity=".55"/>
  <path d="M32 46.500C50 42 66 35 86 27C114 15.500 144 10 178 10C222 10 254 23 292 49" fill="none" stroke="#fff" stroke-width="1.400" opacity=".85"/><path d="M292 49C322 51.500 352 58 370 67.500" fill="none" stroke="#fff" stroke-width="1.400" opacity=".7"/>
  <path d="M46 63C130 58 250 60 340 70" fill="none" stroke="#fff" stroke-width="1.300" opacity=".55"/><path d="M46 65C130 60 250 62 340 72" fill="none" stroke="#000" stroke-width="1.200" opacity=".14"/><path d="M124 92C180 97 240 97 284 90" fill="none" stroke="#fff" stroke-width="1.600" opacity=".35"/>
  <g fill="none" stroke="#00000052" stroke-width="1"><path d="M177.500 51.500C175 68 175 88 178 101M274 51C281 66 279 82 273 92M108 48C106 58 114 66 121 80"/></g>
  <g fill="none" stroke="#0005" stroke-width="1.800" stroke-linecap="round"><path d="M185 60.500h15M120 59h15"/></g>
  <path d="M254 51c-1-6 4-9.500 12-9.500 4.500 0 5.500 4 4 9.200z" fill="${q[1]}"/><path d="M254 51c-.5-2 0-3.500 1-5h14.500l-.5 4.700z" fill="#0006"/>
  <path d="M338 60C354 61.500 368 66 377 73.500C364 74 348 69 338 60z" fill="#1b222c"/><path d="M341 61.500C355 63 367 67 375.500 73" stroke="#f3fbff" stroke-width="2.600" fill="none" stroke-linecap="round"/><path d="M15.500 58C24 55 38 53.500 52 53C48 57.500 32 61 14.800 62.500z" fill="#e9372c"/><path d="M16 58.300C26 55.500 38 54.200 50 53.600" stroke="#ffb0a6" stroke-width="1" fill="none"/>
  <path d="M362 92C372 92.500 380 91 386 88.500" stroke="#0006" stroke-width="2.600" fill="none" stroke-linecap="round"/>${wheel(88,97,29)}${wheel(320,97,29)}${port ? `<g class="prt"><circle cx="60" cy="59" r="3.400"/></g>` : ""}`;
  return `<svg class="cr" viewBox="0 0 400 ${suv ? 146 : 134}" width="100%" style="display:block;overflow:visible" aria-hidden="true">${defs}${body}</svg>`;
}
