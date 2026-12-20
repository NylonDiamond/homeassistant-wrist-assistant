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
  .split-look .ts-tab-panel:not([data-tab=look]), .split-look .pe-page-insp {
    max-width: 790px;
    width: 100%;
    margin-inline: auto;
  }
  .split-look .ts-tabbed .ts-tab-panel { padding-top: 12px; }
  .split-look { --ff-bg: light-dark(var(--wa-bg), #111419); }
  .split-look .ts-folds .ff-list { display: block; columns: 2; column-gap: 0; column-rule: 1px solid var(--edge); }
  .split-look .ts-folds .ff { break-inside: avoid; }
  .split-look .ts-tab-head .ts-tab-entity { max-width: 100%; }
  .split-look .ts-insp.ts-tabbed .ts-head-foot { margin-top: 14px; }
  /* One column (a phone): the picked tile stays in sight under the top bar
     once its head has scrolled away, and the jump row sticks under it. */
  .ts-pinned { position: sticky; top: calc(var(--pe-top-h, 0px) - var(--cf-pad, 16px)); z-index: 6; height: 0; margin: 0; }
  .ts-pinned > .pe-pin {
    position: absolute; left: 0; right: 0; top: 0; display: flex; align-items: center; gap: 12px; padding: 8px 14px 8px 10px;
    border: 1px solid var(--edge); border-top: 0; border-radius: 0 0 16px 16px; background: color-mix(in srgb, var(--sheet) 94%, transparent);
    -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px); box-shadow: 0 10px 22px rgb(0 0 0 / .28);
    color: var(--wa-ink); font: 600 15px/1.2 var(--wa-font); text-align: left; cursor: pointer;
    opacity: 0; transform: translateY(-8px); pointer-events: none; transition: opacity .18s ease-out, transform .18s ease-out;
  }
  .ts-pinned.on > .pe-pin { opacity: 1; transform: none; pointer-events: auto; }
  .pe-pin-pic { flex: none; display: grid; place-items: center; width: 60px; height: 40px; }
  .pe-pin-name { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .pe-pin:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .pe-layout.cols-1 .ff-jump { top: calc(var(--pe-top-h, 0px) - var(--cf-pad, 16px)); }
  .pe-layout.cols-1 .ts-root:has(> .ts-pinned) .ff-jump { top: calc(var(--pe-top-h, 0px) - var(--cf-pad, 16px) + 58px); }
  @media (prefers-reduced-motion: reduce) { .ts-pinned > .pe-pin { transition: none; } }
  .pe-layout.split-look .lib-duo.pe-framed { gap: clamp(25px, 3vw, 100px); }
`;
