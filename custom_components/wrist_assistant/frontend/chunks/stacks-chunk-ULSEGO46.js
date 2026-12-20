import{I as ln,J as dn,K as un,_ as pn,oa as mn,sa as hn}from"./stacks-chunk-EC4PYXIF.js";import{a as de,g as ue,h as _e}from"./stacks-chunk-MVJ2TWLK.js";import{A as cn}from"./stacks-chunk-7GJNBNM4.js";import{a as on,b as rn,c as sn,d as an}from"./stacks-chunk-SKKK7EYN.js";import{Ma as Kt,Na as Ve,Oa as Ut,Pa as Jt,Qa as qt,Ra as Yt,Ya as Gt,bb as le,cb as zt,eb as Zt,mb as Xt,pb as Qt}from"./stacks-chunk-FKEUOCQ2.js";import{Vb as en,Wb as tn,Xb as nn,Zb as Ne}from"./stacks-chunk-6YOQUCHR.js";import{o as dt,s as ut}from"./stacks-chunk-G7HZXP2J.js";import{$ as Ht,A as R,C as ie,D as xt,E as Te,F as vt,G as St,J as kt,K as Re,L as $t,M as Mt,N as Tt,O as Rt,P as Pe,Q as Ce,R as Pt,S as Ct,T as Et,U as It,V as Ee,W as Ie,X as At,Y as Ae,Z as Ot,_ as oe,a as U,aa as Oe,ca as Lt,da as Vt,ea as re,f as ke,fa as N,ga as se,h as H,ha as _,i as ee,ia as Nt,j as pt,k as y,l as J,ma as _t,n as mt,o as te,p as ht,q as $e,r as Me,s as gt,t as ft,u as q,v as wt,w as ne,x as yt,y as bt,z as V}from"./stacks-chunk-G46U322V.js";import{d as He}from"./stacks-chunk-CPKA4TEP.js";import{a as Wt,c as Dt}from"./stacks-chunk-ANEK557I.js";import{Ca as jt,Da as Ft,Ea as E,Ga as k,Ha as Y,Ja as S,Ka as ae,Ra as Le,Ta as ce,za as Bt}from"./stacks-chunk-L3MAWGAT.js";import{Va as gn}from"./stacks-chunk-F6KKBAVO.js";import{j as ct}from"./stacks-chunk-NT7H7GQF.js";import{Da as Se,i as lt}from"./stacks-chunk-BWVA56JR.js";import{kh as C,wh as rt}from"./stacks-chunk-3L7W6FJA.js";import{Aa as ve,ba as st,p as v,za as at}from"./stacks-chunk-GFPXFCFC.js";import{b as Q,f as c,g as T,i as h}from"./stacks-chunk-LCNNL3CX.js";var Be="In the page switcher",bi="Switcher label (optional)",xi="Defaults to the page name",vi=["switcherIcon","switcherColor","switcherText","switcherDisplayMode","hideFromSwitcher"],je="switcher-settings",fn=`${je}:resetDot`;function wn(e){return zt(e,vi,t=>{let n=le(t);return[n.switcherIcon,n.switcherColor,n.switcherText,n.switcherDisplayMode??"text",n.hideFromSwitcher]})}function yn(e){let t=le(e);return t.hideFromSwitcher?"Hidden":t.switcherText??(t.switcherDisplayMode==="icon"?"Icon":"Shown")}function Fe(e,t){return`${je}:typed:${e.pageId.toUpperCase()}:${t}`}function We(e,t){let n=e.uiState.get(Fe(e,t));return typeof n=="string"?n:void 0}function Si(){if(typeof document>"u")return null;let e=document.activeElement;for(;e?.shadowRoot?.activeElement;)e=e.shadowRoot.activeElement;return e}function ki(e){let t=Si(),n=typeof HTMLElement<"u"&&t instanceof HTMLElement?t.closest("[data-sw-field]")?.dataset.swField:void 0;for(let i of[...e.uiState.keys()])i.startsWith(`${je}:typed:`)&&(n===void 0||i!==Fe(e,n))&&e.uiState.delete(i)}function W(e,t,n=!1){let i=e.uiState.delete(fn);e.busy||e.edit(t,n&&!i?{typing:!0}:void 0)}function De(e,t,n){let i=Fe(e,t),o=r=>typeof HTMLInputElement<"u"&&r instanceof HTMLInputElement&&r.type==="text"&&!r.closest(".alpha");return c`<div class="ts-typing" data-sw-field=${t}
    @input=${{capture:!0,handleEvent:r=>{o(r.target)&&e.uiState.set(i,r.target.value)}}}
    @click=${{capture:!0,handleEvent:r=>{!(r.target instanceof Element)||r.target.closest(".reset-dot")===null||(e.endCoalesce(),e.uiState.set(fn,!0))}}}
    @change=${r=>{let l=r.target;typeof HTMLInputElement>"u"||!(l instanceof HTMLInputElement)||(l.type==="color"&&e.endCoalesce(),l.type==="checkbox"&&(e.uiState.delete(i),e.endCoalesce(),e.requestUpdate()))}}
    @focusout=${r=>{!o(r.target)||r.relatedTarget instanceof Node&&r.currentTarget.contains(r.relatedTarget)||(e.uiState.delete(i),e.endCoalesce(),e.requestUpdate())}}>${n}</div>`}function bn(e){ki(e);let t=e.page,n=le(t),i=n.switcherDisplayMode??"text",o=Kt.map(p=>[p,p==="icon"?"Icon":"Name"]),s=typeof t.name=="string"?t.name:"",a=p=>W(e,m=>Ve(m,e.pageId,p)),r=(p,m=!1)=>W(e,f=>Ut(f,e.pageId,p),m),l=Dt(e),u=Gt(t),d=n.hideFromSwitcher,g=i==="icon";return c`
    ${S("Hidden",n.hideFromSwitcher,p=>W(e,m=>Yt(m,e.pageId,p)),!1)}
    ${n.hideFromSwitcher?c`<div class="hint ts-under">The page stays on the ${l}. Only the switcher leaves it out.</div>`:h}
    ${d?h:k("Show as",o.some(([p])=>p===i)?i:"text",o,p=>W(e,m=>qt(m,e.pageId,p)))}
    ${De(e,"switcherText",jt(bi,We(e,"switcherText")??n.switcherText??"",p=>W(e,m=>Jt(m,e.pageId,p),!0),{placeholder:s}))}
    <div class="hint keep ts-under">${xi}</div>
    ${d?h:c`${g?c`<div class="ts-chips" role="group" aria-label="Switcher icon">
      <button type="button" class="pe-chip ${n.switcherIcon===void 0?"on":""}" aria-pressed=${n.switcherIcon===void 0?"true":"false"}
        title=${`The ${l} picks one from the page's first tile`} @click=${()=>W(e,p=>Ve(p,e.pageId,""))}>Automatic icon</button>
    </div>
    ${De(e,"switcherIcon",ce({icons:e.icons,symbols:e.symbols,device:Wt(e),platform:e.platform},We(e,"switcherIcon")??n.switcherIcon??"",a,"sw:switcher-icon",{emptyText:`Picked by the ${l}`,tint:n.switcherColor}))}`:h}
    ${mn({label:"Color",color:n.switcherColor,swatches:ut(u,!1),swatchesLabel:`Color: ${dt(u)} colors`,pickSwatch:p=>r(p),default:{title:`The ${l} picks a color for each page`,on:n.switcherColor===void 0,pick:()=>r(void 0)},custom:{shown:We(e,"switcherColor")??pn(n.switcherColor),pick:p=>{p!==void 0&&r(p,!0)}},wrap:p=>De(e,"switcherColor",p)})}
    <div class="hint ts-under">Left empty, the ${l} picks the ${g?"icon and color":"color"} itself.</div>`}`}function kn(e,t,n,i,o,s,a=""){return c`<div class="mi-look">
    <div class="mi-look-title">${Bt(e,t,n,l=>s(l),l=>i.find(([u])=>u===l)?.[1]??l)}</div>
    <div class="mi-pics ${a}" role="group" aria-label=${e} style=${`--n:${i.length}`}>
      ${i.map(([l,u])=>{let d=l===t;return c`<button type="button" class="mi-pic ${d?"on":""}" aria-pressed=${d?"true":"false"} aria-label=${`${e}: ${u}`}
          @click=${()=>{l!==t&&s(l)}}>${o(l)}<span class="mi-pic-name">${u}</span></button>`})}
    </div>
  </div>`}function he(e,t,n,i,o){return c`<div class="mi-switch">${S(e,t,n,i)}<div class="hint mi-switch-hint">${o}</div></div>`}function $i(e){return c`<div class="mi-wrap">${e}</div>`}function ge(e,t){return re(e).find(n=>n.key===t)}function Ke(e,t){return typeof e=="number"&&typeof t=="number"?Math.abs(e-t)<1e-9:typeof e=="string"&&typeof t=="string"?e.toUpperCase()===t.toUpperCase():e===t}function fe(e,t,n){return re(t).some(i=>n.includes(i.key)&&se(e,t,i)&&!Ke(N(e,t,i),i.default))}function pe(e,t,n){let i=ge(t,n);if(i===void 0)return;let o=`style:${t}:${n}`;return{field:i,value:N(e.document,t,i),set:(s,a=!1)=>e.edit(r=>Nt(r,t,n,s),a?o:void 0)}}function Ue(e){return typeof e.value=="number"?e.value:Number(e.field.default)}function we(e,t){return t===void 0?h:Y(e,Ue(t),n=>t.set(n,!0),{min:t.field.min??0,max:t.field.max??1,step:t.field.step??.01,def:Number(t.field.default)})}function xn(e,t,n,i){if(t===void 0)return h;let o=t.value===!0?"on":"off",s=t.field.default===!0?"on":"off";return kn(e,o,s,[["off",n[0]],["on",n[1]]],a=>i(a==="on"),a=>t.set(a==="on"))}var $n=["showIconBubble","backgroundDim","showNeonOutline","showContextLabel","glowIntensity"],Mn=["entranceStyle","beamStyle","beamColor","beamIntensity","showFingerShadow"],vn=[[.4,"Light"],[.65,"Medium"],[1,"Full"]];function Mi(e){return c`<span class="mi-well mi-backdrop ${e?"glass":""}" aria-hidden="true">
    <span class="mi-tiles"><i></i><i></i><i></i><i></i></span><span class="mi-veil"></span>
    <span class="mi-ring"><i></i><i></i><i></i></span>
  </span>`}function Ti(e){return c`<span class="mi-well mi-buttons ${e?"neon":""}" aria-hidden="true"><i></i><i></i><i></i></span>`}function Ri(e){if(e===void 0)return h;let t=Ue(e),n=(e.field.presets??vn.map(([o,s])=>({value:o,label:s}))).map(o=>[String(o.value),vn.find(([s])=>Ke(s,o.value))?.[1]??o.label]),i=n.find(([o])=>Ke(Number(o),t))?.[0]??"";return c`${k("How dark",i,n,o=>e.set(Number(o)),{def:String(e.field.default)})}
    ${we("Exact",e)}`}function Tn(e){let t=i=>pe(e,"quickAction",i),n=t("showContextLabel");return c`
    ${xn("Behind the ring",t("showIconBubble"),["Solid","Glass"],Mi)}
    ${Ri(t("backgroundDim"))}
    ${xn("Buttons",t("showNeonOutline"),["Plain","Neon"],Ti)}
    ${n===void 0?h:he("Names under the buttons",n.value===!0,i=>n.set(i),n.field.default===!0,"Each slot's name shows under its button.")}
    ${we("Glow",t("glowIntensity"))}`}function Rn(e){let t=n=>{let i=ge("quickAction",n);return i===void 0?void 0:N(e,"quickAction",i)};return`${t("showIconBubble")===!0?"Glass":"Solid"}, ${t("showNeonOutline")===!0?"Neon":"Plain"} buttons`}function Pi(){let e=_("BeamStyle");return[...e.filter(([t])=>t==="none"),...e.filter(([t])=>t!=="none")]}function Ci(e){let t=T``;switch(e){case"sectorWedge":t=T`<path class="b soft" d="M9 14 L33 5 A10 10 0 0 1 33 23 Z" />`;break;case"auroraWash":t=T`<path class="b faint" d="M9 14 C17 4 25 4 33 14 C25 24 17 24 9 14 Z" /><path class="b soft" d="M9 14 C18 9 25 9 33 14 C25 19 18 19 9 14 Z" />`;break;case"radiantBloom":t=T`<circle class="b faint" cx="33" cy="14" r="9" /><circle class="b soft" cx="33" cy="14" r="6" /><path class="l" d="M9 14 H27" />`;break;case"ripplePulse":t=T`<circle class="r" cx="33" cy="14" r="6" /><circle class="r faint" cx="33" cy="14" r="9.5" /><path class="l dash" d="M9 14 H26" />`;break;case"wakeWave":t=T`<path class="l" d="M9 14 Q13 8 17 14 T25 14 T33 14" /><path class="l faint" d="M9 17 Q13 11 17 17 T25 17 T33 17" />`;break}return c`<span class="mi-well mi-beam" aria-hidden="true"><svg viewBox="0 0 42 28" width="42" height="28">
    ${t}<circle class="dot" cx="9" cy="14" r="2.6" /><circle class="dot" cx="33" cy="14" r="3.4" />
  </svg></span>`}function Ei(e,t){if(t===void 0||!se(e.document,"quickAction",t.field))return h;let n=typeof t.value=="string"?t.value:String(t.field.default),i=t.field.swatches;return c`<div class="ts-no-alpha">${ae("Beam color",n,o=>{o!==void 0&&t.set(o,!0)},!1,String(t.field.default))}</div>
    ${i===void 0?h:c`<div class="ts-swatch-row"><div class="ts-swatches" role="group" aria-label="Beam color">
      ${i.map(o=>{let s=o.toUpperCase()===n.toUpperCase();return c`<button type="button" class="ts-swatch ${s?"on":""}" aria-pressed=${s?"true":"false"} title=${o} aria-label=${o}
          style=${`--sw:${o}`} @click=${()=>t.set(o)}></button>`})}</div></div>`}`}function Pn(e){let t=a=>pe(e,"quickAction",a),n=t("entranceStyle"),i=t("beamStyle"),o=t("beamIntensity"),s=t("showFingerShadow");return c`
    ${n===void 0?h:$i(k("Opening",String(n.value),_("EntranceStyle"),a=>n.set(a),{def:String(n.field.default)}))}
    ${i===void 0?h:kn("Beam from your finger to the slot",String(i.value),String(i.field.default),Pi(),Ci,a=>i.set(a),"beams")}
    ${Ei(e,t("beamColor"))}
    ${o===void 0||!se(e.document,"quickAction",o.field)?h:we("Beam strength",o)}
    ${s===void 0?h:he("Finger shadow",s.value===!0,a=>s.set(a),s.field.default===!0,"A soft dark spot where your finger rests.")}`}function Cn(e){let t=o=>{let s=ge("quickAction",o);return s===void 0?"":String(N(e,"quickAction",s))},n=(o,s)=>_(o).find(([a])=>a===s)?.[1]??s,i=t("beamStyle");return`Opening ${n("EntranceStyle",t("entranceStyle")).toLowerCase()}, ${i==="none"?"no beam":`${n("BeamStyle",i).toLowerCase()} beam`}`}var En=["glowIntensity","selectedScale"];function D(e){return Math.round(e*1e3)/10}function In(e){let t=pe(e,"pageSwitcher","glowIntensity"),n=pe(e,"pageSwitcher","selectedScale");return c`${we("Glow",t)}
    ${n===void 0?h:Y("Picked page size",D(Ue(n)),i=>n.set(Math.round(i*100)/1e4,!0),{min:D(n.field.min??1),max:D(n.field.max??1.5),step:D(n.field.step??.05),def:D(Number(n.field.default)),unit:"%",format:i=>`${Math.round(i)}%`})}`}function An(e){let t=ge("pageSwitcher","selectedScale"),n=t===void 0?void 0:N(e,"pageSwitcher",t);return typeof n=="number"?`Picked page ${Math.round(D(n))}%`:""}function me(e,t,n,i){return e.render(t,n,i)??c`<span class="mi-glyph-dot" style=${`background:${i}`}></span>`}var On=["light","switch","lock","cover","climate","media_player"],Ii={media_player:"Media player"};function Hn(e,t,n,i,o){let s=n.some(r=>r.domain===t),a=s?[["","Pick another type"],...i]:[...i];return c`<div class="mi-pics mi-types" role="group" aria-label="Types">
      ${n.map(r=>{let l=r.domain===t,u=Ii[r.domain]??r.label;return c`<button type="button" class="mi-pic mi-type ${l?"on":""}" aria-pressed=${l?"true":"false"} data-type=${r.domain}
          @click=${()=>{l||o(r.domain)}}><span class="mi-icon-well" aria-hidden="true">${me(e,r.icon,16,r.color)}</span><span class="mi-pic-name">${u}</span></button>`})}
    </div>
    ${E("More types",s?"":t,a,r=>{r!==""&&r!==t&&o(r)},{snapBack:!0})}`}function Ln(e,t,n,i){return c`<div class="mi-acts">${n.map(o=>c`<div class="mi-act-group" role="group" aria-label=${o.heading}>
    <div class="mi-act-h">${o.heading}</div>
    <div class="mi-act-grid">${o.tiles.map(s=>{let a=s.raw===t,r=!a&&s.why!==void 0;return c`<button type="button" class="mi-act ${a?"on":""}" aria-pressed=${a?"true":"false"} ?disabled=${r} data-action=${s.raw}
        title=${s.why??h} @click=${()=>{a||i(s.raw)}}>
        <span class="mi-icon-well" aria-hidden="true">${me(e,s.icon,14,s.color)}</span>
        <span class="mi-act-t"><span class="mi-act-name">${s.label}</span>
          ${s.why===void 0||a?h:c`<small class="mi-act-why">${s.why}</small>`}</span>
      </button>`})}</div>
  </div>`)}</div>`}var Ai=[["topLeft","topCenter","topRight"],["leftCenter",null,"rightCenter"],["bottomLeft","bottomCenter","bottomRight"]];function Sn(e){return e.here?e.holder===void 0?`${e.label}, here now`:`${e.label}, here now, shared with ${e.holder.name}`:e.holder===void 0?`${e.label}, move here`:`${e.label}, swap with ${e.holder.name}`}function Vn(e,t,n,i){let o=new Map(n.map(a=>[a.position,a])),s=a=>{if(a===null)return c`<span class="mi-where-finger" aria-hidden="true"><i></i></span>`;let r=o.get(a);if(r===void 0)return c`<span class="mi-where-cell" aria-hidden="true"></span>`;let l=r.here?"here":r.holder===void 0?"free":"held",u=r.here?me(e,t.icon,14,t.color):r.holder===void 0?C("plus"):me(e,r.holder.icon,13,r.holder.color);return c`<button type="button" class="mi-where-cell ${l}" data-place=${a} aria-label=${Sn(r)} title=${Sn(r)}
      aria-current=${r.here?"true":"false"} style=${r.here?`--c:${t.color}`:h}
      @click=${()=>{r.here||i(a)}}>${u}</button>`};return c`<div class="mi-where">
    <div class="mi-where-ring" role="group" aria-label="Place on the ring">${Ai.map(a=>a.map(s))}</div>
    <p class="hint mi-where-note">Click a place to move it there. A place that holds another slot swaps with it.</p>
  </div>`}var Go=Q`
  /* The menu inspector's lines read upright, as plain text: the shared card
     sets shown help in italic, so this matches its selector and follows it. */
  .sec[data-help="on"] > .sec-b .me-body .hint:not(.warn):not(.err):not(.keep):not(.value-pop .hint) { font-style: normal; }
  /* The marks drawn on the watch's black (slots, beams, the finger): a grey
     that reads on the screen in both skins, where the case grey sinks into
     the dark one. */
  .me-body { --mi-mark: color-mix(in srgb, var(--wa-art-case) 45%, var(--wa-muted)); }

  /* A titled group of picture buttons. */
  .mi-look { display: flex; flex-direction: column; gap: 6px; min-width: 0; padding: 4px 0; }
  .mi-look-title > span { position: relative; display: inline-block; font-size: 12px; color: var(--wa-muted); }
  .mi-look-title > span.changed { color: var(--wa-ink); }
  .mi-look-title button.reset-dot { top: 50%; margin-top: -2.5px; }
  .mi-pics { display: grid; grid-template-columns: repeat(var(--n, 3), minmax(0, 1fr)); gap: 6px; }
  .mi-pics.beams { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .mi-pic {
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; min-width: 0;
    padding: 7px 6px 6px; border: 1px solid var(--wa-line-strong); border-radius: 9px; background: transparent;
    color: var(--wa-label); font: inherit; font-size: 11.5px; line-height: 1.2; cursor: pointer;
    transition: background-color .12s ease-out, border-color .12s ease-out;
  }
  .mi-pic:hover:not(:disabled):not(.on) { background: color-mix(in srgb, var(--wa-ink) 4%, transparent); color: var(--wa-ink); }
  .mi-pic.on { background: var(--wa-pick-bg); border-color: var(--wa-pick-line); color: var(--wa-ink); }
  .mi-pic:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .mi-pic:disabled { opacity: .45; cursor: default; }
  .mi-pic-name { text-align: center; overflow-wrap: anywhere; }

  /* The drawings, on the watch's black. */
  .mi-well { position: relative; display: block; overflow: hidden; border-radius: 7px; background: var(--wa-art-screen); }
  .mi-backdrop { width: 100%; max-width: 72px; aspect-ratio: 5 / 4; }
  .mi-tiles { position: absolute; inset: 5px; display: grid; grid-template-columns: 1fr 1fr; gap: 3px; }
  .mi-tiles > i { display: block; border-radius: 3px; background: var(--wa-art-clock); }
  .mi-tiles > i:nth-child(2), .mi-tiles > i:nth-child(3) { background: var(--mi-mark); }
  .mi-veil { position: absolute; inset: 0; background: var(--wa-art-screen); opacity: .82; }
  .mi-backdrop.glass .mi-tiles { filter: blur(1.6px); }
  .mi-backdrop.glass .mi-veil { opacity: 1; background: color-mix(in srgb, var(--mi-mark) 20%, transparent); }
  .mi-ring { position: absolute; inset: 0; }
  .mi-ring > i { position: absolute; width: 8px; height: 8px; margin: -4px 0 0 -4px; border-radius: 50%; background: var(--mi-mark); }
  .mi-ring > i:nth-child(1) { left: 50%; top: 24%; }
  .mi-ring > i:nth-child(2) { left: 24%; top: 66%; }
  .mi-ring > i:nth-child(3) { left: 76%; top: 66%; }
  .mi-buttons { width: 100%; max-width: 72px; aspect-ratio: 5 / 4; }
  .mi-buttons > i { position: absolute; width: 13px; height: 13px; margin: -6.5px 0 0 -6.5px; border-radius: 50%; background: var(--wa-art-clock); }
  .mi-buttons > i:nth-child(1) { left: 50%; top: 28%; }
  .mi-buttons > i:nth-child(2) { left: 26%; top: 66%; }
  .mi-buttons > i:nth-child(3) { left: 74%; top: 66%; }
  .mi-buttons.neon > i {
    background: var(--wa-art-dim);
    box-shadow: 0 0 0 1px var(--mi-mark), 0 0 5px 1px color-mix(in srgb, var(--mi-mark) 55%, transparent);
  }
  .mi-beam { display: grid; place-items: center; width: 100%; max-width: 64px; padding: 2px 0; }
  .mi-beam svg { display: block; width: 100%; height: auto; }
  .mi-beam .dot { fill: var(--mi-mark); }
  .mi-beam .b { fill: var(--mi-mark); stroke: none; }
  .mi-beam .soft { opacity: .45; }
  .mi-beam .faint { opacity: .22; }
  .mi-beam .l, .mi-beam .r { fill: none; stroke: var(--mi-mark); stroke-width: 1.4; stroke-linecap: round; }
  .mi-beam .l.faint, .mi-beam .r.faint { opacity: .4; }
  .mi-beam .dash { stroke-dasharray: 2 2.4; }

  /* A switch with its line. */
  .mi-switch { display: flex; flex-direction: column; }
  .mi-switch > .hint.mi-switch-hint { margin: -2px 0 4px; padding-left: calc(var(--wa-lab) + 8px); }

  /* Segmented choices whose words wrap rather than clip. */
  .mi-wrap .seg.wide { height: auto; min-height: 28px; }
  .mi-wrap .seg.wide button { white-space: normal; overflow: visible; text-overflow: clip; line-height: 1.25; padding: 4px; }

  /* An icon on the watch's black, as the slot rows show it. */
  .mi-icon-well {
    flex: none; display: grid; place-items: center; width: 24px; height: 24px; border-radius: 50%;
    background: var(--wa-art-screen); box-shadow: inset 0 0 0 1px var(--wa-art-dim);
  }
  .mi-icon-well svg { display: block; }
  .mi-glyph-dot { display: block; width: 9px; height: 9px; border-radius: 50%; }

  /* The Entity quick menu's type tiles. */
  .mi-pics.mi-types { grid-template-columns: repeat(3, minmax(0, 1fr)); margin: 2px 0 4px; }
  .mi-type { gap: 4px; padding: 6px 4px; }

  /* A slot's actions, two across under their headings. */
  .mi-acts { display: flex; flex-direction: column; gap: 8px; padding: 2px 0 4px; }
  .mi-act-group { display: flex; flex-direction: column; gap: 4px; }
  .mi-act-h { font-size: 12px; color: var(--wa-muted); }
  .mi-act-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
  .mi-act {
    display: flex; align-items: center; gap: 7px; min-width: 0; padding: 5px 7px; text-align: left;
    border: 1px solid var(--wa-line-strong); border-radius: 12px; background: transparent;
    color: var(--wa-ink); font: inherit; font-size: 12px; line-height: 1.25; cursor: pointer;
    transition: background-color .12s ease-out, border-color .12s ease-out;
  }
  .mi-act:hover:not(:disabled):not(.on) { background: color-mix(in srgb, var(--wa-ink) 4%, transparent); }
  .mi-act.on { background: var(--wa-panel); border-color: var(--wa-accent); font-weight: 600; }
  .mi-act:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .mi-act:disabled { cursor: default; color: var(--wa-muted); }
  .mi-act:disabled .mi-icon-well { opacity: .5; }
  .mi-act-t { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 5px; min-width: 0; }
  .mi-act-name { overflow-wrap: anywhere; }
  .mi-act-why { flex-basis: 100%; font-size: 11px; font-weight: 400; color: var(--wa-muted); }
  .mi-desc {
    margin: 4px 0 6px; padding: 7px 9px; border: 1px solid var(--wa-line); border-radius: 10px;
    background: var(--wa-panel); color: var(--wa-label); font-size: 12px; line-height: 1.4;
  }

  /* Where: the ring as a 3 by 3 grid of round places. */
  .mi-where { display: flex; align-items: center; gap: 12px; padding: 4px 0 6px; }
  .mi-where-ring {
    flex: none; display: grid; grid-template-columns: repeat(3, 30px); grid-auto-rows: 30px; gap: 6px; padding: 8px;
    border: 1px solid var(--wa-art-dim); border-radius: 18px; background: var(--wa-art-screen);
  }
  .mi-where-cell {
    display: grid; place-items: center; width: 30px; height: 30px; margin: 0; padding: 0; border-radius: 50%;
    border: 1px solid var(--wa-art-clock); background: var(--wa-art-dim); color: var(--mi-mark); cursor: pointer;
  }
  .mi-where-cell svg { display: block; }
  .mi-where-cell.held > * { opacity: .45; }
  .mi-where-cell.held:hover:not(:disabled) > * { opacity: .9; }
  .mi-where-cell.free { border-style: dashed; background: transparent; }
  .mi-where-cell.free svg.ui-icon { width: 13px; height: 13px; }
  .mi-where-cell.free:hover:not(:disabled) { border-color: var(--mi-mark); }
  .mi-where-cell.here { border: 1px solid var(--c, var(--mi-mark)); background: var(--wa-art-screen); cursor: default; }
  .mi-where-cell:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .mi-where-cell:disabled { cursor: default; }
  .mi-where-finger { display: grid; place-items: center; }
  .mi-where-finger > i { display: block; width: 12px; height: 12px; border-radius: 50%; background: var(--mi-mark); opacity: .7; }
  .hint.mi-where-note { margin: 0; flex: 1 1 auto; min-width: 0; }

  /* A narrow inspector stacks each row, so what sat under a control starts
     at the edge too. */
  @container insp (max-width: 360px) {
    .me-style .ts-swatch-row, .mi-switch > .hint.mi-switch-hint { padding-left: 0; }
  }
`;var I=de.routing;function Je(e){return I.actions.find(t=>t.action===e)}function A(e){return Je(e)?.keys??[]}function $(e){return Object.hasOwn(I.keys,e)?I.keys[e]:void 0}function j(e){return lt(e.voiceConfig)?e.voiceConfig:{}}function Oi(e,t){let n=I.legacy[`${e}.${t}`];return n===void 0?t:/reads as (\w+)/.exec(n)?.[1]??t}function O(e,t){let n=$(t);if(n===void 0)return;let i=Object.hasOwn(e,t)?e[t]:void 0;switch(n.type){case"enum":{let o=I.enums[n.enum??""]??[];return typeof i=="string"&&o.includes(i)?Oi(t,i):n.default}case"bool":return typeof i=="boolean"?i:n.default;case"int":{if(typeof i!="number"||!Number.isFinite(i))return n.default;let[o,s]=n.clamp??[-1/0,1/0];return Math.min(s,Math.max(o,Math.round(i)))}case"entity":return typeof i=="string"?i.trim():n.default;case"array":return Array.isArray(i)?i.filter(o=>typeof o=="string"):n.default}}function _n(e,t){let n=$(t)?.shownWhen;if(n===void 0)return!0;let i=/^(\w+) is (not )?(.+)$/.exec(n.trim());if(i===null)return!0;let o=O(e,i[1]),s=i[3].split(/\s+or\s+/).map(r=>r.trim()),a=typeof o=="string"&&s.includes(o);return i[2]===void 0?a:!a}function ye(e,t){let n=$(t);if(n?.type!=="enum")return[];let i=I.labels[n.enum??""]??{},o=I.offered[t]??I.enums[n.enum??""]??[],s=O(e,t);return(typeof s=="string"&&!o.includes(s)?[s,...o]:o).map(r=>[r,i[r]??r])}function Wn(e){return $(e)?.label??Hi[e]??e}var Hi={assistAutoSendOnPause:"Send When I Pause",broadcastImmediateListen:"Start Listening Immediately"};function qe(e,t,n){let i=$(t);if(i===void 0)return e;let o;switch(i.type){case"enum":if(typeof n!="string"||!ye(e,t).some(([a])=>a===n))return e;o=n;break;case"bool":if(typeof n!="boolean")return e;o=n;break;case"int":{if(typeof n!="number"||!Number.isFinite(n))return e;let[a,r]=i.clamp??[-1/0,1/0];o=Math.min(r,Math.max(a,Math.round(n)));break}case"entity":{if(n!==void 0&&typeof n!="string")return e;let a=(n??"").trim();if(a==="")return _e(e,t);o=a;break}case"array":{if(!Array.isArray(n)||!n.every(r=>typeof r=="string"))return e;let a=[...new Set(n.map(r=>r.trim()).filter(r=>r!==""))];if(a.length===0)return _e(e,t);o=a;break}}return(Object.hasOwn(e,t)?Se(e[t],o):Se(O(e,t),o))?e:ue(e,t,o)}function Dn(e,t,n,i){let o=O(e,t),s=Array.isArray(o)?o:[];return i===s.includes(n)?e:qe(e,t,i?[...s,n]:s.filter(a=>a!==n))}function Li(e,t){switch(e.fallsBackTo){case"defaultAssistAgentId":return t?.agent;case"defaultTTSEngine":return t?.engine;case"defaultSpeakers":return t?.speakers;default:return}}function Vi(e,t){let n=$(t);if(n?.fallsBackTo===void 0)return!1;let i=n.fallsBackWhen;if(i===void 0)return!0;let o=t.startsWith("assist")?"assistReplyOutputMode":t.startsWith("speakMessage")?"speakMessageOutputMode":"broadcastTargetMode",s=O(e,o);return typeof s=="string"&&i.includes(s)}function Ye(e,t,n,i){let o=$(t);if(o===void 0)return"None";if(!Vi(e,t))return o.type==="array"?"None":"Not set";if(n===void 0)return"Default";let s=Li(o,n);return typeof s=="string"&&s.trim()!==""?`Default (${i(s.trim())})`:Array.isArray(s)&&s.length>0?`Default (${s.map(i).join(", ")})`:o.fallsBackTo==="defaultAssistAgentId"?"Default (Home Assistant default)":"Default (Not set)"}function Nn(e){return Array.isArray(e)?e.filter(t=>typeof t=="string"):[]}function B(e,t){let n=t.toUpperCase();return e.some(i=>i.toUpperCase()===n)}function be(e,t,n){let i=Nn(t),o=Nn(n);return e.filter(s=>!B(i,s)&&(o.length===0||B(o,s)))}function Ni(e,t){return{hiddenPhraseIds:e.filter(n=>!B(t,n)),knownPhraseIds:e.slice()}}function Bn(e,t,n,i){if(!B(t,n))return e;let o=be(t,e.hiddenPhraseIds,e.knownPhraseIds);if(B(o,n)===i)return e;let s=i?t.filter(r=>B(o,r)||r.toUpperCase()===n.toUpperCase()):o.filter(r=>r.toUpperCase()!==n.toUpperCase()),a=Ni(t,s);return ue(ue(e,"hiddenPhraseIds",a.hiddenPhraseIds),"knownPhraseIds",a.knownPhraseIds)}function jn(e){if(e!==void 0)return{agent:e.defaultAssistAgentId,engine:e.defaultTTSEngine,speakers:e.defaultSpeakers??[]}}function _i(e,t,n,i,o){return ie(e,t,n,s=>{if(!A(y(s)).includes(i))return s;let a=j(s),r=qe(a,i,o);return r===a?s:ke(s,"voiceConfig",r)})}function Wi(e,t,n,i,o,s){return ie(e,t,n,a=>{if(!A(y(a)).includes(i))return a;let r=j(a),l=Dn(r,i,o,s);return l===r?a:ke(a,"voiceConfig",l)})}function Di(e,t,n,i,o,s){return ie(e,t,n,a=>y(a)==="ttsMenu"?Bn(a,i,o,s):a)}function Fn(e){return Object.keys(j(e)).some(t=>A(y(e)).includes(t))}function Kn(e){let t=y(e);return A(t).length>0||t==="ttsMenu"}function Un(e,t){let n=e.states[t]?.attributes?.friendly_name;return typeof n=="string"&&n.trim()!==""?n:t}function Bi(e,t,n,i){let o=nn(e.hass.states),s=Ne(o,n),a=r=>S(r.missing?`${r.entityId} (not found)`:r.name,n.includes(r.entityId),l=>i(r.entityId,l));return c`<div class="me-sub-h">${t}</div>
    <div class="me-voice-list" role="group" aria-label=${t}>
      ${s.length===0?c`<div class="hint">No media players in Home Assistant.</div>`:s.map(a)}
    </div>`}function ji(e,t,n,i){let o=$(n),s=jn(e.voice?.defaults),a=o?.domain==="conversation"?en(e.hass.states):tn(e.hass.states,Object.keys(e.hass.services?.tts??{}),void 0),r=Ne(a,i===""?[]:[i]);return[["",Ye(t,n,s,u=>r.find(d=>d.entityId===u&&!d.missing)?.name??Un(e.hass,u))],...r.map(u=>[u.entityId,u.missing?`${u.entityId} (not found)`:u.name])]}function Fi(e,t,n,i,o){let s=$(o);if(s===void 0||!_n(i,o))return h;let a=Wn(o),r=O(i,o),l=(u,d)=>e.edit(g=>_i(g,t,n,o,u),d);switch(s.type){case"enum":return E(a,String(r),ye(i,o),u=>l(u),{snapBack:!0,def:String(s.default)});case"bool":return S(a,r===!0,u=>l(u),s.default);case"int":{let u=typeof r=="number"?r:Number(s.default),d=de.volume,[g,p]=s.clamp??[d.min,d.max];return c`${Y(a,u,m=>l(m,`slot:${n}:${o}`),{min:g,max:p,step:d.step,def:Number(s.default),format:m=>`${Math.round(m)}${d.unit}`})}
        <div class="ts-after">${d.presets.map(m=>c`<button type="button" class="pe-chip ${m.value===u?"on":""}"
          aria-pressed=${m.value===u?"true":"false"} @click=${()=>l(m.value)}>${m.label} ${m.value}%</button>`)}</div>`}case"entity":{let u=typeof r=="string"?r:"";return E(a,u,ji(e,i,o,u),d=>l(d===""?void 0:d),{snapBack:!0})}case"array":{let u=Array.isArray(r)?r:[],d=jn(e.voice?.defaults),g=s.whenBlank!==void 0?`None picked: ${s.whenBlank}.`:s.fallsBackTo!==void 0?`None picked: ${Ye(i,o,d,p=>Un(e.hass,p))}.`:"None picked.";return c`${Bi(e,a,u,(p,m)=>e.edit(f=>Wi(f,t,n,o,p,m)))}
        <div class="hint ${u.length===0&&s.fallsBackTo===void 0&&s.whenBlank===void 0?"warn":""}">${u.length===0?g:`${u.length} picked.`}</div>`}}}function Ki(e,t,n){let i=typeof n.id=="string"?n.id:"",o=j(n),s=A(y(n));return c`${e.voice?.defaults===void 0?c`<div class="hint">${hn}.</div>`:h}
    ${s.map(a=>Fi(e,t,i,o,a))}`}function Ui(e,t,n){let i=typeof n.id=="string"?n.id:"",o=e.voice?.phrases;if(o===void 0)return c`<div class="hint">No voice settings saved for this watch yet. Save them once in Voice to pick the phrases this slot shows.</div>`;if(o.length===0)return c`<div class="hint">No phrases yet. Add them in Voice.</div>`;let s=o.map(d=>d.id),a=be(s,n.hiddenPhraseIds,n.knownPhraseIds),r=Array.isArray(n.knownPhraseIds)?n.knownPhraseIds.filter(d=>typeof d=="string"):[],l=r.length>0&&s.some(d=>!r.some(g=>g.toUpperCase()===d.toUpperCase())),u=d=>a.some(g=>g.toUpperCase()===d.toUpperCase());return c`<div class="me-sub-h">${Je("ttsMenu")?.slotLabel??"Phrase List"}</div>
    <div class="me-voice-list" role="group" aria-label="Phrases this slot shows">
      ${o.map(d=>S(d.name,u(d.id),g=>e.edit(p=>Di(p,t,i,s,d.id,g))))}
    </div>
    <div class="hint">${a.length===0?"No phrase shows: the list on the watch is empty.":`${a.length} of ${o.length} show on the watch.`}</div>
    ${l?c`<div class="hint">A phrase added after this slot's list was set stays hidden here until it is ticked.</div>`:h}`}function Ge(e,t,n){let i=y(n);if(i==="ttsMenu")return Ui(e,t,n);if(A(i).length>0)return Ki(e,t,n)}function Jn(e,t){let n=y(t);if(n==="ttsMenu"){let a=e.voice?.phrases;return a===void 0?"":`${be(a.map(l=>l.id),t.hiddenPhraseIds,t.knownPhraseIds).length} of ${a.length} phrases`}let i=j(t),o=A(n)[0];if(o===void 0)return"";let s=O(i,o);return ye(i,o).find(([a])=>a===s)?.[1]??""}var zn=[["anywhere","Anywhere menu"],["entity","Entity quick menu"],["switcher","Page switcher"]];function Tr(e){return e==="entity"?["entity"]:["anywhere","switcher"]}var Zn="Each page's icon, color and name are set here: pick a page in the Pages card.",Ji="Pick a page in the Pages card to set how it shows here.",qi={anywhere:"Opens on any screen. Your shortcuts for the whole watch.",entity:"Opens over a tile. Controls for that kind of thing.",switcher:"Jumps to another page. Set how each page shows."},Xn={anywhere:"Opens on any screen. Each place around the ring holds one slot.",entity:"Opens over a tile. Each type of entity has its own menu, and an entity can have a menu of its own.",switcher:Zn},Yi="The Anywhere menu, the Entity quick menu and the page switcher. A save reaches the watch the next time it checks.",Gi="Click a slot or its label to edit it. Click anywhere else for the menu's look.",Qn=.36,Xe=44,Qe=22;function Rr(e,t){let n=Math.min(e.width,e.height),i=o=>Math.round(o*1e4)/1e4;return{x:i(.5+(t.x-.5)*n/e.width),y:i(.5+(t.y-.5)*n/e.height)}}function zi(e,t,n=Qn){let i=(270-e*360/Math.max(1,t))*Math.PI/180,o=s=>Math.round(s*1e4)/1e4;return{x:o(.5+n*Math.cos(i)),y:o(.5+n*Math.sin(i))}}var ei="wrist-assistant-panel.menus.zoom.v1";function Pr(e=He()){try{let t=e?.getItem(ei);if(t==null||t==="")return;let n=Number(t);return cn.includes(n)?n:void 0}catch{return}}function Cr(e,t=He()){try{t?.setItem(ei,e===void 0?"":String(e))}catch{}}var ti={name:{color:v.place,icon:"text"},slot:{color:v.content,icon:"content"},where:{color:v.position,icon:"place"},look:{color:v.look,icon:"look"},shows:{color:v.states,icon:"states"},menu:{color:v.content,icon:"content"},style:{color:v.look,icon:"look"},motion:{color:v.look,icon:"radial"},switcherPage:{color:v.content,icon:"watch"}},Zi="#26a69a",Xi=v.complication,b="menu-editor";function G(e,t,n){return`${e} ${e===1?t:n}`}function F(e,t){let n=e.states[t]?.attributes?.friendly_name;return typeof n=="string"&&n.trim()!==""?n:t}function ni(e,t){return{entityId:t,displayName:t===""?"":F(e,t),domain:te(t)}}function Qi(e,t,n,i){return e.icons.render(t,n,i)??c`<span class="me-glyph-dot" style=${`background:${i}`}></span>`}function Z(e){return H(y(e))===void 0?{icon:U.unknownActionIcon,color:U.unknownActionColor}:{icon:typeof e.icon=="string"&&e.icon!==""?e.icon:"circle",color:typeof e.color=="string"?e.color:"#FFFFFF"}}function ii(e){let t=y(e);if(t==="triggerEntity"){let i=J(e).entityId;return Me(te(typeof i=="string"?i:""))}let n=H(t);return n===void 0?void 0:{icon:n.icon,color:n.color}}function x(e,t){return e.toUpperCase()===t.toUpperCase()}function eo(e,t){return e.toUpperCase()===t.toUpperCase()}function to(e,t){let n=y(t),i=J(t),o=H(n);for(let s of o?.payload??[]){let a=i[s.key];if(!(typeof a!="string"||a==="")){if(s.type==="entity")return F(e.hass,a);if(s.target==="page")return e.targets.pages.find(r=>x(r.id,a))?.name??"A page not in the pages";if(s.target==="statusPage")return e.targets.statusPages.find(r=>x(r.id,a))?.name??"A status page";if(s.target==="httpAction")return e.targets.httpActions.find(r=>x(r.id,a))?.name??"An HTTP action";if(s.target==="ttsPhrase"){let r=e.targets.phrases;return r?.find(l=>x(l.id,a))?.name??(r===void 0?"A phrase":"A phrase that is gone")}}}}function et(e,t){return to(e,t)??ee(y(t))}function K(e){return q(e)?.label??e}var oi="me:menu",ri="me:er:mode",si="me:er:domain",Ze="me:er:entity",ze="me:er:add";function P(e){let t=e.uiState.get(oi);return t==="entity"||t==="switcher"?t:"anywhere"}function ai(e,t){t!==P(e)&&e.uiState.delete(z),e.uiState.set(oi,t),e.requestUpdate()}function Er(e,t){for(let n of[...e.uiState.keys()])n.startsWith(mi)&&e.uiState.delete(n);e.uiState.delete(z),ai(e,t)}var z="me:sw:page";function ci(e){return e.switcherRows??e.switcherPages.map(t=>({...t,hidden:!1}))}function xe(e){if(P(e)!=="switcher")return;let t=e.uiState.get(z);if(typeof t=="string")return ci(e).find(n=>x(n.id,t))}function tt(e,t){t===void 0?e.uiState.delete(z):e.uiState.set(z,t),e.requestUpdate()}function li(e){let t=xe(e);return t===void 0?void 0:e.switcherSettings?.(t.id)}function no(e){return zn.find(([t])=>t===e)?.[1]??e}function di(e){return e.uiState.get(ri)==="entity"?"entity":"domain"}function ui(e){let t=e.uiState.get(si);return typeof t=="string"&&q(t)!==void 0?t:"light"}function pi(e){let t=Oe(e.document),n=e.uiState.get(Ze);return typeof n=="string"&&t.includes(n)?n:t[0]}function X(e){switch(P(e)){case"anywhere":return ne;case"entity":return nt(e);case"switcher":return}}function nt(e){if(di(e)==="domain")return{list:"domain",domain:ui(e)};let t=pi(e);return t===void 0?void 0:{list:"entity",entityId:t}}function Ir(e,t){return t.list==="anywhere"?"Anywhere menu":t.list==="domain"?`${K(t.domain)} menu`:`${F(e.hass,t.entityId)} menu`}var mi="me:sel:";function hi(e){return`${mi}${yt(e)}`}function it(e,t){let n=e.uiState.get(hi(t));if(typeof n=="string")return V(e.document,t).find(i=>x(R(i),n))}function ot(e,t,n){e.uiState.set(hi(t),n),e.requestUpdate()}function Ar(e){if(xe(e)!==void 0)return tt(e,void 0),!0;let t=X(e);return t===void 0||it(e,t)===void 0?!1:(ot(e,t,void 0),!0)}function Or(e,t,n){let i;e.edit(o=>{let s=$t(o,t,{...n===void 0?{}:{position:n},targets:e.targets});return i=s.id,s.document}),i!==void 0&&ot(e,t,i)}function qn(e){let n=(i,o)=>Math.round((o+(i-.5)/Qn*8)*100)/100;return c`<span class="thumb me-ring-thumb" aria-hidden="true"><svg viewBox=${`0 0 ${Xe} ${Qe}`}>
    <circle cx="22" cy="11" r=${8} class="me-thumb-track"></circle>
    ${e.map(i=>T`<circle cx=${n(i.x,22)} cy=${n(i.y,11)} r="2.2" fill=${i.color}></circle>`)}
  </svg></span>`}function io(e,t){return t===void 0?[]:V(e.document,t).flatMap(n=>{if(n.isVisible===!1)return[];let i=vt(typeof n.position=="string"?n.position:"");return i===void 0?[]:[{...i,color:Z(n).color}]})}function oo(e,t){if(t==="switcher")return G(e.switcherPages.length,"page","pages");let n=t==="anywhere"?ne:nt(e);return n===void 0?"none yet":G(V(e.document,n).length,"slot","slots")}function ro(e,t){if(t==="switcher"){let n=e.switcherPages;return qn(n.map((i,o)=>({...zi(o,n.length),color:i.color})))}return qn(io(e,t==="anywhere"?ne:nt(e)))}var so="Round shortcut menus on your watch. Each opens with its own gesture. Pick one to see how it opens, then click its slots to choose what they do.";function Hr(e){let t=P(e);return c`<section class="card lc me-menus-card" aria-label="Menus"
    style=${`--c: var(--wa-lc-pages, #26a69a); --thumb-w: ${Xe}px; --thumb-h: ${Qe}px`}>
    <div class="lc-head">
      <span class="swatch">${C("radial")}</span><span class="lc-title">Menus</span>
      <span class="lc-sub" title=${Yi}>on the watch</span>
    </div>
    <p class="me-intro">${so}</p>
    <div class="layers me-menu-list" role="list">
      ${zn.filter(([n])=>e.sections===void 0||e.sections.includes(n)).map(([n,i])=>{let o=n===t,s=()=>{o||ai(e,n)},a=e.menuBadge?.(n);return c`<div class="layer me-menu-row ${o?"hl":""}" data-menu=${n} role="listitem" tabindex="0"
          aria-current=${o?"true":"false"} aria-label=${i} title=${Xn[n]}
          @click=${s}
          @keydown=${r=>{r.target!==r.currentTarget||r.key!=="Enter"&&r.key!==" "||(r.preventDefault(),s())}}>
          <span class="grip" aria-hidden="true"></span>
          ${ro(e,n)}
          <span class="name"><b><span class="nm-t">${i}</span><span class="me-menu-count">${oo(e,n)}</span>${a===void 0?h:c`<span class="badge me-named" title=${`This device uses "${a}"`}>${a}</span>`}</b><small>${qi[n]}</small>
            ${e.menuFoot?.(n)??h}</span>
        </div>`})}
    </div>
  </section>`}function ao(e,t,n){return c`<span class="thumb me-thumb" style=${`--c:${n}`} aria-hidden="true"><span class="me-thumb-glyph">${Qi(e,t,14,n)}</span></span>`}function Yn(e,t){return t===void 0||t.list==="anywhere"?"By entity: none has a menu of its own yet":t.list==="domain"?`${K(t.domain)} menu, by type`:`${F(e.hass,t.entityId)}'s own menu`}function co(e){return e.hidden?"Not in the switcher":e.text===void 0?"Shown as its icon":e.text===e.name?"Shown by name":`Shown as ${e.text}`}function lo(e,t,n){let i=n!==void 0&&x(n.id,t.id),o=co(t),s=()=>tt(e,t.id);return c`<div class="layer me-page-row ${i?"hl":""} ${t.hidden?"dim":""}" data-page=${t.id} style=${`--k:${t.color}`}
    role="listitem" tabindex="0" aria-current=${i?"true":"false"} aria-label=${t.name}
    title=${`${t.name} \xB7 ${o}`}
    @click=${a=>{a.target instanceof Element&&a.target.closest("button")||s()}}
    @keydown=${a=>{a.target!==a.currentTarget||a.key!=="Enter"&&a.key!==" "||(a.preventDefault(),s())}}>
    <span class="grip" aria-hidden="true"></span>
    ${ao(e,t.icon,t.color)}
    <span class="name"><b><span class="nm-t">${t.name}</span></b><small>${o}</small></span>
    <span class="right"><span class="badges">${t.hidden?c`<span class="badge">hidden</span>`:h}</span></span>
  </div>`}function uo(e){let t=ci(e),n=xe(e),i=t.filter(o=>o.hidden).length;return c`<section class="card lc me-slots-card" aria-label="Pages"
    style=${`--c: var(--wa-lc-layers, #4a7fe8); --thumb-w: ${Xe}px; --thumb-h: ${Qe}px`}>
    <div class="lc-head">
      <span class="swatch">${C("pages")}</span><span class="lc-title">Pages</span>
      <span class="lc-sub">${G(t.length,"page","pages")}${i===0?"":`, ${i} hidden`}</span>
    </div>
    ${t.length===0?c`<div class="lc-note">No page shows in the switcher.</div>`:c`<div class="layers me-page-list" role="list">${t.map(o=>lo(e,o,n))}</div>`}
  </section>`}function Lr(e){return P(e)==="switcher"?uo(e):h}function Vr(e){if(P(e)==="switcher")return[G(e.switcherPages.length,"page","pages")];let t=X(e);if(t===void 0)return[Yn(e,t)];let n=G(V(e.document,t).length,"slot","slots");return t.list==="anywhere"?[n]:[Yn(e,t),n]}function Nr(e){return P(e)==="switcher"?Zn:X(e)===void 0?"Add an entity in the menu's settings to give it a menu of its own.":Gi}function gi(e,t){return on(e.uiState,b,t)}function po(e,t){rn(e.uiState,b,t,!gi(e,t)),e.requestUpdate()}function mo(e){if(li(e)!==void 0)return[{module:b,section:"switcher-page"}];let t=X(e),n=t===void 0?void 0:it(e,t);if(n!==void 0)return[{module:b,section:"slot"},{module:b,section:"where"},...Kn(n)?[{module:b,section:"voice"}]:[],{module:b,section:"look"},...t?.list==="anywhere"?[{module:b,section:"shows"}]:[]];let i=P(e);return i==="anywhere"?[{module:b,section:"style-anywhere"},{module:b,section:"motion-anywhere"}]:[{module:b,section:i==="entity"?"menu":`style-${i}`}]}function M(e,t,n,i,o,s={}){let a=gi(e,n),r=ti[t];return rt({color:r.color,icon:C(r.icon),title:i,open:a,onToggle:()=>po(e,n),...s.summary===void 0||s.summary===""?{}:{summary:s.summary},dot:s.dot===!0,id:`${b}:${n}`},a?o:c``)}function _r(e){let t=P(e),n=no(t),i=X(e),o=i===void 0?void 0:it(e,i),s=mo(e),a=sn(e.uiState,s),r=xe(e),l=li(e),u,d;if(r!==void 0&&l!==void 0)u=c`<div class="crumbs"><button class="root" title="The switcher's own style" @click=${()=>tt(e,void 0)}>${n}</button><span class="sep">›</span><span class="kchip" style=${`--k:${Xi}`}>Page</span><span class="nm" title=${r.name}>${r.name}</span></div>`,d=ho(e,l);else if(o===void 0||i===void 0)u=c`<div class="crumbs"><span class="kchip" style=${`--k:${Zi}`}>Menu</span><span class="nm" title=${n}>${n}</span></div>`,d=Vo(e,t);else{let g=et(e,o);u=c`<div class="crumbs"><button class="root" title="Edit the menu" @click=${()=>ot(e,i,void 0)}>${n}</button><span class="sep">›</span><span class="kchip" style=${`--k:${Z(o).color}`}>Slot</span><span class="nm" title=${g}>${g}</span></div>`,d=Io(e,i,o)}return c`<div class="insp-head">
      ${u}
      <button class="expand" @click=${()=>{an(e.uiState,s,!a),e.requestUpdate()}}>${a?"Collapse all":"Expand all"}</button>
    </div>
    <div class="insp-body">${d}</div>`}function ho(e,t){let n=t.page;return M(e,"switcherPage","switcher-page",Be,c`<fieldset class="ts-body me-body" ?disabled=${e.busy} aria-label=${Be}>${bn(t)}</fieldset>`,{summary:yn(n),dot:wn(n)})}var go={triggerMode:"Mode",confirmOnRelease:"Confirm on release",showBanner:"Show banner",bannerSeconds:"Banner seconds",openOnRelease:"Open on release",instanceSwitchBehavior:"Behavior",phraseId:"Phrase"};function fi(e,t){return t.key==="entityId"?t.target==="httpAction"?"HTTP action":e==="runScene"?"Scene":e==="runScript"?"Script":"Entity":t.key==="pageId"?t.target==="statusPage"?"Status page":"Page":go[t.key]??t.key}var fo={navigation:"Go around",quickAction:"Do something",information:"Show something",remote:"Remote control"};function wo(e,t){if(t==="entityControl"){let n=bt(e)??"all";return n==="all"?"Any entity":K(n)}return fo[t]??pt(t)}function yo(e,t,n){let i=y(n),o=kt(t),s=r=>{let l=H(r),u=l===void 0?{icon:U.unknownActionIcon,color:U.unknownActionColor}:l,d=r===i?void 0:mt(r,e.targets);return{raw:r,label:ee(r),icon:u.icon,color:u.color,...d===void 0?{}:{why:d}}};return[...o.some(r=>r.actions.includes(i))?[]:[{heading:"Now",tiles:[s(i)]}],...o.map(r=>({heading:wo(t,r.category),tiles:r.actions.map(s)}))]}function bo(e){return e.needsSetup===!0?`${e.name} (needs setup)`:e.source==="iphone"?`${e.name} (on the iPhone)`:e.name}function Gn(){return c`<button type="button" class="link" @click=${gn}>Open HTTP actions</button>`}function xo(e,t,n){let i=t.find(o=>x(o.id,n));return i?.source==="home"&&i.needsSetup===!0?c`<div class="hint warn ts-under">Needs setup. ${Gn()}</div>`:e.httpLibrary!==void 0&&t.length===0?c`<div class="hint ts-under">${Qt} ${Gn()}</div>`:!e.catalogKnown&&e.httpLibrary!=="held"?c`<div class="hint ts-under">No HTTP actions to list yet.</div>`:h}function vo(e,t,n,i,o){let s=R(n),a=J(n)[o.key],r=typeof a=="string"?a:"",l=o.target==="page"?e.targets.pages:o.target==="statusPage"?e.targets.statusPages:o.target==="ttsPhrase"?e.targets.phrases??[]:e.targets.httpActions,u=r===""||l.some(w=>x(w.id,r)),d=w=>e.edit(L=>Ee(L,t,s,o.key,w===""?void 0:w)),g=o.target==="statusPage"&&e.statusPagesKnown===!0,p=o.target==="httpAction"&&e.httpLibrary==="held"&&!e.catalogKnown,m=o.target==="page"?"A page that is gone":o.target==="ttsPhrase"?e.targets.phrases===void 0?"A phrase not listed here":"A phrase that is gone":g?`Not in this ${ve(e.device??"watch")}'s status pages`:p?Xt:Zt,f=w=>o.target==="httpAction"?bo(w):w.name;return c`<label class="field"><span>${fi(i,o)}</span>
    <select .value=${ct(l.find(w=>x(w.id,r))?.id??r)} @change=${w=>d(w.target.value)}>
      ${o.required===!0?h:c`<option value="" ?selected=${r===""}>None</option>`}
      ${u?h:c`<option value=${r} selected>${m}</option>`}
      ${l.map(w=>c`<option value=${w.id} ?selected=${x(w.id,r)}>${f(w)}</option>`)}
    </select></label>
    ${o.target==="ttsPhrase"?e.device==="iphone"?c`<div class="hint ts-under">${_t()}</div>`:e.voice?.phrases===void 0?c`<div class="hint ts-under">No voice settings from this watch yet. Add phrases in Voice.</div>`:h:o.target==="statusPage"?g||e.catalogKnown?h:c`<div class="hint ts-under">${at("status pages",e.device??"watch")} Add them in Status pages.</div>`:o.target==="httpAction"?xo(e,e.targets.httpActions,r):h}`}function wi(e,t,n,i,o){let s=R(n),a=J(n),r=(d,g)=>e.edit(p=>Ee(p,t,s,o.key,d),g),l=fi(i,o),u=Ie(n,o);switch(o.type){case"entity":{let d=typeof a[o.key]=="string"?a[o.key]:"",g=i==="runScene"?"scene":i==="runScript"?"script":gt();return c`<div class="ts-stack">${Le({hass:e.hass},l,ni(e.hass,d),p=>r(p.entityId),`me:entity:${s}`,{domain:g,clearable:!1,needed:d===""})}</div>
        ${d===""?c`<div class="hint keep">Pick what it runs. A slot left without one is dropped when you save.</div>`:h}`}case"uuid":return vo(e,t,n,i,o);case"enum":{if(o.key==="triggerMode"){let p=te(typeof a.entityId=="string"?a.entityId:""),m=ht(p),f=typeof u=="string"?u:m[0]??"",w=m.map(L=>[L,$e(L)]);return m.includes(f)||w.unshift([f,$e(f)]),E(l,f,w,L=>r(L),{snapBack:!0})}let d=_(o.enum),g=typeof u=="string"?u:String(o.default??"");return d.length<=4?k(l,g,d,p=>r(p)):E(l,g,d,p=>r(p),{snapBack:!0})}case"bool":return S(l,u===!0,d=>r(d),o.default);case"number":{if(o.key==="bannerSeconds"&&Ie(n,{key:"showBanner",type:"bool",default:!0})===!1)return h;let d=typeof a[o.key]=="number"?a[o.key]:void 0;return Ft(l,d,g=>r(g,`slot:${s}:${o.key}`),{...o.min===void 0?{}:{min:o.min},...o.max===void 0?{}:{max:o.max},step:1,optional:!0,placeholder:typeof o.absentMeans=="number"?String(o.absentMeans):"",unit:"s",def:null})}}}function yi(e,t,n){if(!Pe(t,n))return h;let i=R(n);return c`<div class="ts-stack">${k("Skip conditions",dn(Ce(n)),ln,o=>e.edit(s=>Pt(s,t,i,un(o))))}</div>
    <div class="hint ts-under">Skip runs the automation's actions without checking its conditions first. Default follows the tile, then ${st("automationTriggerSkipConditions",ve(e.device??"watch"))}, which skips them unless it is turned off.</div>`}function So(e){let t=oe(e);return t===void 0?"Every screen":t.length===0?"No entity under the finger":t.map(K).join(", ")}function ko(e,t){let n=R(t),i=oe(t),o=i===void 0,s=l=>e.edit(u=>Ot(u,n,l)),a=At(),r=(i??[]).filter(l=>!Ae(l));return c`<div class="mi-wrap">${k("Show on",o?"every":"some",[["every","Every screen"],["some","Only over some tiles"]],l=>s(l==="every"?void 0:a.slice(0,1)),{def:"every"})}</div>
    ${o?h:c`<div class="me-chips" role="group" aria-label="Entity types">
      ${[...a,...r].map(l=>{let u=i.includes(l),d=!Ae(l);return c`<button type="button" class="pe-chip ${u?"on":""} ${d?"odd":""}" aria-pressed=${u?"true":"false"}
          title=${d?"Not reported by the watch":h}
          @click=${()=>s(u?i.filter(g=>g!==l):[...i,l])}>${K(l)}</button>`})}
    </div>
    ${r.length===0?h:c`<div class="hint warn">${r.map(K).join(", ")}: Not reported by the watch.</div>`}
    <div class="hint">The slot shows only while the finger is over an entity of these types. With none picked, it shows only where no entity is under the finger.</div>`}`}function $o(e,t){return Pe(t,e)&&Ce(e)!==null}function Mo(e){return e.isVisible===!1}function To(e){return oe(e)!==void 0}function Ro(e){let t=ii(e);if(t===void 0)return!1;let n=Z(e);return n.icon!==t.icon||!eo(n.color,t.color)}function Po(e,t){let n=ti.name;return c`<section class="sec name-sec" data-open="true" style=${`--c:${n.color}`}>
    <div class="sec-h pinned">
      <span class="swatch">${C(n.icon)}</span>
      <h4>Name</h4>
      <span class="me-name" title="A slot is named by what it runs, else by its action">${et(e,t)}</span>
    </div>
  </section>`}function Co(e){let t=Te(e);return t.charAt(0)+t.slice(1).toLowerCase()}function Eo(e,t,n){let i=R(n),o=V(e.document,t).filter(s=>!x(R(s),i));return xt().map(s=>{let a=o.find(l=>l.position===s),r={position:s,label:Co(s),here:n.position===s};return a!==void 0&&(r.holder={name:et(e,a),...Z(a)}),r})}function Wr(e,t,n){let i=y(n),o=H(i);return{fields:c`${o?.description?c`<div class="mi-desc">${o.description}</div>`:h}
    ${Re(i)?c`<div class="hint keep">Only for a watch with more than one Home Assistant.</div>`:h}
    ${(o?.payload??[]).map(a=>wi(e,t,n,i,a))}
    ${yi(e,t,n)}`,voice:Ge(e,t,n),known:o!==void 0}}function Io(e,t,n){let i=R(n),o=y(n),s=H(o),a=Z(n),r=ii(n),l=typeof n.position=="string"?n.position:"",u=c`<fieldset class="me-body" ?disabled=${e.busy} aria-label="What it does">
    ${s===void 0?c`<div class="hint warn">A newer app wrote this action. A watch with an older app cannot run it until the app is updated. Pick another action to replace it.</div>`:h}
    ${Ln(e.icons,o,yo(e,t,n),m=>e.edit(f=>It(f,t,i,m,e.targets)))}
    ${s?.description?c`<div class="mi-desc">${s.description}</div>`:h}
    ${Re(o)?c`<div class="hint keep">Only for a watch with more than one Home Assistant.</div>`:h}
    ${(s?.payload??[]).map(m=>wi(e,t,n,o,m))}
    ${yi(e,t,n)}
  </fieldset>`,d=c`<fieldset class="me-body" ?disabled=${e.busy} aria-label="Where">
    ${Vn(e.icons,a,Eo(e,t,n),m=>e.edit(f=>Tt(f,t,i,m)))}
    ${S("Shown on the watch",n.isVisible!==!1,m=>e.edit(f=>Rt(f,t,i,m)),!0)}
  </fieldset>`,g=c`<fieldset class="me-body" ?disabled=${e.busy} aria-label="Icon and color">
    <div class="ts-stack">${ce({icons:e.icons,symbols:e.symbols},typeof n.icon=="string"?n.icon:"",m=>e.edit(f=>Ct(f,t,i,m),`slot:${i}:icon`),`me:icon:${i}`,{tint:typeof n.color=="string"?n.color:r?.color})}</div>
    <div class="ts-no-alpha">${ae("Color",typeof n.color=="string"?n.color:void 0,m=>{m!==void 0&&e.edit(f=>Et(f,t,i,m),`slot:${i}:color`)},!1,r?.color)}</div>
  </fieldset>`,p=Ge(e,t,n);return c`${Po(e,n)}
    ${M(e,"slot","slot","What it does",u,{summary:ee(o),dot:$o(n,t)})}
    ${M(e,"where","where","Where",d,{summary:`${Te(l)}${n.isVisible===!1?", hidden":""}`,dot:Mo(n)})}
    ${p===void 0?h:M(e,"slot","voice","Voice",c`<fieldset class="me-body me-voice" ?disabled=${e.busy} aria-label="Voice">${p}</fieldset>`,{summary:Jn(e,n),dot:Fn(n)})}
    ${M(e,"look","look","Icon and color",g,{summary:a.icon,dot:Ro(n)})}
    ${t.list==="anywhere"?M(e,"shows","shows","Shows on",c`<fieldset class="me-body" ?disabled=${e.busy} aria-label="Shows on">${ko(e,n)}</fieldset>`,{summary:So(n),dot:To(n)}):h}
    <div class="me-acts">
      <button type="button" class="pe-btn pe-danger" ?disabled=${e.busy} title="Remove this slot from the menu"
        @click=${()=>e.edit(m=>Mt(m,t,i))}>${C("delete")}<span>Remove</span></button>
    </div>`}function Ao(e){let t=fe(e.document,"quickAction",$n),n=fe(e.document,"quickAction",Mn);return c`${M(e,"style","style-anywhere","Look",c`<fieldset class="me-body me-style" ?disabled=${e.busy} aria-label="Look">
      ${Tn(e)}
    </fieldset>`,{summary:Rn(e.document),dot:t})}
    ${M(e,"motion","motion-anywhere","Motion",c`<fieldset class="me-body me-style" ?disabled=${e.busy} aria-label="Motion">
      ${Pn(e)}
    </fieldset>`,{summary:Cn(e.document),dot:n})}`}function Oo(e){let t=fe(e.document,"pageSwitcher",En);return M(e,"style","style-switcher","Look",c`<fieldset class="me-body me-style" ?disabled=${e.busy} aria-label="Look">
    ${In(e)}
  </fieldset>`,{summary:An(e.document),dot:t})}function Ho(e){let t=di(e),n=r=>{e.uiState.set(ri,r),e.requestUpdate()},i=k("Edit",t,[["domain","By type"],["entity","By entity"]],r=>n(r)),o,s,a=!1;if(t==="domain"){let r=ui(e),l=q(r),u=wt(r),d=ft().map(m=>[m.domain,m.label]),g=On.flatMap(m=>{let f=q(m);return f===void 0?[]:[{domain:f.domain,label:f.label,icon:f.icon,color:Me(f.domain).color}]}),p=l?.inheritKey?St(e.document,r):!1;a=p,s=`By type \xB7 ${l?.label??r}`,o=c`<p class="hint keep">Each kind of thing gets its own menu. Pick one to edit it.</p>
      ${Hn(e.icons,r,g,d,m=>{e.uiState.set(si,m),e.requestUpdate()})}
      ${u.length>0?c`<div class="hint ts-under keep">The same menu as ${u.map(m=>m.label).join(", ")}.</div>`:h}
      ${l?.inheritKey?he("Fill gaps with the All menu",p,m=>e.edit(f=>Ht(f,r,m)),!1,"Its slots show in places this menu leaves free. They are dashed on the watch."):h}`}else{let r=Oe(e.document),l=pi(e);s=`By entity \xB7 ${l===void 0?"none yet":F(e.hass,l)}`;let u=d=>{let g=d.entityId.trim();g!==""&&(e.edit(p=>Lt(p,g)),e.uiState.set(Ze,g),e.uiState.set(ze,(Number(e.uiState.get(ze)??0)||0)+1),e.requestUpdate())};o=c`<div class="me-entities">
      ${r.length===0?c`<p class="hint keep">No entity has a menu of its own. Add one below: it starts as a copy of its type's menu.</p>`:h}
      ${r.map(d=>{let g=d===l;return c`<div class="me-entity ${g?"on":""}">
          <button type="button" class="me-entity-pick" aria-pressed=${g?"true":"false"}
            @click=${()=>{e.uiState.set(Ze,d),e.requestUpdate()}}>
            <b>${F(e.hass,d)}</b><code>${d}</code></button>
          <button type="button" class="pe-btn pe-danger" title="Remove this entity's own menu. It follows its type's menu again."
            @click=${()=>e.edit(p=>Vt(p,d))}>Remove</button>
        </div>`})}
      <div class="ts-stack">
        ${Le({hass:e.hass},"Add an entity",ni(e.hass,""),u,`me:er:add:${String(e.uiState.get(ze)??0)}`,{clearable:!1})}
      </div>
    </div>`}return M(e,"menu","menu","Which menu",c`<fieldset class="me-body me-pick" ?disabled=${e.busy} aria-label="Which menu">
    ${i}${o}
  </fieldset>`,{summary:s,dot:a})}var Lo="Click a slot on the watch to change what it does.";function Vo(e,t){let n=t==="anywhere"?Ao(e):t==="switcher"?Oo(e):Ho(e);return c`<p class="me-menu-note">${Xn[t]}</p>${n}
    <p class="me-menu-note me-pick-note">${t==="switcher"?Ji:Lo}</p>`}var Dr=Q`
  /* The Menus and Slots cards: the page editor's Pages and Tiles cards. */
  .me-menus-card > .layers, .me-slots-card > .layers { padding: 6px 8px 8px; overflow: visible; }
  .me-intro { margin: 2px 12px 4px; font-size: 12.5px; line-height: 1.45; color: var(--wa-label); }
  .me-menus-card > .lc-note, .me-slots-card > .lc-note { margin: 8px 12px; color: var(--wa-muted); }
  /* A Menus row: its name and count over the line that says when it
     opens, which wraps rather than being cut. */
  .me-menu-row { padding-top: 6px; padding-bottom: 6px; align-items: start; }
  .me-menu-row > .thumb { margin-top: 1px; }
  .me-menu-row .name b { white-space: normal; flex-wrap: wrap; column-gap: 8px; row-gap: 0; }
  .me-menu-row .name b .nm-t { white-space: normal; overflow: visible; }
  .me-menu-row .name .me-menu-count { font-size: 12px; font-weight: 500; color: var(--wa-muted); white-space: nowrap; }
  .me-menu-row .name small { white-space: normal; overflow: visible; line-height: 1.35; }
  .me-menu-row .name .me-lib { margin-top: 6px; }
  .layer .acts button.icon { display: inline-grid; place-items: center; padding: 0; }
  .layer .acts button.icon:disabled { opacity: .35; cursor: default; }
  /* A slot's or a page's icon in its color, on the black well. */
  .layer .thumb.me-thumb {
    display: grid; place-items: center;
    background: color-mix(in srgb, var(--c, #888) 22%, #000);
  }
  .layer .thumb .me-thumb-glyph { display: grid; place-items: center; width: 16px; height: 16px; }
  .layer .thumb .me-thumb-glyph svg { width: 14px; height: 14px; display: block; }
  .me-thumb-track { fill: none; stroke: rgba(255, 255, 255, .22); stroke-width: 1; stroke-dasharray: 2 2; }

  /* The watch screen on the stage. */
  .me-screen { position: relative; flex: none; background: #000; }
  .me-screen-bg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .me-track { fill: none; stroke: rgba(255, 255, 255, .14); stroke-width: 1; stroke-dasharray: 3 3; }
  .me-center { fill: rgba(255, 255, 255, .35); }
  .me-screen-note {
    position: absolute; left: 14px; right: 14px; top: 62%; margin: 0;
    color: rgba(255, 255, 255, .6); font-size: 12px; line-height: 1.3; text-align: center;
  }
  /* Sizes on the screen are points times the stage's scale, --me-s. */
  .me-page {
    position: absolute; transform: translate(-50%, -50%); max-width: calc(68px * var(--me-s, 1));
    padding: calc(2px * var(--me-s, 1)) calc(6px * var(--me-s, 1));
    border: 1px solid var(--c, rgba(255, 255, 255, .3)); border-radius: 999px;
    background: color-mix(in srgb, var(--c, #888) 22%, #000); color: #fff;
    font-size: calc(9.5px * var(--me-s, 1)); font-weight: 600; line-height: 1.35;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .me-dot.me-page-dot { width: calc(28px * var(--me-s, 1)); height: calc(28px * var(--me-s, 1)); cursor: default; }
  .me-dot {
    position: absolute; width: calc(36px * var(--me-s, 1)); height: calc(36px * var(--me-s, 1));
    margin: 0; padding: 0; transform: translate(-50%, -50%);
    display: grid; place-items: center; border-radius: 50%; border: 1.5px solid var(--c, rgba(255, 255, 255, .3));
    background: color-mix(in srgb, var(--c, #888) 22%, #000); color: #fff; cursor: pointer;
  }
  .me-dot svg { display: block; }
  /* The marks on the black screen are a light form of the accent, as the
     page editor's are: the light skin's own accent is too dark there. */
  .me-screen { --me-mark: color-mix(in srgb, var(--wa-accent) 55%, #fff); }
  .me-dot.on, .me-page.on { box-shadow: 0 0 0 2px #000, 0 0 0 4px var(--me-mark); }
  .me-dot:focus-visible { outline: none; box-shadow: 0 0 0 2px #000, 0 0 0 4px var(--me-mark), var(--wa-ring); }
  .me-dot.off { opacity: .4; }
  .me-dot.two { width: calc(23px * var(--me-s, 1)); height: calc(23px * var(--me-s, 1)); border-width: 1px; z-index: 1; }
  .me-count {
    position: absolute; top: -5px; right: -5px; min-width: 16px; height: 16px; padding: 0 4px; border-radius: 999px;
    background: var(--wa-accent); color: var(--wa-accent-ink); font-size: 10px; font-weight: 700; line-height: 16px; text-align: center;
  }
  .me-dot.inh { opacity: .45; border-style: dashed; cursor: default; width: calc(28px * var(--me-s, 1)); height: calc(28px * var(--me-s, 1)); }
  .me-dot.free {
    border: 1.5px dashed rgba(255, 255, 255, .28); background: transparent; color: rgba(255, 255, 255, .55);
    width: calc(28px * var(--me-s, 1)); height: calc(28px * var(--me-s, 1));
  }
  .me-dot.free:hover:not(:disabled) { color: #fff; border-color: rgba(255, 255, 255, .6); }
  .me-dot.free svg.ui-icon { width: calc(13px * var(--me-s, 1)); height: calc(13px * var(--me-s, 1)); }
  .me-glyph-dot { width: 10px; height: 10px; border-radius: 50%; }

  /* The inspector's cards. A fieldset only to switch every control off at
     once while a save is out; it draws nothing of its own. */
  fieldset.me-body { margin: 0; padding: 2px 0 0; border: 0; min-width: 0; display: flex; flex-direction: column; gap: 2px; --wa-lab: 96px; }
  .me-body .hint { margin: 0 0 4px; }
  .me-menu-note { margin: 6px 2px 2px; font-size: 12px; line-height: 1.4; color: var(--wa-muted); }
  .me-menu-note.me-pick-note { margin-top: 10px; }
  .name-sec .sec-h > .me-name {
    flex: 1 1 auto; min-width: 0; overflow-wrap: anywhere;
    font-size: 12.5px; font-weight: 600; color: var(--wa-ink);
  }
  .me-acts { display: flex; flex-wrap: wrap; gap: 6px; padding: 12px 0 0; }
  .me-readonly { font-size: 12px; color: var(--wa-muted); }
  .me-sub-h { margin: 8px 0 2px; font-size: 12px; font-weight: 600; color: var(--wa-muted); }
  .me-voice-list { display: flex; flex-direction: column; margin-bottom: 2px; }
  .me-body .hint.warn { color: var(--wa-amber); }
  .me-chips { display: flex; flex-wrap: wrap; gap: 6px; padding: 4px 0; }
  .me-entities { display: flex; flex-direction: column; gap: 6px; margin-top: 4px; }
  .me-entity { display: flex; align-items: center; gap: 8px; padding: 4px 6px; border: 1px solid transparent; border-radius: var(--wa-r-sm, 8px); }
  .me-entity.on { background: var(--wa-sel-bg); border-color: var(--wa-sel-ring); }
  .me-entity-pick { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; flex: 1; min-width: 0; border: 0; background: none; color: var(--wa-ink); font: inherit; text-align: left; cursor: pointer; padding: 2px; }
  .me-entity-pick:focus-visible { outline: none; box-shadow: var(--wa-ring); border-radius: 6px; }
  .me-entity-pick code { color: var(--wa-muted); }
  .pe-chip {
    padding: 3px 10px; border: 1px solid var(--wa-line); border-radius: 999px; background: var(--wa-card); color: var(--wa-ink);
    font: inherit; font-size: 12px; cursor: pointer;
  }
  .pe-chip.on { background: var(--wa-sel-bg); border-color: var(--wa-sel-ring); font-weight: 600; }
  .pe-chip.odd { border-style: dashed; color: var(--wa-amber); }
  .pe-chip:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .hint.ts-under { padding-left: calc(var(--wa-lab) + 8px); margin-top: -2px; }
  .ts-after { display: flex; flex-wrap: wrap; gap: 6px; padding: 2px 0 6px calc(var(--wa-lab) + 8px); }
  /* A picked page's Automatic icon chip, as the page editor drew it. */
  .ts-chips { display: flex; flex-wrap: wrap; gap: 6px; padding: 2px 0 6px; }
  .ts-swatch-row { padding: 2px 0 4px calc(var(--wa-lab) + 8px); }
  /* The page switcher's Color heading, as the tile settings draw one. */
  .ts-sub-h { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-top: 6px;
    font-size: 11.5px; font-weight: 650; color: var(--wa-muted); letter-spacing: .02em; }
  .ts-swatches { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
  .ts-swatches > .ts-color-default { min-height: 24px; margin-right: 2px; }
  .ts-swatch {
    width: 20px; height: 20px; padding: 0; border: 0; border-radius: 50%; cursor: pointer;
    background: var(--sw); box-shadow: inset 0 0 0 1px rgba(128, 128, 128, .45);
  }
  .ts-swatch.on { box-shadow: 0 0 0 2px var(--wa-card), 0 0 0 4px var(--wa-accent); }
  .ts-swatch:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--wa-card), 0 0 0 4px var(--wa-accent), var(--wa-ring); }
  .ts-no-alpha .color-box .alpha { display: none; }
  .ts-no-alpha .color-box { padding-right: 6px; }
  .ts-stack .field { grid-template-columns: minmax(0, 1fr); gap: 4px; padding: 2px 0; }
  .ts-stack .field.entity-field > :not(:first-child) { grid-column: 1; }
`;export{Be as a,wn as b,yn as c,bn as d,Ln as e,Go as f,Tr as g,Qn as h,Rr as i,Pr as j,Cr as k,Qi as l,Z as m,ii as n,x as o,et as p,P as q,ai as r,Er as s,xe as t,no as u,X as v,Ir as w,it as x,ot as y,Ar as z,Or as A,oo as B,Hr as C,Lr as D,Vr as E,Nr as F,_r as G,yo as H,Wr as I,Dr as J};
