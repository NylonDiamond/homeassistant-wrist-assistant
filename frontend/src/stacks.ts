import { css } from "lit";

/** Shared frame, device list and expandable settings. */
export const stacksStyles = css`
  .hb-detail .hb-dhero { gap:15px; }
  .hb-detail .hb-dfacts { font-size:12px; }
  .hb-detail .hb-dstate { font-size:13px; }
  .hb-detail .hb-dstage { border-radius:20px; }
  .hb-detail .hb-dstage .hb-device svg.ha-art { height:60px; }
  .hb-detail .hb-dstage .hb-device svg.ha-pad { height:44px; }
  .hb-detail .hb-lineup { gap:0; }
  .hb-detail .hb-lineup { background:light-dark(var(--wa-card), #191c22); border-radius:22px; border:1px solid light-dark(var(--wa-line), #2b2f37); }
  .hb-detail nav.dt-tabs { align-self:flex-start; padding:4px; background:light-dark(var(--wa-field), #1a1d23); gap:2px; border:0; border-radius:13px; max-width:100%; box-sizing:border-box; }
  .hb-detail a.dt-tab { justify-content:center; font-size:14px; padding:9px 19px; border-radius:10px; font-weight:500; }
  .hb-detail a.dt-tab.on { background:light-dark(var(--wa-card), #353a44); box-shadow:0 1px 3px #0003; color:light-dark(var(--wa-ink), #f2f5fb); }
  .hb-detail a.dt-tab.on:after { display:none; }
  .hb-detail :is(summary,a):focus-visible { outline:2px solid light-dark(#116958, #6bd5bf); outline-offset:-3px; }
  @container(max-width:520px) {
     .hb-detail nav.dt-tabs { width:100%; }
     .hb-detail a.dt-tab { flex:1; padding:10px 5px; font-size:13px; }
     .hb-detail .hb-dstage { width:52px; height:58px; }
     .hb-detail .hb-dstage .hb-device svg.ha-art { height:44px; }
     .hb-detail .hb-dstage .hb-device svg.ha-pad { height:33px; }
  }
  :host { color-scheme:light; --stack-surface:light-dark(var(--wa-card), #191c22); --stack-line:light-dark(var(--wa-line), #2c3038); --stack-mint:light-dark(#116958, #89deca); --stack-dim:light-dark(var(--wa-muted), #abb3bf); }
  :host([dark]) { color-scheme:dark; }
  nav.wa-tabs { background:light-dark(var(--wa-card), #14161b); padding:0 22px; min-height:62px; gap:8px 16px; border-color:light-dark(var(--wa-line), #292d35); }
  .wa-tabs-name { display:flex; align-items:center; gap:10px; font:640 20px/1.3 var(--wa-font); letter-spacing:-.045em; }
  .wa-tabs-list { margin:auto; gap:3px; padding:0; }
  .wa-tabs-end { margin:0; gap:10px; }
  a.wa-tab { height:36px; padding:0 12px; border-radius:11px; gap:7px; font:490 13px var(--wa-font); color:var(--stack-dim); }
  a.wa-tab svg.ui-icon { width:15px; height:15px; }
  a.wa-tab.on,a.wa-tab.on:hover { background:light-dark(#e0f4ef, #223a38); color:light-dark(#116958, #a9ebdb); font-weight:580; }
  button.wa-tabs-help { width:34px; height:34px; padding:0; justify-content:center; border-radius:11px; border:0; background:light-dark(var(--wa-field), #242830); color:light-dark(var(--wa-soft), #c1c8d1); }
  button.wa-tabs-help>span { display:none; }
  button.wa-tabs-help svg.ui-icon { width:18px; height:18px; }
  .wa-tabs-end .wa-sync-pill { height:34px; box-sizing:border-box; border:0; border-radius:11px; font-weight:500; }
  .hb .hb-side { background:light-dark(var(--wa-card), #14161b); box-shadow:inset -1px 0 light-dark(var(--wa-line), #292d35); gap:15px; }
  .hb-head-top h1 { font:570 21px/1.3 var(--wa-font); letter-spacing:-.035em; }
  .hb-head-top .home-btn,.hb-head-top .home-btn:hover:not(:disabled) { background:light-dark(#e0f4ef, #223a38); color:light-dark(#116958, #a9ebdb); font-size:13px; font-weight:540; border-radius:10px; padding:0 11px; height:32px; }
  .hb-side .hb-avatar { width:24px; height:24px; background:light-dark(var(--wa-field), #303541); color:light-dark(var(--wa-soft), #d6dbe6); font-size:12px; border:0; }
  .hb-side .hb-group:nth-of-type(even) .hb-avatar { background:light-dark(var(--wa-field), #393141); color:light-dark(var(--wa-soft), #e2c8f4); }
  .hb-side .hb-person { gap:9px; padding:7px 10px; }
  .hb-side .hb-person-name { font-size:13px; font-weight:550; color:light-dark(var(--wa-soft), #cdd2dc); }
  .hb-side .hb-person-sum { font-size:11.5px; color:light-dark(var(--wa-muted), #9ba4b3); }
  .hb-side .hb-person-sum .home-dot { display:none; }
  .hb-side button.hb-row { gap:12px; border-color:transparent; min-height:45px; padding:6px 10px; }
  .hb-side button.hb-row .hb-row-name { font-size:14px; letter-spacing:-.012em; color:light-dark(var(--wa-soft), #d2d7e0); font-weight:450; }
  .hb-side button.hb-row.on .hb-row-name { font-weight:560; color:light-dark(var(--wa-ink), #ebfffa); }
  .hb-side button.hb-row.on { background:light-dark(#e0f4ef, #203432); border:1px solid light-dark(#9ecfc2, #33504d); }
  .hb-side button.hb-row .hb-icon { background:light-dark(var(--wa-field), #22262e); border-radius:10px; }
  .hb-side button.hb-row .hb-icon.tinted { background:color-mix(in srgb,var(--c) 14%,light-dark(var(--wa-card), #191c22)); }
  .hb-side .hb-row-word.synced { font-size:0; background:#68b9a3; width:6px; height:6px; border-radius:50%; margin-inline:6px; }
  .hb-side .hb-row-word.waiting { font-size:11px; padding:3px 7px; border-radius:7px; }
  .hb-side button.hb-row.hb-all { border-radius:12px; background:light-dark(var(--wa-field), #1e2128); }
  .hb-side button.hb-row.hb-all:hover { background:light-dark(var(--wa-hover), #282e38); }
  .hb-side button.hb-row.hb-all.on { background:light-dark(#e0f4ef, #203432); }
  .hb-side button.hb-row.hb-all .hb-icon { color:light-dark(var(--wa-muted), #acb7c7); background:transparent; }
  .hb-side .total { color:var(--stack-dim); font-size:13px; padding-right:6px; }
  .hb-main .hb-detail,.hb-main .hb-detail:not(.own) { width:100%; max-width:none; margin-inline:0; gap:18px; }
  .hb-detail .hb-dstage { background:light-dark(var(--wa-card), #1a1e25); box-shadow:inset 0 0 0 1px light-dark(var(--wa-line), #30343a); }
  .hb-detail .hb-dstate.synced i { background:var(--stack-mint); }
  .hb-detail .hb-dname h2 { font:570 28px/1.2 var(--wa-font); letter-spacing:-.04em; }
  .preferences { min-width:0; display:grid; grid-template-columns:minmax(0,1fr) auto; gap:0; }
  .stack-find { grid-column:1; margin-bottom:12px; }
  .stack-find .ws-search { height:42px; padding-inline:16px; background:light-dark(var(--wa-card), #16191f); border-radius:13px; border-color:var(--stack-line); color:var(--stack-dim); }
  .stack-find .ws-search input::placeholder { color:light-dark(var(--wa-muted), #a2aab8); }
  .stack-find .ws-search:focus-within { border-color:#65b8aa; }
  .stack-save { position:sticky; top:4px; z-index:9; background:var(--wa-bg); border-radius:10px; min-width:0; justify-self:end; grid-column:2; grid-row:1; align-self:center; max-width:100%; margin:0 0 12px 10px; }
  .preferences[data-area=setup] .stack-save { justify-self:end; }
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
  .hb .pref-toggle:focus-visible, .hb button.hb-row:focus-visible,nav.wa-tabs :focus-visible { outline:2px solid var(--stack-mint); outline-offset:-3px; }
  @media(prefers-reduced-motion:no-preference) { .pref-toggle>svg { transition:transform .18s ease; }}
  @container hb (min-width:820px) and (max-width:1179px) {
    .hb .hb-side:not(:hover,:focus-within) .total { display:none; }
    .hb .hb-side:is(:hover,:focus-within) .hb-head { display:flex; }
    .hb .hb-side .hb-person { padding-left:14px; }
  }
  @media(max-width:1199px) {
    nav.wa-tabs { padding-inline:12px; gap:8px; }
    a.wa-tab { padding:0 8px; font-size:12px; gap:5px; }
  }
  @media(max-width:1040px) {
    nav.wa-tabs { padding:9px 15px 8px; row-gap:6px; }
    nav.wa-tabs .wa-tabs-end { margin-left:auto; }
    nav.wa-tabs .wa-tabs-list { order:2; flex:1 1 100%; justify-content:center; }
    nav.wa-tabs::after { display:none; }
    nav.wa-tabs .wa-tabs-name { font-size:18px; }
  }
  @media(max-width:740px) {
    nav.wa-tabs .wa-tabs-list { display:grid; grid-template-columns:repeat(auto-fit,minmax(108px,1fr)); gap:3px; }
    nav.wa-tabs .wa-tabs-sep { display:none; }
    nav.wa-tabs a.wa-tab { justify-content:center; font-size:12px; padding:0 2px; }
    nav.wa-tabs a.wa-tab svg.ui-icon { display:none; }
  }
  @media(max-width:479px) {
    nav.wa-tabs .wa-tabs-list { display:flex; gap:2px; justify-content:flex-start; flex-wrap:nowrap; overflow-x:auto; margin-inline:-9px; padding-inline:7px; }
    nav.wa-tabs a.wa-tab { padding:0 6px; height:34px; font-size:12px; }
    nav.wa-tabs { padding:6px 9px; gap:1px; }
    nav.wa-tabs .stack-logo { width:22px; }
    nav.wa-tabs .wa-tabs-end { gap:5px; }
    nav.wa-tabs .wa-tabs-name { gap:5px; font-size:16px; }
  }
  @container(max-width:610px) {
    .pref-toggle { gap:12px; padding:13px 12px; min-height:78px; }
    .pref-label strong { font-size:15px; }
    .pref-label small { font-size:12px; }
    .pref-art { width:45px; }
    .pref-art span,.pref-art:before { width:34px; height:34px; border-radius:10px; }
    .pref+.pref:before { left:69px; }
    .pref-body { padding:0 7px 8px; }
    .stack-save { grid-row:auto; grid-column:1/-1; justify-self:end; }
    .stack-find { grid-column:1/-1; }
    .hb-detail .hb-dname h2 { font-size:22px; }
    .hb-main .hb-detail { gap:13px; }
  }
  .hb-side .hb-icon.tinted svg.ui-icon { color:color-mix(in srgb,var(--c) 62%,var(--wa-ink)); height:18px; width:18px; }
  .hb-side .hb-row.on .hb-icon.tinted { background:light-dark(#e0f4ef, #30514c); }
  .hb-side .hb-row.on .hb-icon.tinted svg.ui-icon { color:light-dark(#116958, #a2eadb); }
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
    .hb-main .hb-detail,.hb-main .hb-detail:not(.own) { gap:14px; }
    .pref-toggle { min-height:68px; padding-block:9px; }
    .pref-label { gap:2px; }
    .stack-find .ws-search { height:38px; }
    .pref-label strong { font-size:16px; }
  }
  @media(max-width:479px) {
    nav.wa-tabs .wa-tabs-list { row-gap:1px; column-gap:4px; }
    nav.wa-tabs a.wa-tab { height:36px; }
    .pref-toggle { min-height:73px; padding-block:10px; }
    .stack-find .ws-search input { font-size:16px; }
  }
  .stack-find { min-width:0; }
  .preferences .stack-save:has(.wa-bar:not(.ws-bar),.tb-status,.ws-ask,.tb-sync) { grid-row:auto; grid-column:1/-1; }

  .stack-save:has(.ws-bar .save:disabled:only-child), .stack-save:empty { display:none }
  .hb-side .hb-icon svg.ui-icon { width:18px; height:18px }
  .hb-main .hb-detail { container-type:inline-size }
  .preferences > .ws-note span { flex:1 }
  .preferences .stack-find .ws-search { max-width:none }
  .preferences > .ws-note { grid-column:1/-1; margin-bottom:12px; display:flex; align-items:center; gap:10px }
  .pref-toggle:focus-visible { outline:2px solid var(--stack-mint) }
`;
