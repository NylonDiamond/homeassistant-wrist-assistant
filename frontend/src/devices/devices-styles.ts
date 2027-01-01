// The Devices tab's look (`devices-view.ts`), in the panel's own colors: the
// people in their boxes, the strip, the three columns of a device's page and
// the menus over them.

import { css } from "lit";

export const devicesStyles = css`
  :host {
    display: block; position: relative; flex: 1 1 auto; min-height: 0; min-width: 0; height: 100%; overflow: hidden; color: var(--wa-ink); background: var(--wa-bg);
    font: 400 14px/1.4 var(--wa-font, system-ui, sans-serif); -webkit-font-smoothing: antialiased;
    --mint: var(--stack-mint, var(--wa-green)); --sel: var(--wa-dv-sel, var(--wa-hover));
  }
  * { box-sizing: border-box; }
  .dp, .dp *, .lr-pic, .lr-pic * { box-sizing: revert; }
  .root { height: 100%; }
  button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; text-align: inherit; }
  h1, h2, h3, p { margin: 0; }
  :focus-visible { outline: 2px solid var(--mint); outline-offset: 2px; }
  svg.ui-icon { width: 18px; height: 18px; flex: none; }
  .ib { width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; color: var(--wa-muted); flex: none; }
  .ib:hover { background: var(--wa-hover); color: var(--wa-ink); }
  .ib:disabled { opacity: .25; pointer-events: none; }
  .go {
    display: inline-flex; align-items: center; justify-content: center; gap: 7px; height: 38px; padding: 0 17px 0 13px; border-radius: 19px;
    background: var(--wa-primary-bg); color: var(--wa-primary-ink); font-weight: 580; white-space: nowrap;
  }
  .go:hover { filter: brightness(1.12); } .go:disabled { opacity: .45; pointer-events: none; }
  .empty { color: var(--wa-muted); padding: 14px 10px; line-height: 1.45; }
  .warn { color: var(--wa-amber); font-weight: 500; }
  .wait { padding: 0 10px; } .wait p { font-size: 13px; color: var(--wa-muted); }
  .hb-shape { flex: none; display: block; }
  i.face, img.face { display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; flex: none; object-fit: cover; font-style: normal; font-size: 13px; font-weight: 600; color: var(--wa-soft); background: var(--wa-hover); }
  i.face svg { width: 15px; height: 15px; }

  /* ── the front page ── */
  .front { height: 100%; overflow: auto; display: flex; flex-direction: column; padding: 34px 40px 40px; scrollbar-width: thin; scrollbar-color: var(--wa-line-strong) transparent; }
  .lead { display: flex; align-items: flex-start; gap: 20px; }
  .lead h1 { font-size: 30px; font-weight: 640; letter-spacing: -.026em; line-height: 1.1; }
  .lead > div { flex: 1; min-width: 0; } .lead p { margin-top: 8px; font-size: 15px; color: var(--wa-muted); } .lead p b { color: var(--wa-ink); font-weight: 550; }
  .people { display: flex; flex-wrap: wrap; gap: 20px; padding: 28px 0 10px; }
  .stacked .people { flex-direction: column; align-items: stretch; }
  .person { min-width: 0; padding: 18px 22px 22px; border: 1px solid var(--wa-line-strong); border-radius: 22px; }
  .front:not(.stacked) .person { flex: 1 1 auto; }
  .person > h2 { display: flex; align-items: center; gap: 10px; font-size: 16px; font-weight: 580; } .person > h2 small { font-size: 13px; font-weight: 400; color: var(--wa-muted); }
  .table { display: flex; flex-wrap: wrap; align-items: flex-end; row-gap: 34px; padding: 22px 5px 0; }
  .md { font-size: 16px; font-weight: 620; letter-spacing: -.01em; line-height: 1.2; } .md.kind { font-weight: 500; color: var(--wa-muted); }
  .ob .md { max-width: 100%; text-align: center; text-wrap: balance; }
  .ob { display: flex; flex-direction: column; align-items: center; gap: 18px; position: relative; border-radius: 24px; }
  .ob .fr { display: block; position: relative; isolation: isolate; transition: transform .24s cubic-bezier(.2, .8, .2, 1); }
  .ob:hover .fr, .ob:focus-visible .fr { transform: translateY(-8px); }
  .ob .gl { position: absolute; inset: 4%; z-index: -2; display: grid; place-items: center; overflow: visible; filter: blur(30px) saturate(1.7); opacity: .14; transition: opacity .3s; }
  .ob .gl .lr-pic { transform: scale(calc(var(--gl, 2.6))); box-shadow: none; }
  .ob:hover .gl { opacity: .55; }
  .ob .ln { text-align: center; max-width: 170px; } .ob .ln b { display: block; font-size: 15px; font-weight: 560; } .ob .ln small { font-size: 13px; color: var(--wa-muted); } .ob .ln small.warn { color: var(--wa-amber); }
  .asleep { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 24px; margin-top: 22px; padding-top: 16px; border-top: 1px solid var(--wa-line); font-size: 13.5px; color: var(--wa-faint); }
  .asleep button { display: flex; align-items: center; gap: 8px; min-height: 32px; color: var(--wa-muted); } .asleep button:hover { color: var(--wa-ink); } .asleep svg { height: 19px; width: 18px; opacity: .75; }

  /* ── the strip ── */
  .device { height: 100%; display: grid; grid-template: auto minmax(0, 1fr) / clamp(312px, 24%, 480px) minmax(340px, 1fr) clamp(392px, 31%, 620px); }
  .device > * { min-height: 0; min-width: 0; }
  .strip { grid-column: 1 / -1; display: flex; align-items: center; gap: 10px; height: 60px; padding: 0 16px 0 10px; border-bottom: 1px solid var(--wa-line); overflow: auto hidden; scrollbar-width: none; }
  .strip::-webkit-scrollbar { display: none; }
  .all { display: flex; align-items: center; gap: 6px; flex: none; height: 36px; margin-right: 2px; padding: 0 14px 0 8px; border-radius: 9px; color: var(--wa-soft); font-weight: 520; white-space: nowrap; }
  .all:hover { background: var(--wa-hover); color: var(--wa-ink); } .all svg.ui-icon { width: 16px; height: 16px; }
  .pb { display: flex; align-items: center; gap: 2px; flex: none; height: 44px; padding: 0 4px 0 9px; border: 1px solid var(--wa-line-strong); border-radius: 13px; }
  .pf { margin-right: 5px; } .pf .face { width: 24px; height: 24px; font-size: 12px; }
  .dv { position: relative; display: flex; align-items: center; gap: 8px; flex: none; height: 34px; padding: 0 11px; border-radius: 9px; color: var(--wa-muted); white-space: nowrap; transition: background .15s, box-shadow .15s, transform .15s; }
  .dv > * { pointer-events: none; } .dv > svg { width: 17px; height: 21px; flex: none; }
  .dv:hover { background: var(--wa-hover); color: var(--wa-ink); }
  .dv.on { background: var(--sel); color: var(--wa-ink); font-weight: 550; box-shadow: var(--wa-dv-sel-shadow, none); } .dv.on > svg { color: var(--mint); }
  .dv > i { width: 7px; height: 7px; flex: none; border-radius: 50%; background: var(--wa-amber); }
  .ns { display: none; } .short .nf { display: none; } .short .ns { display: inline; }
  .tight .ns, .tight .dv:not(.on) .nf { display: none; }
  .dv.can { background: color-mix(in srgb, var(--mint) 13%, transparent); color: var(--wa-ink); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--mint) 55%, transparent); }
  .dv.over { background: var(--wa-primary-bg); color: var(--wa-primary-ink); transform: scale(1.06); } .dv.cant { opacity: .35; }
  .strip:has(.over) { overflow: visible; }
  .tight .dv.over::after { content: attr(data-name); position: absolute; left: 50%; bottom: -1px; z-index: 9; transform: translate(-50%, 100%); padding: 4px 10px; border-radius: 8px; background: var(--wa-primary-bg); color: var(--wa-primary-ink); font-size: 12.5px; }
  .dv.got { animation: got .9s; }
  @keyframes got { 30% { background: var(--wa-primary-bg); color: var(--wa-primary-ink); } }

  /* ── what is on it ── */
  .lst { display: flex; flex-direction: column; border-right: 1px solid var(--wa-line); overflow: hidden; }
  .sec { flex: none; display: flex; flex-direction: column; border-bottom: 1px solid var(--wa-line); } .sec:last-child { border-bottom: 0; } .sec.open { flex: 0 1 auto; min-height: 0; }
  .sh { display: flex; align-items: center; gap: 8px; flex: none; height: 52px; padding: 0 12px 0 18px; } .open > .sh { height: 60px; }
  .sh > button:first-child { flex: 1; display: flex; align-items: center; gap: 8px; height: 100%; font-size: 14.5px; font-weight: 500; color: var(--wa-soft); }
  .sh > button:first-child:hover { color: var(--wa-ink); }
  .open > .sh > button:first-child { font-size: 18px; font-weight: 620; letter-spacing: -.012em; color: var(--wa-ink); cursor: default; }
  .sh small { font-size: 13px; font-weight: 400; letter-spacing: 0; color: var(--wa-muted); } .sh .ch { display: grid; color: var(--wa-faint); } .sh .ch svg.ui-icon { width: 14px; height: 14px; }
  .sh .go { height: 34px; padding: 0 14px 0 9px; font-size: 13.5px; } .sh .ib { width: 32px; height: 32px; }
  .rows { overflow: auto; min-height: 0; padding: 2px 8px 12px; scrollbar-width: thin; scrollbar-color: var(--wa-line-strong) transparent; }
  .row { position: relative; display: flex; align-items: center; border-radius: 11px; } .row:hover { background: var(--wa-hover); } .row.on { background: var(--sel); box-shadow: var(--wa-dv-sel-shadow, none); }
  .rb { flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; min-height: 70px; padding: 6px 8px 6px 4px; border-radius: 11px; }
  .no { flex: none; width: 20px; text-align: right; font-size: 12.5px; font-variant-numeric: tabular-nums; color: var(--wa-faint); }
  .gr { display: grid; place-items: center; width: 24px; height: 44px; margin-right: 4px; color: var(--wa-faint); cursor: grab; opacity: .45; } .gr svg.ui-icon { width: 16px; height: 16px; } .row:hover .gr { opacity: 1; color: var(--wa-soft); }
  .th { display: grid; place-items: center; align-content: start; flex: none; width: 44px; height: 58px; border-radius: 8px; overflow: hidden; } .th .lr-pic { border-radius: 8px; box-shadow: none; }
  .th:has(wa-menu-thumbs, .lr-ring) { align-content: center; } .th.pad { align-content: center; }
  .rt { min-width: 0; flex: 1; } .rt b { display: block; font-weight: 530; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .rt small { font-size: 12.5px; color: var(--wa-muted); }
  .rm:hover { color: var(--error-color, #e5484d); background: color-mix(in srgb, var(--error-color, #e5484d) 14%, transparent); } .rm svg.ui-icon { width: 17px; height: 17px; }
  .row .rm { color: var(--wa-faint); opacity: .5; } .row:is(:hover, .on, :focus-within) .rm { opacity: 1; color: var(--wa-soft); } .row .rm:hover { color: var(--error-color, #e5484d); }
  .rm.sure, .row:is(:hover, .on, :focus-within) .rm.sure { display: flex; align-items: center; gap: 5px; width: auto; height: 32px; padding: 0 11px 0 9px; border-radius: 16px; opacity: 1; background: #d92d33; color: #fff; font-size: 12.5px; font-weight: 600; white-space: nowrap; } .rm.sure:hover { filter: brightness(1.1); } .rm.sure svg.ui-icon { width: 15px; height: 15px; }
  .types { padding-bottom: 14px; } .types button { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 44px; padding: 0 12px 0 10px; border-radius: 11px; } .types button:hover { background: var(--wa-hover); } .types span { flex: 1; font-weight: 530; } .types small { color: var(--wa-muted); font-variant-numeric: tabular-nums; } .types i, .bt h3 i { display: grid; }
  .wide .rb { min-height: 86px; gap: 14px; } .wide .th { width: 54px; height: 72px; } .wide .rt b { font-size: 15px; } .wide .rt small { font-size: 13px; } .wide .ghost { min-height: 86px; } .wide .sh { padding-left: 22px; } .wide .rows { padding: 2px 12px 14px; }
  .row.hid :is(.th, .rt b) { opacity: .5; } 
  /* A row in hand (row-drag.ts): .fly follows the pointer, .slot is the gap it
     left, and the rest slide. */
  .row { user-select: none; -webkit-user-select: none; } .row img { -webkit-user-drag: none; } .gr { touch-action: none; } .rows { overflow-anchor: none; }
  .row.slides { will-change: transform; transition: transform .2s cubic-bezier(.2, .8, .2, 1); } .row.slides:hover:not(.on, .slot) { background: none; }
  .row.slot { background: color-mix(in srgb, var(--mint) 9%, transparent); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--mint) 40%, transparent); cursor: grabbing; } .row.slot > * { visibility: hidden; }
  .fly { position: fixed; z-index: 70; pointer-events: none; will-change: transform; }
  .fly .row { height: 100%; background: var(--wa-dv-fly, color-mix(in srgb, var(--wa-ink) 11%, var(--wa-bg))); box-shadow: 0 0 0 1px var(--wa-line-strong), 0 14px 34px rgba(0, 0, 0, .38); transition: transform .16s cubic-bezier(.2, .8, .2, 1), box-shadow .16s; }
  .fly .row.up { transform: scale(1.02); } .fly .row.small { transform: translateY(46px) scale(.5); } .fly .row.down { transform: none; box-shadow: 0 0 0 1px var(--wa-line), 0 2px 8px rgba(0, 0, 0, .2); } .fly .gr { opacity: 1; color: var(--wa-ink); }
  .ghost { display: flex; align-items: center; gap: 12px; min-height: 70px; padding: 6px 6px 6px 4px; border-radius: 11px; background: var(--sel); box-shadow: inset 0 0 0 1.5px var(--mint); }
  .ghost .no { color: var(--mint); } .ghost > i { display: grid; place-items: center; align-content: start; flex: none; width: 44px; height: 58px; border-radius: 8px; overflow: hidden; color: var(--mint); background: color-mix(in srgb, var(--mint) 14%, transparent); } .ghost > i > svg { align-self: center; margin-top: 20px; } .ghost .lr-pic { box-shadow: none; }
  .ghost b { flex: 1; min-width: 0; font-weight: 560; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .ghost .ib { width: 26px; height: 34px; border-radius: 7px; } .ghost .ib + .ib { margin-left: -8px; }

  /* ── the device ── */
  .stage { position: relative; display: flex; flex-direction: column; overflow: hidden; isolation: isolate; padding: 18px 22px 22px; }
  .lit { position: absolute; z-index: -1; inset: 0; display: grid; place-items: center; overflow: hidden; pointer-events: none; opacity: var(--wa-dv-glow, .5); filter: blur(60px) saturate(1.6); -webkit-mask: radial-gradient(closest-side, #000 25%, transparent); mask: radial-gradient(closest-side, #000 25%, transparent); }
  .lit .lr-pic { transform: scale(7); box-shadow: none; border-radius: 0; }
  .shead { display: flex; align-items: flex-start; gap: 12px; flex: none; } .shead > div { flex: 1; min-width: 0; } .shead h1 { font-size: 23px; line-height: 1.15; font-weight: 640; letter-spacing: -.022em; } .shead h1 .name { font-weight: inherit; } .shead p { margin-top: 3px; color: var(--wa-muted); } .shead .md { margin-right: 10px; font-size: 14px; } .shead p.bad { color: var(--error-color, #e5484d); }
  .name { display: inline-block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; vertical-align: bottom; }
  .name.can { margin: -1px -6px; padding: 1px 6px; border-radius: 6px; outline: 0; cursor: text; } .name.can:hover { background: color-mix(in srgb, var(--wa-ink) 8%, transparent); } .name.can:focus { background: var(--wa-field); box-shadow: 0 0 0 2px var(--mint); text-overflow: clip; }
  .said { display: flex; align-items: center; gap: 10px; flex: none; margin-top: 12px; padding: 8px 6px 8px 14px; border-radius: 11px; font-size: 13.5px; background: var(--wa-card); box-shadow: inset 0 0 0 1px var(--wa-line-strong); } .said .ib { margin-left: auto; width: 28px; height: 28px; } .said .ib svg.ui-icon { width: 13px; height: 13px; } .said.err { color: var(--error-color, #e5484d); } .said.warn { color: var(--wa-amber); }
  .stage > .lt-ask { flex: none; max-width: none; margin-top: 12px; font-size: 13.5px; }
  .mid { flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 22px; padding-top: 10px; }
  .hold { display: flex; align-items: center; justify-content: center; gap: 26px; }
  .fl { display: grid; place-items: center; flex: none; width: 44px; height: 44px; border-radius: 50%; color: var(--wa-soft); background: color-mix(in srgb, var(--wa-ink) 9%, transparent); } .fl:hover { background: color-mix(in srgb, var(--wa-ink) 18%, transparent); } .fl:disabled { opacity: .2; pointer-events: none; }
  .dvi :is(.wp-screen, .sp-screen, .wa-phone-area) > * { pointer-events: none; }
  .foot { display: flex; align-items: center; gap: 10px; width: 100%; max-width: 460px; min-height: 46px; flex: none; } .foot > div { flex: 1; min-width: 0; } .foot .ctr { text-align: center; } .ctr b { display: block; }
  .nl { display: flex; align-items: center; gap: 8px; } .foot b { font-size: 17px; font-weight: 600; letter-spacing: -.01em; } .foot small { display: block; margin-top: 2px; font-size: 13px; color: var(--wa-muted); }
  .pen { display: grid; place-items: center; flex: none; width: 26px; height: 26px; margin-left: 2px; border-radius: 7px; color: var(--wa-faint); } .pen svg.ui-icon { width: 15px; height: 15px; } .pen:hover { color: var(--wa-ink); background: color-mix(in srgb, var(--wa-ink) 9%, transparent); }

  /* Where it is: a box per device, under the device. */
  .pl { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 8px; flex: none; max-width: 680px; } .pl > span { margin-right: 4px; font-size: 13px; color: var(--wa-muted); } .pl p { flex-basis: 100%; text-align: center; font-size: 13px; color: var(--error-color, #e5484d); }
  .pc { display: flex; align-items: center; gap: 8px; min-height: 34px; padding: 0 13px 0 8px; border-radius: 17px; font-size: 13.5px; color: var(--wa-muted); box-shadow: inset 0 0 0 1px var(--wa-line-strong); } .pc .ck { width: 19px; height: 19px; } .pc .ck svg.ui-icon { width: 12px; height: 12px; } .pc small { color: var(--wa-faint); }
  .pc[aria-checked=true] { color: var(--wa-ink); background: color-mix(in srgb, var(--wa-ink) 7%, transparent); box-shadow: none; } .pc:hover { color: var(--wa-ink); background: color-mix(in srgb, var(--wa-ink) 11%, transparent); } .pc[aria-disabled=true] { opacity: .55; cursor: default; } .pc.more { padding: 0 13px; }

  /* ── complications, in a table ── */
  .stage.tbl { padding-bottom: 0; }
  .board { flex: 1; min-height: 0; overflow: auto; margin: 16px -22px 0; padding: 0 22px 28px; scrollbar-width: thin; scrollbar-color: var(--wa-line-strong) transparent; } .board > * { max-width: 1040px; margin-inline: auto; }
  .bh { display: flex; align-items: center; gap: 8px; padding-bottom: 6px; } .bh h2 { font-size: 18px; font-weight: 620; letter-spacing: -.012em; } .bh small { flex: 1; color: var(--wa-muted); }
  .bt { scroll-margin-top: 0; } .bt h3 { position: sticky; top: 0; z-index: 2; display: flex; align-items: center; gap: 9px; height: 46px; padding: 0 10px; font-size: 14.5px; font-weight: 580; background: var(--wa-bg); border-bottom: 1px solid var(--wa-line-strong); } .bt h3 small { font-size: 13px; font-weight: 400; color: var(--wa-muted); } .bt + .bt { margin-top: 18px; }
  .br { display: grid; grid-template-columns: 162px minmax(110px, 1.1fr) minmax(0, 1fr) auto 34px; align-items: center; gap: 18px; min-height: 76px; padding: 8px 8px 8px 10px; border-bottom: 1px solid var(--wa-line); } .br:last-child { border-bottom: 0; } .br { scroll-margin: 60px 0 20px; } .br.can { cursor: pointer; } .br:hover { background: var(--wa-hover); } .br.on { background: var(--sel); }
  .bp { display: grid; justify-items: center; } .bn { min-width: 0; } .bn b { display: block; font-size: 15px; font-weight: 550; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .bn small, .bo { font-size: 13px; color: var(--wa-muted); } .br.hid :is(.bp, .bn b) { opacity: .5; }
  .be { display: flex; align-items: center; gap: 7px; height: 34px; padding: 0 14px 0 11px; border-radius: 17px; font-size: 13.5px; font-weight: 550; box-shadow: inset 0 0 0 1px var(--wa-line-strong); } .be svg.ui-icon { width: 14px; height: 14px; } .br:hover .be { background: var(--wa-primary-bg); color: var(--wa-primary-ink); box-shadow: none; }
  .br .rm { grid-column: 5; } .br .rm.sure { justify-self: end; } .br:has(.sure) .be { visibility: hidden; }

  /* Edit is the thing to do here: the device points at it. */
  .edit { position: relative; display: flex; align-items: center; gap: 9px; flex: none; height: 46px; margin-left: 8px; padding: 0 22px 0 17px; border-radius: 23px; background: var(--wa-primary-bg); color: var(--wa-primary-ink); font-size: 15px; font-weight: 620; white-space: nowrap; box-shadow: 0 6px 18px -8px var(--wa-primary-bg); transition: transform .22s cubic-bezier(.2, 1.5, .4, 1), filter .2s, box-shadow .25s; }
  .edit svg.ui-icon { width: 17px; height: 17px; transform-origin: 20% 85%; } .edit:hover { filter: brightness(1.12); }
  #dv.ed { cursor: pointer; } #dv .dvi { transition: transform .25s cubic-bezier(.2, .8, .2, 1); } #dv.ed:hover .dvi { transform: translateY(-4px); } #dv.ed:active .dvi { transform: scale(.99); }
  .mid:has(#dv.ed:hover) .edit { transform: scale(1.07); filter: brightness(1.18); box-shadow: 0 0 0 5px color-mix(in srgb, var(--mint) 28%, transparent), 0 12px 30px -8px var(--wa-primary-bg); }

  .dp-over { position: absolute; z-index: 4; overflow: hidden; background: #0e0f11; pointer-events: none; } .wa-watch > .dp-over { background: #000; }
  .dp-over > * { position: absolute !important; inset: 0 !important; width: 100% !important; height: 100% !important; margin: 0 !important; }
  .ring { position: absolute; left: 26%; top: 24%; z-index: 5; width: calc(var(--dp-w) * .3); transform: translate(-50%, -50%); filter: drop-shadow(0 2px 8px rgb(0 0 0 / .6)); pointer-events: none; } .wt .ring { top: 42%; left: 30%; } .pad .ring { width: 90px; }
  .ring.done svg { transform: scale(1.5); opacity: 0; transition: .35s; } .go1 { stroke-dashoffset: 100; animation: ring var(--t, 200ms) .16s linear forwards; }
  @keyframes ring { to { stroke-dashoffset: 0; } }

  /* ── the right column ── */
  .insp { border-left: 1px solid var(--wa-line); overflow: auto; scrollbar-width: thin; scrollbar-color: var(--wa-line-strong) transparent; display: flex; flex-direction: column; }
  .insp .sets { flex: 1 0 auto; min-height: 0; } .insp .sets[hidden] { display: none; } .insp.off { visibility: hidden; }
  .np { flex: 1 0 auto; display: flex; flex-direction: column; } .ib2 { padding: 0 20px 20px; } .ib2 h2 { font-size: 18px; font-weight: 620; letter-spacing: -.012em; } .np-col h3 { padding: 16px 0 4px; font-size: 13px; font-weight: 400; color: var(--wa-faint); }
  .ih { position: sticky; top: 0; z-index: 5; display: flex; align-items: center; flex: none; height: 52px; padding: 0 20px 0 16px; background: var(--wa-bg); } .back { display: flex; align-items: center; gap: 5px; height: 32px; color: var(--wa-muted); } .back:hover { color: var(--wa-ink); } .back svg.ui-icon { width: 15px; height: 15px; }
  .stick { position: sticky; bottom: 0; z-index: 5; display: flex; align-items: center; gap: 14px; margin-top: auto; padding: 14px 20px; border-top: 1px solid var(--wa-line); background: var(--wa-bg); } .stick .go { flex: 1; padding: 0 17px; }
  .step { display: flex; align-items: center; gap: 2px; color: var(--wa-muted); } .step > span { min-width: 56px; text-align: center; } .step b { color: var(--wa-ink); font-weight: 600; font-variant-numeric: tabular-nums; } .step .ib { width: 30px; height: 38px; } .step svg.ui-icon { width: 15px; height: 15px; }

  /* ── menus ── */
  .menu { position: fixed; z-index: 80; width: 232px; max-height: calc(100vh - 16px); overflow: auto; padding: 6px; border-radius: 12px; background: var(--wa-card); box-shadow: 0 0 0 1px var(--wa-line-strong), 0 20px 44px -12px rgb(0 0 0 / .6); }
  .menu button { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 38px; padding: 9px 12px; border-radius: 8px; } .menu button:hover, .menu button:focus-visible { background: color-mix(in srgb, var(--wa-ink) 8%, transparent); outline: 0; } .menu hr { margin: 6px 0; border: 0; border-top: 1px solid var(--wa-line); } .menu .bad { color: var(--error-color, #e5484d); }
  .menu.ticks { width: 308px; } .ticks p { padding: 8px 12px 6px; font-size: 13px; color: var(--wa-muted); } .ticks .nt { margin-top: 6px; padding-top: 10px; border-top: 1px solid var(--wa-line); } .ticks button > svg { width: 16px; height: 20px; flex: none; color: var(--wa-muted); } .ticks button > span:nth-of-type(2) { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .ticks small { color: var(--wa-faint); } .ticks [aria-disabled=true] { opacity: .55; cursor: default; }
  .ck { display: grid; place-items: center; flex: none; width: 24px; height: 24px; border-radius: 50%; color: transparent; box-shadow: inset 0 0 0 1.5px var(--wa-line-strong); transition: .14s; } .ck svg.ui-icon { width: 14px; height: 14px; } [aria-checked=true] > .ck { background: var(--wa-primary-bg); color: #fff; box-shadow: none; } button:hover > .ck { box-shadow: inset 0 0 0 1.5px var(--mint); }

  /* ── less room ── */
  .w1 .device { grid-template-columns: 288px minmax(330px, 1fr) 392px; }
  .w2 .device { grid-template-columns: 264px minmax(300px, 1fr) 372px; } .w2 .hold { gap: 12px; } .w2 .fl { width: 38px; height: 38px; } .w2 .stage { padding: 16px 14px; }
  .w3 .device { grid-template-columns: 236px minmax(280px, 1fr) 336px; } .w3 .foot { flex-wrap: wrap; } .w3 .ib2 { padding: 0 14px 16px; }
  .br.tight { grid-template-columns: 112px minmax(0, 1fr) auto 34px; gap: 12px; } .br.tight .rm { grid-column: 4; } .br.tight .bn small { display: block; } :is(.w3, .narrow) .be span { display: none; } :is(.w3, .narrow) .be { width: 34px; padding: 0; justify-content: center; }
  .w2 .board { margin-inline: -14px; padding-inline: 14px; }
  .narrow .device { display: flex; flex-direction: column; overflow: auto; } .narrow .device > * { flex: none; }
  .narrow .stage { order: 1; overflow: visible; padding: 16px; } .narrow .mid { flex: none; } .narrow .hold { gap: 10px; } .narrow .foot { flex-wrap: wrap; } .narrow .lit { overflow: hidden; } .narrow .board { flex: none; overflow: visible; } .narrow .types { display: none; } .narrow .bt h3 { position: static; }
  .narrow .lst { order: 2; overflow: visible; border: 0; border-top: 1px solid var(--wa-line); } .narrow .rows { overflow: visible; } .narrow .insp { order: 3; overflow: visible; border: 0; border-top: 1px solid var(--wa-line); }
  .narrow .strip { position: sticky; top: 0; z-index: 9; background: var(--wa-bg); } .narrow .strip:has(.over) { overflow: auto hidden; }
  .narrow .all { position: sticky; left: -10px; z-index: 2; height: 58px; margin: 0 0 0 -10px; padding: 0 10px 0 16px; border-radius: 0; background: var(--wa-bg); } .narrow .all span { display: none; } .narrow .all svg.ui-icon { width: 20px; height: 20px; }
  .narrow .front { padding: 22px 18px; } .narrow .lead p { font-size: 14px; } .narrow .person { padding: 16px 14px; }
  /* The form over everything: on a small screen it is the whole job. */
  .narrow .adding .insp { position: fixed; inset: 0; z-index: 60; overflow: auto; background: var(--wa-bg); }

  @media (prefers-reduced-motion: no-preference) {
    .mid:has(#dv.ed:hover) .edit svg.ui-icon { animation: write .7s ease-in-out; }
    .mid:has(#dv.ed:hover) .edit::after { content: ""; position: absolute; inset: 0; border-radius: inherit; box-shadow: 0 0 0 2px var(--mint); animation: out .75s cubic-bezier(.2, .7, .3, 1) forwards; pointer-events: none; }
    .lit > .lr-pic { animation: fade .5s; }
  }
  @keyframes write { 20% { transform: rotate(-16deg); } 45% { transform: rotate(10deg) translateX(2px); } 70% { transform: rotate(-8deg); } }
  @keyframes out { to { inset: -14px; border-radius: 40px; opacity: 0; } }
  @keyframes fade { from { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { * { transition: none !important; } .go1 { animation-duration: 0s !important; } }
`;
