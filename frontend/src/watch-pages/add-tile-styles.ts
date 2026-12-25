// Add a tile's rules, last in the page editor's sheet: after the shared form
// rules and the editor's own. Every class starts with `at-`. The view stands in
// the settings column (`.column.inspector`, the container `insp`) or in its
// sheet: its head is the column's, which stays at the top, and the devices and
// the cards are the column's body. Colors come from the `--wa-` tokens; only
// what stands for a device's own screen is dark in both skins.

import { css } from "lit";
import { tileChipStyles } from "./tile-chip.js";

export const addTileStyles = css`
  ${tileChipStyles}
  /* The head: which page, the view's name, what this visit added with Undo,
     and Done; under them the search, which is the first thing in the view. A
     refusal takes a line of its own. */
  .insp-head.at-bar { flex: none; display: flex; flex-direction: column; align-items: stretch; gap: 8px; padding: 9px 10px 10px 14px; min-width: 0; }
  .insp-head.at-bar, .insp-body.at-view { --at-green: var(--wa-hue-green, #1d8455); --at-go: var(--mint, #1f9d63); --at-on-go: light-dark(#fff, #123129); }
  .at-top { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .at-ttl { flex: none; }
  .at-ttl > h2 { margin: 0; font-family: var(--wa-head-font, inherit); font-size: 16px; font-weight: 600; line-height: 1.25; letter-spacing: -.01em; color: var(--wa-ink); }
  .insp-head .at-ttl > button.pe-back.at-from {
    display: flex; align-items: center; gap: 2px; width: max-content; min-height: 0; margin: 0 0 1px -5px; padding: 1px 6px 1px 0;
    border: 0; background: none; font-size: 12px; font-weight: 500; line-height: 16px; color: var(--at-green);
  }
  .at-from > span { flex: 0 1 auto; max-width: min(26ch, 40cqi); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .at-from > svg.ui-icon { flex: none; width: 13px; height: 13px; }
  .at-from:hover > span { text-decoration: underline; text-underline-offset: 2px; }
  .at-status {
    flex: 1 1 0; min-width: 0; display: flex; align-items: center; justify-content: flex-end; gap: 8px;
    font-size: 13px; color: var(--wa-muted);
  }
  .at-count { flex: none; font-weight: 600; color: var(--wa-ink); }
  .at-count:empty { display: none; }
  .at-last { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .at-tick {
    flex: none; width: 18px; height: 18px; border-radius: 50%; display: grid; place-items: center;
    background: var(--at-go); color: var(--at-on-go);
  }
  .at-tick > svg.ui-icon { width: 11px; height: 11px; }
  button.at-undo {
    flex: none; min-height: 28px; padding: 0 8px; border: 0; border-radius: 7px; background: none;
    font: inherit; font-size: 13px; font-weight: 600; color: var(--wa-ink); cursor: pointer;
    text-decoration: underline; text-decoration-color: var(--wa-line-strong); text-underline-offset: 3px;
  }
  button.at-undo:hover { background: var(--wa-panel); }
  button.at-undo:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .at-top > .pe-btn.at-done { flex: none; min-height: 32px; padding: 0 16px; }
  .at-hide { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

  .at-find { display: flex; gap: 8px; min-width: 0; }
  .at-box { position: relative; flex: 1 1 200px; min-width: 0; display: flex; align-items: center; }
  .at-box > input#at-search {
    width: 100%; min-width: 0; height: 42px; padding: 0 38px; border-radius: 11px; font-size: 15px; font-weight: 400; color: var(--wa-ink);
  }
  .at-glass { position: absolute; left: 13px; display: grid; color: var(--wa-muted); pointer-events: none; }
  .at-glass > svg.ui-icon { width: 16px; height: 16px; }
  button.at-clear {
    position: absolute; right: 5px; width: 32px; height: 32px; display: grid; place-items: center; padding: 0; border: 0; border-radius: 8px;
    background: none; color: var(--wa-muted); cursor: pointer;
  }
  button.at-clear:hover { background: var(--wa-hover, var(--wa-panel)); color: var(--wa-ink); }
  button.at-clear > svg.ui-icon { width: 13px; height: 13px; }
  .at-find > select.at-filter { flex: 0 1 auto; width: auto; height: 42px; max-width: 38%; min-width: 0; border-radius: 11px; text-overflow: ellipsis; }
  .at-find > select.at-filter.on { border-color: var(--at-green); font-weight: 600; }

  /* The body: the devices by room, then the other kinds. */
  .insp-body.at-view { position: relative; display: flex; flex-direction: column; gap: 22px; padding: 14px 2px 18px; min-width: 0; --at-cols: 4; }
  .at-sec-h { display: flex; align-items: baseline; flex-wrap: wrap; gap: 2px 12px; margin: 0; }
  .at-sec-h > h3.at-other-h {
    margin: 0; font-family: var(--wa-head-font, inherit); font-size: 15px; font-weight: 600; letter-spacing: -.01em; text-transform: none; color: var(--wa-ink);
  }
  .at-sec-h > span { font-size: 12.5px; color: var(--wa-muted); }
  .at-other { min-width: 0; padding-top: 18px; border-top: 1px solid var(--wa-line); scroll-margin-top: 118px; }
  /* First under a search that finds a kind before a device. */
  .at-other:first-child { padding-top: 0; border-top: 0; }
  button.at-jump {
    position: absolute; right: 2px; top: 10px; z-index: 1; display: inline-flex; align-items: center; gap: 4px; min-height: 28px; padding: 0 10px;
    border: 1px solid var(--wa-line); border-radius: 999px; background: var(--wa-card); color: var(--wa-soft, var(--wa-muted));
    font: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer;
  }
  button.at-jump:hover { border-color: var(--wa-line-strong); color: var(--wa-ink); }
  button.at-jump:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  button.at-jump > svg.ui-icon { width: 11px; height: 11px; }
  .at-sub { font-size: 12.5px; font-weight: 600; color: var(--wa-soft, var(--wa-muted)); }
  .at-muted { font-size: 12px; line-height: 1.4; color: var(--wa-muted); }
  .at-left-out { margin-top: 14px; }

  /* A room: its name, then its devices in as many columns as there is room. */
  .at-room + .at-room, .at-room + .at-floor, .at-floor + .at-room { margin-top: 16px; }
  .at-room-h { display: flex; align-items: baseline; gap: 4px 10px; }
  /* The title and its Add all, on the title's line whatever it says. */
  .at-room-top { display: flex; align-items: center; gap: 4px 8px; min-height: 26px; margin: 0 2px 6px; font-size: 13px; }
  .at-room.first > .at-room-top { padding-right: 110px; }
  .at-room-top > .at-room-h { min-width: 0; white-space: nowrap; }
  .at-room-top > .at-room-h > * { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .at-room-top > .at-room-h > span { flex: 0 1000 auto; }
  .at-room-top.whole:has(> .at-ask) > .at-room-h { display: none; }
  .at-room-top.whole + .at-room, .at-room-top.whole + .at-floor { margin-top: 12px; }
  button.at-all {
    position: relative; flex: none; min-height: 26px; padding: 0 10px; border: 1px solid var(--wa-line); border-radius: 13px; background: var(--wa-raised, var(--wa-card));
    font: inherit; font-size: 12px; font-weight: 600; color: var(--at-green); white-space: nowrap; cursor: pointer; scroll-margin: 130px 0 12px;
  }
  /* A finger's worth of room, with the line as low as it is. */
  button.at-all::after { content: ""; position: absolute; inset: -9px -2px; }
  button.at-all:hover { border-color: var(--wa-line-strong); background: var(--wa-hover, var(--wa-panel)); }
  button.at-all.quiet { color: var(--wa-ink); }
  button.at-all.go { border-color: transparent; background: var(--at-go); color: var(--at-on-go); }
  button.at-all.hl { border-color: var(--wa-sel-ring, var(--at-green)); box-shadow: inset 0 0 0 1px var(--wa-sel-ring, var(--at-green)); }
  .at-ask { flex: none; font-weight: 600; white-space: nowrap; }
  .at-room-h > b { font-weight: 600; color: var(--wa-soft, var(--wa-muted)); }
  .at-room.first > .at-room-h > b { color: var(--wa-ink); }
  .at-room-h > span { font-size: 12px; color: var(--wa-muted); }
  .at-floor { margin: 24px 2px 0; padding-bottom: 6px; border-bottom: 1px solid var(--wa-line); font-size: 14px; font-weight: 600; color: var(--wa-ink); }
  .at-floor:first-child { margin-top: 0; }
  .at-floor + .at-room { margin-top: 10px; }
  .at-rows { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(196px, 100%), 1fr)); grid-auto-flow: row dense; gap: 6px; min-width: 0; }
  .at-rows.wide { grid-template-columns: minmax(0, 1fr); gap: 4px; }

  /* A device: its symbol on its color, its name, and a plus or a check. */
  button.at-row {
    display: grid; grid-template-columns: 30px minmax(0, 1fr) 22px; align-items: center; gap: 10px; min-width: 0; min-height: 44px; padding: 5px 8px 5px 6px;
    border: 1px solid var(--wa-line); border-radius: 12px; background: var(--wa-raised, var(--wa-card)); color: var(--wa-ink);
    font: inherit; font-size: 13.5px; text-align: left; cursor: pointer; scroll-margin: 130px 0 12px;
    transition: border-color .12s ease-out, background-color .12s ease-out;
  }
  button.at-row:hover { border-color: var(--wa-line-strong); background: var(--wa-hover, var(--wa-panel)); }
  button.at-row:is(.hl, .hl:hover) { border-color: var(--wa-sel-ring, var(--at-green)); box-shadow: inset 0 0 0 1px var(--wa-sel-ring, var(--at-green)); }
  .at-row-t { min-width: 0; display: flex; flex-direction: column; }
  .at-row-name, .at-row-sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .at-row-name { font-weight: 500; }
  .at-row-sub { font-size: 11.5px; line-height: 1.3; color: var(--wa-muted); }
  .at-mark { position: relative; display: grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; color: var(--wa-muted); }
  .at-mark > svg.ui-icon { width: 13px; height: 13px; }
  button.at-row:hover .at-mark { color: var(--wa-ink); }
  /* The plus is a button of its own to a finger: as high as the row. */
  button.at-row .at-mark::after { content: ""; position: absolute; inset: -12px -9px -12px -11px; border-radius: 10px; }
  button.at-row .at-mark:hover { background: var(--at-go); color: var(--at-on-go); }
  /* Its looks are open under it: one frame round the two. */
  button.at-row.open { border-color: var(--wa-line-strong); background: var(--wa-hover, var(--wa-panel)); }
  .at-looks { grid-column: 1 / -1; min-width: 0; padding: 10px; border: 1px solid var(--wa-line-strong); border-radius: 14px; background: var(--wa-panel); scroll-margin: 130px 0 12px; }
  /* Added this visit: a check. A click takes it out. */
  button.at-row.on { border-color: color-mix(in srgb, var(--at-green) 45%, var(--wa-line)); background: color-mix(in srgb, var(--at-green) 7%, var(--wa-raised, var(--wa-card))); }
  :is(button.at-row.on, button.at-page.on) .at-mark { background: var(--at-go); color: var(--at-on-go); }
  .at-mark > svg.ui-icon.tick { width: 12px; height: 12px; }
  /* Home Assistant cannot reach it now. */
  button.at-row.gone .at-chip { filter: grayscale(1); opacity: .6; }
  button.at-row.gone .at-row-name { color: var(--wa-soft, var(--wa-muted)); }
  button.at-more {
    display: block; margin: 4px 0 0; min-height: 34px; padding: 0 10px; border: 1px solid transparent; border-radius: 10px; background: none;
    font: inherit; font-size: 12.5px; font-weight: 600; color: var(--at-green); text-align: left; cursor: pointer; scroll-margin: 130px 0 12px;
  }
  button.at-more:hover { background: var(--wa-hover, var(--wa-panel)); }
  button.at-more.hl { border-color: var(--wa-sel-ring, var(--at-green)); }

  /* The page shows the tile a row would add: a dashed edge says it is not
     there yet. */
  .pe-tile.maybe { outline: 2px dashed var(--wa-sel-ring, var(--mint, #1f9d63)); outline-offset: 2px; }
  .pe-tile.maybe > * { opacity: .82; }

  /* The board: four columns where there is room, two in a narrow column,
     eight in a very wide one. A group takes four of them and lays its cards
     on the board's own columns, so the cards of every group line up. */
  .at-board { display: grid; grid-template-columns: repeat(var(--at-cols), minmax(0, 1fr)); gap: 0 14px; min-width: 0; }
  .at-group {
    grid-column: span 4; display: grid; grid-template-columns: subgrid; grid-auto-flow: row dense;
    gap: 12px 14px; align-content: start; min-width: 0;
  }
  .at-group.n3 { grid-column: span 3; }
  /* The live tiles of the home are many: as many to a row as fit. */
  .insp-body .at-group.many { grid-column: 1 / -1; grid-template-columns: repeat(auto-fill, minmax(min(190px, calc(50% - 7px)), 1fr)); }
  .at-group.n1 { grid-column: span 1; grid-template-rows: auto 1fr; }
  .at-group > :is(.at-sub, .at-links, .at-muted, .at-empty, .at-more), .at-board > .at-off { grid-column: 1 / -1; }
  .at-off { margin-top: 12px; }
  .insp-body .at-group > button.at-more { justify-self: start; margin-top: -4px; }
  .at-group > .at-sub { margin: 18px 2px -2px; }
  /* Layout's two small cards, one over the other beside Go somewhere. */
  .at-stack { display: grid; grid-template-rows: 1fr 1fr; gap: 12px; min-width: 0; max-height: 250px; }
  @container insp (max-width: 900px) {
    .insp-body.at-view { --at-cols: 2; }
    .at-group, .at-group.n3, .at-group.n1 { grid-column: span 2; }
    .at-stack { grid-column: 1 / -1; grid-template-rows: auto; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); max-height: none; }
  }
  /* A narrow column: the bar says only how many, and a link's picture,
     the widest, is a little smaller. */
  @container insp (max-width: 620px) {
    .at-art > .at-go { zoom: .85; }
    .at-status.some > .at-last { display: none; }
  }
  /* A column as narrow as a phone: smaller pictures, and the two small
     cards one over the other. */
  @container insp (max-width: 420px) {
    .insp-head.at-bar { padding: 8px 8px 9px 10px; }
    .at-top { gap: 8px; }
    .at-find > select.at-filter { max-width: 34%; }
    .at-well { height: 96px; }
    .at-art > :is(.at-pic, .at-go) { zoom: .7; }
    .at-stack { grid-template-columns: minmax(0, 1fr); }
  }
  @container insp (min-width: 1700px) {
    .insp-body.at-view { --at-cols: 8; }
  }
  /* A card: the picture in its well, the name, one plain line. The well is
     the watch's black in both skins, lit from above in the card's colour. */
  button.at-card {
    --k: #8E8E93;
    position: relative; display: grid; grid-template-rows: auto 1fr; gap: 9px; align-content: start; min-width: 0;
    padding: 7px 7px 12px; border: 1px solid var(--wa-line); border-radius: 18px;
    background: var(--wa-raised, var(--wa-card)); color: var(--wa-ink); font: inherit; text-align: left; cursor: pointer;
    transition: transform .2s cubic-bezier(.2, .9, .3, 1.2), border-color .15s ease-out, box-shadow .2s ease-out;
  }
  button.at-card:hover:not(:disabled) {
    transform: translateY(-3px); border-color: color-mix(in srgb, var(--k) 55%, var(--wa-line));
    box-shadow: 0 16px 26px -20px var(--k);
  }
  button.at-card:active:not(:disabled) { transform: translateY(-1px) scale(.985); }
  button.at-card:focus-visible { outline: none; border-color: var(--wa-line-strong); box-shadow: var(--wa-ring); }
  /* A card that is off dims its own parts; one that is on the page keeps
     its words clear. */
  button.at-card:disabled { cursor: default; opacity: 1; }
  button.at-card:disabled:not(.done) > * { opacity: .5; }
  /* The one Enter in the search takes. */
  button.at-card.hl { border-color: var(--wa-sel-ring, var(--at-green)); box-shadow: inset 0 0 0 1px var(--wa-sel-ring, var(--at-green)); }
  .at-well {
    position: relative; height: 124px; border-radius: 13px; display: grid; place-items: center; overflow: hidden;
    background: radial-gradient(85% 100% at 50% -12%, color-mix(in srgb, var(--k) 34%, transparent), transparent 72%), #08090a;
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .06);
  }
  .at-art { position: absolute; inset: 0; display: grid; place-items: center; }
  /* The tiles' words are the watch's white in both skins, and an iPhone's
     own tiles draw as on its dark page. */
  .at-pic {
    --wa-phone-ink: #f2f4f7; --wa-phone-grouped: #0e0f11; --wa-phone-glass: rgba(44, 46, 51, 0.52);
    position: relative; display: block; flex: none; color: #fff;
    transition: transform .26s cubic-bezier(.2, .9, .3, 1.2);
  }
  .at-pic-tile { position: absolute; display: block; }
  /* A spacer draws nothing: its place is outlined. */
  .at-pic-tile.outline::after {
    content: ""; position: absolute; inset: 1px; border: 1.5px dashed rgba(255, 255, 255, .5); border-radius: 9px;
  }
  button.at-card:hover:not(:disabled) .at-pic { transform: scale(1.05); }
  .at-plus {
    position: absolute; right: 8px; top: 8px; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center;
    color: rgba(255, 255, 255, .82); background: rgba(255, 255, 255, .13); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .16);
    transition: background-color .15s ease-out, color .15s ease-out, transform .2s cubic-bezier(.2, .9, .3, 1.2);
  }
  .at-plus > svg.ui-icon { width: 12px; height: 12px; }
  button.at-card:hover:not(:disabled) .at-plus { transform: scale(1.12); background: var(--at-go); color: var(--at-on-go); box-shadow: none; }
  button.at-card[aria-expanded=true] { border-color: var(--wa-sel-ring, var(--wa-line-strong)); background: var(--wa-sel-bg, var(--wa-panel)); }
  button.at-card[aria-expanded=true] .at-plus { transform: rotate(180deg); background: var(--at-go); color: var(--at-on-go); box-shadow: none; }
  /* On the page already: the picture rests and the mark is a tick. */
  button.at-card.done { border-color: color-mix(in srgb, var(--at-green) 50%, var(--wa-line)); }
  button.at-card.done :is(.at-pic, .at-go, .at-kind-ico) { opacity: .5; }
  button.at-card.done .at-plus { background: var(--at-go); color: var(--at-on-go); box-shadow: none; }
  button.at-card.done .at-kind-name { color: var(--wa-soft, var(--wa-muted)); }
  .at-kind-text { display: flex; flex-direction: column; gap: 3px; min-width: 0; padding: 0 6px; }
  .at-kind-top { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .at-kind-name { min-width: 0; overflow-wrap: anywhere; font-size: 13.5px; font-weight: 600; line-height: 1.25; }
  .at-onp { flex: none; margin-left: auto; font-size: 11.5px; font-weight: 600; color: var(--at-green); white-space: nowrap; }
  .at-kind-hint { font-size: 12px; line-height: 1.4; color: var(--wa-muted); }
  /* Where a picture cannot be drawn: the kind's symbol on the watch's black. */
  .at-kind-ico {
    width: 44px; height: 44px; border-radius: 11px; display: grid; place-items: center;
    background: linear-gradient(rgba(255, 255, 255, .12), rgba(255, 255, 255, .12)), #0b0b0d; color: #E5E5EA;
  }
  .at-kind-ico > svg { width: 22px; height: 22px; display: block; }

  /* A small card: the picture beside the words. */
  button.at-card.mini { grid-template-rows: none; grid-template-columns: 88px minmax(0, 1fr); align-items: center; gap: 10px; padding: 7px; }
  button.at-card.mini .at-well { height: 100%; min-height: 80px; }
  /* Beside the picture the words have little room: the mark goes under
     the name, and the line keeps to three rows. */
  button.at-card.mini .at-kind-top { flex-direction: column; align-items: flex-start; gap: 1px; }
  button.at-card.mini .at-kind-name { max-width: 100%; }
  button.at-card.mini .at-onp { margin-left: 0; }
  button.at-card.mini .at-kind-hint { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; }
  button.at-card.mini .at-plus { right: 5px; top: 5px; width: 18px; height: 18px; }
  button.at-card.mini .at-plus > svg.ui-icon { width: 10px; height: 10px; }
  button.at-card.mini .at-kind-text { padding: 0 4px 0 0; }
  button.at-card.mini .at-kind-ico { width: 32px; height: 32px; border-radius: 8px; }

  .at-empty { padding: 14px 10px; font-size: 13px; color: var(--wa-muted); }

  /* A link's picture: its tile, an arrow, and what it opens, drawn small. */
  .at-go { display: flex; align-items: center; gap: 9px; transition: transform .26s cubic-bezier(.2, .9, .3, 1.2); }
  .at-go > .at-pic { transition: none; }
  button.at-card:hover:not(:disabled) .at-go { transform: scale(1.05); }
  button.at-card:hover:not(:disabled) .at-go > .at-pic { transform: none; }
  .at-arr { flex: none; position: relative; width: 15px; height: 2px; border-radius: 2px; background: rgba(255, 255, 255, .7); }
  .at-arr::after {
    content: ""; position: absolute; right: -1px; top: -3px; width: 6px; height: 6px;
    border-top: 2px solid rgba(255, 255, 255, .7); border-right: 2px solid rgba(255, 255, 255, .7); transform: rotate(45deg);
  }
  /* A page in a phone's frame: the kind that fills the whole page. */
  .at-phone {
    position: relative; display: grid; place-items: center; padding: 9px 5px 6px; border-radius: 13px; background: #000;
    box-shadow: inset 0 0 0 1.5px #4a4e57, 0 6px 16px rgba(0, 0, 0, .5); transition: transform .26s cubic-bezier(.2, .9, .3, 1.2);
  }
  .at-phone::before { content: ""; position: absolute; top: 3.5px; left: 50%; width: 16px; height: 3px; margin-left: -8px; border-radius: 2px; background: #2a2d33; }
  .at-phone > .at-pic { transition: none; border-radius: 6px; overflow: hidden; }
  button.at-card:hover:not(:disabled) .at-phone { transform: scale(1.05); }
  button.at-card:hover:not(:disabled) .at-phone > .at-pic { transform: none; }
  button.at-card.done .at-phone { opacity: .5; }
  .at-pg {
    flex: none; position: relative; box-sizing: border-box; width: 48px; height: 78px; padding: 6px 4px; border-radius: 10px; overflow: hidden;
    display: grid; grid-template-columns: 1fr 1fr; grid-auto-rows: 13px; gap: 3px; align-content: start;
    background: #000; box-shadow: 0 0 0 1.5px #3d4149;
  }
  .at-pg > i, .at-sheet > i { border-radius: 3px; background: var(--c, #3a3e46); }
  .at-sheet {
    position: absolute; left: 0; right: 0; bottom: 0; height: 64%; box-sizing: border-box; padding: 9px 4px 0; border-radius: 9px 9px 0 0;
    display: grid; grid-template-columns: 1fr 1fr; grid-auto-rows: 13px; gap: 3px; align-content: start;
    background: #2c2f35; box-shadow: 0 -6px 12px rgba(0, 0, 0, .65);
  }
  .at-sheet::before {
    content: ""; position: absolute; left: 50%; top: 3px; width: 14px; height: 2px; border-radius: 2px; background: #747984; transform: translateX(-50%);
  }
  .at-pg.ls { grid-template-columns: 1fr; grid-auto-rows: 8px; gap: 6px; padding: 10px 6px; }
  .at-pg.ls > i { display: flex; align-items: center; gap: 4px; background: none; }
  .at-pg.ls > i::before { content: ""; flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--c); }
  .at-pg.ls > i::after { content: ""; flex: 1; height: 3px; border-radius: 2px; background: #555a64; }

  /* A kind's short list, open under its row of cards: the pages to link
     to, the floors, the iPhone's library. */
  .at-links {
    display: flex; flex-direction: column; gap: 8px; padding: 10px 12px; min-width: 0;
    border: 1px solid var(--wa-sel-ring, var(--wa-line-strong)); border-radius: 14px; background: var(--wa-raised, var(--wa-panel));
  }
  .at-pages { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(220px, 100%), 1fr)); gap: 2px 8px; max-height: 190px; overflow: auto; }
  .at-map-ask-foot { display: flex; justify-content: flex-end; gap: 8px; }
  button.at-page {
    display: flex; align-items: center; gap: 8px; width: 100%; min-height: 32px; padding: 4px 10px;
    border: 0; border-radius: 999px; background: none; color: var(--wa-ink); font: inherit; font-size: 13px;
    text-align: left; cursor: pointer;
  }
  button.at-page:hover:not(:disabled) { background: color-mix(in srgb, var(--wa-accent) 14%, var(--wa-card)); }
  button.at-page:focus-visible { outline: none; box-shadow: inset 0 0 0 2px var(--wa-accent); }
  button.at-page:disabled { opacity: .5; cursor: default; }
  .at-page-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
  .at-tag {
    flex: none; padding: 1px 7px; border-radius: 999px; font-size: 11px; color: var(--wa-muted);
    background: color-mix(in srgb, var(--wa-ink) 8%, transparent);
  }
  .at-tag.warn { color: var(--wa-need); background: color-mix(in srgb, var(--wa-need) 12%, transparent); }

  /* The "iPhone only" group, last: titled with the phone glyph. */
  .at-phone-h { display: inline-flex; align-items: center; gap: 5px; }
  .at-phone-h > svg.ui-icon { width: 13px; height: 13px; flex: none; }

  /* In the sheet its own bar names the view and stays above the head,
     which wears the sheet's own ground (editor-stacks.ts). */
  .pe-sheeted .insp-head.at-bar { --at-bg: light-dark(var(--wa-bg), #111419); top: 70px; padding-left: 2px; padding-right: 2px; background: var(--at-bg); border-color: transparent; border-radius: 0; outline-color: var(--at-bg); }
  .pe-sheeted .at-ttl { display: none; }
  .pe-sheeted .at-status { justify-content: flex-start; }
  .pe-sheeted .at-other { scroll-margin-top: 190px; }
  .pe-sheeted :is(button.at-row, button.at-more, button.tl-card, button.tl-chip, button.tl-more, .at-looks) { scroll-margin-top: 200px; }

  .at-note { display: flex; align-items: flex-start; gap: 6px; font-size: 13px; line-height: 1.4; color: var(--wa-muted); }
  .at-note.err { color: var(--wa-need); }

  /* More room: larger pictures. */
  @container insp (min-width: 1240px) and (max-width: 1699.98px) {
    .at-well { height: 146px; }
    .at-art > :is(.at-pic, .at-go) { zoom: 1.18; }
    button.at-card.mini .at-art > .at-pic { zoom: 1.5; }
    button.at-card.mini { grid-template-columns: 132px minmax(0, 1fr); }
  }
  @container insp (min-width: 2300px) {
    .at-well { height: 152px; }
    .at-art > :is(.at-pic, .at-go) { zoom: 1.24; }
    button.at-card.mini .at-art > .at-pic { zoom: 1.5; }
    button.at-card.mini { grid-template-columns: 132px minmax(0, 1fr); }
  }

  /* The answer to an add: the picture goes off toward the page and comes
     back, and the mark turns to the colour of done. Nothing else moves by
     itself. */
  button.at-card.jt :is(.at-pic, .at-go, .at-kind-ico) { animation: at-sent .5s cubic-bezier(.2, .9, .3, 1.2); }
  button.at-card.jt .at-go > .at-pic { animation: none; }
  button.at-card.jt .at-plus { animation: at-dot .45s cubic-bezier(.2, .9, .3, 1.2); }
  .at-status.some > .at-tick { animation: at-dot .4s cubic-bezier(.2, .9, .3, 1.2); }
  @keyframes at-sent {
    0% { transform: scale(1.05); }
    35% { transform: scale(.84) translateX(-8px); opacity: .5; }
    100% { transform: none; opacity: 1; }
  }
  @keyframes at-dot {
    0% { transform: scale(.5); background: var(--at-go); color: var(--at-on-go); }
    60% { transform: scale(1.25); background: var(--at-go); color: var(--at-on-go); }
    100% { transform: none; }
  }
  @media (prefers-reduced-motion: reduce) {
    button.at-card, button.at-row, .at-pic, .at-go, .at-plus { transition: none; }
    button.at-card:hover:not(:disabled), button.at-card:active:not(:disabled),
    button.at-card:hover:not(:disabled) :is(.at-pic, .at-go, .at-plus) { transform: none; }
    button.at-card.jt :is(.at-pic, .at-go, .at-kind-ico, .at-plus), .at-status.some > .at-tick { animation: none; }
  }
`;
