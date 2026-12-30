// The whole styles to pick from ("Style"): on a page, what all its tiles wear
// and what is behind them; on a tile, its own where that is not its page's. Each
// is a small tile drawn in it by the stage's own drawing, on the style's own
// page color. Pointing at one tries it on the stage.
//
// Stored as `dress` (page-keys.json). On a page: a style's id, absent for the
// app's own. On a tile: absent for the page's, "none" for the app's own on a
// dressed page.

import { type TemplateResult, css, html, nothing } from "lit";
import { uiIcon } from "../ui-icons.js";
import { watchAddStyleSample } from "./add-tile-samples.js";
import { type TileSettingsHost, hostDevice } from "./editor-host.js";
import { DRESS_KEY, DRESS_NONE, liveDressEntry, offeredDresses } from "./live/dress/list.js";
import { type WatchPage, type WatchPageTile, type WatchPagesDocument, WATCH_SCREENS_KEY } from "./model.js";
import { pickedMixed } from "./multi-pick.js";
import { setWatchPageDress } from "./page-settings-model.js";
import { endPageTry, tryPageEdit } from "./page-settings.js";
import { endTileTry, tryTileEdit } from "./picture-choice.js";
import { type DrawnSample, drawTileSample, stepThroughCards } from "./tile-look-cards.js";
import { editTile, withOptional } from "./tile-settings-model.js";
import { commit } from "./tile-settings.js";
import { whenSeen } from "./when-seen.js";

export const STYLE_WORDS = {
  title: "Style",
  own: "The app's own",
  page: "As the page",
  mixed: "The picked tiles have more than one style.",
  over: "The page's own color, photo or pattern stays behind the tiles.",
} as const;

/** The document with the tile in a style of its own: an id, "none" for the
 * app's own, undefined for the page's. */
export function setWatchTileDress(document: WatchPagesDocument, pageId: string, tileId: string, dress: string | undefined): WatchPagesDocument {
  if (dress !== undefined && dress !== DRESS_NONE && liveDressEntry(dress) === undefined) return document;
  return editTile(document, pageId, tileId, (tile) => withOptional(tile, DRESS_KEY, dress));
}

/** What a page's or a tile's style is called. One this panel does not know is
 * kept, and drawn as the app's own. */
export function styleName(dress: unknown, onTile = false): string {
  if (typeof dress !== "string" || dress === "") return onTile ? STYLE_WORDS.page : STYLE_WORDS.own;
  return dress === DRESS_NONE ? STYLE_WORDS.own : liveDressEntry(dress)?.name ?? "A newer style";
}

interface StyleCard {
  /** What is stored; undefined leaves the key out. */
  value: string | undefined;
  name: string;
  /** The color behind its sample: the style's own page. */
  ground: string | undefined;
}

/** Those offered, and the one in use. */
const styles = (now: unknown): StyleCard[] => offeredDresses(now).map((one) => ({ value: one.id, name: one.name, ground: one.colors.page }));

/** The room of a sample. */
const ROOM = { width: 104, height: 66 } as const;

interface StyleCardsInput {
  host: TileSettingsHost;
  label: string;
  cards: readonly StyleCard[];
  /** The one in use; undefined for picked tiles that differ, `{}` for none. */
  now: { value: string | undefined } | undefined;
  sample: (card: StyleCard) => DrawnSample | undefined;
  deps: readonly unknown[];
  tryIt: (card: StyleCard) => void;
  end: () => void;
  pick: (card: StyleCard) => void;
}

