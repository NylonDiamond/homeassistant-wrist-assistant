import { css } from "lit";

export const editorStackStyles = css`
  :host { --mint: light-dark(#116958,#91e2cb); --sheet: light-dark(var(--wa-card),#191c22); --edge: light-dark(var(--wa-line),#30343d); --sub: light-dark(var(--wa-muted),#abb4c3); }
  .pe-layout .card.canvas-card.pe-canvas { background: radial-gradient(circle,light-dark(#43537018,#b7ccf419) .8px,transparent 1px) center/22px 22px,radial-gradient(ellipse at 50% 40%,light-dark(#fff,#21252d),light-dark(#edf1f5,#13161b) 77%);
   border: 1px solid var(--edge); box-shadow: none; border-radius: 22px; }
  .pe-layout .pe-canvas:before,.pe-layout .pe-canvas:after { display: none; }
  .pe-layout .pe-stage-area { background: none!important; }
  .pe-layout.pe-wide .lib-duo.pe-framed { align-items: center; gap: clamp(24px,5vw,92px); }
  .pe-layout .pe-stage-body .lib-duo-side { gap: 8px; }
  .studio-heading button { display: flex; align-items: center; justify-content: center; gap: 8px; color: var(--sub); background: var(--sheet); border: 1px solid var(--edge); border-radius: 11px; font: 500 13px var(--wa-font); padding: 8px 13px; cursor: pointer; }
  .device-caption svg.ui-icon,.studio-heading svg.ui-icon { width: 15px; height: 15px; }
  .canvas-card.lit .pe-fbar button.tb.device-caption { display: inline-flex; align-items: center; gap: 6px; padding: 0 8px; }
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
  @media(max-width:760px){.pe-layout .pe-tile-body { padding: 8px 0; }}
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
  .pe-layout .pe-dock-area>.stage-tools.pe-dock.pe-fbar { padding: 5px 8px; border-radius: 14px; }
  /* A stage as narrow as one device: the tools keep to one line. */
  @container pe-dock (max-width:520px){
    .pe-layout .pe-dock-area .stage-tools.pe-dock.pe-fbar { gap: 3px; padding: 5px; max-width: 100%; }
    .canvas-card.lit .pe-layout .pe-fbar .tb-sep, .pe-layout .canvas-card.lit .pe-fbar > .tb-sep { margin: 0 1px; }
    .canvas-card.lit .stage-tools .tb-zoom { gap: 1px; }
    .pe-fbar > .pe-try .vchip.vpill b { display: none; }
    .pe-fbar .pe-zoom-pct { min-width: 38px; font-size: 12.5px; }
    .pe-layout .canvas-card.lit .pe-fbar button.tb { font-size: 12.5px; }
    .pe-layout .canvas-card.lit .pe-fbar button.tb.icon { width: 26px; }
    .pe-layout .canvas-card.lit .pe-fbar .pe-switch.pe-live, .pe-layout .pe-dock-area .pe-whole-btn { padding: 0 5px; font-size: 12.5px; }
  }
  @container pe-dock (max-width:520px){ .canvas-card.lit .pe-fbar:has(> .pe-watch-view) .device-caption > span { display: none; } }
  @container pe-dock (max-width:390px){ .canvas-card.lit .pe-fbar .device-caption > span { display: none; } }
  .pe-layout.pe-wide .lib-duo.pe-framed>.lib-duo-side { height: 100%; justify-content: center; }
  .pe-layout.pe-wide .lib-duo.pe-framed>.lib-duo-side>.pe-frame { margin-block: auto; }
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
  /* The sheet's place is as tall as it will be from the first moment, so the
     stage can scroll the tile into view while the sheet still slides up. */
  .layout.pe-layout.cols-1.pe-sheeted { flex: 1 0 auto; grid-template-rows: minmax(0, 1fr) calc(var(--pe-sheet-room, 60vh) + 12px - var(--cf-pad, 16px)); row-gap: 0; }
  .layout.pe-layout.cols-1.pe-sheeted > .column.inspector {
    position: sticky; bottom: calc(-1 * var(--cf-pad, 16px)); z-index: 9;
    align-self: end; height: var(--pe-sheet-h, 60vh); max-height: none; overflow-x: hidden; overflow-y: auto; overscroll-behavior: contain;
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
  .pe-compact .pe-bar-div, .pe-compact .pe-bar-meta, .pe-compact .pe-bar-kind { display: none; }
  .pe-compact button.tb-btn.pe-bar-add:has(> svg.ui-icon) { width: 32px; height: 32px; min-height: 32px; padding: 0; margin-right: 2px; }
  .pe-compact button.tb-btn.pe-bar-add > span { display: none; }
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
  .pe-compact button.pe-sv { width: 32px; padding: 0; justify-content: center; }
  .pe-compact .pe-saved > span, .pe-compact .pe-sv > span, .pe-compact .pe-unsaved {
    position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap;
  }
  .wa-bar.pe-bar.pe-compact button.primary.save.pe-save { padding: 0 12px; margin: 0 2px; }
  .pe-layout.split-look .lib-duo.pe-framed { gap: clamp(25px, 3vw, 100px); }

  /* The page bar (Jesse's pick B, 2026-12-20): the page's own settings sit
     over the page, so the right side is the tile's alone. A press on a
     button opens it in a tray under the bar, which moves the stage down. */
  .pe-pbar-w { flex: none; min-width: 0; margin: 0 0 10px; border: 1px solid var(--edge); border-radius: 16px; background: light-dark(var(--wa-bg), #141920); }
  .pe-pbar { display: flex; align-items: center; gap: 10px; min-height: 50px; padding: 8px 10px 8px 14px; }
  .pb-me { flex: none; display: inline-flex; align-items: center; gap: 8px; font: 620 13.5px/1.2 var(--wa-font); color: var(--wa-ink); white-space: nowrap; }
  .pb-me svg.ui-icon { width: 16px; height: 16px; color: var(--wa-muted); }
  .pe-pbar-w { container: pbar / inline-size; }
  .pb-btns { flex: 1 1 auto; min-width: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 7px; padding: 2px; margin: -2px; }
  /* One screen or Scrolls. */
  .pb-seg { flex: none; display: inline-flex; gap: 2px; height: 34px; padding: 2px; border-radius: 10px; background: color-mix(in srgb, var(--wa-ink) 7%, transparent); box-shadow: inset 0 0 0 1px var(--edge); }
  .pb-seg > button { height: 30px; margin: 0; padding: 0 11px; border: 0; border-radius: 8px; background: none; color: var(--wa-muted); font: 500 13px/1 var(--wa-font); white-space: nowrap; cursor: pointer; }
  .pb-seg > button:hover:not(.on) { color: var(--wa-ink); }
  .pb-seg > button.on { background: light-dark(#fff, #3a3e46); color: var(--wa-ink); box-shadow: 0 1px 2px rgb(0 0 0 / .18); }
  .pb-seg > button:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  /* Slide right away, beside One screen: a switch as small as its words. */
  .pb-slide .pb-dot { flex: none; width: 22px; height: 13px; border-radius: 7px; background: color-mix(in srgb, var(--wa-ink) 22%, transparent); position: relative; transition: background .16s; }
  .pb-slide .pb-dot::after { content: ""; position: absolute; inset: 2px auto 2px 2px; width: 9px; border-radius: 50%; background: #fff; transition: transform .16s; }
  .pb-slide.on .pb-dot { background: var(--wa-accent, #0a84ff); }
  .pb-slide.on .pb-dot::after { transform: translateX(9px); }
  .pe-dopts > .pe-slide { flex: 1 1 100%; }
  .pe-dopts > .pe-slide > .field { margin: 0; }
  .pe-dopts > .pe-slide > .field > :first-child { white-space: nowrap; width: auto; }
  .pe-dopts > .pe-slide > .hint { margin: 6px 0 0; }
  button.pb-tidy svg.ui-icon { width: 14px; height: 14px; color: var(--wa-muted); }
  button.pb-btn:disabled, .pb-seg > button:disabled { opacity: .45; cursor: default; }
  /* The four looks, each as this page would be in it. */
  .pb-looks { display: flex; flex-wrap: wrap; gap: 10px; }
  .pb-works { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin-top: 14px; color: var(--wa-ink); font: 500 13px/1.3 var(--wa-font); }
  button.pb-look {
    flex: 1 1 96px; max-width: 150px; display: flex; flex-direction: column; align-items: center; gap: 8px; margin: 0; padding: 10px 8px 9px; border-radius: 13px;
    border: 1px solid var(--edge); background: var(--sheet); color: var(--wa-ink); font: 540 13px/1.2 var(--wa-font); cursor: pointer;
  }
  button.pb-look:hover { background: var(--wa-hover); }
  button.pb-look.on { border-color: var(--wa-ink); box-shadow: inset 0 0 0 1px var(--wa-ink); }
  button.pb-look:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  /* A narrow stage: the bar keeps to one line where it can. */
  @container pbar (width < 760px) {
    .pe-pbar .pb-me > span { display: none; }
    .pe-pbar .pb-v { max-width: 104px; }
    .pe-pbar .pb-btn[data-tray=theme] .pb-v { max-width: 14px; font-size: 0; gap: 0; text-overflow: clip; }
    .pe-pbar .pb-btn[data-tray=theme] .pb-l { color: var(--wa-ink); font-size: 13px; }
    .pe-pbar .pb-ch { display: none; }
    .pe-pbar button.pb-btn { padding-inline: 9px; }
  }
  /* A phone: the names alone, with the theme's color, so the bar is one line. */
  @container pbar (width < 430px) {
    .pe-pbar .pb-btns { flex-wrap: nowrap; }
    .pe-pbar .pb-btn:not([data-tray=more]) .pb-l { color: var(--wa-ink); }
    .pe-pbar .pb-btn:not([data-tray=more], [data-tray=theme]) .pb-v { display: none; }
    .pe-pbar .pb-btn[data-tray=look] .pb-l { display: none; }
    .pe-pbar .pb-btn[data-tray=look] .pb-v { display: inline-flex; }
    .pe-pbar .pb-btns { overflow-x: auto; scrollbar-width: none; margin-block: -6px; padding-block: 6px; }
    .pe-pbar button.pb-btn { padding-inline: 10px; gap: 6px; }
  }
  button.pb-btn {
    flex: none; display: inline-flex; align-items: center; gap: 7px; height: 34px; margin: 0; padding: 0 9px 0 11px; border-radius: 10px;
    border: 1px solid var(--edge); background: var(--sheet); color: var(--wa-ink); font: 500 13px/1 var(--wa-font); white-space: nowrap; cursor: pointer;
  }
  button.pb-btn:hover { background: var(--wa-hover); }
  button.pb-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  button.pb-btn.on { border-color: light-dark(#0005, #fff8); background: light-dark(#0000000d, #ffffff14); }
  button.pb-btn[data-tray=more] { margin-left: auto; }
  .pb-l { color: var(--wa-muted); font-size: 12.5px; }
  .pb-v { display: inline-flex; align-items: center; gap: 6px; max-width: 150px; overflow: hidden; text-overflow: ellipsis; }
  .pb-ch { display: grid; place-items: center; color: var(--wa-muted); transition: transform .16s ease; }
  .pb-ch svg.ui-icon { width: 12px; height: 12px; }
  button.pb-btn.on .pb-ch { transform: rotate(180deg); }
  .pb-tray { max-height: min(46vh, 440px); overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; padding: 12px 14px 14px; border-top: 1px solid var(--edge); animation: ts-reveal .16s ease-out; }
  .pb-set { display: flex; flex-direction: column; gap: 10px; }
  .pb-set .ps-part { min-width: 0; }
  .pb-set .ps-reset { align-self: flex-end; }
  .pb-tray .pb-more.pe-pg-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 380px), 1fr)); gap: 10px; align-items: start; }
  /* A setting's choices stand under its name, so none of them is cut. */
  .pb-card { container: pbcard / inline-size; }
  @container pbcard (max-width: 460px) {
    .pb-tray .pb-card .ps-part .hint.ts-under { margin-left: 0; padding-left: 0; }
    .pb-tray .pb-card .ps-part .seg-field { display: flex; flex-direction: column; align-items: stretch; gap: 6px; }
    .pb-tray .pb-card .ps-part .seg-field > .seg.wide { width: 100%; max-width: 100%; }
    .pb-tray .pb-card .ps-part .seg-field > .seg.wide > button { padding: 0 6px; }
  }
  .pe-layout.pe-wide button.pb-btn[data-tray=more] { margin-left: 0; }
  /* Beside the settings, More opens over the stage: it is long, and a
     stage pushed down by it would draw the device small. */
  .pe-layout.pe-wide .pe-pbar-w { position: relative; z-index: 9; }
  .pe-layout.pe-wide .pe-pbar-w:has(> .pb-tray[data-tray=more]) { border-radius: 16px 16px 0 0; }
  .pe-layout.pe-wide .pb-tray[data-tray=more] { position: absolute; left: -1px; right: -1px; top: 100%; max-height: min(72vh, 700px);
    border: 1px solid var(--edge); border-radius: 0 0 16px 16px; background: light-dark(var(--wa-bg), #141920); box-shadow: 0 30px 54px -18px rgb(0 0 0 / .8); }
  .pb-card { min-width: 0; display: flex; flex-direction: column; gap: 8px; padding: 10px 12px 12px; border-radius: 14px;
    background: color-mix(in srgb, var(--wa-ink) 3.5%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--wa-line) 85%, transparent); }
  .pb-card-h { margin: 0; font: 620 13.5px/1.2 var(--wa-font); color: var(--wa-ink); }
  .pb-note { margin: 0; font-size: 12.5px; line-height: 1.4; color: var(--wa-muted); }
  .pb-devs .pe-pg-devs > .ts-top-lab { display: none; }
  .pb-sw .pb-card-h { display: none; }
  .pb-more .settings-devices { display: flex; flex-direction: column; gap: 10px; }
  .pb-end { grid-column: 1 / -1; display: flex; align-items: center; justify-content: flex-end; gap: 10px; }
  @media (prefers-reduced-motion: reduce) { .pb-tray { animation: none; } .pb-ch { transition: none; } }

  /* The right side with no tile picked: how to pick one, in large words. */
  .pe-pick { display: flex; flex-direction: column; align-items: center; gap: 12px; max-width: 440px; margin: clamp(28px, 14vh, 150px) auto 28px; padding: 0 12px; text-align: center; }
  .pe-pick-pic { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; width: 76px; height: 76px; padding: 9px; border-radius: 20px; background: light-dark(#0000000a, #000); box-shadow: inset 0 0 0 1.5px var(--wa-line-strong); }
  .pe-pick-pic > i { border-radius: 7px; background: color-mix(in srgb, var(--wa-ink) 16%, transparent); }
  .pe-pick-pic > i:first-child { background: var(--ts-tile, #c9962a); box-shadow: 0 0 0 2px light-dark(#fff, #000), 0 0 0 3.5px var(--wa-ink); }
  .pe-pick.empty .pe-pick-pic > i:first-child { background: none; box-shadow: inset 0 0 0 1.5px var(--wa-muted); border-style: dashed; }
  .pe-pick-h { text-transform: none; margin: 6px 0 0; font: 640 22px/1.2 var(--wa-font); letter-spacing: -.015em; color: var(--wa-ink); }
  .pe-pick-p { margin: 0; font-size: 14.5px; line-height: 1.5; color: var(--wa-muted); }
  button.pe-pick-add {
    display: inline-flex; align-items: center; gap: 8px; height: 42px; margin: 6px 0 0; padding: 0 18px; border: 0; border-radius: 12px;
    background: #91e2cb; color: #123129; font: 610 14.5px/1 var(--wa-font); cursor: pointer;
  }
  button.pe-pick-add:hover:not(:disabled) { filter: brightness(1.08); }
  button.pe-pick-add:focus-visible { outline: 2px solid #91e2cb; outline-offset: 2px; }
  button.pe-pick-add:disabled { opacity: .4; cursor: default; }
  button.pe-pick-add svg.ui-icon { width: 15px; height: 15px; }

  /* A tile's settings: its first line, then the tile itself beside them
     where the column is wide (the rules by the column's width are in
     tile-settings.ts, by the container named here). */
  .pe-tile-insp { container: tsb / inline-size; }
  .pe-tile-top { display: flex; align-items: center; gap: 8px; min-height: 40px; padding: 2px 2px 10px; }
  .pe-tile-kick { flex: none; padding: 3px 8px; border-radius: 7px; background: color-mix(in srgb, var(--mint) 16%, transparent); color: light-dark(#0b6a4b, #8fe3c2); font: 600 12px/1.2 var(--wa-font); }
  .pe-tile-name { flex: 1 1 auto; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font: 640 17px/1.2 var(--wa-font); letter-spacing: -.01em; color: var(--wa-ink); }
  .pe-tile-of { flex: none; font-size: 12.5px; color: var(--wa-muted); white-space: nowrap; }
  button.pe-step { flex: none; display: grid; place-items: center; width: 30px; height: 30px; margin: 0; padding: 0; border-radius: 9px; border: 1px solid var(--edge); background: var(--sheet); color: var(--wa-ink); cursor: pointer; }
  button.pe-step:hover:not(:disabled) { background: var(--wa-hover); }
  button.pe-step:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  button.pe-step:disabled { opacity: .35; cursor: default; }
  button.pe-step svg.ui-icon { width: 14px; height: 14px; }
  .pe-sheeted .pe-tile-top { display: none; }
  .pe-sheet-row > .pe-tile-namef { cursor: auto; }
  .pe-layout.cols-1 .ts-head-acts > button { padding-inline: 8px; }
  .pe-layout.cols-1 .ts-head-acts { flex: 1 1 auto; flex-wrap: nowrap; gap: 5px; }
  .pe-layout.cols-1 .ts-head-acts > button.pe-del-tile { margin-left: auto; }
  .pe-tile-pic { flex: none; display: grid; place-items: center; min-width: 54px; height: 40px; }
  .pe-tile-namef { flex: 1 1 auto; min-width: 0; }
  .pe-tile-namef .ts-typing { display: flex; flex-direction: column; min-width: 0; }
  .pe-tile-namef input[type=text] { width: 100%; min-width: 0; height: 38px; margin: 0; padding: 0 12px; border: 1px solid var(--wa-line-strong); border-radius: 11px; background-color: var(--wa-field); color: var(--wa-ink); font: 620 16px/1.2 var(--wa-font); letter-spacing: -.01em; }
  .pe-tile-namef input[type=text]:focus { outline: none; box-shadow: var(--wa-ring); }
  /* The picked tiles' size, in cells of the page. */
  .pe-size { flex: none; display: flex; gap: 8px 14px; }
  .pe-tile-body > .pe-size { padding: 0 2px 12px; }
  .pe-num { display: inline-flex; align-items: center; gap: 0; }
  .pe-num > span { margin-right: 9px; font-size: 13px; color: var(--wa-muted); }
  .pe-num > button, .pe-num > input { height: 32px; margin: 0; border: 1px solid var(--edge); background: var(--sheet); color: var(--wa-ink); font: 540 14px/1 var(--wa-font); }
  .pe-num > button { display: grid; place-items: center; width: 32px; padding: 0; cursor: pointer; }
  .pe-num > button:first-of-type { border-radius: 9px 0 0 9px; }
  .pe-num > button:last-of-type { border-radius: 0 9px 9px 0; }
  .pe-num > button > i { font-style: normal; font-size: 16px; line-height: 1; }
  .pe-num > button svg.ui-icon { width: 13px; height: 13px; }
  .pe-num > button:hover:not(:disabled) { background: var(--wa-hover); }
  .pe-num > button:disabled { opacity: .4; cursor: default; }
  .pe-num > input { width: 40px; padding: 0 4px; border-inline: 0; border-radius: 0; text-align: center; font-variant-numeric: tabular-nums; }
  .pe-num > input::placeholder { color: var(--wa-muted); font-size: 11.5px; }
  .pe-num > button:focus-visible, .pe-num > input:focus-visible { position: relative; outline: none; box-shadow: var(--wa-ring); }

  /* The stage's first note, for someone new to it. */
  .pe-coach {
    position: absolute; z-index: 6; top: 0; left: 50%; transform: translateX(-50%); display: flex; width: max-content; align-items: center; gap: 9px; max-width: calc(100% - 24px);
    padding: 5px 6px 5px 7px; border-radius: 12px; background: light-dark(#10141a, #f4f6f9); color: light-dark(#f4f6f9, #10141a);
    font: 520 13px/1.3 var(--wa-font); box-shadow: 0 10px 24px -14px rgb(0 0 0 / .7); animation: pe-coach-in .32s cubic-bezier(.2, .8, .2, 1) .5s backwards;
  }
  .pe-coach-hint { padding: 7px 12px; animation: none; pointer-events: none; }
  .pe-coach-ic { flex: none; display: grid; place-items: center; width: 24px; height: 24px; border-radius: 8px; background: light-dark(#f4f6f9, #10141a); color: light-dark(#10141a, #f4f6f9); }
  .pe-coach-ic svg.ui-icon { width: 14px; height: 14px; }
  button.pe-coach-x { flex: none; display: grid; place-items: center; width: 24px; height: 24px; margin: 0; padding: 0; border: 0; border-radius: 8px; background: none; color: inherit; opacity: .55; cursor: pointer; }
  button.pe-coach-x:hover { opacity: 1; background: light-dark(#ffffff1f, #0000001a); }
  button.pe-coach-x svg.ui-icon { width: 12px; height: 12px; }
  @container pe-dock (min-width: 960.1px) { .pe-coach { top: auto; bottom: calc(100% + 8px); } }
  @keyframes pe-coach-in { from { opacity: 0; transform: translate(-50%, 8px); } }
  @media (prefers-reduced-motion: reduce) { .pe-coach { animation: none; } }

  /* A phone: the page bar slides sideways and keeps its buttons, the tray
     is as wide as the screen. A tile picked for the person waits as a bar
     at the foot (pe-peek). */
  .pe-layout.cols-1 .pe-pbar-w { margin-bottom: 8px; border-radius: 14px; }
  .pe-layout.cols-1 .pe-pbar { gap: 8px; padding: 6px 8px 6px 12px; }
  .pe-layout.cols-1 .pb-me > span { display: none; }
  .pe-layout.cols-1 button.pb-btn[data-tray=more] { margin-left: 0; }
  .pe-layout.cols-1 .pb-tray { max-height: 52vh; padding: 10px 10px 12px; }
  .layout.pe-layout.cols-1.pe-sheeted.pe-peek > .column.inspector { overflow: hidden; box-shadow: 0 -12px 30px -14px rgb(0 0 0 / .6); }
  .pe-peek .pe-sheet-bar { border-bottom: 0; cursor: pointer; }
  /* The device is as wide as the phone: the Screen 1 mark beside it would be
     cut, so its line stays without the words. */
  .pe-layout.cols-1 .pe-screen-end > b { display: none; }
  .pe-peek .pe-stage-area > .pe-dock-area { display: none; }
  button.pe-sheet-edit { flex: none; height: 36px; margin: 0; padding: 0 16px; border: 0; border-radius: 11px; background: var(--mint); color: light-dark(#fff, #123129); font: 610 14px/1 var(--wa-font); cursor: pointer; }
  button.pe-sheet-edit:focus-visible { outline: none; box-shadow: var(--wa-ring); }
`;
