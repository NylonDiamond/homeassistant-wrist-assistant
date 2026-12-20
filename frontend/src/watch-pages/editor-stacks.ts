import { css } from "lit";

export const editorStackStyles = css`
  :host { --mint: light-dark(#116958,#91e2cb); --sheet: light-dark(var(--wa-card),#191c22); --edge: light-dark(var(--wa-line),#30343d); --sub: light-dark(var(--wa-muted),#abb4c3); }
  .pe-layout .card.canvas-card.pe-canvas { background: radial-gradient(circle,light-dark(#43537018,#b7ccf419) .8px,transparent 1px) center/22px 22px,radial-gradient(ellipse at 50% 40%,light-dark(#fff,#21252d),light-dark(#edf1f5,#13161b) 77%);
   border: 1px solid var(--edge); box-shadow: none; border-radius: 22px; }
  .pe-layout .pe-canvas:before,.pe-layout .pe-canvas:after { display: none; }
  .pe-layout .pe-stage-area { background: none!important; }
  .pe-layout.pe-wide .lib-duo.pe-framed { align-items: center; gap: clamp(24px,5vw,92px); }
  .pe-layout .pe-stage-body .lib-duo-side { gap: 8px; }
  .pe-layout button.device-caption,.studio-heading button { display: flex; align-items: center; justify-content: center; gap: 8px; color: var(--sub); background: var(--sheet); border: 1px solid var(--edge); border-radius: 11px; font: 500 13px var(--wa-font); padding: 8px 13px; cursor: pointer; }
  .device-caption svg.ui-icon,.studio-heading svg.ui-icon { width: 15px; height: 15px; }
  .device-caption svg:last-child { opacity: .64; }
  .pe-layout button.device-caption:hover { color: var(--mint); border-color: #448779; }
  .pe-layout .pe-dock-area>.stage-tools.pe-dock.pe-fbar { background: var(--sheet); border: 1px solid var(--edge); box-shadow: 0 10px 20px #0003; border-radius: 16px; gap: 12px; }
  .pe-layout .pe-seg button[aria-pressed=true],.pe-layout .ts-tabs .ts-tab.on { background: light-dark(#d2eee7,#28443f); color: light-dark(#14594a,#b7f6e4); box-shadow: none; border-color: var(--edge); }
  .pe-layout .pe-tile-body { padding: 0 4px 12px 8px; }
  .pe-layout .studio-heading { display: flex; align-items: center; justify-content: space-between; margin: 4px 0 17px; }
  .studio-heading h2 { margin: 0; font: 580 23px/1.2 var(--wa-font); letter-spacing: -.04em; }
  .studio-heading button { background: #91e2cb; color: #123129; border-color: transparent; font-weight: 610; }
  .studio-heading button:hover { filter: brightness(1.1); }
  .pe-layout .pe-rows { background: var(--sheet); border: 1px solid var(--edge); border-radius: 21px; gap: 0; }
  .pe-layout .pe-row { position: relative; border-radius: 19px; }
  .pe-row+.pe-row:before { content: ''; position: absolute; inset: 0 19px auto 74px; height: 1px; background: var(--edge); }
  .pe-layout .settings-devices { display: grid; gap: 10px; }
  .settings-devices .pe-screen-lines { align-items: flex-start; text-align: left; background: light-dark(var(--wa-card),#13161c); padding: 15px; border-radius: 14px; gap: 13px; }
  .settings-devices .pe-screen-title { white-space: normal; font-size: 13px; line-height: 1.45; }
  .settings-devices .pe-dopts { justify-content: flex-start; }
  .studio-tip { display: flex; align-items: center; gap: 11px; color: var(--sub); font: 400 13px/1.5 var(--wa-font); padding: 8px; }
  .studio-tip svg.ui-icon { width: 20px; height: 20px; flex: none; color: var(--mint); }
  .pe-layout .pe-pg-end { margin: 0; border: 0; padding: 0 6px; }
  .pe-layout .pe-path-back { color: var(--mint); font-weight: 550; }
  .pe-layout .ts-tabs { background: var(--sheet); border-radius: 13px; padding: 4px; }
  .pe-layout .ts-tabs .ts-tab { border-radius: 10px; }
  .pe-layout .ts-tabbed .ts-tab-panel .ts-sec { background: var(--sheet); border-color: var(--edge); border-radius: 15px; }
  .pe-layout .ts-tabbed .ts-tab-head { background: var(--sheet); padding: 14px; border-radius: 18px; border: 1px solid var(--edge); }
  .pe-layout .ts-tabbed .ts-tab-head .ts-sec { background: transparent; }
  @media(max-height:780px){.pe-layout .studio-heading { margin-bottom: 12px; }}
  @media(max-width:760px){.pe-layout .pe-tile-body { padding: 8px 0; }.pe-layout button.device-caption { font-size: 12px; padding: 6px; }}
  .pe-layout .pe-canvas .pe-stage-body { background: radial-gradient(circle,light-dark(#48587019,#baccfa1a) .9px,transparent 1px) center/22px 22px; border-radius: 14px; }
  .pe-layout .pe-dock-area .pe-whole-btn { font-size: 13px; margin: 0; padding: 6px 8px; }
  .pe-layout .pe-whole-btn[aria-pressed=true] { color: var(--mint); background: light-dark(#d2eee7,#28443f); }
  .pe-layout .pe-stage-area .pe-dock-area>.pe-fbar { gap: 7px; }
  .pe-layout .pe-pg .pe-pg-end { box-shadow: none; border: 0; padding-top: 6px; }
  .studio-heading button:disabled { opacity: .4; }
  .pe-layout .ts-tabbed .ts-tabs { margin: 0; box-shadow: none; background: var(--sheet); }
  .pe-layout .ts-tabbed .ts-tabs:before,.pe-layout .ts-tabbed .ts-tabs:after { display: none; }
  .pe-layout .ts-tabbed .ts-tabs button { margin: 0; }
  .pe-layout .ts-insp.ts-tabbed>.ts-top.ts-tab-head { background: var(--sheet); padding: 13px; border-radius: 17px; margin-bottom: 10px; }
  @container pe-dock (max-width:670px){.pe-layout .pe-dock-area .stage-tools.pe-dock.pe-fbar { flex-wrap: wrap; justify-content: center; }}
  .pe-layout.pe-wide .lib-duo.pe-framed>.lib-duo-side { height: 100%; justify-content: center; }
  .pe-layout.pe-wide .lib-duo.pe-framed>.lib-duo-side>.pe-frame { margin-block: auto; }
  .pe-layout.pe-wide .lib-duo.pe-framed>.lib-duo-side>.device-caption { min-width: 146px; margin-bottom: 2px; }
  .pe-layout .ts-tabbed .ts-tabs .ts-tab.on .ts-tab-ic { color: var(--mint); }
  .pe-layout .ts-tabbed .ts-tab-panel { padding-top: 10px; }
  .pe-layout .studio-heading button:focus-visible,.device-caption:focus-visible { outline: 2px solid #91e2cb; outline-offset: -2px; }

  /* Wide effects keeps each preview beside the same resizable inspector. */
  .layout.pe-wide.split-look > .column.inspector {
    zoom: var(--pe-inspector-scale);
    background: light-dark(var(--wa-bg), #111419);
    border: 1px solid var(--edge);
    border-radius: 20px;
    padding: 12px;
    scrollbar-width: thin;
  }
  .layout.pe-wide.split-look .pe-tile-body { padding: 0; }
  .split-look .pe-page-insp {
    max-width: 790px;
    width: 100%;
    margin-inline: auto;
  }
  .split-look .ts-tabbed .ts-tab-panel { padding-top: 12px; }
  .split-look { --ff-bg: light-dark(var(--wa-bg), #111419); }
  .split-look .ts-folds .ff-list { display: block; columns: 2; column-gap: 0; column-rule: 1px solid var(--edge); }
  .split-look .ts-folds .ff { break-inside: avoid; }
  /* The kind, Tap, Quick menu and Hold and slide take the whole width; the
     look runs in two columns between them. */
  .split-look .ts-folds .ff.wide { column-span: all; }
  .split-look .ts-folds .ff.wide + .ff, .split-look .ts-folds .ff + .ff.wide { border-top: 1px solid var(--edge); }
  .split-look .ts-tab-head .ts-tab-entity { max-width: 100%; }
  .split-look .ts-insp.ts-tabbed .ts-head-foot { margin-top: 14px; }
  /* One column (a phone): a picked tile's settings are a sheet over the
     stage (Jesse's pick B, 2026-12-19), half the editor tall or pulled up to
     the bar. It sticks to the foot of the editor, which still scrolls as one
     page, so the stage scrolls above it, and the editor's scroll padding
     keeps a tile brought into view clear of it (followSheet). */
  :host([sheeted]) { scroll-padding-bottom: calc(var(--pe-sheet-h, 0px) + 12px); }
  .layout.pe-layout.cols-1.pe-sheeted { flex: 1 0 auto; grid-template-rows: minmax(0, 1fr) auto; row-gap: 0; }
  .layout.pe-layout.cols-1.pe-sheeted > .column.inspector {
    position: sticky; bottom: calc(-1 * var(--cf-pad, 16px)); z-index: 9;
    height: var(--pe-sheet-h, 60vh); max-height: none; overflow-x: hidden; overflow-y: auto; overscroll-behavior: contain;
    margin: 12px calc(-1 * var(--cf-pad, 16px)) calc(-1 * var(--cf-pad, 16px)); padding: 0 var(--cf-pad, 16px);
    border: 1px solid var(--edge); border-bottom: 0; border-radius: 22px 22px 0 0;
    background: light-dark(var(--wa-bg), #111419); box-shadow: 0 -22px 44px -14px rgb(0 0 0 / .6);
    transition: height .26s cubic-bezier(.2, .8, .2, 1);
    animation: pe-sheet-in .26s cubic-bezier(.2, .8, .2, 1);
  }
  .layout.pe-layout.cols-1.pe-sheeted > .column.inspector.dragging { transition: none; }
  @keyframes pe-sheet-in { from { transform: translateY(42%); opacity: .3; } }
  .pe-sheet-bar {
    position: sticky; top: 0; z-index: 6; margin: 0 calc(-1 * var(--cf-pad, 16px)); padding: 0 10px 8px 12px;
    background: light-dark(var(--wa-bg), #111419); border-bottom: 1px solid var(--edge);
    touch-action: none; cursor: grab; user-select: none; -webkit-user-select: none;
  }
  .pe-sheet-grab { display: block; width: 100%; height: 20px; margin: 0; padding: 0; border: 0; background: none; cursor: grab; }
  .pe-sheet-grab > i { display: block; width: 40px; height: 5px; margin: 7px auto 0; border-radius: 3px; background: var(--wa-line-strong); }
  .pe-sheet-grab:focus-visible { outline: none; }
  .pe-sheet-grab:focus-visible > i { box-shadow: var(--wa-ring); }
  .pe-sheet-row { display: flex; align-items: center; gap: 6px; min-height: 42px; }
  .pe-sheet-row > .pe-pin-pic { flex: none; display: grid; place-items: center; width: 60px; height: 40px; }
  .pe-sheet-name {
    flex: 1 1 auto; min-width: 0; margin-left: 4px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
    font: 600 16px/1.2 var(--wa-font); letter-spacing: -.01em; color: var(--wa-ink);
  }
  .pe-sheet-btn {
    flex: none; display: grid; place-items: center; width: 34px; height: 34px; margin: 0; padding: 0; border-radius: 50%;
    border: 1px solid var(--edge); background: var(--sheet); color: var(--wa-label, var(--wa-ink)); cursor: pointer;
  }
  .pe-sheet-btn svg.ui-icon { width: 15px; height: 15px; }
  .pe-sheet-btn:hover:not(:disabled) { background: var(--wa-hover); color: var(--wa-ink); }
  .pe-sheet-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .pe-sheet-btn:disabled { opacity: .35; cursor: default; }
  .pe-sheet-btn.pe-sheet-add { background: var(--mint); border-color: transparent; color: light-dark(#fff, #123129); }
  .pe-sheet-btn.pe-sheet-add:hover:not(:disabled) { background: var(--mint); filter: brightness(1.08); }
  /* In the sheet its bar shows the tile and closes it: the head keeps the
     name, the devices and what is changed. The stage's dock waits under it. */
  .pe-sheeted .pe-tile-insp .pe-path-back, .pe-sheeted .pe-tile-insp .ts-head-pic { display: none; }
  .pe-layout.pe-sheeted .pe-tile-body { padding: 12px 0 0; }
  .pe-sheeted .pe-stage-area > .pe-dock-area { display: none; }
  .pe-layout.cols-1 .ff-jump { top: calc(var(--pe-top-h, 0px) - var(--cf-pad, 16px)); }
  .pe-layout.cols-1.pe-sheeted .ff-jump { top: 70px; }
  @media (prefers-reduced-motion: reduce) {
    .layout.pe-layout.cols-1.pe-sheeted > .column.inspector { transition: none; animation: none; }
  }

  /* The editor bar on a phone: one row. The way back is its arrow, the
     devices are dots and a count, the save state is its check or Save, and
     the two popovers hang from the bar's edges, not their buttons. */
  .wa-bar.pe-bar.pe-compact { flex-wrap: nowrap; gap: 2px; min-height: 52px; padding: 6px 8px 6px 4px; }
  .pe-compact .pe-bar-div, .pe-compact .pe-bar-meta { display: none; }
  .pe-compact button.tb-btn.pe-bar-back:has(> svg.ui-icon) { width: 32px; padding: 0; justify-content: center; flex: none; }
  .pe-compact button.tb-btn.pe-bar-back > span { display: none; }
  .pe-compact :is(.pe-pp-wrap, .pe-bar-devs-w) { position: static; }
  .pe-compact .pe-pp-pop { left: 8px; right: 8px; width: auto; }
  .pe-compact .pe-bar-on.pe-bar-devs-pop { left: 8px; right: 8px; width: auto; max-width: none; }
  .pe-compact .pe-name { flex: 1 1 auto; min-width: 40px; max-width: none; margin-left: 2px; font-size: 16.5px; }
  .pe-compact .pe-name::after { padding: 0 8px 0 7px; }
  .wa-bar.pe-bar.pe-compact .pe-name > input.pe-name-in { padding: 0 6px; }
  .pe-compact .pe-name > .pe-name-pen { display: none; }
  .pe-compact button.pe-bar-devs { flex: none; gap: 6px; padding: 0 10px 0 7px; }
  .pe-bar-n { font-weight: 600; font-variant-numeric: tabular-nums; }
  .pe-compact .pe-bar-right { gap: 0; margin-left: 4px; }
  .pe-compact .pe-bar-undo { gap: 0; }
  .pe-compact button.tb-btn.icon { width: 32px; }
  .pe-compact .pe-saved { padding: 0 6px; }
  .pe-compact .pe-saved > span, .pe-compact .pe-unsaved {
    position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap;
  }
  .wa-bar.pe-bar.pe-compact button.primary.save.pe-save { padding: 0 12px; margin: 0 2px; }
  .pe-layout.split-look .lib-duo.pe-framed { gap: clamp(25px, 3vw, 100px); }
`;
