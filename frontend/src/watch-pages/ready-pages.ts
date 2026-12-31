// The ready-made pages of live tiles in New page (`new-page-sheet.ts`): a card
// for each, with a small picture of the page this home would get, laid out by
// Home Assistant (`ready-page.ts`). A page the home cannot fill yet says why
// and cannot be picked. What a page asks first (which bedroom, TV or car) is
// asked on its card.

import { type TemplateResult, css, html, nothing } from "lit";
import { isAndroidPlatform } from "../device-platform.js";
import type { DeviceKind } from "../library/client.js";
import { drawnAs } from "../page-kind.js";
import type { IconProvider } from "../renderer.js";
import { MIN_VERSION_FOR_LIVE_TILES, liveTilesFor, looksFor, oneLookAtVersion, slidesFor, subjectsFor, touchFor, versionForCopy } from "../version.js";
import { type LinkDevice, joinWords } from "./devices.js";
import { DRESS_KEY, DRESS_NONE } from "./live/dress/list.js";
import { liveIsLook, liveIsSubject, livePage, liveTileFaces } from "./live-tiles.js";
import { type WatchPage, watchPageTiles } from "./model.js";
import type { ReadyLivePage, ReadyPageAsk } from "./ready-page.js";
import { symbolChip } from "./tile-chip.js";
import { stepThroughCards } from "./tile-look-cards.js";
import { whenSeen } from "./when-seen.js";

/** Whether the device's app draws live tiles, as the integration reads it for
 * the apps (`live_tiles.draws_live`). A version not told yet reads as new
 * enough, as everywhere in the panel. */
export function deviceDrawsLive(device: Pick<LinkDevice, "appVersion" | "appBuild">): boolean {
  return liveTilesFor(device.appVersion, device.appBuild);
}

/** The app the ones too old for live tiles need: its version, or the next
 * build for one that has the version already. An Android app has version
 * numbers of its own. */
function neededApp(old: readonly LinkDevice[]): string {
  return old.some((device) => device.platform !== undefined || oneLookAtVersion(device.appVersion, MIN_VERSION_FOR_LIVE_TILES)) ? "a newer HouseLit" : `HouseLit ${versionForCopy(MIN_VERSION_FOR_LIVE_TILES)}`;
}

/** Why the devices of a page show no live tiles on it, for Add a tile and a
 * tile's settings; undefined when all of them do. */
export function liveOffText(devices: readonly LinkDevice[]): string | undefined {
  const old = devices.filter((device) => !deviceDrawsLive(device));
  if (old.length === 0) return undefined;
  return `${joinWords(old.map((device) => device.name))} ${old.length === 1 ? "needs" : "need"} ${neededApp(old)} for live tiles.`;
}

/** Whether the device's app draws the later looks and the styles, as the
 * integration reads it (`live_tiles.draws_looks`). */
export function deviceDrawsLooks(device: Pick<LinkDevice, "appVersion" | "appBuild">): boolean {
  return looksFor(device.appVersion, device.appBuild);
}

/** Why the devices of a page do not show the later looks on it, or its style
 * (`what`); undefined when all of them do. */
export function looksOffText(devices: readonly LinkDevice[], what = "the newer looks"): string | undefined {
  const old = devices.filter((device) => !deviceDrawsLooks(device));
  if (old.length === 0) return undefined;
  return `${joinWords(old.map((device) => device.name))} ${old.length === 1 ? "needs" : "need"} ${neededApp(old)} for ${what}.`;
}

/** Whether the device's app draws the tiles for new subjects, as the
 * integration reads it (`live_tiles.draws_subjects`). */
export function deviceDrawsSubjects(device: Pick<LinkDevice, "appVersion" | "appBuild" | "platform">): boolean {
  return subjectsFor(device.appVersion, device.appBuild, isAndroidPlatform(device.platform));
}

/** Why the devices of a page do not show the tiles for new subjects on it;
 * undefined when all of them do. */
