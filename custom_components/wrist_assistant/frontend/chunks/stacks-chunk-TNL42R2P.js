import{K as on,L as rn,M as sn,aa as Fe,qa as an,ua as pn}from"./stacks-chunk-Y5AUFQXN.js";import{a as fe,g as ge,h as Je}from"./stacks-chunk-DCS6P2QJ.js";import{A as Qt}from"./stacks-chunk-HDTDQ6SI.js";import{d as _e}from"./stacks-chunk-CPKA4TEP.js";import{a as Xt,c as he}from"./stacks-chunk-PAVYM5RA.js";import{Dd as W,Ed as un,b as Gt,j as zt,m as Zt,md as Ue,nd as je,od as cn,pd as ln,qd as Ke,rd as Be,yd as dn}from"./stacks-chunk-76YSX6ZA.js";import{Vb as en,Wb as tn,Xb as nn,Zb as De}from"./stacks-chunk-UEJZWQ52.js";import{Ca as Yt,Da as qt,Ea as P,Ga as k,Ha as G,Ja as S,Ka as pe,Ra as We,Ta as me,za as Jt}from"./stacks-chunk-JICZMZYF.js";import{$a as mn}from"./stacks-chunk-BL2MD5CT.js";import{a as mt,d as ht,e as ft}from"./stacks-chunk-YNEUQID7.js";import{o as wt,s as yt}from"./stacks-chunk-2HWJPGUE.js";import{j as pt}from"./stacks-chunk-S63FUCRY.js";import{jh as T}from"./stacks-chunk-EB3JGKH4.js";import{$ as Ft,A as x,C as ae,D as Ie,E as ce,F as Rt,G as Et,I as Pt,J as It,K as Ce,L as Ct,M as At,N as Ht,O as Ot,P as Ae,Q as He,R as Lt,S as Nt,T as Vt,U as _t,V as Oe,W as Le,X as Wt,Y as Ne,Z as Dt,_ as le,a as J,aa as Ve,ca as Ut,da as jt,ea as de,f as Re,fa as O,ga as ue,h as H,ha as _,i as re,ia as Kt,j as bt,k as y,l as Y,ma as Bt,n as xt,o as se,p as vt,q as Ee,r as Pe,s as St,t as kt,u as q,v as $t,w as V,x as Mt,y as Tt,z as E}from"./stacks-chunk-BRJQBL5A.js";import{Aa as Me,Md as Te,ba as dt,p as lt,rc as gt,za as ut}from"./stacks-chunk-YNUNTQDU.js";import{b as oe,f as c,g as M,i as m}from"./stacks-chunk-LCNNL3CX.js";var we="color-mix(in srgb, var(--wa-hue-green) 55%, var(--wa-hue-blue))",hn={anywhere:"var(--wa-hue-purple)",switcher:"var(--wa-hue-blue)",entity:we},fn={anywhere:"radial",switcher:"pages",entity:"tap"},b={look:"var(--wa-hue-pink)",motion:"var(--wa-hue-orange)",slots:"var(--wa-hue-blue)",names:we,which:we,pages:"var(--wa-hue-blue)",name:"var(--wa-hue-grey)",what:"var(--wa-hue-blue)",where:"var(--wa-hue-pink)",voice:"var(--wa-hue-purple)",icon:"var(--wa-hue-green)",shows:"var(--wa-hue-yellow)",page:we};var z="In the page switcher",$i="Switcher label (optional)",Mi="Defaults to the page name",Ti=["switcherIcon","switcherColor","switcherText","switcherDisplayMode","hideFromSwitcher"],Ge="switcher-settings",gn=`${Ge}:resetDot`;function wn(e){return un(e,Ti,t=>{let n=W(t);return[n.switcherIcon,n.switcherColor,n.switcherText,n.switcherDisplayMode??"text",n.hideFromSwitcher]})}function yn(e){let t=W(e);return t.hideFromSwitcher?"Hidden":t.switcherText??(t.switcherDisplayMode==="icon"?"Icon":"Shown")}function ze(e,t){return`${Ge}:typed:${e.pageId.toUpperCase()}:${t}`}function Ye(e,t){let n=e.uiState.get(ze(e,t));return typeof n=="string"?n:void 0}function Ri(){if(typeof document>"u")return null;let e=document.activeElement;for(;e?.shadowRoot?.activeElement;)e=e.shadowRoot.activeElement;return e}function bn(e){let t=Ri(),n=typeof HTMLElement<"u"&&t instanceof HTMLElement?t.closest("[data-sw-field]")?.dataset.swField:void 0;for(let o of[...e.uiState.keys()])o.startsWith(`${Ge}:typed:`)&&(n===void 0||o!==ze(e,n))&&e.uiState.delete(o)}function I(e,t,n=!1){let o=e.uiState.delete(gn);e.busy||e.edit(t,n&&!o?{typing:!0}:void 0)}function qe(e,t,n){let o=ze(e,t),i=s=>typeof HTMLInputElement<"u"&&s instanceof HTMLInputElement&&s.type==="text"&&!s.closest(".alpha");return c`<div class="ts-typing" data-sw-field=${t}
    @input=${{capture:!0,handleEvent:s=>{i(s.target)&&e.uiState.set(o,s.target.value)}}}
    @click=${{capture:!0,handleEvent:s=>{!(s.target instanceof Element)||s.target.closest(".reset-dot")===null||(e.endCoalesce(),e.uiState.set(gn,!0))}}}
    @change=${s=>{let l=s.target;typeof HTMLInputElement>"u"||!(l instanceof HTMLInputElement)||(l.type==="color"&&e.endCoalesce(),l.type==="checkbox"&&(e.uiState.delete(o),e.endCoalesce(),e.requestUpdate()))}}
    @focusout=${s=>{!i(s.target)||s.relatedTarget instanceof Node&&s.currentTarget.contains(s.relatedTarget)||(e.uiState.delete(o),e.endCoalesce(),e.requestUpdate())}}>${n}</div>`}function xn(e){bn(e);let t=W(e.page),n=t.switcherDisplayMode??"text",o=Ue.map(a=>[a,a==="icon"?"Icon":"Name"]),i=he(e),r=t.hideFromSwitcher;return c`
    ${S("Hidden",t.hideFromSwitcher,a=>I(e,s=>Be(s,e.pageId,a)),!1)}
    ${t.hideFromSwitcher?c`<div class="hint ts-under">The page stays on the ${i}. Only the switcher leaves it out.</div>`:m}
    ${r?m:k("Show as",o.some(([a])=>a===n)?n:"text",o,a=>I(e,s=>Ke(s,e.pageId,a)))}
    ${vn(e)}`}function vn(e){let t=e.page,n=W(t),o=n.switcherDisplayMode??"text",i=typeof t.name=="string"?t.name:"",r=p=>I(e,f=>je(f,e.pageId,p)),a=(p,f=!1)=>I(e,h=>cn(h,e.pageId,p),f),s=he(e),l=dn(t),u=n.hideFromSwitcher,d=o==="icon";return c`
    ${qe(e,"switcherText",Yt($i,Ye(e,"switcherText")??n.switcherText??"",p=>I(e,f=>ln(f,e.pageId,p),!0),{placeholder:i}))}
    <div class="hint keep ts-under">${Mi}</div>
    ${u?m:c`${d?c`<div class="ts-chips" role="group" aria-label="Switcher icon">
      <button type="button" class="pe-chip ${n.switcherIcon===void 0?"on":""}" aria-pressed=${n.switcherIcon===void 0?"true":"false"}
        title=${`The ${s} picks one from the page's first tile`} @click=${()=>I(e,p=>je(p,e.pageId,""))}>Automatic icon</button>
    </div>
    ${qe(e,"switcherIcon",me({icons:e.icons,symbols:e.symbols,device:Xt(e),platform:e.platform},Ye(e,"switcherIcon")??n.switcherIcon??"",r,"sw:switcher-icon",{emptyText:`Picked by the ${s}`,tint:n.switcherColor}))}`:m}
    ${an({label:"Color",color:n.switcherColor,swatches:yt(l,!1),swatchesLabel:`Color: ${wt(l)} colors`,pickSwatch:p=>a(p),default:{title:`The ${s} picks a color for each page`,on:n.switcherColor===void 0,pick:()=>a(void 0)},custom:{shown:Ye(e,"switcherColor")??Fe(n.switcherColor),pick:p=>{p!==void 0&&a(p,!0)}},wrap:p=>qe(e,"switcherColor",p)})}
    <div class="hint ts-under">Left empty, the ${s} picks the ${d?"icon and color":"color"} itself.</div>`}`}function Go(e,t,n){bn(e);let o=e.page,i=W(o),r=i.switcherDisplayMode??"text",a=i.hideFromSwitcher,s=typeof o.name=="string"?o.name:"",l=Fe(i.switcherColor),u=he(e);return c`<div class="sw-line" role="group" aria-label=${z}>
    <span class="sw-line-l">In the switcher</span>
    ${a?c`<span class="sw-line-off">Left out. The page stays on the ${u}.</span>`:c`
      <div class="seg sw-line-seg" role="radiogroup" aria-label="Show as">
        ${Ue.map(d=>c`<button type="button" role="radio" class=${d===r?"on":""} aria-checked=${d===r?"true":"false"}
          ?disabled=${e.busy} @click=${()=>{d!==r&&I(e,p=>Ke(p,e.pageId,d))}}>${d==="icon"?"Icon":"Name"}</button>`)}
      </div>
      <button type="button" class="sw-line-more ${t?"on":""}" aria-expanded=${t?"true":"false"} title="Its label, icon and color" @click=${n}>
        <i class=${l===void 0?"auto":""} style=${l===void 0?"":`background:${l}`} aria-hidden="true"></i>
        <span>${i.switcherText??s}</span>
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>`}
    <label class="pe-switch sw-line-hide" title="Leave the page out of the page switcher"><span>Hidden</span>
      <input type="checkbox" role="switch" .checked=${a} ?disabled=${e.busy}
        @change=${d=>I(e,p=>Be(p,e.pageId,d.target.checked))} /></label>
  </div>
  ${t&&!a?c`<fieldset class="ts-body pe-switcher sw-line-x" ?disabled=${e.busy} aria-label=${z}>${vn(e)}</fieldset>`:m}`}function Mn(e,t,n,o,i,r,a=""){return c`<div class="mi-look">
    <div class="mi-look-title">${Jt(e,t,n,l=>r(l),l=>o.find(([u])=>u===l)?.[1]??l)}</div>
    <div class="mi-pics ${a}" role="group" aria-label=${e} style=${`--n:${o.length}`}>
      ${o.map(([l,u])=>{let d=l===t;return c`<button type="button" class="mi-pic ${d?"on":""}" aria-pressed=${d?"true":"false"} aria-label=${`${e}: ${u}`}
          @click=${()=>{l!==t&&r(l)}}>${i(l)}<span class="mi-pic-name">${u}</span></button>`})}
    </div>
  </div>`}function be(e,t,n,o,i){return c`<div class="mi-switch">${S(e,t,n,o)}<div class="hint mi-switch-hint">${i}</div></div>`}function Ei(e){return c`<div class="mi-wrap">${e}</div>`}function X(e,t){return de(e).find(n=>n.key===t)}function Ze(e,t){return typeof e=="number"&&typeof t=="number"?Math.abs(e-t)<1e-9:typeof e=="string"&&typeof t=="string"?e.toUpperCase()===t.toUpperCase():e===t}function Q(e,t,n){return de(t).some(o=>n.includes(o.key)&&ue(e,t,o)&&!Ze(O(e,t,o),o.default))}function Z(e,t,n){let o=X(t,n);if(o===void 0)return;let i=`style:${t}:${n}`;return{field:o,value:O(e.document,t,o),set:(r,a=!1)=>e.edit(s=>Kt(s,t,n,r),a?i:void 0)}}function Xe(e){return typeof e.value=="number"?e.value:Number(e.field.default)}function xe(e,t){return t===void 0?m:G(e,Xe(t),n=>t.set(n,!0),{min:t.field.min??0,max:t.field.max??1,step:t.field.step??.01,def:Number(t.field.default)})}function Sn(e,t,n,o){if(t===void 0)return m;let i=t.value===!0?"on":"off",r=t.field.default===!0?"on":"off";return Mn(e,i,r,[["off",n[0]],["on",n[1]]],a=>o(a==="on"),a=>t.set(a==="on"))}var Pi=["showIconBubble","backgroundDim","showNeonOutline","showContextLabel","glowIntensity"],Tn=["entranceStyle","beamStyle","beamColor","beamIntensity","showFingerShadow"],kn=[[.4,"Light"],[.65,"Medium"],[1,"Full"]];function Ii(e){return c`<span class="mi-well mi-backdrop ${e?"glass":""}" aria-hidden="true">
    <span class="mi-tiles"><i></i><i></i><i></i><i></i></span><span class="mi-veil"></span>
    <span class="mi-ring"><i></i><i></i><i></i></span>
  </span>`}function Ci(e){return c`<span class="mi-well mi-buttons ${e?"neon":""}" aria-hidden="true"><i></i><i></i><i></i></span>`}function Ai(e){if(e===void 0)return m;let t=Xe(e),n=(e.field.presets??kn.map(([i,r])=>({value:i,label:r}))).map(i=>[String(i.value),kn.find(([r])=>Ze(r,i.value))?.[1]??i.label]),o=n.find(([i])=>Ze(Number(i),t))?.[0]??"";return c`${k("How dark",o,n,i=>e.set(Number(i)),{def:String(e.field.default)})}
    ${xe("Exact",e)}`}function Rn(e,t={}){let n=o=>Z(e,"quickAction",o);return c`
    ${Sn("Behind the ring",n("showIconBubble"),["Solid","Glass"],Ii)}
    ${Ai(n("backgroundDim"))}
    ${Sn("Buttons",n("showNeonOutline"),["Plain","Neon"],Ci)}
    ${t.names===!1?m:Qe(e)}
    ${xe("Glow",n("glowIntensity"))}`}var En=Pi.filter(e=>e!=="showContextLabel"),Pn=["showContextLabel"];function Qe(e){let t=Z(e,"quickAction","showContextLabel");return t===void 0?m:be("Names under the buttons",t.value===!0,n=>t.set(n),t.field.default===!0,"Each slot's name shows under its button.")}function In(e){let t=X("quickAction","showContextLabel");return t===void 0?"":O(e,"quickAction",t)===!0?"Shown under buttons":"Hidden under buttons"}function Cn(e){let t=n=>{let o=X("quickAction",n);return o===void 0?void 0:O(e,"quickAction",o)};return`${t("showIconBubble")===!0?"Glass":"Solid"}, ${t("showNeonOutline")===!0?"Neon":"Plain"} buttons`}function Hi(){let e=_("BeamStyle");return[...e.filter(([t])=>t==="none"),...e.filter(([t])=>t!=="none")]}function Oi(e){let t=M``;switch(e){case"sectorWedge":t=M`<path class="b soft" d="M9 14 L33 5 A10 10 0 0 1 33 23 Z" />`;break;case"auroraWash":t=M`<path class="b faint" d="M9 14 C17 4 25 4 33 14 C25 24 17 24 9 14 Z" /><path class="b soft" d="M9 14 C18 9 25 9 33 14 C25 19 18 19 9 14 Z" />`;break;case"radiantBloom":t=M`<circle class="b faint" cx="33" cy="14" r="9" /><circle class="b soft" cx="33" cy="14" r="6" /><path class="l" d="M9 14 H27" />`;break;case"ripplePulse":t=M`<circle class="r" cx="33" cy="14" r="6" /><circle class="r faint" cx="33" cy="14" r="9.5" /><path class="l dash" d="M9 14 H26" />`;break;case"wakeWave":t=M`<path class="l" d="M9 14 Q13 8 17 14 T25 14 T33 14" /><path class="l faint" d="M9 17 Q13 11 17 17 T25 17 T33 17" />`;break}return c`<span class="mi-well mi-beam" aria-hidden="true"><svg viewBox="0 0 42 28" width="42" height="28">
    ${t}<circle class="dot" cx="9" cy="14" r="2.6" /><circle class="dot" cx="33" cy="14" r="3.4" />
  </svg></span>`}function Li(e,t){if(t===void 0||!ue(e.document,"quickAction",t.field))return m;let n=typeof t.value=="string"?t.value:String(t.field.default),o=t.field.swatches;return c`<div class="ts-no-alpha">${pe("Beam color",n,i=>{i!==void 0&&t.set(i,!0)},!1,String(t.field.default))}</div>
    ${o===void 0?m:c`<div class="ts-swatch-row"><div class="ts-swatches" role="group" aria-label="Beam color">
      ${o.map(i=>{let r=i.toUpperCase()===n.toUpperCase();return c`<button type="button" class="ts-swatch ${r?"on":""}" aria-pressed=${r?"true":"false"} title=${i} aria-label=${i}
          style=${`--sw:${i}`} @click=${()=>t.set(i)}></button>`})}</div></div>`}`}function An(e){let t=a=>Z(e,"quickAction",a),n=t("entranceStyle"),o=t("beamStyle"),i=t("beamIntensity"),r=t("showFingerShadow");return c`
    ${n===void 0?m:Ei(k("Opening",String(n.value),_("EntranceStyle"),a=>n.set(a),{def:String(n.field.default)}))}
    ${o===void 0?m:Mn("Beam from your finger to the slot",String(o.value),String(o.field.default),Hi(),Oi,a=>o.set(a),"beams")}
    ${Li(e,t("beamColor"))}
    ${i===void 0||!ue(e.document,"quickAction",i.field)?m:xe("Beam strength",i)}
    ${r===void 0?m:be("Finger shadow",r.value===!0,a=>r.set(a),r.field.default===!0,"A soft dark spot where your finger rests.")}`}function Hn(e){let t=a=>{let s=X("quickAction",a);return s===void 0?"":String(O(e,"quickAction",s))},n=(a,s)=>_(a).find(([l])=>l===s)?.[1]??s,o=t("beamStyle"),i=t("entranceStyle");return`${i==="none"?"No opening motion":`Opening ${n("EntranceStyle",i).toLowerCase()}`}, ${o==="none"?"no beam":`${n("BeamStyle",o).toLowerCase()} beam`}`}var On=["glowIntensity","selectedScale"];function D(e){return Math.round(e*1e3)/10}function Ln(e){let t=Z(e,"pageSwitcher","glowIntensity"),n=Z(e,"pageSwitcher","selectedScale");return c`${xe("Glow",t)}
    ${n===void 0?m:G("Picked page size",D(Xe(n)),o=>n.set(Math.round(o*100)/1e4,!0),{min:D(n.field.min??1),max:D(n.field.max??1.5),step:D(n.field.step??.05),def:D(Number(n.field.default)),unit:"%",format:o=>`${Math.round(o)}%`})}`}function Nn(e){let t=X("pageSwitcher","selectedScale"),n=t===void 0?void 0:O(e,"pageSwitcher",t);return typeof n=="number"?`Picked page ${Math.round(D(n))}%`:""}function ye(e,t,n,o){return e.render(t,n,o)??c`<span class="mi-glyph-dot" style=${`background:${o}`}></span>`}var Vn=["light","switch","lock","cover","climate","media_player"],Ni={media_player:"Media player"};function _n(e,t,n,o,i){let r=n.some(s=>s.domain===t),a=r?[["","Pick another type"],...o]:[...o];return c`<div class="mi-pics mi-types" role="group" aria-label="Types">
      ${n.map(s=>{let l=s.domain===t,u=Ni[s.domain]??s.label;return c`<button type="button" class="mi-pic mi-type ${l?"on":""}" aria-pressed=${l?"true":"false"} data-type=${s.domain}
          @click=${()=>{l||i(s.domain)}}><span class="mi-icon-well" aria-hidden="true">${ye(e,s.icon,16,s.color)}</span><span class="mi-pic-name">${u}</span></button>`})}
    </div>
    ${P("More types",r?"":t,a,s=>{s!==""&&s!==t&&i(s)},{snapBack:!0})}`}function Wn(e,t,n,o){return c`<div class="mi-acts">${n.map(i=>c`<div class="mi-act-group" role="group" aria-label=${i.heading}>
    <div class="mi-act-h">${i.heading}</div>
    <div class="mi-act-grid">${i.tiles.map(r=>{let a=r.raw===t,s=!a&&r.why!==void 0;return c`<button type="button" class="mi-act ${a?"on":""}" aria-pressed=${a?"true":"false"} ?disabled=${s} data-action=${r.raw}
        title=${r.why??m} @click=${()=>{a||o(r.raw)}}>
        <span class="mi-icon-well" aria-hidden="true">${ye(e,r.icon,14,r.color)}</span>
        <span class="mi-act-t"><span class="mi-act-name">${r.label}</span>
          ${r.why===void 0||a?m:c`<small class="mi-act-why">${r.why}</small>`}</span>
      </button>`})}</div>
  </div>`)}</div>`}var Vi=[["topLeft","topCenter","topRight"],["leftCenter",null,"rightCenter"],["bottomLeft","bottomCenter","bottomRight"]];function $n(e){return e.here?e.holder===void 0?`${e.label}, here now`:`${e.label}, here now, shared with ${e.holder.name}`:e.holder===void 0?`${e.label}, move here`:`${e.label}, swap with ${e.holder.name}`}function Dn(e,t,n,o){let i=new Map(n.map(a=>[a.position,a])),r=a=>{if(a===null)return c`<span class="mi-where-finger" aria-hidden="true"><i></i></span>`;let s=i.get(a);if(s===void 0)return c`<span class="mi-where-cell" aria-hidden="true"></span>`;let l=s.here?"here":s.holder===void 0?"free":"held",u=s.here?ye(e,t.icon,14,t.color):s.holder===void 0?T("plus"):ye(e,s.holder.icon,13,s.holder.color);return c`<button type="button" class="mi-where-cell ${l}" data-place=${a} aria-label=${$n(s)} title=${$n(s)}
      aria-current=${s.here?"true":"false"} style=${s.here?`--c:${t.color}`:m}
      @click=${()=>{s.here||o(a)}}>${u}</button>`};return c`<div class="mi-where">
    <div class="mi-where-ring" role="group" aria-label="Place on the ring">${Vi.map(a=>a.map(r))}</div>
    <p class="hint mi-where-note">Click a place to move it there. A place that holds another slot swaps with it.</p>
  </div>`}var tr=oe`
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
`;var C=fe.routing;function et(e){return C.actions.find(t=>t.action===e)}function L(e){return et(e)?.keys??[]}function $(e){return Object.hasOwn(C.keys,e)?C.keys[e]:void 0}function U(e){return gt(e.voiceConfig)?e.voiceConfig:{}}function _i(e,t){let n=C.legacy[`${e}.${t}`];return n===void 0?t:/reads as (\w+)/.exec(n)?.[1]??t}function A(e,t){let n=$(t);if(n===void 0)return;let o=Object.hasOwn(e,t)?e[t]:void 0;switch(n.type){case"enum":{let i=C.enums[n.enum??""]??[];return typeof o=="string"&&i.includes(o)?_i(t,o):n.default}case"bool":return typeof o=="boolean"?o:n.default;case"int":{if(typeof o!="number"||!Number.isFinite(o))return n.default;let[i,r]=n.clamp??[-1/0,1/0];return Math.min(r,Math.max(i,Math.round(o)))}case"entity":return typeof o=="string"?o.trim():n.default;case"array":return Array.isArray(o)?o.filter(i=>typeof i=="string"):n.default}}function Un(e,t){let n=$(t)?.shownWhen;if(n===void 0)return!0;let o=/^(\w+) is (not )?(.+)$/.exec(n.trim());if(o===null)return!0;let i=A(e,o[1]),r=o[3].split(/\s+or\s+/).map(s=>s.trim()),a=typeof i=="string"&&r.includes(i);return o[2]===void 0?a:!a}function ve(e,t){let n=$(t);if(n?.type!=="enum")return[];let o=C.labels[n.enum??""]??{},i=C.offered[t]??C.enums[n.enum??""]??[],r=A(e,t);return(typeof r=="string"&&!i.includes(r)?[r,...i]:i).map(s=>[s,o[s]??s])}function jn(e){return $(e)?.label??Wi[e]??e}var Wi={assistAutoSendOnPause:"Send When I Pause",broadcastImmediateListen:"Start Listening Immediately"};function tt(e,t,n){let o=$(t);if(o===void 0)return e;let i;switch(o.type){case"enum":if(typeof n!="string"||!ve(e,t).some(([a])=>a===n))return e;i=n;break;case"bool":if(typeof n!="boolean")return e;i=n;break;case"int":{if(typeof n!="number"||!Number.isFinite(n))return e;let[a,s]=o.clamp??[-1/0,1/0];i=Math.min(s,Math.max(a,Math.round(n)));break}case"entity":{if(n!==void 0&&typeof n!="string")return e;let a=(n??"").trim();if(a==="")return Je(e,t);i=a;break}case"array":{if(!Array.isArray(n)||!n.every(s=>typeof s=="string"))return e;let a=[...new Set(n.map(s=>s.trim()).filter(s=>s!==""))];if(a.length===0)return Je(e,t);i=a;break}}return(Object.hasOwn(e,t)?Te(e[t],i):Te(A(e,t),i))?e:ge(e,t,i)}function Kn(e,t,n,o){let i=A(e,t),r=Array.isArray(i)?i:[];return o===r.includes(n)?e:tt(e,t,o?[...r,n]:r.filter(a=>a!==n))}function Di(e,t){switch(e.fallsBackTo){case"defaultAssistAgentId":return t?.agent;case"defaultTTSEngine":return t?.engine;case"defaultSpeakers":return t?.speakers;default:return}}function Fi(e,t){let n=$(t);if(n?.fallsBackTo===void 0)return!1;let o=n.fallsBackWhen;if(o===void 0)return!0;let i=t.startsWith("assist")?"assistReplyOutputMode":t.startsWith("speakMessage")?"speakMessageOutputMode":"broadcastTargetMode",r=A(e,i);return typeof r=="string"&&o.includes(r)}function nt(e,t,n,o){let i=$(t);if(i===void 0)return"None";if(!Fi(e,t))return i.type==="array"?"None":"Not set";if(n===void 0)return"Default";let r=Di(i,n);return typeof r=="string"&&r.trim()!==""?`Default (${o(r.trim())})`:Array.isArray(r)&&r.length>0?`Default (${r.map(o).join(", ")})`:i.fallsBackTo==="defaultAssistAgentId"?"Default (Home Assistant default)":"Default (Not set)"}function Fn(e){return Array.isArray(e)?e.filter(t=>typeof t=="string"):[]}function F(e,t){let n=t.toUpperCase();return e.some(o=>o.toUpperCase()===n)}function Se(e,t,n){let o=Fn(t),i=Fn(n);return e.filter(r=>!F(o,r)&&(i.length===0||F(i,r)))}function Ui(e,t){return{hiddenPhraseIds:e.filter(n=>!F(t,n)),knownPhraseIds:e.slice()}}function Bn(e,t,n,o){if(!F(t,n))return e;let i=Se(t,e.hiddenPhraseIds,e.knownPhraseIds);if(F(i,n)===o)return e;let r=o?t.filter(s=>F(i,s)||s.toUpperCase()===n.toUpperCase()):i.filter(s=>s.toUpperCase()!==n.toUpperCase()),a=Ui(t,r);return ge(ge(e,"hiddenPhraseIds",a.hiddenPhraseIds),"knownPhraseIds",a.knownPhraseIds)}function Jn(e){if(e!==void 0)return{agent:e.defaultAssistAgentId,engine:e.defaultTTSEngine,speakers:e.defaultSpeakers??[]}}function ji(e,t,n,o,i){return ae(e,t,n,r=>{if(!L(y(r)).includes(o))return r;let a=U(r),s=tt(a,o,i);return s===a?r:Re(r,"voiceConfig",s)})}function Ki(e,t,n,o,i,r){return ae(e,t,n,a=>{if(!L(y(a)).includes(o))return a;let s=U(a),l=Kn(s,o,i,r);return l===s?a:Re(a,"voiceConfig",l)})}function Bi(e,t,n,o,i,r){return ae(e,t,n,a=>y(a)==="ttsMenu"?Bn(a,o,i,r):a)}function Yn(e){return Object.keys(U(e)).some(t=>L(y(e)).includes(t))}function qn(e,t){let n=e.states[t]?.attributes?.friendly_name;return typeof n=="string"&&n.trim()!==""?n:t}function Ji(e,t,n,o){let i=nn(e.hass.states),r=De(i,n),a=s=>S(s.missing?`${s.entityId} (not found)`:s.name,n.includes(s.entityId),l=>o(s.entityId,l));return c`<div class="me-sub-h">${t}</div>
    <div class="me-voice-list" role="group" aria-label=${t}>
      ${r.length===0?c`<div class="hint">No media players in Home Assistant.</div>`:r.map(a)}
    </div>`}function Yi(e,t,n,o){let i=$(n),r=Jn(e.voice?.defaults),a=i?.domain==="conversation"?en(e.hass.states):tn(e.hass.states,Object.keys(e.hass.services?.tts??{}),void 0),s=De(a,o===""?[]:[o]);return[["",nt(t,n,r,u=>s.find(d=>d.entityId===u&&!d.missing)?.name??qn(e.hass,u))],...s.map(u=>[u.entityId,u.missing?`${u.entityId} (not found)`:u.name])]}function qi(e,t,n,o,i){let r=$(i);if(r===void 0||!Un(o,i))return m;let a=jn(i),s=A(o,i),l=(u,d)=>e.edit(p=>ji(p,t,n,i,u),d);switch(r.type){case"enum":return P(a,String(s),ve(o,i),u=>l(u),{snapBack:!0,def:String(r.default)});case"bool":return S(a,s===!0,u=>l(u),r.default);case"int":{let u=typeof s=="number"?s:Number(r.default),d=fe.volume,[p,f]=r.clamp??[d.min,d.max];return c`${G(a,u,h=>l(h,`slot:${n}:${i}`),{min:p,max:f,step:d.step,def:Number(r.default),format:h=>`${Math.round(h)}${d.unit}`})}
        <div class="ts-after">${d.presets.map(h=>c`<button type="button" class="pe-chip ${h.value===u?"on":""}"
          aria-pressed=${h.value===u?"true":"false"} @click=${()=>l(h.value)}>${h.label} ${h.value}%</button>`)}</div>`}case"entity":{let u=typeof s=="string"?s:"";return P(a,u,Yi(e,o,i,u),d=>l(d===""?void 0:d),{snapBack:!0})}case"array":{let u=Array.isArray(s)?s:[],d=Jn(e.voice?.defaults),p=r.whenBlank!==void 0?`None picked: ${r.whenBlank}.`:r.fallsBackTo!==void 0?`None picked: ${nt(o,i,d,f=>qn(e.hass,f))}.`:"None picked.";return c`${Ji(e,a,u,(f,h)=>e.edit(w=>Ki(w,t,n,i,f,h)))}
        <div class="hint ${u.length===0&&r.fallsBackTo===void 0&&r.whenBlank===void 0?"warn":""}">${u.length===0?p:`${u.length} picked.`}</div>`}}}function Gi(e,t,n){let o=typeof n.id=="string"?n.id:"",i=U(n),r=L(y(n));return c`${e.voice?.defaults===void 0?c`<div class="hint">${pn}.</div>`:m}
    ${r.map(a=>qi(e,t,o,i,a))}`}function zi(e,t,n){let o=typeof n.id=="string"?n.id:"",i=e.voice?.phrases;if(i===void 0)return c`<div class="hint">No voice settings saved for this watch yet. Save them once in Voice to pick the phrases this slot shows.</div>`;if(i.length===0)return c`<div class="hint">No phrases yet. Add them in Voice.</div>`;let r=i.map(d=>d.id),a=Se(r,n.hiddenPhraseIds,n.knownPhraseIds),s=Array.isArray(n.knownPhraseIds)?n.knownPhraseIds.filter(d=>typeof d=="string"):[],l=s.length>0&&r.some(d=>!s.some(p=>p.toUpperCase()===d.toUpperCase())),u=d=>a.some(p=>p.toUpperCase()===d.toUpperCase());return c`<div class="me-sub-h">${et("ttsMenu")?.slotLabel??"Phrase List"}</div>
    <div class="me-voice-list" role="group" aria-label="Phrases this slot shows">
      ${i.map(d=>S(d.name,u(d.id),p=>e.edit(f=>Bi(f,t,o,r,d.id,p))))}
    </div>
    <div class="hint">${a.length===0?"No phrase shows: the list on the watch is empty.":`${a.length} of ${i.length} show on the watch.`}</div>
    ${l?c`<div class="hint">A phrase added after this slot's list was set stays hidden here until it is ticked.</div>`:m}`}function it(e,t,n){let o=y(n);if(o==="ttsMenu")return zi(e,t,n);if(L(o).length>0)return Gi(e,t,n)}function Gn(e,t){let n=y(t);if(n==="ttsMenu"){let a=e.voice?.phrases;return a===void 0?"":`${Se(a.map(l=>l.id),t.hiddenPhraseIds,t.knownPhraseIds).length} of ${a.length} phrases`}let o=U(t),i=L(n)[0];if(i===void 0)return"";let r=A(o,i);return ve(o,i).find(([a])=>a===r)?.[1]??""}var Qn=[["anywhere","Anywhere menu"],["entity","Entity quick menu"],["switcher","Page switcher"]];function Ar(e){return e==="entity"?["entity"]:["anywhere","switcher"]}var ei="Each page's icon, color and name are set here: pick a page in the Pages card.",Zi="Pick a page in the Pages card to set how it shows here.",Xi={anywhere:"Opens on any screen. Your shortcuts for the whole watch.",entity:"Opens over a tile. Controls for that kind of thing.",switcher:"Jumps to another page. Set how each page shows."},Qi={anywhere:"Opens on any screen. Each place around the ring holds one slot.",entity:"Opens over a tile. Each type of entity has its own menu, and an entity can have a menu of its own.",switcher:ei},eo="Click a slot or its label to edit it. Click anywhere else for the menu's look.",ti=.36,ni=44,ii=22;function Hr(e,t){let n=Math.min(e.width,e.height),o=i=>Math.round(i*1e4)/1e4;return{x:o(.5+(t.x-.5)*n/e.width),y:o(.5+(t.y-.5)*n/e.height)}}function to(e,t,n=ti){let o=(270-e*360/Math.max(1,t))*Math.PI/180,i=r=>Math.round(r*1e4)/1e4;return{x:i(.5+n*Math.cos(o)),y:i(.5+n*Math.sin(o))}}var oi="wrist-assistant-panel.menus.zoom.v1";function Or(e=_e()){try{let t=e?.getItem(oi);if(t==null||t==="")return;let n=Number(t);return Qt.includes(n)?n:void 0}catch{return}}function Lr(e,t=_e()){try{t?.setItem(oi,e===void 0?"":String(e))}catch{}}var no="#26a69a",io=lt.complication;function ee(e,t,n){return`${e} ${e===1?t:n}`}function j(e,t){let n=e.states[t]?.attributes?.friendly_name;return typeof n=="string"&&n.trim()!==""?n:t}function ri(e,t){return{entityId:t,displayName:t===""?"":j(e,t),domain:se(t)}}function oo(e,t,n,o){return e.icons.render(t,n,o)??c`<span class="me-glyph-dot" style=${`background:${o}`}></span>`}function B(e){return H(y(e))===void 0?{icon:J.unknownActionIcon,color:J.unknownActionColor}:{icon:typeof e.icon=="string"&&e.icon!==""?e.icon:"circle",color:typeof e.color=="string"?e.color:"#FFFFFF"}}function si(e){let t=y(e);if(t==="triggerEntity"){let o=Y(e).entityId;return Pe(se(typeof o=="string"?o:""))}let n=H(t);return n===void 0?void 0:{icon:n.icon,color:n.color}}function v(e,t){return e.toUpperCase()===t.toUpperCase()}function ro(e,t){return e.toUpperCase()===t.toUpperCase()}function so(e,t){let n=y(t),o=Y(t),i=H(n);for(let r of i?.payload??[]){let a=o[r.key];if(!(typeof a!="string"||a==="")){if(r.type==="entity")return j(e.hass,a);if(r.target==="page")return e.targets.pages.find(s=>v(s.id,a))?.name??"A page not in the pages";if(r.target==="statusPage")return e.targets.statusPages.find(s=>v(s.id,a))?.name??"A status page";if(r.target==="httpAction")return e.targets.httpActions.find(s=>v(s.id,a))?.name??"An HTTP action";if(r.target==="ttsPhrase"){let s=e.targets.phrases;return s?.find(l=>v(l.id,a))?.name??(s===void 0?"A phrase":"A phrase that is gone")}}}}function st(e,t){return so(e,t)??re(y(t))}function K(e){return q(e)?.label??e}var ai="me:menu",ci="me:er:mode",li="me:er:domain",rt="me:er:entity",ot="me:er:add";function R(e){let t=e.uiState.get(ai);return t==="entity"||t==="switcher"?t:"anywhere"}function di(e,t){t!==R(e)&&e.uiState.delete(te),e.uiState.set(ai,t),e.requestUpdate()}function Nr(e,t){for(let n of[...e.uiState.keys()])n.startsWith(gi)&&e.uiState.delete(n);e.uiState.delete(te),di(e,t)}var te="me:sw:page";function ui(e){return e.switcherRows??e.switcherPages.map(t=>({...t,hidden:!1}))}function ne(e){if(R(e)!=="switcher")return;let t=e.uiState.get(te);if(typeof t=="string")return ui(e).find(n=>v(n.id,t))}function at(e,t){t===void 0?e.uiState.delete(te):e.uiState.set(te,t),e.requestUpdate()}function pi(e){let t=ne(e);return t===void 0?void 0:e.switcherSettings?.(t.id)}function ao(e){return Qn.find(([t])=>t===e)?.[1]??e}function mi(e){return e.uiState.get(ci)==="entity"?"entity":"domain"}function hi(e){let t=e.uiState.get(li);return typeof t=="string"&&q(t)!==void 0?t:"light"}function fi(e){let t=Ve(e.document),n=e.uiState.get(rt);return typeof n=="string"&&t.includes(n)?n:t[0]}function ie(e){switch(R(e)){case"anywhere":return V;case"entity":return ke(e);case"switcher":return}}function ke(e){if(mi(e)==="domain")return{list:"domain",domain:hi(e)};let t=fi(e);return t===void 0?void 0:{list:"entity",entityId:t}}function Vr(e,t){return t.list==="anywhere"?"Anywhere menu":t.list==="domain"?`${K(t.domain)} menu`:`${j(e.hass,t.entityId)} menu`}var gi="me:sel:";function wi(e){return`${gi}${Mt(e)}`}function ct(e,t){let n=e.uiState.get(wi(t));if(typeof n=="string")return E(e.document,t).find(o=>v(x(o),n))}function $e(e,t,n){e.uiState.set(wi(t),n),e.requestUpdate()}function _r(e){if(ne(e)!==void 0)return at(e,void 0),!0;let t=ie(e);return t===void 0||ct(e,t)===void 0?!1:($e(e,t,void 0),!0)}function co(e,t,n){let o;e.edit(i=>{let r=Ct(i,t,{...n===void 0?{}:{position:n},targets:e.targets});return o=r.id,r.document}),o!==void 0&&$e(e,t,o)}function zn(e){let n=(o,i)=>Math.round((i+(o-.5)/ti*8)*100)/100;return c`<span class="thumb me-ring-thumb" aria-hidden="true"><svg viewBox=${`0 0 ${ni} ${ii}`}>
    <circle cx="22" cy="11" r=${8} class="me-thumb-track"></circle>
    ${e.map(o=>M`<circle cx=${n(o.x,22)} cy=${n(o.y,11)} r="2.2" fill=${o.color}></circle>`)}
  </svg></span>`}function lo(e,t){return t===void 0?[]:E(e.document,t).flatMap(n=>{if(n.isVisible===!1)return[];let o=Rt(typeof n.position=="string"?n.position:"");return o===void 0?[]:[{...o,color:B(n).color}]})}function uo(e,t){if(t==="switcher")return ee(e.switcherPages.length,"page","pages");let n=t==="anywhere"?V:ke(e);return n===void 0?"none yet":ee(E(e.document,n).length,"slot","slots")}function po(e,t){if(t==="switcher"){let n=e.switcherPages;return zn(n.map((o,i)=>({...to(i,n.length),color:o.color})))}return zn(lo(e,t==="anywhere"?V:ke(e)))}var mo="Round shortcut menus on your watch. Each opens with its own gesture. Pick one to see how it opens, then click its slots to choose what they do.",ho="Each kind is its own menu. A device keeps one of each.";function Wr(e){let t=R(e);return c`<nav class="me-rail me-menus-card" aria-label="Menus" title=${mo}>
    <div class="me-rail-list me-menu-list" role="list">
      ${Qn.filter(([n])=>e.sections===void 0||e.sections.includes(n)).map(([n,o])=>{let i=n===t,r=()=>{i||di(e,n)};return c`<div class="me-rail-row me-menu-row ${i?"on":""}" data-menu=${n} role="listitem" tabindex="0"
          aria-current=${i?"true":"false"} aria-label=${o} title=${Xi[n]} style=${`--h:${hn[n]}`}
          @click=${r}
          @keydown=${a=>{a.target!==a.currentTarget||a.key!=="Enter"&&a.key!==" "||(a.preventDefault(),r())}}>
          <span class="me-rail-ic" aria-hidden="true">${T(fn[n])}</span>
          <span class="me-rail-t"><b>${o}</b><small class="me-menu-count">${uo(e,n)}</small></span>
          ${po(e,n)}
        </div>`})}
    </div>
    <p class="me-rail-note">${ho}</p>
  </nav>`}function yi(e,t,n){return c`<span class="thumb me-thumb" style=${`--c:${n}`} aria-hidden="true"><span class="me-thumb-glyph">${oo(e,t,14,n)}</span></span>`}function Zn(e,t){return t===void 0||t.list==="anywhere"?"By entity: none has a menu of its own yet":t.list==="domain"?`${K(t.domain)} menu, by type`:`${j(e.hass,t.entityId)}'s own menu`}function fo(e){return e.hidden?"Not in the switcher":e.text===void 0?"Shown as its icon":e.text===e.name?"Shown by name":`Shown as ${e.text}`}function go(e,t,n){let o=n!==void 0&&v(n.id,t.id),i=fo(t),r=()=>at(e,t.id);return c`<div class="layer me-page-row ${o?"hl":""} ${t.hidden?"dim":""}" data-page=${t.id} style=${`--k:${t.color}`}
    role="listitem" tabindex="0" aria-current=${o?"true":"false"} aria-label=${t.name}
    title=${`${t.name} \xB7 ${i}`}
    @click=${a=>{a.target instanceof Element&&a.target.closest("button")||r()}}
    @keydown=${a=>{a.target!==a.currentTarget||a.key!=="Enter"&&a.key!==" "||(a.preventDefault(),r())}}>
    <span class="grip" aria-hidden="true"></span>
    ${yi(e,t.icon,t.color)}
    <span class="name"><b><span class="nm-t">${t.name}</span></b><small>${i}</small></span>
    <span class="right"><span class="badges">${t.hidden?c`<span class="badge">hidden</span>`:m}</span></span>
  </div>`}function wo(e){let t=ui(e),n=ne(e),o=t.filter(i=>i.hidden).length;return c`<section class="card lc me-slots-card" aria-label="Pages"
    style=${`--c: var(--wa-lc-layers, #4a7fe8); --thumb-w: ${ni}px; --thumb-h: ${ii}px`}>
    <div class="lc-head">
      <span class="swatch">${T("pages")}</span><span class="lc-title">Pages</span>
      <span class="lc-sub">${ee(t.length,"page","pages")}${o===0?"":`, ${o} hidden`}</span>
    </div>
    ${t.length===0?c`<div class="lc-note">No page shows in the switcher.</div>`:c`<div class="layers me-page-list" role="list">${t.map(i=>go(e,i,n))}</div>`}
  </section>`}function Dr(e){return R(e)==="switcher"?wo(e):m}function Fr(e){if(R(e)==="switcher")return[ee(e.switcherPages.length,"page","pages")];let t=ie(e);if(t===void 0)return[Zn(e,t)];let n=ee(E(e.document,t).length,"slot","slots");return t.list==="anywhere"?[n]:[Zn(e,t),n]}function Ur(e){return R(e)==="switcher"?ei:ie(e)===void 0?"Add an entity in the menu's settings to give it a menu of its own.":eo}function yo(e){let t=ne(e),n=pi(e);if(t!==void 0&&n!==void 0)return{context:`page:${t.id}`,specs:[bo(e,n)]};let o=ie(e),i=o===void 0?void 0:ct(e,o);if(i!==void 0&&o!==void 0)return{context:`slot:${x(i)}`,specs:Lo(e,o,i)};let r=R(e);return{context:`menu:${r}`,specs:Do(e,r)}}function jr(e){let t=R(e),n=ao(t),o=ie(e),i=o===void 0?void 0:ct(e,o),r=ne(e),a=pi(e),{context:s,specs:l}=yo(e),u=l.filter(h=>h!==m&&h.body!==m).map(h=>h.key),d=u.some(h=>mt(e.uiState,h)),p,f=m;if(r!==void 0&&a!==void 0)p=c`<div class="crumbs"><button class="root" title="The switcher's own style" @click=${()=>at(e,void 0)}>${n}</button><span class="sep">›</span><span class="kchip" style=${`--k:${io}`}>Page</span><span class="nm" title=${r.name}>${r.name}</span></div>`;else if(i===void 0||o===void 0)p=c`<div class="crumbs"><span class="kchip" style=${`--k:${no}`}>Menu</span><span class="nm" title=${Qi[t]}>${n}</span></div>`,f=c`<p class="me-menu-note me-pick-note">${t==="switcher"?Zi:Wo}</p>`;else{let h=st(e,i),w=x(i);p=c`<div class="crumbs"><button class="root" title="Edit the menu" @click=${()=>$e(e,o,void 0)}>${n}</button><span class="sep">›</span><span class="kchip" style=${`--k:${B(i).color}`}>Slot</span><span class="nm me-name" title=${`${h}. A slot is named by what it runs, else by its action.`}>${h}</span></div>`,f=c`<div class="me-acts">
      <button type="button" class="pe-btn pe-danger" ?disabled=${e.busy} title="Remove this slot from the menu"
        @click=${()=>e.edit(g=>At(g,o,w))}>${T("delete")}<span>Remove</span></button>
    </div>`}return c`<div class="insp-head me-insp-head">
      ${p}
      ${u.length<2?m:c`<button class="expand icon" title=${d?"Fold every section":"Open every section"} aria-label=${d?"Fold all":"Open all"}
        @click=${()=>{for(let h of u)e.uiState.set(h,!d);e.requestUpdate()}}>${T(d?"foldAll":"unfoldAll")}</button>`}
    </div>
    <div class="insp-body me-insp">${ft(e.uiState,l,s,()=>e.requestUpdate(),"me-ff")}${f}</div>`}function bo(e,t){let n=t.page;return{key:"mf:page",title:z,short:"Switcher",icon:"watch",hue:b.page,summary:yn(n),changed:wn(n),body:c`<fieldset class="ts-body me-body" ?disabled=${e.busy} aria-label=${z}>${xn(t)}</fieldset>`}}var xo={triggerMode:"Mode",confirmOnRelease:"Confirm on release",showBanner:"Show banner",bannerSeconds:"Banner seconds",openOnRelease:"Open on release",instanceSwitchBehavior:"Behavior",phraseId:"Phrase"};function bi(e,t){return t.key==="entityId"?t.target==="httpAction"?"HTTP action":e==="runScene"?"Scene":e==="runScript"?"Script":"Entity":t.key==="pageId"?t.target==="statusPage"?"Status page":"Page":xo[t.key]??t.key}var vo={navigation:"Go around",quickAction:"Do something",information:"Show something",remote:"Remote control"};function So(e,t){if(t==="entityControl"){let n=Tt(e)??"all";return n==="all"?"Any entity":K(n)}return vo[t]??bt(t)}function ko(e,t,n){let o=y(n),i=It(t),r=s=>{let l=H(s),u=l===void 0?{icon:J.unknownActionIcon,color:J.unknownActionColor}:l,d=s===o?void 0:xt(s,e.targets);return{raw:s,label:re(s),icon:u.icon,color:u.color,...d===void 0?{}:{why:d}}};return[...i.some(s=>s.actions.includes(o))?[]:[{heading:"Now",tiles:[r(o)]}],...i.map(s=>({heading:So(t,s.category),tiles:s.actions.map(r)}))]}function $o(e){return e.needsSetup===!0?`${e.name} (needs setup)`:e.source==="iphone"?`${e.name} (on the iPhone)`:e.name}function Xn(){return c`<button type="button" class="link" @click=${mn}>Open HTTP actions</button>`}function Mo(e,t,n){let o=t.find(i=>v(i.id,n));return o?.source==="home"&&o.needsSetup===!0?c`<div class="hint warn ts-under">Needs setup. ${Xn()}</div>`:e.httpLibrary!==void 0&&t.length===0?c`<div class="hint ts-under">${Zt} ${Xn()}</div>`:!e.catalogKnown&&e.httpLibrary!=="held"?c`<div class="hint ts-under">No HTTP actions to list yet.</div>`:m}function To(e,t,n,o,i){let r=x(n),a=Y(n)[i.key],s=typeof a=="string"?a:"",l=i.target==="page"?e.targets.pages:i.target==="statusPage"?e.targets.statusPages:i.target==="ttsPhrase"?e.targets.phrases??[]:e.targets.httpActions,u=s===""||l.some(g=>v(g.id,s)),d=g=>e.edit(N=>Oe(N,t,r,i.key,g===""?void 0:g)),p=i.target==="statusPage"&&e.statusPagesKnown===!0,f=i.target==="httpAction"&&e.httpLibrary==="held"&&!e.catalogKnown,h=i.target==="page"?"A page that is gone":i.target==="ttsPhrase"?e.targets.phrases===void 0?"A phrase not listed here":"A phrase that is gone":p?`Not in this ${Me(e.device??"watch")}'s status pages`:f?zt:Gt,w=g=>i.target==="httpAction"?$o(g):g.name;return c`<label class="field"><span>${bi(o,i)}</span>
    <select .value=${pt(l.find(g=>v(g.id,s))?.id??s)} @change=${g=>d(g.target.value)}>
      ${i.required===!0?m:c`<option value="" ?selected=${s===""}>None</option>`}
      ${u?m:c`<option value=${s} selected>${h}</option>`}
      ${l.map(g=>c`<option value=${g.id} ?selected=${v(g.id,s)}>${w(g)}</option>`)}
    </select></label>
    ${i.target==="ttsPhrase"?e.device==="iphone"?c`<div class="hint ts-under">${Bt()}</div>`:e.voice?.phrases===void 0?c`<div class="hint ts-under">No voice settings from this watch yet. Add phrases in Voice.</div>`:m:i.target==="statusPage"?p||e.catalogKnown?m:c`<div class="hint ts-under">${ut("status pages",e.device??"watch")} Add them in Status pages.</div>`:i.target==="httpAction"?Mo(e,e.targets.httpActions,s):m}`}function xi(e,t,n,o,i){let r=x(n),a=Y(n),s=(d,p)=>e.edit(f=>Oe(f,t,r,i.key,d),p),l=bi(o,i),u=Le(n,i);switch(i.type){case"entity":{let d=typeof a[i.key]=="string"?a[i.key]:"",p=o==="runScene"?"scene":o==="runScript"?"script":St();return c`<div class="ts-stack">${We({hass:e.hass},l,ri(e.hass,d),f=>s(f.entityId),`me:entity:${r}`,{domain:p,clearable:!1,needed:d===""})}</div>
        ${d===""?c`<div class="hint keep">Pick what it runs. A slot left without one is dropped when you save.</div>`:m}`}case"uuid":return To(e,t,n,o,i);case"enum":{if(i.key==="triggerMode"){let f=se(typeof a.entityId=="string"?a.entityId:""),h=vt(f),w=typeof u=="string"?u:h[0]??"",g=h.map(N=>[N,Ee(N)]);return h.includes(w)||g.unshift([w,Ee(w)]),P(l,w,g,N=>s(N),{snapBack:!0})}let d=_(i.enum),p=typeof u=="string"?u:String(i.default??"");return d.length<=4?k(l,p,d,f=>s(f)):P(l,p,d,f=>s(f),{snapBack:!0})}case"bool":return S(l,u===!0,d=>s(d),i.default);case"number":{if(i.key==="bannerSeconds"&&Le(n,{key:"showBanner",type:"bool",default:!0})===!1)return m;let d=typeof a[i.key]=="number"?a[i.key]:void 0;return qt(l,d,p=>s(p,`slot:${r}:${i.key}`),{...i.min===void 0?{}:{min:i.min},...i.max===void 0?{}:{max:i.max},step:1,optional:!0,placeholder:typeof i.absentMeans=="number"?String(i.absentMeans):"",unit:"s",def:null})}}}function vi(e,t,n){if(!Ae(t,n))return m;let o=x(n);return c`<div class="ts-stack">${k("Skip conditions",rn(He(n)),on,i=>e.edit(r=>Lt(r,t,o,sn(i))))}</div>
    <div class="hint ts-under">Skip runs the automation's actions without checking its conditions first. Default follows the tile, then ${dt("automationTriggerSkipConditions",Me(e.device??"watch"))}, which skips them unless it is turned off.</div>`}function Ro(e){let t=le(e);return t===void 0?"Every screen":t.length===0?"No entity under the finger":t.map(K).join(", ")}function Eo(e,t){let n=x(t),o=le(t),i=o===void 0,r=l=>e.edit(u=>Dt(u,n,l)),a=Wt(),s=(o??[]).filter(l=>!Ne(l));return c`<div class="mi-wrap">${k("Show on",i?"every":"some",[["every","Every screen"],["some","Only over some tiles"]],l=>r(l==="every"?void 0:a.slice(0,1)),{def:"every"})}</div>
    ${i?m:c`<div class="me-chips" role="group" aria-label="Entity types">
      ${[...a,...s].map(l=>{let u=o.includes(l),d=!Ne(l);return c`<button type="button" class="pe-chip ${u?"on":""} ${d?"odd":""}" aria-pressed=${u?"true":"false"}
          title=${d?"Not reported by the watch":m}
          @click=${()=>r(u?o.filter(p=>p!==l):[...o,l])}>${K(l)}</button>`})}
    </div>
    ${s.length===0?m:c`<div class="hint warn">${s.map(K).join(", ")}: Not reported by the watch.</div>`}
    <div class="hint">The slot shows only while the finger is over an entity of these types. With none picked, it shows only where no entity is under the finger.</div>`}`}function Po(e,t){return Ae(t,e)&&He(e)!==null}function Io(e){return e.isVisible===!1}function Co(e){return le(e)!==void 0}function Ao(e){let t=si(e);if(t===void 0)return!1;let n=B(e);return n.icon!==t.icon||!ro(n.color,t.color)}function Ho(e){let t=ce(e);return t.charAt(0)+t.slice(1).toLowerCase()}function Oo(e,t,n){let o=x(n),i=E(e.document,t).filter(r=>!v(x(r),o));return Ie().map(r=>{let a=i.find(l=>l.position===r),s={position:r,label:Ho(r),here:n.position===r};return a!==void 0&&(s.holder={name:st(e,a),...B(a)}),s})}function Kr(e,t,n){let o=y(n),i=H(o);return{fields:c`${i?.description?c`<div class="mi-desc">${i.description}</div>`:m}
    ${Ce(o)?c`<div class="hint keep">Only for a watch with more than one Home Assistant.</div>`:m}
    ${(i?.payload??[]).map(a=>xi(e,t,n,o,a))}
    ${vi(e,t,n)}`,voice:it(e,t,n),known:i!==void 0}}function Lo(e,t,n){let o=x(n),i=y(n),r=H(i),a=B(n),s=si(n),l=typeof n.position=="string"?n.position:"",u=c`<fieldset class="me-body" ?disabled=${e.busy} aria-label="What it does">
    ${r===void 0?c`<div class="hint warn">A newer app wrote this action. A watch with an older app cannot run it until the app is updated. Pick another action to replace it.</div>`:m}
    ${Wn(e.icons,i,ko(e,t,n),w=>e.edit(g=>_t(g,t,o,w,e.targets)))}
    ${r?.description?c`<div class="mi-desc">${r.description}</div>`:m}
    ${Ce(i)?c`<div class="hint keep">Only for a watch with more than one Home Assistant.</div>`:m}
    ${(r?.payload??[]).map(w=>xi(e,t,n,i,w))}
    ${vi(e,t,n)}
  </fieldset>`,d=c`<fieldset class="me-body" ?disabled=${e.busy} aria-label="Where">
    ${Dn(e.icons,a,Oo(e,t,n),w=>e.edit(g=>Ht(g,t,o,w)))}
    ${S("Shown on the watch",n.isVisible!==!1,w=>e.edit(g=>Ot(g,t,o,w)),!0)}
  </fieldset>`,p=c`<fieldset class="me-body" ?disabled=${e.busy} aria-label="Icon and color">
    <div class="ts-stack">${me({icons:e.icons,symbols:e.symbols},typeof n.icon=="string"?n.icon:"",w=>e.edit(g=>Nt(g,t,o,w),`slot:${o}:icon`),`me:icon:${o}`,{tint:typeof n.color=="string"?n.color:s?.color})}</div>
    <div class="ts-no-alpha">${pe("Color",typeof n.color=="string"?n.color:void 0,w=>{w!==void 0&&e.edit(g=>Vt(g,t,o,w),`slot:${o}:color`)},!1,s?.color)}</div>
  </fieldset>`,f=it(e,t,n),h=[{key:"mf:what",title:"What it does",short:"Action",icon:"content",hue:b.what,summary:re(i),changed:Po(n,t),body:u},{key:"mf:where",title:"Where",icon:"place",hue:b.where,summary:`${ce(l)}${n.isVisible===!1?", hidden":""}`,changed:Io(n),body:d}];return f!==void 0&&h.push({key:"mf:voice",title:"Voice",icon:"mic",hue:b.voice,summary:Gn(e,n),changed:Yn(n),body:c`<fieldset class="me-body me-voice" ?disabled=${e.busy} aria-label="Voice">${f}</fieldset>`}),h.push({key:"mf:icon",title:"Icon and color",short:"Icon",icon:"look",hue:b.icon,summary:c`${ht(a.color)}<span>${a.icon}</span>`,changed:Ao(n),body:p}),t.list==="anywhere"&&h.push({key:"mf:shows",title:"Shows on",icon:"states",hue:b.shows,summary:Ro(n),changed:Co(n),body:c`<fieldset class="me-body" ?disabled=${e.busy} aria-label="Shows on">${Eo(e,n)}</fieldset>`}),h}function Si(e,t){return t===void 0?"none yet":`${E(e.document,t).length} of ${Ie().length} filled`}function ki(e,t){if(t===void 0)return c`<p class="hint keep">Add an entity in Which menu first. Its slots show here.</p>`;let n=E(e.document,t),o=Pt(e.document,t);return c`<div class="me-slot-list" role="list" aria-label="Slots">
    ${n.length===0?c`<p class="hint keep">No slot yet.</p>`:m}
    ${n.map(i=>{let r=x(i),a=B(i),s=st(e,i),l=typeof i.position=="string"?ce(i.position):"";return c`<div role="listitem"><button type="button" class="me-slot-row ${i.isVisible===!1?"off":""}" data-slot=${r}
        title=${`Edit ${s}`} @click=${()=>$e(e,t,r)}>
        ${yi(e,a.icon,a.color)}
        <span class="me-slot-t"><b>${s}</b><small>${l}${i.isVisible===!1?", hidden":""}</small></span>
        <span class="me-slot-go" aria-hidden="true">${T("right")}</span>
      </button></div>`})}
    <button type="button" class="pe-btn me-slot-add" ?disabled=${e.busy||o.length===0}
      title=${o.length===0?"Every place around the ring is taken.":"Add a slot at the first free place"}
      @click=${()=>co(e,t)}>${T("plus")}<span>Add a slot</span></button>
  </div>`}function No(e){return[{key:"mf:look",title:"Look",icon:"look",hue:b.look,summary:Cn(e.document),changed:Q(e.document,"quickAction",En),body:c`<fieldset class="me-body me-style" ?disabled=${e.busy} aria-label="Look">${Rn(e,{names:!1})}</fieldset>`},{key:"mf:motion",title:"Motion",icon:"radial",hue:b.motion,summary:Hn(e.document),changed:Q(e.document,"quickAction",Tn),body:c`<fieldset class="me-body me-style" ?disabled=${e.busy} aria-label="Motion">${An(e)}</fieldset>`},{key:"mf:slots",title:"Slots",icon:"list",hue:b.slots,summary:Si(e,V),body:ki(e,V)},{key:"mf:names",title:"Names",icon:"text",hue:b.names,summary:In(e.document),changed:Q(e.document,"quickAction",Pn),body:c`<fieldset class="me-body me-style" ?disabled=${e.busy} aria-label="Names">${Qe(e)}</fieldset>`}]}function Vo(e){return[{key:"mf:sw-look",title:"Look",icon:"look",hue:b.look,summary:Nn(e.document),changed:Q(e.document,"pageSwitcher",On),body:c`<fieldset class="me-body me-style" ?disabled=${e.busy} aria-label="Look">${Ln(e)}</fieldset>`}]}function _o(e){let t=mi(e),n=l=>{e.uiState.set(ci,l),e.requestUpdate()},o=k("Edit",t,[["domain","By type"],["entity","By entity"]],l=>n(l)),i,r,a=!1;if(t==="domain"){let l=hi(e),u=q(l),d=$t(l),p=kt().map(w=>[w.domain,w.label]),f=Vn.flatMap(w=>{let g=q(w);return g===void 0?[]:[{domain:g.domain,label:g.label,icon:g.icon,color:Pe(g.domain).color}]}),h=u?.inheritKey?Et(e.document,l):!1;a=h,r=`By type \xB7 ${u?.label??l}`,i=c`<p class="hint keep">Each kind of thing gets its own menu. Pick one to edit it.</p>
      ${_n(e.icons,l,f,p,w=>{e.uiState.set(li,w),e.requestUpdate()})}
      ${d.length>0?c`<div class="hint ts-under keep">The same menu as ${d.map(w=>w.label).join(", ")}.</div>`:m}
      ${u?.inheritKey?be("Fill gaps with the All menu",h,w=>e.edit(g=>Ft(g,l,w)),!1,"Its slots show in places this menu leaves free. They are dashed on the watch."):m}`}else{let l=Ve(e.document),u=fi(e);r=`By entity \xB7 ${u===void 0?"none yet":j(e.hass,u)}`;let d=p=>{let f=p.entityId.trim();f!==""&&(e.edit(h=>Ut(h,f)),e.uiState.set(rt,f),e.uiState.set(ot,(Number(e.uiState.get(ot)??0)||0)+1),e.requestUpdate())};i=c`<div class="me-entities">
      ${l.length===0?c`<p class="hint keep">No entity has a menu of its own. Add one below: it starts as a copy of its type's menu.</p>`:m}
      ${l.map(p=>{let f=p===u;return c`<div class="me-entity ${f?"on":""}">
          <button type="button" class="me-entity-pick" aria-pressed=${f?"true":"false"}
            @click=${()=>{e.uiState.set(rt,p),e.requestUpdate()}}>
            <b>${j(e.hass,p)}</b><code>${p}</code></button>
          <button type="button" class="pe-btn pe-danger" title="Remove this entity's own menu. It follows its type's menu again."
            @click=${()=>e.edit(h=>jt(h,p))}>Remove</button>
        </div>`})}
      <div class="ts-stack">
        ${We({hass:e.hass},"Add an entity",ri(e.hass,""),d,`me:er:add:${String(e.uiState.get(ot)??0)}`,{clearable:!1})}
      </div>
    </div>`}let s=ke(e);return[{key:"mf:which",title:"Which menu",short:"Which",icon:"tap",hue:b.which,summary:r,changed:a,body:c`<fieldset class="me-body me-pick" ?disabled=${e.busy} aria-label="Which menu">${o}${i}</fieldset>`},{key:"mf:slots",title:"Slots",icon:"list",hue:b.slots,summary:Si(e,s),body:ki(e,s)}]}var Wo="Click a slot on the watch, or in Slots, to change what it does.";function Do(e,t){return t==="anywhere"?No(e):t==="switcher"?Vo(e):_o(e)}var Br=oe`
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
`;export{hn as a,fn as b,Go as c,Wn as d,tr as e,Ar as f,eo as g,ti as h,Hr as i,Or as j,Lr as k,oo as l,B as m,si as n,v as o,st as p,R as q,di as r,Nr as s,ne as t,ao as u,ie as v,Vr as w,ct as x,$e as y,_r as z,co as A,uo as B,Wr as C,Dr as D,Fr as E,Ur as F,jr as G,ko as H,Kr as I,Br as J};
