import{c}from"./stacks-chunk-TPATGUX6.js";import{X as a,aa as s,ja as l}from"./stacks-chunk-HDWPNRZ6.js";import{b as d,f as t,i}from"./stacks-chunk-LCNNL3CX.js";var p="Which devices use this menu?",u="uses another",x="A device keeps one menu of each kind. Ticking one moves it here. Unticking one sends it back to the standard menu.";function v(e,n){let o=n.filter(r=>e.some(m=>a(m,r.ownerId)));return o.length===0?e.length===0?"Not on a device":`${e.length} ${e.length===1?"device":"devices"}`:o.length===1?o[0].name:`${o.length} devices`}function h(e){return e===0?"On no device yet":`On ${e} ${e===1?"device":"devices"}`}function b(e,n,o=5){return t`<span class="md-dots" aria-hidden="true">${e.slice(0,o).map(r=>t`<i style=${`background:${n(r)??"var(--wa-muted)"}`}></i>`)}</span>`}function $(e){let n=s(e.library,e.itemId);return c(e).map(o=>{let r=n===void 0||o.on?void 0:l(e.library,o.ownerId,n.unit);return{ownerId:o.ownerId,name:o.name,color:o.color,on:o.on,busy:o.busy,next:o.next,title:r===void 0||o.next===void 0?o.title:`${o.title.replace(/\.$/,"")}. It uses ${r.name} now.`,other:r!==void 0&&!a(r.id,e.itemId)}})}function k(e){return t`<div class="md-list" role="group" aria-label=${p} @click=${n=>n.stopPropagation()}>
    <span class="md-q">${p}</span>
    ${e.rows.length===0?t`<span class="md-none">No watch or phone has connected yet.</span>`:i}
    ${e.rows.map(n=>{let o=n.next===void 0;return t`<button type="button" class="md-row ${n.on?"on":""} ${o?"off":""}" role="checkbox"
        aria-checked=${n.on?"true":"false"} aria-disabled=${o?"true":"false"} data-owner=${n.ownerId}
        title=${n.title} style=${n.color===void 0?i:`--c:${n.color}`}
        @click=${()=>{n.next!==void 0&&e.onPick(n.ownerId,n.next)}}>
        <span class="md-box" aria-hidden="true">${n.on?t`<svg viewBox="0 0 16 16"><path d="M3.6 8.4l2.9 2.9 5.9-6.5"/></svg>`:i}</span>
        <i class="md-dot" aria-hidden="true"></i>
        <span class="md-name">${n.name}</span>
        ${n.busy?t`<small class="md-side">Saving…</small>`:n.other?t`<small class="md-side">${u}</small>`:i}
      </button>`})}
    ${e.note===void 0?i:t`<span class="md-note" role="alert">${e.note}</span>`}
    ${e.under??i}
    ${e.foot===!1?i:t`<span class="md-foot">${e.foot??x}</span>`}
  </div>`}var y=d`
  /* The devices as small overlapping dots, each ringed in what is behind it. */
  .md-dots { display: inline-flex; flex: none; }
  .md-dots > i { width: 13px; height: 13px; border-radius: 50%; box-shadow: 0 0 0 2px var(--md-ring, var(--wa-card)); }
  .md-dots > i + i { margin-left: -4px; }
  /* The list: the mock's small popover, its rows one press each. */
  .md-list {
    display: flex; flex-direction: column; gap: 2px; width: 280px; max-width: min(320px, 86vw); padding: 10px;
    border-radius: 14px; background: var(--wa-card); color: var(--wa-ink);
    box-shadow: inset 0 0 0 1px var(--wa-line-strong), var(--wa-shadow-pop); text-align: left; cursor: default;
  }
  .md-q { padding: 2px 4px 6px; font-size: 12.5px; color: var(--wa-muted); }
  .md-none { padding: 4px; font-size: 12.5px; color: var(--wa-muted); }
  .md-row {
    display: flex; align-items: center; gap: 9px; width: 100%; min-height: 32px; margin: 0; padding: 4px 6px;
    border: 0; border-radius: 8px; background: none; color: var(--wa-ink); font: inherit; font-size: 13px; text-align: left; cursor: pointer;
  }
  .md-row:hover:not(.off) { background: var(--wa-hover); }
  .md-row:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .md-row.off { cursor: default; }
  .md-row.off .md-name { opacity: .55; }
  .md-box {
    flex: none; display: grid; place-items: center; width: 16px; height: 16px; border-radius: 5px;
    border: 1.5px solid var(--wa-line-strong); box-sizing: border-box;
  }
  .md-row.on .md-box { border-color: transparent; background: var(--c, var(--wa-accent)); }
  .md-box svg { width: 12px; height: 12px; fill: none; stroke: light-dark(#fff, #0d1014); stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
  .md-dot { flex: none; width: 9px; height: 9px; border-radius: 50%; background: var(--c, var(--wa-muted)); }
  .md-name { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .md-side { flex: none; margin-left: auto; font-size: 11.5px; color: var(--wa-muted); }
  .md-note { padding: 4px; font-size: 12px; line-height: 1.4; color: var(--wa-need); }
  .md-foot { margin-top: 6px; padding: 8px 4px 0; border-top: 1px solid var(--wa-line); font-size: 11.5px; line-height: 1.4; color: var(--wa-muted); }
`;export{p as a,v as b,h as c,b as d,$ as e,k as f,y as g};