export function subjectsOffText(devices: readonly LinkDevice[]): string | undefined {
  const old = devices.filter((device) => !deviceDrawsSubjects(device));
  if (old.length === 0) return undefined;
  return `${joinWords(old.map((device) => device.name))} ${old.length === 1 ? "needs" : "need"} ${neededApp(old)} for the newest tiles.`;
}

const oldFor = (devices: readonly LinkDevice[], reads: typeof slidesFor): LinkDevice[] =>
  devices.filter((device) => !reads(device.appVersion, device.appBuild, isAndroidPlatform(device.platform)));

/** The names of the devices of a page that do not read `slide` of a tile, and of
 * those that do not read its other touches (`tile-touch.ts`). */
export function touchOffNames(devices: readonly LinkDevice[]): { slides: readonly string[]; touch: readonly string[] } {
  return { slides: oldFor(devices, slidesFor).map((device) => device.name), touch: oldFor(devices, touchFor).map((device) => device.name) };
}

/** Why what a hold and a slide sets cannot be picked for a whole page;
 * undefined when every device of it reads that (`slide` of a tile). */
export function slidesOffText(devices: readonly LinkDevice[]): string | undefined {
  const old = oldFor(devices, slidesFor);
  if (old.length === 0) return undefined;
  return `${joinWords(old.map((device) => device.name))} ${old.length === 1 ? "needs" : "need"} a newer HouseLit to pick what each way sets.`;
}

/** What devices with an older app do not draw of a page, or of tiles on their
 * way to one, a line for each reason. What needs an app with the later looks is
 * what `needs_looks` in live_tiles.py says. */
export function copyOffLines(page: WatchPage, devices: readonly LinkDevice[]): string[] {
  const tiles = watchPageTiles(page);
  const faces = tiles.map(liveTileFaces).filter((of) => of.length > 0);
  const live = faces.length === 0 ? undefined : liveOffText(devices);
  const looks = faces.some((of) => of.every(liveIsLook)) ? looksOffText(devices.filter(deviceDrawsLive)) : undefined;
  const subjects = faces.some((of) => of.every(liveIsSubject)) ? subjectsOffText(devices.filter(deviceDrawsLooks)) : undefined;
  const styled = [page, ...tiles].some((held) => typeof held[DRESS_KEY] === "string" && held[DRESS_KEY] !== "" && held[DRESS_KEY] !== DRESS_NONE);
  const style = styled ? looksOffText(devices, "the style") : undefined;
  return [
    ...(live === undefined ? [] : [`${live} Live tiles are buttons there.`]),
    ...(looks === undefined ? [] : [`${looks} Those tiles are buttons there.`]),
    ...(subjects === undefined ? [] : [`${subjects} Those tiles are buttons there.`]),
    ...(style === undefined ? [] : [`${style} The app's own look is drawn there.`]),
  ];
}

/** The first board of the pages made of the later looks. */
const LOOKS_PAGES_FROM = 41;

/** Whether a page is one of those: only an app that draws the later looks can
 * have it. */
export function readyNeedsLooks(kind: string | undefined): boolean {
  return kind !== undefined && (livePage(kind)?.board ?? 0) >= LOOKS_PAGES_FROM;
}

/** The first board of the pages with tiles for new subjects. */
const SUBJECTS_PAGES_FROM = 80;

/** Whether a page is one of those. */
export function readyNeedsSubjects(kind: string | undefined): boolean {
  return kind !== undefined && (livePage(kind)?.board ?? 0) >= SUBJECTS_PAGES_FROM;
}

/** Why the devices ticked cannot have a page of live tiles, or undefined.
 * `kind` is which page it is. */
export function liveRefusal(ticked: readonly LinkDevice[], kind?: string): string | undefined {
  const draws = readyNeedsSubjects(kind) ? deviceDrawsSubjects : readyNeedsLooks(kind) ? deviceDrawsLooks : deviceDrawsLive;
  const old = ticked.filter((device) => !draws(device));
  if (old.length === 0) return undefined;
  const names = joinWords(old.map((device) => device.name));
  const one = old.length === 1;
  return `${names} ${one ? "needs" : "need"} ${neededApp(old)}. Update ${one ? "it, or untick it" : "them, or untick them"}.`;
}