function renderStyles(input: StyleCardsInput): TemplateResult {
  const { host, now } = input;
  const isOn = (card: StyleCard) => now !== undefined && card.value === now.value;
  const entry = input.cards.find(isOn) ?? input.cards[0];
  const left = (e: FocusEvent) => {
    const to = e.relatedTarget;
    if (!(to instanceof Node && (e.currentTarget as HTMLElement).contains(to))) input.end();
  };
  return html`<div class="st-grid" role="radiogroup" aria-label=${input.label} @pointerleave=${input.end} @focusout=${left}
    @keydown=${(e: KeyboardEvent) => stepThroughCards(e, ".st-card:not(:disabled)")}>
    ${input.cards.map((card) => {
      const on = isOn(card);
      const tryIt = () => { if (on) input.end(); else input.tryIt(card); };
      return html`<button type="button" role="radio" class="st-card ${on ? "on" : ""}" data-style=${card.value ?? "page"} aria-checked=${on ? "true" : "false"} tabindex=${card === entry ? "0" : "-1"}
        ?disabled=${host.busy} @pointerenter=${(e: PointerEvent) => { if (e.pointerType !== "touch") tryIt(); }} @focus=${tryIt}
        @click=${() => { input.end(); if (!on) input.pick(card); }}>
        <span class="st-well" style=${card.ground === undefined ? nothing : `background:${card.ground}`}>${whenSeen([card.value, ...input.deps], () => {
          const sample = input.sample(card);
          return (sample === undefined ? undefined : drawTileSample(host.pictureFrame, sample, ROOM)) ?? nothing;
        })}</span>
        <span class="st-name"><span>${card.name}</span>${on ? html`<i class="tl-tick" aria-hidden="true">${uiIcon("check")}</i>` : nothing}</span></button>`;
    })}
  </div>`;
}

/** The page without its tiles, which say nothing of a sample. */
function bare(page: WatchPage): WatchPage {
  const { items: _items, [WATCH_SCREENS_KEY]: _screens, ...rest } = page as WatchPage & Record<string, unknown>;
  return rest as unknown as WatchPage;
}

function note(text: string | undefined): TemplateResult | typeof nothing {
  return text === undefined ? nothing : html`<div class="hint warn keep ts-under" role="status">${text}</div>`;
}

/** Which devices of the page do not draw the style it wears. */
export function styleOffNote(host: { readonly styleOff?: string | undefined }, dress: unknown): TemplateResult | typeof nothing {
  return liveDressEntry(dress) === undefined || host.styleOff === undefined ? nothing : note(`${host.styleOff} The app's own look is drawn there.`);
}

/** The page's Style: the app's own, then those offered. `page` is what is stored. */
export function renderPageStyle(sh: TileSettingsHost, plain: boolean): TemplateResult {
  const dress = sh.page[DRESS_KEY];
  const known = liveDressEntry(dress);
  const device = hostDevice(sh);
  const page = bare(sh.page);
  const set = (card: StyleCard) => (d: WatchPagesDocument) => setWatchPageDress(d, sh.pageId, card.value);
  return html`${renderStyles({
    host: sh, label: "Page style",
    cards: [{ value: undefined, name: STYLE_WORDS.own, ground: undefined }, ...styles(dress)],
    now: dress === undefined || known !== undefined ? { value: known?.id } : undefined,
    sample: (card) => watchAddStyleSample(page, card.value, device),
    deps: [pageKey(page), device, sh.icons, sh.pictureKey],
    tryIt: (card) => tryPageEdit(sh, set(card), `Style: ${card.name}`),
    end: () => endPageTry(sh),
    pick: (card) => commit(sh, "dress", set(card)),
  })}
  ${known === undefined || plain ? nothing : html`<div class="hint keep ts-under">${STYLE_WORDS.over}</div>`}
  ${styleOffNote(sh, dress)}`;
}

/** A page's own look, but for the style, as one string: the samples are drawn
 * again when it changes, not at every edit of a tile. */
function pageKey(page: WatchPage): string {
  const { [DRESS_KEY]: _dress, ...rest } = page as WatchPage & Record<string, unknown>;
  return JSON.stringify(rest);
}

/** Whether a tile's Style is offered: a live tile and a button wear one. */
export function tileStyleOffered(host: Pick<TileSettingsHost, "domainStyle" | "styles">): boolean {
  const level = host.styles?.level;
  return host.domainStyle !== true && level !== "kind" && level !== "page";
}

/** A tile's own Style: the page's, the app's own, then those offered, each drawn with
 * the tile itself. */
