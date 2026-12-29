// Every live tile's still at every size its mock draws, on an iPhone's page
// and on a watch's, for a made-up home (`live-home.ts`). See README.md.
//
//   live-tiles.html                every face
//   ?face=light,room               only these
//   ?device=watch                  only the watch's (or iphone)
//   ?sample                        with no home: what a drawer shows by itself
//   ?zoom=1.5                      CSS pixels a point
//   ?dress=paper,neon              in a whole style, one after the other
//   ?dress=paper&kinds             the nine kinds of plain facts in it, with no
//                                  face; &state=rest, half, gone or long
//   ?dress=paper&page              one whole page in it: its background, live
//                                  tiles, plain buttons, a slider, a heading
//   ?quiet                         a home that answers no question
//   ?sizes=12x9,3x2                other sizes, in cells
//   ?set=look:machine              with an option chosen

import { html, render } from "lit";
import { makeIconProvider } from "../src/icons.js";
import { type LiveDevice, type LiveFace, LIVE_FACES, LIVE_KEY, PAD_FACES } from "../src/watch-pages/live-tiles.js";
import { LIVE_DRESS_LIST } from "../src/watch-pages/live/dress/list.js";
import { liveDressed, setLiveDressBase } from "../src/watch-pages/live/dress/load.js";
import { LIVE_PLAIN_KINDS } from "../src/watch-pages/live/dress/plain.js";
import { liveGround } from "../src/watch-pages/live/ground.js";
import { WaLiveStill, liveStillWaits } from "../src/watch-pages/live/still.js";
import { phoneFrameStyles, phonePagesLayout, phonePagesScreen } from "../src/phone-frame.js";
import type { WatchPageTile } from "../src/watch-pages/model.js";
import { watchPagePreviewStyles, renderWatchPagePreview } from "../src/watch-pages/preview.js";
import { watchFrameStyles } from "../src/watch-frame.js";
import { installUiFont, loadTileFont, tileFontLoaded } from "../src/font.js";
import { liveConnection } from "./live-answers.js";
import { LIVE_ENTITIES, LIVE_HOME as HOME, LIVE_STATES } from "./live-home.js";
import { DevPlain, KINDS, STATES } from "./live-kinds.js";

void WaLiveStill;
void DevPlain;
const DIST = new URL("dist/", location.href).href;
setLiveDressBase(DIST);
installUiFont(document, DIST);
const params = new URLSearchParams(location.search);
const only = params.get("face")?.split(",");
const devices = (["iphone", "watch"] as LiveDevice[]).filter((d) => params.get("device") === null || params.get("device") === d);
const sample = params.has("sample");
const LIVE_HOME = params.has("quiet") ? HOME : { ...HOME, connection: liveConnection() };
const zoom = Number(params.get("zoom") ?? 1.5) || 1.5;
const dresses: (string | undefined)[] = params.get("dress") === "all" ? LIVE_DRESS_LIST.map((one) => one.id) : params.get("dress")?.split(",") ?? [undefined];
const kinds = params.has("kinds"), whole = params.has("page");
const state = STATES[params.get("state") ?? "on"] ?? STATES["on"]!;
const sizes = params.get("sizes")?.split(",").map((one) => one.split("x").map(Number) as [number, number]);
const chosen = Object.fromEntries((params.get("set")?.split(",") ?? []).map((one) => one.split(":") as [string, string]));
/** What the kinds are drawn at: large, square, tall, one line, small. */
const KIND_SIZES: Record<LiveDevice, [number, number][]> = { iphone: [[12, 6], [6, 5], [4, 6], [12, 2], [3, 4]], watch: [[12, 7], [6, 7], [12, 3], [6, 5], [4, 4]] };

/** The grid of the mocks, in points: the first column, the row step, the gap
 * and the corners. */
const GRID = { iphone: { width: 361, gap: 10, row: 32.6, corner: 22 }, watch: { width: 198, gap: 4, row: 16.3, corner: 16 } };
const roomy = (device: LiveDevice, cols: number, rows: number) => {
  const grid = GRID[device];
  return { width: (cols * (grid.width + grid.gap)) / 12 - grid.gap, height: rows * grid.row - grid.gap };
};

let draws = 0;
const icons = makeIconProvider(() => draw());

function tileOf(face: LiveFace, index: number, colSpan: number, rowSpan: number): WatchPageTile {
  // An iPad's own face has no example in its table: the home's living room.
  const example: Partial<LiveFace["example"]> = face.example ?? { [LIVE_KEY]: { face: face.id, set: { area: "living_room" } } };
  const all = LIVE_ENTITIES[face.id];
  const entityId = all !== undefined ? all[index % all.length]! : String(example.entityId ?? `live.${face.id}`);
  const { with: roles, ...rest } = (example[LIVE_KEY] ?? {}) as { set?: object; with?: object };
  // The example's own sensors are of its own print, and not of this one.
  const own: { set?: object } = roles === undefined || (face.board === 60 && entityId !== example.entityId) ? rest : { ...rest, with: roles } as { set?: object };
  const live = { ...own, ...(entityId.startsWith("live.") ? { face: face.id } : {}), ...(params.has("set") ? { face: face.id, set: { ...own?.set, ...chosen } } : {}) };
  const name = LIVE_STATES[entityId]?.attributes.friendly_name;
  return { ...example, id: `T${index}`, entityId, colSpan, rowSpan, gridCol: 0, gridRow: 0, tileControl: "live", live, ...(typeof name === "string" ? { customLabel: name } : {}) } as WatchPageTile;
}

