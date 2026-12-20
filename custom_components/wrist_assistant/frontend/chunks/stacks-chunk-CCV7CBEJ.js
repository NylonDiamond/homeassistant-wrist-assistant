import{A as u}from"./stacks-chunk-UY57NXB7.js";import{j as l}from"./stacks-chunk-G47Y7UB7.js";import{kh as p}from"./stacks-chunk-2VTTBTFQ.js";import{l as s}from"./stacks-chunk-GFPXFCFC.js";import{b as g,f as r,g as b,i as d}from"./stacks-chunk-LCNNL3CX.js";var x=typeof navigator<"u"&&/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent),w=x?"\u2318":"Ctrl+";function m(e){return t=>{let a=t.target;t.key==="Enter"?(t.preventDefault(),e.onCommit(),a.blur()):t.key==="Escape"&&(t.preventDefault(),t.stopPropagation(),e.onCancel(),a.blur())}}var y=b`<path d="M10.8 2.7l2.5 2.5L5.6 12.9l-3.1.6.6-3.1 7.7-7.7z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`;function R(e){let t=e.typed??e.name;return r`<span class="pe-name" data-size=${t===""?e.placeholder:t}>
    <input type="text" class="pe-name-in" size="1" aria-label=${e.label} title=${`${e.label}. Click to rename.`} placeholder=${e.placeholder}
      spellcheck="false" autocomplete="off" .value=${l(t)} ?disabled=${e.disabled}
      @input=${a=>e.onInput(a.target.value)}
      @keydown=${m(e)}
      @blur=${()=>e.onCommit()} />
    <svg class="pe-name-pen" viewBox="0 0 16 16" aria-hidden="true">${y}</svg>
  </span>`}function O(e){let t=e.typed??e.name;return r`<label class="field pe-page-name"><span>Name</span>
    <input type="text" aria-label=${e.label} placeholder=${e.placeholder} autocomplete="off" .value=${l(t)} ?disabled=${e.disabled}
      @input=${a=>e.onInput(a.target.value)}
      @keydown=${m(e)}
      @blur=${()=>e.onCommit()} /></label>`}var k="On no device yet";function M(e){return e.length===0?k:e.length<=2?`On ${e.join(" and ")}`:`On ${e.length} devices`}function _(e){return r`<button type="button" class="pe-pp" aria-haspopup="dialog" aria-expanded=${e.open?"true":"false"}
    aria-label=${e.label} title=${e.title} @click=${e.onClick}>${p("grid")}</button>`}function E(e,t){return t===void 0?r`<span class="pe-bar-meta">${e}</span>`:r`<span class="pe-bar-meta">${e} · <span title=${t}>Shared</span></span>`}function N(e){return r`<span class="pe-bar-undo">
    <button type="button" class="tb-btn icon pe-bar-icon" ?disabled=${!e.canUndo} title=${`Undo (${w}Z)`} aria-label="Undo"
      @click=${e.onUndo}>${p("undo")}</button>
    <button type="button" class="tb-btn icon pe-bar-icon" ?disabled=${!e.canRedo} title=${x?"Redo (\u21E7\u2318Z)":"Redo (Ctrl+Y)"} aria-label="Redo"
      @click=${e.onRedo}>${p("redo")}</button>
  </span>`}function A(e){return!e.dirty&&!e.saving?r`<span class="pe-saved" role="status" title=${`Everything here is saved. ${e.reach}`}>${p("check")}<span>Saved</span></span>`:r`${e.saving?d:r`<span class="pe-unsaved" role="status" title="Not saved yet"><i class="pe-unsaved-dot" aria-hidden="true"></i><span>Unsaved changes</span></span>`}
    <button type="button" class="primary save dirty pe-save" ?disabled=${e.saving}
      title=${`Save (${w}S). ${e.reach}`} @click=${e.onSave}>${e.saving?"Saving\u2026":"Save"}</button>`}var h="wa-page-editor-help";function L(){try{return globalThis.localStorage.getItem(h)==="1"}catch{return!1}}function P(e){try{e?globalThis.localStorage.setItem(h,"1"):globalThis.localStorage.removeItem(h)}catch{}}function C(e,t){return r`<button type="button" class="tb-btn pe-bar-help ${e?"on":""}" aria-pressed=${e?"true":"false"} title=${e?"Hide the hints on the stage and under the settings":"Show the hints on the stage and under the settings"}
    @click=${t}>Hints</button>`}function F(e){let t=(a,n)=>{let i=e.kind===a&&!e.duo;return r`<button type="button" class="pe-seg-btn ${i?"on":""}" aria-pressed=${i?"true":"false"}
      title=${a==="watch"?"Preview on a watch":s("Preview on an iPhone","Preview on a phone")}
      @click=${()=>{i||(u(a),e.onPick(a))}}>${n}</button>`};return r`<div class="pe-seg" role="group" aria-label="Preview on" title="What the page is drawn on. Nothing is changed on any device.">
    ${t("watch","Watch")}
    ${t("iphone",s("iPhone","Phone"))}
    ${e.phones?r`<button type="button" class="pe-seg-btn ${e.duo?"on":""}" aria-pressed=${e.duo?"true":"false"}
      title="${s("Side by side: a watch and an iPhone","Side by side: a watch and a phone")}" @click=${()=>{e.duo||e.onBoth()}}>Both</button>`:d}
  </div>`}var H=g`
  /* The editor bar (renderTopBar): one row the mock's 58px tall, All
     pages and the page picker at the left, the devices after them, and
     Undo, Redo, the save status, ··· and Help at the right. It wraps on a
     narrow editor, the right-hand group keeping together. */
  .wa-bar.pe-bar { gap: 6px 7px; min-height: 58px; padding: 6px 12px; margin-bottom: 0; }
  /* The right cluster pushes itself to the end: a spacer would only add a gap,
     and this bar needs every pixel to stay on one line at 1184. */
  .wa-bar.pe-bar > .spacer { display: none; }
  .pe-bar button.tb-btn { height: 32px; border-radius: 999px; }
  .pe-bar button.tb-btn:has(> svg.ui-icon) { display: inline-flex; align-items: center; gap: 6px; padding: 0 11px 0 9px; }
  .pe-bar button.tb-btn.pe-bar-back:has(> svg.ui-icon) { padding: 0 6px 0 2px; }
  .pe-bar button.tb-btn.pe-bar-help { padding: 0 9px; }
  .pe-bar button.tb-btn svg.ui-icon { width: 14px; height: 14px; }
  /* All pages, Undo and Redo are quiet: no outline until the pointer is on them. */
  .pe-bar button.tb-btn.pe-bar-back, .pe-bar button.tb-btn.icon { border-color: transparent; background: transparent; color: var(--wa-label, var(--wa-ink)); }
  .pe-bar button.tb-btn.pe-bar-back:hover, .pe-bar button.tb-btn.icon:hover:not(:disabled) { background: var(--wa-hover); color: var(--wa-ink); }
  .pe-bar button.tb-btn.icon { width: 34px; padding: 0; display: inline-grid; place-items: center; }
  .pe-bar button.tb-btn.icon svg.ui-icon { width: 17px; height: 17px; }
  .pe-bar-div { flex: none; width: 1px; height: 24px; background: var(--wa-line-strong); }
  .pe-bar-undo { display: inline-flex; align-items: center; gap: 2px; flex: none; }
  .pe-bar button.tb-btn:disabled { opacity: .4; cursor: default; }
  .pe-bar .pop-menu .row:disabled { opacity: .5; cursor: default; }
  .pe-bar .pop-menu .row:disabled:hover { background: transparent; }
  /* The ··· menu hangs from its own button, not the bar's right edge. */
  .pe-top-menu { position: relative; display: inline-flex; flex: none; }
  .pe-menu { min-width: 240px; }
  .pe-menu-facts {
    display: flex; flex-direction: column; gap: 2px; max-width: 320px; padding: 7px 10px 8px; margin-bottom: 3px;
    border-bottom: 1px solid var(--wa-line); font-size: 12px; line-height: 1.35; color: var(--wa-muted); white-space: normal;
  }
  .pe-menu-facts > b { font-size: 12.5px; font-weight: 600; color: var(--wa-ink); }
  .pe-bar button.tb-btn.pe-bar-help.on { background: var(--wa-sel-bg); border-color: var(--wa-sel-ring); color: var(--wa-ink); }
  /* Saved: quiet, in green with a check. Unsaved: the words in orange
     with a dot, and Save in blue, the bar's one loud button. */
  .pe-saved { display: inline-flex; align-items: center; gap: 6px; flex: none; padding: 0 2px; font-size: 12.5px; color: var(--wa-green); white-space: nowrap; }
  .pe-saved svg.ui-icon { width: 14px; height: 14px; }
  .pe-unsaved { display: inline-flex; align-items: center; gap: 7px; flex: none; font-size: 12.5px; font-weight: 500; color: var(--wa-hue-orange); white-space: nowrap; }
  .pe-unsaved-dot { display: block; flex: none; width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
  .wa-bar.pe-bar button.primary.save.pe-save {
    height: 32px; min-height: 32px; padding: 0 16px; border-radius: 999px; border: 0; box-shadow: none;
    background: var(--wa-hue-blue); color: var(--wa-chip-ink); font-size: 13px; font-weight: 600; opacity: 1;
  }
  .wa-bar.pe-bar button.primary.save.pe-save:hover:not(:disabled) { background: color-mix(in srgb, var(--wa-hue-blue) 88%, #000); }
  .wa-bar.pe-bar button.primary.save.pe-save:focus-visible { box-shadow: var(--wa-ring); }
  .wa-bar.pe-bar button.primary.save.pe-save:disabled { opacity: .7; cursor: progress; }
  /* The right cluster: always together at the bar's end, after its divider,
     so the save state sits in the same spot whatever the page is called. */
  .pe-bar-right { display: inline-flex; align-items: center; gap: 4px; flex: none; margin-left: auto; }
  .pe-bar-right > .pe-bar-div { margin-right: 2px; }
  /* The devices after the name (renderBarTicks): "Shown on", the ticked
     chips a size up from the cards', the dashed fold with the rest, then
     "saves at once". The fold is always shown here, whatever the width: the
     chip row only folds itself inside the old device strip. */
  .pe-bar-on { position: relative; display: flex; align-items: center; gap: 8px; flex: 0 1 auto; min-width: 0; }
  /* The devices pill and the chips it opens under it. */
  .pe-bar-devs-w { position: relative; flex: none; }
  button.pe-bar-devs {
    display: inline-flex; align-items: center; gap: 7px; height: 30px; padding: 0 10px 0 8px; border-radius: 999px;
    border: 1px solid var(--wa-line-strong); background: var(--wa-field, transparent); color: var(--wa-ink); font: inherit; font-size: 12.5px; cursor: pointer; white-space: nowrap;
  }
  button.pe-bar-devs:hover { border-color: color-mix(in srgb, var(--wa-ink) 30%, var(--wa-line-strong)); }
  button.pe-bar-devs:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  button.pe-bar-devs.none { color: var(--wa-hue-amber, #e8b84a); }
  button.pe-bar-devs svg.ui-icon { width: 12px; height: 12px; color: var(--wa-muted); }
  .pe-bar-dots { display: inline-flex; }
  .pe-bar-dots > i { width: 12px; height: 12px; border-radius: 50%; box-shadow: 0 0 0 2px var(--wa-bg); }
  .pe-bar-dots > i + i { margin-left: -4px; }
  .pe-bar-devs-back { position: fixed; inset: 0; z-index: 44; }
  .pe-bar-on.pe-bar-devs-pop {
    position: absolute; top: calc(100% + 8px); left: 0; z-index: 45; flex-direction: column; align-items: flex-start;
    width: max-content; max-width: min(560px, 80vw); padding: 12px; border-radius: 14px;
    background: var(--wa-card); box-shadow: inset 0 0 0 1px var(--wa-line-strong), var(--wa-shadow-pop);
  }
  .pe-bar-devs-pop .lt-ticks { flex-direction: column !important; align-items: stretch !important; gap: 8px; width: 100%; }
  .pe-bar-devs-pop .lt-chips, .pe-bar-devs-pop wa-chip-row { flex-wrap: wrap; max-width: 100%; }
  .pe-bar-devs-pop::before { content: "Tick each device that shows this page."; font-size: 12.5px; color: var(--wa-muted); }
  .pe-bar-devs-pop wa-chip-row > .lt-chip.off:not(.add) { display: inline-flex; }
  .pe-bar-on .lt-ticks { flex-direction: row; align-items: center; min-width: 0; }
  .pe-bar-on .lt-lead { font-weight: 600; }
  .pe-bar-on .lt-chips { gap: 6px; }
  .pe-bar-on .lt-chip { height: 28px; padding: 0 9px 0 7px; font-size: 12px; border-color: color-mix(in srgb, var(--dc, var(--wa-muted)) 55%, transparent); }
  .pe-bar-on .lt-chip.add { border-color: var(--wa-line-strong); }
  .pe-bar-on .lt-box { width: 12px; height: 12px; }
  /* "skips 2" stays in the chip's tooltip here: the line under the stage says
     the same in full, and the bar has no room for it at 1184. */
  .pe-bar-on .lt-chip .lt-skips { display: none; }
  .pe-bar-on wa-chip-row > .lt-chip.off:not(.add) { display: none; }
  .pe-bar-on wa-chip-row > .lt-fold { display: inline-flex; }
  .pe-bar-on .lt-fold-pop .lt-chip { height: 26px; }
  /* An untick's question and a refusal hang under the bar, over the stage. */
  .pe-bar-on :is(.lt-ask, .lt-note) { position: absolute; top: calc(100% + 10px); left: 0; z-index: 45; width: max-content; max-width: min(460px, 80vw); }
  .pe-bar-on .lt-note { padding: 7px 10px; border-radius: 10px; background: var(--wa-card); box-shadow: inset 0 0 0 1px var(--wa-line-strong), var(--wa-shadow-pop); }
  .pe-bar-on .pe-lib-hint { max-width: 280px; font-size: 12px; line-height: 1.3; color: var(--wa-muted); }
  /* The ring says which device the editor came from; the chip's tooltip says
     it in words. */
  .pe-bar-on .lt-chip em.lt-viewing { display: none; }
  /* One line wherever it can fit: a long device name gives way first, then
     the two quiet words. Only a phone-sized editor wraps. */
  @container (min-width: 760px) {
    .wa-bar.pe-bar { flex-wrap: nowrap; }
    .pe-bar-on .lt-ticks, .pe-bar-on .lt-chipline, .pe-bar-on wa-chip-row { flex-wrap: nowrap; min-width: 0; }
    .pe-bar-on wa-chip-row > .lt-chip { flex: 0 1 auto; min-width: 46px; }
    .pe-bar-on wa-chip-row > .lt-fold { flex: none; }
  }
  @container (max-width: 1040px) {
    .pe-bar .pe-bar-meta, .pe-bar-on .lt-saves { display: none; }
  }

  /* The page switcher's small grid button, beside the name it used to hide
     behind. */
  .pe-pp-wrap { position: relative; flex: none; }
  .pe-pp {
    display: inline-grid; place-items: center; width: 30px; height: 30px; margin: 0; padding: 0;
    border: 1px solid var(--wa-line-strong); border-radius: 9px;
    background: var(--wa-card); color: var(--wa-label, var(--wa-ink)); cursor: pointer;
  }
  .pe-pp svg.ui-icon { width: 15px; height: 15px; }
  .pe-pp:hover, .pe-pp[aria-expanded="true"] { background: var(--wa-hover); color: var(--wa-ink); }
  .pe-pp:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  /* The popover: under the button, as wide as four cards, never past the
     editor's edge. */
  .pe-pp-pop {
    position: absolute; top: calc(100% + 8px); left: 0; z-index: 40;
    width: min(720px, calc(100cqw - 2 * var(--cf-pad, 16px))); max-height: min(72vh, 680px); overflow-y: auto;
    display: flex; flex-direction: column; gap: 14px; padding: 16px;
    border: 1px solid var(--wa-line-strong); border-radius: var(--wa-r-lg, 16px);
    background: var(--wa-card); color: var(--wa-ink); box-shadow: var(--wa-shadow-pop);
  }
  .pe-pp-top { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 10px; }
  .pe-pp-top > strong { font-size: 15px; }
  .pe-pp-count { font-size: 12.5px; color: var(--wa-muted); }
  .pe-pp-find {
    margin-left: auto; width: 220px; max-width: 100%; min-height: 34px; padding: 0 10px;
    border: 1px solid var(--wa-line-strong); border-radius: var(--wa-r-sm, 8px);
    background: var(--wa-input, var(--wa-card)); color: var(--wa-ink); font: inherit; font-size: 13.5px;
  }
  .pe-pp-find:focus { outline: none; box-shadow: var(--wa-ring); border-color: var(--wa-sel-ring); }
  .pe-pp-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 12px; }
  .pe-pp-card {
    position: relative; display: flex; flex-direction: column; align-items: center; gap: 6px; min-width: 0; margin: 0;
    padding: 14px 8px 10px; border: 1px solid var(--wa-line); border-radius: 14px;
    background: var(--wa-panel); color: var(--wa-ink); font: inherit; cursor: pointer;
  }
  .pe-pp-card:hover:not(:disabled) { border-color: var(--wa-accent); }
  .pe-pp-card:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .pe-pp-card.on { border-color: var(--wa-sel-ring); background: var(--wa-sel-bg); }
  .pe-pp-card:disabled { opacity: .55; cursor: default; }
  .pe-pp-card-name, .pe-pp-card-sub { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .pe-pp-card-name { font-size: 13.5px; font-weight: 600; }
  .pe-pp-card-sub { font-size: 11.5px; color: var(--wa-muted); }
  .pe-pp-tag {
    position: absolute; top: 7px; right: 7px; padding: 2px 7px; border-radius: 999px;
    background: var(--wa-primary-bg); color: var(--wa-primary-ink); font-size: 10.5px; font-weight: 600;
  }
  .pe-pp-card.pe-pp-new { justify-content: center; min-height: 150px; border-style: dashed; background: transparent; color: var(--wa-muted); }
  .pe-pp-card.pe-pp-new:hover:not(:disabled) { color: var(--wa-ink); }
  .pe-pp-plus svg.ui-icon { width: 22px; height: 22px; }
  .pe-pp-none { font-size: 13px; color: var(--wa-muted); }
  .pe-pp-foot { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; padding-top: 12px; border-top: 1px solid var(--wa-line); }
  .pe-pp-board { margin-left: auto; }

  .pe-seg {
    display: inline-flex; gap: 2px; padding: 3px; border-radius: 999px;
    background: var(--wa-field, var(--wa-panel)); border: 1px solid var(--wa-line);
  }
  .pe-seg-btn {
    margin: 0; padding: 5px 14px; border: 0; border-radius: 999px; background: none; color: var(--wa-muted);
    font: inherit; font-size: 12.5px; font-weight: 500; white-space: nowrap; cursor: pointer;
  }
  .pe-seg-btn:hover { color: var(--wa-ink); }
  .pe-seg-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .pe-seg-btn.on { background: var(--wa-seg-on, var(--wa-card)); color: var(--wa-ink); box-shadow: 0 1px 2px rgba(0, 0, 0, .35); cursor: default; }

  /* The stage's foot, top to bottom: the row the picked tile's states
     float in, and the dock, one pill that ends with Preview on (Watch,
     iPhone, Both) beside Live preview. All in the flow, so none of them
     covers the device. */
  .pe-dock-area { position: relative; display: flex; flex-direction: column; align-items: center; gap: 6px; flex: none; min-width: 0; }
  .pe-dock > .pe-seg { flex: none; max-width: 100%; }
  /* The states' row keeps its height whether a tile is picked or not, so
     picking one never moves the device or refits it. The strip floats in
     it and stays one line (its chips scroll sideways, \`.pe-state-chips\`),
     so it never rises over the device above it. */
  .pe-try-slot { position: relative; align-self: stretch; height: 32px; flex: none; }
  .pe-dock-area > .stage-tools.pe-dock {
    position: relative; top: auto; z-index: 8; margin: 0; height: auto; min-height: 46px; width: max-content; max-width: calc(100% - 8px);
    display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 4px; padding: 6px; overflow: visible;
    border-radius: 14px; background: var(--wa-card); border: 1px solid var(--wa-line-strong);
    box-shadow: var(--wa-shadow-float, var(--wa-shadow-pop));
  }
  .pe-dock .pe-zoom-pct { min-width: 50px; text-align: center; font-size: 12.5px; font-variant-numeric: tabular-nums; color: var(--wa-ink); }

  /* + Add tile at the top of the stage: the stage's one loud button, big
     and in blue with a soft glow of its own color, so it is found first. */
  .pe-stage-add {
    display: inline-flex; align-items: center; justify-content: center; gap: 7px; flex: none;
    margin: 0; padding: 9px 20px 9px 16px; border: 0; border-radius: 999px;
    background: var(--wa-primary-bg); color: var(--wa-primary-ink); font: inherit; font-size: 14px; font-weight: 600; line-height: 18px; cursor: pointer;
    box-shadow: 0 4px 18px color-mix(in srgb, var(--wa-primary-bg) 35%, transparent);
  }
  .pe-stage-add:hover:not(:disabled) { background: color-mix(in srgb, var(--wa-primary-bg) 88%, #000); }
  .pe-stage-add:focus-visible { outline: none; box-shadow: var(--wa-ring), 0 4px 18px color-mix(in srgb, var(--wa-primary-bg) 35%, transparent); }
  .pe-stage-add:disabled { opacity: .5; cursor: default; box-shadow: none; }
  .pe-stage-add svg.ui-icon { width: 16px; height: 16px; }

  /* The page's own view, in the tile inspector's frame (\`.ts-insp\`): the
     page's card, the other cards under it, the Look card beside them. A
     narrow column stands them one under the other, the Look card second. */
  .pe-page-insp { min-width: 0; }
  .pe-pg > .pe-pg-top { order: 1; }
  .pe-pg > .ts-grp.ts-look { order: 2; }
  .pe-pg > .pe-pg-side { order: 3; display: flex; flex-direction: column; gap: 12px; min-width: 0; }
  @container insp (min-width: 860px) {
    .pe-pg.ts-insp { grid-template-rows: auto 1fr; }
    .pe-pg > .pe-pg-top { grid-column: 1; grid-row: 1; }
    .pe-pg > .pe-pg-side { grid-column: 1; grid-row: 2; }
    .pe-pg > .ts-grp.ts-look { grid-column: 2; grid-row: 1 / -1; }
  }
  /* The page's card: its name as a tile's, then the devices it is on. */
  .pe-pg-top .pe-page-name { display: grid; grid-template-columns: var(--ts-top-lab) minmax(0, 1fr); align-items: center; gap: 10px; margin: 0; padding: 0; min-height: 0; }
  .pe-pg-top .pe-page-name > span:first-child { font-size: 14px; font-weight: 500; color: var(--wa-ink); }
  .pe-pg-top .pe-page-name > input { width: 100%; height: 40px; padding: 0 12px; font-size: 15px; font-weight: 600; border-radius: 10px; }
  .pe-pg-devs { display: flex; flex-direction: column; min-width: 0; padding-top: 10px; border-top: 1px solid var(--wa-line); }
  .pe-pg-devs > .ts-top-lab { min-height: 26px; }
  /* The foot: how to reach a tile at the left, Delete page at the right. */
  .pe-pg-foot > .pe-no-tile { flex: 1 1 200px; margin: 0; padding: 0; border: 0; border-radius: 0; }
  .pe-pg-foot > .pe-no-tile > p { font-size: 12px; }
  /* The other cards: each in its own hue. A plain card's rows start under
     its heading; one that folds (a smart page's rules, a map page's map)
     wears the same shape and keeps its chevron. */
  .pe-pg .ts-grp[data-group="watch"] { --ts-hue: 72, 206, 190; }
  .pe-pg .ts-grp[data-group="switcher"] { --ts-hue: 124, 140, 255; }
  .pe-pg .ts-grp > .sec-b { margin: 8px 14px 12px; padding: 0; }
  .pe-pg .ts-grp.ts-look > .sec-b { margin: 8px 14px 10px; }
  .pe-pg .sec { margin: 0; border-radius: 16px; box-shadow: var(--wa-shadow-card, 0 1px 2px rgba(0, 0, 0, .12)), inset 0 1px 0 color-mix(in srgb, #fff 6%, transparent); }
  .pe-pg .sec-h { height: 38px; }
  .pe-pg .sec-h::before { content: ""; display: block; flex: none; width: 3px; height: 13px; border-radius: 2px; background: var(--c); }
  .pe-pg .sec-h h4 { font-size: 12.5px; font-weight: 600; letter-spacing: 0; text-transform: none; }
  .pe-pg .sec-h .swatch { display: none; }

  /* No tile selected: the page's own cards, then a quiet line saying how
     to reach a tile (a dashed hairline, muted), then Delete page. */
  /* The page's settings are one fold list (fit-folds.ts); a page that is
     not edited tile by tile keeps its name row above it. */
  .pe-pg.pe-pg-list { display: flex; flex-direction: column; align-items: stretch; gap: 8px; }
  .pe-rows-h { margin: 6px 2px 0; font-size: 12px; font-weight: 650; color: var(--wa-muted); letter-spacing: .01em; }
  .pe-rows { display: flex; flex-direction: column; gap: 4px; }
  .pe-row { border-radius: 12px; }
  .pe-row-name { padding: 4px 0 6px; }
  .pe-row-name > .field.pe-page-name { display: grid; grid-template-columns: 52px minmax(0, 1fr); align-items: center; gap: 10px; margin: 0; }
  .pe-row-name > .field.pe-page-name > span { font-size: 13px; color: var(--wa-muted); padding-left: 4px; }
  .pe-pg-end { display: flex; align-items: center; justify-content: flex-end; gap: 10px; margin-top: 12px; padding-top: 12px; box-shadow: inset 0 1px 0 var(--wa-line); }
  .pe-pg-end > .pe-no-tile { flex: 1; margin: 0; padding: 0; border: 0; }
  /* Delete page looks like Delete tile: a red outlined pill. */
  .pe-pg-end > button.pe-del-page { height: 30px; padding: 0 14px; border-radius: 999px; border: 1px solid color-mix(in srgb, var(--wa-need) 55%, transparent); color: var(--wa-need); background: none; font-weight: 600; }
  .pe-pg-end > button.pe-del-page:hover { background: color-mix(in srgb, var(--wa-need) 10%, transparent); }
  .pe-no-tile {
    display: flex; align-items: center; gap: 10px; margin: 12px 0 0; padding: 10px 12px;
    border: 1px dashed var(--wa-line-strong); border-radius: var(--wa-lc-r);
  }
  .pe-no-tile > p { margin: 0; flex: 1; min-width: 0; font-size: 12.5px; line-height: 1.4; color: var(--wa-muted); overflow-wrap: anywhere; }
  .pe-no-tile-ic { display: grid; place-items: center; flex: none; color: var(--wa-muted); }
  .pe-no-tile-ic svg { width: 16px; height: 16px; }
  .pe-add-first { flex: none; }
  .pe-page-acts { display: flex; flex-wrap: wrap; gap: 6px; padding: 10px 0 0; }
  .pe-page-acts > .pe-btn { flex: 1 1 0; min-width: 0; min-height: 30px; font-size: 12.5px; white-space: normal; overflow-wrap: anywhere; }
  .pe-page-acts > .pe-btn.pe-danger { align-self: auto; border-color: color-mix(in srgb, var(--wa-need) 55%, var(--wa-line-strong)); background: transparent; }
  .pe-page-acts > .pe-btn.pe-danger:hover:not(:disabled) { background: color-mix(in srgb, var(--wa-need) 10%, transparent); }

  .pe-stage-top { position: relative; display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; flex: none; min-width: 0; }
  /* The name in place: a plain title at rest, a faint well and a pencil
     under the pointer, the field's own ring while typed in. The hidden copy
     of the words sizes the box, with the pencil's room kept at its end so
     the words beside it do not move when it shows. */
  .pe-name {
    position: relative; display: inline-grid; flex: 0 1 auto; min-width: 72px; max-width: 320px;
    font-family: var(--wa-head-font, inherit); font-size: 18px; font-weight: var(--wa-head-weight, 500); letter-spacing: -.01em;
  }
  .pe-name::after {
    content: attr(data-size); grid-area: 1 / 1; visibility: hidden; height: 0; overflow: hidden; white-space: pre;
    padding: 0 27px 0 10px; border-inline: 1px solid transparent; font: inherit;
  }
  .wa-bar.pe-bar .pe-name > input.pe-name-in {
    grid-area: 1 / 1; width: 100%; min-width: 0; height: 32px; min-height: 32px; margin: 0; padding: 0 20px 0 9px;
    border: 1px solid transparent; border-radius: 7px; background: transparent; box-shadow: none;
    color: var(--wa-ink); font: inherit; text-overflow: ellipsis; cursor: text;
  }
  .wa-bar.pe-bar .pe-name:hover > input.pe-name-in:not(:disabled) { background: var(--wa-hover); border-color: transparent; }
  .wa-bar.pe-bar .pe-name > input.pe-name-in:focus,
  .wa-bar.pe-bar .pe-name > input.pe-name-in:focus-visible { outline: none; padding-right: 9px; background: var(--wa-input, var(--wa-card)); border-color: var(--wa-sel-ring); box-shadow: var(--wa-ring); }
  .wa-bar.pe-bar .pe-name > input.pe-name-in:disabled { opacity: 1; cursor: default; }
  .pe-name-pen {
    position: absolute; top: 50%; right: 6px; width: 13px; height: 13px; margin-top: -6.5px; color: var(--wa-muted);
    opacity: 0; pointer-events: none;
  }
  .pe-name:hover > .pe-name-pen { opacity: 1; }
  .pe-name:has(> input:focus) > .pe-name-pen, .pe-name:has(> input:disabled) > .pe-name-pen { opacity: 0; }
  .pe-bar-meta { flex: none; font-size: 12px; color: var(--wa-muted); white-space: nowrap; }
  /* The inspector's Page: Name, on the row the mock draws, over the cards. */
  .pe-page-name { margin: 8px 0 10px; padding: 0 10px; --wa-lab: 96px; }
  /* With Hints off, a plain hint is hidden. A warning, an error, a status, or
     a hint marked keep (an empty list, why a setting is greyed) still shows,
     as the complication editor's "?" does. */
  .insp-body[data-help="off"] .hint:not(.warn):not(.err):not(.keep):not([role="status"]):not(.value-pop .hint) { display: none; }
`;function f(e,t,a=.75){let n=(e.width-t.fixedWidth)/Math.max(1,t.width),i=(e.height-t.fixedHeight)/Math.max(1,t.height),o=Math.floor(Math.min(n,i,t.max)*100+1e-6)/100;return Math.max(a,o)}var v=class{constructor(t,a,n,i,o=()=>!1,c){this.host=t;this.selector=a;this.scaleNow=n;this.fill=i;this.held=o;this.deviceSelector=c;this.cap=Number.POSITIVE_INFINITY;this.width=0;this.room={width:0,height:0};this.drawn=0;this.chained=0;t.addController(this)}fit(t){if(this.last!==void 0&&this.held())return this.last;let a=this.filled();return this.last=a??Math.min(this.roomy()?Math.max(t,2):t,this.cap),this.last}heightZoom(){if(this.fill===void 0||this.room.height<=0)return;let t=this.fill();if(t!==void 0)return f({width:Number.POSITIVE_INFINITY,height:this.room.height},{...t,height:Math.max(t.height,this.drawn)},.5)}again(){this.chained>=3||(this.chained+=1,this.host.requestUpdate())}filled(){if(this.fill===void 0||this.room.width<=0||this.room.height<=0)return;let t=this.fill();if(t!==void 0)return f(this.room,{...t,height:Math.max(t.height,this.drawn)},.5)}measureDrawn(){let t=this.scaleNow();if(this.fill?.()===void 0||this.box===void 0||this.deviceSelector===void 0||t<=0)return!1;let a=[...this.box.querySelectorAll(this.deviceSelector)];if(a.length===0)return!1;let n=Math.max(...a.map(i=>i.offsetHeight))/t;return Math.abs(n-this.drawn)<=Math.max(1/t,this.drawn*.02)?!1:(this.drawn=n,!0)}measureRoom(){let t=this.box,a=0,n=0;if(t!==void 0){let i=typeof getComputedStyle=="function"?getComputedStyle(t):void 0,o=c=>parseFloat(c??"")||0;a=(t.offsetWidth??t.clientWidth)-o(i?.paddingLeft)-o(i?.paddingRight)-o(i?.borderLeftWidth)-o(i?.borderRightWidth),n=(t.offsetHeight??t.clientHeight)-o(i?.paddingTop)-o(i?.paddingBottom)-o(i?.borderTopWidth)-o(i?.borderBottomWidth)}return Math.abs(a-this.room.width)<1&&Math.abs(n-this.room.height)<1?!1:(this.room={width:a,height:n},!0)}roomy(){return this.width>=1e3&&(globalThis.innerHeight??0)>=1100}hostUpdated(){let t=this.host.renderRoot.querySelector(this.selector)??void 0;if(t!==this.box){this.seen?.disconnect(),this.box=t;let a=this.roomy();if(this.width=t?.clientWidth??0,t!==void 0&&typeof ResizeObserver<"u"&&(this.seen=new ResizeObserver(()=>this.resized()),this.seen.observe(t)),this.fill!==void 0&&this.measureRoom()){this.host.requestUpdate();return}if(this.roomy()!==a){this.host.requestUpdate();return}}if(!this.held()){if(this.fill!==void 0&&this.measureDrawn()){this.again();return}this.chained=0,this.measure()}}hostDisconnected(){this.seen?.disconnect(),this.seen=void 0,this.box=void 0}resized(){this.fill!==void 0&&this.measureRoom()&&this.host.requestUpdate();let t=this.box?.clientWidth??0;if(Math.abs(t-this.width)<1)return;let a=t>this.width,n=this.roomy();if(this.width=t,a&&this.cap!==Number.POSITIVE_INFINITY||this.roomy()!==n){this.cap=Number.POSITIVE_INFINITY,this.host.requestUpdate();return}this.measure()}measure(){let t=this.box;if(t===void 0||this.filled()!==void 0)return;let a=t.clientWidth,n=t.scrollWidth;if(a<=0||n<=a+1)return;let i=Math.max(.75,Math.floor(this.scaleNow()*a/n*100)/100);i>=this.cap||(this.cap=i,this.host.requestUpdate())}};export{R as a,O as b,k as c,M as d,_ as e,E as f,N as g,A as h,L as i,P as j,C as k,F as l,H as m,v as n};
