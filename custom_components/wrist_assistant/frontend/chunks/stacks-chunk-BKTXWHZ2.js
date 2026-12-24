import{a as hn,c as fn,d as z,h as gn,j as mn,k as He}from"./stacks-chunk-UGZSUNJW.js";import{v as un}from"./stacks-chunk-NFOGMPTN.js";import{D as wn}from"./stacks-chunk-X6JCX3GM.js";import{d as Ce}from"./stacks-chunk-5ITMOCXW.js";import{Aa as an,Ha as _e,Ia as fe,Ja as dn,La as ge,bb as cn,cb as ln,db as pn,za as rn}from"./stacks-chunk-75ZU2MLI.js";import{a as We,b as Zt,k as Ne,l as en,n as tn}from"./stacks-chunk-PDLN3DKI.js";import{Ga as Yt,Ka as Bt,S as Vt,Ta as Qt,W as Gt,a as he,h as zt}from"./stacks-chunk-RGMMPYK5.js";import{Wh as on,Xi as sn,Zg as nn,ud as Ke}from"./stacks-chunk-5NOZ5PWX.js";import{r as je,u as yn}from"./stacks-chunk-WOHSOTM3.js";import{e as Jt,g as Xt}from"./stacks-chunk-JHJKLUBY.js";import{Ia as vn,_a as bn}from"./stacks-chunk-FZZE4AJZ.js";import{bb as St,eb as Tt,qb as De}from"./stacks-chunk-UTLDZNRJ.js";import{d as Ft,e as Ut,q as qe}from"./stacks-chunk-7QDKGDRP.js";import{k as xt}from"./stacks-chunk-IGF2XHV6.js";import{a as Oe,j as kt}from"./stacks-chunk-XEJMJQGE.js";import{b as C,c as V}from"./stacks-chunk-UK2AYF3U.js";import{Lh as x,hg as ae,mg as bt,ng as wt,pf as it,qf as ot,wg as q,xg as de}from"./stacks-chunk-6IE5PVYD.js";import{X as b,aa as Ot,da as Ct,ea as Dt,ga as Le,la as Lt,va as le}from"./stacks-chunk-44TQZCMX.js";import{d as M,g as G}from"./stacks-chunk-YED4UDI4.js";import{A as W,B as Ae,D as Ee,E as pe,L as Et,M as Rt,N as qt,O as Wt,S as Nt,T as Kt,U as _t,aa as H,b as Ie,ba as Re,ca as Ht,da as ue,i as It,ja as jt,k as Mt,m as At,o as Y,u as Me,z as B}from"./stacks-chunk-SCTICVWH.js";import{c as ce,t as $t,v as Pt}from"./stacks-chunk-XDM6SIFH.js";import{Ac as ct,Ec as lt,Fd as gt,Kc as pt,Nc as ut,Pd as mt,Qc as se,Qd as Te,Rd as yt,Sd as vt,Tc as ht,Uc as ft,Vc as Pe,Zc as Se,_c as re,l as st,mc as T,nc as rt,oc as at,pc as I,qc as dt,rc as oe,yc as E,zc as R}from"./stacks-chunk-4ZXVI65L.js";import{b as D,f as l,g as tt,i as g,l as nt}from"./stacks-chunk-LCNNL3CX.js";import{a as P}from"./stacks-chunk-DQGJDYAS.js";var xn=12;function Fe(i){return i==="watch"?"iphone":"watch"}function no(i,e){return`Copy to my ${M(i,e)}`}function ti(i){return i.map(({name:e,reason:t})=>({name:e,why:/\bpage\b/.test(t)?"page":"tile"}))}function Q(i,e,t){let n=M(e,t),o=(s,r,a)=>{let d=i.filter(c=>c.why===s).map(c=>c.name);return d.length===0?[]:[`Left out: ${G(d)}. ${d.length===1?r:a}`]};return[...o("tile",`The ${n} cannot show it.`,`The ${n} cannot show them.`),...o("page",`The ${n} does not have the page it opens.`,`The ${n} does not have the pages they open.`)]}var kn=new Set(["divider","spacer","designer"]);function ni(i,e,t){if(kn.has(R(E(i))))return{colSpan:e,rowSpan:t};let n=Math.max(e,2),o=Math.max(t,2),s=typeof i.tileControl=="string"?i.tileControl:void 0;if(We(s,n,o))return{colSpan:n,rowSpan:o};let r;for(let a=n;a<=xn;a++)for(let d=o;d<=Math.max(o,5);d++)We(s,a,d)&&(r===void 0||a*d<r.colSpan*r.rowSpan)&&(r={colSpan:a,rowSpan:d});return r??{colSpan:n,rowSpan:o}}function ii(i,e){return i.row<e.row+e.rowSpan&&e.row<i.row+i.rowSpan&&i.col<e.col+e.colSpan&&e.col<i.col+i.colSpan}function oi(i,e){let t=r=>r.sort((a,d)=>a.place.row-d.place.row||a.place.col-d.place.col),n=[];for(let{place:r,tile:a}of t(i.map(d=>({place:{...Pe(d)},tile:d})))){for(Object.assign(r,ni(Ne(a,e),r.colSpan,r.rowSpan)),r.col=Math.max(0,Math.min(r.col,xn-r.colSpan));;){let d=n.filter(c=>ii(c.place,r));if(d.length===0)break;r.row=Math.min(...d.map(c=>c.place.row+c.place.rowSpan))}n.push({place:r,tile:a})}let o=new Set(n.flatMap(({place:r})=>Array.from({length:r.rowSpan},(a,d)=>r.row+d))),s=new Map([...o].sort((r,a)=>r-a).map((r,a)=>[r,a]));return t(n).map(({place:r,tile:a})=>({...a,gridCol:r.col,gridRow:s.get(r.row),colSpan:r.colSpan,rowSpan:r.rowSpan}))}function $n(i,e,t,n){if(!lt(i,e))return"tile";let o=E(i),s=R(o)==="page"||R(o)==="show_page"?ct(o):void 0;if(!(s===void 0||n!==void 0&&b(s,n)))return t.hasPage?.(s)===!1?"page":void 0}function Ue(i,e){let t=(e.nameOf??(n=>se(n)))(i).trim();return t===""?pt(R(E(i))):t}function J(i,e,t={}){if(!Array.isArray(i.items))return{page:i,leftOut:[]};let n=[],o=[];for(let s of I(i)){let r=$n(s,e,t,dt(i));r===void 0?o.push(s):n.push({name:Ue(s,t),why:r})}return{page:{...i,items:oi(o,i)},leftOut:n}}function me(i,e,t){return e.filter(n=>n.kind===i&&t?.(n.ownerId)!==!0)}function Pn(i,e,t){return{what:"page",itemId:i.id,name:i.name,kind:e,owners:t.slice(0,1).map(n=>n.ownerId),busy:!1}}function Sn(i,e,t,n){let{note:o,...s}=i;return{...s,owners:e.filter(r=>b(r.ownerId,t)?n:i.owners.some(a=>b(a,r.ownerId))).map(r=>r.ownerId)}}function ze(i,e,t){if(!(i.owners.length>0||t))return e.length===0?"Only a Home Assistant administrator can make a page no device has.":"Tick a device for the copy."}async function Tn(i,e,t,n){let o=ze(e,me(e.kind,t),n);if(o!==void 0)return{...e,busy:!1,note:{kind:"warn",text:o}};let s=await i.copyToKind(e.itemId,e.kind,{ownerIds:e.owners});if(!s.ok)return{...e,busy:!1,note:{kind:"err",text:`Not copied. ${s.text}`}};let{note:r,...a}=e,d=t.filter(u=>e.owners.some(f=>b(f,u.ownerId))).map(u=>u.name),c=M(e.kind,t);return{...a,busy:!1,done:{itemId:s.reply.id,said:`${e.name} is now ${c==="iPhone"?"an":"a"} ${c} page too${d.length===0?", on no device yet":`, on ${G(d)}`}.`,leftOut:Q(ti(s.reply.left_out??[]),e.kind,t)}}}function ye(i,e){return I(i).filter(t=>e.some(n=>ce(n,t.id)))}function si(i,e,t,n,o={}){let s={page:t,added:[],there:0,leftOut:[]};for(let r of ye(i,e)){let a=$n(r,n,o);if(a!==void 0){s.leftOut.push({name:Ue(r,o),why:a});continue}if(De(s.page,E(r))!==void 0){s.there+=1;continue}let{groupId:d,...c}=Ne(r,i),u=Pt({...c,...ri(c,n)});s.page=$t(s.page,tn(u,s.page),!0),s.added.push(String(u.id))}return s}function ri(i,e){let t=Pe(i),n=R(E(i));return kn.has(n)?{colSpan:t.colSpan,rowSpan:t.rowSpan}:Zt({id:"",kind:n,control:sn(i)},e)}function ai(i,e){let t=e.filter(o=>i.some(s=>b(s,o.ownerId)));if(t.length===0)return"Not shown yet";if(t.length===1)return t[0].name;let n=t.every(o=>o.kind==="watch")?"watches":t.every(o=>o.kind==="iphone")?`${M("iphone",t)}s`:"devices";return`On ${t.length} ${n}`}function On(i,e,t,n){return Ct(i,e).filter(o=>!T(o.item.dynamicConfig)&&o.item.mapPage!==!0).map(o=>{let s=t.length>0&&t.every(r=>De(o.item,E(r))!==void 0);return{itemId:o.id,name:o.name,off:s,where:s?"Already there":ai(o.owners,n)}})}var di=4;async function Cn(i,e,t,n,o,s={}){try{for(let r=di;;r--){let a=await i.readItem("pages",n),d=Array.isArray(a.document.pages)?a.document.pages:[],c=d.find(T);if(c===void 0)return{ok:!1,text:"That page is gone."};let u=si(e,t,c,o,s),f=a.name??(typeof c.name=="string"?c.name:"the page"),h={ok:!0,itemId:n,pageName:f,added:u.added,there:u.there,leftOut:u.leftOut};if(u.added.length===0)return h;try{return await i.saveItem("pages",n,a.revision,{...a.document,pages:d.map(p=>p===c?u.page:p)}),h}catch(p){if(de(p)!=="conflict"||r<=1)throw p}}}catch(r){return{ok:!1,text:q(r)}}}function Dn(i,e={}){return i.length===1?Ue(i[0],e):`${i.length} tiles`}function Ln(i,e){let t=i.added.length;return t===0?i.there>0?`${i.pageName} has ${i.there===1?"it":"them"} already.`:`Nothing went to ${i.pageName}.`:i.there>0||i.leftOut.length>0?`${t} ${t===1?"tile is":"tiles are"} on ${i.pageName} too.`:`${e} ${t===1?"is":"are"} on ${i.pageName} too.`}function In(i,e){return t=>Ot(i,e,t)!==void 0}var X=236,Ve=86,En={topCenter:-90,topRight:-45,rightCenter:0,bottomRight:45,bottomCenter:90,bottomLeft:135,leftCenter:180,topLeft:-135},ve=["topCenter","topRight","rightCenter","bottomRight","bottomCenter","bottomLeft","leftCenter","topLeft"];function ci(i,e){if(Math.hypot(i,e)<44)return;let t=Math.atan2(e,i)*180/Math.PI,n,o=1/0;for(let[s,r]of Object.entries(En)){let a=Math.abs((t-r+540)%360-180);a<o&&(o=a,n=s)}return n}function li(i,e){let t=[];for(let n of e){let o=i===void 0?void 0:Lt(i,n)?.menus?.entity,s=i===void 0?void 0:Le(i,o),r=t.find(a=>a.menuId===void 0?s===void 0:s!==void 0&&b(a.menuId,s.id));r!==void 0?r.owners.push(n):t.push({menuId:s?.id,name:s?.name??"The app's own menu",owners:[n]})}return t}function Rn(i){let e=Y(i);return Me(e)===void 0?"all":e}function pi(i){return`${Me(Rn(i))?.label??"All"} menu`}function ui(i){return Y(i)!==""}function Ge(i,e,t){if(!H(e).includes(t))return ue(i,t);let n={list:"entity",entityId:t};return Ae(i,n,structuredClone(B(e,n)))}function Mn(i,e){if(H(i).includes(e))return i;let t=structuredClone(Re(i,Y(e)));return t.length===0?Ht(i,e):Ae(i,{list:"entity",entityId:e},t)}function Z(i,e,t){let n=s=>H(s).includes(t);if(n(i)!==n(e))return!1;if(!n(i))return!0;let o={list:"entity",entityId:t};return JSON.stringify(B(i,o))===JSON.stringify(B(e,o))}function be(i){return i.length<=1?i[0]??"":`${i.slice(0,-1).join(", ")} and ${i[i.length-1]}`}var Ye=class i{constructor(){this.held=new Map;this.pending=new Map;this.reading=new Set;this.listeners=new Set;this.saving=!1;this.made=new Map;this.waiting=[];this.making=!1}listen(e){return this.listeners.add(e),()=>this.listeners.delete(e)}changed(){this.making||(this.waiting=this.waiting.filter(e=>!e()));for(let e of[...this.listeners])e()}get dirty(){return this.pending.size>0}static keyOf(e){return e.menuId===void 0?`app:${e.owners.map(t=>t.toUpperCase()).join(",")}`:e.menuId.toUpperCase()}get waits(){return this.making}heldDocument(e){return this.held.get(e.toUpperCase())?.document}documentOf(e){let t=this.pending.get(i.keyOf(e));return t!==void 0?t.document:e.menuId===void 0?Ie():this.heldDocument(e.menuId)}follow(e,t,n,o){let s=t.toUpperCase(),r=this.held.get(s);r!==void 0&&(n===void 0||r.revision>=n)||this.pending.has(s)||this.saving||this.reading.has(s)||(this.reading.add(s),ae(e,"menus",t).then(a=>{this.held.set(s,{revision:a.revision,document:a.document}),this.changed()},a=>o(q(a))).finally(()=>this.reading.delete(s)))}ownElsewhere(e,t,n){let o=this.documentOf(t);if(o===void 0)return[];let s=i.keyOf(t);return e.filter(r=>{if(i.keyOf(r)===s)return!1;let a=this.documentOf(r);return a!==void 0&&H(a).includes(n)&&!Z(a,o,n)})}editEvery(e,t,n,o,s=!1,r){if(this.making)return!1;let a=e.map(h=>this.documentOf(h)),d=e.findIndex(h=>i.keyOf(h)===i.keyOf(t));if(d<0||a.some(h=>h===void 0))return!1;let c=s?new Set:new Set(this.ownElsewhere(e,t,n).map(h=>i.keyOf(h))),u=o(a[d]),f=[];return e.forEach((h,p)=>{if(c.has(i.keyOf(h)))return;let m=a[p],v=p===d?u:Ge(m,u,n);p!==d&&Z(m,v,n)||this.put(h,n,m,v)&&f.push({set:h,before:m,after:v})}),f.length===0?!1:(this.noteStep(n,f,r),this.changed(),!0)}endRun(){this.run=void 0}noteStep(e,t,n){let o=n===void 0?void 0:`${e}|${n}|${t.map(r=>i.keyOf(r.set)).join("|")}`;if(o!==void 0&&this.run?.key===o){this.run.parts.forEach((r,a)=>{r.after=t[a].after});return}this.run=o===void 0?void 0:{key:o,parts:t};let s=r=>()=>{this.run=void 0;for(let a of t)this.waiting.push(()=>this.restore(a.set,e,a[r]));this.changed()};this.onStep?.({back:s("before"),again:s("after")})}restore(e,t,n){let o=e.menuId===void 0?this.made.get(i.keyOf(e)):void 0,s=o===void 0?e:{...e,menuId:o},r=this.documentOf(s);return r===void 0?!1:(Z(r,n,t)||this.put(s,t,r,Ge(r,n,t)),!0)}put(e,t,n,o){if(o===n)return!1;let s=i.keyOf(e);e.menuId===void 0&&this.made.delete(s);let r=this.pending.get(s),a=r?.base??(e.menuId===void 0?void 0:this.held.get(s)?.revision);if(e.menuId!==void 0&&a===void 0)return!1;let d=new Set(r?.entities??[]);d.add(t);let c=e.menuId===void 0?Ie():this.held.get(s).document;return!this.saving&&[...d].every(u=>Z(o,c,u))?(this.pending.delete(s),!0):(this.pending.set(s,{menuId:e.menuId,owners:[...e.owners],document:o,base:a,entities:d}),!0)}discard(){return this.saving||this.pending.size===0?!1:(this.pending.clear(),this.run=void 0,this.waiting=[],this.changed(),!0)}async save(e,t){if(this.saving||this.pending.size===0)return;this.saving=!0,this.changed();let n=[];try{for(let[o,s]of[...this.pending]){this.making=s.menuId===void 0;let r=s.menuId===void 0?await this.makeMenu(e,t,o,s):await this.saveMenu(e,t,o,s);this.making=!1;let a=this.pending.get(o);if(r!==void 0)n.push(r);else if(a===s)this.pending.delete(o);else if(a!==void 0){let d=this.held.get(o);d!==void 0&&this.pending.set(o,{...a,base:d.revision,document:An(d.document,a.document,a.entities)})}}}finally{this.making=!1,this.saving=!1,this.changed()}return n.length===0?void 0:`The quick menu was not saved. ${n.join(" ")}`}async saveMenu(e,t,n,o){let s=o.menuId,r=o.document,a=o.base;for(let d=0;d<2;d++)try{let c=await t.saveItem("menus",s,a,jt(r));this.held.set(n,{revision:c.revision,document:r});return}catch(c){if(d>0||de(c)!=="conflict")return q(c);try{let u=await ae(e,"menus",s);r=An(u.document,o.document,o.entities),a=u.revision,this.held.set(n,{revision:u.revision,document:u.document})}catch(u){return q(u)}}}async makeMenu(e,t,n,o){let[s,...r]=o.owners;if(s===void 0)return;let a=await t.createMenu("entity","Entity quick menu",un("entity",o.document),s);if(!a.ok)return a.text;this.made.set(n,a.reply.id),await ae(e,"menus",a.reply.id).then(d=>{this.held.set(a.reply.id.toUpperCase(),{revision:d.revision,document:d.document})},()=>{});for(let d of r){let c=await t.pickMenu(d,"entity",a.reply.id);if(!c.ok)return c.text}}};function An(i,e,t){return[...t].reduce((n,o)=>Ge(n,e,o),i)}var k=new Ye,$=class extends nt{constructor(){super(...arguments);this.entityId="";this.owners=[];this.devices=[];this.device="";this.targets=At;this.catalogKnown=!1;this.statusPagesKnown=!1;this.httpLibrary=void 0;this.dragged=!1;this.uiState=new Map;this.symbols=new zt(()=>this.requestUpdate())}connectedCallback(){super.connectedCallback(),this.unlisten=k.listen(()=>this.requestUpdate())}disconnectedCallback(){super.disconnectedCallback(),this.unlisten?.(),this.unlisten=void 0}willUpdate(t){t.has("entityId")&&t.get("entityId")!==void 0&&(this.selected=void 0,this.note=void 0)}updated(){let t=this.hass;if(t!==void 0)for(let n of this.sets()){if(n.menuId===void 0)continue;let o=this.library===void 0?void 0:Le(this.library,n.menuId)?.revision;k.follow(t,n.menuId,o,s=>{this.note=s})}}sets(){return li(this.library,this.owners)}shownSet(){let t=this.sets(),n=s=>{let r=k.documentOf(s);return r!==void 0&&H(r).includes(this.entityId)},o=t.find(s=>s.owners.some(r=>b(r,this.device)));return o!==void 0&&n(o)?o:t.find(n)??o??t[0]}documentOf(t){return k.documentOf(t)}edit(t,n,o=!1,s){return this.note=void 0,k.editEvery(this.sets(),t,this.entityId,n,o,s)}viewHost(t,n){let o=this.hass,s=this.icons;if(!(o===void 0||s===void 0))return{hass:o,icons:s,symbols:this.symbols,document:n,targets:this.targets,catalogKnown:this.catalogKnown,...this.httpLibrary===void 0?{}:{httpLibrary:this.httpLibrary},statusPagesKnown:this.statusPagesKnown,get busy(){return k.waits},uiState:this.uiState,screen:{width:205,height:251},scale:1,switcherPages:[],edit:(r,a)=>this.edit(t,r,!1,a),endCoalesce:()=>k.endRun(),requestUpdate:()=>this.requestUpdate()}}render(){let t=this.entityId;if(!ui(t)||this.hass===void 0)return g;let n=this.sets();if(n.length===0)return l`<p class="qm-line">Put this page on a device first. Its quick menu comes from the device's menus.</p>`;let o=this.shownSet()??n[0],s=this.documentOf(o),r=pi(t);if(s===void 0||n.some(w=>k.documentOf(w)===void 0))return l`<p class="qm-line">Reading the menu…</p>`;let a=H(s).includes(t),d={list:"entity",entityId:t},c=a?B(s,d):Re(s,Y(t)),u=Yt("Which menu",a?"own":"type",[["type",r],["own","Its own menu"]],w=>{w==="own"?this.edit(o,U=>Mn(U,t)):this.edit(o,U=>ue(U,t)),this.selected=void 0}),f=this.viewHost(o,s),h=a&&this.selected!==void 0?c.find(w=>b(W(w),this.selected)):void 0,p=n.filter(w=>Z(k.documentOf(w),s,t)),m=le(p.flatMap(w=>w.owners),this.devices),v=this.entityName(),S=k.ownElsewhere(n,o,t),y=le(S.flatMap(w=>w.owners),this.devices),O=y.length===1,j=n.filter(w=>!p.includes(w)&&!S.includes(w)),F=le(j.flatMap(w=>w.owners),this.devices);return l`
      <div class="qm-mode">${u}</div>
      <div class="qm-grid ${a?"own":"type"}">
        ${this.renderRing(o,s,c,a)}
        ${this.renderList(o,s,c,a)}
      </div>
      ${a?l`
        <p class="qm-line qm-how">Click a slot to change it. Drag it to another place to move it. Click a + to add one.</p>
        ${h!==void 0&&f!==void 0?this.renderSlotCard(f,o,d,h):g}
        <div class="qm-foot">
          <p class="qm-line">Shows on every tile of ${v}${m.length===0?"":l`, on ${be(m)}`}.</p>
          <button type="button" class="pe-btn" @click=${()=>{this.edit(o,w=>ue(w,t)),this.selected=void 0}}>
            ${x("undo")}<span>Back to the ${r.toLowerCase()}</span></button>
        </div>
        ${j.length===0?g:l`<div class="qm-foot qm-behind">
          <p class="qm-line warn">${F.length===0?"Some devices":be(F)} still ${F.length===1?"uses":"use"} the ${r.toLowerCase()} for it.</p>
          <button type="button" class="pe-btn pe-go" @click=${()=>this.edit(o,w=>w)}>
            ${x("duplicate")}<span>Use it there too</span></button>
        </div>`}
        ${this.renderElsewhere(o,S,y,O)}`:l`
        <p class="qm-line">${Rn(t)==="all"?"This tile uses the All menu":`Every ${r.replace(/ menu$/,"").toLowerCase()} uses the ${r.toLowerCase()}`}.${n.length===1?l` It is part of ${o.name}${m.length===0?"":l`, on ${be(m)}`}.`:g}</p>
        <div class="qm-acts">
          <button type="button" class="pe-btn pe-go" @click=${()=>this.edit(o,w=>Mn(w,t))}>
            ${x("plus")}<span>Give it its own menu</span></button>
          ${o.menuId===void 0||n.length>1?g:l`<button type="button" class="pe-btn"
            @click=${()=>{bn(void 0,vn("menus",o.menuId))}}>
            ${x("radial")}<span>Edit the ${r.toLowerCase()}</span></button>`}
        </div>
        ${this.renderElsewhere(o,S,y,O)}`}
      ${this.note===void 0?g:l`<p class="qm-line warn" role="alert">${this.note}</p>`}`}renderElsewhere(t,n,o,s){if(n.length===0)return g;let r=o.length===0?"Some devices have their":`${be(o)} ${s?"has its":"have their"}`;return l`<div class="qm-foot qm-behind qm-elsewhere">
      <p class="qm-line warn">${r} own menu for this. Your edits leave ${s?"it as it is":"them as they are"}.</p>
      <button type="button" class="pe-btn" @click=${()=>this.edit(t,a=>a,!0)}>
        ${x("duplicate")}<span>${s?"Make it the same too":"Make them the same too"}</span></button>
    </div>`}entityName(){let t=this.hass?.states[this.entityId]?.attributes?.friendly_name;return typeof t=="string"&&t.trim()!==""?t:this.entityId}slotName(t,n){let o=this.hass===void 0?void 0:{hass:this.hass,targets:this.targets,document:t};return o===void 0?"":ge(o,n)}pick(t,n,o,s){if(!n)return;if(s!==void 0){let a=W(s);this.selected=b(a,this.selected)?void 0:a;return}let r;this.edit(t,a=>{let d=Et(a,{list:"entity",entityId:this.entityId},{position:o,targets:this.targets});return r=d.id,d.document}),r!==void 0&&(this.selected=r,this.actionsOpen=r)}move(t,n,o){this.edit(t,s=>qt(s,{list:"entity",entityId:this.entityId},n,o))}onDotDown(t,n){if(t.button!==0)return;let o=t.currentTarget.closest(".qm-ring");o!==null&&(this.press={id:n,pointerId:t.pointerId,x:t.clientX,y:t.clientY,ring:o},t.currentTarget.setPointerCapture(t.pointerId))}onDotMove(t){let n=this.press;if(n===void 0||n.pointerId!==t.pointerId||this.drag===void 0&&Math.hypot(t.clientX-n.x,t.clientY-n.y)<5)return;let o=n.ring.getBoundingClientRect(),s=t.clientX-o.left,r=t.clientY-o.top;this.drag={id:n.id,x:s,y:r,to:ci(s-X/2,r-X/2)}}onDotUp(t,n){let o=this.press;if(o===void 0||o.pointerId!==t.pointerId)return;let s=this.drag;this.press=void 0,this.drag=void 0,s!==void 0&&(this.dragged=!0,s.to!==void 0&&(this.move(n,s.id,s.to),this.selected=s.id))}onDotCancel(){this.press=void 0,this.drag=void 0}onDotKey(t,n,o){let s=t.key==="ArrowRight"||t.key==="ArrowDown"?1:t.key==="ArrowLeft"||t.key==="ArrowUp"?-1:0;if(s===0||typeof o.position!="string")return;t.preventDefault();let r=ve.indexOf(o.position);r<0||this.move(n,W(o),ve[(r+s+ve.length)%ve.length])}renderRing(t,n,o,s){let r=this.icons,a=X/2,d=s?this.drag:void 0,c=f=>{let h=(En[f]??0)*Math.PI/180;return{x:a+Ve*Math.cos(h),y:a+Ve*Math.sin(h)}},u=Ee().map(f=>({position:f,slot:o.find(h=>h.position===f)}));return l`<div class="qm-ring ${d===void 0?"":"dragging"}" aria-label="The quick menu around the tile">
      <svg class="qm-track" viewBox=${`0 0 ${X} ${X}`} aria-hidden="true"><circle cx=${a} cy=${a} r=${Ve}></circle></svg>
      <div class="qm-tile" title=${this.entityName()}><span>${this.entityName()}</span></div>
      ${d?.to===void 0?g:l`<span class="qm-drop" style=${`left:${c(d.to).x}px;top:${c(d.to).y}px`} aria-hidden="true"></span>`}
      ${he(u,f=>f.slot===void 0?`free:${f.position}`:`slot:${W(f.slot)}`,({position:f,slot:h})=>{let{x:p,y:m}=c(f),v=pe(f).toLowerCase();if(h===void 0)return s?l`<button type="button" class="qm-dot free" style=${`left:${p}px;top:${m}px`}
              title=${`Add a slot at ${v}`} aria-label=${`Add a slot at ${v}`}
              @click=${()=>this.pick(t,s,f,void 0)}>${x("plus")}</button>`:l`<span class="qm-dot empty" style=${`left:${p}px;top:${m}px`} aria-hidden="true"></span>`;let S=fe(h),y=W(h),O=s&&b(y,this.selected),j=this.slotName(n,h),F=r===void 0?g:_e({icons:r},S.icon,18,S.color);if(!s)return l`<span class="qm-dot ro" style=${`left:${p}px;top:${m}px;--c:${S.color}`} title=${`${j}, ${v}`}>${F}</span>`;let w=d!==void 0&&b(d.id,y),U=w?{x:d.x,y:d.y}:{x:p,y:m};return l`<button type="button" class="qm-dot ${O?"on":""} ${w?"held":""} ${h.isVisible===!1?"off":""}"
            style=${`left:${U.x}px;top:${U.y}px;--c:${S.color}`}
            title=${`${j}, ${v}. Drag to move it.`} aria-label=${`${j}, ${v}. The arrow keys move it.`} aria-pressed=${O?"true":"false"}
            @pointerdown=${_=>this.onDotDown(_,y)} @pointermove=${_=>this.onDotMove(_)}
            @pointerup=${_=>this.onDotUp(_,t)} @pointercancel=${()=>this.onDotCancel()}
            @keydown=${_=>this.onDotKey(_,t,h)}
            @click=${()=>{if(this.dragged){this.dragged=!1;return}this.pick(t,s,f,h)}}>${F}</button>`})}
    </div>`}renderList(t,n,o,s){let r=Ee().flatMap(a=>{let d=o.find(c=>c.position===a);return d===void 0?[]:[{position:a,slot:d}]});return l`<ul class="qm-list">
      ${r.map(({position:a,slot:d})=>{let c=pe(a),u=c.charAt(0)+c.slice(1).toLowerCase(),f=fe(d),h=s&&b(W(d),this.selected),p=l`<i class="qm-c" style=${`--c:${f.color}`}></i><b>${this.slotName(n,d)}</b><small>${u}${d.isVisible===!1?", hidden":""}</small>`;return l`<li>${s?l`<button type="button" class="qm-row ${h?"on":""} ${d.isVisible===!1?"off":""}" aria-pressed=${h?"true":"false"} @click=${()=>this.pick(t,s,a,d)}>${p}</button>`:l`<div class="qm-row ro">${p}</div>`}</li>`})}
      ${r.length===0?l`<li class="qm-line">${s?"No slots yet. Click a + on the ring to add one.":"This menu is empty."}</li>`:g}
    </ul>`}renderSlotCard(t,n,o,s){let r=W(s),a=fe(s),d=dn(s),c=Mt(s),u=s.isVisible!==!1,f=typeof s.position=="string"?pe(s.position):"",h=ln(t,o,s),p=b(this.actionsOpen,r)||!h.known,m=this.icons===void 0?g:_e({icons:this.icons},a.icon,16,a.color),v=cn(t,o,s),S=v.flatMap(y=>y.tiles).find(y=>y.raw===c)?.label??It(c);return l`<div class="qs" aria-label=${`Slot: ${ge(t,s)}`}>
      <div class="qs-head">
        <span class="qs-glyph" style=${`--c:${a.color}`}>${m}</span>
        <span class="qs-title"><b>${ge(t,s)}</b><small>${f.charAt(0)+f.slice(1).toLowerCase()}${u?"":", hidden on the watch"}</small></span>
        <button type="button" class="qs-icon ${u?"":"off"}" aria-pressed=${u?"false":"true"}
          title=${u?"Shown on the watch. Click to hide it.":"Hidden on the watch. Click to show it."}
          aria-label=${u?"Hide on the watch":"Show on the watch"}
          @click=${()=>this.edit(n,y=>Wt(y,o,r,!u))}>${x(u?"show":"hide")}</button>
        <button type="button" class="qs-icon danger" title="Remove this slot" aria-label="Remove this slot"
          @click=${()=>{this.edit(n,y=>Rt(y,o,r)),this.selected=void 0}}>${x("delete")}</button>
      </div>
      <div class="qs-sec">
        <h5>What it does</h5>
        ${p?l`${h.known?g:l`<div class="hint warn">A newer app wrote this action. A watch with an older app cannot run it until the app is updated. Pick another action to replace it.</div>`}
            ${rn(t.icons,c,v,y=>{this.edit(n,O=>_t(O,o,r,y,t.targets)),this.actionsOpen=void 0})}
            <button type="button" class="qs-change" @click=${()=>{this.actionsOpen=void 0}}>Done</button>`:l`<button type="button" class="qs-action" aria-expanded="false" @click=${()=>{this.actionsOpen=r}}>
              <span class="qs-glyph sm" style=${`--c:${a.color}`}>${m}</span><b>${S}</b><span class="qs-change-t">Change</span></button>`}
        <div class="qs-fields">${h.fields}</div>
      </div>
      ${h.voice===void 0?g:l`<div class="qs-sec"><h5>Voice</h5><div class="qs-fields me-voice">${h.voice}</div></div>`}
      <div class="qs-sec">
        <h5>Icon and color</h5>
        <div class="qs-look">
          <div class="ts-stack">${Qt({icons:t.icons,symbols:t.symbols},typeof s.icon=="string"?s.icon:"",y=>this.edit(n,O=>Nt(O,o,r,y)),`qm:icon:${r}`,{tint:typeof s.color=="string"?s.color:d?.color})}</div>
          <div class="ts-no-alpha ts-stack">${Bt("Color",typeof s.color=="string"?s.color:void 0,y=>{y!==void 0&&this.edit(n,O=>Kt(O,o,r,y))},!1,d?.color)}</div>
        </div>
      </div>
    </div>`}static{this.styles=[kt,xt,pn,an,D`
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
  `]}};P([C({attribute:!1})],$.prototype,"hass",2),P([C({attribute:!1})],$.prototype,"icons",2),P([C({attribute:!1})],$.prototype,"entityId",2),P([C({attribute:!1})],$.prototype,"library",2),P([C({attribute:!1})],$.prototype,"store",2),P([C({attribute:!1})],$.prototype,"owners",2),P([C({attribute:!1})],$.prototype,"devices",2),P([C({attribute:!1})],$.prototype,"device",2),P([C({attribute:!1})],$.prototype,"targets",2),P([C({attribute:!1})],$.prototype,"catalogKnown",2),P([C({attribute:!1})],$.prototype,"statusPagesKnown",2),P([C({attribute:!1})],$.prototype,"httpLibrary",2),P([V()],$.prototype,"note",2),P([V()],$.prototype,"selected",2),P([V()],$.prototype,"actionsOpen",2),P([V()],$.prototype,"drag",2);customElements.get("wa-tile-quick-menu")||customElements.define("wa-tile-quick-menu",$);var qn=[2e3,5e3,1e4,2e4,3e4],hi={set:(i,e)=>setTimeout(i,e),clear:i=>clearTimeout(i)},ee=class{constructor(e,t=hi){this.target=e;this.clock=t;this.at="saved";this.misses=0}get state(){return this.at}get onItsWay(){return this.at==="soon"||this.at==="editing"||this.at==="saving"}changed(){if(this.running===void 0){if(!this.target.dirty()){this.stop(),this.misses=0,this.go("saved");return}this.at!=="offline"&&this.go("soon"),this.later(1e3)}}wake(){this.running!==void 0||this.at!=="offline"&&this.at!=="trouble"||(this.misses=0,this.later(0))}async now(){for(let e=0;e<3;e++)if(this.running!==void 0)await this.running;else if(this.target.dirty()){if(await this.send()!=="saved")return!1}else return this.changed(),!0;return!this.target.dirty()}stop(){this.timer!==void 0&&this.clock.clear(this.timer),this.timer=void 0}later(e){this.stop(),this.timer=this.clock.set(()=>{this.timer=void 0,this.due()},e)}due(){if(this.running===void 0){if(!this.target.dirty()){this.changed();return}if(this.hold?.()===!0){this.go("editing"),this.later(400);return}if(this.ask?.()===!0){this.go("asking");return}this.send()}}send(){this.stop();let e,t=new Promise(n=>{e=n});return this.running=t,this.go("saving"),this.target.send().catch(()=>"trouble").then(n=>{this.running=void 0,this.ended(n),e(n)}),t}ended(e){if(e==="saved"){this.misses=0,this.at="saved",this.target.dirty()?this.changed():this.onState?.();return}if(!this.target.dirty()){this.changed();return}e!=="refused"&&(this.later(qn[Math.min(this.misses,qn.length-1)]),this.misses++),this.go(e)}go(e){e!==this.at&&(this.at=e,this.onState?.())}};var fi=5e3,gi=new Set(["unavailable","conflict","timeout","unknown_command","unknown_error","home_assistant_error","busy","unknown"]);function Kn(i){return i.ok?"saved":i.code==="offline"?"offline":gi.has(i.code??"unknown")?"trouble":"refused"}function ne(i){return i.connection.connected===!1}var mi="No connection to Home Assistant.",Be=class{constructor(e,t,n){this.key=e;this.draft=t;this.env=n;this.auto=new ee({dirty:()=>z(this.key)===this.draft&&this.draft.dirty,send:()=>this.send()}),t.listen(()=>this.auto.changed()),t.dirty&&this.auto.changed()}flush(){if(this.draft.saving)return this.auto.now();if(!(!this.draft.dirty||this.auto.state==="refused"||ne(this.env.hass)))return this.auto.now()}async send(){let{hass:e,store:t,item:n,kind:o}=this.env,s;if(ne(e))s={ok:!1,revision:this.draft.revision,merged:!1,code:"offline",message:mi};else{let r=yn(e,t,n);s=await fn(this.draft,{prepare:on(()=>this.draft.base,()=>this.env.hass.states),...r,fetch:async()=>{let a=await r.fetch(),d=rt(a.document);return d===void 0?a:{...a,document:re(d,o)}}})}return this.last=s,this.onEnd?.(s),Kn(s)}},we=new WeakMap,N,xe,L=new ee({dirty:()=>k.dirty,send:async()=>N===void 0?"trouble":ne(N.hass)?"offline":(xe=await k.save(N.hass,N.store),xe===void 0?"saved":ne(N.hass)?"offline":"trouble")}),Wn=new Set;var te;function Ro(){for(let[,i]of He())if(i.dirty&&!i.saving&&we.get(i)?.auto.onItsWay!==!0)return!0;return k.dirty&&!k.saving&&!L.onItsWay}function ie(){te?.writeTyped();let i=[];for(let[,e]of He()){let t=we.get(e),n=t===void 0?e.saveDone:t.flush();n!==void 0&&i.push(n)}return k.dirty&&(N===void 0||!ne(N.hass))&&i.push(L.now()),i.length===0?void 0:yi(Promise.allSettled(i))}function yi(i){return Promise.race([i,new Promise(e=>{setTimeout(e,fi)})])}typeof window<"u"&&(window.document?.addEventListener?.("visibilitychange",()=>{window.document.visibilityState==="hidden"&&ie()}),window.addEventListener("beforeunload",i=>{te?.writeTyped(),!(!mn()&&!k.dirty)&&(ie(),i.preventDefault(),i.returnValue="")}));var vi=new Set(["text","search","url","email","password","number","tel",""]);function bi(i){let e=i?.activeElement??null;for(;e?.shadowRoot?.activeElement;)e=e.shadowRoot.activeElement;if(e==null)return!1;let t=e.tagName.toUpperCase();return t==="TEXTAREA"||t==="INPUT"&&vi.has(e.type)||e.isContentEditable}var wi=["refused","asking","offline","trouble","saving","editing","soon","saved"],Nn=class{constructor(e){this.host=e;this.said=new Set}follow(){let{draft:e,hass:t,item:n,recordKey:o}=this.host;if(this.stopMenus===void 0&&this.host.isConnected&&(te=this,this.stopMenus=k.listen(()=>L.changed()),k.onStep=a=>this.host.draft?.aside(a),L.hold=()=>this.holding(),L.onState=()=>this.menusMoved()),t!==void 0&&this.host.lib.store!==void 0&&(N={hass:t,store:this.host.lib.store}),e===void 0||t===void 0||n===void 0||o===void 0){this.leavePage();return}let s={hass:t,store:this.host.lib.store,item:n,kind:this.host.previewKind};e.device=s.kind;let r=we.get(e);r===void 0&&(r=new Be(o,e,s),we.set(e,r)),r.env=s,r!==this.page&&(this.leavePage(),this.said.clear(),this.page=r,r.auto.hold=()=>this.holding(),r.auto.ask=()=>this.mustAsk()&&this.ask(),r.auto.onState=()=>{r.auto.state==="saved"&&this.unsay(),this.host.requestUpdate()},r.onEnd=a=>this.ended(a))}detach(){this.writeTyped(),te===this&&(te=void 0),this.leavePage(),this.after=void 0,this.stopMenus?.(),this.stopMenus!==void 0&&(k.onStep=void 0),this.stopMenus=void 0,L.hold=void 0,L.onState=void 0}writeTyped(){this.host.writeTypedName()}leavePage(){let e=this.page;this.page=void 0,e!==void 0&&(e.auto.hold=void 0,e.auto.ask=void 0,e.auto.onState=void 0,e.onEnd=void 0,e.auto.state==="asking"&&e.auto.changed())}holding(){let{draft:e,gesture:t,scrub:n,selectedTileId:o}=this.host;return t!==void 0||n.active||e?.inRun===!0&&bi(this.host.renderRoot)?!0:o!==void 0&&this.speakerWarning()?.tiles.some(s=>ce(s.tile.id,o))===!0}get state(){let e=this.page?.auto.state??"saved",t=this.host.nameTyped?"editing":"saved";return wi.find(n=>n===e||n===L.state||n===t)??"saved"}get words(){let e=this.page?.last,t=this.state==="refused"&&e!==void 0?Te(e,this.host.previewKind)?.text:void 0;return yt(this.state,t)}speakerWarning(){let{draft:e,recordKey:t}=this.host;if(!(e?.dirty!==!0||t===void 0||Wn.has(t)))return nn(e.document,this.host.context.voiceDefaults,e.base)}mustAsk(){return this.speakerWarning()!==void 0}ask(){return this.host.saveAsk=!0,this.host.requestUpdate(),!0}answered(e){let t=this.host.recordKey;t!==void 0&&Wn.add(t),this.host.saveAsk=!1;let n=this.after;this.after=void 0,e&&(n===void 0?this.now(!0):this.go(n))}async now(e=!1){if(this.follow(),this.host.writeTypedName(),this.host.gesture!==void 0)return;if(!e&&this.mustAsk()){this.ask();return}this.said.clear();let t=this.page,n=t!==void 0&&(this.host.draft?.dirty===!0||this.host.draft?.saving===!0);return t!==void 0&&n&&await t.auto.now(),k.dirty&&await L.now(),n?t.last:void 0}go(e){if(this.follow(),this.host.writeTypedName(),this.mustAsk()){this.after=e,this.ask();return}let t=ie();t===void 0?e():t.then(e,e)}wake(){this.page?.auto.wake(),L.wake()}menusMoved(){this.host.requestUpdate(),L.state==="trouble"&&xe!==void 0?this.say({kind:"warn",text:xe}):L.state==="saved"&&!k.dirty&&this.host.note===void 0&&this.say({kind:"ok",text:"The quick menu is saved. It reaches its devices the next time they check."})}ended(e){let t=this.host.draft;e.ok&&this.unsay(),this.host.pageSaved(e);let n=this.news(),o=xi(e)?void 0:Te(e,this.host.previewKind);o!==void 0&&e.code==="unauthorized"&&(o={...o,action:this.copyAction}),n!==void 0&&this.say(n),o!==void 0&&!(n!==void 0&&o.kind==="ok")&&this.say(n===void 0?o:{...n,kind:o.kind,text:`${n.text} ${o.text}`}),t!==void 0&&this.host.requestUpdate()}unsay(){this.mine!==void 0&&this.host.note===this.mine&&this.mine.kind==="err"&&(this.host.note=void 0)}get copyAction(){return{label:"Make a copy",run:()=>{this.host.note=void 0,this.host.openCopy()}}}notYours(){let e=mt(this.host.previewKind);this.said.has(e)||this.host.note!==void 0||this.say({kind:"warn",text:e,action:this.copyAction})}say(e){e.action===void 0&&this.said.has(e.text)||(this.said.add(e.text),this.mine=e,this.host.note=e)}cameIn(e){let t=this.news();t!==void 0?this.say(t):e&&this.say({kind:"ok",text:"Changes made somewhere else came in. Yours are kept."})}news(){let e=this.host.draft;if(e===void 0)return;let t=e.takeMergeNews(),n=vt(t,o=>this.nameOf(o));if(n!==void 0)return t.clashes.length===0?{kind:"warn",text:n}:{kind:"warn",text:n,action:{label:"Use theirs",run:()=>this.useTheirs(t.clashes)}}}nameOf(e){let t=at(this.host.draft?.document??{schemaVersion:1,pages:[]}),n=t.flatMap(s=>I(s)).find(s=>T(s)&&s.id===e),o=n===void 0?"":se(n,this.host.hass?.states,t);return o===""?"A tile":o}useTheirs(e){let t=this.host.draft;if(t===void 0)return;t.endCoalesce();let n=hn(t.document,gt(t.document,e),t.device);this.host.note=this.host.edit(n)?this.undoable("Theirs is used now."):{kind:"ok",text:"That was changed again meanwhile."}}putBack(){this.host.across("putBack",()=>{this.host.draft?.putBack()===!0&&(this.host.note=this.undoable("Back to how it was when you opened it."),this.host.requestUpdate())})}undoable(e){return{kind:"ok",text:e,action:{label:"Undo",run:()=>{this.host.note=void 0,this.host.undo()}}}}};function xi(i){return i.ok?i.alreadySaved===!0:Kn(i)!=="refused"}var A={title:"Earlier versions",hint:"How this page was before each time it was changed",none:"No earlier versions yet. They appear here after you change the page.",use:"Use this version",back:"The page is back to how it was.",unsaved:"Your last change is not saved yet. Try again when it is.",gone:"This version is not kept any more."};function _n(i,e=Date.now(),t){let n=new Date(i*1e3),o=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime(),s=Math.round((o(new Date(e))-o(n))/864e5),r=n.getFullYear()===new Date(e).getFullYear();return`Before ${s===0?"today":s===1?"yesterday":n.toLocaleDateString(t,{month:"short",day:"numeric",...r?{}:{year:"numeric"}})}, ${n.toLocaleTimeString(t,{hour:"numeric",minute:"2-digit"}).replace(/\s/g,"\xA0")}`}function Hn(i){return i===null||i===""?"Changed in Home Assistant":`Changed on ${i}`}var ki="dialog.lib-versions",zn={watch:[112,136],iphone:[84,176]},$i={watch:[220,268],iphone:[188,380]},Pi=3,jn=class{constructor(e,t){this.host=e;this.input=t;e.addController(this)}hostUpdated(){if(this.at===void 0)return;let t=this.host.renderRoot?.querySelector?.(ki);t&&!t.open&&typeof t.showModal=="function"&&t.showModal(),this.focusNext!==void 0&&(t?.querySelector(this.focusNext)?.focus(),this.focusNext=void 0)}hostDisconnected(){this.at=void 0}get open(){return this.at!==void 0}async openPage(e){let t={page:e,pages:new Map,busy:!1};if(this.set(t),!await Un(e.id))return this.fail(t,A.unsaved);let{hass:n}=this.input();if(n!==void 0)try{let{versions:o}=await bt(n,e.id);if(this.at?.page!==e)return;this.set({...this.at,versions:o}),await Promise.all(o.map(s=>this.read(n,e,s.id)))}catch(o){this.fail(t,q(o))}}async read(e,t,n){let o=null;try{let s=await wt(e,t.id,n);o=Fn(s.page,t.kind).pages[0]??null}catch{}this.at?.page===t&&this.set({...this.at,pages:new Map(this.at.pages).set(n,o)})}fail(e,t){this.at?.page===e.page&&this.set({...this.at,busy:!1,problem:t})}close(){this.at===void 0||this.at.busy||(this.at=void 0,this.host.requestUpdate())}show(e){let t=this.at;if(t===void 0||t.busy)return;this.focusNext=e!==void 0?".pv-use":t.large===void 0?void 0:`[data-version="${t.large}"]`;let{large:n,problem:o,...s}=t;this.set(e===void 0?s:{...s,large:e})}async use(){let e=this.at,{store:t}=this.input();if(e===void 0||e.busy||e.large===void 0||t===void 0)return;let{problem:n,...o}=e;this.set({...o,busy:!0});let{page:s,large:r}=e,a=await this.goBack(t,s,r);if(typeof a=="string")return this.fail(e,a);this.at=void 0,this.host.requestUpdate();let{undo:d}=a;if(d===null)return Ut(A.back);Ft({text:A.back,undo:async()=>{if(!await Un(s.id))return qe(A.unsaved);let c=await this.goBack(t,s,d);return typeof c=="string"?qe(c):void 0}})}async goBack(e,t,n){let o=je({kind:"pages",id:t.id}),s=z(o)?.base,r=await e.restorePage(t.id,n);if(!r.ok)return r.code==="not_found"?A.gone:r.text;let a=Fn(r.reply.page,t.kind),d=gn(o,a,r.reply.revision,s);return this.input().wentBack?.(t.id,a,r.reply.revision),d!==void 0&&z(o)?.apply(d),this.host.requestUpdate(),r.reply}render(){let e=this.at;if(e===void 0)return g;let{title:t}=A,n=e.versions?.find(o=>o.id===e.large);return l`<dialog class="new-dialog lib-new lib-versions" aria-label=${`${t} of ${e.page.name}`} @close=${()=>this.shut()}
      @cancel=${o=>{o.preventDefault(),n===void 0?this.close():this.show(void 0)}}>
      <div class="lib-new-form">
        <div class="new-head"><h2>${t}</h2><span class="pv-name">${e.page.name}</span>
          <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${e.busy} @click=${()=>this.close()}>${x("close")}</button></div>
        ${n===void 0?this.renderList(e):this.renderLarge(e,n)}
      </div>
    </dialog>`}renderList(e){let{versions:t}=e,n=Si(e.page.kind);return e.problem!==void 0&&t===void 0?l`<div class="new-body pv-body pv-empty"><p role="alert">${e.problem}</p></div>`:t?.length===0?l`<div class="new-body pv-body pv-empty"><span class="pv-none" aria-hidden="true">${x("undo")}</span><p>${A.none}</p></div>`:l`<div class="new-body pv-body" aria-busy=${t===void 0?"true":"false"}>
      <p class="pv-hint">${A.hint}. Pick one to see it large.</p>
      <div class="pv-grid" style=${n}>${t===void 0?Array.from({length:Pi},()=>l`<div class="pv-card waiting" aria-hidden="true"><span class="pv-pic"></span><span class="pv-when"></span><span class="pv-by"></span></div>`):he(t,o=>o.id,o=>{let s=e.pages.get(o.id);return l`<button type="button" class="pv-card" data-version=${o.id} ?disabled=${s===null} title=${s===null?A.gone:g} @click=${()=>this.show(o.id)}>
            <span class="pv-pic ${s===void 0?"waiting":""}" aria-hidden="true">${s===void 0?g:s===null?x("close"):this.picture(e,s,zn)}</span>
            <span class="pv-when">${_n(o.until)}</span><span class="pv-by">${Hn(o.by)}</span>
          </button>`})}</div>
    </div>`}renderLarge(e,t){let n=e.pages.get(t.id);return l`<div class="new-body pv-body pv-one">
        <span class="pv-large">${n==null?g:this.picture(e,n,$i)}</span>
        <div class="pv-words">
          <h3>${_n(t.until)}</h3>
          <p>${Hn(t.by)}</p>
          <p class="pv-hint">The page as it is now is kept as an earlier version too, so you can always come back to it.</p>
          ${e.problem===void 0?g:l`<p class="lt-line err" role="alert">${e.problem}</p>`}
        </div>
      </div>
      <div class="new-foot">
        <button type="button" class="lib-new-btn pv-all" ?disabled=${e.busy} @click=${()=>this.show(void 0)}>${x("left")}<span>All versions</span></button>
        <span class="new-count"></span>
        <button type="button" class="lib-new-btn primary pv-use" ?disabled=${e.busy||!n} @click=${()=>{this.use()}}>${e.busy?"Putting it back\u2026":A.use}</button>
      </div>`}picture(e,t,n){let{kind:o}=e.page,s=this.input().picture(t,o,...n[o]);return l`<span class="pv-screen ${o}">${s}</span>`}set(e){this.at=e,this.host.requestUpdate()}shut(){this.at!==void 0&&(this.at=void 0,this.host.requestUpdate())}};function Si(i){return`--pv-h:${zn[i][1]}px`}function Fn(i,e){return re({schemaVersion:1,pages:[i]},e)}async function Un(i){let e=()=>z(je({kind:"pages",id:i}))?.dirty===!0;return e()&&await ie(),!e()}var Go=D`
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
`;var Ti="dialog.lib-copy-kind";function Oi(i){return`${i==="iPhone"?"an":"a"} ${i}`}var Vn=class{constructor(e,t){this.host=e;this.input=t;e.addController(this)}hostUpdated(){if(this.form===void 0)return;let t=this.host.renderRoot?.querySelector?.(Ti);t&&!t.open&&typeof t.showModal=="function"&&t.showModal()}hostDisconnected(){this.form=void 0}get open(){return this.form!==void 0}openPage(e){let t=this.input(),n=Fe(Dt(e,t.devices));this.form=Pn(e,n,me(n,t.devices,t.locked));let o=J(e.item,n,this.options(t,n));this.seen={page:o.page,leftOut:Q(o.leftOut,n,t.devices)},this.host.requestUpdate()}openTiles(e,t,n){n.length!==0&&(this.form={what:"tiles",page:e,tileIds:[...n],kind:Fe(t),busy:!1},this.seen=void 0,this.host.requestUpdate())}close(){this.form===void 0||this.form.busy||(this.form=void 0,this.seen=void 0,this.host.requestUpdate())}render(){let e=this.form;if(e===void 0)return g;let t=this.input(),n=e.what==="page"?`Copy ${e.name} to ${Oi(M(e.kind,t.devices))}`:`Copy ${this.tilesName(e,t)} to which ${M(e.kind,t.devices)} page?`;return l`<dialog class="new-dialog lib-new lib-copy-kind" aria-label=${n} @close=${()=>this.shut()}
      @cancel=${o=>{o.preventDefault(),this.close()}}>
      <div class="lib-new-form">
        <div class="new-head"><h2>${n}</h2><span class="spacer"></span>
          <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${e.busy} @click=${()=>this.close()}>${x("close")}</button></div>
        ${e.done!==void 0?this.renderDone(e.done,t):e.what==="page"?this.renderPage(e,t):this.renderTiles(e,t)}
      </div>
    </dialog>`}renderPage(e,t){let n=me(e.kind,t.devices,t.locked),o=M(e.kind,t.devices),s=ze(e,n,t.admin),r=e.kind==="watch",a=this.seen===void 0?void 0:t.picture?.(this.seen.page,e.kind,r?132:112);return l`<div class="new-body ck-page">
        ${a===void 0?g:l`<div class="ck-pic ${r?"watch":""}">${a}</div>`}
        <div class="ck-words">
          <p>You get a new ${o} page with the same tiles, arranged for the ${r?"small":"bigger"} screen.</p>
          <p>After that they are two pages. A change to one never touches the other.</p>
          ${(this.seen?.leftOut??[]).map(d=>l`<p class="ck-left">${d}</p>`)}
          ${n.length===0?l`<p class="ck-left">Your home has no ${o} that can take it yet. The copy waits in your pages.</p>`:l`<div class="ck-devs" role="group" aria-label="Show it on">${Jt(n.map(d=>({ownerId:d.ownerId,name:d.name,kind:d.kind,color:t.colorOf?.(d.ownerId),on:e.owners.some(c=>b(c,d.ownerId)),title:`Show the copy on ${d.name}`,busy:e.busy}))).map(d=>Xt(d,(c,u)=>this.set(Sn(e,n,c,u))))}</div>`}
          ${e.note===void 0?g:l`<p class="lt-line ${e.note.kind}" role="alert">${e.note.text}</p>`}
        </div>
      </div>
      <div class="new-foot">
        <span class="new-count">${s??g}</span>
        <button type="button" class="lib-new-btn" ?disabled=${e.busy} @click=${()=>this.close()}>Cancel</button>
        <button type="button" class="lib-new-btn primary ck-make" ?disabled=${e.busy||s!==void 0||t.store===void 0}
          title=${s??"Make the copy"} @click=${()=>{this.makePage(e)}}>${e.busy?"Copying\u2026":"Make the copy"}</button>
      </div>`}async makePage(e){let t=this.input();if(t.store===void 0||e.busy)return;let n={...e,busy:!0};this.set(n);let o=await Tn(t.store,e,t.devices,t.admin);this.form===n&&this.set(o)}renderTiles(e,t){let n=M(e.kind,t.devices),o=ye(e.page,e.tileIds),{leftOut:s}=J({...e.page,id:"",items:o},e.kind,this.options(t,e.kind)),r=s.length===o.length,a=t.library===void 0||r?[]:On(t.library,e.kind,o,t.devices);return l`<div class="new-body">
        ${Q(s,e.kind,t.devices).map(d=>l`<p class="ck-left">${d}</p>`)}
        ${r?g:a.length===0?l`<p class="ck-left">Your home has no ${n} page these can go on yet. Make one with New page, or copy the whole page.</p>`:l`<div class="ck-list">${a.map(d=>l`<button type="button" class="ck-to" ?disabled=${d.off||e.busy} @click=${()=>{this.makeTiles(e,d.itemId)}}>
              ${x(e.kind==="watch"?"watch":"phone")}<span>${d.name}</span><small>${d.where}</small></button>`)}</div>`}
        ${e.note===void 0?g:l`<p class="lt-line ${e.note.kind}" role="alert">${e.note.text}</p>`}
      </div>`}async makeTiles(e,t){let n=this.input();if(n.store===void 0||e.busy)return;let{note:o,...s}=e,r={...s,busy:!0};this.set(r);let a=await Cn(n.store,e.page,e.tileIds,t,e.kind,this.options(n,e.kind));this.form===r&&this.set(a.ok?{...s,done:{itemId:t,said:Ln(a,this.tilesName(e,n)),leftOut:Q(a.leftOut,e.kind,n.devices)}}:{...s,note:{kind:"err",text:`Not copied. ${a.text}`}})}renderDone(e,t){return l`<div class="new-body ck-done" role="status">
        <p>${e.said}</p>
        ${e.leftOut.map(n=>l`<p class="ck-left">${n}</p>`)}
      </div>
      <div class="new-foot">
        <span class="new-count"></span>
        <button type="button" class="lib-new-btn" @click=${()=>this.close()}>Done</button>
        <button type="button" class="lib-new-btn primary ck-open" @click=${()=>{this.close(),t.onOpen(e.itemId)}}>Open it</button>
      </div>`}tilesName(e,t){return Dn(ye(e.page,e.tileIds),this.options(t,e.kind))}options(e,t){return{...e.library===void 0?{}:{hasPage:In(e.library,t)},...e.nameOf===void 0?{}:{nameOf:e.nameOf}}}set(e){this.form=e,this.host.requestUpdate()}shut(){this.form!==void 0&&(this.form=void 0,this.seen=void 0,this.host.requestUpdate())}},ts=D`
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
`;var Qe="houselitPage",Yn=1,Ci=2*1024*1024,Ze=/^[a-z0-9_]+\.[a-z0-9_]+$/,Bn=new Set(["id"]);function Qn(i,e){let t=i[e];if(!T(t))return"";let n=t.attributes;return T(n)&&typeof n.friendly_name=="string"?n.friendly_name:""}function Je(i,e,t,n=0){if(!(n>64)){if(typeof i=="string"){e(i,t);return}if(Array.isArray(i)){for(let o of i)Je(o,e,t,n+1);return}if(T(i))for(let[o,s]of Object.entries(i))Je(s,e,o,n+1)}}function Xe(i,e,t,n=0){if(n>64)return i;if(typeof i=="string")return t!==void 0&&Bn.has(t)?i:e(i);if(Array.isArray(i))return i.map(o=>Xe(o,e,t,n+1));if(T(i)){let o={};for(let[s,r]of Object.entries(i))o[s]=Xe(r,e,s,n+1);return o}return i}function Jn(i,e){let t=new Set,n=[],o=s=>{t.has(s)||!e(s)||(t.add(s),n.push(s))};return Je(i,(s,r)=>{if(!(r!==void 0&&Bn.has(r)))if(Ze.test(s))o(s);else for(let a of it(s))o(a)}),n}function cs(i,e,t){let n=en(i),o={};for(let s of Jn(n,r=>Object.hasOwn(e,r)))o[s]=Qn(e,s);return Vt({[Qe]:Yn,name:oe(n),...t===void 0?{}:{device_kind:t},page:n,entities:o})}function ls(i){let e=oe(i).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,40);return`houselit-page-${e===""?"page":e}.json`}var Gn="This is not a shared page. In Pages, open a page's \xB7\xB7\xB7 and pick Share page, then copy all of the text.";function ke(i){if(T(i)&&!(!Array.isArray(i.items)&&!T(i.dynamicConfig)))return i}function ps(i){let e=i.trim();if(e==="")return{ok:!1,error:"Paste the text of a shared page."};if(new TextEncoder().encode(e).length>Ci)return{ok:!1,error:"This text is too big for one page."};let t;try{t=JSON.parse(e)}catch{return{ok:!1,error:"This text is cut short or changed. Copy all of it again."}}if(!T(t))return{ok:!1,error:Gn};let n,o={},s;if(Qe in t){let r=t[Qe];if(typeof r!="number"||r>Yn)return{ok:!1,error:"This page was shared from a newer version. Update the integration, then paste it again."};if(n=ke(t.page),(t.device_kind==="watch"||t.device_kind==="iphone")&&(s=t.device_kind),T(t.entities))for(let[a,d]of Object.entries(t.entities))Ze.test(a)&&(o[a]=typeof d=="string"?d:"")}else if(Array.isArray(t.pages)){let r=t.pages.filter(a=>ke(a)!==void 0);if(r.length>1)return{ok:!1,error:"This text has more than one page. Share one page at a time."};n=ke(r[0])}else n=ke(t);if(n===void 0)return{ok:!1,error:Gn};if(Gt(n))return{ok:!1,error:"This page has a color in it that is not a color, so it was not read."};if(Object.keys(o).length===0)for(let r of Jn(n,a=>ut(a)==="entity"))o[r]="";return{ok:!0,share:{page:n,entities:o,...s===void 0?{}:{deviceKind:s}}}}function Di(i,e){let t=new Map;for(let n of Object.keys(e)){let o=n.split(".")[0]??"",s=t.get(o)??[];s.push({entityId:n,name:Qn(e,n)||n}),t.set(o,s)}for(let n of t.values())n.sort((o,s)=>o.name.localeCompare(s.name));return Object.entries(i.entities).filter(([n])=>!Object.hasOwn(e,n)).map(([n,o])=>{let s=n.split(".")[0]??"";return{entityId:n,domain:s,name:o,choices:t.get(s)??[]}})}function us(i){let e={};for(let t of i){if(t.name==="")continue;let n=t.choices.filter(o=>o.name.toLowerCase()===t.name.toLowerCase());n.length===1&&(e[t.entityId]=n[0].entityId)}return e}function Li(i){let e=0,t=i.backgroundImageId;typeof t=="string"&&t.trim()!==""&&!Ke(t)&&(e+=1);for(let n of I(i))typeof n.iconPhotoId=="string"&&n.iconPhotoId.trim()!==""&&(e+=1);return e}function hs(i,e){return{name:oe(i.page),tiles:I(i.page).length,entities:Object.keys(i.entities).length,missing:Di(i,e).length,photos:Li(i.page)}}function fs(i){let e=(n,o,s=`${o}s`)=>`${n} ${n===1?o:s}`,t=`${i.name}: ${e(i.tiles,"tile")}, ${e(i.entities,"entity","entities")}.`;return i.missing>0&&(t+=` ${i.missing} ${i.missing===1?"is":"are"} not in this home. Pick yours below, or leave ${i.missing===1?"it":"them"}.`),i.photos>0&&(t+=` ${e(i.photos,"photo")} stay${i.photos===1?"s":""} behind.`),t}function Ii(i,e){if(i.deviceKind===e)return{page:Se(i.page,e),leftOut:[]};let t=J(i.page,e);return i.deviceKind===void 0?{page:Se(i.page,e),leftOut:t.leftOut}:t}function gs(i,e,t){let n=new Map;for(let[a,d]of Object.entries(e))d!==""&&d!==a&&Ze.test(d)&&n.set(a,d);let o=Ii(i,t).page,s=n.size===0?structuredClone(o):Xe(o,a=>n.get(a)??ot(a,n)),r=s.backgroundImageId;if(typeof r=="string"&&r.trim()!==""&&!Ke(r)&&delete s.backgroundImageId,Array.isArray(s.items))for(let a of s.items)T(a)&&(delete a.iconPhotoId,delete a.iconPhotoLook);return s}var Mi="dialog.lib-share-page";function Ai(i,e){try{let t=URL.createObjectURL(new Blob([i],{type:"application/json"})),n=document.createElement("a");return n.href=t,n.download=e,document.body.append(n),n.click(),n.remove(),setTimeout(()=>URL.revokeObjectURL(t),1e4),!0}catch{return!1}}function ws(i,e){let t=async s=>{let r=s.currentTarget.closest("dialog")?.querySelector("textarea.sp-text"),a=!1;if(navigator.clipboard?.writeText!==void 0)try{await navigator.clipboard.writeText(i.text),a=!0}catch{}if(!a&&r){r.focus(),r.select(),r.setSelectionRange(0,r.value.length);try{a=document.execCommand("copy")}catch{a=!1}}a||(a=await wn(i.text)),e.onSaid(a?{kind:"ok",text:"Copied. Send it to them."}:{kind:"err",text:"The browser did not copy it. Use Download instead."})},n=()=>{let s=Ai(i.text,i.fileName);e.onSaid(s?{kind:"ok",text:`Saved as ${i.fileName}.`}:{kind:"err",text:"The browser did not save it. Use Copy instead."})},o=i.entities===1?"1 entity":`${i.entities} entities`;return l`<dialog class="new-dialog lib-new lib-share-page" aria-label="Share page" @close=${()=>e.onClose()}
    @cancel=${s=>{s.preventDefault(),e.onClose()}}>
    <div class="lib-new-form">
      <div class="new-head">
        <h2>Share ${i.name}</h2>
        <span class="spacer"></span>
        <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" @click=${()=>e.onClose()}>${x("close")}</button>
      </div>
      <div class="new-body">
        <p class="sp-lead">Send this text or file to the other person. In Pages they pick New page, then Paste a page.</p>
        <textarea class="sp-text" readonly spellcheck="false" aria-label="Shared page text" .value=${i.text}
          @focus=${s=>s.target.select()}></textarea>
        <p class="sp-note">It has the page's tiles and the ids and names of its ${o}. It has no states, no photos and nothing else from your home.</p>
        ${i.said===void 0?g:l`<p class="lt-line ${i.said.kind==="ok"?"ok":"err"}" role="status">${i.said.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count"></span>
        <button type="button" class="lib-new-btn" @click=${n}>${x("download")} Download</button>
        <button type="button" class="lib-new-btn primary" @click=${s=>{t(s)}}>Copy text</button>
      </div>
    </div>
  </dialog>`}function xs(i){let e=i?.querySelector?.(Mi);e&&!e.open&&typeof e.showModal=="function"&&e.showModal()}var ks=D`
  .lib-share-page .sp-lead, .lib-share-page .sp-note { margin: 0; font-size: 12.5px; line-height: 1.4; color: var(--wa-muted); }
  .lib-share-page .sp-text {
    width: 100%; box-sizing: border-box; height: 180px; resize: vertical; padding: 8px; border-radius: 9px;
    border: 1px solid var(--wa-line-strong); font: 11.5px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--wa-ink);
    background: var(--wa-input, var(--wa-field));
  }
  .lib-share-page .lib-new-btn svg { width: 14px; height: 14px; vertical-align: -2px; }
`;var Ei="These become two pages. A change to one never reaches the other.",Ls="Make a copy needs the page on two devices or more: one keeps it, the others get the copy.",Ri="dialog.lib-copy";function Is(i,e){let t=e.filter(n=>i.some(o=>b(o,n.ownerId)));return[...t.filter(n=>n.kind==="watch"),...t.filter(n=>n.kind==="iphone")]}function qi(i){return`${i} (copy)`}function Ms(i,e,t,n=[],o=!1){let s=t.filter(r=>n.some(a=>b(a,r.ownerId))).map(r=>r.ownerId);return{itemId:i,name:e,owners:s,busy:!1,copyName:qi(e),...o?{others:o}:{}}}function As(i,e,t,n){let o=n?e.filter(a=>b(a.ownerId,t)||i.owners.some(d=>b(d,a.ownerId))).map(a=>a.ownerId):i.owners.filter(a=>!b(a,t)),{note:s,...r}=i;return{...r,owners:o}}function Zn(i,e){if(i.owners.length===0)return"Tick the devices that get the copy.";if(i.others!==!0&&e.length>0&&e.every(t=>i.owners.some(n=>b(n,t.ownerId))))return`Leave ${i.name} on at least one device. To change it everywhere, just edit it.`;if(i.copyName.trim()==="")return"Give the copy a name."}function Xn(i,e){return(i??[]).map(t=>{let n=e.find(o=>b(o.ownerId,t.owner_id))?.name;return n===void 0?t.what:`${n}: ${t.what}`})}function Wi(i,e){return`${i.name} is on ${G(i.devices)} now. ${e} stays on the other devices.`}async function Es(i,e,t,n){let o=Zn(e,t);if(o!==void 0)return{...e,note:{kind:"warn",text:o}};let s=e.copyName.trim(),r=await i.forkPage(e.itemId,e.owners,s);if(!r.ok)return{...e,busy:!1,note:{kind:"err",text:`Not copied. ${r.text}`}};let a=r.reply,{note:d,...c}=e;return{...c,busy:!1,done:{itemId:a.item_id,name:s,devices:t.filter(u=>e.owners.some(f=>b(f,u.ownerId))).map(u=>u.name),rewritten:Xn(a.rewritten,n),kept:Xn(a.kept,n)}}}function Ni(i,e,t){let n=(o,s)=>{let r=e.filter(a=>a.kind===o);return r.length===0?g:l`<div class="lib-copy-group" role="group" aria-label=${s}>
      <span class="lib-copy-kind">${x(o==="iphone"?"phone":"watch")}<span>${s}</span></span>
      ${r.map(a=>{let d=i.owners.some(c=>b(c,a.ownerId));return l`<label class="lib-copy-dev">
          <input type="checkbox" .checked=${Oe(d)} ?disabled=${i.busy}
            @change=${c=>t.onTick(a.ownerId,c.target.checked)} />
          <span>${a.name}</span>
        </label>`})}
    </div>`};return l`${n("watch","Watches")}${n("iphone",st("iPhones","Phones"))}`}function Rs(i,e,t){let n=i.done,o=Zn(i,e);return l`<dialog class="new-dialog lib-new lib-copy" aria-label="Make a copy" @close=${()=>t.onClose()}
    @cancel=${s=>{s.preventDefault(),i.busy||t.onClose()}}>
    <form class="lib-new-form" @submit=${s=>{s.preventDefault(),n===void 0&&o===void 0&&!i.busy&&t.onMake()}}>
      <div class="new-head">
        <h2>Make a copy of ${i.name}</h2>
        <span class="spacer"></span>
        <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${i.busy} @click=${()=>t.onClose()}>${x("close")}</button>
      </div>
      ${n===void 0?l`<div class="new-body">
        <section class="new-step step-name">
          <div class="new-step-head"><span class="new-step-title">For which devices?</span>
            <span class="new-step-hint">They get the copy. The others keep ${i.name}.</span></div>
          ${Ni(i,e,t)}
        </section>
        <section class="new-step step-copy-name">
          <div class="new-step-head"><span class="new-step-title">Name of the copy</span></div>
          <input type="text" class="new-name" .value=${Oe(i.copyName)} maxlength="80" aria-label="Name of the copy"
            ?disabled=${i.busy} @input=${s=>t.onName(s.target.value)} />
        </section>
        <p class="lib-copy-warn">${Ei} Anything on those devices that opened ${i.name} (menu slots, complications, page links) opens the copy.</p>
        ${i.note===void 0?g:l`<p class="lt-line ${i.note.kind}" role="status">${i.note.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count">${o??`${i.copyName.trim()}, for ${i.owners.length===1?"1 device":`${i.owners.length} devices`}.`}</span>
        <button type="button" class="lib-new-btn" ?disabled=${i.busy} @click=${()=>t.onClose()}>Cancel</button>
        <button type="submit" class="lib-new-btn primary lib-copy-make" ?disabled=${o!==void 0||i.busy}
          title=${o??"Make the copy"}>${i.busy?"Copying\u2026":"Make a copy"}</button>
      </div>`:l`<div class="new-body lib-copy-done" role="status">
        <p class="lib-copy-said">${Wi(n,i.name)}</p>
        ${n.rewritten.length===0?l`<p class="lib-copy-none">Nothing on those devices opened ${i.name}, so nothing else changed.</p>`:l`<p class="lib-copy-lead">Now open the copy:</p><ul class="lib-copy-list">${n.rewritten.map(s=>l`<li>${s}</li>`)}</ul>`}
        ${n.kept.length===0?g:l`<p class="lib-copy-lead">Still open ${i.name}, because another device shares the page they sit on:</p>
          <ul class="lib-copy-list">${n.kept.map(s=>l`<li>${s}</li>`)}</ul>`}
      </div>
      <div class="new-foot">
        <span class="new-count"></span>
        ${t.onOpen===void 0?g:l`<button type="button" class="lib-new-btn lib-copy-open" @click=${()=>t.onOpen?.(n.itemId)}>Open the copy</button>`}
        <button type="button" class="lib-new-btn primary lib-copy-done-btn" @click=${()=>t.onClose()}>Done</button>
      </div>`}
    </form>
  </dialog>`}var qs=D`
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
`;function Ws(i){let e=i?.querySelector?.(Ri);e&&!e.open&&typeof e.showModal=="function"&&e.showModal()}var Ki=new Set(["light","switch","input_boolean","fan","cover","lock","climate","media_player","scene","script"]);function _i(i,e){let t=i?.entities?.[e];return t?.hidden!==!0&&(t?.entity_category??null)===null}function Hs(i,e,t){return i.rows.filter(n=>Ki.has(n.entityId.slice(0,n.entityId.indexOf(".")))&&_i(e,n.entityId)&&!t.has(n.entityId))}var Hi="In no room",ji="On no floor",ei=["light","climate","water_heater","humidifier","cover","valve","media_player","fan","switch","input_boolean","lock","alarm_control_panel","vacuum","lawn_mower","camera","scene","script","button","input_button","remote","siren","person","weather","calendar","todo","input_select","input_number","timer","automation","binary_sensor","sensor"],Fi=new Map(ei.map((i,e)=>[i,e]));function Ui(i,e){let t=Fi.get(R(i))??ei.length;return(e.entities?.[i]?.entity_category??null)===null?t:t+1e3}var et=(i,e)=>typeof i=="string"&&i.trim()!==""?i.trim():e;function js(i,e,t){let n=e.areas??{},o=new Map;for(let p of i){if(e.entities?.[p.entityId]?.hidden===!0)continue;let m=Ce(e,p.entityId),v=m!==void 0&&Object.hasOwn(n,m)?m:"",S=o.get(v);S===void 0?o.set(v,[p]):S.push(p)}let s=(p,m)=>{let v=o.get(p);if(v===void 0)return;let S=v.map(y=>({c:y,at:Ui(y.entityId,e)})).sort((y,O)=>y.at-O.at);return{id:p,name:m,rows:S.map(y=>y.c)}},r=Object.entries(n).flatMap(([p,m])=>{let v=s(p,et(m?.name,p));return v===void 0?[]:[{room:v,floor:m?.floor_id??""}]}),a=t===void 0?void 0:r.find(p=>p.room.id===t)?.room,d=r.filter(p=>p.room!==a),c=Object.entries(e.floors??{}).map(([p,m])=>({id:p,name:et(m?.name,p)})),u=new Set(c.map(p=>p.id)),f=c.flatMap(p=>{let m=d.filter(v=>v.floor===p.id).map(v=>v.room);return m.length===0?[]:[{...p,rooms:m}]}),h=d.filter(p=>!u.has(p.floor)).map(p=>p.room);return h.length>0&&f.push({id:"",name:f.length===0?void 0:ji,rooms:h}),{page:a,floors:f,none:s("",Hi)}}var zi=8,Fs=24;function Us(i,e=zi){return i-e<=1?i:e}function zs(i){return[...i.page===void 0?[]:[i.page],...i.floors.flatMap(e=>e.rooms),...i.none===void 0?[]:[i.none]]}var $e=i=>` ${i.toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim()} `;function Vs(i,e){let t=Object.entries(e.areas??{}).map(([d,c])=>({id:d,said:$e(et(c?.name,d))})).filter(d=>d.said.trim()!==""),n=$e(typeof i.name=="string"?i.name:""),o=t.find(d=>d.said===n)??t.filter(d=>n.includes(d.said)).sort((d,c)=>c.said.length-d.said.length)[0];if(o!==void 0)return o.id;let s=new Map,r=0;for(let d of I(i)){let c=Ce(e,E(d));c===void 0||!Object.hasOwn(e.areas??{},c)||(r+=1,s.set(c,(s.get(c)??0)+1))}let a=[...s].sort((d,c)=>c[1]-d[1])[0];return a!==void 0&&a[1]>=2&&a[1]*2>r?a[0]:void 0}function Gs(i){return i?.state==="unavailable"?"Unavailable":void 0}function Ys(i,e,t){let n=(o,s)=>o.trim().toLowerCase()===s.trim().toLowerCase();return t===void 0||!e.some(o=>n(o,i))||$e(i).includes($e(t))?i:`${t} ${i}`}var K=17;function Vi(i,e,t){let n=e===void 0?void 0:i?.render(e,K,"#ffffff");return l`<span class="at-chip" style=${`--k:${ft(ht(t),"#8E8E93")}`}>
    <svg width=${K} height=${K} viewBox=${`0 0 ${K} ${K}`} aria-hidden="true">${n??tt`<circle cx=${K/2} cy=${K/2} r=${K/5} fill="#ffffff" />`}</svg>
  </span>`}function Zs(i,e,t,n){let o=St(Tt({states:e},t),n);return Vi(i,o.icon,o.color)}var er=D`
  .at-chip {
    flex: none; width: 30px; height: 30px; border-radius: 8px; display: grid; place-items: center;
    background: color-mix(in srgb, var(--k, #8E8E93) 62%, #17191d);
  }
  .at-chip > svg { width: 17px; height: 17px; display: block; }
`;export{Fe as a,no as b,Q as c,ye as d,ai as e,On as f,Dn as g,ui as h,k as i,Ro as j,ie as k,Nn as l,A as m,jn as n,Go as o,Vn as p,ts as q,Jn as r,cs as s,ls as t,ps as u,Di as v,us as w,hs as x,fs as y,Ii as z,gs as A,ws as B,xs as C,ks as D,Ls as E,Is as F,Ms as G,As as H,Es as I,Rs as J,qs as K,Ws as L,Ki as M,_i as N,Hs as O,js as P,zi as Q,Fs as R,Us as S,zs as T,Vs as U,Gs as V,Ys as W,Zs as X,er as Y};