/** The page of a style behind its tiles. */
const behind = (dress: string | undefined, device: LiveDevice) => (dress === undefined ? "" : html`<div class="behind">${liveGround({ dress, page: true, watch: device === "watch", scale: zoom, size: { width: 1400, height: 2400 } })}</div>`);

function kindSheet(kind: (typeof LIVE_PLAIN_KINDS)[number], device: LiveDevice, dress: string) {
  return html`<div class=${`sheet ${device}`}>${behind(dress, device)}<div class="tiles" style=${`gap:${(GRID[device].gap + 8) * zoom}px`}>
    ${(sizes ?? KIND_SIZES[device]).map(([cols, rows], i) => {
      const { width, height } = roomy(device, cols, rows);
      return html`<figure><div class="box" style=${`width:${width * zoom}px;height:${height * zoom}px`}><dev-plain .plain=${state(KINDS[kind])} .look=${dress} .wide=${width} .high=${height} .scale=${zoom} .watch=${device === "watch"} .icons=${icons} .tick=${draws} .seed=${`${kind}${device}${i}`}></dev-plain></div>
        <figcaption>${cols} x ${rows}</figcaption></figure>`;
    })}</div></div>`;
}

function sheet(face: LiveFace, device: LiveDevice, dress: string | undefined) {
  const { corner, gap } = GRID[device];
  return html`<div class=${`sheet ${device}`}>${behind(dress, device)}<b>${device === "watch" ? "Watch" : "iPhone"}</b><div class="tiles" style=${`gap:${(gap + 8) * zoom}px`}>
    ${(sizes ?? face.size[device].drawn).map(([cols, rows], i) => {
      const { width, height } = roomy(device, cols, rows);
      const tile = tileOf(face, i, cols, rows);
      const input = { tile, face, device, width, height, icons, pageDress: dress, ...(sample ? {} : { states: LIVE_STATES, home: LIVE_HOME }) };
      return html`<figure><div class="box" style=${`width:${width * zoom}px;height:${height * zoom}px`}><wa-live-still .input=${input} .scale=${zoom} .radius=${corner}></wa-live-still></div>
        <figcaption>${cols} x ${rows}</figcaption></figure>`;
    })}</div></div>`;
}

/** A page with each sort of tile a style draws. */
const PAGE_TILES: readonly (readonly [string, number, number, number, number, Record<string, unknown>?])[] = [
  ["divider.label.light", 0, 0, 12, 1, { customLabel: "Living Room", color: "#CCD8E6" }],
  ["light.ceiling", 0, 1, 6, 7, { tileControl: "live" }], ["lock.front_door", 6, 1, 6, 7, { tileControl: "live" }],
  ["light.sofa", 0, 8, 4, 4, { color: "#F2A33C" }], ["switch.coffee_maker", 4, 8, 4, 4, { color: "#3E78C4" }], ["light.shelf", 8, 8, 4, 4],
  ["light.kitchen", 0, 12, 6, 5, { tileControl: "slider", color: "#F2A33C" }], ["sensor.living_temperature", 6, 12, 6, 5],
  ["light.desk", 0, 17, 6, 4, { dress: "none", color: "#3E78C4" }], ["light.ceiling", 6, 17, 6, 4, { tileControl: "live", live: { face: "moonlamp" } }],
];
function pageSheet(device: LiveDevice, dress: string | undefined) {
  const items = PAGE_TILES.map(([entityId, gridCol, gridRow, colSpan, rowSpan, more], i) => ({ id: `T${i}`, entityId, gridCol, gridRow, colSpan, rowSpan, customLabel: LIVE_STATES[entityId]?.attributes.friendly_name, ...more })) as unknown as WatchPageTile[];
  const page = { id: "P", name: "Living Room", items, backgroundColor: "#000000", pageTitleDisplayStyle: "plain", ...(dress === undefined ? {} : { dress }) } as never;
  const phone = device === "iphone" ? phonePagesLayout(undefined, { look: "iphone", light: params.has("light") }) : undefined;
  return html`<div>${renderWatchPagePreview({ page, pages: [page], screen: phone === undefined ? { width: 208, height: 248 } : phonePagesScreen(phone), scale: zoom, states: LIVE_STATES as never, home: LIVE_HOME, icons, ...(phone === undefined ? {} : { phone }) })}</div>`;
}
if (whole) document.head.append(Object.assign(document.createElement("style"), { textContent: `${watchPagePreviewStyles}${watchFrameStyles}${phoneFrameStyles}` }));

