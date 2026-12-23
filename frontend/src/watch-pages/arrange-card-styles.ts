// The rules of the Look card (`arrange-card.ts`) and of a part the pointer
// carries (`arrange-drag.ts`), all under `.lk-`. The big tile stands on the dark
// ground a tile has on its device, in either skin; everything around it reads
// the panel's tokens.

import { css } from "lit";

export const arrangeCardStyles = css`
  .lk-card { container: lk-card / inline-size; min-width: 0; }
  .lk-grid { display: grid; gap: 10px; grid-template: "f" "h" "s" "p" "t" "l" / minmax(0, 1fr); --lk-line: var(--wa-line-strong, var(--wa-line)); }
  .lk-grid.two { grid-template: "f f" "h h" "s l" "p p" "t t" / minmax(166px, 38%) minmax(0, 1fr); }
  .lk-grid.flat { grid-template: none / minmax(0, 1fr); }
  .lk-grid.flat > .lk-well, .lk-grid.flat > .lk-tools { grid-area: auto; }
  .lk-grid:not(.flat) > .ts-bench-fields { grid-area: f; }
  .lk-grid > :not(.lk-well, .ts-bench-fields, .lk-head, .lk-part-tools, .lk-looks, .lk-tools) { grid-column: 1 / -1; }
  .lk-head { grid-area: h; display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 30px; }
  .lk-head > b { display: inline-flex; align-items: center; gap: 7px; font-size: 13px; font-weight: 600; color: var(--wa-ink); }
  .lk-part-tools { grid-area: p; display: grid; gap: 8px; min-width: 0; }
  .lk-tools { grid-area: t; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }

  /* Nothing of the card greys while a part is held. */
  .lk-grid.held :disabled { opacity: 1; }

  /* The states at the head: two or three words side by side, or a menu. */
  .lk-states { display: inline-flex; padding: 2px; border-radius: 9px; background: var(--wa-raise); }
  .lk-states button { height: 26px; padding: 0 10px; border: 0; border-radius: 7px; background: transparent; color: var(--wa-muted); font: inherit; font-size: 12px; cursor: pointer; }
  .lk-states button:hover { color: var(--wa-ink); }
  .lk-states button.on { background: var(--wa-card); color: var(--wa-ink); box-shadow: 0 1px 2px rgba(0, 0, 0, .18); }
  select.lk-state-menu { width: auto; max-width: 180px; height: 30px; padding: 0 26px 0 10px; font-size: 12px; }

  /* The big tile. */
  .lk-well { grid-area: s; position: relative; overflow: clip; display: grid; place-items: center; align-content: center; gap: 10px; min-width: 0; min-height: 172px; padding: 18px 12px; border-radius: 14px; background: #06080b; outline: none; touch-action: manipulation; -webkit-user-select: none; user-select: none; }
  .lk-grid.two .lk-well { min-height: 226px; }
  .lk-well:focus-visible { box-shadow: 0 0 0 2px var(--wa-accent); }
  .lk-well.still { min-height: 120px; }
  .pe-head-tile.lk-face { pointer-events: auto; }
  .lk-face > :not(.lk-part, .lk-size-dot, .lk-zone) { pointer-events: none; }
  .lk-face[data-ghost="icon"] .wp-tile [data-part="icon"], .lk-face[data-ghost="name"] .wp-tile [data-part="name"],
  .lk-face[data-ghost="state"] .wp-tile [data-part="state"], .lk-face[data-ghost="note"] .wp-tile [data-part="note"] { opacity: .35; }
  .lk-part { position: absolute; z-index: 3; box-sizing: border-box; margin: 0; padding: 0; min-width: 0; min-height: 0; height: auto; border: 0; border-radius: 6px; background: transparent; cursor: grab; touch-action: none; }
  .lk-part:hover { outline: 1.5px dashed rgba(255, 255, 255, .6); outline-offset: 2px; background: transparent; }
  .lk-part.on { outline: 2px solid #fff; outline-offset: 2px; }
  .lk-part:focus-visible { outline: 2px solid #fff; outline-offset: 2px; box-shadow: 0 0 0 5px rgba(0, 0, 0, .55); }
  .lk-part:disabled { cursor: default; }
  .lk-size-dot { position: absolute; z-index: 4; width: 12px; height: 12px; margin: -4px 0 0 -4px; border-radius: 50%; background: #fff; box-shadow: 0 0 0 2px #06080b; cursor: nwse-resize; touch-action: none; }
  .lk-size-dot::after { content: ""; position: absolute; inset: -9px; }
  .lk-zone { position: absolute; z-index: 2; box-sizing: border-box; border: 1px dashed rgba(255, 255, 255, .34); border-radius: 7px; pointer-events: none; }
  .lk-zone.on { border: 2px solid #fff; background: rgba(255, 255, 255, .15); }
  .lk-zone.bad { border: 2px solid #ff8a7a; background: rgba(255, 106, 90, .18); }
  .lk-covers { margin: 0; color: #fff; font-size: 12px; text-align: center; }
  .lk-covers button { height: auto; padding: 0 2px; border: 0; background: none; color: #fff; font: inherit; font-weight: 600; text-decoration: underline; text-underline-offset: 2px; cursor: pointer; }

  /* The part the pointer carries: the tile drawn again with all but that part
     left out. */
  .lk-fly { position: absolute; left: 0; top: 0; transform: translate(var(--pe-cx, -999px), var(--pe-cy, -999px)); filter: drop-shadow(0 6px 14px rgba(0, 0, 0, .55)); }
  .lk-fly-in { position: absolute; }
  .lk-fly-in * { visibility: hidden; }
  .lk-fly[data-p="icon"] [data-part="icon"], .lk-fly[data-p="icon"] [data-part="icon"] *,
  .lk-fly[data-p="name"] [data-part="name"], .lk-fly[data-p="name"] [data-part="name"] *,
  .lk-fly[data-p="state"] [data-part="state"], .lk-fly[data-p="state"] [data-part="state"] *,
  .lk-fly[data-p="note"] [data-part="note"], .lk-fly[data-p="note"] [data-part="note"] * { visibility: visible; }

  /* The bar for the part that is picked, and the parts not shown. */
  .lk-bar { display: grid; gap: 8px; padding: 9px 11px; border-radius: 11px; background: var(--wa-raise); }
  .lk-bar.none { color: var(--wa-muted); font-size: 12px; }
  .lk-bar-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
  .lk-bar-row > b { flex: 1; min-width: 54px; font-size: 13px; font-weight: 600; color: var(--wa-ink); }
  .lk-btn { display: inline-flex; align-items: center; justify-content: center; gap: 4px; min-width: 30px; height: 30px; padding: 0 9px; border: 1px solid var(--lk-line); border-radius: 8px; background: var(--wa-card); color: var(--wa-ink); font: inherit; font-size: 12px; white-space: nowrap; cursor: pointer; }
  .lk-btn:hover:not(:disabled) { border-color: var(--wa-muted); }
  .lk-btn.on { border-color: var(--wa-pick-line); background: var(--wa-pick-bg); }
  .lk-btn:disabled { opacity: .45; cursor: default; }
  .lk-btn svg { width: 12px; height: 12px; }
  .lk-b { font-weight: 800; }
  .lk-size { display: flex; align-items: center; gap: 10px; min-width: 0; color: var(--wa-muted); font-size: 12px; }
  .lk-size input[type="range"] { flex: 1; min-width: 0; }
  .lk-num { display: inline-flex; align-items: center; gap: 3px; }
  .lk-num input[type="number"] { width: 46px; height: 28px; padding: 0 7px; text-align: right; appearance: textfield; -moz-appearance: textfield; }
  .lk-num input::-webkit-inner-spin-button, .lk-num input::-webkit-outer-spin-button { appearance: none; margin: 0; }
  .lk-room, .lk-note { margin: 0; color: var(--wa-muted); font-size: 12px; line-height: 1.4; }
  .lk-waiting { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; color: var(--wa-muted); font-size: 12px; }
  .lk-waiting > span { margin-right: 2px; }
  .lk-gone { display: inline-flex; align-items: center; gap: 5px; height: 28px; padding: 0 10px; border: 1px dashed var(--lk-line); border-radius: 999px; background: transparent; color: var(--wa-ink); font: inherit; font-size: 12px; cursor: grab; touch-action: none; }
  .lk-gone:hover { border-style: solid; background: var(--wa-raise); }
  .lk-gone svg { width: 11px; height: 11px; }
  .lk-free { display: inline-flex; align-items: center; gap: 8px; height: 30px; margin-right: auto; padding: 0 4px 0 0; border: 0; background: none; color: var(--wa-ink); font: inherit; font-size: 12.5px; cursor: pointer; }
  .lk-free > i { position: relative; width: 32px; height: 19px; border-radius: 999px; background: var(--wa-switch-off, var(--wa-line-strong)); transition: background-color .15s; }
  .lk-free > i::after { content: ""; position: absolute; left: 2px; top: 2px; width: 15px; height: 15px; border-radius: 50%; background: #fff; box-shadow: 0 1px 2px rgba(0, 0, 0, .3); transition: transform .15s; }
  .lk-free[aria-checked="true"] > i { background: var(--wa-green); }
  .lk-free[aria-checked="true"] > i::after { transform: translateX(13px); }

  /* The looks. */
  .lk-looks { grid-area: l; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; align-content: start; min-width: 0; }
  .lk-grid.two .lk-looks { grid-template-columns: repeat(3, minmax(0, 1fr)); max-height: 268px; overflow: hidden auto; scrollbar-width: thin; }
  .lk-look { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px; min-width: 0; height: auto; padding: 6px 2px 5px; border: 1.5px solid transparent; border-radius: 10px; background: var(--wa-raise); color: var(--wa-muted); font: inherit; font-size: 11.5px; line-height: 1.2; letter-spacing: -.01em; cursor: pointer; }
  .lk-look:hover:not(:disabled) { color: var(--wa-ink); border-color: var(--lk-line); }
  .lk-look.on { color: var(--wa-ink); border-color: var(--wa-pick-line); background: var(--wa-pick-bg); }
  .lk-look:focus-visible { outline: 2px solid var(--wa-accent); outline-offset: 1px; }
  .lk-pic { display: grid; place-items: center; width: 100%; height: 52px; border-radius: 7px; pointer-events: none; }
  .lk-pic .pe-head-tile { border-radius: 8px; background: #06080b; }
  .lk-word { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  @container lk-card (width < 420px) { .lk-grid.two .lk-look { font-size: 10.5px; } .lk-grid.two .lk-looks { gap: 5px; } }
  /* Too narrow for two columns: the big tile over its looks. */
  @container lk-card (width < 340px) {
    .lk-grid.two { grid-template: "f" "h" "s" "p" "t" "l" / minmax(0, 1fr); }
    .lk-grid.two .lk-looks { grid-template-columns: repeat(4, minmax(0, 1fr)); max-height: none; }
    .lk-pic .pe-head-tile { zoom: .84; } .lk-look { font-size: 10.5px; }
  }
  @container lk-card (width < 290px) { .lk-pic .pe-head-tile { zoom: .7; } }
  @media (prefers-reduced-motion: reduce) { .lk-free > i, .lk-free > i::after { transition: none; } }
`;
