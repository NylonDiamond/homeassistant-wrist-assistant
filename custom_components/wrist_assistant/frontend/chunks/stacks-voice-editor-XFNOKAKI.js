import{A as Re,B as un,C as fn,D as vn,E as gn,F as mn,G as wn,H as ce,I as bn,J as kn,K as Ee,L as yn,M as xn,a as ae,b as Te,c as Ve,d as C,e as Q,f as _e,g as Pe,h as Ie,i as B,j as Zt,k as Qt,l as en,m as tn,n as nn,o as on,p as sn,q as rn,r as an,s as cn,t as A,u as N,v as dn,w as De,x as ln,y as hn,z as pn}from"./stacks-chunk-QBDFCWVC.js";import{a as Oe,b as $n,c as Sn,d as Tn,e as Ce,f as Vn,g as _n,h as Pn,i as In,j as Dn,k as Rn,l as En,m as Cn,n as An,o as Wn,p as Ln,q as Hn,r as Mn,s as Nn}from"./stacks-chunk-A4GC53CO.js";import{F as Z,G as $e,H as Se}from"./stacks-chunk-U5YLH6Q3.js";import"./stacks-chunk-OA75DWAB.js";import{f as Yt,g as Gt,i as Xt}from"./stacks-chunk-V2P3GNCR.js";import"./stacks-chunk-F22H26SP.js";import{d as On}from"./stacks-chunk-YGO7RRL7.js";import{a as Et,b as Ot,c as Ct}from"./stacks-chunk-U63KPFKS.js";import{d as gt}from"./stacks-chunk-EHRAR5QT.js";import{a as zt,b as qt}from"./stacks-chunk-UESE4RVA.js";import{Aa as Wt,Ba as Lt,Ca as oe,Ea as se,Ga as Ht,Ha as Mt,Ja as ye,Ka as Nt,Ra as Ft,Ta as Ut,h as At}from"./stacks-chunk-KCGFLK22.js";import{Uf as jt,nh as xe,oh as Bt,qh as re,yh as Kt,zh as Jt}from"./stacks-chunk-GE6N2ETC.js";import{Q as Fn,S as Un}from"./stacks-chunk-H4NIVUGG.js";import"./stacks-chunk-T43OSMFG.js";import"./stacks-chunk-46NIHTQE.js";import{d as mt,f as wt,g as bt,h as kt,i as yt,j as xt,k as $t}from"./stacks-chunk-EYJBNZCL.js";import{a as Dt,b as Rt}from"./stacks-chunk-PSKJFBMD.js";import{d as It}from"./stacks-chunk-3U456RC2.js";import{Q as be,W as ke}from"./stacks-chunk-Z5ZKXLCI.js";import{a as G,j as St}from"./stacks-chunk-HG7G4FWA.js";import"./stacks-chunk-SHACI7FW.js";import{b as P,c as k}from"./stacks-chunk-IC6NNBQN.js";import{Dg as at,Dh as vt,Lh as x,ah as j,ch as we,dh as ct,eh as dt,fh as lt,gh as ht,hh as pt,ih as ut,qh as ft}from"./stacks-chunk-KE44YIOZ.js";import"./stacks-chunk-DWJHXEKG.js";import"./stacks-chunk-WGYTIJHK.js";import"./stacks-chunk-5TO7LD3W.js";import{a as Tt,c as Vt,g as X,h as _t,n as Pt}from"./stacks-chunk-NVJUZTQC.js";import{Fc as V,Gc as st,Ha as Xe,La as fe,Oc as rt,Pa as Ze,Pc as E,Qc as ge,Ra as Qe,Sa as ne,Sc as me,Ta as et,Ua as ve,Va as ie,ab as tt,fc as ot,kb as nt,l as Ye,mb as it,sa as Ge}from"./stacks-chunk-DNNPUVBD.js";import"./stacks-chunk-L56EKVL5.js";import"./stacks-chunk-4XDXJYIW.js";import"./stacks-chunk-3PLE5B55.js";import"./stacks-chunk-AS7D2OHI.js";import"./stacks-chunk-KFXNHAQ6.js";import"./stacks-chunk-WB2N2XEK.js";import"./stacks-chunk-GQV3V5YU.js";import"./stacks-chunk-FEM3HNLK.js";import"./stacks-chunk-SVKZUBPX.js";import"./stacks-chunk-ZAW6RGAQ.js";import"./stacks-chunk-JRHE76S2.js";import"./stacks-chunk-3LFM6NIZ.js";import"./stacks-chunk-QITR2YJQ.js";import"./stacks-chunk-F3SFSQ3S.js";import"./stacks-chunk-5AQX4B7G.js";import"./stacks-chunk-SHX4DOVS.js";import"./stacks-chunk-GHTWACRN.js";import"./stacks-chunk-BXC3AVXE.js";import"./stacks-chunk-RIEIWO5M.js";import"./stacks-chunk-QMMBPHSK.js";import"./stacks-chunk-VNCKPRFL.js";import"./stacks-chunk-EVMPJAIZ.js";import"./stacks-chunk-6KOVS4SL.js";import"./stacks-chunk-7WH5QOCP.js";import"./stacks-chunk-MK36K5LQ.js";import{b as q,f as d,i as h,l as Je}from"./stacks-chunk-GHN5HH5K.js";import"./stacks-chunk-XRACYBPP.js";import"./stacks-chunk-RW4SHAZQ.js";import{j as R}from"./stacks-chunk-AMEPJECS.js";import{a as f}from"./stacks-chunk-2SQX62BC.js";var _i="On means the page is on that device. An edit on one device shows on all of them. Each device keeps its own order and Hidden.";function zn(n){let{name:i,places:e,blocked:t,busy:o,note:s}=n;return d`<div class="pk-dup-menu pe-dev-menu ${n.className??""}" role="group" aria-label=${`Devices for ${i}`}>
    <div class="pk-dup-head">${n.head??"This page is on"}</div>
    ${t===void 0?h:d`<div class="pe-dev-note warn">${t}</div>`}
    ${e.map(r=>Pi({place:r,name:i,title:r.stuck??t??n.titleOf?.(r)??(r.on?`Take it off ${r.device.name}. Its own order and Hidden go with it.`:`Put it on ${r.device.name}. An edit on one device then shows on both.`),off:r.stuck!==void 0||t!==void 0||o,...n.colorOf===void 0?{}:{colorOf:n.colorOf},onToggle:n.onToggle}))}
    ${o?d`<div class="pe-dev-note">Saving…</div>`:h}
    ${s===void 0?h:d`<div class="pe-dev-note ${s.kind}" role="status">${s.text}</div>`}
    ${n.under??h}
    <div class="pk-dup-note">${n.foot??_i}</div>
    <button type="button" class="pk-dup-done" @click=${()=>n.onDone()}>Done</button>
  </div>`}function Pi(n){let{place:i,off:e}=n,t=i.device.name,o=n.colorOf?.(i.device.ownerId);return d`<div class="pk-dup-row check ${e?"off":""} ${o===void 0?"":"tinted"}"
    style=${o===void 0?h:`--dc:${o}`}>
    <label class="pk-dup-pick" title=${n.title}>
      <input type="checkbox" role="switch" .checked=${G(i.on)} ?disabled=${e}
        aria-label=${`${n.name} on ${t}`}
        @change=${s=>{s.currentTarget.checked=i.on,n.onToggle(i)}}>
      ${x(i.device.kind==="iphone"?"phone":"watch")}
      <span class="pk-dup-name">${t}</span>
      ${i.here?d`<span class="pk-dup-full">this ${Vt(i.device.kind,i.device.platform)}</span>`:i.tag===void 0?h:d`<span class="pk-dup-full">${i.tag}</span>`}
    </label>
  </div>`}var qn=q`
  .pk-dup-menu {
    display: flex; flex-direction: column; gap: 4px; padding: 8px; cursor: default;
    border: 1px solid var(--wa-line-strong); border-radius: 12px;
    background: var(--wa-card); box-shadow: var(--wa-shadow-pop); text-align: left;
  }
  .pk-dup-row {
    display: flex; align-items: center; gap: 7px; width: 100%; text-align: left; cursor: pointer;
    font: inherit; font-size: 12px; color: var(--wa-ink);
    padding: 5px 7px; border: 1px solid var(--wa-line); border-radius: 9px; background: var(--wa-card);
  }
  .pk-dup-row svg { flex: none; width: 14px; height: 14px; }
  .pk-dup-row.check { padding: 0; gap: 0; cursor: default; }
  .pk-dup-pick { flex: 1; min-width: 0; display: flex; align-items: center; gap: 7px; padding: 5px 7px; cursor: pointer; }
  .pk-dup-pick svg { flex: none; width: 14px; height: 14px; }
  .pk-dup-row.check input { margin: 0; cursor: inherit; }
  .pk-dup-row.check.off .pk-dup-pick { opacity: .5; cursor: default; }
  .pk-dup-row.tinted { box-shadow: inset 3px 0 0 var(--dc); }
  .pk-dup-row.tinted .pk-dup-pick svg { color: var(--dc); }
  .pk-dup-row.check:hover:not(.off) { border-color: var(--wa-line-strong); }
  .pk-dup-head { font-size: 11.5px; font-weight: 700; color: var(--wa-muted); margin: 2px 0; }
  .pk-dup-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .pk-dup-full { flex: none; font-size: 10px; color: var(--wa-muted); }
  .pk-dup-note { font-size: 10px; line-height: 1.4; color: var(--wa-muted); border-top: 1px solid var(--wa-line); padding-top: 6px; }
  .pk-dup-done {
    align-self: flex-end; margin-top: 2px; font: inherit; font-size: 11px; font-weight: 600;
    padding: 4px 12px; border-radius: 7px; cursor: pointer;
    border: 1px solid var(--wa-accent); background: var(--wa-sel-bg); color: var(--wa-accent);
  }
  .pk-dup-done:hover { filter: brightness(1.1); }
  .pk-dup-done:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .pe-dev-note { font-size: 11px; line-height: 1.4; color: var(--wa-muted); overflow-wrap: anywhere; }
  .pe-dev-note.ok { color: var(--wa-ok, var(--wa-ink)); }
  .pe-dev-note.warn, .pe-dev-note.err { color: var(--wa-need); }
`;var I="phrases";function W(n,i){return n!=null&&Object.hasOwn(n,i)?n[i]:void 0}function J(n){if(!Array.isArray(n))return;let i=new Set,e=[];for(let t of n){if(!R(t)||typeof t.id!="string"||t.id==="")return;let o=t.id.toUpperCase();if(i.has(o))return;i.add(o),e.push([o,t])}return e}function Ii(n,i,e){let t=n===null?void 0:n,o=i===null?void 0:i,s=e===null?void 0:e,r=t===void 0?[]:J(t),a=o===void 0?void 0:J(o),c=s===void 0?void 0:J(s);if(r===void 0||a===void 0||c===void 0)return V(o,t)?s:o;let l=new Map(r),g=new Map(a),m=new Map(c),y=(w,T)=>{let _=l.get(w);return _===void 0||!V(T,_)},v=(w,T,_)=>y(w,T)?T:_,$=(w,T)=>l.has(w)&&!y(w,T)?void 0:T,b=a.map(([w])=>w).filter(w=>l.has(w)),S=r.map(([w])=>w).filter(w=>g.has(w)),L=b.length!==S.length||b.some((w,T)=>w!==S[T]),U=L?a:c,ue=L?c:a,p=L,O=[];for(let[w,T]of U){let _=(p?m:g).get(w);if(_!==void 0)O.push(p?v(w,T,_):v(w,_,T));else{let Ke=$(w,T);Ke!==void 0&&O.push(Ke)}}for(let[w,T]of ue){if((p?g:m).has(w))continue;let _=$(w,T);_!==void 0&&O.push(_)}let z=w=>Array.isArray(w)&&w.length===O.length&&O.every((T,_)=>T===w[_]);return z(s)?s:z(o)?o:O}function jn(n,i,e){let t=st(n,i,e),o=Ii(n==null?e[I]:W(n,I),W(i,I),W(e,I)),s=W(t,I);if(o===s)return t;if(o===void 0){if(!Object.hasOwn(t,I))return t;let{[I]:r,...a}=t;return a}return t===e||t===i?{...t,[I]:o}:(t[I]=o,t)}function Bn(n,i,e){let t=new Set([...Object.keys(i),...Object.keys(e)]),o=[];for(let s of t){if(s===I){let g=new Map(J(W(n,I))??[]),m=J(W(i,I)),y=new Map(J(W(e,I))??[]);if(m===void 0)continue;m.some(([$,b])=>{let S=y.get($),L=g.get($);return S!==void 0&&!V(b,S)&&(L===void 0||!V(b,L)&&!V(S,L))})&&o.push(s);continue}let r=W(n,s),a=W(i,s),c=W(e,s),l=g=>n==null||!V(g,r);l(a)&&l(c)&&!V(a,c)&&o.push(s)}return o.sort()}var Kn=100,Di=3,de=class{constructor(i,e){this._undo=[];this._redo=[];this._replaced=[];this._base=i,this._revision=e,this._document=i}get base(){return this._base}get revision(){return this._revision}get document(){return this._document}get canUndo(){return this._undo.length>0}get canRedo(){return this._redo.length>0}get replaced(){return this._replaced}get dirty(){let i=this._dirty;if(i!==void 0&&i.document===this._document&&i.base===this._base)return i.value;let e=this._document!==this._base&&!V(this._document,this._base);return this._dirty={document:this._document,base:this._base,value:e},e}apply(i,e){if(i===this._document||V(i,this._document))return(e===void 0||e!==this._coalesceKey)&&(this._coalesceKey=void 0),!1;if(e!==void 0&&e===this._coalesceKey&&this._undo.length>0){let t=this._undo[this._undo.length-1];return V(i,t)?(this._undo.pop(),this._document=t,this._coalesceKey=void 0):this._document=i,this._redo=[],!0}return this.pushUndo(this._document),this._redo=[],this._document=i,this._coalesceKey=e,!0}endCoalesce(){this._coalesceKey=void 0}undo(){this._coalesceKey=void 0;let i=this._undo.pop();return i===void 0?!1:(this._redo.push(this._document),this._document=i,!0)}redo(){this._coalesceKey=void 0;let i=this._redo.pop();return i===void 0?!1:(this.pushUndo(this._document),this._document=i,!0)}discard(){return this._coalesceKey=void 0,this.apply(this._base)}rebase(i,e){return e<this._revision?(this._replaced=[],!1):this.mergeOnto(i,e)}restart(i,e){return this.mergeOnto(i,e)}mergeOnto(i,e){this._coalesceKey=void 0;let t=this._base;this._replaced=this._document===t?[]:Bn(t,this._document,i);let o=new Map,s=m=>{let y=o.get(m);if(y!==void 0)return y;let v=m===t?i:jn(t,m,i);return v!==i&&V(v,i)&&(v=i),o.set(m,v),v},r=this._document,a=[...this._undo,this._document,...this._redo.slice().reverse()].map(s),c=this._undo.length,l=[],g=0;return a.forEach((m,y)=>{let v=l[l.length-1];v!==void 0&&(v===m||V(v,m))?y===c&&(l[l.length-1]=m):l.push(m),y===c&&(g=l.length-1)}),this._undo=l.slice(0,g),this._document=l[g],this._redo=l.slice(g+1).reverse(),this._base=i,this._revision=e,this._document!==r&&!V(this._document,r)}saved(i,e){e<this._revision||(this._coalesceKey=void 0,this._base=i,this._revision=e)}get saving(){return ee.has(this)}get saveDone(){return ee.get(this)}pushUndo(i){this._undo.push(i),this._undo.length>Kn&&this._undo.splice(0,this._undo.length-Kn)}},ee=new WeakMap;function Jn(n,i){if(ee.has(n))return Promise.resolve({ok:!1,revision:n.revision,merged:!1,code:"busy",message:"These voice settings are being saved already."});let e=Ri(n,i).finally(()=>ee.delete(n));return ee.set(n,e),e}async function Ri(n,i){let e=!1,t=new Set,o=()=>t.size===0?{}:{replaced:[...t].sort()},s=(r,a,c)=>({ok:!1,revision:n.revision,merged:e,code:r,message:a,...c===void 0?{}:{problems:c}});for(let r=1;;r++){let a=n.document,c=bn(a);if(c.length>0)return s("invalid",c.join(" "),c);let l;try{({revision:l}=await i.save(n.revision,a))}catch(g){let{code:m="unknown",message:y}=E(g);if(m!=="conflict"||r>=Di)return s(m,y);let v;try{v=await i.fetch()}catch($){let b=E($);return s(b.code??"unknown",b.message)}if(!R(v)||!(v.revision>0)||!R(v.document))return s("no_record","Home Assistant holds no voice settings for this watch.");v.revision<n.revision?n.restart(v.document,v.revision):n.rebase(v.document,v.revision);for(let $ of n.replaced)t.add($);if(e=!0,!n.dirty)return{ok:!0,revision:n.revision,merged:e,alreadySaved:!0};continue}return n.saved(a,l),{ok:!0,revision:n.revision,merged:e,...o()}}}var H=new Map;function F(n){return H.get(n)}function Ae(n,i,e){let t=H.get(n);if(t!==void 0&&e<=0)return{draft:t,mergedIntoEdits:!1,replaced:[]};if(t===void 0||e<t.revision&&!t.dirty){let r=new de(i,e);return H.set(n,r),{draft:r,mergedIntoEdits:!1,replaced:[]}}if(e===t.revision)return{draft:t,mergedIntoEdits:!1,replaced:[]};let o=t.dirty,s=e<t.revision?t.restart(i,e):t.rebase(i,e);return{draft:t,mergedIntoEdits:o&&s,replaced:o?t.replaced:[]}}function We(n){let i=H.get(n);if(i===void 0){let e=new de(Q(),0);return H.set(n,e),e}return i.revision>0&&!i.saving&&i.restart(Q(),0),i}function le(n){H.delete(n)}function Le(){for(let n of H.values())if(n.dirty)return!0;return!1}function Yn(){H.clear()}var he="linkIds",te="phrases",Ei=["defaultAssistAgentId","defaultSpeakers","defaultTTSEngine","phrases"];var Gn="Phrases and defaults";function M(n){let i=n?.[he],e=R(i)?i[te]:void 0;return typeof e=="string"&&e!==""?e:void 0}function Xn(n){let i=R(n)?n.voice:void 0;if(!R(i))return;let e={};for(let[t,o]of Object.entries(i))!R(o)||typeof o.unit!="string"||!Array.isArray(o.owners)||(e[t]={unit:o.unit,owners:o.owners.filter(s=>typeof s=="string")});return e}function He(n,i,e){let t=M(n),o=t===void 0?[]:e?.[t]?.owners??[];return[i,...o.filter(s=>s!==i)]}var Oi="These are this watch's phrases. Switch off another watch to unlink it.",Eo=Zn(void 0);function Zn(n,i){return`${ne(n,i)} Phrases can go on this watch after that.`}var Ci="waiting for iPhone",Qn="Phrases and defaults are on",ei="On means the watch has these phrases and defaults. An edit on one watch shows on all of them. Each watch keeps its own watch voice and Silent Mode setting.";function ti(n){let i=n.device.name;return n.on?`Unlink ${i}. It keeps a copy of the phrases as they are now.`:`Put them on ${i}. An edit on one watch then shows on both.`}function ni(n,i,e,t,o=new Set){let s=new Set(He(i,e,t));return n.filter(r=>r.kind==="watch").map(r=>{let a=r.ownerId===e,c=s.has(r.ownerId);return a?{device:r,on:!0,here:!0,stuck:Oi}:!c&&o.has(r.ownerId)?{device:r,on:c,here:!1,stuck:Zn(r.appVersion,r.phoneMoves),tag:Ci}:{device:r,on:c,here:!1}})}function ii(n,i,e){let t=n.filter(o=>o!==i);if(t.length!==0){if(t.length===1){let o=e.find(s=>s.ownerId===t[0])?.name;return o===void 0?"On 2 watches":`Also on ${o}`}return`On ${n.length} watches`}}function oi(n,i,e){let t=n.filter(s=>s!==i);if(t.length===0)return;let o=t.map(s=>e.find(r=>r.ownerId===s)?.name??"another watch");return`Also on ${X(o)}. An edit here shows there too.`}function si(n,i){if(n===void 0)return!1;let e=M(n);return e!==void 0&&e===i?!1:e!==void 0||A(n).length>0}function ri(n){return`Replace the phrases on ${n}? Its own are lost.`}var Me="Its watch voice and Silent Mode setting stay as they were.";function ai(n,i){let e=[];for(let t of n){let o=t.now===void 0?[]:t.holders(t.now),s=t.restored===void 0?[]:t.holders(t.restored);if(t.now!==void 0&&t.restored===t.now){o.length>0&&e.push(`Also changes the ${t.name} on ${X(o)}.`);continue}if(o.length>0){let r=o.length===1?"which keeps its copy as it is":"which keep their copies as they are";e.push(`Unlinks the ${t.name} on this ${i} from ${X(o)}, ${r}.`)}s.length>0&&e.push(`Also changes the ${t.name} on ${X(s)}, which it was shared with in that save.`)}return e}function ci(n){let{code:i,message:e}=E(n);switch(i){case"unknown_device":return"That watch is not paired with this Home Assistant any more.";case"not_found":return"This watch's voice settings are not saved yet. Save first, then try again.";case"unit_taken":return"That watch has phrases of its own.";case"not_for_iphone":return`${Ye("An iPhone","A phone")} keeps no phrases.`;case"awaiting_move":return et;case"unknown_command":return"This version of the integration cannot share phrases between watches. Update it first.";default:return e}}function di(n){let i=n[he];if(!R(i)||!Object.hasOwn(i,te))return n;let{[te]:e,...t}=i;return Object.keys(t).length===0?Ie(n,he):Pe(n,he,t)}function Ne(n,i=!1){let e=Q(),t=n;for(let o of Ei)t=Object.hasOwn(e,o)?Pe(t,o,e[o]):Ie(t,o);return i?di(t):t}function li(n){return Ne(n)===n}function hi(n){if(!(n.length<2))return{question:`These phrases and defaults are on ${n.length} watches.`,here:"Here only",all:`On all ${n.length} watches`,count:n.length}}var Ai=3;async function pi(n,i){for(let e=1;;e++){let t;try{t=await n.read(i)}catch(r){let{code:a="unknown",message:c}=E(r);return{ok:!1,code:a,message:c}}let o=t.revision>0?C(t.document):void 0;if(o===void 0)return{ok:!0,unlinked:!1};let s=di(o);if(s===o)return{ok:!0,unlinked:!1};try{return await n.save(i,t.revision,s),{ok:!0,unlinked:!0}}catch(r){let{code:a="unknown",message:c}=E(r);if(a!=="conflict"||e>=Ai)return{ok:!1,code:a,message:c}}}}var Wi={defaultAssistAgentId:"the conversation agent",defaultTTSEngine:"the text to speech engine",defaultSpeakers:"the speakers",phrases:"the phrases",watchSpeakReplyInSilentMode:"Speak even in Silent Mode",watchSpeechVoiceIdentifier:"the watch voice"};function Li(n){return Wi[n]??"a setting this panel does not show"}function Fe(n){if(n.length===0)return"";let i=[...new Set(n.map(Li))];return`Another save also changed ${i.length===1?i[0]:`${i.slice(0,-1).join(", ")} and ${i[i.length-1]}`}. ${i.length===1?"Your version replaced it.":"Your versions replaced them."}`}function ui(n){if(n.ok){if(n.alreadySaved===!0)return{kind:"ok",text:"Nothing left to save. The same changes were already saved somewhere else."};let e=n.replaced??[];return e.length>0?{kind:"warn",text:`Saved. ${Fe(e)}`}:n.merged?{kind:"ok",text:"Saved. Changes made somewhere else were merged in."}:void 0}let i=(n.message??"").trim();switch(n.code){case"conflict":return{kind:"warn",text:"Not saved. The voice settings kept changing somewhere else while saving. Your edits are kept, so try Save again in a moment."};case"no_record":return{kind:"warn",text:"Not saved. Home Assistant no longer holds voice settings for this watch. Your edits are kept, so save again."};case"invalid":{let e=n.problems??[];return e.length>0?{kind:"err",text:`Not saved. ${e.join(" ")}`}:{kind:"err",text:`Not saved. Home Assistant refused the voice settings${i===""?".":`: ${i}`}`}}case"not_for_iphone":return{kind:"err",text:`Not saved. ${rt()}`};case"busy":return{kind:"warn",text:"Already saving these voice settings. Wait a moment for that save to finish."};case"unavailable":return{kind:"warn",text:"Not saved. Home Assistant could not store the voice settings just now. Your edits are kept, so try again in a moment."};default:return{kind:"err",text:`Not saved${i===""?".":`: ${i}`}`}}}var fi={defaults:"What Assist and Speak use when a tile, a slot or a phrase picks nothing of its own.",watch:"How the watch itself speaks a reply."},Hi="Speak from List \xB7 tap to edit",Mi="No phrases yet. A phrase is a message Speak from List and Speak Phrase can say on your speakers.";function pe(n,i){let e=n.states[i]?.attributes?.friendly_name;return typeof e=="string"&&e.trim()!==""?e:i}function Ni(n,i){let e=i.indexOf(".");return{entityId:i,displayName:i===""?"":pe(n,i),domain:e>0?i.slice(0,e):""}}function vi(n,i,e,t){return n.icons.render(i,e,t)??d`<span class="vo-glyph-dot" style=${`background:${t}`}></span>`}function gi(n){if(typeof n!="string"||n==="")return{fill:"#D88CC4",ink:"#D88CC4"};if(n.toUpperCase()==="#RAINBOW")return{fill:"conic-gradient(#FF3B30, #FF9500, #FFCC00, #34C759, #007AFF, #AF52DE, #FF3B30)",ink:"#FF9500"};if(n.toUpperCase().startsWith("GRADIENT|")){let i=n.split("|").slice(1).filter(e=>/^#[0-9a-fA-F]{6}$/.test(e));if(i.length>=2)return{fill:`linear-gradient(135deg, ${i.join(", ")})`,ink:i[0]};if(i.length===1)return{fill:i[0],ink:i[0]}}return{fill:n,ink:n}}function Ue(n,i,e,t={}){let o=t.foot??h;return d`<section class="vo-sec vo-sec-${n}" aria-label=${i}>
    <div class="vo-sec-h"><h4>${i}</h4>${t.aside??h}</div>
    ${e}
    ${o===h||o===""?h:d`<p class="vo-foot">${o}</p>`}
  </section>`}function D(n,i,e={}){return d`<div class="vo-row ${e.cls??""}">${n}${i===void 0||i===""?h:d`<div class="vo-note ${e.warn===!0?"warn":""}">${i}</div>`}</div>`}var ze="vo:pick";function qe(n){let i=n.uiState.get(ze);if(typeof i=="string"&&i.startsWith("phrase:")){let e=dn(n.document,i.slice(7));if(e!==void 0)return{phrase:e}}return{section:i==="watch"?"watch":"defaults"}}function mi(n,i){n.uiState.set(ze,i),n.requestUpdate()}function je(n,i){n.uiState.set(ze,`phrase:${i}`),n.requestUpdate()}function wi(n){return"phrase"in qe(n)?(mi(n,"defaults"),!0):!1}function Fi(n){let i;n.edit(e=>{let t=hn(e);return i=t.id,t.document}),i!==void 0&&je(n,i)}function bi(n,i,e,t,o,s=!1){let r=`vo:speakers:${i}`,a=n.uiState.get(r)===!0,c=e.length===0?"None":e.map(b=>pe(n.hass,b)).join(", "),l=Bt(n.hass.states),g=re(l,e),m=b=>b.missing?`${b.entityId} (not found)`:b.name,y=b=>d`<div class="vo-check">${ye(m(b),e.includes(b.entityId),S=>t(b.entityId,S))}</div>`,v=l.filter(b=>b.announces),$=g.filter(b=>!v.some(S=>S.entityId===b.entityId));return d`<div class="vo-row vo-speakers ${a?"open":""}">
    <button type="button" class="vo-open-row" aria-expanded=${a?"true":"false"} title=${a?"Close the speaker list":"Pick the speakers"}
      @click=${()=>{n.uiState.set(r,!a),n.requestUpdate()}}>
      <span class="vo-k">Speakers</span><span class="vo-v" title=${c}>${c}</span><span class="vo-chev" aria-hidden="true">${x("right")}</span>
    </button>
    ${a?d`<div class="vo-checks" role="group" aria-label="Speakers">
      ${g.length===0?d`<div class="vo-note">No media players in Home Assistant.</div>`:h}
      ${v.length>0?d`<div class="vo-checks-h">Speakers</div>${v.map(y)}`:h}
      ${$.length>0?d`${v.length>0?d`<div class="vo-checks-h">Other media players</div>`:h}${$.map(y)}`:h}
    </div>`:h}
    <div class="vo-note ${s?"warn":""}">${o}</div>
  </div>`}function ki(n,i={}){return d`<div class="vo-group">
    ${Ui(n)}
    ${ji(n,i)}
    ${Ki(n)}
  </div>`}function Ui(n){let i=B(n.document),e=Yi(n,i.engine),t=d`<fieldset class="vo-list" ?disabled=${n.busy} aria-label="Defaults">
    ${D(Ft({hass:n.hass},"Conversation agent",Ni(n.hass,i.agent??""),o=>n.edit(s=>Zt(s,o.entityId)),"vo:agent",{domain:"conversation",clearable:!0}),i.agent===void 0?"None picked: Home Assistant's own default agent answers.":"Assist uses this agent unless a tile or a slot picks its own.")}
    ${D(se("Text to speech engine",i.engine??"",e,o=>n.edit(s=>Qt(s,o)),{snapBack:!0}),i.engine===void 0?"Not set. Speaking on speakers needs an engine.":"Speakers say messages and replies with this engine unless a tile, a slot or a phrase picks its own.",{warn:i.engine===void 0})}
    ${bi(n,"defaults",i.speakers,(o,s)=>n.edit(r=>en(r,o,s)),i.speakers.length===0?"None picked. A slot or a phrase set to speakers with none of its own then plays nowhere.":"Assist, Speak and phrases play here unless they pick their own.")}
  </fieldset>`;return Ue("defaults","Defaults",t,{foot:fi.defaults})}function zi(n){let i=ce(n);return i.length>0?`Needs a ${i.join(" and a ")}`:Hi}function qi(n,i,e,t){let o=N(i),s=e!==void 0&&N(e).toUpperCase()===o.toUpperCase(),r=De(i),a=ce(i).length>0,c=typeof i.message=="string"?i.message:"",l=gi(i.color),g=typeof i.icon=="string"&&i.icon!==""?i.icon:"speaker.wave.2";return d`<div class="vo-phrase ${s?"open":""}" role="listitem" data-phrase=${o}>
    <button type="button" class="vo-phrase-row" aria-expanded=${s?"true":"false"} aria-label=${r}
      title=${c===""?r:`${r} \xB7 ${c}`}
      @click=${()=>s?mi(n,"defaults"):je(n,o)}>
      <span class="vo-ic" style=${`--fill:${l.fill}`} aria-hidden="true">${vi(n,g,15,"#fff")}</span>
      <span class="vo-phrase-t"><b>${r}</b><small class=${a?"vo-needs":""}>${zi(i)}</small></span>
      <span class="vo-chev" aria-hidden="true">${x("right")}</span>
    </button>
    ${s?Xi(n,i,t.previewTools??h):h}
  </div>`}function ji(n,i={}){let e=A(n.document),t=qe(n),o="phrase"in t?t.phrase:void 0,s=ln(n.document),r=i.links,a=d`<span class="vo-count">${e.length} of ${Te}</span>
    ${r?.badge===void 0?h:d`<span class="vo-linked" title=${r.badgeTitle??r.badge}>${r.badge}</span>`}
    ${r===void 0?h:d`<button type="button" class="vo-mini vo-dev-open ${r.open?"on":""}" aria-expanded=${r.open?"true":"false"}
      title="Pick the watches these phrases and defaults are on" @click=${()=>r.onDevices()}>${x("watch")}<span>Devices</span></button>`}`,c=d`${r?.open===!0?r.menu:h}
    <div class="vo-list vo-phrases">
      ${e.length===0?h:d`<div class="vo-phrase-list" role="list" aria-label="Phrases">${e.map(l=>qi(n,l,o,i))}</div>`}
      <button type="button" class="vo-add vo-add-phrase" aria-label="Add phrase" ?disabled=${n.busy||s}
        title=${s?`The watch takes ${Te} phrases at most.`:"Add a phrase at the end"}
        @click=${()=>Fi(n)}>${x("plus")}<span>Add a phrase</span></button>
    </div>`;return Ue("phrases","Phrases",c,{aside:a,foot:e.length===0?Mi:h})}function Bi(n,i){let e=[{value:"",label:"System voice"}];i!==void 0&&!n.some(t=>t.id===i)&&e.push({value:i,label:`${i} (not on this watch)`});for(let t of an(n))for(let o of t.voices)e.push({value:o.id,label:cn(o),group:t.language});return e}function Ki(n){let i=tn(n.document),e=on(n.document),t=Bi(n.voices,e),o=[];for(let c of t){let l=o[o.length-1];l!==void 0&&l.group!==void 0&&l.group===c.group?l.options.push(c):o.push({group:c.group,options:[c]})}let s=c=>d`<option value=${c.value} .selected=${G(c.value===(e??""))}>${c.label}</option>`,r=n.voicesState==="unsupported"?"Update the integration to list this watch's voices.":n.voicesState==="error"?"Could not read this watch's voices.":n.voicesState==="ready"&&n.voices.length===0?yn:void 0,a=d`<fieldset class="vo-list" ?disabled=${n.busy} aria-label="Watch voice">
    ${D(d`<label class="field"><span>Voice</span>
      <select .value=${G(e??"")} @change=${c=>{let l=c.target.value;n.edit(g=>sn(g,l===""?void 0:l))||n.requestUpdate()}}>
        ${o.map(c=>c.group===void 0?c.options.map(s):d`<optgroup label=${c.group}>${c.options.map(s)}</optgroup>`)}
      </select></label>`,r??"The voice the watch speaks a reply in. System voice follows the watch's language.",{warn:r!==void 0&&n.voicesState!=="ready"})}
    ${D(ye("Speak even in Silent Mode",i,c=>n.edit(l=>nn(l,c)),!0),"The watch speaks a reply on its own speaker even while it is in Silent Mode.")}
  </fieldset>`;return Ue("watch","Watch voice",a,{foot:fi.watch})}function Ji(n){let{width:i,height:e}=n.screen,t=n.scale,o=A(n.document),s=qe(n),r="phrase"in s?N(s.phrase).toUpperCase():void 0,a=o.map(l=>{let g=N(l),m=gi(l.color),y=r!==void 0&&g.toUpperCase()===r,v=De(l),$=typeof l.icon=="string"&&l.icon!==""?l.icon:"speaker.wave.2",b=l.displayMode==="text";return d`<button type="button" class="vo-say ${b?"vo-words":"vo-glyph"} ${y?"on":""}" style=${`--fill:${m.fill};--ink:${m.ink}`}
      title=${v} aria-label=${v} aria-pressed=${y?"true":"false"} @click=${()=>je(n,g)}>
      ${b?d`<span class="vo-say-text">${v}</span>`:d`<span class="vo-say-well">${vi(n,$,Math.round(16*t),"#fff")}</span>
        <span class="vo-say-label">${v}</span>`}
    </button>`}),c=d`<div class="vo-screen" role="group" aria-label="Speak from List on the watch"
    style=${`width:${Math.round(i*t)}px;height:${Math.round(e*t)}px;--vo-s:${t}`}>
    <div class="vo-screen-title">Phrases</div>
    ${o.length===0?d`<p class="vo-screen-note">No phrases yet.</p>`:d`<div class="vo-say-list">${a}</div>`}
  </div>`;return Kt({width:i,height:e},t,c,"Speak from List on the watch")}function yi(n){let i=A(n.document).length;return[`${i} ${i===1?"phrase":"phrases"}`]}function Yi(n,i){let e=Object.keys(n.hass.services?.tts??{}),t=re(xe(n.hass.states,e,n.cloudTTS),i===void 0?[]:[i]);return[["","Not set"],...t.map(o=>[o.entityId,o.missing?`${o.entityId} (not found)`:o.name])]}function Gi(n,i){let e=B(n.document),t=Object.keys(n.hass.services?.tts??{}),o=re(xe(n.hass.states,t,n.cloudTTS),i===void 0?[]:[i]);return[["",e.engine===void 0?"Default (Not set)":`Default (${o.find(r=>r.entityId===e.engine&&!r.missing)?.name??pe(n.hass,e.engine)})`],...o.map(r=>[r.entityId,r.missing?`${r.entityId} (not found)`:r.name])]}function Xi(n,i,e){let t=N(i),o=(p,O,z=!1)=>n.edit(w=>mn(w,t,p,O),z?`phrase:${t}:${p}`:void 0),s=ce(i),r=p=>typeof i[p]=="string"?i[p]:"",a=d`<fieldset class="vo-rows" ?disabled=${n.busy} aria-label="Phrase">
    ${D(oe("Message",r("message"),p=>o("message",p,!0),{placeholder:"What the speakers say"}))}
    ${D(oe("Label",r("label"),p=>o("label",p,!0),{placeholder:"Its name on the watch"}),s.length>0?`The phrase needs a ${s.join(" and a ")} before it can be saved.`:void 0,{warn:!0})}
    ${D(Ht("Display mode",String(i.displayMode??"icon"),Ve("TTSPhraseDisplayMode"),p=>o("displayMode",p),{def:ae.newPhrase.displayMode}),"How Speak from List shows it: its icon, or its label.")}
  </fieldset>`,c=i.color,l=fn(c),g=d`<fieldset class="vo-rows" ?disabled=${n.busy} aria-label="Look">
    ${String(i.displayMode??"icon")!=="icon"?h:D(Ut({icons:n.icons,symbols:n.symbols},typeof i.icon=="string"?i.icon:"",p=>o("icon",p,!0),`vo:icon:${t}`,{tint:c}),void 0,{cls:"vo-stack"})}
    ${D(Nt("Color",un(c)?c:void 0,p=>{p!==void 0&&o("color",p,!0)},!1,ae.newPhrase.color),l===void 0?void 0:`${l}, which the panel does not offer. Picking a color here replaces it.`,{cls:"vo-no-alpha"})}
  </fieldset>`,m=Array.isArray(i.targetSpeakers)?i.targetSpeakers.filter(p=>typeof p=="string"):[],y=B(n.document),v=typeof i.ttsEngine=="string"&&i.ttsEngine.trim()!==""?i.ttsEngine.trim():void 0,$=vn(i),b=gn(i),S=ae.volume,L=d`<fieldset class="vo-rows" ?disabled=${n.busy} aria-label="Speech">
    ${bi(n,`phrase:${t}`,m,(p,O)=>n.edit(z=>wn(z,t,p,O)),m.length>0?"This phrase plays only on these.":y.speakers.length>0?`None picked: the default speakers play (${y.speakers.map(p=>pe(n.hass,p)).join(", ")}).`:"None picked, and no default speakers: set some in Defaults.")}
    ${D(se("Voice engine",v??"",Gi(n,v),p=>o("ttsEngine",p===""?void 0:p),{snapBack:!0}))}
    ${D(oe("Language",typeof i.language=="string"?i.language:"",p=>o("language",p,!0),{placeholder:"The engine's own"}),"A language code such as en or de, for an engine that speaks more than one.")}
    ${D(se("Speech volume",$,Ve("TTSPhraseSpeechVolumeMode"),p=>o("speechVolumeMode",p),{snapBack:!0,def:"keepCurrent"}))}
    ${$==="keepCurrent"?h:D(d`${Mt("Target volume",b,p=>o("speechVolumePercent",p,!0),{min:S.min,max:S.max,step:S.step,def:S.default,format:p=>`${Math.round(p)}${S.unit}`})}
      <div class="vo-chips">${S.presets.map(p=>d`<button type="button" class="pe-chip ${b===p.value?"on":""}"
        aria-pressed=${b===p.value?"true":"false"} @click=${()=>o("speechVolumePercent",p.value)}>${p.label} ${p.value}%</button>`)}</div>`)}
  </fieldset>`,U=A(n.document).findIndex(p=>N(p).toUpperCase()===t.toUpperCase()),ue=A(n.document).length;return d`<div class="vo-edit">
    <div class="vo-pv">${Ji(n)}${e}</div>
    <h5 class="vo-sub">Phrase</h5>${a}
    <h5 class="vo-sub">Look</h5>${g}
    <h5 class="vo-sub">Speech</h5>${L}
    <div class="vo-acts">
      <button type="button" class="pe-btn" ?disabled=${n.busy||U<=0} @click=${()=>n.edit(p=>Re(p,t,U-1))}>${x("up")}<span>Move up</span></button>
      <button type="button" class="pe-btn" ?disabled=${n.busy||U>=ue-1} @click=${()=>n.edit(p=>Re(p,t,U+1))}>${x("down")}<span>Move down</span></button>
      <button type="button" class="pe-btn pe-danger" ?disabled=${n.busy} title="Remove this phrase from the library"
        @click=${()=>n.edit(p=>pn(p,t))}>${x("delete")}<span>Remove</span></button>
    </div>
    <p class="vo-foot">A menu slot that speaks this phrase keeps pointing at it after an edit. Removing it leaves such a slot with nothing to say.</p>
  </div>`}var xi=q`
  /* The group: small sections, each a title over a rounded list of rows,
     as the other settings groups have. */
  .vo-group { display: flex; flex-direction: column; gap: 16px; min-width: 0; --wa-lab: 150px; container: vogroup / inline-size; }
  .vo-sec { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
  .vo-sec-h { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 10px; min-height: 22px; padding: 0 2px; }
  .vo-sec-h h4 { margin: 0; font-size: 13px; font-weight: 600; letter-spacing: 0; text-transform: none; color: var(--wa-label, var(--wa-muted)); }
  .vo-count { font-size: 12px; color: var(--wa-faint, var(--wa-muted)); font-variant-numeric: tabular-nums; }
  .vo-linked {
    min-width: 0; max-width: 180px; padding: 1px 8px; border-radius: 999px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    font-size: 11.5px; line-height: 18px; color: var(--wa-accent); background: color-mix(in srgb, var(--wa-accent) 12%, transparent);
  }
  button.vo-mini {
    margin-left: auto; display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 10px; border-radius: 999px;
    border: 1px solid var(--wa-line-strong); background: transparent; color: var(--wa-ink); font: inherit; font-size: 12px; cursor: pointer;
  }
  button.vo-mini svg.ui-icon { width: 13px; height: 13px; }
  button.vo-mini:hover:not(:disabled) { background: var(--wa-hover); }
  button.vo-mini:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  button.vo-mini.on { border-color: var(--wa-accent); background: var(--wa-sel-bg); color: var(--wa-accent); }
  .vo-sec > .pe-dev-menu { margin: 0; box-shadow: none; }
  .vo-foot { margin: -2px 4px 0; font-size: 12px; line-height: 1.45; color: var(--wa-faint, var(--wa-muted)); }

  /* The rounded list and its rows: a hairline between rows, none over the
     first. */
  fieldset.vo-list, fieldset.vo-rows { margin: 0; padding: 0; border: 0; min-width: 0; }
  .vo-list {
    display: flex; flex-direction: column; min-width: 0; border-radius: 14px; overflow: clip;
    background: color-mix(in srgb, var(--wa-ink) 3%, var(--wa-card));
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--wa-ink) 8%, transparent);
  }
  .vo-row { display: flex; flex-direction: column; gap: 3px; min-width: 0; padding: 9px 14px; }
  .vo-list > .vo-row + .vo-row, .vo-rows > .vo-row + .vo-row { border-top: 1px solid color-mix(in srgb, var(--wa-ink) 8%, transparent); }
  .vo-row > .field { min-height: 30px; }
  .vo-row > .field > span:first-child { font-size: 13.5px; color: var(--wa-ink); }
  .vo-row > .field:not(.check, .seg-field, .color, .slider) > :not(:first-child) { max-width: 360px; }
  /* A switch sits at the row's right edge. */
  .vo-row > .field.check, .vo-check > .field.check { grid-template-columns: minmax(0, 1fr) auto; }
  .vo-row > .field.check > input[type=checkbox], .vo-check > .field.check > input[type=checkbox] { justify-self: end; }
  .vo-note { font-size: 12px; line-height: 1.4; color: var(--wa-faint, var(--wa-muted)); }
  .vo-note.warn { color: var(--wa-amber); }
  .vo-stack > .field { grid-template-columns: minmax(0, 1fr); gap: 4px; }
  .vo-stack > .field > * { grid-column: 1; }
  .vo-no-alpha .color-box .alpha { display: none; }
  .vo-no-alpha .color-box { padding-right: 6px; }

  /* A row that opens in place: the speakers. */
  button.vo-open-row {
    display: grid; grid-template-columns: var(--wa-lab) minmax(0, 1fr) auto; align-items: center; gap: 8px; min-height: 30px;
    margin: 0; padding: 0; border: 0; background: none; color: var(--wa-ink); font: inherit; text-align: left; cursor: pointer;
  }
  button.vo-open-row:focus-visible { outline: none; box-shadow: var(--wa-ring); border-radius: 6px; }
  .vo-k { font-size: 13.5px; }
  .vo-v { min-width: 0; font-size: 13px; color: var(--wa-label, var(--wa-muted)); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .vo-chev { display: grid; color: var(--wa-faint, var(--wa-muted)); }
  .vo-chev svg.ui-icon { width: 14px; height: 14px; transition: transform .18s ease; }
  :is(.vo-speakers.open > button.vo-open-row, .vo-phrase.open > button.vo-phrase-row) .vo-chev svg.ui-icon { transform: rotate(90deg); }
  .vo-checks { display: flex; flex-direction: column; margin: 2px 0 4px; padding: 2px 10px; border-radius: 10px; background: color-mix(in srgb, var(--wa-ink) 3%, transparent); }
  .vo-check + .vo-check { border-top: 1px solid color-mix(in srgb, var(--wa-ink) 6%, transparent); }
  .vo-check > .field { padding: 3px 0; }
  .vo-check > .field > span:first-child { font-size: 13px; color: var(--wa-ink); }
  .vo-checks > .vo-checks-h { margin: 8px 0 2px; font-size: 12px; font-weight: 600; color: var(--wa-label, var(--wa-muted)); }
  .vo-checks > .vo-checks-h:first-child { margin-top: 4px; }

  /* A phrase: its icon in a square of its color, its name over its line, a
     chevron; open, its settings under it on a faint well. */
  .vo-phrase + .vo-phrase, .vo-phrase-list + .vo-add { border-top: 1px solid color-mix(in srgb, var(--wa-ink) 8%, transparent); }
  button.vo-phrase-row {
    display: flex; align-items: center; gap: 12px; width: 100%; min-height: 52px; margin: 0; padding: 8px 14px;
    border: 0; background: none; color: var(--wa-ink); font: inherit; text-align: left; cursor: pointer;
  }
  button.vo-phrase-row:hover { background: var(--wa-hover); }
  button.vo-phrase-row:focus-visible { outline: none; box-shadow: inset var(--wa-ring); }
  .vo-phrase.open > button.vo-phrase-row { background: color-mix(in srgb, var(--wa-hue-red) 10%, transparent); }
  .vo-ic {
    flex: none; width: 28px; height: 28px; border-radius: 8px; display: grid; place-items: center; color: #fff;
    background: var(--fill, var(--wa-hue-pink));
    box-shadow: inset 0 0 0 .5px rgb(255 255 255 / .18), 0 1px 2px rgb(0 0 0 / .3);
  }
  .vo-ic svg { width: 15px; height: 15px; display: block; }
  .vo-phrase-t { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
  .vo-phrase-t b { font-size: 14px; font-weight: 540; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .vo-phrase-t small { font-size: 12px; color: var(--wa-faint, var(--wa-muted)); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .vo-phrase-t small.vo-needs { color: var(--wa-amber); }
  button.vo-add {
    display: flex; align-items: center; gap: 10px; width: 100%; min-height: 44px; margin: 0; padding: 0 14px;
    border: 0; background: none; color: var(--wa-accent); font: inherit; font-size: 13.5px; font-weight: 500; text-align: left; cursor: pointer;
  }
  button.vo-add svg.ui-icon { width: 15px; height: 15px; }
  button.vo-add:hover:not(:disabled) { background: var(--wa-hover); }
  button.vo-add:focus-visible { outline: none; box-shadow: inset var(--wa-ring); }
  button.vo-add:disabled { opacity: .45; cursor: default; }
  .vo-glyph-dot { width: 10px; height: 10px; border-radius: 50%; }
  .vo-edit {
    display: flex; flex-direction: column; gap: 6px; padding: 10px 14px 14px; --wa-lab: 120px;
    background: color-mix(in srgb, var(--wa-hue-red) 5%, transparent);
    border-top: 1px solid color-mix(in srgb, var(--wa-hue-red) 20%, transparent);
  }
  .vo-edit > .vo-sub { margin: 8px 2px 0; font-size: 12.5px; font-weight: 600; color: var(--wa-label, var(--wa-muted)); }
  .vo-edit > fieldset.vo-rows {
    display: flex; flex-direction: column; border-radius: 12px; overflow: clip;
    background: var(--wa-card); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--wa-ink) 8%, transparent);
  }
  .vo-edit > fieldset.vo-rows > .vo-row { padding: 8px 12px; }
  .vo-edit > .vo-foot { margin-top: 4px; }
  /* The preview: Pick from List on the watch, then its zoom and facts. */
  .vo-pv { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 6px 0 4px; overflow-x: auto; }
  .vo-chips { display: flex; flex-wrap: wrap; gap: 6px; padding: 2px 0 2px calc(var(--wa-lab) + 8px); }
  .vo-acts { display: flex; flex-wrap: wrap; gap: 6px; padding: 10px 0 0; }
  .vo-acts .pe-btn svg.ui-icon { width: 14px; height: 14px; }
  .pe-chip {
    padding: 3px 10px; border: 1px solid var(--wa-line); border-radius: 999px; background: var(--wa-card); color: var(--wa-ink);
    font: inherit; font-size: 12px; cursor: pointer;
  }
  .pe-chip.on { background: var(--wa-sel-bg); border-color: var(--wa-sel-ring); font-weight: 600; }
  .pe-chip:focus-visible { outline: none; box-shadow: var(--wa-ring); }

  /* Narrow: each row's title over its control; a switch keeps its title
     beside it. */
  @container vogroup (max-width: 440px) {
    .vo-group .vo-row > .field:not(.check) { grid-template-columns: minmax(0, 1fr); gap: 4px; }
    .vo-group .vo-row > .field:not(.check) > * { grid-column: 1 / -1; max-width: none; }
    .vo-group button.vo-open-row { grid-template-columns: auto minmax(0, 1fr) auto; }
    .vo-group .vo-v { text-align: right; }
    .vo-chips { padding-left: 0; }
    .vo-row, button.vo-phrase-row, button.vo-add { padding-left: 12px; padding-right: 12px; }
    .vo-edit { padding: 10px 10px 12px; }
  }
  @media (prefers-reduced-motion: reduce) { .vo-chev svg.ui-icon { transition: none; } }

  /* The watch screen in the preview: Pick from List's phrases. */
  .vo-screen {
    position: relative; flex: none; background: #000; overflow: hidden;
    display: flex; flex-direction: column; gap: calc(6px * var(--vo-s, 1));
    padding: calc(28px * var(--vo-s, 1)) calc(8px * var(--vo-s, 1)) calc(8px * var(--vo-s, 1));
  }
  .vo-screen-title { color: #fff; font-size: calc(13px * var(--vo-s, 1)); font-weight: 700; padding: 0 calc(4px * var(--vo-s, 1)); }
  .vo-screen-note { margin: auto 0; color: rgba(255, 255, 255, .6); font-size: 12px; text-align: center; }
  .vo-say-list { display: grid; grid-template-columns: 1fr 1fr; gap: calc(6px * var(--vo-s, 1)); overflow: hidden; }
  .vo-say {
    margin: 0; padding: calc(6px * var(--vo-s, 1)); border: 0; border-radius: calc(12px * var(--vo-s, 1));
    background: color-mix(in srgb, var(--ink, #888) 20%, #111); color: #fff; cursor: pointer;
    display: flex; flex-direction: column; align-items: center; gap: calc(4px * var(--vo-s, 1)); min-width: 0;
  }
  .vo-say.vo-words { grid-column: span 2; justify-content: center; background: var(--fill, #444); min-height: calc(30px * var(--vo-s, 1)); }
  .vo-say-well { display: grid; place-items: center; width: calc(30px * var(--vo-s, 1)); height: calc(30px * var(--vo-s, 1)); border-radius: 50%; background: var(--fill, #444); }
  .vo-say-well svg { display: block; }
  .vo-say-label, .vo-say-text {
    max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    font-size: calc(10.5px * var(--vo-s, 1)); font-weight: 600; line-height: 1.3;
  }
  .vo-say-text { text-shadow: 0 1px 2px rgba(0, 0, 0, .45); }
  .vo-screen { --vo-mark: color-mix(in srgb, var(--wa-accent) 55%, #fff); }
  .vo-say.on { box-shadow: 0 0 0 2px #000, 0 0 0 4px var(--vo-mark); }
  .vo-say:focus-visible { outline: none; box-shadow: 0 0 0 2px #000, 0 0 0 4px var(--vo-mark), var(--wa-ring); }
`;Un({dirty:Le,drop:Yn});typeof window<"u"&&window.addEventListener("beforeunload",n=>{Le()&&(n.preventDefault(),n.returnValue="")});var Zi=15e3,Vi=typeof navigator<"u"&&/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent),Be=Vi?"\u2318":"Ctrl+",Qi=820,$i=1,eo="Saving. The phrases can go on another watch once the save is done.",to="Save or discard your edits first. The phrases go on another watch as they are saved here.";function Si(n){return E(n).message}function Y(n){return E(n).code}function Ti(n){let{code:i,message:e}=E(n);return Object.assign(new Error(e),i===void 0?{}:{code:i})}function no(n){return n<1e3?`${n} bytes`:`${Number((n/1e3).toFixed(1))} KB`}function io(n){let i=n?Date.parse(n):NaN;return Number.isNaN(i)?"":gt(Math.max(0,(Date.now()-i)/1e3))}function oo(n){return n==="panel"?"Saved here":"From the watch"}function so(n){return n instanceof HTMLElement?Gt(n.tagName,n instanceof HTMLInputElement?n.type:void 0,n.isContentEditable):!1}function ro(){let n=document.activeElement;for(;n?.shadowRoot?.activeElement;)n=n.shadowRoot.activeElement;return n===null||n===document.body||n===document.documentElement}function ao(n){let i=C(n)??{},e=A(i).length,t=B(i).speakers.length;return`${e} ${e===1?"phrase":"phrases"}. ${t===0?"No default speakers.":`${t} default ${t===1?"speaker":"speakers"}.`}`}var u=class extends Je{constructor(){super();this.owners=[];this.narrow=!1;this.iconsTick=0;this.haMenu=!1;this.barActions=h;this.shellOwnsWatch=!1;this.barHost=void 0;this.headBar=new Et(this);this.unsupported=!1;this.voices=[];this.voicesState="loading";this.loading=!1;this.history=[];this.historyState="loading";this.restoring=!1;this.historyOpen=!1;this.rawOpen=!1;this.rawCopied=!1;this.shownFootDialogs=new WeakSet;this.topMenuOpen=!1;this.watchMenuOpen=!1;this.otherVoice=new Map;this.devicesOpen=!1;this.linking=!1;this.linksSeq=0;this.hostWidth=0;this.ownListAsked=!1;this.topHeight=0;this.savedTicker=new Vn(this);this.symbols=new At(()=>this.requestUpdate());this.uiState=new Map;this.scrubSeq=0;this.reloadPending=!1;this.loadSeq=0;this.voicesSeq=0;this.historySeq=0;this.subscribeSeq=0;this.cloudSeq=0;this.onReconnect=()=>{let e=this.watchId;!this.isConnected||e===void 0||(this.load(e,!0),this.loadVoices(e),this.loadCloud())};this.onScrubStart=e=>{e.stopPropagation(),this.endScrub(),this.draft?.endCoalesce(),this.scrubKey=`scrub:${++this.scrubSeq}`,window.addEventListener("pointerup",this.onScrubPointerUp,!0),window.addEventListener("pointercancel",this.onScrubPointerUp,!0)};this.onScrubEnd=e=>{e.stopPropagation(),this.endScrub()};this.onScrubPointerUp=()=>{this.endScrub()};this.onKeyDown=e=>{if(e.defaultPrevented)return;let t=e.composedPath();if(!t.includes(this)&&!this.headBar.holds(t)&&!ro()||this.renderRoot.querySelector("dialog[open]"))return;let o=e.metaKey||e.ctrlKey,s=e.key.toLowerCase();if(o&&!e.altKey&&s==="s"){e.preventDefault(),this.save();return}if(e.key==="Escape"&&this.topMenuOpen){e.preventDefault(),this.topMenuOpen=!1;return}if(e.key==="Escape"&&this.watchMenuOpen){e.preventDefault(),this.watchMenuOpen=!1;return}if(e.key==="Escape"&&this.devicesOpen){e.preventDefault(),this.closeDevices();return}if(!so(t[0])){if(o&&!e.altKey&&s==="z"){e.preventDefault(),e.shiftKey?this.redo():this.undo();return}if(e.ctrlKey&&!e.metaKey&&!e.altKey&&s==="y"){e.preventDefault(),this.redo();return}if(e.key==="Escape"&&!o&&!e.altKey){let r=this.viewHost();r!==void 0&&wi(r)&&e.preventDefault()}}};this.onWindowPointerDown=e=>{if(!this.topMenuOpen&&!this.watchMenuOpen&&!this.devicesOpen)return;let t=e.composedPath(),o=s=>t.some(r=>r instanceof HTMLElement&&r.classList.contains(s));this.topMenuOpen&&!o("pe-top-menu")&&(this.topMenuOpen=!1),this.watchMenuOpen&&!o("ve-watch-picker")&&(this.watchMenuOpen=!1),this.devicesOpen&&!o("pe-dev-menu")&&!o("vo-dev-open")&&!o("pe-top-menu")&&!o("pe-ask")&&this.closeDevices()};this.addEventListener(Wt,this.onScrubStart),this.addEventListener(Lt,this.onScrubEnd),this.addEventListener("focusout",()=>this.draft?.endCoalesce())}get watches(){return Xe(this.owners.length>0?this.owners:this.ownList??[])}get draft(){let e=this.watchId,t=this.record;if(!(e===void 0||t===void 0)){if(t.revision>0){let o=F(e);if(o!==void 0)return o;let s=C(t.document);return s===void 0?void 0:Ae(e,s,t.revision).draft}if(!(this.unsupported||!this.opensReady()))return F(e)??We(e)}}get newWatch(){let e=this.record;return e!==void 0&&e.revision<=0&&!this.unsupported}get saving(){return this.draft?.saving??!1}get holdReload(){return this.saving||this.scrubKey!==void 0}connectedCallback(){super.connectedCallback(),this.barHost!==void 0&&this.requestUpdate(),window.addEventListener("keydown",this.onKeyDown),window.addEventListener("pointerdown",this.onWindowPointerDown,!0),this.watchSize(),this.listenForReconnect(),this.loadCloud(),this.watchId!==void 0&&this.openWatch(this.watchId,!0)}disconnectedCallback(){super.disconnectedCallback(),this.headBar.clear(),window.removeEventListener("keydown",this.onKeyDown),window.removeEventListener("pointerdown",this.onWindowPointerDown,!0),this.sizeObserver?.disconnect(),this.observedTop=void 0,this.stopListeningForReconnect(),this.reloadPending=!1,this.endScrub(),this.endSubscription(),this.stopPolling(),this.loadSeq++,this.voicesSeq++,this.historySeq++,this.cloudSeq++,this.linksSeq++}willUpdate(e){if(this.hass){e.has("hass")&&(this.listenForReconnect(),this.cloudTTS===void 0&&e.get("hass")===void 0&&this.loadCloud()),this.owners.length===0&&!this.ownListAsked&&(this.ownListAsked=!0,at(this.hass).then(s=>{this.ownList=s.owners},()=>{this.ownList=[]}));let o=ot(this.watches,this.watchId,this.ownerId,this.shellOwnsWatch||e.has("ownerId"));o!==void 0&&this.openWatch(o)}this.followSave();let t=this.restoreAsk;t!==void 0&&!this.restoring&&this.historyState==="ready"&&!this.history.some(o=>o.revision===t.entry.revision)&&this.closeAsk()}updated(){this.headBar.draw(this.barHost,()=>this.renderTopBar(this.draft,this.watches)),this.toggleAttribute("in-group",this.barHost!==void 0);let e=this.renderRoot.querySelector("dialog.pe-ask")??void 0;e!==this.shownDialog&&(this.shownDialog=e,e&&!e.open&&e.showModal()),Dn(this.renderRoot,this.shownFootDialogs),this.observeTop(),this.savedTicker.show(this.headBar.query(this.renderRoot,".cf-saved")!==null||this.renderRoot.querySelector(".cf-saved")!==null)}watchSize(){typeof ResizeObserver>"u"||(this.sizeObserver??=new ResizeObserver(e=>{for(let t of e){if(t.target!==this){this.measureTop(t.target);continue}let o=t.contentRect;Math.abs(o.width-this.hostWidth)>=1&&(this.hostWidth=o.width)}}),this.sizeObserver.observe(this),this.observeTop())}observeTop(){let e=this.sizeObserver;if(e===void 0)return;let t=this.renderRoot?.querySelector(".pe-top")??void 0;t!==this.observedTop&&(this.observedTop!==void 0&&e.unobserve(this.observedTop),this.observedTop=t,t!==void 0&&e.observe(t))}measureTop(e){let t=e.offsetHeight;t!==this.topHeight&&(this.topHeight=t,this.style.setProperty("--pe-top-h",`${t}px`))}listenForReconnect(){let e=this.hass?.connection;e!==this.readyConnection&&(this.stopListeningForReconnect(),!(!this.isConnected||typeof e?.addEventListener!="function")&&(e.addEventListener("ready",this.onReconnect),this.readyConnection=e))}stopListeningForReconnect(){this.readyConnection?.removeEventListener?.("ready",this.onReconnect),this.readyConnection=void 0}followSave(){let e=this.watchId;if(e===void 0)return;let t=F(e)?.saveDone;if(t===void 0||t===this.followedSave)return;this.followedSave=t;let o=()=>this.saveEnded(e);t.then(o,o)}saveEnded(e){this.requestUpdate(),this.isConnected&&(e===this.watchId?(this.reloadPending=!1,this.load(e,!0)):this.flushPending())}openWatch(e,t=!1){e!==this.watchId&&(this.reloadPending=!1,this.restartDraft=void 0,this.watchId=e,this.note=void 0,this.unsupported=!1,this.voices=[],this.voicesState="loading",this.voicesSeq++,this.history=[],this.historyState!=="unsupported"&&(this.historyState="loading"),this.closeAsk(),this.endScrub(),this.uiState.clear(),this.devicesOpen=!1,this.devicesNote=void 0,this.replaceAsk=void 0,this.freshAsk=void 0,this.otherVoice=new Map,this.linksFor=void 0,t=!1),this.startSubscription(e),this.load(e,t),this.loadVoices(e),this.loadLinks(e)}loadCloud(){let e=this.hass;if(!e)return;let t=++this.cloudSeq;vt(e).then(o=>{t===this.cloudSeq&&(this.cloudTTS=jt(o))},()=>{t===this.cloudSeq&&(this.cloudTTS=!1)})}async loadVoices(e){let t=this.hass;if(!t)return;let o=++this.voicesSeq;try{let s=await ft(t,e);if(o!==this.voicesSeq||e!==this.watchId)return;this.voices=rn(s),this.voicesState="ready"}catch(s){if(o!==this.voicesSeq||e!==this.watchId)return;this.voicesState=Y(s)==="unknown_command"?"unsupported":"error"}}async load(e,t=!1){let o=this.hass;if(!o)return;if(t&&this.holdReload){this.reloadPending=!0;return}let s=++this.loadSeq;this.stopPolling(),t||(this.record=void 0,this.loading=!0,this.loadError=void 0);try{let r=await j(o,e,"voice");if(s!==this.loadSeq)return;if(t&&this.holdReload){this.reloadPending=!0;return}this.unsupported=!1,this.show(r),this.loadError=void 0}catch(r){if(s!==this.loadSeq)return;xn(r)?(this.unsupported=!0,this.loadError=void 0):t||(this.loadError=Si(r)),this.restartDraft?.watchId===e&&(this.restartDraft=void 0)}this.loading=!1,!this.unsupported&&(this.pollIfWaiting(),this.loadHistory(e))}flushPending(){!this.reloadPending||this.holdReload||this.watchId===void 0||(this.reloadPending=!1,this.load(this.watchId,!0))}show(e){let t=this.watchId;this.record=e,t!==void 0&&e.revision<=0&&We(t);let o=e.revision>0?C(e.document):void 0;if(t===void 0||o===void 0)return;let s=this.restartDraft;s!==void 0&&s.watchId===t&&e.revision>=s.revision&&(this.restartDraft=void 0,(F(t)?.dirty??!1)||le(t));let r=Ae(t,o,e.revision);r.replaced.length>0?this.note={kind:"warn",text:Fe(r.replaced)}:r.mergedIntoEdits&&(this.note={kind:"warn",text:"The voice settings changed somewhere else. Your edits are kept."}),M(o)!==this.linksFor&&this.loadLinks(t),this.requestUpdate()}async loadHistory(e){let t=this.hass;if(!t||this.historyState==="unsupported")return;let o=++this.historySeq;try{let s=await lt(t,e,"voice");if(o!==this.historySeq||e!==this.watchId)return;this.history=Array.isArray(s?.entries)?s.entries:[],this.historyState="ready"}catch(s){if(o!==this.historySeq||e!==this.watchId)return;this.historyState=Y(s)==="unknown_command"?"unsupported":"error"}}startSubscription(e){let t=this.hass;if(this.endSubscription(),!t)return;let o=++this.subscribeSeq;ut(t,e,s=>{o===this.subscribeSeq&&s.kind==="voice"&&s.revision!==(this.record?.revision??0)&&this.load(e,!0)}).then(s=>{o===this.subscribeSeq?this.unsubscribe=s:s().catch(()=>{})},()=>{})}endSubscription(){this.subscribeSeq++;let e=this.unsubscribe;this.unsubscribe=void 0,e?.().catch(()=>{})}pollIfWaiting(){this.stopPolling(),!(!this.isConnected||Ge(this.record)!=="waiting")&&(this.pollTimer=window.setTimeout(()=>{this.poll()},Zi))}async poll(){this.pollTimer=void 0;let e=this.hass,t=this.watchId,o=this.record;if(!(!e||t===void 0||o===void 0)){if(this.holdReload){this.pollIfWaiting();return}try{let s=await j(e,t,"voice");if(t!==this.watchId||this.record!==o)return;s.revision===o.revision?this.record={...o,delivered_revision:s.delivered_revision,delivered_at:s.delivered_at,rejected_revision:s.rejected_revision,rejected_at:s.rejected_at,rejected_reason:s.rejected_reason}:this.holdReload?this.reloadPending=!0:(this.show(s),this.loadHistory(t))}catch{}this.pollIfWaiting()}}stopPolling(){this.pollTimer!==void 0&&window.clearTimeout(this.pollTimer),this.pollTimer=void 0}edit(e,t){let o=this.draft;if(!o||this.saving)return!1;let s=o.apply(e(o.document),this.scrubKey??t);return this.requestUpdate(),s}endScrub(){window.removeEventListener("pointerup",this.onScrubPointerUp,!0),window.removeEventListener("pointercancel",this.onScrubPointerUp,!0),this.scrubKey!==void 0&&(this.scrubKey=void 0,this.draft?.endCoalesce(),this.flushPending())}memoIcons(){let e=this.icons??Yt,t=this.iconMemo;if(t!==void 0&&t.provider===e&&t.tick===this.iconsTick)return t.icons;let o=Xt(e);return this.iconMemo={provider:e,tick:this.iconsTick,icons:o},o}screen(){let e=this.watches.find(t=>t.owner_watch_id===this.watchId);return(ke(e?.screen_size)??be).screen}viewHost(){let e=this.draft,t=this.hass;if(e===void 0||t===void 0)return;let o=this;return{hass:t,icons:this.memoIcons(),symbols:this.symbols,uiState:this.uiState,screen:this.screen(),scale:this.stageScale,voices:this.voices,voicesState:this.voicesState,cloudTTS:this.cloudTTS,get document(){return e.document},get busy(){return o.saving},edit:(s,r)=>this.draft===e&&this.edit(s,r),endCoalesce:()=>e.endCoalesce(),requestUpdate:()=>this.requestUpdate()}}undo(){this.draft?.undo()&&this.requestUpdate()}redo(){this.draft?.redo()&&this.requestUpdate()}discard(){this.saving||this.draft?.discard()&&(this.note={kind:"ok",text:"Edits discarded. Undo brings them back."},this.requestUpdate())}async save(){let e=this.hass,t=this.watchId;this.endScrub();let o=this.draft;if(!e||t===void 0||!o||this.saving||!o.dirty)return;this.note=void 0;let s=o.revision<=0;if(s&&!it(this.shownWatch(),["voice"]))return;let r=[],a=Jn(o,{save:(l,g)=>we(e,t,"voice",l,g).then(m=>(r=ge(m),m),m=>{throw Ti(m)}),fetch:async()=>{let l=await j(e,t,"voice").catch(g=>{throw Ti(g)});return{revision:l.revision,document:l.document}}});this.followedSave=o.saveDone,this.requestUpdate();let c=await a.catch(l=>({ok:!1,revision:o.revision,merged:!1,code:Y(l)??"unknown",message:Si(l)}));if(this.saveEnded(t),t===this.watchId){let l=Ln(s,c.code,ui(c));this.note=c.ok?me(l,r,"phrases"):l,c.ok&&this.loadLinks(t)}}startFresh(){let e=this.watchId;e===void 0||!ie(this.shownWatch())||!tt(this.noRecordState())||(Cn("voice",e),this.note=void 0,this.requestUpdate())}get linkDevices(){return Tt(this.owners.length>0?this.owners:this.ownList??[],!1)}deviceName(e){return this.linkDevices.find(t=>t.ownerId===e)?.name??"the other watch"}phraseHolders(){let e=this.watchId;return e===void 0?[]:He(this.draft?.document,e,this.voicePlaces)}get linksOn(){return this.voicePlaces!==void 0&&(this.record?.revision??0)>0&&this.linkDevices.length>1}async loadLinks(e){let t=this.hass;if(!t)return;let o=++this.linksSeq,s=this.record!==void 0&&this.record.revision>0?C(this.record.document):void 0;this.linksFor=M(s);let r;try{r=await dt(t)}catch(l){o===this.linksSeq&&Y(l)==="unknown_command"&&(this.voicePlaces=void 0);return}if(o!==this.linksSeq||e!==this.watchId||(this.voicePlaces=Xn(r),this.voicePlaces===void 0))return;let a=this.linkDevices.filter(l=>l.ownerId!==e),c=await Promise.all(a.map(async l=>{try{let g=await j(t,l.ownerId,"voice"),m=g.revision>0?C(g.document):void 0;return[l.ownerId,{facts:_t(g),...m===void 0?{}:{document:m}}]}catch{return}}));o!==this.linksSeq||e!==this.watchId||(this.otherVoice=new Map(c.filter(l=>l!==void 0)))}waitingWatches(){let e=new Map([...this.otherVoice].map(([t,o])=>[t,o.facts]));return Pt(this.owners.length>0?this.owners:this.ownList??[],e)}openDevices(){this.topMenuOpen=!1,this.devicesNote=void 0,this.devicesOpen=!0,this.watchId!==void 0&&this.loadLinks(this.watchId),this.updateComplete.then(()=>{this.renderRoot.querySelector?.(".vo-sec-phrases .pe-dev-menu")?.scrollIntoView({block:"nearest"})})}closeDevices(){this.devicesOpen=!1,this.devicesNote=void 0}devicesBlocked(){if(this.saving)return eo;if(this.draft?.dirty??!1)return to}async linkTo(e,t=!1){let o=this.hass,s=this.watchId;if(!o||s===void 0||e===s||this.linking||this.devicesBlocked()!==void 0)return;let r=this.deviceName(e);if(!t&&si(this.otherVoice.get(e)?.document,M(this.draft?.document))){this.replaceAsk={watchId:s,target:e,name:r};return}this.linking=!0,this.devicesNote=void 0;try{if(await ct(o,"voice",s,[te],[e],t),s!==this.watchId)return;this.devicesNote={kind:"ok",text:[`Now on ${r} too.`,t?Me:void 0].filter(a=>a!==void 0).join(" ")},this.load(s,!0),this.loadLinks(s)}catch(a){if(s!==this.watchId)return;!t&&Y(a)==="unit_taken"?this.replaceAsk={watchId:s,target:e,name:r}:this.devicesNote={kind:"err",text:`Not added. ${ci(a)}`}}finally{this.linking=!1}}async unlinkFrom(e){let t=this.hass,o=this.watchId;if(!t||o===void 0||e===o||this.linking||this.devicesBlocked()!==void 0)return;this.linking=!0,this.devicesNote=void 0;let s=await pi({read:a=>j(t,a,"voice"),save:(a,c,l)=>we(t,a,"voice",c,l)},e);if(this.linking=!1,o!==this.watchId)return;let r=this.deviceName(e);this.devicesNote=s.ok?{kind:"ok",text:`Unlinked ${r}. It keeps its copy of the phrases.`}:{kind:"err",text:`Not unlinked from ${r}: ${s.message}`},this.load(o,!0),this.loadLinks(o)}closeReplaceAsk(){this.renderRoot?.querySelector("dialog.ve-replace-ask")?.close(),this.replaceAsk=void 0}confirmReplace(){let e=this.replaceAsk;this.closeReplaceAsk(),e!==void 0&&e.watchId===this.watchId&&this.linkTo(e.target,!0)}startFreshPhrases(){let e=this.watchId,t=this.draft;if(e===void 0||t===void 0||this.saving)return;let o=hi(this.phraseHolders());if(o===void 0){this.applyFresh(!1);return}this.freshAsk={watchId:e,question:o.question,here:o.here,all:o.all}}applyFresh(e){this.edit(t=>Ne(t,e))&&(this.note={kind:"ok",text:e?"Started fresh on this watch. Save to unlink it from the others. Undo brings the phrases back.":"Started fresh. Save to clear the phrases everywhere they are. Undo brings them back."})}closeFreshAsk(){this.renderRoot?.querySelector("dialog.ve-fresh-ask")?.close(),this.freshAsk=void 0}answerFresh(e){let t=this.freshAsk;this.closeFreshAsk(),t!==void 0&&t.watchId===this.watchId&&this.applyFresh(e)}phrasesLinks(){let e=this.watchId;if(e===void 0||!this.linksOn)return;let t=this.phraseHolders(),o=this.linkDevices,s=ii(t,e,o),r=oi(t,e,o),a=this.devicesBlocked();return{...s===void 0?{}:{badge:s},...r===void 0?{}:{badgeTitle:r},open:this.devicesOpen,onDevices:()=>this.devicesOpen?this.closeDevices():this.openDevices(),menu:this.devicesOpen?zn({name:Gn,head:Qn,foot:ei,places:ni(o,this.draft?.document,e,this.voicePlaces,this.waitingWatches()),...a===void 0?{}:{blocked:a},busy:this.linking,...this.devicesNote===void 0?{}:{note:this.devicesNote},under:Rt(this.hass,this.owners.length>0?this.owners:this.ownList??[],this.waitingWatches()),className:"at-card",colorOf:c=>this.colorOf(c),titleOf:ti,onToggle:c=>{c.on?this.unlinkFrom(c.device.ownerId):this.linkTo(c.device.ownerId)},onDone:()=>this.closeDevices()}):h}}closeAsk(){this.renderRoot?.querySelector("dialog.pe-ask")?.close(),this.restoreAsk=void 0}askRestore(e){let t=this.hass,o=this.watchId,s=this.record;if(!t||o===void 0||s===void 0||this.draft?.dirty)return;let r={entry:e,baseRevision:s.revision};this.restoreAsk=r,ht(t,o,"voice",e.revision).then(a=>{this.restoreAsk===r&&(this.restoreAsk={...r,summary:ao(a.document),links:this.restoreLinks(s.document,a.document)})},()=>{})}restoreLinks(e,t){let o=this.watchId;if(o===void 0)return[];let s=M(C(e)),r=M(C(t));return ai([{name:"phrases and defaults",holders:a=>(this.voicePlaces?.[a]?.owners??[]).filter(c=>c!==o).map(c=>this.deviceName(c)),...s===void 0?{}:{now:s},...r===void 0?{}:{restored:r}}],"watch")}async restore(){let e=this.hass,t=this.watchId,o=this.restoreAsk;if(!e||t===void 0||o===void 0||this.restoring)return;this.restoring=!0;let s;try{let r=await pt(e,t,"voice",o.entry.revision,o.baseRevision);s=me({kind:"ok",text:On(o.entry.updated_at)},ge(r),"phrases"),t===this.watchId?this.restartDraft={watchId:t,revision:r.revision}:(F(t)?.dirty??!1)||le(t)}catch(r){let a=Y(r);a==="conflict"?s={kind:"warn",text:"Not restored. The voice settings changed somewhere else, so the newest copy is shown."}:a==="no_record"?s={kind:"warn",text:"Not restored. Home Assistant no longer holds voice settings for this watch."}:a==="not_found"?s={kind:"warn",text:"Not restored. That save is no longer kept."}:a==="unknown_command"?(this.historyState="unsupported",s={kind:"warn",text:"This version of the integration cannot restore voice settings. Update it to restore an earlier save."}):s={kind:"err",text:`Could not restore: ${It(r)}`}}finally{this.restoring=!1,this.restoreAsk===o&&this.closeAsk()}t===this.watchId&&(this.note=s,this.load(t,!0))}render(){let e=this.watches,t=this.draft;return d`
      <div class="pe-top">
        ${this.barHost===void 0?this.renderTopBar(t,e):h}
        ${this.note?d`<div class="pe-note ${this.note.kind}" role="status"><span>${this.note.text}</span>
          <button class="pe-link" @click=${()=>{this.note=void 0}}>Dismiss</button></div>`:h}
      </div>
      ${this.renderBody(e)}
      ${this.restoreAsk?this.renderRestoreAsk(this.restoreAsk):this.replaceAsk?this.renderReplaceAsk(this.replaceAsk):this.freshAsk?this.renderFreshAsk(this.freshAsk):h}
    `}renderReplaceAsk(e){return d`<dialog class="pe-ask ve-replace-ask" aria-labelledby="ve-replace-title"
      @close=${()=>{this.replaceAsk=void 0}}>
      <h3 id="ve-replace-title">${ri(e.name)}</h3>
      <p class="pe-muted">Its phrases and defaults become these, linked: an edit on one watch then shows on both. ${Me}</p>
      <div class="pe-ask-foot">
        <button class="pe-btn" @click=${()=>this.closeReplaceAsk()}>Cancel</button>
        <button class="pe-btn pe-primary" @click=${()=>this.confirmReplace()}>Replace</button>
      </div>
    </dialog>`}renderFreshAsk(e){return d`<dialog class="pe-ask ve-fresh-ask" aria-labelledby="ve-fresh-title"
      @close=${()=>{this.freshAsk=void 0}}>
      <h3 id="ve-fresh-title">Start fresh?</h3>
      <p>${e.question} Here only unlinks this watch and leaves the others as they are.</p>
      <div class="pe-ask-foot">
        <button class="pe-btn" @click=${()=>this.closeFreshAsk()}>Cancel</button>
        <button class="pe-btn" @click=${()=>this.answerFresh(!0)}>${e.here}</button>
        <button class="pe-btn pe-primary" @click=${()=>this.answerFresh(!1)}>${e.all}</button>
      </div>
    </dialog>`}get stacked(){return this.narrow||this.hostWidth>0&&this.hostWidth<=Qi}renderTopBar(e,t){let o=e!==void 0&&!this.unsupported,s=o&&e.dirty;return d`<div class="wa-bar ${this.barHost!==void 0?"in-head":this.stacked?"stacked":""}" role="toolbar" aria-label="Watch voice">
      ${this.haMenu?d`<button class="icon tb-icon tb-menu" title="Home Assistant menu" aria-label="Home Assistant menu"
        @click=${()=>this.onHaMenu?.()}>${x("menu")}</button>`:h}
      ${this.shellOwnsWatch?h:d`<button class="tb-btn tb-back" title="Back to complications"
        @click=${()=>this.onBack?this.onBack():Fn(void 0,!1)}>${x("left")}<span>Complications</span></button>`}
      <span class="spacer"></span>
      ${this.shellOwnsWatch?h:this.renderWatchPicker(t)}
      ${this.barHost!==void 0&&o?Ot({newWatch:this.newWatch,dirty:s,saved:Ce(this.record),newWords:nt(this.shownWatch(),"voice")}):h}
      ${this.renderSyncPill(o?e:void 0)}
      ${o?d`
        <button class="tb-btn icon ve-undo" ?disabled=${!e.canUndo||this.saving} title=${`Undo (${Be}Z)`} aria-label="Undo"
          @click=${()=>this.undo()}>${x("undo")}</button>
        <button class="tb-btn icon ve-undo" ?disabled=${!e.canRedo||this.saving} title=${Vi?"Redo (\u21E7\u2318Z)":"Redo (Ctrl+Y)"} aria-label="Redo"
          @click=${()=>this.redo()}>${x("redo")}</button>`:h}
      ${this.renderTopMenu(o?e:void 0)}
      ${o?d`<button class="primary save ${s?"dirty":""}" ?disabled=${!s||this.saving}
          title=${s?`Save (${Be}S). A save reaches the watch the next time it checks.`:`Nothing to save (${Be}S)`}
          @click=${()=>{this.save()}}>${this.saving?"Saving\u2026":"Save"}</button>
        ${this.barHost!==void 0?h:d`<span class="tb-saved" title=${s?"Unsaved changes":""}>${Ce(this.record)}</span>
        ${Mn(Wn({newWatch:this.newWatch,dirty:s,saving:this.saving}))}`}`:h}
      ${this.barActions}
    </div>`}renderSyncPill(e){let t=this.record;if(t===void 0||t.revision<=0||this.unsupported)return h;let o=e===void 0?{size:0,limit:1}:_e(e.document),s=Oe({record:t,size:o.size,limit:o.limit,noun:"voice settings",historyState:this.historyState});return $n(s,e?.dirty??!1,this.barHost!==void 0)}noRecordState(e=this.watches){return Ze(this.shownWatch(e))}shownWatch(e=this.watches){return e.find(t=>t.owner_watch_id===this.watchId)}opensReady(e=this.watches){return An(this.noRecordState(e),"voice",this.watchId)}canStartFresh(){return this.watchId!==void 0&&this.newWatch&&!this.opensReady()&&ie(this.shownWatch())}renderTopMenu(e){let t=this.canStartFresh();if(e===void 0&&!t)return h;let o=this.topMenuOpen,s=a=>()=>{this.topMenuOpen=!1,a()},r=e!==void 0&&!this.newWatch;return d`<span class="side-menu pe-top-menu">
      <button class="tb-btn tb-more" aria-haspopup="menu" aria-expanded=${o?"true":"false"} aria-label="More actions" title="More"
        @click=${()=>{this.topMenuOpen=!o}}>···</button>
      ${o?d`<div class="pop-menu side-pop" role="menu" aria-label="More actions">
        ${e?d`<button class="row" role="menuitem" ?disabled=${!e.dirty||this.saving}
          title=${this.newWatch?"Go back to the defaults. Undo brings the edits back.":"Go back to the copy Home Assistant holds. Undo brings the edits back."}
          @click=${s(()=>this.discard())}>Discard edits</button>`:h}
        ${r&&this.linksOn?d`<button class="row ve-dev-item" role="menuitem"
          title="Pick the watches these phrases and defaults are on"
          @click=${s(()=>this.openDevices())}>Devices…</button>`:h}
        ${r?d`<button class="row" role="menuitem" ?disabled=${this.saving||li(e.document)}
          title="No phrases and the app's defaults again. The watch voice and Silent Mode setting stay. Undo brings the phrases back."
          @click=${s(()=>this.startFreshPhrases())}>Start fresh</button>`:h}
        ${e&&(this.record?.revision??0)>0?Sn(s(()=>{this.rawCopied=!1,this.rawOpen=!0})):h}
        ${t?d`<button class="row" role="menuitem"
          @click=${s(()=>this.startFresh())}>${ve}</button>`:h}
      </div>`:h}
    </span>`}colorOf(e){return qt(zt(this.owners.length>0?this.owners:this.ownList??[]),e)}renderWatchPicker(e){if(e.length<2)return h;let t=e.find(r=>r.owner_watch_id===this.watchId),o=this.watchMenuOpen,s=r=>{let a=r===void 0?void 0:this.colorOf(r);return d`<span class="pe-chip-glyph" style=${a?`--pe-person: ${a}`:h} aria-hidden="true">${x("watch")}</span>`};return d`<span class="picker ve-watch-picker">
      <button type="button" class="tb-browse ve-watch-btn" aria-haspopup="menu" aria-expanded=${o?"true":"false"}
        title="Choose the watch whose voice settings are shown" @click=${()=>{this.watchMenuOpen=!o}}>
        ${s(t?.owner_watch_id)}<span class="tb-browse-l">${t?fe(t,e):"Choose a watch"}</span>
        <span class="ve-caret" aria-hidden="true">${x("chevron")}</span>
      </button>
      ${o?d`<div class="pop-menu ve-watch-menu" role="menu" aria-label="Watches">
        ${e.map(r=>{let a=r.owner_watch_id===this.watchId;return d`<button type="button" class="row ve-watch-row" role="menuitemradio" aria-checked=${a?"true":"false"}
            @click=${()=>{this.watchMenuOpen=!1,a||this.openWatch(r.owner_watch_id)}}>
            ${s(r.owner_watch_id)}<span class="ve-watch-name">${fe(r,e)}</span>
            <span class="ve-watch-check" aria-hidden="true">${a?x("check"):h}</span>
          </button>`})}
      </div>`:h}
    </span>`}get stageScale(){return this.zoom??$i}renderPreviewTools(e,t){let o=t.find(c=>c.owner_watch_id===this.watchId),s=ke(o?.screen_size)??be,r=[...yi(e),s.label],a=this.stageScale;return d`<div class="ve-pv-tools">
      <span class="tb-zoom" role="group" aria-label="Zoom">
        <button class="tb icon" ?disabled=${a<=Se(a)} aria-label="Zoom out" title="Zoom out"
          @click=${()=>{this.zoom=Se(a)}}>−</button>
        <button class="tb pct" aria-label=${`Zoom ${Z(a)}. Back to fit`}
          title=${`The watch at ${Z(a)} of its own points. Click to fit it again (${Z($i)}).`}
          @click=${()=>{this.zoom=void 0}}>${Z(a)}</button>
        <button class="tb icon" ?disabled=${a>=$e(a)} aria-label="Zoom in" title="Zoom in"
          @click=${()=>{this.zoom=$e(a)}}>+</button>
      </span>
      <span class="ve-pv-facts">${r.join(" \xB7 ")}</span>
    </div>`}renderBody(e){if(e.length===0){let a=this.owners.length===0&&this.ownList===void 0;return d`<div class="pe-empty">${a?"Loading\u2026":"No watch has connected to this Home Assistant yet. Pair one on the Devices tab."}</div>`}if(this.unsupported)return d`<div class="pe-empty"><b>${Ee}</b></div>`;if(this.loading)return d`<div class="pe-empty">Loading…</div>`;if(this.loadError!==void 0){let a=this.watchId;return d`<div class="pe-empty">
        <span>Could not read this watch's voice settings: ${this.loadError}</span>
        ${a===void 0?h:d`<button class="pe-btn" @click=${()=>{this.load(a)}}>Try again</button>`}
      </div>`}let t=this.record;if(t===void 0)return d`<div class="pe-empty">Loading…</div>`;let o=this.draft;if(o===void 0&&t.revision>0)return d`<div class="pe-empty"><b>${Ee}</b></div>`;if(o===void 0){let a=this.watchId===void 0?void 0:F(this.watchId),c=this.watchId,l=this.shownWatch();return d`<div class="pe-empty"><b>${kn}</b><span>${ne(l?.app_version,Qe(l))}</span>
        ${ie(l)?d`<button class="link start-fresh" @click=${()=>this.startFresh()}>${ve}</button>`:h}
        ${Dt(this.hass,l)}
        ${a?.dirty&&c!==void 0?d`<span class="pe-warn">Your unsaved edits from before are kept. They come back, merged in, when voice settings are here again.</span>
          <button class="pe-btn" @click=${()=>{le(c),this.requestUpdate()}}>Discard the kept edits</button>`:h}
      </div>`}let s=this.viewHost();if(s===void 0)return d`<div class="pe-empty">Loading…</div>`;let r=t.revision<=0;return d`${r&&this.barHost===void 0?Hn():h}
    <div class="ve-body">
      ${ki(s,{links:this.phrasesLinks(),previewTools:this.renderPreviewTools(s,e)})}
    </div>
    ${r?h:d`<div class="ve-foot">${this.renderFoot(t,o.document,o.dirty)}</div>`}`}renderFoot(e,t,o){let s=_e(t),r=Oe({record:e,size:s.size,limit:s.limit,noun:"voice settings",historyState:this.historyState}),a=this.watchId;return d`${_n({status:r,historyState:this.historyState,historyOpen:this.historyOpen,onHistory:()=>{this.historyOpen=!0}})}
    ${this.historyOpen?Pn({noun:"voice settings",record:e,entries:this.history,historyState:this.historyState,dirty:o,restoring:this.restoring,onRetry:()=>{a!==void 0&&(this.historyState="loading",this.loadHistory(a))},onRestore:c=>{this.historyOpen=!1,this.askRestore(c)},onClosed:()=>{this.historyOpen=!1}}):h}
    ${this.rawOpen?In({noun:"voice settings",document:t,revision:e.revision,dirty:o,copied:this.rawCopied,onCopy:c=>{Rn(c).then(l=>{this.rawCopied=l})},onClosed:()=>{this.rawOpen=!1}}):h}`}renderRestoreAsk(e){let t=this.record,o=io(e.entry.updated_at);return d`<dialog class="pe-ask" aria-labelledby="ve-ask-title"
      @cancel=${s=>{this.restoring&&s.preventDefault()}}
      @close=${()=>{this.restoreAsk=void 0}}>
      <h3 id="ve-ask-title" title=${`Revision ${e.entry.revision}`}>${Tn(e.entry)}</h3>
      <p>${oo(e.entry.updated_by)}${o?` ${o}`:""}, ${no(e.entry.size)}.</p>
      ${e.summary?d`<p class="pe-muted">${e.summary}</p>`:h}
      <p>It is saved again as the newest save. The copy shown now stays in the earlier saves.</p>
      ${(e.links??[]).map(s=>d`<p>${s}</p>`)}
      <div class="pe-ask-foot">
        <button class="pe-btn" ?disabled=${this.restoring} @click=${()=>this.closeAsk()}>Cancel</button>
        <button class="pe-btn pe-primary" ?disabled=${this.restoring} @click=${()=>{this.restore()}}>${this.restoring?"Restoring\u2026":"Restore"}</button>
      </div>
    </dialog>`}static{this.styles=[St,mt,wt,bt,kt,yt,xt,$t,Jt,Nn,q`
    :host {
      display: flex;
      flex-direction: column;
      flex: 1 1 auto;
      min-height: 0;
      overflow: auto;
      container-type: inline-size;
      --cf-pad: 16px;
      padding: var(--cf-pad);
      scroll-padding-top: var(--pe-top-h, 0px);
      color: var(--wa-ink);
      background: var(--wa-bg);
      font-size: 14px;
    }
    * { box-sizing: border-box; }
    svg.ui-icon { width: 14px; height: 14px; display: block; flex: none; }
    h2, h3, h4, p { margin: 0; }
    .pe-top {
      flex: none; display: flex; flex-direction: column;
      position: sticky; top: calc(-1 * var(--cf-pad, 16px)); z-index: 7;
      margin: calc(-1 * var(--cf-pad, 16px)) calc(-1 * var(--cf-pad, 16px)) 0;
      padding: 0 0 10px;
      background: var(--wa-bg);
    }
    h3 { font-size: 13px; font-weight: 650; text-transform: uppercase; letter-spacing: .04em; color: var(--wa-muted); }
    code { font-family: monospace; font-size: 12px; overflow-wrap: anywhere; }
    .pe-muted { color: var(--wa-muted); font-size: 13px; }
    .pe-warn { color: var(--wa-amber); font-size: 13px; font-weight: 600; }
    .wa-bar button.tb-btn:has(> svg.ui-icon) { display: inline-flex; align-items: center; gap: 6px; padding: 0 11px 0 9px; }
    .wa-bar button.tb-btn svg.ui-icon { width: 14px; height: 14px; }
    .wa-bar button.tb-btn:disabled, .wa-bar button.primary.save:disabled { opacity: .45; cursor: default; }
    .wa-bar .tb-saved .cf-saved { margin: 0; font-size: inherit; color: inherit; }
    .wa-bar .pop-menu .row:disabled { opacity: .5; cursor: default; }
    .wa-bar .pop-menu .row:disabled:hover { background: transparent; }
    .pe-top > .pe-note { margin: 10px var(--cf-pad, 16px) 0; }
    .pe-note {
      display: flex; align-items: center; gap: 10px; margin-bottom: 12px; padding: 10px 12px;
      border-radius: var(--wa-r-md, 12px); border: 1px solid var(--wa-line); background: var(--wa-card); font-size: 13px;
    }
    .pe-note > span { flex: 1; min-width: 0; }
    .pe-note.ok { border-color: color-mix(in srgb, var(--wa-green) 40%, transparent); }
    .pe-note.warn { border-color: var(--wa-amber-line); background: var(--wa-amber-bg); }
    .pe-note.err { border-color: color-mix(in srgb, var(--wa-need) 45%, transparent); }
    .pe-link { border: 0; background: none; padding: 0; color: var(--wa-accent); font: inherit; font-size: 13px; cursor: pointer; }
    .pe-link:focus-visible { outline: none; box-shadow: var(--wa-ring); border-radius: 4px; }
    .pe-empty {
      display: flex; flex-direction: column; align-items: flex-start; gap: 8px; max-width: 560px;
      padding: 20px; border: 1px solid var(--wa-line); border-radius: var(--wa-r-lg, 16px); background: var(--wa-card);
    }
    /* The group's sections, one column. */
    .ve-body { flex: none; min-width: 0; margin-bottom: 14px; }
    /* History as the last list row, as Rooms has it: its name and a chevron,
       anything it warns of at the right. */
    .ve-foot:not(:has(.cf-bar)) { display: none; }
    .ve-foot {
      min-width: 0; border-radius: 14px; overflow: clip;
      background: var(--wa-card); border: 1px solid var(--wa-line);
    }
    .ve-foot .cf-bar {
      position: static; display: flex; flex-direction: row-reverse; align-items: center; gap: 8px; min-height: 44px;
      margin: 0; padding: 0 14px 0 0; border: 0; border-radius: 0; background: none; box-shadow: none;
    }
    .ve-foot .cf-text { flex: 0 1 auto; text-align: right; }
    .ve-foot .cf-btn.cf-history-btn {
      flex: 1 1 auto; display: flex; align-items: center; gap: 8px; align-self: stretch; min-height: 44px; padding: 0 14px;
      border-radius: 0; font-size: 13.5px; font-weight: 400; text-align: left; color: var(--wa-ink); background: none;
    }
    .ve-foot .cf-btn.cf-history-btn::after {
      content: ""; margin-left: auto; width: 6px; height: 6px; flex: none;
      border: solid var(--wa-faint); border-width: 1.5px 1.5px 0 0; transform: rotate(45deg);
    }
    .ve-foot .cf-btn.cf-history-btn:hover, .ve-foot .cf-btn.cf-history-btn[aria-expanded="true"] { background: var(--wa-hover); color: var(--wa-ink); }
    .ve-foot .cf-btn.cf-history-btn:focus-visible { box-shadow: inset var(--wa-ring); }
    :host([in-group]) { --cf-pad: 0px; }
    :host([in-group]) .pe-top { padding-bottom: 8px; }
    :host([in-group]) .pe-top:not(:has(> *)) { display: none; }
    .pe-chip-glyph { display: inline-flex; flex: none; color: var(--pe-person, var(--wa-muted)); }
    .pe-chip-glyph svg.ui-icon { width: 13px; height: 13px; }
    .picker > button.ve-watch-btn { max-width: 260px; }
    .ve-watch-btn .tb-browse-l { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ve-watch-btn .ve-caret { display: inline-flex; flex: none; color: var(--wa-muted); }
    .picker > button.ve-watch-btn .ve-caret svg { width: 11px; height: 11px; }
    .pop-menu.ve-watch-menu { left: 0; right: auto; min-width: 220px; }
    .ve-watch-menu .row.ve-watch-row { display: flex; align-items: center; gap: 8px; }
    .ve-watch-row .ve-watch-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    .ve-watch-row[aria-checked="true"] { font-weight: 700; }
    .ve-watch-check { display: inline-flex; flex: none; width: 14px; color: var(--wa-accent); }
    .ve-watch-check svg.ui-icon { width: 14px; height: 14px; }
    /* Under the open phrase's preview: the zoom and the watch's facts. */
    .ve-pv-tools { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 4px 10px; }
    .ve-pv-tools .tb-zoom { border-radius: 999px; box-shadow: inset 0 0 0 1px var(--wa-line-strong); }
    .ve-pv-tools button.tb { height: 26px; }
    .ve-pv-facts { font-size: 11.5px; color: var(--wa-faint, var(--wa-muted)); }
    .pe-history { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
    .pe-history > li { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-top: 1px solid var(--wa-line); }
    .pe-history > li:first-child { border-top: 0; }
    .pe-h-text { display: flex; flex-direction: column; gap: 2px; flex: 1; min-width: 0; }
    .pe-h-text > .pe-muted { font-size: 12px; }
    .pe-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      flex: none; min-height: 32px; padding: 0 12px; border: 1px solid var(--wa-line-strong); border-radius: 999px;
      background: var(--wa-card); color: var(--wa-ink); font: inherit; font-size: 13px; cursor: pointer;
    }
    .pe-btn:hover:not(:disabled) { background: var(--wa-panel); }
    .pe-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .pe-btn:disabled { opacity: .55; cursor: default; }
    .pe-btn.pe-primary { border-color: transparent; background: var(--wa-primary-bg); color: var(--wa-primary-ink); }
    .pe-btn.pe-primary:hover:not(:disabled) { background: var(--wa-primary-bg); filter: brightness(1.1); }
    .pe-btn.pe-danger { color: var(--wa-need); }
    dialog.pe-ask {
      width: min(460px, calc(100vw - 32px)); padding: 20px; border: 1px solid var(--wa-line); border-radius: var(--wa-r-lg, 16px);
      background: var(--wa-card); color: var(--wa-ink); box-shadow: var(--wa-shadow-pop);
    }
    dialog.pe-ask::backdrop { background: rgba(0, 0, 0, .45); }
    dialog.pe-ask > * + * { margin-top: 10px; }
    dialog.pe-ask h3 { font-size: 17px; text-transform: none; letter-spacing: 0; color: var(--wa-ink); overflow-wrap: anywhere; }
    dialog.pe-ask p { font-size: 14px; line-height: 1.4; }
    dialog.pe-ask p.pe-muted { font-size: 13px; }
    .pe-ask-foot { display: flex; justify-content: flex-end; gap: 8px; padding-top: 6px; }
    :host([narrow]) { --cf-pad: 12px; }
  `,xi,qn,En,Ct]}};f([P({attribute:!1})],u.prototype,"hass",2),f([P({attribute:!1})],u.prototype,"owners",2),f([P({attribute:!1})],u.prototype,"ownerId",2),f([P({type:Boolean,reflect:!0})],u.prototype,"narrow",2),f([P({attribute:!1})],u.prototype,"icons",2),f([P({attribute:!1})],u.prototype,"iconsTick",2),f([P({attribute:!1})],u.prototype,"haMenu",2),f([P({attribute:!1})],u.prototype,"onHaMenu",2),f([P({attribute:!1})],u.prototype,"onBack",2),f([P({attribute:!1})],u.prototype,"barActions",2),f([P({attribute:!1})],u.prototype,"shellOwnsWatch",2),f([P({attribute:!1})],u.prototype,"barHost",2),f([k()],u.prototype,"watchId",2),f([k()],u.prototype,"record",2),f([k()],u.prototype,"unsupported",2),f([k()],u.prototype,"voices",2),f([k()],u.prototype,"voicesState",2),f([k()],u.prototype,"cloudTTS",2),f([k()],u.prototype,"loading",2),f([k()],u.prototype,"loadError",2),f([k()],u.prototype,"history",2),f([k()],u.prototype,"historyState",2),f([k()],u.prototype,"note",2),f([k()],u.prototype,"restoreAsk",2),f([k()],u.prototype,"restoring",2),f([k()],u.prototype,"historyOpen",2),f([k()],u.prototype,"rawOpen",2),f([k()],u.prototype,"rawCopied",2),f([k()],u.prototype,"ownList",2),f([k()],u.prototype,"topMenuOpen",2),f([k()],u.prototype,"watchMenuOpen",2),f([k()],u.prototype,"voicePlaces",2),f([k()],u.prototype,"otherVoice",2),f([k()],u.prototype,"devicesOpen",2),f([k()],u.prototype,"linking",2),f([k()],u.prototype,"devicesNote",2),f([k()],u.prototype,"replaceAsk",2),f([k()],u.prototype,"freshAsk",2),f([k()],u.prototype,"zoom",2),f([k()],u.prototype,"hostWidth",2);customElements.get("wa-voice-editor")||customElements.define("wa-voice-editor",u);export{u as WaVoiceEditor,ao as watchVoiceSummary};
