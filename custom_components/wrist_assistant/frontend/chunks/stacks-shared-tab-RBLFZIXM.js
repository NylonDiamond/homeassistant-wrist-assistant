import{a as N,b as I}from"./stacks-chunk-XWNXKDSY.js";import{c as E,j as T}from"./stacks-chunk-ETSPV3UV.js";import{q as S,r as L,s as z}from"./stacks-chunk-CI7DSJYT.js";import{c as b,g as _}from"./stacks-chunk-ORAG5D72.js";import"./stacks-chunk-OGCAOWQ6.js";import{Wa as F}from"./stacks-chunk-7VRLPJRY.js";import"./stacks-chunk-5ROMEYUT.js";import"./stacks-chunk-X35GUN2V.js";import"./stacks-chunk-XEWDFLBY.js";import"./stacks-chunk-BWVA56JR.js";import"./stacks-chunk-TXYIHL73.js";import{a as O,b as x,c as v}from"./stacks-chunk-UK2AYF3U.js";import"./stacks-chunk-NJSQRQLT.js";import{Kg as A,Ng as C,kh as m}from"./stacks-chunk-2VTTBTFQ.js";import{Da as H}from"./stacks-chunk-GFPXFCFC.js";import{b as k,f as i,i as u,l as R}from"./stacks-chunk-LCNNL3CX.js";import{a as h}from"./stacks-chunk-DQGJDYAS.js";function D(e){return e<1e3?`${e} bytes`:`${Number((e/1e3).toFixed(1))} KB`}function M(e,l,t=`${l}s`){return`${e} ${e===1?l:t}`}function w(e){return typeof e=="object"&&e!==null&&!Array.isArray(e)}var K=8;function U(e,l){let t=e!==void 0&&!w(e.document)&&w(e.public);if(e===void 0||e.revision<=0)return{words:"No actions yet",rows:[],more:0,canEdit:!t};let a=w(e.document)?e.document:void 0,o=a??(w(e.public)?e.public:void 0),n=Array.isArray(o?.actions)?o.actions.filter(w):[],p=n.slice(0,K).map(r=>{let g=typeof r.name=="string"&&r.name.trim()!==""?r.name.trim():"Unnamed action";if(a===void 0)return{name:g};let c=typeof r.url=="string"?r.url.trim().replace(/^https?:\/\//i,""):"";return{name:g,method:(typeof r.method=="string"?r.method:"POST").trim().toUpperCase(),url:c}}),f=[M(n.length,"action")],s;if(a!==void 0){f.push(`${D(T(a))} of ${Math.round(E/1e3)} KB`);let r=Y(l).filter(g=>(e.delivered?.[g.owner_watch_id]??0)<e.revision).length;s=r===0?{synced:!0,text:"Synced"}:{synced:!1,text:`${r} waiting`}}return{words:f.join(" \xB7 "),sync:s,rows:p,more:n.length-p.length,canEdit:a!==void 0}}function Y(e){return H(e).filter(l=>{if(l.polling===!0)return!0;let t=I(typeof l.last_seen_seconds=="number"?l.last_seen_seconds:void 0);return t===void 0||t<N})}var q=3;function P(e){if(e===void 0||e.length===0)return{words:"No cameras in Home Assistant yet",thumbs:[]};let l=e.filter(a=>a.viewport!==null),t=l.slice(0,q).map(a=>({entityId:a.entity_id,name:a.name}));return{words:`${l.length} of ${M(e.length,"camera")} framed \xB7 how each picture is cut in alerts`,thumbs:t}}var y="Could not read this just now. Open it to try again.",j={"http-actions":{icon:"sliders",hue:"var(--wa-hue-green)"},cameras:{icon:"image",hue:"var(--wa-hue-pink)"}},B={icon:"layers",hue:"var(--wa-hue-blue)"},$=!0,d=class extends R{constructor(){super(...arguments);this.owners=[];this.http={state:"loading"};this.cameras={state:"loading"};this.httpOpen=$}willUpdate(){let t=this.hass?.connection;t===void 0||t===this.readFor||(this.readFor=t,this.readAll(this.hass))}readAll(t){this.http={state:"loading"},this.cameras={state:"loading"},A(t).then(a=>{this.http={state:"ready",value:a}},()=>{this.http={state:"failed"}}),C(t).then(a=>{this.cameras={state:"ready",value:a.cameras}},()=>{this.cameras={state:"failed"}})}link(t,a,o,n){return i`<a class=${a} href=${this.hrefOf?.(t.path)??t.path} title=${n??u}
      @click=${p=>{this.onOpen===void 0||!F(p)||(p.preventDefault(),this.onOpen(t.path))}}>${o}</a>`}titles(t,a){return i`<span class="sh-t">
      <b>${t.label}${t.beta===void 0?u:i`<span class="sh-beta">${t.beta==="alpha"?"ALPHA":"BETA"}</span>`}</b>
      <small>${a}</small>
    </span>`}renderHttp(t){let a=this.http,o=j[t.id]??B,n=a.state==="ready"?U(a.value,this.owners):void 0,p=this.httpOpen,f=()=>{$=!p,this.httpOpen=$},s=n?.sync,r=c=>this.link(t,"sh-act",i`
      <code>${c.method??u}</code>
      <b>${c.name}</b>
      <span class="sh-url">${c.url===void 0?u:c.url===""?"No URL yet":c.url}</span>
      <span class="sh-go" aria-hidden="true">${m("right")}</span>`),g=n?.canEdit??!0;return i`<section class=${p?"ff open":"ff"} data-row=${t.id} style=${`--h:${o.hue}`} aria-label=${t.label}>
      <button type="button" class="ff-h" aria-expanded=${p?"true":"false"} @click=${f}>
        ${b(o.icon)}
        ${this.titles(t,n?.words??(a.state==="failed"?y:"Reading\u2026"))}
        <span class="sh-r">${s===void 0?u:i`<span class=${s.synced?"sh-sync ok":"sh-sync wait"}>${s.synced?m("check"):i`<i aria-hidden="true"></i>`}${s.text}</span>`}</span>
        <span class="ff-ch" aria-hidden="true">${m("right")}</span>
      </button>
      <div class="ff-b sh-b" ?hidden=${!p}>
        ${n===void 0||n.rows.length===0?i`<p class="sh-quiet">${n!==void 0?"No actions yet.":a.state==="failed"?y:"Reading\u2026"}</p>`:i`<div class="sh-acts" role="list">${n.rows.map(c=>i`<div role="listitem">${r(c)}</div>`)}</div>`}
        ${n===void 0||n.more<=0?u:this.link(t,"sh-more",i`${n.more} more${m("right")}`,`All ${n.rows.length+n.more} actions, in ${t.label}`)}
        <div class="sh-foot">
          ${g?this.link(t,"sh-btn",i`${m("plus")}<span>New action</span>`,`Opens ${t.label}, where Add makes one`):this.link(t,"sh-btn",i`<span>Open ${t.label}</span>${m("right")}`)}
        </div>
      </div>
    </section>`}renderCameras(t){let a=this.cameras,o=j[t.id]??B,n=a.state==="ready"?P(a.value):void 0,p=s=>{let r=this.hass?.states?.[s]?.attributes?.entity_picture;return typeof r=="string"?r:void 0},f=(n?.thumbs??[]).map(s=>({...s,url:p(s.entityId)})).filter(s=>s.url!==void 0);return i`<section class="ff" data-row=${t.id} style=${`--h:${o.hue}`} aria-label=${t.label}>
      ${this.link(t,"ff-h sh-link",i`
        ${b(o.icon)}
        ${this.titles(t,n?.words??(a.state==="failed"?y:"Reading\u2026"))}
        <span class="sh-r">${f.length===0?u:i`<span class="sh-thumbs">${f.map(s=>i`<img src=${s.url} alt="" title=${s.name} loading="lazy" />`)}</span>`}</span>
        <span class="ff-ch" aria-hidden="true">${m("right")}</span>`,`Open ${t.label}`)}
    </section>`}render(){let t=z(),a=o=>o.id==="http-actions"?this.renderHttp(o):this.renderCameras(o);return i`<div class="sh-page">
      <h1>${S}</h1>
      <p class="sh-lead">${L()}</p>
      <div class="ff-wrap sh-list"><div class="ff-list">${t.map(a)}</div></div>
    </div>`}};d.styles=[_,k`
    :host { display: block; flex: 1 1 auto; min-height: 0; overflow: auto; background: var(--wa-bg); color: var(--wa-ink); }
    /* One centered column, 790 px of it at most. */
    .sh-page { box-sizing: border-box; max-width: 870px; margin: 0 auto; padding: clamp(20px, 4vh, 40px) clamp(16px, 4vw, 40px) 40px; }
    h1 { margin: 0; font-family: var(--wa-head-font, inherit); font-size: 30px; font-weight: var(--wa-head-weight, 500); letter-spacing: -.012em; }
    .sh-lead { margin: 6px 0 0; font-size: 13.5px; color: var(--wa-label, var(--wa-muted)); }
    .sh-list { margin-top: 22px; }

    /* A row: the kit's head, with a name and a line under it. */
    .ff-list .ff-h { min-height: 62px; }
    a.ff-h {
      display: flex; align-items: center; gap: 13px; width: 100%; box-sizing: border-box; padding: 10px 16px 10px 14px;
      color: var(--wa-ink); text-decoration: none; font: inherit;
    }
    a.ff-h:hover { background: color-mix(in srgb, var(--h) 7%, transparent); }
    a.ff-h:focus-visible { outline: none; box-shadow: inset var(--wa-ring); }
    .sh-t { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
    .sh-t b { display: flex; align-items: center; gap: 8px; font: 580 14.5px/1.2 var(--wa-font); letter-spacing: -.012em; }
    .sh-t small { font-size: 12.5px; color: var(--sub, var(--wa-muted)); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .sh-beta { flex: none; padding: 1px 6px; border: 1px solid var(--wa-line-strong); border-radius: 999px; font-size: 9.5px; font-weight: 600; letter-spacing: .1em; color: var(--wa-muted); }
    .sh-r { flex: none; display: flex; align-items: center; gap: 8px; color: var(--sub, var(--wa-muted)); font-size: 12.5px; white-space: nowrap; }
    .sh-sync { display: inline-flex; align-items: center; gap: 6px; }
    .sh-sync svg { width: 14px; height: 14px; }
    .sh-sync.ok svg { color: var(--wa-green); }
    .sh-sync.wait > i { width: 7px; height: 7px; border-radius: 50%; background: var(--wa-amber); }
    .sh-thumbs { display: flex; gap: 4px; }
    .sh-thumbs img { display: block; width: 46px; height: 34px; object-fit: cover; border-radius: 6px; background: var(--wa-panel); box-shadow: inset 0 0 0 1px var(--edge, var(--wa-line)); }

    /* HTTP actions, open: its actions as rows on the section's tint. */
    .sh-b { padding: 4px 16px 16px 59px; }
    .sh-acts { display: flex; flex-direction: column; }
    .sh-acts > div + div { border-top: 1px solid color-mix(in srgb, var(--h) 12%, var(--edge, var(--wa-line))); }
    a.sh-act {
      display: grid; grid-template-columns: 54px minmax(0, 150px) minmax(0, 1fr) auto; align-items: center; gap: 12px;
      min-height: 40px; padding: 0 6px; border-radius: 8px; color: var(--wa-ink); text-decoration: none;
    }
    a.sh-act:hover { background: color-mix(in srgb, var(--h) 8%, transparent); }
    a.sh-act:focus-visible, a.sh-more:focus-visible, a.sh-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    a.sh-act code { font: 650 10.5px ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: .04em; color: var(--sub, var(--wa-muted)); }
    a.sh-act b { font-size: 13.5px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .sh-url { min-width: 0; font-size: 12.5px; color: var(--sub, var(--wa-muted)); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .sh-go { display: inline-flex; color: var(--wa-faint, var(--wa-muted)); }
    .sh-go svg { width: 14px; height: 14px; }
    a.sh-more {
      display: inline-flex; align-items: center; gap: 4px; margin: 4px 0 0 6px; border-radius: 6px;
      font-size: 12.5px; color: var(--sub, var(--wa-muted)); text-decoration: none;
    }
    a.sh-more:hover { color: var(--wa-ink); }
    a.sh-more svg { width: 13px; height: 13px; }
    .sh-quiet { margin: 4px 6px 0; font-size: 12.5px; color: var(--sub, var(--wa-muted)); }
    .sh-foot { margin-top: 12px; }
    a.sh-btn {
      display: inline-flex; align-items: center; gap: 7px; height: 34px; box-sizing: border-box; padding: 0 14px 0 12px;
      border-radius: 10px; border: 1px solid var(--wa-line-strong); background: var(--sheet, var(--wa-card));
      color: var(--wa-ink); font-size: 13px; font-weight: 600; text-decoration: none; white-space: nowrap;
    }
    a.sh-btn:hover { background: var(--wa-hover); }
    a.sh-btn svg { width: 14px; height: 14px; }
    @keyframes ts-reveal { from { opacity: 0; transform: translateY(-5px); } }

    @media (max-width: 560px) {
      .sh-b { padding-left: 14px; }
      a.sh-act { grid-template-columns: 44px minmax(0, 1fr) auto; }
      .sh-url { display: none; }
      .sh-thumbs img:nth-child(n + 2) { display: none; }
    }
  `],h([x({attribute:!1})],d.prototype,"hass",2),h([x({attribute:!1})],d.prototype,"owners",2),h([x({attribute:!1})],d.prototype,"hrefOf",2),h([x({attribute:!1})],d.prototype,"onOpen",2),h([v()],d.prototype,"http",2),h([v()],d.prototype,"cameras",2),h([v()],d.prototype,"httpOpen",2),d=h([O("wa-shared-tab")],d);export{d as WaSharedTab};
