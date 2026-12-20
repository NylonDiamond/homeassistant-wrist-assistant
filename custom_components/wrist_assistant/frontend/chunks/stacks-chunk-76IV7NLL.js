import{d as Fn,e as V,f as Ce,g as Kn,h as De,i as Bn}from"./stacks-chunk-4WVWC3QY.js";import{A as ne,B as Me,C as W,D as ie,E as Pn,F as Rn,G as Cn,H as Dn,I as In,J as En,M as On,e as Se,f as bn,h as vn,i as wn,j as yn,k as Q,l as xn,m as $n,n as kn,o as ee,p as U,r as z,s as te,t as D,v as Sn,w as Mn,x as Tn,y as B,z as Ln}from"./stacks-chunk-HXLOYTZO.js";import{pa as rn,qa as on,ra as ke}from"./stacks-chunk-334E3TV4.js";import{a as an,e as dn,f as cn,g as ln,h as un,i as pn,j as hn,k as mn,m as fn,n as gn}from"./stacks-chunk-6JPLFUY5.js";import{a as sn}from"./stacks-chunk-TNHXDG5O.js";import{C as ye,D as Qt,E as xe,F as $e}from"./stacks-chunk-7GJNBNM4.js";import{fb as Zt,gb as Yt,rb as we,sb as Xt}from"./stacks-chunk-2MG7XNM4.js";import{B as Pe,C as Re,D as qn,E as Un,J as zn,K as _n,r as Te,s as Le,t as An,u as Hn,v as Nn}from"./stacks-chunk-TQPDAKH3.js";import{c as tn,i as nn}from"./stacks-chunk-POVUR35W.js";import{A as Gt,B as Jt,a as Kt,b as Bt,p as Wt,r as Vt,u as jt,v as ve}from"./stacks-chunk-SYYCU4VT.js";import{a as zt,b as _t}from"./stacks-chunk-6QNG7EHJ.js";import{e as Ft}from"./stacks-chunk-HDY6TCEX.js";import{f as st,g as rt}from"./stacks-chunk-ORAG5D72.js";import{a as ht,h as mt,j as St,z as Mt}from"./stacks-chunk-I3UIAVRB.js";import{c as Tt,e as Lt}from"./stacks-chunk-FA5IPB6W.js";import{A as O,D as bt,E as K,F as vt,H as wt,I as fe,d as me,ea as ge,fa as yt,g as ft,i as Y,ja as xt,k as X,ka as $t,na as kt,z as gt}from"./stacks-chunk-G46U322V.js";import{X as E,Y as _,aa as F,ba as ut,ja as pt}from"./stacks-chunk-WNM26MCM.js";import{b as Pt,e as Rt,f as be,g as Ct}from"./stacks-chunk-CPKA4TEP.js";import{e as It,f as Et,h as Ot}from"./stacks-chunk-ANEK557I.js";import{Aa as qt,Ba as Ut,b as Dt,ra as At,sa as Ht,ta as Nt}from"./stacks-chunk-DGR5CXXH.js";import{Ca as Wn,Ua as Vn,k as en}from"./stacks-chunk-7VRLPJRY.js";import{D as pe,J as he}from"./stacks-chunk-G47Y7UB7.js";import{a as at}from"./stacks-chunk-XEWDFLBY.js";import{i as J,k as ce,l as dt,m as Z,n as le,o as ct,p as ue,q as lt}from"./stacks-chunk-BWVA56JR.js";import{b as R,c as x}from"./stacks-chunk-UK2AYF3U.js";import{d as Ge,f as Je,g as Ze,h as Ye,i as Xe,j as Qe,k as et}from"./stacks-chunk-NJSQRQLT.js";import{i as ot}from"./stacks-chunk-LIAAFI5G.js";import{Ag as q,Ig as Ve,Kg as je,bg as We,kh as C}from"./stacks-chunk-2VTTBTFQ.js";import{Ea as tt,Ha as nt,dc as it,ec as de,l as Be}from"./stacks-chunk-GFPXFCFC.js";import{b as N,f as d,g as P,i as u,l as Ke}from"./stacks-chunk-LCNNL3CX.js";import{a as g}from"./stacks-chunk-DQGJDYAS.js";var se="Which devices use this menu?",mi="uses another",fi="A device keeps one menu of each kind. Ticking one moves it here. Unticking one sends it back to the standard menu.";function jn(n,r){let e=r.filter(t=>n.some(i=>E(i,t.ownerId)));return e.length===0?n.length===0?"Not on a device":`${n.length} ${n.length===1?"device":"devices"}`:e.length===1?e[0].name:`${e.length} devices`}function Gn(n){return n===0?"On no device yet":`On ${n} ${n===1?"device":"devices"}`}function Ie(n,r,e=5){return d`<span class="md-dots" aria-hidden="true">${n.slice(0,e).map(t=>d`<i style=${`background:${r(t)??"var(--wa-muted)"}`}></i>`)}</span>`}function Jn(n){let r=F(n.library,n.itemId);return tn(n).map(e=>{let t=r===void 0||e.on?void 0:pt(n.library,e.ownerId,r.unit);return{ownerId:e.ownerId,name:e.name,color:e.color,on:e.on,busy:e.busy,next:e.next,title:t===void 0||e.next===void 0?e.title:`${e.title.replace(/\.$/,"")}. It uses ${t.name} now.`,other:t!==void 0&&!E(t.id,n.itemId)}})}function Zn(n){return d`<div class="md-list" role="group" aria-label=${se} @click=${r=>r.stopPropagation()}>
    <span class="md-q">${se}</span>
    ${n.rows.length===0?d`<span class="md-none">No watch or phone has connected yet.</span>`:u}
    ${n.rows.map(r=>{let e=r.next===void 0;return d`<button type="button" class="md-row ${r.on?"on":""} ${e?"off":""}" role="checkbox"
        aria-checked=${r.on?"true":"false"} aria-disabled=${e?"true":"false"} data-owner=${r.ownerId}
        title=${r.title} style=${r.color===void 0?u:`--c:${r.color}`}
        @click=${()=>{r.next!==void 0&&n.onPick(r.ownerId,r.next)}}>
        <span class="md-box" aria-hidden="true">${r.on?d`<svg viewBox="0 0 16 16"><path d="M3.6 8.4l2.9 2.9 5.9-6.5"/></svg>`:u}</span>
        <i class="md-dot" aria-hidden="true"></i>
        <span class="md-name">${r.name}</span>
        ${r.busy?d`<small class="md-side">Saving…</small>`:r.other?d`<small class="md-side">${mi}</small>`:u}
      </button>`})}
    ${n.note===void 0?u:d`<span class="md-note" role="alert">${n.note}</span>`}
    ${n.under??u}
    ${n.foot===!1?u:d`<span class="md-foot">${n.foot??fi}</span>`}
  </div>`}var Yn=N`
  /* The devices as small overlapping dots, each ringed in what is behind it. */
  .md-dots { display: inline-flex; flex: none; }
  .md-dots > i { width: 13px; height: 13px; border-radius: 50%; box-shadow: 0 0 0 2px var(--md-ring, var(--wa-card)); }
  .md-dots > i + i { margin-left: -4px; }
  /* The list: the mock's small popover, its rows one press each. */
  .md-list {
    display: flex; flex-direction: column; gap: 2px; width: 280px; max-width: min(320px, 86vw); padding: 10px;
    border-radius: 14px; background: var(--wa-card); color: var(--wa-ink);
    box-shadow: inset 0 0 0 1px var(--wa-line-strong), var(--wa-shadow-pop); text-align: left; cursor: default;
  }
  .md-q { padding: 2px 4px 6px; font-size: 12.5px; color: var(--wa-muted); }
  .md-none { padding: 4px; font-size: 12.5px; color: var(--wa-muted); }
  .md-row {
    display: flex; align-items: center; gap: 9px; width: 100%; min-height: 32px; margin: 0; padding: 4px 6px;
    border: 0; border-radius: 8px; background: none; color: var(--wa-ink); font: inherit; font-size: 13px; text-align: left; cursor: pointer;
  }
  .md-row:hover:not(.off) { background: var(--wa-hover); }
  .md-row:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .md-row.off { cursor: default; }
  .md-row.off .md-name { opacity: .55; }
  .md-box {
    flex: none; display: grid; place-items: center; width: 16px; height: 16px; border-radius: 5px;
    border: 1.5px solid var(--wa-line-strong); box-sizing: border-box;
  }
  .md-row.on .md-box { border-color: transparent; background: var(--c, var(--wa-accent)); }
  .md-box svg { width: 12px; height: 12px; fill: none; stroke: light-dark(#fff, #0d1014); stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
  .md-dot { flex: none; width: 9px; height: 9px; border-radius: 50%; background: var(--c, var(--wa-muted)); }
  .md-name { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .md-side { flex: none; margin-left: auto; font-size: 11.5px; color: var(--wa-muted); }
  .md-note { padding: 4px; font-size: 12px; line-height: 1.4; color: var(--wa-need); }
  .md-foot { margin-top: 6px; padding: 8px 4px 0; border-top: 1px solid var(--wa-line); font-size: 11.5px; line-height: 1.4; color: var(--wa-muted); }
`;var gi=["spring","popIn","fade","none"],bi=["sectorWedge","auroraWash","radiantBloom","ripplePulse","wakeWave","none"];function j(n,r,e){let t=ge(r).find(i=>i.key===e);return t===void 0?void 0:yt(n,r,t)}function G(n,r,e,t){let i=ge(r).find(a=>a.key===e),s=j(n,r,e),o=typeof s=="number"&&Number.isFinite(s)?s:typeof i?.default=="number"?i.default:t;return Math.min(i?.max??1/0,Math.max(i?.min??-1/0,o))}function re(n,r){return j(n,"quickAction",r)===!0}function vi(n){return typeof n=="string"&&/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(n)?n:"#FFFFFF"}function oe(n){let r=j(n,"quickAction","entranceStyle"),e=j(n,"quickAction","beamStyle");return{glass:re(n,"showIconBubble"),neon:re(n,"showNeonOutline"),labels:re(n,"showContextLabel"),finger:re(n,"showFingerShadow"),entrance:gi.includes(r)?r:"none",dim:G(n,"quickAction","backgroundDim",1),beam:bi.includes(e)?e:"none",beamColor:vi(j(n,"quickAction","beamColor")),beamIntensity:G(n,"quickAction","beamIntensity",.5),glow:G(n,"quickAction","glowIntensity",.5)}}function wi(n){return{glow:G(n,"pageSwitcher","glowIntensity",.5),scale:G(n,"pageSwitcher","selectedScale",1.2)}}var Oe="ms:play",yi=1500;function xi(n){let r=n.uiState.get(Oe);n.uiState.set(Oe,{menu:D(n),count:(r?.count??0)+1,at:Date.now()}),n.requestUpdate()}function $i(n){let r=n.uiState.get(Oe);return r===void 0||r.menu!==D(n)||Date.now()-r.at>yi?"":r.count%2===1?"ms-play-a":"ms-play-b"}function ei(n,r){let e=gt(n,r),t=wt(n,r),i=new Set(fe(n,r));return bt().map(s=>{let o=e.filter(m=>m.position===s),a=o.find(m=>m.isVisible!==!1),l=a===void 0?t.find(m=>m.position===s&&m.isVisible!==!1):void 0,h=a??(l===void 0?o[0]:void 0);return{position:s,own:o,main:h,second:o.find(m=>m!==h),shared:l,free:i.has(s)}})}function ki(n,r){let e=i=>i!==void 0&&i.isVisible!==!1;if(r!==void 0&&e(r)){let i=O(r),s=n.find(o=>o.main!==void 0&&z(O(o.main),i));if(s!==void 0)return{position:s.position,slot:r}}let t=n.flatMap(i=>{let s=e(i.main)?i.main:i.shared;return s===void 0?[]:[{position:i.position,slot:s}]});return t.find(i=>i.position==="topCenter")??t[0]}var p=n=>Math.round(n*100)/100;function He(n,r){let e=xn(n,r);return{...e,px:e.x*n.width,py:e.y*n.height}}function Ee(n,r,e,t){return ti(n,r,He(n.screen,e),t)}function ti(n,r,e,t){let{width:i,height:s}=n.screen,o=n.scale,a=[`left:${e.x*100}%`,`top:${e.y*100}%`];if(t!==void 0&&a.push(`--c:${t}`),a.push(`--fx:${p((i/2-e.px)*o)}px`,`--fy:${p((s/2-e.py)*o)}px`),r.finger){let l=e.px-i/2,h=e.py-s/2,m=Math.hypot(l,h);m>1&&a.push(`--sx:${p(l/m*5*o)}px`,`--sy:${p(h/m*5*o)}px`)}return a.join(";")}function Ae(n,r){return Math.round(r*n.scale)}function Si(n,r,e,t,i){let s=He(n.screen,e),o=(r.glass?28:25)*(s.y>.5?-1:1),a=(s.py+o)/n.screen.height;return d`<span class="ms-name" aria-hidden="true" style=${`left:${s.x*100}%;top:${p(a*1e4)/100}%;--c:${t}`}>${i}</span>`}function Mi(n){let{width:r,height:e}=n,t=r*.08,i=r*.045,s=e*.18,o=(r-t*2-i)/2,a=(e-s-t-i*2)/3,l=[0,1,2,3,4,5].map(h=>{let m=t+h%2*(o+i),$=s+Math.floor(h/2)*(a+i);return P`<rect class=${`ms-tile t${h%4}`} x=${p(m)} y=${p($)} width=${p(o)} height=${p(a)} rx=${p(r*.06)}></rect>`});return d`<svg class="ms-page" viewBox=${`0 0 ${r} ${e}`} preserveAspectRatio="none" aria-hidden="true">
    <rect class="ms-tile ms-title" x=${p(t)} y=${p(e*.075)} width=${p(r*.4)} height=${p(e*.045)} rx=${p(e*.0225)}></rect>
    ${l}
  </svg>`}function A(n,r,e){return P`<filter id=${n} filterUnits="userSpaceOnUse" x="0" y="0" width=${e.width} height=${e.height}>
    <feGaussianBlur stdDeviation=${r}></feGaussianBlur></filter>`}function Xn(n,r,e,t){return P`<radialGradient id=${n}>
    <stop offset="0" stop-color=${r} stop-opacity=${p(e)}></stop>
    <stop offset="0.5" stop-color=${r} stop-opacity=${p(t)}></stop>
    <stop offset="1" stop-color=${r} stop-opacity="0"></stop></radialGradient>`}function Ti(n,r,e){if(n.beam==="none")return u;let t=n.beamColor,i=n.beamIntensity,s=r.width/2,o=r.height/2,a=e.x-s,l=e.y-o,h=Math.hypot(a,l),m=Math.atan2(l,a),$=(c,v)=>`${p(s+Math.cos(m+c)*v)},${p(o+Math.sin(m+c)*v)}`,k=p(e.x),b=p(e.y),w;switch(n.beam){case"sectorWedge":{let c=Math.PI/4;w=P`${A("ms-b8",8,r)}${A("ms-b3",3,r)}
        <polygon points=${`${s},${o} ${$(-c/2,h*1.2)} ${$(c/2,h*1.2)}`} fill=${t} fill-opacity=${p(.2*i)} filter="url(#ms-b8)"></polygon>
        <polygon points=${`${s},${o} ${$(-c*.3,h)} ${$(c*.3,h)}`} fill=${t} fill-opacity=${p(.5*i)} filter="url(#ms-b3)"></polygon>`;break}case"auroraWash":w=P`${A("ms-b7",7,r)}${A("ms-b10",10,r)}${Xn("ms-wash",t,.35*i,.18*i)}
        <circle cx=${p((s+e.x)/2)} cy=${p((o+e.y)/2)} r="140" fill="url(#ms-wash)" filter="url(#ms-b7)"></circle>
        <circle cx=${k} cy=${b} r="40" fill=${t} fill-opacity=${p(.25*i)} filter="url(#ms-b10)"></circle>`;break;case"radiantBloom":w=P`${A("ms-b4",4,r)}${A("ms-b5",5,r)}${Xn("ms-bloom",t,.4*i,.15*i)}
        <circle cx=${k} cy=${b} r="80" fill="url(#ms-bloom)" filter="url(#ms-b4)"></circle>
        <circle cx=${k} cy=${b} r="25" fill=${t} fill-opacity=${p(.3*i)} filter="url(#ms-b5)"></circle>`;break;case"ripplePulse":w=P`${A("ms-b6",6,r)}
        <circle cx=${k} cy=${b} r="30" fill=${t} fill-opacity=${p(.15*i)} filter="url(#ms-b6)"></circle>
        ${[.15,.55].map(c=>P`<circle cx=${k} cy=${b} r=${p((30+c*100)/2)} fill="none" stroke=${t}
          stroke-opacity=${p((1-c)*.45*i)} stroke-width=${p(2-c*1.2)}></circle>`)}`;break;case"wakeWave":w=P`${A("ms-b4",4,r)}
        <linearGradient id="ms-wake" gradientUnits="userSpaceOnUse" x1=${s} y1=${o} x2=${k} y2=${b}>
          <stop offset="0" stop-color=${t} stop-opacity="0"></stop><stop offset="1" stop-color=${t} stop-opacity=${p(.5*i)}></stop></linearGradient>
        <line x1=${s} y1=${o} x2=${k} y2=${b} stroke="url(#ms-wake)" stroke-width="1.5" stroke-linecap="round"></line>
        ${[.35,.6,.85].map(c=>{let v=1-c;return P`<circle cx=${p(s+a*c)} cy=${p(o+l*c)} r=${p((20+v*50)/2)} fill="none" stroke=${t}
            stroke-opacity=${p((1-v)*.5*i)} stroke-width=${p(Math.max(1.5-v*1.2,.3))}></circle>`})}
        <circle cx=${k} cy=${b} r="18" fill=${t} fill-opacity=${p(.25*i)} filter="url(#ms-b4)"></circle>`;break}return P`<g class="ms-beam">${w}</g>`}function Li(n,r){let e=[`ms-enter-${r.entrance}`,r.entrance==="none"?"":$i(n),r.glass?"ms-glass":"",r.neon?"ms-neon":"",r.finger?"ms-finger":""].filter(i=>i!=="").join(" "),t=[`--ms-veil:${p(r.dim*.85)}`,`--ms-blur:${p(2+r.dim*4)}px`,`--ms-g-r:${p(15*r.glow)}px`,`--ms-g-a:${Math.round(60*r.glow)}%`].join(";");return{classes:e,style:t}}function Ne(n,r,e,t,i={}){let{width:s,height:o}=n.screen,a=n.scale,l=Math.min(s,o),h=Li(n,e),m=[`width:${Math.round(s*a)}px;height:${Math.round(o*a)}px;--me-s:${a}`,h.style,i.style??""].filter(k=>k!=="").join(";"),$=d`<div class=${`me-screen ms-screen ${h.classes} ${i.classes??""}`.trim()} role="group" aria-label=${r} style=${m}>
    <div class="ms-backdrop" aria-hidden="true">${Mi(n.screen)}</div>
    <div class="ms-veil" aria-hidden="true"></div>
    <svg class="me-screen-bg" viewBox=${`0 0 ${s} ${o}`} aria-hidden="true">
      ${i.beamTo===void 0?u:Ti(e,n.screen,i.beamTo)}
      <circle cx=${s/2} cy=${o/2} r=${l*Q} class="me-track"></circle>
      ${e.finger?P`<radialGradient id="ms-finger-g"><stop offset="0" class="ms-finger-in"></stop><stop offset="1" class="ms-finger-out"></stop></radialGradient>
        <circle cx=${s/2} cy=${o/2} r=${p(l*.13)} fill="url(#ms-finger-g)" class="ms-finger-spot"></circle>`:u}
      <circle cx=${s/2} cy=${o/2} r=${l*.05} class="me-center"></circle>
    </svg>
    ${t}
  </div>`;return Gt(n.phone,{width:s,height:o},a,$,r,n.icons)}function Pi(n,r,e,t){let i=oe(n.document),s=ei(n.document,r),o=ki(s,e),a=o===void 0?void 0:O(o.slot),l=e===void 0?void 0:O(e),h=(c,v=Q)=>vt(c,v),m=c=>a!==void 0&&z(O(c),a),$=(c,v,L,y,M)=>{let T=U(c),I=O(c),S=l!==void 0&&z(I,l),H=c.isVisible===!1,Fe=`${K(v)}: ${Y(X(c))}${H?", hidden":""}`,pi=["me-dot",y,S?"on":"",H?"off":"",m(c)&&y===""?"ms-active":""].filter(hi=>hi!=="").join(" ");return d`<button type="button" class=${pi} style=${Ee(n,i,L,T.color)}
      title=${Fe} aria-label=${Fe} aria-pressed=${S?"true":"false"} @click=${()=>Me(n,r,I)}>
      ${ee(n,T.icon,Ae(n,y===""?15:11),T.color)}${M>1?d`<span class="me-count" aria-hidden="true">${M}</span>`:u}</button>`},k=s.map(c=>{let v=h(c.position);if(v===void 0)return u;let L=u,y;if(c.main!==void 0)L=$(c.main,c.position,v,"",c.own.length),c.main.isVisible!==!1&&(y=c.main);else if(c.shared!==void 0){let S=U(c.shared),H=`${K(c.position)}: ${Y(X(c.shared))}, from All`;L=d`<span class=${`me-dot inh${m(c.shared)?" ms-active":""}`} style=${Ee(n,i,v,S.color)} title=${H}>
        ${ee(n,S.icon,Ae(n,13),S.color)}</span>`,y=c.shared}else if(c.free){let S=K(c.position);L=d`<button type="button" class="me-dot free" style=${Ee(n,i,v)} ?disabled=${n.busy}
        title=${`Add a slot at ${S}`} aria-label=${`Add a slot at ${S}`}
        @click=${()=>ie(n,r,c.position)}>${C("plus")}</button>`}let M=c.second===void 0?void 0:h(c.position,.2),T=c.second===void 0||M===void 0?u:$(c.second,c.position,M,"two",0),I=i.labels&&y!==void 0?Si(n,i,v,U(y).color,te(n,y)):u;return d`${L}${T}${I}`}),b=o===void 0?void 0:h(o.position),w=He(n.screen,b??{x:.5,y:.5-Q});return Ne(n,`${t} on the watch`,i,k,{beamTo:{x:w.px,y:w.py}})}function ni(n){let r=e=>Math.min(1.18,Math.max(.82,e));return{w:r(n.width/198),h:r(n.height/242)}}function Qn(n,r,e){let{width:t,height:i}=n,s=ni(n),o=34*s.w,a=t-34*s.w,l=52*s.h,h=i-30*s.h,m=(l+h)/2,$=t/2,k=18*s.w,b=8*s.h,w=[{x:$,y:l-14*s.h},{x:o+k,y:l+b},{x:o,y:m},{x:o+k,y:h-b},{x:$,y:h+8*s.h},{x:a-k,y:h-b},{x:a,y:m},{x:a-k,y:l+b}];if(e<=1)return w[0];let c=[0];for(let y=1;y<=w.length;y++){let M=w[y-1],T=w[y%w.length];c.push(c[y-1]+Math.hypot(T.x-M.x,T.y-M.y))}let v=c[w.length],L=r*v/e%v;for(let y=0;y<w.length;y++){let M=c[y],T=c[y+1];if(L>=M&&L<=T){let I=T>M?(L-M)/(T-M):0,S=w[y],H=w[(y+1)%w.length];return{x:S.x+(H.x-S.x)*I,y:S.y+(H.y-S.y)*I}}}return w[0]}function Ri(n){return[...n].slice(0,4).join("").trim()}function Ci(n){let r=oe(n.document),e=wi(n.document),t=n.switcherPages,i=Mn(n),s=Math.max(0,i===void 0?0:t.findIndex(b=>z(b.id,i.id))),{width:o,height:a}=n.screen,l=b=>({x:b.x/o,y:b.y/a,px:b.x,py:b.y}),h=t.length===0?d`<p class="me-screen-note">No pages in the switcher yet.</p>`:t.map((b,w)=>{let c=l(Qn(n.screen,w,t.length)),v=w===s,L=w===0&&!v,y=Math.round((v?.7:L?.4:.15)*e.glow*100),M=[ti(n,r,c,b.color),`--ms-ga:${y}%`,`--ms-gr:${v?45:30}`,`--ms-k:${v?e.scale:1}`].join(";"),T=["ms-sw",v?"ms-active":"",L?"ms-current":""].filter(S=>S!=="").join(" "),I=b.text===void 0?ee(n,b.icon,Ae(n,r.glass?18:v?16:14),v&&!r.glass?"white":b.color):d`<span class="ms-sw-text">${Ri(b.text)}</span>`;return d`<span class=${T} style=${M} title=${b.name} aria-hidden="true">
        <i class="ms-sw-glow"></i><i class="ms-sw-disc"></i>${I}</span>`}),m=t[s],$=m===void 0?u:d`<span class="ms-sw-name" style=${`top:${p(8*ni(n.screen).h/a*1e4)/100}%`}>${m.name}</span>`,k=t.length===0?void 0:Qn(n.screen,s,t.length);return Ne(n,"Page switcher on the watch",r,d`${h}${$}`,{beamTo:k,classes:"ms-switcher"})}function Di(n){if(D(n)==="switcher")return Ci(n);let r=B(n);return r===void 0?Ne(n,"Entity quick menu on the watch",oe(n.document),d`<p class="me-screen-note">Add an entity to edit its menu.</p>`):Pi(n,r,ne(n,r),Ln(n,r))}var Ii={topLeft:"left",leftCenter:"left",bottomLeft:"left",topRight:"right",rightCenter:"right",bottomRight:"right",topCenter:"top",bottomCenter:"bottom"};function Ei(n,r,e,t){let i=O(e),s=t!==void 0&&z(i,O(t)),o=e.isVisible===!1,a=te(n,e),l=`${Y(X(e))}${o?", hidden":""}`;return d`<button type="button" class=${`ms-label${s?" on":""}${o?" off":""}`} data-slot=${i}
    style=${`--k:${U(e).color}`} aria-pressed=${s?"true":"false"}
    @click=${()=>Me(n,r,i)}>
    <span class="ms-k" aria-hidden="true"></span><span class="ms-t"><b>${a}</b><small>${l}</small></span></button>`}function Oi(n,r,e,t){let i=K(e.position),s=e.own.map(o=>Ei(n,r,o,t));return e.shared!==void 0&&s.push(d`<span class="ms-label ms-inh" style=${`--k:${U(e.shared).color}`}>
      <span class="ms-k" aria-hidden="true"></span><span class="ms-t"><b>${te(n,e.shared)}</b><small>From the All menu</small></span></span>`),s.length===0&&e.free&&s.push(d`<button type="button" class="ms-label ms-add" ?disabled=${n.busy} aria-label=${`Add a slot at ${i}`}
      @click=${()=>ie(n,r,e.position)}>${C("plus")}<span class="ms-t"><b>Add a slot</b></span></button>`),d`<div class=${`ms-place ms-at-${e.position} ms-${Ii[e.position]??"top"}`} data-place=${e.position}
    role="group" aria-label=${i}>${s}</div>`}function ii(n){let r=Di(n),e=D(n)==="switcher"?void 0:B(n);if(e===void 0)return d`<div class="me-stage-body">${r}</div>`;let t=ne(n,e);return d`<div class="me-stage-body ms-body"><div class="ms-around">
    <div class="ms-watch">${r}</div>
    ${ei(n.document,e).map(i=>Oi(n,e,i,t))}
  </div></div>`}var Ai=d`<svg class="ui-icon ms-play-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"></path></svg>`;function si(n){let r=D(n),e=oe(n.document),t=u;if(r!=="switcher"){let s=B(n),o=s===void 0?[]:fe(n.document,s),a=s===void 0?"Add an entity first, in the menu's settings.":o.length===0?"Every place around the ring is taken.":"Add a slot at the first free place";t=d`<button class="tb ms-add-slot" aria-label="Add slot" ?disabled=${n.busy||s===void 0||o.length===0}
      title=${a} @click=${()=>{s!==void 0&&ie(n,s)}}>${C("plus")}<span class="word keep">Add</span></button>`}let i=e.entrance==="none"?u:d`<button class="tb ms-play" title="Play the menu's opening as the watch shows it" @click=${()=>xi(n)}>${Ai}<span class="word">Play opening</span></button>`;return t===u&&i===u?d``:d`${t}${i}<span class="tb-sep" aria-hidden="true"></span>`}function ri(n){if(D(n)!=="entity")return u;let r=B(n);return r===void 0||ne(n,r)===void 0?u:d`<span class="ms-foot"><button type="button" class="ms-change" title="Pick the type or the entity in the menu's settings"
    @click=${()=>W(n)}>Change the type or entity</button></span>`}var Hi={anywhere:{gesture:"hold",get open(){return Be("Touch and hold a tile, slide to the middle and turn the Digital Crown. Or hold an empty spot. Then slide to a slot and lift your finger.","Touch and hold a tile, slide to the middle and turn the crown. Or hold an empty spot. Then slide to a slot and lift your finger.")},use:"Shortcuts you want everywhere, like Assist, a status page or another page."},entity:{gesture:"tile",open:"Touch and hold a tile, slide to the middle, then to a slot, and lift your finger.",use:"Quick controls for that kind of tile, like brightness for a light. Each type has its own menu."},switcher:{gesture:"hold",open:"Open the Anywhere menu and slide to its Pages slot. Then slide to a page and lift your finger.",use:"Jumping straight to any page. It needs a Pages slot in the Anywhere menu. Pick a page in the Pages card to set how it shows here."}};function oi(n,r={}){let e=Hi[D(n)];return d`<p class="ms-how" title=${`Good for: ${e.use}`}>
    <span class="ms-how-open">${e.open}</span>
    ${r.use===!0?d`<span class="ms-how-use">Good for: ${e.use}</span>`:u}
  </p>`}var ai=N`
  /* How the shown menu opens: one quiet line under the watch. */
  .ms-how {
    display: flex; flex-direction: column; align-items: center; gap: 3px; max-width: 460px; margin: 0 auto;
    font-size: 12.5px; line-height: 1.45; color: var(--wa-muted); text-align: center;
  }
  .ms-how-use { font-size: 11.5px; color: var(--wa-hint, var(--wa-muted)); }
  /* The watch screen's layers: the stand-in page, its veil, then the
     guide ring, the beam and the dots. Watch drawing, not panel chrome. */
  .ms-screen { isolation: isolate; }
  .ms-backdrop, .ms-veil { position: absolute; inset: 0; border-radius: inherit; overflow: hidden; pointer-events: none; }
  .ms-backdrop { filter: blur(calc(var(--ms-blur, 4px) * var(--me-s, 1))); }
  .ms-page { display: block; width: 100%; height: 100%; }
  .ms-tile { fill: color-mix(in srgb, var(--wa-hue-grey) 45%, black); }
  .ms-tile.t0 { fill: color-mix(in srgb, var(--wa-hue-blue) 45%, black); }
  .ms-tile.t1 { fill: color-mix(in srgb, var(--wa-hue-green) 40%, black); }
  .ms-tile.t2 { fill: color-mix(in srgb, var(--wa-hue-orange) 40%, black); }
  .ms-tile.ms-title { fill: color-mix(in srgb, white 30%, black); }
  .ms-veil { background: black; opacity: var(--ms-veil, .85); }
  .ms-finger-in { stop-color: black; stop-opacity: .55; }
  .ms-finger-out { stop-color: black; stop-opacity: 0; }

  /* Every dot of the watch: its picked ring, neon, glow and glass shadow
     are one list of shadows, each part off unless its effect is on. */
  .ms-screen .me-dot, .ms-screen .me-page {
    transform: translate(-50%, -50%) scale(var(--ms-k, 1));
    box-shadow: var(--ms-ring, 0 0 transparent), var(--ms-neon, 0 0 transparent), var(--ms-glow, 0 0 transparent), var(--ms-cast, 0 0 transparent);
  }
  .ms-screen .me-dot.on, .ms-screen .me-page.on { --ms-ring: 0 0 0 2px black, 0 0 0 4px var(--me-mark); }
  .ms-screen .me-dot:focus-visible { --ms-ring: 0 0 0 2px black, 0 0 0 4px var(--me-mark), var(--wa-ring); }
  /* Each icon's soft glow in its color, cast away from the finger with
     Finger Shadow on. */
  .ms-screen .me-dot:not(.free) > :not(.me-count) {
    filter: drop-shadow(var(--sx, 0px) var(--sy, 0px) calc(3px * var(--me-s, 1)) color-mix(in srgb, var(--c, white) 60%, transparent));
  }
  /* Glass Background: a frosted bubble behind each icon. */
  .ms-glass .me-dot:not(.free), .ms-glass .me-page {
    background: color-mix(in srgb, white 16%, transparent);
    -webkit-backdrop-filter: blur(calc(6px * var(--me-s, 1))); backdrop-filter: blur(calc(6px * var(--me-s, 1)));
    border-color: color-mix(in srgb, var(--c, white) 45%, transparent);
    --ms-cast: var(--sx, 0px) var(--sy, 0px) calc(10px * var(--me-s, 1)) color-mix(in srgb, var(--c, white) 50%, transparent);
  }
  /* Neon Outline: a blurred ring in the slot's color. */
  .ms-neon .me-dot:not(.free), .ms-neon .me-page {
    border-color: var(--c, white);
    --ms-neon: 0 0 calc(4px * var(--me-s, 1)) calc(1px * var(--me-s, 1)) color-mix(in srgb, var(--c, white) 70%, transparent);
  }
  /* Glow: the halo of the slot the finger points at. */
  .ms-screen:not(.ms-switcher) .me-dot.ms-active {
    --ms-glow: 0 0 calc(var(--ms-g-r, 0px) * var(--me-s, 1)) calc(var(--ms-g-r, 0px) * .3 * var(--me-s, 1)) color-mix(in srgb, var(--c, white) var(--ms-g-a, 0%), transparent);
  }
  /* The page switcher, in the watch's points times --me-s: no guide ring,
     no centre dot, no finger spot. Each page is a bubble (RadialMenuTextIcon):
     an 80 point glow by Glow, a 36 point faint disc, and four letters. */
  .ms-switcher .me-track, .ms-switcher .me-center, .ms-switcher .ms-finger-spot { display: none; }
  .ms-sw {
    position: absolute; transform: translate(-50%, -50%) scale(var(--ms-k, 1));
    width: calc(80px * var(--me-s, 1)); height: calc(80px * var(--me-s, 1));
    display: grid; place-items: center; pointer-events: none;
  }
  .ms-sw > * { grid-area: 1 / 1; }
  /* The glass disc's blur and the neon ring's blur paint in a layer of their
     own, over anything plain: the letters (or icon) are lifted above both. */
  .ms-sw > :not(.ms-sw-glow, .ms-sw-disc) { position: relative; z-index: 1; }
  .ms-sw.ms-active { z-index: 1; }
  .ms-sw-glow {
    width: 100%; height: 100%; border-radius: 50%;
    background: radial-gradient(circle closest-side, color-mix(in srgb, var(--c, white) var(--ms-ga, 0%), transparent) calc(8 / 40 * 100%), transparent calc(var(--ms-gr, 30) / 40 * 100%));
  }
  .ms-sw-disc {
    width: calc(36px * var(--me-s, 1)); height: calc(36px * var(--me-s, 1)); border-radius: 50%; box-sizing: border-box;
    background: color-mix(in srgb, white 10%, transparent);
    box-shadow: var(--sx, 0px) var(--sy, 0px) calc(6px * var(--me-s, 1)) color-mix(in srgb, var(--c, white) 30%, transparent);
  }
  .ms-sw.ms-current .ms-sw-disc {
    background: color-mix(in srgb, white 20%, transparent);
    outline: calc(2px * var(--me-s, 1)) solid color-mix(in srgb, var(--c, white) 60%, transparent); outline-offset: calc(1px * var(--me-s, 1));
  }
  .ms-sw.ms-active .ms-sw-disc { background: color-mix(in srgb, var(--c, white) 30%, transparent); }
  .ms-sw-text {
    font-family: ui-rounded, "SF Pro Rounded", system-ui, sans-serif; font-weight: 700; white-space: nowrap;
    font-size: calc(12px * var(--me-s, 1)); line-height: 1; color: var(--c, white);
    text-shadow: var(--sx, 0px) var(--sy, 0px) calc(6px * var(--me-s, 1)) color-mix(in srgb, var(--c, white) 60%, transparent);
  }
  .ms-sw.ms-active .ms-sw-text { font-size: calc(14px * var(--me-s, 1)); color: white; }
  /* Glass: a 44 point frosted bubble, the letters at 16 points in the color. */
  .ms-glass .ms-sw-disc {
    width: calc(44px * var(--me-s, 1)); height: calc(44px * var(--me-s, 1));
    background: color-mix(in srgb, white 14%, transparent); outline: none;
    border: calc(.5px * var(--me-s, 1)) solid color-mix(in srgb, var(--c, white) 20%, transparent);
    -webkit-backdrop-filter: blur(calc(8px * var(--me-s, 1))); backdrop-filter: blur(calc(8px * var(--me-s, 1)));
    box-shadow: var(--sx, 0px) var(--sy, 0px) calc(10px * var(--me-s, 1)) color-mix(in srgb, var(--c, white) 50%, transparent);
  }
  .ms-glass .ms-sw.ms-active .ms-sw-disc { border-color: color-mix(in srgb, var(--c, white) 50%, transparent); }
  .ms-glass .ms-sw-text, .ms-glass .ms-sw.ms-active .ms-sw-text { font-size: calc(16px * var(--me-s, 1)); color: var(--c, white); }
  /* Neon: a blurred ring in the page's color. */
  .ms-neon .ms-sw::after {
    content: ""; grid-area: 1 / 1; border-radius: 50%; filter: blur(calc(3px * var(--me-s, 1)));
    width: calc(42px * var(--me-s, 1)); height: calc(42px * var(--me-s, 1));
    border: calc(1.5px * var(--me-s, 1)) solid color-mix(in srgb, var(--c, white) 70%, transparent);
  }
  .ms-glass.ms-neon .ms-sw::after { width: calc(46px * var(--me-s, 1)); height: calc(46px * var(--me-s, 1)); }
  /* The name of the page the finger points at, at the top of the screen. */
  .ms-sw-name {
    position: absolute; left: 50%; transform: translate(-50%, -50%); white-space: nowrap; pointer-events: none;
    font-family: ui-rounded, "SF Pro Rounded", system-ui, sans-serif; font-weight: 600;
    font-size: calc(13px * var(--me-s, 1)); color: white; text-shadow: 0 0 calc(4px * var(--me-s, 1)) black;
  }
  /* Icon Labels: the name under each icon. */
  .ms-name {
    position: absolute; transform: translate(-50%, -50%); pointer-events: none; white-space: nowrap;
    font-size: calc(9px * var(--me-s, 1)); font-weight: 500; line-height: 1.2;
    color: color-mix(in srgb, var(--c, white) 90%, transparent);
  }

  /* Play opening: two keyframe names that draw the same, so each click
     starts the animation again. */
  @keyframes ms-fly-a { from { opacity: 0; transform: translate(calc(-50% + var(--fx, 0px)), calc(-50% + var(--fy, 0px))) scale(.3); } }
  @keyframes ms-fly-b { from { opacity: 0; transform: translate(calc(-50% + var(--fx, 0px)), calc(-50% + var(--fy, 0px))) scale(.3); } }
  @keyframes ms-pop-a { from { transform: translate(-50%, -50%) scale(.1); } }
  @keyframes ms-pop-b { from { transform: translate(-50%, -50%) scale(.1); } }
  @keyframes ms-fade-a { from { opacity: 0; } }
  @keyframes ms-fade-b { from { opacity: 0; } }
  .ms-play-a.ms-enter-spring :is(.me-dot:not(.free), .me-page, .ms-sw) { animation: ms-fly-a .5s cubic-bezier(.34, 1.56, .64, 1) backwards; }
  .ms-play-b.ms-enter-spring :is(.me-dot:not(.free), .me-page, .ms-sw) { animation: ms-fly-b .5s cubic-bezier(.34, 1.56, .64, 1) backwards; }
  .ms-play-a.ms-enter-popIn :is(.me-dot:not(.free), .me-page, .ms-sw) { animation: ms-pop-a .35s cubic-bezier(.3, 1.9, .55, 1) backwards; }
  .ms-play-b.ms-enter-popIn :is(.me-dot:not(.free), .me-page, .ms-sw) { animation: ms-pop-b .35s cubic-bezier(.3, 1.9, .55, 1) backwards; }
  .ms-play-a.ms-enter-fade :is(.me-dot:not(.free), .me-page, .ms-sw) { animation: ms-fade-a .3s ease-in backwards; }
  .ms-play-b.ms-enter-fade :is(.me-dot:not(.free), .me-page, .ms-sw) { animation: ms-fade-b .3s ease-in backwards; }
  .ms-play-a :is(.ms-veil, .ms-name, .ms-beam) { animation: ms-fade-a .35s ease-out backwards; }
  .ms-play-b :is(.ms-veil, .ms-name, .ms-beam) { animation: ms-fade-b .35s ease-out backwards; }
  @media (prefers-reduced-motion: reduce) {
    .ms-screen, .ms-screen * { animation: none !important; }
  }

  /* The labels around the watch: the left places left of it, right
     aligned; the right places right of it; the top and bottom over and
     under it. */
  .me-stage-body.ms-body { justify-content: safe center; }
  .ms-around {
    display: grid; flex: none; align-items: center;
    grid-template-columns: minmax(120px, 190px) auto minmax(120px, 190px);
    grid-template-rows: auto 1fr auto 1fr auto;
    column-gap: 14px; row-gap: 8px;
  }
  .ms-watch { grid-area: 2 / 2 / 5 / 3; display: flex; justify-content: center; }
  .ms-place { position: relative; z-index: 1; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .ms-at-topCenter { grid-area: 1 / 2; }
  .ms-at-bottomCenter { grid-area: 5 / 2; }
  .ms-at-topLeft { grid-area: 2 / 1; }
  .ms-at-leftCenter { grid-area: 3 / 1; }
  .ms-at-bottomLeft { grid-area: 4 / 1; }
  .ms-at-topRight { grid-area: 2 / 3; }
  .ms-at-rightCenter { grid-area: 3 / 3; }
  .ms-at-bottomRight { grid-area: 4 / 3; }
  .ms-top, .ms-bottom { justify-self: center; align-items: center; }
  .ms-left { justify-self: end; align-items: flex-end; }
  .ms-right { justify-self: start; align-items: flex-start; }
  .ms-label {
    display: flex; align-items: flex-start; gap: 8px; width: max-content; max-width: 100%; min-width: 0; box-sizing: border-box;
    margin: 0; padding: 5px 10px 6px; border: 1px solid var(--wa-line-strong); border-radius: var(--wa-r-sm, 8px);
    background: var(--wa-card); color: var(--wa-ink); font: inherit; font-size: 12.5px; line-height: 1.3; text-align: left; cursor: pointer;
  }
  .ms-left .ms-label { flex-direction: row-reverse; text-align: right; }
  button.ms-label:hover:not(:disabled) { background: var(--wa-hover); }
  button.ms-label:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .ms-label.on, .ms-label.on:hover:not(:disabled) { border-color: var(--wa-pick-line); background: var(--wa-pick-bg); }
  .ms-label .ms-k {
    flex: none; width: 9px; height: 9px; margin-top: 4px; border-radius: 50%; background: var(--k, var(--wa-muted));
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--wa-ink) 25%, transparent);
  }
  .ms-label .ms-t { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
  .ms-label .ms-t b { font-weight: 600; overflow-wrap: anywhere; }
  .ms-label .ms-t small { font-size: 11.5px; color: var(--wa-muted); overflow-wrap: anywhere; }
  .ms-label.off .ms-t b, .ms-label.off .ms-k { opacity: .55; }
  .ms-label.ms-add, .ms-label.ms-inh { border-style: dashed; background: transparent; color: var(--wa-muted); }
  .ms-label.ms-add { align-items: center; }
  .ms-label.ms-add svg.ui-icon { width: 12px; height: 12px; }
  .ms-label.ms-add .ms-t b { font-weight: 500; }
  .ms-label.ms-add:disabled { opacity: .5; cursor: default; }
  .ms-label.ms-inh { cursor: default; }
  /* A narrow stage: the watch alone, the same labels as a two column list
     under it. */
  @container cvcard (max-width: 720px) {
    .ms-around { grid-template-columns: repeat(2, minmax(0, 1fr)); grid-template-rows: none; width: 100%; max-width: 480px; }
    .ms-around > .ms-watch { grid-area: auto; grid-column: 1 / -1; }
    .ms-around > .ms-place { grid-area: auto; justify-self: stretch; align-items: stretch; align-self: start; }
    .ms-around > .ms-place .ms-label { width: 100%; flex-direction: row; text-align: left; }
  }

  /* The tool strip's Play opening glyph, and the way back under the hint. */
  svg.ms-play-glyph { fill: currentColor; stroke: none; }
  .ms-foot { display: flex; justify-content: center; }
  button.ms-change {
    margin: 2px 0 0; padding: 3px 10px; border: 1px solid var(--wa-line-strong); border-radius: 8px;
    background: var(--wa-card); color: var(--wa-ink); font: inherit; font-size: 12px; cursor: pointer;
  }
  button.ms-change:hover { background: var(--wa-hover); }
  button.ms-change:focus-visible { outline: none; box-shadow: var(--wa-ring); }
`;function qe(n){if(n.length===0)return"";let r=n.map(t=>$t(t));return`Another save also changed ${r.length===1?r[0]:`${r.slice(0,-1).join(", ")} and ${r[r.length-1]}`}. ${r.length===1?"Your version replaced it.":"Your versions replaced them."}`}function di(n){if(n.ok){if(n.alreadySaved===!0)return{kind:"ok",text:"Nothing left to save. The same changes were already saved somewhere else."};let e=n.replaced??[];return e.length>0?{kind:"warn",text:`Saved. ${qe(e)}`}:n.merged?{kind:"ok",text:"Saved. Changes made somewhere else were merged in."}:void 0}let r=(n.message??"").trim();switch(n.code){case"conflict":return{kind:"warn",text:"Not saved. The menus kept changing somewhere else while saving. Your edits are kept, so try Save again in a moment."};case"no_record":return{kind:"warn",text:"Not saved. Home Assistant no longer holds menus for this watch. Your edits are kept, so save again."};case"invalid":{let e=n.problems??[];return e.length>0?{kind:"err",text:`Not saved. Something in the menus is not right: ${e.join(" ")}`}:{kind:"err",text:`Not saved. Home Assistant refused the menus${r===""?".":`: ${r}`}`}}case"not_for_iphone":return{kind:"err",text:`Not saved. ${it()}`};case"busy":return{kind:"warn",text:"Already saving these menus. Wait a moment for that save to finish."};case"unavailable":return{kind:"warn",text:"Not saved. Home Assistant could not store the menus just now. Your edits are kept, so try again in a moment."};default:return{kind:"err",text:`Not saved${r===""?".":`: ${r}`}`}}}en({dirty:De,drop:Bn});typeof window<"u"&&window.addEventListener("beforeunload",n=>{De()&&(n.preventDefault(),n.returnValue="")});var Ue={min:200,max:720,middleMin:320},ze={left:250,right:380},_e="wrist-assistant-panel.menus.columns.v1",Ni="button, a, input, select, textarea, label, [role=toolbar], .me-dot, .me-page",qi=24,ci=820,Ui="A save reaches every device that uses this menu.",zi="To delete it, pick another menu for each device that uses it first.",_i=600;function Ys(n){return n==="entity"?"entity":"anywhere"}function Fi(n){return de(n).message}function Ki(n){return de(n).code}function Bi(n){return n instanceof HTMLElement?Et(n.tagName,n instanceof HTMLInputElement?n.type:void 0,n.isContentEditable):!1}function Wi(){let n=document.activeElement;for(;n?.shadowRoot?.activeElement;)n=n.shadowRoot.activeElement;return n===null||n===document.body||n===document.documentElement}function Vi(n){return J(n)?ce(n).filter(r=>!ue(r)&&ft(Z(r))).map(r=>({id:Z(r),name:le(r)})):[]}var li=["#8FA8C4","#9CB6A6","#C8AE8E","#A5B7CF","#D8A3A0","#A8BED5","#CCD8E6","#D8A3A0"];function ae(n){return typeof n=="string"&&n.trim()!==""?n:void 0}var ji="#8E8E93";function ui(n){if(!J(n))return[];let r=0;return ce(n).filter(e=>!ct(e)&&!ue(e)).map(e=>{let t=e.hideFromSwitcher===!0,i=le(e),s=ae(e.switcherIcon)??ae(dt(e)[0]?.icon)??(lt(e)?"bolt.fill":"square.grid.2x2.fill"),o=t?ji:li[r++%li.length],a=ae(e.switcherColor)??o,l=e.switcherDisplayMode==="icon"?void 0:ae(e.switcherText)??i;return{id:Z(e),name:i,icon:s,color:a,...l===void 0?{}:{text:l},hidden:t}})}function Xs(n){return ui(n).filter(r=>!r.hidden).map(({hidden:r,...e})=>e)}var f=class extends Ke{constructor(){super();this.owners=[];this.narrow=!1;this.iconsTick=0;this.haMenu=!1;this.barActions=u;this.phones=!1;this.libraryItem=void 0;this.previewSettled=!1;this.menuDeleteAsk=!1;this.httpLibrarySeq=0;this.voiceSeq=0;this.loading=!1;this.topMenuOpen=!1;this.hints=pn();this.lib=new Mt(this,()=>this.hass,()=>this.linkDevices.map(e=>e.ownerId));this.zoom=$n();this.stageFit=new gn(this,".me-stage-body",()=>this.stageScale);this.columns={...ze};this.hostWidth=0;this.hostHeight=0;this.ownListAsked=!1;this.topHeight=0;this.symbols=new Dt(()=>this.requestUpdate());this.uiState=new Map;this.scrubSeq=0;this.reloadPending=!1;this.loadSeq=0;this.catalogSeq=0;this.statusPagesSeq=0;this.pagesSeq=0;this.behaviorSeq=0;this.subscribeSeq=0;this.previewKind="watch";this.onReconnect=()=>{let e=this.recordKey;this.isConnected&&e!==void 0&&this.load(e,!0);let t=this.watchId;!this.isConnected||t===void 0||(this.loadCatalog(t),this.loadHttpLibrary(),this.loadStatusPages(t),this.loadPages(t),this.loadBehavior(t),this.loadVoice(t),this.lib.store?.refresh())};this.onScrubStart=e=>{e.stopPropagation(),this.endScrub(),this.draft?.endCoalesce(),this.scrubKey=`scrub:${++this.scrubSeq}`,window.addEventListener("pointerup",this.onScrubPointerUp,!0),window.addEventListener("pointercancel",this.onScrubPointerUp,!0)};this.onScrubEnd=e=>{e.stopPropagation(),this.endScrub()};this.onScrubPointerUp=()=>{this.endScrub()};this.onKeyDown=e=>{if(e.defaultPrevented)return;let t=e.composedPath();if(!t.includes(this)&&!Wi()||this.renderRoot.querySelector("dialog[open]"))return;let i=e.metaKey||e.ctrlKey,s=e.key.toLowerCase();if(i&&!e.altKey&&s==="s"){e.preventDefault(),this.save();return}if(e.key==="Escape"&&this.topMenuOpen){e.preventDefault(),this.topMenuOpen=!1,this.updateComplete.then(()=>this.renderRoot.querySelector(".wa-bar .tb-more")?.focus());return}if(e.key==="Escape"&&this.barMenu!==void 0){e.preventDefault(),this.barMenu=void 0;return}if(!Bi(t[0])){if(i&&!e.altKey&&s==="z"){e.preventDefault(),e.shiftKey?this.redo():this.undo();return}if(e.ctrlKey&&!e.metaKey&&!e.altKey&&s==="y"){e.preventDefault(),this.redo();return}if(e.key==="Escape"&&!i&&!e.altKey){let o=this.viewHost();o!==void 0&&W(o)&&e.preventDefault()}}};this.onStageClick=e=>{let t=e.composedPath(),i=t.indexOf(e.currentTarget);if((i<0?t:t.slice(0,i)).some(a=>typeof a.matches=="function"&&a.matches(Ni)))return;let o=this.viewHost();o!==void 0&&W(o)};this.onWindowPointerDown=e=>{if(!this.topMenuOpen&&this.barMenu===void 0)return;let t=e.composedPath(),i=s=>t.some(o=>o instanceof HTMLElement&&o.classList.contains(s));this.topMenuOpen&&!i("pe-top-menu")&&(this.topMenuOpen=!1),this.barMenu!==void 0&&!i("me-bar-pop-w")&&(this.barMenu=void 0)};this.addEventListener(qt,this.onScrubStart),this.addEventListener(Ut,this.onScrubEnd),this.addEventListener("focusout",()=>{this.draft?.endCoalesce()})}get watches(){return tt(this.owners.length>0?this.owners:this.ownList??[],this.phones)}get device(){return this.previewKind}get draft(){let e=this.recordKey,t=this.record;if(e===void 0||t===void 0||t.revision<=0)return;let i=V(e);if(i!==void 0)return i;let s=me(t.document);return s===void 0?void 0:Ce(e,s,t.revision).draft}get recordKey(){return this.libraryItem===void 0?void 0:Te(this.libraryItem)}get libraryUnit(){let e=this.libraryItem,t=this.lib.library;return e===void 0||t===void 0?void 0:F(t,e.id)?.unit}get pagesDocument(){let e=this.pagesRecord;return e!==void 0&&e.revision>0?e.document:void 0}get pages(){return Vi(this.pagesDocument)}get saving(){let e=this.recordKey;return e===void 0?!1:V(e)?.saving??!1}get dirty(){return this.draft?.dirty??!1}get holdReload(){return this.saving||this.scrubKey!==void 0}connectedCallback(){super.connectedCallback(),window.addEventListener("keydown",this.onKeyDown),window.addEventListener("pointerdown",this.onWindowPointerDown,!0),this.columns=Rt(_e,ze,Ue),this.watchSize(),this.listenForReconnect(),this.openedItem!==void 0&&(this.openPreview(this.watchId),this.openItem(!0))}disconnectedCallback(){super.disconnectedCallback(),window.removeEventListener("keydown",this.onKeyDown),window.removeEventListener("pointerdown",this.onWindowPointerDown,!0),this.sizeObserver?.disconnect(),this.observedTop=void 0,this.stopListeningForReconnect(),this.reloadPending=!1,this.endScrub(),this.endSubscription(),this.loadSeq++,this.catalogSeq++,this.statusPagesSeq++,this.httpLibrarySeq++,this.pagesSeq++,this.behaviorSeq++,this.voiceSeq++,this.flushRename()}willUpdate(e){this.hass&&(e.has("hass")&&this.listenForReconnect(),this.owners.length===0&&!this.ownListAsked&&(this.ownListAsked=!0,We(this.hass).then(t=>{this.ownList=t.owners},()=>{this.ownList=[]})),this.libraryItem!==void 0&&this.followLibraryItem(this.libraryItem)),this.followSave()}updated(){this.observeTop(),st(this.renderRoot.querySelector(".pe-layout > .column.inspector"),this.uiState,()=>this.requestUpdate())}watchSize(){typeof ResizeObserver>"u"||(this.sizeObserver??=new ResizeObserver(e=>{for(let t of e){if(t.target!==this){this.measureTop(t.target);continue}let i=t.contentRect;Math.abs(i.width-this.hostWidth)>=1&&(this.hostWidth=i.width),Math.abs(i.height-this.hostHeight)>=1&&(this.hostHeight=i.height)}}),this.sizeObserver.observe(this),this.observeTop())}observeTop(){let e=this.sizeObserver;if(e===void 0)return;let t=this.renderRoot?.querySelector(".pe-top")??void 0;t!==this.observedTop&&(this.observedTop!==void 0&&e.unobserve(this.observedTop),this.observedTop=t,t!==void 0&&e.observe(t))}measureTop(e){let t=e.offsetHeight;t!==this.topHeight&&(this.topHeight=t,this.style.setProperty("--pe-top-h",`${t}px`))}listenForReconnect(){let e=this.hass?.connection;e!==this.readyConnection&&(this.stopListeningForReconnect(),!(!this.isConnected||typeof e?.addEventListener!="function")&&(e.addEventListener("ready",this.onReconnect),this.readyConnection=e))}stopListeningForReconnect(){this.readyConnection?.removeEventListener?.("ready",this.onReconnect),this.readyConnection=void 0}followSave(){let e=this.recordKey;if(e===void 0)return;let t=V(e)?.saveDone;if(t===void 0||t===this.followedSave)return;this.followedSave=t;let i=()=>this.saveEnded(e);t.then(i,i)}saveEnded(e){this.requestUpdate(),this.isConnected&&(e===this.recordKey?(this.reloadPending=!1,this.load(e,!0)):this.flushPending())}followLibraryItem(e){let t=Re(this.lib.library,e);(!Le(e,this.openedItem)||!this.previewSettled)&&(this.previewKind=qn(this.watches,e,t),this.previewSettled=t!==void 0);let i=Pe(this.watches,this.previewKind,[e.from,...t??[]]);(i!==this.watchId||i===void 0&&this.openedItem===void 0)&&this.openPreview(i),Le(e,this.openedItem)||(this.openedItem=e,this.openItem());let s=Te(e),o=this.libraryUnit;o!==void 0&&this.shownUnitFor!==s&&(this.shownUnitFor=s,Sn({uiState:this.uiState,requestUpdate:()=>this.requestUpdate()},o));let a=Nn(this.lib.library,e),l=this.record?.revision;a!==void 0&&l!==void 0&&a>l&&a!==this.followedRevision&&(this.followedRevision=a,this.load(s,!0))}pickPreview(e){this.previewKind=e,this.openPreview(Pe(this.watches,e,[this.libraryItem?.from,...Re(this.lib.library,this.libraryItem)??[]]))}openPreview(e){this.watchId=e,this.catalog=void 0,this.catalogSeq++,this.statusPages=void 0,this.statusPagesSeq++,this.pagesRecord=void 0,this.pagesSeq++,this.behavior=void 0,this.behaviorSeq++,this.voiceDocument=void 0,this.voiceSeq++,e===void 0?this.endSubscription():this.startSubscription(e),this.loadContext(e)}openItem(e=!1){let t=this.recordKey;t!==void 0&&(e||(this.reloadPending=!1,this.note=void 0,this.flushRename(),this.libNote=void 0,this.menuDeleteAsk=!1,this.endScrub(),this.uiState.clear(),this.shownUnitFor=void 0,this.followedRevision=void 0),this.load(t,e))}loadContext(e){this.loadHttpLibrary(),e!==void 0&&(this.loadCatalog(e),this.loadStatusPages(e),this.loadPages(e),this.loadBehavior(e),this.loadVoice(e))}async loadVoice(e){let t=this.hass;if(!t)return;let i=++this.voiceSeq;try{let s=await q(t,e,"voice");if(i!==this.voiceSeq||e!==this.watchId)return;this.voiceDocument=rn(s)}catch{if(i!==this.voiceSeq||e!==this.watchId)return;this.voiceDocument=void 0}}voiceContext(){let e=this.voiceDocument;return{phrases:e===void 0?void 0:ke(e),defaults:on(e,this.catalog)}}async loadCatalog(e){let t=this.hass;if(!t)return;let i=++this.catalogSeq;try{let s=await q(t,e,"catalog");if(i!==this.catalogSeq||e!==this.watchId)return;this.catalog=Zt(s)}catch(s){if(i!==this.catalogSeq||e!==this.watchId)return;we(s)&&(this.catalog=void 0)}}async loadHttpLibrary(){let e=this.hass;if(!e)return;let t=++this.httpLibrarySeq;try{let i=await je(e);if(t!==this.httpLibrarySeq)return;this.httpLibrary=At(i)}catch(i){if(t!==this.httpLibrarySeq)return;Ht(i)&&(this.httpLibrary=void 0)}}async loadStatusPages(e){let t=this.hass;if(!t)return;let i=++this.statusPagesSeq;try{let s=await q(t,e,"status_pages");if(i!==this.statusPagesSeq||e!==this.watchId)return;this.statusPages=Yt(s)}catch(s){if(i!==this.statusPagesSeq||e!==this.watchId)return;we(s)&&(this.statusPages=void 0)}}async loadPages(e){let t=this.hass;if(!t)return;let i=++this.pagesSeq;try{let s=await q(t,e,"pages");if(i!==this.pagesSeq||e!==this.watchId)return;this.pagesRecord={revision:s.revision,document:s.document}}catch{}}async loadBehavior(e){let t=this.hass;if(!t)return;let i=++this.behaviorSeq;try{let s=await q(t,e,"behavior");if(i!==this.behaviorSeq||e!==this.watchId)return;this.behavior=s.revision>0&&J(s.document)?s.document:void 0}catch{if(i!==this.behaviorSeq||e!==this.watchId)return;this.behavior=void 0}}async load(e,t=!1){let i=this.hass,s=this.libraryItem;if(!i||s===void 0)return;if(t&&this.holdReload){this.reloadPending=!0;return}let o=++this.loadSeq;t||(this.record=void 0,this.loading=!0,this.loadError=void 0);try{let a=await An(i,s);if(o!==this.loadSeq)return;if(t&&this.holdReload){this.reloadPending=!0;return}this.show(e,a),this.loadError=void 0}catch(a){if(o!==this.loadSeq)return;t||(this.loadError=mt(a))}this.loading=!1}flushPending(){let e=this.recordKey;!this.reloadPending||this.holdReload||e===void 0||(this.reloadPending=!1,this.load(e,!0))}show(e,t){this.record=t;let i=t.revision>0?me(t.document):void 0;if(i===void 0)return;let s=Ce(e,i,t.revision);s.replaced.length>0?this.note={kind:"warn",text:qe(s.replaced)}:s.mergedIntoEdits&&(this.note={kind:"warn",text:"The menus changed somewhere else. Your edits are kept."}),this.requestUpdate()}startSubscription(e){let t=this.hass;if(this.endSubscription(),!t)return;let i=++this.subscribeSeq;Ve(t,e,s=>{i===this.subscribeSeq&&(s.kind==="catalog"?Xt(s,this.catalog)&&this.loadCatalog(e):s.kind==="status_pages"?this.loadStatusPages(e):s.kind==="pages"?this.loadPages(e):s.kind==="behavior"?this.loadBehavior(e):s.kind==="voice"&&this.loadVoice(e))}).then(s=>{i===this.subscribeSeq?this.unsubscribe=s:s().catch(()=>{})},()=>{})}endSubscription(){this.subscribeSeq++;let e=this.unsubscribe;this.unsubscribe=void 0,e?.().catch(()=>{})}edit(e,t){let i=this.draft;if(!i||this.saving)return!1;let s=i.apply(e(i.document),this.scrubKey??t);return this.requestUpdate(),s}endScrub(){window.removeEventListener("pointerup",this.onScrubPointerUp,!0),window.removeEventListener("pointercancel",this.onScrubPointerUp,!0),this.scrubKey!==void 0&&(this.scrubKey=void 0,this.draft?.endCoalesce(),this.flushPending())}memoIcons(){let e=this.icons??It,t=this.iconMemo;if(t!==void 0&&t.provider===e&&t.tick===this.iconsTick)return t.icons;let i=Ot(e);return this.iconMemo={provider:e,tick:this.iconsTick,icons:i},i}targets(){return{pages:this.pages,statusPages:this.statusPages??this.catalog?.statusPages??[],httpActions:Nt(this.catalog,this.httpLibrary)?.httpActions??[],phrases:this.voiceDocument===void 0?void 0:ke(this.voiceDocument)}}screen(){let e=this.phoneLayout();if(e!==void 0)return Vt(e);let t=this.watches.find(i=>i.owner_watch_id===this.watchId);return(he(t?.screen_size)??pe).screen}phoneLayout(){if(this.device!=="iphone")return;let e=this.watches.find(t=>t.owner_watch_id===this.watchId);return Wt(Kt(e?.screen_size,e?.platform))}viewHost(){let e=this.draft,t=this.hass;if(e===void 0||t===void 0)return;let i=this,s=ui(this.pagesDocument);return{hass:t,icons:this.memoIcons(),symbols:this.symbols,uiState:this.uiState,screen:this.screen(),scale:this.phoneLayout()===void 0?this.stageScale:this.stageScale*ve,...this.phoneLayout()===void 0?{}:{phone:this.phoneLayout()},switcherPages:s.filter(o=>!o.hidden).map(({hidden:o,...a})=>a),switcherRows:s,...this.libraryUnit===void 0?{}:{sections:wn(this.libraryUnit)},get document(){return e.document},get targets(){return i.targets()},get catalogKnown(){return i.catalog!==void 0},get httpLibrary(){return i.httpLibrary===void 0?void 0:i.httpLibrary.revision>0?"held":"empty"},get statusPagesKnown(){return i.statusPages!==void 0},get voice(){return i.voiceContext()},get device(){return i.device},get busy(){return i.saving},edit:(o,a)=>this.draft===e&&this.edit(o,a),endCoalesce:()=>e.endCoalesce(),requestUpdate:()=>this.requestUpdate()}}undo(){this.draft?.undo()&&this.requestUpdate()}redo(){this.draft?.redo()&&this.requestUpdate()}discard(){this.saving||(this.draft?.discard()??!1)&&(this.note={kind:"ok",text:"Edits discarded. Undo brings them back."},this.requestUpdate())}async save(){let e=this.hass,t=this.recordKey;this.endScrub();let i=this.draft;if(!e||t===void 0||!i||this.saving||!i.dirty)return;this.note=void 0;let s=await this.saveMenus(e,t,i);t===this.recordKey&&(this.note=s)}async saveMenus(e,t,i){let s=this.libraryItem;if(s===void 0)return;let o=Fn(i,{prepare:xt,...Hn(e,this.lib.store,s)});this.followedSave=i.saveDone,this.requestUpdate();let a=await o.catch(l=>({ok:!1,revision:i.revision,merged:!1,code:Ki(l)??"unknown",message:Fi(l)}));return this.saveEnded(t),di(a)}get linkDevices(){return at(this.owners.length>0?this.owners:this.ownList??[],this.phones)}get openMenu(){let e=this.libraryItem,t=this.lib.library;return e===void 0||t===void 0?void 0:F(t,e.id)}get allOwners(){return this.owners.length>0?this.owners:this.ownList??[]}typeMenuName(e,t){this.naming={menuId:e,value:t.slice(0,80)},this.renameTimer!==void 0&&clearTimeout(this.renameTimer),this.renameTimer=setTimeout(()=>this.flushRename(),_i)}flushRename(){this.renameTimer!==void 0&&clearTimeout(this.renameTimer),this.renameTimer=void 0;let e=this.naming;if(e===void 0||e.sent===!0)return;let t=this.lib.store,i=this.lib.library,s=e.value.trim(),o=i===void 0?void 0:i.index.menus.get(e.menuId.toUpperCase());if(t===void 0||s===""||o===void 0||o.name===s){this.naming=void 0;return}let a={menuId:e.menuId,value:s,sent:!0};this.naming=a,t.renameMenu(e.menuId,s).then(()=>{this.naming===a&&(this.naming=void 0)})}cancelRename(){this.renameTimer!==void 0&&clearTimeout(this.renameTimer),this.renameTimer=void 0,this.naming=void 0}menuTickLocked(e){if(V(e)?.dirty??!1)return sn(this.linkDevices.find(t=>E(t.ownerId,e))?.name??"that device")}pickDevice(e,t,i){let s=this.lib.store;if(s===void 0)return;let o=this.linkDevices.find(a=>E(a.ownerId,t))?.name??"The device";if(!i){s.unpickMenu(t,e.unit,e.id,{device:o});return}Lt(this.allOwners,this.lib.library,t,"menus")&&s.pickMenu(t,e.unit,e.id,{device:o})}renderDeleteAsk(e){return!this.menuDeleteAsk||e===void 0||e.owners.length>0?u:d`<div class="pe-note warn me-lib-del-ask" role="alertdialog" aria-label=${`Delete ${e.name}?`}>
      <span><b>Delete ${e.name}?</b> It is on no device yet. ${St}</span>
      <button type="button" class="pe-btn pe-danger" ?disabled=${this.saving} @click=${()=>this.deleteLibraryMenu(e)}>Really delete</button>
      <button type="button" class="pe-btn" @click=${()=>{this.menuDeleteAsk=!1}}>Cancel</button>
    </div>`}deleteLibraryMenu(e){let t=this.lib.store,i=this.recordKey;t===void 0||i===void 0||this.libraryItem===void 0||(this.menuDeleteAsk=!1,t.deleteItemLater("menus",e.id,`Deleted ${e.name}.`,async()=>{Kn(i)}),this.onBack?.())}render(){return d`
      <div class="pe-top">
        ${this.renderTopBar(this.draft)}
        ${this.renderDeleteAsk(this.openMenu)}
        ${this.note?d`<div class="pe-note ${this.note.kind}" role="status"><span>${this.note.text}</span>
          <button class="pe-link" @click=${()=>{this.note=void 0}}>Dismiss</button></div>`:u}
        ${this.libNote===void 0?u:d`<div class="pe-note ${this.libNote.kind}" role="status"><span>${this.libNote.text}</span></div>`}
      </div>
      ${this.renderBody()}
    `}get stacked(){return this.narrow||this.hostWidth>0&&this.hostWidth<=ci}toggleHints(){this.hints=!this.hints,hn(this.hints)}renderTopBar(e){let t=this.openMenu,i=t?.unit??this.libraryUnit,s=this.stacked,o=e===void 0?void 0:this.viewHost(),a=o===void 0||i===void 0?void 0:Pn(o,i);return d`<div class="wa-bar pe-bar me-bar ${s?"pe-compact":""}" role="toolbar" aria-label="Menu in the library">
      ${this.haMenu?d`<button class="icon tb-icon tb-menu" title="Home Assistant menu" aria-label="Home Assistant menu"
        @click=${()=>this.onHaMenu?.()}>${C("menu")}</button>`:u}
      <button type="button" class="tb-btn tb-back pe-bar-back" title=${this.backLabel===void 0?"Back to the Menus tab":`Back to ${this.backLabel}`}
        @click=${()=>this.onBack?.()}>${C("left")}<span>${this.backLabel??"Menus"}</span></button>
      <span class="pe-bar-div" aria-hidden="true"></span>
      ${this.renderMenuSwitcher(t)}
      ${this.renderBarName(t,i)}
      ${i===void 0?u:d`<span class="me-kind" style=${`--h:${Se[i]}`}>${_[i]}</span>`}
      ${a===void 0?u:cn(a)}
      ${this.renderBarDevices(t)}
      <span class="spacer"></span>
      <div class="pe-bar-right">
        <span class="pe-bar-div" aria-hidden="true"></span>
        ${e===void 0?u:d`${ln({canUndo:e.canUndo,canRedo:e.canRedo,onUndo:()=>this.undo(),onRedo:()=>this.redo()})}
          ${un({dirty:this.dirty,saving:this.saving,reach:Ui,onSave:()=>{this.save()}})}`}
        ${this.renderTopMenu(e,t)}
        ${s?u:mn(this.hints,()=>this.toggleHints())}
        ${this.barActions}
      </div>
    </div>`}renderBarName(e,t){if(e===void 0||this.lib.store===void 0)return d`<span class="me-bar-title">${t===void 0?"Menu":_[t]}</span>`;let i=this.naming!==void 0&&E(this.naming.menuId,e.id)?this.naming:void 0,s=_[e.unit];return an({name:e.name,typed:i?.value,label:`${s} name`,placeholder:s,disabled:!1,onInput:o=>this.typeMenuName(e.id,o),onCommit:()=>this.flushRename(),onCancel:()=>this.cancelRename()})}renderMenuSwitcher(e){let t=this.lib.library;if(t===void 0)return u;let i=this.barMenu==="switch",s=ut(t),o=this.linkDevices;return d`<span class="pe-pp-wrap me-bar-pop-w">
      ${dn({open:i,title:"Open another menu",label:"Switch menu",onClick:()=>{this.barMenu=i?void 0:"switch"}})}
      ${i?d`<div class="me-switch-pop" role="dialog" aria-label="Your menus">
        ${ht.map(a=>{let l=s.filter(h=>h.unit===a);return l.length===0?u:d`<div class="me-switch-group" style=${`--h:${Se[a]}`}>
            <span class="me-switch-h"><span class="me-rail-ic" aria-hidden="true">${C(bn[a])}</span>${_[a]}s</span>
            ${l.map(h=>{let m=e!==void 0&&E(h.id,e.id);return d`<button type="button" class="me-switch-row ${m?"on":""}" aria-current=${m?"true":"false"} data-menu-id=${h.id}
                title=${m?"Open here now":`Open ${h.name}`} @click=${()=>this.switchTo(h)}>
                <span class="me-switch-name">${h.name}</span>
                ${Ie(h.owners,$=>this.colorOf($))}
                <small>${jn(h.owners,o)}</small>
              </button>`})}
          </div>`})}
        <div class="me-switch-foot">
          <button type="button" class="pe-btn" @click=${()=>{this.barMenu=void 0,this.onBack?.()}}>${C("grid")}<span>All menus</span></button>
        </div>
      </div>`:u}
    </span>`}switchTo(e){this.barMenu=void 0,!(this.libraryItem!==void 0&&E(e.id,this.libraryItem.id))&&Vn(void 0,Wn("menus",e.id,this.libraryItem?.from))}renderBarDevices(e){let t=this.lib.store,i=this.lib.library;if(e===void 0||t===void 0||i===void 0||this.draft===void 0)return u;let s=this.barMenu==="devices",o=e.owners.length,a=this.hass?.user?.is_admin,l=t.noteFor("menus",e.id),h=s?Jn({library:i,kind:"menus",itemId:e.id,...this.libraryItem?.from===void 0?{}:{viewing:this.libraryItem.from},devices:this.linkDevices,colorOf:m=>this.colorOf(m),pending:t.pending,...a===void 0?{}:{admin:a},locked:m=>this.menuTickLocked(m)}):[];return d`<span class="pe-bar-devs-w me-bar-pop-w">
      <button type="button" class="pe-bar-devs ${o===0?"none":""} ${l===void 0?"":"noted"}" aria-haspopup="dialog" aria-expanded=${s?"true":"false"}
        title=${se} @click=${()=>{this.barMenu=s?void 0:"devices"}}>
        ${Ie(e.owners,m=>this.colorOf(m))}
        <span class="pe-bar-devs-t">${Gn(o)}</span><b class="pe-bar-n">${o}</b>
        ${C("down")}
      </button>
      ${zn(t.savedStamp("menus",e.id))}
      ${s?d`<div class="me-devs-pop">${Zn({rows:h,...l===void 0?{}:{note:l},under:Tt(this.hass,this.allOwners,i,"menus"),onPick:(m,$)=>this.pickDevice(e,m,$)})}</div>`:u}
    </span>`}renderTopMenu(e,t){if(e===void 0)return u;let i=this.topMenuOpen,s=l=>()=>{this.topMenuOpen=!1,l()},o=i?this.viewHost():void 0,a=o===void 0?void 0:this.stageFacts(o);return d`<span class="side-menu pe-top-menu">
      <button class="tb-btn tb-more" aria-haspopup="menu" aria-expanded=${i?"true":"false"} aria-label="More actions" title="More"
        @click=${()=>{this.topMenuOpen=!i}}>···</button>
      ${i?d`<div class="pop-menu side-pop pe-menu" role="menu" aria-label="More actions">
        ${a===void 0?u:d`<div class="pe-menu-facts" title=${a.tip}><b>${a.title}</b><span>${a.line}</span></div>`}
        <button class="row" role="menuitem" ?disabled=${!this.dirty||this.saving}
          title="Go back to the copy Home Assistant holds. Undo brings the edits back."
          @click=${s(()=>this.discard())}>Discard edits</button>
        ${this.stacked?d`<button class="row" role="menuitemcheckbox" aria-checked=${this.hints?"true":"false"}
          @click=${s(()=>this.toggleHints())}>${this.hints?"Hide hints":"Show hints"}</button>`:u}
        ${t===void 0?u:t.owners.length>0?d`<p class="me-menu-why">${zi}</p>`:d`<button class="row danger me-lib-del" role="menuitem" ?disabled=${this.saving}
              title=${`Delete ${t.name}. It is on no device yet.`} @click=${s(()=>{this.menuDeleteAsk=!0})}>Delete menu…</button>`}
      </div>`:u}
    </span>`}stageFacts(e){let t=this.watches,i=t.find($=>$.owner_watch_id===this.watchId),s=he(i?.screen_size),o=s??pe,a=e.phone===void 0?o.label:e.phone.model.label,l=[...Dn(e),a],h=[...i===void 0?[]:[nt(i,t)],...l].join(" \xB7 "),m=e.phone!==void 0?jt(e.phone.model):s===void 0?`${o.label}, this watch's size is not known`:l.join(" \xB7 ");return{title:Tn(D(e)),line:h,tip:m}}colorOf(e){return _t(zt(this.owners.length>0?this.owners:this.ownList??[]),e)}fittedColumns(){return this.hostWidth>0&&this.hostWidth<=ci?this.columns:Pt(this.hostWidth-qi,this.columns,Ue)}renderGutter(e){return d`<div class="gutter ${e}" role="separator" aria-orientation="vertical"
      aria-label=${e==="left"?"Resize the menus and slots column":"Resize the settings column"}
      title="Drag to resize. Double-click to reset."
      @pointerdown=${t=>{let i=this.fittedColumns();Ct(t,{side:e,base:e==="left"?i.left:i.right,limits:Ue,onWidth:s=>{this.columns={...this.columns,[e]:s}},onEnd:()=>be(_e,this.columns)})}}
      @dblclick=${()=>{this.columns={...this.columns,[e]:ze[e]},be(_e,this.columns)}}></div>`}get stageScale(){return this.zoom??this.stageFit.fit(ye(this.narrow||this.stacked))}setZoom(e){this.zoom=e,kn(e)}renderStage(e){let t=In(e);return d`<div class="card canvas-card lit me-canvas" aria-label="Menu">
      <div class="stage-area me-stage-area" @click=${this.onStageClick}>
        ${this.renderStageTools(e)}
        ${ii(e)}
        <div class="under">
          ${oi(e,{use:this.hints})}
          ${this.hints||t!==yn?d`<span class="tail">${t}</span>`:u}
          ${ri(e)}
        </div>
      </div>
    </div>`}renderStageTools(e){let t=e.phone!==void 0,i=this.stageScale,s=this.stageFit.fit(ye(this.narrow||this.stacked)),o=a=>Qt(t?a*ve:a);return d`<div class="stage-tools" role="toolbar" aria-label="Stage tools">
      ${si(e)}
      ${Un(this.previewKind,a=>this.pickPreview(a))}<span class="tb-sep" aria-hidden="true"></span>
      <span class="tb-zoom" role="group" aria-label="Zoom">
        <button class="tb icon me-zoom-out" ?disabled=${i<=$e(i)} aria-label="Zoom out" title="Zoom out"
          @click=${()=>this.setZoom($e(i))}>−</button>
        <button class="tb pct" aria-label=${`Zoom ${o(i)}. Back to fit`}
          title=${`The ${t?Bt(e.phone.model)?"phone":"iPhone":"watch"} at ${o(i)} of its own points. Click to fit it again (${o(s)}).`}
          @click=${()=>this.setZoom(void 0)}>${o(i)}</button>
        <button class="tb icon me-zoom-in" ?disabled=${i>=xe(i)} aria-label="Zoom in" title="Zoom in"
          @click=${()=>this.setZoom(xe(i))}>+</button>
      </span>
    </div>`}renderBody(){if(this.loading)return d`<div class="pe-empty">Loading…</div>`;if(this.loadError===void 0&&this.libraryUnit===void 0){let a=this.lib.readState==="failed"?this.lib.store?.readError:void 0;return d`<div class="pe-empty">${a??"Loading\u2026"}</div>`}if(this.loadError!==void 0){let a=this.recordKey;return d`<div class="pe-empty">
        <span>Could not read this menu: ${this.loadError}</span>
        ${a===void 0?u:d`<button class="pe-btn" @click=${()=>{this.load(a)}}>Try again</button>`}
      </div>`}if(this.record===void 0)return d`<div class="pe-empty">Loading…</div>`;if(this.draft===void 0)return d`<div class="pe-empty"><b>${kt}</b></div>`;let i=this.viewHost();if(i===void 0)return d`<div class="pe-empty">Loading…</div>`;let s=this.fittedColumns(),o=this.hostHeight>0?`--pe-view-h:${this.hostHeight}px;`:"";return d`<div class="layout pe-layout ${this.stacked?"cols-1":"cols-3"}" style=${`--wa-left:${s.left}px;--wa-right:${s.right}px;${o}`}>
      <div class="column left">
        ${Rn(i)}
        ${Cn(i)}
      </div>
      ${this.renderGutter("left")}
      <div class="column canvas">
        ${this.renderStage(i)}
      </div>
      ${this.renderGutter("right")}
      <div class="column inspector card">
        ${En(i)}
      </div>
    </div>`}static{this.styles=[ot,Ge,Je,Ze,Ye,Xe,Qe,et,Ft,Jt,fn,rt,N`
    /* A column; --cf-pad is the padding the sticky top block reaches
       through to sit edge to edge. */
    :host {
      display: flex;
      flex-direction: column;
      flex: 1 1 auto;
      min-height: 0;
      overflow: auto;
      container-type: inline-size;
      --cf-pad: 16px;
      padding: var(--cf-pad);
      /* A field brought into view lands under the sticky top. */
      scroll-padding-top: var(--pe-top-h, 0px);
      color: var(--wa-ink);
      background: var(--wa-bg);
      font-size: 14px;
    }
    * { box-sizing: border-box; }
    svg.ui-icon { width: 14px; height: 14px; display: block; flex: none; }
    h2, h3, h4, p { margin: 0; }

    /* The top bar, and a note under it while there is one, stay at the top
       of the editor, as in the page editor: one block, sticky to the host's
       top edge and edge to edge, on the host's own background so the editor
       scrolls under it. Above the cards and their menus. Its measured
       height is --pe-top-h on the host (measureTop), which the sticky side
       columns stand under. */
    .pe-top {
      flex: none; display: flex; flex-direction: column;
      position: sticky; top: calc(-1 * var(--cf-pad, 16px)); z-index: 7;
      margin: calc(-1 * var(--cf-pad, 16px)) calc(-1 * var(--cf-pad, 16px)) 0;
      padding: 0 0 10px;
      background: var(--wa-bg);
    }
    h3 { font-size: 13px; font-weight: 650; text-transform: uppercase; letter-spacing: .04em; color: var(--wa-muted); }
    /* The browser's own monospace, not the shared sheet's family. */
    code { font-family: monospace; font-size: 12px; overflow-wrap: anywhere; }
    .pe-muted { color: var(--wa-muted); font-size: 13px; }
    .pe-warn { color: var(--wa-amber); font-size: 13px; font-weight: 600; }

    /* The bar's popovers hang from their buttons. */
    .wa-bar .pop-menu .row:disabled { opacity: .5; cursor: default; }
    .wa-bar .pop-menu .row:disabled:hover { background: transparent; }
    .wa-bar .pop-menu .row.danger { color: var(--wa-need); }
    .me-menu-why { max-width: 260px; margin: 4px 10px 6px; font-size: 12px; line-height: 1.4; color: var(--wa-muted); white-space: normal; }
    .pe-top > .pe-note { margin: 10px var(--cf-pad, 16px) 0; }
    .me-bar { --md-ring: var(--wa-bg); }
    .me-bar-title { flex: 0 1 auto; min-width: 0; font-size: 15px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    /* The kind, a small tag in its own color after the name. */
    .me-kind {
      flex: none; display: inline-flex; align-items: center; gap: 6px; height: 24px; padding: 0 9px; border-radius: 8px;
      background: color-mix(in srgb, var(--h) 16%, var(--wa-card)); color: color-mix(in srgb, var(--h) 62%, var(--wa-ink));
      font-size: 12px; font-weight: 600; white-space: nowrap;
    }
    .me-kind::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: var(--h); }
    /* The devices pill: the dots, "On 3 devices", the chevron. The count
       alone shows on a phone. */
    button.pe-bar-devs .md-dots > i { width: 12px; height: 12px; }
    button.pe-bar-devs.noted { border-color: color-mix(in srgb, var(--wa-need) 55%, var(--wa-line-strong)); }
    .pe-bar-devs .pe-bar-n { display: none; }
    .pe-bar-devs-w { display: inline-flex; align-items: center; gap: 8px; }
    .pe-bar-devs-w > .lib-saved { font-size: 12px; }
    .me-devs-pop { position: absolute; top: calc(100% + 8px); left: 0; z-index: 45; }
    /* The switcher of menus: every menu of the home by kind. */
    .me-switch-pop {
      position: absolute; top: calc(100% + 8px); left: 0; z-index: 45; display: flex; flex-direction: column; gap: 12px;
      width: 340px; max-width: calc(100cqw - 2 * var(--cf-pad, 16px)); max-height: min(70vh, 560px); overflow-y: auto; padding: 12px;
      border-radius: 14px; background: var(--wa-card); color: var(--wa-ink); box-shadow: inset 0 0 0 1px var(--wa-line-strong), var(--wa-shadow-pop);
    }
    .me-switch-group { --md-ring: var(--wa-card); display: flex; flex-direction: column; gap: 2px; }
    .me-switch-h { display: flex; align-items: center; gap: 8px; padding: 0 4px 6px; font-size: 12.5px; font-weight: 600; color: var(--wa-muted); }
    .me-switch-h .me-rail-ic { width: 22px; height: 22px; border-radius: 6px; }
    .me-switch-h .me-rail-ic svg { width: 13px; height: 13px; }
    .me-switch-row {
      display: flex; align-items: center; gap: 8px; width: 100%; min-height: 34px; margin: 0; padding: 4px 8px;
      border: 0; border-radius: 8px; background: none; color: var(--wa-ink); font: inherit; font-size: 13px; text-align: left; cursor: pointer;
    }
    .me-switch-row:hover { background: var(--wa-hover); }
    .me-switch-row:focus-visible { outline: none; box-shadow: var(--wa-ring); }
    .me-switch-row.on { background: color-mix(in srgb, var(--h) 14%, var(--wa-card)); font-weight: 600; }
    .me-switch-name { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .me-switch-row small { flex: none; font-size: 11.5px; font-weight: 400; color: var(--wa-muted); }
    .me-switch-foot { display: flex; padding-top: 10px; border-top: 1px solid var(--wa-line); }
    /* The bar on a phone: one row, as the page editor's. */
    .wa-bar.pe-bar.pe-compact { flex-wrap: nowrap; gap: 2px; min-height: 52px; padding: 6px 8px 6px 4px; }
    .pe-compact .pe-bar-div, .pe-compact .pe-bar-meta, .pe-compact .me-kind { display: none; }
    .pe-compact button.tb-btn.pe-bar-back:has(> svg.ui-icon) { width: 32px; padding: 0; justify-content: center; flex: none; }
    .pe-compact button.tb-btn.pe-bar-back > span { display: none; }
    .pe-compact :is(.pe-pp-wrap, .pe-bar-devs-w) { position: static; }
    .pe-compact :is(.me-switch-pop, .me-devs-pop) { left: 8px; right: 8px; width: auto; }
    .pe-compact .me-devs-pop .md-list { width: auto; max-width: none; }
    .pe-compact .pe-name { flex: 1 1 auto; min-width: 40px; max-width: none; margin-left: 2px; font-size: 16.5px; }
    .pe-compact .pe-name::after { padding: 0 8px 0 7px; }
    .wa-bar.pe-bar.pe-compact .pe-name > input.pe-name-in { padding: 0 6px; }
    .pe-compact .pe-name > .pe-name-pen { display: none; }
    .pe-compact button.pe-bar-devs { flex: none; gap: 6px; padding: 0 10px 0 7px; }
    .pe-compact .pe-bar-devs .pe-bar-devs-t { display: none; }
    .pe-compact .pe-bar-devs .pe-bar-n { display: inline; font-weight: 600; font-variant-numeric: tabular-nums; }
    .pe-compact .pe-bar-right { gap: 0; margin-left: 4px; }
    .pe-compact .pe-bar-undo { gap: 0; }
    .pe-compact button.tb-btn.icon { width: 32px; }
    .pe-compact .pe-saved { padding: 0 6px; }
    .pe-compact .pe-saved > span, .pe-compact .pe-unsaved {
      position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap;
    }
    .wa-bar.pe-bar.pe-compact button.primary.save.pe-save { padding: 0 12px; margin: 0 2px; }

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

    /* The complication editor's three columns (editor-chrome.ts), laid out
       as the page editor lays them: one screen tall, the editor never
       scrolls as a whole, and each list, the stage and the inspector scroll
       in their own box, so every card stays on screen. The side widths come
       in as custom properties already fitted to the measured host width
       (fitColumnWidths). */
    .layout.pe-layout { padding: 0; align-items: stretch; }
    .layout.pe-layout.cols-3 { flex: 1 1 0; min-height: 0; overflow: hidden; }
    .pe-layout > .column.left { display: flex; flex-direction: column; gap: 12px; scrollbar-gutter: auto; }
    .pe-layout.cols-3 > .column.left { overflow: hidden; }
    .pe-layout.cols-3 > .column.left > .me-rail { flex: none; }
    .pe-layout.cols-3 > .column.left > .card { display: flex; flex-direction: column; flex: 0 1 auto; min-height: 120px; }
    .pe-layout.cols-3 > .column.left > .card > :not(.layers) { flex: none; }
    .pe-layout.cols-3 > .column.left > .card > .layers { flex: 0 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; }
    .pe-layout.cols-3 > .column.inspector { overflow-y: auto; overscroll-behavior: contain; }
    /* The settings: the head with the breadcrumb scrolls away, and the row
       of the sections' names sticks to the column's top instead. */
    .column.inspector > .insp-head.me-insp-head { position: static; outline: 0; margin-bottom: 10px; }
    .insp-head .expand.icon { display: inline-grid; place-items: center; width: 28px; padding: 0; }
    .insp-head .expand.icon svg.ui-icon { width: 15px; height: 15px; }
    .me-insp { --ff-bg: var(--wa-bg); }
    .pe-layout.cols-1 .ff-jump { top: calc(var(--pe-top-h, 0px) - var(--cf-pad, 16px)); }
    .pe-layout.cols-3 > .column.canvas { overflow-y: auto; overflow-x: hidden; scrollbar-width: thin; overscroll-behavior: contain; }
    .pe-layout.cols-3 > .column.canvas > .card { flex: none; }
    .layout.pe-layout.cols-1 { flex: none; min-height: auto; overflow: visible; }
    /* One column under 820px, the complication editor's order: the menu on
       the watch, the settings, then the lists. */
    @container (max-width: 820px) {
      .layout.pe-layout { grid-template-columns: minmax(0, 1fr); }
      .pe-layout > .gutter { display: none; }
      /* As strong as the sticky rule, so a stacked list or inspector stops
         sliding over the cards above it (the page editor's fix). */
      .pe-layout > .column.left, .pe-layout > .column.canvas, .pe-layout > .column.inspector { grid-column: auto; position: static; max-height: none; overflow: visible; }
      .pe-layout > .column.canvas { order: 1; }
      .pe-layout > .column.inspector { order: 2; }
      .pe-layout > .column.left { order: 3; }
    }

    /* The canvas card: the head, the dotted stage and its tool strip. The
       stage is the watch at a set scale, not a fitted box: it grows with
       the zoom and the editor scrolls. */
    .column.canvas > .card.canvas-card.me-canvas { min-height: 0; flex: none; }
    /* The lit stage's edge in Menus' hue, Home's Menus door. */
    .canvas-card.me-canvas { --wa-stage-hue: var(--wa-hue-orange); }
    .me-stage-area { position: relative; padding: 64px 12px 12px; gap: 10px; }
    @container (max-width: 460px) {
      .me-stage-area { padding-top: 92px; }
    }
    /* The picture keeps its size and the stage scrolls sideways under it on
       a screen narrower than the watch drawn at this scale. */
    /* "safe": a watch wider than the stage starts at its left edge, so all
       of it can be scrolled to, instead of hanging off both sides. */
    .me-stage-body { display: flex; justify-content: safe center; padding: 0 4px 4px; overflow-x: auto; overflow-y: hidden; }
    .me-stage-area > .under {
      display: flex; flex-direction: column; gap: 6px; align-self: center; max-width: 460px; text-align: center;
      font-size: 11.5px; font-weight: 400; line-height: 15px; color: var(--wa-hint, var(--wa-muted));
    }
    /* The watch's size is a fact, not a menu. */

    .pe-badge {
      display: inline-block; padding: 1px 7px; border-radius: 999px; font-size: 11px; font-weight: 600;
      color: var(--wa-muted); background: var(--wa-field); white-space: nowrap;
    }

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
    /* Not "primary" and "danger": the shared sheet's button.primary and
       button.danger outrank .pe-btn and would restyle these. */
    .pe-btn.pe-danger { color: var(--wa-need); align-self: flex-start; }

    :host([narrow]) { --cf-pad: 12px; }

    /* Delete's question, under the bar. */
    .me-lib-del-ask { flex-wrap: wrap; }
  `,On,ai,vn,nn,_n,Yn]}};g([R({attribute:!1})],f.prototype,"hass",2),g([R({attribute:!1})],f.prototype,"owners",2),g([R({type:Boolean,reflect:!0})],f.prototype,"narrow",2),g([R({attribute:!1})],f.prototype,"icons",2),g([R({attribute:!1})],f.prototype,"iconsTick",2),g([R({attribute:!1})],f.prototype,"haMenu",2),g([R({attribute:!1})],f.prototype,"onHaMenu",2),g([R({attribute:!1})],f.prototype,"onBack",2),g([R({attribute:!1})],f.prototype,"backLabel",2),g([R({attribute:!1})],f.prototype,"barActions",2),g([R({attribute:!1})],f.prototype,"phones",2),g([R({attribute:!1})],f.prototype,"libraryItem",2),g([x()],f.prototype,"watchId",2),g([x()],f.prototype,"menuDeleteAsk",2),g([x()],f.prototype,"record",2),g([x()],f.prototype,"catalog",2),g([x()],f.prototype,"statusPages",2),g([x()],f.prototype,"httpLibrary",2),g([x()],f.prototype,"pagesRecord",2),g([x()],f.prototype,"behavior",2),g([x()],f.prototype,"voiceDocument",2),g([x()],f.prototype,"loading",2),g([x()],f.prototype,"loadError",2),g([x()],f.prototype,"note",2),g([x()],f.prototype,"ownList",2),g([x()],f.prototype,"topMenuOpen",2),g([x()],f.prototype,"barMenu",2),g([x()],f.prototype,"hints",2),g([x()],f.prototype,"naming",2),g([x()],f.prototype,"libNote",2),g([x()],f.prototype,"zoom",2),g([x()],f.prototype,"columns",2),g([x()],f.prototype,"hostWidth",2),g([x()],f.prototype,"hostHeight",2),g([x()],f.prototype,"previewKind",2);customElements.get("wa-menu-editor")||customElements.define("wa-menu-editor",f);export{jn as a,Ie as b,Jn as c,Zn as d,Yn as e,Di as f,ai as g,_e as h,zi as i,_i as j,Ys as k,Vi as l,li as m,ji as n,ui as o,Xs as p,f as q};
