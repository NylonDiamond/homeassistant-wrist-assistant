import { css } from "lit";

/** Shared frame, device list and expandable settings. */
export const stacksStyles = css`
  :host { color-scheme:light; --stack-surface:light-dark(var(--wa-card), #191c22); --stack-line:light-dark(var(--wa-line), #2c3038); --stack-mint:light-dark(#116958, #89deca); --stack-dim:light-dark(var(--wa-muted), #abb3bf); }
  :host([dark]) { color-scheme:dark; }
  .preferences { min-width:0; display:grid; grid-template-columns:minmax(0,1fr) auto; gap:0; }
  .stack-set,.results { grid-column:1/-1; min-width:0; }
  .stack-set { background:var(--stack-surface); border:1px solid var(--stack-line); border-radius:22px; }
  .pref { position:relative; }
  .pref+.pref:before { content:""; position:absolute; top:0; left:111px; right:22px; height:1px; background:light-dark(var(--wa-line), #30343c); }
  .pref-toggle { position:relative; display:flex; gap:21px; align-items:center; min-height:78px; width:100%; text-align:left; border:0; background:transparent; color:light-dark(var(--wa-ink), #f2f5fb); font:inherit; cursor:pointer; padding:13px 26px 13px 27px; box-sizing:border-box; scroll-margin-top:60px; }
  .pref:first-child .pref-toggle { border-radius:21px 21px 0 0; }
  .pref:last-child .pref-toggle[aria-expanded=false] { border-radius:0 0 21px 21px; }
  .pref-toggle:hover { background:light-dark(var(--wa-hover), #ffffff05); }
  .pref-toggle>svg { width:17px; height:17px; color:var(--stack-dim); flex:none; }
  .pref-toggle[aria-expanded=true]>svg { transform:rotate(90deg); color:var(--stack-mint); }
  .pref-art { width:62px; display:grid; place-items:center; flex:none; position:relative; }
  .pref-art span,.pref-art:before { width:40px; height:40px; border-radius:12px; background:color-mix(in srgb,var(--tint) 16%,light-dark(var(--wa-card), #171b21)); box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--tint) 19%,transparent); color:color-mix(in srgb,var(--tint) 80%,var(--wa-ink)); display:grid; place-items:center; position:relative; }
  .pref-art:before { content:""; position:absolute; transform:rotate(-11deg) translate(-4px,-2px); background:color-mix(in srgb,var(--tint) 25%,light-dark(var(--wa-card), #191c22)); }
  .pref-art svg { width:21px; height:21px; }
  .pref-label { flex:1; min-width:0; display:grid; gap:4px; }
  .pref-label strong { font:550 17px/1.25 var(--wa-font); letter-spacing:-.023em; }
  .pref-label small { font:400 13px/1.4 var(--wa-font); color:var(--stack-dim); }
  .pref-body { padding:0 16px 16px; }
  .pref-body .ws-in-column>.ws-page .ws-split,.results .ws-in-column>.ws-page .ws-split { padding:0; }
  .pref-body .hb-addrs { margin-bottom:12px; background:light-dark(var(--wa-bg), #101216); border-radius:12px; }
  .pref-body .ws-main>.sec { background:light-dark(var(--wa-bg), #12151a); border-radius:14px; }
  .hb .pref-toggle:focus-visible { outline:2px solid var(--stack-mint); outline-offset:-3px; }
  @media(prefers-reduced-motion:no-preference) { .pref-toggle>svg { transition:transform .18s ease; }}
  @container(max-width:610px) {
    .pref-toggle { gap:12px; padding:13px 12px; min-height:78px; }
    .pref-label strong { font-size:15px; }
    .pref-label small { font-size:12px; }
    .pref-art { width:45px; }
    .pref-art span,.pref-art:before { width:34px; height:34px; border-radius:10px; }
    .pref+.pref:before { left:69px; }
    .pref-body { padding:0 7px 8px; }
  }
  .pref-body .ws-page { background:transparent; }
  .pref-body .ws-main>.sec:only-of-type:has(.sec-help)>.sec-h :is(.swatch,.tt) { display:none; }
  .pref-body .ws-main>.sec:only-of-type:has(.sec-help)>.sec-h { justify-content:flex-end; padding:7px 12px; min-height:26px; border-bottom:none; }
  .pref-body .ws-main>.sec:only-of-type:has(.sec-help)>.sec-h .sec-help { display:flex; align-items:center; justify-content:center; gap:0; width:auto; border-radius:9px; min-height:27px; padding:0 10px; font-size:0; }
  .pref-body .ws-main>.sec:only-of-type:has(.sec-help)>.sec-h .sec-help:before { content:"Show tips"; font:500 12px var(--wa-font); }
  .pref-body .ws-main>.sec:only-of-type:has(.sec-help)>.sec-h .sec-help.on:before { content:"Hide tips"; }
  .pref-body .ws-main>.sec { border-radius:14px; }
  .stack-set .pref-body .ws-main>.sec>.sec-h .tt h4 { font:540 14px var(--wa-font); letter-spacing:0; text-transform:none; }
  .stack-set .pref-body .ws-main>.sec>.sec-h .sec-help { opacity:1; }
  .pref-body .ws-main>.sec .sec-b { padding-inline:14px; }
  @media(min-width:820px) and (max-height:780px) {
    .pref-toggle { min-height:68px; padding-block:9px; }
    .pref-label { gap:2px; }
    .pref-label strong { font-size:16px; }
  }
  @media(max-width:479px) {
    .pref-toggle { min-height:73px; padding-block:10px; }
  }
  .preferences > .ws-note span { flex:1 }
  .preferences > .ws-note { grid-column:1/-1; margin-bottom:12px; display:flex; align-items:center; gap:10px }
  .pref-toggle:focus-visible { outline:2px solid var(--stack-mint) }
`;
