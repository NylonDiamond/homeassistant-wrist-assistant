import{hb as l,j as d,vb as u}from"./stacks-chunk-XCATHDTM.js";import{b,c as h,f as o,i as r,k as s}from"./stacks-chunk-HLU4S7DW.js";var p="New watch, not saved yet",v="New iPhone, not saved yet",m="New phone, not saved yet",g="Not saved yet",c=class{constructor(t){this.owner=t}get root(){return this.box?.shadowRoot??void 0}draw(t,e){if(t===void 0){this.clear();return}let n=this.box;if(n===void 0){n=document.createElement("div"),n.className="wa-head-bar";let i=n.attachShadow({mode:"open"});h(i,this.owner.constructor.elementStyles),this.box=n}n.parentNode!==t&&t.append(n),s(e(),n.shadowRoot,{host:this.owner})}clear(){let t=this.box;t!==void 0&&(this.box=void 0,t.shadowRoot&&s(r,t.shadowRoot,{host:this.owner}),t.remove())}holds(t){let e=this.root;return e!==void 0&&t.includes(e)}query(t,e){return(this.root??t).querySelector(e)}};function S(a){if(a.newWatch){let e=a.device??"watch",n=a.newWords?.title??d(l(e,a.platform),a.form),i=a.dirty?n:`${n} ${u}`,w=a.newWords?.status??(e==="iphone"?a.platform==="android"?m:d(v,a.form):p);return o`<span class="tb-status new" role="status" title=${i}><i class="tb-status-dot" aria-hidden="true"></i><span class="tb-long">${w}</span><span class="tb-short" aria-hidden="true">${g}</span></span>`}if(a.dirty){let e=a.changes,n=e===void 0||e<=0?"Unsaved changes":`${e} ${e===1?"change":"changes"}`;return o`<span class="tb-status unsaved" role="status" title="Not saved yet"><i class="tb-status-dot" aria-hidden="true"></i><span>${n}</span></span>`}let t=a.saved;return t===void 0||t===r||t===""?r:o`<span class="tb-status" role="status">${t}</span>`}var k=b`
  .wa-bar.in-head {
    display: flex; align-items: center; justify-content: flex-end; flex-wrap: nowrap; gap: 8px;
    min-height: 0; padding: 0; margin: 0; border: 0; background: none; position: static; z-index: auto;
  }
  .wa-bar.in-head > .spacer { display: none; }
  .wa-bar.in-head > * { margin-block: 0; }
  .wa-bar.in-head :is(button.tb-btn, button.help, button.cv-act, button.cm-btn, button.primary.save, button.primary) {
    height: 32px; min-height: 32px; box-sizing: border-box; border-radius: 999px; flex: none;
    font: inherit; font-size: 12.5px; font-weight: 500; cursor: pointer;
    border: 1px solid var(--wa-line-strong); background: var(--wa-card); color: var(--wa-ink); box-shadow: none;
  }
  .wa-bar.in-head :is(button.tb-btn, button.cm-btn) { padding: 0 11px; }
  .wa-bar.in-head :is(button.help, button.tb-btn.icon, button.cv-act.icon, button.tb-btn.tb-more) {
    width: 32px; padding: 0; display: inline-grid; place-items: center;
  }
  .wa-bar.in-head button.tb-btn.tb-more { letter-spacing: .04em; }
  .wa-bar.in-head :is(button.tb-btn, button.help, button.cv-act, button.cm-btn, button.primary):hover:not(:disabled) {
    background: var(--wa-hover); border-color: var(--wa-line-strong);
  }
  .wa-bar.in-head :is(button.tb-btn, button.help, button.cv-act, button.cm-btn, button.primary):focus-visible {
    outline: none; box-shadow: var(--wa-ring);
  }
  .wa-bar.in-head :is(button.tb-btn, button.cv-act, button.cm-btn):disabled { opacity: .45; cursor: default; }
  .wa-bar.in-head button.primary.save { padding: 0 16px; color: var(--wa-faint); opacity: 1; }
  .wa-bar.in-head button.primary.save:disabled { cursor: default; }
  .wa-bar.in-head button.primary.save.dirty:not(:disabled) {
    color: var(--wa-ink); background: var(--wa-card); border-color: var(--wa-hue-green); box-shadow: none;
  }
  .wa-bar.in-head button.primary.save.dirty:not(:disabled):hover { background: var(--wa-hover); }
  .wa-bar.in-head button.primary.save.dirty:not(:disabled):focus-visible { box-shadow: var(--wa-ring); }
  .wa-bar.in-head .tb-sync { height: 32px; font-size: 12px; font-weight: 500; max-width: none; }
  .wa-bar.in-head .tb-status {
    display: inline-flex; align-items: center; gap: 7px; min-width: 0;
    font-size: 12px; line-height: 1.3; color: var(--wa-bar-saved-ink, var(--wa-muted)); overflow-wrap: anywhere;
  }
  .wa-bar.in-head .tb-status .cf-saved { margin: 0; font-size: inherit; color: inherit; }
  .wa-bar.in-head .tb-status-dot { width: 7px; height: 7px; border-radius: 50%; flex: none; background: var(--wa-muted); }
  .wa-bar.in-head .tb-status:is(.new, .unsaved) { color: var(--wa-hue-orange); }
  .wa-bar.in-head .tb-status:is(.new, .unsaved) .tb-status-dot { background: var(--wa-hue-orange); }
  .wa-bar.in-head .tb-status > .tb-short { display: none; }
  .wa-bar.in-head .tb-note { font-size: 12px; color: var(--wa-muted); min-width: 0; overflow-wrap: anywhere; }
  /* Hooks for a save line that sets them (an open settings group on the
     device page, \`device-column.ts\`): the words at the left with a tick
     while saved, the buttons at the right, undo and redo without an
     outline, and Save only while there is something to save. Unset, the
     bar is as above. */
  .wa-bar.in-head > :is(.tb-status, .tb-sync, .tb-note):not(:has(~ :is(.tb-status, .tb-sync, .tb-note))) { margin-inline-end: var(--wa-bar-words-push, 0); }
  .wa-bar.in-head .tb-status:not(.new, .unsaved)::before {
    content: ""; display: var(--wa-bar-saved-tick, none); flex: none; width: 4px; height: 8px; margin: -3px 2px 0 3px;
    border: solid currentColor; border-width: 0 1.6px 1.6px 0; transform: rotate(45deg);
  }
  .wa-bar.in-head button.tb-btn.icon { border-color: var(--wa-bar-icon-line, var(--wa-line-strong)); background: var(--wa-bar-icon-ground, var(--wa-card)); }
  .wa-bar.in-head button.primary.save:not(.dirty):disabled { display: var(--wa-bar-idle-save, inline-block); }
  .wa-bar.in-head .pop-menu { z-index: 60; }
  /* A phone: the bar sits beside the watch on the first line and may take
     two lines of its own, the buttons on top and the words under them. */
  @media (max-width: 640px) {
    .wa-bar.in-head { flex-wrap: wrap; gap: 4px 6px; }
    .wa-bar.in-head::before { content: ""; order: 1; flex: 0 0 100%; height: 0; }
    .wa-bar.in-head > :is(.tb-status, .tb-sync, .tb-note) { order: 2; flex: 0 1 auto; text-align: right; }
    .wa-bar.in-head .tb-sync { height: auto; }
    .wa-bar.in-head .tb-status { white-space: nowrap; }
    .wa-bar.in-head .tb-status > .tb-long { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    .wa-bar.in-head .tb-status > .tb-short { display: inline; }
  }
`;export{c as a,S as b,k as c};