function draw(): void {
  // The iPad's own faces only when one is asked for by its name.
  const faces = only === undefined ? LIVE_FACES : [...LIVE_FACES, ...PAD_FACES].filter((face) => only.includes(face.id));
  const named = (dress: string | undefined) => (dress === undefined ? "" : LIVE_DRESS_LIST.find((one) => one.id === dress)?.name ?? dress);
  render(html`${dresses.map((dress) => html`${dress === undefined ? "" : html`<h1>${named(dress)} <small>${dress}</small></h1>`}${whole ? html`<section id="page" data-dress=${dress ?? ""}><div class="row">${devices.map((device) => pageSheet(device, dress))}</div></section>` : kinds && dress !== undefined
    ? LIVE_PLAIN_KINDS.filter((kind) => only === undefined || only.includes(kind)).map((kind) => html`<section id=${kind} data-dress=${dress}><h2>${kind}</h2><div class="row">${devices.map((device) => kindSheet(kind, device, dress))}</div></section>`)
    : faces.map((face) => html`<section id=${face.id} data-dress=${dress ?? ""}><h2>${face.name} <small>${face.id}</small></h2><div class="row">${devices.map((device) => sheet(face, device, dress))}</div></section>`)}`)}`, document.getElementById("app")!);
  document.body.dataset["draws"] = String(++draws);
}
// Words are measured in the tiles' own font.
let hasFont = false;
void Promise.race([loadTileFont(document), new Promise((done) => setTimeout(done, 3000))]).then(() => { hasFont = true; if (!tileFontLoaded()) console.warn("The tile font did not load"); draw(); });

/** For the picture script: whether a drawing or a style is still on its way. */
(window as unknown as { __waits: () => boolean }).__waits = () =>
  !hasFont || dresses.some((dress) => dress !== undefined && liveDressed(dress) === undefined) || [...document.querySelectorAll<WaLiveStill>("wa-live-still")].some((one) => one.input !== undefined && liveStillWaits(one.input));

/** Where a word's letters are: a line of text is taller than what is drawn of
 * it, and a box may be wider. */
function lettersOf(word: Element): DOMRect[] {
  const lines: DOMRect[] = [];
  const walk = document.createTreeWalker(word, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    if (walk.currentNode.textContent!.trim() === "") continue;
    const range = document.createRange();
    range.selectNodeContents(walk.currentNode);
    for (const line of range.getClientRects()) if (line.width > 0) lines.push(new DOMRect(line.x, line.y + line.height * 0.24, line.width, line.height * 0.54));
  }
  return lines;
}
/** What cuts a word: itself or what it stands in, as far as the tile. */
function cutsOf(word: Element, root: ShadowRoot): Element[] {
  const all: Element[] = [];
  for (let one: Element | null = word; one !== null && one.getRootNode() === root; one = one.parentElement) if (getComputedStyle(one).overflow !== "visible") all.push(one);
  return all;
}

/** For the picture script and a tester: the words that are cut or run out of
 * their tile. */
(window as unknown as { __cut: () => string[] }).__cut = () => [...document.querySelectorAll("figure wa-live-still, dev-plain")].flatMap((el) => {
  const root = el.shadowRoot!;
  const surface = root.querySelector(".tile, .dress-tile") ?? root.querySelector(".root")!;
  const tile = surface.getBoundingClientRect();
  const section = el.closest("section")!;
  const where = `${section.dataset["dress"] ? `${section.dataset["dress"]} ` : ""}${section.id} ${el.closest(".sheet")!.classList.contains("watch") ? "watch" : "iPhone"} ${el.closest("figure")!.querySelector("figcaption")!.textContent}`;
  const beyond = (line: DOMRect, box: DOMRect) => line.right > box.right + 1 || line.bottom > box.bottom + 1 || line.left < box.left - 1 || line.top < box.top - 1;
  const all = [...root.querySelectorAll<HTMLElement>(".nm,.sub,.val,.big,.chip,.btn,.print,.w-name,.w-small,.w-value,.w-big")];
  return all.flatMap((word) => {
    // A name in a chip is that name's to say.
    if (word.querySelector(".nm,.sub,.val,.big,.w-name,.w-small,.w-value,.w-big") !== null) return [];
    const lines = lettersOf(word);
    if (lines.length === 0 || getComputedStyle(word).visibility === "hidden") return [];
    if (lines.some((line) => beyond(line, tile))) return [`out of its tile: ${where}: ${word.textContent!.trim()}`];
    // A word drawn twice, once in each color, is cut where the other goes on.
    if (!word.textContent!.includes("…") && all.filter((one) => one.textContent === word.textContent).length > 1) return [];
    const cuts = cutsOf(word, root).filter((one) => one !== surface).map((one) => one.getBoundingClientRect());
    return word.textContent!.includes("…") || lines.some((line) => cuts.some((box) => beyond(line, box))) ? [`cut: ${where}: ${word.textContent!.trim()}`] : [];
  });
});
