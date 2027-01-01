import{a as Oe,d as fe,e as Vt,eb as Re,f as Bt,g as Gt,h as Le,i as Ee,j as Yt,k as Qt,l as Jt,m as Xt,n as Zt,o as en,p as tn,q as ge,r as nn,s as sn,t as on,u as an,v as rn}from"./stacks-chunk-IVUY2EUW.js";import{a as ln,c as cn,d as F,h as pn,j as un,k as Ae}from"./stacks-chunk-OWK6NHRN.js";import{p as dn}from"./stacks-chunk-TUJV7LRV.js";import{B as he,T as Ft,U as zt,V as _t,p as Ht,q as Ut,x as Ie,y as ue,z as jt}from"./stacks-chunk-XTQEYM6D.js";import{o as qe}from"./stacks-chunk-7WXYN62W.js";import{v as mn}from"./stacks-chunk-FFJMS6CZ.js";import{o as We,r as hn}from"./stacks-chunk-GCCHZPH2.js";import{e as Ce,g as De}from"./stacks-chunk-SZ6NZXIM.js";import{Ja as Rt,Na as At,Wa as Wt,a as pe,i as Et}from"./stacks-chunk-E36X4BQM.js";import{Ei as Kt,fi as Nt}from"./stacks-chunk-4IJKNWBO.js";import{Ea as fn,Za as gn}from"./stacks-chunk-7QWGZ7KS.js";import{d as Ot,e as Lt,p as Me}from"./stacks-chunk-NHICK6DS.js";import{$ as N,A as Pe,C as Se,D as le,K as $t,L as Pt,M as St,N as Tt,R as Mt,S as Ct,T as Dt,aa as Te,b as ke,ba as qt,ca as ce,h as wt,ia as It,j as xt,l as kt,n as Y,t as $e,y as Q,z as R}from"./stacks-chunk-5OQ5VWUY.js";import{k as ft}from"./stacks-chunk-UZX4S4OO.js";import{Gb as mt,Ob as vt}from"./stacks-chunk-HD53WGKN.js";import{a as C,b as z,c as V,l as gt}from"./stacks-chunk-WVFFPHHO.js";import{g as w}from"./stacks-chunk-EEGWIMY5.js";import{hg as re,mg as pt,ng as ut,wg as U,xg as ht}from"./stacks-chunk-BBBTHWXK.js";import{Ca as bt,Ka as de,d as B,g as yt,ka as m,oa as G,va as j,xa as xe}from"./stacks-chunk-T22MHD6C.js";import{$c as we,Qc as rt,_c as dt,ad as lt,bd as ct,m as ze}from"./stacks-chunk-RUVITHB3.js";import{b as q,f as l,i as h,l as Fe}from"./stacks-chunk-HLU4S7DW.js";import{Rd as at,c as nt,d as it,x as st,xd as ot}from"./stacks-chunk-7W3HTWVM.js";import{F as _,G as Qe,H as Je,I as W,J as Xe,R as se,S as oe,T as Ze,b as _e,g as Ve,ia as et,j as Be,na as tt,o as Ge,p as Ye,q as ie,sa as ae}from"./stacks-chunk-347HX2DE.js";import{a as P}from"./stacks-chunk-U7P7X4RS.js";var yn=3;function vn(o,e){return j(o,e)!=="ipad"&&!_(o.item.dynamicConfig)}function bn(o,e,t){let n=G(o,"pages",e);if(n===void 0||!vn(n,t))return[];let i=j(n,t);return o.pages.filter(s=>!m(s.id,e)&&j(s,t)===i&&vn(s,t))}function wn(o,e={}){let t=36/o.length,n=v=>o.some(b=>m(Xe(b)??"",v)),i=[],s=[],a=[],r={id:"",items:[]};o.forEach((v,b)=>{let $=Gt(v,"ipad",e);i.push(...$.leftOut);let S=[];for(let T of $.tiles){let g=Vn(T,n)?"joined":vt(r,se(T))!==void 0?"twice":void 0;g!==void 0?i.push({name:Bt(T,e),why:g}):(r={...r,items:[...W(r),T]},S.push(at(T,n)))}let y=_n(qe({...v,items:Vt(S,v,"iphone")}),a);a.push(...Ne(y));let M=zn(y,o[0].dress),O=b*t;s.push({...Bn(v),gridCol:O,gridRow:0,colSpan:t,rowSpan:1});for(let[T,g]of Fn(W(M))){let[L,E]=[g.col,g.col+g.colSpan].map(Hn=>Math.floor(Hn*t/12+.5));s.push({...st(T),gridCol:O+L,colSpan:E-L,gridRow:g.row+1,rowSpan:g.rowSpan})}}),s.sort((v,b)=>Number(v.gridRow)-Number(b.gridRow)||Number(v.gridCol)-Number(b.gridCol));let{mapPage:d,slideRightAway:p,watchFitToScreen:c,...f}=qe({...o[0],items:[]}),u=e.name?.trim();return{page:Ge({...f,...u?{name:u}:{},groups:a,items:s,..._e},"ipad"),leftOut:i}}var xn=o=>oe(se(o))==="divider"||ot(o)?.id==="head";function Fn(o){let e=o.map(t=>[t,{...tt(t)}]);for(let[t,n]of e){let i=n.row+n.rowSpan,s=e.map(([,a])=>a).filter(a=>a!==n);if(!(n.rowSpan===1||!xn(t)||s.some(a=>a.row<i&&a.row+a.rowSpan>n.row))){for(let a of s)a.row>=i&&(a.row-=n.rowSpan-1);n.rowSpan=1}}return e}function zn(o,e){if(o.dress===e)return o;let t=n=>"dress"in n||xn(n)?n:{...n,dress:o.dress||"none"};return{...o,items:W(o).map(t)}}var Ne=o=>Array.isArray(o.groups)?o.groups:[];function _n(o,e){let t=a=>_(a)&&typeof a.id=="string"?a.id:void 0,n=e.map(t),i=Ne(o).map(t).filter(a=>a!==void 0&&n.some(r=>r!==void 0&&m(r,a))).map(a=>[a,nt().toUpperCase()]);if(i.length===0)return o;let s=a=>typeof a=="string"?i.find(([r])=>m(r,a))?.[1]:void 0;return{...o,groups:Ne(o).map(a=>s(t(a))===void 0?a:{...a,id:s(t(a))}),items:W(o).map(a=>s(a.groupId)===void 0?a:{...a,groupId:s(a.groupId)})}}function Vn(o,e){let t=se(o),n=oe(t)==="page"||oe(t)==="show_page"?Ze(t):void 0;return n!==void 0&&e(n)}function Bn(o){let e=typeof o.name=="string"&&o.name!==""?o.name:"Page";return{...mt({face:"head",device:"iphone",name:e}),live:{face:"head",set:{count:!1}}}}var Gn=210,Yn="dialog.lib-copy-kind",kn=o=>l`<p class="lt-line warn" role="status">${o}</p>`;function Qn(o,e,t,n,i){let s=n.flatMap(a=>a.off?[]:t?.pages.find(r=>m(r.id,a.itemId))?.owners??[]);return Re({...o,items:ge(o,e)},i.filter(a=>s.some(r=>m(r,a.ownerId))))}var $n=class{constructor(e,t){this.host=e;this.input=t;e.addController(this)}hostUpdated(){if(this.form===void 0)return;let t=this.host.renderRoot?.querySelector?.(Yn);t&&!t.open&&typeof t.showModal=="function"&&t.showModal()}hostDisconnected(){this.form=void 0}get open(){return this.form!==void 0}openPage(e,t=Oe(j(e,this.input().devices),this.input().devices)[0]){if(t===void 0)return;let n=this.input();this.form=Yt(e,t,Ee(t,n.devices,n.locked)),this.from=e,this.look(this.form,n),this.host.requestUpdate()}look(e,t){let n=this.from?.item;if(n===void 0)return;let i=(e.beside??[]).flatMap(r=>{let d=t.library===void 0?void 0:G(t.library,"pages",r)?.item;return d===void 0?[]:[d]}),s=this.options(t,e.kind),a=i.length===0?Le(n,e.kind,s):wn([n,...i],{...s,name:e.joinName??this.prefilledName(e,t)});this.seen={page:a.page,leftOut:fe(a.leftOut,e.kind,t.devices)}}prefilledName(e,t){let n=(e.beside??[]).map(i=>(t.library===void 0?void 0:G(t.library,"pages",i)?.name)??"");return Xt([e.name,...n])}setBeside(e,t){let n=Jt(e,t);this.look(n,this.input()),this.set(n)}openTiles(e,t,n,i=Oe(t,this.input().devices)[0]){n.length===0||i===void 0||(this.form={what:"tiles",page:e,tileIds:[...n],kind:i,busy:!1},this.seen=void 0,this.host.requestUpdate())}close(){this.form===void 0||this.form.busy||(this.form=void 0,this.seen=void 0,this.host.requestUpdate())}render(){let e=this.form;if(e===void 0)return h;let t=this.input(),n=e.what==="page"?`Copy ${e.name} to ${Ye(B(e.kind,t.devices))}`:`Copy ${this.tilesName(e,t)} to which ${B(e.kind,t.devices)} page?`;return l`<dialog class="new-dialog lib-new lib-copy-kind" aria-label=${n} @close=${()=>this.shut()}
      @cancel=${i=>{i.preventDefault(),this.close()}}>
      <div class="lib-new-form">
        <div class="new-head"><h2>${n}</h2><span class="spacer"></span>
          <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${e.busy} @click=${()=>this.close()}>${w("close")}</button></div>
        ${e.done!==void 0?this.renderDone(e.done,t):e.what==="page"?this.renderPage(e,t):this.renderTiles(e,t)}
      </div>
    </dialog>`}renderPage(e,t){let n=Ee(e.kind,t.devices,t.locked),i=B(e.kind,t.devices),s=en(e,n,t.admin),a=e.kind==="watch",r=e.kind==="ipad",d=t.library?.pages.some(c=>m(c.id,e.itemId)&&c.deviceKind==="ipad")===!0,p=this.seen===void 0?void 0:t.picture?.(this.seen.page,e.kind,a?132:r?Gn:112);return l`<div class="new-body ck-page ${r?"pad":""}">
        ${p===void 0?h:l`<div class="ck-pic ${a?"watch":""}">${p}</div>`}
        <div class="ck-words">
          ${r?this.renderBeside(e,t):h}
          ${e.beside===void 0?l`<p>You get a new ${i} page with the same tiles, arranged for the ${a?"small":d?"smaller":"bigger"} screen.</p>
              <p>After that they are two pages. A change to one never touches the other.</p>`:l`<p>You get a new ${i} page with ${e.beside.length>1?"the three pages":"both pages"} side by side, each under its name.</p>
              <label class="ck-name"><span>Name</span><input type="text" .value=${V(e.joinName??this.prefilledName(e,t))} maxlength="80" ?disabled=${e.busy}
                @input=${c=>this.set(Zt(e,c.target.value))} /></label>
              <p>After that it is a page of its own. A change to it never touches the others.</p>`}
          ${(this.seen?.leftOut??[]).map(c=>l`<p class="ck-left">${c}</p>`)}
          ${n.length===0?l`<p class="ck-left">Your home has no ${i} that can take it yet. The copy waits in your pages.</p>`:l`<div class="ck-devs" role="group" aria-label="Show it on">${Ce(n.map(c=>({ownerId:c.ownerId,name:c.name,kind:c.kind,color:t.colorOf?.(c.ownerId),on:e.owners.some(f=>m(f,c.ownerId)),title:`Show the copy on ${c.name}`,busy:e.busy}))).map(c=>De(c,(f,u)=>this.set(Qt(e,n,f,u))))}</div>`}
          ${this.pageOff(e,t).map(kn)}
          ${e.note===void 0?h:l`<p class="lt-line ${e.note.kind}" role="alert">${e.note.text}</p>`}
        </div>
      </div>
      <div class="new-foot">
        <span class="new-count">${s??h}</span>
        <button type="button" class="lib-new-btn" ?disabled=${e.busy} @click=${()=>this.close()}>Cancel</button>
        <button type="button" class="lib-new-btn primary ck-make" ?disabled=${e.busy||s!==void 0||t.store===void 0}
          title=${s??"Make the copy"} @click=${()=>{this.makePage(e)}}>${e.busy?"Copying\u2026":"Make the copy"}</button>
      </div>`}renderBeside(e,t){let n=t.library===void 0?[]:bn(t.library,e.itemId,t.devices);if(n.length===0)return h;let i=e.beside,s=(d,p,c)=>l`<button type="button" role="radio" class=${d?"on":""}
      aria-checked=${d?"true":"false"} ?disabled=${e.busy} @click=${()=>{d||this.setBeside(e,c)}}>${p}</button>`,a=(i?.length??0)>=yn-1,r=Ce(n.map(d=>{let p=i?.some(c=>m(c,d.id))===!0;return{ownerId:d.id,name:d.name,kind:"iphone",color:void 0,on:p,busy:e.busy,title:p?`Take ${d.name} away`:`Put ${d.name} beside it`,...a&&!p?{stuck:"Three pages fill the screen."}:{}}}));return l`<div class="ck-ways" role="radiogroup" aria-label="How it fills the iPad">
        ${s(i===void 0,"Fill the screen",void 0)}${s(i!==void 0,"Beside other pages",[])}</div>
      ${i===void 0?h:l`<div class="ck-devs ck-beside" role="group" aria-label="Beside it">${r.map(d=>De(d,(p,c)=>this.setBeside(e,c?[...i,p]:i.filter(f=>!m(f,p)))))}</div>`}`}pageOff(e,t){return this.seen===void 0?[]:Re(this.seen.page,t.devices.filter(n=>e.owners.some(i=>m(i,n.ownerId))))}async makePage(e){let t=this.input();if(t.store===void 0||e.busy)return;let n={...e,busy:!0};this.set(n);let i=await tn(t.store,e,t.devices,t.admin,this.prefilledName(e,t)),s=this.pageOff(e,t);this.form===n&&this.set(i.done===void 0?i:{...i,done:{...i.done,leftOut:[...i.done.leftOut,...s]}})}renderTiles(e,t){let n=B(e.kind,t.devices),i=ge(e.page,e.tileIds),{leftOut:s}=Le({...e.page,id:"",items:i},e.kind,this.options(t,e.kind)),a=s.length===i.length,r=t.library===void 0||a?[]:nn(t.library,e.kind,i,t.devices);return l`<div class="new-body">
        ${fe(s,e.kind,t.devices).map(d=>l`<p class="ck-left">${d}</p>`)}
        ${a?h:r.length===0?l`<p class="ck-left">Your home has no ${n} page these can go on yet. Make one with New page, or copy the whole page.</p>`:l`<div class="ck-list">${r.map(d=>l`<button type="button" class="ck-to" ?disabled=${d.off||e.busy} @click=${()=>{this.makeTiles(e,d.itemId)}}>
              ${w(ie(e.kind))}<span>${d.name}</span><small>${d.where}</small></button>`)}</div>
            ${Qn(e.page,e.tileIds,t.library,r,t.devices).map(kn)}`}
        ${e.note===void 0?h:l`<p class="lt-line ${e.note.kind}" role="alert">${e.note.text}</p>`}
      </div>`}async makeTiles(e,t){let n=this.input();if(n.store===void 0||e.busy)return;let{note:i,...s}=e,a={...s,busy:!0};this.set(a);let r=await sn(n.store,e.page,e.tileIds,t,e.kind,this.options(n,e.kind));this.form===a&&this.set(r.ok?{...s,done:{itemId:t,said:an(r,this.tilesName(e,n)),leftOut:fe(r.leftOut,e.kind,n.devices)}}:{...s,note:{kind:"err",text:`Not copied. ${r.text}`}})}renderDone(e,t){return l`<div class="new-body ck-done" role="status">
        <p>${e.said}</p>
        ${e.leftOut.map(n=>l`<p class="ck-left">${n}</p>`)}
      </div>
      <div class="new-foot">
        <span class="new-count"></span>
        <button type="button" class="lib-new-btn" @click=${()=>this.close()}>Done</button>
        <button type="button" class="lib-new-btn primary ck-open" @click=${()=>{this.close(),t.onOpen(e.itemId)}}>Open it</button>
      </div>`}tilesName(e,t){return on(ge(e.page,e.tileIds),this.options(t,e.kind))}options(e,t){return{...e.library===void 0?{}:{hasPage:rn(e.library,t)},...e.nameOf===void 0?{}:{nameOf:e.nameOf}}}set(e){this.form=e,this.host.requestUpdate()}shut(){this.form!==void 0&&(this.form=void 0,this.seen=void 0,this.host.requestUpdate())}},ji=q`
  dialog.lib-new.lib-copy-kind { width: min(520px, calc(100vw - 32px)); }
  .lib-copy-kind .lib-new-form { width: 100%; }
  .lib-copy-kind p { margin: 0; font-size: 13.5px; font-weight: 400; line-height: 1.45; }
  .lib-copy-kind p.ck-left { color: var(--wa-muted); font-size: 12.5px; }
  .lib-new .new-body.ck-page { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 18px; }
  /* An iPad's picture is as wide as the dialog, so the words are under it. */
  .lib-new .new-body.ck-page.pad { grid-template-columns: minmax(0, 1fr); }
  .ck-page.pad .ck-pic { justify-content: center; }
  .ck-ways { display: flex; gap: 2px; padding: 3px; border-radius: 11px; background: var(--wa-field); box-shadow: inset 0 0 0 1px var(--wa-line-strong); }
  .ck-ways button {
    flex: 1; min-height: 32px; padding: 4px 12px; border: 0; border-radius: 8px; background: transparent; color: var(--wa-muted);
    font: inherit; font-size: 13px; font-weight: 500; cursor: pointer;
  }
  .ck-ways button:hover:not(:disabled) { color: var(--wa-ink); }
  .ck-ways button.on { background: var(--wa-card); color: var(--wa-ink); font-weight: 600; box-shadow: 0 1px 3px rgb(0 0 0 / .22), inset 0 0 0 1px var(--wa-line); }
  .ck-ways button:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .ck-ways button:disabled { cursor: default; }
  .ck-name { display: flex; align-items: center; gap: 10px; font-size: 13.5px; font-weight: 600; }
  .ck-name input {
    flex: 1; min-width: 0; min-height: 36px; box-sizing: border-box; padding: 6px 11px; border: 1px solid var(--wa-line-strong); border-radius: 9px;
    background: var(--wa-field); color: var(--wa-ink); font: inherit; font-weight: 500;
  }
  .ck-name input:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .ck-beside { max-height: 132px; overflow-y: auto; padding: 1px; }
  .ck-words { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
  .ck-devs { display: flex; flex-wrap: wrap; gap: 8px; }
  /* A watch is drawn in its case, an iPhone's page as the screen it is. */
  .ck-pic { display: flex; }
  .ck-pic.watch { padding: 7px; border-radius: 34px; background: #000; box-shadow: 0 0 0 3px var(--wa-line-strong); overflow: hidden; }
  .ck-list { display: flex; flex-direction: column; gap: 6px; }
  .ck-to {
    display: flex; align-items: center; gap: 10px; min-height: 40px; padding: 6px 12px; text-align: left;
    border: 1px solid var(--wa-line); border-radius: 10px; background: var(--wa-raised, var(--wa-card)); color: var(--wa-ink);
    font: inherit; font-size: 13.5px; font-weight: 600; cursor: pointer;
  }
  .ck-to svg { flex: none; width: 16px; height: 16px; color: var(--wa-muted); }
  .ck-to span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ck-to small { flex: none; font-size: 12px; font-weight: 500; color: var(--wa-muted); }
  .ck-to:hover:not(:disabled) { border-color: var(--wa-line-strong); background: var(--wa-hover); }
  .ck-to:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .ck-to:disabled { opacity: .5; cursor: default; }
  @media (max-width: 480px) {
    .lib-new .new-body.ck-page { grid-template-columns: minmax(0, 1fr); justify-items: center; }
    .ck-words { width: 100%; }
  }
`;var J=236,Ke=86,Tn={topCenter:-90,topRight:-45,rightCenter:0,bottomRight:45,bottomCenter:90,bottomLeft:135,leftCenter:180,topLeft:-135},me=["topCenter","topRight","rightCenter","bottomRight","bottomCenter","bottomLeft","leftCenter","topLeft"];function Jn(o,e){if(Math.hypot(o,e)<44)return;let t=Math.atan2(e,o)*180/Math.PI,n,i=1/0;for(let[s,a]of Object.entries(Tn)){let r=Math.abs((t-a+540)%360-180);r<i&&(i=r,n=s)}return n}function Xn(o,e){let t=[];for(let n of e){let i=o===void 0?void 0:bt(o,n)?.menus?.entity,s=o===void 0?void 0:xe(o,i),a=t.find(r=>r.menuId===void 0?s===void 0:s!==void 0&&m(r.menuId,s.id));a!==void 0?a.owners.push(n):t.push({menuId:s?.id,name:s?.name??"The app's own menu",owners:[n]})}return t}function Mn(o){let e=Y(o);return $e(e)===void 0?"all":e}function Zn(o){return`${$e(Mn(o))?.label??"All"} menu`}function ei(o){return Y(o)!==""}function He(o,e,t){if(!N(e).includes(t))return ce(o,t);let n={list:"entity",entityId:t};return Pe(o,n,structuredClone(Q(e,n)))}function Pn(o,e){if(N(o).includes(e))return o;let t=structuredClone(Te(o,Y(e)));return t.length===0?qt(o,e):Pe(o,{list:"entity",entityId:e},t)}function X(o,e,t){let n=s=>N(s).includes(t);if(n(o)!==n(e))return!1;if(!n(o))return!0;let i={list:"entity",entityId:t};return JSON.stringify(Q(o,i))===JSON.stringify(Q(e,i))}function ve(o){return o.length<=1?o[0]??"":`${o.slice(0,-1).join(", ")} and ${o[o.length-1]}`}var Ue=class o{constructor(){this.held=new Map;this.pending=new Map;this.reading=new Set;this.listeners=new Set;this.saving=!1;this.made=new Map;this.waiting=[];this.making=!1}listen(e){return this.listeners.add(e),()=>this.listeners.delete(e)}changed(){this.making||(this.waiting=this.waiting.filter(e=>!e()));for(let e of[...this.listeners])e()}get dirty(){return this.pending.size>0}static keyOf(e){return e.menuId===void 0?`app:${e.owners.map(t=>t.toUpperCase()).join(",")}`:e.menuId.toUpperCase()}get waits(){return this.making}heldDocument(e){return this.held.get(e.toUpperCase())?.document}documentOf(e){let t=this.pending.get(o.keyOf(e));return t!==void 0?t.document:e.menuId===void 0?ke():this.heldDocument(e.menuId)}follow(e,t,n,i){let s=t.toUpperCase(),a=this.held.get(s);a!==void 0&&(n===void 0||a.revision>=n)||this.pending.has(s)||this.saving||this.reading.has(s)||(this.reading.add(s),re(e,"menus",t).then(r=>{this.held.set(s,{revision:r.revision,document:r.document}),this.changed()},r=>i(U(r))).finally(()=>this.reading.delete(s)))}ownElsewhere(e,t,n){let i=this.documentOf(t);if(i===void 0)return[];let s=o.keyOf(t);return e.filter(a=>{if(o.keyOf(a)===s)return!1;let r=this.documentOf(a);return r!==void 0&&N(r).includes(n)&&!X(r,i,n)})}editEvery(e,t,n,i,s=!1,a){if(this.making)return!1;let r=e.map(u=>this.documentOf(u)),d=e.findIndex(u=>o.keyOf(u)===o.keyOf(t));if(d<0||r.some(u=>u===void 0))return!1;let p=s?new Set:new Set(this.ownElsewhere(e,t,n).map(u=>o.keyOf(u))),c=i(r[d]),f=[];return e.forEach((u,v)=>{if(p.has(o.keyOf(u)))return;let b=r[v],$=v===d?c:He(b,c,n);v!==d&&X(b,$,n)||this.put(u,n,b,$)&&f.push({set:u,before:b,after:$})}),f.length===0?!1:(this.noteStep(n,f,a),this.changed(),!0)}endRun(){this.run=void 0}noteStep(e,t,n){let i=n===void 0?void 0:`${e}|${n}|${t.map(a=>o.keyOf(a.set)).join("|")}`;if(i!==void 0&&this.run?.key===i){this.run.parts.forEach((a,r)=>{a.after=t[r].after});return}this.run=i===void 0?void 0:{key:i,parts:t};let s=a=>()=>{this.run=void 0;for(let r of t)this.waiting.push(()=>this.restore(r.set,e,r[a]));this.changed()};this.onStep?.({back:s("before"),again:s("after")})}restore(e,t,n){let i=e.menuId===void 0?this.made.get(o.keyOf(e)):void 0,s=i===void 0?e:{...e,menuId:i},a=this.documentOf(s);return a===void 0?!1:(X(a,n,t)||this.put(s,t,a,He(a,n,t)),!0)}put(e,t,n,i){if(i===n)return!1;let s=o.keyOf(e);e.menuId===void 0&&this.made.delete(s);let a=this.pending.get(s),r=a?.base??(e.menuId===void 0?void 0:this.held.get(s)?.revision);if(e.menuId!==void 0&&r===void 0)return!1;let d=new Set(a?.entities??[]);d.add(t);let p=e.menuId===void 0?ke():this.held.get(s).document;return!this.saving&&[...d].every(c=>X(i,p,c))?(this.pending.delete(s),!0):(this.pending.set(s,{menuId:e.menuId,owners:[...e.owners],document:i,base:r,entities:d}),!0)}discard(){return this.saving||this.pending.size===0?!1:(this.pending.clear(),this.run=void 0,this.waiting=[],this.changed(),!0)}async save(e,t){if(this.saving||this.pending.size===0)return;this.saving=!0,this.changed();let n=[];try{for(let[i,s]of[...this.pending]){this.making=s.menuId===void 0;let a=s.menuId===void 0?await this.makeMenu(e,t,i,s):await this.saveMenu(e,t,i,s);this.making=!1;let r=this.pending.get(i);if(a!==void 0)n.push(a);else if(r===s)this.pending.delete(i);else if(r!==void 0){let d=this.held.get(i);d!==void 0&&this.pending.set(i,{...r,base:d.revision,document:Sn(d.document,r.document,r.entities)})}}}finally{this.making=!1,this.saving=!1,this.changed()}return n.length===0?void 0:`The quick menu was not saved. ${n.join(" ")}`}async saveMenu(e,t,n,i){let s=i.menuId,a=i.document,r=i.base;for(let d=0;d<2;d++)try{let p=await t.saveItem("menus",s,r,It(a));this.held.set(n,{revision:p.revision,document:a});return}catch(p){if(d>0||ht(p)!=="conflict")return U(p);try{let c=await re(e,"menus",s);a=Sn(c.document,i.document,i.entities),r=c.revision,this.held.set(n,{revision:c.revision,document:c.document})}catch(c){return U(c)}}}async makeMenu(e,t,n,i){let[s,...a]=i.owners;if(s===void 0)return;let r=await t.createMenu("entity","Entity quick menu",dn("entity",i.document),s);if(!r.ok)return r.text;this.made.set(n,r.reply.id),await re(e,"menus",r.reply.id).then(d=>{this.held.set(r.reply.id.toUpperCase(),{revision:d.revision,document:d.document})},()=>{});for(let d of a){let p=await t.pickMenu(d,"entity",r.reply.id);if(!p.ok)return p.text}}};function Sn(o,e,t){return[...t].reduce((n,i)=>He(n,e,i),o)}var x=new Ue,k=class extends Fe{constructor(){super(...arguments);this.entityId="";this.owners=[];this.devices=[];this.device="";this.targets=kt;this.catalogKnown=!1;this.statusPagesKnown=!1;this.httpLibrary=void 0;this.dragged=!1;this.uiState=new Map;this.symbols=new Et(()=>this.requestUpdate())}connectedCallback(){super.connectedCallback(),this.unlisten=x.listen(()=>this.requestUpdate())}disconnectedCallback(){super.disconnectedCallback(),this.unlisten?.(),this.unlisten=void 0}willUpdate(t){t.has("entityId")&&t.get("entityId")!==void 0&&(this.selected=void 0,this.note=void 0)}updated(){let t=this.hass;if(t!==void 0)for(let n of this.sets()){if(n.menuId===void 0)continue;let i=this.library===void 0?void 0:xe(this.library,n.menuId)?.revision;x.follow(t,n.menuId,i,s=>{this.note=s})}}sets(){return Xn(this.library,this.owners)}shownSet(){let t=this.sets(),n=s=>{let a=x.documentOf(s);return a!==void 0&&N(a).includes(this.entityId)},i=t.find(s=>s.owners.some(a=>m(a,this.device)));return i!==void 0&&n(i)?i:t.find(n)??i??t[0]}documentOf(t){return x.documentOf(t)}edit(t,n,i=!1,s){return this.note=void 0,x.editEvery(this.sets(),t,this.entityId,n,i,s)}viewHost(t,n){let i=this.hass,s=this.icons;if(!(i===void 0||s===void 0))return{hass:i,icons:s,symbols:this.symbols,document:n,targets:this.targets,catalogKnown:this.catalogKnown,...this.httpLibrary===void 0?{}:{httpLibrary:this.httpLibrary},statusPagesKnown:this.statusPagesKnown,get busy(){return x.waits},uiState:this.uiState,screen:{width:205,height:251},scale:1,switcherPages:[],edit:(a,r)=>this.edit(t,a,!1,r),endCoalesce:()=>x.endRun(),requestUpdate:()=>this.requestUpdate()}}render(){let t=this.entityId;if(!ei(t)||this.hass===void 0)return h;let n=this.sets();if(n.length===0)return l`<p class="qm-line">Put this page on a device first. Its quick menu comes from the device's menus.</p>`;let i=this.shownSet()??n[0],s=this.documentOf(i),a=Zn(t);if(s===void 0||n.some(g=>x.documentOf(g)===void 0))return l`<p class="qm-line">Reading the menu…</p>`;let r=N(s).includes(t),d={list:"entity",entityId:t},p=r?Q(s,d):Te(s,Y(t)),c=Rt("Which menu",r?"own":"type",[["type",a],["own","Its own menu"]],g=>{g==="own"?this.edit(i,L=>Pn(L,t)):this.edit(i,L=>ce(L,t)),this.selected=void 0}),f=this.viewHost(i,s),u=r&&this.selected!==void 0?p.find(g=>m(R(g),this.selected)):void 0,v=n.filter(g=>X(x.documentOf(g),s,t)),b=de(v.flatMap(g=>g.owners),this.devices),$=this.entityName(),S=x.ownElsewhere(n,i,t),y=de(S.flatMap(g=>g.owners),this.devices),M=y.length===1,O=n.filter(g=>!v.includes(g)&&!S.includes(g)),T=de(O.flatMap(g=>g.owners),this.devices);return l`
      <div class="qm-mode">${c}</div>
      <div class="qm-grid ${r?"own":"type"}">
        ${this.renderRing(i,s,p,r)}
        ${this.renderList(i,s,p,r)}
      </div>
      ${r?l`
        <p class="qm-line qm-how">Click a slot to change it. Drag it to another place to move it. Click a + to add one.</p>
        ${u!==void 0&&f!==void 0?this.renderSlotCard(f,i,d,u):h}
        <div class="qm-foot">
          <p class="qm-line">Shows on every tile of ${$}${b.length===0?"":l`, on ${ve(b)}`}.</p>
          <button type="button" class="pe-btn" @click=${()=>{this.edit(i,g=>ce(g,t)),this.selected=void 0}}>
            ${w("undo")}<span>Back to the ${a.toLowerCase()}</span></button>
        </div>
        ${O.length===0?h:l`<div class="qm-foot qm-behind">
          <p class="qm-line warn">${T.length===0?"Some devices":ve(T)} still ${T.length===1?"uses":"use"} the ${a.toLowerCase()} for it.</p>
          <button type="button" class="pe-btn pe-go" @click=${()=>this.edit(i,g=>g)}>
            ${w("duplicate")}<span>Use it there too</span></button>
        </div>`}
        ${this.renderElsewhere(i,S,y,M)}`:l`
        <p class="qm-line">${Mn(t)==="all"?"This tile uses the All menu":`Every ${a.replace(/ menu$/,"").toLowerCase()} uses the ${a.toLowerCase()}`}.${n.length===1?l` It is part of ${i.name}${b.length===0?"":l`, on ${ve(b)}`}.`:h}</p>
        <div class="qm-acts">
          <button type="button" class="pe-btn pe-go" @click=${()=>this.edit(i,g=>Pn(g,t))}>
            ${w("plus")}<span>Give it its own menu</span></button>
          ${i.menuId===void 0||n.length>1?h:l`<button type="button" class="pe-btn"
            @click=${()=>{gn(void 0,fn("menus",i.menuId))}}>
            ${w("radial")}<span>Edit the ${a.toLowerCase()}</span></button>`}
        </div>
        ${this.renderElsewhere(i,S,y,M)}`}
      ${this.note===void 0?h:l`<p class="qm-line warn" role="alert">${this.note}</p>`}`}renderElsewhere(t,n,i,s){if(n.length===0)return h;let a=i.length===0?"Some devices have their":`${ve(i)} ${s?"has its":"have their"}`;return l`<div class="qm-foot qm-behind qm-elsewhere">
      <p class="qm-line warn">${a} own menu for this. Your edits leave ${s?"it as it is":"them as they are"}.</p>
      <button type="button" class="pe-btn" @click=${()=>this.edit(t,r=>r,!0)}>
        ${w("duplicate")}<span>${s?"Make it the same too":"Make them the same too"}</span></button>
    </div>`}entityName(){let t=this.hass?.states[this.entityId]?.attributes?.friendly_name;return typeof t=="string"&&t.trim()!==""?t:this.entityId}slotName(t,n){let i=this.hass===void 0?void 0:{hass:this.hass,targets:this.targets,document:t};return i===void 0?"":he(i,n)}pick(t,n,i,s){if(!n)return;if(s!==void 0){let r=R(s);this.selected=m(r,this.selected)?void 0:r;return}let a;this.edit(t,r=>{let d=$t(r,{list:"entity",entityId:this.entityId},{position:i,targets:this.targets});return a=d.id,d.document}),a!==void 0&&(this.selected=a,this.actionsOpen=a)}move(t,n,i){this.edit(t,s=>St(s,{list:"entity",entityId:this.entityId},n,i))}onDotDown(t,n){if(t.button!==0)return;let i=t.currentTarget.closest(".qm-ring");i!==null&&(this.press={id:n,pointerId:t.pointerId,x:t.clientX,y:t.clientY,ring:i},t.currentTarget.setPointerCapture(t.pointerId))}onDotMove(t){let n=this.press;if(n===void 0||n.pointerId!==t.pointerId||this.drag===void 0&&Math.hypot(t.clientX-n.x,t.clientY-n.y)<5)return;let i=n.ring.getBoundingClientRect(),s=t.clientX-i.left,a=t.clientY-i.top;this.drag={id:n.id,x:s,y:a,to:Jn(s-J/2,a-J/2)}}onDotUp(t,n){let i=this.press;if(i===void 0||i.pointerId!==t.pointerId)return;let s=this.drag;this.press=void 0,this.drag=void 0,s!==void 0&&(this.dragged=!0,s.to!==void 0&&(this.move(n,s.id,s.to),this.selected=s.id))}onDotCancel(){this.press=void 0,this.drag=void 0}onDotKey(t,n,i){let s=t.key==="ArrowRight"||t.key==="ArrowDown"?1:t.key==="ArrowLeft"||t.key==="ArrowUp"?-1:0;if(s===0||typeof i.position!="string")return;t.preventDefault();let a=me.indexOf(i.position);a<0||this.move(n,R(i),me[(a+s+me.length)%me.length])}renderRing(t,n,i,s){let a=this.icons,r=J/2,d=s?this.drag:void 0,p=f=>{let u=(Tn[f]??0)*Math.PI/180;return{x:r+Ke*Math.cos(u),y:r+Ke*Math.sin(u)}},c=Se().map(f=>({position:f,slot:i.find(u=>u.position===f)}));return l`<div class="qm-ring ${d===void 0?"":"dragging"}" aria-label="The quick menu around the tile">
      <svg class="qm-track" viewBox=${`0 0 ${J} ${J}`} aria-hidden="true"><circle cx=${r} cy=${r} r=${Ke}></circle></svg>
      <div class="qm-tile" title=${this.entityName()}><span>${this.entityName()}</span></div>
      ${d?.to===void 0?h:l`<span class="qm-drop" style=${`left:${p(d.to).x}px;top:${p(d.to).y}px`} aria-hidden="true"></span>`}
      ${pe(c,f=>f.slot===void 0?`free:${f.position}`:`slot:${R(f.slot)}`,({position:f,slot:u})=>{let{x:v,y:b}=p(f),$=le(f).toLowerCase();if(u===void 0)return s?l`<button type="button" class="qm-dot free" style=${`left:${v}px;top:${b}px`}
              title=${`Add a slot at ${$}`} aria-label=${`Add a slot at ${$}`}
              @click=${()=>this.pick(t,s,f,void 0)}>${w("plus")}</button>`:l`<span class="qm-dot empty" style=${`left:${v}px;top:${b}px`} aria-hidden="true"></span>`;let S=ue(u),y=R(u),M=s&&m(y,this.selected),O=this.slotName(n,u),T=a===void 0?h:Ie({icons:a},S.icon,18,S.color);if(!s)return l`<span class="qm-dot ro" style=${`left:${v}px;top:${b}px;--c:${S.color}`} title=${`${O}, ${$}`}>${T}</span>`;let g=d!==void 0&&m(d.id,y),L=g?{x:d.x,y:d.y}:{x:v,y:b};return l`<button type="button" class="qm-dot ${M?"on":""} ${g?"held":""} ${u.isVisible===!1?"off":""}"
            style=${`left:${L.x}px;top:${L.y}px;--c:${S.color}`}
            title=${`${O}, ${$}. Drag to move it.`} aria-label=${`${O}, ${$}. The arrow keys move it.`} aria-pressed=${M?"true":"false"}
            @pointerdown=${E=>this.onDotDown(E,y)} @pointermove=${E=>this.onDotMove(E)}
            @pointerup=${E=>this.onDotUp(E,t)} @pointercancel=${()=>this.onDotCancel()}
            @keydown=${E=>this.onDotKey(E,t,u)}
            @click=${()=>{if(this.dragged){this.dragged=!1;return}this.pick(t,s,f,u)}}>${T}</button>`})}
    </div>`}renderList(t,n,i,s){let a=Se().flatMap(r=>{let d=i.find(p=>p.position===r);return d===void 0?[]:[{position:r,slot:d}]});return l`<ul class="qm-list">
      ${a.map(({position:r,slot:d})=>{let p=le(r),c=p.charAt(0)+p.slice(1).toLowerCase(),f=ue(d),u=s&&m(R(d),this.selected),v=l`<i class="qm-c" style=${`--c:${f.color}`}></i><b>${this.slotName(n,d)}</b><small>${c}${d.isVisible===!1?", hidden":""}</small>`;return l`<li>${s?l`<button type="button" class="qm-row ${u?"on":""} ${d.isVisible===!1?"off":""}" aria-pressed=${u?"true":"false"} @click=${()=>this.pick(t,s,r,d)}>${v}</button>`:l`<div class="qm-row ro">${v}</div>`}</li>`})}
      ${a.length===0?l`<li class="qm-line">${s?"No slots yet. Click a + on the ring to add one.":"This menu is empty."}</li>`:h}
    </ul>`}renderSlotCard(t,n,i,s){let a=R(s),r=ue(s),d=jt(s),p=xt(s),c=s.isVisible!==!1,f=typeof s.position=="string"?le(s.position):"",u=zt(t,i,s),v=m(this.actionsOpen,a)||!u.known,b=this.icons===void 0?h:Ie({icons:this.icons},r.icon,16,r.color),$=Ft(t,i,s),S=$.flatMap(y=>y.tiles).find(y=>y.raw===p)?.label??wt(p);return l`<div class="qs" aria-label=${`Slot: ${he(t,s)}`}>
      <div class="qs-head">
        <span class="qs-glyph" style=${`--c:${r.color}`}>${b}</span>
        <span class="qs-title"><b>${he(t,s)}</b><small>${f.charAt(0)+f.slice(1).toLowerCase()}${c?"":", hidden on the watch"}</small></span>
        <button type="button" class="qs-icon ${c?"":"off"}" aria-pressed=${c?"false":"true"}
          title=${c?"Shown on the watch. Click to hide it.":"Hidden on the watch. Click to show it."}
          aria-label=${c?"Hide on the watch":"Show on the watch"}
          @click=${()=>this.edit(n,y=>Tt(y,i,a,!c))}>${w(c?"show":"hide")}</button>
        <button type="button" class="qs-icon danger" title="Remove this slot" aria-label="Remove this slot"
          @click=${()=>{this.edit(n,y=>Pt(y,i,a)),this.selected=void 0}}>${w("delete")}</button>
      </div>
      <div class="qs-sec">
        <h5>What it does</h5>
        ${v?l`${u.known?h:l`<div class="hint warn">A newer app wrote this action. A watch with an older app cannot run it until the app is updated. Pick another action to replace it.</div>`}
            ${Ht(t.icons,p,$,y=>{this.edit(n,M=>Dt(M,i,a,y,t.targets)),this.actionsOpen=void 0})}
            <button type="button" class="qs-change" @click=${()=>{this.actionsOpen=void 0}}>Done</button>`:l`<button type="button" class="qs-action" aria-expanded="false" @click=${()=>{this.actionsOpen=a}}>
              <span class="qs-glyph sm" style=${`--c:${r.color}`}>${b}</span><b>${S}</b><span class="qs-change-t">Change</span></button>`}
        <div class="qs-fields">${u.fields}</div>
      </div>
      ${u.voice===void 0?h:l`<div class="qs-sec"><h5>Voice</h5><div class="qs-fields me-voice">${u.voice}</div></div>`}
      <div class="qs-sec">
        <h5>Icon and color</h5>
        <div class="qs-look">
          <div class="ts-stack">${Wt({icons:t.icons,symbols:t.symbols},typeof s.icon=="string"?s.icon:"",y=>this.edit(n,M=>Mt(M,i,a,y)),`qm:icon:${a}`,{plainNames:!0,tint:typeof s.color=="string"?s.color:d?.color})}</div>
          <div class="ts-no-alpha ts-stack">${At("Color",typeof s.color=="string"?s.color:void 0,y=>{y!==void 0&&this.edit(n,M=>Ct(M,i,a,y))},!1,d?.color)}</div>
        </div>
      </div>
    </div>`}static{this.styles=[gt,ft,_t,Ut,q`
    :host { display: block; container-type: inline-size; color: var(--wa-ink); }
    .qm-line { margin: 8px 0 0; font-size: 12.5px; line-height: 1.45; color: var(--wa-muted); }
    .qm-line.warn { color: var(--wa-amber); }
    .qm-mode .field { padding: 0; }

    .qm-grid { display: grid; grid-template-columns: var(--ring, 236px) minmax(0, 1fr); gap: 14px; align-items: center; margin-top: 10px; }
    @container (max-width: 470px) {
      .qm-grid { grid-template-columns: minmax(0, 1fr); justify-items: center; }
      .qm-list { width: 100%; }
    }
    .qm-ring { position: relative; width: 236px; height: 236px; border-radius: 50%; background: #000; flex: none; }
    .qm-track { position: absolute; inset: 0; width: 100%; height: 100%; }
    .qm-track circle { fill: none; stroke: rgba(255, 255, 255, .14); stroke-width: 1; stroke-dasharray: 3 3; }
    .qm-tile {
      position: absolute; left: 50%; top: 50%; width: 72px; height: 52px; transform: translate(-50%, -50%);
      display: grid; place-items: end start; padding: 6px 7px; box-sizing: border-box; border-radius: 12px;
      background: var(--ts-tile, #d6a21e); color: #111; font-size: 10px; font-weight: 650; line-height: 1.15;
    }
    .qm-tile span { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .qm-dot {
      position: absolute; width: 44px; height: 44px; margin: 0; padding: 0; transform: translate(-50%, -50%);
      display: grid; place-items: center; border-radius: 50%; box-sizing: border-box;
      border: 1.5px solid var(--c, rgba(255, 255, 255, .3)); background: color-mix(in srgb, var(--c, #888) 22%, #000);
      color: #fff; font: inherit;
    }
    button.qm-dot { cursor: pointer; }
    .qm-dot svg { display: block; }
    .qm-dot.on { box-shadow: 0 0 0 2px #000, 0 0 0 4px #fff; }
    .qm-dot:focus-visible { outline: none; box-shadow: 0 0 0 2px #000, 0 0 0 4px var(--wa-accent); }
    .qm-dot.off { opacity: .45; }
    .qm-dot.ro { opacity: .8; }
    .qm-dot.empty { width: 30px; height: 30px; border: 1px dashed rgba(255, 255, 255, .18); background: transparent; }
    .qm-dot.free { width: 34px; height: 34px; border: 1.5px dashed rgba(255, 255, 255, .3); background: transparent; color: rgba(255, 255, 255, .6); }
    .qm-dot.free:hover { color: #fff; border-color: rgba(255, 255, 255, .7); }
    .qm-dot.free svg { width: 14px; height: 14px; }

    .qm-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .qm-row {
      width: 100%; display: grid; grid-template-columns: 14px minmax(0, 1fr) auto; align-items: center; gap: 8px;
      min-height: 28px; padding: 3px 8px; box-sizing: border-box; border: 1px solid transparent; border-radius: 8px;
      background: transparent; color: var(--wa-ink); font: inherit; text-align: left;
    }
    button.qm-row { cursor: pointer; }
    button.qm-row:hover { background: rgba(127, 127, 127, .08); }
    .qm-row.on { background: var(--wa-sel-bg); border-color: var(--wa-sel-ring); }
    .qm-row:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .qm-row b { font-size: 12.5px; font-weight: 550; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .qm-row small { font-size: 11.5px; color: var(--wa-muted); white-space: nowrap; }
    .qm-row.add b { font-weight: 500; color: var(--wa-muted); }
    .qm-c { width: 10px; height: 10px; border-radius: 50%; background: var(--c); }
    .qm-plus { display: grid; place-items: center; width: 14px; height: 14px; color: var(--wa-muted); }
    .qm-plus svg { width: 12px; height: 12px; }

    .qm-acts { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
    .qm-how { margin-top: 10px; }
    .qm-row.off b { color: var(--wa-muted); }
    .qm-foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 12px; margin-top: 12px; }
    .qm-foot .qm-line { margin: 0; flex: 1 1 220px; }

    /* Dragging a slot round the ring. A slot glides to its new place; the
       one under the pointer follows it at once. */
    button.qm-dot:not(.free) { touch-action: none; cursor: grab; transition: left .18s ease, top .18s ease; }
    .qm-ring.dragging button.qm-dot { cursor: grabbing; }
    .qm-dot.held { transition: none; z-index: 3; box-shadow: 0 0 0 2px #000, 0 0 0 4px #fff, 0 8px 18px rgba(0, 0, 0, .6); }
    .qm-drop {
      position: absolute; width: 52px; height: 52px; transform: translate(-50%, -50%); border-radius: 50%;
      border: 2px dashed rgba(255, 255, 255, .75); pointer-events: none;
    }
    @media (prefers-reduced-motion: reduce) { button.qm-dot:not(.free) { transition: none; } }

    /* The picked slot's card. */
    .qs {
      margin-top: 12px; padding: 12px 14px 14px; border-radius: 12px;
      background: color-mix(in srgb, var(--wa-ink) 3%, transparent);
      box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--wa-line) 85%, transparent);
    }
    .qs-head { display: flex; align-items: center; gap: 10px; }
    .qs-glyph {
      flex: none; display: grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; box-sizing: border-box;
      border: 1.5px solid var(--c); background: color-mix(in srgb, var(--c) 22%, #000);
    }
    .qs-glyph.sm { width: 24px; height: 24px; border-width: 1px; }
    .qs-glyph.sm svg { width: 13px; height: 13px; }
    .qs-title { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
    .qs-title b { font-size: 14px; font-weight: 650; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .qs-title small { font-size: 12px; color: var(--wa-muted); }
    .qs-icon {
      flex: none; display: grid; place-items: center; width: 32px; height: 32px; padding: 0; border-radius: 50%;
      border: 1px solid var(--wa-line-strong); background: transparent; color: var(--wa-ink); cursor: pointer;
    }
    .qs-icon svg { width: 16px; height: 16px; }
    .qs-icon:hover { background: rgba(127, 127, 127, .1); }
    .qs-icon.off { color: var(--wa-muted); border-style: dashed; }
    .qs-icon.danger { color: var(--wa-need); }
    .qs-icon:focus-visible, .qs-action:focus-visible, .qs-change:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .qs-sec { margin-top: 14px; padding-top: 12px; border-top: 1px solid color-mix(in srgb, var(--wa-line) 70%, transparent); }
    .qs-sec h5 { margin: 0 0 8px; font-size: 12px; font-weight: 650; color: var(--wa-muted); letter-spacing: .01em; }
    .qs-action {
      width: 100%; display: flex; align-items: center; gap: 10px; min-height: 40px; padding: 6px 12px 6px 8px; box-sizing: border-box;
      border: 1px solid var(--wa-line-strong); border-radius: 10px; background: transparent; color: var(--wa-ink); font: inherit; text-align: left; cursor: pointer;
    }
    .qs-action:hover { background: rgba(127, 127, 127, .08); }
    .qs-action b { flex: 1; font-size: 13px; font-weight: 600; }
    .qs-change-t { font-size: 12.5px; color: var(--wa-accent); }
    .qs-change {
      margin-top: 8px; min-height: 28px; padding: 0 12px; border: 1px solid var(--wa-line-strong); border-radius: 999px;
      background: transparent; color: var(--wa-ink); font: inherit; font-size: 12.5px; cursor: pointer;
    }
    .qs-fields { display: flex; flex-direction: column; gap: 4px; --wa-lab: 110px; }
    .qs-fields:empty { display: none; }
    .qs-fields > .mi-desc { margin-top: 8px; }
    .qs-look { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 10px; align-items: start; }
    @container (max-width: 470px) { .qs-look { grid-template-columns: minmax(0, 1fr); } }
    .qs-look .field { padding: 0; }
    .pe-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      flex: none; min-height: 32px; padding: 0 12px; border: 1px solid var(--wa-line-strong); border-radius: 999px;
      background: var(--wa-card); color: var(--wa-ink); font: inherit; font-size: 13px; cursor: pointer;
    }
    .pe-btn:hover:not(:disabled) { background: var(--wa-panel); }
    .pe-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .pe-btn:disabled { opacity: .55; cursor: default; }
    .pe-btn svg { width: 15px; height: 15px; }
    .pe-btn.pe-go { border-color: transparent; background: var(--wa-primary-bg); color: var(--wa-primary-ink); }
    .pe-btn.pe-go:hover:not(:disabled) { background: var(--wa-primary-bg); filter: brightness(1.1); }
    .pe-btn.pe-danger { color: var(--wa-need); align-self: flex-start; }
  `]}};P([C({attribute:!1})],k.prototype,"hass",2),P([C({attribute:!1})],k.prototype,"icons",2),P([C({attribute:!1})],k.prototype,"entityId",2),P([C({attribute:!1})],k.prototype,"library",2),P([C({attribute:!1})],k.prototype,"store",2),P([C({attribute:!1})],k.prototype,"owners",2),P([C({attribute:!1})],k.prototype,"devices",2),P([C({attribute:!1})],k.prototype,"device",2),P([C({attribute:!1})],k.prototype,"targets",2),P([C({attribute:!1})],k.prototype,"catalogKnown",2),P([C({attribute:!1})],k.prototype,"statusPagesKnown",2),P([C({attribute:!1})],k.prototype,"httpLibrary",2),P([z()],k.prototype,"note",2),P([z()],k.prototype,"selected",2),P([z()],k.prototype,"actionsOpen",2),P([z()],k.prototype,"drag",2);customElements.get("wa-tile-quick-menu")||customElements.define("wa-tile-quick-menu",k);var Cn=[2e3,5e3,1e4,2e4,3e4],ti={set:(o,e)=>setTimeout(o,e),clear:o=>clearTimeout(o)},Z=class{constructor(e,t=ti){this.target=e;this.clock=t;this.at="saved";this.misses=0}get state(){return this.at}get onItsWay(){return this.at==="soon"||this.at==="editing"||this.at==="saving"}changed(){if(this.running===void 0){if(!this.target.dirty()){this.stop(),this.misses=0,this.go("saved");return}this.at!=="offline"&&this.go("soon"),this.later(1e3)}}wake(){this.running!==void 0||this.at!=="offline"&&this.at!=="trouble"||(this.misses=0,this.later(0))}async now(){for(let e=0;e<3;e++)if(this.running!==void 0)await this.running;else if(this.target.dirty()){if(await this.send()!=="saved")return!1}else return this.changed(),!0;return!this.target.dirty()}stop(){this.timer!==void 0&&this.clock.clear(this.timer),this.timer=void 0}later(e){this.stop(),this.timer=this.clock.set(()=>{this.timer=void 0,this.due()},e)}due(){if(this.running===void 0){if(!this.target.dirty()){this.changed();return}if(this.hold?.()===!0){this.go("editing"),this.later(400);return}if(this.ask?.()===!0){this.go("asking");return}this.send()}}send(){this.stop();let e,t=new Promise(n=>{e=n});return this.running=t,this.go("saving"),this.target.send().catch(()=>"trouble").then(n=>{this.running=void 0,this.ended(n),e(n)}),t}ended(e){if(e==="saved"){this.misses=0,this.at="saved",this.target.dirty()?this.changed():this.onState?.();return}if(!this.target.dirty()){this.changed();return}e!=="refused"&&(this.later(Cn[Math.min(this.misses,Cn.length-1)]),this.misses++),this.go(e)}go(e){e!==this.at&&(this.at=e,this.onState?.())}};var ni=5e3,ii=new Set(["unavailable","conflict","timeout","unknown_command","unknown_error","home_assistant_error","busy","unknown"]);function In(o){return o.ok?"saved":o.code==="offline"?"offline":ii.has(o.code??"unknown")?"trouble":"refused"}function te(o){return o.connection.connected===!1}var si="No connection to Home Assistant.",je=class{constructor(e,t,n){this.key=e;this.draft=t;this.env=n;this.auto=new Z({dirty:()=>F(this.key)===this.draft&&this.draft.dirty,send:()=>this.send()}),t.listen(()=>this.auto.changed()),t.dirty&&this.auto.changed()}flush(){if(this.draft.saving)return this.auto.now();if(!(!this.draft.dirty||this.auto.state==="refused"||te(this.env.hass)))return this.auto.now()}async send(){let{hass:e,store:t,item:n,kind:i}=this.env,s;if(te(e))s={ok:!1,revision:this.draft.revision,merged:!1,code:"offline",message:si};else{let a=hn(e,t,n);s=await cn(this.draft,{prepare:Kt(()=>this.draft.base,()=>this.env.hass.states),...a,fetch:async()=>{let r=await a.fetch(),d=Qe(r.document);return d===void 0?r:{...r,document:ae(d,i)}}})}return this.last=s,this.onEnd?.(s),In(s)}},ye=new WeakMap,A,be,D=new Z({dirty:()=>x.dirty,send:async()=>A===void 0?"trouble":te(A.hass)?"offline":(be=await x.save(A.hass,A.store),be===void 0?"saved":te(A.hass)?"offline":"trouble")}),Dn=new Set;var ee;function Ms(){for(let[,o]of Ae())if(o.dirty&&!o.saving&&ye.get(o)?.auto.onItsWay!==!0)return!0;return x.dirty&&!x.saving&&!D.onItsWay}function ne(){ee?.writeTyped();let o=[];for(let[,e]of Ae()){let t=ye.get(e),n=t===void 0?e.saveDone:t.flush();n!==void 0&&o.push(n)}return x.dirty&&(A===void 0||!te(A.hass))&&o.push(D.now()),o.length===0?void 0:oi(Promise.allSettled(o))}function oi(o){return Promise.race([o,new Promise(e=>{setTimeout(e,ni)})])}typeof window<"u"&&(window.document?.addEventListener?.("visibilitychange",()=>{window.document.visibilityState==="hidden"&&ne()}),window.addEventListener("beforeunload",o=>{ee?.writeTyped(),!(!un()&&!x.dirty)&&(ne(),o.preventDefault(),o.returnValue="")}));var ai=new Set(["text","search","url","email","password","number","tel",""]);function ri(o){let e=o?.activeElement??null;for(;e?.shadowRoot?.activeElement;)e=e.shadowRoot.activeElement;if(e==null)return!1;let t=e.tagName.toUpperCase();return t==="TEXTAREA"||t==="INPUT"&&ai.has(e.type)||e.isContentEditable}var di=["refused","asking","offline","trouble","saving","editing","soon","saved"],qn=class{constructor(e){this.host=e;this.said=new Set}follow(){let{draft:e,hass:t,item:n,recordKey:i}=this.host;if(this.stopMenus===void 0&&this.host.isConnected&&(ee=this,this.stopMenus=x.listen(()=>D.changed()),x.onStep=r=>this.host.draft?.aside(r),D.hold=()=>this.holding(),D.onState=()=>this.menusMoved()),t!==void 0&&this.host.lib.store!==void 0&&(A={hass:t,store:this.host.lib.store}),e===void 0||t===void 0||n===void 0||i===void 0){this.leavePage();return}let s={hass:t,store:this.host.lib.store,item:n,kind:this.host.previewKind};e.device=Be(s.kind);let a=ye.get(e);a===void 0&&(a=new je(i,e,s),ye.set(e,a)),a.env=s,a!==this.page&&(this.leavePage(),this.said.clear(),this.page=a,a.auto.hold=()=>this.holding(),a.auto.ask=()=>this.mustAsk()&&this.ask(),a.auto.onState=()=>{a.auto.state==="saved"&&this.unsay(),this.host.requestUpdate()},a.onEnd=r=>this.ended(r))}detach(){this.writeTyped(),ee===this&&(ee=void 0),this.leavePage(),this.after=void 0,this.stopMenus?.(),this.stopMenus!==void 0&&(x.onStep=void 0),this.stopMenus=void 0,D.hold=void 0,D.onState=void 0}writeTyped(){this.host.writeTypedName()}leavePage(){let e=this.page;this.page=void 0,e!==void 0&&(e.auto.hold=void 0,e.auto.ask=void 0,e.auto.onState=void 0,e.onEnd=void 0,e.auto.state==="asking"&&e.auto.changed())}holding(){let{draft:e,gesture:t,scrub:n,selectedTileId:i}=this.host;return t!==void 0||n.active||e?.inRun===!0&&ri(this.host.renderRoot)?!0:i!==void 0&&this.speakerWarning()?.tiles.some(s=>it(s.tile.id,i))===!0}get state(){let e=this.page?.auto.state??"saved",t=this.host.nameTyped?"editing":"saved";return di.find(n=>n===e||n===D.state||n===t)??"saved"}get words(){let e=this.page?.last,t=this.state==="refused"&&e!==void 0?we(e,this.host.previewKind)?.text:void 0;return lt(this.state,t)}speakerWarning(){let{draft:e,recordKey:t}=this.host;if(!(e?.dirty!==!0||t===void 0||Dn.has(t)))return Nt(e.document,this.host.context.voiceDefaults,e.base)}mustAsk(){return this.speakerWarning()!==void 0}ask(){return this.host.saveAsk=!0,this.host.requestUpdate(),!0}answered(e){let t=this.host.recordKey;t!==void 0&&Dn.add(t),this.host.saveAsk=!1;let n=this.after;this.after=void 0,e&&(n===void 0?this.now(!0):this.go(n))}async now(e=!1){if(this.follow(),this.host.writeTypedName(),this.host.gesture!==void 0)return;if(!e&&this.mustAsk()){this.ask();return}this.said.clear();let t=this.page,n=t!==void 0&&(this.host.draft?.dirty===!0||this.host.draft?.saving===!0);return t!==void 0&&n&&await t.auto.now(),x.dirty&&await D.now(),n?t.last:void 0}go(e){if(this.follow(),this.host.writeTypedName(),this.mustAsk()){this.after=e,this.ask();return}let t=ne();t===void 0?e():t.then(e,e)}wake(){this.page?.auto.wake(),D.wake()}menusMoved(){this.host.requestUpdate(),D.state==="trouble"&&be!==void 0?this.say({kind:"warn",text:be}):D.state==="saved"&&!x.dirty&&this.host.note===void 0&&this.say({kind:"ok",text:"The quick menu is saved. It reaches its devices the next time they check."})}ended(e){let t=this.host.draft;e.ok&&this.unsay(),this.host.pageSaved(e);let n=this.news(),i=li(e)?void 0:we(e,this.host.previewKind);i!==void 0&&e.code==="unauthorized"&&(i={...i,action:this.copyAction}),n!==void 0&&this.say(n),i!==void 0&&!(n!==void 0&&i.kind==="ok")&&this.say(n===void 0?i:{...n,kind:i.kind,text:`${n.text} ${i.text}`}),t!==void 0&&this.host.requestUpdate()}unsay(){this.mine!==void 0&&this.host.note===this.mine&&this.mine.kind==="err"&&(this.host.note=void 0)}get copyAction(){return{label:"Make a copy",run:()=>{this.host.note=void 0,this.host.openCopy()}}}notYours(){let e=dt(this.host.previewKind);this.said.has(e)||this.host.note!==void 0||this.say({kind:"warn",text:e,action:this.copyAction})}say(e){e.action===void 0&&this.said.has(e.text)||(this.said.add(e.text),this.mine=e,this.host.note=e)}cameIn(e){let t=this.news();t!==void 0?this.say(t):e&&this.say({kind:"ok",text:"Changes made somewhere else came in. Yours are kept."})}news(){let e=this.host.draft;if(e===void 0)return;let t=e.takeMergeNews(),n=ct(t,i=>this.nameOf(i));if(n!==void 0)return t.clashes.length===0?{kind:"warn",text:n}:{kind:"warn",text:n,action:{label:"Use theirs",run:()=>this.useTheirs(t.clashes)}}}nameOf(e){let t=Je(this.host.draft?.document??{schemaVersion:1,pages:[]}),n=t.flatMap(s=>W(s)).find(s=>_(s)&&s.id===e),i=n===void 0?"":et(n,this.host.hass?.states,t);return i===""?"A tile":i}useTheirs(e){let t=this.host.draft;if(t===void 0)return;t.endCoalesce();let n=ln(t.document,rt(t.document,e),t.device);this.host.note=this.host.edit(n)?this.undoable("Theirs is used now."):{kind:"ok",text:"That was changed again meanwhile."}}putBack(){this.host.across("putBack",()=>{this.host.draft?.putBack()===!0&&(this.host.note=this.undoable("Back to how it was when you opened it."),this.host.requestUpdate())})}undoable(e){return{kind:"ok",text:e,action:{label:"Undo",run:()=>{this.host.note=void 0,this.host.undo()}}}}};function li(o){return o.ok?o.alreadySaved===!0:In(o)!=="refused"}var I={title:"Earlier versions",hint:"How this page was before each time it was changed",none:"No earlier versions yet. They appear here after you change the page.",use:"Use this version",back:"The page is back to how it was.",unsaved:"Your last change is not saved yet. Try again when it is.",gone:"This version is not kept any more."};function On(o,e=Date.now(),t){let n=new Date(o*1e3),i=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime(),s=Math.round((i(new Date(e))-i(n))/864e5),a=n.getFullYear()===new Date(e).getFullYear();return`Before ${s===0?"today":s===1?"yesterday":n.toLocaleDateString(t,{month:"short",day:"numeric",...a?{}:{year:"numeric"}})}, ${n.toLocaleTimeString(t,{hour:"numeric",minute:"2-digit"}).replace(/\s/g,"\xA0")}`}function Ln(o){return o===null||o===""?"Changed in Home Assistant":`Changed on ${o}`}var ci="dialog.lib-versions",Wn={watch:[112,136],iphone:[84,176],ipad:[172,124]},pi={watch:[220,268],iphone:[188,380],ipad:[440,310]},ui=3,En=class{constructor(e,t){this.host=e;this.input=t;e.addController(this)}hostUpdated(){if(this.at===void 0)return;let t=this.host.renderRoot?.querySelector?.(ci);t&&!t.open&&typeof t.showModal=="function"&&t.showModal(),this.focusNext!==void 0&&(t?.querySelector(this.focusNext)?.focus(),this.focusNext=void 0)}hostDisconnected(){this.at=void 0}get open(){return this.at!==void 0}async openPage(e){let t={page:e,pages:new Map,busy:!1};if(this.set(t),!await An(e.id))return this.fail(t,I.unsaved);let{hass:n}=this.input();if(n!==void 0)try{let{versions:i}=await pt(n,e.id);if(this.at?.page!==e)return;this.set({...this.at,versions:i}),await Promise.all(i.map(s=>this.read(n,e,s.id)))}catch(i){this.fail(t,U(i))}}async read(e,t,n){let i=null;try{let s=await ut(e,t.id,n);i=Rn(s.page,t.kind).pages[0]??null}catch{}this.at?.page===t&&this.set({...this.at,pages:new Map(this.at.pages).set(n,i)})}fail(e,t){this.at?.page===e.page&&this.set({...this.at,busy:!1,problem:t})}close(){this.at===void 0||this.at.busy||(this.at=void 0,this.host.requestUpdate())}show(e){let t=this.at;if(t===void 0||t.busy)return;this.focusNext=e!==void 0?".pv-use":t.large===void 0?void 0:`[data-version="${t.large}"]`;let{large:n,problem:i,...s}=t;this.set(e===void 0?s:{...s,large:e})}async use(){let e=this.at,{store:t}=this.input();if(e===void 0||e.busy||e.large===void 0||t===void 0)return;let{problem:n,...i}=e;this.set({...i,busy:!0});let{page:s,large:a}=e,r=await this.goBack(t,s,a);if(typeof r=="string")return this.fail(e,r);this.at=void 0,this.host.requestUpdate();let{undo:d}=r;if(d===null)return Lt(I.back);Ot({text:I.back,undo:async()=>{if(!await An(s.id))return Me(I.unsaved);let p=await this.goBack(t,s,d);return typeof p=="string"?Me(p):void 0}})}async goBack(e,t,n){let i=We({kind:"pages",id:t.id}),s=F(i)?.base,a=await e.restorePage(t.id,n);if(!a.ok)return a.code==="not_found"?I.gone:a.text;let r=Rn(a.reply.page,t.kind),d=pn(i,r,a.reply.revision,s);return this.input().wentBack?.(t.id,r,a.reply.revision),d!==void 0&&F(i)?.apply(d),this.host.requestUpdate(),a.reply}render(){let e=this.at;if(e===void 0)return h;let{title:t}=I,n=e.versions?.find(i=>i.id===e.large);return l`<dialog class="new-dialog lib-new lib-versions" aria-label=${`${t} of ${e.page.name}`} @close=${()=>this.shut()}
      @cancel=${i=>{i.preventDefault(),n===void 0?this.close():this.show(void 0)}}>
      <div class="lib-new-form">
        <div class="new-head"><h2>${t}</h2><span class="pv-name">${e.page.name}</span>
          <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${e.busy} @click=${()=>this.close()}>${w("close")}</button></div>
        ${n===void 0?this.renderList(e):this.renderLarge(e,n)}
      </div>
    </dialog>`}renderList(e){let{versions:t}=e,n=hi(e.page.kind);return e.problem!==void 0&&t===void 0?l`<div class="new-body pv-body pv-empty"><p role="alert">${e.problem}</p></div>`:t?.length===0?l`<div class="new-body pv-body pv-empty"><span class="pv-none" aria-hidden="true">${w("undo")}</span><p>${I.none}</p></div>`:l`<div class="new-body pv-body" aria-busy=${t===void 0?"true":"false"}>
      <p class="pv-hint">${I.hint}. Pick one to see it large.</p>
      <div class="pv-grid" style=${n}>${t===void 0?Array.from({length:ui},()=>l`<div class="pv-card waiting" aria-hidden="true"><span class="pv-pic"></span><span class="pv-when"></span><span class="pv-by"></span></div>`):pe(t,i=>i.id,i=>{let s=e.pages.get(i.id);return l`<button type="button" class="pv-card" data-version=${i.id} ?disabled=${s===null} title=${s===null?I.gone:h} @click=${()=>this.show(i.id)}>
            <span class="pv-pic ${s===void 0?"waiting":""}" aria-hidden="true">${s===void 0?h:s===null?w("close"):this.picture(e,s,Wn)}</span>
            <span class="pv-when">${On(i.until)}</span><span class="pv-by">${Ln(i.by)}</span>
          </button>`})}</div>
    </div>`}renderLarge(e,t){let n=e.pages.get(t.id);return l`<div class="new-body pv-body pv-one">
        <span class="pv-large">${n==null?h:this.picture(e,n,pi)}</span>
        <div class="pv-words">
          <h3>${On(t.until)}</h3>
          <p>${Ln(t.by)}</p>
          <p class="pv-hint">The page as it is now is kept as an earlier version too, so you can always come back to it.</p>
          ${e.problem===void 0?h:l`<p class="lt-line err" role="alert">${e.problem}</p>`}
        </div>
      </div>
      <div class="new-foot">
        <button type="button" class="lib-new-btn pv-all" ?disabled=${e.busy} @click=${()=>this.show(void 0)}>${w("left")}<span>All versions</span></button>
        <span class="new-count"></span>
        <button type="button" class="lib-new-btn primary pv-use" ?disabled=${e.busy||!n} @click=${()=>{this.use()}}>${e.busy?"Putting it back\u2026":I.use}</button>
      </div>`}picture(e,t,n){let{kind:i}=e.page,s=this.input().picture(t,i,...n[i]);return l`<span class="pv-screen ${i}">${s}</span>`}set(e){this.at=e,this.host.requestUpdate()}shut(){this.at!==void 0&&(this.at=void 0,this.host.requestUpdate())}};function hi(o){return`--pv-h:${Wn[o][1]}px`}function Rn(o,e){return ae({schemaVersion:1,pages:[o]},e)}async function An(o){let e=()=>F(We({kind:"pages",id:o}))?.dirty===!0;return e()&&await ne(),!e()}var Us=q`
  dialog.lib-new.lib-versions { width: min(660px, calc(100vw - 32px)); }
  .lib-versions .lib-new-form { height: min(560px, calc(100dvh - 34px)); }
  .lib-versions p, .lib-versions h3 { margin: 0; font-size: 13.5px; font-weight: 400; line-height: 1.45; }
  .lib-versions .new-head h2 { flex: none; }
  .pv-name { flex: 1; min-width: 0; font-size: 12px; color: var(--wa-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .lib-versions .pv-hint { font-size: 12.5px; color: var(--wa-muted); }
  .lib-new .new-body.pv-empty { align-items: center; justify-content: center; gap: 12px; text-align: center; color: var(--wa-muted); }
  .pv-none { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; background: var(--wa-hover); }
  .pv-none svg { width: 20px; height: 20px; }
  .pv-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(182px, 100%), 1fr)); gap: 10px; }
  .pv-card {
    display: flex; flex-direction: column; align-items: center; gap: 2px; min-width: 0; box-sizing: border-box; padding: 14px 10px 12px;
    border: 1px solid var(--wa-line); border-radius: 14px; background: var(--wa-raised, var(--wa-card)); color: var(--wa-ink);
    font: inherit; text-align: center; cursor: pointer; transition: border-color .12s ease-out, background-color .12s ease-out;
  }
  .pv-card:hover:not(:disabled, .waiting) { border-color: var(--wa-line-strong); background: var(--wa-hover); }
  .pv-card:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .pv-card:disabled { cursor: default; color: var(--wa-muted); }
  .pv-card.waiting { cursor: default; }
  .pv-pic { display: flex; align-items: center; justify-content: center; height: calc(var(--pv-h) + 10px); margin-bottom: 8px; color: var(--wa-muted); }
  .pv-pic > svg { width: 18px; height: 18px; }
  .pv-pic.waiting, .waiting > .pv-pic { width: 104px; border-radius: 22px; background: var(--wa-hover); }
  .pv-when { font-size: 13px; font-weight: 600; line-height: 1.35; }
  .pv-by { max-width: 100%; font-size: 12px; line-height: 1.35; color: var(--wa-muted); overflow-wrap: anywhere; }
  .waiting > .pv-when, .waiting > .pv-by { height: 1.35em; }
  /* A watch is drawn in its case, an iPhone's page as the screen it is. */
  .pv-screen { display: flex; }
  .pv-screen.watch { padding: 5px; border-radius: 28px; background: #000; box-shadow: 0 0 0 2px var(--wa-line-strong); overflow: hidden; }
  .pv-screen.watch .lr-pic { border: 0; box-shadow: none; }
  .pv-large .pv-screen.watch { padding: 9px; border-radius: 52px; box-shadow: 0 0 0 3px var(--wa-line-strong); }
  .lib-new .new-body.pv-one { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 26px; padding: 18px 26px; }
  .pv-words { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
  .lib-versions .pv-words h3 { font-size: 17px; font-weight: 600; line-height: 1.3; letter-spacing: normal; text-transform: none; color: var(--wa-ink); }
  .lib-versions .pv-words .pv-hint { margin-top: 6px; }
  .pv-all svg { width: 13px; height: 13px; }
  @media (max-width: 560px) {
    .lib-versions .lib-new-form { height: calc(100dvh - 34px); }
    .pv-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .lib-new .new-body.pv-one { grid-template-columns: minmax(0, 1fr); justify-items: center; align-content: start; gap: 16px; padding: 16px; }
    .pv-words { text-align: center; }
  }
`;var fi="dialog.lib-share-page";function gi(o,e){try{let t=URL.createObjectURL(new Blob([o],{type:"application/json"})),n=document.createElement("a");return n.href=t,n.download=e,document.body.append(n),n.click(),n.remove(),setTimeout(()=>URL.revokeObjectURL(t),1e4),!0}catch{return!1}}function Gs(o,e){let t=async s=>{let a=s.currentTarget.closest("dialog")?.querySelector("textarea.sp-text"),r=!1;if(navigator.clipboard?.writeText!==void 0)try{await navigator.clipboard.writeText(o.text),r=!0}catch{}if(!r&&a){a.focus(),a.select(),a.setSelectionRange(0,a.value.length);try{r=document.execCommand("copy")}catch{r=!1}}r||(r=await mn(o.text)),e.onSaid(r?{kind:"ok",text:"Copied. Send it to them."}:{kind:"err",text:"The browser did not copy it. Use Download instead."})},n=()=>{let s=gi(o.text,o.fileName);e.onSaid(s?{kind:"ok",text:`Saved as ${o.fileName}.`}:{kind:"err",text:"The browser did not save it. Use Copy instead."})},i=o.entities===1?"1 entity":`${o.entities} entities`;return l`<dialog class="new-dialog lib-new lib-share-page" aria-label="Share page" @close=${()=>e.onClose()}
    @cancel=${s=>{s.preventDefault(),e.onClose()}}>
    <div class="lib-new-form">
      <div class="new-head">
        <h2>Share ${o.name}</h2>
        <span class="spacer"></span>
        <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" @click=${()=>e.onClose()}>${w("close")}</button>
      </div>
      <div class="new-body">
        <p class="sp-lead">Send this text or file to the other person. In Pages they pick New page, then Paste a page.</p>
        <textarea class="sp-text" readonly spellcheck="false" aria-label="Shared page text" .value=${o.text}
          @focus=${s=>s.target.select()}></textarea>
        <p class="sp-note">It has the page's tiles and the ids and names of its ${i}. It has no states, no photos and nothing else from your home.</p>
        ${o.said===void 0?h:l`<p class="lt-line ${o.said.kind==="ok"?"ok":"err"}" role="status">${o.said.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count"></span>
        <button type="button" class="lib-new-btn" @click=${n}>${w("download")} Download</button>
        <button type="button" class="lib-new-btn primary" @click=${s=>{t(s)}}>Copy text</button>
      </div>
    </div>
  </dialog>`}function Ys(o){let e=o?.querySelector?.(fi);e&&!e.open&&typeof e.showModal=="function"&&e.showModal()}var Qs=q`
  .lib-share-page .sp-lead, .lib-share-page .sp-note { margin: 0; font-size: 12.5px; line-height: 1.4; color: var(--wa-muted); }
  .lib-share-page .sp-text {
    width: 100%; box-sizing: border-box; height: 180px; resize: vertical; padding: 8px; border-radius: 9px;
    border: 1px solid var(--wa-line-strong); font: 11.5px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--wa-ink);
    background: var(--wa-input, var(--wa-field));
  }
  .lib-share-page .lib-new-btn svg { width: 14px; height: 14px; vertical-align: -2px; }
`;var mi="These become two pages. A change to one never reaches the other.",ro="Make a copy needs the page on two devices or more: one keeps it, the others get the copy.",vi="dialog.lib-copy";function lo(o,e){let t=e.filter(n=>o.some(i=>m(i,n.ownerId)));return[...t.filter(n=>n.kind==="watch"),...t.filter(n=>n.kind==="iphone")]}function yi(o){return`${o} (copy)`}function co(o,e,t,n=[],i=!1){let s=t.filter(a=>n.some(r=>m(r,a.ownerId))).map(a=>a.ownerId);return{itemId:o,name:e,owners:s,busy:!1,copyName:yi(e),...i?{others:i}:{}}}function po(o,e,t,n){let i=n?e.filter(r=>m(r.ownerId,t)||o.owners.some(d=>m(d,r.ownerId))).map(r=>r.ownerId):o.owners.filter(r=>!m(r,t)),{note:s,...a}=o;return{...a,owners:i}}function Kn(o,e){if(o.owners.length===0)return"Tick the devices that get the copy.";if(o.others!==!0&&e.length>0&&e.every(t=>o.owners.some(n=>m(n,t.ownerId))))return`Leave ${o.name} on at least one device. To change it everywhere, just edit it.`;if(o.copyName.trim()==="")return"Give the copy a name."}function Nn(o,e){return(o??[]).map(t=>{let n=e.find(i=>m(i.ownerId,t.owner_id))?.name;return n===void 0?t.what:`${n}: ${t.what}`})}function bi(o,e){return`${o.name} is on ${yt(o.devices)} now. ${e} stays on the other devices.`}async function uo(o,e,t,n){let i=Kn(e,t);if(i!==void 0)return{...e,note:{kind:"warn",text:i}};let s=e.copyName.trim(),a=await o.forkPage(e.itemId,e.owners,s);if(!a.ok)return{...e,busy:!1,note:{kind:"err",text:`Not copied. ${a.text}`}};let r=a.reply,{note:d,...p}=e;return{...p,busy:!1,done:{itemId:r.item_id,name:s,devices:t.filter(c=>e.owners.some(f=>m(f,c.ownerId))).map(c=>c.name),rewritten:Nn(r.rewritten,n),kept:Nn(r.kept,n)}}}function wi(o,e,t){let n=(i,s)=>{let a=e.filter(r=>Ve(r)===i);return a.length===0?h:l`<div class="lib-copy-group" role="group" aria-label=${s}>
      <span class="lib-copy-kind">${w(ie(i))}<span>${s}</span></span>
      ${a.map(r=>{let d=o.owners.some(p=>m(p,r.ownerId));return l`<label class="lib-copy-dev">
          <input type="checkbox" .checked=${V(d)} ?disabled=${o.busy}
            @change=${p=>t.onTick(r.ownerId,p.target.checked)} />
          <span>${r.name}</span>
        </label>`})}
    </div>`};return l`${n("watch","Watches")}${n("iphone",ze("iPhones","Phones"))}${n("ipad","iPads")}`}function ho(o,e,t){let n=o.done,i=Kn(o,e);return l`<dialog class="new-dialog lib-new lib-copy" aria-label="Make a copy" @close=${()=>t.onClose()}
    @cancel=${s=>{s.preventDefault(),o.busy||t.onClose()}}>
    <form class="lib-new-form" @submit=${s=>{s.preventDefault(),n===void 0&&i===void 0&&!o.busy&&t.onMake()}}>
      <div class="new-head">
        <h2>Make a copy of ${o.name}</h2>
        <span class="spacer"></span>
        <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${o.busy} @click=${()=>t.onClose()}>${w("close")}</button>
      </div>
      ${n===void 0?l`<div class="new-body">
        <section class="new-step step-name">
          <div class="new-step-head"><span class="new-step-title">For which devices?</span>
            <span class="new-step-hint">They get the copy. The others keep ${o.name}.</span></div>
          ${wi(o,e,t)}
        </section>
        <section class="new-step step-copy-name">
          <div class="new-step-head"><span class="new-step-title">Name of the copy</span></div>
          <input type="text" class="new-name" .value=${V(o.copyName)} maxlength="80" aria-label="Name of the copy"
            ?disabled=${o.busy} @input=${s=>t.onName(s.target.value)} />
        </section>
        <p class="lib-copy-warn">${mi} Anything on those devices that opened ${o.name} (menu slots, complications, page links) opens the copy.</p>
        ${o.note===void 0?h:l`<p class="lt-line ${o.note.kind}" role="status">${o.note.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count">${i??`${o.copyName.trim()}, for ${o.owners.length===1?"1 device":`${o.owners.length} devices`}.`}</span>
        <button type="button" class="lib-new-btn" ?disabled=${o.busy} @click=${()=>t.onClose()}>Cancel</button>
        <button type="submit" class="lib-new-btn primary lib-copy-make" ?disabled=${i!==void 0||o.busy}
          title=${i??"Make the copy"}>${o.busy?"Copying\u2026":"Make a copy"}</button>
      </div>`:l`<div class="new-body lib-copy-done" role="status">
        <p class="lib-copy-said">${bi(n,o.name)}</p>
        ${n.rewritten.length===0?l`<p class="lib-copy-none">Nothing on those devices opened ${o.name}, so nothing else changed.</p>`:l`<p class="lib-copy-lead">Now open the copy:</p><ul class="lib-copy-list">${n.rewritten.map(s=>l`<li>${s}</li>`)}</ul>`}
        ${n.kept.length===0?h:l`<p class="lib-copy-lead">Still open ${o.name}, because another device shares the page they sit on:</p>
          <ul class="lib-copy-list">${n.kept.map(s=>l`<li>${s}</li>`)}</ul>`}
      </div>
      <div class="new-foot">
        <span class="new-count"></span>
        ${t.onOpen===void 0?h:l`<button type="button" class="lib-new-btn lib-copy-open" @click=${()=>t.onOpen?.(n.itemId)}>Open the copy</button>`}
        <button type="button" class="lib-new-btn primary lib-copy-done-btn" @click=${()=>t.onClose()}>Done</button>
      </div>`}
    </form>
  </dialog>`}var fo=q`
  .lib-copy .new-step.step-copy-name { background: none; }
  .lib-copy-group { display: flex; flex-direction: column; gap: 4px; }
  .lib-copy-kind { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; font-weight: 600; color: var(--wa-muted); }
  .lib-copy-kind svg { width: 13px; height: 13px; }
  .lib-copy-dev { display: flex; align-items: center; gap: 8px; font-size: 13px; padding: 2px 0 2px 2px; cursor: pointer; }
  .lib-copy-dev input { margin: 0; accent-color: var(--wa-accent); }
  .lib-copy-warn { margin: 0; font-size: 12.5px; line-height: 1.45; color: var(--wa-ink); }
  .lib-copy-done p { margin: 0; font-size: 13px; line-height: 1.45; }
  .lib-copy-lead { color: var(--wa-muted); }
  .lib-copy-none { color: var(--wa-muted); }
  .lib-copy-list { margin: 0; padding-left: 18px; font-size: 12.5px; line-height: 1.5; }
`;function go(o){let e=o?.querySelector?.(vi);e&&!e.open&&typeof e.showModal=="function"&&e.showModal()}export{kn as a,Qn as b,$n as c,ji as d,ei as e,x as f,Ms as g,ne as h,qn as i,I as j,En as k,Us as l,Gs as m,Ys as n,Qs as o,ro as p,lo as q,co as r,po as s,uo as t,ho as u,fo as v,go as w};
