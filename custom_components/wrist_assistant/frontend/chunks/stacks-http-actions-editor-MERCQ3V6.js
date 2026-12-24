import{$ as fn,A as Kt,B as Wt,C as Jt,D as Ft,E as Yt,F as Pe,G as Gt,H as Xt,I as Qt,J as Zt,K as en,L as tn,M as Re,N as nn,O as an,P as on,Q as Oe,R as sn,S as Le,T as oe,U as rn,V as dn,W as ln,X as pn,Y as cn,Z as hn,_ as un,a as It,aa as mn,b as zt,ba as bn,ca as j,d as He,da as se,e as te,ea as gn,f as Te,fa as vn,g as Ae,ga as wn,h as Se,ha as xn,i as qt,ia as yn,ja as kn,k as ne,ka as $n,l as D,la as Hn,m as ae,ma as De,n as I,na as re,o as Ut,oa as de,p as z,pa as Tn,q,qa as An,r as ie,ra as le,s as _e,sa as Sn,t as U,ta as _n,u as Bt,v as Ee,w as B,x as Vt,y as V,z as jt}from"./stacks-chunk-7NR7ASZR.js";import{a as wt,c as xt}from"./stacks-chunk-AVDVCCGI.js";import{d as pt}from"./stacks-chunk-NL2W3GZJ.js";import{g as Ot,h as Lt,j as Dt,k as Ct,l as Mt,n as Nt}from"./stacks-chunk-R63S5CSM.js";import{a as yt,e as kt,f as ke,g as $t}from"./stacks-chunk-CPKA4TEP.js";import{f as Et,g as Pt,i as Rt}from"./stacks-chunk-VTGIQ6CP.js";import"./stacks-chunk-K35O76KS.js";import{Ca as E,Da as Tt,Ea as $e,Ga as At,Ka as St,Ta as _t,h as Ht}from"./stacks-chunk-UVTY4UOV.js";import"./stacks-chunk-IRWMOGX4.js";import"./stacks-chunk-PAVZQZS3.js";import"./stacks-chunk-SDBYPLOF.js";import"./stacks-chunk-IHYYZV43.js";import{Z as En,_a as Ce,ba as Pn,sa as Rn}from"./stacks-chunk-VHEM2REP.js";import{e as mt,f as bt,g as gt}from"./stacks-chunk-M5ERI4JR.js";import"./stacks-chunk-J7OLXVRP.js";import"./stacks-chunk-UAGALHAJ.js";import"./stacks-chunk-USTICMRC.js";import{d as ct,f as ht,g as ut,k as ft}from"./stacks-chunk-FP4PVQZB.js";import{j as vt}from"./stacks-chunk-XEJMJQGE.js";import{b as P,c as T}from"./stacks-chunk-UK2AYF3U.js";import"./stacks-chunk-6QEXT6TI.js";import{Dg as rt,Lh as w,kh as ye,lh as dt,mh as lt}from"./stacks-chunk-XWVBSUJF.js";import"./stacks-chunk-U2GV6UTM.js";import"./stacks-chunk-X35GUN2V.js";import"./stacks-chunk-44TQZCMX.js";import"./stacks-chunk-YED4UDI4.js";import"./stacks-chunk-SCTICVWH.js";import"./stacks-chunk-XDM6SIFH.js";import{Bd as A,Cd as ot,Da as at,Ha as it,Kd as st,Ld as R,O as ee,Y as ve,e as be,l as ge,mc as L,ta as nt,ua as we,va as xe}from"./stacks-chunk-4ZXVI65L.js";import"./stacks-chunk-ZW5EQ4ZX.js";import"./stacks-chunk-2TBAHZZT.js";import{b as Z,f as d,i as c,l as tt}from"./stacks-chunk-LCNNL3CX.js";import{a as x}from"./stacks-chunk-DQGJDYAS.js";var On={list:"action",field:It,keyOf:e=>typeof e.id=="string"&&e.id!==""?e.id:void 0,nameOf:e=>typeof e.name=="string"?e.name.trim():""},Ln={list:"global",field:zt,keyOf:e=>typeof e.key=="string"&&e.key.trim()!==""?e.key.trim():void 0,nameOf:e=>typeof e.key=="string"?`{{${e.key.trim()}}}`:""};function C(e,n){return e!=null&&Object.hasOwn(e,n)?e[n]:void 0}function K(e,n){if(!Array.isArray(e))return;let t=new Set,a=[];for(let i of e){if(!L(i))return;let s=n.keyOf(i);if(s===void 0||t.has(s))return;t.add(s),a.push([s,i])}return a}function $a(e,n,t){let a=K(e,t),i=K(n,t);if(a===void 0||i===void 0)return e;let s=new Set(i.map(([o])=>o));return a.filter(([o])=>s.has(o)).map(([,o])=>o)}function Ha(e,n,t,a){let i=e===null?void 0:e,s=n===null?void 0:n,o=t===null?void 0:t,r=i===void 0?[]:K(i,a),p=s===void 0?void 0:K(s,a),l=o===void 0?void 0:K(o,a);if(r===void 0||p===void 0||l===void 0)return{value:A(s,i)?o:s,clashes:[]};let m=new Map(r),h=new Map(p),f=new Map(l),b=[],$=(u,g)=>{let y=m.get(u);return y===void 0||!A(g,y)},H=(u,g,y)=>$(u,g)?($(u,y)&&!A(g,y)&&b.push({list:a.list,key:u,name:a.nameOf(g)||a.nameOf(y)}),g):y,k=(u,g)=>m.has(u)&&!$(u,g)?void 0:g,N=p.map(([u])=>u).filter(u=>m.has(u)),Ze=r.map(([u])=>u).filter(u=>h.has(u)),ka=N.length!==Ze.length||N.some((u,g)=>u!==Ze[g]),X=[],Q=u=>{u!==void 0&&X.push(u)};if(ka){for(let[u,g]of p){let y=f.get(u);Q(y!==void 0?H(u,g,y):k(u,g))}for(let[u,g]of l)h.has(u)||Q(k(u,g))}else{for(let[u,g]of l){let y=h.get(u);Q(y!==void 0?H(u,y,g):k(u,g))}for(let[u,g]of p)f.has(u)||Q(k(u,g))}let et=u=>Array.isArray(u)&&u.length===X.length&&X.every((g,y)=>g===u[y]);return et(o)?{value:o,clashes:b}:et(s)?{value:s,clashes:b}:{value:X,clashes:b}}function Ta(e,n,t,a){return e==null?$a(C(t,a.field),C(n,a.field),a):C(e,a.field)}function Me(e,n,t,a){return Ha(Ta(e,n,t,a),C(n,a.field),C(t,a.field),a)}function Dn(e,n,t){return[...Me(e,n,t,On).clashes,...Me(e,n,t,Ln).clashes]}function Cn(e,n,t){let a=ot(e,n,t);for(let i of[On,Ln]){let s=Me(e,n,t,i).value,o=C(a,i.field);if(s!==o){if(s===void 0){if(!Object.hasOwn(a,i.field))continue;let{[i.field]:r,...p}=a;a=p;continue}(a===t||a===n)&&(a={...a}),a[i.field]=s}}return a}var Mn=100,Aa=3,pe=class{constructor(n,t){this._undo=[];this._redo=[];this._kept=[];this._base=n,this._revision=t,this._document=n}get base(){return this._base}get revision(){return this._revision}get document(){return this._document}get canUndo(){return this._undo.length>0}get canRedo(){return this._redo.length>0}get kept(){return this._kept}get dirty(){let n=this._dirty;if(n!==void 0&&n.document===this._document&&n.base===this._base)return n.value;let t=this._document!==this._base&&!A(this._document,this._base);return this._dirty={document:this._document,base:this._base,value:t},t}apply(n,t){if(n===this._document||A(n,this._document))return(t===void 0||t!==this._coalesceKey)&&(this._coalesceKey=void 0),!1;if(t!==void 0&&t===this._coalesceKey&&this._undo.length>0){let a=this._undo[this._undo.length-1];return A(n,a)?(this._undo.pop(),this._document=a,this._coalesceKey=void 0):this._document=n,this._redo=[],!0}return this.pushUndo(this._document),this._redo=[],this._document=n,this._coalesceKey=t,!0}endCoalesce(){this._coalesceKey=void 0}undo(){this._coalesceKey=void 0;let n=this._undo.pop();return n===void 0?!1:(this._redo.push(this._document),this._document=n,!0)}redo(){this._coalesceKey=void 0;let n=this._redo.pop();return n===void 0?!1:(this.pushUndo(this._document),this._document=n,!0)}discard(){return this._coalesceKey=void 0,this.apply(this._base)}rebase(n,t){return t<this._revision?(this._kept=[],!1):this.mergeOnto(n,t)}restart(n,t){return this.mergeOnto(n,t)}mergeOnto(n,t){this._coalesceKey=void 0;let a=this._base;this._kept=this._document===a?[]:Dn(a,this._document,n);let i=new Map,s=h=>{let f=i.get(h);if(f!==void 0)return f;let b=h===a?n:Cn(a,h,n);return b!==n&&A(b,n)&&(b=n),i.set(h,b),b},o=this._document,r=[...this._undo,this._document,...this._redo.slice().reverse()].map(s),p=this._undo.length,l=[],m=0;return r.forEach((h,f)=>{let b=l[l.length-1];b!==void 0&&(b===h||A(b,h))?f===p&&(l[l.length-1]=h):l.push(h),f===p&&(m=l.length-1)}),this._undo=l.slice(0,m),this._document=l[m],this._redo=l.slice(m+1).reverse(),this._base=n,this._revision=t,this._document!==o&&!A(this._document,o)}saved(n,t){t<this._revision||(this._coalesceKey=void 0,this._base=n,this._revision=t)}get saving(){return W.has(this)}get saveDone(){return W.get(this)}pushUndo(n){this._undo.push(n),this._undo.length>Mn&&this._undo.splice(0,this._undo.length-Mn)}},W=new WeakMap;function Nn(e,n){if(W.has(e))return Promise.resolve({ok:!1,revision:e.revision,merged:!1,code:"busy",message:"The HTTP actions are being saved already."});let t=_a(e,n).finally(()=>W.delete(e));return W.set(e,t),t}function Sa(e){let n=ne(e);return n.size<=n.limit?[]:[`The library is ${Math.ceil(n.size/1024)} KB, past the ${n.limit/1024} KB Home Assistant keeps.`]}async function _a(e,n){let t=!1,a=new Map,i=()=>a.size===0?{}:{kept:[...a.values()]},s=(o,r,p)=>({ok:!1,revision:e.revision,merged:t,code:o,message:r,...i(),...p===void 0?{}:{problems:p}});for(let o=1;;o++){let r=e.document,p=[...Hn(r),...Sa(r)];if(p.length>0)return s("invalid",p.join(" "),p);let l;try{({revision:l}=await n.save(e.revision,r))}catch(m){let{code:h="unknown",message:f}=R(m);if(h!=="conflict"||o>=Aa)return s(h,f);let b;try{b=await n.fetch()}catch(k){let N=R(k);return s(N.code??"unknown",N.message)}let $=L(b)&&typeof b.revision=="number"?b.revision:0,H=L(b)&&L(b.document)?b.document:Se();$<e.revision?e.restart(H,$):e.rebase(H,$);for(let k of e.kept)a.set(`${k.list}:${k.key}`,k);if(t=!0,!e.dirty)return{ok:!0,revision:e.revision,merged:t,alreadySaved:!0,...i()};continue}return e.saved(r,l),{ok:!0,revision:e.revision,merged:t,...i()}}}var O;function Ne(){return O}function In(e,n){let t=O;if(n<=0||e===void 0)return{...t===void 0?{}:{draft:t},mergedIntoEdits:!1,kept:[]};if(t===void 0||n<t.revision&&!t.dirty){let s=new pe(e,n);return O=s,{draft:s,mergedIntoEdits:!1,kept:[]}}if(n===t.revision)return{draft:t,mergedIntoEdits:!1,kept:[]};let a=t.dirty,i=n<t.revision?t.restart(e,n):t.rebase(e,n);return{draft:t,mergedIntoEdits:a&&i,kept:a?t.kept:[]}}function zn(){return O??=new pe(Se(),0),O}function Ie(){return O?.dirty??!1}function qn(){O=void 0}function Ea(e){return e.list==="global"?e.name.trim()===""?`{{${e.key}}}`:e.name:`"${e.name.trim()===""?"an untitled action":e.name}"`}function ce(e){if(e.length===0)return"";let n=e.map(Ea);return`${n.length===1?n[0]:`${n.slice(0,-1).join(", ")} and ${n[n.length-1]}`} also changed somewhere else. ${n.length===1?"Your version was kept.":"Your versions were kept."}`}function Un(e){if(e.ok){let t=e.kept??[];if(e.alreadySaved===!0){let a=t.length>0?` ${ce(t)}`:"";return{kind:t.length>0?"warn":"ok",text:`Nothing left to save. The same changes were saved somewhere else, as revision ${e.revision}.${a}`}}return t.length>0?{kind:"warn",text:`Saved. ${ce(t)}`}:e.merged?{kind:"ok",text:"Saved. Changes made somewhere else were merged in."}:void 0}let n=(e.message??"").trim();switch(e.code){case"conflict":return{kind:"warn",text:"Not saved. The HTTP actions kept changing somewhere else while saving. Your edits are kept, so try Save again in a moment."};case"invalid":{let t=e.problems??[];return t.length>0?{kind:"err",text:`Not saved. ${t.join(" ")}`}:{kind:"err",text:`Not saved. Home Assistant refused the HTTP actions${n===""?".":`: ${n}`}`}}case"not_for_iphone":return{kind:"err",text:`Not saved. ${st()}`};case"busy":return{kind:"warn",text:"Already saving. Wait a moment for that save to finish."};case"unavailable":return{kind:"warn",text:"Not saved. Home Assistant could not store the HTTP actions just now. Your edits are kept, so try again in a moment."};case"unknown_command":return{kind:"err",text:"Not saved. Update the integration to edit HTTP actions here."};default:return{kind:"err",text:`Not saved${n===""?".":`: ${n}`}`}}}var Pa=/"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null|[{}[\],:]/g;function Bn(e,n=2){let t=e.trim();if(t!==""){try{JSON.parse(t)}catch{return}return Vn(t.match(Pa)??[],n)}}function Vn(e,n){let t=[],a=0,i=()=>t.push({kind:"ws",text:`
${" ".repeat(a*n)}`}),s=[],o=()=>s.map(p=>p.key??String(p.index??0)).join("."),r=(p,l)=>t.push(s.length===0?{kind:p,text:l}:{kind:p,text:l,path:o()});for(let p=0;p<e.length;p+=1){let l=e[p],m=e[p+1];if(l.startsWith("{{"))t.push({kind:"var",text:l});else if(l==="{"||l==="["){let h=l==="{"?"}":"]";m===h?(t.push({kind:"punct",text:l+h}),p+=1):(t.push({kind:"punct",text:l}),s.push(l==="["?{index:0}:{}),a+=1,i())}else if(l==="}"||l==="]")s.pop(),a=Math.max(0,a-1),i(),t.push({kind:"punct",text:l});else if(l===","){let h=s[s.length-1];h?.index!==void 0&&(h.index+=1),t.push({kind:"punct",text:l}),i()}else if(l===":")t.push({kind:"punct",text:": "});else if(l.startsWith('"'))if(m===":"){let h=s[s.length-1];if(h!==void 0)try{h.key=String(JSON.parse(l))}catch{h.key=l.slice(1,-1)}t.push({kind:"key",text:l})}else r("str",l);else r(l==="true"||l==="false"||l==="null"?"lit":"num",l)}return t}var Ra=/\{\{[A-Za-z0-9_]+\}\}/g,jn=/\{\{[A-Za-z0-9_]+\}\}|"(?:[^"\\\n]|\\.)*"?|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|\btrue\b|\bfalse\b|\bnull\b|[{}[\],:]/g;function Kn(e,n=2){let t=e.trim();if(t==="")return;let a=[],i="",s=0;for(let o of t.matchAll(jn)){if(t.slice(s,o.index).trim()!=="")return;a.push(o[0]),i+=o[0].startsWith("{{")?"0":o[0],s=o.index+o[0].length}if(t.slice(s).trim()===""){try{JSON.parse(i)}catch{return}return ze(Vn(a,n))}}function Wn(e,n){let t=[],a=0,i=[...e.matchAll(n?jn:Ra)];return i.forEach((s,o)=>{s.index>a&&t.push({kind:"ws",text:e.slice(a,s.index)});let r=s[0];a=s.index+r.length;let p;if(r.startsWith("{{"))p="var";else if(r.startsWith('"')){let l=i[o+1];p=l!==void 0&&l[0]===":"&&e.slice(a,l.index).trim()===""?"key":"str"}else r==="true"||r==="false"||r==="null"?p="lit":/^[{}[\],:]$/.test(r)?p="punct":p="num";t.push({kind:p,text:r})}),a<e.length&&t.push({kind:"ws",text:e.slice(a)}),t}function ze(e){return e.map(n=>n.text).join("")}function J(e){return e<1024?`${e} ${e===1?"byte":"bytes"}`:e<1024*1024?`${(e/1024).toFixed(1)} KB`:`${(e/(1024*1024)).toFixed(2)} MB`}var Ve="ha:sel",Oa="ha:tab",Qn="ha:rtab",Zn="ha:bmode",ea="ha:bwrap",qe="ha:bcopied",Jn="ha:qwrap",Ue="ha:qcopied",je="ha:show:",ta="ha:auth:",na="ha:test:",M="ha:look",Ke="network",La="#CCD8E6",Da="var(--wa-hue-green)",aa="var(--wa-hue-purple)",Ca=ge("Web requests Home Assistant sends when a watch or an iPhone runs one, from a tile, a menu, a complication or a control. A save reaches every device the next time it checks.","Web requests Home Assistant sends when a watch or a phone runs one, from a tile, a menu, a complication or a control. A save reaches every device the next time it checks."),ia="Fixed values any action can use as {{key}}, such as a server address or a token. Change one here and every action that uses it follows.",Ma="The watch records a voice clip of up to 30 seconds when the action runs and sends it as the body, as audio/mp4. Nothing to type here.",Na="This method sends no body. Pick POST, PUT, PATCH or DELETE to send one.",Ia=`Empty means ${te} seconds. Home Assistant holds it between ${Te} and ${Ae}.`,za="Only for a server you run whose HTTPS certificate is not publicly trusted.",oa="With no URL the watch shows the action as needing setup.",qa="Press Send to try this action. Home Assistant sends it. Nothing is saved.",Ua="For a value you choose on the watch each time, such as a brightness or a message. Type {{name}} in the URL, a header or the body, and the watch asks for it when you tap the action.",Ba="This action asks for nothing. It runs as soon as you tap it.",Va="filled in from Globals, so the watch does not ask",sa=[["none","None"],["json","JSON"],["form","Form"],["text","Text"],["audio","Voice clip"]],ja={none:void 0,json:"application/json",form:"application/x-www-form-urlencoded",text:"text/plain",audio:"audio/mp4"},Ka={none:"Request body",json:'{"key": "value"}',form:"key=value&other=123",text:"Plain text",audio:""},Wa=[["none","None"],["statusCode","Status code"],["bodyText","Body text"],["jsonField","JSON field"],["header","Header"],["regex","Regex"]];function he(e,n,t){return`${e} ${e===1?n:t}`}function Ja(e){if(U(e))return`${q(e)} \xB7 no URL yet`;let n=e.url.trim().replace(/^https?:\/\//i,"");return`${q(e)} \xB7 ${n}`}function ra(e){let n=e.trim().toUpperCase();switch(n){case"GET":return{text:"GET",tone:"get"};case"POST":return{text:"POST",tone:"post"};case"PUT":return{text:"PUT",tone:"put"};case"PATCH":return{text:"PATCH",tone:"patch"};case"DELETE":return{text:"DEL",tone:"del"};default:return{text:n===""?"?":n.slice(0,5),tone:"other"}}}function Fa(e){let n=ra(e);return d`<span class="ha-mtag m-${n.tone}" title=${e.trim().toUpperCase()}>${n.text}</span>`}function Fe(e){let n=e.uiState.get(Ve);if(n?.kind==="action"&&I(e.document,n.id)!==void 0||n?.kind==="globals")return n;let t=D(e.document)[0];return typeof t?.id=="string"?{kind:"action",id:t.id}:void 0}function F(e,n){n===void 0?e.uiState.delete(Ve):e.uiState.set(Ve,n),e.uiState.delete(M),e.requestUpdate()}var Ya=["headers","auth","body","prompts","reply","settings"];function We(e){return`ha-sec:${e}`}var ue="ha:reveal";function Ga(e,n){e.uiState.set(Oa,n),e.uiState.set(We(n),!0),e.uiState.set(ue,We(n)),e.requestUpdate()}var Xa=["body","headers","paths"];function Qa(e){let n=e.uiState.get(Qn);return Xa.includes(n)?n:"body"}function Za(e,n){e.uiState.set(Qn,n),e.requestUpdate()}function da(e){return e.uiState.get(Zn)==="raw"?"raw":"pretty"}function ei(e){return e.uiState.get(ea)!==!1}function ti(e,n){let t=n.body??n.snippet,a=Bn(t),i=a!==void 0&&da(e)==="pretty";return{raw:t,isJson:a!==void 0,pieces:i?a:void 0,text:i?ze(a):t}}function ni(e,n,t,a,i,s){return d`<div class="ha-tabs ${s}" role="tablist" aria-label=${e}
    @keydown=${o=>{if(o.key!=="ArrowRight"&&o.key!=="ArrowLeft"&&o.key!=="Home"&&o.key!=="End")return;let r=t.findIndex(m=>m.id===a),p=o.key==="Home"?0:o.key==="End"?t.length-1:(r+(o.key==="ArrowRight"?1:-1)+t.length)%t.length;o.preventDefault(),i(t[p].id),o.currentTarget.querySelectorAll("[role=tab]")[p]?.focus()}}>
    ${t.map(o=>d`<button type="button" role="tab" class="ha-tab ${o.id===a?"on":""}" id=${`${n}-${o.id}`}
      aria-selected=${o.id===a?"true":"false"} aria-controls=${`${n}-panel`} tabindex=${o.id===a?"0":"-1"}
      @click=${()=>i(o.id)}>${o.label}${o.extra??c}</button>`)}
  </div>`}var Fn=e=>e===0?c:d`<span class="ha-tab-n">${e}</span>`;function S(e,n,t,a){return e.edit(i=>pn(t(i),n,()=>e.newId()),a)}function fe(e){let n=e.newId();return e.edit(t=>Jt(t,Kt(n,Wt(t)))),F(e,{kind:"action",id:n}),n}function ai(e){let n=e.newId();return e.edit(t=>wn(t,n,vn(t))),F(e,{kind:"globals"}),n}function ii(e,n){let t;e.edit(a=>{let i=Ft(a,n,()=>e.newId());return t=i.id,i.document}),t!==void 0&&F(e,{kind:"action",id:t})}function me(e){return e.uiState.has(M)?(e.uiState.delete(M),e.requestUpdate(),!0):!1}function la(e,n){return e.uiState.get(je+n)===!0}function oi(e,n){la(e,n)?e.uiState.delete(je+n):e.uiState.set(je+n,!0),e.requestUpdate()}function Ye(e,n,t,a,i,s=""){let o=la(e,i);return d`<span class="ha-secret">
    <input type=${o?"text":"password"} class="mono" .value=${t} placeholder=${s} aria-label=${n}
      autocomplete="off" spellcheck="false" data-secret=${i}
      @input=${r=>a(r.target.value)} />
    <button type="button" class="ha-show" aria-pressed=${o?"true":"false"} aria-label=${`${o?"Hide":"Show"} ${n}`}
      @click=${()=>oi(e,i)}>${o?"Hide":"Show"}</button>
  </span>`}function Be(e,n,t,a,i,s=""){return d`<div class="field ha-secret-field"><span>${n}</span>${Ye(e,n,t,a,i,s)}</div>`}function pa(e,n,t,a={}){return d`<label class="ha-switch"><input type="checkbox" .checked=${n} ?disabled=${a.disabled===!0}
    @change=${i=>t(i.target.checked)} /><span>${e}</span></label>`}function Y(e,n){let t=e.uiState.get(ta+n.id);if(t!==void 0){let a=t.headerId===void 0?void 0:n.headers.find(s=>s.id===t.headerId);if(a===void 0)return{auth:t.auth.kind===t.kind?t.auth:oe(t.kind)};if(t.kind==="apiKey")return{auth:{...oe("apiKey"),headerName:a.name,apiKeyValue:a.value},headerId:a.id};let i=rn(a);return i!==void 0&&i.kind===t.kind?{auth:i,headerId:a.id}:{auth:oe(t.kind),headerId:a.id}}return dn(n.headers)}function si(e,n,t,a){let{headerId:i}=Y(e,n),s=i;S(e,n.id,o=>{let r=ln(o,n.id,i,t);return s=r.headerId,r.document},a),e.uiState.set(ta+n.id,{kind:t.kind,auth:t,...s===void 0?{}:{headerId:s}}),e.requestUpdate()}function ri(e,n){let{auth:t}=Y(e,n),a=(r,p)=>si(e,n,{...t,...r},p),i=r=>`auth:${n.id}:${r}`,s=c;t.kind==="bearer"?s=Be(e,"Token",t.token,r=>a({token:r},i("token")),i("token"),"Paste the token"):t.kind==="basic"?s=d`${E("Username",t.username,r=>a({username:r},i("user")))}
      ${Be(e,"Password",t.password,r=>a({password:r},i("password")),i("password"))}`:t.kind==="apiKey"&&(s=d`${E("Header",t.headerName,r=>a({headerName:r},i("name")),{mono:!0,placeholder:"X-Api-Key"})}
      ${Be(e,"Key",t.apiKeyValue,r=>a({apiKeyValue:r},i("key")),i("key"),"Paste the key")}`);let o=t.kind==="none"?"Add sign-in if the server asks for it. It is written as one header.":t.kind==="basic"?"Sent as an Authorization header, the username and password encoded together.":t.kind==="bearer"?"Sent as Authorization: Bearer and the token.":"Sent as a header with the key as its value.";return d`<p class="ha-line">${o}</p>
    <div class="ha-form">
      ${$e("Type",t.kind,Le,r=>a({kind:r}),{snapBack:!0})}
      ${s}
    </div>`}function di(e,n,t,a){return e.icons.render(n,t,a)??d`<span class="ha-glyph-dot" style=${`background:${a}`}></span>`}function ca(e){return n=>{n.target!==n.currentTarget||n.key!=="Enter"&&n.key!==" "||(n.preventDefault(),e())}}function li(e,n,t,a,i){let s=Bt(n),o=()=>F(e,{kind:"action",id:n.id}),r=U(n);return d`<div class="ha-item ${i?"on":""}" role="listitem" tabindex="0" data-action=${n.id}
    aria-current=${i?"true":"false"} aria-label=${s} title=${`${s} \xB7 ${Ja(n)}`}
    @click=${p=>{p.target instanceof Element&&p.target.closest("button")||o()}}
    @keydown=${ca(o)}>
    ${Fa(q(n))}
    <span class="ha-item-name">${s}</span>
    ${r?d`<span class="ha-need-mark" title=${oa}>needs setup</span>`:c}
    ${_e(n)?d`<span class="ha-mark">voice</span>`:c}
    <span class="ha-item-acts">
      <button type="button" class="icon" ?disabled=${e.busy||t===0} title="Move up" aria-label=${`Move ${s} up`}
        @click=${()=>e.edit(p=>Pe(p,n.id,t-1))}>${w("up")}</button>
      <button type="button" class="icon" ?disabled=${e.busy||t===a-1} title="Move down" aria-label=${`Move ${s} down`}
        @click=${()=>e.edit(p=>Pe(p,n.id,t+1))}>${w("down")}</button>
    </span>
  </div>`}function pi(e){return e===0?"Values every action can use":`${he(e,"value","values")} used by every action`}function ha(e){let n=D(e.document).map(z),t=ae(e.document).length,a=Fe(e),i=a?.kind==="globals",s=()=>F(e,{kind:"globals"});return d`<section class="ha-list-card" aria-label="Actions" style=${`--h:${Da}`}>
    <div class="ha-list-head">
      <span class="ha-sq" aria-hidden="true">${w("globe")}</span>
      <span class="ha-list-t" title=${Ca}><b>Actions</b><small>${n.length} · all devices</small></span>
      <button type="button" class="ha-list-add ha-add" aria-label="Add an action" ?disabled=${e.busy}
        title="A new action" @click=${()=>fe(e)}>${w("plus")}<span>Add</span></button>
    </div>
    ${n.length===0?d`<div class="ha-list-note">No actions yet. Add one to send a request from the watch.</div>`:d`<div class="ha-items" role="list">${n.map((o,r)=>li(e,o,r,n.length,a?.kind==="action"&&a.id===o.id))}</div>`}
    <div class="ha-list-foot">
      <div class="ha-item ha-globals-item ${i?"on":""}" role="button" tabindex="0" aria-pressed=${i?"true":"false"}
        style=${`--h:${aa}`} title=${ia} @click=${s} @keydown=${ca(s)}>
        <span class="ha-sq small" aria-hidden="true">${w("braces")}</span>
        <span class="ha-list-t"><b class="ha-item-name">Globals</b><small class="ha-globals-line">${pi(t)}</small></span>
      </div>
    </div>
  </section>`}function ci(e){let n=e.trim();if(n===""||n.startsWith("{"))return;let t=n.toLowerCase();return t.startsWith("http://")||t.startsWith("https://")?void 0:"Add http:// or https://. Without one the request will not send."}function hi(e,n){let t=n.id;return d`<div class="ha-look-pop" role="dialog" aria-label="Icon and color">
    <fieldset class="ha-set" ?disabled=${e.busy}>
      <div class="ha-stack">${_t({icons:e.icons,symbols:e.symbols},n.icon??Ke,a=>e.edit(i=>Xt(i,t,a===Ke?"":a),`a:${t}:icon`),`ha:icon:${t}`,{clearable:(n.icon??"")!=="",tint:n.iconColor})}</div>
      ${St("Color",n.iconColor,a=>e.edit(i=>Qt(i,t,a),`a:${t}:color`),!0,null)}
    </fieldset>
    <div class="ha-pop-foot"><span class="ha-line">The icon and color the action wears on the watch.</span>
      <button type="button" class="pe-btn ha-sm" @click=${()=>me(e)}>Done</button></div>
  </div>`}function ui(e,n){let t=n.id,a=n.iconColor??La,i=e.uiState.get(M)===t;return d`<div class="ha-titlerow">
    <span class="ha-look">
      <button type="button" class="ha-look-btn" style=${`--c:${a}`} aria-haspopup="dialog" aria-expanded=${i?"true":"false"}
        title="Icon and color" aria-label="Icon and color"
        @click=${()=>{i?e.uiState.delete(M):e.uiState.set(M,t),e.requestUpdate()}}>
        <span class="ha-look-glyph">${di(e,n.icon??Ke,16,a)}</span>
      </button>
      ${i?hi(e,n):c}
    </span>
    <input type="text" class="ha-name" .value=${n.name} placeholder="My action" aria-label="Name" ?disabled=${e.busy}
      @input=${s=>e.edit(o=>Gt(o,t,s.target.value),`a:${t}:name`)} />
    <span class="ha-title-acts">
      <button type="button" class="pe-btn ha-sm" ?disabled=${e.busy} title="A copy with new ids, named Copy"
        @click=${()=>ii(e,t)}>${w("duplicate")}<span>Duplicate</span></button>
      <button type="button" class="pe-btn ha-sm pe-danger" ?disabled=${e.busy}
        title="Remove this action. Tiles and menu items that run it stop working."
        @click=${()=>e.edit(s=>Yt(s,t))}>${w("delete")}<span>Remove</span></button>
    </span>
  </div>`}function fi(e,n){let t=n.id,a=_(e,t),i=U(n),s=q(n),o=ra(s),r=He.includes(s),p=ci(n.url);return d`<div class="ha-reqbar">
      <div class="ha-reqbox">
        <select class="ha-method m-${o.tone}" aria-label="Method" ?disabled=${e.busy} .value=${s}
          @change=${l=>{S(e,t,m=>Zt(m,t,l.target.value)),e.requestUpdate()}}>
          ${r?c:d`<option value=${s} selected>${s}</option>`}
          ${He.map(l=>d`<option value=${l} ?selected=${l===s}>${l}</option>`)}
        </select>
        <input type="text" class="ha-url mono" .value=${n.url} placeholder="https://example.com/api" aria-label="URL"
          spellcheck="false" autocomplete="off" ?disabled=${e.busy}
          @input=${l=>S(e,t,m=>en(m,t,l.target.value),`a:${t}:url`)}
          @keydown=${l=>{l.key!=="Enter"||l.isComposing||(l.preventDefault(),Xn(e,t))}} />
      </div>
      <button type="button" class="pe-btn pe-primary ha-send ${a.running?"busy":""}" ?disabled=${a.running||i}
        aria-busy=${a.running?"true":"false"} title=${i?"Add a URL first":"Send it now (Enter in the URL)"}
        @click=${()=>{Xn(e,t)}}>${a.running?"Sending\u2026":"Send"}</button>
    </div>
    ${p===void 0&&!i?c:d`<div class="ha-barnote">
      ${p===void 0?c:d`<p class="ha-warn">${p}</p>`}
      ${i?d`<p class="ha-warn">${oa}</p>`:c}
    </div>`}`}function mi(e,n,t){let a=n.id,i=t===void 0?void 0:n.headers.find(o=>o.id===t),s=n.headers.filter(o=>o.id!==t);return d`<div class="ha-table ha-htable" role="table" aria-label="Headers">
    <div class="ha-tr ha-th" role="row"><span role="columnheader">Key</span><span role="columnheader">Value</span><span></span></div>
    ${i===void 0?c:d`<div class="ha-tr ha-auth-row" role="row">
      <span class="ha-td ha-ro mono" role="cell">${i.name}</span>
      <span class="ha-td ha-ro" role="cell"><span class="ha-dots" aria-label="Hidden">••••••••</span></span>
      <span class="ha-td ha-end" role="cell"><button type="button" class="ha-from-auth" title="Written by Auth. Edit it there."
        @click=${()=>Ga(e,"auth")}>Auth</button></span>
    </div>`}
    ${s.map(o=>d`<div class="ha-tr" role="row">
      <span class="ha-td" role="cell"><input type="text" class="mono" .value=${o.name} placeholder="Name" aria-label="Header name" spellcheck="false"
        @input=${r=>S(e,a,p=>Oe(p,a,o.id,{name:r.target.value}),`h:${o.id}:name`)} /></span>
      <span class="ha-td" role="cell">${Ye(e,`${o.name.trim()||"Header"} value`,o.value,r=>S(e,a,p=>Oe(p,a,o.id,{value:r}),`h:${o.id}:value`),`header:${o.id}`,"Value")}</span>
      <span class="ha-td ha-end" role="cell"><button type="button" class="icon ha-remove" title="Remove this header" aria-label=${`Remove ${o.name.trim()||"header"}`}
        @click=${()=>S(e,a,r=>sn(r,a,o.id))}>${w("delete")}</button></span>
    </div>`)}
    <div class="ha-tr ha-addrow" role="row"><button type="button" class="ha-add-row" @click=${()=>S(e,a,o=>on(o,a,e.newId()))}>${w("plus")}<span>Add header</span></button></div>
  </div>
  <p class="ha-line">Header values stay hidden until shown.</p>`}function bi(e,n){if(!ie(n))return d`<p class="ha-line keep">${Na}</p>`;let t=n.bodyContentType,a=ja[t];return d`<div class="ha-body-head">
      <label class="ha-inline"><span>Type</span>
        <select .value=${t} @change=${i=>{S(e,n.id,s=>tn(s,n.id,i.target.value)),e.requestUpdate()}}>
          ${sa.map(([i,s])=>d`<option value=${i} ?selected=${i===t}>${s}</option>`)}
        </select></label>
      ${a===void 0?c:d`<span class="ha-line">Sends Content-Type: ${a}, unless a header sets one.</span>`}
    </div>
    ${t==="audio"?d`<p class="ha-line keep ha-audio">${Ma}</p>`:gi(e,n,t)}`}function gi(e,n,t){let a=n.body??"",i=t==="json",s=i?Kn(a):void 0,o=e.uiState.get(Jn)!==!1,r=e.uiState.get(Ue)===!0,p=(h,f)=>{e.uiState.set(h,f),e.requestUpdate()},l=async()=>{try{await navigator.clipboard.writeText(a),p(Ue,!0),setTimeout(()=>p(Ue,!1),1500)}catch{}},m=i&&a.trim()!==""&&s===void 0;return d`<div class="ha-bbar ha-qbar" role="toolbar" aria-label="Body options">
      ${i?d`<button type="button" class="ha-bopt" title=${m?"The body is not JSON":"Indent the JSON"}
        ?disabled=${e.busy||s===void 0||s===a}
        @click=${()=>{s!==void 0&&S(e,n.id,h=>Re(h,n.id,s))}}>Format</button>`:c}
      <button type="button" class="ha-bopt ${o?"on":""}" aria-pressed=${o?"true":"false"} title="Wrap long lines" @click=${()=>p(Jn,!o)}>Wrap</button>
      <button type="button" class="ha-bopt" title="Copy the body" ?disabled=${a===""} @click=${()=>{l()}}>${r?"Copied":"Copy"}</button>
      <span class="ha-bmeta">${m?d`<span class="ha-bad">Not JSON</span> · `:c}${J(new TextEncoder().encode(a).length)}</span>
    </div>
    <div class="ha-code ${o?"":"nowrap"}">
      <pre class="mono" aria-hidden="true">${Wn(a,i).map(h=>h.kind==="ws"||h.kind==="punct"?h.text:d`<span class=${`j-${h.kind}`}>${h.text}</span>`)}${`
`}</pre>
      <textarea class="mono ha-body-text" spellcheck="false" autocapitalize="off" autocomplete="off" wrap=${o?"soft":"off"} aria-label="Body" .value=${a} placeholder=${Ka[t]}
        @scroll=${h=>{let f=h.target,b=f.previousElementSibling;b!==null&&(b.scrollTop=f.scrollTop,b.scrollLeft=f.scrollLeft)}}
        @input=${h=>S(e,n.id,f=>Re(f,n.id,h.target.value),`a:${n.id}:body`)}></textarea>
    </div>`}function Yn(e,n,t,a){let i=(o,r)=>e.edit(p=>cn(p,n.id,t.id,o),r),s=Ee(t);return d`<div class="ha-var ${a?"unused":""}" data-key=${t.key}>
    <div class="ha-var-head"><code>{{${t.key}}}</code>
      ${a?d`<span class="ha-mark">unused, left out when saved</span>
        <button type="button" class="icon ha-remove" title="Remove" aria-label=${`Remove {{${t.key}}}`}
          @click=${()=>e.edit(o=>hn(o,n.id,t.id))}>${w("delete")}</button>`:c}
    </div>
    ${a?c:d`<div class="ha-var-grid">
      ${E("Prompt",t.prompt,o=>i({prompt:o},`v:${t.id}:prompt`),{placeholder:"Message"})}
      ${At("Kind",t.kind,[["text","Text"],["number","Number"]],o=>i({kind:o}))}
      <label class="field ha-quick"><span>Quick values</span>
        <textarea rows=${Math.max(2,Math.min(6,t.presetValues.length+1))} .value=${t.presetValues.join(`
`)} placeholder="One per line"
          @input=${o=>i({presetValues:o.target.value.split(`
`)},`v:${t.id}:presets`)}></textarea></label>
      <div class="ha-only">${pa("Only these",t.presetsOnly,o=>i({presetsOnly:o}),{disabled:s.length===0&&!t.presetsOnly})}
        <span class="ha-line keep">${s.length===0?"Add a quick value to offer only these.":t.presetsOnly?"The watch shows only the quick values, with no typing.":"The watch offers the quick values and lets you type too."}</span></div>
    </div>`}
  </div>`}function vi(e,n){let t=B(e.document),a=Vt(n,t),i=un(n,t),s=a.asked.filter(o=>!n.variables.some(r=>r.key===o));return d`<p class="ha-line" title=${Sn}>${Ua}</p>
    ${a.global.length===0?c:d`<p class="ha-from-globals">${a.global.map(o=>d`<code>{{${o}}}</code>`)} <span>${Va}</span></p>`}
    ${a.asked.length===0&&i.length===0?d`<p class="ha-quiet">${Ba}</p>`:c}
    ${V(n,t).map(o=>Yn(e,n,o,!1))}
    ${s.map(o=>d`<div class="ha-var" data-key=${o}><div class="ha-var-head"><code>{{${o}}}</code><span class="ha-need-mark">not set up</span>
      <span class="ha-line keep">Sent as typed until it is set up.</span>
      <button type="button" class="pe-btn ha-sm" @click=${()=>S(e,n.id,r=>r)}>Ask for it on the watch</button></div></div>`)}
    ${i.map(o=>Yn(e,n,o,!0))}`}function wi(e,n){let t=n.id,a=n.reply,i=a?.source??"none",s=_(e,t),o=a===void 0?void 0:mn[a.source],r=o==="jsonPath"?E("JSON path",a?.jsonPath??"",l=>e.edit(m=>j(m,t,"jsonPath",l),`r:${t}:path`),{mono:!0,placeholder:"result.price"}):o==="headerName"?E("Header",a?.headerName??"",l=>e.edit(m=>j(m,t,"headerName",l),`r:${t}:header`),{mono:!0,placeholder:"X-RateLimit-Remaining"}):o==="pattern"?E("Pattern",a?.pattern??"",l=>e.edit(m=>j(m,t,"pattern",l),`r:${t}:pattern`),{mono:!0,placeholder:"temperature=([0-9.]+)"}):c,p=a===void 0?"Pick what to take from the reply to show on the watch, as a tile's value or in the banner after it runs.":o==="jsonPath"?"Or type the path: keys joined by dots, a number for an item of a list (data.0.temp).":o==="pattern"?"The first group in brackets, else the whole match.":"Shown on the watch, as a tile's value or in the banner after it runs.";return d`${o==="jsonPath"?d`<p class="ha-info">Press Send, then click a value in the response below to use it as the reply value.</p>`:c}
    <p class="ha-line">${p}</p>
    <div class="ha-form">
      ${$e("Read",i,Wa,l=>e.edit(m=>bn(m,t,l==="none"?void 0:l)),{snapBack:!0})}
      ${r}
      ${a===void 0?c:E("Unit",a.unit??"",l=>e.edit(m=>j(m,t,"unit",l),`r:${t}:unit`),{placeholder:"\xB0, $, kWh"})}
    </div>
    ${a===void 0?c:d`<p class="ha-reply-now" role="status">${s.reply===void 0||s.running?d`<span class="ha-muted">Press Send to see the value the watch would show.</span>`:d`On the watch, from the last answer: ${fa(n,s)}`}</p>`}`}function xi(e,n){let t=n.id;return d`<div class="ha-form ha-settings">
      ${Tt("Timeout",n.timeout,a=>e.edit(i=>nn(i,t,a),`a:${t}:timeout`),{optional:!0,min:Te,max:Ae,step:1,unit:"s",placeholder:String(te),def:null})}
      <p class="ha-line ha-under">${Ia}</p>
    </div>
    <div class="ha-setting">
      ${pa("Accept a self-signed certificate",n.allowsUntrustedCertificate,a=>e.edit(i=>an(i,t,a)))}
      <p class="ha-line">${za}</p>
    </div>
    ${n.presentsClientCertificate?d`<p class="ha-cert">This action asks for a client certificate. ${le}</p>`:c}`}function yi(e){return ie(e)?e.bodyContentType==="audio"||(e.body??"").trim()!=="":!1}var ki={headers:{title:"Headers",icon:"list",hue:"var(--wa-hue-blue)"},auth:{title:"Auth",icon:"lock",hue:"var(--wa-hue-orange)"},body:{title:"Body",icon:"note",hue:"var(--wa-hue-yellow)"},prompts:{title:"Ask on watch",short:"Watch",icon:"watch",hue:"var(--wa-hue-pink)"},reply:{title:"Reply value",short:"Reply",icon:"arrow",hue:"var(--wa-hue-green)"},settings:{title:"Settings",icon:"sliders",hue:"var(--wa-hue-grey)"}},$i={statusCode:"status code",bodyText:"body text",jsonField:"JSON field",header:"header",regex:"regex"},Gn=Object.fromEntries(sa);function Hi(e,n,t){switch(t){case"headers":{let a=n.headers.length;return a===0?"None":he(a,"header","headers")}case"auth":{let a=Y(e,n).auth.kind;return Le.find(([i])=>i===a)?.[1]??"None"}case"body":{if(!ie(n))return"No body";let a=n.bodyContentType;if(a==="audio")return Gn.audio;let i=n.body??"";return i.trim()===""?"Empty":`${a==="none"?"Text":Gn[a]} \xB7 ${J(new TextEncoder().encode(i).length)}`}case"prompts":{let a=V(n,B(e.document)).length;return a===0?"Off":he(a,"value","values")}case"reply":{let a=n.reply;return a===void 0?"Off":`On \xB7 ${$i[a.source]??"set"}`}case"settings":return`${n.timeout??te} s${n.allowsUntrustedCertificate?" \xB7 any certificate":""}`}}function Ti(e,n,t){return t==="auth"?Y(e,n).auth.kind!=="none":t==="body"?yi(n):t==="reply"?n.reply!==void 0:!1}function ua(e){let n=Fe(e);if(n?.kind!=="action")return c;let t=I(e.document,n.id);if(t===void 0)return c;let a=z(t),{headerId:i}=Y(e,a),s=r=>{let p=r==="headers"?mi(e,a,i):r==="auth"?ri(e,a):r==="body"?bi(e,a):r==="prompts"?vi(e,a):r==="reply"?wi(e,a):xi(e,a);return d`<div class="ha-sec-b sec-${r}"><fieldset class="ha-set" ?disabled=${e.busy}>${p}</fieldset></div>`},o=Ya.map(r=>{let p=ki[r];return{key:We(r),title:p.title,...p.short===void 0?{}:{short:p.short},icon:p.icon,hue:p.hue,summary:Hi(e,a,r),changed:Ti(e,a,r),body:s(r)}});return mt(e.uiState,o,`ha:${a.id}`,()=>e.requestUpdate(),"ha-folds")}function Ai(e,n){let t=n.reply;if(t===void 0||e.reply===void 0)return{found:!1,stale:!1};if(n.sent===JSON.stringify(e.reply))return t.value===null?{found:!1,stale:!1}:{value:t.value,found:!0,stale:!1};if(e.reply.source!=="jsonField"||t.leaves===void 0)return{found:!1,stale:!0};let a=(e.reply.jsonPath??"").trim(),i=t.leaves.find(o=>o.path===a);return i!==void 0?{value:`${i.value}${e.reply.unit??""}`,found:!0,stale:!1}:{found:!1,stale:a!==""&&t.leaves.some(o=>o.path.startsWith(`${a}.`))||t.leaves_cut===!0||a===""}}function _(e,n){return e.uiState.get(na+n)??{values:{},running:!1,run:0}}function Je(e,n,t){e.uiState.set(na+n,t),e.requestUpdate()}function Si(e,n,t){let a={};for(let i of V(e,n)){let s=t[i.key];a[i.key]=s!==void 0?s:i.presetValues[0]??""}return a}async function Xn(e,n){let t=I(e.document,n);if(t===void 0)return;let a=z(t);if(U(a))return;let i=_(e,n);if(i.running)return;let s=i.run+1,o=Si(a,B(e.document),i.values);Je(e,n,{values:i.values,running:!0,run:s});let r=ae(e.document),p;try{let l=await e.test(t,r,o);p={values:_(e,n).values,running:!1,reply:l,sent:JSON.stringify(a.reply),run:s}}catch(l){p={values:_(e,n).values,running:!1,error:_i(l),run:s}}_(e,n).run===s&&Je(e,n,p)}function _i(e){let n=e,t=typeof n?.code=="string"?n.code:typeof n?.error?.code=="string"?n.error.code:void 0,a=typeof n?.message=="string"?n.message:typeof n?.error?.message=="string"?n.error.message:"";return t==="unknown_command"?"This version of the integration cannot test an action. Update it to test here.":t==="invalid"?`Home Assistant could not build the request${a===""?".":`: ${a}`}`:a===""?"No answer from Home Assistant.":a}function Ei(e,n,t,a){let i=Ee(t),s=a.values[t.key]??i[0]??"",o=l=>Je(e,n.id,{..._(e,n.id),values:{..._(e,n.id).values,[t.key]:l}}),r=t.prompt.trim()===""?t.key:t.prompt.trim();if(t.presetsOnly&&i.length>0)return d`<label class="ha-tv"><span>${r}</span>
      <select .value=${s} @change=${l=>o(l.target.value)}>
        ${i.map(l=>d`<option value=${l} ?selected=${l===s}>${l}</option>`)}
      </select></label>`;let p=`ha-q-${t.id}`;return d`<label class="ha-tv"><span>${r}</span>
    <input type="text" inputmode=${t.kind==="number"?"decimal":c} .value=${s} list=${i.length===0?c:p}
      placeholder=${t.key} @input=${l=>o(l.target.value)} />
    ${i.length===0?c:d`<datalist id=${p}>${i.map(l=>d`<option value=${l}></option>`)}</datalist>`}</label>`}function Pi(e){return e.status===null?"err":e.status>=200&&e.status<300?"ok":"warn"}function fa(e,n){let t=Ai(e,n);return d`<span class="ha-val"><b>Value</b>${t.found?d`<code>${t.value}</code>`:d`<span class="ha-muted">${t.stale?"Send to see it":"Not found"}</span>`}</span>`}function Ri(e,n,t){if(t.body_binary===!0)return d`<p class="ha-quiet">The body is not text (${J(t.body_size??0)}).</p>`;let a=ti(e,t);if(a.raw==="")return d`<p class="ha-quiet">No body.</p>`;let i=a.isJson?da(e):"raw",s=ei(e),o=new Set((t.leaves??[]).map(f=>f.path)),r=n.reply?.source==="jsonField"?(n.reply.jsonPath??"").trim():void 0,p=e.uiState.get(qe)===!0,l=(f,b)=>{e.uiState.set(f,b),e.requestUpdate()},m=async()=>{try{await navigator.clipboard.writeText(a.text),l(qe,!0),setTimeout(()=>l(qe,!1),1500)}catch{}},h=(f,b)=>d`<button type="button" class="ha-bopt ${i===f?"on":""}" aria-pressed=${i===f?"true":"false"}
    ?disabled=${!a.isJson} title=${a.isJson?f==="pretty"?"Indented and colored":"As the server sent it":"The body is not JSON"}
    @click=${()=>l(Zn,f)}>${b}</button>`;return d`<div class="ha-bbar" role="toolbar" aria-label="Body options">
      <span class="ha-bseg">${h("pretty","Pretty")}${h("raw","Raw")}</span>
      <button type="button" class="ha-bopt ${s?"on":""}" aria-pressed=${s?"true":"false"} title="Wrap long lines" @click=${()=>l(ea,!s)}>Wrap</button>
      <button type="button" class="ha-bopt" title="Copy the body as shown" @click=${()=>{m()}}>${p?"Copied":"Copy"}</button>
      <span class="ha-bmeta">${a.isJson?"JSON":"Text"}${t.body_size===void 0?c:d` · ${J(t.body_size)}`}${t.body===void 0?d` · <span title="Update the integration to see the whole body.">first line only</span>`:c}${t.body_cut===!0?" \xB7 cut at the size limit":c}</span>
    </div>
    ${o.size===0||a.pieces===void 0?c:d`<p class="ha-info ha-pickline">Click a value to use it as the reply value.</p>`}
    <pre class="ha-snippet mono ${s?"":"nowrap"}">${a.pieces===void 0?a.text:a.pieces.map(f=>{if(f.kind==="ws"||f.kind==="punct")return f.text;if(f.path===void 0||!o.has(f.path))return d`<span class=${`j-${f.kind}`}>${f.text}</span>`;let b=f.path,$=r===b;return d`<span class=${`j-${f.kind} j-pick ${$?"on":""}`} role="button" tabindex="0" aria-pressed=${$?"true":"false"}
          title=${$?`The reply value: ${b}`:`Use ${b} as the reply value`}
          @click=${()=>{e.busy||e.edit(H=>se(H,n.id,b))}}
          @keydown=${H=>{H.key!=="Enter"&&H.key!==" "||(H.preventDefault(),e.busy||e.edit(k=>se(k,n.id,b)))}}>${f.text}</span>`})}</pre>`}function Oi(e,n,t){let a=Qa(e),i=Object.entries(t.headers??{}),s=[{id:"body",label:"Body"},{id:"headers",label:"Headers",extra:Fn(i.length)},{id:"paths",label:"Paths",extra:Fn(t.paths.length)}],o;return a==="body"?o=Ri(e,n,t):a==="headers"?o=i.length===0?d`<p class="ha-quiet">No headers.</p>`:d`<div class="ha-rlist" role="list" aria-label="Reply headers">
      ${i.map(([r,p])=>{let l=n.reply?.source==="header"&&n.reply.headerName===r;return d`<div class="ha-rrow ${l?"on":""}" role="listitem"><code>${r}</code><span class="mono ha-rval">${p}</span>
          <button type="button" class="ha-use" title=${`Read the ${r} header`} ?disabled=${e.busy}
            @click=${()=>e.edit(m=>gn(m,n.id,r))}>${l?"Reply value":"Use"}</button></div>`})}</div>`:o=t.paths.length===0?d`<p class="ha-quiet">No JSON fields found.</p>`:d`<div class="ha-rlist" role="list" aria-label="JSON fields found">
      ${t.paths.map(r=>{let p=n.reply?.source==="jsonField"&&n.reply.jsonPath===r.path;return d`<button type="button" role="listitem" class="ha-rrow ha-path ${p?"on":""}" title=${`${r.path} is ${r.value}. Read this field.`} ?disabled=${e.busy}
          @click=${()=>e.edit(l=>se(l,n.id,r.path))}><code>${r.path}</code><span class="mono ha-rval">${r.value}</span><span class="ha-use-word">${p?"Reply value":"Use"}</span></button>`})}</div>`,d`${ni("Response","ha-rtab",s,a,r=>Za(e,r),"ha-resp-tabs")}
    <div class="ha-resp-body" role="tabpanel" id="ha-rtab-panel" aria-labelledby=${`ha-rtab-${a}`}>${o}</div>`}function Li(e,n){let t=_(e,n.id),a=V(n,B(e.document)),i=t.running?void 0:t.reply,s=i===void 0?void 0:Pi(i),o=i===void 0;return d`<section class="ha-resp ${o?"calm":"got"}" aria-label="Reply">
    <div class="ha-resp-head" role="status">
      ${o?d`<b class="ha-resp-t">Reply</b>`:d`
        <span class="ha-status ${s}">${i.status===null?"No answer":`HTTP ${i.status}`}</span>
        <span class="ha-ms">${i.elapsed_ms} ms</span>
        ${n.reply===void 0?c:fa(n,t)}`}
    </div>
    ${a.length===0?c:d`<div class="ha-testvals" role="group" aria-label="Test values"><span class="ha-cap2">Test values</span>
      ${a.map(r=>Ei(e,n,r,t))}</div>`}
    ${t.running?d`<p class="ha-quiet ha-pad ha-resp-wait">Sending…</p>`:t.error!==void 0?d`<p class="ha-test-err ha-pad" role="status">${t.error}</p>`:i===void 0?d`<p class="ha-quiet ha-pad ha-resp-wait">${qa}${_e(n)?" A test sends no voice clip.":""}</p>`:d`${i.error?d`<p class="ha-test-err ha-pad">${i.error}</p>`:c}${Oi(e,n,i)}`}
  </section>`}function Di(e,n){return d`<div class="ha-main-in" data-action=${n.id}>
    ${ui(e,n)}
    ${fi(e,n)}
    ${Li(e,n)}
  </div>`}function Ci(e){let n=ae(e.document).map(Ut),t=new Map;for(let a of n)t.set(a.key.trim(),(t.get(a.key.trim())??0)+1);return d`<div class="ha-main-in ha-globals">
    <div class="ha-titlerow">
      <span class="ha-sq" style=${`--h:${aa}`} aria-hidden="true">${w("braces")}</span>
      <h3 class="ha-h">Globals</h3><span class="ha-count">${n.length}</span>
      <span class="ha-title-acts"></span>
    </div>
    <div class="ha-scroll">
      <p class="ha-line ha-glead">${ia}</p>
      <fieldset class="ha-set" ?disabled=${e.busy}>
      <div class="ha-table ha-gtable" role="table" aria-label="Globals">
        <div class="ha-tr ha-th" role="row"><span role="columnheader">Key</span><span role="columnheader">Value</span><span role="columnheader">Used by</span><span></span></div>
        ${n.map(a=>{let i=a.key.trim(),s=$n(e.document,i);return d`<div class="ha-tr" role="row" data-global=${a.id}>
            <span class="ha-td" role="cell"><input type="text" class="mono" .value=${a.key} placeholder="haurl"
              aria-label="Key" spellcheck="false" @input=${o=>e.edit(r=>xn(r,a.id,o.target.value),`g:${a.id}:key`)} /></span>
            <span class="ha-td" role="cell">${Ye(e,`${i===""?"Global":i} value`,a.value,o=>e.edit(r=>yn(r,a.id,o),`g:${a.id}:value`),`global:${a.id}`,"https://ha.local:8123")}</span>
            <span class="ha-td ha-users" role="cell" title=${s.length===0?"No action uses it yet.":`Used by ${s.join(", ")}.`}>${s.length===0?d`<span class="ha-muted">Not used yet</span>`:he(s.length,"action","actions")}</span>
            <span class="ha-td ha-end" role="cell"><button type="button" class="icon ha-remove" aria-label=${`Remove ${i===""?"this global":`{{${i}}}`}`}
              title=${s.length===0?"Remove this global":"Remove this global. The actions that use it send the {{key}} as typed."}
              @click=${()=>e.edit(o=>kn(o,a.id))}>${w("delete")}</button></span>
            ${i===""?d`<p class="ha-warn ha-rowwarn">A global needs a key before it can be saved.</p>`:(t.get(i)??0)>1?d`<p class="ha-warn ha-rowwarn">Another global has this key. Each key must be its own.</p>`:c}
          </div>`})}
        <div class="ha-tr ha-addrow" role="row"><button type="button" class="ha-add-row ha-add-global" @click=${()=>ai(e)}>${w("plus")}<span>Add global</span></button></div>
      </div>
      </fieldset>
      <p class="ha-line">Type {{key}} in a URL, header or body. It is filled in as typed, before the values asked for on the watch. Values stay hidden until shown.</p>
    </div>
  </div>`}function ma(e){let n=Fe(e);return n?.kind==="globals"?Ci(e):n?.kind==="action"?Di(e,z(I(e.document,n.id))):d`<div class="ha-empty-main">
    <b>${re}</b>
    <span>${ge("An HTTP action is a web request a watch or an iPhone asks Home Assistant to send.","An HTTP action is a web request a watch or a phone asks Home Assistant to send.")} Add one to start, or a global for a value several actions share.</span>
    <button type="button" class="pe-btn pe-primary" ?disabled=${e.busy} @click=${()=>fe(e)}>${w("plus")}<span>${de}</span></button>
  </div>`}var ba=Z`
  .mono, input[type].mono, textarea.mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .ha-glyph-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; }
  .ha-muted { color: var(--wa-muted); }
  .ha-line { margin: 0; font-size: 12px; line-height: 1.45; color: var(--wa-muted); }
  .ha-quiet { margin: 0; font-size: 12.5px; color: var(--wa-muted); }
  .ha-warn { margin: 0; font-size: 12px; line-height: 1.45; color: var(--wa-amber); }
  .ha-test-err { margin: 0; font-size: 12.5px; line-height: 1.4; color: var(--wa-need); }
  fieldset.ha-set { margin: 0; padding: 0; border: 0; min-width: 0; display: contents; }

  /* ── the collection: one grouped list, as the gaps board draws it ── */
  .ha-list-card {
    display: flex; flex-direction: column; min-height: 0; max-height: 100%; overflow: hidden;
    border-radius: 18px; border: 1px solid var(--wa-line); background: var(--wa-card);
  }
  .ha-list-head { flex: none; display: flex; align-items: center; gap: 12px; padding: 12px 12px 12px 14px; border-bottom: 1px solid var(--wa-line); }
  .ha-sq {
    flex: none; display: grid; place-items: center; width: 32px; height: 32px; border-radius: 9px;
    background: var(--h); color: #fff; box-shadow: inset 0 1px 0 rgb(255 255 255 / .22), 0 1px 2px rgb(0 0 0 / .18);
  }
  .ha-sq svg.ui-icon { width: 17px; height: 17px; }
  .ha-sq.small { width: 26px; height: 26px; border-radius: 8px; }
  .ha-sq.small svg.ui-icon { width: 15px; height: 15px; }
  .ha-list-t { display: flex; flex-direction: column; gap: 1px; min-width: 0; flex: 1 1 auto; }
  .ha-list-t > b { font-size: 14px; font-weight: 600; color: var(--wa-ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ha-list-t > small { font-size: 12.5px; color: var(--wa-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  button.ha-list-add {
    flex: none; display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 12px 0 10px; border-radius: 999px;
    border: 1px solid var(--wa-line-strong); background: var(--wa-card); color: var(--wa-ink); font: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer;
  }
  button.ha-list-add:hover:not(:disabled) { background: var(--wa-hover); }
  button.ha-list-add:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  button.ha-list-add:disabled { opacity: .5; cursor: default; }
  .ha-list-note { flex: none; padding: 12px 14px; font-size: 12.5px; color: var(--wa-muted); }
  .ha-items { display: flex; flex-direction: column; overflow-y: auto; min-height: 0; flex: 0 1 auto; scrollbar-width: thin; }
  .ha-item {
    position: relative; display: flex; align-items: center; gap: 10px; min-height: 41px; padding: 0 14px;
    cursor: pointer; user-select: none; font-size: 13.5px; color: var(--wa-ink); flex: none; background: var(--wa-card);
    --h: var(--wa-hue-green);
  }
  .ha-items > .ha-item + .ha-item { border-top: 1px solid var(--wa-line); }
  .ha-item:hover { background: color-mix(in srgb, var(--h) 6%, var(--wa-card)); }
  .ha-item.on { background: color-mix(in srgb, var(--h) 13%, var(--wa-card)); }
  .ha-item:focus-visible { outline: none; box-shadow: inset var(--wa-ring); }
  .ha-item-name { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ha-item.on .ha-item-name { font-weight: 600; }
  .ha-mtag {
    flex: none; width: 40px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px; font-weight: 700; letter-spacing: .02em; color: var(--wa-muted);
  }
  .m-get { color: var(--wa-hue-green); }
  .m-post { color: var(--wa-hue-orange); }
  .m-put { color: var(--wa-hue-blue); }
  .m-patch { color: var(--wa-hue-yellow); }
  .m-del { color: var(--wa-hue-red); }
  .m-other { color: var(--wa-muted); }
  .ha-need-mark { flex: none; font-size: 10.5px; font-weight: 600; color: var(--wa-amber); white-space: nowrap; }
  .ha-mark { flex: none; font-size: 10.5px; font-weight: 500; color: var(--wa-muted); white-space: nowrap; }
  /* The move buttons sit over the row's right end, on its own ground, only
     while the row is under the pointer or holds the focus, so at rest the
     name has the whole width. */
  .ha-item-acts {
    position: absolute; right: 6px; top: 50%; transform: translateY(-50%); display: inline-flex; gap: 0;
    padding-left: 6px; border-radius: 6px; background: inherit; opacity: 0; pointer-events: none;
  }
  .ha-item:is(:hover, :focus-within) .ha-item-acts { opacity: 1; pointer-events: auto; }
  .ha-item-acts button.icon { width: 22px; height: 22px; }
  .ha-item-acts button.icon svg.ui-icon { width: 12px; height: 12px; }
  .ha-item-acts button.icon:disabled { opacity: .3; }
  @media (hover: none) { .ha-item-acts { position: static; transform: none; opacity: 1; pointer-events: auto; } }
  .ha-list-foot { flex: none; border-top: 1px solid var(--wa-line); }
  .ha-item.ha-globals-item { gap: 12px; min-height: 56px; padding: 8px 14px; }
  .ha-globals-item .ha-list-t > b { font-size: 13.5px; }
  .ha-count {
    flex: none; min-width: 20px; height: 18px; padding: 0 6px; border-radius: 12px; display: inline-grid; place-items: center;
    font-size: 11px; font-weight: 600; color: var(--wa-muted); background: var(--wa-field); font-variant-numeric: tabular-nums;
  }

  /* ── the main pane ── */
  .ha-main-in { display: flex; flex-direction: column; min-height: 0; min-width: 0; flex: 1 1 auto; container: hamain / inline-size; }
  .ha-resp, .ha-tabs, .ha-scroll { min-width: 0; }
  .ha-titlerow { flex: none; display: flex; align-items: center; gap: 10px; min-height: 44px; padding: 0 0 12px; }
  .ha-title-acts { margin-left: auto; display: inline-flex; gap: 6px; flex: none; }
  .ha-h { margin: 0; font-size: 18px; font-weight: 600; letter-spacing: -.01em; }
  .pe-btn.ha-sm { min-height: 30px; padding: 0 12px; font-size: 12.5px; font-weight: 600; }
  .pe-btn.ha-sm svg.ui-icon { width: 13px; height: 13px; }
  .ha-look { position: relative; flex: none; }
  button.ha-look-btn {
    display: grid; place-items: center; width: 32px; height: 32px; padding: 0; border-radius: 999px; cursor: pointer;
    border: 1px solid var(--wa-line-strong); background: color-mix(in srgb, var(--c, #888) 22%, #000);
  }
  button.ha-look-btn:hover { border-color: color-mix(in srgb, var(--wa-ink) 34%, var(--wa-card)); }
  button.ha-look-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  button.ha-look-btn[aria-expanded="true"] { border-color: var(--wa-accent); }
  .ha-look-glyph { display: grid; place-items: center; width: 18px; height: 18px; }
  .ha-look-glyph svg { width: 16px; height: 16px; display: block; }
  .ha-look-pop {
    position: absolute; top: calc(100% + 6px); left: 0; z-index: 40; width: 360px; max-width: calc(100cqw - 24px);
    max-height: 420px; overflow: auto; padding: 10px 12px; display: flex; flex-direction: column; gap: 4px;
    background: var(--wa-card); border: 1px solid var(--wa-line-strong); border-radius: var(--wa-r-md); box-shadow: var(--wa-shadow-pop);
    --wa-lab: 52px;
  }
  .ha-stack .field { grid-template-columns: minmax(0, 1fr); gap: 4px; padding: 2px 0; }
  .ha-pop-foot { display: flex; align-items: center; gap: 8px; padding-top: 6px; }
  .ha-pop-foot .ha-line { flex: 1; }
  input.ha-name {
    flex: 1 1 auto; min-width: 0; max-width: 520px; height: 36px; padding: 0 8px; margin-left: -4px;
    font-size: 18px; font-weight: 600; letter-spacing: -.01em; border-color: transparent; background: transparent;
  }
  input.ha-name:hover:not(:disabled) { border-color: var(--wa-line-strong); }

  .ha-reqbar { flex: none; display: flex; align-items: stretch; gap: 8px; padding: 0 0 8px; }
  /* The method and the address, each its own box, then Send. */
  .ha-reqbox { flex: 1 1 auto; min-width: 0; display: flex; align-items: stretch; gap: 8px; height: 40px; }
  .ha-reqbox select.ha-method {
    flex: none; width: 96px; height: 100%; border: 1px solid var(--wa-line-strong); border-radius: 10px;
    background-color: var(--wa-card); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12.5px; font-weight: 700;
    padding-left: 12px;
  }
  .ha-reqbox select.ha-method option { color: var(--wa-ink); }
  .ha-reqbox input.ha-url {
    flex: 1 1 auto; min-width: 0; height: 100%; border: 1px solid var(--wa-line-strong); border-radius: 10px;
    background: var(--wa-input); color: var(--wa-ink); font-size: 13px; padding: 0 12px;
  }
  .ha-reqbox :is(select.ha-method, input.ha-url):focus-visible { outline: none; border-color: var(--wa-sel-ring); box-shadow: var(--wa-ring); }
  /* Send: the mint of the panel's "you are here", the screen's one loud button. */
  .pe-btn.ha-send {
    flex: none; min-width: 92px; min-height: 40px; border-radius: 10px; border-color: transparent; font-weight: 600;
    background: color-mix(in srgb, var(--wa-pick-line) 55%, var(--wa-pick-ink)); color: var(--wa-bg);
  }
  .pe-btn.ha-send:hover:not(:disabled) { background: color-mix(in srgb, var(--wa-pick-line) 70%, var(--wa-pick-ink)); filter: none; }
  .pe-btn.ha-send:disabled { opacity: .5; }
  .pe-btn.ha-send.busy { opacity: .75; cursor: progress; }
  .ha-barnote { flex: none; padding: 0 2px 8px; display: flex; flex-direction: column; gap: 2px; }
  @container hamain (max-width: 520px) {
    .ha-reqbar { flex-wrap: wrap; }
    .ha-reqbox { flex-basis: 100%; }
    .pe-btn.ha-send { flex: 1 1 auto; }
    .ha-titlerow { flex-wrap: wrap; }
    .ha-tabs { flex-wrap: wrap; }
    button.ha-tab { padding: 0 8px; }
    .ha-reqbox { flex-wrap: wrap; height: auto; }
    .ha-reqbox select.ha-method, .ha-reqbox input.ha-url { height: 40px; }
    .ha-reqbox input.ha-url { flex-basis: 100%; }
  }
  /* The same on a phone, where the request has no box of its own to
     measure (the columns are one). */
  @container (max-width: 520px) {
    .ha-reqbar { flex-wrap: wrap; }
    .ha-reqbox { flex-basis: 100%; flex-wrap: wrap; height: auto; }
    .ha-reqbox select.ha-method, .ha-reqbox input.ha-url { height: 40px; }
    .ha-reqbox input.ha-url { flex-basis: 100%; }
    .pe-btn.ha-send { flex: 1 1 auto; }
    .ha-titlerow { flex-wrap: wrap; }
  }

  .ha-tabs { flex: none; display: flex; align-items: stretch; gap: 2px; padding: 0 8px; border-bottom: 1px solid var(--wa-line); overflow-x: auto; scrollbar-width: none; }
  button.ha-tab {
    flex: none; display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 10px; margin-bottom: -1px;
    border: 0; border-bottom: 2px solid transparent; background: transparent; color: var(--wa-muted);
    font: inherit; font-size: 12.5px; font-weight: 500; cursor: pointer; white-space: nowrap;
  }
  button.ha-tab:hover { color: var(--wa-ink); }
  button.ha-tab.on { color: var(--wa-ink); border-bottom-color: var(--wa-ink); font-weight: 600; }
  button.ha-tab:focus-visible { outline: none; box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--wa-accent) 60%, transparent); border-radius: 6px 6px 0 0; }
  .ha-tab-n { font-size: 11px; font-weight: 600; color: var(--wa-muted); font-variant-numeric: tabular-nums; }

  /* A section's body on the right: its controls one under another. */
  .ha-sec-b { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
  .ha-folds .ff-b { padding: 12px 14px 16px; }
  /* Hints off: the plain help lines go. A warning, the line that says why
     a section is empty, and a status stay. */
  .ha-side-col[data-help="off"] .ha-sec-b .ha-line:not(.keep) { display: none; }

  /* A form in a tab: titles in a short column, controls at their own width. */
  .ha-form { --wa-lab: 92px; display: flex; flex-direction: column; gap: 4px; max-width: 520px; }
  .ha-form .field select { width: auto; min-width: 200px; max-width: 100%; justify-self: start; }
  .ha-form .field.num > :last-child { width: 110px; justify-self: start; }
  .ha-form .ha-under { margin-left: calc(var(--wa-lab) + 8px); }
  .ha-setting { display: flex; flex-direction: column; gap: 4px; }
  .ha-setting > .ha-line { margin-left: 40px; }
  .ha-cert { padding: 8px 10px; border: 1px solid var(--wa-amber-line); border-radius: 8px; max-width: 620px; }
  label.ha-switch { display: inline-flex; align-items: center; gap: 8px; min-height: 28px; font-size: 13px; cursor: pointer; }
  label.ha-switch:has(input:disabled) { cursor: default; color: var(--wa-muted); }

  /* A secret: a password box with its own Show. */
  .ha-secret { display: flex; align-items: center; gap: 6px; min-width: 0; }
  .ha-secret > input { flex: 1; min-width: 0; }
  input[type=password] {
    font: inherit; font-size: 13px; font-weight: 500; color: var(--wa-ink); min-height: 28px; height: 28px;
    padding: 0 9px; border-radius: 8px; border: 1px solid var(--wa-line-strong); background: var(--wa-input);
  }
  input[type=password]:focus-visible { outline: none; border-color: var(--wa-accent); box-shadow: var(--wa-ring); }
  .ha-secret > input[type=text] { height: 28px; min-height: 28px; padding: 0 9px; font-size: 12px; }
  .ha-secret > input[type=password] { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; }
  button.ha-show {
    flex: none; height: 24px; padding: 0 8px; border-radius: 999px; border: 1px solid var(--wa-line);
    background: transparent; color: var(--wa-muted); font: inherit; font-size: 11.5px; cursor: pointer;
  }
  button.ha-show:hover { color: var(--wa-ink); background: var(--wa-hover); }
  button.ha-show:focus-visible { outline: none; box-shadow: var(--wa-ring); }

  /* A key and value table: hairlines between rows and cells, the boxes flat
     in their cells, as an HTTP client draws one. */
  .ha-table { --cols: minmax(0, 2fr) minmax(0, 3fr) 48px; max-width: 1100px; border: 1px solid var(--wa-line); border-radius: 10px; overflow: hidden; }
  .ha-gtable { --cols: minmax(0, 2fr) minmax(0, 3fr) 110px 48px; }
  .ha-tr { display: grid; grid-template-columns: var(--cols); align-items: stretch; border-top: 1px solid var(--wa-line); }
  .ha-tr:first-child { border-top: 0; }
  .ha-th { background: var(--wa-field); }
  .ha-th > span { padding: 6px 10px; font-size: 12px; font-weight: 600; color: var(--wa-muted); }
  .ha-td { display: flex; align-items: center; min-width: 0; min-height: 34px; border-left: 1px solid var(--wa-line); }
  .ha-td:first-child { border-left: 0; }
  .ha-td > input[type=text], .ha-td .ha-secret > input {
    width: 100%; height: 34px; min-height: 34px; border: 0; border-radius: 0; background: transparent; font-size: 12.5px; padding: 0 10px;
  }
  .ha-td > input[type=text]:focus-visible, .ha-td .ha-secret > input:focus-visible { box-shadow: inset 0 0 0 1px var(--wa-accent); }
  .ha-td .ha-secret { flex: 1; gap: 4px; padding-right: 6px; }
  .ha-td.ha-end { justify-content: center; }
  .ha-td.ha-ro { padding: 0 10px; font-size: 12.5px; color: var(--wa-muted); }
  .ha-dots { letter-spacing: .1em; }
  .ha-td.ha-users { padding: 0 10px; font-size: 12px; white-space: nowrap; }
  .ha-rowwarn { grid-column: 1 / -1; padding: 0 10px 6px; }
  button.ha-from-auth {
    height: 20px; padding: 0 7px; border-radius: 999px; border: 1px solid var(--wa-line-strong); background: transparent;
    font: inherit; font-size: 10.5px; font-weight: 600; color: var(--wa-muted); cursor: pointer;
  }
  button.ha-from-auth:hover { color: var(--wa-ink); }
  button.icon.ha-remove { width: 26px; height: 26px; }
  button.icon.ha-remove:hover:not(:disabled) { color: var(--wa-need); }
  .ha-addrow { display: block; }
  button.ha-add-row {
    display: flex; align-items: center; gap: 6px; width: 100%; height: 34px; padding: 0 10px; border: 0; background: transparent;
    font: inherit; font-size: 12.5px; color: var(--wa-muted); cursor: pointer; text-align: left;
  }
  button.ha-add-row svg.ui-icon { width: 13px; height: 13px; }
  button.ha-add-row:hover:not(:disabled) { color: var(--wa-ink); background: var(--wa-hover); }
  button.ha-add-row:focus-visible { outline: none; box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--wa-accent) 60%, transparent); }
  @container hamain (max-width: 560px) {
    .ha-gtable { --cols: minmax(0, 1fr) minmax(0, 1.4fr) 40px; }
    .ha-gtable .ha-users, .ha-gtable .ha-th > span:nth-child(3) { display: none; }
  }

  .ha-body-head { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; }
  label.ha-inline { display: inline-flex; align-items: center; gap: 8px; font-size: 12px; color: var(--wa-label, var(--wa-muted)); }
  label.ha-inline select { min-width: 130px; }
  .ha-qbar { position: static; margin: 0; padding: 0; background: none; }
  .ha-bad { color: var(--wa-amber); font-weight: 600; }
  .ha-code { position: relative; flex: 1 1 auto; min-height: 140px; border: 1px solid var(--wa-line-strong); border-radius: 10px; background: var(--wa-input); overflow: hidden; }
  .ha-code:focus-within { border-color: color-mix(in srgb, var(--wa-accent) 60%, var(--wa-line-strong)); }
  .ha-code pre, .ha-code textarea.ha-body-text {
    position: absolute; inset: 0; width: 100%; height: 100%; min-height: 0; margin: 0; box-sizing: border-box; border: 0; border-radius: 0; outline: none; box-shadow: none;
    padding: 8px 10px; font-size: 12.5px; line-height: 1.5; letter-spacing: 0; tab-size: 2;
    white-space: pre-wrap; overflow-wrap: anywhere; word-break: normal; scrollbar-width: thin; scrollbar-gutter: stable;
  }
  .ha-code.nowrap pre, .ha-code.nowrap textarea.ha-body-text { white-space: pre; overflow-wrap: normal; }
  .ha-code pre { overflow: hidden; color: var(--wa-ink); pointer-events: none; }
  .ha-code textarea.ha-body-text { overflow: auto; resize: none; background: transparent; color: transparent; caret-color: var(--wa-ink); }
  .ha-code textarea.ha-body-text::placeholder { color: var(--wa-muted); }
  .ha-code .j-key { color: var(--wa-hue-blue); }
  .ha-code .j-str { color: var(--wa-hue-green); }
  .ha-code .j-num { color: var(--wa-hue-orange); }
  .ha-code .j-lit { color: var(--wa-hue-pink); }
  .ha-code .j-var, pre.ha-snippet .j-var { color: var(--wa-val); }

  .ha-from-globals { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 0; font-size: 12px; color: var(--wa-muted); }
  .ha-var { display: flex; flex-direction: column; gap: 6px; padding: 10px 12px; max-width: 760px; border: 1px solid var(--wa-line); border-radius: 10px; }
  .ha-var.unused { opacity: .75; }
  .ha-var-head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-height: 24px; }
  .ha-var-head code { font-size: 12.5px; font-weight: 600; }
  .ha-var-head .ha-remove, .ha-var-head .pe-btn { margin-left: auto; }
  .ha-var-grid { --wa-lab: 88px; display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 4px 20px; align-items: start; }
  .ha-var-grid .seg.wide { max-width: 200px; }
  .ha-var-grid .field.ha-quick textarea { min-height: 50px; resize: vertical; }
  .ha-only { display: flex; flex-direction: column; gap: 2px; padding-top: 1px; }

  /* ── the response ── */
  /* The reply: a calm dashed panel until there is an answer, then a card. */
  .ha-resp {
    flex: 1 1 0; min-height: 220px; display: flex; flex-direction: column; overflow: hidden;
    border-radius: 18px; border: 1px solid var(--wa-line); background: var(--wa-card);
  }
  .ha-resp.calm { border: 1px dashed var(--wa-line-strong); background: transparent; }
  .ha-resp-head { flex: none; display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; min-height: 44px; padding: 10px 18px 4px; }
  .ha-resp-t { font-size: 13.5px; font-weight: 600; color: var(--wa-label, var(--wa-muted)); }
  .ha-resp.calm .ha-resp-wait { margin: auto 0; padding: 18px; font-size: 13px; }
  .ha-cap2 { font-size: 11.5px; font-weight: 600; color: var(--wa-muted); }
  .ha-status {
    display: inline-flex; align-items: center; height: 22px; padding: 0 8px; border-radius: 8px; font-size: 12px; font-weight: 700;
    font-variant-numeric: tabular-nums; border: 1px solid var(--wa-line-strong); color: var(--wa-ink);
  }
  .ha-status.ok { color: var(--wa-green); border-color: color-mix(in srgb, var(--wa-green) 55%, transparent); }
  .ha-status.warn { color: var(--wa-amber); border-color: color-mix(in srgb, var(--wa-amber) 55%, transparent); }
  .ha-status.err { color: var(--wa-need); border-color: color-mix(in srgb, var(--wa-need) 55%, transparent); }
  .ha-ms { font-size: 12px; color: var(--wa-muted); font-variant-numeric: tabular-nums; }
  .ha-val { display: inline-flex; align-items: baseline; gap: 6px; font-size: 12.5px; min-width: 0; }
  .ha-val b { font-weight: 500; color: var(--wa-muted); font-size: 12px; }
  .ha-val code { color: var(--wa-val); overflow-wrap: anywhere; }
  .ha-testvals { flex: none; display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; padding: 4px 18px 8px; }
  label.ha-tv { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--wa-label, var(--wa-muted)); }
  label.ha-tv input, label.ha-tv select { width: 150px; height: 28px; min-height: 28px; font-size: 12.5px; padding-top: 0; padding-bottom: 0; }
  .ha-pad { padding: 4px 18px 12px; }
  .ha-resp-tabs { padding: 0 12px; }
  .ha-resp-body { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 10px 18px 14px; scrollbar-width: thin; }
  pre.ha-snippet { margin: 0; font-size: 12px; line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; color: var(--wa-ink); }
  pre.ha-snippet.nowrap { white-space: pre; overflow-wrap: normal; }
  pre.ha-snippet .j-pick { cursor: pointer; border-radius: 3px; }
  pre.ha-snippet .j-pick:hover { background: var(--wa-hover); box-shadow: 0 0 0 1px var(--wa-line-strong); }
  pre.ha-snippet .j-pick:focus-visible { outline: none; box-shadow: 0 0 0 2px color-mix(in srgb, var(--wa-accent) 60%, transparent); }
  pre.ha-snippet .j-pick.on { box-shadow: 0 0 0 1px var(--wa-green); background: color-mix(in srgb, var(--wa-green) 14%, transparent); }
  .ha-pickline { margin: 0 0 6px; }
  .ha-info { margin: 0; font-size: 12.5px; color: var(--wa-amber); }
  .ha-reply-now { margin: 4px 0 0; font-size: 12.5px; color: var(--wa-muted); display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; }
  pre.ha-snippet .j-key { color: var(--wa-hue-blue); }
  pre.ha-snippet .j-str { color: var(--wa-hue-green); }
  pre.ha-snippet .j-num { color: var(--wa-hue-orange); }
  pre.ha-snippet .j-lit { color: var(--wa-hue-pink); }
  .ha-bbar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 0 0 8px; position: sticky; top: -10px; padding: 4px 0; background: var(--wa-card); z-index: 1; }
  .ha-bseg { display: inline-flex; }
  .ha-bseg button.ha-bopt { border-radius: 0; margin-left: -1px; }
  .ha-bseg button.ha-bopt:first-child { border-radius: 5px 0 0 5px; margin-left: 0; }
  .ha-bseg button.ha-bopt:last-child { border-radius: 0 5px 5px 0; }
  button.ha-bopt { font: inherit; font-size: 11.5px; height: 24px; padding: 0 9px; border-radius: 999px; border: 1px solid var(--wa-line); background: transparent; color: var(--wa-muted); cursor: pointer; }
  button.ha-bopt:hover:not(:disabled) { color: var(--wa-ink); border-color: var(--wa-line-strong); }
  button.ha-bopt.on { color: var(--wa-ink); border-color: var(--wa-line-strong); background: var(--wa-hover); font-weight: 600; position: relative; }
  button.ha-bopt:disabled { opacity: 0.45; cursor: default; }
  button.ha-bopt:focus-visible { outline: none; box-shadow: 0 0 0 2px color-mix(in srgb, var(--wa-accent) 60%, transparent); }
  .ha-bmeta { margin-left: auto; font-size: 11.5px; color: var(--wa-muted); font-variant-numeric: tabular-nums; }
  .ha-rlist { display: flex; flex-direction: column; max-width: 1100px; }
  .ha-rrow {
    display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 3fr) 84px; align-items: center; gap: 12px;
    min-height: 30px; padding: 0 8px; border-radius: 6px; border: 0; background: transparent; color: var(--wa-ink);
    font: inherit; font-size: 12.5px; text-align: left;
  }
  .ha-rrow + .ha-rrow { border-top: 1px solid var(--wa-line); border-radius: 0; }
  button.ha-rrow { cursor: pointer; }
  button.ha-rrow:hover:not(:disabled), div.ha-rrow:hover { background: var(--wa-hover); }
  button.ha-rrow:focus-visible { outline: none; box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--wa-accent) 60%, transparent); }
  .ha-rrow code { font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ha-rval { font-size: 12px; color: var(--wa-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ha-use-word, button.ha-use { font-size: 11.5px; color: var(--wa-muted); justify-self: end; white-space: nowrap; }
  button.ha-use { font: inherit; font-size: 11.5px; height: 22px; padding: 0 8px; border-radius: 999px; border: 1px solid var(--wa-line); background: transparent; cursor: pointer; }
  button.ha-use:hover:not(:disabled) { color: var(--wa-ink); border-color: var(--wa-line-strong); }
  .ha-rrow.on .ha-use-word, .ha-rrow.on button.ha-use { color: var(--wa-green); font-weight: 600; }

  /* ── the globals ── */
  .ha-scroll { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 0 0 14px; display: flex; flex-direction: column; gap: 10px; }
  .ha-glead { max-width: 760px; }

  /* ── nothing picked ── */
  .ha-empty-main {
    margin: auto; display: flex; flex-direction: column; align-items: center; gap: 10px; max-width: 420px; padding: 32px 20px; text-align: center;
    font-size: 13px; color: var(--wa-muted);
  }
  .ha-empty-main b { font-size: 15px; color: var(--wa-ink); }
  .ha-empty-main .pe-btn { margin-top: 4px; }
`;En({dirty:Ie,drop:qn});typeof window<"u"&&window.addEventListener("beforeunload",e=>{Ie()&&(e.preventDefault(),e.returnValue="")});var Mi=15e3,Ni="A save reaches every device the next time it checks.",G={min:200,max:520,middleMin:520},Ge={left:280,right:0},Xe="wrist-assistant-panel.http-actions.columns.v1",Ii=8,ga=760,zi=1120,va=400,wa=14;function qi(e,n){let t=yt(n,G);return e<=0?t:Math.max(G.min,Math.min(t,e-G.middleMin))}function xa(e){return e<1e3?`${e} bytes`:`${Number((e/1e3).toFixed(1))} KB`}function Ui(e){let n=e?Date.parse(e):NaN;return Number.isNaN(n)?"":pt(Math.max(0,(Date.now()-n)/1e3))}function Bi(e){return e instanceof HTMLElement?Pt(e.tagName,e instanceof HTMLInputElement?e.type:void 0,e.isContentEditable):!1}function Vi(){let e=document.activeElement;for(;e?.shadowRoot?.activeElement;)e=e.shadowRoot.activeElement;return e===null||e===document.body||e===document.documentElement}function Qe(e,n){let t=[],a=[];if(e===void 0||e.revision<=0)return{collected:t,waiting:a};for(let i of n)((e.delivered?.[i.owner_watch_id]??0)>=e.revision?t:a).push(it(i,n));return{collected:t,waiting:a}}function ji(e,n){if(e.updated_by==="panel")return"saved here";let t=n.find(a=>a.owner_watch_id===e.updated_by);return t===void 0?"handed over by a phone":`handed over by ${t.paired_iphone_name??t.device_name??"a phone"}`}function Ki(e){return e.some(n=>!n.is_orphan&&(ee(n)==="iphone"&&ve(be(n))||ee(n)==="watch"&&n.has_iphone===!0&&n.holds_old_setup!==!1&&n.owner_iphone_moves!==!0&&n.another_iphone_moves!==!0))}function Wi(e){return e.some(n=>!n.is_orphan&&ee(n)!=="library"&&ve(be(n)))}var v=class extends tt{constructor(){super();this.owners=[];this.narrow=!1;this.iconsTick=0;this.barHost=void 0;this.headBar=new wt(this);this.unsupported=!1;this.loading=!1;this.topMenuOpen=!1;this.hints=Dt();this.columns={...Ge};this.hostWidth=0;this.ownListAsked=!1;this.topHeight=0;this.symbols=new Ht(()=>this.requestUpdate());this.uiState=new Map;this.reloadPending=!1;this.loadSeq=0;this.askedOnce=!1;this.onReconnect=()=>{this.isConnected&&this.load(!0)};this.onKeyDown=t=>{if(t.defaultPrevented)return;let a=t.composedPath();if(!a.includes(this)&&!this.headBar.holds(a)&&!Vi()||this.renderRoot.querySelector("dialog[open]"))return;let i=t.metaKey||t.ctrlKey,s=t.key.toLowerCase();if(i&&!t.altKey&&s==="s"){t.preventDefault(),this.save();return}if(t.key==="Escape"&&this.topMenuOpen){t.preventDefault(),this.topMenuOpen=!1,this.updateComplete.then(()=>this.headBar.query(this.renderRoot,".wa-bar .tb-more")?.focus());return}if(t.key==="Escape"&&me(this.lookHost())){t.preventDefault();return}if(!Bi(a[0])){if(i&&!t.altKey&&s==="z"){t.preventDefault(),t.shiftKey?this.redo():this.undo();return}t.ctrlKey&&!t.metaKey&&!t.altKey&&s==="y"&&(t.preventDefault(),this.redo())}};this.onWindowPointerDown=t=>{let a=t.composedPath(),i=s=>a.some(o=>o instanceof HTMLElement&&o.classList.contains(s));this.topMenuOpen&&!i("pe-top-menu")&&(this.topMenuOpen=!1),i("ha-look")||me(this.lookHost())};this.addEventListener("focusout",()=>this.draft?.endCoalesce())}get allOwners(){return this.owners.length>0?this.owners:this.ownList??[]}get watches(){return at(this.allOwners)}get draft(){if(!(this.record===void 0||this.unsupported))return Ne()}get saving(){return this.draft?.saving??!1}get dirty(){return this.draft?.dirty??!1}connectedCallback(){super.connectedCallback(),this.barHost!==void 0&&this.requestUpdate(),window.addEventListener("keydown",this.onKeyDown),window.addEventListener("pointerdown",this.onWindowPointerDown,!0),this.columns=kt(Xe,Ge,G),this.watchSize(),this.listenForReconnect(),this.askedOnce&&this.load(!0)}disconnectedCallback(){super.disconnectedCallback(),this.headBar.clear(),window.removeEventListener("keydown",this.onKeyDown),window.removeEventListener("pointerdown",this.onWindowPointerDown,!0),this.sizeObserver?.disconnect(),this.observedTop=void 0,this.stopListeningForReconnect(),this.reloadPending=!1,this.stopPolling(),this.loadSeq++}willUpdate(t){this.hass&&(t.has("hass")&&this.listenForReconnect(),this.owners.length===0&&!this.ownListAsked&&(this.ownListAsked=!0,rt(this.hass).then(a=>{this.ownList=a.owners},()=>{this.ownList=[]})),this.askedOnce||(this.askedOnce=!0,this.load())),this.followSave()}updated(){this.headBar.draw(this.barHost,()=>this.renderTopBar(this.draft)),this.observeTop(),bt(this.foldScroller(),this.uiState,()=>this.requestUpdate()),this.revealSection()}foldScroller(){return this.renderRoot.querySelector(this.wide||this.stacked?".ha-side-col":".ha-work")}revealSection(){let t=this.uiState.get(ue);if(typeof t!="string")return;this.uiState.delete(ue);let a=this.renderRoot.querySelector(`.ha-folds .ff[data-fit="${CSS.escape(t)}"]`),i=typeof matchMedia=="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches;a?.scrollIntoView({block:"nearest",behavior:i?"auto":"smooth"})}watchSize(){typeof ResizeObserver>"u"||(this.sizeObserver??=new ResizeObserver(t=>{for(let a of t){if(a.target!==this){this.measureTop(a.target);continue}let i=a.contentRect;Math.abs(i.width-this.hostWidth)>=1&&(this.hostWidth=i.width)}}),this.sizeObserver.observe(this),this.observeTop())}observeTop(){let t=this.sizeObserver;if(t===void 0)return;let a=this.renderRoot?.querySelector(".pe-top")??void 0;a!==this.observedTop&&(this.observedTop!==void 0&&t.unobserve(this.observedTop),this.observedTop=a,a!==void 0&&t.observe(a))}measureTop(t){let a=t.offsetHeight;a!==this.topHeight&&(this.topHeight=a,this.style.setProperty("--pe-top-h",`${a}px`))}listenForReconnect(){let t=this.hass?.connection;t!==this.readyConnection&&(this.stopListeningForReconnect(),!(!this.isConnected||typeof t?.addEventListener!="function")&&(t.addEventListener("ready",this.onReconnect),this.readyConnection=t))}stopListeningForReconnect(){this.readyConnection?.removeEventListener?.("ready",this.onReconnect),this.readyConnection=void 0}followSave(){let t=Ne()?.saveDone;if(t===void 0||t===this.followedSave)return;this.followedSave=t;let a=()=>this.saveEnded();t.then(a,a)}saveEnded(){this.requestUpdate(),this.isConnected&&(this.reloadPending=!1,this.load(!0))}async load(t=!1){let a=this.hass;if(!a)return;if(t&&this.saving){this.reloadPending=!0;return}let i=++this.loadSeq;this.stopPolling(),t||(this.loading=this.record===void 0,this.loadError=void 0);try{let s=await ye(a);if(i!==this.loadSeq)return;if(this.saving){this.reloadPending=!0;return}this.unsupported=!1,this.show(s),this.loadError=void 0}catch(s){if(i!==this.loadSeq)return;_n(s)?(this.unsupported=!0,this.loadError=void 0):(!t||this.record===void 0)&&(this.loadError=R(s).message)}this.loading=!1,this.unsupported||this.pollIfWaiting()}flushPending(){!this.reloadPending||this.saving||(this.reloadPending=!1,this.load(!0))}show(t){this.record=t;let a=t.revision>0?qt(t.document):void 0,i=In(a,t.revision);i.kept.length>0?this.note={kind:"warn",text:ce(i.kept)}:i.mergedIntoEdits&&(this.note={kind:"warn",text:"The HTTP actions changed somewhere else. Your edits are kept."}),this.requestUpdate()}pollIfWaiting(){this.stopPolling(),!(!this.isConnected||Qe(this.record,this.watches).waiting.length===0)&&(this.pollTimer=window.setTimeout(()=>{this.pollTimer=void 0,this.load(!0)},Mi))}stopPolling(){this.pollTimer!==void 0&&window.clearTimeout(this.pollTimer),this.pollTimer=void 0}edit(t,a){let i=this.draft;if(!i||this.saving)return!1;let s=i.apply(t(i.document),a);return this.requestUpdate(),s}memoIcons(){let t=this.icons??Et,a=this.iconMemo;if(a!==void 0&&a.provider===t&&a.tick===this.iconsTick)return a.icons;let i=Rt(t);return this.iconMemo={provider:t,tick:this.iconsTick,icons:i},i}viewHost(){let t=this.draft,a=this.hass;if(t===void 0||a===void 0)return;let i=this;return{hass:a,icons:this.memoIcons(),symbols:this.symbols,uiState:this.uiState,get document(){return t.document},get busy(){return i.saving},edit:(s,o)=>this.draft===t&&this.edit(s,o),endCoalesce:()=>t.endCoalesce(),requestUpdate:()=>this.requestUpdate(),test:(s,o,r)=>lt(a,s,o,r),newId:jt}}undo(){this.draft?.undo()&&this.requestUpdate()}redo(){this.draft?.redo()&&this.requestUpdate()}discard(){this.saving||this.draft?.discard()&&(this.note={kind:"ok",text:"Edits discarded. Undo brings them back."},this.requestUpdate())}startLibrary(){if(this.record===void 0||this.unsupported)return;zn();let t=this.viewHost();t!==void 0&&fe(t),this.requestUpdate()}async save(){let t=this.hass,a=this.draft;if(!t||!a||this.saving||!a.dirty)return;this.note=void 0,a.apply(fn(a.document,a.base));let i=Nn(a,{save:(o,r)=>dt(t,o,r).catch(p=>{throw ya(p)}),fetch:async()=>{let o=await ye(t).catch(r=>{throw ya(r)});return o.document===void 0?{revision:o.revision}:{revision:o.revision,document:o.document}}});this.followedSave=a.saveDone,this.requestUpdate();let s=await i.catch(o=>{let{code:r,message:p}=R(o);return{ok:!1,revision:a.revision,merged:!1,code:r??"unknown",message:p}});this.saveEnded(),this.note=Un(s),this.flushPending()}lookHost(){return{uiState:this.uiState,requestUpdate:()=>this.requestUpdate()}}render(){let t=this.draft;return d`
      <div class="pe-top">
        ${this.barHost===void 0?this.renderTopBar(t):c}
        ${this.note?d`<div class="pe-note ${this.note.kind}" role="status"><span>${this.note.text}</span>
          <button class="pe-link" @click=${()=>{this.note=void 0}}>Dismiss</button></div>`:c}
      </div>
      ${this.renderBody()}
    `}get stacked(){return this.narrow||this.hostWidth>0&&this.hostWidth<=ga}get wide(){return!this.stacked&&this.hostWidth>=zi}toggleHints(){this.hints=!this.hints,Ct(this.hints)}renderBarMeta(t){if(t===void 0)return c;let a=D(t.document).length,i=ne(t.document);return d`<span class="pe-bar-meta ha-bar-meta">${a} ${a===1?"action":"actions"} · <span class=${i.near?"ha-near":""}
      title=${i.near?"Near the size Home Assistant keeps for the library":"The library's size, and the most it can hold"}>${xa(i.size)} of ${xa(i.limit)}</span></span>`}renderTopBar(t){let a=t!==void 0,i=this.barHost!==void 0,s=!i&&this.stacked,o=d`${a?d`${Ot({canUndo:t.canUndo,canRedo:t.canRedo,onUndo:()=>this.undo(),onRedo:()=>this.redo()})}
        ${Lt({dirty:this.dirty,saving:this.saving,reach:Ni,onSave:()=>{this.save()}})}`:c}
      ${this.renderTopMenu(t,s)}
      ${s||!a?c:Mt(this.hints,()=>this.toggleHints())}`,r=i?"in-head":`pe-bar ha-bar ${s?"pe-compact":""}`;return i?d`<div class="wa-bar ${r}" role="toolbar" aria-label="HTTP actions">
        ${this.renderBarMeta(t)}${this.renderWaitTag()}${o}
      </div>`:d`<div class="wa-bar ${r}" role="toolbar" aria-label="HTTP actions">
      <button type="button" class="tb-btn tb-back pe-bar-back" title="Back to Shared"
        @click=${()=>this.goBack()}>${w("left")}<span>Shared</span></button>
      <span class="pe-bar-div" aria-hidden="true"></span>
      <h2 class="ha-bar-name">HTTP actions</h2>
      ${this.renderBarMeta(t)}
      ${this.renderWaitTag()}
      <span class="spacer"></span>
      <div class="pe-bar-right">
        <span class="pe-bar-div" aria-hidden="true"></span>
        ${o}
      </div>
    </div>`}goBack(){Ce(void 0,Rn)}renderTopMenu(t,a){let i=t!==void 0&&this.dirty,s=this.record,o=this.savedText(),r=s===void 0||this.unsupported?void 0:Qe(s,this.watches),p=()=>{this.topMenuOpen=!1};return d`<span class="pe-top-menu">
      <button type="button" class="tb-btn tb-more" aria-haspopup="menu" aria-expanded=${this.topMenuOpen?"true":"false"} aria-label="More" title="More"
        @click=${()=>{this.topMenuOpen=!this.topMenuOpen}}>···</button>
      ${this.topMenuOpen?d`<div class="pop-menu side-pop pe-menu" role="menu" aria-label="More">
        <div class="pe-menu-facts">
          <b>${De()}</b>
          ${o===""||s===void 0?d`<span>Not saved yet. The first save makes the library.</span>`:d`<span title=${`Revision ${s.revision}`}>${o}, ${ji(s,this.allOwners)}.</span>`}
          ${r===void 0||r.waiting.length===0?c:d`<span class="ha-wait-words">Waiting: ${r.waiting.join(", ")}. ${xe}</span>`}
          ${r===void 0||r.collected.length===0?c:d`<span>${we}: ${r.collected.join(", ")}.</span>`}
        </div>
        <button class="row" role="menuitem" title="How each camera's picture is cut in alerts"
          @click=${()=>{p(),Ce(void 0,Pn)}}>Camera framing</button>
        ${t===void 0?c:d`<button class="row" role="menuitem" ?disabled=${!i||this.saving}
          title="Go back to the copy Home Assistant holds. Undo brings the edits back."
          @click=${()=>{p(),this.discard()}}>Discard edits</button>`}
        ${a&&t!==void 0?d`<button class="row" role="menuitemcheckbox" aria-checked=${this.hints?"true":"false"}
          @click=${()=>{p(),this.toggleHints()}}>${this.hints?"Hide hints":"Show hints"}</button>`:c}
      </div>`:c}
    </span>`}savedText(){let t=this.record;if(t===void 0||t.revision<=0)return"";let a=Ui(t.updated_at);return a?`Saved ${a}`:"Saved"}renderWaitTag(){let t=this.record;if(t===void 0||t.revision<=0||this.unsupported)return c;let{collected:a,waiting:i}=Qe(t,this.watches);if(i.length===0)return c;let s=[`Waiting: ${i.join(", ")}. ${xe}`,a.length>0?`${we}: ${a.join(", ")}.`:""].filter(o=>o!=="").join(" ");return d`<span class="ha-wait-tag" role="status" title=${s}>${nt}</span>`}listWidth(){if(this.hostWidth>0&&this.hostWidth<=ga)return this.columns.left;let t=this.wide?va+wa:0;return qi(this.hostWidth-Ii-t,this.columns.left)}renderGutter(){return d`<div class="gutter left" role="separator" aria-orientation="vertical" aria-label="Resize the list"
      title="Drag to resize. Double-click to reset."
      @pointerdown=${t=>{$t(t,{side:"left",base:this.listWidth(),limits:G,onWidth:a=>{this.columns={...this.columns,left:a}},onEnd:()=>ke(Xe,this.columns)})}}
      @dblclick=${()=>{this.columns={...this.columns,left:Ge.left},ke(Xe,this.columns)}}></div>`}renderBody(){if(this.unsupported)return d`<div class="ha-calm"><div class="pe-empty"><b>${An}</b></div></div>`;if(this.loadError!==void 0)return d`<div class="ha-calm"><div class="pe-empty">
        <span>Could not read the HTTP actions: ${this.loadError}</span>
        <button class="pe-btn" @click=${()=>{this.load()}}>Try again</button>
      </div></div>`;let t=this.record;if(this.loading||t===void 0)return d`<div class="ha-calm"><div class="pe-empty">Loading…</div></div>`;let a=this.draft,i=this.viewHost();if(a===void 0||i===void 0)return d`<div class="ha-calm"><div class="pe-empty ha-empty"><b>${re}</b>
        <span>An HTTP action is a web request a watch asks Home Assistant to send. ${De()}</span>
        <span class="ha-start"><button class="pe-btn pe-primary" @click=${()=>this.startLibrary()}>${w("plus")}<span>${de}</span></button></span>
        ${Ki(this.allOwners)?d`<span class="pe-muted">${Tn(Wi(this.allOwners))}</span>`:c}
      </div></div>`;let s=D(a.document).filter(p=>p.presentsClientCertificate===!0).length,o=ua(i),r=this.stacked?"ha-w1":this.wide?"ha-w3":"ha-w2";return d`${s===0?c:d`<p class="ha-cert-line">${s===1?"An action asks":`${s} actions ask`} for a client certificate. ${le}</p>`}
    ${t.revision<=0?d`<p class="ha-first">Not saved yet. The first save makes the library.</p>`:c}
    <div class="layout pe-layout ha-two ${this.stacked?"cols-1":""}" style=${`--wa-left:${this.listWidth()}px`}>
      <div class="column left">
        ${ha(i)}
      </div>
      ${this.renderGutter()}
      <div class="column ha-work ${r} ${o===c?"ha-no-side":""}">
        <div class="ha-main">${ma(i)}</div>
        ${o===c?c:d`<div class="ha-side-col" data-help=${this.hints?"on":"off"}>${o}</div>`}
      </div>
    </div>`}static{this.styles=[vt,ct,ht,ut,ft,Nt,gt,Z`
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
    .pe-muted { color: var(--wa-muted); font-size: 13px; }
    /* The bar: the page editor's, with the screen's name in its place. */
    .ha-bar-name { flex: 0 1 auto; min-width: 0; margin: 0; padding: 0 6px; font-size: 18px; font-weight: 600; letter-spacing: -.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ha-bar-meta { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    .ha-wait-tag {
      flex: none; display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 9px; border-radius: 8px;
      background: var(--wa-amber-bg, color-mix(in srgb, var(--wa-amber) 16%, var(--wa-card)));
      color: var(--wa-amber); font-size: 12px; font-weight: 600; white-space: nowrap;
    }
    .ha-wait-tag::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
    .pe-menu-facts .ha-wait-words { color: var(--wa-amber); }
    .wa-bar .pop-menu { right: 0; left: auto; }
    .wa-bar.in-head .pe-bar-meta { font-size: 12px; color: var(--wa-muted); }
    /* On a phone: the way back without its words, the name alone. */
    .pe-compact .pe-bar-div, .pe-compact .ha-bar-meta, .pe-compact .ha-wait-tag { display: none; }
    .wa-bar.pe-bar.pe-compact { flex-wrap: nowrap; gap: 2px; min-height: 52px; padding: 6px 8px 6px 4px; }
    .pe-compact button.tb-btn.pe-bar-back:has(> svg.ui-icon) { width: 32px; padding: 0; justify-content: center; flex: none; }
    .pe-compact button.tb-btn.pe-bar-back > span { display: none; }
    .pe-compact .ha-bar-name { flex: 1 1 auto; font-size: 16.5px; padding: 0 4px; }
    .pe-compact .pe-bar-right { gap: 0; margin-left: 4px; }
    .pe-compact .pe-bar-undo { gap: 0; }
    .pe-compact button.tb-btn.icon { width: 32px; }
    .pe-compact .pe-saved { padding: 0 6px; }
    .pe-compact .pe-saved > span, .pe-compact .pe-unsaved {
      position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap;
    }
    .wa-bar.pe-bar.pe-compact button.primary.save.pe-save { padding: 0 12px; margin: 0 2px; }
    .pe-bar button.tb-btn.tb-more { width: 32px; padding: 0; display: inline-grid; place-items: center; letter-spacing: .04em; }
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
    /* A screen with nothing to edit yet: one calm card in the middle. */
    .ha-calm { flex: 1 1 auto; min-height: 280px; display: flex; align-items: center; justify-content: center; padding: 24px 0; }
    .pe-empty {
      display: flex; flex-direction: column; align-items: center; text-align: center; gap: 10px; max-width: 520px;
      padding: 28px 24px; border: 1px solid var(--wa-line); border-radius: var(--wa-r-lg, 16px); background: var(--wa-card);
    }
    .pe-empty > b { font-size: 15px; }
    .ha-start { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
    .ha-cert-line {
      flex: none; margin: 0 0 10px; padding: 8px 12px; font-size: 13px;
      border: 1px solid var(--wa-amber-line); border-radius: var(--wa-r-md, 12px);
    }
    .ha-first { flex: none; margin: 0 2px 10px; font-size: 12.5px; color: var(--wa-muted); }
    /* Three columns: the list, the request over its reply, the settings.
       Together exactly as tall as the screen leaves them, each scrolling
       inside. */
    .layout.pe-layout.ha-two {
      grid-template-columns: var(--wa-left, 270px) 8px minmax(0, 1fr);
      flex: 1 1 0; min-height: 460px; overflow: hidden; padding: 0;
    }
    .ha-two > .column { min-width: 0; }
    .ha-two > .column.left { display: flex; flex-direction: column; min-height: 0; overflow: hidden; scrollbar-gutter: auto; padding-right: 6px; }
    .ha-two > .column.ha-work { display: grid; min-height: 0; padding: 0 0 0 6px; scrollbar-gutter: auto; }
    .ha-main { display: flex; flex-direction: column; min-width: 0; min-height: 0; }
    .ha-side-col { min-width: 0; --ff-bg: var(--wa-bg); }
    /* Wide: the settings in their own column on the right. */
    .ha-work.ha-w3 { grid-template-columns: minmax(0, 1fr) ${va}px; column-gap: ${wa}px; overflow: hidden; }
    .ha-work.ha-w3.ha-no-side { grid-template-columns: minmax(0, 1fr); }
    .ha-work.ha-w3 > .ha-main { overflow: hidden; }
    .ha-work.ha-w3 > .ha-side-col { overflow-y: auto; min-height: 0; scrollbar-width: thin; padding-bottom: 12px; }
    /* Between: the settings under the request, the reply last, one scroll. */
    .ha-work.ha-w2 { grid-template-columns: minmax(0, 1fr); align-content: start; row-gap: 12px; overflow-y: auto; }
    .ha-work.ha-w2 > .ha-main { display: contents; }
    .ha-work.ha-w2 > .ha-main > .ha-main-in { display: contents; }
    .ha-work.ha-w2 .ha-titlerow, .ha-work.ha-w2 .ha-reqbar, .ha-work.ha-w2 .ha-barnote { order: 0; }
    .ha-work.ha-w2 > .ha-side-col { order: 1; }
    .ha-work.ha-w2 .ha-resp { order: 2; flex: none; min-height: 220px; max-height: 70vh; }
    .ha-work.ha-w2.ha-no-side > .ha-main, .ha-work.ha-w2.ha-no-side > .ha-main > .ha-main-in { display: flex; }
    .ha-work.ha-w2 .ha-reqbar, .ha-work.ha-w2 .ha-titlerow { padding-bottom: 0; }
    /* Stacked: the list first, then the request, the settings, the reply,
       and the page scrolls as one. */
    .layout.pe-layout.ha-two.cols-1 {
      grid-template-columns: minmax(0, 1fr); flex: none; min-height: auto; overflow: visible; row-gap: 12px;
    }
    .ha-two.cols-1 > .gutter { display: none; }
    .ha-two.cols-1 > .column { overflow: visible; padding: 0; }
    .layout.ha-two.cols-1 > .column.left { order: 1; }
    .layout.ha-two.cols-1 > .column.ha-work { order: 2; }
    .ha-work.ha-w1 { grid-template-columns: minmax(0, 1fr); row-gap: 12px; }
    .ha-work.ha-w1 > .ha-main, .ha-work.ha-w1 > .ha-main > .ha-main-in { display: contents; }
    .ha-work.ha-w1 > .ha-side-col { order: 1; }
    .ha-work.ha-w1 .ha-resp { order: 2; flex: none; }
    .ha-work.ha-w1.ha-no-side > .ha-main, .ha-work.ha-w1.ha-no-side > .ha-main > .ha-main-in { display: flex; }
    .ha-two.cols-1 .ha-list-card { max-height: none; }
    .ha-two.cols-1 .ha-items { overflow: visible; }
    .ha-two.cols-1 .ha-scroll { overflow: visible; }
    .ha-two.cols-1 .ha-resp-body { overflow: visible; }
    .ha-two.cols-1 pre.ha-snippet { max-height: 320px; overflow: auto; }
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
    .ha-near { color: var(--wa-amber); }
    :host([narrow]) { --cf-pad: 12px; }
  `,ba,xt]}};x([P({attribute:!1})],v.prototype,"hass",2),x([P({attribute:!1})],v.prototype,"owners",2),x([P({type:Boolean,reflect:!0})],v.prototype,"narrow",2),x([P({attribute:!1})],v.prototype,"icons",2),x([P({attribute:!1})],v.prototype,"iconsTick",2),x([P({attribute:!1})],v.prototype,"barHost",2),x([T()],v.prototype,"record",2),x([T()],v.prototype,"unsupported",2),x([T()],v.prototype,"loading",2),x([T()],v.prototype,"loadError",2),x([T()],v.prototype,"note",2),x([T()],v.prototype,"ownList",2),x([T()],v.prototype,"topMenuOpen",2),x([T()],v.prototype,"hints",2),x([T()],v.prototype,"columns",2),x([T()],v.prototype,"hostWidth",2);function ya(e){let{code:n,message:t}=R(e);return Object.assign(new Error(t),n===void 0?{}:{code:n})}customElements.get("wa-http-actions-editor")||customElements.define("wa-http-actions-editor",v);export{Xe as HA_COLUMNS_KEY,v as WaHttpActionsEditor,qi as fitHttpListWidth,Wi as homeNeedsUpdate,Ki as homeOwesHttpActions,Qe as httpActionsDelivery,ji as httpActionsSavedBy};
