import{a as F,b as he}from"./stacks-chunk-D476LQBA.js";import{d as K,e as ge,f as ue}from"./stacks-chunk-HY3B37QT.js";import{D as ye}from"./stacks-chunk-7HDJR5SL.js";import{O as E}from"./stacks-chunk-UYCDPPBU.js";import{gb as de}from"./stacks-chunk-3J6MTBSF.js";import{S as se,W as le}from"./stacks-chunk-B34DQ55J.js";import{e as ce,g as pe}from"./stacks-chunk-UMB76AQQ.js";import{k as re,l as ae}from"./stacks-chunk-XLCZDBDC.js";import{a as W}from"./stacks-chunk-XEJMJQGE.js";import{jh as f,pf as U,qf as Y}from"./stacks-chunk-K2MEWA5K.js";import{X as g,aa as ne,da as ie,ea as oe}from"./stacks-chunk-PVNC3ZZH.js";import{d as y,g as $}from"./stacks-chunk-2RUQLPIV.js";import{c as Z,v as ee,x as te}from"./stacks-chunk-ED3VSPPM.js";import{Ac as J,Ec as B,Kc as X,Nc as Q,Qc as V,Vc as D,Zc as L,l as q,mc as h,pc as m,qc as G,rc as O,yc as b,zc as w}from"./stacks-chunk-U3HBQY7J.js";import{b as v,f as c,i as u}from"./stacks-chunk-LCNNL3CX.js";var fe=12;function N(t){return t==="watch"?"iphone":"watch"}function gt(t,e){return`Copy to my ${y(t,e)}`}function Ne(t){return t.map(({name:e,reason:n})=>({name:e,why:/\bpage\b/.test(n)?"page":"tile"}))}function P(t,e,n){let i=y(e,n),r=(o,a,s)=>{let l=t.filter(p=>p.why===o).map(p=>p.name);return l.length===0?[]:[`Left out: ${$(l)}. ${l.length===1?a:s}`]};return[...r("tile",`The ${i} cannot show it.`,`The ${i} cannot show them.`),...r("page",`The ${i} does not have the page it opens.`,`The ${i} does not have the pages they open.`)]}var me=new Set(["divider","spacer","designer"]);function _e(t,e,n){if(me.has(w(b(t))))return{colSpan:e,rowSpan:n};let i=Math.max(e,2),r=Math.max(n,2),o=typeof t.tileControl=="string"?t.tileControl:void 0;if(F(o,i,r))return{colSpan:i,rowSpan:r};let a;for(let s=i;s<=fe;s++)for(let l=r;l<=Math.max(r,5);l++)F(o,s,l)&&(a===void 0||s*l<a.colSpan*a.rowSpan)&&(a={colSpan:s,rowSpan:l});return a??{colSpan:i,rowSpan:r}}function Re(t,e){return t.row<e.row+e.rowSpan&&e.row<t.row+t.rowSpan&&t.col<e.col+e.colSpan&&e.col<t.col+t.colSpan}function Ae(t,e){let n=a=>a.sort((s,l)=>s.place.row-l.place.row||s.place.col-l.place.col),i=[];for(let{place:a,tile:s}of n(t.map(l=>({place:{...D(l)},tile:l})))){for(Object.assign(a,_e(K(s,e),a.colSpan,a.rowSpan)),a.col=Math.max(0,Math.min(a.col,fe-a.colSpan));;){let l=i.filter(p=>Re(p.place,a));if(l.length===0)break;a.row=Math.min(...l.map(p=>p.place.row+p.place.rowSpan))}i.push({place:a,tile:s})}let r=new Set(i.flatMap(({place:a})=>Array.from({length:a.rowSpan},(s,l)=>a.row+l))),o=new Map([...r].sort((a,s)=>a-s).map((a,s)=>[a,s]));return n(i).map(({place:a,tile:s})=>({...s,gridCol:a.col,gridRow:o.get(a.row),colSpan:a.colSpan,rowSpan:a.rowSpan}))}function be(t,e,n,i){if(!B(t,e))return"tile";let r=b(t),o=w(r)==="page"||w(r)==="show_page"?J(r):void 0;if(!(o===void 0||i!==void 0&&g(o,i)))return n.hasPage?.(o)===!1?"page":void 0}function _(t,e){let n=(e.nameOf??(i=>V(i)))(t).trim();return n===""?X(w(b(t))):n}function T(t,e,n={}){if(!Array.isArray(t.items))return{page:t,leftOut:[]};let i=[],r=[];for(let o of m(t)){let a=be(o,e,n,G(t));a===void 0?r.push(o):i.push({name:_(o,n),why:a})}return{page:{...t,items:Ae(r,t)},leftOut:i}}function C(t,e,n){return e.filter(i=>i.kind===t&&n?.(i.ownerId)!==!0)}function we(t,e,n){return{what:"page",itemId:t.id,name:t.name,kind:e,owners:n.slice(0,1).map(i=>i.ownerId),busy:!1}}function ve(t,e,n,i){let{note:r,...o}=t;return{...o,owners:e.filter(a=>g(a.ownerId,n)?i:t.owners.some(s=>g(s,a.ownerId))).map(a=>a.ownerId)}}function R(t,e,n){if(!(t.owners.length>0||n))return e.length===0?"Only a Home Assistant administrator can make a page no device has.":"Tick a device for the copy."}async function ke(t,e,n,i){let r=R(e,C(e.kind,n),i);if(r!==void 0)return{...e,busy:!1,note:{kind:"warn",text:r}};let o=await t.copyToKind(e.itemId,e.kind,{ownerIds:e.owners});if(!o.ok)return{...e,busy:!1,note:{kind:"err",text:`Not copied. ${o.text}`}};let{note:a,...s}=e,l=n.filter(d=>e.owners.some(k=>g(k,d.ownerId))).map(d=>d.name),p=y(e.kind,n);return{...s,busy:!1,done:{itemId:o.reply.id,said:`${e.name} is now ${p==="iPhone"?"an":"a"} ${p} page too${l.length===0?", on no device yet":`, on ${$(l)}`}.`,leftOut:P(Ne(o.reply.left_out??[]),e.kind,n)}}}function S(t,e){return m(t).filter(n=>e.some(i=>Z(i,n.id)))}var Me=new Set(["divider","spacer","template","designer","point_control","multicam","music_hub"]);function xe(t,e){let n=b(e);return!Me.has(w(n))&&m(t).some(i=>b(i).toUpperCase()===n.toUpperCase())}function je(t,e,n,i,r={}){let o={page:n,added:[],there:0,leftOut:[]};for(let a of S(t,e)){let s=be(a,i,r);if(s!==void 0){o.leftOut.push({name:_(a,r),why:s});continue}if(xe(o.page,a)){o.there+=1;continue}let{groupId:l,...p}=K(a,t),d=te({...p,...He(p,i)});o.page=ee(o.page,ue(d,o.page),!0),o.added.push(String(d.id))}return o}function He(t,e){let n=D(t),i=w(b(t));return me.has(i)?{colSpan:n.colSpan,rowSpan:n.rowSpan}:he({id:"",kind:i,control:de(t)},e)}function ze(t,e){let n=e.filter(r=>t.some(o=>g(o,r.ownerId)));if(n.length===0)return"Not shown yet";if(n.length===1)return n[0].name;let i=n.every(r=>r.kind==="watch")?"watches":n.every(r=>r.kind==="iphone")?`${y("iphone",n)}s`:"devices";return`On ${n.length} ${i}`}function $e(t,e,n,i){return ie(t,e).filter(r=>!h(r.item.dynamicConfig)&&r.item.mapPage!==!0).map(r=>{let o=n.length>0&&n.every(a=>xe(r.item,a));return{itemId:r.id,name:r.name,off:o,where:o?"Already there":ze(r.owners,i)}})}var Ue=4;async function Pe(t,e,n,i,r,o={}){try{for(let a=Ue;;a--){let s=await t.readItem("pages",i),l=Array.isArray(s.document.pages)?s.document.pages:[],p=l.find(h);if(p===void 0)return{ok:!1,text:"That page is gone."};let d=je(e,n,p,r,o),k=s.name??(typeof p.name=="string"?p.name:"the page"),z={ok:!0,itemId:i,pageName:k,added:d.added,there:d.there,leftOut:d.leftOut};if(d.added.length===0)return z;try{return await t.saveItem("pages",i,s.revision,{...s.document,pages:l.map(x=>x===p?d.page:x)}),z}catch(x){if(ae(x)!=="conflict"||a<=1)throw x}}}catch(a){return{ok:!1,text:re(a)}}}function Te(t,e={}){return t.length===1?_(t[0],e):`${t.length} tiles`}function Oe(t,e){let n=t.added.length;return n===0?t.there>0?`${t.pageName} has ${t.there===1?"it":"them"} already.`:`Nothing went to ${t.pageName}.`:t.there>0||t.leftOut.length>0?`${n} ${n===1?"tile is":"tiles are"} on ${t.pageName} too.`:`${e} ${n===1?"is":"are"} on ${t.pageName} too.`}function Ce(t,e){return n=>ne(t,e,n)!==void 0}var Ye="dialog.lib-copy-kind";function qe(t){return`${t==="iPhone"?"an":"a"} ${t}`}var Se=class{constructor(e,n){this.host=e;this.input=n;e.addController(this)}hostUpdated(){if(this.form===void 0)return;let n=this.host.renderRoot?.querySelector?.(Ye);n&&!n.open&&typeof n.showModal=="function"&&n.showModal()}hostDisconnected(){this.form=void 0}get open(){return this.form!==void 0}openPage(e){let n=this.input(),i=N(oe(e,n.devices));this.form=we(e,i,C(i,n.devices,n.locked));let r=T(e.item,i,this.options(n,i));this.seen={page:r.page,leftOut:P(r.leftOut,i,n.devices)},this.host.requestUpdate()}openTiles(e,n,i){i.length!==0&&(this.form={what:"tiles",page:e,tileIds:[...i],kind:N(n),busy:!1},this.seen=void 0,this.host.requestUpdate())}close(){this.form===void 0||this.form.busy||(this.form=void 0,this.seen=void 0,this.host.requestUpdate())}render(){let e=this.form;if(e===void 0)return u;let n=this.input(),i=e.what==="page"?`Copy ${e.name} to ${qe(y(e.kind,n.devices))}`:`Copy ${this.tilesName(e,n)} to which ${y(e.kind,n.devices)} page?`;return c`<dialog class="new-dialog lib-new lib-copy-kind" aria-label=${i} @close=${()=>this.shut()}
      @cancel=${r=>{r.preventDefault(),this.close()}}>
      <div class="lib-new-form">
        <div class="new-head"><h2>${i}</h2><span class="spacer"></span>
          <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${e.busy} @click=${()=>this.close()}>${f("close")}</button></div>
        ${e.done!==void 0?this.renderDone(e.done,n):e.what==="page"?this.renderPage(e,n):this.renderTiles(e,n)}
      </div>
    </dialog>`}renderPage(e,n){let i=C(e.kind,n.devices,n.locked),r=y(e.kind,n.devices),o=R(e,i,n.admin),a=e.kind==="watch",s=this.seen===void 0?void 0:n.picture?.(this.seen.page,e.kind,a?132:112);return c`<div class="new-body ck-page">
        ${s===void 0?u:c`<div class="ck-pic ${a?"watch":""}">${s}</div>`}
        <div class="ck-words">
          <p>You get a new ${r} page with the same tiles, arranged for the ${a?"small":"bigger"} screen.</p>
          <p>After that they are two pages. A change to one never touches the other.</p>
          ${(this.seen?.leftOut??[]).map(l=>c`<p class="ck-left">${l}</p>`)}
          ${i.length===0?c`<p class="ck-left">Your home has no ${r} that can take it yet. The copy waits in your pages.</p>`:c`<div class="ck-devs" role="group" aria-label="Show it on">${ce(i.map(l=>({ownerId:l.ownerId,name:l.name,kind:l.kind,color:n.colorOf?.(l.ownerId),on:e.owners.some(p=>g(p,l.ownerId)),title:`Show the copy on ${l.name}`,busy:e.busy}))).map(l=>pe(l,(p,d)=>this.set(ve(e,i,p,d))))}</div>`}
          ${e.note===void 0?u:c`<p class="lt-line ${e.note.kind}" role="alert">${e.note.text}</p>`}
        </div>
      </div>
      <div class="new-foot">
        <span class="new-count">${o??u}</span>
        <button type="button" class="lib-new-btn" ?disabled=${e.busy} @click=${()=>this.close()}>Cancel</button>
        <button type="button" class="lib-new-btn primary ck-make" ?disabled=${e.busy||o!==void 0||n.store===void 0}
          title=${o??"Make the copy"} @click=${()=>{this.makePage(e)}}>${e.busy?"Copying\u2026":"Make the copy"}</button>
      </div>`}async makePage(e){let n=this.input();if(n.store===void 0||e.busy)return;let i={...e,busy:!0};this.set(i);let r=await ke(n.store,e,n.devices,n.admin);this.form===i&&this.set(r)}renderTiles(e,n){let i=y(e.kind,n.devices),r=S(e.page,e.tileIds),{leftOut:o}=T({...e.page,id:"",items:r},e.kind,this.options(n,e.kind)),a=o.length===r.length,s=n.library===void 0||a?[]:$e(n.library,e.kind,r,n.devices);return c`<div class="new-body">
        ${P(o,e.kind,n.devices).map(l=>c`<p class="ck-left">${l}</p>`)}
        ${a?u:s.length===0?c`<p class="ck-left">Your home has no ${i} page these can go on yet. Make one with New page, or copy the whole page.</p>`:c`<div class="ck-list">${s.map(l=>c`<button type="button" class="ck-to" ?disabled=${l.off||e.busy} @click=${()=>{this.makeTiles(e,l.itemId)}}>
              ${f(e.kind==="watch"?"watch":"phone")}<span>${l.name}</span><small>${l.where}</small></button>`)}</div>`}
        ${e.note===void 0?u:c`<p class="lt-line ${e.note.kind}" role="alert">${e.note.text}</p>`}
      </div>`}async makeTiles(e,n){let i=this.input();if(i.store===void 0||e.busy)return;let{note:r,...o}=e,a={...o,busy:!0};this.set(a);let s=await Pe(i.store,e.page,e.tileIds,n,e.kind,this.options(i,e.kind));this.form===a&&this.set(s.ok?{...o,done:{itemId:n,said:Oe(s,this.tilesName(e,i)),leftOut:P(s.leftOut,e.kind,i.devices)}}:{...o,note:{kind:"err",text:`Not copied. ${s.text}`}})}renderDone(e,n){return c`<div class="new-body ck-done" role="status">
        <p>${e.said}</p>
        ${e.leftOut.map(i=>c`<p class="ck-left">${i}</p>`)}
      </div>
      <div class="new-foot">
        <span class="new-count"></span>
        <button type="button" class="lib-new-btn" @click=${()=>this.close()}>Done</button>
        <button type="button" class="lib-new-btn primary ck-open" @click=${()=>{this.close(),n.onOpen(e.itemId)}}>Open it</button>
      </div>`}tilesName(e,n){return Te(S(e.page,e.tileIds),this.options(n,e.kind))}options(e,n){return{...e.library===void 0?{}:{hasPage:Ce(e.library,n)},...e.nameOf===void 0?{}:{nameOf:e.nameOf}}}set(e){this.form=e,this.host.requestUpdate()}shut(){this.form!==void 0&&(this.form=void 0,this.seen=void 0,this.host.requestUpdate())}},vt=v`
  dialog.lib-new.lib-copy-kind { width: min(520px, calc(100vw - 32px)); }
  .lib-copy-kind .lib-new-form { width: 100%; }
  .lib-copy-kind p { margin: 0; font-size: 13.5px; font-weight: 400; line-height: 1.45; }
  .lib-copy-kind p.ck-left { color: var(--wa-muted); font-size: 12.5px; }
  .lib-new .new-body.ck-page { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 18px; }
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
`;var A="houselitPage",De=1,Ge=2*1024*1024,H=/^[a-z0-9_]+\.[a-z0-9_]+$/,Le=new Set(["id"]);function We(t,e){let n=t[e];if(!h(n))return"";let i=n.attributes;return h(i)&&typeof i.friendly_name=="string"?i.friendly_name:""}function M(t,e,n,i=0){if(!(i>64)){if(typeof t=="string"){e(t,n);return}if(Array.isArray(t)){for(let r of t)M(r,e,n,i+1);return}if(h(t))for(let[r,o]of Object.entries(t))M(o,e,r,i+1)}}function j(t,e,n,i=0){if(i>64)return t;if(typeof t=="string")return n!==void 0&&Le.has(n)?t:e(t);if(Array.isArray(t))return t.map(r=>j(r,e,n,i+1));if(h(t)){let r={};for(let[o,a]of Object.entries(t))r[o]=j(a,e,o,i+1);return r}return t}function Ke(t,e){let n=new Set,i=[],r=o=>{n.has(o)||!e(o)||(n.add(o),i.push(o))};return M(t,(o,a)=>{if(!(a!==void 0&&Le.has(a)))if(H.test(o))r(o);else for(let s of U(o))r(s)}),i}function St(t,e,n){let i=ge(t),r={};for(let o of Ke(i,a=>Object.hasOwn(e,a)))r[o]=We(e,o);return se({[A]:De,name:O(i),...n===void 0?{}:{device_kind:n},page:i,entities:r})}function It(t){let e=O(t).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,40);return`houselit-page-${e===""?"page":e}.json`}var Ie="This is not a shared page. In Pages, open a page's \xB7\xB7\xB7 and pick Share page, then copy all of the text.";function I(t){if(h(t)&&!(!Array.isArray(t.items)&&!h(t.dynamicConfig)))return t}function Dt(t){let e=t.trim();if(e==="")return{ok:!1,error:"Paste the text of a shared page."};if(new TextEncoder().encode(e).length>Ge)return{ok:!1,error:"This text is too big for one page."};let n;try{n=JSON.parse(e)}catch{return{ok:!1,error:"This text is cut short or changed. Copy all of it again."}}if(!h(n))return{ok:!1,error:Ie};let i,r={},o;if(A in n){let a=n[A];if(typeof a!="number"||a>De)return{ok:!1,error:"This page was shared from a newer version. Update the integration, then paste it again."};if(i=I(n.page),(n.device_kind==="watch"||n.device_kind==="iphone")&&(o=n.device_kind),h(n.entities))for(let[s,l]of Object.entries(n.entities))H.test(s)&&(r[s]=typeof l=="string"?l:"")}else if(Array.isArray(n.pages)){let a=n.pages.filter(s=>I(s)!==void 0);if(a.length>1)return{ok:!1,error:"This text has more than one page. Share one page at a time."};i=I(a[0])}else i=I(n);if(i===void 0)return{ok:!1,error:Ie};if(le(i))return{ok:!1,error:"This page has a color in it that is not a color, so it was not read."};if(Object.keys(r).length===0)for(let a of Ke(i,s=>Q(s)==="entity"))r[a]="";return{ok:!0,share:{page:i,entities:r,...o===void 0?{}:{deviceKind:o}}}}function Je(t,e){let n=new Map;for(let i of Object.keys(e)){let r=i.split(".")[0]??"",o=n.get(r)??[];o.push({entityId:i,name:We(e,i)||i}),n.set(r,o)}for(let i of n.values())i.sort((r,o)=>r.name.localeCompare(o.name));return Object.entries(t.entities).filter(([i])=>!Object.hasOwn(e,i)).map(([i,r])=>{let o=i.split(".")[0]??"";return{entityId:i,domain:o,name:r,choices:n.get(o)??[]}})}function Lt(t){let e={};for(let n of t){if(n.name==="")continue;let i=n.choices.filter(r=>r.name.toLowerCase()===n.name.toLowerCase());i.length===1&&(e[n.entityId]=i[0].entityId)}return e}function Be(t){let e=0,n=t.backgroundImageId;typeof n=="string"&&n.trim()!==""&&!E(n)&&(e+=1);for(let i of m(t))typeof i.iconPhotoId=="string"&&i.iconPhotoId.trim()!==""&&(e+=1);return e}function Wt(t,e){return{name:O(t.page),tiles:m(t.page).length,entities:Object.keys(t.entities).length,missing:Je(t,e).length,photos:Be(t.page)}}function Kt(t){let e=(i,r,o=`${r}s`)=>`${i} ${i===1?r:o}`,n=`${t.name}: ${e(t.tiles,"tile")}, ${e(t.entities,"entity","entities")}.`;return t.missing>0&&(n+=` ${t.missing} ${t.missing===1?"is":"are"} not in this home. Pick yours below, or leave ${t.missing===1?"it":"them"}.`),t.photos>0&&(n+=` ${e(t.photos,"photo")} stay${t.photos===1?"s":""} behind.`),n}function Xe(t,e){if(t.deviceKind===e)return{page:L(t.page,e),leftOut:[]};let n=T(t.page,e);return t.deviceKind===void 0?{page:L(t.page,e),leftOut:n.leftOut}:n}function Et(t,e,n){let i=new Map;for(let[s,l]of Object.entries(e))l!==""&&l!==s&&H.test(l)&&i.set(s,l);let r=Xe(t,n).page,o=i.size===0?structuredClone(r):j(r,s=>i.get(s)??Y(s,i)),a=o.backgroundImageId;if(typeof a=="string"&&a.trim()!==""&&!E(a)&&delete o.backgroundImageId,Array.isArray(o.items))for(let s of o.items)h(s)&&(delete s.iconPhotoId,delete s.iconPhotoLook);return o}var Qe="dialog.lib-share-page";function Ve(t,e){try{let n=URL.createObjectURL(new Blob([t],{type:"application/json"})),i=document.createElement("a");return i.href=n,i.download=e,document.body.append(i),i.click(),i.remove(),setTimeout(()=>URL.revokeObjectURL(n),1e4),!0}catch{return!1}}function At(t,e){let n=async o=>{let a=o.currentTarget.closest("dialog")?.querySelector("textarea.sp-text"),s=!1;if(navigator.clipboard?.writeText!==void 0)try{await navigator.clipboard.writeText(t.text),s=!0}catch{}if(!s&&a){a.focus(),a.select(),a.setSelectionRange(0,a.value.length);try{s=document.execCommand("copy")}catch{s=!1}}s||(s=await ye(t.text)),e.onSaid(s?{kind:"ok",text:"Copied. Send it to them."}:{kind:"err",text:"The browser did not copy it. Use Download instead."})},i=()=>{let o=Ve(t.text,t.fileName);e.onSaid(o?{kind:"ok",text:`Saved as ${t.fileName}.`}:{kind:"err",text:"The browser did not save it. Use Copy instead."})},r=t.entities===1?"1 entity":`${t.entities} entities`;return c`<dialog class="new-dialog lib-new lib-share-page" aria-label="Share page" @close=${()=>e.onClose()}
    @cancel=${o=>{o.preventDefault(),e.onClose()}}>
    <div class="lib-new-form">
      <div class="new-head">
        <h2>Share ${t.name}</h2>
        <span class="spacer"></span>
        <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" @click=${()=>e.onClose()}>${f("close")}</button>
      </div>
      <div class="new-body">
        <p class="sp-lead">Send this text or file to the other person. In Pages they pick New page, then Paste a page.</p>
        <textarea class="sp-text" readonly spellcheck="false" aria-label="Shared page text" .value=${t.text}
          @focus=${o=>o.target.select()}></textarea>
        <p class="sp-note">It has the page's tiles and the ids and names of its ${r}. It has no states, no photos and nothing else from your home.</p>
        ${t.said===void 0?u:c`<p class="lt-line ${t.said.kind==="ok"?"ok":"err"}" role="status">${t.said.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count"></span>
        <button type="button" class="lib-new-btn" @click=${i}>${f("download")} Download</button>
        <button type="button" class="lib-new-btn primary" @click=${o=>{n(o)}}>Copy text</button>
      </div>
    </div>
  </dialog>`}function Mt(t){let e=t?.querySelector?.(Qe);e&&!e.open&&typeof e.showModal=="function"&&e.showModal()}var jt=v`
  .lib-share-page .sp-lead, .lib-share-page .sp-note { margin: 0; font-size: 12.5px; line-height: 1.4; color: var(--wa-muted); }
  .lib-share-page .sp-text {
    width: 100%; box-sizing: border-box; height: 180px; resize: vertical; padding: 8px; border-radius: 9px;
    border: 1px solid var(--wa-line-strong); font: 11.5px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--wa-ink);
    background: var(--wa-input, var(--wa-field));
  }
  .lib-share-page .lib-new-btn svg { width: 14px; height: 14px; vertical-align: -2px; }
`;var Ze="These become two pages. A change to one never reaches the other.",Bt="Make a copy needs the page on two devices or more: one keeps it, the others get the copy.",et="dialog.lib-copy";function Xt(t,e){let n=e.filter(i=>t.some(r=>g(r,i.ownerId)));return[...n.filter(i=>i.kind==="watch"),...n.filter(i=>i.kind==="iphone")]}function tt(t){return`${t} (copy)`}function Qt(t,e,n,i=[]){let r=n.filter(o=>i.some(a=>g(a,o.ownerId))).map(o=>o.ownerId);return{itemId:t,name:e,owners:r,busy:!1,copyName:tt(e)}}function Vt(t,e,n,i){let r=i?e.filter(s=>g(s.ownerId,n)||t.owners.some(l=>g(l,s.ownerId))).map(s=>s.ownerId):t.owners.filter(s=>!g(s,n)),{note:o,...a}=t;return{...a,owners:r}}function Fe(t,e){if(t.owners.length===0)return"Tick the devices that get the copy.";if(e.length>0&&e.every(n=>t.owners.some(i=>g(i,n.ownerId))))return`Leave ${t.name} on at least one device. To change it everywhere, just edit it.`;if(t.copyName.trim()==="")return"Give the copy a name."}function Ee(t,e){return(t??[]).map(n=>{let i=e.find(r=>g(r.ownerId,n.owner_id))?.name;return i===void 0?n.what:`${i}: ${n.what}`})}function nt(t,e){return`${t.name} is on ${$(t.devices)} now. ${e} stays on the other devices.`}async function Zt(t,e,n,i){let r=Fe(e,n);if(r!==void 0)return{...e,note:{kind:"warn",text:r}};let o=e.copyName.trim(),a=await t.forkPage(e.itemId,e.owners,o);if(!a.ok)return{...e,busy:!1,note:{kind:"err",text:`Not copied. ${a.text}`}};let s=a.reply,{note:l,...p}=e;return{...p,busy:!1,done:{itemId:s.item_id,name:o,devices:n.filter(d=>e.owners.some(k=>g(k,d.ownerId))).map(d=>d.name),rewritten:Ee(s.rewritten,i),kept:Ee(s.kept,i)}}}function it(t,e,n){let i=(r,o)=>{let a=e.filter(s=>s.kind===r);return a.length===0?u:c`<div class="lib-copy-group" role="group" aria-label=${o}>
      <span class="lib-copy-kind">${f(r==="iphone"?"phone":"watch")}<span>${o}</span></span>
      ${a.map(s=>{let l=t.owners.some(p=>g(p,s.ownerId));return c`<label class="lib-copy-dev">
          <input type="checkbox" .checked=${W(l)} ?disabled=${t.busy}
            @change=${p=>n.onTick(s.ownerId,p.target.checked)} />
          <span>${s.name}</span>
        </label>`})}
    </div>`};return c`${i("watch","Watches")}${i("iphone",q("iPhones","Phones"))}`}function en(t,e,n){let i=t.done,r=Fe(t,e);return c`<dialog class="new-dialog lib-new lib-copy" aria-label="Make a copy" @close=${()=>n.onClose()}
    @cancel=${o=>{o.preventDefault(),t.busy||n.onClose()}}>
    <form class="lib-new-form" @submit=${o=>{o.preventDefault(),i===void 0&&r===void 0&&!t.busy&&n.onMake()}}>
      <div class="new-head">
        <h2>Make a copy of ${t.name}</h2>
        <span class="spacer"></span>
        <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${t.busy} @click=${()=>n.onClose()}>${f("close")}</button>
      </div>
      ${i===void 0?c`<div class="new-body">
        <section class="new-step step-name">
          <div class="new-step-head"><span class="new-step-title">For which devices?</span>
            <span class="new-step-hint">They get the copy. The others keep ${t.name}.</span></div>
          ${it(t,e,n)}
        </section>
        <section class="new-step step-copy-name">
          <div class="new-step-head"><span class="new-step-title">Name of the copy</span></div>
          <input type="text" class="new-name" .value=${W(t.copyName)} maxlength="80" aria-label="Name of the copy"
            ?disabled=${t.busy} @input=${o=>n.onName(o.target.value)} />
        </section>
        <p class="lib-copy-warn">${Ze} Anything on those devices that opened ${t.name} (menu slots, complications, page links) opens the copy.</p>
        ${t.note===void 0?u:c`<p class="lt-line ${t.note.kind}" role="status">${t.note.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count">${r??`${t.copyName.trim()}, for ${t.owners.length===1?"1 device":`${t.owners.length} devices`}.`}</span>
        <button type="button" class="lib-new-btn" ?disabled=${t.busy} @click=${()=>n.onClose()}>Cancel</button>
        <button type="submit" class="lib-new-btn primary lib-copy-make" ?disabled=${r!==void 0||t.busy}
          title=${r??"Make the copy"}>${t.busy?"Copying\u2026":"Make a copy"}</button>
      </div>`:c`<div class="new-body lib-copy-done" role="status">
        <p class="lib-copy-said">${nt(i,t.name)}</p>
        ${i.rewritten.length===0?c`<p class="lib-copy-none">Nothing on those devices opened ${t.name}, so nothing else changed.</p>`:c`<p class="lib-copy-lead">Now open the copy:</p><ul class="lib-copy-list">${i.rewritten.map(o=>c`<li>${o}</li>`)}</ul>`}
        ${i.kept.length===0?u:c`<p class="lib-copy-lead">Still open ${t.name}, because another device shares the page they sit on:</p>
          <ul class="lib-copy-list">${i.kept.map(o=>c`<li>${o}</li>`)}</ul>`}
      </div>
      <div class="new-foot">
        <span class="new-count"></span>
        ${n.onOpen===void 0?u:c`<button type="button" class="lib-new-btn lib-copy-open" @click=${()=>n.onOpen?.(i.itemId)}>Open the copy</button>`}
        <button type="button" class="lib-new-btn primary lib-copy-done-btn" @click=${()=>n.onClose()}>Done</button>
      </div>`}
    </form>
  </dialog>`}var tn=v`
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
`;function nn(t){let e=t?.querySelector?.(et);e&&!e.open&&typeof e.showModal=="function"&&e.showModal()}export{N as a,gt as b,P as c,ze as d,Se as e,vt as f,Ke as g,St as h,It as i,Dt as j,Je as k,Lt as l,Wt as m,Kt as n,Xe as o,Et as p,At as q,Mt as r,jt as s,Bt as t,Xt as u,Qt as v,Vt as w,Zt as x,en as y,tn as z,nn as A};