/** The answer to what a page asks: the one picked while it is still there,
 * else Home Assistant's best guess. Undefined for a page that asks nothing. */
export function readyPick(page: ReadyLivePage, picks: Readonly<Record<string, string>> | undefined): string | undefined {
  const options = page.ask?.options ?? [];
  return options.find((option) => option.id === picks?.[page.kind])?.id ?? options[0]?.id;
}

/** What `ready_page/build` is asked for the page, but for its name, id and
 * device. */
export function readyAsk(page: ReadyLivePage, picks: Readonly<Record<string, string>> | undefined): Pick<ReadyPageAsk, "kind" | "live" | "area_id" | "entity_ids"> {
  const id = readyPick(page, picks);
  return {
    kind: page.kind,
    live: true,
    ...(id === undefined ? {} : page.ask?.send === "area_id" ? { area_id: id } : { entity_ids: [id] }),
  };
}

/** Whether a new page is for an iPad alone. */
export function isOnlyPad(kinds: readonly DeviceKind[]): boolean {
  return kinds.length > 0 && kinds.every((kind) => kind === "ipad");
}

/** How wide a page is drawn on its card, alone or beside `both`. An iPad's is
 * drawn wider than what it asks for (`renderPageRowPicture`). */
export function readyPictureWidth(kind: DeviceKind, both: boolean): number {
  if (kind === "ipad") return both ? 62 : 118;
  return drawnAs(kind) === "iphone" ? (both ? 70 : 78) : both ? 50 : 104;
}

/** The groups of the pages, in the order drawn. */
export type ReadyGroupKey = "home" | "rooms" | "moments" | "glance";
export const READY_GROUPS: readonly { key: ReadyGroupKey; title: string; line: string }[] = [
  { key: "home", title: "Around the home", line: "One subject each" },
  { key: "rooms", title: "Rooms", line: "For the room you are in" },
  { key: "moments", title: "Moments", line: "For what you are doing" },
  { key: "glance", title: "At a glance", line: "To be read from across the room" },
];

const READY_GROUPED: Readonly<Record<string, ReadyGroupKey>> = {
  bathroom: "rooms", bedroom: "rooms", living: "rooms", laundry: "rooms", garage: "rooms", hallway: "rooms",
  movie: "moments", dinner: "moments", game: "moments", focus: "moments", workout: "moments", holidays: "moments",
  gameday: "moments", cookout: "moments", chores: "home", health: "home", baby: "home", lab: "home",
};

/** The group of a page. A later one of no other group is read at a glance. */
export function readyGroupOf(page: Pick<ReadyLivePage, "kind">): ReadyGroupKey {
  return readyNeedsLooks(page.kind) ? READY_GROUPED[page.kind] ?? "glance" : "home";
}

/** The pages this home can fill first, group by group, each group in Home
 * Assistant's order. */
export function readyOrder(pages: readonly ReadyLivePage[]): ReadyLivePage[] {
  const ordered = READY_GROUPS.flatMap(({ key }) => pages.filter((page) => readyGroupOf(page) === key));
  return [...ordered.filter((page) => page.ready), ...ordered.filter((page) => !page.ready)];
}

export interface ReadyPagesInput {
  /** Undefined while Home Assistant has not answered. */
  pages: readonly ReadyLivePage[] | undefined;
  /** The one picked, by its kind. */
  on: string | undefined;
  picks: Readonly<Record<string, string>> | undefined;
  /** The kinds of device the new page is for. */
  kinds: readonly DeviceKind[];
  busy: boolean;
  icons: IconProvider | undefined;
  /** The page as this home gets it, small; undefined until it is laid out. */
  picture?: (page: ReadyLivePage, kind: DeviceKind) => TemplateResult | undefined;
  /** Changes when that picture does, so the ones off the screen wait. */
  pictureKey?: (page: ReadyLivePage) => unknown;
  onPage: (kind: string) => void;
  onPick: (kind: string, id: string) => void;
}

function chip(input: ReadyPagesInput, page: ReadyLivePage): TemplateResult {
  return symbolChip(input.icons, page.icon, livePage(page.kind)?.wash[0]);
}

