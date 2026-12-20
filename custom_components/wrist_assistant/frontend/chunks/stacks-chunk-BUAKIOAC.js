import{I as an,J as cn,K as ln,_ as dn,oa as un,sa as pn}from"./stacks-chunk-NZQO57M4.js";import{a as me,g as he,h as De}from"./stacks-chunk-MVJ2TWLK.js";import{A as sn}from"./stacks-chunk-7GJNBNM4.js";import{Ma as Jt,Na as _e,Oa as Yt,Pa as qt,Qa as Gt,Ra as zt,Ya as Zt,bb as pe,cb as Xt,eb as Qt,mb as en,pb as tn}from"./stacks-chunk-2MG7XNM4.js";import{Vb as nn,Wb as on,Xb as rn,Zb as We}from"./stacks-chunk-62DDQQ7C.js";import{a as ct,d as lt,e as dt}from"./stacks-chunk-ORAG5D72.js";import{o as pt,s as mt}from"./stacks-chunk-KCDYG4PU.js";import{$ as Nt,A as x,C as re,D as Ee,E as se,F as St,G as kt,I as $t,J as Mt,K as Pe,L as Tt,M as Rt,N as Et,O as Pt,P as Ae,Q as Ce,R as At,S as Ct,T as It,U as Ht,V as Ie,W as He,X as Ot,Y as Oe,Z as Lt,_ as ae,a as B,aa as Le,ca as Vt,da as _t,ea as ce,f as Me,fa as H,ga as le,h as I,ha as V,i as ie,ia as Wt,j as ht,k as y,l as J,ma as Dt,n as ft,o as oe,p as gt,q as Te,r as Re,s as wt,t as yt,u as Y,v as bt,w as N,x as xt,y as vt,z as E}from"./stacks-chunk-G46U322V.js";import{d as Ne}from"./stacks-chunk-CPKA4TEP.js";import{a as Ft,c as Ut}from"./stacks-chunk-ANEK557I.js";import{Ca as jt,Da as Bt,Ea as P,Ga as k,Ha as q,Ja as S,Ka as de,Ra as Ve,Ta as ue,za as Kt}from"./stacks-chunk-4CLYOHK7.js";import{Va as mn}from"./stacks-chunk-7EB2UPD6.js";import{j as at}from"./stacks-chunk-G47Y7UB7.js";import{Da as $e,i as ut}from"./stacks-chunk-BWVA56JR.js";import{kh as T}from"./stacks-chunk-2VTTBTFQ.js";import{Aa as ke,ba as rt,p as ot,za as st}from"./stacks-chunk-GFPXFCFC.js";import{b as ne,f as c,g as M,i as m}from"./stacks-chunk-LCNNL3CX.js";var Ke="In the page switcher",Si="Switcher label (optional)",ki="Defaults to the page name",$i=["switcherIcon","switcherColor","switcherText","switcherDisplayMode","hideFromSwitcher"],je="switcher-settings",hn=`${je}:resetDot`;function fn(e){return Xt(e,$i,t=>{let n=pe(t);return[n.switcherIcon,n.switcherColor,n.switcherText,n.switcherDisplayMode??"text",n.hideFromSwitcher]})}function gn(e){let t=pe(e);return t.hideFromSwitcher?"Hidden":t.switcherText??(t.switcherDisplayMode==="icon"?"Icon":"Shown")}function Be(e,t){return`${je}:typed:${e.pageId.toUpperCase()}:${t}`}function Fe(e,t){let n=e.uiState.get(Be(e,t));return typeof n=="string"?n:void 0}function Mi(){if(typeof document>"u")return null;let e=document.activeElement;for(;e?.shadowRoot?.activeElement;)e=e.shadowRoot.activeElement;return e}function Ti(e){let t=Mi(),n=typeof HTMLElement<"u"&&t instanceof HTMLElement?t.closest("[data-sw-field]")?.dataset.swField:void 0;for(let o of[...e.uiState.keys()])o.startsWith(`${je}:typed:`)&&(n===void 0||o!==Be(e,n))&&e.uiState.delete(o)}function _(e,t,n=!1){let o=e.uiState.delete(hn);e.busy||e.edit(t,n&&!o?{typing:!0}:void 0)}function Ue(e,t,n){let o=Be(e,t),i=s=>typeof HTMLInputElement<"u"&&s instanceof HTMLInputElement&&s.type==="text"&&!s.closest(".alpha");return c`<div class="ts-typing" data-sw-field=${t}
    @input=${{capture:!0,handleEvent:s=>{i(s.target)&&e.uiState.set(o,s.target.value)}}}
    @click=${{capture:!0,handleEvent:s=>{!(s.target instanceof Element)||s.target.closest(".reset-dot")===null||(e.endCoalesce(),e.uiState.set(hn,!0))}}}
    @change=${s=>{let l=s.target;typeof HTMLInputElement>"u"||!(l instanceof HTMLInputElement)||(l.type==="color"&&e.endCoalesce(),l.type==="checkbox"&&(e.uiState.delete(o),e.endCoalesce(),e.requestUpdate()))}}
    @focusout=${s=>{!i(s.target)||s.relatedTarget instanceof Node&&s.currentTarget.contains(s.relatedTarget)||(e.uiState.delete(o),e.endCoalesce(),e.requestUpdate())}}>${n}</div>`}function wn(e){Ti(e);let t=e.page,n=pe(t),o=n.switcherDisplayMode??"text",i=Jt.map(p=>[p,p==="icon"?"Icon":"Name"]),r=typeof t.name=="string"?t.name:"",a=p=>_(e,h=>_e(h,e.pageId,p)),s=(p,h=!1)=>_(e,w=>Yt(w,e.pageId,p),h),l=Ut(e),d=Zt(t),u=n.hideFromSwitcher,f=o==="icon";return c`
    ${S("Hidden",n.hideFromSwitcher,p=>_(e,h=>zt(h,e.pageId,p)),!1)}
    ${n.hideFromSwitcher?c`<div class="hint ts-under">The page stays on the ${l}. Only the switcher leaves it out.</div>`:m}
    ${u?m:k("Show as",i.some(([p])=>p===o)?o:"text",i,p=>_(e,h=>Gt(h,e.pageId,p)))}
    ${Ue(e,"switcherText",jt(Si,Fe(e,"switcherText")??n.switcherText??"",p=>_(e,h=>qt(h,e.pageId,p),!0),{placeholder:r}))}
    <div class="hint keep ts-under">${ki}</div>
    ${u?m:c`${f?c`<div class="ts-chips" role="group" aria-label="Switcher icon">
      <button type="button" class="pe-chip ${n.switcherIcon===void 0?"on":""}" aria-pressed=${n.switcherIcon===void 0?"true":"false"}
        title=${`The ${l} picks one from the page's first tile`} @click=${()=>_(e,p=>_e(p,e.pageId,""))}>Automatic icon</button>
    </div>
    ${Ue(e,"switcherIcon",ue({icons:e.icons,symbols:e.symbols,device:Ft(e),platform:e.platform},Fe(e,"switcherIcon")??n.switcherIcon??"",a,"sw:switcher-icon",{emptyText:`Picked by the ${l}`,tint:n.switcherColor}))}`:m}
    ${un({label:"Color",color:n.switcherColor,swatches:mt(d,!1),swatchesLabel:`Color: ${pt(d)} colors`,pickSwatch:p=>s(p),default:{title:`The ${l} picks a color for each page`,on:n.switcherColor===void 0,pick:()=>s(void 0)},custom:{shown:Fe(e,"switcherColor")??dn(n.switcherColor),pick:p=>{p!==void 0&&s(p,!0)}},wrap:p=>Ue(e,"switcherColor",p)})}
    <div class="hint ts-under">Left empty, the ${l} picks the ${f?"icon and color":"color"} itself.</div>`}`}var fe="color-mix(in srgb, var(--wa-hue-green) 55%, var(--wa-hue-blue))",yn={anywhere:"var(--wa-hue-purple)",switcher:"var(--wa-hue-blue)",entity:fe},bn={anywhere:"radial",switcher:"pages",entity:"tap"},b={look:"var(--wa-hue-pink)",motion:"var(--wa-hue-orange)",slots:"var(--wa-hue-blue)",names:fe,which:fe,pages:"var(--wa-hue-blue)",name:"var(--wa-hue-grey)",what:"var(--wa-hue-blue)",where:"var(--wa-hue-pink)",voice:"var(--wa-hue-purple)",icon:"var(--wa-hue-green)",shows:"var(--wa-hue-yellow)",page:fe};function kn(e,t,n,o,i,r,a=""){return c`<div class="mi-look">
    <div class="mi-look-title">${Kt(e,t,n,l=>r(l),l=>o.find(([d])=>d===l)?.[1]??l)}</div>
    <div class="mi-pics ${a}" role="group" aria-label=${e} style=${`--n:${o.length}`}>
      ${o.map(([l,d])=>{let u=l===t;return c`<button type="button" class="mi-pic ${u?"on":""}" aria-pressed=${u?"true":"false"} aria-label=${`${e}: ${d}`}
          @click=${()=>{l!==t&&r(l)}}>${i(l)}<span class="mi-pic-name">${d}</span></button>`})}
    </div>
  </div>`}function we(e,t,n,o,i){return c`<div class="mi-switch">${S(e,t,n,o)}<div class="hint mi-switch-hint">${i}</div></div>`}function Ri(e){return c`<div class="mi-wrap">${e}</div>`}function z(e,t){return ce(e).find(n=>n.key===t)}function Je(e,t){return typeof e=="number"&&typeof t=="number"?Math.abs(e-t)<1e-9:typeof e=="string"&&typeof t=="string"?e.toUpperCase()===t.toUpperCase():e===t}function Z(e,t,n){return ce(t).some(o=>n.includes(o.key)&&le(e,t,o)&&!Je(H(e,t,o),o.default))}function G(e,t,n){let o=z(t,n);if(o===void 0)return;let i=`style:${t}:${n}`;return{field:o,value:H(e.document,t,o),set:(r,a=!1)=>e.edit(s=>Wt(s,t,n,r),a?i:void 0)}}function Ye(e){return typeof e.value=="number"?e.value:Number(e.field.default)}function ye(e,t){return t===void 0?m:q(e,Ye(t),n=>t.set(n,!0),{min:t.field.min??0,max:t.field.max??1,step:t.field.step??.01,def:Number(t.field.default)})}function xn(e,t,n,o){if(t===void 0)return m;let i=t.value===!0?"on":"off",r=t.field.default===!0?"on":"off";return kn(e,i,r,[["off",n[0]],["on",n[1]]],a=>o(a==="on"),a=>t.set(a==="on"))}var Ei=["showIconBubble","backgroundDim","showNeonOutline","showContextLabel","glowIntensity"],$n=["entranceStyle","beamStyle","beamColor","beamIntensity","showFingerShadow"],vn=[[.4,"Light"],[.65,"Medium"],[1,"Full"]];function Pi(e){return c`<span class="mi-well mi-backdrop ${e?"glass":""}" aria-hidden="true">
    <span class="mi-tiles"><i></i><i></i><i></i><i></i></span><span class="mi-veil"></span>
    <span class="mi-ring"><i></i><i></i><i></i></span>
  </span>`}function Ai(e){return c`<span class="mi-well mi-buttons ${e?"neon":""}" aria-hidden="true"><i></i><i></i><i></i></span>`}function Ci(e){if(e===void 0)return m;let t=Ye(e),n=(e.field.presets??vn.map(([i,r])=>({value:i,label:r}))).map(i=>[String(i.value),vn.find(([r])=>Je(r,i.value))?.[1]??i.label]),o=n.find(([i])=>Je(Number(i),t))?.[0]??"";return c`${k("How dark",o,n,i=>e.set(Number(i)),{def:String(e.field.default)})}
    ${ye("Exact",e)}`}function Mn(e,t={}){let n=o=>G(e,"quickAction",o);return c`
    ${xn("Behind the ring",n("showIconBubble"),["Solid","Glass"],Pi)}
    ${Ci(n("backgroundDim"))}
    ${xn("Buttons",n("showNeonOutline"),["Plain","Neon"],Ai)}
    ${t.names===!1?m:qe(e)}
    ${ye("Glow",n("glowIntensity"))}`}var Tn=Ei.filter(e=>e!=="showContextLabel"),Rn=["showContextLabel"];function qe(e){let t=G(e,"quickAction","showContextLabel");return t===void 0?m:we("Names under the buttons",t.value===!0,n=>t.set(n),t.field.default===!0,"Each slot's name shows under its button.")}function En(e){let t=z("quickAction","showContextLabel");return t===void 0?"":H(e,"quickAction",t)===!0?"Shown under buttons":"Hidden under buttons"}function Pn(e){let t=n=>{let o=z("quickAction",n);return o===void 0?void 0:H(e,"quickAction",o)};return`${t("showIconBubble")===!0?"Glass":"Solid"}, ${t("showNeonOutline")===!0?"Neon":"Plain"} buttons`}function Ii(){let e=V("BeamStyle");return[...e.filter(([t])=>t==="none"),...e.filter(([t])=>t!=="none")]}function Hi(e){let t=M``;switch(e){case"sectorWedge":t=M`<path class="b soft" d="M9 14 L33 5 A10 10 0 0 1 33 23 Z" />`;break;case"auroraWash":t=M`<path class="b faint" d="M9 14 C17 4 25 4 33 14 C25 24 17 24 9 14 Z" /><path class="b soft" d="M9 14 C18 9 25 9 33 14 C25 19 18 19 9 14 Z" />`;break;case"radiantBloom":t=M`<circle class="b faint" cx="33" cy="14" r="9" /><circle class="b soft" cx="33" cy="14" r="6" /><path class="l" d="M9 14 H27" />`;break;case"ripplePulse":t=M`<circle class="r" cx="33" cy="14" r="6" /><circle class="r faint" cx="33" cy="14" r="9.5" /><path class="l dash" d="M9 14 H26" />`;break;case"wakeWave":t=M`<path class="l" d="M9 14 Q13 8 17 14 T25 14 T33 14" /><path class="l faint" d="M9 17 Q13 11 17 17 T25 17 T33 17" />`;break}return c`<span class="mi-well mi-beam" aria-hidden="true"><svg viewBox="0 0 42 28" width="42" height="28">
    ${t}<circle class="dot" cx="9" cy="14" r="2.6" /><circle class="dot" cx="33" cy="14" r="3.4" />
  </svg></span>`}function Oi(e,t){if(t===void 0||!le(e.document,"quickAction",t.field))return m;let n=typeof t.value=="string"?t.value:String(t.field.default),o=t.field.swatches;return c`<div class="ts-no-alpha">${de("Beam color",n,i=>{i!==void 0&&t.set(i,!0)},!1,String(t.field.default))}</div>
    ${o===void 0?m:c`<div class="ts-swatch-row"><div class="ts-swatches" role="group" aria-label="Beam color">
      ${o.map(i=>{let r=i.toUpperCase()===n.toUpperCase();return c`<button type="button" class="ts-swatch ${r?"on":""}" aria-pressed=${r?"true":"false"} title=${i} aria-label=${i}
          style=${`--sw:${i}`} @click=${()=>t.set(i)}></button>`})}</div></div>`}`}function An(e){let t=a=>G(e,"quickAction",a),n=t("entranceStyle"),o=t("beamStyle"),i=t("beamIntensity"),r=t("showFingerShadow");return c`
    ${n===void 0?m:Ri(k("Opening",String(n.value),V("EntranceStyle"),a=>n.set(a),{def:String(n.field.default)}))}
    ${o===void 0?m:kn("Beam from your finger to the slot",String(o.value),String(o.field.default),Ii(),Hi,a=>o.set(a),"beams")}
    ${Oi(e,t("beamColor"))}
    ${i===void 0||!le(e.document,"quickAction",i.field)?m:ye("Beam strength",i)}
    ${r===void 0?m:we("Finger shadow",r.value===!0,a=>r.set(a),r.field.default===!0,"A soft dark spot where your finger rests.")}`}function Cn(e){let t=a=>{let s=z("quickAction",a);return s===void 0?"":String(H(e,"quickAction",s))},n=(a,s)=>V(a).find(([l])=>l===s)?.[1]??s,o=t("beamStyle"),i=t("entranceStyle");return`${i==="none"?"No opening motion":`Opening ${n("EntranceStyle",i).toLowerCase()}`}, ${o==="none"?"no beam":`${n("BeamStyle",o).toLowerCase()} beam`}`}var In=["glowIntensity","selectedScale"];function W(e){return Math.round(e*1e3)/10}function Hn(e){let t=G(e,"pageSwitcher","glowIntensity"),n=G(e,"pageSwitcher","selectedScale");return c`${ye("Glow",t)}
    ${n===void 0?m:q("Picked page size",W(Ye(n)),o=>n.set(Math.round(o*100)/1e4,!0),{min:W(n.field.min??1),max:W(n.field.max??1.5),step:W(n.field.step??.05),def:W(Number(n.field.default)),unit:"%",format:o=>`${Math.round(o)}%`})}`}function On(e){let t=z("pageSwitcher","selectedScale"),n=t===void 0?void 0:H(e,"pageSwitcher",t);return typeof n=="number"?`Picked page ${Math.round(W(n))}%`:""}function ge(e,t,n,o){return e.render(t,n,o)??c`<span class="mi-glyph-dot" style=${`background:${o}`}></span>`}var Ln=["light","switch","lock","cover","climate","media_player"],Li={media_player:"Media player"};function Nn(e,t,n,o,i){let r=n.some(s=>s.domain===t),a=r?[["","Pick another type"],...o]:[...o];return c`<div class="mi-pics mi-types" role="group" aria-label="Types">
      ${n.map(s=>{let l=s.domain===t,d=Li[s.domain]??s.label;return c`<button type="button" class="mi-pic mi-type ${l?"on":""}" aria-pressed=${l?"true":"false"} data-type=${s.domain}
          @click=${()=>{l||i(s.domain)}}><span class="mi-icon-well" aria-hidden="true">${ge(e,s.icon,16,s.color)}</span><span class="mi-pic-name">${d}</span></button>`})}
    </div>
    ${P("More types",r?"":t,a,s=>{s!==""&&s!==t&&i(s)},{snapBack:!0})}`}function Vn(e,t,n,o){return c`<div class="mi-acts">${n.map(i=>c`<div class="mi-act-group" role="group" aria-label=${i.heading}>
    <div class="mi-act-h">${i.heading}</div>
    <div class="mi-act-grid">${i.tiles.map(r=>{let a=r.raw===t,s=!a&&r.why!==void 0;return c`<button type="button" class="mi-act ${a?"on":""}" aria-pressed=${a?"true":"false"} ?disabled=${s} data-action=${r.raw}
        title=${r.why??m} @click=${()=>{a||o(r.raw)}}>
        <span class="mi-icon-well" aria-hidden="true">${ge(e,r.icon,14,r.color)}</span>
        <span class="mi-act-t"><span class="mi-act-name">${r.label}</span>
          ${r.why===void 0||a?m:c`<small class="mi-act-why">${r.why}</small>`}</span>
      </button>`})}</div>
  </div>`)}</div>`}var Ni=[["topLeft","topCenter","topRight"],["leftCenter",null,"rightCenter"],["bottomLeft","bottomCenter","bottomRight"]];function Sn(e){return e.here?e.holder===void 0?`${e.label}, here now`:`${e.label}, here now, shared with ${e.holder.name}`:e.holder===void 0?`${e.label}, move here`:`${e.label}, swap with ${e.holder.name}`}function _n(e,t,n,o){let i=new Map(n.map(a=>[a.position,a])),r=a=>{if(a===null)return c`<span class="mi-where-finger" aria-hidden="true"><i></i></span>`;let s=i.get(a);if(s===void 0)return c`<span class="mi-where-cell" aria-hidden="true"></span>`;let l=s.here?"here":s.holder===void 0?"free":"held",d=s.here?ge(e,t.icon,14,t.color):s.holder===void 0?T("plus"):ge(e,s.holder.icon,13,s.holder.color);return c`<button type="button" class="mi-where-cell ${l}" data-place=${a} aria-label=${Sn(s)} title=${Sn(s)}
      aria-current=${s.here?"true":"false"} style=${s.here?`--c:${t.color}`:m}
      @click=${()=>{s.here||o(a)}}>${d}</button>`};return c`<div class="mi-where">
    <div class="mi-where-ring" role="group" aria-label="Place on the ring">${Ni.map(a=>a.map(r))}</div>
    <p class="hint mi-where-note">Click a place to move it there. A place that holds another slot swaps with it.</p>
  </div>`}var Qo=ne`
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
`;var A=me.routing;function Ge(e){return A.actions.find(t=>t.action===e)}function O(e){return Ge(e)?.keys??[]}function $(e){return Object.hasOwn(A.keys,e)?A.keys[e]:void 0}function F(e){return ut(e.voiceConfig)?e.voiceConfig:{}}function Vi(e,t){let n=A.legacy[`${e}.${t}`];return n===void 0?t:/reads as (\w+)/.exec(n)?.[1]??t}function C(e,t){let n=$(t);if(n===void 0)return;let o=Object.hasOwn(e,t)?e[t]:void 0;switch(n.type){case"enum":{let i=A.enums[n.enum??""]??[];return typeof o=="string"&&i.includes(o)?Vi(t,o):n.default}case"bool":return typeof o=="boolean"?o:n.default;case"int":{if(typeof o!="number"||!Number.isFinite(o))return n.default;let[i,r]=n.clamp??[-1/0,1/0];return Math.min(r,Math.max(i,Math.round(o)))}case"entity":return typeof o=="string"?o.trim():n.default;case"array":return Array.isArray(o)?o.filter(i=>typeof i=="string"):n.default}}function Dn(e,t){let n=$(t)?.shownWhen;if(n===void 0)return!0;let o=/^(\w+) is (not )?(.+)$/.exec(n.trim());if(o===null)return!0;let i=C(e,o[1]),r=o[3].split(/\s+or\s+/).map(s=>s.trim()),a=typeof i=="string"&&r.includes(i);return o[2]===void 0?a:!a}function be(e,t){let n=$(t);if(n?.type!=="enum")return[];let o=A.labels[n.enum??""]??{},i=A.offered[t]??A.enums[n.enum??""]??[],r=C(e,t);return(typeof r=="string"&&!i.includes(r)?[r,...i]:i).map(s=>[s,o[s]??s])}function Fn(e){return $(e)?.label??_i[e]??e}var _i={assistAutoSendOnPause:"Send When I Pause",broadcastImmediateListen:"Start Listening Immediately"};function ze(e,t,n){let o=$(t);if(o===void 0)return e;let i;switch(o.type){case"enum":if(typeof n!="string"||!be(e,t).some(([a])=>a===n))return e;i=n;break;case"bool":if(typeof n!="boolean")return e;i=n;break;case"int":{if(typeof n!="number"||!Number.isFinite(n))return e;let[a,s]=o.clamp??[-1/0,1/0];i=Math.min(s,Math.max(a,Math.round(n)));break}case"entity":{if(n!==void 0&&typeof n!="string")return e;let a=(n??"").trim();if(a==="")return De(e,t);i=a;break}case"array":{if(!Array.isArray(n)||!n.every(s=>typeof s=="string"))return e;let a=[...new Set(n.map(s=>s.trim()).filter(s=>s!==""))];if(a.length===0)return De(e,t);i=a;break}}return(Object.hasOwn(e,t)?$e(e[t],i):$e(C(e,t),i))?e:he(e,t,i)}function Un(e,t,n,o){let i=C(e,t),r=Array.isArray(i)?i:[];return o===r.includes(n)?e:ze(e,t,o?[...r,n]:r.filter(a=>a!==n))}function Wi(e,t){switch(e.fallsBackTo){case"defaultAssistAgentId":return t?.agent;case"defaultTTSEngine":return t?.engine;case"defaultSpeakers":return t?.speakers;default:return}}function Di(e,t){let n=$(t);if(n?.fallsBackTo===void 0)return!1;let o=n.fallsBackWhen;if(o===void 0)return!0;let i=t.startsWith("assist")?"assistReplyOutputMode":t.startsWith("speakMessage")?"speakMessageOutputMode":"broadcastTargetMode",r=C(e,i);return typeof r=="string"&&o.includes(r)}function Ze(e,t,n,o){let i=$(t);if(i===void 0)return"None";if(!Di(e,t))return i.type==="array"?"None":"Not set";if(n===void 0)return"Default";let r=Wi(i,n);return typeof r=="string"&&r.trim()!==""?`Default (${o(r.trim())})`:Array.isArray(r)&&r.length>0?`Default (${r.map(o).join(", ")})`:i.fallsBackTo==="defaultAssistAgentId"?"Default (Home Assistant default)":"Default (Not set)"}function Wn(e){return Array.isArray(e)?e.filter(t=>typeof t=="string"):[]}function D(e,t){let n=t.toUpperCase();return e.some(o=>o.toUpperCase()===n)}function xe(e,t,n){let o=Wn(t),i=Wn(n);return e.filter(r=>!D(o,r)&&(i.length===0||D(i,r)))}function Fi(e,t){return{hiddenPhraseIds:e.filter(n=>!D(t,n)),knownPhraseIds:e.slice()}}function Kn(e,t,n,o){if(!D(t,n))return e;let i=xe(t,e.hiddenPhraseIds,e.knownPhraseIds);if(D(i,n)===o)return e;let r=o?t.filter(s=>D(i,s)||s.toUpperCase()===n.toUpperCase()):i.filter(s=>s.toUpperCase()!==n.toUpperCase()),a=Fi(t,r);return he(he(e,"hiddenPhraseIds",a.hiddenPhraseIds),"knownPhraseIds",a.knownPhraseIds)}function jn(e){if(e!==void 0)return{agent:e.defaultAssistAgentId,engine:e.defaultTTSEngine,speakers:e.defaultSpeakers??[]}}function Ui(e,t,n,o,i){return re(e,t,n,r=>{if(!O(y(r)).includes(o))return r;let a=F(r),s=ze(a,o,i);return s===a?r:Me(r,"voiceConfig",s)})}function Ki(e,t,n,o,i,r){return re(e,t,n,a=>{if(!O(y(a)).includes(o))return a;let s=F(a),l=Un(s,o,i,r);return l===s?a:Me(a,"voiceConfig",l)})}function ji(e,t,n,o,i,r){return re(e,t,n,a=>y(a)==="ttsMenu"?Kn(a,o,i,r):a)}function Bn(e){return Object.keys(F(e)).some(t=>O(y(e)).includes(t))}function Jn(e,t){let n=e.states[t]?.attributes?.friendly_name;return typeof n=="string"&&n.trim()!==""?n:t}function Bi(e,t,n,o){let i=rn(e.hass.states),r=We(i,n),a=s=>S(s.missing?`${s.entityId} (not found)`:s.name,n.includes(s.entityId),l=>o(s.entityId,l));return c`<div class="me-sub-h">${t}</div>
    <div class="me-voice-list" role="group" aria-label=${t}>
      ${r.length===0?c`<div class="hint">No media players in Home Assistant.</div>`:r.map(a)}
    </div>`}function Ji(e,t,n,o){let i=$(n),r=jn(e.voice?.defaults),a=i?.domain==="conversation"?nn(e.hass.states):on(e.hass.states,Object.keys(e.hass.services?.tts??{}),void 0),s=We(a,o===""?[]:[o]);return[["",Ze(t,n,r,d=>s.find(u=>u.entityId===d&&!u.missing)?.name??Jn(e.hass,d))],...s.map(d=>[d.entityId,d.missing?`${d.entityId} (not found)`:d.name])]}function Yi(e,t,n,o,i){let r=$(i);if(r===void 0||!Dn(o,i))return m;let a=Fn(i),s=C(o,i),l=(d,u)=>e.edit(f=>Ui(f,t,n,i,d),u);switch(r.type){case"enum":return P(a,String(s),be(o,i),d=>l(d),{snapBack:!0,def:String(r.default)});case"bool":return S(a,s===!0,d=>l(d),r.default);case"int":{let d=typeof s=="number"?s:Number(r.default),u=me.volume,[f,p]=r.clamp??[u.min,u.max];return c`${q(a,d,h=>l(h,`slot:${n}:${i}`),{min:f,max:p,step:u.step,def:Number(r.default),format:h=>`${Math.round(h)}${u.unit}`})}
        <div class="ts-after">${u.presets.map(h=>c`<button type="button" class="pe-chip ${h.value===d?"on":""}"
          aria-pressed=${h.value===d?"true":"false"} @click=${()=>l(h.value)}>${h.label} ${h.value}%</button>`)}</div>`}case"entity":{let d=typeof s=="string"?s:"";return P(a,d,Ji(e,o,i,d),u=>l(u===""?void 0:u),{snapBack:!0})}case"array":{let d=Array.isArray(s)?s:[],u=jn(e.voice?.defaults),f=r.whenBlank!==void 0?`None picked: ${r.whenBlank}.`:r.fallsBackTo!==void 0?`None picked: ${Ze(o,i,u,p=>Jn(e.hass,p))}.`:"None picked.";return c`${Bi(e,a,d,(p,h)=>e.edit(w=>Ki(w,t,n,i,p,h)))}
        <div class="hint ${d.length===0&&r.fallsBackTo===void 0&&r.whenBlank===void 0?"warn":""}">${d.length===0?f:`${d.length} picked.`}</div>`}}}function qi(e,t,n){let o=typeof n.id=="string"?n.id:"",i=F(n),r=O(y(n));return c`${e.voice?.defaults===void 0?c`<div class="hint">${pn}.</div>`:m}
    ${r.map(a=>Yi(e,t,o,i,a))}`}function Gi(e,t,n){let o=typeof n.id=="string"?n.id:"",i=e.voice?.phrases;if(i===void 0)return c`<div class="hint">No voice settings saved for this watch yet. Save them once in Voice to pick the phrases this slot shows.</div>`;if(i.length===0)return c`<div class="hint">No phrases yet. Add them in Voice.</div>`;let r=i.map(u=>u.id),a=xe(r,n.hiddenPhraseIds,n.knownPhraseIds),s=Array.isArray(n.knownPhraseIds)?n.knownPhraseIds.filter(u=>typeof u=="string"):[],l=s.length>0&&r.some(u=>!s.some(f=>f.toUpperCase()===u.toUpperCase())),d=u=>a.some(f=>f.toUpperCase()===u.toUpperCase());return c`<div class="me-sub-h">${Ge("ttsMenu")?.slotLabel??"Phrase List"}</div>
    <div class="me-voice-list" role="group" aria-label="Phrases this slot shows">
      ${i.map(u=>S(u.name,d(u.id),f=>e.edit(p=>ji(p,t,o,r,u.id,f))))}
    </div>
    <div class="hint">${a.length===0?"No phrase shows: the list on the watch is empty.":`${a.length} of ${i.length} show on the watch.`}</div>
    ${l?c`<div class="hint">A phrase added after this slot's list was set stays hidden here until it is ticked.</div>`:m}`}function Xe(e,t,n){let o=y(n);if(o==="ttsMenu")return Gi(e,t,n);if(O(o).length>0)return qi(e,t,n)}function Yn(e,t){let n=y(t);if(n==="ttsMenu"){let a=e.voice?.phrases;return a===void 0?"":`${xe(a.map(l=>l.id),t.hiddenPhraseIds,t.knownPhraseIds).length} of ${a.length} phrases`}let o=F(t),i=O(n)[0];if(i===void 0)return"";let r=C(o,i);return be(o,i).find(([a])=>a===r)?.[1]??""}var Zn=[["anywhere","Anywhere menu"],["entity","Entity quick menu"],["switcher","Page switcher"]];function Ar(e){return e==="entity"?["entity"]:["anywhere","switcher"]}var Xn="Each page's icon, color and name are set here: pick a page in the Pages card.",zi="Pick a page in the Pages card to set how it shows here.",Zi={anywhere:"Opens on any screen. Your shortcuts for the whole watch.",entity:"Opens over a tile. Controls for that kind of thing.",switcher:"Jumps to another page. Set how each page shows."},Xi={anywhere:"Opens on any screen. Each place around the ring holds one slot.",entity:"Opens over a tile. Each type of entity has its own menu, and an entity can have a menu of its own.",switcher:Xn},Qi="Click a slot or its label to edit it. Click anywhere else for the menu's look.",Qn=.36,ei=44,ti=22;function Cr(e,t){let n=Math.min(e.width,e.height),o=i=>Math.round(i*1e4)/1e4;return{x:o(.5+(t.x-.5)*n/e.width),y:o(.5+(t.y-.5)*n/e.height)}}function eo(e,t,n=Qn){let o=(270-e*360/Math.max(1,t))*Math.PI/180,i=r=>Math.round(r*1e4)/1e4;return{x:i(.5+n*Math.cos(o)),y:i(.5+n*Math.sin(o))}}var ni="wrist-assistant-panel.menus.zoom.v1";function Ir(e=Ne()){try{let t=e?.getItem(ni);if(t==null||t==="")return;let n=Number(t);return sn.includes(n)?n:void 0}catch{return}}function Hr(e,t=Ne()){try{t?.setItem(ni,e===void 0?"":String(e))}catch{}}var to="#26a69a",no=ot.complication;function X(e,t,n){return`${e} ${e===1?t:n}`}function U(e,t){let n=e.states[t]?.attributes?.friendly_name;return typeof n=="string"&&n.trim()!==""?n:t}function ii(e,t){return{entityId:t,displayName:t===""?"":U(e,t),domain:oe(t)}}function io(e,t,n,o){return e.icons.render(t,n,o)??c`<span class="me-glyph-dot" style=${`background:${o}`}></span>`}function j(e){return I(y(e))===void 0?{icon:B.unknownActionIcon,color:B.unknownActionColor}:{icon:typeof e.icon=="string"&&e.icon!==""?e.icon:"circle",color:typeof e.color=="string"?e.color:"#FFFFFF"}}function oi(e){let t=y(e);if(t==="triggerEntity"){let o=J(e).entityId;return Re(oe(typeof o=="string"?o:""))}let n=I(t);return n===void 0?void 0:{icon:n.icon,color:n.color}}function v(e,t){return e.toUpperCase()===t.toUpperCase()}function oo(e,t){return e.toUpperCase()===t.toUpperCase()}function ro(e,t){let n=y(t),o=J(t),i=I(n);for(let r of i?.payload??[]){let a=o[r.key];if(!(typeof a!="string"||a==="")){if(r.type==="entity")return U(e.hass,a);if(r.target==="page")return e.targets.pages.find(s=>v(s.id,a))?.name??"A page not in the pages";if(r.target==="statusPage")return e.targets.statusPages.find(s=>v(s.id,a))?.name??"A status page";if(r.target==="httpAction")return e.targets.httpActions.find(s=>v(s.id,a))?.name??"An HTTP action";if(r.target==="ttsPhrase"){let s=e.targets.phrases;return s?.find(l=>v(l.id,a))?.name??(s===void 0?"A phrase":"A phrase that is gone")}}}}function tt(e,t){return ro(e,t)??ie(y(t))}function K(e){return Y(e)?.label??e}var ri="me:menu",si="me:er:mode",ai="me:er:domain",et="me:er:entity",Qe="me:er:add";function R(e){let t=e.uiState.get(ri);return t==="entity"||t==="switcher"?t:"anywhere"}function ci(e,t){t!==R(e)&&e.uiState.delete(Q),e.uiState.set(ri,t),e.requestUpdate()}function Or(e,t){for(let n of[...e.uiState.keys()])n.startsWith(hi)&&e.uiState.delete(n);e.uiState.delete(Q),ci(e,t)}var Q="me:sw:page";function li(e){return e.switcherRows??e.switcherPages.map(t=>({...t,hidden:!1}))}function ee(e){if(R(e)!=="switcher")return;let t=e.uiState.get(Q);if(typeof t=="string")return li(e).find(n=>v(n.id,t))}function nt(e,t){t===void 0?e.uiState.delete(Q):e.uiState.set(Q,t),e.requestUpdate()}function di(e){let t=ee(e);return t===void 0?void 0:e.switcherSettings?.(t.id)}function so(e){return Zn.find(([t])=>t===e)?.[1]??e}function ui(e){return e.uiState.get(si)==="entity"?"entity":"domain"}function pi(e){let t=e.uiState.get(ai);return typeof t=="string"&&Y(t)!==void 0?t:"light"}function mi(e){let t=Le(e.document),n=e.uiState.get(et);return typeof n=="string"&&t.includes(n)?n:t[0]}function te(e){switch(R(e)){case"anywhere":return N;case"entity":return ve(e);case"switcher":return}}function ve(e){if(ui(e)==="domain")return{list:"domain",domain:pi(e)};let t=mi(e);return t===void 0?void 0:{list:"entity",entityId:t}}function Lr(e,t){return t.list==="anywhere"?"Anywhere menu":t.list==="domain"?`${K(t.domain)} menu`:`${U(e.hass,t.entityId)} menu`}var hi="me:sel:";function fi(e){return`${hi}${xt(e)}`}function it(e,t){let n=e.uiState.get(fi(t));if(typeof n=="string")return E(e.document,t).find(o=>v(x(o),n))}function Se(e,t,n){e.uiState.set(fi(t),n),e.requestUpdate()}function Nr(e){if(ee(e)!==void 0)return nt(e,void 0),!0;let t=te(e);return t===void 0||it(e,t)===void 0?!1:(Se(e,t,void 0),!0)}function ao(e,t,n){let o;e.edit(i=>{let r=Tt(i,t,{...n===void 0?{}:{position:n},targets:e.targets});return o=r.id,r.document}),o!==void 0&&Se(e,t,o)}function qn(e){let n=(o,i)=>Math.round((i+(o-.5)/Qn*8)*100)/100;return c`<span class="thumb me-ring-thumb" aria-hidden="true"><svg viewBox=${`0 0 ${ei} ${ti}`}>
    <circle cx="22" cy="11" r=${8} class="me-thumb-track"></circle>
    ${e.map(o=>M`<circle cx=${n(o.x,22)} cy=${n(o.y,11)} r="2.2" fill=${o.color}></circle>`)}
  </svg></span>`}function co(e,t){return t===void 0?[]:E(e.document,t).flatMap(n=>{if(n.isVisible===!1)return[];let o=St(typeof n.position=="string"?n.position:"");return o===void 0?[]:[{...o,color:j(n).color}]})}function lo(e,t){if(t==="switcher")return X(e.switcherPages.length,"page","pages");let n=t==="anywhere"?N:ve(e);return n===void 0?"none yet":X(E(e.document,n).length,"slot","slots")}function uo(e,t){if(t==="switcher"){let n=e.switcherPages;return qn(n.map((o,i)=>({...eo(i,n.length),color:o.color})))}return qn(co(e,t==="anywhere"?N:ve(e)))}var po="Round shortcut menus on your watch. Each opens with its own gesture. Pick one to see how it opens, then click its slots to choose what they do.",mo="Each kind is its own menu. A device keeps one of each.";function Vr(e){let t=R(e);return c`<nav class="me-rail me-menus-card" aria-label="Menus" title=${po}>
    <div class="me-rail-list me-menu-list" role="list">
      ${Zn.filter(([n])=>e.sections===void 0||e.sections.includes(n)).map(([n,o])=>{let i=n===t,r=()=>{i||ci(e,n)};return c`<div class="me-rail-row me-menu-row ${i?"on":""}" data-menu=${n} role="listitem" tabindex="0"
          aria-current=${i?"true":"false"} aria-label=${o} title=${Zi[n]} style=${`--h:${yn[n]}`}
          @click=${r}
          @keydown=${a=>{a.target!==a.currentTarget||a.key!=="Enter"&&a.key!==" "||(a.preventDefault(),r())}}>
          <span class="me-rail-ic" aria-hidden="true">${T(bn[n])}</span>
          <span class="me-rail-t"><b>${o}</b><small class="me-menu-count">${lo(e,n)}</small></span>
          ${uo(e,n)}
        </div>`})}
    </div>
    <p class="me-rail-note">${mo}</p>
  </nav>`}function gi(e,t,n){return c`<span class="thumb me-thumb" style=${`--c:${n}`} aria-hidden="true"><span class="me-thumb-glyph">${io(e,t,14,n)}</span></span>`}function Gn(e,t){return t===void 0||t.list==="anywhere"?"By entity: none has a menu of its own yet":t.list==="domain"?`${K(t.domain)} menu, by type`:`${U(e.hass,t.entityId)}'s own menu`}function ho(e){return e.hidden?"Not in the switcher":e.text===void 0?"Shown as its icon":e.text===e.name?"Shown by name":`Shown as ${e.text}`}function fo(e,t,n){let o=n!==void 0&&v(n.id,t.id),i=ho(t),r=()=>nt(e,t.id);return c`<div class="layer me-page-row ${o?"hl":""} ${t.hidden?"dim":""}" data-page=${t.id} style=${`--k:${t.color}`}
    role="listitem" tabindex="0" aria-current=${o?"true":"false"} aria-label=${t.name}
    title=${`${t.name} \xB7 ${i}`}
    @click=${a=>{a.target instanceof Element&&a.target.closest("button")||r()}}
    @keydown=${a=>{a.target!==a.currentTarget||a.key!=="Enter"&&a.key!==" "||(a.preventDefault(),r())}}>
    <span class="grip" aria-hidden="true"></span>
    ${gi(e,t.icon,t.color)}
    <span class="name"><b><span class="nm-t">${t.name}</span></b><small>${i}</small></span>
    <span class="right"><span class="badges">${t.hidden?c`<span class="badge">hidden</span>`:m}</span></span>
  </div>`}function go(e){let t=li(e),n=ee(e),o=t.filter(i=>i.hidden).length;return c`<section class="card lc me-slots-card" aria-label="Pages"
    style=${`--c: var(--wa-lc-layers, #4a7fe8); --thumb-w: ${ei}px; --thumb-h: ${ti}px`}>
    <div class="lc-head">
      <span class="swatch">${T("pages")}</span><span class="lc-title">Pages</span>
      <span class="lc-sub">${X(t.length,"page","pages")}${o===0?"":`, ${o} hidden`}</span>
    </div>
    ${t.length===0?c`<div class="lc-note">No page shows in the switcher.</div>`:c`<div class="layers me-page-list" role="list">${t.map(i=>fo(e,i,n))}</div>`}
  </section>`}function _r(e){return R(e)==="switcher"?go(e):m}function Wr(e){if(R(e)==="switcher")return[X(e.switcherPages.length,"page","pages")];let t=te(e);if(t===void 0)return[Gn(e,t)];let n=X(E(e.document,t).length,"slot","slots");return t.list==="anywhere"?[n]:[Gn(e,t),n]}function Dr(e){return R(e)==="switcher"?Xn:te(e)===void 0?"Add an entity in the menu's settings to give it a menu of its own.":Qi}function wo(e){let t=ee(e),n=di(e);if(t!==void 0&&n!==void 0)return{context:`page:${t.id}`,specs:[yo(e,n)]};let o=te(e),i=o===void 0?void 0:it(e,o);if(i!==void 0&&o!==void 0)return{context:`slot:${x(i)}`,specs:Oo(e,o,i)};let r=R(e);return{context:`menu:${r}`,specs:Wo(e,r)}}function Fr(e){let t=R(e),n=so(t),o=te(e),i=o===void 0?void 0:it(e,o),r=ee(e),a=di(e),{context:s,specs:l}=wo(e),d=l.filter(h=>h!==m&&h.body!==m).map(h=>h.key),u=d.some(h=>ct(e.uiState,h)),f,p=m;if(r!==void 0&&a!==void 0)f=c`<div class="crumbs"><button class="root" title="The switcher's own style" @click=${()=>nt(e,void 0)}>${n}</button><span class="sep">›</span><span class="kchip" style=${`--k:${no}`}>Page</span><span class="nm" title=${r.name}>${r.name}</span></div>`;else if(i===void 0||o===void 0)f=c`<div class="crumbs"><span class="kchip" style=${`--k:${to}`}>Menu</span><span class="nm" title=${Xi[t]}>${n}</span></div>`,p=c`<p class="me-menu-note me-pick-note">${t==="switcher"?zi:_o}</p>`;else{let h=tt(e,i),w=x(i);f=c`<div class="crumbs"><button class="root" title="Edit the menu" @click=${()=>Se(e,o,void 0)}>${n}</button><span class="sep">›</span><span class="kchip" style=${`--k:${j(i).color}`}>Slot</span><span class="nm me-name" title=${`${h}. A slot is named by what it runs, else by its action.`}>${h}</span></div>`,p=c`<div class="me-acts">
      <button type="button" class="pe-btn pe-danger" ?disabled=${e.busy} title="Remove this slot from the menu"
        @click=${()=>e.edit(g=>Rt(g,o,w))}>${T("delete")}<span>Remove</span></button>
    </div>`}return c`<div class="insp-head me-insp-head">
      ${f}
      ${d.length<2?m:c`<button class="expand icon" title=${u?"Fold every section":"Open every section"} aria-label=${u?"Fold all":"Open all"}
        @click=${()=>{for(let h of d)e.uiState.set(h,!u);e.requestUpdate()}}>${T(u?"foldAll":"unfoldAll")}</button>`}
    </div>
    <div class="insp-body me-insp">${dt(e.uiState,l,s,()=>e.requestUpdate(),"me-ff")}${p}</div>`}function yo(e,t){let n=t.page;return{key:"mf:page",title:Ke,short:"Switcher",icon:"watch",hue:b.page,summary:gn(n),changed:fn(n),body:c`<fieldset class="ts-body me-body" ?disabled=${e.busy} aria-label=${Ke}>${wn(t)}</fieldset>`}}var bo={triggerMode:"Mode",confirmOnRelease:"Confirm on release",showBanner:"Show banner",bannerSeconds:"Banner seconds",openOnRelease:"Open on release",instanceSwitchBehavior:"Behavior",phraseId:"Phrase"};function wi(e,t){return t.key==="entityId"?t.target==="httpAction"?"HTTP action":e==="runScene"?"Scene":e==="runScript"?"Script":"Entity":t.key==="pageId"?t.target==="statusPage"?"Status page":"Page":bo[t.key]??t.key}var xo={navigation:"Go around",quickAction:"Do something",information:"Show something",remote:"Remote control"};function vo(e,t){if(t==="entityControl"){let n=vt(e)??"all";return n==="all"?"Any entity":K(n)}return xo[t]??ht(t)}function So(e,t,n){let o=y(n),i=Mt(t),r=s=>{let l=I(s),d=l===void 0?{icon:B.unknownActionIcon,color:B.unknownActionColor}:l,u=s===o?void 0:ft(s,e.targets);return{raw:s,label:ie(s),icon:d.icon,color:d.color,...u===void 0?{}:{why:u}}};return[...i.some(s=>s.actions.includes(o))?[]:[{heading:"Now",tiles:[r(o)]}],...i.map(s=>({heading:vo(t,s.category),tiles:s.actions.map(r)}))]}function ko(e){return e.needsSetup===!0?`${e.name} (needs setup)`:e.source==="iphone"?`${e.name} (on the iPhone)`:e.name}function zn(){return c`<button type="button" class="link" @click=${mn}>Open HTTP actions</button>`}function $o(e,t,n){let o=t.find(i=>v(i.id,n));return o?.source==="home"&&o.needsSetup===!0?c`<div class="hint warn ts-under">Needs setup. ${zn()}</div>`:e.httpLibrary!==void 0&&t.length===0?c`<div class="hint ts-under">${tn} ${zn()}</div>`:!e.catalogKnown&&e.httpLibrary!=="held"?c`<div class="hint ts-under">No HTTP actions to list yet.</div>`:m}function Mo(e,t,n,o,i){let r=x(n),a=J(n)[i.key],s=typeof a=="string"?a:"",l=i.target==="page"?e.targets.pages:i.target==="statusPage"?e.targets.statusPages:i.target==="ttsPhrase"?e.targets.phrases??[]:e.targets.httpActions,d=s===""||l.some(g=>v(g.id,s)),u=g=>e.edit(L=>Ie(L,t,r,i.key,g===""?void 0:g)),f=i.target==="statusPage"&&e.statusPagesKnown===!0,p=i.target==="httpAction"&&e.httpLibrary==="held"&&!e.catalogKnown,h=i.target==="page"?"A page that is gone":i.target==="ttsPhrase"?e.targets.phrases===void 0?"A phrase not listed here":"A phrase that is gone":f?`Not in this ${ke(e.device??"watch")}'s status pages`:p?en:Qt,w=g=>i.target==="httpAction"?ko(g):g.name;return c`<label class="field"><span>${wi(o,i)}</span>
    <select .value=${at(l.find(g=>v(g.id,s))?.id??s)} @change=${g=>u(g.target.value)}>
      ${i.required===!0?m:c`<option value="" ?selected=${s===""}>None</option>`}
      ${d?m:c`<option value=${s} selected>${h}</option>`}
      ${l.map(g=>c`<option value=${g.id} ?selected=${v(g.id,s)}>${w(g)}</option>`)}
    </select></label>
    ${i.target==="ttsPhrase"?e.device==="iphone"?c`<div class="hint ts-under">${Dt()}</div>`:e.voice?.phrases===void 0?c`<div class="hint ts-under">No voice settings from this watch yet. Add phrases in Voice.</div>`:m:i.target==="statusPage"?f||e.catalogKnown?m:c`<div class="hint ts-under">${st("status pages",e.device??"watch")} Add them in Status pages.</div>`:i.target==="httpAction"?$o(e,e.targets.httpActions,s):m}`}function yi(e,t,n,o,i){let r=x(n),a=J(n),s=(u,f)=>e.edit(p=>Ie(p,t,r,i.key,u),f),l=wi(o,i),d=He(n,i);switch(i.type){case"entity":{let u=typeof a[i.key]=="string"?a[i.key]:"",f=o==="runScene"?"scene":o==="runScript"?"script":wt();return c`<div class="ts-stack">${Ve({hass:e.hass},l,ii(e.hass,u),p=>s(p.entityId),`me:entity:${r}`,{domain:f,clearable:!1,needed:u===""})}</div>
        ${u===""?c`<div class="hint keep">Pick what it runs. A slot left without one is dropped when you save.</div>`:m}`}case"uuid":return Mo(e,t,n,o,i);case"enum":{if(i.key==="triggerMode"){let p=oe(typeof a.entityId=="string"?a.entityId:""),h=gt(p),w=typeof d=="string"?d:h[0]??"",g=h.map(L=>[L,Te(L)]);return h.includes(w)||g.unshift([w,Te(w)]),P(l,w,g,L=>s(L),{snapBack:!0})}let u=V(i.enum),f=typeof d=="string"?d:String(i.default??"");return u.length<=4?k(l,f,u,p=>s(p)):P(l,f,u,p=>s(p),{snapBack:!0})}case"bool":return S(l,d===!0,u=>s(u),i.default);case"number":{if(i.key==="bannerSeconds"&&He(n,{key:"showBanner",type:"bool",default:!0})===!1)return m;let u=typeof a[i.key]=="number"?a[i.key]:void 0;return Bt(l,u,f=>s(f,`slot:${r}:${i.key}`),{...i.min===void 0?{}:{min:i.min},...i.max===void 0?{}:{max:i.max},step:1,optional:!0,placeholder:typeof i.absentMeans=="number"?String(i.absentMeans):"",unit:"s",def:null})}}}function bi(e,t,n){if(!Ae(t,n))return m;let o=x(n);return c`<div class="ts-stack">${k("Skip conditions",cn(Ce(n)),an,i=>e.edit(r=>At(r,t,o,ln(i))))}</div>
    <div class="hint ts-under">Skip runs the automation's actions without checking its conditions first. Default follows the tile, then ${rt("automationTriggerSkipConditions",ke(e.device??"watch"))}, which skips them unless it is turned off.</div>`}function To(e){let t=ae(e);return t===void 0?"Every screen":t.length===0?"No entity under the finger":t.map(K).join(", ")}function Ro(e,t){let n=x(t),o=ae(t),i=o===void 0,r=l=>e.edit(d=>Lt(d,n,l)),a=Ot(),s=(o??[]).filter(l=>!Oe(l));return c`<div class="mi-wrap">${k("Show on",i?"every":"some",[["every","Every screen"],["some","Only over some tiles"]],l=>r(l==="every"?void 0:a.slice(0,1)),{def:"every"})}</div>
    ${i?m:c`<div class="me-chips" role="group" aria-label="Entity types">
      ${[...a,...s].map(l=>{let d=o.includes(l),u=!Oe(l);return c`<button type="button" class="pe-chip ${d?"on":""} ${u?"odd":""}" aria-pressed=${d?"true":"false"}
          title=${u?"Not reported by the watch":m}
          @click=${()=>r(d?o.filter(f=>f!==l):[...o,l])}>${K(l)}</button>`})}
    </div>
    ${s.length===0?m:c`<div class="hint warn">${s.map(K).join(", ")}: Not reported by the watch.</div>`}
    <div class="hint">The slot shows only while the finger is over an entity of these types. With none picked, it shows only where no entity is under the finger.</div>`}`}function Eo(e,t){return Ae(t,e)&&Ce(e)!==null}function Po(e){return e.isVisible===!1}function Ao(e){return ae(e)!==void 0}function Co(e){let t=oi(e);if(t===void 0)return!1;let n=j(e);return n.icon!==t.icon||!oo(n.color,t.color)}function Io(e){let t=se(e);return t.charAt(0)+t.slice(1).toLowerCase()}function Ho(e,t,n){let o=x(n),i=E(e.document,t).filter(r=>!v(x(r),o));return Ee().map(r=>{let a=i.find(l=>l.position===r),s={position:r,label:Io(r),here:n.position===r};return a!==void 0&&(s.holder={name:tt(e,a),...j(a)}),s})}function Ur(e,t,n){let o=y(n),i=I(o);return{fields:c`${i?.description?c`<div class="mi-desc">${i.description}</div>`:m}
    ${Pe(o)?c`<div class="hint keep">Only for a watch with more than one Home Assistant.</div>`:m}
    ${(i?.payload??[]).map(a=>yi(e,t,n,o,a))}
    ${bi(e,t,n)}`,voice:Xe(e,t,n),known:i!==void 0}}function Oo(e,t,n){let o=x(n),i=y(n),r=I(i),a=j(n),s=oi(n),l=typeof n.position=="string"?n.position:"",d=c`<fieldset class="me-body" ?disabled=${e.busy} aria-label="What it does">
    ${r===void 0?c`<div class="hint warn">A newer app wrote this action. A watch with an older app cannot run it until the app is updated. Pick another action to replace it.</div>`:m}
    ${Vn(e.icons,i,So(e,t,n),w=>e.edit(g=>Ht(g,t,o,w,e.targets)))}
    ${r?.description?c`<div class="mi-desc">${r.description}</div>`:m}
    ${Pe(i)?c`<div class="hint keep">Only for a watch with more than one Home Assistant.</div>`:m}
    ${(r?.payload??[]).map(w=>yi(e,t,n,i,w))}
    ${bi(e,t,n)}
  </fieldset>`,u=c`<fieldset class="me-body" ?disabled=${e.busy} aria-label="Where">
    ${_n(e.icons,a,Ho(e,t,n),w=>e.edit(g=>Et(g,t,o,w)))}
    ${S("Shown on the watch",n.isVisible!==!1,w=>e.edit(g=>Pt(g,t,o,w)),!0)}
  </fieldset>`,f=c`<fieldset class="me-body" ?disabled=${e.busy} aria-label="Icon and color">
    <div class="ts-stack">${ue({icons:e.icons,symbols:e.symbols},typeof n.icon=="string"?n.icon:"",w=>e.edit(g=>Ct(g,t,o,w),`slot:${o}:icon`),`me:icon:${o}`,{tint:typeof n.color=="string"?n.color:s?.color})}</div>
    <div class="ts-no-alpha">${de("Color",typeof n.color=="string"?n.color:void 0,w=>{w!==void 0&&e.edit(g=>It(g,t,o,w),`slot:${o}:color`)},!1,s?.color)}</div>
  </fieldset>`,p=Xe(e,t,n),h=[{key:"mf:what",title:"What it does",short:"Action",icon:"content",hue:b.what,summary:ie(i),changed:Eo(n,t),body:d},{key:"mf:where",title:"Where",icon:"place",hue:b.where,summary:`${se(l)}${n.isVisible===!1?", hidden":""}`,changed:Po(n),body:u}];return p!==void 0&&h.push({key:"mf:voice",title:"Voice",icon:"mic",hue:b.voice,summary:Yn(e,n),changed:Bn(n),body:c`<fieldset class="me-body me-voice" ?disabled=${e.busy} aria-label="Voice">${p}</fieldset>`}),h.push({key:"mf:icon",title:"Icon and color",short:"Icon",icon:"look",hue:b.icon,summary:c`${lt(a.color)}<span>${a.icon}</span>`,changed:Co(n),body:f}),t.list==="anywhere"&&h.push({key:"mf:shows",title:"Shows on",icon:"states",hue:b.shows,summary:To(n),changed:Ao(n),body:c`<fieldset class="me-body" ?disabled=${e.busy} aria-label="Shows on">${Ro(e,n)}</fieldset>`}),h}function xi(e,t){return t===void 0?"none yet":`${E(e.document,t).length} of ${Ee().length} filled`}function vi(e,t){if(t===void 0)return c`<p class="hint keep">Add an entity in Which menu first. Its slots show here.</p>`;let n=E(e.document,t),o=$t(e.document,t);return c`<div class="me-slot-list" role="list" aria-label="Slots">
    ${n.length===0?c`<p class="hint keep">No slot yet.</p>`:m}
    ${n.map(i=>{let r=x(i),a=j(i),s=tt(e,i),l=typeof i.position=="string"?se(i.position):"";return c`<div role="listitem"><button type="button" class="me-slot-row ${i.isVisible===!1?"off":""}" data-slot=${r}
        title=${`Edit ${s}`} @click=${()=>Se(e,t,r)}>
        ${gi(e,a.icon,a.color)}
        <span class="me-slot-t"><b>${s}</b><small>${l}${i.isVisible===!1?", hidden":""}</small></span>
        <span class="me-slot-go" aria-hidden="true">${T("right")}</span>
      </button></div>`})}
    <button type="button" class="pe-btn me-slot-add" ?disabled=${e.busy||o.length===0}
      title=${o.length===0?"Every place around the ring is taken.":"Add a slot at the first free place"}
      @click=${()=>ao(e,t)}>${T("plus")}<span>Add a slot</span></button>
  </div>`}function Lo(e){return[{key:"mf:look",title:"Look",icon:"look",hue:b.look,summary:Pn(e.document),changed:Z(e.document,"quickAction",Tn),body:c`<fieldset class="me-body me-style" ?disabled=${e.busy} aria-label="Look">${Mn(e,{names:!1})}</fieldset>`},{key:"mf:motion",title:"Motion",icon:"radial",hue:b.motion,summary:Cn(e.document),changed:Z(e.document,"quickAction",$n),body:c`<fieldset class="me-body me-style" ?disabled=${e.busy} aria-label="Motion">${An(e)}</fieldset>`},{key:"mf:slots",title:"Slots",icon:"list",hue:b.slots,summary:xi(e,N),body:vi(e,N)},{key:"mf:names",title:"Names",icon:"text",hue:b.names,summary:En(e.document),changed:Z(e.document,"quickAction",Rn),body:c`<fieldset class="me-body me-style" ?disabled=${e.busy} aria-label="Names">${qe(e)}</fieldset>`}]}function No(e){return[{key:"mf:sw-look",title:"Look",icon:"look",hue:b.look,summary:On(e.document),changed:Z(e.document,"pageSwitcher",In),body:c`<fieldset class="me-body me-style" ?disabled=${e.busy} aria-label="Look">${Hn(e)}</fieldset>`}]}function Vo(e){let t=ui(e),n=l=>{e.uiState.set(si,l),e.requestUpdate()},o=k("Edit",t,[["domain","By type"],["entity","By entity"]],l=>n(l)),i,r,a=!1;if(t==="domain"){let l=pi(e),d=Y(l),u=bt(l),f=yt().map(w=>[w.domain,w.label]),p=Ln.flatMap(w=>{let g=Y(w);return g===void 0?[]:[{domain:g.domain,label:g.label,icon:g.icon,color:Re(g.domain).color}]}),h=d?.inheritKey?kt(e.document,l):!1;a=h,r=`By type \xB7 ${d?.label??l}`,i=c`<p class="hint keep">Each kind of thing gets its own menu. Pick one to edit it.</p>
      ${Nn(e.icons,l,p,f,w=>{e.uiState.set(ai,w),e.requestUpdate()})}
      ${u.length>0?c`<div class="hint ts-under keep">The same menu as ${u.map(w=>w.label).join(", ")}.</div>`:m}
      ${d?.inheritKey?we("Fill gaps with the All menu",h,w=>e.edit(g=>Nt(g,l,w)),!1,"Its slots show in places this menu leaves free. They are dashed on the watch."):m}`}else{let l=Le(e.document),d=mi(e);r=`By entity \xB7 ${d===void 0?"none yet":U(e.hass,d)}`;let u=f=>{let p=f.entityId.trim();p!==""&&(e.edit(h=>Vt(h,p)),e.uiState.set(et,p),e.uiState.set(Qe,(Number(e.uiState.get(Qe)??0)||0)+1),e.requestUpdate())};i=c`<div class="me-entities">
      ${l.length===0?c`<p class="hint keep">No entity has a menu of its own. Add one below: it starts as a copy of its type's menu.</p>`:m}
      ${l.map(f=>{let p=f===d;return c`<div class="me-entity ${p?"on":""}">
          <button type="button" class="me-entity-pick" aria-pressed=${p?"true":"false"}
            @click=${()=>{e.uiState.set(et,f),e.requestUpdate()}}>
            <b>${U(e.hass,f)}</b><code>${f}</code></button>
          <button type="button" class="pe-btn pe-danger" title="Remove this entity's own menu. It follows its type's menu again."
            @click=${()=>e.edit(h=>_t(h,f))}>Remove</button>
        </div>`})}
      <div class="ts-stack">
        ${Ve({hass:e.hass},"Add an entity",ii(e.hass,""),u,`me:er:add:${String(e.uiState.get(Qe)??0)}`,{clearable:!1})}
      </div>
    </div>`}let s=ve(e);return[{key:"mf:which",title:"Which menu",short:"Which",icon:"tap",hue:b.which,summary:r,changed:a,body:c`<fieldset class="me-body me-pick" ?disabled=${e.busy} aria-label="Which menu">${o}${i}</fieldset>`},{key:"mf:slots",title:"Slots",icon:"list",hue:b.slots,summary:xi(e,s),body:vi(e,s)}]}var _o="Click a slot on the watch, or in Slots, to change what it does.";function Wo(e,t){return t==="anywhere"?Lo(e):t==="switcher"?No(e):Vo(e)}var Kr=ne`
  /* The switcher's Pages card, under the rail. */
  .me-slots-card > .layers { padding: 6px 8px 8px; overflow: visible; }
  .me-slots-card > .lc-note { margin: 8px 12px; color: var(--wa-muted); }
  /* The rail of menus (mock "Menu editor"): one grouped list, a row per
     kind with its icon square in its own color, the shown one tinted. */
  .me-rail { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
  .me-rail-list {
    display: flex; flex-direction: column; min-width: 0; overflow: clip;
    background: var(--wa-card); border: 1px solid var(--wa-line); border-radius: 18px;
  }
  .me-rail-row { position: relative; display: flex; align-items: center; gap: 11px; min-height: 56px; padding: 9px 12px; cursor: pointer; }
  .me-rail-row + .me-rail-row { border-top: 1px solid var(--wa-line); }
  .me-rail-row:hover { background: color-mix(in srgb, var(--h) 7%, transparent); }
  .me-rail-row.on { background: color-mix(in srgb, var(--h) 13%, var(--wa-card)); }
  .me-rail-row.on::before { content: ""; position: absolute; left: 0; top: 10px; bottom: 10px; width: 3px; border-radius: 0 3px 3px 0; background: var(--h); }
  .me-rail-row:focus-visible { outline: none; box-shadow: inset var(--wa-ring); }
  .me-rail-ic {
    flex: none; display: grid; place-items: center; width: 30px; height: 30px; border-radius: 9px;
    background: var(--h); color: #fff; box-shadow: inset 0 1px 0 rgb(255 255 255 / .22), 0 1px 2px rgb(0 0 0 / .18);
  }
  .me-rail-ic svg { width: 16px; height: 16px; }
  .me-rail-t { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .me-rail-t > b { font-size: 13.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .me-rail-t > small { font-size: 12px; color: var(--wa-muted); white-space: nowrap; }
  .me-rail-row > .me-ring-thumb { flex: none; display: block; width: 44px; height: 22px; border-radius: 6px; background: #000; }
  .me-rail-row > .me-ring-thumb > svg { display: block; width: 100%; height: 100%; }
  .me-rail-note { margin: 0; padding: 0 6px; font-size: 12px; line-height: 1.4; color: var(--wa-muted); }
  /* A menu's Slots section: a row per slot that selects it, then Add. */
  .me-slot-list { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .me-slot-row {
    display: flex; align-items: center; gap: 10px; width: 100%; min-height: 40px; margin: 0; padding: 4px 6px;
    border: 0; border-radius: 10px; background: none; color: var(--wa-ink); font: inherit; text-align: left; cursor: pointer;
  }
  .me-slot-row:hover { background: color-mix(in srgb, var(--h, var(--wa-ink)) 9%, transparent); }
  .me-slot-row:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .me-slot-row.off { opacity: .6; }
  .me-slot-row > .me-thumb {
    flex: none; display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%;
    background: color-mix(in srgb, var(--c, #888) 22%, #000); box-shadow: inset 0 0 0 1.5px var(--c, transparent);
  }
  .me-slot-row > .me-thumb .me-thumb-glyph { display: grid; place-items: center; width: 16px; height: 16px; }
  .me-slot-row > .me-thumb .me-thumb-glyph svg { width: 14px; height: 14px; display: block; }
  .me-slot-t { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
  .me-slot-t > b { font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .me-slot-t > small { font-size: 11.5px; color: var(--wa-muted); }
  .me-slot-go { flex: none; display: inline-flex; color: var(--wa-muted); }
  .me-slot-go svg { width: 14px; height: 14px; }
  .me-slot-add { align-self: flex-start; margin-top: 6px; }
  .me-slot-add svg { width: 14px; height: 14px; }
  .me-insp .me-acts { padding: 12px 2px 0; }
  .me-insp > .me-menu-note { margin: 10px 4px 0; }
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
`;export{Ke as a,fn as b,gn as c,wn as d,yn as e,bn as f,Vn as g,Qo as h,Ar as i,Qi as j,Qn as k,Cr as l,Ir as m,Hr as n,io as o,j as p,oi as q,v as r,tt as s,R as t,ci as u,Or as v,ee as w,so as x,te as y,Lr as z,it as A,Se as B,Nr as C,ao as D,lo as E,Vr as F,_r as G,Wr as H,Dr as I,Fr as J,So as K,Ur as L,Kr as M};
