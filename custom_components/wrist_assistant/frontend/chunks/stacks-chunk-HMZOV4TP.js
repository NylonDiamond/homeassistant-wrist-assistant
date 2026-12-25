import{p as $}from"./stacks-chunk-SB5T7KWC.js";import{Xa as z}from"./stacks-chunk-O5HGGI3Q.js";import{Fa as R}from"./stacks-chunk-KCGFLK22.js";import{b as A}from"./stacks-chunk-BBBYKQF4.js";import{a as P}from"./stacks-chunk-HG7G4FWA.js";import{Lh as d,Yf as f,Zf as L}from"./stacks-chunk-KE44YIOZ.js";import{X as v,Y as p,ha as y,ra as S,sa as O}from"./stacks-chunk-5TO7LD3W.js";import{c as I,g as D,j as E,k as U,l as C,m as _}from"./stacks-chunk-NVJUZTQC.js";import{Sa as T,l}from"./stacks-chunk-DNNPUVBD.js";import{b as N,f as s,g as x,i as c}from"./stacks-chunk-GHN5HH5K.js";var V="Each device uses one Anywhere menu and one Entity quick menu.";function pe(e){return`${e} ${e===1?"menu":"menus"} in your home. ${V}`}var ue="Click a menu to edit it. Press the dots on a card to pick its devices: a device ticked uses this menu from now on, and unticked it goes back to the standard menu. New menu starts on no device yet.",de="Click a menu to edit it. Press the dots on a card to pick its devices: a device ticked uses this menu from now on, and unticked it goes back to the standard menu. New menu goes on this device.",we="Click a menu to edit it. Tick a box and that device uses this menu from now on; untick it and it goes back to the standard menu. Press Focus on a device to see its menus first.",he="Each device uses one of each kind. Untick one to go back to the standard menu.";function be(e){return`Pick which menu this ${I(e.kind,e.platform)} uses. Click a menu to edit it.`}var me={anywhere:"Anywhere menus",entity:"Entity quick menus"},ge=G(void 0);function G(e,n){return`${T(e,n)} Its menus can change after that.`}function xe(e){return`${e}'s menus have unsaved edits. Save or discard them first.`}function fe(e){return z({uiState:new Map,document:O(e),switcherPages:[]},e.unit)}function F(e,n,t){return $(e.name,n)?!0:t.some(i=>e.owners.some(a=>v(a,i.ownerId))&&$(i.name,n)&&n.trim()!=="")}function ve(e,n="",t=[]){return y(e).filter(i=>F(i,n,t))}function ye(e){return f.map(n=>({unit:n,menus:e.filter(t=>t.unit===n)}))}function $e(e,n){let t=n.filter(i=>e.owners.some(a=>v(a,i.ownerId)));return t.find(i=>i.kind==="watch")??t[0]}function ke(e,n,t,i){return f.flatMap(a=>S(e,n,a)).filter(a=>F(a,t,i))}function Me(e,n){let t=n==="entity"?"New quick menu":"New menu",i=new Set((e===void 0?[]:y(e)).map(a=>a.name.trim().toLowerCase()));if(!i.has(t.toLowerCase()))return t;for(let a=2;;a++)if(!i.has(`${t} ${a}`.toLowerCase()))return`${t} ${a}`}function Ne(e){let n=e.length===1;return`${D(e)} ${n?"uses":"use"} it. To delete it, pick another menu for ${n?"that device":"each of them"} first.`}function Te(e){return`Made ${e}, on no device yet. Pick a device for it any time.`}function Le(){return`To make a menu, press Focus on your watch or ${l("iPhone","phone")} first. Only a Home Assistant administrator can make one with no device picked.`}function Pe(e){return e?"Use New menu to make one.":`Press Focus on your watch or ${l("iPhone","phone")}, then use New menu to make its first one.`}function Ie(e){return`${e} already has both menus. Edit them instead.`}function De(e,n=A()){return Object.fromEntries(L[e].flatMap(t=>Object.hasOwn(n,t)?[[t,structuredClone(n[t])]]:[]))}function Ee(e,n,t=!1,i){if(e.length===0)return`No watch or ${l("iPhone","phone")} has connected yet. Pair one on the Devices tab.`;if(n.trim()!=="")return"No menu or device has that name.";let a=typeof t=="boolean"?t:t.size>0,r=typeof t!="boolean"&&C(e,t),u=typeof t=="boolean"?void 0:_(e,t);return a?`None yet. ${U("menus",r,u)}`:i===void 0?"None yet.":`None yet. ${i}`}function Ue(e,n,t){return n.trim()!==""?`No menu ${e.name} uses has that name.`:t?E("menus",e.name,e.appVersion,e.phoneMoves):`${e.name} uses no menu yet.`}function Ce(e,n){return`Duplicate ${e} for ${n}. The other devices keep this one.`}function _e(e,n){return`${n} uses its own copy now, "${e}". Edits to it change only ${n}.`}var X="dialog.lib-new";function k(e){return e==="menus"?"New menu":e==="status_pages"?"New status page":"New page"}function K(e){return e==="menus"?"menu":e==="status_pages"?"status page":"page"}function Y(e,n){return e==="menus"?"Name it, pick its kind.":n.length>1?"Name it, pick where to preview it.":"Name it."}function J(e,n){let t=n.name.trim();if(t==="")return"Type a name to start.";if(e==="menus"){let a=n.unit??"anywhere";return n.onDevice!==void 0?`${t}, an ${p[a]} on ${n.onDevice}.`:`${t}, an ${p[a]} on no device yet. Tick a device any time.`}let i=e==="pages"&&n.mapPage===!0?"map page":K(e);return`${t}, a ${i} on no device yet. Tick a device any time.`}function W(e,n){return e?n?.refusal??"On the iPhone the whole page is your home's live map. The watch shows it as one tile.":"Tiles you place yourself."}function j(e){return s`<span class="lib-new-art lib-new-device">${d(e?"home":"grid")}</span>`}function Q(e){return e==="entity"?"Opens on an entity. Its actions in a ring.":"Opens on any screen. Your shortcuts for the whole watch."}function Z(e){return e==="iphone"?l("Drawn on an iPhone's screen first.","Drawn on a phone's screen first."):"Drawn on a watch face first."}function ee(e){let n=e==="entity"?6:8,t=Array.from({length:n},(i,a)=>{let r=a/n*Math.PI*2-Math.PI/2;return x`<circle cx=${(16+Math.cos(r)*10).toFixed(2)} cy=${(16+Math.sin(r)*10).toFixed(2)} r="2.4" />`});return s`<svg class="lib-new-art" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
    <circle cx="16" cy="16" r="14.5" fill="none" stroke="var(--wa-shape-outline, currentColor)" stroke-width="1" opacity=".45" />
    ${t}${e==="entity"?x`<circle cx="16" cy="16" r="3" />`:c}
  </svg>`}function ne(e){return e?s`<span class="pick-tick" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg></span>`:s`<span class="pick-tick off" aria-hidden="true"></span>`}function w(e,n,t,i,a,r){return s`<button type="button" class="shape-card lib-new-card ${e?"on":""}" role="radio" aria-checked=${e?"true":"false"}
    title=${t} ?disabled=${r} @click=${a}>
    <span class="shape-arts">${i}</span>
    <span class="shape-card-name">${n}</span>
    <span class="shape-card-note">${t}</span>
    ${ne(e)}
  </button>`}function h(e,n,t){return s`<div class="new-step-head">
    <span class="new-step-num" aria-hidden="true">${e}</span>
    <span class="new-step-title">${n}</span>
    <span class="new-step-hint">${t}</span>
  </div>`}function Ke(e,n,t,i,a){let r=n.name.trim()!=="",u=K(e),b=r?"":"waiting",m=e==="menus",g=e==="pages"&&a!==void 0,H=m||t.length>1,M=g&&n.mapPage===!0&&a.refusal===void 0,q=g?s`<section class="new-step step-shapes step-kind ${b}" aria-disabled=${r?"false":"true"}>
          ${h(2,"Which kind",r?"A page of tiles, or your home's map over the whole page.":"Waits for a name.")}
          <div class="shape-cards" role="radiogroup" aria-label="Kind of page">
            ${w(!M,"Page",W(!1),j(!1),()=>i.onMapPage?.(!1),n.busy)}
            ${w(M,s`Map page${R("ALPHA")}`,W(!0,a),j(!0),()=>i.onMapPage?.(!0),n.busy||a.refusal!==void 0)}
          </div>
        </section>`:c;return s`<dialog class="new-dialog lib-new" aria-label=${k(e)} @close=${()=>i.onClose()}
    @cancel=${o=>{o.preventDefault(),n.busy||i.onClose()}}>
    <form class="lib-new-form" @submit=${o=>{o.preventDefault(),r&&!n.busy&&i.onMake()}}>
      <div class="new-head">
        <h2>${k(e)}</h2>
        <span class="new-head-note">${Y(e,t)}</span>
        <span class="spacer"></span>
        <button type="button" class="icon lib-new-x" title="Cancel" aria-label="Cancel" ?disabled=${n.busy} @click=${()=>i.onClose()}>${d("close")}</button>
      </div>
      <div class="new-body">
        <section class="new-step step-name">
          ${h(1,"Name it",m?"The name the Menus tab and the editor show.":`The name the ${u}'s card and the ${e==="status_pages"?"watch":"device"} show.`)}
          <input type="text" class="new-name" .value=${P(n.name)} maxlength="80" autofocus aria-label=${`${k(e)} name`}
            ?disabled=${n.busy} @input=${o=>i.onName(o.target.value)} />
        </section>
        ${q}
        ${H?m?s`<section class="new-step step-shapes ${b}" aria-disabled=${r?"false":"true"}>
          ${h(2,"Which kind",r?"A device uses one of each. It starts as the app's own menu of that kind.":"Waits for a name.")}
          <div class="shape-cards" role="radiogroup" aria-label="Kind of menu">
            ${["anywhere","entity"].map(o=>w((n.unit??"anywhere")===o,p[o],Q(o),ee(o),()=>i.onUnit?.(o),n.busy||n.usedUnits?.includes(o)===!0))}
          </div>
        </section>`:s`<section class="new-step step-shapes ${b}" aria-disabled=${r?"false":"true"}>
          ${h(g?3:2,"Preview on",r?"Only the picture the editor opens with. Nothing is put on a device; the ticks do that.":"Waits for a name.")}
          <div class="shape-cards" role="radiogroup" aria-label="Preview on">
            ${t.map(o=>w((n.preview??t[0])===o,o==="iphone"?l("iPhone","Phone"):"Watch",Z(o),s`<span class="lib-new-art lib-new-device">${d(o==="iphone"?"phone":"watch")}</span>`,()=>i.onPreview?.(o),n.busy))}
          </div>
        </section>`:c}
        ${n.note===void 0?c:s`<p class="lt-line ${n.note.kind}" role="status">${n.note.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count">${J(e,n)}</span>
        <button type="button" class="lib-new-btn" ?disabled=${n.busy} @click=${()=>i.onClose()}>Cancel</button>
        <button type="submit" class="lib-new-btn primary" ?disabled=${!r||n.busy} title=${r?`Make the ${u}`:"Type a name to start."}>${n.busy?"Making\u2026":"Create"}</button>
      </div>
    </form>
  </dialog>`}function He(e){let n=e?.querySelector?.(X);n&&(!n.open&&typeof n.showModal=="function"&&n.showModal(),n.querySelector("input.new-name")?.select())}var qe=N`
  dialog.lib-new {
    width: min(560px, calc(100vw - 32px)); padding: 0;
    border: 1px solid var(--wa-line); border-radius: 14px;
    background: var(--wa-card); color: var(--wa-ink);
    box-shadow: 0 12px 40px rgba(0,0,0,.4);
  }
  dialog.lib-new::backdrop { background: rgba(0,0,0,.45); }
  dialog.lib-new[open] { display: flex; flex-direction: column; max-height: calc(100dvh - 32px); }
  .lib-new-form { display: flex; flex-direction: column; min-height: 0; }
  .lib-new .new-head { display: flex; align-items: center; gap: 8px; padding: 12px 12px 12px 18px; border-bottom: 1px solid var(--wa-line); flex: none; }
  .lib-new .new-head h2 { margin: 0; font-size: 15px; font-weight: 500; }
  .lib-new .new-head .spacer { flex: 1; }
  .lib-new .new-head-note { font-size: 11.5px; color: var(--wa-muted); }
  .lib-new-x {
    display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 7px;
    border: 1px solid transparent; background: transparent; color: var(--wa-muted); cursor: pointer;
  }
  .lib-new-x:hover:not(:disabled) { background: var(--wa-hover); color: var(--wa-ink); }
  .lib-new-x:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .lib-new-x svg { width: 14px; height: 14px; }
  .lib-new .new-body { padding: 14px 18px; display: flex; flex-direction: column; gap: 10px; flex: 1 1 auto; min-height: 0; overflow-y: auto; }
  .lib-new .new-step {
    display: flex; flex-direction: column; gap: 9px; padding: 12px 14px;
    border-radius: var(--wa-r-md, 10px); border: 1px solid var(--wa-line);
    transition: opacity .14s ease-out;
  }
  .lib-new .new-step.step-name {
    background: color-mix(in srgb, var(--wa-accent) 12%, var(--wa-card));
    border-color: color-mix(in srgb, var(--wa-accent) 32%, var(--wa-line));
  }
  .lib-new .new-step.step-shapes {
    background: color-mix(in srgb, var(--success-color, #3dd68c) 12%, var(--wa-card));
    border-color: color-mix(in srgb, var(--success-color, #3dd68c) 32%, var(--wa-line));
  }
  .lib-new .new-step.waiting { opacity: .45; pointer-events: none; }
  .lib-new .new-step-head { display: flex; align-items: baseline; gap: 9px; flex-wrap: wrap; }
  .lib-new .new-step-num {
    flex: none; width: 21px; height: 21px; align-self: center; border-radius: 50%;
    display: inline-flex; align-items: center; justify-content: center;
    font-size: 11.5px; font-weight: 700; color: var(--wa-accent-ink); background: var(--wa-accent);
  }
  .lib-new .step-shapes .new-step-num { background: var(--success-color, #3dd68c); }
  .lib-new .new-step-title { font-size: 13px; font-weight: 700; color: var(--wa-ink); }
  .lib-new .new-step-hint { font-size: 11.5px; line-height: 1.35; color: var(--wa-muted); }
  .lib-new input.new-name {
    width: 100%; box-sizing: border-box; height: 32px; padding: 0 10px; border-radius: 9px; border: 1px solid var(--wa-line-strong);
    font: inherit; font-size: 14px; color: var(--wa-ink); background: var(--wa-input, var(--wa-field));
  }
  .lib-new input.new-name:focus-visible { outline: none; border-color: var(--wa-accent); box-shadow: var(--wa-ring); }
  .lib-new .shape-cards { display: flex; flex-wrap: wrap; gap: 8px; }
  .lib-new .shape-card {
    position: relative; display: flex; flex-direction: column; align-items: center; gap: 4px; cursor: pointer;
    width: 150px; box-sizing: border-box; text-align: center;
    font: inherit; font-size: 11.5px; padding: 22px 8px 8px; color: var(--wa-muted);
    border: 1px solid var(--wa-line); border-radius: 12px; background: var(--wa-raised, var(--wa-card));
    transition: border-color .12s ease-out, background-color .12s ease-out, color .12s ease-out;
  }
  .lib-new .shape-card:hover:not(:disabled) { border-color: var(--wa-line-strong); color: var(--wa-ink); }
  .lib-new .shape-card:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .lib-new .shape-card.on { border-color: var(--wa-accent); background: var(--wa-sel-bg); box-shadow: 0 0 0 2px var(--wa-sel-ring); color: var(--wa-ink); }
  .lib-new .shape-card:disabled { cursor: default; }
  .lib-new .shape-arts { height: 40px; display: flex; align-items: center; justify-content: center; --wa-shape-outline: var(--wa-muted); }
  .lib-new .shape-card.on .shape-arts { color: var(--wa-accent); }
  .lib-new .lib-new-art { width: 36px; height: 36px; display: block; }
  .lib-new .lib-new-device svg { width: 30px; height: 30px; }
  .lib-new .shape-card-name { font-weight: 600; font-size: 12px; }
  .lib-new .shape-card-note { font-size: 10.5px; font-weight: 500; line-height: 1.3; opacity: .85; }
  .lib-new .pick-tick {
    position: absolute; top: 4px; right: 4px; width: 15px; height: 15px; box-sizing: border-box;
    display: flex; align-items: center; justify-content: center; border-radius: 50%;
    background: var(--wa-accent); color: var(--wa-accent-ink);
  }
  .lib-new .pick-tick svg { width: 10px; height: 10px; }
  .lib-new .pick-tick.off { background: transparent; border: 1px solid var(--wa-line-strong); }
  .lib-new .new-foot { display: flex; align-items: center; justify-content: flex-end; gap: 8px; padding: 12px 18px 14px; border-top: 1px solid var(--wa-line); flex: none; }
  .lib-new .new-count { flex: 1; font-size: 12.5px; color: var(--wa-muted); }
  .lib-new-btn {
    display: inline-flex; align-items: center; gap: 5px; height: 28px; padding: 0 10px; border-radius: 999px;
    border: 1px solid var(--wa-line-strong); background: var(--wa-panel, var(--wa-card)); color: var(--wa-ink);
    font: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer;
  }
  .lib-new-btn:hover:not(:disabled) { background: var(--wa-hover); }
  .lib-new-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .lib-new-btn:disabled { opacity: .45; cursor: default; }
  .lib-new-btn.primary { background: var(--wa-primary-bg); color: var(--wa-primary-ink); border-color: transparent; }
  @media (max-width: 640px) {
    .lib-new .new-head { flex-wrap: wrap; row-gap: 2px; padding: 10px 10px 10px 14px; }
    .lib-new .new-head h2 { flex: 1 1 0; min-width: 0; }
    .lib-new .new-head-note { order: 3; flex: 1 1 100%; }
    .lib-new .new-head .spacer { display: none; }
    .lib-new .new-body { padding: 12px; }
  }
`;export{pe as a,ue as b,de as c,we as d,he as e,be as f,me as g,G as h,xe as i,fe as j,F as k,ve as l,ye as m,$e as n,ke as o,Me as p,Ne as q,Te as r,Le as s,Pe as t,Ie as u,De as v,Ee as w,Ue as x,Ce as y,_e as z,Ke as A,He as B,qe as C};