export function renderTileStyle(host: TileSettingsHost): TemplateResult {
  const { tile } = host;
  const dress = tile[DRESS_KEY];
  const mixed = pickedMixed(host, (t: WatchPageTile) => t[DRESS_KEY]);
  const ofPage = liveDressEntry(host.page[DRESS_KEY]);
  const page = bare(host.page);
  const known = dress === undefined || dress === DRESS_NONE || liveDressEntry(dress) !== undefined;
  const { [DRESS_KEY]: _dress, ...undressed } = tile as WatchPageTile & Record<string, unknown>;
  const set = (card: StyleCard) => (d: WatchPagesDocument) => setWatchTileDress(d, host.pageId, host.tileId, card.value);
  return html`${renderStyles({
    host, label: "Tile style",
    cards: [
      // On a page without a style both are the app's own: one is enough.
      ...(ofPage === undefined && dress === DRESS_NONE ? [] : [{ value: undefined, name: ofPage === undefined ? STYLE_WORDS.own : `${STYLE_WORDS.page} (${ofPage.name})`, ground: ofPage?.colors.page }]),
      ...(ofPage === undefined && dress !== DRESS_NONE ? [] : [{ value: DRESS_NONE, name: STYLE_WORDS.own, ground: undefined }]), ...styles(dress),
    ],
    now: mixed || !known ? undefined : { value: dress as string | undefined },
    sample: (card) => {
      const worn = { ...undressed, gridCol: 0, gridRow: 0, ...(card.value === undefined ? {} : { [DRESS_KEY]: card.value }) } as WatchPageTile;
      return { page: { ...page, items: [worn] } as unknown as WatchPage, tile: worn };
    },
    deps: [host.hass.states[String(tile.entityId ?? "")], JSON.stringify(undressed), JSON.stringify(page), host.icons, host.pictureKey],
    tryIt: (card) => tryTileEdit(host, set(card), `Style: ${card.name}`),
    end: () => endTileTry(host),
    pick: (card) => commit(host, "dress", set(card)),
  })}
  ${mixed ? html`<div class="hint keep ts-under">${STYLE_WORDS.mixed}</div>` : nothing}
  ${dress === undefined || dress === DRESS_NONE || host.styleOff === undefined ? nothing : note(`${host.styleOff} The app's own look is drawn there.`)}`;
}

export const styleCardStyles = css`
  .st-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(112px, 100%), 1fr)); gap: 8px; min-width: 0; }
  button.st-card {
    display: flex; flex-direction: column; gap: 5px; min-width: 0; padding: 5px 5px 7px; border: 1px solid var(--wa-line); border-radius: 13px;
    background: var(--wa-raised, var(--wa-card)); color: var(--wa-ink); font: inherit; text-align: left; cursor: pointer;
    transition: border-color .12s ease-out, background-color .12s ease-out;
  }
  button.st-card:hover:not(:disabled) { border-color: var(--wa-line-strong); background: var(--wa-hover, var(--wa-panel)); }
  button.st-card:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  button.st-card.on { border-color: var(--wa-hue-green, #1d8455); box-shadow: inset 0 0 0 1px var(--wa-hue-green, #1d8455); }
  button.st-card.on:focus-visible { box-shadow: var(--wa-ring); }
  button.st-card:disabled { cursor: default; opacity: .55; }
  /* The style's own page behind its sample, the device's black for the rest. */
  .st-well { height: 82px; border-radius: 9px; display: grid; place-items: center; overflow: hidden; background: #08090a; box-shadow: inset 0 0 0 1px rgba(127, 127, 127, .22); }
  .st-well .at-pic { transition: none; }
  .st-name { display: flex; align-items: flex-start; gap: 6px; min-height: 18px; padding: 0 4px; font-size: 12.5px; font-weight: 500; line-height: 1.25; }
  .st-name > span { min-width: 0; overflow-wrap: anywhere; }
  @media (prefers-reduced-motion: reduce) { button.st-card { transition: none; } }
`;