function readyCard(input: ReadyPagesInput, page: ReadyLivePage, entry: boolean): TemplateResult {
  const on = input.on === page.kind;
  const pick = readyPick(page, input.picks);
  return html`<div class="rp-card ${on ? "on" : ""}">
    <button type="button" class="rp-b" role="radio" aria-checked=${on ? "true" : "false"} data-ready=${page.kind} title=${page.line} tabindex=${entry ? "0" : "-1"}
      ?disabled=${input.busy} @click=${() => input.onPage(page.kind)}>
      <span class="rp-art ${input.kinds.includes("iphone") ? "" : isOnlyPad(input.kinds) ? "p" : "w"}">${whenSeen([page.kind, pick, input.kinds.join(), input.pictureKey?.(page), input.icons, input.picture === undefined], () =>
        input.kinds.map((kind) => input.picture?.(page, kind) ?? html`<span class="rp-wait ${kind === "watch" ? "" : kind === "ipad" ? "pd" : "ph"}"></span>`))}</span>
      <span class="rp-n">${chip(input, page)}<span>${page.name}</span></span>
      <span class="rp-line">${page.line}</span>
      <span class="pick-tick ${on ? "" : "off"}" aria-hidden="true">${on ? html`<svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg>` : nothing}</span>
    </button>
    ${!on || page.ask === undefined ? nothing : html`<label class="rp-ask"><span>${page.ask.words}</span>
      <select ?disabled=${input.busy} @change=${(e: Event) => input.onPick(page.kind, (e.target as HTMLSelectElement).value)}>
        ${page.ask.options.map((option) => html`<option value=${option.id} ?selected=${option.id === pick}>${option.name}</option>`)}
      </select></label>`}
  </div>`;
}

/** The cards, and under them the pages this home has nothing for yet. */
export function renderReadyPages(input: ReadyPagesInput): TemplateResult | typeof nothing {
  if (input.pages?.length === 0) return nothing;
  const pages = input.pages === undefined ? [] : readyOrder(input.pages);
  const no = pages.filter((page) => !page.ready);
  const yes = pages.filter((page) => page.ready);
  // Tab comes to the one picked, or the first; the arrow keys go on from there.
  const entry = yes.find((page) => page.kind === input.on) ?? yes[0];
  return html`<div class="rp" role="radiogroup" aria-label="Ready-made pages" @keydown=${(e: KeyboardEvent) => stepThroughCards(e, ".rp-b:not(:disabled)")}>
    <p class="rp-head"><b>Ready-made pages</b><span>Filled with your own devices. Change anything after.</span></p>
    ${input.pages === undefined ? html`<p class="rp-none" role="status">Looking at your home…</p>`
      : READY_GROUPS.map((group) => {
        const mine = yes.filter((page) => readyGroupOf(page) === group.key);
        if (mine.length === 0) return nothing;
        // An older integration has the one group, which needs no title.
        const only = mine.length === yes.length;
        return html`${only ? nothing : html`<p class="rp-group"><b>${group.title}</b><span>${group.line}</span></p>`}
          <div class="rp-grid ${input.kinds.includes("ipad") ? "wide" : ""}" role="group" aria-label=${only ? nothing : group.title}>${mine.map((page) => readyCard(input, page, page === entry))}</div>`;
      })}
    ${no.length === 0 ? nothing : html`<p class="rp-none">Not for your home yet</p>
      <ul class="rp-no">${no.map((page) => html`<li title=${page.line}>${chip(input, page)}<span><b>${page.name}</b><i>${page.why ?? "Nothing for it yet"}</i></span></li>`)}</ul>`}
  </div>`;
}

