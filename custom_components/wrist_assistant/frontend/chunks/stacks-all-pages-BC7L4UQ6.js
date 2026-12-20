import{b as In}from"./stacks-chunk-RNMLL5MI.js";import{a as Zn,b as ei}from"./stacks-chunk-ROHWA3YI.js";import{b as Ae,c as zn,e as Un}from"./stacks-chunk-3O44DAAN.js";import{i as Nn,l as Tn}from"./stacks-chunk-5A4BHB5M.js";import{Q as F,R as Gn,S as oe,T as Yn,U as Xn,V as Be,X as Jn,Y as He,Z as Qn,e as jn,f as qn}from"./stacks-chunk-BJEX7ZRC.js";import{d as ke}from"./stacks-chunk-QYK5HUJB.js";import{b as Et,d as Rt,g as Ot}from"./stacks-chunk-5U25SPQG.js";import{a as zt,b as Ut,c as jt,d as C,e as ie,f as qt,g as Ne,h as Gt,i as Yt,j as Xt,k as Jt,l as Qt,m as Te,n as De,o as Zt,p as en,q as tn,r as nn,s as sn,t as an}from"./stacks-chunk-6JK6H6PZ.js";import{a as Mt,b as Se,c as cn}from"./stacks-chunk-KXHAFSMA.js";import{c as pn}from"./stacks-chunk-KQT7SFLZ.js";import{c as Ie,d as _t}from"./stacks-chunk-DFWBPPBX.js";import{a as rn,b as on,c as dn}from"./stacks-chunk-HSHIZILK.js";import{a as k,b as se,c as ln,d as Le,e as hn,f as un,g as mn,h as ae,i as z,j as gn,l as Fe,m as Ce,n as fn,o as wn,p as kn,q as Ee,r as Re,s as bn,t as vn,u as yn,v as xn,w as $n,x as Pn,y as Sn,z as Oe}from"./stacks-chunk-W36FU2J3.js";import"./stacks-chunk-VKY2EUYS.js";import"./stacks-chunk-TGO65QZ4.js";import{Ab as Wt,Fb as Kt,Kb as Vt,gb as At,jb as Bt,vb as Ht}from"./stacks-chunk-DIQYEUD4.js";import{d as ye,e as ee}from"./stacks-chunk-POXXWOUX.js";import{b as xe,c as $e,d as ne}from"./stacks-chunk-WMCGDCZ5.js";import"./stacks-chunk-GY3BVZI3.js";import"./stacks-chunk-U2GV6UTM.js";import"./stacks-chunk-K42A42ML.js";import"./stacks-chunk-DGCIQ6YU.js";import"./stacks-chunk-CPKA4TEP.js";import{e as Lt}from"./stacks-chunk-YXJRCRUM.js";import"./stacks-chunk-5EDMOSBP.js";import"./stacks-chunk-L4LDNTZL.js";import{c as Ct}from"./stacks-chunk-L44XPTSD.js";import{b as Tt,c as Dt}from"./stacks-chunk-JJVSXK62.js";import{e as Ft}from"./stacks-chunk-F6LCAHO7.js";import{Fa as St}from"./stacks-chunk-Y6XISHBC.js";import{A as _e,b as re,c as Me,d as Dn,e as Ln,f as Fn,g as Cn,h as En,i as Rn,j as On,k as Mn,l as _n,m as An,o as Bn,p as Hn,q as Wn,x as Kn,y as Vn}from"./stacks-chunk-4IHIG2PO.js";import{c as Pe,h as It,i as Nt}from"./stacks-chunk-TPATGUX6.js";import"./stacks-chunk-ESWEEX5E.js";import"./stacks-chunk-RDSI64NK.js";import"./stacks-chunk-DUR4YLOP.js";import{N as kt,z as wt}from"./stacks-chunk-ROCT4X7K.js";import{c as te,d as xt,e as $t,f as Pt}from"./stacks-chunk-WOH5U5MK.js";import{t as ft}from"./stacks-chunk-OZ7FR3IS.js";import{g as be,j as ve,k as bt,l as vt,z as yt}from"./stacks-chunk-XIPKEBKO.js";import{b as T,c as y}from"./stacks-chunk-UK2AYF3U.js";import"./stacks-chunk-PGF7ZN5Z.js";import{j as M}from"./stacks-chunk-S63FUCRY.js";import{Ag as Ze,jh as x,ph as et,ze as Y}from"./stacks-chunk-JGBKPPQW.js";import"./stacks-chunk-X35GUN2V.js";import{X as w,_ as D,da as ut,fa as mt,ma as gt,na as V,w as ht,x as we}from"./stacks-chunk-HDWPNRZ6.js";import{a as tt,c as nt,d as B,f as J,g as ue,h as it,i as st,j as at,k as rt,l as ot}from"./stacks-chunk-6TY273J3.js";import"./stacks-chunk-PBCX5HXW.js";import{H as fe,f as lt,g as K}from"./stacks-chunk-4S7IR54J.js";import{Jc as pt,e as Qe,ec as X,gd as ct,id as me,jd as ge,l as N,tc as dt,uc as Q,vc as H,wc as Z,zc as W}from"./stacks-chunk-A45KXFMD.js";import"./stacks-chunk-ZW5EQ4ZX.js";import"./stacks-chunk-2TBAHZZT.js";import{b as O,f as c,i as h,l as Je}from"./stacks-chunk-LCNNL3CX.js";import{a as g}from"./stacks-chunk-DQGJDYAS.js";function Vi(s){return s==="status_pages"?"Which devices have this status page?":"Which devices show this page?"}var zi="Ticks save at once, with Undo.";function ti(s){let p=Vi(s.kind);return c`<div class="md-list ap-dev-list" role="group" aria-label=${p} @click=${e=>e.stopPropagation()}>
    <span class="md-q">${p}</span>
    ${s.rows.length===0?c`<span class="md-none">No watch or phone has connected yet.</span>`:h}
    ${s.rows.map(e=>{let t=e.next===void 0;return c`<button type="button" class="md-row ${e.on?"on":""} ${t?"off":""}" role="checkbox"
        aria-checked=${e.on?"true":"false"} aria-disabled=${t?"true":"false"} data-owner=${e.ownerId}
        title=${e.title} style=${e.color===void 0?h:`--c:${e.color}`}
        @click=${()=>{e.next!==void 0&&s.onPick(e.ownerId,e.next)}}>
        <span class="md-box" aria-hidden="true">${e.on?c`<svg viewBox="0 0 16 16"><path d="M3.6 8.4l2.9 2.9 5.9-6.5"/></svg>`:h}</span>
        <i class="md-dot" aria-hidden="true"></i>
        <span class="md-name">${e.name}</span>
        ${e.busy?c`<small class="md-side">Saving…</small>`:c`${e.hidden?c`<small class="md-side">hidden</small>`:h}${e.skips===void 0?h:c`<small class="md-side warn" title=${e.skips.title}>${e.skips.text}</small>`}`}
      </button>`})}
    ${s.ask===void 0?h:It(s.ask)}
    ${s.note===void 0?h:s.noteKind==="ok"?c`<span class="md-note ok" role="status">${s.note}</span>`:c`<span class="md-note" role="alert">${s.note}</span>`}
    <span class="md-foot">${zi}</span>
  </div>`}var ni=O`
  .ap-dev-list .md-side + .md-side { margin-left: 6px; }
  .ap-dev-list .md-side.warn { color: var(--wa-need); }
  .ap-dev-list .md-note.ok { color: var(--wa-muted); }
  .ap-dev-list .lt-ask { margin: 6px 4px 0; }
`;function Ui(s,p,e){return`${s} ${s===1?p:e}`}function ii(s,p){let e=new Set(s);return e.has(p)?e.delete(p):e.add(p),e}function si(s,p,e,t){let n=new Set(s),i=p.indexOf(t),a=e===void 0?-1:p.indexOf(e);if(i<0)return n;if(a<0)return n.add(t),n;for(let r=Math.min(a,i);r<=Math.max(a,i);r++)n.add(p[r]);return n}function ai(s,p){return new Set([...s,...p])}function ri(s,p){let e=new Set(p);return new Set([...s].filter(t=>!e.has(t)))}function oi(s,p){let e=new Set(p);return new Set([...s].filter(t=>e.has(t)))}function S(s){return s.id.toUpperCase()}function de(s,p,e){let n={kind:s[0]?.kind??"pages",items:[],kept:[],devices:[]},i=new Set;for(let a of s){let r=p.filter(o=>a.owners.some(l=>w(l,o.ownerId))).map(o=>o.ownerId),d=r.filter(o=>e(o,a.kind));if(d.length>0){n.kept.push({name:a.name,dirty:d});continue}n.items.push({id:a.id,name:a.name,owners:[...a.owners]});for(let o of r)i.add(o)}return n.devices=p.map(a=>a.ownerId).filter(a=>i.has(a)),n}var U=(s,p)=>s.find(e=>w(e.ownerId,p))?.name??"a device";function We(s,p){let e=s.items.length,t=e===1?"it":"them",n=`Delete ${e} ${k(s.kind,e)}?`,i=s.devices.map(d=>U(p,d)),a=s.kind==="status_pages"?`with the tiles and menu slots that open ${t}`:`with the tiles, menu slots and complication taps that open ${t}`,r=[i.length===0?`${e===1?"It is":"They are"} on no device yet. ${ve}`:`${e===1?"It comes":"They come"} off ${B(i)}, ${a}. ${ve}`];for(let d of s.kept){let o=d.dirty.map(l=>U(p,l));r.push(`${d.name} stays: ${B(o)} ${o.length===1?"has":"have"} unsaved edits.`)}return{title:n,body:r.join(" ")}}async function di(s,p,e,t){let n={kind:p.kind,gone:[],kept:p.kept.map(a=>({...a,dirty:[...a.dirty]})),failed:[],stuck:[],taps:[]},i=new Map;for(let[a,r]of p.items.entries()){t?.(`Deleting ${r.name} (${a+1} of ${p.items.length})\u2026`);let d=await s.delete(p.kind,r.id);if(!d.ok){n.failed.push({name:r.name,text:d.text});continue}n.gone.push(r.name);for(let o of d.reply.link_failures??[]){let l=o.name??U(e,o.owner);n.stuck.includes(l)||n.stuck.push(l)}for(let o of r.owners)i.set(o,[...i.get(o)??[],r.id])}if(p.kind==="pages")for(let[a,r]of i){t?.(`Clearing complication taps on ${U(e,a)}\u2026`);let d=!1;try{d=await s.clearTaps(a,r)}catch{d=!1}d||n.taps.push(U(e,a))}return n}function Ke(s){let p=i=>`${i} ${k(s.kind,i)}`,e=[];s.gone.length>0&&e.push(`Deleted ${s.gone.length===1?s.gone[0]:p(s.gone.length)}.`);let t=e.length>0,n=!1;for(let i of s.kept)n=!0,e.push(`Kept ${i.name}: a device that has it has unsaved edits. Save or discard them first.`);for(let i of s.failed)n=!0,e.push(`Not deleted: ${i.name}. ${i.text}`);return s.stuck.length>0&&(n=!0,e.push(`Could not take ${s.gone.length===1?"it":"them"} off ${B(s.stuck)}.`)),s.taps.length>0&&(n=!0,e.push(`Could not clear the complication taps that opened ${s.gone.length===1?"it":"them"} on ${B(s.taps)}. Change those by hand.`)),!t&&!n?{kind:"ok",text:"Nothing was deleted."}:{kind:n?t?"warn":"err":"ok",text:e.join(" ")}}function pi(s,p){return Ui(p,k(s),k(s,2))}function pe(s,p){return Q(s).filter(e=>pt(e,p)&&!ct(s,e,p)).length}function ji(s){return W(s)?!1:!me(s)||pe(s,"watch")>0||pe(s,"iphone")>0}function Ve(s,p){let e=n=>["watch","iphone"].filter(i=>n.some(a=>a.kind===i)),t=e(p.filter(n=>s.some(i=>w(i,n.ownerId))));return t.length>0?t:e(p)}function ze(s,p){return p!==void 0&&s.includes(p)?p:s[0]??"watch"}var ci=s=>`${s} ${s===1?"tile":"tiles"}`;function li(s,p,e){let t=new Set(e.map(r=>r.kind)),n=new Set(e.filter(r=>p.some(d=>w(d,r.ownerId))).map(r=>r.kind));if(t.size>1&&n.size===1)return n.has("watch")?"Watch only":N("iPhone only","Phone only");if(W(s))return;let i=pe(s,"watch");if(i>0)return`${ci(i)} off on the watch`;let a=pe(s,"iphone");return a>0?`${ci(a)} off on the ${N("iPhone","phone")}`:me(s)?void 0:N("iPhone arranged differently","Phone arranged differently")}var Ue="Screens differ";function hi(s,p){return s==="all"||ji(p)}function ui(){return`Every page is arranged the same on the watch and the ${N("iPhone","phone")}.`}function mi(){return`Watch and ${N("iPhone","phone")} can now be arranged apart. Nothing has changed on your devices.`}var gi="wa-pages-two-screens-card-dismissed";function fi(s){if(s!==void 0)return s;try{return globalThis.localStorage}catch{return}}var wi=!1;function ki(s){if(wi)return!0;try{return fi(s)?.getItem(gi)==="1"}catch{return!1}}function bi(s){wi=!0;try{fi(s)?.setItem(gi,"1")}catch{}}function yi(s,p){if(p===s.start)return s;let{ticksBeforePaste:e,ticksHint:t,...n}=s;return p==="shared"?{...n,start:p,owners:[],ticksBeforePaste:{owners:s.owners,...t===void 0?{}:{hint:t}}}:s.start==="shared"&&e!==void 0&&s.owners.length===0?{...n,start:p,owners:e.owners,...e.hint===void 0?{}:{ticksHint:e.hint}}:{...n,start:p,...t===void 0?{}:{ticksHint:t}}}var qi="dialog.lib-new-page",Gi=new Set(["light","switch","input_boolean","fan","cover","lock","climate","media_player","scene","script"]);function Yi(s){let p=new Set;for(let e of Object.keys(s?.states??{})){if(!xi(s,e))continue;let t=ke(s,e);t!==void 0&&p.add(t)}return Object.entries(s?.areas??{}).filter(([e])=>p.has(e)).map(([e,t])=>({id:e,name:typeof t?.name=="string"&&t.name.trim()!==""?t.name.trim():e})).sort((e,t)=>e.name.localeCompare(t.name))}function xi(s,p){let e=s?.entities?.[p];return e?.hidden!==!0&&(e?.entity_category??null)===null}function _(s,p){let e={controls:[],more:[]};if(p===void 0)return e;for(let[n,i]of Object.entries(s?.states??{})){if(!xi(s,n)||ke(s,n)!==p)continue;let a=i?.attributes?.friendly_name,r=typeof a=="string"&&a.trim()!==""?a.trim():n,d=n.slice(0,n.indexOf("."));(Gi.has(d)?e.controls:e.more).push({entityId:n,name:r})}let t=(n,i)=>n.name.localeCompare(i.name)||n.entityId.localeCompare(i.entityId);return e.controls.sort(t),e.more.sort(t),e}function j(s,p){let e=[...p.controls,...p.more].map(t=>t.entityId);return s.picked===void 0?p.controls.map(t=>t.entityId):e.filter(t=>s.picked.includes(t))}function $i(s,p,e,t){let n=j(s,p),i=t?[...n.filter(d=>d!==e),e]:n.filter(d=>d!==e),{note:a,...r}=s;return{...r,picked:i}}var Pi="wa-new-page-devices",je;function Si(s){try{let p=(s??globalThis.localStorage)?.getItem(Pi),e=p?JSON.parse(p):void 0;if(Array.isArray(e))return e.filter(t=>typeof t=="string")}catch{}return je===void 0?void 0:[...je]}function Ii(s,p){je=[...s];try{(p??globalThis.localStorage)?.setItem(Pi,JSON.stringify(s))}catch{}}function Ni(s,p,e){let t=s.filter(n=>e?.(n.ownerId)!==!0);return p===void 0?t.map(n=>n.ownerId):t.filter(n=>p.some(i=>w(i,n.ownerId))).map(n=>n.ownerId)}var Ti="Ticked like your last new page.",Di="Ticked for the watch you just paired.";function qe(s,p,e){return{name:s,busy:!1,owners:p,start:"empty",...e===void 0?{}:{ticksHint:e}}}function Li(s,p,e,t){let n=t?p.filter(i=>w(i.ownerId,e)||s.owners.some(a=>w(a,i.ownerId))).map(i=>i.ownerId):s.owners.filter(i=>!w(i,e));return{...s,owners:n}}function q(s,p){if(s.name.trim()==="")return"Type a name to start.";if(s.start==="room"){if(s.areaId===void 0)return"Pick a room.";if(j(s,_(p.hass,s.areaId)).length===0)return"Tick something in the room."}if(s.start==="page"&&(s.fromPage===void 0||!p.pages.some(e=>w(H(e),s.fromPage))))return"Pick a page to start from.";if(s.start==="map"&&p.mapFloorId===void 0)return p.mapRefusal??"No rooms on the map yet. Draw them on the Home map tab, or scan them with HouseLit on an iPhone Pro or iPad Pro.";if(s.start==="shared"){let e=C(s.shared??"");if(!e.ok)return e.error}}function Fi(s,p,e){if(q(s,p)!==void 0)return;let t=s.name.trim(),n=e.toUpperCase();if(s.start==="map")return{schemaVersion:1,pages:[ne(n,t,p.mapFloorId)]};if(s.start==="shared"){let r=C(s.shared??"");return r.ok?{schemaVersion:1,pages:[fe(Yt(r.share,s.sharedPicks??{}),n,t)]}:void 0}if(s.start==="page"){let r=p.pages.find(d=>w(H(d),s.fromPage));return{schemaVersion:1,pages:[fe(r,n,t)]}}let i={schemaVersion:1,pages:[K(n,t)]};if(s.start!=="room")return i;let a={states:p.hass?.states??{},...p.hass?.entities===void 0?{}:{entities:p.hass.entities}};for(let r of j(s,_(p.hass,s.areaId)))i=kt(i,n,{kind:"entity",...wt(a,r)},{last:!0}).document;return i}function Xi(s,p,e){let t=q(s,p);if(t!==void 0)return t;let n=s.name.trim(),i=e.filter(r=>s.owners.some(d=>w(d,r.ownerId))),a=i.length===0?"on no device yet. Tick a device any time.":i.length===1?`on ${i[0].name}.`:`on ${i.length} devices.`;if(s.start==="room"){let r=j(s,_(p.hass,s.areaId)).length;return`${n}, ${r} ${r===1?"tile":"tiles"}, ${a}`}if(s.start==="shared"){let r=C(s.shared??""),d=r.ok?Ne(r.share,p.hass?.states??{}).tiles:0;return`${n}, ${d} ${d===1?"tile":"tiles"}, ${a}`}return`${n}, ${s.start==="map"?"a map page":"a page"} ${a}`}var Ji={empty:"Empty",room:"From a room",page:"From a page",map:"Home map",shared:"Paste a page"};function vi(s,p){switch(s){case"empty":return"Add tiles yourself.";case"room":return"A tile for each thing in a room you tick.";case"page":return"A copy of a page's tiles, to change on its own.";case"map":return p??"On the iPhone the whole page is your home's live map. The watch shows it as one tile.";case"shared":return"A page someone shared with you."}}function Qi(s){return s==="room"?"home":s==="page"?"duplicate":s==="map"?"place":s==="shared"?"paste":"grid"}function Ci(s,p,e,t,n){return c`<label class="np-check" title=${n??h}>
    <input type="checkbox" .checked=${M(s)} ?disabled=${e} @change=${i=>t(i.target.checked)} />
    <span>${p}</span>
  </label>`}function Zi(s,p,e){let t=(n,i)=>{let a=p.devices.filter(r=>r.kind===n);return a.length===0?h:c`<div class="np-group" role="group" aria-label=${i}>
      <span class="np-kind">${x(n==="iphone"?"phone":"watch")}<span>${i}</span></span>
      ${a.map(r=>{let d=p.locked?.(r.ownerId);return Ci(s.owners.some(o=>w(o,r.ownerId)),r.name,s.busy||d!==void 0,o=>e.onDevice(r.ownerId,o),d)})}
    </div>`};return c`<div class="np-devices">${t("watch","Watches")}${t("iphone",N("iPhones","Phones"))}</div>`}function es(s,p,e){let t=Yi(p.hass);if(t.length===0)return c`<p class="np-none">No room in Home Assistant has anything in it yet. Give your devices an area there first.</p>`;let n=_(p.hass,s.areaId),i=new Set(j(s,n)),a=r=>r.map(d=>Ci(i.has(d.entityId),d.name,s.busy,o=>e.onEntity(d.entityId,o),d.entityId));return c`<label class="np-area"><span>Room</span>
      <select ?disabled=${s.busy} @change=${r=>e.onArea(r.target.value)}>
        <option value="" ?selected=${s.areaId===void 0} disabled>Pick a room</option>
        ${t.map(r=>c`<option value=${r.id} ?selected=${r.id===s.areaId}>${r.name}</option>`)}
      </select></label>
    ${s.areaId===void 0?h:c`<div class="np-room">
      ${n.controls.length===0?c`<p class="np-none">Nothing to tap in this room.</p>`:a(n.controls)}
      ${n.more.length===0?h:c`<p class="np-more">More in this room</p>${a(n.more)}`}
    </div>`}`}function ts(s,p,e){return p.pages.length===0?c`<p class="np-none">Your home has no page to start from yet.</p>`:c`<label class="np-area"><span>Page</span>
    <select ?disabled=${s.busy} @change=${t=>e.onFromPage(t.target.value)}>
      <option value="" ?selected=${s.fromPage===void 0} disabled>Pick a page</option>
      ${p.pages.map(t=>c`<option value=${H(t)} ?selected=${s.fromPage!==void 0&&w(s.fromPage,H(t))}>${Z(t)}</option>`)}
    </select></label>`}function ns(s,p,e,t){let n=s.name===""?s.entityId:`${s.name} (${s.entityId})`;return c`<label class="np-miss" title=${s.entityId}>
    <span class="np-miss-n">${n}</span>
    <select ?disabled=${e.busy} aria-label=${`Use for ${n}`} @change=${i=>t.onSharedPick(s.entityId,i.target.value)}>
      <option value="" ?selected=${p===""}>Leave it (shows as missing)</option>
      ${s.choices.map(i=>c`<option value=${i.entityId} ?selected=${i.entityId===p}>${i.name}</option>`)}
    </select>
  </label>`}function is(s,p,e){let t=s.shared??"",n=t.trim()===""?void 0:C(t),i=p.hass?.states??{},a=n?.ok===!0?ie(n.share,i):[],r=d=>{let o=d.target,l=o.files?.[0];o.value="",l!==void 0&&l.text().then(u=>e.onShared(u))};return c`<textarea class="np-paste" spellcheck="false" placeholder="Paste the shared page here" aria-label="Shared page text"
      .value=${M(t)} ?disabled=${s.busy} @input=${d=>e.onShared(d.target.value)}></textarea>
    <div class="np-paste-row">
      <label class="lib-new-btn np-file">Open a file…<input type="file" accept=".json,application/json,text/plain" hidden ?disabled=${s.busy} @change=${r} /></label>
      ${n===void 0?c`<span class="np-none">In Pages, a page's ··· has Share page.</span>`:n.ok?c`<span class="np-none">${Gt(Ne(n.share,i))}</span>`:c`<span class="np-none np-bad">${n.error}</span>`}
    </div>
    ${a.length===0?h:c`<div class="np-room np-misses">
      ${a.map(d=>ns(d,s.sharedPicks?.[d.entityId]??"",s,e))}
    </div>`}`}function Ei(s,p,e){let t=q(s,p),n=["empty","room","page","shared","map"];return c`<dialog class="new-dialog lib-new lib-new-page" aria-label="New page" @close=${()=>e.onClose()}
    @cancel=${i=>{i.preventDefault(),s.busy||e.onClose()}}>
    <form class="lib-new-form" @submit=${i=>{i.preventDefault(),t===void 0&&!s.busy&&e.onMake()}}>
      <div class="new-head">
        <h2>New page</h2>
        <span class="spacer"></span>
        <button type="button" class="icon lib-new-x" title="Cancel" aria-label="Cancel" ?disabled=${s.busy} @click=${()=>e.onClose()}>${x("close")}</button>
      </div>
      <div class="new-body">
        <section class="new-step step-name">
          <div class="new-step-head"><span class="new-step-title">Name</span></div>
          <input type="text" class="new-name" .value=${M(s.name)} maxlength="80" autofocus aria-label="New page name"
            ?disabled=${s.busy} @input=${i=>e.onName(i.target.value)} />
        </section>
        ${p.devices.length===0?h:c`<section class="new-step np-step">
          <div class="new-step-head"><span class="new-step-title">Show on</span>${s.ticksHint===void 0?h:c`<span class="new-step-hint">${s.ticksHint}</span>`}</div>
          ${Zi(s,p,e)}
          ${p.waitOuts??h}
        </section>`}
        <section class="new-step np-step">
          <div class="new-step-head"><span class="new-step-title">Start</span></div>
          <div class="np-starts" role="radiogroup" aria-label="Start">
            ${n.map(i=>{let a=s.start===i,r=i==="map"&&p.mapFloorId===void 0;return c`<button type="button" class="np-start ${a?"on":""}" role="radio" aria-checked=${a?"true":"false"}
                data-start=${i} ?disabled=${s.busy||r} title=${vi(i,p.mapRefusal)} @click=${()=>e.onStart(i)}>
                ${x(Qi(i))}<span class="np-start-t">${Ji[i]}${i==="map"?St("ALPHA"):h}</span>
                <span class="np-start-n">${vi(i,i==="map"?p.mapRefusal:void 0)}</span>
              </button>`})}
          </div>
          ${s.start==="room"?es(s,p,e):s.start==="page"?ts(s,p,e):s.start==="shared"?is(s,p,e):h}
        </section>
        ${s.note===void 0?h:c`<p class="lt-line ${s.note.kind}" role="status">${s.note.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count">${Xi(s,p,p.devices)}</span>
        <button type="button" class="lib-new-btn" ?disabled=${s.busy} @click=${()=>e.onClose()}>Cancel</button>
        <button type="submit" class="lib-new-btn primary" ?disabled=${t!==void 0||s.busy} title=${t??"Make the page"}>${s.busy?"Making\u2026":"Create"}</button>
      </div>
    </form>
  </dialog>`}function Ge(s){let p=s?.querySelector?.(qi);p&&(!p.open&&typeof p.showModal=="function"&&p.showModal(),p.querySelector("input.new-name")?.select())}var Ri=O`
  .lib-new .new-step.np-step { background: none; }
  .np-devices { display: flex; flex-wrap: wrap; gap: 6px 24px; }
  .np-group { display: flex; flex-direction: column; gap: 3px; min-width: 160px; }
  .np-kind { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; font-weight: 600; color: var(--wa-muted); }
  .np-kind svg { width: 13px; height: 13px; }
  .np-check { display: flex; align-items: center; gap: 8px; font-size: 13px; padding: 2px 0 2px 2px; cursor: pointer; }
  .np-check input { margin: 0; accent-color: var(--wa-accent); }
  .np-starts { display: grid; grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); gap: 6px; }
  .np-start {
    display: flex; flex-direction: column; align-items: flex-start; gap: 3px; padding: 8px 9px; text-align: left; cursor: pointer;
    font: inherit; border-radius: 12px; border: 1px solid var(--wa-line); background: var(--wa-raised, var(--wa-card)); color: var(--wa-muted);
  }
  .np-start svg { width: 18px; height: 18px; }
  .np-start:hover:not(:disabled) { border-color: var(--wa-line-strong); color: var(--wa-ink); }
  .np-start:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .np-start.on { border-color: var(--wa-accent); background: var(--wa-sel-bg); box-shadow: 0 0 0 2px var(--wa-sel-ring); color: var(--wa-ink); }
  .np-start:disabled { opacity: .5; cursor: default; }
  .np-start-t { display: inline-flex; align-items: center; gap: 5px; font-size: 12.5px; font-weight: 600; color: var(--wa-ink); }
  .np-start-n { font-size: 10.5px; line-height: 1.3; }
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
`;var ce=200,G=232,ss=120,as=80,rs=172,os=116,Oi=190,Mi=G,_i=6,R=ft.screen;function Ai(s,p,e,t=R){if(W(s))return{top:0,height:t.height};let n=At(Bt(s,p),t),i=[...n.tiles,...Kt(s,t,{states:p})];if(i.length===0)return{top:0,height:t.height};let r=Ht(s,1,n.topInset,e)!==h?0:Math.max(0,n.topInset+Math.min(...i.map(o=>o.y))-_i),d=n.topInset+Math.max(...i.map(o=>o.y+o.height))+_i;return{top:r,height:Math.max(1,d-r)}}var ds=2e3,Ye=44,Bi=28,Wi={pages:"wrist-assistant-panel.all-pages.v2",status_pages:"wrist-assistant-panel.all-status-pages.v2"};function E(s){return["watch","iphone"].filter(p=>s.some(e=>e.kind===p))}var Xe=new Map;function Ki(s){let p=Xe.get(s);if(p!==void 0)return p;let e={view:"cards"};try{let t=window.localStorage.getItem(Wi[s]);(t?JSON.parse(t):{}).view==="board"&&(e.view="board")}catch{}return Xe.set(s,e),e}function ps(s,p){let e={...Ki(s),...p};Xe.set(s,e);try{window.localStorage.setItem(Wi[s],JSON.stringify(e))}catch{}}var A=(s,p="pages")=>(p==="status_pages"?In(s)?.dirty:pn(s)?.dirty)??!1,Hi=(s,p)=>`${s}|${p.toUpperCase()}`,m=class extends Je{constructor(){super(...arguments);this.kind="pages";this.owners=[];this.ownersReady=!1;this.phones=!1;this.iconsTick=0;this.embedded=!1;this.searchText="";this.search="";this.screensFilter="all";this.cardPicks=new Map;this.moreOpen=!1;this.selecting=!1;this.selected=new Set;this.asking=!1;this.tickNotes=new Map;this.picksBusy=!1;this.hiddenAsked=new Map;this.freeFacts=new Map;this.saved=!1;this.hassDrawnAt=0;this.kindSeq=0;this.freeAsked=new Set;this.lib=new yt(this,()=>this.hassNow,()=>this.devices.map(e=>e.ownerId));this.photoTick=0;this.photos=new cn(()=>this.hassNow,()=>{this.photoTick+=1,this.requestUpdate()});this.photoUrl=e=>this.photos.url(e);this.photoSize=e=>this.photos.size(e);this.photoGlow=e=>this.photos.glow(e);this.photoOn=e=>this.photos.onUrl(e);this.photoOnMask=e=>this.photos.onMask(e);this.onWindowPointerDown=e=>{if(this.devicesOpen===void 0&&!this.moreOpen)return;let t=e.composedPath(),n=i=>t.some(a=>a instanceof HTMLElement&&a.classList.contains(i));this.devicesOpen!==void 0&&!n("ap-on-w")&&(this.devicesOpen=void 0),this.moreOpen&&!n("ap-more-w")&&(this.moreOpen=!1)};this.roomy=new En(this);this.colorsFor=Dt();this.colorOf=e=>Tt(this.colorsFor(this.owners),e);this.onKeyDown=e=>{e.key==="Escape"&&(this.devicesOpen!==void 0?(e.preventDefault(),this.devicesOpen=void 0):this.moreOpen?(e.preventDefault(),this.moreOpen=!1):this.itemAsk!==void 0?(e.preventDefault(),this.itemAsk=void 0):this.asking&&this.bulkBusy===void 0?(e.preventDefault(),this.asking=!1):this.selecting&&this.bulkBusy===void 0&&(e.preventDefault(),this.endSelect()))}}get hass(){return this.hassNow}set hass(e){let t=this.hassNow===void 0;this.hassNow=e;let n=Date.now();(t||n-this.hassDrawnAt>=ds)&&(this.hassDrawnAt=n,this.requestUpdate())}connectedCallback(){super.connectedCallback(),window.addEventListener("keydown",this.onKeyDown),window.addEventListener("pointerdown",this.onWindowPointerDown,!0)}disconnectedCallback(){super.disconnectedCallback(),window.removeEventListener("keydown",this.onKeyDown),window.removeEventListener("pointerdown",this.onWindowPointerDown,!0),clearTimeout(this.savedTimer)}willUpdate(e){if(e.has("kind")&&e.get("kind")!==void 0&&this.kindChanged(),e.has("focusOwner")&&(this.view==="board"&&this.focusOwner!==void 0?this.endSelect(!0):this.pruneSelected()),this.embedded&&e.has("searchText")&&(this.search=this.searchText),this.kind==="pages")for(let t of this.devices)this.freeAsked.has(t.ownerId)||this.readFree(t.ownerId);this.openNewPageAsked()}openNewPageAsked(){if(this.embedded||this.kind!=="pages"&&this.kind!=="status_pages")return;let e=Jn(this.kind);if(e===void 0)return;let t=this.lib.readState;if(t==="failed"||t==="unsupported"){He();return}let n=this.lib.library,i=this.devices.find(a=>w(a.ownerId,e));if(!(n===void 0||i===void 0)){if(He(),this.kind==="status_pages"||!this.mayMake||this.waiting(n).has(i.ownerId)){this.newPage(i);return}this.pageForm=qe(this.nextCardName(),[i.ownerId],Di),this.updateComplete.then(()=>Ge(this.renderRoot))}}kindChanged(){this.kindSeq++,this.search="",this.endSelect(!0),this.newForm=void 0,this.pageForm=void 0,this.copyForm=void 0,this.screensFilter="all",this.moreOpen=!1,this.devicesOpen=void 0,this.picksNote=void 0,this.tickNotes=new Map,this.untickAsk=void 0}get filter(){return gn(this.focusOwner,this.devices)}filterDevice(){let e=this.filter;return e===z?void 0:this.devices.find(t=>t.ownerId===e)}get view(){return this.embedded||Xn(this.kind,this.filterDevice()?.ownerId)?"board":Ln(this.kind,Ki(this.kind).view)}get devices(){return tt(this.owners,this.phones)}waiting(e){let t=new Map;for(let n of this.devices)t.set(n.ownerId,{held:mt(e,n.ownerId,this.kind),free:!1});return rt(this.owners,t)}setFocus(e){e!==void 0&&this.endSelect(!0),this.picksNote=void 0,Be(this.kind,e),this.onFocus?.(e)}setView(e){Fn(this.kind,e),ps(this.kind,{view:e}),e==="cards"&&Be(this.kind,void 0),this.requestUpdate()}pickTab(e){Yn(this.kind,e===F),this.onFocus?.(e===z||e===F?void 0:e),this.pruneSelected(),this.requestUpdate()}currentTab(){return this.filterDevice()?.ownerId??(oe(this.kind)?F:z)}renderTabs(e,t){let n=this.currentTab(),i=D(e,this.kind),a=Gn({devices:t,current:n,total:i.length,countOf:o=>V(e,o,this.kind),shelved:i.filter(o=>o.owners.length===0).length}),r=(o,l,u,f="")=>{let b=o===n,$=o===z||o===F?void 0:this.colorOf(o);return c`<button type="button" role="tab" class="ap-chip ${f} ${b?"on":""}" id=${`pk-tab-${o}`} data-tab=${o}
        aria-selected=${b?"true":"false"} aria-controls="pk-tabpanel" style=${$===void 0?h:`--dc:${$}`}
        @click=${()=>this.pickTab(o)}>${$===void 0?h:c`<i class="ap-chip-dot" aria-hidden="true"></i>`}<span class="ap-chip-name">${l}</span>${u===void 0?h:c`<b class="ap-chip-n">${u}</b>`}</button>`},d=a.find(o=>o.key===F);return c`<div class="ap-tabs" role="tablist" aria-label="Devices">
      <div class="ap-chips">${a.filter(o=>o.key!==F).map(o=>r(o.key,o.label,o.count))}</div>
      ${d===void 0?h:r(F,`${d.count} not on a device`,void 0,"amber")}
    </div>`}flashSaved(){clearTimeout(this.savedTimer),this.saved=!0,this.savedTimer=setTimeout(()=>{this.saved=!1},Cn)}setSearch(e){this.search=e,this.pruneSelected()}async newPage(e){let t=this.hassNow,n=this.lib.store;if(t===void 0||n===void 0||this.picksBusy)return;this.newForm=void 0;let i=this.kind;if(A(e.ownerId,i)){this.picksNote={kind:"warn",text:ee(i,e.name)};return}let a=Pt(this.owners,this.lib.library,e.ownerId,i);if(!a.go){this.picksNote=a.note===void 0?void 0:{kind:"warn",text:`Not made on ${e.name}. ${a.note}`};return}let r=Y(),d=this.nextCardName(),o=i==="status_pages"?we(d,r):K(r,d);this.picksBusy=!0,this.picksNote=void 0;let l=!1;try{let u=await ye(Se(t),e.ownerId,i,{add:o});l=u.ok&&u.changed,u.ok||(this.picksNote={kind:"err",text:`Not made on ${e.name}. ${u.message}`})}catch(u){this.picksNote={kind:"err",text:X(u).message}}await n.refresh(),this.picksBusy=!1,l&&this.onOpenLibrary?.(i,r,e.ownerId)}get mayMake(){return this.hassNow?.user?.is_admin===!0}toggleNew(){if(!(this.newForm?.busy||this.pageForm?.busy)){if(this.newForm!==void 0||this.pageForm!==void 0){this.newForm=void 0,this.pageForm=void 0;return}if(this.kind==="pages"){let e=this.lib.library,t=e===void 0?new Set:this.waiting(e),n=Si();this.pageForm=qe(this.nextCardName(),Ni(this.devices,n,i=>t.has(i)),n===void 0?void 0:Ti),this.updateComplete.then(()=>Ge(this.renderRoot));return}this.newForm={name:this.nextCardName(),busy:!1,preview:E(this.devices)[0]},this.updateComplete.then(()=>on(this.renderRoot))}}pageSheetContext(){let e=this.lib.library,t=this.homeMapDoc(),n=xe(t),i=$e(t),a=e===void 0?[]:D(e,"pages").map(r=>r.item);return{...this.hassNow===void 0?{}:{hass:this.hassNow},pages:a,...n===void 0?{}:{mapFloorId:n},...i===void 0?{}:{mapRefusal:i}}}async makePage(){let e=this.pageForm,t=this.lib.store;if(e===void 0||e.busy||t===void 0)return;let n=this.pageSheetContext(),i=q(e,n);if(i!==void 0){this.pageForm={...e,note:{kind:"warn",text:e.name.trim()===""?`Give the ${k(this.kind)} a name.`:i}};return}let a=Fi(e,n,Y());if(a===void 0||!xt(this.owners,this.lib.library,e.owners,"pages"))return;let{note:r,...d}=e;this.pageForm={...d,busy:!0};let o=await t.createItem("pages",a);if(!o.ok){this.pageForm={...e,busy:!1,note:{kind:"err",text:`Not made. ${o.text}`}};return}e.start!=="shared"&&Ii(e.owners);for(let u of e.owners)await t.pick(u,"pages",o.reply.id,!0);this.pageForm=void 0;let l=this.devices.find(u=>e.owners.some(f=>w(f,u.ownerId)));_e(l?.kind??E(this.devices)[0]??"watch"),this.onOpenLibrary?.("pages",o.reply.id)}openCopy(e,t=[]){e.kind==="pages"&&(this.copyForm=Zt(e.id,e.name,De(e.owners,this.devices),t),this.updateComplete.then(()=>an(this.renderRoot)))}openShare(e){if(e.kind!=="pages")return;let t=e.item,n=this.hassNow?.states??{};this.shareForm={name:e.name,text:Ut(t,n),fileName:jt(t),entities:zt(t,i=>Object.hasOwn(n,i)).length},this.updateComplete.then(()=>Jt(this.renderRoot))}pastedPage(e,t){let n=C(t);if(!n.ok)return{...e,shared:t};let i=this.hassNow?.states??{},a={...qt(ie(n.share,i)),...e.sharedPicks??{}},r=e.name.trim()===""||e.name===this.nextCardName()?Z(n.share.page):e.name;return{...e,shared:t,sharedPicks:a,name:r}}copyHolders(e){let t=this.lib.library,n=t===void 0?void 0:D(t,"pages").find(i=>w(i.id,e.itemId));return De(n?.owners??[],this.devices)}async makeCopy(){let e=this.copyForm,t=this.lib.store;if(e===void 0||e.busy||t===void 0)return;let n=this.copyHolders(e);this.copyForm={...e,busy:!0};let i=await tn(t,e,n,this.devices);this.copyForm?.itemId===e.itemId&&(this.copyForm=i)}renderCopy(e){let t=this.copyHolders(e);return nn(e,t,{onTick:(n,i)=>{this.copyForm!==void 0&&(this.copyForm=en(this.copyForm,t,n,i))},onName:n=>{this.copyForm!==void 0&&(this.copyForm={...this.copyForm,copyName:n,named:!0})},onMake:()=>{this.makeCopy()},onOpen:n=>{this.copyForm=void 0,this.onOpenLibrary?.("pages",n)},onClose:()=>{this.copyForm?.busy||(this.copyForm=void 0)}})}renderPageSheet(e,t){let n=this.lib.library,i=n===void 0?new Set:this.waiting(n),a=d=>{this.pageForm=d},r=this.pageSheetContext();return Ei(e,{...r,devices:t,locked:d=>{if(!i.has(d))return;let o=t.find(l=>l.ownerId===d);return J(o?.appVersion,o?.phoneMoves)},waitOuts:n===void 0?h:te(this.hassNow,this.owners,n,"pages")},{onName:d=>a({...e,name:d}),onDevice:(d,o)=>a(Li(e,t,d,o)),onStart:d=>a(yi(e,d)),onArea:d=>{let{picked:o,...l}=e;a({...l,areaId:d})},onEntity:(d,o)=>a($i(e,_(r.hass,e.areaId),d,o)),onFromPage:d=>a({...e,fromPage:d}),onShared:d=>a(this.pastedPage(e,d)),onSharedPick:(d,o)=>a({...e,sharedPicks:{...e.sharedPicks??{},[d]:o}}),onMake:()=>{this.makePage()},onClose:()=>{e.busy||(this.pageForm=void 0)}})}nextCardName(){let e=this.lib.library,t=e===void 0?[]:D(e,this.kind).map(n=>n.item);return this.kind==="status_pages"?ht({schemaVersion:1,statusPages:t}):lt({schemaVersion:1,pages:t})}async makeCard(){let e=this.newForm,t=this.lib.store;if(e===void 0||e.busy||t===void 0)return;let n=e.name.trim();if(n===""){this.newForm={...e,note:{kind:"warn",text:`Give the ${k(this.kind)} a name.`}};return}let{note:i,...a}=e;this.newForm={...a,busy:!0};let r=Y(),d=e.mapPage===!0?xe(this.homeMapDoc()):void 0,o=this.kind==="status_pages"?{schemaVersion:1,statusPages:[we(n,r)]}:{schemaVersion:1,pages:[d===void 0?K(r,n):ne(r,n,d)]},l=await t.createItem(this.kind,o);if(!l.ok){this.newForm={...e,busy:!1,note:{kind:"err",text:`Not made. ${l.text}`}};return}this.newForm=void 0,_e(e.preview??E(this.devices)[0]??"watch"),this.onOpenLibrary?.(this.kind,l.reply.id)}open(e){this.onOpenLibrary?.(e.kind,e.id,this.focusOwner)}async tick(e,t,n){let i=this.lib.store;if(i===void 0||n&&!$t(this.owners,this.lib.library,t,e.kind))return;this.dropTickNote(S(e)),this.untickAsk=void 0;let a={item:e.name,device:this.devices.find(b=>b.ownerId===t)?.name??"the device"};if(!n){this.untickAsk=await _t(this.hassNow,i,t,e.kind,e.id,a);return}let r=S(e);if(!(await Ie(this.hassNow,i,t,e.kind,e.id,!0,a,{onUndone:()=>this.dropTickNote(r)})).ok||e.kind!=="pages")return;let o=await this.readFree(t),l=this.lib.library,u=this.devices.find(b=>b.ownerId===t)?.name;if(!o||l===void 0||u===void 0||V(l,t,"pages")<2)return;let f=ot([u]);f!==void 0&&(this.tickNotes=new Map(this.tickNotes).set(r,{kind:"ok",text:f}))}async untickNow(e){let t=this.lib.store;if(this.untickAsk=void 0,t===void 0)return;let n=S({id:e.itemId}),i=await Ie(this.hassNow,t,e.ownerId,e.kind,e.itemId,!1,e.names,{onUndone:()=>this.dropTickNote(n)});i.note!==void 0&&(this.tickNotes=new Map(this.tickNotes).set(n,i.note))}dropTickNote(e){if(!this.tickNotes.has(e))return;let t=new Map(this.tickNotes);t.delete(e),this.tickNotes=t}async readFree(e){let t=this.hassNow;if(t===void 0)return!1;this.freeAsked.add(e);try{let i=(await Ze(t,e,"pages")).multiple_pages===!1;return this.freeFacts.get(e)!==i&&(this.freeFacts=new Map(this.freeFacts).set(e,i)),i}catch{return this.freeFacts.get(e)??!1}}async changePicks(e,t,n){let i=this.hassNow,a=this.lib.store;if(i===void 0||a===void 0||this.picksBusy)return;let r=this.kind;if(A(e.ownerId,r)){this.picksNote={kind:"warn",text:ee(r,e.name)};return}let d=this.kindSeq,o="hidden"in t,l=Hi(e.ownerId,t.id);this.picksBusy=!0,this.picksNote=void 0,o?this.hiddenAsked=new Map(this.hiddenAsked).set(l,t.hidden):n!==void 0&&(this.orderAsked={ownerId:e.ownerId,kind:r,ids:kn(n,t.id,t.before)});let u=this.orderAsked,f;try{let b=await ye(Se(i),e.ownerId,r,t);b.ok&&this.flashSaved(),b.ok||(f={kind:"err",text:`${o?"Not changed":"Not moved"} on ${e.name}: ${b.message.replace(/\.$/,"")}.`})}catch(b){f={kind:"err",text:X(b).message}}if(await a.refresh(),this.picksBusy=!1,o){let b=new Map(this.hiddenAsked);b.delete(l),this.hiddenAsked=b}else this.orderAsked===u&&(this.orderAsked=void 0);d===this.kindSeq&&(this.picksNote=f)}shownNow(){let e=this.lib.library;return e===void 0?[]:this.shownOf(e)}onTab(e){if(this.view==="cards"){let t=this.filterDevice();if(t!==void 0)return Ce(e,t,this.kind,this.search).picks.map(n=>n.entry);if(oe(this.kind))return Fe(e,this.kind,this.search).filter(n=>n.owners.length===0)}return Fe(e,this.kind,this.search)}shownOf(e){let t=this.onTab(e);return this.kind!=="pages"||this.screensFilter==="all"?t:t.filter(n=>hi(this.screensFilter,n.item))}emptyHere(e){if(this.kind==="pages"&&this.screensFilter!=="all"&&this.search.trim()==="")return ui();if(this.view==="cards"&&this.search.trim()===""){let t=this.filterDevice(),n=k(this.kind,2),i=this.lib.library;if(t!==void 0)return i!==void 0&&this.waiting(i).has(t.ownerId)?ue(n,t.name,t.appVersion,t.phoneMoves):`No ${n} on ${t.name} yet.`;if(oe(this.kind))return`Every ${k(this.kind)} is on a device.`}return Oe(e,this.search,this.kind)}pickedItems(){return this.shownNow().filter(e=>this.selected.has(S(e)))}pruneSelected(){this.selected.size!==0&&(this.selected=oi(this.selected,this.shownNow().map(S)))}startSelect(){this.selecting=!0,this.itemAsk=void 0,this.bulkNote=void 0}endSelect(e=!1){this.bulkBusy!==void 0&&!e||(this.selecting=!1,this.selected=new Set,this.anchor=void 0,this.asking=!1,this.bulkNote=void 0)}cardClick(e,t){let n=e.metaKey||e.ctrlKey;if(!this.selecting&&!n){this.open(t);return}e.preventDefault(),e.stopPropagation(),this.pick(t,e.shiftKey&&this.selecting&&!n)}pick(e,t){if(this.bulkBusy!==void 0)return;this.selecting||this.startSelect();let n=S(e);this.selected=t?si(this.selected,this.shownNow().map(S),this.anchor,n):ii(this.selected,n),this.anchor=n,this.bulkNote=void 0,this.selected.size===0&&(this.asking=!1)}selectShown(e){if(this.bulkBusy!==void 0)return;let t=this.shownNow().map(S);this.selected=e?ai(this.selected,t):ri(this.selected,t),this.bulkNote=void 0,this.selected.size===0&&(this.asking=!1)}toggleAsk(){this.bulkBusy===void 0&&(this.asking=!this.asking,this.bulkNote=void 0,this.asking&&this.updateComplete.then(()=>{this.renderRoot.querySelector?.(".pk-bar .pk-bar-cancel")?.focus()}))}runDelete(){let e=this.pickedItems();e.length!==0&&(this.asking=!1,this.anchor=void 0,this.deleteEntries(e),this.pruneSelected())}deleteEntries(e){let t=this.hassNow,n=this.lib.store;if(t===void 0||n===void 0||this.bulkBusy!==void 0)return;let i=this.devices,a=de(e,i,A),r=Ke({kind:a.kind,gone:[],kept:a.kept,failed:[],stuck:[],taps:[]});if(this.bulkNote=a.kept.length>0?r:void 0,a.items.length===0)return;let d=a.items.length;vt({text:`Deleted ${d===1?a.items[0].name:pi(a.kind,d)}.`,hide:a.items.map(o=>bt(a.kind,o.id)),send:async()=>{let o;try{o=Ke(await di(Mt(t),{...a,kept:[]},i))}catch(l){o={kind:"err",text:X(l).message}}return await n.refresh(),o.kind==="ok"?void 0:o.text}})}renderItemDelete(e,t){return c`<button type="button" class=${t} title=${`Delete ${e.name}`} aria-label=${`Delete ${e.name}`}
      ?disabled=${this.bulkBusy!==void 0}
      @click=${n=>{n.stopPropagation(),this.itemAsk=S(e)}}>${x("delete")}</button>`}renderItemAsk(e,t,n){let i=de([e],t,A),a=We(i,t),r=()=>{this.itemAsk=void 0},d=()=>{r(),this.deleteEntries([e])},o=n!==void 0&&e.owners.some(u=>w(u,n.ownerId))&&e.owners.some(u=>!w(u,n.ownerId))?n:void 0,l=i.items.length>0;return c`<div class="ap-ask" role="alertdialog" aria-label=${`Delete ${e.name}?`} @click=${u=>u.stopPropagation()}>
      <span><b>Delete ${e.name}?</b> ${a.body}</span>
      <span class="ap-ask-acts">
        ${l?o===void 0?c`<button type="button" class="ap-ask-btn danger" @click=${d}>Really delete</button>`:c`<button type="button" class="ap-ask-btn danger" title=${`Take it off ${o.name} only`}
              @click=${()=>{r(),this.tick(e,o.ownerId,!1)}}>${Kn}</button>
            <button type="button" class="ap-ask-btn danger" title="Delete it on every device" @click=${d}>${Vn}</button>`:h}
        <button type="button" class="ap-ask-btn" @click=${r}>${l?"Cancel":"Close"}</button>
      </span>
    </div>`}render(){let e=this.devices;if(e.length===0&&!this.ownersReady)return c`<div class="ap-page"><div class="ap-wrap"><p class="ap-empty">Loading…</p></div></div>`;if(this.embedded)return this.renderEmbedded();let t=this.kind,n=this.lib.library,i=this.lib.readState,a=this.filterDevice(),r=k(t,2),d=this.view,o=n===void 0?i==="unsupported"?be:i==="failed"?this.lib.store?.readError??"Could not read the library.":`Reading the ${r}\u2026`:hn(D(n,t).length,t),l=n!==void 0&&i==="failed";return c`<div class="ap-page"><div class="ap-wrap">
      <div class="ap-head">
        <div class="ap-head-text">
          <h1>${Le(t)}</h1>
          <p class="ap-lead">${o}</p>
        </div>
        <div class="ap-head-acts">
          ${this.renderSearch()}
          ${this.renderMore(n,a,d)}
          ${e.length===0?h:this.renderNew(a,e)}
        </div>
      </div>
      ${this.renderTwoScreensCard(n)}
      ${this.newForm===void 0?h:this.renderNewDialog(this.newForm,e)}
      ${this.pageForm===void 0?h:this.renderPageSheet(this.pageForm,e)}
      ${this.copyForm===void 0?h:this.renderCopy(this.copyForm)}
      ${this.shareForm===void 0?h:Xt(this.shareForm,{onSaid:u=>{this.shareForm!==void 0&&(this.shareForm={...this.shareForm,...u===void 0?{}:{said:u}})},onClose:()=>{this.shareForm=void 0}})}
      ${l?c`<p class="ap-warn" role="status">Could not read the library again: ${this.lib.store?.readError??""} It shows as last read.</p>`:h}
      ${n===void 0?h:te(this.hassNow,this.owners,n,t)}
      <div class="ap-surface ${d==="board"?"on-board":"on-cards"}" role="region" aria-label=${`Your ${r}`}>
        ${this.renderTools(n,e,d)}
        ${this.selecting&&d!=="board"?this.renderBar(e):h}
        <div class="ap-body" id=${d==="cards"?"pk-tabpanel":h} role=${d==="cards"?"tabpanel":h}>
          ${n===void 0?c`<p class="ap-empty">${o}</p>`:d==="cards"?c`${this.renderPicksNote()}${this.renderAll(n,e)}`:a!==void 0?this.renderFocus(n,Ce(n,a,t,this.search),e):this.renderBoardAll(n,e)}
        </div>
        <p class="ap-foot-line">${mn(t,a,this.selecting&&(a===void 0||d==="cards"),d)}</p>
      </div>
    </div></div>`}renderTwoScreensCard(e){return this.kind!=="pages"||e===void 0||D(e,"pages").length===0||ki()?h:c`<p class="ap-tip" role="note">
      ${x("info")}<span>${mi()}</span>
      <button type="button" class="ap-tip-x" title="Dismiss" aria-label="Dismiss"
        @click=${()=>{bi(),this.requestUpdate()}}>Got it</button>
    </p>`}renderEmbedded(){let e=this.lib.library,t=this.devices,n=k(this.kind,2),i=this.lib.readState;if(e===void 0){let r=i==="unsupported"?be:i==="failed"?this.lib.store?.readError??"Could not read the library.":`Reading the ${n}\u2026`;return c`<p class="ap-empty">${r}</p>`}if(t.length===0)return c`<p class="ap-empty">No device can have ${n}.</p>`;let a=D(e,this.kind).length===0?c`<p class="ap-empty">No ${n} yet.</p>`:this.renderBoardAll(e,t);return c`${this.saved?c`<span class="bd-saved ap-embed-saved" role="status">${x("check")}<span>Saved</span></span>`:h}${te(this.hassNow,this.owners,e,this.kind)}${a}`}renderAll(e,t){let n=this.renderEmptyLibrary(e,t);if(n!==void 0)return n;let i=this.shownOf(e);if(i.length===0)return c`<p class="ap-empty">${this.emptyHere(t)}</p>`;let a=this.waiting(e);return c`<div class="ap-grid ${this.comparingScreens()?"differ":""}" role="list">${i.map(r=>this.renderCard(e,r,t,a))}</div>`}renderEmptyLibrary(e,t){if(t.length===0||D(e,this.kind).length>0)return;let n=this.mayMake,i=n?void 0:this.filterDevice(),a=this.waiting(e),r=a.size>0;return c`<div class="ap-empty-lib">${jn(this.kind==="pages"?"pages":"status-pages",{note:c`<p class="ap-empty-note">${un(this.kind,n,i?.name)}</p>
        ${r?c`<p class="ap-empty-wait">${it(k(this.kind,2),st(t,a),at(t,a))}</p>`:h}`,actions:n?c`<button type="button" class="ap-new-btn" ?disabled=${this.newForm?.busy===!0} @click=${()=>this.toggleNew()}>
        ${x("plus")}<span>New ${k(this.kind)}</span></button>`:i!==void 0?c`<button type="button" class="ap-new-btn" ?disabled=${this.picksBusy||this.lib.library===void 0} @click=${()=>{this.newPage(i)}}>
        ${x("plus")}<span>New ${k(this.kind)}</span></button>`:h})}</div>`}renderTools(e,t,n){let i=k(this.kind,2),a=this.kind==="pages"&&this.screensFilter==="differ"&&(this.filterDevice()===void 0||n==="cards");return c`<div class="ap-tools">
      ${Rn(n,r=>this.setView(r),i)}
      ${n==="board"?On(Me(),r=>{Dn(r),this.requestUpdate()}):h}
      ${a?c`<button type="button" class="ap-chip ap-filter-chip on" data-filter="differ"
        title=${`Showing only the pages the watch and the ${N("iPhone","phone")} arrange apart. Click to show every page.`}
        @click=${()=>this.setScreensFilter("all")}><span class="ap-chip-name">${Ue}</span>${x("close")}</button>`:h}
      ${this.saved?c`<span class="bd-saved" role="status">${x("check")}<span>Saved</span></span>`:h}
      ${n==="cards"&&e!==void 0&&t.length>0?this.renderTabs(e,t):h}
    </div>`}renderSearch(){return c`<label class="pk-search ap-search">
      ${x("search")}
      <input type="search" class="pk-search-input" .value=${this.search} placeholder="Search by name" aria-label=${`Search ${k(this.kind,2)}`}
        @input=${e=>this.setSearch(e.target.value)} />
    </label>`}setScreensFilter(e){this.screensFilter=e,this.pruneSelected()}renderMore(e,t,n){if(!(t===void 0||n==="cards"))return h;let a=this.moreOpen,r=this.selecting,d=this.bulkBusy!==void 0,o=k(this.kind,2),l=()=>{this.moreOpen=!1},u=(f,b,$)=>c`<button type="button" class="ap-more-row" role="menuitemradio"
      aria-checked=${this.screensFilter===f?"true":"false"} data-filter=${f} title=${$}
      @click=${()=>{l(),this.setScreensFilter(f)}}>
      <span class="ap-more-mark" aria-hidden="true">${this.screensFilter===f?x("check"):h}</span><span>${b}</span></button>`;return c`<span class="ap-more-w">
      <button type="button" class="ap-more-btn ${a||r||this.screensFilter!=="all"?"on":""}" aria-haspopup="menu" aria-expanded=${a?"true":"false"}
        title="More: Multi select${this.kind==="pages"?" and which pages show":""}" aria-label="More"
        @click=${()=>{this.moreOpen=!a}}>${x("more")}</button>
      ${a?c`<div class="ap-more-pop" role="menu" aria-label="More">
        <button type="button" class="ap-more-row" role="menuitemcheckbox" aria-checked=${r?"true":"false"}
          title=${r?`Back to opening one ${k(this.kind)} at a time`:`Pick several ${o} to delete together`}
          ?disabled=${d||e===void 0}
          @click=${()=>{l(),r?this.endSelect():this.startSelect()}}>
          <span class="ap-more-mark" aria-hidden="true">${r?x("check"):x("checklist")}</span><span>Multi select</span></button>
        ${this.kind==="pages"?c`<span class="ap-more-sep" aria-hidden="true"></span>
          <span class="ap-more-q">Show</span>
          ${u("all","All pages","Every page")}
          ${u("differ",Ue,`The pages the watch and the ${N("iPhone","phone")} arrange apart, or with a tile off on one`)}`:h}
      </div>`:h}
    </span>`}renderNew(e,t){let n=`New ${k(this.kind)}`;if(e!==void 0)return c`<div class="ap-new">
        <button type="button" class="ap-new-btn" title=${`Add ${se(this.kind)} on ${e.name}`}
          ?disabled=${this.picksBusy||this.lib.library===void 0} @click=${()=>{this.newPage(e)}}>
          ${x("plus")}<span>${n}</span></button>
      </div>`;let i=this.mayMake,a=this.newForm!==void 0||this.pageForm!==void 0;return c`<div class="ap-new">
      <button type="button" class="ap-new-btn ${a?"on":""}" aria-expanded=${a?"true":"false"}
        ?disabled=${!i||this.newForm?.busy===!0||this.pageForm?.busy===!0}
        title=${i?`Make ${se(this.kind)} no device has yet`:ln(this.kind)}
        @click=${()=>this.toggleNew()}>
        ${x("plus")}<span>${n}</span></button>
    </div>`}renderNewDialog(e,t){let n=$e(this.homeMapDoc());return rn(this.kind,e,E(t),{onName:i=>{this.newForm={...e,name:i}},onPreview:i=>{this.newForm={...e,preview:i}},onMapPage:i=>{this.newForm={...e,mapPage:i}},onMake:()=>{this.makeCard()},onClose:()=>{e.busy||(this.newForm=void 0)}},this.kind==="pages"?n===void 0?{}:{refusal:n}:void 0)}homeMapDoc(){return et(this.hassNow,()=>this.requestUpdate())?.doc}ticksInput(e,t,n,i){let a=this.lib.store,r=S(t),d=a?.noteFor(t.kind,t.id),o=d===void 0?this.tickNotes.get(r):{kind:"warn",text:d},l=this.untickAsk,u=l!==void 0&&l.kind===t.kind&&w(l.itemId,t.id)?l:void 0,f=this.hassNow?.user?.is_admin,b=t.kind==="pages"?Ct(t.item):[];return{library:e,kind:t.kind,itemId:t.id,devices:n,colorOf:this.colorOf,skips:b,...a===void 0?{}:{pending:a.pending},...o===void 0?{}:{note:o.text,noteKind:o.kind},...u===void 0?{}:{ask:{ownerId:u.ownerId,text:u.text,onRemove:()=>{this.untickNow(u)},onCancel:()=>{this.untickAsk=void 0}}},...f===void 0?{}:{admin:f},locked:$=>{let I=ut(e,$,t.kind,t.id);if(I&&A($,t.kind))return ee(t.kind,n.find(P=>P.ownerId===$)?.name??"This device");if(!I&&i.has($)){let P=n.find(v=>v.ownerId===$);return J(P?.appVersion,P?.phoneMoves)}}}}renderCardDevices(e,t,n,i){let a=S(t),r=this.ticksInput(e,t,n,i),d=!this.selecting&&(this.devicesOpen===a||r.ask!==void 0),o=Et(t.owners,n);return c`<div class="ap-on-w">
      <button type="button" class="ap-on ${d?"open":""}" aria-expanded=${d?"true":"false"}
        title=${`Which devices ${t.kind==="status_pages"?"have":"show"} ${t.name}`} tabindex=${this.selecting?"-1":"0"}
        @click=${l=>{this.selecting||(l.stopPropagation(),this.devicesOpen=d?void 0:a,d&&(this.untickAsk=void 0))}}>
        ${Rt(t.owners,this.colorOf)}
        <span class="ap-on-t ${t.owners.length===0?"none":""}">${o}</span>
        ${r.note===void 0?h:c`<span class="ap-on-note ${r.noteKind??"warn"}" title=${r.note}>${x("info")}</span>`}
      </button>
      <span class="ap-go" aria-hidden="true">${x("right")}</span>
      ${d?c`<div class="ap-pop" @click=${l=>l.stopPropagation()}>
        ${ti({kind:t.kind==="status_pages"?"status_pages":"pages",rows:Pe(r),...r.ask===void 0?{}:{ask:r.ask},...r.note===void 0?{}:{note:r.note},...r.noteKind===void 0?{}:{noteKind:r.noteKind},onPick:(l,u)=>{this.tick(t,l,u)}})}
      </div>`:h}
    </div>`}renderCard(e,t,n,i){let a=this.selecting,r=S(t),d=a&&this.selected.has(r),o=this.filterDevice()??Ee(t,n),l=this.openTitle(t),u=!a&&this.itemAsk===r,f=t.owners.length===0,b=this.screensLineOf(t,n),$=this.devicesOpen===r||this.untickAsk!==void 0&&w(this.untickAsk.itemId,t.id)&&this.untickAsk.kind===t.kind;return c`<div class="ap-card ${f?"none":""} ${a?"picking":""} ${d?"picked":""} ${u?"asking":""} ${$?"over":""}"
      role="listitem" data-card=${r} title=${l} @click=${I=>this.cardClick(I,t)}>
      <div class="ap-well">
        <div class="ap-thumb" aria-hidden="true">
          ${t.kind==="status_pages"?this.renderStatusThumb(t):this.renderCardPictures(e,t,o,n)}
        </div>
        ${b===void 0?h:c`<span class="ap-tag ap-screens">${b}</span>`}
        ${t.kind==="status_pages"?h:this.renderCardScreenIcons(t,n)}
        ${a?h:c`<span class="ap-well-acts">
          ${t.kind!=="pages"?h:this.renderCopyButton(t)}
          ${this.renderItemDelete(t,"ap-del")}
        </span>`}
      </div>
      <div class="ap-meta">
        <div class="ap-name-row">
          ${a?c`<input type="checkbox" class="pk-card-pick" .checked=${M(d)} ?disabled=${this.bulkBusy!==void 0}
            aria-label=${l}
            @click=${I=>{I.stopPropagation(),this.pick(t,I.shiftKey)}} />`:h}
          <button type="button" class="ap-open" title=${l} tabindex=${a?"-1":"0"}>
            <b class="ap-name">${t.name}</b>
            <small class="ap-detail">${ae(t)}</small>
          </button>
        </div>
        ${this.renderCardDevices(e,t,n,i)}
      </div>
      ${u?c`<div class="ap-ask-w" @click=${I=>I.stopPropagation()}>${this.renderItemAsk(t,n)}</div>`:h}
    </div>`}screensLineOf(e,t){return e.kind==="pages"?li(e.item,e.owners,t):void 0}renderCopyButton(e){return c`<button type="button" class="ap-del ap-copy" title=${e.owners.length<2?Te:`Make a copy of ${e.name} for some devices`} aria-label=${`Make a copy of ${e.name}`}
      ?disabled=${e.owners.length<2}
      @click=${t=>{t.stopPropagation(),this.openCopy(e)}}>${x("duplicate")}</button>`}openTitle(e){if(this.selecting){let t=this.selected.has(S(e));return`${t?"Let":"Pick"} ${e.name}${t?" go":""}`}return Re(e.name)}boardColumns(e,t){let n=this.waiting(e);return t.map(i=>({device:i,color:this.colorOf(i.ownerId),count:V(e,i.ownerId,this.kind),...n.has(i.ownerId)?{blocked:Mn(i.appVersion,J(i.appVersion,i.phoneMoves))}:{}}))}renderBoardAll(e,t){let n=this.renderEmptyLibrary(e,t);if(n!==void 0)return n;if(t.length===0)return c`<p class="ap-empty">${Oe(t,this.search,this.kind)}</p>`;let i=this.waiting(e),a=this.shownOf(e);return this.renderBoardOf(e,t,[{key:"all",rows:a.map(r=>this.boardRow(e,r,t,i)),empty:this.emptyHere(t)}])}renderBoardOf(e,t,n,i){let a=k(this.kind),r=k(this.kind,2);return An({label:`${Le(this.kind)} on each device`,thing:a.charAt(0).toUpperCase()+a.slice(1),columns:this.boardColumns(e,t),...i===void 0?{}:{focus:i},onFocus:d=>this.setFocus(d),wide:this.roomy.wide,ordered:!0,focusTitle:d=>`See ${d.name}'s ${r} in its order, and drag to change it`,sections:n,...this.embedded?{}:{legend:{tick:"on that device",focus:"in a device's header to see and drag its order",saves:"Ticks save at once, with Undo",...this.kind==="pages"?{eye:"hide but keep its place"}:{}}},...this.selecting&&i===void 0?{pinned:this.renderBar(t)}:{}})}boardRow(e,t,n,i,a){let r=this.ticksInput(e,t,n,i),d=Pe(r),o=t.kind==="pages"?t.item:void 0,l=o===void 0?0:Q(o).length,u=o!==void 0&&l>0&&(r.skips?.length??0)>=l,f=d.map(v=>{if(!v.on&&!v.busy&&i.has(v.ownerId))return{dashTitle:v.title};let L={chip:{...v,title:_n(v)},onPick:le=>{this.tick(t,v.ownerId,le)}};if(a?.order!==void 0&&v.on&&w(v.ownerId,a.device.ownerId)&&(L.order=a.order.at+1),v.on&&v.device==="watch"&&u?(L.note="shows nothing",L.noteWarn=!0,L.noteTitle=`Every tile on ${t.name} is ${N("iPhone","phone")} only, so ${v.name} shows an empty page.`):v.skips!==void 0&&(L.note=v.skips.text,L.noteTitle=v.skips.title),a?.pick!==void 0&&w(v.ownerId,a.device.ownerId)&&t.kind==="pages"){let le=Hi(a.device.ownerId,t.id),he=this.hiddenAsked.get(le)??a.pick.hidden;L.eye={hidden:he,busy:this.picksBusy,title:he?`Show ${t.name} on ${a.device.name} again`:`Hide here: keep ${t.name} on ${a.device.name} without showing it`,onToggle:()=>{this.changePicks(a.device,{id:t.id,hidden:!he})}}}return L}),b=this.selecting&&a===void 0,$=S(t),I=this.screensLineOf(t,n),P={key:$,name:t.name,detail:I===void 0?ae(t):`${ae(t)} \xB7 ${I}`,picture:this.rowPictures(t,n,a?.pick!==void 0?a.device:void 0),openTitle:a?.pick!==void 0?`${Re(t.name)}. Alt+Up or Alt+Down moves it.`:this.openTitle(t),onOpen:v=>{if(a?.pick!==void 0&&!v.metaKey&&!v.ctrlKey){this.open(t);return}this.cardClick(v,t)},cells:f,...a!==void 0&&a.pick===void 0?{dim:!0}:{},...a?.drag===void 0?{}:{drag:a.drag},...r.ask===void 0?{}:{ask:r.ask},...r.note===void 0?{}:{note:{text:r.note,kind:r.noteKind??"warn"}},peek:()=>({picture:t.kind==="status_pages"?this.renderStatusThumb(t):this.renderThumbs(e,t,Ee(t,n),n),where:$n(t,n,a?.order===void 0?void 0:{device:a.device,at:a.order.at})})};return b?P.select={picked:this.selected.has($),disabled:this.bulkBusy!==void 0,label:this.openTitle(t),onPick:v=>this.pick(t,v.shiftKey)}:(P.actions=this.renderItemDelete(t,"bd-act danger"),P.more=this.rowMore(t,a),this.itemAsk===$&&(P.under=this.renderItemAsk(t,n,a?.device))),P}rowMore(e,t){let n=[{label:"Open",onPick:()=>this.open(e)}];e.kind==="pages"&&(n.push({label:"Make a copy\u2026",disabled:e.owners.length<2,title:e.owners.length<2?Te:`Make a copy of ${e.name} for some of its devices`,onPick:()=>this.openCopy(e,t===void 0?[]:[t.device.ownerId])}),n.push({label:"Share page\u2026",title:`${e.name} as text, to send to someone else`,onPick:()=>this.openShare(e)}));let i=t?.order;if(t!==void 0&&i!==void 0){let a=i.ids[0],r=d=>{this.changePicks(t.device,{id:e.id,before:d},[...i.ids])};i.at>0&&a!==void 0&&n.push({label:"Move to top",onPick:()=>r(a)}),i.at<i.ids.length-1&&n.push({label:"Move to bottom",onPick:()=>r(null)})}else t===void 0&&n.push({label:"Pick several",title:`Pick several ${k(this.kind,2)} to delete together`,onPick:()=>this.pick(e,!1)});return n}rowPictures(e,t,n){if(e.kind==="status_pages")return this.rowPicture(e,n);let i=E(t),a=i.length===0?["watch"]:i,r=d=>n?.kind===d?n:t.find(o=>o.kind===d&&e.owners.some(l=>w(l,o.ownerId)));return c`<span class="ap-pics">${a.map(d=>this.rowPicture(e,r(d),d))}</span>`}rowPicture(e,t,n){let i=Me()==="compact";if(e.kind==="status_pages")return zn({page:e.item,hass:this.hassNow,width:i?re:this.roomy.size(Ye),tick:this.iconsTick,...this.icons===void 0?{}:{icons:this.icons}});let a=this.appVersionOf(t),r=(n??t?.kind)==="iphone",d=i?r?Math.round(re*Bi/Ye):re:this.roomy.size(r?Bi:Ye);return Ae({page:e.item,width:d,tick:this.iconsTick,iphone:r,...this.hassNow===void 0?{}:{states:this.hassNow.states},...this.icons===void 0?{}:{icons:this.icons},...a===void 0?{}:{appVersion:a},photo:this.photoUrl,photoSize:this.photoSize,photoGlow:this.photoGlow,photoOn:this.photoOn,photoOnMask:this.photoOnMask,photoTick:this.photoTick,...r?{homeMap:this.homeMapDoc()}:{}})}appVersionOf(e){return e===void 0?void 0:Qe(this.owners.find(t=>w(t.owner_watch_id,e.ownerId)))}renderFocus(e,t,n){let{device:i}=t,a=this.orderAsked,r=a!==void 0&&a.ownerId===i.ownerId&&a.kind===this.kind?a.ids:void 0,d=fn(t.picks,r),o=d.map(P=>P.id),l=V(e,i.ownerId,this.kind),u=this.search.trim()===""&&!this.picksBusy,f=this.waiting(e),b=k(this.kind,2),$=d.map((P,v)=>this.boardRow(e,P.entry,n,f,{device:i,pick:P,drag:this.rowDrag(P,v,o,i,u),order:{at:v,ids:u?o:[]}})),I=t.rest.map(P=>this.boardRow(e,P,n,f,{device:i}));return c`${this.renderFocusHead(i,l)}
      ${this.renderPicksNote()}
      ${this.renderBoardOf(e,n,[{key:"on",title:bn(i),count:l,hint:vn(i),rows:$,empty:f.has(i.ownerId)&&this.search.trim()===""?ue(b,i.name,i.appVersion,i.phoneMoves):Sn(i,this.kind,this.search,t.rest.length)},...Pn(l,t.rest.length,this.search)?[{key:"rest",title:yn(i),count:t.rest.length,hint:xn(i),rows:I,empty:this.search.trim()===""?`Every ${k(this.kind)} in your home is on ${i.name}.`:`No other ${k(this.kind)} has that name.`}]:[]],i.ownerId)}
      <p class="lt-line bd-foot-line">${l} ${l===1?k(this.kind):b} on ${i.name}.</p>`}renderPicksNote(){return this.picksNote===void 0?h:c`<p class="lt-line ${this.picksNote.kind}" role="status">${this.picksNote.text}</p>`}renderFocusHead(e,t){let n=nt(e.kind,e.platform),i=k(this.kind,t);return Bn({device:e,color:this.colorOf(e.ownerId),text:`${t} ${i}, in the order the ${n} ${this.kind==="pages"?"shows":"keeps"} them`,...this.onOpenScreen===void 0?{}:{onOwn:a=>this.onOpenScreen?.(e.ownerId,e.kind,a)},onAll:()=>this.setFocus(void 0)})}rowDrag(e,t,n,i,a){let r=this.overId!==void 0&&w(this.overId,e.id)&&this.dragId!==void 0&&!w(this.dragId,e.id),d=o=>{o!==void 0&&this.changePicks(i,{id:e.id,before:o},[...n])};return{on:a,dragging:this.dragId!==void 0&&w(this.dragId,e.id),over:r,below:r&&n.findIndex(o=>w(o,this.dragId))<t,onStart:o=>{a&&(this.dragId=e.id,o.dataTransfer?.setData("text/plain",e.id),o.dataTransfer&&(o.dataTransfer.effectAllowed="move"))},onOver:o=>{this.dragId!==void 0&&(o.preventDefault(),this.overId!==e.id&&(this.overId=e.id))},onDrop:o=>{o.preventDefault();let l=this.dragId;this.dragId=void 0,this.overId=void 0;let u=l===void 0?void 0:wn(n,l,e.id);u!==void 0&&this.changePicks(i,u,[...n])},onEnd:()=>{this.dragId=void 0,this.overId=void 0},onKey:o=>{!o.altKey||!a||o.key!=="ArrowUp"&&o.key!=="ArrowDown"||(o.preventDefault(),o.key==="ArrowUp"?d(t>0?n[t-1]:void 0):d(t<n.length-1?n[t+2]??null:void 0))}}}renderBar(e){let t=this.shownNow(),n=t.filter(f=>this.selected.has(S(f))),i=n.length,a=this.bulkBusy!==void 0,r=i===0,d=t.length>0&&t.every(f=>this.selected.has(S(f))),o=a?void 0:this.bulkNote,l=k(this.kind),u=k(this.kind,2);return c`<div class="pk-bar" role="group" aria-label=${`Act on the picked ${u}`}>
      <span class="pk-bar-count" role="status">${this.bulkBusy??(r?`Pick ${se(this.kind)} to start.`:`${i} picked`)}</span>
      <button type="button" class="ghost small" ?disabled=${a||t.length===0}
        title=${d?`Let the ${u} on screen go`:`Pick every ${l} the search has left`}
        @click=${()=>this.selectShown(!d)}>${d?"None":"All shown"}</button>
      ${o===void 0?h:c`<span class="pk-bar-said ${o.kind}">${o.text}</span>`}
      <span class="pk-bar-gap" aria-hidden="true"></span>
      ${this.asking&&!r?this.renderDeleteAsk(n,e):c`<button type="button" class="ghost danger small" ?disabled=${a||r}
            title=${`Delete these ${u} from every device they are on`}
            @click=${()=>this.toggleAsk()}>${x("delete")}<span>Delete…</span></button>`}
      <button type="button" class="primary small pk-bar-done" ?disabled=${a}
        title=${`Stop picking and go back to opening one ${l} at a time`}
        @click=${()=>this.endSelect()}>${x("check")}<span>Done</span></button>
    </div>`}renderDeleteAsk(e,t){let n=de(e,t,A),i=We(n,t);return c`<span class="pk-bar-ask" id="ap-del-ask"><b>${i.title}</b> ${i.body}</span>
      <button type="button" class="ghost danger small" aria-describedby="ap-del-ask" ?disabled=${n.items.length===0}
        @click=${()=>this.runDelete()}>Really delete</button>
      <button type="button" class="ghost small pk-bar-cancel" @click=${()=>{this.asking=!1}}>Cancel</button>`}renderThumb(e,t,n,i=ce){let a=ge(t.item,"watch"),r=n===void 0?[]:dt(gt(e,n.ownerId)),d=r.length===0?[a]:r,o=this.hassNow?.states,l=this.icons,u=i/R.width,f=this.thumbHeight(a,i),b=f>G,$=Ai(a,o,l),I=v=>`${Math.round(v*100)/100}px`,P=n?.kind==="watch"?this.appVersionOf(n):void 0;return c`<span class="ap-pic ${b?"cut":""}" style=${`width:${I(i)};height:${I(Math.min(f,G))}`}>
      <span class="ap-pic-in" style=${`transform:translateY(${I(-$.top*u)})`}>${Wt({page:a,pages:d,screen:R,scale:u,...o===void 0?{}:{states:o},...l===void 0?{}:{icons:l},...P===void 0?{}:{appVersion:P},photo:this.photoUrl,photoSize:this.photoSize,photoGlow:this.photoGlow,photoOn:this.photoOn,photoOnMask:this.photoOnMask})}</span>
    </span>`}thumbHeight(e,t){return Ai(e,this.hassNow?.states,this.icons).height*(t/R.width)}comparingScreens(){return this.kind==="pages"&&this.screensFilter==="differ"}cardDrawsBoth(e){return e.length===2&&this.comparingScreens()}cardWatchHeight(e,t){return Math.min(this.thumbHeight(ge(e.item,"watch"),t),G)}renderCardPictures(e,t,n,i){let a=Ve(t.owners,i);if(this.cardDrawsBoth(a))return this.renderThumbs(e,t,n,i,!0);if(ze(a,this.cardPick(t))==="watch")return this.renderThumb(e,t,n?.kind==="watch"?n:void 0);let r=a.includes("watch")?this.cardWatchHeight(t,ce):Mi;return c`<span class="ap-pic ap-pic-phone">${this.renderPhoneThumb(t,i,Oi,r)}</span>`}cardPick(e){return this.cardPicks.get(S(e))??this.filterDevice()?.kind}renderCardScreenIcons(e,t){let n=Ve(e.owners,t);if(E(t).length<2||this.cardDrawsBoth(n))return h;let i=S(e),a=ze(n,this.cardPick(e)),r=o=>x(o==="watch"?"watch":"phone"),d=o=>o==="watch"?"watch":N("iPhone","phone");if(n.length<2){let o=a==="watch"?"a":N("an","a");return c`<span class="ap-screen-icons"><span class="ap-screen-icon on ${a}" data-card-screen=${a} title=${`On ${o} ${d(a)} only`}>${r(a)}</span></span>`}return c`<span class="ap-screen-icons" role="group" aria-label="Show this page on">${n.map(o=>c`<button type="button"
      class="ap-screen-icon ${o} ${o===a?"on":""}" data-card-screen=${o} aria-pressed=${o===a?"true":"false"}
      title=${`Show it on the ${d(o)}`} aria-label=${`Show it on the ${d(o)}`}
      @click=${l=>{l.stopPropagation(),this.cardPicks=new Map(this.cardPicks).set(i,o)}}>${r(o)}</button>`)}</span>`}renderPhoneThumb(e,t,n,i){let a=t.find(d=>d.kind==="iphone"&&e.owners.some(o=>w(o,d.ownerId))),r=this.appVersionOf(a);return Ae({page:e.item,width:n,maxHeight:Math.max(1,Math.round(i)),tick:this.iconsTick,iphone:!0,...this.hassNow===void 0?{}:{states:this.hassNow.states},...this.icons===void 0?{}:{icons:this.icons},...r===void 0?{}:{appVersion:r},photo:this.photoUrl,photoSize:this.photoSize,photoGlow:this.photoGlow,photoOn:this.photoOn,photoOnMask:this.photoOnMask,photoTick:this.photoTick,homeMap:this.homeMapDoc()})}renderThumbs(e,t,n,i,a=!1){let r=E(i);if(!r.includes("iphone"))return this.renderThumb(e,t,n);let d=r.includes("watch"),o=a?rs:ss,l=d?a?os:as:Oi,u=d?this.cardWatchHeight(t,o):Mi;return c`<span class="ap-pics ap-card-pics ${a?"large":""}">
      ${d?this.renderThumb(e,t,n?.kind==="watch"?n:void 0,o):h}
      <span class="ap-pic ap-pic-phone">${this.renderPhoneThumb(t,i,l,u)}</span>
    </span>`}renderStatusThumb(e){let t=this.hassNow,n=ce/R.width,i=d=>`${Math.round(d*100)/100}px`,r=(Array.isArray(e.item.rows)?e.item.rows.length:0)>5;return c`<span class="ap-pic ap-pic-status ${r?"cut":""}" style=${`width:${i(ce)};height:${i(Math.min(R.height*n,G))}`}>
      <span class="ap-pic-in">${t===void 0?h:Nn({page:e.item,hass:t,icons:this.icons??Lt,screen:R,scale:n})}</span>
    </span>`}static{this.styles=[Vt,Ft,Tn,ei,Zn,Nt,Un,dn,Ri,Qt,sn,Hn,Wn,Qn,qn,Ot,ni,O`
    .ap-embed-saved { position: absolute; right: 0; top: -26px; }
    /* A page's two pictures, the watch's and the iPhone's, side by side. */
    .ap-pics { display: inline-flex; align-items: flex-start; gap: 4px; }
    .ap-card-pics { gap: 8px; }
    .ap-pic.ap-pic-phone { box-shadow: none; border-radius: 0; }
    /* Screens differ: cards wide enough for both pictures at a size to read,
       and on a screen narrower than that, one under the other. */
    .ap-grid.differ { grid-template-columns: repeat(auto-fill, minmax(min(336px, 100%), 1fr)); }
    .ap-card-pics.large { flex-wrap: wrap; justify-content: center; max-width: 100%; }
    /* The icons in the corner of a card's picture: which screen it draws. */
    .ap-screen-icons {
      position: absolute; top: 10px; right: 10px; z-index: 2; display: inline-flex; gap: 2px; padding: 2px; border-radius: 10px;
      background: color-mix(in srgb, var(--wa-card) 88%, transparent); border: 1px solid var(--wa-line-strong);
    }
    .ap-screen-icon {
      display: inline-grid; place-items: center; width: 24px; height: 24px; padding: 0; border: 0; border-radius: 6px;
      background: none; color: var(--wa-muted);
    }
    button.ap-screen-icon { cursor: pointer; }
    button.ap-screen-icon:hover { color: var(--wa-ink); }
    button.ap-screen-icon:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .ap-screen-icon.on { background: var(--wa-field); }
    .ap-screen-icon.on.watch { color: var(--wa-hue-purple); }
    .ap-screen-icon.on.iphone { color: var(--wa-hue-pink); }
    .ap-screen-icon svg.ui-icon { width: 14px; height: 14px; }
    /* Make a copy, beside Delete: the same small button, not red. */
    .ap-del.ap-copy:hover:not(:disabled) { color: var(--wa-ink); border-color: var(--wa-line-strong); }
    .ap-card .ap-del.ap-copy:disabled { opacity: .35; }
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
    .bd-pin > .pk-bar { margin: 0 0 8px; }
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
    .ap-tip { display: flex; align-items: center; gap: 8px; margin: -8px 0 0; padding: 0 2px; font-size: 12.5px; line-height: 1.4; color: var(--wa-muted); }
    .ap-tip > svg { width: 14px; height: 14px; flex: none; color: var(--wa-accent); }
    .ap-tip > span { min-width: 0; }
    .ap-tip-x {
      flex: none; padding: 0 4px; border: 0; border-radius: 6px; background: none; cursor: pointer;
      font: inherit; font-size: 12.5px; font-weight: 600; color: var(--wa-accent);
    }
    .ap-tip-x:hover { text-decoration: underline; text-underline-offset: 2px; }
    .ap-tip-x:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    /* ··· beside the search: Multi select, and All or Screens differ. */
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
    .ap-more-sep { height: 1px; margin: 4px 2px; background: var(--wa-line); }
    .ap-more-q { padding: 2px 8px; font-size: 11.5px; color: var(--wa-muted); }

    /* One tool row, the Menus tab's: Cards or Board, then the chips. */
    .ap-surface { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
    .ap-tools { display: flex; align-items: center; gap: 10px; min-width: 0; }
    .ap-tools .bd-view { padding: 3px; border-radius: 11px; }
    .ap-tools .bd-view-opt { height: 28px; padding: 0 11px; border-radius: 8px; font-size: 12.5px; }
    .ap-tools .bd-view-opt.on { background: light-dark(#d2eee7, #28443f); color: light-dark(#14594a, #b7f6e4); }
    .ap-tabs { flex: 1 1 auto; min-width: 0; display: flex; align-items: center; gap: 6px; }
    .ap-chips {
      flex: 1 1 auto; min-width: 0; display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none;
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
    .ap-filter-chip { padding: 0 10px 0 12px; }
    .ap-filter-chip svg { width: 12px; height: 12px; }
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
    /* A phone: the head's search takes the line, and a card's list of
       devices opens from the right. */
    @media (max-width: 640px) {
      .ap-head-acts { flex: 1 1 100%; }
      .ap-search { flex: 1 1 auto; }
      .ap-grid { gap: 10px; }
      .ap-pop { left: auto; right: -8px; }
      .pk-bar { padding: 8px 10px; }
    }
  `]}};g([T({attribute:!1})],m.prototype,"kind",2),g([T({attribute:!1})],m.prototype,"owners",2),g([T({attribute:!1})],m.prototype,"ownersReady",2),g([T({attribute:!1})],m.prototype,"phones",2),g([T({attribute:!1})],m.prototype,"icons",2),g([T({attribute:!1})],m.prototype,"iconsTick",2),g([T({attribute:!1})],m.prototype,"onOpenLibrary",2),g([T({attribute:!1})],m.prototype,"focusOwner",2),g([T({attribute:!1})],m.prototype,"onFocus",2),g([T({attribute:!1})],m.prototype,"onOpenScreen",2),g([T({type:Boolean,reflect:!0})],m.prototype,"embedded",2),g([T({attribute:!1})],m.prototype,"searchText",2),g([y()],m.prototype,"search",2),g([y()],m.prototype,"newForm",2),g([y()],m.prototype,"pageForm",2),g([y()],m.prototype,"copyForm",2),g([y()],m.prototype,"shareForm",2),g([y()],m.prototype,"screensFilter",2),g([y()],m.prototype,"cardPicks",2),g([y()],m.prototype,"moreOpen",2),g([y()],m.prototype,"devicesOpen",2),g([y()],m.prototype,"selecting",2),g([y()],m.prototype,"selected",2),g([y()],m.prototype,"asking",2),g([y()],m.prototype,"bulkBusy",2),g([y()],m.prototype,"itemAsk",2),g([y()],m.prototype,"bulkNote",2),g([y()],m.prototype,"tickNotes",2),g([y()],m.prototype,"untickAsk",2),g([y()],m.prototype,"picksBusy",2),g([y()],m.prototype,"picksNote",2),g([y()],m.prototype,"orderAsked",2),g([y()],m.prototype,"hiddenAsked",2),g([y()],m.prototype,"dragId",2),g([y()],m.prototype,"overId",2),g([y()],m.prototype,"freeFacts",2),g([y()],m.prototype,"saved",2);customElements.get("wa-all-pages")||customElements.define("wa-all-pages",m);export{m as WaAllPages,Ai as pageCrop};
