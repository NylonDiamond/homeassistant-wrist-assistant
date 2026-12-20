import{b as Nn}from"./stacks-chunk-RNMLL5MI.js";import{a as ei,b as ti}from"./stacks-chunk-ROHWA3YI.js";import{b as Ae,c as Un,e as jn}from"./stacks-chunk-MCPYAT2S.js";import{i as Tn,l as Dn}from"./stacks-chunk-AZ3G2TTC.js";import{Q as F,R as Yn,S as oe,T as Xn,U as Jn,V as He,X as Qn,Y as Be,Z as Zn,e as qn,f as Gn}from"./stacks-chunk-GZUTV3PC.js";import{d as ke}from"./stacks-chunk-QYK5HUJB.js";import{b as Rt,d as Ot,g as Mt}from"./stacks-chunk-INTSAGMW.js";import{a as Ut,b as jt,c as qt,d as C,e as ie,f as Gt,g as Ne,h as Yt,i as Xt,j as Jt,k as Qt,l as Zt,m as Te,n as De,o as en,p as tn,q as nn,r as sn,s as an,t as rn}from"./stacks-chunk-IL7AJCLH.js";import{a as _t,b as Se,c as ln}from"./stacks-chunk-6SOSUTJY.js";import{c as cn}from"./stacks-chunk-5RS353LQ.js";import{c as Ie,d as At}from"./stacks-chunk-ENG3C4SC.js";import{a as on,b as dn,c as pn}from"./stacks-chunk-MSD3RTCI.js";import{a as k,b as se,c as hn,d as Le,e as un,f as mn,g as gn,h as ae,i as z,j as fn,l as Fe,m as Ce,n as wn,o as kn,p as bn,q as Ee,r as Re,s as vn,t as yn,u as xn,v as $n,w as Pn,x as Sn,y as In,z as Oe}from"./stacks-chunk-W36FU2J3.js";import"./stacks-chunk-5Q2IZ4SY.js";import"./stacks-chunk-TGO65QZ4.js";import{Ab as Kt,Fb as Vt,Kb as zt,gb as Ht,jb as Bt,vb as Wt}from"./stacks-chunk-ZVRHYOEP.js";import{d as ye,e as ee}from"./stacks-chunk-POXXWOUX.js";import{b as xe,c as $e,d as ne}from"./stacks-chunk-E5L2ZNHU.js";import"./stacks-chunk-USKQ25LQ.js";import"./stacks-chunk-U2GV6UTM.js";import"./stacks-chunk-K42A42ML.js";import"./stacks-chunk-DGCIQ6YU.js";import"./stacks-chunk-CPKA4TEP.js";import{e as Ft}from"./stacks-chunk-YXJRCRUM.js";import"./stacks-chunk-ECVHM6N2.js";import"./stacks-chunk-L4LDNTZL.js";import{c as Et}from"./stacks-chunk-CAPSEHEY.js";import{b as Dt,c as Lt}from"./stacks-chunk-JJVSXK62.js";import{e as Ct}from"./stacks-chunk-F6LCAHO7.js";import{Fa as It}from"./stacks-chunk-I4IBZXJV.js";import{A as _e,b as re,c as Me,d as Ln,e as Fn,f as Cn,g as En,h as Rn,i as On,j as Mn,k as _n,l as An,m as Hn,o as Bn,p as Wn,q as Kn,x as Vn,y as zn}from"./stacks-chunk-XPH4GRKB.js";import{c as Pe,h as Nt,i as Tt}from"./stacks-chunk-ZHVOTARW.js";import"./stacks-chunk-AIRQENVR.js";import"./stacks-chunk-7CK6FWC4.js";import"./stacks-chunk-URPFFRAP.js";import{N as bt,z as kt}from"./stacks-chunk-OUDZNCQV.js";import{c as te,d as $t,e as Pt,f as St}from"./stacks-chunk-JNXTNZNK.js";import{t as wt}from"./stacks-chunk-EJDYQ4ZP.js";import{g as be,j as ve,k as vt,l as yt,z as xt}from"./stacks-chunk-676GI6YV.js";import{b as T,c as y}from"./stacks-chunk-UK2AYF3U.js";import"./stacks-chunk-MVODB2NT.js";import{j as M}from"./stacks-chunk-S63FUCRY.js";import{Ag as et,jh as x,ph as tt,ze as Y}from"./stacks-chunk-XD7XJZ4T.js";import"./stacks-chunk-X35GUN2V.js";import{X as w,_ as D,da as mt,fa as gt,ma as ft,na as V,w as ut,x as we}from"./stacks-chunk-HDWPNRZ6.js";import{a as nt,c as it,d as H,f as J,g as ue,h as st,i as at,j as rt,k as ot,l as dt}from"./stacks-chunk-6TY273J3.js";import"./stacks-chunk-PBCX5HXW.js";import{H as fe,f as ht,g as K}from"./stacks-chunk-4S7IR54J.js";import{Jc as ct,e as Ze,ec as X,gd as lt,id as me,jd as ge,l as N,tc as pt,uc as Q,vc as B,wc as Z,zc as W}from"./stacks-chunk-A45KXFMD.js";import"./stacks-chunk-ZW5EQ4ZX.js";import"./stacks-chunk-2TBAHZZT.js";import{b as O,f as c,i as h,l as Qe}from"./stacks-chunk-LCNNL3CX.js";import{a as g}from"./stacks-chunk-DQGJDYAS.js";function Vi(i){return i==="status_pages"?"Which devices have this status page?":"Which devices show this page?"}var zi="Ticks save at once, with Undo.";function ni(i){let o=Vi(i.kind);return c`<div class="md-list ap-dev-list" role="group" aria-label=${o} @click=${e=>e.stopPropagation()}>
    <span class="md-q">${o}</span>
    ${i.rows.length===0?c`<span class="md-none">No watch or phone has connected yet.</span>`:h}
    ${i.rows.map(e=>{let t=e.next===void 0;return c`<button type="button" class="md-row ${e.on?"on":""} ${t?"off":""}" role="checkbox"
        aria-checked=${e.on?"true":"false"} aria-disabled=${t?"true":"false"} data-owner=${e.ownerId}
        title=${e.title} style=${e.color===void 0?h:`--c:${e.color}`}
        @click=${()=>{e.next!==void 0&&i.onPick(e.ownerId,e.next)}}>
        <span class="md-box" aria-hidden="true">${e.on?c`<svg viewBox="0 0 16 16"><path d="M3.6 8.4l2.9 2.9 5.9-6.5"/></svg>`:h}</span>
        <i class="md-dot" aria-hidden="true"></i>
        <span class="md-name">${e.name}</span>
        ${e.busy?c`<small class="md-side">Saving…</small>`:c`${e.hidden?c`<small class="md-side">hidden</small>`:h}${e.skips===void 0?h:c`<small class="md-side warn" title=${e.skips.title}>${e.skips.text}</small>`}`}
      </button>`})}
    ${i.ask===void 0?h:Nt(i.ask)}
    ${i.note===void 0?h:i.noteKind==="ok"?c`<span class="md-note ok" role="status">${i.note}</span>`:c`<span class="md-note" role="alert">${i.note}</span>`}
    <span class="md-foot">${zi}</span>
  </div>`}var ii=O`
  .ap-dev-list .md-side + .md-side { margin-left: 6px; }
  .ap-dev-list .md-side.warn { color: var(--wa-need); }
  .ap-dev-list .md-note.ok { color: var(--wa-muted); }
  .ap-dev-list .lt-ask { margin: 6px 4px 0; }
`;function Ui(i,o,e){return`${i} ${i===1?o:e}`}function si(i,o){let e=new Set(i);return e.has(o)?e.delete(o):e.add(o),e}function ai(i,o,e,t){let n=new Set(i),s=o.indexOf(t),a=e===void 0?-1:o.indexOf(e);if(s<0)return n;if(a<0)return n.add(t),n;for(let r=Math.min(a,s);r<=Math.max(a,s);r++)n.add(o[r]);return n}function ri(i,o){return new Set([...i,...o])}function oi(i,o){let e=new Set(o);return new Set([...i].filter(t=>!e.has(t)))}function di(i,o){let e=new Set(o);return new Set([...i].filter(t=>e.has(t)))}function S(i){return i.id.toUpperCase()}function de(i,o,e){let n={kind:i[0]?.kind??"pages",items:[],kept:[],devices:[]},s=new Set;for(let a of i){let r=o.filter(d=>a.owners.some(l=>w(l,d.ownerId))).map(d=>d.ownerId),p=r.filter(d=>e(d,a.kind));if(p.length>0){n.kept.push({name:a.name,dirty:p});continue}n.items.push({id:a.id,name:a.name,owners:[...a.owners]});for(let d of r)s.add(d)}return n.devices=o.map(a=>a.ownerId).filter(a=>s.has(a)),n}var U=(i,o)=>i.find(e=>w(e.ownerId,o))?.name??"a device";function We(i,o){let e=i.items.length,t=e===1?"it":"them",n=`Delete ${e} ${k(i.kind,e)}?`,s=i.devices.map(p=>U(o,p)),a=i.kind==="status_pages"?`with the tiles and menu slots that open ${t}`:`with the tiles, menu slots and complication taps that open ${t}`,r=[s.length===0?`${e===1?"It is":"They are"} on no device yet. ${ve}`:`${e===1?"It comes":"They come"} off ${H(s)}, ${a}. ${ve}`];for(let p of i.kept){let d=p.dirty.map(l=>U(o,l));r.push(`${p.name} stays: ${H(d)} ${d.length===1?"has":"have"} unsaved edits.`)}return{title:n,body:r.join(" ")}}async function pi(i,o,e,t){let n={kind:o.kind,gone:[],kept:o.kept.map(a=>({...a,dirty:[...a.dirty]})),failed:[],stuck:[],taps:[]},s=new Map;for(let[a,r]of o.items.entries()){t?.(`Deleting ${r.name} (${a+1} of ${o.items.length})\u2026`);let p=await i.delete(o.kind,r.id);if(!p.ok){n.failed.push({name:r.name,text:p.text});continue}n.gone.push(r.name);for(let d of p.reply.link_failures??[]){let l=d.name??U(e,d.owner);n.stuck.includes(l)||n.stuck.push(l)}for(let d of r.owners)s.set(d,[...s.get(d)??[],r.id])}if(o.kind==="pages")for(let[a,r]of s){t?.(`Clearing complication taps on ${U(e,a)}\u2026`);let p=!1;try{p=await i.clearTaps(a,r)}catch{p=!1}p||n.taps.push(U(e,a))}return n}function Ke(i){let o=s=>`${s} ${k(i.kind,s)}`,e=[];i.gone.length>0&&e.push(`Deleted ${i.gone.length===1?i.gone[0]:o(i.gone.length)}.`);let t=e.length>0,n=!1;for(let s of i.kept)n=!0,e.push(`Kept ${s.name}: a device that has it has unsaved edits. Save or discard them first.`);for(let s of i.failed)n=!0,e.push(`Not deleted: ${s.name}. ${s.text}`);return i.stuck.length>0&&(n=!0,e.push(`Could not take ${i.gone.length===1?"it":"them"} off ${H(i.stuck)}.`)),i.taps.length>0&&(n=!0,e.push(`Could not clear the complication taps that opened ${i.gone.length===1?"it":"them"} on ${H(i.taps)}. Change those by hand.`)),!t&&!n?{kind:"ok",text:"Nothing was deleted."}:{kind:n?t?"warn":"err":"ok",text:e.join(" ")}}function ci(i,o){return Ui(o,k(i),k(i,2))}function pe(i,o){return Q(i).filter(e=>ct(e,o)&&!lt(i,e,o)).length}function ji(i){return W(i)?!1:!me(i)||pe(i,"watch")>0||pe(i,"iphone")>0}function Ve(i,o){let e=n=>["watch","iphone"].filter(s=>n.some(a=>a.kind===s)),t=e(o.filter(n=>i.some(s=>w(s,n.ownerId))));return t.length>0?t:e(o)}function ze(i,o){return o!==void 0&&i.includes(o)?o:i[0]??"watch"}var li=i=>`${i} ${i===1?"tile":"tiles"}`;function hi(i,o,e){let t=new Set(e.map(r=>r.kind)),n=new Set(e.filter(r=>o.some(p=>w(p,r.ownerId))).map(r=>r.kind));if(t.size>1&&n.size===1)return n.has("watch")?"Watch only":N("iPhone only","Phone only");if(W(i))return;let s=pe(i,"watch");if(s>0)return`${li(s)} off on the watch`;let a=pe(i,"iphone");return a>0?`${li(a)} off on the ${N("iPhone","phone")}`:me(i)?void 0:N("iPhone arranged differently","Phone arranged differently")}var Ue="Screens differ";function ui(i,o){return i==="all"||ji(o)}function mi(){return`Every page is arranged the same on the watch and the ${N("iPhone","phone")}.`}function gi(){return`Watch and ${N("iPhone","phone")} can now be arranged apart. Nothing has changed on your devices.`}var fi="wa-pages-two-screens-card-dismissed";function wi(i){if(i!==void 0)return i;try{return globalThis.localStorage}catch{return}}var ki=!1;function bi(i){if(ki)return!0;try{return wi(i)?.getItem(fi)==="1"}catch{return!1}}function vi(i){ki=!0;try{wi(i)?.setItem(fi,"1")}catch{}}function xi(i,o){if(o===i.start)return i;let{ticksBeforePaste:e,ticksHint:t,...n}=i;return o==="shared"?{...n,start:o,owners:[],ticksBeforePaste:{owners:i.owners,...t===void 0?{}:{hint:t}}}:i.start==="shared"&&e!==void 0&&i.owners.length===0?{...n,start:o,owners:e.owners,...e.hint===void 0?{}:{ticksHint:e.hint}}:{...n,start:o,...t===void 0?{}:{ticksHint:t}}}var qi="dialog.lib-new-page",Gi=new Set(["light","switch","input_boolean","fan","cover","lock","climate","media_player","scene","script"]);function Yi(i){let o=new Set;for(let e of Object.keys(i?.states??{})){if(!$i(i,e))continue;let t=ke(i,e);t!==void 0&&o.add(t)}return Object.entries(i?.areas??{}).filter(([e])=>o.has(e)).map(([e,t])=>({id:e,name:typeof t?.name=="string"&&t.name.trim()!==""?t.name.trim():e})).sort((e,t)=>e.name.localeCompare(t.name))}function $i(i,o){let e=i?.entities?.[o];return e?.hidden!==!0&&(e?.entity_category??null)===null}function _(i,o){let e={controls:[],more:[]};if(o===void 0)return e;for(let[n,s]of Object.entries(i?.states??{})){if(!$i(i,n)||ke(i,n)!==o)continue;let a=s?.attributes?.friendly_name,r=typeof a=="string"&&a.trim()!==""?a.trim():n,p=n.slice(0,n.indexOf("."));(Gi.has(p)?e.controls:e.more).push({entityId:n,name:r})}let t=(n,s)=>n.name.localeCompare(s.name)||n.entityId.localeCompare(s.entityId);return e.controls.sort(t),e.more.sort(t),e}function j(i,o){let e=[...o.controls,...o.more].map(t=>t.entityId);return i.picked===void 0?o.controls.map(t=>t.entityId):e.filter(t=>i.picked.includes(t))}function Pi(i,o,e,t){let n=j(i,o),s=t?[...n.filter(p=>p!==e),e]:n.filter(p=>p!==e),{note:a,...r}=i;return{...r,picked:s}}var Si="wa-new-page-devices",qe;function Ii(i){try{let o=(i??globalThis.localStorage)?.getItem(Si),e=o?JSON.parse(o):void 0;if(Array.isArray(e))return e.filter(t=>typeof t=="string")}catch{}return qe===void 0?void 0:[...qe]}function Ni(i,o){qe=[...i];try{(o??globalThis.localStorage)?.setItem(Si,JSON.stringify(i))}catch{}}function Ti(i,o,e){let t=i.filter(n=>e?.(n.ownerId)!==!0);return o===void 0?t.map(n=>n.ownerId):t.filter(n=>o.some(s=>w(s,n.ownerId))).map(n=>n.ownerId)}var Di="Ticked like your last new page.",Li="Ticked for the watch you just paired.";function Ge(i,o,e){return{name:i,busy:!1,owners:o,start:"empty",...e===void 0?{}:{ticksHint:e}}}function Fi(i,o,e,t){let n=t?o.filter(s=>w(s.ownerId,e)||i.owners.some(a=>w(a,s.ownerId))).map(s=>s.ownerId):i.owners.filter(s=>!w(s,e));return{...i,owners:n}}function q(i,o){if(i.name.trim()==="")return"Type a name to start.";if(i.start==="room"){if(i.areaId===void 0)return"Pick a room.";if(j(i,_(o.hass,i.areaId)).length===0)return"Tick something in the room."}if(i.start==="page"&&(i.fromPage===void 0||!o.pages.some(e=>w(B(e),i.fromPage))))return"Pick a page to start from.";if(i.start==="map"&&o.mapFloorId===void 0)return o.mapRefusal??"No rooms on the map yet. Draw them on the Home map tab, or scan them with HouseLit on an iPhone Pro or iPad Pro.";if(i.start==="shared"){let e=C(i.shared??"");if(!e.ok)return e.error}}function Ci(i,o,e){if(q(i,o)!==void 0)return;let t=i.name.trim(),n=e.toUpperCase();if(i.start==="map")return{schemaVersion:1,pages:[ne(n,t,o.mapFloorId)]};if(i.start==="shared"){let r=C(i.shared??"");return r.ok?{schemaVersion:1,pages:[fe(Xt(r.share,i.sharedPicks??{}),n,t)]}:void 0}if(i.start==="page"){let r=o.pages.find(p=>w(B(p),i.fromPage));return{schemaVersion:1,pages:[fe(r,n,t)]}}let s={schemaVersion:1,pages:[K(n,t)]};if(i.start!=="room")return s;let a={states:o.hass?.states??{},...o.hass?.entities===void 0?{}:{entities:o.hass.entities}};for(let r of j(i,_(o.hass,i.areaId)))s=bt(s,n,{kind:"entity",...kt(a,r)},{last:!0}).document;return s}function Xi(i,o,e){let t=q(i,o);if(t!==void 0)return t;let n=i.name.trim(),s=e.filter(r=>i.owners.some(p=>w(p,r.ownerId))),a=s.length===0?"on no device yet. Tick a device any time.":s.length===1?`on ${s[0].name}.`:`on ${s.length} devices.`;if(i.start==="room"){let r=j(i,_(o.hass,i.areaId)).length;return`${n}, ${r} ${r===1?"tile":"tiles"}, ${a}`}if(i.start==="shared"){let r=C(i.shared??""),p=r.ok?Ne(r.share,o.hass?.states??{}).tiles:0;return`${n}, ${p} ${p===1?"tile":"tiles"}, ${a}`}return`${n}, ${i.start==="map"?"a map page":"a page"} ${a}`}var Ji={empty:"Empty",room:"From a room",page:"From a page",map:"Home map",shared:"Paste a page"};function yi(i,o){switch(i){case"empty":return"Add tiles yourself.";case"room":return"A tile for each thing in a room you tick.";case"page":return"A copy of a page's tiles, to change on its own.";case"map":return o??"On the iPhone the whole page is your home's live map. The watch shows it as one tile.";case"shared":return"A page someone shared with you."}}function Qi(i){return i==="room"?"home":i==="page"?"duplicate":i==="map"?"place":i==="shared"?"paste":"grid"}function Zi(i,o,e,t,n){return c`<label class="np-check" title=${n??h}>
    <input type="checkbox" .checked=${M(i)} ?disabled=${e} @change=${s=>t(s.target.checked)} />
    <span>${o}</span>
  </label>`}function je(i,o,e){return c`<div class="new-step-head">
    <span class="new-step-num" aria-hidden="true">${i}</span>
    <span class="new-step-title">${o}</span>
    <span class="new-step-hint">${e}</span>
  </div>`}function es(i){return i?c`<span class="pick-tick" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg></span>`:c`<span class="pick-tick off" aria-hidden="true"></span>`}function ts(i,o,e,t,n,s){return c`<button type="button" class="np-chip ${i?"on":""}" aria-pressed=${i?"true":"false"} data-owner=${o.ownerId}
    title=${s??h} style=${e===void 0?h:`--c:${e}`} ?disabled=${t} @click=${()=>n(!i)}>
    <i class="np-dot" aria-hidden="true"></i><span class="np-chip-n">${o.name}</span>
  </button>`}function ns(i,o,e){let t=(n,s)=>{let a=o.devices.filter(r=>r.kind===n);return a.length===0?h:c`<div class="np-group" role="group" aria-label=${s}>
      <span class="np-kind">${x(n==="iphone"?"phone":"watch")}<span>${s}</span></span>
      <div class="np-chips">${a.map(r=>{let p=o.locked?.(r.ownerId);return ts(i.owners.some(d=>w(d,r.ownerId)),r,o.colorOf?.(r.ownerId),i.busy||p!==void 0,d=>e.onDevice(r.ownerId,d),p)})}</div>
    </div>`};return c`<div class="np-devices">${t("watch","Watches")}${t("iphone",N("iPhones","Phones"))}</div>`}function is(i,o,e){let t=Yi(o.hass);if(t.length===0)return c`<p class="np-none">No room in Home Assistant has anything in it yet. Give your devices an area there first.</p>`;let n=_(o.hass,i.areaId),s=new Set(j(i,n)),a=r=>r.map(p=>Zi(s.has(p.entityId),p.name,i.busy,d=>e.onEntity(p.entityId,d),p.entityId));return c`<label class="np-area"><span>Room</span>
      <select ?disabled=${i.busy} @change=${r=>e.onArea(r.target.value)}>
        <option value="" ?selected=${i.areaId===void 0} disabled>Pick a room</option>
        ${t.map(r=>c`<option value=${r.id} ?selected=${r.id===i.areaId}>${r.name}</option>`)}
      </select></label>
    ${i.areaId===void 0?h:c`<div class="np-room">
      ${n.controls.length===0?c`<p class="np-none">Nothing to tap in this room.</p>`:a(n.controls)}
      ${n.more.length===0?h:c`<p class="np-more">More in this room</p>${a(n.more)}`}
    </div>`}`}function ss(i,o,e){return o.pages.length===0?c`<p class="np-none">Your home has no page to start from yet.</p>`:c`<label class="np-area"><span>Page</span>
    <select ?disabled=${i.busy} @change=${t=>e.onFromPage(t.target.value)}>
      <option value="" ?selected=${i.fromPage===void 0} disabled>Pick a page</option>
      ${o.pages.map(t=>c`<option value=${B(t)} ?selected=${i.fromPage!==void 0&&w(i.fromPage,B(t))}>${Z(t)}</option>`)}
    </select></label>`}function as(i,o,e,t){let n=i.name===""?i.entityId:`${i.name} (${i.entityId})`;return c`<label class="np-miss" title=${i.entityId}>
    <span class="np-miss-n">${n}</span>
    <select ?disabled=${e.busy} aria-label=${`Use for ${n}`} @change=${s=>t.onSharedPick(i.entityId,s.target.value)}>
      <option value="" ?selected=${o===""}>Leave it (shows as missing)</option>
      ${i.choices.map(s=>c`<option value=${s.entityId} ?selected=${s.entityId===o}>${s.name}</option>`)}
    </select>
  </label>`}function rs(i,o,e){let t=i.shared??"",n=t.trim()===""?void 0:C(t),s=o.hass?.states??{},a=n?.ok===!0?ie(n.share,s):[],r=p=>{let d=p.target,l=d.files?.[0];d.value="",l!==void 0&&l.text().then(u=>e.onShared(u))};return c`<textarea class="np-paste" spellcheck="false" placeholder="Paste the shared page here" aria-label="Shared page text"
      .value=${M(t)} ?disabled=${i.busy} @input=${p=>e.onShared(p.target.value)}></textarea>
    <div class="np-paste-row">
      <label class="lib-new-btn np-file">Open a file…<input type="file" accept=".json,application/json,text/plain" hidden ?disabled=${i.busy} @change=${r} /></label>
      ${n===void 0?c`<span class="np-none">In Pages, a page's ··· has Share page.</span>`:n.ok?c`<span class="np-none">${Yt(Ne(n.share,s))}</span>`:c`<span class="np-none np-bad">${n.error}</span>`}
    </div>
    ${a.length===0?h:c`<div class="np-room np-misses">
      ${a.map(p=>as(p,i.sharedPicks?.[p.entityId]??"",i,e))}
    </div>`}`}function Ei(i,o,e){let t=q(i,o),n=["empty","room","page","shared","map"],s=o.devices.length>0;return c`<dialog class="new-dialog lib-new lib-new-page" aria-label="New page" @close=${()=>e.onClose()}
    @cancel=${a=>{a.preventDefault(),i.busy||e.onClose()}}>
    <form class="lib-new-form" @submit=${a=>{a.preventDefault(),t===void 0&&!i.busy&&e.onMake()}}>
      <div class="new-head">
        <h2>New page</h2>
        <span class="new-head-note">${s?"Name it, tick its devices, pick a start.":"Name it, pick a start."}</span>
        <span class="spacer"></span>
        <button type="button" class="icon lib-new-x" title="Cancel" aria-label="Cancel" ?disabled=${i.busy} @click=${()=>e.onClose()}>${x("close")}</button>
      </div>
      <div class="new-body">
        <section class="new-step step-name">
          ${je(1,"Name it","The name the page's card and the device show.")}
          <input type="text" class="new-name" .value=${M(i.name)} maxlength="80" autofocus aria-label="New page name"
            ?disabled=${i.busy} @input=${a=>e.onName(a.target.value)} />
        </section>
        ${s?c`<section class="new-step np-step-devices">
          ${je(2,"Which devices",i.ticksHint??"The devices that show it. Change it any time.")}
          ${ns(i,o,e)}
          ${o.waitOuts??h}
        </section>`:h}
        <section class="new-step step-shapes">
          ${je(s?3:2,"How it starts","Empty, or filled for you from a room or another page.")}
          <div class="np-starts" role="radiogroup" aria-label="How it starts">
            ${n.map(a=>{let r=i.start===a,p=a==="map"&&o.mapFloorId===void 0;return c`<button type="button" class="shape-card np-start ${r?"on":""}" role="radio" aria-checked=${r?"true":"false"}
                data-start=${a} ?disabled=${i.busy||p} title=${yi(a,o.mapRefusal)} @click=${()=>e.onStart(a)}>
                ${a==="map"?It("ALPHA"):h}
                <span class="shape-arts">${x(Qi(a))}</span>
                <span class="shape-card-name">${Ji[a]}</span>
                <span class="shape-card-note np-start-n">${yi(a,a==="map"?o.mapRefusal:void 0)}</span>
                ${es(r)}
              </button>`})}
          </div>
          ${i.start==="room"?is(i,o,e):i.start==="page"?ss(i,o,e):i.start==="shared"?rs(i,o,e):h}
        </section>
        ${i.note===void 0?h:c`<p class="lt-line ${i.note.kind}" role="status">${i.note.text}</p>`}
      </div>
      <div class="new-foot">
        <span class="new-count">${Xi(i,o,o.devices)}</span>
        <button type="button" class="lib-new-btn" ?disabled=${i.busy} @click=${()=>e.onClose()}>Cancel</button>
        <button type="submit" class="lib-new-btn primary" ?disabled=${t!==void 0||i.busy} title=${t??"Make the page"}>${i.busy?"Making\u2026":"Create"}</button>
      </div>
    </form>
  </dialog>`}function Ye(i){let o=i?.querySelector?.(qi);o&&(!o.open&&typeof o.showModal=="function"&&o.showModal(),o.querySelector("input.new-name")?.select())}var Ri=O`
  /* Wider than New menu, so the five starts sit in one row. */
  dialog.lib-new.lib-new-page { width: min(720px, calc(100vw - 32px)); }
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
  /* The starts: New menu's kind cards, five even across, one height. */
  .np-starts { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px; }
  .lib-new .np-start.shape-card { width: auto; min-width: 0; justify-content: flex-start; padding: 20px 6px 9px; }
  .lib-new .np-start .shape-arts { height: 28px; }
  .lib-new .np-start .shape-arts svg { width: 22px; height: 22px; }
  .lib-new .np-start:disabled { opacity: .5; }
  .np-start-n { display: -webkit-box; -webkit-line-clamp: 5; -webkit-box-orient: vertical; overflow: hidden; }
  .np-start .beta-pill { position: absolute; top: 5px; left: 6px; margin-left: 0 !important; }
  @media (max-width: 680px) {
    .np-starts { grid-template-columns: repeat(3, minmax(0, 1fr)); }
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
`;var ce=200,G=232,os=120,ds=80,ps=172,cs=116,Oi=190,Mi=G,_i=6,R=wt.screen;function Ai(i,o,e,t=R){if(W(i))return{top:0,height:t.height};let n=Ht(Bt(i,o),t),s=[...n.tiles,...Vt(i,t,{states:o})];if(s.length===0)return{top:0,height:t.height};let r=Wt(i,1,n.topInset,e)!==h?0:Math.max(0,n.topInset+Math.min(...s.map(d=>d.y))-_i),p=n.topInset+Math.max(...s.map(d=>d.y+d.height))+_i;return{top:r,height:Math.max(1,p-r)}}var ls=2e3,Xe=44,Hi=28,Wi={pages:"wrist-assistant-panel.all-pages.v2",status_pages:"wrist-assistant-panel.all-status-pages.v2"};function E(i){return["watch","iphone"].filter(o=>i.some(e=>e.kind===o))}var Je=new Map;function Ki(i){let o=Je.get(i);if(o!==void 0)return o;let e={view:"cards"};try{let t=window.localStorage.getItem(Wi[i]);(t?JSON.parse(t):{}).view==="board"&&(e.view="board")}catch{}return Je.set(i,e),e}function hs(i,o){let e={...Ki(i),...o};Je.set(i,e);try{window.localStorage.setItem(Wi[i],JSON.stringify(e))}catch{}}var A=(i,o="pages")=>(o==="status_pages"?Nn(i)?.dirty:cn(i)?.dirty)??!1,Bi=(i,o)=>`${i}|${o.toUpperCase()}`,m=class extends Qe{constructor(){super(...arguments);this.kind="pages";this.owners=[];this.ownersReady=!1;this.phones=!1;this.iconsTick=0;this.embedded=!1;this.searchText="";this.search="";this.screensFilter="all";this.cardPicks=new Map;this.moreOpen=!1;this.selecting=!1;this.selected=new Set;this.asking=!1;this.tickNotes=new Map;this.picksBusy=!1;this.hiddenAsked=new Map;this.freeFacts=new Map;this.saved=!1;this.hassDrawnAt=0;this.kindSeq=0;this.freeAsked=new Set;this.lib=new xt(this,()=>this.hassNow,()=>this.devices.map(e=>e.ownerId));this.photoTick=0;this.photos=new ln(()=>this.hassNow,()=>{this.photoTick+=1,this.requestUpdate()});this.photoUrl=e=>this.photos.url(e);this.photoSize=e=>this.photos.size(e);this.photoGlow=e=>this.photos.glow(e);this.photoOn=e=>this.photos.onUrl(e);this.photoOnMask=e=>this.photos.onMask(e);this.onWindowPointerDown=e=>{if(this.devicesOpen===void 0&&!this.moreOpen)return;let t=e.composedPath(),n=s=>t.some(a=>a instanceof HTMLElement&&a.classList.contains(s));this.devicesOpen!==void 0&&!n("ap-on-w")&&(this.devicesOpen=void 0),this.moreOpen&&!n("ap-more-w")&&(this.moreOpen=!1)};this.roomy=new Rn(this);this.colorsFor=Lt();this.colorOf=e=>Dt(this.colorsFor(this.owners),e);this.onKeyDown=e=>{e.key==="Escape"&&(this.devicesOpen!==void 0?(e.preventDefault(),this.devicesOpen=void 0):this.moreOpen?(e.preventDefault(),this.moreOpen=!1):this.itemAsk!==void 0?(e.preventDefault(),this.itemAsk=void 0):this.asking&&this.bulkBusy===void 0?(e.preventDefault(),this.asking=!1):this.selecting&&this.bulkBusy===void 0&&(e.preventDefault(),this.endSelect()))}}get hass(){return this.hassNow}set hass(e){let t=this.hassNow===void 0;this.hassNow=e;let n=Date.now();(t||n-this.hassDrawnAt>=ls)&&(this.hassDrawnAt=n,this.requestUpdate())}connectedCallback(){super.connectedCallback(),window.addEventListener("keydown",this.onKeyDown),window.addEventListener("pointerdown",this.onWindowPointerDown,!0)}disconnectedCallback(){super.disconnectedCallback(),window.removeEventListener("keydown",this.onKeyDown),window.removeEventListener("pointerdown",this.onWindowPointerDown,!0),clearTimeout(this.savedTimer)}willUpdate(e){if(e.has("kind")&&e.get("kind")!==void 0&&this.kindChanged(),e.has("focusOwner")&&(this.view==="board"&&this.focusOwner!==void 0?this.endSelect(!0):this.pruneSelected()),this.embedded&&e.has("searchText")&&(this.search=this.searchText),this.kind==="pages")for(let t of this.devices)this.freeAsked.has(t.ownerId)||this.readFree(t.ownerId);this.openNewPageAsked()}openNewPageAsked(){if(this.embedded||this.kind!=="pages"&&this.kind!=="status_pages")return;let e=Qn(this.kind);if(e===void 0)return;let t=this.lib.readState;if(t==="failed"||t==="unsupported"){Be();return}let n=this.lib.library,s=this.devices.find(a=>w(a.ownerId,e));if(!(n===void 0||s===void 0)){if(Be(),this.kind==="status_pages"||!this.mayMake||this.waiting(n).has(s.ownerId)){this.newPage(s);return}this.pageForm=Ge(this.nextCardName(),[s.ownerId],Li),this.updateComplete.then(()=>Ye(this.renderRoot))}}kindChanged(){this.kindSeq++,this.search="",this.endSelect(!0),this.newForm=void 0,this.pageForm=void 0,this.copyForm=void 0,this.screensFilter="all",this.moreOpen=!1,this.devicesOpen=void 0,this.picksNote=void 0,this.tickNotes=new Map,this.untickAsk=void 0}get filter(){return fn(this.focusOwner,this.devices)}filterDevice(){let e=this.filter;return e===z?void 0:this.devices.find(t=>t.ownerId===e)}get view(){return this.embedded||Jn(this.kind,this.filterDevice()?.ownerId)?"board":Fn(this.kind,Ki(this.kind).view)}get devices(){return nt(this.owners,this.phones)}waiting(e){let t=new Map;for(let n of this.devices)t.set(n.ownerId,{held:gt(e,n.ownerId,this.kind),free:!1});return ot(this.owners,t)}setFocus(e){e!==void 0&&this.endSelect(!0),this.picksNote=void 0,He(this.kind,e),this.onFocus?.(e)}setView(e){Cn(this.kind,e),hs(this.kind,{view:e}),e==="cards"&&He(this.kind,void 0),this.requestUpdate()}pickTab(e){Xn(this.kind,e===F),this.onFocus?.(e===z||e===F?void 0:e),this.pruneSelected(),this.requestUpdate()}currentTab(){return this.filterDevice()?.ownerId??(oe(this.kind)?F:z)}renderTabs(e,t){let n=this.currentTab(),s=D(e,this.kind),a=Yn({devices:t,current:n,total:s.length,countOf:d=>V(e,d,this.kind),shelved:s.filter(d=>d.owners.length===0).length}),r=(d,l,u,f="")=>{let b=d===n,$=d===z||d===F?void 0:this.colorOf(d);return c`<button type="button" role="tab" class="ap-chip ${f} ${b?"on":""}" id=${`pk-tab-${d}`} data-tab=${d}
        aria-selected=${b?"true":"false"} aria-controls="pk-tabpanel" style=${$===void 0?h:`--dc:${$}`}
        @click=${()=>this.pickTab(d)}>${$===void 0?h:c`<i class="ap-chip-dot" aria-hidden="true"></i>`}<span class="ap-chip-name">${l}</span>${u===void 0?h:c`<b class="ap-chip-n">${u}</b>`}</button>`},p=a.find(d=>d.key===F);return c`<div class="ap-tabs" role="tablist" aria-label="Devices">
      <div class="ap-chips">${a.filter(d=>d.key!==F).map(d=>r(d.key,d.label,d.count))}</div>
      ${p===void 0?h:r(F,`${p.count} not on a device`,void 0,"amber")}
    </div>`}flashSaved(){clearTimeout(this.savedTimer),this.saved=!0,this.savedTimer=setTimeout(()=>{this.saved=!1},En)}setSearch(e){this.search=e,this.pruneSelected()}async newPage(e){let t=this.hassNow,n=this.lib.store;if(t===void 0||n===void 0||this.picksBusy)return;this.newForm=void 0;let s=this.kind;if(A(e.ownerId,s)){this.picksNote={kind:"warn",text:ee(s,e.name)};return}let a=St(this.owners,this.lib.library,e.ownerId,s);if(!a.go){this.picksNote=a.note===void 0?void 0:{kind:"warn",text:`Not made on ${e.name}. ${a.note}`};return}let r=Y(),p=this.nextCardName(),d=s==="status_pages"?we(p,r):K(r,p);this.picksBusy=!0,this.picksNote=void 0;let l=!1;try{let u=await ye(Se(t),e.ownerId,s,{add:d});l=u.ok&&u.changed,u.ok||(this.picksNote={kind:"err",text:`Not made on ${e.name}. ${u.message}`})}catch(u){this.picksNote={kind:"err",text:X(u).message}}await n.refresh(),this.picksBusy=!1,l&&this.onOpenLibrary?.(s,r,e.ownerId)}get mayMake(){return this.hassNow?.user?.is_admin===!0}toggleNew(){if(!(this.newForm?.busy||this.pageForm?.busy)){if(this.newForm!==void 0||this.pageForm!==void 0){this.newForm=void 0,this.pageForm=void 0;return}if(this.kind==="pages"){let e=this.lib.library,t=e===void 0?new Set:this.waiting(e),n=Ii();this.pageForm=Ge(this.nextCardName(),Ti(this.devices,n,s=>t.has(s)),n===void 0?void 0:Di),this.updateComplete.then(()=>Ye(this.renderRoot));return}this.newForm={name:this.nextCardName(),busy:!1,preview:E(this.devices)[0]},this.updateComplete.then(()=>dn(this.renderRoot))}}pageSheetContext(){let e=this.lib.library,t=this.homeMapDoc(),n=xe(t),s=$e(t),a=e===void 0?[]:D(e,"pages").map(r=>r.item);return{...this.hassNow===void 0?{}:{hass:this.hassNow},pages:a,...n===void 0?{}:{mapFloorId:n},...s===void 0?{}:{mapRefusal:s}}}async makePage(){let e=this.pageForm,t=this.lib.store;if(e===void 0||e.busy||t===void 0)return;let n=this.pageSheetContext(),s=q(e,n);if(s!==void 0){this.pageForm={...e,note:{kind:"warn",text:e.name.trim()===""?`Give the ${k(this.kind)} a name.`:s}};return}let a=Ci(e,n,Y());if(a===void 0||!$t(this.owners,this.lib.library,e.owners,"pages"))return;let{note:r,...p}=e;this.pageForm={...p,busy:!0};let d=await t.createItem("pages",a);if(!d.ok){this.pageForm={...e,busy:!1,note:{kind:"err",text:`Not made. ${d.text}`}};return}e.start!=="shared"&&Ni(e.owners);for(let u of e.owners)await t.pick(u,"pages",d.reply.id,!0);this.pageForm=void 0;let l=this.devices.find(u=>e.owners.some(f=>w(f,u.ownerId)));_e(l?.kind??E(this.devices)[0]??"watch"),this.onOpenLibrary?.("pages",d.reply.id)}openCopy(e,t=[]){e.kind==="pages"&&(this.copyForm=en(e.id,e.name,De(e.owners,this.devices),t),this.updateComplete.then(()=>rn(this.renderRoot)))}openShare(e){if(e.kind!=="pages")return;let t=e.item,n=this.hassNow?.states??{};this.shareForm={name:e.name,text:jt(t,n),fileName:qt(t),entities:Ut(t,s=>Object.hasOwn(n,s)).length},this.updateComplete.then(()=>Qt(this.renderRoot))}pastedPage(e,t){let n=C(t);if(!n.ok)return{...e,shared:t};let s=this.hassNow?.states??{},a={...Gt(ie(n.share,s)),...e.sharedPicks??{}},r=e.name.trim()===""||e.name===this.nextCardName()?Z(n.share.page):e.name;return{...e,shared:t,sharedPicks:a,name:r}}copyHolders(e){let t=this.lib.library,n=t===void 0?void 0:D(t,"pages").find(s=>w(s.id,e.itemId));return De(n?.owners??[],this.devices)}async makeCopy(){let e=this.copyForm,t=this.lib.store;if(e===void 0||e.busy||t===void 0)return;let n=this.copyHolders(e);this.copyForm={...e,busy:!0};let s=await nn(t,e,n,this.devices);this.copyForm?.itemId===e.itemId&&(this.copyForm=s)}renderCopy(e){let t=this.copyHolders(e);return sn(e,t,{onTick:(n,s)=>{this.copyForm!==void 0&&(this.copyForm=tn(this.copyForm,t,n,s))},onName:n=>{this.copyForm!==void 0&&(this.copyForm={...this.copyForm,copyName:n,named:!0})},onMake:()=>{this.makeCopy()},onOpen:n=>{this.copyForm=void 0,this.onOpenLibrary?.("pages",n)},onClose:()=>{this.copyForm?.busy||(this.copyForm=void 0)}})}renderPageSheet(e,t){let n=this.lib.library,s=n===void 0?new Set:this.waiting(n),a=p=>{this.pageForm=p},r=this.pageSheetContext();return Ei(e,{...r,devices:t,colorOf:this.colorOf,locked:p=>{if(!s.has(p))return;let d=t.find(l=>l.ownerId===p);return J(d?.appVersion,d?.phoneMoves)},waitOuts:n===void 0?h:te(this.hassNow,this.owners,n,"pages")},{onName:p=>a({...e,name:p}),onDevice:(p,d)=>a(Fi(e,t,p,d)),onStart:p=>a(xi(e,p)),onArea:p=>{let{picked:d,...l}=e;a({...l,areaId:p})},onEntity:(p,d)=>a(Pi(e,_(r.hass,e.areaId),p,d)),onFromPage:p=>a({...e,fromPage:p}),onShared:p=>a(this.pastedPage(e,p)),onSharedPick:(p,d)=>a({...e,sharedPicks:{...e.sharedPicks??{},[p]:d}}),onMake:()=>{this.makePage()},onClose:()=>{e.busy||(this.pageForm=void 0)}})}nextCardName(){let e=this.lib.library,t=e===void 0?[]:D(e,this.kind).map(n=>n.item);return this.kind==="status_pages"?ut({schemaVersion:1,statusPages:t}):ht({schemaVersion:1,pages:t})}async makeCard(){let e=this.newForm,t=this.lib.store;if(e===void 0||e.busy||t===void 0)return;let n=e.name.trim();if(n===""){this.newForm={...e,note:{kind:"warn",text:`Give the ${k(this.kind)} a name.`}};return}let{note:s,...a}=e;this.newForm={...a,busy:!0};let r=Y(),p=e.mapPage===!0?xe(this.homeMapDoc()):void 0,d=this.kind==="status_pages"?{schemaVersion:1,statusPages:[we(n,r)]}:{schemaVersion:1,pages:[p===void 0?K(r,n):ne(r,n,p)]},l=await t.createItem(this.kind,d);if(!l.ok){this.newForm={...e,busy:!1,note:{kind:"err",text:`Not made. ${l.text}`}};return}this.newForm=void 0,_e(e.preview??E(this.devices)[0]??"watch"),this.onOpenLibrary?.(this.kind,l.reply.id)}open(e){this.onOpenLibrary?.(e.kind,e.id,this.focusOwner)}async tick(e,t,n){let s=this.lib.store;if(s===void 0||n&&!Pt(this.owners,this.lib.library,t,e.kind))return;this.dropTickNote(S(e)),this.untickAsk=void 0;let a={item:e.name,device:this.devices.find(b=>b.ownerId===t)?.name??"the device"};if(!n){this.untickAsk=await At(this.hassNow,s,t,e.kind,e.id,a);return}let r=S(e);if(!(await Ie(this.hassNow,s,t,e.kind,e.id,!0,a,{onUndone:()=>this.dropTickNote(r)})).ok||e.kind!=="pages")return;let d=await this.readFree(t),l=this.lib.library,u=this.devices.find(b=>b.ownerId===t)?.name;if(!d||l===void 0||u===void 0||V(l,t,"pages")<2)return;let f=dt([u]);f!==void 0&&(this.tickNotes=new Map(this.tickNotes).set(r,{kind:"ok",text:f}))}async untickNow(e){let t=this.lib.store;if(this.untickAsk=void 0,t===void 0)return;let n=S({id:e.itemId}),s=await Ie(this.hassNow,t,e.ownerId,e.kind,e.itemId,!1,e.names,{onUndone:()=>this.dropTickNote(n)});s.note!==void 0&&(this.tickNotes=new Map(this.tickNotes).set(n,s.note))}dropTickNote(e){if(!this.tickNotes.has(e))return;let t=new Map(this.tickNotes);t.delete(e),this.tickNotes=t}async readFree(e){let t=this.hassNow;if(t===void 0)return!1;this.freeAsked.add(e);try{let s=(await et(t,e,"pages")).multiple_pages===!1;return this.freeFacts.get(e)!==s&&(this.freeFacts=new Map(this.freeFacts).set(e,s)),s}catch{return this.freeFacts.get(e)??!1}}async changePicks(e,t,n){let s=this.hassNow,a=this.lib.store;if(s===void 0||a===void 0||this.picksBusy)return;let r=this.kind;if(A(e.ownerId,r)){this.picksNote={kind:"warn",text:ee(r,e.name)};return}let p=this.kindSeq,d="hidden"in t,l=Bi(e.ownerId,t.id);this.picksBusy=!0,this.picksNote=void 0,d?this.hiddenAsked=new Map(this.hiddenAsked).set(l,t.hidden):n!==void 0&&(this.orderAsked={ownerId:e.ownerId,kind:r,ids:bn(n,t.id,t.before)});let u=this.orderAsked,f;try{let b=await ye(Se(s),e.ownerId,r,t);b.ok&&this.flashSaved(),b.ok||(f={kind:"err",text:`${d?"Not changed":"Not moved"} on ${e.name}: ${b.message.replace(/\.$/,"")}.`})}catch(b){f={kind:"err",text:X(b).message}}if(await a.refresh(),this.picksBusy=!1,d){let b=new Map(this.hiddenAsked);b.delete(l),this.hiddenAsked=b}else this.orderAsked===u&&(this.orderAsked=void 0);p===this.kindSeq&&(this.picksNote=f)}shownNow(){let e=this.lib.library;return e===void 0?[]:this.shownOf(e)}onTab(e){if(this.view==="cards"){let t=this.filterDevice();if(t!==void 0)return Ce(e,t,this.kind,this.search).picks.map(n=>n.entry);if(oe(this.kind))return Fe(e,this.kind,this.search).filter(n=>n.owners.length===0)}return Fe(e,this.kind,this.search)}shownOf(e){let t=this.onTab(e);return this.kind!=="pages"||this.screensFilter==="all"?t:t.filter(n=>ui(this.screensFilter,n.item))}emptyHere(e){if(this.kind==="pages"&&this.screensFilter!=="all"&&this.search.trim()==="")return mi();if(this.view==="cards"&&this.search.trim()===""){let t=this.filterDevice(),n=k(this.kind,2),s=this.lib.library;if(t!==void 0)return s!==void 0&&this.waiting(s).has(t.ownerId)?ue(n,t.name,t.appVersion,t.phoneMoves):`No ${n} on ${t.name} yet.`;if(oe(this.kind))return`Every ${k(this.kind)} is on a device.`}return Oe(e,this.search,this.kind)}pickedItems(){return this.shownNow().filter(e=>this.selected.has(S(e)))}pruneSelected(){this.selected.size!==0&&(this.selected=di(this.selected,this.shownNow().map(S)))}startSelect(){this.selecting=!0,this.itemAsk=void 0,this.bulkNote=void 0}endSelect(e=!1){this.bulkBusy!==void 0&&!e||(this.selecting=!1,this.selected=new Set,this.anchor=void 0,this.asking=!1,this.bulkNote=void 0)}cardClick(e,t){let n=e.metaKey||e.ctrlKey;if(!this.selecting&&!n){this.open(t);return}e.preventDefault(),e.stopPropagation(),this.pick(t,e.shiftKey&&this.selecting&&!n)}pick(e,t){if(this.bulkBusy!==void 0)return;this.selecting||this.startSelect();let n=S(e);this.selected=t?ai(this.selected,this.shownNow().map(S),this.anchor,n):si(this.selected,n),this.anchor=n,this.bulkNote=void 0,this.selected.size===0&&(this.asking=!1)}selectShown(e){if(this.bulkBusy!==void 0)return;let t=this.shownNow().map(S);this.selected=e?ri(this.selected,t):oi(this.selected,t),this.bulkNote=void 0,this.selected.size===0&&(this.asking=!1)}toggleAsk(){this.bulkBusy===void 0&&(this.asking=!this.asking,this.bulkNote=void 0,this.asking&&this.updateComplete.then(()=>{this.renderRoot.querySelector?.(".pk-bar .pk-bar-cancel")?.focus()}))}runDelete(){let e=this.pickedItems();e.length!==0&&(this.asking=!1,this.anchor=void 0,this.deleteEntries(e),this.pruneSelected())}deleteEntries(e){let t=this.hassNow,n=this.lib.store;if(t===void 0||n===void 0||this.bulkBusy!==void 0)return;let s=this.devices,a=de(e,s,A),r=Ke({kind:a.kind,gone:[],kept:a.kept,failed:[],stuck:[],taps:[]});if(this.bulkNote=a.kept.length>0?r:void 0,a.items.length===0)return;let p=a.items.length;yt({text:`Deleted ${p===1?a.items[0].name:ci(a.kind,p)}.`,hide:a.items.map(d=>vt(a.kind,d.id)),send:async()=>{let d;try{d=Ke(await pi(_t(t),{...a,kept:[]},s))}catch(l){d={kind:"err",text:X(l).message}}return await n.refresh(),d.kind==="ok"?void 0:d.text}})}renderItemDelete(e,t){return c`<button type="button" class=${t} title=${`Delete ${e.name}`} aria-label=${`Delete ${e.name}`}
      ?disabled=${this.bulkBusy!==void 0}
      @click=${n=>{n.stopPropagation(),this.itemAsk=S(e)}}>${x("delete")}</button>`}renderItemAsk(e,t,n){let s=de([e],t,A),a=We(s,t),r=()=>{this.itemAsk=void 0},p=()=>{r(),this.deleteEntries([e])},d=n!==void 0&&e.owners.some(u=>w(u,n.ownerId))&&e.owners.some(u=>!w(u,n.ownerId))?n:void 0,l=s.items.length>0;return c`<div class="ap-ask" role="alertdialog" aria-label=${`Delete ${e.name}?`} @click=${u=>u.stopPropagation()}>
      <span><b>Delete ${e.name}?</b> ${a.body}</span>
      <span class="ap-ask-acts">
        ${l?d===void 0?c`<button type="button" class="ap-ask-btn danger" @click=${p}>Really delete</button>`:c`<button type="button" class="ap-ask-btn danger" title=${`Take it off ${d.name} only`}
              @click=${()=>{r(),this.tick(e,d.ownerId,!1)}}>${Vn}</button>
            <button type="button" class="ap-ask-btn danger" title="Delete it on every device" @click=${p}>${zn}</button>`:h}
        <button type="button" class="ap-ask-btn" @click=${r}>${l?"Cancel":"Close"}</button>
      </span>
    </div>`}render(){let e=this.devices;if(e.length===0&&!this.ownersReady)return c`<div class="ap-page"><div class="ap-wrap"><p class="ap-empty">Loading…</p></div></div>`;if(this.embedded)return this.renderEmbedded();let t=this.kind,n=this.lib.library,s=this.lib.readState,a=this.filterDevice(),r=k(t,2),p=this.view,d=n===void 0?s==="unsupported"?be:s==="failed"?this.lib.store?.readError??"Could not read the library.":`Reading the ${r}\u2026`:un(D(n,t).length,t),l=n!==void 0&&s==="failed";return c`<div class="ap-page"><div class="ap-wrap">
      <div class="ap-head">
        <div class="ap-head-text">
          <h1>${Le(t)}</h1>
          <p class="ap-lead">${d}</p>
        </div>
        <div class="ap-head-acts">
          ${this.renderSearch()}
          ${this.renderMore(n,a,p)}
          ${e.length===0?h:this.renderNew(a,e)}
        </div>
      </div>
      ${this.renderTwoScreensCard(n)}
      ${this.newForm===void 0?h:this.renderNewDialog(this.newForm,e)}
      ${this.pageForm===void 0?h:this.renderPageSheet(this.pageForm,e)}
      ${this.copyForm===void 0?h:this.renderCopy(this.copyForm)}
      ${this.shareForm===void 0?h:Jt(this.shareForm,{onSaid:u=>{this.shareForm!==void 0&&(this.shareForm={...this.shareForm,...u===void 0?{}:{said:u}})},onClose:()=>{this.shareForm=void 0}})}
      ${l?c`<p class="ap-warn" role="status">Could not read the library again: ${this.lib.store?.readError??""} It shows as last read.</p>`:h}
      ${n===void 0?h:te(this.hassNow,this.owners,n,t)}
      <div class="ap-surface ${p==="board"?"on-board":"on-cards"}" role="region" aria-label=${`Your ${r}`}>
        ${this.renderTools(n,e,p)}
        ${this.selecting&&p!=="board"?this.renderBar(e):h}
        <div class="ap-body" id=${p==="cards"?"pk-tabpanel":h} role=${p==="cards"?"tabpanel":h}>
          ${n===void 0?c`<p class="ap-empty">${d}</p>`:p==="cards"?c`${this.renderPicksNote()}${this.renderAll(n,e)}`:a!==void 0?this.renderFocus(n,Ce(n,a,t,this.search),e):this.renderBoardAll(n,e)}
        </div>
        <p class="ap-foot-line">${gn(t,a,this.selecting&&(a===void 0||p==="cards"),p)}</p>
      </div>
    </div></div>`}renderTwoScreensCard(e){return this.kind!=="pages"||e===void 0||D(e,"pages").length===0||bi()?h:c`<p class="ap-tip" role="note">
      ${x("info")}<span>${gi()}</span>
      <button type="button" class="ap-tip-x" title="Dismiss" aria-label="Dismiss"
        @click=${()=>{vi(),this.requestUpdate()}}>Got it</button>
    </p>`}renderEmbedded(){let e=this.lib.library,t=this.devices,n=k(this.kind,2),s=this.lib.readState;if(e===void 0){let r=s==="unsupported"?be:s==="failed"?this.lib.store?.readError??"Could not read the library.":`Reading the ${n}\u2026`;return c`<p class="ap-empty">${r}</p>`}if(t.length===0)return c`<p class="ap-empty">No device can have ${n}.</p>`;let a=D(e,this.kind).length===0?c`<p class="ap-empty">No ${n} yet.</p>`:this.renderBoardAll(e,t);return c`${this.saved?c`<span class="bd-saved ap-embed-saved" role="status">${x("check")}<span>Saved</span></span>`:h}${te(this.hassNow,this.owners,e,this.kind)}${a}`}renderAll(e,t){let n=this.renderEmptyLibrary(e,t);if(n!==void 0)return n;let s=this.shownOf(e);if(s.length===0)return c`<p class="ap-empty">${this.emptyHere(t)}</p>`;let a=this.waiting(e);return c`<div class="ap-grid ${this.comparingScreens()?"differ":""}" role="list">${s.map(r=>this.renderCard(e,r,t,a))}</div>`}renderEmptyLibrary(e,t){if(t.length===0||D(e,this.kind).length>0)return;let n=this.mayMake,s=n?void 0:this.filterDevice(),a=this.waiting(e),r=a.size>0;return c`<div class="ap-empty-lib">${qn(this.kind==="pages"?"pages":"status-pages",{note:c`<p class="ap-empty-note">${mn(this.kind,n,s?.name)}</p>
        ${r?c`<p class="ap-empty-wait">${st(k(this.kind,2),at(t,a),rt(t,a))}</p>`:h}`,actions:n?c`<button type="button" class="ap-new-btn" ?disabled=${this.newForm?.busy===!0} @click=${()=>this.toggleNew()}>
        ${x("plus")}<span>New ${k(this.kind)}</span></button>`:s!==void 0?c`<button type="button" class="ap-new-btn" ?disabled=${this.picksBusy||this.lib.library===void 0} @click=${()=>{this.newPage(s)}}>
        ${x("plus")}<span>New ${k(this.kind)}</span></button>`:h})}</div>`}renderTools(e,t,n){let s=k(this.kind,2),a=this.kind==="pages"&&this.screensFilter==="differ"&&(this.filterDevice()===void 0||n==="cards");return c`<div class="ap-tools">
      ${On(n,r=>this.setView(r),s)}
      ${n==="board"?Mn(Me(),r=>{Ln(r),this.requestUpdate()}):h}
      ${a?c`<button type="button" class="ap-chip ap-filter-chip on" data-filter="differ"
        title=${`Showing only the pages the watch and the ${N("iPhone","phone")} arrange apart. Click to show every page.`}
        @click=${()=>this.setScreensFilter("all")}><span class="ap-chip-name">${Ue}</span>${x("close")}</button>`:h}
      ${this.saved?c`<span class="bd-saved" role="status">${x("check")}<span>Saved</span></span>`:h}
      ${n==="cards"&&e!==void 0&&t.length>0?this.renderTabs(e,t):h}
    </div>`}renderSearch(){return c`<label class="pk-search ap-search">
      ${x("search")}
      <input type="search" class="pk-search-input" .value=${this.search} placeholder="Search by name" aria-label=${`Search ${k(this.kind,2)}`}
        @input=${e=>this.setSearch(e.target.value)} />
    </label>`}setScreensFilter(e){this.screensFilter=e,this.pruneSelected()}renderMore(e,t,n){if(!(t===void 0||n==="cards"))return h;let a=this.moreOpen,r=this.selecting,p=this.bulkBusy!==void 0,d=k(this.kind,2),l=()=>{this.moreOpen=!1},u=(f,b,$)=>c`<button type="button" class="ap-more-row" role="menuitemradio"
      aria-checked=${this.screensFilter===f?"true":"false"} data-filter=${f} title=${$}
      @click=${()=>{l(),this.setScreensFilter(f)}}>
      <span class="ap-more-mark" aria-hidden="true">${this.screensFilter===f?x("check"):h}</span><span>${b}</span></button>`;return c`<span class="ap-more-w">
      <button type="button" class="ap-more-btn ${a||r||this.screensFilter!=="all"?"on":""}" aria-haspopup="menu" aria-expanded=${a?"true":"false"}
        title="More" aria-label="More"
        @click=${()=>{this.moreOpen=!a}}>${x("more")}</button>
      ${a?c`<div class="ap-more-pop" role="menu" aria-label="More">
        <button type="button" class="ap-more-row" role="menuitemcheckbox" aria-checked=${r?"true":"false"}
          title=${r?`Back to opening one ${k(this.kind)} at a time`:`Pick several ${d} to delete together`}
          ?disabled=${p||e===void 0}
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
      </div>`;let s=this.mayMake,a=this.newForm!==void 0||this.pageForm!==void 0;return c`<div class="ap-new">
      <button type="button" class="ap-new-btn ${a?"on":""}" aria-expanded=${a?"true":"false"}
        ?disabled=${!s||this.newForm?.busy===!0||this.pageForm?.busy===!0}
        title=${s?`Make ${se(this.kind)} no device has yet`:hn(this.kind)}
        @click=${()=>this.toggleNew()}>
        ${x("plus")}<span>${n}</span></button>
    </div>`}renderNewDialog(e,t){let n=$e(this.homeMapDoc());return on(this.kind,e,E(t),{onName:s=>{this.newForm={...e,name:s}},onPreview:s=>{this.newForm={...e,preview:s}},onMapPage:s=>{this.newForm={...e,mapPage:s}},onMake:()=>{this.makeCard()},onClose:()=>{e.busy||(this.newForm=void 0)}},this.kind==="pages"?n===void 0?{}:{refusal:n}:void 0)}homeMapDoc(){return tt(this.hassNow,()=>this.requestUpdate())?.doc}ticksInput(e,t,n,s){let a=this.lib.store,r=S(t),p=a?.noteFor(t.kind,t.id),d=p===void 0?this.tickNotes.get(r):{kind:"warn",text:p},l=this.untickAsk,u=l!==void 0&&l.kind===t.kind&&w(l.itemId,t.id)?l:void 0,f=this.hassNow?.user?.is_admin,b=t.kind==="pages"?Et(t.item):[];return{library:e,kind:t.kind,itemId:t.id,devices:n,colorOf:this.colorOf,skips:b,...a===void 0?{}:{pending:a.pending},...d===void 0?{}:{note:d.text,noteKind:d.kind},...u===void 0?{}:{ask:{ownerId:u.ownerId,text:u.text,onRemove:()=>{this.untickNow(u)},onCancel:()=>{this.untickAsk=void 0}}},...f===void 0?{}:{admin:f},locked:$=>{let I=mt(e,$,t.kind,t.id);if(I&&A($,t.kind))return ee(t.kind,n.find(P=>P.ownerId===$)?.name??"This device");if(!I&&s.has($)){let P=n.find(v=>v.ownerId===$);return J(P?.appVersion,P?.phoneMoves)}}}}renderCardDevices(e,t,n,s){let a=S(t),r=this.ticksInput(e,t,n,s),p=!this.selecting&&(this.devicesOpen===a||r.ask!==void 0),d=Rt(t.owners,n);return c`<div class="ap-on-w">
      <button type="button" class="ap-on ${p?"open":""}" aria-expanded=${p?"true":"false"}
        title=${`Which devices ${t.kind==="status_pages"?"have":"show"} ${t.name}`} tabindex=${this.selecting?"-1":"0"}
        @click=${l=>{this.selecting||(l.stopPropagation(),this.devicesOpen=p?void 0:a,p&&(this.untickAsk=void 0))}}>
        ${Ot(t.owners,this.colorOf)}
        <span class="ap-on-t ${t.owners.length===0?"none":""}">${d}</span>
        ${r.note===void 0?h:c`<span class="ap-on-note ${r.noteKind??"warn"}" title=${r.note}>${x("info")}</span>`}
      </button>
      <span class="ap-go" aria-hidden="true">${x("right")}</span>
      ${p?c`<div class="ap-pop" @click=${l=>l.stopPropagation()}>
        ${ni({kind:t.kind==="status_pages"?"status_pages":"pages",rows:Pe(r),...r.ask===void 0?{}:{ask:r.ask},...r.note===void 0?{}:{note:r.note},...r.noteKind===void 0?{}:{noteKind:r.noteKind},onPick:(l,u)=>{this.tick(t,l,u)}})}
      </div>`:h}
    </div>`}renderCard(e,t,n,s){let a=this.selecting,r=S(t),p=a&&this.selected.has(r),d=this.filterDevice()??Ee(t,n),l=this.openTitle(t),u=!a&&this.itemAsk===r,f=t.owners.length===0,b=this.screensLineOf(t,n),$=this.devicesOpen===r||this.untickAsk!==void 0&&w(this.untickAsk.itemId,t.id)&&this.untickAsk.kind===t.kind;return c`<div class="ap-card ${f?"none":""} ${a?"picking":""} ${p?"picked":""} ${u?"asking":""} ${$?"over":""}"
      role="listitem" data-card=${r} title=${l} @click=${I=>this.cardClick(I,t)}>
      <div class="ap-well">
        <div class="ap-thumb" aria-hidden="true">
          ${t.kind==="status_pages"?this.renderStatusThumb(t):this.renderCardPictures(e,t,d,n)}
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
          ${a?c`<input type="checkbox" class="pk-card-pick" .checked=${M(p)} ?disabled=${this.bulkBusy!==void 0}
            aria-label=${l}
            @click=${I=>{I.stopPropagation(),this.pick(t,I.shiftKey)}} />`:h}
          <button type="button" class="ap-open" title=${l} tabindex=${a?"-1":"0"}>
            <b class="ap-name">${t.name}</b>
            <small class="ap-detail">${ae(t)}</small>
          </button>
        </div>
        ${this.renderCardDevices(e,t,n,s)}
      </div>
      ${u?c`<div class="ap-ask-w" @click=${I=>I.stopPropagation()}>${this.renderItemAsk(t,n)}</div>`:h}
    </div>`}screensLineOf(e,t){return e.kind==="pages"?hi(e.item,e.owners,t):void 0}renderCopyButton(e){return c`<button type="button" class="ap-del ap-copy" title=${e.owners.length<2?Te:`Make a copy of ${e.name} for some devices`} aria-label=${`Make a copy of ${e.name}`}
      ?disabled=${e.owners.length<2}
      @click=${t=>{t.stopPropagation(),this.openCopy(e)}}>${x("duplicate")}</button>`}openTitle(e){if(this.selecting){let t=this.selected.has(S(e));return`${t?"Let":"Pick"} ${e.name}${t?" go":""}`}return Re(e.name)}boardColumns(e,t){let n=this.waiting(e);return t.map(s=>({device:s,color:this.colorOf(s.ownerId),count:V(e,s.ownerId,this.kind),...n.has(s.ownerId)?{blocked:_n(s.appVersion,J(s.appVersion,s.phoneMoves))}:{}}))}renderBoardAll(e,t){let n=this.renderEmptyLibrary(e,t);if(n!==void 0)return n;if(t.length===0)return c`<p class="ap-empty">${Oe(t,this.search,this.kind)}</p>`;let s=this.waiting(e),a=this.shownOf(e);return this.renderBoardOf(e,t,[{key:"all",rows:a.map(r=>this.boardRow(e,r,t,s)),empty:this.emptyHere(t)}])}renderBoardOf(e,t,n,s){let a=k(this.kind),r=k(this.kind,2);return Hn({label:`${Le(this.kind)} on each device`,thing:a.charAt(0).toUpperCase()+a.slice(1),columns:this.boardColumns(e,t),...s===void 0?{}:{focus:s},onFocus:p=>this.setFocus(p),wide:this.roomy.wide,ordered:!0,focusTitle:p=>`See ${p.name}'s ${r} in its order, and drag to change it`,sections:n,...this.embedded?{}:{legend:{tick:"On that device",focus:"See a device's order and drag it",saves:"Saves at once, with Undo",...this.kind==="pages"?{eye:"Hidden there, keeps its place"}:{}}},...this.selecting&&s===void 0?{pinned:this.renderBar(t)}:{}})}boardRow(e,t,n,s,a){let r=this.ticksInput(e,t,n,s),p=Pe(r),d=t.kind==="pages"?t.item:void 0,l=d===void 0?0:Q(d).length,u=d!==void 0&&l>0&&(r.skips?.length??0)>=l,f=p.map(v=>{if(!v.on&&!v.busy&&s.has(v.ownerId))return{dashTitle:v.title};let L={chip:{...v,title:An(v)},onPick:le=>{this.tick(t,v.ownerId,le)}};if(a?.order!==void 0&&v.on&&w(v.ownerId,a.device.ownerId)&&(L.order=a.order.at+1),v.on&&v.device==="watch"&&u?(L.note="shows nothing",L.noteWarn=!0,L.noteTitle=`Every tile on ${t.name} is ${N("iPhone","phone")} only, so ${v.name} shows an empty page.`):v.skips!==void 0&&(L.note=v.skips.text,L.noteTitle=v.skips.title),a?.pick!==void 0&&w(v.ownerId,a.device.ownerId)&&t.kind==="pages"){let le=Bi(a.device.ownerId,t.id),he=this.hiddenAsked.get(le)??a.pick.hidden;L.eye={hidden:he,busy:this.picksBusy,title:he?`Show ${t.name} on ${a.device.name} again`:`Hide here: keep ${t.name} on ${a.device.name} without showing it`,onToggle:()=>{this.changePicks(a.device,{id:t.id,hidden:!he})}}}return L}),b=this.selecting&&a===void 0,$=S(t),I=this.screensLineOf(t,n),P={key:$,name:t.name,detail:I===void 0?ae(t):`${ae(t)} \xB7 ${I}`,picture:this.rowPictures(t,n,a?.pick!==void 0?a.device:void 0),openTitle:a?.pick!==void 0?`${Re(t.name)}. Alt+Up or Alt+Down moves it.`:this.openTitle(t),onOpen:v=>{if(a?.pick!==void 0&&!v.metaKey&&!v.ctrlKey){this.open(t);return}this.cardClick(v,t)},cells:f,...a!==void 0&&a.pick===void 0?{dim:!0}:{},...a?.drag===void 0?{}:{drag:a.drag},...r.ask===void 0?{}:{ask:r.ask},...r.note===void 0?{}:{note:{text:r.note,kind:r.noteKind??"warn"}},peek:()=>({picture:t.kind==="status_pages"?this.renderStatusThumb(t):this.renderThumbs(e,t,Ee(t,n),n),where:Pn(t,n,a?.order===void 0?void 0:{device:a.device,at:a.order.at})})};return b?P.select={picked:this.selected.has($),disabled:this.bulkBusy!==void 0,label:this.openTitle(t),onPick:v=>this.pick(t,v.shiftKey)}:(P.actions=this.renderItemDelete(t,"bd-act danger"),P.more=this.rowMore(t,a),this.itemAsk===$&&(P.under=this.renderItemAsk(t,n,a?.device))),P}rowMore(e,t){let n=[{label:"Open",onPick:()=>this.open(e)}];e.kind==="pages"&&(n.push({label:"Make a copy\u2026",disabled:e.owners.length<2,title:e.owners.length<2?Te:`Make a copy of ${e.name} for some of its devices`,onPick:()=>this.openCopy(e,t===void 0?[]:[t.device.ownerId])}),n.push({label:"Share page\u2026",title:`${e.name} as text, to send to someone else`,onPick:()=>this.openShare(e)}));let s=t?.order;if(t!==void 0&&s!==void 0){let a=s.ids[0],r=p=>{this.changePicks(t.device,{id:e.id,before:p},[...s.ids])};s.at>0&&a!==void 0&&n.push({label:"Move to top",onPick:()=>r(a)}),s.at<s.ids.length-1&&n.push({label:"Move to bottom",onPick:()=>r(null)})}else t===void 0&&n.push({label:"Pick several",title:`Pick several ${k(this.kind,2)} to delete together`,onPick:()=>this.pick(e,!1)});return n}rowPictures(e,t,n){if(e.kind==="status_pages")return this.rowPicture(e,n);let s=E(t),a=s.length===0?["watch"]:s,r=p=>n?.kind===p?n:t.find(d=>d.kind===p&&e.owners.some(l=>w(l,d.ownerId)));return c`<span class="ap-pics">${a.map(p=>this.rowPicture(e,r(p),p))}</span>`}rowPicture(e,t,n){let s=Me()==="compact";if(e.kind==="status_pages")return Un({page:e.item,hass:this.hassNow,width:s?re:this.roomy.size(Xe),tick:this.iconsTick,...this.icons===void 0?{}:{icons:this.icons}});let a=this.appVersionOf(t),r=(n??t?.kind)==="iphone",p=s?r?Math.round(re*Hi/Xe):re:this.roomy.size(r?Hi:Xe);return Ae({page:e.item,width:p,tick:this.iconsTick,iphone:r,...this.hassNow===void 0?{}:{states:this.hassNow.states},...this.icons===void 0?{}:{icons:this.icons},...a===void 0?{}:{appVersion:a},photo:this.photoUrl,photoSize:this.photoSize,photoGlow:this.photoGlow,photoOn:this.photoOn,photoOnMask:this.photoOnMask,photoTick:this.photoTick,...r?{homeMap:this.homeMapDoc()}:{}})}appVersionOf(e){return e===void 0?void 0:Ze(this.owners.find(t=>w(t.owner_watch_id,e.ownerId)))}renderFocus(e,t,n){let{device:s}=t,a=this.orderAsked,r=a!==void 0&&a.ownerId===s.ownerId&&a.kind===this.kind?a.ids:void 0,p=wn(t.picks,r),d=p.map(P=>P.id),l=V(e,s.ownerId,this.kind),u=this.search.trim()===""&&!this.picksBusy,f=this.waiting(e),b=k(this.kind,2),$=p.map((P,v)=>this.boardRow(e,P.entry,n,f,{device:s,pick:P,drag:this.rowDrag(P,v,d,s,u),order:{at:v,ids:u?d:[]}})),I=t.rest.map(P=>this.boardRow(e,P,n,f,{device:s}));return c`${this.renderFocusHead(s,l)}
      ${this.renderPicksNote()}
      ${this.renderBoardOf(e,n,[{key:"on",title:vn(s),count:l,hint:yn(s),rows:$,empty:f.has(s.ownerId)&&this.search.trim()===""?ue(b,s.name,s.appVersion,s.phoneMoves):In(s,this.kind,this.search,t.rest.length)},...Sn(l,t.rest.length,this.search)?[{key:"rest",title:xn(s),count:t.rest.length,hint:$n(s),rows:I,empty:this.search.trim()===""?`Every ${k(this.kind)} in your home is on ${s.name}.`:`No other ${k(this.kind)} has that name.`}]:[]],s.ownerId)}
      <p class="lt-line bd-foot-line">${l} ${l===1?k(this.kind):b} on ${s.name}.</p>`}renderPicksNote(){return this.picksNote===void 0?h:c`<p class="lt-line ${this.picksNote.kind}" role="status">${this.picksNote.text}</p>`}renderFocusHead(e,t){let n=it(e.kind,e.platform),s=k(this.kind,t);return Bn({device:e,color:this.colorOf(e.ownerId),text:`${t} ${s}, in the order the ${n} ${this.kind==="pages"?"shows":"keeps"} them`,...this.onOpenScreen===void 0?{}:{onOwn:a=>this.onOpenScreen?.(e.ownerId,e.kind,a)},onAll:()=>this.setFocus(void 0)})}rowDrag(e,t,n,s,a){let r=this.overId!==void 0&&w(this.overId,e.id)&&this.dragId!==void 0&&!w(this.dragId,e.id),p=d=>{d!==void 0&&this.changePicks(s,{id:e.id,before:d},[...n])};return{on:a,dragging:this.dragId!==void 0&&w(this.dragId,e.id),over:r,below:r&&n.findIndex(d=>w(d,this.dragId))<t,onStart:d=>{a&&(this.dragId=e.id,d.dataTransfer?.setData("text/plain",e.id),d.dataTransfer&&(d.dataTransfer.effectAllowed="move"))},onOver:d=>{this.dragId!==void 0&&(d.preventDefault(),this.overId!==e.id&&(this.overId=e.id))},onDrop:d=>{d.preventDefault();let l=this.dragId;this.dragId=void 0,this.overId=void 0;let u=l===void 0?void 0:kn(n,l,e.id);u!==void 0&&this.changePicks(s,u,[...n])},onEnd:()=>{this.dragId=void 0,this.overId=void 0},onKey:d=>{!d.altKey||!a||d.key!=="ArrowUp"&&d.key!=="ArrowDown"||(d.preventDefault(),d.key==="ArrowUp"?p(t>0?n[t-1]:void 0):p(t<n.length-1?n[t+2]??null:void 0))}}}renderBar(e){let t=this.shownNow(),n=t.filter(f=>this.selected.has(S(f))),s=n.length,a=this.bulkBusy!==void 0,r=s===0,p=t.length>0&&t.every(f=>this.selected.has(S(f))),d=a?void 0:this.bulkNote,l=k(this.kind),u=k(this.kind,2);return c`<div class="pk-bar" role="group" aria-label=${`Act on the picked ${u}`}>
      <span class="pk-bar-count" role="status">${this.bulkBusy??(r?`Pick ${se(this.kind)} to start.`:`${s} picked`)}</span>
      <button type="button" class="ghost small" ?disabled=${a||t.length===0}
        title=${p?`Let the ${u} on screen go`:`Pick every ${l} the search has left`}
        @click=${()=>this.selectShown(!p)}>${p?"None":"All shown"}</button>
      ${d===void 0?h:c`<span class="pk-bar-said ${d.kind}">${d.text}</span>`}
      <span class="pk-bar-gap" aria-hidden="true"></span>
      ${this.asking&&!r?this.renderDeleteAsk(n,e):c`<button type="button" class="ghost danger small" ?disabled=${a||r}
            title=${`Delete these ${u} from every device they are on`}
            @click=${()=>this.toggleAsk()}>${x("delete")}<span>Delete…</span></button>`}
      <button type="button" class="primary small pk-bar-done" ?disabled=${a}
        title=${`Stop picking and go back to opening one ${l} at a time`}
        @click=${()=>this.endSelect()}>${x("check")}<span>Done</span></button>
    </div>`}renderDeleteAsk(e,t){let n=de(e,t,A),s=We(n,t);return c`<span class="pk-bar-ask" id="ap-del-ask"><b>${s.title}</b> ${s.body}</span>
      <button type="button" class="ghost danger small" aria-describedby="ap-del-ask" ?disabled=${n.items.length===0}
        @click=${()=>this.runDelete()}>Really delete</button>
      <button type="button" class="ghost small pk-bar-cancel" @click=${()=>{this.asking=!1}}>Cancel</button>`}renderThumb(e,t,n,s=ce){let a=ge(t.item,"watch"),r=n===void 0?[]:pt(ft(e,n.ownerId)),p=r.length===0?[a]:r,d=this.hassNow?.states,l=this.icons,u=s/R.width,f=this.thumbHeight(a,s),b=f>G,$=Ai(a,d,l),I=v=>`${Math.round(v*100)/100}px`,P=n?.kind==="watch"?this.appVersionOf(n):void 0;return c`<span class="ap-pic ${b?"cut":""}" style=${`width:${I(s)};height:${I(Math.min(f,G))}`}>
      <span class="ap-pic-in" style=${`transform:translateY(${I(-$.top*u)})`}>${Kt({page:a,pages:p,screen:R,scale:u,...d===void 0?{}:{states:d},...l===void 0?{}:{icons:l},...P===void 0?{}:{appVersion:P},photo:this.photoUrl,photoSize:this.photoSize,photoGlow:this.photoGlow,photoOn:this.photoOn,photoOnMask:this.photoOnMask})}</span>
    </span>`}thumbHeight(e,t){return Ai(e,this.hassNow?.states,this.icons).height*(t/R.width)}comparingScreens(){return this.kind==="pages"&&this.screensFilter==="differ"}cardDrawsBoth(e){return e.length===2&&this.comparingScreens()}cardWatchHeight(e,t){return Math.min(this.thumbHeight(ge(e.item,"watch"),t),G)}renderCardPictures(e,t,n,s){let a=Ve(t.owners,s);if(this.cardDrawsBoth(a))return this.renderThumbs(e,t,n,s,!0);if(ze(a,this.cardPick(t))==="watch")return this.renderThumb(e,t,n?.kind==="watch"?n:void 0);let r=a.includes("watch")?this.cardWatchHeight(t,ce):Mi;return c`<span class="ap-pic ap-pic-phone">${this.renderPhoneThumb(t,s,Oi,r)}</span>`}cardPick(e){return this.cardPicks.get(S(e))??this.filterDevice()?.kind}renderCardScreenIcons(e,t){let n=Ve(e.owners,t);if(E(t).length<2||this.cardDrawsBoth(n))return h;let s=S(e),a=ze(n,this.cardPick(e)),r=d=>x(d==="watch"?"watch":"phone"),p=d=>d==="watch"?"watch":N("iPhone","phone");if(n.length<2){let d=a==="watch"?"a":N("an","a");return c`<span class="ap-screen-icons"><span class="ap-screen-icon on ${a}" data-card-screen=${a} title=${`On ${d} ${p(a)} only`}>${r(a)}</span></span>`}return c`<span class="ap-screen-icons" role="group" aria-label="Show this page on">${n.map(d=>c`<button type="button"
      class="ap-screen-icon ${d} ${d===a?"on":""}" data-card-screen=${d} aria-pressed=${d===a?"true":"false"}
      title=${`Show it on the ${p(d)}`} aria-label=${`Show it on the ${p(d)}`}
      @click=${l=>{l.stopPropagation(),this.cardPicks=new Map(this.cardPicks).set(s,d)}}>${r(d)}</button>`)}</span>`}renderPhoneThumb(e,t,n,s){let a=t.find(p=>p.kind==="iphone"&&e.owners.some(d=>w(d,p.ownerId))),r=this.appVersionOf(a);return Ae({page:e.item,width:n,maxHeight:Math.max(1,Math.round(s)),tick:this.iconsTick,iphone:!0,...this.hassNow===void 0?{}:{states:this.hassNow.states},...this.icons===void 0?{}:{icons:this.icons},...r===void 0?{}:{appVersion:r},photo:this.photoUrl,photoSize:this.photoSize,photoGlow:this.photoGlow,photoOn:this.photoOn,photoOnMask:this.photoOnMask,photoTick:this.photoTick,homeMap:this.homeMapDoc()})}renderThumbs(e,t,n,s,a=!1){let r=E(s);if(!r.includes("iphone"))return this.renderThumb(e,t,n);let p=r.includes("watch"),d=a?ps:os,l=p?a?cs:ds:Oi,u=p?this.cardWatchHeight(t,d):Mi;return c`<span class="ap-pics ap-card-pics ${a?"large":""}">
      ${p?this.renderThumb(e,t,n?.kind==="watch"?n:void 0,d):h}
      <span class="ap-pic ap-pic-phone">${this.renderPhoneThumb(t,s,l,u)}</span>
    </span>`}renderStatusThumb(e){let t=this.hassNow,n=ce/R.width,s=p=>`${Math.round(p*100)/100}px`,r=(Array.isArray(e.item.rows)?e.item.rows.length:0)>5;return c`<span class="ap-pic ap-pic-status ${r?"cut":""}" style=${`width:${s(ce)};height:${s(Math.min(R.height*n,G))}`}>
      <span class="ap-pic-in">${t===void 0?h:Tn({page:e.item,hass:t,icons:this.icons??Ft,screen:R,scale:n})}</span>
    </span>`}static{this.styles=[zt,Ct,Dn,ti,ei,Tt,jn,pn,Ri,Zt,an,Wn,Kn,Zn,Gn,Mt,ii,O`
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
