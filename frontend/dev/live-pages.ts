// Every ready-made page as Home Assistant lays it out for the made-up homes of
// its tests (`tests/fixtures/live_pages/pages.json`), drawn as an iPhone's page
// and a watch's with the panel's own stills. `shot-pages.mjs` makes pictures of
// it. See README.md.
//
//   live-pages.html                every page
//   ?page=home,energy              only these
//   ?device=watch                  only the watch's (iphone, watch, both or ipad)
//   ?columns=8                     beside each other
//   ?zoom=1                        CSS pixels a point

import { html, render } from "lit";
import READY from "../../tests/fixtures/live_pages/pages.json";
import { makeIconProvider } from "../src/icons.js";
import type { HassEntityState } from "../src/ha-api.js";
import { padModel } from "../src/pad-frame.js";
import { DEFAULT_PHONE, phoneFrameStyles, phonePagesLayout, phonePagesScreen } from "../src/phone-frame.js";
import { type LiveDevice, LIVE_PAGES } from "../src/watch-pages/live-tiles.js";
import { setLiveDressBase } from "../src/watch-pages/live/dress/load.js";
import { type LiveHomeView, WaLiveStill, liveStillWaits } from "../src/watch-pages/live/still.js";
import type { WatchPage } from "../src/watch-pages/model.js";
import { renderWatchPagePreview, watchPagePreviewStyles } from "../src/watch-pages/preview.js";
import { watchFrameStyles } from "../src/watch-frame.js";
import { installUiFont, loadTileFont, tileFontLoaded } from "../src/font.js";
import { pagesConnection, pagesStates } from "./live-pages-home.js";

void WaLiveStill;
type Kind = LiveDevice | "ipad";
const DIST = new URL("dist/", location.href).href;
setLiveDressBase(DIST);
installUiFont(document, DIST);
const params = new URLSearchParams(location.search);
const only = params.get("page")?.split(",");
const asked = params.get("device") ?? "iphone";
const devices = (["iphone", "watch", "ipad"] as Kind[]).filter((device) => asked === device || (asked === "both" && device !== "ipad"));
const zoom = Number(params.get("zoom") ?? 1) || 1;

const FIXTURE = READY as unknown as { states: Record<string, HassEntityState>; home: LiveHomeView; pages: Record<string, Record<Kind, WatchPage>>; pad_pages: Record<string, { ipad: WatchPage }> };
const STATES = pagesStates(FIXTURE.states);
const HOME: LiveHomeView = { ...FIXTURE.home, connection: pagesConnection(STATES) };
/** As wide as most iPhones are. */
const PHONE = { ...DEFAULT_PHONE, screen: { width: 402, height: 874 } };

let draws = 0;
const icons = makeIconProvider(() => draw());

function picture(name: string, device: Kind) {
  const page = device === "ipad" ? (FIXTURE.pages[name] ?? FIXTURE.pad_pages[name])!.ipad : FIXTURE.pages[name]![device];
  const phone = device === "watch" ? undefined : phonePagesLayout(device === "ipad" ? padModel() : PHONE, { look: "iphone" });
  const screen = phone === undefined ? { width: 208, height: 248 } : phonePagesScreen(phone);
  return renderWatchPagePreview({ page, pages: [page], screen, scale: zoom, states: STATES, home: HOME, icons, ...(phone === undefined ? {} : { phone }) });
}

function draw(): void {
  const names = only ?? [...LIVE_PAGES.map((page) => page.id), ...(asked === "ipad" ? Object.keys(FIXTURE.pad_pages) : [])];
  const app = document.getElementById("app")!;
  app.style.gridTemplateColumns = `repeat(${params.get("columns") ?? 8}, max-content)`;
  render(names.map((name) => html`<figure id=${name}>
    <figcaption>${LIVE_PAGES.find((page) => page.id === name)?.name ?? name} <small>${name}</small></figcaption>
    <div class="pair">${devices.map((device) => picture(name, device))}</div></figure>`), app);
  document.body.dataset["draws"] = String(++draws);
}
document.head.append(Object.assign(document.createElement("style"), { textContent: `${watchPagePreviewStyles}${watchFrameStyles}${phoneFrameStyles}` }));
// Words are measured in the tiles' own font.
let hasFont = false;
void Promise.race([loadTileFont(document), new Promise((done) => setTimeout(done, 3000))]).then(() => { hasFont = true; if (!tileFontLoaded()) console.warn("The tile font did not load"); draw(); });

/** For the picture script: whether a drawing is still on its way. */
(window as unknown as { __waits: () => boolean }).__waits = () =>
  !hasFont || [...document.querySelectorAll<WaLiveStill>("wa-live-still")].some((one) => one.input !== undefined && liveStillWaits(one.input));