export const readyPagesStyles = css`
  .rp { display: flex; flex-direction: column; gap: 9px; margin-top: 5px; }
  .rp p { margin: 0; }
  .rp-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 9px; font-size: 11.5px; line-height: 1.35; color: var(--wa-muted); }
  .rp-head b { font-size: 13px; font-weight: 700; color: var(--wa-ink); }
  .rp p.rp-group { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 8px; margin-top: 7px; font-size: 11.5px; color: var(--wa-muted); }
  .rp-group b { font-size: 12.5px; font-weight: 600; color: var(--wa-ink); }
  .rp-none { font-size: 12px; color: var(--wa-muted); }
  .rp-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(140px, 100%), 1fr)); gap: 8px; }
  .rp-grid.wide { grid-template-columns: repeat(auto-fill, minmax(min(212px, 100%), 1fr)); }
  .rp-card {
    display: flex; flex-direction: column; min-width: 0; border: 1px solid var(--wa-line); border-radius: 12px;
    background: var(--wa-raised, var(--wa-card)); transition: border-color .12s ease-out, background-color .12s ease-out;
  }
  .rp-card:hover { border-color: var(--wa-line-strong); }
  .rp-card.on { border-color: var(--wa-accent); background: var(--wa-sel-bg); box-shadow: 0 0 0 2px var(--wa-sel-ring); }
  .rp-b {
    position: relative; flex: 1; display: flex; flex-direction: column; align-items: stretch; gap: 5px; min-width: 0; padding: 12px 10px 10px;
    border: 0; border-radius: 12px; background: none; color: var(--wa-muted); font: inherit; text-align: left; cursor: pointer;
  }
  .rp-b:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .rp-b:disabled { cursor: default; }
  .rp-art { display: flex; justify-content: center; align-items: flex-end; gap: 7px; height: 150px; margin-bottom: 3px; }
  .rp-art.w { height: 126px; }
  .rp-art.p { height: 122px; }
  .rp-art .lr-pic { border-radius: 12px; }
  .rp-art .lr-pic.ph { border-radius: 10px; }
  .rp-wait { width: 96px; height: 118px; border-radius: 12px; background: var(--wa-field); box-shadow: inset 0 0 0 1px var(--wa-line); }
  .rp-wait.ph { width: 78px; height: 150px; border-radius: 10px; }
  .rp-wait.pd { width: 185px; height: 122px; border-radius: 10px; }
  .rp-wait.pd:not(:only-child) { width: 97px; height: 64px; }
  .rp-art:not(.w) .rp-wait:not(.ph, .pd) { width: 50px; height: 62px; }
  .rp-wait.ph:not(:only-child) { width: 70px; height: 135px; }
  .rp-n { display: flex; align-items: center; gap: 7px; min-width: 0; font-size: 13px; font-weight: 600; color: var(--wa-ink); }
  .rp-n > span:last-child { min-width: 0; line-height: 1.2; overflow-wrap: anywhere; }
  .rp-n .at-chip { width: 22px; height: 22px; border-radius: 6px; }
  .rp-n .at-chip > svg { width: 13px; height: 13px; }
  .rp-line { font-size: 11.5px; line-height: 1.35; text-wrap: pretty; }
  .rp-ask { display: flex; flex-direction: column; gap: 4px; padding: 0 10px 10px; font-size: 11.5px; font-weight: 600; color: var(--wa-ink); }
  .rp-ask select {
    width: 100%; min-width: 0; height: 30px; padding: 0 6px; border-radius: 9px; border: 1px solid var(--wa-line-strong);
    font: inherit; font-size: 12.5px; font-weight: 500; color: var(--wa-ink); background: var(--wa-input, var(--wa-field));
  }
  .rp-no { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(200px, 100%), 1fr)); gap: 6px; margin: 0; padding: 0; list-style: none; }
  .rp-no li {
    display: flex; align-items: center; gap: 9px; min-width: 0; padding: 6px 9px 6px 7px; border: 1px dashed var(--wa-line-strong); border-radius: 12px;
  }
  .rp-no .at-chip { filter: grayscale(1); opacity: .6; }
  .rp-no span:last-child { display: flex; flex-direction: column; min-width: 0; }
  .rp-no :is(b, i) { font-size: 12.5px; font-weight: 600; font-style: normal; line-height: 1.3; color: var(--wa-muted); }
  .rp-no i { font-size: 11.5px; font-weight: 500; }
`;
