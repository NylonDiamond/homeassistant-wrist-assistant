// Every live tile's still at every size its mock draws, on an iPhone's page
// and on a watch's, for a made-up home (`live-home.ts`). See README.md.
//
//   live-tiles.html                every face
//   ?face=light,room               only these
//   ?device=watch                  only the watch's (or iphone)
//   ?sample                        with no home: what a drawer shows by itself
//   ?zoom=1.5                      CSS pixels a point

import { html, render } from "lit";
import { makeIconProvider } from "../src/icons.js";
import { type LiveDevice, type LiveFace, LIVE_FACES, LIVE_KEY } from "../src/watch-pages/live-tiles.js";
import { WaLiveStill } from "../src/watch-pages/live/still.js";
import type { WatchPageTile } from "../src/watch-pages/model.js";
import { LIVE_ENTITIES, LIVE_HOME, LIVE_STATES } from "./live-home.js";

void WaLiveStill;
const params = new URLSearchParams(location.search);
const only = params.get("face")?.split(",");
const devices = (["iphone", "watch"] as LiveDevice[]).filter((d) => params.get("device") === null || params.get("device") === d);
const sample = params.has("sample");
const zoom = Number(params.get("zoom") ?? 1.5) || 1.5;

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
  const all = LIVE_ENTITIES[face.id];
  const entityId = all !== undefined ? all[index % all.length]! : String(face.example.entityId ?? "live.X");
  const live = { ...(face.example[LIVE_KEY] as object | undefined), ...(entityId.startsWith("live.") ? { face: face.id } : {}) };
  const name = LIVE_STATES[entityId]?.attributes.friendly_name;
  return { ...face.example, id: `T${index}`, entityId, colSpan, rowSpan, gridCol: 0, gridRow: 0, tileControl: "live", live, ...(typeof name === "string" ? { customLabel: name } : {}) } as WatchPageTile;
}

function sheet(face: LiveFace, device: LiveDevice) {
  const { corner, gap } = GRID[device];
  return html`<div class=${`sheet ${device}`}><b>${device === "watch" ? "Watch" : "iPhone"}</b><div class="tiles" style=${`gap:${(gap + 8) * zoom}px`}>
    ${face.size[device].drawn.map(([cols, rows], i) => {
      const { width, height } = roomy(device, cols, rows);
      const tile = tileOf(face, i, cols, rows);
      const input = { tile, face, device, width, height, icons, ...(sample ? {} : { states: LIVE_STATES, home: LIVE_HOME }) };
      return html`<figure><div class="box" style=${`width:${width * zoom}px;height:${height * zoom}px`}><wa-live-still .input=${input} .scale=${zoom} .radius=${corner}></wa-live-still></div>
        <figcaption>${cols} x ${rows}</figcaption></figure>`;
    })}</div></div>`;
}

function draw(): void {
  const faces = LIVE_FACES.filter((face) => only === undefined || only.includes(face.id));
  render(html`${faces.map((face) => html`<section id=${face.id}><h2>${face.name} <small>${face.id}</small></h2><div class="row">${devices.map((device) => sheet(face, device))}</div></section>`)}`, document.getElementById("app")!);
  document.body.dataset["draws"] = String(++draws);
}
draw();

/** For the picture script and a tester: the words that are cut or run out of
 * their tile. */
(window as unknown as { __cut: () => string[] }).__cut = () => [...document.querySelectorAll("wa-live-still")].flatMap((el) => {
  const root = el.shadowRoot!;
  const tile = root.querySelector(".tile")!.getBoundingClientRect();
  const where = `${el.closest("section")!.id} ${el.closest(".sheet")!.classList.contains("watch") ? "watch" : "iPhone"} ${el.closest("figure")!.querySelector("figcaption")!.textContent}`;
  return [...root.querySelectorAll<HTMLElement>(".nm,.sub,.val,.big,.chip,.btn")].flatMap((word) => {
    const box = word.getBoundingClientRect();
    if (box.width === 0) return [];
    if (word.scrollWidth > word.clientWidth + 1) return [`cut: ${where}: ${word.textContent!.trim()}`];
    return box.right > tile.right + 1 || box.bottom > tile.bottom + 1 || box.left < tile.left - 1 || box.top < tile.top - 1 ? [`out of its tile: ${where}: ${word.textContent!.trim()}`] : [];
  });
});
