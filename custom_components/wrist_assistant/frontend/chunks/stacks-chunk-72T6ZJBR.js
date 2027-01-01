import{a as ve}from"./stacks-chunk-UFWQMPGX.js";import{$ as bn,K as gn,L as wn,M as yn,aa as Xe,ba as te}from"./stacks-chunk-5VFNWNNA.js";import{C as hn}from"./stacks-chunk-WTAJNIS4.js";import{d as Ue}from"./stacks-chunk-LVCF3HDT.js";import{b as fn,d as xe}from"./stacks-chunk-3ZIXXEOB.js";import{Ba as en,Ea as tn,Ga as nn,Ha as P,Ja as v,Ka as ee,Ma as k,Na as j,Ua as Ke,Wa as be}from"./stacks-chunk-BDHPT5PH.js";import{$b as B,Ib as Je,Jb as qe,Kb as an,Lb as cn,Mb as Ye,Nb as Ge,Xb as ln,ac as dn,ai as un,b as on,bi as pn,ci as mn,ei as ze,j as rn,m as sn}from"./stacks-chunk-4IJKNWBO.js";import{_a as xn}from"./stacks-chunk-L4OT46S6.js";import{a as St,b as kt,c as $t}from"./stacks-chunk-XHH37IG5.js";import{$ as Be,B as fe,C as Ne,D as he,E as Ht,F as Nt,H as Vt,I as _t,J as Ve,K as Wt,L as Dt,M as Ft,N as jt,O as _e,P as We,Q as Bt,R as Ut,S as Kt,T as Jt,U as De,V as Fe,W as qt,X as je,Y as Yt,Z as ge,_ as Gt,a as X,ba as zt,ca as Xt,da as we,ea as _,fa as ye,g as V,ga as F,h as pe,ha as Zt,i as Rt,j as y,k as Z,la as Qt,m as Et,n as me,o as Ct,p as Le,q as He,r as Pt,s as At,t as Q,u as It,v as D,w as Ot,x as Lt,y as C,z as x}from"./stacks-chunk-5OQ5VWUY.js";import{qb as Mt,ub as Tt}from"./stacks-chunk-HD53WGKN.js";import{c as vt}from"./stacks-chunk-WVFFPHHO.js";import{g as T}from"./stacks-chunk-EEGWIMY5.js";import{La as bt,Ma as Pe,Mc as Ie,dd as N,ed as Oe,ma as yt,t as wt}from"./stacks-chunk-RUVITHB3.js";import{b as ue,f as c,g as M,i as p}from"./stacks-chunk-HLU4S7DW.js";import{d as Ae,f as xt}from"./stacks-chunk-7W3HTWVM.js";import{F as z}from"./stacks-chunk-347HX2DE.js";var Se="color-mix(in srgb, var(--wa-hue-green) 55%, var(--wa-hue-blue))",vn={anywhere:"var(--wa-hue-purple)",switcher:"var(--wa-hue-blue)",entity:Se},Sn={anywhere:"radial",switcher:"pages",entity:"tap"},b={look:"var(--wa-hue-pink)",motion:"var(--wa-hue-orange)",slots:"var(--wa-hue-blue)",names:Se,which:Se,pages:"var(--wa-hue-blue)",name:"var(--wa-hue-grey)",what:"var(--wa-hue-blue)",where:"var(--wa-hue-pink)",voice:"var(--wa-hue-purple)",icon:"var(--wa-hue-green)",shows:"var(--wa-hue-yellow)",page:Se};function Vi(e,t){return Object.is(e,t)?!0:typeof e!="object"||typeof t!="object"||e===null||t===null?!1:JSON.stringify(e)===JSON.stringify(t)}function _i(e,t,n=Vi){if(e.length===0)return{mixed:!0};let i=t(e[0]);for(let o=1;o<e.length;o+=1)if(!n(i,t(e[o])))return{mixed:!0};return{mixed:!1,value:i}}function Wi(e,t,n,i){if(t===e)return!0;let o=new Set([...Object.keys(e),...Object.keys(t)]);for(let l of o)if(l!=="pages"&&e[l]!==t[l])return!1;let s=Array.isArray(e.pages)?e.pages:[],r=Array.isArray(t.pages)?t.pages:[];if(s.length!==r.length)return!1;let a=xt(e,n);for(let l=0;l<s.length;l+=1){if(s[l]===r[l])continue;if(s[l]!==a)return!1;let u=s[l],d=r[l];for(let f of new Set([...Object.keys(u),...Object.keys(d)]))if(f!=="items"&&u[f]!==d[f])return!1;let m=Array.isArray(u.items)?u.items:[],h=Array.isArray(d.items)?d.items:[];if(m.length!==h.length)return!1;for(let f=0;f<m.length;f+=1){if(m[f]===h[f])continue;let w=m[f]?.id;if(!Ae(w,i)||!Ae(h[f]?.id,i))return!1}}return!0}function Di(e,t,n,i){let o=e;for(let s of n){let r=i(o,s);if(!Wi(o,r,t,s))return e;o=r}return o}function kr(e,t){let n=e.picked;return n===void 0?t:i=>Di(i,e.pageId,n.ids,(o,s)=>n.as(s,()=>t(o)))}function $r(e,t){let n=e.picked;return n!==void 0&&_i(n.tiles,t).mixed}function Mr(e,t){let n=e.picked;return n===void 0?t():n.ids.every(i=>n.as(i,t))}function Tr(e,t){let n=e.picked;return n===void 0?t():n.ids.some(i=>n.as(i,t))}function Rr(e,t){let n=e.picked;if(n===void 0)return t();for(let i of n.ids){let o=n.as(i,t);if(o!==void 0)return o}}var kn="Mixed";var Ze="Default",Fi="Custom",ji="Form",Bi={solid:"Solid",gradient:"Gradient"},et="#RAINBOW",Qe="Rainbow",Ui="linear-gradient(135deg, #FF453A, #FF9F0A, #FFD60A, #30D158, #64D2FF, #0A84FF, #BF5AF2)";function Ki(e,t,n,i,o=p,s=p,r,a){let l=Yi(t,n,a),u=d=>{if(r===void 0)return;let m=d.relatedTarget;d.type==="focusout"&&typeof Node<"u"&&m instanceof Node&&d.currentTarget?.contains(m)||r.end()};return c`<div class="ts-swatches" role="group" aria-label=${e}
    @pointerleave=${r===void 0?p:u} @focusout=${r===void 0?p:u}>
    ${o}
    ${t.map((d,m)=>{let h=bn(d);if(h===void 0)return p;let f=te(n,d),w=h.from===h.to?h.from:`Gradient from ${h.from} to ${h.to}`,g=r===void 0?p:()=>r.swatch(d,w);return c`<button type="button" class="ts-swatch ${f?"on":""}" aria-pressed=${f?"true":"false"}
        title=${w} aria-label=${w} data-fold=${l.has(m)?"":p}
        style=${`--sw:linear-gradient(135deg, ${h.from}, ${h.to})`}
        @pointerenter=${g} @focus=${g}
        @click=${()=>{i(d),r?.end()}}></button>`})}
    ${l.size===0?p:c`<button type="button" class="ts-more-btn" aria-expanded="false" @click=${Gi}>
      <span class="more">${Ji}</span><span class="less">${qi}</span></button>`}
    ${s}
  </div>`}var Ji="More colors",qi="Fewer colors";function Yi(e,t,n){let i=new Set;return n===void 0||e.length<=n+1||e.forEach((o,s)=>{s>=n&&!te(t,o)&&i.add(s)}),i}function Gi(e){let t=e.currentTarget,n=t.closest(".ts-swatches");if(n===null)return;let i=n.toggleAttribute("data-more");t.setAttribute("aria-expanded",i?"true":"false")}function zi(e,t,n){let i=n===void 0?p:()=>n.swatch(et,Qe);return c`<button type="button" class="ts-swatch ${e?"on":""}" aria-pressed=${e?"true":"false"}
    title=${Qe} aria-label=${Qe}
    style=${`--sw:${Ui}`}
    @pointerenter=${i} @focus=${i}
    @click=${()=>{t(),n?.end()}}></button>`}var $n={capture:!0,handleEvent(e){e.currentTarget?.hidden===!0&&e.stopPropagation()}},Mn="Custom color";function Xi(e,t,n){let i=s=>{n?.end();let r=s.currentTarget?.closest(".ts-swatch-row")?.nextElementSibling??null,a=null;for(;r!==null&&a===null;)a=r.matches(".ts-custom")?r:r.querySelector(".ts-custom"),r=r.nextElementSibling;if(a===null)return;a.hidden=!1;let l=a.querySelector("input[type=color]");try{l?.showPicker()}catch{l?.focus()}},o=e&&t!==void 0?`--sw-in:radial-gradient(circle, ${t} 0 45%, transparent 48%)`:"";return c`<button type="button" class="ts-swatch-custom ts-swatch ${e?"on":""}" aria-pressed=${e?"true":"false"}
    title=${Mn} aria-label=${Mn} style=${o} @click=${i}></button>`}function Zi(e,t,n){let i=n?.default===void 0?p:()=>n.default();return c`<button type="button" class="pe-chip ts-color-default ${e.on?"on":""}" aria-pressed=${e.on?"true":"false"}
    aria-label=${t===void 0?Ze:`${Ze} ${t.toLowerCase()}`}
    @pointerenter=${i} @focus=${i}
    title=${e.title} @click=${()=>{e.pick(),n?.end()}}>${Ze}</button>`}var Qi="Tile color";function eo(e,t){let n=t?.tile===void 0?p:()=>t.tile();return c`<button type="button" class="pe-chip ts-color-tile ${e.on?"on":""}" aria-pressed=${e.on?"true":"false"}
    @pointerenter=${n} @focus=${n}
    title=${e.title} @click=${()=>{e.pick(),t?.end()}}>${Qi}</button>`}function Tn(e,t=!1){if(e.forms.length<2)return p;let n=t?"none":e.shown==="rainbow"?"gradient":e.shown;return v(e.title??ji,n,e.forms.map(i=>[i,Bi[i]]),i=>{(i==="solid"||i==="gradient")&&e.pick(i)})}function Rn(e){let t=e.mixed===!0,n=t?void 0:e.color,i=e.form===void 0||e.form.forms.length<2?void 0:e.form,o=i?.shown==="rainbow"?"gradient":i?.shown??"none",s=t?"none":o,r=te(n,et),a=e.rainbow!==void 0&&(i===void 0||!i.forms.includes("gradient")||o==="gradient")?zi(r,()=>e.pickSwatch(et),e.trial):p,l=r?e.rainbow?.note:void 0,u=e.swatches,d=r||u.some(E=>te(n,E))||e.default?.on===!0||e.tile?.on===!0,m=!t&&e.custom.shown!==void 0&&e.custom.shown!==""&&!d,h=c`${a}${Xi(m,e.custom.shown,e.trial)}`,f=c`<em class="pc-mixed">${kn}</em>`,w=i?.inRow===!0?c`<div class="ts-color-form">${Tn(i,t)}</div><i class="ts-color-rule" aria-hidden="true"></i>`:p,g=c`${w}${t&&e.label===void 0?f:p}${e.default===void 0?p:Zi(t?{...e.default,on:!1}:e.default,e.label??(i?.inRow===!0?void 0:i?.title),e.trial)}${e.tile===void 0?p:eo(t?{...e.tile,on:!1}:e.tile,e.trial)}`;return c`
    ${e.label===void 0?p:c`<div class="ts-sub-h"><span>${e.label}</span>${t?f:p}</div>`}
    ${i===void 0||i.inRow===!0?p:Tn(i,t)}
    <div class="ts-swatch-row">${Ki(e.swatchesLabel,u,n,e.pickSwatch,g,h,e.trial,e.fold)}</div>
    ${l===void 0?p:c`<div class="hint ts-under">${l}</div>`}
    ${e.wrap(c`<div class="ts-no-alpha ts-custom" ?hidden=${!m} @input=${$n} @change=${$n}>${j(Fi,e.custom.shown,e.custom.pick)}</div>`)}`}var ne="In the page switcher",to="Switcher label (optional)",no="Defaults to the page name",io=["switcherIcon","switcherColor","switcherText","switcherDisplayMode","hideFromSwitcher"],it="switcher-settings",En=`${it}:resetDot`;function Cn(e){return dn(e,io,t=>{let n=B(t);return[n.switcherIcon,n.switcherColor,n.switcherText,n.switcherDisplayMode??"text",n.hideFromSwitcher]})}function Pn(e){let t=B(e);return t.hideFromSwitcher?"Hidden":t.switcherText??(t.switcherDisplayMode==="icon"?"Icon":"Shown")}function ot(e,t){return`${it}:typed:${e.pageId.toUpperCase()}:${t}`}function tt(e,t){let n=e.uiState.get(ot(e,t));return typeof n=="string"?n:void 0}function oo(){if(typeof document>"u")return null;let e=document.activeElement;for(;e?.shadowRoot?.activeElement;)e=e.shadowRoot.activeElement;return e}function An(e){let t=oo(),n=typeof HTMLElement<"u"&&t instanceof HTMLElement?t.closest("[data-sw-field]")?.dataset.swField:void 0;for(let i of[...e.uiState.keys()])i.startsWith(`${it}:typed:`)&&(n===void 0||i!==ot(e,n))&&e.uiState.delete(i)}function O(e,t,n=!1){let i=e.uiState.delete(En);e.busy||e.edit(t,n&&!i?{typing:!0}:void 0)}function nt(e,t,n){let i=ot(e,t),o=a=>typeof HTMLInputElement<"u"&&a instanceof HTMLInputElement&&a.type==="text"&&!a.closest(".alpha");return c`<div class="ts-typing" data-sw-field=${t}
    @input=${{capture:!0,handleEvent:a=>{o(a.target)&&e.uiState.set(i,a.target.value)}}}
    @click=${{capture:!0,handleEvent:a=>{!(a.target instanceof Element)||a.target.closest(".reset-dot")===null||(e.endCoalesce(),e.uiState.set(En,!0))}}}
    @change=${a=>{let l=a.target;typeof HTMLInputElement>"u"||!(l instanceof HTMLInputElement)||(l.type==="color"&&e.endCoalesce(),l.type==="checkbox"&&(e.uiState.delete(i),e.endCoalesce(),e.requestUpdate()))}}
    @focusout=${a=>{!o(a.target)||a.relatedTarget instanceof Node&&a.currentTarget.contains(a.relatedTarget)||(e.uiState.delete(i),e.endCoalesce(),e.requestUpdate())}}>${n}</div>`}function In(e){An(e);let t=B(e.page),n=t.switcherDisplayMode??"text",i=Je.map(r=>[r,r==="icon"?"Icon":"Name"]),o=xe(e),s=t.hideFromSwitcher;return c`
    ${k("Hidden",t.hideFromSwitcher,r=>O(e,a=>Ge(a,e.pageId,r)),!1)}
    ${t.hideFromSwitcher?c`<div class="hint ts-under">The page stays on the ${o}. Only the switcher leaves it out.</div>`:p}
    ${s?p:v("Show as",i.some(([r])=>r===n)?n:"text",i,r=>O(e,a=>Ye(a,e.pageId,r)))}
    ${On(e)}`}function On(e){let t=e.page,n=B(t),i=n.switcherDisplayMode??"text",o=typeof t.name=="string"?t.name:"",s=m=>O(e,h=>qe(h,e.pageId,m)),r=(m,h=!1)=>O(e,f=>an(f,e.pageId,m),h),a=xe(e),l=ln(t),u=n.hideFromSwitcher,d=i==="icon";return c`
    ${nt(e,"switcherText",tn(to,tt(e,"switcherText")??n.switcherText??"",m=>O(e,h=>cn(h,e.pageId,m),!0),{placeholder:o}))}
    <div class="hint keep ts-under">${no}</div>
    ${u?p:c`${d?c`<div class="ts-chips" role="group" aria-label="Switcher icon">
      <button type="button" class="pe-chip ${n.switcherIcon===void 0?"on":""}" aria-pressed=${n.switcherIcon===void 0?"true":"false"}
        title=${`The ${a} picks one from the page's first tile`} @click=${()=>O(e,m=>qe(m,e.pageId,""))}>Automatic icon</button>
    </div>
    ${nt(e,"switcherIcon",be({icons:e.icons,symbols:e.symbols,device:fn(e),platform:e.platform},tt(e,"switcherIcon")??n.switcherIcon??"",s,"sw:switcher-icon",{plainNames:!0,emptyText:`Picked by the ${a}`,tint:n.switcherColor}))}`:p}
    ${Rn({label:"Color",color:n.switcherColor,swatches:Tt(l,!1),swatchesLabel:`Color: ${Mt(l)} colors`,pickSwatch:m=>r(m),default:{title:`The ${a} picks a color for each page`,on:n.switcherColor===void 0,pick:()=>r(void 0)},custom:{shown:tt(e,"switcherColor")??Xe(n.switcherColor),pick:m=>{m!==void 0&&r(m,!0)}},wrap:m=>nt(e,"switcherColor",m)})}
    <div class="hint ts-under">Left empty, the ${a} picks the ${d?"icon and color":"color"} itself.</div>`}`}function Kr(e,t,n){An(e);let i=e.page,o=B(i),s=o.switcherDisplayMode??"text",r=o.hideFromSwitcher,a=typeof i.name=="string"?i.name:"",l=Xe(o.switcherColor),u=xe(e);return c`<div class="sw-line" role="group" aria-label=${ne}>
    <span class="sw-line-l">In the switcher</span>
    ${r?c`<span class="sw-line-off">Left out. The page stays on the ${u}.</span>`:c`
      <div class="seg sw-line-seg" role="radiogroup" aria-label="Show as">
        ${Je.map(d=>c`<button type="button" role="radio" class=${d===s?"on":""} aria-checked=${d===s?"true":"false"}
          ?disabled=${e.busy} @click=${()=>{d!==s&&O(e,m=>Ye(m,e.pageId,d))}}>${d==="icon"?"Icon":"Name"}</button>`)}
      </div>
      <button type="button" class="sw-line-more ${t?"on":""}" aria-expanded=${t?"true":"false"} title="Its label, icon and color" @click=${n}>
        <i class=${l===void 0?"auto":""} style=${l===void 0?"":`background:${l}`} aria-hidden="true"></i>
        <span>${o.switcherText??a}</span>
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>`}
    <label class="pe-switch sw-line-hide" title="Leave the page out of the page switcher"><span>Hidden</span>
      <input type="checkbox" role="switch" .checked=${r} ?disabled=${e.busy}
        @change=${d=>O(e,m=>Ge(m,e.pageId,d.target.checked))} /></label>
  </div>
  ${t&&!r?c`<fieldset class="ts-body pe-switcher sw-line-x" ?disabled=${e.busy} aria-label=${ne}>${On(e)}</fieldset>`:p}`}function ie(e){return typeof e=="string"&&e.trim()!==""?e:void 0}function ro(e){let t={},n=ie(e.defaultAssistAgentId);n!==void 0&&(t.defaultAssistAgentId=n);let i=Array.isArray(e.defaultSpeakers)?e.defaultSpeakers.filter(s=>ie(s)!==void 0):[];i.length>0&&(t.defaultSpeakers=i);let o=ie(e.defaultTTSEngine);return o!==void 0&&(t.defaultTTSEngine=o),t}function zr(e){return e!==void 0&&e.revision>0&&z(e.document)?e.document:void 0}function Xr(e,t){return e!==void 0?ro(e):t?.voice}function Zr(e){return(e!==void 0&&Array.isArray(e.phrases)?e.phrases:[]).filter(z).filter(n=>typeof n.id=="string"&&n.id!=="").map(n=>({id:n.id,name:ie(n.label)?.trim()??ie(n.message)?.trim()??"New phrase"}))}var Ln="Set the voice defaults in Voice";function _n(e,t,n,i,o,s,r=""){return c`<div class="mi-look">
    <div class="mi-look-title">${en(e,t,n,l=>s(l),l=>i.find(([u])=>u===l)?.[1]??l)}</div>
    <div class="mi-pics ${r}" role="group" aria-label=${e} style=${`--n:${i.length}`}>
      ${i.map(([l,u])=>{let d=l===t;return c`<button type="button" class="mi-pic ${d?"on":""}" aria-pressed=${d?"true":"false"} aria-label=${`${e}: ${u}`}
          @click=${()=>{l!==t&&s(l)}}>${o(l)}<span class="mi-pic-name">${u}</span></button>`})}
    </div>
  </div>`}function $e(e,t,n,i,o){return c`<div class="mi-switch">${k(e,t,n,i)}<div class="hint mi-switch-hint">${o}</div></div>`}function so(e){return c`<div class="mi-wrap">${e}</div>`}function re(e,t){return we(e).find(n=>n.key===t)}function rt(e,t){return typeof e=="number"&&typeof t=="number"?Math.abs(e-t)<1e-9:typeof e=="string"&&typeof t=="string"?e.toUpperCase()===t.toUpperCase():e===t}function se(e,t,n){return we(t).some(i=>n.includes(i.key)&&ye(e,t,i)&&!rt(_(e,t,i),i.default))}function oe(e,t,n){let i=re(t,n);if(i===void 0)return;let o=`style:${t}:${n}`;return{field:i,value:_(e.document,t,i),set:(s,r=!1)=>e.edit(a=>Zt(a,t,n,s),r?o:void 0)}}function st(e){return typeof e.value=="number"?e.value:Number(e.field.default)}function Me(e,t){return t===void 0?p:ee(e,st(t),n=>t.set(n,!0),{min:t.field.min??0,max:t.field.max??1,step:t.field.step??.01,def:Number(t.field.default)})}function Hn(e,t,n,i){if(t===void 0)return p;let o=t.value===!0?"on":"off",s=t.field.default===!0?"on":"off";return _n(e,o,s,[["off",n[0]],["on",n[1]]],r=>i(r==="on"),r=>t.set(r==="on"))}var ao=["showIconBubble","backgroundDim","showNeonOutline","showContextLabel","glowIntensity"],Wn=["entranceStyle","beamStyle","beamColor","beamIntensity","showFingerShadow"],Nn=[[.4,"Light"],[.65,"Medium"],[1,"Full"]];function co(e){return c`<span class="mi-well mi-backdrop ${e?"glass":""}" aria-hidden="true">
    <span class="mi-tiles"><i></i><i></i><i></i><i></i></span><span class="mi-veil"></span>
    <span class="mi-ring"><i></i><i></i><i></i></span>
  </span>`}function lo(e){return c`<span class="mi-well mi-buttons ${e?"neon":""}" aria-hidden="true"><i></i><i></i><i></i></span>`}function uo(e){if(e===void 0)return p;let t=st(e),n=(e.field.presets??Nn.map(([o,s])=>({value:o,label:s}))).map(o=>[String(o.value),Nn.find(([s])=>rt(s,o.value))?.[1]??o.label]),i=n.find(([o])=>rt(Number(o),t))?.[0]??"";return c`${v("How dark",i,n,o=>e.set(Number(o)),{def:String(e.field.default)})}
    ${Me("Exact",e)}`}function Dn(e,t={}){let n=i=>oe(e,"quickAction",i);return c`
    ${Hn("Behind the ring",n("showIconBubble"),["Solid","Glass"],co)}
    ${uo(n("backgroundDim"))}
    ${Hn("Buttons",n("showNeonOutline"),["Plain","Neon"],lo)}
    ${t.names===!1?p:at(e)}
    ${Me("Glow",n("glowIntensity"))}`}var Fn=ao.filter(e=>e!=="showContextLabel"),jn=["showContextLabel"];function at(e){let t=oe(e,"quickAction","showContextLabel");return t===void 0?p:$e("Names under the buttons",t.value===!0,n=>t.set(n),t.field.default===!0,"Each slot's name shows under its button.")}function Bn(e){let t=re("quickAction","showContextLabel");return t===void 0?"":_(e,"quickAction",t)===!0?"Shown under buttons":"Hidden under buttons"}function Un(e){let t=n=>{let i=re("quickAction",n);return i===void 0?void 0:_(e,"quickAction",i)};return`${t("showIconBubble")===!0?"Glass":"Solid"}, ${t("showNeonOutline")===!0?"Neon":"Plain"} buttons`}function po(){let e=F("BeamStyle");return[...e.filter(([t])=>t==="none"),...e.filter(([t])=>t!=="none")]}function mo(e){let t=M``;switch(e){case"sectorWedge":t=M`<path class="b soft" d="M9 14 L33 5 A10 10 0 0 1 33 23 Z" />`;break;case"auroraWash":t=M`<path class="b faint" d="M9 14 C17 4 25 4 33 14 C25 24 17 24 9 14 Z" /><path class="b soft" d="M9 14 C18 9 25 9 33 14 C25 19 18 19 9 14 Z" />`;break;case"radiantBloom":t=M`<circle class="b faint" cx="33" cy="14" r="9" /><circle class="b soft" cx="33" cy="14" r="6" /><path class="l" d="M9 14 H27" />`;break;case"ripplePulse":t=M`<circle class="r" cx="33" cy="14" r="6" /><circle class="r faint" cx="33" cy="14" r="9.5" /><path class="l dash" d="M9 14 H26" />`;break;case"wakeWave":t=M`<path class="l" d="M9 14 Q13 8 17 14 T25 14 T33 14" /><path class="l faint" d="M9 17 Q13 11 17 17 T25 17 T33 17" />`;break}return c`<span class="mi-well mi-beam" aria-hidden="true"><svg viewBox="0 0 42 28" width="42" height="28">
    ${t}<circle class="dot" cx="9" cy="14" r="2.6" /><circle class="dot" cx="33" cy="14" r="3.4" />
  </svg></span>`}function fo(e,t){if(t===void 0||!ye(e.document,"quickAction",t.field))return p;let n=typeof t.value=="string"?t.value:String(t.field.default),i=t.field.swatches;return c`<div class="ts-no-alpha">${j("Beam color",n,o=>{o!==void 0&&t.set(o,!0)},!1,String(t.field.default))}</div>
    ${i===void 0?p:c`<div class="ts-swatch-row"><div class="ts-swatches" role="group" aria-label="Beam color">
      ${i.map(o=>{let s=o.toUpperCase()===n.toUpperCase();return c`<button type="button" class="ts-swatch ${s?"on":""}" aria-pressed=${s?"true":"false"} title=${o} aria-label=${o}
          style=${`--sw:${o}`} @click=${()=>t.set(o)}></button>`})}</div></div>`}`}function Kn(e){let t=r=>oe(e,"quickAction",r),n=t("entranceStyle"),i=t("beamStyle"),o=t("beamIntensity"),s=t("showFingerShadow");return c`
    ${n===void 0?p:so(v("Opening",String(n.value),F("EntranceStyle"),r=>n.set(r),{def:String(n.field.default)}))}
    ${i===void 0?p:_n("Beam from your finger to the slot",String(i.value),String(i.field.default),po(),mo,r=>i.set(r),"beams")}
    ${fo(e,t("beamColor"))}
    ${o===void 0||!ye(e.document,"quickAction",o.field)?p:Me("Beam strength",o)}
    ${s===void 0?p:$e("Finger shadow",s.value===!0,r=>s.set(r),s.field.default===!0,"A soft dark spot where your finger rests.")}`}function Jn(e){let t=r=>{let a=re("quickAction",r);return a===void 0?"":String(_(e,"quickAction",a))},n=(r,a)=>F(r).find(([l])=>l===a)?.[1]??a,i=t("beamStyle"),o=t("entranceStyle");return`${o==="none"?"No opening motion":`Opening ${n("EntranceStyle",o).toLowerCase()}`}, ${i==="none"?"no beam":`${n("BeamStyle",i).toLowerCase()} beam`}`}var qn=["glowIntensity","selectedScale"];function U(e){return Math.round(e*1e3)/10}function Yn(e){let t=oe(e,"pageSwitcher","glowIntensity"),n=oe(e,"pageSwitcher","selectedScale");return c`${Me("Glow",t)}
    ${n===void 0?p:ee("Picked page size",U(st(n)),i=>n.set(Math.round(i*100)/1e4,!0),{min:U(n.field.min??1),max:U(n.field.max??1.5),step:U(n.field.step??.05),def:U(Number(n.field.default)),unit:"%",format:i=>`${Math.round(i)}%`})}`}function Gn(e){let t=re("pageSwitcher","selectedScale"),n=t===void 0?void 0:_(e,"pageSwitcher",t);return typeof n=="number"?`Picked page ${Math.round(U(n))}%`:""}function ke(e,t,n,i){return e.render(t,n,i)??c`<span class="mi-glyph-dot" style=${`background:${i}`}></span>`}var zn=["light","switch","lock","cover","climate","media_player"],ho={media_player:"Media player"};function Xn(e,t,n,i,o){let s=n.some(a=>a.domain===t),r=s?[["","Pick another type"],...i]:[...i];return c`<div class="mi-pics mi-types" role="group" aria-label="Types">
      ${n.map(a=>{let l=a.domain===t,u=ho[a.domain]??a.label;return c`<button type="button" class="mi-pic mi-type ${l?"on":""}" aria-pressed=${l?"true":"false"} data-type=${a.domain}
          @click=${()=>{l||o(a.domain)}}><span class="mi-icon-well" aria-hidden="true">${ke(e,a.icon,16,a.color)}</span><span class="mi-pic-name">${u}</span></button>`})}
    </div>
    ${P("More types",s?"":t,r,a=>{a!==""&&a!==t&&o(a)},{snapBack:!0})}`}function Zn(e,t,n,i){return c`<div class="mi-acts">${n.map(o=>c`<div class="mi-act-group" role="group" aria-label=${o.heading}>
    <div class="mi-act-h">${o.heading}</div>
    <div class="mi-act-grid">${o.tiles.map(s=>{let r=s.raw===t,a=!r&&s.why!==void 0;return c`<button type="button" class="mi-act ${r?"on":""}" aria-pressed=${r?"true":"false"} ?disabled=${a} data-action=${s.raw}
        title=${s.why??p} @click=${()=>{r||i(s.raw)}}>
        <span class="mi-icon-well" aria-hidden="true">${ke(e,s.icon,14,s.color)}</span>
        <span class="mi-act-t"><span class="mi-act-name">${s.label}</span>
          ${s.why===void 0||r?p:c`<small class="mi-act-why">${s.why}</small>`}</span>
      </button>`})}</div>
  </div>`)}</div>`}var go=[["topLeft","topCenter","topRight"],["leftCenter",null,"rightCenter"],["bottomLeft","bottomCenter","bottomRight"]];function Vn(e){return e.here?e.holder===void 0?`${e.label}, here now`:`${e.label}, here now, shared with ${e.holder.name}`:e.holder===void 0?`${e.label}, move here`:`${e.label}, swap with ${e.holder.name}`}function Qn(e,t,n,i){let o=new Map(n.map(r=>[r.position,r])),s=r=>{if(r===null)return c`<span class="mi-where-finger" aria-hidden="true"><i></i></span>`;let a=o.get(r);if(a===void 0)return c`<span class="mi-where-cell" aria-hidden="true"></span>`;let l=a.here?"here":a.holder===void 0?"free":"held",u=a.here?ke(e,t.icon,14,t.color):a.holder===void 0?T("plus"):ke(e,a.holder.icon,13,a.holder.color);return c`<button type="button" class="mi-where-cell ${l}" data-place=${r} aria-label=${Vn(a)} title=${Vn(a)}
      aria-current=${a.here?"true":"false"} style=${a.here?`--c:${t.color}`:p}
      @click=${()=>{a.here||i(r)}}>${u}</button>`};return c`<div class="mi-where">
    <div class="mi-where-ring" role="group" aria-label="Place on the ring">${go.map(r=>r.map(s))}</div>
    <p class="hint mi-where-note">Click a place to move it there. A place that holds another slot swaps with it.</p>
  </div>`}var ss=ue`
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
`;var L=ve.routing;function ct(e){return L.actions.find(t=>t.action===e)}function W(e){return ct(e)?.keys??[]}function $(e){return Object.hasOwn(L.keys,e)?L.keys[e]:void 0}function J(e){return z(e.voiceConfig)?e.voiceConfig:{}}function wo(e,t){let n=L.legacy[`${e}.${t}`];return n===void 0?t:/reads as (\w+)/.exec(n)?.[1]??t}function H(e,t){let n=$(t);if(n===void 0)return;let i=Object.hasOwn(e,t)?e[t]:void 0;switch(n.type){case"enum":{let o=L.enums[n.enum??""]??[];return typeof i=="string"&&o.includes(i)?wo(t,i):n.default}case"bool":return typeof i=="boolean"?i:n.default;case"int":{if(typeof i!="number"||!Number.isFinite(i))return n.default;let[o,s]=n.clamp??[-1/0,1/0];return Math.min(s,Math.max(o,Math.round(i)))}case"entity":return typeof i=="string"?i.trim():n.default;case"array":return Array.isArray(i)?i.filter(o=>typeof o=="string"):n.default}}function ti(e,t){let n=$(t)?.shownWhen;if(n===void 0)return!0;let i=/^(\w+) is (not )?(.+)$/.exec(n.trim());if(i===null)return!0;let o=H(e,i[1]),s=i[3].split(/\s+or\s+/).map(a=>a.trim()),r=typeof o=="string"&&s.includes(o);return i[2]===void 0?r:!r}function Te(e,t){let n=$(t);if(n?.type!=="enum")return[];let i=L.labels[n.enum??""]??{},o=L.offered[t]??L.enums[n.enum??""]??[],s=H(e,t);return(typeof s=="string"&&!o.includes(s)?[s,...o]:o).map(a=>[a,i[a]??a])}function ni(e){return $(e)?.label??yo[e]??e}var yo={assistAutoSendOnPause:"Send When I Pause",broadcastImmediateListen:"Start Listening Immediately"};function lt(e,t,n){let i=$(t);if(i===void 0)return e;let o;switch(i.type){case"enum":if(typeof n!="string"||!Te(e,t).some(([r])=>r===n))return e;o=n;break;case"bool":if(typeof n!="boolean")return e;o=n;break;case"int":{if(typeof n!="number"||!Number.isFinite(n))return e;let[r,a]=i.clamp??[-1/0,1/0];o=Math.min(a,Math.max(r,Math.round(n)));break}case"entity":{if(n!==void 0&&typeof n!="string")return e;let r=(n??"").trim();if(r==="")return Oe(e,t);o=r;break}case"array":{if(!Array.isArray(n)||!n.every(a=>typeof a=="string"))return e;let r=[...new Set(n.map(a=>a.trim()).filter(a=>a!==""))];if(r.length===0)return Oe(e,t);o=r;break}}return(Object.hasOwn(e,t)?Ie(e[t],o):Ie(H(e,t),o))?e:N(e,t,o)}function ii(e,t,n,i){let o=H(e,t),s=Array.isArray(o)?o:[];return i===s.includes(n)?e:lt(e,t,i?[...s,n]:s.filter(r=>r!==n))}function bo(e,t){switch(e.fallsBackTo){case"defaultAssistAgentId":return t?.agent;case"defaultTTSEngine":return t?.engine;case"defaultSpeakers":return t?.speakers;default:return}}function xo(e,t){let n=$(t);if(n?.fallsBackTo===void 0)return!1;let i=n.fallsBackWhen;if(i===void 0)return!0;let o=t.startsWith("assist")?"assistReplyOutputMode":t.startsWith("speakMessage")?"speakMessageOutputMode":"broadcastTargetMode",s=H(e,o);return typeof s=="string"&&i.includes(s)}function dt(e,t,n,i){let o=$(t);if(o===void 0)return"None";if(!xo(e,t))return o.type==="array"?"None":"Not set";if(n===void 0)return"Default";let s=bo(o,n);return typeof s=="string"&&s.trim()!==""?`Default (${i(s.trim())})`:Array.isArray(s)&&s.length>0?`Default (${s.map(i).join(", ")})`:o.fallsBackTo==="defaultAssistAgentId"?"Default (Home Assistant default)":"Default (Not set)"}function ei(e){return Array.isArray(e)?e.filter(t=>typeof t=="string"):[]}function K(e,t){let n=t.toUpperCase();return e.some(i=>i.toUpperCase()===n)}function Re(e,t,n){let i=ei(t),o=ei(n);return e.filter(s=>!K(i,s)&&(o.length===0||K(o,s)))}function vo(e,t){return{hiddenPhraseIds:e.filter(n=>!K(t,n)),knownPhraseIds:e.slice()}}function oi(e,t,n,i){if(!K(t,n))return e;let o=Re(t,e.hiddenPhraseIds,e.knownPhraseIds);if(K(o,n)===i)return e;let s=i?t.filter(a=>K(o,a)||a.toUpperCase()===n.toUpperCase()):o.filter(a=>a.toUpperCase()!==n.toUpperCase()),r=vo(t,s);return N(N(e,"hiddenPhraseIds",r.hiddenPhraseIds),"knownPhraseIds",r.knownPhraseIds)}function ri(e){if(e!==void 0)return{agent:e.defaultAssistAgentId,engine:e.defaultTTSEngine,speakers:e.defaultSpeakers??[]}}function So(e,t,n,i,o){return fe(e,t,n,s=>{if(!W(y(s)).includes(i))return s;let r=J(s),a=lt(r,i,o);return a===r?s:N(s,"voiceConfig",a)})}function ko(e,t,n,i,o,s){return fe(e,t,n,r=>{if(!W(y(r)).includes(i))return r;let a=J(r),l=ii(a,i,o,s);return l===a?r:N(r,"voiceConfig",l)})}function $o(e,t,n,i,o,s){return fe(e,t,n,r=>y(r)==="ttsMenu"?oi(r,i,o,s):r)}function si(e){return Object.keys(J(e)).some(t=>W(y(e)).includes(t))}function ai(e,t){let n=e.states[t]?.attributes?.friendly_name;return typeof n=="string"&&n.trim()!==""?n:t}function Mo(e,t,n,i){let o=mn(e.hass.states),s=ze(o,n),r=a=>k(a.missing?`${a.entityId} (not found)`:a.name,n.includes(a.entityId),l=>i(a.entityId,l));return c`<div class="me-sub-h">${t}</div>
    <div class="me-voice-list" role="group" aria-label=${t}>
      ${s.length===0?c`<div class="hint">No media players in Home Assistant.</div>`:s.map(r)}
    </div>`}function To(e,t,n,i){let o=$(n),s=ri(e.voice?.defaults),r=o?.domain==="conversation"?un(e.hass.states):pn(e.hass.states,Object.keys(e.hass.services?.tts??{}),void 0),a=ze(r,i===""?[]:[i]);return[["",dt(t,n,s,u=>a.find(d=>d.entityId===u&&!d.missing)?.name??ai(e.hass,u))],...a.map(u=>[u.entityId,u.missing?`${u.entityId} (not found)`:u.name])]}function Ro(e,t,n,i,o){let s=$(o);if(s===void 0||!ti(i,o))return p;let r=ni(o),a=H(i,o),l=(u,d)=>e.edit(m=>So(m,t,n,o,u),d);switch(s.type){case"enum":return P(r,String(a),Te(i,o),u=>l(u),{snapBack:!0,def:String(s.default)});case"bool":return k(r,a===!0,u=>l(u),s.default);case"int":{let u=typeof a=="number"?a:Number(s.default),d=ve.volume,[m,h]=s.clamp??[d.min,d.max];return c`${ee(r,u,f=>l(f,`slot:${n}:${o}`),{min:m,max:h,step:d.step,def:Number(s.default),format:f=>`${Math.round(f)}${d.unit}`})}
        <div class="ts-after">${d.presets.map(f=>c`<button type="button" class="pe-chip ${f.value===u?"on":""}"
          aria-pressed=${f.value===u?"true":"false"} @click=${()=>l(f.value)}>${f.label} ${f.value}%</button>`)}</div>`}case"entity":{let u=typeof a=="string"?a:"";return P(r,u,To(e,i,o,u),d=>l(d===""?void 0:d),{snapBack:!0})}case"array":{let u=Array.isArray(a)?a:[],d=ri(e.voice?.defaults),m=s.whenBlank!==void 0?`None picked: ${s.whenBlank}.`:s.fallsBackTo!==void 0?`None picked: ${dt(i,o,d,h=>ai(e.hass,h))}.`:"None picked.";return c`${Mo(e,r,u,(h,f)=>e.edit(w=>ko(w,t,n,o,h,f)))}
        <div class="hint ${u.length===0&&s.fallsBackTo===void 0&&s.whenBlank===void 0?"warn":""}">${u.length===0?m:`${u.length} picked.`}</div>`}}}function Eo(e,t,n){let i=typeof n.id=="string"?n.id:"",o=J(n),s=W(y(n));return c`${e.voice?.defaults===void 0?c`<div class="hint">${Ln}.</div>`:p}
    ${s.map(r=>Ro(e,t,i,o,r))}`}function Co(e,t,n){let i=typeof n.id=="string"?n.id:"",o=e.voice?.phrases;if(o===void 0)return c`<div class="hint">No voice settings saved for this watch yet. Save them once in Voice to pick the phrases this slot shows.</div>`;if(o.length===0)return c`<div class="hint">No phrases yet. Add them in Voice.</div>`;let s=o.map(d=>d.id),r=Re(s,n.hiddenPhraseIds,n.knownPhraseIds),a=Array.isArray(n.knownPhraseIds)?n.knownPhraseIds.filter(d=>typeof d=="string"):[],l=a.length>0&&s.some(d=>!a.some(m=>m.toUpperCase()===d.toUpperCase())),u=d=>r.some(m=>m.toUpperCase()===d.toUpperCase());return c`<div class="me-sub-h">${ct("ttsMenu")?.slotLabel??"Phrase List"}</div>
    <div class="me-voice-list" role="group" aria-label="Phrases this slot shows">
      ${o.map(d=>k(d.name,u(d.id),m=>e.edit(h=>$o(h,t,i,s,d.id,m))))}
    </div>
    <div class="hint">${r.length===0?"No phrase shows: the list on the watch is empty.":`${r.length} of ${o.length} show on the watch.`}</div>
    ${l?c`<div class="hint">A phrase added after this slot's list was set stays hidden here until it is ticked.</div>`:p}`}function ut(e,t,n){let i=y(n);if(i==="ttsMenu")return Co(e,t,n);if(W(i).length>0)return Eo(e,t,n)}function ci(e,t){let n=y(t);if(n==="ttsMenu"){let r=e.voice?.phrases;return r===void 0?"":`${Re(r.map(l=>l.id),t.hiddenPhraseIds,t.knownPhraseIds).length} of ${r.length} phrases`}let i=J(t),o=W(n)[0];if(o===void 0)return"";let s=H(i,o);return Te(i,o).find(([r])=>r===s)?.[1]??""}var pi=[["anywhere","Anywhere menu"],["entity","Entity quick menu"],["switcher","Page switcher"]];function Bs(e){return e==="entity"?["entity"]:["anywhere","switcher"]}var mi="Each page's icon, color and name are set here: pick a page in the Pages card.",Po="Pick a page in the Pages card to set how it shows here.",Ao={anywhere:"Opens on any screen. Your shortcuts for the whole watch.",entity:"Opens over a tile. Controls for that kind of thing.",switcher:"Jumps to another page. Set how each page shows."},Io={anywhere:"Opens on any screen. Each place around the ring holds one slot.",entity:"Opens over a tile. Each type of entity has its own menu, and an entity can have a menu of its own.",switcher:mi},Oo="Click a slot or its label to edit it. Click anywhere else for the menu's look.",fi=.36,hi=44,gi=22;function Us(e,t){let n=Math.min(e.width,e.height),i=o=>Math.round(o*1e4)/1e4;return{x:i(.5+(t.x-.5)*n/e.width),y:i(.5+(t.y-.5)*n/e.height)}}function Lo(e,t,n=fi){let i=(270-e*360/Math.max(1,t))*Math.PI/180,o=s=>Math.round(s*1e4)/1e4;return{x:o(.5+n*Math.cos(i)),y:o(.5+n*Math.sin(i))}}var wi="wrist-assistant-panel.menus.zoom.v1";function Ks(e=Ue()){try{let t=e?.getItem(wi);if(t==null||t==="")return;let n=Number(t);return hn.includes(n)?n:void 0}catch{return}}function Js(e,t=Ue()){try{t?.setItem(wi,e===void 0?"":String(e))}catch{}}var Ho="#26a69a",No=wt.complication;function ae(e,t,n){return`${e} ${e===1?t:n}`}function q(e,t){let n=e.states[t]?.attributes?.friendly_name;return typeof n=="string"&&n.trim()!==""?n:t}function yi(e,t){return{entityId:t,displayName:t===""?"":q(e,t),domain:me(t)}}function Vo(e,t,n,i){return e.icons.render(t,n,i)??c`<span class="me-glyph-dot" style=${`background:${i}`}></span>`}function G(e){return V(y(e))===void 0?{icon:X.unknownActionIcon,color:X.unknownActionColor}:{icon:typeof e.icon=="string"&&e.icon!==""?e.icon:"circle",color:typeof e.color=="string"?e.color:"#FFFFFF"}}function bi(e){let t=y(e);if(t==="triggerEntity"){let i=Z(e).entityId;return He(me(typeof i=="string"?i:""))}let n=V(t);return n===void 0?void 0:{icon:n.icon,color:n.color}}function S(e,t){return e.toUpperCase()===t.toUpperCase()}function _o(e,t){return e.toUpperCase()===t.toUpperCase()}function Wo(e,t){let n=y(t),i=Z(t),o=V(n);for(let s of o?.payload??[]){let r=i[s.key];if(!(typeof r!="string"||r==="")){if(s.type==="entity")return q(e.hass,r);if(s.target==="page")return e.targets.pages.find(a=>S(a.id,r))?.name??"A page not in the pages";if(s.target==="statusPage")return e.targets.statusPages.find(a=>S(a.id,r))?.name??"A status page";if(s.target==="httpAction")return e.targets.httpActions.find(a=>S(a.id,r))?.name??"An HTTP action";if(s.target==="ttsPhrase"){let a=e.targets.phrases;return a?.find(l=>S(l.id,r))?.name??(a===void 0?"A phrase":"A phrase that is gone")}}}}function ft(e,t){return Wo(e,t)??pe(y(t))}function Y(e){return Q(e)?.label??e}var xi="me:menu",vi="me:er:mode",Si="me:er:domain",mt="me:er:entity",pt="me:er:add";function R(e){let t=e.uiState.get(xi);return t==="entity"||t==="switcher"?t:"anywhere"}function ki(e,t){t!==R(e)&&e.uiState.delete(ce),e.uiState.set(xi,t),e.requestUpdate()}function qs(e,t){for(let n of[...e.uiState.keys()])n.startsWith(Ci)&&e.uiState.delete(n);e.uiState.delete(ce),ki(e,t)}var ce="me:sw:page";function $i(e){return e.switcherRows??e.switcherPages.map(t=>({...t,hidden:!1}))}function le(e){if(R(e)!=="switcher")return;let t=e.uiState.get(ce);if(typeof t=="string")return $i(e).find(n=>S(n.id,t))}function ht(e,t){t===void 0?e.uiState.delete(ce):e.uiState.set(ce,t),e.requestUpdate()}function Mi(e){let t=le(e);return t===void 0?void 0:e.switcherSettings?.(t.id)}function Do(e){return pi.find(([t])=>t===e)?.[1]??e}function Ti(e){return e.uiState.get(vi)==="entity"?"entity":"domain"}function Ri(e){let t=e.uiState.get(Si);return typeof t=="string"&&Q(t)!==void 0?t:"light"}function Ei(e){let t=Be(e.document),n=e.uiState.get(mt);return typeof n=="string"&&t.includes(n)?n:t[0]}function de(e){switch(R(e)){case"anywhere":return D;case"entity":return Ee(e);case"switcher":return}}function Ee(e){if(Ti(e)==="domain")return{list:"domain",domain:Ri(e)};let t=Ei(e);return t===void 0?void 0:{list:"entity",entityId:t}}function Ys(e,t){return t.list==="anywhere"?"Anywhere menu":t.list==="domain"?`${Y(t.domain)} menu`:`${q(e.hass,t.entityId)} menu`}var Ci="me:sel:";function Pi(e){return`${Ci}${Ot(e)}`}function gt(e,t){let n=e.uiState.get(Pi(t));if(typeof n=="string")return C(e.document,t).find(i=>S(x(i),n))}function Ce(e,t,n){e.uiState.set(Pi(t),n),e.requestUpdate()}function Gs(e){if(le(e)!==void 0)return ht(e,void 0),!0;let t=de(e);return t===void 0||gt(e,t)===void 0?!1:(Ce(e,t,void 0),!0)}function Fo(e,t,n){let i;e.edit(o=>{let s=Wt(o,t,{...n===void 0?{}:{position:n},targets:e.targets});return i=s.id,s.document}),i!==void 0&&Ce(e,t,i)}function li(e){let n=(i,o)=>Math.round((o+(i-.5)/fi*8)*100)/100;return c`<span class="thumb me-ring-thumb" aria-hidden="true"><svg viewBox=${`0 0 ${hi} ${gi}`}>
    <circle cx="22" cy="11" r=${8} class="me-thumb-track"></circle>
    ${e.map(i=>M`<circle cx=${n(i.x,22)} cy=${n(i.y,11)} r="2.2" fill=${i.color}></circle>`)}
  </svg></span>`}function jo(e,t){return t===void 0?[]:C(e.document,t).flatMap(n=>{if(n.isVisible===!1)return[];let i=Ht(typeof n.position=="string"?n.position:"");return i===void 0?[]:[{...i,color:G(n).color}]})}function Bo(e,t){if(t==="switcher")return ae(e.switcherPages.length,"page","pages");let n=t==="anywhere"?D:Ee(e);return n===void 0?"none yet":ae(C(e.document,n).length,"slot","slots")}function Uo(e,t){if(t==="switcher"){let n=e.switcherPages;return li(n.map((i,o)=>({...Lo(o,n.length),color:i.color})))}return li(jo(e,t==="anywhere"?D:Ee(e)))}var Ko="Round shortcut menus on your watch. Each opens with its own gesture. Pick one to see how it opens, then click its slots to choose what they do.",Jo="Each kind is its own menu. A device keeps one of each.";function zs(e){let t=R(e);return c`<nav class="me-rail me-menus-card" aria-label="Menus" title=${Ko}>
    <div class="me-rail-list me-menu-list" role="list">
      ${pi.filter(([n])=>e.sections===void 0||e.sections.includes(n)).map(([n,i])=>{let o=n===t,s=()=>{o||ki(e,n)};return c`<div class="me-rail-row me-menu-row ${o?"on":""}" data-menu=${n} role="listitem" tabindex="0"
          aria-current=${o?"true":"false"} aria-label=${i} title=${Ao[n]} style=${`--h:${vn[n]}`}
          @click=${s}
          @keydown=${r=>{r.target!==r.currentTarget||r.key!=="Enter"&&r.key!==" "||(r.preventDefault(),s())}}>
          <span class="me-rail-ic" aria-hidden="true">${T(Sn[n])}</span>
          <span class="me-rail-t"><b>${i}</b><small class="me-menu-count">${Bo(e,n)}</small></span>
          ${Uo(e,n)}
        </div>`})}
    </div>
    <p class="me-rail-note">${Jo}</p>
  </nav>`}function Ai(e,t,n){return c`<span class="thumb me-thumb" style=${`--c:${n}`} aria-hidden="true"><span class="me-thumb-glyph">${Vo(e,t,14,n)}</span></span>`}function di(e,t){return t===void 0||t.list==="anywhere"?"By entity: none has a menu of its own yet":t.list==="domain"?`${Y(t.domain)} menu, by type`:`${q(e.hass,t.entityId)}'s own menu`}function qo(e){return e.hidden?"Not in the switcher":e.text===void 0?"Shown as its icon":e.text===e.name?"Shown by name":`Shown as ${e.text}`}function Yo(e,t,n){let i=n!==void 0&&S(n.id,t.id),o=qo(t),s=()=>ht(e,t.id);return c`<div class="layer me-page-row ${i?"hl":""} ${t.hidden?"dim":""}" data-page=${t.id} style=${`--k:${t.color}`}
    role="listitem" tabindex="0" aria-current=${i?"true":"false"} aria-label=${t.name}
    title=${`${t.name} \xB7 ${o}`}
    @click=${r=>{r.target instanceof Element&&r.target.closest("button")||s()}}
    @keydown=${r=>{r.target!==r.currentTarget||r.key!=="Enter"&&r.key!==" "||(r.preventDefault(),s())}}>
    <span class="grip" aria-hidden="true"></span>
    ${Ai(e,t.icon,t.color)}
    <span class="name"><b><span class="nm-t">${t.name}</span></b><small>${o}</small></span>
    <span class="right"><span class="badges">${t.hidden?c`<span class="badge">hidden</span>`:p}</span></span>
  </div>`}function Go(e){let t=$i(e),n=le(e),i=t.filter(o=>o.hidden).length;return c`<section class="card lc me-slots-card" aria-label="Pages"
    style=${`--c: var(--wa-lc-layers, #4a7fe8); --thumb-w: ${hi}px; --thumb-h: ${gi}px`}>
    <div class="lc-head">
      <span class="swatch">${T("pages")}</span><span class="lc-title">Pages</span>
      <span class="lc-sub">${ae(t.length,"page","pages")}${i===0?"":`, ${i} hidden`}</span>
    </div>
    ${t.length===0?c`<div class="lc-note">No page shows in the switcher.</div>`:c`<div class="layers me-page-list" role="list">${t.map(o=>Yo(e,o,n))}</div>`}
  </section>`}function Xs(e){return R(e)==="switcher"?Go(e):p}function Zs(e){if(R(e)==="switcher")return[ae(e.switcherPages.length,"page","pages")];let t=de(e);if(t===void 0)return[di(e,t)];let n=ae(C(e.document,t).length,"slot","slots");return t.list==="anywhere"?[n]:[di(e,t),n]}function Qs(e){return R(e)==="switcher"?mi:de(e)===void 0?"Add an entity in the menu's settings to give it a menu of its own.":Oo}function zo(e){let t=le(e),n=Mi(e);if(t!==void 0&&n!==void 0)return{context:`page:${t.id}`,specs:[Xo(e,n)]};let i=de(e),o=i===void 0?void 0:gt(e,i);if(o!==void 0&&i!==void 0)return{context:`slot:${x(o)}`,specs:mr(e,i,o)};let s=R(e);return{context:`menu:${s}`,specs:yr(e,s)}}function ea(e){let t=R(e),n=Do(t),i=de(e),o=i===void 0?void 0:gt(e,i),s=le(e),r=Mi(e),{context:a,specs:l}=zo(e),u=l.filter(f=>f!==p&&f.body!==p).map(f=>f.key),d=u.some(f=>St(e.uiState,f)),m,h=p;if(s!==void 0&&r!==void 0)m=c`<div class="crumbs"><button class="root" title="The switcher's own style" @click=${()=>ht(e,void 0)}>${n}</button><span class="sep">›</span><span class="kchip" style=${`--k:${No}`}>Page</span><span class="nm" title=${s.name}>${s.name}</span></div>`;else if(o===void 0||i===void 0)m=c`<div class="crumbs"><span class="kchip" style=${`--k:${Ho}`}>Menu</span><span class="nm" title=${Io[t]}>${n}</span></div>`,h=c`<p class="me-menu-note me-pick-note">${t==="switcher"?Po:wr}</p>`;else{let f=ft(e,o),w=x(o);m=c`<div class="crumbs"><button class="root" title="Edit the menu" @click=${()=>Ce(e,i,void 0)}>${n}</button><span class="sep">›</span><span class="kchip" style=${`--k:${G(o).color}`}>Slot</span><span class="nm me-name" title=${`${f}. A slot is named by what it runs, else by its action.`}>${f}</span></div>`,h=c`<div class="me-acts">
      <button type="button" class="pe-btn pe-danger" ?disabled=${e.busy} title="Remove this slot from the menu"
        @click=${()=>e.edit(g=>Dt(g,i,w))}>${T("delete")}<span>Remove</span></button>
    </div>`}return c`<div class="insp-head me-insp-head">
      ${m}
      ${u.length<2?p:c`<button class="expand icon" title=${d?"Fold every section":"Open every section"} aria-label=${d?"Fold all":"Open all"}
        @click=${()=>{for(let f of u)e.uiState.set(f,!d);e.requestUpdate()}}>${T(d?"foldAll":"unfoldAll")}</button>`}
    </div>
    <div class="insp-body me-insp">${$t(e.uiState,l,a,()=>e.requestUpdate(),"me-ff")}${h}</div>`}function Xo(e,t){let n=t.page;return{key:"mf:page",title:ne,short:"Switcher",icon:"watch",hue:b.page,summary:Pn(n),changed:Cn(n),body:c`<fieldset class="ts-body me-body" ?disabled=${e.busy} aria-label=${ne}>${In(t)}</fieldset>`}}var Zo={triggerMode:"Mode",confirmOnRelease:"Confirm on release",showBanner:"Show banner",bannerSeconds:"Banner seconds",openOnRelease:"Open on release",instanceSwitchBehavior:"Behavior",phraseId:"Phrase"};function Ii(e,t){return t.key==="entityId"?t.target==="httpAction"?"HTTP action":e==="runScene"?"Scene":e==="runScript"?"Script":"Entity":t.key==="pageId"?t.target==="statusPage"?"Status page":"Page":Zo[t.key]??t.key}var Qo={navigation:"Go around",quickAction:"Do something",information:"Show something",remote:"Remote control"};function er(e,t){if(t==="entityControl"){let n=Lt(e)??"all";return n==="all"?"Any entity":Y(n)}return Qo[t]??Rt(t)}function tr(e,t,n){let i=y(n),o=_t(t),s=a=>{let l=V(a),u=l===void 0?{icon:X.unknownActionIcon,color:X.unknownActionColor}:l,d=a===i?void 0:Et(a,e.targets);return{raw:a,label:pe(a),icon:u.icon,color:u.color,...d===void 0?{}:{why:d}}};return[...o.some(a=>a.actions.includes(i))?[]:[{heading:"Now",tiles:[s(i)]}],...o.map(a=>({heading:er(t,a.category),tiles:a.actions.map(s)}))]}function nr(e){return e.needsSetup===!0?`${e.name} (needs setup)`:e.source==="iphone"?`${e.name} (on the iPhone)`:e.name}function ui(){return c`<button type="button" class="link" @click=${xn}>Open HTTP actions</button>`}function ir(e,t,n){let i=t.find(o=>S(o.id,n));return i?.source==="home"&&i.needsSetup===!0?c`<div class="hint warn ts-under">Needs setup. ${ui()}</div>`:e.httpLibrary!==void 0&&t.length===0?c`<div class="hint ts-under">${sn} ${ui()}</div>`:!e.catalogKnown&&e.httpLibrary!=="held"?c`<div class="hint ts-under">No HTTP actions to list yet.</div>`:p}function or(e,t,n,i,o){let s=x(n),r=Z(n)[o.key],a=typeof r=="string"?r:"",l=o.target==="page"?e.targets.pages:o.target==="statusPage"?e.targets.statusPages:o.target==="ttsPhrase"?e.targets.phrases??[]:e.targets.httpActions,u=a===""||l.some(g=>S(g.id,a)),d=g=>e.edit(E=>De(E,t,s,o.key,g===""?void 0:g)),m=o.target==="statusPage"&&e.statusPagesKnown===!0,h=o.target==="httpAction"&&e.httpLibrary==="held"&&!e.catalogKnown,f=o.target==="page"?"A page that is gone":o.target==="ttsPhrase"?e.targets.phrases===void 0?"A phrase not listed here":"A phrase that is gone":m?`Not in this ${Pe(e.device??"watch")}'s status pages`:h?rn:on,w=g=>o.target==="httpAction"?nr(g):g.name;return c`<label class="field"><span>${Ii(i,o)}</span>
    <select .value=${vt(l.find(g=>S(g.id,a))?.id??a)} @change=${g=>d(g.target.value)}>
      ${o.required===!0?p:c`<option value="" ?selected=${a===""}>None</option>`}
      ${u?p:c`<option value=${a} selected>${f}</option>`}
      ${l.map(g=>c`<option value=${g.id} ?selected=${S(g.id,a)}>${w(g)}</option>`)}
    </select></label>
    ${o.target==="ttsPhrase"?e.device==="iphone"?c`<div class="hint ts-under">${Qt()}</div>`:e.voice?.phrases===void 0?c`<div class="hint ts-under">No voice settings from this watch yet. Add phrases in Voice.</div>`:p:o.target==="statusPage"?m||e.catalogKnown?p:c`<div class="hint ts-under">${bt("status pages",e.device??"watch")} Add them in Status pages.</div>`:o.target==="httpAction"?ir(e,e.targets.httpActions,a):p}`}function Oi(e,t,n,i,o){let s=x(n),r=Z(n),a=(d,m)=>e.edit(h=>De(h,t,s,o.key,d),m),l=Ii(i,o),u=Fe(n,o);switch(o.type){case"entity":{let d=typeof r[o.key]=="string"?r[o.key]:"",m=i==="runScene"?"scene":i==="runScript"?"script":Pt();return c`<div class="ts-stack">${Ke({hass:e.hass},l,yi(e.hass,d),h=>a(h.entityId),`me:entity:${s}`,{domain:m,clearable:!1,needed:d===""})}</div>
        ${d===""?c`<div class="hint keep">Pick what it runs. A slot left without one is dropped when you save.</div>`:p}`}case"uuid":return or(e,t,n,i,o);case"enum":{if(o.key==="triggerMode"){let h=me(typeof r.entityId=="string"?r.entityId:""),f=Ct(h),w=typeof u=="string"?u:f[0]??"",g=f.map(E=>[E,Le(E)]);return f.includes(w)||g.unshift([w,Le(w)]),P(l,w,g,E=>a(E),{snapBack:!0})}let d=F(o.enum),m=typeof u=="string"?u:String(o.default??"");return d.length<=4?v(l,m,d,h=>a(h)):P(l,m,d,h=>a(h),{snapBack:!0})}case"bool":return k(l,u===!0,d=>a(d),o.default);case"number":{if(o.key==="bannerSeconds"&&Fe(n,{key:"showBanner",type:"bool",default:!0})===!1)return p;let d=typeof r[o.key]=="number"?r[o.key]:void 0;return nn(l,d,m=>a(m,`slot:${s}:${o.key}`),{...o.min===void 0?{}:{min:o.min},...o.max===void 0?{}:{max:o.max},step:1,optional:!0,placeholder:typeof o.absentMeans=="number"?String(o.absentMeans):"",unit:"s",def:null})}}}function Li(e,t,n){if(!_e(t,n))return p;let i=x(n);return c`<div class="ts-stack">${v("Skip conditions",wn(We(n)),gn,o=>e.edit(s=>Bt(s,t,i,yn(o))))}</div>
    <div class="hint ts-under">Skip runs the automation's actions without checking its conditions first. Default follows the tile, then ${yt("automationTriggerSkipConditions",Pe(e.device??"watch"))}, which skips them unless it is turned off.</div>`}function rr(e){let t=ge(e);return t===void 0?"Every screen":t.length===0?"No entity under the finger":t.map(Y).join(", ")}function sr(e,t){let n=x(t),i=ge(t),o=i===void 0,s=l=>e.edit(u=>Yt(u,n,l)),r=qt(),a=(i??[]).filter(l=>!je(l));return c`<div class="mi-wrap">${v("Show on",o?"every":"some",[["every","Every screen"],["some","Only over some tiles"]],l=>s(l==="every"?void 0:r.slice(0,1)),{def:"every"})}</div>
    ${o?p:c`<div class="me-chips" role="group" aria-label="Entity types">
      ${[...r,...a].map(l=>{let u=i.includes(l),d=!je(l);return c`<button type="button" class="pe-chip ${u?"on":""} ${d?"odd":""}" aria-pressed=${u?"true":"false"}
          title=${d?"Not reported by the watch":p}
          @click=${()=>s(u?i.filter(m=>m!==l):[...i,l])}>${Y(l)}</button>`})}
    </div>
    ${a.length===0?p:c`<div class="hint warn">${a.map(Y).join(", ")}: Not reported by the watch.</div>`}
    <div class="hint">The slot shows only while the finger is over an entity of these types. With none picked, it shows only where no entity is under the finger.</div>`}`}function ar(e,t){return _e(t,e)&&We(e)!==null}function cr(e){return e.isVisible===!1}function lr(e){return ge(e)!==void 0}function dr(e){let t=bi(e);if(t===void 0)return!1;let n=G(e);return n.icon!==t.icon||!_o(n.color,t.color)}function ur(e){let t=he(e);return t.charAt(0)+t.slice(1).toLowerCase()}function pr(e,t,n){let i=x(n),o=C(e.document,t).filter(s=>!S(x(s),i));return Ne().map(s=>{let r=o.find(l=>l.position===s),a={position:s,label:ur(s),here:n.position===s};return r!==void 0&&(a.holder={name:ft(e,r),...G(r)}),a})}function ta(e,t,n){let i=y(n),o=V(i);return{fields:c`${o?.description?c`<div class="mi-desc">${o.description}</div>`:p}
    ${Ve(i)?c`<div class="hint keep">Only for a watch with more than one Home Assistant.</div>`:p}
    ${(o?.payload??[]).map(r=>Oi(e,t,n,i,r))}
    ${Li(e,t,n)}`,voice:ut(e,t,n),known:o!==void 0}}function mr(e,t,n){let i=x(n),o=y(n),s=V(o),r=G(n),a=bi(n),l=typeof n.position=="string"?n.position:"",u=c`<fieldset class="me-body" ?disabled=${e.busy} aria-label="What it does">
    ${s===void 0?c`<div class="hint warn">A newer app wrote this action. A watch with an older app cannot run it until the app is updated. Pick another action to replace it.</div>`:p}
    ${Zn(e.icons,o,tr(e,t,n),w=>e.edit(g=>Jt(g,t,i,w,e.targets)))}
    ${s?.description?c`<div class="mi-desc">${s.description}</div>`:p}
    ${Ve(o)?c`<div class="hint keep">Only for a watch with more than one Home Assistant.</div>`:p}
    ${(s?.payload??[]).map(w=>Oi(e,t,n,o,w))}
    ${Li(e,t,n)}
  </fieldset>`,d=c`<fieldset class="me-body" ?disabled=${e.busy} aria-label="Where">
    ${Qn(e.icons,r,pr(e,t,n),w=>e.edit(g=>Ft(g,t,i,w)))}
    ${k("Shown on the watch",n.isVisible!==!1,w=>e.edit(g=>jt(g,t,i,w)),!0)}
  </fieldset>`,m=c`<fieldset class="me-body" ?disabled=${e.busy} aria-label="Icon and color">
    <div class="ts-stack">${be({icons:e.icons,symbols:e.symbols},typeof n.icon=="string"?n.icon:"",w=>e.edit(g=>Ut(g,t,i,w),`slot:${i}:icon`),`me:icon:${i}`,{plainNames:!0,tint:typeof n.color=="string"?n.color:a?.color})}</div>
    <div class="ts-no-alpha">${j("Color",typeof n.color=="string"?n.color:void 0,w=>{w!==void 0&&e.edit(g=>Kt(g,t,i,w),`slot:${i}:color`)},!1,a?.color)}</div>
  </fieldset>`,h=ut(e,t,n),f=[{key:"mf:what",title:"What it does",short:"Action",icon:"content",hue:b.what,summary:pe(o),changed:ar(n,t),body:u},{key:"mf:where",title:"Where",icon:"place",hue:b.where,summary:`${he(l)}${n.isVisible===!1?", hidden":""}`,changed:cr(n),body:d}];return h!==void 0&&f.push({key:"mf:voice",title:"Voice",icon:"mic",hue:b.voice,summary:ci(e,n),changed:si(n),body:c`<fieldset class="me-body me-voice" ?disabled=${e.busy} aria-label="Voice">${h}</fieldset>`}),f.push({key:"mf:icon",title:"Icon and color",short:"Icon",icon:"look",hue:b.icon,summary:c`${kt(r.color)}<span>${r.icon}</span>`,changed:dr(n),body:m}),t.list==="anywhere"&&f.push({key:"mf:shows",title:"Shows on",icon:"states",hue:b.shows,summary:rr(n),changed:lr(n),body:c`<fieldset class="me-body" ?disabled=${e.busy} aria-label="Shows on">${sr(e,n)}</fieldset>`}),f}function Hi(e,t){return t===void 0?"none yet":`${C(e.document,t).length} of ${Ne().length} filled`}function Ni(e,t){if(t===void 0)return c`<p class="hint keep">Add an entity in Which menu first. Its slots show here.</p>`;let n=C(e.document,t),i=Vt(e.document,t);return c`<div class="me-slot-list" role="list" aria-label="Slots">
    ${n.length===0?c`<p class="hint keep">No slot yet.</p>`:p}
    ${n.map(o=>{let s=x(o),r=G(o),a=ft(e,o),l=typeof o.position=="string"?he(o.position):"";return c`<div role="listitem"><button type="button" class="me-slot-row ${o.isVisible===!1?"off":""}" data-slot=${s}
        title=${`Edit ${a}`} @click=${()=>Ce(e,t,s)}>
        ${Ai(e,r.icon,r.color)}
        <span class="me-slot-t"><b>${a}</b><small>${l}${o.isVisible===!1?", hidden":""}</small></span>
        <span class="me-slot-go" aria-hidden="true">${T("right")}</span>
      </button></div>`})}
    <button type="button" class="pe-btn me-slot-add" ?disabled=${e.busy||i.length===0}
      title=${i.length===0?"Every place around the ring is taken.":"Add a slot at the first free place"}
      @click=${()=>Fo(e,t)}>${T("plus")}<span>Add a slot</span></button>
  </div>`}function fr(e){return[{key:"mf:look",title:"Look",icon:"look",hue:b.look,summary:Un(e.document),changed:se(e.document,"quickAction",Fn),body:c`<fieldset class="me-body me-style" ?disabled=${e.busy} aria-label="Look">${Dn(e,{names:!1})}</fieldset>`},{key:"mf:motion",title:"Motion",icon:"radial",hue:b.motion,summary:Jn(e.document),changed:se(e.document,"quickAction",Wn),body:c`<fieldset class="me-body me-style" ?disabled=${e.busy} aria-label="Motion">${Kn(e)}</fieldset>`},{key:"mf:slots",title:"Slots",icon:"list",hue:b.slots,summary:Hi(e,D),body:Ni(e,D)},{key:"mf:names",title:"Names",icon:"text",hue:b.names,summary:Bn(e.document),changed:se(e.document,"quickAction",jn),body:c`<fieldset class="me-body me-style" ?disabled=${e.busy} aria-label="Names">${at(e)}</fieldset>`}]}function hr(e){return[{key:"mf:sw-look",title:"Look",icon:"look",hue:b.look,summary:Gn(e.document),changed:se(e.document,"pageSwitcher",qn),body:c`<fieldset class="me-body me-style" ?disabled=${e.busy} aria-label="Look">${Yn(e)}</fieldset>`}]}function gr(e){let t=Ti(e),n=l=>{e.uiState.set(vi,l),e.requestUpdate()},i=v("Edit",t,[["domain","By type"],["entity","By entity"]],l=>n(l)),o,s,r=!1;if(t==="domain"){let l=Ri(e),u=Q(l),d=It(l),m=At().map(w=>[w.domain,w.label]),h=zn.flatMap(w=>{let g=Q(w);return g===void 0?[]:[{domain:g.domain,label:g.label,icon:g.icon,color:He(g.domain).color}]}),f=u?.inheritKey?Nt(e.document,l):!1;r=f,s=`By type \xB7 ${u?.label??l}`,o=c`<p class="hint keep">Each kind of thing gets its own menu. Pick one to edit it.</p>
      ${Xn(e.icons,l,h,m,w=>{e.uiState.set(Si,w),e.requestUpdate()})}
      ${d.length>0?c`<div class="hint ts-under keep">The same menu as ${d.map(w=>w.label).join(", ")}.</div>`:p}
      ${u?.inheritKey?$e("Fill gaps with the All menu",f,w=>e.edit(g=>Gt(g,l,w)),!1,"Its slots show in places this menu leaves free. They are dashed on the watch."):p}`}else{let l=Be(e.document),u=Ei(e);s=`By entity \xB7 ${u===void 0?"none yet":q(e.hass,u)}`;let d=m=>{let h=m.entityId.trim();h!==""&&(e.edit(f=>zt(f,h)),e.uiState.set(mt,h),e.uiState.set(pt,(Number(e.uiState.get(pt)??0)||0)+1),e.requestUpdate())};o=c`<div class="me-entities">
      ${l.length===0?c`<p class="hint keep">No entity has a menu of its own. Add one below: it starts as a copy of its type's menu.</p>`:p}
      ${l.map(m=>{let h=m===u;return c`<div class="me-entity ${h?"on":""}">
          <button type="button" class="me-entity-pick" aria-pressed=${h?"true":"false"}
            @click=${()=>{e.uiState.set(mt,m),e.requestUpdate()}}>
            <b>${q(e.hass,m)}</b><code>${m}</code></button>
          <button type="button" class="pe-btn pe-danger" title="Remove this entity's own menu. It follows its type's menu again."
            @click=${()=>e.edit(f=>Xt(f,m))}>Remove</button>
        </div>`})}
      <div class="ts-stack">
        ${Ke({hass:e.hass},"Add an entity",yi(e.hass,""),d,`me:er:add:${String(e.uiState.get(pt)??0)}`,{clearable:!1})}
      </div>
    </div>`}let a=Ee(e);return[{key:"mf:which",title:"Which menu",short:"Which",icon:"tap",hue:b.which,summary:s,changed:r,body:c`<fieldset class="me-body me-pick" ?disabled=${e.busy} aria-label="Which menu">${i}${o}</fieldset>`},{key:"mf:slots",title:"Slots",icon:"list",hue:b.slots,summary:Hi(e,a),body:Ni(e,a)}]}var wr="Click a slot on the watch, or in Slots, to change what it does.";function yr(e,t){return t==="anywhere"?fr(e):t==="switcher"?hr(e):gr(e)}var na=ue`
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
`;export{vn as a,Sn as b,Di as c,kr as d,$r as e,Mr as f,Tr as g,Rr as h,kn as i,Rn as j,Kr as k,zr as l,Xr as m,Zr as n,Ln as o,Zn as p,ss as q,Bs as r,Oo as s,fi as t,Us as u,Ks as v,Js as w,Vo as x,G as y,bi as z,S as A,ft as B,R as C,ki as D,qs as E,le as F,Do as G,de as H,Ys as I,gt as J,Ce as K,Gs as L,Fo as M,Bo as N,zs as O,Xs as P,Zs as Q,Qs as R,ea as S,tr as T,ta as U,na as V};
