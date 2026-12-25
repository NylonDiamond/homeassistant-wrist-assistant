import{a as Xn,c as Zn,d as X,h as ei,j as ti,k as st}from"./stacks-chunk-B73MSL7D.js";import{v as Jn}from"./stacks-chunk-7JD5B5TB.js";import{D as si}from"./stacks-chunk-O3UNS7YK.js";import{d as In}from"./stacks-chunk-DZIZVBT7.js";import{Aa as Vn,Ha as ot,Ia as Re,Ja as Bn,La as Le,bb as Gn,cb as Yn,db as Qn,za as Un}from"./stacks-chunk-573QU26L.js";import{a as Wn,b as qn,k as Oe,l as Kn,n as _n}from"./stacks-chunk-QIYENODT.js";import{Fa as Dn,Ga as Cn,Ka as Mn,S as Rn,Ta as En,W as Ln,a as Ie,h as On}from"./stacks-chunk-HPM7LZWR.js";import{Ed as nt,Wh as it,Xh as Hn,ei as jn,fj as zn,lh as Fn}from"./stacks-chunk-2OJGPYQF.js";import{r as at,u as ni}from"./stacks-chunk-2YMZUVI7.js";import{e as Nn,g as An}from"./stacks-chunk-PMX33VWU.js";import{Ia as ii,_a as oi}from"./stacks-chunk-EPCJ6XH6.js";import{Bb as Pe,Fb as rn,Nb as Ge,d as J,yb as sn,zb as an}from"./stacks-chunk-J3XAHD6N.js";import{d as Sn,e as Tn,q as tt}from"./stacks-chunk-NZKIXRTX.js";import{k as nn}from"./stacks-chunk-SVUUGOUT.js";import{a as z,j as on}from"./stacks-chunk-XEJMJQGE.js";import{b as L,c as ee}from"./stacks-chunk-UK2AYF3U.js";import{Lh as v,hg as ke,mg as en,ng as tn,pf as Ct,qf as Mt,wg as q,xg as xe}from"./stacks-chunk-O7Z7VFVW.js";import{X as m,aa as cn,da as ln,ea as pn,ga as Ye,la as un,va as $e}from"./stacks-chunk-HPES5U3W.js";import{d as O,f as dn,g as K}from"./stacks-chunk-LPGN352Q.js";import{A as _,B as Xe,D as Ze,E as Se,L as mn,M as yn,N as wn,O as vn,S as bn,T as kn,U as xn,aa as U,b as Qe,ba as et,ca as Pn,da as Te,i as hn,ja as $n,k as gn,m as fn,o as ie,u as Je,z as oe}from"./stacks-chunk-4D5TVDGO.js";import{B as Et,Bc as D,Cc as C,Dc as Kt,G as ze,Gd as be,H as Nt,Hc as _t,Ih as Bt,Kd as zt,Oc as me,Ph as Gt,Rc as Ft,Sh as ne,Uc as ye,Xc as Ht,Xd as Ut,Yc as jt,Zc as we,Zd as Vt,_d as Ve,aa as At,bd as te,cd as ve,ei as Yt,l as ge,mi as Qt,pc as I,qc as Wt,rc as qt,sc as E,tc as Ue,uc as fe,wi as Jt,xi as Be,yi as Xt,zi as Zt}from"./stacks-chunk-67RROMZA.js";import{b as T,f as c,g as Lt,i as u,l as Dt}from"./stacks-chunk-LCNNL3CX.js";import{a as $}from"./stacks-chunk-DQGJDYAS.js";var F=17;function rt(t,e,n){let i=e===void 0?void 0:t?.render(e,F,"#ffffff");return c`<span class="at-chip" style=${`--k:${jt(Ht(n),"#8E8E93")}`}>
    <svg width=${F} height=${F} viewBox=${`0 0 ${F} ${F}`} aria-hidden="true">${i??Lt`<circle cx=${F/2} cy=${F/2} r=${F/5} fill="#ffffff" />`}</svg>
  </span>`}function ai(t,e,n,i){let o=sn(Pe({states:e},n),i);return rt(t,o.icon,o.color)}var ri=T`
  .at-chip {
    flex: none; width: 30px; height: 30px; border-radius: 8px; display: grid; place-items: center;
    background: color-mix(in srgb, var(--k, #8E8E93) 62%, #17191d);
  }
  .at-chip > svg { width: 17px; height: 17px; display: block; }
`;function De(t){return t.platform===void 0&&Nt(t.appVersion,t.appBuild)}function dt(t){return t.some(e=>Et(e.appVersion,ze))?"a newer HouseLit":`HouseLit ${At(ze)}`}function Os(t){let e=t.filter(a=>!De(a)),n=e.filter(a=>a.platform!==void 0),i=e.filter(a=>a.platform===void 0),o=(a,r,d)=>a.length===0?[]:[`${K(a.map(l=>l.name))} ${a.length===1?r:d}.`],s=[...o(n,"does not show live tiles yet","do not show live tiles yet"),...o(i,`needs ${dt(i)} for live tiles`,`need ${dt(i)} for live tiles`)];return s.length===0?void 0:s.join(" ")}function di(t){let e=t.filter(o=>!De(o));if(e.length===0)return;let n=K(e.map(o=>o.name)),i=e.length===1;return e.some(o=>o.platform!==void 0)?`${n} ${i?"does":"do"} not show these pages yet. Untick ${i?"it":"them"}.`:`${n} ${i?"needs":"need"} ${dt(e)}. Update ${i?"it, or untick it":"them, or untick them"}.`}function ci(t,e){let n=t.ask?.options??[];return n.find(i=>i.id===e?.[t.kind])?.id??n[0]?.id}function li(t,e){let n=ci(t,e);return{kind:t.kind,live:!0,...n===void 0?{}:t.ask?.send==="area_id"?{area_id:n}:{entity_ids:[n]}}}function ao(t){return[...t.filter(e=>e.ready),...t.filter(e=>!e.ready)]}function pi(t,e){return rt(t.icons,e.icon,Bt(e.kind)?.wash[0])}function ro(t,e){let n=t.on===e.kind,i=ci(e,t.picks);return c`<div class="rp-card ${n?"on":""}">
    <button type="button" class="rp-b" role="radio" aria-checked=${n?"true":"false"} data-ready=${e.kind} title=${e.line}
      ?disabled=${t.busy} @click=${()=>t.onPage(e.kind)}>
      <span class="rp-art ${t.kinds.includes("iphone")?"":"w"}">${t.kinds.map(o=>t.picture?.(e,o)??c`<span class="rp-wait ${o==="watch"?"":"ph"}"></span>`)}</span>
      <span class="rp-n">${pi(t,e)}<span>${e.name}</span></span>
      <span class="rp-line">${e.line}</span>
      <span class="pick-tick ${n?"":"off"}" aria-hidden="true">${n?c`<svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg>`:u}</span>
    </button>
    ${!n||e.ask===void 0?u:c`<label class="rp-ask"><span>${e.ask.words}</span>
      <select ?disabled=${t.busy} @change=${o=>t.onPick(e.kind,o.target.value)}>
        ${e.ask.options.map(o=>c`<option value=${o.id} ?selected=${o.id===i}>${o.name}</option>`)}
      </select></label>`}
  </div>`}function ui(t){if(t.pages?.length===0)return u;let e=t.pages===void 0?[]:ao(t.pages),n=e.filter(i=>!i.ready);return c`<div class="rp" role="radiogroup" aria-label="Ready-made pages">
    <p class="rp-head"><b>Ready-made pages</b><span>Filled with your own devices. Change anything after.</span></p>
    ${t.pages===void 0?c`<p class="rp-none" role="status">Looking at your home…</p>`:c`<div class="rp-grid">${e.filter(i=>i.ready).map(i=>ro(t,i))}</div>`}
    ${n.length===0?u:c`<p class="rp-none">Not for your home yet</p>
      <ul class="rp-no">${n.map(i=>c`<li title=${i.line}>${pi(t,i)}<span><b>${i.name}</b><i>${i.why??"Nothing for it yet"}</i></span></li>`)}</ul>`}
  </div>`}var hi=T`
  .rp { display: flex; flex-direction: column; gap: 9px; margin-top: 5px; }
  .rp p { margin: 0; }
  .rp-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 9px; font-size: 11.5px; line-height: 1.35; color: var(--wa-muted); }
  .rp-head b { font-size: 13px; font-weight: 700; color: var(--wa-ink); }
  .rp-none { font-size: 12px; color: var(--wa-muted); }
  .rp-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(140px, 100%), 1fr)); gap: 8px; }
  .rp-card {
    display: flex; flex-direction: column; min-width: 0; border: 1px solid var(--wa-line); border-radius: 12px;
    background: var(--wa-raised, var(--wa-card)); transition: border-color .12s ease-out, background-color .12s ease-out;
  }
  .rp-card:hover { border-color: var(--wa-line-strong); }
  .rp-card.on { border-color: var(--wa-accent); background: var(--wa-sel-bg); box-shadow: 0 0 0 2px var(--wa-sel-ring); }
  .rp-b {
    position: relative; flex: 1; display: flex; flex-direction: column; align-items: stretch; gap: 5px; min-width: 0; padding: 12px 10px 10px;
    border: 0; border-radius: 12px; background: none; color: var(--wa-muted); font: inherit; text-align: left; cursor: pointer;
  }
  .rp-b:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .rp-b:disabled { cursor: default; }
  .rp-art { display: flex; justify-content: center; align-items: flex-end; gap: 7px; height: 150px; margin-bottom: 3px; }
  .rp-art.w { height: 126px; }
  .rp-art .lr-pic { border-radius: 12px; }
  .rp-art .lr-pic.ph { border-radius: 10px; }
  .rp-wait { width: 96px; height: 118px; border-radius: 12px; background: var(--wa-field); box-shadow: inset 0 0 0 1px var(--wa-line); }
  .rp-wait.ph { width: 78px; height: 150px; border-radius: 10px; }
  .rp-art:not(.w) .rp-wait:not(.ph) { width: 56px; height: 69px; }
  .rp-n { display: flex; align-items: center; gap: 7px; min-width: 0; font-size: 13px; font-weight: 600; color: var(--wa-ink); }
  .rp-n > span:last-child { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .rp-n .at-chip { width: 22px; height: 22px; border-radius: 6px; }
  .rp-n .at-chip > svg { width: 13px; height: 13px; }
  .rp-line { font-size: 11.5px; line-height: 1.35; text-wrap: pretty; }
  .rp-ask { display: flex; flex-direction: column; gap: 4px; padding: 0 10px 10px; font-size: 11.5px; font-weight: 600; color: var(--wa-ink); }
  .rp-ask select {
    width: 100%; min-width: 0; height: 30px; padding: 0 6px; border-radius: 9px; border: 1px solid var(--wa-line-strong);
    font: inherit; font-size: 12.5px; font-weight: 500; color: var(--wa-ink); background: var(--wa-input, var(--wa-field));
  }
  .rp-no { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(200px, 100%), 1fr)); gap: 6px; margin: 0; padding: 0; list-style: none; }
  .rp-no li {
    display: flex; align-items: center; gap: 9px; min-width: 0; padding: 6px 9px 6px 7px; border: 1px dashed var(--wa-line-strong); border-radius: 12px;
  }
  .rp-no .at-chip { filter: grayscale(1); opacity: .6; }
  .rp-no span:last-child { display: flex; flex-direction: column; min-width: 0; }
  .rp-no :is(b, i) { font-size: 12.5px; font-weight: 600; font-style: normal; line-height: 1.3; color: var(--wa-muted); }
  .rp-no i { font-size: 11.5px; font-weight: 500; }
`;var A=12;function lt(t){return t==="watch"?"iphone":"watch"}function _s(t,e){return`Copy to my ${O(t,e)}`}function co(t){return t.map(({name:e,reason:n})=>({name:e,why:/\bpage\b/.test(n)?"page":"tile"}))}function V(t,e,n){let i=O(e,n),o=(s,a,r)=>{let d=t.filter(l=>l.why===s).map(l=>l.name);return d.length===0?[]:[`Left out: ${K(d)}. ${d.length===1?a:r}`]};return[...o("tile",`The ${i} cannot show it.`,`The ${i} cannot show them.`),...o("page",`The ${i} does not have the page it opens.`,`The ${i} does not have the pages they open.`)]}var pt=new Set(["divider","spacer","designer"]),mi=new Set(["divider","designer"]);function ct(t,e,n,i){if(pt.has(C(D(t))))return!0;let o=typeof t.tileControl=="string"?t.tileControl:void 0,s=ne(t),a=r=>Wn({...o===void 0?{}:{control:o},...r===void 0?{}:{live:r}},e,n,i);return s.length===0?a():s.every(r=>a(r.id))}function lo(t,e,n,i){if(pt.has(C(D(t))))return{colSpan:e,rowSpan:n};let o=Math.max(e,2),s=Math.max(n,2),a=ne(t);if(ct(t,i,o,s))return{colSpan:o,rowSpan:s};let r=a.length===0?5:Math.max(...a.flatMap(l=>l.size[i].least.map(([,p])=>p))),d;for(let l=o;l<=A;l++)for(let p=s;p<=Math.max(s,r);p++)ct(t,i,l,p)&&(d===void 0||l*p<d.colSpan*d.rowSpan)&&(d={colSpan:l,rowSpan:p});return d??{colSpan:o,rowSpan:s}}function gi(t,e){return t.row<e.row+e.rowSpan&&e.row<t.row+t.rowSpan&&t.col<e.col+e.colSpan&&e.col<t.col+t.colSpan}function po(t,e,n){let i={...we(t)},o=Oe(t,e),s=lo(o,i.colSpan,i.rowSpan,n),a={...i,...s,col:Math.max(0,Math.min(i.col,A-s.colSpan))};return{tile:t,is:C(D(t)),was:i,size:s,place:a,works:()=>ct(o,n,a.colSpan,a.rowSpan)}}var W=t=>t.row+t.rowSpan;function uo(t,e,n){let i=t.map(r=>po(r,e,n)).sort((r,d)=>r.was.row-d.was.row||r.was.col-d.was.col),o=E(e).map(r=>({...we(r)})),s=t.some(r=>ne(Oe(r,e)).length>0),a=0;for(let[r,d]of s?ho(o):[[0,1/0]]){let l=g=>g.row>=r&&g.row<d,p=i.filter(g=>l(g.was));if(p.length!==0){go(p,o.filter(l),s);for(let g of p)g.place.row+=a;a=Math.max(...p.map(g=>W(g.place)))}}return i.sort((r,d)=>r.place.row-d.place.row||r.place.col-d.place.col).map(({place:r,tile:d})=>({...d,gridCol:r.col,gridRow:r.row,colSpan:r.colSpan,rowSpan:r.rowSpan}))}function ho(t){let e=[];for(let n of[...t].sort((i,o)=>i.row-o.row)){let i=e.at(-1);i!==void 0&&n.row<i[1]?i[1]=Math.max(i[1],W(n)):e.push([n.row,W(n)])}return e}function go(t,e,n){let i=[];for(let{place:d}of t){for(;;){let l=i.filter(p=>gi(p,d));if(l.length===0)break;d.row=Math.min(...l.map(W))}i.push(d)}let o=t.every(d=>d.place.row===d.was.row);mo(i);let s=e.length>t.length,a=t.some(({was:d,size:l})=>d.colSpan!==l.colSpan||d.rowSpan!==l.rowSpan);if(!n||!(s||a)||o&&!s&&!fi(e))return;let r=Math.max(...i.map(W));for(let{place:d,is:l}of t)if(!mi.has(l))for(;W(d)<r&&!i.some(p=>p!==d&&gi(p,{...d,rowSpan:d.rowSpan+1}));)d.rowSpan++;(!fi(i)||!t.every(d=>d.works()))&&fo(t)}function fo(t){let e=o=>o.reduce((s,a)=>s+a.place.colSpan,0),n=[];for(let o of t){Object.assign(o.place,o.size,o.is==="divider"?{colSpan:A}:{});let s=n.at(-1);s!==void 0&&e(s)+o.place.colSpan<=A?s.push(o):n.push([o])}let i=0;for(let o of n){let s=o.filter(d=>!mi.has(d.is));for(let d=s.length===0?0:A-e(o);d>0;d--)s.reduce((l,p)=>p.place.colSpan<l.place.colSpan?p:l).place.colSpan++;let a=Math.max(...o.map(d=>d.place.rowSpan));for(let d=0;d<A;d++){for(let l of s)l.place.rowSpan=a+d;if(s.every(l=>l.works()))break}let r=0;for(let{place:d}of o)d.row=i,d.col=r,r+=d.colSpan;i=Math.max(...o.map(d=>W(d.place)))}}function mo(t){let e=new Set(t.flatMap(i=>Array.from({length:i.rowSpan},(o,s)=>i.row+s))),n=new Map([...e].sort((i,o)=>i-o).map((i,o)=>[i,o]));for(let i of t)i.row=n.get(i.row)}function fi(t){if(t.length===0)return!1;let e=new Set;for(let n of t)for(let i=n.row;i<W(n);i++)for(let o=n.col;o<Math.min(n.col+n.colSpan,A);o++)e.add(i*A+o);return e.size===A*(Math.max(...t.map(W))-Math.min(...t.map(n=>n.row)))}function yi(t,e,n,i){if(!_t(t,e))return"tile";let o=D(t),s=C(o)==="page"||C(o)==="show_page"?Kt(o):void 0;if(!(s===void 0||i!==void 0&&m(s,i)))return n.hasPage?.(s)===!1?"page":void 0}function wi(t,e,n){return Yt(t,i=>e.hasPage?.(i)===!1&&!(n!==void 0&&m(i,n)))}function ut(t,e){let n=(e.nameOf??(i=>ye(i)))(t).trim();return n===""?me(C(D(t))):n}function se(t,e,n={}){if(!Array.isArray(t.items))return{page:t,leftOut:[]};let i=[],o=[];for(let s of E(t)){let a=yi(s,e,n,Ue(t));a===void 0?o.push(wi(s,n,Ue(t))):i.push({name:ut(s,n),why:a})}return{page:{...t,items:uo(o,t,e)},leftOut:i}}function Ce(t,e,n){return e.filter(i=>i.kind===t&&n?.(i.ownerId)!==!0)}function vi(t,e,n){return{what:"page",itemId:t.id,name:t.name,kind:e,owners:n.slice(0,1).map(i=>i.ownerId),busy:!1}}function bi(t,e,n,i){let{note:o,...s}=t;return{...s,owners:e.filter(a=>m(a.ownerId,n)?i:t.owners.some(r=>m(r,a.ownerId))).map(a=>a.ownerId)}}function ht(t,e,n){if(!(t.owners.length>0||n))return e.length===0?"Only a Home Assistant administrator can make a page no device has.":"Tick a device for the copy."}async function ki(t,e,n,i){let o=ht(e,Ce(e.kind,n),i);if(o!==void 0)return{...e,busy:!1,note:{kind:"warn",text:o}};let s=await t.copyToKind(e.itemId,e.kind,{ownerIds:e.owners});if(!s.ok)return{...e,busy:!1,note:{kind:"err",text:`Not copied. ${s.text}`}};let{note:a,...r}=e,d=n.filter(p=>e.owners.some(g=>m(g,p.ownerId))).map(p=>p.name),l=O(e.kind,n);return{...r,busy:!1,done:{itemId:s.reply.id,said:`${e.name} is now ${l==="iPhone"?"an":"a"} ${l} page too${d.length===0?", on no device yet":`, on ${K(d)}`}.`,leftOut:V(co(s.reply.left_out??[]),e.kind,n)}}}function Me(t,e){return E(t).filter(n=>e.some(i=>be(i,n.id)))}function yo(t,e,n,i,o={}){let s={page:n,added:[],there:0,leftOut:[]};for(let a of Me(t,e)){let r=yi(a,i,o);if(r!==void 0){s.leftOut.push({name:ut(a,o),why:r});continue}if(Ge(s.page,D(a))!==void 0){s.there+=1;continue}let{groupId:d,...l}=Oe(a,t),p=Vt({...wi(l,o),...vo(l,i)});s.page=Ut(s.page,_n(p,s.page),!0),s.added.push(String(p.id))}return s}function wo(t){let[e]=ne(t);return e===void 0?{}:{live:e.id}}function vo(t,e){let n=we(t),i=C(D(t));return pt.has(i)?{colSpan:n.colSpan,rowSpan:n.rowSpan}:qn({id:"",kind:i,control:zn(t),...wo(t)},e)}function bo(t,e){let n=e.filter(o=>t.some(s=>m(s,o.ownerId)));if(n.length===0)return"Not shown yet";if(n.length===1)return n[0].name;let i=n.every(o=>o.kind==="watch")?"watches":n.every(o=>o.kind==="iphone")?`${O("iphone",n)}s`:"devices";return`On ${n.length} ${i}`}function xi(t,e,n,i){return ln(t,e).filter(o=>!I(o.item.dynamicConfig)&&o.item.mapPage!==!0).map(o=>{let s=n.length>0&&n.every(a=>Ge(o.item,D(a))!==void 0);return{itemId:o.id,name:o.name,off:s,where:s?"Already there":bo(o.owners,i)}})}var ko=4;async function Pi(t,e,n,i,o,s={}){try{for(let a=ko;;a--){let r=await t.readItem("pages",i),d=Array.isArray(r.document.pages)?r.document.pages:[],l=d.find(I);if(l===void 0)return{ok:!1,text:"That page is gone."};let p=yo(e,n,l,o,s),g=r.name??(typeof l.name=="string"?l.name:"the page"),f={ok:!0,itemId:i,pageName:g,added:p.added,there:p.there,leftOut:p.leftOut};if(p.added.length===0)return f;try{return await t.saveItem("pages",i,r.revision,{...r.document,pages:d.map(h=>h===l?p.page:h)}),f}catch(h){if(xe(h)!=="conflict"||a<=1)throw h}}}catch(a){return{ok:!1,text:q(a)}}}function $i(t,e={}){return t.length===1?ut(t[0],e):`${t.length} tiles`}function Si(t,e){let n=t.added.length;return n===0?t.there>0?`${t.pageName} has ${t.there===1?"it":"them"} already.`:`Nothing went to ${t.pageName}.`:t.there>0||t.leftOut.length>0?`${n} ${n===1?"tile is":"tiles are"} on ${t.pageName} too.`:`${e} ${n===1?"is":"are"} on ${t.pageName} too.`}function Ti(t,e){return n=>cn(t,e,n)!==void 0}var ae=236,gt=86,Ri={topCenter:-90,topRight:-45,rightCenter:0,bottomRight:45,bottomCenter:90,bottomLeft:135,leftCenter:180,topLeft:-135},Ee=["topCenter","topRight","rightCenter","bottomRight","bottomCenter","bottomLeft","leftCenter","topLeft"];function xo(t,e){if(Math.hypot(t,e)<44)return;let n=Math.atan2(e,t)*180/Math.PI,i,o=1/0;for(let[s,a]of Object.entries(Ri)){let r=Math.abs((n-a+540)%360-180);r<o&&(o=r,i=s)}return i}function Po(t,e){let n=[];for(let i of e){let o=t===void 0?void 0:un(t,i)?.menus?.entity,s=t===void 0?void 0:Ye(t,o),a=n.find(r=>r.menuId===void 0?s===void 0:s!==void 0&&m(r.menuId,s.id));a!==void 0?a.owners.push(i):n.push({menuId:s?.id,name:s?.name??"The app's own menu",owners:[i]})}return n}function Li(t){let e=ie(t);return Je(e)===void 0?"all":e}function $o(t){return`${Je(Li(t))?.label??"All"} menu`}function So(t){return ie(t)!==""}function ft(t,e,n){if(!U(e).includes(n))return Te(t,n);let i={list:"entity",entityId:n};return Xe(t,i,structuredClone(oe(e,i)))}function Ii(t,e){if(U(t).includes(e))return t;let n=structuredClone(et(t,ie(e)));return n.length===0?Pn(t,e):Xe(t,{list:"entity",entityId:e},n)}function re(t,e,n){let i=s=>U(s).includes(n);if(i(t)!==i(e))return!1;if(!i(t))return!0;let o={list:"entity",entityId:n};return JSON.stringify(oe(t,o))===JSON.stringify(oe(e,o))}function Ne(t){return t.length<=1?t[0]??"":`${t.slice(0,-1).join(", ")} and ${t[t.length-1]}`}var mt=class t{constructor(){this.held=new Map;this.pending=new Map;this.reading=new Set;this.listeners=new Set;this.saving=!1;this.made=new Map;this.waiting=[];this.making=!1}listen(e){return this.listeners.add(e),()=>this.listeners.delete(e)}changed(){this.making||(this.waiting=this.waiting.filter(e=>!e()));for(let e of[...this.listeners])e()}get dirty(){return this.pending.size>0}static keyOf(e){return e.menuId===void 0?`app:${e.owners.map(n=>n.toUpperCase()).join(",")}`:e.menuId.toUpperCase()}get waits(){return this.making}heldDocument(e){return this.held.get(e.toUpperCase())?.document}documentOf(e){let n=this.pending.get(t.keyOf(e));return n!==void 0?n.document:e.menuId===void 0?Qe():this.heldDocument(e.menuId)}follow(e,n,i,o){let s=n.toUpperCase(),a=this.held.get(s);a!==void 0&&(i===void 0||a.revision>=i)||this.pending.has(s)||this.saving||this.reading.has(s)||(this.reading.add(s),ke(e,"menus",n).then(r=>{this.held.set(s,{revision:r.revision,document:r.document}),this.changed()},r=>o(q(r))).finally(()=>this.reading.delete(s)))}ownElsewhere(e,n,i){let o=this.documentOf(n);if(o===void 0)return[];let s=t.keyOf(n);return e.filter(a=>{if(t.keyOf(a)===s)return!1;let r=this.documentOf(a);return r!==void 0&&U(r).includes(i)&&!re(r,o,i)})}editEvery(e,n,i,o,s=!1,a){if(this.making)return!1;let r=e.map(f=>this.documentOf(f)),d=e.findIndex(f=>t.keyOf(f)===t.keyOf(n));if(d<0||r.some(f=>f===void 0))return!1;let l=s?new Set:new Set(this.ownElsewhere(e,n,i).map(f=>t.keyOf(f))),p=o(r[d]),g=[];return e.forEach((f,h)=>{if(l.has(t.keyOf(f)))return;let y=r[h],b=h===d?p:ft(y,p,i);h!==d&&re(y,b,i)||this.put(f,i,y,b)&&g.push({set:f,before:y,after:b})}),g.length===0?!1:(this.noteStep(i,g,a),this.changed(),!0)}endRun(){this.run=void 0}noteStep(e,n,i){let o=i===void 0?void 0:`${e}|${i}|${n.map(a=>t.keyOf(a.set)).join("|")}`;if(o!==void 0&&this.run?.key===o){this.run.parts.forEach((a,r)=>{a.after=n[r].after});return}this.run=o===void 0?void 0:{key:o,parts:n};let s=a=>()=>{this.run=void 0;for(let r of n)this.waiting.push(()=>this.restore(r.set,e,r[a]));this.changed()};this.onStep?.({back:s("before"),again:s("after")})}restore(e,n,i){let o=e.menuId===void 0?this.made.get(t.keyOf(e)):void 0,s=o===void 0?e:{...e,menuId:o},a=this.documentOf(s);return a===void 0?!1:(re(a,i,n)||this.put(s,n,a,ft(a,i,n)),!0)}put(e,n,i,o){if(o===i)return!1;let s=t.keyOf(e);e.menuId===void 0&&this.made.delete(s);let a=this.pending.get(s),r=a?.base??(e.menuId===void 0?void 0:this.held.get(s)?.revision);if(e.menuId!==void 0&&r===void 0)return!1;let d=new Set(a?.entities??[]);d.add(n);let l=e.menuId===void 0?Qe():this.held.get(s).document;return!this.saving&&[...d].every(p=>re(o,l,p))?(this.pending.delete(s),!0):(this.pending.set(s,{menuId:e.menuId,owners:[...e.owners],document:o,base:r,entities:d}),!0)}discard(){return this.saving||this.pending.size===0?!1:(this.pending.clear(),this.run=void 0,this.waiting=[],this.changed(),!0)}async save(e,n){if(this.saving||this.pending.size===0)return;this.saving=!0,this.changed();let i=[];try{for(let[o,s]of[...this.pending]){this.making=s.menuId===void 0;let a=s.menuId===void 0?await this.makeMenu(e,n,o,s):await this.saveMenu(e,n,o,s);this.making=!1;let r=this.pending.get(o);if(a!==void 0)i.push(a);else if(r===s)this.pending.delete(o);else if(r!==void 0){let d=this.held.get(o);d!==void 0&&this.pending.set(o,{...r,base:d.revision,document:Oi(d.document,r.document,r.entities)})}}}finally{this.making=!1,this.saving=!1,this.changed()}return i.length===0?void 0:`The quick menu was not saved. ${i.join(" ")}`}async saveMenu(e,n,i,o){let s=o.menuId,a=o.document,r=o.base;for(let d=0;d<2;d++)try{let l=await n.saveItem("menus",s,r,$n(a));this.held.set(i,{revision:l.revision,document:a});return}catch(l){if(d>0||xe(l)!=="conflict")return q(l);try{let p=await ke(e,"menus",s);a=Oi(p.document,o.document,o.entities),r=p.revision,this.held.set(i,{revision:p.revision,document:p.document})}catch(p){return q(p)}}}async makeMenu(e,n,i,o){let[s,...a]=o.owners;if(s===void 0)return;let r=await n.createMenu("entity","Entity quick menu",Jn("entity",o.document),s);if(!r.ok)return r.text;this.made.set(i,r.reply.id),await ke(e,"menus",r.reply.id).then(d=>{this.held.set(r.reply.id.toUpperCase(),{revision:d.revision,document:d.document})},()=>{});for(let d of a){let l=await n.pickMenu(d,"entity",r.reply.id);if(!l.ok)return l.text}}};function Oi(t,e,n){return[...n].reduce((i,o)=>ft(i,e,o),t)}var x=new mt,P=class extends Dt{constructor(){super(...arguments);this.entityId="";this.owners=[];this.devices=[];this.device="";this.targets=fn;this.catalogKnown=!1;this.statusPagesKnown=!1;this.httpLibrary=void 0;this.dragged=!1;this.uiState=new Map;this.symbols=new On(()=>this.requestUpdate())}connectedCallback(){super.connectedCallback(),this.unlisten=x.listen(()=>this.requestUpdate())}disconnectedCallback(){super.disconnectedCallback(),this.unlisten?.(),this.unlisten=void 0}willUpdate(n){n.has("entityId")&&n.get("entityId")!==void 0&&(this.selected=void 0,this.note=void 0)}updated(){let n=this.hass;if(n!==void 0)for(let i of this.sets()){if(i.menuId===void 0)continue;let o=this.library===void 0?void 0:Ye(this.library,i.menuId)?.revision;x.follow(n,i.menuId,o,s=>{this.note=s})}}sets(){return Po(this.library,this.owners)}shownSet(){let n=this.sets(),i=s=>{let a=x.documentOf(s);return a!==void 0&&U(a).includes(this.entityId)},o=n.find(s=>s.owners.some(a=>m(a,this.device)));return o!==void 0&&i(o)?o:n.find(i)??o??n[0]}documentOf(n){return x.documentOf(n)}edit(n,i,o=!1,s){return this.note=void 0,x.editEvery(this.sets(),n,this.entityId,i,o,s)}viewHost(n,i){let o=this.hass,s=this.icons;if(!(o===void 0||s===void 0))return{hass:o,icons:s,symbols:this.symbols,document:i,targets:this.targets,catalogKnown:this.catalogKnown,...this.httpLibrary===void 0?{}:{httpLibrary:this.httpLibrary},statusPagesKnown:this.statusPagesKnown,get busy(){return x.waits},uiState:this.uiState,screen:{width:205,height:251},scale:1,switcherPages:[],edit:(a,r)=>this.edit(n,a,!1,r),endCoalesce:()=>x.endRun(),requestUpdate:()=>this.requestUpdate()}}render(){let n=this.entityId;if(!So(n)||this.hass===void 0)return u;let i=this.sets();if(i.length===0)return c`<p class="qm-line">Put this page on a device first. Its quick menu comes from the device's menus.</p>`;let o=this.shownSet()??i[0],s=this.documentOf(o),a=$o(n);if(s===void 0||i.some(k=>x.documentOf(k)===void 0))return c`<p class="qm-line">Reading the menu…</p>`;let r=U(s).includes(n),d={list:"entity",entityId:n},l=r?oe(s,d):et(s,ie(n)),p=Cn("Which menu",r?"own":"type",[["type",a],["own","Its own menu"]],k=>{k==="own"?this.edit(o,Q=>Ii(Q,n)):this.edit(o,Q=>Te(Q,n)),this.selected=void 0}),g=this.viewHost(o,s),f=r&&this.selected!==void 0?l.find(k=>m(_(k),this.selected)):void 0,h=i.filter(k=>re(x.documentOf(k),s,n)),y=$e(h.flatMap(k=>k.owners),this.devices),b=this.entityName(),S=x.ownElsewhere(i,o,n),w=$e(S.flatMap(k=>k.owners),this.devices),R=w.length===1,G=i.filter(k=>!h.includes(k)&&!S.includes(k)),Y=$e(G.flatMap(k=>k.owners),this.devices);return c`
      <div class="qm-mode">${p}</div>
      <div class="qm-grid ${r?"own":"type"}">
        ${this.renderRing(o,s,l,r)}
        ${this.renderList(o,s,l,r)}
      </div>
      ${r?c`
        <p class="qm-line qm-how">Click a slot to change it. Drag it to another place to move it. Click a + to add one.</p>
        ${f!==void 0&&g!==void 0?this.renderSlotCard(g,o,d,f):u}
        <div class="qm-foot">
          <p class="qm-line">Shows on every tile of ${b}${y.length===0?"":c`, on ${Ne(y)}`}.</p>
          <button type="button" class="pe-btn" @click=${()=>{this.edit(o,k=>Te(k,n)),this.selected=void 0}}>
            ${v("undo")}<span>Back to the ${a.toLowerCase()}</span></button>
        </div>
        ${G.length===0?u:c`<div class="qm-foot qm-behind">
          <p class="qm-line warn">${Y.length===0?"Some devices":Ne(Y)} still ${Y.length===1?"uses":"use"} the ${a.toLowerCase()} for it.</p>
          <button type="button" class="pe-btn pe-go" @click=${()=>this.edit(o,k=>k)}>
            ${v("duplicate")}<span>Use it there too</span></button>
        </div>`}
        ${this.renderElsewhere(o,S,w,R)}`:c`
        <p class="qm-line">${Li(n)==="all"?"This tile uses the All menu":`Every ${a.replace(/ menu$/,"").toLowerCase()} uses the ${a.toLowerCase()}`}.${i.length===1?c` It is part of ${o.name}${y.length===0?"":c`, on ${Ne(y)}`}.`:u}</p>
        <div class="qm-acts">
          <button type="button" class="pe-btn pe-go" @click=${()=>this.edit(o,k=>Ii(k,n))}>
            ${v("plus")}<span>Give it its own menu</span></button>
          ${o.menuId===void 0||i.length>1?u:c`<button type="button" class="pe-btn"
            @click=${()=>{oi(void 0,ii("menus",o.menuId))}}>
            ${v("radial")}<span>Edit the ${a.toLowerCase()}</span></button>`}
        </div>
        ${this.renderElsewhere(o,S,w,R)}`}
      ${this.note===void 0?u:c`<p class="qm-line warn" role="alert">${this.note}</p>`}`}renderElsewhere(n,i,o,s){if(i.length===0)return u;let a=o.length===0?"Some devices have their":`${Ne(o)} ${s?"has its":"have their"}`;return c`<div class="qm-foot qm-behind qm-elsewhere">
      <p class="qm-line warn">${a} own menu for this. Your edits leave ${s?"it as it is":"them as they are"}.</p>
      <button type="button" class="pe-btn" @click=${()=>this.edit(n,r=>r,!0)}>
        ${v("duplicate")}<span>${s?"Make it the same too":"Make them the same too"}</span></button>
    </div>`}entityName(){let n=this.hass?.states[this.entityId]?.attributes?.friendly_name;return typeof n=="string"&&n.trim()!==""?n:this.entityId}slotName(n,i){let o=this.hass===void 0?void 0:{hass:this.hass,targets:this.targets,document:n};return o===void 0?"":Le(o,i)}pick(n,i,o,s){if(!i)return;if(s!==void 0){let r=_(s);this.selected=m(r,this.selected)?void 0:r;return}let a;this.edit(n,r=>{let d=mn(r,{list:"entity",entityId:this.entityId},{position:o,targets:this.targets});return a=d.id,d.document}),a!==void 0&&(this.selected=a,this.actionsOpen=a)}move(n,i,o){this.edit(n,s=>wn(s,{list:"entity",entityId:this.entityId},i,o))}onDotDown(n,i){if(n.button!==0)return;let o=n.currentTarget.closest(".qm-ring");o!==null&&(this.press={id:i,pointerId:n.pointerId,x:n.clientX,y:n.clientY,ring:o},n.currentTarget.setPointerCapture(n.pointerId))}onDotMove(n){let i=this.press;if(i===void 0||i.pointerId!==n.pointerId||this.drag===void 0&&Math.hypot(n.clientX-i.x,n.clientY-i.y)<5)return;let o=i.ring.getBoundingClientRect(),s=n.clientX-o.left,a=n.clientY-o.top;this.drag={id:i.id,x:s,y:a,to:xo(s-ae/2,a-ae/2)}}onDotUp(n,i){let o=this.press;if(o===void 0||o.pointerId!==n.pointerId)return;let s=this.drag;this.press=void 0,this.drag=void 0,s!==void 0&&(this.dragged=!0,s.to!==void 0&&(this.move(i,s.id,s.to),this.selected=s.id))}onDotCancel(){this.press=void 0,this.drag=void 0}onDotKey(n,i,o){let s=n.key==="ArrowRight"||n.key==="ArrowDown"?1:n.key==="ArrowLeft"||n.key==="ArrowUp"?-1:0;if(s===0||typeof o.position!="string")return;n.preventDefault();let a=Ee.indexOf(o.position);a<0||this.move(i,_(o),Ee[(a+s+Ee.length)%Ee.length])}renderRing(n,i,o,s){let a=this.icons,r=ae/2,d=s?this.drag:void 0,l=g=>{let f=(Ri[g]??0)*Math.PI/180;return{x:r+gt*Math.cos(f),y:r+gt*Math.sin(f)}},p=Ze().map(g=>({position:g,slot:o.find(f=>f.position===g)}));return c`<div class="qm-ring ${d===void 0?"":"dragging"}" aria-label="The quick menu around the tile">
      <svg class="qm-track" viewBox=${`0 0 ${ae} ${ae}`} aria-hidden="true"><circle cx=${r} cy=${r} r=${gt}></circle></svg>
      <div class="qm-tile" title=${this.entityName()}><span>${this.entityName()}</span></div>
      ${d?.to===void 0?u:c`<span class="qm-drop" style=${`left:${l(d.to).x}px;top:${l(d.to).y}px`} aria-hidden="true"></span>`}
      ${Ie(p,g=>g.slot===void 0?`free:${g.position}`:`slot:${_(g.slot)}`,({position:g,slot:f})=>{let{x:h,y}=l(g),b=Se(g).toLowerCase();if(f===void 0)return s?c`<button type="button" class="qm-dot free" style=${`left:${h}px;top:${y}px`}
              title=${`Add a slot at ${b}`} aria-label=${`Add a slot at ${b}`}
              @click=${()=>this.pick(n,s,g,void 0)}>${v("plus")}</button>`:c`<span class="qm-dot empty" style=${`left:${h}px;top:${y}px`} aria-hidden="true"></span>`;let S=Re(f),w=_(f),R=s&&m(w,this.selected),G=this.slotName(i,f),Y=a===void 0?u:ot({icons:a},S.icon,18,S.color);if(!s)return c`<span class="qm-dot ro" style=${`left:${h}px;top:${y}px;--c:${S.color}`} title=${`${G}, ${b}`}>${Y}</span>`;let k=d!==void 0&&m(d.id,w),Q=k?{x:d.x,y:d.y}:{x:h,y};return c`<button type="button" class="qm-dot ${R?"on":""} ${k?"held":""} ${f.isVisible===!1?"off":""}"
            style=${`left:${Q.x}px;top:${Q.y}px;--c:${S.color}`}
            title=${`${G}, ${b}. Drag to move it.`} aria-label=${`${G}, ${b}. The arrow keys move it.`} aria-pressed=${R?"true":"false"}
            @pointerdown=${j=>this.onDotDown(j,w)} @pointermove=${j=>this.onDotMove(j)}
            @pointerup=${j=>this.onDotUp(j,n)} @pointercancel=${()=>this.onDotCancel()}
            @keydown=${j=>this.onDotKey(j,n,f)}
            @click=${()=>{if(this.dragged){this.dragged=!1;return}this.pick(n,s,g,f)}}>${Y}</button>`})}
    </div>`}renderList(n,i,o,s){let a=Ze().flatMap(r=>{let d=o.find(l=>l.position===r);return d===void 0?[]:[{position:r,slot:d}]});return c`<ul class="qm-list">
      ${a.map(({position:r,slot:d})=>{let l=Se(r),p=l.charAt(0)+l.slice(1).toLowerCase(),g=Re(d),f=s&&m(_(d),this.selected),h=c`<i class="qm-c" style=${`--c:${g.color}`}></i><b>${this.slotName(i,d)}</b><small>${p}${d.isVisible===!1?", hidden":""}</small>`;return c`<li>${s?c`<button type="button" class="qm-row ${f?"on":""} ${d.isVisible===!1?"off":""}" aria-pressed=${f?"true":"false"} @click=${()=>this.pick(n,s,r,d)}>${h}</button>`:c`<div class="qm-row ro">${h}</div>`}</li>`})}
      ${a.length===0?c`<li class="qm-line">${s?"No slots yet. Click a + on the ring to add one.":"This menu is empty."}</li>`:u}
    </ul>`}renderSlotCard(n,i,o,s){let a=_(s),r=Re(s),d=Bn(s),l=gn(s),p=s.isVisible!==!1,g=typeof s.position=="string"?Se(s.position):"",f=Yn(n,o,s),h=m(this.actionsOpen,a)||!f.known,y=this.icons===void 0?u:ot({icons:this.icons},r.icon,16,r.color),b=Gn(n,o,s),S=b.flatMap(w=>w.tiles).find(w=>w.raw===l)?.label??hn(l);return c`<div class="qs" aria-label=${`Slot: ${Le(n,s)}`}>
      <div class="qs-head">
        <span class="qs-glyph" style=${`--c:${r.color}`}>${y}</span>
        <span class="qs-title"><b>${Le(n,s)}</b><small>${g.charAt(0)+g.slice(1).toLowerCase()}${p?"":", hidden on the watch"}</small></span>
        <button type="button" class="qs-icon ${p?"":"off"}" aria-pressed=${p?"false":"true"}
          title=${p?"Shown on the watch. Click to hide it.":"Hidden on the watch. Click to show it."}
          aria-label=${p?"Hide on the watch":"Show on the watch"}
          @click=${()=>this.edit(i,w=>vn(w,o,a,!p))}>${v(p?"show":"hide")}</button>
        <button type="button" class="qs-icon danger" title="Remove this slot" aria-label="Remove this slot"
          @click=${()=>{this.edit(i,w=>yn(w,o,a)),this.selected=void 0}}>${v("delete")}</button>
      </div>
      <div class="qs-sec">
        <h5>What it does</h5>
        ${h?c`${f.known?u:c`<div class="hint warn">A newer app wrote this action. A watch with an older app cannot run it until the app is updated. Pick another action to replace it.</div>`}
            ${Un(n.icons,l,b,w=>{this.edit(i,R=>xn(R,o,a,w,n.targets)),this.actionsOpen=void 0})}
            <button type="button" class="qs-change" @click=${()=>{this.actionsOpen=void 0}}>Done</button>`:c`<button type="button" class="qs-action" aria-expanded="false" @click=${()=>{this.actionsOpen=a}}>
              <span class="qs-glyph sm" style=${`--c:${r.color}`}>${y}</span><b>${S}</b><span class="qs-change-t">Change</span></button>`}
        <div class="qs-fields">${f.fields}</div>
      </div>
      ${f.voice===void 0?u:c`<div class="qs-sec"><h5>Voice</h5><div class="qs-fields me-voice">${f.voice}</div></div>`}
      <div class="qs-sec">
        <h5>Icon and color</h5>
        <div class="qs-look">
          <div class="ts-stack">${En({icons:n.icons,symbols:n.symbols},typeof s.icon=="string"?s.icon:"",w=>this.edit(i,R=>bn(R,o,a,w)),`qm:icon:${a}`,{tint:typeof s.color=="string"?s.color:d?.color})}</div>
          <div class="ts-no-alpha ts-stack">${Mn("Color",typeof s.color=="string"?s.color:void 0,w=>{w!==void 0&&this.edit(i,R=>kn(R,o,a,w))},!1,d?.color)}</div>
        </div>
      </div>
    </div>`}static{this.styles=[on,nn,Qn,Vn,T`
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
  `]}};$([L({attribute:!1})],P.prototype,"hass",2),$([L({attribute:!1})],P.prototype,"icons",2),$([L({attribute:!1})],P.prototype,"entityId",2),$([L({attribute:!1})],P.prototype,"library",2),$([L({attribute:!1})],P.prototype,"store",2),$([L({attribute:!1})],P.prototype,"owners",2),$([L({attribute:!1})],P.prototype,"devices",2),$([L({attribute:!1})],P.prototype,"device",2),$([L({attribute:!1})],P.prototype,"targets",2),$([L({attribute:!1})],P.prototype,"catalogKnown",2),$([L({attribute:!1})],P.prototype,"statusPagesKnown",2),$([L({attribute:!1})],P.prototype,"httpLibrary",2),$([ee()],P.prototype,"note",2),$([ee()],P.prototype,"selected",2),$([ee()],P.prototype,"actionsOpen",2),$([ee()],P.prototype,"drag",2);customElements.get("wa-tile-quick-menu")||customElements.define("wa-tile-quick-menu",P);var Di=[2e3,5e3,1e4,2e4,3e4],To={set:(t,e)=>setTimeout(t,e),clear:t=>clearTimeout(t)},de=class{constructor(e,n=To){this.target=e;this.clock=n;this.at="saved";this.misses=0}get state(){return this.at}get onItsWay(){return this.at==="soon"||this.at==="editing"||this.at==="saving"}changed(){if(this.running===void 0){if(!this.target.dirty()){this.stop(),this.misses=0,this.go("saved");return}this.at!=="offline"&&this.go("soon"),this.later(1e3)}}wake(){this.running!==void 0||this.at!=="offline"&&this.at!=="trouble"||(this.misses=0,this.later(0))}async now(){for(let e=0;e<3;e++)if(this.running!==void 0)await this.running;else if(this.target.dirty()){if(await this.send()!=="saved")return!1}else return this.changed(),!0;return!this.target.dirty()}stop(){this.timer!==void 0&&this.clock.clear(this.timer),this.timer=void 0}later(e){this.stop(),this.timer=this.clock.set(()=>{this.timer=void 0,this.due()},e)}due(){if(this.running===void 0){if(!this.target.dirty()){this.changed();return}if(this.hold?.()===!0){this.go("editing"),this.later(400);return}if(this.ask?.()===!0){this.go("asking");return}this.send()}}send(){this.stop();let e,n=new Promise(i=>{e=i});return this.running=n,this.go("saving"),this.target.send().catch(()=>"trouble").then(i=>{this.running=void 0,this.ended(i),e(i)}),n}ended(e){if(e==="saved"){this.misses=0,this.at="saved",this.target.dirty()?this.changed():this.onState?.();return}if(!this.target.dirty()){this.changed();return}e!=="refused"&&(this.later(Di[Math.min(this.misses,Di.length-1)]),this.misses++),this.go(e)}go(e){e!==this.at&&(this.at=e,this.onState?.())}};var Io=5e3,Oo=new Set(["unavailable","conflict","timeout","unknown_command","unknown_error","home_assistant_error","busy","unknown"]);function Ei(t){return t.ok?"saved":t.code==="offline"?"offline":Oo.has(t.code??"unknown")?"trouble":"refused"}function le(t){return t.connection.connected===!1}var Ro="No connection to Home Assistant.",yt=class{constructor(e,n,i){this.key=e;this.draft=n;this.env=i;this.auto=new de({dirty:()=>X(this.key)===this.draft&&this.draft.dirty,send:()=>this.send()}),n.listen(()=>this.auto.changed()),n.dirty&&this.auto.changed()}flush(){if(this.draft.saving)return this.auto.now();if(!(!this.draft.dirty||this.auto.state==="refused"||le(this.env.hass)))return this.auto.now()}async send(){let{hass:e,store:n,item:i,kind:o}=this.env,s;if(le(e))s={ok:!1,revision:this.draft.revision,merged:!1,code:"offline",message:Ro};else{let a=ni(e,n,i);s=await Zn(this.draft,{prepare:jn(()=>this.draft.base,()=>this.env.hass.states),...a,fetch:async()=>{let r=await a.fetch(),d=Wt(r.document);return d===void 0?r:{...r,document:ve(d,o)}}})}return this.last=s,this.onEnd?.(s),Ei(s)}},Ae=new WeakMap,H,We,M=new de({dirty:()=>x.dirty,send:async()=>H===void 0?"trouble":le(H.hass)?"offline":(We=await x.save(H.hass,H.store),We===void 0?"saved":le(H.hass)?"offline":"trouble")}),Ci=new Set;var ce;function wa(){for(let[,t]of st())if(t.dirty&&!t.saving&&Ae.get(t)?.auto.onItsWay!==!0)return!0;return x.dirty&&!x.saving&&!M.onItsWay}function pe(){ce?.writeTyped();let t=[];for(let[,e]of st()){let n=Ae.get(e),i=n===void 0?e.saveDone:n.flush();i!==void 0&&t.push(i)}return x.dirty&&(H===void 0||!le(H.hass))&&t.push(M.now()),t.length===0?void 0:Lo(Promise.allSettled(t))}function Lo(t){return Promise.race([t,new Promise(e=>{setTimeout(e,Io)})])}typeof window<"u"&&(window.document?.addEventListener?.("visibilitychange",()=>{window.document.visibilityState==="hidden"&&pe()}),window.addEventListener("beforeunload",t=>{ce?.writeTyped(),!(!ti()&&!x.dirty)&&(pe(),t.preventDefault(),t.returnValue="")}));var Do=new Set(["text","search","url","email","password","number","tel",""]);function Co(t){let e=t?.activeElement??null;for(;e?.shadowRoot?.activeElement;)e=e.shadowRoot.activeElement;if(e==null)return!1;let n=e.tagName.toUpperCase();return n==="TEXTAREA"||n==="INPUT"&&Do.has(e.type)||e.isContentEditable}var Mo=["refused","asking","offline","trouble","saving","editing","soon","saved"],Mi=class{constructor(e){this.host=e;this.said=new Set}follow(){let{draft:e,hass:n,item:i,recordKey:o}=this.host;if(this.stopMenus===void 0&&this.host.isConnected&&(ce=this,this.stopMenus=x.listen(()=>M.changed()),x.onStep=r=>this.host.draft?.aside(r),M.hold=()=>this.holding(),M.onState=()=>this.menusMoved()),n!==void 0&&this.host.lib.store!==void 0&&(H={hass:n,store:this.host.lib.store}),e===void 0||n===void 0||i===void 0||o===void 0){this.leavePage();return}let s={hass:n,store:this.host.lib.store,item:i,kind:this.host.previewKind};e.device=s.kind;let a=Ae.get(e);a===void 0&&(a=new yt(o,e,s),Ae.set(e,a)),a.env=s,a!==this.page&&(this.leavePage(),this.said.clear(),this.page=a,a.auto.hold=()=>this.holding(),a.auto.ask=()=>this.mustAsk()&&this.ask(),a.auto.onState=()=>{a.auto.state==="saved"&&this.unsay(),this.host.requestUpdate()},a.onEnd=r=>this.ended(r))}detach(){this.writeTyped(),ce===this&&(ce=void 0),this.leavePage(),this.after=void 0,this.stopMenus?.(),this.stopMenus!==void 0&&(x.onStep=void 0),this.stopMenus=void 0,M.hold=void 0,M.onState=void 0}writeTyped(){this.host.writeTypedName()}leavePage(){let e=this.page;this.page=void 0,e!==void 0&&(e.auto.hold=void 0,e.auto.ask=void 0,e.auto.onState=void 0,e.onEnd=void 0,e.auto.state==="asking"&&e.auto.changed())}holding(){let{draft:e,gesture:n,scrub:i,selectedTileId:o}=this.host;return n!==void 0||i.active||e?.inRun===!0&&Co(this.host.renderRoot)?!0:o!==void 0&&this.speakerWarning()?.tiles.some(s=>be(s.tile.id,o))===!0}get state(){let e=this.page?.auto.state??"saved",n=this.host.nameTyped?"editing":"saved";return Mo.find(i=>i===e||i===M.state||i===n)??"saved"}get words(){let e=this.page?.last,n=this.state==="refused"&&e!==void 0?Be(e,this.host.previewKind)?.text:void 0;return Xt(this.state,n)}speakerWarning(){let{draft:e,recordKey:n}=this.host;if(!(e?.dirty!==!0||n===void 0||Ci.has(n)))return Fn(e.document,this.host.context.voiceDefaults,e.base)}mustAsk(){return this.speakerWarning()!==void 0}ask(){return this.host.saveAsk=!0,this.host.requestUpdate(),!0}answered(e){let n=this.host.recordKey;n!==void 0&&Ci.add(n),this.host.saveAsk=!1;let i=this.after;this.after=void 0,e&&(i===void 0?this.now(!0):this.go(i))}async now(e=!1){if(this.follow(),this.host.writeTypedName(),this.host.gesture!==void 0)return;if(!e&&this.mustAsk()){this.ask();return}this.said.clear();let n=this.page,i=n!==void 0&&(this.host.draft?.dirty===!0||this.host.draft?.saving===!0);return n!==void 0&&i&&await n.auto.now(),x.dirty&&await M.now(),i?n.last:void 0}go(e){if(this.follow(),this.host.writeTypedName(),this.mustAsk()){this.after=e,this.ask();return}let n=pe();n===void 0?e():n.then(e,e)}wake(){this.page?.auto.wake(),M.wake()}menusMoved(){this.host.requestUpdate(),M.state==="trouble"&&We!==void 0?this.say({kind:"warn",text:We}):M.state==="saved"&&!x.dirty&&this.host.note===void 0&&this.say({kind:"ok",text:"The quick menu is saved. It reaches its devices the next time they check."})}ended(e){let n=this.host.draft;e.ok&&this.unsay(),this.host.pageSaved(e);let i=this.news(),o=Eo(e)?void 0:Be(e,this.host.previewKind);o!==void 0&&e.code==="unauthorized"&&(o={...o,action:this.copyAction}),i!==void 0&&this.say(i),o!==void 0&&!(i!==void 0&&o.kind==="ok")&&this.say(i===void 0?o:{...i,kind:o.kind,text:`${i.text} ${o.text}`}),n!==void 0&&this.host.requestUpdate()}unsay(){this.mine!==void 0&&this.host.note===this.mine&&this.mine.kind==="err"&&(this.host.note=void 0)}get copyAction(){return{label:"Make a copy",run:()=>{this.host.note=void 0,this.host.openCopy()}}}notYours(){let e=Jt(this.host.previewKind);this.said.has(e)||this.host.note!==void 0||this.say({kind:"warn",text:e,action:this.copyAction})}say(e){e.action===void 0&&this.said.has(e.text)||(this.said.add(e.text),this.mine=e,this.host.note=e)}cameIn(e){let n=this.news();n!==void 0?this.say(n):e&&this.say({kind:"ok",text:"Changes made somewhere else came in. Yours are kept."})}news(){let e=this.host.draft;if(e===void 0)return;let n=e.takeMergeNews(),i=Zt(n,o=>this.nameOf(o));if(i!==void 0)return n.clashes.length===0?{kind:"warn",text:i}:{kind:"warn",text:i,action:{label:"Use theirs",run:()=>this.useTheirs(n.clashes)}}}nameOf(e){let n=qt(this.host.draft?.document??{schemaVersion:1,pages:[]}),i=n.flatMap(s=>E(s)).find(s=>I(s)&&s.id===e),o=i===void 0?"":ye(i,this.host.hass?.states,n);return o===""?"A tile":o}useTheirs(e){let n=this.host.draft;if(n===void 0)return;n.endCoalesce();let i=Xn(n.document,Qt(n.document,e),n.device);this.host.note=this.host.edit(i)?this.undoable("Theirs is used now."):{kind:"ok",text:"That was changed again meanwhile."}}putBack(){this.host.across("putBack",()=>{this.host.draft?.putBack()===!0&&(this.host.note=this.undoable("Back to how it was when you opened it."),this.host.requestUpdate())})}undoable(e){return{kind:"ok",text:e,action:{label:"Undo",run:()=>{this.host.note=void 0,this.host.undo()}}}}};function Eo(t){return t.ok?t.alreadySaved===!0:Ei(t)!=="refused"}var N={title:"Earlier versions",hint:"How this page was before each time it was changed",none:"No earlier versions yet. They appear here after you change the page.",use:"Use this version",back:"The page is back to how it was.",unsaved:"Your last change is not saved yet. Try again when it is.",gone:"This version is not kept any more."};function Ni(t,e=Date.now(),n){let i=new Date(t*1e3),o=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime(),s=Math.round((o(new Date(e))-o(i))/864e5),a=i.getFullYear()===new Date(e).getFullYear();return`Before ${s===0?"today":s===1?"yesterday":i.toLocaleDateString(n,{month:"short",day:"numeric",...a?{}:{year:"numeric"}})}, ${i.toLocaleTimeString(n,{hour:"numeric",minute:"2-digit"}).replace(/\s/g,"\xA0")}`}function Ai(t){return t===null||t===""?"Changed in Home Assistant":`Changed on ${t}`}var No="dialog.lib-versions",_i={watch:[112,136],iphone:[84,176]},Ao={watch:[220,268],iphone:[188,380]},Wo=3,Wi=class{constructor(e,n){this.host=e;this.input=n;e.addController(this)}hostUpdated(){if(this.at===void 0)return;let n=this.host.renderRoot?.querySelector?.(No);n&&!n.open&&typeof n.showModal=="function"&&n.showModal(),this.focusNext!==void 0&&(n?.querySelector(this.focusNext)?.focus(),this.focusNext=void 0)}hostDisconnected(){this.at=void 0}get open(){return this.at!==void 0}async openPage(e){let n={page:e,pages:new Map,busy:!1};if(this.set(n),!await Ki(e.id))return this.fail(n,N.unsaved);let{hass:i}=this.input();if(i!==void 0)try{let{versions:o}=await en(i,e.id);if(this.at?.page!==e)return;this.set({...this.at,versions:o}),await Promise.all(o.map(s=>this.read(i,e,s.id)))}catch(o){this.fail(n,q(o))}}async read(e,n,i){let o=null;try{let s=await tn(e,n.id,i);o=qi(s.page,n.kind).pages[0]??null}catch{}this.at?.page===n&&this.set({...this.at,pages:new Map(this.at.pages).set(i,o)})}fail(e,n){this.at?.page===e.page&&this.set({...this.at,busy:!1,problem:n})}close(){this.at===void 0||this.at.busy||(this.at=void 0,this.host.requestUpdate())}show(e){let n=this.at;if(n===void 0||n.busy)return;this.focusNext=e!==void 0?".pv-use":n.large===void 0?void 0:`[data-version="${n.large}"]`;let{large:i,problem:o,...s}=n;this.set(e===void 0?s:{...s,large:e})}async use(){let e=this.at,{store:n}=this.input();if(e===void 0||e.busy||e.large===void 0||n===void 0)return;let{problem:i,...o}=e;this.set({...o,busy:!0});let{page:s,large:a}=e,r=await this.goBack(n,s,a);if(typeof r=="string")return this.fail(e,r);this.at=void 0,this.host.requestUpdate();let{undo:d}=r;if(d===null)return Tn(N.back);Sn({text:N.back,undo:async()=>{if(!await Ki(s.id))return tt(N.unsaved);let l=await this.goBack(n,s,d);return typeof l=="string"?tt(l):void 0}})}async goBack(e,n,i){let o=at({kind:"pages",id:n.id}),s=X(o)?.base,a=await e.restorePage(n.id,i);if(!a.ok)return a.code==="not_found"?N.gone:a.text;let r=qi(a.reply.page,n.kind),d=ei(o,r,a.reply.revision,s);return this.input().wentBack?.(n.id,r,a.reply.revision),d!==void 0&&X(o)?.apply(d),this.host.requestUpdate(),a.reply}render(){let e=this.at;if(e===void 0)return u;let{title:n}=N,i=e.versions?.find(o=>o.id===e.large);return c`<dialog class="new-dialog lib-new lib-versions" aria-label=${`${n} of ${e.page.name}`} @close=${()=>this.shut()}
      @cancel=${o=>{o.preventDefault(),i===void 0?this.close():this.show(void 0)}}>
      <div class="lib-new-form">
        <div class="new-head"><h2>${n}</h2><span class="pv-name">${e.page.name}</span>
          <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${e.busy} @click=${()=>this.close()}>${v("close")}</button></div>
        ${i===void 0?this.renderList(e):this.renderLarge(e,i)}
      </div>
    </dialog>`}renderList(e){let{versions:n}=e,i=qo(e.page.kind);return e.problem!==void 0&&n===void 0?c`<div class="new-body pv-body pv-empty"><p role="alert">${e.problem}</p></div>`:n?.length===0?c`<div class="new-body pv-body pv-empty"><span class="pv-none" aria-hidden="true">${v("undo")}</span><p>${N.none}</p></div>`:c`<div class="new-body pv-body" aria-busy=${n===void 0?"true":"false"}>
      <p class="pv-hint">${N.hint}. Pick one to see it large.</p>
      <div class="pv-grid" style=${i}>${n===void 0?Array.from({length:Wo},()=>c`<div class="pv-card waiting" aria-hidden="true"><span class="pv-pic"></span><span class="pv-when"></span><span class="pv-by"></span></div>`):Ie(n,o=>o.id,o=>{let s=e.pages.get(o.id);return c`<button type="button" class="pv-card" data-version=${o.id} ?disabled=${s===null} title=${s===null?N.gone:u} @click=${()=>this.show(o.id)}>
            <span class="pv-pic ${s===void 0?"waiting":""}" aria-hidden="true">${s===void 0?u:s===null?v("close"):this.picture(e,s,_i)}</span>
            <span class="pv-when">${Ni(o.until)}</span><span class="pv-by">${Ai(o.by)}</span>
          </button>`})}</div>
    </div>`}renderLarge(e,n){let i=e.pages.get(n.id);return c`<div class="new-body pv-body pv-one">
        <span class="pv-large">${i==null?u:this.picture(e,i,Ao)}</span>
        <div class="pv-words">
          <h3>${Ni(n.until)}</h3>
          <p>${Ai(n.by)}</p>
          <p class="pv-hint">The page as it is now is kept as an earlier version too, so you can always come back to it.</p>
          ${e.problem===void 0?u:c`<p class="lt-line err" role="alert">${e.problem}</p>`}
        </div>
      </div>
      <div class="new-foot">
        <button type="button" class="lib-new-btn pv-all" ?disabled=${e.busy} @click=${()=>this.show(void 0)}>${v("left")}<span>All versions</span></button>
        <span class="new-count"></span>
        <button type="button" class="lib-new-btn primary pv-use" ?disabled=${e.busy||!i} @click=${()=>{this.use()}}>${e.busy?"Putting it back\u2026":N.use}</button>
      </div>`}picture(e,n,i){let{kind:o}=e.page,s=this.input().picture(n,o,...i[o]);return c`<span class="pv-screen ${o}">${s}</span>`}set(e){this.at=e,this.host.requestUpdate()}shut(){this.at!==void 0&&(this.at=void 0,this.host.requestUpdate())}};function qo(t){return`--pv-h:${_i[t][1]}px`}function qi(t,e){return ve({schemaVersion:1,pages:[t]},e)}async function Ki(t){let e=()=>X(at({kind:"pages",id:t}))?.dirty===!0;return e()&&await pe(),!e()}var La=T`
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
`;var Ko="dialog.lib-copy-kind";function _o(t){return`${t==="iPhone"?"an":"a"} ${t}`}var Fi=class{constructor(e,n){this.host=e;this.input=n;e.addController(this)}hostUpdated(){if(this.form===void 0)return;let n=this.host.renderRoot?.querySelector?.(Ko);n&&!n.open&&typeof n.showModal=="function"&&n.showModal()}hostDisconnected(){this.form=void 0}get open(){return this.form!==void 0}openPage(e){let n=this.input(),i=lt(pn(e,n.devices));this.form=vi(e,i,Ce(i,n.devices,n.locked));let o=se(e.item,i,this.options(n,i));this.seen={page:o.page,leftOut:V(o.leftOut,i,n.devices)},this.host.requestUpdate()}openTiles(e,n,i){i.length!==0&&(this.form={what:"tiles",page:e,tileIds:[...i],kind:lt(n),busy:!1},this.seen=void 0,this.host.requestUpdate())}close(){this.form===void 0||this.form.busy||(this.form=void 0,this.seen=void 0,this.host.requestUpdate())}render(){let e=this.form;if(e===void 0)return u;let n=this.input(),i=e.what==="page"?`Copy ${e.name} to ${_o(O(e.kind,n.devices))}`:`Copy ${this.tilesName(e,n)} to which ${O(e.kind,n.devices)} page?`;return c`<dialog class="new-dialog lib-new lib-copy-kind" aria-label=${i} @close=${()=>this.shut()}
      @cancel=${o=>{o.preventDefault(),this.close()}}>
      <div class="lib-new-form">
        <div class="new-head"><h2>${i}</h2><span class="spacer"></span>
          <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${e.busy} @click=${()=>this.close()}>${v("close")}</button></div>
        ${e.done!==void 0?this.renderDone(e.done,n):e.what==="page"?this.renderPage(e,n):this.renderTiles(e,n)}
      </div>
    </dialog>`}renderPage(e,n){let i=Ce(e.kind,n.devices,n.locked),o=O(e.kind,n.devices),s=ht(e,i,n.admin),a=e.kind==="watch",r=this.seen===void 0?void 0:n.picture?.(this.seen.page,e.kind,a?132:112);return c`<div class="new-body ck-page">
        ${r===void 0?u:c`<div class="ck-pic ${a?"watch":""}">${r}</div>`}
        <div class="ck-words">
          <p>You get a new ${o} page with the same tiles, arranged for the ${a?"small":"bigger"} screen.</p>
          <p>After that they are two pages. A change to one never touches the other.</p>
          ${(this.seen?.leftOut??[]).map(d=>c`<p class="ck-left">${d}</p>`)}
          ${i.length===0?c`<p class="ck-left">Your home has no ${o} that can take it yet. The copy waits in your pages.</p>`:c`<div class="ck-devs" role="group" aria-label="Show it on">${Nn(i.map(d=>({ownerId:d.ownerId,name:d.name,kind:d.kind,color:n.colorOf?.(d.ownerId),on:e.owners.some(l=>m(l,d.ownerId)),title:`Show the copy on ${d.name}`,busy:e.busy}))).map(d=>An(d,(l,p)=>this.set(bi(e,i,l,p))))}</div>`}
          ${e.note===void 0?u:c`<p class="lt-line ${e.note.kind}" role="alert">${e.note.text}</p>`}
        </div>
      </div>
      <div class="new-foot">
        <span class="new-count">${s??u}</span>
        <button type="button" class="lib-new-btn" ?disabled=${e.busy} @click=${()=>this.close()}>Cancel</button>
        <button type="button" class="lib-new-btn primary ck-make" ?disabled=${e.busy||s!==void 0||n.store===void 0}
          title=${s??"Make the copy"} @click=${()=>{this.makePage(e)}}>${e.busy?"Copying\u2026":"Make the copy"}</button>
      </div>`}async makePage(e){let n=this.input();if(n.store===void 0||e.busy)return;let i={...e,busy:!0};this.set(i);let o=await ki(n.store,e,n.devices,n.admin);this.form===i&&this.set(o)}renderTiles(e,n){let i=O(e.kind,n.devices),o=Me(e.page,e.tileIds),{leftOut:s}=se({...e.page,id:"",items:o},e.kind,this.options(n,e.kind)),a=s.length===o.length,r=n.library===void 0||a?[]:xi(n.library,e.kind,o,n.devices);return c`<div class="new-body">
        ${V(s,e.kind,n.devices).map(d=>c`<p class="ck-left">${d}</p>`)}
        ${a?u:r.length===0?c`<p class="ck-left">Your home has no ${i} page these can go on yet. Make one with New page, or copy the whole page.</p>`:c`<div class="ck-list">${r.map(d=>c`<button type="button" class="ck-to" ?disabled=${d.off||e.busy} @click=${()=>{this.makeTiles(e,d.itemId)}}>
              ${v(e.kind==="watch"?"watch":"phone")}<span>${d.name}</span><small>${d.where}</small></button>`)}</div>`}
        ${e.note===void 0?u:c`<p class="lt-line ${e.note.kind}" role="alert">${e.note.text}</p>`}
      </div>`}async makeTiles(e,n){let i=this.input();if(i.store===void 0||e.busy)return;let{note:o,...s}=e,a={...s,busy:!0};this.set(a);let r=await Pi(i.store,e.page,e.tileIds,n,e.kind,this.options(i,e.kind));this.form===a&&this.set(r.ok?{...s,done:{itemId:n,said:Si(r,this.tilesName(e,i)),leftOut:V(r.leftOut,e.kind,i.devices)}}:{...s,note:{kind:"err",text:`Not copied. ${r.text}`}})}renderDone(e,n){return c`<div class="new-body ck-done" role="status">
        <p>${e.said}</p>
        ${e.leftOut.map(i=>c`<p class="ck-left">${i}</p>`)}
      </div>
      <div class="new-foot">
        <span class="new-count"></span>
        <button type="button" class="lib-new-btn" @click=${()=>this.close()}>Done</button>
        <button type="button" class="lib-new-btn primary ck-open" @click=${()=>{this.close(),n.onOpen(e.itemId)}}>Open it</button>
      </div>`}tilesName(e,n){return $i(Me(e.page,e.tileIds),this.options(n,e.kind))}options(e,n){return{...e.library===void 0?{}:{hasPage:Ti(e.library,n)},...e.nameOf===void 0?{}:{nameOf:e.nameOf}}}set(e){this.form=e,this.host.requestUpdate()}shut(){this.form!==void 0&&(this.form=void 0,this.seen=void 0,this.host.requestUpdate())}},qa=T`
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
`;var wt="houselitPage",ji=1,Fo=2*1024*1024,kt=/^[a-z0-9_]+\.[a-z0-9_]+$/,zi=new Set(["id"]);function Ui(t,e){let n=t[e];if(!I(n))return"";let i=n.attributes;return I(i)&&typeof i.friendly_name=="string"?i.friendly_name:""}function vt(t,e,n,i=0){if(!(i>64)){if(typeof t=="string"){e(t,n);return}if(Array.isArray(t)){for(let o of t)vt(o,e,n,i+1);return}if(I(t))for(let[o,s]of Object.entries(t))vt(s,e,o,i+1)}}function bt(t,e,n,i=0){if(i>64)return t;if(typeof t=="string")return n!==void 0&&zi.has(n)?t:e(t);if(Array.isArray(t))return t.map(o=>bt(o,e,n,i+1));if(I(t)){let o={};for(let[s,a]of Object.entries(t))o[s]=bt(a,e,s,i+1);return o}return t}function Vi(t,e){let n=new Set,i=[],o=s=>{n.has(s)||!e(s)||(n.add(s),i.push(s))};return vt(t,(s,a)=>{if(!(a!==void 0&&zi.has(a)))if(kt.test(s))o(s);else for(let r of Ct(s))o(r)}),i}function Va(t,e,n){let i=Kn(t),o={};for(let s of Vi(i,a=>Object.hasOwn(e,a)))o[s]=Ui(e,s);return Rn({[wt]:ji,name:fe(i),...n===void 0?{}:{device_kind:n},page:i,entities:o})}function Ba(t){let e=fe(t).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,40);return`houselit-page-${e===""?"page":e}.json`}var Hi="This is not a shared page. In Pages, open a page's \xB7\xB7\xB7 and pick Share page, then copy all of the text.";function qe(t){if(I(t)&&!(!Array.isArray(t.items)&&!I(t.dynamicConfig)))return t}function B(t){let e=t.trim();if(e==="")return{ok:!1,error:"Paste the text of a shared page."};if(new TextEncoder().encode(e).length>Fo)return{ok:!1,error:"This text is too big for one page."};let n;try{n=JSON.parse(e)}catch{return{ok:!1,error:"This text is cut short or changed. Copy all of it again."}}if(!I(n))return{ok:!1,error:Hi};let i,o={},s;if(wt in n){let a=n[wt];if(typeof a!="number"||a>ji)return{ok:!1,error:"This page was shared from a newer version. Update the integration, then paste it again."};if(i=qe(n.page),(n.device_kind==="watch"||n.device_kind==="iphone")&&(s=n.device_kind),I(n.entities))for(let[r,d]of Object.entries(n.entities))kt.test(r)&&(o[r]=typeof d=="string"?d:"")}else if(Array.isArray(n.pages)){let a=n.pages.filter(r=>qe(r)!==void 0);if(a.length>1)return{ok:!1,error:"This text has more than one page. Share one page at a time."};i=qe(a[0])}else i=qe(n);if(i===void 0)return{ok:!1,error:Hi};if(Ln(i))return{ok:!1,error:"This page has a color in it that is not a color, so it was not read."};if(Object.keys(o).length===0)for(let a of Vi(i,r=>Ft(r)==="entity"))o[a]="";return{ok:!0,share:{page:i,entities:o,...s===void 0?{}:{deviceKind:s}}}}function xt(t,e){let n=new Map;for(let i of Object.keys(e)){let o=i.split(".")[0]??"",s=n.get(o)??[];s.push({entityId:i,name:Ui(e,i)||i}),n.set(o,s)}for(let i of n.values())i.sort((o,s)=>o.name.localeCompare(s.name));return Object.entries(t.entities).filter(([i])=>!Object.hasOwn(e,i)).map(([i,o])=>{let s=i.split(".")[0]??"";return{entityId:i,domain:s,name:o,choices:n.get(s)??[]}})}function Ga(t){let e={};for(let n of t){if(n.name==="")continue;let i=n.choices.filter(o=>o.name.toLowerCase()===n.name.toLowerCase());i.length===1&&(e[n.entityId]=i[0].entityId)}return e}function Ho(t){let e=0,n=t.backgroundImageId;typeof n=="string"&&n.trim()!==""&&!nt(n)&&(e+=1);for(let i of E(t))typeof i.iconPhotoId=="string"&&i.iconPhotoId.trim()!==""&&(e+=1);return e}function Pt(t,e){return{name:fe(t.page),tiles:E(t.page).length,entities:Object.keys(t.entities).length,missing:xt(t,e).length,photos:Ho(t.page)}}function Bi(t){let e=(i,o,s=`${o}s`)=>`${i} ${i===1?o:s}`,n=`${t.name}: ${e(t.tiles,"tile")}, ${e(t.entities,"entity","entities")}.`;return t.missing>0&&(n+=` ${t.missing} ${t.missing===1?"is":"are"} not in this home. Pick yours below, or leave ${t.missing===1?"it":"them"}.`),t.photos>0&&(n+=` ${e(t.photos,"photo")} stay${t.photos===1?"s":""} behind.`),n}function $t(t,e){if(t.deviceKind===e)return{page:te(t.page,e),leftOut:[]};let n=se(t.page,e);return t.deviceKind===void 0?{page:te(t.page,e),leftOut:n.leftOut}:n}function Gi(t,e,n){let i=new Map;for(let[r,d]of Object.entries(e))d!==""&&d!==r&&kt.test(d)&&i.set(r,d);let o=$t(t,n).page,s=i.size===0?structuredClone(o):bt(o,r=>i.get(r)??Mt(r,i)),a=s.backgroundImageId;if(typeof a=="string"&&a.trim()!==""&&!nt(a)&&delete s.backgroundImageId,Array.isArray(s.items))for(let r of s.items)I(r)&&(delete r.iconPhotoId,delete r.iconPhotoLook);return s}var jo="dialog.lib-share-page";function zo(t,e){try{let n=URL.createObjectURL(new Blob([t],{type:"application/json"})),i=document.createElement("a");return i.href=n,i.download=e,document.body.append(i),i.click(),i.remove(),setTimeout(()=>URL.revokeObjectURL(n),1e4),!0}catch{return!1}}function Za(t,e){let n=async s=>{let a=s.currentTarget.closest("dialog")?.querySelector("textarea.sp-text"),r=!1;if(navigator.clipboard?.writeText!==void 0)try{await navigator.clipboard.writeText(t.text),r=!0}catch{}if(!r&&a){a.focus(),a.select(),a.setSelectionRange(0,a.value.length);try{r=document.execCommand("copy")}catch{r=!1}}r||(r=await si(t.text)),e.onSaid(r?{kind:"ok",text:"Copied. Send it to them."}:{kind:"err",text:"The browser did not copy it. Use Download instead."})},i=()=>{let s=zo(t.text,t.fileName);e.onSaid(s?{kind:"ok",text:`Saved as ${t.fileName}.`}:{kind:"err",text:"The browser did not save it. Use Copy instead."})},o=t.entities===1?"1 entity":`${t.entities} entities`;return c`<dialog class="new-dialog lib-new lib-share-page" aria-label="Share page" @close=${()=>e.onClose()}
    @cancel=${s=>{s.preventDefault(),e.onClose()}}>
    <div class="lib-new-form">
      <div class="new-head">
        <h2>Share ${t.name}</h2>
        <span class="spacer"></span>
        <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" @click=${()=>e.onClose()}>${v("close")}</button>
      </div>
      <div class="new-body">
        <p class="sp-lead">Send this text or file to the other person. In Pages they pick New page, then Paste a page.</p>
        <textarea class="sp-text" readonly spellcheck="false" aria-label="Shared page text" .value=${t.text}
          @focus=${s=>s.target.select()}></textarea>
        <p class="sp-note">It has the page's tiles and the ids and names of its ${o}. It has no states, no photos and nothing else from your home.</p>
        ${t.said===void 0?u:c`<p class="lt-line ${t.said.kind==="ok"?"ok":"err"}" role="status">${t.said.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count"></span>
        <button type="button" class="lib-new-btn" @click=${i}>${v("download")} Download</button>
        <button type="button" class="lib-new-btn primary" @click=${s=>{n(s)}}>Copy text</button>
      </div>
    </div>
  </dialog>`}function er(t){let e=t?.querySelector?.(jo);e&&!e.open&&typeof e.showModal=="function"&&e.showModal()}var tr=T`
  .lib-share-page .sp-lead, .lib-share-page .sp-note { margin: 0; font-size: 12.5px; line-height: 1.4; color: var(--wa-muted); }
  .lib-share-page .sp-text {
    width: 100%; box-sizing: border-box; height: 180px; resize: vertical; padding: 8px; border-radius: 9px;
    border: 1px solid var(--wa-line-strong); font: 11.5px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--wa-ink);
    background: var(--wa-input, var(--wa-field));
  }
  .lib-share-page .lib-new-btn svg { width: 14px; height: 14px; vertical-align: -2px; }
`;var Uo="These become two pages. A change to one never reaches the other.",cr="Make a copy needs the page on two devices or more: one keeps it, the others get the copy.",Vo="dialog.lib-copy";function lr(t,e){let n=e.filter(i=>t.some(o=>m(o,i.ownerId)));return[...n.filter(i=>i.kind==="watch"),...n.filter(i=>i.kind==="iphone")]}function Bo(t){return`${t} (copy)`}function pr(t,e,n,i=[],o=!1){let s=n.filter(a=>i.some(r=>m(r,a.ownerId))).map(a=>a.ownerId);return{itemId:t,name:e,owners:s,busy:!1,copyName:Bo(e),...o?{others:o}:{}}}function ur(t,e,n,i){let o=i?e.filter(r=>m(r.ownerId,n)||t.owners.some(d=>m(d,r.ownerId))).map(r=>r.ownerId):t.owners.filter(r=>!m(r,n)),{note:s,...a}=t;return{...a,owners:o}}function Qi(t,e){if(t.owners.length===0)return"Tick the devices that get the copy.";if(t.others!==!0&&e.length>0&&e.every(n=>t.owners.some(i=>m(i,n.ownerId))))return`Leave ${t.name} on at least one device. To change it everywhere, just edit it.`;if(t.copyName.trim()==="")return"Give the copy a name."}function Yi(t,e){return(t??[]).map(n=>{let i=e.find(o=>m(o.ownerId,n.owner_id))?.name;return i===void 0?n.what:`${i}: ${n.what}`})}function Go(t,e){return`${t.name} is on ${K(t.devices)} now. ${e} stays on the other devices.`}async function hr(t,e,n,i){let o=Qi(e,n);if(o!==void 0)return{...e,note:{kind:"warn",text:o}};let s=e.copyName.trim(),a=await t.forkPage(e.itemId,e.owners,s);if(!a.ok)return{...e,busy:!1,note:{kind:"err",text:`Not copied. ${a.text}`}};let r=a.reply,{note:d,...l}=e;return{...l,busy:!1,done:{itemId:r.item_id,name:s,devices:n.filter(p=>e.owners.some(g=>m(g,p.ownerId))).map(p=>p.name),rewritten:Yi(r.rewritten,i),kept:Yi(r.kept,i)}}}function Yo(t,e,n){let i=(o,s)=>{let a=e.filter(r=>r.kind===o);return a.length===0?u:c`<div class="lib-copy-group" role="group" aria-label=${s}>
      <span class="lib-copy-kind">${v(o==="iphone"?"phone":"watch")}<span>${s}</span></span>
      ${a.map(r=>{let d=t.owners.some(l=>m(l,r.ownerId));return c`<label class="lib-copy-dev">
          <input type="checkbox" .checked=${z(d)} ?disabled=${t.busy}
            @change=${l=>n.onTick(r.ownerId,l.target.checked)} />
          <span>${r.name}</span>
        </label>`})}
    </div>`};return c`${i("watch","Watches")}${i("iphone",ge("iPhones","Phones"))}`}function gr(t,e,n){let i=t.done,o=Qi(t,e);return c`<dialog class="new-dialog lib-new lib-copy" aria-label="Make a copy" @close=${()=>n.onClose()}
    @cancel=${s=>{s.preventDefault(),t.busy||n.onClose()}}>
    <form class="lib-new-form" @submit=${s=>{s.preventDefault(),i===void 0&&o===void 0&&!t.busy&&n.onMake()}}>
      <div class="new-head">
        <h2>Make a copy of ${t.name}</h2>
        <span class="spacer"></span>
        <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${t.busy} @click=${()=>n.onClose()}>${v("close")}</button>
      </div>
      ${i===void 0?c`<div class="new-body">
        <section class="new-step step-name">
          <div class="new-step-head"><span class="new-step-title">For which devices?</span>
            <span class="new-step-hint">They get the copy. The others keep ${t.name}.</span></div>
          ${Yo(t,e,n)}
        </section>
        <section class="new-step step-copy-name">
          <div class="new-step-head"><span class="new-step-title">Name of the copy</span></div>
          <input type="text" class="new-name" .value=${z(t.copyName)} maxlength="80" aria-label="Name of the copy"
            ?disabled=${t.busy} @input=${s=>n.onName(s.target.value)} />
        </section>
        <p class="lib-copy-warn">${Uo} Anything on those devices that opened ${t.name} (menu slots, complications, page links) opens the copy.</p>
        ${t.note===void 0?u:c`<p class="lt-line ${t.note.kind}" role="status">${t.note.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count">${o??`${t.copyName.trim()}, for ${t.owners.length===1?"1 device":`${t.owners.length} devices`}.`}</span>
        <button type="button" class="lib-new-btn" ?disabled=${t.busy} @click=${()=>n.onClose()}>Cancel</button>
        <button type="submit" class="lib-new-btn primary lib-copy-make" ?disabled=${o!==void 0||t.busy}
          title=${o??"Make the copy"}>${t.busy?"Copying\u2026":"Make a copy"}</button>
      </div>`:c`<div class="new-body lib-copy-done" role="status">
        <p class="lib-copy-said">${Go(i,t.name)}</p>
        ${i.rewritten.length===0?c`<p class="lib-copy-none">Nothing on those devices opened ${t.name}, so nothing else changed.</p>`:c`<p class="lib-copy-lead">Now open the copy:</p><ul class="lib-copy-list">${i.rewritten.map(s=>c`<li>${s}</li>`)}</ul>`}
        ${i.kept.length===0?u:c`<p class="lib-copy-lead">Still open ${t.name}, because another device shares the page they sit on:</p>
          <ul class="lib-copy-list">${i.kept.map(s=>c`<li>${s}</li>`)}</ul>`}
      </div>
      <div class="new-foot">
        <span class="new-count"></span>
        ${n.onOpen===void 0?u:c`<button type="button" class="lib-new-btn lib-copy-open" @click=${()=>n.onOpen?.(i.itemId)}>Open the copy</button>`}
        <button type="button" class="lib-new-btn primary lib-copy-done-btn" @click=${()=>n.onClose()}>Done</button>
      </div>`}
    </form>
  </dialog>`}var fr=T`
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
`;function mr(t){let e=t?.querySelector?.(Vo);e&&!e.open&&typeof e.showModal=="function"&&e.showModal()}var Ji="wrist_assistant/ready_page";async function kr(t){return t.connection.sendMessagePromise({type:`${Ji}/choices`})}async function xr(t,e){return(await t.connection.sendMessagePromise({type:`${Ji}/build`,...e})).page}var Qo=["id","gridCol","gridRow","colSpan","rowSpan","customLabel","icon","tileControl","live"];function Xi(t,e){let n=(Array.isArray(t.items)?t.items:[]).map(i=>{let o=D(i);if(!Object.hasOwn(e.states,o)||an(o)===void 0)return i;let s={...rn(Pe(e,o),t)};for(let a of Qo)Object.hasOwn(i,a)&&(s[a]=i[a]);return Gt(i)&&!Object.hasOwn(i,"customLabel")&&delete s.customLabel,Object.fromEntries(Object.entries(s).sort(([a],[r])=>a<r?-1:a>r?1:0))});return{...t,items:n}}var Tt=new Set(["light","switch","input_boolean","fan","cover","lock","climate","media_player","scene","script"]);function _e(t,e){let n=t?.entities?.[e];return n?.hidden!==!0&&(n?.entity_category??null)===null}function Tr(t,e,n){return t.rows.filter(i=>Tt.has(i.entityId.slice(0,i.entityId.indexOf(".")))&&_e(e,i.entityId)&&!n.has(i.entityId))}var Jo="In no room",Xo="On no floor",Zi=["light","climate","water_heater","humidifier","cover","valve","media_player","fan","switch","input_boolean","lock","alarm_control_panel","vacuum","lawn_mower","camera","scene","script","button","input_button","remote","siren","person","weather","calendar","todo","input_select","input_number","timer","automation","binary_sensor","sensor"],Zo=new Map(Zi.map((t,e)=>[t,e]));function es(t,e){let n=Zo.get(C(t))??Zi.length;return(e.entities?.[t]?.entity_category??null)===null?n:n+1e3}var St=(t,e)=>typeof t=="string"&&t.trim()!==""?t.trim():e;function Ir(t,e,n){let i=e.areas??{},o=new Map;for(let h of t){if(e.entities?.[h.entityId]?.hidden===!0)continue;let y=J(e,h.entityId),b=y!==void 0&&Object.hasOwn(i,y)?y:"",S=o.get(b);S===void 0?o.set(b,[h]):S.push(h)}let s=(h,y)=>{let b=o.get(h);if(b===void 0)return;let S=b.map(w=>({c:w,at:es(w.entityId,e)})).sort((w,R)=>w.at-R.at);return{id:h,name:y,rows:S.map(w=>w.c)}},a=Object.entries(i).flatMap(([h,y])=>{let b=s(h,St(y?.name,h));return b===void 0?[]:[{room:b,floor:y?.floor_id??""}]}),r=n===void 0?void 0:a.find(h=>h.room.id===n)?.room,d=a.filter(h=>h.room!==r),l=Object.entries(e.floors??{}).map(([h,y])=>({id:h,name:St(y?.name,h)})),p=new Set(l.map(h=>h.id)),g=l.flatMap(h=>{let y=d.filter(b=>b.floor===h.id).map(b=>b.room);return y.length===0?[]:[{...h,rooms:y}]}),f=d.filter(h=>!p.has(h.floor)).map(h=>h.room);return f.length>0&&g.push({id:"",name:g.length===0?void 0:Xo,rooms:f}),{page:r,floors:g,none:s("",Jo)}}var ts=8,Or=24;function Rr(t,e=ts){return t-e<=1?t:e}function Lr(t){return[...t.page===void 0?[]:[t.page],...t.floors.flatMap(e=>e.rooms),...t.none===void 0?[]:[t.none]]}var Ke=t=>` ${t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim()} `;function Dr(t,e){let n=Object.entries(e.areas??{}).map(([d,l])=>({id:d,said:Ke(St(l?.name,d))})).filter(d=>d.said.trim()!==""),i=Ke(typeof t.name=="string"?t.name:""),o=n.find(d=>d.said===i)??n.filter(d=>i.includes(d.said)).sort((d,l)=>l.said.length-d.said.length)[0];if(o!==void 0)return o.id;let s=new Map,a=0;for(let d of E(t)){let l=J(e,D(d));l===void 0||!Object.hasOwn(e.areas??{},l)||(a+=1,s.set(l,(s.get(l)??0)+1))}let r=[...s].sort((d,l)=>l[1]-d[1])[0];return r!==void 0&&r[1]>=2&&r[1]*2>a?r[0]:void 0}function Cr(t){return t?.state==="unavailable"?"Unavailable":void 0}function Mr(t,e,n){let i=(o,s)=>o.trim().toLowerCase()===s.trim().toLowerCase();return n===void 0||!e.some(o=>i(o,t))||Ke(t).includes(Ke(n))?t:`${n} ${t}`}function Zr(t,e){if(e===t.start)return t;let{ticksBeforePaste:n,ticksHint:i,...o}=t,s=e==="map"&&o.forKind!==void 0?{...o,forKind:"iphone"}:o;return e==="shared"?{...s,start:e,owners:[],ticksBeforePaste:{owners:t.owners,...i===void 0?{}:{hint:i}}}:t.start==="shared"&&n!==void 0&&t.owners.length===0?{...s,start:e,owners:n.owners,...n.hint===void 0?{}:{ticksHint:n.hint}}:{...s,start:e,...i===void 0?{}:{ticksHint:i}}}function ed(t,e){let{note:n,...i}=t;return{...i,forKind:e,...t.start==="map"&&e!=="iphone"?{start:"empty"}:{}}}var ns="dialog.lib-new-page";function is(t){let e=new Set;for(let n of Object.keys(t?.states??{})){if(!_e(t,n))continue;let i=J(t,n);i!==void 0&&e.add(i)}return Object.entries(t?.areas??{}).filter(([n])=>e.has(n)).map(([n,i])=>({id:n,name:typeof i?.name=="string"&&i.name.trim()!==""?i.name.trim():n})).sort((n,i)=>n.name.localeCompare(i.name))}function Fe(t,e){let n={controls:[],more:[]};if(e===void 0)return n;for(let[o,s]of Object.entries(t?.states??{})){if(!_e(t,o)||J(t,o)!==e)continue;let a=s?.attributes?.friendly_name,r=typeof a=="string"&&a.trim()!==""?a.trim():o,d=o.slice(0,o.indexOf("."));(Tt.has(d)?n.controls:n.more).push({entityId:o,name:r})}let i=(o,s)=>o.name.localeCompare(s.name)||o.entityId.localeCompare(s.entityId);return n.controls.sort(i),n.more.sort(i),n}function ue(t,e){let n=[...e.controls,...e.more].map(i=>i.entityId);return t.picked===void 0?e.controls.map(i=>i.entityId):n.filter(i=>t.picked.includes(i))}function td(t,e,n,i){let o=ue(t,e),s=i?[...o.filter(d=>d!==n),n]:o.filter(d=>d!==n),{note:a,...r}=t;return{...r,picked:s}}var to=12;function he(t){let e=t.speakers??[],n=e.map(s=>s.entity_id),i=e.filter(s=>s.on===!0).map(s=>s.entity_id),o=i.length===0?n:i;return(t.pickedSpeakers===void 0?o:n.filter(s=>t.pickedSpeakers.includes(s))).slice(0,to)}function nd(t,e,n){let i=he(t),{note:o,...s}=t;return{...s,pickedSpeakers:n?[...i.filter(a=>a!==e),e]:i.filter(a=>a!==e)}}var no="wa-new-page-devices",Ot;function id(t){try{let e=(t??globalThis.localStorage)?.getItem(no),n=e?JSON.parse(e):void 0;if(Array.isArray(n))return n.filter(i=>typeof i=="string")}catch{}return Ot===void 0?void 0:[...Ot]}function od(t,e){Ot=[...t];try{(e??globalThis.localStorage)?.setItem(no,JSON.stringify(t))}catch{}}function os(t,e,n){let i=t.filter(o=>n?.(o.ownerId)!==!0);return e===void 0?i.map(o=>o.ownerId):i.filter(o=>e.some(s=>m(s,o.ownerId))).map(o=>o.ownerId)}var sd="Ticked like your last new page.",ad="Ticked for the watch you just paired.";function rd(t,e,n){return["watch","iphone"].flatMap(i=>{let o=t.filter(s=>s.kind===i);return os(o,e?.some(s=>o.some(a=>m(s,a.ownerId)))===!0?e:void 0,n)})}function dd(t,e,n,i){return{name:t,busy:!1,owners:e,start:"empty",...n===void 0?{}:{ticksHint:n},...i===void 0?{}:{forKind:i}}}function cd(t,e,n,i){let o=i?e.filter(s=>m(s.ownerId,n)||t.owners.some(a=>m(a,s.ownerId))).map(s=>s.ownerId):t.owners.filter(s=>!m(s,n));return{...t,owners:o}}function io(t,e){return t.start==="ready"?e.ready?.find(n=>n.kind===t.ready):void 0}function Rt(t,e,n){let i=Z(t,e,n);return n.filter(o=>i.includes(o.kind)&&t.owners.some(s=>m(s,o.ownerId)))}function He(t,e){return t.fromPage===void 0?void 0:e.pages.find(n=>m(n.id,t.fromPage))}function Z(t,e,n){if(t.start==="map")return["iphone"];if(t.forKind!==void 0)return t.forKind==="both"?["iphone","watch"]:[t.forKind];let i=s=>["watch","iphone"].filter(a=>s.some(r=>r.kind===a)),o=i(n.filter(s=>t.owners.some(a=>m(a,s.ownerId))));if(o.length>0)return o;if(t.start==="page"){let s=He(t,e)?.deviceKind;if(s!==void 0)return[s]}if(t.start==="shared"){let s=B(t.shared??"");if(s.ok&&s.share.deviceKind!==void 0)return[s.share.deviceKind]}return[i(n)[0]??"watch"]}function ld(t,e,n){if(t.start!=="page")return!1;let i=He(t,e)?.deviceKind;return i!==void 0&&i!==n}function je(t,e){if(t.name.trim()==="")return"Type a name to start.";if(t.start==="ready"){let n=io(t,e);if(n===void 0)return"Pick a ready-made page.";if(!n.ready)return n.why??"Your home has nothing for this page yet.";let i=di(Rt(t,e,e.devices??[]));if(i!==void 0)return i}if(t.start==="room"){if(t.areaId===void 0)return"Pick a room.";if(ue(t,Fe(e.hass,t.areaId)).length===0)return"Tick something in the room."}if(t.start==="music"){if(t.speakers===void 0)return so(t);if(t.speakers.length===0)return"Home Assistant has no speaker yet.";if(he(t).length===0)return"Tick at least one speaker."}if(t.start==="page"&&(t.fromPage===void 0||He(t,e)===void 0))return"Pick a page to start from.";if(t.start==="map"&&e.mapFloorId===void 0)return e.mapRefusal??"No rooms on the map yet. Draw them on the Home map tab, or scan them with HouseLit on an iPhone Pro or iPad Pro.";if(t.start==="shared"){let n=B(t.shared??"");if(!n.ok)return n.error}}function pd(t,e,n,i){if(je(t,e)!==void 0)return;let o={page_id:n.toUpperCase(),name:t.name.trim(),device_kind:i},s=io(t,e);if(s!==void 0)return{...o,...li(s,t.readyPicks)};if(t.start==="room"){let a=Rt(t,e,e.devices??[]).filter(r=>r.kind===i).every(De);return{...o,kind:"room",area_id:t.areaId,entity_ids:ue(t,Fe(e.hass,t.areaId)),live:a}}if(t.start==="music")return{...o,kind:"music",entity_ids:he(t)}}function ud(t,e,n,i,o){if(je(t,e)!==void 0)return;let s=t.name.trim(),a=n.toUpperCase();if(t.start==="map")return{schemaVersion:1,pages:[In(a,s,e.mapFloorId)]};if(t.start==="shared"){let d=B(t.shared??"");return d.ok?{schemaVersion:1,pages:[Ve(Gi(d.share,t.sharedPicks??{},i),a,s)]}:void 0}if(t.start==="page"){let d=He(t,e);return{schemaVersion:1,pages:[Ve(te(d.item,i),a,s)]}}if(t.start==="room"||t.start==="music"||t.start==="ready"){if(o===void 0)return;let d={states:e.hass?.states??{},...e.hass?.entities===void 0?{}:{entities:e.hass.entities}};return{schemaVersion:1,pages:[Xi(o,d)]}}let r={schemaVersion:1,pages:[zt(a,s)]};return t.start==="auto"?Hn(r,a):r}function ss(t,e,n){let i=je(t,e);if(i!==void 0)return i;let o=t.name.trim(),s=Z(t,e,n),a=Rt(t,e,n),r=a.length===0?"on no device yet. Tick a device any time.":a.length===1?`on ${a[0].name}.`:`on ${a.length} devices.`;if(t.start==="room"){let d=ue(t,Fe(e.hass,t.areaId)).length;return`${o}, ${d} ${d===1?"thing":"things"}, ${r}`}if(t.start==="music"){let d=he(t).length;return`${o}, ${d} ${d===1?"speaker":"speakers"}, ${r}`}if(t.start==="shared"){let d=B(t.shared??""),l=d.ok?Pt(d.share,e.hass?.states??{}).tiles:0;return`${o}, ${l} ${l===1?"tile":"tiles"}, ${r}`}return t.start==="ready"?`${o}, ${s.length>1?"a page for each, ":""}filled from your home, ${r}`:t.start==="map"?`${o}, a map page ${r}`:s.length>1?`${o}, a page for the watch and one for the ${O("iphone",n)}, ${r}`:`${o}, ${t.start==="auto"?"an auto page":"a page"} ${r}`}var as={empty:"Empty",room:"Room",music:"Music",page:"From a page",auto:it.kind,map:"Home map",shared:"Paste a page",ready:"Ready-made"};function eo(t,e){switch(t){case"empty":return"Add tiles yourself.";case"room":return"Everything in one room, already in place.";case"music":return"What plays, your speakers and search.";case"page":return"A copy of a page's tiles, to change on its own.";case"auto":return it.note;case"map":return e??"On the iPhone the whole page is your home's live map. The watch shows it as one tile.";case"shared":return"A page someone shared with you.";case"ready":return"Filled with your own devices."}}function rs(t){return t==="room"?"home":t==="music"?"music":t==="page"?"duplicate":t==="auto"?"states":t==="map"?"place":t==="shared"?"paste":"grid"}function oo(t,e,n,i,o,s){return c`<label class="np-check" title=${n}>
    ${ai(t.icons,t.hass?.states??{},n)}
    <span class="np-check-t"><span class="np-check-n">${i}</span><span class="np-check-k">${me(C(n))}</span></span>
    <input type="checkbox" .checked=${z(e)} ?disabled=${o} @change=${a=>s(a.target.checked)} />
    <span class="np-check-m" aria-hidden="true">${v("check")}</span>
  </label>`}function It(t,e,n){return c`<div class="new-step-head">
    <span class="new-step-num" aria-hidden="true">${t}</span>
    <span class="new-step-title">${e}</span>
    <span class="new-step-hint">${n}</span>
  </div>`}function ds(t){return t?c`<span class="pick-tick" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg></span>`:c`<span class="pick-tick off" aria-hidden="true"></span>`}function cs(t,e,n){let i=O("iphone",e.devices),o=[["iphone",i.startsWith("i")?i:"Phone"],["watch","Watch"],["both","Both"]];return c`<div class="np-for">
      <div class="np-seg" role="radiogroup" aria-label="What the page is for">${o.map(([s,a])=>c`<button type="button" role="radio"
        class=${t.forKind===s?"on":""} aria-checked=${t.forKind===s?"true":"false"} data-for=${s} ?disabled=${t.busy}
        @click=${()=>n.onFor(s)}>${a}</button>`)}</div>
      ${t.forKind==="both"?c`<p class="np-none">Both makes two pages, one for each. You can change them apart.</p>`:u}
    </div>`}function ls(t,e,n,i,o,s){return c`<button type="button" class="np-chip ${t?"on":""}" aria-pressed=${t?"true":"false"} data-owner=${e.ownerId}
    title=${s??u} style=${n===void 0?u:`--c:${n}`} ?disabled=${i} @click=${()=>o(!t)}>
    <i class="np-dot" aria-hidden="true"></i><span class="np-chip-n">${e.name}</span>
  </button>`}function ps(t,e,n){let i=t.forKind===void 0?void 0:Z(t,e,e.devices),o=(s,a)=>{let r=i?.includes(s)===!1?[]:e.devices.filter(d=>d.kind===s);return r.length===0?u:c`<div class="np-group" role="group" aria-label=${a}>
      <span class="np-kind">${v(s==="iphone"?"phone":"watch")}<span>${a}</span></span>
      <div class="np-chips">${r.map(d=>{let l=e.locked?.(d.ownerId);return ls(t.owners.some(p=>m(p,d.ownerId)),d,e.colorOf?.(d.ownerId),t.busy||l!==void 0,p=>n.onDevice(d.ownerId,p),l)})}</div>
    </div>`};return c`<div class="np-devices">${o("watch","Watches")}${o("iphone",ge("iPhones","Phones"))}</div>`}function us(t,e,n){let i=is(e.hass);if(i.length===0)return c`<p class="np-none">No room in Home Assistant has anything in it yet. Give your devices an area there first.</p>`;let o=Fe(e.hass,t.areaId),s=new Set(ue(t,o)),a=r=>r.map(d=>oo(e,s.has(d.entityId),d.entityId,d.name,t.busy,l=>n.onEntity(d.entityId,l)));return c`<label class="np-area"><span>Room</span>
      <select ?disabled=${t.busy} @change=${r=>n.onArea(r.target.value)}>
        <option value="" ?selected=${t.areaId===void 0} disabled>Pick a room</option>
        ${i.map(r=>c`<option value=${r.id} ?selected=${r.id===t.areaId}>${r.name}</option>`)}
      </select></label>
    ${t.areaId===void 0?u:c`<div class="np-room">
      ${o.controls.length===0?c`<p class="np-none">Nothing to tap in this room.</p>`:a(o.controls)}
      ${o.more.length===0?u:c`<p class="np-more">More in this room</p>${a(o.more)}`}
    </div>`}`}function so(t){return t.note?.kind==="err"?"Home Assistant did not say which speakers it has. Press Music to ask again.":"Looking for your speakers\u2026"}function hs(t,e,n){if(t.speakers===void 0)return c`<p class="np-none" role="status">${so(t)}</p>`;if(t.speakers.length===0)return c`<p class="np-none">Home Assistant has no speaker yet. Add one there first.</p>`;let i=new Set(he(t)),o=i.size>=to;return c`<div class="np-room">
    ${t.speakers.map(s=>oo(e,i.has(s.entity_id),s.entity_id,s.name,t.busy||o&&!i.has(s.entity_id),a=>n.onSpeaker(s.entity_id,a)))}
  </div>`}function gs(t,e){return t.deviceKind===void 0||!dn(e)?t.name:`${t.name} (${O(t.deviceKind,e)})`}function fs(t,e,n){return e.pages.length===0?c`<p class="np-none">Your home has no page to start from yet.</p>`:c`<label class="np-area"><span>Page</span>
    <select ?disabled=${t.busy} @change=${i=>n.onFromPage(i.target.value)}>
      <option value="" ?selected=${t.fromPage===void 0} disabled>Pick a page</option>
      ${e.pages.map(i=>c`<option value=${i.id} ?selected=${t.fromPage!==void 0&&m(t.fromPage,i.id)}>${gs(i,e.devices)}</option>`)}
    </select></label>`}function ms(t,e,n,i){let o=t.name===""?t.entityId:`${t.name} (${t.entityId})`;return c`<label class="np-miss" title=${t.entityId}>
    <span class="np-miss-n">${o}</span>
    <select ?disabled=${n.busy} aria-label=${`Use for ${o}`} @change=${s=>i.onSharedPick(t.entityId,s.target.value)}>
      <option value="" ?selected=${e===""}>Leave it (shows as missing)</option>
      ${t.choices.map(s=>c`<option value=${s.entityId} ?selected=${s.entityId===e}>${s.name}</option>`)}
    </select>
  </label>`}function ys(t,e){let n=B(t.shared??"");return n.ok?Z(t,e,e.devices).flatMap(i=>V($t(n.share,i).leftOut,i,e.devices)):[]}function ws(t,e,n){let i=t.shared??"",o=i.trim()===""?void 0:B(i),s=e.hass?.states??{},a=o?.ok===!0?xt(o.share,s):[],r=d=>{let l=d.target,p=l.files?.[0];l.value="",p!==void 0&&p.text().then(g=>n.onShared(g))};return c`<textarea class="np-paste" spellcheck="false" placeholder="Paste the shared page here" aria-label="Shared page text"
      .value=${z(i)} ?disabled=${t.busy} @input=${d=>n.onShared(d.target.value)}></textarea>
    <div class="np-paste-row">
      <label class="lib-new-btn np-file">Open a file…<input type="file" accept=".json,application/json,text/plain" hidden ?disabled=${t.busy} @change=${r} /></label>
      ${o===void 0?c`<span class="np-none">In Pages, a page's ··· has Share page.</span>`:o.ok?c`<span class="np-none">${[Bi(Pt(o.share,s)),...ys(t,e)].join(" ")}</span>`:c`<span class="np-none np-bad">${o.error}</span>`}
    </div>
    ${a.length===0?u:c`<div class="np-room np-misses">
      ${a.map(d=>ms(d,t.sharedPicks?.[d.entityId]??"",t,n))}
    </div>`}`}function hd(t,e,n){let i=je(t,e),o=["empty","room","music","page","shared","auto","map"],s=e.devices.length>0,a=Z(t,e,e.devices).length>1?"Make both pages":"Make the page";return c`<dialog class="new-dialog lib-new lib-new-page" aria-label="New page" @close=${()=>n.onClose()}
    @cancel=${r=>{r.preventDefault(),t.busy||n.onClose()}}>
    <form class="lib-new-form" @submit=${r=>{r.preventDefault(),i===void 0&&!t.busy&&n.onMake()}}>
      <div class="new-head">
        <h2>New page</h2>
        <span class="new-head-note">${s?"Name it, tick its devices, pick a start.":"Name it, pick a start."}</span>
        <span class="spacer"></span>
        <button type="button" class="icon lib-new-x" title="Cancel" aria-label="Cancel" ?disabled=${t.busy} @click=${()=>n.onClose()}>${v("close")}</button>
      </div>
      <div class="new-body">
        <section class="new-step step-name">
          ${It(1,"Name it","The name the page's card and the device show.")}
          <input type="text" class="new-name" .value=${z(t.name)} maxlength="80" autofocus aria-label="New page name"
            ?disabled=${t.busy} @input=${r=>n.onName(r.target.value)} />
        </section>
        ${s?c`<section class="new-step np-step-devices">
          ${It(2,t.forKind===void 0?"Which devices":"What it is for",t.ticksHint??"The devices that show it. Change it any time.")}
          ${t.forKind===void 0?u:cs(t,e,n)}
          ${ps(t,e,n)}
          ${e.waitOuts??u}
        </section>`:u}
        <section class="new-step step-shapes">
          ${It(s?3:2,"How it starts","Empty, from something you have, or a ready-made page.")}
          <div class="np-starts" role="radiogroup" aria-label="How it starts">
            ${o.map(r=>{let d=t.start===r,l=r==="map"&&e.mapFloorId===void 0;return c`<button type="button" class="shape-card np-start ${d?"on":""}" role="radio" aria-checked=${d?"true":"false"}
                data-start=${r} ?disabled=${t.busy||l} title=${eo(r,e.mapRefusal)} @click=${()=>n.onStart(r)}>
                ${r==="map"?Dn("ALPHA"):u}
                <span class="shape-arts">${v(rs(r))}</span>
                <span class="shape-card-name">${as[r]}</span>
                <span class="shape-card-note np-start-n">${eo(r,r==="map"?e.mapRefusal:void 0)}</span>
                ${ds(d)}
              </button>`})}
          </div>
          ${t.start==="room"?us(t,e,n):t.start==="music"?hs(t,e,n):t.start==="page"?fs(t,e,n):t.start==="shared"?ws(t,e,n):u}
          ${ui({pages:e.ready,on:t.start==="ready"?t.ready:void 0,picks:t.readyPicks,kinds:Z(t,e,e.devices),busy:t.busy,icons:e.icons,onPage:n.onReady,onPick:n.onReadyPick,...e.readyPicture===void 0?{}:{picture:e.readyPicture}})}
        </section>
        ${t.note===void 0?u:c`<p class="lt-line ${t.note.kind}" role="status">${t.note.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count">${ss(t,e,e.devices)}</span>
        <button type="button" class="lib-new-btn" ?disabled=${t.busy} @click=${()=>n.onClose()}>Cancel</button>
        <button type="submit" class="lib-new-btn primary" ?disabled=${i!==void 0||t.busy} title=${i??a}>${t.busy?"Making\u2026":a}</button>
      </div>
    </form>
  </dialog>`}function gd(t){let e=t?.querySelector?.(ns);e&&(!e.open&&typeof e.showModal=="function"&&e.showModal(),e.querySelector("input.new-name")?.select())}var fd=T`
  ${ri}
  ${hi}
  /* Wider than New menu, so the starts sit in one row. */
  dialog.lib-new.lib-new-page { width: min(880px, calc(100vw - 32px)); }
  /* Step 2, the devices, in blue between the name's accent and the start's green. */
  .lib-new .new-step.np-step-devices {
    background: color-mix(in srgb, var(--wa-hue-blue, #5e9beb) 10%, var(--wa-card));
    border-color: color-mix(in srgb, var(--wa-hue-blue, #5e9beb) 30%, var(--wa-line));
  }
  .lib-new .np-step-devices .new-step-num { background: var(--wa-hue-blue, #5e9beb); }
  .np-devices { display: flex; flex-direction: column; gap: 10px; }
  .np-group { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
  .np-kind { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; font-weight: 600; color: var(--wa-muted); }
  .np-kind svg { width: 13px; height: 13px; }
  /* iPhone, Watch or Both. */
  .np-for { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
  .np-seg { display: inline-flex; gap: 2px; padding: 3px; border-radius: 11px; background: var(--wa-field); box-shadow: inset 0 0 0 1px var(--wa-line-strong); }
  .np-seg button {
    height: 28px; padding: 0 14px; border: 0; border-radius: 8px; background: none; color: var(--wa-muted);
    font: inherit; font-size: 13px; font-weight: 500; cursor: pointer;
  }
  .np-seg button:hover:not(:disabled) { color: var(--wa-ink); }
  .np-seg button.on { background: var(--wa-card); color: var(--wa-ink); font-weight: 600; box-shadow: 0 1px 3px rgb(0 0 0 / .22), inset 0 0 0 1px var(--wa-line); }
  .np-seg button:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .np-seg button:disabled { cursor: default; }
  /* A device chip: its dot and name, tinted in its color while ticked. */
  .np-chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .np-chip {
    display: inline-flex; align-items: center; gap: 7px; height: 28px; max-width: 100%; box-sizing: border-box; padding: 0 12px 0 10px;
    border-radius: 999px; border: 1px solid var(--wa-line-strong); background: var(--wa-raised, var(--wa-card)); color: var(--wa-muted);
    font: inherit; font-size: 12.5px; font-weight: 500; cursor: pointer;
    transition: border-color .12s ease-out, background-color .12s ease-out, color .12s ease-out;
  }
  .np-chip:hover:not(:disabled) { color: var(--wa-ink); border-color: color-mix(in srgb, var(--c, var(--wa-accent)) 55%, var(--wa-line-strong)); }
  .np-chip:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .np-chip.on {
    color: var(--wa-ink);
    background: color-mix(in srgb, var(--c, var(--wa-accent)) 22%, var(--wa-card));
    border-color: color-mix(in srgb, var(--c, var(--wa-accent)) 70%, transparent);
  }
  .np-chip:disabled { opacity: .5; cursor: default; }
  .np-dot { flex: none; width: 9px; height: 9px; border-radius: 50%; background: var(--c, var(--wa-muted)); }
  .np-chip:not(.on) .np-dot { opacity: .6; }
  .np-chip-n { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  /* A device to tick, as a row of Add a tile: its symbol, name and kind. */
  .np-check {
    position: relative; display: grid; grid-template-columns: 30px minmax(0, 1fr) 22px; align-items: center; gap: 10px; min-width: 0; min-height: 44px;
    box-sizing: border-box; padding: 5px 8px 5px 6px; border: 1px solid var(--wa-line); border-radius: 12px; background: var(--wa-raised, var(--wa-card));
    color: var(--wa-ink); font-size: 13.5px; cursor: pointer; transition: border-color .12s ease-out, background-color .12s ease-out;
  }
  .np-check:hover { border-color: var(--wa-line-strong); }
  .np-check:has(input:checked) { border-color: color-mix(in srgb, var(--wa-accent) 55%, transparent); background: color-mix(in srgb, var(--wa-accent) 10%, var(--wa-raised, var(--wa-card))); }
  .np-check:has(input:focus-visible) { box-shadow: var(--wa-ring); }
  .np-check:has(input:disabled) { opacity: .5; cursor: default; }
  .np-check input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: inherit; }
  .np-check-t { min-width: 0; display: flex; flex-direction: column; }
  .np-check-n, .np-check-k { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .np-check-n { font-weight: 500; line-height: 1.3; }
  .np-check-k { font-size: 11.5px; line-height: 1.3; color: var(--wa-muted); }
  .np-check-m {
    display: grid; place-items: center; width: 20px; height: 20px; box-sizing: border-box; border-radius: 50%; border: 1.5px solid var(--wa-line-strong); color: transparent;
  }
  .np-check-m > svg.ui-icon { width: 12px; height: 12px; }
  .np-check input:checked + .np-check-m { border-color: transparent; background: var(--wa-accent); color: var(--wa-accent-ink); }
  /* The starts: New menu's kind cards, even across, one height. */
  .np-starts { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 8px; }
  .lib-new .np-start.shape-card { width: auto; min-width: 0; justify-content: flex-start; padding: 20px 6px 9px; }
  .lib-new .np-start .shape-arts { height: 28px; }
  .lib-new .np-start .shape-arts svg { width: 22px; height: 22px; }
  .lib-new .np-start:disabled { opacity: .5; }
  .np-start-n { display: -webkit-box; -webkit-line-clamp: 5; -webkit-box-orient: vertical; overflow: hidden; }
  .np-start .beta-pill { position: absolute; top: 5px; left: 6px; margin-left: 0 !important; }
  @media (max-width: 760px) {
    .np-starts { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  }
  @media (max-width: 400px) {
    .np-starts { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  .np-area { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: var(--wa-muted); }
  .np-area select {
    flex: 1; min-width: 0; height: 30px; padding: 0 8px; border-radius: 9px; border: 1px solid var(--wa-line-strong);
    font: inherit; font-size: 13px; color: var(--wa-ink); background: var(--wa-input, var(--wa-field));
  }
  .np-room {
    display: grid; grid-template-columns: repeat(auto-fill, minmax(min(200px, 100%), 1fr)); align-content: start; gap: 6px;
    max-height: 300px; overflow-y: auto; margin: -3px; padding: 3px;
  }
  .np-room > :is(.np-more, .np-none) { grid-column: 1 / -1; }
  .np-more { margin: 8px 0 0; font-size: 11.5px; font-weight: 600; color: var(--wa-muted); }
  .np-none { margin: 0; font-size: 12.5px; line-height: 1.4; color: var(--wa-muted); }
  .np-bad { color: var(--wa-danger, #d33); }
  .np-paste {
    width: 100%; box-sizing: border-box; min-height: 96px; max-height: 200px; resize: vertical; padding: 8px; border-radius: 9px;
    border: 1px solid var(--wa-line-strong); font: 11.5px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--wa-ink);
    background: var(--wa-input, var(--wa-field));
  }
  .np-paste-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .np-file { cursor: pointer; display: inline-flex; align-items: center; }
  .np-misses { grid-template-columns: minmax(0, 1fr); }
  .np-miss { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: center; gap: 8px; font-size: 12.5px; }
  .np-miss-n { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .np-miss select {
    min-width: 0; height: 28px; padding: 0 6px; border-radius: 9px; border: 1px solid var(--wa-line-strong);
    font: inherit; font-size: 12.5px; color: var(--wa-ink); background: var(--wa-input, var(--wa-field));
  }
`;export{ai as a,ri as b,Os as c,li as d,lt as e,_s as f,Me as g,bo as h,xi as i,$i as j,So as k,x as l,wa as m,pe as n,Mi as o,N as p,Wi as q,La as r,Fi as s,qa as t,Vi as u,Va as v,Ba as w,B as x,xt as y,Ga as z,Za as A,er as B,tr as C,cr as D,lr as E,pr as F,ur as G,hr as H,gr as I,fr as J,mr as K,Tr as L,Ir as M,ts as N,Or as O,Rr as P,Lr as Q,Dr as R,Cr as S,Mr as T,kr as U,xr as V,Xi as W,Zr as X,ed as Y,is as Z,Fe as _,td as $,nd as aa,id as ba,od as ca,os as da,sd as ea,ad as fa,rd as ga,dd as ha,cd as ia,Z as ja,ld as ka,je as la,pd as ma,ud as na,hd as oa,gd as pa,fd as qa};
