import{A as Ei,a as _e,b as gi,c as mi,d as fi,e as wi,f as ki,g as bi,h as vi,i as yi,j as D,k as oe,l as xi,m as Be,n as $i,o as Pi,p as Ni,q as Si,r as Ii,s as Ti,t as He,u as We,v as Di,w as Li,x as Fi,y as Ci,z as Ri}from"./stacks-chunk-F5GLQ4DP.js";import{a as di,b as Me,c as on,d as dn}from"./stacks-chunk-WUXEL6AA.js";import{d as rn}from"./stacks-chunk-S442JAQL.js";import{b as hn}from"./stacks-chunk-6HADI4KK.js";import{c as Ke,d as pi}from"./stacks-chunk-B7FMZEYZ.js";import{a as On,b as Mn}from"./stacks-chunk-ROHWA3YI.js";import{a as pn,b as cn,c as ln}from"./stacks-chunk-GOCVHPKE.js";import{A as Gi,B as Yi,C as Ue,D as Xi,E as Ji,F as je,G as Qi,H as Zi,I as en,J as tn,K as nn,L as an,M as sn,N as qe,b as Ae,c as hi,e as ui,f as y,g as de,h as Oi,i as Ve,j as Mi,k as Ki,l as Ai,m as G,n as _,o as _i,q as Y,r as Bi,s as Hi,t as Wi,u as Vi,v as zi,w as Ui,x as ji,y as ze,z as qi}from"./stacks-chunk-JR4XA3IE.js";import{i as ci,l as li}from"./stacks-chunk-RLCQU2IC.js";import"./stacks-chunk-4XQTJ34H.js";import"./stacks-chunk-4D6L5KKL.js";import{Q as F,R as Fn,S as ce,T as Ge,U as Cn,V as le,X as Rn,Y as Ye,Z as En,e as Dn,f as Ln}from"./stacks-chunk-6EDAO2FM.js";import{d as Fe,e as ae}from"./stacks-chunk-3Q2LRT24.js";import{A as re,d as Pe,y as Ce,z as Re}from"./stacks-chunk-GG57ICNY.js";import{b as si,d as ri,g as oi}from"./stacks-chunk-QQIFVB4Z.js";import"./stacks-chunk-BQV4LHT2.js";import"./stacks-chunk-UKJT6CD2.js";import"./stacks-chunk-CPKA4TEP.js";import{f as ai}from"./stacks-chunk-T2GH43NY.js";import{i as Gt}from"./stacks-chunk-TSLVUYRX.js";import{b as jt,c as qt}from"./stacks-chunk-JW2Z7GZU.js";import{Fa as Vt}from"./stacks-chunk-GIRQ6O7F.js";import{Bj as ei,Gj as ti,Lh as Oe,Lj as ii,Mh as Jt,Qb as Yt,Qj as ni,jh as Xt,mj as Qt,pj as Zt}from"./stacks-chunk-R7QKRD5E.js";import{A as Tn,b as X,c as pe,d as un,e as gn,f as mn,g as fn,h as wn,i as kn,j as bn,k as vn,l as yn,m as xn,o as $n,p as Pn,q as Nn,x as Sn,y as In}from"./stacks-chunk-R2K2JGJJ.js";import{c as Ee,i as zt,j as Ut}from"./stacks-chunk-QVCT2TPI.js";import"./stacks-chunk-PQDPP437.js";import"./stacks-chunk-26766GZ2.js";import"./stacks-chunk-4KNUR42F.js";import{c as se,d as Bt,e as Ht,f as Wt}from"./stacks-chunk-JYHDWET7.js";import"./stacks-chunk-74TOZX5F.js";import{cb as vt,eb as yt,ib as xt,t as bt}from"./stacks-chunk-YMJ7UFAV.js";import{D as _t,j as Te,k as De,m as Le,n as Mt,o as Kt,q as At}from"./stacks-chunk-DR2IVNGM.js";import"./stacks-chunk-RKLQ65HB.js";import{a as K}from"./stacks-chunk-XEJMJQGE.js";import{b as I,c as $}from"./stacks-chunk-UK2AYF3U.js";import"./stacks-chunk-6QEXT6TI.js";import{Ag as st,jh as P,ph as wt,ze as te}from"./stacks-chunk-J7G26QLZ.js";import"./stacks-chunk-U2GV6UTM.js";import"./stacks-chunk-X35GUN2V.js";import{$ as Ie,X as b,_ as R,aa as Ft,ca as Ct,ea as E,ja as Rt,ma as Et,ta as Ot,ua as q,w as Lt,x as Se}from"./stacks-chunk-Q426QJ3Q.js";import{a as $t,c as Pt,d as L,f as A,g as j,i as ne,j as Ne,k as Nt,l as St,m as It,n as Tt,o as Dt}from"./stacks-chunk-AY5RAUTT.js";import"./stacks-chunk-4LFWHP6C.js";import{f as kt,g as U,w as $e}from"./stacks-chunk-M3GUZU3B.js";import{Gd as gt,Id as mt,Jd as ft,Ld as ie,Qc as lt,Yc as ht,Zc as ut,e as at,l as z,oc as rt,pc as ot,rc as dt,uc as pt,yc as ct}from"./stacks-chunk-KKIFBOWX.js";import"./stacks-chunk-ZW5EQ4ZX.js";import"./stacks-chunk-2TBAHZZT.js";import{b as M,f as c,i as h,l as nt}from"./stacks-chunk-LCNNL3CX.js";import{a as w}from"./stacks-chunk-DQGJDYAS.js";function Na(a){return a==="status_pages"?"Which devices have this status page?":"Which devices show this page?"}var Sa="Ticks save at once, with Undo.";function Kn(a){let o=Na(a.kind);return c`<div class="md-list ap-dev-list" role="group" aria-label=${o} @click=${e=>e.stopPropagation()}>
    <span class="md-q">${o}</span>
    ${a.rows.length===0?c`<span class="md-none">No watch or phone has connected yet.</span>`:h}
    ${a.rows.map(e=>{let t=e.next===void 0;return c`<button type="button" class="md-row ${e.on?"on":""} ${t?"off":""}" role="checkbox"
        aria-checked=${e.on?"true":"false"} aria-disabled=${t?"true":"false"} data-owner=${e.ownerId}
        title=${e.title} style=${e.color===void 0?h:`--c:${e.color}`}
        @click=${()=>{e.next!==void 0&&a.onPick(e.ownerId,e.next)}}>
        <span class="md-box" aria-hidden="true">${e.on?c`<svg viewBox="0 0 16 16"><path d="M3.6 8.4l2.9 2.9 5.9-6.5"/></svg>`:h}</span>
        <i class="md-dot" aria-hidden="true"></i>
        <span class="md-name">${e.name}</span>
        ${e.busy?c`<small class="md-side">Saving…</small>`:c`${e.hidden?c`<small class="md-side">hidden</small>`:h}${e.skips===void 0?h:c`<small class="md-side warn" title=${e.skips.title}>${e.skips.text}</small>`}`}
      </button>`})}
    ${a.ask===void 0?h:zt(a.ask)}
    ${a.note===void 0?h:a.noteKind==="ok"?c`<span class="md-note ok" role="status">${a.note}</span>`:c`<span class="md-note" role="alert">${a.note}</span>`}
    <span class="md-foot">${Sa}</span>
  </div>`}var An=M`
  .ap-dev-list .md-side + .md-side { margin-left: 6px; }
  .ap-dev-list .md-side.warn { color: var(--wa-need); }
  .ap-dev-list .md-note.ok { color: var(--wa-muted); }
  .ap-dev-list .lt-ask { margin: 6px 4px 0; }
`;function Ia(a,o,e){return`${a} ${a===1?o:e}`}function _n(a,o){let e=new Set(a);return e.has(o)?e.delete(o):e.add(o),e}function Bn(a,o,e,t){let i=new Set(a),n=o.indexOf(t),s=e===void 0?-1:o.indexOf(e);if(n<0)return i;if(s<0)return i.add(t),i;for(let r=Math.min(s,n);r<=Math.max(s,n);r++)i.add(o[r]);return i}function Hn(a,o){return new Set([...a,...o])}function Wn(a,o){let e=new Set(o);return new Set([...a].filter(t=>!e.has(t)))}function Vn(a,o){let e=new Set(o);return new Set([...a].filter(t=>e.has(t)))}function S(a){return a.id.toUpperCase()}function he(a,o,e){let i={kind:a[0]?.kind??"pages",items:[],kept:[],devices:[]},n=new Set;for(let s of a){let r=o.filter(p=>s.owners.some(l=>b(l,p.ownerId))).map(p=>p.ownerId),d=r.filter(p=>e(p,s.kind));if(d.length>0){i.kept.push({name:s.name,dirty:d});continue}i.items.push({id:s.id,pageId:s.pageId,name:s.name,owners:[...s.owners]});for(let p of r)n.add(p)}return i.devices=o.map(s=>s.ownerId).filter(s=>n.has(s)),i}var J=(a,o)=>a.find(e=>b(e.ownerId,o))?.name??"a device";function Xe(a,o){let e=a.items.length,t=e===1?"it":"them",i=`Delete ${e} ${y(a.kind,e)}?`,n=a.devices.map(d=>J(o,d)),s=a.kind==="status_pages"?`with the tiles and menu slots that open ${t}`:`with the tiles, menu slots and complication taps that open ${t}`,r=[n.length===0?`${e===1?"It is":"They are"} on no device yet. ${Le}`:`${e===1?"It comes":"They come"} off ${j(n)}, ${s}. ${Le}`];for(let d of a.kept){let p=d.dirty.map(l=>J(o,l));r.push(`${d.name} stays: ${j(p)} ${p.length===1?"has":"have"} unsaved edits.`)}return{title:i,body:r.join(" ")}}async function zn(a,o,e,t){let i={kind:o.kind,gone:[],kept:o.kept.map(s=>({...s,dirty:[...s.dirty]})),failed:[],stuck:[],taps:[]},n=new Map;for(let[s,r]of o.items.entries()){t?.(`Deleting ${r.name} (${s+1} of ${o.items.length})\u2026`);let d=await a.delete(o.kind,r.id);if(!d.ok){i.failed.push({name:r.name,text:d.text});continue}i.gone.push(r.name);for(let p of d.reply.link_failures??[]){let l=p.name??J(e,p.owner);i.stuck.includes(l)||i.stuck.push(l)}for(let p of r.owners)n.set(p,[...n.get(p)??[],r.pageId])}if(o.kind==="pages")for(let[s,r]of n){t?.(`Clearing complication taps on ${J(e,s)}\u2026`);let d=!1;try{d=await a.clearTaps(s,r)}catch{d=!1}d||i.taps.push(J(e,s))}return i}function Je(a){let o=n=>`${n} ${y(a.kind,n)}`,e=[];a.gone.length>0&&e.push(`Deleted ${a.gone.length===1?a.gone[0]:o(a.gone.length)}.`);let t=e.length>0,i=!1;for(let n of a.kept)i=!0,e.push(`Kept ${n.name}: a device that has it has unsaved edits. Save or discard them first.`);for(let n of a.failed)i=!0,e.push(`Not deleted: ${n.name}. ${n.text}`);return a.stuck.length>0&&(i=!0,e.push(`Could not take ${a.gone.length===1?"it":"them"} off ${j(a.stuck)}.`)),a.taps.length>0&&(i=!0,e.push(`Could not clear the complication taps that opened ${a.gone.length===1?"it":"them"} on ${j(a.taps)}. Change those by hand.`)),!t&&!i?{kind:"ok",text:"Nothing was deleted."}:{kind:i?t?"warn":"err":"ok",text:e.join(" ")}}function Un(a,o){return Ia(o,y(a),y(a,2))}var jn="wrist_assistant/ready_page";async function qn(a){return a.connection.sendMessagePromise({type:`${jn}/choices`})}async function Gn(a,o){return(await a.connection.sendMessagePromise({type:`${jn}/build`,...o})).page}var Ta=["id","gridCol","gridRow","colSpan","rowSpan","customLabel","tileControl"];function Yn(a,o){let e=(Array.isArray(a.items)?a.items:[]).map(t=>{let i=ct(t);if(!Object.hasOwn(o.states,i)||vt(i)===void 0)return t;let n={...xt(yt(o,i),a)};for(let s of Ta)Object.hasOwn(t,s)&&(n[s]=t[s]);return Object.fromEntries(Object.entries(n).sort(([s],[r])=>s<r?-1:s>r?1:0))});return{...a,items:e}}function Jn(a,o){if(o===a.start)return a;let{ticksBeforePaste:e,ticksHint:t,...i}=a,n=o==="map"&&i.forKind!==void 0?{...i,forKind:"iphone"}:i;return o==="shared"?{...n,start:o,owners:[],ticksBeforePaste:{owners:a.owners,...t===void 0?{}:{hint:t}}}:a.start==="shared"&&e!==void 0&&a.owners.length===0?{...n,start:o,owners:e.owners,...e.hint===void 0?{}:{ticksHint:e.hint}}:{...n,start:o,...t===void 0?{}:{ticksHint:t}}}function Qn(a,o){let{note:e,...t}=a;return{...t,forKind:o,...a.start==="map"&&o!=="iphone"?{start:"empty"}:{}}}var Da="dialog.lib-new-page",La=new Set(["light","switch","input_boolean","fan","cover","lock","climate","media_player","scene","script"]);function ue(a){let o=new Set;for(let e of Object.keys(a?.states??{})){if(!Zn(a,e))continue;let t=Pe(a,e);t!==void 0&&o.add(t)}return Object.entries(a?.areas??{}).filter(([e])=>o.has(e)).map(([e,t])=>({id:e,name:typeof t?.name=="string"&&t.name.trim()!==""?t.name.trim():e})).sort((e,t)=>e.name.localeCompare(t.name))}function Zn(a,o){let e=a?.entities?.[o];return e?.hidden!==!0&&(e?.entity_category??null)===null}function B(a,o){let e={controls:[],more:[]};if(o===void 0)return e;for(let[i,n]of Object.entries(a?.states??{})){if(!Zn(a,i)||Pe(a,i)!==o)continue;let s=n?.attributes?.friendly_name,r=typeof s=="string"&&s.trim()!==""?s.trim():i,d=i.slice(0,i.indexOf("."));(La.has(d)?e.controls:e.more).push({entityId:i,name:r})}let t=(i,n)=>i.name.localeCompare(n.name)||i.entityId.localeCompare(n.entityId);return e.controls.sort(t),e.more.sort(t),e}function Q(a,o){let e=[...o.controls,...o.more].map(t=>t.entityId);return a.picked===void 0?o.controls.map(t=>t.entityId):e.filter(t=>a.picked.includes(t))}function ea(a,o,e,t){let i=Q(a,o),n=t?[...i.filter(d=>d!==e),e]:i.filter(d=>d!==e),{note:s,...r}=a;return{...r,picked:n}}var ta=12;function Z(a){let o=a.speakers??[],e=o.map(n=>n.entity_id),t=o.filter(n=>n.on===!0).map(n=>n.entity_id),i=t.length===0?e:t;return(a.pickedSpeakers===void 0?i:e.filter(n=>a.pickedSpeakers.includes(n))).slice(0,ta)}function ia(a,o,e){let t=Z(a),{note:i,...n}=a;return{...n,pickedSpeakers:e?[...t.filter(s=>s!==o),o]:t.filter(s=>s!==o)}}var na="wa-new-page-devices",Ze;function aa(a){try{let o=(a??globalThis.localStorage)?.getItem(na),e=o?JSON.parse(o):void 0;if(Array.isArray(e))return e.filter(t=>typeof t=="string")}catch{}return Ze===void 0?void 0:[...Ze]}function sa(a,o){Ze=[...a];try{(o??globalThis.localStorage)?.setItem(na,JSON.stringify(a))}catch{}}function et(a,o,e){let t=a.filter(i=>e?.(i.ownerId)!==!0);return o===void 0?t.map(i=>i.ownerId):t.filter(i=>o.some(n=>b(n,i.ownerId))).map(i=>i.ownerId)}var ra="Ticked like your last new page.",oa="Ticked for the watch you just paired.";function da(a,o,e){return["watch","iphone"].flatMap(t=>{let i=a.filter(n=>n.kind===t);return et(i,o?.some(n=>i.some(s=>b(n,s.ownerId)))===!0?o:void 0,e)})}function tt(a,o,e,t){return{name:a,busy:!1,owners:o,start:"empty",...e===void 0?{}:{ticksHint:e},...t===void 0?{}:{forKind:t}}}function pa(a,o,e,t){let i=t?o.filter(n=>b(n.ownerId,e)||a.owners.some(s=>b(s,n.ownerId))).map(n=>n.ownerId):a.owners.filter(n=>!b(n,e));return{...a,owners:i}}function ge(a,o){return a.fromPage===void 0?void 0:o.pages.find(e=>b(e.id,a.fromPage))}function H(a,o,e){if(a.start==="map")return["iphone"];if(a.forKind!==void 0)return a.forKind==="both"?["iphone","watch"]:[a.forKind];let t=n=>["watch","iphone"].filter(s=>n.some(r=>r.kind===s)),i=t(e.filter(n=>a.owners.some(s=>b(s,n.ownerId))));if(i.length>0)return i;if(a.start==="page"){let n=ge(a,o)?.deviceKind;if(n!==void 0)return[n]}if(a.start==="shared"){let n=D(a.shared??"");if(n.ok&&n.share.deviceKind!==void 0)return[n.share.deviceKind]}return[t(e)[0]??"watch"]}function ca(a,o,e){if(a.start!=="page")return!1;let t=ge(a,o)?.deviceKind;return t!==void 0&&t!==e}function W(a,o){if(a.name.trim()==="")return"Type a name to start.";if(a.start==="room"){if(a.areaId===void 0)return"Pick a room.";if(Q(a,B(o.hass,a.areaId)).length===0)return"Tick something in the room."}if(a.start==="music"){if(a.speakers===void 0)return"Looking for your speakers\u2026";if(a.speakers.length===0)return"Home Assistant has no speaker yet.";if(Z(a).length===0)return"Tick at least one speaker."}if(a.start==="page"&&(a.fromPage===void 0||ge(a,o)===void 0))return"Pick a page to start from.";if(a.start==="map"&&o.mapFloorId===void 0)return o.mapRefusal??"No rooms on the map yet. Draw them on the Home map tab, or scan them with HouseLit on an iPhone Pro or iPad Pro.";if(a.start==="shared"){let e=D(a.shared??"");if(!e.ok)return e.error}}function la(a,o,e,t){if(W(a,o)!==void 0)return;let i={page_id:e.toUpperCase(),name:a.name.trim(),device_kind:t};if(a.start==="room")return{...i,kind:"room",area_id:a.areaId,entity_ids:Q(a,B(o.hass,a.areaId))};if(a.start==="music")return{...i,kind:"music",entity_ids:Z(a)}}function ha(a,o,e,t,i){if(W(a,o)!==void 0)return;let n=a.name.trim(),s=e.toUpperCase();if(a.start==="map")return{schemaVersion:1,pages:[re(s,n,o.mapFloorId)]};if(a.start==="shared"){let d=D(a.shared??"");return d.ok?{schemaVersion:1,pages:[$e(Ni(d.share,a.sharedPicks??{},t),s,n)]}:void 0}if(a.start==="page"){let d=ge(a,o);return{schemaVersion:1,pages:[$e(ut(d.item,t),s,n)]}}if(a.start==="room"||a.start==="music"){if(i===void 0)return;let d={states:o.hass?.states??{},...o.hass?.entities===void 0?{}:{entities:o.hass.entities}};return{schemaVersion:1,pages:[Yn(i,d)]}}let r={schemaVersion:1,pages:[U(s,n)]};return a.start==="auto"?Jt(r,s):r}function Fa(a,o,e){let t=W(a,o);if(t!==void 0)return t;let i=a.name.trim(),n=H(a,o,e),s=e.filter(d=>n.includes(d.kind)&&a.owners.some(p=>b(p,d.ownerId))),r=s.length===0?"on no device yet. Tick a device any time.":s.length===1?`on ${s[0].name}.`:`on ${s.length} devices.`;if(a.start==="room"){let d=Q(a,B(o.hass,a.areaId)).length;return`${i}, ${d} ${d===1?"thing":"things"}, ${r}`}if(a.start==="music"){let d=Z(a).length;return`${i}, ${d} ${d===1?"speaker":"speakers"}, ${r}`}if(a.start==="shared"){let d=D(a.shared??""),p=d.ok?Be(d.share,o.hass?.states??{}).tiles:0;return`${i}, ${p} ${p===1?"tile":"tiles"}, ${r}`}return a.start==="map"?`${i}, a map page ${r}`:n.length>1?`${i}, a page for the watch and one for the ${L("iphone",e)}, ${r}`:`${i}, ${a.start==="auto"?"an auto page":"a page"} ${r}`}var Ca={empty:"Empty",room:"Room",music:"Music",page:"From a page",auto:Oe.kind,map:"Home map",shared:"Paste a page"};function Xn(a,o){switch(a){case"empty":return"Add tiles yourself.";case"room":return"Everything in one room, already in place.";case"music":return"What plays, your speakers and search.";case"page":return"A copy of a page's tiles, to change on its own.";case"auto":return Oe.note;case"map":return o??"On the iPhone the whole page is your home's live map. The watch shows it as one tile.";case"shared":return"A page someone shared with you."}}function Ra(a){return a==="room"?"home":a==="music"?"music":a==="page"?"duplicate":a==="auto"?"states":a==="map"?"place":a==="shared"?"paste":"grid"}function ua(a,o,e,t,i){return c`<label class="np-check" title=${i??h}>
    <input type="checkbox" .checked=${K(a)} ?disabled=${e} @change=${n=>t(n.target.checked)} />
    <span>${o}</span>
  </label>`}function Qe(a,o,e){return c`<div class="new-step-head">
    <span class="new-step-num" aria-hidden="true">${a}</span>
    <span class="new-step-title">${o}</span>
    <span class="new-step-hint">${e}</span>
  </div>`}function Ea(a){return a?c`<span class="pick-tick" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg></span>`:c`<span class="pick-tick off" aria-hidden="true"></span>`}function Oa(a,o,e){let t=L("iphone",o.devices),i=[["iphone",t.startsWith("i")?t:"Phone"],["watch","Watch"],["both","Both"]];return c`<div class="np-for">
      <div class="np-seg" role="radiogroup" aria-label="What the page is for">${i.map(([n,s])=>c`<button type="button" role="radio"
        class=${a.forKind===n?"on":""} aria-checked=${a.forKind===n?"true":"false"} data-for=${n} ?disabled=${a.busy}
        @click=${()=>e.onFor(n)}>${s}</button>`)}</div>
      ${a.forKind==="both"?c`<p class="np-none">Both makes two pages, one for each. You can change them apart.</p>`:h}
    </div>`}function Ma(a,o,e,t,i,n){return c`<button type="button" class="np-chip ${a?"on":""}" aria-pressed=${a?"true":"false"} data-owner=${o.ownerId}
    title=${n??h} style=${e===void 0?h:`--c:${e}`} ?disabled=${t} @click=${()=>i(!a)}>
    <i class="np-dot" aria-hidden="true"></i><span class="np-chip-n">${o.name}</span>
  </button>`}function Ka(a,o,e){let t=a.forKind===void 0?void 0:H(a,o,o.devices),i=(n,s)=>{let r=t?.includes(n)===!1?[]:o.devices.filter(d=>d.kind===n);return r.length===0?h:c`<div class="np-group" role="group" aria-label=${s}>
      <span class="np-kind">${P(n==="iphone"?"phone":"watch")}<span>${s}</span></span>
      <div class="np-chips">${r.map(d=>{let p=o.locked?.(d.ownerId);return Ma(a.owners.some(l=>b(l,d.ownerId)),d,o.colorOf?.(d.ownerId),a.busy||p!==void 0,l=>e.onDevice(d.ownerId,l),p)})}</div>
    </div>`};return c`<div class="np-devices">${i("watch","Watches")}${i("iphone",z("iPhones","Phones"))}</div>`}function Aa(a,o,e){let t=ue(o.hass);if(t.length===0)return c`<p class="np-none">No room in Home Assistant has anything in it yet. Give your devices an area there first.</p>`;let i=B(o.hass,a.areaId),n=new Set(Q(a,i)),s=r=>r.map(d=>ua(n.has(d.entityId),d.name,a.busy,p=>e.onEntity(d.entityId,p),d.entityId));return c`<label class="np-area"><span>Room</span>
      <select ?disabled=${a.busy} @change=${r=>e.onArea(r.target.value)}>
        <option value="" ?selected=${a.areaId===void 0} disabled>Pick a room</option>
        ${t.map(r=>c`<option value=${r.id} ?selected=${r.id===a.areaId}>${r.name}</option>`)}
      </select></label>
    ${a.areaId===void 0?h:c`<div class="np-room">
      ${i.controls.length===0?c`<p class="np-none">Nothing to tap in this room.</p>`:s(i.controls)}
      ${i.more.length===0?h:c`<p class="np-more">More in this room</p>${s(i.more)}`}
    </div>`}`}function _a(a,o){if(a.speakers===void 0)return c`<p class="np-none" role="status">Looking for your speakers…</p>`;if(a.speakers.length===0)return c`<p class="np-none">Home Assistant has no speaker yet. Add one there first.</p>`;let e=new Set(Z(a)),t=e.size>=ta;return c`<div class="np-room">
    ${a.speakers.map(i=>ua(e.has(i.entity_id),i.name,a.busy||t&&!e.has(i.entity_id),n=>o.onSpeaker(i.entity_id,n),i.entity_id))}
  </div>`}function Ba(a,o){return a.deviceKind===void 0||!A(o)?a.name:`${a.name} (${L(a.deviceKind,o)})`}function Ha(a,o,e){return o.pages.length===0?c`<p class="np-none">Your home has no page to start from yet.</p>`:c`<label class="np-area"><span>Page</span>
    <select ?disabled=${a.busy} @change=${t=>e.onFromPage(t.target.value)}>
      <option value="" ?selected=${a.fromPage===void 0} disabled>Pick a page</option>
      ${o.pages.map(t=>c`<option value=${t.id} ?selected=${a.fromPage!==void 0&&b(a.fromPage,t.id)}>${Ba(t,o.devices)}</option>`)}
    </select></label>`}function Wa(a,o,e,t){let i=a.name===""?a.entityId:`${a.name} (${a.entityId})`;return c`<label class="np-miss" title=${a.entityId}>
    <span class="np-miss-n">${i}</span>
    <select ?disabled=${e.busy} aria-label=${`Use for ${i}`} @change=${n=>t.onSharedPick(a.entityId,n.target.value)}>
      <option value="" ?selected=${o===""}>Leave it (shows as missing)</option>
      ${a.choices.map(n=>c`<option value=${n.entityId} ?selected=${n.entityId===o}>${n.name}</option>`)}
    </select>
  </label>`}function Va(a,o){let e=D(a.shared??"");return e.ok?H(a,o,o.devices).flatMap(t=>mi(Pi(e.share,t).leftOut,t,o.devices)):[]}function za(a,o,e){let t=a.shared??"",i=t.trim()===""?void 0:D(t),n=o.hass?.states??{},s=i?.ok===!0?oe(i.share,n):[],r=d=>{let p=d.target,l=p.files?.[0];p.value="",l!==void 0&&l.text().then(u=>e.onShared(u))};return c`<textarea class="np-paste" spellcheck="false" placeholder="Paste the shared page here" aria-label="Shared page text"
      .value=${K(t)} ?disabled=${a.busy} @input=${d=>e.onShared(d.target.value)}></textarea>
    <div class="np-paste-row">
      <label class="lib-new-btn np-file">Open a file…<input type="file" accept=".json,application/json,text/plain" hidden ?disabled=${a.busy} @change=${r} /></label>
      ${i===void 0?c`<span class="np-none">In Pages, a page's ··· has Share page.</span>`:i.ok?c`<span class="np-none">${[$i(Be(i.share,n)),...Va(a,o)].join(" ")}</span>`:c`<span class="np-none np-bad">${i.error}</span>`}
    </div>
    ${s.length===0?h:c`<div class="np-room np-misses">
      ${s.map(d=>Wa(d,a.sharedPicks?.[d.entityId]??"",a,e))}
    </div>`}`}function ga(a,o,e){let t=W(a,o),i=["empty","room","music","page","shared","auto","map"],n=o.devices.length>0,s=H(a,o,o.devices).length>1?"Make both pages":"Make the page";return c`<dialog class="new-dialog lib-new lib-new-page" aria-label="New page" @close=${()=>e.onClose()}
    @cancel=${r=>{r.preventDefault(),a.busy||e.onClose()}}>
    <form class="lib-new-form" @submit=${r=>{r.preventDefault(),t===void 0&&!a.busy&&e.onMake()}}>
      <div class="new-head">
        <h2>New page</h2>
        <span class="new-head-note">${n?"Name it, tick its devices, pick a start.":"Name it, pick a start."}</span>
        <span class="spacer"></span>
        <button type="button" class="icon lib-new-x" title="Cancel" aria-label="Cancel" ?disabled=${a.busy} @click=${()=>e.onClose()}>${P("close")}</button>
      </div>
      <div class="new-body">
        <section class="new-step step-name">
          ${Qe(1,"Name it","The name the page's card and the device show.")}
          <input type="text" class="new-name" .value=${K(a.name)} maxlength="80" autofocus aria-label="New page name"
            ?disabled=${a.busy} @input=${r=>e.onName(r.target.value)} />
        </section>
        ${n?c`<section class="new-step np-step-devices">
          ${Qe(2,a.forKind===void 0?"Which devices":"What it is for",a.ticksHint??"The devices that show it. Change it any time.")}
          ${a.forKind===void 0?h:Oa(a,o,e)}
          ${Ka(a,o,e)}
          ${o.waitOuts??h}
        </section>`:h}
        <section class="new-step step-shapes">
          ${Qe(n?3:2,"How it starts","Empty, or filled for you: a room, music or another page.")}
          <div class="np-starts" role="radiogroup" aria-label="How it starts">
            ${i.map(r=>{let d=a.start===r,p=r==="map"&&o.mapFloorId===void 0;return c`<button type="button" class="shape-card np-start ${d?"on":""}" role="radio" aria-checked=${d?"true":"false"}
                data-start=${r} ?disabled=${a.busy||p} title=${Xn(r,o.mapRefusal)} @click=${()=>e.onStart(r)}>
                ${r==="map"?Vt("ALPHA"):h}
                <span class="shape-arts">${P(Ra(r))}</span>
                <span class="shape-card-name">${Ca[r]}</span>
                <span class="shape-card-note np-start-n">${Xn(r,r==="map"?o.mapRefusal:void 0)}</span>
                ${Ea(d)}
              </button>`})}
          </div>
          ${a.start==="room"?Aa(a,o,e):a.start==="music"?_a(a,e):a.start==="page"?Ha(a,o,e):a.start==="shared"?za(a,o,e):h}
        </section>
        ${a.note===void 0?h:c`<p class="lt-line ${a.note.kind}" role="status">${a.note.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count">${Fa(a,o,o.devices)}</span>
        <button type="button" class="lib-new-btn" ?disabled=${a.busy} @click=${()=>e.onClose()}>Cancel</button>
        <button type="submit" class="lib-new-btn primary" ?disabled=${t!==void 0||a.busy} title=${t??s}>${a.busy?"Making\u2026":s}</button>
      </div>
    </form>
  </dialog>`}function me(a){let o=a?.querySelector?.(Da);o&&(!o.open&&typeof o.showModal=="function"&&o.showModal(),o.querySelector("input.new-name")?.select())}var ma=M`
  /* Wider than New menu, so the starts sit in one row. */
  dialog.lib-new.lib-new-page { width: min(800px, calc(100vw - 32px)); }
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
  .np-check { display: flex; align-items: center; gap: 8px; font-size: 13px; padding: 2px 0 2px 2px; cursor: pointer; }
  .np-check input { margin: 0; accent-color: var(--wa-accent); }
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
  .np-room { display: flex; flex-direction: column; gap: 1px; max-height: 240px; overflow-y: auto; padding-right: 4px; }
  .np-more { margin: 8px 0 2px; font-size: 11.5px; font-weight: 600; color: var(--wa-muted); }
  .np-none { margin: 0; font-size: 12.5px; line-height: 1.4; color: var(--wa-muted); }
  .np-bad { color: var(--wa-danger, #d33); }
  .np-paste {
    width: 100%; box-sizing: border-box; min-height: 96px; max-height: 200px; resize: vertical; padding: 8px; border-radius: 9px;
    border: 1px solid var(--wa-line-strong); font: 11.5px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--wa-ink);
    background: var(--wa-input, var(--wa-field));
  }
  .np-paste-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .np-file { cursor: pointer; display: inline-flex; align-items: center; }
  .np-misses { gap: 6px; }
  .np-miss { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: center; gap: 8px; font-size: 12.5px; }
  .np-miss-n { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .np-miss select {
    min-width: 0; height: 28px; padding: 0 6px; border-radius: 9px; border: 1px solid var(--wa-line-strong);
    font: inherit; font-size: 12.5px; color: var(--wa-ink); background: var(--wa-input, var(--wa-field));
  }
`;var fe=200,we=232,Ua=190,ja=122,qa=126,fa=206,wa=6,O=bt.screen;function ka(a,o,e,t=O){if(pt(a))return{top:0,height:t.height};let i=Qt(Zt(a,o),t),n=[...i.tiles,...ii(a,t,{states:o})];if(n.length===0)return{top:0,height:t.height};let r=ei(a,1,i.topInset,e)!==h?0:Math.max(0,i.topInset+Math.min(...n.map(p=>p.y))-wa),d=i.topInset+Math.max(...n.map(p=>p.y+p.height))+wa;return{top:r,height:Math.max(1,d-r)}}var Ga=2e3,ke=44,ba=28,xa={pages:"wrist-assistant-panel.all-pages.v2",status_pages:"wrist-assistant-panel.all-status-pages.v2"},ve="wrist-assistant-panel.all-pages.device-kind",va="wrist-assistant-panel.split-pages-seen",ye=new Map;function $a(a){try{return window.localStorage.getItem(a)??ye.get(a)}catch{return ye.get(a)}}function be(a,o){ye.set(a,o);try{window.localStorage.setItem(a,o)}catch{}}function Ya(){let a=$a(ve);return a==="watch"||a==="iphone"?a:void 0}function Sr(){ye.clear()}function ee(a){return["watch","iphone"].filter(o=>a.some(e=>e.kind===o))}var it=new Map;function Pa(a){let o=it.get(a);if(o!==void 0)return o;let e={view:"cards"};try{let t=window.localStorage.getItem(xa[a]);(t?JSON.parse(t):{}).view==="board"&&(e.view="board")}catch{}return it.set(a,e),e}function Xa(a,o){let e={...Pa(a),...o};it.set(a,e);try{window.localStorage.setItem(xa[a],JSON.stringify(e))}catch{}}var V=(a,o="pages")=>(o==="status_pages"?hn(a)?.dirty:rn(a)?.dirty)??!1,ya=(a,o)=>`${a}|${o.toUpperCase()}`,f=class extends nt{constructor(){super(...arguments);this.kind="pages";this.owners=[];this.ownersReady=!1;this.phones=!1;this.iconsTick=0;this.embedded=!1;this.searchText="";this.search="";this.moreOpen=!1;this.copyKind=new wi(this,()=>{let e=this.lib.library,t=e===void 0?new Set:this.waiting(e);return{store:this.lib.store,library:e,devices:this.devices,admin:this.mayMake,colorOf:this.colorOf,locked:i=>t.has(i),nameOf:i=>lt(i,this.hassNow?.states,e?.pages.map(n=>n.item)),picture:(i,n,s)=>this.pagePicture(i,n,s,Math.round(s*1.42)),onOpen:i=>this.openMade(i)}});this.selecting=!1;this.selected=new Set;this.asking=!1;this.tickNotes=new Map;this.picksBusy=!1;this.hiddenAsked=new Map;this.freeFacts=new Map;this.saved=!1;this.hassDrawnAt=0;this.kindSeq=0;this.freeAsked=new Set;this.lib=new _t(this,()=>this.hassNow,()=>this.devices.map(e=>e.ownerId));this.photoTick=0;this.photos=new on(()=>this.hassNow,()=>{this.photoTick+=1,this.requestUpdate()});this.photoUrl=e=>this.photos.url(e);this.photoSize=e=>this.photos.size(e);this.photoGlow=e=>this.photos.glow(e);this.photoOn=e=>this.photos.onUrl(e);this.photoOnMask=e=>this.photos.onMask(e);this.texts=new dn(()=>this.hassNow,()=>this.requestUpdate());this.onWindowPointerDown=e=>{if(this.devicesOpen===void 0&&!this.moreOpen&&this.cardMenu===void 0)return;let t=e.composedPath(),i=n=>t.some(s=>s instanceof HTMLElement&&s.classList.contains(n));this.devicesOpen!==void 0&&!i("ap-on-w")&&(this.devicesOpen=void 0),this.moreOpen&&!i("ap-more-w")&&(this.moreOpen=!1),this.cardMenu!==void 0&&!i("ap-menu-w")&&(this.cardMenu=void 0)};this.roomy=new wn(this);this.colorsFor=qt();this.colorOf=e=>jt(this.colorsFor(this.owners),e);this.onKeyDown=e=>{e.key==="Escape"&&(this.devicesOpen!==void 0?(e.preventDefault(),this.devicesOpen=void 0):this.cardMenu!==void 0?(e.preventDefault(),this.cardMenu=void 0):this.moreOpen?(e.preventDefault(),this.moreOpen=!1):this.itemAsk!==void 0?(e.preventDefault(),this.itemAsk=void 0):this.asking&&this.bulkBusy===void 0?(e.preventDefault(),this.asking=!1):this.selecting&&this.bulkBusy===void 0&&(e.preventDefault(),this.endSelect()))}}get hass(){return this.hassNow}set hass(e){let t=this.hassNow===void 0;this.hassNow=e;let i=Date.now();(t||i-this.hassDrawnAt>=Ga)&&(this.hassDrawnAt=i,this.requestUpdate())}connectedCallback(){super.connectedCallback(),window.addEventListener("keydown",this.onKeyDown),window.addEventListener("pointerdown",this.onWindowPointerDown,!0)}disconnectedCallback(){super.disconnectedCallback(),window.removeEventListener("keydown",this.onKeyDown),window.removeEventListener("pointerdown",this.onWindowPointerDown,!0),clearTimeout(this.savedTimer)}willUpdate(e){if(e.has("kind")&&e.get("kind")!==void 0&&this.kindChanged(),e.has("focusOwner")){let t=this.filterDevice();t!==void 0&&this.kind==="pages"&&be(ve,t.kind),this.view==="board"&&this.focusOwner!==void 0?this.endSelect(!0):this.pruneSelected()}if(this.embedded&&e.has("searchText")&&(this.search=this.searchText),this.kind==="pages")for(let t of this.devices)this.freeAsked.has(t.ownerId)||this.readFree(t.ownerId);this.openNewPageAsked()}openNewPageAsked(){if(this.embedded||this.kind!=="pages"&&this.kind!=="status_pages")return;let e=Rn(this.kind);if(e===void 0)return;let t=this.lib.readState;if(t==="failed"||t==="unsupported"){Ye();return}let i=this.lib.library,n=this.devices.find(s=>b(s.ownerId,e));if(!(i===void 0||n===void 0)){if(Ye(),this.kind==="status_pages"||!this.mayMake||this.waiting(i).has(n.ownerId)){this.newPage(n);return}this.pageForm=this.formFor(n,oa),this.updateComplete.then(()=>me(this.renderRoot))}}kindChanged(){this.kindSeq++,this.search="",this.endSelect(!0),this.newForm=void 0,this.pageForm=void 0,this.copyForm=void 0,this.moreOpen=!1,this.cardMenu=void 0,this.copyKind.close(),this.devicesOpen=void 0,this.picksNote=void 0,this.tickNotes=new Map,this.untickAsk=void 0}get filter(){return _i(this.focusOwner,this.devices)}filterDevice(){let e=this.filter;return e===_?void 0:this.devices.find(t=>t.ownerId===e)}get view(){return this.embedded||Cn(this.kind,this.filterDevice()?.ownerId)?"board":gn(this.kind,Pa(this.kind).view)}shownKind(e){if(!(this.kind!=="pages"||this.embedded||e===void 0))return Hi(e,this.devices,Ya(),this.filterDevice())}listDevices(e){let t=this.shownKind(e);return t===void 0?this.devices:this.devices.filter(i=>i.kind===t)}pickKind(e){be(ve,e),Ge(this.kind,!1),le(this.kind,void 0),this.devicesOpen=void 0,this.cardMenu=void 0,this.picksNote=void 0,this.focusOwner!==void 0&&this.onFocus?.(void 0),this.pruneSelected(),this.requestUpdate()}get devices(){return $t(this.owners,this.phones)}waiting(e){let t=new Map;for(let i of this.devices)t.set(i.ownerId,{held:Et(e,i.ownerId,this.kind),free:!1});return Tt(this.owners,t)}setFocus(e){e!==void 0&&this.endSelect(!0),this.picksNote=void 0,le(this.kind,e),this.onFocus?.(e)}setView(e){mn(this.kind,e),Xa(this.kind,{view:e}),e==="cards"&&le(this.kind,void 0),this.requestUpdate()}pickTab(e){Ge(this.kind,e===F),this.onFocus?.(e===_||e===F?void 0:e),this.pruneSelected(),this.requestUpdate()}currentTab(){return this.filterDevice()?.ownerId??(ce(this.kind)?F:_)}renderTabs(e,t){let i=this.currentTab(),n=this.shownKind(e),s=Y(e,this.kind,"",n),r=Fn({devices:t,current:i,total:s.length,countOf:l=>q(e,l,this.kind),shelved:s.filter(l=>l.owners.length===0).length}),d=(l,u,g,m="")=>{let k=l===i,N=l===_||l===F?void 0:this.colorOf(l);return c`<button type="button" role="tab" class="ap-chip ${m} ${k?"on":""}" id=${`pk-tab-${l}`} data-tab=${l}
        aria-selected=${k?"true":"false"} aria-controls="pk-tabpanel" style=${N===void 0?h:`--dc:${N}`}
        @click=${()=>this.pickTab(l)}>${N===void 0?h:c`<i class="ap-chip-dot" aria-hidden="true"></i>`}<span class="ap-chip-name">${u}</span>${g===void 0?h:c`<b class="ap-chip-n">${g}</b>`}</button>`},p=r.find(l=>l.key===F);return c`<div class="ap-tabs" role="tablist" aria-label="Devices">
      <div class="ap-chips">${r.filter(l=>l.key!==F).map(l=>l.key===_&&n!==void 0?d(l.key,Vi(n,this.devices),void 0):d(l.key,l.label,l.count))}</div>
      ${p===void 0?h:d(F,`${p.count} not on a device`,void 0,"amber")}
    </div>`}renderKindSwitch(e){let t=this.shownKind(e),i=Bi(e,this.devices);return t===void 0||i.length<2?h:c`<div class="ap-kinds" role="group" aria-label="Pages for">${i.map(n=>c`<button type="button"
      class="ap-kind-opt ${n===t?"on":""}" data-page-kind=${n} aria-pressed=${n===t?"true":"false"}
      @click=${()=>this.pickKind(n)}>${P(n==="watch"?"watch":"phone")}<span>${Wi(n,this.devices)}</span><small>${e.pages.filter(s=>Ct(s,n)).length}</small></button>`)}</div>`}renderSplitNote(e){return this.kind!=="pages"||!zi(e)||$a(va)!==void 0?h:c`<div class="ap-split" role="status"><span>${Ui(this.devices)}</span>
      <button type="button" class="ap-split-x" title="Close" aria-label="Close"
        @click=${()=>{be(va,"1"),this.requestUpdate()}}>${P("close")}</button></div>`}flashSaved(){clearTimeout(this.savedTimer),this.saved=!0,this.savedTimer=setTimeout(()=>{this.saved=!1},fn)}setSearch(e){this.search=e,this.pruneSelected()}async newPage(e){let t=this.hassNow,i=this.lib.store;if(t===void 0||i===void 0||this.picksBusy)return;this.newForm=void 0;let n=this.kind;if(V(e.ownerId,n)){this.picksNote={kind:"warn",text:ae(n,e.name)};return}let s=Wt(this.owners,this.lib.library,e.ownerId,n);if(!s.go){this.picksNote=s.note===void 0?void 0:{kind:"warn",text:`Not made on ${e.name}. ${s.note}`};return}let r=te(),d=this.nextCardName(),p=n==="status_pages"?Se(d,r):U(r,d);this.picksBusy=!0,this.picksNote=void 0;let l=!1;try{let g=await Fe(Me(t),e.ownerId,n,{add:p});l=g.ok&&g.changed,g.ok||(this.picksNote={kind:"err",text:`Not made on ${e.name}. ${g.message}`})}catch(g){this.picksNote={kind:"err",text:ie(g).message}}await i.refresh(),this.picksBusy=!1;let u=i.library;l&&this.onOpenLibrary?.(n,(n==="pages"&&u!==void 0?Ft(u,e.kind,r)?.id:void 0)??r,e.ownerId)}get mayMake(){return this.hassNow?.user?.is_admin===!0}toggleNew(){if(!(this.newForm?.busy||this.pageForm?.busy)){if(this.newForm!==void 0||this.pageForm!==void 0){this.newForm=void 0,this.pageForm=void 0;return}if(this.kind==="pages"){let e=this.lib.library,t=e===void 0?new Set:this.waiting(e),i=aa(),n=d=>t.has(d),s=A(this.devices),r=s?da(this.devices,i,n):et(this.devices,i,n);this.pageForm=tt(this.nextCardName(),r,i===void 0?void 0:ra,s?this.shownKind(e)??"iphone":void 0),this.updateComplete.then(()=>me(this.renderRoot));return}this.newForm={name:this.nextCardName(),busy:!1,preview:ee(this.devices)[0]},this.updateComplete.then(()=>cn(this.renderRoot))}}formFor(e,t){return tt(this.nextCardName(),[e.ownerId],t,A(this.devices)?e.kind:void 0)}newPageHere(e){let t=this.lib.library;if(this.kind!=="pages"||!this.mayMake||t===void 0||this.waiting(t).has(e.ownerId)){this.newPage(e);return}this.pageForm===void 0&&(this.pageForm=this.formFor(e),this.updateComplete.then(()=>me(this.renderRoot)))}pageSheetContext(){let e=this.lib.library,t=this.homeMapDoc(),i=Ce(t),n=Re(t),s=e===void 0?[]:R(e,"pages");return{...this.hassNow===void 0?{}:{hass:this.hassNow},pages:s,...i===void 0?{}:{mapFloorId:i},...n===void 0?{}:{mapRefusal:n}}}async makePage(){let e=this.pageForm,t=this.lib.store;if(e===void 0||e.busy||t===void 0)return;let i=this.pageSheetContext(),n=W(e,i);if(n!==void 0){this.pageForm={...e,note:{kind:"warn",text:e.name.trim()===""?`Give the ${y(this.kind)} a name.`:n}};return}let s=H(e,i,this.devices),r=k=>e.owners.filter(N=>this.devices.some(v=>v.kind===k&&b(N,v.ownerId)));if(!Bt(this.owners,this.lib.library,s.flatMap(r),"pages"))return;let{note:d,...p}=e;this.pageForm={...p,busy:!0};let l=[],u=e.owners;for(let k of s){let N=r(k),v=await this.makePageFor(t,e,i,k,N);if("text"in v){let x=C=>L(C,this.devices),T=l.length===0?`Not made. ${v.text}`:`The ${x(l[0].kind)}'s page is made. The ${x(k)}'s is not: ${v.text}`;this.pageForm={...e,owners:u,busy:!1,note:{kind:"err",text:T},...l.length>0&&e.forKind!==void 0?{forKind:k}:{}};return}l.push({kind:k,id:v.id}),u=u.filter(x=>!N.includes(x))}e.start!=="shared"&&sa(e.owners),this.pageForm=void 0;let[g,m]=l;g!==void 0&&(this.openMade(g.id,g.kind),m!==void 0&&At(`Your ${L(m.kind,this.devices)} page is ready too.`,{label:"Open it",run:()=>this.openMade(m.id,m.kind)}))}openMade(e,t){let i=t??(this.lib.library===void 0?void 0:Ie(this.lib.library,"pages",e)?.deviceKind);i!==void 0&&be(ve,i),this.onOpenLibrary?.("pages",e)}async makePageFor(e,t,i,n,s){if(ca(t,i,n)){let k=await e.copyToKind(t.fromPage,n,{name:t.name.trim(),ownerIds:s});return k.ok?{id:k.reply.id}:{text:k.text}}let r=te(),d=la(t,i,r,n),p;if(d!==void 0&&this.hassNow!==void 0)try{p=await Gn(this.hassNow,d)}catch(k){return{text:De(k)}}let l=ha(t,i,r,n,p);if(l===void 0)return{text:"Home Assistant is not connected."};let u=mt(l),g=p===void 0?gt(u):[];if(p===void 0&&g.length===0&&g.push(...ft(u)),g.length>0)return{text:`Something in the page is not right: ${g.join(" ")}`};let m=await e.createItem("pages",u,n);if(!m.ok)return{text:m.text};for(let k of s)await e.pick(k,"pages",m.reply.id,!0);return{id:m.reply.id}}openCopy(e,t=[]){e.kind==="pages"&&(this.copyForm=Di(e.id,e.name,We(e.owners,this.devices),t),this.updateComplete.then(()=>Ei(this.renderRoot)))}openShare(e){if(e.kind!=="pages")return;let t=e.item,i=this.hassNow?.states??{};this.shareForm={name:e.name,text:vi(t,i,e.deviceKind),fileName:yi(t),entities:bi(t,n=>Object.hasOwn(i,n)).length},this.updateComplete.then(()=>Ii(this.renderRoot))}pastedPage(e,t){let i=D(t);if(!i.ok)return{...e,shared:t};let n=this.hassNow?.states??{},s={...xi(oe(i.share,n)),...e.sharedPicks??{}},r=e.name.trim()===""||e.name===this.nextCardName()?dt(i.share.page):e.name,d=e.forKind!==void 0&&t!==e.shared?i.share.deviceKind:void 0;return{...e,shared:t,sharedPicks:s,name:r,...d===void 0?{}:{forKind:d}}}async startPage(e,t){let i=Jn(e,t);if(this.pageForm=t==="music"?this.namedAs(i,"Music"):i,t!=="music"||i.speakers!==void 0||this.hassNow===void 0)return;let n=[],s;try{n=(await qn(this.hassNow)).speakers}catch(r){s={kind:"err",text:De(r)}}this.pageForm!==void 0&&(this.pageForm={...this.pageForm,speakers:n,...s===void 0?{}:{note:s}})}namedAs(e,t){let i=e.name.trim();return i===""||i===this.nextCardName()||i==="Music"||ue(this.hassNow).some(s=>s.name===i)?{...e,name:t}:e}copyHolders(e){let t=this.lib.library,i=t===void 0?void 0:R(t,"pages").find(n=>b(n.id,e.itemId));return We(i?.owners??[],this.devices)}async makeCopy(){let e=this.copyForm,t=this.lib.store;if(e===void 0||e.busy||t===void 0)return;let i=this.copyHolders(e);this.copyForm={...e,busy:!0};let n=await Fi(t,e,i,this.devices);this.copyForm?.itemId===e.itemId&&(this.copyForm=n)}renderCopy(e){let t=this.copyHolders(e);return Ci(e,t,{onTick:(i,n)=>{this.copyForm!==void 0&&(this.copyForm=Li(this.copyForm,t,i,n))},onName:i=>{this.copyForm!==void 0&&(this.copyForm={...this.copyForm,copyName:i})},onMake:()=>{this.makeCopy()},onOpen:i=>{this.copyForm=void 0,this.onOpenLibrary?.("pages",i)},onClose:()=>{this.copyForm?.busy||(this.copyForm=void 0)}})}renderPageSheet(e,t){let i=this.lib.library,n=i===void 0?new Set:this.waiting(i),s=d=>{this.pageForm=d},r=this.pageSheetContext();return ga(e,{...r,devices:t,colorOf:this.colorOf,locked:d=>{if(!n.has(d))return;let p=t.find(l=>l.ownerId===d);return ne(p?.appVersion,p?.phoneMoves)},waitOuts:i===void 0?h:se(this.hassNow,this.owners,i,"pages")},{onName:d=>s({...e,name:d}),onFor:d=>s(Qn(e,d)),onDevice:(d,p)=>s(pa(e,t,d,p)),onStart:d=>{this.startPage(e,d)},onArea:d=>{let{picked:p,...l}=e,u=ue(r.hass).find(g=>g.id===d)?.name;s(u===void 0?{...l,areaId:d}:this.namedAs({...l,areaId:d},u))},onEntity:(d,p)=>s(ea(e,B(r.hass,e.areaId),d,p)),onSpeaker:(d,p)=>s(ia(e,d,p)),onFromPage:d=>s({...e,fromPage:d}),onShared:d=>s(this.pastedPage(e,d)),onSharedPick:(d,p)=>s({...e,sharedPicks:{...e.sharedPicks??{},[d]:p}}),onMake:()=>{this.makePage()},onClose:()=>{e.busy||(this.pageForm=void 0)}})}nextCardName(){let e=this.lib.library,t=e===void 0?[]:R(e,this.kind).map(i=>i.item);return this.kind==="status_pages"?Lt({schemaVersion:1,statusPages:t}):kt({schemaVersion:1,pages:t})}async makeCard(){let e=this.newForm,t=this.lib.store;if(e===void 0||e.busy||t===void 0)return;let i=e.name.trim();if(i===""){this.newForm={...e,note:{kind:"warn",text:`Give the ${y(this.kind)} a name.`}};return}let{note:n,...s}=e;this.newForm={...s,busy:!0};let r=te(),d=e.mapPage===!0?Ce(this.homeMapDoc()):void 0,p=this.kind==="status_pages"?{schemaVersion:1,statusPages:[Se(i,r)]}:{schemaVersion:1,pages:[d===void 0?U(r,i):re(r,i,d)]},l=e.preview??ee(this.devices)[0]??"watch",u=await t.createItem(this.kind,p,this.kind==="pages"?l:void 0);if(!u.ok){this.newForm={...e,busy:!1,note:{kind:"err",text:`Not made. ${u.text}`}};return}this.newForm=void 0,Tn(l),this.onOpenLibrary?.(this.kind,u.reply.id)}open(e){this.onOpenLibrary?.(e.kind,e.id,this.focusOwner)}async tick(e,t,i){let n=this.lib.store;if(n===void 0||i&&!Ht(this.owners,this.lib.library,t,e.kind))return;this.dropTickNote(S(e)),this.untickAsk=void 0;let s={item:e.name,device:this.devices.find(m=>m.ownerId===t)?.name??"the device"};if(!i){this.untickAsk=await pi(this.hassNow,n,t,e.kind,e.id,s);return}let r=S(e);if(!(await Ke(this.hassNow,n,t,e.kind,e.id,!0,s,{onUndone:()=>this.dropTickNote(r)})).ok||e.kind!=="pages")return;let p=await this.readFree(t),l=this.lib.library,u=this.devices.find(m=>m.ownerId===t)?.name;if(!p||l===void 0||u===void 0||q(l,t,"pages")<2)return;let g=Dt([u]);g!==void 0&&(this.tickNotes=new Map(this.tickNotes).set(r,{kind:"ok",text:g}))}async untickNow(e){let t=this.lib.store;if(this.untickAsk=void 0,t===void 0)return;let i=S({id:e.itemId}),n=await Ke(this.hassNow,t,e.ownerId,e.kind,e.itemId,!1,e.names,{onUndone:()=>this.dropTickNote(i)});n.note!==void 0&&(this.tickNotes=new Map(this.tickNotes).set(i,n.note))}dropTickNote(e){if(!this.tickNotes.has(e))return;let t=new Map(this.tickNotes);t.delete(e),this.tickNotes=t}async readFree(e){let t=this.hassNow;if(t===void 0)return!1;this.freeAsked.add(e);try{let n=(await st(t,e,"pages")).multiple_pages===!1;return this.freeFacts.get(e)!==n&&(this.freeFacts=new Map(this.freeFacts).set(e,n)),n}catch{return this.freeFacts.get(e)??!1}}async changePicks(e,t,i){let n=this.hassNow,s=this.lib.store;if(n===void 0||s===void 0||this.picksBusy)return;let r=this.kind;if(V(e.ownerId,r)){this.picksNote={kind:"warn",text:ae(r,e.name)};return}let d=this.kindSeq,p="hidden"in t,l=ya(e.ownerId,t.id);this.picksBusy=!0,this.picksNote=void 0,p?this.hiddenAsked=new Map(this.hiddenAsked).set(l,t.hidden):i!==void 0&&(this.orderAsked={ownerId:e.ownerId,kind:r,ids:Yi(i,t.id,t.before)});let u=this.orderAsked,g;try{let m=await Fe(Me(n),e.ownerId,r,this.onRecord(t));m.ok&&this.flashSaved(),m.ok||(g={kind:"err",text:`${p?"Not changed":"Not moved"} on ${e.name}: ${m.message.replace(/\.$/,"")}.`})}catch(m){g={kind:"err",text:ie(m).message}}if(await s.refresh(),this.picksBusy=!1,p){let m=new Map(this.hiddenAsked);m.delete(l),this.hiddenAsked=m}else this.orderAsked===u&&(this.orderAsked=void 0);d===this.kindSeq&&(this.picksNote=g)}onRecord(e){let t=i=>this.lib.library===void 0?i:Ie(this.lib.library,this.kind,i)?.pageId??i;return"hidden"in e?{...e,id:t(e.id)}:{id:t(e.id),before:e.before===null?null:t(e.before)}}shownNow(){let e=this.lib.library;return e===void 0?[]:this.shownOf(e)}onTab(e){if(this.view==="cards"){let t=this.filterDevice();if(t!==void 0)return ze(e,t,this.kind,this.search).picks.map(i=>i.entry);if(ce(this.kind))return Y(e,this.kind,this.search,this.shownKind(e)).filter(i=>i.owners.length===0)}return Y(e,this.kind,this.search,this.shownKind(e))}shownOf(e){return this.onTab(e)}emptyHere(e){if(this.view==="cards"&&this.search.trim()===""){let i=this.filterDevice(),n=y(this.kind,2),s=this.lib.library;if(i!==void 0)return s!==void 0&&this.waiting(s).has(i.ownerId)?Ne(n,i.name,i.appVersion,i.phoneMoves):`No ${n} on ${i.name} yet.`;if(ce(this.kind))return`Every ${y(this.kind)} is on a device.`}let t=this.shownKind(this.lib.library);return t!==void 0&&this.search.trim()===""?ji(t,this.devices,Y(this.lib.library,"pages","",_e(t)).length>0):qe(e,this.search,this.kind)}pickedItems(){return this.shownNow().filter(e=>this.selected.has(S(e)))}pruneSelected(){this.selected.size!==0&&(this.selected=Vn(this.selected,this.shownNow().map(S)))}startSelect(){this.selecting=!0,this.itemAsk=void 0,this.bulkNote=void 0}endSelect(e=!1){this.bulkBusy!==void 0&&!e||(this.selecting=!1,this.selected=new Set,this.anchor=void 0,this.asking=!1,this.bulkNote=void 0)}cardClick(e,t){let i=e.metaKey||e.ctrlKey;if(!this.selecting&&!i){this.open(t);return}e.preventDefault(),e.stopPropagation(),this.pick(t,e.shiftKey&&this.selecting&&!i)}pick(e,t){if(this.bulkBusy!==void 0)return;this.selecting||this.startSelect();let i=S(e);this.selected=t?Bn(this.selected,this.shownNow().map(S),this.anchor,i):_n(this.selected,i),this.anchor=i,this.bulkNote=void 0,this.selected.size===0&&(this.asking=!1)}selectShown(e){if(this.bulkBusy!==void 0)return;let t=this.shownNow().map(S);this.selected=e?Hn(this.selected,t):Wn(this.selected,t),this.bulkNote=void 0,this.selected.size===0&&(this.asking=!1)}toggleAsk(){this.bulkBusy===void 0&&(this.asking=!this.asking,this.bulkNote=void 0,this.asking&&this.updateComplete.then(()=>{this.renderRoot.querySelector?.(".pk-bar .pk-bar-cancel")?.focus()}))}runDelete(){let e=this.pickedItems();e.length!==0&&(this.asking=!1,this.anchor=void 0,this.deleteEntries(e),this.pruneSelected())}deleteEntries(e){let t=this.hassNow,i=this.lib.store;if(t===void 0||i===void 0||this.bulkBusy!==void 0)return;let n=this.devices,s=he(e,n,V),r=Je({kind:s.kind,gone:[],kept:s.kept,failed:[],stuck:[],taps:[]});if(this.bulkNote=s.kept.length>0?r:void 0,s.items.length===0)return;let d=s.items.length;Kt({text:`Deleted ${d===1?s.items[0].name:Un(s.kind,d)}.`,hide:s.items.map(p=>Mt(s.kind,p.id)),send:async()=>{let p;try{p=Je(await zn(di(t),{...s,kept:[]},n))}catch(l){p={kind:"err",text:ie(l).message}}return await i.refresh(),p.kind==="ok"?void 0:p.text}})}renderItemDelete(e,t){return c`<button type="button" class=${t} title=${`Delete ${e.name}`} aria-label=${`Delete ${e.name}`}
      ?disabled=${this.bulkBusy!==void 0}
      @click=${i=>{i.stopPropagation(),this.itemAsk=S(e)}}>${P("delete")}</button>`}renderItemAsk(e,t,i){let n=he([e],t,V),s=Xe(n,t),r=()=>{this.itemAsk=void 0},d=()=>{r(),this.deleteEntries([e])},p=i!==void 0&&e.owners.some(u=>b(u,i.ownerId))&&e.owners.some(u=>!b(u,i.ownerId))?i:void 0,l=n.items.length>0;return c`<div class="ap-ask" role="alertdialog" aria-label=${`Delete ${e.name}?`} @click=${u=>u.stopPropagation()}>
      <span><b>Delete ${e.name}?</b> ${s.body}</span>
      <span class="ap-ask-acts">
        ${l?p===void 0?c`<button type="button" class="ap-ask-btn danger" @click=${d}>Really delete</button>`:c`<button type="button" class="ap-ask-btn danger" title=${`Take it off ${p.name} only`}
              @click=${()=>{r(),this.tick(e,p.ownerId,!1)}}>${Sn}</button>
            <button type="button" class="ap-ask-btn danger" title="Delete it on every device" @click=${d}>${In}</button>`:h}
        <button type="button" class="ap-ask-btn" @click=${r}>${l?"Cancel":"Close"}</button>
      </span>
    </div>`}render(){let e=this.devices;if(e.length===0&&!this.ownersReady)return c`<div class="ap-page"><div class="ap-wrap"><p class="ap-empty">Loading…</p></div></div>`;if(this.embedded)return this.renderEmbedded();let t=this.kind,i=this.lib.library,n=this.lib.readState,s=this.filterDevice(),r=y(t,2),d=this.view,p=i===void 0?n==="unsupported"?Te:n==="failed"?this.lib.store?.readError??"Could not read the library.":`Reading the ${r}\u2026`:Mi(R(i,t).length,t),l=i!==void 0&&n==="failed",u=this.listDevices(i);return c`<div class="ap-page"><div class="ap-wrap">
      <div class="ap-head">
        <div class="ap-head-text">
          <h1>${Ve(t)}</h1>
          <p class="ap-lead">${p}</p>
        </div>
        <div class="ap-head-acts">
          ${this.renderSearch()}
          ${this.renderMore(i,s,d)}
          ${e.length===0?h:this.renderNew(s,e)}
        </div>
      </div>
      ${this.newForm===void 0?h:this.renderNewDialog(this.newForm,e)}
      ${this.pageForm===void 0?h:this.renderPageSheet(this.pageForm,e)}
      ${this.copyForm===void 0?h:this.renderCopy(this.copyForm)}
      ${this.copyKind.render()}
      ${this.shareForm===void 0?h:Si(this.shareForm,{onSaid:g=>{this.shareForm!==void 0&&(this.shareForm={...this.shareForm,...g===void 0?{}:{said:g}})},onClose:()=>{this.shareForm=void 0}})}
      ${l?c`<p class="ap-warn" role="status">Could not read the library again: ${this.lib.store?.readError??""} It shows as last read.</p>`:h}
      ${i===void 0?h:c`${se(this.hassNow,this.owners,i,t)}${this.renderSplitNote(i)}`}
      <div class="ap-surface ${d==="board"?"on-board":"on-cards"}" role="region" aria-label=${`Your ${r}`}>
        ${this.renderTools(i,u,d)}
        ${this.selecting&&d!=="board"?this.renderBar(e):h}
        <div class="ap-body" id=${d==="cards"?"pk-tabpanel":h} role=${d==="cards"?"tabpanel":h}>
          ${i===void 0?c`<p class="ap-empty">${p}</p>`:d==="cards"?c`${this.renderPicksNote()}${this.renderAll(i,u)}`:s!==void 0?this.renderFocus(i,ze(i,s,t,this.search),u):this.renderBoardAll(i,u)}
        </div>
        <p class="ap-foot-line">${Ai(t,s,this.selecting&&(s===void 0||d==="cards"),d)}</p>
      </div>
    </div></div>`}renderEmbedded(){let e=this.lib.library,t=this.devices,i=y(this.kind,2),n=this.lib.readState;if(e===void 0){let r=n==="unsupported"?Te:n==="failed"?this.lib.store?.readError??"Could not read the library.":`Reading the ${i}\u2026`;return c`<p class="ap-empty">${r}</p>`}if(t.length===0)return c`<p class="ap-empty">No device can have ${i}.</p>`;let s=R(e,this.kind).length===0?c`<p class="ap-empty">No ${i} yet.</p>`:this.renderBoardAll(e,t);return c`${this.saved?c`<span class="bd-saved ap-embed-saved" role="status">${P("check")}<span>Saved</span></span>`:h}${se(this.hassNow,this.owners,e,this.kind)}${s}`}renderAll(e,t){let i=this.renderEmptyLibrary(e,this.devices);if(i!==void 0)return i;let n=this.shownOf(e);if(n.length===0)return c`<p class="ap-empty">${this.emptyHere(this.devices)}</p>`;let s=this.waiting(e);return c`<div class="ap-grid ${this.kind==="pages"?"pages":""}" role="list">${n.map(r=>this.renderCard(e,r,t,s))}</div>`}renderEmptyLibrary(e,t){if(t.length===0||R(e,this.kind).length>0)return;let i=this.mayMake,n=i?void 0:this.filterDevice(),s=this.waiting(e),r=s.size>0;return c`<div class="ap-empty-lib">${Dn(this.kind==="pages"?"pages":"status-pages",{note:c`<p class="ap-empty-note">${Ki(this.kind,i,n?.name)}</p>
        ${r?c`<p class="ap-empty-wait">${Nt(y(this.kind,2),St(t,s),It(t,s))}</p>`:h}`,actions:i?c`<button type="button" class="ap-new-btn" ?disabled=${this.newForm?.busy===!0} @click=${()=>this.toggleNew()}>
        ${P("plus")}<span>New ${y(this.kind)}</span></button>`:n!==void 0?c`<button type="button" class="ap-new-btn" ?disabled=${this.picksBusy||this.lib.library===void 0} @click=${()=>{this.newPage(n)}}>
        ${P("plus")}<span>New ${y(this.kind)}</span></button>`:h})}</div>`}renderTools(e,t,i){let n=y(this.kind,2),s=e===void 0?h:this.renderKindSwitch(e);return c`<div class="ap-tools ${s===h?"":"by-kind"}">
      ${s}
      ${kn(i,r=>this.setView(r),n)}
      ${i==="board"?bn(pe(),r=>{un(r),this.requestUpdate()}):h}
      ${this.saved?c`<span class="bd-saved" role="status">${P("check")}<span>Saved</span></span>`:h}
      ${i==="cards"&&e!==void 0&&t.length>0?this.renderTabs(e,t):h}
    </div>`}renderSearch(){return c`<label class="pk-search ap-search">
      ${P("search")}
      <input type="search" class="pk-search-input" .value=${this.search} placeholder="Search by name" aria-label=${`Search ${y(this.kind,2)}`}
        @input=${e=>this.setSearch(e.target.value)} />
    </label>`}renderMore(e,t,i){if(!(t===void 0||i==="cards"))return h;let s=this.moreOpen,r=this.selecting,d=this.bulkBusy!==void 0,p=y(this.kind,2),l=()=>{this.moreOpen=!1};return c`<span class="ap-more-w">
      <button type="button" class="ap-more-btn ${s||r?"on":""}" aria-haspopup="menu" aria-expanded=${s?"true":"false"}
        title="More" aria-label="More"
        @click=${()=>{this.moreOpen=!s}}>${P("more")}</button>
      ${s?c`<div class="ap-more-pop" role="menu" aria-label="More">
        <button type="button" class="ap-more-row" role="menuitemcheckbox" aria-checked=${r?"true":"false"}
          title=${r?`Back to opening one ${y(this.kind)} at a time`:`Pick several ${p} to delete together`}
          ?disabled=${d||e===void 0}
          @click=${()=>{l(),r?this.endSelect():this.startSelect()}}>
          <span class="ap-more-mark" aria-hidden="true">${r?P("check"):P("checklist")}</span><span>Multi select</span></button>
      </div>`:h}
    </span>`}renderNew(e,t){let i=`New ${y(this.kind)}`;if(e!==void 0)return c`<div class="ap-new">
        <button type="button" class="ap-new-btn" title=${`Add ${de(this.kind)} on ${e.name}`}
          ?disabled=${this.picksBusy||this.lib.library===void 0||this.pageForm?.busy===!0} @click=${()=>this.newPageHere(e)}>
          ${P("plus")}<span>${i}</span></button>
      </div>`;let n=this.mayMake,s=this.newForm!==void 0||this.pageForm!==void 0;return c`<div class="ap-new">
      <button type="button" class="ap-new-btn ${s?"on":""}" aria-expanded=${s?"true":"false"}
        ?disabled=${!n||this.newForm?.busy===!0||this.pageForm?.busy===!0}
        title=${n?`Make ${de(this.kind)} no device has yet`:Oi(this.kind)}
        @click=${()=>this.toggleNew()}>
        ${P("plus")}<span>${i}</span></button>
    </div>`}renderNewDialog(e,t){let i=Re(this.homeMapDoc());return pn(this.kind,e,ee(t),{onName:n=>{this.newForm={...e,name:n}},onPreview:n=>{this.newForm={...e,preview:n}},onMapPage:n=>{this.newForm={...e,mapPage:n}},onMake:()=>{this.makeCard()},onClose:()=>{e.busy||(this.newForm=void 0)}},this.kind==="pages"?i===void 0?{}:{refusal:i}:void 0)}homeMapDoc(){return wt(this.hassNow,()=>this.requestUpdate())?.doc}ticksInput(e,t,i,n){let s=this.lib.store,r=S(t),d=s?.noteFor(t.kind,t.id),p=d===void 0?this.tickNotes.get(r):{kind:"warn",text:d},l=this.untickAsk,u=l!==void 0&&l.kind===t.kind&&b(l.itemId,t.id)?l:void 0,g=this.hassNow?.user?.is_admin,m=t.kind==="pages"?Yt(t.item):[];return{library:e,kind:t.kind,itemId:t.id,devices:i,colorOf:this.colorOf,skips:m,...s===void 0?{}:{pending:s.pending},...p===void 0?{}:{note:p.text,noteKind:p.kind},...u===void 0?{}:{ask:{ownerId:u.ownerId,text:u.text,onRemove:()=>{this.untickNow(u)},onCancel:()=>{this.untickAsk=void 0}}},...g===void 0?{}:{admin:g},locked:k=>{let N=Rt(e,k,t.kind,t.id);if(N&&V(k,t.kind))return ae(t.kind,i.find(v=>v.ownerId===k)?.name??"This device");if(!N&&n.has(k)){let v=i.find(x=>x.ownerId===k);return ne(v?.appVersion,v?.phoneMoves)}}}}renderCardDevices(e,t,i,n){let s=S(t),r=this.ticksInput(e,t,i,n),d=!this.selecting&&(this.devicesOpen===s||r.ask!==void 0),p=t.kind==="pages",l=p?fi(t.owners,i):si(t.owners,i);return c`<div class="ap-on-w">
      <button type="button" class="ap-on ${d?"open":""}" aria-expanded=${d?"true":"false"}
        title=${`Which devices ${t.kind==="status_pages"?"have":"show"} ${t.name}`} tabindex=${this.selecting?"-1":"0"}
        @click=${u=>{this.selecting||(u.stopPropagation(),this.devicesOpen=d?void 0:s,d&&(this.untickAsk=void 0))}}>
        ${p?h:ri(t.owners,this.colorOf)}
        <span class="ap-on-t ${t.owners.length===0?"none":""}">${l}</span>
        ${r.note===void 0?h:c`<span class="ap-on-note ${r.noteKind??"warn"}" title=${r.note}>${P("info")}</span>`}
      </button>
      ${p?h:c`<span class="ap-go" aria-hidden="true">${P("right")}</span>`}
      ${d?c`<div class="ap-pop" @click=${u=>u.stopPropagation()}>
        ${Kn({kind:t.kind==="status_pages"?"status_pages":"pages",rows:Ee(r),...r.ask===void 0?{}:{ask:r.ask},...r.note===void 0?{}:{note:r.note},...r.noteKind===void 0?{}:{noteKind:r.noteKind},onPick:(u,g)=>{this.tick(t,u,g)}})}
      </div>`:h}
    </div>`}renderCard(e,t,i,n){if(t.kind==="pages")return this.renderPageCard(e,t,i,n);let s=this.selecting,r=S(t),d=s&&this.selected.has(r),p=this.openTitle(t),l=!s&&this.itemAsk===r,u=t.owners.length===0,g=this.devicesOpen===r||this.untickAsk!==void 0&&b(this.untickAsk.itemId,t.id)&&this.untickAsk.kind===t.kind;return c`<div class="ap-card ${u?"none":""} ${s?"picking":""} ${d?"picked":""} ${l?"asking":""} ${g?"over":""}"
      role="listitem" data-card=${r} title=${p} @click=${m=>this.cardClick(m,t)}>
      <div class="ap-well">
        <div class="ap-thumb" aria-hidden="true">
          ${this.renderStatusThumb(t)}
        </div>
        ${s?h:c`<span class="ap-well-acts">${this.renderItemDelete(t,"ap-del")}</span>`}
      </div>
      <div class="ap-meta">
        <div class="ap-name-row">
          ${this.renderCardPick(t,p,d)}
          <button type="button" class="ap-open" title=${p} tabindex=${s?"-1":"0"}>
            <b class="ap-name">${t.name}</b>
            <small class="ap-detail">${G(t)}</small>
          </button>
        </div>
        ${this.renderCardDevices(e,t,i,n)}
      </div>
      ${l?c`<div class="ap-ask-w" @click=${m=>m.stopPropagation()}>${this.renderItemAsk(t,i)}</div>`:h}
    </div>`}renderPageCard(e,t,i,n){let s=this.selecting,r=S(t),d=s&&this.selected.has(r),p=this.filterDevice()??Ue(t,i),l=this.openTitle(t),u=!s&&this.itemAsk===r,g=this.devicesOpen===r||this.cardMenu===r||this.untickAsk!==void 0&&b(this.untickAsk.itemId,t.id)&&this.untickAsk.kind===t.kind,m=this.thumbKind(t,p,i)==="watch";return c`<div class="ap-card page ${t.owners.length===0?"none":""} ${s?"picking":""} ${d?"picked":""} ${u?"asking":""} ${g?"over":""}"
      role="listitem" data-card=${r} title=${l} @click=${k=>this.cardClick(k,t)}>
      <div class="ap-name-row">
        ${this.renderCardPick(t,l,d)}
        <button type="button" class="ap-open" title=${l} tabindex=${s?"-1":"0"}>
          <b class="ap-name">${t.name}</b>
          <small class="ap-detail">${G(t)}</small>
        </button>
      </div>
      <div class="ap-well ${m?"watch":""}">
        <div class="ap-thumb" aria-hidden="true">${this.renderPageThumb(e,t,p,i,!0)}</div>
        ${this.renderCardKind(t,i)}
        ${s?h:c`<span class="ap-well-acts">${this.renderCopyButton(t)}${this.renderItemDelete(t,"ap-del")}</span>`}
      </div>
      <div class="ap-meta">
        ${this.renderCardDevices(e,t,i,n)}
        ${s?h:c`${this.renderCardMenu(t)}<button type="button" class="ap-edit" tabindex="-1" aria-hidden="true">Edit</button>`}
      </div>
      ${u?c`<div class="ap-ask-w" @click=${k=>k.stopPropagation()}>${this.renderItemAsk(t,i)}</div>`:h}
    </div>`}renderCardMenu(e){let t=S(e),i=this.cardMenu===t;return c`<span class="ap-menu-w" @click=${n=>n.stopPropagation()}>
      <button type="button" class="ap-menu ${i?"on":""}" aria-haspopup="menu" aria-expanded=${i?"true":"false"} title="More" aria-label=${`More for ${e.name}`}
        @click=${()=>{this.cardMenu=i?void 0:t,this.devicesOpen=void 0}}>${P("more")}</button>
      ${i?c`<div class="ap-more-pop" role="menu" aria-label=${`More for ${e.name}`}>${this.rowMore(e).map(n=>c`<button type="button" class="ap-more-row"
        role="menuitem" title=${n.title??h} ?disabled=${n.disabled===!0}
        @click=${()=>{this.cardMenu=void 0,n.onPick()}}>${n.label}</button>`)}</div>`:h}
    </span>`}renderCardPick(e,t,i){return this.selecting?c`<input type="checkbox" class="pk-card-pick" .checked=${K(i)} ?disabled=${this.bulkBusy!==void 0} aria-label=${t}
      @click=${n=>{n.stopPropagation(),this.pick(e,n.shiftKey)}} />`:h}renderCopyButton(e){return c`<button type="button" class="ap-del ap-copy" title=${e.owners.length<2?He:`Make a copy of ${e.name} for some devices`} aria-label=${`Make a copy of ${e.name}`}
      ?disabled=${e.owners.length<2}
      @click=${t=>{t.stopPropagation(),this.openCopy(e)}}>${P("duplicate")}</button>`}openTitle(e){if(this.selecting){let t=this.selected.has(S(e));return`${t?"Let":"Pick"} ${e.name}${t?" go":""}`}return je(e.name)}boardColumns(e,t){let i=this.waiting(e);return t.map(n=>({device:n,color:this.colorOf(n.ownerId),count:q(e,n.ownerId,this.kind),...i.has(n.ownerId)?{blocked:vn(n.appVersion,ne(n.appVersion,n.phoneMoves))}:{}}))}renderBoardAll(e,t){let i=this.renderEmptyLibrary(e,this.devices);if(i!==void 0)return i;if(this.devices.length===0)return c`<p class="ap-empty">${qe(t,this.search,this.kind)}</p>`;let n=this.waiting(e),s=this.shownOf(e);return this.renderBoardOf(e,t,[{key:"all",rows:s.map(r=>this.boardRow(e,r,t,n)),empty:this.emptyHere(t)}])}renderBoardOf(e,t,i,n){let s=y(this.kind),r=y(this.kind,2);return xn({label:`${Ve(this.kind)} on each device`,thing:s.charAt(0).toUpperCase()+s.slice(1),columns:this.boardColumns(e,t),...n===void 0?{}:{focus:n},onFocus:d=>this.setFocus(d),wide:this.roomy.wide,ordered:!0,focusTitle:d=>`See ${d.name}'s ${r} in its order, and drag to change it`,sections:i,...this.embedded?{}:{legend:{tick:"On that device",focus:"See a device's order and drag it",saves:"Saves at once, with Undo",...this.kind==="pages"?{eye:"Hidden there, keeps its place"}:{}}},...this.selecting&&n===void 0?{pinned:this.renderBar(t)}:{}})}boardRow(e,t,i,n,s){let r=this.ticksInput(e,t,i,n),d=Ee(r),p=t.kind==="pages"?t.item:void 0,l=p===void 0?0:ot(p).length,u=p!==void 0&&l>0&&(r.skips?.length??0)>=l,g=i.map(v=>{let x=d.find(C=>b(C.ownerId,v.ownerId));if(x===void 0)return{dashTitle:Ji(t.name,E(t,i))};if(!x.on&&!x.busy&&n.has(x.ownerId))return{dashTitle:x.title};let T={chip:{...x,title:yn(x)},onPick:C=>{this.tick(t,x.ownerId,C)}};if(s?.order!==void 0&&x.on&&b(x.ownerId,s.device.ownerId)&&(T.order=s.order.at+1),x.on&&x.device==="watch"&&u?(T.note="shows nothing",T.noteWarn=!0,T.noteTitle=`Every tile on ${t.name} is ${z("iPhone","phone")} only, so ${x.name} shows an empty page.`):x.skips!==void 0&&(T.note=x.skips.text,T.noteTitle=x.skips.title),s?.pick!==void 0&&b(x.ownerId,s.device.ownerId)&&t.kind==="pages"){let C=ya(s.device.ownerId,t.id),xe=this.hiddenAsked.get(C)??s.pick.hidden;T.eye={hidden:xe,busy:this.picksBusy,title:xe?`Show ${t.name} on ${s.device.name} again`:`Hide here: keep ${t.name} on ${s.device.name} without showing it`,onToggle:()=>{this.changePicks(s.device,{id:t.id,hidden:!xe})}}}return T}),m=this.selecting&&s===void 0,k=S(t),N={key:k,name:t.name,detail:this.rowDetail(t,i),picture:this.rowPictures(t,i,s?.pick!==void 0?s.device:void 0),openTitle:s?.pick!==void 0?`${je(t.name)}. Alt+Up or Alt+Down moves it.`:this.openTitle(t),onOpen:v=>{if(s?.pick!==void 0&&!v.metaKey&&!v.ctrlKey){this.open(t);return}this.cardClick(v,t)},cells:g,...s!==void 0&&s.pick===void 0?{dim:!0}:{},...s?.drag===void 0?{}:{drag:s.drag},...r.ask===void 0?{}:{ask:r.ask},...r.note===void 0?{}:{note:{text:r.note,kind:r.noteKind??"warn"}},peek:()=>({picture:t.kind==="status_pages"?this.renderStatusThumb(t):this.renderPageThumb(e,t,Ue(t,i),i),where:nn(t,i,s?.order===void 0?void 0:{device:s.device,at:s.order.at})})};return m?N.select={picked:this.selected.has(k),disabled:this.bulkBusy!==void 0,label:this.openTitle(t),onPick:v=>this.pick(t,v.shiftKey)}:(N.actions=this.renderItemDelete(t,"bd-act danger"),N.more=this.rowMore(t,s),this.itemAsk===k&&(N.under=this.renderItemAsk(t,i,s?.device))),N}rowDetail(e,t){return e.kind!=="pages"||ee(t).length<2?G(e):`${G(e)} \xB7 ${E(e,t)==="watch"?"watch":z("iPhone","phone")}`}rowMore(e,t){let i=[{label:"Open",onPick:()=>this.open(e)}];if(e.kind==="pages"){i.push({label:"Make a copy\u2026",disabled:e.owners.length<2,title:e.owners.length<2?He:`Make a copy of ${e.name} for some of its devices`,onPick:()=>this.openCopy(e,t===void 0?[]:[t.device.ownerId])});let s=_e(E(e,this.devices));e.deviceKind!==void 0&&A(this.devices)&&i.push({label:`${gi(s,this.devices)}\u2026`,title:`A new ${L(s,this.devices)} page with the same tiles, arranged for that screen`,onPick:()=>this.copyKind.openPage(e)}),i.push({label:"Share page\u2026",title:`${e.name} as text, to send to someone else`,onPick:()=>this.openShare(e)})}let n=t?.order;if(t!==void 0&&n!==void 0){let s=n.ids[0],r=d=>{this.changePicks(t.device,{id:e.id,before:d},[...n.ids])};n.at>0&&s!==void 0&&i.push({label:"Move to top",onPick:()=>r(s)}),n.at<n.ids.length-1&&i.push({label:"Move to bottom",onPick:()=>r(null)})}else t===void 0&&i.push({label:"Pick several",title:`Pick several ${y(this.kind,2)} to delete together`,onPick:()=>this.pick(e,!1)});return i}rowPictures(e,t,i){if(e.kind==="status_pages")return this.rowPicture(e,i);let n=e.deviceKind??i?.kind??E(e,t),s=i?.kind===n?i:t.find(d=>d.kind===n&&e.owners.some(p=>b(p,d.ownerId))),r=pe()==="compact"?X:this.roomy.size(ke);return c`<span class="ap-row-pic" style=${`width:${r}px`}>${this.rowPicture(e,s,n)}</span>`}rowPicture(e,t,i){let n=pe()==="compact";if(e.kind==="status_pages")return hi({page:e.item,hass:this.hassNow,width:n?X:this.roomy.size(ke),tick:this.iconsTick,...this.icons===void 0?{}:{icons:this.icons}});let s=this.appVersionOf(t),r=(i??t?.kind)==="iphone",d=n?r?Math.round(X*ba/ke):X:this.roomy.size(r?ba:ke);return Ae({page:e.item,width:d,tick:this.iconsTick,iphone:r,...this.hassNow===void 0?{}:{states:this.hassNow.states},...this.icons===void 0?{}:{icons:this.icons},...s===void 0?{}:{appVersion:s},photo:this.photoUrl,photoSize:this.photoSize,photoGlow:this.photoGlow,photoOn:this.photoOn,photoOnMask:this.photoOnMask,photoTick:this.photoTick,templates:this.texts.rendersOf(e.item),...r?{homeMap:this.homeMapDoc()}:{}})}appVersionOf(e){return e===void 0?void 0:at(this.owners.find(t=>b(t.owner_watch_id,e.ownerId)))}renderFocus(e,t,i){let{device:n}=t,s=this.orderAsked,r=s!==void 0&&s.ownerId===n.ownerId&&s.kind===this.kind?s.ids:void 0,d=qi(t.picks,r),p=d.map(v=>v.id),l=q(e,n.ownerId,this.kind),u=this.search.trim()===""&&!this.picksBusy,g=this.waiting(e),m=y(this.kind,2),k=d.map((v,x)=>this.boardRow(e,v.entry,i,g,{device:n,pick:v,drag:this.rowDrag(v,x,p,n,u),order:{at:x,ids:u?p:[]}})),N=t.rest.map(v=>this.boardRow(e,v,i,g,{device:n}));return c`${this.renderFocusHead(n,l)}
      ${this.renderPicksNote()}
      ${this.renderBoardOf(e,i,[{key:"on",title:Qi(n),count:l,hint:Zi(n),rows:k,empty:g.has(n.ownerId)&&this.search.trim()===""?Ne(m,n.name,n.appVersion,n.phoneMoves):sn(n,this.kind,this.search,t.rest.length)},...an(l,t.rest.length,this.search)?[{key:"rest",title:en(n),count:t.rest.length,hint:tn(n),rows:N,empty:this.search.trim()===""?`Every ${y(this.kind)} in your home is on ${n.name}.`:`No other ${y(this.kind)} has that name.`}]:[]],n.ownerId)}
      <p class="lt-line bd-foot-line">${l} ${l===1?y(this.kind):m} on ${n.name}.</p>`}renderPicksNote(){return this.picksNote===void 0?h:c`<p class="lt-line ${this.picksNote.kind}" role="status">${this.picksNote.text}</p>`}renderFocusHead(e,t){let i=Pt(e.kind,e.platform),n=y(this.kind,t);return $n({device:e,color:this.colorOf(e.ownerId),text:`${t} ${n}, in the order the ${i} ${this.kind==="pages"?"shows":"keeps"} them`,...this.onOpenScreen===void 0?{}:{onOwn:s=>this.onOpenScreen?.(e.ownerId,e.kind,s)},onAll:()=>this.setFocus(void 0)})}rowDrag(e,t,i,n,s){let r=this.overId!==void 0&&b(this.overId,e.id)&&this.dragId!==void 0&&!b(this.dragId,e.id),d=p=>{p!==void 0&&this.changePicks(n,{id:e.id,before:p},[...i])};return{on:s,dragging:this.dragId!==void 0&&b(this.dragId,e.id),over:r,below:r&&i.findIndex(p=>b(p,this.dragId))<t,onStart:p=>{s&&(this.dragId=e.id,p.dataTransfer?.setData("text/plain",e.id),p.dataTransfer&&(p.dataTransfer.effectAllowed="move"))},onOver:p=>{this.dragId!==void 0&&(p.preventDefault(),this.overId!==e.id&&(this.overId=e.id))},onDrop:p=>{p.preventDefault();let l=this.dragId;this.dragId=void 0,this.overId=void 0;let u=l===void 0?void 0:Gi(i,l,e.id);u!==void 0&&this.changePicks(n,u,[...i])},onEnd:()=>{this.dragId=void 0,this.overId=void 0},onKey:p=>{!p.altKey||!s||p.key!=="ArrowUp"&&p.key!=="ArrowDown"||(p.preventDefault(),p.key==="ArrowUp"?d(t>0?i[t-1]:void 0):d(t<i.length-1?i[t+2]??null:void 0))}}}renderBar(e){let t=this.shownNow(),i=t.filter(g=>this.selected.has(S(g))),n=i.length,s=this.bulkBusy!==void 0,r=n===0,d=t.length>0&&t.every(g=>this.selected.has(S(g))),p=s?void 0:this.bulkNote,l=y(this.kind),u=y(this.kind,2);return c`<div class="pk-bar" role="group" aria-label=${`Act on the picked ${u}`}>
      <span class="pk-bar-count" role="status">${this.bulkBusy??(r?`Pick ${de(this.kind)} to start.`:`${n} picked`)}</span>
      <button type="button" class="ghost small" ?disabled=${s||t.length===0}
        title=${d?`Let the ${u} on screen go`:`Pick every ${l} the search has left`}
        @click=${()=>this.selectShown(!d)}>${d?"None":"All shown"}</button>
      ${p===void 0?h:c`<span class="pk-bar-said ${p.kind}">${p.text}</span>`}
      <span class="pk-bar-gap" aria-hidden="true"></span>
      ${this.asking&&!r?this.renderDeleteAsk(i,e):c`<button type="button" class="ghost danger small" ?disabled=${s||r}
            title=${`Delete these ${u} from every device they are on`}
            @click=${()=>this.toggleAsk()}>${P("delete")}<span>Delete…</span></button>`}
      <button type="button" class="primary small pk-bar-done" ?disabled=${s}
        title=${`Stop picking and go back to opening one ${l} at a time`}
        @click=${()=>this.endSelect()}>${P("check")}<span>Done</span></button>
    </div>`}renderDeleteAsk(e,t){let i=he(e,t,V),n=Xe(i,t);return c`<span class="pk-bar-ask" id="ap-del-ask"><b>${n.title}</b> ${n.body}</span>
      <button type="button" class="ghost danger small" aria-describedby="ap-del-ask" ?disabled=${i.items.length===0}
        @click=${()=>this.runDelete()}>Really delete</button>
      <button type="button" class="ghost small pk-bar-cancel" @click=${()=>{this.asking=!1}}>Cancel</button>`}renderThumb(e,t,i,n=fe,s=we){let r=i===void 0?[]:rt(Ot(e,i.ownerId));return this.watchPicture(t.item,r,i,n,s)}watchPicture(e,t,i,n,s){let r=ht(Gt(e),"watch"),d=t.length===0?[r]:t,p=this.hassNow?.states,l=this.icons,u=n/O.width,g=this.thumbHeight(r,n),m=g>s,k=ka(r,p,l),N=x=>`${Math.round(x*100)/100}px`,v=i?.kind==="watch"?this.appVersionOf(i):void 0;return c`<span class="ap-pic ${m?"cut":""}" style=${`width:${N(n)};height:${N(Math.min(g,s))}`}>
      <span class="ap-pic-in" style=${`transform:translateY(${N(-k.top*u)})`}>${ti({page:r,pages:d,screen:O,scale:u,...p===void 0?{}:{states:p},...l===void 0?{}:{icons:l},...v===void 0?{}:{appVersion:v},photo:this.photoUrl,photoSize:this.photoSize,photoGlow:this.photoGlow,photoOn:this.photoOn,photoOnMask:this.photoOnMask,templates:this.texts.rendersOf(e)})}</span>
    </span>`}thumbHeight(e,t){return ka(e,this.hassNow?.states,this.icons).height*(t/O.width)}renderPageThumb(e,t,i,n,s=!1){if(this.thumbKind(t,i,n)==="watch")return this.renderThumb(e,t,i?.kind==="watch"?i:void 0,s?ja:fe,s?fa:we);let r=n.find(d=>d.kind==="iphone"&&t.owners.some(p=>b(p,d.ownerId)));return this.phonePicture(t.item,r,s?qa:Ua,s?fa:we)}thumbKind(e,t,i){return e.deviceKind??t?.kind??E(e,i)}pagePicture(e,t,i,n){return t==="watch"?this.watchPicture(e,[],void 0,i,n):this.phonePicture(e,void 0,i,n)}renderCardKind(e,t){if(e.kind!=="pages"||ee(t).length<2)return h;let i=E(e,t);return c`<span class="ap-kind ${i}" data-card-kind=${i} title=${Xi(i)}>${P(i==="watch"?"watch":"phone")}</span>`}phonePicture(e,t,i,n){let s=this.appVersionOf(t);return c`<span class="ap-pic ap-pic-phone">${Ae({page:e,width:i,maxHeight:n,tick:this.iconsTick,iphone:!0,...this.hassNow===void 0?{}:{states:this.hassNow.states},...this.icons===void 0?{}:{icons:this.icons},...s===void 0?{}:{appVersion:s},photo:this.photoUrl,photoSize:this.photoSize,photoGlow:this.photoGlow,photoOn:this.photoOn,photoOnMask:this.photoOnMask,photoTick:this.photoTick,templates:this.texts.rendersOf(e),homeMap:this.homeMapDoc()})}</span>`}renderStatusThumb(e){let t=this.hassNow,i=fe/O.width,n=d=>`${Math.round(d*100)/100}px`,r=(Array.isArray(e.item.rows)?e.item.rows.length:0)>5;return c`<span class="ap-pic ap-pic-status ${r?"cut":""}" style=${`width:${n(fe)};height:${n(Math.min(O.height*i,we))}`}>
      <span class="ap-pic-in">${t===void 0?h:ci({page:e.item,hass:t,icons:this.icons??ai,screen:O,scale:i})}</span>
    </span>`}static{this.styles=[ni,Xt,li,Mn,On,Ut,ui,ln,ma,Ti,Ri,ki,Pn,Nn,En,Ln,oi,An,M`
    .ap-embed-saved { position: absolute; right: 0; top: -26px; }
    /* A board row's picture: one width for a watch's and an iPhone's. */
    .ap-row-pic { display: inline-flex; justify-content: center; }
    .ap-pic.ap-pic-phone { box-shadow: none; border-radius: 0; }
    /* Glass tiles are drawn as on the dark page, so a small iPhone page keeps
       it in the light skin too, as the editor's phone does. */
    .ap-pic-phone, .ap-row-pic { --wa-phone-grouped: #0e0f11; }
    /* The icon in the corner of a card's picture: the kind of device the
       page is for. */
    .ap-kind {
      position: absolute; top: 10px; right: 10px; z-index: 2; display: inline-grid; place-items: center; width: 28px; height: 28px; border-radius: 10px;
      background: color-mix(in srgb, var(--wa-card) 88%, transparent); border: 1px solid var(--wa-line-strong); color: var(--wa-muted);
    }
    .ap-kind.watch { color: var(--wa-hue-purple); }
    .ap-kind.iphone { color: var(--wa-hue-pink); }
    .ap-kind svg.ui-icon { width: 14px; height: 14px; }
    /* Make a copy, beside Delete: the same small button, not red. */
    .ap-del.ap-copy:hover:not(:disabled) { color: var(--wa-ink); border-color: var(--wa-line-strong); }
    .ap-card .ap-del.ap-copy:disabled { opacity: .35; }
    @media (hover: hover) { .ap-card:not(:hover, :focus-within) .ap-del.ap-copy:disabled { opacity: 0; } }
    :host([embedded]) { position: relative; }
    /* On the board the device heads are what stays on screen, right under
       the tab bar, so the tool row scrolls away (\`.bd-pin\`). */
    .ap-page { --bd-pin-top: calc(-1 * var(--ap-top, 0px)); }
    /* New page: filled, as New complication is, the one way to start a page
       from this tab. On All it opens the New dialog (new-dialog.ts). */
    .ap-new { position: relative; flex: none; }
    .ap-new-btn {
      display: inline-flex; align-items: center; gap: 6px; font: inherit; font-size: 12.5px; font-weight: 600;
      height: 30px; padding: 0 11px; border-radius: 999px; cursor: pointer;
      border: 1px solid transparent; background: var(--wa-primary-bg); color: var(--wa-primary-ink);
    }
    .ap-new-btn:hover:not(:disabled) { filter: brightness(1.1); }
    .ap-new-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .ap-new-btn:disabled { opacity: .45; cursor: default; }
    .ap-new-btn svg { width: 16px; height: 16px; }
    /* An empty library: how a page works, centered, with New page. */
    .ap-empty-lib { padding: 24px 16px 32px; }
    .ap-empty-lib .ap-empty-note, .ap-empty-lib .ap-empty-wait { margin: 0 0 6px; font-size: 12.5px; line-height: 1.45; color: var(--wa-muted); }

    /* A status page's picture: the watch's black screen, one screen tall. */
    .ap-pic-status .sp-screen { pointer-events: none; }
    /* The panel's small buttons (form-styles.ts), for the bar. */
    button.small {
      display: inline-flex; align-items: center; gap: 5px;
      font: inherit; font-size: 13px; font-weight: 600; padding: 0 9px; min-height: 26px; border-radius: 999px; cursor: pointer;
      border: 1px solid transparent; background: var(--wa-field); color: var(--wa-ink);
      transition: background-color .12s ease-out, border-color .12s ease-out, box-shadow .12s ease-out;
    }
    button.small:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    button.small:disabled { opacity: .45; cursor: default; }
    button.small > svg { width: 13px; height: 13px; flex: none; }
    button.primary { background: var(--wa-primary-bg); color: var(--wa-primary-ink); border-color: transparent; }
    button.primary:hover:not(:disabled) { background: color-mix(in srgb, var(--wa-primary-bg) 85%, var(--wa-muted)); }

    /* The bar under the tabs while cards are picked, the Complications
       list's. */
    .pk-bar {
      display: flex; align-items: center; flex-wrap: wrap; gap: 8px; flex: none;
      padding: 8px 12px; border: 1px solid var(--wa-line); border-radius: 14px; background: var(--wa-card);
    }
    .bd-pin > .pk-bar { margin: 8px; }
    .pk-bar-count { font-size: 12px; color: var(--wa-muted); min-width: 90px; }
    .pk-bar-said { min-width: 0; font-size: 12px; line-height: 1.4; color: var(--wa-ink); }
    .pk-bar-said.ok { color: var(--wa-ok, var(--wa-ink)); }
    .pk-bar-said.warn, .pk-bar-said.err { color: var(--wa-need); }
    .pk-bar-ask { flex: 1 1 260px; min-width: 0; font-size: 12px; line-height: 1.4; color: var(--wa-ink); }
    .pk-bar-ask b { font-weight: 600; }
    .pk-bar-gap { flex: 1; min-width: 0; }
    .pk-bar button.ghost {
      font-size: 12.5px; min-height: 28px; padding: 0 10px; border-radius: 999px;
      border-color: var(--wa-line); background: var(--wa-panel); color: var(--wa-ink);
    }
    .pk-bar button.ghost:hover:not(:disabled), .pk-bar button.ghost.on { border-color: var(--wa-line-strong); background: var(--wa-card); }
    .pk-bar button.ghost.danger {
      color: var(--error-color, #b42318);
      border-color: color-mix(in srgb, var(--error-color, #b42318) 45%, var(--wa-line));
      background: color-mix(in srgb, var(--error-color, #b42318) 10%, var(--wa-panel));
    }
    .pk-bar button.ghost.danger:hover:not(:disabled) {
      background: color-mix(in srgb, var(--error-color, #b42318) 18%, var(--wa-panel));
    }
    .pk-bar button.ghost svg { width: 14px; height: 14px; color: var(--wa-muted); }
    .pk-bar button.ghost.danger svg { color: inherit; }
    .pk-bar-done { margin-left: 4px; }
    .pk-bar-done svg { width: 14px; height: 14px; }
    /* A card's tick while picking: a box, not the panel's switch. */
    input.pk-card-pick {
      appearance: none; -webkit-appearance: none; position: relative; flex: none; margin: 0; cursor: pointer;
      width: 17px; height: 17px; border-radius: 7px; border: 0;
      background: color-mix(in srgb, var(--wa-ink) 8%, transparent);
      box-shadow: inset 0 0 0 1.5px var(--wa-line-strong);
    }
    input.pk-card-pick::after {
      content: ""; position: absolute; top: 2px; left: 6px; width: 4px; height: 8.5px; opacity: 0;
      border: solid var(--wa-primary-ink, #fff); border-width: 0 2px 2px 0;
      transform: rotate(45deg); transition: opacity .1s ease-out;
    }
    input.pk-card-pick:checked { background: var(--wa-accent); box-shadow: inset 0 0 0 1.5px var(--wa-accent); }
    input.pk-card-pick:checked::after { opacity: 1; }
    input.pk-card-pick:hover:not(:disabled) { box-shadow: inset 0 0 0 1.5px var(--wa-accent); }
    input.pk-card-pick:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    input.pk-card-pick:disabled { opacity: .45; cursor: default; }

    /* The page alone in a plain outline: no case, no clock, no page dots,
       no fold line. */
    .ap-pic {
      position: relative; display: block; max-width: 100%; overflow: hidden; line-height: 0; pointer-events: none;
      border-radius: 10px; box-shadow: 0 0 0 1px var(--wa-line-strong);
    }
    .ap-pic-in { display: block; }
    .ap-pic .wa-watch { padding: 0; margin: 0; background: none; box-shadow: none; border-radius: 0; }
    .ap-pic .wa-watch::before, .ap-pic .wa-watch::after { display: none; }
    .ap-pic .wa-watch > .wp-screen { border-radius: 0; }
    .ap-pic :is(.wp-clock, .wp-pages, .wp-fold) { display: none; }
    /* A page taller than the picture fades out at its foot. */
    .ap-pic.cut::after {
      content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 36px;
      background: linear-gradient(to bottom, transparent, rgba(0, 0, 0, .75));
    }
    /* Picking: every click on the card picks it, and a picked card wears
       the Complications card's ink ring. */
    .ap-card.picking { cursor: pointer; user-select: none; }
    .ap-card.picked { border-color: var(--wa-ink); box-shadow: 0 0 0 1px var(--wa-ink); }

    /* The head (mock "Pages tab"): the title and its line, then the search,
       ··· and New page at the right, on one line while they fit. */
    .ap-head-acts { display: flex; align-items: center; gap: 8px; flex: 0 1 auto; min-width: 0; margin-left: auto; }
    .ap-search { flex: 0 1 260px; width: auto; max-width: none; min-width: 150px; }
    /* A one time tip, a small line under the head. */
    /* ··· beside the search: Multi select. */
    .ap-more-w { position: relative; flex: none; }
    .ap-more-btn {
      display: inline-grid; place-items: center; width: 30px; height: 30px; padding: 0; border-radius: 999px; cursor: pointer;
      border: 1px solid var(--wa-line-strong); background: var(--wa-field); color: var(--wa-ink);
    }
    .ap-more-btn:hover, .ap-more-btn[aria-expanded="true"] { background: var(--wa-hover); }
    .ap-more-btn.on { border-color: color-mix(in srgb, var(--wa-accent) 60%, var(--wa-line-strong)); }
    .ap-more-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .ap-more-btn svg { width: 15px; height: 15px; }
    .ap-more-pop {
      position: absolute; z-index: 20; right: 0; top: calc(100% + 6px); display: flex; flex-direction: column; gap: 2px;
      min-width: 210px; padding: 6px; border-radius: 14px; background: var(--wa-card); color: var(--wa-ink);
      box-shadow: inset 0 0 0 1px var(--wa-line-strong), var(--wa-shadow-pop);
    }
    .ap-more-row {
      display: flex; align-items: center; gap: 9px; width: 100%; min-height: 32px; padding: 4px 8px; border: 0; border-radius: 8px;
      background: none; color: var(--wa-ink); font: inherit; font-size: 13px; text-align: left; cursor: pointer;
    }
    .ap-more-row:hover:not(:disabled) { background: var(--wa-hover); }
    .ap-more-row:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .ap-more-row:disabled { opacity: .45; cursor: default; }
    .ap-more-mark { display: inline-grid; place-items: center; flex: none; width: 16px; color: var(--wa-accent); }
    .ap-more-mark svg { width: 14px; height: 14px; }
    .ap-more-row[role="menuitemcheckbox"][aria-checked="false"] .ap-more-mark { color: var(--wa-muted); }

    /* One tool row, the Menus tab's: Cards or Board, then the chips. */
    .ap-surface { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
    /* The chips drop to a line of their own when less than 320px is left
       beside the view switch, as on a phone, where they had squeezed to a
       sliver between the switch and the amber chip. */
    .ap-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; min-width: 0; }
    .ap-tools .bd-view { padding: 3px; border-radius: 11px; }
    .ap-tools .bd-view-opt { height: 28px; padding: 0 11px; border-radius: 8px; font-size: 12.5px; }
    .ap-tools .bd-view-opt.on { background: light-dark(#d2eee7, #28443f); color: light-dark(#14594a, #b7f6e4); }
    .ap-tabs { flex: 1 1 320px; min-width: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    /* The amber "not on a device" chip goes under them when the chips
       would keep less than 300px. */
    .ap-chips {
      flex: 1 1 300px; min-width: 0; display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none;
      -webkit-mask: linear-gradient(90deg, #000 92%, transparent); mask: linear-gradient(90deg, #000 92%, transparent);
    }
    .ap-chips::-webkit-scrollbar { display: none; }
    .ap-chip {
      flex: none; display: inline-flex; align-items: center; gap: 7px; height: 32px; padding: 0 12px 0 10px; border-radius: 999px;
      border: 1px solid var(--wa-line); background: var(--wa-card); color: var(--wa-muted);
      font: inherit; font-size: 12.5px; white-space: nowrap; cursor: pointer;
    }
    .ap-chip:hover:not(.on) { background: var(--wa-hover); }
    .ap-chip:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .ap-chip-dot { width: 9px; height: 9px; border-radius: 50%; background: var(--dc, var(--wa-muted)); }
    .ap-chip-n { font-weight: 500; color: var(--wa-muted); font-variant-numeric: tabular-nums; }
    .ap-chip.on { background: light-dark(#d2eee7, #28443f); border-color: transparent; color: light-dark(#14594a, #b7f6e4); font-weight: 600; }
    .ap-chip.on .ap-chip-n { color: inherit; opacity: .8; }
    .ap-chip.amber { border-color: var(--wa-amber-line); color: var(--wa-amber); }
    .ap-chip.amber.on { background: var(--wa-amber-bg); border-color: var(--wa-amber-line); }
    .ap-body { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
    .ap-foot-line { margin: 0; font-size: 12px; color: var(--wa-muted); }

    /* The cards, the Menus tab's: the page on a dotted ground, then the
       name and the tile count, then the devices as dots and a chevron. The
       whole card opens it. Every well is one height, so the rows line up. */
    .ap-grid { grid-template-columns: repeat(auto-fill, minmax(min(228px, 100%), 1fr)); gap: 16px; }
    .ap-card {
      --md-ring: var(--wa-card);
      gap: 0; padding: 0; overflow: visible; border-radius: 20px; cursor: pointer;
    }
    .ap-card.none { border-style: dashed; }
    .ap-well {
      position: relative; display: grid; place-items: start center; height: 264px; padding: 16px 0 0; overflow: hidden;
      border-radius: 19px 19px 0 0; border-bottom: 1px solid var(--wa-line);
      background:
        radial-gradient(circle, color-mix(in srgb, var(--wa-ink) 9%, transparent) .8px, transparent 1px) center / 16px 16px,
        radial-gradient(ellipse at 50% 30%, var(--wa-card), var(--wa-bg) 80%);
    }
    .ap-grid.differ .ap-well { height: auto; min-height: 264px; padding-bottom: 16px; }
    .ap-well .ap-thumb { display: grid; place-items: start center; width: 100%; padding: 0 12px; border-radius: 0; background: none; overflow: visible; cursor: inherit; }
    .ap-well .ap-pic:not(.ap-pic-phone) { border-radius: 14px; box-shadow: 0 0 0 1px var(--wa-line-strong), 0 12px 24px rgb(0 0 0 / .28); }
    .ap-tag {
      position: absolute; z-index: 2; left: 10px; top: 10px; display: flex; align-items: center; height: 22px; max-width: calc(100% - 96px);
      padding: 0 8px; border-radius: 7px; border: 1px solid var(--wa-line);
      background: color-mix(in srgb, var(--wa-card) 90%, transparent); color: var(--wa-muted);
      font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .ap-well-acts { position: absolute; z-index: 2; right: 10px; bottom: 10px; display: inline-flex; gap: 4px; }
    .ap-meta { display: grid; gap: 7px; padding: 11px 14px 12px; min-width: 0; }
    .ap-name-row { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .ap-card .ap-open .ap-name { font-size: 14.5px; font-weight: 620; letter-spacing: -.01em; }
    .ap-card .ap-open .ap-detail { font-size: 12px; }
    .ap-card:not(.picking):hover .ap-open .ap-name { text-decoration: underline; text-underline-offset: 2px; }
    .ap-on-w { position: relative; display: flex; align-items: center; gap: 8px; min-width: 0; }
    .ap-on {
      display: inline-flex; align-items: center; gap: 8px; min-width: 0; height: 26px; margin: 0 0 0 -6px; padding: 0 8px 0 6px;
      border: 0; border-radius: 999px; background: none; color: var(--wa-muted); font: inherit; font-size: 12.5px; cursor: pointer;
    }
    .ap-card:not(.picking) .ap-on:hover, .ap-on.open { background: var(--wa-hover); }
    .ap-on:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .ap-on-t { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ap-on-t.none { color: var(--wa-amber); }
    .ap-on-note { display: inline-flex; color: var(--wa-need); }
    .ap-on-note.ok { color: var(--wa-muted); }
    .ap-on-note svg { width: 13px; height: 13px; }
    .ap-go { margin-left: auto; display: inline-flex; color: var(--wa-muted); }
    .ap-go svg { width: 14px; height: 14px; }
    .ap-pop { position: absolute; z-index: 8; left: -8px; top: calc(100% + 6px); cursor: default; }
    .ap-card.over { z-index: 6; }
    .ap-ask-w { padding: 0 12px 12px; cursor: default; }
    /* iPhone or Watch (the page editor's mock): one big switch before the
       chips of that kind's devices. The view switch goes to the end. */
    .ap-kinds { flex: none; display: inline-flex; gap: 2px; padding: 3px; border-radius: 12px; background: var(--wa-field); box-shadow: inset 0 0 0 1px var(--wa-line-strong); }
    .ap-kind-opt {
      display: inline-flex; align-items: center; gap: 8px; height: 36px; padding: 0 18px; border: 0; border-radius: 9px; cursor: pointer;
      background: none; color: var(--wa-muted); font: inherit; font-size: 14.5px; font-weight: 560;
    }
    .ap-kind-opt svg { width: 16px; height: 16px; }
    .ap-kind-opt small { font-size: 12.5px; font-weight: 500; opacity: .7; font-variant-numeric: tabular-nums; }
    .ap-kind-opt:hover:not(.on) { color: var(--wa-ink); }
    .ap-kind-opt.on { background: var(--wa-ink); color: var(--wa-bg); }
    .ap-kind-opt:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .ap-tools.by-kind > .ap-tabs { order: 1; }
    .ap-tools.by-kind > .bd-view { order: 2; margin-left: auto; }
    .ap-tools.by-kind > .bd-view ~ .bd-view { order: 3; margin-left: 0; }
    /* What a home sees once after its pages for both kinds became two. */
    .ap-split {
      display: flex; align-items: center; gap: 10px; padding: 9px 8px 9px 14px; border-radius: 11px; font-size: 13px;
      background: var(--wa-card); border: 1px solid var(--wa-line-strong);
    }
    .ap-split span { flex: 1; min-width: 0; }
    .ap-split-x { flex: none; display: inline-grid; place-items: center; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 8px; background: none; color: var(--wa-muted); cursor: pointer; }
    .ap-split-x:hover { background: var(--wa-hover); color: var(--wa-ink); }
    .ap-split-x:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .ap-split-x svg { width: 13px; height: 13px; }

    /* A page's card (the page editor's mock): the name over a short dark
       well, then where it is shown, ··· and Edit. */
    .ap-grid.pages { grid-template-columns: repeat(auto-fill, minmax(min(204px, 100%), 1fr)); gap: 12px; align-items: stretch; }
    .ap-card.page { padding: 11px; gap: 8px; border-radius: 14px; }
    .ap-card.page .ap-open { width: 100%; }
    .ap-card.page .ap-well { height: 206px; padding: 10px 0 0; border: 0; border-radius: 12px; background: light-dark(#e3e6ea, #0a0b0d); }
    .ap-card.page .ap-well .ap-thumb { padding: 0; }
    .ap-card.page .ap-pic-phone, .ap-card.page .ap-pic-phone .lr-pic { border-radius: 14px 14px 0 0; }
    /* A watch's page in its case, which goes on past the well. */
    .ap-card.page .ap-well.watch .ap-thumb {
      width: auto; min-height: 240px; align-content: start; padding: 14px 8px 0; border-radius: 28px; background: #000; box-shadow: 0 0 0 4px light-dark(#b9bec6, #26292f);
    }
    .ap-card.page .ap-well.watch .ap-pic { border-radius: 12px 12px 0 0; box-shadow: none; }
    .ap-card.page .ap-well-acts { right: 8px; bottom: 8px; }
    .ap-card.page .ap-meta { display: flex; align-items: center; gap: 4px; padding: 0; margin-top: auto; }
    .ap-card.page .ap-on-w { flex: 1 1 auto; }
    .ap-card.page .ap-on { margin: 0 0 0 -6px; padding: 0 6px; max-width: 100%; }
    .ap-card.page .ap-ask-w { padding: 0; }
    .ap-menu-w { position: relative; flex: none; }
    .ap-menu { display: inline-grid; place-items: center; width: 28px; height: 26px; padding: 0; border: 0; border-radius: 999px; background: none; color: var(--wa-muted); cursor: pointer; }
    .ap-menu:hover, .ap-menu.on { background: var(--wa-hover); color: var(--wa-ink); }
    .ap-menu:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .ap-menu svg { width: 15px; height: 15px; }
    .ap-edit { flex: none; height: 26px; padding: 0 2px 0 4px; border: 0; background: none; color: var(--wa-accent); font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; }
    .ap-card.page:hover .ap-edit { text-decoration: underline; text-underline-offset: 2px; }
    /* A phone: the head's search takes the line, and a card's list of
       devices opens from the right. */
    @media (max-width: 640px) {
      .ap-head-acts { flex: 1 1 100%; }
      .ap-search { flex: 1 1 auto; }
      .ap-grid { gap: 10px; }
      .ap-pop { left: auto; right: -8px; }
      .pk-bar { padding: 8px 10px; }
      /* Two page cards beside each other, the switch across the line. */
      .ap-grid.pages { grid-template-columns: repeat(auto-fill, minmax(min(158px, 100%), 1fr)); }
      .ap-card.page { padding: 9px; }
      .ap-card.page .ap-meta { gap: 0; }
      .ap-card.page .ap-on { margin-left: -4px; padding: 0 4px; font-size: 12px; }
      .ap-menu { width: 24px; }
      .ap-kinds { flex: 1 1 100%; }
      .ap-kind-opt { flex: 1 1 0; justify-content: center; padding: 0 8px; }
      .ap-tools.by-kind > .bd-view { margin-left: 0; }
      /* A card is narrower than what it opens: a list and a menu take the
         grid's width, right under the words or the ··· they open from. */
      .ap-grid.pages { position: relative; }
      .ap-card.page.over, .ap-card.page.over .ap-on-w, .ap-card.page.over .ap-menu-w { position: static; }
      .ap-card.page .ap-pop, .ap-card.page .ap-more-pop { left: 0; right: 0; top: auto; width: auto; max-width: none; align-self: flex-start; margin-top: 32px; }
      .ap-card.page .ap-menu-w { display: flex; }
    }
  `]}};w([I({attribute:!1})],f.prototype,"kind",2),w([I({attribute:!1})],f.prototype,"owners",2),w([I({attribute:!1})],f.prototype,"ownersReady",2),w([I({attribute:!1})],f.prototype,"phones",2),w([I({attribute:!1})],f.prototype,"icons",2),w([I({attribute:!1})],f.prototype,"iconsTick",2),w([I({attribute:!1})],f.prototype,"onOpenLibrary",2),w([I({attribute:!1})],f.prototype,"focusOwner",2),w([I({attribute:!1})],f.prototype,"onFocus",2),w([I({attribute:!1})],f.prototype,"onOpenScreen",2),w([I({type:Boolean,reflect:!0})],f.prototype,"embedded",2),w([I({attribute:!1})],f.prototype,"searchText",2),w([$()],f.prototype,"search",2),w([$()],f.prototype,"newForm",2),w([$()],f.prototype,"pageForm",2),w([$()],f.prototype,"copyForm",2),w([$()],f.prototype,"shareForm",2),w([$()],f.prototype,"moreOpen",2),w([$()],f.prototype,"devicesOpen",2),w([$()],f.prototype,"cardMenu",2),w([$()],f.prototype,"selecting",2),w([$()],f.prototype,"selected",2),w([$()],f.prototype,"asking",2),w([$()],f.prototype,"bulkBusy",2),w([$()],f.prototype,"itemAsk",2),w([$()],f.prototype,"bulkNote",2),w([$()],f.prototype,"tickNotes",2),w([$()],f.prototype,"untickAsk",2),w([$()],f.prototype,"picksBusy",2),w([$()],f.prototype,"picksNote",2),w([$()],f.prototype,"orderAsked",2),w([$()],f.prototype,"hiddenAsked",2),w([$()],f.prototype,"dragId",2),w([$()],f.prototype,"overId",2),w([$()],f.prototype,"freeFacts",2),w([$()],f.prototype,"saved",2);customElements.get("wa-all-pages")||customElements.define("wa-all-pages",f);export{f as WaAllPages,ka as pageCrop,Sr as resetPagesListForTest};
